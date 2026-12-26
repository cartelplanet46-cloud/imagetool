/* Offline support. Built by build/build.mjs: edit build/sw.js, not this file.
   Everything is fetched fresh from the network first; the cache is used only when the device is offline,
   so updates show immediately. The app itself is saved on the first visit, so tools work offline from then on. */
const CACHE = 'cp-image-tools-ca948926';
const CORE = ["/","/assets/css/app.a1c84311.css","/assets/js/lib.d2c0189c.js","/assets/js/meta.6b82c932.js","/assets/js/calc.b2fc4875.js","/assets/js/svg.5115b15d.js","/assets/js/pixels.bbdea9c6.js","/assets/js/presets.205d54f0.js","/assets/js/tools.bd411ae5.js","/assets/js/app.652ebee7.js","/assets/img/logo.webp","/favicon.ico","/site.webmanifest","/icon-192.png"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(req, req.mode === 'navigate' ? { cache: 'no-cache' } : undefined).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('/') : Response.error())))
  );
});
