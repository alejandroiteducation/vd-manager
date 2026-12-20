// Reglas nuevas de la v0.39-b6 «Partidas a prueba de clase» (fase14-b6-partidas.md). Solo añadidos: valen con la web b4.1 y b5.
//   G2 · ↩ Volver: rooms/{pin}/ret/{uid} = {from, name, at} (lo escribe el alumno nuevo; lo aprueba el profe) · mv/{uid} (el móvil antiguo lo lee)
//        · un alumno con puntos en la sala (sc/{uid}) puede volver a crear su jugador aunque «unirse tarde» esté apagado o la sala cerrada
//   G3 · apodos también en el servidor: red básica (la de students/nick) + apodo entero prohibido (rooms/{pin}/bs = "|max pede|…|", sin mayúsculas ni tildes)
//        · rooms/{pin}/banw (lista con palabra entera / contiene) legible para los alumnos
//   G6 · rooms/{pin}/avs/{u-id} = {n, d} y avoff/{id} = true (avatares propios y ocultos): leen los alumnos, escribe el profe · av hasta 20 caracteres
// node test-rules-b6.js ../vdmanager/database.rules.json   (npm i targaryen@3)
const T = require("targaryen"), rules = require(process.argv[2]);
const G = uid => ({ uid, provider: "google", token: { firebase: { sign_in_provider: "google.com" } } });
const AN = uid => ({ uid, provider: "anonymous", token: { firebase: { sign_in_provider: "anonymous" } } });
const now = Date.now(), IMG = "data:image/webp;base64,AAAA";
const data = { rooms: {
  "300001": { owner: "T1", createdAt: now, bs: "|max pede|perez|", banw: [{ w: "pede" }],
    players: { P1: { name: "Ana", av: "a01" }, P2: { name: "Luis", av: "a02" } }, sc: { P1: { score: 10 }, P3: { score: 30 } }, kicked: { P9: true },
    game: { st: "play", late: false, mod: "indiv", inP: { P1: true, P2: true } }, avs: { "u-abc123": { n: "Robot", d: IMG } }, avoff: { a03: true } },
  "300002": { owner: "T1", locked: true, players: {}, sc: { P3: { score: 5 } }, game: { st: "lobby" } },
  "300003": { owner: "T1", bs: "|max pede|perez|", players: {}, game: { st: "lobby" } } } };
const db = T.database(rules, data).with({ debug: false }); let ok = 0, bad = 0;
const chk = (name, r, want) => { const got = r.allowed; if (got === want) { ok++; console.log("PASS " + name); } else { bad++; console.log("FAIL " + name + " → " + got + ", esperado " + want); } };
const R = "rooms/300001", P = (uid, o) => db.as(AN(uid)).write(R + "/players/" + uid, Object.assign({ name: "Leo", av: "a05", joinedAt: now }, o || {}));
// --- G3 · apodos en el servidor
chk("A1 apodo normal: entra", db.as(AN("N1")).write("rooms/300003/players/N1", { name: "Marta", av: "a01", joinedAt: now }), true);
chk("A1b con una tilde puesta para saltarlo («Max Pedé») también cae", db.as(AN("N2")).write("rooms/300003/players/N2", { name: "Max Pedé", av: "a01", joinedAt: now }), false);
chk("A2 apodo entero prohibido por el profe («Max Pede»): no", db.as(AN("N2")).write("rooms/300003/players/N2", { name: "Max Pede", av: "a01", joinedAt: now }), false);
chk("A3 … tampoco cambiando mayúsculas («MAX PEDE»)", db.as(AN("N3")).write("rooms/300003/players/N3", { name: "MAX PEDE", av: "a01", joinedAt: now }), false);
chk("A4 … ni con tildes («Pérez» con «perez» prohibido)", db.as(AN("N4")).write("rooms/300003/players/N4", { name: "Pérez", av: "a01", joinedAt: now }), false);
chk("A5 la red básica también en las salas («hijoputa»)", db.as(AN("N5")).write("rooms/300003/players/N5", { name: "hijoputa", av: "a01", joinedAt: now }), false);
chk("A6 sin falsos positivos de la red básica («Computadora»)", db.as(AN("N6")).write("rooms/300003/players/N6", { name: "Computadora", av: "a01", joinedAt: now }), true);
chk("A7 «MaxPede» (una palabra) no es el apodo entero prohibido: en el servidor entra (la app lo mira por palabras y el profe lo marca)", db.as(AN("N7")).write("rooms/300003/players/N7", { name: "MaxPede", av: "a01", joinedAt: now }), true);
chk("A8 la espera (wait/) comprueba lo mismo", db.as(AN("N8")).write(R + "/wait/N8", { name: "max pede", av: "a01", at: now }), false);
chk("A9 la espera con un apodo normal, sí", db.as(AN("N9")).write(R + "/wait/N9", { name: "Leire", av: "a01", at: now }), true);
chk("A10 los alumnos leen la lista con palabra entera / contiene (banw)", db.as(AN("Z1")).read(R + "/banw"), true);
chk("A11 el profe escribe bs y banw", db.as(G("T1")).write(R + "/bs", "|x|"), true);
chk("A12 un alumno no escribe bs", db.as(AN("P1")).write(R + "/bs", null), false);
chk("A13 el profe no puede renombrar a un apodo prohibido entero", db.as(G("T1")).write(R + "/players/P1/name", "Max Pede"), false);
// --- G2 · volver
chk("B1 mismo móvil: quien tiene puntos (sc) vuelve aunque «unirse tarde» esté apagado", P("P3", { name: "Eva" }), true);
chk("B2 … quien no tiene puntos ni permiso, no (como antes)", P("P4"), false);
chk("B3 mismo móvil con la sala cerrada con llave: vuelve si tenía puntos", db.as(AN("P3")).write("rooms/300002/players/P3", { name: "Eva", av: "a01", joinedAt: now }), true);
chk("B4 … y sin puntos, no", db.as(AN("P4")).write("rooms/300002/players/P4", { name: "Ivo", av: "a01", joinedAt: now }), false);
chk("B5 otro móvil: pide volver como Ana (ret)", db.as(AN("N1")).write(R + "/ret/N1", { from: "P1", name: "Ana", at: now }), true);
chk("B6 no puede pedirlo en nombre de otro uid", db.as(AN("N1")).write(R + "/ret/N2", { from: "P1", name: "Ana", at: now }), false);
chk("B7 no puede pedir volver como alguien que no está en la sala", db.as(AN("N1")).write(R + "/ret/N1", { from: "ZZ", name: "Ana", at: now }), false);
chk("B8 ni como sí mismo", db.as(AN("P1")).write(R + "/ret/P1", { from: "P1", name: "Ana", at: now }), false);
chk("B9 quien ya está dentro no pide volver", db.as(AN("P2")).write(R + "/ret/P2", { from: "P1", name: "Ana", at: now }), false);
chk("B10 campos de más: no", db.as(AN("N1")).write(R + "/ret/N1", { from: "P1", name: "Ana", at: now, x: 1 }), false);
chk("B11 lee su propia petición; otro alumno no", db.as(AN("N1")).read(R + "/ret/N1").allowed && !db.as(AN("N2")).read(R + "/ret/N1").allowed ? { allowed: true } : { allowed: false }, true);
chk("B12 el profe aprueba: jugador nuevo con los puntos y las respuestas del antiguo, en una escritura", db.as(G("T1")).update(R, { "players/N1": { name: "Ana", av: "a01", joinedAt: now }, "players/P1": null, "sc/N1": { score: 10 }, "sc/P1": null, "mv/P1": true, "ret/N1": null }), true);
chk("B13 el móvil antiguo lee mv/{uid} (ha entrado desde otro móvil); otro no", db.as(AN("P1")).read(R + "/mv/P1").allowed && !db.as(AN("P2")).read(R + "/mv/P1").allowed ? { allowed: true } : { allowed: false }, true);
chk("B14 un alumno no escribe mv/", db.as(AN("P1")).write(R + "/mv/P1", true), false);
chk("B15 el alumno puede retirar su petición", db.as(AN("N1")).write(R + "/ret/N1", null), true);
// --- G6 · avatares
chk("C1 los alumnos leen los avatares de la sala (avs) y los ocultos (avoff)", db.as(AN("Z2")).read(R + "/avs").allowed && db.as(AN("Z2")).read(R + "/avoff").allowed ? { allowed: true } : { allowed: false }, true);
chk("C2 el profe copia un avatar propio", db.as(G("T1")).write(R + "/avs/u-k9x2m3q1", { n: "Gato", d: IMG }), true);
chk("C3 … que sea una imagen", db.as(G("T1")).write(R + "/avs/u-k9x2m3q1", { n: "Gato", d: "javascript:alert(1)" }), false);
chk("C4 … de hasta ~30 KB (data URL ≤ 45000)", db.as(G("T1")).write(R + "/avs/u-k9x2m3q1", { n: "Gato", d: IMG + "A".repeat(45000) }), false);
chk("C5 id de avatar propio «u-…»", db.as(G("T1")).write(R + "/avs/a01", { n: "x", d: IMG }), false);
chk("C6 ocultar un avatar de la app (avoff)", db.as(G("T1")).write(R + "/avoff/a07", true), true);
chk("C7 un alumno no escribe avatares ni ocultos", db.as(AN("P1")).write(R + "/avs/u-zzzzzz9", { n: "x", d: IMG }).allowed || db.as(AN("P1")).write(R + "/avoff/a01", true).allowed ? { allowed: true } : { allowed: false }, false);
chk("C8 un alumno entra con un avatar propio (id de hasta 20 caracteres)", db.as(AN("N5")).write("rooms/300003/players/N5", { name: "Teo", av: "u-mbx12ab3cd4", joinedAt: now }), true);
chk("C9 … pero no con un id de más de 20", db.as(AN("N5")).write("rooms/300003/players/N5", { name: "Teo", av: "u-" + "x".repeat(19), joinedAt: now }), false);
console.log(`\n${ok}/${ok + bad} correctas`);
process.exit(bad ? 1 : 0);
