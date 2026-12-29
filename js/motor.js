/* VD Manager · Motor común de los juegos y los deberes (Fase 14D, bloque 1). Funciones puras: no tocan la página ni Firebase.
   Funciona en el navegador (window.MOTOR) y en node (module.exports). Lo usan js/game.js (Classic, Ruleta, Tenis, Flota y la Pizarra, en todas
   sus modalidades) y js/hw.js (deberes de todos los juegos y de libre elección). Bloque 2: Tenis, Flota y Pizarra con el motor común; en los duelos
   cada pregunta lleva además dl (nivel D1–D5, D3), tmin (tiempo mínimo por tamaño, D2) y tq (su tiempo, para «el de cada pregunta»).

   El juego pone el ritmo y los puntos; la PREGUNTA pone el tipo, la forma de responder, el tiempo y los puntos (×2, 👑 jefe = ×3):
   · los 14 tipos (y «Elegir») → instancia de la pieza común: {t: "vq", I: VQ.preparar(…)} (una sola para todos: la pizarra y los móviles ven lo mismo)
   · 🎲 (ficha de palabra) → como siempre, con el generador de los juegos (QG: tildes, cromos, estadística y sus 21 formas), según los tipos elegidos
   Cada elemento lleva: tm (segundos; sin él = sin límite) · pt (2 o 3) · qid (id de la pregunta) · ck (clave para la estadística y los cromos) · bk (nº de set)

   construir(o) → {qs, salta: {tipo: n}, sinTipo, ids, auds, cr, tipos}
     o.sets   [{id, name, tiempo, grupos, qs: [preguntas del modelo con su id]}]
     o.game   "classic" | "ruleta" | …     o.types  tipos de QG para las 🎲     o.cats   categorías de tildes
     o.n      nº de elementos (0 = todas una vez) · si pide más que las que hay, se dan más vueltas (las 🎲 cambian de forma; las demás, de orden)
     o.ord    "rand" (aleatorio) | "set" (en el orden del set)          o.seed   semilla          o.imgOf(palabra) · o.hasImg(id)
   resumen(qs, game) → {total, usa, salta: {tipo: n}, por: {tipo: motivo}}: lo que dice la ficha de cada juego («3 de 🗣 Voz no se usan: en un
     duelo no vale»); motivos: «duelo» (Voz en Tenis/Flota) · «incompleta» (le falta algo: QM.validar).
   porque(game, tipo) → motivo o null · noUsa(q) → [{g, why}] (juegos donde no se usa: el editor del set lo marca en cada pregunta). */
(function (root) {
  "use strict";
  const req = f => { try { return require("./" + f); } catch (e) { return null; } };
  const QG = root.QG || (typeof require !== "undefined" ? req("qgen.js") : null);
  const QM = root.QM || (typeof require !== "undefined" ? req("preguntas.js") : null);
  const VQ = root.VQ || (typeof require !== "undefined" ? req("vq.js") : null);
  const TN = root.TN || (typeof require !== "undefined" ? req("tenis.js") : null);

  /* qué tipos NO admite cada juego y por qué (bloque 2, D1): todos valen en todos salvo 🗣 Voz en los duelos (Tenis y Flota, también en la
     Pizarra en modo Tenis y en los deberes de esos juegos): la voz sin reconocimiento la marca a mano el propio alumno, y en un duelo no vale */
  const etiq = I => { const s = String(I.texto || I.sol || ""); return (I.tipo === "ordena" ? s.replace(/_/g, " ") : s).slice(0, 80); };      // fallo 93: el guion bajo solo une palabras en un trozo; no se enseña
  const JUEGOS = ["classic", "ruleta", "tenis", "flota", "futbol", "basket", "board"];
  const NOVALE = { tenis: { voz: "duelo" }, flota: { voz: "duelo" }, futbol: { voz: "duelo" }, boardtenis: { voz: "duelo" }, free: { voz: "duelo" } };     // free = deberes de libre elección (el alumno puede elegir Tenis o Flota)
  const ADMITE = {}; JUEGOS.concat("boardtenis", "free").forEach(g => { ADMITE[g] = NOVALE[g] ? Object.keys(NOVALE[g]).map(t => "-" + t) : null; });   // compatibilidad: null = todos
  const ALIAS = { pick: "classic", gol: "classic", atletismo: "classic", invasion: "classic", zombies: "classic", mercado: "classic" };                                            // b7: 🎁 Pick a Box usa las preguntas igual que Classic
  const juego = g => ALIAS[g] || g;
  const porque = (game, tipo) => (NOVALE[juego(game)] || {})[tipo] || null;            // motivo («duelo»…) o null si se usa
  const admite = (game, tipo) => !porque(game, tipo);
  /* en qué juegos NO se usa una pregunta (lo marca el editor del set: «🎾🚢 ✕» y el motivo) */
  const noUsa = q => q ? JUEGOS.map(g => ({ g, why: porque(g, q.tipo) })).filter(x => x.why) : [];
  const MOVIL = ["classic", "ruleta", "tenis", "flota", "board", "boardtenis", "free", "pick", "futbol", "basket", "gol", "atletismo", "invasion", "zombies", "mercado"];   // juegos con el motor común (Tenis, Flota, Pizarra y deberes de libre elección desde el bloque 2)
  const usaMotor = game => MOVIL.includes(game);
  const mult = q => q && q.puntos === "jefe" ? 3 : q && (q.puntos === 2 || q.puntos === "2") ? 2 : 1;
  /* tiempo de una pregunta: 0 = sin límite · vacío = el del set */
  function tiempoDe(q, set) { if (q && q.tiempo === 0) return 0; if (q && q.tiempo > 0) return Math.min(600, q.tiempo); const t = +((set || {}).tiempo); return t > 0 ? Math.min(600, t) : 0; }
  const W_TYPES = () => QG.ORDER.filter(t => QG.TYPES[t].g !== "q");          // las 🎲 (palabras y tildes); «Elegir» ya no se convierte en otra cosa

  /* ---------- duelos (bloque 2: Tenis, Flota y la Pizarra en modo Tenis) ----------
     D3 · nivel D1–D5 de cada pregunta = el de su tipo, ±1 según su % de aciertos (con ≥ 10 intentos: > 85 % baja uno, < 40 % sube uno).
     Las 🎲 siguen con el nivel de su forma (TN.DT). Sin campo nuevo en la pregunta. */
  const NIVEL = { vf: 1, elegir: 2, elegir_audio: 2, intrusa: 2, clasifica: 3, relaciona: 3, ordena: 3, letras: 3, hueco: 4, anagrama: 4, traduce: 4, escribe: 4, voz: 4, dictado: 5, ahorcado: 5 };
  const nivelTipo = (tipo, modo) => tipo === "hueco" && modo === "elegir" ? 3 : NIVEL[tipo] || 3;
  function nivelDe(it, st) {
    let l = it.t === "vq" ? nivelTipo(it.I.tipo, it.I.modo) : ((TN && TN.DT[it.t]) || 3);
    if (st && st.n >= 10) { const p = st.ok / st.n; if (p > .85) l--; else if (p < .4) l++; }
    return Math.max(1, Math.min(5, l));
  }
  /* D2 · tiempo mínimo (s) según el tamaño de la pregunta: en los duelos manda el tiempo del nivel (7–20 s), pero nunca menos que esto
     (un Relaciona de 6 parejas, un Ordena largo o un Dictado con audio largo no caben en 13 s). dur = segundos del audio grabado, si se sabe */
  const palabras = s => String(s || "").trim().split(/\s+/).filter(Boolean).length;
  function suelo(it, dur) {
    if (it.t !== "vq") { if (Array.isArray(it.pr)) return 3 * it.pr.length; if (it.t === "dict" || it.t === "repetir") return 8 + palabras(it.sp || it.a); return 0; }
    const I = it.I, au = dur > 0 ? Math.ceil(dur) : 0;
    switch (I.tipo) {
      case "relaciona": return 3 * (I.pares || []).length;
      case "ordena": return 2 * (I.fichas || []).length + 2;
      case "letras": return Math.ceil(1.2 * (I.fichas || []).length) + 3;
      case "dictado": return 8 + palabras(I.sol) + au;
      case "voz": return 6 + palabras(I.sol) + au;
      case "hueco": return (I.modo === "elegir" ? 3 : 5) * Math.max(1, (I.clave || []).length) + 2;
      case "traduce": case "escribe": return 6 + palabras(I.sol) + au;
      case "anagrama": return 4 + Math.ceil(.8 * String(I.sol || "").length);
      case "ahorcado": return 6 + Math.ceil(1.5 * (I.necesarias || []).length);
      default: return au ? au + 4 : 0;
    }
  }
  const DUELO = ["tenis", "flota", "futbol", "boardtenis"];
  const esDuelo = game => DUELO.includes(game);

  /* ---------- azar con semilla ---------- */
  const rng = seed => VQ && VQ.rng ? VQ.rng(seed) : Math.random;
  const shuffle = (a, R) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function resumen(qs, game) {
    const salta = {}, por = {}; let usa = 0;
    (qs || []).forEach(q => { if (!q) return; const w = porque(game, q.tipo) || (q.tipo !== "auto" && QM && QM.validar(QM.normalizar(q)).length ? "incompleta" : null);
      if (!w) usa++; else { salta[q.tipo] = (salta[q.tipo] || 0) + 1; por[q.tipo] = por[q.tipo] && por[q.tipo] !== w ? "varios" : w; } });
    return { total: (qs || []).length, usa, salta, por };
  }

  /* b6 (§2.50 G1) · ÍTEM = LA PALABRA, no la pregunta: las preguntas de la misma palabra (p. ej. «perro» como 🎲, Traduce y Elección múltiple
     creadas desde Flashcards) son un solo ítem para la bolsa y la lista común. Clave: la tarjeta de origen (media.fc) o la palabra (enunciado o
     1.ª respuesta, sin artículo ni [ ], sin tildes; hasta 3 palabras). Frases, V/F de frase, Relaciona, Ordena, Hueco y el tablero de Clasifica
     son su propio ítem; en Clasifica cuenta el elemento (nunca el grupo). */
  const PALABRA = new Set(["elegir", "elegir_audio", "escribe", "traduce", "dictado", "letras", "anagrama", "ahorcado", "voz", "vf", "clasifica"]);
  const TEXTO_ES = new Set(["dictado", "letras", "anagrama", "ahorcado", "voz", "clasifica"]);
  const nkey = s => { const c = QM && QM.corta ? QM.corta(String(s || "")) : String(s || "");
    const p = c.toLowerCase().replace(/ñ/g, "\u0001").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0001/g, "ñ").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
    return p.length >= 2 && p.split(" ").length <= 3 ? p : ""; };
  const pregunta = t => /[?¿:]/.test(String(t || ""));
  function clavesDe(q) {
    const out = [], add = v => { const k = nkey(v); if (k) out.push("w:" + k); };
    if (q.media && q.media.fc && q.media.fc.set) out.push("fc:" + q.media.fc.set + ":" + (q.media.fc.ficha || ""));
    if (q.tipo === "auto") { add((q.palabra || {}).es); return out; }
    if (!PALABRA.has(q.tipo) || (q.tipo === "vf" && q.vf_modo !== "palabra") || (q.tipo === "clasifica" && (q.grupos_q || []).length)) return out;
    if (TEXTO_ES.has(q.tipo)) add(q.texto);
    else { add((q.correcta || [])[0]); if (q.tipo === "traduce" || q.tipo === "elegir_audio" || (q.tipo === "elegir" && q.texto && !pregunta(q.texto))) add(q.texto); }
    return out;
  }
  /* claves de ítem de una lista de preguntas (unión: dos preguntas que comparten palabra o tarjeta = un ítem) → [ik] alineado con qs */
  function itemKeys(qs) {
    const par = qs.map((_, i) => i), f = i => par[i] === i ? i : (par[i] = f(par[i])), first = {};
    qs.forEach((q, i) => clavesDe(q).forEach(k => { if (first[k] == null) first[k] = i; else par[f(i)] = f(first[k]); }));
    return qs.map((q, i) => { const r = f(i), ks = clavesDe(qs[r]); return ks.length ? "i:" + ks[0] : "x:" + (qs[r].id != null ? qs[r].id : r); });
  }
  /* nº de ítems (palabras) de unos sets para un juego: el aviso de Ajustes («15 palabras y 50 preguntas…») */
  function items(sets, game) {
    const qs = []; (sets || []).forEach(S => (S.qs || []).forEach(q0 => { const q = Object.assign(QM.normalizar(q0), { id: q0.id });
      if (admite(game || "classic", q.tipo) && (q.tipo === "auto" || !QM.validar(q).length)) qs.push(q); }));
    return new Set(itemKeys(qs)).size;
  }
  /* D2 · una pregunta de palabra sin otras de su palabra: al repetirse sale en una forma 🎲 de esa palabra → ficha de palabra «de mentira» */
  const CONVIERTE = new Set(["elegir", "elegir_audio", "escribe", "traduce", "dictado", "letras", "anagrama", "ahorcado", "voz", "vf"]);
  function fichaDe(q, set) {
    if (!CONVIERTE.has(q.tipo) || (q.tipo === "vf" && q.vf_modo !== "palabra")) return null;
    const lang = q.tipo === "traduce" ? "es" : (q.idioma || (set && set.idioma) || "es"); if (lang !== "es") return null;      // 🎲 solo en español
    let es = "", et = "";
    if (q.tipo === "traduce") { if (q.idioma_o && q.idioma_o !== "es") { es = (q.correcta || [])[0]; et = q.texto; } else { es = q.texto; et = (q.correcta || [])[0]; } }
    else if (TEXTO_ES.has(q.tipo)) { es = q.texto; et = q.pista || ""; }
    else { es = (q.correcta || [])[0]; if (q.tipo === "elegir" && q.texto && !pregunta(q.texto)) et = q.texto; }
    es = QM && QM.sinCorchetes ? QM.sinCorchetes(String(es || "")) : String(es || ""); es = es.replace(/\s+/g, " ").trim();
    if (!es || es.split(" ").length > 3 || pregunta(es)) return null;
    const m = es.match(/^(el|la|los|las|un|una|unos|unas)\s+(.+)$/i), img = (q.media && q.media.img) || (q.imgc || [])[0] || "";
    const c = { type: "w", art: m ? m[1].toLowerCase() : "", es: m ? m[2] : es, _pcq: q.id }; if (et && !pregunta(et)) c.et = String(et); if (img) c.img = img;
    return c;
  }
  function construir(o) {
    o = o || {}; const R = rng(o.seed != null ? o.seed : String(Math.random())), salta = {}, game = juego(o.game || "classic");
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
    /* b6 (G1): ítem = palabra · D2: fichas de palabra para repetir en otra forma las preguntas que no tienen otras de su palabra */
    const iks = itemKeys(entries.map(e => e.q)), cuenta = {}; entries.forEach((e, i) => { e.ik = iks[i]; cuenta[e.ik] = (cuenta[e.ik] || 0) + 1; });
    const conv = o.repite !== false && (game === "classic" || game === "ruleta");
    if (conv) entries.forEach(e => { if (!e.auto && cuenta[e.ik] === 1) { const c = fichaDe(e.q, e.set); if (c) { cardsBy[e.bi].push(c); e.conv = true; } } });
    const ctx = QG.context((o.sets || []).map((S, bi) => ({ id: S.id, name: S.name, cards: cardsBy[bi] })), o.cats);
    const byQ = {}, byPC = {}; ctx.all.forEach(c => { if (c._qid != null) byQ[c._qid] = c; if (c._pcq != null) byPC[c._pcq] = c; });
    /* 🎲: tipos elegidos que encajan con cada ficha (intrusa / odd no dependen de una ficha) */
    const types = (o.types || []).filter(t => QG.TYPES[t] && QG.TYPES[t].g !== "q" && QG.usable(t, ctx));
    const libres = types.filter(t => t === "intrusa" || t === "odd");
    let sinTipo = 0;
    const list0 = entries.filter(e => {
      if (!e.auto) return true;
      const c = byQ[e.q.id]; e.card = c;
      /* b5 (H12): las formas elegidas al crear la pregunta (q.formas) mandan sobre las casillas de la partida; en los duelos, sin las de voz */
      const fq = (e.q.formas || []).filter(t => QG.ORDER.includes(t) && QG.TYPES[t].g !== "q" && !((esDuelo(game) || game === "boardtenis") && QG.TYPES[t].k === "vo"));
      if (fq.length) { e.propias = true; e.comp = c ? fq.filter(t => (t === "intrusa" || t === "odd") ? QG.usable(t, ctx) : QG.compat(t, c, ctx)) : []; if (!e.comp.length) { sinTipo++; return false; } return true; }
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
    /* b5 (H1/H2): imagen de cada palabra del set (para las falsas e incorrectas automáticas con imagen) y bancos de otros sets («Falsas de») */
    const imgMap = {}; const nk = s => String(s || "").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
    ctx.all.forEach(c => { if (c.type !== "q" && c.es && c.img) { imgMap[nk(((c.art ? c.art + " " : "") + c.es).trim())] = c.img; imgMap[nk(c.es)] = c.img; } });
    entries.forEach(e => { const q = e.q; if (e.auto) return; (q.correcta || []).forEach((v, i) => { const im = (q.imgc || [])[i] || (i === 0 && q.media && q.media.img && ["elegir", "vf", "escribe", "traduce"].includes(q.tipo) ? q.media.img : ""); if (im && !imgMap[nk(v)]) imgMap[nk(v)] = im; });
      (q.incorrectas || []).forEach((v, i) => { const im = (q.imgi || [])[i]; if (im && !imgMap[nk(v)]) imgMap[nk(v)] = im; }); });
    const imgOf2 = v => imgMap[nk(v)] || (o.imgOf ? o.imgOf(v) : "");
    const POOLS = {}; Object.entries(o.pools || {}).forEach(([id, P]) => { POOLS[id] = [...new Set((P.words || []).filter(Boolean))]; Object.assign(imgMap, Object.fromEntries(Object.entries(P.imgs || {}).map(([k, v]) => [nk(k), v]))); });
    let cycle = [];
    const pickType = comp => {                                                // rota los tipos (como hacía la lista de siempre) entre los que encajan
      for (let k = 0; k < 2; k++) { if (!cycle.length) cycle = shuffle(types, R); const i = cycle.findIndex(t => comp.includes(t)); if (i >= 0) return cycle.splice(i, 1)[0]; cycle = []; }
      return comp[Math.floor(R() * comp.length)];
    };
    function autoIt(e, card, comp, round) {                                   // 🎲 (y b6 · D2: la ficha de palabra de una pregunta que se repite)
      const q = e.q; let it = null; const tried = new Set();
      while (!it && tried.size < comp.length) {
        const t = pickType(comp.filter(x => !tried.has(x))); if (!t) break; tried.add(t);
        if (QG.TYPES[t] && QG.TYPES[t].k === "vq") {                       // b5: formas del 🎲 con la pieza común (anagrama, serpiente, escucha y elige)
          const cq = QG.vqForma(t, card, ctx); if (cq) { const I = VQ.preparar(Object.assign(cq, { tiempo: q.tiempo, puntos: q.puntos }), { pool: POOL, tiempo: e.set.tiempo, idioma: "es", imgOf: imgOf2, seed: (o.seed || "") + ":" + q.id + ":" + round + ":" + t });
            it = { t: "vq", I, auto: t, lbl: (QG.TYPES[t].ico || "") + " " + etiq(I) }; }
        } else
        it = t === "intrusa" ? QG.buildIntrusa(ctx) : t === "odd" ? QG.buildOdd(ctx) : QG.build(t, card, ctx);
        if (it && t !== "intrusa" && t !== "odd") { it.ck = QG.cardKey(card); it.bk = e.bi; }
      }
      return it;
    }
    function item(e, round) {
      const q = e.q; let it = null;
      if (e.conv && round > 0) {                                              // b6 (D2): al repetirse, otra forma de la misma palabra
        const card = byPC[q.id], comp = card ? types.filter(t => t !== "intrusa" && t !== "odd" && QG.compat(t, card, ctx)) : [];
        if (comp.length) { it = autoIt(e, card, comp, round); if (it) it.conv = 1; }
      }
      if (!it && e.auto) {
        it = autoIt(e, e.card, e.comp, round);
        if (!it) return null;
        if ((q.otras || []).length && QG.TYPES[it.t] && ["wr", "hu"].includes(QG.TYPES[it.t].k)) it.al = [...(it.al || []), ...q.otras];
        if (q.compara === "contiene") it.cm = "c";
      } else if (!it) {
        const I = VQ.preparar(q, { pool: q.falsas_de && POOLS[q.falsas_de] && POOLS[q.falsas_de].length ? POOLS[q.falsas_de] : POOL, grupos: GRUPOS, tiempo: e.set.tiempo, idioma: e.set.idioma || undefined, imgOf: imgOf2, seed: (o.seed || "") + ":" + q.id + ":" + round });
        it = { t: "vq", I, ck: ckOf[q.id] || "x:" + q.id, bk: e.bi, lbl: (QM.ICO[I.tipo] || "") + " " + etiq(I) };
      }
      it.qid = q.id;
      const tm = tiempoDe(q, e.set); if (tm > 0) it.tm = tm; else delete it.tm;
      const m = mult(q); if (m > 1) it.pt = m;
      if (esDuelo(game) || game === "free") {                                 // bloque 2: nivel (D3) y tiempo mínimo (D2); el tiempo de la pregunta queda en tq («el de cada pregunta»)
        it.dl = nivelDe(it, o.statOf ? o.statOf(e.set.id, it.ck) : null);
        const au = it.t === "vq" && it.I.media && it.I.media.aud && it.I.media.aud !== "tts" && o.audDur ? o.audDur(it.I.media.aud) : 0;
        const fl = suelo(it, au); if (fl > 0) it.tmin = fl; else delete it.tmin;
        if (it.tm) it.tq = it.tm; if (game !== "free") delete it.tm;          // libre elección: si el alumno elige Classic, conserva su tiempo
      }
      return it;
    }
    /* b6 (G1): el set ENTERO entra siempre (o.n = meta; con o.rondas, al menos ese nº de vueltas al set para la bolsa de cada alumno).
       Lista común (dirigido, deberes en orden…): la misma palabra no vuelve a menos de ⌈2/3·S⌉ (S = nº de palabras) */
    const S = new Set(list0.map(e => e.ik)).size, G = QG.gapsOf ? QG.gapsOf(S).ok : 0;
    const N = Math.max(o.n > 0 ? o.n : list0.length, o.rondas ? list0.length * o.rondas : 0), out = [], lastAt = {};
    for (let round = 0; out.length < N && list0.length && round < 60; round++) {
      let seq = o.ord === "set" ? list0 : shuffle(list0, R);
      if (o.ord === "set") { if (round && seq.length > 1 && out.length && seq[0].q.id === out[out.length - 1].qid) seq = [seq[1], seq[0], ...seq.slice(2)]; }
      else {                                                                  // aleatorio: el primero que esté lo bastante lejos (si no, el que hace más que salió)
        const pool = seq.slice(); seq = [];
        while (pool.length) { const pos = out.length + seq.length, far = e => lastAt[e.ik] == null || pos - lastAt[e.ik] > G;
          const left = {}; pool.forEach(e => { left[e.ik] = (left[e.ik] || 0) + 1; });      // primero la palabra a la que le quedan más (no se amontonan al final)
          let j = -1; pool.forEach((e, x) => { if (far(e) && (j < 0 || left[e.ik] > left[pool[j].ik])) j = x; }); if (j < 0) { let m = Infinity; pool.forEach((e, x) => { const l = lastAt[e.ik] ?? -1; if (l < m) { m = l; j = x; } }); }
          const e = pool.splice(j, 1)[0]; seq.push(e); lastAt[e.ik] = pos; }
      }
      for (const e of seq) { if (out.length >= N) break; const it = item(e, round); if (it) { it.ik = e.ik; if (round) it.rd = round; out.push(it); } }      // rd = vuelta (la 1.ª vez de cada palabra, la pregunta del profe)
      if (o.ord !== "set") { Object.keys(lastAt).forEach(k => delete lastAt[k]); out.forEach((q, i) => { lastAt[q.ik] = i; }); }      // posiciones reales (alguna puede no salir)
    }
    /* imágenes y audios que hay que copiar a la sala o a los deberes */
    const ids = new Set(), auds = new Set();
    out.forEach(q => {
      if (q.im) ids.add(q.im); (q.pr || []).forEach(p => p.l && p.l.im && ids.add(p.l.im));
      if (q.t === "vq") { const I = q.I, m = I.media || {}; if (m.img) ids.add(m.img); (I.opts || []).forEach(x => x.img && ids.add(x.img)); (I.pares || []).forEach(x => { if (x.img) ids.add(x.img); if (x.imgB) ids.add(x.imgB); });      // 3A-0: imágenes de las dos columnas
        if (m.aud && m.aud !== "tts") auds.add(m.aud); (I.opts || []).forEach(x => { if (x.aud && x.aud !== "tts") auds.add(x.aud); }); }      // b5 (H7): audios de las respuestas
    });
    const cr = QG.cromoInfo(ctx, out);
    const tipos = [...new Set(out.map(q => q.t === "vq" ? q.I.tipo : q.t))];
    return { qs: out, salta, sinTipo, ids: [...ids], auds: [...auds], cr, tipos, ctx, base: list0.length, S };      // b6: base = preguntas del set que se usan · S = palabras
  }

  /* tiempo de un golpe o turno de un duelo (s): dtm «nivel» (por defecto) = el del nivel, nunca menos que el mínimo de la pregunta;
     «q» = el de la pregunta (o el del nivel si no tiene); vt = segundos de más o de menos (🌬 Viento = −3). Mínimo 4 s, máximo 60 s */
  function tiempoDuelo(base, q, dtm, vt) {
    let s = dtm === "q" && q && q.tq > 0 ? q.tq : base;
    s += vt || 0;                                   // 🌬 viento (−3 s): AUD-032 · nunca por debajo del mínimo de la pregunta
    const mn = q ? q.tmin || suelo(q) : 0; if (mn > s) s = mn;      // Fase 19: atletismo, invasión, zombis, mercado y 👤 no traen tmin: se calcula aquí
    return Math.max(4, Math.min(60, s));
  }
  const api = { itemKeys, items, clavesDe, fichaDe, ADMITE, JUEGOS, NOVALE, admite, porque, noUsa, usaMotor, mult, tiempoDe, resumen, construir, W_TYPES, NIVEL, nivelTipo, nivelDe, suelo, esDuelo, tiempoDuelo, version: 2 };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.MOTOR = api;
})(typeof window !== "undefined" ? window : globalThis);
