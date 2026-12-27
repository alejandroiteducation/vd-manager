/* VD Manager · v0.39-b5 «Tipos de pregunta» (fase14-b6.md §2): catálogo común de grupos, tipos del editor y formas del 🎲 (js/formas.js),
   y la regla de tildes de la partida en los dos motores (QG.check y VQ.corregir), sin navegador.   node test-formas.js [carpeta de la app] */
const path = require("path");
const APP = path.resolve(process.argv[2] || path.join(__dirname, "../vdmanager"));
global.window = global;
const QM = require(path.join(APP, "js/preguntas.js")); global.QM = QM;
const FORMAS = require(path.join(APP, "js/formas.js"));
const QG = require(path.join(APP, "js/qgen.js"));
const VQ = require(path.join(APP, "js/vq.js"));
const fs = require("fs");
const res = []; const ok = (n, c, x) => { res.push([n, !!c]); console.log((c ? "OK   " : "FAIL ") + n + (c ? "" : "  " + JSON.stringify(x === undefined ? "" : x).slice(0, 300))); };
const ids = FORMAS.GRUPOS.map(g => g.id);
ok("A1 cinco grupos en orden: Elegir, Escribir, Ordenar y relacionar, Escuchar, Hablar (v0.45-b2.2: sin Tildes)", ids.join() === "elegir,escribir,ordenar,escuchar,hablar", ids);
const all = [].concat(...FORMAS.GRUPOS.map(g => g.formas));
ok("A2 cada forma del 🎲 de los juegos está en un grupo, y en uno solo", QG.ORDER.every(f => all.filter(x => x === f).length === 1), QG.ORDER.filter(f => all.filter(x => x === f).length !== 1));
const tiposE = [].concat(...FORMAS.GRUPOS.map(g => g.tipos)).map(v => FORMAS.resolver(v).tipo);
ok("A3 cada tipo del editor (menos 🎲) está en el desplegable", QM.TIPOS.filter(t => t !== "auto").every(t => tiposE.includes(t)), QM.TIPOS.filter(t => t !== "auto" && !tiposE.includes(t)));
ok("A4 Ordenar y relacionar = ordena, relaciona, clasifica, intrusa, anagrama, serpiente (letras) · en el 🎲: relaciona, intrusa, anagrama, serpiente",
  FORMAS.G("ordenar").tipos.join() === "ordena,relaciona,clasifica,intrusa,anagrama,letras" && FORMAS.G("ordenar").formas.join() === "match,odd,anagrama,serpiente");
const def = FORMAS.porDefecto();
ok("A5 por defecto: Elegir, Escribir, Ordenar y Escuchar; nunca Hablar ni Tildes", FORMAS.GRUPOS.every(g => g.def === ["elegir", "escribir", "ordenar", "escuchar"].includes(g.id)) && !def.includes("leer") && !["tilde", "tipo", "clasif", "intrusa", "huecos"].some(f => def.includes(f)), def);
ok("A6 las de tildes no son de ningún grupo y el generador no las da", FORMAS.TILDES.length === 5 && FORMAS.TILDES.every(f => FORMAS.grupoDeForma(f) === "" && FORMAS.esTilde(f)) && !FORMAS.esTilde("odd") && FORMAS.grupoDeForma("odd") === "ordenar");
ok("A7 lo guardado antes: se quitan; si solo había de tildes, los grupos de siempre; vacío sigue vacío", FORMAS.limpia(["tilde", "leer"]).join() === "leer" && FORMAS.limpia(["tilde"]).join() === def.join() && FORMAS.limpia([]).length === 0 && FORMAS.limpia(["ipick", "huecos", "dict"]).join() === "ipick,dict");
ok("A7 Escucha y repite = 🗣 en modo «repite» (Escuchar) · Di en voz alta = Hablar", FORMAS.resolver("voz_repite").tipo === "voz" && FORMAS.resolver("voz_repite").modo === "repite" && FORMAS.grupoDeTipo("voz", { tipo: "voz", modo: "repite" }) === "escuchar" && FORMAS.grupoDeTipo("voz", { tipo: "voz" }) === "hablar");
ok("A8 Escucha y elige = Elección múltiple con audio · Escucha y escribe = Dictado", FORMAS.grupoDeTipo("elegir_audio") === "escuchar" && FORMAS.grupoDeTipo("dictado") === "escuchar");
/* B · textos en ES y ET */
const I18N = { es: {}, et: {} }; global.I18N = I18N; eval(fs.readFileSync(path.join(APP, "i18n/s39b5.js"), "utf8"));
ok("B1 nombres y ayudas de los 6 grupos en español y estonio", ["es", "et"].every(l => ids.every(id => I18N[l]["b5G_" + id] && I18N[l]["b5Gh_" + id])) && I18N.et.b5G_tildes === "Rõhumärgid");
ok("B2 «Las tildes cuentan» en ES y ET", I18N.es.b5Tc === "Las tildes cuentan" && !!I18N.et.b5Tc && !!I18N.es.b5TcH);
/* C · regla de tildes de la partida */
const W = (a, t) => ({ t: t || "etes", a, al: [] });
ok("C1 🎲 escribir: sin tilde = acierto por defecto, fallo con «Las tildes cuentan», y siempre el aviso", QG.check(W("camión"), "camion") && !QG.check(W("camión"), "camion", { tc: true }) && QG.accentSlip(W("camión"), "camion"));
ok("C2 🎲 con la tilde bien puesta: acierto y sin aviso", QG.check(W("camión"), "camión", { tc: true }) && !QG.accentSlip(W("camión"), "camión"));
ok("C3 el grupo Tildes siempre las exige (huecos de tilde)", !QG.check({ t: "huecos", a: "camión", al: [] }, "camion") && QG.check({ t: "huecos", a: "camión", al: [] }, "camión"));
ok("C4 ñ no es tilde: «nino» no vale por «niño» en ningún caso", !QG.check(W("niño"), "nino") && !VQ.corregir(VQ.preparar({ tipo: "traduce", texto: "laps", correcta: ["niño"], idioma: "es" }, {}), "nino").ok);
const tr = VQ.preparar({ tipo: "traduce", texto: "veoauto", correcta: ["el camión"], idioma: "es" }, {});
const a = VQ.corregir(tr, "el camion"), b = VQ.corregir(tr, "el camion", { tc: true });
ok("C5 pieza común: por defecto ✔ con aviso; con «Las tildes cuentan» ✘ con aviso", a.ok && a.aviso === "tilde" && !b.ok && b.aviso === "tilde", [a, b]);
const old = VQ.preparar({ tipo: "traduce", texto: "x", correcta: ["el camión"], idioma: "es", tildes: "no" }, {});
ok("C6 el campo tildes de las preguntas antiguas ya no manda (se lee y se ignora)", !VQ.corregir(old, "el camion", { tc: true }).ok && VQ.corregir(old, "el camion").aviso === "tilde");
const n = res.filter(r => r[1]).length; console.log(`\n${n}/${res.length} correctas`); process.exit(n === res.length ? 0 : 1);
