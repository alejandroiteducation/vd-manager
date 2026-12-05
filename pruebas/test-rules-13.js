// Reglas nuevas de la 13.0: borrado completo del alumno (multiruta), cuentas del alumno (au), limpieza de uidmap y respuestas de deberes sin veredicto.
// node test-rules-13.js ../vdmanager/database.rules.json   (npm i targaryen@3)
const T = require("targaryen"), rules = require(process.argv[2]);
const G = uid => ({ uid, provider: "google", token: { firebase: { sign_in_provider: "google.com" } } }), AN = uid => ({ uid, provider: "password", token: { firebase: { sign_in_provider: "password" } } });
const now = Date.now(), D = 86400000;
const data = {
  uidmap: { A1: { sid: "s1aaaaaaaa", t: "T1", v: 1, inv: "OLD111" }, A2: { sid: "s2aaaaaaaa", t: "T1", v: 1, inv: "OLD222" }, A3: { sid: "s3aaaaaaaa", t: "T2", v: 1, inv: "OLD333" },
    A8: { sid: "s8gonegone", t: "T1", v: 1, inv: "OLD888" }, A9: { sid: "s1aaaaaaaa", t: "T1", v: 0, inv: "OLD999" } },
  students: { s1aaaaaaaa: { t: "T1", u: "ana", grp: "g1", v: 1, au: { A1: true } }, s2aaaaaaaa: { t: "T1", u: "luis", grp: "g1", v: 1 }, s3aaaaaaaa: { t: "T2", u: "eva", grp: "g9", v: 1 } },
  usernames: { ana: { sid: "s1aaaaaaaa", v: 1 }, luis: { sid: "s2aaaaaaaa", v: 1 }, eva: { sid: "s3aaaaaaaa", v: 1 } },
  invites: { REC222: { t: "T1", exp: now + D, sid: "s1aaaaaaaa", u: "ana", v: 2 }, NEW777: { t: "T1", exp: now + D, grp: "g1" } },
  hw: { h1: { owner: "T1", groups: { g1: "7A" }, openAt: now - D, dueAt: now + D }, h2: { owner: "T2", groups: { g9: "x" }, openAt: now - D, dueAt: now + D } },
  hwres: { h1: { s1aaaaaaaa: { cor: 3, wr: 1, pts: 10 }, s2aaaaaaaa: { cor: 1, wr: 0, pts: 2 } }, h2: { s3aaaaaaaa: { cor: 1, wr: 1, pts: 1 } } },
  hwans: { h1: { s1aaaaaaaa: { x1: { k: 0, a: "0", ms: 900 } }, s2aaaaaaaa: { x2: { k: 1, a: "1", ms: 900 } } } },
  album: { s1aaaaaaaa: { b1: { c: { w1: { n: 1 } } } } }, stp: { s1aaaaaaaa: { T1_st1: { xp: 5 } } },
  storyrk: { T1: { st1: { g1: { s1aaaaaaaa: { xp: 5 }, s2aaaaaaaa: { xp: 3 } } } } },
  strep: { T1: { r1: { sid: "s1aaaaaaaa", u: "ana", st: "st1", at: now, snap: {} }, r2: { sid: "s2aaaaaaaa", u: "luis", st: "st1", at: now, snap: {} } } },
  teachers: { T1: { roster: { s1aaaaaaaa: { name: "Ana P." } }, nickok: { s1aaaaaaaa: "Anita" }, hwg: { h1: { s1aaaaaaaa: { n: "4" } } }, tasks: { C1: { n: 1 } } }, T2: {} },
  pub: { fc: { C1: { owner: "T1", named: true }, C2: { owner: "T2", named: true } }, res: { C1: { A1: { n: "Ana", s: 5 }, A2: { n: "Luis", s: 4 } } } }
};
const db = T.database(rules, data).with({ debug: false }); let ok = 0, bad = 0;
const chk = (name, r, want) => { const got = r.allowed; if (got === want) ok++; else { bad++; console.log("FALLO", name, "→", got, "esperado", want); } };
const S1 = "s1aaaaaaaa";
const full = {
  ["students/" + S1]: null, "usernames/ana": null, ["album/" + S1]: null, ["stp/" + S1]: null,
  [`teachers/T1/roster/${S1}`]: null, [`teachers/T1/nickok/${S1}`]: null, [`teachers/T1/hwg/h1/${S1}`]: null,
  [`hwres/h1/${S1}`]: null, [`hwans/h1/${S1}`]: null, [`storyrk/T1/st1/g1/${S1}`]: null, [`storyrk/T1/st1/g2/${S1}`]: null, "strep/T1/r1": null,
  "uidmap/A1": null, "pub/res/C1/A1": null, "invites/REC222": null
};
// --- A. borrado completo
chk("A1 profe borra todo de su alumno en una sola escritura", db.as(G("T1")).update("", full), true);
chk("A2 otro profe no puede", db.as(G("T2")).update("", full), false);
chk("A3 el alumno no se borra a sí mismo", db.as(AN("A1")).update("", full), false);
chk("A4 si una ruta no es suya, no se borra nada (atómico)", db.as(G("T1")).update("", Object.assign({}, full, { "hwres/h2/s3aaaaaaaa": null })), false);
chk("A5 borrar rutas que ya no existen no falla (uidmap/pub vacíos)", db.as(G("T1")).update("", { "uidmap/ZZ": null, "pub/res/C1/ZZ": null, [`hwans/h1/${S1}`]: null }), true);
// --- B. deberes de un alumno
chk("B1 profe borra resultados de UN alumno", db.as(G("T1")).write(`hwres/h1/${S1}`, null), true);
chk("B2 profe borra respuestas de UN alumno", db.as(G("T1")).write(`hwans/h1/${S1}`, null), true);
chk("B3 otro profe no", db.as(G("T2")).write(`hwres/h1/${S1}`, null), false);
chk("B4 el alumno no borra sus resultados", db.as(AN("A1")).write(`hwres/h1/${S1}`, null), false);
chk("B5 el alumno no borra sus respuestas", db.as(AN("A1")).write(`hwans/h1/${S1}`, null), false);
chk("B6 el profe no inventa resultados", db.as(G("T1")).write(`hwres/h1/${S1}/cor`, 99), false);
// --- C. uidmap
chk("C1 profe borra la cuenta (uidmap) de su alumno", db.as(G("T1")).write("uidmap/A1", null), true);
chk("C2 otro profe no", db.as(G("T2")).write("uidmap/A1", null), false);
chk("C3 la cuenta no se borra mientras el alumno existe", db.as(AN("A1")).write("uidmap/A1", null), false);
chk("C4 la cuenta se limpia sola si su alumno ya no existe", db.as(AN("A8")).write("uidmap/A8", null), true);
chk("C5 la cuenta antigua (otra versión) se limpia sola", db.as(AN("A9")).write("uidmap/A9", null), true);
chk("C6 nadie borra la cuenta de otro", db.as(AN("A2")).write("uidmap/A8", null), false);
chk("C7 el profe no la cambia", db.as(G("T1")).write("uidmap/A1/sid", "s2aaaaaaaa"), false);
// --- D. pub/res
chk("D1 dueño del enlace borra el resultado de un alumno", db.as(G("T1")).write("pub/res/C1/A1", null), true);
chk("D2 otro profe no", db.as(G("T2")).write("pub/res/C1/A1", null), false);
chk("D3 otro alumno no", db.as(AN("A2")).write("pub/res/C1/A1", null), false);
// --- E. au (cuentas del alumno)
chk("E1 el alumno apunta su propia cuenta", db.as(AN("A2")).write("students/s2aaaaaaaa/au/A2", true), true);
chk("E2 no apunta la de otro", db.as(AN("A2")).write("students/s2aaaaaaaa/au/A1", true), false);
chk("E3 no se apunta en otro alumno", db.as(AN("A2")).write(`students/${S1}/au/A2`, true), false);
chk("E4 alta nueva con au", db.as(AN("A7")).update("", { "uidmap/A7": { sid: "s7aaaaaaaa", t: "T1", v: 1, inv: "NEW777" }, "invites/NEW777": null,
  "students/s7aaaaaaaa": { t: "T1", u: "pepe", av: "a01", grp: "g1", v: 1, at: now, last: now, au: { A7: true } }, "usernames/pepe": { sid: "s7aaaaaaaa", v: 1 } }), true);
chk("E5 nueva contraseña con au", db.as(AN("A6")).update("", { "uidmap/A6": { sid: S1, t: "T1", v: 2, inv: "REC222" }, "invites/REC222": null,
  [`students/${S1}/v`]: 2, "usernames/ana/v": 2, [`students/${S1}/au/A6`]: true }), true);
chk("E6 au no admite otra cosa que true", db.as(AN("A2")).write("students/s2aaaaaaaa/au/A2", "x"), false);
// --- F. respuestas de deberes: respuesta dada, sin veredicto
const ans = o => db.as(AN("A1")).write(`hwans/h1/${S1}/n${Math.random().toString(36).slice(2, 7)}`, o);
chk("F1 respuesta con a + ms", ans({ k: 2, a: "\"perro\"", g: "perro", ms: 2100 }), true);
chk("F2 con pista (h)", ans({ k: 2, a: "\"perro\"", g: "perro", ms: 2100, h: 1 }), true);
chk("F3 con veredicto (ok) → no", ans({ k: 2, a: "1", ms: 900, ok: true }), false);
chk("F4 sin respuesta → no", ans({ k: 2, ms: 900 }), false);
chk("F5 tiempo imposible → no", ans({ k: 2, a: "1", ms: 70000 }), false);
chk("F6 respuesta demasiado larga → no", ans({ k: 2, a: "x".repeat(401), ms: 900 }), false);
chk("F7 no se reescribe una respuesta", db.as(AN("A1")).write(`hwans/h1/${S1}/x1`, { k: 0, a: "1", ms: 900 }), false);
console.log(`${ok}/${ok + bad} correctas`); process.exit(bad ? 1 : 0);
