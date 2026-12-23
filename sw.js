var CACHE = 'kol-dmama-v111';
var FILES = ["./", "index.html", "style.css", "brush.css", "fonts/ayin-wide.woff2", "brush.js", "art/dab-camel.webp", "art/dab-mint.webp", "art/dab-sage.webp", "art/dab-sea.webp", "art/enso-day.webp", "art/enso-night.webp", "art/hills-day.webp", "art/hills-night.webp", "art/line-day.webp", "art/line-night.webp", "art/paper-day.webp", "art/paper-night.webp", "art/sprig-day.webp", "art/sprig-night.webp", "art/under.webp", "config.js", "meditations.js", "meditations-more.js", "audio.js", "render.js", "mp3-worker.js", "vendor/lame.js", "store.js", "share.js", "app.js", "manifest.webmanifest", "icon-192.png", "i18n.js", "meditations-en.js", "sounds/waterfall.mp3", "sounds/jungle.mp3", "fonts/bellefair-hebrew-400-normal.woff2", "fonts/bellefair-latin-400-normal.woff2", "fonts/heebo-hebrew-300-normal.woff2", "fonts/heebo-hebrew-400-normal.woff2", "fonts/heebo-hebrew-500-normal.woff2", "fonts/heebo-hebrew-600-normal.woff2", "fonts/heebo-latin-300-normal.woff2", "fonts/heebo-latin-400-normal.woff2", "fonts/heebo-latin-500-normal.woff2", "fonts/heebo-latin-600-normal.woff2"];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'no-cache' }); })); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf('kol-dmama-') === 0 && x !== CACHE; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  /* ציורים וגופנים: קודם מהמכשיר, מיד. הם מתחלפים רק כשמספר הגרסה למעלה עולה */
  if (/\/(art|fonts)\/[^/]+$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
        return hit || fetch(e.request).then(function (r) { if (r.status === 200) c.put(e.request, r.clone()); return r; });
      });
    }));
    return;
  }
  /* קוד: מהרשת כדי לקבל עדכונים, אבל אם הרשת איטית לא מחכים לה יותר משנייה */
  if (/(\.(js|css|html|webmanifest)|\/)$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
        var net = fetch(e.request, { cache: 'no-cache' }).then(function (r) { if (r.status === 200) c.put(e.request, r.clone()); return r; });
        if (!hit) return net;
        return Promise.race([net.catch(function () { return hit; }), new Promise(function (ok) { setTimeout(function () { ok(hit); }, 1000); })]);
      });
    }));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) {
    if (r.status === 200) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
