/* VD Manager · 14F-1 · motor de las actividades de clase (js/tablero.js), sin navegador.   node test-tablero.js [carpeta de la app]
   Reparto (dentro, determinista, sin solapes si caben), escala y mínimo legible, unión con ≥ 25 % de solape, corrección de los 4 tipos con repetidos,
   orden de lectura con banda de fila, turnos sin repetir, puntos de equipos, cuadrícula de Memory y lo que falta para jugar. */
const path = require("path");
const APP = path.resolve(process.argv[2] || path.join(__dirname, "../vdmanager"));
const T = require(path.join(APP, "js/tablero.js"));
const res = []; const ok = (n, c, x) => { res.push([n, !!c]); console.log((c ? "OK   " : "FAIL ") + n + (c ? "" : "  " + JSON.stringify(x === undefined ? "" : x).slice(0, 300))); };
const P = n => Array.from({ length: n }, (_, i) => ({ a: { t: "palabra" + i }, b: { t: "sõna" + i } }));

/* M · b1.1: una cosa por tarjeta (§2.45) */
ok("M1 medios: Texto · Imagen · Texto para leer · Audio · Vídeo", T.MEDIOS.join() === "t,img,tts,aud,vid", T.MEDIOS);
ok("M2 tarjeta antigua texto + imagen → imagen (el texto se guarda para la lista de fallos)", (c => c.m === "img" && c.t === "perro")(T.carta({ t: "perro", img: "im1" })));
ok("M3 vídeo: YouTube, Vimeo y .mp4 sí; otra cosa no", T.vidInfo("https://youtu.be/dQw4w9WgXcQ").type === "yt" && T.vidInfo("https://vimeo.com/76979871").type === "vimeo" && T.vidInfo("https://example.com/a.mp4").type === "mp4" && !T.vidInfo("hola"), [T.vidInfo("https://youtu.be/dQw4w9WgXcQ"), T.vidInfo("https://vimeo.com/76979871")]);
ok("M4 corte del vídeo: desde < hasta; «hasta» 0 = hasta el final", (v => v.ini === 5 && v.fin === 12)(T.vidOf({ u: "https://example.com/a.mp4", ini: 5, fin: 12 })) && !T.vidOf({ u: "https://example.com/a.mp4", ini: 9, fin: 3 }).fin);
ok("M5 «Ocultar parejas correctas» marcada por defecto en Relaciona; se respeta si se desmarca", T.norm("relaciona", {}).ocultarOk === true && T.norm("relaciona", { ocultarOk: false }).ocultarOk === false);
ok("M6 una tarjeta de audio sin audio o de vídeo sin enlace está vacía", T.medio({ m: "aud", t: "x" }) === "aud" && T.fichas("relaciona", { pares: [{ a: { m: "aud", t: "x" }, b: { t: "y" } }, { a: { m: "vid", vid: {} }, b: { t: "z" } }, { a: { t: "a" }, b: { t: "b" } }] }).length === 2);

/* N · datos */
const n0 = T.norm("relaciona", {});
ok("N1 valores por defecto (corrección al momento, M, ES/ET, sonido, vertical)", n0.corr === "momento" && n0.tam === "M" && n0.lados.join() === "es,et" && n0.sonido && n0.orient === "v" && Array.isArray(n0.pares));
ok("N2 Firebase guarda listas como objetos: se leen en orden", T.norm("ordena", { items: { 1: { t: "b" }, 0: { t: "a" }, 2: "c" } }).items.map(c => c.t).join() === "a,b,c");
ok("N3 máximo 3 distractores", T.norm("relaciona", { extra: ["x", "y", "z", "w"] }).extra.length === 3);
ok("N4 cuenta: 20 parejas · 6 elementos en grupos · 5 para ordenar", T.cuenta("relaciona", { pares: P(20) }) === 20 && T.cuenta("clasifica", { grupos: [{ items: ["a", "b", "c"] }, { items: ["d", "e", "f"] }] }) === 6 && T.cuenta("ordena", { items: [1, 2, 3, 4, 5].map(String) }) === 5);

/* V · lo que falta para jugar (G5: 3 / 2×2 / 3 / 3) */
ok("V1 Relaciona: 2 parejas no bastan, 3 sí", T.valida("relaciona", { pares: P(2) }).includes("min") && !T.valida("relaciona", { pares: P(3) }).length);
ok("V2 Relaciona: pareja a medias avisa", T.valida("relaciona", { pares: P(3).concat([{ a: { t: "x" }, b: {} }]) }).includes("medias"));
ok("V3 Clasifica: 2 grupos con 2 cada uno; uno con 1 no vale", !T.valida("clasifica", { grupos: [{ fondo: "A", items: ["a", "b"] }, { fondo: "B", items: ["c", "d"] }] }).length && T.valida("clasifica", { grupos: [{ fondo: "A", items: ["a", "b"] }, { fondo: "B", items: ["c"] }] }).includes("min"));
ok("V4 Clasifica: grupo sin nombre ni imagen avisa", T.valida("clasifica", { grupos: [{ items: ["a", "b"] }, { fondo: "B", items: ["c", "d"] }] }).includes("fondo"));
ok("V5 Ordena 3 · Memory 3", T.valida("ordena", { items: ["a", "b"] }).includes("min") && !T.valida("ordena", { items: ["a", "b", "c"] }).length && !T.valida("memory", { pares: P(3) }).length && T.valida("memory", { pares: P(2) }).length);
ok("V6 sin máximo: 200 parejas se pueden jugar", !T.valida("relaciona", { pares: P(200) }).length);
ok("V7 tarjeta solo imagen vale", !T.valida("relaciona", { pares: [0, 1, 2].map(i => ({ a: { img: "im" + i }, b: { t: "w" + i } })) }).length);

/* F · fichas */
const fr = T.fichas("relaciona", { pares: P(5), extra: ["x", "y"] }, 42);
ok("F1 Relaciona: 2 por pareja + distractores (lado b, clave −1)", fr.length === 12 && fr.filter(f => f.key === -1 && f.side === "b").length === 2);
ok("F2 misma semilla → mismo orden; otra semilla → otro", JSON.stringify(T.fichas("relaciona", { pares: P(5) }, 42)) === JSON.stringify(T.fichas("relaciona", { pares: P(5) }, 42)) && JSON.stringify(T.fichas("relaciona", { pares: P(8) }, 1)) !== JSON.stringify(T.fichas("relaciona", { pares: P(8) }, 2)));
const cx = { grupos: [{ fondo: "A", items: ["a1", "a2", "a3"] }, { fondo: "B", items: ["b1", "b2", "b3"] }, { fondo: "C", items: ["c1", "c2"] }], orden: "turnos" };
const fc = T.fichas("clasifica", cx, 9);
ok("F3 Clasifica «turnos»: el primero de cada grupo, luego el segundo…", fc.length === 8 && fc.slice(0, 3).map(f => f.key).sort().join() === "0,1,2" && fc.slice(3, 6).map(f => f.key).sort().join() === "0,1,2");
ok("F4 Memory: 2 fichas por pareja", T.fichas("memory", { pares: P(6) }, 3).length === 12);

/* C · corrección (por contenido) */
const xr = { pares: [{ a: "rojo", b: "punane" }, { a: "rojo", b: "punane" }, { a: "azul", b: "sinine" }], extra: ["roheline"] };
const F = T.fichas("relaciona", xr, 5), A = F.filter(f => f.side === "a"), Bs = F.filter(f => f.side === "b" && f.key >= 0);
const a0 = A.find(f => f.key === 0), b1 = Bs.find(f => f.key === 1), b2 = Bs.find(f => f.key === 2), ex = F.find(f => f.key === -1);
ok("C1 pareja repetida: «rojo» de la 1.ª vale con «punane» de la 2.ª", T.okPar("relaciona", xr, a0, b1));
ok("C2 pareja equivocada no vale", !T.okPar("relaciona", xr, a0, b2));
ok("C3 distractor siempre es error; mismo lado no se une", !T.okPar("relaciona", xr, a0, ex) && !T.okPar("relaciona", xr, a0, A.find(f => f !== a0)));
ok("C4 el orden de los argumentos da igual", T.okPar("relaciona", xr, b1, a0));
const xc = { grupos: [{ fondo: "TENER", items: ["fiebre", "frío"] }, { fondo: "ESTAR", items: ["cansado", "frío"] }] }, ff = T.fichas("clasifica", xc, 1).find(f => f.c.t === "frío");
ok("C5 Clasifica: un elemento repetido en dos grupos vale en los dos", T.okGrupo(xc, ff, 0) && T.okGrupo(xc, ff, 1) && !T.okGrupo(xc, T.fichas("clasifica", xc, 1).find(f => f.c.t === "fiebre"), 1));
const xo = { items: ["yo", "tengo", "un", "perro", "y", "un", "gato"] }, fo = T.fichas("ordena", xo, 1).find(f => f.c.t === "un" && f.key === 2);
ok("C6 Ordena: palabra repetida vale en cualquiera de sus sitios", T.okOrden(xo, fo, 2) && T.okOrden(xo, fo, 5) && !T.okOrden(xo, fo, 3));
ok("C7 imagen igual = misma tarjeta (la imagen cuenta en la firma)", T.sig({ t: "", img: "i1" }) === T.sig({ img: "i1" }) && T.sig({ t: "Perro" }) === T.sig({ t: "perro" }) && T.sig({ t: "a", img: "x" }) !== T.sig({ t: "a" }));

/* O · orden de lectura (LearningApps: por filas; aquí, con banda de media altura) */
const L = [{ id: "c", x: 300, y: 112, h: 60 }, { id: "a", x: 100, y: 100, h: 60 }, { id: "b", x: 200, y: 88, h: 60 }, { id: "d", x: 50, y: 300, h: 60 }];
ok("O1 diferencias pequeñas de altura no cambian la fila", T.ordenLectura(L).join("") === "abcd", T.ordenLectura(L));
ok("O2 otra fila más abajo va después aunque esté a la izquierda", T.ordenLectura(L).indexOf("d") === 3);

/* E · escala */
const e1 = T.escala(1920, 1080, "M", 10), eS = T.escala(1920, 1080, "S", 10), eL = T.escala(1920, 1080, "L", 10);
ok("E1 lado mayor 1920: letra ≈ 32 px y tarjeta ≈ 336 px con pocas (LearningApps)", Math.abs(e1.font - 32) < 1 && Math.abs(e1.w - 336) < 4, e1);
ok("E2 S < M < L", eS.w < e1.w && e1.w < eL.w && eS.font < e1.font && e1.font < eL.font);
const e80 = T.escala(1920, 1080, "M", 80);
ok("E3 con 80 tarjetas se encogen pero no bajan del mínimo legible (16 px a 1920)", e80.font < e1.font && e80.font >= 16 && e80.w >= e80.font * 5.5, e80);
ok("E4 en una pizarra de 1280 × 800 el mínimo es 13 px", T.escala(1280, 800, "S", 200).font >= 13);
ok("E5 posiciones proporcionales (la escala depende del lado mayor)", T.escala(960, 540, "M", 10).w * 2 - e1.w <= 2);

/* R · reparto */
const box = Array.from({ length: 12 }, () => ({ w: 200, h: 110 }));
const R1 = T.reparto(box, 1920, 1000, 7), R2 = T.reparto(box, 1920, 1000, 7);
const inside = (R, W, H, b) => R.every((p, i) => p.x - b[i].w / 2 >= 0 && p.x + b[i].w / 2 <= W && p.y - b[i].h / 2 >= 0 && p.y + b[i].h / 2 <= H);
const overl = R => { let n = 0; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (T.solape({ ...R[i], w: 200, h: 110 }, { ...R[j], w: 200, h: 110 }) > 0) n++; return n; };
ok("R1 todas dentro del tablero", inside(R1, 1920, 1000, box));
ok("R2 determinista con la misma semilla", JSON.stringify(R1) === JSON.stringify(R2));
ok("R3 si caben, sin solapes", overl(R1) === 0, overl(R1));
const big = Array.from({ length: 80 }, () => ({ w: 200, h: 110 })), Rb = T.reparto(big, 1920, 1000, 3);
ok("R4 con 80 que no caben: se solapan (a propósito) y siguen dentro", inside(Rb, 1920, 1000, big) && overl(Rb.map(p => p)) > 0);
ok("R5 salen desde el centro: repartidas por todo el tablero (no en una esquina)", Math.min(...R1.map(p => p.x)) < 700 && Math.max(...R1.map(p => p.x)) > 1220);

/* U · unión (≥ 25 % de solape) */
ok("U1 solape 50 % → 0,5", Math.abs(T.solape({ x: 0, y: 0, w: 100, h: 100 }, { x: 50, y: 0, w: 100, h: 100 }) - .5) < 1e-9);
ok("U2 20 % no llega al 25 %", T.solape({ x: 0, y: 0, w: 100, h: 100 }, { x: 80, y: 0, w: 100, h: 100 }) < .25);
ok("U3 sin tocarse = 0", T.solape({ x: 0, y: 0, w: 10, h: 10 }, { x: 50, y: 50, w: 10, h: 10 }) === 0);

/* G · Memory */
const [c30, r30] = T.rejilla(30, 1900, 950);
ok("G1 30 fichas en 1900 × 950 caben sin desplazarse", c30 * r30 >= 30 && (1900 / c30) > 100 && (950 / r30) > 100, [c30, r30]);
const [c6, r6] = T.rejilla(6, 390, 700);
ok("G2 en un móvil en vertical, más filas que columnas", r6 >= c6, [c6, r6]);

/* Q · ¿quién sale? y equipos */
const tq = T.turnos(["Ana", "Bea", "Cris", "Dani", "Eva"], 11), first = Array.from({ length: 5 }, () => tq.next());
ok("Q1 sin repetir hasta agotar la lista", new Set(first).size === 5);
let rep = false, prev = first[4]; for (let i = 0; i < 200; i++) { const x = tq.next(); if (x === prev) rep = true; prev = x; }
ok("Q2 al volver a empezar no sale el mismo seguido", !rep);
ok("Q3 lista vacía → nada", T.turnos([], 1).next() === "");
const eq = T.equipos(["Rojos", "Azules", "Verdes"], false); eq.jugada(true); eq.jugada(false); eq.jugada(true); eq.jugada(true);
ok("Q4 +1 por acierto, fallo 0; el turno rota", eq.E.map(e => e.p).join() === "2,0,1" && eq.cur() === 1, eq.E);
const eq2 = T.equipos(["A", "B"], true); eq2.jugada(false); eq2.jugada(true);
ok("Q5 con «fallo −1»", eq2.E[0].p === -1 && eq2.E[1].p === 1 && eq2.podio()[0].n === "B");

const n = res.filter(r => r[1]).length; console.log(`\n${n}/${res.length} correctas`); process.exit(n === res.length ? 0 : 1);
