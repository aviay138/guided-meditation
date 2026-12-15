var CACHE = 'kol-dmama-v1';
var FILES = ["./", "index.html", "style.css", "config.js", "meditations.js", "audio.js", "store.js", "app.js", "manifest.webmanifest", "icon-192.png", "fonts/assistant-hebrew-400-normal.woff2", "fonts/assistant-hebrew-600-normal.woff2", "fonts/assistant-latin-400-normal.woff2", "fonts/assistant-latin-600-normal.woff2", "fonts/frank-ruhl-libre-hebrew-300-normal.woff2", "fonts/frank-ruhl-libre-hebrew-500-normal.woff2", "fonts/frank-ruhl-libre-latin-300-normal.woff2", "fonts/frank-ruhl-libre-latin-500-normal.woff2"];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf('kol-dmama-') === 0 && x !== CACHE; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
