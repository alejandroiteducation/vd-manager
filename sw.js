/* VD Manager · service worker (PWA). Estrategia: RED PRIMERO para todo lo de la app (así cada versión nueva llega al recargar)
   y, solo si no hay conexión, lo último guardado. Firebase, Google, YouTube y CDN no se tocan (van siempre directos).
   Subir VERSION con cada versión de la app (la prueba test-pwa la compara con APP_VERSION). */
const VERSION = "0.32-PWA";
const CACHE = "vdm-" + VERSION;
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); });
self.addEventListener("message", e => { if (e.data === "skipWaiting") self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("vdm-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url); if (u.origin !== self.location.origin) return;           // Firebase, gstatic, YouTube, jsDelivr: directo
  e.respondWith(fetch(r).then(res => {
    if (res && res.ok && res.type === "basic") { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)).catch(() => {}); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: r.mode === "navigate" }).then(m => m || (r.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});
