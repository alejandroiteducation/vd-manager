// Simulador de reglas (targaryen) para VD Manager v0.19 (Fase 9: fleets/ y fr) · v0.11 · Fase 5A/5B/5C/5D + regresión de la v0.9
const T = require("targaryen");
const rules = require(process.argv[2]);
const NOW = Date.now(), FUT = NOW + 86400000, PAST = NOW - 1000;
const G = uid => ({ uid, provider: "google", token: { firebase: { sign_in_provider: "google.com" } } });
const PW = uid => ({ uid, provider: "password", token: { firebase: { sign_in_provider: "password" } } });
const AN = uid => ({ uid, provider: "anonymous", token: { firebase: { sign_in_provider: "anonymous" } } });
const data = {
  teachers: { T1: { profile: { name: "x" } } },
  invites: {
    NEWAB2: { t: "T1", grp: "g1", gname: "7A", exp: FUT, at: NOW },
    OLDAB2: { t: "T1", grp: "g1", exp: PAST, at: NOW },
    RECAB2: { t: "T1", grp: "g1", exp: FUT, at: NOW, sid: "sidaaaaaaaa1", u: "lobo", v: 2 },
    T2CODE: { t: "T2", grp: "", exp: FUT, at: NOW }
  },
  students: {
    sidaaaaaaaa1: { t: "T1", u: "lobo", av: "a01", grp: "g1", v: 1, at: NOW, last: NOW },
    sidbbbbbbbb2: { t: "T2", u: "gato", av: "a02", grp: "", v: 1, at: NOW, last: NOW }
  },
  usernames: { lobo: { sid: "sidaaaaaaaa1", v: 1 }, gato: { sid: "sidbbbbbbbb2", v: 1 } },
  uidmap: { U1: { sid: "sidaaaaaaaa1", t: "T1", v: 1, inv: "XXXXXX" }, U2: { sid: "sidbbbbbbbb2", t: "T2", v: 1, inv: "YYYYYY" } },
  rooms: { "123456": { owner: "T1", createdAt: NOW, locked: false } },
  pub: { fc: { FCAB23: { owner: "T1", name: "x", cards: [{ es: "perro" }] } } },
  hw: {
    hwopen1: { owner: "T1", title: "a", goal: 5, groups: { g1: "7A" }, openAt: PAST - 5000, dueAt: FUT, qs: [{ t: "etes" }] },
    hwshut1: { owner: "T1", title: "b", goal: 5, groups: { g1: "7A" }, openAt: PAST - 9000, dueAt: PAST, qs: [{ t: "etes" }] },
    hwsoon1: { owner: "T1", title: "c", goal: 5, groups: { g1: "7A" }, openAt: FUT, dueAt: FUT + 9000, qs: [{ t: "etes" }] },
    hwothr1: { owner: "T1", title: "d", goal: 5, groups: { g2: "7B" }, openAt: PAST - 5000, dueAt: FUT, qs: [{ t: "etes" }] },
    hwt2xx1: { owner: "T2", title: "e", goal: 5, groups: { g1: "x" }, openAt: PAST - 5000, dueAt: FUT, qs: [{ t: "etes" }] }
  },
  hwimg: { hwopen1: { im1: "data:x" } },
  hwl: { T1: { g1: { hwopen1: { title: "a" } }, g2: { hwothr1: { title: "d" } } } },
  hwres: { hwopen1: { sidaaaaaaaa1: { cor: 1, wr: 0, pts: 100 } } },
  hwans: { hwopen1: { sidaaaaaaaa1: { a1: { k: 0, ok: true } } } },
  album: { sidaaaaaaaa1: { b1: { m: { name: "x", n: 3 }, c: { "w:perro": { r: 0, n: 1 } } } } }
};
data.teachers.T1.imgdata = { im1: "data:x" };
const db = T.database(rules, data).with({ now: NOW });
let ok = 0, bad = 0;
function chk(name, res, want) { const got = !!res.allowed; if (got === want) ok++; else { bad++; console.log("FALLA:", name, "esperado", want, "obtenido", got); if (process.env.V) console.log(res.info); } return res; }
const signup = (auid, code, sid, u, extra = {}) => {
  const inv = data.invites[code] || {};
  return { ["invites/" + code]: null, ["uidmap/" + auid]: { sid, t: inv.t, v: 1, inv: code },
    ["students/" + sid]: { t: inv.t, u, av: "a03", grp: inv.grp || "", v: 1, at: NOW, last: NOW, ...extra }, ["usernames/" + u]: { sid, v: 1 } };
};
// --- profesor = Google
chk("T1 lee su zona", db.as(G("T1")).read("teachers/T1"), true);
chk("cuenta de alumno NO escribe teachers/", db.as(PW("A9")).write("teachers/A9/profile", { name: "x" }), false);
chk("cuenta de alumno NO crea salas", db.as(PW("A9")).write("rooms/654321", { owner: "A9", createdAt: NOW }), false);
chk("profesor crea sala", db.as(G("T1")).write("rooms/654321", { owner: "T1", createdAt: NOW }), true);
chk("cuenta de alumno NO comparte bancos", db.as(PW("A9")).write("shares/ABC123", { owner: "A9" }), false);
chk("alumno de sala entra (anónimo)", db.as(AN("X1")).write("rooms/123456/players/X1", { name: "Pepe", av: "a01", joinedAt: NOW }), true);
chk("alumno con perfil entra en una sala", db.as(PW("U1")).write("rooms/123456/players/U1", { name: "lobo", av: "a01", joinedAt: NOW }), true);
// --- códigos de alta
chk("T1 crea código", db.as(G("T1")).write("invites/ZZZZ22", { t: "T1", grp: "", exp: FUT, at: NOW }), true);
chk("T1 NO crea código a nombre de T2", db.as(G("T1")).write("invites/ZZZZ22", { t: "T2", grp: "", exp: FUT }), false);
chk("código con letras prohibidas (O)", db.as(G("T1")).write("invites/ZZZZ2O", { t: "T1", grp: "", exp: FUT }), false);
chk("T2 NO anula código de T1", db.as(G("T2")).write("invites/NEWAB2", null), false);
chk("T1 anula su código", db.as(G("T1")).write("invites/NEWAB2", null), true);
chk("alumno NO crea códigos", db.as(PW("A9")).write("invites/ZZZZ22", { t: "A9", exp: FUT }), false);
chk("anónimo lee un código", db.as(AN("X1")).read("invites/NEWAB2"), true);
chk("anónimo NO lista los códigos", db.as(AN("X1")).read("invites"), false);
chk("T1 consulta sus códigos", db.as(G("T1")).read("invites", { query: { orderByChild: "t", equalTo: "T1" } }), true);
chk("T2 NO consulta los de T1", db.as(G("T2")).read("invites", { query: { orderByChild: "t", equalTo: "T1" } }), false);
chk("T1 NO lee todos sin consulta", db.as(G("T1")).read("invites"), false);
// --- alta de un alumno
chk("alta correcta", db.as(PW("A1")).update("/", signup("A1", "NEWAB2", "sidnew000001", "zorro")), true);
chk("alta con código caducado", db.as(PW("A1")).update("/", signup("A1", "OLDAB2", "sidnew000001", "zorro")), false);
chk("alta con código inexistente", db.as(PW("A1")).update("/", { ...signup("A1", "NEWAB2", "sidnew000001", "zorro"), "uidmap/A1": { sid: "sidnew000001", t: "T1", v: 1, inv: "QQQQQQ" } }), false);
chk("alta con grupo cambiado", db.as(PW("A1")).update("/", { ...signup("A1", "NEWAB2", "sidnew000001", "zorro"), "students/sidnew000001": { t: "T1", u: "zorro", grp: "otro", v: 1 } }), false);
chk("alta a nombre de otro profesor", db.as(PW("A1")).update("/", { ...signup("A1", "NEWAB2", "sidnew000001", "zorro"), "students/sidnew000001": { t: "T2", u: "zorro", grp: "g1", v: 1 }, "uidmap/A1": { sid: "sidnew000001", t: "T2", v: 1, inv: "NEWAB2" } }), false);
chk("alta con usuario ya usado", db.as(PW("A1")).update("/", signup("A1", "NEWAB2", "sidnew000001", "lobo")), false);
chk("alta encima de un alumno existente", db.as(PW("A1")).update("/", signup("A1", "NEWAB2", "sidaaaaaaaa1", "zorro")), false);
chk("alta sin consumir el código", db.as(PW("A1")).update("/", (() => { const u = signup("A1", "NEWAB2", "sidnew000001", "zorro"); delete u["invites/NEWAB2"]; return u; })()), false);   // el código tiene que consumirse en la misma escritura
chk("alta con un código de recuperación", db.as(PW("A1")).update("/", signup("A1", "RECAB2", "sidnew000001", "zorro")), false);
chk("alta con v = 2", db.as(PW("A1")).update("/", { ...signup("A1", "NEWAB2", "sidnew000001", "zorro"), "students/sidnew000001": { t: "T1", u: "zorro", grp: "g1", v: 2 } }), false);
chk("cuenta ya registrada NO hace otra alta", db.as(PW("U1")).update("/", signup("U1", "NEWAB2", "sidnew000001", "zorro")), false);
chk("anónimo NO consume un código", db.as(AN("X1")).write("invites/NEWAB2", null), false);
const after = db.as(PW("A1")).update("/", signup("A1", "NEWAB2", "sidnew000001", "zorro")).newDatabase;
chk("segunda alta con el mismo código", after.as(PW("A2")).update("/", signup("A2", "NEWAB2", "sidnew000002", "oso")), false);
chk("el alumno nuevo lee su ficha", after.as(PW("A1")).read("students/sidnew000001"), true);
// --- el alumno con su ficha
const U1 = db.as(PW("U1"));
chk("U1 lee su ficha", U1.read("students/sidaaaaaaaa1"), true);
chk("U1 NO lee la de otro", U1.read("students/sidbbbbbbbb2"), false);
chk("U1 cambia su avatar", U1.write("students/sidaaaaaaaa1/av", "a07"), true);
chk("U1 apunta su último acceso", U1.write("students/sidaaaaaaaa1/last", NOW), true);
chk("U1 NO se cambia el usuario", U1.write("students/sidaaaaaaaa1/u", "tigre"), false);
chk("U1 NO se cambia de profesor", U1.write("students/sidaaaaaaaa1/t", "T2"), false);
chk("U1 NO se cambia de grupo", U1.write("students/sidaaaaaaaa1/grp", "g9"), false);
chk("U1 NO se sube la versión", U1.write("students/sidaaaaaaaa1/v", 2), false);
chk("U1 NO borra su ficha", U1.write("students/sidaaaaaaaa1", null), false);
chk("U1 NO lista alumnos", U1.read("students"), false);
chk("U1 NO toca usernames", U1.write("usernames/lobo", null), false);
chk("U1 NO lee teachers/T1", U1.read("teachers/T1"), false);
chk("U1 lee su uidmap", U1.read("uidmap/U1"), true);
chk("U1 NO reescribe su uidmap", U1.write("uidmap/U1", { sid: "sidbbbbbbbb2", t: "T2", v: 1, inv: "YYYYYY" }), false);
chk("cualquiera lee un usuario (entrada)", T.database(rules, data).with({ now: NOW }).read("usernames/lobo"), true);
chk("nadie lista los usuarios", db.as(G("T1")).read("usernames"), false);
// --- el profesor gestiona
const T1 = db.as(G("T1"));
chk("T1 consulta sus alumnos", T1.read("students", { query: { orderByChild: "t", equalTo: "T1" } }), true);
chk("T1 lee la ficha de su alumno", T1.read("students/sidaaaaaaaa1"), true);
chk("T1 NO lee alumnos de T2", T1.read("students/sidbbbbbbbb2"), false);
chk("T1 cambia de grupo", T1.update("students/sidaaaaaaaa1", { grp: "g2", gname: "7B" }), true);
chk("T1 renombra", T1.update("/", { "students/sidaaaaaaaa1/u": "lobito", "usernames/lobo": null, "usernames/lobito": { sid: "sidaaaaaaaa1", v: 1 } }), true);
chk("T1 NO renombra a un usuario ocupado", T1.update("/", { "students/sidaaaaaaaa1/u": "gato", "usernames/lobo": null, "usernames/gato": { sid: "sidaaaaaaaa1", v: 1 } }), false);
chk("T2 NO renombra alumnos de T1", db.as(G("T2")).update("/", { "students/sidaaaaaaaa1/u": "x", "usernames/lobo": null }), false);
chk("T1 borra a su alumno", T1.update("/", { "students/sidaaaaaaaa1": null, "usernames/lobo": null }), true);
chk("T1 NO pasa un alumno a T2", T1.write("students/sidaaaaaaaa1/t", "T2"), false);
// --- nueva contraseña (código de recuperación)
const rec = { "invites/RECAB2": null, "uidmap/A5": { sid: "sidaaaaaaaa1", t: "T1", v: 2, inv: "RECAB2" }, "students/sidaaaaaaaa1/v": 2, "usernames/lobo/v": 2 };
chk("recuperación correcta", db.as(PW("A5")).update("/", rec), true);
chk("recuperación con v equivocada", db.as(PW("A5")).update("/", { ...rec, "uidmap/A5": { sid: "sidaaaaaaaa1", t: "T1", v: 3, inv: "RECAB2" }, "students/sidaaaaaaaa1/v": 3, "usernames/lobo/v": 3 }), false);
chk("recuperación para otro alumno", db.as(PW("A5")).update("/", { "invites/RECAB2": null, "uidmap/A5": { sid: "sidbbbbbbbb2", t: "T1", v: 2, inv: "RECAB2" }, "students/sidbbbbbbbb2/v": 2, "usernames/gato/v": 2 }), false);
chk("recuperación con un código normal", db.as(PW("A5")).update("/", { "invites/NEWAB2": null, "uidmap/A5": { sid: "sidaaaaaaaa1", t: "T1", v: 2, inv: "NEWAB2" }, "students/sidaaaaaaaa1/v": 2, "usernames/lobo/v": 2 }), false);
const afterRec = db.as(PW("A5")).update("/", rec).newDatabase;
chk("tras la recuperación, la cuenta nueva lee la ficha", afterRec.as(PW("A5")).read("students/sidaaaaaaaa1"), true);
chk("tras la recuperación, la cuenta antigua NO", afterRec.as(PW("U1")).read("students/sidaaaaaaaa1"), false);
chk("tras la recuperación, la cuenta antigua NO cambia el avatar", afterRec.as(PW("U1")).write("students/sidaaaaaaaa1/av", "a09"), false);
// --- flashcards publicadas
chk("T1 publica flashcards", T1.write("pub/fc/QQQQ22", { owner: "T1", name: "x", cards: [{ es: "gato" }] }), true);
chk("T1 actualiza las suyas", T1.write("pub/fc/FCAB23", { owner: "T1", name: "y", cards: [{ es: "gato" }] }), true);
chk("T2 NO pisa las de T1", db.as(G("T2")).write("pub/fc/FCAB23", { owner: "T2", name: "y", cards: [{ es: "gato" }] }), false);
chk("alumno NO publica", db.as(PW("U1")).write("pub/fc/QQQQ22", { owner: "U1", name: "x", cards: [{ es: "a" }] }), false);
chk("anónimo lee flashcards", db.as(AN("X1")).read("pub/fc/FCAB23"), true);
chk("sin sesión NO lee flashcards", T.database(rules, data).with({ now: NOW }).read("pub/fc/FCAB23"), false);
chk("nadie lista las flashcards", db.as(AN("X1")).read("pub/fc"), false);
chk("T1 anula la publicación", T1.write("pub/fc/FCAB23", null), true);

// ===================== Fase 5C · deberes =====================
const R5 = { cor: 2, wr: 1, pts: 200, ms: 1000, n: 3, best: 2, ses: 1, last: NOW };
const HW = { owner: "T1", title: "z", goal: 10, groups: { g1: "7A" }, openAt: NOW, dueAt: FUT, qs: [{ t: "etes" }] };
chk("T1 crea deberes", T1.update("/", { "hw/hwnew0001": HW, "hwimg/hwnew0001": { im1: "data:x" }, "hwl/T1/g1/hwnew0001": { title: "z" } }), true);
chk("T1 NO crea deberes a nombre de T2", T1.write("hw/hwnew0001", { ...HW, owner: "T2" }), false);
chk("deberes con cierre antes de la apertura", T1.write("hw/hwnew0001", { ...HW, dueAt: NOW - 1 }), false);
chk("alumno NO crea deberes", U1.write("hw/hwnew0001", { ...HW, owner: "U1" }), false);
chk("T2 NO toca los deberes de T1", db.as(G("T2")).write("hw/hwopen1/dueAt", FUT + 1), false);
chk("T1 reabre (cambia el cierre)", T1.update("/", { "hw/hwshut1/dueAt": FUT, "hwl/T1/g1/hwshut1": { title: "b", dueAt: FUT } }), true);
chk("T2 NO escribe imágenes en deberes de T1", db.as(G("T2")).write("hwimg/hwopen1/im9", "data:y"), false);
chk("T2 NO escribe en la lista de T1", db.as(G("T2")).write("hwl/T1/g1/zzz", { title: "x" }), false);
chk("U1 lee la lista de su grupo", U1.read("hwl/T1/g1"), true);
chk("U1 NO lee la lista de otro grupo", U1.read("hwl/T1/g2"), false);
chk("U1 NO lee toda la lista del profesor", U1.read("hwl/T1"), false);
chk("anónimo NO lee la lista", db.as(AN("X1")).read("hwl/T1/g1"), false);
chk("U1 lee unos deberes de su grupo", U1.read("hw/hwopen1"), true);
chk("U1 lee sus imágenes", U1.read("hwimg/hwopen1/im1"), true);
chk("U1 NO lee deberes de otro grupo", U1.read("hw/hwothr1"), false);
chk("U1 NO lee deberes de otro profesor", U1.read("hw/hwt2xx1"), false);
chk("anónimo NO lee deberes", db.as(AN("X1")).read("hw/hwopen1"), false);
chk("T1 lee sus deberes", T1.read("hw/hwopen1"), true);
chk("T2 NO lee los de T1", db.as(G("T2")).read("hw/hwopen1"), false);
// resultados
chk("U1 apunta su resultado (en plazo)", U1.update("/", { "hwres/hwopen1/sidaaaaaaaa1/cor": 2, "hwres/hwopen1/sidaaaaaaaa1/pts": 200, "hwans/hwopen1/sidaaaaaaaa1/a2": { k: 0, a: "0", g: "x", ms: 900 } }), true);
chk("U1 empieza una sesión", U1.update("hwres/hwopen1/sidaaaaaaaa1", R5), true);
chk("U1 NO escribe fuera de plazo (cerrados)", U1.write("hwres/hwshut1/sidaaaaaaaa1", R5), false);
chk("U1 NO escribe antes de la apertura", U1.write("hwres/hwsoon1/sidaaaaaaaa1", R5), false);
chk("U1 NO responde fuera de plazo", U1.write("hwans/hwshut1/sidaaaaaaaa1/a1", { k: 0, a: "0", ms: 500 }), false);
chk("U1 NO escribe en deberes de otro grupo", U1.write("hwres/hwothr1/sidaaaaaaaa1", R5), false);
chk("U1 NO escribe el resultado de otro", U1.write("hwres/hwopen1/sidbbbbbbbb2", R5), false);
chk("U1 NO reescribe una respuesta", U1.write("hwans/hwopen1/sidaaaaaaaa1/a1", { k: 0, a: "1", ms: 500 }), false);
chk("U1 NO borra su resultado", U1.write("hwres/hwopen1/sidaaaaaaaa1", null), false);
chk("resultado sin aciertos numéricos", U1.write("hwres/hwopen1/sidaaaaaaaa1", { ...R5, cor: "x" }), false);
chk("U1 lee su resultado", U1.read("hwres/hwopen1/sidaaaaaaaa1"), true);
chk("U1 NO lee los resultados de la clase", U1.read("hwres/hwopen1"), false);
chk("T1 lee los resultados", T1.read("hwres/hwopen1"), true);
chk("T1 lee las respuestas", T1.read("hwans/hwopen1"), true);
chk("T2 NO lee resultados de T1", db.as(G("T2")).read("hwres/hwopen1"), false);
chk("T1 NO falsea un resultado", T1.write("hwres/hwopen1/sidaaaaaaaa1/cor", 99), false);
chk("T1 borra unos deberes entero", T1.update("/", { "hw/hwopen1": null, "hwimg/hwopen1": null, "hwres/hwopen1": null, "hwans/hwopen1": null, "hwl/T1/g1/hwopen1": null }), true);
const afterRec2 = db.as(PW("A5")).update("/", rec).newDatabase;
chk("cuenta antigua (tras contraseña nueva) NO apunta resultados", afterRec2.as(PW("U1")).write("hwres/hwopen1/sidaaaaaaaa1", R5), false);
chk("cuenta nueva sí", afterRec2.as(PW("A5")).write("hwres/hwopen1/sidaaaaaaaa1", R5), true);
const moved = T1.update("students/sidaaaaaaaa1", { grp: "g2", gname: "7B" }).newDatabase;
chk("cambiado de grupo: ya NO escribe en los del grupo viejo", moved.as(PW("U1")).write("hwres/hwopen1/sidaaaaaaaa1", R5), false);
chk("cambiado de grupo: lee los del nuevo", moved.as(PW("U1")).read("hw/hwothr1"), true);
// ===================== Fase 5D · álbum =====================
chk("U1 guarda un cromo", U1.update("album/sidaaaaaaaa1/b1", { "c/w:gato": { r: 1, n: 1, w: "el gato" }, m: { name: "x", n: 3 } }), true);
chk("U1 lee su álbum", U1.read("album/sidaaaaaaaa1"), true);
chk("U1 NO escribe en el álbum de otro", U1.write("album/sidbbbbbbbb2/b1/m", { name: "x" }), false);
chk("anónimo NO guarda cromos", db.as(AN("X1")).write("album/sidaaaaaaaa1/b1/m", { name: "x" }), false);
chk("T1 lee el álbum de su alumno", T1.read("album/sidaaaaaaaa1"), true);
chk("T2 NO lee el álbum de un alumno de T1", db.as(G("T2")).read("album/sidaaaaaaaa1"), false);
chk("T1 NO modifica el álbum", T1.write("album/sidaaaaaaaa1/b1/m", { name: "y" }), false);
chk("T1 borra el álbum al borrar al alumno", T1.update("/", { "students/sidaaaaaaaa1": null, "usernames/lobo": null, "album/sidaaaaaaaa1": null }), true);
chk("U1 ve las imágenes de su profesor (álbum)", U1.read("teachers/T1/imgdata/im1"), true);
chk("U1 NO lee el resto de la zona del profesor", U1.read("teachers/T1/images"), false);
chk("U2 NO ve las imágenes de T1", db.as(PW("U2")).read("teachers/T1/imgdata/im1"), false);
chk("anónimo NO ve las imágenes del profesor", db.as(AN("X1")).read("teachers/T1/imgdata/im1"), false);

// ---------- Fase 9 · Hundir la flota: flotas secretas (fleets/) y registro público (rooms/{pin}/fr) ----------
const dataF = JSON.parse(JSON.stringify(data));
dataF.rooms["123456"] = { owner: "T1", createdAt: NOW, locked: false, players: { X1: { name: "Ana", av: "a01" }, X2: { name: "Bea", av: "a02" }, X3: { name: "Cris", av: "a03" }, X4: { name: "Dani", av: "a04" } }, kicked: { X4: true },
  game: { gm: "flota", mt: { m1: { a: "X1", b: "X2", at: NOW }, m2: { a: "X3", b: "bot", at: NOW, st: NOW + 60000 }, m3: { a: "X4", b: "bot", at: NOW } } } };
dataF.fleets = { "123456": { m1: { X1: { s: [1] }, X2: { s: [2] } }, m2: { bot: { s: [3] }, X3: { s: [4] } } } };
const dbF = T.database(rules, dataF).with({ now: NOW });
const FX1 = dbF.as(AN("X1")), FX2 = dbF.as(AN("X2")), FX3 = dbF.as(AN("X3")), FT1 = dbF.as(G("T1"));
chk("flota: el jugador lee la suya", FX1.read("fleets/123456/m1/X1"), true);
chk("flota: el rival NO lee la del otro", FX2.read("fleets/123456/m1/X1"), false);
chk("flota: un alumno NO lee el partido entero", FX1.read("fleets/123456/m1"), false);
chk("flota: un alumno NO lee todas las flotas de la sala", FX1.read("fleets/123456"), false);
chk("flota: nadie lee la de la máquina salvo el profesor", FX3.read("fleets/123456/m2/bot"), false);
chk("flota: el profesor dueño lee todas", FT1.read("fleets/123456"), true);
chk("flota: otro profesor NO las lee", dbF.as(G("T2")).read("fleets/123456"), false);
chk("flota: el jugador coloca la suya antes de empezar", FX1.write("fleets/123456/m1/X1", { s: [9], rdy: true }), true);
chk("flota: NO escribe la del rival", FX1.write("fleets/123456/m1/X2", { s: [9] }), false);
chk("flota: NO escribe en un partido que no es suyo", FX3.write("fleets/123456/m1/X3", { s: [9] }), false);
chk("flota: NO la cambia cuando el partido ha empezado (st)", FX3.write("fleets/123456/m2/X3", { s: [9] }), false);
chk("flota: NO escribe en un partido que no existe", FX1.write("fleets/123456/m9/X1", { s: [9] }), false);
chk("flota: un expulsado NO escribe", dbF.as(AN("X4")).write("fleets/123456/m3/X4", { s: [9] }), false);
chk("flota: NO escribe la de la máquina", FX3.write("fleets/123456/m2/bot", { s: [9] }), false);
chk("flota: sin sesión NO lee", dbF.as(null).read("fleets/123456/m1/X1"), false);
chk("flota: el profesor escribe cualquiera (máquina, flota al azar)", FT1.write("fleets/123456/m2/bot", { s: [5] }), true);
chk("flota: el profesor borra las de la sala", FT1.write("fleets/123456", null), true);
chk("flota: un alumno NO borra las de la sala", FX1.write("fleets/123456", null), false);
chk("registro fr: el alumno lo lee", FX2.read("rooms/123456/fr/m1"), true);
chk("registro fr: el alumno NO lo escribe", FX1.write("rooms/123456/fr/m1/0", { by: 0, ok: 1, c: [1], r: [2] }), false);
chk("registro fr: el profesor lo escribe", FT1.write("rooms/123456/fr/m1/0", { by: 0, ok: 1, c: [1], r: [1] }), true);
chk("disparo: el alumno añade casillas a su respuesta (md)", FX1.write("rooms/123456/md/m1/X1/0/t", [5]), true);
chk("disparo: NO en la respuesta del rival", FX1.write("rooms/123456/md/m1/X2/0/t", [5]), false);
console.log(`${ok}/${ok + bad} correctas`);
