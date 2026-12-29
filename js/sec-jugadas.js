/* VD Manager · v0.46 · La secuencia de pantallas común a los juegos (norma de Alejandro, 28/12/2026: claude/vd-manager/secuencia-juegos.md). A demanda, con V.arcade().
   Pregunta → respuesta en la misma pantalla → animación sola → pregunta siguiente. Al final, primero el resultado y luego los aciertos. La respuesta no tapa la animación ni al revés.
   La usan ⚽, 🏀 y la Tanda de penaltis. Los demás juegos llevan la de la conversación del 🎾 (js/secuencia.js): al juntar las dos versiones se puede dejar una sola.
   SECJ.responde({en, ok, sol, nota, tarde, solo, min, max, vivo, espera}) → Promise(true si sigue la partida)
       en: caja donde va la franja, arriba · sol: la respuesta correcta, si se enseña · tuya: lo que ha escrito, si no se ve en la pregunta · pista: estaba bien escrito, pero con pista (franja amarilla) · solo: sigue sin tocar (en los partidos espera el rival)
   SECJ.clase(lista, sin puntos, % ya calculado) → HTML con el % de la clase, los totales y cada alumno {name, c, w, h: con pista, pts, av, uid: si se puede abrir su ficha}
   SECJ.ASP: el aspecto de «Mi jugador» para las cinemáticas · SECJ.elige(…): chica o chico, en la sala
   SECJ.mio({c, w, h: con pista, mas: [[valor, texto]]}) → HTML con el % de uno · SECJ.pasos(caja, [html 1, html 2], {titulos, alCambiar}) → dos pantallas, una detrás de otra */
window.SECJ = (function () {
  "use strict";
  const V = () => window.VDC, t = (k, v) => V().t(k, v), esc = s => V().esc(s), pct = (c, w) => c + w ? Math.round(100 * c / (c + w)) : 0;
  const T = { bien: [350, 1500], mal: [2000, 4000] };      // [desde cuándo se puede tocar, cuándo sigue sola], en ms. Los 4 s, de Alejandro; el 1,5, de Claude
  function responde(o) {
    return new Promise(fin => {
      const min = o.min != null ? o.min : T[o.ok ? "bien" : "mal"][0], max = o.max != null ? o.max : T[o.ok ? "bien" : "mal"][1] + (o.ok && o.nota ? 1500 : 0), f = document.createElement("div"), capa = document.createElement("div"); let va = 0, ant = performance.now(), ya = false;
      f.className = "jqf " + (o.ok ? "ok" : o.pista ? "ko pis" : "ko"); f.setAttribute("role", "status");
      f.innerHTML = `<b>${o.ok ? "✔ " + esc(t("jqBien")) : (o.tarde ? "⏰ " + esc(t("jqTarde")) : o.pista ? "💡 " + esc(t("auPista")) : "✘ " + esc(t("jqMal")))}</b>${o.pista ? `<span class="jqs">${esc(t("auPista2"))}</span>` : o.tuya && !o.ok ? `<span class="jqs">${esc(t("youPut"))}: <s lang="es">${esc(o.tuya)}</s></span>` : ""}${o.sol ? `<span class="jqs">${esc(t("jqEra"))} <strong lang="es">${esc(o.sol)}</strong></span>` : ""}${o.nota ? `<small>${esc(o.nota)}</small>` : ""}<i></i>`;
      capa.className = "jqcapa"; (o.en || document.body).prepend(f); if (!o.solo) document.body.append(capa); const pie = f.querySelector("i"); document.body.classList.add("jqon"); if (f.getBoundingClientRect().top < 56) window.scrollTo(0, 0);
      const acaba = v => { if (ya) return; ya = true; clearInterval(iv); document.removeEventListener("keydown", tecla, true); capa.remove(); f.remove(); document.body.classList.remove("jqon"); fin(v); };
      const toca = () => { if (va >= min) acaba(true); }, tecla = e => { if (o.solo || e.repeat || (e.key !== "Enter" && e.key !== " ") || (e.target.closest && e.target.closest("button:not([disabled]),a,summary"))) return; e.preventDefault(); e.stopPropagation(); toca(); };
      const mira = () => {
        const h = performance.now(), d = Math.min(400, h - ant); ant = h; if (o.vivo && !o.vivo()) return acaba(false); if (!(o.espera && o.espera())) va += d; if (va >= max) return acaba(true);
        const s = Math.ceil((min - va) / 1000), tx = o.solo ? "" : va >= min || o.ok ? t("jqToca") : t(s === 1 ? "jqEspera1" : "jqEspera", { n: s }); if (pie.textContent !== tx) pie.textContent = tx; f.classList.toggle("ya", va >= min);
      }, iv = setInterval(mira, 60);
      capa.addEventListener("click", toca); document.addEventListener("keydown", tecla, true); mira();
    });
  }
  const anillo = (p, n, h) => n === 0 ? `<div class="jqan" style="--badF:var(--ln)" role="img" aria-label="—"><b>—</b></div>` : `<div class="jqan" style="--p:${p}${h ? ";--q:" + SEQ.tramo(p, h, n) : ""}" role="img" aria-label="${p} %"><b${p === 100 ? ' class="c"' : ""}>${p} %</b></div>`, caja = (v, l, k) => `<div class="${k || ""}"><b>${v}</b><span>${esc(l)}</span></div>`;
  function clase(L, sinPts, pc) {
    const c = L.reduce((a, p) => a + (p.c || 0), 0), w = L.reduce((a, p) => a + (p.w || 0), 0), h = L.reduce((a, p) => a + (p.h || 0), 0);
    return `<div class="jqcl"><div class="jqtop">${anillo(pc != null ? pc : pct(c, w + h), c + w + h, h)}<div><h2>${esc(t("jqClase"))}</h2><div class="jqcs">${caja("✔ " + c, t("infCorrectas", { n: c }), "y")}${h ? caja("💡 " + h, t("sqPis"), "p") : ""}${caja("✘ " + w, t("infIncorrectas", { n: w }), "n")}${caja(L.length, t("infAlumnos", { n: L.length }))}${caja(c + w + h, t("infRespuestas", { n: c + w + h }))}</div></div></div>
      <ol class="jqli">${L.map((p, i) => `<li${p.uid ? ` data-sqa="${esc(p.uid)}" tabindex="0" title="${esc(t("infVerFicha"))}"` : ""}><b>${i + 1}</b><span class="jqn">${p.av || ""}${esc(p.name)}</span>${SEQ.aro(p.p != null ? p.p : p.c + p.w + (p.h || 0) ? pct(p.c, p.w + (p.h || 0)) : null)}${SEQ.barra(p.c || 0, p.w || 0, "", p.h)}${sinPts ? "" : `<strong>${esc(String(p.pts))}</strong>`}</li>`).join("")}</ol></div>`;
  }
  const mio = o => `<div class="jqcl"><div class="jqtop">${anillo(pct(o.c, o.w + (o.h || 0)), o.c + o.w + (o.h || 0), o.h)}<div><h2>${esc(t("jqMios"))}</h2><div class="jqcs">${caja("✔ " + o.c, t("infCorrectas", { n: o.c }), "y")}${o.h ? caja("💡 " + o.h, t("sqPis"), "p") : ""}${caja("✘ " + o.w, t("infIncorrectas", { n: o.w }), "n")}${(o.mas || []).map(x => caja(esc(String(x[0])), x[1])).join("")}</div></div></div></div>`;
  function pasos(el, H, o) {
    o = o || {}; el.innerHTML = `<div class="jqpa" data-p="1"><section class="jqp1">${H[0]}<div class="jqna"><button class="btn acc big" data-jq="2">📊 ${esc(o.tit2 || t("jqVer"))} ➜</button></div></section><section class="jqp2" hidden>${H[1]}</section></div>`; const P = el.firstElementChild, S = P.querySelectorAll(":scope>section");
    const va = n => { if (+P.dataset.p === n) return; P.dataset.p = n; S.forEach((s, i) => { s.hidden = i !== n - 1; }); window.scrollTo(0, 0); const b = S[n - 1].querySelector(n === 1 ? "[data-jq]" : "[data-jqf]") || S[n - 1].querySelector("button"); if (b) try { b.focus({ preventScroll: true }); } catch (e) {} if (o.alCambiar) o.alCambiar(n); };
    P.querySelectorAll("[data-jq]").forEach(b => { b.onclick = () => va(+b.dataset.jq); }); return { va, el: P };
  }
  /* ---------- aspecto: el de «Mi jugador»; quien no lo ha tocado nunca sale con uno al azar, siempre el mismo. Igual en ⚽, 🏀 y la tanda ---------- */
  const SX = "vdmJgSx", sexoDe = uid => RD.azar(uid || "x", "sx") < .5 ? "chica" : "chico", miSexo = uid => { const s = V().LSget(SX, ""); return s === "chica" || s === "chico" ? s : sexoDe(uid); };
  const ASP = {
    miSexo, eligeSexo: s => V().LSset(SX, s), luz: () => V().LSget("vdmJgLuz", 1) !== 0, ponLuz: v => V().LSset("vdmJgLuz", v ? 1 : 0), mio: uid => Object.assign({}, JUG.nuevo() ? ARC.rival(uid) : JUG.yo(), { sx: miSexo(uid) }),
    jugador(p, nombre, uid) {
      p = p || Object.assign(ARC.rival(uid || nombre || "x"), { sx: sexoDe(uid) }); const col = (L, i, d) => L[+i] || L[d];
      return { nombre: String(nombre || ""), sexo: p.sx === "chico" || p.sx === "chica" ? p.sx : sexoDe(uid), c1: col(ARC.COL, p.c1, 0), c2: col(ARC.COL, p.c2, 5), piel: col(ARC.PIEL, p.piel, 1), pelo: col(ARC.PELO, p.pelo, 1), dorsal: p.n == null ? 7 : p.n };
    },
    /* dos que se enfrentan nunca van del mismo color (solo en pantalla) */
    distinto: (yo, o) => !o || o.c1 !== yo.c1 ? o : Object.assign({}, o, { c1: o.c2 !== yo.c1 ? o.c2 : yo.c1 === ARC.COL[1] ? ARC.COL[2] : ARC.COL[1], c2: o.c1 })
  };
  /* en la sala, mientras se espera: chica o chico. D: ASP + imagenes(), carga(), retrato(lienzo, jugador) y sinLuz */
  function elige(c, D, uid, nombre, tras) {
    const pinta = () => { const s = D.miSexo(uid); c.className = "jgsx"; c.innerHTML = `<p>${esc(t("jqCon"))}</p><div role="group" aria-label="${esc(t("jqCon"))}">${["chica", "chico"].map(x => `<button type="button" data-jgsx="${x}" aria-pressed="${s === x}" class="${s === x ? "on" : ""}"><canvas width="150" height="250" aria-hidden="true"></canvas><b>${esc(t("jq_" + x))}</b></button>`).join("")}</div>${D.sinLuz ? "" : `<label><input type="checkbox" data-jgluz ${D.luz() ? "checked" : ""}> ${esc(t("jdLuz"))}</label>`}`; JUG.tonos(c, uid, k => { pinta(); if (tras) tras(); const n = c.querySelector(`[data-jt="${k}"]`); if (n) n.focus({ preventScroll: true }); }); const l = c.querySelector("[data-jgluz]"); if (l) { c.append(l.parentNode); l.onchange = e => D.ponLuz(e.target.checked); }
      c.querySelectorAll("[data-jgsx]").forEach(b => { b.onclick = () => { D.eligeSexo(b.dataset.jgsx); pinta(); if (tras) tras(); const n = c.querySelector(`[data-jgsx=${b.dataset.jgsx}]`); if (n) n.focus({ preventScroll: true }); }; if (D.imagenes()) D.retrato(b.querySelector("canvas"), D.jugador(Object.assign(D.mio(uid), { sx: b.dataset.jgsx }), nombre, uid)); }); };
    pinta(); if (!D.imagenes()) D.carga().then(ok => { if (ok && c.isConnected) pinta(); });
  }
  return { responde, clase, mio, pasos, elige, ASP, anillo, pct, T };
})();
