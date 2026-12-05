/* VD Manager · Historia (Fase 12) · núcleo sin interfaz: tipos de pregunta, niveles, mundos, generación desde la Biblioteca y JSON.
   Lo usan js/story.js (editor del profesor, 12A) y, más adelante, el motor de lección (12B) y la pantalla del alumno (12C).
   Datos (teachers/{uid}/…):
     story/s/{stId}        historia {name, curso, groups:{gid:true}, cfg, order:[wId], createdAt, updatedAt}
     story/w/{stId}/{wId}  mundo {name, ico, col, order34:"rand"|"read"|"listen", lives?, subs:{voc|gram|read|listen:{nodes:[nodo]}}, final:{tests:[n×4], boss}, createdAt, updatedAt}
   Nodo: {id, k:"lesson"|"read"|"listen"|"video"|"game"|"cards"|"chest", name, items:[pregunta], text?, lang?, yt?, a?, b?, vid?, tpl?, set?}
   Pregunta: {t:tipo, lv?:1–4 (si falta, nivel automático por tipo y ayuda), …campos del tipo} */
window.VDStoryCore = (function () {
  "use strict";
  const vals = o => Array.isArray(o) ? o.filter(x => x != null) : o && typeof o === "object" ? Object.values(o) : [];
  const str = v => String(v == null ? "" : v).trim();
  const list = v => (Array.isArray(v) ? v : typeof v === "string" ? v.split("|") : vals(v)).map(str).filter(Boolean);
  const words = s => str(s).split(/\s+/).filter(Boolean).length;
  const ART = /^(el|la|los|las|un|una|unos|unas|lo)\s+/i, core = s => words(str(s).replace(ART, ""));      // «la casa» es una palabra (sin contar el artículo)
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const hasGap = s => /\[[^\]]+\]/.test(str(s));
  const gapsOf = s => (str(s).match(/\[([^\]]+)\]/g) || []).map(x => x.slice(1, -1).trim());
  const TILDE = /[áéíóúÁÉÍÓÚ]/;

  /* ---------- submundos y nodos ---------- */
  const SUBS = ["voc", "gram", "read", "listen"];                    // el 5.º (Pruebas finales) no tiene nodos propios
  const SUBICO = { voc: "📚", gram: "🧩", read: "📖", listen: "🎧", final: "🏁" };
  const KINDS = {
    lesson: { ico: "✏️", items: true }, read: { ico: "📖", items: true, text: true }, listen: { ico: "🎧", items: true, audio: true },
    video: { ico: "🎬" }, game: { ico: "🎮" }, cards: { ico: "🃏" }, chest: { ico: "🎁" }
  };
  /* juegos que valen como «pausa de juego» (plantillas de Ejercicios que se juegan con palabra + traducción) */
  const GAMES = ["globos", "fruta", "topos", "avion", "laberinto", "cuestionario", "concurso", "une", "parejas", "anagrama", "ahorcado", "sopa", "crucigrama", "escribe", "vf", "reordenar", "flash", "giratorias"];
  const BOSS = ["test", "flota", "tenis"];

  /* ---------- colores (para «Colorea») ---------- */
  const COLORS = { rojo: "#e63946", azul: "#1d6fe0", verde: "#2a9d3f", amarillo: "#ffd60a", negro: "#111111", blanco: "#ffffff", naranja: "#f77f00",
    rosa: "#ff70a6", morado: "#7b2cbf", violeta: "#7b2cbf", gris: "#8d99ae", marrón: "#7f4f24", celeste: "#7cc6fe", dorado: "#d4a017", plateado: "#c0c0c0" };
  const colorKey = w => { let s = str(w).toLowerCase().replace(/^(el|la|los|las|un|una)\s+/, "");
    if (COLORS[s]) return s; const m = { roja: "rojo", rojos: "rojo", rojas: "rojo", amarilla: "amarillo", amarillos: "amarillo", amarillas: "amarillo", negra: "negro", negros: "negro", negras: "negro",
      blanca: "blanco", blancos: "blanco", blancas: "blanco", morada: "morado", morados: "morado", moradas: "morado", azules: "azul", verdes: "verde", grises: "gris", rosas: "rosa", naranjas: "naranja", marrones: "marrón", marron: "marrón" };
    return m[s] || ""; };
  /* dibujos para «Colorea» en N2 (la biblioteca de dibujos por zonas llega con el motor, 12B) */
  const DRAW = ["manzana", "casa", "coche", "camiseta", "sol", "árbol", "flor", "pez", "pelota", "gato", "perro", "barco"];

  /* ---------- tipos de pregunta: campos, nivel automático y validación ----------
     Campos: text = línea · sent = frase (con [huecos] si gap) · list = alternativas separadas por | · img · bool · help · obj · pairs · groups · pins */
  const QT = {
    imgword:  { ico: "🖼", f: [["a", "text"], ["img", "img"]], lv: () => 1, need: q => !q.a ? "a" : !q.img ? "img" : "" },
    pairs:    { ico: "🔗", f: [["p", "pairs"]], lv: () => 1, need: q => vals(q.p).filter(x => x.l && x.r).length < 3 ? "p" : "" },
    trans:    { ico: "🌍", f: [["a", "text"], ["b", "text"]], lv: q => core(q.a) > 1 ? 2 : 1, need: q => !q.a ? "a" : !q.b ? "b" : "" },
    color:    { ico: "🎨", f: [["a", "text"], ["obj", "obj"]], lv: q => q.obj ? 2 : 1, need: q => !colorKey(q.a) ? "color" : "" },
    gap:      { ico: "🧩", f: [["s", "sent"], ["w", "list"]], lv: () => 2, need: q => !hasGap(q.s) ? "s" : !list(q.w).length ? "w" : "" },
    tilde:    { ico: "´", f: [["a", "text"], ["write", "bool"]], lv: q => q.write ? 4 : 2, need: q => !TILDE.test(str(q.a)) ? "tilde" : "" },
    writeimg: { ico: "⌨️", f: [["a", "text"], ["img", "img"], ["help", "help"]], lv: q => q.help === "none" ? 4 : q.help === "first" ? 3 : 2, need: q => !q.a ? "a" : !q.img ? "img" : "" },
    expr:     { ico: "💬", f: [["s", "text"], ["a", "text"], ["w", "list"]], lv: () => 3, need: q => !q.s ? "s" : !q.a ? "a" : !list(q.w).length ? "w" : "" },
    audiogap: { ico: "🔉", f: [["s", "sent"]], lv: () => 3, need: q => !hasGap(q.s) ? "s" : "" },
    dictado:  { ico: "🎧", f: [["a", "text"]], lv: q => core(q.a) > 1 ? 4 : 3, need: q => !q.a ? "a" : "" },
    build:    { ico: "🧱", f: [["a", "text"], ["extra", "list"]], lv: q => list(q.extra).length ? 3 : 2, need: q => words(q.a) < 2 ? "a" : "" },
    classify: { ico: "🗂", f: [["g", "list"], ["it", "groups"]], lv: () => 2, need: q => list(q.g).length < 2 ? "g" : vals(q.it).filter(x => x.t).length < 2 ? "it" : "" },
    label:    { ico: "📍", f: [["img", "img"], ["pins", "pins"]], lv: () => 2, need: q => !q.img ? "img" : vals(q.pins).filter(p => p.t).length < 2 ? "pins" : "" },
    tf:       { ico: "✅", f: [["s", "text"], ["a", "bool"]], lv: () => 1, need: q => !q.s ? "s" : "" },
    pick:     { ico: "❓", f: [["q", "text"], ["a", "text"], ["w", "list"]], lv: () => 2, need: q => !q.q ? "q" : !q.a ? "a" : !list(q.w).length ? "w" : "" }
  };
  const QORDER = ["imgword", "pairs", "trans", "color", "tf", "gap", "tilde", "writeimg", "build", "classify", "label", "pick", "expr", "audiogap", "dictado"];
  const lvAuto = q => (QT[q.t] ? QT[q.t].lv(q) : 1);
  const lvOf = q => (q.lv >= 1 && q.lv <= 4 ? +q.lv : lvAuto(q));
  const need = q => (QT[q.t] ? QT[q.t].need(q) : "type");

  /* pregunta limpia (solo los campos de su tipo) */
  function normQ(q) {
    if (!q || !QT[q.t]) return null;
    const o = { t: q.t };
    QT[q.t].f.forEach(([f, kind]) => {
      const v = q[f];
      if (kind === "text" || kind === "sent" || kind === "img" || kind === "obj") { const s = str(v); if (s) o[f] = s; }
      else if (kind === "list") { const l = list(v); if (l.length) o[f] = l; }
      else if (kind === "bool") { if (v === true || v === "true" || v === 1 || v === "1" || v === "sí" || v === "si") o[f] = true; else if (q.t === "tf") o[f] = false; }
      else if (kind === "help") { o[f] = ["letters", "first", "none"].includes(v) ? v : "letters"; }
      else if (kind === "pairs") { const p = vals(v).map(x => Array.isArray(x) ? { l: str(x[0]), r: str(x[1]) } : { l: str(x && x.l), r: str(x && x.r) }).filter(x => x.l || x.r); if (p.length) o[f] = p; }
      else if (kind === "groups") { const it = vals(v).map(x => Array.isArray(x) ? { t: str(x[0]), g: +x[1] || 0 } : { t: str(x && x.t), g: +(x && x.g) || 0 }).filter(x => x.t); if (it.length) o[f] = it; }
      else if (kind === "pins") { const p = vals(v).map(x => ({ x: Math.max(0, Math.min(100, +x.x || 0)), y: Math.max(0, Math.min(100, +x.y || 0)), t: str(x.t) })); if (p.length) o[f] = p; }
    });
    if (q.lv >= 1 && q.lv <= 4) o.lv = +q.lv;
    return o;
  }
  function normNode(n) {
    if (!n || !KINDS[n.k]) return null;
    const o = { id: str(n.id) || rid(), k: n.k, name: str(n.name).slice(0, 80) };
    if (KINDS[n.k].items) o.items = vals(n.items).map(normQ).filter(Boolean);
    if (n.k === "read") o.text = str(n.text).slice(0, 6000);
    if (n.k === "listen") { o.text = str(n.text).slice(0, 3000); o.lang = str(n.lang) || "es"; if (str(n.yt)) { o.yt = str(n.yt); o.a = Math.max(0, +n.a || 0); o.b = Math.max(0, +n.b || 0); } }
    if (n.k === "video") { if (str(n.vid)) o.vid = str(n.vid); if (str(n.yt)) o.yt = str(n.yt); }
    if (n.k === "game") { o.tpl = GAMES.includes(n.tpl) ? n.tpl : "globos"; const its = vals(n.items).map(x => ({ a: str(x.a), b: str(x.b), img: str(x.img) })).filter(x => x.a); if (its.length) o.items = its.map(x => x.img ? x : { a: x.a, b: x.b }); }
    if (n.k === "cards" && str(n.set)) o.set = str(n.set);
    if (n.k === "cards" && n.cards) { const cs = vals(n.cards).map(c => ({ a: str(c.a), b: str(c.b), img: str(c.img) })).filter(c => c.a).map(c => c.img ? c : { a: c.a, b: c.b }); if (cs.length) o.cards = cs; }      // copia publicada
    return o;
  }
  const FINAL0 = () => ({ tests: [8, 10, 10, 12], boss: { mode: "test", n: 15, pass: 70, lvl: "mid" } });
  function normWorld(w) {
    w = w || {};
    const o = { name: str(w.name).slice(0, 80) || "Mundo", ico: str(w.ico) || "🏝", col: /^#[0-9a-f]{6}$/i.test(w.col || "") ? w.col : "#4d96ff",
      order34: ["rand", "read", "listen"].includes(w.order34) ? w.order34 : "rand", subs: {}, final: FINAL0() };
    SUBS.forEach(s => { o.subs[s] = { nodes: vals(w.subs && w.subs[s] && (w.subs[s].nodes || w.subs[s])).map(normNode).filter(Boolean) }; });
    const f = w.final || {}, t = vals(f.tests);
    o.final.tests = [0, 1, 2, 3].map(i => Math.max(3, Math.min(30, +t[i] || FINAL0().tests[i])));
    const b = f.boss || {}; o.final.boss = { mode: BOSS.includes(b.mode) ? b.mode : "test", n: Math.max(5, Math.min(40, +b.n || 15)), pass: Math.max(30, Math.min(100, +b.pass || 70)), lvl: ["easy", "mid", "hard"].includes(b.lvl) ? b.lvl : "mid" };
    if (w.lives && w.lives.mode) o.lives = normLives(w.lives);
    ["createdAt", "updatedAt", "order"].forEach(k => { if (w[k] != null) o[k] = w[k]; });
    return o;
  }
  const normLives = l => ({ mode: ["none", "lesson", "global"].includes(l && l.mode) ? l.mode : "lesson", n: Math.max(1, Math.min(10, +(l && l.n) || 3)), refill: Math.max(1, Math.min(1440, +(l && l.refill) || 30)) });
  const CFG0 = () => ({ stars: [60, 80, 95], lives: { mode: "lesson", n: 3, refill: 30 }, streak: { mode: "week", n: 3, skipWe: true }, tildeFrom: 3, rank: false, langB: "et", rew: true, shop: { lives: false, price: 30 } });
  function normCfg(c) {
    c = c || {}; const d = CFG0(), s = vals(c.stars).map(Number);
    const st = s.length === 3 && s.every(x => x >= 1 && x <= 100) && s[0] <= s[1] && s[1] <= s[2] ? s : d.stars;
    const k = c.streak || {};
    return { stars: st, lives: normLives(c.lives || d.lives), streak: { mode: ["none", "day", "week"].includes(k.mode) ? k.mode : d.streak.mode, n: Math.max(1, Math.min(30, +k.n || 3)), skipWe: k.skipWe !== false },
      tildeFrom: [1, 2, 3, 4, 5].includes(+c.tildeFrom) ? +c.tildeFrom : 3, rank: !!c.rank, langB: ["et", "en", "ru"].includes(c.langB) ? c.langB : "et",
      rew: c.rew !== false,                                                  // 12.1: monedas, cofres y tienda (se pueden apagar)
      shop: { lives: !!(c.shop && c.shop.lives), price: Math.max(1, Math.min(500, +(c.shop && c.shop.price) || 30)) } };
  }
  /* orden de los submundos 3 y 4: fijo o sorteado (siempre el mismo para el mismo mundo) */
  function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function subOrder(w, wid) {
    const o = w && w.order34 === "listen" ? ["listen", "read"] : w && w.order34 === "read" ? ["read", "listen"] : hash(wid || (w && w.name) || "") % 2 ? ["listen", "read"] : ["read", "listen"];
    return ["voc", "gram", ...o, "final"];
  }

  /* ---------- banco del mundo por nivel (para las Pruebas finales) ---------- */
  function bank(w) {
    const out = { 1: [], 2: [], 3: [], 4: [] };
    SUBS.forEach(s => vals(w.subs && w.subs[s] && w.subs[s].nodes).forEach(n => vals(n.items).forEach(q => { if (QT[q.t] && !need(q)) out[lvOf(q)].push({ sub: s, node: n.id, q }); })));
    return out;
  }
  const levels = items => { const c = [0, 0, 0, 0]; vals(items).forEach(q => { if (QT[q.t]) c[lvOf(q) - 1]++; }); return c; };

  /* ---------- generar el submundo de Vocabulario desde palabras de la Biblioteca ----------
     words: [{es, art?, et?, en?, ru?, img?}] (lo que devuelve VL.wordCards). Devuelve los nodos (lecciones, cofres, pausa de juego y repaso). */
  function genVocab(ws, o = {}) {
    const lb = o.langB || "et", per = Math.max(3, Math.min(10, o.per || 6)), names = o.names || {};
    const W = vals(ws).map(w => ({ a: str((w.art ? w.art + " " : "") + w.es), es: str(w.es), b: str(w[lb] || w.et || w.en || w.ru), img: str(w.img) })).filter(w => w.es);
    const nodes = [], L = (name, items) => nodes.push({ id: rid(), k: "lesson", name, items: items.filter(Boolean) });
    const chunks = []; for (let i = 0; i < W.length; i += per) chunks.push(W.slice(i, i + per));
    if (chunks.length > 1 && chunks[chunks.length - 1].length < 3) { const last = chunks.pop(); chunks[chunks.length - 1].push(...last); }
    chunks.forEach((ch, i) => {
      const n = i + 1, withB = ch.filter(w => w.b), cols = ch.filter(w => colorKey(w.es));
      L(`${names.words || "Palabras"} ${n}`, [
        ...ch.map(w => colorKey(w.es) ? { t: "color", a: w.es } : w.img ? { t: "imgword", a: w.a, img: w.img } : w.b ? { t: "trans", a: w.a, b: w.b } : null),
        ...withB.map(w => ({ t: "trans", a: w.a, b: w.b })),
        withB.length >= 3 ? { t: "pairs", p: withB.slice(0, 5).map(w => ({ l: w.a, r: w.b })) } : null,
        ...ch.filter(w => w.img).map(w => ({ t: "writeimg", a: w.es, img: w.img, help: "letters" }))]);
      L(`${names.words || "Palabras"} ${n} · ${names.write || "escribe"}`, [
        ...ch.map(w => w.img ? { t: "writeimg", a: w.es, img: w.img, help: "first" } : { t: "dictado", a: w.es }),
        ...ch.filter(w => TILDE.test(w.es)).map(w => ({ t: "tilde", a: w.es })),
        ...cols.map(w => ({ t: "color", a: w.es, obj: DRAW[(i * 3 + cols.indexOf(w)) % DRAW.length] })),
        ...withB.slice(0, 3).map(w => ({ t: "trans", a: w.a, b: w.b }))]);
      if (n % 2 === 0 && n < chunks.length) nodes.push({ id: rid(), k: "chest", name: names.chest || "Cofre" });
    });
    if (W.length >= 3) nodes.push({ id: rid(), k: "game", name: (names.game || "Pausa de juego") + " · Explotaglobos", tpl: "globos", items: W.filter(w => w.b).map(w => w.img ? { a: w.a, b: w.b, img: w.img } : { a: w.a, b: w.b }) });
    if (W.length) L(names.review || "Repaso del vocabulario", [
      ...W.map(w => w.img ? { t: "writeimg", a: w.es, img: w.img, help: "none" } : { t: "dictado", a: w.es }),
      ...W.filter(w => TILDE.test(w.es)).map(w => ({ t: "tilde", a: w.es, write: true }))]);
    if (nodes.length) nodes.push({ id: rid(), k: "chest", name: names.chest || "Cofre" });
    return nodes.map(normNode).filter(Boolean);
  }
  /* palabras de un submundo (para las pausas de juego sin lista propia) */
  function subWords(w, sub) {
    const out = [], seen = new Set(), add = (a, b, img) => { a = str(a); if (!a || seen.has(a.toLowerCase())) return; seen.add(a.toLowerCase()); out.push(img ? { a, b: str(b), img } : { a, b: str(b) }); };
    vals(w.subs && w.subs[sub] && w.subs[sub].nodes).forEach(n => vals(n.items).forEach(q => {
      if (q.t === "trans") add(q.a, q.b); else if (q.t === "imgword" || q.t === "writeimg") add(q.a, "", q.img); else if (q.t === "pairs") vals(q.p).forEach(p => add(p.l, p.r));
    }));
    return out;
  }

  /* ---------- JSON (importar/exportar) ----------
     Mundo:    {"type":"vd-world","name","ico","color","order34","subs":{"voc":[nodo],"gram":[…],"read":[…],"listen":[…]},"final":{"tests":[8,10,10,12],"boss":{"mode","n","pass"}}}
     Historia: {"type":"vd-story","name","curso","worlds":[mundo…]}
     Las imágenes van por NOMBRE ("img":"perro"); al importar se buscan en la biblioteca de imágenes. Vídeos y escuchas: "yt":"enlace de YouTube". */
  const SUBALIAS = { voc: "voc", vocabulario: "voc", gram: "gram", gramatica: "gram", "gramática": "gram", read: "read", escrita: "read", lectura: "read", listen: "listen", auditiva: "listen", escucha: "listen" };
  function parse(txt) {
    let s = String(txt || "").trim(); const m = s.match(/```(?:json)?\s*([\s\S]*?)```/); if (m) s = m[1].trim();
    const a = s.indexOf("{"), b = s.lastIndexOf("}"); if (a > 0 || (b >= 0 && b < s.length - 1)) s = s.slice(Math.max(0, a), b + 1);
    return JSON.parse(s);
  }
  /* devuelve {story:{name,curso}|null, worlds:[mundo normalizado], miss:[nombres de imagen sin encontrar], videos:[{node, yt}], dropped:n} */
  function fromJSON(o, findImg) {
    if (typeof o === "string") o = parse(o);
    if (!o || typeof o !== "object") throw new Error("json");
    const miss = new Set(), videos = []; let dropped = 0;
    const isStory = o.type === "vd-story" || Array.isArray(o.worlds) || Array.isArray(o.mundos);
    const raws = isStory ? vals(o.worlds || o.mundos) : Array.isArray(o) ? o : [o];
    const img = v => { const s = str(v); if (!s) return ""; const id = findImg ? findImg(s) : s; if (!id) miss.add(s); return id || ""; };
    const worlds = raws.map(r => {
      const subs = {}; const src = r.subs || r.submundos || r;
      Object.keys(src || {}).forEach(k => { const s = SUBALIAS[String(k).toLowerCase()]; if (s) subs[s] = vals(src[k].nodes || src[k]); });
      SUBS.forEach(s => { subs[s] = vals(subs[s]).map(n => {
        if (!n || !KINDS[n.k]) { dropped++; return null; }
        const c = Object.assign({}, n, { id: rid() });
        if (KINDS[n.k].items || n.k === "game") c.items = vals(n.items).map(q => { if (!q || (n.k !== "game" && !QT[q.t])) { dropped++; return null; }
          const x = Object.assign({}, q); if (x.img) x.img = img(x.img); return x; }).filter(Boolean);
        return c; }).filter(Boolean); });
      const w = normWorld({ name: r.name || r.nombre, ico: r.ico || r.icono, col: r.col || r.color, order34: r.order34, final: r.final, subs: Object.fromEntries(SUBS.map(s => [s, { nodes: subs[s] }])) });
      SUBS.forEach(s => w.subs[s].nodes.forEach(n => { if (n.k === "video" && n.yt && !n.vid) videos.push({ node: n, yt: n.yt }); }));
      return w;
    });
    return { story: isStory ? { name: str(o.name || o.nombre), curso: str(o.curso || o.grade) } : null, worlds, miss: [...miss], videos, dropped };
  }
  function toJSON(w, imgName) {
    const nm = id => (imgName && imgName(id)) || id;
    const x = normWorld(w), out = { type: "vd-world", name: x.name, ico: x.ico, color: x.col, order34: x.order34, subs: {}, final: x.final };
    SUBS.forEach(s => { out.subs[s] = x.subs[s].nodes.map(n => { const c = Object.assign({}, n); delete c.id; if (n.k === "video") delete c.vid;
      if (c.items) c.items = c.items.map(q => { const y = Object.assign({}, q); if (y.img) y.img = nm(y.img); return y; }); return c; }); });
    return out;
  }
  const storyJSON = (s, worlds, imgName) => ({ type: "vd-story", name: s.name, curso: s.curso || "", worlds: worlds.map(w => toJSON(w, imgName)) });

  /* plantilla del currículo de TK: los 6 temas oficiales de cada curso */
  const TEMAS = [["Yo y los demás", "🧑‍🤝‍🧑", "#f4a261"], ["Mi casa y mi entorno", "🏠", "#2ec4b6"], ["Mi tierra: Estonia", "🇪🇪", "#4d96ff"],
    ["Los países y su cultura", "🌎", "#e76f51"], ["Vida cotidiana, estudios y trabajo", "🏫", "#9b5de5"], ["Tiempo libre y medios", "🎮", "#ffd166"]];

  /* Pruebas finales: P1–P4 (hasta el nivel k; el nivel k pesa más) y jefe (N3–N4, si faltan se completa con N2 y N1). Mezcla submundos y ordena por nivel. */
  function pickMix(list, n) {           // reparte entre submundos por turnos
    const by = {}; shuffle(list).forEach(x => (by[x.sub] = by[x.sub] || []).push(x)); const keys = shuffle(Object.keys(by)), out = [];
    while (out.length < n && keys.some(k => by[k].length)) keys.forEach(k => { if (out.length < n && by[k].length) out.push(by[k].shift()); });
    return out;
  }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function testItems(w, k, n) {
    const bk = bank(w), main = pickMix(bk[k] || [], Math.ceil(n * (k === 1 ? 1 : 0.4)));
    let rest = []; for (let l = k - 1; l >= 1; l--) rest = rest.concat(bk[l]); rest = pickMix(rest, n - main.length);
    let all = main.concat(rest); if (all.length < n) all = all.concat(pickMix((bk[k] || []).filter(x => !all.includes(x)), n - all.length));
    return all.map(x => JSON.parse(JSON.stringify(x.q))).sort((a, b) => lvOf(a) - lvOf(b));
  }
  function bossItems(w, n) {
    const bk = bank(w); let all = pickMix(bk[4].concat(bk[3]), n);
    if (all.length < n) all = all.concat(pickMix(bk[2], n - all.length)); if (all.length < n) all = all.concat(pickMix(bk[1], n - all.length));
    return all.map(x => JSON.parse(JSON.stringify(x.q))).sort((a, b) => lvOf(a) - lvOf(b));
  }
  const starsOf = (pct, st) => (pct >= st[2] ? 3 : pct >= st[1] ? 2 : pct >= st[0] ? 1 : 0);
  const allItems = w => SUBS.flatMap(s => vals(w.subs && w.subs[s] && w.subs[s].nodes).flatMap(n => vals(n.items)));

  return { testItems, bossItems, starsOf, allItems, SUBS, SUBICO, KINDS, GAMES, BOSS, QT, QORDER, COLORS, DRAW, TEMAS, colorKey, lvOf, lvAuto, need, normQ, normNode, normWorld, normCfg, CFG0, FINAL0, normLives,
    subOrder, bank, levels, genVocab, subWords, parse, fromJSON, toJSON, storyJSON, gapsOf, hasGap, vals, list, rid };
})();
