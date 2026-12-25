/* VD Manager · service worker (PWA) · 13.0 (14.0: también data/, para «A mi burro» sin conexión — AUD-015)
   - Al instalarse guarda la app COMPLETA (SHELL: página, css, js, textos, iconos y avatares) dentro de waitUntil: si falla un archivo,
     la instalación falla y el navegador lo reintenta (antes se daba por buena sin nada guardado).
   - RED PRIMERO para todo lo de la app (así cada versión nueva llega al recargar) y, sin conexión, lo guardado.
   - Las páginas de la app (/, /index.html, con o sin ?pin=… ?hw=…) se guardan como UNA sola copia (sin variantes por parámetros).
   - Firebase, Google, YouTube y CDN no se tocan (van siempre directos).
   - Subir VERSION con cada versión de la app (la prueba test-pwa la compara con APP_VERSION) y mantener SHELL completa
     (test-13-0-offline lo comprueba: todo archivo de la app debe estar aquí). */
const VERSION = "0.43-b2.1";
const BUILD = "e5ae1b3";                                  // 14D·b2 (AUD-025): sello de los archivos (pruebas/sello.py --escribir): con cada cambio, copia sin conexión nueva
const CACHE = "vdm-" + VERSION + (BUILD ? "-" + BUILD : "");
const SHELL = [
  "./", "./index.html", "./manifest.webmanifest", "./data/a-mi-burro.json", "./icons/apple-touch-icon.png", "./icons/favicon-32.png", "./icons/icon-192.png",
  "./icons/icon-512.png", "./icons/maskable-512.png", "./css/ex.css", "./css/frame.css", "./css/se.css", "./css/clase.css", "./css/game.css", "./css/lesson.css", "./css/cuentas.css", "./css/bib.css", "./css/com.css", "./css/nav.css", "./css/story.css",
  "./css/stu.css", "./css/video.css", "./css/vlib.css", "./i18n/ac.js", "./i18n/en.js", "./i18n/es.js", "./i18n/et.js", "./i18n/ex.js",
  "./i18n/f13.js", "./i18n/fl.js", "./i18n/guia.js", "./i18n/pz.js", "./i18n/ru.js", "./i18n/s14.js", "./i18n/s14a.js", "./i18n/s14c.js", "./i18n/s14d.js", "./i18n/s14d2.js", "./i18n/s3a0.js", "./i18n/s3a.js", "./i18n/s14f.js", "./i18n/s39b3.js", "./i18n/s39b4.js", "./i18n/s39b5.js", "./i18n/s39b6.js", "./i18n/s39b7.js", "./i18n/s40b5.js", "./i18n/s40b6.js", "./i18n/s41b1.js", "./i18n/s41b2.js", "./i18n/s41b3.js", "./i18n/s41b4.js", "./i18n/s42b1.js", "./i18n/s42b12.js", "./i18n/s43b1.js", "./i18n/s43b11.js", "./i18n/s43b12.js", "./i18n/s43b2.js", "./i18n/en-ui.js", "./i18n/st.js", "./i18n/tn.js", "./i18n/vd.js", "./i18n/vl.js",
  "./js/avatars.js", "./js/encuadre.js", "./js/cuentas.js", "./js/copia.js", "./js/revisa.js", "./js/bib.js", "./js/sug.js", "./js/offline.js", "./js/com.js", "./js/nav.js", "./js/orden.js", "./js/nuevo.js", "./js/ex-core.js", "./js/ex.js", "./js/flash.js", "./js/flota.js", "./js/game.js", "./js/hw.js",
  "./js/nickfilter.js", "./js/preguntas.js", "./js/formas.js", "./js/leerset.js", "./js/tplset.js", "./js/tablero.js", "./js/clase.js", "./js/informe.js", "./js/vq.js", "./js/motor.js", "./js/mando.js", "./js/seteditor.js", "./js/importar.js", "./js/prefs.js", "./js/puzzles.js", "./js/qgen.js", "./js/qrcode.js", "./js/ruleta-bank.js", "./js/sets.js", "./js/silabeo.js", "./js/story-core.js",
  "./js/story-lesson.js", "./js/story-vista.js", "./js/story-act.js", "./js/story-rewards.js", "./js/story-stats.js", "./js/story-student.js", "./js/story.js", "./js/students.js",
  "./js/tenis.js", "./js/traduccion.js", "./js/frases.js", "./js/diccionario.js", "./js/trmenu.js", "./js/video-live.js", "./js/video.js", "./js/vlib.js", "./avatars/a01.webp", "./avatars/a02.webp", "./avatars/a03.webp",
  "./avatars/a04.webp", "./avatars/a05.webp", "./avatars/a06.webp", "./avatars/a07.webp", "./avatars/a08.webp", "./avatars/a09.webp",
  "./avatars/a10.webp", "./avatars/a11.webp", "./avatars/a12.webp", "./avatars/a13.webp", "./avatars/a14.webp", "./avatars/a15.webp",
  "./avatars/a16.webp", "./avatars/a17.webp", "./avatars/a18.webp", "./avatars/a19.webp", "./avatars/a20.webp", "./avatars/a21.webp",
  "./avatars/a22.webp", "./avatars/a23.webp", "./avatars/a24.webp", "./avatars/a25.webp", "./avatars/a26.webp", "./avatars/a27.webp",
  "./avatars/a28.webp", "./avatars/a29.webp", "./avatars/a30.webp", "./avatars/p01.webp", "./avatars/p02.webp", "./avatars/p03.webp", "./avatars/p04.webp", "./avatars/p05.webp", "./avatars/p06.webp", "./avatars/p07.webp", "./avatars/p08.webp", "./avatars/p09.webp", "./avatars/p10.webp", "./avatars/p11.webp", "./avatars/p12.webp", "./avatars/f-ar.webp", "./avatars/f-au.webp", "./avatars/f-br.webp",
  "./avatars/f-ca.webp", "./avatars/f-cl.webp", "./avatars/f-cn.webp", "./avatars/f-co.webp", "./avatars/f-cu.webp", "./avatars/f-de.webp",
  "./avatars/f-dk.webp", "./avatars/f-ee.webp", "./avatars/f-eg.webp", "./avatars/f-es.webp", "./avatars/f-fi.webp", "./avatars/f-fr.webp",
  "./avatars/f-gb.webp", "./avatars/f-il.webp", "./avatars/f-in.webp", "./avatars/f-ir.webp", "./avatars/f-it.webp", "./avatars/f-jp.webp",
  "./avatars/f-lt.webp", "./avatars/f-lv.webp", "./avatars/f-ma.webp", "./avatars/f-mx.webp", "./avatars/f-no.webp", "./avatars/f-paz.webp",
  "./avatars/f-pe.webp", "./avatars/f-pl.webp", "./avatars/f-ps.webp", "./avatars/f-pt.webp", "./avatars/f-ru.webp", "./avatars/f-se.webp",
  "./avatars/f-ua.webp", "./avatars/f-un.webp", "./avatars/f-us.webp", "./avatars/f-za.webp"
];
/* 15C: archivos que solo se piden cuando hacen falta (el diccionario, solo el profesor al traducir). No se guardan al instalar; una vez pedidos, quedan en la copia. */
const A_DEMANDA = ["./data/diccionario.json.gz"];
const SCOPE = new URL("./", self.location).pathname;
const PAGE = new URL("./index.html", self.location).href;
const isPage = u => u.pathname === SCOPE || u.pathname === SCOPE + "index.html";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(f => new Request(f, { cache: "reload" })))));
});
self.addEventListener("message", e => { if (e.data === "skipWaiting") self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("vdm-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url); if (u.origin !== self.location.origin) return;            // Firebase, gstatic, YouTube, jsDelivr: directo
  const page = r.mode === "navigate" && isPage(u), key = page ? PAGE : u.origin + u.pathname;
  e.respondWith(fetch(r).then(res => {
    if (res && res.ok && res.type === "basic" && !r.headers.has("range")) { const cp = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, cp)).catch(() => {})); }
    return res;
  }).catch(() => caches.open(CACHE).then(c => c.match(key)).then(m => m || (r.mode === "navigate" ? caches.match(PAGE) : Response.error()))));
});
