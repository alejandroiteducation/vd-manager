/* VD Manager · v0.46 · 🏀 Baloncesto: reglas, puntos y sorteo de jugadas. Todos contra todos y a ritmo propio, sobre la parte común (js/jugadas.js). A demanda: V.jugadas().
   Dibujo: js/bask-cine.js (BASK) · sonido: js/bask-son.js (BASKSON) · imágenes: img/bask/ · textos: i18n/s46.js (bk_* los del dibujo, bkF_* los avisos)
   Decidido por Alejandro (27/12/2026), en claude/vd-manager/baloncesto-tenis.md §1. Las frecuencias las puso Claude: a ajustar jugando, solo aquí. */
window.BASKET = (function () {
  "use strict";
  const V = () => window.VDC, t = (k, v) => V().t(k, v);
  /* [jugada, puntos, peso normal, peso con mano caliente (3 aciertos seguidos)] */
  const TABLA = [["tiro", 2, 17, 8], ["bandeja", 2, 12, 8], ["entrada", 2, 9, 10], ["mate", 2, 6, 15], ["alley", 2, 4, 9], ["triple", 3, 21, 33], ["libre", 1, 12, 3],
    ["asistencia", 2, 8, 7], ["rebote", 0, 4, 2], ["robo", 0, 3, 2], ["falta", 0, 3, 2]];
  const PTS = { bocina: 3, tapon: 0 }; TABLA.forEach(x => { PTS[x[0]] = x[1]; });
  const DOS = ["tiro", "bandeja", "entrada", "mate", "alley"], MAL = 3500;                 // al fallar, 3,5 s que no se saltan (lo cuenta BASK)
  /* 2 o 3 tapones en un partido de 4 minutos, sea cual sea la clase: cada uno tiene su momento, y lo pone el primero que acierte a partir de ahí. Los mismos en todos los móviles */
  function franjas(id, min) { const n = Math.max(1, Math.min(10, Math.round(min * .55 + RD.azar(id, "nt") * .9))); return Array.from({ length: n }, (_, i) => .12 + .78 * (i + .2 + .6 * RD.azar(id, "t", i)) / n); }      // con un hueco entre uno y otro: nunca dos seguidos
  /* c = {fuego, otros (cuántos), max (puntos del que más tiene), antes (la jugada anterior)} */
  function sortea(c) {
    const vale = k => ["asistencia", "robo", "falta"].includes(k) ? c.otros > 0 : k === "rebote" ? c.max > 1 : true;
    const L = TABLA.filter(x => vale(x[0])).map(x => [x[0], x[c.fuego ? 3 : 2] * (x[0] === c.antes && DOS.includes(x[0]) ? .3 : 1)]);      // la misma canasta dos veces seguidas, menos
    let r = Math.random() * L.reduce((a, x) => a + x[1], 0); for (const [k, w] of L) if ((r -= w) < 0) return k; return "tiro";
  }
  /* lo que hace la jugada k. A: otros() de más a menos puntos · suma(n) · manda(quién, {k, n}) · aviso(clave, datos, grande) · cofre(lista, jugada) → a quién le toca, o null si el partido ha acabado
     → {otro, pts}, o null */
  async function juega(k, A) {
    const L = A.otros(), yo = A.nombre;
    if (k === "asistencia") { const o = await A.cofre(L.slice(-3), k); if (!o) return null; A.suma(2); A.manda(o, { k: "da", n: 2 }); A.aviso("bkF_asistencia", { a: yo, b: o.name }); return { otro: o, pts: 2 }; }
    if (k === "falta") { const o = await A.cofre(L.slice(0, 3), k); if (!o) return null; A.manda(o, { k: "falta" }); A.aviso("bkF_falta", { a: yo, b: o.name }); return { otro: o, pts: 0 }; }
    if (k === "robo") { const o = L[0]; A.manda(o, { k: "robo" }); A.aviso("bkF_robo", { a: yo, b: o.name }); return { otro: o, pts: 0 }; }
    if (k === "rebote") { const o = L[0], n = Math.min(o.score || 0, Math.random() < .5 ? 2 : 3); A.suma(n); A.manda(o, { k: "quita", n }); A.aviso("bkF_rebote", { a: yo, b: o.name, n }); return { otro: o, pts: n }; }
    if (k === "tapon") { L.forEach(o => A.manda(o, { k: "tapon" })); A.aviso("bkF_tapon", { a: yo }, true); return { otro: L[Math.floor(Math.random() * L.length)], pts: 0 }; }
    A.suma(PTS[k]); return { pts: PTS[k] };
  }
  /* lo que me hacen: robo, falta y tapón esperan a mi próximo acierto (se resuelven de uno en uno); lo demás, al momento → {espera} o {suma, tx, bien} */
  function recibe(o, de, tengo) {
    if (o.k === "robo" || o.k === "falta" || o.k === "tapon") return { espera: o.k };
    const n = Math.max(0, Math.round(+o.n || 0));
    if (o.k === "quita") { const q = Math.min(n, tengo); return { suma: -q, tx: t("bkTe_quita", { b: de, n: q }) }; }
    if (o.k === "da") return { suma: n, tx: t("bkTe_da", { b: de, n }), bien: true };
    if (o.k === "cobra") return { suma: n, tx: t("bkTe_cobra", { b: de, n }), bien: true };
    return {};
  }
  /* mi acierto se lo lleva un ataque que tenía pendiente: con el robo, los 2 puntos son para quien robó */
  const sufre = (at, A) => { if (at.k === "robo") A.manda({ uid: at.u }, { k: "cobra", n: 2 }); };

  let baja = null, hay = false;
  const carga = () => baja || (baja = Promise.all([BASK.carga({ ruta: "img/bask/" }), document.fonts && document.fonts.load ? document.fonts.load("20px Bungee", "AÕ").catch(() => 0) : 0]).then(() => { hay = BASK.lista(); if (!hay) baja = null; return hay; }));
  return {
    ico: "🏀", pre: "bk_", MAL, TABLA, PTS, franjas, sortea, juega, recibe, sufre, carga,      // el aspecto y la luz (mio, jugador, distinto…) los pone js/jugadas.js
    listo: () => !!(window.BASK && window.BASKSON), imagenes: () => hay,
    escena: (el, o) => BASK.escena(el, o), cofre: () => BASK.imagen("cofres"), retrato: (cv, j) => BASK.retrato(cv, j),
    sonidos: o => BASKSON(Object.assign({ publico: { vitores: "img/bask/vitores.mp3", uuuh: "img/bask/uuuh.mp3" } }, o)),
    /* qué jugada se enseña en el proyector si hay varias: la más vistosa */
    peso: { tapon: 9, bocina: 7, mate: 6, alley: 6, falta: 5, robo: 5, triple: 4, asistencia: 4, rebote: 4, entrada: 3, bandeja: 2, tiro: 1, libre: 0 }
  };
})();
