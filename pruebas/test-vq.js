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
  elegir_audio: [{ tipo: "elegir_audio", texto: "el perro", correcta: ["el perro"], incorrectas: ["el gato", "la vaca"], media: { aud: "tts" } }, "el perro", "la vaca"],
  escribe: [{ tipo: "escribe", texto: "", media: { img: "i1" }, correcta: ["el perro"], contiene: ["perro"] }, "es un perro", "un gato"]
};
const tipos14 = QM.TIPOS.filter(t => t !== "auto");
check("A0", tipos14.length === 15 && tipos14.every(t => CASOS[t]), "hay un caso de prueba para cada uno de los 15 tipos (14 + ⌨ escribe)");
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
  check("B11", I.opts.every(x => !x.img) && I.opciones === "", "opciones en imagen sin imagen para todas: en palabras, nunca mezcladas (b6, F0)");
  const I2 = VQ.preparar({ tipo: "elegir", texto: "x", correcta: ["el perro"], incorrectas: ["el gato", "la vaca"], opciones: "imagen" }, Object.assign({}, ctx, { imgOf: w => ({ "el perro": "img1", "el gato": "img2", "la vaca": "img3" })[w] || "" }));
  check("B11b", I2.opciones === "imagen" && I2.opts.find(x => x.v === "el perro").img === "img1" && I2.opts.every(x => x.img), "opciones en imagen: cada opción con su imagen"); }
check("B12", VQ.preparar(CASOS.traduce[0], ctx).idioma_o === "es" && VQ.preparar({ tipo: "traduce", texto: "koer", correcta: ["el perro"], idioma: "es" }, ctx).idioma_o === "et", "Traduce: idioma del texto por defecto (es → et · et → es)");
check("B13", VQ.preparar(CASOS.dictado[0], ctx).media.aud === "tts" && VQ.vozDe(VQ.preparar(CASOS.elegir_audio[0], ctx)) === "el perro" && VQ.vozDe(VQ.preparar({ tipo: "dictado", texto: "hola", media: { voz: "hola, buenos días" } }, ctx)) === "hola, buenos días",
  "voz automática: Dictado lee el texto · Elegir con audio, la correcta · «voz» lo cambia");

/* C · reglas: tildes, varias válidas, mayúsculas y signos */
const H = (t, extra) => VQ.preparar(Object.assign({ tipo: "dictado", texto: "está cansado" }, extra || {}), ctx);
/* b5 (fase14-b6.md §3.7): las tildes las decide la partida (o.tc), no la pregunta */
{ const r = VQ.corregir(H(), "esta cansado", { tc: true }); check("C1", r.ok === false && r.aviso === "tilde", "b5 «Las tildes cuentan» marcada: sin tilde = ✘ con aviso"); }
{ const r = VQ.corregir(H(), "esta cansado"); check("C2", r.ok === true && r.aviso === "tilde", "b5 sin la casilla (por defecto): sin tilde = ✔ con aviso"); }
{ const r = VQ.corregir(H(0, { tildes: "exigir" }), "esta cansado"); check("C3", r.ok === true && r.aviso === "tilde", "b5 el campo tildes de la pregunta ya no manda (exigir guardado → ✔ con aviso)"); }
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
  check("F4", j.ok && !r.errores.length && new Set(r.qs.map(q => q.tipo)).size === 16 && r.qs.some(q => q.modo === "elegir"), "el ejemplo del texto para ChatGPT se importa sin errores (16 tipos, con modo elegir y ⌨ escribe)"); }

/* G · 14D: otras respuestas válidas, «Es exactamente / Contiene» y Relaciona con las parejas probadas */
{
  const cr = (q, r) => VQ.corregir(VQ.preparar(q, { seed: "g" }), r);
  check("G1", cr({ tipo: "dictado", texto: "estoy resfriado", otras: ["estoy constipado"] }, "estoy constipado").ok && !cr({ tipo: "dictado", texto: "estoy resfriado" }, "estoy constipado").ok, "Dictado: otras respuestas válidas");
  check("G2", cr({ tipo: "anagrama", texto: "coche", otras: ["carro"] }, "carro").ok && cr({ tipo: "voz", texto: "el coche", otras: ["el carro"] }, { heard: "el carro" }).ok, "Anagrama y Voz: otras válidas");
  check("G3", cr({ tipo: "traduce", texto: "auto", correcta: ["el coche"], otras: ["el carro"], idioma: "es" }, "el carro").ok, "Traduce: otras válidas se suman a sus traducciones");
  check("G4", cr({ tipo: "hueco", texto: "Tengo un [coche]", otras: ["carro"] }, ["carro"]).ok && !cr({ tipo: "hueco", texto: "Tengo un [coche] y una [moto]", otras: ["carro"] }, ["carro", "moto"]).ok, "Hueco: otras válidas solo con un hueco (con varios, [a/b])");
  const ex = { tipo: "dictado", texto: "el perro" }, ct = Object.assign({}, ex, { compara: "contiene" });
  check("G5", !cr(ex, "es el perro").ok && cr(ct, "es el perro").ok && cr(ct, "el perro").ok && !cr(ct, "el perrito").ok, "«Contiene»: vale si contiene la válida como palabras enteras (no partes de palabra)");
  const crT = (q, r) => VQ.corregir(VQ.preparar(q, { seed: "g" }), r, { tc: true });
  check("G6", crT(Object.assign({}, ct, { texto: "el árbol" }), "es el arbol").aviso === "tilde" && !crT(Object.assign({}, ct, { texto: "el árbol" }), "es el arbol").ok && cr(Object.assign({}, ct, { texto: "el árbol" }), "es el arbol").ok, "«Contiene» respeta la regla de tildes de la partida");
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

/* H · 3A-0: ⌨ Escribe, imágenes elegidas a mano (respuestas y parejas), Clasifica con elemento-imagen */
{
  const cr = (q, r) => VQ.corregir(VQ.preparar(q, { seed: "h" }), r);
  const es = { tipo: "escribe", texto: "", media: { img: "perro1" }, correcta: ["el perro"], contiene: ["perro"], tildes: "exigir" };
  check("H1", QM.validar(es).length === 0 && QM.validar({ tipo: "escribe", texto: "¿Qué es?" }).includes("correcta") && QM.validar({ tipo: "escribe", contiene: ["x"] }).length === 0, "⌨ Escribe: enunciado opcional; hace falta al menos una respuesta válida (exacta o contiene)");
  check("H2", cr(es, "El perro.").ok && cr(es, "es un perro").ok && !cr(es, "un gato").ok && !cr({ tipo: "escribe", correcta: ["el perro"] }, "es el perro").ok, "⌨ Escribe: cada respuesta con su modo (= exacta, ↔ contiene)");
  const ac = { tipo: "escribe", correcta: ["el árbol"], contiene: ["camión"] };
  const crT = (q, r) => VQ.corregir(VQ.preparar(q, { seed: "h" }), r, { tc: true });
  check("H3", crT(ac, "el arbol").aviso === "tilde" && !crT(ac, "el arbol").ok && cr(ac, "un camion rojo").ok && cr(ac, "un camion rojo").aviso === "tilde" && cr({ tipo: "escribe", correcta: ["cansado/a"] }, "cansada").ok, "⌨ Escribe: tildes y género como siempre");
  const I = VQ.preparar(es, {});
  check("H4", I.sol === "el perro" && VQ.ESCRIBE(I) && VQ.textoDado(I, "perro") === "perro", "⌨ Escribe: solución, se escribe (la Pizarra la marca el profe) y respuesta dada");
  const c1 = QM.cambiarTipo({ tipo: "auto", palabra: { es: "perro", art: "el" }, media: { img: "x" } }, "escribe"), c2 = QM.cambiarTipo({ tipo: "dictado", texto: "estoy cansado", otras: ["estoy cansada"], compara: "contiene" }, "escribe"), c3 = QM.cambiarTipo(es, "dictado");
  check("H5", c1.correcta[0] === "el perro" && !c1.texto && c1.media.img === "x" && c2.contiene.join() === "estoy cansado,estoy cansada" && !c2.correcta && !c2.otras && c3.texto === "el perro", "cambiar de tipo a ⌨ Escribe y de vuelta: la respuesta pasa a «Respuestas válidas» (y al revés)");
  const el = { tipo: "elegir", texto: "¿Cuál es el perro?", correcta: ["perro"], incorrectas: ["gato", "vaca"], imgc: ["ip"], imgi: ["ig", "iv"] }, Ie = VQ.preparar(el, { seed: "x" });
  const Im = VQ.preparar(Object.assign({}, el, { imgi: ["", "iv"] }), { seed: "x" });
  check("H6", Ie.opts.find(o => o.v === "perro").img === "ip" && Ie.opts.find(o => o.v === "vaca").img === "iv" && Ie.opts.find(o => o.v === "gato").img === "ig" && Im.opts.find(o => o.v === "vaca").img === "iv" && !Im.opts.find(o => o.v === "gato").img && VQ.corregir(Ie, "perro").ok, "🔘 Elegir: imagen elegida a mano en cada respuesta (por valor); las del profe se respetan aunque falte en alguna");
  const n1 = QM.normalizar({ tipo: "elegir", correcta: ["", "perro"], imgc: ["a", "b"], incorrectas: ["gato", ""], imgi: ["c", "d"] });
  check("H7", n1.correcta.join() === "perro" && n1.imgc.join() === "b" && n1.incorrectas.join() === "gato" && n1.imgi.join() === "c" && !QM.normalizar({ tipo: "elegir", correcta: ["x"], imgc: [""] }).imgc, "modelo: las imágenes van alineadas con su respuesta al limpiar");
  const iz = { tipo: "intrusa", correcta: ["lunes"], imgc: ["il"], incorrectas: ["perro", "gato", "vaca"], imgi: ["ip", "ig", "iv"] }, Ii = VQ.preparar(iz, { seed: "i" });
  check("H8", Ii.opts.every(o => !!o.img) && VQ.corregir(Ii, "lunes").ok, "🕵 Intrusa: imagen en cada respuesta");
  const rl = { tipo: "relaciona", pares: [{ a: "", ia: "i1", b: "koer" }, { a: "gato", ia: "i2", b: "", ib: "j2" }, { a: "vaca", b: "lehm" }] }, Ir = VQ.preparar(rl, { seed: "r" });
  check("H9", QM.validar(rl).length === 0 && Ir.pares[0].img === "i1" && Ir.pares[1].imgB === "j2" && !Ir.pares[2].img && VQ.corregir(Ir, { miss: 0, p: [[0, 0], [1, 1], [2, 2]] }).ok && !QM.validar({ tipo: "relaciona", pares: [{ a: "", b: "x" }, { a: "y", b: "z" }, { a: "w", b: "v" }] }).length === false, "🔗 Relaciona: imagen en los dos lados; cada lado con texto o imagen");
  check("H10", QM.normalizar(rl).pares[0].ia === "i1" && QM.normalizar(rl).pares[1].ib === "j2" && !("ia" in QM.normalizar(rl).pares[2]), "modelo: pares con ia / ib");
  const cl = { tipo: "clasifica", media: { img: "c1" }, grupo: "ANIMALES" };
  check("H11", QM.validar(cl).length === 0 && QM.validar({ tipo: "clasifica", grupo: "X" }).includes("texto") && cr(cl, "ANIMALES").ok, "🗂 Clasifica: elemento solo imagen (sin texto obligatorio)");
  const M = req("motor.js"), C = M.construir({ sets: [{ id: "s", qs: [Object.assign({ id: "a" }, rl), Object.assign({ id: "b" }, el), Object.assign({ id: "c" }, es)] }], game: "tenis", seed: 1 });
  check("H12", ["i1", "i2", "j2", "ip", "iv", "perro1"].every(x => C.ids.includes(x)) && C.qs.find(q => q.I && q.I.tipo === "escribe").dl === 4, "motor: copia a la sala las imágenes de respuestas y parejas; ⌨ Escribe = nivel 4 en duelos");
  const r = VI.setDeJSON({ preguntas: [{ tipo: "escribe", texto: "", imagen: "perro", correcta: ["el perro"], contiene: "perro|perrito" }, { tipo: "relaciona", pares: [{ imagen_a: "perro", b: "koer" }, { a: "gato", b: "kass" }, { a: "vaca", b: "lehm" }] }] }, {}, { img: n => n === "perro" ? "IMG1" : "" });
  check("H13", !r.errores.length && r.qs[0].contiene.join() === "perro,perrito" && r.qs[0].media.img === "IMG1" && r.qs[1].pares[0].ia === "IMG1" && r.qs[1].pares[0].a === "perro", "importador: ⌨ escribe con «contiene» y parejas con imagen_a / imagen_b");
  const t1 = VI.preguntasDeTexto("¿Cómo se dice koer? ; el perro | perro\nla casa", "escribe");
  check("H14", !t1.errores.length && t1.qs[0].correcta.join() === "el perro,perro" && t1.qs[0].texto === "¿Cómo se dice koer?" && t1.qs[1].correcta.join() === "la casa" && !t1.qs[1].texto, "pegado de ⌨ Escribe: «enunciado ; válida | otra» o solo la respuesta");
  /* idiomas y tiempo libre */
  const W = [["perro", "el", "koer", "i1"], ["gato", "el", "kass", "i2"], ["vaca", "la", "lehm", "i3"], ["cerdo", "el", "siga", ""], ["pato", "el", "part", "i5"], ["oveja", "la", "lammas", "i6"], ["pollo", "el", "kana", "i7"]]
    .map(([es, art, et, img]) => ({ type: "word", es, art, et, img, L: { es: art + " " + es, et }, main: "es", setName: "Talu" }));
  const R1 = QM.desdeFlashcards(W, "relaciona", { pal: "et", par: "img" });
  check("H15", R1.qs.length === 1 && R1.qs[0].pares.length === 6 && R1.qs[0].pares.every(p => p.ia && /^[a-zõäöü]+$/.test(p.b)) && R1.qs[0].idioma === "et" && R1.salta.join() === "siga" && QM.validar(R1.qs[0]).length === 0,
    "desde Flashcards: Relaciona 🖼 ↔ palabra EN ESTONIO (las palabras sin imagen no entran; de 3 a 6 parejas por pregunta)");
  const R2 = QM.desdeFlashcards(W.concat(W.map(w => Object.assign({}, w, { es: w.es + "2", L: { es: w.L.es + "2", et: w.L.et + "2" } }))), "relaciona", { pal: "es", par: "et" });
  check("H16", R2.qs.length === 3 && R2.qs.every(q => q.pares.length >= 3 && q.pares.length <= 6) && R2.qs[0].pares[0].b === "el perro" && R2.qs[0].pares[0].a === "koer" && !R2.qs[0].idioma, "Relaciona con 14 palabras → 3 preguntas de 4–5 parejas; español con artículo");
  const R3 = QM.desdeFlashcards(W.slice(0, 2), "auto", { pal: "et", par: "img" }), R4 = QM.desdeFlashcards(W.slice(0, 2), "auto", { pal: "es" });
  check("H17", R3.aResp === 2 && R3.qs[0].tipo === "escribe" && R3.qs[0].correcta[0] === "koer" && R3.qs[0].media.img === "i1" && R4.qs[0].tipo === "auto" && !R4.qs[0].x, "🎲 solo en español: en estonio pasa a ⌨ Respuesta (con aviso); en español, la ficha de siempre (sin campos de más)");
  const R5 = QM.desdeFlashcards(W.slice(0, 3), "traduce", { pal: "es", par: "et" }), R6 = QM.desdeFlashcards(W.slice(0, 3), "clasifica", { pal: "et", par: "img", setIdioma: "et" });
  check("H18", R5.qs[0].texto === "el perro" && R5.qs[0].correcta[0] === "koer" && R5.qs[0].idioma_o === "es" && R5.qs[0].idioma === "et" && R6.qs[0].grupo === "Talu" && R6.qs[0].texto === "koer" && !R6.qs[0].idioma, "Traduce: la palabra se ve y se escribe su pareja (el perro → koer) · Clasifica con grupo = set de Flashcards; idioma del set = estonio → no hace falta en cada pregunta");
  const Iet = VQ.preparar({ tipo: "escribe", correcta: ["koer"], idioma: "et" }, {}), Iset = VQ.preparar({ tipo: "dictado", texto: "koer" }, { idioma: "et" }), Ies = VQ.preparar({ tipo: "dictado", texto: "perro" }, {});
  check("H19", Iet.idioma === "et" && Iset.idioma === "et" && Ies.idioma === "es" && QM.cambiarTipo({ tipo: "traduce", texto: "koer", idioma_o: "et", idioma: "es", correcta: ["perro"] }, "dictado").idioma === "et", "idioma de la respuesta: el de la pregunta o, si no tiene, el del set (voz, teclado); de Traduce a Dictado, el del texto");
  check("H20", QM.normalizar({ tipo: "vf", texto: "x", vf: true, tiempo: 7 }).tiempo === 7 && QM.normalizar({ tipo: "vf", tiempo: 4 }).tiempo === 4 && QM.normalizar({ tipo: "vf", tiempo: 2 }).tiempo === 3 && QM.normalizar({ tipo: "vf", tiempo: 900 }).tiempo === 600 && QM.normalizar({ tipo: "vf", tiempo: 0 }).tiempo === 0
    && QM.validar({ tipo: "vf", texto: "x", vf: true, tiempo: 4 }).length === 0 && M.tiempoDe({ tiempo: 450 }) === 450, "⏱ tiempo libre: 7 s y 4 s se guardan tal cual; de 3 a 600; 0 = sin límite");
}

console.log(`\n${ok}/${ok + bad} correctas`);
process.exit(bad ? 1 : 0);
