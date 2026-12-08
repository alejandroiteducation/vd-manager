/* VD Manager · Biblioteca (Fase 11B). index.html lo arranca con VDVlib(VDM).

   Datos (todo bajo teachers/{uid}/vlib):
     f/{id}  carpeta  {name, parent ("" = raíz), color, order, createdAt, updatedAt, from?}
     s/{id}  set      {name, folder ("" = raíz), cols:[{id, type:"text"|"img", label, lang, art, syl}], fc:{front:[ids], back:[ids], shuf},
                       n (nº de fichas), order, cover, desc, createdAt, updatedAt, pub, pubAt, pubAt0, from? (id del set antiguo)}
     c/{setId}/{ck}  ficha  {v:{colId: texto}, a:{colId: artículo}, sy:{colId: sílabas manuales}, img, imgM, pos, ex:{gap, hint, tm}}
     mig             registro de la migración {at, banks:{bankId: setId}, folders:{bankFolderId: folderId}}
   - Máximo 8 columnas por set; como mucho una de imagen (la imagen va en la ficha: img / imgM).
   - Las fichas se cargan solo al abrir el set (carga por set). Las carpetas y sets son ligeros y se escuchan en vivo.
   - Borrar = papelera de 15 días (kind:"vlib"). Deshacer (Ctrl+Z): últimas 20 acciones de la sesión.
   - Flashcards publicadas: pub/fc/{código} con ver:2 (flash.js las reenvía aquí). */
window.VDVlib = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, openMenu, show, rid, norm, LSget, LSset, copyText } = V;
  const P = p => `teachers/${V.user.uid}/${p}`;
  const MAXC = 8, UNDO_MAX = 20, CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const LANGS = ["es", "et", "en", "ru", "fr", "de", "it", "pt", "fi", "lv", "lt", "uk", "pl", ""];
  const VOICE = { es: "es-ES", et: "et-EE", en: "en-GB", ru: "ru-RU", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-PT", fi: "fi-FI", lv: "lv-LV", lt: "lt-LT", uk: "uk-UA", pl: "pl-PL" };
  const ES_ARTS = ["", "el", "la", "los", "las"];
  const COLORS = ["", "#e63946", "#f4a261", "#2ec4b6", "#4caf50", "#4d96ff", "#9b5de5", "#f15bb5", "#8d99ae"];
  const fine = () => window.matchMedia && matchMedia("(pointer:fine)").matches;
  const langName = l => l ? t("vlLang_" + l) : t("vlLangNone");
  const byName = (a, b) => (a.name || "").localeCompare(b.name || "", "es", { numeric: true, sensitivity: "base" });
  const fmtDate = ms => ms ? new Date(ms).toLocaleDateString(V.locale(), { day: "numeric", month: "short", year: "numeric" }) : "";
  const arr = v => Array.isArray(v) ? v.filter(x => x != null) : v && typeof v === "object" ? Object.values(v).filter(x => x != null) : [];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ======================= ESTADO ======================= */
  let F = {}, S = {}, offs = [], ready = { f: false, s: false }, shell = false;
  const X = { cur: "", hist: [], fwd: [], sel: new Set(), anchor: null, focus: null, items: [], view: LSget("vlView", "list"), sort: LSget("vlSort", "name"),
    q: "", open: new Set(LSget("vlOpen", [])), clip: null, undo: [], selMode: false, drawer: false, drag: null, lastClick: { k: "", at: 0 } };
  let ED = null;
  const lp = { timer: null, fired: false, touch: false, at: 0, x: 0, y: 0 };     // pulsación larga (táctil)
  document.addEventListener("click", e => { if (lp.fired && Date.now() - lp.at < 900 && !e.target.closest("#menu")) { lp.fired = false; e.stopPropagation(); e.preventDefault(); } }, true);

  const fPar = id => { const p = F[id] && F[id].parent; return p && p !== id && F[p] ? p : ""; };
  const sFol = s => s && s.folder && F[s.folder] ? s.folder : "";
  const kidsF = pid => Object.entries(F).filter(([id]) => fPar(id) === pid).map(([id, f]) => ({ k: "f", id, ...f }));
  const kidsS = pid => Object.entries(S).filter(([, s]) => sFol(s) === pid).map(([id, s]) => ({ k: "s", id, ...s }));
  function fPath(id) { const out = []; let c = id, g = 0; while (c && F[c] && g++ < 60) { out.unshift({ id: c, name: F[c].name }); c = fPar(c); } return out; }
  function fDesc(id) { const out = new Set([id]); let ch = true; while (ch) { ch = false; for (const k of Object.keys(F)) if (!out.has(k) && out.has(fPar(k))) { out.add(k); ch = true; } } return out; }
  const folderLabel = id => id && F[id] ? F[id].name : t("vlTitle");
  const pathText = x => [t("vlTitle"), ...fPath(x.k === "f" ? fPar(x.id) : sFol(x)).map(p => p.name)].join(" › ");
  const key = x => x.k + ":" + x.id;
  const parseKey = s => ({ k: s[0], id: s.slice(2) });
  const getNode = (k, id) => k === "f" ? F[id] : S[id];
  const nameOf = (k, id) => (getNode(k, id) || {}).name || "";
  const nextOrd = pid => Math.max(-1, ...kidsF(pid).map(x => x.order ?? 0), ...kidsS(pid).map(x => x.order ?? 0)) + 1;
  function uniqueName(pid, base, k, except) {
    const taken = new Set([...kidsF(pid), ...kidsS(pid)].filter(x => x.k === k && x.id !== except).map(x => norm(x.name)));
    if (!taken.has(norm(base))) return base;
    const b0 = base.replace(/ \(\d+\)$/, ""); for (let i = 2; ; i++) { const n = `${b0} (${i})`; if (!taken.has(norm(n))) return n; }
  }
  function sortItems(list) {
    const cmp = X.sort === "date" ? (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0) || byName(a, b)
      : X.sort === "manual" ? (a, b) => (a.order ?? 0) - (b.order ?? 0) || byName(a, b) : byName;
    return [...list.filter(x => x.k === "f").sort(cmp), ...list.filter(x => x.k === "s").sort(cmp)];
  }
  function listItems() {
    const q = norm(X.q);
    if (q) return sortItems([...Object.entries(F).map(([id, f]) => ({ k: "f", id, ...f })), ...Object.entries(S).map(([id, s]) => ({ k: "s", id, ...s }))].filter(x => norm(x.name).includes(q)));
    return sortItems([...kidsF(X.cur), ...kidsS(X.cur)]);
  }
  const colsOf = s => arr(s && s.cols);
  const textCols = s => colsOf(s).filter(c => c.type !== "img");
  const imgCol = s => colsOf(s).find(c => c.type === "img");
  const mainCol = s => textCols(s).find(c => c.lang === "es") || textCols(s)[0];
  const langsOf = s => textCols(s).map(c => (c.lang || "·").toUpperCase()).join(" · ") + (imgCol(s) ? " · 🖼" : "");
  const fcOf = s => { const d = defFc(colsOf(s)), f = (s && s.fc) || {}, ids = new Set(colsOf(s).map(c => c.id)), none = f.front === undefined && f.back === undefined && f.audio === undefined;
    const au = none ? [] : arr(f.audio).filter(i => ids.has(i) && textCols(s).some(c => c.id === i && c.lang));
    const fr = none ? d.front : arr(f.front).filter(i => ids.has(i) && !au.includes(i)), bk = none ? d.back : arr(f.back).filter(i => ids.has(i) && !au.includes(i));
    return { front: fr, back: bk, audio: au, shuf: !!f.shuf }; };
  /* caras de las flashcards: «se ve siempre» · «aparece al tocar» · «🔊 solo audio» (11C: el altavoz sin el texto; el texto sale al tocar) */
  function sidesHTML(cols, f) {
    const box = (side, on, filt) => cols.filter(filt || (() => true)).map(c => `<label class="fcopt"><input type="checkbox" data-side="${side}" value="${esc(c.id)}" ${on.includes(c.id) ? "checked" : ""}> ${c.type === "img" ? "🖼 " : ""}${esc(c.label)}</label>`).join("");
    const au = box("a", f.audio || [], c => c.type !== "img" && c.lang);
    return `<div class="fcsides vl3"><div><label>${esc(t("vlFcFront"))}</label>${box("f", f.front)}</div><div><label>${esc(t("vlFcBack"))}</label>${box("b", f.back)}</div>
      <div><label>🔊 ${esc(t("vlFcAudio"))}</label>${au || `<p class="muted" style="font-size:13px">${esc(t("vlFcAudioNone"))}</p>`}</div></div><p class="muted" style="font-size:13px;margin:4px 0">${esc(t("vlFcAudioHelp"))}</p>`;
  }
  const sidesWire = m => m.addEventListener("change", e => { const d = e.target.dataset; if (d.side && e.target.checked) ["f", "b", "a"].filter(x => x !== d.side).forEach(x => { const o = m.querySelector(`[data-side="${x}"][value="${CSS.escape(e.target.value)}"]`); if (o) o.checked = false; }); });
  const sidesRead = m => { const g = sd => [...m.querySelectorAll(`[data-side="${sd}"]:checked`)].map(i => i.value); return { front: g("f"), back: g("b"), audio: g("a") }; };
  function defFc(cols) {
    const tc = cols.filter(c => c.type !== "img"), m = tc.find(c => c.lang === "es") || tc[0], ic = cols.find(c => c.type === "img");
    return { front: [ic && ic.id, m && m.id].filter(Boolean), back: tc.filter(c => c !== m).map(c => c.id), shuf: false };
  }
  const mkCol = (lang, extra) => ({ id: lang || "c" + rid().slice(-6), type: "text", lang, label: lang ? t("vlLang_" + lang) : t("vlColText"), ...(lang === "es" ? { art: true, syl: true } : {}), ...(extra || {}) });
  const imgColDef = () => ({ id: "img", type: "img", label: t("vlColImg") });

  /* ======================= ESCRITURA (local + nube) ======================= */
  function applyLocal(map) {
    for (const [p, v] of Object.entries(map)) {
      const [col, id, ...rest] = p.split("/"); const T = col === "f" ? F : col === "s" ? S : null; if (!T) continue;
      if (!rest.length) { if (v == null) delete T[id]; else T[id] = JSON.parse(JSON.stringify(v)); continue; }
      if (!T[id]) continue; let o = T[id];
      for (let i = 0; i < rest.length - 1; i++) o = o[rest[i]] = (o[rest[i]] && typeof o[rest[i]] === "object") ? o[rest[i]] : {};
      if (v == null) delete o[rest[rest.length - 1]]; else o[rest[rest.length - 1]] = JSON.parse(JSON.stringify(v));
    }
  }
  async function write(map) { if (!Object.keys(map).length) return; applyLocal(map); await B.update(P("vlib"), map); }
  function pushUndo(label, fn) { X.undo.push({ label, fn }); if (X.undo.length > UNDO_MAX) X.undo.shift(); renderStatus(); }
  async function undo() {
    const u = X.undo.pop(); if (!u) return toast(t("vlNothingUndo"));
    try { await u.fn(); toast(t("vlUndone", { what: u.label })); } catch (e) { console.error(e); toast(t("saveError"), true); }
    X.sel.clear(); render();
  }
  function collect(items) {
    const fs = new Set(), ss = new Set();
    for (const it of items) { if (it.k === "f") { if (F[it.id]) fDesc(it.id).forEach(d => fs.add(d)); } else if (S[it.id]) ss.add(it.id); }
    for (const [id, s] of Object.entries(S)) if (fs.has(sFol(s))) ss.add(id);
    return { fs, ss };
  }
  async function hardDelete(items) {
    const { fs, ss } = collect(items), map = {};
    for (const id of fs) map["f/" + id] = null;
    for (const id of ss) { if (S[id] && S[id].pub) { try { await B.remove("pub/fc/" + S[id].pub); } catch (e) {} } map["s/" + id] = null; map["c/" + id] = null; if (ED && ED.id === id) ED = null; }
    await write(map);
  }

  /* ======================= ARRANQUE ======================= */
  function teacherOn() {
    teacherOff();
    offs.push(B.on(P("vlib/f"), v => { F = v || {}; ready.f = true; if (X.cur && !F[X.cur]) X.cur = ""; render(); }));
    offs.push(B.on(P("vlib/s"), v => {
      S = v || {}; ready.s = true;
      for (const k of [...X.sel]) { const p = parseKey(k); if (!getNode(p.k, p.id)) X.sel.delete(k); }
      if (ED && !S[ED.id] && !ED.loading) { ED = null; }
      render(); if (ED && !ED.loading) renderEdHead();
    }));
  }
  function teacherOff() {
    offs.forEach(u => { try { u && u(); } catch (e) {} }); offs = [];
    F = {}; S = {}; ED = null; ready.f = ready.s = false; X.cur = ""; X.sel.clear(); X.undo = []; X.clip = null; X.hist = []; X.fwd = []; X.q = "";
  }
  const visibleNow = () => V.user && !V.user.anon && V.MAIN() === "vlib" && $("sDash").classList.contains("on");
  function expandTo(id) { fPath(id).forEach(p => X.open.add(p.id)); LSset("vlOpen", [...X.open]); }

  function buildShell() {
    shell = true;
    $("pVlib").innerHTML = `
      <div class="vlbar">
        <button class="btn icon" id="vlBack" title="${esc(t("vlBackT"))}">←</button><button class="btn icon" id="vlFwd" title="${esc(t("vlFwdT"))}">→</button><button class="btn icon" id="vlUp" title="${esc(t("vlUpT"))}">↑</button>
        <button class="btn icon vlmob" id="vlTreeBtn" title="${esc(t("vlTree"))}">🗂</button>
        <div class="crumbs vlpath" id="vlPath"></div>
        <input class="field vlq" id="vlQ" type="search" autocomplete="off" placeholder="${esc(t("vlSearchPh"))}">
      </div>
      <div class="vltools" id="vlTools">
        <button class="btn small" id="vlNewF">📁 ${esc(t("vlNewFolder"))}</button>
        <button class="btn small acc" id="vlNewS">＋ ${esc(t("vlNewSet"))}</button>
        <button class="btn small" id="vlImp">${esc(t("importBtn"))}</button><input type="file" id="vlFile" accept=".csv,.tsv,.txt,.xlsx,.xls,.json" multiple hidden>
        <span class="sp"></span>
        <select class="field vlsort" id="vlSort" title="${esc(t("vlSortT"))}"><option value="name">${esc(t("vlSortName"))}</option><option value="date">${esc(t("vlSortDate"))}</option><option value="manual">${esc(t("vlSortManual"))}</option></select>
        <button class="btn icon" id="vlView" title="${esc(t("vlViewT"))}"></button>
        <button class="btn icon" id="vlUndo" title="${esc(t("vlUndoT"))}">↶</button>
        <button class="btn icon" id="vlMore" title="${esc(t("actions"))}">⋯</button>
      </div>
      <div id="vlBanner"></div>
      <div class="bulk" id="vlBulk"></div>
      <div class="vlmain" id="vlMain"><nav class="vltree" id="vlTree"></nav><div class="vlpane" id="vlPane" tabindex="0"></div></div>
      <div class="vled" id="vlEd" style="display:none"></div>
      <div class="vlstatus" id="vlStatus"></div>`;
    wire();
  }
  function render() {
    if (!V.user || V.user.anon) return;
    if (!shell) buildShell();
    if (!visibleNow()) return;
    if (ED) $("vlBulk").classList.remove("on");
    $("vlMain").style.display = ED ? "none" : ""; $("vlEd").style.display = ED ? "" : "none"; $("vlTools").style.display = ED ? "none" : "";
    $("vlMain").classList.toggle("drawer", X.drawer);
    $("vlQ").style.display = ED ? "none" : "";
    renderPath();
    if (ED) { $("vlBanner").innerHTML = ""; $("vlStatus").textContent = ""; return; }
    $("vlSort").value = X.sort; $("vlView").textContent = X.view === "icons" ? "☰" : "▦";
    renderTree(); renderPane(); renderStatus(); renderBanner();
  }
  function relang() { if (!shell) return; shell = false; const keepEd = ED; buildShell(); if (keepEd && !keepEd.loading) buildEd(); render(); }

  /* ======================= RUTA, ÁRBOL, PANEL ======================= */
  function renderPath() {
    const q = X.q.trim(), path = fPath(X.cur), endF = !ED && !q;
    const parts = [`<button class="crumb${endF && !X.cur ? " on" : ""}" data-go="" data-drop="">📚 ${esc(t("vlTitle"))}</button>`];
    path.forEach((p, i) => parts.push(`<span class="sep">›</span><button class="crumb${endF && i === path.length - 1 ? " on" : ""}" data-go="${p.id}" data-drop="${p.id}">${esc(p.name)}</button>`));
    if (ED && S[ED.id]) parts.push(`<span class="sep">›</span><span class="crumb on">🃏 ${esc(S[ED.id].name)}</span>`);
    if (q && !ED) parts.push(`<span class="sep">›</span><span class="crumb on">🔍 ${esc(t("vlResults", { q }))}</span>`);
    $("vlPath").innerHTML = parts.join("");
    $("vlBack").disabled = !X.hist.length && !ED; $("vlFwd").disabled = !X.fwd.length || !!ED; $("vlUp").disabled = !X.cur && !ED;
  }
  const folderIc = (f, cls = "") => `<span class="vlfold ${cls}"${f && f.color ? ` style="--fc:${esc(f.color)}"` : ""}></span>`;
  function renderTree() {
    const node = (pid, d) => kidsF(pid).sort(byName).map(f => {
      const kids = kidsF(f.id).length, op = X.open.has(f.id);
      return `<div class="vltn${f.id === X.cur ? " on" : ""}" data-go="${f.id}" data-drop="${f.id}" style="padding-left:${4 + d * 14}px">
        <button class="vltog" data-tog="${f.id}"${kids ? "" : " style=\"visibility:hidden\""} tabindex="-1">${op ? "▾" : "▸"}</button>${folderIc(f, "s")}<span class="vltnn">${esc(f.name)}</span></div>${op && kids ? node(f.id, d + 1) : ""}`;
    }).join("");
    $("vlTree").innerHTML = `<div class="vltn${!X.cur ? " on" : ""}" data-go="" data-drop="" style="padding-left:4px"><span class="vltog"></span>📚 <span class="vltnn">${esc(t("vlTitle"))}</span></div>` + node("", 1);
  }
  const subOf = x => x.k === "s" ? t("vlNCards", { n: x.n || 0 }) + (textCols(x).length ? " · " + langsOf(x) : "") : t("vlNItems", { n: kidsF(x.id).length + kidsS(x.id).length });
  const coverOf = s => s.cover && V.hasImg(s.cover) ? s.cover : "";
  function smallIcon(x) {
    if (x.k === "f") return folderIc(x);
    const c = coverOf(x); return c ? `<img class="vlsic" data-img="${c}" alt="">` : `<span class="vlset">${esc((x.name || "?").trim().charAt(0).toUpperCase())}</span>`;
  }
  function bigIcon(x) {
    if (x.k === "f") return `<div class="vlbig">${folderIc(x, "b")}</div>`;
    const c = coverOf(x); return `<div class="vlbig">${c ? `<img data-img="${c}" alt="">` : `<span class="vlset b">${esc((x.name || "?").trim().charAt(0).toUpperCase())}</span>`}</div>`;
  }
  function itemCls(k) { return `vlit${X.sel.has(k) ? " sel" : ""}${X.focus === k ? " foc" : ""}${X.clip && X.clip.mode === "cut" && X.clip.keys.includes(k) ? " cut" : ""}`; }
  function renderPane() {
    const list = listItems(), q = X.q.trim(); X.items = list.map(key); X.lastClick = { k: "", at: 0 };
    const dr = fine() ? ' draggable="true"' : "";
    if (!ready.f || !ready.s) { $("vlPane").innerHTML = `<div class="empty muted">${esc(t("loading"))}</div>`; return; }
    if (!list.length) { $("vlPane").innerHTML = `<div class="empty muted vlempty">${esc(t(q ? "vlNoResults" : X.cur ? "vlEmptyFolder" : "vlEmptyRoot"))}</div>`; return; }
    if (X.view === "icons") $("vlPane").innerHTML = `<div class="vlgrid">${list.map(x => { const k = key(x);
      return `<div class="${itemCls(k)} vltile" data-k="${k}"${dr}${x.k === "f" ? ` data-drop="${x.id}"` : ""} title="${esc(x.name)}">${bigIcon(x)}<div class="vlnm">${esc(x.name)}${x.pub ? " 🔗" : ""}</div><div class="vlsub">${esc(q ? pathText(x) : subOf(x))}</div></div>`; }).join("")}</div>`;
    else $("vlPane").innerHTML = `<div class="vlrow vlhd"><span></span><span>${esc(t("vlColName"))}</span><span>${esc(t("vlColCards"))}</span><span class="vlhm">${esc(t(q ? "vlColWhere" : "vlColLangs"))}</span><span class="vlhm">${esc(t("vlColMod"))}</span></div>` +
      list.map(x => { const k = key(x);
        return `<div class="${itemCls(k)} vlrow" data-k="${k}"${dr}${x.k === "f" ? ` data-drop="${x.id}"` : ""}><span class="vlic">${smallIcon(x)}</span><span class="vlnm">${esc(x.name)}${x.pub ? ` <span title="${esc(t("vlPublished"))}">🔗</span>` : ""}</span>
          <span class="vlnum">${x.k === "s" ? (x.n || 0) : esc(t("vlNItems", { n: kidsF(x.id).length + kidsS(x.id).length }))}</span><span class="vlhm">${esc(q ? pathText(x) : x.k === "s" ? langsOf(x) : "")}</span><span class="vlhm">${esc(fmtDate(x.updatedAt))}</span></div>`; }).join("");
    V.hydrate($("vlPane"), true);
  }
  function refreshSel() {
    $("vlPane").querySelectorAll("[data-k]").forEach(el => el.className = itemCls(el.dataset.k) + (el.classList.contains("vltile") ? " vltile" : " vlrow"));
    renderStatus();
  }
  function renderStatus() {
    if (!shell || ED) return;
    const parts = [t("vlNElems", { n: X.items.length })];
    if (X.sel.size) parts.push(t("vlNSel", { n: X.sel.size }));
    if (X.clip) parts.push((X.clip.mode === "cut" ? "✂ " : "⧉ ") + t("vlClip", { n: X.clip.keys.length }));
    if (X.selMode) parts.push(t("vlSelMode"));
    $("vlStatus").innerHTML = esc(parts.join(" · "));
    const bk = X.sel.size > 0 && (X.selMode || X.sel.size > 1 || !fine());
    $("vlBulk").classList.toggle("on", bk);
    $("vlBulk").innerHTML = bk ? `<span>${esc(t("vlNSel", { n: X.sel.size }))}</span><span class="sp"></span><button class="btn small" data-bk="copy">⧉ ${esc(t("vlCopy"))}</button><button class="btn small" data-bk="cut">✂ ${esc(t("vlCut"))}</button><button class="btn small" data-bk="move">${esc(t("moveTo"))}</button><button class="btn small" data-bk="del">🗑 ${esc(t("delete"))}</button><button class="btn small" id="vlSelEnd" aria-label="${esc(t("close"))}">✕</button>` : "";
    $("vlUndo").disabled = !X.undo.length; $("vlUndo").title = X.undo.length ? t("vlUndoT") + " — " + X.undo[X.undo.length - 1].label : t("vlUndoT");
  }
  function renderBanner() {
    const nb = Object.values(V.banks() || {}).filter(b => (b.nw ?? b.n ?? 0) > 0).length, pf = ready.s ? pendingFc() : 0, mig = ready.s && ((!Object.keys(S).length && nb && !LSget("vlMigHide", false)) || (pf && Object.keys(S).length));
    $("vlBanner").innerHTML = mig ? `<div class="banner vlbanner"><span>${esc(Object.keys(S).length ? t("vlMigBannerFc", { n: pf }) : t("vlMigBanner", { n: nb }))}</span><span class="sp"></span><button class="btn small acc" id="vlMigB">${esc(t("vlMigBtn"))}</button><button class="btn small" id="vlMigX">✕</button></div>` : "";
  }

  /* ======================= NAVEGACIÓN ======================= */
  async function go(id, { push = true } = {}) {
    id = id && F[id] ? id : "";
    if (ED) await closeEd(true);
    if (push && id !== X.cur) { X.hist.push(X.cur); if (X.hist.length > 50) X.hist.shift(); X.fwd = []; }
    X.cur = id; X.q = ""; if ($("vlQ")) $("vlQ").value = ""; X.sel.clear(); X.anchor = null; X.focus = null; X.selMode = false; X.drawer = false;
    expandTo(id); render(); if (push) V.navPush();
  }
  async function back() { if (ED) return closeEd(); if (!X.hist.length) return; X.fwd.push(X.cur); const id = X.hist.pop(); await go(id, { push: false }); V.navPush(); }
  async function fwd() { if (!X.fwd.length) return; const id = X.fwd.pop(); X.hist.push(X.cur); await go(id, { push: false }); V.navPush(); }
  async function up() { if (ED) return closeEd(); if (X.cur) go(fPar(X.cur)); }
  function openItem(k) { const p = parseKey(k); if (p.k === "f") go(p.id); else openEd(p.id); }
  const navState = () => ({ vf: X.cur, vs: ED ? ED.id : null });
  async function applyNav(st) {
    st = st || {};
    if (st.vs && S[st.vs]) { if (!ED || ED.id !== st.vs) await openEd(st.vs, { push: false }); return; }
    if (ED) await closeEd(true);
    X.cur = st.vf && F[st.vf] ? st.vf : ""; X.sel.clear(); render();
  }
  function selectOnly(k) { X.sel.clear(); if (k) { X.sel.add(k); X.anchor = k; X.focus = k; } refreshSel(); }

  /* ======================= SELECCIÓN Y RATÓN ======================= */
  function clickItem(e, k) {
    const now = Date.now(), dbl = X.lastClick.k === k && now - X.lastClick.at < 450 && !e.shiftKey && !e.ctrlKey && !e.metaKey;
    X.lastClick = e.shiftKey || e.ctrlKey || e.metaKey || X.selMode ? { k: "", at: 0 } : { k, at: now };
    if (dbl) { X.lastClick = { k: "", at: 0 }; return openItem(k); }
    if (e.shiftKey && X.anchor && X.items.includes(X.anchor)) {
      const a = X.items.indexOf(X.anchor), b = X.items.indexOf(k), [i, j] = a < b ? [a, b] : [b, a];
      if (!(e.ctrlKey || e.metaKey)) X.sel.clear(); X.items.slice(i, j + 1).forEach(x => X.sel.add(x));
    } else if (e.ctrlKey || e.metaKey || X.selMode) { X.sel.has(k) ? X.sel.delete(k) : X.sel.add(k); X.anchor = k; if (X.selMode && !X.sel.size) X.selMode = false; }
    else { X.sel.clear(); X.sel.add(k); X.anchor = k; }
    X.focus = k; refreshSel();
  }
  const selItems = () => [...X.sel].map(parseKey).filter(x => getNode(x.k, x.id));
  const pointAnchor = (x, y) => ({ getBoundingClientRect: () => ({ left: x, right: x + 200, top: y, bottom: y, width: 0, height: 0 }) });

  function ctxMenu(anchor, k) {
    if (k && !X.sel.has(k)) { X.sel.clear(); X.sel.add(k); X.anchor = k; X.focus = k; refreshSel(); }
    const sel = k ? selItems() : [], one = sel.length === 1 ? sel[0] : null, items = [];
    const sc = s => fine() ? " · " + s : "";
    const pasteTo = one && one.k === "f" ? one.id : X.cur;
    if (!sel.length) {
      items.push({ label: "📁 " + t("vlNewFolder"), run: () => newFolder(X.cur) }, { label: "＋ " + t("vlNewSet"), run: () => newSet(X.cur) });
      if (X.clip) items.push({ label: "📋 " + t("vlPaste") + sc("Ctrl+V"), run: () => paste(X.cur) });
      items.push({ label: t("importBtn"), run: () => $("vlFile").click() }, { label: "☑ " + t("selectAll") + sc("Ctrl+A"), run: selectAll },
        { label: (X.view === "icons" ? "☰ " + t("vlViewList") : "▦ " + t("vlViewIcons")), run: toggleView });
      if (X.undo.length) items.push({ label: "↶ " + t("vlUndoT") + sc("Ctrl+Z"), run: undo });
    } else {
      if (one) items.push({ label: (one.k === "f" ? "📂 " : "✏ ") + t(one.k === "f" ? "vlOpen" : "vlEdit") + sc("Intro"), run: () => openItem(key(one)) });
      if (one && one.k === "s") {
        const s = S[one.id];
        items.push({ label: "🃏 " + t("vlFc"), run: () => openFc(one.id) }, { label: (s.pub ? "▦ " + t("libShowQR") : "🔗 " + t("vlPublish")), run: () => qrSet(one.id) });
        if (s.pub) items.push({ label: t("copyLink"), run: () => linkSet(one.id) }, { label: "↻ " + t("fcUpdate"), run: () => publish(one.id) }, { label: t("fcRevoke"), run: () => revoke(one.id) });
        items.push({ label: t("exportBtn"), run: () => exportModal([one.id]) });
        items.push({ label: "🎮 " + t("vlMkAct"), run: () => V.newActivity([one.id]) });
      }
      if (one) items.push({ label: t("rename") + sc("F2"), run: () => rename(one.k, one.id) });
      if (one && one.k === "f") items.push({ label: "🎨 " + t("vlColor"), run: () => colorModal(one.id) });
      items.push({ label: t("duplicate"), run: () => duplicate(sel) }, { label: "⧉ " + t("vlCopy") + sc("Ctrl+C"), run: () => setClip("copy") }, { label: "✂ " + t("vlCut") + sc("Ctrl+X"), run: () => setClip("cut") });
      if (X.clip && one && one.k === "f") items.push({ label: "📋 " + t("vlPasteInto"), run: () => paste(pasteTo) });
      items.push({ label: t("moveTo"), run: () => moveModal(sel) });
      if (!one && sel.some(x => x.k === "s")) items.push({ label: t("exportBtn"), run: () => exportModal(sel.filter(x => x.k === "s").map(x => x.id)) });
      if (!one && sel.some(x => x.k === "s")) items.push({ label: "🎮 " + t("vlMkAct"), run: () => V.newActivity(sel.filter(x => x.k === "s").map(x => x.id)) });
      if (!fine() && !X.selMode) items.push({ label: "☑ " + t("vlSelectMode"), run: () => { X.selMode = true; refreshSel(); } });
      items.push({ label: "🗑 " + t("delete") + sc("Supr"), bad: true, run: () => trashItems(sel) });
    }
    openMenu(anchor, items);
  }
  function moreMenu(anchor) {
    openMenu(anchor, [
      { label: "🔄 " + t("vlMigBtn"), run: migrate },
      { label: "💾 " + t("vlBackupFull"), run: fullBackup },
      { label: "⬇ " + t("vlExportAll"), run: () => exportModal(Object.keys(S)) },
      { label: "🗑 " + t("vlTrash"), run: () => V.goTrash() }
    ]);
  }
  const selectAll = () => { X.items.forEach(k => X.sel.add(k)); refreshSel(); };
  const toggleView = () => { X.view = X.view === "icons" ? "list" : "icons"; LSset("vlView", X.view); render(); };
  function setClip(mode) { const keys = [...X.sel].filter(k => { const p = parseKey(k); return getNode(p.k, p.id); }); if (!keys.length) return; X.clip = { mode, keys }; refreshSel(); toast(t(mode === "cut" ? "vlCutOk" : "vlCopyOk", { n: keys.length })); }
  async function paste(dest) {
    if (!X.clip) return; const items = X.clip.keys.map(parseKey).filter(x => getNode(x.k, x.id)); if (!items.length) { X.clip = null; return render(); }
    if (X.clip.mode === "cut") { X.clip = null; await moveItems(items, dest); } else await copyItems(items, dest);
  }

  /* ======================= OPERACIONES ======================= */
  function askName(title, val) {
    return openModal(`<h2>${esc(title)}</h2><input class="field w" id="vlNm" maxlength="80" value="${esc(val || "")}"><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlNmOk">${esc(t("ok"))}</button></div>`,
      { onOpen: (m, done) => { const i = m.querySelector("#vlNm"); i.focus(); i.select(); const ok = () => { const v = i.value.trim(); if (v) done(v); }; m.querySelector("#vlNmOk").onclick = ok; i.onkeydown = e => { if (e.key === "Enter") ok(); }; } });
  }
  async function newFolder(pid) {
    pid = pid && F[pid] ? pid : "";
    const name = await askName(t("vlNewFolder"), uniqueName(pid, t("vlNewFolderName"), "f")); if (!name) return;
    const id = rid(), now = B.now();
    await write({ ["f/" + id]: { name: uniqueName(pid, name, "f"), parent: pid, color: "", order: nextOrd(pid), createdAt: now, updatedAt: now } });
    pushUndo(t("vlNewFolder"), () => hardDelete([{ k: "f", id }]));
    if (pid) X.open.add(pid);
    render(); if (pid === X.cur) selectOnly("f:" + id); return id;
  }
  async function newSet(pid) {
    pid = pid && F[pid] ? pid : "";
    const ls = ["es", "et", "en", "ru"];
    const r = await openModal(`<h2>＋ ${esc(t("vlNewSet"))}</h2>
      <label>${esc(t("vlSetName"))} *</label><input class="field w" id="vlSN" maxlength="80">
      <label>${esc(t("vlSetCols"))}</label>
      <div class="vlchk"><label><input type="checkbox" data-c="img" checked> 🖼 ${esc(t("vlColImg"))}</label>${ls.map(l => `<label><input type="checkbox" data-c="${l}" ${l === "es" || l === "et" ? "checked" : ""}> ${esc(langName(l))}</label>`).join("")}</div>
      <p class="muted" style="font-size:13px;margin:4px 0">${esc(t("vlColsLater"))}</p><p class="msg bad" id="vlSErr"></p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlSOk">${esc(t("create"))}</button></div>`,
      { sticky: true, onOpen: (m, done) => {
        const i = m.querySelector("#vlSN"); i.focus();
        const ok = () => { const name = i.value.trim(), ch = [...m.querySelectorAll("[data-c]:checked")].map(x => x.dataset.c);
          if (!name) return m.querySelector("#vlSErr").textContent = t("nameRequired");
          if (!ch.some(c => c !== "img")) return m.querySelector("#vlSErr").textContent = t("vlNeedText");
          done({ name, ch }); };
        m.querySelector("#vlSOk").onclick = ok; i.onkeydown = e => { if (e.key === "Enter") ok(); };
      } });
    if (!r) return;
    const cols = []; if (r.ch.includes("img")) cols.push(imgColDef()); ls.forEach(l => { if (r.ch.includes(l)) cols.push(mkCol(l)); });
    const id = await createSet(pid, r.name, cols, {});
    pushUndo(t("vlNewSet"), () => hardDelete([{ k: "s", id }]));
    openEd(id);
  }
  async function createSet(pid, name, cols, cards, extra) {
    const id = rid(), now = B.now();
    const map = { ["s/" + id]: { name: uniqueName(pid, name, "s"), folder: pid, cols, fc: defFc(cols), n: Object.keys(cards || {}).length, order: nextOrd(pid), createdAt: now, updatedAt: now, ...(extra || {}) } };
    if (cards && Object.keys(cards).length) map["c/" + id] = cards;
    await write(map); return id;
  }
  async function rename(k, id) {
    const n = getNode(k, id); if (!n) return;
    const v = await askName(t("rename"), n.name); if (!v || v === n.name) return;
    const name = uniqueName(k === "f" ? fPar(id) : sFol(n), v, k, id), old = n.name;
    await write({ [`${k}/${id}/name`]: name, [`${k}/${id}/updatedAt`]: B.now() });
    pushUndo(t("rename"), () => write({ [`${k}/${id}/name`]: old }));
    if (k === "s" && n.pub) publish(id, { quiet: true });
    render(); if (ED) renderEdHead();
  }
  async function colorModal(id) {
    const f = F[id]; if (!f) return;
    const c = await openModal(`<h2>🎨 ${esc(t("vlColor"))}: ${esc(f.name)}</h2><div class="vlcolors">${COLORS.map(c => `<button class="vlcol${(f.color || "") === c ? " on" : ""}" data-col="${c}" title="${esc(c || t("vlColorDef"))}">${folderIc({ color: c }, "b")}</button>`).join("")}</div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { onOpen: (m, done) => m.addEventListener("click", e => { const b = e.target.closest("[data-col]"); if (b) done({ c: b.dataset.col }); }) });
    if (!c) return; const old = f.color || "";
    await write({ [`f/${id}/color`]: c.c, [`f/${id}/updatedAt`]: B.now() });
    pushUndo(t("vlColor"), () => write({ [`f/${id}/color`]: old })); render();
  }
  async function moveItems(items, dest, { silent = false } = {}) {
    dest = dest && F[dest] ? dest : "";
    items = items.filter(it => getNode(it.k, it.id));
    if (items.some(it => it.k === "f" && fDesc(it.id).has(dest))) return toast(t("vlCantIntoSelf"), true);
    const prev = [], map = {}, now = B.now(); let o = nextOrd(dest);
    for (const it of items) {
      const n = getNode(it.k, it.id), from = it.k === "f" ? fPar(it.id) : sFol(n); if (from === dest) continue;
      prev.push({ ...it, from, order: n.order ?? 0 });
      map[`${it.k}/${it.id}/${it.k === "f" ? "parent" : "folder"}`] = dest; map[`${it.k}/${it.id}/order`] = o++; map[`${it.k}/${it.id}/updatedAt`] = now;
    }
    if (!prev.length) return;
    await write(map);
    pushUndo(t("vlMoveUndo", { n: prev.length }), async () => { const m = {}; prev.forEach(p => { m[`${p.k}/${p.id}/${p.k === "f" ? "parent" : "folder"}`] = p.from && F[p.from] ? p.from : ""; m[`${p.k}/${p.id}/order`] = p.order; }); await write(m); });
    if (!silent) toast(t("vlMovedTo", { n: prev.length, where: folderLabel(dest) }));
    X.sel.clear(); render();
  }
  async function copyItems(items, dest, { label } = {}) {
    dest = dest && F[dest] ? dest : ""; items = items.filter(it => getNode(it.k, it.id));
    if (!items.length) return [];
    const created = [], map = {}, now = B.now(), cardsOf = {}, names = new Set(); let o = nextOrd(dest);
    const uniq = (pid, nm, k) => { let n = uniqueName(pid, nm, k); while (names.has(k + norm(n))) n = uniqueName(pid, n + " (2)", k); names.add(k + norm(n)); return n; };
    const cpS = (sid, folder, top) => { const nid = rid(), { pub, pubAt, pubAt0, ...rest } = S[sid];
      map["s/" + nid] = { ...rest, name: top ? uniq(folder, rest.name, "s") : rest.name, folder, order: top ? o++ : (rest.order ?? 0), createdAt: now, updatedAt: now };
      cardsOf[nid] = sid; if (top) created.push({ k: "s", id: nid }); };
    const cpF = (fid, parent, top) => { const nid = rid(), f = F[fid];
      map["f/" + nid] = { ...f, name: top ? uniq(parent, f.name, "f") : f.name, parent, order: top ? o++ : (f.order ?? 0), createdAt: now, updatedAt: now };
      if (top) created.push({ k: "f", id: nid });
      kidsF(fid).forEach(c => cpF(c.id, nid, false)); kidsS(fid).forEach(s => cpS(s.id, nid, false)); };
    for (const it of items) { if (it.k === "f" && fDesc(it.id).has(dest)) { toast(t("vlCantIntoSelf"), true); continue; } it.k === "f" ? cpF(it.id, dest, true) : cpS(it.id, dest, true); }
    if (ED && Object.values(cardsOf).includes(ED.id)) await saveNow();
    for (const [nid, sid] of Object.entries(cardsOf)) { const c = await B.get(P("vlib/c/" + sid)); if (c) map["c/" + nid] = c; }
    if (!created.length) return [];
    await write(map);
    pushUndo(label || t("vlCopyUndo", { n: created.length }), () => hardDelete(created));
    toast(t("vlCopiedTo", { n: created.length, where: folderLabel(dest) }));
    X.sel.clear(); if (dest === X.cur) created.forEach(c => X.sel.add(key(c))); render();
    return created;
  }
  async function duplicate(items) {
    const groups = {}; items.forEach(it => { const n = getNode(it.k, it.id); if (!n) return; const p = it.k === "f" ? fPar(it.id) : sFol(n); (groups[p] = groups[p] || []).push(it); });
    for (const [p, list] of Object.entries(groups)) await copyItems(list, p, { label: t("duplicate") });
  }
  async function trashItems(items, { ask = true } = {}) {
    items = items.filter(it => getNode(it.k, it.id)); if (!items.length) return;
    const { fs, ss } = collect(items), one = items.length === 1 ? items[0] : null;
    if (ask) {
      const msg = one ? (one.k === "f" ? t("vlDelFolderQ", { name: nameOf(one.k, one.id), f: fs.size - 1, s: ss.size }) : t("vlDelSetQ", { name: nameOf(one.k, one.id) })) : t("vlDelManyQ", { n: items.length, s: ss.size });
      if (!await confirmBox(msg, t("delete"))) return;
    }
    if (ED && ss.has(ED.id)) { await saveNow(); ED = null; }
    const data = { vlib: 1, roots: items.map(({ k, id }) => ({ k, id })), f: {}, s: {}, c: {} }, map = {};
    for (const id of fs) { data.f[id] = F[id]; map["f/" + id] = null; }
    for (const id of ss) {
      data.s[id] = S[id]; const c = await B.get(P("vlib/c/" + id)); if (c) data.c[id] = c;
      map["s/" + id] = null; map["c/" + id] = null;
      if (S[id].pub) { try { await B.remove("pub/fc/" + S[id].pub); } catch (e) { console.error(e); } }
    }
    const tid = rid();
    await B.set(P("trashdata/" + tid), data);
    await B.set(P("trash/" + tid), { kind: "vlib", folder: !!(one && one.k === "f"), name: one ? nameOf(one.k, one.id) : t("vlNElems", { n: items.length }), n: ss.size, deletedAt: B.now() });
    await write(map);
    pushUndo(t("vlDelUndo"), async () => { const d = await B.get(P("trashdata/" + tid)); if (d) { await restore(d); await B.remove(P("trashdata/" + tid)); await B.remove(P("trash/" + tid)); } });
    X.sel.clear(); toast(t("movedToTrash")); render();
  }
  async function restore(d) {
    const map = {}, rf = {}, now = B.now(), repub = [];
    for (const id of Object.keys(d.f || {})) rf[id] = F[id] ? rid() + Object.keys(rf).length : id;
    for (const [id, f] of Object.entries(d.f || {})) { const p = f.parent || ""; map["f/" + rf[id]] = { ...f, parent: rf[p] || (F[p] ? p : ""), updatedAt: now }; }
    for (const [id, s] of Object.entries(d.s || {})) {
      const nid = S[id] ? rid() : id, fo = s.folder || "";
      map["s/" + nid] = { ...s, folder: rf[fo] || (F[fo] ? fo : ""), updatedAt: now };
      if (d.c && d.c[id]) map["c/" + nid] = d.c[id];
      if (s.pub) repub.push(nid);
    }
    await write(map);
    for (const id of repub) { try { await publish(id, { quiet: true }); } catch (e) { console.error(e); } }
    render();
  }
  async function reorder(items, target) {             // orden manual: soltar delante de otro elemento
    const tk = parseKey(target), tn = getNode(tk.k, tk.id); if (!tn) return;
    const pid = tk.k === "f" ? fPar(tk.id) : sFol(tn), keys = items.map(key);
    const sibs = sortItems([...kidsF(pid), ...kidsS(pid)]).filter(x => !keys.includes(key(x)));
    const moving = items.map(it => ({ ...it, ...getNode(it.k, it.id) })).filter(x => (x.k === "f" ? fPar(x.id) : sFol(x)) === pid);
    if (!moving.length) return moveItems(items, pid);
    const idx = sibs.findIndex(x => key(x) === target); sibs.splice(idx < 0 ? sibs.length : idx, 0, ...moving);
    const map = {}, prev = []; sibs.forEach((x, i) => { if ((x.order ?? -1) !== i) { prev.push({ k: x.k, id: x.id, order: x.order ?? 0 }); map[`${x.k}/${x.id}/order`] = i; } });
    if (!prev.length) return;
    await write(map); pushUndo(t("vlReorder"), () => { const m = {}; prev.forEach(p => m[`${p.k}/${p.id}/order`] = p.order); return write(m); }); render();
  }
  function folderSelect(sel, excl) {
    const out = [`<option value="">📚 ${esc(t("vlTitle"))}</option>`];
    const walk = (pid, d) => { if (d > 30) return; kidsF(pid).sort(byName).forEach(f => { if (excl && excl.has(f.id)) return; out.push(`<option value="${f.id}"${f.id === sel ? " selected" : ""}>${"  ".repeat(d)}📁 ${esc(f.name)}</option>`); walk(f.id, d + 1); }); };
    walk("", 1); return out.join("");
  }
  async function moveModal(items, mode = "move") {
    items = items.filter(it => getNode(it.k, it.id)); if (!items.length) return;
    const excl = new Set(); items.filter(x => x.k === "f").forEach(x => fDesc(x.id).forEach(d => excl.add(d)));
    const r = await openModal(`<h2>${esc(t("moveTo"))} (${items.length})</h2><select class="field w" id="vlMv" size="10" style="font-size:16px">${folderSelect(X.cur, excl)}</select>
      <label style="font-weight:600"><input type="checkbox" id="vlMvCp" ${mode === "copy" ? "checked" : ""}> ${esc(t("vlMoveCopy"))}</label>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlMvOk">${esc(t("ok"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#vlMvOk").onclick = () => done({ dest: m.querySelector("#vlMv").value, copy: m.querySelector("#vlMvCp").checked }); m.querySelector("#vlMv").ondblclick = () => m.querySelector("#vlMvOk").click(); } });
    if (!r) return;
    r.copy ? copyItems(items, r.dest) : moveItems(items, r.dest);
  }

  /* ======================= EVENTOS (una vez) ======================= */
  function wire() {
    const root = $("pVlib");
    $("vlBack").onclick = back; $("vlFwd").onclick = fwd; $("vlUp").onclick = up;
    $("vlTreeBtn").onclick = () => { X.drawer = !X.drawer; $("vlMain").classList.toggle("drawer", X.drawer); };
    $("vlNewF").onclick = () => newFolder(X.cur); $("vlNewS").onclick = () => newSet(X.cur);
    $("vlImp").onclick = () => $("vlFile").click();
    $("vlFile").onchange = async e => { const f = [...e.target.files]; e.target.value = ""; if (f.length) importFiles(f, X.cur); };
    $("vlSort").onchange = e => { X.sort = e.target.value; LSset("vlSort", X.sort); render(); };
    $("vlView").onclick = toggleView; $("vlUndo").onclick = undo; $("vlMore").onclick = e => { e.stopPropagation(); moreMenu(e.currentTarget); };
    $("vlQ").oninput = e => { X.q = e.target.value; X.sel.clear(); renderPath(); renderPane(); renderStatus(); };
    root.addEventListener("click", e => {
      if (e.target.closest("#vlMigB")) return migrate();
      if (e.target.closest("#vlMigX")) { LSset("vlMigHide", true); return renderBanner(); }
      if (e.target.closest("#vlSelEnd")) { X.selMode = false; X.sel.clear(); return refreshSel(); }
      const bk = e.target.closest("[data-bk]");
      if (bk) { const a = bk.dataset.bk, sel = selItems(); if (a === "copy") setClip("copy"); else if (a === "cut") setClip("cut"); else if (a === "move") moveModal(sel); else if (a === "del") trashItems(sel); return; }
      const tg = e.target.closest("[data-tog]"); if (tg) { e.stopPropagation(); const id = tg.dataset.tog; X.open.has(id) ? X.open.delete(id) : X.open.add(id); LSset("vlOpen", [...X.open]); return renderTree(); }
      const g = e.target.closest("[data-go]"); if (g && (e.target.closest("#vlTree") || e.target.closest("#vlPath"))) return go(g.dataset.go);
      if (ED) return;
      const it = e.target.closest("#vlPane [data-k]");
      if (it) { if (lp.fired) { lp.fired = false; return; } if (lp.touch && !X.selMode) { lp.touch = false; return openItem(it.dataset.k); } lp.touch = false; return clickItem(e, it.dataset.k); }
      if (e.target.closest("#vlPane") && !e.shiftKey && !e.ctrlKey && !e.metaKey) { X.sel.clear(); X.focus = null; refreshSel(); }
    });
    root.addEventListener("contextmenu", e => {
      if (ED || !e.target.closest("#vlPane")) return;
      e.preventDefault(); if (lp.fired && Date.now() - lp.at < 900) return;
      const it = e.target.closest("[data-k]"); ctxMenu(pointAnchor(e.clientX, e.clientY), it ? it.dataset.k : null);
    });
    /* pulsación larga (táctil) = menú contextual */
    root.addEventListener("pointerdown", e => {
      if (ED) return; lp.touch = e.pointerType === "touch"; lp.fired = false;
      if (!lp.touch || !e.target.closest("#vlPane")) return;
      lp.x = e.clientX; lp.y = e.clientY; clearTimeout(lp.timer);
      lp.timer = setTimeout(() => { lp.fired = true; lp.at = Date.now(); const it = document.elementFromPoint(lp.x, lp.y); const k = it && it.closest("[data-k]"); ctxMenu(pointAnchor(lp.x, lp.y), k ? k.dataset.k : null); if (navigator.vibrate) try { navigator.vibrate(20); } catch (x) {} }, 550);
    });
    ["pointerup", "pointercancel"].forEach(ev => root.addEventListener(ev, () => clearTimeout(lp.timer)));
    root.addEventListener("pointermove", e => { if (lp.timer && (Math.abs(e.clientX - lp.x) > 10 || Math.abs(e.clientY - lp.y) > 10)) clearTimeout(lp.timer); });
    /* arrastrar y soltar (ratón): mover; con Ctrl/Alt, copiar. Archivos del ordenador = importar */
    root.addEventListener("dragstart", e => {
      const it = e.target.closest && e.target.closest("#vlPane [data-k]"); if (!it || ED) return;
      if (!X.sel.has(it.dataset.k)) { X.sel.clear(); X.sel.add(it.dataset.k); X.anchor = it.dataset.k; refreshSel(); }
      X.drag = selItems(); e.dataTransfer.effectAllowed = "copyMove"; try { e.dataTransfer.setData("text/plain", "vlib:" + X.drag.length); } catch (x) {}
    });
    const clearDrop = () => root.querySelectorAll(".dropinto,.dropbefore").forEach(x => x.classList.remove("dropinto", "dropbefore"));
    root.addEventListener("dragover", e => {
      if (ED) return;
      const files = !X.drag && e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files");
      if (files && e.target.closest("#vlPane")) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; return; }
      if (!X.drag) return;
      const d = e.target.closest("[data-drop]"), it = e.target.closest("#vlPane [data-k]");
      clearDrop();
      if (d && !(X.drag.some(x => x.k === "f" && fDesc(x.id).has(d.dataset.drop)))) { e.preventDefault(); e.dataTransfer.dropEffect = e.ctrlKey || e.altKey || e.metaKey ? "copy" : "move"; d.classList.add("dropinto"); }
      else if (it && X.sort === "manual" && !X.q && !X.sel.has(it.dataset.k)) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; it.classList.add("dropbefore"); }
    });
    root.addEventListener("dragleave", e => { if (e.target.classList) e.target.classList.remove("dropinto", "dropbefore"); });
    root.addEventListener("drop", async e => {
      if (ED) return;
      if (!X.drag && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length && e.target.closest("#vlPane")) { e.preventDefault(); return importFiles([...e.dataTransfer.files], X.cur); }
      if (!X.drag) return; e.preventDefault(); clearDrop();
      const items = X.drag; X.drag = null;
      const d = e.target.closest("[data-drop]"), it = e.target.closest("#vlPane [data-k]");
      if (d) return (e.ctrlKey || e.altKey || e.metaKey) ? copyItems(items, d.dataset.drop) : moveItems(items, d.dataset.drop);
      if (it && X.sort === "manual") return reorder(items, it.dataset.k);
    });
    root.addEventListener("dragend", () => { X.drag = null; clearDrop(); });
    wireEd();
  }
  /* teclado del explorador y del editor */
  document.addEventListener("keydown", e => {
    if (!visibleNow() || $("modal").classList.contains("on") || document.querySelector(".ovl")) return;
    if ($("menu").classList.contains("on")) return;
    const inField = !!(e.target.closest && e.target.closest("input,textarea,select,[contenteditable]"));
    const mod = e.ctrlKey || e.metaKey, k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (ED) {
      if (mod && k === "z") { e.preventDefault(); commitPending(); e.shiftKey ? edRedo() : edUndo(); }
      else if (mod && k === "y") { e.preventDefault(); commitPending(); edRedo(); }
      return;
    }
    if (inField) return;
    if (e.altKey && k === "ArrowLeft") { e.preventDefault(); return back(); }
    if (e.altKey && k === "ArrowRight") { e.preventDefault(); return fwd(); }
    if (e.altKey && k === "ArrowUp") { e.preventDefault(); return up(); }
    if (mod && k === "a") { e.preventDefault(); return selectAll(); }
    if (mod && k === "c") { e.preventDefault(); return setClip("copy"); }
    if (mod && k === "x") { e.preventDefault(); return setClip("cut"); }
    if (mod && k === "v") { e.preventDefault(); const one = selItems(); return paste(one.length === 1 && one[0].k === "f" && e.shiftKey ? one[0].id : X.cur); }
    if (mod && k === "z") { e.preventDefault(); return undo(); }
    if (k === "F2") { const s = selItems(); if (s.length === 1) { e.preventDefault(); rename(s[0].k, s[0].id); } return; }
    if (k === "Delete") { const s = selItems(); if (s.length) { e.preventDefault(); trashItems(s); } return; }
    if (k === "Enter") { const s = X.focus && X.sel.has(X.focus) ? X.focus : X.sel.size === 1 ? [...X.sel][0] : null; if (s) { e.preventDefault(); openItem(s); } return; }
    if (k === "Backspace") { e.preventDefault(); return up(); }
    if (k === "Escape") { if (X.sel.size || X.clip) { X.sel.clear(); X.clip = null; X.selMode = false; refreshSel(); } return; }
    if (["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"].includes(k)) {
      if (!X.items.length) return; e.preventDefault();
      let cols = 1; if (X.view === "icons") { const els = [...$("vlPane").querySelectorAll("[data-k]")]; const top0 = els[0] && els[0].offsetTop; cols = Math.max(1, els.filter(x => x.offsetTop === top0).length); }
      const i0 = X.items.indexOf(X.focus); let i = i0 < 0 ? 0 : i0;
      if (i0 >= 0) i += k === "ArrowDown" ? cols : k === "ArrowUp" ? -cols : k === "ArrowRight" ? (X.view === "icons" ? 1 : 0) : k === "ArrowLeft" ? (X.view === "icons" ? -1 : 0) : 0;
      if (k === "Home") i = 0; if (k === "End") i = X.items.length - 1;
      i = Math.max(0, Math.min(X.items.length - 1, i)); const nk = X.items[i];
      if (e.shiftKey && X.anchor) { const a = X.items.indexOf(X.anchor), [p, q] = a < i ? [a, i] : [i, a]; X.sel.clear(); X.items.slice(p, q + 1).forEach(x => X.sel.add(x)); }
      else { X.sel.clear(); X.sel.add(nk); X.anchor = nk; }
      X.focus = nk; X.lastClick = { k: "", at: 0 }; refreshSel(); const el = $("vlPane").querySelector(`[data-k="${nk}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
    }
  });

  /* ======================= EDITOR DE SET ======================= */
  const normRow = r => ({ id: r.id || rid(), v: { ...(r.v || {}) }, a: { ...(r.a || {}) }, sy: { ...(r.sy || {}) }, img: r.img || "", imgM: !!r.imgM, ex: r.ex || null, pos: r.pos || 0 });
  const blankRow = () => normRow({});
  const rowEmpty = r => !Object.values(r.v).some(x => String(x || "").trim());
  const snap = () => JSON.stringify(ED.rows);
  function ensureBlank() { const l = ED.rows[ED.rows.length - 1]; if (!l || !rowEmpty(l)) ED.rows.push(blankRow()); }
  const autoSyl = s => s && window.Silabeo ? window.Silabeo.split(s).syl : "";
  function autoImg(r) {
    const s = S[ED.id]; if (!imgCol(s) || r.imgM) return false;
    const m = mainCol(s), w = m ? (r.v[m.id] || "").trim() : "", c = w ? V.imgsByKey(w) : [];
    const v = c.includes(r.img) ? r.img : (c[0] || ""); if (v !== (r.img || "")) { r.img = v; return true; } return false;
  }
  async function openEd(id, { push = true } = {}) {
    const s = S[id]; if (!s) return;
    if (ED) await closeEd(true);
    ED = { id, rows: [], hist: [], fut: [], pre: null, timer: null, sel: new Set(), last: null, loading: true };
    X.cur = sFol(s); X.sel.clear(); X.q = ""; expandTo(X.cur); render(); if (push) V.navPush();
    $("vlEd").innerHTML = `<p class="muted">${esc(t("loading"))}</p>`;
    const cards = await B.get(P("vlib/c/" + id)) || {};
    if (!ED || ED.id !== id) return;
    ED.rows = Object.entries(cards).map(([cid, c]) => normRow({ ...c, id: cid })).sort((a, b) => (a.pos || 0) - (b.pos || 0));
    ED.loading = false; ensureBlank();
    let ch = false; ED.rows.forEach(r => { if (r.img && !V.hasImg(r.img)) { r.img = ""; r.imgM = false; ch = true; } if (autoImg(r)) ch = true; });
    buildEd(); window.scrollTo(0, 0); if (ch) scheduleSave();
  }
  async function closeEd(silent) {
    if (!ED) return; commitPending(); if (ED.timer) await saveNow();
    ED = null; render(); if (!silent) V.navPush();
  }
  const tb = () => $("vlEd").querySelector("tbody");
  function setSave(cls, txt) { const e = $("vlSave"); if (e) { e.className = "vlsave " + cls; e.textContent = txt; } }
  function buildEd() {
    if (!ED) return; const s = S[ED.id]; if (!s) return;
    $("vlEd").innerHTML = `
      <div class="edtop"><button class="btn small" id="vlEdBack">← ${esc(t("back"))}</button><span class="sp"></span><span id="vlSave" class="vlsave"></span></div>
      <div class="row"><span class="edname" id="vlEdName" title="${esc(t("rename"))}"></span><span class="muted" id="vlEdMeta" style="font-size:14px"></span></div>
      <div class="row" style="margin:2px 0 6px">
        <button class="btn acc" id="vlEdFc">🃏 ${esc(t("vlFc"))}</button>
        <button class="btn" id="vlEdPub"></button>
        <button class="btn" id="vlEdFcCfg">⚙ ${esc(t("vlFcCfg"))}</button>
        <button class="btn" id="vlEdCols">▥ ${esc(t("vlCols"))}</button>
      </div>
      <div class="row">
        <button class="btn icon" id="vlEdUndo" title="Ctrl+Z">↶</button><button class="btn icon" id="vlEdRedo" title="Ctrl+Y">↷</button>
        <button class="btn small acc" id="vlEdPaste">${esc(t("massPaste"))}</button>
        <button class="btn small" id="vlEdImp">${esc(t("importBtn"))}</button><input type="file" id="vlEdFile" accept=".csv,.tsv,.txt,.xlsx,.xls,.json" hidden>
        <button class="btn small" id="vlEdExp">${esc(t("exportBtn"))}</button>
        <span class="sp"></span>
        <label class="muted" style="font-size:14px">🔊 <select class="field" id="vlEdRate" style="padding:4px 6px;font-size:14px"><option value="1">${esc(t("rateNormal"))}</option><option value="0.7">${esc(t("rateSlow"))}</option></select></label>
      </div>
      <div class="selbar" id="vlEdSel"><b id="vlEdSelN"></b><span class="sp"></span><button class="btn small" id="vlEdSelCp">⧉ ${esc(t("vlCardsCopy"))}</button><button class="btn small" id="vlEdSelMv">➜ ${esc(t("vlCardsMove"))}</button><button class="btn small bad" id="vlEdSelDel">🗑 ${esc(t("delete"))}</button><button class="btn small" id="vlEdSelX">✕</button></div>
      <div class="twrap"><table class="ed vltab"><thead></thead><tbody></tbody></table></div>
      <div class="row" style="margin-top:10px"><button class="btn acc" id="vlEdSave">${esc(t("saveNow"))}</button></div>
      <p class="muted" style="font-size:13px">${esc(t("vlEdHelp"))}</p>`;
    $("vlEdRate").value = String(LSget("vdmRate", 1));
    renderEdHead(); renderRows();
  }
  function renderEdHead() {
    if (!ED || !$("vlEdName")) return; const s = S[ED.id]; if (!s) return;
    $("vlEdName").textContent = s.name + " ✏";
    const fp = fPath(sFol(s)).map(p => p.name).join(" › ");
    $("vlEdMeta").textContent = [fp ? "📁 " + fp : "📚 " + t("vlTitle"), t("vlNCards", { n: ED.rows.filter(r => !rowEmpty(r)).length }), langsOf(s)].join(" · ");
    $("vlEdPub").textContent = s.pub ? "▦ " + t("vlPubQR", { code: s.pub }) : "🔗 " + t("vlPublish");
    renderPath();
  }
  function headHTML() {
    const s = S[ED.id];
    return `<tr><th></th><th class="c-chk"><input type="checkbox" id="vlSelAll" aria-label="${esc(t("selAllTitle"))}"></th><th>#</th>` +
      colsOf(s).map(c => c.type === "img" ? `<th class="c-img">🖼</th>` : `<th>${esc(c.label)} <small class="muted">${esc((c.lang || "").toUpperCase())}</small></th>${c.syl ? `<th class="c-syl">${esc(t("vlSyl"))}</th>` : ""}`).join("") + `<th></th></tr>`;
  }
  function imgCell(r) {
    return r.img && V.hasImg(r.img) ? `<button class="imgbtn has" data-pick="1" title="${esc(t("vlColImg"))}"><img data-img="${r.img}" alt=""></button>`
      : r.imgM ? `<button class="imgbtn off" data-pick="1" title="${esc(t("imgOff"))}">🚫</button>`                     // 14.0: «sin imagen» a propósito
      : `<button class="imgbtn" data-pick="1" title="${esc(t("noImage"))}">＋</button>`;
  }
  function rowHTML(r, i) {
    const s = S[ED.id], blank = rowEmpty(r), sel = ED.sel.has(r.id);
    let h = `<tr data-id="${r.id}" class="${blank ? "blank" : ""}${sel ? " selrow" : ""}"><td class="drag" ${blank ? "" : 'data-drag="1"'}>${blank ? "" : "⋮⋮"}</td>
      <td class="c-chk"><input type="checkbox" data-sel="1" ${blank ? "disabled" : ""}${sel ? " checked" : ""} aria-label="${esc(t("selRow"))}"></td><td class="c-num">${blank ? "" : i + 1}</td>`;
    for (const c of colsOf(s)) {
      if (c.type === "img") { h += `<td class="c-img">${imgCell(r)}</td>`; continue; }
      const art = !c.art ? "" : c.lang === "es" ? `<select data-a="${esc(c.id)}" class="vlart">${ES_ARTS.map(a => `<option value="${a}"${a === (r.a[c.id] || "") ? " selected" : ""}>${a || "—"}</option>`).join("")}</select>`
        : `<input data-a="${esc(c.id)}" class="vlart" value="${esc(r.a[c.id] || "")}" placeholder="${esc(t("vlArtPh"))}" autocomplete="off" spellcheck="false">`;
      h += `<td class="c-t"><div class="vlcell">${art}<input data-v="${esc(c.id)}" value="${esc(r.v[c.id] || "")}" autocomplete="off" spellcheck="false"${c.lang ? ` lang="${esc(c.lang)}"` : ""}></div></td>`;
      if (c.syl) h += `<td class="c-syl"><input data-sy="${esc(c.id)}" value="${esc(r.sy[c.id] || "")}" placeholder="${esc(autoSyl(r.v[c.id]))}" autocomplete="off" spellcheck="false"></td>`;
    }
    return h + `<td class="act"><button data-say="1" title="${esc(t("listen"))}">🔊</button><button data-dup="1" title="${esc(t("dupRow"))}">⧉</button><button data-del="1" title="${esc(t("deleteRow"))}">🗑</button></td></tr>`;
  }
  function renderRows() {
    if (!ED || !$("vlEd").querySelector("table")) return;
    const T = $("vlEd").querySelector("table");
    T.querySelector("thead").innerHTML = headHTML();
    let i = 0; tb().innerHTML = ED.rows.map(r => rowHTML(r, rowEmpty(r) ? i : i++)).join("");
    V.hydrate(T); refreshEdSel(); refreshUndoBtns();
  }
  const rowOf = el => { const tr = el.closest("tr[data-id]"); return tr && ED ? ED.rows.find(r => r.id === tr.dataset.id) : null; };
  function refreshEdSel() {
    if (!ED) return; for (const id of [...ED.sel]) if (!ED.rows.find(r => r.id === id && !rowEmpty(r))) ED.sel.delete(id);
    $("vlEdSel").classList.toggle("on", ED.sel.size > 0); $("vlEdSelN").textContent = t("vlNSelCards", { n: ED.sel.size });
    const all = $("vlSelAll"), n = ED.rows.filter(r => !rowEmpty(r)).length; if (all) { all.checked = n > 0 && ED.sel.size === n; all.indeterminate = ED.sel.size > 0 && ED.sel.size < n; }
  }
  function refreshUndoBtns() { if (!$("vlEdUndo")) return; $("vlEdUndo").disabled = !ED.hist.length && ED.pre == null; $("vlEdRedo").disabled = !ED.fut.length; }
  function pushHist(sn) { ED.hist.push(sn ?? snap()); if (ED.hist.length > 100) ED.hist.shift(); ED.fut = []; refreshUndoBtns(); }
  function commitPending() { if (ED && ED.pre != null) { if (snap() !== ED.pre) pushHist(ED.pre); ED.pre = null; } }
  function edUndo() { if (!ED) return; commitPending(); if (!ED.hist.length) return; ED.fut.push(snap()); ED.rows = JSON.parse(ED.hist.pop()); afterStructural(); }
  function edRedo() { if (!ED) return; commitPending(); if (!ED.fut.length) return; ED.hist.push(snap()); ED.rows = JSON.parse(ED.fut.pop()); afterStructural(); }
  function afterStructural() { ensureBlank(); renderRows(); renderEdHead(); scheduleSave(); }
  function scheduleSave() { if (!ED) return; setSave("wait", t("saving")); clearTimeout(ED.timer); ED.timer = setTimeout(saveNow, 600); }
  async function saveNow() {
    if (!ED || ED.loading) return; clearTimeout(ED.timer); ED.timer = null;
    const id = ED.id, s = S[id]; if (!s) return;
    const ids = new Set(colsOf(s).map(c => c.id)), obj = {}; let n = 0;
    ED.rows.forEach(r => {
      if (rowEmpty(r)) return; const c = { pos: n };
      const pick = o => { const out = {}; for (const [k, x] of Object.entries(o || {})) if (ids.has(k) && String(x ?? "").trim()) out[k] = String(x).trim(); return out; };
      const v = pick(r.v), a = pick(r.a), sy = pick(r.sy);
      if (Object.keys(v).length) c.v = v; if (Object.keys(a).length) c.a = a; if (Object.keys(sy).length) c.sy = sy;
      if (r.img) c.img = r.img; if (r.imgM) c.imgM = true; if (r.ex) c.ex = r.ex;                  // 14.0: imgM se guarda también sin imagen («sin imagen»)
      obj[r.id] = c; n++;
    });
    try {
      await B.set(P("vlib/c/" + id), Object.keys(obj).length ? obj : null);
      await write({ [`s/${id}/n`]: n, [`s/${id}/updatedAt`]: B.now() });
      if (ED && ED.id === id) setSave("ok", t("saved"));
    } catch (e) { console.error(e); setSave("bad", t("saveError")); }
  }
  async function flush() { if (ED) { commitPending(); if (ED.timer) await saveNow(); } }
  window.addEventListener("pagehide", () => { if (ED && ED.timer) saveNow(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && ED && ED.timer) saveNow(); });

  function wireEd() {
    const ed = $("vlEd");
    ed.addEventListener("click", async e => {
      if (!ED || ED.loading) return;
      const id = e.target.id || (e.target.closest("button") || {}).id;
      if (id === "vlEdBack") return closeEd();
      if (e.target.closest("#vlEdName")) return rename("s", ED.id);
      if (id === "vlEdFc") { await flush(); return openFc(ED.id); }
      if (id === "vlEdPub") { await flush(); return qrSet(ED.id); }
      if (id === "vlEdFcCfg") return fcCfgModal(ED.id);
      if (id === "vlEdCols") return colsModal(ED.id);
      if (id === "vlEdUndo") return edUndo();
      if (id === "vlEdRedo") return edRedo();
      if (id === "vlEdPaste") return pasteModal();
      if (id === "vlEdImp") return $("vlEdFile").click();
      if (id === "vlEdExp") { await flush(); return exportModal([ED.id]); }
      if (id === "vlEdSave") { commitPending(); return saveNow(); }
      if (id === "vlEdSelX") { ED.sel.clear(); renderRows(); return; }
      if (id === "vlEdSelDel") return delRows([...ED.sel]);
      if (id === "vlEdSelCp") return cardsToSet([...ED.sel], false);
      if (id === "vlEdSelMv") return cardsToSet([...ED.sel], true);
      const r = rowOf(e.target); if (!r) return;
      if (e.target.closest("[data-pick]")) return pickImg(r);
      if (e.target.closest("[data-say]")) { const s = S[ED.id], m = mainCol(s); return m && speakLang(((r.a[m.id] ? r.a[m.id] + " " : "") + (r.v[m.id] || "")).trim(), m.lang); }
      if (e.target.closest("[data-dup]")) { if (rowEmpty(r)) return; commitPending(); pushHist(); const c = normRow(JSON.parse(JSON.stringify(r))); c.id = rid(); ED.rows.splice(ED.rows.indexOf(r) + 1, 0, c); return afterStructural(); }
      if (e.target.closest("[data-del]")) { if (rowEmpty(r)) return; return delRows([r.id]); }
      const ck = e.target.closest("[data-sel]");
      if (ck) {
        if (e.shiftKey && ED.last) { const list = ED.rows.filter(x => !rowEmpty(x)).map(x => x.id), a = list.indexOf(ED.last), b = list.indexOf(r.id); if (a >= 0 && b >= 0) { const [p, q] = a < b ? [a, b] : [b, a]; list.slice(p, q + 1).forEach(x => ED.sel.add(x)); } }
        else ck.checked ? ED.sel.add(r.id) : ED.sel.delete(r.id);
        ED.last = r.id; renderRows();
      }
    });
    ed.addEventListener("change", e => {
      if (!ED) return;
      if (e.target.id === "vlSelAll") { ED.rows.forEach(r => { if (!rowEmpty(r)) e.target.checked ? ED.sel.add(r.id) : ED.sel.delete(r.id); }); return renderRows(); }
      if (e.target.id === "vlEdRate") return LSset("vdmRate", +e.target.value);
      if (e.target.id === "vlEdFile") { const f = [...e.target.files]; e.target.value = ""; if (f.length) importIntoSet(f[0]); return; }
      if (e.target.dataset.a !== undefined) { const r = rowOf(e.target); if (r) { r.a[e.target.dataset.a] = e.target.value; scheduleSave(); } }
      commitPending(); refreshUndoBtns();
    });
    ed.addEventListener("focusin", e => { if (ED && (e.target.dataset.v || e.target.dataset.a || e.target.dataset.sy) && ED.pre == null) ED.pre = snap(); });
    ed.addEventListener("focusout", e => { if (ED && (e.target.dataset.v || e.target.dataset.a || e.target.dataset.sy) && ED.timer) saveNow(); });
    ed.addEventListener("input", e => {
      if (!ED) return; const d = e.target.dataset; if (!d.v && !d.a && !d.sy) return;
      const r = rowOf(e.target); if (!r) return; const tr = e.target.closest("tr");
      if (d.a) r.a[d.a] = e.target.value;
      if (d.sy) r.sy[d.sy] = e.target.value;
      if (d.v) {
        const wasBlank = rowEmpty(r); r.v[d.v] = e.target.value;
        const syl = tr.querySelector(`[data-sy="${CSS.escape(d.v)}"]`); if (syl) syl.placeholder = autoSyl(e.target.value);
        if (autoImg(r)) { const c = tr.querySelector("td.c-img"); if (c) { c.innerHTML = imgCell(r); V.hydrate(c); } }
        const blank = rowEmpty(r);
        if (blank !== wasBlank) {
          tr.classList.toggle("blank", blank);
          if (!blank && ED.rows[ED.rows.length - 1] === r) {
            const n = ED.rows.filter(x => !rowEmpty(x)).length, nb = blankRow(); ED.rows.push(nb); tb().insertAdjacentHTML("beforeend", rowHTML(nb, n));
            const dg = tr.querySelector(".drag"); dg.dataset.drag = "1"; dg.textContent = "⋮⋮"; tr.querySelector(".c-num").textContent = n; const ck = tr.querySelector("[data-sel]"); if (ck) ck.disabled = false;
          }
        }
      }
      refreshUndoBtns(); scheduleSave();
    });
    /* reordenar filas arrastrando ⋮⋮ (ratón y dedo) */
    let dr = null;
    ed.addEventListener("pointerdown", e => {
      const h = e.target.closest("[data-drag]"); if (!h || !ED) return;
      e.preventDefault(); commitPending(); const tr = h.closest("tr"); dr = { tr, start: snap() }; tr.classList.add("dragging");
      try { h.setPointerCapture(e.pointerId); } catch (x) {}
    });
    ed.addEventListener("pointermove", e => {
      if (!dr) return; const el = document.elementFromPoint(e.clientX, e.clientY), over = el && el.closest("tbody tr[data-id]");
      if (!over || over === dr.tr || over.classList.contains("blank")) return;
      const r = over.getBoundingClientRect(); over.parentNode.insertBefore(dr.tr, e.clientY < r.top + r.height / 2 ? over : over.nextSibling);
    });
    const end = () => {
      if (!dr) return; dr.tr.classList.remove("dragging");
      const order = [...tb().querySelectorAll("tr[data-id]")].map(x => x.dataset.id), old = dr.start; dr = null;
      const rows = order.map(id => ED.rows.find(r => r.id === id)).filter(Boolean);
      if (JSON.stringify(rows.map(r => r.id)) === JSON.stringify(ED.rows.map(r => r.id))) return;
      pushHist(old); ED.rows = [...rows.filter(r => !rowEmpty(r)), ...rows.filter(r => rowEmpty(r))]; afterStructural();
    };
    ed.addEventListener("pointerup", end); ed.addEventListener("pointercancel", end);
  }
  async function delRows(ids) {
    if (!ids.length) return; commitPending(); pushHist();
    ED.rows = ED.rows.filter(r => !ids.includes(r.id)); ids.forEach(i => ED.sel.delete(i)); afterStructural();
    toast(t("vlCardsDeleted", { n: ids.length }) + " · Ctrl+Z");
  }
  async function pickImg(r) {
    commitPending();
    const s = S[ED.id], m = mainCol(s), word = m ? (r.v[m.id] || "").trim() : "", cand = word ? V.imgsByKey(word) : [], all = V.imgs();
    const btn = id => `<button data-id="${id}" class="${id === r.img ? "on" : ""}"><img data-img="${id}" alt="">${esc((all[id] || {}).name || "")}</button>`;
    const act = await openModal(`<h2>${esc(t("imageFor", { w: word || "—" }))}</h2>
      <div class="row"><button class="btn small acc" id="kUp">⬆ ${esc(t("uploadNew"))}</button>${r.img ? `<button class="btn small" id="kFr">✂ ${esc(t("frTitle"))}</button><button class="btn small" id="kNone">${esc(t("removeImg"))}</button><button class="btn small bad" id="kDel">🗑 ${esc(t("imgDelBtn"))}</button>` : ""}${r.imgM ? `<button class="btn small" id="kAuto">↺ ${esc(t("autoImg"))}</button>` : ""}<input type="file" id="kFile" accept="image/*" hidden></div>
      ${r.img ? `<p class="muted" style="font-size:13px;margin:2px 0 0">${esc(t("imgNoneVsDel"))}</p>` : ""}
      ${cand.length ? `<label>${esc(t("matches"))}</label><div class="pick">${cand.map(btn).join("")}</div>` : `<p class="muted">${esc(t("noMatchImg"))}</p>`}
      <label>${esc(t("searchLibrary"))}</label><input class="field w" id="kQ" type="search" placeholder="${esc(t("imgSearchPh"))}"><div class="pick" id="kAll"></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { wide: true, onOpen: (mm, done) => {
        V.hydrate(mm); const q = mm.querySelector("#kQ"), box = mm.querySelector("#kAll"); q.focus();
        q.oninput = () => { const nq = norm(q.value); if (!nq) { box.innerHTML = ""; return; } const l = Object.keys(all).filter(id => norm(all[id].name).includes(nq)).slice(0, 60); box.innerHTML = l.length ? l.map(btn).join("") : `<p class="muted">${esc(t("noMatches"))}</p>`; V.hydrate(box); };
        mm.addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b) done({ img: b.dataset.id }); });
        mm.querySelector("#kUp").onclick = () => mm.querySelector("#kFile").click();
        mm.querySelector("#kFile").onchange = e => done({ upload: [...e.target.files] });
        const kn = mm.querySelector("#kNone"); if (kn) kn.onclick = () => done({ img: "" });
        const kf = mm.querySelector("#kFr"); if (kf) kf.onclick = () => done({ frame: true });
        const ka = mm.querySelector("#kAuto"); if (ka) ka.onclick = () => done({ auto: true });
        const kd = mm.querySelector("#kDel"); if (kd) kd.onclick = () => done({ del: true });
      } });
    if (!act || !ED) return;
    if (act.frame) { if (await V.reframeImg(r.img)) renderRows(); return; }                       // 13.0
    if (act.del) { await saveNow(); await V.deleteImgs([r.img]); return; }                          // 14.0: borrar de la biblioteca de imágenes (y de todas las fichas)
    let img = act.img;
    if (act.upload) { const ids = await V.uploadFlow(act.upload, { forName: word || t("vlColImg") }); if (!ids.length) return; img = ids[0]; }
    pushHist();
    if (act.auto) { r.imgM = false; r.img = ""; autoImg(r); } else { r.img = img || ""; r.imgM = true; }      // 14.0: «Quitar imagen» = sin imagen a propósito (la automática ya no la rellena)
    renderRows(); scheduleSave();
  }
  async function cardsToSet(ids, move) {
    commitPending(); await saveNow();
    const others = Object.entries(S).filter(([id]) => id !== ED.id).map(([id, s]) => ({ id, ...s })).sort(byName);
    if (!others.length) return toast(t("vlNoOtherSet"), true);
    const r = await openModal(`<h2>${esc(t(move ? "vlCardsMove" : "vlCardsCopy"))} (${ids.length})</h2><select class="field w" id="vlTo" size="10" style="font-size:16px">${others.map(s => `<option value="${s.id}">${esc(pathText({ k: "s", id: s.id, ...s }))} › ${esc(s.name)}</option>`).join("")}</select>
      <p class="muted" style="font-size:13px">${esc(t("vlCardsMapHelp"))}</p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlToOk">${esc(t("ok"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#vlTo").selectedIndex = 0; m.querySelector("#vlToOk").onclick = () => done(m.querySelector("#vlTo").value); } });
    if (!r || !ED) return;
    const src = S[ED.id], dst = S[r]; if (!dst) return;
    const cmap = mapCols(colsOf(src), colsOf(dst)), cur = await B.get(P("vlib/c/" + r)) || {}; let pos = Object.keys(cur).length; const add = {};
    ED.rows.filter(x => ids.includes(x.id)).forEach(x => { const c = { pos: pos++ }, v = {}, a = {}, sy = {};
      for (const [from, to] of Object.entries(cmap)) { if (x.v[from]) v[to] = x.v[from]; if (x.a[from]) a[to] = x.a[from]; if (x.sy[from]) sy[to] = x.sy[from]; }
      if (!Object.keys(v).length) return; c.v = v; if (Object.keys(a).length) c.a = a; if (Object.keys(sy).length) c.sy = sy; if (x.img && imgCol(dst)) { c.img = x.img; if (x.imgM) c.imgM = true; } else if (x.imgM && !x.img && imgCol(dst)) c.imgM = true; if (x.ex) c.ex = x.ex;
      add[move && !cur[x.id] ? x.id : rid()] = c; });
    const n = Object.keys(add).length; if (!n) return toast(t("vlCardsNoMatch"), true);
    await B.update(P("vlib/c/" + r), add); await write({ [`s/${r}/n`]: (dst.n || 0) + n, [`s/${r}/updatedAt`]: B.now() });
    if (move) { pushHist(); ED.rows = ED.rows.filter(x => !ids.includes(x.id)); ED.sel.clear(); afterStructural(); }
    else { ED.sel.clear(); renderRows(); }
    toast(t(move ? "vlCardsMoved" : "vlCardsCopied", { n, name: dst.name }));
  }
  function mapCols(from, to) {              // id igual → idioma igual → nombre igual
    const out = {}, used = new Set();
    const tt = to.filter(c => c.type !== "img");
    for (const c of from.filter(c => c.type !== "img")) {
      const m = tt.find(d => !used.has(d.id) && d.id === c.id) || tt.find(d => !used.has(d.id) && c.lang && d.lang === c.lang) || tt.find(d => !used.has(d.id) && norm(d.label) === norm(c.label));
      if (m) { out[c.id] = m.id; used.add(m.id); }
    }
    return out;
  }
  function pasteModal() {
    commitPending(); const s = S[ED.id], tc = textCols(s);
    let parsed = [];
    openModal(`<h2>${esc(t("massPaste"))}</h2><p class="muted" style="font-size:14px">${esc(t("vlPasteHelp", { cols: tc.map(c => c.label).join(" ; ") }))}</p>
      <textarea class="field" id="vlPT" spellcheck="false" placeholder="perro;koer&#10;la casa;maja"></textarea>
      <label style="font-weight:600"><input type="checkbox" id="vlPSkip" checked> ${esc(t("pasteSkipDup"))}</label>
      <div class="msg" id="vlPSum"></div><div class="prev" id="vlPPrev"></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlPOk" disabled></button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => {
        const ta = m.querySelector("#vlPT"); ta.focus();
        const m0 = mainCol(s), have = new Set(ED.rows.map(r => norm(r.v[m0.id] || "")).filter(Boolean));
        const upd = () => {
          const skip = m.querySelector("#vlPSkip").checked, seen = new Set();
          parsed = ta.value.split(/\r?\n/).filter(l => l.trim()).map(l => {
            const cells = (l.includes("\t") ? l.split("\t") : l.split(";")).map(x => x.trim()), r = blankRow();
            tc.forEach((c, i) => { let v = cells[i] || ""; if (c.art && c.lang === "es") { const mm = v.match(/^(el|la|los|las)\s+(.+)$/i); if (mm) { r.a[c.id] = mm[1].toLowerCase(); v = mm[2]; } } if (v) r.v[c.id] = v; });
            const k = norm(r.v[m0.id] || ""); r._dup = !!k && (have.has(k) || seen.has(k)); if (k) seen.add(k); return r; }).filter(r => !rowEmpty(r));
          const add = parsed.filter(r => !(skip && r._dup));
          m.querySelector("#vlPSum").textContent = parsed.length ? t("vlPasteSum", { add: add.length, dup: parsed.filter(r => r._dup).length }) : "";
          m.querySelector("#vlPPrev").innerHTML = parsed.length ? `<table><tr>${tc.map(c => `<th>${esc(c.label)}</th>`).join("")}</tr>${parsed.slice(0, 80).map(r => `<tr class="${r._dup ? (skip ? "skip" : "dupe") : ""}">${tc.map(c => `<td>${esc(((r.a[c.id] ? r.a[c.id] + " " : "") + (r.v[c.id] || "")))}</td>`).join("")}</tr>`).join("")}</table>` : "";
          const ok = m.querySelector("#vlPOk"); ok.disabled = !add.length; ok.textContent = t("vlPasteAdd", { n: add.length });
        };
        m.addEventListener("input", upd); m.addEventListener("change", upd); upd();
        m.querySelector("#vlPOk").onclick = () => {
          const skip = m.querySelector("#vlPSkip").checked, add = parsed.filter(r => !(skip && r._dup)); if (!add.length) return;
          pushHist(); ED.rows = ED.rows.filter(r => !rowEmpty(r)); add.forEach(r => { delete r._dup; autoImg(r); ED.rows.push(r); }); afterStructural(); done(true); toast(t("pastedOk", { n: add.length }));
        };
      } });
  }

  /* ======================= COLUMNAS Y AJUSTES DE FLASHCARDS ======================= */
  async function colsModal(id) {
    const s = S[id]; if (!s) return; if (ED && ED.id === id) { commitPending(); await saveNow(); }
    let W = colsOf(s).map(c => ({ ...c }));
    const langOpts = sel => LANGS.map(l => `<option value="${l}"${l === (sel || "") ? " selected" : ""}>${esc(langName(l))}</option>`).join("");
    const draw = m => {
      m.querySelector("#vlCL").innerHTML = W.map((c, i) => `<div class="vlcolrow" data-i="${i}">
        <button class="btn icon" data-up="${i}" ${i ? "" : "disabled"}>▲</button><button class="btn icon" data-dn="${i}" ${i < W.length - 1 ? "" : "disabled"}>▼</button>
        ${c.type === "img" ? `<span class="vlcimg">🖼 ${esc(t("vlColImg"))}</span>` : `<input class="field" data-lb="${i}" value="${esc(c.label || "")}" maxlength="30" placeholder="${esc(t("vlColLabel"))}">
        <select class="field" data-lg="${i}">${langOpts(c.lang)}</select>
        <label><input type="checkbox" data-art="${i}" ${c.art ? "checked" : ""}> ${esc(t("vlColArt"))}</label>
        ${c.lang === "es" ? `<label><input type="checkbox" data-sy="${i}" ${c.syl ? "checked" : ""}> ${esc(t("vlSyl"))}</label>` : ""}`}
        <span class="sp"></span><button class="btn icon" data-rm="${i}" title="${esc(t("delete"))}">✕</button></div>`).join("");
      m.querySelector("#vlCAdd").disabled = W.length >= MAXC; m.querySelector("#vlCAddI").disabled = W.length >= MAXC || W.some(c => c.type === "img");
      m.querySelector("#vlCN").textContent = t("vlColsN", { n: W.length, max: MAXC });
    };
    const r = await openModal(`<h2>▥ ${esc(t("vlCols"))}: ${esc(s.name)}</h2><p class="muted" style="font-size:14px">${esc(t("vlColsHelp"))}</p>
      <div id="vlCL"></div><div class="row"><button class="btn small" id="vlCAdd">＋ ${esc(t("vlColAdd"))}</button><button class="btn small" id="vlCAddI">＋ 🖼 ${esc(t("vlColImg"))}</button><span class="sp"></span><span class="muted" id="vlCN"></span></div>
      <p class="msg bad" id="vlCErr"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlCOk">${esc(t("save"))}</button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => {
        draw(m);
        m.addEventListener("input", e => { const i = e.target.dataset.lb; if (i != null) W[i].label = e.target.value; });
        m.addEventListener("change", e => { const d = e.target.dataset;
          if (d.lg != null) { const c = W[d.lg], old = c.lang; c.lang = e.target.value; if (!c.label || c.label === (old ? t("vlLang_" + old) : t("vlColText"))) c.label = c.lang ? t("vlLang_" + c.lang) : t("vlColText"); if (c.lang !== "es") c.syl = false; draw(m); }
          if (d.art != null) W[d.art].art = e.target.checked; if (d.sy != null) W[d.sy].syl = e.target.checked; });
        m.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
          if (d.up != null) { const i = +d.up; [W[i - 1], W[i]] = [W[i], W[i - 1]]; draw(m); }
          if (d.dn != null) { const i = +d.dn; [W[i + 1], W[i]] = [W[i], W[i + 1]]; draw(m); }
          if (d.rm != null) { W.splice(+d.rm, 1); draw(m); }
          if (b.id === "vlCAdd" && W.length < MAXC) { const used = new Set(W.map(c => c.lang)); const l = ["es", "et", "en", "ru", "fr", "de"].find(x => !used.has(x)) || ""; const c = mkCol(l); if (W.some(x => x.id === c.id)) c.id = "c" + rid().slice(-6); W.push(c); draw(m); }
          if (b.id === "vlCAddI" && W.length < MAXC && !W.some(c => c.type === "img")) { W.unshift(imgColDef()); draw(m); }
          if (b.id === "vlCOk") {
            const err = m.querySelector("#vlCErr");
            if (!W.some(c => c.type !== "img")) return err.textContent = t("vlNeedText");
            if (W.some(c => c.type !== "img" && !String(c.label || "").trim())) return err.textContent = t("vlColNeedLabel");
            done(W.map(c => { const o = { id: c.id, type: c.type || "text", label: String(c.label || "").trim() || t("vlColImg") }; if (c.type !== "img") { o.lang = c.lang || ""; if (c.art) o.art = true; if (c.syl && c.lang === "es") o.syl = true; } return o; }));
          } });
      } });
    if (!r) return;
    const gone = colsOf(s).filter(c => !r.some(x => x.id === c.id));
    if (gone.length && !await confirmBox(t("vlColsGoneQ", { cols: gone.map(c => c.label).join(", ") }), t("save"))) return;
    const f = fcOf(s), ids = new Set(r.map(c => c.id)), had = new Set(colsOf(s).map(c => c.id));
    const fc = { front: f.front.filter(i => ids.has(i)), back: f.back.filter(i => ids.has(i)), audio: f.audio.filter(i => r.some(c => c.id === i && c.type !== "img" && c.lang)), shuf: f.shuf };
    r.filter(c => !had.has(c.id)).forEach(c => (c.type === "img" ? fc.front : fc.back).push(c.id));
    if (!fc.front.length && !fc.back.length && !fc.audio.length) Object.assign(fc, defFc(r), { audio: [] });
    await write({ [`s/${id}/cols`]: r, [`s/${id}/fc`]: fc, [`s/${id}/updatedAt`]: B.now() });
    if (ED && ED.id === id) { ED.rows.forEach(autoImg); buildEd(); await saveNow(); }
    toast(t("savedOk"));
  }
  async function fcCfgModal(id) {
    const s = S[id]; if (!s) return; const f = fcOf(s), cols = colsOf(s);
    const r = await openModal(`<h2>⚙ ${esc(t("vlFcCfg"))}: ${esc(s.name)}</h2><p class="muted" style="font-size:14px">${esc(t("vlFcCfgHelp"))}</p>
      ${sidesHTML(cols, f)}
      <label>${esc(t("fcOrder"))}</label><label class="fcopt"><input type="radio" name="vlOrd" value="0" ${f.shuf ? "" : "checked"}> ${esc(t("vlFcOrderSet"))}</label><label class="fcopt"><input type="radio" name="vlOrd" value="1" ${f.shuf ? "checked" : ""}> ${esc(t("fcOrderShuf"))}</label>
      <p class="msg bad" id="vlFErr"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlFOk">${esc(t("save"))}</button></div>`,
      { wide: true, onOpen: (m, done) => {
        sidesWire(m);
        m.querySelector("#vlFOk").onclick = () => { const sd = sidesRead(m);
          if (!sd.front.length && !sd.audio.length) return m.querySelector("#vlFErr").textContent = t("vlFcNeedFront");
          done({ ...sd, shuf: m.querySelector('[name="vlOrd"]:checked').value === "1" }); };
      } });
    if (!r) return;
    await write({ [`s/${id}/fc`]: r, [`s/${id}/updatedAt`]: B.now() }); toast(t("savedOk"));
    if (S[id].pub) publish(id, { quiet: true });
  }

  /* ======================= FLASHCARDS (visor a pantalla completa) ======================= */
  async function buildDeck(id) {
    const s = S[id]; if (ED && ED.id === id) await flush();
    const cards = V.cardList(await B.get(P("vlib/c/" + id))), f = fcOf(s), use = new Set([...f.front, ...f.back, ...f.audio]);
    const cols = colsOf(s).filter(c => use.has(c.id)).map(c => { const o = { id: c.id, type: c.type || "text", label: c.label || "" }; if (c.lang) o.lang = c.lang; return o; });
    const out = [], ids = new Set();
    for (const c of cards) {
      const tx = {}; for (const col of cols) if (col.type !== "img") { const v = ((c.a && c.a[col.id]) ? c.a[col.id] + " " : "") + ((c.v && c.v[col.id]) || ""); if (v.trim()) tx[col.id] = v.trim(); }
      if (!Object.keys(tx).length) continue;
      const o = { k: c.id, t: tx }; let img = c.img && V.hasImg(c.img) ? c.img : "";
      if (!img && !c.imgM && imgCol(s)) { const m = mainCol(s); img = m && c.v && c.v[m.id] ? (V.imgsByKey(c.v[m.id])[0] || "") : ""; }
      if (img && cols.some(x => x.type === "img")) { o.img = img; ids.add(img); }
      out.push(o);
    }
    return { cards: out, cols, cfg: { front: f.front, back: f.back, audio: f.audio, shuf: f.shuf }, ids: [...ids] };
  }
  async function openFc(id) {
    const s = S[id]; if (!s) return;
    const d = await buildDeck(id); if (!d.cards.length) return toast(t("fcEmpty"), true);
    V.navPush();
    startViewer({ title: s.name, deck: d, img: i => V.getImg(i), key: "t:" + id, back: () => { V.backToDash(); render(); }, teacher: true });
    try { const el = document.documentElement; if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => {}); } catch (e) {}
  }
  function openPublicData(d, code) {
    const im = d.imgs || {};
    startViewer({ title: d.name || "", deck: { cards: arr(d.cards), cols: arr(d.cols), cfg: d.cfg || {} }, img: async i => im[i] || null, key: "p:" + code,
      back: () => { try { history.replaceState(null, "", location.pathname); } catch (e) {} V.homeOrMe(); }, teacher: false });
  }
  const VF = { cards: [], cols: [], front: [], back: [], audio: [], spoken: "", order: [], i: 0, rev: false, marks: {}, only: false, key: "", title: "", img: null, back0: null, teacher: false, mem: new Map(), shuf: false };
  function ensureScreen() {
    if ($("sVfc")) return; const s = document.createElement("section"); s.className = "screen"; s.id = "sVfc"; s.innerHTML = `<div id="vfcBox" class="vfc"></div>`; document.body.append(s); wireViewer();
  }
  function startViewer(o) {
    ensureScreen();
    const cols = arr(o.deck.cols), cfg = o.deck.cfg || {}, ids = new Set(cols.map(c => c.id)), loc = LSget("vdmVfcCols:" + o.key, null);
    let front = arr(cfg.front).filter(i => ids.has(i)), back = arr(cfg.back).filter(i => ids.has(i)), audio = arr(cfg.audio).filter(i => ids.has(i));
    if (loc && Array.isArray(loc.f)) { const lf = loc.f.filter(i => ids.has(i)), la = (loc.a || []).filter(i => ids.has(i)); if (lf.length || la.length) { front = lf; back = (loc.b || []).filter(i => ids.has(i)); audio = la; } }
    if (!front.length && !audio.length) front = cols.slice(0, 1).map(c => c.id);
    Object.assign(VF, { cards: o.deck.cards, cols, front, back, audio, spoken: "", title: o.title, img: o.img, key: o.key, back0: o.back, teacher: !!o.teacher, i: 0, rev: false, only: false, mem: new Map(), shuf: !!cfg.shuf });
    VF.marks = LSget("vdmVfc:" + VF.key, {}) || {};
    VF.order = VF.shuf ? shuffle(VF.cards.map((_, i) => i)) : VF.cards.map((_, i) => i);
    show("sVfc"); renderViewer();
  }
  const vVisible = () => VF.only ? VF.order.filter(i => VF.marks[VF.cards[i].k] === 2) : VF.order;
  const vCol = id => VF.cols.find(c => c.id === id);
  function vLines(list, c, big) {
    return list.map(vCol).filter(col => col && col.type !== "img" && c.t[col.id]).map((col, i) =>
      `<div class="vfl${big && i === 0 ? " big" : ""}"><span class="vflt"${col.lang ? ` lang="${esc(col.lang)}"` : ""}>${esc(c.t[col.id])}</span>${col.lang ? `<button class="vfsay" data-vsay="${esc(col.id)}" aria-label="🔊">🔊</button>` : ""}<small class="vfll">${esc(col.label)}</small></div>`).join("");
  }
  function renderViewer() {
    const box = $("vfcBox"); if (!box) return;
    const vis = vVisible(), n = vis.length; if (VF.i >= n) VF.i = Math.max(0, n - 1);
    const c = n ? VF.cards[vis[VF.i]] : null, mk = c ? VF.marks[c.k] || 0 : 0;
    const imgF = c && c.img && VF.front.some(id => (vCol(id) || {}).type === "img"), imgB = c && c.img && VF.back.some(id => (vCol(id) || {}).type === "img");
    const fl = c ? vLines(VF.front, c, true) : "", bl = c ? vLines(VF.back, c, false) : "";
    const au = c ? VF.audio.map(vCol).filter(col => col && col.lang && c.t[col.id]) : [], al = c ? vLines(VF.audio, c, true) : "";
    const hasBack = !!(bl || imgB || au.length), rev = VF.rev || (!fl && !imgF && !au.length);
    const nRev = VF.cards.filter(x => VF.marks[x.k] === 2).length, nKnow = VF.cards.filter(x => VF.marks[x.k] === 1).length;
    box.innerHTML = `<div class="vftop"><button class="btn small" id="vfX">${esc(VF.teacher ? "← " + t("back") : "✕ " + t("close"))}</button><div class="vftitle">🃏 ${esc(VF.title)}</div><span class="vfcount">${n ? VF.i + 1 : 0} / ${n}</span>
        <button class="btn icon${VF.shuf ? " on" : ""}" id="vfShuf" title="${esc(t("fcShuffle"))}">🔀</button><button class="btn icon" id="vfCols" title="${esc(t("vlFcCfg"))}">⚙</button><button class="btn icon" id="vfFull" title="${esc(t("fcFull"))}">⛶</button></div>
      ${c ? `<div class="vfcard" id="vfCard" tabindex="0">
          ${imgF ? `<div class="vfimg"><img data-vimg="${esc(c.img)}" alt=""></div>` : ""}
          <div class="vffront">${au.length ? `<div class="vfaud">${au.map(col => `<button class="vfsay big" data-vsay="${esc(col.id)}" aria-label="🔊 ${esc(col.label)}">🔊</button>`).join("")}</div>` : ""}${fl}</div>
          ${hasBack ? `<div class="vfback${rev ? " on" : ""}">${rev ? (imgB ? `<div class="vfimg s"><img data-vimg="${esc(c.img)}" alt=""></div>` : "") + al + bl : `<span class="vfhide">${esc(t("vlFcTapShow"))}</span>`}</div>` : ""}
          ${mk ? `<span class="fcmk m${mk}">${mk === 1 ? "✔" : "↻"}</span>` : ""}</div>
        <div class="vfnav"><button class="btn" id="vfPrev" ${VF.i > 0 ? "" : "disabled"} aria-label="◀">◀</button>${hasBack ? `<button class="btn" id="vfRev">${esc(t(rev ? "vlFcHide" : "vlFcShow"))}</button>` : ""}<button class="btn" id="vfNext" ${VF.i < n - 1 ? "" : "disabled"} aria-label="▶">▶</button></div>
        <div class="vfnav"><button class="btn fcknow${mk === 1 ? " on" : ""}" id="vfKnow">✔ ${esc(t("fcKnow"))}</button><button class="btn fcrev${mk === 2 ? " on" : ""}" id="vfRevw">↻ ${esc(t("fcReview"))}</button></div>`
        : `<div class="card" style="max-width:480px;text-align:center"><p style="font-size:18px">${esc(t("fcNoReview"))}</p></div>`}
      <div class="vfnav vftools"><label class="fcopt"><input type="checkbox" id="vfOnly" ${VF.only ? "checked" : ""}> ${esc(t("fcOnlyRev", { n: nRev }))}</label>${nKnow || nRev ? `<button class="btn small" id="vfReset">${esc(t("fcResetMarks"))}</button>` : ""}
        <span class="muted" style="font-size:13px">${esc(t("fcStats", { k: nKnow, r: nRev, n: VF.cards.length }))}</span></div>`;
    box.querySelectorAll("img[data-vimg]").forEach(async el => { const id = el.dataset.vimg; let d = VF.mem.get(id); if (!d) { d = await VF.img(id); if (d) VF.mem.set(id, d); } if (d && el.dataset.vimg === id) el.src = d; });
    if (au.length && VF.spoken !== c.k) { VF.spoken = c.k; speakLang(c.t[au[0].id], au[0].lang); }       // «solo audio»: suena al llegar a la ficha
    const nx = vis[VF.i + 1]; if (nx != null && VF.cards[nx].img && !VF.mem.has(VF.cards[nx].img)) Promise.resolve(VF.img(VF.cards[nx].img)).then(d => d && VF.mem.set(VF.cards[nx].img, d));
  }
  const vGo = d => { const n = vVisible().length, j = VF.i + d; if (j < 0 || j >= n) return; VF.i = j; VF.rev = false; renderViewer(); };
  const vRev = () => { VF.rev = !VF.rev; renderViewer(); };
  function vMark(v) {
    const vis = vVisible(), c = VF.cards[vis[VF.i]]; if (!c) return;
    VF.marks[c.k] = VF.marks[c.k] === v ? 0 : v; if (!VF.marks[c.k]) delete VF.marks[c.k]; LSset("vdmVfc:" + VF.key, VF.marks);
    if (VF.only && VF.marks[c.k] !== 2) { VF.rev = false; return renderViewer(); }
    if (VF.marks[c.k] && VF.i < vis.length - 1) { VF.i++; VF.rev = false; } renderViewer();
  }
  async function vColsModal() {
    const r = await openModal(`<h2>⚙ ${esc(t("vlFcView"))}</h2>${sidesHTML(VF.cols, { front: VF.front, back: VF.back, audio: VF.audio })}
      <p class="muted" style="font-size:13px">${esc(t("vlFcViewNote"))}</p><div class="mbtns"><button class="btn small" id="vfDef">${esc(t("vlFcViewDef"))}</button><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vfOk">${esc(t("ok"))}</button></div>`,
      { wide: true, onOpen: (m, done) => {
        sidesWire(m);
        m.querySelector("#vfDef").onclick = () => done({ def: true });
        m.querySelector("#vfOk").onclick = () => { const sd = sidesRead(m); if (sd.front.length || sd.audio.length) done({ f: sd.front, b: sd.back, a: sd.audio }); };
      } });
    if (!r) return;
    if (r.def) { try { localStorage.removeItem("vdmVfcCols:" + VF.key); } catch (e) {} toast(t("vlFcViewReset")); return; }
    VF.front = r.f; VF.back = r.b; VF.audio = r.a; VF.spoken = ""; LSset("vdmVfcCols:" + VF.key, { f: r.f, b: r.b, a: r.a }); VF.rev = false; renderViewer();
  }
  function speakLang(text, lang) {
    if (!text) return; if (!("speechSynthesis" in window)) return toast(t("noVoice"), true);
    const code = VOICE[lang] || lang || "es-ES", vs = speechSynthesis.getVoices(), pre = (lang || "es").toLowerCase();
    const v = vs.find(x => x.lang.replace("_", "-").toLowerCase() === code.toLowerCase()) || vs.find(x => x.lang.toLowerCase().startsWith(pre));
    const u = new SpeechSynthesisUtterance(text); u.lang = code; if (v) u.voice = v; u.rate = +LSget("vdmRate", 1);
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  function wireViewer() {
    const scr = $("sVfc"); let sw = null;
    scr.addEventListener("pointerdown", e => { if (!e.target.closest("#vfCard") || e.target.closest("[data-vsay]")) return; sw = { x: e.clientX, y: e.clientY }; });
    scr.addEventListener("pointerup", e => { if (!sw) return; const s = sw; sw = null; const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return vGo(dx < 0 ? 1 : -1);
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && e.target.closest("#vfCard")) vRev(); });
    scr.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.vsay) { e.stopPropagation(); const c = VF.cards[vVisible()[VF.i]], col = vCol(b.dataset.vsay); return c && col && speakLang(c.t[col.id], col.lang); }
      const id = b.id;
      if (id === "vfX") { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); return VF.back0 && VF.back0(); }
      if (id === "vfPrev") return vGo(-1); if (id === "vfNext") return vGo(1); if (id === "vfRev") return vRev();
      if (id === "vfKnow") return vMark(1); if (id === "vfRevw") return vMark(2);
      if (id === "vfShuf") { VF.shuf = !VF.shuf; VF.order = VF.shuf ? shuffle(VF.cards.map((_, i) => i)) : VF.cards.map((_, i) => i); VF.i = 0; VF.rev = false; return renderViewer(); }
      if (id === "vfCols") return vColsModal();
      if (id === "vfFull") { const el = document.documentElement; if (document.fullscreenElement) return document.exitFullscreen && document.exitFullscreen().catch(() => {}); const fn = el.requestFullscreen || el.webkitRequestFullscreen; return fn ? Promise.resolve(fn.call(el)).catch(() => toast(t("fcNoFull"), true)) : toast(t("fcNoFull"), true); }
      if (id === "vfReset") { VF.marks = {}; LSset("vdmVfc:" + VF.key, {}); VF.only = false; return renderViewer(); }
    });
    scr.addEventListener("change", e => { if (e.target.id === "vfOnly") { VF.only = e.target.checked; VF.i = 0; VF.rev = false; renderViewer(); } });
    document.addEventListener("keydown", e => {
      if (!scr.classList.contains("on") || $("modal").classList.contains("on") || (e.target.closest && e.target.closest("input,textarea,select"))) return;
      if (e.key === "ArrowRight") { e.preventDefault(); vGo(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); vGo(-1); }
      else if (e.key === " " || e.key === "Enter") { e.preventDefault(); vRev(); }
      else if (e.key === "Escape" && !document.fullscreenElement) { VF.back0 && VF.back0(); }
    });
  }

  /* ======================= PUBLICAR (enlace ?fc= y QR) ======================= */
  const fcLink = code => location.origin + location.pathname + "?fc=" + code;
  async function publish(id, { quiet = false } = {}) {
    const s = S[id]; if (!s) return "";
    const deck = await buildDeck(id); if (!deck.cards.length) { if (!quiet) toast(t("fcEmpty"), true); return ""; }
    const imgs = {}; for (const i of deck.ids) { const d = await V.getImg(i); if (d) imgs[i] = d; }
    const now = B.now(), data = { owner: V.user.uid, ver: 2, name: s.name, cols: deck.cols, cfg: deck.cfg, cards: deck.cards, imgs, createdAt: s.pubAt0 || now, updatedAt: now };
    let code = s.pub || "";
    try {
      if (code) { if (await B.get("pub/fc/" + code)) await B.set("pub/fc/" + code, data); else if (!await B.create("pub/fc/" + code, data)) code = ""; }
      for (let i = 0; i < 12 && !code; i++) { const c = [...crypto.getRandomValues(new Uint32Array(6))].map(x => CH[x % CH.length]).join(""); if (await B.create("pub/fc/" + c, data)) code = c; }
      if (!code) throw new Error("code");
      await write({ [`s/${id}/pub`]: code, [`s/${id}/pubAt`]: now, [`s/${id}/pubAt0`]: s.pubAt0 || now });
    } catch (e) { console.error(e); toast(t("saveError"), true); return ""; }
    if (!quiet) toast(t(s.pub ? "fcUpdated" : "fcPubDone", { code }));
    render(); if (ED) renderEdHead(); return code;
  }
  async function revoke(id) {
    const s = S[id]; if (!s || !s.pub) return;
    if (!await confirmBox(t("fcRevokeQ", { name: s.name }), t("fcRevoke"))) return;
    try { await B.remove("pub/fc/" + s.pub); } catch (e) { console.error(e); }
    await write({ [`s/${id}/pub`]: null, [`s/${id}/pubAt`]: null, [`s/${id}/pubAt0`]: null }); toast(t("fcRevoked")); render();
  }
  async function qrSet(id) { const s = S[id]; if (!s) return; const code = s.pub || await publish(id); if (code) V.showQR(fcLink(code), "🃏 " + s.name); }
  async function linkSet(id) { const s = S[id]; if (!s) return; const code = s.pub || await publish(id); if (code) copyText(fcLink(code)); }

  /* ======================= IMPORTAR · EXPORTAR ======================= */
  const HEAD = (() => { const m = {}, add = (k, ...ns) => ns.forEach(n => m[norm(n)] = k);
    add("es", "es", "español", "espanol", "spanish", "castellano", "hispaania", "hispaania keel", "испанский", "palabra", "word", "sõna");
    add("et", "et", "estonio", "eesti", "eesti keel", "estonian", "эстонский"); add("en", "en", "inglés", "english", "inglise", "английский");
    add("ru", "ru", "ruso", "russian", "vene", "русский"); add("fr", "fr", "francés", "french", "prantsuse", "français"); add("de", "de", "alemán", "german", "saksa", "deutsch");
    add("it", "it", "italiano", "italian", "itaalia"); add("pt", "pt", "portugués", "portuguese", "portugali"); add("fi", "fi", "finlandés", "finnish", "soome", "suomi");
    add("lv", "lv", "letón", "latvian", "läti"); add("lt", "lt", "lituano", "lithuanian", "leedu"); add("uk", "uk", "ucraniano", "ukrainian", "ukraina"); add("pl", "pl", "polaco", "polish", "poola");
    add("@img", "imagen", "image", "img", "pilt", "picture", "foto"); add("@art", "artículo", "articulo", "article", "art", "artikkel"); add("@syl", "sílabas", "silabas", "syllables", "silbid", "syl");
    return m; })();
  function rowsToSet(name, rows, report) {
    rows = rows.map(r => (r || []).map(x => String(x ?? "").trim())).filter(r => r.some(Boolean)); if (!rows.length) return null;
    const hk = rows[0].map(h => HEAD[norm(h)] || null), known = hk.filter(Boolean).length;
    let heads = rows[0];
    if (!known) { heads = rows[0].map((_, i) => ["es", "et", "en", "ru", "fr", "de", "it", "pt"][i] || ""); hk.splice(0, hk.length, ...heads.map(h => h || null)); heads = heads.map(h => h ? t("vlLang_" + h) : t("vlColText")); }
    else rows = rows.slice(1);
    const cols = [], map = []; let artI = -1, sylI = -1, imgI = -1;
    hk.forEach((k, i) => {
      if (k === "@img") { if (imgI < 0) { imgI = i; cols.unshift(imgColDef()); } return; }
      if (k === "@art") { artI = i; return; } if (k === "@syl") { sylI = i; return; }
      if (cols.filter(c => c.type !== "img").length >= MAXC - (imgI >= 0 ? 1 : 0)) { report.cut = true; return; }
      if (!heads[i] && !k) return;
      const lang = k && !k.startsWith("@") ? k : "", base = lang && !cols.some(c => c.id === lang) ? lang : "c" + rid().slice(-6) + i;
      const c = { id: base, type: "text", lang, label: heads[i] || (lang ? t("vlLang_" + lang) : t("vlColText")) }; if (lang === "es") { c.art = true; c.syl = true; }
      cols.push(c); map[i] = c.id;
    });
    if (!cols.some(c => c.type !== "img")) return null;
    const es = cols.find(c => c.lang === "es"), cards = {}; let pos = 0;
    rows.forEach(r => {
      const v = {}, a = {}, sy = {}; map.forEach((cid, i) => { if (cid && r[i]) v[cid] = r[i]; });
      if (es && v[es.id]) { if (artI >= 0 && r[artI]) a[es.id] = r[artI].toLowerCase(); else { const m = v[es.id].match(/^(el|la|los|las)\s+(.+)$/i); if (m) { a[es.id] = m[1].toLowerCase(); v[es.id] = m[2]; } } if (sylI >= 0 && r[sylI]) sy[es.id] = r[sylI]; }
      if (!Object.keys(v).length) return;
      const c = { v, pos: pos++ }; if (Object.keys(a).length) c.a = a; if (Object.keys(sy).length) c.sy = sy;
      if (imgI >= 0 && r[imgI]) { const im = V.imgsByKey(r[imgI])[0]; if (im) { c.img = im; c.imgM = true; } else report.noImg = (report.noImg || 0) + 1; }
      cards[rid() + pos] = c;
    });
    return { name, cols, cards };
  }
  async function parseFile(file) {
    const base = file.name.replace(/\.[a-z0-9]{2,5}$/i, "").trim() || "Set", report = {}, out = [];
    if (/\.json$/i.test(file.name)) {
      const j = JSON.parse(await file.text());
      const one = s => { if (!s || !Array.isArray(s.cols)) return; const cards = {}; arr(s.cards).forEach((c, i) => { const o = { v: c.v || {}, pos: i }; if (c.a) o.a = c.a; if (c.sy) o.sy = c.sy; if (c.ex) o.ex = c.ex; if (c.img) { const im = V.imgsByKey(c.img)[0]; if (im) { o.img = im; o.imgM = true; } } cards[rid() + i] = o; }); out.push({ name: s.name || base, cols: s.cols.slice(0, MAXC), cards, fc: s.fc, path: s.path || [] }); };
      if (j && j.format === "vdm-set") one(j); else if (j && j.format === "vdm-sets") arr(j.sets).forEach(one);
      else if (Array.isArray(j) && j.length && typeof j[0] === "object") { const hs = [...new Set(j.flatMap(o => Object.keys(o)))]; const s = rowsToSet(base, [hs, ...j.map(o => hs.map(h => o[h]))], report); if (s) out.push(s); }
      else throw new Error("format");
    } else if (/\.xlsx?$/i.test(file.name)) {
      await V.loadScript("xlsx"); const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      wb.SheetNames.forEach(sn => { const s = rowsToSet(wb.SheetNames.length > 1 ? `${base} · ${sn}` : base, XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: "" }), report); if (s) out.push(s); });
    } else { const s = rowsToSet(base, V.parseCSV(await file.text()), report); if (s) out.push(s); }
    return { sets: out, report };
  }
  async function importFiles(files, pid) {
    const all = [], rep = { cut: false, noImg: 0, fail: [] };
    for (const f of files) { try { const r = await parseFile(f); all.push(...r.sets); if (r.report.cut) rep.cut = true; rep.noImg += r.report.noImg || 0; } catch (e) { console.error(e); rep.fail.push(f.name); } }
    if (!all.length) return toast(t("vlImpNone") + (rep.fail.length ? " (" + rep.fail.join(", ") + ")" : ""), true);
    const ok = await openModal(`<h2>⬆ ${esc(t("vlImpT"))}</h2><p>${esc(t("vlImpWhere", { where: folderLabel(pid) }))}</p>
      <div class="prev"><table><tr><th>${esc(t("vlColName"))}</th><th>${esc(t("vlCols"))}</th><th>${esc(t("vlColCards"))}</th></tr>${all.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.cols.map(c => c.type === "img" ? "🖼" : c.label).join(" · "))}</td><td>${Object.keys(s.cards).length}</td></tr>`).join("")}</table></div>
      ${rep.cut ? `<p class="lbbad" style="font-size:14px">${esc(t("vlImpCut", { max: MAXC }))}</p>` : ""}${rep.noImg ? `<p class="muted" style="font-size:14px">${esc(t("vlImpNoImg", { n: rep.noImg }))}</p>` : ""}${rep.fail.length ? `<p class="lbbad" style="font-size:14px">${esc(t("vlImpFail", { f: rep.fail.join(", ") }))}</p>` : ""}
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlIOk">${esc(t("vlImpGo", { n: all.length }))}</button></div>`,
      { wide: true, onOpen: (m, done) => { m.querySelector("#vlIOk").onclick = () => done(true); } });
    if (!ok) return;
    const created = [];
    for (const s of all) {
      let fid = pid;
      for (const nm of arr(s.path)) { const ex = kidsF(fid).find(f => norm(f.name) === norm(nm)); if (ex) fid = ex.id; else { const id = rid(), now = B.now(); await write({ ["f/" + id]: { name: nm, parent: fid, color: "", order: nextOrd(fid), createdAt: now, updatedAt: now } }); created.push({ k: "f", id }); fid = id; } }
      const id = await createSet(fid, s.name, s.cols, s.cards, s.fc ? { fc: s.fc } : null); if (fid === pid) created.push({ k: "s", id });
    }
    pushUndo(t("vlImpT"), () => hardDelete(created)); toast(t("vlImpDone", { n: all.length })); render();
  }
  async function importIntoSet(file) {
    if (!ED) return; commitPending();
    let r; try { r = await parseFile(file); } catch (e) { console.error(e); return toast(t("vlImpNone"), true); }
    const s = S[ED.id], src = r.sets[0]; if (!src) return toast(t("vlImpNone"), true);
    const cm = mapCols(src.cols, colsOf(s)), lost = src.cols.filter(c => c.type !== "img" && !cm[c.id]).map(c => c.label);
    const m0 = mainCol(s), have = new Set(ED.rows.map(x => norm(x.v[m0.id] || "")).filter(Boolean)); let add = 0, dup = 0;
    const rows = [];
    V.cardList(src.cards).forEach(c => { const x = blankRow();
      for (const [f, to] of Object.entries(cm)) { if (c.v && c.v[f]) x.v[to] = c.v[f]; if (c.a && c.a[f]) x.a[to] = c.a[f]; if (c.sy && c.sy[f]) x.sy[to] = c.sy[f]; }
      if (rowEmpty(x)) return; const k = norm(x.v[m0.id] || ""); if (k && have.has(k)) { dup++; return; } if (k) have.add(k);
      if (c.img && imgCol(s)) { x.img = c.img; x.imgM = !!c.imgM; } else autoImg(x); rows.push(x); add++; });
    if (!rows.length) return toast(t("vlImpIntoNone", { dup }), true);
    pushHist(); ED.rows = [...ED.rows.filter(x => !rowEmpty(x)), ...rows]; afterStructural();
    toast(t("vlImpInto", { n: add, dup }) + (lost.length ? " · " + t("vlImpLost", { cols: lost.join(", ") }) : ""));
  }
  const csvCell = v => { v = String(v ?? ""); return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  async function setTable(id) {
    const s = S[id], cards = V.cardList(await B.get(P("vlib/c/" + id))), all = V.imgs();
    const head = colsOf(s).map(c => c.label), rows = cards.map(c => colsOf(s).map(col => col.type === "img" ? (c.img && all[c.img] ? all[c.img].name : "") : (((c.a && c.a[col.id]) ? c.a[col.id] + " " : "") + ((c.v && c.v[col.id]) || "")).trim()));
    return { head, rows, cards };
  }
  async function exportModal(ids) {
    ids = ids.filter(id => S[id]); if (!ids.length) return toast(t("vlNothingExport"), true);
    await flush();
    const one = ids.length === 1;
    const fmt = await openModal(`<h2>${esc(t("exportBtn"))}: ${esc(one ? S[ids[0]].name : t("vlNSets", { n: ids.length }))}</h2>
      <div class="vlchk vlfmt">${one ? `<button class="btn" data-f="xlsx">📊 Excel (.xlsx)</button><button class="btn" data-f="csv">📄 CSV</button>` : ""}<button class="btn" data-f="json">🧾 JSON${one ? "" : " (" + esc(t("vlNSets", { n: ids.length })) + ")"}</button></div>
      <p class="muted" style="font-size:13px">${esc(t("vlExpHelp"))}</p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { onOpen: (m, done) => m.addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b) done(b.dataset.f); }) });
    if (!fmt) return;
    const slug = n => (String(n || "set").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "set").slice(0, 60);
    try {
      if (fmt === "csv") { const { head, rows } = await setTable(ids[0]); V.download(new Blob(["﻿" + [head, ...rows].map(r => r.map(csvCell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }), slug(S[ids[0]].name) + ".csv"); }
      else if (fmt === "xlsx") { await V.loadScript("xlsx"); const { head, rows } = await setTable(ids[0]); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head, ...rows]), "Set"); XLSX.writeFile(wb, slug(S[ids[0]].name) + ".xlsx"); }
      else {
        const all = V.imgs(), sets = [];
        for (const id of ids) { const s = S[id], cards = V.cardList(await B.get(P("vlib/c/" + id)));
          sets.push({ name: s.name, path: fPath(sFol(s)).map(p => p.name), cols: colsOf(s), fc: fcOf(s), cards: cards.map(c => { const o = { v: c.v || {} }; if (c.a) o.a = c.a; if (c.sy) o.sy = c.sy; if (c.ex) o.ex = c.ex; if (c.img && all[c.img]) o.img = all[c.img].name; return o; }) }); }
        const data = one ? { format: "vdm-set", version: 1, ...sets[0] } : { format: "vdm-sets", version: 1, sets };
        V.download(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }), (one ? slug(S[ids[0]].name) : "biblioteca-" + new Date().toISOString().slice(0, 10)) + ".json");
      }
      toast(t("exportDone"));
    } catch (e) { console.error(e); toast(t("exportFail"), true); }
  }

  /* ======================= COPIA DE SEGURIDAD Y MIGRACIÓN ======================= */
  async function fullBackup() {
    toast(t("exporting"));
    try {
      if (window.VDMflush) await window.VDMflush(); await flush();
      const all = await B.get(`teachers/${V.user.uid}`) || {};
      V.download(new Blob([JSON.stringify({ format: "vdmanager-full", version: 1, uid: V.user.uid, at: new Date().toISOString(), data: all })], { type: "application/json" }), "vd-manager-copia-completa-" + new Date().toISOString().slice(0, 10) + ".json");
      toast(t("exportDone")); return true;
    } catch (e) { console.error(e); toast(t("exportFail"), true); return false; }
  }
  /* ficha de palabra de una actividad (formato antiguo) ⇄ ficha de la Biblioteca */
  function wordsToVl(words) {                       // → {cols, co: {ck: ficha}}
    const has = k => words.some(c => String(c[k] || "").trim());
    const cols = [imgColDef(), mkCol("es")]; ["et", "en", "ru"].forEach(l => { if (has(l)) cols.push(mkCol(l)); }); if (cols.length === 2) cols.push(mkCol("et"));
    const co = {};
    words.forEach((c, i) => {
      const v = { es: String(c.es).trim() }; ["et", "en", "ru"].forEach(l => { if (String(c[l] || "").trim()) v[l] = String(c[l]).trim(); });
      const o = { v, pos: i }; if (c.art) o.a = { es: c.art }; if (c.sylM && c.syl) o.sy = { es: c.syl }; if (c.img) { o.img = c.img; if (c.imgM) o.imgM = true; } else if (c.imgM) o.imgM = true;
      const ex = {}; ["gap", "hint", "tm"].forEach(k => { if (c[k] !== undefined && c[k] !== null && c[k] !== "") ex[k] = c[k]; }); if (Object.keys(ex).length) o.ex = ex;
      co[c.id || rid() + i] = o;
    });
    return { cols, co };
  }
  function vlToWord(s, c) {                         // ficha de la Biblioteca → ficha de palabra de una actividad (copia)
    const m = mainCol(s); if (!m) return null; const es = String((c.v || {})[m.id] || "").trim(); if (!es) return null;
    const by = l => { const col = textCols(s).find(x => x.lang === l && x.id !== m.id); return col ? String((c.v || {})[col.id] || "").trim() : ""; };
    const w = { type: "word", es }, art = String((c.a || {})[m.id] || "").toLowerCase();
    if (ES_ARTS.includes(art) && art) w.art = art;
    const sy = String((c.sy || {})[m.id] || "").trim(); if (sy) { w.syl = sy; w.sylM = true; }
    ["et", "en", "ru"].forEach(l => { const v = by(l); if (v) w[l] = v; });
    if (c.img && V.hasImg(c.img)) { w.img = c.img; if (c.imgM) w.imgM = true; } else if (c.imgM && !c.img) w.imgM = true;      // 14.0: «sin imagen» pasa al set
    const ex = c.ex || {}; ["gap", "hint", "tm"].forEach(k => { if (ex[k] !== undefined && ex[k] !== "") w[k] = ex[k]; });
    return w;
  }
  /* 11C · para «Crear actividad» y «Añadir palabras de la Biblioteca» */
  const setRows = () => Object.entries(S).map(([id, s]) => ({ id, name: s.name, path: fPath(sFol(s)).map(p => p.name).join(" › "), n: s.n || 0, langs: langsOf(s) }))
    .sort((a, b) => (a.path + "\u0001" + a.name).localeCompare(b.path + "\u0001" + b.name, "es", { numeric: true, sensitivity: "base" }));
  async function wordCards(ids) {
    if (ED && ids.includes(ED.id)) await flush();
    const out = [], seen = new Set();
    for (const id of ids) { const s = S[id]; if (!s) continue;
      for (const c of V.cardList(await B.get(P("vlib/c/" + id)))) { const w = vlToWord(s, c); if (!w) continue; const k = norm((w.art || "") + " " + w.es); if (seen.has(k)) continue; seen.add(k); out.push(w); } }
    return out;
  }
  async function migrate() {
    const banks = V.banks() || {}, ids = Object.keys(banks);
    const mig = await B.get(P("vlib/mig")) || {}; mig.banks = mig.banks || {}; mig.folders = mig.folders || {}; mig.none = mig.none || {};
    const pending = ids.filter(id => (!mig.banks[id] || !S[mig.banks[id]]) && !(mig.none[id] && !(banks[id].nw > 0)));     // 11C: las actividades sin palabras no crean set
    const libAll = V.lib() || {}, fcs = Object.entries(libAll).filter(([, n]) => n && n.type === "fc" && !n.vlSkip && !(n.vl && S[n.vl]));
    if (!pending.length && !fcs.length) return ids.length ? openModal(`<h2>🔄 ${esc(t("vlMigT"))}</h2><p>${esc(t("vlMigAllDone", { n: ids.length }))}</p><div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`) : toast(t("vlMigNone"));
    const ok = await openModal(`<h2>🔄 ${esc(t("vlMigT"))}</h2><p>${esc(t("vlMigInfo", { n: pending.length, total: ids.length }))}${fcs.length ? " " + esc(t("vlMigInfoFc", { n: fcs.length })) : ""}</p>
      <ol class="vlmigl"><li>${esc(t("vlMigStep1"))}</li><li>${esc(t("vlMigStep2"))}</li><li>${esc(t("vlMigStep3"))}</li><li>${esc(t("vlMigStep4"))}</li></ol>
      <div class="row"><button class="btn" id="vlMigBk">💾 ${esc(t("vlBackupFull"))}</button><span class="muted" id="vlMigBkOk"></span></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlMigGo" disabled>${esc(t("vlMigGo", { n: pending.length }))}</button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => {
        m.querySelector("#vlMigBk").onclick = async e => { e.target.disabled = true; const r = await fullBackup(); e.target.disabled = false; if (r) { m.querySelector("#vlMigBkOk").textContent = "✔ " + t("vlMigBkDone"); m.querySelector("#vlMigGo").disabled = false; } };
        m.querySelector("#vlMigGo").onclick = () => done(true);
      } });
    if (!ok) return;
    toast(t("vlMigRunning"));
    const bf = await B.get(P("bankfolders")) || {}, map = {}, now = B.now(), rep = { sets: 0, cards: 0, q: [], fc: [], fcNew: [], fcSkip: [], empty: [] };
    const fmap = mig.folders, needF = Object.keys(bf).filter(id => !fmap[id] || !F[fmap[id]]);
    needF.forEach(id => fmap[id] = rid() + "m" + Object.keys(map).length + id.slice(-3));
    for (const id of needF) { const f = bf[id], par = f.parent && bf[f.parent] && fmap[f.parent] ? fmap[f.parent] : ""; map["f/" + fmap[id]] = { name: f.name || "?", parent: par, color: "", order: f.order ?? 0, createdAt: now, updatedAt: now, from: id }; }
    const newSets = {}, oldCards = {};
    const wordsOf = async bid => { if (!oldCards[bid]) oldCards[bid] = V.cardList(await B.get(P("cards/" + bid))); return oldCards[bid].filter(c => c.type !== "q" && String(c.es || "").trim()); };
    for (const bid of pending) {
      const b = banks[bid], words = await wordsOf(bid), qs = oldCards[bid].filter(c => c.type === "q");
      if (qs.length) rep.q.push(`${b.name} (${qs.length})`);
      if (!words.length) { rep.empty.push(b.name); mig.none[bid] = true; continue; }
      delete mig.none[bid];
      const { cols, co } = wordsToVl(words), sid = rid() + "s" + rep.sets;
      const folder = b.folder && fmap[b.folder] && (F[fmap[b.folder]] || map["f/" + fmap[b.folder]]) ? fmap[b.folder] : "";
      const meta = { name: b.name || "?", folder, cols, fc: defFc(cols), n: words.length, order: b.createdAt || rep.sets, createdAt: b.createdAt || now, updatedAt: now, from: bid };
      if (b.cover) meta.cover = b.cover; if (b.desc) meta.desc = b.desc;
      map["s/" + sid] = meta; if (Object.keys(co).length) map["c/" + sid] = co; newSets[sid] = meta;
      mig.banks[bid] = sid; rep.sets++; rep.cards += words.length;
    }
    /* flashcards antiguas: las de un solo set pasan a ese set (con su código); las de varios sets (11C) se convierten en un set nuevo que junta sus palabras, con el mismo código */
    const face = { img: "img", es: "es", et: "et" }, usedPub = new Set(Object.values(S).map(s => s.pub).filter(Boolean)), libUpd = {};
    const fcOfOld = (n, cols) => { const cid = new Set(cols.map(c => c.id)), fr = arr(n.cfg && n.cfg.a).map(x => face[x]).filter(x => x && cid.has(x)), bk = arr(n.cfg && n.cfg.b).map(x => face[x]).filter(x => x && cid.has(x) && !fr.includes(x));
      return fr.length ? { front: fr, back: bk, audio: [], shuf: !!(n.cfg && n.cfg.shuf) } : null; };
    const takePub = (meta, n) => { if (n.pub && !usedPub.has(n.pub)) { meta.pub = n.pub; meta.pubAt = n.pubAt || now; meta.pubAt0 = n.pubAt0 || now; usedPub.add(n.pub); } };
    let k = 0;
    for (const [lid, n] of fcs) {
      const bs = arr(n.cfg && n.cfg.banks).filter(b => banks[b]), one = bs.length === 1 ? mig.banks[bs[0]] : null;
      const meta = one && newSets[one];
      if (meta && !meta._fc) { const f = fcOfOld(n, meta.cols); if (f) meta.fc = f; takePub(meta, n); meta._fc = 1; libUpd[lid + "/vl"] = one; rep.fc.push(n.name); continue; }
      if (one && S[one] && !S[one].pub && !newSets[one]) { const f = fcOfOld(n, colsOf(S[one])); if (f) map[`s/${one}/fc`] = f; const tmp = {}; takePub(tmp, n); Object.entries(tmp).forEach(([x, v]) => map[`s/${one}/${x}`] = v); libUpd[lid + "/vl"] = one; rep.fc.push(n.name); continue; }
      const words = [], seen = new Set();
      for (const b of bs) for (const c of await wordsOf(b)) { const key = norm((c.art || "") + " " + c.es); if (!seen.has(key)) { seen.add(key); words.push({ ...c, id: rid() + (k++) }); } }
      if (!words.length) { rep.fcSkip.push(n.name); libUpd[lid + "/vlSkip"] = true; continue; }
      const { cols, co } = wordsToVl(words), sid = rid() + "f" + k++;
      const m2 = { name: n.name || "Flashcards", folder: "", cols, fc: fcOfOld(n, cols) || defFc(cols), n: words.length, order: now + k, createdAt: n.createdAt || now, updatedAt: now, fromFc: lid };
      takePub(m2, n); map["s/" + sid] = m2; map["c/" + sid] = co; libUpd[lid + "/vl"] = sid; rep.fcNew.push(n.name);
    }
    Object.values(newSets).forEach(m => delete m._fc);
    try {
      await write(map);
      mig.at = now; await B.set(P("vlib/mig"), mig);
      if (Object.keys(libUpd).length) await B.update(P("library"), libUpd);
    } catch (e) { console.error(e); return toast(t("saveError"), true); }
    LSset("vlMigHide", true); X.cur = ""; render();
    const li = a => a.length ? `<ul class="vlrep">${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
    await openModal(`<h2>✔ ${esc(t("vlMigDoneT"))}</h2><p>${esc(t("vlMigDone", { s: rep.sets, c: rep.cards, f: needF.length }))}</p>
      ${rep.q.length ? `<p><b>${esc(t("vlMigQ"))}</b></p>${li(rep.q)}` : ""}
      ${rep.fc.length ? `<p><b>${esc(t("vlMigFc"))}</b></p>${li(rep.fc)}` : ""}
      ${rep.fcNew.length ? `<p><b>${esc(t("vlMigFcNew"))}</b></p>${li(rep.fcNew)}` : ""}
      ${rep.fcSkip.length ? `<p><b>${esc(t("vlMigFcSkip"))}</b></p>${li(rep.fcSkip)}` : ""}
      ${rep.empty.length ? `<p><b>${esc(t("vlMigEmpty"))}</b></p>${li(rep.empty)}` : ""}
      <p class="muted" style="font-size:14px">${esc(t("vlMigOld"))}</p><div class="mbtns"><button class="btn small acc" data-close>${esc(t("ok"))}</button></div>`, { wide: true });
  }
  const pendingFc = () => Object.values(V.lib() || {}).filter(n => n && n.type === "fc" && !n.vlSkip && !(n.vl && S[n.vl])).length;

  /* Imágenes: dónde se usan en la Biblioteca (para borrar imágenes sin dejar fichas rotas) */
  async function usage(ids) {
    const all = await B.get(P("vlib/c")) || {}, out = [];
    for (const [sid, cards] of Object.entries(all)) for (const [cid, c] of Object.entries(cards || {})) if (c && c.img && ids.includes(c.img)) out.push({ img: c.img, m: !!c.imgM, path: `vlib/c/${sid}/${cid}`, set: (S[sid] || {}).name || "?", word: Object.values(c.v || {})[0] || "" });
    return out;
  }
  function imgsGone(ids) { if (ED) { let ch = false; ED.rows.forEach(r => { if (ids.includes(r.img)) { r.img = ""; r.imgM = false; autoImg(r); ch = true; } }); if (ch) { renderRows(); scheduleSave(); } } }

  return { teacherOn, teacherOff, render, relang, navState, applyNav, leave: () => flush(), flush, restore, migrate, fullBackup, openPublicData, usage, imgsGone, setRows, wordCards, pendingFc,
    newSet: pid => newSet(pid === undefined ? X.cur : pid), newFolder: pid => newFolder(pid === undefined ? X.cur : pid), openFc, publish,
    _state: () => ({ F, S, X, ED }) };
};
