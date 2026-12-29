/* VD Manager · v0.46 · ⚽ Tanda de penaltis, con las cinemáticas del fútbol nuevo (Alejandro, 28/12/2026: «rehaz la tanda de penaltis con las animaciones que tenemos»). Se baja con V.arcade(); las imágenes, al jugar.
   Las reglas no cambian (js/rondas.js): los dos contestan lo mismo, uno tira a cinco sitios y el otro se lanza a tres lados. Aquí solo está el dibujo.
   TANDA.escena(el, {t, yo, rival, neutro, semilla}) → lo que ya usaba js/juegos.js: pon({zona, sel, att, yo, rival, nuevo}) · prepara(ev) · hace(ev) → Promise · zonaEn(x, y) · cv · fin()
       neutro: en el proyector, sin «te» ni «tú» · ev = lo que da RD.aplica, con att 0 = tira yo
   TANDA.elige(caja, uid, nombre, tras): chica o chico, piel y pelo, en la sala y en ▶ Solo · TANDA.final(caja, aspecto, gana) */
window.TANDA = (function () {
  "use strict";
  const V = () => window.VDC, t = (k, v) => V().t(k, v), espera = ms => new Promise(f => setTimeout(f, ms)), quieto = () => !!(window.ARC && ARC.quieto());
  let baja = null, hay = false; const letra = f => document.fonts && document.fonts.load ? document.fonts.load(f, "AÕ").catch(() => 0) : 0;
  const carga = () => baja || (baja = V().futbol().then(() => Promise.all([FUT.carga({ ruta: "img/fut/" }).then(() => FUT.trae(["i1", "xi1", "i2", "xi2", "p1", "yp1"])), letra("20px Bungee"), letra("900 20px Onest"), letra("800 20px Onest")])).then(() => { hay = true; return true; }, e => { console.warn("tanda", e); baja = null; return false; }));
  const tx = (k, neutro) => { for (const c of neutro ? ["gl_" + k + "_p", "gl_" + k] : ["gl_" + k]) { const v = t(c); if (v !== c) return v; } return ""; };
  /* qué cinemática es: sale de los datos del penalti, así que es la misma en los dos móviles y en el proyector */
  function jugada(ev, yo, ri, sem, neutro) {
    const z = +ev.z, der = z > 2, caso = z === 2 ? "centro" : z === 0 || z === 4 ? "alta" : "baja", R = k => RD.azar(sem, "cine", ev.i, k), mia = ev.att === 0, para = /parada|milagro/.test(ev.how), tira = mia ? yo : ri, guarda = mia ? ri : yo;
    const o = { azar: (z === 2 ? R("l") : R("l") / 2 + (der ? .5 : 0)) * .999, dos: R("d") < .5 ? 1 : 0, pts: 0, fuerte: ev.how === "imparable" };
    if (ev.how === "nubes") return Object.assign(o, { tipo: R("f") < .5 ? "penfuera" : "penpalo", yo: tira, otro: guarda });
    const c = para && caso === "baja" && R("p") < .5 ? "pie" : caso;
    if (neutro) return Object.assign(o, { caso: c, tipo: para ? "penpara" : "pengol", yo: para ? guarda : tira, otro: para ? tira : guarda });
    return Object.assign(o, { caso: c, tipo: para ? (mia ? "penlepara" : "penpara") : mia ? "pengol" : "penencaja", yo, otro: ri });
  }
  function escena(el, o) {
    const E = { yo: o.yo, rival: o.rival, att: "me", zona: null, sel: null }; let e = null, vivo = true, an = false, son = () => {}, G = null;      // G: la jugada que se está preparando mientras se lee la respuesta
    const J = (p, n) => SECJ.ASP.jugador(p, p.nombre || n, p.nombre || "x"), dos = () => { const a = J(E.yo, t("you")); return [a, SECJ.ASP.distinto(a, J(E.rival, ""))]; };
    const pinta = () => { if (!e || an || G) return; const [a, b] = dos(); e.porteria({ yo: a, otro: b, para: E.att !== "me", zona: !!E.zona, sel: E.sel }); };
    el.classList.add("tnd"); const listo = carga().then(ok => { if (!ok || !vivo || !el.isConnected) return false; son = FUTSON({ activo: () => ARC.snd.on, vol: () => ARC.snd.vol, publico: { vitores: "img/bask/vitores.mp3", uuuh: "img/bask/uuuh.mp3" } }); e = FUT.escena(el, { t: k => tx(k, o.neutro), son, quieto }); pinta(); return true; });
    const pre = () => son("prepara"); document.addEventListener("pointerdown", pre, { once: true });
    return {
      E, cv: el, pon(d) { const p = d.yo || d.rival || d.nuevo || d.att !== undefined || d.zona !== undefined || d.sel !== undefined; if (d.nuevo) Object.assign(E, { zona: null, sel: null }); for (const k of ["yo", "rival", "att", "zona", "sel"]) if (d[k] !== undefined) E[k] = d[k]; if (p) pinta(); },
      zonaEn: (x, y) => e ? e.zonaEn(x, y) : null,
      /* mientras se lee la respuesta: baja las imágenes y colorea las figuras */
      prepara(ev) { const [a, b] = dos(); G = { i: ev.i, j: jugada(ev, a, b, o.semilla || ev.s || "t", o.neutro) }; const g = G; listo.then(ok => { if (ok && vivo && G === g && !an) e.prepara(g.j).catch(() => 0); }); },
      async hace(ev) {
        an = true; const [a, b] = dos(), j = G && G.i === ev.i ? G.j : jugada(ev, a, b, o.semilla || ev.s || "t", o.neutro); G = null; let ok = await Promise.race([listo, espera(6000).then(() => false)]);
        try { if (ok && vivo) { ok = await Promise.race([e.prepara(j).then(x => !!x), espera(6000).then(() => false)]); if (ok && vivo) await e.hace(j); } } catch (x) { console.warn("tanda", x); ok = false; }
        if (!ok && vivo) { const d = document.createElement("div"), f = tx("f_" + j.tipo, o.neutro).split("{n}").join(j.otro.nombre); d.className = "tndtx"; const h = document.createElement("b"), s = document.createElement("small"); h.textContent = "⚽ " + (tx(j.tipo === "pengol" ? "gol" : j.tipo, o.neutro) || ""); s.textContent = f; d.append(h, s); el.append(d); await espera(1800); d.remove(); }      // sin imágenes: escrito
        an = false;
      },
      fin() { vivo = false; document.removeEventListener("pointerdown", pre); if (e) e.fin(); e = null; }
    };
  }
  /* chica o chico, en la sala · el final en el móvil: quien gana lo celebra */
  const elige = (c, uid, nombre, tras) => SECJ.elige(c, Object.assign({}, SECJ.ASP, { imagenes: () => hay, carga, sinLuz: true, retrato: (cv, j) => FUT.retrato(cv, j) }), uid, nombre, tras);
  function final(el, yo, gana) { carga().then(ok => { if (!ok || !el.isConnected) return el.remove(); el.className = "tndfin"; FUT.escena(el, { quieto }).celebra({ yo: SECJ.ASP.jugador(yo, "", "x"), gana }); }); }
  return { escena, jugada, carga, elige, final };
})();
