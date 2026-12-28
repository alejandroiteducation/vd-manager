/* Pruebas del motor del Tenis (js/tenis.js). Uso: node pruebas/test-tenis.js */
const TN = require("../vdmanager/js/tenis.js");
let ok = 0, bad = 0;
const T = (c, m) => { if (c) ok++; else { bad++; console.log("✘", m); } };

/* ---- 1. tanteo a mano ---- */
function play(s, seq) {            // seq: lista de "gana punto el jugador X": 0/1; cada punto = saque ok, resto fallado (ace) o doble falta…
  for (const w of seq) {
    const srv = s.srv;
    if (w === srv) { const nx = TN.next(s); TN.apply(s, nx, true, 1000); TN.apply(s, TN.next(s), false, 1000); }   // ace
    else { TN.apply(s, TN.next(s), false, 1000); TN.apply(s, TN.next(s), false, 1000); }                              // doble falta
  }
}
{
  const s = TN.init("g1", 0); play(s, [0, 0, 0, 0]);
  T(s.win === 0 && s.g[0] === 1, "g1: 4 puntos seguidos ganan el juego");
  T(s.st[0].ace === 4 && s.st[1].df === 0, "ace contado al que saca");
}
{
  const s = TN.init("g1", 0); play(s, [1, 1, 1, 1]);          // saca el 0 y falla dos veces cada punto → dobles faltas
  T(s.win === 1 && s.st[0].df === 4, "4 dobles faltas = juego del restador (df=" + s.st[0].df + ")");
}
{ // iguales y punto de oro
  const s = TN.init("g1", 0);
  const pt = w => play(s, [w]);
  pt(0); pt(0); pt(0); pt(1); pt(1); pt(1);              // 40-40 (deuce 1)
  T(s.p[0] === 3 && s.p[1] === 3 && s.deuces === 1 && !s.golden, "40-40 primer iguales");
  pt(0); T(TN.ptsStr(s, 0) === "AD", "ventaja");
  pt(1); T(s.deuces === 2 && !s.golden, "segundo iguales");
  pt(1); pt(0); T(s.deuces === 3 && s.golden, "tercer iguales = punto de oro (deuces=" + s.deuces + ")");
  pt(1); T(s.win === 1, "el punto de oro decide el juego");
}
{ // break points
  const s = TN.init("g1", 0); const pt = w => play(s, [w]);
  pt(1); pt(1); pt(1);   // 0-40 resto
  const bpc0 = s.st[1].bpc; pt(1);
  T(s.st[1].bpc === 1 && s.st[1].bpw === 1, "break points contados (bpc=" + s.st[1].bpc + ", bpw=" + s.st[1].bpw + ")");
}
/* ---- 2. formatos: un set con tie-break ---- */
{
  const s = TN.init("s1", 0), seen = [];
  const g = w => { play(s, [w, w, w, w]); };
  // 6-6 alternando juegos
  for (let k = 0; k < 5; k++) { g(0); g(1); }   // 5-5
  g(0); g(1);                                      // 6-6
  T(s.tb && s.g[0] === 6 && s.g[1] === 6 && s.win === null, "6-6 entra en tie-break");
  // servidor del tie-break: gameNo = 12 → base 0; puntos: 0 saca, luego 1,1, 0,0, 1,1…
  const srvs = []; for (let n = 0; n < 6; n++) { srvs.push(s.srv); play(s, [s.srv === 0 ? 1 : 0]); }   // pierde quien saca → empatamos…
  T(JSON.stringify(srvs) === JSON.stringify([0, 1, 1, 0, 0, 1]), "rotación de saque en el tie-break: " + srvs);
}
{
  const s = TN.init("s1", 0); const g = w => play(s, [w, w, w, w]);
  for (let k = 0; k < 6; k++) { g(0); if (k < 5) g(1); }  // 6-5 para el 0
  T(s.win === null && s.g[0] === 6 && s.g[1] === 5, "6-5 sigue");
  g(0); T(s.win === 0 && s.sets[0] === 1, "7-5 gana el set");
}
{ // mejor de 3: el tie-break es por puntos con diferencia de 2
  const s = TN.init("b3", 1);
  const g = w => play(s, [w, w, w, w]);
  for (let k = 0; k < 6; k++) g(0);
  T(s.sets[0] === 1 && s.g[0] === 0, "6-0 gana el set");
  for (let k = 0; k < 6; k++) g(0);
  T(s.win === 0 && s.sets[0] === 2, "b3 termina al ganar 2 sets");
}
{ // g3: el primero en llegar a 3 juegos
  const s = TN.init("g3", 0); const g = w => play(s, [w, w, w, w]);
  g(0); g(1); g(0); g(1); T(s.win === null, "2-2 sigue"); g(1); T(s.win === 1 && s.g[1] === 3, "g3: 3-2 gana");
}

/* ---- 3. dificultad y cansancio ---- */
{
  const s = TN.init("g1", 0);
  let nx = TN.next(s); T(nx.level === 1 && nx.who === 0 && nx.time === 7, "saque en D1, 7 s");
  TN.apply(s, nx, true, 100); nx = TN.next(s); T(nx.level === 2 && nx.who === 1 && nx.time === 10, "resto en D2, 10 s");
  TN.apply(s, nx, true, 100); nx = TN.next(s); T(nx.level === 3, "golpe 3 en D3");
  TN.apply(s, nx, true, 100); nx = TN.next(s); T(nx.level === 4 && nx.time === 16, "golpe 4 en D4");
  TN.apply(s, nx, true, 100); nx = TN.next(s); T(nx.level === 5 && nx.time === 20, "golpe 5 en D5");
  TN.apply(s, nx, true, 100); nx = TN.next(s); T(nx.level === 5 && !nx.x && nx.j === 6, "golpe 6 sigue en D5");
  TN.apply(s, nx, true, 100); nx = TN.next(s); T(nx.x && nx.j === 7 && nx.key === "dx", "golpe 7+: preguntas de otros sets");
  for (let k = 0; k < 6; k++) { TN.apply(s, nx, true, 100); nx = TN.next(s); }
  T(nx.x && s.win === null && s.rl === 12, "el peloteo sigue sin límite mientras no se falle (golpes " + s.rl + ")");
  TN.apply(s, nx, false, 100); T(s.st[0].long >= 12 && s.st[nx.who].une === 1, "punto más largo y error no forzado");
}
{ // la falta de saque no cuenta como golpe del peloteo
  const s = TN.init("g1", 0); let nx = TN.next(s); TN.apply(s, nx, false, 10); nx = TN.next(s);
  T(nx.serve === 2 && nx.who === 0 && nx.level === 1, "tras una falta, segundo saque en D1");
  TN.apply(s, nx, true, 10); nx = TN.next(s); T(nx.who === 1 && s.rl === 1, "segundo saque bueno: resta el rival (golpes del punto: " + s.rl + ")");
}
{ // cansancio: sube la base y se recupera cada 2 juegos pero nunca a 0
  const s = TN.init("s1", 0); let maxBase = 1, minFat = 9, recovered = false, prev = 0;
  for (let k = 0; k < 400 && s.win === null; k++) {
    const nx = TN.next(s); maxBase = Math.max(maxBase, nx.level - (nx.j - 1) > 0 ? nx.level - (nx.j - 1) : 1);
    const gn = s.gameNo; TN.apply(s, nx, k % 4 !== 3, 100);
    if (s.gameNo > gn && s.gameNo % 2 === 0) { recovered = true; minFat = Math.min(minFat, s.fat[0], s.fat[1]); }
  }
  T(recovered && minFat >= 0 && s.fat.every(f => f <= 3.5), "cansancio acotado (fat=" + s.fat.map(x => x.toFixed(2)) + ")");
  const t2 = TN.init("g1", 0); t2.fat = [1.3, 0]; T(TN.next(t2).level === 2, "con cansancio ≥ 1 la base del saque sube a D2");
  t2.fat = [9, 0]; T(TN.next(t2).level === 3, "la base nunca pasa de D3");
}

/* ---- 4. reserva de preguntas ---- */
{
  const types = ["leer", "tf", "ipick", "match", "etes", "dict", "qpick", "qwrite"];
  const qs = []; for (let i = 0; i < 80; i++) qs.push({ t: types[i % types.length] }); for (let i = 0; i < 10; i++) qs.push({ t: "qwrite", xo: 1 });
  const pool = TN.buildPool(qs);
  T([1, 2, 3, 4, 5].every(l => pool["d" + l].length === TN.POOL_N && pool["d" + l].every(i => TN.levelOf(qs[i]) === l && !qs[i].xo)), "cada nivel solo tiene preguntas de su D");
  T(pool.dx.length === TN.POOL_N && pool.dx.every(i => qs[i].xo), "la reserva «x» solo tiene preguntas de otros sets");
  const only = TN.buildPool([{ t: "ipick" }, { t: "ipick" }, { t: "etes" }]);
  T([1, 2, 3, 4, 5].every(l => only["d" + l].length), "sin preguntas en un nivel, usa el más cercano");
  T(TN.levelsIn([{ t: "ipick" }, { t: "etes" }]).join() === "2,4", "levelsIn");
  const s = TN.init("g1", 0), nx = TN.next(s), a = TN.qIndex(pool, s, nx); TN.apply(s, nx, true, 1);
  const nx2 = TN.next(s), b = TN.qIndex(pool, s, nx2); T(a >= 0 && b >= 0 && TN.levelOf(qs[a]) === 1 && TN.levelOf(qs[b]) === 2, "qIndex por nivel");
}

/* ---- 5. replay: determinista y con máquina ---- */
{
  const m = { a: "u1", b: "u2", at: 1000, tn: { f: "g1", first: 0 } };
  const md = { u1: { 0: { ok: true, ms: 900, at: 3000 } }, u2: { 1: { ok: false, ms: 900, at: 5000 } } };
  const r = TN.replay(m, md, 9e9);
  T(r.i === 2 && r.s.st[0].ace === 1 && r.s.p[0] === 1 && r.nx.who === 0 && r.avail === 5000 + TN.PAUSE_BAD + TN.CINE.ace, "replay: ace y siguiente golpe (i=" + r.i + ")");
  const r2 = TN.replay(m, { u1: {} }, 9e9); T(r2.i === 0 && r2.nx.who === 0, "replay: sin respuestas, espera al que saca");
  const mb = { a: "u1", b: "bot", at: 1000, tn: { f: "g1", first: 1 }, bot: TN.mkBot("hard") };   // saca la máquina
  const r3 = TN.replay(mb, {}, 1000 + 500); T(r3.i === 0 && r3.wait && r3.wait.who === 1, "la máquina aún no ha contestado: wait");
  const r4 = TN.replay(mb, {}, 1000 + 3200); T(r4.i >= 1, "tras 3,2 s la máquina ya ha contestado");
  const again = TN.replay(mb, {}, 1000 + 3200); T(JSON.stringify(r4.s) === JSON.stringify(again.s), "replay determinista");
}

/* ---- 6. simulación de miles de partidos ---- */
function sim(fmt, pa, pb, N, bot) {
  let shots = 0, pts = 0, games = 0, wins = [0, 0], fat = 0, tbs = 0, maxLen = 0, longest = 0, dfs = 0, aces = 0, errors = 0;
  for (let n = 0; n < N; n++) {
    const s = TN.init(fmt, n % 2); let guard = 0;
    while (s.win === null && guard++ < 20000) {
      const nx = TN.next(s), p = nx.who === 0 ? pa : pb, ok = Math.random() < p[nx.level - 1];
      TN.apply(s, nx, ok, 1000);
      if (s.tb) tbs += 0;
    }
    if (guard >= 20000) { errors++; continue; }
    wins[s.win]++; shots += s.n; pts += s.st[0].pts + s.st[1].pts; games += s.gameNo; maxLen = Math.max(maxLen, s.n); longest = Math.max(longest, s.st[0].long);
    dfs += s.st[0].df + s.st[1].df; aces += s.st[0].ace + s.st[1].ace;
    fat = Math.max(fat, s.fat[0], s.fat[1]);
    // invariantes
    const a = s.st[0], b = s.st[1];
    if (a.sh !== a.hit + a.fail || b.sh !== b.hit + b.fail) errors++;
    if (a.sh + b.sh !== s.n) errors++;
    if (a.pts + b.pts < 1) errors++;
    if (FMT_ok(s) === false) errors++;
  }
  return { shots: shots / N, pts: pts / N, games: games / N, wins, fat, maxLen, longest, dfs: dfs / N, aces: aces / N, errors };
}
function FMT_ok(s) {
  if (TN.FMT[s.f].k === "g") return s.g[s.win] === TN.FMT[s.f].to && s.g[1 - s.win] < TN.FMT[s.f].to;
  return s.sets[s.win] === TN.FMT[s.f].to && s.sets[1 - s.win] < TN.FMT[s.f].to;
}
const MED = TN.BOTP.med, EASY = TN.BOTP.easy, HARD = TN.BOTP.hard;
for (const f of TN.FMT_ORDER) {
  const r = sim(f, MED, MED, f === "b5" ? 400 : 1500);
  T(r.errors === 0, `simulación ${f}: invariantes (errores ${r.errors})`);
  console.log(`  ${f}: medio–medio · ${r.shots.toFixed(0)} golpes/partido · ${r.pts.toFixed(1)} puntos · ${r.games.toFixed(1)} juegos · golpes por punto ${(r.shots / r.pts).toFixed(2)} · aces ${r.aces.toFixed(1)} · dobles faltas ${r.dfs.toFixed(1)} · máx. ${r.maxLen} · peloteo más largo ${r.longest} · cansancio máx. ${r.fat.toFixed(2)}`);
}
{
  const r = sim("g1", HARD, EASY, 4000); T(r.wins[0] > r.wins[1] * 4, `difícil gana a fácil de sobra (${r.wins})`);
  const q = sim("g1", MED, MED, 4000); const d = Math.abs(q.wins[0] - q.wins[1]) / 4000; T(d < 0.06, "medio–medio equilibrado salvo ventaja de saque (" + q.wins + ")");
}

/* ---- 8B: límite de tiempo y relevo de la máquina ---- */
{
  const pool = TN.buildPool(Array.from({ length: 30 }, (_, i) => ({ t: ["tf", "ipick", "match", "iwrite", "dict"][i % 5] })));
  const mk = (dl, f) => ({ a: "A", b: "B", at: 1000, tn: { f: f || "g3", first: 0, pool, dl } });
  // los dos aciertan siempre salvo lo que se indique: respuesta de A en cada golpe
  const run = (m, who, nShots, step) => { const md = { A: {}, B: {} }; for (let i = 0; i < nShots; i++) { const r = TN.replay(m, md, 1e12); if (r.s.win !== null || !r.nx) break; const u = r.nx.who === 0 ? "A" : "B"; md[u][i] = who(u, r) ? { ok: true, ms: 1, at: 1000 + (i + 1) * step } : { ok: false, ms: 1, at: 1000 + (i + 1) * step }; } return TN.replay(m, md, 1e12); };
  // sin límite: A gana todos los puntos (B siempre falla al restar → ace de A, o A falla…); aquí A acierta siempre y B falla siempre
  const r0 = run(mk(0), u => u === "A", 400, 1000);
  T(r0.s.win === 0 && !r0.s.lim, "sin límite: gana por marcador");
  // límite ya vencido desde el principio: tras el primer punto decide quien va ganando (A acierta siempre, B falla siempre → A gana el 1.er punto)
  const r1 = run(mk(1001), u => u === "A", 400, 1000);
  T(r1.s.win === 0 && r1.s.lim === 1 && r1.s.np === 1, "límite vencido: tras el punto en curso gana el que va por delante (np=" + r1.s.np + ", lim=" + r1.s.lim + ")");
  // empate exacto (nadie puntúa aún): al vencer, el siguiente punto decide… con A y B fallando siempre (dobles faltas alternas) el punto va al restador
  const r2 = run(mk(1001), () => false, 400, 1000);
  T(r2.s.win !== null && (r2.s.lim === 1 || r2.s.lim === 2), "todos fallan con límite vencido: acaba (lim=" + r2.s.lim + ")");
  // límite que vence a mitad: no corta antes
  const r3 = run(mk(1000 + 3 * 1000 + 1, "g3"), u => u === "A", 400, 1000);
  T(r3.s.win === 0, "límite a mitad: gana A");
  // relevo de la máquina: B deja de contestar desde el golpe 4 y la máquina sigue por él
  const bot = TN.mkBot("hard");
  const m = { a: "A", b: "B", at: 1000, tn: { f: "g1", first: 0, pool }, tk: { B: { from: 4, lv: bot.lv, u: bot.u, v: bot.v } } };
  const md = { A: {}, B: {} }; let guard = 0;
  while (guard++ < 400) { const r = TN.replay(m, md, 1e12); if (r.s.win !== null || !r.nx) break; const u = r.nx.who === 0 ? "A" : "B"; if (u === "B" && r.i >= 4) { T(false, "la máquina debería contestar por B desde el golpe 4"); break; } md[u][r.i] = { ok: true, ms: 1, at: 1000 + (r.i + 1) * 1000 }; }
  const rt = TN.replay(m, md, 1e12);
  T(rt.s.win !== null && rt.hist.some(h => h.nx.who === 1 && h.r.bot) , "relevo: partido acaba y hay golpes de B contestados por la máquina");
  T(rt.hist.filter(h => h.nx.who === 1 && !h.r.bot).every(h => rt.hist.indexOf(h) < 4), "relevo: antes del golpe 4 contesta B de verdad");
}

/* ---- 14D · bloque 2: preguntas del motor común en la reserva por nivel, troleadas del profe en el registro, reloj efectivo ---- */
{
  const qs = [{ t: "vq", dl: 1 }, { t: "vq", dl: 3 }, { t: "vq", dl: 5 }, { t: "etes" }, { t: "tf" }];       // vq con su nivel (motor) y 🎲 con el de su forma
  const P = TN.buildPool(qs);
  T(P.d1.every(i => [0, 4].includes(i)) && P.d3.every(i => i === 1) && P.d5.every(i => i === 2) && P.d4.every(i => i === 3), "b2: las preguntas del motor entran en la reserva de su nivel (dl) junto a las 🎲");
  const base = { a: "A", b: "B", at: 0, tn: { f: "g3", first: 0, pool: P } };
  const md = { A: {}, B: {} };
  const r0 = TN.replay(base, md, 1e12);
  T(r0.i === 0 && r0.nx.who === 0 && !r0.nx.vt && !r0.nx.fx, "b2: sin troleadas, el golpe es el de siempre");
  const m1 = Object.assign({}, base, { tr: { x1: { to: 0, k: "viento", i: 0, at: 1 } } });
  const r1 = TN.replay(m1, md, 1e12);
  T(r1.nx.vt === -3 && r1.nx.fx.includes("viento"), "b2: 🌬 viento = −3 s en el siguiente golpe del jugador");
  const m2 = Object.assign({}, base, { tr: { x1: { to: 0, k: "efecto", i: 0, at: 1 } } });
  const r2 = TN.replay(m2, md, 1e12);
  T(r2.nx.level === r0.nx.level + 1 && r2.nx.key === "d" + (r0.nx.level + 1) && r2.nx.time === TN.TIME[r0.nx.level], "b2: 🌀 efecto = un nivel más (y su tiempo)");
  const m3 = Object.assign({}, base, { tr: { x1: { to: 1, k: "viento", i: 0, at: 1 } } });
  T(!TN.replay(m3, md, 1e12).nx.vt, "b2: la troleada a B no toca el golpe de A");
  /* se gasta en un golpe y todos los navegadores calculan lo mismo */
  const md2 = { A: { 0: { ok: true, ms: 900, at: 1000 } }, B: {} };
  const ra = TN.replay(m1, md2, 1e12), rb = TN.replay(JSON.parse(JSON.stringify(m1)), JSON.parse(JSON.stringify(md2)), 1e12);
  T(ra.hist[0].nx.vt === -3 && !ra.nx.vt && JSON.stringify(ra.s) === JSON.stringify(rb.s), "b2: la troleada se gasta en un golpe; mismo resultado en todos los navegadores");
  const m4 = Object.assign({}, base, { tr: { x1: { to: 0, k: "viento", i: 2, at: 1 } } });
  T(!TN.replay(m4, md2, 1e12).hist[0].nx.vt, "b2: desde el golpe i (no el que ya está en pantalla)");
  /* reloj efectivo: con la hora parada (en pausa) la máquina no contesta */
  const mb = { a: "A", b: "bot", at: 0, tn: { f: "g1", first: 1, pool: P }, bot: TN.mkBot("med") };
  const frozen = TN.replay(mb, { A: {} }, 500), later = TN.replay(mb, { A: {} }, 50000);
  T(frozen.i === 0 && frozen.wait && later.i >= 1, "b2: con el reloj efectivo parado (pausa) la máquina espera; al seguir, contesta");
}

/* ---- v0.39-b3: Tenis variado (la misma pregunta no sale dos veces en el mismo punto ni en los últimos golpes) ---- */
{
  const run = (nq, lv) => {                                    // un set de nq preguntas, todas del mismo nivel (p. ej. todo Elección múltiple) → todos los niveles sacan de la misma lista
    const qs = Array.from({ length: nq }, () => ({ t: "vq", dl: lv })), pool = TN.buildPool(qs), s = TN.init("s1", 0);
    let rep = 0, recent = 0, pts = 0, cur = [], last = [], seenAll = new Set();
    for (let h = 0; h < 3000 && s.win === null; h++) {
      const nx = TN.next(s), qi = TN.qIndex(pool, s, nx), np = s.np; seenAll.add(qi);
      if (cur.includes(qi)) rep++; if (last.slice(-Math.min(12, nq - 1)).includes(qi)) recent++;
      cur.push(qi); last.push(qi);
      TN.apply(s, nx, (h % 9) !== 8, 1000);                     // peloteos largos: falla uno de cada 9 golpes
      if (s.np !== np) { cur = []; pts++; }
    }
    return { rep, recent, pts, all: seenAll.size };
  };
  const a = run(10, 2), b = run(30, 3), c = run(3, 2);
  T(a.rep === 0 && a.recent === 0 && a.all === 10, "b3: 10 preguntas del mismo nivel: ninguna se repite en el mismo punto ni en los últimos 9 golpes " + JSON.stringify(a));
  T(b.rep === 0 && b.recent === 0 && b.all >= 25, "b3: 30 preguntas: ninguna se repite en los últimos 12 golpes y salen casi todas " + JSON.stringify(b));
  T(c.pts > 5, "b3: con solo 3 preguntas el partido sigue (se repiten cuando no queda otra) " + JSON.stringify(c));
  // determinista: la repetición (replay) da las mismas preguntas que el juego en directo
  const qs = Array.from({ length: 8 }, () => ({ t: "vq", dl: 2 })), pool = TN.buildPool(qs), m = { a: "u1", b: "bot", at: 0, tn: { f: "s1", first: 0, pool }, bot: TN.mkBot("med") };
  const md = { u1: {} }; let r = TN.replay(m, md, 0), seq = [];
  for (let k = 0; k < 300 && r.s.win === null; k++) { if (r.nx.who === 0 && !md.u1[r.i]) { md.u1[r.i] = { ok: true, ms: 900, at: r.avail + 900 }; seq.push(r.qi); } r = TN.replay(m, md, r.avail + 5000); }
  const again = TN.replay(m, md, Infinity).hist.filter(h => h.nx.who === 0).map(h => h.qi);
  T(seq.length > 10 && JSON.stringify(again.slice(0, seq.length)) === JSON.stringify(seq), "b3: la repetición del partido da las mismas preguntas (todos los navegadores igual)");
  // relevo de la máquina con tramos: from/to y prev
  T(TN.tkOn({ from: 4, to: 7 }, 5) && !TN.tkOn({ from: 4, to: 7 }, 7) && TN.tkOn({ from: 9, prev: [[4, 7]] }, 5) && TN.tkOn({ from: 9, prev: [[4, 7]] }, 12) && !TN.tkOn({ from: 9, prev: [[4, 7]] }, 8), "b3: relevo de la máquina por tramos (from–to, prev)");
}

/* ---- v0.45-b2 (fallo 56): no vuelve la misma PALABRA, aunque cambie de forma o de nivel, ni al empezar otro partido ---- */
{
  const run = (S, formas, nivel) => {      // S palabras × formas; nivel(palabra, forma) = 1–5
    const qs = []; for (let w = 0; w < S; w++) for (let f = 0; f < formas; f++) qs.push({ t: "vq", dl: nivel(w, f), ik: "i:" + w }); const pool = TN.buildPool(qs), W = []; let rq = [];
    for (let p = 0; p < 6; p++) { const s = TN.init("g3", p % 2); s.rq = rq; for (let h = 0; h < 400 && s.win === null; h++) { const nx = TN.next(s), qi = TN.qIndex(pool, s, nx); W.push(qs[qi].ik); TN.apply(s, nx, (h * 7) % 10 < 7, 1000); } rq = s.rq; }
    let min = 1e9; const u = {}; W.forEach((w, i) => { if (u[w] != null) min = Math.min(min, i - u[w]); u[w] = i; }); return { golpes: W.length, min, dist: Object.keys(u).length };
  };
  const a = run(15, 1, w => 1 + w % 5), b = run(10, 5, (w, f) => 1 + f), c = run(4, 5, (w, f) => 1 + f), d = run(40, 1, w => w < 38 ? 2 : 4);
  T(a.min >= 13 && a.dist === 15, "56: 15 palabras de una forma, tres por nivel: ninguna vuelve antes de 13 golpes " + JSON.stringify(a));
  T(b.min >= 10 && b.dist === 10, "56: 10 palabras × 5 formas: salen las 10 antes de repetir " + JSON.stringify(b)); T(c.min >= 4, "56: con 4 palabras, las 4 antes de repetir " + JSON.stringify(c)); T(d.min >= 27, "56: si un nivel solo tiene 2 palabras, tira de los de al lado " + JSON.stringify(d));
  const P = TN.buildPool([{ t: "vq", dl: 2, ik: "i:a" }, { t: "vq", dl: 4, ik: "i:a" }, { t: "tf", ck: "z" }]); T(P.k.length === 3 && P.k[0] === P.k[1] && P.k[2] !== P.k[0], "56: la reserva lleva el número de palabra de cada pregunta");
  const V = TN.buildPool(Array.from({ length: 8 }, () => ({ t: "vq", dl: 2 }))); delete V.k; const s = TN.init("g1", 0); T(TN.qIndex(V, s, TN.next(s)) >= 0, "56: una partida empezada antes (sin pool.k) sigue como estaba");
}

console.log(`\n${ok} correctas, ${bad} fallos`);
process.exit(bad ? 1 : 0);
