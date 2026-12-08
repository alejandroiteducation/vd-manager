// Filtro de apodos (13.0): casos de prueba del filtro de la app (js/nickfilter.js) y de la red básica de las reglas (students/$sid/nick).
// node test-apodos.js ../vdmanager   (con NODE_PATH a targaryen para la parte de reglas; sin él, se salta)
const path = require("path"), fs = require("fs");
const APP = process.argv[2] || path.join(__dirname, "..", "vdmanager");
const N = require(path.join(APP, "js", "nickfilter.js"));
const rules = JSON.parse(fs.readFileSync(path.join(APP, "database.rules.json"), "utf8"));
const v = rules.rules.students.$sid.nick[".validate"];
const ruleWords = v.match(/matches\(\/\.\*\((.*?)\)\.\*\/\)/)[1].split("|");
/* 14.0 (AUD-008): además, palabras al principio (^…) y al final (…$) del apodo */
const ruleStart = (v.match(/matches\(\/\^\(([^/]*?)\)\.\*\/\)/) || [, ""])[1].split("|").filter(Boolean), ruleEnd = (v.match(/matches\(\/\.\*\(([^/]*?)\)\$\/\)/) || [, ""])[1].split("|").filter(Boolean);
const RULE = new RegExp(".*(" + ruleWords.join("|") + ").*" + (ruleStart.length ? "|^(" + ruleStart.join("|") + ").*" : "") + (ruleEnd.length ? "|.*(" + ruleEnd.join("|") + ")$" : ""));
let ok = 0, bad = 0; const fail = (m) => { bad++; console.log("FALLO", m); };
const chk = (m, c) => c ? ok++ : fail(m);
chk("la red básica de la app = la de las reglas", JSON.stringify(N.BASIC) === JSON.stringify(ruleWords) && JSON.stringify(N.START || []) === JSON.stringify(ruleStart) && JSON.stringify(N.END || []) === JSON.stringify(ruleEnd));
// [apodo, se bloquea en la app, se bloquea en el servidor, grupo]
const CASES = [
  // permitidos (nombres y apodos normales)
  ["Mari", 0, 0, "normal"], ["Conor", 0, 0, "normal (coño ≠ cono)"], ["Lobo Gris", 0, 0, "normal"], ["Kärt", 0, 0, "estonio"], ["Jüri", 0, 0, "estonio"],
  ["Saša", 0, 0, "letras raras"], ["Саша", 0, 0, "ruso normal"], ["Polaco", 0, 0, "polla ≠ pola"], ["Zora", 0, 0, "zorra ≠ zora"], ["Ventura", 0, 0, "türa ≠ tura"],
  ["Dickens", 0, 0, "no está en la lista"], ["Marica-carmen", 0, 0, "solo maricón"], ["Aventura", 0, 0, "normal"], ["Computer", 0, 0, "computer sin a"], ["Sukarno", 0, 0, "excepción (suka)"],
  ["Shiitake", 0, 0, "doble i"], ["Pepe_10", 0, 0, "números"], ["El Rayo", 0, 0, "normal"],
  // bloqueados por la red básica (app y servidor)
  ["puta", 1, 1, "básica"], ["PUTA", 1, 1, "mayúsculas"], ["HijoPuta", 1, 1, "dentro de otra palabra"], ["Mierda", 1, 1, "básica"], ["Coño", 1, 1, "ñ"], ["COÑO", 1, 1, "Ñ mayúscula"],
  ["cabrón", 1, 1, "tilde"], ["Imbécil", 1, 1, "tilde"], ["Fuck you", 1, 1, "inglés"], ["shitman", 1, 1, "inglés"], ["raisk", 1, 1, "estonio"], ["Türa", 1, 1, "estonio ü"],
  ["Сука", 1, 1, "ruso"], ["БЛЯТЬ", 1, 1, "ruso mayúsculas"], ["хуйло", 1, 1, "ruso"], ["cyka blyat", 1, 1, "ruso en latino"], ["Hitler", 1, 1, "odio"], ["nazi99", 1, 1, "odio"],
  // bloqueados solo por el filtro ampliado de la app (el servidor no normaliza)
  ["p u t a", 1, 0, "espacios"], ["p.u.t.a", 1, 0, "signos"], ["p_u_t_o", 1, 0, "guiones bajos"], ["put4", 1, 0, "leetspeak"], ["m1erda", 1, 0, "leetspeak"], ["j0der", 1, 0, "leetspeak"],
  ["$hit", 1, 0, "símbolos"], ["sh!t", 1, 0, "símbolos"], ["puuuuta", 1, 0, "letras repetidas"], ["zorrrra", 1, 0, "letras repetidas"], ["cabron", 1, 1, "sin tilde (básica)"], ["рuta", 1, 0, "р cirílica"],
  ["c0ñ0", 1, 0, "leet con ñ"], ["fvck", 0, 0, "v por u: no se cubre (lo revisa el profe)"], ["fuk", 1, 0, "variante"], ["pendejo", 1, 0, "ampliada"], ["Whore", 1, 0, "ampliada"],
  ["mudak", 1, 0, "ruso latino"], ["пидор", 1, 0, "ruso"], ["sitapea", 1, 0, "estonio"],
  // 14.0 (AUD-008): los falsos positivos de la red básica ya pasan (clases de caracteres en la regla) …
  ["computadora", 0, 0, "antes FP (puta tras m)"], ["disputa", 0, 0, "antes FP (tras s)"], ["diputado", 0, 0, "antes FP (tras i)"], ["Shitake", 0, 0, "antes FP (shit + a)"], ["Nazir", 0, 0, "antes FP (nazi + r)"],
  ["imputado", 0, 0, "puta tras m"], ["cómputo", 0, 0, "puto tras m"],
  // … sin perder lo que hay que bloquear
  ["hijoputa", 1, 1, "tras o"], ["hijo de puta", 1, 1, "tras espacio"], ["putada", 1, 1, "al principio"], ["Puto", 1, 1, "al principio"], ["Shit", 1, 1, "shit al final"], ["nazis", 1, 1, "nazi + s"], ["Nazi", 1, 1, "nazi al final"], ["shit!", 1, 1, "shit + signo"],
];
for (const [s, app, srv, g] of CASES) {
  const h = N.hit(s), sv = RULE.test(s.toLowerCase());
  chk(`app ${app ? "bloquea" : "deja"} «${s}» (${g}) → ${h || "vale"}`, !!h === !!app);
  chk(`servidor ${srv ? "rechaza" : "acepta"} «${s}» (${g})`, sv === !!srv);
}
// lista del profe
chk("lista del profe: «tonto» bloquea «Ton To»", !!N.hit("Ton To", ["tonto"]));
chk("lista del profe: «tonto» bloquea «t0nt0»", !!N.hit("t0nt0", ["tonto"]));
chk("lista del profe: no bloquea «Tomás»", !N.hit("Tomás", ["tonto"]));
// reglas de verdad (targaryen), si está instalado
let T = null; try { T = require("targaryen"); } catch (e) {}
if (T) {
  const AN = uid => ({ uid, provider: "password", token: { firebase: { sign_in_provider: "password" } } });
  const db = T.database(rules, { uidmap: { A1: { sid: "s1aaaaaaaa", v: 1 } }, students: { s1aaaaaaaa: { t: "T1", u: "ana", v: 1, grp: "g1" } } }).with({ debug: false });
  for (const [s, , srv] of CASES) if (s.length >= 3 && s.length <= 16) chk(`regla de Firebase con «${s}»`, db.as(AN("A1")).write("students/s1aaaaaaaa/nick", s).allowed === !srv);
}
console.log(`${ok}/${ok + bad} correctas (${CASES.length} apodos de prueba)`); process.exit(bad ? 1 : 0);
