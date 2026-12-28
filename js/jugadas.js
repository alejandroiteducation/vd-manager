/* VD Manager · v0.46 · Parte común de los juegos con jugadas (🏀 y, cuando toque, ⚽). A demanda: V.jugadas().
   Cada alumno contesta a su ritmo. Si acierta, sale una jugada al azar con su cinemática; si falla, ve la respuesta y el fallo. Racha de 3, ataques a compañeros, última pregunta al acabar el tiempo.
   Lo propio de cada juego (tabla, puntos, ataques, dibujo, sonidos) está en su archivo: J.basket = js/basket.js. Para otro juego: su entrada en J, con las mismas funciones, y jg: 1 en GAMES (js/game.js).
   Las respuestas se apuntan como siempre (js/game.js, juegaQ): el informe mide aciertos y fallos, nunca los puntos del juego.
     Marcador del alumno: rooms/{pin}/sc/{uid} = lo de siempre + pj (aspecto) + jg {p: [ataques que esperan: {k, u, n}], n (nº de jugadas), u (última jugada: {n, k, p, o, z, f, at}), tp (tapones ya puestos), at (última respuesta), fb (ha acabado)}
     Ataques: rooms/{pin}/fx/{uid} = {t: "jg", k, n, u, from, at}. Sin reglas nuevas.
   JUGADAS.listo(juego) · alumno(X, el, g) → lo que usa js/game.js en PS.ar · profe(X, g, el, o) y tic(X, g, ahora) → proyector · final(X, g, D) y monta → resultados · elige(el, uid) → chica o chico, en la sala · solo(juego, o) y muestra → ▶ Solo (js/solo.js, js/hw.js) */
window.JUGADAS = (function () {
  "use strict";
  const V = () => window.VDC, B = () => V().B, t = (k, v) => V().t(k, v), esc = s => V().esc(s), $ = id => document.getElementById(id);
  const J = { basket: () => window.BASKET }, de = k => J[k] && J[k]();
  const listo = k => { const D = de(k); return !!(D && D.listo()); }, quieto = () => !!(window.ARC && ARC.quieto()), espera = ms => new Promise(f => setTimeout(f, ms)), RACHA = 3;
  /* textos del dibujo: las claves de la cinemática con el prefijo del juego; si no están, la cinemática pone los suyos en español */
  const tx = (D, k) => { const c = D.pre + k, v = t(c); return v === c ? "" : v; };
  const mezcla = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

  /* ======================= ALUMNO ======================= */
  function alumno(X, el, g) {
    const D = de(g.gm), P = X.PS(), scr = X.scr || $("sPlay"); let e = null, boc = false, vivo = true, cine = false, saltos = 0, sol = false, av = null, avT = 0; const avs = [];
    P.jg = Object.assign({ n: 0 }, P.jg || {}); P.jg.p = Object.values(P.jg.p || {});
    const q0 = X.solo || P.uid, mio = D.mio(q0), yo = D.jugador(mio, P.name, q0), sigue = () => vivo && X.PS() === P && P.g.st === "play";
    if (!X.solo) B().update(`rooms/${P.pin}/sc/${P.uid}`, { pj: JSON.parse(JSON.stringify(mio)) });
    el.className = "jgal"; el.innerHTML = `<div class="jgesc"></div><div class="jgband" aria-live="polite"></div>`; scr.classList.add("jgj"); const sc = el.querySelector(".jgesc");
    const sonido = D.sonidos({ activo: () => X.snd.on, vol: () => X.snd.vol }), prepara = () => sonido("prepara"); document.addEventListener("pointerdown", prepara, { once: true });
    /* el marcador no se adelanta a la canasta: P.ve = los puntos que se ven mientras tanto */
    const revela = () => { if (P.ve != null) { P.ve = null; X.hud(); } }, son = k => { if (D.cuenta.includes(k)) revela(); sonido(k); };
    const abre = () => { if (!sigue() || e) return; sc.classList.remove("carga"); e = D.escena(sc, { t: k => tx(D, k), son, quieto, efectos: D.luz }); e.pon({ yo }); };
    sc.classList.add("carga"); sc.textContent = D.ico; D.carga().then(ok => { if (ok) { sc.textContent = ""; abre(); } }).catch(x => console.warn("jugadas", x));
    /* los que juegan de verdad: quien no ha contestado nada (o no ha llegado) no recibe ataques ni asistencias, mientras haya otros */
    const otros = () => { const L = X.psRank().filter(p => p.uid !== P.uid), M = L.filter(p => p.jg); return M.length ? M : L; }, look = o => o ? D.distinto(yo, D.jugador((((P.S || {})[o.uid]) || {}).pj, o.name || ((P.players || {})[o.uid] || {}).name, o.uid)) : undefined;

    function banda() {
      const b = el.querySelector(".jgband"); if (!b || sol) return; if (!av && avs.length && !cine) { av = avs.shift(); avT = setTimeout(() => { av = null; banda(); }, 3200); }
      if (av) { b._h = ""; b.className = "jgband avis" + (av[1] ? " bien" : ""); if (b.textContent !== av[0]) b.innerHTML = `<b>${esc(av[0])}</b>`; return; } const f = P.str >= RACHA, k = boc ? "boc" : f ? "fuego" : "";
      const h = boc ? `<b>${esc(t("jdBocina"))}</b><span>${esc(t("jdBocinaH"))}</span>` : f ? `<b>${esc(tx(D, "fuego"))}</b><span>${esc(tx(D, "fuegoH"))}</span>` : `<span>${esc(t("jdRacha"))}</span><span class="jgbol" role="img" aria-label="${Math.min(P.str, RACHA)} / ${RACHA}">${[1, 2, 3].map(i => `<i class="${P.str >= i ? "on" : ""}"></i>`).join("")}</span>`;
      if (b._h !== h) { b._h = h; b.innerHTML = h; b.className = "jgband " + k; }
    }
    /* lo que te hacen los demás se dice en la franja, debajo de la cancha: ni encima de la pregunta ni encima de la jugada (si hay una en marcha, espera a que acabe) */
    const dice = (tx, bien) => { avs.push([tx, bien]); banda(); };
    /* la cinemática ocupa toda la pantalla, debajo del marcador */
    const grande = () => { if (scrollY > 0) window.scrollTo(0, 0); scr.style.setProperty("--jgtop", Math.max(60, Math.round((X.cab || $("pTop")).getBoundingClientRect().bottom)) + "px"); cine = true; scr.classList.add("cine"); };
    async function cinema(j) {
      if (!sigue()) return; grande();
      try { if (e) { if (j.tipo !== "fallo" && saltos++ < 3) sc.insertAdjacentHTML("beforeend", `<div class="jgsal">${esc(t("jdSalta"))}</div>`); await e.hace(j); } else await escrita(j); } catch (x) { console.error(x); }
      revela(); cine = false; scr.classList.remove("cine"); sc.querySelectorAll(".jgsal").forEach(x => x.remove()); if (sigue() && e) e.pon({ yo });
    }
    /* sin imágenes todavía (o si no se han podido bajar): la jugada, escrita */
    async function escrita(j) {
      const mal = j.tipo === "fallo"; sc.innerHTML = `<div class="jgtx"><span>${D.ico}</span><b>${esc(tx(D, j.tipo))}</b>${j.pts && !j.recibo ? `<i>+${j.pts}</i>` : ""}${j.recibo ? `<small>${esc(tx(D, j.tipo + "_a").split("{n}").join((j.otro || {}).nombre || ""))}</small>` : ""}</div>`; revela(); await espera(mal ? D.MAL : 1200); if (!e) sc.textContent = D.ico;
    }
    async function cofre(L, k) {
      if (!L.length || !sigue()) return null; const M = mezcla(L), Q = [0, 1, 2].map(i => M[i % M.length]); let i = Math.floor(Math.random() * 3); if (!e) return Q[i];
      grande(); await new Promise(f => requestAnimationFrame(f));
      i = await D.cofres(sc, { nombres: Q.map(o => o.name), t: q => q === "cofre" ? tx(D, "cofre_" + k) : tx(D, q), nota: tx(D, "nota_" + k), son, quieto, limite: 7000 }); cine = false; return sigue() ? Q[i] : null;
    }
    const A = { nombre: P.name, otros, cofre, suma: n => { if (P.ve == null) P.ve = P.score; P.score += n; }, manda: (o, q) => X.sendFx(o.uid, Object.assign({ t: "jg", u: P.uid }, q)), aviso: (k, v, big) => X.feed(k, v, big) };
    const tocaTapon = () => { const T = g0().endAt - g0().startAt, L = D.franjas(g0().id, T / 60000), van = L.filter(x => B().now() >= g0().startAt + x * T).length, ya = Math.max(P.jg.tp || 0, ...Object.values(P.S || {}).map(x => (x && x.jg && x.jg.tp) || 0)); return van > ya && otros().length > 1 ? van : 0; }, g0 = () => P.g;

    async function acierta(ult, racha) {
      const at = P.jg.p.shift(), c = { azar: Math.random(), yo, fuego: racha >= RACHA }; P.jg.at = B().now();
      if (at) { D.sufre(at, A); X.saveMe(); return cinema(Object.assign(c, { tipo: at.k, recibo: true, pts: 0, otro: look({ uid: at.u, name: at.n }) })); }
      const L = otros(), tp = ult ? 0 : tocaTapon(), k = ult ? "bocina" : tp ? "tapon" : D.sortea({ fuego: c.fuego, otros: L.length, max: L.length ? L[0].score || 0 : 0, antes: (P.jg.u || {}).k }); if (tp) P.jg.tp = tp;
      let r = await D.juega(k, A); if (!sigue()) return; if (!r) r = { pts: 0 };
      P.jg.u = { n: ++P.jg.n, k, p: r.pts || 0, o: r.otro ? r.otro.uid : null, z: c.azar, f: c.fuego ? 1 : 0, at: B().now() }; X.saveMe(); X.hud();
      return cinema(Object.assign(c, { tipo: k, pts: r.pts || 0, otro: look(r.otro) }));
    }
    async function falla(q, racha) {
      P.jg.at = B().now(); X.saveMe(); const b = el.querySelector(".jgband"), ve = X.showOf(P.g) === "all"; sol = true; b.className = "jgband sol"; // la respuesta va en su franja, debajo de la cancha y nunca encima; ahí sigue durante el fallo
      b._h = b.innerHTML = (ve ? `<span>${esc(t("jdEra"))}</span><b>${esc(X.rText(q))}</b>` : `<b>✘ ${esc(t("wrong"))}</b>`) + (racha ? `<small>${esc(t("jdPierdes"))}</small>` : ""); if (b.getBoundingClientRect().bottom > innerHeight || b.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
      await espera(D.VER); if (!sigue()) return; scr.style.setProperty("--jgpie", b.offsetHeight + "px"); scr.classList.add("mal"); await cinema({ tipo: "fallo", pts: 0, yo, azar: Math.random() }); scr.classList.remove("mal"); sol = false; banda();
    }
    const acaba = () => { P.jg.fb = 1; P.jg.at = B().now(); P.over = true; X.saveMe(); X.waitMsg(D.ico + " " + t("jdFin"), t("waitResults")); };

    return {
      juega: async (ok, q, racha) => { const ult = boc; if (ult) P.jg.ul = 1; if (ok) await acierta(ult, racha); else await falla(q, racha); if (!sigue()) return; banda(); if (ult) acaba(); },
      /* se ha acabado el tiempo: vale una última pregunta, la que está delante (o la siguiente, si está viendo una jugada) */
      bocina() { if (boc || !sigue()) return; if (P.jg.fb || P.jg.ul) { P.over = true; if (!P.jg.fb) { P.jg.fb = 1; X.saveMe(); }      /* ul: ya contestó la última y recargó durante la jugada */ return X.waitMsg(D.ico + " " + t("jdFin"), t("waitResults")); } boc = true; scr.classList.add("jgboc"); banda(); if (!cine) sonido("bocina"); if (P.q && !P.busy && !P.qT) X.qTimerStart(P.q); },
      limite: () => boc ? 20 : 0, acaba: () => boc && !P.over ? (acaba(), true) : false,                                                  // la última pregunta siempre tiene tiempo: el suyo o 20 s
      fx(o, quien) {
        if (o.t !== "jg") return null; const r = D.recibe(o, quien, P.score); if (r.espera) { P.jg.p.push({ k: r.espera, u: o.u || "", n: quien }); return ""; }
        if (r.suma) { const v = P.ve; P.score = Math.max(0, P.score + r.suma); if (v != null) P.ve = Math.max(0, v + r.suma); } if (r.tx && r.suma) dice(`${D.ico} ${r.tx}`, r.bien); return "";
      },
      estado() { banda(); }, barra: () => "", tras: async () => {}, falla() {},
      /* pantalla final: quién gana lo celebra */
      final(caja, gana) { P.ve = null; scr.classList.remove("jgj", "cine", "mal", "jgboc"); el.style.display = "none"; if (e) e.fin(); e = null; if (!caja || !D.imagenes()) { if (caja) caja.remove(); return; } e = D.escena(caja, { t: k => tx(D, k), quieto }); e.celebra({ yo, gana }); },
      fin() { vivo = false; clearTimeout(avT); if (e) e.fin(); e = null; scr.classList.remove("jgj", "cine", "mal", "jgboc"); document.removeEventListener("pointerdown", prepara); }
    };
  }

  /* ======================= ▶ SOLO =======================
     El mismo partido, sin sala y sin escribir nada: 4 rivales de la máquina, que contestan a su ritmo (al tuyo: el tipo de pregunta no te perjudica) y también roban, hacen falta, taponan y te dan asistencias.
     También en 📝 deberes, 🔗 y 👤 (v0.46-b2). Lo usa js/hw.js en HP.ar e IP.ar: solo(juego, {lv, min, n, quien, scr, q(), libre(), reloj(s)}) → siguiente, juega, limite, over, gana, linea, extra, podio, final, arranca, pausa, sigue, marca, fin
     min: partido con reloj · n: sin reloj, a tantas preguntas (deberes «Libre elección» con «Sin límite», fallo 69): los rivales juegan cuando contestas · quien: de quién es el aspecto al azar */
  const RIV = [["Leo", "chico"], ["Mari", "chica"], ["Noa", "chica"], ["Hugo", "chico"]], NIV = { easy: [1.75, .6], med: [1.25, .75], hard: [.95, .88] };      // [cuánto tardan respecto a ti, aciertos]
  function solo(k, o) {
    const D = de(k), K = window.GM.kit, T = (o.n ? 4 : o.min) * 60000, N = NIV[o.lv] || NIV.med, TU = "yo", quien = o.quien || "solo";
    let id, g, P, R, M = [4000], hechas = 0, paro = 0, S = null, marca = null, reloj = 0;
    /* lo que tardan: lo que tardas tú (tus últimas 6 respuestas) y lo que dura la jugada */
    const rato = b => (Math.max(3500, Math.min(40000, M.slice(-6).reduce((a, x) => a + x, 0) / Math.min(6, M.length))) + 3500) * N[0] * b.r * (.7 + Math.random() * .6);
    function nueva() {
      const now = B().now(); id = "solo" + now; hechas = 0; paro = 0; M = M.slice(-6); g = { id, gm: k, st: "play", startAt: now, endAt: now + T };
      P = { uid: TU, name: t("you"), g, S: {}, players: {}, score: 0, str: 0, ve: null, over: false, jg: {}, get q() { return o.q(); }, get busy() { return !o.libre(); } };
      R = RIV.map(([name, sx], i) => ({ uid: id + i, name, score: 0, str: 0, r: .9 + .2 * RD.azar(id, "r", i), pj: Object.assign(ARC.rival(id + i), { sx }), jg: { n: 0, p: [] } })); R.forEach((b, i) => { P.S[b.uid] = b; b.at = o.n ? Infinity : now + 2500 + rato(b) * (.6 + i * .15); });
    }
    nueva();
    const orden = () => [P, ...R].sort((a, b) => b.score - a.score || (a === P ? -1 : b === P ? 1 : 0)), puesto = () => orden().indexOf(P) + 1;
    const llega = (uid, q, de) => {
      if (uid === TU) { if (S && !P.over) { S.fx(Object.assign({ t: "jg", u: de.uid }, q), de.name); pinta(); } return; }
      const b = R.find(x => x.uid === uid); if (!b) return; const r = D.recibe(q, de.name, b.score); if (r.espera) b.jg.p.push({ k: r.espera, u: de.uid, n: de.name }); if (r.suma) b.score = Math.max(0, b.score + r.suma);
    };
    async function turno(b, ult) {
      if (Math.random() > N[1]) { b.str = 0; return; } const f = b.str++ >= RACHA, at = b.jg.p.shift(), L = orden().filter(x => x !== b), A = { nombre: b.name, otros: () => L, cofre: async Q => Q[Math.floor(Math.random() * Q.length)], suma: n => { b.score += n; }, manda: (x, q) => llega(x.uid, q, b), aviso() {} };
      if (at) return D.sufre(at, A); const F = D.franjas(id, T / 60000), van = F.filter(x => B().now() >= g.startAt + x * T).length, tp = !ult && van > Math.max(P.jg.tp || 0, ...R.map(x => x.jg.tp || 0)); if (tp) b.jg.tp = van;
      const c = ult ? "bocina" : tp ? "tapon" : D.sortea({ fuego: f, otros: L.length, max: L[0].score, antes: b.jg.k }); b.jg.k = c; b.jg.n++; await D.juega(c, A);
    }
    /* el marcador: puesto, puntos y reloj arriba; la clasificación, sobre la cancha */
    const pon = (c, v) => { const x = marca && marca.querySelector(c); if (x && x.textContent !== v) x.textContent = v; };
    function pinta() {
      const q = g.endAt - B().now(); pon("#hClock", o.n ? "❓ " + Math.min(o.n, hechas + (P.over ? 0 : 1)) + "/" + o.n : "⏱ " + reloj_(q)); if (P.ve != null) { pon("#hScore", P.ve + " " + t("pts")); return; }
      pon("#hScore", P.score + " " + t("pts")); pon("#hPos", t("posOf", { n: puesto(), total: R.length + 1 })); const el = A.el && A.el.querySelector(".jgcl"); if (!el) return;
      const h = orden().map((p, i) => `<li${p === P ? ' class="yo"' : ""}><b>${i + 1}</b><span>${esc(p.name)}</span><strong>${p.score}</strong></li>`).join(""); if (el._h !== h) { el._h = h; el.innerHTML = h; }
    }
    const reloj_ = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
    function tic() {
      if (P.over || paro || !S) return; const now = B().now(); if (o.n) { const f = Math.min(1, hechas / Math.max(1, o.n - 1)); g.startAt = now - f * T; g.endAt = g.startAt + T + (f < 1 ? 1000 : 0); }
      if (now >= g.endAt) S.bocina(); else R.forEach(b => { if (now >= b.at) { b.at = o.n ? Infinity : now + rato(b); turno(b); } }); pinta();
    }
    const X = { solo: quien, scr: o.scr, cab: null, PS: () => P, snd: { get on() { return K.SND.on; }, get vol() { return K.SND.vol; } }, hud: pinta, psRank: orden, saveMe() {}, feed() {}, waitMsg() {}, sendFx: (uid, q) => llega(uid, q, P), showOf: () => "all", rText: K.rText, gtoast: K.gtoast, qTimerStart: () => { if (!o.n) o.reloj(20); } };
    const A = {
      jg: 1, over: false, el: null, W: 0, L: 0,
      monta(el, cab) { A.fin(); A.el = el; window.scrollTo(0, 0); X.cab = marca = cab; S = alumno(X, el, g); el.insertAdjacentHTML("beforeend", `<ol class="jgcl"></ol>`); reloj = setInterval(tic, 250); S.estado(); tic(); },
      siguiente() { if (P.over && !A.over) { A.over = true; R.forEach(b => { if (Math.random() < N[1]) b.score += D.PTS.bocina; }); } return -1; },
      limite: () => S && !o.n ? S.limite() : 0,
      async juega(ok, q, racha, str, ms) {
        if (!S) return; M.push(ms); P.str = str; const ult = o.n && hechas >= o.n - 1; hechas++; if (o.n && !ult) { const now = B().now(); R.forEach(b => { if (Math.random() < 1 / (N[0] * b.r)) b.at = now + 400 + Math.random() * 5000; }); }
        await S.juega(ok, q, racha); pinta();
      },
      /* mientras hay una ventana encima (objetivo conseguido), el partido espera */
      pausa() { if (!paro) paro = B().now(); }, sigue() { if (!paro) return; const d = B().now() - paro; paro = 0; g.startAt += d; g.endAt += d; R.forEach(b => { b.at += d; }); },
      marca(el) { marca = X.cab = el; pinta(); }, gana: () => puesto() === 1, linea: () => t("posOf", { n: puesto(), total: R.length + 1 }) + " · " + P.score + " " + t("pts"),
      extra: () => `<div class="jgesc jgfin" id="jgSoPod"></div><ol class="jgrk jgrs">${orden().map((p, i) => `<li class="p${i + 1}${p === P ? " yo" : ""}"><b>${i + 1}</b><span>${esc(p.name)}</span><strong>${p.score}</strong></li>`).join("")}</ol>`,
      podio() { const c = $("jgSoPod"), L = orden().slice(0, 3), mio = D.mio(quien); if (!c) return; D.carga().then(ok => { if (!ok) return c.remove(); if (c.isConnected) D.escena(c, { quieto, t: x => tx(D, x) }).podio(L.map(p => ({ jugador: D.jugador(p === P ? mio : p.pj, p.name, p === P ? quien : p.uid), pts: p.score }))); }); },
      /* el final en deberes y 👤, como en los demás juegos (js/juegos.js): resultado, monedas y otro partido */
      async final(caja, otra) {
        const g1 = A.gana(); if (g1) A.W++; else A.L++; A.fin(); if (A.el) { A.el.className = ""; A.el.innerHTML = ""; } if (g1) { K.confetti(); K.sfx("win"); } const pide = g1 ? 10 : 3, n = await JUG.premia(pide); if (!caja.isConnected) return;
        caja.innerHTML = `<div class="center arfin"><h1>${g1 ? "🏆 " + esc(t("youWon")) : "👏 " + esc(t("arCasi"))}</h1><p class="arres"><b>${esc(A.linea())}</b></p>${A.extra()}${n ? `<p class="argan">+${n} 🪙</p>` : JUG._.sid ? `<p class="muted">${esc(t("arTopeSem", { n: JUG.TOPE }))}</p>` : ""}<p class="muted">${esc(t("hwTnRec", { w: A.W, l: A.L }))}</p><div class="row c"><button class="btn acc big" id="hwTnNew">${D.ico} ${esc(t("arOtra"))} ➜</button></div></div>`;
        A.podio(); window.scrollTo(0, 0); const b = caja.querySelector("#hwTnNew"); b.onclick = () => { b.disabled = true; A.arranca(); otra(); }; setTimeout(() => { try { b.focus({ preventScroll: true }); } catch (e) {} }, 50);
      },
      arranca() { A.fin(); A.over = false; nueva(); },
      fin() { clearInterval(reloj); if (S) S.fin(); S = null; }
    };
    return A;
  }
  /* el marcador de ▶ Solo, deberes y 👤: salir · puesto · puntos · reloj · lo de cada sitio (der). Se hace una vez y luego solo cambian los textos */
  function barra(cab, o) {
    let b = cab.querySelector(".jgso"); if (!b) { cab.innerHTML = `<div id="hud" class="jgso"><button class="btn small" id="${o.id || "hwExit"}" aria-label="${esc(o.tit)}" title="${esc(o.tit)}">${o.ico || "←"}</button><span id="hPos"></span><span id="hScore"></span><span id="hClock"></span><span class="jgder"></span></div>`; b = cab.querySelector(".jgso"); b.querySelector("button").onclick = o.sale; }
    const d = b.querySelector(".jgder"); if (d._h !== o.der) { d._h = o.der; d.innerHTML = o.der; if (o.alDer) o.alDer(d); }
  }
  /* antes del primer partido en deberes y 👤: chica o chico, y el reloj no empieza hasta que se pulsa */
  const previa = (caja, k, o) => new Promise(ok => {
    caja.innerHTML = `<div class="card center jgpv"><h1>${de(k).ico} ${esc(o.tit)}</h1><p>${esc(t("jdPrevia"))}</p><div class="jgpj"></div><div class="row c"><button class="btn acc big" id="jgGo">▶ ${esc(t("jdEmpieza"))}</button></div></div>`;
    elige(caja.querySelector(".jgpj"), k, o.quien || "solo", ""); const b = caja.querySelector("#jgGo"); b.onclick = () => { b.disabled = true; ok(); }; try { b.focus({ preventScroll: true }); } catch (e) {}
  });
  /* la cancha de muestra, en la ficha del juego */
  function muestra(k, el) { const D = de(k); let e = null, vivo = true; const pon = () => { if (e) e.pon({ yo: D.jugador(D.mio("solo"), "", "solo") }); }; D.carga().then(ok => { if (ok && vivo && el.isConnected) { e = D.escena(el, { quieto, t: x => tx(D, x) }); pon(); } }); return { pon, fin() { vivo = false; if (e) e.fin(); e = null; } }; }

  /* ======================= PROYECTOR ======================= */
  const PR = {}, FILAS = 9;
  const cierra = () => { if (PR.e) PR.e.fin(); PR.e = null; PR.gid = ""; };
  const jugadorDe = (X, D, uid) => { const s = (X.R().sc || {})[uid] || {}; return D.jugador(s.pj, X.pName(uid), uid); };
  const terminado = (X, uid) => !!(((X.R().sc || {})[uid] || {}).jg || {}).fb;
  /* a quién se espera al final: a quien ha contestado algo en el último minuto; a los demás (han cerrado, no están o llevan rato con la misma), solo 10 s */
  const faltan = (X, g) => X.curPlayers().filter(p => { const j = ((X.R().sc || {})[p.uid] || {}).jg; return j && !j.fb && ((j.at || 0) > g.endAt - 60000 - (g.pzT || 0) || B().now() < g.endAt + 10000); }).length;
  function tope(g) { const m = g.tov != null ? g.tov : Math.max(0, ...(g.qs || []).map(q => +(q && q.tm) || 0)) || g.timer || 0; return Math.min(90, m || 20) * 1000 + 17000; }      // la pregunta más larga, con lo que tarda la jugada
  function profe(X, g, el, o) {
    const D = de(g.gm); let R = el.querySelector(".jgpr");
    if (!R || PR.gid !== g.id || PR.len !== V().lang()) {      // len: al cambiar de idioma se rehace
      cierra(); Object.assign(PR, { gid: g.id, len: V().lang(), e: null, vis: {}, cola: [], an: false, u: null, pos: {}, antes: {}, posT: 0 }); const son = D.sonidos({ activo: () => X.snd.on, vol: () => X.snd.vol }); son("prepara");
      el.innerHTML = `<div class="jgpr"><div class="jgcab"><b>${D.ico} ${esc(t("eng_" + g.gm))}</b><span id="bigClock"></span><span class="jgn"></span></div><div class="jgcue"><ol class="jgrk"></ol><div class="jgmar"><div class="jgesc carga">${D.ico}</div><div class="jgavi"></div></div></div><div class="jgtic" aria-live="off"></div></div>
        <div class="row jgbt"><details class="jgtod"><summary>👥 ${esc(t("jdTodos"))}</summary><div class="jgtl"></div></details><span class="sp"></span><button class="btn bad" id="jgEnd">🏁 ${esc(t("endNow"))}</button></div>`;
      R = el.querySelector(".jgpr"); el.querySelector("#jgEnd").onclick = o.termina;
      const esce = R.querySelector(".jgesc"), id = g.id; D.carga().then(ok => { if (!ok || PR.gid !== id || !esce.isConnected) return; esce.classList.remove("carga"); esce.textContent = "";
        /* en el proyector las frases van con los dos nombres: «LEO le roba el balón a MARI» */
        PR.e = D.escena(esce, { son, quieto, efectos: () => true, t: k => { const u = PR.u, a = u ? X.pName(u.uid) : ""; if (u && k === "tu") return a; if (u && /_h$/.test(k)) { const c = D.pre + k.slice(0, -2) + "_p", v = t(c, { a }); if (v !== c) return v; } return tx(D, k); } }); reposo(X, D); saca(X, g, D); });
    }
    const L = X.rankOf(g, X.curPlayers()), now = B().now(); R.querySelector(".jgn").textContent = t(L.length === 1 ? "jdJug1" : "jdJug", { n: L.length });
    if (now - PR.posT > 9000) { PR.posT = now; PR.antes = PR.pos; PR.pos = {}; L.forEach((p, i) => { PR.pos[p.uid] = i; }); }
    const flecha = (p, i) => { const a = PR.antes[p.uid]; return a == null || a === i ? `<i class="ig">–</i>` : a > i ? `<i class="up">▲</i>` : `<i class="dn">▼</i>`; }, fila = (p, i) => `<li class="p${i + 1}"><b>${i + 1}</b><span>${esc(p.name)}</span>${(p.str || 0) >= RACHA ? `<em title="${esc(tx(D, "fuego"))}">🔥</em>` : ""}${flecha(p, i)}<strong>${p.score || 0}</strong></li>`;
    const h = L.slice(0, FILAS).map(fila).join("") || `<li class="vac">${esc(t("roomWaiting"))}</li>`, rk = R.querySelector(".jgrk"); if (rk._h !== h) { rk._h = h; rk.innerHTML = h; }
    const h2 = L.map((p, i) => `<span class="jgch"><b>${i + 1}.º</b> ${esc(p.name)} · ${p.score || 0}<button class="btn icon small" data-pm="${esc(p.uid)}" aria-label="${esc(t("actionsFor", { name: p.name }))}">⋯</button></span>`).join(""), tl = el.querySelector(".jgtl"); if (tl._h !== h2) { tl._h = h2; tl.innerHTML = h2; }
    const T = Object.values(X.R().feed || {}).filter(x => x && x.t > now - 45000).sort((a, b) => b.t - a.t).slice(0, 3).map(x => X.feedTxt(x)).join("  •  "), tk = R.querySelector(".jgtic"); if (tk.textContent !== T) tk.textContent = T;
    /* jugadas nuevas: entran en la cola y se enseña la más vistosa de los últimos segundos */
    L.forEach((p, i) => { const u = (((X.R().sc || {})[p.uid] || {}).jg || {}).u; if (!u) return; const v = PR.vis[p.uid]; PR.vis[p.uid] = u.n; if (v === u.n || now - u.at > 5000) return; PR.cola.push(Object.assign({ uid: p.uid, w: (D.peso[u.k] || 0) + (i < 3 ? 1 : 0) + (u.f ? 1 : 0) }, u)); });
    saca(X, g, D);
  }
  const reposo = (X, D) => { if (!PR.e) return; const L = X.rankOf(X.G(), X.curPlayers()); if (L.length) PR.e.pon({ yo: jugadorDe(X, D, L[0].uid) }); };
  function saca(X, g, D) {
    if (PR.an || !PR.e || PR.gid !== g.id) return; const now = B().now(); PR.cola = PR.cola.filter(u => now - u.at < 5000).sort((a, b) => b.w - a.w || b.at - a.at); const u = PR.cola.shift(); if (!u) return;
    const yo = jugadorDe(X, D, u.uid), otro = u.o ? D.distinto(yo, jugadorDe(X, D, u.o)) : undefined, R = document.querySelector(".jgpr"); PR.an = true; PR.u = u; if (R) R.classList.toggle("grande", u.k === "tapon");      // el tapón, a toda la clase: ocupa todo el proyector
    const fin = () => { if (PR.gid !== g.id) return; PR.u = null; if (R) R.classList.remove("grande"); reposo(X, D); setTimeout(() => { PR.an = false; if (PR.gid === g.id) saca(X, g, D); }, 500); };
    PR.e.hace({ tipo: u.k, pts: u.p, yo, otro, azar: u.z, fuego: !!u.f }).then(fin, x => { console.error(x); fin(); });
  }
  /* cada 250 ms → true cuando el partido ha terminado de verdad: todos han contestado la última, o no se espera más */
  function tic(X, g, now) {
    const R = document.querySelector(".jgpr"), q = g.endAt - now, ck = $("bigClock"), n = q > 0 ? 0 : faltan(X, g); if (ck) { ck.textContent = X.fmt(q); ck.classList.toggle("ult", q <= 10000); }
    if (q > 0) return false; const a = R && R.querySelector(".jgavi"); if (a) { const h = `<b>${esc(t("jdBocina"))}</b>${n ? `<span>${esc(t(n === 1 ? "jdFaltan1" : "jdFaltan", { n }))}</span>` : ""}`; if (a._h !== h) { a._h = h; a.innerHTML = h; a.classList.add("on"); } }
    return -q >= 1500 && (n === 0 || -q >= tope(g));
  }

  /* ---------- resultados: podio, los demás, % de la clase y lo más fallado. Los puntos, por un lado; los aciertos, por otro ---------- */
  function final(X, g, D0) {
    const L = D0.list, c = L.reduce((a, p) => a + (p.cor || 0), 0), n = L.reduce((a, p) => a + (p.cor || 0) + (p.wr || 0), 0);
    return `<div class="jgpr jgres"><div class="jgcue"><div class="jgmar"><div class="jgesc" id="jgPod"></div>${L.length ? `<div class="jggana">${esc(t("jdGana", { name: L[0].name }))}</div>` : ""}</div><div class="jgfd">${L.length > 3 ? `<ol class="jgrk" start="4">${L.slice(3, 9).map((p, i) => `<li><b>${i + 4}</b><span>${esc(p.name)}</span><strong>${p.score || 0}</strong></li>`).join("")}</ol>` : ""}
      <div class="jgcla"><p><b>${n ? Math.round(100 * c / n) : 0} %</b> ${esc(t("jdClase"))}</p>${D0.hard.length ? `<h4>${esc(t("jdFalladas"))}</h4><ul>${D0.hard.slice(0, 3).map(x => `<li>${esc(x.w)}</li>`).join("")}</ul>` : `<p>${esc(t("noFailsAll"))}</p>`}</div></div></div></div>`;
  }
  function monta(X, g, D0) {
    cierra(); const D = de(g.gm), c = $("jgPod"), L = D0.list.slice(0, 3); if (!c || !L.length) return; c.classList.add("carga"); c.textContent = D.ico;
    D.carga().then(ok => { if (!ok || !c.isConnected) return; c.classList.remove("carga"); c.textContent = ""; PR.e = D.escena(c, { quieto, t: k => tx(D, k) }); PR.e.podio(L.map(p => ({ jugador: jugadorDe(X, D, p.uid), pts: p.score || 0 }))); });
  }

  /* ---------- en la sala, mientras se espera: con quién juega ---------- */
  function elige(c, k, uid, nombre, tras) {
    const D = de(k); if (!c || !D) return; const pinta = () => { const s = D.miSexo(uid); c.className = "jgsx"; c.innerHTML = `<p>${esc(t("jdCon"))}</p><div role="group" aria-label="${esc(t("jdCon"))}">${["chica", "chico"].map(x => `<button type="button" data-jgsx="${x}" aria-pressed="${s === x}" class="${s === x ? "on" : ""}"><canvas width="150" height="250" aria-hidden="true"></canvas><b>${esc(t("jd_" + x))}</b></button>`).join("")}</div><label><input type="checkbox" data-jgluz ${D.luz() ? "checked" : ""}> ${esc(t("jdLuz"))}</label>`; c.querySelector("[data-jgluz]").onchange = e => D.ponLuz(e.target.checked);
      c.querySelectorAll("[data-jgsx]").forEach(b => { b.onclick = () => { D.eligeSexo(b.dataset.jgsx); pinta(); if (tras) tras(); const n = c.querySelector(`[data-jgsx=${b.dataset.jgsx}]`); if (n) n.focus({ preventScroll: true }); }; if (D.imagenes()) D.retrato(b.querySelector("canvas"), D.jugador(Object.assign(D.mio(uid), { sx: b.dataset.jgsx }), nombre, uid)); }); };
    pinta(); if (!D.imagenes()) D.carga().then(ok => { if (ok && c.isConnected) pinta(); });
  }
  return { listo, alumno, solo, muestra, barra, previa, profe, tic, final, monta, elige, cierra, terminado, J };
})();
