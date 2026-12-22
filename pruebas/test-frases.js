// VD Manager · v0.40-b6 (15E) · frases: TartuNLP/MyMemory con respaldo, qué se traduce, chivatos, modelo e importador (sin llamadas externas)
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const APP = process.argv[2] || path.join(__dirname, "..");
let pass = 0, fail = 0; const check = (id, yes, name, extra) => { if (yes) { pass++; console.log("PASS " + id + " " + name); } else { fail++; console.log("FAIL " + id + " " + name, extra === undefined ? "" : JSON.stringify(extra)); } };
const calls = []; let tartu = null, mm = null;
const json = (b, s = 200) => ({ ok: s < 300, status: s, json: async () => b });
const fetch = async (url, o = {}) => { url = String(url); const t = url.includes("tartunlp"); calls.push({ t, url, o, body: o.body ? JSON.parse(o.body) : null }); return t ? tartu(JSON.parse(o.body)) : mm(new URL(url)); };
const win = {}; const ctx = { window: win, localStorage: { getItem: () => null }, fetch, URL, TextEncoder, AbortController, setTimeout, clearTimeout, Map, JSON, String, Number, Error, TypeError };
vm.runInNewContext(fs.readFileSync(path.join(APP, "js/traduccion.js"), "utf8"), ctx); const T = win.VDTranslate;
global.VDTranslate = T; const QM = require(path.resolve(APP, "js/preguntas.js")), VQ = require(path.resolve(APP, "js/vq.js")), F = require(path.resolve(APP, "js/frases.js"));
const VI = require(path.resolve(APP, "js/importar.js"));
const okT = b => json({ result: b.text.map(x => "T:" + b.tgt + ":" + x) }), okM = u => json({ responseStatus: 200, responseData: { translatedText: "M:" + u.searchParams.get("langpair") + ":" + u.searchParams.get("q") } });
(async () => {
  tartu = okT; mm = okM; let r = await T.frases({ texts: ["Vali õige.", "Kus?"], source: "et", target: "en" });
  check("A1", calls.length === 1 && calls[0].t && r[0].text === "T:eng:Vali õige." && r[1].provider === "tartunlp", "et→en va a TartuNLP en una sola consulta", r);
  check("A2", calls[0].body.src === "est" && calls[0].body.application === "vd-manager" && calls[0].url === "https://api.tartunlp.ai/translation/v2", "códigos de 3 letras y la app identificada", calls[0].body);
  calls.length = 0; r = await T.frases({ texts: ["Elige."], source: "es", target: "et" }); check("A3", calls.length === 1 && !calls[0].t && r[0].provider === "mymemory", "es→et va a MyMemory", r);
  calls.length = 0; tartu = () => json({}, 503); r = await T.frases({ texts: ["Tere", "Jah"], source: "et", target: "ru" }); check("A4", r.every(x => x.provider === "mymemory") && calls.filter(c => c.t).length === 1, "si TartuNLP falla, MyMemory (y no se insiste)", r);
  calls.length = 0; tartu = okT; mm = () => json({}, 429); r = await T.frases({ texts: ["Uno", "Dos", "Tres"], source: "es", target: "en" }); check("A5", r.every(x => x.provider === "tartunlp") && calls.filter(c => !c.t).length === 1, "MyMemory agotado → TartuNLP, sin más consultas a MyMemory", r);
  calls.length = 0; mm = okM; r = await T.frases({ texts: Array.from({ length: 40 }, (_, i) => "Frase " + i), source: "es", target: "en" }); check("A6", calls.filter(c => !c.t).length === 25 && calls.filter(c => c.t).length === 1 && r.every(x => x.text), "25 a MyMemory por tanda y el resto a TartuNLP");
  tartu = () => json({}, 500); mm = () => json({}, 429); r = await T.frases({ texts: ["Nada"], source: "es", target: "ru" }); check("A7", r[0].error && !r[0].text, "sin ninguno de los dos: error, no texto inventado", r);
  tartu = b => json({ result: ["uno solo"] }); r = await T.frases({ texts: ["a b", "c d"], source: "et", target: "en" }); check("A8", r.every(x => x.error), "respuesta de TartuNLP que no cuadra: no se usa", r);
  tartu = okT; mm = u => json({ responseStatus: 200, responseData: { translatedText: "It&#39;s  &quot;ok&quot;" } }); r = await T.frases({ texts: ["Está bien, vale"], source: "es", target: "en" }); check("A9", r[0].text === 'It\'s "ok"', "entidades HTML limpias", r);
  const ac = new AbortController(); ac.abort(); let e = ""; try { await T.frases({ texts: ["x y"], source: "et", target: "en", signal: ac.signal }); } catch (x) { e = x.name; } check("A10", e === "AbortError", "cancelar corta");
  // modelo
  const q = QM.normalizar({ tipo: "elegir", texto: "¿Dónde?", texto_et: " Kus? ", texto_en: "Where?", texto_ru: "", expl: "x", expl_ru: "и", tr: ["texto_en", "texto_ru", "zzz"], correcta: ["a"], incorrectas: ["b"] });
  check("B1", q.texto_et === "Kus?" && q.texto_en === "Where?" && !("texto_ru" in q) && q.expl_ru === "и" && JSON.stringify(q.tr) === '["texto_en"]', "se guardan et, en y ru; las marcas 🤖, solo de lo que hay", q);
  check("B2", QM.enIdioma(q, "texto", "en") === "Where?" && QM.enIdioma(q, "texto", "es") === "" && QM.enIdioma({ titulo_et: "Maja" }, "titulo", "et") === "Maja", "enIdioma sirve para cualquier objeto (Historia)");
  check("B3", QM.cambiarTipo(q, "vf").texto_en === "Where?", "cambiar de tipo las conserva", QM.cambiarTipo(q, "vf"));
  const leg = QM.deLegacy(QM.aLegacy(q), q); check("B4", leg.texto_en === "Where?" && leg.texto_et === "Kus?" && leg.expl_ru === "и", "pasar por el formato anterior no las pierde", leg);
  // qué se traduce
  const D = (o, s) => F.dePregunta("q", QM.normalizar(o), s).map(i => i.campo + ":" + i.text);
  check("C1", D({ tipo: "hueco", texto: "Yo [tengo/tenía] fiebre", expl: "Tener + fiebre" }).join() === "texto:Yo ___ fiebre,expl:Tener + fiebre", "el hueco no manda la respuesta", D({ tipo: "hueco", texto: "Yo [tengo] fiebre" }));
  check("C2", !D({ tipo: "traduce", texto: "la casa", correcta: ["maja"] }).length && !D({ tipo: "dictado", texto: "el perro" }).length && !D({ tipo: "auto", palabra: { es: "perro" } }).length, "ni Traduce ni palabras sueltas");
  check("C3", D({ tipo: "ordena", texto: "Me duele dolor_de_cabeza" })[0] === "texto:Me duele dolor de cabeza" && D({ tipo: "dictado", texto: "el perro" }, { suelta: true }).length === 1, "Ordena sin guiones; en la ventana, también dictado");
  tartu = b => json({ result: b.text.map(x => x === "perro" ? "koer" : "Mis see on?") }); mm = () => json({}, 429);
  const its = [...F.dePregunta("a", QM.normalizar({ tipo: "elegir", texto: "perro", correcta: ["koer"], incorrectas: ["kass"] })), ...F.dePregunta("b", QM.normalizar({ tipo: "elegir", texto: "¿Qué es?", texto_en: "What?", correcta: ["koer"], incorrectas: ["kass"] })), ...F.dePregunta("c", QM.normalizar({ tipo: "elegir", texto: "¿Qué es?", correcta: ["x"], incorrectas: ["y"] }))];
  calls.length = 0; r = await F.traducir(its, { source: "es", targets: ["et"] });
  check("C4", r.length === 2 && !r.some(x => x.id === "a") && calls.filter(c => c.t)[0].body.text.length === 2, "la que daría la respuesta no se propone; textos repetidos, una consulta", r);
  r = await F.traducir(its, { source: "es", targets: ["en"] }); check("C5", !r.some(x => x.id === "b"), "lo que ya está escrito no se toca");
  // pieza común
  let L = "et"; const h = {}; const el = { innerHTML: "", querySelectorAll: () => [], querySelector: () => null, onclick: null, addEventListener() {} };
  VQ.setEnv({ t: k => k, lang: () => L, hydrate: null });
  const pinta = (o, op) => { const I = VQ.preparar(QM.normalizar(o), { seed: "1", pool: [] }); VQ.render(el, I, {}, op || { interactive: true, focus: false }); return el.innerHTML; };
  const Q = { tipo: "elegir", texto: "¿Dónde vive?", texto_et: "Kus ta elab?", texto_en: "Where?", texto_ru: "Где?", correcta: ["En Tallin"], incorrectas: ["En Tartu"], expl: "Vive = vivir", expl_et: "elama" };
  check("D1", /vqtrad vqtq" lang="et">Kus ta elab\?/.test(pinta(Q)), "el alumno en estonio lo ve debajo del enunciado"); L = "ru"; check("D2", pinta(Q).includes("Где?"), "en ruso, en ruso"); L = "es"; check("D3", !pinta(Q).includes("vqtrad"), "en español, solo el original"); L = "et";
  check("D4", !pinta({ tipo: "elegir", texto: "perro", texto_et: "koer", correcta: ["koer"], incorrectas: ["kass"] }).includes("vqtrad"), "si chiva la respuesta, no sale antes de contestar");
  check("D5", pinta({ tipo: "elegir", texto: "perro", texto_et: "koer", correcta: ["koer"], incorrectas: ["kass"] }, { reveal: true, resp: "koer", res: { ok: true } }).includes("vqtrad vqtq"), "al corregir, sí");
  check("D6", !pinta({ tipo: "traduce", texto: "la casa", texto_et: "maja", correcta: ["maja"], idioma: "et" }).includes("vqtrad") && !pinta({ tipo: "elegir_audio", texto: "el perro", texto_et: "Koer jookseb", correcta: ["el perro"], incorrectas: ["el gato"] }).includes("vqtrad"), "ni en Traduce ni cuando la pregunta es un audio");
  check("D7", pinta({ tipo: "hueco", texto: "Yo [tengo] fiebre", texto_et: "Mul ___ palavik" }).includes("Mul ___ palavik") && pinta({ tipo: "ordena", texto: "Me gusta el pan", texto_et: "Mulle maitseb leib" }).includes("Mulle maitseb leib") && pinta({ tipo: "vf", texto: "Es rojo", texto_et: "See on punane", vf: true }).includes("See on punane"), "también en hueco, ordena y V/F");
  check("D8", /Vive = vivir<div class="vqtrad" lang="et">elama/.test(pinta(Q, { reveal: true, resp: "En Tallin", res: { ok: true } })), "la explicación, con su traducción debajo");
  const au = VQ.preparar(QM.normalizar({ tipo: "auto", palabra: { es: "perro", et: "koer" }, expl: "Animal", expl_et: "Loom" }), { seed: "3", pool: ["gato", "vaca", "pez"] }); check("D9", au.expl_et === "Loom", "las 🎲 llevan la explicación traducida", au);
  // importador
  const im = VI.preguntasDeFilas([["tipo", "texto", "correcta", "incorrectas", "texto_et", "texto_en", "texto_ru", "expl", "expl_ru"], ["elegir", "¿Qué?", "a", "b|c", "Mis?", "What?", "Что?", "x", "и"]], "elegir"); check("E1", im.qs[0].texto_en === "What?" && im.qs[0].texto_ru === "Что?" && im.qs[0].expl_ru === "и", "Excel/CSV con las columnas nuevas", im);
  check("E2", VI.textoChatGPT("en").startsWith("Create a set") && VI.textoChatGPT("en").includes('"tipo"') && VI.textoChatGPT("ru").startsWith("Crea un set"), "texto para ChatGPT en inglés");
  console.log(`\n${pass}/${pass + fail} correctas`); process.exit(fail ? 1 : 0);
})();
