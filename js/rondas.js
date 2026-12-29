/* VD Manager · Fase 19 · Motor de los juegos nuevos (funciones puras: no tocan la página ni Firebase; pruebas/test-rondas.js).
   RD  Fútbol (tanda de penaltis) y Baloncesto (1 contra 1): cada ronda la contestan LOS DOS a la vez, uno ataca y el otro defiende.
       Partido = función de sus respuestas: replay(m, md, now). m.rd = {k: "fut"|"bas", to, first, seed, pool, ig (todos iguales), dl}
       md[uid].p = {d: [ataque, tiempo, pista, defensa], …aspecto} · md[uid][i] = {ok, ms, g, at, c (lo elegido), q (medidor)}
       fut · c del que tira: zona 0–4 (escuadra izq., abajo izq., centro, abajo dcha., escuadra dcha.) · c del portero: lado 0–2
       bas · c del que ataca: 2 o 3 puntos, q = 1 si el medidor cae en verde · c del que defiende: 2 o 3 (lo que tapa)
   CR  Atletismo contra tres corredores · DF Invasión y Zombies (oleadas) · destrezas: siempre [ataque, tiempo, pista, defensa], de 1 a 5
   El azar sale de una semilla: todos los navegadores ven el mismo partido. */
(function (root) {
  "use strict";
  const TN = root.TN || (typeof require !== "undefined" ? require("./tenis.js") : null);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  /* azar con semilla: el mismo número para la misma ronda en todas partes */
  function azar(seed, ...k) { let h = 2166136261; const s = String(seed) + "|" + k.join("|"); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  /* ---------- destrezas (efecto suave: comprarlo todo equivale a acertar unos 10 puntos más) ---------- */
  const EQ = [3, 2, 2, 2], TOPE = 5;
  const dz = d => { const a = Array.isArray(d) ? d : d ? Object.values(d) : EQ; return [0, 1, 2, 3].map(i => clamp(Math.round(+a[i]) || 1, 1, TOPE)); };
  const EF = { imp: .04, pista: .06, tiempo: .05, eng0: 3, eng: 1.6, tap: .42, tapD: .01, pasa: .02, verde2: .34, verde3: .22, verdeA: .012, racha: .1, turbo: .02, mega: .04, olfato: .02, seguro: .08, cansa: .06 };
  const conTiempo = (sec, d) => sec * (1 + EF.tiempo * (dz(d)[1] - 1));
  const TIME = [7, 10, 13, 16, 20], ELEGIR = 9000, PAUSA = 4600, TOPE_R = 60, ANIMA = 4700;      // ANIMA: lo que dura la cinemática más larga de la tanda, con margen
  const LV = { fut: { 3: [2, 3, 4], 5: [2, 2, 3, 4, 5] }, bas: [2, 3, 2, 4, 3, 5] };
  const lado = z => z < 2 ? 0 : z === 2 ? 1 : 2;

  const st0 = () => ({ sh: 0, hit: 0, ms: 0, gol: 0, tiros: 0, par: 0, tri: 0 });
  function init(rd, J) {
    const d = [0, 1].map(i => rd.ig ? EQ.slice() : dz((J || [])[i]));
    return { k: rd.k === "bas" ? "bas" : "fut", to: +rd.to || 5, first: rd.first ? 1 : 0, seed: rd.seed || "x", d, g: [0, 0], tl: [[], []], eng: d.map(x => x[3] * EF.eng0), ra: [0, 0], hz: [[], []], hp: [[], []], i: 0, ptr: {}, rq: [], pq: [], win: null, st: [st0(), st0()] };
  }
  /* la ronda que toca: quién ataca, nivel de la pregunta y tiempo */
  function next(s) {
    if (s.win !== null) return null;
    const par = Math.floor(s.i / 2), L = s.k === "fut" ? (LV.fut[s.to] || LV.fut[5]) : LV.bas, level = s.k === "fut" ? (L[par] || 4) : L[par % L.length];
    return { i: s.i, att: (s.i + s.first) % 2, level, key: "d" + level, time: TIME[level - 1], sd: s.k === "fut" && par >= s.to };
  }
  const qIndex = (pool, s, nx) => TN.qIndex(pool, s, nx);
  /* aplica una ronda. E = [respuesta del jugador 0, del jugador 1] → lo que ha pasado */
  function aplica(s, nx, E, qi) {
    const a = nx.att, b = 1 - a, A = E[a] || {}, D = E[b] || {}, R = (...k) => azar(s.seed, s.i, ...k), ev = { i: s.i, att: a, ok: [!!(E[0] || {}).ok, !!(E[1] || {}).ok], how: "", pts: 0 };
    [0, 1].forEach(i => { const e = E[i] || {}, st = s.st[i]; st.sh++; st.ms += e.ms || 0; if (e.ok) { st.hit++; s.eng[i] = Math.min(100, s.eng[i] + s.d[i][3] * EF.eng * (s.k === "bas" ? .5 : 1)); } });
    s.st[a].tiros++;
    const milagro = () => { if (s.eng[b] < 100) return false; s.eng[b] = 0; return true; };
    if (s.k === "fut") {
      ev.z = A.ok ? (A.c != null && A.c >= 0 && A.c <= 4 ? +A.c : Math.floor(R("z") * 5)) : Math.floor(R("n") * 5);
      ev.p = D.ok ? (D.c != null && D.c >= 0 && D.c <= 2 ? +D.c : Math.floor(R("p") * 3)) : (lado(ev.z) + 1 + Math.floor(R("e") * 2)) % 3;
      if (A.ok) s.hz[a].push(lado(ev.z)); if (D.ok) s.hp[b].push(ev.p);      // de aquí aprende la máquina
      if (!A.ok) ev.how = "nubes";
      else if (D.ok && ev.p === lado(ev.z)) { if (R("i") < EF.imp * s.d[a][0]) { ev.how = "imparable"; ev.pts = 1; } else ev.how = "parada"; }
      else if (milagro()) { ev.how = "milagro"; ev.p = lado(ev.z); } else { ev.how = "gol"; ev.pts = 1; }
      s.tl[a].push(ev.pts);
    } else {
      ev.z = +A.c === 3 ? 3 : 2; ev.p = D.ok ? (+D.c === 3 ? 3 : 2) : 0; ev.fuego = s.ra[a] >= 3;
      if (!A.ok) ev.how = "robo";
      else if (milagro()) ev.how = "tapon";
      else if (D.ok && ev.p === ev.z && R("t") < EF.tap + EF.tapD * s.d[b][3] && !(R("x") < EF.pasa * s.d[a][0])) ev.how = "tapon";
      else if (!A.q) ev.how = "aro";
      else { ev.how = "canasta"; ev.pts = ev.z + (ev.fuego ? 1 : 0); if (ev.z === 3) s.st[a].tri++; }
      s.ra[a] = ev.pts ? s.ra[a] + 1 : 0;
    }
    if (ev.pts) { s.g[a] += ev.pts; s.st[a].gol++; } else if (/parada|milagro|tapon/.test(ev.how)) s.st[b].par++;
    ev.g = s.g.slice(); s.i++;
    if (s._pk) { s.ptr[nx.key] = s._pk.pos + 1; s.rq = s.rq.concat(s._pk.qi).slice(-TN.RQ); s._pk = null; }
    if (s.i % 2 === 0) {
      const fin = s.k === "fut" ? s.i >= s.to * 2 : Math.max(...s.g) >= s.to, tope = s.i >= (s.k === "fut" ? s.to * 2 + 20 : TOPE_R);
      if (fin && s.g[0] !== s.g[1]) s.win = s.g[0] > s.g[1] ? 0 : 1; else if (tope) s.win = lider(s);
    }
    return ev;
  }
  /* quién va por delante; si empatan, más aciertos; si también, la semilla */
  const lider = s => s.g[0] !== s.g[1] ? (s.g[0] > s.g[1] ? 0 : 1) : s.st[0].hit !== s.st[1].hit ? (s.st[0].hit > s.st[1].hit ? 0 : 1) : azar(s.seed, "f") < .5 ? 0 : 1;
  /* lo que hace la máquina en una ronda */
  /* La máquina aprende (Alejandro, 28/12: «si tiras al centro siempre, ganas»). Cuenta hacia dónde ha tirado y hacia dónde se ha lanzado su rival, en este partido (lo último pesa más)
     y, en ▶ Solo y deberes, en los anteriores (s.mem = {z, p}); con eso reparte sus probabilidades. Empieza a tercios y nunca pasa del 70 %: siempre puede equivocarse */
  const APRENDE = { easy: .4, med: 1, hard: 2 }, TOPE_A = .7;
  function sabe(lv, H, m) {
    const w = [0, 0, 0], M = (m || []).map(x => +x || 0), T = M.reduce((a, x) => a + x, 0), f = T > 4 ? 4 / T : 1; H.forEach((x, i) => { w[x] += Math.pow(.88, H.length - 1 - i); }); M.forEach((x, i) => { if (i < 3) w[i] += x * f; });
    const k = APRENDE[lv] || 1, v = w.map(x => 1 + k * x), S = v[0] + v[1] + v[2], p = v.map(x => x / S), mx = Math.max(...p), i = p.indexOf(mx); return mx > TOPE_A ? p.map((x, j) => j === i ? TOPE_A : x * (1 - TOPE_A) / (1 - mx)) : p;
  }
  const saca = (p, r) => { let a = 0; r *= p.reduce((x, y) => x + y, 0); for (let i = 0; i < p.length; i++) if ((a += p[i]) > r) return i; return p.length - 1; };
  function botFut(bot, s, nx, quien, r) {
    const o = 1 - quien, m = s.mem || {}; if (nx.att !== quien) return saca(sabe(bot.lv, s.hz[o], m.z), r);      // para: va adonde más tiras
    const q = sabe(bot.lv, s.hp[o], m.p), l = saca(q.map((x, i) => [2, 1, 2][i] * (1 - x)), r); return l === 1 ? 2 : (l ? 3 : 0) + (azar(s.seed, "botz", nx.i, quien) < .5 ? 0 : 1);      // tira: adonde menos te lanzas
  }
  function deBot(bot, s, nx, quien) {
    const ok = TN.botOk(bot, nx.i, nx.level), r = azar(s.seed, "bot", nx.i, quien), at = nx.att === quien;
    return { ok, ms: TN.botMs(bot, nx.i), c: s.k === "fut" ? (bot.ap ? botFut(bot, s, nx, quien, r) : Math.floor(r * (at ? 5 : 3))) : (r < (at ? .6 : .55) ? 2 : 3), q: azar(s.seed, "med", nx.i, quien) < .7 ? 1 : 0, bot: true };
  }
  function replay(m, md, now) {
    md = md || {}; const U = [m.a, m.b], s = init(m.rd, U.map(u => ((md[u] || {}).p || {}).d)), hist = []; let avail = m.at, r = null;
    for (let g = 0; g < 200; g++) {
      const nx = next(s); if (!nx) break; const qi = qIndex(m.rd.pool, s, nx);
      const E = U.map((u, j) => { const tk = m.tk && m.tk[u]; if (u === "bot" || TN.tkOn(tk, nx.i)) { const e = deBot(u === "bot" ? m.bot : tk, s, nx, j); e.at = avail + e.ms + 1200; return e.at <= now ? e : null; } return (md[u] || {})[nx.i] || null; });
      if (!E[0] || !E[1]) { r = { nx, qi, done: [!!E[0], !!E[1]] }; break; }
      const at = Math.max(avail, E[0].at || 0, E[1].at || 0), ev = aplica(s, nx, E, qi);
      /* secuencia (28/12): primero cada uno lee su respuesta (4 s quien falla; quien acierta, 1,5 s) y luego sale la jugada. Sale de los datos: igual en todos los móviles */
      const lee = Math.max(1500, ...E.map(e => e.bot ? 0 : (e.at || at) + (e.ok ? 1500 : 4000) - at)); hist.push({ nx, qi, E, ev, at, avail, lee }); avail = at + (s.k === "fut" ? lee + ANIMA : PAUSA);
      if (s.win === null && m.rd.dl && at > m.rd.dl && s.i % 2 === 0 && s.g[0] !== s.g[1]) { s.win = lider(s); s.lim = true; }
    }
    return Object.assign({ s, hist, i: s.i, avail, nx: null, qi: -1, done: [false, false] }, r || {});
  }
  const RD = { azar, EQ, dz, EF, conTiempo, TIME, ELEGIR, PAUSA, ANIMA, lado, init, next, qIndex, aplica, lider, deBot, sabe, replay, pct: (a, b) => b ? Math.round(100 * a / b) : 0 };

  /* ===== Atletismo contra tres corredores: 10 tramos; acertar es una zancada; en menos de 3 s, turbo ===== */
  const CR = {
    TRAMOS: 10,
    nueva(seed, d, lv) { return { seed, d: dz(d), lv: lv || "med", x: [0, 0, 0, 0], t: [0, 0, 0, 0], fin: [], i: 0, eng: 20 * dz(d)[3], T: 0 }; },
    /* ok, segundos que ha tardado → {de, a, turbo, cae} y los rivales avanzan ese mismo rato */
    paso(s, ok, sec) {
      sec = clamp(sec, 1, 30); const de = s.x.slice(); let turbo = false, cae = false, aguanta = false;
      if (ok) { turbo = sec < 3 + .3 * s.d[0] || azar(s.seed, "t", s.i) < EF.turbo * s.d[0]; s.x[0] += turbo ? 1.3 : 1; } else if (s.eng >= 50) { s.eng -= 50; s.x[0] += .5; aguanta = true; } else cae = true;
      const v = { easy: .085, med: .105, hard: .125 }[s.lv] || .105, dt = sec + (cae ? 2 : 0);
      for (let j = 1; j < 4; j++) if (s.x[j] < CR.TRAMOS) s.x[j] += v * dt * (.72 + .5 * azar(s.seed, "r", s.i, j)) * (1 + .15 * (j - 2));
      s.T += dt; s.i++;
      const lleg = [0, 1, 2, 3].filter(j => s.x[j] >= CR.TRAMOS && !s.fin.includes(j)).sort((a, b) => (s.x[b] - CR.TRAMOS) - (s.x[a] - CR.TRAMOS) || a - b); lleg.forEach(j => { s.fin.push(j); s.t[j] = Math.round((s.T + 2 * azar(s.seed, "c", j)) * 100) / 100; });
      if (s.fin.includes(0)) [1, 2, 3].filter(j => !s.fin.includes(j)).sort((a, b) => s.x[b] - s.x[a]).forEach(j => { s.fin.push(j); s.t[j] = Math.round((s.T + (CR.TRAMOS - s.x[j]) / v) * 100) / 100; });
      s.x = s.x.map(x => Math.min(x, CR.TRAMOS)); return { de, a: s.x.slice(), turbo, cae, aguanta };
    },
    acaba: s => s.fin.includes(0), puesto: s => s.fin.indexOf(0) + 1, level: s => [2, 2, 3, 2, 3, 4, 3, 2, 4, 5][s.i % 10]
  };

  /* ===== Defensa por oleadas (🛸 Invasión, 🧟 Zombies): 3 carriles; el enemigo entra arriba (y = 0) y llega abajo (y = 4) ===== */
  const DF = {
    FILAS: 4, PASO: 3, OLEADAS: [2, 3, 3, 3, 4],
    nueva(seed, d, lv) { d = dz(d); const s = { seed, d, ol: 0, en: [], n: 0, ra: 0, vida: { easy: 4, med: 3, hard: 2 }[lv] || 3, esc: d[3] - 1, i: 0, win: null, muertos: 0 }; DF.oleada(s); return s; },
    oleada(s) { const jefe = s.ol === DF.OLEADAS.length, k = jefe ? 1 : DF.OLEADAS[s.ol]; for (let j = 0; j < k; j++) { const id = s.n++; s.en.push({ id, c: jefe ? 1 : (j + Math.floor(azar(s.seed, "c", s.ol) * 3)) % 3, y: -Math.floor(j / 3), v: jefe ? 3 : azar(s.seed, "v", id) < .1 * s.ol ? 2 : 1, jefe }); } },
    /* acierto: dispara al carril c (al que va primero); 3 seguidos limpian la primera fila de cada carril */
    dispara(s, c) {
      const cola = c => s.en.filter(e => e.c === c).sort((a, b) => b.y - a.y), dan = {}, pega = e => { if (e) dan[e.id] = (dan[e.id] || 0) + 1; };
      if (!cola(c).length) c = s.en.slice().sort((a, b) => b.y - a.y)[0].c; s.ra++; pega(cola(c)[0]);
      const mega = azar(s.seed, "m", s.i) < EF.mega * s.d[0], bomba = s.ra % 3 === 0; if (mega) pega(cola(c)[1] || cola(c)[0]); if (bomba) [0, 1, 2].forEach(k => pega(cola(k)[0]));
      const caen = []; s.en.forEach(e => { e.v -= dan[e.id] || 0; if (e.v <= 0) caen.push(e.id); }); s.en = s.en.filter(e => e.v > 0); s.muertos += caen.length; s.i++;
      const r = { c, dan: Object.keys(dan).map(Number), caen, mega, bomba }; if (s.i % DF.PASO === 0) { r.baja = true; Object.assign(r, DF.llegan(s)); } else DF.sigue(s, r); return r;
    },
    /* fallo (y también cada 3 respuestas): la horda baja una fila; quien llega abajo golpea (primero el escudo, luego la vida) */
    baja(s) { s.ra = 0; s.i++; return DF.llegan(s); },
    llegan(s) { s.en.forEach(e => e.y++); const g = s.en.filter(e => e.y >= DF.FILAS); g.forEach(e => { if (s.esc > 0) s.esc--; else s.vida--; if (e.jefe) e.y = 2; }); s.en = s.en.filter(e => e.y < DF.FILAS); const r = { golpes: g.map(e => e.id) }; if (s.vida <= 0) s.win = false; else DF.sigue(s, r); return r; },
    sigue(s, r) { if (s.en.length || s.win !== null) return; if (s.ol >= DF.OLEADAS.length) { s.win = true; return; } s.ol++; DF.oleada(s); r.nueva = s.ol; },
    level: s => clamp(1 + Math.ceil((s.ol + 1) / 2) + (s.i % 3 === 2 ? 1 : 0), 1, 5)
  };
  root.RD = RD; root.CR = CR; root.DF = DF;
  if (typeof module !== "undefined" && module.exports) module.exports = { RD, CR, DF };
})(typeof window !== "undefined" ? window : globalThis);
