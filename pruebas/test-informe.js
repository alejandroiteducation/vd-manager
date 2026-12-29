/* VD Manager · v0.39-b4 · 📊 informe de la partida (js/informe.js, parte pura), sin navegador.   node test-informe.js [carpeta de la app]
   Resumen de la clase · % por pregunta con su color (verde ≥ 80, amarillo 60–79, rojo < 60) · casillas verde/rojo/gris · primer intento y «×N»
   en contrarreloj/carrera · respuestas incorrectas agrupadas · «las más falladas primero» · ficha del alumno (todas / solo falladas; por nº o % de fallos)
   · partidas anteriores (solo el resumen de games/) · filas del Excel. */
const path = require("path");
const APP = path.resolve(process.argv[2] || path.join(__dirname, "../vdmanager"));
const I = require(path.join(APP, "js/informe.js"));
const res = []; const ok = (n, c, x) => { res.push([n, !!c]); console.log((c ? "OK   " : "FAIL ") + n + (c ? "" : "  " + JSON.stringify(x === undefined ? "" : x).slice(0, 300))); };

/* ritmo dirigido: 5 alumnos × 4 preguntas (una respuesta por pregunta; Eva no contesta la 3) */
const R = (k, g, okv, ms, extra) => Object.assign({ k, g, ok: okv, ms, i: 1 }, extra || {});
const NR = k => ({ k, nr: true, i: 0 });
const gxD = { v: 1, tabla: true, rit: "dir", mod: "ffa", q: [{ k: 0, l: "perro", s: "koer" }, { k: 1, l: "gato", s: "kass" }, { k: 2, l: "inglés", s: "inglés" }, { k: 3, l: "casa", s: "maja" }],
  a: {
    u1: { n: "Ana", p: 1, s: 3900, r: [R(0, "koer", true, 2000), R(1, "kass", true, 3000), R(2, "inglés", true, 4000), R(3, "maja", true, 5000)] },
    u2: { n: "Bea", p: 2, s: 2900, r: [R(0, "koer", true, 3000), R(1, "kass", true, 3000), R(2, "ingles", false, 6000, { tl: true }), R(3, "maja", true, 4000)] },
    u3: { n: "Carlos", p: 3, s: 1900, r: [R(0, "koer", true, 1000), R(1, "koer", false, 2000), R(2, "Ingles", false, 5000, { tl: true }), R(3, "maja", true, 2000)] },
    u4: { n: "Dani", p: 4, s: 900, r: [R(0, "koer", true, 4000), R(1, "kass", true, 3000), R(2, "inglesa", false, 6000), R(3, "kodu", false, 3000)] },
    u5: { n: "Eva", p: 5, s: 800, r: [R(0, "kass", false, 3000), R(1, "kass", true, 3000), NR(2), R(3, "kodu", false, 3000)] }
  } };
const M = I.construir(gxD);
ok("A1 resumen: % de la clase (v0.45: la no contestada cuenta como fallo: 12 de 20), ✔, ✘, alumnos y respuestas", M.clase.c === 12 && M.clase.w === 7 && M.clase.np === 5 && M.clase.na === 19 && M.clase.pct === 60, M.clase);
ok("A2 tiempo medio de la clase", M.clase.ms === Math.round((2000 + 3000 + 4000 + 5000 + 3000 + 3000 + 6000 + 4000 + 1000 + 2000 + 5000 + 2000 + 4000 + 3000 + 6000 + 3000 + 3000 + 3000 + 3000) / 19), M.clase.ms);
const q = k => M.q.find(x => x.k === k);
ok("A3 % por pregunta: 80 · 80 · 20 · 60 (la no contestada, como fallo)", q(0).pct === 80 && q(1).pct === 80 && q(2).pct === 20 && q(3).pct === 60, M.q.map(x => x.pct));
ok("A4 colores: ≥ 80 verde · 60–79 amarillo · < 60 rojo", I.color(80) === "v" && I.color(79) === "a" && I.color(60) === "a" && I.color(59) === "r" && I.color(null) === "" && I.color(q(2).pct) === "r" && I.color(q(3).pct) === "a");
const eva = M.a.find(a => a.n === "Eva");
ok("A5 casillas: verde, rojo y gris (no contestó)", eva.cells[1].st === "v" && eva.cells[0].st === "r" && eva.cells[2].st === "g" && eva.nr === 1, eva.cells);
ok("A6 la pregunta 3 sin respuesta de Eva cuenta 4 respuestas y la nombra", q(2).n === 4 && q(2).nr.join() === "Eva");
ok("A7 incorrectas agrupadas (mayúsculas y espacios iguales): «ingles» ×2 · «inglesa» ×1", q(2).malL.length === 2 && q(2).malL[0].who.length === 2 && q(2).malL[0].who.join() === "Bea,Carlos" && q(2).malL[1].g === "inglesa", q(2).malL);
ok("A8 aviso de tilde guardado en la respuesta", M.a.find(a => a.n === "Bea").cells[2].first.tl === true);
const mf = I.preguntas(M, true).map(x => x.k);
ok("A9 «las más falladas primero»: 3 · 4 · 1 · 2", mf.join() === "2,3,0,1", mf);
ok("A10 en orden normal, por número", I.preguntas(M, false).map(x => x.k).join() === "0,1,2,3");
ok("A11 clasificación con el puesto de la partida, % y ✔/✘ por alumno", (c => c.length === 5 && c[0].n === "Ana" && c[0].pct === 100 && c[3].n === "Dani" && c[3].c === 2 && c[3].w === 2 && c[3].pct === 50)(I.clasificacion(M)));
/* ficha */
const F1 = I.ficha(M, "u4"), F2 = I.ficha(M, "u4", { solo: true }), F3 = I.ficha(M, "u3", { orden: "f" });
ok("B1 ficha: su %, ✔, ✘, total y tiempo medio", F1.a.pct === 50 && F1.a.c === 2 && F1.a.w === 2 && F1.a.tot === 4 && F1.a.ms === 4000, F1.a);
ok("B2 ficha: todas (4) / solo las falladas (2: la 3 y la 4)", F1.rows.length === 4 && F2.rows.map(r => r.q.k).join() === "2,3", F2.rows.map(r => r.q.k));
ok("B3 ficha: por % de fallos de la clase (3 · 4 · 1 · 2)", F3.rows.map(r => r.q.k).join() === "2,3,0,1", F3.rows.map(r => r.q.k));
ok("B4 ficha de un alumno que no existe → null", I.ficha(M, "nadie") === null);
/* contrarreloj: varios intentos → primer intento y ×N */
const gxT = { v: 1, tabla: true, rit: "time", q: [{ k: 0, l: "uno", s: "üks" }, { k: 1, l: "dos", s: "kaks" }],
  a: { u1: { n: "Ana", r: [R(0, "üks", true, 2000), R(1, "kolm", false, 3000), Object.assign(R(0, "üks", true, 1000), { i: 2 }), Object.assign(R(1, "kaks", true, 2000), { i: 2 }), Object.assign(R(1, "kaks", true, 1500), { i: 3 })] },
       u2: { n: "Bea", r: [R(1, "kaks", true, 2000)] } } };
const T = I.construir(gxT), ana = T.a.find(a => a.n === "Ana");
ok("C1 contrarreloj: la casilla es el primer intento (rojo) y cuenta ×3", ana.cells[1].st === "r" && ana.cells[1].n === 3 && ana.cells[1].okLater === true, ana.cells[1]);
ok("C2 contrarreloj: % por pregunta con el primer intento (1 de 2 = 50 %)", T.q[1].pct === 50 && T.q[1].multi === 1, T.q[1]);
ok("C3 contrarreloj: el % del alumno cuenta todas sus respuestas (4 de 5)", ana.pct === 80 && ana.tot === 5, ana);
ok("C4 sin respuesta a una pregunta → gris y en «sin responder»", !T.a.find(a => a.n === "Bea").cells[0] && T.q[0].nr.join() === "Bea");
ok("C5 sin puesto guardado: la clasificación va por %", T.a[0].n === "Bea");
/* anuladas, vacío, Firebase (listas como objetos) */
const gxX = { tabla: true, rit: "dir", q: { 0: { k: 0, l: "a", s: "a" }, 1: { k: 1, l: "b", s: "b", x: true } }, a: { u1: { n: "Ana", r: { 0: R(0, "a", true, 1000), 1: R(1, "c", false, 1000) } } } };
const X = I.construir(gxX);
ok("D1 listas guardadas como objeto (Firebase) se leen igual", X.a[0].c === 1 && X.a[0].w === 1);
ok("D2 las preguntas anuladas no salen en la tabla ni en la ficha", I.preguntas(X).length === 1 && I.ficha(X, "u1").rows.length === 1);
ok("D3 sin detalle: modelo vacío sin errores", (e => e.a.length === 0 && e.clase.pct === null && e.tabla === false)(I.construir(null)));
ok("D4 gx.tabla = false (Partido, Eliminatorias, Tenis, Fleet Hunter) → sin tabla", I.construir(Object.assign({}, gxD, { tabla: false })).tabla === false);
/* partidas anteriores (solo games/{id}) */
const recOld = { mod: "ffa", rank: [{ n: "Ana", pos: 1, s: 900, c: 9, w: 1 }, { n: "Bea", pos: 2, s: 500, c: 5, w: 5 }] };
const S0 = I.resumenDeRec(recOld), C0 = I.clasificacion(null, recOld);
ok("E1 partida antigua: resumen desde la clasificación (70 %, 14 ✔, 6 ✘, 2 alumnos, sin tiempo)", S0.pct === 70 && S0.c === 14 && S0.w === 6 && S0.np === 2 && S0.na === 20 && S0.ms === null, S0);
ok("E2 partida antigua: clasificación con % (90 y 50)", C0[0].pct === 90 && C0[1].pct === 50 && C0[1].p === 2);
ok("E3 partida nueva: se usa el resumen guardado (sum)", I.resumenDeRec({ sum: { pct: 68, c: 13, w: 6, np: 5, na: 19, ms: 3368 } }).ms === 3368);
ok("E4 Eliminatorias (puesto sin ✔/✘): % vacío", I.clasificacion(null, { rank: [{ n: "Ana", pos: 1 }] })[0].pct === null);
/* Excel */
const tx = k => k, X1 = I.filasExcel(M, {}, tx, "Partida");
ok("F1 Excel: tres hojas (Resumen, Tabla, Respuestas)", Object.keys(X1).join() === "Resumen,Tabla,Respuestas", Object.keys(X1));
ok("F2 Excel · Resumen: % de la clase y una fila por alumno", X1.Resumen[2][1] === "60 %" && X1.Resumen.filter(r => r[1] === "Ana" || r[1] === "Eva").length === 2);
ok("F3 Excel · Tabla: % por pregunta y ✔/✘ por casilla (gris vacía)", X1.Tabla[1].slice(2).join() === "80,80,20,60" && X1.Tabla.find(r => r[0] === "Eva").slice(2).join() === "✘,✔,,✘", X1.Tabla);
ok("F4 Excel · Respuestas: pregunta, respuesta, ✔/✘, solución, tiempo, intento y tilde", (r => r && r[3] === "ingles" && r[4] === "✘" && r[5] === "inglés" && r[6] === 6 && r[7] === 1 && r[8] === "⚠")(X1.Respuestas.find(r => r[0] === "Bea" && r[1] === 3)), X1.Respuestas.slice(0, 4));
ok("F5 Excel · Respuestas: la no contestada sale como «sin responder»", X1.Respuestas.some(r => r[0] === "Eva" && r[1] === 3 && r[4] === "infSinResp"));
ok("F6 Excel de una partida antigua: solo el Resumen", Object.keys(I.filasExcel(null, recOld, tx)).join() === "Resumen");
ok("F7 tiempo con un decimal", I.segs(3368) === "3,4 s" && I.segs(null) === "—");

/* v0.46-b5.1 (Alejandro, 29/12): bien escrita con pista = amarillo: ni acierto ni fallo */
const H = (k, g, x) => Object.assign(R(k, g, false, 1000), x || { pi: 1 }), gxP = { v: 1, tabla: true, rit: "dir", q: [{ k: 0, l: "uno", s: "uno" }, { k: 1, l: "dos", s: "dos" }], a: { u1: { n: "Ana", p: 1, r: [R(0, "uno", true, 1000), H(1, "dos 💡×2")] }, u2: { n: "Bea", p: 2, r: [H(0, "uno 💡×1"), H(1, "tres 💡×1", {})] } } }, P = I.construir(gxP), PA = P.a.find(a => a.n === "Ana"), PB = P.a.find(a => a.n === "Bea");
ok("G1 con pista: aparte de aciertos y fallos, y el total cuadra", PA.c === 1 && PA.h === 1 && PA.w === 0 && PA.tot === 2 && PB.h === 1 && PB.w === 1 && P.clase.h === 2 && P.clase.w === 1 && P.clase.na === 4, P.clase);
ok("G2 no cuenta como acierto en el %", PA.pct === 50 && P.clase.pct === 25 && P.q[1].pct === 0, [PA.pct, P.clase.pct, P.q[1].pct]);
ok("G3 los trozos: v p · p r", I.trozos(P, "u1").map(z => z.st).join("") === "vp" && I.trozos(P, "u2").map(z => z.st).join("") === "pr");
ok("G4 en la pregunta, no va con las respuestas equivocadas", P.q[1].pis.join() === "Ana" && P.q[1].w === 1 && P.q[1].malL.length === 1 && P.q[1].malL[0].g === "tres 💡×1", P.q[1].malL);
const XP = I.filasExcel(P, {}, tx, "x"); ok("G5 Excel: 💡 en la tabla y en las respuestas, y su columna; sin pistas, como antes", XP.Tabla.find(r => r[0] === "Ana").slice(2).join() === "✔,💡" && XP.Respuestas.filter(r => r[4] === "💡").length === 2 && XP.Resumen.some(r => r[0] === "💡 sqPis" && r[1] === 2) && !JSON.stringify(X1).includes("💡"), XP.Resumen);
ok("G6 ficha, solo lo que no ha acertado: también las de con pista", I.ficha(P, "u1", { solo: true }).rows.length === 1);
ok("G7 las partidas guardadas antes no cambian (sin la marca, son fallos)", I.construir({ tabla: true, rit: "dir", q: gxP.q, a: { u1: { n: "Ana", r: [H(0, "uno 💡×1", {})] } } }).a[0].w === 1 && I.resumenDeRec({ sum: { pct: 50, c: 1, w: 1, np: 1, na: 2 } }).h === 0);
/* v0.46-b5.1 · fallo 93: en «Ordena la frase» el guion bajo solo une palabras en un trozo: no se enseña en los informes */
const MT = require("path").resolve(process.argv[2] || ".") + "/js/motor.js", src = require("fs").readFileSync(MT, "utf8"), et = eval("(" + (src.match(/const etiq = (I => \{.*?\});/) || [])[1] + ")");
ok("G8 «dolor_de_cabeza» sale con espacios; en los demás tipos no se toca", et({ tipo: "ordena", texto: "Yo tengo dolor_de_cabeza" }) === "Yo tengo dolor de cabeza" && et({ tipo: "hueco", texto: "Yo ___ tos" }) === "Yo ___ tos" && (src.match(/etiq\(I\)/g) || []).length === 2);

const n = res.filter(r => r[1]).length; console.log(`\n${n}/${res.length} correctas`); process.exit(n === res.length ? 0 : 1);
