/* VD Manager · 14F-1 · 🧲 Actividades de clase (fase14.md §2.42, §2.44; fase14f.md §3). index.html lo arranca con VDClase(VDM) → window.CL.
   - Pestaña propia: la lista es la de Sets (misma tarjeta y ⋯) con solo las actividades (sets con motor "cl"); carpetas compartidas con Sets (G1).
   - Datos: sets/{id} = {motor: "cl", creacion: "clase", tipo, titulo, desc, carpeta, portada, n, vis, fav, ind, createdAt, updatedAt} · setx/{id} = la actividad
     (js/tablero.js). Sin migración ni reglas nuevas.
   - Editor de una página (borrador hasta el título o el primer elemento, guardado automático) · ▶ Jugar a pantalla completa con ⚙ discreta,
     «¿quién sale?» (apodos de un grupo o lista pegada) y equipos · 👤 Individual (copia en pub/fc con kind "cl") · P1: actividad ↔ set (copias)
     y fila «🧲 Actividades de clase» en ▶ Jugar de un set y de Flashcards (en memoria, sin guardar). */
window.VDClase = function (V) {
  "use strict";
  const { $, esc, t, toast, openModal, confirmBox, openMenu, rid, norm } = V;
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const TB = () => window.TABLERO, LS = () => window.LEERSET;
  const P = p => `teachers/${V.user.uid}/${p}`;
  const vals = o => Array.isArray(o) ? o.filter(x => x != null) : o && typeof o === "object" ? Object.keys(o).sort((a, b) => (+a) - (+b)).map(k => o[k]).filter(x => x != null) : [];
  const TIPOS = ["relaciona", "clasifica", "ordena", "memory"];
  const ico = k => (TB() && TB().ICO[k]) || "🧲";
  const tName = k => t("clT_" + k);
  const LANGS = ["es", "et", "en", "ru"];
  const lName = l => t("vlLang_" + l);
  const ST = { cur: V.LSget("vdmClFolder", "") || "", q: "", sort: V.LSget("vdmClSort", "updated") || "updated", ed: null, pl: null };
  const SETS = () => (V.sets && V.sets()) || {};
  const isCl = h => !!h && h.motor === "cl";
  const titleOf = h => (h && (h.titulo || h.name)) || "—";
  const cuenta = (tipo, x) => TB() ? TB().cuenta(tipo, x) : 0;
  const label = h => ico(h.tipo) + " " + tName(h.tipo) + " · " + t(h.tipo === "relaciona" || h.tipo === "memory" ? "clNPares" : "clNElem", { n: h.n || 0 });

  /* ======================= LISTA (pestaña 🧲) ======================= */
  function list() { return Object.entries(SETS()).filter(([, h]) => isCl(h)).map(([id, h]) => Object.assign({ id }, h)); }
  function render() {
    const el = $("pCl"); if (!el || V.MAIN() !== "cl") return;
    if (ST.ed) return renderEd();
    const all = list(), q = norm(ST.q), folders = V.bfolders(), cur = folders[ST.cur] ? ST.cur : "";
    const byName = (a, b) => titleOf(a).localeCompare(titleOf(b), "es", { sensitivity: "base", numeric: true });
    const SORT = { az: byName, za: (a, b) => byName(b, a), created: (a, b) => (b.createdAt || 0) - (a.createdAt || 0), updated: (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0) };
    const arr = all.filter(h => q ? norm(titleOf(h)).includes(q) : ((h.carpeta && folders[h.carpeta]) ? h.carpeta : "") === cur).sort(SORT[ST.sort] || SORT.updated);
    const fl = q ? [] : V.bfSorted(cur), path = V.bfPath(cur);
    const inF = id => { const ids = V.bfDesc(id); return all.filter(h => ids.has(h.carpeta || "x")).length; };
    el.innerHTML = `<div class="row clhead"><h2 style="margin:0">🧲 ${esc(t("nv_cl"))}</h2><span class="sp"></span>
        <button class="btn acc" id="clNew">➕ ${esc(t("clNew"))}</button><button class="btn small" id="clNewF">${esc(t("bfNew"))}</button></div>
      <p class="muted" style="margin:4px 0 10px">${esc(t("clHelp"))}</p>
      <div class="row"><input class="field" id="clQ" type="search" placeholder="${esc(t("searchPh"))}" value="${esc(ST.q)}" style="flex:1;min-width:160px">
        <select class="field" id="clSort">${[["updated", "sortUpdated"], ["created", "sortCreated"], ["az", "sortAZ"], ["za", "sortZA"]].map(([k, l]) => `<option value="${k}"${ST.sort === k ? " selected" : ""}>${esc(t(l))}</option>`).join("")}</select></div>
      ${q ? "" : `<div class="crumbs">${`<button class="crumb${cur ? "" : " on"}" data-clcrumb="">${esc(t("nv_cl"))}</button>` + path.map((p, i) => `<span class="sep">›</span><button class="crumb${i === path.length - 1 ? " on" : ""}" data-clcrumb="${p.id}">${esc(p.name)}</button>`).join("")}</div>`}
      <div class="blist grid" id="clFolders">${fl.map(f => `<div class="bcard bfold"><div class="bcov" data-clf="${f.id}">📁</div><div class="bbody"><div class="bname" data-clf="${f.id}" style="cursor:pointer">${esc(f.name)}</div><div class="bmeta">${esc(t("clInF", { n: inF(f.id) }))}</div></div></div>`).join("")}</div>
      <div class="blist grid" id="clList">${arr.map(h => V.setCardHTML(h, false, "cl")).join("") || `<div class="empty muted" style="grid-column:1/-1">${esc(t(all.length ? (q ? "noMatchesBanks" : "bfEmpty") : "clEmpty"))}</div>`}</div>`;
    V.hydrate(el);
    $("clNew").onclick = () => newModal();
    $("clNewF").onclick = () => V.bfModal(null, cur);
    $("clQ").oninput = e => { ST.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $("clQ"); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (er) {} } };
    $("clSort").onchange = e => { ST.sort = e.target.value; V.LSset("vdmClSort", ST.sort); render(); };
  }
  document.addEventListener("click", e => {
    if (!e.target.closest("#pCl")) return;
    const cr = e.target.closest("[data-clcrumb]"); if (cr) { ST.cur = cr.dataset.clcrumb; V.LSset("vdmClFolder", ST.cur); return render(); }
    const fo = e.target.closest("[data-clf]"); if (fo) { ST.cur = fo.dataset.clf; V.LSset("vdmClFolder", ST.cur); return render(); }
    if (e.target.closest("#clList")) V.sets14Click(e);
  });
  async function newModal() {
    const k = await openModal(`<h2>➕ ${esc(t("clNew"))}</h2><p class="muted" style="margin-top:0">${esc(t("clNewH"))}</p>
      <div class="gcards cltypes">${TIPOS.map(k => `<button class="gcard" data-clt="${k}"><div class="gico">${ico(k)}</div><h3>${esc(tName(k))}</h3><p>${esc(t("clD_" + k))}</p></button>`).join("")}</div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { wide: true, onOpen: (m, done) => m.querySelectorAll("[data-clt]").forEach(b => b.onclick = () => done(b.dataset.clt)) });
    if (k) create(k);
  }

  /* ======================= EDITOR (una página) ======================= */
  const E0 = () => ({ t: "" });
  const blank = tipo => tipo === "relaciona" || tipo === "memory" ? { pares: [0, 1, 2].map(() => ({ a: E0(), b: E0() })) } : tipo === "clasifica" ? { grupos: [0, 1].map(() => ({ fondo: E0(), items: [E0(), E0()] })) } : { items: [E0(), E0(), E0()] };
  /* el editor guarda también las filas vacías mientras se escribe (las quita TABLERO.norm al jugar) */
  function edNorm(tipo, x) {
    const o = TB().norm(tipo, x), keep = (L, f) => vals(L).map(f);
    const C = c => TB().carta(c);
    if (tipo === "relaciona" || tipo === "memory") o.pares = keep(x.pares, p => ({ a: C(p && p.a), b: C(p && p.b) }));
    if (tipo === "relaciona") o.extra = keep(x.extra, C).slice(0, 3);
    if (tipo === "clasifica") o.grupos = keep(x.grupos, g => ({ fondo: C(g && g.fondo), items: keep(g && g.items, C) }));
    if (tipo === "ordena") o.items = keep(x.items, C);
    return o;
  }
  function create(tipo, pre) {
    pre = pre || {};
    ST.ed = { id: null, tipo, head: { motor: "cl", creacion: "clase", tipo, titulo: pre.titulo || "", desc: "", carpeta: pre.carpeta != null ? pre.carpeta : ST.cur }, x: edNorm(tipo, pre.x || blank(tipo)), st: "", tm: null, dirty: false };
    if (pre.x) ST.ed.dirty = true;
    goTab(); if (pre.x && pre.titulo) save(true);
    setTimeout(() => { const i = $("clEdT"); if (i && !i.value) i.focus(); }, 40);
  }
  async function edit(id) {
    const h = SETS()[id]; if (!isCl(h)) return;
    let x = null; try { x = await B.get(P("setx/" + id)); } catch (e) { console.error(e); return toast(t("loadError"), true); }
    ST.ed = { id, tipo: h.tipo, head: Object.assign({}, h), x: edNorm(h.tipo, x || {}), st: "saved", tm: null, dirty: false };
    goTab();
  }
  async function goTab() { if (V.MAIN() !== "cl") await V.setMain("cl"); else render(); window.scrollTo(0, 0); V.navPush(); }
  async function leave() { if (ST.ed && ST.ed.dirty) await save(true); ST.ed = null; }
  async function back() { await leave(); render(); V.navPush(); }
  const hasContent = E => !!(E.head.titulo || cuenta(E.tipo, TB().norm(E.tipo, E.x)));
  function touch() { const E = ST.ed; if (!E) return; E.dirty = true; clearTimeout(E.tm); E.tm = setTimeout(() => save(), 700); stat(); }
  async function save(now) {
    const E = ST.ed; if (!E) return true; clearTimeout(E.tm);
    if (!E.dirty) return true; if (!E.id && !hasContent(E)) return true;               // borrador: no se escribe nada hasta el título o el primer elemento
    const id = E.id || rid(), t0 = B.now(), x = JSON.parse(JSON.stringify(E.x)), n = cuenta(E.tipo, TB().norm(E.tipo, x));
    const head = Object.assign({}, E.head, { motor: "cl", creacion: "clase", tipo: E.tipo, titulo: E.head.titulo || t("clUntitled"), n, updatedAt: t0 });
    if (!E.id) head.createdAt = t0;
    E.saving = true; E.st = "saving"; stat();
    try { await B.update("", { [P("sets/" + id)]: head, [P("setx/" + id)]: x }); E.id = id; E.head = head; E.dirty = false; E.st = "saved"; }
    catch (e) { console.error(e); E.st = "err"; }
    E.saving = false; stat(); return E.st === "saved";
  }
  function stat() { const s = $("clEdSt"), E = ST.ed; if (!s || !E) return; s.className = "muted clst " + (E.st || ""); s.textContent = E.st === "err" ? "⚠ " + t("clNotSaved") : E.dirty ? "… " + t("clSaving") : E.id ? "✔ " + t("clSaved") : t("clDraft"); }

  /* una casilla: imagen · texto · 🔊 (nada · voz · grabado) */
  const casH = (path, c, ph) => { c = c || {}; const snd = c.aud ? "🎙" : c.voz ? "🗣" : "🔇";
    return `<div class="clcas" data-cas="${path}"><button class="clim${c.img ? " on" : ""}" data-casimg="1" title="${esc(t("clImg"))}" aria-label="${esc(t("clImg"))}">${c.img ? `<img data-img="${esc(c.img)}" alt="">` : "🖼"}</button>
      <input class="field" data-castx="1" value="${esc(c.t || "")}" placeholder="${esc(ph || "")}" maxlength="120"><button class="clsnd${c.aud || c.voz ? " on" : ""}" data-cassnd="1" title="${esc(t("clSnd"))}" aria-label="${esc(t("clSnd"))}">${snd}</button></div>`; };
  const getAt = (o, path) => path.split(".").reduce((a, k) => a == null ? a : a[k], o);
  const setAt = (o, path, v) => { const ks = path.split("."), last = ks.pop(), par = ks.reduce((a, k) => a[k], o); par[last] = v; };
  const langSel = (id, v) => `<select class="field" id="${id}">${LANGS.map(l => `<option value="${l}"${l === v ? " selected" : ""}>${esc(lName(l))}</option>`).join("")}</select>`;
  function renderEd() {
    const el = $("pCl"), E = ST.ed, x = E.x, tp = E.tipo, two = tp === "relaciona" || tp === "memory";
    const miss = TB().valida(tp, x), n = cuenta(tp, TB().norm(tp, x));
    const opt = (k, on, l) => `<label class="clopt"><input type="checkbox" data-opt="${k}" ${on ? "checked" : ""}> ${esc(t(l))}</label>`;
    const sel = (k, v, L) => `<label class="clopt">${esc(t("clO_" + k))} <select class="field" data-opts="${k}">${L.map(([val, l]) => `<option value="${val}"${v === val ? " selected" : ""}>${esc(t(l))}</option>`).join("")}</select></label>`;
    let rows = "";
    if (two) rows = `<div class="clrows" id="clRows">${x.pares.map((p, i) => `<div class="clrow" data-row="${i}"><span class="clnum">${i + 1}</span>${casH("pares." + i + ".a", p.a, t("clSideA") + " · " + lName(x.lados[0]))}<span class="clarr">↔</span>${casH("pares." + i + ".b", p.b, t("clSideB") + " · " + lName(x.lados[1]))}
        <span class="clmv"><button class="btn icon" data-up="${i}" aria-label="↑">↑</button><button class="btn icon" data-dn="${i}" aria-label="↓">↓</button><button class="btn icon" data-del="${i}" aria-label="${esc(t("delete"))}">🗑</button></span></div>`).join("")}</div>
      <div class="row"><button class="btn small" id="clAdd">＋ ${esc(t("clAddPar"))}</button><span class="muted" style="font-size:13px">Ctrl+Enter</span></div>
      ${tp === "relaciona" ? `<h3 class="clh3">${esc(t("clExtra"))}</h3><div class="clrows">${x.extra.map((c, i) => `<div class="clrow" data-xrow="${i}">${casH("extra." + i, c, t("clExtraPh"))}<button class="btn icon" data-xdel="${i}" aria-label="${esc(t("delete"))}">🗑</button></div>`).join("")}</div>${x.extra.length < 3 ? `<button class="btn small" id="clAddX">＋ ${esc(t("clAddExtra"))}</button>` : ""}` : ""}`;
    else if (tp === "clasifica") rows = `<div class="clgroups">${x.grupos.map((g, gi) => `<div class="clgrp c${gi % 8}"><div class="clgh"><b>${esc(t("clGroup"))} ${gi + 1}</b>${casH("grupos." + gi + ".fondo", g.fondo, t("clGroupPh"))}<button class="btn icon" data-gdel="${gi}" aria-label="${esc(t("delete"))}">🗑</button></div>
        ${g.items.map((c, i) => `<div class="clrow" data-grow="${gi}.${i}">${casH("grupos." + gi + ".items." + i, c, t("clItemPh"))}<button class="btn icon" data-gidel="${gi}.${i}" aria-label="${esc(t("delete"))}">🗑</button></div>`).join("")}
        <button class="btn small" data-giadd="${gi}">＋ ${esc(t("clAddItem"))}</button></div>`).join("")}</div><button class="btn small" id="clAddG">＋ ${esc(t("clAddGroup"))}</button>`;
    else rows = `<p class="muted" style="margin:4px 0">${esc(t("clOrdH"))}</p><div class="clrows" id="clRows">${x.items.map((c, i) => `<div class="clrow" data-row="${i}"><span class="clnum">${i + 1}</span>${casH("items." + i, c, t("clItemPh"))}
        <span class="clmv"><button class="btn icon" data-up="${i}" aria-label="↑">↑</button><button class="btn icon" data-dn="${i}" aria-label="↓">↓</button><button class="btn icon" data-del="${i}" aria-label="${esc(t("delete"))}">🗑</button></span></div>`).join("")}</div>
      <div class="row"><button class="btn small" id="clAdd">＋ ${esc(t("clAddItem"))}</button><span class="muted" style="font-size:13px">Ctrl+Enter</span></div>`;
    const opts = [];
    opts.push(sel("corr", x.corr, [["momento", "clCorrNow"], ["final", "clCorrEnd"]]));
    opts.push(sel("tam", x.tam, [["S", "clTamS"], ["M", "clTamM"], ["L", "clTamL"]]));
    if (tp === "relaciona") { opts.push(sel("orient", x.orient, [["v", "clOrV"], ["h", "clOrH"]])); opts.push(opt("colores", x.colores, "clColores")); }
    if (tp === "clasifica") { opts.push(sel("mostrar", x.mostrar, [["una", "clShowOne"], ["todas", "clShowAll"]])); opts.push(sel("orden", x.orden, [["azar", "clOrdAzar"], ["turnos", "clOrdTurn"]])); }
    if (tp === "ordena") { opts.push(sel("modo", x.modo, [["vertical", "clModeV"], ["horizontal", "clModeH"], ["libre", "clModeL"]])); opts.push(opt("numeros", x.numeros, "clNums")); }
    if (tp === "memory") opts.push(opt("ocultar", x.ocultar, "clHide"));
    opts.push(opt("sonido", x.sonido, "clSound"));
    el.innerHTML = `<div class="cled">
      <div class="row cledtop"><button class="btn small" id="clBack">← ${esc(t("nv_cl"))}</button><span class="cltp">${ico(tp)} ${esc(tName(tp))}</span>
        ${two ? `<button class="btn small" id="clSwap" title="${esc(t("clSwapH"))}">⇄ ${esc(tName(tp === "relaciona" ? "memory" : "relaciona"))}</button>` : ""}
        <span class="sp"></span><span id="clEdSt" class="muted clst"></span>
        <button class="btn small" id="clPrev">👁 ${esc(t("clPreview"))}</button><button class="btn acc" id="clPlay"${miss.length ? " disabled" : ""}>▶ ${esc(t("bpPlay"))}</button>${E.id ? `<button class="btn icon" id="clMore" aria-label="${esc(t("actions"))}">⋯</button>` : ""}</div>
      <input class="field w cltitle" id="clEdT" maxlength="80" placeholder="${esc(t("clTitlePh"))}" value="${esc(E.head.titulo || "")}">
      ${miss.length ? `<p class="msg bad" id="clMiss">⚠ ${esc(missTxt(tp, miss))}</p>` : `<p class="msg ok" id="clMiss">✔ ${esc(t("clReady", { n }))}${n >= 30 ? " · " + t("clMany") : ""}</p>`}
      <div class="row cllangs">${two ? `<label>${esc(t("clSideA"))} ${langSel("clLA", x.lados[0])}</label><label>${esc(t("clSideB"))} ${langSel("clLB", x.lados[1])}</label>` : `<label>${esc(t("clLang"))} ${langSel("clLA", x.lados[0])}</label>`}
        <button class="btn small" id="clVozA">🗣 ${esc(t(two ? "clVozA" : "clVozAll"))}</button>${two ? `<button class="btn small" id="clVozB">🗣 ${esc(t("clVozB"))}</button>` : ""}</div>
      <details class="cltask"${x.tarea ? " open" : ""}><summary>📝 ${esc(t("clTask"))}</summary><textarea class="field w" id="clTa" maxlength="300" placeholder="${esc(t("clTaskPh"))}">${esc(x.tarea)}</textarea>
        <input class="field w" id="clTaEt" maxlength="300" placeholder="${esc(t("clTaskEtPh"))}" value="${esc(x.tarea_et)}"></details>
      <div class="row clopts">${opts.join("")}</div>
      <div class="row climp"><b>${esc(t("seImportFrom"))}:</b><button class="btn small" id="clImpF">🃏 Flashcards</button><button class="btn small" id="clImpS">🎮 ${esc(t("clASet"))}</button><button class="btn small" id="clImpL">📋 ${esc(t("clAList"))}</button></div>
      ${rows}
      <label class="lbl" style="margin-top:14px">🏁 ${esc(t("clFeedback"))}</label><input class="field w" id="clFb" maxlength="200" placeholder="${esc(t("clFeedbackPh"))}" value="${esc(x.feedback)}">
    </div>`;
    V.hydrate(el); stat(); wireEd();
  }
  const missTxt = (tp, miss) => miss.map(m => t("clMiss_" + m, { n: (TB().MIN || {})[tp] || 3 })).join(" · ");
  function refreshMiss() {
    const E = ST.ed, m = $("clMiss"), b = $("clPlay"); if (!E || !m) return; const miss = TB().valida(E.tipo, E.x), n = cuenta(E.tipo, TB().norm(E.tipo, E.x));
    m.className = "msg " + (miss.length ? "bad" : "ok"); m.textContent = miss.length ? "⚠ " + missTxt(E.tipo, miss) : "✔ " + t("clReady", { n }) + (n >= 30 ? " · " + t("clMany") : ""); if (b) b.disabled = !!miss.length;
  }
  function wireEd() {
    const el = $("pCl"), E = ST.ed, x = E.x;
    $("clBack").onclick = back;
    $("clEdT").oninput = e => { E.head.titulo = e.target.value; touch(); };
    $("clTa").oninput = e => { x.tarea = e.target.value; touch(); }; $("clTaEt").oninput = e => { x.tarea_et = e.target.value; touch(); };
    $("clFb").oninput = e => { x.feedback = e.target.value; touch(); };
    $("clLA").onchange = e => { x.lados[0] = e.target.value; touch(); renderEd(); }; if ($("clLB")) $("clLB").onchange = e => { x.lados[1] = e.target.value; touch(); renderEd(); };
    const vozSide = path => { const L = E.tipo === "relaciona" || E.tipo === "memory" ? x.pares.map(p => p[path]) : E.tipo === "clasifica" ? [].concat(...x.grupos.map(g => g.items)) : x.items; const on = !L.filter(c => c.t).every(c => c.voz); L.forEach(c => { if (c.t) { if (on) c.voz = true; else delete c.voz; } }); touch(); renderEd(); };
    $("clVozA").onclick = () => vozSide("a"); if ($("clVozB")) $("clVozB").onclick = () => vozSide("b");
    el.querySelectorAll("[data-opt]").forEach(c => c.onchange = () => { x[c.dataset.opt] = c.checked; touch(); });
    el.querySelectorAll("[data-opts]").forEach(c => c.onchange = () => { x[c.dataset.opts] = c.value; touch(); });
    $("clPlay").onclick = async () => { await save(true); play(E.id ? E.id : { tipo: E.tipo, x: E.x, titulo: E.head.titulo }); };
    $("clPrev").onclick = () => play({ tipo: E.tipo, x: E.x, titulo: E.head.titulo }, { vista: true });
    const mo = $("clMore"); if (mo) mo.onclick = e => { e.stopPropagation(); V.setMenu(mo, E.id); };
    const sw = $("clSwap"); if (sw) sw.onclick = () => { E.tipo = E.tipo === "relaciona" ? "memory" : "relaciona"; E.head.tipo = E.tipo; E.x = edNorm(E.tipo, Object.assign({}, x)); touch(); renderEd(); };
    $("clImpF").onclick = () => importar("f"); $("clImpS").onclick = () => importar("s"); $("clImpL").onclick = () => importar("l");
    el.querySelectorAll("[data-castx]").forEach(i => {
      i.oninput = () => { const path = i.closest("[data-cas]").dataset.cas, c = getAt(x, path) || {}; c.t = i.value; setAt(x, path, c); touch(); refreshMiss(); };
      i.onpaste = e => { const txt = (e.clipboardData || window.clipboardData).getData("text"); if (!/\n/.test(txt.trim())) return; e.preventDefault(); pegarFilas(i.closest("[data-cas]").dataset.cas, txt); };
      i.onkeydown = e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); addRow(i.closest("[data-cas]").dataset.cas); } };
    });
    el.querySelectorAll("[data-casimg]").forEach(b => b.onclick = () => pickImg(b.closest("[data-cas]").dataset.cas));
    el.querySelectorAll("[data-cassnd]").forEach(b => b.onclick = e => { e.stopPropagation(); sndMenu(b, b.closest("[data-cas]").dataset.cas); });
    const L = E.tipo === "ordena" ? x.items : x.pares, mv = (i, d) => { const j = i + d; if (!L || j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; touch(); renderEd(); };
    el.querySelectorAll("[data-up]").forEach(b => b.onclick = () => mv(+b.dataset.up, -1)); el.querySelectorAll("[data-dn]").forEach(b => b.onclick = () => mv(+b.dataset.dn, 1));
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { L.splice(+b.dataset.del, 1); touch(); renderEd(); });
    const ad = $("clAdd"); if (ad) ad.onclick = () => addRow();
    const ax = $("clAddX"); if (ax) ax.onclick = () => { x.extra.push({ t: "" }); touch(); renderEd(); focusLast("[data-xrow]"); };
    el.querySelectorAll("[data-xdel]").forEach(b => b.onclick = () => { x.extra.splice(+b.dataset.xdel, 1); touch(); renderEd(); });
    const ag = $("clAddG"); if (ag) ag.onclick = () => { x.grupos.push({ fondo: { t: "" }, items: [{ t: "" }, { t: "" }] }); touch(); renderEd(); };
    el.querySelectorAll("[data-gdel]").forEach(b => b.onclick = async () => { const g = x.grupos[+b.dataset.gdel]; if (g.items.some(c => c.t || c.img) && !await confirmBox(t("clGroupDelQ"), t("delete"))) return; x.grupos.splice(+b.dataset.gdel, 1); touch(); renderEd(); });
    el.querySelectorAll("[data-giadd]").forEach(b => b.onclick = () => { const gi = +b.dataset.giadd; x.grupos[gi].items.push({ t: "" }); touch(); renderEd(); focusLast(`[data-grow^="${gi}."]`); });
    el.querySelectorAll("[data-gidel]").forEach(b => b.onclick = () => { const [gi, i] = b.dataset.gidel.split(".").map(Number); x.grupos[gi].items.splice(i, 1); touch(); renderEd(); });
  }
  const focusLast = sel => setTimeout(() => { const L = $("pCl").querySelectorAll(sel), r = L[L.length - 1], i = r && r.querySelector("[data-castx]"); if (i) i.focus(); }, 20);
  function addRow(fromPath) {
    const E = ST.ed, x = E.x;
    if (E.tipo === "clasifica") { const gi = fromPath ? +fromPath.split(".")[1] : x.grupos.length - 1; if (gi < 0) return; x.grupos[gi].items.push({ t: "" }); touch(); renderEd(); return focusLast(`[data-grow^="${gi}."]`); }
    if (E.tipo === "ordena") { const i = fromPath ? +fromPath.split(".")[1] + 1 : x.items.length; x.items.splice(i, 0, { t: "" }); touch(); renderEd(); return setTimeout(() => { const r = $("pCl").querySelector(`[data-row="${i}"] [data-castx]`); if (r) r.focus(); }, 20); }
    const i = fromPath && /^pares/.test(fromPath) ? +fromPath.split(".")[1] + 1 : x.pares.length; x.pares.splice(i, 0, { a: { t: "" }, b: { t: "" } }); touch(); renderEd();
    setTimeout(() => { const r = $("pCl").querySelector(`[data-row="${i}"] [data-castx]`); if (r) r.focus(); }, 20);
  }
  /* pegar varias líneas en una casilla = una fila por línea (como en Flashcards); «palabra ; pareja» o tabulador de Excel llenan los dos lados */
  function pegarFilas(path, txt) {
    const E = ST.ed, x = E.x, lines = txt.replace(/\r/g, "").split("\n").map(s => s.trim()).filter(Boolean), sp = s => s.split(/\t|\s;\s|;|\s=\s/).map(v => v.trim());
    const ks = path.split(".");
    if (E.tipo === "relaciona" || E.tipo === "memory") { if (ks[0] !== "pares") return; let i = +ks[1]; const side = ks[2];
      lines.forEach(l => { const [a, b] = sp(l); if (!x.pares[i]) x.pares[i] = { a: { t: "" }, b: { t: "" } }; if (side === "a") { x.pares[i].a.t = a; if (b != null) x.pares[i].b.t = b; } else x.pares[i].b.t = a; i++; }); }
    else if (E.tipo === "clasifica") { const gi = +ks[1]; let i = ks[2] === "items" ? +ks[3] : x.grupos[gi].items.length; lines.forEach(l => { if (!x.grupos[gi].items[i]) x.grupos[gi].items[i] = { t: "" }; x.grupos[gi].items[i].t = l; i++; }); }
    else { let i = +ks[1]; lines.forEach(l => { if (!x.items[i]) x.items[i] = { t: "" }; x.items[i].t = l; i++; }); }
    touch(); renderEd(); toast(t("clPasted", { n: lines.length }));
  }
  async function pickImg(path) {
    const E = ST.ed, c = getAt(E.x, path) || {}, key = c.t || "";
    const act = await V.pickImg({ label: key || t("clImg"), cand: key ? V.imgsByKey(key) : [], img: c.img || "", imgM: !!c.img, auto: false, cur: c.img || "" });
    if (!act || !ST.ed) return; let img = act.img;
    if (act.frame) { await V.reframeImg(c.img); return renderEd(); }
    if (act.del) { await V.deleteImgs([c.img]); delete c.img; setAt(E.x, path, c); touch(); return renderEd(); }
    if (act.upload) { const ids = await V.uploadFlow(act.upload, { forName: key || t("clImg") }); if (!ids || !ids.length) return; img = ids[0]; }
    if (img === undefined) return; if (img) { c.img = img; if (!c.t && V.imgs()[img]) c.t = ""; } else delete c.img; setAt(E.x, path, c); touch(); renderEd();
  }
  function sndMenu(anchor, path) {
    const E = ST.ed, c = getAt(E.x, path) || {}, setc = f => { f(c); setAt(E.x, path, c); touch(); renderEd(); };
    openMenu(anchor, [
      { label: "🔇 " + t("clSndNone"), run: () => setc(o => { delete o.voz; delete o.aud; }) },
      { label: "🗣 " + t("clSndVoz"), run: () => setc(o => { o.voz = true; delete o.aud; }) },
      { label: "🎙 " + t("clSndRec"), run: async () => { const id = await grabar(); if (id) setc(o => { o.aud = id; delete o.voz; }); } },
      ...(c.aud || c.voz ? [{ label: "▶ " + t("clSndTry"), run: () => oir(c, langOfPath(path)) }] : [])
    ]);
  }
  const langOfPath = path => { const x = ST.ed.x; return /\.b$/.test(path) ? x.lados[1] : x.lados[0]; };
  async function oir(c, lang) { if (c.aud) { const d = await V.getAud(c.aud); if (d) try { new Audio(d).play(); } catch (e) {} return; } if (c.t) V.sayQ(c.t, false, lang); }
  /* 🎙 grabar (≤ 15 s, como en las preguntas): se guarda en auds/auddata del profesor */
  async function grabar() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast(t("seRecNo"), true); return null; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { toast(t("seRecDenied"), true); return null; }
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"].find(x => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x)) || "";
    let mr; try { mr = new MediaRecorder(stream, Object.assign({ audioBitsPerSecond: 32000 }, mime ? { mimeType: mime } : {})); } catch (e) { mr = new MediaRecorder(stream); }
    const chunks = [], t0 = Date.now(); let blob = null;
    const stopped = new Promise(res => { mr.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); }; mr.onstop = () => { stream.getTracks().forEach(x => x.stop()); blob = new Blob(chunks, { type: mr.mimeType || mime || "audio/webm" }); res(); }; });
    mr.start(250);
    const r = await openModal(`<h2>🎙 ${esc(t("clSndRec"))}</h2><p class="clrec"><span class="dot"></span> <b id="clRecT">0:00</b> / 0:15</p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="clRecOk">■ ${esc(t("clRecStop"))}</button></div>`,
      { onOpen: (m, done) => { const tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000), e = m.querySelector("#clRecT"); if (e) e.textContent = "0:" + String(s).padStart(2, "0"); if (s >= 15) { clearInterval(tick); done(true); } }, 200); m.querySelector("#clRecOk").onclick = () => { clearInterval(tick); done(true); }; } });
    try { mr.stop(); } catch (e) {} await stopped; if (!r || !blob || !blob.size) return null;
    const data = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
    try { return await V.saveAud({ data, dur: Math.min(15, Math.round((Date.now() - t0) / 100) / 10), mime: blob.type, size: blob.size }); } catch (e) { console.error(e); toast(t("saveError"), true); return null; }
  }

  /* importar de Flashcards, de un set o de una lista pegada (pieza común js/leerset.js; copia) */
  async function importar(kind) {
    const E = ST.ed; if (!E) return; let S = null;
    if (kind === "l") {
      const txt = await openModal(`<h2>📋 ${esc(t("clAList"))}</h2><p class="muted" style="margin-top:0">${esc(t("clListH_" + (E.tipo === "relaciona" || E.tipo === "memory" ? "par" : E.tipo)))}</p><textarea class="field w" id="clLi" style="min-height:180px" spellcheck="false"></textarea>
        <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="clLiOk">${esc(t("seImport"))}</button></div>`,
        { onOpen: (m, done) => { m.querySelector("#clLi").focus(); m.querySelector("#clLiOk").onclick = () => done(m.querySelector("#clLi").value); } });
      if (!txt || !ST.ed) return; return pegarLista(txt);
    }
    if (kind === "f") { const rows = window.VL ? VL.setRows() : []; if (!rows.length) return toast(t("clNoFc"), true);
      const id = await pickFrom(rows.map(r => ({ id: r.id, name: (r.path ? r.path + " › " : "") + r.name + " (" + r.n + ")" })), "🃏 Flashcards"); if (!id) return; S = window.PLTS ? await PLTS.srcOfFlash(id) : null; }
    else { const L = Object.entries(SETS()).filter(([, h]) => h && h.motor === "q").map(([id, h]) => ({ id, name: titleOf(h) })).sort((a, b) => a.name.localeCompare(b.name, "es")); if (!L.length) return toast(t("clNoSets"), true);
      const id = await pickFrom(L, "🎮 " + t("clASet")); if (!id) return; S = window.PLTS ? await PLTS.srcOfSets(id) : null; }
    if (!S) return; const lg = await langPick(S); if (!lg || !ST.ed) return;
    const r = LS().aActividad(S.src, E.tipo, Object.assign({ imgOf: V.autoImg, hasImg: V.hasImg, idioma: S.idioma }, lg));
    if (!r.x) return toast(t("clFalta_" + r.falta), true);
    const x = E.x, N = TB().norm(E.tipo, r.x);
    if (E.tipo === "relaciona" || E.tipo === "memory") { const have = new Set(x.pares.map(p => TB().sig(p.a) + "§" + TB().sig(p.b))); x.pares = x.pares.filter(p => !(TB().carta(p.a).t === "" && !p.a.img && !p.b.t && !p.b.img)); N.pares.forEach(p => { if (!have.has(TB().sig(p.a) + "§" + TB().sig(p.b))) x.pares.push(p); }); }
    else if (E.tipo === "clasifica") { x.grupos = x.grupos.filter(g => g.items.some(c => c.t || c.img) || g.fondo.t || g.fondo.img); N.grupos.forEach(g => { const h = x.grupos.find(q => norm(q.fondo.t) === norm(g.fondo.t)); if (h) h.items = h.items.filter(c => c.t || c.img).concat(g.items); else x.grupos.push(g); }); }
    else { x.items = x.items.filter(c => c.t || c.img).concat(N.items); }
    x.lados = N.lados; if (!E.head.titulo && S.titulo) E.head.titulo = S.titulo;
    touch(); renderEd(); toast(t("clImported", { n: TB().cuenta(E.tipo, N) }));
  }
  function pegarLista(txt) {
    const E = ST.ed, x = E.x, L = txt.replace(/\r/g, "").split("\n").map(s => s.trim()), sp = s => s.split(/\t|\s;\s|;|\s=\s/).map(v => v.trim());
    let n = 0;
    if (E.tipo === "relaciona" || E.tipo === "memory") { x.pares = x.pares.filter(p => p.a.t || p.a.img || p.b.t || p.b.img); L.filter(Boolean).forEach(l => { const [a, b] = sp(l); x.pares.push({ a: { t: a || "" }, b: { t: b || "" } }); n++; }); }
    else if (E.tipo === "clasifica") {           // «GRUPO: a, b, c» · «elemento ; grupo» · bloques «GRUPO:» + líneas
      x.grupos = x.grupos.filter(g => g.items.some(c => c.t || c.img) || g.fondo.t);
      const G = name => { let g = x.grupos.find(q => norm(q.fondo.t) === norm(name)); if (!g) { g = { fondo: { t: name }, items: [] }; x.grupos.push(g); } return g; };
      let cur = null; L.forEach(l => { if (!l) { cur = null; return; } const m = l.match(/^([^:;]+):\s*(.*)$/);
        if (m) { cur = G(m[1].trim()); m[2].split(",").map(s => s.trim()).filter(Boolean).forEach(it => { cur.items.push({ t: it }); n++; }); return; }
        const [a, g] = sp(l); if (g) { G(g).items.push({ t: a }); n++; } else if (cur) { cur.items.push({ t: a }); n++; } });
    } else { x.items = x.items.filter(c => c.t || c.img); L.filter(Boolean).forEach(l => { x.items.push({ t: l }); n++; }); }
    touch(); renderEd(); toast(t("clImported", { n }));
  }
  async function pickFrom(L, title) {
    return openModal(`<h2>${esc(title)}</h2><input class="field w" id="clPkQ" type="search" placeholder="${esc(t("searchPh"))}" style="margin-bottom:6px"><select class="field w" id="clPkS" size="9" style="font-size:16px">${L.map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join("")}</select>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="clPkOk">${esc(t("ok"))}</button></div>`,
      { onOpen: (m, done) => { const s = m.querySelector("#clPkS"); s.selectedIndex = 0; m.querySelector("#clPkQ").oninput = e => { const v = norm(e.target.value); [...s.options].forEach(o => o.hidden = !!v && !norm(o.textContent).includes(v)); };
        m.querySelector("#clPkOk").onclick = () => s.value && done([s.value]); s.ondblclick = () => s.value && done([s.value]); } });
  }
  /* «Palabra en / Pareja en» (los idiomas que tiene la fuente y 🖼 si hay imágenes) */
  async function langPick(S) {
    const st = { pal: "", par: null }, L = window.PLTS ? PLTS.langState(S.src, st, S.idioma) : { show: false };
    if (!L.show) return { pal: st.pal || S.idioma || "es", par: st.par == null ? "" : st.par };
    const nm = l => l === "img" ? "🖼 " + t("seOptImg") : lName(l);
    return openModal(`<h2>🗣 ${esc(t("fcPalEn"))} / ${esc(t("fcParEn"))}</h2><div class="row"><label>🗣 ${esc(t("fcPalEn"))} <select class="field" id="clLp">${L.codes.map(l => `<option value="${l}"${l === st.pal ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label>
      <label>↔ ${esc(t("fcParEn"))} <select class="field" id="clLq"><option value="">—</option>${L.pars.map(l => `<option value="${l}"${l === st.par ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="clLOk">${esc(t("ok"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#clLOk").onclick = () => done({ pal: m.querySelector("#clLp").value, par: m.querySelector("#clLq").value }); } });
  }

  /* ======================= JUGAR (pantalla completa) ======================= */
  const imgSrc = async id => { try { return await V.getImg(id); } catch (e) { return null; } };
  async function play(what, o) {
    o = o || {}; let A = what;
    if (typeof what === "string") { const h = SETS()[what]; if (!isCl(h)) return; let x = null; try { x = await B.get(P("setx/" + what)); } catch (e) { console.error(e); return toast(t("loadError"), true); } A = { id: what, tipo: h.tipo, x: x || {}, titulo: titleOf(h) }; }
    const miss = TB().valida(A.tipo, A.x); if (miss.length) return toast("⚠ " + missTxt(A.tipo, miss), true);
    abrirPantalla(A, Object.assign({ img: imgSrc, aud: id => V.getAud(id), clase: !o.vista && !o.individual }, o));
  }
  function abrirPantalla(A, o) {
    cerrar(); const X = TB().norm(A.tipo, A.x), pl = { A, X, o, tam: X.tam, sonido: X.sonido, corr: X.corr, turn: null, eq: null, names: [], penal: false, res: null };
    ST.pl = pl;
    const d = document.createElement("div"); d.id = "clPlayBox"; d.className = "clplay" + (o.individual ? " ind" : ""); d.setAttribute("role", "dialog"); d.setAttribute("aria-label", A.titulo || tName(A.tipo));
    d.innerHTML = `<div class="clhud"><button class="clhb" id="clpX" aria-label="${esc(t("close"))}">✕</button>${X.tarea ? `<button class="clhb" id="clpTask" aria-label="${esc(t("clTask"))}">ⓘ</button>` : ""}
      <div class="clht">${ico(A.tipo)} ${esc(A.titulo || tName(A.tipo))}${o.vista ? ` <small>· 👁 ${esc(t("clPreview"))}</small>` : ""}</div><div id="clpTurn" class="clturn"></div><span class="sp"></span>
      <div id="clpCnt" class="clcnt"></div><button class="clhb ok" id="clpCheck" hidden>✔</button><button class="clhb" id="clpMix" title="${esc(t("clMix"))}" aria-label="${esc(t("clMix"))}">🔀</button><button class="clhb" id="clpRe" title="${esc(t("clRetry"))}" aria-label="${esc(t("clRetry"))}">↺</button><button class="clhb" id="clpCfg" aria-label="⚙">⚙</button></div>
      <div class="clboard" id="clpBoard"></div><div class="clover" id="clpOver" hidden></div><div class="clname" id="clpName" hidden></div>`;
    document.body.append(d); document.body.classList.add("clopen");
    if (!o.individual && d.requestFullscreen && !o.vista) d.requestFullscreen().catch(() => {});
    $("clpX").onclick = () => { o.onExit ? o.onExit() : cerrar(); };
    const tk = $("clpTask"); if (tk) tk.onclick = () => tarea(true);
    $("clpMix").onclick = () => pl.api && pl.api.repartir(); $("clpRe").onclick = () => reiniciar();
    $("clpCheck").onclick = () => pl.api && pl.api.comprobar();
    $("clpCfg").onclick = () => ajustes();
    montarTablero(); if (X.tarea) tarea(false);
    document.addEventListener("keydown", keyEsc);
  }
  function keyEsc(e) { if (e.key === "Escape" && ST.pl && !document.fullscreenElement) { const ov = $("clpOver"); if (ov && !ov.hidden) { ov.hidden = true; return; } } }
  function montarTablero() {
    const pl = ST.pl; if (!pl) return; if (pl.api) pl.api.destruir();
    const board = $("clpBoard"), corr = pl.eq ? "momento" : pl.corr;
    pl.api = TB().montar(board, { tipo: pl.A.tipo, x: pl.A.x }, { semilla: Math.floor(Math.random() * 1e6) + 1, img: pl.o.img, aud: pl.o.aud, tam: pl.tam, sonido: pl.sonido, corr,
      say: (txt, lang) => V.sayQ(txt, false, lang),
      onCambio: r => { pl.res = r; const c = $("clpCnt"); if (c) c.textContent = r.aciertos + "/" + r.total + (r.fallos ? " · ✘ " + r.fallos : ""); },
      onJugada: j => turnoJugada(j.ok),
      onFin: r => final(r) });
    const chk = $("clpCheck"); if (chk) chk.hidden = pl.api.momento() || pl.A.tipo === "memory";
    $("clpMix").hidden = pl.A.tipo === "memory" || (pl.A.tipo === "ordena" && pl.X.modo !== "libre");
    pintarTurno(); if (pl.turn) quienSale();
  }
  function reiniciar() { const pl = ST.pl; if (!pl) return; pl.done = false; if (pl.eq) pl.eq = TB().equipos(pl.eq.E.map(e => e.n), pl.penal); if (pl.names.length) pl.turn = TB().turnos(pl.names, Date.now() % 9999); $("clpOver").hidden = true; montarTablero(); }
  function cerrar() {
    const pl = ST.pl; if (pl && pl.api) pl.api.destruir(); ST.pl = null; document.removeEventListener("keydown", keyEsc);
    const d = $("clPlayBox"); if (d) d.remove(); document.body.classList.remove("clopen"); if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    try { speechSynthesis.cancel(); } catch (e) {}
  }
  function tarea(manual) {
    const pl = ST.pl, X = pl.X, ov = $("clpOver"); if (!X.tarea && !manual) return;
    ov.innerHTML = `<div class="clcard"><h2>📝 ${esc(t("clTask"))}</h2><p class="cltask1">${esc(X.tarea)}</p>${X.tarea_et ? `<p class="cltask2">${esc(X.tarea_et)}</p>` : ""}<button class="btn acc big" id="clpTaOk">${esc(t("ok"))}</button></div>`;
    ov.hidden = false; $("clpTaOk").onclick = () => { ov.hidden = true; if (pl.turn) quienSale(); }; setTimeout(() => { const b = $("clpTaOk"); if (b) b.focus(); }, 30);
  }
  /* turnos «¿quién sale?» y equipos */
  function quienSale() {
    const pl = ST.pl; if (!pl || !pl.turn) return; pl.who = pl.turn.next(); pintarTurno();
    const n = $("clpName"); n.textContent = (pl.eq ? pl.eq.E[pl.eq.cur()].n + " · " : "") + pl.who; n.hidden = false; n.classList.remove("on"); void n.offsetWidth; n.classList.add("on");
    clearTimeout(pl.nameT); pl.nameT = setTimeout(() => { n.hidden = true; }, 2200);
  }
  function turnoJugada(ok) {
    const pl = ST.pl; if (!pl) return;
    if (pl.eq) { pl.eq.jugada(ok); if (!pl.turn) pintarTurno(); }
    if (pl.turn) setTimeout(() => { if (ST.pl === pl && !pl.done) quienSale(); }, ok ? 700 : 1100);
  }
  function pintarTurno() {
    const pl = ST.pl, el = $("clpTurn"); if (!pl || !el) return;
    const eq = pl.eq ? pl.eq.E.map((e, i) => `<span class="cleq c${i}${i === pl.eq.cur() ? " on" : ""}">${esc(e.n)} <b>${e.p}</b></span>`).join("") : "";
    el.innerHTML = eq + (pl.turn ? `<span class="clwho">👉 ${esc(pl.who || "")}</span><button class="clhb sm" id="clpNext" title="${esc(t("clNextWho"))}">⏭</button>` : "");
    const nx = $("clpNext"); if (nx) nx.onclick = () => quienSale();
  }
  function ajustes() {
    const pl = ST.pl, ov = $("clpOver"), groups = V.groups(), stu = V.students();
    const chip = (k, v, cur, l) => `<button class="chip${cur === v ? " on" : ""}" data-cf="${k}" data-v="${v}">${esc(l)}</button>`;
    ov.innerHTML = `<div class="clcard clcfg"><h2>⚙ ${esc(t("clCfg"))}</h2>
      <div class="clcfgr"><b>${esc(t("clO_tam"))}</b>${["S", "M", "L"].map(k => chip("tam", k, pl.tam, t("clTam" + k))).join("")}</div>
      <div class="clcfgr"><b>${esc(t("clSound"))}</b>${chip("sonido", "1", pl.sonido ? "1" : "0", "🔊 " + t("on"))}${chip("sonido", "0", pl.sonido ? "1" : "0", "🔇 " + t("off"))}</div>
      ${pl.A.tipo !== "memory" && !(pl.A.tipo === "ordena" && pl.X.modo === "libre") ? `<div class="clcfgr"><b>${esc(t("clO_corr"))}</b>${chip("corr", "momento", pl.eq ? "momento" : pl.corr, t("clCorrNow"))}${pl.eq ? "" : chip("corr", "final", pl.corr, t("clCorrEnd"))}<small class="muted">${esc(t(pl.eq ? "clCorrEq" : "clRestartH"))}</small></div>` : ""}
      ${pl.o.individual ? "" : `<h3>👉 ${esc(t("clWho"))}</h3><div class="row"><select class="field" id="clcG"><option value="">— ${esc(t("clWhoNone"))} —</option>${groups.map(g => `<option value="${esc(g.id)}"${pl.gid === g.id ? " selected" : ""}>${esc(g.name)} (${stu.filter(s => s.grp === g.id && !s.blk).length})</option>`).join("")}<option value="_list"${pl.gid === "_list" ? " selected" : ""}>📋 ${esc(t("clWhoList"))}</option></select></div>
      <textarea class="field w" id="clcL" placeholder="${esc(t("clWhoListPh"))}" style="min-height:70px${pl.gid === "_list" ? "" : ";display:none"}">${esc(pl.gid === "_list" ? pl.names.join("\n") : "")}</textarea>
      <h3>👥 ${esc(t("clTeams"))}</h3><div class="clcfgr">${chip("eq", "0", String(pl.eq ? pl.eq.E.length : 0), t("clTeamsNo"))}${[2, 3, 4].map(n => chip("eq", String(n), String(pl.eq ? pl.eq.E.length : 0), String(n))).join("")}</div>
      <div id="clcEqN" class="row">${pl.eq ? pl.eq.E.map((e, i) => `<input class="field cleqn c${i}" data-eqn="${i}" value="${esc(e.n)}" maxlength="20">`).join("") : ""}</div>
      ${pl.eq ? `<label class="clopt"><input type="checkbox" id="clcPen" ${pl.penal ? "checked" : ""}> ${esc(t("clPenal"))}</label>` : ""}`}
      <div class="mbtns"><button class="btn small" id="clcExit">✕ ${esc(t("clExit"))}</button><button class="btn acc" id="clcOk">${esc(t("ok"))}</button></div></div>`;
    ov.hidden = false;
    const apply = async (restart) => {
      const g = $("clcG"); if (g) { pl.gid = g.value; pl.names = g.value === "_list" ? $("clcL").value.split(/\n|,/).map(s => s.trim()).filter(Boolean) : g.value ? stu.filter(s => s.grp === g.value && !s.blk).map(s => s.nick || s.u).filter(Boolean) : [];
        pl.turn = pl.names.length ? TB().turnos(pl.names, Date.now() % 9999) : null; }
      ov.querySelectorAll("[data-eqn]").forEach(i => { if (pl.eq && pl.eq.E[+i.dataset.eqn]) pl.eq.E[+i.dataset.eqn].n = i.value.trim() || pl.eq.E[+i.dataset.eqn].n; });
      const pen = $("clcPen"); if (pen) { pl.penal = pen.checked; if (pl.eq) pl.eq.penal = pl.penal; }
      if (restart) montarTablero(); else { pintarTurno(); if (pl.turn && !pl.who) quienSale(); }
    };
    ov.querySelectorAll("[data-cf]").forEach(b => b.onclick = () => {
      const k = b.dataset.cf, v = b.dataset.v;
      if (k === "tam") { pl.tam = v; ajustesRe(true); }
      if (k === "sonido") { pl.sonido = v === "1"; ajustesRe(true); }
      if (k === "corr") { pl.corr = v; ajustesRe(true); }
      if (k === "eq") { const n = +v; pl.eq = n ? TB().equipos(Array.from({ length: n }, (_, i) => t("clTeamN" + i)), pl.penal) : null; ajustesRe(true); }
    });
    const g = $("clcG"); if (g) g.onchange = () => { $("clcL").style.display = g.value === "_list" ? "" : "none"; };
    $("clcExit").onclick = () => { pl.o.onExit ? pl.o.onExit() : cerrar(); };
    $("clcOk").onclick = async () => { const re = pl.needRe; pl.needRe = false; await apply(re); ov.hidden = true; };
    function ajustesRe(re) { pl.needRe = pl.needRe || re; const keepG = $("clcG") ? $("clcG").value : null, keepL = $("clcL") ? $("clcL").value : null; ajustes(); if (keepG != null && $("clcG")) { $("clcG").value = keepG; $("clcL").value = keepL; $("clcL").style.display = keepG === "_list" ? "" : "none"; } }
  }
  /* final: retroalimentación + recuento + fallos por pareja (en pantalla, no se guarda) + podio */
  function final(r) {
    const pl = ST.pl; if (!pl) return; pl.done = true; const X = pl.X, ov = $("clpOver"); clearTimeout(pl.nameT); $("clpName").hidden = true;
    const lab = k => { const m = /^p(-?\d+)$/.exec(k); if (m) { const i = +m[1]; if (pl.A.tipo === "ordena") { const c = X.items[i]; return c ? (c.t || "🖼") : k; } const p = X.pares[i]; return p ? (p.a.t || "🖼") + " ↔ " + (p.b.t || "🖼") : k; }
      const g = /^g(\d+):(.*)$/.exec(k); if (g) { const G = X.grupos[+g[1]]; return (g[2] || "🖼") + " → " + (G ? G.fondo.t || "🖼" : ""); } return k; };
    const F = Object.entries(r.porPareja || {}).sort((a, b) => b[1] - a[1]).slice(0, 8), min = Math.floor(r.ms / 60000), sec = Math.round(r.ms / 1000) % 60;
    const pod = pl.eq ? pl.eq.podio() : [];
    ov.innerHTML = `<div class="clcard clfin"><h1>🏁 ${esc(X.feedback || t("clFinDef"))}</h1>
      <p class="clfinn">✔ ${r.aciertos}/${r.total} · ✘ ${r.fallos} · ⏱ ${min}:${String(sec).padStart(2, "0")}</p>
      ${pod.length ? `<div class="clpod">${pod.map((e, i) => `<div class="clpodi c${e.i}"><span>${["🥇", "🥈", "🥉", "4."][i] || ""}</span><b>${esc(e.n)}</b><em>${e.p}</em></div>`).join("")}</div>` : ""}
      ${F.length && !pl.o.individual ? `<h3>${esc(t("clFails"))}</h3><ul class="clfails">${F.map(([k, n]) => `<li><b>${n}</b> ${esc(lab(k))}</li>`).join("")}</ul>` : ""}
      <div class="mbtns c"><button class="btn" id="clfX">✕ ${esc(t("clExit"))}</button><button class="btn acc big" id="clfRe">↺ ${esc(t("clAgain"))}</button></div></div>`;
    ov.hidden = false; $("clfRe").onclick = () => reiniciar(); $("clfX").onclick = () => { pl.o.onExit ? pl.o.onExit() : cerrar(); };
    if (pl.o.onFin) pl.o.onFin(r);
  }

  /* ======================= 👤 INDIVIDUAL (copia en pub/fc, kind "cl") ======================= */
  const indUrl = code => location.origin + location.pathname + "?fc=" + code;
  async function indBuild(id) {
    const h = SETS()[id] || {}, x = (await B.get(P("setx/" + id))) || {}, X = TB().norm(h.tipo, x), ids = new Set(), aus = new Set();
    const scan = c => { if (!c) return; if (c.img) ids.add(c.img); if (c.aud) aus.add(c.aud); };
    (X.pares || []).forEach(p => { scan(p.a); scan(p.b); }); (X.extra || []).forEach(scan); (X.items || []).forEach(scan); (X.grupos || []).forEach(g => { scan(g.fondo); g.items.forEach(scan); });
    const imgs = {}; for (const i of ids) { const d = await imgSrc(i); if (d) imgs[i] = d; }
    const auds = {}; for (const a of aus) { try { const d = await V.getAud(a); if (d) auds[a] = d; } catch (e) {} }
    return { owner: V.user.uid, kind: "cl", name: titleOf(h), cards: [0], tipo: h.tipo, x: X, imgs, auds, setId: id, n: TB().cuenta(h.tipo, X), createdAt: B.now() };
  }
  async function indPublish(id) {
    const h = SETS()[id]; if (!isCl(h)) return null; const d = await indBuild(id);
    if (TB().valida(d.tipo, d.x).length) { toast(t("clIndMiss"), true); return null; }
    let code = h.ind && h.ind.code;
    try { if (code) await B.set("pub/fc/" + code, d); else code = window.EX && EX.newCode ? await EX.newCode(d) : ""; } catch (e) { console.error(e); code = ""; }
    if (!code) { toast(t("saveError"), true); return null; }
    await B.set(P("sets/" + id + "/ind"), { code, at: d.createdAt, n: d.n }); toast("👤 " + t("indDone")); return code;
  }
  async function indRevoke(id) {
    const h = SETS()[id] || {}, code = h.ind && h.ind.code; if (!code) return false;
    if (!await confirmBox(t("indRevokeQ", { name: titleOf(h) }), t("indRevoke"))) return false;
    await B.update("", { ["pub/fc/" + code]: null, [P("sets/" + id + "/ind")]: null }); toast(t("indRevoked")); return true;
  }
  const waitHead = async (id, ok) => { for (let i = 0; i < 40 && !ok(SETS()[id] || {}); i++) await new Promise(r => setTimeout(r, 50)); };
  async function indModal(id) {
    const h0 = SETS()[id]; if (!isCl(h0)) return;
    try { if (V.loadScript) await V.loadScript("qr"); } catch (e) {}
    const qr = url => { try { return V.qrSvg ? V.qrSvg(url) : ""; } catch (e) { return ""; } };
    await openModal(`<h2>${esc(t("indT"))}</h2><p class="muted" style="margin-top:0">${esc(t("clIndH"))}</p><div id="clIndBox"></div><div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { onOpen: m => { const box = m.querySelector("#clIndBox");
        const draw = () => { const h = SETS()[id] || h0, ind = h.ind;
          if (!ind || !ind.code) box.innerHTML = `<div class="row c"><button class="btn acc big" id="clIndGo">👤 ${esc(t("indPub"))}</button></div>`;
          else { const url = indUrl(ind.code), old = (h.updatedAt || 0) > (ind.at || 0);
            box.innerHTML = `<div style="text-align:center"><div style="width:220px;max-width:70vw;margin:0 auto">${qr(url)}</div><div class="pin" style="font-size:28px;letter-spacing:4px;margin:6px 0" id="clIndCode">${esc(ind.code)}</div>
              <input class="field w" id="clIndUrl" readonly value="${esc(url)}"><p class="muted" style="font-size:14px">${esc(t("clIndAt", { d: new Date(ind.at || 0).toLocaleString(V.locale()), n: ind.n || 0 }))}</p>${old ? `<p class="msg bad" style="font-size:14px">⚠ ${esc(t("indOld"))}</p>` : ""}</div>
              <div class="row c"><button class="btn small" id="clIndCopy">⧉ ${esc(t("copyLink"))}</button><button class="btn small" id="clIndBig">⤢ QR</button><button class="btn small" id="clIndUpd">↻ ${esc(t("indUpd"))}</button><button class="btn small bad" id="clIndDel">🗑 ${esc(t("indRevoke"))}</button></div>`; }
          const go = box.querySelector("#clIndGo"), up = box.querySelector("#clIndUpd");
          if (go) go.onclick = async () => { go.disabled = true; const c = await indPublish(id); if (c) { await waitHead(id, h => h.ind && h.ind.code === c); draw(); } else go.disabled = false; };
          if (up) up.onclick = async () => { up.disabled = true; const at = ((SETS()[id] || {}).ind || {}).at; await indPublish(id); await waitHead(id, h => h.ind && h.ind.at !== at); draw(); };
          const cp = box.querySelector("#clIndCopy"); if (cp) cp.onclick = () => V.copyText(box.querySelector("#clIndUrl").value);
          const bg = box.querySelector("#clIndBig"); if (bg) bg.onclick = () => V.showQR(box.querySelector("#clIndUrl").value, titleOf(h0));
          const dl = box.querySelector("#clIndDel"); if (dl) dl.onclick = async () => { const r = await indRevoke(id); if (r) await waitHead(id, h => !h.ind); if (box.isConnected) draw(); else indModal(id); };
        };
        draw(); } });
  }
  /* alumno: ?fc=CÓDIGO con kind "cl" → la actividad en el móvil (corrección al momento), sin guardar nada */
  function openInd(d, code) {
    V.show("sFc"); const home = () => { cerrar(); try { history.replaceState(null, "", location.pathname); } catch (e) {} V.homeOrMe(); };
    if (!d || !d.tipo || TB().valida(d.tipo, d.x || {}).length) { $("fcBox").innerHTML = `<div class="card center" style="max-width:520px;margin:40px auto"><h1>😕</h1><p style="font-size:18px">${esc(t("indClosed"))}</p></div>`; return; }
    $("fcBox").innerHTML = `<div class="card center clindst" style="max-width:560px;margin:30px auto"><h1>${ico(d.tipo)} ${esc(d.name || "")}</h1><p style="font-size:18px">${esc(t("clIndFree"))}</p><p class="muted">${esc(tName(d.tipo))} · ${esc(t(d.tipo === "relaciona" || d.tipo === "memory" ? "clNPares" : "clNElem", { n: d.n || 0 }))}</p>
      <button class="btn acc big" id="clIndStart">▶ ${esc(t("indStart"))}</button></div>`;
    $("clIndStart").onclick = () => abrirPantalla({ tipo: d.tipo, x: Object.assign({}, d.x, { corr: "momento" }), titulo: d.name || "" },
      { individual: true, img: async i => (d.imgs || {})[i] || null, aud: async a => (d.auds || {})[a] || null, onExit: home });
  }

  /* ======================= P1 · actividad ↔ set (copias) y fila 🧲 en ▶ Jugar ======================= */
  /* qué actividades se pueden hacer con una fuente: [{k, x, n, ok, why}] */
  function compatibles(src, o) {
    return TIPOS.map(k => { const r = LS().aActividad(src, k, o); const miss = r.x ? TB().valida(k, r.x) : []; return { k, x: r.x, n: r.x ? TB().cuenta(k, TB().norm(k, r.x)) : 0, ok: !!r.x && !miss.length, why: r.x ? missTxt(k, miss) : t("clFalta_" + r.falta) }; });
  }
  const optsFrom = (S, st) => ({ pal: st.pal || S.idioma || "es", par: st.par == null ? "" : st.par, imgOf: V.autoImg, hasImg: V.hasImg, idioma: S.idioma });
  /* la sección «🧲 Actividades de clase» (Elegir juego y la ventana de Flashcards): se juega en memoria, sin guardar */
  function section(el, get, opts) {
    opts = opts || {}; const st = opts.state || { pal: "", par: null };
    const draw = () => {
      const S = get(); if (!el || !S || !LS() || !TB()) return; const L = window.PLTS ? PLTS.langState(S.src, st, S.idioma) : { show: false }, o = optsFrom(S, st), R = compatibles(S.src, o);
      const nm = l => l === "img" ? "🖼 " + t("seOptImg") : lName(l);
      el.innerHTML = `${opts.head === false ? "" : `<h3 class="gsec">🧲 ${esc(t("nv_cl"))}</h3>`}<p class="muted tplh">${esc(t("clRowH"))}</p>
        ${L.show ? `<div class="row fclangs"><label>🗣 ${esc(t("fcPalEn"))} <select class="field" data-cll="pal">${L.codes.map(l => `<option value="${l}"${l === st.pal ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label>
          <label>↔ ${esc(t("fcParEn"))} <select class="field" data-cll="par"><option value="">—</option>${L.pars.map(l => `<option value="${l}"${l === st.par ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label></div>` : ""}
        <div class="gcards tplcards clrowcards">${R.filter(r => r.ok).map(r => `<button class="gcard tpl" data-clk="${r.k}"><div class="gico">${ico(r.k)}</div><h3>${esc(tName(r.k))}</h3><p>${esc(t("clD_" + r.k))}</p><div class="gtipos">✔ ${esc(t(r.k === "relaciona" || r.k === "memory" ? "clNPares" : "clNElem", { n: r.n }))}</div></button>`).join("") || `<p class="muted">${esc(t("clRowNone"))}</p>`}</div>
        ${R.some(r => !r.ok) ? `<details class="tplno"><summary>${esc(t("clRowNo", { n: R.filter(r => !r.ok).length }))}</summary><ul>${R.filter(r => !r.ok).map(r => `<li data-clno="${r.k}">${ico(r.k)} <b>${esc(tName(r.k))}</b>: ${esc(r.why)}</li>`).join("")}</ul></details>` : ""}`;
      el.querySelectorAll("[data-cll]").forEach(s => s.onchange = () => { st[s.dataset.cll] = s.value; draw(); });
      el.querySelectorAll("[data-clk]").forEach(b => b.onclick = () => { const r = R.find(q => q.k === b.dataset.clk); if (!r || !r.x) return; if (opts.before) opts.before(); play({ tipo: r.k, x: r.x, titulo: S.titulo || "" }); });
    };
    draw(); return { draw, state: st };
  }
  /* ⋯ de un set o de Flashcards → «🧲 Crear actividad de clase» (copia) */
  async function fromSource(S, carpeta) {
    if (!S || !TB() || !LS()) return; const st = { pal: "", par: null };
    const r = await openModal(`<h2>🧲 ${esc(t("clFromT"))}</h2><p class="muted" style="margin-top:0">${esc(t("clFromH"))}</p><div id="clFromBox"></div><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { wide: true, onOpen: (m, done) => { const box = m.querySelector("#clFromBox"); const draw = () => {
        const L = window.PLTS ? PLTS.langState(S.src, st, S.idioma) : { show: false }, o = optsFrom(S, st), R = compatibles(S.src, o), nm = l => l === "img" ? "🖼 " + t("seOptImg") : lName(l);
        box.innerHTML = `${L.show ? `<div class="row fclangs"><label>🗣 ${esc(t("fcPalEn"))} <select class="field" data-cll="pal">${L.codes.map(l => `<option value="${l}"${l === st.pal ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label>
          <label>↔ ${esc(t("fcParEn"))} <select class="field" data-cll="par"><option value="">—</option>${L.pars.map(l => `<option value="${l}"${l === st.par ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label></div>` : ""}
          <div class="gcards cltypes">${R.map(q => `<button class="gcard${q.ok ? "" : " off"}" data-clfrom="${q.k}"${q.ok ? "" : " disabled"}><div class="gico">${ico(q.k)}</div><h3>${esc(tName(q.k))}</h3><p>${esc(q.ok ? t(q.k === "relaciona" || q.k === "memory" ? "clNPares" : "clNElem", { n: q.n }) : q.why)}</p></button>`).join("")}</div>`;
        box.querySelectorAll("[data-cll]").forEach(s => s.onchange = () => { st[s.dataset.cll] = s.value; draw(); });
        box.querySelectorAll("[data-clfrom]").forEach(b => b.onclick = () => { const q = R.find(z => z.k === b.dataset.clfrom); if (q && q.x) done(q); }); };
        draw(); } });
    if (!r) return; create(r.k, { x: r.x, titulo: S.titulo || "", carpeta: carpeta || "" }); toast("🧲 " + t("clFromDone", { n: r.n }));
  }
  async function fromSet(id) { if (!window.PLTS) return; const h = SETS()[id] || {}; return fromSource(await PLTS.srcOfSets([id]), h.carpeta || ""); }
  async function fromFlash(ids) { if (!window.PLTS) return; const S = await PLTS.srcOfFlash(ids); if (!S.src.length) return toast(t("tplEmptyFc"), true); return fromSource(S, ""); }
  /* ⋯ de una actividad → «🎮 Crear set» (copia: 🔗 Relaciona de 3–6 parejas · 🗂 Clasifica · 🔀 Ordena la frase) */
  async function toSet(id) {
    const h = SETS()[id]; if (!isCl(h)) return; const x = (await B.get(P("setx/" + id))) || {}, r = LS().aPreguntas(h.tipo, x);
    if (!r.qs.length) return toast(t("clToSetNone"), true);
    const nid = rid(), now = B.now(), qs = {}; r.qs.forEach((q, i) => { qs["q" + rid().slice(-6) + i] = Object.assign({}, q, { pos: i }); });
    const head = Object.assign({ motor: "q", creacion: "manual", titulo: titleOf(h), tipo: r.qs[0].tipo, tiempo: 20, carpeta: h.carpeta || "", createdAt: now, updatedAt: now }, V.qCount(qs), r.grupos.length ? { grupos: r.grupos } : {}, h.lados && h.lados[0] && h.lados[0] !== "es" ? { idioma: h.lados[0] } : {});
    if (x.lados && x.lados[0] && x.lados[0] !== "es") head.idioma = x.lados[0];
    try { await B.update("", { [P("sets/" + nid)]: head, [P("setq/" + nid)]: qs }); } catch (e) { console.error(e); return toast(t("saveError"), true); }
    toast("🎮 " + t("clToSetDone", { n: r.qs.length }));
    if (await confirmBox(t("clToSetOpen", { name: head.titulo }), "✏ " + t("edit"), false)) V.setEdit(nid);
  }
  /* ⧉ Copiar como… (otro tipo, a partir de la misma actividad) */
  async function copyAs(id) {
    const h = SETS()[id]; if (!isCl(h)) return; const x = (await B.get(P("setx/" + id))) || {}, r = LS().aPreguntas(h.tipo, x), src = { qs: r.qs, grupos: r.grupos };
    const lados = (TB().norm(h.tipo, x).lados) || ["es", "et"];
    const R = compatibles(src, { pal: lados[0], par: lados[1], imgOf: V.autoImg, hasImg: V.hasImg }).filter(q => q.k !== h.tipo);
    const k = await openModal(`<h2>⧉ ${esc(t("clCopyAs"))}</h2><div class="gcards cltypes">${R.map(q => `<button class="gcard${q.ok ? "" : " off"}" data-cla="${q.k}"${q.ok ? "" : " disabled"}><div class="gico">${ico(q.k)}</div><h3>${esc(tName(q.k))}</h3><p>${esc(q.ok ? t(q.k === "relaciona" || q.k === "memory" ? "clNPares" : "clNElem", { n: q.n }) : q.why)}</p></button>`).join("")}</div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`, { wide: true, onOpen: (m, done) => m.querySelectorAll("[data-cla]").forEach(b => b.onclick = () => done(b.dataset.cla)) });
    if (!k) return; const q = R.find(z => z.k === k); if (!q || !q.x) return;
    q.x.lados = lados; create(k, { x: q.x, titulo: titleOf(h) + " " + t("copySuffix"), carpeta: h.carpeta || "" });
  }
  /* ⋯ propio de una actividad (index.html lo añade a setMenu) */
  function menuExtra(id) {
    return [{ label: "🎮 " + t("clToSet"), run: () => toSet(id) }, { label: "⧉ " + t("clCopyAs"), run: () => copyAs(id) }];
  }
  function navState() { return ST.ed ? { cled: ST.ed.id || "new" } : null; }
  async function navRestore(s) { if (!s || !s.cled) { if (ST.ed) await leave(); return render(); } if (s.cled !== "new" && (!ST.ed || ST.ed.id !== s.cled)) return edit(s.cled); render(); }
  function editing() { return !!ST.ed; }

  return { render, create, edit, play, leave, cerrar, editing, playing: () => !!ST.pl, navState, navRestore, indModal, indPublish, indRevoke, openInd, section, fromSet, fromFlash, toSet, copyAs, menuExtra, compatibles,
    _ST: ST, label, isCl };
};
