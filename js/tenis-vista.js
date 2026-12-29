/* VD Manager · v0.46 · 🎾 Tenis: las animaciones dentro de la app. A demanda: V.tenis(). Dibujo: js/tenis-cine.js (TCINE) · reglas y tiempos: js/tenis.js (TN) · textos: tc* en i18n/s46q.js.
   El juego es el de siempre: reglas, tanteo, turnos y preguntas no cambian. Aquí solo se ve cada golpe, solo y a pantalla entera, después de la respuesta (claude/vd-manager/secuencia-juegos.md).
     TNV.carga() → true si hay imágenes · mio(uid), jugador(aspecto, nombre, uid) · pista(scr, cab, {yo, ri, semilla, snd}) → ver(sí) · golpe(ev, ms) · saca(q) · rival(j) · fin()
     TNV.elige(caja, uid, nombre, tras) y previa(caja, {tit, quien}) → chica o chico · muestra(caja) → ▶ Solo · final(caja, yo, ri, gana) → la primera pantalla del final · saque(golpe) */
window.TNV = (function () {
  "use strict";
  const V = () => window.VDC, t = (k, v) => V().t(k, v), esc = s => V().esc(s), quieto = () => !!(window.ARC && ARC.quieto()), espera = ms => new Promise(f => setTimeout(f, ms));
  const CL = { ace: "tcAce", falta: "tcFalta", doble: "tcDoble", punto: "tcPunto", puntoRival: "tcPuntoRival", juego: "tcJuego", set: "tcSet", partido: "tcPartido", red: "tcRed", fuera: "tcFuera", tu: "tcTu" }, tx = k => t(CL[k] || k);
  let baja = null, hay = false;
  const carga = () => baja || (baja = Promise.all([TCINE.carga("img/tenis/"), document.fonts && document.fonts.load ? document.fonts.load("20px Bungee", "AÕ").catch(() => 0) : 0]).then(() => { hay = true; return true; }, e => { console.warn("tenis", e); baja = null; return false; }));

  /* ---------- aspecto: el de «Mi jugador». Chica o chico se elige en la sala; es la misma elección que en 🏀 ---------- */
  const SX = "vdmJgSx", sexoDe = uid => RD.azar(uid || "x", "sx") < .5 ? "chica" : "chico", bien = s => s === "chica" || s === "chico";
  const miSexo = uid => { const s = V().LSget(SX, ""); return bien(s) ? s : sexoDe(uid); };
  const mio = uid => Object.assign({}, JUG.nuevo() ? ARC.rival(uid) : JUG.yo(), { sx: miSexo(uid) });
  const jugador = (p, nombre, uid) => { p = p || Object.assign(ARC.rival(uid || nombre || "x"), { sx: sexoDe(uid) }); const c = (L, i, d) => L[+i] || L[d]; return { nombre: String(nombre || ""), sexo: bien(p.sx) ? p.sx : sexoDe(uid), c1: c(ARC.COL, p.c1, 0), c2: c(ARC.COL, p.c2, 5), piel: c(ARC.PIEL, p.piel, 1), pelo: c(ARC.PELO, p.pelo, 1) }; };
  /* los dos nunca van del mismo color (solo en pantalla) */
  const distinto = (yo, o) => !o || o.c1 !== yo.c1 ? o : Object.assign({}, o, { c1: o.c2 !== yo.c1 ? o.c2 : yo.c1 === ARC.COL[1] ? ARC.COL[2] : ARC.COL[1], c2: o.c1 });
  const superficie = s => ["dura", "tierra", "hierba"][Math.floor(RD.azar(s || "x", "sup") * 3) % 3];
  const sonido = snd => TCINE.sonidos({ activo: () => !!snd.on, vol: () => snd.vol == null ? 1 : snd.vol, vitores: "img/bask/vitores.mp3", uuuh: "img/bask/uuuh.mp3" });

  /* ---------- la pista a pantalla entera, debajo del marcador ---------- */
  function pista(scr, cab, o) {
    const d = document.createElement("div"); d.className = "tncine"; d.innerHTML = `<div class="tnesc" aria-hidden="true"></div><div class="tnlee" role="status"></div>`; scr.append(d); const caja = d.querySelector(".tnesc"), lee = d.querySelector(".tnlee");
    const son = sonido(o.snd), prepara = () => son.prepara(); document.addEventListener("pointerdown", prepara, { once: true }); let e = null, vivo = true, yo = o.yo, ri = distinto(yo, o.ri), sac = 0, visto = false;
    carga().then(ok => { if (!ok || !vivo) return; e = TCINE.pista(caja, yo, ri, { sup: superficie(o.semilla), son, quieto, t: tx }); e.saca(sac); e.pausa(!visto); });
    const sitio = () => SEQ.tope(d, typeof cab === "function" ? cab() : cab);      // el marcador puede cambiar de alto entre un golpe y otro
    const A = {
      ver(si) { if (visto === !!si) return; visto = !!si; if (visto) sitio(); d.classList.toggle("on", visto); lee.textContent = ""; if (e) e.pausa(!visto); },
      /* un golpe. ms = lo que tiene para verse (en directo, para que los dos móviles vayan a la vez) */
      async golpe(ev, ms) {
        if (visto) sitio(); A.ver(true); const que = nombre(ev, ri.nombre); lee.textContent = que; if (!e) { caja.innerHTML = `<div class="tntx"><span>🎾</span><b>${esc(que)}</b></div>`; await espera(ms || (ev.fin != null ? 1800 : 900)); if (!e) caja.innerHTML = ""; return; }
        let tm = 0; const p = e.golpe(ev); tm = setTimeout(() => { if (e) e.sc.corta(); }, ms || 12000); await p;      // sin ms (deberes y ▶ Solo): por si la ventana está tapada y el navegador no pinta clearTimeout(tm);
      },
      saca(q) { sac = q; if (e) e.saca(q); }, rival(j) { ri = distinto(yo, j); if (e) e.rival(ri); }, get visto() { return visto; }, get lista() { return !!e; },
      fin() { vivo = false; document.removeEventListener("pointerdown", prepara); if (e) e.fin(); e = null; d.remove(); }
    };
    return A;
  }
  /* lo que ha pasado, en palabras: para el lector de pantalla y cuando no hay imágenes */
  const nombre = (ev, rival) => ev.ev === "match" ? tx("partido") : ev.ev === "set" ? tx("set") : ev.ev === "game" ? tx("juego") : ev.df ? tx("doble") : ev.ace ? tx("ace") : ev.fin === 0 ? tx("punto") : ev.fin === 1 ? tx("puntoRival") : ev.ok ? (ev.quien ? rival || "" : t("you")) + " 🎾" : tx("falta");

  /* ---------- chica o chico ---------- */
  function elige(c, uid, nombre, tras) {
    if (!c) return; const pinta = () => {
      const s = miSexo(uid); c.className = "tnsx"; c.innerHTML = `<p>${esc(t("tcCon"))}</p><div role="group" aria-label="${esc(t("tcCon"))}">${["chica", "chico"].map(x => `<button type="button" data-tnsx="${x}" aria-pressed="${s === x}" class="${s === x ? "on" : ""}"><canvas width="170" height="250" aria-hidden="true"></canvas><b>${esc(t(x === "chica" ? "tcChica" : "tcChico"))}</b></button>`).join("")}</div>`;
      JUG.tonos(c, uid, k => { pinta(); if (tras) tras(); const n = c.querySelector(`[data-jt="${k}"]`); if (n) n.focus({ preventScroll: true }); });
      c.querySelectorAll("[data-tnsx]").forEach(b => { b.onclick = () => { V().LSset(SX, b.dataset.tnsx); pinta(); if (tras) tras(); const n = c.querySelector(`[data-tnsx=${b.dataset.tnsx}]`); if (n) n.focus({ preventScroll: true }); }; if (hay) TCINE.retrato(b.querySelector("canvas"), jugador(Object.assign(mio(uid), { sx: b.dataset.tnsx }), nombre, uid)); });
    };
    pinta(); if (!hay) carga().then(ok => { if (ok && c.isConnected) pinta(); });
  }
  /* antes del primer partido en deberes: con quién juega; el reloj no empieza hasta que se pulsa */
  const previa = (caja, o) => new Promise(ok => {
    caja.innerHTML = `<div class="card center tnpv"><h1>🎾 ${esc(o.tit)}</h1><p>${esc(t("tcPrevia"))}</p><div class="tnpj"></div><div class="row c"><button class="btn acc big" id="tnGo">▶ ${esc(t("tcEmpieza"))}</button></div></div>`;
    elige(caja.querySelector(".tnpj"), o.quien || "solo", ""); const b = caja.querySelector("#tnGo"); b.onclick = () => { b.disabled = true; ok(); }; try { b.focus({ preventScroll: true }); } catch (e) {}
  });
  /* la pista de muestra, en la ficha de ▶ Solo */
  function muestra(el) { let e = null, vivo = true; const yo = () => jugador(mio("solo"), "", "solo"), ri = () => distinto(yo(), jugador(null, "", "solo-rival")); carga().then(ok => { if (ok && vivo && el.isConnected) e = TCINE.pista(el, yo(), ri(), { sup: "dura", quieto, t: tx }); }); return { pon() { if (e) e.pon({ yo: yo(), ri: ri() }); }, fin() { vivo = false; if (e) e.fin(); e = null; } }; }
  /* primera pantalla del final: los dos, y quien ha ganado con los brazos en alto */
  function final(caja, yo, ri, gana) { let e = null; carga().then(ok => { if (!ok || !caja.isConnected) return caja.remove(); e = TCINE.pista(caja, yo, distinto(yo, ri), { quieto, t: tx }); e.celebra(gana ? 0 : 1); const ojo = setInterval(() => { if (!caja.isConnected) { clearInterval(ojo); e.fin(); } }, 400); }); }
  return { carga, mio, jugador, distinto, miSexo, pista, elige, previa, muestra, final, nombre };
})();
