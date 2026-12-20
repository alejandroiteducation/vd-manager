/* VD Manager · v0.39-b6 «Partidas a prueba de clase» · lógica sin navegador.   node test-b6.js [carpeta de la app]
   F0 · Escucha y elige: respuestas en imagen = todas o ninguna; las formas automáticas, ~90 % en palabras.
   G1 · repeticiones: ítem = palabra (QG.itemKey), distancias por tamaño del set (QG.picker con S), lista común del dirigido (MOTOR.construir). */
"use strict";
const path = require("path");
const APP = path.resolve(process.argv[2] || path.join(__dirname, "../vdmanager"));
const req = f => require(path.join(APP, "js", f));
const QM = req("preguntas.js"), VQ = req("vq.js"), QG = req("qgen.js");
let okN = 0, badN = 0;
const ok = (n, c, x) => { if (c) okN++; else badN++; console.log((c ? "OK   " : "FAIL ") + n + (c ? "" : "  " + JSON.stringify(x === undefined ? "" : x).slice(0, 300))); };

/* ---------- F0 ---------- */
const CUERPO = ["los pulmones", "el corazón", "la mano", "el pie", "la cabeza", "el brazo", "la pierna", "el ojo"];
const IMG = { "los pulmones": "i1", "el corazón": "i2", "la mano": "i3" };            // solo 3 con imagen: no llega a 4 (correcta + 3)
const IMG2 = Object.assign({}, IMG, { "el pie": "i4", "la cabeza": "i5", "el brazo": "i6" });
const imgOf = M => v => M[String(v).trim()] || M[Object.keys(M).find(k => k.replace(/^(el|la|los|las) /, "") === String(v).replace(/^(el|la|los|las) /, ""))] || "";
const escucha = (w, im) => ({ tipo: "elegir_audio", texto: w, correcta: [w], auto_incorrectas: true, imgc: im ? [im] : undefined, media: { aud: "tts" }, _autoImg: 1 });
const mezcla = I => { const n = (I.opts || []).filter(o => o.img).length; return n > 0 && n < I.opts.length; };
let mixed = 0, withImg = 0;
for (let i = 0; i < 1000; i++) { const I = VQ.preparar(escucha("los pulmones", "i1"), { pool: CUERPO, imgOf: imgOf(IMG), seed: "a" + i }); if (mezcla(I)) mixed++; if (I.opts.some(o => o.img)) withImg++; }
ok("F0-1 pulmones con imagen y solo 3 palabras con imagen: nunca mezcladas y siempre en palabras (1000)", mixed === 0 && withImg === 0, { mixed, withImg });
mixed = 0; withImg = 0;
for (let i = 0; i < 1000; i++) { const I = VQ.preparar(escucha("los pulmones", "i1"), { pool: CUERPO, imgOf: imgOf(IMG2), seed: "b" + i }); if (mezcla(I)) mixed++; if (I.opts.every(o => o.img)) withImg++; }
ok("F0-2 con imágenes para todas: nunca mezcladas; ~10 % con imagen (entre 7 y 13 %)", mixed === 0 && withImg >= 70 && withImg <= 130, { mixed, withImg });
const I3 = VQ.preparar(escucha("los pulmones", "i1"), { pool: CUERPO, imgOf: imgOf(IMG2), seed: "fija" }), I4 = VQ.preparar(escucha("los pulmones", "i1"), { pool: CUERPO, imgOf: imgOf(IMG2), seed: "fija" });
ok("F0-3 misma semilla = misma decisión (toda la clase ve lo mismo en el dirigido)", JSON.stringify(I3.opts) === JSON.stringify(I4.opts));
/* 🎲 con la forma «escucha» (concretar en vq.js) */
mixed = 0; withImg = 0;
for (let i = 0; i < 400; i++) { const I = VQ.preparar({ tipo: "auto", palabra: { art: "los", es: "pulmones", et: "kopsud" }, media: { img: "i1" }, formas: ["escucha"] }, { pool: CUERPO, imgOf: imgOf(IMG), seed: "c" + i, auto: "escucha" });
  if (I.tipo !== "elegir_audio") continue; if (mezcla(I)) mixed++; if (I.opts.some(o => o.img)) withImg++; }
ok("F0-4 🎲 «Escucha y elige» (vista previa / deberes): nunca mezcladas", mixed === 0, { mixed, withImg });
/* forma del 🎲 en los juegos (QG.vqForma) */
const card = { type: "w", art: "los", es: "pulmones", et: "kopsud", img: "i1" }, cq = QG.vqForma("escucha", card, { words: [] });
ok("F0-5 QG.vqForma «escucha» ya no fuerza «Opciones: imagen» (lo decide VQ.preparar)", cq && !cq.opciones && cq._autoImg === 1, cq);
/* D10 · hecha a mano con «Opciones: 🖼 Imagen»: siempre imagen si se puede, todas o ninguna */
const mano = { tipo: "elegir", texto: "¿Cuál es?", correcta: ["los pulmones"], auto_incorrectas: true, opciones: "imagen" };
let allImg = 0; mixed = 0;
for (let i = 0; i < 200; i++) { const I = VQ.preparar(mano, { pool: CUERPO, imgOf: imgOf(IMG2), seed: "d" + i }); if (mezcla(I)) mixed++; if (I.opts.every(o => o.img)) allImg++; }
ok("F0-6 a mano con 🖼 Imagen e imágenes suficientes: siempre las 4 con imagen (D10)", mixed === 0 && allImg === 200, { mixed, allImg });
mixed = 0; let txt = 0;
for (let i = 0; i < 200; i++) { const I = VQ.preparar(mano, { pool: CUERPO, imgOf: imgOf(IMG), seed: "e" + i }); if (mezcla(I)) mixed++; if (!I.opts.some(o => o.img)) txt++; }
ok("F0-7 a mano con 🖼 Imagen y sin imágenes para todas: en palabras, nunca mezcladas", mixed === 0 && txt === 200, { mixed, txt });
const man2 = { tipo: "elegir", texto: "¿Cuál es?", correcta: ["los pulmones"], incorrectas: ["el pie", "la oreja", "el codo"], imgi: ["i4"] };
const I7 = VQ.preparar(man2, { pool: CUERPO, imgOf: imgOf(IMG), seed: "f" });
ok("F0-8 imágenes elegidas a mano por el profe: se respetan tal cual (no las quita la regla de las automáticas)", I7.opts.find(o => o.v === "el pie").img === "i4" && I7.opts.filter(o => o.img).length === 1, I7.opts);
const I8 = VQ.preparar(Object.assign({}, man2, { opciones: "imagen" }), { pool: CUERPO, imgOf: imgOf(IMG), seed: "g" });
ok("F0-8b «Opciones: Imagen» con imágenes automáticas que no llegan a todas: se quitan las automáticas (quedan las del profe)", I8.opts.filter(o => o.img).map(o => o.img).join() === "i4", I8.opts);
const ck = VQ.corregir(I7, "los pulmones"), ck2 = VQ.corregir(I7, "el pie");
ok("F0-9 se sigue corrigiendo por valor", ck.ok && !ck2.ok);

/* ---------- G1 · repeticiones ---------- */
const MOTOR = req("motor.js");
const P = [["perro", "koer"], ["gato", "kass"], ["vaca", "lehm"], ["caballo", "hobune"], ["oveja", "lammas"], ["cerdo", "siga"], ["pato", "part"], ["gallina", "kana"],
  ["conejo", "jänes"], ["ratón", "hiir"], ["oso", "karu"], ["lobo", "hunt"], ["zorro", "rebane"], ["pez", "kala"], ["pájaro", "lind"]];
const ART = { perro: "el", gato: "el", vaca: "la", caballo: "el", oveja: "la", cerdo: "el", pato: "el", gallina: "la", conejo: "el", "ratón": "el", oso: "el", lobo: "el", zorro: "el", pez: "el", "pájaro": "el" };
let id = 0; const auto = ([es, et]) => ({ id: "q" + (++id), tipo: "auto", palabra: { art: ART[es], es, et } });
/* G1-1 · ítem = palabra */
const mix = [auto(P[0]), { id: "e1", tipo: "elegir", texto: "koer", correcta: ["el perro"], incorrectas: ["el gato", "la vaca"] }, { id: "t1", tipo: "traduce", texto: "koer", idioma_o: "et", correcta: ["perro"] },
  { id: "w1", tipo: "escribe", texto: "", correcta: ["el perro"], media: { img: "x" } }, { id: "h1", tipo: "hueco", texto: "Tengo un [perro]" },
  { id: "c1", tipo: "clasifica", texto: "perro", grupo: "ANIMALES" }, { id: "c2", tipo: "clasifica", texto: "mesa", grupo: "ANIMALES" }, auto(P[1]),
  { id: "f1", tipo: "elegir", texto: "x", correcta: ["los pulmones"], media: { fc: { set: "S1", ficha: "7" } } }, { id: "f2", tipo: "dictado", texto: "pulmón", media: { fc: { set: "S1", ficha: "7" } } }];
const ik = MOTOR.itemKeys(mix.map(q => QM.normalizar(q)));
ok("G1-1 perro como 🎲, Elección múltiple, Traduce, ⌨ y Clasifica = un ítem; el Hueco es otro; «mesa» (mismo grupo) es otro",
  new Set([ik[0], ik[1], ik[2], ik[3], ik[5]]).size === 1 && ik[4] !== ik[0] && ik[6] !== ik[0] && ik[7] !== ik[0], ik);
ok("G1-2 dos preguntas de la misma tarjeta de Flashcards (media.fc) = un ítem aunque el texto no coincida", ik[8] === ik[9] && ik[8] !== ik[0], ik);
/* G1-3 · bolsa de cada alumno con S = 15: acertada a ≥ 10 · fallada vuelve tras 4 */
ok("G1-3 distancias por tamaño: S=15 → acertada 10, fallada 4 · S=40 → 27 y 10 · S=6 → 4 y 3 · S=3 → 2 y 2",
  JSON.stringify([15, 40, 6, 3].map(n => QG.gapsOf(n))) === JSON.stringify([{ ok: 10, bad: 4 }, { ok: 27, bad: 10 }, { ok: 4, bad: 3 }, { ok: 2, bad: 2 }]), [15, 40, 6, 3].map(n => QG.gapsOf(n)));
const set15 = { id: "s", name: "Animales", qs: P.map(auto) };
const TYPES = ["ipick", "iwrite", "mean", "pick", "etes", "dict", "anagrama"];
const C = MOTOR.construir({ sets: [set15], game: "classic", types: TYPES, n: 150, rondas: 2, seed: "g1" });
const ikSet = new Set(C.qs.map(q => q.ik));
ok("G1-4 contrarreloj: el set entero entra (15 palabras) y la lista trae varias formas de cada una", ikSet.size === 15 && C.S === 15 && C.qs.length >= 150, { S: C.S, n: C.qs.length });
let close = 0, closeBad = 0, sameT = 0, both = [];
for (let al = 0; al < 50; al++) {
  const pk = QG.picker(C.qs), seen = [], tys = {};
  for (let s = 0; s < 50; s++) { const i = pk.next(), q = C.qs[i], k = q.ik, okA = (al * 7 + s) % 5 !== 0;
    const j = seen.lastIndexOf(k); if (j >= 0) { const between = seen.length - j - 1; if (seen.okAt[j] && between < 10) close++; if (!seen.okAt[j] && between < 4) closeBad++; }
    const ty = q.t === "vq" ? q.I.tipo : q.t; if (tys[k] === ty) sameT++; tys[k] = ty;
    seen.okAt = seen.okAt || []; seen.okAt.push(okA); seen.push(k); pk.result(i, okA); }
  both.push(seen.slice(0, 15).join());
}
ok("G1-5 partida de 50 con 15 palabras (50 alumnos simulados): una acertada nunca vuelve antes de otras 10; una fallada, nunca antes de 4", close === 0 && closeBad === 0, { close, closeBad });
ok("G1-6 cada alumno tiene su propio orden", new Set(both).size > 40, new Set(both).size);
ok("G1-7 al repetirse, casi siempre cambia de forma (misma forma seguida < 15 %)", sameT < 50 * 35 * 0.15, sameT);
/* G1-8 · D2: una pregunta de palabra sin otras de su palabra sale en otra forma al repetirse */
const setD2 = { id: "d", name: "x", qs: [{ id: "tr", tipo: "traduce", texto: "koer", idioma_o: "et", correcta: ["perro"] }, ...P.slice(1, 8).map(auto)] };
const C2 = MOTOR.construir({ sets: [setD2], game: "classic", types: TYPES, n: 60, rondas: 2, seed: "d2" });
const trI = C2.qs.filter(q => q.qid === "tr"), conv = trI.filter(q => q.conv);
ok("G1-8 Traduce «koer → perro» (única de su palabra): la 1.ª vez la del profe; las siguientes, formas 🎲 de «perro»", trI.length >= 4 && trI[0].t === "vq" && !trI[0].conv && conv.length === trI.length - 1 && conv.every(q => q.ik === trI[0].ik), trI.map(q => q.t + (q.conv ? "*" : "")));
const C3 = MOTOR.construir({ sets: [setD2], game: "tenis", types: TYPES, n: 60, seed: "d3" });
ok("G1-9 en duelos no se convierte (D4)", !C3.qs.some(q => q.conv));
/* G1-10 · ritmo dirigido: lista común sin repetir palabra a menos de ⌈2/3·S⌉ */
const C4 = MOTOR.construir({ sets: [set15], game: "classic", types: TYPES, n: 50, seed: "dir" });
let dBad = 0; C4.qs.forEach((q, i) => { const j = i ? C4.qs.map(x => x.ik).lastIndexOf(q.ik, i - 1) : -1; if (j >= 0 && i - j - 1 < 10) dBad++; });
ok("G1-10 dirigido 50 preguntas con 15 palabras: la misma palabra nunca a menos de 10", dBad === 0 && C4.qs.length === 50, dBad);
/* G1-11 · un set de Flashcards con 7 preguntas por palabra (H12 «una de cada forma»): 7 × 10 palabras = 10 ítems */
const set7 = { id: "s7", name: "x", qs: [] }; P.slice(0, 10).forEach(p => { for (let f = 0; f < 7; f++) set7.qs.push(Object.assign(auto(p), { formas: [TYPES[f]] })); });
const C5 = MOTOR.construir({ sets: [set7], game: "classic", types: TYPES, n: 0, seed: "s7" });
let d5 = 0; C5.qs.forEach((q, i) => { const j = i ? C5.qs.map(x => x.ik).lastIndexOf(q.ik, i - 1) : -1; if (j >= 0 && i - j - 1 < 7) d5++; });
ok("G1-11 «una de cada forma» (7 por palabra, 10 palabras) = 10 ítems y, en la lista común, la misma palabra nunca a menos de 7", C5.S === 10 && d5 === 0, { S: C5.S, d5 });
ok("G1-12 MOTOR.items (aviso de Ajustes): 15 palabras", MOTOR.items([set15], "classic") === 15 && MOTOR.items([set7], "classic") === 10);


/* ---------- G3 · apodos por palabra entera ---------- */
const NK = req("nickfilter.js");
const L3 = [{ w: "pede" }, { w: "ngg", c: true }, { w: "max power" }];
const h = n => NK.hit(n, L3);
ok("G3-1 palabra entera: «Max Pede» cae por «pede»; «MaxPede» (una palabra) y «Max» no", h("Max Pede") === "pede" && h("MaxPede") === "" && h("Max") === "" && h("Maxpede") === "", [h("Max Pede"), h("MaxPede")]);
ok("G3-2 sin mayúsculas ni tildes, y con signos como separador («max.PÉDE», «¿Pede?»)", h("max.PÉDE") === "pede" && h("¿Pede?") === "pede");
ok("G3-3 «contiene»: «xNGGx» cae", h("xNGGx") === "ngg");
ok("G3-4 prohibición de varias palabras: «Max Power» cae; «MaxPower» y «Max Powers» no", h("Max  Power") === "max power" && h("MaxPower") === "" && h("Max Powers") === "");
ok("G3-5 la red básica sigue con «contiene» (hijoputa) y las listas antiguas (cadenas) también", NK.hit("hijoputa", []) !== "" && NK.hit("MaxPede", ["pede"]) === "pede");
const tz = NK.trozos("MaxHitler").map(x => x.w + (x.c ? "*" : "")).join(","), tz2 = NK.trozos("Max Pede").map(x => x.w).join(",");
ok("G3-6 trozos al prohibir desde la sala: MaxHitler → Max*, Hitler* (contiene), MaxHitler · «Max Pede» → Max, Pede, Max Pede", tz === "Max*,Hitler*,MaxHitler" && tz2 === "Max,Pede,Max Pede", [tz, tz2]);
ok("G3-7 forma del servidor: minúsculas, sin tildes (la ñ se queda), espacios simples", NK.srv("  Pérez  Ñúñez ") === "perez ñuñez");

console.log(`\n${okN}/${okN + badN} correctas`);
process.exit(badN ? 1 : 0);
