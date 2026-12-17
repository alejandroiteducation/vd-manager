// Pruebas del motor de Hundir la flota (js/flota.js) — node pruebas/test-flota.js
const FL = require("../vdmanager/js/flota.js");
let ok = 0, bad = 0; const chk = (n, c) => { if (c) ok++; else { bad++; console.log("FALLA:", n); } };
// 1. colocación al azar: 5000 flotas por tamaño, siempre legales (con y sin nt)
for (const size of [6, 8, 10]) for (const nt of [false, true]) {
  let allOk = true, ntOk = true;
  for (let i = 0; i < 5000; i++) { const f = FL.randomFleet(size, nt); if (!FL.validate(size, f, false)) allOk = false; if (nt && !FL.validate(size, f, true)) ntOk = false; }
  chk(`flotas al azar ${size} nt=${nt} legales`, allOk); if (nt) chk(`flotas ${size} sin tocarse`, ntOk);
}
// 2. validación: rechaza solape, fuera de tablero, longitudes erróneas, contacto con nt
const f6 = [{ x: 0, y: 0, l: 3, h: 1 }, { x: 0, y: 2, l: 2, h: 1 }, { x: 3, y: 2, l: 2, h: 1 }, { x: 5, y: 5, l: 1, h: 1 }];
chk("válida con contacto permitido", FL.validate(6, f6, false)); chk("contacto en diagonal rechazado con nt", !FL.validate(6, [{ x: 0, y: 0, l: 3, h: 1 }, { x: 0, y: 1, l: 2, h: 1 }, { x: 3, y: 3, l: 2, h: 1 }, { x: 5, y: 5, l: 1, h: 1 }], true));
chk("solape", !FL.validate(6, [{ x: 0, y: 0, l: 3, h: 1 }, { x: 1, y: 0, l: 2, h: 0 }, { x: 3, y: 2, l: 2, h: 1 }, { x: 5, y: 5, l: 1, h: 1 }], false));
chk("fuera", !FL.validate(6, [{ x: 4, y: 0, l: 3, h: 1 }, { x: 0, y: 2, l: 2, h: 1 }, { x: 3, y: 2, l: 2, h: 1 }, { x: 5, y: 5, l: 1, h: 1 }], false));
chk("longitudes erróneas", !FL.validate(6, [{ x: 0, y: 0, l: 2, h: 1 }, { x: 0, y: 2, l: 2, h: 1 }, { x: 3, y: 2, l: 2, h: 1 }, { x: 5, y: 5, l: 1, h: 1 }], false));
chk("basura", !FL.validate(6, null, false) && !FL.validate(6, [1, 2, 3, 4], false) && FL.fixFleet(6, [], false).length === 4);
// 2b. completar una colocación a medias
for (const size of [6, 8, 10]) { let all = true; for (let i = 0; i < 300; i++) { const f = FL.randomFleet(size, true), part = f.slice(0, 2), c = FL.complete(size, part, true);
  if (!FL.validate(size, c, true) || !part.every(p => c.some(q => q.x === p.x && q.y === p.y && q.l === p.l && q.h === p.h))) all = false; } chk("completar respeta los barcos puestos " + size, all); }
chk("parcial: solape rechazado", !FL.validPartial(6, [{ x: 0, y: 0, l: 3, h: 1 }, { x: 0, y: 0, l: 2, h: 0 }], false) && FL.validPartial(6, [{ x: 0, y: 0, l: 3, h: 1 }], true));
// 3. disparos: agua, tocado, hundido, 3 en línea, 2 celdas, repetidas descartadas
let rec = new Map(), r = FL.resolve(6, f6, rec, [FL.idx(0, 0, 6)]);
chk("tocado", r.r[0] === 1 && !r.sk.length); r.c.forEach((c, i) => rec.set(c, r.r[i]));
r = FL.resolve(6, f6, rec, [FL.idx(5, 0, 6)]); chk("agua", r.r[0] === 0);
r = FL.resolve(6, f6, rec, [FL.idx(0, 0, 6)]); chk("repetida descartada", r.c.length === 0);
r = FL.resolve(6, f6, rec, [FL.idx(1, 0, 6), FL.idx(2, 0, 6)]); chk("hundido (2 celdas a la vez)", r.r.join() === "1,2" && r.sk.length === 1 && r.sk[0].length === 3);
r = FL.resolve(6, f6, new Map(), [FL.idx(5, 5, 6)]); chk("barco de 1 hundido de golpe", r.r[0] === 2);
chk("misil 3 en línea", FL.cellsFor(6, "m", FL.idx(0, 0, 6), 1).join() === "0,1,2" && FL.cellsFor(6, "m", FL.idx(0, 0, 6), 0).join() === "0,6,12" && FL.cellsFor(6, "m", FL.idx(4, 0, 6), 1) === null);
chk("doble", FL.cellsFor(6, "d", 3, 9).length === 2 && FL.cellsFor(6, "d", 3, 3) === null);
const rc = FL.radarCount(6, f6, new Map(), FL.idx(1, 1, 6)); chk("radar 3×3 en (1,1) = 5 casillas de barco", rc === 5);
chk("radar no cuenta las ya alcanzadas", FL.radarCount(6, f6, new Map([[0, 1]]), FL.idx(1, 1, 6)) === 4);
chk("radar en esquina", FL.radarCount(6, f6, new Map(), FL.idx(5, 5, 6)) === 1);
chk("contorno de un barco de 1 en la esquina = 3 casillas", FL.outline(6, [FL.idx(5, 5, 6)]).length === 3);
// 4. niveles emparejados y preguntas sin repetir
const mk = (extra = {}) => ({ a: "A", b: "B", at: 0, st: 1000, fl: { size: 6, rep: false, pw: true, nt: false, dl: 0, first: 0, lv: FL.mkLevels(200), pool: { d1: [0, 1, 2], d2: [3, 4, 5], d3: [6, 7, 8], d4: [9, 10, 11], d5: [12, 13, 14] }, ...extra } });
let m = mk(); for (let k = 0; k < 50; k++) chk("nivel emparejado k=" + k, FL.levelAt(m, k) === m.fl.lv[k] && FL.levelAt(m, k) >= 1 && FL.levelAt(m, k) <= 5);
// 5. replay: turnos alternados, repetir turno, victoria, racha y potenciadores
const fleetB = f6, fleetA = FL.randomFleet(6, false);
function play(m, fleets, policy, maxT = 400) {   // simula con el árbitro: policy(who, rec) → celda; siempre acierta la pregunta
  const fr = [], rec = [new Map(), new Map()]; let t = 1000;
  for (let n = 0; n < maxT; n++) { const s = FL.replay(m, fr, t + 1e9); if (s.win !== null) return { fr, s }; const w = s.nx.who, o = 1 - w;
    const c = policy(w, rec[w], s); const rs = FL.resolve(m.fl.size, fleets[o], rec[w], [c]); rs.c.forEach((x, i) => rec[w].set(x, rs.r[i])); (rs.sk || []).forEach(cs => cs.forEach(x => rec[w].set(x, 2)));
    fr.push({ by: w, k: s.nx.k, ok: 1, c: rs.c, r: rs.r, sk: rs.sk, at: t += 3000 }); }
  return { fr, s: FL.replay(m, fr, 1e12) };
}
const rnd = (w, rc) => { const f = []; for (let c = 0; c < 36; c++) if (!rc.has(c)) f.push(c); return f[Math.floor(Math.random() * f.length)]; };
let res = play(m, [fleetA, fleetB], rnd); chk("la partida acaba con ganador", res.s.win !== null && res.s.phase === "end");
chk("estadísticas coherentes", res.s.st[0].turns + res.s.st[1].turns === res.fr.length && res.s.st[res.s.win].sunk === 4);
// turno clásico: alterna; con repetir turno: sigue tras tocar
m = mk({ first: 0 }); let s0 = FL.replay(m, [], 1e12); chk("primer turno = first", s0.nx.who === 0 && s0.nx.k === 0 && s0.nx.time === FL.TIME[s0.nx.level - 1]);
let fr1 = [{ by: 0, k: 0, ok: 1, c: [0], r: [1], sk: [], at: 2000 }]; chk("sin repetir: pasa el turno tras tocar", FL.replay(m, fr1, 1e12).nx.who === 1);
m = mk({ rep: true }); chk("con repetir: sigue tras tocar", FL.replay(m, fr1, 1e12).nx.who === 0);
chk("con repetir: agua pasa el turno", FL.replay(m, [{ by: 0, k: 0, ok: 1, c: [30], r: [0], sk: [], at: 2000 }], 1e12).nx.who === 1);
chk("fallo de pregunta pasa el turno y vacía la racha", FL.replay(m, [{ by: 0, k: 0, ok: 0, at: 2000 }], 1e12).nx.who === 1);
chk("pregunta k del jugador 1 es su k=0", FL.replay(mk(), [{ by: 0, k: 0, ok: 0, at: 2000 }], 1e12).nx.k === 0);
chk("avail = at + pausa (tras un fallo, la larga: v0.39-b3)", FL.replay(mk(), [{ by: 0, k: 0, ok: 0, at: 2000 }], 1e12).avail === 2000 + FL.PAUSE_BAD);
// racha → potenciador cada 3 impactos seguidos; el agua o el fallo vacían
m = mk({ rep: true }); let fr = []; for (let i = 0; i < 3; i++) fr.push({ by: 0, k: i, ok: 1, c: [i], r: [1], sk: [], at: 2000 + i * 3000 });
let sx = FL.replay(m, fr, 1e12); chk("3 impactos seguidos = 1 potenciador", sx.pu[0].earned === 1 && sx.st[0].maxStreak === 3);
fr.push({ by: 0, k: 3, ok: 1, c: [20], r: [0], sk: [], at: 20000 }); sx = FL.replay(m, fr, 1e12); chk("agua vacía la racha", sx.st[0].streak === 0 && sx.pu[0].earned === 1);
fr = [0, 1, 2].map(i => ({ by: 0, k: i, ok: 1, c: [i], r: [1], sk: [], at: 2000 + i * 3000 })); fr.push({ by: 0, k: 3, ok: 0, at: 15000 }); sx = FL.replay(m, fr, 1e12); chk("fallo de pregunta vacía la racha", sx.st[0].streak === 0);
sx = FL.replay(m, [...[0, 1, 2].map(i => ({ by: 0, k: i, ok: 1, c: [i], r: [1], sk: [], at: 2000 + i * 3000 })), { by: 0, k: 3, ok: 1, pw: "r", c: [10], rad: 2, at: 20000 }], 1e12); chk("radar gasta potenciador, no dispara ni rompe racha", sx.pu[0].used === 1 && sx.st[0].sh === 3 && sx.st[0].streak === 3);
sx = FL.replay(mk({ rep: true }), [0, 1, 2, 3, 4, 5].map(i => ({ by: 0, k: i, ok: 1, c: [i], r: [1], sk: [], at: 2000 + i * 3000 })), 1e12); chk("solo un potenciador guardado a la vez", sx.pu[0].earned - sx.pu[0].used === 1);
m = mk({ pw: false }); sx = FL.replay(m, [0, 1, 2].map(i => ({ by: 0, k: i, ok: 1, c: [i], r: [1], sk: [], at: 2000 + i * 3000 })), 1e12); chk("sin potenciadores no se ganan", sx.pu[0].earned === 0);
// límite de tiempo: gana quien lleva más casillas alcanzadas; empate → siguiente impacto
m = mk({ dl: 5000 });
sx = FL.replay(m, [{ by: 0, k: 0, ok: 1, c: [0], r: [1], sk: [], at: 3000 }, { by: 1, k: 0, ok: 1, c: [30], r: [0], sk: [], at: 6000 }], 1e12); chk("tras el límite gana el que más ha tocado", sx.win === 0 && sx.lim === 1);
sx = FL.replay(m, [{ by: 0, k: 0, ok: 1, c: [0], r: [1], sk: [], at: 3000 }, { by: 1, k: 0, ok: 1, c: [1], r: [1], sk: [], at: 6000 }], 1e12); chk("empate → muerte súbita (no gana nadie aún)", sx.win === null && sx.sdn === true);
sx = FL.replay(m, [{ by: 0, k: 0, ok: 1, c: [0], r: [1], sk: [], at: 3000 }, { by: 1, k: 0, ok: 1, c: [1], r: [1], sk: [], at: 6000 }, { by: 0, k: 1, ok: 1, c: [31], r: [0], sk: [], at: 9000 }, { by: 1, k: 1, ok: 1, c: [2], r: [1], sk: [], at: 12000 }], 1e12); chk("muerte súbita: el siguiente impacto decide", sx.win === 1 && sx.lim === 2);
chk("muerte súbita larga: decide quien acertó más preguntas", FL.lateWinner({ st: [{ qok: 3 }, { qok: 5 }] }, { fl: { first: 1 } }) === 1 && FL.lateWinner({ st: [{ qok: 2 }, { qok: 2 }] }, { fl: { first: 1 } }) === 0);
// fase de colocación
chk("sin st = fase de colocación", FL.replay({ ...mk(), st: 0 }, [], 5).phase === "place");
// 6. IA: la difícil hunde antes que la fácil (1000 partidas simuladas, solo disparos)
function shots(lv, size) { let tot = 0; const N = 1000; for (let g = 0; g < N; g++) { const fl = FL.randomFleet(size, false), rc = new Map(), sunk = []; let n = 0;
  while (sunk.length < FL.lensOf(size).length && n < size * size) { const c = FL.botShot(size, lv, rc, sunk); const r = FL.resolve(size, fl, rc, [c]); rc.set(c, r.r[0]); r.sk.forEach(cs => { sunk.push(cs); cs.forEach(x => rc.set(x, 2)); }); n++; } tot += n; } return tot / N; }
const se = shots("easy", 8), sm = shots("med", 8), sh = shots("hard", 8); console.log(`  media de disparos (8×8): fácil ${se.toFixed(1)} · media ${sm.toFixed(1)} · difícil ${sh.toFixed(1)}`);
chk("difícil < media < fácil", sh < sm && sm < se);
chk("la IA nunca repite casilla ni se sale", (() => { const rc = new Map(); for (let i = 0; i < 36; i++) { const c = FL.botShot(6, "hard", rc, []); if (c < 0 || c > 35 || rc.has(c)) return false; rc.set(c, 0); } return FL.botShot(6, "hard", rc, []) === -1; })());
chk("máquina: acierto según nivel", (() => { const b = FL.mkBot("hard"); let a = 0; for (let k = 0; k < 600; k++) if (FL.botOk(b, k, 5)) a++; return a / 600 > .6 && a / 600 < .8; })());
// 14D · bloque 2: troleadas del profe en el partido (m.tr): marejada (+1 nivel en su siguiente pregunta), avería (pierde el potenciador), niebla (visual)
{
  const pool = { d1: [10], d2: [20], d3: [30], d4: [40], d5: [50] };
  const mk = tr => ({ a: "A", b: "B", at: 1, st: 1, fl: { size: 6, rep: false, pw: true, nt: false, first: 0, lv: [2, 2, 2, 2, 2, 2], pool }, ...(tr ? { tr } : {}) });
  const r0 = FL.replay(mk(), [], 1e12);
  chk("b2: sin troleadas, nivel del turno = el sorteado", r0.nx.level === 2 && r0.nx.qi === 20);
  const r1 = FL.replay(mk({ t1: { to: 0, k: "marejada", n: 0, at: 1 } }), [], 1e12);
  chk("b2: 🌊 marejada = un nivel más en su siguiente pregunta", r1.nx.level === 3 && r1.nx.qi === 30 && r1.nx.fx[0] === "marejada");
  const fr = [{ by: 0, k: 0, ok: 0, at: 2 }];
  const r2 = FL.replay(mk({ t1: { to: 0, k: "marejada", n: 0, at: 1 } }), fr, 1e12);
  chk("b2: la marejada se gasta en una pregunta (la siguiente del mismo jugador vuelve a su nivel)", r2.st[0].byL[2].n === 1 && r2.nx.who === 1 && r2.nx.level === 2);
  const r3 = FL.replay(mk({ t1: { to: 1, k: "marejada", n: 2, at: 1 } }), fr, 1e12);
  chk("b2: desde la entrada n (no la pregunta que ya tiene en pantalla)", r3.nx.who === 1 && r3.nx.level === 2);
  // avería: gana un potenciador con 3 impactos seguidos y lo pierde
  const hits = [0, 1, 2].flatMap(i => [{ by: 0, k: i, ok: 1, c: [i], r: [1], at: 10 + i * 2 }, { by: 1, k: i, ok: 0, at: 11 + i * 2 }]);
  const ok3 = FL.replay(mk(), hits, 1e12);
  chk("b2: 3 impactos seguidos = potenciador ganado", ok3.pu[0].earned === 1 && ok3.pu[0].used === 0);
  const av = FL.replay(mk({ t1: { to: 0, k: "averia", n: 6, at: 1 } }), hits, 1e12);
  chk("b2: 🔧 avería = pierde el potenciador ganado y sin usar", av.pu[0].earned === 1 && av.pu[0].used === 1);
  const av0 = FL.replay(mk({ t1: { to: 1, k: "averia", n: 0, at: 1 } }), hits, 1e12);
  chk("b2: avería sin potenciador no hace nada", av0.pu[1].used === 0 && av0.pu[0].used === 0);
  const fog = FL.replay(mk({ t1: { to: 1, k: "niebla", n: 0, at: 5 } }), [], 1e12);
  chk("b2: 🌫 niebla no cambia el partido (solo se ve en su móvil)", fog.nx.level === 2 && fog.fog.length === 1 && fog.fog[0].to === 1 && fog.fog[0].at === 5);
  const a = FL.replay(mk({ t1: { to: 0, k: "marejada", n: 0, at: 1 } }), fr, 1e12), b = FL.replay(JSON.parse(JSON.stringify(mk({ t1: { to: 0, k: "marejada", n: 0, at: 1 } }))), JSON.parse(JSON.stringify(fr)), 1e12);
  chk("b2: mismo resultado en todos los navegadores", JSON.stringify(a.st) === JSON.stringify(b.st) && JSON.stringify(a.nx) === JSON.stringify(b.nx));
}
console.log(`Motor de la flota: ${ok} correctas, ${bad} fallos`); process.exit(bad ? 1 : 0);
