/* Fase 14A/14B · importador común (js/importar.js), sin navegador.   node test-importar.js [carpeta de la app]
   JSON con línea y columna en los errores (comas, comillas, cierres, ```json de ChatGPT) · flashcards desde JSON · pegado por tipo de pregunta
   (los 15 tipos; Clasifica en sus 3 formas) · CSV/Excel con cabecera · set del JSON de fase14.md §3.8 (errores por pregunta con línea, plantilla). */
const path = require("path");
const APP = path.resolve(process.argv[2] || path.join(__dirname, "..", "vdmanager"));
const QM = require(path.join(APP, "js", "preguntas.js")); global.QM = QM;
const I = require(path.join(APP, "js", "importar.js"));
let n = 0, okN = 0; const fails = [];
const ok = (name, cond, extra) => { n++; if (cond) { okN++; console.log("PASS " + name); } else { fails.push(name); console.log("FAIL " + name + (extra !== undefined ? " " + JSON.stringify(extra).slice(0, 300) : "")); } };

/* ---------- 1. JSON con líneas ---------- */
let r = I.parseJSON('{\n  "titulo": "x",\n  "preguntas": [\n    {"tipo": "vf", "texto": "a"}\n    {"tipo": "vf"}\n  ]\n}');
ok("J1 falta una coma entre preguntas → línea 4 (donde termina la anterior)", !r.ok && r.error.code === "coma" && r.error.line === 4, r.error);
r = I.parseJSON('{\n "a": 1,\n}'); ok("J2 coma de más antes de cerrar → «comasobra» en la línea 3", !r.ok && r.error.code === "comasobra" && r.error.line === 3, r.error);
r = I.parseJSON('{ “a”: 1 }'); ok("J3 comillas tipográficas “ ” → aviso propio", !r.ok && r.error.code === "comillasraras", r.error);
r = I.parseJSON("{ 'a': 1 }"); ok("J4 comillas simples → aviso propio", !r.ok && r.error.code === "comillassimples", r.error);
r = I.parseJSON('{\n "a": "hola\n}'); ok("J5 comillas sin cerrar → línea 2", !r.ok && r.error.code === "comillas" && r.error.line === 2, r.error);
r = I.parseJSON('{\n "a": [1, 2\n'); ok("J6 texto que se acaba → «fin»", !r.ok && r.error.code === "fin", r.error);
r = I.parseJSON('{ "a" 1 }'); ok("J7 falta «:» → dospuntos", !r.ok && r.error.code === "dospuntos", r.error);
r = I.parseJSON('{ a: 1 }'); ok("J8 nombre sin comillas → clave", !r.ok && r.error.code === "clave", r.error);
r = I.parseJSON('{"a":1} x'); ok("J9 texto sobrante → sobra", !r.ok && r.error.code === "sobra", r.error);
r = I.parseJSON(''); ok("J10 vacío → vacio", !r.ok && r.error.code === "vacio", r.error);
r = I.parseJSON('Aquí tienes tu set:\n```json\n{\n  "titulo": "T",\n  "preguntas": [ {"tipo": "dictado", "texto": "hola"} ]\n}\n```\n¡Suerte!');
ok("J11 JSON dentro de ```json … ``` de ChatGPT: se lee y los números de línea son los del texto pegado", r.ok && r.value.titulo === "T" && r.locs["/preguntas/0"] === 5, r);
r = I.parseJSON('{"a": "\\u00e1\\n", "b": [true, false, null, -1.5e2]}');
ok("J12 escapes, números, true/false/null", r.ok && r.value.a === "á\n" && r.value.b[3] === -150, r);
r = I.parseJSON('﻿{"a": 1}'); ok("J13 marca BOM al principio (archivos de Windows)", r.ok && r.value.a === 1);
ok("J14 la columna también se da", I.parseJSON('{\n  "a": 1 "b": 2\n}').error.col === 9, I.parseJSON('{\n  "a": 1 "b": 2\n}').error);

/* ---------- 2. celdas y nombres de archivo ---------- */
ok("C1 separador automático: tabulador > ; > « = » > « - »", JSON.stringify([I.celdas("a\tb;c"), I.celdas("a ; b"), I.celdas("a = b"), I.celdas("a - b"), I.celdas("dolor-de-cabeza")]) === JSON.stringify([["a", "b;c"], ["a", "b"], ["a", "b"], ["a", "b"], ["dolor-de-cabeza"]]));
ok("C2 separador elegido (coma)", JSON.stringify(I.celdas("perro, koer", ",")) === JSON.stringify(["perro", "koer"]));
ok("C3 nombre de archivo → palabra: «el_perro-2.png» → el + perro · «camión (3).jpg» → camión", JSON.stringify([I.palabraDeArchivo("el_perro-2.png"), I.palabraDeArchivo("camión (3).jpg"), I.palabraDeArchivo("dolor_de_cabeza.webp")]) === JSON.stringify([{ art: "el", w: "perro" }, { art: "", w: "camión" }, { art: "", w: "dolor de cabeza" }]));

/* ---------- 3. flashcards desde JSON ---------- */
r = I.parseJSON('{\n "titulo": "Animales",\n "descripcion": "granja",\n "idiomas": ["es","et"],\n "tarjetas": [\n  {"es": "el perro", "et": "koer", "imagen": "perro"},\n  {"et": ""},\n  ["gato", "kass"],\n  {"es": "vaca", "en": "cow"}\n ]\n}');
let f = I.flashDeJSON(r.value, r.locs);
ok("F1 flashcards: título, descripción, idiomas; artículo separado; imagen; lista [palabra, traducción]", f.titulo === "Animales" && f.desc === "granja" && f.tarjetas.length === 3 && f.tarjetas[0].art === "el" && f.tarjetas[0].v.es === "perro" && f.tarjetas[0].imagen === "perro" && f.tarjetas[1].v.et === "kass", f);
ok("F2 tarjeta vacía → error con su número y línea", f.errores.length === 1 && f.errores[0].n === 2 && f.errores[0].line === 7 && f.errores[0].code === "sinTexto", f.errores);
ok("F3 un idioma que no estaba en «idiomas» se añade (en)", f.idiomas.includes("en") && f.tarjetas[2].v.en === "cow");
f = I.flashDeJSON([{ "es": "rojo", "et": "punane" }], {}); ok("F4 una lista de tarjetas sin cabecera también vale", f.tarjetas.length === 1 && f.idiomas.join() === "es,et");
f = I.flashDeJSON({ "titulo": "x" }, {}); ok("F5 sin lista de tarjetas → error claro", f.errores[0] && f.errores[0].code === "sinTarjetas");

/* ---------- 4. pegado por tipo ---------- */
const P = (txt, tipo, opc) => I.preguntasDeTexto(txt, tipo, opc);
let p = P("TENER: fiebre, frío, hambre\nESTAR:\ncansado\nenfermo\nfeliz ; ESTAR\nsed ; tener", "clasifica");
ok("P1 Clasifica en sus 3 formas («GRUPO: a, b», bloque «GRUPO:» + líneas, «elemento ; grupo»); grupos sin repetir", p.qs.length === 7 && JSON.stringify(p.grupos) === '["TENER","ESTAR"]' && p.qs[6].grupo === "TENER" && p.qs[3].grupo === "ESTAR" && !p.errores.length, p);
const TENER = ["fiebre", "frío", "calor", "hambre", "sed", "sueño", "miedo", "prisa", "razón", "suerte", "dolor de cabeza", "dolor de muelas", "tos", "gripe", "catarro", "alergia", "ganas", "cuidado", "vergüenza", "celos"];
const ESTAR = ["cansado", "enfermo", "resfriado", "mareado", "triste", "contento", "nervioso", "aburrido", "preocupado", "enfadado", "tranquilo", "ocupado", "listo", "solo", "harto", "de pie", "sentado", "de vacaciones", "de buen humor", "en forma"];
p = P("TENER: " + TENER.join(", ") + "\nESTAR: " + ESTAR.join(", "), "clasifica");
ok("P2 ACEPTACIÓN 14B: lista de tener o estar en 2 líneas → 40 preguntas «Clasifica»", p.qs.length === 40 && p.qs.every(q => q.tipo === "clasifica" && q.grupo) && p.qs[39].grupo === "ESTAR" && p.qs[39].texto === "en forma", p.qs.length);
p = P("¿Qué animal ladra? ; el perro | perro ; el gato ; la vaca\n¿Capital de España? ; Madrid\nsin respuesta", "elegir");
ok("P3 Elegir: correcta con alternativas «|», incorrectas; solo correcta → incorrectas automáticas; sin correcta → error con su línea", p.qs.length === 2 && p.qs[0].correcta.join() === "el perro,perro" && p.qs[0].incorrectas.length === 2 && p.qs[1].auto_incorrectas === true && p.errores[0].line === 3 && p.errores[0].faltan.includes("correcta"), p);
p = P("El perro ladra ; V\nLos gatos vuelan ; falso\nEl sol es frío", "vf"); ok("P4 V/F: V/falso; sin V/F → error", p.qs.length === 2 && p.qs[0].vf === true && p.qs[1].vf === false && p.errores[0].faltan.includes("vf"), p);
p = P("el gato ; el lunes ; el martes ; el miércoles\nla mesa ; la silla", "intrusa"); ok("P5 Intrusa: intrusa + las demás (mínimo 2)", p.qs.length === 1 && p.qs[0].correcta[0] === "el gato" && p.qs[0].incorrectas.length === 3 && p.errores.length === 1, p);
p = P("Yo [tengo/tenía] fiebre\nYo tengo fiebre", "hueco"); ok("P6 Hueco: con [ ] vale, sin [ ] → error", p.qs.length === 1 && p.errores[0].faltan.includes("hueco"), p);
p = P("Yo tengo dolor_de_cabeza\nhola", "ordena"); ok("P7 Ordena: frase de 2+ trozos; una palabra → error", p.qs.length === 1 && p.errores.length === 1, p);
p = P("el perro ; koer | koera", "traduce", { idioma: "et" }); ok("P8 Traduce: traducciones válidas e idioma", p.qs[0].correcta.join() === "koer,koera" && p.qs[0].idioma === "et", p);
p = P("garganta ; kurk", "ahorcado"); ok("P9 Ahorcado: palabra y pista", p.qs[0].texto === "garganta" && p.qs[0].pista === "kurk");
p = P("perro = koer ; gato = kass ; vaca = lehm\nuno = üks ; dos = kaks", "relaciona"); ok("P10 Relaciona: 3–6 parejas por línea; 2 → error", p.qs.length === 1 && p.qs[0].pares.length === 3 && p.qs[0].pares[1].b === "kass" && p.errores.length === 1, p);
p = P("el perro ; koer ; dog", "auto"); ok("P11 🎲 automático (ficha de palabra): palabra, artículo y traducciones", p.qs[0].tipo === "auto" && p.qs[0].palabra.es === "perro" && p.qs[0].palabra.art === "el" && p.qs[0].palabra.en === "dog", p.qs[0]);
const simples = ["letras", "anagrama", "dictado", "voz"].map(t => P("resfriado", t)); ok("P12 letras, anagrama, dictado y voz: el texto", simples.every(x => x.qs.length === 1 && x.qs[0].texto === "resfriado"));
p = P("el perro ; el perro ; el gato", "elegir_audio"); ok("P13 Elegir con audio: voz automática", p.qs.length === 1 && p.qs[0].media && p.qs[0].media.aud === "tts", p.qs[0]);
p = P("# comentario\n\n  \nfiebre ; TENER", "clasifica"); ok("P14 líneas vacías y comentarios (#) se ignoran", p.qs.length === 1 && p.total === 1);
ok("P15 hay un formato de ejemplo para los 15 tipos", QM.TIPOS.every(t => I.FORMATOS[t]), QM.TIPOS.filter(t => !I.FORMATOS[t]));
const vistos = QM.TIPOS.map(t => [t, P(I.FORMATOS[t], t, { idioma: "et" })]);
ok("P16 el ejemplo de cada tipo se importa sin errores", vistos.every(([, x]) => x.qs.length >= 1 && !x.errores.length), vistos.filter(([, x]) => x.errores.length).map(([t, x]) => [t, x.errores]));

/* ---------- 5. CSV/Excel ---------- */
p = I.preguntasDeFilas([["tipo", "texto", "correcta", "incorrecta 1", "incorrecta 2", "grupo", "tiempo"], ["elegir", "¿Qué es?", "el perro", "el gato", "la vaca", "", "30"], ["clasifica", "fiebre", "", "", "", "TENER", ""], ["vf", "", "", "", "", "", ""]], "elegir");
ok("R1 CSV con cabecera de claves: tipo por fila, varias incorrectas, tiempo; la fila sin texto → error con su línea", p.qs.length === 2 && p.qs[0].incorrectas.length === 2 && p.qs[0].tiempo === 30 && p.qs[1].grupo === "TENER" && p.errores[0].line === 4, p);
p = I.preguntasDeFilas([["tipo", "texto", "correcta"], ["vf", "El sol es frío", "falso"], ["vf", "El perro ladra", "V"]], "elegir");
ok("R3 V/F escrito en la columna «correcta» también vale", p.qs.length === 2 && p.qs[0].vf === false && p.qs[1].vf === true && !p.qs[0].correcta, p);
p = I.preguntasDeFilas([["fiebre", "TENER"], ["cansado", "ESTAR"]], "clasifica"); ok("R2 CSV sin cabecera: columnas como el pegado (con el tipo elegido)", p.qs.length === 2 && p.qs[1].grupo === "ESTAR" && p.grupos.length === 2, p);

/* ---------- 6. set del JSON §3.8 ---------- */
const J = '{\n "titulo": "Tener o estar",\n "creacion": "manual",\n "tiempo": 20,\n "grupos": ["TENER", "ESTAR"],\n "preguntas": [\n' +
  '  { "tipo": "clasifica", "texto": "fiebre", "grupo": "TENER" },\n' +
  '  { "tipo": "ordena", "texto": "Yo tengo dolor de cabeza", "tiempo": 30 },\n' +
  '  { "tipo": "elegir", "texto": "¿Qué es?", "imagen": "perro", "correcta": "el perro", "incorrectas": ["el gato", "el caballo", "el pájaro"] },\n' +
  '  { "tipo": "hueco", "texto": "Mañana [estoy/estaré] de vacaciones" },\n' +
  '  { "tipo": "dictado", "texto": "estoy resfriado" },\n' +
  '  { "tipo": "clasifica", "texto": "cansado" },\n' +
  '  { "tipo": "volar", "texto": "x" }\n ]\n}';
r = I.parseJSON(J); let s = I.setDeJSON(r.value, r.locs, { img: n => n === "perro" ? "im_perro" : "" });
ok("S1 el ejemplo de fase14.md §3.8: cabecera (título, tiempo, grupos) y 5 preguntas buenas", s.set.titulo === "Tener o estar" && s.set.tiempo === 20 && s.grupos.join() === "TENER,ESTAR" && s.qs.length === 5 && s.qs[1].tiempo === 30 && s.qs[2].media.img === "im_perro", s);
ok("S2 errores por pregunta con su número y línea: «clasifica» sin grupo (pregunta 6, línea 12) y tipo desconocido (pregunta 7, línea 13)", s.errores.length === 2 && s.errores[0].n === 6 && s.errores[0].line === 12 && s.errores[0].faltan.includes("grupo") && s.errores[1].code === "tipo" && s.errores[1].line === 13, s.errores);
r = I.parseJSON('{"titulo": "Sopa", "creacion": "sopa", "palabras": ["perro", "gato", {"a": "vaca", "b": "lehm"}]}');
s = I.setDeJSON(r.value, r.locs, { plantillas: ["sopa", "crucigrama"] }); ok("S3 plantilla: «creacion»: «sopa» + palabras → elementos de la plantilla", s.plantilla === "sopa" && s.items.length === 3 && s.items[2].b === "lehm", s);
r = I.parseJSON('{"creacion": "laberinto", "palabras": ["a"]}'); s = I.setDeJSON(r.value, r.locs, { plantillas: ["sopa"] }); ok("S4 plantilla que no existe → error", s.errores[0] && s.errores[0].code === "plantilla");
r = I.parseJSON('[{"texto": "fiebre", "grupo": "TENER"}]'); s = I.setDeJSON(r.value, r.locs, { tipo: "clasifica" }); ok("S5 una lista de preguntas sin cabecera usa el tipo elegido", s.qs.length === 1 && s.qs[0].tipo === "clasifica" && s.grupos[0] === "TENER", s);
r = I.parseJSON('{"preguntas": [{"tipo": "relaciona", "pares": [["la cabeza", "pea"], {"a": "la mano", "b": "käsi"}, "el pie = jalg"]}, {"tipo": "auto", "texto": "el perro", "et": "koer"}]}');
s = I.setDeJSON(r.value, r.locs, {}); ok("S6 parejas en 3 formas y ficha 🎲 con traducción", s.qs.length === 2 && s.qs[0].pares.length === 3 && s.qs[1].palabra.et === "koer" && s.qs[1].palabra.art === "el", s);
ok("S7 todo lo importado pasa la validación del modelo único", s.qs.every(q => !QM.validar(q).length));
const ch = I.textoChatGPT("es"); const ej = ch.slice(ch.indexOf("{"), ch.lastIndexOf("}") + 1);
r = I.parseJSON(ej); s = r.ok ? I.setDeJSON(r.value, r.locs, {}) : null;
ok("S8 el ejemplo del texto para ChatGPT se importa sin errores y trae los 15 tipos", s && !s.errores.length && new Set(s.qs.map(q => q.tipo)).size === 15, s && s.errores);
ok("S9 texto para ChatGPT en estonio con el mismo ejemplo", I.textoChatGPT("et").includes('"tipo": "clasifica"') && I.textoChatGPT("et").includes("Teema"));

/* 14D: otras respuestas válidas y «Es exactamente / Contiene» en JSON y CSV */
{
  const rj = I.setDeJSON(I.parseJSON('{"titulo":"x","preguntas":[{"tipo":"dictado","texto":"estoy resfriado","otras":["estoy constipado"],"compara":"contiene"},{"tipo":"voz","texto":"hola","compara":"exacta"}]}').value);
  ok("T1 JSON: otras y compara", rj.qs[0].otras && rj.qs[0].otras[0] === "estoy constipado" && rj.qs[0].compara === "contiene" && rj.qs[1].compara === "exacta");
  const rc = I.preguntasDeFilas([["tipo", "texto", "otras", "compara"], ["dictado", "estoy resfriado", "estoy constipado|estoy acatarrado", "contiene"]]);
  ok("T2 CSV con cabecera: otras (con |) y compara", rc.qs.length === 1 && rc.qs[0].otras.length === 2 && rc.qs[0].compara === "contiene");
  ok("T3 el texto para ChatGPT explica otras y compara", I.textoChatGPT("es").includes('"otras"') && I.textoChatGPT("es").includes('"compara"') && I.textoChatGPT("et").includes('"otras"'));
}

console.log(`\n${okN}/${n} correctas`); if (fails.length) console.log("FALLOS:", fails.join(" | "));
process.exit(okN === n ? 0 : 1);
