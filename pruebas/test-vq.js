// VD Manager · 14C · pieza común de preguntas (js/vq.js): los 14 tipos + 🎲 se preparan y se corrigen con la clave. Sin navegador.
//   node test-vq.js [../vdmanager]
"use strict";
const path = require("path");
const APP = process.argv[2] || path.join(__dirname, "..", "vdmanager");
const req = f => { try { return require(path.resolve(APP, "js", f)); } catch (e) { return require(path.join(__dirname, "..", "js", f)); } };
const QM = req("preguntas.js"), VQ = req("vq.js"), VI = req("importar.js");
let ok = 0, bad = 0;
const check = (id, cond, msg) => { if (cond) { ok++; console.log("PASS " + id + " " + msg); } else { bad++; console.log("FAIL " + id + " " + msg); } };
const ctx = { pool: ["el perro", "el gato", "la vaca", "el caballo", "la mesa", "el pájaro"], grupos: ["TENER", "ESTAR"], seed: "prueba" };

/* A · los 14 tipos: respuesta correcta → ✔ · respuesta incorrecta → ✘ (la respuesta va por valor) */
const CASOS = {
  elegir: [{ tipo: "elegir", texto: "¿Qué animal ladra?", correcta: ["el perro"], incorrectas: ["el gato", "la vaca", "el caballo"] }, "el perro", "el gato"],
  vf: [{ tipo: "vf", texto: "El perro ladra", vf: true }, true, false],
  intrusa: [{ tipo: "intrusa", correcta: ["el lunes"], incorrectas: ["el perro", "el gato", "la vaca"] }, "el lunes", "la vaca"],
  hueco: [{ tipo: "hueco", texto: "Yo [tengo/tenía] fiebre" }, ["tenía"], ["estoy"]],
  ordena: [{ tipo: "ordena", texto: "Yo tengo dolor_de_cabeza" }, ["Yo", "tengo", "dolor de cabeza"], ["tengo", "Yo", "dolor de cabeza"]],
  letras: [{ tipo: "letras", texto: "perro" }, "perro", "porre"],
  anagrama: [{ tipo: "anagrama", texto: "fiebre", pista: "palavik" }, "fiebre", "fibre"],
  traduce: [{ tipo: "traduce", texto: "estoy cansado", correcta: ["olen väsinud", "ma olen väsinud"], idioma: "et" }, "ma olen väsinud", "olen haige"],
  dictado: [{ tipo: "dictado", texto: "estoy resfriado" }, "Estoy resfriado.", "estoy resfriada"],
  ahorcado: [{ tipo: "ahorcado", texto: "garganta", pista: "kurk" }, { g: "gartn" }, { g: "xyzwqkgar" }],
  clasifica: [{ tipo: "clasifica", texto: "fiebre", grupo: "TENER" }, "TENER", "ESTAR"],
  relaciona: [{ tipo: "relaciona", pares: [{ a: "la cabeza", b: "pea" }, { a: "la mano", b: "käsi" }, { a: "el pie", b: "jalg" }] }, { miss: 0 }, { miss: 2 }],
  voz: [{ tipo: "voz", texto: "Me duele la cabeza" }, { heard: "me duele la cabeza" }, { heard: "me duele el pie" }],
  elegir_audio: [{ tipo: "elegir_audio", texto: "el perro", correcta: ["el perro"], incorrectas: ["el gato", "la vaca"], media: { aud: "tts" } }, "el perro", "la vaca"]
};
const tipos14 = QM.TIPOS.filter(t => t !== "auto");
check("A0", tipos14.length === 14 && tipos14.every(t => CASOS[t]), "hay un caso de prueba para cada uno de los 14 tipos");
for (const t of tipos14) {
  const [q, bien, mal] = CASOS[t], I = VQ.preparar(q, ctx);
  check("A-" + t, QM.validar(q).length === 0 && I.tipo === t && VQ.corregir(I, bien).ok === true && VQ.corregir(I, mal).ok === false && !!I.sol,
    `${QM.ICO[t]} ${t}: valida, se prepara, ✔ con la respuesta correcta y ✘ con otra (solución «${I.sol}»)`);
}
/* sin respuesta → ✘ */
check("A15", tipos14.every(t => VQ.corregir(VQ.preparar(CASOS[t][0], ctx), null).ok === false && VQ.corregir(VQ.preparar(CASOS[t][0], ctx), "").ok === false), "sin respuesta: ✘ en todos los tipos");

/* B · lo que ve el alumno */
{ const I = VQ.preparar(CASOS.elegir[0], ctx);
  check("B1", I.opts.length === 4 && I.opts.filter(x => x.ok).length === 1 && I.opts.some(x => x.v === "el perro"), "Elegir: 4 opciones, una correcta"); }
{ const I = VQ.preparar({ tipo: "elegir", texto: "¿Qué es?", correcta: ["el perro"], auto_incorrectas: true }, ctx);
  check("B2", I.opts.length === 4 && I.opts.every(x => x.v === "el perro" || ctx.pool.includes(x.v)) && new Set(I.opts.map(x => x.v)).size === 4, "incorrectas automáticas: 3 del set, sin repetir ni la correcta"); }
{ const a = VQ.preparar(CASOS.elegir[0], ctx), b = VQ.preparar(CASOS.elegir[0], ctx), c = VQ.preparar(Object.assign({}, CASOS.elegir[0], { barajar: false }), ctx);
  check("B3", JSON.stringify(a.opts) === JSON.stringify(b.opts) && c.opts[0].v === "el perro" && c.opts.map(x => x.v).join() === "el perro,el gato,la vaca,el caballo", "misma semilla = mismo orden · sin barajar: en el orden escrito"); }
{ const I = VQ.preparar(CASOS.ordena[0], ctx);
  check("B4", I.fichas.length === 3 && I.fichas.some(f => f.v === "dolor de cabeza") && I.fichas.map(f => f.v).join(" ") !== "Yo tengo dolor de cabeza", "Ordena: «_» une trozos y las fichas salen desordenadas"); }
{ const I = VQ.preparar(CASOS.letras[0], ctx), A = VQ.preparar(CASOS.anagrama[0], ctx);
  check("B5", I.fichas.length === 5 && I.fichas.map(f => f.v).join("") !== "perro" && A.revuelta.length === 6 && A.revuelta.toLowerCase() !== "fiebre", "Letras y Anagrama: letras revueltas (nunca la palabra tal cual)"); }
{ const I = VQ.preparar({ tipo: "hueco", texto: "Yo [tengo] fiebre", modo: "elegir", incorrectas: ["estoy", "soy"] }, ctx);
  check("B6", I.modo === "elegir" && I.opts.map(x => x.v).sort().join() === "estoy,soy,tengo" && VQ.corregir(I, ["tengo"]).ok && !VQ.corregir(I, ["soy"]).ok, "Hueco en modo elegir: opciones = el hueco + incorrectas"); }
{ const I = VQ.preparar({ tipo: "hueco", texto: "Yo [tengo] fiebre y [estoy] cansado" }, ctx);
  check("B7", I.clave.length === 2 && VQ.corregir(I, ["tengo", "estoy"]).ok && !VQ.corregir(I, ["tengo", "soy"]).ok && I.sol === "Yo tengo fiebre y estoy cansado", "Hueco con dos huecos: cada uno con su clave"); }
{ const I = VQ.preparar(CASOS.clasifica[0], ctx), J = VQ.preparar({ tipo: "clasifica", texto: "cansado", grupo: "SER" }, ctx);
  check("B8", I.grupos.join() === "TENER,ESTAR" && J.grupos.join() === "TENER,ESTAR,SER", "Clasifica: los grupos del set (y el de la pregunta si falta)"); }
{ const I = VQ.preparar(CASOS.relaciona[0], ctx);
  check("B9", I.izq.length === 3 && I.der.length === 3 && I.der.join() !== "0,1,2", "Relaciona: la columna derecha sale desordenada"); }
{ const I = VQ.preparar(CASOS.ahorcado[0], ctx);
  check("B10", I.necesarias.sort().join("") === "agnrt" && I.fallosMax === 6 && !VQ.corregir(I, { g: "garntxyzwqk" }).ok, "Ahorcado: letras necesarias y 6 fallos como máximo"); }
{ const I = VQ.preparar({ tipo: "elegir", texto: "x", correcta: ["el perro"], incorrectas: ["el gato", "la vaca"], opciones: "imagen" }, Object.assign({}, ctx, { imgOf: w => w === "el perro" ? "img1" : "" }));
  check("B11", I.opciones === "imagen" && I.opts.find(x => x.v === "el perro").img === "img1" && I.opts.find(x => x.v === "el gato").img === "", "opciones en imagen: cada opción con su imagen (si la hay)"); }
check("B12", VQ.preparar(CASOS.traduce[0], ctx).idioma_o === "es" && VQ.preparar({ tipo: "traduce", texto: "koer", correcta: ["el perro"], idioma: "es" }, ctx).idioma_o === "et", "Traduce: idioma del texto por defecto (es → et · et → es)");
check("B13", VQ.preparar(CASOS.dictado[0], ctx).media.aud === "tts" && VQ.vozDe(VQ.preparar(CASOS.elegir_audio[0], ctx)) === "el perro" && VQ.vozDe(VQ.preparar({ tipo: "dictado", texto: "hola", media: { voz: "hola, buenos días" } }, ctx)) === "hola, buenos días",
  "voz automática: Dictado lee el texto · Elegir con audio, la correcta · «voz» lo cambia");

/* C · reglas: tildes, varias válidas, mayúsculas y signos */
const H = (t, extra) => VQ.preparar(Object.assign({ tipo: "dictado", texto: "está cansado" }, extra || {}), ctx);
{ const r = VQ.corregir(H(), "esta cansado"); check("C1", r.ok === false && r.aviso === "tilde", "tildes «exigir» (por defecto): sin tilde = ✘ con aviso"); }
{ const r = VQ.corregir(H(0, { tildes: "avisar" }), "esta cansado"); check("C2", r.ok === true && r.aviso === "tilde", "tildes «avisar»: sin tilde = ✔ con aviso"); }
{ const r = VQ.corregir(H(0, { tildes: "no" }), "esta cansado"); check("C3", r.ok === true && !r.aviso, "tildes «no importa»: ✔ sin aviso"); }
check("C4", VQ.corregir(H(), "¡ESTÁ cansado!").ok && VQ.corregir(H(), "  Está   cansado. ").ok, "mayúsculas, signos y espacios se ignoran siempre");
check("C5", !VQ.corregir(VQ.preparar({ tipo: "dictado", texto: "año" }, ctx), "ano").ok && VQ.corregir(VQ.preparar({ tipo: "dictado", texto: "año" }, ctx), "ano").aviso === null, "la ñ no es una tilde: «ano» ≠ «año» (sin aviso)");
check("C6", VQ.corregir(VQ.preparar({ tipo: "hueco", texto: "Yo [tengo/tenía] fiebre", tildes: "exigir" }, ctx), ["tenia"]).aviso === "tilde", "Hueco: [a/b] = varias válidas, también con la regla de tildes");
check("C7", VQ.corregir(VQ.preparar({ tipo: "traduce", texto: "koer", correcta: ["el perro", "perro"], idioma: "es" }, ctx), "Perro").ok, "Traduce: cualquiera de las válidas");
check("C8", VQ.corregir(VQ.preparar(CASOS.voz[0], ctx), { heard: "sí, me duele la cabeza" }).ok && VQ.corregir(VQ.preparar(CASOS.voz[0], ctx), { ok: true, manual: true }).ok && !VQ.corregir(VQ.preparar(CASOS.voz[0], ctx), { ok: false, manual: true }).ok,
  "Voz: vale si lo dice dentro de la frase · el profesor puede marcar ✔/✘");
check("C9", VQ.corregir(VQ.preparar({ tipo: "ordena", texto: "¿Dónde está el baño?" }, ctx), ["¿Dónde", "está", "el", "baño?"]).ok, "Ordena: los signos no cuentan");

/* D · 🎲 automático: la ficha de palabra se convierte en una pregunta concreta */
{ const q = { tipo: "auto", palabra: { es: "perro", art: "el", et: "koer", gap: "Mi ___ ladra" }, media: { img: "img9" } };
  const P = VQ.posiblesAuto(q, ctx).L, kinds = ["elegir", "elegir_et", "traduce", "dictado", "letras", "ahorcado", "hueco"];
  check("D1", kinds.every(k => P.includes(k)), "ficha completa: 7 formas posibles (" + P.join(", ") + ")");
  const all = kinds.map(k => [k, VQ.preparar(q, Object.assign({}, ctx, { auto: k }))]);
  check("D2", all.every(([k, I]) => I.src === "auto" && I.auto === k && VQ.corregir(I, ({ elegir: "el perro", elegir_et: "el perro", traduce: "perro", dictado: "el perro", letras: "perro", ahorcado: { g: "perro" }, hueco: ["perro"] })[k]).ok),
    "cada forma del 🎲 se corrige con la palabra");
  check("D3", all.find(x => x[0] === "elegir")[1].media.img === "img9" && all.find(x => x[0] === "traduce")[1].idioma_o === "et", "🎲 con imagen → Elegir con la imagen · con traducción → Traduce del estonio");
  const seen = new Set(); for (let i = 0; i < 40; i++) seen.add(VQ.preparar(q, { pool: ctx.pool, seed: "s" + i }).auto);
  check("D4", seen.size >= 4, "🎲 al azar: salen formas distintas (" + [...seen].join(", ") + ")"); }
check("D5", VQ.preparar({ tipo: "auto", palabra: { es: "yo" } }, {}).tipo === "dictado", "ficha mínima (palabra corta, sin más datos): Dictado");

/* E · texto de la respuesta dada (para los deberes y la vista previa) */
check("E1", VQ.textoDado(VQ.preparar(CASOS.vf[0], ctx), false) === "vqFalse" || VQ.textoDado(VQ.preparar(CASOS.vf[0], ctx), false) === "Falso", "V/F: la respuesta dada en texto");
check("E2", VQ.textoDado(VQ.preparar(CASOS.ordena[0], ctx), ["tengo", "Yo", "dolor de cabeza"]) === "tengo Yo dolor de cabeza" && VQ.textoDado(VQ.preparar(CASOS.relaciona[0], ctx), { miss: 2 }) === "✘ ×2", "Ordena y Relaciona: la respuesta dada en texto");

/* F · modelo v2 (14C): opciones, modo, idioma_o, voz · se conservan al cambiar de tipo y al importar */
{ const q = QM.normalizar({ tipo: "elegir", texto: "x", correcta: ["a"], incorrectas: ["b"], opciones: "imagen", modo: "raro", media: { aud: "tts", voz: "hola" } });
  check("F1", q.opciones === "imagen" && q.modo === undefined && q.media.voz === "hola" && QM.normalizar({ tipo: "elegir", opciones: "texto" }).opciones === undefined, "normalizar: opciones/voz se guardan; valores raros no"); }
{ const a = QM.cambiarTipo({ tipo: "elegir", texto: "¿Qué?", correcta: ["el perro"], opciones: "imagen" }, "intrusa"), b = QM.cambiarTipo({ tipo: "hueco", texto: "Yo [tengo] fiebre", modo: "elegir" }, "letras");
  check("F2", a.opciones === "imagen" && a.correcta[0] === "el perro" && b.texto === "tengo" && QM.cambiarTipo({ tipo: "hueco", texto: "Yo [tengo] fiebre" }, "dictado").texto === "Yo tengo fiebre", "cambiar de tipo conserva opciones y saca la palabra del hueco"); }
{ const r = VI.setDeJSON({ preguntas: [{ tipo: "hueco", texto: "Yo [tengo] fiebre", modo: "elegir", incorrectas: ["soy"] }, { tipo: "traduce", texto: "koer", correcta: "el perro", idioma: "es", idioma_o: "et" }, { tipo: "elegir", texto: "¿Qué es?", correcta: "el perro", opciones: "audio", voz: "el perro" }] }, {}, {});
  check("F3", !r.errores.length && r.qs[0].modo === "elegir" && r.qs[1].idioma_o === "et" && r.qs[2].opciones === "audio" && r.qs[2].media.voz === "el perro", "el importador JSON lee modo, idioma_o, opciones y voz"); }
{ const j = VI.parseJSON(VI.textoChatGPT("es").match(/\{[\s\S]*\n\}/)[0]); const r = VI.setDeJSON(j.value, j.locs, {});
  check("F4", j.ok && !r.errores.length && new Set(r.qs.map(q => q.tipo)).size === 15 && r.qs.some(q => q.modo === "elegir"), "el ejemplo del texto para ChatGPT se importa sin errores (15 tipos, con modo elegir)"); }

/* G · 14D: otras respuestas válidas, «Es exactamente / Contiene» y Relaciona con las parejas probadas */
{
  const cr = (q, r) => VQ.corregir(VQ.preparar(q, { seed: "g" }), r);
  check("G1", cr({ tipo: "dictado", texto: "estoy resfriado", otras: ["estoy constipado"] }, "estoy constipado").ok && !cr({ tipo: "dictado", texto: "estoy resfriado" }, "estoy constipado").ok, "Dictado: otras respuestas válidas");
  check("G2", cr({ tipo: "anagrama", texto: "coche", otras: ["carro"] }, "carro").ok && cr({ tipo: "voz", texto: "el coche", otras: ["el carro"] }, { heard: "el carro" }).ok, "Anagrama y Voz: otras válidas");
  check("G3", cr({ tipo: "traduce", texto: "auto", correcta: ["el coche"], otras: ["el carro"], idioma: "es" }, "el carro").ok, "Traduce: otras válidas se suman a sus traducciones");
  check("G4", cr({ tipo: "hueco", texto: "Tengo un [coche]", otras: ["carro"] }, ["carro"]).ok && !cr({ tipo: "hueco", texto: "Tengo un [coche] y una [moto]", otras: ["carro"] }, ["carro", "moto"]).ok, "Hueco: otras válidas solo con un hueco (con varios, [a/b])");
  const ex = { tipo: "dictado", texto: "el perro" }, ct = Object.assign({}, ex, { compara: "contiene" });
  check("G5", !cr(ex, "es el perro").ok && cr(ct, "es el perro").ok && cr(ct, "el perro").ok && !cr(ct, "el perrito").ok, "«Contiene»: vale si contiene la válida como palabras enteras (no partes de palabra)");
  check("G6", cr(Object.assign({}, ct, { texto: "el árbol" }), "es el arbol").aviso === "tilde" && !cr(Object.assign({}, ct, { texto: "el árbol" }), "es el arbol").ok, "«Contiene» respeta las reglas de tildes");
  const vz = { tipo: "voz", texto: "me duele la cabeza" };
  check("G7", cr(vz, { heard: "hoy me duele la cabeza" }).ok && !cr(Object.assign({}, vz, { compara: "exacta" }), { heard: "hoy me duele la cabeza" }).ok && cr(Object.assign({}, vz, { compara: "exacta" }), { heard: "me duele la cabeza" }).ok, "Voz: contiene por defecto (como siempre); «Es exactamente» = solo eso");
  const hc = { tipo: "hueco", texto: "Yo [tengo] fiebre", compara: "contiene" };
  check("G8", cr(hc, ["yo tengo"]).ok && !cr({ tipo: "hueco", texto: "Yo [tengo] fiebre" }, ["yo tengo"]).ok, "Hueco con «Contiene»");
  const rl = VQ.preparar({ tipo: "relaciona", pares: [{ a: "a", b: "1" }, { a: "b", b: "2" }, { a: "c", b: "3" }] }, { seed: "r" });
  check("G9", VQ.corregir(rl, { miss: 0, p: [[0, 0], [1, 1], [2, 2]] }).ok && !VQ.corregir(rl, { miss: 0, p: [[1, 0], [0, 0], [1, 1], [2, 2]] }).ok && !VQ.corregir(rl, { miss: 0, p: [[0, 0]] }).ok, "Relaciona: fallos contados con la clave; incompleta = ✘");
  check("G10", QM.normalizar({ tipo: "dictado", texto: "x", otras: "a | b", compara: "contiene" }).otras.join() === "a,b" && !QM.normalizar({ tipo: "dictado", texto: "x", compara: "raro" }).compara, "modelo: otras (lista) y compara (exacta | contiene)");
  check("G11", QM.cambiarTipo({ tipo: "dictado", texto: "x", otras: ["y"], compara: "contiene" }, "anagrama").otras.join() === "y", "cambiar de tipo conserva otras y compara");
  const legacyPrev = { tipo: "auto", palabra: { es: "coche" }, otras: ["carro"], compara: "contiene" };
  check("G12", QM.deLegacy({ type: "word", es: "coche" }, legacyPrev).otras.join() === "carro" && QM.deLegacy({ type: "word", es: "coche" }, legacyPrev).compara === "contiene", "el editor antiguo no los pierde (deLegacy con la pregunta anterior)");
}

console.log(`\n${ok}/${ok + bad} correctas`);
process.exit(bad ? 1 : 0);
