var CACHE = 'kol-dmama-v93';
var FILES = ["./", "index.html", "style.css", "config.js", "meditations.js", "meditations-more.js", "audio.js", "render.js", "store.js", "app.js", "manifest.webmanifest", "icon-192.png", "i18n.js", "meditations-en.js", "sounds/waterfall.mp3", "sounds/jungle.mp3", "fonts/bellefair-hebrew-400-normal.woff2", "fonts/bellefair-latin-400-normal.woff2", "fonts/heebo-hebrew-300-normal.woff2", "fonts/heebo-hebrew-400-normal.woff2", "fonts/heebo-hebrew-500-normal.woff2", "fonts/heebo-hebrew-600-normal.woff2", "fonts/heebo-latin-300-normal.woff2", "fonts/heebo-latin-400-normal.woff2", "fonts/heebo-latin-500-normal.woff2", "fonts/heebo-latin-600-normal.woff2"];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf('kol-dmama-') === 0 && x !== CACHE; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) {
    if (r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
