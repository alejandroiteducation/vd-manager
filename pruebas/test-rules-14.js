// Reglas nuevas de la 14D (bloque 1): los alumnos oyen los audios grabados de las preguntas.
//   rooms/{pin}/gaud      copia de los audios en la sala (como gimg): solo quien está dentro y no ha sido expulsado
//   hwaud/{id}/{audId}    copia de los audios en los deberes (como hwimg): el profe dueño escribe; leen sus alumnos de los grupos
//   teachers/{t}/auddata  lectura para los alumnos con cuenta de ese profe (como imgdata; respaldo de los deberes)
// node test-rules-14.js ../vdmanager/database.rules.json   (npm i targaryen@3)
const T = require("targaryen"), rules = require(process.argv[2]);
const G = uid => ({ uid, provider: "google", token: { firebase: { sign_in_provider: "google.com" } } });
const AN = uid => ({ uid, provider: "anonymous", token: { firebase: { sign_in_provider: "anonymous" } } });
const PW = uid => ({ uid, provider: "password", token: { firebase: { sign_in_provider: "password" } } });
const now = Date.now(), D = 86400000, AUD = "data:audio/webm;base64,AAAA";
const data = {
  uidmap: { A1: { sid: "s1aaaaaaaa", t: "T1", v: 1 }, A2: { sid: "s2aaaaaaaa", t: "T1", v: 1 }, A3: { sid: "s3aaaaaaaa", t: "T2", v: 1 }, A4: { sid: "s4aaaaaaaa", t: "T1", v: 1 }, A5: { sid: "s1aaaaaaaa", t: "T1", v: 0 } },
  students: { s1aaaaaaaa: { t: "T1", u: "ana", grp: "g1", v: 1 }, s2aaaaaaaa: { t: "T1", u: "luis", grp: "g2", v: 1 }, s3aaaaaaaa: { t: "T2", u: "eva", grp: "g9", v: 1 }, s4aaaaaaaa: { t: "T1", u: "blo", grp: "g1", v: 1, blk: true } },
  teachers: { T1: { auds: { au1: { dur: 3 } }, auddata: { au1: AUD }, imgdata: { im1: "data:image/webp;base64,AA" } }, T2: { auddata: { au9: AUD } } },
  hw: { h1: { owner: "T1", groups: { g1: "7A" }, openAt: now - D, dueAt: now + D, title: "x", goal: 3, qs: [1] } },
  hwaud: { h1: { au1: AUD } }, hwimg: { h1: { im1: "data:image/webp;base64,AA" } },
  rooms: { "123456": { owner: "T1", createdAt: now, players: { P1: { name: "Ana", av: "a01" }, P2: { name: "Luis", av: "a02" } }, kicked: { P2: true },
    game: { st: "play" }, gimg: { im1: "x" }, gaud: { au1: AUD } } }
};
const db = T.database(rules, data).with({ debug: false }); let ok = 0, bad = 0;
const chk = (name, r, want) => { const got = r.allowed; if (got === want) { ok++; console.log("PASS " + name); } else { bad++; console.log("FAIL " + name + " → " + got + ", esperado " + want); } };
const R = "rooms/123456";
// --- A. sala: rooms/{pin}/gaud (como gimg)
chk("A1 alumno dentro de la sala oye los audios de la partida", db.as(AN("P1")).read(R + "/gaud/au1"), true);
chk("A2 lee la copia entera (al empezar)", db.as(AN("P1")).read(R + "/gaud"), true);
chk("A3 expulsado no", db.as(AN("P2")).read(R + "/gaud/au1"), false);
chk("A4 alguien con el PIN que no ha entrado, no", db.as(AN("Z9")).read(R + "/gaud/au1"), false);
chk("A5 el profe dueño lee y escribe su copia (al crear la partida)", db.as(G("T1")).write(R + "/gaud", { au2: AUD }), true);
chk("A6 otro profe no escribe", db.as(G("T2")).write(R + "/gaud", { au2: AUD }), false);
chk("A7 un alumno no escribe audios en la sala", db.as(AN("P1")).write(R + "/gaud/au2", AUD), false);
chk("A8 igual que las imágenes (gimg)", db.as(AN("P1")).read(R + "/gimg/im1").allowed === db.as(AN("P1")).read(R + "/gaud/au1").allowed ? { allowed: true } : { allowed: false }, true);
// --- B. deberes: hwaud (como hwimg)
chk("B1 alumno del grupo oye los audios de sus deberes", db.as(PW("A1")).read("hwaud/h1/au1"), true);
chk("B2 alumno de otro grupo del mismo profe, no", db.as(PW("A2")).read("hwaud/h1/au1"), false);
chk("B3 alumno de otro profe, no", db.as(PW("A3")).read("hwaud/h1/au1"), false);
chk("B4 alumno bloqueado, no", db.as(PW("A4")).read("hwaud/h1/au1"), false);
chk("B5 cuenta antigua (otra versión), no", db.as(PW("A5")).read("hwaud/h1/au1"), false);
chk("B6 el profe dueño escribe la copia junto con los deberes nuevos", db.as(G("T1")).update("", { "hw/hnueva9": { owner: "T1", groups: { g1: "7A" }, openAt: now, dueAt: now + D, title: "y", goal: 3, qs: [1] }, "hwaud/hnueva9": { au1: AUD } }), true);
chk("B7 otro profe no escribe en unos deberes ajenos", db.as(G("T2")).write("hwaud/h1/au2", AUD), false);
chk("B8 un alumno no escribe", db.as(PW("A1")).write("hwaud/h1/au2", AUD), false);
chk("B9 al borrar los deberes se borran sus audios (misma escritura)", db.as(G("T1")).update("", { "hw/h1": null, "hwimg/h1": null, "hwaud/h1": null, "hwres/h1": null, "hwans/h1": null }), true);
chk("B10 igual que las imágenes (hwimg)", [["A1", true], ["A2", false], ["A3", false]].every(([a, w]) => db.as(PW(a)).read("hwimg/h1/im1").allowed === w && db.as(PW(a)).read("hwaud/h1/au1").allowed === w) ? { allowed: true } : { allowed: false }, true);
// --- C. teachers/{t}/auddata (como imgdata)
chk("C1 alumno con cuenta de ese profe oye sus audios (respaldo)", db.as(PW("A1")).read("teachers/T1/auddata/au1"), true);
chk("C2 alumno de otro profe, no", db.as(PW("A3")).read("teachers/T1/auddata/au1"), false);
chk("C3 alumno bloqueado, no", db.as(PW("A4")).read("teachers/T1/auddata/au1"), false);
chk("C4 alumno anónimo de una sala, no (usa la copia de la sala)", db.as(AN("P1")).read("teachers/T1/auddata/au1"), false);
chk("C5 no lee la lista de audios (auds) ni toda la carpeta", db.as(PW("A1")).read("teachers/T1/auds"), false);
chk("C6 no escribe", db.as(PW("A1")).write("teachers/T1/auddata/au1", AUD), false);
chk("C7 el profe sigue leyendo y escribiendo los suyos", db.as(G("T1")).write("teachers/T1/auddata/au2", AUD), true);
chk("C8 igual que las imágenes (imgdata)", [["A1", true], ["A3", false], ["A4", false]].every(([a, w]) => db.as(PW(a)).read("teachers/T1/imgdata/im1").allowed === w && db.as(PW(a)).read("teachers/T1/auddata/au1").allowed === w) ? { allowed: true } : { allowed: false }, true);
console.log(`${ok}/${ok + bad} correctas`); process.exit(bad ? 1 : 0);
