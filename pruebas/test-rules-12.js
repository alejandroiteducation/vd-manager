// Reglas nuevas de la Fase 12 (story, storyimg, storyl, stp). node test-rules-12.js ../vdmanager/database.rules.json  (npm i targaryen@3)
const T = require("targaryen"), rules = require(process.argv[2]);
const G = uid => ({ uid, provider: "google", token: { firebase: { sign_in_provider: "google.com" } } }), AN = uid => ({ uid, provider: "anonymous", token: { firebase: { sign_in_provider: "anonymous" } } });
const data = {
  uidmap: { A1: { sid: "s1", v: 1 }, A2: { sid: "s2", v: 1 }, A3: { sid: "s3", v: 1 }, A4: { sid: "s4", v: 2 }, A5: { sid: "s5", v: 1 } },
  students: { s1: { t: "T1", grp: "g1", v: 1 }, s2: { t: "T1", grp: "g2", v: 1 }, s3: { t: "T2", grp: "g1", v: 1 }, s4: { t: "T1", grp: "g1", v: 1 }, s5: { t: "T1", grp: "g1", v: 1, blk: true } },
  story: { T1: { st1: { m: { name: "H7", groups: { g1: true }, cfg: { rank: true } }, w: { w1: { name: "M1" } }, open: { g1: { w1: true } } }, st3: { m: { name: "H8", groups: { g1: true } } } } },
  storyimg: { T1: { st1: { i1: "data:x" } } },
  storyl: { T1: { g1: { st1: { name: "H7" } }, g2: {} } },
  stp: { s1: { T1_st1: { n: { a: { s: 2, best: 80 } } } } }
};
const db = T.database(rules, data).with({ debug: false }); let ok = 0, bad = 0;
const chk = (name, r, want) => { const got = r.allowed; if (got === want) ok++; else { bad++; console.log("FALLO", name, "→", got, "esperado", want); } };
chk("profe publica su historia", db.as(G("T1")).write("story/T1/st2", { m: { name: "x", groups: { g1: true } } }), true);
chk("otro profe no publica en la suya", db.as(G("T2")).write("story/T1/st1/m/name", "y"), false);
chk("alumno no escribe en la historia", db.as(AN("A1")).write("story/T1/st1/open/g1/w2", true), false);
chk("alumno del grupo lee la historia", db.as(AN("A1")).read("story/T1/st1/m"), true);
chk("alumno del grupo lee un mundo", db.as(AN("A1")).read("story/T1/st1/w/w1"), true);
chk("alumno de otro grupo no la lee", db.as(AN("A2")).read("story/T1/st1/m"), false);
chk("alumno de otro profe no la lee", db.as(AN("A3")).read("story/T1/st1/m"), false);
chk("alumno con sesión antigua (v distinta) no la lee", db.as(AN("A4")).read("story/T1/st1/m"), false);
chk("alumno bloqueado no la lee", db.as(AN("A5")).read("story/T1/st1/m"), false);
chk("profe dueño la lee", db.as(G("T1")).read("story/T1/st1"), true);
chk("alumno del grupo lee las imágenes", db.as(AN("A1")).read("storyimg/T1/st1/i1"), true);
chk("alumno de otro grupo no lee las imágenes", db.as(AN("A2")).read("storyimg/T1/st1/i1"), false);
chk("profe escribe imágenes", db.as(G("T1")).write("storyimg/T1/st1/i2", "data:y"), true);
chk("alumno lee el índice de su grupo", db.as(AN("A1")).read("storyl/T1/g1"), true);
chk("alumno no lee el índice de otro grupo", db.as(AN("A1")).read("storyl/T1/g2"), false);
chk("alumno no lee todo el índice del profe", db.as(AN("A1")).read("storyl/T1"), false);
chk("profe escribe el índice", db.as(G("T1")).write("storyl/T1/g1/st2", { name: "x" }), true);
chk("alumno guarda su progreso", db.as(AN("A1")).write("stp/s1/T1_st1/n/b", { s: 3, best: 100, last: 100, tries: 1, ms: 5000 }), true);
chk("alumno no guarda el de otro", db.as(AN("A1")).write("stp/s2/T1_st1/n/b", { s: 1 }), false);
chk("estrellas fuera de rango", db.as(AN("A1")).write("stp/s1/T1_st1/n/b", { s: 4 }), false);
chk("porcentaje fuera de rango", db.as(AN("A1")).write("stp/s1/T1_st1/n/b", { s: 1, best: 120 }), false);
chk("vidas fuera de rango", db.as(AN("A1")).write("stp/s1/T1_st1/me/lives", { n: 50, at: 1 }), false);
chk("alumno bloqueado no guarda", db.as(AN("A5")).write("stp/s5/T1_st1/n/b", { s: 1 }), false);
chk("alumno lee su progreso", db.as(AN("A1")).read("stp/s1"), true);
chk("profe del alumno lee su progreso", db.as(G("T1")).read("stp/s1"), true);
chk("otro profe no lo lee", db.as(G("T2")).read("stp/s1"), false);
chk("profe del alumno reinicia (borra)", db.as(G("T1")).write("stp/s1/T1_st1", null), true);
chk("profe no puede inventar progreso", db.as(G("T1")).write("stp/s1/T1_st1/n/c", { s: 3 }), false);
/* 12D: perfil y ranking */
chk("alumno guarda XP y monedas", db.as(AN("A1")).write("stp/s1/me", { xp: 120, coins: 40, inv: { b1: true }, avx: { bg: "b1" } }), true);
chk("monedas negativas no", db.as(AN("A1")).write("stp/s1/me/coins", -5), false);
chk("XP no numérica no", db.as(AN("A1")).write("stp/s1/me/xp", "mucho"), false);
const RK = { u: "Lobo", av: "", xp: 50, wk: "2026-49", wxp: 20, at: 1 };
chk("alumno escribe su fila de ranking", db.as(AN("A1")).write("storyrk/T1/st1/g1/s1", RK), true);
chk("alumno no escribe la fila de otro", db.as(AN("A1")).write("storyrk/T1/st1/g1/s4", RK), false);
chk("alumno no escribe en otro grupo", db.as(AN("A1")).write("storyrk/T1/st1/g2/s1", RK), false);
chk("ranking desactivado: no escribe", db.as(AN("A1")).write("storyrk/T1/st3/g1/s1", RK), false);
chk("XP negativa en ranking no", db.as(AN("A1")).write("storyrk/T1/st1/g1/s1", Object.assign({}, RK, { xp: -1 })), false);
chk("campo extra en ranking no", db.as(AN("A1")).write("storyrk/T1/st1/g1/s1", Object.assign({}, RK, { hack: 1 })), false);
chk("alumno bloqueado no escribe ranking", db.as(AN("A5")).write("storyrk/T1/st1/g1/s5", RK), false);
chk("alumno lee el ranking de su grupo", db.as(AN("A1")).read("storyrk/T1/st1/g1"), true);
chk("alumno no lee el ranking de otro grupo", db.as(AN("A1")).read("storyrk/T1/st1/g2"), false);
chk("profe lee el ranking", db.as(G("T1")).read("storyrk/T1/st1"), true);
chk("profe borra el ranking", db.as(G("T1")).write("storyrk/T1/st1", null), true);
chk("otro profe no lee el ranking", db.as(G("T2")).read("storyrk/T1/st1/g1"), false);
/* 12E: informes de progreso */
const REP = { sid: "s1", u: "Mari", grp: "g1", st: "st1", stn: "H7", at: 1, snap: { xp: 30, lvl: 1, stars: 3, done: 1, streak: 1, ms: 100, wxp: 30, worlds: [{ n: "🏠 La casa", p: 20 }] }, msg: "hola" };
chk("alumno manda un informe a su profe", db.as(AN("A1")).write("strep/T1/r1", REP), true);
chk("alumno no manda un informe en nombre de otro", db.as(AN("A1")).write("strep/T1/r1", Object.assign({}, REP, { sid: "s4" })), false);
chk("alumno no lo manda a otro profe", db.as(AN("A1")).write("strep/T2/r1", REP), false);
chk("alumno no se marca «visto»", db.as(AN("A1")).write("strep/T1/r1", Object.assign({}, REP, { seen: true, ok: true })), false);
chk("alumno bloqueado no manda", db.as(AN("A5")).write("strep/T1/r1", Object.assign({}, REP, { sid: "s5" })), false);
chk("grupo falso no", db.as(AN("A1")).write("strep/T1/r1", Object.assign({}, REP, { grp: "g2" })), false);
chk("campo extra no", db.as(AN("A1")).write("strep/T1/r1", Object.assign({}, REP, { x: 1 })), false);
chk("porcentaje de mundo > 100 no", db.as(AN("A1")).write("strep/T1/r1", Object.assign({}, REP, { snap: Object.assign({}, REP.snap, { worlds: [{ n: "x", p: 150 }] }) })), false);
const db2 = T.database(rules, Object.assign({}, data, { strep: { T1: { r1: REP } } })).with({ debug: false });
chk("alumno no cambia un informe ya mandado", db2.as(AN("A1")).write("strep/T1/r1/snap/stars", 99), false);
chk("alumno no lee los informes", db2.as(AN("A1")).read("strep/T1"), false);
chk("profe lee sus informes", db2.as(G("T1")).read("strep/T1"), true);
chk("otro profe no", db2.as(G("T2")).read("strep/T1"), false);
chk("profe marca visto, ✔ y comentario", db2.as(G("T1")).update("strep/T1/r1", { seen: true, ok: true, note: "¡Bien!" }), true);
chk("profe borra un informe", db2.as(G("T1")).write("strep/T1/r1", null), true);
chk("profe no inventa informes", db2.as(G("T1")).write("strep/T1/r9", REP), false);
/* 12F: gestión de alumnos */
const db3 = T.database(rules, Object.assign({}, data, { students: Object.assign({}, data.students, { s6: { t: "T1", grp: "g1", v: 1, u: "lukas", nickLock: true }, mari00001: { t: "T1", grp: "g1", v: 1, u: "mari" }, juan00001: { t: "T1", grp: "g1", v: 1, u: "juan", blk: true } }), uidmap: Object.assign({}, data.uidmap, { A6: { sid: "s6", v: 1 }, A8: { sid: "mari00001", v: 1 }, A9: { sid: "juan00001", v: 1 } }),
  stp: { s1: { T1_st1: { n: { a: { s: 2 } } }, T1_st9: { n: {} }, me: { xp: 10 } } }, nban: { T1: ["tonto"] } })).with({ debug: false });
chk("alumno cambia su apodo", db3.as(AN("A8")).write("students/mari00001/nick", "Lobo Gris"), true);
chk("apodo demasiado corto no", db3.as(AN("A8")).write("students/mari00001/nick", "Lo"), false);
chk("apodo de otro no", db3.as(AN("A1")).write("students/s2/nick", "Lobo"), false);
chk("apodo fijado por el profe: no lo cambia", db3.as(AN("A6")).write("students/s6/nick", "Otro"), false);
chk("bloqueado no cambia el apodo", db3.as(AN("A9")).write("students/juan00001/nick", "Otro"), false);
chk("alumno no se desbloquea", db3.as(AN("A9")).write("students/juan00001/blk", false), false);
chk("alumno no quita el candado del apodo", db3.as(AN("A6")).write("students/s6/nickLock", false), false);
chk("profe bloquea", db3.as(G("T1")).write("students/mari00001/blk", true), true);
chk("profe fija el apodo", db3.as(G("T1")).write("students/mari00001/nickLock", true), true);
chk("profe borra el apodo", db3.as(G("T1")).write("students/mari00001/nick", null), true);
chk("otro profe no bloquea", db3.as(G("T2")).write("students/mari00001/blk", true), false);
chk("profe reinicia una historia (con el perfil guardado)", db3.as(G("T1")).write("stp/s1/T1_st1", null), true);
chk("profe no cambia el perfil del alumno", db3.as(G("T1")).write("stp/s1/me/xp", 999), false);
chk("alumno lee la lista de apodos prohibidos de su profe", db3.as(AN("A1")).read("nban/T1"), true);
chk("alumno de otro profe no", db3.as(AN("A3")).read("nban/T1"), false);
chk("profe guarda su lista", db3.as(G("T1")).write("nban/T1", ["tonto", "feo"]), true);
chk("alumno no la cambia", db3.as(AN("A1")).write("nban/T1", []), false);
/* 12.1: bloqueo en deberes y filtro de apodos en las reglas */
chk("apodo con palabrota: lo paran las reglas", db3.as(AN("A8")).write("students/mari00001/nick", "La Puta Ama"), false);
chk("apodo con palabrota en mayúsculas también", db3.as(AN("A8")).write("students/mari00001/nick", "MIERDA99"), false);
chk("apodo «Conor» sí (solo «coño» con ñ está prohibido)", db3.as(AN("A8")).write("students/mari00001/nick", "Conor"), true);
chk("apodo normal con «aventura» sí", db3.as(AN("A8")).write("students/mari00001/nick", "Aventura"), true);
const HW = { owner: "T1", title: "x", goal: 1, groups: { g1: true }, openAt: 0, dueAt: 9e15, qs: [1] };
const db4 = T.database(rules, Object.assign({}, data, { students: Object.assign({}, data.students, { mari00001: { t: "T1", grp: "g1", v: 1, u: "mari" }, juan00001: { t: "T1", grp: "g1", v: 1, u: "juan", blk: true } }),
  uidmap: Object.assign({}, data.uidmap, { A8: { sid: "mari00001", v: 1 }, A9: { sid: "juan00001", v: 1 } }), hw: { hw0001: HW }, hwl: { T1: { g1: { hw0001: { t: 1 } } } } })).with({ debug: false });
chk("alumno lee su deber", db4.as(AN("A8")).read("hw/hw0001"), true);
chk("bloqueado no lee el deber", db4.as(AN("A9")).read("hw/hw0001"), false);
chk("bloqueado no lee la lista de deberes", db4.as(AN("A9")).read("hwl/T1/g1"), false);
chk("alumno manda su resultado", db4.as(AN("A8")).write("hwres/hw0001/mari00001", { cor: 3, wr: 1, pts: 30 }), true);
chk("bloqueado no manda resultado", db4.as(AN("A9")).write("hwres/hw0001/juan00001", { cor: 3, wr: 1, pts: 30 }), false);
chk("alumno manda una respuesta", db4.as(AN("A8")).write("hwans/hw0001/mari00001/a0", { k: 0, a: "0", ms: 500 }), true);   // 13.0: respuesta dada, sin veredicto
chk("bloqueado no manda respuestas", db4.as(AN("A9")).write("hwans/hw0001/juan00001/a0", { k: 0, a: "0", ms: 500 }), false);
chk("bloqueado no cambia su avatar", db4.as(AN("A9")).write("students/juan00001/av", "a3"), false);
chk("bloqueado sí lee su ficha (para ver el aviso)", db4.as(AN("A9")).read("students/juan00001"), true);
/* 12.1: salas de juego más privadas (profe, jugador y desconocido con el PIN) */
const RM = { owner: "T1", createdAt: 1, locked: false, group: { id: "g1", name: "7A" }, ban: ["tonto"], players: { X1: { name: "Ana", av: "a01" }, X2: { name: "Bea", av: "a02" }, X4: { name: "Dani", av: "a04" } }, kicked: { X4: true },
  game: { gm: "classic", st: "q" }, gimg: { i1: "data:x" }, sc: { X1: { pts: 10 } }, ans: { X1: { 0: { a: 1 } }, X2: { 0: { a: 2 } } }, role: { X1: "a", X2: "b" }, fx: { X1: { f1: { k: "ink" } } }, md: { m1: {} }, fr: { m1: {} }, live: { k: {} } };
const db5 = T.database(rules, Object.assign({}, data, { rooms: { "123456": RM } })).with({ debug: false });
chk("profe lee toda su sala", db5.as(G("T1")).read("rooms/123456"), true);
chk("otro profe no lee la sala", db5.as(G("T2")).read("rooms/123456"), false);
chk("desconocido con el PIN no lee toda la sala", db5.as(AN("Z9")).read("rooms/123456"), false);
chk("desconocido lee lo necesario para entrar (dueño, cerrada, grupo, apodos, lista prohibida)", ["owner", "locked", "group", "players", "ban"].every(k => db5.as(AN("Z9")).read("rooms/123456/" + k).allowed) ? { allowed: true } : { allowed: false }, true);
chk("desconocido no ve la partida", db5.as(AN("Z9")).read("rooms/123456/game"), false);
chk("desconocido no ve puntos", db5.as(AN("Z9")).read("rooms/123456/sc"), false);
chk("desconocido no ve la lista de expulsados", db5.as(AN("Z9")).read("rooms/123456/kicked"), false);
chk("cualquiera sabe si él mismo está expulsado", db5.as(AN("X4")).read("rooms/123456/kicked/X4"), true);
chk("jugador ve partida, imágenes, puntos, duelos y flota", ["game", "gimg", "sc", "md", "fr", "live"].every(k => db5.as(AN("X1")).read("rooms/123456/" + k).allowed) ? { allowed: true } : { allowed: false }, true);
chk("jugador ve sus respuestas, su papel y sus efectos", ["ans/X1", "role/X1", "fx/X1"].every(k => db5.as(AN("X1")).read("rooms/123456/" + k).allowed) ? { allowed: true } : { allowed: false }, true);
chk("jugador NO ve las respuestas de otro", db5.as(AN("X1")).read("rooms/123456/ans/X2"), false);
chk("jugador NO ve todas las respuestas", db5.as(AN("X1")).read("rooms/123456/ans"), false);
chk("jugador NO ve el papel de otro", db5.as(AN("X1")).read("rooms/123456/role/X2"), false);
chk("expulsado ya no ve la partida", db5.as(AN("X4")).read("rooms/123456/game"), false);
chk("profe crea una sala nueva (la transacción puede leer un PIN libre)", db5.as(G("T1")).read("rooms/999999"), true);
chk("jugador sigue pudiendo entrar", db5.as(AN("Z9")).write("rooms/123456/players/Z9", { name: "Zoe", av: "a05", joinedAt: 1 }), true);
console.log(`${ok}/${ok + bad} correctas`);
