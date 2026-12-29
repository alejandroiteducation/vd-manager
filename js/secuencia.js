/* VD Manager · v0.46 · Secuencia de pantallas y final, para todos los juegos (Alejandro, 28/12/2026; claude/vd-manager/secuencia-juegos.md).
   Durante la partida: 1) pregunta a pantalla entera · 2) respuesta en la misma pantalla: franja arriba, verde o roja · 3) animación sola · 4) pregunta siguiente. Ni la respuesta tapa la animación ni al revés.
   Al final: primero el podio (o quién ha ganado) y luego el % de aciertos.
   ⚽ y 🏀 llevan su parte en js/jugadas.js. Aquí, los demás. Va en el arranque; no toca Firebase.
     SEQ.usa(V) · respuesta(o) → Promise (true = seguir; false = la han cortado) · quita() · previo(caja, o) → pantalla 1 del final · anillo(o) → HTML del % */
window.SEQ = (function () {
  "use strict";
  let V = null, viva = null; const t = (k, v) => V.t(k, v), esc = s => V.esc(s);
  const BIEN = 1500, MAL = 4000, ESPERA = 2000, LEE = 12000, FINAL = 6000;      // ms: sola tras un acierto y tras un fallo · lo mínimo tras un fallo · si hay una explicación que leer · primera pantalla del final
  const suelta = "a,button,input,textarea,select,summary,label,video,audio,img,[data-img],.sugb,.modal,#modal";

  /* espera a que se toque la pantalla (o Intro, o espacio) desde «min», o sigue sola a los «max». pausa(): mientras sea verdad, no sigue sola. La promesa lleva corta() → false */
  function espera(o) {
    let acaba; const p = new Promise(res => {
      let fin = false, listo = false, tm = 0, tl = 0;
      const toca = e => { if (listo && !(e.target.closest && e.target.closest(suelta) && !e.target.closest(".sqgo"))) acaba(true); };
      const tecla = e => { if (!listo || e.repeat || (e.key !== "Enter" && e.key !== " ") || (e.target.closest && e.target.closest("input,textarea,select,summary,.sugb"))) return; e.preventDefault(); acaba(true); };
      const sola = () => { if (o.pausa && o.pausa()) { tm = setTimeout(sola, 700); return; } acaba(true); };
      acaba = v => { if (fin) return; fin = true; clearTimeout(tm); clearTimeout(tl); document.removeEventListener("click", toca); document.removeEventListener("keydown", tecla); res(v); };
      tl = setTimeout(() => { listo = true; if (o.alListo) o.alListo(); }, o.min || 0); if (o.max) tm = setTimeout(sola, o.max);
      if (o.toca !== false) setTimeout(() => { if (!fin) { document.addEventListener("click", toca); document.addEventListener("keydown", tecla); } }, 0);      // el toque que contesta no cuenta
    });
    p.corta = () => acaba(false); return p;
  }
  /* quita la franja; si se estaba esperando, se corta */
  function quita() { if (viva) { const v = viva; viva = null; v.corta(); } document.querySelectorAll(".sqfr").forEach(x => x.remove()); }

  /* LA RESPUESTA. o = {caja: elemento delante del que va la franja · ok · tit, sub (HTML) · toca: false si no se puede adelantar (el rival espera, o manda el profesor) · lee: hay una explicación que leer · queda: no quitar la franja al acabar
       · min, max: ms, si no son los de siempre · id: del botón · pausa() · color: "nada" si no se dice si ha acertado · pista: bien escrita, pero con pista: ni verde ni roja, amarilla (Alejandro, 29/12)} */
  function respuesta(o) {
    quita(); const ok = !!o.ok, toca = o.toca !== false, min = o.min != null ? o.min : ok ? 350 : ESPERA, max = o.max || (o.lee ? LEE : ok ? BIEN : MAL), d = document.createElement("div");
    d.className = "sqfr " + (o.color || (ok ? "ok" : o.pista ? "pis" : "mal")); d.setAttribute("role", "status"); d.style.setProperty("--sq", max + "ms");
    d.innerHTML = `<div class="sqtx"><b>${ok ? "✔" : o.color ? "" : o.pista ? "💡" : "✘"}\u00a0${esc(o.tit || t(ok ? "right" : "wrong"))}</b>${o.sub ? `<span>${o.sub}</span>` : ""}</div>${toca ? `<button type="button" class="sqgo" id="${o.id || "sqGo"}"></button>` : ""}<i class="sqbar" aria-hidden="true"></i>`;
    o.caja.before(d); const b = d.querySelector(".sqgo"); let iv = 0;
    const cuenta = () => { const s = Math.ceil((min - (performance.now() - t0)) / 1000); if (b) { b.disabled = s > 0; b.textContent = s > 0 && !ok ? t(s === 1 ? "sqEspera1" : "sqEspera", { n: s }) : t("sqToca"); } }, t0 = performance.now(); cuenta(); if (b && !ok) iv = setInterval(cuenta, 200);
    const r = d.getBoundingClientRect(); if (r.top < 56 || r.bottom > innerHeight) window.scrollTo(0, Math.max(0, scrollY + r.top - 76));
    const p = espera({ min, max, toca, pausa: o.pausa, alListo: () => { clearInterval(iv); if (b) { b.disabled = false; b.textContent = t("sqToca"); try { b.focus({ preventScroll: true }); } catch (e) {} } } }); viva = p;
    return p.then(v => { clearInterval(iv); if (viva === p) viva = null; if (!o.queda || !v) d.remove(); else if (b) b.remove(); return v; });
  }

  /* PRIMERA PANTALLA DEL FINAL: solo quién ha ganado. Sigue al tocar o sola a los 6 s. o = {tit, sub, html, clase, max, monta(caja)} → Promise */
  function previo(caja, o) {
    quita(); caja.innerHTML = `<div class="sqfin ${o.clase || ""}"><h1>${esc(o.tit)}</h1>${o.sub ? `<p class="sqsub">${o.sub}</p>` : ""}${o.html || ""}<button type="button" class="btn acc big sqgo" id="sqGo">${esc(t("sqStats"))} ➜</button></div>`;
    if (o.monta) o.monta(caja); window.scrollTo(0, 0); const p = espera({ min: 700, max: o.max || FINAL }); viva = p; return p;
  }
  /* el % de aciertos: anillo y totales. o = {ok, mal, pis: las escritas bien con pista (aparte de las falladas), p: el %, si ya está calculado, alumnos, tit, extra: [[valor, texto]…]} */
  const tramo = (p, h, n) => Math.min(100 - p, Math.max(1, Math.round(100 * h / n)));      // cuánto del anillo va en amarillo, detrás del verde
  function anillo(o) {
    const h = o.pis || 0, n = (o.ok || 0) + (o.mal || 0) + h, p = o.p != null ? o.p : n ? Math.round(100 * (o.ok || 0) / n) : 0, dato = (v, l, c) => `<div class="${c || ""}"><b>${v}</b><span>${esc(l)}</span></div>`;
    return `<div class="sqpct"><div class="sqani" style="--p:${p}${h ? ";--q:" + tramo(p, h, n) : ""}${n ? "" : ";--badF:var(--ln)"}" role="img" aria-label="${n ? p + " %" : "—"} ${esc(o.tit)}"><b${p === 100 ? ' class="c"' : ""}>${n ? p + " %" : "—"}</b></div><div class="sqpl"><p>${esc(o.tit)}</p><div class="sqdat">${dato(o.ok || 0, t("sqAcer", { n: o.ok || 0 }), "y")}${h ? dato(h, t("sqPis"), "p") : ""}${dato(o.mal || 0, t("sqFall", { n: o.mal || 0 }), "n")}${o.alumnos != null ? dato(o.alumnos, t("infAlumnos", { n: o.alumnos })) + dato(n, t("infRespuestas", { n })) : ""}${(o.extra || []).map(x => dato(x[0], x[1])).join("")}</div></div></div>`;
  }
  /* cada alumno, como en Blooket (Alejandro, 28/12): su % en un anillo pequeño y una barra larga con sus aciertos y sus fallos dentro. Colores del informe: verde desde 80 %, amarillo desde 60 %, rojo por debajo */
  const aro = (p, cl) => p == null ? `<span class="sqar ${cl || ""}"><b>—</b></span>` : `<span class="sqar ${p >= 80 ? "v" : p >= 60 ? "a" : "r"} ${cl || ""}" style="--p:${p}"><b>${p}<i>%</i></b></span>`;
  const barra = (c, w, cl, h) => { h = h || 0; const n = c + w + h; return `<span class="sqb ${cl || ""}">${c ? `<i class="ok" style="flex-grow:${c}">✔ ${c}</i>` : ""}${h ? `<i class="pis" style="flex-grow:${h}">💡 ${h}</i>` : ""}${w ? `<i class="ko" style="flex-grow:${w}">✘ ${w}</i>` : ""}${n ? "" : `<i>—</i>`}</span>`; };
  /* la animación ocupa todo bajo el marcador: desde dónde (el, el elemento que se agranda; cab, el marcador) */
  function tope(el, cab) { if (!el) return; if (scrollY > 0) window.scrollTo(0, 0); el.style.setProperty("--sqtop", Math.max(60, Math.round(cab ? cab.getBoundingClientRect().bottom : 60)) + "px"); }
  return { usa: v => { V = v; }, tope, respuesta, espera, quita, previo, anillo, tramo, barra, aro, BIEN, MAL, LEE, get viva() { return !!viva; } };
})();
