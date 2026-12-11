/* ملعب الكورة — service worker (PWA shell) */
var V = 'mk-v2';
var SHELL = [
  '/',
  '/?src=pwa'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL).catch(function () {}); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { if (k !== V) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // HTML: network first, fall back to cache (offline open)
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0) {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(V).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('/') || new Response(
            '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
            '<meta name="viewport" content="width=device-width,initial-scale=1">' +
            '<title>ملعب الكورة</title><body style="font-family:system-ui;text-align:center;padding:40px;background:#0b1220;color:#fff">' +
            '<h2>مفيش اتصال بالنت</h2><p>افتح الصفحة تاني لما النت يرجع.</p></body></html>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
        });
      })
    );
    return;
  }

  // manifest: network first so updates land
  if (url.pathname.indexOf('manifest') >= 0) {
    e.respondWith(fetch(req).catch(function(){ return caches.match(req); }));
    return;
  }

  // static assets: cache first
  e.respondWith(
    caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(V).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
    })
  );
});
