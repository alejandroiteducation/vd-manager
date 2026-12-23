// Fase 16 · cuentas, biblioteca común y sugerencias.   node test-rules-16.js database.rules.json   (targaryen@3.1.0)
// Quién es quién: AD administrador+profesor · T1, T2 aceptados · TP aceptado que entra con contraseña · ES en espera · NU Google nueva
//   · OF retirado · NO rechazado · A1 alumno con cuenta de T1 · P1, P2 alumnos con PIN
const T = require("targaryen"), rules = require(require("path").resolve(process.argv[2]));
const tk = (uid, p, x) => ({ uid, provider: p, token: Object.assign({ firebase: { sign_in_provider: p } }, x) });
const G = uid => tk(uid, "google.com", { email: uid.toLowerCase() + "@gmail.com", email_verified: true });
const PW = (uid, v = true) => tk(uid, "password", { email: uid.toLowerCase() + "@correo.ee", email_verified: v });
const ST = uid => tk(uid, "password", { email: "s1aaaaaaaa.1@alumnos.vd-manager.app", email_verified: false });
const AN = uid => tk(uid, "anonymous", {});
const now = Date.now(), D = 86400000, W = "data:image/webp;base64,AAAA", C = "a".repeat(20), C2 = "b".repeat(20), C3 = "c".repeat(20), C4 = "d".repeat(20);
const I1 = "1".repeat(40), I2 = "2".repeat(40), I3 = "3".repeat(40), I4 = "4".repeat(40), I9 = "9".repeat(40);
const pal = (l1, w1, l2, w2, st, n) => ({ l1, w1, l2, w2, st, n, at: now });
const K1 = "es:calvo:et:kiilas", KS = "es:egemplo:et:näide", KN = "es:pepu:et:tagumik";
const base = {
  admins: { AD: true }, profs: { AD: { st: "ok" }, T1: { st: "ok" }, T2: { st: "ok" }, TP: { st: "ok" }, OF: { st: "off" }, NO: { st: "no" } },
  profreq: { ES: { name: "Eva", mail: "es@gmail.com", at: now } },
  tinv: { [C]: { exp: now + D, nota: "Mari" }, [C2]: { exp: now - 1 }, [C3]: { exp: now + D, mail: "nu@gmail.com" }, [C4]: { exp: now + D, used: "T2" } },
  teachers: { AD: { sets: { s1: { titulo: "x" } }, imgdata: { im: W }, auddata: { au: W }, roster: { z: { name: "Ana" } }, imgorig: { im: W }, games: { g: 1 } }, T1: { sets: { s: 1 }, imgdata: { im: W } }, T2: { sets: { s: 1 } }, OF: { sets: { s: 1 } }, ES: { sets: { s: 1 } } },
  uidmap: { A1: { sid: "s1aaaaaaaa", t: "T1", v: 1, inv: "x" } },
  students: { s1aaaaaaaa: { t: "T1", u: "ana", grp: "g1", v: 1 }, sofaaaaaaa: { t: "OF", u: "leo", grp: "g1", v: 1 } },
  shares: { ABC234: { owner: "T1" } }, com: { c1: { owner: "T1", name: "x", tpl: "y", ex: 1 } },
  hw: { h1: { owner: "T1", groups: { g1: "7A" }, openAt: now - D, dueAt: now + D, title: "x", goal: 3, qs: [1] }, h2: { owner: "T1", groups: { g1: "7A" }, openAt: now - 2 * D, dueAt: now - D, title: "x", goal: 3, qs: [1] } },
  hwsug: { h1: { s1aaaaaaaa: { 0: { q: "q", w: "pepu", at: now } } } },
  rooms: { "123456": { owner: "T1", players: { P1: { name: "Ana", av: "a" }, P2: { name: "Leo", av: "a" } }, kicked: { P2: true }, game: { st: "play" }, sug: { P1: { 0: { q: "q1", w: "pepu", at: now } } } },
    "111111": { owner: "OF", players: { P1: { name: "Ana", av: "a" } } } },
  fleets: { "111111": { m: { P1: 1 } } }, pub: { fc: { ABCDEF: { owner: "OF", cards: [1], named: true } }, res: { ABCDEF: { P1: { n: "Ana", s: 1 } } } },
  bib: { pal: { [K1]: pal("es", "calvo", "et", "kiilas", "ok", 1), [KS]: pal("es", "egemplo", "et", "näide", "sus", 1), [KN]: pal("es", "pepu", "et", "tagumik", "no", 1) },
    dir: { es: { calvo: { [K1]: { l: "et", w: "kiilas", st: "ok", n: 1 } } } }, palh: { [K1]: { T2: now } },
    img: { [I1]: { st: "new", w: 640, h: 480, size: 50000, at: now }, [I2]: { st: "den", w: 640, h: 480, size: 50000, at: now }, [I3]: { st: "ok", w: 640, h: 480, size: 50000, at: now } },
    imgd: { [I1]: W, [I2]: W, [I3]: W }, imgm: { [I1]: W, [I2]: W, [I3]: W }, imgp: { es: { perro: { [I1]: true } } }, imgk: { [I1]: { "es:perro": true } },
    imgh: { [I1]: { T1: now }, [I2]: { T1: now }, [I3]: { T1: now, T2: now } }, den: { [I2]: { T2: { why: "der", at: now } } }, ret: { [I9]: now },
    sug: { "es:culo:et:pepu": { la: "es", wa: "culo", lb: "et", wb: "pepu", st: "new", at: now, t: { T2: 7 } } } } };
const mk = d => T.database(rules, d).with({ debug: false }), mod = f => { const d = JSON.parse(JSON.stringify(base)); f(d); return mk(d); };
const db = mk(base); let ok = 0, bad = 0;
const chk = (n, r, w) => { if (r.allowed === w) { ok++; console.log("PASS " + n); } else { bad++; console.log("FAIL " + n + " → " + r.allowed + ", esperado " + w); } };
// en las lecturas se pasa «now» a mano: targaryen no lo pone solo; Firebase sí
const SI = true, NOO = false, rd = (n, u, p, w, b = db) => chk(n, b.as(u).read(p, { now: Date.now() }), w), wr = (n, u, p, v, w, b = db) => chk(n, b.as(u).write(p, v), w), up = (n, u, v, w, b = db) => chk(n, b.as(u).update("", v), w);
const FUERA = { "en espera": G("ES"), "Google nueva": G("NU"), "retirado": G("OF"), "rechazado": G("NO"), "contraseña sin verificar": PW("NV", false), "contraseña verificada sin aceptar": PW("NP"), "alumno con cuenta": ST("A1"), "alumno con PIN": AN("P1") };

// --- A · nadie se hace administrador
for (const [k, u] of Object.entries({ ...FUERA, "profesor": G("T1"), "administrador": G("AD") })) {
  wr(`A1 ${k}: no se pone administrador`, u, `admins/${u.uid}`, true, NOO);
  wr(`A2 ${k}: no reescribe admins entero`, u, "admins", { [u.uid]: true }, NOO);
  up(`A3 ${k}: tampoco en una escritura con otras rutas`, u, { [`admins/${u.uid}`]: true, [`terms/${u.uid}`]: { v: 1, at: now } }, NOO);
}
wr("A4 el administrador no nombra a otro", G("AD"), "admins/T1", true, NOO); wr("A5 ni borra su marca", G("AD"), "admins/AD", null, NOO);
rd("A6 cada uno lee solo su marca", G("AD"), "admins/AD", SI); rd("A7 no la de otro", G("T1"), "admins/AD", NOO); rd("A8 ni la lista", G("AD"), "admins", NOO);
wr("A9 la cuenta del administrador con contraseña no tiene sus poderes", tk("AD", "password", { email: "ad@gmail.com", email_verified: true }), "profs/ES", { st: "ok" }, NOO);
rd("A10 … ni ve las solicitudes", tk("AD", "password", { email: "ad@gmail.com", email_verified: true }), "profreq", NOO);
wr("A11 nadie escribe en la raíz", G("AD"), "", { admins: { AD: true } }, NOO); rd("A12 nadie lee la raíz", G("AD"), "", NOO);

// --- B · quien no está aceptado no entra ni lee nada
for (const [k, u] of Object.entries(FUERA)) {
  wr(`B1 ${k}: no se acepta solo`, u, `profs/${u.uid}`, { st: "ok", mail: u.token.email || "x@x" }, NOO);
  rd(`B2 ${k}: no lee la lista de profesores`, u, "profs", NOO); rd(`B3 ${k}: ni las solicitudes`, u, "profreq", NOO); rd(`B4 ${k}: ni las invitaciones`, u, "tinv", NOO);
  rd(`B5 ${k}: no abre una cuenta de profesor propia`, u, `teachers/${u.uid}`, NOO); wr(`B6 ${k}: ni la escribe`, u, `teachers/${u.uid}/sets/n`, { titulo: "x" }, NOO);
  rd(`B7 ${k}: ni la de otro`, u, "teachers/T1/sets", NOO); rd(`B8 ${k}: ni la Comunidad`, u, "com", NOO); rd(`B9 ${k}: ni lo compartido`, u, "shares/ABC234", NOO);
  wr(`B10 ${k}: no abre salas`, u, "rooms/654321", { owner: u.uid }, NOO);
  for (const p of ["pal", `pal/${K1}`, "dir/es/calvo", "palh", "img", `img/${I1}`, `imgd/${I1}`, `imgm/${I1}`, "imgp/es/perro", `imgk/${I1}`, "imgh", "den", "ret", "sug", "sug/es:culo:et:pepu/st"]) rd(`B11 ${k}: no lee bib/${p.slice(0, 22)}`, u, "bib/" + p, NOO);
}
rd("B12 el retirado no lee sus alumnos", G("OF"), "students/sofaaaaaaa", NOO); rd("B13 ni su sala abierta", G("OF"), "rooms/111111", NOO); rd("B14 ni resultados de sus enlaces", G("OF"), "pub/res/ABCDEF", NOO); rd("B15 ni su Flota", G("OF"), "fleets/111111", NOO);
rd("B16 el alumno sigue leyendo las imágenes de su profesor", ST("A1"), "teachers/T1/imgdata/im", SI);
rd("B17 profesor con contraseña ya aceptado: entra igual", PW("TP"), "teachers/TP", SI); wr("B18 … y guarda", PW("TP"), "teachers/TP/sets/n", { titulo: "x" }, SI);
rd("B19 profesor con Google", G("T1"), "teachers/T1", SI); rd("B20 un profesor no lee la cuenta de otro", G("T2"), "teachers/T1", NOO);
rd("B21 el administrador tampoco lee la de otro profesor", G("AD"), "teachers/T1", NOO); rd("B22 ni sus alumnos", G("AD"), "students/s1aaaaaaaa", NOO); rd("B23 ni sus deberes", G("AD"), "hwsug/h1", NOO);

// --- C · solicitud
const RQ = (u, x) => Object.assign({ name: "Nuria", mail: u.token.email, at: now }, x);
wr("C1 Google nueva pide acceso", G("NU"), "profreq/NU", RQ(G("NU"), { centro: "TK", msg: "hola" }), SI);
wr("C2 con contraseña y correo verificado, también", PW("NP"), "profreq/NP", RQ(PW("NP")), SI);
wr("C3 con el correo sin verificar, no", PW("NV", false), "profreq/NV", RQ(PW("NV", false)), NOO);
wr("C4 no con el correo de otra persona", G("NU"), "profreq/NU", RQ(G("NU"), { mail: "jefe@gmail.com" }), NOO);
wr("C5 no en nombre de otra cuenta", G("NU"), "profreq/ES", RQ(G("NU")), NOO);
wr("C6 un alumno con cuenta no pide", ST("A1"), "profreq/A1", RQ(ST("A1")), NOO); wr("C7 un alumno con PIN no pide", AN("P1"), "profreq/P1", { name: "a", mail: "a@a", at: now }, NOO);
wr("C8 el retirado no vuelve a pedir", G("OF"), "profreq/OF", RQ(G("OF")), NOO); wr("C9 el rechazado tampoco", G("NO"), "profreq/NO", RQ(G("NO")), NOO);
wr("C10 campos de más, no", G("NU"), "profreq/NU", RQ(G("NU"), { st: "ok" }), NOO); wr("C11 mensaje larguísimo, no", G("NU"), "profreq/NU", RQ(G("NU"), { msg: "x".repeat(201) }), NOO);
rd("C12 en espera: lee su solicitud", G("ES"), "profreq/ES", SI); rd("C13 y su ficha (para saber si le aceptan)", G("ES"), "profs/ES", SI); rd("C14 no la de otro", G("NU"), "profreq/ES", NOO);
wr("C15 retira su solicitud", G("ES"), "profreq/ES", null, SI); wr("C16 no la de otro", G("NU"), "profreq/ES", null, NOO);

// --- D · el administrador
rd("D1 ve solicitudes", G("AD"), "profreq", SI); rd("D2 ve profesores", G("AD"), "profs", SI);
up("D3 acepta (alta y fuera de la cola a la vez)", G("AD"), { "profs/ES": { st: "ok", name: "Eva", mail: "es@gmail.com", at: now, by: "AD" }, "profreq/ES": null }, SI);
up("D4 rechaza", G("AD"), { "profs/ES": { st: "no", mail: "es@gmail.com", at: now }, "profreq/ES": null }, SI);
wr("D5 retira", G("AD"), "profs/T1/st", "off", SI); wr("D6 readmite", G("AD"), "profs/OF/st", "ok", SI);
wr("D7 no puede retirarse a sí mismo", G("AD"), "profs/AD/st", "off", NOO); wr("D8 ni borrarse", G("AD"), "profs/AD", null, NOO);
wr("D9 un estado inventado, no", G("AD"), "profs/T1/st", "admin", NOO);
wr("D10 un profesor no acepta a nadie", G("T1"), "profs/ES", { st: "ok" }, NOO); wr("D11 ni retira a otro", G("T1"), "profs/T2/st", "off", NOO); wr("D12 ni cambia su propia ficha", G("T1"), "profs/T1/name", "x", NOO);
wr("D13 el retirado no se readmite", G("OF"), "profs/OF/st", "ok", NOO); wr("D14 ni borrando su ficha", G("OF"), "profs/OF", null, NOO);
rd("D15 un profesor no ve la lista de profesores", G("T1"), "profs", NOO); rd("D16 ni las solicitudes", G("T1"), "profreq", NOO);

// --- E · invitaciones
const CAN = (u, c, x) => ({ [`profs/${u.uid}`]: Object.assign({ st: "ok", name: "N", mail: u.token.email, at: now, inv: c }, x), [`tinv/${c}/used`]: u.uid });
wr("E1 el administrador crea una", G("AD"), "tinv/" + "e".repeat(20), { exp: now + 7 * D, nota: "Mari", at: now }, SI); wr("E2 un profesor no invita", G("T1"), "tinv/" + "e".repeat(20), { exp: now + 7 * D }, NOO);
up("E3 Google nueva la canjea", G("NU"), CAN(G("NU"), C), SI); up("E4 cuenta con contraseña verificada, también", PW("NP"), CAN(PW("NP"), C), SI); up("E5 sin verificar, no", PW("NV", false), CAN(PW("NV", false), C), NOO);
up("E6 caducada, no", G("NU"), CAN(G("NU"), C2), NOO); up("E7 ya usada, no", G("NU"), CAN(G("NU"), C4), NOO); up("E8 inventada, no", G("NU"), CAN(G("NU"), "z".repeat(20)), NOO);
up("E9 atada a su correo, sí", G("NU"), CAN(G("NU"), C3), SI); up("E10 atada al correo de otro, no", G("XX"), CAN(G("XX"), C3), NOO);
wr("E11 sin gastarla, no entra", G("NU"), "profs/NU", CAN(G("NU"), C)["profs/NU"], NOO); wr("E12 no se gasta sin entrar", G("NU"), `tinv/${C}/used`, "NU", NOO);
up("E13 el retirado no vuelve con una invitación", G("OF"), CAN(G("OF"), C), NOO); up("E14 el rechazado tampoco", G("NO"), CAN(G("NO"), C), NOO);
up("E15 no se da de alta a otro con ella", G("NU"), { "profs/XX": CAN(G("NU"), C)["profs/NU"], [`tinv/${C}/used`]: "XX" }, NOO); up("E16 un alumno con cuenta, no", ST("A1"), CAN(ST("A1"), C), NOO); up("E17 un alumno con PIN, no", AN("P1"), { "profs/P1": { st: "ok", inv: C, at: now }, [`tinv/${C}/used`]: "P1" }, NOO);
up("E18 no mete datos de más (by)", G("NU"), CAN(G("NU"), C, { by: "AD" }), NOO); rd("E19 no ve para quién era", G("NU"), `tinv/${C}`, NOO); rd("E20 solo si ha caducado", G("NU"), `tinv/${C}/exp`, SI);
wr("E21 no alarga la caducidad", G("NU"), `tinv/${C2}/exp`, now + D, NOO); wr("E22 código corto, no", G("AD"), "tinv/ABC", { exp: now + D }, NOO); wr("E23 el administrador la anula", G("AD"), `tinv/${C}`, null, SI);

// --- F · copiar todo a otra cuenta
const cp = x => mod(d => { d.copia = { AD: Object.assign({ c: C, exp: now + D }, x) }; }), PET = { uid: "T2", mail: "t2@gmail.com", c: C };
wr("F1 el administrador crea el permiso", G("AD"), "copia/AD", { c: C, exp: now + D }, SI); wr("F2 un profesor no", G("T1"), "copia/T1", { c: C, exp: now + D }, NOO); wr("F3 más de 24 h, no", G("AD"), "copia/AD", { c: C, exp: now + 2 * D }, NOO);
wr("F4 la cuenta nueva se presenta con el código", G("T2"), "copia/AD/pet", PET, SI, cp()); wr("F5 con otro código, no", G("T2"), "copia/AD/pet", { ...PET, c: C2 }, NOO, cp()); wr("F6 con el correo de otro, no", G("T2"), "copia/AD/pet", { ...PET, mail: "ad@gmail.com" }, NOO, cp());
wr("F7 sin aceptar, no", G("NU"), "copia/AD/pet", { uid: "NU", mail: "nu@gmail.com", c: C }, NOO, cp()); wr("F8 caducado, no", G("T2"), "copia/AD/pet", PET, NOO, cp({ exp: now - 1 })); wr("F9 si otro se presentó antes, no lo pisa", G("T1"), "copia/AD/pet", { uid: "T1", mail: "t1@gmail.com", c: C }, NOO, cp({ pet: PET }));
rd("F10 sin confirmar no lee nada", G("T2"), "teachers/AD/sets", NOO, cp({ pet: PET })); wr("F11 no se confirma solo", G("T2"), "copia/AD/ok", true, NOO, cp({ pet: PET })); wr("F12 confirma el administrador", G("AD"), "copia/AD/ok", true, SI, cp({ pet: PET })); wr("F13 no puede confirmar sin nadie", G("AD"), "copia/AD/ok", true, NOO, cp());
const OKK = cp({ pet: PET, ok: true });
for (const k of ["vlib", "trmem", "sets", "setq", "setx", "setfolders", "videos", "images", "imgfolders", "auds", "library", "categories", "prefs", "avatars", "avoff", "banned", "groups", "story", "favcom", "imgdata/im", "auddata/au"]) rd(`F14 confirmado: lee ${k}`, G("T2"), "teachers/AD/" + k, SI, OKK);
for (const k of ["", "/roster", "/nickok", "/hwg", "/games", "/gamesx", "/leagues", "/stats", "/tasks", "/trashdata", "/imgorig", "/live"]) rd(`F15 … pero no teachers/AD${k}`, G("T2"), "teachers/AD" + k, NOO, OKK);
wr("F16 ni escribe en ella", G("T2"), "teachers/AD/sets/s1", null, NOO, OKK); rd("F17 otro profesor no aprovecha el permiso", G("T1"), "teachers/AD/sets", NOO, OKK); rd("F18 caducado: se cierra", G("T2"), "teachers/AD/sets", NOO, cp({ pet: PET, ok: true, exp: now - 1 }));
wr("F19 al terminar lo cierra la cuenta nueva", G("T2"), "copia/AD", null, SI, OKK); wr("F20 otro no", G("T1"), "copia/AD", null, NOO, OKK); rd("F21 no abre la cuenta de un tercero", G("T2"), "teachers/T1/sets", NOO, OKK);

// --- G · palabras
const N = pal("es", "Mesa/a", "et", "laud", "new", 1), KM = "es:mesa_a:et:laud", put = (u, k, p, o = {}) => ({ [`bib/pal/${k}`]: p, [`bib/palh/${k}/${u}`]: now, ...o });
const dirs = p => ({ [`bib/dir/es/mesa_a/${KM}`]: { l: "et", w: "laud", st: p.st, n: p.n }, [`bib/dir/et/laud/${KM}`]: { l: "es", w: "Mesa/a", st: p.st, n: p.n } });
up("G1 un profesor añade una pareja nueva, con su búsqueda en los dos sentidos", G("T1"), put("T1", KM, N, dirs(N)), SI);
up("G2 no la añade ya «revisada»", G("T1"), put("T1", KM, { ...N, st: "ok" }), NOO); up("G3 sin huella, no", G("T1"), { [`bib/pal/${KM}`]: N }, NOO); up("G4 con la huella de otro, no", G("T1"), { [`bib/pal/${KM}`]: N, [`bib/palh/${KM}/T2`]: now }, NOO);
up("G5 clave que no es la suya, no", G("T1"), put("T1", "es:otra:et:laud", N), NOO); up("G6 frase larga, no", G("T1"), put("T1", "es:" + "x".repeat(41) + ":et:laud", pal("es", "x".repeat(41), "et", "laud", "new", 1)), NOO); up("G7 idiomas al revés (duplicada), no", G("T1"), put("T1", "et:laud:es:mesa", pal("et", "laud", "es", "mesa", "new", 1)), NOO);
const M2 = { ...base.bib.pal[K1], n: 2 };
up("G8 otro profesor la usa: suma 1", G("T1"), put("T1", K1, M2, { [`bib/dir/es/calvo/${K1}`]: { l: "et", w: "kiilas", st: "ok", n: 2 } }), SI); up("G9 no suma dos veces", G("T2"), put("T2", K1, M2), NOO); up("G10 no suma de más", G("T1"), put("T1", K1, { ...M2, n: 50 }), NOO); up("G11 no cambia el estado al sumar", G("T1"), put("T1", KS, { ...base.bib.pal[KS], n: 2, st: "ok" }), NOO);
up("G12 «posible falta»: entra en la cola", G("T1"), put("T1", KM, { ...N, st: "sus" }), SI); up("G13 … pero no en las búsquedas", G("T1"), put("T1", KM, { ...N, st: "sus" }, dirs({ ...N, st: "sus" })), NOO); up("G14 ni diciendo ahí otra cosa", G("T1"), put("T1", KM, { ...N, st: "sus" }, dirs(N)), NOO);
wr("G15 una rechazada no vuelve a las búsquedas", G("T1"), `bib/dir/es/pepu/${KN}`, { l: "et", w: "tagumik", st: "ok", n: 1 }, NOO); wr("G16 un profesor no borra", G("T1"), `bib/pal/${K1}`, null, NOO); wr("G17 ni quita de las búsquedas", G("T1"), `bib/dir/es/calvo/${K1}`, null, NOO);
up("G18 el administrador acepta una posible falta", G("AD"), { [`bib/pal/${KS}/st`]: "ok", [`bib/dir/es/egemplo/${KS}`]: { l: "et", w: "näide", st: "ok", n: 1 } }, SI); up("G19 marca coloquial", G("AD"), { [`bib/pal/${K1}/st`]: "col", [`bib/dir/es/calvo/${K1}/st`]: "col" }, SI); up("G20 rechaza y quita", G("AD"), { [`bib/pal/${K1}/st`]: "no", [`bib/dir/es/calvo/${K1}`]: null }, SI);
rd("G21 un profesor busca una palabra", G("T1"), "bib/dir/es/calvo", SI); rd("G22 no lee la lista entera ni la cola", G("T1"), "bib/pal", NOO); rd("G23 ni quién la usa", G("T1"), `bib/palh/${K1}`, NOO); rd("G24 el administrador sí", G("AD"), "bib/palh", SI);
rd("G25 un profesor no descarga todo el índice", G("T1"), "bib/dir", NOO);
// términos (se encienden más adelante con cfg/tv)
const TV = mod(d => { d.cfg = { tv: 1 }; d.terms = { T2: { v: 1, at: now } }; });
up("G26 con términos activos, quien no los aceptó no aporta", G("T1"), put("T1", KM, N, dirs(N)), NOO, TV); up("G27 quien los aceptó, sí", G("T2"), put("T2", KM, N, dirs(N)), SI, TV); rd("G28 sin aceptarlos no pierde sus sets", G("T1"), "teachers/T1", SI, TV);
wr("G29 cada uno acepta los suyos", G("T1"), "terms/T1", { v: 1, lang: "es", at: now }, SI); wr("G30 no los de otro", G("T1"), "terms/T2", { v: 1, at: now }, NOO); wr("G31 solo el administrador los activa", G("T1"), "cfg/tv", 9, NOO); wr("G32 …", G("AD"), "cfg/tv", 1, SI);

// --- H · imágenes
const IM = { st: "new", w: 640, h: 480, size: 50000, at: now }, sube = (u, i, x = {}) => ({ [`bib/img/${i}`]: IM, [`bib/imgd/${i}`]: W, [`bib/imgm/${i}`]: W, [`bib/imgh/${i}/${u}`]: now, [`bib/imgp/es/gato/${i}`]: true, [`bib/imgk/${i}/es:gato`]: true, ...x });
up("H1 un profesor comparte una imagen", G("T1"), sube("T1", I4), SI); up("H2 ya «revisada», no", G("T1"), sube("T1", I4, { [`bib/img/${I4}`]: { ...IM, st: "ok" } }), NOO); up("H3 sin huella, no", G("T1"), (() => { const o = sube("T1", I4); delete o[`bib/imgh/${I4}/T1`]; return o; })(), NOO); up("H4 a nombre de otro, no", G("T1"), sube("T2", I4), NOO);
up("H5 algo que no es imagen, no", G("T1"), sube("T1", I4, { [`bib/imgd/${I4}`]: "hola" }), NOO); up("H6 demasiado grande, no", G("T1"), sube("T1", I4, { [`bib/imgd/${I4}`]: W + "A".repeat(100000) }), NOO); up("H7 una retirada no vuelve", G("T1"), sube("T1", I9), NOO);
rd("H8 un profesor la ve", G("T2"), `bib/imgd/${I1}`, SI); rd("H9 una denunciada, no", G("T2"), `bib/imgd/${I2}`, NOO); rd("H10 ni su miniatura", G("T1"), `bib/imgm/${I2}`, NOO); rd("H11 el administrador sí", G("AD"), `bib/imgd/${I2}`, SI); rd("H12 un profesor no lista el banco entero", G("T1"), "bib/imgd", NOO); rd("H13 ni ve quién la subió", G("T2"), `bib/imgh/${I1}`, NOO); rd("H14 el administrador sí", G("AD"), `bib/imgh/${I1}`, SI);
wr("H15 no cambia la imagen de otro", G("T2"), `bib/imgd/${I1}`, W + "BBBB", NOO); wr("H16 ni la suya ya subida", G("T1"), `bib/imgd/${I1}`, W + "BBBB", NOO);
const den = (u, i, st) => ({ [`bib/img/${i}/st`]: st || "den", [`bib/den/${i}/${u}`]: { why: "der", at: now } });
up("H17 denunciar la oculta en el acto", G("T2"), den("T2", I1), SI); up("H18 también una revisada", G("T2"), den("T2", I3), SI); wr("H19 no se oculta sin denuncia", G("T2"), `bib/img/${I1}/st`, "den", NOO); wr("H20 no se quita la denuncia", G("T1"), `bib/img/${I2}/st`, "new", NOO); wr("H21 ni borrándola", G("T2"), `bib/den/${I2}/T2`, null, NOO);
rd("H22 no se ve quién denunció", G("T1"), `bib/den/${I2}`, NOO); up("H23 quien ya denunció no repite", G("T2"), den("T2", I2), NOO, mod(d => { d.bib.img[I2].st = "ok"; })); up("H24 el administrador la mantiene", G("AD"), { [`bib/img/${I2}/st`]: "ok" }, SI);
const borra = (i, x) => ({ [`bib/img/${i}`]: null, [`bib/imgd/${i}`]: null, [`bib/imgm/${i}`]: null, ...x });
up("H25 🔒 después: quien la subió la retira del todo", G("T1"), borra(I1, { [`bib/imgh/${I1}/T1`]: null, [`bib/imgp/es/perro/${I1}`]: null, [`bib/imgk/${I1}/es:perro`]: null }), SI); up("H26 otro no", G("T2"), borra(I1, { [`bib/imgh/${I1}/T1`]: null }), NOO); up("H27 si otro también la subió, no la borra", G("T1"), borra(I3, { [`bib/imgh/${I3}/T1`]: null }), NOO); wr("H28 … solo quita su parte", G("T1"), `bib/imgh/${I3}/T1`, null, SI);
up("H29 no borra pruebas de una denunciada", G("T1"), borra(I2, { [`bib/imgh/${I2}/T1`]: null }), NOO); wr("H30 ni su huella en ella", G("T1"), `bib/imgh/${I2}/T1`, null, NOO); wr("H31 no quita su huella dejando la imagen", G("T1"), `bib/imgh/${I1}/T1`, null, NOO);
up("H32 el administrador la retira para siempre", G("AD"), borra(I2, { [`bib/imgh/${I2}`]: null, [`bib/ret/${I2}`]: now }), SI); rd("H33 los profesores leen la lista de retiradas", G("T1"), "bib/ret", SI); wr("H34 no la escriben", G("T1"), `bib/ret/${I1}`, now, NOO);
wr("H35 quien no la subió no le pone palabras", G("T2"), `bib/imgp/es/burro/${I1}`, true, NOO); wr("H36 quien la subió, sí", G("T1"), `bib/imgp/es/burro/${I1}`, true, SI); up("H37 subir la misma suma huella y palabra", G("T2"), { [`bib/imgh/${I1}/T2`]: now, [`bib/imgp/es/can/${I1}`]: true }, SI);
for (const [k, u] of Object.entries(FUERA)) { up(`H38 ${k}: no sube imágenes`, u, sube(u.uid, I4), NOO); up(`H39 ${k}: no añade palabras`, u, put(u.uid, KM, N), NOO); }

// --- I · sugerencias
const R = "rooms/123456/sug/", SG = w => ({ q: "q1", w, at: now });
wr("I1 un alumno con PIN propone", AN("P1"), R + "P1/1", SG("pepu"), SI); wr("I2 la quinta, sí", AN("P1"), R + "P1/4", SG("pepu"), SI); wr("I3 la sexta, no", AN("P1"), R + "P1/5", SG("pepu"), NOO); wr("I4 no cambia una enviada", AN("P1"), R + "P1/0", SG("otra"), NOO); wr("I5 ni la borra", AN("P1"), R + "P1/0", null, NOO); wr("I6 ni todas de golpe", AN("P1"), R + "P1", null, NOO);
wr("I7 no por otro", AN("P1"), R + "P2/1", SG("pepu"), NOO); wr("I8 expulsado, no", AN("P2"), R + "P2/0", SG("pepu"), NOO); wr("I9 quien no está en la sala, no", AN("P7"), R + "P7/0", SG("pepu"), NOO); wr("I10 sin partida, no", AN("P1"), "rooms/111111/sug/P1/0", SG("pepu"), NOO);
wr("I11 palabrota, no", AN("P1"), R + "P1/1", SG("mierda"), NOO); wr("I12 texto largo, no", AN("P1"), R + "P1/1", SG("x".repeat(41)), NOO); wr("I13 datos de más, no", AN("P1"), R + "P1/1", { ...SG("pepu"), name: "Ana" }, NOO);
rd("I14 no lee las propuestas", AN("P1"), "rooms/123456/sug", NOO); rd("I15 ni la suya", AN("P1"), R + "P1", NOO); rd("I16 su profesor sí", G("T1"), "rooms/123456/sug", SI); wr("I17 y las vacía en la siguiente partida", G("T1"), "rooms/123456/sug", null, SI); rd("I18 el administrador no ve las de la sala de otro", G("AD"), "rooms/123456/sug", NOO);
wr("I19 deberes: el alumno con cuenta propone", ST("A1"), "hwsug/h1/s1aaaaaaaa/1", SG("pepu"), SI); wr("I20 la sexta, no", ST("A1"), "hwsug/h1/s1aaaaaaaa/5", SG("pepu"), NOO); wr("I21 deberes cerrados, no", ST("A1"), "hwsug/h2/s1aaaaaaaa/0", SG("pepu"), NOO); wr("I22 un alumno con PIN, no", AN("P1"), "hwsug/h1/s1aaaaaaaa/1", SG("pepu"), NOO); rd("I23 no las lee", ST("A1"), "hwsug/h1/s1aaaaaaaa", NOO); rd("I24 su profesor sí", G("T1"), "hwsug/h1", SI); rd("I25 otro no", G("T2"), "hwsug/h1", NOO); wr("I26 borrar al alumno las borra", G("T1"), "hwsug/h1/s1aaaaaaaa", null, SI);
const Q = "es:culo:et:pepu", QN = "es:nalgas:et:pepu", sg = x => ({ la: "es", wa: "nalgas", lb: "et", wb: "pepu", st: "new", at: now, ...x });
wr("I27 el profesor las envía agrupadas", G("T1"), `bib/sug/${QN}`, sg({ t: { T1: 7 } }), SI); wr("I28 no ya aceptadas", G("T1"), `bib/sug/${QN}`, sg({ st: "ok" }), NOO); wr("I29 no a nombre de otro", G("T1"), `bib/sug/${QN}`, sg({ t: { T2: 7 } }), NOO); wr("I30 no con nombres de alumnos", G("T1"), `bib/sug/${QN}`, sg({ alumno: "Ana" }), NOO); wr("I31 suma a una existente", G("T1"), `bib/sug/${Q}/t/T1`, 3, SI); wr("I32 no cambia lo de otro", G("T1"), `bib/sug/${Q}/t/T2`, 9, NOO); wr("I33 no decide", G("T1"), `bib/sug/${Q}/st`, "ok", NOO); wr("I34 decide el administrador", G("AD"), `bib/sug/${Q}/st`, "col", SI);
for (const [k, u] of Object.entries(FUERA)) wr(`I35 ${k}: no escribe en las agrupadas`, u, `bib/sug/${QN}`, sg({ t: { [u.uid]: 1 } }), NOO);

// --- J · condición a condición (escrituras y lecturas sueltas: cada nodo se defiende solo, sin contar con los demás)
const AP = tk("AD", "password", { email: "ad@gmail.com", email_verified: true }), cpp = cp({ pet: PET });
for (const p of ["profs", "tinv", "terms", "bib/pal", "bib/palh", "bib/img", "bib/imgh", "bib/den", "bib/sug"]) { rd(`J1 administrador con contraseña: no lee ${p}`, AP, p, NOO); rd(`J1 administrador con Google: sí lee ${p}`, G("AD"), p, SI); rd(`J1 profesor: no lee ${p}`, G("T1"), p, NOO); }
rd("J2 permiso de copia: lo lee el administrador", G("AD"), "copia/AD", SI, cpp); rd("J2 … con contraseña no", AP, "copia/AD", NOO, cpp); rd("J2 … la cuenta nueva sí", G("T2"), "copia/AD", SI, cpp); rd("J2 … otro no", G("T1"), "copia/AD", NOO, cpp);
rd("J2 … un administrador no lee el de otro", G("AD"), "copia/T1", NOO, mod(d => { d.copia = { T1: { c: C, exp: now + D } }; })); wr("J2 … ni lo crea en otra cuenta", G("AD"), "copia/T1", { c: C, exp: now + D }, NOO); wr("J2 … con contraseña no lo crea", AP, "copia/AD", { c: C, exp: now + D }, NOO);
wr("J3 la cuenta nueva no lo cierra sin confirmar", G("T2"), "copia/AD", null, NOO, cpp); wr("J3 ni lo alarga", G("T2"), "copia/AD", { c: C, exp: now + D, pet: PET, ok: true }, NOO, OKK); wr("J3 el administrador no se presenta a sí mismo", tk("AD", "google.com", { email: "ad@gmail.com" }), "copia/AD/pet/uid", 5, NOO, cp()); wr("J3 no se presenta por otro", G("T1"), "copia/AD/pet", { uid: "T2", mail: "t1@gmail.com", c: C }, NOO, cp());
const E20 = "e".repeat(20);
for (const [n, p, v] of [["invita", "tinv/" + E20, { exp: now + D }], ["activa términos", "cfg/tv", 1], ["cambia estado de palabra", `bib/pal/${K1}/st`, "col"], ["borra de las búsquedas", `bib/dir/es/calvo/${K1}`, null], ["borra huellas de palabra", `bib/palh/${K1}`, null], ["borra una huella de palabra", `bib/palh/${K1}/T2`, null], ["da por buena una imagen", `bib/img/${I1}/st`, "ok"], ["cambia una imagen", `bib/imgd/${I1}`, W + "B"], ["cambia una miniatura", `bib/imgm/${I1}`, W + "B"], ["quita una palabra de imagen", `bib/imgp/es/perro/${I1}`, null], ["borra las palabras de imagen", `bib/imgk/${I1}`, null], ["borra una palabra de imagen", `bib/imgk/${I1}/es:perro`, null], ["borra las huellas de imagen", `bib/imgh/${I3}`, null], ["borra la huella de otro", `bib/imgh/${I3}/T2`, null], ["borra denuncias", `bib/den/${I2}`, null], ["borra una denuncia", `bib/den/${I2}/T2`, null], ["marca retirada", `bib/ret/${I1}`, now], ["decide una sugerencia", `bib/sug/${Q}/st`, "ok"]]) { wr(`J4 ${n}: el administrador sí`, G("AD"), p, v, SI); wr(`J4 ${n}: con contraseña no`, AP, p, v, NOO); wr(`J4 ${n}: un profesor no`, G("T1"), p, v, NOO); }
for (const [n, p, v] of [["huellas de palabra", `bib/palh/${K1}`, { T9: now }], ["huellas de imagen", `bib/imgh/${I1}`, { T9: now }], ["denuncias", `bib/den/${I1}`, { T9: { why: "der", at: now } }], ["palabras de imagen", `bib/imgk/${I1}`, { "es:x": true }]]) wr(`J5 el administrador no inventa ${n} en bloque`, G("AD"), p, v, NOO);
// quien no puede aportar: retirado (OF) y profesor sin aceptar los términos vigentes (T1 con cfg/tv)
const con = (u, extra) => mod(d => { d.bib.imgh[I1][u] = now; d.bib.imgh[I3][u] = now; d.bib.imgd[I4] = undefined; delete d.bib.imgd[I4]; Object.assign(d.bib.imgd, { "5555555555555555555555555555555555555555": W }); d.bib.imgm["5555555555555555555555555555555555555555"] = W; d.bib.imgp.es.zz = { "5555555555555555555555555555555555555555": true }; d.bib.imgk["5555555555555555555555555555555555555555"] = { "es:zz": true }; d.bib.palh[KN] = { [u]: 1 }; extra && extra(d); });
const I5 = "5".repeat(40), sueltas = u => [["huella de palabra", `bib/palh/${K1}/${u}`, now], ["búsqueda", `bib/dir/et/kiilas/${K1}`, { l: "es", w: "calvo", st: "ok", n: 1 }], ["palabra a imagen", `bib/imgp/es/can/${I1}`, true], ["palabra a imagen (2)", `bib/imgk/${I1}/es:can`, true], ["quitar palabra huérfana", `bib/imgp/es/zz/${I5}`, null], ["quitar palabra huérfana (2)", `bib/imgk/${I5}/es:zz`, null], ["quitar imagen huérfana", `bib/imgd/${I5}`, null], ["quitar miniatura huérfana", `bib/imgm/${I5}`, null], ["quitar su huella", `bib/imgh/${I3}/${u}`, null], ["denunciar otra vez una oculta", `bib/den/${I2}/${u}`, { why: "per", at: now }], ["sumar a una sugerencia", `bib/sug/${Q}/t/${u}`, 3], ["enviar sugerencia", `bib/sug/${QN}`, sg({})]];
for (const [n, p, v] of sueltas("T1")) { wr(`J6 ${n}: profesor sí`, G("T1"), p, v, SI, con("T1")); wr(`J6 ${n}: sin los términos vigentes no`, G("T1"), p, v, NOO, con("T1", d => { d.cfg = { tv: 1 }; })); }
for (const [n, p, v] of sueltas("OF")) wr(`J7 ${n}: retirado no`, G("OF"), p, v, NOO, con("OF"));
for (const x of [G("OF")]) { up("J8 retirado con todas las rutas bien: no añade", x, put("OF", KM, N, dirs(N)), NOO); up("J8 ni sube", x, sube("OF", I4), NOO); }
const TVI = mod(d => { d.cfg = { tv: 1 }; }); up("J9 sin términos no sube imágenes", G("T1"), sube("T1", I4), NOO, TVI); wr("J9 ni su palabra suelta", G("T1"), `bib/pal/${KM}`, N, NOO, mod(d => { d.cfg = { tv: 1 }; d.bib.palh[KM] = {}; }));
// lecturas y escrituras de lo de otro
for (const p of [`bib/palh/${K1}/T2`, `bib/imgh/${I3}/T2`, `bib/den/${I2}/T2`, "profs/T2", "terms/T2"]) { rd(`J10 no lee ${p.slice(0, 9)}… de otro`, G("T1"), p, NOO); rd(`J10 la suya sí`, G("T2"), p, SI); }
wr("J11 no deja huella de palabra por otro", G("T1"), `bib/palh/${K1}/T9`, now, NOO); wr("J11 ni cambia la fecha de la suya", G("T2"), `bib/palh/${K1}/T2`, 5, NOO); wr("J11 ni la borra", G("T2"), `bib/palh/${K1}/T2`, null, NOO); wr("J11 ni en una pareja que no existe", G("T1"), `bib/palh/${KM}/T1`, now, NOO);
wr("J12 no deja huella de imagen por otro", G("T1"), `bib/imgh/${I1}/T9`, now, NOO); wr("J12 ni en una imagen que no existe", G("T1"), `bib/imgh/${I4}/T1`, now, NOO); wr("J12 ni en una oculta", G("T2"), `bib/imgh/${I2}/T2`, now, NOO); wr("J12 ni cambia la fecha", G("T1"), `bib/imgh/${I1}/T1`, 5, NOO);
const dd = mod(d => { d.bib.imgh[I2].T2 = now; }); wr("J12 ni la quita de una oculta aunque haya otra", G("T1"), `bib/imgh/${I2}/T1`, null, NOO, dd);
wr("J13 no denuncia por otro", G("T1"), `bib/den/${I2}/T9`, { why: "der", at: now }, NOO); wr("J13 ni cambia la suya", G("T2"), `bib/den/${I2}/T2`, { why: "pal", at: now }, NOO); wr("J13 ni denuncia sin ocultar", G("T2"), `bib/den/${I1}/T2`, { why: "der", at: now }, NOO); wr("J13 ni una que no existe", G("T2"), `bib/den/${I4}/T2`, { why: "der", at: now }, NOO);
up("J13 ni crea una imagen ya denunciada", G("T2"), { ...sube("T2", I4), [`bib/img/${I4}`]: { ...IM, st: "den" }, [`bib/den/${I4}/T2`]: { why: "der", at: now } }, NOO);
for (const k of ["w", "h", "size", "at"]) up(`J14 al denunciar no cambia «${k}»`, G("T2"), { ...den("T2", I1), [`bib/img/${I1}/${k}`]: 7 }, NOO);
for (const k of ["imgd", "imgm"]) { up(`J15 no sube sin ${k}`, G("T1"), (() => { const o = sube("T1", I4); delete o[`bib/${k}/${I4}`]; return o; })(), NOO); up(`J15 no retira dejando ${k}`, G("T1"), (() => { const o = borra(I1, { [`bib/imgh/${I1}/T1`]: null }); delete o[`bib/${k}/${I1}`]; return o; })(), NOO); wr(`J15 no deja ${k} suelta`, G("T1"), `bib/${k}/${I4}`, W, NOO); wr(`J15 no borra ${k} de una imagen viva`, G("T1"), `bib/${k}/${I1}`, null, NOO); const sin = mod(d => { delete d.bib[k][I1]; }); wr(`J15 no rellena ${k} de una imagen ya creada`, G("T2"), `bib/${k}/${I1}`, W, NOO, sin); rd(`J15 ${k} sin ficha no se lee`, G("T1"), `bib/${k}/${I5}`, NOO, con("T1")); }
wr("J15 no borra la ficha dejando su huella", G("T1"), `bib/img/${I1}`, null, NOO); const sinH = mod(d => { delete d.bib.imgh[I1]; }); up("J15 quien no la subió no la borra aunque no haya huella", G("T2"), borra(I1), NOO, sinH);
wr("J16 palabra a una imagen que no existe, no", G("T1"), `bib/imgp/es/x/${I4}`, true, NOO, mod(d => { d.bib.imgh[I4] = { T1: now }; })); wr("J16 …", G("T1"), `bib/imgk/${I4}/es:x`, true, NOO, mod(d => { d.bib.imgh[I4] = { T1: now }; })); wr("J16 ni a la de otro", G("T2"), `bib/imgk/${I1}/es:x`, true, NOO);
const lib = mod(d => { d.bib.palh[K1] = {}; });
for (const [k, v] of [["l1", "en"], ["w1", "Calvo"], ["l2", "ru"], ["w2", "Kiilas"]]) up(`J17 al sumar no cambia «${k}»`, G("T1"), put("T1", K1, { ...M2, [k]: v }), NOO); up("J17 una nueva empieza en 1", G("T1"), put("T1", KM, { ...N, n: 9 }), NOO); wr("J17 no suma con una huella vieja", G("T2"), `bib/pal/${K1}`, M2, NOO);
// sugerencias
wr("J18 no suma por otro", G("T1"), `bib/sug/${Q}/t/T9`, 3, NOO); wr("J18 ni baja lo suyo", G("T2"), `bib/sug/${Q}/t/T2`, 2, NOO); wr("J18 ni lo borra", G("T2"), `bib/sug/${Q}/t/T2`, null, NOO); wr("J18 ni suma a una que no existe", G("T1"), `bib/sug/${QN}/t/T1`, 2, NOO); wr("J18 ni reescribe una existente", G("T2"), `bib/sug/${Q}`, { la: "es", wa: "culo", lb: "et", wb: "pepu", st: "new", at: now }, NOO);
wr("J19 deberes: otro profesor no borra propuestas", G("T2"), "hwsug/h1", null, NOO); wr("J19 ni las de un alumno", G("T2"), "hwsug/h1/s1aaaaaaaa", null, NOO); wr("J19 su profesor no las inventa", G("T1"), "hwsug/h1/s1aaaaaaaa", { 1: SG("x") }, NOO); wr("J19 ni en bloque", G("T1"), "hwsug/h1", { zz: { 1: SG("x") } }, NOO); wr("J19 su profesor las borra todas", G("T1"), "hwsug/h1", null, SI);
const h = f => mod(f), HS = "hwsug/h1/s1aaaaaaaa/1"; wr("J20 el alumno no cambia la enviada", ST("A1"), "hwsug/h1/s1aaaaaaaa/0", SG("otra"), NOO); wr("J20 ni la borra", ST("A1"), "hwsug/h1/s1aaaaaaaa/0", null, NOO); wr("J20 ni propone por otro", ST("A1"), "hwsug/h1/sofaaaaaaa/1", SG("x"), NOO, h(d => { d.students.sofaaaaaaa.t = "T1"; }));
wr("J20 cuenta antigua, no", ST("A1"), HS, SG("x"), NOO, h(d => { d.students.s1aaaaaaaa.v = 2; })); wr("J20 bloqueado, no", ST("A1"), HS, SG("x"), NOO, h(d => { d.students.s1aaaaaaaa.blk = true; })); wr("J20 de otro profesor, no", ST("A1"), HS, SG("x"), NOO, h(d => { d.students.s1aaaaaaaa.t = "T2"; })); wr("J20 de otro grupo, no", ST("A1"), HS, SG("x"), NOO, h(d => { d.students.s1aaaaaaaa.grp = "g9"; })); wr("J20 antes de abrir, no", ST("A1"), HS, SG("x"), NOO, h(d => { d.hw.h1.openAt = now + D / 2; }));
const of2 = h(d => { d.hw.h1.owner = "OF"; }); rd("J21 retirado: no lee las de sus deberes", G("OF"), "hwsug/h1", NOO, of2); wr("J21 ni las borra", G("OF"), "hwsug/h1", null, NOO, of2); wr("J21 ni una", G("OF"), "hwsug/h1/s1aaaaaaaa", null, NOO, of2);
wr("J22 en la sala, un compañero no propone por otro", AN("P1"), "rooms/123456/sug/P3/0", SG("x"), NOO, h(d => { d.rooms["123456"].players.P3 = { name: "Eva", av: "a" }; }));
// cuentas y términos
wr("J23 términos: no se borran", G("T2"), "terms/T2", null, NOO, TV); wr("J23 ni se vuelve a una versión anterior", G("T2"), "terms/T2", { v: 1, at: now }, NOO, h(d => { d.terms = { T2: { v: 2, at: now } }; })); wr("J23 con correo sin verificar no", PW("NV", false), "terms/NV", { v: 1, at: now }, NOO); wr("J23 un alumno con cuenta no", tk("A1", "google.com", { email: "a@a.ee" }), "terms/A1", { v: 1, at: now }, NOO); wr("J23 un alumno con PIN no", AN("P1"), "terms/P1", { v: 1, at: now }, NOO); wr("J23 en espera sí", G("ES"), "terms/ES", { v: 1, at: now }, SI);
const AG = tk("A1", "google.com", { email: "a1@gmail.com", email_verified: true }); wr("J24 una cuenta que ya es de alumno no pide acceso ni con Google", AG, "profreq/A1", RQ(AG), NOO); up("J24 ni canjea una invitación", AG, CAN(AG, C), NOO);
up("J25 invitado: no entra con otro estado", G("NU"), CAN(G("NU"), C, { st: "off" }), NOO); up("J25 ni con el correo de otro", G("NU"), CAN(G("NU"), C, { mail: "jefe@gmail.com" }), NOO); up("J25 ni sin código", G("NU"), { "profs/NU": { st: "ok", mail: "nu@gmail.com", at: now } }, NOO); wr("J25 ni da de alta a otro", G("NU"), "profs/XX", { st: "ok", mail: "nu@gmail.com", at: now, inv: C }, NOO, h(d => { d.tinv[C].used = undefined; delete d.tinv[C].used; }));
wr("J26 el administrador no crea solicitudes por otro", G("AD"), "profreq/ZZ", { name: "Z", mail: "z@z.ee", at: now }, NOO); wr("J26 con contraseña no las borra", AP, "profreq/ES", null, NOO); wr("J27 una invitación usada no cambia de dueño", G("NU"), `tinv/${C4}/used`, "NU", NOO); up("J27 ni se marca a nombre de otro", G("NU"), { ...CAN(G("NU"), C), [`tinv/${C}/used`]: "T1" }, NOO);
for (const k of ["imgd", "imgm"]) rd(`J28 imagen denunciada (${k}): el administrador con contraseña no la ve`, AP, `bib/${k}/${I2}`, NOO);
up("J29 con una sola invitación no entran dos cuentas a la vez", G("NU"), { ...CAN(G("NU"), C), "profs/XX": CAN(G("NU"), C)["profs/NU"] }, NOO);
console.log(`\n${ok}/${ok + bad} correctas`); process.exit(bad ? 1 : 0);
