/* VD Manager · Motor común de los juegos y los deberes (Fase 14D, bloque 1). Funciones puras: no tocan la página ni Firebase.
   Funciona en el navegador (window.MOTOR) y en node (module.exports). Lo usan js/game.js (Classic y Ruleta, en todas sus modalidades)
   y js/hw.js (deberes de Classic y Ruleta). Tenis y Flota pasan al motor común en el bloque 2.

   El juego pone el ritmo y los puntos; la PREGUNTA pone el tipo, la forma de responder, el tiempo y los puntos (×2, 👑 jefe = ×3):
   · los 14 tipos (y «Elegir») → instancia de la pieza común: {t: "vq", I: VQ.preparar(…)} (una sola para todos: la pizarra y los móviles ven lo mismo)
   · 🎲 (ficha de palabra) → como siempre, con el generador de los juegos (QG: tildes, cromos, estadística y sus 21 formas), según los tipos elegidos
   Cada elemento lleva: tm (segundos; sin él = sin límite) · pt (2 o 3) · qid (id de la pregunta) · ck (clave para la estadística y los cromos) · bk (nº de set)

   construir(o) → {qs, salta: {tipo: n}, sinTipo, ids, auds, cr, tipos}
     o.sets   [{id, name, tiempo, grupos, qs: [preguntas del modelo con su id]}]
     o.game   "classic" | "ruleta" | …     o.types  tipos de QG para las 🎲     o.cats   categorías de tildes
     o.n      nº de elementos (0 = todas una vez) · si pide más que las que hay, se dan más vueltas (las 🎲 cambian de forma; las demás, de orden)
     o.ord    "rand" (aleatorio) | "set" (en el orden del set)          o.seed   semilla          o.imgOf(palabra) · o.hasImg(id)
   resumen(qs, game) → {total, usa, salta: {tipo: n}}: lo que dice la ficha de cada juego («3 de 🗣 Voz no se usan»). */
(function (root) {
  "use strict";
  const req = f => { try { return require("./" + f); } catch (e) { return null; } };
  const QG = root.QG || (typeof require !== "undefined" ? req("qgen.js") : null);
  const QM = root.QM || (typeof require !== "undefined" ? req("preguntas.js") : null);
  const VQ = root.VQ || (typeof require !== "undefined" ? req("vq.js") : null);

  /* qué tipos admite cada juego (null = todos). Tenis y Flota: los de siempre hasta el bloque 2 */
  const ADMITE = { classic: null, ruleta: null, board: null, tenis: ["auto", "elegir", "elegir_audio"], flota: ["auto", "elegir", "elegir_audio"] };
  const admite = (game, tipo) => { const L = ADMITE[game]; return !L || L.includes(tipo); };
  const MOVIL = ["classic", "ruleta"];                          // juegos que ya usan el motor común (bloque 1)
  const usaMotor = game => MOVIL.includes(game);
  const mult = q => q && q.puntos === "jefe" ? 3 : q && (q.puntos === 2 || q.puntos === "2") ? 2 : 1;
  /* tiempo de una pregunta: 0 = sin límite · vacío = el del set */
  function tiempoDe(q, set) { if (q && q.tiempo === 0) return 0; if (q && q.tiempo > 0) return Math.min(300, q.tiempo); const t = +((set || {}).tiempo); return t > 0 ? Math.min(300, t) : 0; }
  const W_TYPES = () => QG.ORDER.filter(t => QG.TYPES[t].g !== "q");          // las 🎲 (palabras y tildes); «Elegir» ya no se convierte en otra cosa

  /* ---------- azar con semilla ---------- */
  const rng = seed => VQ && VQ.rng ? VQ.rng(seed) : Math.random;
  const shuffle = (a, R) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function resumen(qs, game) {
    const salta = {}; let usa = 0;
    (qs || []).forEach(q => { if (!q) return; if (admite(game, q.tipo)) usa++; else salta[q.tipo] = (salta[q.tipo] || 0) + 1; });
    return { total: (qs || []).length, usa, salta };
  }

  function construir(o) {
    o = o || {}; const R = rng(o.seed != null ? o.seed : String(Math.random())), salta = {}, game = o.game || "classic";
    const entries = [], cardsBy = [], ckOf = {};
    (o.sets || []).forEach((S, bi) => {
      const cards = []; cardsBy.push(cards);
      (S.qs || []).forEach(q0 => {
        const q = Object.assign(QM.normalizar(q0), { id: q0.id });
        if (!admite(game, q.tipo)) { salta[q.tipo] = (salta[q.tipo] || 0) + 1; return; }
        if (q.tipo !== "auto" && QM.validar(q).length) { salta[q.tipo] = (salta[q.tipo] || 0) + 1; return; }     // incompleta: no se juega
        const lt = QM.aLegacyTipo(q.tipo);
        if (lt) {                                                             // 🎲 y Elegir: ficha antigua para el contexto (distractores, cromos, estadística)
          const c = QM.aLegacy(q); if (c) {
            if (c.type !== "q" && !c.img && !c.imgM && o.imgOf) { const im = o.imgOf(c.es); if (im) c.img = im; }
            if (c.img && o.hasImg && !o.hasImg(c.img)) delete c.img;
            c._qid = q.id; cards.push(c); ckOf[q.id] = QG.cardKey(c);
          }
        }
        entries.push({ bi, q, set: S, auto: q.tipo === "auto" });
      });
    });
    const ctx = QG.context((o.sets || []).map((S, bi) => ({ id: S.id, name: S.name, cards: cardsBy[bi] })), o.cats);
    const byQ = {}; ctx.all.forEach(c => { if (c._qid != null) byQ[c._qid] = c; });
    /* 🎲: tipos elegidos que encajan con cada ficha (intrusa / odd no dependen de una ficha) */
    const types = (o.types || []).filter(t => QG.TYPES[t] && QG.TYPES[t].g !== "q" && QG.usable(t, ctx));
    const libres = types.filter(t => t === "intrusa" || t === "odd");
    let sinTipo = 0;
    const list0 = entries.filter(e => {
      if (!e.auto) return true;
      const c = byQ[e.q.id]; e.card = c;
      e.comp = c ? types.filter(t => t !== "intrusa" && t !== "odd" && QG.compat(t, c, ctx)).concat(libres) : [];
      if (!e.comp.length) { sinTipo++; return false; }
      return true;
    });
    /* banco de respuestas del set (incorrectas automáticas y 🎲 de la pieza común) y grupos */
    const pool = [], grupos = [];
    ctx.all.forEach(c => { if (c.type === "q") { if (c.a) pool.push(c.a); } else if (c.es) pool.push(((c.art ? c.art + " " : "") + c.es).trim()); });
    entries.forEach(e => { if (!e.auto && e.q.tipo !== "elegir" && e.q.tipo !== "elegir_audio") { (e.q.correcta || []).slice(0, 1).forEach(x => pool.push(x));
      if (e.q.texto && ["letras", "anagrama", "ahorcado", "dictado", "voz", "clasifica"].includes(e.q.tipo)) pool.push(e.q.texto); } });
    (o.sets || []).forEach(S => (S.grupos || []).forEach(g => grupos.push(g)));
    const POOL = [...new Set(pool.filter(Boolean))], GRUPOS = [...new Set(grupos.filter(Boolean))];
    let cycle = [];
    const pickType = comp => {                                                // rota los tipos (como hacía la lista de siempre) entre los que encajan
      for (let k = 0; k < 2; k++) { if (!cycle.length) cycle = shuffle(types, R); const i = cycle.findIndex(t => comp.includes(t)); if (i >= 0) return cycle.splice(i, 1)[0]; cycle = []; }
      return comp[Math.floor(R() * comp.length)];
    };
    function item(e, round) {
      const q = e.q; let it = null;
      if (e.auto) {
        const tried = new Set();
        while (!it && tried.size < e.comp.length) {
          const t = pickType(e.comp.filter(x => !tried.has(x))); if (!t) break; tried.add(t);
          it = t === "intrusa" ? QG.buildIntrusa(ctx) : t === "odd" ? QG.buildOdd(ctx) : QG.build(t, e.card, ctx);
          if (it && t !== "intrusa" && t !== "odd") { it.ck = QG.cardKey(e.card); it.bk = e.bi; }
        }
        if (!it) return null;
        if ((q.otras || []).length && QG.TYPES[it.t] && ["wr", "hu"].includes(QG.TYPES[it.t].k)) it.al = [...(it.al || []), ...q.otras];
        if (q.compara === "contiene") it.cm = "c";
      } else {
        const I = VQ.preparar(q, { pool: POOL, grupos: GRUPOS, tiempo: e.set.tiempo, imgOf: o.imgOf, seed: (o.seed || "") + ":" + q.id + ":" + round });
        it = { t: "vq", I, ck: ckOf[q.id] || "x:" + q.id, bk: e.bi, lbl: (QM.ICO[I.tipo] || "") + " " + String(I.texto || I.sol || "").slice(0, 80) };
      }
      it.qid = q.id;
      const tm = tiempoDe(q, e.set); if (tm > 0) it.tm = tm; else delete it.tm;
      const m = mult(q); if (m > 1) it.pt = m;
      return it;
    }
    const N = o.n > 0 ? o.n : list0.length, out = [];
    for (let round = 0; out.length < N && list0.length && round < 60; round++) {
      let seq = o.ord === "set" ? list0 : shuffle(list0, R);
      if (round && seq.length > 1 && out.length && seq[0].q.id === out[out.length - 1].qid) seq = [seq[1], seq[0], ...seq.slice(2)];
      for (const e of seq) { if (out.length >= N) break; const it = item(e, round); if (it) out.push(it); }
    }
    /* imágenes y audios que hay que copiar a la sala o a los deberes */
    const ids = new Set(), auds = new Set();
    out.forEach(q => {
      if (q.im) ids.add(q.im); (q.pr || []).forEach(p => p.l && p.l.im && ids.add(p.l.im));
      if (q.t === "vq") { const I = q.I, m = I.media || {}; if (m.img) ids.add(m.img); (I.opts || []).forEach(x => x.img && ids.add(x.img)); (I.pares || []).forEach(x => x.img && ids.add(x.img));
        if (m.aud && m.aud !== "tts") auds.add(m.aud); }
    });
    const cr = QG.cromoInfo(ctx, out);
    const tipos = [...new Set(out.map(q => q.t === "vq" ? q.I.tipo : q.t))];
    return { qs: out, salta, sinTipo, ids: [...ids], auds: [...auds], cr, tipos, ctx };
  }

  const api = { ADMITE, admite, usaMotor, mult, tiempoDe, resumen, construir, W_TYPES, version: 1 };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.MOTOR = api;
})(typeof window !== "undefined" ? window : globalThis);
