/* VD Manager · Motor de Hundir la flota (Fase 9). Funciones puras: no tocan la página ni Firebase.
   Se usan en el navegador (window.FL) y en las pruebas con node (pruebas/test-flota.js).

   Secreto: las flotas NO están en la sala. Cada jugador escribe la suya en fleets/{pin}/{partido}/{uid} (solo la lee él y el profesor).
   El árbitro (navegador del profesor) resuelve cada turno y escribe el resultado público en rooms/{pin}/fr/{partido}/{n}:
     fallo de pregunta .... {by, k, ok:0, at, to?}
     disparo .............. {by, k, ok:1, c:[celdas], r:[0 agua|1 tocado|2 hundido, …], sk:[[celdas del barco hundido], …], pw?, at, win?}
     radar ................ {by, k, ok:1, pw:"r", c:[centro], rad:n, at}
   Celda = y*size + x. Barco = {x, y, l, h} (h: 1 horizontal, 0 vertical). Jugador 0 = m.a, 1 = m.b ("bot" = la máquina).
   Un partido es una función de su registro: replay(m, fr, now). Todos los navegadores calculan lo mismo (sin conocer las flotas). */
(function (root) {
  "use strict";
  const SIZES = { 6: { lens: [3, 2, 2, 1] }, 8: { lens: [4, 3, 3, 2, 2] }, 10: { lens: [5, 4, 3, 3, 2] } };
  const PAUSE = 2200, PAUSE_BAD = 3000;                 // ms entre el resultado de un turno y la pregunta siguiente
  const PLACE_MS = 60000;             // tiempo para colocar la flota
  const STREAK = 3;                   // impactos seguidos para ganar un potenciador
  const PW = ["r", "m", "d"];         // radar, misil, doble disparo
  const TIME = [7, 10, 13, 16, 20];   // segundos por pregunta según el nivel D1–D5 (igual que el Tenis)
  const BOTP = { easy: [0.90, 0.75, 0.55, 0.35, 0.20], med: [0.95, 0.85, 0.70, 0.55, 0.40], hard: [0.98, 0.93, 0.87, 0.80, 0.70] };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- barcos y colocación ---------- */
  const lensOf = size => (SIZES[size] || SIZES[8]).lens;
  const xy = (c, size) => [c % size, Math.floor(c / size)];
  const idx = (x, y, size) => y * size + x;
  function shipCells(sh, size) { const o = []; for (let i = 0; i < sh.l; i++) o.push(idx(sh.x + (sh.h ? i : 0), sh.y + (sh.h ? 0 : i), size)); return o; }
  const inB = (x, y, size) => x >= 0 && y >= 0 && x < size && y < size;
  /* ¿colocación legal? ships = [{x,y,l,h}] con las longitudes de la flota; nt = los barcos no pueden tocarse (ni en diagonal) */
  function validate(size, ships, nt) {
    const lens = lensOf(size).slice().sort((a, b) => b - a);
    if (!Array.isArray(ships) || ships.length !== lens.length) return false;
    const got = ships.map(s => s && s.l).sort((a, b) => b - a); if (got.join() !== lens.join()) return false;
    const owner = new Map();
    for (let n = 0; n < ships.length; n++) {
      const s = ships[n]; if (!s || !Number.isInteger(s.x) || !Number.isInteger(s.y)) return false;
      for (let i = 0; i < s.l; i++) {
        const x = s.x + (s.h ? i : 0), y = s.y + (s.h ? 0 : i); if (!inB(x, y, size)) return false;
        const c = idx(x, y, size); if (owner.has(c)) return false; owner.set(c, n);
      }
    }
    if (nt) for (const [c, n] of owner) { const [x, y] = xy(c, size);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (!inB(x + dx, y + dy, size)) continue; const o = owner.get(idx(x + dx, y + dy, size)); if (o !== undefined && o !== n) return false; } }
    return true;
  }
  /* flota al azar (siempre legal; si con nt no cabe tras muchos intentos, se permite tocarse) */
  function randomFleet(size, nt, rnd) {
    rnd = rnd || Math.random; const lens = lensOf(size).slice().sort((a, b) => b - a);
    for (let attempt = 0; attempt < 400; attempt++) {
      const ships = [], used = new Set(); let okAll = true;
      for (const l of lens) {
        let placed = false;
        for (let t = 0; t < 200 && !placed; t++) {
          const h = rnd() < .5 ? 1 : 0, x = Math.floor(rnd() * (size - (h ? l - 1 : 0))), y = Math.floor(rnd() * (size - (h ? 0 : l - 1))), sh = { x, y, l, h };
          const cs = shipCells(sh, size); if (cs.some(c => used.has(c))) continue;
          if (nt) { let touch = false; for (const c of cs) { const [cx, cy] = xy(c, size); for (let dx = -1; dx <= 1 && !touch; dx++) for (let dy = -1; dy <= 1; dy++) if (inB(cx + dx, cy + dy, size) && used.has(idx(cx + dx, cy + dy, size))) { touch = true; break; } } if (touch) continue; }
          cs.forEach(c => used.add(c)); ships.push(sh); placed = true;
        }
        if (!placed) { okAll = false; break; }
      }
      if (okAll && validate(size, ships, nt)) return ships;
    }
    return nt ? randomFleet(size, false, rnd) : (() => { throw new Error("no cabe"); })();
  }
  /* completa una colocación a medias (o ilegal) con barcos al azar: devuelve siempre una flota legal */
  function fixFleet(size, ships, nt) { return validate(size, ships, nt) ? ships : randomFleet(size, nt); }
  /* coloca al azar los barcos que faltan respetando los ya puestos (si no caben, flota entera al azar) */
  function complete(size, ships, nt) {
    ships = (ships || []).filter(Boolean).map(s => ({ x: s.x, y: s.y, l: s.l, h: s.h ? 1 : 0 }));
    const rest = lensOf(size).slice(); ships.forEach(s => { const i = rest.indexOf(s.l); if (i >= 0) rest.splice(i, 1); });
    for (let attempt = 0; attempt < 300; attempt++) {
      const out = ships.slice();
      for (const l of rest.sort((a, b) => b - a)) {
        let ok = false;
        for (let t = 0; t < 300 && !ok; t++) { const h = Math.random() < .5 ? 1 : 0, sh = { x: Math.floor(Math.random() * (size - (h ? l - 1 : 0))), y: Math.floor(Math.random() * (size - (h ? 0 : l - 1))), l, h };
          const tryF = out.concat([sh]); if (validPartial(size, tryF, nt)) { out.push(sh); ok = true; } }
        if (!ok) break;
      }
      if (validate(size, out, nt)) return out;
    }
    return randomFleet(size, nt);
  }
  /* ¿se pueden tener estos barcos (aún incompletos) sin salirse, solaparse ni (con nt) tocarse? */
  function validPartial(size, ships, nt) {
    const owner = new Map();
    for (let n = 0; n < ships.length; n++) { const s = ships[n];
      for (let i = 0; i < s.l; i++) { const x = s.x + (s.h ? i : 0), y = s.y + (s.h ? 0 : i); if (!inB(x, y, size)) return false; const c = idx(x, y, size); if (owner.has(c)) return false; owner.set(c, n); } }
    if (nt) for (const [c, n] of owner) { const [x, y] = xy(c, size);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (!inB(x + dx, y + dy, size)) continue; const o = owner.get(idx(x + dx, y + dy, size)); if (o !== undefined && o !== n) return false; } }
    return true;
  }

  /* ---------- disparos ---------- */
  /* rec = Map/objeto celda→estado de los disparos ya recibidos (0 agua, 1 tocado, 2 hundido). Devuelve {c, r, sk} para las celdas dadas (las ya disparadas se descartan) */
  function resolve(size, ships, rec, cells) {
    const has = c => rec instanceof Map ? rec.has(c) : rec[c] !== undefined, own = new Map();
    ships.forEach((s, n) => shipCells(s, size).forEach(c => own.set(c, n)));
    const hitNow = new Set(); rec instanceof Map ? rec.forEach((v, c) => { if (v >= 1) hitNow.add(c); }) : Object.keys(rec).forEach(c => { if (rec[c] >= 1) hitNow.add(+c); });
    const out = { c: [], r: [], sk: [] }, seen = new Set();
    for (const c of cells) {
      if (!Number.isInteger(c) || c < 0 || c >= size * size || has(c) || seen.has(c)) continue; seen.add(c);
      const n = own.get(c); let r = 0;
      if (n !== undefined) { hitNow.add(c); r = 1; const cs = shipCells(ships[n], size); if (cs.every(x => hitNow.has(x))) { r = 2; out.sk.push(cs); } }
      out.c.push(c); out.r.push(r);
    }
    return out;
  }
  /* radar: casillas de barco SIN alcanzar dentro del cuadrado 3×3 centrado en c */
  function radarCount(size, ships, rec, c) {
    const [cx, cy] = xy(c, size), own = new Set(); ships.forEach(s => shipCells(s, size).forEach(x => own.add(x))); let n = 0;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (!inB(cx + dx, cy + dy, size)) continue; const k = idx(cx + dx, cy + dy, size); if (own.has(k) && !(rec instanceof Map ? rec.has(k) : rec[k] !== undefined)) n++; }
    return n;
  }
  /* celdas de un disparo según el potenciador. a = celda, b = segunda celda (doble) o dirección 0/1 (misil: 1 horizontal) */
  function cellsFor(size, pw, a, b) {
    if (pw === "m") { const [x, y] = xy(a, size), h = b === 1 ? 1 : 0, o = []; for (let i = 0; i < 3; i++) { const cx = x + (h ? i : 0), cy = y + (h ? 0 : i); if (!inB(cx, cy, size)) return null; o.push(idx(cx, cy, size)); } return o; }
    if (pw === "d") return a === b || b === undefined ? null : [a, b];
    return [a];
  }
  /* contorno (8 vecinos) de un barco hundido: casillas que el jugador ya sabe que son agua */
  function outline(size, cells) {
    const s = new Set(cells), o = new Set();
    cells.forEach(c => { const [x, y] = xy(c, size); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (inB(x + dx, y + dy, size)) { const k = idx(x + dx, y + dy, size); if (!s.has(k)) o.add(k); } });
    return [...o];
  }

  /* ---------- preguntas: nivel emparejado ---------- */
  /* niveles al azar D1–D5; la pregunta k de cada jugador tiene el nivel lv[k] (el mismo para los dos) */
  const mkLevels = (n, lv) => Array.from({ length: n || 200 }, () => 1 + Math.floor(Math.random() * 5));
  const T9 = () => (typeof window !== "undefined" ? window : globalThis).TN;
  const levelAt = (m, k) => (m.fl.lv && m.fl.lv[k % m.fl.lv.length]) || 3;
  /* índice de la pregunta (en g.qs): del nivel de ese turno, sin repetir en la partida; el jugador 1 empieza en otra posición para no coincidir */
  function qIndex(m, k, who, nLevelBefore) { return qIndexL(m, levelAt(m, k), who, nLevelBefore); }
  /* v0.45-b2 (fallo 56): con la palabra de cada pregunta (pool.k) no vuelve la misma palabra hasta que han salido las demás (TN.elige); sin ella, como antes */
  function qIndexL(m, L, who, nLevelBefore, rq) {
    if (rq && m.fl.pool && m.fl.pool.k && T9()) { const e = T9().elige(m.fl.pool, "d" + L, nLevelBefore * 2 + who, rq, []); return e ? e.qi : -1; }
    const P = (m.fl.pool && m.fl.pool["d" + L]) || []; if (!P.length) return -1; return P[(nLevelBefore * 2 + who) % P.length]; }

  /* ---------- 🎭 troleadas del profesor (bloque 2, D4) ----------
     Van en el propio partido (m.tr = {id: {to: 0|1, k, n, at}}; n = nº de entradas del registro cuando se lanzó): todos reproducen lo mismo.
     🌊 marejada = +1 nivel en su siguiente pregunta (la primera con entrada ≥ n) · 🔧 avería = pierde el potenciador ganado y sin usar ·
     🌫 niebla = 5 s sin ver su tablero (solo se ve en su móvil: no cambia el partido). */
  const TROLLS = ["niebla", "averia", "marejada"];
  const trList = m => Object.entries((m && m.tr) || {}).map(([id, e]) => Object.assign({ id }, e)).filter(e => e && TROLLS.includes(e.k)).sort((a, b) => (a.n - b.n) || ((a.at || 0) - (b.at || 0)) || (a.id < b.id ? -1 : 1));

  /* ---------- reproducir un partido ---------- */
  const mkSt = () => ({ turns: 0, qok: 0, sh: 0, hit: 0, sunk: 0, streak: 0, maxStreak: 0, byL: [0, 0, 0, 0, 0].map(() => ({ n: 0, ok: 0 })), pw: { r: 0, m: 0, d: 0 } });
  /* m = {a, b, at, st, fl:{size, rep, pw, nt, dl, first, lv, pool}, bot?, tk?}; fr = lista ordenada de entradas del registro.
     Devuelve {phase, nx, avail, rec:[mapa celda→estado de lo recibido por el 0 y por el 1], sunk:[[barcos hundidos del 0],[…del 1]], st:[estadísticas], pu:[{earned, used}], win, lim, sdn, last} */
  function replay(m, fr, now) {
    const f = m.fl, size = f.size, S = [mkSt(), mkSt()], rec = [new Map(), new Map()], sunk = [[], []], pu = [{ earned: 0, used: 0 }, { earned: 0, used: 0 }], lvN = [{}, {}], rq = ((m.fl && m.fl.rq0) || []).slice();
    const kk = [0, 0]; let owner = f.first || 0, avail = m.st || 0, win = null, lim = 0, sdn = false, last = null;
    if (!m.st) return { phase: "place", nx: null, avail: 0, rec, sunk, st: S, pu, win: null, lim: 0, sdn: false, last: null, kk };
    fr = fr || [];
    const TR = trList(m), used = new Set();
    const averias = n => TR.forEach(t => { if (t.k === "averia" && !used.has(t.id) && t.n <= n) { used.add(t.id); const p = pu[t.to === 1 ? 1 : 0]; if (p.earned > p.used) p.used++; } });
    const mar = (w, n, consume) => { const t = TR.find(x => x.k === "marejada" && !used.has(x.id) && (x.to === 1 ? 1 : 0) === w && x.n <= n); if (t && consume) used.add(t.id); return t ? 1 : 0; };
    for (let n = 0; n < fr.length && win === null; n++) {
      averias(n);
      const e = fr[n]; if (!e) break; const w = e.by === 1 ? 1 : 0, o = 1 - w, st = S[w], L = clamp(levelAt(m, kk[w]) + mar(w, n, true), 1, 5);
      st.turns++; st.byL[L - 1].n++; if (e.ok) { st.qok++; st.byL[L - 1].ok++; }
      { const q = qIndexL(m, L, w, lvN[w][L] || 0, rq); if (q >= 0) { rq.push(q); if (rq.length > 80) rq.shift(); } }
      kk[w]++; lvN[w][L] = (lvN[w][L] || 0) + 1;
      let hit = false, impactos = 0;
      if (e.ok && e.pw === "r") { st.pw.r++; pu[w].used++; }
      else if (e.ok) {
        (e.c || []).forEach((c, i) => { const r = e.r[i]; rec[o].set(c, r); st.sh++; if (r >= 1) { st.hit++; hit = true; impactos++; } });
        (e.sk || []).forEach(cs => { sunk[o].push(cs); st.sunk++; cs.forEach(c => rec[o].set(c, 2)); });
        if (e.pw) { st.pw[e.pw]++; pu[w].used++; }
      }
      if (e.ok && e.pw !== "r") { if (hit) { st.streak++; if (st.streak > st.maxStreak) st.maxStreak = st.streak; if (f.pw && st.streak % STREAK === 0 && pu[w].earned - pu[w].used < 1) pu[w].earned++; } else st.streak = 0; }
      else if (!e.ok) st.streak = 0;
      last = { n, by: w, e, hit };
      if (e.win !== undefined && e.win !== null) win = e.win === 1 ? 1 : 0;
      else if (sunk[o].length === lensOf(size).length) win = w;
      avail = (e.at || avail) + (e.ok ? PAUSE : PAUSE_BAD);                   // v0.39-b3: tras un fallo, 3 s para ver la respuesta correcta
      if (win === null && f.dl && (e.at || 0) >= f.dl) {          // límite de tiempo: gana quien lleva más casillas alcanzadas; si empatan, el siguiente impacto decide
        if (sdn) { if (hit) { win = w; lim = 2; } }
        else if (S[0].hit !== S[1].hit) { win = S[0].hit > S[1].hit ? 0 : 1; lim = 1; }
        else sdn = true;
      }
      owner = (f.rep && e.ok && hit && win === null) ? w : o;
    }
    if (win !== null) return { phase: "end", nx: null, rq, avail, rec, sunk, st: S, pu, win, lim, sdn, last, kk };
    averias(fr.length);
    const up = mar(owner, fr.length, false), k = kk[owner], L = clamp(levelAt(m, k) + up, 1, 5), nb = lvN[owner][L] || 0;
    const fog = TR.filter(x => x.k === "niebla").map(x => ({ to: x.to === 1 ? 1 : 0, at: x.at || 0 }));
    return { phase: "play", nx: { who: owner, k, level: L, time: TIME[L - 1], qi: qIndexL(m, L, owner, nb, rq), n: fr.length, ...(up ? { fx: ["marejada"] } : {}) }, avail, rec, sunk, st: S, pu, win: null, lim, sdn, last, kk, fog };
  }
  /* quien lleva más casillas alcanzadas (null = empate) */
  const leader = S => S[0].hit === S[1].hit ? null : S[0].hit > S[1].hit ? 0 : 1;
  /* muerte súbita sin impactos durante LATE ms: decide quien acertó más preguntas; si empatan, quien no empezó (empezar es ventaja) */
  const LATE = 120000;
  function lateWinner(r, m) { const a = r.st[0].qok, b = r.st[1].qok; return a !== b ? (a > b ? 0 : 1) : 1 - (m.fl.first || 0); }

  /* ---------- la máquina ---------- */
  const botMs = (bot, k) => 1000 + Math.round((bot.v[k % bot.v.length] / 1000) * 2000);
  const botOk = (bot, k, level) => (bot.u[k % bot.u.length] / 1000) < BOTP[bot.lv || "med"][clamp(level, 1, 5) - 1];
  const mkBot = lv => { const u = [], v = []; for (let i = 0; i < 600; i++) { u.push(Math.floor(Math.random() * 1000)); v.push(Math.floor(Math.random() * 1000)); } return { lv: BOTP[lv] ? lv : "med", u, v }; };
  /* disparo de la máquina. rec = Map de lo que ya ha disparado (celda→estado) sobre el tablero rival; sunk = barcos ya hundidos (listas de celdas). Devuelve una celda */
  function botShot(size, lv, rec, sunk, rnd) {
    rnd = rnd || Math.random; const free = []; for (let c = 0; c < size * size; c++) if (!rec.has(c)) free.push(c);
    if (!free.length) return -1;
    const pickR = a => a[Math.floor(rnd() * a.length)];
    if (lv === "easy") return pickR(free);
    const sunkSet = new Set(); (sunk || []).forEach(cs => cs.forEach(c => sunkSet.add(c)));
    const hits = [...rec].filter(([c, r]) => r === 1 && !sunkSet.has(c)).map(([c]) => c);
    if (hits.length) {
      const hs = new Set(hits), cand = [], line = [];
      hits.forEach(c => { const [x, y] = xy(c, size); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (!inB(nx, ny, size)) return; const k = idx(nx, ny, size); if (rec.has(k)) return; cand.push(k);
        const px = x - dx, py = y - dy; if (inB(px, py, size) && hs.has(idx(px, py, size))) line.push(k); }); });
      if (line.length) return pickR(line); if (cand.length) return pickR(cand);
    }
    if (lv === "hard") { const d = free.filter(c => { const [x, y] = xy(c, size); return (x + y) % 2 === 0; }); if (d.length) return pickR(d); }
    return pickR(free);
  }

  const FL = { PAUSE_BAD, TROLLS, trList, qIndexL, LATE, lateWinner, SIZES, PAUSE, PLACE_MS, STREAK, PW, TIME, BOTP, lensOf, xy, idx, shipCells, validate, validPartial, randomFleet, fixFleet, complete, resolve, radarCount, cellsFor, outline, mkLevels, levelAt, qIndex, replay, leader, botMs, botOk, mkBot, botShot, mkSt, pct, shuffle };
  if (typeof module !== "undefined" && module.exports) module.exports = FL; else root.FL = FL;
})(typeof window !== "undefined" ? window : globalThis);
