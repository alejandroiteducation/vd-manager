// VD Manager · 14.0 · migración y adaptador de sets (js/sets.js) con una base de datos en memoria, sin navegador.   node test-sets.js [../vdmanager]
"use strict";
const path = require("path"), fs = require("fs");
const APP = process.argv[2] || path.join(__dirname, "..", "vdmanager");
const file = f => { const a = path.resolve(APP, "js", f); return fs.existsSync(a) ? a : path.join(__dirname, "..", "js", f); };
global.window = { QM: require(file("preguntas.js")) };
eval(fs.readFileSync(file("sets.js"), "utf8"));
const SETS = window.VDSets, QM = window.QM;
let ok = 0, bad = 0;
const check = (id, cond, msg) => { if (cond) { ok++; console.log("PASS " + id + " " + msg); } else { bad++; console.log("FAIL " + id + " " + msg); } };
const tick = () => new Promise(r => setTimeout(r, 5));

/* base de datos en memoria con la misma interfaz que makeDemo() */
function memDB() {
  let t = {}; const ls = new Set(), log = [];
  const segs = p => String(p).split("/").filter(Boolean);
  const getAt = (o, p) => segs(p).reduce((x, k) => x == null ? null : (x[k] === undefined ? null : x[k]), o);
  function setAt(o, p, v) { const s = segs(p); if (!s.length) { t = v == null ? {} : JSON.parse(JSON.stringify(v)); return; } let x = o; for (let i = 0; i < s.length - 1; i++) { if (typeof x[s[i]] !== "object" || x[s[i]] === null) x[s[i]] = {}; x = x[s[i]]; }
    if (v === null || v === undefined) delete x[s[s.length - 1]]; else x[s[s.length - 1]] = JSON.parse(JSON.stringify(v)); prune(t); }
  function prune(o) { if (!o || typeof o !== "object") return; for (const k of Object.keys(o)) { prune(o[k]); if (o[k] && typeof o[k] === "object" && !Object.keys(o[k]).length) delete o[k]; } }
  const fire = () => ls.forEach(l => { const j = JSON.stringify(getAt(t, l.p)); if (j !== l.last) { l.last = j; l.cb(JSON.parse(j)); } });
  const chkUndef = v => { if (JSON.stringify(v, (k, x) => x === undefined ? "__UNDEF__" : x).includes("__UNDEF__")) throw new Error("undefined en la escritura"); };
  return {
    demo: true, log, dump: () => JSON.parse(JSON.stringify(t)), load: d => { t = JSON.parse(JSON.stringify(d)); fire(); },
    get: async p => { const v = getAt(t, p); return v == null ? null : JSON.parse(JSON.stringify(v)); },
    set: async (p, v) => { chkUndef(v); log.push(["set", p]); setAt(t, p, v); fire(); },
    update: async (p, v) => { chkUndef(v); for (const k in v) { log.push(["update", (p ? p + "/" : "") + k]); setAt(t, (p ? p + "/" : "") + k, v[k]); } fire(); },
    remove: async p => { log.push(["remove", p]); setAt(t, p, null); fire(); },
    on: (p, cb) => { const l = { p, cb, last: undefined }; ls.add(l); setTimeout(fire, 0); return () => ls.delete(l); },
    now: () => Date.now()
  };
}

/* datos antiguos de prueba (forma de la v0.33) */
const U = "teachers/prof1";
const OLD = {
  banks: {
    b1: { name: "Animales", desc: "de la granja", cat: "c1", folder: "f1", n: 3, nw: 2, nq: 1, cover: "i1", createdAt: 100, updatedAt: 200, share: "SHR123" },
    b2: { name: "Vacío", n: 0, createdAt: 100, updatedAt: 150 }
  },
  cards: {
    b1: { k1: { type: "word", es: "perro", art: "el", syl: "pe-rro", et: "koer", img: "i1", pos: 0, tm: 20 },
          k2: { type: "word", es: "gato", imgM: true, pos: 1 },
          k3: { type: "q", q: "¿Qué animal ladra?", a: "el perro", alt: "perro", w1: "el gato", qet: "Kes haugub?", exp: "guau", pos: 2 } },
    zz: { k9: { type: "word", es: "huérfana" } }
  },
  bankfolders: { f1: { name: "7.º", parent: "", order: 1 } },
  ex: { e1: { name: "Sopa de animales", tpl: "sopa", style: "aula", lang: "es", items: [{ a: "perro" }, { a: "gato" }], opts: { acc: true }, createdAt: 10, updatedAt: 20, com: "C1" } },
  library: {
    p1: { type: "pz", name: "Parejas viejas", parent: "L1", order: 2, cfg: { kind: "pairs", banks: ["b1"], n: 6 }, pub: "PUBPZ1", pubAt: 30, pubAt0: 30, createdAt: 5, updatedAt: 30 },
    L1: { type: "folder", name: "Carpeta enlaces", order: 0 },
    a1: { type: "act", name: "Classic guardado", cfg: { banks: ["b1"], game: "classic" } },
    lk: { type: "link", name: "Escape room", url: "https://example.com" }
  },
  stats: { b1: { "w|perro": { n: 4, ok: 3 } } },
  trash: { t1: { kind: "bank", name: "Viejo" } }
};

(async () => {
  const db = memDB(); db.load({ teachers: { prof1: JSON.parse(JSON.stringify(OLD)) } });
  const W = SETS.wrap(db);
  check("A0", SETS.mode() === "off" && (await W.get(U + "/banks/b1")).name === "Animales", "antes de arrancar: el adaptador no toca nada");

  // ---------- A · migración ----------
  const r = await SETS.boot("prof1", "0.34");
  const D = db.dump().teachers.prof1;
  check("A1", r.mode === "new" && r.fresh && SETS.mode() === "new", "migración automática al arrancar");
  check("A2", D.bak && Object.keys(D.bak).length === 1 && JSON.stringify(Object.values(D.bak)[0].banks) === JSON.stringify(OLD.banks) && Object.values(D.bak)[0].library.L1, "copia de seguridad en bak/ con todo lo antiguo (también la library)");
  check("A3", JSON.stringify(D.banks) === JSON.stringify(OLD.banks) && JSON.stringify(D.cards) === JSON.stringify(OLD.cards) && JSON.stringify(D.ex) === JSON.stringify(OLD.ex) && JSON.stringify(D.library) === JSON.stringify(OLD.library), "lo antiguo queda intacto");
  check("A4", D.sets.b1.motor === "q" && D.sets.b1.titulo === "Animales" && D.sets.b1.carpeta === "f1" && D.sets.b1.portada === "i1" && D.sets.b1.creacion === "manual" && D.sets.b1.tipo === "elegir", "Actividad → set manual (mismo id, título, carpeta, portada)");
  check("A5", D.setq.b1.k1.tipo === "auto" && D.setq.b1.k1.palabra.et === "koer" && D.setq.b1.k3.tipo === "elegir" && D.setq.b1.k3.correcta.join() === "el perro,perro" && D.setq.b1.k1.tiempo === 20, "fichas → preguntas del modelo único (palabra = «auto», pregunta = «Elegir»)");
  check("A6", D.sets.e1.motor === "ex" && D.sets.e1.creacion === "sopa" && D.sets.e1.n === 2 && D.setx.e1.items.length === 2 && D.sets.e1.com === "C1", "Ejercicio → set plantilla «sopa» con su contenido");
  check("A7", D.sets.p1.motor === "pz" && D.sets.p1.creacion === "parejas" && D.sets.p1.pub === "PUBPZ1" && D.setx.p1.cfg.kind === "pairs" && !D.sets.L1 && !D.sets.a1, "Parejas antiguas → set plantilla (con su enlace publicado); carpetas, guardadas y enlaces se quedan en library");
  check("A8", JSON.stringify(D.setfolders) === JSON.stringify(OLD.bankfolders) && D.mig14.ok && D.mig14.n.q === 2 && D.mig14.n.ex === 1 && D.mig14.n.pz === 1 && D.mig14.n.preguntas === 3, "carpetas copiadas y resumen en mig14");
  check("A9", r.rep.huerfanas === 1 && !D.sets.zz, "fichas sin actividad (basura antigua): no se migran, se cuentan");

  // ---------- B · lectura con la forma antigua ----------
  const banks = await W.get(U + "/banks");
  check("B1", banks.b1.name === "Animales" && banks.b1.folder === "f1" && banks.b1.cover === "i1" && banks.b1.share === "SHR123" && !banks.e1, "get banks: forma antigua, solo sets manuales");
  const cards = await W.get(U + "/cards/b1");
  check("B2", Object.keys(cards).length === 3 && ["k1", "k2", "k3"].every(k => QM.igualLegacy(cards[k], OLD.cards.b1[k])), "get cards/{set}: las fichas tal cual eran");
  check("B3", (await W.get(U + "/banks/b1/name")) === "Animales" && (await W.get(U + "/cards/b1/k1")).es === "perro", "get de un campo y de una ficha");
  const ex = await W.get(U + "/ex");
  check("B4", ex.e1.name === "Sopa de animales" && ex.e1.tpl === "sopa" && ex.e1.items.length === 2 && ex.e1.com === "C1" && !("motor" in ex.e1), "get ex: el ejercicio tal cual");
  const lib = await W.get(U + "/library");
  check("B5", lib.p1.type === "pz" && lib.p1.name === "Parejas viejas" && lib.p1.cfg.kind === "pairs" && lib.L1 && lib.a1 && lib.lk, "get library: carpetas/guardadas/enlaces de library + plantillas antiguas desde sets");
  check("B6", (await W.get(U + "/stats/b1"))["w|perro"].n === 4 && (await W.get(U + "/bankfolders/f1")).name === "7.º", "rutas no migradas (stats) siguen igual; bankfolders → setfolders");
  let all = await W.get(U + "/cards"); check("B7", Object.keys(all).join() === "b1", "get cards (todas): solo de sets manuales");

  // ---------- C · escritura con la forma antigua ----------
  db.log.length = 0;
  await W.update(U + "/banks/b1", { name: "Animales 2", folder: "", updatedAt: 300 });
  let h = (await db.get(U + "/sets/b1")); check("C1", h.titulo === "Animales 2" && !h.carpeta && h.motor === "q", "update banks/{id}: renombra campos (name→titulo, folder→carpeta)");
  await W.set(U + "/cards/b1", { k1: { type: "word", es: "perro", et: "koer", pos: 0 }, k4: { type: "q", q: "¿2+2?", a: "4", pos: 1 } });
  let q = await db.get(U + "/setq/b1"); check("C2", Object.keys(q).sort().join() === "k1,k4" && q.k4.tipo === "elegir" && q.k1.tipo === "auto", "set cards/{id}: guarda en el modelo nuevo y quita las que ya no están");
  // pregunta de tipo nuevo (14C) + guardado desde el editor antiguo: no se pierde
  await db.set(U + "/setq/b1/n1", { tipo: "ordena", texto: "Yo tengo dolor_de_cabeza", pos: 9 });
  await db.update(U + "/setq/b1/k4", { puntos: "jefe", tildes: "exigir" });
  const legacy = await W.get(U + "/cards/b1");
  check("C3", !legacy.n1 && Object.keys(legacy).length === 2, "tipos nuevos: el editor antiguo no los ve");
  await W.set(U + "/cards/b1", legacy);
  q = await db.get(U + "/setq/b1"); check("C4", q.n1 && q.n1.tipo === "ordena" && q.k4.puntos === "jefe" && q.k4.tildes === "exigir", "…y al guardar desde el editor antiguo no se pierden (ni la pregunta nueva ni los campos nuevos)");
  await W.update(U + "/cards/b1/k1", { img: "i7", imgM: true });
  q = await db.get(U + "/setq/b1/k1"); check("C5", q.media.img === "i7" && q.media.imgM && q.palabra.es === "perro", "update de una ficha (p. ej. cambiar la imagen)");
  await W.update(U + "/cards/b1/k1", { img: null, imgM: null });
  q = await db.get(U + "/setq/b1/k1"); check("C6", !q.media && q.palabra.es === "perro", "update con null quita los campos (borrar una imagen de la biblioteca)");
  await W.update(U + "/cards/b1", { k5: { type: "word", es: "vaca", pos: 5 } });
  check("C7", (await db.get(U + "/setq/b1/k5")).palabra.es === "vaca" && (await db.get(U + "/setq/b1/k1")), "update cards/{id} con fichas nuevas (añadir de la Biblioteca)");
  await W.set(U + "/banks/nb", { name: "Nuevo", n: 0, folder: "f1", createdAt: 1, updatedAt: 1 });
  h = await db.get(U + "/sets/nb"); check("C8", h && h.titulo === "Nuevo" && h.carpeta === "f1" && h.motor === "q" && h.creacion === "manual", "set banks/{nuevo}: crea un set manual");
  await W.remove(U + "/banks/nb"); await W.remove(U + "/cards/nb");
  check("C9", !(await db.get(U + "/sets/nb")), "remove banks/{id}");
  await W.set(U + "/ex/e2", { name: "Ruleta", tpl: "rueda", items: [{ a: "x" }], createdAt: 1, updatedAt: 1 });
  check("C10", (await db.get(U + "/sets/e2")).creacion === "rueda" && (await db.get(U + "/setx/e2")).items.length === 1 && (await db.get(U + "/sets/e2")).n === 1, "set ex/{nuevo}: set plantilla");
  await W.update(U + "/ex/e1", { com: "C2", fav: true });
  check("C11", (await db.get(U + "/sets/e1")).com === "C2" && (await db.get(U + "/sets/e1")).fav === true, "update ex/{id}: cabecera");
  await W.set(U + "/ex/e1", { ...(await W.get(U + "/ex/e1")), fav: undefined, name: "Sopa 2" });
  check("C12", (await db.get(U + "/sets/e1")).fav === true && (await db.get(U + "/sets/e1")).titulo === "Sopa 2", "set ex/{id} completo conserva ⭐");
  await W.update(U + "/library/p1", { name: "Parejas renombradas", pub: null, pubAt: null });
  h = await db.get(U + "/sets/p1"); check("C13", h.titulo === "Parejas renombradas" && !h.pub && (await db.get(U + "/library/p1")).name === "Parejas viejas", "update library/{pz}: va al set (el antiguo sigue congelado)");
  await W.update(U + "/library", { "p1/parent": null, "L1/order": 5, "a1/name": "Guardado 2" });
  check("C14", !(await db.get(U + "/sets/p1")).parent && (await db.get(U + "/library/L1")).order === 5 && (await db.get(U + "/library/a1")).name === "Guardado 2", "update library (varias): pz al set, el resto a library");
  await W.set(U + "/library/np", { type: "pz", name: "Sopa nueva", cfg: { kind: "ws" }, createdAt: 1, updatedAt: 1 });
  check("C15", (await db.get(U + "/sets/np")).creacion === "sopa" && !(await db.get(U + "/library/np")), "set library/{nuevo pz}: set plantilla, no library");
  await W.update(U + "/library", { np: null });
  check("C16", !(await db.get(U + "/sets/np")), "borrar un pz desde library (papelera de la biblioteca)");
  await W.update("", { [U + "/banks/b1/desc"]: "nueva", "rooms/x/y": 1 });
  check("C17", (await db.get(U + "/sets/b1")).desc === "nueva" && (await db.get("rooms/x/y")) === 1, "update multiruta desde la raíz");
  await W.set(U + "/bankfolders/f2", { name: "8.º" });
  await W.update(U + "/bankfolders/f1", { name: "7.º B" }); await W.update(U + "/bankfolders", { "f2/parent": "f1" });
  check("C18", (await db.get(U + "/setfolders/f2")).name === "8.º" && (await db.get(U + "/setfolders/f2")).parent === "f1" && (await db.get(U + "/setfolders/f1")).order === 1 && (await db.get(U + "/setfolders/f1")).name === "7.º B", "bankfolders → setfolders (set y update sin pisar el resto)");
  const oldTouched = db.log.filter(([, p]) => /teachers\/prof1\/(banks|cards|bankfolders|ex)(\/|$)/.test(p) || (/teachers\/prof1\/library\/(p1|np)/.test(p)));
  check("C19", oldTouched.length === 0, "vigilante: ninguna escritura llega a lo antiguo" + (oldTouched.length ? " · " + JSON.stringify(oldTouched.slice(0, 3)) : ""));
  let threw = false; try { await W.push(U + "/banks", {}); } catch (e) { threw = true; }
  check("C20", threw, "operación no prevista sobre una ruta antigua → error (no pasa en silencio)");

  // ---------- D · suscripciones ----------
  let gotB = null, gotL = null, gotE = null;
  const off1 = W.on(U + "/banks", v => gotB = v), off2 = W.on(U + "/library", v => gotL = v), off3 = W.on(U + "/ex", v => gotE = v);
  await tick(); await tick();
  check("D1", gotB && gotB.b1.name === "Animales 2" && !gotB.e1 && gotL && gotL.p1 && gotL.p1.type === "pz" && gotL.L1 && gotE && gotE.e2, "on banks/library/ex: forma antigua");
  await W.update(U + "/banks/b2", { name: "Ya no vacío" }); await tick(); await tick();
  check("D2", gotB.b2.name === "Ya no vacío", "on: se entera de los cambios");
  off1(); off2(); off3();

  // ---------- E · cambios tardíos de la v0.33 ----------
  const st0 = await db.get(U + "/mig14");
  await db.update(U + "/banks/b2", { name: "Cambiado en el móvil viejo", updatedAt: st0.sync + 1000 });
  await db.set(U + "/cards/b2", { m1: { type: "word", es: "caballo" } });
  await db.set(U + "/banks/b9", { name: "Creado en el móvil viejo", createdAt: st0.sync + 500, updatedAt: st0.sync + 500 });
  await db.update(U + "/sets/b2", { fav: true });
  const r2 = await SETS.boot("prof1", "0.34");
  check("E1", r2.mode === "new" && r2.late === 2 && (await db.get(U + "/sets/b2")).titulo === "Cambiado en el móvil viejo" && (await db.get(U + "/setq/b2/m1")).palabra.es === "caballo" && (await db.get(U + "/sets/b9")), "al abrir: se pasan los cambios hechos con la versión antigua");
  check("E2", (await db.get(U + "/sets/b2")).fav === true && (await db.get(U + "/mig14")).sync >= st0.sync + 1000, "…conservando ⭐ y sin volver a pasarlos");
  const r3 = await SETS.boot("prof1", "0.34"); check("E3", r3.late === 0, "segunda vez: nada que pasar");
  await db.set(U + "/banks/b10", { name: "Sembrado con fecha vieja", updatedAt: 1 }); await db.set(U + "/cards/b10", { z: { type: "word", es: "uno" } });
  await db.set(U + "/bankfolders/f9", { name: "Carpeta nueva", parent: "" });
  await W.remove(U + "/banks/b2"); await W.remove(U + "/cards/b2");
  const r3b = await SETS.boot("prof1", "0.34");
  check("E4", r3b.late === 1 && (await db.get(U + "/sets/b10")).titulo === "Sembrado con fecha vieja" && (await db.get(U + "/setq/b10/z")) && (await db.get(U + "/setfolders/f9")), "un set antiguo que no estaba (aunque tenga fecha vieja) se pasa, y sus carpetas nuevas también");
  check("E5", !(await db.get(U + "/sets/b2")), "lo borrado en el formato nuevo no vuelve desde lo antiguo");

  // ---------- F · deshacer y volver a migrar ----------
  await db.set(U + "/setq/b1/n2", { tipo: "dictado", texto: "estoy resfriado" });
  const u = await SETS.undo();
  const D2 = db.dump().teachers.prof1;
  check("F1", u.ok && SETS.mode() === "old" && D2.mig14.off && !D2.mig14.ok, "↩ Deshacer: vuelve al formato antiguo");
  check("F2", D2.banks.b1.name === "Animales 2" && D2.banks.b1.desc === "nueva" && !("motor" in D2.banks.b1) && D2.cards.b1.k5.es === "vaca" && D2.cards.b1.k4.q === "¿2+2?", "lo cambiado después de migrar pasa a lo antiguo");
  check("F3", D2.ex.e1.name === "Sopa 2" && D2.ex.e2.tpl === "rueda" && D2.library.p1.name === "Parejas renombradas" && D2.library.L1.order === 5, "plantillas y plantillas antiguas también");
  check("F4", u.skipped.length === 2 && D2.setq.b1.n1 && Object.keys(D2.bak).length === 2, "las preguntas de tipos nuevos se avisan y se quedan en sets · otra copia antes de deshacer");
  check("F5", (await W.get(U + "/banks/b1")).name === "Animales 2" && (await W.get(U + "/cards/b1/k5")).es === "vaca", "modo antiguo: el adaptador ya no traduce");
  const r4 = await SETS.boot("prof1", "0.34"); check("F6", r4.mode === "old" && r4.off, "tras deshacer, al abrir no migra solo");
  const r5 = await SETS.remigrate("0.34");
  check("F7", r5.mode === "new" && (await db.get(U + "/sets/b1")).titulo === "Animales 2" && (await db.get(U + "/setq/b1/k5")).palabra.es === "vaca", "volver a migrar (desde lo antiguo)");
  check("F8", r5.nuevas === 2 && (await db.get(U + "/setq/b1/n1")) && (await db.get(U + "/setq/b1/n2")).tipo === "dictado" && (await db.get(U + "/sets/b1/nx")) === 2 && db.dump().teachers.prof1.bak[u.bak2].setqNuevas.b1.n2,
    "14C: las preguntas de tipos nuevos vuelven a su set (no se pierden con Deshacer → Volver) y están en la copia de antes de deshacer");

  // ---------- G · comprobación que falla → no se queda a medias ----------
  const db2 = memDB(); db2.load({ teachers: { p2: { banks: { x: { name: "X", updatedAt: 1 } }, cards: { x: { c: { type: "word", es: "uno" } } } } } });
  SETS.wrap(db2); const realVerify = SETS._conv.verify;
  const orig = db2.update; db2.update = async (p, v) => { if (p === "" && v["teachers/p2/setq"]) { v = JSON.parse(JSON.stringify(v)); v["teachers/p2/setq"].x.c.palabra.es = "dos"; } return orig(p, v); };
  const r6 = await SETS.boot("p2", "0.34"), D3 = db2.dump().teachers.p2;
  check("G1", r6.mode === "old" && r6.error && r6.error.length === 1 && !D3.sets && !D3.setq && !D3.mig14 && D3.banks.x, "si lo copiado no cuadra con lo antiguo: se borra lo nuevo, sigue el formato antiguo y se avisa");
  db2.update = orig; const r7 = await SETS.boot("p2", "0.34");
  check("G2", r7.mode === "new" && db2.dump().teachers.p2.mig14.ok, "la siguiente vez lo vuelve a intentar");
  check("G3", typeof realVerify === "function", "verify disponible");

  // ---------- H · cuenta vacía ----------
  const db3 = memDB(); SETS.wrap(db3); const r8 = await SETS.boot("p3", "0.34"), D4 = db3.dump().teachers.p3;
  check("H1", r8.mode === "new" && r8.total === 0 && !D4.bak && D4.mig14.ok, "cuenta nueva: nada que copiar, sin copia de seguridad vacía");

  console.log(`\n${ok}/${ok + bad} correctas`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); console.log("FAIL excepción " + e.message); process.exit(1); });
