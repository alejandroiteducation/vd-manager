// Reglas nuevas de la 14D (bloque 1): los alumnos oyen los audios grabados de las preguntas.
//   rooms/{pin}/gaud      copia de los audios en la sala (como gimg): solo quien está dentro y no ha sido expulsado
//   hwaud/{id}/{audId}    copia de los audios en los deberes (como hwimg): el profe dueño escribe; leen sus alumnos de los grupos
//   teachers/{t}/auddata  lectura para los alumnos con cuenta de ese profe (como imgdata; respaldo de los deberes)
// Bloque 2 (AUD-026): «unirse tarde» apagado también en las reglas. Con la partida empezada (st = play) y late === false,
//   rooms/{pin}/players/{uid} solo se crea si game/inP/{uid} === true (lo pone el profe con «✅ Dejar entrar»); quien llega tarde
//   escribe en rooms/{pin}/wait/{uid} = {name, av, at} y puede leer game/st, game/late, game/mod y su propio game/inP/{uid}.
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
    game: { st: "play" }, gimg: { im1: "x" }, gaud: { au1: AUD } },
    "200001": { owner: "T1", players: { P1: { name: "Ana", av: "a01" } }, game: { st: "lobby", late: false } },
    "200002": { owner: "T1", players: { P1: { name: "Ana", av: "a01" } }, game: { st: "play", late: true } },
    "200003": { owner: "T1", players: { P4: { name: "Eva", av: "a04" } }, kicked: { P2: true }, game: { st: "play", late: false, mod: "indiv", inP: { P1: true, P4: true }, qs: [1] }, wait: { P5: { name: "Leo", av: "a05", at: now } } },
    "200004": { owner: "T1", locked: true, players: {}, game: { st: "play", late: false, inP: {} } },
    "200005": { owner: "T1", players: {}, game: { st: "play", late: false, mod: "duel", inP: {} } },
    "200006": { owner: "T1", players: {}, game: { st: "end", late: false, inP: {} } } }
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
// --- D. AUD-026: «unirse tarde» apagado en las reglas (matriz)
const PL = (n, a) => ({ name: n, av: a || "a03", joinedAt: now }), WT = (n, a) => ({ name: n, av: a || "a03", at: now });
const S = pin => "rooms/" + pin;
chk("D1 antes de empezar (lobby), un alumno nuevo entra aunque «unirse tarde» esté apagado", db.as(AN("P3")).write(S("200001") + "/players/P3", PL("Lía")), true);
chk("D2 partida empezada con «unirse tarde» encendido: entra", db.as(AN("P3")).write(S("200002") + "/players/P3", PL("Lía")), true);
chk("D3 partida empezada con «unirse tarde» apagado: NO se crea su jugador", db.as(AN("P3")).write(S("200003") + "/players/P3", PL("Lía")), false);
chk("D4 … pero sí puede escribir en la espera (wait/{uid})", db.as(AN("P3")).write(S("200003") + "/wait/P3", WT("Lía")), true);
chk("D5 admitido por el profe (inP) o sacado que vuelve: sí se crea su jugador", db.as(AN("P1")).write(S("200003") + "/players/P1", PL("Ana", "a01")), true);
chk("D6 quien ya está dentro sigue pudiendo cambiar su nombre", db.as(AN("P4")).write(S("200003") + "/players/P4", PL("Eva2", "a04")), true);
chk("D7 expulsado: ni jugador ni espera", [db.as(AN("P2")).write(S("200003") + "/players/P2", PL("Luis")), db.as(AN("P2")).write(S("200003") + "/wait/P2", WT("Luis"))].every(r => !r.allowed) ? { allowed: true } : { allowed: false }, true);
chk("D8 sala cerrada con llave (locked): sin espera", db.as(AN("P3")).write(S("200004") + "/wait/P3", WT("Lía")), false);
chk("D9 sala que ya no existe: sin espera", db.as(AN("P3")).write(S("299999") + "/wait/P3", WT("Lía")), false);
chk("D10 no se escribe en la espera de otro", db.as(AN("P3")).write(S("200003") + "/wait/P9", WT("Otro")), false);
chk("D11 la espera solo lleva nombre, avatar y hora (mismas medidas que el jugador)", [db.as(AN("P3")).write(S("200003") + "/wait/P3", { ...WT("Lía"), sc: 999 }), db.as(AN("P3")).write(S("200003") + "/wait/P3", WT("L")), db.as(AN("P3")).write(S("200003") + "/wait/P3", { name: "Lía", av: "a03" })].every(r => !r.allowed) ? { allowed: true } : { allowed: false }, true);
chk("D12 una escritura con jugador + espera a la vez se rechaza entera (no deja nada)", db.as(AN("P3")).update(S("200003"), { "players/P3": PL("Lía"), "wait/P3": WT("Lía") }), false);
chk("D13 el que espera lee el estado de la partida (st, late, mod) y si le han dejado entrar (su inP)", [S("200003") + "/game/st", S("200003") + "/game/late", S("200003") + "/game/mod", S("200003") + "/game/inP/P3"].every(x => db.as(AN("P3")).read(x).allowed) ? { allowed: true } : { allowed: false }, true);
chk("D14 … pero no la partida (preguntas y claves) ni el inP de los demás", [db.as(AN("P3")).read(S("200003") + "/game"), db.as(AN("P3")).read(S("200003") + "/game/qs"), db.as(AN("P3")).read(S("200003") + "/game/inP"), db.as(AN("P3")).read(S("200003") + "/game/inP/P1")].every(r => !r.allowed) ? { allowed: true } : { allowed: false }, true);
chk("D15 lee su espera, no la de otros", db.as(AN("P3")).read(S("200003") + "/wait/P3").allowed && !db.as(AN("P3")).read(S("200003") + "/wait/P5").allowed ? { allowed: true } : { allowed: false }, true);
chk("D16 «✅ Dejar entrar»: el profe escribe inP y quita la espera en una escritura", db.as(G("T1")).update(S("200003"), { "game/inP/P5": true, "wait/P5": null }), true);
chk("D17 un alumno no se da permiso a sí mismo (inP)", db.as(AN("P5")).write(S("200003") + "/game/inP/P5", true), false);
const db2 = T.database(rules, { ...data, rooms: { ...data.rooms, "200003": { ...data.rooms["200003"], game: { ...data.rooms["200003"].game, inP: { P1: true, P4: true, P5: true } }, wait: {} } } }).with({ debug: false });
chk("D18 tras «Dejar entrar», el que esperaba crea su jugador y borra su espera", db2.as(AN("P5")).update(S("200003"), { "players/P5": PL("Leo", "a05"), "wait/P5": null }), true);
chk("D19 el alumno puede salir de la espera (borrarla)", db.as(AN("P5")).write(S("200003") + "/wait/P5", null), true);
chk("D20 duelos y eliminatorias no usan «unirse tarde»: entra", db.as(AN("P3")).write(S("200005") + "/players/P3", PL("Lía")), true);
chk("D21 partida terminada (end): entra para la siguiente", db.as(AN("P3")).write(S("200006") + "/players/P3", PL("Lía")), true);
chk("D22 otro profe no deja entrar a nadie", db.as(G("T2")).write(S("200003") + "/game/inP/P5", true), false);
// --- E. AUD-031: el jugador (players/{uid}) solo lleva sus campos
chk("E1 jugador con name, av y joinedAt: sí", db.as(AN("P3")).write(S("200001") + "/players/P3", PL("Lía")), true);
chk("E2 una clave desconocida en el jugador se rechaza", db.as(AN("P3")).write(S("200001") + "/players/P3", { ...PL("Lía"), sc: 999 }), false);
chk("E3 … también añadida después (update de una sola clave)", db.as(AN("P4")).update(S("200003") + "/players/P4", { pts: 5 }), false);
chk("E4 joinedAt tiene que ser un número", db.as(AN("P3")).write(S("200001") + "/players/P3", { name: "Lía", av: "a03", joinedAt: "ayer" }), false);
chk("E5 código de liga (lc) bien formado: sí · con campos de más: no", db.as(AN("P4")).update(S("200003") + "/players/P4", { lc: { k: "new", n: "Eva", h: "1x2y", at: now } }).allowed && !db.as(AN("P4")).update(S("200003") + "/players/P4", { lc: { k: "new", h: "1x2y", at: now, x: 1 } }).allowed ? { allowed: true } : { allowed: false }, true);
chk("E6 rechazar apodo (rej) lo marca el profe; el alumno no", db.as(G("T1")).update(S("200003") + "/players/P4", { rej: true }).allowed && !db.as(AN("P4")).update(S("200003") + "/players/P4", { rej: true }).allowed ? { allowed: true } : { allowed: false }, true);
chk("E7 renombrar y volver a entrar siguen funcionando", db.as(AN("P4")).write(S("200003") + "/players/P4", PL("Eva2", "a04")).allowed && db.as(G("T1")).update(S("200003") + "/players/P4", { name: "Eva B" }).allowed ? { allowed: true } : { allowed: false }, true);
console.log(`${ok}/${ok + bad} correctas`); process.exit(bad ? 1 : 0);
