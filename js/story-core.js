/* VD Manager · Historia · núcleo sin interfaz: tipos de pregunta, niveles, mundos por ETAPAS (18A), conversión del formato de la Fase 12, progreso, deberes, generación y JSON.
   Lo usan js/story.js (editor), js/story-lesson.js (motor), js/story-student.js (alumno), js/story-stats.js (estadísticas) y js/offline.js.
   NOMBRES: en el código y en los documentos, Historia → mundo → etapa → paso; en la pantalla, Mundo → Etapa → Subetapa → Base (fase17-historia.md §19.1).
   Datos (teachers/{uid}/…):
     story/s/{stId}         historia {name, curso, groups:{gid:true}, cfg, order:[wId], createdAt, updatedAt, fmt:2, mig: fecha de la conversión}
     story/w2/{stId}/{wId}  mundo {fmt:2, name, ico, col, lives?, lib? (etapas libres), et:[etapa], createdAt, updatedAt}
     story/w/{stId}/{wId}   formato de la Fase 12 (subs + final). No se toca: la web anterior lo sigue abriendo.
   Etapa: {id, name?, ico, fin? (con lib: se abre al terminar las demás), nodes:[paso]}   Lo convertido conserva los id voc · gram · read · listen · final; sin name = nombre traducido de siempre.
   Paso: {id, k, name, …} con k = lesson | read | listen | video | game | cards | chest | test {lv 1–4, n, de} | boss {mode, n, pass, lvl, de} | teo {text, text_et…, tr, img, min, bl, items, nq, pass, tq, prot, sal, con}
     ob:0 = no hay que superarlo para seguir · fuera:true = fuera del camino (tras = id del paso al que hay que llegar; sin él, siempre abierto) · de: "mundo" | "hasta" (lo visto hasta aquí)
   Campos opcionales (v0.43-b2; no entran en la clave del repaso, KEYF): esc:true = se escribe (gap, trans) · help letters|first|none (gap con esc) · alt:[otras respuestas correctas] (build, trans, gap con esc, writeimg, dictado)
     no:[palabras que no pueden salir como opción] (imgword, trans de una palabra) · pt:"ser-estar" = punto que practica (en una 📜, pt:[…] = los que explica)
   Paso boss: jefe = nombre del rival (sin él, Don Trampas). Mundo: sit = sitio del mapa · fr {in:{es,et}, fin:{es,et}} = frases (18C). Paso: h = huella de lo importado, para saber si se ha cambiado a mano.
   Pregunta: {t:tipo, lv?:1–4, …campos} de la Historia o {tipo, …} de los Sets: conviven (decisión 8). Las de los Sets se guardan tal cual y se jugarán en la 18B. tg:[…] = etiquetas (18B).
   Progreso del alumno (stp/{sid}/{t}_{stId}): n/{paso} · et/{wId}_{etId} = fecha en que superó la etapa · et/{wId} = fecha en que terminó el mundo. Lo superado queda superado. */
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
  /* palabras en las que la tilde cuenta (Alejandro, 24/12): en las demás, sin tilde también vale y se enseña bien escrita */
  const TILDES = new Set(["él", "tú", "té", "está", "estás", "están"]), esTilde = w => TILDES.has(str(w).normalize("NFC").toLowerCase());

  /* ---------- submundos y nodos ---------- */
  const SUBS = ["voc", "gram", "read", "listen"];                    // el 5.º (Pruebas finales) no tiene nodos propios
  const SUBICO = { voc: "📚", gram: "🧩", read: "📖", listen: "🎧", final: "🏁" };
  const KINDS = {
    lesson: { ico: "✏️", items: true }, read: { ico: "📖", items: true, text: true }, listen: { ico: "🎧", items: true, audio: true },
    video: { ico: "🎬" }, game: { ico: "🎮" }, cards: { ico: "🃏" }, chest: { ico: "🎁" },
    teo: { ico: "📜", items: true, text: true }, test: { ico: "🏁" }, boss: { ico: "👹" }
  };
  const MAX_ET = 20, BASE_ET = ["voc", "gram", "read", "listen", "final"];
  /* juegos que valen como «pausa de juego» (plantillas de Ejercicios que se juegan con palabra + traducción) */
  const GAMES = ["globos", "fruta", "topos", "avion", "laberinto", "cuestionario", "concurso", "une", "parejas", "anagrama", "ahorcado", "sopa", "crucigrama", "escribe", "vf", "reordenar", "flash", "giratorias"];
  const BOSS = ["test", "flota", "tenis", "futbol", "atletismo", "invasion", "zombies"], jefeDe = m => m === "basket" ? "futbol" : BOSS.includes(m) ? m : "test";      // v0.46: el jefe 🏀 (1 contra 1) ya no existe; los mundos que lo tenían, con ⚽
       // Fase 19: jefes con los juegos nuevos (js/juegos.js)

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
  const LVH = h => h === "none" ? 4 : h === "first" ? 3 : 2;                    // cuánto ayuda: letras desordenadas · primera letra · nada
  const QT = {
    imgword:  { ico: "🖼", f: [["a", "text"], ["img", "img"]], lv: () => 1, need: q => !q.a ? "a" : !q.img ? "img" : "" },
    pairs:    { ico: "🔗", f: [["p", "pairs"]], lv: () => 1, need: q => vals(q.p).filter(x => x.l && x.r).length < 3 ? "p" : "" },
    trans:    { ico: "🌍", f: [["a", "text"], ["b", "text"]], lv: q => q.esc ? (core(q.a) > 1 ? 4 : 3) : core(q.a) > 1 ? 2 : 1, need: q => !q.a ? "a" : !q.b ? "b" : "" },
    color:    { ico: "🎨", f: [["a", "text"], ["obj", "obj"]], lv: q => q.obj ? 2 : 1, need: q => !colorKey(q.a) ? "color" : "" },
    gap:      { ico: "🧩", f: [["s", "sent"], ["w", "list"]], lv: q => q.esc ? LVH(q.help) : 2, need: q => !hasGap(q.s) ? "s" : !q.esc && !list(q.w).length ? "w" : "" },
    tilde:    { ico: "´", f: [["a", "text"], ["write", "bool"]], lv: q => q.write ? 4 : 2, need: q => !TILDE.test(str(q.a)) ? "tilde" : "" },
    writeimg: { ico: "⌨️", f: [["a", "text"], ["img", "img"], ["help", "help"]], lv: q => q.help === "none" ? 4 : q.help === "first" ? 3 : 2, need: q => !q.a ? "a" : !q.img ? "img" : "" },
    expr:     { ico: "💬", f: [["s", "text"], ["a", "text"], ["w", "list"]], lv: () => 3, need: q => !q.s ? "s" : !q.a ? "a" : !list(q.w).length ? "w" : "" },
    audiogap: { ico: "🔉", f: [["s", "sent"]], lv: () => 3, need: q => !hasGap(q.s) ? "s" : "" },
    dictado:  { ico: "🎧", f: [["a", "text"]], lv: q => core(str(q.a).split(/[|/]/)[0]) > 1 ? 4 : 3, need: q => !q.a ? "a" : "" },
    build:    { ico: "🧱", f: [["a", "text"], ["extra", "list"]], lv: q => list(q.extra).length ? 3 : 2, need: q => words(q.a) < 2 ? "a" : "" },
    classify: { ico: "🗂", f: [["g", "list"], ["it", "groups"]], lv: () => 2, need: q => list(q.g).length < 2 ? "g" : vals(q.it).filter(x => x.t).length < 2 ? "it" : "" },
    label:    { ico: "📍", f: [["img", "img"], ["pins", "pins"]], lv: () => 2, need: q => !q.img ? "img" : vals(q.pins).filter(p => p.t).length < 2 ? "pins" : "" },
    tf:       { ico: "✅", f: [["s", "text"], ["a", "bool"]], lv: () => 1, need: q => !q.s ? "s" : "" },
    pick:     { ico: "❓", f: [["q", "text"], ["a", "text"], ["w", "list"]], lv: () => 2, need: q => !q.q ? "q" : !q.a ? "a" : !list(q.w).length ? "w" : "" }
  };
  /* campos opcionales de cada tipo, aparte de los de siempre (v0.43-b2). help, solo con esc · alt en gap, solo con esc */
  const QX = { gap: [["esc", "bool"], ["help", "help"], ["alt", "list"]], trans: [["esc", "bool"], ["alt", "list"], ["no", "list"]], build: [["alt", "list"]], writeimg: [["alt", "list"]], dictado: [["alt", "list"]], imgword: [["no", "list"]] };
  const si = v => v === true || v === "true" || v === 1 || v === "1" || v === "sí" || v === "si", AYUDA = ["letters", "first", "none"];
  const punto = v => str(v).toLowerCase().replace(/\s+/g, "-").slice(0, 40);
  function extras(q, o) {
    vals(QX[q.t]).forEach(([f, k]) => { if (k === "bool") { if (si(q[f])) o[f] = true; } else if (k === "help") { if (o.esc) o[f] = AYUDA.includes(q[f]) ? q[f] : "letters"; } else if (f !== "alt" || q.t !== "gap" || o.esc) { const l = list(q[f]).map(x => x.slice(0, 300)).slice(0, 12); if (l.length) o[f] = l; } });
    const pt = punto(q.pt); if (pt) o.pt = pt; return o;
  }
  const QORDER = ["imgword", "pairs", "trans", "color", "tf", "gap", "tilde", "writeimg", "build", "classify", "label", "pick", "expr", "audiogap", "dictado"];
  const lvAuto = q => (QT[q.t] ? QT[q.t].lv(q) : 1);
  const lvOf = q => (q.lv >= 1 && q.lv <= 4 ? +q.lv : lvAuto(q));
  const need = q => (QT[q.t] ? QT[q.t].need(q) : "type");

  /* pregunta limpia (solo los campos de su tipo) */
  function normQ(q) {
    if (q && !q.t && typeof q.tipo === "string" && q.tipo) return JSON.parse(JSON.stringify(q));            // 18A: pregunta de los Sets: se conserva entera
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
    extras(q, o); if (q.lv >= 1 && q.lv <= 4) o.lv = +q.lv;
    const tg = list(q.tg).map(x => x.slice(0, 60)).slice(0, 20); if (tg.length) o.tg = tg;                  // etiquetas: se guardan ya; se usan en la 18B
    return o;
  }
  /* clave estable de una pregunta (repaso y estadísticas): SOLO con los campos de siempre de cada tipo (§18.9-1). Esta lista no se cambia nunca: con otra, se perdería el repaso guardado */
  const KEYF = { imgword: "a img", pairs: "p", trans: "a b", color: "a obj", gap: "s w", tilde: "a write", writeimg: "a img help", expr: "s a w", audiogap: "s", dictado: "a", build: "a extra", classify: "g it", label: "img pins", tf: "s a", pick: "q a w" };
  Object.keys(KEYF).forEach(k => { KEYF[k] = new Set(["t", ...KEYF[k].split(" ")]); });
  function keyOf(q) {
    const F = KEYF[q.t], o = {}; Object.keys(q).forEach(k => { if (F ? F.has(k) : !["lv", "__seen", "tg", "dif", "esc", "alt", "no", "pt"].includes(k)) o[k] = q[k]; });
    let h = 5381; const s = JSON.stringify(o); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return "q" + h.toString(36);
  }
  const num = (v, a, b, d) => { const n = v === "" || v == null ? NaN : +v; return Number.isFinite(n) ? Math.max(a, Math.min(b, Math.round(n))) : d; };
  const no = v => v === 0 || v === false || v === "0" || v === "no";
  const TRAD = ["et", "en", "ru"], SAL = ["aviso", "vida", "leer"];
  /* tiempo de lectura propuesto: unas 100 palabras por minuto (A1), de 10 s a 10 min */
  const leeMin = txt => { const n = words(String(txt || "").replace(/[|*#-]+/g, " ")); return n ? Math.max(10, Math.min(600, Math.round(n * 0.6 / 5) * 5)) : 0; };
  const OBJS = ["base", "teoria", "cartas", "lectura", "escucha", "video", "juego", "cofre", "repaso", "especial", "final"], ESCS = ["espana", "mexico", "colombia", "argentina", "guinea", "piratas"], escOk = k => ESCS.includes(k) || k === "no" ? k : "";
  function normNode(n) {
    if (!n || !KINDS[n.k]) return null;
    const o = { id: str(n.id) || rid(), k: n.k, name: str(n.name).slice(0, 80) };
    if (KINDS[n.k].items) o.items = vals(n.items).map(normQ).filter(Boolean);
    if (n.k === "read") o.text = str(n.text).slice(0, 6000);
    if (n.k === "test") { o.lv = num(n.lv, 1, 4, 1); o.n = num(n.n, 3, 30, FINAL0().tests[o.lv - 1]); o.de = n.de === "mundo" ? "mundo" : "hasta"; }
    if (n.k === "boss") Object.assign(o, normBoss(n), { de: n.de === "mundo" ? "mundo" : "hasta" });
    if (n.k === "teo") {
      o.text = str(n.text).slice(0, 12000); TRAD.forEach(l => { const x = str(n["text_" + l]).slice(0, 12000); if (x) o["text_" + l] = x; });
      const tr = {}; TRAD.forEach(l => { if (n.tr && n.tr[l] && o["text_" + l]) tr[l] = 1; }); if (Object.keys(tr).length) o.tr = tr;                 // tr = traducción automática sin revisar
      if (str(n.img)) o.img = str(n.img); o.min = num(n.min, 0, 3600, leeMin(o.text)); o.bl = n.bl === "mundo" ? "mundo" : "et";
      o.nq = num(n.nq, 0, 30, 5); o.pass = num(n.pass, 10, 100, 80); o.tq = num(n.tq, 0, 600, 20); o.prot = !no(n.prot); o.sal = SAL.includes(n.sal) ? n.sal : "aviso"; if (n.con === true || +n.con === 1 || +n.con === 2) o.con = +n.con || 1;
      const pt = [...new Set(list(n.pt).map(punto).filter(Boolean))].slice(0, 20); if (pt.length) o.pt = pt;
    }
    if (n.k === "listen") { o.text = str(n.text).slice(0, 3000); o.lang = str(n.lang) || "es"; if (str(n.yt)) { o.yt = str(n.yt); o.a = Math.max(0, +n.a || 0); o.b = Math.max(0, +n.b || 0); } }
    if (n.k === "video") { if (str(n.vid)) o.vid = str(n.vid); if (str(n.yt)) o.yt = str(n.yt); }
    if (n.k === "game") { o.tpl = GAMES.includes(n.tpl) ? n.tpl : "globos"; const its = vals(n.items).map(x => ({ a: str(x.a), b: str(x.b), img: str(x.img) })).filter(x => x.a); if (its.length) o.items = its.map(x => x.img ? x : { a: x.a, b: x.b }); }
    if (n.k === "cards" && str(n.set)) o.set = str(n.set);
    if (n.k === "cards" && n.cards) { const cs = vals(n.cards).map(c => ({ a: str(c.a), b: str(c.b), img: str(c.img) })).filter(c => c.a).map(c => c.img ? c : { a: c.a, b: c.b }); if (cs.length) o.cards = cs; }      // copia publicada
    if (n.k === "boss" && str(n.jefe)) o.jefe = str(n.jefe).slice(0, 40); if (/^h[0-9a-z]{1,12}$/.test(n.h || "")) o.h = n.h;
    if (OBJS.includes(n.obj)) o.obj = n.obj;                                                                       // 18C: dibujo elegido a mano (sin él, el de su tipo)
    if (n.fuera === true || n.fuera === "true" || +n.fuera === 1) { o.fuera = true; if (str(n.tras)) o.tras = str(n.tras); } else if (no(n.ob)) o.ob = 0;                    // §19.2: fuera del camino · «Hay que superarla para seguir»
    return o;
  }
  const normBoss = b => ({ mode: jefeDe(b.mode), n: num(b.n, 5, 40, 15), pass: num(b.pass, 30, 100, 70), lvl: ["easy", "mid", "hard"].includes(b.lvl) ? b.lvl : "mid" });
  const FINAL0 = () => ({ tests: [8, 10, 10, 12], boss: { mode: "test", n: 15, pass: 70, lvl: "mid" } });
  /* formato de la Fase 12, tal como lo dejaba la web anterior */
  function normOld(w) {
    w = w || {};
    const o = { name: str(w.name).slice(0, 80) || "Mundo", ico: str(w.ico) || "🏝", col: colOk(w.col), order34: ["rand", "read", "listen"].includes(w.order34) ? w.order34 : "rand", subs: {}, final: FINAL0() };
    SUBS.forEach(s => { o.subs[s] = { nodes: vals(w.subs && w.subs[s] && (w.subs[s].nodes || w.subs[s])).map(normNode).filter(Boolean) }; });
    const f = w.final || {}, t = vals(f.tests);
    o.final.tests = [0, 1, 2, 3].map(i => Math.max(3, Math.min(30, +t[i] || FINAL0().tests[i]))); o.final.boss = normBoss(f.boss || {});
    return o;
  }
  const colOk = c => /^#[0-9a-f]{6}$/i.test(c || "") ? c : "#4d96ff";
  const esW2 = w => !!w && (w.fmt === 2 || !!w.et);
  /* 5 submundos fijos + P1–P4 + jefe → 5 etapas con los mismos identificadores, en el orden que ese mundo ya enseña a los alumnos (§18.4) */
  function etDeOld(w, wid) {
    const o = normOld(w), id = wid || "x";
    return subOrder(o, wid).map(k => k !== "final" ? { id: k, ico: SUBICO[k], nodes: o.subs[k].nodes }
      : { id: "final", ico: SUBICO.final, fin: true, nodes: [...[0, 1, 2, 3].map(i => normNode({ id: `p${i}_${id}`, k: "test", lv: i + 1, n: o.final.tests[i], de: "mundo" })), normNode(Object.assign({ id: "boss_" + id, k: "boss", de: "mundo" }, o.final.boss))] });
  }
  function normEt(e) {
    const o = { id: str(e && e.id) || rid() }, nm = str(e && e.name).slice(0, 60); if (nm) o.name = nm; o.ico = str(e && e.ico) || SUBICO[o.id] || "⭐";
    if (e && (e.fin === true || +e.fin === 1)) o.fin = true; o.nodes = vals(e && e.nodes).map(normNode).filter(Boolean);
    const cam = new Set(o.nodes.filter(n => !n.fuera).map(n => n.id)); o.nodes.forEach(n => { if (n.tras && !cam.has(n.tras)) delete n.tras; }); return o;
  }
  /* frases de historia {in:{es,et}, fin:{es,et}} (18C): se guardan ya; se enseñarán con los escenarios */
  function frasesDe(f) { const o = {}; ["in", "fin"].forEach(k => { const x = {}; ["es", "et"].forEach(l => { const s = str(f && f[k] && f[k][l]).slice(0, 300); if (s) x[l] = s; }); if (Object.keys(x).length) o[k] = x; }); if (!Object.keys(o).length) return null; if (f.ok) o.ok = 1; return o; }                 // ok = el estonio está revisado (18C)
  /* mundo limpio. Admite los dos formatos: lo antiguo sale ya por etapas. wid hace falta para lo antiguo (orden sorteado e identificadores de las pruebas) */
  function normWorld(w, wid) {
    w = w || {};
    const o = { fmt: 2, name: str(w.name).slice(0, 80) || "Mundo", ico: str(w.ico) || "🏝", col: colOk(w.col) };
    if (w.lives && w.lives.mode) o.lives = normLives(w.lives);
    if (w.lib === true || +w.lib === 1) o.lib = true;
    if (str(w.sit)) o.sit = str(w.sit).slice(0, 60); const fr = frasesDe(w.fr); if (fr) o.fr = fr;
    o.et = (esW2(w) ? vals(w.et).slice(0, MAX_ET) : etDeOld(w, wid)).map(normEt); if (!o.et.length) o.et = [normEt({ id: "e1" })];
    blOk(o); ["createdAt", "updatedAt", "order"].forEach(k => { if (w[k] != null) o[k] = w[k]; });
    return o;
  }
  /* «Bloquea todo el mundo» solo vale en el primer paso de la primera etapa: en otro sitio dejaría el mundo sin salida (§18.9-4). Devuelve true si ha tenido que cambiar algo */
  function blOk(w) { let c = false; vals(w.et).forEach((e, i) => vals(e.nodes).forEach((n, j) => { if (n.k === "teo" && n.bl === "mundo" && (i || j || opcional(n))) { n.bl = "et"; c = true; } })); return c; }
  /* plantillas de un mundo nuevo: las 5 etapas de siempre o una vacía */
  const plantilla = k => k === "curr" ? [...SUBS.map(s => ({ id: s, ico: SUBICO[s], nodes: [] })), { id: "final", ico: SUBICO.final, fin: true, nodes: [...[0, 1, 2, 3].map(i => normNode({ k: "test", lv: i + 1, de: "hasta" })), normNode({ k: "boss", de: "hasta", lvl: "easy" })] }] : [{ id: rid(), ico: "⭐", nodes: [] }];
  /* copia con identificadores nuevos: empieza de cero para los alumnos */
  function newIds(w, wid) { const c = normWorld(JSON.parse(JSON.stringify(w)), wid); c.et.forEach(e => nuevosIds(e.nodes)); return c; }
  function nuevosIds(L) { const m = {}; L.forEach(n => { const k = rid(); m[n.id] = k; n.id = k; }); L.forEach(n => { if (n.tras) { if (m[n.tras]) n.tras = m[n.tras]; else delete n.tras; } }); return L; }

  /* ---------- conversión de una Historia entera (story/w → story/w2) ----------
     raw = lo guardado {wId: mundo antiguo}. Devuelve {W, copias:[wId], mal:[wId]}. Si «mal» no está vacío, no se guarda nada.
     Los mundos duplicados con la web anterior comparten identificadores con el original (fallo 9): el más nuevo recibe los suyos, siempre los mismos (dos dispositivos a la vez dan lo mismo). */
  function convierte(raw) {
    const W = {}, copias = [], mal = [], visto = new Set();
    Object.keys(raw || {}).sort((a, b) => ((raw[a] || {}).createdAt || 0) - ((raw[b] || {}).createdAt || 0) || (a < b ? -1 : 1)).forEach(id => {
      if (!raw[id] || typeof raw[id] !== "object") return;
      const w = JSON.parse(JSON.stringify(esW2(raw[id]) ? normWorld(raw[id], id) : normWorld(raw[id], id)));
      if (!esW2(raw[id]) && fotoOld(raw[id], id) !== fotoW2(w)) { mal.push(id); return; }
      let c = false; w.et.forEach(e => e.nodes.forEach(n => { if (!visto.has(n.id)) return; const v = n.id; n.id = v + "-" + id; c = true; e.nodes.forEach(x => { if (x.tras === v) x.tras = n.id; }); }));
      w.et.forEach(e => e.nodes.forEach(n => visto.add(n.id))); if (c) copias.push(id); W[id] = w;
    });
    return { W, copias, mal };
  }
  /* resumen de lo guardado y de lo convertido, para compararlos: mismos pasos, mismas preguntas y mismas claves de repaso. El primero lee el dato antiguo por su cuenta, sin pasar por la conversión */
  const claves = L => vals(L).map(q => { const x = normQ(q); return !x ? "" : x.t ? keyOf(x) + (x.lv || "") : "S" + JSON.stringify(x).length; }).filter(Boolean).join(",");
  const extra = n => [n.name, n.text, n.lang, n.yt, n.a, n.b, n.vid, n.tpl, n.set].map(x => str(x == null || +x === 0 ? "" : x)).join("·");
  function fotoOld(w, wid) {
    const f = w.final || {}, t = vals(f.tests), b = f.boss || {}, out = subOrder(w, wid).slice(0, 4).map(s => s + ":" + vals(w.subs && w.subs[s] && (w.subs[s].nodes || w.subs[s])).filter(n => n && KINDS[n.k]).map(n => [str(n.id), n.k, n.k === "game" ? vals(n.items).filter(x => str(x.a)).length : claves(n.items), extra(normNode(n))].join("/")).join(";"));
    return JSON.stringify([str(w.name).slice(0, 80) || "Mundo", out, [0, 1, 2, 3].map(i => Math.max(3, Math.min(30, +t[i] || [8, 10, 10, 12][i]))), jefeDe(b.mode), Math.max(5, Math.min(40, +b.n || 15)), Math.max(30, Math.min(100, +b.pass || 70)), (w.lives || {}).mode || ""]);
  }
  function fotoW2(w) {
    const F = w.et[4].nodes, b = F[4];
    return JSON.stringify([w.name, w.et.slice(0, 4).map(e => e.id + ":" + e.nodes.map(n => [n.id, n.k, n.k === "game" ? vals(n.items).length : claves(n.items), extra(n)].join("/")).join(";")), F.slice(0, 4).map(n => n.n), b.mode, b.n, b.pass, (w.lives || {}).mode || ""]);
  }

  /* ---------- qué está abierto, hecho y superado (P = progreso n/, M = marcas et/) ---------- */
  const opcional = n => !!n.fuera || no(n.ob), cuentan = e => vals(e.nodes).filter(n => !opcional(n)), hecho = (P, id) => (((P || {})[id] || {}).s || 0) >= 1, marca = (wid, eid) => wid + "_" + eid;
  const superada = (wid, e, P, M) => !!(M || {})[marca(wid, e.id)] || cuentan(e).every(n => hecho(P, n.id));          // una etapa sin pasos obligatorios no bloquea
  const terminada = (wid, e, P, M) => !!(M || {})[marca(wid, e.id)] || (cuentan(e).length > 0 && superada(wid, e, P, M));      // ✔
  function etAbierta(w, wid, i, P, M) {
    const E = w.et[i], T = (w.et[0].nodes || [])[0]; if (!E) return false; if ((M || {})[marca(wid, E.id)]) return true;
    if (i && T && T.k === "teo" && T.bl === "mundo" && !opcional(T) && !hecho(P, T.id)) return false;
    return w.lib ? !E.fin || w.et.every(x => x === E || x.fin || superada(wid, x, P, M)) : w.et.slice(0, i).every(x => superada(wid, x, P, M));
  }
  function pasoAbierto(w, wid, i, n, P, M) {
    const E = w.et[i]; if (hecho(P, n.id)) return true;                                                         // lo ya hecho se puede repetir siempre
    if (n.fuera) { const x = n.tras && E.nodes.find(y => y.id === n.tras && !y.fuera); return !x || pasoAbierto(w, wid, i, x, P, M); }
    if (!etAbierta(w, wid, i, P, M)) return false; if ((M || {})[marca(wid, E.id)]) return true;
    const L = E.nodes.slice(0, E.nodes.indexOf(n)).filter(y => !opcional(y)), prev = L[L.length - 1]; return !prev || hecho(P, prev.id);
  }
  /* avance: solo los pasos que cuentan y que existen ahora; una etapa superada cuenta entera. L = [{id, ids:[pasos que cuentan]}] */
  const etIds = w => vals(w.et).map(e => ({ id: e.id, ids: cuentan(e).map(n => n.id) }));
  function avance(wid, L, P, M) { let d = 0, tot = 0; vals(L).forEach(e => { const I = vals(e.ids); tot += I.length; d += (M || {})[marca(wid, e.id)] ? I.length : I.filter(id => hecho(P, id)).length; }); return { d, tot, pct: tot ? Math.round(100 * d / tot) : 0 }; }
  const jefes = w => vals(w.et).flatMap(e => e.nodes.filter(n => n.k === "boss").map(n => n.id));
  const fechaDe = (P, ids) => Math.max(0, ...ids.map(id => ((P || {})[id] || {}).at || 0));
  /* marcas que faltan por guardar: {clave: fecha}. L = etIds(w) o lo publicado en m. Solo con lo jugado en ESTE mundo: las copias hechas con la web anterior comparten identificadores con el original */
  function sellos(wid, L, P, M, ahora) {
    const out = {}, E = vals(L).filter(e => vals(e.ids).length), ya = e => (M || {})[marca(wid, e.id)] || vals(e.ids).every(id => hecho(P, id) && P[id].w === wid), T = E.filter(ya);
    T.forEach(e => { const k = marca(wid, e.id); if (!(M || {})[k]) out[k] = fechaDe(P, vals(e.ids)) || ahora; });
    if (E.length && T.length === E.length && !(M || {})[wid]) out[wid] = Math.max(...T.map(e => +((M || {})[marca(wid, e.id)] || out[marca(wid, e.id)]))); return out;
  }
  /* deber de Historia {w, sub (etapa; "" = todo el mundo), goal, n} → {ok, have, need, at, gone}. Lo usan el alumno y el profesor */
  function hwStat(h, w, P, M) {
    const mk = +((M || {})[h.sub ? marca(h.w, h.sub) : h.w] || 0), E = h.sub && w ? w.et.find(e => e.id === h.sub) : null;
    if (!w || (h.sub && !E)) return { gone: true, ok: !!mk, at: mk, have: mk ? 1 : 0, need: 1 };                  // la etapa ya no existe: quien la hizo conserva su ✔
    const L = h.sub ? [E] : w.et;
    if (h.goal === "stars") {                                                                                  // suma también lo que se jugó allí y luego se movió o se quitó: no puede bajar
      const ids = new Set(L.flatMap(e => e.nodes.map(n => n.id))); Object.entries(P || {}).forEach(([id, x]) => { if (x && x.w === h.w && (!h.sub || x.sub === h.sub)) ids.add(id); });
      const have = [...ids].reduce((a, id) => a + (((P || {})[id] || {}).s || 0), 0), need = h.n || 1; return { ok: have >= need, have, need, at: fechaDe(P, [...ids]) };
    }
    const a = avance(h.w, etIds({ et: L }), P, M); if (mk) return { ok: true, have: a.tot || 1, need: a.tot || 1, at: mk };
    return { ok: a.tot > 0 && a.d >= a.tot, have: a.d, need: a.tot, at: Math.max(0, ...L.map(e => +((M || {})[marca(h.w, e.id)] || 0) || fechaDe(P, cuentan(e).map(n => n.id)))) };
  }

  /* vidas (Alejandro, 25/12): 5 en vez de 3. ya: 1 = elegidas con la v0.43-b2.1 o posterior. Un 3 sin esa marca es el de siempre y vale por 5, también en lo ya publicado: no se escribe nada */
  const VIDAS = 5;
  const normLivesCfg = l => { const o = normLives(l); if (l && l.ya) o.ya = 1; else if (o.n === 3) o.n = VIDAS; return o; };
  const normLives = l => ({ mode: ["none", "lesson", "global"].includes(l && l.mode) ? l.mode : "lesson", n: Math.max(1, Math.min(10, +(l && l.n) || VIDAS)), refill: Math.max(1, Math.min(1440, +(l && l.refill) || 30)) });
  const CFG0 = () => ({ stars: [60, 80, 95], lives: { mode: "lesson", n: VIDAS, refill: 30 }, streak: { mode: "week", n: 3, skipWe: true }, tildeFrom: 3, rank: false, langB: "et", rew: true, shop: { lives: false, price: 30 } });
  function normCfg(c) {
    c = c || {}; const d = CFG0(), s = vals(c.stars).map(Number);
    const st = s.length === 3 && s.every(x => x >= 1 && x <= 100) && s[0] <= s[1] && s[1] <= s[2] ? s : d.stars;
    const k = c.streak || {};
    return { stars: st, lives: normLivesCfg(c.lives || d.lives), streak: { mode: ["none", "day", "week"].includes(k.mode) ? k.mode : d.streak.mode, n: Math.max(1, Math.min(30, +k.n || 3)), skipWe: k.skipWe !== false },
      tildeFrom: [1, 2, 3, 4, 5].includes(+c.tildeFrom) ? +c.tildeFrom : 3, rank: !!c.rank, langB: ["et", "en", "ru"].includes(c.langB) ? c.langB : "et",
      rew: c.rew !== false,                                                  // 12.1: monedas, cofres y tienda (se pueden apagar)
      shop: { lives: !!(c.shop && c.shop.lives), price: Math.max(1, Math.min(500, +(c.shop && c.shop.price) || 30)) } };
  }
  /* formato antiguo: orden de los submundos 3 y 4, fijo o sorteado (siempre el mismo para el mismo mundo) */
  function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function subOrder(w, wid) {
    const o = w && w.order34 === "listen" ? ["listen", "read"] : w && w.order34 === "read" ? ["read", "listen"] : hash(wid || (w && w.name) || "") % 2 ? ["listen", "read"] : ["read", "listen"];
    return ["voc", "gram", ...o, "final"];
  }

  /* ---------- preguntas de una prueba o de un jefe, por nivel ----------
     de "mundo": todo el mundo · de "hasta": las etapas anteriores y los pasos anteriores de la suya. Con etapas libres, solo los de la suya (o todas las demás etapas, si se abre al terminarlas).
     Las de 📜 Teoría no entran: enseñarían la solución. */
  function fuente(w, node) {
    const E = vals(w.et), i = node ? E.findIndex(e => e.nodes.some(n => n.id === node.id)) : -1; if (i < 0 || node.de !== "hasta") return E.flatMap(e => e.nodes.map(n => [e, n]));
    const cam = e => e.nodes.filter(n => !n.fuera).map(n => [e, n]), me = E[i], antes = w.lib ? (me.fin ? E.filter(e => e !== me && !e.fin) : []) : E.slice(0, i);
    return [...antes.flatMap(cam), ...me.nodes.slice(0, me.nodes.findIndex(n => n.id === node.id)).filter(n => !n.fuera).map(n => [me, n])];
  }
  function bank(w, node) {
    const out = { 1: [], 2: [], 3: [], 4: [] };
    fuente(w, node).forEach(([e, n]) => { if (n.k !== "teo") vals(n.items).forEach(q => { if (QT[q.t] && !need(q)) out[lvOf(q)].push({ sub: e.id, node: n.id, q }); }); });
    return out;
  }
  /* cuántas preguntas hay para esa prueba y cuántas pide: {have, need, falta} */
  function reserva(w, n) {
    const b = bank(w, n), c = [1, 2, 3, 4].map(l => b[l].filter(x => n.k !== "boss" || n.mode === "test" || x.q.t !== "pairs").length), have = (n.k === "test" ? c.slice(0, n.lv) : c).reduce((x, y) => x + y, 0), nec = n.k === "boss" ? (n.mode === "test" ? Math.min(JEFE.n, n.n) : 1) : n.n;
    return { have, need: nec, falta: have < nec };
  }
  /* pregunta que se puede jugar */
  const vale = q => !!QT[q.t] && !need(q);
  /* aviso de un paso que un alumno no podría terminar: "" | "q" (sin preguntas) | "pocas" | "video" | "set" | "text" */
  function falla(w, n) {
    if (n.k === "test" || n.k === "boss") { const r = reserva(w, n); return !r.have ? "q" : r.falta ? "pocas" : ""; }
    if (n.k === "teo") return !n.text ? "text" : n.nq && vals(n.items).filter(vale).length < n.nq ? (vals(n.items).some(vale) ? "pocas" : "q") : "";
    if (KINDS[n.k].items) return vals(n.items).some(vale) ? "" : "q";
    return n.k === "video" ? (n.vid ? "" : "video") : n.k === "cards" ? (n.set || vals(n.cards).length ? "" : "set") : "";
  }
  /* ---------- «Escribir: 38 %» (v0.43-b2) ---------- preguntas en las que el alumno teclea o compone la palabra letra a letra. Sin las teorías ni lo que va fuera del camino */
  const escrita = q => q.t === "writeimg" || q.t === "audiogap" || q.t === "dictado" || (q.t === "tilde" && !!q.write) || ((q.t === "gap" || q.t === "trans") && !!q.esc);
  function escribir(L) { let n = 0, e = 0; vals(L).forEach(x => { if (["lesson", "read", "listen"].includes(x.k) && !x.fuera) vals(x.items).forEach(q => { if (QT[q.t]) { n++; if (escrita(q)) e++; } }); }); return { n, e, pct: n ? Math.round(100 * e / n) : 0 }; }
  /* puntos que se preguntan y no explica ninguna teoría de estos mundos: [{pt, n}] */
  function sinTeoria(W) { const T = new Set(), Q = {}; vals(W).forEach(w => vals(w.et).forEach(e => vals(e.nodes).forEach(n => { if (n.k === "teo") vals(n.pt).forEach(p => T.add(p)); if (KINDS[n.k] && KINDS[n.k].items) vals(n.items).forEach(q => { if (q.pt) Q[q.pt] = (Q[q.pt] || 0) + 1; }); }))); return Object.keys(Q).filter(p => !T.has(p)).sort().map(pt => ({ pt, n: Q[pt] })); }
  /* frases de «alt» que no se pueden componer con las fichas de la pregunta */
  const limpia = x => str(x).normalize("NFC").toLowerCase().replace(/[¡!¿?.,;:"«»()…]/g, " ").split(/\s+/).filter(Boolean);
  function altFuera(q) {
    if (q.t !== "build" && !(q.t === "trans" && !q.esc && core(q.a) > 1)) return []; const F = limpia(q.a).concat(q.t === "build" ? list(q.extra).flatMap(limpia) : []);
    return list(q.alt).filter(f => { const R = F.slice(); return limpia(f).some(p => { const i = R.indexOf(p); if (i < 0) return true; R.splice(i, 1); return false; }); });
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
        ...ch.filter(w => esTilde(w.es)).map(w => ({ t: "tilde", a: w.es })),
        ...cols.map(w => ({ t: "color", a: w.es, obj: DRAW[(i * 3 + cols.indexOf(w)) % DRAW.length] })),
        ...withB.slice(0, 3).map(w => ({ t: "trans", a: w.a, b: w.b }))]);
      if (n % 2 === 0 && n < chunks.length) nodes.push({ id: rid(), k: "chest", name: names.chest || "Cofre" });
    });
    if (W.length >= 3) nodes.push({ id: rid(), k: "game", name: (names.game || "Pausa de juego") + " · Explotaglobos", tpl: "globos", items: W.filter(w => w.b).map(w => w.img ? { a: w.a, b: w.b, img: w.img } : { a: w.a, b: w.b }) });
    if (W.length) L(names.review || "Repaso del vocabulario", [
      ...W.map(w => w.img ? { t: "writeimg", a: w.es, img: w.img, help: "none" } : { t: "dictado", a: w.es }),
      ...W.filter(w => esTilde(w.es)).map(w => ({ t: "tilde", a: w.es, write: true }))]);
    if (nodes.length) nodes.push({ id: rid(), k: "chest", name: names.chest || "Cofre" });
    return nodes.map(normNode).filter(Boolean);
  }
  /* palabras de una etapa (para las pausas de juego sin lista propia); sin eid, las de todo el mundo */
  function subWords(w, eid) {
    const out = [], seen = new Set(), add = (a, b, img) => { a = str(a); if (!a || seen.has(a.toLowerCase())) return; seen.add(a.toLowerCase()); out.push(img ? { a, b: str(b), img } : { a, b: str(b) }); };
    vals(w.et).filter(e => !eid || e.id === eid).flatMap(e => e.nodes).forEach(n => { if (n.k !== "teo") vals(n.items).forEach(q => {
      if (q.t === "trans") add(q.a, q.b); else if (q.t === "imgword" || q.t === "writeimg") add(q.a, "", q.img); else if (q.t === "pairs") vals(q.p).forEach(p => add(p.l, p.r));
    }); });
    return out;
  }
  /* palabras de una pausa de juego sin lista propia: las de su etapa; si no llegan a 3, las de todo el mundo */
  const gameWords = (w, eid) => { const a = subWords(w, eid); return a.length >= 3 ? a : subWords(w, ""); };
  /* 📖 teorías que se pueden consultar en un paso: las de su etapa que van antes (o fuera del camino). En una Prueba o un jefe, solo las que lo dicen (con: 2). En una teoría, ninguna */
  function textosDe(e, n) {
    if (!e || n.k === "teo") return []; const cam = e.nodes.filter(x => !x.fuera), i = n.fuera ? cam.length : cam.findIndex(x => x.id === n.id);
    return e.nodes.filter(x => x.k === "teo" && x.text && x.con >= (n.k === "test" || n.k === "boss" ? 2 : 1) && (x.fuera || i < 0 || cam.indexOf(x) < i));
  }
  /* palabras de los cromos del cofre: las de la etapa Vocabulario; si no hay, las de todo el mundo (§18.9-5) */
  const cromos = w => { const v = subWords(w, "voc"); return v.length && vals(w.et).some(e => e.id === "voc") ? v : subWords(w, ""); };

  /* ---------- JSON (importar/exportar) ----------
     Mundo:    {"type":"vd-world","fmt":2,"name","ico","color","lib"?,"et":[{"id"? (solo voc, gram, read, listen, final),"name"?,"ico","fin"?,"nodes":[paso]}]}
     Historia: {"type":"vd-story","fmt":2,"name","curso","worlds":[mundo…]}      Los pasos van sin id; «tras» lleva el NOMBRE del paso (o «#3» = el tercero del camino).
     También se importa el formato anterior: {"type":"vd-world",…,"order34","subs":{"voc":[paso],…},"final":{"tests":[…],"boss":{…}}} (es el que pide el texto para ChatGPT hasta la 18F).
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
    const paso = n => {
      if (!n || !KINDS[n.k]) { dropped++; return null; }
      const c = Object.assign({}, n, { id: rid() }); if (c.img) c.img = img(c.img);
      if (KINDS[n.k].items || n.k === "game") c.items = vals(n.items).map(q => { if (!q || (n.k !== "game" && !QT[q.t] && !(typeof q.tipo === "string" && q.tipo))) { dropped++; return null; }
        const x = Object.assign({}, q); if (typeof x.img === "string" && x.img) x.img = img(x.img); return x; }).filter(Boolean);
      return c;
    };
    const worlds = raws.map(r => {
      const base = { fmt: 2, name: r.name || r.nombre, ico: r.ico || r.icono, col: r.col || r.color, lib: r.lib, lives: r.lives, sit: r.sitio || r.sit, fr: r.fr || (r.frases && { in: r.frases.llegada, fin: r.frases.final, ok: r.frases.revisado }) };
      if (esW2(r)) {
        const ya = new Set(); if (vals(r.et).length > MAX_ET) dropped += vals(r.et).length - MAX_ET;
        base.et = vals(r.et).slice(0, MAX_ET).map(e => { const id = BASE_ET.includes(e.id) && !ya.has(e.id) ? e.id : rid(); ya.add(id);
          const nodes = vals(e.nodes).map(paso).filter(Boolean), cam = nodes.filter(n => !n.fuera), nk = x => str(x).toLowerCase();
          nodes.forEach(n => { if (!n.fuera || !str(n.tras)) return; const m = /^#(\d+)$/.exec(str(n.tras)), x = m ? cam[+m[1] - 1] : cam.find(y => nk(y.name) === nk(n.tras)); if (x) n.tras = x.id; else { delete n.tras; dropped++; } });
          return { id, name: e.name || e.nombre, ico: e.ico || e.icono, fin: e.fin, nodes }; });
      } else {
        const subs = {}, src = r.subs || r.submundos || r;
        Object.keys(src || {}).forEach(k => { const s = SUBALIAS[String(k).toLowerCase()]; if (s) subs[s] = vals(src[k].nodes || src[k]); });
        const viejo = { name: r.name || r.nombre, order34: r.order34, final: r.final, subs: Object.fromEntries(SUBS.map(s => [s, { nodes: vals(subs[s]).map(paso).filter(Boolean) }])) };
        base.et = etDeOld(viejo, rid());
      }
      const w = normWorld(base); w.et.forEach(e => e.nodes.forEach(n => { if (n.k === "video" && n.yt && !n.vid) videos.push({ node: n, yt: n.yt }); }));
      return w;
    });
    return { story: isStory ? { name: str(o.name || o.nombre), curso: str(o.curso || o.grade), ...(escOk(str(o.esc || o.escenario).toLowerCase()) ? { esc: str(o.esc || o.escenario).toLowerCase() } : {}) } : null, worlds, miss: [...miss], videos, dropped, viejo: raws.length > 0 && !raws.some(esW2) };
  }
  function toJSON(w, imgName, wid) {
    const nm = id => (imgName && imgName(id)) || id;
    const x = normWorld(w, wid), out = { type: "vd-world", fmt: 2, name: x.name, ico: x.ico, color: x.col }; if (x.lib) out.lib = true; if (x.sit) out.sitio = x.sit; if (x.fr) { out.frases = {}; if (x.fr.in) out.frases.llegada = x.fr.in; if (x.fr.fin) out.frases.final = x.fr.fin; if (x.fr.ok) out.frases.revisado = true; }
    out.et = x.et.map(e => { const o = {}, cam = e.nodes.filter(n => !n.fuera); if (BASE_ET.includes(e.id)) o.id = e.id; if (e.name) o.name = e.name; o.ico = e.ico; if (e.fin) o.fin = true;
      o.nodes = e.nodes.map(n => { const c = Object.assign({}, n); delete c.id; delete c.tr; delete c.h; if (n.k === "video") delete c.vid; if (c.img) c.img = nm(c.img);
        if (c.tras) { const i = cam.findIndex(y => y.id === c.tras), t = cam[i]; if (t && t.name && cam.filter(y => y.name === t.name).length === 1 && !/^#\d+$/.test(t.name)) c.tras = t.name; else c.tras = "#" + (i + 1); }
        if (c.items) c.items = c.items.map(q => { const y = Object.assign({}, q); if (typeof y.img === "string" && y.img) y.img = nm(y.img); return y; }); return c; }); return o; });
    return out;
  }
  const storyJSON = (s, worlds, imgName) => ({ type: "vd-story", fmt: 2, name: s.name, curso: s.curso || "", ...(escOk(s.esc) ? { esc: s.esc } : {}), worlds: worlds.map(w => toJSON(w, imgName, w.id)) });

  /* ---------- «Actualizar desde un JSON» (v0.43-b2) ----------
     huella(paso) = resumen de su contenido, sin identificadores. Se guarda en h al importar y al actualizar: si después no coincide, se ha cambiado a mano.
     compara(w, wid, nuevo) → {E:[{e, de, L:[{x, n, est, mano}]}], faltan:[…]}: est = "igual" | "cambia" | "nueva"; mano = 1 (cambiada a mano) | 0 (no) | null (no consta: importada antes de la v0.43-b2)
     aplica(w, wid, cmp, dec) → mundo con lo nuevo y los identificadores de siempre. */
  const orden = v => Array.isArray(v) ? v.map(orden) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map(k => [k, orden(v[k])])) : v;
  const sinId = n => { const c = normNode(JSON.parse(JSON.stringify(n))); ["id", "h", "tras", "tr"].forEach(k => delete c[k]); return c; };
  const huella = n => "h" + hash(JSON.stringify(orden(sinId(n)))).toString(36);
  const nk = s => str(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  /* empareja por nombre dos listas; con nombres repetidos, por orden. Sin nombre, por clase y orden. Devuelve Map(nuevo → viejo) */
  function pares(V, N, nom, clase) {
    const M = new Map(), usa = new Set(), pasa = f => N.forEach(n => { if (M.has(n)) return; const v = V.find(x => !usa.has(x) && f(x, n)); if (v) { M.set(n, v); usa.add(v); } });
    pasa((v, n) => nom(n) && nom(v) === nom(n) && clase(v) === clase(n)); if (clase(N[0] || {}) === undefined) pasa((v, n) => nom(n) && nom(v) === nom(n)); pasa((v, n) => !nom(n) && !nom(v) && clase(v) === clase(n)); return { M, usa };
  }
  const nomEt = e => e.name ? "n:" + nk(e.name) : BASE_ET.includes(e.id) ? "b:" + e.id : "";
  function compara(w0, wid, w1) {
    const V = normWorld(JSON.parse(JSON.stringify(w0)), wid), N = normWorld(JSON.parse(JSON.stringify(w1))), P = pares(V.et, N.et, nomEt, () => 0), E = [], faltan = [], cogidos = new Set();
    const parejas = N.et.map(e => { const v = P.M.get(e), q = v ? pares(v.nodes, e.nodes, n => nk(n.name), n => n.k) : { M: new Map() }; q.M.forEach(x => cogidos.add(x)); return [e, v, q.M]; });
    /* una base que ha pasado a otra subetapa: la misma clase y el mismo nombre, y solo una */
    parejas.forEach(([e, v, M]) => e.nodes.forEach(n => { if (M.has(n) || !nk(n.name)) return; const L = V.et.flatMap(x => x.nodes).filter(x => !cogidos.has(x) && x.k === n.k && nk(x.name) === nk(n.name)); if (L.length === 1) { M.set(n, L[0]); cogidos.add(L[0]); } }));
    parejas.forEach(([e, v, M]) => E.push({ e, de: v || null, L: e.nodes.map(n => { const x = M.get(n) || null; if (!x) return { n, x, est: "nueva", mano: 0 }; hereda(x, n); const igual = huella(x) === huella(n); return { n, x, est: igual ? "igual" : "cambia", mano: igual ? 0 : x.h ? (x.h === huella(x) ? 0 : 1) : null, q: difQ(x, n) }; }) }));
    V.et.forEach(e => e.nodes.forEach(n => { if (!cogidos.has(n)) faltan.push({ e, x: n }); }));
    if (N.fr && V.fr && V.fr.ok && !N.fr.ok && JSON.stringify(orden(Object.assign({}, N.fr, { ok: 1 }))) === JSON.stringify(orden(V.fr))) N.fr.ok = 1;      // 18C: las mismas frases, ya revisadas
    const etf = V.et.filter(e => !P.usa.has(e)), dif = { sit: !!N.sit && N.sit !== V.sit, fr: !!N.fr && JSON.stringify(orden(N.fr)) !== JSON.stringify(orden(V.fr || {})) };
    return { V, N, E, faltan, etf, dif, cambia: E.some(x => !x.de || x.L.some(y => y.est !== "igual")) || dif.sit || dif.fr };
  }
  /* lo que un JSON no trae y la base ya tenía: el vídeo guardado, la imagen de una pregunta que no se ha encontrado en la biblioteca y el nombre del jefe */
  function hereda(x, n) {
    if (n.k === "video" && x.vid && (!n.yt || !x.yt || n.yt === x.yt)) { n.vid = x.vid; if (x.yt) n.yt = x.yt; else delete n.yt; }
    if (n.k === "boss" && !n.jefe && x.jefe) n.jefe = x.jefe; if (n.k === "cards" && !n.set && x.set && !n.cards) n.set = x.set; if (n.k === "teo" && !n.img && x.img) n.img = x.img; if (!n.obj && x.obj) n.obj = x.obj;
    const Q = vals(x.items); vals(n.items).forEach(q => { if (q.img || !["imgword", "writeimg", "label"].includes(q.t)) return; const v = Q.find(y => y.t === q.t && y.img && (q.t === "label" ? JSON.stringify(vals(y.pins).map(p => p.t)) === JSON.stringify(vals(q.pins).map(p => p.t)) : nk(y.a) === nk(q.a))); if (v) q.img = v.img; });
  }
  function difQ(x, n) { const A = vals(x.items).filter(q => q.t).map(keyOf), B = vals(n.items).filter(q => q.t).map(keyOf); return { mas: B.filter(k => !A.includes(k)).length, menos: A.filter(k => !B.includes(k)).length }; }
  /* dec = {mia: Set(ids de bases que se quedan como están), quita: Set(ids de las que no aparecen y se borran), es: {id de la que no aparece: paso nuevo que es ella con otro nombre}} */
  function aplica(cmp, dec) {
    const D = Object.assign({ mia: new Set(), quita: new Set(), es: {} }, dec), W = JSON.parse(JSON.stringify(cmp.V)), ref = new Map(), out = [], pon = (n, h) => { const c = normNode(JSON.parse(JSON.stringify(n))); c.h = h || huella(c); return c; };
    const otra = new Map(Object.entries(D.es || {}).filter(([, n]) => n).map(([id, n]) => [n, cmp.faltan.find(f => f.x.id === id)]).filter(([, f]) => f)), van = new Set([...otra.values()].map(f => f.x.id));
    cmp.E.forEach(({ e, de, L }) => {
      const nodes = L.map(({ n, x }) => { const v = x || (otra.get(n) || {}).x; if (v && !x) hereda(v, n); const c = v && D.mia.has(v.id) ? JSON.parse(JSON.stringify(v)) : pon(n); if (v) c.id = v.id; ref.set(n.id, c.id); return c; });
      out.push(Object.assign(de ? Object.assign({}, de) : Object.assign({}, e, { id: e.id }), { nodes }));
    });
    /* «tras» apunta a los identificadores del JSON: pasan a ser los de verdad. En lo que se queda como estaba ya son los buenos */
    out.forEach(e => e.nodes.forEach(c => { if (c.tras && ref.has(c.tras)) c.tras = ref.get(c.tras); }));
    /* lo que no aparece en el JSON se queda donde estaba: detrás de la base que tenía delante */
    cmp.faltan.forEach(({ e, x }) => { if (D.quita.has(x.id) || van.has(x.id)) return; const v = cmp.V.et.find(y => y.id === e.id), i = v.nodes.findIndex(y => y.id === x.id), d = out.find(y => y.id === e.id); if (!d) return; let j = -1; for (let k = i - 1; k >= 0 && j < 0; k--) j = d.nodes.findIndex(y => y.id === v.nodes[k].id); d.nodes.splice(i ? (j < 0 ? d.nodes.length : j + 1) : 0, 0, JSON.parse(JSON.stringify(x))); });
    cmp.etf.forEach(e => { const i = cmp.V.et.findIndex(y => y.id === e.id), c = JSON.parse(JSON.stringify(e)); c.nodes = c.nodes.filter(n => !D.quita.has(n.id) && !van.has(n.id)); let j = -1; for (let k = i - 1; k >= 0 && j < 0; k--) j = out.findIndex(y => y.id === cmp.V.et[k].id); if (c.nodes.length || !e.nodes.length) out.splice(j + 1, 0, c); });
    const ya = new Set(); out.forEach(e => { if (ya.has(e.id)) e.id = rid(); ya.add(e.id); }); W.et = out.slice(0, MAX_ET); if (cmp.N.sit) W.sit = cmp.N.sit; if (cmp.N.fr) W.fr = cmp.N.fr; return normWorld(W);
  }

  /* ---------- texto de la teoría: **negrita**, títulos (#), listas (- o 1.) y tablas (| a | b |). Todo lo demás se escapa ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inl = s => esc(s).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  const celdas = l => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(x => x.trim()), sepT = l => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l) && l.includes("-"), esT = l => /^\s*\|.*\|/.test(l);
  /* ficha de una teoría (v0.43-b2): «**📏 Regla**» y «**⚠️ Error típico**», cada una con lo que lleva debajo (listas, o un párrafo), van en su recuadro. Es solo dibujo: el texto no cambia */
  const FICHA = l => { const m = /^\s*(?:#{1,6}\s+)?\*{0,2}\s*(📏|⚠️?)\s*([^*|]{2,40}?)\s*:?\s*\*{0,2}\s*$/u.exec(l); return !m ? "" : m[1] === "📏" ? "regla" : /^(error|errores|tüüpili|viga|vead|typical|common|mistake|типичн|ошибк)/i.test(m[2]) ? "error" : ""; };
  /* trozos de la ficha: {regla:[líneas], error:[líneas]} y las demás líneas en su sitio */
  function bloques(txt) {
    const L = String(txt || "").replace(/\r/g, "").split("\n"), out = []; let i = 0; const li = l => /^\s*(?:[-•*]|\d{1,2}[.)])\s+/.test(l);
    while (i < L.length) {
      const f = FICHA(L[i]); if (!f) { if (!out.length || out[out.length - 1].f) out.push({ f: "", L: [] }); out[out.length - 1].L.push(L[i++]); continue; }
      const b = { f, tit: L[i++].replace(/^\s*#{1,6}\s+/, "").replace(/\*\*/g, "").trim(), L: [] }; while (i < L.length && !L[i].trim()) i++;
      if (i < L.length && li(L[i])) while (i < L.length && (li(L[i]) || (!L[i].trim() && li(L[i + 1] || "")))) b.L.push(L[i++]); else while (i < L.length && L[i].trim() && !FICHA(L[i])) b.L.push(L[i++]);
      out.push(b);
    }
    return out;
  }
  const caja = b => `<div class="teoficha ${b.f}"><b class="teofit">${esc(b.tit)}</b>${mdL(b.L)}</div>`;
  const md = txt => bloques(txt).map(b => b.f ? caja(b) : mdL(b.L)).join("");
  /* solo los recuadros (📖 Ver la regla); "" si esa teoría no los tiene */
  const reglaDe = txt => { const B = bloques(txt).filter(b => b.f); return B.some(b => b.f === "regla") ? B.map(caja).join("") : ""; };
  function mdL(L) {
    const out = []; let i = 0, p = [];
    const suelta = () => { if (p.length) { out.push("<p>" + p.map(inl).join("<br>") + "</p>"); p = []; } };
    while (i < L.length) {
      const l = L[i];
      if (esT(l)) { suelta(); const R = []; while (i < L.length && esT(L[i])) R.push(L[i++]); const cab = R.length > 1 && sepT(R[1]), F = R.filter((x, k) => !(k === 1 && cab)).map(celdas);
        out.push(`<div class="teotab"><table>${F.map((c, k) => "<tr>" + c.map(x => k === 0 && cab ? `<th>${inl(x)}</th>` : `<td>${inl(x)}</td>`).join("") + "</tr>").join("")}</table></div>`); continue; }
      const li = /^\s*(?:([-•*])|(\d{1,2})[.)])\s+(.*)$/.exec(l);
      if (li) { suelta(); const ol = !li[1], it = [], n0 = +li[2] || 1; while (i < L.length) { const m = /^\s*(?:([-•*])|(\d{1,2})[.)])\s+(.*)$/.exec(L[i]); if (!m || !m[1] !== ol) break; it.push(m[3]); i++; } out.push(`<${ol ? `ol start="${n0}"` : "ul"}>${it.map(x => `<li>${inl(x)}</li>`).join("")}</${ol ? "ol" : "ul"}>`); continue; }
      const h = /^\s*#{1,6}\s+(.+?)\s*#*$/.exec(l); if (h) { suelta(); out.push(`<h3>${inl(h[1])}</h3>`); i++; continue; }
      if (l.trim()) p.push(l.trim()); else suelta(); i++;
    }
    suelta(); return out.join("");
  }
  /* para traducir sin perder el formato: trozos(texto) → {L: líneas, T: [frases]} · une(L, traducciones) → texto */
  function trozos(txt) {
    const T = [], uno = s => { const x = s.trim(); if (!/\p{L}{2}/u.test(x)) return [s]; T.push(x); return [{ i: T.length - 1 }]; },
      pon = s => s.length < 240 ? uno(s) : s.split(/(?<=[.!?…])\s+/).flatMap((x, k) => k ? [" ", ...uno(x)] : uno(x));                         // el traductor no admite trozos muy largos
    const L = String(txt || "").replace(/\r/g, "").split("\n").map(l => { if (!l.trim() || sepT(l)) return [l]; if (esT(l)) return ["| ", ...celdas(l).flatMap((c, k) => k ? [" | ", ...pon(c)] : pon(c)), " |"]; const m = /^(\s*(?:[-•*]|\d{1,2}[.)]|#{1,6})\s+)?(.*)$/.exec(l); return [m[1] || "", ...pon(m[2])]; });
    return { L, T };
  }
  const une = (L, R) => L.map(p => p.map(x => typeof x === "string" ? x : parN(R[x.i] || "")).join("")).join("\n"), parN = s => { s = String(s).replace(/\|/g, "/"); return (s.match(/\*\*/g) || []).length % 2 ? s.replace(/\*\*/g, "") : s; };

  /* plantilla del currículo de TK: los 6 temas oficiales de cada curso */
  const TEMAS = [["Yo y los demás", "🧑‍🤝‍🧑", "#f4a261"], ["Mi casa y mi entorno", "🏠", "#2ec4b6"], ["Mi tierra: Estonia", "🇪🇪", "#4d96ff"],
    ["Los países y su cultura", "🌎", "#e76f51"], ["Vida cotidiana, estudios y trabajo", "🏫", "#9b5de5"], ["Tiempo libre y medios", "🎮", "#ffd166"]];

  /* 🏁 Prueba (hasta el nivel k; el nivel k pesa más) y 👹 jefe (N3–N4, si faltan se completa con N2 y N1). Mezcla etapas y ordena por nivel. node = el paso (de dónde salen las preguntas) */
  function pickMix(list, n) {           // reparte entre etapas por turnos
    const by = {}; shuffle(list).forEach(x => (by[x.sub] = by[x.sub] || []).push(x)); const keys = shuffle(Object.keys(by)), out = [];
    while (out.length < n && keys.some(k => by[k].length)) keys.forEach(k => { if (out.length < n && by[k].length) out.push(by[k].shift()); });
    return out;
  }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function testItems(w, k, n, node) {
    const bk = bank(w, node), main = pickMix(bk[k] || [], Math.ceil(n * (k === 1 ? 1 : 0.4)));
    let rest = []; for (let l = k - 1; l >= 1; l--) rest = rest.concat(bk[l]); rest = pickMix(rest, n - main.length);
    let all = main.concat(rest); if (all.length < n) all = all.concat(pickMix((bk[k] || []).filter(x => !all.includes(x)), n - all.length));
    return all.map(x => JSON.parse(JSON.stringify(x.q))).sort((a, b) => lvOf(a) - lvOf(b));
  }
  /* 👹 jefe (v0.43-b2): 20 preguntas de fácil a difícil, 6 (N1–N2) + 8 (N2–N3) + 6 (N3–N4), sin repetir. Si faltan de un nivel, del más cercano.
     mas = preguntas de reserva detrás, de las difíciles (Tenis y Flota pueden pasar de 20). El rival acierta más en cada tramo. */
  const JEFE = { n: 20, tr: [6, 8, 6], tope: 24, rival: { easy: [.4, .5, .6], mid: [.5, .6, .7], hard: [.6, .7, .8] } };
  const tramos = n => { if (n >= JEFE.n) return JEFE.tr.slice(); const a = Math.round(n * .3); return [a, Math.max(0, n - 2 * a), a]; };
  const tramoDe = (i, T) => i < T[0] ? 0 : i < T[0] + T[1] ? 1 : 2;
  function bossItems(w, node, mas = 0) {
    const bk = bank(w, node), usa = new Set(), k = x => keyOf(x.q), libres = L => { const v = new Set(); return L.flatMap(l => bk[l]).filter(x => { const y = k(x); if (usa.has(y) || v.has(y)) return false; v.add(y); return true; }); },
      vale = x => !node || node.mode === "test" || x.q.t !== "pairs", coge = (L, n) => { const r = pickMix(libres(L).filter(vale), n); r.forEach(x => usa.add(k(x))); return r; };
    const G = [coge([1, 2], JEFE.tr[0]), [], coge([3, 4], JEFE.tr[2])]; G[1] = coge([2, 3], JEFE.tr[1]);
    [[0, [[3], [4]]], [2, [[2], [1]]], [1, [[1, 4]]]].forEach(([g, C]) => C.forEach(L => { const f = JEFE.tr[g] - G[g].length; if (f > 0) G[g].push(...coge(L, f)); }));
    const copia = x => JSON.parse(JSON.stringify(x.q)), out = G.flat().map(copia).sort((a, b) => lvOf(a) - lvOf(b));      // ordenadas, los tramos salen solos: las 6 más fáciles, 8 en medio y las 6 más difíciles
    if (mas > 0) { let r = coge([3, 4], mas); if (r.length < mas) r = r.concat(coge([2], mas - r.length)); if (r.length < mas) r = r.concat(coge([1], mas - r.length)); out.push(...r.map(copia)); }
    return out;
  }
  /* partidos contra el jefe, sin pantalla (js/story-lesson.js los pinta; pruebas/test-43b2-core.js los simula). pregunta(…, k) → true | false | null (se ha salido); k = nº de pregunta del alumno
     Tenis: a 2 juegos, tope de 24 preguntas; al tope gana quien va por delante. Flota: 6×6, 2 disparos por acierto, para los dos. El rival acierta según el tramo en el que va el alumno. */
  const rivalOk = (k, lvl, rnd) => rnd() < (JEFE.rival[lvl] || JEFE.rival.easy)[tramoDe(k, JEFE.tr)];
  async function jefeTenis(TN, o) {
    const rnd = o.rnd || Math.random, s = TN.init("g2", rnd() < 0.5 ? 1 : 0); let k = 0;
    while (s.win === null) {
      const nx = TN.next(s); if (nx.who === 1) { TN.apply(s, nx, rivalOk(k, o.lvl, rnd), 1500); continue; }
      if (k >= JEFE.tope) break; const t0 = Date.now(), ok = await o.pregunta(s, nx, k++); if (ok == null) return null; TN.apply(s, nx, !!ok, Date.now() - t0);
    }
    const w = s.win !== null ? s.win : TN.leader(s); return { win: w !== 1, final: TN.finalStr(s) + (s.win === null ? ` (${TN.ptsStr(s, 0)}–${TN.ptsStr(s, 1)})` : ""), n: k, tope: s.win === null };
  }
  async function jefeFlota(FL, o) {
    const rnd = o.rnd || Math.random, size = 6, tot = FL.lensOf(size).length, m = { a: "me", b: "bot", at: 1, st: 1, fl: { size, rep: false, pw: false, nt: false, first: rnd() < 0.5 ? 1 : 0, lv: FL.mkLevels(300), pool: {} } };
    const F = [FL.randomFleet(size, false, rnd), FL.randomFleet(size, false, rnd)], fr = []; let k = 0; const R = () => FL.replay(m, fr, Infinity);
    for (;;) {
      const r = R(); if (r.win !== null) return { win: r.win === 0, final: `⚓ ${tot - r.sunk[0].length} – ${tot - r.sunk[1].length}`, n: k };
      const w = r.nx.who, x = { by: w, k: r.nx.k, ok: 0, at: Date.now() }; let c = [];
      if (w === 1) { if (rivalOk(k, o.lvl, rnd)) { const rec = new Map(r.rec[0]); for (let i = 0; i < 2; i++) { const z = FL.botShot(size, o.lvl === "hard" ? "hard" : "med", rec, r.sunk[0], rnd); if (z >= 0) { c.push(z); rec.set(z, 0); } } } }
      else { const ok = await o.pregunta(r, F[0], k++); if (ok == null) return null; if (ok) { c = await o.dispara(R(), F[0], Math.min(2, size * size - r.rec[1].size)); if (!c) return null; } }
      if (c.length) { const y = FL.resolve(size, F[1 - w], r.rec[1 - w], c); x.ok = 1; x.c = y.c; x.r = y.r; if (y.sk.length) x.sk = y.sk; }
      fr.push(x); if (o.tras && await o.tras(x, R(), F[0]) === null) return null;
    }
  }
  /* 📖 Ver la regla: la teoría que explica una pregunta. Solo las consultables aquí (con) y con recuadro de regla: la de su punto, si lo tiene; si no, la de su subetapa */
  function reglaDeQ(w, node) {
    const dur = node && (node.k === "test" || node.k === "boss") ? 2 : 1, L = vals(w && w.et).map(e => ({ T: e.nodes.filter(n => n.k === "teo" && n.con >= dur && reglaDe(n.text)), K: new Set(e.nodes.flatMap(n => vals(n.items).filter(q => q && q.t).map(keyOf))), aqui: !!node && e.nodes.some(n => n.id === node.id) }));
    return q => { const k = keyOf(q), e = L.find(x => x.aqui && x.K.has(k)) || L.find(x => x.K.has(k)); return (q.pt && [...(e ? e.T : []), ...L.flatMap(x => x.T)].find(n => vals(n.pt).includes(q.pt))) || (e && e.T[0]) || null; };
  }
  const starsOf = (pct, st) => (pct >= st[2] ? 3 : pct >= st[1] ? 2 : pct >= st[0] ? 1 : 0);
  const allItems = w => vals(w.et).flatMap(e => e.nodes.flatMap(n => vals(n.items).filter(q => q && !(q.tipo && !q.t))));      // sin las de los Sets (18B)
  const nodos = w => vals(w.et).flatMap(e => e.nodes);

  return { TILDES, esTilde, QX, JEFE, tramos, tramoDe, jefeTenis, jefeFlota, reglaDeQ, escrita, escribir, sinTeoria, altFuera, reglaDe, punto, huella, compara, aplica, nk, testItems, bossItems, starsOf, allItems, nodos, SUBS, SUBICO, BASE_ET, MAX_ET, KINDS, GAMES, BOSS, QT, QORDER, COLORS, DRAW, TEMAS, TRAD, colorKey, lvOf, lvAuto, need, vale, falla, reserva, normQ, normNode, normEt, normWorld, normCfg, CFG0, FINAL0, normLives,
    esW2, blOk, plantilla, newIds, nuevosIds, textosDe, gameWords, convierte, keyOf, opcional, cuentan, hecho, marca, superada, terminada, etAbierta, pasoAbierto, etIds, avance, jefes, sellos, hwStat, cromos, leeMin, md, trozos, une,
    subOrder, bank, levels, genVocab, subWords, parse, fromJSON, toJSON, storyJSON, OBJS, escOk, gapsOf, hasGap, vals, list, rid };
})();
