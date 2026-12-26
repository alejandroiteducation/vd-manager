/* Fase 19 · motores de los juegos nuevos, sin navegador: node test-rondas.js [carpeta de la app]   (js/rondas.js: RD, CR, DF · js/mercado.js: MK) */
const path = require("path"), app = path.resolve(process.argv[2] || path.join(__dirname, "..", "vdmanager")), dir = require("fs").existsSync(app) ? app : path.join(__dirname, "..");
const { RD, CR, DF } = require(path.join(dir, "js/rondas.js")); global.RD = RD; globalThis.RD = RD; const MK = require(path.join(dir, "js/mercado.js")), TN = require(path.join(dir, "js/tenis.js"));
let n = 0, mal = 0; const ok = (t, c, x) => { n++; if (!c) { mal++; console.log("FAIL " + t, x === undefined ? "" : JSON.stringify(x).slice(0, 300)); } };
const pool = TN.buildPool(Array.from({ length: 60 }, (_, i) => ({ t: "ipick", dl: 1 + i % 5 })));
const azar = s => { let a = s; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };

/* ---------- destrezas ---------- */
ok("dz limita a 1–5 y acepta objetos de Firebase", JSON.stringify(RD.dz({ 0: 9, 1: 0, 2: "3", 3: null })) === "[5,1,3,1]", RD.dz({ 0: 9, 1: 0, 2: "3", 3: null }));
ok("sin datos = Equilibrado", JSON.stringify(RD.dz(null)) === JSON.stringify(RD.EQ));
ok("tiempo: nivel 1 no cambia, nivel 5 +20 %", RD.conTiempo(10, [1, 1, 1, 1]) === 10 && Math.abs(RD.conTiempo(10, [1, 5, 1, 1]) - 12) < 1e-9);

/* ---------- partidos ---------- */
function partido(k, to, seed, p, d, ig) {
  const r = azar(seed), m = { a: "A", b: "B", at: 1000, lim: 9e15, rd: { k, to, first: seed % 2, seed: "s" + seed, pool, ig } }, md = { A: { p: { d: d[0] } }, B: { p: { d: d[1] } } }; let now = 1000;
  for (let i = 0; i < 200; i++) { const R = RD.replay(m, md, now + 1e9); if (!R.nx) return { m, md, R }; const U = ["A", "B"]; U.forEach((u, j) => { const o = r() < p[j], at = R.nx.att === j; md[u][i] = { ok: o, ms: 3000, at: now + 3000, ...(o ? { c: k === "fut" ? Math.floor(r() * (at ? 5 : 3)) : r() < .5 ? 2 : 3, q: r() < .7 ? 1 : 0 } : {}) }; }); now += 8000; }
  return null;
}
for (const [k, to] of [["fut", 3], ["fut", 5], ["bas", 7], ["bas", 11], ["bas", 15]]) {
  let fin = 0, par = 0, igual = 0, sum = 0, lim = 0; const N = 300;
  for (let s = 1; s <= N; s++) { const x = partido(k, to, s, [.7, .7], [[3, 2, 2, 2], [3, 2, 2, 2]]); if (!x) continue; fin++; const S = x.R.s; if (S.win !== null && (S.g[0] !== S.g[1] || S.i >= 60)) par++; const y = RD.replay(x.m, JSON.parse(JSON.stringify(x.md)), 1e15); if (JSON.stringify(y.s.g) === JSON.stringify(S.g) && y.s.win === S.win) igual++; sum += S.i; lim = Math.max(lim, S.i); if (S.i % 2) par = -1; }
  ok(`${k} a ${to}: todos acaban, con ganador y tras una ronda completa`, fin === N && par === N, { fin, par }); ok(`${k} a ${to}: el mismo partido en todos los navegadores`, igual === N, igual); ok(`${k} a ${to}: duración razonable`, sum / N < 40 && lim <= 60, { media: sum / N, lim });
}
{ let imp = 0, sin = 0; for (let s = 1; s <= 400; s++) { const x = partido("fut", 5, s, [.7, .7], [[5, 5, 5, 5], [1, 1, 1, 1]], true), y = partido("fut", 5, s, [.7, .7], [[3, 2, 2, 2], [3, 2, 2, 2]], true); if (JSON.stringify(x.R.s.g) === JSON.stringify(y.R.s.g)) imp++; if (x.R.s.d[0][0] === 3) sin++; } ok("«Todos iguales»: las destrezas no cambian nada", imp === 400 && sin === 400, { imp, sin }); }
{ let g = 0; const N = 3000; for (let s = 1; s <= N; s++) if (partido("fut", 5, s, [.6, .8], [[5, 5, 5, 5], [1, 1, 1, 1]]).R.s.win === 0) g++; ok("quien sabe más gana más aunque el otro lo haya comprado todo (< 42 %)", g / N < .42, g / N); }
{ let g = 0; const N = 3000; for (let s = 1; s <= N; s++) if (partido("bas", 7, s, [.6, .8], [[5, 5, 5, 5], [1, 1, 1, 1]]).R.s.win === 0) g++; ok("lo mismo en baloncesto (< 45 %)", g / N < .45, g / N); }
{ const s = RD.init({ k: "fut", to: 5, first: 0, seed: "z" }, [RD.EQ, RD.EQ]), nx = RD.next(s), ev = RD.aplica(s, nx, [{ ok: true, c: 0 }, { ok: false }], 0); ok("solo acierta el que tira: gol", ev.pts === 1 && ev.how === "gol" && s.g[0] === 1, ev);
  const nx2 = RD.next(s); ok("el otro tira después, en la misma pareja de nivel", nx2.att === 1 && nx2.level === nx.level); const e2 = RD.aplica(s, nx2, [{ ok: true, c: 0 }, { ok: false }], 1); ok("falla el que tira: a las nubes y sin gol", e2.how === "nubes" && e2.pts === 0, e2); }
{ let par = 0, gol = 0; for (let i = 0; i < 500; i++) { const s = RD.init({ k: "fut", to: 5, first: 0, seed: "p" + i }, [[1, 1, 1, 1], [1, 1, 1, 1]]), ev = RD.aplica(s, RD.next(s), [{ ok: true, c: 0 }, { ok: true, c: 0 }], 0); /parada|imparable/.test(ev.how) ? par++ : gol++; } ok("aciertan los dos y el portero adivina: parada (o imparable)", par === 500, { par, gol }); }
{ const s = RD.init({ k: "fut", to: 3, first: 0, seed: "q" }, [RD.EQ, RD.EQ]); for (let i = 0; i < 6; i++) RD.aplica(s, RD.next(s), [{ ok: true, c: 2 }, { ok: false }].map((e, j) => ({ ok: true, c: RD.next(s).att === j ? 0 : 2 })), i); ok("empate tras los penaltis: muerte súbita", s.win === null && RD.next(s).sd === true, s.g); }
{ const m = { a: "A", b: "bot", at: 1000, lim: 9e15, bot: TN.mkBot("med"), rd: { k: "fut", to: 3, first: 0, seed: "b", pool } }, r0 = RD.replay(m, {}, 1100), r1 = RD.replay(m, {}, 60000); ok("la máquina no contesta antes de tiempo y luego sí", !r0.done[1] && r1.done[1] && !r1.done[0]); }
{ const m = { a: "A", b: "B", at: 0, lim: 9e15, rd: { k: "bas", to: 7, first: 0, seed: "tk", pool }, tk: { B: Object.assign({ from: 0, at: 0 }, TN.mkBot("easy")) } }, md = { A: { 0: { ok: true, at: 10, c: 2, q: 1 } } }, r = RD.replay(m, md, 1e9); ok("relevo: la máquina contesta por quien se fue", r.i === 1, r.i); }
{ const m = { a: "A", b: "B", at: 0, lim: 9e15, rd: { k: "fut", to: 5, first: 0, seed: "dl", pool, dl: 100 } }, md = { A: { 0: { ok: true, at: 50, c: 0 }, 1: { ok: true, at: 9000, c: 1 } }, B: { 0: { ok: false, at: 60 }, 1: { ok: false, at: 9000 } } }, r = RD.replay(m, md, 1e9); ok("límite de tiempo en eliminatorias: gana quien va por delante", r.s.win === 0 && r.s.lim === true, r.s.g); }

/* ---------- atletismo ---------- */
for (const lv of ["easy", "med", "hard"]) { const c = [0, 0, 0, 0], N = 2000; let ps = 0; const r = azar(7); for (let s = 0; s < N; s++) { const x = CR.nueva("r" + s, RD.EQ, lv); let k = 0; while (!CR.acaba(x) && k++ < 100) CR.paso(x, r() < .75, 3 + r() * 7); c[CR.puesto(x) - 1]++; ps += k; } ok(`atletismo ${lv}: siempre se llega, con los cuatro puestos posibles`, c.every(v => v > 0) && ps / N < 25, c); if (lv === "easy") ok("fácil: gana más que nadie", c[0] === Math.max(...c), c); }
{ const x = CR.nueva("t", [1, 1, 1, 1], "med"); const a = CR.paso(x, true, 1); ok("acierto rápido: turbo", a.turbo && x.x[0] > 1, a); const b = CR.paso(x, false, 5); ok("fallo sin energía: tropieza", b.cae && !b.aguanta, b); }

/* ---------- defensa ---------- */
{ const G = {}; for (const p of [.5, .7, .9]) { let g = 0, q = 0; const N = 1500, r = azar(p * 100); for (let s = 0; s < N; s++) { const x = DF.nueva("d" + s, RD.EQ, "med"); let k = 0; while (x.win === null && k++ < 200) r() < p ? DF.dispara(x, x.en.slice().sort((a, b) => b.y - a.y)[0].c) : DF.baja(x); if (x.win) g++; q += k; if (k >= 200) g = -9e9; } G[p] = g / N; } ok("defensa: siempre acaba y depende de acertar", G[.5] > 0 && G[.5] < .55 && G[.7] > .7 && G[.9] > .95, G); }
{ const x = DF.nueva("z", RD.EQ, "med"), vivos = x.en.length, id = x.en[0].id, c = x.en[0].c, r = DF.dispara(x, c); ok("un disparo quita vida al primero del carril elegido", r.dan.includes(id) && r.c === c && vivos >= x.en.length, r); }

/* ---------- El mercado ---------- */
{ let bien = 0, mal2 = 0, neg = 0, txt = new Set(); const N = 400; for (let s = 0; s < N; s++) for (const listo of [1, 0]) { const r = azar(s + 1), x = MK.nuevo("m" + s, RD.EQ); for (let d = 0; d < MK.DIAS; d++) { const h = MK.dia(x, r() < .7); txt.add(h.tx.replace(/tomates|naranjas/g, "")); if (listo) { if (h.fiable) { if (h.dir > 0) { x.ks.forEach(k => MK.vende(x, k)); MK.compra(x, h.p, 1); } else MK.vende(x, h.p); } } else if (r() < .4) MK.compra(x, x.ks[Math.floor(r() * 4)], .5); else if (r() < .3) MK.vende(x, x.ks[Math.floor(r() * 4)]); const c = MK.cierra(x); if (x.din < 0 || !c.hoy) neg++; } listo ? bien += MK.gana(x) : mal2 += MK.gana(x); }
  ok("mercado: quien entiende los titulares gana mucho más que quien no", bien / N > 100 && mal2 / N < 25, { entiende: Math.round(bien / N), no: Math.round(mal2 / N) }); ok("mercado: nunca hay dinero negativo", neg === 0, neg); ok("mercado: titulares variados", txt.size > 60, txt.size); }
ok("mercado: 12 productos, 24 titulares y el porqué de cada uno", Object.keys(MK.P).length === 12 && MK.NOT.length === 24 && MK.NOT.every(z => ["pocos", "quieren", "muchos", "nadie"].includes(z[2])));
{ const x = MK.nuevo("c", RD.EQ), k = x.ks[0], n0 = MK.compra(x, k, .5), t = MK.total(x); ok("comprar no cambia lo que vale todo; vender lo devuelve", n0 > 0 && Math.abs(t - 1000) < 1 && MK.vende(x, k) > 0 && x.din === 1000, [n0, t, x.din]); }
console.log(`${n - mal}/${n} correctas`); process.exit(mal ? 1 : 0);
