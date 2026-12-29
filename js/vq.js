/* VD Manager · Pieza común de preguntas (Fase 14C). Enseña cada tipo de pregunta al alumno y lo corrige con la clave.
   La usan la vista previa del editor de sets (14C), la Pizarra (14C) y, desde la 14D, los juegos y los deberes.
   Funciona en el navegador (window.VQ) y en node (module.exports): preparar / corregir / solucion / textoDado no tocan la página.

   preparar(q, ctx)  → instancia (lo que ve el alumno: opciones barajadas, fichas, letras revueltas…). ctx:
                        pool      [textos] respuestas del set para las incorrectas automáticas y el 🎲
                        grupos    [grupos del set] («Clasifica»)        tildes / tiempo  valores por defecto del set
                        seed      semilla (misma semilla = mismo orden) imgOf(texto) → id de imagen (opciones en imagen, 🎲)
                        auto      tipo concreto para el 🎲 (si no, uno al azar entre los posibles)
   corregir(I, r)    → {ok, aviso: "tilde" | null, sol}. La respuesta va POR VALOR (texto elegido, fichas en orden…), no por posición:
                        así unos deberes guardados se pueden volver a corregir con la clave aunque las opciones salieran en otro orden.
   Formato de r:  elegir · elegir_audio · intrusa · clasifica = texto · vf = true/false · hueco = [texto por hueco] · ordena = [fichas]
                  letras · anagrama · traduce · dictado = texto · ahorcado = {g: letras probadas} · relaciona = {miss: fallos}
                  voz = {heard: lo oído} o {ok, manual: true} (lo marca el profesor)
                  14D: relaciona = {miss, p: [[izq, der], …]} (todas las parejas probadas, por su nº de pareja): la clave cuenta los fallos
   3A-0: ⌨ escribe = texto (válidas exactas en I.clave, «contiene» en I.contiene) · imágenes elegidas a mano: opciones (imgc/imgi), parejas (ia/ib)
   14D: otras respuestas válidas (q.otras) y «Es exactamente / Contiene» (q.compara; Voz = contiene por defecto, como siempre).
   Reglas: mayúsculas y signos se ignoran siempre · v0.37.1: respuestas con género (aburrido/a, trabajador/a, el/la estudiante, tengo/tenía; QM.variantes) · tildes: «exigir» = fallo con aviso · «avisar» = acierto con aviso · «no» = acierto.
   render(el, I, st, o) dibuja la pregunta. o: {interactive, reveal, resp, res, board, onAnswer(r)}. st guarda lo que va haciendo el alumno. */
(function (root) {
  "use strict";
  const QM = root.QM || (typeof require !== "undefined" ? require("./preguntas.js") : null);
  const ENV = { t: k => k, hydrate: null, say: null, audio: null, imgOf: null, lang: "es" };
  const setEnv = o => Object.assign(ENV, o || {});
  const T = (k, p) => { let s = ENV.t(k, p); if (s === k && FALL[k]) s = FALL[k]; if (p && s) Object.keys(p).forEach(x => { s = s.split("{" + x + "}").join(p[x]); }); return s; };
  const FALL = { vqTrue: "Verdadero", vqFalse: "Falso" };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* ---------- azar con semilla ---------- */
  function rng(seed) {
    if (seed == null || seed === "") return Math.random;
    let h = 1779033703 ^ String(seed).length; for (const c of String(seed)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; }
    let a = h >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const shuffle = (a, R) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const shuffleDiff = (a, R, key = x => x) => { if (a.length < 2) return [...a]; const k0 = a.map(key).join("\u0001"); let b = a; for (let i = 0; i < 8; i++) { b = shuffle(a, R); if (b.map(key).join("\u0001") !== k0) break; } return b; };

  /* ---------- comparar respuestas ---------- */
  const norm = s => String(s ?? "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const sinTildes = s => String(s ?? "").normalize("NFD").replace(/[̀-̂̄-ͯ]/g, "").normalize("NFC");      // ñ (y õ) se quedan: no son tildes
  const ARTS = /^(el|la|los|las|un|una|unos|unas)\s+/;
  const exacto = s => String(s ?? "").normalize("NFC").replace(/\s+/g, " ").trim();      // fallo 26 (v0.43-b2): entre las opciones que se ven, «Estonia» y «estonia» son dos respuestas
  const esOpcion = (I, r) => (I.opts || []).some(x => exacto(x.v) === exacto(r)), misma = (I, v, r) => esOpcion(I, r) ? exacto(v) === exacto(r) : norm(v) === norm(r);
  const sinArt = s => norm(s).replace(ARTS, "");
  const uniq = (L, key = norm) => { const seen = new Set(), o = []; L.forEach(v => { const k = key(v); if (k && !seen.has(k)) { seen.add(k); o.push(v); } }); return o; };
  const VAR = (s, vo) => QM && QM.variantes ? QM.variantes(s, vo) : [s];    // v0.37.1: aburrido/a → aburrido, aburrida · tengo/tenía → cualquiera · b5: [opcional] y artículo
  const conVariantes = (L, vo) => [].concat(...(L || []).map(x => VAR(x, vo)));
  const LIMP = s => QM && QM.limpiar ? QM.limpiar(s) : String(s ?? "");      // b5: lo que se ve y se lee (sin los corchetes)
  /* modo "contiene" (14D): vale si la respuesta contiene una válida como palabras enteras («es el perro» contiene «el perro») */
  const igual = (g, v, modo) => modo === "contiene" ? !!v && (" " + g + " ").includes(" " + v + " ") : g === v;
  /* vo = {art, idioma}: art === false (Dictado, Hueco) → el artículo no se puede quitar. Artículo equivocado («el lámpara» por «la lámpara») = fallo con aviso */
  function compara(given, valids0, tildes, modo, vo) {
    const g = norm(given); if (!g) return { ok: false, aviso: null };
    const valids = conVariantes(valids0, vo);
    if ((valids || []).some(v => igual(g, norm(v), modo))) return { ok: true, aviso: null };
    const gs = sinTildes(g);
    if ((valids || []).some(v => igual(gs, sinTildes(norm(v)), modo))) return tildes === "no" ? { ok: true, aviso: null } : tildes === "avisar" ? { ok: true, aviso: "tilde" } : { ok: false, aviso: "tilde" };
    if (QM && QM.articuloDe && !(vo && vo.art === false)) {
      const l = vo && vo.idioma, ga = QM.articuloDe(g, l), gr = sinTildes(norm(QM.sinArticulo(g, l)));
      if (ga && conVariantes(valids0, { art: false, idioma: l }).some(v => { const va = QM.articuloDe(norm(v), l); return va && va !== ga && sinTildes(norm(QM.sinArticulo(norm(v), l))) === gr; })) return { ok: false, aviso: "articulo" };
    }
    if (!(vo && vo.idioma && vo.idioma !== "es")) { const a = avisoVerbo(g, conVariantes(valids0, { art: false })); if (a) return { ok: false, aviso: a }; }
    return { ok: false, aviso: null };
  }
  /* v0.44-b3 · por qué falla una forma: otro pronombre («tú soy») o falta me, te, le… («a mí gusta»). Solo elige el aviso: el fallo ya está decidido */
  const VPRO = /^(a (?:mi|ti|el|ella|usted|nosotr[oa]s|vosotr[oa]s|ell[oa]s|ustedes)|yo|tu|el|ella|usted|nosotr[oa]s|vosotr[oa]s|ell[oa]s|ustedes) (?=\S)/, VCLI = /(^| )(me|te|se|le|nos|os|les) /;
  function avisoVerbo(g, valids) {
    const G = sinTildes(g), sinP = s => s.replace(VPRO, ""), V0 = valids.map(v => sinTildes(norm(v))).filter(v => VPRO.test(v)); if (!V0.length) return null;
    if (V0.some(v => VCLI.test(sinP(v)) && sinP(v).replace(VCLI, "$1") === sinP(G))) return "atono";
    return VPRO.test(G) && V0.some(v => sinP(v) === sinP(G)) ? "pronombre" : null;
  }
  /* 14D · Relaciona: fallos contados con la clave a partir de las parejas probadas (si las hay) */
  function relFallos(I, r) {
    if (!r) return { miss: 0, done: false };
    if (Array.isArray(r.p)) { const okL = new Set(); let miss = 0; r.p.forEach(x => { if (Array.isArray(x) && +x[0] === +x[1]) okL.add(+x[0]); else miss++; });
      return { miss, done: (I.pares || []).every(p => okL.has(p.i)) }; }
    return { miss: +r.miss || 0, done: r.miss != null };
  }
  const letras = s => QM ? QM.letrasDe(s) : Array.from(String(s || "")).filter(c => /\p{L}/u.test(c));
  const baseL = c => sinTildes(String(c).toLowerCase());

  /* ---------- tipos ---------- */
  const ESCRIBE = I => ["anagrama", "traduce", "dictado", "escribe"].includes(I.tipo) || (I.tipo === "hueco" && I.modo !== "elegir");
  const ORAL = I => I.tipo === "voz";
  const huecosDe = s => QM ? QM.huecos(s) : [];
  const VB = () => root.VERBOS;
  /* incorrectas automáticas: del pool del set, sin repetir ninguna válida ni entre sí */
  function autoInc(validas, n, ctx, R, extra, conImg) {          // b6 (F0): conImg(v) → solo las que tienen imagen
    const no = new Set([...(validas || []), ...(extra || [])].map(sinArt));
    return shuffle(uniq((ctx.pool || []).filter(v => v && !no.has(sinArt(v)) && (!conImg || conImg(v)) && !(VB() && (validas || []).some(x => VB().confunde(x, v))))), R).slice(0, Math.max(0, n));      // v0.44-b6.1: «ella es» no es falsa de «él es»
  }

  /* 🎲 automático: la ficha de palabra se convierte en una pregunta concreta (como hacen los juegos con QG) */
  function posiblesAuto(q, ctx) {
    const w = q.palabra || {}, es = ((w.art ? w.art + " " : "") + (w.es || "")).trim(), img = (q.media && q.media.img) || (ctx.imgOf && !(q.media && q.media.imgM) ? ctx.imgOf(w.es || "") : "");
    const pool = (ctx.pool || []).filter(v => sinArt(v) !== sinArt(es)), L = [];
    if (img && pool.length >= 1) L.push("elegir");
    if (w.et && pool.length >= 1) L.push("elegir_et");
    if (w.et || w.en) L.push("traduce");
    if (es) L.push("dictado");
    if (letras(w.es).length >= 3) L.push("letras");
    if (letras(w.es).length >= 3 && (w.et || w.hint || img)) L.push("ahorcado");
    if (/_{2,}/.test(w.gap || "")) L.push("hueco");
    if (img) L.push("escribe_img"); if (letras(w.es).length >= 3) L.push("anagrama"); if (pool.length >= 2) L.push("escucha");      // b5: formas nuevas
    return { L, w, es, img };
  }
  function concretar(q, ctx, R) {
    const P = posiblesAuto(q, ctx), { w, es, img } = P; let L = P.L;
    /* b5 (H12): las formas elegidas en la pregunta (catálogo js/formas.js) → las de esta pieza */
    const MAPA = { ipick: "elegir", pick: "elegir_et", mean: "elegir_et", tf: "elegir", etes: "traduce", iwrite: "escribe_img", gap: "hueco", dict: "dictado", serpiente: "letras", anagrama: "anagrama", escucha: "escucha", match: "elegir", odd: "elegir" };
    if ((q.formas || []).length) { const want = new Set(q.formas.map(f => MAPA[f]).filter(Boolean)), L2 = L.filter(x => want.has(x)); if (L2.length) L = L2; }
    let k = ctx.auto && (L.includes(ctx.auto) || ctx.auto === "elegir_et" && L.includes("elegir_et")) ? ctx.auto : L.length ? L[Math.floor(R() * L.length)] : "dictado";
    const comunes = {}; ["tiempo", "puntos", "tildes", "barajar", "expl", "expl_et", "expl_en", "expl_ru", "compara"].forEach(x => { if (q[x] !== undefined) comunes[x] = q[x]; });
    const media = Object.assign({}, q.media || {}); if (img) media.img = img;
    const valid = uniq([es, w.es, ...(q.otras || [])].filter(Boolean));
    let o;
    if (k === "elegir") o = { tipo: "elegir", texto: "", correcta: [es], auto_incorrectas: true, media };
    else if (k === "elegir_et") o = { tipo: "elegir", texto: w.et, correcta: [es], auto_incorrectas: true, media: {} };
    else if (k === "traduce") o = { tipo: "traduce", texto: w.et || w.en, idioma_o: w.et ? "et" : "en", idioma: "es", correcta: w.et && VB() ? uniq([...valid, ...VB().mismas(es)]) : valid, media: {} };
    else if (k === "letras") o = { tipo: "letras", texto: w.es, media };
    else if (k === "anagrama") o = { tipo: "anagrama", texto: w.es, pista: w.et || w.hint || "", media };
    else if (k === "escribe_img") o = { tipo: "escribe", texto: "", correcta: valid, media };
    else if (k === "escucha") o = { tipo: "elegir_audio", texto: es, correcta: [es], auto_incorrectas: true, imgc: img ? [img] : undefined, media: { aud: "tts" }, _autoImg: 1 };      // b6 (F0): 90 % palabras · 10 % imágenes
    else if (k === "ahorcado") o = { tipo: "ahorcado", texto: w.es, pista: w.et || w.hint || "", media };
    else if (k === "hueco") o = { tipo: "hueco", texto: String(w.gap).replace(/_{2,}/, "[" + valid.join("/") + "]"), pista: w.et || "", media: {} };
    else o = { tipo: "dictado", texto: es, media: { aud: (q.media && q.media.aud) || "tts" } };
    if (k !== "elegir_et") k = o.tipo;
    const ai = o._autoImg; delete o._autoImg;
    return Object.assign({ auto: k }, ai ? { _autoImg: 1 } : {}, QM ? QM.normalizar(Object.assign(o, comunes)) : Object.assign(o, comunes));
  }

  /* b5 (H5) · 🐍 Serpiente (modelo Drops): la palabra o la frase como camino de casillas contiguas (arriba, abajo, izquierda, derecha) en una
     cuadrícula de 4×4 a 7×7; los espacios son casillas vacías del camino; el resto, letras de relleno. Devuelve null si no cabe (> 7×7). */
  function serpiente(tx, R) {
    const toks = Array.from(String(tx || "").trim().replace(/\s+/g, " ")).filter(c => c === " " || /\p{L}|\p{N}/u.test(c)), L = toks.length;
    if (L < 2) return null;
    for (let n = Math.max(4, Math.ceil(Math.sqrt(L * 1.35))); n <= 7; n++) {
      if (L > n * n) continue;
      for (let att = 0; att < 40; att++) {
        const start = Math.floor(R() * n * n), path = [start], used = new Set([start]); let steps = 0;
        const nb = c => { const x = c % n, y = Math.floor(c / n), o = []; if (x > 0) o.push(c - 1); if (x < n - 1) o.push(c + 1); if (y > 0) o.push(c - n); if (y < n - 1) o.push(c + n); return o; };
        const go = () => { if (path.length === L) return true; if (++steps > 4000) return false;
          const free = shuffle(nb(path[path.length - 1]).filter(c => !used.has(c)), R).sort((a, b) => nb(a).filter(c => !used.has(c)).length - nb(b).filter(c => !used.has(c)).length);      // primero las casillas con menos salidas (Warnsdorff)
          for (const c of free) { path.push(c); used.add(c); if (go()) return true; path.pop(); used.delete(c); }
          return false; };
        if (!go()) continue;
        const ABC = "abcdefghijklmnopqrstuvwxyz", pool = toks.filter(c => c !== " ").map(c => c.toLowerCase()).join("") + ABC;
        const cells = Array.from({ length: n * n }, () => pool[Math.floor(R() * pool.length)]);
        path.forEach((c, i) => { cells[c] = toks[i] === " " ? " " : toks[i]; });
        cells.forEach((v, i) => { if (v === " " && !path.includes(i)) cells[i] = pool[Math.floor(R() * pool.length)]; });
        return { n, cells, path, start, len: toks.filter(c => c !== " ").length };
      }
    }
    return null;
  }
  /* ---------- preparar ---------- */
  function preparar(q0, ctx) {
    ctx = ctx || {}; const R = rng(ctx.seed);
    let q = QM ? QM.normalizar(q0) : Object.assign({}, q0), autoK = "", autoImg = !!(q0 && q0._autoImg);
    const src = q.tipo;
    if (q.tipo === "auto") { const c = concretar(q, ctx, R); autoK = c.auto; delete c.auto; if (c._autoImg) autoImg = true; delete c._autoImg; q = c; }
    const I = { tipo: q.tipo, src, auto: autoK, texto: q.texto || "", texto_et: q.texto_et || "", media: Object.assign({}, q.media || {}), pista: q.pista || "", expl: q.expl || "",
      idioma: q.tipo === "traduce" ? undefined : q.idioma || ctx.idioma || "es",                          // 3A-0: idioma de la respuesta (voz, teclado, reconocimiento de voz)
      tildes: q.tildes || ctx.tildes || "exigir", puntos: q.puntos || 1, tiempo: q.tiempo != null ? q.tiempo : ctx.tiempo != null ? ctx.tiempo : null, opciones: q.opciones || "" };
    ((QM && QM.TRAD) || []).forEach(k => { if (q[k]) I[k] = q[k]; });                                  // 15E: enunciado y explicación en et, en y ru
    if (q.compara) I.compara = q.compara;
    if (q.tipo !== "hueco") I.texto = LIMP(I.texto);
    if (["hueco", "escribe", "traduce"].includes(q.tipo) && (q.nletras != null ? q.nletras : q.tipo === "hueco")) I.nletras = true;      // b5 (H4): en el hueco, por defecto                         // b5: los corchetes no se ven (en el hueco son el hueco)
    const CORTA = x => QM && QM.corta ? QM.corta(x, I.idioma) || LIMP(x) : x;      // b5: letras sin artículo ni la parte opcional
    const otras = q.otras || [];
    const baraja = q.barajar !== false;
    const img = v => ctx.imgOf ? ctx.imgOf(v) || "" : "";
    switch (q.tipo) {
      case "elegir": case "elegir_audio": case "intrusa": {
        const ok = (q.tipo === "intrusa" ? (q.correcta || []).slice(0, 1) : uniq(q.correcta || [], sinArt).slice(0, 6)).map(LIMP);
        let wr = uniq((q.incorrectas || []).map(LIMP).filter(v => !ok.some(x => exacto(x) === exacto(v) || (norm(x) !== norm(v) && sinArt(x) === sinArt(v)))), v => norm(v) && exacto(v));
        const want = q.tipo === "intrusa" ? 3 : 3;
        /* b6 (F0): respuestas en imagen = TODAS o NINGUNA. Formas automáticas (escucha y elige): 90 % en palabras, 10 % en imagen (si hay imágenes para todas).
           Con «Opciones: 🖼 Imagen» elegido a mano (D10): siempre imagen; las incorrectas automáticas, primero las que tienen imagen. */
        const manoImg = v => { const i = (q.correcta || []).findIndex(x => norm(LIMP(x)) === norm(v)), j = (q.incorrectas || []).findIndex(x => norm(LIMP(x)) === norm(v));
          return (i >= 0 && (q.imgc || [])[i]) || (j >= 0 && (q.imgi || [])[j]) || ""; };
        const tieneImg = v => !!(manoImg(v) || img(v));
        if (autoImg) { I.opciones = ""; if (rng(String(ctx.seed) + ":img")() < 0.1 && ok.every(tieneImg)) {
          const wi = wr.filter(tieneImg).concat(autoInc(ok, want, ctx, R, wr, tieneImg)).slice(0, want);
          if (wi.length >= want) { wr = wi; I.opciones = "imagen"; } } }
        else if (I.opciones === "imagen" && (q.auto_incorrectas || !wr.length) && wr.length < want) wr = wr.concat(autoInc(ok, want - wr.length, ctx, R, wr, tieneImg));
        if (q.auto_incorrectas || !wr.length) wr = wr.concat(autoInc(ok, want - wr.length, ctx, R, wr));
        wr = wr.slice(0, Math.max(1, 6 - ok.length));
        /* 3A-0: imagen elegida a mano para cada respuesta (si no, la automática por el nombre en el modo 🖼) */
        const mano = {}; (q.correcta || []).forEach((v, i) => { if ((q.imgc || [])[i]) mano[norm(LIMP(v))] = q.imgc[i]; }); (q.incorrectas || []).forEach((v, i) => { if ((q.imgi || [])[i]) mano[norm(LIMP(v))] = q.imgi[i]; });
        const audM = {}; (q.correcta || []).forEach((v, i) => { if ((q.auds_c || [])[i]) audM[norm(LIMP(v))] = q.auds_c[i]; }); (q.incorrectas || []).forEach((v, i) => { if ((q.auds_i || [])[i]) audM[norm(LIMP(v))] = q.auds_i[i]; });      // b5 (H7): audio de cada respuesta
        if (q.tipo !== "intrusa") I.preg = q.tipo === "elegir_audio" ? "audio" : q.preg || "texto";                 // b5 (H8): pregunta en texto · imagen · audio
        let L = [...ok.map(v => ({ v, ok: true })), ...wr.map(v => ({ v }))];
        if (baraja) L = shuffle(L, R);
        L.forEach(x => { const m = mano[norm(x.v)]; if (m && (!autoImg || I.opciones === "imagen")) { x.img = m; x.mano = 1; } else if (I.opciones === "imagen") x.img = img(x.v); if (I.opciones === "audio" && audM[norm(x.v)]) x.aud = audM[norm(x.v)]; });
        /* b6 (F0): las imágenes que pone la app (automáticas o «Opciones: Imagen») van en TODAS las respuestas o en ninguna; las que eligió el profe a
           mano en cada respuesta se respetan tal cual */
        if (L.some(x => x.img && !x.mano) && !L.every(x => x.img)) { L.forEach(x => { if (!x.mano) delete x.img; }); if (I.opciones === "imagen" && !L.some(x => x.img)) I.opciones = ""; }
        L.forEach(x => delete x.mano);
        I.opts = L; I.clave = ok; break;
      }
      case "vf":
        if (q.vf_modo === "palabra") {                                         // b5 (H1): V/F con la palabra: V o F al 50 % (con la semilla de la partida)
          const w = LIMP((q.correcta || [])[0] || ""), ver = R() < .5, f = ver ? null : autoInc([w], 1, ctx, R, [])[0];
          I.enun = I.texto; I.texto = f || w; I.clave = !f; I.vfw = w; I.vfModo = "palabra";      // enunciado opcional (p. ej. la palabra en estonio) + la palabra que se afirma
        } else I.clave = q.vf !== false;
        break;
      case "hueco": {
        const gaps = huecosDe(q.texto).map(g => QM && QM.unirGenero ? QM.unirGenero(g) : g); I.modo = q.modo === "elegir" ? "elegir" : "escribir";
        if (gaps.length === 1 && otras.length && I.modo !== "elegir") gaps[0] = uniq([...gaps[0], ...otras]);           // 14D: otras válidas (un solo hueco)
        I.clave = gaps;
        I.partes = String(q.texto || "").split(/\[[^\]]+\]/);
        if (I.modo === "elegir") {
          const first = gaps.map(g => g[0]); let wr = uniq((q.incorrectas || []).filter(v => !gaps.some(g => g.some(x => exacto(x) === exacto(v)))), v => norm(v) && exacto(v));
          if (q.auto_incorrectas || !wr.length) wr = wr.concat(autoInc(gaps.flat(), Math.max(2, 4 - first.length) - wr.length, ctx, R, wr));
          I.opts = shuffle(uniq([...first, ...wr], v => norm(v) && exacto(v)), R).map(v => ({ v }));
        }
        break;
      }
      case "ordena": { const tk = String(q.texto || "").trim().split(/\s+/).filter(Boolean).map(x => x.replace(/_/g, " ")); I.clave = tk; I.fichas = shuffleDiff(tk.map((v, i) => ({ v, i })), R, x => norm(x.v)); break; }
      case "letras": { const tx = CORTA(q.texto); I.texto = tx; const L = letras(tx); I.clave = L.join(""); I.fichas = shuffleDiff(L.map((v, i) => ({ v, i })), R, x => x.v.toLowerCase()); I.palabras = String(tx || "").trim().split(/\s+/).map(w => letras(w).length).filter(Boolean);
        const sp = serpiente(tx, R); if (sp) I.serp = sp; break; }                  // b5 (H5): 🐍 Serpiente (si no cabe, las fichas de siempre)
      case "anagrama": { const tx = CORTA(q.texto); I.texto = tx; const L = letras(tx); I.clave = [q.texto, ...otras]; I.revuelta = shuffleDiff(L, R, x => x.toLowerCase()).join("").toUpperCase(); break; }
      case "escribe": I.clave = uniq([...(q.correcta || []), ...otras]); I.contiene = uniq(q.contiene || []); if (q.compara === "contiene") { I.contiene = uniq([...I.contiene, ...I.clave]); I.clave = []; } break;
      case "traduce": I.clave = uniq([...(q.correcta || []), ...otras]); I.idioma = q.idioma || "et"; I.idioma_o = q.idioma_o || (I.idioma === "es" ? "et" : "es"); break;
      case "dictado": I.clave = [q.texto, ...otras]; if (!I.media.aud) I.media.aud = "tts"; break;
      case "voz": I.clave = [q.texto, ...otras]; I.idioma = q.idioma || "es"; if (q.modo === "repite") { I.modo = "repite"; I.pistaL = q.pista_letras !== false; if (!I.media.aud) I.media.aud = "tts"; } break;      // b5 (H9): 👂 Escucha y repite      // b5 (G5): el micrófono, en el idioma de la palabra (no el del set)
      case "ahorcado": I.palabra = CORTA(q.texto || ""); I.texto = I.palabra; I.necesarias = [...new Set(letras(I.palabra).map(baseL))]; I.fallosMax = 6; I.clave = [q.texto]; break;
      case "clasifica": {
        if ((q.grupos_q || []).length >= 2) {                                    // b5 (H6): grupos con sus elementos → tablero
          I.tab = true; I.texto = LIMP(q.texto || ""); I.gq = q.grupos_q.map(g => ({ g: LIMP(g.g || ""), img: g.img || "" }));
          const F = []; q.grupos_q.forEach((g, gi) => (g.items || []).forEach((it, ii) => F.push({ k: gi + ":" + ii, t: LIMP(it.t || ""), img: it.img || "", g: gi })));
          I.fichas = baraja ? shuffle(F, R) : F; I.clave = Object.fromEntries(F.map(f => [f.k, f.g])); I.grupos = I.gq.map(g => g.g || "🖼"); break;
        }
        const g = uniq([...(ctx.grupos || []), q.grupo].filter(Boolean)); I.grupos = g; I.clave = q.grupo || ""; break; }
      case "relaciona": {
        const P = (q.pares || []).filter(p => (p.a || p.ia) && (p.b || p.ib)).slice(0, 6);
        I.pares = P.map((p, i) => ({ a: p.a || "🖼", b: p.b || "🖼", i, img: p.ia || (I.opciones === "imagen" ? img(p.a) : ""), imgB: p.ib || "" }));
        I.izq = baraja ? shuffle(I.pares.map(p => p.i), R) : I.pares.map(p => p.i); I.der = shuffleDiff(I.pares.map(p => p.i), R); I.clave = I.pares.map(p => p.a + " = " + p.b); break;
      }
    }
    I.sol = solucion(I);
    return I;
  }

  /* b5 (G5) · 🗣 voz: lo que oye el navegador a un alumno estonio no siempre se escribe igual. Se compara «como suena»: b/v, h muda, ll/y, c/z/s,
     g/j ante e/i, qu/k/c, rr/r, y se admite 1 error cada 5 letras (distancia de edición). Contiene: la palabra, en cualquier parte de lo oído */
  const fonet = s => sinTildes(norm(s)).replace(/ñ/g, "\u0001").replace(/ch/g, "\u0002").replace(/h/g, "").replace(/\u0002/g, "ch").replace(/v/g, "b").replace(/w/g, "b")
    .replace(/ll/g, "y").replace(/qu/g, "k").replace(/c(?=[ei])/g, "s").replace(/z/g, "s").replace(/c/g, "k").replace(/g(?=[ei])/g, "j").replace(/x/g, "ks").replace(/rr/g, "r").replace(/(.)\1+/g, "$1").replace(/\u0001/g, "ñ");
  const editDist = (a, b) => { const m = a.length, n = b.length; if (!m || !n) return m || n; let p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; };
  const casiIgual = (a, b) => { if (a.split(" ").length !== b.split(" ").length) return false; const tol = Math.floor(Math.max(a.length, b.length) / 5); return editDist(a, b) <= tol; };      // mismas palabras; 1 error cada 5 letras
  function parecido(heard, valid, contiene) {
    const h = fonet(heard), w = fonet(valid); if (!h || !w) return false;
    if (casiIgual(h, w)) return true;
    if (!contiene) return false;
    const H = h.split(" "), n = w.split(" ").length;                           // la válida, en cualquier trozo de lo oído con su nº de palabras
    for (let i = 0; i + n <= H.length; i++) if (casiIgual(H.slice(i, i + n).join(" "), w)) return true;
    return false;
  }
  /* b5 (H4): «＿ ＿ ＿» una raya por letra de la solución (los espacios y los guiones se ven) */
  const rayas = w => `<div class="vqrayas" aria-hidden="true">${Array.from(LIMP(w)).map(c => /\p{L}|\p{N}/u.test(c) ? "<b>＿</b>" : c === " " ? "<i></i>" : `<span>${esc(c)}</span>`).join("")}</div>`;
  /* ---------- corregir ---------- */
  /* v0.39-b5 (fase14-b6.md §3.7): las tildes las decide la partida (o.tc = «Las tildes cuentan»), no cada pregunta.
     Sin o.tc (por defecto): una tilde que falta = acierto con aviso «ojo con la tilde» · con o.tc: fallo con aviso. El campo tildes de la pregunta ya no se usa. */
  const tilRegla = o => o && o.tc ? "exigir" : "avisar";
  const NOART = { art: false };
  function corregir(I, r, o) {
    let res = { ok: false, aviso: null }; const TIL = tilRegla(o);
    if (r == null || r === "") return Object.assign(res, { sol: solDe(I) });
    switch (I.tipo) {
      case "elegir": case "elegir_audio": case "intrusa": res.ok = I.clave.some(v => misma(I, v, r)); break;
      case "vf": { const v = r === true || r === "true" || r === "V" ? true : r === false || r === "false" || r === "F" ? false : null; res.ok = v !== null && v === I.clave; break; }
      case "hueco": {
        const L = Array.isArray(r) ? r : [r]; let ok = true, av = null;
        I.clave.forEach((g, i) => { const c = I.modo === "elegir" && esOpcion(I, L[i]) ? { ok: g.some(x => exacto(x) === exacto(L[i])) } : I.modo === "elegir" ? compara(L[i], g, "exigir", undefined, NOART) : compara(L[i], g, TIL, I.compara, NOART); if (!c.ok) ok = false; if (c.aviso) av = c.aviso; });
        res = { ok: ok && I.clave.length > 0, aviso: av }; break;
      }
      case "ordena": res.ok = norm((Array.isArray(r) ? r : String(r).split(/\s+/)).join(" ")) === norm(I.clave.join(" ")); break;
      case "letras": res.ok = norm(Array.isArray(r) ? r.join("") : r) === norm(I.clave); break;
      case "anagrama": case "traduce": res = compara(r, I.clave, TIL, I.compara, { idioma: I.idioma }); break;
      case "dictado": res = compara(r, I.clave, TIL, I.compara, NOART); break;              // b5: en el dictado se escribe lo que se dicta (con su artículo)
      case "escribe": {                                                       // cada respuesta válida con su modo: exacta (I.clave) o contiene (I.contiene)
        const vo = { idioma: I.idioma }, a = compara(r, I.clave, TIL, "exacta", vo), b = compara(r, I.contiene || [], TIL, "contiene", vo);
        res = (a.ok && !a.aviso) || (b.ok && !b.aviso) ? { ok: true, aviso: null } : a.ok || b.ok ? { ok: true, aviso: "tilde" } : { ok: false, aviso: a.aviso || b.aviso }; break;
      }
      case "ahorcado": { const g = new Set(Array.from(String((r && r.g) || "")).map(baseL)); const fallos = [...g].filter(c => !I.necesarias.includes(c)).length; res.ok = I.necesarias.every(c => g.has(c)) && fallos < I.fallosMax; break; }
      case "clasifica":
        if (I.tab) { const A = (r && r.a) || {}, F = I.fichas || [], c = F.filter(f => +A[f.k] === f.g).length; res.ok = F.length > 0 && c === F.length; res.frac = F.length ? c / F.length : 0; res.nOk = c; res.n = F.length; break; }      // b5 (H6): proporcional
        res.ok = norm(r) === norm(I.clave); break;
      case "relaciona": { const f = relFallos(I, r); res.ok = f.done && f.miss === 0; break; }
      case "voz": {
        if (r && r.manual) { res.ok = !!r.ok; break; }
        const h = sinTildes(norm(r && r.heard)), ex = I.compara === "exacta";
        res.ok = !!h && conVariantes(I.clave, { idioma: I.idioma }).some(c => { const w = sinTildes(norm(c)); return !!w && (h === w || (!ex && (" " + h + " ").includes(" " + w + " "))); });
        if (!res.ok && h && (I.idioma || "es") === "es") res.ok = conVariantes(I.clave, { idioma: "es" }).some(c => parecido(h, c, !ex));      // b5 (G5): comparación fonética
        break;
      }
    }
    if (!res.ok && res.aviso !== "tilde" && !["articulo", "pronombre", "atono"].includes(res.aviso)) res.aviso = null;
    return Object.assign(res, { sol: solDe(I) });
  }

  /* ---------- solución y respuesta dada (texto) ---------- */
  const solDe = I => I.tipo === "vf" ? solucion(I) : I.sol;                    // v0.42-b1.2: «Falso» se escribe en el idioma de quien lo lee, no en el del profesor
  function solucion(I) {
    switch (I.tipo) {
      case "vf": return I.clave ? T("vqTrue") : T("vqFalse") + (I.vfModo === "palabra" && I.vfw ? " · " + I.vfw : "");      // b5 (H1): falso → la palabra buena
      case "hueco": return I.partes.map((p, i) => p + (I.clave[i] ? I.clave[i][0] : "")).join("").trim();
      case "ordena": return I.clave.join(" ");
      case "letras": case "ahorcado": case "anagrama": case "dictado": case "voz": return LIMP(I.texto || I.palabra || "");
      case "escribe": return LIMP([...(I.clave || []), ...(I.contiene || [])][0] || "");
      case "clasifica": return I.tab ? I.gq.map((g, gi) => (g.g || "🖼") + ": " + I.fichas.filter(f => f.g === gi).map(f => f.t || "🖼").join(", ")).join(" · ") : I.clave;
      case "relaciona": return I.pares.map(p => p.a + " = " + p.b).join(" · ");
      default: return (I.clave || []).map(LIMP).join(" / ");
    }
  }
  function textoDado(I, r) {
    if (r == null || r === "") return "—";
    switch (I.tipo) {
      case "vf": return r === true || r === "true" || r === "V" ? T("vqTrue") : T("vqFalse");
      case "hueco": return (Array.isArray(r) ? r : [r]).map(x => x || "—").join(" · ");
      case "ordena": return (Array.isArray(r) ? r : [r]).join(" ");
      case "letras": return Array.isArray(r) ? r.join("") : String(r);
      case "ahorcado": return String((r && r.g) || "").split("").join(" ");
      case "relaciona": { const f = relFallos(I, r); return f.miss === 0 ? "✔" : "✘ ×" + f.miss; }
      case "voz": return r.manual ? (r.ok ? "✔" : "✘") : (r.heard || "—");
      case "clasifica": if (I.tab) { const c = (I.fichas || []).filter(f => +((r && r.a) || {})[f.k] === f.g).length; return c + "/" + (I.fichas || []).length; } return String(r);
      default: return String(r);
    }
  }
  /* texto de la voz automática */
  const vozDe = I => I.media && I.media.voz ? I.media.voz : I.tipo === "elegir_audio" ? (I.clave || [])[0] || I.texto : I.tipo === "ahorcado" ? I.pista : I.texto || I.palabra || "";

  /* ===================== DIBUJO (solo navegador) ===================== */
  const SRC = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
  const KEYS = { es: ["á", "é", "í", "ó", "ú", "ü", "ñ"], et: ["õ", "ä", "ö", "ü", "š", "ž"] };
  const langOf = I => I.idioma || "es";
  const vozLang = I => I.tipo === "traduce" ? I.idioma_o || "es" : I.idioma || "es";            // 3A-0: la voz lee el texto en su idioma
  let curAudio = null;
  function play(I, slow, which) {
    const aud = which === "pista" ? "tts" : (I.media && I.media.aud) || "tts", txt = which === "pista" ? I.pista : vozDe(I);
    try { if (curAudio) { curAudio.pause(); curAudio = null; } } catch (e) {}
    if (aud !== "tts" && ENV.audio) {
      return Promise.resolve(ENV.audio(aud)).then(url => { if (!url) return ENV.say && ENV.say(txt, slow, vozLang(I)); const a = new Audio(url); a.playbackRate = slow ? .75 : 1; curAudio = a; return a.play().catch(() => {}); }).catch(() => {});
    }
    if (ENV.say && txt) ENV.say(txt, slow, which === "pista" ? undefined : vozLang(I));
  }
  const imgTag = (id, cls) => id ? `<img class="qimg vqimg ${cls || ""}" data-img="${esc(id)}" alt="">` : "";
  const accKeys = l => `<div class="acck">${(KEYS[l] || KEYS.es).map(k => `<button type="button" class="btn small" data-vqk="${k}">${k}</button>`).join("")}</div>`;
  const hasAud = I => !!(I.media && I.media.aud) || I.tipo === "dictado" || I.tipo === "elegir_audio";
  const audBtns = (I, big, rep) => `<div class="vqaud"><button type="button" class="btn ${big ? "acc vqbig" : "small"}" data-vqplay="1">🔊 ${esc(T(rep ? "auRep" : "vqListen"))}</button><button type="button" class="btn small" data-vqslow="1">🐢 ${esc(T("auLento"))}</button></div>`;      // rep: ya ha sonado solo
  const langName = l => { const s = ENV.t("vlLang_" + l); return s && s !== "vlLang_" + l ? s : l.toUpperCase(); };

  /* 15E · enunciado traducido (idioma de la interfaz de quien mira). Antes de contestar no se enseña si chiva la respuesta: en Traduce nunca;
     si la pregunta es un audio o una imagen, tampoco. La explicación, siempre (sale después de contestar). */
  const miLang = () => (ENV.lang ? ENV.lang() : "es");
  function trad(I, campo, rv) {
    const s = QM && QM.enIdioma ? QM.enIdioma(I, campo, miLang()) : ""; if (!s || campo !== "texto" || rv) return s;
    if (I.tipo === "traduce" || I.preg === "audio" || I.preg === "imagen" || (I.tipo === "voz" && I.modo === "repite")) return "";
    return I.tipo !== "vf" && QM.chiva(I.texto, s, [I.clave, I.contiene].flat(2).filter(x => typeof x === "string")) ? "" : s;
  }
  const explHTML = (I, cls, ico) => { if (!I.expl && !trad(I, "expl")) return ""; const x = trad(I, "expl"); return `<div class="${cls}">${ico} ${esc(I.expl || x)}${I.expl && x && x !== I.expl ? `<div class="vqtrad" lang="${miLang()}">${esc(x)}</div>` : ""}</div>`; };

  function render(el, I, st, o) {
    o = o || {}; st = st || {}; if (st.pre && !o.reveal) { if (I.tipo === "hueco") { st.h = st.h || []; if (st.h[0] == null) st.h[0] = st.pre; } else if (st.a == null) st.a = st.pre; }      // v0.46-b5: la 💡 de los juegos escribe su letra
    const IN = !!o.interactive && !o.reveal, RV = !!o.reveal, resp = o.resp, res = o.res;
    const tipo = I.tipo, h = [];
    const prompt = tipo === "escribe" ? "" : T("vqp_" + (I.src === "auto" && I.auto === "elegir_et" ? "elegir" : tipo));     // 3A-0 (F6): ⌨ Escribe sin texto de la app: solo lo que escribe el profesor
    if (prompt) h.push(`<div class="qPrompt">${esc(prompt)}</div>`);
    const showImg = I.media && I.media.img && !(tipo === "ahorcado" && !RV && st.pistaImg === false);
    const media = (showImg ? imgTag(I.media.img) : "") + (hasAud(I) && tipo !== "voz" ? audBtns(I, tipo === "dictado" || tipo === "elegir_audio", (o.autoplay || (RV && !o.board)) && (tipo === "dictado" || tipo === "elegir_audio")) : "");
    let tr = trad(I, "texto", RV); const trHTML = () => { const x = tr; tr = ""; return x ? `<div class="vqtrad vqtq" lang="${miLang()}">${esc(x)}</div>` : ""; };
    const texto = t2 => t2 ? `<div class="qText${t2.length > 40 ? " long" : ""}">${esc(t2)}</div>${trHTML()}` : "";
    const isOk = v => (I.clave || []).some(x => misma(I, x, v));
    switch (tipo) {
      case "elegir": case "elegir_audio": case "intrusa": {
        h.push(media + texto((I.preg === "audio" || I.preg === "imagen") && !RV ? "" : I.texto));      // b5 (H7/H8): con la pregunta en audio o en imagen, el texto no se ve (en audio, es lo que dice la voz)
        const grid = I.opts.length === 4 ? " grid2" : "";
        h.push(`<div class="opts vqopts${grid}${I.opciones ? " vq-" + I.opciones : ""}">` + I.opts.map((x, i) => {
          const cls = RV ? (x.ok || isOk(x.v) ? " good" : resp != null && misma(I, x.v, resp) ? " wrong" : "") : "";
          let inner;
          if (I.opciones === "imagen" && x.img) inner = imgTag(x.img, "vqoimg") + (RV ? `<small>${esc(x.v)}</small>` : "");
          else if (x.img && I.opciones !== "audio") inner = imgTag(x.img, "vqoimg") + (RV ? `<small>${esc(x.v)}</small>` : "");          // b6 (G4): la respuesta con imagen, solo la imagen (la palabra, al corregir)
          else if (I.opciones === "audio") inner = `<span class="vqonum">${i + 1}</span>` + (RV ? `<small>${esc(x.v)}</small>` : "");
          else inner = esc(x.v);
          const play1 = I.opciones === "audio" ? `<button type="button" class="btn small vqosay" data-vqsay="${i}">🔊</button>` : "";
          return `<div class="vqo">${play1}<button type="button" class="opt c${i % 4}${cls}" data-vqo="${i}" ${IN ? "" : "disabled"}>${inner}</button></div>`;
        }).join("") + `</div>`);
        break;
      }
      case "vf":
        h.push(media + (I.vfModo === "palabra" ? (I.enun ? texto(I.enun) : "") + `<div class="qWord vqvfw">${esc(I.texto)}</div>` : texto(I.texto)));
        h.push(`<div class="opts">${[true, false].map((v, i) => `<button type="button" class="opt tf${i}${RV ? (v === I.clave ? " good" : resp === v ? " wrong" : "") : ""}" data-vqvf="${v}" ${IN ? "" : "disabled"}>${v ? "✔" : "✘"} ${esc(T(v ? "vqTrue" : "vqFalse"))}</button>`).join("")}</div>`);
        break;
      case "hueco": {
        st.h = st.h || []; h.push(media);
        const gapHTML = i => {
          if (RV && resp == null) return `<span class="blank vqgap ok">${esc(I.clave[i][0])}</span>`;          // solución sin respuesta (Pizarra: lo marca el profesor)
          if (RV) { const g = (Array.isArray(resp) ? resp : [resp])[i], ok = compara(g, I.clave[i], I.modo === "elegir" ? "exigir" : tilRegla(o), undefined, NOART).ok;
            return `<span class="blank vqgap ${ok ? "ok" : "bad"}">${esc(ok ? g : I.clave[i][0])}${!ok && g ? ` <s>${esc(g)}</s>` : ""}</span>`; }
          if (I.modo === "elegir") return `<span class="blank vqgap${st.h[i] ? " fill" : ""}${(st.gi || 0) === i ? " cur" : ""}" data-vqgi="${i}">${esc(st.h[i] || "___")}</span>`;
          if (IN && I.nletras) { const w = LIMP(I.clave[i][0] || ""); return `<span class="vqgapw"><input class="typein vqgapin" data-vqg="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(st.h[i] || "")}" size="${Math.max(4, w.length + 1)}" maxlength="${w.length + 3}" aria-label="${esc(T("b5NLet", { n: Array.from(w).filter(c => /\p{L}/u.test(c)).length }))}">${rayas(w)}</span>`; }
          return IN ? `<input class="typein vqgapin" data-vqg="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(st.h[i] || "")}" size="${Math.max(4, (I.clave[i][0] || "").length + 1)}">` : `<span class="blank">___</span>`;
        };
        h.push(`<div class="qText vqsent">${I.partes.map((p, i) => esc(p) + (i < I.clave.length ? gapHTML(i) : "")).join("")}</div>` + trHTML());
        if (I.pista && !RV && !o.noHint) h.push(`<div class="qHint">(${esc(I.pista)})</div>`);
        if (I.modo === "elegir" && !RV) h.push(`<div class="opts">${I.opts.map((x, i) => `<button type="button" class="opt c${i % 4}${st.h.includes(x.v) ? " sel" : ""}" data-vqho="${i}" ${IN ? "" : "disabled"}>${esc(x.v)}</button>`).join("")}</div>`);
        if (IN && I.modo !== "elegir") h.push(accKeys(langOf(I)));
        if (IN) h.push(`<div><button type="button" class="btn ok" data-vqok="1">✔ ${esc(T("vqCheck"))}</button></div>`);
        break;
      }
      case "ordena": case "letras": {
        st.p = st.p || []; const F = I.fichas, used = new Set(st.p), isL = tipo === "letras";
        h.push(media);
        if (isL && I.serp) {                                                     // b5 (H5): 🐍 Serpiente
          const SP = I.serp; st.sp = st.sp || []; const last = st.sp[st.sp.length - 1], inP = new Set(st.sp), pathS = new Set(SP.path);
          const adj = (a, b) => a == null || (Math.abs(a - b) === 1 && Math.floor(a / SP.n) === Math.floor(b / SP.n)) || Math.abs(a - b) === SP.n;
          const got = st.sp.map(i => SP.cells[i]).join("");
          h.push(`<div class="vqline letters vqsline">${RV ? `<span class="vqtile good">${esc(I.texto)}</span>` : got.trim() ? Array.from(got).map(c => c === " " ? `<span class="vqsgap"></span>` : `<span class="vqtile in">${esc(c)}</span>`).join("") : `<span class="muted2">${esc(T("b5SerpH"))}</span>`}</div>`);
          h.push(`<div class="vqserp" style="--sn:${SP.n}" role="grid" aria-label="${esc(T("b5Serp"))}">${SP.cells.map((c, i) => { const on = inP.has(i) || (RV && pathS.has(i)), cls = (on ? " on" : "") + (i === SP.start && !st.sp.length && !RV ? " start" : "") + (c === " " ? " sp" : "") + (RV && pathS.has(i) ? " good" : "");
            return `<button type="button" class="vqsc${cls}" data-vqsn="${i}" ${IN && !RV && !inP.has(i) && (st.sp.length ? adj(last, i) : i === SP.start) ? "" : "disabled"} aria-label="${esc(c === " " ? "␣" : c)}">${c === " " ? "" : esc(c.toUpperCase())}</button>`; }).join("")}</div>`);
          if (IN && !RV) h.push(`<div class="row c"><button type="button" class="btn small" data-vqsback="1" ${st.sp.length ? "" : "disabled"}>⌫</button><button type="button" class="btn small" data-vqsclr="1" ${st.sp.length ? "" : "disabled"}>↺ ${esc(T("vqClear"))}</button></div>`);
          if (RV && res && !res.ok) h.push(`<div class="vqgiven">✘ ${esc(textoDado(I, resp))}</div>`);
          break;
        }
        if (RV) h.push(`<div class="vqline done">${(isL ? [I.texto] : I.clave).map(v => `<span class="vqtile good">${esc(v)}</span>`).join("")}</div>` + (res && !res.ok ? `<div class="vqgiven">✘ ${esc(textoDado(I, resp))}</div>` : ""));
        else {
          h.push(`<div class="vqline${isL ? " letters" : ""}">${st.p.map(k => `<button type="button" class="vqtile in" data-vqout="${k}" ${IN ? "" : "disabled"}>${esc(F[k].v)}</button>`).join("") || `<span class="muted2">${esc(T(isL ? "vqTapLetters" : "vqTapWords"))}</span>`}</div>`);
          h.push(`<div class="vqbank">${F.map((x, k) => used.has(k) ? `<span class="vqtile ghost">${esc(x.v)}</span>` : `<button type="button" class="vqtile" data-vqin="${k}" ${IN ? "" : "disabled"}>${esc(x.v)}</button>`).join("")}</div>`);
          if (IN) h.push(`<div class="row c"><button type="button" class="btn small" data-vqclr="1">↺ ${esc(T("vqClear"))}</button><button type="button" class="btn ok" data-vqok="1" ${st.p.length === F.length ? "" : "disabled"}>✔ ${esc(T("vqCheck"))}</button></div>`);
        }
        break;
      }
      case "anagrama":
        h.push(media + `<div class="qWord vqanag">${esc(RV ? I.texto : I.revuelta)}</div>` + (I.pista ? `<div class="qHint">(${esc(I.pista)})</div>` : ""));
        break;
      case "escribe":
        h.push(media + texto(I.texto));
        break;
      case "traduce":
        h.push(media + `<div class="vqlang">${esc(langName(I.idioma_o))} → ${esc(langName(I.idioma))}</div>` + texto(I.texto));
        break;
      case "dictado":
        h.push(media);
        break;
      case "voz":
        if (I.modo === "repite" && !RV) {                                        // b5 (H9): 👂 Escucha y repite: no se ve la palabra; pista «p _ _ _ o» que se destapa con cada intento fallido
          const W0 = Array.from(I.texto || ""), idxL = W0.map((c, i) => /\p{L}/u.test(c) ? i : -1).filter(i => i >= 0), show = new Set([idxL[0], idxL[idxL.length - 1], ...idxL.slice(1, 1 + (st.tries || 0))]);
          h.push(media + audBtns(I, true, o.autoplay)
            + (I.pistaL ? `<div class="mask vqmask vqrep" aria-label="${esc(T("b5Pista"))}">${W0.map((c, i) => /\p{L}/u.test(c) ? `<span>${show.has(i) ? esc(c) : "_"}</span>` : `<span>${c === " " ? "&nbsp;" : esc(c)}</span>`).join("")}</div>` : ""));
        } else
        h.push(media + `<div class="qWord sentence">${esc(I.texto)}</div><div class="vqaud"><button type="button" class="btn small" data-vqplay="1">🔊 ${esc(T("vqModel"))}</button><button type="button" class="btn small" data-vqslow="1">🐢 ${esc(T("auLento"))}</button></div>`);
        if (IN) {
          if (SRC && !o.manual) h.push(`<button type="button" class="btn acc mic" data-vqmic="1">🎤 ${esc(T("vqMic"))}</button><div class="muted2 vqmicmsg">${esc(st.msg || T("vqMicTries"))}</div>`);
          else h.push(`<div class="muted2 vqmicmsg">${esc(T(SRC ? "vqManual" : "vqMicNo"))}</div>`);
          h.push(`<div class="row c"><button type="button" class="btn ok" data-vqman="1">✔ ${esc(T(o.self ? "vqSaidOkMe" : "vqSaidOk"))}</button><button type="button" class="btn bad" data-vqman="0">✘ ${esc(T(o.self ? "vqSaidBadMe" : "vqSaidBad"))}</button></div>`);   // 14D: en el móvil, en primera persona
        }
        break;
      case "ahorcado": {
        st.g = st.g || ""; const g = new Set(Array.from(st.g)), fallos = [...g].filter(c => !I.necesarias.includes(c)).length;
        h.push(media + (I.pista ? `<div class="qHint vqpista">💡 ${esc(I.pista)} <button type="button" class="btn small" data-vqpista="1" title="${esc(T("vqListen"))}">🔊</button></div>` : ""));
        h.push(`<div class="vqhang">${hangSVG(RV ? (res && res.ok ? fallos : I.fallosMax) : fallos)}<div class="mask vqmask">${Array.from(I.palabra).map(c => /\p{L}/u.test(c) ? `<span>${RV || g.has(baseL(c)) ? esc(c) : "_"}</span>` : `<span>${c === " " ? "&nbsp;" : esc(c)}</span>`).join("")}</div></div>`);
        if (!RV) h.push(`<div class="vqlives">${"❤️".repeat(Math.max(0, I.fallosMax - fallos))}${"🤍".repeat(Math.min(I.fallosMax, fallos))}</div><div class="vqkb">${"abcdefghijklmnñopqrstuvwxyz".split("").map(c => `<button type="button" class="btn small${g.has(c) ? (I.necesarias.includes(c) ? " ok" : " bad") : ""}" data-vqlt="${c}" ${IN && !g.has(c) ? "" : "disabled"}>${c.toUpperCase()}</button>`).join("")}</div>`);
        break;
      }
      case "clasifica":
        if (I.tab) {                                                             // b5 (H6): tablero: tocar una ficha y luego su grupo (en el móvil, mejor que arrastrar)
          st.ta = st.ta || {}; const A = RV && resp && resp.a ? resp.a : st.ta, F = I.fichas, G = I.gq;
          const fic = f => (f.img ? imgTag(f.img, "small") : "") + (f.t && !f.img ? esc(f.t) : "");
          h.push(media + `<div class="qText">${esc(I.texto || T("b5ClasDef"))}</div>`);
          h.push(`<div class="vqtab" style="--gn:${G.length}">${G.map((g, gi) => `<div class="vqtg c${gi % 4}"><button type="button" class="vqtgh" data-vqtg="${gi}" ${IN && !RV ? "" : "disabled"}>${g.img ? imgTag(g.img, "small") : ""}${g.g ? `<b>${esc(g.g)}</b>` : ""}</button>
            <div class="vqtgi">${F.filter(f => A[f.k] != null && +A[f.k] === gi).map(f => `<button type="button" class="vqtf${RV ? (+A[f.k] === f.g ? " good" : " wrong") : ""}" data-vqtf="${esc(f.k)}" ${IN && !RV ? "" : "disabled"}>${fic(f)}</button>`).join("")}</div></div>`).join("")}</div>`);
          const left = F.filter(f => A[f.k] == null);
          if (!RV) h.push(`<div class="vqbank vqtbank">${left.map(f => `<button type="button" class="vqtf${st.sel === f.k ? " sel" : ""}" data-vqtf="${esc(f.k)}" ${IN ? "" : "disabled"}>${fic(f)}</button>`).join("") || `<span class="muted2">${esc(T("b5ClasOk"))}</span>`}</div>`);
          if (IN && !RV) h.push(`<div class="muted2 vqhelp">${esc(T("b5ClasH"))}</div><div class="row c"><button type="button" class="btn ok" data-vqok="1" ${left.length ? "disabled" : ""}>✔ ${esc(T("vqCheck"))}</button></div>`);
          if (RV) h.push(`<div class="vqsolpairs">${G.map((g, gi) => `<span><b>${esc(g.g || "🖼")}</b>: ${F.filter(f => f.g === gi).map(f => esc(f.t || "🖼")).join(", ")}</span>`).join("")}</div>`);
          break;
        }
        h.push(media + (I.texto ? `<div class="qWord sentence">${esc(I.texto)}</div>` : ""));
        h.push(`<div class="opts vqgroups">${I.grupos.map((g, i) => `<button type="button" class="opt c${i % 4}${RV ? (norm(g) === norm(I.clave) ? " good" : norm(resp) === norm(g) ? " wrong" : "") : ""}" data-vqgr="${i}" ${IN ? "" : "disabled"}>🗂 ${esc(g)}</button>`).join("")}</div>`);
        break;
      case "relaciona": {
        st.done = st.done || {}; const done = st.done, doneR = new Set(Object.values(done));
        const L = i => { const p = I.pares[i]; return p.img ? imgTag(p.img, "small") + (RV ? `<small>${esc(p.a)}</small>` : "") : esc(p.a); };
        const Rt = i => { const p = I.pares[i]; return p.imgB ? imgTag(p.imgB, "small") + (RV ? `<small>${esc(p.b)}</small>` : "") : esc(p.b); };      // 3A-0: imagen también a la derecha
        h.push(`<div class="mt vqmt"><div class="mtc">${I.izq.map(i => `<button type="button" class="mtl${done[i] != null || RV ? " ok" : ""}${st.sel === i ? " sel" : ""}" data-vql="${i}" ${IN && done[i] == null ? "" : "disabled"}>${L(i)}</button>`).join("")}</div>
          <div class="mtc">${I.der.map(i => `<button type="button" class="mtr${doneR.has(i) || RV ? " ok" : ""}${st.selR === i ? " sel" : ""}" data-vqr="${i}" ${IN && !doneR.has(i) ? "" : "disabled"}>${Rt(i)}</button>`).join("")}</div></div>`);
        if (IN) h.push(`<div class="muted2 vqhelp">${esc(T("vqMatchHelp"))}${st.miss ? " · ✘ " + st.miss : ""}</div>`);
        if (RV) h.push(`<div class="vqsolpairs">${I.pares.map(p => `<span>${esc(p.a)} = ${esc(p.b)}</span>`).join("")}</div>`);
        break;
      }
    }
    if (["anagrama", "traduce", "dictado", "escribe"].includes(tipo)) {
      if (IN) h.push(`<input class="typein" data-vqin2="1" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(T("vqTypeHere"))}" value="${esc(st.a || "")}">${I.nletras ? rayas([...(I.clave || []), ...(I.contiene || [])][0] || "") : ""}${accKeys(langOf(I))}<div><button type="button" class="btn ok" data-vqok="1">✔ ${esc(T("vqCheck"))}</button></div>`);
      else if (RV && resp != null) h.push(`<div class="vqgiven">${esc(T("vqGiven", { s: textoDado(I, resp) }))}</div>`);
    }
    { const x = trHTML(); if (x) h.splice(prompt ? 1 : 0, 0, x); }                                     // 15E: tipos sin enunciado propio (Ordena, Letras, Clasifica…): bajo el título
    if (IN) h.push(`<div class="qTip vqtip"></div>`);
    if (RV && res) h.push(`<div class="verdict ${res.ok ? "ok" : "bad"} vqverdict">${res.ok ? "✔ " + esc(T("vqRight")) : "✘ " + esc(T("vqWrong"))}${res.aviso === "tilde" ? `<small>${esc(T(res.ok ? "vqTildeWarn" : "vqTildeBad"))}</small>` : res.aviso === "articulo" ? `<small>${esc(T("b5ArtSlip"))}</small>` : res.aviso === "pronombre" || res.aviso === "atono" ? `<small>${esc(T(res.aviso === "atono" ? "vbAtono" : "vbMira"))}</small>` : ""}${!res.ok || res.aviso ? `<div class="vqsol">${esc(T("vqSol", { s: I.sol }))}</div>` : ""}${explHTML(I, "vqexpl", "💬")}</div>`);
    el.innerHTML = `<div class="vqbox${o.board ? " board" : ""}" data-vqtipo="${tipo}">${h.join("")}</div>`;
    if (ENV.hydrate) ENV.hydrate(el);
    wire(el, I, st, o);
  }

  function hangSVG(n) {
    const P = [`<circle cx="70" cy="30" r="11"/>`, `<line x1="70" y1="41" x2="70" y2="72"/>`, `<line x1="70" y1="50" x2="55" y2="62"/>`, `<line x1="70" y1="50" x2="85" y2="62"/>`, `<line x1="70" y1="72" x2="58" y2="92"/>`, `<line x1="70" y1="72" x2="82" y2="92"/>`];
    return `<svg class="vqhsvg" viewBox="0 0 110 110" width="110" height="110" aria-hidden="true"><g stroke="#14213d" stroke-width="4" fill="none" stroke-linecap="round"><line x1="10" y1="104" x2="60" y2="104"/><line x1="25" y1="104" x2="25" y2="6"/><line x1="25" y1="6" x2="70" y2="6"/><line x1="70" y1="6" x2="70" y2="19"/>${P.slice(0, n).join("")}</g></svg>`;
  }

  function wire(el, I, st, o) {
    const on = (sel, fn) => el.querySelectorAll(sel).forEach(b => b.addEventListener("click", e => { e.preventDefault(); fn(b, e); }));
    on("[data-vqplay]", () => play(I, false)); on("[data-vqslow]", () => play(I, true)); on("[data-vqpista]", () => play(I, false, "pista"));
    on("[data-vqsay]", b => { const x = I.opts[+b.dataset.vqsay]; if (!x) return;                 // b5 (H7): el audio grabado o subido de la respuesta; si no, la voz automática
      try { if (curAudio) { curAudio.pause(); curAudio = null; } } catch (e) {}
      if (x.aud && ENV.audio) return Promise.resolve(ENV.audio(x.aud)).then(url => { if (!url) return ENV.say && ENV.say(x.v, false, I.idioma); const a = new Audio(url); curAudio = a; return a.play().catch(() => {}); }).catch(() => {});
      if (ENV.say) ENV.say(x.v, false, I.idioma); });
    if (!o.interactive || o.reveal) return;
    let sent = false;
    const send = r => { if (sent) return; sent = true; st.sent = true; o.onAnswer && o.onAnswer(r); };
    const tip = m => { const x = el.querySelector(".vqtip"); if (x) x.textContent = m ? "⚠ " + m : ""; };
    const redo = () => render(el, I, st, o);
    on("[data-vqo]", b => send(I.opts[+b.dataset.vqo].v));
    on("[data-vqvf]", b => send(b.dataset.vqvf === "true"));
    on("[data-vqgr]", b => send(I.grupos[+b.dataset.vqgr]));
    /* teclas de tildes: escriben en la última casilla usada */
    let lastIn = el.querySelector("input.typein");
    el.querySelectorAll("input.typein").forEach(x => { x.addEventListener("focus", () => { lastIn = x; }); });
    on("[data-vqk]", b => { const x = lastIn; if (!x) return; const s = x.selectionStart ?? x.value.length, e2 = x.selectionEnd ?? s; x.value = x.value.slice(0, s) + b.dataset.vqk + x.value.slice(e2); x.focus(); x.setSelectionRange(s + 1, s + 1); x.dispatchEvent(new Event("input", { bubbles: true })); });
    el.querySelectorAll("[data-vqg]").forEach(x => x.addEventListener("input", () => { st.h[+x.dataset.vqg] = x.value; }));
    const in2 = el.querySelector("[data-vqin2]"); if (in2) { in2.addEventListener("input", () => { st.a = in2.value; }); in2.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); ok(); } }); }
    el.querySelectorAll("[data-vqg]").forEach(x => x.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); ok(); } }));
    /* hueco · elegir: se rellena el hueco marcado */
    on("[data-vqgi]", b => { st.gi = +b.dataset.vqgi; if (st.h[st.gi]) st.h[st.gi] = ""; redo(); });
    on("[data-vqho]", b => { const v = I.opts[+b.dataset.vqho].v, k = st.h.indexOf(v); if (k >= 0) { st.h[k] = ""; st.gi = k; return redo(); }
      let gi = st.gi || 0; if (st.h[gi]) gi = I.clave.findIndex((_, i) => !st.h[i]); if (gi < 0) gi = 0; st.h[gi] = v; const nx = I.clave.findIndex((_, i) => !st.h[i]); st.gi = nx < 0 ? gi : nx;
      if (I.clave.length === 1) return send([v]); redo(); });
    /* fichas: ordena y letras */
    on("[data-vqin]", b => { st.p.push(+b.dataset.vqin); if (I.tipo === "letras" && st.p.length === I.fichas.length) return send(st.p.map(k => I.fichas[k].v).join("")); redo(); });
    on("[data-vqout]", b => { const k = +b.dataset.vqout; st.p = st.p.filter(x => x !== k); redo(); });
    on("[data-vqclr]", () => { st.p = []; redo(); });
    on("[data-vqsn]", b => { const SP = I.serp, i = +b.dataset.vqsn; st.sp = st.sp || []; st.sp.push(i);      // b5 (H5): serpiente
      const L = st.sp.map(k => SP.cells[k]).filter(c => c !== " "); if (L.length >= SP.len) return send(L.join("")); redo(); });
    on("[data-vqtf]", b => { const k = b.dataset.vqtf; if (st.ta && st.ta[k] != null) { delete st.ta[k]; st.sel = k; } else st.sel = st.sel === k ? null : k; redo(); });      // b5 (H6)
    on("[data-vqtg]", b => { if (st.sel == null) { b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 400); return; } st.ta = st.ta || {}; st.ta[st.sel] = +b.dataset.vqtg; st.sel = null; redo(); });
    on("[data-vqsback]", () => { (st.sp = st.sp || []).pop(); redo(); });
    on("[data-vqsclr]", () => { st.sp = []; redo(); });
    /* ahorcado */
    on("[data-vqlt]", b => { const c = b.dataset.vqlt; if (st.g.includes(c)) return; st.g += c; const g = new Set(Array.from(st.g)), fallos = [...g].filter(x => !I.necesarias.includes(x)).length;
      if (I.necesarias.every(x => g.has(x)) || fallos >= I.fallosMax) return send({ g: st.g }); redo(); });
    /* relaciona: la pareja equivocada se avisa en el momento (como en los juegos) */
    const relMark = () => { el.querySelectorAll("[data-vql]").forEach(x => x.classList.toggle("sel", +x.dataset.vql === st.sel)); el.querySelectorAll("[data-vqr]").forEach(x => x.classList.toggle("sel", +x.dataset.vqr === st.selR)); };
    const relTry = (l, r, first) => {                       // b7 (R2): se empieza por cualquier lado; si falla, se desmarcan las dos (como en la 🎲)
      (st.tries = st.tries || []).push([l, r]);
      if (r === l) { st.done[l] = r; st.sel = null; st.selR = null; }
      else { st.miss = (st.miss || 0) + 1; st.sel = null; st.selR = null; relMark(); const b = el.querySelector(first === "l" ? `[data-vqr="${r}"]` : `[data-vql="${l}"]`);
        if (b) { b.classList.add("wrong", "shake"); setTimeout(() => { b.classList.remove("wrong", "shake"); }, 400); } try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
        const hp = el.querySelector(".vqhelp"); if (hp) hp.textContent = T("vqMatchHelp") + " · ✘ " + st.miss; return; }
      if (Object.keys(st.done).length === I.pares.length) return send({ miss: st.miss || 0, p: st.tries || [] }); redo(); };
    on("[data-vql]", b => { const l = +b.dataset.vql; if (st.selR != null) return relTry(l, st.selR, "r"); st.sel = st.sel === l ? null : l; relMark(); });
    on("[data-vqr]", b => { const r = +b.dataset.vqr; if (st.sel != null) return relTry(st.sel, r, "l"); st.selR = st.selR === r ? null : r; relMark(); });
    /* voz */
    on("[data-vqman]", b => send({ ok: b.dataset.vqman === "1", manual: true }));
    on("[data-vqmic]", b => {
      if (st.listening || !SRC) return; let rec; try { rec = new SRC(); } catch (e) { return; }
      const msg = m => { st.msg = m; const x = el.querySelector(".vqmicmsg"); if (x) x.textContent = m; };
      rec.lang = ({ es: "es-ES", et: "et-EE", en: "en-GB", ru: "ru-RU" })[I.idioma] || "es-ES"; rec.interimResults = false; rec.maxAlternatives = 5; st.listening = true; b.textContent = "👂 " + T("vqMicListen");
      try { speechSynthesis.cancel(); } catch (e) {}
      let got = false;
      rec.onresult = ev => { got = true; const alts = [...ev.results[0]].map(a => a.transcript), hit = alts.find(a => corregir(I, { heard: a }).ok);
        if (hit) { msg("✔ " + T("vqHeard", { w: hit })); return send({ heard: hit }); }
        st.tries = (st.tries || 0) + 1; const heard = alts[0] || "";
        if (st.tries >= 3) { msg(T("vqHeard", { w: heard })); return send({ heard: heard || "" }); }
        msg(T("vqMicAgain", { w: heard, n: 3 - st.tries })); if (I.modo === "repite" && I.pistaL) redo(); };      // b5 (H9): una letra más de la pista
      rec.onerror = e => msg(e.error === "not-allowed" ? T("vqMicAllow") : T("vqMicNotHeard"));
      rec.onend = () => { st.listening = false; b.textContent = "🎤 " + T("vqMic"); if (!got && !st.msg) msg(T("vqMicNotHeard")); };
      try { rec.start(); } catch (e) { st.listening = false; }
    });
    /* comprobar */
    function ok() {
      if (I.tipo === "hueco") { const L = I.clave.map((_, i) => (st.h[i] || "").trim()); if (L.some(x => !x)) return tip(T("vqWriteFirst")); if (st.pre) L[0] = root.QG.conPista(st.pre, L[0], x => compara(x, I.clave[0], "avisar", undefined, NOART).ok, Array.from(I.clave[0][0] || "").length); return send(L); }
      if (I.tipo === "ordena") { if (st.p.length !== I.fichas.length) return tip(T("vqPlaceAll")); return send(st.p.map(k => I.fichas[k].v)); }
      if (I.tipo === "letras") return send(st.p.map(k => I.fichas[k].v).join(""));
      if (I.tipo === "clasifica" && I.tab) { const A = st.ta || {}; if (I.fichas.some(f => A[f.k] == null)) return tip(T("vqPlaceAll")); return send({ a: Object.assign({}, A) }); }      // b5 (H6)
      const v = (st.a || "").trim(); if (!v) return tip(T("vqWriteFirst")); send(st.pre ? root.QG.conPista(st.pre, v, x => corregir(I, x).ok, Array.from(solucion(I) || "").length) : v);
    }
    on("[data-vqok]", ok);
    if (o.autoplay && hasAud(I) && (I.tipo === "dictado" || I.tipo === "elegir_audio" || (I.tipo === "voz" && I.modo === "repite"))) setTimeout(() => play(I, false), 250);
    const f = el.querySelector("input.typein"); if (f && o.focus !== false) try { f.focus({ preventScroll: true }); if (st.pre) f.setSelectionRange(f.value.length, f.value.length); } catch (e) {}
  }

  const api = { trad, explHTML, setEnv, preparar, corregir, solucion, solDe, textoDado, render, play, posiblesAuto, compara, relFallos, norm, sinTildes, rng, ESCRIBE, ORAL, vozDe, ENV, parecido, fonet, version: 3 };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.VQ = api;
})(typeof window !== "undefined" ? window : globalThis);
