// VD Manager · 3A (14D · bloque 3) · pieza común «leer de un set» (js/leerset.js), sin navegador.   node test-leerset.js [../vdmanager]
"use strict";
const path = require("path"), fs = require("fs"), vm = require("vm");
const APP = process.argv[2] || path.join(__dirname, "..", "vdmanager");
const J = f => { const a = path.resolve(APP, "js", f); return fs.existsSync(a) ? a : path.join(__dirname, "..", "js", f); };
const QM = require(J("preguntas.js")), LS = require(J("leerset.js"));
/* el motor de las plantillas (js/ex-core.js) es del navegador: se carga con un window falso para comprobar que lo leído se puede jugar */
const win = {}; vm.runInNewContext(fs.readFileSync(J("ex-core.js"), "utf8"), { window: win, document: {}, console, setTimeout, clearTimeout, setInterval, clearInterval });
const X = win.VDExCore;
let ok = 0, bad = 0;
const check = (id, cond, msg) => { if (cond) { ok++; console.log("PASS " + id + " " + msg); } else { bad++; console.log("FAIL " + id + " " + msg); } };
const S = JSON.stringify;

// A · palabras de Flashcards (VL.wordCards) con idiomas e imágenes
const W = [
  { es: "perro", art: "el", et: "koer", img: "i_perro", L: { es: "el perro", et: "koer", en: "dog" }, main: "es", setName: "Animales" },
  { es: "gato", art: "el", et: "kass", L: { es: "el gato", et: "kass" }, main: "es", setName: "Animales" },
  { es: "vaca", art: "la", et: "lehm", img: "i_vaca", L: { es: "la vaca", et: "lehm" }, main: "es", setName: "Animales" },
  { es: "mesa", art: "la", et: "laud", L: { es: "la mesa", et: "laud" }, main: "es", setName: "Casa" },
  { es: "silla", art: "la", et: "tool", imgM: true, L: { es: "la silla", et: "tool" }, main: "es", setName: "Casa" },
  { es: "cama", art: "la", L: { es: "la cama" }, main: "es", setName: "Casa" }
];
const imgOf = w => ({ gato: "auto_gato", cama: "auto_cama", silla: "auto_silla" })[String(w).replace(/^(el|la) /, "")] || "";
const I = LS.idiomas(W, { imgOf });
check("A1", S(I.codes) === S(["es", "et", "en"]) && I.img === true, "idiomas de la fuente: solo los que tiene (es, et, en) y si hay imágenes");
const P1 = LS.parejas(W, { pal: "es", par: "et" });
check("A2", P1.length === 5 && P1[0].a === "el perro" && P1[0].b === "koer" && !P1.find(p => p.a === "la cama"), "Palabra en ES / Pareja en ET: 5 parejas (la cama no tiene estonio)");
const P2 = LS.parejas(W, { pal: "et", par: "img", imgOf });
check("A3", P2.length === 3 && P2.every(p => p.ib && !p.b) && P2.find(p => p.a === "kass").ib === "auto_gato" && !P2.find(p => p.a === "tool"), "Palabra en ET / Pareja 🖼: imagen elegida o automática; «sin imagen» a propósito (silla) no entra");
const P3 = LS.parejas(W, { pal: "es", par: "", imgOf });
check("A4", P3.length === 6 && P3.find(p => p.a === "la cama").ib === "auto_cama" && P3.find(p => p.a === "el perro").b === "koer", "Pareja sin elegir: el primer otro idioma y, si no hay, su imagen");
const G1 = LS.grupos(W, { pal: "es", par: "et" });
check("A5", S(G1.grupos) === S(["Animales", "Casa"]) && G1.items.length === 5 && G1.items.filter(x => x.g === 1).length === 2, "grupos de Flashcards: un set por grupo (su nombre)");
check("A6", LS.grupos(W.slice(0, 3), { pal: "es", par: "et" }).items.length === 0, "un solo set de Flashcards no da grupos");
check("A7", LS.palabras(W, { pal: "en", par: "es" }).length === 1 && LS.palabras(W, { pal: "en", par: "es" })[0].t === "dog", "Palabra en EN: solo las que tienen inglés");

// B · preguntas de un set (los tipos de E2)
const Q = [
  QM.normalizar({ tipo: "auto", palabra: { es: "perro", art: "el", et: "koer" }, media: { img: "i_perro" } }),
  QM.normalizar({ tipo: "auto", palabra: { es: "gato", art: "el", et: "kass" } }),
  QM.normalizar({ tipo: "elegir", texto: "¿Qué es?", correcta: ["la vaca"], incorrectas: ["el toro", "la oveja"], media: { img: "i_vaca" } }),
  QM.normalizar({ tipo: "traduce", texto: "caballo", correcta: ["hobune"], idioma: "et" }),
  QM.normalizar({ tipo: "escribe", texto: "Animal que dice cuac", correcta: ["el pato"], contiene: ["pato"] }),
  QM.normalizar({ tipo: "dictado", texto: "la gallina" }),
  QM.normalizar({ tipo: "ahorcado", texto: "jirafa", pista: "kaelkirjak" }),
  QM.normalizar({ tipo: "relaciona", pares: [{ a: "uno", b: "üks" }, { a: "dos", b: "kaks" }, { a: "", ia: "i_tres", b: "kolm" }] }),
  QM.normalizar({ tipo: "clasifica", texto: "fiebre", grupo: "TENER" }), QM.normalizar({ tipo: "clasifica", texto: "cansado", grupo: "ESTAR" }),
  QM.normalizar({ tipo: "clasifica", media: { img: "i_frio" }, grupo: "TENER" }),
  QM.normalizar({ tipo: "ordena", texto: "Yo tengo dolor_de_cabeza" }), QM.normalizar({ tipo: "ordena", texto: "Mañana voy al cine" }),
  QM.normalizar({ tipo: "hueco", texto: "Yo [tengo/tenía] fiebre" }),
  QM.normalizar({ tipo: "vf", texto: "Madrid es la capital", vf: true })
];
const R = LS.leer({ qs: Q, grupos: ["ESTAR", "TENER"] }, { pal: "es", par: "et" });
check("B1", R.parejas.find(p => p.a === "el perro").b === "koer" && R.parejas.find(p => p.a === "el gato").b === "kass", "🎲: palabra ES ↔ ET");
check("B2", R.parejas.find(p => p.a === "la vaca").ib === "i_vaca" && R.parejas.find(p => p.a === "hobune").b === "caballo" && R.parejas.find(p => p.a === "el pato").b === "Animal que dice cuac", "Elección múltiple imagen↔palabra · Traduce texto↔correcta · ⌨ Respuesta enunciado↔correcta");
check("B3", R.parejas.find(p => p.a === "üks").b === "uno" && R.parejas.find(p => p.a === "kolm").ib === "i_tres" && R.parejas.find(p => p.a === "jirafa").b === "kaelkirjak", "🔗 pares (la derecha es la palabra; imagen a la izquierda) · Ahorcado palabra↔pista");
check("B4", ["el perro", "la vaca", "hobune", "el pato", "la gallina", "jirafa", "fiebre"].every(w => R.palabras.find(x => x.t === w)), "palabras: 🎲, correctas, Dictado, Ahorcado, elementos de 🗂");
check("B5", S(R.grupos.grupos) === S(["ESTAR", "TENER"]) && R.grupos.items.length === 3 && R.grupos.items.find(x => x.img === "i_frio").g === 1, "grupos: los del set en su orden; elemento solo imagen");
check("B6", S(R.frases) === S(["Yo / tengo / dolor de cabeza", "Mañana voy al cine"]), "frases de 🔀 (dolor_de_cabeza = un trozo)");
check("B7", S(R.huecos) === S(["Yo [tengo] fiebre"]), "huecos: la primera válida de cada hueco");
check("B8", R.quiz.find(x => x.a === "la vaca").w.length === 2 && R.quiz.find(x => x.a === "la vaca").img === "i_vaca", "quiz: Elección múltiple con sus incorrectas e imagen");
check("B9", !R.palabras.find(x => /Madrid/.test(x.t)), "V/F no da palabras ni parejas");
const R2 = LS.leer(Q, { pal: "es", par: "img", imgOf });
check("B10", R2.parejas.find(p => p.a === "el perro").ib === "i_perro" && R2.parejas.find(p => p.a === "el gato").ib === "auto_gato", "🎲 con «Pareja 🖼»: su imagen (elegida o automática)");
const I2 = LS.idiomas(Q, {});
check("B11", S(I2.codes) === S(["es", "et"]) && I2.img, "idiomas de un set: los de sus 🎲");

// C · contenido para las plantillas (se puede jugar: VDExCore.need sin pegas)
const need = (r) => r.ex ? X.need(r.ex) : "falta:" + r.falta;
const src = { qs: Q, grupos: ["ESTAR", "TENER"] }, o = { pal: "es", par: "et", titulo: "Mi set", imgOf };
const C1 = LS.aEx(src, "une", o);
check("C1", C1.ex && C1.ex.name === "Mi set" && C1.ex.items.find(i => i.a === "el perro").b === "koer" && need(C1) === "", "🔗 Une: a = palabra, b = pareja, se puede jugar");
const C2 = LS.aEx(src, "cuestionario", o), qv = C2.ex.items.find(i => i.b === "la vaca");
check("C2", qv && qv.a === "¿Qué es?" && qv.w.length === 2 && qv.img === "i_vaca" && need(C2) === "", "❓ Cuestionario: pregunta → palabra con sus incorrectas e imagen");
const C3 = LS.aEx(src, "grupos", o);
check("C3", C3.ex && S(C3.ex.groups) === S(["ESTAR", "TENER"]) && C3.ex.items.length === 3 && need(C3) === "", "🗂 Grupos: los de 🗂 Clasifica");
check("C4", LS.aEx(src, "reordenar", o).ex.items.length === 2 && need(LS.aEx(src, "reordenar", o)) === "", "🔀 Reordenar: las frases");
check("C5", LS.aEx(src, "completar", o).ex.text === "Yo [tengo] fiebre" && need(LS.aEx(src, "completar", o)) === "", "📝 Completar: el texto con huecos");
check("C6", LS.aEx(src, "sopa", o).ex.items.length >= 8 && need(LS.aEx(src, "sopa", o)) === "", "🔎 Sopa: palabras con su pista");
check("C7", LS.aEx(src, "diagrama", o).falta === "no" && LS.aEx(src, "mates", o).falta === "no", "📍 Diagrama y 🧮 Matemáticas no leen sets");
check("C8", LS.aEx({ qs: Q.slice(0, 2) }, "grupos", o).falta === "grupos" && LS.aEx({ qs: Q.slice(0, 2) }, "reordenar", o).falta === "frases" && LS.aEx({ qs: Q.slice(0, 2) }, "completar", o).falta === "huecos", "lo que falta: grupos, frases, huecos");
check("C9", LS.aEx(src, "vf", o).falta === "grupos" && LS.aEx(src, "topos", o).falta === "grupos", "V/F y Topos (grupos fijos) no se rellenan con grupos del set");
const all = LS.plantillas(src, o), playable = all.filter(r => r.ex && X.need(r.ex) === "");
check("C10", all.length === 32 && playable.length >= 25 && LS.ORDER.every(k => X.T[k]), "32 plantillas leen sets (todas menos 📍 y 🧮) (todas existen en el motor); con este set se juegan " + playable.length);

// D · ACEPTACIÓN 3A: un set de Flashcards de 12 palabras se juega como plantilla de parejas (sin copiar nada)
const W12 = ["perro:koer", "gato:kass", "vaca:lehm", "caballo:hobune", "oveja:lammas", "cerdo:siga", "pato:part", "gallina:kana", "conejo:küülik", "ratón:hiir", "pez:kala", "pájaro:lind"]
  .map(x => { const [es, et] = x.split(":"); return { es, et, L: { es, et }, img: "i_" + es, main: "es", setName: "Animales" }; });
const D1 = LS.aEx(W12, "parejas", { pal: "es", par: "et", titulo: "Animales" });
check("D1", D1.n === 12 && need(D1) === "" && D1.ex.items.every(i => i.a && i.b), "12 palabras → 🧠 Parejas jugable (12 parejas ES ↔ ET)");
const D2 = LS.aEx(W12, "une", { pal: "et", par: "img" });
check("D2", D2.n === 12 && D2.ex.lang === "et" && D2.ex.items.every(i => i.img && !i.b) && need(D2) === "", "Palabra en ET ↔ 🖼: 🔗 Une con imágenes, voz en estonio");
const before = S(W12); LS.plantillas(W12, { pal: "es", par: "et" });
check("D3", S(W12) === before, "leer no cambia la fuente (no se copia ni se guarda nada)");

// E · desdeFlashcards (antes QM.desdeFlashcards): mismo resultado por los dos nombres
const E1 = LS.desdeFlashcards(W, "relaciona", { pal: "es", par: "et" }), E2 = QM.desdeFlashcards(W, "relaciona", { pal: "es", par: "et" });
check("E1", E1.qs.length === 1 && E1.qs[0].pares.length === 5 && S(E1) === S(E2), "Relaciona desde Flashcards: 5 parejas; QM.desdeFlashcards = LEERSET.desdeFlashcards");
const E3 = LS.desdeFlashcards(W, "auto", { pal: "et", par: "es" });
check("E2", E3.qs.every(q => q.tipo === "escribe") && E3.aResp === 6, "🎲 en estonio → ⌨ Respuesta (con aviso)");
const E4 = LS.desdeFlashcards(W, "clasifica", { pal: "es", par: "" });
check("E3", E4.qs.length === 6 && E4.qs.filter(q => q.grupo === "Casa").length === 3, "Clasifica: grupo = nombre del set de Flashcards");

/* 14F-1 (P1): set / Flashcards → actividad de clase, y actividad → preguntas de un set */
{
const A1 = LS.aActividad(W, "relaciona", { pal: "es", par: "et" });
check("F1", A1.x && A1.x.pares.length === 5 && A1.x.lados.join() === "es,et" && A1.x.pares[0].a.t === "el perro" && A1.x.pares[0].a.m === "t" && !A1.x.pares[0].a.img && A1.x.pares[0].b.t === "koer", "Flashcards → 🔗 Relaciona: 5 parejas ES ↔ ET, una cosa por tarjeta (§2.45; la que no tiene estonio no entra; copia)");
const IO = { imgOf: n => n ? "auto_" + n : "" }, AI = LS.aActividad(W, "relaciona", Object.assign({ pal: "es", par: "img" }, IO)), AE = LS.aActividad(W, "relaciona", Object.assign({ pal: "et", par: "img" }, IO));
check("F9", AI.x && AI.x.pares.every(q => q.a.m === "t" && q.b.m === "img" && q.b.img && !q.a.img) && AI.x.pares[0].b.t === AI.x.pares[0].a.t && AE.x && AE.x.pares[0].a.t === "koer" && AE.x.lados[0] === "et", "palabra ↔ imagen: la palabra en español (o en estonio) y la imagen sola en su tarjeta, con la palabra como nombre");
const A2 = LS.aActividad(W, "clasifica", { pal: "es", par: "" });
check("F2", A2.x && A2.x.grupos.length === 2 && A2.x.grupos.every(g => g.items.length === 3) && A2.x.grupos[0].fondo.t, "Flashcards de 2 sets → 🗂 Clasifica con 2 grupos (el nombre de cada set)");
const one = LS.aActividad(W.filter(w => w.setName === "Casa"), "clasifica", {});
check("F3", !one.x && one.falta === "grupos", "un solo set: Clasifica no se puede (falta «grupos»)");
const A4 = LS.aActividad([QM.normalizar({ tipo: "ordena", texto: "Yo tengo dolor_de_cabeza hoy" })], "ordena", {});
check("F4", A4.x && A4.x.items.map(c => c.t).join("|") === "Yo|tengo|dolor de cabeza|hoy", "🔀 Ordena la frase → Ordena con sus trozos (dolor_de_cabeza = uno)");
const Q1 = LS.aPreguntas("relaciona", A1.x);
const Q9 = LS.aPreguntas("relaciona", { pares: Array.from({ length: 13 }, (_, i) => ({ a: { t: "a" + i }, b: { t: "b" + i } })) });
check("F5", Q1.qs.length === 1 && Q1.qs[0].pares.length === 5 && Q9.qs.length === 3 && Q9.qs.every(q => q.pares.length >= 3 && q.pares.length <= 6), "actividad → 🔗 Relaciona de 3–6 parejas (5 → 1 de 5 · 13 → 3)");
const back = LS.aActividad(Q1.qs, "relaciona", { pal: "es", par: "et" });
check("F6", back.x && S(back.x.pares.map(p => [p.a.t, p.b.t]).sort()) === S(A1.x.pares.map(p => [p.a.t, p.b.t]).sort()), "ida y vuelta: actividad → set → actividad, las mismas parejas");
const Q2 = LS.aPreguntas("clasifica", A2.x);
check("F7", Q2.qs.length === 6 && Q2.grupos.length === 2 && Q2.qs.every(q => q.tipo === "clasifica" && Q2.grupos.includes(q.grupo)), "actividad Clasifica → 🗂 preguntas con los grupos del set");
check("F8", LS.aPreguntas("ordena", A4.x).qs[0].texto === "Yo tengo dolor_de_cabeza hoy", "actividad Ordena → 🔀 la misma frase");
/* 14F-2: 📍 Marcas (las palabras, sin colocar) y 🖼 Puzle (las preguntas; desde Flashcards, Elección múltiple con la pareja de enunciado) */
const AM = LS.aActividad(W, "marcas", { pal: "es", par: "et", fondo: "fx" });
check("F9", AM.x && AM.x.marcas.length === AM.n && AM.n >= 3 && AM.x.marcas.every(m => m.x === null && m.c.m === "t" && m.c.t) && AM.x.fondo === "fx" && AM.x.modo === "etiqueta", "Flashcards → 📍 Marcas: una marca por palabra, sin colocar, con la portada de imagen");
const AP = LS.aActividad(W, "puzle", { pal: "es", par: "et" });
check("F10", AP.x && AP.n >= 4 && AP.x.preguntas.every(q => q.tipo === "elegir" && q.correcta && q.correcta.length && q.auto_incorrectas) && AP.x.fallo === "repite", "Flashcards → 🖼 Puzle: Elección múltiple (enunciado = la pareja), incorrectas automáticas");
const QS = [0, 1, 2, 3, 4].map(i => QM.normalizar({ tipo: "vf", texto: "frase " + i, vf: i % 2 === 0, id: "q" + i, pos: i })).concat([QM.normalizar({ tipo: "elegir" })]);
const AQ = LS.aActividad({ qs: QS, grupos: [] }, "puzle", { fondo: "p1" });
check("F11", AQ.n === 5 && AQ.x.fondo === "p1" && AQ.x.preguntas.every(q => q.id == null && q.pos == null), "set → 🖼 Puzle: sus preguntas completas (copia, sin id ni pos) y la portada");
check("F12", LS.aActividad({ qs: QS.slice(0, 3), grupos: [] }, "puzle", {}).falta === "preguntas" && LS.aPreguntas("puzle", AQ.x).qs.length === 5, "🖼 con menos de 4 preguntas no se puede · 🖼 → 🎮 set con sus preguntas");
}

console.log(`\n${ok}/${ok + bad} correctas`);
process.exit(bad ? 1 : 0);
