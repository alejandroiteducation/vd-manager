// VD Manager · v0.37.1 · respuestas con género, automático: QM.variantes (js/preguntas.js), QG.check de los juegos actuales (js/qgen.js)
// y VQ.corregir de la pieza común (js/vq.js). Sin navegador.   node test-genero.js [../vdmanager]
//   Una barra al final de la palabra = variante de género/número (aburrido/a, trabajador/a, español/a, inglés/a, cansados/as, el/la estudiante).
//   Palabras enteras a los dos lados (tengo/tenía) = cualquiera de las dos. Números (24/7) y [en/a] no se tocan.
"use strict";
const path = require("path");
const APP = process.argv[2] || path.join(__dirname, "..", "vdmanager");
const req = f => { try { return require(path.resolve(APP, "js", f)); } catch (e) { return require(path.join(__dirname, "..", "js", f)); } };
const QM = req("preguntas.js"); global.QM = QM;
const VQ = req("vq.js"), QG = req("qgen.js");
let ok = 0, bad = 0;
const check = (id, cond, msg, extra) => { if (cond) { ok++; console.log("PASS " + id + " " + msg); } else { bad++; console.log("FAIL " + id + " " + msg + (extra !== undefined ? " · " + JSON.stringify(extra) : "")); } };
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

/* A · QM.variantes: lo que se acepta para cada forma */
const CASOS = [
  ["aburrido/a", ["aburrido", "aburrida", "aburrido/a"]],
  ["trabajador/a", ["trabajador", "trabajadora"]],
  ["español/a", ["español", "española"]],
  ["inglés/a", ["inglés", "inglesa"]],
  ["alemán/a", ["alemán", "alemana"]],
  ["cansados/as", ["cansados", "cansadas"]],
  ["el/la estudiante", ["el estudiante", "la estudiante", "estudiante"]],
  ["tengo/tenía", ["tengo", "tenía"]],
  ["aburrida/o", ["aburrida", "aburrido"]],
  ["Estoy cansado/a.", ["Estoy cansado.", "Estoy cansada."]],
  ["un/a amigo/a", ["un amigo", "una amiga"]]
];
for (const [s, want] of CASOS) { const v = QM.variantes(s); check("A-" + s, want.every(w => v.includes(w)), `«${s}» → ${want.join(", ")}`, v); }
check("A-tilde", !QM.variantes("inglés/a").includes("inglésa") && !QM.variantes("alemán/a").includes("alemána"), "inglés/a → «inglesa» (sin tilde), nunca «inglésa»");
check("A-sin", same(QM.variantes("perro"), ["perro"]) && same(QM.variantes("Me duele la cabeza"), ["Me duele la cabeza"]), "sin barra: la respuesta tal cual");
check("A-num", same(QM.variantes("24/7"), ["24/7"]) && same(QM.variantes("1/2"), ["1/2"]), "con números (24/7, 1/2) no se toca nada");
check("A-cortas", !QM.variantes("en/a").includes("ena") && QM.variantes("en/a").includes("a") && QM.variantes("y/o").includes("o") && !QM.variantes("y/o").includes("yo"), "palabras cortas enteras (en/a, y/o) = cualquiera de las dos, sin inventar «ena» ni «yo»");
check("A-tope", QM.variantes("a/b c/d e/f g/h i/j k/l m/n").length <= 65, "muchas barras: como mucho 64 combinaciones");

/* B · juegos actuales (QG.check, «escribir»): q.a y las otras válidas (q.al) */
const W = (a, al) => ({ t: "qwrite", a, al: al || [] });
check("B1", ["aburrido", "aburrida", "Aburrida.", "aburrido/a"].every(g => QG.check(W("aburrido/a"), g)) && !QG.check(W("aburrido/a"), "aburrid") && !QG.check(W("aburrido/a"), "a"), "aburrido/a: aburrido, aburrida, aburrido/a ✔ · «aburrid» y «a» ✘");
check("B2", QG.check(W("trabajador/a"), "trabajadora") && QG.check(W("trabajador/a"), "trabajador") && !QG.check(W("trabajador/a"), "trabajadoro"), "trabajador/a → trabajador, trabajadora");
check("B3", QG.check(W("español/a"), "española") && QG.check(W("inglés/a"), "Inglesa") && QG.check(W("inglés/a"), "inglés"), "español/a → española · inglés/a → inglés, inglesa");
check("B4", !QG.check(W("inglés/a"), "ingles", { tc: true }) && QG.check(W("inglés/a"), "ingles") && QG.accentSlip(W("inglés/a"), "ingles"), "inglés/a: «ingles» = fallo con las tildes que cuentan, acierto sin ellas, y siempre el aviso de tilde (b5)");
check("B5", QG.check(W("cansados/as"), "cansadas") && QG.check(W("cansados/as"), "cansados") && !QG.check(W("cansados/as"), "cansada"), "cansados/as → cansados, cansadas (no «cansada»)");
check("B6", ["el estudiante", "la estudiante", "estudiante"].every(g => QG.check(W("el/la estudiante"), g)) && !QG.check(W("el/la estudiante"), "los estudiantes"), "el/la estudiante → el estudiante, la estudiante, estudiante");
check("B7", QG.check(W("tengo/tenía"), "tenía") && QG.check(W("tengo/tenía"), "tengo") && !QG.check(W("tengo/tenía"), "tiene"), "tengo/tenía = cualquiera de las dos");
check("B8", QG.check(W("Estoy contento", ["Estoy contento/a"]), "estoy contenta"), "también en «otras respuestas válidas» de la ficha (alt)");
check("B9", QG.check(W("perro"), "Perro") && !QG.check(W("perro"), "perra") && QG.check(W("24/7"), "24/7") && !QG.check(W("24/7"), "7"), "sin barra todo sigue igual (perro ≠ perra) · 24/7 no acepta «7»");

/* C · pieza común (VQ.corregir): Traduce, Dictado, Anagrama, Hueco, Voz, con las reglas de tildes */
const cor = (q, r) => VQ.corregir(VQ.preparar(q, { seed: "g" }), r);
const tr = { tipo: "traduce", texto: "olen väsinud", correcta: ["estoy cansado/a"], idioma: "es", idioma_o: "et" };
check("C1", cor(tr, "Estoy cansada.").ok && cor(tr, "estoy cansado").ok && !cor(tr, "estoy cansados").ok, "Traduce «estoy cansado/a» → estoy cansado, estoy cansada ✔ · cansados ✘");
const tr2 = { tipo: "traduce", texto: "inglane", correcta: ["inglés/a"], idioma: "es", idioma_o: "et" };
const ex = VQ.corregir(VQ.preparar(tr2, { seed: "g" }), "ingles", { tc: true }), av = cor(tr2, "ingles");
check("C2", cor(tr2, "inglesa").ok && !ex.ok && ex.aviso === "tilde" && av.ok && av.aviso === "tilde", "inglés/a con la regla de la partida: inglesa ✔ · «ingles» con tildes que cuentan ✘+aviso · sin ellas ✔+aviso (b5)", [ex, av]);
const di = { tipo: "dictado", texto: "Soy trabajador/a" };
check("C3", cor(di, "soy trabajadora").ok && cor(di, "Soy trabajador.").ok && !cor(di, "soy trabaja").ok, "Dictado «Soy trabajador/a» → trabajador, trabajadora");
const hu = { tipo: "hueco", texto: "Ella está [cansado/a] hoy" };
check("C4", cor(hu, ["cansada"]).ok && cor(hu, ["cansado"]).ok && !cor(hu, ["a"]).ok, "Hueco [cansado/a]: cansado, cansada ✔ · «a» ✘ (antes valía)");
check("C5", cor({ tipo: "hueco", texto: "Voy [en/a] casa" }, ["a"]).ok && cor({ tipo: "hueco", texto: "Voy [en/a] casa" }, ["en"]).ok && cor({ tipo: "hueco", texto: "Yo [tengo/tenía] fiebre" }, ["tenía"]).ok, "Hueco [en/a] y [tengo/tenía]: cualquiera de las palabras (como antes)");
check("C6", VQ.preparar(hu, {}).sol === "Ella está cansado hoy", "la solución del hueco sigue siendo la primera forma");
check("C7", cor({ tipo: "voz", texto: "Estoy cansado/a" }, { heard: "estoy cansada" }).ok && !cor({ tipo: "voz", texto: "Estoy cansado/a" }, { heard: "estoy" }).ok, "Voz «Estoy cansado/a»: «estoy cansada» ✔");
check("C8", cor({ tipo: "traduce", texto: "koer", correcta: ["el perro"], idioma: "es" }, "el perro").ok && !cor({ tipo: "traduce", texto: "koer", correcta: ["el perro"], idioma: "es" }, "la perra").ok, "sin barra todo sigue igual");
check("C9", cor({ tipo: "traduce", texto: "õpilane", correcta: ["el/la estudiante"], idioma: "es" }, "La estudiante").ok && cor({ tipo: "traduce", texto: "õpilane", correcta: ["el/la estudiante"], idioma: "es" }, "estudiante").ok, "Traduce «el/la estudiante» → la estudiante, estudiante");

/* D · 14D (§2.31, opción A): con varias barras, el género es COHERENTE (todo masculino o todo femenino) */
const V2 = s => QM.variantes(s);
check("D1", V2("los/as alumnos/as").includes("los alumnos") && V2("los/as alumnos/as").includes("las alumnas") && !V2("los/as alumnos/as").includes("los alumnas") && !V2("los/as alumnos/as").includes("las alumnos"), "los/as alumnos/as → los alumnos · las alumnas (nunca «los alumnas»)", V2("los/as alumnos/as"));
check("D2", same(V2("tengo/tenía un/a hermano/a").filter(x => !x.includes("/")), ["tengo un hermano", "tengo una hermana", "tenía un hermano", "tenía una hermana"]), "palabras enteras libres (tengo/tenía) × género coherente (un/a hermano/a) = 4 frases", V2("tengo/tenía un/a hermano/a"));
check("D3", V2("el/la profesor/a está cansado/a").includes("la profesora está cansada") && V2("el/la profesor/a está cansado/a").includes("profesor está cansado") && !V2("el/la profesor/a está cansado/a").includes("la profesora está cansado") && !V2("el/la profesor/a está cansado/a").includes("el profesor está cansada"), "el/la profesor/a está cansado/a: artículo, nombre y adjetivo concuerdan (el artículo se puede omitir)");
check("D4", V2("aburrida/o y cansado/a").includes("aburrida y cansada") && V2("aburrida/o y cansado/a").includes("aburrido y cansado") && !V2("aburrida/o y cansado/a").includes("aburrida y cansado"), "da igual el orden de la barra (aburrida/o con cansado/a): concuerdan por género");
check("D5", same(V2("aburrido/a"), ["aburrido", "aburrida", "aburrido/a"]) && V2("el/la estudiante").includes("estudiante"), "con una sola barra, todo como en la v0.37.1");
const L2 = { t: "qwrite", a: "Los/as alumnos/as están cansados/as", al: [] };
check("D6", QG.check(L2, "las alumnas están cansadas") && QG.check(L2, "Los alumnos están cansados.") && !QG.check(L2, "los alumnas están cansados"), "también en los juegos de siempre (QG.check)");
check("D7", cor({ tipo: "dictado", texto: "Los/as alumnos/as están contentos/as" }, "las alumnas están contentas").ok && !cor({ tipo: "dictado", texto: "Los/as alumnos/as están contentos/as" }, "los alumnas están contentos").ok, "y en la pieza común (Dictado)");

console.log(`\n${ok}/${ok + bad} correctas`);
process.exit(bad ? 1 : 0);
