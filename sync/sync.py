#!/usr/bin/env python3
"""Sync Blogger posts of ملعب الكورة into the Firestore `articles` collection.

Runs hourly from GitHub Actions. Signs in as the sync bot (email/password),
reads the public Blogger feed, and adds any post that is not in Firestore yet
(deduped by slug). New posts are created as pending by the bot, then published
by the same editor account so the app and the blog stay in step.
"""
import json
import os
import re
import sys
import html
import urllib.request
import urllib.error

API_KEY = os.environ.get("FB_API_KEY", "AIzaSyA7pkpqMCpBm6UVXw85Px0MyE0qfxozzUg")
PROJECT = os.environ.get("FB_PROJECT", "mal3ab-alkora")
FEED = os.environ.get("BLOG_FEED", "https://mal3ab-alkora.blogspot.com/feeds/posts/default?alt=json&max-results=150")
EMAIL = os.environ["SYNC_EMAIL"]
PASSWORD = os.environ["SYNC_PASSWORD"]

FS = f"https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents"


def post_json(url, payload, token=None):
    data = json.dumps(payload).encode()
    req = urllib.request.Request(url, data=data, method="POST")
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.loads(r.read().decode() or "{}")


def patch_json(url, payload, token):
    data = json.dumps(payload).encode()
    req = urllib.request.Request(url, data=data, method="PATCH")
    req.add_header("Content-Type", "application/json")
    req.add_header("Authorization", "Bearer " + token)
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.loads(r.read().decode() or "{}")


def get_json(url, token=None):
    req = urllib.request.Request(url, method="GET")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.loads(r.read().decode() or "{}")


def sign_in():
    d = post_json(
        "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + API_KEY,
        {"email": EMAIL, "password": PASSWORD, "returnSecureToken": True},
    )
    return d["idToken"], d["localId"]


def clean_body(content):
    txt = re.sub(r"<script[\s\S]*?</script>", "", content)
    txt = re.sub(r"<[^>]+>", "\n", txt)
    txt = html.unescape(txt)
    lines = [l.strip() for l in txt.split("\n")]
    lines = [l for l in lines if l and not re.search(r"الصورة|ويكيميديا|ملكية عامة|ملعب الكورة ·", l)]
    return "\n".join(lines)[:6000]


def parse_feed():
    raw = urllib.request.urlopen(FEED, timeout=45).read().decode("utf-8")
    feed = json.loads(raw)["feed"]
    out = []
    for e in feed.get("entry", []):
        link = ""
        for l in e.get("link", []):
            if l.get("rel") == "alternate":
                link = l["href"]
        if not link:
            continue
        content = (e.get("content") or e.get("summary") or {}).get("$t", "")
        img = ""
        m = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', content)
        if m:
            img = m.group(1)
        if not img and e.get("media$thumbnail"):
            img = e["media$thumbnail"]["url"].replace("/s72-c/", "/s640/")
        slug = link.rstrip("/").split("/")[-1].replace(".html", "")
        cats = [c["term"] for c in e.get("category", [])]
        out.append(
            {
                "title": e["title"]["$t"],
                "slug": slug,
                "body": clean_body(content),
                "image": img,
                "category": cats[0] if cats else "أخبار",
                "tags": cats,
                "sourceUrl": link,
                "publishedAt": e["published"]["$t"],
            }
        )
    return out


def existing_slugs(token):
    slugs = set()
    page = ""
    for _ in range(10):
        url = f"{FS}/articles?pageSize=300&mask.fieldPaths=slug" + (f"&pageToken={page}" if page else "")
        d = get_json(url, token)
        for doc in d.get("documents", []):
            s = doc.get("fields", {}).get("slug", {}).get("stringValue")
            if s:
                slugs.add(s)
        page = d.get("nextPageToken", "")
        if not page:
            break
    return slugs


def main():
    token, uid = sign_in()
    have = existing_slugs(token)
    posts = parse_feed()
    added = 0
    failed = []
    for p in posts:
        if p["slug"] in have:
            continue
        doc = {
            "fields": {
                "title": {"stringValue": p["title"]},
                "slug": {"stringValue": p["slug"]},
                "body": {"stringValue": p["body"]},
                "image": {"stringValue": p["image"]},
                "category": {"stringValue": p["category"]},
                "tags": {"arrayValue": {"values": [{"stringValue": t} for t in p["tags"]]}},
                "sourceUrl": {"stringValue": p["sourceUrl"]},
                "publishedAt": {"timestampValue": p["publishedAt"]},
                "authorId": {"stringValue": uid},
                "authorName": {"stringValue": "ملعب الكورة"},
                "status": {"stringValue": "pending"},
            }
        }
        try:
            created = post_json(f"{FS}/articles", doc, token)
            name = created.get("name", "")
            doc_id = name.split("/")[-1]
            patch_json(
                f"{FS}/articles/{doc_id}?updateMask.fieldPaths=status&updateMask.fieldPaths=updatedAt",
                {
                    "fields": {
                        "status": {"stringValue": "published"},
                        "updatedAt": {"timestampValue": __import__("datetime").datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")},
                    }
                },
                token,
            )
            added += 1
        except urllib.error.HTTPError as e:
            failed.append((p["slug"], e.code, e.read().decode()[:120]))
    print(json.dumps({"posts": len(posts), "existing": len(have), "added": added, "failed": failed[:5]}, ensure_ascii=False))
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
