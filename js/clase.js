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
  const TIPOS = ["relaciona", "clasifica", "ordena", "memory", "marcas", "puzle", "tabla"];
  /* v0.45-b2 · 📋 Tabla: el tablero, el editor y sus textos se bajan al usarla (también el alumno, al abrir el enlace) */
  const tabla = () => window.TABLA ? Promise.resolve() : V.carga("css/tabla.css", "i18n/s45t.js", "js/tabla.js"), conTabla = async k => { if (k !== "tabla") return true; try { await tabla(); return true; } catch (e) { console.error(e); toast(t("loadError"), true); return false; } };
  const IMG = k => k === "marcas" || k === "puzle";                       // 14F-2 «Imagen»: sobre una imagen de fondo
  const nLab = (k, n) => t(k === "relaciona" || k === "memory" ? "clNPares" : k === "marcas" ? "clNMarcas" : k === "puzle" ? "clNPreg" : k === "tabla" ? "clNHuecos" : "clNElem", { n });
  const ico = k => (TB() && TB().ICO[k]) || "🧲";
  const tName = k => t("clT_" + k);
  const LANGS = ["es", "et", "en", "ru"];
  const lName = l => t("vlLang_" + l);
  const ST = { cur: V.LSget("vdmClFolder", "") || "", q: "", ed: null, pl: null };
  const SETS = () => (V.sets && V.sets()) || {};
  const isCl = h => !!h && h.motor === "cl";
  const titleOf = h => (h && (h.titulo || h.name)) || "—";
  const cuenta = (tipo, x) => TB() ? TB().cuenta(tipo, x) : 0;
  const label = h => ico(h.tipo) + " " + tName(h.tipo) + " · " + nLab(h.tipo, h.n || 0);

  /* ======================= LISTA (pestaña 🧲) ======================= */
  function list() { return Object.entries(SETS()).filter(([, h]) => isCl(h)).map(([id, h]) => Object.assign({ id }, h)); }
  const ordena = L => ORD.sort("cl", L, h => ({ n: titleOf(h), c: h.n || 0, cr: ORD.nace(h.id, h), up: h.updatedAt }));
  ORD.def("cl", () => { if (!ST.ed) render(); }); VISTA.def("cl", () => { if (!ST.ed) render(); });
  function render() {
    const el = $("pCl"); if (!el || V.MAIN() !== "cl") return;
    if (ST.ed) return renderEd();
    const all = list(), q = norm(ST.q), folders = V.bfolders(), cur = folders[ST.cur] ? ST.cur : "";
    const arr = ordena(all.filter(h => q ? norm(titleOf(h)).includes(q) : ((h.carpeta && folders[h.carpeta]) ? h.carpeta : "") === cur));
    const fl = q ? [] : V.bfSorted(cur, "cl"), path = V.bfPath(cur);
    const inF = id => { const ids = V.bfDesc(id); return all.filter(h => ids.has(h.carpeta || "x")).length; };
    NAV.orden("cl", arr.map(h => h.id));                                            // v0.42-b1.2: ‹ ›
    el.innerHTML = `<div class="row clhead"><h2 class="tsec" style="margin:0">🧲 ${esc(t("nv_cl"))}</h2><span class="sp"></span>
        <button class="btn acc" id="clNew">➕ ${esc(t("clNew"))}</button><button class="btn small" id="clNewF">${esc(t("bfNew"))}</button></div>
      <p class="muted" style="margin:4px 0 10px">${esc(t("clHelp"))}</p>
      <div class="row"><input class="field" id="clQ" type="search" placeholder="${esc(t("searchPh"))}" value="${esc(ST.q)}" style="flex:1;min-width:160px">
        ${ORD.html("cl")}${VISTA.html("cl")}</div>
      ${q ? "" : `<div class="crumbs">${`<button class="crumb${cur ? "" : " on"}" data-clcrumb="">${esc(t("nv_cl"))}</button>` + path.map((p, i) => `<span class="sep">›</span><button class="crumb${i === path.length - 1 ? " on" : ""}" data-clcrumb="${p.id}">${esc(p.name)}</button>`).join("")}</div>`}
      <div class="blist grid fol${VISTA.cls("cl")}" id="clFolders">${fl.map(f => `<div class="bcard bfold"><div class="bcov" data-clf="${f.id}">📁<button class="btn icon" data-clfmore="${f.id}" aria-label="${esc(t("actions"))}">⋯</button></div><div class="bbody"><div class="bname" data-clf="${f.id}" style="cursor:pointer">${esc(f.name)}</div><div class="bmeta">${esc(t("clInF", { n: inF(f.id) }))}</div></div></div>`).join("")}</div>
      <div class="blist grid${VISTA.cls("cl")}" id="clList">${arr.map(h => V.setCardHTML(h, false, "cl")).join("") || `<div class="empty muted" style="grid-column:1/-1">${esc(t(all.length ? (q ? "noMatchesBanks" : "bfEmpty") : "clEmpty"))}</div>`}</div>`;
    V.hydrate(el);
    $("clNew").onclick = () => newModal();
    $("clNewF").onclick = () => V.bfModal(null, cur);
    $("clQ").oninput = e => { ST.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $("clQ"); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (er) {} } };
  }
  document.addEventListener("click", e => {
    if (!e.target.closest("#pCl")) return;
    const cr = e.target.closest("[data-clcrumb]"); if (cr) { ST.cur = cr.dataset.clcrumb; V.LSset("vdmClFolder", ST.cur); return render(); }
    const fm = e.target.closest("[data-clfmore]"); if (fm) { e.stopPropagation(); return V.folderMenu(fm, fm.dataset.clfmore); }      // v0.39-b3: ⋯ de la carpeta, como en Sets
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
  const blank = tipo => tipo === "relaciona" || tipo === "memory" ? { pares: [0, 1, 2].map(() => ({ a: E0(), b: E0() })) } : tipo === "clasifica" ? { grupos: [0, 1].map(() => ({ fondo: E0(), items: [E0(), E0()] })) }
    : tipo === "marcas" ? { marcas: [], modo: "etiqueta" } : tipo === "puzle" ? { preguntas: [] } : tipo === "tabla" ? { esq: "", cols: ["", ""], filas: [0, 1, 2].map(() => ({ t: "", c: [E0(), E0()] })) } : { items: [E0(), E0(), E0()] };
  /* el editor guarda también las filas vacías mientras se escribe (las quita TABLERO.norm al jugar) */
  function edNorm(tipo, x) {
    const o = TB().norm(tipo, x), keep = (L, f) => vals(L).map(f);
    const C = c => (!c || (!c.m && !String(c.t || "").trim() && !c.img && !c.aud && !c.vid)) ? Object.assign({ t: "" }, c && c.pista ? { pista: c.pista } : {}) : TB().carta(c);      // §2.45: sin tipo elegido todavía = botones
    if (tipo === "relaciona" || tipo === "memory") o.pares = keep(x.pares, p => ({ a: C(p && p.a), b: C(p && p.b) }));
    if (tipo === "relaciona") o.extra = keep(x.extra, C).slice(0, 3);
    if (tipo === "clasifica") o.grupos = keep(x.grupos, g => ({ fondo: C(g && g.fondo), items: keep(g && g.items, C) }));
    if (tipo === "ordena") o.items = keep(x.items, C);
    if (tipo === "marcas") o.marcas = keep(x.marcas, m => ({ x: m && m.x != null ? +m.x : null, y: m && m.y != null ? +m.y : null, col: (m && +m.col) || 0, c: C(m && m.c) }));      // también las sin colocar
    if (tipo === "tabla") { o.cols = vals(x.cols).map(c => String(c)); if (!o.cols.length) o.cols = [""]; const en = (f, j) => (f && f.c && f.c[j]) || {}; o.filas = keep(x.filas, f => ({ t: String((f && f.t) || ""), c: o.cols.map((_, j) => Object.assign({ t: String(en(f, j).t || "") }, en(f, j).d ? { d: 1 } : {})) })); if (!o.filas.length) o.filas = [{ t: "", c: o.cols.map(E0) }]; }
    if (tipo === "puzle") o.preguntas = keep(x.preguntas, q => Object.assign({}, q));                                                                       // también las incompletas (no salen al jugar)
    return o;
  }
  async function create(tipo, pre) {
    if (!await conTabla(tipo) || window.NUEVO && !await NUEVO.salir()) return; pre = pre || {};
    ST.ed = { id: null, nid: rid(), tipo, head: { motor: "cl", creacion: "clase", tipo, titulo: pre.titulo || "", desc: "", carpeta: pre.carpeta != null ? pre.carpeta : ST.cur }, x: edNorm(tipo, pre.x || blank(tipo)), st: "", tm: null, dirty: false };
    if (pre.x) ST.ed.dirty = true;
    const E = ST.ed; await goTab(); if (ST.ed !== E) return; if (window.NUEVO) { NUEVO.nuevo("cl", E.nid); render(); } if (pre.x && pre.titulo) save(true);
    setTimeout(() => { const i = $("clEdT"); if (i && !i.value) i.focus(); }, 40);
  }
  async function edit(id, o = {}) {
    const h = SETS()[id]; if (!isCl(h)) return; if (window.NUEVO) { const a = NUEVO.abierto(); if (a && a.id !== id && !await NUEVO.salir()) return; }
    let x = null; try { x = await B.get(P("setx/" + id)); } catch (e) { console.error(e); return toast(t("loadError"), true); }
    if (!await conTabla(h.tipo)) return; ST.ed = { id, tipo: h.tipo, head: Object.assign({}, h), x: edNorm(h.tipo, x || {}), st: "saved", tm: null, dirty: false };
    await goTab(o.push); if (window.NUEVO && ST.ed && ST.ed.id === id) { NUEVO.abre("cl", id); render(); }
  }
  async function goTab(push) { if (V.MAIN() !== "cl") await V.setMain("cl"); else render(); window.scrollTo(0, 0); if (push === false) V.navReplace(); else V.navPush(); }
  /* v0.42-b1.2: ‹ › entre las actividades de la carpeta, sean del tipo que sean. Primero se guarda; si no se puede, no se pasa */
  NAV.def("cl", { hay: id => isCl(SETS()[id]) && !(window.OFF && OFF.orig("sets", id)), nombre: id => titleOf(SETS()[id]), ids: id => { const f = (SETS()[id] || {}).carpeta || ""; return ordena(list().filter(h => (h.carpeta || "") === f)).map(h => h.id); },
    abrir: async id => { if (window.NUEVO && !await NUEVO.salir()) return; if (ST.ed && ST.ed.dirty && !await save(true)) return toast("⚠ " + t("clNotSaved"), true); if (ST.ed) clearTimeout(ST.ed.tm); await edit(id, { push: false }); },
    tit: "clNew", dup: async id => { if (ST.ed && ST.ed.dirty && !await save(true)) { toast("⚠ " + t("clNotSaved"), true); return null; } return V.copySet(id); },
    nuevo: async id => { if (ST.ed && ST.ed.dirty && !await save(true)) return toast("⚠ " + t("clNotSaved"), true); const h = SETS()[id] || {}; return create(h.tipo, { carpeta: h.carpeta || "" }); } });
  async function leave() { if (ST.ed && ST.ed.dirty) await save(true); ST.ed = null; }
  /* v0.41-b2 · lo que necesita js/nuevo.js de una actividad recién creada */
  const idEd = E => E.id || E.nid;
  const nuevoEd = {
    flush: async id => { const E = ST.ed; if (E && idEd(E) === id) { if (E.dirty) await save(true); for (let i = 0; i < 40 && E.saving; i++) await new Promise(r => setTimeout(r, 50)); } return true; },
    hay: id => ST.ed && idEd(ST.ed) === id ? !!ST.ed.id : !!SETS()[id], nombre: id => (ST.ed && idEd(ST.ed) === id ? ST.ed.head.titulo : (SETS()[id] || {}).titulo) || t("clUntitled"),
    bib: async id => ["cl|" + id], pinta: () => { if (ST.ed) render(); }, suelta: () => { if (ST.ed) clearTimeout(ST.ed.tm); ST.ed = null; }
  };
  async function back() { if (window.NUEVO && !await NUEVO.salir()) return; await leave(); render(); V.navPush(); }
  const hasContent = E => !!(E.head.titulo || cuenta(E.tipo, TB().norm(E.tipo, E.x)));
  function touch() { const E = ST.ed; if (!E) return; E.dirty = true; clearTimeout(E.tm); E.tm = setTimeout(() => save(), 700); stat(); }
  async function save(now) {
    const E = ST.ed; if (!E) return true; clearTimeout(E.tm);
    if (!E.dirty) return true; if (!E.id && !hasContent(E)) return true;               // borrador: no se escribe nada hasta el título o el primer elemento
    const id = E.id || E.nid || rid(), t0 = B.now(), x = JSON.parse(JSON.stringify(E.x, (k, v) => k.charAt(0) === "_" ? undefined : v)), n = cuenta(E.tipo, TB().norm(E.tipo, x));
    const head = Object.assign({}, E.head, { motor: "cl", creacion: "clase", tipo: E.tipo, titulo: E.head.titulo || t("clUntitled"), n, updatedAt: t0 });
    if (!E.id) head.createdAt = t0;
    E.saving = true; E.st = "saving"; stat();
    try { await B.update("", { [P("sets/" + id)]: head, [P("setx/" + id)]: x }); E.id = id; E.head = head; E.dirty = false; E.st = "saved"; if (window.BIB && ["relaciona", "memory"].includes(E.tipo)) BIB.tocar("cl|" + id); }
    catch (e) { console.error(e); E.st = "err"; }
    E.saving = false; stat(); return E.st === "saved";
  }
  function stat() { const s = $("clEdSt"), E = ST.ed; if (!s || !E) return; s.className = "muted clst " + (E.st || ""); s.textContent = E.st === "err" ? "⚠ " + t("clNotSaved") : E.dirty ? "… " + t("clSaving") : E.id ? "✔ " + t("clSaved") : t("clDraft"); }

  /* una casilla: imagen · texto · 🔊 (nada · voz · grabado) */
  /* §2.45 · una casilla como en LearningApps: primero se elige qué es (Texto · Imagen · Texto para leer · Audio · Vídeo) y después se rellena; ✕ vuelve a elegir; 💡 Sugerencia */
  const MED = [["t", "🅰", "clM_t"], ["img", "🖼", "clM_img"], ["tts", "🗣", "clM_tts"], ["aud", "🎵", "clM_aud"], ["vid", "🎬", "clM_vid"]];
  const fmtT = s => { s = Math.max(0, Math.round(+s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const casH = (path, c, ph) => {
    c = c || {}; const memo = ST.ed && (ST.ed.tipo === "memory" || ST.ed.tipo === "marcas"), m = c.m || (c.t || c.img || c.aud || c.vid ? TB().medio(c) : "");
    const hint = `<button class="clhintb${c.pista ? " on" : ""}" data-cashint="1" title="${esc(t("clHint"))}" aria-label="${esc(t("clHint"))}">💡</button>${c.pista != null && (c.pista || c._h) ? `<input class="field clhint" data-caspista="1" value="${esc(c.pista || "")}" placeholder="${esc(t("clHintPh"))}" maxlength="120">` : ""}`;
    if (!m) return `<div class="clcas pick" data-cas="${path}"><span class="clph">${esc(ph || "")}</span>${MED.filter(q => !(memo && q[0] === "vid")).map(([k, i, l]) => `<button class="btn small clmed" data-casm="${k}">${i} ${esc(t(l))}</button>`).join("")}</div>`;
    const x = `<button class="clx" data-casx="1" title="${esc(t("clMChange"))}" aria-label="${esc(t("clMChange"))}">✕</button>`;
    if (m === "img") return `<div class="clcas m-img" data-cas="${path}"><button class="clim on" data-casimg="1" title="${esc(t("clImg"))}" aria-label="${esc(t("clImg"))}">${c.img ? `<img data-img="${esc(c.img)}" alt="">` : "🖼"}</button>
      <input class="field sm" data-castx="1" value="${esc(c.t || "")}" placeholder="${esc(t("clNamePh"))}" maxlength="80">${hint}${x}</div>`;
    if (m === "aud") return `<div class="clcas m-aud" data-cas="${path}"><span class="clmi">🎵</span><button class="btn small" data-casrec="1">🎙 ${esc(t("clRec"))}</button><label class="btn small">📁 ${esc(t("clUpload"))}<input type="file" accept="audio/*" data-casup="1" hidden></label>
      ${c.aud ? `<button class="btn small" data-casplay="1">▶</button>` : `<span class="muted">${esc(t("clNoAud"))}</span>`}<input class="field sm" data-castx="1" value="${esc(c.t || "")}" placeholder="${esc(t("clNamePh"))}" maxlength="80">${hint}${x}</div>`;
    if (m === "vid") { const v = c.vid || {}, vi = TB().vidInfo(v.u) || {};
      return `<div class="clcas m-vid" data-cas="${path}"><button class="clim on" data-casvid="1" title="${esc(t("clVidPick"))}">${vi.thumb ? `<img src="${esc(vi.thumb)}" alt="">` : "🎬"}</button><button class="btn small" data-casvid="1">🎬 ${esc(t("clVidPick"))}</button>
      ${v.u ? `<button class="btn small" data-castime="1">⟷ ${esc(t("clVidTime"))}: ${fmtT(v.ini)} – ${v.fin ? fmtT(v.fin) : "∞"}</button>` : ""}<input class="field sm" data-castx="1" value="${esc(c.t || "")}" placeholder="${esc(t("clNamePh"))}" maxlength="80">${hint}${x}</div>`; }
    const tts = m === "tts";
    return `<div class="clcas m-${m}" data-cas="${path}"><span class="clmi">${tts ? "🗣" : "🅰"}</span><input class="field" data-castx="1" value="${esc(c.t || "")}" placeholder="${esc(tts ? t("clTtsPh") : ph || "")}" maxlength="120">
      ${tts ? `<button class="btn icon" data-casplay="1" aria-label="▶">▶</button>` : ""}${hint}${x}</div>`;
  };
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
      <div class="row"><button class="btn small" id="clAdd">＋ ${esc(t("clAddPar"))}</button><span class="muted" style="font-size:var(--t13)">Ctrl+Enter</span></div>
      ${tp === "relaciona" ? `<h3 class="clh3">${esc(t("clExtra"))}</h3><div class="clrows">${x.extra.map((c, i) => `<div class="clrow" data-xrow="${i}">${casH("extra." + i, c, t("clExtraPh"))}<button class="btn icon" data-xdel="${i}" aria-label="${esc(t("delete"))}">🗑</button></div>`).join("")}</div>${x.extra.length < 3 ? `<button class="btn small" id="clAddX">＋ ${esc(t("clAddExtra"))}</button>` : ""}` : ""}`;
    else if (tp === "clasifica") rows = `<div class="clgroups">${x.grupos.map((g, gi) => `<div class="clgrp c${gi % 8}"><div class="clgh"><b>${esc(t("clGroup"))} ${gi + 1}</b>${casH("grupos." + gi + ".fondo", g.fondo, t("clGroupPh"))}<button class="btn icon" data-gdel="${gi}" aria-label="${esc(t("delete"))}">🗑</button></div>
        ${g.items.map((c, i) => `<div class="clrow" data-grow="${gi}.${i}">${casH("grupos." + gi + ".items." + i, c, t("clItemPh"))}<button class="btn icon" data-gidel="${gi}.${i}" aria-label="${esc(t("delete"))}">🗑</button></div>`).join("")}
        <button class="btn small" data-giadd="${gi}">＋ ${esc(t("clAddItem"))}</button></div>`).join("")}</div><button class="btn small" id="clAddG">＋ ${esc(t("clAddGroup"))}</button>`;
    else if (IMG(tp)) rows = imgEdHTML(E); else if (tp === "tabla") rows = TABLA.html(E, { t });
    else rows = `<p class="muted" style="margin:4px 0">${esc(t("clOrdH"))}</p><div class="clrows" id="clRows">${x.items.map((c, i) => `<div class="clrow" data-row="${i}"><span class="clnum">${i + 1}</span>${casH("items." + i, c, t("clItemPh"))}
        <span class="clmv"><button class="btn icon" data-up="${i}" aria-label="↑">↑</button><button class="btn icon" data-dn="${i}" aria-label="↓">↓</button><button class="btn icon" data-del="${i}" aria-label="${esc(t("delete"))}">🗑</button></span></div>`).join("")}</div>
      <div class="row"><button class="btn small" id="clAdd">＋ ${esc(t("clAddItem"))}</button><span class="muted" style="font-size:var(--t13)">Ctrl+Enter</span></div>`;
    const opts = [], selL = (k, l, v, L) => `<label class="clopt">${esc(t(l))} <select class="field" data-opts="${k}">${L.map(([val, lb]) => `<option value="${val}"${v === val ? " selected" : ""}>${esc(t(lb))}</option>`).join("")}</select></label>`;
    if (tp === "marcas") {
      opts.push(selL("modo", "clO_mmodo", x.modo, [["etiqueta", "clModeEt"], ["donde", "clModeDonde"]]));
      opts.push(sel("corr", x.corr, [["momento", "clCorrNow"], ["final", "clCorrEnd"]]));
      opts.push(`<label class="clopt"><input type="checkbox" data-opt="ocultarOk" ${x.ocultarOk ? "checked" : ""}${x.corr === "final" ? " disabled" : ""}> ${esc(t("clHideOkM"))}</label>`);
      opts.push(selL("zona", "clO_zona", x.zona, [["S", "clZonaS"], ["M", "clZonaM"], ["L", "clZonaL"]]));
      if (x.modo === "etiqueta") opts.push(selL("opciones", "clO_opciones", x.opciones, [["todas", "clOpTodas"], ["color", "clOpColor"]]));
      else { opts.push(selL("orden", "clO_orden", x.orden, [["azar", "clOrdAzar"], ["fijo", "clOrdFijo"]])); opts.push(opt("ayuda", x.ayuda, "clAyuda")); }
    }
    if (tp === "puzle") {
      const n = TB().pzValidas(x.preguntas).length, im = V.imgMeta && V.imgMeta(x.fondo), auto = TB().rejillaPuzle(Math.min(n, TB().PZMAX), im && im.w && im.h ? im.w / im.h : 4 / 3), rv = x.rej ? x.rej.f + "x" + x.rej.c : "";
      opts.push(`<label class="clopt">${esc(t("clO_rej"))} <select class="field" id="clRej"><option value="">${esc(t("clRejAuto", { f: auto.f, c: auto.c }))}</option>${[[2, 2], [2, 3], [3, 3], [3, 4], [4, 4], [4, 5], [5, 5], [5, 6], [6, 6]].map(([f, c]) => `<option value="${f}x${c}"${rv === f + "x" + c ? " selected" : ""}>${f} × ${c}</option>`).join("")}</select></label>`);
      opts.push(selL("fallo", "clO_fallo", x.fallo, [["repite", "clFalloRep"], ["tapada", "clFalloTap"]]));
    }
    if (tp !== "memory" && !IMG(tp) && !(tp === "ordena" && x.modo === "libre")) opts.push(sel("corr", x.corr, [["momento", "clCorrNow"], ["final", "clCorrEnd"]]));
    if (tp !== "ordena" && tp !== "tabla" && !IMG(tp)) opts.push(`<label class="clopt" title="${esc(t("clHideOkH"))}"><input type="checkbox" data-opt="ocultarOk" ${x.ocultarOk ? "checked" : ""}${tp !== "memory" && x.corr === "final" ? " disabled" : ""}> ${esc(t(tp === "clasifica" ? "clHideOkC" : "clHideOk"))}</label>`);
    opts.push(sel("tam", x.tam, [["S", "clTamS"], ["M", "clTamM"], ["L", "clTamL"]]));
    if (tp === "tabla") { opts.unshift(selL("modo", "tbModo", x.modo, [["arrastra", "tbArrastra"], ["escribe", "tbEscribe"]])); if (x.modo === "escribe") opts.push(opt("tildes", x.tildes, "b5Tc")); }
    if (tp === "relaciona") { opts.push(sel("orient", x.orient, [["v", "clOrV"], ["h", "clOrH"]])); opts.push(opt("colores", x.colores, "clColores")); }
    if (tp === "clasifica") { opts.push(sel("mostrar", x.mostrar, [["una", "clShowOne"], ["todas", "clShowAll"]])); opts.push(sel("orden", x.orden, [["azar", "clOrdAzar"], ["turnos", "clOrdTurn"]])); }
    if (tp === "ordena") { opts.push(sel("modo", x.modo, [["vertical", "clModeV"], ["horizontal", "clModeH"], ["libre", "clModeL"]])); opts.push(opt("numeros", x.numeros, "clNums")); }
    opts.push(opt("sonido", x.sonido, "clSound"));
    el.innerHTML = `<div class="cled">
      <div class="row cledtop"><button class="btn small" id="clBack" title="${esc(t("nv_cl"))}">${esc(t("back"))}</button>${E.id ? NAV.html("cl", E.id) : ""}<span class="cltp">${ico(tp)} ${esc(tName(tp))}</span>
        ${two ? `<button class="btn small" id="clSwap" title="${esc(t("clSwapH"))}">⇄ ${esc(tName(tp === "relaciona" ? "memory" : "relaciona"))}</button>` : ""}
        <span class="sp"></span><span id="clEdSt" class="muted clst"></span>
        ${window.NUEVO && NUEVO.es("cl", E.id || E.nid) ? `<button class="btn small acc" id="clSave" title="${esc(t("nuTip"))}">💾 ${esc(t("save"))}</button>` : ""}
        <button class="btn small" id="clPrev">👁 ${esc(t("clPreview"))}</button><button class="btn acc" id="clPlay"${miss.length ? " disabled" : ""}>▶ ${esc(t("bpPlay"))}</button>${E.id ? `<button class="btn icon" id="clMore" aria-label="${esc(t("actions"))}">⋯</button>` : ""}</div>
      <input class="field w cltitle" id="clEdT" maxlength="80" placeholder="${esc(t("clTitlePh"))}" value="${esc(E.head.titulo || "")}">
      ${miss.length ? `<p class="msg bad" id="clMiss">⚠ ${esc(missTxt(tp, miss))}</p>` : `<p class="msg ok" id="clMiss">✔ ${esc(t("clReady", { n }))}${n >= 30 ? " · " + t("clMany") : ""}</p>`}
      <div class="row cllangs">${two ? `<label>${esc(t("clSideA"))} ${langSel("clLA", x.lados[0])}</label><label>${esc(t("clSideB"))} ${langSel("clLB", x.lados[1])}</label>` : `<label>${esc(t("clLang"))} ${langSel("clLA", x.lados[0])}</label>`}
        ${tp === "puzle" || tp === "tabla" ? "" : `<button class="btn small" id="clVozA">🗣 ${esc(t(two ? "clVozA" : "clVozAll"))}</button>`}${two ? `<button class="btn small" id="clVozB">🗣 ${esc(t("clVozB"))}</button>` : ""}</div>
      <details class="cltask"${x.tarea ? " open" : ""}><summary>📝 ${esc(t("clTask"))}</summary><textarea class="field w" id="clTa" maxlength="300" placeholder="${esc(t("clTaskPh"))}">${esc(x.tarea)}</textarea>
        <input class="field w" id="clTaEt" maxlength="300" placeholder="${esc(t("clTaskEtPh"))}" value="${esc(x.tarea_et)}"></details>
      <div class="row clopts">${opts.join("")}</div>
      <div class="row climp"><b>${esc(t("seImportFrom"))}:</b><button class="btn small" id="clImpF">🃏 Flashcards</button><button class="btn small" id="clImpS">🎮 ${esc(t("clASet"))}</button><button class="btn small" id="clImpL">📋 ${esc(t("clAList"))}</button>${tp === "marcas" ? `<button class="btn small" id="clImpD">📍 ${esc(t("clDiag"))}</button>` : ""}</div>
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
    if ($("clSave")) $("clSave").onclick = async () => { E.dirty = E.dirty || !E.id; if (!hasContent(E)) return toast(t("clDraft"), true); if (await save(true)) { await NUEVO.guardar(); toast("💾 " + t("savedOk")); } };
    $("clEdT").oninput = e => { E.head.titulo = e.target.value; touch(); };
    $("clTa").oninput = e => { x.tarea = e.target.value; touch(); }; $("clTaEt").oninput = e => { x.tarea_et = e.target.value; touch(); };
    $("clFb").oninput = e => { x.feedback = e.target.value; touch(); };
    $("clLA").onchange = e => { x.lados[0] = e.target.value; touch(); renderEd(); }; if ($("clLB")) $("clLB").onchange = e => { x.lados[1] = e.target.value; touch(); renderEd(); };
    /* 🗣 todo un lado «texto para leer» (o vuelta a texto): solo las tarjetas de texto */
    const vozSide = path => { const L = E.tipo === "relaciona" || E.tipo === "memory" ? x.pares.map(p => p[path]) : E.tipo === "clasifica" ? [].concat(...x.grupos.map(g => g.items)) : E.tipo === "marcas" ? x.marcas.map(m => m.c) : x.items; const T = L.filter(c => c && c.t && (c.m === "t" || c.m === "tts" || !c.m)); const on = !T.every(c => c.m === "tts"); T.forEach(c => { c.m = on ? "tts" : "t"; delete c.voz; }); touch(); renderEd(); };
    if ($("clVozA")) $("clVozA").onclick = () => vozSide("a"); if ($("clVozB")) $("clVozB").onclick = () => vozSide("b");
    el.querySelectorAll("[data-opt]").forEach(c => c.onchange = () => { x[c.dataset.opt] = c.checked; touch(); });
    el.querySelectorAll("[data-opts]").forEach(c => c.onchange = () => { x[c.dataset.opts] = c.value; touch(); if (["corr", "modo", "zona", "fallo"].includes(c.dataset.opts)) renderEd(); });
    if (IMG(E.tipo)) wireImgEd(E); if (E.tipo === "tabla") TABLA.wire(el, E, { touch, renderEd, refreshMiss, confirma: async w => !!await confirmBox(w ? t("nvDelRow", { w }) : t("nvDelRow0"), t("nvSi"), true, t("nvNoB")) && ST.ed === E });
    $("clPlay").onclick = async () => { await save(true); play(E.id ? E.id : { tipo: E.tipo, x: E.x, titulo: E.head.titulo }); };
    $("clPrev").onclick = () => play({ tipo: E.tipo, x: E.x, titulo: E.head.titulo }, { vista: true });
    const mo = $("clMore"); if (mo) mo.onclick = e => { e.stopPropagation(); V.setMenu(mo, E.id); };
    const sw = $("clSwap"); if (sw) sw.onclick = () => { E.tipo = E.tipo === "relaciona" ? "memory" : "relaciona"; E.head.tipo = E.tipo; E.x = edNorm(E.tipo, Object.assign({}, x)); touch(); renderEd(); };
    $("clImpF").onclick = () => importar("f"); $("clImpS").onclick = () => importar("s"); $("clImpL").onclick = () => importar("l"); if ($("clImpD")) $("clImpD").onclick = () => importarDiagrama();
    el.querySelectorAll("[data-castx]").forEach(i => {
      i.oninput = () => { const path = i.closest("[data-cas]").dataset.cas, c = getAt(x, path) || {}; c.t = i.value; delete c.ia; if (!c.m) c.m = "t"; setAt(x, path, c); touch(); refreshMiss(); };
      i.onpaste = e => { const txt = (e.clipboardData || window.clipboardData).getData("text"); if (!/\n/.test(txt.trim())) return; e.preventDefault(); pegarFilas(i.closest("[data-cas]").dataset.cas, txt); };
      i.onkeydown = e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); addRow(i.closest("[data-cas]").dataset.cas); } };
    });
    const pth = b => b.closest("[data-cas]").dataset.cas, card = path => getAt(x, path) || {}, putc = (path, c) => { setAt(x, path, c); touch(); renderEd(); };
    el.querySelectorAll("[data-casm]").forEach(b => b.onclick = async () => { const path = pth(b), c = card(path), k = b.dataset.casm; c.m = k; delete c.voz; setAt(x, path, c);
      if (k === "img") return pickImg(path, true); if (k === "vid") return pickVid(path, true); if (k === "aud") { touch(); renderEd(); return; }
      touch(); renderEd(); setTimeout(() => { const i = $("pCl").querySelector(`[data-cas="${path}"] [data-castx]`); if (i) i.focus(); }, 20); });
    el.querySelectorAll("[data-casx]").forEach(b => b.onclick = () => { const path = pth(b), c = card(path); putc(path, Object.assign({ t: "" }, c.pista ? { pista: c.pista } : {})); });
    el.querySelectorAll("[data-casimg]").forEach(b => b.onclick = () => pickImg(pth(b)));
    el.querySelectorAll("[data-casvid]").forEach(b => b.onclick = () => pickVid(pth(b)));
    el.querySelectorAll("[data-castime]").forEach(b => b.onclick = () => corteVid(pth(b)));
    el.querySelectorAll("[data-casrec]").forEach(b => b.onclick = async () => { const path = pth(b), id = await grabar(); if (id) { const c = card(path); c.aud = id; putc(path, c); } });
    el.querySelectorAll("[data-casup]").forEach(i => i.onchange = async () => { const path = pth(i), f = i.files[0]; if (!f) return; const id = await subirAudio(f); if (id) { const c = card(path); c.aud = id; if (!c.t) c.t = f.name.replace(/\.[^.]+$/, ""); putc(path, c); } });
    el.querySelectorAll("[data-casplay]").forEach(b => b.onclick = () => { const path = pth(b); oir(card(path), langOfPath(path)); });
    el.querySelectorAll("[data-cashint]").forEach(b => b.onclick = () => { const path = pth(b), c = card(path); if (c.pista == null || (!c.pista && c._h)) { c.pista = c.pista || ""; c._h = !c._h; } setAt(x, path, c); renderEd(); setTimeout(() => { const i = $("pCl").querySelector(`[data-cas="${path}"] [data-caspista]`); if (i) i.focus(); }, 20); });
    el.querySelectorAll("[data-caspista]").forEach(i => i.oninput = () => { const path = pth(i), c = card(path); c.pista = i.value; setAt(x, path, c); touch(); });
    const L = E.tipo === "ordena" ? x.items : x.pares, mv = (i, d) => { const j = i + d; if (!L || j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; touch(); renderEd(); NAV.brilla(`#clRows [data-row="${j}"]`); };
    el.querySelectorAll("[data-up]").forEach(b => b.onclick = () => mv(+b.dataset.up, -1)); el.querySelectorAll("[data-dn]").forEach(b => b.onclick = () => mv(+b.dataset.dn, 1));
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => { const i = +b.dataset.del; if (await borra(L[i])) { L.splice(i, 1); touch(); renderEd(); } });
    const ad = $("clAdd"); if (ad) ad.onclick = () => addRow();
    const ax = $("clAddX"); if (ax) ax.onclick = () => { x.extra.push({ t: "" }); touch(); renderEd(); focusLast("[data-xrow]"); };
    el.querySelectorAll("[data-xdel]").forEach(b => b.onclick = async () => { const i = +b.dataset.xdel; if (await borra(x.extra[i])) { x.extra.splice(i, 1); touch(); renderEd(); } });
    const ag = $("clAddG"); if (ag) ag.onclick = () => { x.grupos.push({ fondo: { t: "" }, items: [{ t: "" }, { t: "" }] }); touch(); renderEd(); };
    el.querySelectorAll("[data-gdel]").forEach(b => b.onclick = async () => { const g = x.grupos[+b.dataset.gdel]; if (g.items.some(c => c.t || c.img) && !await confirmBox(t("clGroupDelQ"), t("delete"))) return; x.grupos.splice(+b.dataset.gdel, 1); touch(); renderEd(); });
    el.querySelectorAll("[data-giadd]").forEach(b => b.onclick = () => { const gi = +b.dataset.giadd; x.grupos[gi].items.push({ t: "" }); touch(); renderEd(); focusLast(`[data-grow^="${gi}."]`); });
    el.querySelectorAll("[data-gidel]").forEach(b => b.onclick = async () => { const [gi, i] = b.dataset.gidel.split(".").map(Number); if (await borra(x.grupos[gi].items[i])) { x.grupos[gi].items.splice(i, 1); touch(); renderEd(); } });
  }

  /* v0.42-b1.2: antes de quitar un elemento con algo dentro, pregunta (Enter = sí); los vacíos se quitan sin más */
  async function borra(c) {
    const E = ST.ed, uno = o => o && (o.t || o.texto || (o.a && o.a.t) || (o.b && o.b.t)) || "", algo = o => !!o && typeof o === "object" && (uno(o) || o.img || o.aud || o.vid || (o.media && o.media.img) || (o.correcta || []).length || algo(o.a) || algo(o.b));
    if (!algo(c)) return true; const w = String(uno(c)).slice(0, 60); return !!await confirmBox(w ? t("nvDelRow", { w }) : t("nvDelRow0"), t("nvSi"), true, t("nvNoB")) && ST.ed === E;
  }

  /* ======================= 14F-2 · editor de 📍 Marcas y 🖼 Puzle de preguntas ======================= */
  const QT = ["elegir", "vf", "escribe"];                                 // los que se escriben aquí (el resto llega importado de un set)
  const lista = v => String(v || "").split("|").map(s => s.trim()).filter(Boolean);
  function imgEdHTML(E) {
    const x = E.x, tp = E.tipo, im = x.fondo && V.imgMeta ? V.imgMeta(x.fondo) : null;
    let over = "";
    if (tp === "marcas") over = x.marcas.map((m, i) => m.x == null ? "" : `<span class="clpin c${m.col || 0}" data-pin="${i}" style="left:${m.x}%;top:${m.y}%">${i + 1}</span>`).join("");
    else if (x.fondo) { const n = TB().pzValidas(x.preguntas).length, rj = TB().norm("puzle", x).rej || TB().rejillaPuzle(Math.min(n, TB().PZMAX), im && im.w && im.h ? im.w / im.h : 4 / 3);
      over = `<div class="clpzgrid" style="grid-template-columns:repeat(${rj.c},1fr);grid-template-rows:repeat(${rj.f},1fr)">${Array.from({ length: rj.f * rj.c }, (_, k) => `<span>${k + 1}</span>`).join("")}</div>`; }
    const ar = im && im.w && im.h ? `aspect-ratio:${im.w}/${im.h};width:min(100%, calc(62vh * ${im.w} / ${im.h}))` : "";          // tamaño fijo antes de cargar: los toques no se desplazan
    const pic = x.fondo ? `<div class="clpic${tp === "marcas" ? " mk" : ""}" id="clPic"><img data-img="${esc(x.fondo)}" alt="" draggable="false" style="${ar}">${over}</div>`
      : `<button class="clpicempty" id="clFondoB">🖼 ${esc(t("clFondoPick"))}<small>${esc(t("clFondoH"))}</small></button>`;
    const head = `<h3 class="clh3">🖼 ${esc(t("clFondo"))}</h3><div class="clpicbox">${pic}</div>
      <div class="row clpicbar">${x.fondo ? `<button class="btn small" id="clFondo">🖼 ${esc(t("clFondoChange"))}</button>` : ""}${tp === "marcas" && x.fondo ? `<span class="muted">${esc(t("clMarkH"))}</span>` : ""}${im && im.w ? `<span class="muted">${im.w} × ${im.h}</span>` : ""}</div>`;
    if (tp === "marcas") {
      const rows = x.marcas.map((m, i) => `<div class="clrow clmrow${m.x == null ? " unpl" : ""}" data-mrow="${i}"><button class="clmk c${m.col || 0}" data-mcol="${i}" title="${esc(t("clColor"))}" aria-label="${esc(t("clColor"))}">${i + 1}</button>${casH("marcas." + i + ".c", m.c, t("clMark") + " " + (i + 1))}
        ${m.x == null ? `<span class="clunpl">⚠ ${esc(t("clUnplaced"))}</span>` : ""}<button class="btn icon" data-mdel="${i}" aria-label="${esc(t("delete"))}">🗑</button></div>`).join("");
      return head + `<h3 class="clh3">📍 ${esc(t("clMarks"))}</h3><div class="clrows" id="clRows">${rows}</div><div class="row"><button class="btn small" id="clAddM">＋ ${esc(t("clAddMark"))}</button></div>`;
    }
    const bad = x.preguntas.length - TB().pzValidas(x.preguntas).length;
    const rows = x.preguntas.map((q, i) => qRowHTML(q, i)).join("");
    return head + `<h3 class="clh3">❓ ${esc(t("clQs"))}</h3>${bad ? `<p class="msg bad" style="font-size:var(--t14)">⚠ ${esc(t("clQBadN", { n: bad }))}</p>` : ""}<div class="clrows" id="clRows">${rows}</div>
      <div class="row"><button class="btn small" id="clAddQ">＋ ${esc(t("clAddQ"))}</button></div>
      <label class="lbl" style="margin-top:12px">💡 ${esc(t("clGuessH"))}</label><input class="field w" id="clGuessA" maxlength="120" placeholder="${esc(t("clGuessPh"))}" value="${esc(x.adivina || "")}">`;
  }
  function qRowHTML(q, i) {
    const QM = window.QM, ok = !QM || !QM.validar(QM.normalizar(q)).filter(e => e !== "tiempo").length, edit = QT.includes(q.tipo), img = q.media && q.media.img;
    const tsel = `<select class="field clqt" data-qt="${i}">${QT.map(k => `<option value="${k}"${q.tipo === k ? " selected" : ""}>${esc(V.qName(k))}</option>`).join("")}${edit ? "" : `<option value="${esc(q.tipo)}" selected>${esc(V.qName(q.tipo))}</option>`}</select>`;
    let body = "";
    if (q.tipo === "elegir") body = `<input class="field" data-qf="texto" value="${esc(q.texto || "")}" placeholder="${esc(t("clQText"))}" maxlength="200"><input class="field sm" data-qf="ok" value="${esc((q.correcta || [])[0] || "")}" placeholder="✔ ${esc(t("clQOk"))}" maxlength="80"><input class="field" data-qf="bad" value="${esc((q.incorrectas || []).join(" | "))}" placeholder="✘ ${esc(t("clQBad"))}" maxlength="200">`;
    else if (q.tipo === "escribe") body = `<input class="field" data-qf="texto" value="${esc(q.texto || "")}" placeholder="${esc(t("clQText"))}" maxlength="200"><input class="field" data-qf="val" value="${esc((q.correcta || []).join(" | "))}" placeholder="✔ ${esc(t("clQVal"))}" maxlength="200">`;
    else if (q.tipo === "vf") body = `<input class="field" data-qf="texto" value="${esc(q.texto || "")}" placeholder="${esc(t("clQText"))}" maxlength="200"><select class="field" data-qf="vf"><option value="1"${q.vf !== false ? " selected" : ""}>✔ ${esc(t("clVTrue"))}</option><option value="0"${q.vf === false ? " selected" : ""}>✘ ${esc(t("clVFalse"))}</option></select>`;
    else body = `<span class="clqro">${esc(String(q.texto || (q.correcta || [])[0] || (q.pares || []).map(p => p.a + "–" + p.b).join(", ") || "").slice(0, 90))} <small class="muted">· ${esc(t("clQRO"))}</small></span>`;
    return `<div class="clrow clqrow${ok ? "" : " bad"}" data-q="${i}"><span class="clnum">${i + 1}</span>${tsel}${edit ? `<button class="clim${img ? " on" : ""}" data-qimg="${i}" title="${esc(t("clImg"))}" aria-label="${esc(t("clImg"))}">${img ? `<img data-img="${esc(img)}" alt="">` : "🖼"}</button>` : ""}${body}
      <span class="clmv"><button class="btn icon" data-qprev="${i}" aria-label="👁" title="${esc(t("clPreview"))}">👁</button><button class="btn icon" data-qup="${i}" aria-label="↑">↑</button><button class="btn icon" data-qdn="${i}" aria-label="↓">↓</button><button class="btn icon" data-qdel="${i}" aria-label="${esc(t("delete"))}">🗑</button></span></div>`;
  }
  function wireImgEd(E) {
    const el = $("pCl"), x = E.x;
    const fb = $("clFondoB") || $("clFondo"); if (fb) fb.onclick = () => pickFondo(); if ($("clFondoB") && $("clFondo")) $("clFondo").onclick = () => pickFondo();
    if (E.tipo === "marcas") {
      const pic = $("clPic"); if (pic) {
        let dr = null;
        pic.onpointerdown = e => { const pin = e.target.closest("[data-pin]"), r = pic.getBoundingClientRect(); e.preventDefault();
          dr = { pin: pin ? +pin.dataset.pin : null, el: pin, sx: e.clientX, sy: e.clientY, moved: false, r }; try { pic.setPointerCapture(e.pointerId); } catch (er) {} };
        pic.onpointermove = e => { if (!dr || dr.pin == null) return; if (!dr.moved && Math.hypot(e.clientX - dr.sx, e.clientY - dr.sy) < 5) return; dr.moved = true;
          const px = Math.max(0, Math.min(100, (e.clientX - dr.r.left) / dr.r.width * 100)), py = Math.max(0, Math.min(100, (e.clientY - dr.r.top) / dr.r.height * 100)); dr.el.style.left = px + "%"; dr.el.style.top = py + "%"; dr.px = px; dr.py = py; };
        pic.onpointerup = e => { const d = dr; dr = null; if (!d) return;
          if (d.pin != null) { if (d.moved) { const m = x.marcas[d.pin]; m.x = Math.round(d.px * 10) / 10; m.y = Math.round(d.py * 10) / 10; touch(); refreshMiss(); } else focusMark(d.pin); return; }
          const px = Math.round((e.clientX - d.r.left) / d.r.width * 1000) / 10, py = Math.round((e.clientY - d.r.top) / d.r.height * 1000) / 10; if (px < 0 || px > 100 || py < 0 || py > 100) return;
          let i = x.marcas.findIndex(m => m.x == null); const last = x.marcas[x.marcas.length - 1];
          if (i < 0) { x.marcas.push({ x: px, y: py, col: last ? last.col || 0 : 0, c: { t: "" } }); i = x.marcas.length - 1; } else Object.assign(x.marcas[i], { x: px, y: py });
          const sy = window.scrollY; touch(); renderEd(); window.scrollTo(0, sy); focusMark(i, true); };
      }
      el.querySelectorAll("[data-mcol]").forEach(b => b.onclick = () => { const m = x.marcas[+b.dataset.mcol]; m.col = ((m.col || 0) + 1) % 4; touch(); renderEd(); });
      el.querySelectorAll("[data-mdel]").forEach(b => b.onclick = async () => { const i = +b.dataset.mdel; if (await borra(x.marcas[i].c)) { x.marcas.splice(i, 1); touch(); renderEd(); } });
      const am = $("clAddM"); if (am) am.onclick = () => { const last = x.marcas[x.marcas.length - 1]; x.marcas.push({ x: null, y: null, col: last ? last.col || 0 : 0, c: { t: "" } }); touch(); renderEd(); };
      return;
    }
    /* 🖼 Puzle de preguntas */
    const rj = $("clRej"); if (rj) rj.onchange = () => { const [f, c] = rj.value.split("x").map(Number); x.rej = f && c ? { f, c } : null; touch(); renderEd(); };
    const ga = $("clGuessA"); if (ga) ga.oninput = () => { x.adivina = ga.value; touch(); };
    const Q = i => x.preguntas[i], upd = () => { touch(); refreshMiss(); };
    el.querySelectorAll("[data-qt]").forEach(s => s.onchange = () => { const i = +s.dataset.qt, q = Q(i); x.preguntas[i] = window.QM ? QM.cambiarTipo(QM.normalizar(q), s.value) : Object.assign({}, q, { tipo: s.value }); touch(); renderEd(); });
    el.querySelectorAll("[data-qf]").forEach(inp => { const row = inp.closest("[data-q]"), i = +row.dataset.q, k = inp.dataset.qf;
      const h = () => { const q = Q(i), v = inp.value;
        if (k === "texto") q.texto = v;
        else if (k === "ok") q.correcta = v.trim() ? [v.trim()] : [];
        else if (k === "val") q.correcta = lista(v);
        else if (k === "bad") { const L = lista(v); if (L.length) { q.incorrectas = L; delete q.auto_incorrectas; } else { delete q.incorrectas; q.auto_incorrectas = true; } }
        else if (k === "vf") q.vf = v === "1";
        upd(); };
      inp.oninput = h; inp.onchange = h; });
    el.querySelectorAll("[data-qimg]").forEach(b => b.onclick = () => pickQImg(+b.dataset.qimg));
    el.querySelectorAll("[data-qprev]").forEach(b => b.onclick = () => previewQ(Q(+b.dataset.qprev)));
    const mvq = (i, d) => { const L = x.preguntas, j = i + d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; touch(); renderEd(); };
    el.querySelectorAll("[data-qup]").forEach(b => b.onclick = () => mvq(+b.dataset.qup, -1)); el.querySelectorAll("[data-qdn]").forEach(b => b.onclick = () => mvq(+b.dataset.qdn, 1));
    el.querySelectorAll("[data-qdel]").forEach(b => b.onclick = async () => { const i = +b.dataset.qdel; if (await borra(x.preguntas[i])) { x.preguntas.splice(i, 1); touch(); renderEd(); } });
    const aq = $("clAddQ"); if (aq) aq.onclick = () => { const prev = x.preguntas[x.preguntas.length - 1], tp = prev && QT.includes(prev.tipo) ? prev.tipo : "elegir";
      x.preguntas.push(tp === "elegir" ? { tipo: "elegir", correcta: [], auto_incorrectas: true } : tp === "vf" ? { tipo: "vf", vf: true } : { tipo: "escribe" }); touch(); renderEd();
      setTimeout(() => { const r = $("pCl").querySelector(`[data-q="${x.preguntas.length - 1}"] [data-qf="texto"]`); if (r) r.focus(); }, 20); };
  }
  /* resalta la fila de la marca; al ponerla en la imagen (quieto = true) la página no se mueve: se pueden poner varias seguidas */
  const focusMark = (i, quieto) => setTimeout(() => { const r = $("pCl").querySelector(`[data-mrow="${i}"]`); if (!r) return; r.classList.add("hl"); setTimeout(() => r.classList.remove("hl"), 1200);
    const f = r.querySelector("[data-castx], .clmed"); if (f) try { f.focus({ preventScroll: true }); } catch (e) {} if (!quieto) r.scrollIntoView({ block: "nearest" }); }, 30);
  /* imagen de fondo: 📁 subir (sin recortar, hasta 1600 px) o 🖼 de la biblioteca */
  async function pickFondo() {
    const E = ST.ed; if (!E) return; const x = E.x;
    const r = await openModal(`<h2>🖼 ${esc(t("clFondo"))}</h2><p class="muted" style="margin-top:0">${esc(t("clFondoH"))}</p>
      <div class="row c" style="gap:10px;flex-wrap:wrap"><label class="btn acc">📁 ${esc(t("clFondoUp"))}<input type="file" accept="image/*" id="clFU" hidden></label><button class="btn" id="clFL">🖼 ${esc(t("clFondoLib"))}</button></div>
      <p class="msg" id="clFM"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#clFL").onclick = () => done({ lib: true });
        m.querySelector("#clFU").onchange = async ev => { const f = ev.target.files[0]; if (!f) return; m.querySelector("#clFM").textContent = "⏳ " + t("imgReading"); const id = await V.uploadFondo(f, (E.head.titulo || "") + " fondo"); done(id ? { id } : null); }; } });
    if (!r || !ST.ed) return; let id = r.id;
    if (r.lib) { const act = await V.pickImg({ label: t("clFondo"), cand: [], img: x.fondo || "", imgM: !!x.fondo, auto: false, cur: x.fondo || "" }); if (!act) return;
      if (act.upload) { const f = act.upload[0] || act.upload; id = f ? await V.uploadFondo(f, (E.head.titulo || "") + " fondo") : ""; } else id = act.img; }
    if (!id || !ST.ed) return; ST.ed.x.fondo = id; touch(); renderEd();
  }
  async function pickQImg(i) {
    const E = ST.ed, q = E.x.preguntas[i]; if (!q) return; const cur = (q.media && q.media.img) || "", key = (q.correcta || [])[0] || "";
    const act = await V.pickImg({ words: key ? [{ l: q.idioma || "", w: key }] : [], label: key || t("clImg"), cand: key ? V.imgsByKey(key) : [], img: cur, imgM: !!cur, auto: false, cur });
    if (!act || !ST.ed) return; let img = act.img;
    if (act.upload) { const ids = await V.uploadFlow(act.upload, { forName: key || t("clImg"), words: act.words }); if (!ids || !ids.length) return; img = ids[0]; }
    if (act.del) { await V.deleteImgs([cur]); img = ""; }
    if (img === undefined) return; q.media = Object.assign({}, q.media || {}); if (img) { q.media.img = img; q.media.imgM = true; } else { delete q.media.img; delete q.media.imgM; }
    touch(); renderEd();
  }
  /* 👁 la pregunta tal como sale en la pizarra (pieza común js/vq.js) */
  function previewQ(q) {
    if (!window.VQ || !window.QM || !q) return; const I = VQ.preparar(QM.normalizar(q), { pool: poolDe(ST.ed.x.preguntas), seed: "prev" + Date.now() });
    openModal(`<h2>👁 ${esc(t("clPreview"))}</h2><div class="vqprev" id="clQP"></div><p class="msg" id="clQPr"></p><div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { wide: true, onOpen: m => { const box = m.querySelector("#clQP"), st = {}; VQ.render(box, I, st, { interactive: true, onAnswer: v => { const r = VQ.corregir(I, v); m.querySelector("#clQPr").className = "msg " + (r.ok ? "ok" : "bad"); m.querySelector("#clQPr").textContent = (r.ok ? "✔" : "✘ " + (VQ.solucion(I) || "")); } }); } });
  }
  /* respuestas del Puzle para las incorrectas automáticas (como el motor común) */
  function poolDe(P) { const out = []; (P || []).forEach(q => { (q.correcta || []).slice(0, 1).forEach(a => out.push(a)); if (q.texto && ["letras", "anagrama", "ahorcado", "dictado", "voz", "clasifica"].includes(q.tipo)) out.push(q.texto); }); return [...new Set(out.filter(Boolean))]; }
  /* 📍 Importar de 📍 Diagrama: la imagen y sus chinchetas (mismas posiciones en %) */
  async function importarDiagrama() {
    const E = ST.ed; if (!E) return; const L = Object.entries(SETS()).filter(([, h]) => h && h.motor === "ex" && h.creacion === "diagrama").map(([id, h]) => ({ id, name: titleOf(h) })).sort((a, b) => ORD.cmp(a.name, b.name));
    if (!L.length) return toast(t("clNoDiag"), true);
    const id = await pickFrom(L, "📍 " + t("clDiag")); if (!id || !ST.ed) return; let ex = null; try { ex = await B.get(P("setx/" + id)); } catch (e) { console.error(e); }
    const d = ex && ex.diag; if (!d || !d.img) return toast(t("clNoDiag"), true);
    const x = ST.ed.x; x.fondo = d.img; x.marcas = x.marcas.filter(m => m.x != null || m.c.t || m.c.img).concat(vals(d.pins).map(p => ({ x: Math.round(+p.x * 10) / 10, y: Math.round(+p.y * 10) / 10, col: 0, c: { m: "t", t: String(p.t || "") } })));
    if (!ST.ed.head.titulo && SETS()[id]) ST.ed.head.titulo = titleOf(SETS()[id]); touch(); renderEd(); toast(t("clImported", { n: vals(d.pins).length }));
  }
  const focusLast = sel => setTimeout(() => { const L = $("pCl").querySelectorAll(sel), r = L[L.length - 1], i = r && r.querySelector("[data-castx]"); if (i) i.focus(); }, 20);
  function addRow(fromPath) {
    const E = ST.ed, x = E.x;
    if (E.tipo === "marcas") { const i = fromPath ? +fromPath.split(".")[1] + 1 : x.marcas.length, prev = x.marcas[i - 1]; x.marcas.splice(i, 0, { x: null, y: null, col: prev ? prev.col || 0 : 0, c: prev && prev.c && prev.c.m ? { m: prev.c.m, t: "" } : { t: "" } }); touch(); renderEd(); return focusMark(i); }
    if (E.tipo === "puzle") return;
    if (E.tipo === "clasifica") { const gi = fromPath ? +fromPath.split(".")[1] : x.grupos.length - 1; if (gi < 0) return; x.grupos[gi].items.push({ t: "" }); touch(); renderEd(); return focusLast(`[data-grow^="${gi}."]`); }
    if (E.tipo === "ordena") { const i = fromPath ? +fromPath.split(".")[1] + 1 : x.items.length; x.items.splice(i, 0, { t: "" }); touch(); renderEd(); return setTimeout(() => { const r = $("pCl").querySelector(`[data-row="${i}"] [data-castx]`); if (r) r.focus(); }, 20); }
    const i = fromPath && /^pares/.test(fromPath) ? +fromPath.split(".")[1] + 1 : x.pares.length, prev = x.pares[i - 1] || {}, like = c => c && c.m ? { m: c.m, t: "" } : { t: "" };      // la fila nueva sigue el tipo de tarjeta de la de arriba
    x.pares.splice(i, 0, { a: like(prev.a), b: like(prev.b) }); touch(); renderEd();
    setTimeout(() => { const r = $("pCl").querySelector(`[data-row="${i}"] [data-castx]`); if (r) r.focus(); }, 20);
  }
  /* pegar varias líneas en una casilla (las tarjetas sin tipo pasan a texto) = una fila por línea (como en Flashcards); «palabra ; pareja» o tabulador de Excel llenan los dos lados */
  function pegarFilas(path, txt) {
    const E = ST.ed, x = E.x, lines = txt.replace(/\r/g, "").split("\n").map(s => s.trim()).filter(Boolean), sp = s => s.split(/\t|\s;\s|;|\s=\s/).map(v => v.trim());
    const ks = path.split(".");
    if (E.tipo === "marcas") { let i = +ks[1]; lines.forEach(l => { if (!x.marcas[i]) x.marcas[i] = { x: null, y: null, col: 0, c: { t: "" } }; Object.assign(x.marcas[i].c, { t: l, m: x.marcas[i].c.m && x.marcas[i].c.m !== "img" ? x.marcas[i].c.m : "t" }); i++; }); touch(); renderEd(); return toast(t("clPasted", { n: lines.length })); }
    if (E.tipo === "relaciona" || E.tipo === "memory") { if (ks[0] !== "pares") return; let i = +ks[1]; const side = ks[2];
      const T = (c, v) => { c.t = v; delete c.ia; if (!c.m || c.m === "img" && !c.img) c.m = "t"; };
      lines.forEach(l => { const [a, b] = sp(l); if (!x.pares[i]) x.pares[i] = { a: { t: "" }, b: { t: "" } }; if (side === "a") { T(x.pares[i].a, a); if (b != null) T(x.pares[i].b, b); } else T(x.pares[i].b, a); i++; }); }
    else if (E.tipo === "clasifica") { const gi = +ks[1]; let i = ks[2] === "items" ? +ks[3] : x.grupos[gi].items.length; lines.forEach(l => { if (!x.grupos[gi].items[i]) x.grupos[gi].items[i] = { t: "" }; Object.assign(x.grupos[gi].items[i], { t: l, m: x.grupos[gi].items[i].m || "t" }); i++; }); }
    else { let i = +ks[1]; lines.forEach(l => { if (!x.items[i]) x.items[i] = { t: "" }; Object.assign(x.items[i], { t: l, m: x.items[i].m || "t" }); i++; }); }
    touch(); renderEd(); toast(t("clPasted", { n: lines.length }));
  }
  /* 15D/15D2 · las dos tarjetas de una pareja con su idioma: para el menú de traducciones y para proponer imágenes */
  const otherPath = path => /^pares\.\d+\.[ab]$/.test(path) ? path.slice(0, -1) + (path.endsWith("a") ? "b" : "a") : "";
  function cardWords(path) { const E = ST.ed, o = otherPath(path); return [path, o].filter(Boolean).map(p => ({ l: LANGS.includes(langOfPath(p)) ? langOfPath(p) : "", w: String((getAt(E.x, p) || {}).t || "").trim() })).filter(x => x.w); }
  if (window.VDTr) VDTr.add("#pCl [data-castx]", inp => {
    const b = inp.closest("[data-cas]"); if (!ST.ed || !b || !ST.ed.x.lados) return null; const path = b.dataset.cas, o = otherPath(path), lang = langOfPath(path), src = o ? langOfPath(o) : "";
    return { lang, word: o && src !== lang ? String((getAt(ST.ed.x, o) || {}).t || "").trim() : "", src, srcEl: o ? $("pCl").querySelector(`[data-cas="${o}"] [data-castx]`) : null, box: b };
  });
  async function pickImg(path, first) {
    const E = ST.ed, c = getAt(E.x, path) || {}, key = c.t || "";
    const act = await V.pickImg({ words: cardWords(path), label: key || t("clImg"), cand: key ? V.imgsByKey(key) : [], img: c.img || "", imgM: !!c.img, auto: false, cur: c.img || "" });
    if ((!act || (act.img === undefined && !act.upload && !act.frame && !act.del)) && first && !c.img) { delete c.m; setAt(E.x, path, c); return renderEd(); }
    if (!act || !ST.ed) return; let img = act.img;
    if (act.frame) { await V.reframeImg(c.img); return renderEd(); }
    if (act.del) { await V.deleteImgs([c.img]); delete c.img; setAt(E.x, path, c); touch(); return renderEd(); }
    if (act.upload) { const ids = await V.uploadFlow(act.upload, { forName: key || t("clImg"), words: act.words }); if (!ids || !ids.length) return; img = ids[0]; }
    if (img === undefined) return; if (img) { c.img = img; c.m = "img"; if (!c.t) { const im = V.imgs()[img]; if (im && (im.key || im.name)) c.t = im.key || im.name; } } else delete c.img; setAt(E.x, path, c); touch(); renderEd();
  }
  /* 📁 subir un audio (≤ 15 s, como los grabados) */
  async function subirAudio(f) {
    if (f.size > 900 * 1024) { toast(t("clAudBig"), true); return null; }
    const data = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(f); }); if (!data) return null;
    const dur = await new Promise(res => { const a = new Audio(); a.preload = "metadata"; a.onloadedmetadata = () => res(a.duration || 0); a.onerror = () => res(0); a.src = data; setTimeout(() => res(0), 4000); });
    if (dur > 15.5) { toast(t("clAudLong"), true); return null; }
    try { return await V.saveAud({ data, dur: Math.round(dur * 10) / 10, mime: f.type || "audio/mpeg", size: f.size }); } catch (e) { console.error(e); toast(t("saveError"), true); return null; }
  }
  /* 🎬 vídeo como en LearningApps: «Elegir vídeo» (URL de YouTube, Vimeo o .mp4 y los usados hace poco) y «Tiempo» (corte: desde – hasta) */
  const RECV = "vdmClVids", recientes = () => { try { return JSON.parse(localStorage.getItem(RECV) || "[]"); } catch (e) { return []; } };
  const addReciente = u => { try { localStorage.setItem(RECV, JSON.stringify([u].concat(recientes().filter(x => x !== u)).slice(0, 12))); } catch (e) {} };
  async function pickVid(path, first) {
    const E = ST.ed, c = getAt(E.x, path) || {}, R = recientes();
    const u = await openModal(`<h2>🎬 ${esc(t("clVidPick"))}</h2><input class="field w" id="clVU" placeholder="URL" value="${esc((c.vid && c.vid.u) || "")}"><p class="muted" style="font-size:var(--t14);margin:4px 0">${esc(t("clVidUrlH"))}</p><p class="msg bad" id="clVE" style="display:none"></p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="clVOk">» ${esc(t("clVidUse"))}</button></div>
      ${R.length ? `<h3 style="margin:12px 0 6px;font-size:var(--tx)">${esc(t("clVidRecent"))}</h3><div class="clvrec">${R.map(r => { const vi = TB().vidInfo(r) || {}; return `<button class="clvr" data-vu="${esc(r)}" title="${esc(r)}">${vi.thumb ? `<img src="${esc(vi.thumb)}" alt="">` : "🎬"}</button>`; }).join("")}</div>` : ""}`,
      { onOpen: (m, done) => { const ok = v => { if (!TB().vidInfo(v)) { const e = m.querySelector("#clVE"); e.textContent = t("clVidBad"); e.style.display = ""; return; } done(v.trim()); };
        m.querySelector("#clVOk").onclick = () => ok(m.querySelector("#clVU").value); m.querySelector("#clVU").onkeydown = e => { if (e.key === "Enter") ok(e.target.value); };
        m.querySelectorAll("[data-vu]").forEach(b => b.onclick = () => ok(b.dataset.vu)); setTimeout(() => m.querySelector("#clVU").focus(), 30); } });
    if (!ST.ed) return; if (!u) { if (first && !(c.vid && c.vid.u)) { delete c.m; setAt(E.x, path, c); renderEd(); } return; }
    addReciente(u); c.m = "vid"; c.vid = { u }; setAt(E.x, path, c); touch(); renderEd(); corteVid(path);
  }
  /* reproductor de una tarjeta de vídeo (editor y pizarra): YouTube y Vimeo con el reproductor de 🎬 Vídeos; .mp4 con <video> → {player, stop} */
  async function vidPlayer(box, v, o) {
    o = o || {}; const vi = TB().vidInfo(v.u); if (!vi) return null;
    if (vi.type === "mp4") { box.innerHTML = `<video controls playsinline preload="auto" src="${esc(vi.url)}"></video>`; const el = box.querySelector("video");
      await new Promise(r => { if (el.readyState >= 1) r(); else { el.onloadedmetadata = r; el.onerror = r; setTimeout(r, 6000); } });
      return { play: () => el.play().catch(() => {}), pause: () => el.pause(), seek: x => { el.currentTime = x; }, time: () => el.currentTime || 0, dur: () => el.duration || 0, destroy: () => { try { el.pause(); } catch (e) {} } }; }
    if (!window.VID || !VID._ || !VID._.makePlayer) return null;
    return VID._.makePlayer(box, { src: { type: vi.type, id: vi.id } }, { controls: true, cc: "" });
  }
  function tramo(pl, v) {             // reproduce el extracto (desde – hasta) y se para al final
    if (!pl) return () => {}; let alive = true; pl.seek(v.ini || 0); pl.play();
    const tk = setInterval(() => { if (!alive) return; if (v.fin && pl.time() >= v.fin) { pl.pause(); clearInterval(tk); } }, 200);
    return () => { alive = false; clearInterval(tk); try { pl.destroy(); } catch (e) {} };
  }
  async function corteVid(path) {
    const E = ST.ed, c = getAt(E.x, path) || {}, v = Object.assign({}, c.vid || {}); if (!v.u) return;
    let pl = null, stop = null;
    const r = await openModal(`<h2>✂ ${esc(t("clVidCut"))}</h2><div class="clvbox" id="clVB"></div>
      <div class="row clvcut"><label>${esc(t("clVidFrom"))} <input class="field" id="clVI" value="${fmtT(v.ini)}" size="6"></label><button class="btn small" id="clVIn">${esc(t("clVidFromNow"))}</button>
        <label>${esc(t("clVidTo"))} <input class="field" id="clVF" value="${v.fin ? fmtT(v.fin) : ""}" placeholder="∞" size="6"></label><button class="btn small" id="clVFn">${esc(t("clVidToNow"))}</button><button class="btn small" id="clVTry">▶ ${esc(t("clVidTry"))}</button></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="clVCOk">${esc(t("clVidUseCut"))}</button></div>`,
      { wide: true, onOpen: async (m, done) => {
        const sec = s => { s = String(s || "").trim(); if (!s) return 0; const p = s.split(":").map(Number); return p.some(isNaN) ? 0 : p.reduce((a, b) => a * 60 + b, 0); };
        m.querySelector("#clVIn").onclick = () => { if (pl) m.querySelector("#clVI").value = fmtT(pl.time()); };
        m.querySelector("#clVFn").onclick = () => { if (pl) m.querySelector("#clVF").value = fmtT(pl.time()); };
        m.querySelector("#clVTry").onclick = () => { if (!pl) return; const a = sec(m.querySelector("#clVI").value), b = sec(m.querySelector("#clVF").value); pl.seek(a); pl.play(); clearInterval(m._tk); m._tk = setInterval(() => { if (b && pl.time() >= b) { pl.pause(); clearInterval(m._tk); } }, 200); };
        m.querySelector("#clVCOk").onclick = () => done({ ini: sec(m.querySelector("#clVI").value), fin: sec(m.querySelector("#clVF").value) });
        try { pl = await vidPlayer(m.querySelector("#clVB"), v); } catch (e) { console.error(e); } } });
    if (pl) try { clearInterval(pl._tk); pl.destroy(); } catch (e) {}
    if (!r || !ST.ed) return; const nv = TB().vidOf({ u: v.u, ini: r.ini, fin: r.fin }); const cc = getAt(ST.ed.x, path) || {}; cc.vid = nv; setAt(ST.ed.x, path, cc); touch(); renderEd();
  }
  const langOfPath = path => { const x = ST.ed.x; return /\.b$/.test(path) ? x.lados[1] : x.lados[0]; };
  async function oir(c, lang) { if (c.m === "aud" && c.aud) { const d = await V.getAud(c.aud); if (d) try { new Audio(d).play(); } catch (e) {} return; } if (c.t) V.sayQ(c.t, false, lang); }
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
      if (E.tipo === "tabla") { const r = await TABLA.elige({ t, openModal, rows }); if (!r || ST.ed !== E || !window.PLTS) return; S = await PLTS.srcOfFlash(r.ids); if (r.verbos) return ponTabla(LS().aActividad(S.src, "tabla", { pal: "es", idioma: S.idioma }), S.titulo); } else {
      const id = await pickFrom(rows.map(r => ({ id: r.id, name: (r.path ? r.path + " › " : "") + r.name + " (" + r.n + ")" })), "🃏 Flashcards"); if (!id) return; S = window.PLTS ? await PLTS.srcOfFlash(id) : null; } }
    else { const L = Object.entries(SETS()).filter(([, h]) => h && h.motor === "q").map(([id, h]) => ({ id, name: titleOf(h) })).sort((a, b) => ORD.cmp(a.name, b.name)); if (!L.length) return toast(t("clNoSets"), true);
      const id = await pickFrom(L, "🎮 " + t("clASet")); if (!id) return; S = window.PLTS ? await PLTS.srcOfSets(id) : null; }
    if (!S) return; const lg = await langPick(S); if (!lg || !ST.ed) return;
    const r = LS().aActividad(S.src, E.tipo, Object.assign({ imgOf: V.autoImg, hasImg: V.hasImg, idioma: S.idioma, crear: true }, lg));
    if (E.tipo === "tabla") return ponTabla(r, S.titulo);
    if (!r.x) return toast(t("clFalta_" + r.falta), true);
    const x = E.x, N = TB().norm(E.tipo, r.x);
    if (E.tipo === "relaciona" || E.tipo === "memory") { const have = new Set(x.pares.map(p => TB().sig(p.a) + "§" + TB().sig(p.b))); x.pares = x.pares.filter(p => !(TB().carta(p.a).t === "" && !p.a.img && !p.b.t && !p.b.img)); N.pares.forEach(p => { if (!have.has(TB().sig(p.a) + "§" + TB().sig(p.b))) x.pares.push(p); }); }
    else if (E.tipo === "clasifica") { x.grupos = x.grupos.filter(g => g.items.some(c => c.t || c.img) || g.fondo.t || g.fondo.img); N.grupos.forEach(g => { const h = x.grupos.find(q => norm(q.fondo.t) === norm(g.fondo.t)); if (h) h.items = h.items.filter(c => c.t || c.img).concat(g.items); else x.grupos.push(g); }); }
    else if (E.tipo === "marcas") { const have = new Set(x.marcas.map(m => TB().sig(m.c))); x.marcas = x.marcas.filter(m => m.x != null || m.c.t || m.c.img || m.c.aud); r.x.marcas.forEach(m => { if (!have.has(TB().sig(m.c))) x.marcas.push(m); }); }
    else if (E.tipo === "puzle") { x.preguntas = x.preguntas.concat(r.x.preguntas); }
    else { x.items = x.items.filter(c => c.t || c.img).concat(N.items); }
    x.lados = N.lados; if (!E.head.titulo && S.titulo) E.head.titulo = S.titulo;
    touch(); renderEd(); toast(t("clImported", { n: TB().cuenta(E.tipo, N) }));
  }
  /* 📋 lo importado se añade a la tabla: mismas filas, columnas nuevas */
  function ponTabla(r, titulo) {
    const E = ST.ed; if (!E) return; if (!r.x) return toast(t("clFalta_" + r.falta), true); TABLA.junta(E.x, r.x); if (!E.head.titulo && titulo) E.head.titulo = titulo; touch(); renderEd(); toast(t("clImported", { n: r.n }));
  }
  function pegarLista(txt) {
    const E = ST.ed, x = E.x, L = txt.replace(/\r/g, "").split("\n").map(s => s.trim()), sp = s => s.split(/\t|\s;\s|;|\s=\s/).map(v => v.trim());
    let n = 0;
    if (E.tipo === "tabla") { const y = { cols: [], filas: [] }; TABLA.pega(y, txt, -1, -1); n = cuenta("tabla", y); TABLA.junta(x, { esq: y.esq, cols: y.cols, filas: y.filas }); }      // la primera línea, los encabezados
    else if (E.tipo === "relaciona" || E.tipo === "memory") { x.pares = x.pares.filter(p => p.a.t || p.a.img || p.b.t || p.b.img); L.filter(Boolean).forEach(l => { const [a, b] = sp(l); x.pares.push({ a: { t: a || "" }, b: { t: b || "" } }); n++; }); }
    else if (E.tipo === "clasifica") {           // «GRUPO: a, b, c» · «elemento ; grupo» · bloques «GRUPO:» + líneas
      x.grupos = x.grupos.filter(g => g.items.some(c => c.t || c.img) || g.fondo.t);
      const G = name => { let g = x.grupos.find(q => norm(q.fondo.t) === norm(name)); if (!g) { g = { fondo: { t: name }, items: [] }; x.grupos.push(g); } return g; };
      let cur = null; L.forEach(l => { if (!l) { cur = null; return; } const m = l.match(/^([^:;]+):\s*(.*)$/);
        if (m) { cur = G(m[1].trim()); m[2].split(",").map(s => s.trim()).filter(Boolean).forEach(it => { cur.items.push({ t: it }); n++; }); return; }
        const [a, g] = sp(l); if (g) { G(g).items.push({ t: a }); n++; } else if (cur) { cur.items.push({ t: a }); n++; } });
    } else if (E.tipo === "marcas") { L.filter(Boolean).forEach(l => { x.marcas.push({ x: null, y: null, col: 0, c: { m: "t", t: l } }); n++; }); }
    else if (E.tipo === "puzle") {          // «pregunta ; correcta ; incorrecta ; incorrecta» (sin incorrectas = automáticas) · «V:»/«F:» delante = verdadero o falso
      L.filter(Boolean).forEach(l => { const [q, a, ...w] = sp(l); const vf = /^(v|f)\s*:\s*/i.exec(q || "");
        if (vf) { x.preguntas.push({ tipo: "vf", texto: q.slice(vf[0].length), vf: vf[1].toLowerCase() === "v" }); n++; return; }
        if (!q || !a) return; const o = { tipo: "elegir", texto: q, correcta: [a] }; const W = w.filter(Boolean); if (W.length) o.incorrectas = W; else o.auto_incorrectas = true; x.preguntas.push(o); n++; }); }
    else { x.items = x.items.filter(c => c.t || c.img); L.filter(Boolean).forEach(l => { x.items.push({ t: l }); n++; }); }
    touch(); renderEd(); toast(t("clImported", { n }));
  }
  async function pickFrom(L, title) {
    return openModal(`<h2>${esc(title)}</h2><input class="field w" id="clPkQ" type="search" placeholder="${esc(t("searchPh"))}" style="margin-bottom:6px"><select class="field w" id="clPkS" size="9" style="font-size:var(--tx)">${L.map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join("")}</select>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="clPkOk">${esc(t("ok"))}</button></div>`,
      { onOpen: (m, done) => { const s = m.querySelector("#clPkS"); s.selectedIndex = 0; m.querySelector("#clPkQ").oninput = e => { const v = norm(e.target.value); [...s.options].forEach(o => o.hidden = !!v && !norm(o.textContent).includes(v)); };
        m.querySelector("#clPkOk").onclick = () => s.value && done([s.value]); s.ondblclick = () => s.value && done([s.value]); } });
  }
  /* §2.45: «Palabra en» español por defecto (o estonio…) y «Pareja en» la imagen si la fuente tiene (si no, la otra lengua) */
  function clLang(S, st) {
    if (!window.PLTS) return { show: false }; const L = PLTS.langState(S.src, st, S.idioma);
    if (!st._ok) { st._ok = true; if (L.codes.includes("es")) st.pal = "es"; const pars = [...L.codes.filter(c => c !== st.pal), ...(L.pars.includes("img") ? ["img"] : [])]; st.par = pars.includes("img") ? "img" : (pars[0] || ""); L.pars = pars; }
    else L.pars = [...L.codes.filter(c => c !== st.pal), ...(L.pars.includes("img") ? ["img"] : [])];
    return L;
  }
  /* «Palabra en / Pareja en» (los idiomas que tiene la fuente y 🖼 si hay imágenes) */
  async function langPick(S) {
    const st = { pal: "", par: null }, L = clLang(S, st);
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
    const miss = TB().valida(A.tipo, A.x); if (miss.length) return toast("⚠ " + missTxt(A.tipo, miss), true); if (!await conTabla(A.tipo)) return;
    abrirPantalla(A, Object.assign({ img: imgSrc, aud: id => V.getAud(id), clase: !o.vista && !o.individual }, o));
  }
  function abrirPantalla(A, o) {
    cerrar(); const X = TB().norm(A.tipo, A.x), pl = { A, X, o, tam: X.tam, sonido: X.sonido, corr: X.corr, ocultarOk: X.ocultarOk, turn: null, eq: null, names: [], penal: false, res: null };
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
      say: (txt, lang) => V.sayQ(txt, false, lang), ocultarOk: pl.ocultarOk,
      video: async (box, v) => tramo(await vidPlayer(box, v), v),
      onCambio: r => { pl.res = r; const c = $("clpCnt"); if (c) c.textContent = r.aciertos + "/" + r.total + (r.fallos ? " · ✘ " + r.fallos : ""); },
      onJugada: j => turnoJugada(j.ok, j.pts),
      onFin: r => final(r),
      tx: (k, p) => t(k, p), preguntar: (q, done, info) => preguntar(q, done, info), adivinar: done => adivinar(done), destapadas: pl.o.destapadas });
    const chk = $("clpCheck"); if (chk) chk.hidden = pl.api.momento() || pl.A.tipo === "memory";
    $("clpMix").hidden = pl.A.tipo === "memory" || IMG(pl.A.tipo) || (pl.A.tipo === "tabla" && pl.X.modo === "escribe") || (pl.A.tipo === "ordena" && pl.X.modo !== "libre");
    pintarTurno(); if (pl.turn) quienSale();
  }
  function reiniciar() { const pl = ST.pl; if (!pl) return; pl.done = false; if (pl.eq) pl.eq = TB().equipos(pl.eq.E.map(e => e.n), pl.penal); if (pl.names.length) pl.turn = TB().turnos(pl.names, Date.now() % 9999); $("clpOver").hidden = true; montarTablero(); }
  function cerrar() {
    cerrarPregunta(); const pl = ST.pl; if (pl && pl.api) pl.api.destruir(); ST.pl = null; document.removeEventListener("keydown", keyEsc);
    const d = $("clPlayBox"); if (d) d.remove(); document.body.classList.remove("clopen"); if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    try { speechSynthesis.cancel(); } catch (e) {}
  }
  function tarea(manual) {
    const pl = ST.pl, X = pl.X, ov = $("clpOver"); if (!X.tarea && !manual) return;
    ov.innerHTML = `<div class="clcard"><h2>📝 ${esc(t("clTask"))}</h2><p class="cltask1">${esc(X.tarea)}</p>${X.tarea_et ? `<p class="cltask2">${esc(X.tarea_et)}</p>` : ""}<button class="btn acc big" id="clpTaOk">${esc(t("ok"))}</button></div>`;
    ov.hidden = false; $("clpTaOk").onclick = () => { ov.hidden = true; if (pl.turn) quienSale(); }; setTimeout(() => { const b = $("clpTaOk"); if (b) b.focus(); }, 30);
  }

  /* ======================= 14F-2 · 🖼 Puzle de preguntas: la pregunta de la casilla y «¿Qué es?» =======================
     La pregunta sale en grande con la pieza común (js/vq.js). En la pizarra, las de escribir y hablar las marca el profesor (✔ / ✘, como en 🖥 Pizarra);
     en 👤 Individual (móvil) se contestan. ✕ = sin contestar (no cuenta). */
  function vqEnv(pl) {
    if (!window.VQ) return; ST.vqPrev = ST.vqPrev || { hydrate: VQ.ENV.hydrate, audio: VQ.ENV.audio };
    VQ.setEnv({ hydrate: el => el.querySelectorAll("img[data-img]").forEach(async im => { const id = im.dataset.img; if (!id || im.dataset.done === id) return; const d = pl.o.img ? await pl.o.img(id) : null; if (d && im.dataset.img === id) { im.src = d; im.dataset.done = id; } }),
      audio: id => pl.o.aud ? pl.o.aud(id) : null });
  }
  function cerrarPregunta() {
    if (ST.q) { try { ST.q.box.remove(); } catch (e) {} ST.q = null; }
    if (window.VQ && ST.vqPrev) { VQ.setEnv(ST.vqPrev); ST.vqPrev = null; }
    try { speechSynthesis.cancel(); } catch (e) {}
  }
  function preguntar(q, done, info) {
    const pl = ST.pl; if (!pl || !window.VQ || !window.QM) return done(null); cerrarPregunta(); vqEnv(pl);
    const I = VQ.preparar(QM.normalizar(q), { pool: poolDe(pl.X.preguntas), seed: "pz" + Date.now(), imgOf: pl.o.individual ? null : V.autoImg, idioma: pl.X.lados[0] !== "es" ? pl.X.lados[0] : undefined });
    const ind = !!pl.o.individual, manual = !ind && (VQ.ESCRIBE(I) || VQ.ORAL(I)), st = {};
    const box = document.createElement("div"); box.className = "clq"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", t("clQ") + " " + ((info && info.casilla) || ""));
    box.innerHTML = `<div class="clqcard"><div class="clqh"><b>❓ ${esc(t("clQ"))} ${esc(String((info && info.casilla) || ""))}</b>${pl.eq ? `<span class="cleq c${pl.eq.cur()} on">${esc(pl.eq.E[pl.eq.cur()].n)}</span>` : ""}${pl.who ? `<span class="clwho">👉 ${esc(pl.who)}</span>` : ""}<span class="sp"></span><button class="clhb" data-qx aria-label="${esc(t("close"))}">✕</button></div>
      <div class="clqbody" id="clqB"></div><div class="clqres" id="clqR" hidden></div><div class="clqbtns" id="clqBt">${manual ? `<button class="btn" data-qsol>👁 ${esc(t("clSol"))}</button><button class="btn ok big" data-qok="1">✔ ${esc(t("clMarkOk"))}</button><button class="btn bad big" data-qok="0">✘ ${esc(t("clMarkBad"))}</button>` : ""}</div></div>`;
    $("clPlayBox").append(box); ST.q = { box, sent: false };
    const fin = ok => { const Q = ST.q; if (!Q || Q.sent) return; Q.sent = true; const r = box.querySelector("#clqR"), sol = VQ.solucion(I) || "";
      r.hidden = false; r.className = "clqres " + (ok ? "ok" : "bad"); r.innerHTML = ok ? "✔" : `✘ <span>${esc(sol)}</span>`; box.querySelectorAll("#clqBt button").forEach(b => b.disabled = true);
      setTimeout(() => { if (ST.q === Q) cerrarPregunta(); done(ok); }, ok ? 900 : 2200); };
    VQ.render(box.querySelector("#clqB"), I, st, { interactive: !manual, board: !ind, manual, self: ind, focus: ind, autoplay: true, onAnswer: v => fin(manual ? !!(v && v.ok) : VQ.corregir(I, v).ok) });
    box.querySelector("[data-qx]").onclick = () => { if (ST.q && !ST.q.sent) { cerrarPregunta(); done(null); } };
    const sb = box.querySelector("[data-qsol]"); if (sb) sb.onclick = () => { const r = box.querySelector("#clqR"); r.hidden = false; r.className = "clqres"; r.textContent = VQ.solucion(I) || "—"; };
    box.querySelectorAll("[data-qok]").forEach(b => b.onclick = () => fin(b.dataset.qok === "1"));
  }
  function adivinar(done) {
    const pl = ST.pl; if (!pl) return done(null); cerrarPregunta();
    const box = document.createElement("div"); box.className = "clq"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", t("clGuess"));
    const alt0 = String(pl.X.adivina || "").split("|")[0].trim();
    box.innerHTML = `<div class="clqcard sm"><div class="clqh"><b>💡 ${esc(t("clGuessAsk"))}</b><span class="sp"></span><button class="clhb" data-qx aria-label="${esc(t("close"))}">✕</button></div>
      <div class="row c clguess"><input class="field" id="clgI" maxlength="80" autocomplete="off" spellcheck="false"><button class="btn acc big" id="clgOk">✔</button></div>
      ${pl.o.individual ? "" : `<p class="muted c" style="margin:6px 0 0">${esc(t("clGuessSaid"))}</p><div class="row c"><button class="btn ok" id="clgYes">✔ ${esc(t("clGuessYes"))}</button><button class="btn bad" id="clgNo">✘ ${esc(t("clGuessNo"))}</button></div>`}
      <div class="clqres" id="clgR" hidden></div></div>`;
    $("clPlayBox").append(box); ST.q = { box, sent: false };
    const send = v => { const Q = ST.q; if (!Q || Q.sent) return; Q.sent = true; const ok = TB().adivinaOk(v, pl.X.adivina), r = box.querySelector("#clgR"); r.hidden = false; r.className = "clqres " + (ok ? "ok" : "bad");
      r.textContent = ok ? "✔ " + t("clGuessOk") : "✘ " + t("clGuessBad"); setTimeout(() => { if (ST.q === Q) cerrarPregunta(); done(v); }, ok ? 900 : 1400); };
    const inp = box.querySelector("#clgI"); setTimeout(() => inp.focus(), 30);
    box.querySelector("#clgOk").onclick = () => inp.value.trim() && send(inp.value); inp.onkeydown = e => { if (e.key === "Enter" && inp.value.trim()) send(inp.value); };
    const y = box.querySelector("#clgYes"); if (y) y.onclick = () => send(alt0); const n = box.querySelector("#clgNo"); if (n) n.onclick = () => send("✘");
    box.querySelector("[data-qx]").onclick = () => { if (ST.q && !ST.q.sent) { cerrarPregunta(); done(null); } };
  }
  /* turnos «¿quién sale?» y equipos */
  function quienSale() {
    const pl = ST.pl; if (!pl || !pl.turn) return; pl.who = pl.turn.next(); pintarTurno();
    const n = $("clpName"); n.textContent = (pl.eq ? pl.eq.E[pl.eq.cur()].n + " · " : "") + pl.who; n.hidden = false; n.classList.remove("on"); void n.offsetWidth; n.classList.add("on");
    clearTimeout(pl.nameT); pl.nameT = setTimeout(() => { n.hidden = true; }, 2200);
  }
  function turnoJugada(ok, pts) {
    const pl = ST.pl; if (!pl) return;
    if (pl.eq) { pl.eq.jugada(ok, pts); if (!pl.turn) pintarTurno(); }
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
      ${pl.A.tipo !== "memory" && pl.A.tipo !== "puzle" && !(pl.A.tipo === "ordena" && pl.X.modo === "libre") ? `<div class="clcfgr"><b>${esc(t("clO_corr"))}</b>${chip("corr", "momento", pl.eq ? "momento" : pl.corr, t("clCorrNow"))}${pl.eq ? "" : chip("corr", "final", pl.corr, t("clCorrEnd"))}<small class="muted">${esc(t(pl.eq ? "clCorrEq" : "clRestartH"))}</small></div>` : ""}
      ${!["ordena", "puzle", "tabla"].includes(pl.A.tipo) ? `<div class="clcfgr"><b>${esc(t(pl.A.tipo === "clasifica" ? "clHideOkC" : pl.A.tipo === "marcas" ? "clHideOkM" : "clHideOk"))}</b>${chip("hide", "1", pl.ocultarOk ? "1" : "0", t("on"))}${chip("hide", "0", pl.ocultarOk ? "1" : "0", t("off"))}</div>` : ""}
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
      if (k === "hide") { pl.ocultarOk = v === "1"; ajustesRe(true); }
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
    const lab = k => { const mk = /^m(\d+)$/.exec(k); if (mk) { const c = (X.marcas || [])[+mk[1]]; return c ? "📍 " + (+mk[1] + 1) + " · " + (c.c.t || "🖼") : k; }
      const qk = /^q(\d+)$/.exec(k); if (qk) { const q = (X.preguntas || [])[+qk[1]]; return q ? "❓ " + (q.texto || (q.correcta || [])[0] || V.qName(q.tipo)) : k; }
      const tk = /^c(\d+)\.(\d+)$/.exec(k); if (tk) { const f = X.filas[+tk[1]], c = +tk[2]; return [f.t, X.cols[c]].filter(Boolean).join(" · ") + " → " + f.c[c].t.split("|")[0]; }
      if (k === "adivina") return "💡 " + t("clGuess");
      const m = /^p(-?\d+)$/.exec(k); if (m) { const i = +m[1]; if (pl.A.tipo === "ordena") { const c = X.items[i]; return c ? (c.t || "🖼") : k; } const p = X.pares[i]; return p ? (p.a.t || "🖼") + " ↔ " + (p.b.t || "🖼") : k; }
      const g = /^g(\d+):(.*)$/.exec(k); if (g) { const G = X.grupos[+g[1]]; return (g[2] || "🖼") + " → " + (G ? G.fondo.t || "🖼" : ""); } return k; };
    const F = Object.entries(r.porPareja || {}).sort((a, b) => b[1] - a[1]).slice(0, 8), min = Math.floor(r.ms / 60000), sec = Math.round(r.ms / 1000) % 60;
    if (ST.q) cerrarPregunta();
    const pod = pl.eq ? pl.eq.podio() : [];
    ov.innerHTML = `<div class="clcard clfin"><h1>🏁 ${esc(X.feedback || t("clFinDef"))}</h1>
      <p class="clfinn">✔ ${r.aciertos}/${r.total} · ✘ ${r.fallos} · ⏱ ${min}:${String(sec).padStart(2, "0")}${r.adivinada ? " · 💡 " + esc(t("clGuessOk")) : ""}</p>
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
    if (X.fondo) ids.add(X.fondo); (X.marcas || []).forEach(m => scan(m.c));                                                       // 14F-2: la imagen de fondo y las tarjetas de las marcas
    (X.preguntas || []).forEach(q => { const md = q.media || {}; if (md.img) ids.add(md.img); if (md.aud && md.aud !== "tts") aus.add(md.aud);
      [...vals(q.imgc), ...vals(q.imgi), ...vals(q.pares).flatMap(p => [p && p.ia, p && p.ib])].filter(Boolean).forEach(i => ids.add(i)); });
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
            box.innerHTML = `<div style="text-align:center"><div style="width:220px;max-width:70vw;margin:0 auto">${qr(url)}</div><div class="pin" style="font-size:var(--t28);letter-spacing:4px;margin:6px 0" id="clIndCode">${esc(ind.code)}</div>
              <input class="field w" id="clIndUrl" readonly value="${esc(url)}"><p class="muted" style="font-size:var(--t14)">${esc(t("clIndAt", { d: new Date(ind.at || 0).toLocaleString(V.locale()), n: ind.n || 0 }))}</p>${old ? `<p class="msg bad" style="font-size:var(--t14)">⚠ ${esc(t("indOld"))}</p>` : ""}</div>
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
    if (!d || !d.tipo || TB().valida(d.tipo, d.x || {}).length) { $("fcBox").innerHTML = `<div class="card center" style="max-width:520px;margin:40px auto"><h1>😕</h1><p style="font-size:var(--t18)">${esc(t("indClosed"))}</p></div>`; V.volverEn($("fcBox")); return; }
    $("fcBox").innerHTML = `<div class="card center clindst" style="max-width:560px;margin:30px auto"><h1>${ico(d.tipo)} ${esc(d.name || "")}</h1><p style="font-size:var(--t18)">${esc(t("clIndFree"))}</p><p class="muted">${esc(tName(d.tipo))} · ${esc(nLab(d.tipo, d.n || 0))}</p>
      <button class="btn acc big" id="clIndStart">▶ ${esc(t("indStart"))}</button></div>`; V.volverEn($("fcBox"));
    $("clIndStart").onclick = async () => await conTabla(d.tipo) && abrirPantalla({ tipo: d.tipo, x: Object.assign({}, d.x, { corr: "momento" }), titulo: d.name || "" },
      { individual: true, img: async i => (d.imgs || {})[i] || null, aud: async a => (d.auds || {})[a] || null, onExit: home });
  }

  /* ======================= P1 · actividad ↔ set (copias) y fila 🧲 en ▶ Jugar ======================= */
  /* qué actividades se pueden hacer con una fuente: [{k, x, n, ok, why}] */
  /* 14F-2: o.crear = para crear una actividad (el editor pide luego la imagen y el sitio de las marcas) · sin o.crear = para jugar ya (en memoria):
     📍 Marcas nunca (hay que poner las marcas) · 🖼 Puzle solo con la portada del set como imagen (o.fondo) */
  function compatibles(src, o) {
    return TIPOS.map(k => { const r = LS().aActividad(src, k, o); let miss = r.x ? TB().valida(k, r.x) : [];
      if (o && o.crear && IMG(k)) miss = miss.filter(m => m !== "imagen" && m !== "sitio" && !(k === "marcas" && m === "min"));      // el nº mínimo de palabras ya lo pide aActividad
      const why = r.x ? (!o.crear && k === "marcas" ? t("clFalta_imagen") : !o.crear && k === "puzle" && miss.includes("imagen") ? t("clFalta_portada") : missTxt(k, miss)) : t("clFalta_" + r.falta);
      return { k, x: r.x, n: r.x ? TB().cuenta(k, TB().norm(k, r.x)) : 0, ok: !!r.x && !miss.length, why }; });
  }
  const optsFrom = (S, st, crear) => ({ pal: st.pal || S.idioma || "es", par: st.par == null ? "" : st.par, imgOf: V.autoImg, hasImg: V.hasImg, idioma: S.idioma, fondo: S.portada || "", crear: !!crear });
  /* la sección «🧲 Actividades de clase» (Elegir juego y la ventana de Flashcards): se juega en memoria, sin guardar */
  function section(el, get, opts) {
    opts = opts || {}; const st = opts.state || { pal: "", par: null };
    const draw = () => {
      const S = get(); if (!el || !S || !LS() || !TB()) return; const L = clLang(S, st), o = optsFrom(S, st), R = compatibles(S.src, o);
      const nm = l => l === "img" ? "🖼 " + t("seOptImg") : lName(l);
      el.innerHTML = `${opts.head === false ? "" : `<h3 class="gsec">🧲 ${esc(t("nv_cl"))}</h3>`}<p class="muted tplh">${esc(t("clRowH"))}</p>
        ${L.show ? `<div class="row fclangs"><label>🗣 ${esc(t("fcPalEn"))} <select class="field" data-cll="pal">${L.codes.map(l => `<option value="${l}"${l === st.pal ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label>
          <label>↔ ${esc(t("fcParEn"))} <select class="field" data-cll="par"><option value="">—</option>${L.pars.map(l => `<option value="${l}"${l === st.par ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label></div>` : ""}
        <div class="gcards tplcards clrowcards">${R.filter(r => r.ok).map(r => `<button class="gcard tpl" data-clk="${r.k}"><div class="gico">${ico(r.k)}</div><h3>${esc(tName(r.k))}</h3><p>${esc(t("clD_" + r.k))}</p><div class="gtipos">✔ ${esc(nLab(r.k, r.n))}</div></button>`).join("") || `<p class="muted">${esc(t("clRowNone"))}</p>`}</div>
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
        const L = clLang(S, st), o = optsFrom(S, st, true), R = compatibles(S.src, o), nm = l => l === "img" ? "🖼 " + t("seOptImg") : lName(l);
        box.innerHTML = `${L.show ? `<div class="row fclangs"><label>🗣 ${esc(t("fcPalEn"))} <select class="field" data-cll="pal">${L.codes.map(l => `<option value="${l}"${l === st.pal ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label>
          <label>↔ ${esc(t("fcParEn"))} <select class="field" data-cll="par"><option value="">—</option>${L.pars.map(l => `<option value="${l}"${l === st.par ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label></div>` : ""}
          <div class="gcards cltypes">${R.map(q => `<button class="gcard${q.ok ? "" : " off"}" data-clfrom="${q.k}"${q.ok ? "" : " disabled"}><div class="gico">${ico(q.k)}</div><h3>${esc(tName(q.k))}</h3><p>${esc(q.ok ? nLab(q.k, q.n) : q.why)}</p></button>`).join("")}</div>`;
        box.querySelectorAll("[data-cll]").forEach(s => s.onchange = () => { st[s.dataset.cll] = s.value; draw(); });
        box.querySelectorAll("[data-clfrom]").forEach(b => b.onclick = () => { const q = R.find(z => z.k === b.dataset.clfrom); if (q && q.x) done(q); }); };
        draw(); } });
    if (!r) return; create(r.k, { x: r.x, titulo: S.titulo || "", carpeta: carpeta || "" }); toast("🧲 " + t("clFromDone", { n: r.n }));
  }
  async function fromSet(id) { if (!window.PLTS) return; const h = SETS()[id] || {}, S = await PLTS.srcOfSets([id]); S.portada = h.portada || ""; return fromSource(S, h.carpeta || ""); }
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
    const R = compatibles(src, { pal: lados[0], par: lados[1], imgOf: V.autoImg, hasImg: V.hasImg, crear: true }).filter(q => q.k !== h.tipo);
    const k = await openModal(`<h2>⧉ ${esc(t("clCopyAs"))}</h2><div class="gcards cltypes">${R.map(q => `<button class="gcard${q.ok ? "" : " off"}" data-cla="${q.k}"${q.ok ? "" : " disabled"}><div class="gico">${ico(q.k)}</div><h3>${esc(tName(q.k))}</h3><p>${esc(q.ok ? nLab(q.k, q.n) : q.why)}</p></button>`).join("")}</div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`, { wide: true, onOpen: (m, done) => m.querySelectorAll("[data-cla]").forEach(b => b.onclick = () => done(b.dataset.cla)) });
    if (!k) return; const q = R.find(z => z.k === k); if (!q || !q.x) return;
    if (IMG(k) && IMG(h.tipo) && x.fondo) q.x.fondo = x.fondo;                                     // 📍 ↔ 🖼: la misma imagen
    q.x.lados = lados; create(k, { x: q.x, titulo: titleOf(h) + " " + t("copySuffix"), carpeta: h.carpeta || "" });
  }
  /* ⋯ propio de una actividad (index.html lo añade a setMenu) */
  function menuExtra(id) {
    return [{ label: "🎮 " + t("clToSet"), run: () => toSet(id) }, { label: "⧉ " + t("clCopyAs"), run: () => copyAs(id) }];
  }
  function navState() { return ST.ed ? { cled: ST.ed.id || "new" } : null; }
  async function navRestore(s) { if (!s || !s.cled) { if (ST.ed) await leave(); return render(); } if (s.cled !== "new" && (!ST.ed || ST.ed.id !== s.cled)) return edit(s.cled); render(); }
  function editing() { return !!ST.ed; }

  /* v0.39-b3: si se borra la carpeta abierta en 🧲, se vuelve a la de arriba */
  function folderGone(id, par) { if (ST.cur === id) { ST.cur = par || ""; V.LSset("vdmClFolder", ST.cur); } if (V.MAIN() === "cl" && !ST.ed) render(); }
  return { nuevoEd, render, create, edit, play, leave, cerrar, editing, folderGone, playing: () => !!ST.pl, navState, navRestore, indModal, indPublish, indRevoke, openInd, section, fromSet, fromFlash, toSet, copyAs, menuExtra, compatibles, tabla,
    _ST: ST, label, isCl };
};
