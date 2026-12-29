/* VD Manager · Generador de preguntas de las partidas (Fase 3).
   Funciones puras: no tocan la página ni Firebase. Se usan en el navegador (window.QG) y en las pruebas con node.

   Cada pregunta es un objeto autónomo (no depende del banco una vez creada):
     {t: tipo, lbl: etiqueta corta para los informes, sp: texto para la voz (o vacío), ...campos del tipo}
   Clases de respuesta (QG.TYPES[t].k):
     ch = opción múltiple (o: opciones, a: índice correcto)     tf = verdadero/falso (a: 0 verdadero, 1 falso; vale la mitad)
     wr = respuesta escrita (a: respuesta, al: otras válidas)   mt = relacionar varias (pr: parejas)
     tl = poner la tilde      cl = clasificar      hu = completar letras      vo = voz (leer / escuchar y repetir)
   Grupos: w = fichas de palabra · q = fichas de pregunta propia · t = tildes (fichas de palabra con silabeo y frases de la ruleta). */
(function (root) {
  "use strict";
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const nfc = s => String(s ?? "").normalize("NFC");
  const stripAcute = s => String(s ?? "").normalize("NFD").replace(/́/g, "").normalize("NFC");
  const plain = s => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  const ACC = /[áéíóúÁÉÍÓÚ]/, VOW = "aeiouAEIOU", ACUTE = { a: "á", e: "é", i: "í", o: "ó", u: "ú", A: "Á", E: "É", I: "Í", O: "Ó", U: "Ú" };

  const TYPES = {
    ipick: { g: "w", k: "ch", ico: "🖼" },  iwrite: { g: "w", k: "wr", ico: "🖼✍" }, match: { g: "w", k: "mt", ico: "🔗" },
    tf: { g: "w", k: "tf", ico: "✅" },     mean: { g: "w", k: "ch", ico: "❓" },     pick: { g: "w", k: "ch", ico: "🔘" },
    etes: { g: "w", k: "wr", ico: "🇪🇪→🇪🇸" }, art: { g: "w", k: "ch", ico: "el/la" }, odd: { g: "w", k: "ch", ico: "🕵" },
    gap: { g: "w", k: "wr", ico: "🧩" },     dict: { g: "w", k: "wr", ico: "✍️" },
    qpick: { g: "q", k: "ch", ico: "🔘" },   qtf: { g: "q", k: "tf", ico: "✅" },     qwrite: { g: "q", k: "wr", ico: "✍" },
    tilde: { g: "t", k: "tl", ico: "✏️" },   tipo: { g: "t", k: "ch", ico: "🔤" },    clasif: { g: "t", k: "cl", ico: "🗂" },
    intrusa: { g: "t", k: "ch", ico: "🕵️" }, huecos: { g: "t", k: "hu", ico: "🧩" }, leer: { g: "t", k: "vo", ico: "🗣" }, repetir: { g: "t", k: "vo", ico: "🎤" },
    /* b5 (fase14-b6.md §2): formas nuevas del 🎲, hechas con la pieza común (js/vq.js) por el motor (VQFORMA): k = "vq" */
    anagrama: { g: "w", k: "vq", ico: "🔠" }, serpiente: { g: "w", k: "vq", ico: "🐍" }, escucha: { g: "w", k: "vq", ico: "👂" }
  };
  const ORDER = ["ipick", "iwrite", "match", "tf", "mean", "pick", "etes", "art", "odd", "gap", "dict", "anagrama", "serpiente", "escucha", "qpick", "qtf", "qwrite",
    "leer", "repetir"];
  /* v0.45-b2.2: las cinco de tildes ya no se generan en ningún juego (js/formas.js, TILDES). Siguen en TYPES, y se pintan y se corrigen, por los deberes y las partidas hechos antes */
  const FUERA = ["tilde", "tipo", "clasif", "intrusa", "huecos"];
  const isTF = t => TYPES[t] && TYPES[t].k === "tf";

  /* ===================== Tildes (portado de Tildes en juego) ===================== */
  const TLABEL = { aguda: "Aguda", llana: "Llana", esdrujula: "Esdrújula" }, TIPOS = ["aguda", "llana", "esdrujula"];
  function sylParts(raw) {                        // "ca-[mión]" → {syl:["ca","mión"], ton:1}
    const parts = String(raw || "").trim().split("-").map(s => s.trim()).filter(Boolean); if (!parts.length) return null;
    let ton = parts.findIndex(p => p.includes("["));
    const syl = parts.map(p => p.replace(/[\[\]]/g, ""));
    if (ton < 0) ton = syl.findIndex(s => ACC.test(s));
    if (ton < 0) ton = syl.length === 1 ? 0 : (/[aeiouns]$/i.test(stripAcute(syl[syl.length - 1])) ? syl.length - 2 : syl.length - 1);
    return { syl, ton };
  }
  function catOf(syl, ton) {
    const n = syl.length, fe = n - ton; if (n === 1) return "especial";
    const w = syl.join(""), has = ACC.test(w), e = /[aeiouns]$/i.test(stripAcute(w));
    const rule = fe === 1 ? e : fe === 2 ? !e : true; if (has && !rule) return "especial";
    return fe === 1 ? "aguda" : fe === 2 ? "llana" : "esdrujula";
  }
  function addAccent(w) {
    const ch = Array.from(w), groups = []; let cur = null;
    ch.forEach((c, i) => { if (VOW.includes(c)) { if (cur && cur.end === i - 1) { cur.idx.push(i); cur.end = i; } else { cur = { idx: [i], end: i }; groups.push(cur); } } else cur = null; });
    if (!groups.length) return w;
    const g = groups.length >= 2 ? groups[groups.length - 2] : groups[0];
    let k = g.idx.find(i => "aeoAEO".includes(ch[i])); if (k === undefined) k = g.idx[g.idx.length - 1];
    ch[k] = ACUTE[ch[k]]; return ch.join("");
  }
  const counterpart = a => ACC.test(a) ? stripAcute(a) : addAccent(a);
  const typeOf = it => { if (!it || it.kind !== "word") return null; const n = it.syl.length, fe = n - it.ton; return n === 1 ? null : fe === 1 ? "aguda" : fe === 2 ? "llana" : "esdrujula"; };
  function tonicIdx(it) {
    const ch = Array.from(it.word); let off = 0; for (let s = 0; s < it.ton; s++) off += Array.from(it.syl[s]).length;
    const syl = Array.from(it.syl[it.ton]); let k = syl.findIndex(c => ACC.test(c)); if (k < 0) k = syl.findIndex(c => "aeoAEO".includes(c));
    if (k < 0) { for (let i = syl.length - 1; i >= 0; i--) if (VOW.includes(syl[i])) { k = i; break; } } return off + Math.max(0, k);
  }
  /* Ficha → elemento de tildes: palabras de una sola pieza con silabeo, o frases de la ruleta (___ + tilde diacrítica) */
  function tildeItem(c) {
    if (!c) return null;
    if (c.type !== "q") {
      const es = String(c.es || "").trim(); if (!es || /\s/.test(es)) return null;
      let raw = c.syl; if (!raw && root.Silabeo) raw = root.Silabeo.split(es).syl;
      const a = sylParts(raw || es); if (!a) return null;
      const word = a.syl.join(""); if (nfc(word).toLowerCase() !== nfc(es).toLowerCase()) return null;
      return { kind: "word", syl: a.syl, ton: a.ton, word, cat: catOf(a.syl, a.ton) };
    }
    const q = String(c.q || ""), a = String(c.a || "").trim(), w1 = String(c.w1 || "").trim();
    if (!/_{2,}/.test(q) || !a || !w1 || a === w1 || plain(a) !== plain(w1)) return null;
    return { kind: "sentence", q: q.replace(/_{2,}/, "___"), h: c.qet || "", a, n: c.exp || "", cat: "especial" };
  }
  const display = it => it.kind === "word" ? it.word : it.q.replace("___", it.a);

  /* ===================== Utilidades de fichas ===================== */
  const withArt = c => (c.art ? c.art + " " : "") + (c.es || "");
  const keyOf = s => plain(s).replace(/[^\p{L}\p{N} ]+/gu, "").replace(/\s+/g, " ");
  const isWord = c => c && c.type !== "q" && String(c.es || "").trim();
  const isQ = c => c && c.type === "q" && String(c.q || "").trim() && String(c.a || "").trim();
  const wrongs = c => [c.w1, c.w2, c.w3].map(x => String(x || "").trim()).filter(Boolean);
  const alts = c => String(c.alt || "").split("|").map(x => x.trim()).filter(Boolean);
  /* v0.44-b6.1 · verbos: dos formas con el mismo estonio («él es» y «ella es» = tema on; «usted es» y «vosotros sois» = teie olete) valen las dos: ninguna puede salir como falsa de la otra */
  const gemela = (c, d) => { const V = root.VERBOS; return !!(V && c !== d && c.et && d.et && c.art && d.art && keyOf(c.et) === keyOf(d.et) && V.esPron(c.art) && V.esPron(d.art)); };
  /* distractores: otras fichas del mismo banco primero; si no llegan, de los demás bancos elegidos */
  function distract(pool, c, field, n, fmt) {
    const own = keyOf(fmt ? fmt(c) : c[field]), seen = new Set([own]), out = [];
    const take = arr => { for (const d of shuffle(arr)) { if (out.length >= n) return; const v = fmt ? fmt(d) : String(d[field] || "").trim(), k = keyOf(v); if (!v || seen.has(k) || gemela(c, d)) continue; seen.add(k); out.push(v); } };
    take(pool.filter(d => d !== c && d._b === c._b)); take(pool.filter(d => d !== c && d._b !== c._b));
    return out;
  }
  const choice = (right, others) => { const o = shuffle([right, ...others]); return { o, a: o.indexOf(right) }; };

  /* ===================== Compatibilidad ficha ↔ tipo ===================== */
  function compat(t, c, ctx) {
    const W = ctx.words, Q = ctx.qs;
    switch (t) {
      case "ipick": return isWord(c) && c.img && W.filter(d => d.img && d !== c).length >= 2;
      case "iwrite": return isWord(c) && !!c.img;
      case "match": return isWord(c) && (c.img || c.et) && W.filter(d => d !== c && (c.img ? d.img : d.et)).length >= 2;
      case "tf": return isWord(c) && (c.img || c.et) && W.length >= 2;
      case "mean": return isWord(c) && c.et && W.filter(d => d.et && d !== c).length >= 2;
      case "pick": return isWord(c) && c.et && W.filter(d => d !== c).length >= 2;
      case "etes": return isWord(c) && !!c.et;
      case "art": return isWord(c) && ["el", "la", "los", "las"].includes(c.art);
      case "gap": return isWord(c) && /_{2,}/.test(c.gap || "");
      case "dict": return isWord(c);
      case "anagrama": case "serpiente": { const w = String((c && c.es) || "").replace(/[^\p{L}]/gu, ""); return isWord(c) && w.length >= 3 && w.length <= 30; }      // b5
      case "escucha": return isWord(c) && W.filter(d => d !== c).length >= 2;      // b6 (F0): casi siempre en palabras
      case "qpick": return isQ(c) && wrongs(c).length >= 1;
      case "qtf": return isQ(c) && wrongs(c).length >= 1;
      case "qwrite": return isQ(c);
      default: {
        if (TYPES[t] && TYPES[t].g === "t") {
          const it = c._it; return !FUERA.includes(t) && !!it && it.kind === "word" && ["aguda", "llana", "esdrujula"].includes(it.cat);      // leer y repetir: palabras sueltas de dos sílabas o más, como siempre
        }
        return false;
      }
    }
  }

  /* b5: las formas que se hacen con la pieza común: la pregunta concreta (modelo de js/preguntas.js) a partir de la ficha */
  function vqForma(t, c, ctx) {
    const M = QMv(), w = withArt(c), corta = M && M.corta ? M.corta(c._es || c.es) : String(c.es || "").replace(/[\[\]]/g, "").trim();
    if (t === "anagrama") return { tipo: "anagrama", texto: corta, pista: c.et || c.hint || "", media: c.img ? { img: c.img, imgM: true } : undefined };
    if (t === "serpiente") return { tipo: "letras", texto: corta, media: c.img ? { img: c.img, imgM: true } : undefined };
    if (t === "escucha") return { tipo: "elegir_audio", texto: c._es ? (c.art ? c.art + " " : "") + c._es.replace(/[\[\]]/g, "") : w, correcta: [w], auto_incorrectas: true, imgc: c.img ? [c.img] : undefined, media: { aud: "tts" }, _autoImg: 1 };      // b6 (F0): 90 % palabras · 10 % imágenes (VQ.preparar)
    return null;
  }
  /* ===================== Constructores ===================== */
  function build(t, c, ctx) {
    const W = ctx.words;
    const img = c.img || "";
    switch (t) {
      case "ipick": { const ch = choice(withArt(c), distract(W.filter(d => d.img), c, null, 3, withArt)); return { t, im: img, ...ch, lbl: "🖼 " + withArt(c), x: c.hint || "" }; }
      case "iwrite": return { t, im: img, a: c._es || c.es, al: c.art ? [c.art + " " + (c._es || c.es)] : [], lbl: "🖼✍ " + c.es, sp: "" };
      case "match": {
        const useImg = !!c.img, mates = shuffle(W.filter(d => d !== c && (useImg ? d.img : d.et))).filter((d, i, arr) => arr.findIndex(x => keyOf(x.es) === keyOf(d.es)) === i && keyOf(d.es) !== keyOf(c.es) && !gemela(c, d)).filter((d, i, arr) => !arr.slice(0, i).some(x => gemela(x, d))).slice(0, 3);
        const pr = [c, ...mates].map(d => ({ l: useImg ? { im: d.img } : { tx: d.et }, r: withArt(d) }));
        return { t, pr, ro: shuffle(pr.map((p, i) => i)), lbl: "🔗 " + pr.map(p => p.r).join(" · ") };
      }
      case "tf": {
        const useImg = !!c.img, ok = Math.random() < .5;
        let shown = withArt(c);
        if (!ok) { const d = distract(useImg ? W : W, c, null, 1, withArt)[0]; if (d) shown = d; }
        const really = keyOf(shown) === keyOf(withArt(c));
        return useImg ? { t, im: img, w: shown, a: really ? 0 : 1, cr: withArt(c), lbl: "✅ 🖼 " + withArt(c) + (really ? "" : " ≠ " + shown) }
                      : { t, w: shown, w2: c.et, a: really ? 0 : 1, cr: withArt(c), lbl: "✅ " + c.et + " = " + shown };
      }
      case "mean": { const ch = choice(c.et, distract(W.filter(d => d.et), c, "et", 3)); return { t, w: withArt(c), im: img, ...ch, sp: withArt(c), lbl: "❓ " + withArt(c) + " → " + c.et }; }
      case "pick": { const ch = choice(withArt(c), distract(W, c, null, 3, withArt)); return { t, w: c.et, ...ch, lbl: "🔘 " + c.et + " → " + withArt(c) }; }
      case "etes": return { t, w: c.et, a: c._es || c.es, al: (c.art ? [c.art + " " + (c._es || c.es)] : []).concat(...W.filter(d => gemela(c, d)).map(d => [withArt(d), d.es])), im: "", lbl: "🇪🇪→🇪🇸 " + c.et + " → " + c.es };
      case "art": { const o = c.art === "el" || c.art === "la" ? ["el", "la"] : ["los", "las"]; return { t, w: c.es, im: img, o, a: o.indexOf(c.art), lbl: "el/la · " + withArt(c) }; }
      case "gap": { const s = String(c.gap).replace(/_{2,}/, "___"); return { t, w: s, a: c.es, al: [], h: c.et || "", im: img, lbl: "🧩 " + s.replace("___", "[" + c.es + "]") }; }
      case "dict": { const it = c._it; return { t, a: c.es, al: [], sp: c.es, it: it && it.kind === "word" ? it : null, lbl: "✍️ " + c.es }; }
      case "qpick": { const ch = choice(c.a, shuffle(wrongs(c)).slice(0, 3)); return { t, w: c.q, h: c.qet || "", im: img, ...ch, x: c.exp || "", lbl: "🔘 " + c.q + " → " + c.a }; }
      case "qtf": { const ok = Math.random() < .5, shown = ok ? c.a : pick(wrongs(c)); return { t, w: c.q, w2: shown, h: c.qet || "", im: img, a: ok ? 0 : 1, cr: c.a, x: c.exp || "", lbl: "✅ " + c.q + " → " + shown }; }
      case "qwrite": return { t, w: c.q, h: c.qet || "", im: img, a: c.a, al: alts(c), x: c.exp || "", lbl: "✍ " + c.q + " → " + c.a };
      case "tilde": { const it = c._it; const q = { t, it, lbl: "✏️ " + display(it), sp: it.kind === "word" ? it.word : "" }; if (it.kind === "sentence") { q.o = shuffle([it.a, counterpart(it.a)]); } return q; }
      case "tipo": { const it = c._it; return { t, it, w: it.word, o: TIPOS.map(x => TLABEL[x]), a: TIPOS.indexOf(typeOf(it)), sp: it.word, lbl: "🔤 " + it.word }; }
      case "clasif": { const it = c._it; return { t, it, w: it.word, a: typeOf(it), sp: it.word, lbl: "🗂 " + it.word }; }
      case "huecos": {
        const it = c._it, ch = Array.from(it.word), n = ch.length < 4 ? 1 : Math.min(3, 1 + Math.floor(ch.length / 5));
        const g = new Set([tonicIdx(it)]); const letters = ch.map((x, i) => i).filter(i => /\p{L}/u.test(ch[i]) && !g.has(i));
        shuffle(letters).slice(0, n - 1).forEach(i => g.add(i));
        return { t, it, gaps: [...g].sort((a, b) => a - b), a: it.word, sp: it.word, lbl: "🧩 " + it.word };
      }
      case "leer": case "repetir": { const it = c._it; return { t, it, a: it.word, sp: it.word, lbl: (t === "leer" ? "🗣 " : "🎤 ") + it.word }; }
    }
    return null;
  }
  function buildIntrusa(ctx) {               // tildes: tres del mismo tipo y una de otro
    const by = {}; ctx.tItems.filter(c => c._it.kind === "word" && ctx.cats[c._it.cat]).forEach(c => { const ty = typeOf(c._it); if (ty) (by[ty] = by[ty] || []).push(c._it); });
    const mains = Object.keys(by).filter(k => by[k].length >= 3); if (!mains.length) return null;
    const T = pick(mains), others = Object.keys(by).filter(k => k !== T); if (!others.length) return null;
    const odd = pick(by[pick(others)]), set = shuffle([...shuffle(by[T]).slice(0, 3), odd]);
    return { t: "intrusa", o: set.map(x => x.word), a: set.indexOf(odd), ty: set.map(x => typeOf(x)), model: T, lbl: "🕵️ " + odd.word + " (" + set.filter(x => x !== odd).map(x => x.word).join(", ") + ")" };
  }
  function buildOdd(ctx) {                   // general: tres fichas de un banco y una de otro banco
    const byB = {}; ctx.words.forEach(c => (byB[c._b] = byB[c._b] || []).push(c));
    const big = Object.keys(byB).filter(b => byB[b].length >= 3); if (!big.length || Object.keys(byB).length < 2) return null;
    const A = pick(big), Bk = pick(Object.keys(byB).filter(b => b !== A));
    const three = shuffle(byB[A]).filter((d, i, arr) => arr.findIndex(x => keyOf(x.es) === keyOf(d.es)) === i).slice(0, 3); if (three.length < 3) return null;
    const odd = pick(byB[Bk]); if (three.some(d => keyOf(d.es) === keyOf(odd.es))) return null;
    const set = shuffle([...three, odd]);
    return { t: "odd", o: set.map(withArt), a: set.indexOf(odd), bn: [ctx.bankNames[A] || "", ctx.bankNames[Bk] || ""], lbl: "🕵 " + withArt(odd) + " (" + three.map(withArt).join(", ") + ")" };
  }

  /* ===================== Preparar el contexto y crear la lista ===================== */
  /* banks: [{id, name, cards:[…]}] · cats: categorías de tildes activas {aguda, llana, esdrujula, especial} */
  function context(banks, cats) {
    const all = [];
    banks.forEach((b, bi) => (b.cards || []).forEach(c => { const x = { ...c, _b: bi };
      if (x.type !== "q" && /-/.test(x.es || "") && x.syl && String(x.syl).replace(/[\[\]]/g, "") === x.es) x.es = x.es.replace(/-/g, "");   // banco de la ruleta importado con la v0.5–0.8 («ho-tel»)
      if (x.type !== "q" && /\[[^\]]*\]/.test(x.es || "")) { x._es = x.es; x.es = String(x.es).replace(/[\[\]]/g, "").replace(/\s+/g, " ").trim(); }      // b5: «estantería [de libros]» se ve sin corchetes; la respuesta, con su parte opcional
      x._it = tildeItem(x); all.push(x); }));
    const C = cats || { aguda: true, llana: true, esdrujula: true, especial: true };
    return { all, words: all.filter(isWord), qs: all.filter(isQ), tItems: all.filter(c => c._it), cats: C, bankNames: banks.map(b => b.name) };
  }
  function usable(t, ctx) {
    if (FUERA.includes(t)) return false;
    if (t === "odd") { for (let i = 0; i < 8; i++) if (buildOdd(ctx)) return true; return false; }
    return ctx.all.some(c => compat(t, c, ctx));
  }
  const countFor = (t, ctx) => t === "odd" ? (usable(t, ctx) ? Infinity : 0) : ctx.all.filter(c => compat(t, c, ctx)).length;
  /* ===================== Sorteo (Fase 4) =====================
     Unidad = ficha (palabra o pregunta), sea cual sea el tipo: q.ck = clave de la ficha.
     · makeList: lista común (dirigido, partidos, pizarra): rota los tipos y no repite ficha antes de GAP preguntas.
     · picker: sorteo por alumno (contrarreloj, carrera, entrenamiento, afición): b4.1 «bolsa» sin repetir ítem hasta acabar los demás; fallado tras otros 10 (FAIL_GAP). */
  const GAP = 6, FAIL_W = 2.5, FAIL_GAP = 10;
  const cardKey = c => c.type === "q" ? "q:" + plain(c.q) : "w:" + plain(c.es);
  function makeList(ctx, types, n, gap) {
    const ok = types.filter(t => usable(t, ctx)); if (!ok.length) return [];
    const keyed = ok.filter(t => t !== "intrusa" && t !== "odd"), pool = new Set();
    ctx.all.forEach(c => { if (keyed.some(t => compat(t, c, ctx))) pool.add(cardKey(c)); });
    const G = Math.max(0, Math.min(gap ?? GAP, pool.size - 1));
    const used = {}, out = [], recent = []; let cycle = [], guard = 0;
    while (out.length < n && guard++ < n * 25) {
      if (!cycle.length) cycle = shuffle(ok);
      const t = cycle.shift(); let q = null;
      if (t === "intrusa") q = buildIntrusa(ctx); else if (t === "odd") q = buildOdd(ctx);
      else {
        const cands = ctx.all.filter(c => compat(t, c, ctx) && !recent.includes(cardKey(c))); if (!cands.length) continue;
        used[t] = used[t] || new Set(); let free = cands.filter(c => !used[t].has(c)); if (!free.length) { used[t].clear(); free = cands; }
        const c = pick(free); used[t].add(c);
        q = build(t, c, ctx); if (q) { q.ck = cardKey(c); q.bk = c._b; if (+c.tm > 0) q.tm = Math.min(300, Math.round(+c.tm)); }
      }
      if (q) { out.push(q); if (q.ck && G) { recent.push(q.ck); if (recent.length > G) recent.shift(); } }
    }
    return out;
  }
  /* Cromos (Fase 5D): datos de las fichas que salen en la lista: ck → {w: texto del cromo, im: imagen, b: nº de banco} */
  function cromoInfo(ctx, qs) {
    const need = new Set(qs.map(q => q.ck).filter(Boolean)), out = {};
    ctx.all.forEach(c => { const k = cardKey(c); if (!need.has(k) || out[k]) return;
      out[k] = { w: isQ(c) ? String(c.a || "") : withArt(c), b: c._b }; if (c.img) out[k].im = c.img; if (isQ(c) && c.q) out[k].q = String(c.q).slice(0, 80); });
    return out;
  }
  /* picker(qs): next(saltar) → índice de qs · result(i, ok) · replay(i, ok) para reconstruir tras recargar
     b4.1 (§2.49 F2): «bolsa» por partida. Ningún ítem (la misma ficha 🎲 o la misma pregunta del set, aunque cambie de tipo: q.ck) vuelve a salir
     hasta que hayan salido todos los demás. Excepción: un ítem FALLADO puede volver cuando hayan salido otros 10 (failGap); con pocos ítems,
     en la ronda siguiente. Al empezar una ronda no sale ninguno de los últimos (hasta 10). Dentro de la bolsa, al azar con el peso de dificultad (dw). */
  /* b6 (§2.50 G1) · distancias por tamaño del set (S = nº de ítems = palabras distintas):
       acertada: no vuelve hasta acabar la ronda y que hayan salido otros ⌈2/3·S⌉ · fallada: vuelve tras otros ⌈S/4⌉ (mín. 3, máx. 10; nunca más de S−1).
       Una fallada que vuelve y se acierta pasa a contar como acertada. Ítem = q.ik (la palabra; MOTOR.construir) o, si no, q.ck. */
  const gapsOf = S => ({ ok: Math.max(0, Math.min(S - 1, Math.ceil(2 * S / 3))), bad: Math.max(0, Math.min(S - 1, 10, Math.max(3, Math.ceil(S / 4)))) });
  function picker(qs, failGap) {
    const kOf = i => (qs[i] && (qs[i].ik || qs[i].ck)) || "#" + i, byKey = {};
    qs.forEach((q, i) => (byKey[kOf(i)] = byKey[kOf(i)] || []).push(i));
    const S = Object.keys(byKey).length, GP = gapsOf(S);
    const FG = failGap ?? GP.bad, OG = GP.ok, P = { hist: [], used: {}, n: 0, bag: null, fail: {}, S, gaps: { ok: OG, bad: FG } }, base = {};
    qs.forEach((q, i) => { const k = kOf(i); if (q && q.dw && !base[k]) base[k] = q.dw; });      // 10C: dificultad real (q.dw = peso base de la ficha)
    const wOf = k => base[k] || 1, newBag = () => new Set(Object.keys(byKey));
    const lastAt = {}, lastT = {};                                             // ítem → nº de orden de la última vez que salió · forma con la que salió
    const tyOf = i => { const q = qs[i] || {}; return q.t === "vq" ? (q.auto || (q.I && q.I.tipo) || "vq") : q.t; };
    P.next = skip => {
      const left = i => !skip || !skip.has(i);
      const keys = Object.keys(byKey).filter(k => byKey[k].some(left)); if (!keys.length) return null;
      if (!P.bag) P.bag = newBag();
      const due = keys.filter(k => P.fail[k] != null && P.n - P.fail[k] >= FG && !P.bag.has(k));
      let el = keys.filter(k => P.bag.has(k)).concat(due);
      if (!el.length) { P.bag = newBag(); el = keys.slice(); }                // ronda nueva
      const G = Math.min(OG, keys.length - 1), far = k => due.includes(k) || lastAt[k] == null || P.n - lastAt[k] > G;      // G = cuántos tienen que salir entre medias
      const el2 = el.filter(far);
      if (el2.length) el = el2;
      else { const m = Math.min(...el.map(k => lastAt[k] ?? -1)); el = el.filter(k => (lastAt[k] ?? -1) === m); }      // nada lo bastante lejos: el que hace más que salió
      let r = Math.random() * el.reduce((a, k) => a + wOf(k), 0), k = el[el.length - 1];
      for (const x of el) { r -= wOf(x); if (r < 0) { k = x; break; } }
      const idx = byKey[k].filter(left), lu = i => P.used[i] ?? -1;
      let cand = idx; const otra = cand.filter(j => tyOf(j) !== lastT[k]); if (otra.length) cand = otra;      // b6: al repetirse, otra forma (si la hay)
      const m = Math.min(...cand.map(lu)); cand = cand.filter(j => lu(j) === m);                                // la que menos ha salido
      const r0 = Math.min(...cand.map(j => (qs[j] && qs[j].rd) || 0)); cand = cand.filter(j => ((qs[j] && qs[j].rd) || 0) === r0);      // y de la vuelta más temprana (la 1.ª vez, la del profe)
      const i = pick(cand); P.mark(i); return i;
    };
    P.mark = i => { const k = kOf(i); if (!P.bag) P.bag = newBag(); P.bag.delete(k); delete P.fail[k];
      lastAt[k] = P.n; lastT[k] = tyOf(i); P.used[i] = P.n++; P.hist.push(k); if (P.hist.length > 40) P.hist.shift(); };
    P.result = (i, ok) => { const k = kOf(i); if (ok) delete P.fail[k]; else P.fail[k] = P.n; };
    P.replay = (i, ok) => { P.mark(i); P.result(i, ok); };
    P.key = kOf;
    return P;
  }

  /* ===================== Respuestas ===================== */
  const normW = s => nfc(String(s ?? "")).replace(/[‘’]/g, "'").trim().replace(/^[¿¡"'«»(]+|[?!.,;:"'«»)]+$/g, "").replace(/\s+/g, " ").toLowerCase();
  /* given: índice (ch, tf), texto (wr, hu, tl-frase), índice de vocal o null (tl-palabra), tipo (cl), {ok} (vo), {miss} (mt) */
  /* v0.37.1 · respuestas con género: aburrido/a → aburrido, aburrida · el/la estudiante → … · tengo/tenía → cualquiera (QM.variantes, js/preguntas.js) */
  const QMv = () => root.QM || (typeof require !== "undefined" ? (() => { try { return require("./preguntas.js"); } catch (e) { return null; } })() : null);
  /* b5 (H10): [parte opcional] y artículo opcional (no en el dictado, el hueco ni el grupo Tildes: ahí se escribe lo que es) */
  /* v0.46-b5 (Alejandro, 29/12): con pista vale la palabra entera o solo las letras que faltan, como si la pista hubiera escrito las suyas.
     pre = las letras que ha dado; v = lo escrito; ok(x) = si x está bien; n = letras de la palabra → la respuesta entera */
  const pelado = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function conPista(pre, v, ok, n) {
    v = String(v ?? "").trim(); const P = Array.from(pre || ""); if (!P.length || !v || ok(v)) return v;
    const V = Array.from(v), lleva = pelado(V.slice(0, P.length).join("")) === pelado(pre), sin = V.slice(P.length).join("").trim();
    if (ok(pre + v)) return pre + v; if (ok(pre + " " + v)) return pre + " " + v; if (lleva && sin && ok(sin)) return sin;
    return !lleva && n && V.length <= n - P.length ? pre + v : v;
  }
  /* lo que queda en la casilla al pedir una letra más: las de la pista, en su sitio, y detrás lo que ya hubiera */
  function escribePista(pre, v, a) {
    v = String(v ?? "").trimStart(); const art = /^(el|la|los|las|un|una|unos|unas)\s+/i; if (art.test(v) && !art.test(String(a ?? ""))) v = v.replace(art, "");
    const n = Array.from(pre).length, V = Array.from(v); return V.length <= n ? pre : pre + V.slice(n).join("");
  }
  const noArtQ = q => q.t === "dict" || q.t === "gap" || (TYPES[q.t] && TYPES[q.t].g === "t");
  const valids = (q, art) => { const M = QMv(), L = [q.a, ...(q.al || [])].filter(x => x != null && x !== ""); return M && M.variantes ? [].concat(...L.map(x => M.variantes(x, { art: art === false ? false : !noArtQ(q) }))) : L; };
  /* 14D: q.cm = "c" → «Contiene» (vale si la respuesta contiene una válida como palabras enteras) */
  const sameW = (q, g, x) => q.cm === "c" ? !!x && (" " + g + " ").includes(" " + x + " ") : g === x;
  /* 14D · Relacionar: {miss, p: [[izq, der], …]} = parejas probadas → la clave cuenta los fallos (sin p: lo que dice el móvil) */
  const mtMiss = (q, given) => { if (!given) return { miss: 0, done: false }; if (!Array.isArray(given.p)) return { miss: +given.miss || 0, done: given.miss != null };
    const okL = new Set(); let miss = 0; given.p.forEach(x => { if (Array.isArray(x) && +x[0] === +x[1]) okL.add(+x[0]); else miss++; });
    return { miss, done: (q.pr || []).every((_, i) => okL.has(i)) }; };
  /* v0.39-b5 (fase14-b6.md §3.7): o.tc = «Las tildes cuentan» (de la partida). Sin o.tc, una tilde que falta = acierto (con aviso: accentSlip).
     El grupo á Tildes (g = "t") siempre las exige: es lo que se practica. */
  const strictW = (q, given) => { const g = normW(given); return !!g && valids(q).some(x => sameW(q, g, normW(x))); };
  const sinTil = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u0302\u0304-\u036f]/g, "").normalize("NFC");     // como VQ: la ñ (y la õ) no son tildes
  const plainW = (q, given) => { const g = normW(given); return !!g && valids(q).some(x => sameW(q, sinTil(g), sinTil(normW(x)))); };
  function check(q, given, o) {
    const k = TYPES[q.t] ? TYPES[q.t].k : "";
    if (k === "ch" || k === "tf") return given === q.a;
    if (k === "wr" || k === "hu") { if (strictW(q, given)) return true; return !(o && o.tc) && TYPES[q.t].g !== "t" && plainW(q, given); }
    if (k === "tl") return nfc(givenText(q, given)) === nfc(rightText(q));
    if (k === "cl") return given === q.a;
    if (k === "vo") return !!(given && given.ok);
    if (k === "mt") { const m = mtMiss(q, given); return m.done && m.miss === 0; }
    return false;
  }
  /* «solo le falta la tilde»: para avisar al alumno (sigue siendo fallo) */
  /* b5: artículo equivocado («el lámpara» por «la lámpara»): sigue siendo fallo; el aviso lo dice */
  function artSlip(q, given) {
    const M = QMv(), k = TYPES[q.t] ? TYPES[q.t].k : ""; if (!M || !M.articuloDe || (k !== "wr" && k !== "hu") || noArtQ(q)) return false;
    const g = normW(given), ga = M.articuloDe(g); if (!ga || strictW(q, given) || plainW(q, given)) return false;
    const rest = sinTil(M.sinArticulo(g));
    return valids(q, false).some(v => { const x = normW(v), va = M.articuloDe(x); return va && va !== ga && sinTil(M.sinArticulo(x)) === rest; });
  }
  function accentSlip(q, given) {            // b5: «solo es la tilde» (sea fallo o acierto, según la regla de la partida)
    const k = TYPES[q.t] ? TYPES[q.t].k : ""; if (k !== "wr" && k !== "hu") return false;
    return !strictW(q, given) && plainW(q, given);
  }
  function rightText(q) {
    const k = TYPES[q.t] ? TYPES[q.t].k : "";
    if (k === "ch") return q.o[q.a];
    if (k === "tf") return q.a === 0 ? "V" : "F";
    if (k === "tl") return q.it.kind === "word" ? q.it.word : q.it.a;
    if (k === "cl") return TLABEL[q.a];
    if (k === "mt") return q.pr.map(p => p.r).join(" · ");
    return String(q.a ?? "").replace(/[\[\]]/g, "").replace(/\s+/g, " ").trim();          // b5: sin corchetes
  }
  function givenText(q, given) {
    const k = TYPES[q.t] ? TYPES[q.t].k : "";
    if (k === "tl" && q.it.kind === "word") { const p = Array.from(stripAcute(q.it.word)); if (given !== null && given !== undefined && p[given]) p[given] = ACUTE[p[given]] || p[given]; return nfc(p.join("")); }
    if (given === null || given === undefined || given === "") return "—";
    if (k === "ch") return q.o[given] ?? "—";
    if (k === "tf") return given === 0 ? "V" : "F";
    if (k === "cl") return TLABEL[given] || "—";
    if (k === "vo") return given.heard || (given.skip ? "(—)" : "—");
    if (k === "mt") { const m = mtMiss(q, given); return m.miss === 0 ? "✔" : "✘ ×" + m.miss; }
    return String(given);
  }
  /* puntos de un acierto: los de verdadero/falso valen la mitad (el fallo resta esa mitad: al azar sale a cero de media) */
  const tfFactor = q => isTF(q.t) ? .5 : 1;

  /* Explicación de tildes (contenido de clase: se deja en español) */
  function tildeRule(it) {
    if (it.kind === "sentence") return { sent: true, n: it.n || (it.a + " ≠ " + counterpart(it.a)) };
    const n = it.syl.length, fe = n - it.ton, has = ACC.test(it.word), e = /[aeiouns]$/i.test(stripAcute(it.word));
    let type, r;
    if (n === 1) { type = "Monosílabo"; r = "Los monosílabos no llevan tilde (salvo la tilde diacrítica)."; }
    else if (fe === 1) { type = "Aguda"; r = e ? "Aguda acabada en vocal, -n o -s → lleva tilde." : "Aguda que no acaba en vocal, -n ni -s → no lleva tilde."; }
    else if (fe === 2) { type = "Llana"; r = e ? "Llana acabada en vocal, -n o -s → no lleva tilde." : "Llana que no acaba en vocal, -n ni -s → lleva tilde."; }
    else { type = fe === 3 ? "Esdrújula" : "Sobresdrújula"; r = "Las esdrújulas llevan tilde siempre."; }
    const says = n === 1 ? false : fe === 1 ? e : fe === 2 ? !e : true;
    if (has && !says) r = "¡Excepción! La tilde separa dos vocales (hiato).";
    return { sent: false, type, n, ton: it.ton, has, r };
  }

  const QG = { gapsOf, TYPES, ORDER, TLABEL, TIPOS, isTF, tfFactor, context, usable, countFor, makeList, picker, conPista, escribePista, cardKey, cromoInfo, GAP, FAIL_W, check, accentSlip, artSlip, vqForma, rightText, givenText, build, compat, mtMiss,
    tildeItem, tildeRule, typeOf, tonicIdx, counterpart, stripAcute, display, catOf, sylParts, shuffle, pick, plain, normW, nfc, ACUTE, VOW, ACC, buildIntrusa, buildOdd };
  root.QG = QG;
  if (typeof module !== "undefined" && module.exports) module.exports = QG;
})(typeof window !== "undefined" ? window : globalThis);
