/* VD Manager · v0.46 · Parte común de los juegos con jugadas: 🏀 Baloncesto y ⚽ Fútbol. A demanda: V.jugadas(juego).
   Cada alumno contesta a su ritmo. Pantallas (js/sec-jugadas.js): pregunta → respuesta en la misma pantalla → jugada sola, a pantalla entera → pregunta. Los puntos cambian al acabar la jugada.
   Lo propio de cada juego (tabla, puntos, ataques, dibujo, sonidos) está en su archivo: J.basket = js/basket.js, J.gol = js/futbol.js. Para otro juego: su entrada en J, con las mismas funciones, y jg: 1 en GAMES (js/game.js).
       🏀 si aciertas, D.sortea y D.juega; si fallas, siempre «fallo», y los ataques esperan a tu próximo acierto · ⚽ D.plan y D.aplica deciden también al fallar (puntos que se restan, tarjetas, VAR, protesta)
   Las respuestas se apuntan como siempre (js/game.js, juegaQ): el informe mide aciertos y fallos, nunca los puntos del juego.
     Marcador del alumno: rooms/{pin}/sc/{uid} = lo de siempre + pj (aspecto) + jg {p: [ataques que esperan: {k, u, n}], n (nº de jugadas), u (última jugada: {n, k, p, o, z, f, at, c, r}), tp (tapones ya puestos), at (última respuesta), fb (ha acabado)}
       ⚽ además: am (amarillas, 0 o 1), mal (fallos seguidos), pr (puede protestar: "falta" o "fuera"), vr (el VAR espera: {c, y, am, q}), ug (últimos goles)
     Ataques: rooms/{pin}/fx/{uid} = {t: "jg", k, n, u, from, at}. Sin reglas nuevas.
   JUGADAS.listo(juego) · alumno(X, el, g) → lo que usa js/game.js en PS.ar · profe(X, g, el, o) y tic(X, g, ahora) → proyector · final(X, g, D) y monta → podio · elige(el, uid) → chica o chico, en la sala · solo(juego, o) y muestra → ▶ Solo (js/solo.js, js/hw.js) */
window.JUGADAS = (function () {
  "use strict";
  const V = () => window.VDC, B = () => V().B, t = (k, v) => V().t(k, v), esc = s => V().esc(s), $ = id => document.getElementById(id);
  const J = { basket: () => window.BASKET, gol: () => window.FUTBOL };
  const de = k => { const D = J[k] && J[k](); if (D && !D.mio && window.SECJ) Object.assign(D, SECJ.ASP); return D; };      // el aspecto (mio, jugador, distinto…), común: js/sec-jugadas.js
  const listo = k => { const D = de(k); return !!(D && D.listo() && window.SECJ); }, quieto = () => !!(window.ARC && ARC.quieto()), espera = ms => new Promise(f => setTimeout(f, ms)), RACHA = 3;
  /* textos del dibujo: las claves de la cinemática con el prefijo del juego; si no están, la cinemática pone los suyos en español */
  const tx = (D, k) => { const c = D.pre + k, v = t(c); return v === c ? "" : v; };
  const mezcla = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

  /* ======================= COFRES =======================
     Tres, encima de la escena. op: { nombres: [a, b, c], t, son, quieto, limite (ms; si no elige, uno al azar), nota (frase debajo del título), im (la imagen) } → el que se abre (0, 1 o 2) */
  function cofres(el, op) {
    const son = k => { if (op.son) op.son(k); }, q = !!(op.quieto && op.quieto()), w = el.clientWidth || 390, h = el.clientHeight || 844, ancha = w > h * 1.05, letra = Math.min(w * .1, h * .1), im = op.im;
    const capa = document.createElement("div"), titulo = document.createElement("div"), fila = document.createElement("div");
    capa.style.cssText = "position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:" + letra * .9 + "px;background:rgba(8,10,24,.8);font-family:Bungee,Impact,sans-serif"; titulo.style.cssText = "color:#fff;text-align:center;line-height:1.05;text-shadow:0 .08em 0 #C8202F;font-size:" + letra + "px"; titulo.textContent = op.t("cofre");
    fila.style.cssText = "display:flex;justify-content:center;align-items:flex-end;gap:" + (ancha ? 4 : 2) + "%;width:100%;padding:0 2%"; const mueve = (e, P, ms) => { if (!q && e.animate) e.animate(P, { duration: ms, easing: "ease-out" }); }, esp = ms => espera(q ? ms * .5 : ms);
    return new Promise(ok => {
      const L = [0, 1, 2].map(i => {
        const b = document.createElement("button"), cv = document.createElement("canvas"), n = document.createElement("span"); cv.width = 352; cv.height = 400; const x = cv.getContext("2d");
        const pinta = ab => { x.clearRect(0, 0, 352, 400); if (!im) { x.fillStyle = "#C8202F"; x.fillRect(20, ab ? 60 : 160, 312, 230); return; } const z = im.naturalWidth / 1536, R = ab ? [798, 126, 670, 766] : [54, 324, 676, 568]; x.drawImage(im, R[0] * z, R[1] * z, R[2] * z, R[3] * z, 176 - R[2] / 4, 392 - R[3] / 2, R[2] / 2, R[3] / 2); };
        b.type = "button"; b.setAttribute("aria-label", op.t("cofre_n").split("{n}").join(i + 1)); b.style.cssText = "all:unset;box-sizing:border-box;cursor:pointer;width:" + (ancha ? "min(22%," + h * .42 + "px)" : "31%") + ";display:flex;flex-direction:column;align-items:center;border-radius:12px";
        b.addEventListener("focus", () => { if (b.matches(":focus-visible")) b.style.outline = "4px solid #FFD23F"; }); b.addEventListener("blur", () => { b.style.outline = ""; }); cv.style.cssText = "display:block;width:100%"; cv.setAttribute("aria-hidden", "true");
        n.style.cssText = "min-height:1.3em;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:0;color:#fff;text-shadow:0 2px 0 #0A1020;font-size:" + letra * .46 + "px"; n.textContent = String((op.nombres || [])[i] || ""); b.append(cv, n); pinta(false); fila.append(b);
        if (!q && cv.animate) cv.animate([{ transform: "translateY(0)" }, { transform: "translateY(-5%)" }, { transform: "translateY(0)" }], { duration: 1100, delay: i * 160, iterations: Infinity, easing: "ease-in-out" }); b.addEventListener("click", () => abre(i)); return { b, c: cv, n, pinta };
      });
      let hecho = false;
      const abre = async i => {
        if (hecho) return; hecho = true; L.forEach(k => { k.b.style.cursor = "default"; k.b.setAttribute("aria-disabled", "true"); if (k.c.getAnimations) k.c.getAnimations().forEach(a => a.cancel()); }); const m = L[i];
        mueve(m.c, [0, -7, 7, -7, 0].map(g => ({ transform: `rotate(${g}deg)` })), 260); await esp(260); son("cofre"); m.pinta(true); m.n.style.opacity = 1; m.n.style.color = "#FFD23F"; m.n.setAttribute("role", "status");
        mueve(m.c, [{ transform: "scale(1.3)" }, { transform: "scale(1)" }], 260); mueve(m.n, [{ transform: "scale(0)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], 300); await esp(700);
        L.forEach((k, z) => { if (z === i) return; k.pinta(true); k.n.style.opacity = .75; k.c.style.filter = "brightness(.45) saturate(.7)"; }); await esp(1100); capa.remove(); ok(i);      // se ve quién había en los otros dos
      };
      if (op.nota) { const n = document.createElement("div"); n.style.cssText = "color:#fff;text-align:center;max-width:92%;line-height:1.3;margin-top:-" + letra * .6 + "px;font:600 " + Math.max(16, letra * .44) + "px/1.3 var(--letra,sans-serif)"; n.textContent = op.nota; capa.append(titulo, n, fila); } else capa.append(titulo, fila);
      capa.addEventListener("pointerdown", e => e.stopPropagation()); el.append(capa); if (op.limite) setTimeout(() => { if (capa.isConnected) abre(Math.floor(Math.random() * 3)); }, op.limite);
    });
  }

  /* ======================= ALUMNO ======================= */
  function alumno(X, el, g) {
    const D = de(g.gm), P = X.PS(), scr = X.scr || $("sPlay"); let e = null, boc = false, vivo = true, cine = false, saltos = 0, av = null, avT = 0, T = null; const avs = [];
    P.jg = Object.assign({ n: 0 }, P.jg || {}); P.jg.p = Object.values(P.jg.p || {}); if (P.jg.ug) P.jg.ug = Object.values(P.jg.ug);
    const q0 = X.solo || P.uid, mio = D.mio(q0), yo = D.jugador(mio, P.name, q0), sigue = () => vivo && X.PS() === P && P.g.st === "play";
    if (!X.solo) B().update(`rooms/${P.pin}/sc/${P.uid}`, { pj: JSON.parse(JSON.stringify(mio)) });
    el.className = "jgal"; el.innerHTML = `<div class="jgband" aria-live="polite"></div><div class="jgesc"></div>`; scr.classList.add("jgj"); const sc = el.querySelector(".jgesc");
    const sonido = D.sonidos({ activo: () => X.snd.on, vol: () => X.snd.vol }), prepara = () => sonido("prepara"); document.addEventListener("pointerdown", prepara, { once: true });
    /* P.ve = los puntos que se ven mientras dura la jugada: el marcador no se adelanta */
    const revela = () => { if (P.ve != null) { P.ve = null; X.hud(); } }, tapa = () => scr.style.setProperty("--jgtop", Math.max(60, Math.round((X.cab || $("pTop")).getBoundingClientRect().bottom)) + "px");
    const abre = () => { if (sigue() && !e) { tapa(); e = D.escena(sc, { t: k => tx(D, k), son: sonido, quieto, efectos: D.luz }); } };
    D.carga().then(ok => { if (ok) abre(); }).catch(x => console.warn("jugadas", x));
    /* los que juegan de verdad: quien no ha contestado nada (o no ha llegado) no recibe ataques ni asistencias, mientras haya otros */
    const otros = () => { const L = X.psRank().filter(p => p.uid !== P.uid), M = L.filter(p => p.jg); return M.length ? M : L; }, look = o => o ? D.distinto(yo, D.jugador((((P.S || {})[o.uid]) || {}).pj, o.name || ((P.players || {})[o.uid] || {}).name, o.uid)) : undefined;

    function banda() {
      const b = el.querySelector(".jgband"); if (!b) return; if (!av && avs.length && !cine) { av = avs.shift(); avT = setTimeout(() => { av = null; banda(); }, 3200); }
      if (av) { b._h = ""; b.className = "jgband avis" + (av[1] ? " bien" : ""); if (b.textContent !== av[0]) b.innerHTML = `<b>${esc(av[0])}</b>`; return; }
      const f = P.str >= RACHA, z = D.franja ? D.franja(P.jg, P.str) : null, k = boc ? "boc" : z && z.cls ? z.cls : f ? "fuego" : "", dos = (a, c) => `<b>${esc(a)}</b><span>${esc(c)}</span>`;
      const h = (boc ? dos(tx(D, "ult") || t("jdBocina"), z && z.var ? z.h : t("jdBocinaH")) : z && z.t ? dos(z.t, z.h) : f ? dos(tx(D, "fuego"), tx(D, "fuegoH")) : `<span>${esc(t("jdRacha"))}</span><span class="jgbol" role="img" aria-label="${Math.min(P.str, RACHA)} / ${RACHA}">${[1, 2, 3].map(i => `<i class="${P.str >= i ? "on" : ""}"></i>`).join("")}</span>`) + (z && z.ico ? `<em class="jgico" title="${esc(z.ico[1])}" role="img" aria-label="${esc(z.ico[1])}">${z.ico[0]}</em>` : "");
      if (b._h !== h) { b._h = h; b.innerHTML = h; b.className = "jgband " + k; }
    }
    /* lo que te hacen los demás se dice en la franja, encima de la pregunta (si hay una jugada en marcha, espera a que acabe) */
    const dice = (tx, bien) => { avs.push([tx, bien]); banda(); };
    /* la jugada ocupa toda la pantalla, debajo del marcador */
    const grande = () => { if (scrollY > 0) window.scrollTo(0, 0); tapa(); cine = true; scr.classList.add("cine"); }, chica = () => { cine = false; scr.classList.remove("cine"); };
    /* baja y colorea lo que hace falta mientras se lee la respuesta (⚽); con 7 s sin conseguirlo, la jugada va escrita */
    const lista = j => { if (!e || !e.prepara) return Promise.resolve(true); if (!T || T.j !== j) T = { j, p: e.prepara(j).then(x => !!x, x => { console.warn("jugadas", x); return false; }) }; return Promise.race([T.p, espera(7000).then(() => false)]); };
    /* bien: si la respuesta era correcta. Se ve durante toda la jugada: un acierto puede acabar en robo o tapón, y no debe parecer un fallo (Alejandro, 28/12) */
    let conP = false;      // v0.46-b5.1: bien escrita, pero con pista: tampoco aquí es un fallo
    const veo = (j, bien) => { sc.querySelectorAll(".jgveo").forEach(x => x.remove()); if (bien != null) sc.insertAdjacentHTML("beforeend", `<div class="jgveo${bien ? "" : conP ? " pis" : " mal"}">${bien ? "✔" : conP ? "💡" : "✘"} ${esc(t(!bien ? conP ? "auPista" : "sqFallaste" : j.recibo || (j.pts || 0) < 0 ? "sqAciertaPero" : "sqAcertaste"))}</div>`); };
    async function cinema(j, fijo, bien) {
      if (!sigue()) return; grande(); veo(j, bien); let hecho = false; const salta = () => { if (e && e.salta) e.salta(); }, tecla = x => { if ((x.key === " " || x.key === "Enter") && !x.repeat) { x.preventDefault(); salta(); } };
      try { if (e && await lista(j) && sigue()) { if (!fijo) { if (saltos++ < 3) sc.insertAdjacentHTML("beforeend", `<div class="jgsal">${esc(t("jdSalta"))}</div>`); if (e.salta) { sc.addEventListener("click", salta); document.addEventListener("keydown", tecla); } } hecho = true; await e.hace(j); } } catch (x) { console.error(x); }
      sc.removeEventListener("click", salta); document.removeEventListener("keydown", tecla); if (!hecho && sigue()) await escrita(j); revela(); chica(); sc.querySelectorAll(".jgsal,.jgveo").forEach(x => x.remove());
    }
    /* sin imágenes (o si no se han podido bajar): la jugada, escrita */
    async function escrita(j) {
      const d = document.createElement("div"), n = (j.otro || {}).nombre || "", gol = !!D.esGol && D.esGol(j.tipo), f = tx(D, gol ? j.tipo : (j.recibo ? j.tipo + "_a" : "f_" + j.tipo)).split("{n}").join(n).split("{p}").join(j.robo != null ? j.robo : Math.abs(j.pts || 0)); d.className = "jgtx";
      d.innerHTML = `<span>${D.ico}</span><b>${esc(tx(D, gol ? "gol" : j.tipo.startsWith("asis") && j.tipo !== "asistencia" ? "asistencia" : j.tipo))}</b>${j.pts && !j.recibo ? `<i>${j.pts > 0 ? "+" : "−"}${Math.abs(j.pts)}</i>` : ""}${f ? `<small>${esc(f)}</small>` : ""}`; sc.append(d); await espera(j.tipo === "fallo" ? D.MAL : 1500); d.remove();
    }
    async function cofre(L, k) {
      if (!L.length || !sigue()) return null; const M = mezcla(L), Q = [0, 1, 2].map(i => M[i % M.length]); let i = Math.floor(Math.random() * 3); if (!e) return Q[i];
      grande(); sc.classList.add("cofr"); await new Promise(f => requestAnimationFrame(f));
      i = await cofres(sc, { nombres: Q.map(o => o.name), t: q => q === "cofre" ? tx(D, "cofre_" + k) : tx(D, q), nota: tx(D, "nota_" + k), im: D.cofre(), son: sonido, quieto, limite: 7000 }); sc.classList.remove("cofr"); chica(); return sigue() ? Q[i] : null;
    }
    const A = { nombre: P.name, otros, cofre, suma: n => { const a = P.score || 0; if (P.ve == null) P.ve = a; P.score = Math.max(0, a + n); return P.score - a; }, manda: (o, q) => X.sendFx(o.uid, Object.assign({ t: "jg", u: P.uid }, q)), aviso: (k, v, big) => X.feed(k, v, big) };
    const g0 = () => P.g, tocaTapon = () => { const T = g0().endAt - g0().startAt, L = D.franjas(g0().id, T / 60000), van = L.filter(x => B().now() >= g0().startAt + x * T).length, ya = Math.max(P.jg.tp || 0, ...Object.values(P.S || {}).map(x => (x && x.jg && x.jg.tp) || 0)); return van > ya && otros().length > 1 ? van : 0; };

    /* ---------- 🏀: si aciertas, una jugada; si fallas, el fallo ---------- */
    async function acierta(ult, racha) {
      const at = P.jg.p.shift(), c = { azar: Math.random(), yo, fuego: racha >= RACHA }; P.jg.at = B().now();
      if (at) { D.sufre(at, A); X.saveMe(); return cinema(Object.assign(c, { tipo: at.k, recibo: true, pts: 0, otro: look({ uid: at.u, name: at.n }) }), false, true); }
      const L = otros(), tp = ult ? 0 : tocaTapon(), k = ult ? "bocina" : tp ? "tapon" : D.sortea({ fuego: c.fuego, otros: L.length, max: L.length ? L[0].score || 0 : 0, antes: (P.jg.u || {}).k }); if (tp) P.jg.tp = tp;
      let r = await D.juega(k, A); if (!sigue()) return; if (!r) r = { pts: 0 };
      P.jg.u = { n: ++P.jg.n, k, p: r.pts || 0, o: r.otro ? r.otro.uid : null, z: c.azar, f: c.fuego ? 1 : 0, at: B().now() }; X.saveMe(); X.hud();
      return cinema(Object.assign(c, { tipo: k, pts: r.pts || 0, otro: look(r.otro) }), false, true);
    }
    async function falla() { P.jg.at = B().now(); X.saveMe(); await cinema({ tipo: "fallo", pts: 0, yo, azar: Math.random() }, true, false); }
    /* ---------- ⚽: lo decide D.plan al contestar, también al fallar; los puntos y los avisos, al empezar la jugada ---------- */
    let pl = null;
    async function turno(ok) {
      const p = pl; pl = null; if (!p) return; let o = p.otro || null; P.jg.at = B().now(); if (p.cofre) { o = await cofre(p.cofre, "roba"); if (!sigue()) return; }
      const L = D.aplica(p, o, A, P.jg).map((x, i) => i || p.cofre ? Object.assign(x, { yo, azar: p.azar, otro: look(x.otro) || D.nadie(yo) }) : Object.assign(p.j, x, { yo, azar: p.azar, otro: look(x.otro) || p.j.otro }));
      if (ok) P.jg.u = { n: ++P.jg.n, k: L[0].tipo, p: L[0].pts || 0, o: o ? o.uid : null, z: p.azar, f: p.fuego ? 1 : 0, at: B().now(), c: L[0].caso || null, r: L[0].robo != null ? L[0].robo : null };
      X.saveMe(); X.hud(); for (let i = 0; i < L.length && sigue(); i++) await cinema(L[i], !ok && L[i].tipo !== "var", ok);      // las malas de un fallo no se saltan
    }
    const acaba = () => { P.jg.fb = 1; P.jg.at = B().now(); P.over = true; X.saveMe(); X.waitMsg(D.ico + " " + t("jdFin"), t("waitResults")); }; let ult = false;

    return {
      /* al contestar: si la pregunta era la última, y la jugada que va a salir (⚽), para tenerla lista */
      prepara(ok, q, racha, k) {
        ult = boc; if (!D.plan) return; const L = otros(); pl = D.plan({ ok, ult, fuego: racha >= RACHA, S: P.jg, L, yo: P.score || 0, k }); pl.azar = Math.random(); pl.fuego = racha >= RACHA;
        const o = pl.otro || (pl.cofre || [])[0]; pl.j = Object.assign({ tipo: pl.k, pts: 0, caso: pl.caso }, { yo, azar: pl.azar, otro: look(o) || D.nadie(yo) }); if (e) lista(pl.j);
      },
      /* la respuesta, en la misma pantalla de la pregunta: franja arriba, la correcta en verde y la tuya en rojo */
      responde: o => (conP = !!o.pista, SECJ.responde(Object.assign({ en: el, vivo: sigue, espera: () => !!(P.g || {}).pz }, o)).then(sigue)),
      async juega(ok, q, racha) { const u = ult; ult = false; if (u) P.jg.ul = 1; if (D.plan) await turno(ok); else if (ok) await acierta(u, racha); else await falla(); if (!sigue()) return; banda(); if (u) acaba(); },
      /* ⚽: con el VAR en marcha tras un fallo, se repite esa pregunta (−1: la que toque) */
      repite: () => D.repite && !P.over ? D.repite(P.jg) : -1,
      /* se ha acabado el tiempo: vale una última pregunta, la que está delante (o la siguiente, si está viendo una jugada) */
      bocina() { if (boc || !sigue()) return; if (P.jg.fb || P.jg.ul) { P.over = true; if (!P.jg.fb) { P.jg.fb = 1; X.saveMe(); }      /* ul: ya contestó la última y recargó durante la jugada */ return X.waitMsg(D.ico + " " + t("jdFin"), t("waitResults")); } boc = true; scr.classList.add("jgboc"); banda(); if (!cine) sonido("bocina"); if (P.q && !P.busy && !P.qT) X.qTimerStart(P.q); },
      limite: () => boc ? 20 : 0, acaba: () => boc && !P.over ? (acaba(), true) : false,                                                  // la última pregunta siempre tiene tiempo: el suyo o 20 s
      fx(o, quien) {
        if (o.t !== "jg") return null; const r = D.recibe(o, quien, P.score); if (r.espera) { P.jg.p.push({ k: r.espera, u: o.u || "", n: quien }); return ""; }
        if (r.suma) { const v = P.ve; P.score = Math.max(0, P.score + r.suma); if (v != null) P.ve = Math.max(0, v + r.suma); } if (r.tx && r.suma) dice(`${D.ico} ${r.tx}`, r.bien); return "";
      },
      estado() { banda(); }, barra: () => "", tras: async () => {}, falla() {},
      /* pantalla final: quién gana lo celebra */
      final(caja, gana) { P.ve = null; scr.classList.remove("jgj", "cine", "jgboc"); el.style.display = "none"; if (e) e.fin(); e = null; if (!caja || !D.imagenes()) { if (caja) caja.remove(); return; } e = D.escena(caja, { t: k => tx(D, k), quieto }); e.celebra({ yo, gana }); },
      fin() { vivo = false; clearTimeout(avT); if (e) e.fin(); e = null; scr.classList.remove("jgj", "cine", "jgboc"); document.removeEventListener("pointerdown", prepara); }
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
      const L = orden().filter(x => x !== b), uno = Q => Q[Math.floor(Math.random() * Q.length)], A = { nombre: b.name, otros: () => L, cofre: async Q => uno(Q), suma: n => { const a = b.score; b.score = Math.max(0, a + n); return b.score - a; }, manda: (x, q) => llega(x.uid, q, b), aviso() {} }, bien = Math.random() < N[1];
      if (D.plan) { const p = D.plan({ ok: bien, ult, fuego: b.str >= RACHA, S: b.jg, L, yo: b.score }); b.str = bien ? b.str + 1 : 0; D.aplica(p, p.cofre ? uno(p.cofre) : p.otro, A, b.jg); return; }
      if (!bien) { b.str = 0; return; } const f = b.str++ >= RACHA, at = b.jg.p.shift();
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
      jg: 1, over: false, el: null, W: 0, L: 0, c: 0, w: 0,      // c y w: aciertos y fallos de este partido
      monta(el, cab) { A.fin(); A.el = el; window.scrollTo(0, 0); X.cab = marca = cab; S = alumno(X, el, g); el.insertAdjacentHTML("beforeend", `<ol class="jgcl"></ol>`); reloj = setInterval(tic, 250); S.estado(); tic(); },
      siguiente() { if (P.over && !A.over) { A.over = true; R.forEach(b => { if (D.plan) turno(b, true); else if (Math.random() < N[1]) b.score += D.PTS.bocina; }); } return S && !A.over ? S.repite() : -1; },
      limite: () => S && !o.n ? S.limite() : 0,
      /* al contestar: la jugada se va preparando mientras se lee la respuesta */
      prepara(ok, q, racha, str, k) { if (S) { P.str = str; S.prepara(ok, q, racha, k); } }, responde: o => S ? S.responde(o) : Promise.resolve(false),
      async juega(ok, q, racha, str, ms) {
        if (!S) return; A[ok ? "c" : "w"]++; M.push(ms); P.str = str; const ult = o.n && hechas >= o.n - 1; hechas++; if (o.n && !ult) { const now = B().now(); R.forEach(b => { if (Math.random() < 1 / (N[0] * b.r)) b.at = now + 400 + Math.random() * 5000; }); }
        await S.juega(ok, q, racha); pinta();
      },
      /* mientras hay una ventana encima (objetivo conseguido), el partido espera */
      pausa() { if (!paro) paro = B().now(); }, sigue() { if (!paro) return; const d = B().now() - paro; paro = 0; g.startAt += d; g.endAt += d; R.forEach(b => { b.at += d; }); },
      marca(el) { marca = X.cab = el; pinta(); }, gana: () => puesto() === 1, linea: () => t("posOf", { n: puesto(), total: R.length + 1 }) + " · " + P.score + " " + t("pts"),
      extra: () => `<div class="jgesc jgfin" id="jgSoPod"></div><ol class="jgrk jgrs">${orden().map((p, i) => `<li class="p${i + 1}${p === P ? " yo" : ""}"><b>${i + 1}</b><span>${esc(p.name)}</span><strong>${p.score}</strong></li>`).join("")}</ol>`,
      podio() { const c = $("jgSoPod"), L = orden().slice(0, 3), mio = D.mio(quien); if (!c) return; D.carga().then(ok => { if (!ok) return c.remove(); if (c.isConnected) D.escena(c, { quieto, t: x => tx(D, x) }).podio(L.map(p => ({ jugador: D.jugador(p === P ? mio : p.pj, p.name, p === P ? quien : p.uid), pts: p.score }))); }); },
      /* el final en deberes y 👤: primero el resultado y luego tu %, monedas y otro partido */
      async final(caja, otra, cuenta) {
        const g1 = A.gana(), h = Math.min(A.w, (cuenta || {}).pis || 0); if (g1) A.W++; else A.L++; A.fin(); if (A.el) { A.el.className = ""; A.el.innerHTML = ""; } if (g1) { K.confetti(); K.sfx("win"); } const pide = g1 ? 10 : 3, n = await JUG.premia(pide); if (!caja.isConnected) return;
        const bot = `<div class="row c"><button class="btn acc big" id="hwTnNew" data-jqf>${D.ico} ${esc(t("arOtra"))} ➜</button></div>`;
        SECJ.pasos(caja, [`<div class="center arfin"><h1>${g1 ? "🏆 " + esc(t("youWon")) : "👏 " + esc(t("arCasi"))}</h1><p class="arres"><b>${esc(A.linea())}</b></p>${A.extra()}</div>`,
          `<div class="center arfin">${SECJ.mio({ c: A.c, w: A.w - h, h })}${n ? `<p class="argan">+${n} 🪙</p>` : JUG._.sid ? `<p class="muted">${esc(t("arTopeSem", { n: JUG.TOPE }))}</p>` : ""}<p class="muted">${esc(t("hwTnRec", { w: A.W, l: A.L }))}</p>${bot}</div>`], { tit2: t("jqMios") });
        A.podio(); window.scrollTo(0, 0); const b = caja.querySelector("#hwTnNew"), s = caja.querySelector("[data-jq]"); b.onclick = () => { b.disabled = true; A.arranca(); otra(); }; setTimeout(() => { try { s.focus({ preventScroll: true }); } catch (e) {} }, 50);
      },
      arranca() { A.fin(); A.over = false; A.c = A.w = 0; nueva(); },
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
    caja.innerHTML = `<div class="card center jgpv"><h1>${de(k).ico} ${esc(o.tit)}</h1><p>${esc(tx(de(k), "previa") || t("jdPrevia"))}</p><div class="jgpj"></div><div class="row c"><button class="btn acc big" id="jgGo">▶ ${esc(t("jdEmpieza"))}</button></div></div>`;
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
  function tope(g) { const m = g.tov != null ? g.tov : Math.max(0, ...(g.qs || []).map(q => +(q && q.tm) || 0)) || g.timer || 0; return Math.min(90, m || 20) * 1000 + 24000; }      // la pregunta más larga, con lo que tarda la jugada
  function profe(X, g, el, o) {
    const D = de(g.gm); let R = el.querySelector(".jgpr");
    if (!R || PR.gid !== g.id || PR.len !== V().lang()) {      // len: al cambiar de idioma se rehace
      cierra(); Object.assign(PR, { gid: g.id, len: V().lang(), e: null, vis: {}, cola: [], an: false, u: null, pos: {}, antes: {}, posT: 0 }); const son = D.sonidos({ activo: () => X.snd.on, vol: () => X.snd.vol }); son("prepara");
      el.innerHTML = `<div class="jgpr"><div class="jgcab"><b>${D.ico} ${esc(t("eng_" + g.gm))}</b><span id="bigClock"></span><span class="jgn"></span></div><div class="jgcue"><ol class="jgrk"></ol><div class="jgmar"><div class="jgesc carga">${D.ico}</div><div class="jgavi"></div></div></div><div class="jgtic" aria-live="off"></div></div>
        <div class="row jgbt"><details class="jgtod"><summary>👥 ${esc(t("jdTodos"))}</summary><div class="jgtl"></div></details><span class="sp"></span><button class="btn bad" id="jgEnd">🏁 ${esc(t("endNow"))}</button></div>`;
      R = el.querySelector(".jgpr"); el.querySelector("#jgEnd").onclick = o.termina;
      const esce = R.querySelector(".jgesc"), id = g.id; D.carga().then(ok => { if (!ok || PR.gid !== id || !esce.isConnected) return; esce.classList.remove("carga"); esce.textContent = "";
        /* en el proyector las frases van con los dos nombres: «LEO le roba el balón a MARI» */
        PR.e = D.escena(esce, { son, quieto, efectos: () => true, t: k => { const u = PR.u, a = u ? X.pName(u.uid) : ""; if (u && k === "tu") return a; if (u) { const c = D.pre + k.replace(/_h$/, "") + "_p", v = t(c, { a }); if (v !== c) return v; } return tx(D, k); } }); reposo(X, D); saca(X, g, D); });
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
    const yo = jugadorDe(X, D, u.uid), otro = u.o ? D.distinto(yo, jugadorDe(X, D, u.o)) : undefined, R = document.querySelector(".jgpr"); PR.an = true; PR.u = u; if (R) R.classList.toggle("grande", u.k === "tapon" || !!(D.grande && D.grande(u)));      // el tapón, a toda la clase, y los goles especiales: ocupan todo el proyector
    const fin = () => { if (PR.gid !== g.id) return; PR.u = null; if (R) R.classList.remove("grande"); reposo(X, D); setTimeout(() => { PR.an = false; if (PR.gid === g.id) saca(X, g, D); }, 500); };
    PR.e.hace({ tipo: u.k, pts: u.p, yo, otro: otro || (D.nadie ? D.nadie(yo) : undefined), azar: u.z, fuego: !!u.f, caso: u.c || undefined, robo: u.r != null ? u.r : undefined }).then(fin, x => { console.error(x); fin(); });
  }
  /* cada 250 ms → true cuando el partido ha terminado de verdad: todos han contestado la última, o no se espera más */
  function tic(X, g, now) {
    const R = document.querySelector(".jgpr"), q = g.endAt - now, ck = $("bigClock"), n = q > 0 ? 0 : faltan(X, g); if (ck) { ck.textContent = X.fmt(q); ck.classList.toggle("ult", q <= 10000); }
    if (q > 0) return false; const a = R && R.querySelector(".jgavi"); if (a) { const h = `<b>${esc(tx(de(g.gm), "ult") || t("jdBocina"))}</b>${n ? `<span>${esc(t(n === 1 ? "jdFaltan1" : "jdFaltan", { n }))}</span>` : ""}`; if (a._h !== h) { a._h = h; a.innerHTML = h; a.classList.add("on"); } }
    return -q >= 1500 && (n === 0 || -q >= tope(g));
  }

  /* ---------- resultados, pantalla 1: el podio, solo. La 2 (los aciertos de la clase) es de js/sec-jugadas.js y la pone js/game.js ---------- */
  const final = (X, g, D0) => `<div class="jgpr jgres"><div class="jgmar"><div class="jgesc" id="jgPod"></div>${D0.list.some(p => p.score > 0) ? `<div class="jggana">${esc(t("jdGana", { name: D0.list[0].name }))}</div>` : ""}</div></div>`;
  function monta(X, g, D0) {
    cierra(); const D = de(g.gm), c = $("jgPod"), L = D0.list.slice(0, 3); if (!c || !L.length) return; c.classList.add("carga"); c.textContent = D.ico;
    D.carga().then(ok => { if (!ok || !c.isConnected) return; c.classList.remove("carga"); c.textContent = ""; PR.e = D.escena(c, { quieto, t: k => tx(D, k) }); PR.e.podio(L.map(p => ({ jugador: jugadorDe(X, D, p.uid), pts: p.score || 0 }))); });
  }

  /* ---------- en la sala, mientras se espera: con quién juega ---------- */
  const elige = (c, k, uid, nombre, tras) => { const D = de(k); if (c && D) SECJ.elige(c, D, uid, nombre, tras); };
  return { listo, alumno, solo, muestra, barra, previa, profe, tic, final, monta, elige, cierra, terminado, cofres, J, de };
})();
