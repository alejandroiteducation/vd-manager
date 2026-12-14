// VD Manager · 14.0 · modelo único de pregunta (js/preguntas.js), sin navegador.   node test-preguntas.js [../vdmanager]
"use strict";
const path = require("path");
const APP = process.argv[2] || path.join(__dirname, "..", "vdmanager");
let QM; try { QM = require(path.resolve(APP, "js", "preguntas.js")); } catch (e) { QM = require(path.join(__dirname, "..", "js", "preguntas.js")); }
let ok = 0, bad = 0;
const check = (id, cond, msg) => { if (cond) { ok++; console.log("PASS " + id + " " + msg); } else { bad++; console.log("FAIL " + id + " " + msg); } };
const S = QM.stable;

// A · los 15 tipos
check("A1", QM.TIPOS.length === 16 && QM.TIPOS.includes("auto") && QM.TIPOS.includes("escribe"), "16 tipos: los 14 del plan + «auto» (ficha de palabra) + ⌨ escribe (3A-0)");
const want14 = ["elegir", "vf", "intrusa", "hueco", "ordena", "letras", "anagrama", "traduce", "dictado", "ahorcado", "clasifica", "relaciona", "voz", "elegir_audio"];
check("A2", want14.every(t => QM.TIPOS.includes(t) && QM.ICO[t] && QM.USA[t]), "cada tipo del plan tiene icono y partes");
const VALID = {
  auto: { tipo: "auto", palabra: { es: "perro", et: "koer" } },
  elegir: { tipo: "elegir", texto: "¿Qué es?", correcta: ["el perro"], incorrectas: ["el gato", "el caballo"] },
  vf: { tipo: "vf", texto: "Madrid es la capital de España", vf: true },
  intrusa: { tipo: "intrusa", correcta: ["mesa"], incorrectas: ["perro", "gato", "vaca"], texto: "¿Cuál sobra?" },
  hueco: { tipo: "hueco", texto: "Yo [tengo/tenía] fiebre" },
  ordena: { tipo: "ordena", texto: "Yo tengo dolor_de_cabeza" },
  letras: { tipo: "letras", texto: "casa" }, anagrama: { tipo: "anagrama", texto: "roma" },
  traduce: { tipo: "traduce", texto: "perro", correcta: ["koer"], idioma: "et" },
  dictado: { tipo: "dictado", texto: "estoy resfriado" }, ahorcado: { tipo: "ahorcado", texto: "jirafa", pista: "kaelkirjak" },
  clasifica: { tipo: "clasifica", texto: "fiebre", grupo: "TENER" },
  relaciona: { tipo: "relaciona", pares: [{ a: "uno", b: "üks" }, { a: "dos", b: "kaks" }, { a: "tres", b: "kolm" }] },
  voz: { tipo: "voz", texto: "buenos días" }, elegir_audio: { tipo: "elegir_audio", texto: "¿Qué oyes?", correcta: ["perro"], auto_incorrectas: true, media: { aud: "tts" } },
  escribe: { tipo: "escribe", media: { img: "i1" }, correcta: ["el perro"], contiene: ["perro"] }
};
check("A3", QM.TIPOS.every(t => QM.validar(VALID[t]).length === 0), "un ejemplo correcto de cada tipo valida sin avisos");
const EMPTY = { auto: "palabra", elegir: "texto", vf: "texto", intrusa: "correcta", hueco: "texto", ordena: "texto", letras: "texto", anagrama: "texto", traduce: "correcta", dictado: "texto", ahorcado: "texto", clasifica: "grupo", relaciona: "pares", voz: "texto", elegir_audio: "correcta", escribe: "correcta" };
check("A4", QM.TIPOS.every(t => QM.validar({ tipo: t }).includes(EMPTY[t])), "pregunta vacía de cada tipo: dice qué falta");
check("A5", QM.validar({ tipo: "hueco", texto: "sin huecos" }).includes("hueco") && QM.validar({ tipo: "relaciona", pares: [{ a: "a", b: "b" }] }).includes("pares")
  && QM.validar({ tipo: "elegir", texto: "x", correcta: ["a"], incorrectas: ["b"], tiempo: 3 }).length === 0 && QM.validar({ tipo: "elegir", texto: "x", correcta: ["a"], incorrectas: ["b"], tiempo: 0 }).length === 0,
  "avisos concretos: hueco sin [ ], relaciona con < 3 parejas, 3A-0: tiempo libre (3 s vale; 0 = sin límite)");
check("A6", QM.TIPOS.every(t => { const q = QM.nueva(t); return q.tipo === t; }) && QM.nueva("vf").vf === true && QM.nueva("traduce").idioma === "et", "nueva(tipo) con valores por defecto");
check("A7", S(QM.huecos("Mañana [estoy/estaré] de [vacaciones]")) === S([["estoy", "estaré"], ["vacaciones"]]), "huecos con varias respuestas válidas");

// B · normalizar
const n1 = QM.normalizar({ tipo: "elegir", texto: "  hola ", correcta: "a|b", incorrectas: ["", " c "], tiempo: "0", barajar: false, puntos: "2", tildes: "avisar", vf: "F", media: { img: "", imgM: true } });
check("B1", n1.texto === "hola" && S(n1.correcta) === S(["a", "b"]) && S(n1.incorrectas) === S(["c"]) && n1.tiempo === 0 && n1.barajar === false && n1.puntos === 2 && n1.tildes === "avisar" && n1.vf === false,
  "normalizar: recorta, listas, 0 = sin límite, false se conserva, puntos y tildes");
check("B2", S(n1.media) === S({ imgM: true }), "media «sin imagen a propósito» (imgM sin img) se conserva");
check("B3", QM.normalizar({ tipo: "nada" }).tipo === "elegir" && QM.normalizar({ tipo: "elegir", tiempo: 999 }).tiempo === 600, "tipo desconocido → elegir · tiempo como mucho 600 (3A-0)");
check("B4", QM.normalizar({ tipo: "relaciona", pares: [["a", "b"], { a: "c", b: "d" }, ["", ""]] }).pares.length === 2, "pares como [a,b] o {a,b}; vacías fuera");

// C · fichas antiguas ↔ modelo: ida y vuelta sin perder nada
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = a => a[Math.floor(rnd() * a.length)];
const words = ["perro", "  gato ", "casa", "el árbol", "niño", "12", "", "camión", "Ñu", "dolor de cabeza"];
const opt = (o, k, v) => { if (rnd() < .5) o[k] = v; };
function randCard() {
  const c = {};
  if (rnd() < .5) { c.type = "word"; c.es = pick(words.filter(Boolean)); opt(c, "art", pick(["el", "la", "los", ""])); opt(c, "syl", "pe-rro"); opt(c, "sylM", rnd() < .5); opt(c, "et", pick(["koer", " kass", ""]));
    opt(c, "en", "dog"); opt(c, "ru", "собака"); opt(c, "gap", "p_rro"); opt(c, "hint", "animal"); }
  else { c.type = "q"; c.q = pick(["¿Capital de España?", " ¿Qué es? ", "2+2"]); opt(c, "a", pick(["Madrid", "4", ""])); opt(c, "alt", pick(["madrid | MADRID", "cuatro", "", " x|y "]));
    opt(c, "w1", pick(["Roma", ""])); opt(c, "w2", pick(["París", ""])); opt(c, "w3", "Lisboa"); opt(c, "qet", "Hispaania pealinn?"); opt(c, "exp", "Porque sí"); }
  opt(c, "img", "img" + Math.floor(rnd() * 9)); opt(c, "imgM", rnd() < .5); opt(c, "tm", pick([15, "20", "", 0, 300, "abc"])); opt(c, "pos", Math.floor(rnd() * 50));
  if (rnd() < .2) c.zz = { k: 1 }; if (rnd() < .2) c.dw = 1.5; if (rnd() < .15) c[c.type === "q" ? "hint" : "exp"] = "de otro tipo"; if (rnd() < .1) c.es = 42;
  if (c.type === "q" && !c.q) c.q = "¿?"; return c;
}
let rtBad = 0, rtFirst = "";
for (let i = 0; i < 1000; i++) { const c = randCard(), back = QM.aLegacy(QM.deLegacy(c)); if (!QM.igualLegacy(c, back)) { rtBad++; if (!rtFirst) rtFirst = JSON.stringify(c) + " → " + JSON.stringify(back); } }
check("C1", rtBad === 0, "1000 fichas antiguas al azar: modelo nuevo y vuelta sin perder ningún campo" + (rtFirst ? " · primera diferente: " + rtFirst : ""));
const qw = QM.deLegacy({ type: "word", es: "perro", et: "koer", img: "i1", tm: 20, pos: 4 });
check("C2", qw.tipo === "auto" && qw.palabra.es === "perro" && qw.texto === "perro" && qw.media.img === "i1" && qw.tiempo === 20 && qw.pos === 4, "ficha de palabra → «auto» con la palabra intacta");
const qq = QM.deLegacy({ type: "q", q: "¿Capital?", a: "Madrid", alt: "madrid", w1: "Roma", qet: "Pealinn?", exp: "x" });
check("C3", qq.tipo === "elegir" && S(qq.correcta) === S(["Madrid", "madrid"]) && S(qq.incorrectas) === S(["Roma"]) && qq.texto_et === "Pealinn?" && qq.expl === "x", "ficha de pregunta → «Elegir» (alternativas = varias correctas)");
check("C4", QM.deLegacy({ type: "q", q: "¿?", a: "x" }).auto_incorrectas === true, "pregunta sin incorrectas → incorrectas automáticas");
check("C5", QM.TIPOS.filter(t => !["auto", "elegir", "elegir_audio"].includes(t)).every(t => QM.aLegacy(VALID[t]) === null), "tipos nuevos: no se convierten a ficha antigua (los juegos de hoy no los ven)");
const prev = QM.normalizar({ tipo: "elegir_audio", texto: "¿Capital?", correcta: ["Madrid"], incorrectas: ["Roma", "París", "Lisboa", "Oslo"], barajar: false, puntos: "jefe", tildes: "exigir", tiempo: 0, media: { aud: "a1", img: "i1" } });
const kept = QM.deLegacy(QM.aLegacy(prev), prev);
check("C6", kept.tipo === "elegir_audio" && kept.barajar === false && kept.puntos === "jefe" && kept.tildes === "exigir" && kept.tiempo === 0 && kept.media.aud === "a1" && kept.incorrectas.length === 4,
  "al guardar desde el editor antiguo se conserva lo que la ficha antigua no sabe guardar (audio, puntos, tildes, 4.ª incorrecta…)");
check("C7", QM.deLegacy({ type: "word", es: "sol", imgM: true }).media.imgM === true && QM.aLegacy(QM.deLegacy({ type: "word", es: "sol", imgM: true })).imgM === true, "«sin imagen» (imgM sin img) pasa y vuelve");

// D · cambiar de tipo conservando lo que encaja
const base = QM.normalizar({ tipo: "elegir", texto: "Yo tengo fiebre", correcta: ["tengo"], incorrectas: ["tienes", "tiene"], tiempo: 30, puntos: 2, media: { img: "i9" } });
const all = QM.TIPOS.map(t => QM.cambiarTipo(base, t));
check("D1", all.every(q => q.tiempo === 30 && q.puntos === 2 && q.media && q.media.img === "i9"), "tiempo, puntos e imagen se conservan en los 15 tipos");
check("D2", S(QM.cambiarTipo(base, "intrusa").correcta) === S(["tengo"]) && S(QM.cambiarTipo(base, "traduce").correcta) === S(["tengo"]), "la correcta pasa a Intrusa y Traduce");
check("D3", QM.cambiarTipo(base, "hueco").texto === "Yo [tengo] fiebre", "Elegir → Rellena el hueco: la correcta se convierte en [hueco]");
check("D4", QM.cambiarTipo(QM.cambiarTipo(base, "hueco"), "auto").palabra.es === "Yo tengo fiebre", "Hueco → auto: texto sin corchetes");
check("D5", QM.cambiarTipo(qw, "traduce").correcta[0] === "koer" && QM.cambiarTipo(qw, "ahorcado").pista === "koer" && QM.cambiarTipo(qw, "relaciona").pares[0].b === "koer", "desde una ficha de palabra: traducción, pista y pareja");
check("D6", QM.cambiarTipo(base, "elegir_audio").media.aud === "tts" && !("aud" in (QM.cambiarTipo(QM.cambiarTipo(base, "elegir_audio"), "elegir").media || {})), "Elegir con audio pone voz automática y la quita al volver");

// E · el ejemplo de JSON del plan (fase14.md §3.8)
const J = [{ tipo: "clasifica", texto: "fiebre", grupo: "TENER" }, { tipo: "ordena", texto: "Yo tengo dolor de cabeza", tiempo: 30 },
  { tipo: "elegir", texto: "¿Qué es?", correcta: "el perro", incorrectas: ["el gato", "el caballo", "el pájaro"] }, { tipo: "hueco", texto: "Mañana [estoy/estaré] de vacaciones" }, { tipo: "dictado", texto: "estoy resfriado" }];
check("E1", J.every(q => QM.validar(q).length === 0), "las 5 preguntas del ejemplo JSON validan");
let idem = true; for (let i = 0; i < 300; i++) { const q = QM.deLegacy(randCard()); if (S(QM.normalizar(q)) !== S(QM.normalizar(QM.normalizar(q)))) idem = false; }
check("E2", idem, "normalizar dos veces = una vez");

console.log(`\n${ok}/${ok + bad} correctas`);
process.exit(bad ? 1 : 0);
