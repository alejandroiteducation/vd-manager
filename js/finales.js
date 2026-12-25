/* VD Manager · v0.44-b5 · Finales animados (fase18r-interfaz.md §7): fin de lección, lección no superada, sin vidas y, con escenario (b6), ciudad superada y no superada.
   Solo dibuja: los resultados llegan hechos. Todo con CSS (css/finales.css); un toque en la pantalla salta al final y con Animaciones «No» se ve directamente el final.
   FINAL.leccion | noSuperada | sinVidas | ciudad | ciudadNo (datos) → html · FINAL.monta(caja) = números que suben, cuenta atrás y saltar.
   g(pose) → imagen de la guía según el escenario ("" si no hay): sin escenario no salen personajes. */
window.FINAL = (function () {
  "use strict";
  let TT = k => k; const T = (k, v) => TT(k, v), esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const g0 = () => "", quieto = () => !!(window.TEMA && TEMA.quieto && TEMA.quieto());
  const estrellas = (n, cls) => `<div class="slstars ${cls || ""}" role="img" aria-label="${n} / 3">${[1, 2, 3].map(i => `<span class="${i <= n ? "on" : ""}" aria-hidden="true">★</span>`).join("")}</div>`;
  const figura = (src, alt, cls, extra) => src ? `<div class="fifig ${cls || ""}"><i class="fiaro"></i><img class="figuia" src="${src}" alt="${esc(alt)}">${extra || ""}</div>` : "";
  const COLS = ["var(--oro)", "var(--sI)", "var(--ok)", "var(--badF)", "var(--p4t)"];
  const confeti = () => `<div class="ficonf" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2, r = 120 + (i * 53) % 90; return `<i style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r - 40)}px;--g:${Math.round(Math.sin(a) * r + 190)}px;--r:${(i * 97) % 720 - 360}deg;background:${COLS[i % 5]};${i % 3 ? "" : "border-radius:50%"}"></i>`; }).join("")}</div>`;
  const cu = (n, pre, suf) => `<b data-cu="${n}" data-pre="${pre || ""}" data-suf="${suf || ""}">${pre || ""}${n}${suf || ""}</b>`;
  const chuta = (h, l, k) => `<div class="fi${k}">${h}<small>${esc(l)}</small></div>`;
  /* racha = {n, modo: "day" | "week", dias: [{l, si, hoy}], van, meta} */
  const racha = r => r ? `<div class="firac"><p><span class="fifue" aria-hidden="true">🔥</span> ${esc(T(r.modo === "week" ? "finRacS" : "finRacD", { n: r.n, v: r.van, m: r.meta }))}</p><div class="fidias">${r.dias.map(d => `<span class="${d.si ? "si" : ""}${d.hoy ? " hoy" : ""}">${esc(d.l)}<i>${d.si ? "✓" : ""}</i></span>`).join("")}</div></div>` : "";
  /* {stars, pct, ok, tot, ms (texto), titulo, jefe, gana: {xp, coins} | null, racha, g} */
  function leccion(o) {
    const g = o.g || g0, G = o.gana, h = o.jefe ? T("slBossWin") : o.pct === 100 && o.tot ? T("finPerf") : T("slDone");
    return `<div class="slend ok fi fiok">${estrellas(o.stars)}${figura(o.vencido || g("celebra"), "", "salta0")}${confeti()}<h2>${esc(h)}</h2><p class="fisub">${o.pct === 100 && !o.jefe ? `${esc(T("slDone"))}<br>` : ""}${esc([o.titulo, o.final, o.ms].filter(Boolean).join(" · "))}</p>
      <div class="slstats">${chuta(cu(o.pct, "", " %"), `${o.ok}/${o.tot} ${T("slRight")}`, 1)}${G ? chuta(cu(G.xp, "+"), "XP", 2) + (G.coins != null ? chuta(cu(G.coins, "+"), T("finMon"), 3) : "") : ""}</div>${racha(o.racha)}</div>`;
  }
  const lista = (F, t) => F && F.length ? `<section class="filis"><h3>${esc(t)}</h3><ul>${F.slice(0, 5).map(x => `<li><b>${esc(x.es)}</b>${x.tr ? `<span>${esc(x.tr)}</span>` : ""}</li>`).join("")}${F.length > 5 ? `<li><span>${esc(T("finMas", { n: F.length - 5 }))}</span></li>` : ""}</ul></section>` : "";
  const barra = (pct, meta) => `<div class="fibar" role="img" aria-label="${pct} % · ${esc(T("finMeta", { n: meta }))}"><p><span>${pct} %</span></p><div><i style="width:${pct}%"></i><u style="left:${meta}%"></u></div><small><span style="left:${Math.max(14, Math.min(86, meta))}%">${esc(T("finMeta", { n: meta }))}</span></small></div>`;
  const faltan = (ok, tot, meta) => Math.max(1, Math.ceil(meta / 100 * tot - 1e-9) - ok);
  /* {pct, meta, ok, tot, falladas: [{es, tr}], titulo, g} */
  function noSuperada(o) {
    const g = o.g || g0, n = faltan(o.ok, o.tot, o.meta);
    return `<div class="slend bad fi fino">${estrellas(0, "chica")}${figura(g("anima"), "", "tarde")}<h2>${esc(T(o.jefe ? "slBossLose" : "slFail"))}</h2><p class="fisub">${esc(T(n === 1 ? "finFalta1" : "finFaltaN", { n }))}</p><div class="slstats fiuno"><div><b>${o.ok}/${o.tot}</b><small>${esc(T("slRight"))}</small></div></div>${barra(o.pct, o.meta)}${lista(o.falladas, T("finMira"))}</div>`;
  }
  const COR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20C5 15 3 12 3 8.500 3 6 5 4 7.500 4 9.500 4 11 5 12 6.500 13 5 14.500 4 16.500 4 19 4 21 6 21 8.500c0 3.500-2 6.500-9 11.500z"/></svg>';
  /* {n (corazones que había), recarga: ms hasta la próxima | 0, ok, tot, titulo, falladas, g, reloj (imagen)} */
  function sinVidas(o) {
    const g = o.g || g0, N = Math.max(1, Math.min(10, o.n || 3));
    return `<div class="slend bad fi fivid"><div class="ficor" role="img" aria-label="0 / ${N}">${Array.from({ length: N }, (_, i) => `<span style="--d:${(0.25 + (N - 1 - i) * (0.8 / N)).toFixed(2)}s;--r:${i % 2 ? 25 : -25}deg">${COR}<i>${COR}</i></span>`).join("")}</div>
      ${figura(g("neutra"), "", "tarde", o.reloj ? `<img class="firel" src="${o.reloj}" alt="">` : "")}<h2>${esc(T("slNoHearts"))}</h2><p class="fisub">${esc(T(o.recarga ? "finVidR" : "slNoHeartsH"))}</p>
      <div class="ficaja"><span><small>${esc(o.recarga ? T("finProx") : o.titulo || "")}</small><b${o.recarga ? ` data-cd="${Math.round(o.recarga)}"` : ""}>${o.recarga ? mmss(o.recarga) : `${o.ok}/${o.tot} ${esc(T("slRight"))}`}</b></span>${COR}</div></div>`;
  }
  /* ---------- con escenario (b6) ---------- */
  const im = (src, ico, cls) => window.ESC ? ESC.img(src, ico, cls, "") : "";
  const cabeza = (k, fondo, mon, ico) => `<div class="cifon gris">${fondo}</div><div class="cifon color">${fondo}</div>`;
  /* ciudad superada (6 s): la limusina huye, la guía devuelve el color, sale el monumento, estrellas y la ciudad siguiente pasa de gris a color */
  function ciudad(o) {
    const s = o.sig, d = o.dice || {}, tx = d.es || d.et || T("cuiDice", { n: o.nom });
    return `<div class="fi ciu cisi claro e-${o.k}">${cabeza(o.k, o.fondo)}<button class="slx" id="slX" aria-label="${esc(T("slBack"))}">✕</button><div class="cicu"><h2>${esc(T("cuiOk", { n: o.nom }))}</h2>${estrellas(o.stars)}<div class="cimon">${im(o.mon, o.ico, "mon")}${im(o.limo, "", "limo")}${im(o.vuela, "", "vuela")}${confeti()}</div>
      <div class="cidi">${im(o.celebra, "🐦", "lina")}<div><p lang="${d.es ? "es" : ""}">${esc(tx)}</p>${d.es && d.et ? `<button type="button" class="btn small" data-fl="et">ET</button>${o.rev ? "" : `<small hidden>🤖 ${esc(o.auto)}</small>`}` : ""}</div></div>
      ${o.tot ? `<div class="slstats">${chuta(cu(o.pct, "", " %"), T("slAcc"), 1)}${o.gana ? chuta(cu(o.gana.xp, "+"), "XP", 2) + (o.gana.coins != null ? chuta(cu(o.gana.coins, "+"), T("finMon"), 3) : "") : ""}</div>` : ""}</div>
      <section class="cihoja">${s ? `<div class="cisig">${im(s.mon, s.ico, "sig")}<p><small>${esc(T("cuiSig"))}</small><b>${esc(s.n)}</b>${s.ab ? "" : `<small>🔒 ${esc(T("ssLockedW"))}</small>`}</p></div>` : `<div class="cisig"><p><b>${esc(T("cuiTodo"))}</b></p></div>`}<button class="btn acc big" id="slNext">${esc(s && s.ab ? T("cuiIr", { n: s.n }) : T("slContinue"))}</button></section></div>`;
  }
  /* no superada (3,7 s): el jefe cruza la pantalla con las palabras y detrás todo queda en gris */
  function ciudadNo(o) {
    const n = faltan(o.ok, o.tot, o.meta);
    return `<div class="fi ciu cino claro e-${o.k}">${cabeza(o.k, o.fondo)}<button class="slx" id="slNext" aria-label="${esc(T("finSalir"))}">✕</button><div class="cicu"><h2>${esc(T("cuiGana", { n: o.quien }))}</h2><p class="fisub">${esc(T("cuiSigue", { n: o.nom }))}</p><div class="cimon">${im(o.mon, o.ico, "mon gris")}${im(o.mon, "", "mon color")}${im(o.roba, "", "roba")}</div>
      <div class="cidi">${im(o.anima, "🐦", "lina")}<div><p>${esc(T("cuiOtra"))}</p></div></div><div class="slstats">${chuta(cu(o.pct, "", " %"), T("cuiTus"), 1)}${chuta(`<b>${o.meta} %</b>`, T("cuiPara"), 2)}</div></div>
      <section class="cihoja"><div class="cisig">${im(o.roba, "", "sig0")}<p><b>${esc(T(n === 1 ? "cuiFalta1" : "cuiFaltaN", { n }))}</b><small>${esc(T("cuiRep", { a: o.ok, b: o.tot }))}</small></p></div><div class="cibot"><button class="btn big" id="slRep">${esc(T("syRepasar"))}</button><button class="btn acc big" id="slRe">${esc(T("cuiOtraB"))}</button></div></section></div>`;
  }
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600); return (h ? h + ":" + String(Math.floor(s / 60) % 60).padStart(2, "0") : Math.floor(s / 60)) + ":" + String(s % 60).padStart(2, "0"); };
  /* números que suben, cuenta atrás y saltar con un toque (los botones siguen siendo botones) */
  function monta(ov) {
    const c = ov.querySelector(".fi"); if (!c) return; const N = [...c.querySelectorAll("[data-cu]")], pon = p => N.forEach(b => { b.textContent = b.dataset.pre + Math.round(+b.dataset.cu * p) + b.dataset.suf; });
    let raf = 0; const salta = () => { c.classList.add("salta"); cancelAnimationFrame(raf); pon(1); };
    if (!quieto() && N.length) { const t0 = performance.now() + (c.classList.contains("cisi") ? 3700 : c.classList.contains("cino") ? 2800 : 950); pon(0); const paso = n => { if (!c.isConnected) return; const p = Math.max(0, Math.min(1, (n - t0) / 900)); pon(1 - Math.pow(1 - p, 3)); if (p < 1) raf = requestAnimationFrame(paso); }; raf = requestAnimationFrame(paso); setTimeout(() => { if (!c.classList.contains("salta")) { cancelAnimationFrame(raf); pon(1); } }, c.classList.contains("ciu") ? 4800 : 2600); }
    ov.addEventListener("pointerdown", e => { if (c.isConnected && !e.target.closest("button,a")) salta(); });
    const cd = c.querySelector("[data-cd]"); if (cd) { const fin = Date.now() + +cd.dataset.cd, tm = setInterval(() => { if (!cd.isConnected) return clearInterval(tm); const r = fin - Date.now(); cd.textContent = mmss(r); if (r <= 0) { clearInterval(tm); c.dispatchEvent(new CustomEvent("vida", { bubbles: true })); } }, 500); }
    return salta;
  }
  return { leccion, noSuperada, sinVidas, ciudad, ciudadNo, monta, estrellas, figura, confeti, racha, barra, lista, faltan, cu, chuta, quieto, setT: f => { TT = f; }, T, esc };
})();
