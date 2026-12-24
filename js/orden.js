/* VD Manager · «Ordenar por» (v0.43-b1.2) → window.ORD. La única forma de ordenar listas, carpetas y ventanas de elegir en toda la app.
   - ORD.cmp(a, b): dos nombres. Los números van por su valor, también dentro del nombre: 9 antes que 10, «Tema 9» antes que «Tema 10», «5.2» antes que «5.10». Sin distinguir mayúsculas ni tildes (solo desempatan).
   - Cada sección tiene su orden: {k: por qué se ordena, d: 1 ascendente | -1 descendente}. Se recuerda en este navegador (localStorage vdmOrd:{sección}); si no hay, vale el que ya tenía elegido antes de esta versión.
   - ORD.sort(sección, lista, dato): dato(x) → {n: nombre, c: nº de elementos, cr: creado, up: modificado, man: orden a mano, due: fecha de entrega, cur: curso}. Lo que no tiene fecha va siempre al final; los empates, por nombre.
   - ORD.html(sección): el desplegable y el botón ↑↓. ORD.def(sección, pinta): qué repintar al cambiarlo. Las flechas ‹ › (js/nav.js) siguen la lista tal como queda.
   No usa Firebase ni toca los datos. */
window.ORD = (function () {
  "use strict";
  const A = new Intl.Collator("es", { numeric: true, sensitivity: "base" }), Z = new Intl.Collator("es", { numeric: true }), txt = v => String(v == null ? "" : v).trim();
  const cmp = (a, b) => { a = txt(a); b = txt(b); return A.compare(a, b) || Z.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0); };
  /* k: opciones, en orden · d: de serie · c: cómo se llama lo que se cuenta · id: el del desplegable */
  const SEC = {
    fc: { k: "n c cr up man", d: ["n", 1], c: "fichas", id: "vlSort" }, set: { k: "n c cr up", d: ["up", -1], c: "preg", id: "bSort" }, cl: { k: "n c cr up", d: ["up", -1], c: "elem", id: "clSort" },
    vid: { k: "n c cr up", d: ["up", -1], c: "preg", id: "vdSort" }, fav: { k: "n c cr up", d: ["n", 1], c: "elem", id: "favSort" }, hw: { k: "due n c cr up", d: ["due", 1], c: "preg", id: "hwSort" },
    hwc: { k: "due n c cr up", d: ["due", -1], c: "preg", id: "hwSort" }, st: { k: "cur n c cr up", d: ["cur", 1], c: "etapas", id: "stSort" }, com: { k: "n c cr up", d: ["up", -1], c: "elem", id: "cmO" }, img: { k: "n c cr up", d: ["n", 1], c: "pal", id: "iSort" }
  };
  const FECHA = { cr: 1, up: 1, due: 1 }, KEY = s => "vdmOrd:" + s, R = {}, M = {};
  const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  /* lo que ya tenía elegido con los desplegables de antes */
  const ANTES = { set: ["vdmSort"], cl: ["vdmClSort"], fc: ["vlSort"] }, VIEJO = { az: ["n", 1], za: ["n", -1], created: ["cr", -1], updated: ["up", -1], name: ["n", 1], date: ["up", -1], manual: ["man", 1] };
  function get(s) {
    if (M[s]) return M[s]; const S = SEC[s], L = S.k.split(" "), v = lee(KEY(s)); if (v && L.includes(v.k)) return (M[s] = { k: v.k, d: v.d === -1 && v.k !== "man" ? -1 : 1 });
    const x = ANTES[s] && VIEJO[lee(ANTES[s][0])], y = x && L.includes(x[0]) ? x : S.d; return (M[s] = { k: y[0], d: y[1] });
  }
  function set(s, k, d) {
    if (!SEC[s] || !SEC[s].k.split(" ").includes(k)) return; M[s] = { k, d: k === "man" ? 1 : d || (k === "cr" || k === "up" ? -1 : 1) };
    try { localStorage.setItem(KEY(s), JSON.stringify(M[s])); } catch (e) {} if (R[s]) R[s](); pinta(s);
  }
  function sort(s, lista, dato) {
    const { k, d } = get(s), f = FECHA[k], L = lista.map(x => { const v = dato(x) || {}; return { x, n: v.n, v: k === "n" ? v.n : v[k] }; }), falta = v => v == null || v === "" || (f && !(+v > 0));
    return L.sort((a, b) => { if (k === "n") return d * cmp(a.v, b.v); const fa = falta(a.v), fb = falta(b.v); if (fa || fb) return fa - fb || cmp(a.n, b.n);
      return d * (k === "cur" ? cmp(a.v, b.v) : (+a.v || 0) - (+b.v || 0)) || cmp(a.n, b.n); }).map(y => y.x);
  }
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let t = k => k; const nom = (s, k) => k === "c" ? t("ordC_" + SEC[s].c) : k === "cr" && s === "com" ? t("ordPub") : t("ordK_" + k);
  function dentro(s) {
    const S = SEC[s], { k, d } = get(s), g = FECHA[k] ? "f" : k === "c" ? "c" : "n", man = k === "man", q = t(d > 0 ? "ordAsc" : "ordDesc") + ": " + t("ordD_" + g + (d > 0 ? "1" : "0"));
    return `<select class="field ordk" id="${S.id}" title="${esc(t("ordPor"))}" aria-label="${esc(t("ordPor"))}">${S.k.split(" ").map(x => `<option value="${x}"${x === k ? " selected" : ""}>${esc(nom(s, x))}</option>`).join("")}</select><button type="button" class="btn small ordd" data-ordd="${d}"${man ? " disabled" : ""} title="${esc(man ? t("ordK_man") : q)}" aria-label="${esc(man ? t("ordK_man") : q + ". " + t("ordCambia"))}">${d > 0 ? "↑" : "↓"}${man ? "" : ` <small>${esc(t("ordD_" + g + (d > 0 ? "1" : "0")))}</small>`}</button>`;
  }
  const html = s => `<span class="ordw" data-ordw="${s}">${dentro(s)}</span>`;
  /* lo que está fijo en index.html, y el foco: al cambiar el orden, la lista entera se repinta y el teclado sigue donde estaba */
  function pinta(s) { document.querySelectorAll(s ? `[data-ordw="${s}"]` : "[data-ordw]").forEach(e => { e.innerHTML = dentro(e.dataset.ordw); }); }
  const foco = (s, q) => { const e = [...document.querySelectorAll(`[data-ordw="${s}"] ${q}`)].find(x => x.offsetParent !== null); if (e) e.focus({ preventScroll: true }); };
  document.addEventListener("change", e => { const w = e.target.closest && e.target.closest(".ordw"); if (!w || !e.target.matches("select")) return; const s = w.dataset.ordw; set(s, e.target.value); foco(s, "select"); });
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-ordd]"), w = b && b.closest(".ordw"); if (!w || b.disabled) return; const s = w.dataset.ordw, o = get(s); set(s, o.k, -o.d); foco(s, "button"); });
  /* la fecha de creación de lo que no la guarda (carpetas antiguas): va en su identificador (Date.now() en base 36) */
  const nace = (id, x) => { if (x && +x.createdAt > 0) return +x.createdAt; const n = parseInt(String(id || "").slice(0, 8), 36); return n > 1.6e12 && n < Date.now() + 864e5 ? n : 0; };
  return { cmp, get, set, sort, html, pinta, nace, def: (s, f) => { R[s] = f; }, init: f => { t = f; }, SEC };
})();
