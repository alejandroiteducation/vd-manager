/* VD Manager · Motor del Tenis (Fase 8A). Funciones puras: no tocan la página ni Firebase.
   Se usan en el navegador (window.TN) y en las pruebas con node (pruebas/test-tenis.js).

   Un partido es una función de sus golpes: replay(m, md, now) recorre los golpes en orden y devuelve el estado.
   · Jugador 0 = m.a, jugador 1 = m.b (puede ser "bot": la máquina).
   · Cada golpe es una pregunta que contesta UN jugador (alternado: saca el que saca, resta el otro, saca…).
   · Resultado del golpe i: md[uid][i] = {ok, ms, at, g}. La máquina no escribe: sus resultados salen de m.bot.
   Peloteo: nivel de dificultad D1–D5 = base del jugador (según cansancio) + nº de golpe − 1 (máx. 5); del golpe 7 en adelante,
   preguntas difíciles de otros sets (reserva «dx»). Quien falla pierde el punto. Saque: primer fallo = falta, segundo = doble falta.
   Si el que resta falla su primer golpe, es un ace. */
(function (root) {
  "use strict";
  /* ---------- parámetros (ajustables) ---------- */
  const FMT = { g1: { k: "g", to: 1 }, g2: { k: "g", to: 2 }, g3: { k: "g", to: 3 }, s1: { k: "s", to: 1 }, b3: { k: "s", to: 2 }, b5: { k: "s", to: 3 } };
  const FMT_ORDER = ["g1", "g3", "s1", "b3", "b5"];
  /* dificultad de cada tipo de pregunta (escala D1–D5 de la especificación, sección 3.4) */
  const DT = { leer: 1, tf: 1, qtf: 1,
    ipick: 2, mean: 2, pick: 2, art: 2, qpick: 2, odd: 2, tipo: 2, intrusa: 2,
    match: 3, tilde: 3, clasif: 3, huecos: 3,
    iwrite: 4, etes: 4, gap: 4,
    dict: 5, repetir: 5, qwrite: 5 };
  const TIME = [7, 10, 13, 16, 20];                       // segundos por golpe según el nivel D1–D5 (el golpe de otros sets, 20)
  const FAT = { rate: 0.08, every: 2, keep: 0.5, floor: 0.2, maxBase: 3, cap: 3.5 };   // cansancio: +rate por golpe contestado; cada `every` juegos se queda en `keep` (nunca por debajo de `floor`)
  const BOTP = { easy: [0.90, 0.75, 0.55, 0.35, 0.20], med: [0.95, 0.85, 0.70, 0.55, 0.40], hard: [0.98, 0.93, 0.87, 0.80, 0.70] };   // % de acierto de la máquina por D
  /* v0.46 · entre un golpe y el siguiente: primero la respuesta (1,5 s tras un acierto, 4 s tras un fallo; Alejandro, 28/12) y después el golpe, solo y a pantalla entera, lo que dura su animación (js/tenis-cine.js) y un poco más */
  const PAUSE = 1500, PAUSE_BAD = 4000, CINE = { saque: 1500, golpe: 1150, fuerte: 1650, falta: 2000, ace: 2300, fallo: 2800, doble: 3150, partido: 300 };
  /* cuánto dura el golpe. esp = ya ha salido el golpe especial en este punto (sale uno como mucho) */
  const cine = (nx, ok, esp, fin) => (ok ? nx.j === 1 ? CINE.saque : nx.level >= 4 && !esp ? CINE.fuerte : CINE.golpe : nx.j === 1 ? (nx.serve === 1 ? CINE.falta : CINE.doble) : nx.j === 2 ? CINE.ace : CINE.fallo) + (fin ? CINE.partido : 0);
  const LONG = 7;                                          // a partir de este golpe, preguntas de otros sets
  const GOLD = 3;                                          // tras 3 «iguales», punto de oro
  const POOL_N = 40;                                       // preguntas por nivel en la reserva de cada partido

  const levelOf = q => (q && (q.dl || DT[q.t])) || 3;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const other = i => 1 - i;

  const mkStats = () => ({ sh: 0, hit: 0, fail: 0, ace: 0, df: 0, une: 0, hi: 0, hih: 0, pts: 0, long: 0, bpc: 0, bpw: 0, ms: 0 });
  function init(fmt, first) {
    const f = FMT[fmt] ? fmt : "g1";
    return { f, first: first ? 1 : 0, sets: [0, 0], g: [0, 0], setsLog: [], p: [0, 0], tb: false, tbN: 0, gameNo: 0, deuces: 0, golden: false,
      srv: first ? 1 : 0, j: 1, sv: 1, rl: 0, np: 0, fat: [0, 0], ptr: {}, rq: [], pq: [], win: null, n: 0, st: [mkStats(), mkStats()], last: null };
  }
  const baseOf = (s, who) => clamp(1 + Math.floor(s.fat[who] + 1e-9), 1, FAT.maxBase);
  /* el golpe que toca: quién, nivel, tiempo, si es de «otros sets» */
  function next(s) {
    if (s.win !== null) return null;
    const j = s.j, who = j % 2 === 1 ? s.srv : other(s.srv), x = j >= LONG;
    const level = x ? 5 : clamp(baseOf(s, who) + j - 1, 1, 5);
    return { who, j, serve: s.sv, level, x, time: x ? TIME[4] : TIME[level - 1], key: x ? "dx" : "d" + level };
  }
  /* índice de la pregunta (en game.qs) de ese golpe, sacándola de la reserva del partido; pool = {d1:[…],…,d5:[…],dx:[…]} */
  /* v0.39-b3 (Tenis variado): antes salía siempre L[ptr]; como cada nivel tiene su propia copia barajada de las mismas preguntas (si el set tiene pocos
     niveles, todos sacan de la misma lista), la misma pregunta podía salir en golpes seguidos y el punto no acababa. Ahora se salta la que ya ha salido
     en este punto (pq) o en los últimos N golpes (rq; N ≤ 12 y menor que las preguntas distintas). Determinista: lo calcula igual cada navegador.
     qIndex deja anotada la elección en s._pk para que apply avance la reserva hasta ella. */
  const RQ = 80, RQ0 = 12;
  /* v0.45-b2 (fallo 56): la misma PALABRA salía en varias formas seguidas (o siempre la única pregunta de un nivel), y cada partida empezaba por las mismas.
     Ahora la reserva lleva pool.k = nº de palabra de cada pregunta y se elige así: 1) del nivel que toca, una palabra que no haya salido; 2) del nivel, una que haga
     mucho que salió; 3) de los niveles más cercanos, igual; 4) si no queda otra, la que hace más que salió. «Mucho» = 2/3 de las palabras (mínimo 12, o todas menos una). */
  const PLAN = typeof WeakMap === "function" ? new WeakMap() : null;
  function plan(pool, key) {
    let x = PLAN && PLAN.get(pool); if (!x) { x = {}; if (PLAN) PLAN.set(pool, x); } if (x[key]) return x[key];
    const lv = key === "dx" ? 6 : +key.slice(1), ks = [key].concat([1, 2, 3, 4, 5].filter(l => "d" + l !== key && pool["d" + l]).sort((a, b) => Math.abs(a - lv) - Math.abs(b - lv) || a - b).map(l => "d" + l)), S = new Set();
    ks.forEach(k => (pool[k] || []).forEach(i => S.add(pool.k[i]))); const n = S.size;
    return x[key] = { ks, S: n, G: Math.max(0, Math.min(n - 1, Math.max(12, Math.ceil(2 * n / 3)))) };
  }
  function elige(pool, key, p0, rq, pq) {
    const L = (pool && pool[key]) || []; if (!L.length) return null;
    const K = pool.k, { ks, G } = plan(pool, key), w = i => K[i], vP = {}, vQ = {}; (rq || []).forEach((i, n) => { vP[w(i)] = n; vQ[i] = n; });
    const cerca = new Set((G ? (rq || []).slice(-G) : []).map(w)), punto = new Set((pq || []).map(w)), desde = (P, a) => P.map((_, d) => (a + d) % P.length);
    const da = (k, d, q) => ({ pos: k === key ? p0 + ((d - p0 % L.length + L.length) % L.length) : p0 - 1, qi: q });
    for (const k of ks) {
      const P = pool[k] || [], O = desde(P, k === key ? p0 % P.length : 0).filter(d => !cerca.has(w(P[d])) && !punto.has(w(P[d]))); if (!O.length) continue;
      let d = O.find(x => vP[w(P[x])] == null); if (d == null) d = k === key ? O[0] : O.reduce((a, x) => vP[w(P[x])] < vP[w(P[a])] ? x : a, O[0]);
      const otra = O.filter(x => w(P[x]) === w(P[d]) && P[x] !== P[d]).find(x => (vQ[P[x]] ?? -1) < (vQ[P[d]] ?? -1)); if (otra != null) d = otra;      // la palabra vuelve: mejor en otra forma
      return da(k, d, P[d]);
    }
    let m = null; ks.forEach(k => (pool[k] || []).forEach((i, d) => { const v = vP[w(i)] ?? -1; if (!m || v < m.v) m = { v, k, d, i }; })); return da(m.k, m.d, m.i);
  }
  function qIndex(pool, s, nx) {
    const L = (pool && pool[nx.key]) || []; if (!L.length) return -1;
    const p0 = s.ptr[nx.key] || 0; if (pool.k) { const e = elige(pool, nx.key, p0, s.rq, s.pq); s._pk = { key: nx.key, p0, pos: e.pos, qi: e.qi }; return e.qi; }
    const nd = new Set(L).size, w = Math.min(RQ0, nd - 1), rq = (s.rq || []).slice(Math.max(0, (s.rq || []).length - w)), pq = s.pq || [];      // reserva de antes de la v0.45-b2 (una partida ya empezada): como siempre
    let pos = p0;
    if (nd > 1) {
      const avoid = new Set(pq.concat(rq)), soft = new Set(pq);
      let hit = -1; for (let d = 0; d < L.length; d++) if (!avoid.has(L[(p0 + d) % L.length])) { hit = p0 + d; break; }
      if (hit < 0) for (let d = 0; d < L.length; d++) if (!soft.has(L[(p0 + d) % L.length])) { hit = p0 + d; break; }
      if (hit >= 0) pos = hit;
    }
    s._pk = { key: nx.key, p0, pos, qi: L[pos % L.length] };
    return s._pk.qi;
  }

  function recover(s) { if (s.gameNo % FAT.every === 0) for (let i = 0; i < 2; i++) if (s.fat[i] > FAT.floor) s.fat[i] = Math.max(FAT.floor, s.fat[i] * FAT.keep); }
  function setServer(s) {
    const base = (s.first + s.gameNo) % 2;
    if (!s.tb) s.srv = base; else s.srv = Math.floor((s.tbN + 1) / 2) % 2 === 0 ? base : other(base);
  }
  function matchWon(s, w) { s.win = w; }
  function setWon(s, w) { s.sets[w]++; s.setsLog.push([s.g[0], s.g[1]]); s.g = [0, 0]; s.tb = false; s.tbN = 0; if (s.sets[w] >= FMT[s.f].to) matchWon(s, w); }
  function gameWon(s, w) {
    s.p = [0, 0]; s.deuces = 0; s.golden = false; s.gameNo++; recover(s); s.g[w]++;
    if (FMT[s.f].k === "g") { if (s.g[w] >= FMT[s.f].to) matchWon(s, w); }
    else if (s.tb) setWon(s, w);
    else if (s.g[w] >= 6 && s.g[w] - s.g[other(w)] >= 2) setWon(s, w);
    else if (s.g[0] === 6 && s.g[1] === 6) { s.tb = true; s.tbN = 0; }
    if (s.win === null) setServer(s);
  }
  /* ¿tiene el que resta una ocasión de ganar el juego con este punto? */
  function isBP(s) { if (s.tb) return false; const r = other(s.srv); return s.golden || (s.p[r] >= 3 && s.p[r] > s.p[s.srv]); }
  function point(s, w) {
    const o = other(w), r = other(s.srv);
    if (isBP(s)) { s.st[r].bpc++; if (w === r) s.st[r].bpw++; }
    s.np++; s.st[w].pts++; s.st[0].long = Math.max(s.st[0].long, s.rl); s.st[1].long = Math.max(s.st[1].long, s.rl);
    s.j = 1; s.sv = 1; s.rl = 0; s.last = { w, rl: s.st[0].long }; s.pq = [];
    s.p[w]++;
    if (s.tb) { if (s.p[w] >= 7 && s.p[w] - s.p[o] >= 2) return gameWon(s, w); s.tbN++; return setServer(s); }
    if (s.golden) return gameWon(s, w);
    if (s.p[w] >= 4 && s.p[w] - s.p[o] >= 2) return gameWon(s, w);
    if (s.p[0] === s.p[1] && s.p[0] >= 3) { s.deuces++; s.golden = s.deuces >= GOLD; }
  }
  /* lo que enseña el marcador, tal como está ahora */
  const foto = s => ({ f: s.f, srv: s.srv, p: s.p.slice(), g: s.g.slice(), sets: s.sets.slice(), setsLog: s.setsLog.map(x => x.slice()), tb: s.tb, golden: s.golden, sdn: s.sdn, win: s.win });
  /* aplica el resultado del golpe nx (ok / fallo, ms) */
  function apply(s, nx, ok, ms) {
    const p = nx.who, o = other(p), st = s.st[p];
    st.sh++; if (ok) st.hit++; else st.fail++; st.ms += ms || 0;
    if (nx.level >= 4) { st.hi++; if (ok) st.hih++; }
    const pk = s._pk && s._pk.key === nx.key && s._pk.p0 === (s.ptr[nx.key] || 0) ? s._pk : null; s._pk = null;
    s.ptr[nx.key] = pk ? pk.pos + 1 : (s.ptr[nx.key] || 0) + 1;
    if (pk) { (s.rq = s.rq || []).push(pk.qi); if (s.rq.length > RQ) s.rq.shift(); (s.pq = s.pq || []).push(pk.qi); }
    s.fat[p] = Math.min(FAT.cap, s.fat[p] + FAT.rate); s.n++;
    const wasFault = nx.j === 1 && nx.serve === 1 && !ok;
    if (!wasFault) s.rl++;
    if (ok) { s.j++; return; }
    if (nx.j === 1) { if (s.sv === 1) { s.sv = 2; return; } st.df++; return point(s, o); }       // doble falta
    if (nx.j === 2) { s.st[o].ace++; return point(s, o); }                                         // el que resta falla: ace del que saca
    st.une++; point(s, o);                                                                         // error no forzado en el peloteo
  }

  /* ---------- máquina ---------- */
  const botMs = (bot, i) => 1000 + Math.round((bot.v[i % bot.v.length] / 1000) * 2000);     // 1–3 s
  const botOk = (bot, i, level) => (bot.u[i % bot.u.length] / 1000) < BOTP[bot.lv || "med"][clamp(level, 1, 5) - 1];
  /* lo que «contesta» la máquina (para enseñarlo al alumno): índice (ch, tf), texto (wr) o null */
  function botGiven(q, ok, i, bot, slip) {
    const r = bot.u[(i + 7) % bot.u.length] / 1000;
    if (!q) return null;
    if (q.o && Array.isArray(q.o) && typeof q.a === "number") {
      if (ok) return q.a; const w = q.o.map((_, k) => k).filter(k => k !== q.a); return w.length ? w[Math.floor(r * w.length)] : q.a;
    }
    if (typeof q.a === "number" && (q.t === "tf" || q.t === "qtf")) return ok ? q.a : 1 - q.a;
    if (typeof q.a === "string") return ok ? q.a : (slip ? slip(q.a) : q.a.slice(0, -1) || "?");
    return null;
  }

  /* ---------- 🎭 troleadas del profesor (bloque 2, D4) ----------
     Van en el propio partido (m.tr = {id: {to: 0|1, k, i, at}}): así todos los navegadores reproducen lo mismo.
     Se aplican al primer golpe del jugador «to» con índice ≥ i: 🌬 viento = −3 s · 🌀 efecto = +1 nivel (D5 como mucho). */
  const TROLLS = ["viento", "efecto"];
  const trList = m => Object.entries((m && m.tr) || {}).map(([id, e]) => Object.assign({ id }, e)).filter(e => e && TROLLS.includes(e.k)).sort((a, b) => (a.i - b.i) || ((a.at || 0) - (b.at || 0)) || (a.id < b.id ? -1 : 1));
  function withFx(nx, TR, used, i) {
    if (!nx || !TR.length) return nx;
    TR.forEach(e => {
      if (used.has(e.id) || e.to !== nx.who || e.i > i) return; used.add(e.id);
      if (e.k === "viento") nx.vt = (nx.vt || 0) - 3;
      else if (e.k === "efecto" && !nx.x && nx.level < 5) { nx.level++; nx.key = "d" + nx.level; nx.time = TIME[nx.level - 1]; }
      (nx.fx = nx.fx || []).push(e.k);
    });
    return nx;
  }

  /* v0.39-b3: la máquina sigue por un jugador desde «from» hasta «to» (sin «to» = todavía); si vuelve a jugar él y se duerme otra vez, los tramos
     anteriores quedan en «prev» [[from, to]…] para que la repetición del partido salga igual en todos los navegadores */
  function tkOn(tk, i) {
    if (!tk) return false; if (i >= tk.from && (tk.to == null || i < tk.to)) return true;
    const P = Array.isArray(tk.prev) ? tk.prev : tk.prev && typeof tk.prev === "object" ? Object.values(tk.prev) : [];
    return P.some(p => p && i >= p[0] && i < p[1]);
  }
  /* ---------- reproducir un partido ---------- */
  /* m = {a, b, at, tn:{f, first, pool, ...}, bot?:{lv, u, v}}; md = md[id] (respuestas de los jugadores). Devuelve {s, nx, i, avail, wait}
     avail = hora en que quedó disponible el golpe siguiente; wait = {who, eta} si falta la respuesta de la máquina. */
  function replay(m, md, now) {
    const s = init(m.tn.f, m.tn.first), pool = m.tn.pool; let i = 0, avail = m.at, wait = null, esp = false, antes = null; md = md || {};
    const uids = [m.a, m.b], hist = [], TR = trList(m), used = new Set();
    for (let guard = 0; guard < 4000 && s.win === null; guard++) {
      const used0 = new Set(used), nx = withFx(next(s), TR, used, i), uid = uids[nx.who]; let r;
      const bd = uid === "bot" ? m.bot : (tkOn(m.tk && m.tk[uid], i) ? m.tk[uid] : null);   // máquina de verdad, o la máquina que sigue por alguien desconectado (m.tk, 8B)
      if (bd) {
        const ms = botMs(bd, i), eta = avail + ms;
        if (now < eta) { wait = { who: nx.who, eta }; used.clear(); used0.forEach(x => used.add(x)); break; }
        r = { ok: botOk(bd, i, nx.level), ms, at: eta, bot: 1 };
      } else r = (md[uid] || {})[i];
      if (!r) { used.clear(); used0.forEach(x => used.add(x)); break; }          // el golpe que falta se vuelve a calcular abajo (con sus troleadas)
      const qi = qIndex(pool, s, nx), np0 = s.np, g0 = s.gameNo, st0 = s.sets[0] + s.sets[1], wasFault = nx.j === 1 && nx.serve === 1 && !r.ok;
      antes = foto(s); apply(s, nx, !!r.ok, r.ms);
      if (m.tn.dl && s.win === null && s.np !== np0) {            // límite de tiempo (torneos): al acabar el punto en curso decide quien va por delante; si empatan, el siguiente punto decide
        if (s.sdn) { s.win = s.last.w; s.lim = 2; }
        else if ((r.at || 0) >= m.tn.dl) { const l = ahead(s); if (l !== null) { s.win = l; s.lim = 1; } else s.sdn = 1; }
      }
      let ev = ""; if (s.win !== null) ev = "match"; else if (s.sets[0] + s.sets[1] !== st0) ev = "set"; else if (s.gameNo !== g0) ev = "game"; else if (s.np !== np0) ev = "point";
      hist.push({ nx, qi, r, ev, pw: s.np !== np0 ? s.last.w : null, fault: wasFault, ace: s.np !== np0 && nx.j === 2 && !r.ok, df: s.np !== np0 && nx.j === 1 && !r.ok });
      const h = hist[hist.length - 1]; h.t1 = (r.at || avail) + (r.ok ? PAUSE : PAUSE_BAD); h.srv = s.srv; avail = h.t1 + cine(nx, !!r.ok, esp, s.win !== null); i++;      // t1: acaba la respuesta y empieza el golpe; avail: la pregunta siguiente
      esp = s.np !== np0 ? false : esp || (!!r.ok && nx.j > 1 && nx.level >= 4);
    }
    const nx = withFx(next(s), TR, used, i);
    return { s, nx, qi: nx ? qIndex(pool, s, nx) : -1, i, avail, wait, hist, antes };      // antes: el marcador de antes del último golpe (el nuevo sale cuando acaba la animación)
  }

  /* ---------- reserva de preguntas de un partido ---------- */
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* qs = lista de preguntas (cada una con t y, si es de «otros sets», xo:1). Devuelve {d1:[idx…],…,d5:[…],dx:[…]}. Si a un nivel no le salen preguntas, usa el más cercano. */
  function buildPool(qs) {
    const by = { 1: [], 2: [], 3: [], 4: [], 5: [], x: [] };   // las claves de la reserva son d1…d5 y dx (Firebase no guarda bien arrays con claves numéricas sueltas)
    qs.forEach((q, i) => { if (q.xo) by.x.push(i); else by[clamp(levelOf(q), 1, 5)].push(i); });
    const have = [1, 2, 3, 4, 5].filter(l => by[l].length);
    const out = {};
    for (let l = 1; l <= 5; l++) {
      let src = by[l];
      if (!src.length && have.length) { const near = have.slice().sort((a, b) => Math.abs(a - l) - Math.abs(b - l) || a - b)[0]; src = by[near]; }
      out["d" + l] = fill(src);
    }
    out.dx = by.x.length ? fill(by.x) : out.d5;
    const W = {}; let nw = 0; out.k = qs.map((q, i) => { const p = (q && (q.ik || q.ck)) || "#" + i; return W[p] == null ? (W[p] = nw++) : W[p]; });      // v0.45-b2: palabra de cada pregunta
    return out;
  }
  function fill(src) { if (!src.length) return []; let o = []; while (o.length < POOL_N) o = o.concat(shuffle(src)); return o.slice(0, POOL_N); }
  /* mapa de los niveles que de verdad hay (para avisar al profesor) */
  function levelsIn(qs) { const L = new Set(); qs.forEach(q => { if (!q.xo) L.add(clamp(levelOf(q), 1, 5)); }); return [...L].sort(); }
  /* números al azar para la máquina de un partido */
  function mkBot(lv) { const n = 600, u = [], v = []; for (let i = 0; i < n; i++) { u.push(Math.floor(Math.random() * 1000)); v.push(Math.floor(Math.random() * 1000)); } return { lv: BOTP[lv] ? lv : "med", u, v, ap: 1 }; }      // ap: aprende dónde tiras (js/rondas.js). Las partidas empezadas con otra versión no lo llevan y siguen igual

  /* ---------- texto del marcador ---------- */
  const PT = ["0", "15", "30", "40"];
  function ptsStr(s, i) {
    const a = s.p[i], b = s.p[other(i)];
    if (s.tb) return String(a);
    if (a >= 3 && b >= 3) return a > b ? "AD" : "40";
    return PT[Math.min(3, a)];
  }
  function setsStr(s) { return s.setsLog.map(x => x[0] + "-" + x[1]).join(" "); }
  /* resultado final en texto: «6-4 6-3» o «3-1» */
  function finalStr(s) { return FMT[s.f].k === "g" ? s.g[0] + "–" + s.g[1] : setsStr(s) + (s.win === null && (s.g[0] || s.g[1]) ? " " + s.g[0] + "-" + s.g[1] : ""); }
  /* quién va ganando si hay que cortar el partido: sets, juegos, puntos del juego, puntos totales; null = empate */
  /* ventaja al cortar por tiempo: sets, juegos, puntos del juego en curso; null = empate */
  function ahead(s) {
    const c = (a, b) => a === b ? null : a > b ? 0 : 1;
    let r = c(s.sets[0], s.sets[1]); if (r !== null) return r;
    r = c(s.g[0], s.g[1]); if (r !== null) return r;
    return c(s.p[0], s.p[1]);
  }
  function leader(s) {
    const c = (a, b) => a === b ? null : a > b ? 0 : 1;
    let r = c(s.sets[0], s.sets[1]); if (r !== null) return r;
    r = c(s.g[0], s.g[1]); if (r !== null) return r;
    r = c(s.p[0], s.p[1]); if (r !== null) return r;
    return c(s.st[0].pts, s.st[1].pts);
  }
  const pct = (a, b) => b ? Math.round(100 * a / b) : 0;

  const TN = { cine, CINE, foto, tkOn, PAUSE_BAD, TROLLS, trList, FMT, FMT_ORDER, DT, TIME, FAT, BOTP, PAUSE, LONG, GOLD, POOL_N, levelOf, init, next, qIndex, elige, RQ, apply, replay, buildPool, levelsIn, mkBot, botMs, botOk, botGiven, ptsStr, setsStr, finalStr, leader, ahead, pct, mkStats };
  if (typeof module !== "undefined" && module.exports) module.exports = TN; else root.TN = TN;
})(typeof window !== "undefined" ? window : globalThis);
