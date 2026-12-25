/* VD Manager · v0.44-b1 · Colores y Animaciones (fase18r-interfaz.md §2, §6: R2 y R9). Se carga lo primero, para que la página salga ya con sus colores.
   Se guarda en este aparato: localStorage vdmTema = {t: tema, m: "c" claro | "o" oscuro | "e" como el equipo, a: "s" sí | "n" no | "e" como el equipo}. Sin datos ni reglas en Firebase.
   html[data-tema], html[data-modo] ("c"|"o") y html[data-anim] ("s"|"n") mandan en css/tema.css. TEMA.quieto() = no animar. */
window.TEMA = (() => {
  "use strict";
  const TEMAS = ["mediodia", "pulida", "azulejo", "bosque"], MODOS = ["c", "o", "e"], ANIMS = ["s", "n", "e"], H = document.documentElement;
  const mq = q => { try { return matchMedia(q); } catch (e) { return { matches: false }; } }, osc = mq("(prefers-color-scheme: dark)"), red = mq("(prefers-reduced-motion: reduce)");
  let S = { t: "mediodia", m: "c", a: "e" };
  try { const x = JSON.parse(localStorage.getItem("vdmTema") || "null"); if (x) S = { t: TEMAS.includes(x.t) ? x.t : S.t, m: MODOS.includes(x.m) ? x.m : S.m, a: ANIMS.includes(x.a) ? x.a : S.a }; } catch (e) {}
  const modo = () => S.m === "e" ? (osc.matches ? "o" : "c") : S.m, quieto = () => S.a === "n" || (S.a === "e" && red.matches);
  function pon() {
    H.dataset.tema = S.t; H.dataset.modo = modo(); H.dataset.anim = quieto() ? "n" : "s";
    const m = document.querySelector('meta[name="theme-color"]'), c = m && getComputedStyle(H).getPropertyValue("--bg").trim(); if (c) m.content = c;      // barra del móvil
  }
  [osc, red].forEach(q => { const f = () => { pon(); pinta(); }; if (q.addEventListener) q.addEventListener("change", f); else if (q.addListener) q.addListener(f); });
  window.addEventListener("storage", e => { if (e.key !== "vdmTema" || !e.newValue) return; try { S = Object.assign(S, JSON.parse(e.newValue)); pon(); pinta(); } catch (x) {} });      // otra pestaña
  const set = (k, v) => { if (!({ t: TEMAS, m: MODOS, a: ANIMS })[k].includes(v)) return; S[k] = v; try { localStorage.setItem("vdmTema", JSON.stringify(S)); } catch (e) {} pon(); pinta(); };
  /* ---------- panel: en Ajustes y en la ventana 🎨 de los alumnos ---------- */
  let T = k => k; const CAJAS = new Set();
  const seg = (k, l, L) => `<div class="tmseg" role="group" aria-label="${T(l)}">${L.map(([v, n]) => `<button type="button" data-tm="${k}:${v}" aria-pressed="${S[k] === v}">${T(n)}</button>`).join("")}</div>`;
  const html = () => `<h2 class="tmh">🎨 ${T("tmT")}</h2><p class="muted tmp">${T("tmH")}</p>
    <div class="tmcards">${TEMAS.map(x => `<button type="button" class="tmcard" data-tm="t:${x}" aria-pressed="${S.t === x}"><span class="tmmini" data-tema="${x}" data-modo="${modo()}" aria-hidden="true"><i><b></b><b></b><b></b></i><i><u><b></b><b></b></u><s></s></i></span><span class="tmn">${T("tm_" + x)}</span></button>`).join("")}</div>
    ${seg("m", "tmModo", [["c", "tmClaro"], ["o", "tmOscuro"], ["e", "tmEquipo"]])}
    <h2 class="tmh">${T("tmAnim")}</h2>${seg("a", "tmAnim", [["s", "tmSi"], ["n", "tmNo"], ["e", "tmEquipo"]])}`;
  function pinta() {
    CAJAS.forEach(el => { if (!el.isConnected) return CAJAS.delete(el); const f = el.contains(document.activeElement) && document.activeElement.dataset.tm; el.innerHTML = html(); if (f) { const b = el.querySelector(`[data-tm="${f}"]`); if (b) b.focus(); } });
  }
  function panel(el, t) { if (t) T = t; CAJAS.add(el); if (!el.dataset.tmw) { el.dataset.tmw = 1; el.addEventListener("click", e => { const b = e.target.closest("[data-tm]"); if (b) set(...b.dataset.tm.split(":")); }); } pinta(); }
  pon(); document.addEventListener("DOMContentLoaded", pon);
  return { get: () => ({ ...S }), set, panel, quieto, modo, TEMAS };
})();
