/* VD Manager · v0.39-b4.1 · §2.49 F2: «bolsa» de preguntas por partida (QG.picker, js/qgen.js), sin navegador.   node test-bolsa.js [carpeta de la app]
   Ningún ítem vuelve a salir hasta que hayan salido todos los demás · un ítem fallado puede volver tras otros 10 · el mismo ítem con otro tipo
   (misma ficha 🎲 o misma pregunta, q.ck) cuenta como uno · carrera (saltar los resueltos) · reconstruir tras recargar (replay). */
const path = require("path");
const APP = path.resolve(process.argv[2] || path.join(__dirname, "../vdmanager"));
const QG = require(path.join(APP, "js/qgen.js"));
const res = []; const ok = (n, c, x) => { res.push([n, !!c]); console.log((c ? "OK   " : "FAIL ") + n + (c ? "" : "  " + JSON.stringify(x === undefined ? "" : x).slice(0, 300))); };
const mk = (n, rep) => { const qs = []; for (let r = 0; r < (rep || 1); r++) for (let i = 0; i < n; i++) qs.push({ ck: "it" + i, t: r % 2 ? "etes" : "ipick" }); return qs; };
const run = (qs, steps, okOf, P) => { P = P || QG.picker(qs); const out = []; for (let s = 0; s < steps; s++) { const i = P.next(); const k = qs[i].ck; out.push(k); P.result(i, okOf ? okOf(k, s, out) : true); } return { out, P }; };
/* A: todo bien → rondas completas sin repetir */
let bad = 0; for (let tr = 0; tr < 200; tr++) { const { out } = run(mk(12, 3), 48); for (let r = 0; r < 4; r++) if (new Set(out.slice(r * 12, r * 12 + 12)).size !== 12) bad++; }
ok("A1 12 ítems (×3 tipos en la partida): cada ronda de 12 trae los 12 sin repetir (200 partidas)", bad === 0, bad);
let gapBad = 0; for (let tr = 0; tr < 200; tr++) { const { out } = run(mk(12), 60); out.forEach((k, i) => { const j = i ? out.lastIndexOf(k, i - 1) : -1; if (j >= 0 && i - j - 1 < 8) gapBad++; }); }
ok("A2 entre rondas tampoco vuelve un ítem de los últimos ⌈2/3·12⌉ = 8 (b6)", gapBad === 0, gapBad);
const { out: o3 } = run(mk(3), 9);
ok("A3 con 3 ítems: rondas de 3 sin repetir y nunca el mismo seguido", [0, 3, 6].every(r => new Set(o3.slice(r, r + 3)).size === 3) && o3.every((k, i) => !i || k !== o3[i - 1]), o3);
ok("A4 el mismo ítem con otro tipo (misma ck) cuenta como uno: cada tipo sale por turnos", (() => { const qs = mk(4, 2), P = QG.picker(qs), t = []; for (let s = 0; s < 8; s++) { const i = P.next(); t.push(qs[i].ck + qs[i].t); P.result(i, true); } return new Set(t).size === 8; })());
/* B: fallos */
let early = 0, back = 0;
for (let tr = 0; tr < 200; tr++) {
  const qs = mk(30), P = QG.picker(qs), out = [], failAt = {};
  for (let s = 0; s < 30; s++) { const i = P.next(), k = qs[i].ck; out.push(k); const fail = s === 2; if (fail) failAt[k] = s; P.result(i, !fail); }
  const fk = out[2], again = out.indexOf(fk, 3);
  if (again >= 0 && again - 2 - 1 < 8) early++;
  if (again >= 0) back++;
}
ok("B1 un ítem fallado no vuelve antes de otros ⌈30/4⌉ = 8 (200 partidas de 30 ítems; b6)", early === 0, early);
ok("B2 … pero puede volver dentro de la misma ronda, después de esos 10", back > 0, back);
let againAll = 0; for (let tr = 0; tr < 200; tr++) { const qs = mk(30), P = QG.picker(qs), out = []; for (let s = 0; s < 30; s++) { const i = P.next(); out.push(qs[i].ck); P.result(i, s !== 0); } if (out.indexOf(out[0], 1) >= 0) againAll++; }
const rest = (() => { let missing = 0; for (let tr = 0; tr < 200; tr++) { const qs = mk(30), P = QG.picker(qs), out = []; for (let s = 0; s < 31; s++) { const i = P.next(); out.push(qs[i].ck); P.result(i, s !== 0); } if (new Set(out).size !== 30) missing++; } return missing; })();
ok("B3 un acierto no vuelve en la ronda (solo los fallados repiten) y en 31 preguntas salen los 30 ítems", rest === 0 && againAll > 0, { rest, againAll });
const { out: o4 } = run(mk(5), 15, (k, s) => s !== 0);
ok("B4 con pocos ítems (5) el fallado vuelve tras otros 3 como mínimo (b6: ⌈S/4⌉, mín. 3)", o4.slice(1, 4).indexOf(o4[0]) < 0 && o4.slice(4).includes(o4[0]), o4);
/* C: carrera y recarga */
const qs = mk(6), P = QG.picker(qs), solved = new Set(); const seq = [];
for (let s = 0; s < 30 && solved.size < 6; s++) { const i = P.next(solved); if (i == null) break; seq.push(qs[i].ck); const good = s % 3 !== 1; P.result(i, good); if (good) solved.add(i); }
ok("C1 carrera: los resueltos ya no salen y termina cuando están todos", solved.size === 6 && P.next(solved) === null, { seq, solved: solved.size });
const qs2 = mk(10), A = QG.picker(qs2), done = []; for (let s = 0; s < 6; s++) { const i = A.next(); done.push(i); A.result(i, true); }
const B2 = QG.picker(qs2); done.forEach(i => B2.replay(i, true)); const nxt = []; for (let s = 0; s < 4; s++) { const i = B2.next(); nxt.push(i); B2.result(i, true); }
ok("C2 tras recargar (replay) sigue la misma ronda: salen los 4 que faltaban", new Set([...done, ...nxt]).size === 10, { done, nxt });
const n = res.filter(r => r[1]).length; console.log(`\n${n}/${res.length} correctas`); process.exit(n === res.length ? 0 : 1);
