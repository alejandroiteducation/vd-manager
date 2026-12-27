/* VD Manager · service worker (PWA) · 13.0 (14.0: también data/, para «A mi burro» sin conexión — AUD-015)
   - Al instalarse guarda la app COMPLETA (SHELL: página, css, js, textos, iconos y avatares) dentro de waitUntil: si falla un archivo,
     la instalación falla y el navegador lo reintenta (antes se daba por buena sin nada guardado).
   - RED PRIMERO para todo lo de la app (así cada versión nueva llega al recargar) y, sin conexión, lo guardado.
   - Las páginas de la app (/, /index.html, con o sin ?pin=… ?hw=…) se guardan como UNA sola copia (sin variantes por parámetros).
   - Firebase, Google, YouTube y CDN no se tocan (van siempre directos).
   - Subir VERSION con cada versión de la app (la prueba test-pwa la compara con APP_VERSION) y mantener SHELL completa
     (test-13-0-offline lo comprueba: todo archivo de la app debe estar aquí). */
const VERSION = "0.46-b1";
const BUILD = "8ab67da";                                  // 14D·b2 (AUD-025): sello de los archivos (pruebas/sello.py --escribir): con cada cambio, copia sin conexión nueva
const CACHE = "vdm-" + VERSION + (BUILD ? "-" + BUILD : "");
const SHELL = [
  "./", "./index.html", "./manifest.webmanifest", "./data/a-mi-burro.json", "./icons/apple-touch-icon.png", "./icons/favicon-32.png", "./icons/icon-192.png",
  "./icons/icon-512.png", "./icons/maskable-512.png", "./css/tema.css", "./css/letra.css", "./css/ui.css", "./css/listas.css", "./css/verbos.css", "./css/gestion.css", "./css/finales.css", "./css/alumno.css", "./css/escenas.css", "./fonts/onest-latin.woff2", "./fonts/iconos.woff2", "./js/tema.js", "./js/portadas.js", "./js/verbos.js", "./i18n/s44b1.js", "./css/ex.css", "./css/frame.css", "./css/se.css", "./css/clase.css", "./css/game.css", "./css/lesson.css", "./css/cuentas.css", "./css/bib.css", "./css/com.css", "./css/nav.css", "./css/story.css",
  "./css/stu.css", "./css/video.css", "./css/vlib.css", "./i18n/ac.js", "./i18n/en.js", "./i18n/es.js", "./i18n/et.js", "./i18n/ex.js",
  "./i18n/f13.js", "./i18n/fl.js", "./i18n/guia.js", "./i18n/pz.js", "./i18n/ru.js", "./i18n/s14.js", "./i18n/s14a.js", "./i18n/s14c.js", "./i18n/s14d.js", "./i18n/s14d2.js", "./i18n/s3a0.js", "./i18n/s3a.js", "./i18n/s14f.js", "./i18n/s39b3.js", "./i18n/s39b4.js", "./i18n/s39b5.js", "./i18n/s39b6.js", "./i18n/s39b7.js", "./i18n/s40b5.js", "./i18n/s40b6.js", "./i18n/s41b1.js", "./i18n/s41b2.js", "./i18n/s41b3.js", "./i18n/s41b4.js", "./i18n/s42b1.js", "./i18n/s42b12.js", "./i18n/s43b1.js", "./i18n/s43b11.js", "./i18n/s43b12.js", "./i18n/s43b2.js", "./i18n/en-ui.js", "./i18n/st.js", "./i18n/tn.js", "./i18n/vd.js", "./i18n/vl.js",
  "./js/avatars.js", "./js/encuadre.js", "./js/cuentas.js", "./js/copia.js", "./js/revisa.js", "./js/bib.js", "./js/sug.js", "./js/offline.js", "./js/com.js", "./js/nav.js", "./js/orden.js", "./js/nuevo.js", "./js/ex-core.js", "./js/ex.js", "./js/flash.js", "./js/flota.js", "./js/game.js", "./js/hw.js",
  "./js/nickfilter.js", "./js/preguntas.js", "./js/formas.js", "./js/leerset.js", "./js/tplset.js", "./js/tablero.js", "./js/clase.js", "./js/informe.js", "./js/vq.js", "./js/motor.js", "./js/mando.js", "./js/seteditor.js", "./js/importar.js", "./js/prefs.js", "./js/puzzles.js", "./js/qgen.js", "./js/qrcode.js", "./js/ruleta-bank.js", "./js/sets.js", "./js/silabeo.js", "./js/story-core.js",
  "./js/escenas.js", "./js/finales.js", "./js/story-lesson.js", "./js/story-vista.js", "./js/story-act.js", "./js/story-rewards.js", "./js/story-stats.js", "./js/story-student.js", "./js/story.js", "./js/students.js",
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
/* v0.44-b6: también las imágenes de los escenarios (esc/): cada una, la primera vez que se ve. */
const A_DEMANDA = ["./data/diccionario.json.gz", "./js/trformas.js", "./js/verbos-ui.js", "./css/verbos-ui.css", "./i18n/s44vb.js", "./css/arcade.css", "./i18n/s45.js", "./js/rondas.js", "./js/mercado.js", "./js/arcade.js", "./js/jugador.js", "./js/juegos.js", "./css/tabla.css", "./i18n/s45t.js", "./js/tabla.js", "./css/solo.css", "./i18n/s45s.js", "./js/solo.js", "./css/jugadas.css", "./i18n/s46.js", "./js/bask-cine.js", "./js/bask-son.js", "./js/basket.js", "./js/jugadas.js", "./fonts/bungee-latin.woff2", "./fonts/bungee-ext.woff2", "./img/bask/balon.webp", "./img/bask/canasta.webp", "./img/bask/chica-1-tiro.webp", "./img/bask/chica-2-al-aro.webp", "./img/bask/chica-3-defensa.webp", "./img/bask/chica-4-reacciones.webp", "./img/bask/chica-5-final.webp", "./img/bask/chica-6-mates.webp", "./img/bask/chico-1-tiro.webp", "./img/bask/chico-2-al-aro.webp", "./img/bask/chico-3-defensa.webp", "./img/bask/chico-4-reacciones.webp", "./img/bask/chico-5-final.webp", "./img/bask/chico-6-mates.webp", "./img/bask/cofres.webp", "./img/bask/modelo-chica.webp", "./img/bask/modelo-chico.webp", "./img/bask/pabellon-horizontal.webp", "./img/bask/pabellon-vertical.webp", "./img/bask/uuuh.mp3", "./img/bask/vitores.mp3",
  "./avatars/f-kr.webp", "./avatars/f-jm.webp", "./avatars/f-ke.webp", "./avatars/f-gq.webp", "./fonts/onest-ext.woff2", "./fonts/onest-cir.woff2", "./fonts/OFL.txt", "./esc/argentina/bariloche.webp", "./esc/argentina/buenos-aires.webp", "./esc/argentina/camino-h.webp", "./esc/argentina/camino-v.webp", "./esc/argentina/cordoba.webp", "./esc/argentina/mapa.webp",
  "./esc/argentina/mendoza.webp", "./esc/argentina/salta.webp", "./esc/argentina/ushuaia.webp", "./esc/colombia/bogota.webp", "./esc/colombia/cali.webp", "./esc/colombia/camino-h.webp",
  "./esc/colombia/camino-v.webp", "./esc/colombia/cartagena.webp", "./esc/colombia/leticia.webp", "./esc/colombia/mapa.webp", "./esc/colombia/medellin.webp", "./esc/colombia/santa-marta.webp",
  "./esc/comun/guia-anima.webp", "./esc/comun/guia-celebra.webp", "./esc/comun/guia-neutra.webp", "./esc/comun/guia-saluda.webp", "./esc/comun/guia-vuela.webp", "./esc/comun/jefe-discurso.webp",
  "./esc/comun/jefe-reta.webp", "./esc/comun/jefe-roba.webp", "./esc/comun/jefe-vencido.webp", "./esc/comun/obj-base.webp", "./esc/comun/obj-cartas.webp", "./esc/comun/obj-cofre.webp",
  "./esc/comun/obj-escucha.webp", "./esc/comun/obj-especial.webp", "./esc/comun/obj-final.webp", "./esc/comun/obj-juego.webp", "./esc/comun/obj-lectura.webp", "./esc/comun/obj-repaso.webp",
  "./esc/comun/obj-teoria.webp", "./esc/comun/obj-video.webp", "./esc/espana/barcelona.webp", "./esc/espana/camino-h.webp", "./esc/espana/camino-v.webp", "./esc/espana/granada.webp",
  "./esc/espana/madrid.webp", "./esc/espana/mapa.webp", "./esc/espana/santiago.webp", "./esc/espana/sevilla.webp", "./esc/espana/valencia.webp", "./esc/guinea/bata.webp",
  "./esc/guinea/camino-h.webp", "./esc/guinea/camino-v.webp", "./esc/guinea/ciudad-de-la-paz.webp", "./esc/guinea/ebebiyin.webp", "./esc/guinea/evinayong.webp", "./esc/guinea/luba.webp",
  "./esc/guinea/malabo.webp", "./esc/guinea/mapa.webp", "./esc/mexico/camino-h.webp", "./esc/mexico/camino-v.webp", "./esc/mexico/ciudad-de-mexico.webp", "./esc/mexico/guadalajara.webp",
  "./esc/mexico/mapa.webp", "./esc/mexico/merida.webp", "./esc/mexico/monterrey.webp", "./esc/mexico/oaxaca.webp", "./esc/mexico/tijuana.webp", "./esc/piratas/barco-pirata.webp",
  "./esc/piratas/camino-h.webp", "./esc/piratas/camino-v.webp", "./esc/piratas/el-hierro.webp", "./esc/piratas/fuerteventura.webp", "./esc/piratas/gran-canaria.webp", "./esc/piratas/guia-anima.webp",
  "./esc/piratas/guia-celebra.webp", "./esc/piratas/guia-neutra.webp", "./esc/piratas/guia-saluda.webp", "./esc/piratas/jefe-neutro.webp", "./esc/piratas/jefe-reta.webp", "./esc/piratas/jefe-vencido.webp",
  "./esc/piratas/la-gomera.webp", "./esc/piratas/la-graciosa.webp", "./esc/piratas/la-palma.webp", "./esc/piratas/lanzarote.webp", "./esc/piratas/mapa.webp", "./esc/piratas/obj-base.webp",
  "./esc/piratas/obj-cartas.webp", "./esc/piratas/obj-cofre.webp", "./esc/piratas/obj-escucha.webp", "./esc/piratas/obj-especial.webp", "./esc/piratas/obj-final.webp", "./esc/piratas/obj-juego.webp",
  "./esc/piratas/obj-lectura.webp", "./esc/piratas/obj-repaso.webp", "./esc/piratas/obj-teoria.webp", "./esc/piratas/obj-video.webp", "./esc/piratas/tenerife.webp"];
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
