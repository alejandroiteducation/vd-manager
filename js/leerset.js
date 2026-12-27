/* VD Manager · 3A (14D · bloque 3) · Pieza común «leer de un set» (fase14.md §2.42.15, E1–E2). Sin pantalla.
   La usan las plantillas que leen sets (▶ de un set o de Flashcards → fila 🧩; «palabras de un set» al crear una plantilla), la importación
   desde Flashcards (Crear set, «Importar de» del editor) y, en la 14F, las actividades de clase. Funciona en el navegador (window.LEERSET) y en node.

   FUENTE (src): una lista de PREGUNTAS de un set (modelo de js/preguntas.js) o de PALABRAS de Flashcards (VL.wordCards: {es, art, et, en, ru, L, img, imgM, main, setName}).
     También {qs, grupos} (preguntas + los grupos de la cabecera del set, en su orden).
   OPCIONES (o): pal = idioma de la palabra (es, et, en, ru) · par = idioma de la pareja, "img" (su imagen) o "" (lo que tenga cada pregunta)
     · imgOf(palabra) = imagen automática por el nombre (la de siempre) · hasImg(id) · titulo · idioma (del set)
   QUÉ LEE (E2):
     palabras  [{t, img}]            🎲, correctas de Elección múltiple / Traduce / ⌨ Respuesta, Dictado, Letras, Anagrama, Ahorcado, elementos de 🗂; 1.ª columna (o «Palabra en») de Flashcards
     parejas   [{a, b, ia, ib}]      a = la palabra (la respuesta) · b = su pareja (otro idioma, enunciado, origen de Traduce) · ia / ib = imagen de cada lado
                                     🎲 ES↔ET (o imagen↔palabra) · `pares` de 🔗 · texto↔correcta de Traduce, Elección múltiple, ⌨ Respuesta · palabra↔pista · Flashcards con «Pareja en»
     grupos    {grupos, items:[{t, img, g}]}   🗂 Clasifica (grupos del set en su orden) · Flashcards: un set por grupo (su nombre)
     frases    [texto]               🔀 Ordena la frase («dolor_de_cabeza» = un solo trozo → «Yo / tengo / dolor de cabeza»)
     huecos    [texto con [x]]       🧩 Rellena el hueco (la primera válida de cada hueco)
     quiz      [{q, a, w, img}]      Elección múltiple con sus incorrectas + las parejas (pareja → palabra)
   PLANTILLAS: aEx(src, tpl, o) → {ex, n, falta} = contenido para js/ex-core.js (items {a, b, img, g, w}, groups, text) o lo que falta:
     "grupos" (≥ 2 grupos) · "frases" · "huecos" · "parejas" · "no" (la plantilla no lee sets: 📍 diagrama, 🧮 matemáticas).
     Lo que necesita cada plantilla (nº mínimo) lo dice VDExCore.need en el navegador (aquí no se repite).
   desdeFlashcards(words, tipo, o) → {qs, salta, cambio, aResp}: preguntas de un tipo a partir de palabras de Flashcards (antes QM.desdeFlashcards, 3A-0). */
(function (root) {
  "use strict";
  const QMx = () => root.QM || (typeof require !== "undefined" ? require("./preguntas.js") : null);
  const LANGS = ["es", "et", "en", "ru"];
  const str = v => v == null ? "" : String(v).trim();
  const list = v => (Array.isArray(v) ? v : v == null || v === "" ? [] : typeof v === "object" ? Object.values(v) : String(v).split("|")).map(str).filter(Boolean);
  const nrm = s => str(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();
  /* plantillas de js/ex-core.js por lo que leen (mismas claves que VDExCore.T; las categorías son las de cada plantilla) */
  const CAT = {
    pairs: ["une", "oveja", "globos", "flash", "giratorias", "parejas", "sino", "crucigrama", "escribe"],
    quiz: ["cuestionario", "concurso", "pierde", "acertijo", "fruta", "avion", "laberinto"],
    list: ["anagrama", "ahorcado", "deletrea", "orden", "observar", "magneticas", "sopa"],
    board: ["rueda", "cajas", "cartas"],
    groups: ["grupos", "rapida", "vf", "topos"],
    text: ["completar", "reordenar"], no: ["diagrama", "mates"]
  };
  const catOf = k => Object.keys(CAT).find(c => CAT[c].includes(k)) || "no";
  const ORDER = [].concat(CAT.quiz, CAT.pairs, CAT.list, CAT.groups, CAT.text, CAT.board);

  const esFuente = src => Array.isArray(src) ? src : src && Array.isArray(src.qs) ? src.qs : src && Array.isArray(src.words) ? src.words : [];
  const sonPreguntas = L => L.some(x => x && x.tipo);
  /* palabra de Flashcards o de 🎲 en un idioma (en español, con su artículo) */
  function txt(w, l) {
    if (!w) return ""; if (w.L && w.L[l]) return str(w.L[l]);
    return l === "es" ? str(((w.art ? w.art + " " : "") + (w.es || ""))) : str(w[l]);
  }
  const autoImg = (w, o) => { if (w.img && (!o.hasImg || o.hasImg(w.img))) return w.img; if (w.imgM) return ""; const im = o.imgOf ? o.imgOf(w.es || txt(w, "es")) : ""; return im || ""; };

  /* ---------- idiomas que tiene la fuente (para «Palabra en / Pareja en») ---------- */
  function idiomas(src, o) {
    o = o || {}; const L = esFuente(src), codes = new Set(); let img = false;
    const pal = w => { LANGS.forEach(l => { if (txt(w, l)) codes.add(l); }); if (autoImg(w, o)) img = true; };
    if (sonPreguntas(L)) L.forEach(q => { if (q.tipo === "auto" && q.palabra) pal(Object.assign({}, q.palabra, q.media && q.media.img ? { img: q.media.img } : {}, q.media && q.media.imgM ? { imgM: true } : {}));
      else { if (q.media && q.media.img) img = true; (q.pares || []).forEach(p => { if (p.ia || p.ib) img = true; }); } });
    else L.forEach(pal);
    return { codes: LANGS.filter(l => codes.has(l)), img };
  }

  /* ---------- palabras de Flashcards / 🎲 → parejas con los idiomas elegidos ---------- */
  function parDePalabra(w, o) {
    const pal = o.pal || "es", par = o.par == null ? "" : o.par;
    const A = txt(w, pal); if (!A) return null;
    if (par === "img") { const im = autoImg(w, o); return im ? { a: A, b: "", ib: im } : null; }
    if (par) { const B = txt(w, par), im = autoImg(w, o); return B ? Object.assign({ a: A, b: B }, im ? { ia: im } : {}) : null; }      // con su imagen (la de la palabra)
    const otro = LANGS.filter(l => l !== pal).map(l => txt(w, l)).find(Boolean) || "", im = autoImg(w, o);       // sin elegir: el primer otro idioma y, si no, su imagen
    return otro ? Object.assign({ a: A, b: otro }, im ? { ia: im } : {}) : im ? { a: A, b: "", ib: im } : { a: A, b: "" };
  }
  const palDeAuto = q => Object.assign({}, q.palabra || {}, q.media && q.media.img ? { img: q.media.img } : {}, q.media && q.media.imgM ? { imgM: true } : {});

  /* ---------- lectura completa (E2) ---------- */
  function leer(src, o) {
    o = o || {}; const L = esFuente(src), R = { palabras: [], parejas: [], grupos: { grupos: [], items: [] }, frases: [], huecos: [], quiz: [] };
    const seenP = new Set(), addP = p => { if (p) Object.keys(p).forEach(k => { if (p[k] === undefined) delete p[k]; }); if (!p || !(p.a || p.ia) || !(p.b || p.ib)) return; const k = nrm(p.a) + "|" + nrm(p.b) + "|" + (p.ia || "") + "|" + (p.ib || ""); if (seenP.has(k)) return; seenP.add(k); R.parejas.push(p); };
    const seenW = new Set(), addW = (t, img) => { t = str(t); if (!t && !img) return; const k = nrm(t) || ("🖼" + img); if (seenW.has(k)) return; seenW.add(k); R.palabras.push(img ? { t, img } : { t }); };
    const gIdx = g => { g = str(g); if (!g) return -1; let i = R.grupos.grupos.findIndex(x => nrm(x) === nrm(g)); if (i < 0) { R.grupos.grupos.push(g); i = R.grupos.grupos.length - 1; } return i; };
    if (!Array.isArray(src) && src && Array.isArray(src.grupos)) src.grupos.forEach(gIdx);
    if (!sonPreguntas(L)) {                                               // palabras de Flashcards
      const sets = [...new Set(L.map(w => str(w.setName)).filter(Boolean))];
      L.forEach(w => { const p = parDePalabra(w, o); if (!p) return; if ((w._ia || []).some(l => l === o.par || l === (o.pal || o.idioma || "es"))) p.au = 1; addP(p); addW(p.a, p.ia || (o.par === "img" ? p.ib : autoImg(w, o)));
        R.quiz.push({ q: p.b, a: p.a, w: [], img: p.ib || p.ia || "" });
        if (sets.length >= 2) R.grupos.items.push({ t: p.a, img: autoImg(w, o) || undefined, g: gIdx(w.setName) }); });
      return R;
    }
    /* b6 (§2.50 G4): una pregunta con imagen da la pareja imagen ↔ palabra, nunca enunciado ↔ palabra */
    L.forEach(q => { const m = q.media || {}, img = m.img || "", c0 = list(q.correcta)[0] || "", ic = (q.imgc || [])[0] || "";
      switch (q.tipo) {
        case "auto": { const w = palDeAuto(q), p = parDePalabra(w, o); if (p) { addP(p); addW(p.a, p.ia || p.ib || ""); R.quiz.push({ q: p.b, a: p.a, w: [], img: p.ib || p.ia || "" }); } break; }
        case "elegir": case "elegir_audio": if (c0 || ic) { addP({ a: c0, ia: ic || undefined, b: img ? "" : str(q.texto), ib: img || undefined }); addW(c0, ic);
          R.quiz.push({ q: str(q.texto), a: c0, w: list(q.incorrectas), img }); } break;
        case "escribe": if (c0) { addP({ a: c0, b: img ? "" : str(q.texto), ib: img || undefined }); addW(c0, img); R.quiz.push({ q: str(q.texto), a: c0, w: [], img }); } break;
        case "traduce": if (c0 && q.texto) { addP({ a: c0, b: img ? "" : str(q.texto), ib: img || undefined }); addW(c0, img); R.quiz.push({ q: str(q.texto), a: c0, w: [], img }); } break;
        case "dictado": case "letras": case "anagrama": case "ahorcado": case "voz": { const t = str(q.texto); if (!t) break; addW(t, img);
          const b = str(q.pista); if (b || img) { addP({ a: t, b: img ? "" : b, ib: img || undefined }); R.quiz.push({ q: b, a: t, w: [], img }); } break; }
        case "relaciona": (q.pares || []).forEach(p => { addP({ a: str(p.b), ia: p.ib || undefined, b: str(p.a), ib: p.ia || undefined }); addW(p.b, p.ib || ""); }); break;
        case "clasifica": {
          if ((q.grupos_q || []).length) { (q.grupos_q || []).forEach(G => { const g = gIdx(G.g); if (g < 0) return; (G.items || []).forEach(it => { const t = str(it.t); if (!t && !it.img) return; R.grupos.items.push(it.img ? { t, img: it.img, g } : { t, g }); addW(t, it.img); }); }); break; }      // b5 (H6)
          const t = str(q.texto); if (!t && !img) break; const g = gIdx(q.grupo); if (g >= 0) R.grupos.items.push(img ? { t, img, g } : { t, g }); addW(t, img); break; }
        case "ordena": { const t = str(q.texto); if (t) R.frases.push(/_/.test(t) ? t.split(/\s+/).map(x => x.replace(/_/g, " ")).join(" / ") : t); break; }
        case "hueco": { const t = str(q.texto); if (/\[[^\]]+\]/.test(t)) R.huecos.push(t.replace(/\[([^\]]+)\]/g, (x, g) => "[" + str(g.split("/")[0]) + "]")); break; }
        case "intrusa": addW(c0, ic); list(q.incorrectas).forEach((x, i) => addW(x, (q.imgi || [])[i] || "")); break;
        default: break;
      }
    });
    return R;
  }
  const palabras = (src, o) => leer(src, o).palabras;
  const parejas = (src, o) => leer(src, o).parejas;
  const grupos = (src, o) => leer(src, o).grupos;
  const frases = (src, o) => leer(src, o).frases;

  /* ---------- contenido para una plantilla (js/ex-core.js) ---------- */
  const clean = it => { const o = {}; Object.keys(it).forEach(k => { const v = it[k]; if (v != null && v !== "" && !(Array.isArray(v) && !v.length)) o[k] = v; }); return o; };
  function itemsDePares(P) {          // a = la palabra (se escribe, se busca, se une) · b = su pareja · img = la imagen de la pareja (o la de la palabra)
    return P.map(p => { const a = p.a || p.b, b = p.a ? p.b : ""; return a ? clean({ a, b, img: p.ib || p.ia || "" }) : null; }).filter(Boolean);
  }
  /* b5 (H10): en las plantillas no se ven los corchetes; las de letras (sopa, crucigrama, ahorcado, anagrama, deletrea, orden, magnéticas, escribe)
     usan la forma corta («la estantería [de libros]» → «estantería») */
  const LETRAS = new Set(["sopa", "crucigrama", "ahorcado", "anagrama", "deletrea", "orden", "magneticas", "escribe"]);
  const limpiaEx = (ex, tpl) => { const QM = QMx(), L = x => QM && QM.limpiar ? QM.limpiar(x) : x, C = x => QM && QM.corta ? QM.corta(x) : L(x);
    if (ex && Array.isArray(ex.items)) ex.items = ex.items.map(it => Object.assign({}, it, it.a ? { a: (LETRAS.has(tpl) ? C : L)(it.a) } : {}, it.b ? { b: L(it.b) } : {}));
    return ex; };
  function aEx(src, tpl, o) { const r = aEx0(src, tpl, o); if (r && r.ex) r.ex = limpiaEx(r.ex, tpl); return r; }
  function aEx0(src, tpl, o) {
    o = o || {}; const R = leer(src, o), cat = catOf(tpl), base = { name: o.titulo || "", tpl, style: "pizarra", lang: o.pal || o.idioma || "es", items: [], groups: [], opts: {} };
    const res = (ex, n, falta) => ({ ex: n ? ex : null, n, falta: n ? "" : falta });
    if (cat === "no") return res(base, 0, "no");
    if (cat === "groups") {
      const G = R.grupos, used = [...new Set(G.items.map(x => x.g))];
      if (tpl === "vf" || tpl === "topos" || G.grupos.length < 2 || used.length < 2) return res(base, 0, "grupos");
      return res(Object.assign(base, { groups: G.grupos.slice(), items: G.items.map(x => clean({ a: x.t || "🖼", img: x.img || "", g: x.g })) }), G.items.length, "grupos");
    }
    if (tpl === "reordenar") return res(Object.assign(base, { items: R.frases.map(f => ({ a: f })) }), R.frases.length, "frases");
    if (tpl === "completar") return res(Object.assign(base, { text: R.huecos.join("\n") }), R.huecos.length, "huecos");
    if (cat === "quiz") {
      const seen = new Set(), items = [];
      R.quiz.forEach(x => { if (!x.a) return; const k = nrm(x.q) + "|" + nrm(x.a); if (seen.has(k)) return; seen.add(k); items.push(clean({ a: x.q || (x.img ? "❓" : ""), b: x.a, img: x.img || "", w: x.w && x.w.length ? x.w.slice(0, 5) : undefined })); });
      const ok = items.filter(i => i.a && i.b); return res(Object.assign(base, { items: ok }), ok.length, "parejas");
    }
    const items = itemsDePares(R.parejas);
    if (cat === "list" || cat === "board") {                       // listas: también las palabras sueltas (sin pareja)
      const have = new Set(items.map(i => nrm(i.a)));
      R.palabras.forEach(w => { if (w.t && !have.has(nrm(w.t))) { have.add(nrm(w.t)); items.push(clean({ a: w.t, img: w.img || "" })); } });
    }
    return res(Object.assign(base, { items }), items.length, "parejas");
  }
  /* qué plantillas puede jugar la fuente: [{k, ex, n, falta}] en el orden de ORDER (sin comprobar el mínimo de cada una: VDExCore.need) */
  const plantillas = (src, o) => ORDER.map(k => Object.assign({ k }, aEx(src, k, o)));

  /* ---------- 3A-0 · preguntas a partir de palabras de Flashcards con los idiomas elegidos (antes QM.desdeFlashcards) ----------
     o.pal = idioma de la palabra (la respuesta; en Traduce, la que se ve) · o.par = idioma de la pareja / el enunciado, "img" (su imagen) o "" (nada) · o.setIdioma = idioma del set.
     Relaciona: las palabras se juntan en preguntas de 3 a 6 parejas (pareja a la izquierda, palabra a la derecha). Clasifica: grupo = nombre del set
     de Flashcards (un set por grupo). 🎲 solo en español: en otro idioma pasa a ⌨ Respuesta («escribe»). Devuelve {qs, salta, cambio, aResp}. */
  const SIN_EXTRA = w => { const c = Object.assign({}, w); delete c.L; delete c.main; delete c.setName; delete c._fc; delete c._vb; return c; };
  function desdeFlashcards(words, tipo, o) {
    const QM = QMx(); o = o || {}; const out = [], salta = []; let cambio = 0;
    const pal = o.pal || "es", par = o.par == null ? "" : o.par, setL = o.setIdioma || "es";
    const idi = q => { if (pal !== setL) q.idioma = pal; return q; };
    let t = tipo || "auto";
    let aResp = 0; if (t === "auto" && pal !== "es") { t = "escribe"; aResp = (words || []).length; }
    const usa = [];
    (words || []).forEach(w => { const A = txt(w, pal), Bi = par === "img" ? str(w.img) : "", Bt = par && par !== "img" ? txt(w, par) : "";
      if (!A || (par === "img" && !Bi) || (par && par !== "img" && !Bt)) { salta.push(A || w.es || ""); return; } usa.push({ w, A, Bi, Bt }); });
    /* v0.44-b6.1 · verbos: formas con la misma pareja («él es» y «ella es» = tema on). Al escribir valen todas; en Relaciona no van juntas */
    const VB = root.VERBOS, dos = (x, y) => !!(VB && x !== y && x.Bt && nrm(x.Bt) === nrm(y.Bt) && VB.esPron(x.w.art) && VB.esPron(y.w.art)), iguales = x => pal === "es" ? usa.filter(y => dos(x, y)).map(y => y.A) : [];
    const med = x => x.Bi ? { img: x.Bi, imgM: true } : undefined;
    if (t === "relaciona") {
      const n = usa.length, k = Math.ceil(n / 6);
      if (n >= 3 && usa.some(x => usa.some(y => dos(x, y)))) {
        const G = []; usa.forEach(x => { const g = G.find(g => g.length < 6 && !g.some(y => dos(x, y))); g ? g.push(x) : G.push([x]); });
        G.forEach(g => { for (const y of usa) if (g.length < 3 && !g.includes(y) && !g.some(z => dos(y, z))) g.push(y);
          if (g.length < 3) g.forEach(x => salta.push(x.A)); else out.push(idi(QM.normalizar({ tipo: t, pares: g.map(x => ({ a: x.Bt || (x.Bi ? str(x.w.es) : ""), ia: x.Bi || undefined, b: x.A })) }))); });
        return { qs: out, salta, cambio, aResp };
      }
      if (n < 3) { usa.forEach(x => salta.push(x.A)); return { qs: [], salta, cambio, aResp }; }
      for (let i = 0, from = 0; i < k; i++) { const sz = Math.floor(n / k) + (i < n % k ? 1 : 0), ch = usa.slice(from, from + sz); from += sz;
        out.push(idi(QM.normalizar({ tipo: t, pares: ch.map(x => ({ a: x.Bt || (x.Bi ? str(x.w.es) : ""), ia: x.Bi || undefined, b: x.A })) }))); }
      return { qs: out, salta, cambio, aResp };
    }
    usa.forEach(x => { let q;
      switch (t) {
        case "auto": { q = QM.deLegacy(SIN_EXTRA(x.w)); break; }
        case "escribe": q = { tipo: t, texto: x.Bt, media: med(x), correcta: [x.A, ...iguales(x)] }; break;
        case "elegir": q = { tipo: t, texto: x.Bt, media: med(x), correcta: [x.A], auto_incorrectas: true }; break;
        case "elegir_audio": q = { tipo: t, texto: "", correcta: [x.A], auto_incorrectas: true, media: Object.assign({ aud: "tts" }, med(x) || {}) }; break;
        case "traduce": q = x.Bt ? { tipo: t, texto: x.A, idioma_o: pal, idioma: par, correcta: [x.Bt] } : { tipo: "escribe", media: med(x), correcta: [x.A] }; break;      // la palabra se ve y se escribe su pareja (como siempre: perro → koer)
        case "dictado": case "letras": case "voz": q = { tipo: t, texto: x.A, media: med(x) }; break;
        case "anagrama": case "ahorcado": q = { tipo: t, texto: x.A, media: med(x), pista: x.Bt || undefined }; break;
        case "clasifica": q = { tipo: t, texto: x.A, media: med(x), grupo: x.w.setName || "" }; break;
        case "vf": { const im = x.Bi || (x.w.img && !x.w.imgM ? str(x.w.img) : ""); q = { tipo: t, vf_modo: "palabra", correcta: [x.A], media: im ? { img: im, imgM: true } : undefined, texto: x.Bt || undefined }; break; }      // b5 (H1): V/F con la palabra (V o F al azar)
        default: { const q0 = QM.deLegacy(SIN_EXTRA(x.w)), c = QM.cambiarTipo(q0, t); q = QM.validar(c).length ? q0 : c; if (q === q0) cambio++; }
      }
      if (x.w._fc && x.w._fc.set) q.media = Object.assign({}, q.media || {}, { fc: { set: String(x.w._fc.set), ficha: String(x.w._fc.ficha || "") } });      // b6 (G1): la tarjeta de origen (= ítem de la bolsa)
      q = QM.normalizar(q); if (q.tipo !== "traduce" && q.tipo !== "auto") idi(q);
      if (QM.validar(q).filter(e => e !== "tiempo").length) { salta.push(x.A); return; }
      out.push(q); });
    return { qs: out, salta, cambio, aResp };
  }

  /* ---------- 14F · actividades de clase (P1, fase14.md §2.44): un set o Flashcards → actividad, y al revés ----------
     aActividad(src, tipo, o) → {x, n, falta}: contenido de setx para js/tablero.js (copia) o lo que falta ("parejas" · "grupos" · "lista").
       relaciona / memory: las parejas (a = la palabra, b = su pareja; imagen en cada lado) · clasifica: los grupos (≥ 2) · ordena: la primera frase
       (en trozos) o, si no hay frases, las palabras en su orden. lados = [«Palabra en», «Pareja en»] (si la pareja es 🖼, el 2.º es el de la palabra).
     aPreguntas(tipo, x) → {qs, grupos}: preguntas de un set a partir de una actividad (🔗 Relaciona de 3–6 parejas · 🗂 Clasifica · 🔀 Ordena la frase). */
  const MINA = { relaciona: 3, memory: 3, clasifica: 2, ordena: 3, marcas: 3, puzle: 4, tabla: 4 };
  const card = (t, img) => { const c = { t: str(t) }; if (img) c.img = img; return c; };
  function aActividad(src, tipo, o) {
    o = o || {}; const R = leer(src, o), pal = o.pal || o.idioma || "es", par = o.par && o.par !== "img" ? o.par : pal === "es" ? "et" : "es";
    const base = { lados: [pal, par], corr: "momento", tam: "M", sonido: true };
    const out = (x, n, falta) => ({ x: n >= MINA[tipo] ? x : null, n, falta: n >= MINA[tipo] ? "" : falta });
    if (tipo === "relaciona" || tipo === "memory") {
      /* §2.45: una cosa por tarjeta, como LearningApps: la palabra (texto) ↔ su pareja (la imagen o la palabra en el otro idioma) */
      const one = (t, img, name) => t ? { m: "t", t: str(t) } : img ? { m: "img", img, t: str(name || "") } : null;
      const pares = R.parejas.map(p => ({ a: one(p.a, p.ia, p.b), b: p.ib && (o.par === "img" || !p.b) ? { m: "img", img: p.ib, t: str(p.a) } : one(p.b, p.ib, p.a), au: p.au })).filter(p => p.a && p.b).map(p => { if (p.au && p.b.m === "t") p.b.ia = 1; delete p.au; return p; });      // v0.45 (fallo 47): traducción 🤖 sin confirmar, para que no cuente en la biblioteca común
      return out(Object.assign(base, { pares }, tipo === "relaciona" ? { orient: "v" } : { ocultar: false }), pares.length, "parejas");
    }
    if (tipo === "clasifica") {
      const G = R.grupos, grupos = G.grupos.map((g, i) => ({ fondo: card(g), items: G.items.filter(x => x.g === i).map(x => x.t ? { m: "t", t: str(x.t) } : card(x.t, x.img)) })).filter(g => g.items.length);
      const n = grupos.length >= 2 && grupos.every(g => g.items.length >= 2) ? grupos.length : Math.min(1, grupos.length);
      return out(Object.assign(base, { grupos, mostrar: "una", orden: "azar" }), n, "grupos");
    }
    if (tipo === "ordena") {
      let items = [];
      if (R.frases.length) { const f = R.frases[0]; items = (/ \/ /.test(f) ? f.split(" / ") : f.split(/\s+/)).map(x => card(x)); }
      else items = R.palabras.filter(w => w.t || w.img).map(w => card(w.t, w.img));
      return out(Object.assign(base, { items, modo: "vertical", numeros: true }), items.length, "lista");
    }
    /* 14F-2 · 📍 Marcas: las palabras como tarjetas, sin colocar (el profesor las pone en la imagen) · 🖼 Puzle: las preguntas del set
       (o, desde Flashcards, «Elección múltiple» con la pareja de enunciado); o.fondo = la imagen (portada del set), si la hay */
    if (tipo === "marcas") {
      const marcas = R.palabras.filter(w => w.t).map(w => ({ x: null, y: null, col: 0, c: { m: "t", t: str(w.t) } }));
      return out(Object.assign(base, { marcas, modo: "etiqueta", fondo: o.fondo || "" }), marcas.length, "marcas");
    }
    if (tipo === "puzle") {
      const QM = QMx(); let qs = [];
      if (Array.isArray(src)) qs = desdeFlashcards(src, "elegir", { pal, par: o.par == null ? par : o.par, setIdioma: o.idioma }).qs;
      else qs = ((src && src.qs) || []).filter(q => q && q.tipo);
      qs = qs.filter(q => !QM || !QM.validar(QM.normalizar(q)).filter(e => e !== "tiempo").length).map(q => { const c = JSON.parse(JSON.stringify(q)); delete c.id; delete c.pos; return c; });
      return out(Object.assign(base, { preguntas: qs, fondo: o.fondo || "", fallo: "repite" }), qs.length, "preguntas");
    }
    /* v0.45-b2 · 📋 Tabla: de listas de verbos, una fila por persona y una columna por verbo (y por «no», y por gusta / gustan); de otras palabras (solo al crear), palabra ↔ pareja */
    if (tipo === "tabla") {
      const VB = root.VERBOS, L = esFuente(src), W = VB && !sonPreguntas(L) ? L.filter(w => w._vb && w.art && VB.esPron(w.art)) : [], cols = [], filas = [], cab = [], fila = n => { let f = filas.find(q => q.t === n); if (!f) filas.push(f = { t: n, c: [] }); return f; };
      /* fallo 68: listas antiguas: «él/ella» son dos filas, y la nota entre paréntesis («es (formal)») no es parte de la forma */
      const quien = a => { const m = /^(a )?(él|ellos)\s*\/\s*(ella|ellas)$/i.exec(str(a)); return m ? [m[2], m[3]].map(p => (m[1] || "") + p) : [str(a)]; }, forma = s => str(s).replace(/\s*\([^)]*\)/g, "").trim() || str(s);
      if (W.length) W.forEach(w => { const es = forma(w.es), no = /^no\s/i.test(es), g = w._vb.tipo === "g" ? es.split(" ").pop() : "", n = (no ? "no " : "") + (g || w._vb.inf), k = w.setName + "|" + n; let j = cab.indexOf(k); if (j < 0) { j = cab.push(k) - 1; cols.push(n); } quien(w.art).forEach(a => { const f = fila(a); if (!f.c[j]) f.c[j] = { t: es }; }); });
      else if (o.crear) { const NL = { es: "español", et: "eesti", en: "English", ru: "русский" }; R.parejas.forEach(p => { if (p.a && p.b) fila(p.a).c[0] = { t: p.b }; }); if (filas.length) cols.push(NL[par] || par); base.esq = NL[pal] || pal; }
      filas.forEach(f => cols.forEach((_, j) => { if (!f.c[j]) f.c[j] = { t: "" }; })); const n = filas.reduce((a, f) => a + f.c.filter(c => c.t).length, 0); return out(Object.assign(base, { cols, filas, modo: "arrastra" }), n, o.crear ? "parejas" : "verbos");
    }
    return { x: null, n: 0, falta: "no" };
  }
  function aPreguntas(tipo, x) {
    const QM = QMx(); x = x || {}; const L = v => Array.isArray(v) ? v.filter(Boolean) : v && typeof v === "object" ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]).filter(Boolean) : [];
    const qs = [], grupos = [], C = c => c || {};
    if (tipo === "relaciona" || tipo === "memory") {
      const P = L(x.pares).filter(p => (str(C(p.a).t) || C(p.a).img) && (str(C(p.b).t) || C(p.b).img)), n = P.length, k = Math.ceil(n / 6);
      for (let i = 0, from = 0; i < k && n >= 3; i++) { const sz = Math.floor(n / k) + (i < n % k ? 1 : 0), ch = P.slice(from, from + sz); from += sz;
        qs.push(QM.normalizar({ tipo: "relaciona", pares: ch.map(p => { const o = { a: str(C(p.b).t), b: str(C(p.a).t) }; if (C(p.b).img) o.ia = C(p.b).img; if (C(p.a).img) o.ib = C(p.a).img; return o; }) })); }
    } else if (tipo === "clasifica") {
      L(x.grupos).forEach((g, gi) => { const name = str(C(g.fondo).t) || "G" + (gi + 1); if (!grupos.includes(name)) grupos.push(name);
        L(g.items).forEach(c => { if (!str(c.t) && !c.img) return; qs.push(QM.normalizar(Object.assign({ tipo: "clasifica", texto: str(c.t), grupo: name }, c.img ? { media: { img: c.img, imgM: true } } : {}))); }); });
    } else if (tipo === "ordena") {
      const T = L(x.items).map(c => str(c.t)).filter(Boolean); if (T.length >= 2) qs.push(QM.normalizar({ tipo: "ordena", texto: T.map(s => s.replace(/\s+/g, "_")).join(" ") }));
    } else if (tipo === "tabla") { const C0 = L(x.cols).map(str); L(x.filas).forEach(f => C0.forEach((c, j) => { const z = (f.c || [])[j], v = z && str(z.t); if (v) qs.push(QM.normalizar({ tipo: "escribe", texto: str(f.t) + " ___" + (c ? " (" + c + ")" : ""), correcta: v.split("|").map(str).filter(Boolean) })); })); }
    else if (tipo === "puzle") L(x.preguntas).forEach(q => { if (q && q.tipo) qs.push(QM.normalizar(q)); });          // 14F-2: el Puzle → sus preguntas
    return { qs: qs.filter(q => !QM.validar(q).filter(e => e !== "tiempo").length), grupos };
  }

  const api = { leer, palabras, parejas, grupos, frases, idiomas, aEx, plantillas, desdeFlashcards, aActividad, aPreguntas, txt, CAT, ORDER, catOf, version: 2 };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LEERSET = api;
})(typeof window !== "undefined" ? window : globalThis);
