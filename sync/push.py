#!/usr/bin/env python3
"""Send FCM topic pushes for ملعب الكورة matches.

Runs from GitHub Actions on a schedule. Reads the public 365scores schedule
(the same source the app uses), works out which alerts are due, and sends
FCM HTTP v1 messages to the app's topics:
  mal3ab_soon  - one hour before kickoff
  mal3ab_five  - five minutes before kickoff
  mal3ab_now   - kickoff and final results
  mal3ab_news  - news pushes (not sent here)

The service account JSON comes from the FCM_SERVICE_ACCOUNT secret; nothing
secret is stored in this repository.
"""
import json
import os
import sys
import time
import urllib.request
from datetime import datetime, timezone

PROJECT = os.environ.get("FB_PROJECT", "mal3ab-alkora")
STATE = os.path.join(os.path.dirname(__file__), "push_state.json")
COMPS = [552, 572, 7, 11, 17, 25, 35, 649, 624, 78, 8268, 5096]  # same list the app uses
API = ("https://webws.365scores.com/web/games/?appTypeId=5&langId=27"
       "&timezoneName=Africa/Cairo&userCountryId=63&competitions=" + ",".join(str(c) for c in COMPS))


def load_state():
    try:
        with open(STATE, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def save_state(state):
    with open(STATE, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=1, sort_keys=True)


def fetch_games():
    req = urllib.request.Request(API, headers={"User-Agent": "mal3ab-push/1.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        body = json.loads(r.read().decode("utf-8", "replace"))
    return body.get("games") or []


def parse_start(value):
    if isinstance(value, (int, float)):
        return int(value * 1000) if value < 10_000_000_000 else int(value)
    if isinstance(value, str) and value:
        try:
            return int(datetime.fromisoformat(value).timestamp() * 1000)
        except ValueError:
            return None
    return None


def due_alerts(games, now_ms):
    out = []
    for g in games:
        gid = str(g.get("id"))
        start = parse_start(g.get("startTime"))
        if not gid or start is None:
            continue
        home = (g.get("homeCompetitor") or {}).get("name") or "الفريق الأول"
        away = (g.get("awayCompetitor") or {}).get("name") or "الفريق الثاني"
        title = f"{home} × {away}"
        group = g.get("statusGroup")
        delta = start - now_ms
        minutes = max(0, round(delta / 60000))
        if 0 < delta <= 3600_000:
            out.append((f"soon-{gid}-{start}", "mal3ab_soon", title, f"بعد {minutes} دقيقة"))
        if 0 < delta <= 300_000:
            out.append((f"five-{gid}-{start}", "mal3ab_five", title, f"بعد {minutes} دقيقة"))
        if -300_000 < delta <= 0:
            out.append((f"now-{gid}-{start}", "mal3ab_now", title, "ابتدى الآن"))
        if group == 3:
            hs = (g.get("homeCompetitor") or {}).get("score")
            as_ = (g.get("awayCompetitor") or {}).get("score")
            if hs is not None and as_ is not None:
                out.append((f"result-{gid}", "mal3ab_now", "النتيجة النهائية", f"{title}: {hs} - {as_}"))
    return out


def send(topic, title, body):
    from google.oauth2 import service_account
    import google.auth.transport.requests

    raw = os.environ.get("FCM_SERVICE_ACCOUNT")
    if not raw:
        print("FCM_SERVICE_ACCOUNT is not set; nothing sent.")
        return False
    creds = service_account.Credentials.from_service_account_info(
        json.loads(raw), scopes=["https://www.googleapis.com/auth/firebase.messaging"])
    creds.refresh(google.auth.transport.requests.Request())
    payload = json.dumps({"message": {
        "topic": topic,
        "notification": {"title": title, "body": body},
        "android": {"priority": "high", "notification": {"channel_id": "mal3ab_alerts"}},
    }}).encode("utf-8")
    req = urllib.request.Request(
        f"https://fcm.googleapis.com/v1/projects/{PROJECT}/messages:send",
        data=payload,
        headers={"Authorization": f"Bearer {creds.token}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        print(topic, r.status, r.read().decode("utf-8", "replace")[:200])
    return True


def main():
    state = load_state()
    now_ms = int(time.time() * 1000)
    games = fetch_games()
    sent = 0
    for key, topic, head, text in due_alerts(games, now_ms):
        if key in state:
            continue
        try:
            send(topic, head, text)
            state[key] = now_ms
            sent += 1
        except Exception as e:
            print("failed", key, e, file=sys.stderr)
    save_state(state)
    print(f"games={len(games)} sent={sent}")


if __name__ == "__main__":
    main()
