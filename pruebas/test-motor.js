// VD Manager · 14D (bloque 1) · motor común de los juegos y los deberes (js/motor.js) sin navegador.   node test-motor.js [../vdmanager]
//   A. Lo que se juega: los 14 tipos con la pieza común ({t:"vq"}), las 🎲 con el generador de siempre (QG), «Elegir» ya no se convierte en otra cosa.
//   B. Orden (aleatorio / en orden), «todas», vueltas, preguntas incompletas y 🎲 que no encajan con los tipos elegidos.
//   C. Tiempo y puntos de cada pregunta (×2, 👑 jefe = ×3; vacío = el del set; 0 = sin límite).
//   D. Tipos que admite cada juego (la ficha de «Elegir juego»).
//   E. Deberes: la respuesta guardada POR VALOR se vuelve a corregir con la clave (otro orden de opciones = misma nota); Relaciona con las parejas probadas.
//   F. Imágenes y audios que hay que copiar; cromos y estadística por pregunta.
"use strict";
const path = require("path");
const APP = process.argv[2] || path.join(__dirname, "..", "vdmanager");
const req = f => { try { return require(path.resolve(APP, "js", f)); } catch (e) { return require(path.join(__dirname, "..", "js", f)); } };
const QM = req("preguntas.js"); global.QM = QM;
const QG = req("qgen.js"); global.QG = QG;
const VQ = req("vq.js"); global.VQ = VQ;
const M = req("motor.js");
let ok = 0, bad = 0;
const check = (id, cond, msg, extra) => { if (cond) { ok++; console.log("PASS " + id + " " + msg); } else { bad++; console.log("FAIL " + id + " " + msg + (extra !== undefined ? " · " + JSON.stringify(extra).slice(0, 400) : "")); } };

const QS = [
  { id: "a1", tipo: "auto", palabra: { es: "perro", art: "el", et: "koer" }, media: { img: "im_perro" }, pos: 0, puntos: 2 },
  { id: "a2", tipo: "auto", palabra: { es: "gato", art: "el", et: "kass" }, pos: 1, tiempo: 0 },
  { id: "a3", tipo: "auto", palabra: { es: "vaca", art: "la", et: "lehm" }, pos: 2, otras: ["la vaca lechera"], compara: "contiene" },
  { id: "e1", tipo: "elegir", texto: "¿Qué animal ladra?", correcta: ["el perro"], incorrectas: ["el gato", "la vaca"], pos: 3, puntos: "jefe" },
  { id: "v1", tipo: "vf", texto: "El gato ladra", vf: false, pos: 4 },
  { id: "h1", tipo: "hueco", texto: "Yo [tengo] fiebre", pos: 5, tiempo: 30 },
  { id: "o1", tipo: "ordena", texto: "Yo tengo dolor_de_cabeza", pos: 6 },
  { id: "t1", tipo: "traduce", texto: "olen väsinud", correcta: ["estoy cansado/a"], idioma: "es", idioma_o: "et", pos: 7 },
  { id: "d1", tipo: "dictado", texto: "estoy resfriado", media: { aud: "au1" }, pos: 8 },
  { id: "c1", tipo: "clasifica", texto: "fiebre", grupo: "TENER", pos: 9 },
  { id: "r1", tipo: "relaciona", pares: [{ a: "perro", b: "koer" }, { a: "gato", b: "kass" }, { a: "vaca", b: "lehm" }], pos: 10, opciones: "imagen" },
  { id: "z1", tipo: "voz", texto: "Me duele la cabeza", pos: 11 },
  { id: "x1", tipo: "hueco", texto: "", pos: 12 }                                        // incompleta: no se juega
];
const SET = { id: "s1", name: "Mixto", tiempo: 20, grupos: ["TENER", "ESTAR"], qs: QS };
const TYPES = ["etes", "pick", "mean", "dict", "tf"];
const imgOf = w => ({ perro: "im_perro", gato: "im_gato", vaca: "im_vaca" })[String(w || "").replace(/^(el|la) /, "")] || "";
const build = o => M.construir(Object.assign({ sets: [SET], game: "classic", types: TYPES, n: 0, ord: "set", seed: "t", imgOf, hasImg: () => true }, o || {}));

/* A */
let r = build();
const byQ = Object.fromEntries(r.qs.map(q => [q.qid, q]));
check("A1", r.qs.length === 12, "Classic «todas»: las 12 preguntas que se pueden jugar (la incompleta no)", r.qs.map(q => q.qid));
check("A2", ["e1", "v1", "h1", "o1", "t1", "d1", "c1", "r1", "z1"].every(id => byQ[id] && byQ[id].t === "vq" && byQ[id].I.tipo === QS.find(q => q.id === id).tipo), "los tipos nuevos y «Elegir» van con la pieza común, con su tipo");
check("A3", ["a1", "a2", "a3"].every(id => byQ[id] && byQ[id].t !== "vq" && TYPES.includes(byQ[id].t)), "las 🎲 salen con el generador de siempre, con uno de los tipos elegidos", ["a1", "a2", "a3"].map(id => byQ[id] && byQ[id].t));
check("A4", byQ.e1.I.opts.length === 3 && byQ.e1.I.clave[0] === "el perro", "Elegir: sus opciones y su clave (no se convierte en «escribir» ni en V/F)");
check("A5", byQ.c1.I.grupos.join() === "TENER,ESTAR", "Clasifica: los grupos del set");
check("A6", r.qs.every(q => q.lbl), "cada elemento tiene etiqueta para los informes");
check("A7", ["e1", "t1", "z1"].every(id => VQ.corregir(byQ[id].I, id === "e1" ? "el perro" : id === "t1" ? "estoy cansada" : { heard: "me duele la cabeza" }).ok), "se corrigen con la clave (Elegir, Traduce con género, Voz)");
/* B */
const ids = x => x.qs.map(q => q.qid).join(",");
check("B1", ids(build()) === "a1,a2,a3,e1,v1,h1,o1,t1,d1,c1,r1,z1", "en orden: el del set (pos)");
const rr = build({ ord: "rand", seed: "otra" });
check("B2", rr.qs.length === 12 && ids(rr) !== ids(build()) && [...rr.qs.map(q => q.qid)].sort().join() === [...build().qs.map(q => q.qid)].sort().join(), "aleatorio: las mismas preguntas en otro orden", ids(rr));
check("B3", ids(build({ ord: "rand", seed: "s" })) === ids(build({ ord: "rand", seed: "s" })), "misma semilla = mismo orden (las mismas instancias para todos)");
const r5 = build({ n: 5 });
check("B4", r5.qs.length === 5 && ids(r5) === "a1,a2,a3,e1,v1", "nº de preguntas: las primeras N en orden");
const r30 = build({ n: 30, ord: "rand", seed: "v" });
check("B5", r30.qs.length === 30 && new Set(r30.qs.map(q => q.qid)).size === 12, "si se piden más de las que hay: más vueltas (todas salen)");
check("B6", r30.qs.every((q, i) => i === 0 || q.qid !== r30.qs[i - 1].qid), "en las vueltas no se repite una pregunta seguida");
const sinTipo = build({ types: ["ipick"] });                  // solo «imagen → elegir»: gato no tiene imagen propia… pero imgOf se la da; vaca también
check("B7", sinTipo.qs.filter(q => q.t !== "vq").every(q => q.t === "ipick"), "las 🎲 solo con los tipos elegidos");
const noImg = build({ types: ["ipick"], imgOf: () => "", sets: [Object.assign({}, SET, { qs: QS.map(q => q.tipo === "auto" ? Object.assign({}, q, { media: {} }) : q) })] });
check("B8", noImg.sinTipo === 3 && noImg.qs.every(q => q.t === "vq"), "🎲 que no encajan con ningún tipo elegido: no salen y se cuentan (sinTipo)", noImg.sinTipo);
check("B9", r.salta.hueco === 1, "la incompleta se cuenta como no usada", r.salta);
/* C */
check("C1", byQ.a1.pt === 2 && byQ.e1.pt === 3 && !byQ.v1.pt, "puntos: ×2 y 👑 jefe = ×3; normal sin marca");
check("C2", byQ.h1.tm === 30 && byQ.v1.tm === 20 && !byQ.a2.tm, "tiempo: el suyo (30) · vacío = el del set (20) · 0 = sin límite");
check("C3", !build({ sets: [Object.assign({}, SET, { tiempo: undefined })] }).qs.find(q => q.qid === "v1").tm, "set sin tiempo y pregunta sin tiempo: sin límite");
check("C4", M.mult({ puntos: "jefe" }) === 3 && M.mult({ puntos: 2 }) === 2 && M.mult({}) === 1 && M.tiempoDe({ tiempo: 0 }, { tiempo: 20 }) === 0 && M.tiempoDe({}, { tiempo: 25 }) === 25, "mult y tiempoDe");
const a3 = byQ.a3;
check("C5", a3.cm === "c" && (!a3.al || a3.al.includes("la vaca lechera") || !["wr", "hu"].includes(QG.TYPES[a3.t].k)), "🎲 con «Contiene» y otras válidas: pasan a la pregunta del juego");
const w3 = M.construir({ sets: [{ id: "s", name: "s", qs: [QS[2]] }], game: "classic", types: ["etes"], n: 1, ord: "set" }).qs[0];
check("C6", w3.t === "etes" && QG.check(w3, "vaca") && QG.check(w3, "es la vaca lechera") && QG.check(w3, "la vaca lechera") && !QG.check(w3, "toro"), "🎲 Traduce (etes) con otras válidas y «Contiene»", w3);
/* D · bloque 2: todos los tipos en todos los juegos salvo 🗣 Voz en los duelos (Tenis, Flota, Pizarra-Tenis), con el motivo; las incompletas se cuentan */
const sum = M.resumen(QS, "tenis"), cl = M.resumen(QS, "classic");
check("D1", cl.usa === 12 && cl.salta.hueco === 1 && cl.por.hueco === "incompleta" && !cl.salta.voz && M.resumen(QS, "ruleta").usa === 12 && M.resumen(QS, "board").usa === 12, "Classic, Ruleta y Pizarra: todos los tipos (la incompleta se cuenta y dice por qué)", cl);
check("D2", sum.usa === 11 && sum.salta.voz === 1 && sum.por.voz === "duelo" && !sum.salta.relaciona && !sum.salta.ordena && !sum.salta.auto && M.resumen(QS, "flota").usa === 11, "Tenis y Flota: todo salvo 🗣 Voz («en un duelo no vale»)", sum);
check("D3", ["classic", "ruleta", "tenis", "flota", "board"].every(M.usaMotor), "usan el motor común: Classic, Ruleta, Tenis, Flota y Pizarra");
const rt = M.construir({ sets: [SET], game: "tenis", types: TYPES, n: 0, ord: "set" });
check("D4", rt.qs.every(q => q.t !== "vq" || q.I.tipo !== "voz") && rt.qs.some(q => q.t === "vq" && q.I.tipo === "relaciona") && rt.salta.voz === 1, "un juego que no admite un tipo se lo salta (Tenis: la Voz)");
check("D5", JSON.stringify(M.noUsa({ tipo: "voz" })) === JSON.stringify([{ g: "tenis", why: "duelo" }, { g: "flota", why: "duelo" }, { g: "futbol", why: "duelo" }, { g: "basket", why: "duelo" }]) && M.noUsa({ tipo: "relaciona" }).length === 0 && M.porque("boardtenis", "voz") === "duelo" && M.porque("board", "voz") === null, "el editor sabe dónde no se usa cada pregunta y por qué (noUsa, porque)");
/* G · bloque 2: duelos (Tenis, Flota, Pizarra-Tenis, deberes de libre elección): nivel (D3), tiempo mínimo (D2), tiempo del golpe */
global.TN = req("tenis.js");
const tq = M.construir({ sets: [SET], game: "tenis", types: TYPES, n: 0, ord: "set", seed: "t", imgOf, hasImg: () => true, statOf: (sid, ck) => ck === "x:v1" ? { n: 20, ok: 2 } : ck === "x:t1" ? { n: 20, ok: 19 } : null, audDur: id => id === "au1" ? 9 : 0 });
const bq = Object.fromEntries(tq.qs.map(q => [q.qid, q]));
check("G1", bq.v1.dl === 2 && bq.e1.dl === 2 && bq.r1.dl === 3 && bq.o1.dl === 3 && bq.h1.dl === 4 && bq.d1.dl === 5 && bq.t1.dl === 3, "nivel = el del tipo ±1 por el % de aciertos (V/F con 10 % sube a D2; Traduce con 95 % baja a D3)", Object.fromEntries(tq.qs.map(q => [q.qid, q.dl])));
check("G2", bq.a1.dl === TN.DT[bq.a1.t], "las 🎲 con el nivel de su forma", [bq.a1.t, bq.a1.dl]);
check("G3", bq.r1.tmin === 9 && bq.o1.tmin === 2 * 3 + 2 && bq.d1.tmin === 8 + 2 + 9 && !bq.v1.tmin, "tiempo mínimo por tamaño: 3 s por pareja, 2 s por ficha, dictado = 8 + palabras + su audio", { r: bq.r1.tmin, o: bq.o1.tmin, d: bq.d1.tmin });
check("G4", !bq.h1.tm && bq.h1.tq === 30 && bq.e1.tq === 20, "en los duelos el tiempo de la pregunta pasa a tq («el de cada pregunta»)");
check("G5", M.tiempoDuelo(13, { tmin: 18 }, "nivel") === 18 && M.tiempoDuelo(13, {}, "nivel") === 13 && M.tiempoDuelo(13, { tq: 30 }, "q") === 30 && M.tiempoDuelo(13, { tq: 5, tmin: 9 }, "q") === 9 && M.tiempoDuelo(7, {}, "nivel", -3) === 4, "tiempo del golpe: nivel con mínimo · «el de cada pregunta» · 🌬 −3 s (nunca menos de 4)");
check("G8", M.tiempoDuelo(13, { tmin: 18 }, "nivel", -3) === 18 && M.tiempoDuelo(20, { tmin: 10 }, "nivel", -3) === 17 && M.tiempoDuelo(12, { tmin: 10 }, "nivel", -3) === 10, "AUD-032: el 🌬 viento resta 3 s pero nunca baja del mínimo de la pregunta");
check("G9", M.tiempoDuelo(10, { t: "match", pr: [1, 2, 3, 4] }) === 12 && M.tiempoDuelo(10, { t: "vq", I: { tipo: "relaciona", pares: [1, 2, 3, 4, 5, 6] } }) === 18 && M.tiempoDuelo(10, { t: "pick" }) === 10, "Fase 19: sin tmin (atletismo, invasión, zombis, mercado, 👤) el mínimo se calcula igual");
const fq = M.construir({ sets: [SET], game: "free", types: TYPES, n: 0, ord: "set", seed: "t" });
check("G6", fq.salta.voz === 1 && fq.qs.find(q => q.qid === "h1").tm === 30 && fq.qs.find(q => q.qid === "h1").dl === 4, "deberes de libre elección: sin la Voz, con nivel y conservando el tiempo (por si eligen Classic)");
check("G7", M.construir({ sets: [SET], game: "boardtenis", types: TYPES, n: 0 }).salta.voz === 1 && !M.construir({ sets: [SET], game: "board", types: TYPES, n: 0 }).salta.voz, "Pizarra: la Voz vale (la marca el profe), salvo en modo Tenis");
/* E · deberes: corrección con la clave por valor */
const e1a = byQ.e1, e1b = M.construir({ sets: [SET], game: "classic", types: TYPES, n: 0, ord: "set", seed: "otra-semilla" }).qs.find(q => q.qid === "e1");
const gv = JSON.parse(JSON.stringify("el perro"));
check("E1", VQ.corregir(e1a.I, gv).ok && VQ.corregir(e1b.I, gv).ok && !VQ.corregir(e1a.I, "el gato").ok, "la respuesta va por valor: con otro orden de opciones, la misma nota");
const hu = JSON.parse(JSON.stringify(["tengo"])), od = JSON.parse(JSON.stringify(["Yo", "tengo", "dolor de cabeza"]));
check("E2", VQ.corregir(byQ.h1.I, hu).ok && VQ.corregir(byQ.o1.I, od).ok && !VQ.corregir(byQ.o1.I, ["tengo", "Yo", "dolor de cabeza"]).ok, "Hueco y Ordena guardados en JSON se vuelven a corregir igual");
const rel = byQ.r1.I;
const perfect = { miss: 0, p: [[0, 0], [1, 1], [2, 2]] }, liar = { miss: 0, p: [[0, 1], [0, 0], [1, 1], [2, 2]] }, half = { miss: 0, p: [[0, 0], [1, 1]] };
check("E3", VQ.corregir(rel, perfect).ok && !VQ.corregir(rel, liar).ok && !VQ.corregir(rel, half).ok, "Relaciona: la clave cuenta los fallos de las parejas probadas (un móvil que dice miss:0 con un fallo → ✘; incompleta → ✘)");
check("E4", VQ.corregir(rel, { miss: 0 }).ok && !VQ.corregir(rel, { miss: 2 }).ok, "respuestas antiguas sin parejas: como siempre (lo dice el móvil)");
check("E5", VQ.textoDado(rel, liar) === "✘ ×1", "texto de la respuesta: los fallos contados con la clave");
const mt = { t: "match", pr: [{ l: { tx: "koer" }, r: "el perro" }, { l: { tx: "kass" }, r: "el gato" }, { l: { tx: "lehm" }, r: "la vaca" }] };
check("E6", QG.check(mt, { miss: 0, p: [[0, 0], [1, 1], [2, 2]] }) && !QG.check(mt, { miss: 0, p: [[0, 2], [0, 0], [1, 1], [2, 2]] }) && QG.givenText(mt, { miss: 0, p: [[0, 2], [0, 0], [1, 1], [2, 2]] }) === "✘ ×1", "🎲 Relacionar (juegos de siempre): también con las parejas probadas");
check("E7", VQ.corregir(byQ.z1.I, { heard: "me duele la cabeza" }).ok && VQ.corregir(byQ.z1.I, { ok: true, manual: true }).ok, "Voz: lo oído se corrige con la clave; lo marcado a mano vale lo que dice (📱)");
/* F */
check("F1", r.ids.includes("im_perro") && r.ids.includes("im_gato") && r.auds.join() === "au1", "imágenes y audios que hay que copiar a la sala o a los deberes", { ids: r.ids, auds: r.auds });
check("F2", r.cr["w:perro"] && r.cr["q:¿que animal ladra?"] && !Object.keys(r.cr).some(k => k.startsWith("x:")), "cromos: 🎲 y Elegir (como siempre); los tipos nuevos no tienen cromo");
check("F3", byQ.t1.ck === "x:t1" && byQ.e1.ck === "q:¿que animal ladra?" && byQ.a1.ck === "w:perro", "clave de estadística: x:{id} en los tipos nuevos; la de siempre en 🎲 y Elegir");
check("F4", r.qs.every(q => q.bk === 0), "nº de set (bk) en cada elemento");
const two = M.construir({ sets: [SET, { id: "s2", name: "Otro", tiempo: 15, qs: [{ id: "q9", tipo: "vf", texto: "x", vf: true, pos: 0 }] }], game: "classic", types: TYPES, n: 0, ord: "set" });
check("F5", two.qs.find(q => q.qid === "q9").bk === 1 && two.qs.find(q => q.qid === "q9").tm === 15, "varios sets: cada pregunta con su set y el tiempo de su set");
console.log(`${ok}/${ok + bad} correctas`); process.exit(bad ? 1 : 0);
