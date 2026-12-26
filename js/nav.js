/* VD Manager · ‹ 3 / 12 › (v0.42-b1.2; navegacion.md). index.html lo arranca con VDNav(VDM) → window.NAV.
   Pasar al set, Flashcards, actividad, vídeo, deber, informe, liga o publicación de al lado sin volver a la lista. Botones junto a «← Volver» y Alt+← / Alt+→
   (también mientras se escribe). En los extremos se apaga: no da la vuelta ni crea nada.
   - Cada pantalla se apunta una vez: NAV.def(clase, {ids(id) → vecinos si no se viene de la lista, hay(id), nombre(id), abrir(id) → guarda lo que haya y abre}).
   - ORDEN: el de la lista de la que se viene (misma carpeta, orden y búsqueda). La lista lo da al pintarse, NAV.orden(clase, ids), y se queda quieto mientras se edita:
     si está por fecha, guardar un set no lo cambia de sitio a mitad de camino.
   - v0.44-b6.1 · «Duplicar» y «Nuevo» junto a las flechas (Flashcards, Sets, Actividades y Vídeos): def también admite dup(id) → id de la copia (guarda antes lo que haya)
     y nuevo(id) → empieza otro del mismo tipo y en la misma carpeta; tit = clave del nombre entero («Nuevas flashcards»…). La copia se abre y queda detrás del original.
   - También: el efecto al mover una ficha (NAV.arrastra) y el destello de lo que acaba de cambiar de sitio (NAV.brilla). */
window.VDNav = V => {
  const { t, esc } = V, K = {}, O = {}; let yendo = false;
  const $ = id => document.getElementById(id), hojas = () => document.querySelector(".exsheet") || $("infBox") || ($("modal") && $("modal").classList.contains("on") ? $("modal") : null);
  const def = (k, o) => { K[k] = o; };
  const orden = (k, ids) => { if (!yendo && !hojas()) O[k] = ids.slice(); };                 // con una ventana encima, la lista de detrás se repinta sola: no cuenta
  function lista(k, id) {
    const o = K[k]; if (!o) return []; let L = (O[k] || []).filter(o.hay);
    if (!L.includes(id)) { L = (o.ids(id) || []).filter(o.hay); O[k] = L.slice(); } return L;
  }
  const lado = (k, id, d) => { const L = lista(k, id), i = L.indexOf(id); return i < 0 ? null : L[i + d] || null; };
  /* propio: la ventana guarda ella y luego llama a NAV.salta (plantillas); si no, el clic lo lleva este archivo */
  function html(k, id, { propio = false } = {}) {
    if (id == null || !K[k]) return ""; const L = lista(k, id), i = L.indexOf(id), o = K[k]; if (i < 0) return "";
    const ac = propio || !o.dup ? "" : `<span class="nvacc">${[["dup", "⧉", t("duplicate"), t("duplicate")], ["nuevo", "＋", t("nvNuevo"), t(o.tit)]].map(([a, ic, tx, n]) => `<button type="button" class="btn small" data-nva="${a}" data-nvk="${esc(k)}" data-nvi="${esc(id)}" title="${esc(n)}" aria-label="${esc(n)}"><span aria-hidden="true">${ic}</span><span class="nvtx">${esc(tx)}</span></button>`).join("")}</span>`; if (L.length < 2) return ac;
    const b = (d, ch, key) => { const to = L[i + d], n = to ? t(d < 0 ? "nvPrevN" : "nvNextN", { n: K[k].nombre(to) || "—" }) : t(d < 0 ? "nvPrev" : "nvNext");
      return `<button type="button" class="btn small" data-nvd="${d}"${propio ? "" : ` data-nvk="${esc(k)}" data-nvi="${esc(id)}"`} ${to ? "" : "disabled"} title="${esc(n)} (Alt+${key})" aria-label="${esc(n)}">${ch}</button>`; };
    return `<span class="sewnav nvnav">${b(-1, "‹", "←")}<span class="muted sewnavn">${i + 1} / ${L.length}</span>${b(1, "›", "→")}</span>${ac}`;
  }
  async function salta(k, to, L) { if (yendo || !to || !K[k]) return; yendo = true; if (L) O[k] = L.slice(); try { await K[k].abrir(to); } catch (e) { console.error(e); V.toast(t("loadError"), true); } finally { yendo = false; } }
  const ir = (k, id, d) => salta(k, lado(k, id, d), lista(k, id));
  async function copia(k, id) {
    if (yendo) return; yendo = true; let n = null; const L = lista(k, id).slice(); try { if (window.NUEVO && NUEVO.abierto()) await NUEVO.guardar();      // duplicar lo recién creado es quedárselo: no se pregunta con la copia ya hecha
      n = await K[k].dup(id); for (let i = 0; n && i < 60 && !K[k].hay(n); i++) await new Promise(r => setTimeout(r, 50)); } catch (e) { console.error(e); V.toast(t("saveError"), true); } finally { yendo = false; }
    if (n) { L.splice(L.indexOf(id) + 1, 0, n); await salta(k, n, L); }
  }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-nvk]"); if (b && b.dataset.nva) { e.preventDefault(); const { nvk: k, nvi: id } = b.dataset; return void (b.dataset.nva === "dup" ? copia(k, id) : yendo || K[k].nuevo(id)); }
    if (b && !b.disabled) { e.preventDefault(); ir(b.dataset.nvk, b.dataset.nvi, +b.dataset.nvd); } });
  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    const d = e.key === "ArrowLeft" ? -1 : 1; if ($("menu") && $("menu").classList.contains("on") || document.querySelector(".ovl")) return;
    if (window.SE && SE.win() && !($("modal") && $("modal").classList.contains("on"))) { e.preventDefault(); return SE.navWin(d); }
    const raiz = $("modal") && $("modal").classList.contains("on") ? $("modal") : hojas() || $("sDash"); if (!raiz || (raiz.id === "sDash" && !raiz.classList.contains("on"))) return;
    const L = [...raiz.querySelectorAll(".nvnav [data-nvd]")].filter(b => b.offsetParent !== null); if (!L.length) return;        // sin flechas aquí: Alt+← sigue siendo «Atrás» del navegador
    e.preventDefault(); if (e.repeat) return; const b = L.find(x => +x.dataset.nvd === d); if (!b || b.disabled) return;
    const a = document.activeElement; if (a && a !== document.body) try { a.blur(); } catch (x) {}                                   // lo que se está escribiendo se da por terminado
    b.click();
  });

  /* ---------- mover una ficha: se levanta, las demás se apartan con un gesto corto y al soltarla brilla ---------- */
  const quieto = () => TEMA.quieto();
  const coge = el => { el.classList.add("nvmov"); document.body.classList.add("nvagarra"); };
  /* la fila va detrás del dedo o del ratón: se mira el sitio de cada fila en la página (offsetTop), no el que se ve mientras se desliza. sel = filas entre las que se puede poner */
  function mueve(caja, fila, y, sel) {
    if (y < 70) window.scrollBy(0, -12); else if (y > window.innerHeight - 70) window.scrollBy(0, 12);
    const yy = y - caja.getBoundingClientRect().top, L = [...caja.querySelectorAll(sel)].filter(x => x !== fila), top = x => x.offsetTop - (x.offsetParent === caja ? 0 : caja.offsetTop);
    const u = L[L.length - 1]; if (!u) return; const r = L.find(x => yy < top(x) + x.offsetHeight / 2) || null, hijos = [...caja.children];
    let sig = fila.nextElementSibling; while (sig && !L.includes(sig)) sig = sig.nextElementSibling; if (r === sig) return;
    let ref = r; if (!r) { ref = u.nextElementSibling; while (ref && ref.dataset.det) ref = ref.nextElementSibling; }                    // al final: detrás de la última (y de su desplegable)
    const O2 = hijos.filter(x => x !== fila), y0 = quieto() || !fila.animate ? null : O2.map(x => x.offsetTop); caja.insertBefore(fila, ref);
    if (y0) O2.forEach((x, i) => { const dy = y0[i] - x.offsetTop; if (dy) x.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 160, easing: "ease-out" }); });
  }
  const suelta = el => { if (el) el.classList.remove("nvmov"); document.body.classList.remove("nvagarra"); };
  /* arrastra(e, {caja, fila, sel, fin}): se escucha en la ventana, porque al cambiar la fila de sitio el asa pierde el ratón, y soltar fuera de la lista también vale */
  function arrastra(e, o) {
    e.preventDefault(); coge(o.fila); let vivo = true;
    const mover = x => { if (x.pointerId === e.pointerId) mueve(o.caja, o.fila, x.clientY, o.sel); };
    const fin = x => { if (!vivo || x.pointerId !== e.pointerId) return; vivo = false; window.removeEventListener("pointermove", mover); ["pointerup", "pointercancel"].forEach(k => window.removeEventListener(k, fin)); suelta(o.fila); o.fin(); };
    window.addEventListener("pointermove", mover); ["pointerup", "pointercancel"].forEach(k => window.addEventListener(k, fin));
  }
/* brilla(selector): la lista se puede repintar al llegar el guardado; el destello sigue por donde iba en la fila nueva */
  function brilla(sel) {
    const t0 = performance.now(), pon = () => { const ya = performance.now() - t0, el = document.querySelector(sel); if (ya > 950) { if (el) el.classList.remove("nvbrilla"); return; }
      if (el && !el.classList.contains("nvbrilla")) { el.style.setProperty("--nvd", -Math.round(ya) + "ms"); el.classList.add("nvbrilla"); } setTimeout(pon, 60); }; pon();
  }
  return { def, orden, lista, lado, html, ir, salta, arrastra, brilla, _: { K, O } };
};
