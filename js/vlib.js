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
  const byName = (a, b) => ORD.cmp(a.name || "", b.name || "");
  const fmtDate = ms => ms ? new Date(ms).toLocaleDateString(V.locale(), { day: "numeric", month: "short", year: "numeric" }) : "";
  const arr = v => Array.isArray(v) ? v.filter(x => x != null) : v && typeof v === "object" ? Object.values(v).filter(x => x != null) : [];
  let VBU = null; const esPro = c => !!c && c.art === "pro";                                  // v0.44-b3: verbos (js/verbos.js); sus pantallas, aparte: se cargan la primera vez que hacen falta o, si no, un rato después de entrar
  const vbu = async () => { if (!VBU) try { await V.carga("css/verbos-ui.css", "i18n/s44vb.js", "js/verbos-ui.js"); VBU = VBU || VERBOS.ui(V); } catch (e) { console.warn("verbos", e); } return VBU; };
  const partir = (c, v) => { if (!esPro(c)) return VI.partirArt(v); const x = VERBOS.parte(v); return x && x.k === "p" ? { art: x.a.toLowerCase(), w: x.r } : { art: "", w: v }; };
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ======================= ESTADO ======================= */
  let F = {}, S = {}, offs = [], ready = { f: false, s: false }, shell = false;
  const X = { cur: "", hist: [], fwd: [], sel: new Set(), anchor: null, focus: null, items: [], view: LSget("vlView", "list"), 
    q: "", open: new Set(LSget("vlOpen", [])), clip: null, undo: [], selMode: false, drawer: false, drag: null, lastClick: { k: "", at: 0 } };
  let ED = null;
  const BANK_INDEX = new Map();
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
    const S0 = s => ({ n: s.name, c: s.n || 0, cr: ORD.nace(s.id, s), up: s.updatedAt, man: s.order ?? 0 });                                                    // «Ordenar por» (js/orden.js)
    const F0 = f => ({ n: f.name, c: kidsF(f.id).length + kidsS(f.id).length, cr: ORD.nace(f.id, f), up: f.updatedAt, man: f.order ?? 0 });
    return [...ORD.sort("fc", list.filter(x => x.k === "f"), F0), ...ORD.sort("fc", list.filter(x => x.k === "s"), S0)];
  }
  const aMano = () => ORD.get("fc").k === "man";
  ORD.def("fc", () => { if (!ED && shell) render(); });
  function listItems() {
    const q = norm(X.q);
    if (q) return sortItems([...Object.entries(F).map(([id, f]) => ({ k: "f", id, ...f })), ...Object.entries(S).map(([id, s]) => ({ k: "s", id, ...s }))].filter(x => norm(x.name).includes(q)));
    return sortItems([...kidsF(X.cur), ...kidsS(X.cur)]);
  }
  const colsOf = s => arr(s && s.cols);
  const textCols = s => colsOf(s).filter(c => c.type !== "img");
  const imgCol = s => colsOf(s).find(c => c.type === "img");
  const mainCol = s => textCols(s).find(c => c.lang === "es") || textCols(s)[0];
  /* ---------- 15B · banco propio ----------
     Cuentan las traducciones de tus fichas escritas, elegidas o confirmadas; las 🤖 sin confirmar, no. Encima, lo que escribiste o elegiste a mano,
     de lo más reciente a lo más antiguo, y fuera lo marcado «🚫 no proponer esta»:
       trmem/{origen-destino}/{palabra} = {y:{traducción: cuándo}, n:{traducción: cuándo}}   (en los dos sentidos; dentro de la cuenta del profesor)
     Las fichas de cada set se leen una vez por sesión (RAW) y se renuevan al guardar. La palabra se compara con sus tildes (tú ≠ tu). */
  const RAW = new Map(), MEM = new Map(), DIC = () => window.VDDic;
  const lgOf = (c, col) => (c && c.lg && c.lg[col.id]) || col.lang || "";                 // 15D: idioma propio de la casilla (o el de su columna)
  const bankPair = (source, target) => `${source}|${target}`;
  function rawOf(id) {
    if (!RAW.has(id)) RAW.set(id, B.get(P("vlib/c/" + id)).then(c => c || {}).catch(e => { RAW.delete(id); console.warn("No se pudo leer el banco propio", e); return {}; }));
    return RAW.get(id);
  }
  function rawSet(id, cards) { cards ? RAW.set(id, Promise.resolve(cards)) : RAW.delete(id); BANK_INDEX.clear(); IMGW = null; }
  async function bankFor(source, target) {
    const key = bankPair(source, target);
    if (!BANK_INDEX.has(key)) { const pr = (async () => {
      const byWord = new Map(), sets = Object.entries(S).filter(([, s]) => textCols(s).some(c => c.lang === source) && textCols(s).some(c => c.lang === target));
      const all = await Promise.all(sets.map(([id]) => rawOf(id)));
      sets.forEach(([id, set], i) => { for (const card of Object.values(all[i])) { if (!card || !card.v) continue;
        const cell = l => textCols(set).find(c => lgOf(card, c) === l && String(card.v[c.id] || "").trim()), from = cell(source), to = cell(target);
        if (!from || !to || (card.tr && (card.tr[from.id] || card.tr[to.id]))) continue;                                   // 🤖 sin confirmar: no es tuya
        const word = DIC().clave(card.v[from.id], source), value = String(card.v[to.id]).trim(), k = DIC().clave(value, target); if (!word || !k) continue;
        if (!byWord.has(word)) byWord.set(word, new Map()); const m = byWord.get(word), x = m.get(k) || { value, n: 0, at: 0, setName: "" };
        x.n++; if ((set.updatedAt || 0) >= x.at) { x.at = set.updatedAt || 0; x.setName = set.name || ""; } m.set(k, x); } });
      return { byWord }; })(); BANK_INDEX.set(key, pr); }
    return BANK_INDEX.get(key);
  }
  const memKey = s => String(s).slice(0, 180).replace(/[.#$\[\]\/%\u0000-\u001f\u007f]/g, c => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"));
  const memTxt = k => k.replace(/%([0-9a-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  function memFor(src, dst) { const k = src + "-" + dst; if (!MEM.has(k)) MEM.set(k, B.get(P("trmem/" + k)).then(v => JSON.parse(JSON.stringify(v || {}))).catch(e => { MEM.delete(k); console.warn("trmem", e); return {}; })); return MEM.get(k); }
  const memWord = (w, l) => memKey(DIC().sinArt(DIC().clave(w, l), l));
  async function memWrite(word, src, value, dst, fn) {          // la misma nota en los dos sentidos: perro → koer y koer → perro
    if (!word || !value || !src || !dst || src === dst || word.length > 180 || value.length > 180) return; const up = {};
    for (const [a, la, b, lb] of [[word, src, value, dst], [value, dst, word, src]]) {
      const m = await memFor(la, lb), k = memWord(a, la); if (!k) continue; const e = m[k] = m[k] || {};
      fn(e, memKey(DIC().limpio(b, lb))); up[`${la}-${lb}/${k}`] = (Object.keys(e.y || {}).length || Object.keys(e.n || {}).length) ? JSON.parse(JSON.stringify(e)) : null;
    }
    try { await B.update(P("trmem"), up); } catch (e) { console.warn("trmem", e); }
  }
  const memDel = (o, k) => { for (const x of Object.keys(o || {})) if (DIC().clave(memTxt(x)) === DIC().clave(memTxt(k))) delete o[x]; };
  const OWN = {
    async options(word, src, dst) {
      const [bank, mem] = await Promise.all([bankFor(src, dst), memFor(src, dst)]), k = DIC().clave(word, src), short = DIC().sinArt(k, src), L = new Map(); let e = mem[memWord(word, src)], de = [bank.byWord.get(k), short !== k && bank.byWord.get(short)].filter(Boolean);
      if ((!e || !de.length) && (!DIC().usa(src) || await VDTr.dic()) && DIC().suelta(word, src)) {                 // v0.41-b2: sin coincidencia exacta, por letras («camion» = «camión»)
        const f = DIC().soloLetras(short), igual = x => DIC().soloLetras(DIC().sinArt(x, src)) === f;
        if (!de.length) de = [...bank.byWord].filter(([w]) => igual(w)).map(x => x[1]);
        if (!e) { e = { y: {}, n: {} }; for (const [w, x] of Object.entries(mem)) if (x && igual(memTxt(w))) { Object.assign(e.y, x.y); Object.assign(e.n, x.n); } }
      }
      e = e || {};
      for (const x of de) for (const [c, v] of x) if (!L.has(c)) L.set(c, { t: v.value, n: v.n, at: v.at, set: v.setName, y: 0 });
      for (const [x, at] of Object.entries(e.y || {})) { const v = memTxt(x), c = DIC().clave(v, dst), o = L.get(c); if (o) o.y = +at || 1; else L.set(c, { t: v, n: 0, at: 0, set: "", y: +at || 1 }); }
      return { yes: [...L.values()].sort((a, b) => b.y - a.y || b.n - a.n || b.at - a.at), no: Object.keys(e.n || {}).map(memTxt) };
    },
    async yes(word, src, value, dst, prev) {                      // prev: lo que había antes en la misma casilla (una corrección lo sustituye)
      if (prev) await memWrite(word, src, prev, dst, (e, k) => memDel(e.y, k));
      if (value) await memWrite(word, src, value, dst, (e, k) => { memDel(e.y, k); memDel(e.n, k); e.y = Object.assign(e.y || {}, { [k]: Date.now() }); });
    },
    no: (word, src, value, dst) => memWrite(word, src, value, dst, (e, k) => { memDel(e.y, k); e.n = Object.assign(e.n || {}, { [k]: Date.now() }); }),
    back: (word, src, value, dst) => memWrite(word, src, value, dst, (e, k) => memDel(e.n, k))
  };
  if (window.VDTr) VDTr.init(V, OWN); if (window.VDFrases) VDFrases.init(V);
  /* 15D2 · palabras de las fichas que usan cada imagen: {idImagen: [{l, w}]} (para las imágenes sin lista propia de palabras) */
  let IMGW = null;
  async function imgWords() {
    if (!IMGW) { const L = Object.entries(S).filter(([, s]) => imgCol(s)); IMGW = Promise.all(L.map(([id]) => rawOf(id))).then(all => { const out = {};
      all.forEach((cards, i) => { for (const c of Object.values(cards)) if (c && c.img) rowWords(L[i][1], c).forEach(x => (out[c.img] = out[c.img] || []).push(x)); }); return out; }); }
    return IMGW;
  }
  const rowWords = (s, r) => textCols(s).filter(c => !(r.tr && r.tr[c.id])).map(c => ({ l: lgOf(r, c), w: String((r.v || {})[c.id] || "").trim() })).filter(x => x.w);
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
      <div><label>🔊 ${esc(t("vlFcAudio"))}</label>${au || `<p class="muted" style="font-size:var(--t13)">${esc(t("vlFcAudioNone"))}</p>`}</div></div><p class="muted" style="font-size:var(--t13);margin:4px 0">${esc(t("vlFcAudioHelp"))}</p>`;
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
  async function write(map) { if (!Object.keys(map).length) return; applyLocal(map); for (const k of Object.keys(map)) if (/^c\/[^/]+$/.test(k)) rawSet(k.slice(2), map[k]); await B.update(P("vlib"), map); }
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
    for (const id of ss) { if (S[id] && S[id].pub) { try { await B.remove("pub/fc/" + S[id].pub); } catch (e) {} } if (window.COM) await COM.borrado("f", id, S[id]); map["s/" + id] = null; map["c/" + id] = null; if (ED && ED.id === id) ED = null; }
    await write(map);
  }

  /* ======================= ARRANQUE ======================= */
  function teacherOn() {
    teacherOff(); setTimeout(vbu, 4000);                                                      // en la copia sin conexión también tiene que estar
    offs.push(B.on(P("vlib/f"), v => { F = v || {}; ready.f = true; if (X.cur && !F[X.cur]) X.cur = ""; render(); }));
    offs.push(B.on(P("vlib/s"), v => {
      const sig = o => Object.entries(o).map(([k, s]) => k + JSON.stringify(s.cols || "")).sort().join(); if (sig(S) !== sig(v || {})) { BANK_INDEX.clear(); IMGW = null; }      // 15B: sets nuevos o columnas cambiadas
      S = v || {}; ready.s = true;
      for (const k of [...X.sel]) { const p = parseKey(k); if (!getNode(p.k, p.id)) X.sel.delete(k); }
      if (ED && !ED.draft && !S[ED.id] && !ED.loading) { ED = null; }
      render(); if (ED && !ED.loading) renderEdHead(); if (window.COM) COM.cambio();
    }));
  }
  function teacherOff() {
    offs.forEach(u => { try { u && u(); } catch (e) {} }); offs = [];
    F = {}; S = {}; ED = null; BANK_INDEX.clear(); RAW.clear(); MEM.clear(); IMGW = null; ready.f = ready.s = false; X.cur = ""; X.sel.clear(); X.undo = []; X.clip = null; X.q = "";
  }
  const visibleNow = () => V.user && !V.user.anon && V.MAIN() === "vlib" && $("sDash").classList.contains("on");
  function expandTo(id) { fPath(id).forEach(p => X.open.add(p.id)); LSset("vlOpen", [...X.open]); }

  function buildShell() {
    shell = true;
    $("pVlib").innerHTML = `
      <div class="row vlcab" id="vlHead"><h2 class="tsec" style="margin:0">${esc(t("vlTitle"))}</h2><span class="sp"></span>
        <button class="btn" id="vlImp">${esc(t("importBtn"))}</button><input type="file" id="vlFile" accept=".csv,.tsv,.txt,.xlsx,.xls,.json" multiple hidden>
        <button class="btn" id="vlNewF">📁 ${esc(t("vlNewFolder"))}</button>
        <button class="btn acc" id="vlNewS">＋ ${esc(t("vlNewSet"))}</button></div>
      <div class="vlbar" id="vlBar">
        <button class="btn icon" id="vlBack">←</button><button class="btn icon" id="vlFwd">→</button><button class="btn icon" id="vlUp" title="${esc(t("vlUpT"))}">↑</button>
        <button class="btn icon vlmob" id="vlTreeBtn" title="${esc(t("vlTree"))}">🗂</button>
        <div class="crumbs vlpath" id="vlPath"></div>
      </div>
      <div class="vltools" id="vlTools">
        <input class="field vlq" id="vlQ" type="search" autocomplete="off" placeholder="${esc(t("vlSearchPh"))}">
        ${ORD.html("fc")}
        <span class="vista" id="vlView" role="group" title="${esc(t("vlViewT"))}"></span>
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
    $("vlMain").style.display = ED ? "none" : ""; $("vlEd").style.display = ED ? "" : "none"; $("vlTools").style.display = $("vlHead").style.display = ED ? "none" : ""; $("vlBar").classList.toggle("raiz", !ED && !X.cur && !X.q.trim());
    $("vlMain").classList.toggle("drawer", X.drawer);
    $("vlQ").style.display = ED ? "none" : "";
    renderPath();
    if (ED) { $("vlBanner").innerHTML = ""; $("vlStatus").textContent = ""; return; }
    $("vlView").innerHTML = [["list", "▤", "vsTabla"], ["icons", "▦", "vsTarj"]].map(([k, i, l]) => `<button type="button" aria-pressed="${(X.view === "icons") === (k === "icons")}" aria-label="${esc(t(l))}" title="${esc(t(l))}">${i}<span> ${esc(t(l))}</span></button>`).join("");
    renderTree(); renderPane(); renderStatus(); renderBanner(); if (window.NAV) NAV.orden("fc", listItems().filter(x => x.k === "s").map(x => x.id));
  }
  function relang() { if (!shell) return; shell = false; const keepEd = ED; buildShell(); if (keepEd && !keepEd.loading) buildEd(); render(); }

  /* ======================= RUTA, ÁRBOL, PANEL ======================= */
  function renderPath() {
    const q = X.q.trim(), path = fPath(X.cur), endF = !ED && !q;
    const parts = [`<button class="crumb${endF && !X.cur ? " on" : ""}" data-go="" data-drop="">📚 ${esc(t("vlTitle"))}</button>`];
    path.forEach((p, i) => parts.push(`<span class="sep">›</span><button class="crumb${endF && i === path.length - 1 ? " on" : ""}" data-go="${p.id}" data-drop="${p.id}">${esc(p.name)}</button>`));
    if (ED && (ED.draft || S[ED.id])) parts.push(`<span class="sep">›</span><span class="crumb on">🃏 ${esc(ED.draft ? (String(ED.draft.name || "").trim() || t("vlNewSet")) : S[ED.id].name)}</span>`);
    if (q && !ED) parts.push(`<span class="sep">›</span><span class="crumb on">🔍 ${esc(t("vlResults", { q }))}</span>`);
    $("vlPath").innerHTML = parts.join("");
    const enCarpeta = !ED && !q && !!X.cur;                                                  // v0.42-b1.2: ← → = la carpeta de al lado; ↑ = subir. Dentro de unas Flashcards, ‹ › junto a «← Volver»
    [["vlBack", -1, "nvFPrev", "nvPrev", "←"], ["vlFwd", 1, "nvFNext", "nvNext", "→"]].forEach(([id, d, kn, k0, f]) => { const b = $(id), to = enCarpeta ? lado(d) : null; b.style.display = enCarpeta && kidsF(fPar(X.cur)).length > 1 ? "" : "none"; b.disabled = !to; b.title = (to ? t(kn, { n: to.name || "—" }) : t(k0)) + ` (Alt+${f})`; b.setAttribute("aria-label", b.title); });
    $("vlUp").style.display = enCarpeta ? "" : "none";
  }
  const folderIc = (f, cls = "") => `<span class="vlfold ${cls}"${f && f.color ? ` style="--fc:${esc(f.color)}"` : ""}></span>`;
  function renderTree() {
    const node = (pid, d) => sortItems(kidsF(pid)).map(f => {
      const kids = kidsF(f.id).length, op = X.open.has(f.id);
      return `<div class="vltn${f.id === X.cur ? " on" : ""}" data-go="${f.id}" data-drop="${f.id}" style="padding-left:${4 + d * 14}px">
        <button class="vltog" data-tog="${f.id}"${kids ? "" : " style=\"visibility:hidden\""} tabindex="-1">${op ? "▾" : "▸"}</button>${folderIc(f, "s")}<span class="vltnn">${esc(f.name)}</span></div>${op && kids ? node(f.id, d + 1) : ""}`;
    }).join("");
    $("vlTree").innerHTML = `<div class="vltn${!X.cur ? " on" : ""}" data-go="" data-drop="" style="padding-left:4px"><span class="vltog"></span>📚 <span class="vltnn">${esc(t("vlTitle"))}</span></div>` + node("", 1);
  }
  const subOf = x => x.k === "s" ? t("vlNCards", { n: x.n || 0 }) + (textCols(x).length ? " · " + langsOf(x) : "") : t("vlNItems", { n: kidsF(x.id).length + kidsS(x.id).length });
  /* v0.39-b3: sin portada elegida, la primera imagen de las tarjetas (campo pa, guardado al guardar en el editor; los sets antiguos se rellenan una vez) */
  const coverOf = s => { if (s.cover && V.hasImg(s.cover)) return s.cover; if (s.id && !s.cover) paCheck(s.id); return s.pa && V.hasImg(s.pa) ? s.pa : ""; };
  const PA = { q: [], run: false, done: new Set() };
  function paCheck(id) { const s = S[id]; if (!s || s.pa !== undefined || PA.done.has(id) || !V.imgsReady()) return; PA.done.add(id); PA.q.push(id); if (!PA.run) setTimeout(paRun, 400); }
  async function paRun() { if (PA.run) return; PA.run = true;
    while (PA.q.length) { const id = PA.q.shift(); try { if (!S[id]) continue; const c = (await B.get(P("vlib/c/" + id))) || {};
      const L = Object.values(c).filter(x => x && x.img && V.hasImg(x.img)).sort((a, b) => (a.pos || 0) - (b.pos || 0)); await write({ [`s/${id}/pa`]: L.length ? L[0].img : "" }); } catch (e) { console.warn(e); } }
    PA.run = false; }
  async function setCover() {                                            // v0.39-b3: «🖼 Portada» en el editor (como los sets)
    const id = await needSet(); if (!id) return; const s = S[id]; if (!s) return;
    const c = await V.pickCover(s.cover || "", s.name || ""); if (c === null) return;
    await write({ [`s/${id}/cover`]: c || null, [`s/${id}/updatedAt`]: B.now() }); renderEdHead(); toast(t(c ? "vlCoverOk" : "vlCoverOff"));
  }
  async function translateModal() {
    if (!window.VDTranslate) return toast(t("vlTrNoRows"), true);
    commitPending();
    const cols = textCols(curS()).filter(c => c.lang);
    if (cols.length < 2) return toast(t("vlTrNoRows"), true);
    const first = mainCol(curS()) || cols[0], second = cols.find(c => c.id !== first.id) || cols[1];
    const opts = (omit, selected) => cols.filter(c => c.id !== omit).map(c => `<option value="${esc(c.id)}"${c.id === selected ? " selected" : ""}>${esc(c.label || langName(c.lang))} · ${esc(c.lang.toUpperCase())}</option>`).join("");
    const r = await openModal(`<h2>🌐 ${esc(t("vlTrTitle"))}</h2><p class="muted">${esc(t("vlTrNote"))}</p>
      <div class="row" style="gap:10px;flex-wrap:wrap"><label>${esc(t("vlTrSource"))}<select class="field" id="vltSource">${opts(null, first.id)}</select></label>
      <label>${esc(t("vlTrTarget"))}<select class="field" id="vltTarget">${opts(first.id, second.id)}</select></label></div>
      <p class="muted" id="vltProviderNote" style="font-size:var(--t13)">${esc(t("vlTrMyMemoryInfo"))}</p>
      <div class="row"><button class="btn small acc" id="vltRun">${esc(t("vlTrRun"))}</button><span class="muted" id="vltStatus"></span></div>
      <div id="vltResults" style="max-height:48vh;overflow:auto;margin-top:8px"></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vltApply" disabled>${esc(t("vlTrApply"))}</button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => {
        let results = [], busy = false, activeController = null;
        const closeWatch = new MutationObserver(() => { if (!m.isConnected) { if (activeController) activeController.abort(); closeWatch.disconnect(); } });
        closeWatch.observe(document.body, { childList: true, subtree: true });
        const source = () => cols.find(c => c.id === m.querySelector("#vltSource").value);
        const target = () => cols.find(c => c.id === m.querySelector("#vltTarget").value);
        const paint = () => {
          const box = m.querySelector("#vltResults");
          box.innerHTML = results.map((x, i) => `<div style="border:1px solid var(--ln);border-radius:10px;padding:8px;margin:6px 0">
            <label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-vlt-use="${i}" ${x.text ? "checked" : "disabled"}>
            <span style="flex:1;min-width:0"><small class="muted">${esc(x.sourceText)}${x.origin ? ` · ${esc(x.origin)}` : ""}</small>${x.text ? `${x.choices && x.choices.length > 1 ? `<select class="field w" data-vlt-alt="${i}" aria-label="${esc(t("vlTrAlternatives"))}">${x.choices.map((a, j) => `<option value="${j}"${j === 0 ? " selected" : ""}>${esc(a.text)}${a.quality ? ` · ${a.quality}%` : ""}</option>`).join("")}</select>` : ""}<input class="field w" data-vlt-text="${i}" value="${esc(x.text)}" aria-label="${esc(t("vlTrSuggestion"))}">` : `<span class="msg bad">${esc(x.error || t("vlTrFail", { n: 1 }))}</span>`}</span></label></div>`).join("");
          const n = results.filter(x => x.text).length;
          m.querySelector("#vltApply").disabled = !n || busy;
          if (!busy && n) m.querySelector("#vltStatus").textContent = t("vlTrReady", { n });
          box.querySelectorAll("[data-vlt-alt]").forEach(sel => { sel.onchange = () => { const i = Number(sel.dataset.vltAlt), x = results[i]; if (x && x.choices) { const input = box.querySelector(`[data-vlt-text="${i}"]`); if (input) input.value = x.choices[Number(sel.value)].text; } }; });
        };
        m.querySelector("#vltSource").addEventListener("change", e => {
          const other = m.querySelector("#vltTarget"); if (other.value === e.target.value) other.innerHTML = opts(e.target.value, cols.find(c => c.id !== e.target.value)?.id);
        });
        m.querySelector("#vltTarget").addEventListener("change", e => {
          const other = m.querySelector("#vltSource"); if (other.value === e.target.value) other.innerHTML = opts(e.target.value, cols.find(c => c.id !== e.target.value)?.id);
        });
        m.querySelector("#vltRun").onclick = async () => {
          if (busy) return;
          const modalOpen = () => !!m.querySelector("#vltResults");
          const src = source(), dst = target(), provider = "mymemory";
          if (!src || !dst || src.id === dst.id) return;
          const rows = realRows().filter(x => (!ED.sel.size || ED.sel.has(x.id)) && String(x.v[src.id] || "").trim() && !String(x.v[dst.id] || "").trim());
          if (!rows.length) { results = []; m.querySelector("#vltStatus").textContent = t("vlTrNoRows"); paint(); return; }
          let limited = false, net = 0;                                                     // solo MyMemory va por tandas de 25
          results = []; busy = true; m.querySelector("#vltApply").disabled = true;
          m.querySelector("#vltStatus").textContent = t("vlTrWorking");
          let hitLimit = false;
          for (const row of rows) {
            if (!modalOpen()) break;
            const sourceText = ((row.a[src.id] ? row.a[src.id] + " " : "") + (row.v[src.id] || "")).trim();
            const sl = lgOf(row, src), dl = lgOf(row, dst); if (!sl || !dl || sl === dl) continue;
            const loc = (await VDTr.options(row.v[src.id], sl, dl, row.a[src.id])).list;                    // 15B/15C: tus traducciones → diccionario → MyMemory
            if (loc.length) { results.push({ id: row.id, sourceText, text: DIC().limpio(loc[0].t, dl), provider: loc[0].own ? "own-bank" : "dict", origin: loc[0].own ? loc[0].set || t("vlTrOwnBank") : t("trDict"), choices: loc.slice(0, 8).map(x => ({ text: DIC().limpio(x.t, dl), quality: 0 })) }); continue; }
            if (hitLimit || net++ >= 25) { limited = true; continue; }
            activeController = new AbortController();
            try {
              const out = await VDTranslate.translate({ text: sourceText, source: sl, target: dl, provider, signal: activeController.signal });
              const choices = [{ text: out.text, quality: 0 }, ...(out.matches || [])].filter((x, i, a) => a.findIndex(y => y.text.toLowerCase() === x.text.toLowerCase()) === i);
              results.push({ id: row.id, sourceText, text: out.text, provider: out.provider, choices });
            } catch (err) {
              const code = err && err.message || "";
              if (code === "mymemory_limit") hitLimit = true;
              if (code === "AbortError" || code === "aborted") break;
              const error = code === "mymemory_too_long" ? t("vlTrTooLong") : code === "mymemory_limit" ? t("vlTrMyMemoryLimit") : provider === "google" ? t("vlTrGoogleFail") : t("vlTrFail", { n: 1 });
              results.push({ id: row.id, sourceText, text: "", error });
            }
          }
          activeController = null; busy = false; if (!modalOpen()) return;
          paint(); if (hitLimit) m.querySelector("#vltStatus").textContent = t("vlTrMyMemoryLimit"); else if (limited) m.querySelector("#vltStatus").textContent += " " + t("vlTrMax", { n: 25 });
        };
        m.querySelector("#vltApply").onclick = () => {
          const dst = target(); if (!dst) return;
          const changes = results.map((x, i) => ({ ...x, use: m.querySelector(`[data-vlt-use="${i}"]`)?.checked, value: m.querySelector(`[data-vlt-text="${i}"]`)?.value.trim() || "" })).filter(x => x.text && x.use && x.value);
          if (!changes.length) { m.querySelector("#vltStatus").textContent = t("vlTrNoApply"); return; }
          pushHist(); changes.forEach(x => { const row = ED.rows.find(y => y.id === x.id); if (!row || String(row.v[dst.id] || "").trim()) return;
            let value = x.value;
            if (dst.art && dst.lang === "es" && window.VI && VI.partirArt) { const p = partir(dst, value); if (p.art) { row.a[dst.id] = p.art; value = p.w; } }
            row.v[dst.id] = value; row.tr[dst.id] = { provider: x.provider || provider, at: Date.now() };
          });
          const n = changes.length; afterStructural(); done(n);
        };
      } });
    if (r) toast(t("vlTrDone", { n: r }));
  }
  function smallIcon(x) {
    if (x.k === "f") return folderIc(x);
    const c = coverOf(x); return c ? `<img class="vlsic" data-img="${c}" alt="">` : PORTADA.html(x.name, x.id);
  }
  function bigIcon(x) {
    if (x.k === "f") return `<div class="vlbig">${folderIc(x, "b")}</div>`;
    const c = coverOf(x); return `<div class="vlbig">${c ? `<img data-img="${c}" alt="">` : PORTADA.html(x.name, x.id)}</div>`;
  }
  function itemCls(k) { return `vlit${X.sel.has(k) ? " sel" : ""}${X.focus === k ? " foc" : ""}${X.clip && X.clip.mode === "cut" && X.clip.keys.includes(k) ? " cut" : ""}`; }
  function renderPane() {
    const list = listItems(), q = X.q.trim(); X.items = list.map(key); X.lastClick = { k: "", at: 0 };
    const dr = fine() ? ' draggable="true"' : "";
    if (!ready.f || !ready.s) { $("vlPane").innerHTML = `<div class="empty muted">${esc(t("loading"))}</div>`; return; }
    if (!list.length) { $("vlPane").innerHTML = `<div class="empty muted vlempty">${esc(t(q ? "vlNoResults" : X.cur ? "vlEmptyFolder" : "vlEmptyRoot"))}</div>`; return; }
    if (X.view === "icons") $("vlPane").innerHTML = `<div class="vlgrid">${list.map(x => { const k = key(x);
      return `<div class="${itemCls(k)} vltile" data-k="${k}"${dr}${x.k === "f" ? ` data-drop="${x.id}"` : ""} title="${esc(x.name)}">${bigIcon(x)}<div class="vlnm">${esc(x.name)}${x.pub ? " 🔗" : ""}${x.comu && window.COM ? " " + esc(COM.marca(x).split(" ")[0]) : ""}</div><div class="vlsub">${esc(q ? pathText(x) : subOf(x))}</div><button type="button" class="vlmas" data-ra="more" tabindex="-1" aria-label="${esc(t("actions"))}: ${esc(x.name)}">⋯</button></div>`; }).join("")}</div>`;
    else $("vlPane").innerHTML = `<div class="vlrow vlhd"><span></span><span>${esc(t("vlColName"))}</span><span>${esc(t("vlColCards"))}</span><span class="vlhm">${esc(t(q ? "vlColWhere" : "vlColLangs"))}</span><span class="vlhm">${esc(t("vlColMod"))}</span></div>` +
      list.map(x => { const k = key(x);
        return `<div class="${itemCls(k)} vlrow${x.k === "f" ? " esf" : ""}" data-k="${k}"${dr}${x.k === "f" ? ` data-drop="${x.id}"` : ""}><span class="vlic">${smallIcon(x)}</span><span class="vlnm">${esc(x.name)}${x.pub ? ` <span title="${esc(t("vlPublished"))}">🔗</span>` : ""}${x.comu && window.COM ? ` <span title="${esc(COM.marca(x))}">${esc(COM.marca(x).split(" ")[0])}</span>` : ""}</span>
          <span class="vlnum">${x.k === "s" ? (x.n || 0) + `<i class="solom"> ${esc(t("vlNCards", { n: "" }).trim())} · ${esc(langsOf(x))}</i>` : esc(t("vlNItems", { n: kidsF(x.id).length + kidsS(x.id).length }))}</span><span class="vlhm">${esc(q ? pathText(x) : x.k === "s" ? langsOf(x) : "")}</span><span class="vlhm">${esc(fmtDate(x.updatedAt))}</span><span class="vlact">${x.k === "s" ? `<button type="button" class="btn small" data-ra="ver" tabindex="-1">👁 ${esc(t("vlVer"))}</button><button type="button" class="btn small" data-ra="set" tabindex="-1">➕ ${esc(t("s14bCreate"))}</button>` : ""}</span><button type="button" class="vlmas" data-ra="more" tabindex="-1" aria-label="${esc(t("actions"))}: ${esc(x.name)}">⋯</button></div>`; }).join("");
    V.hydrate($("vlPane"), true);
  }
  function refreshSel() {
    $("vlPane").querySelectorAll("[data-k]").forEach(el => el.className = itemCls(el.dataset.k) + (el.classList.contains("vltile") ? " vltile" : " vlrow") + (el.classList.contains("esf") ? " esf" : ""));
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
    if (ED && await closeEd(true) === false) return;
    X.cur = id; X.q = ""; if ($("vlQ")) $("vlQ").value = ""; X.sel.clear(); X.anchor = null; X.focus = null; X.selMode = false; X.drawer = false;
    expandTo(id); render(); if (push) V.navPush();
  }
  /* la carpeta de al lado, en el orden de la lista (el «Atrás» del navegador sigue siendo el historial) */
  const lado = d => { if (!X.cur) return null; const L = sortItems(kidsF(fPar(X.cur))), i = L.findIndex(f => f.id === X.cur); return i < 0 ? null : L[i + d] || null; };
  const back = () => { const f = lado(-1); if (f) go(f.id); }, fwd = () => { const f = lado(1); if (f) go(f.id); };
  async function up() { if (ED) return closeEd(); if (X.cur) go(fPar(X.cur)); }
  function openItem(k) { const p = parseKey(k); if (p.k === "f") go(p.id); else openEd(p.id); }
  const navState = () => ({ vf: X.cur, vs: ED && !ED.draft && S[ED.id] ? ED.id : null });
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
        if (s.vb) items.push({ label: "🖥 " + t("vbClase"), run: () => vbClase(one.id) }, { label: "➕ " + t("vbSolas"), run: () => vbSet(one.id) });
        items.push({ label: "🃏 " + t("vlFc"), run: () => openFc(one.id) }, { label: (s.pub ? "▦ " + t("libShowQR") : "🔗 " + t("vlPublish")), run: () => qrSet(one.id) });
        if (s.pub) items.push({ label: t("copyLink"), run: () => linkSet(one.id) }, { label: "↻ " + t("fcUpdate"), run: () => publish(one.id) }, { label: t("fcRevoke"), run: () => revoke(one.id) });
        items.push({ label: t("exportBtn"), run: () => exportModal([one.id]) });
        items.push({ label: "🎮 " + t("vlMkAct"), run: () => V.newActivity([one.id]) });
        if (window.PLTS) items.push({ label: "▶ 🧩 " + t("tplPlayFc"), run: () => PLTS.openFlash([one.id]) });           // 3A (E4): plantillas con sus palabras, sin copiar
        if (window.CL) items.push({ label: "🧲 " + t("clFromT"), run: () => CL.fromFlash([one.id]) });                       // 14F (P1): copia en una actividad de clase
      }
      const loc = window.OFF && OFF.on(), fijo = loc && sel.some(x => OFF.orig("vlib/" + x.k, x.id));                                       // 16D: sin conexión no se publica, y lo de la copia no se toca
      if (loc) for (let i = items.length - 1; i >= 0; i--) if ([t("vlPublish"), t("libShowQR"), t("copyLink"), t("fcUpdate"), t("fcRevoke")].some(x => items[i].label.endsWith(x))) items.splice(i, 1);
      if (one && !fijo) items.push({ label: t("rename") + sc("F2"), run: () => rename(one.k, one.id) });
      if (one && one.k === "f" && !fijo) items.push({ label: "🎨 " + t("vlColor"), run: () => colorModal(one.id) });
      items.push({ label: t("duplicate"), run: () => duplicate(sel) }, { label: "⧉ " + t("vlCopy") + sc("Ctrl+C"), run: () => setClip("copy") }, ...(fijo ? [] : [{ label: "✂ " + t("vlCut") + sc("Ctrl+X"), run: () => setClip("cut") }]));
      if (X.clip && one && one.k === "f") items.push({ label: "📋 " + t("vlPasteInto"), run: () => paste(pasteTo) });
      if (!fijo) items.push({ label: t("moveTo"), run: () => moveModal(sel) });
      if (!one && sel.some(x => x.k === "s")) items.push({ label: t("exportBtn"), run: () => exportModal(sel.filter(x => x.k === "s").map(x => x.id)) });
      if (!one && sel.some(x => x.k === "s")) items.push({ label: "🎮 " + t("vlMkAct"), run: () => V.newActivity(sel.filter(x => x.k === "s").map(x => x.id)) });
      if (!one && sel.some(x => x.k === "s") && window.PLTS) items.push({ label: "▶ 🧩 " + t("tplPlayFc"), run: () => PLTS.openFlash(sel.filter(x => x.k === "s").map(x => x.id)) });
      if (!one && sel.some(x => x.k === "s") && window.CL) items.push({ label: "🧲 " + t("clFromT"), run: () => CL.fromFlash(sel.filter(x => x.k === "s").map(x => x.id)) });
      if (!fine() && !X.selMode) items.push({ label: "☑ " + t("vlSelectMode"), run: () => { X.selMode = true; refreshSel(); } });
      if (one && one.k === "s" && window.COM) items.push(...COM.menu("f", one.id));                                                // v0.42: 🌍 Comunidad
      if (!fijo) items.push({ label: "🗑 " + t("delete") + sc("Supr"), bad: true, run: () => trashItems(sel) });
    }
    openMenu(anchor, items);
  }
  function moreMenu(anchor) {
    openMenu(anchor, [
      ...(innerWidth < 900 && !X.cur ? [{ label: "🗂 " + t("vlTree"), run: () => { X.drawer = true; $("vlMain").classList.add("drawer"); } }] : []),      // en la carpeta de arriba no hay barra de ruta: el árbol, aquí
      ...(innerWidth < 900 ? [{ label: "📁 " + t("vlNewFolder"), run: () => newFolder(X.cur) }, { label: t("importBtn"), run: () => $("vlFile").click() }] : []),      // v0.44-b2: en el móvil, dentro de ⋯
      ...(window.OFF && OFF.on() ? [] : [{ label: "🔄 " + t("vlMigBtn"), run: migrate }, { label: "💾 " + t("vlBackupFull"), run: fullBackup }]),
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
  async function createSet(pid, name, cols, cards, extra) {
    const id = rid(), now = B.now();
    const map = { ["s/" + id]: { name: uniqueName(pid, name, "s"), folder: pid, cols, fc: defFc(cols), n: Object.keys(cards || {}).length, order: nextOrd(pid), createdAt: now, updatedAt: now, ...(extra || {}) } };
    if (cards && Object.keys(cards).length) { map["c/" + id] = cards; if (window.BIB) setTimeout(() => S[id] && aBib(id, S[id], {}, cards), 0); }      // 16B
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
    const cpS = (sid, folder, top) => { const nid = rid(), { pub, pubAt, pubAt0, comu, vis, ...rest } = S[sid];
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
  const veta = L => !!(window.OFF && OFF.on() && OFF.veta(L.map(x => ["vlib/" + x.k, x.id])));      // 16D
  async function trashItems(items, { ask = true } = {}) {
    items = items.filter(it => getNode(it.k, it.id)); if (!items.length || veta(items)) return;
    const { fs, ss } = collect(items), one = items.length === 1 ? items[0] : null;
    if (ask) {
      const msg = one ? (one.k === "f" ? t("vlDelFolderQ", { name: nameOf(one.k, one.id), f: fs.size - 1, s: ss.size }) : t("vlDelSetQ", { name: nameOf(one.k, one.id) })) : t("vlDelManyQ", { n: items.length, s: ss.size });
      if (!await confirmBox(msg + (window.COM ? COM.avisoBorrar([...ss].map(id => S[id])) : ""), t("delete"))) return;
    }
    if (ED && ss.has(ED.id)) { await saveNow(); ED = null; } if (window.NUEVO) ss.forEach(id => NUEVO.olvida("fc", id));
    const data = { vlib: 1, roots: items.map(({ k, id }) => ({ k, id })), f: {}, s: {}, c: {} }, map = {};
    for (const id of fs) { data.f[id] = F[id]; map["f/" + id] = null; }
    for (const id of ss) {
      if (window.COM) await COM.borrado("f", id, S[id]); data.s[id] = { ...S[id] }; delete data.s[id].comu; if (S[id].comu) delete data.s[id].vis; const c = await B.get(P("vlib/c/" + id)); if (c) data.c[id] = c;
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
    const r = await openModal(`<h2>${esc(t("moveTo"))} (${items.length})</h2><select class="field w" id="vlMv" size="10" style="font-size:var(--tx)">${folderSelect(X.cur, excl)}</select>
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
    $("vlView").onclick = toggleView; $("vlUndo").onclick = undo; $("vlMore").onclick = e => { e.stopPropagation(); moreMenu(e.currentTarget); };
    $("vlQ").oninput = e => { X.q = e.target.value; X.sel.clear(); renderPath(); renderPane(); renderStatus(); };
    wireEd(); if (root._oidos) return; root._oidos = true;          // v0.45 (fallo 40): lo de abajo escucha en #pVlib, que no se rehace al cambiar de idioma; repetido, cada clic contaba dos veces
    root.addEventListener("click", e => {
      if (e.target.closest("#vlMigB")) return migrate();
      if (e.target.closest("#vlMigX")) { LSset("vlMigHide", true); return renderBanner(); }
      if (e.target.closest("#vlSelEnd")) { X.selMode = false; X.sel.clear(); return refreshSel(); }
      const bk = e.target.closest("[data-bk]");
      if (bk) { const a = bk.dataset.bk, sel = selItems(); if (a === "copy") setClip("copy"); else if (a === "cut") setClip("cut"); else if (a === "move") moveModal(sel); else if (a === "del") trashItems(sel); return; }
      const tg = e.target.closest("[data-tog]"); if (tg) { e.stopPropagation(); const id = tg.dataset.tog; X.open.has(id) ? X.open.delete(id) : X.open.add(id); LSset("vlOpen", [...X.open]); return renderTree(); }
      const g = e.target.closest("[data-go]"); if (g && (e.target.closest("#vlTree") || e.target.closest("#vlPath"))) return go(g.dataset.go);
      if (ED) return;
      const ra = e.target.closest("[data-ra]");                                            // v0.44-b2: Ver · Crear set · ⋯ de cada fila
      if (ra) { e.stopPropagation(); lp.touch = false; const kk = ra.closest("[data-k]").dataset.k, id = parseKey(kk).id; if (ra.dataset.ra === "ver") return openFc(id); if (ra.dataset.ra === "set") return S[id] && S[id].vb && VBU ? vbSet(id) : V.newActivity([id]); return ctxMenu(ra, kk); }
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
      else if (it && aMano() && !X.q && !X.sel.has(it.dataset.k)) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; it.classList.add("dropbefore"); }
    });
    root.addEventListener("dragleave", e => { if (e.target.classList) e.target.classList.remove("dropinto", "dropbefore"); });
    root.addEventListener("drop", async e => {
      if (ED) return;
      if (!X.drag && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length && e.target.closest("#vlPane")) { e.preventDefault(); return importFiles([...e.dataTransfer.files], X.cur); }
      if (!X.drag) return; e.preventDefault(); clearDrop();
      const items = X.drag; X.drag = null;
      const d = e.target.closest("[data-drop]"), it = e.target.closest("#vlPane [data-k]");
      if (d) return (e.ctrlKey || e.altKey || e.metaKey) ? copyItems(items, d.dataset.drop) : moveItems(items, d.dataset.drop);
      if (it && aMano()) return reorder(items, it.dataset.k);
    });
    root.addEventListener("dragend", () => { X.drag = null; clearDrop(); });
  }
  /* teclado del explorador y del editor */
  document.addEventListener("keydown", e => {
    if (!e.key || !visibleNow() || $("modal").classList.contains("on") || document.querySelector(".ovl")) return;
    if ($("menu").classList.contains("on")) return;
    const inField = !!(e.target.closest && e.target.closest("input,textarea,select,[contenteditable]"));
    const mod = e.ctrlKey || e.metaKey, k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (ED) {
      if (e.target.closest && e.target.closest("#vlEdTitle,#vlEdDesc,#vlPP")) return;              // 14A: deshacer del propio campo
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

  /* ======================= EDITOR DE SET (14A: tipo Quizlet) =======================
     Sin ventana previa: «＋ Nuevas flashcards» abre el editor como BORRADOR (ED.draft): no se crea nada en la base hasta que se escribe
     el título o la primera palabra (si se sale sin nada, no queda un set vacío). Cabecera: título · descripción · idiomas (2 visibles,
     el resto al desplegar ▸ cada fila) · 🔒/🌐 · importar a la vista (pegar en el propio editor, Excel/CSV, JSON, imágenes → palabras).
     Fila: nº · 🖼 · palabra · traducción · 🔊 · ⋮⋮ · 🗑 · ▸. Teclado: Ctrl+Enter = tarjeta nueva debajo · Enter/Mayús+Enter = bajar/subir ·
     Alt+↑/↓ = mover · Ctrl+Z/Y. Pegar varias líneas en una casilla las reparte en filas. */
  const VI = window.VImport;
  const normRow = r => ({ id: r.id || rid(), v: { ...(r.v || {}) }, a: { ...(r.a || {}) }, sy: { ...(r.sy || {}) }, tr: { ...(r.tr || {}) }, lg: { ...(r.lg || {}) }, img: r.img || "", imgM: !!r.imgM, ex: r.ex || null, pos: r.pos || 0 });
  const blankRow = () => normRow({});
  const rowEmpty = r => !Object.values(r.v).some(x => String(x || "").trim());
  const snap = () => JSON.stringify(ED.rows);
  const curS = () => ED ? (ED.draft || S[ED.id]) : null;                      // el set del editor (o el borrador)
  const MOV = window.matchMedia("(max-width:640px)"), nVis = () => MOV.matches ? 2 : MAXC;                      // v0.41-b2: en el ordenador, una columna por idioma; en el móvil, dos y el resto en ▸
  const visCols = s => textCols(s).slice(0, nVis()), hidCols = s => textCols(s).slice(nVis());
  MOV.addEventListener && MOV.addEventListener("change", () => { if (ED && !ED.loading && $("vlTab")) { commitPending(); renderRows(); } });
  const realRows = () => ED.rows.filter(r => !rowEmpty(r));
  function ensureBlank() { const l = ED.rows[ED.rows.length - 1]; if (!l || !rowEmpty(l)) ED.rows.push(blankRow()); }
  const autoSyl = s => s && window.Silabeo ? window.Silabeo.split(s).syl : "";
  function autoImg(r) {
    const s = curS(); if (!imgCol(s) || r.imgM) return false;
    const m = mainCol(s), w = m ? (r.v[m.id] || "").trim() : "", c = w ? V.imgsByKey(w) : [];
    const v = c.includes(r.img) ? r.img : (c[0] || ""); if (v !== (r.img || "")) { r.img = v; return true; } return false;
  }
  const newED = (id, extra) => Object.assign({ id, draft: null, rows: [], hist: [], fut: [], pre: null, timer: null, sel: new Set(), last: null, loading: false, open: new Set(), selMode: false, metaP: null, panel: false }, extra || {});
  async function newSet(pid, tipo) {                                                    // tipo: "n" palabras (artículo) · "v" verbos (pronombre) · "o" frases y otras (nada)
    pid = pid && F[pid] ? pid : "";
    if (window.NUEVO && !await NUEVO.salir()) return; if (ED && await closeEd(true) === false) return;
    if (!tipo) { tipo = window.VDM_LISTA || (await vbu() ? await VBU.elegir() : "n"); if (!tipo) return; }                    // VDM_LISTA: solo en las pruebas, como VDM_NUEVO (sin preguntar)
    if (tipo === "v" && !await vbu()) return toast(t("loadError"), true);
    const ll = LSget("vlLangs", ["es", "et"]), l1 = LANGS.includes(ll[0]) && ll[0] ? ll[0] : "es", l2 = LANGS.includes(ll[1]) && ll[1] && ll[1] !== l1 ? ll[1] : (l1 === "et" ? "es" : "et");
    const otro = l1 === "es" ? l2 : l1, cols = tipo === "v" ? [mkCol("es", { art: "pro", syl: false }), mkCol(otro)] : [imgColDef(), mkCol(l1), mkCol(l2)];
    if (tipo === "o") cols.forEach(c => { delete c.art; delete c.syl; }); if (tipo === "v") delete cols[0].syl;
    ED = newED(rid(), { u0: X.undo.length, draft: { name: "", desc: "", vis: "", folder: pid, cols, fc: defFc(cols), ...(tipo === "v" ? { vb: { inf: "", tipo: "n", f: "2", reg: LSget("vdmVbReg", "es") === "am" ? "am" : "es", num: 1, ...(LSget("vdmVbPer", "") ? { per: LSget("vdmVbPer", "") } : {}) } } : {}) } });
    X.cur = pid; X.sel.clear(); X.q = ""; if ($("vlQ")) $("vlQ").value = ""; expandTo(pid); ensureBlank(); if (window.NUEVO) NUEVO.nuevo("fc", ED.id); render(); buildEd(); V.navPush(); window.scrollTo(0, 0);
    setTimeout(() => { const ti = $("vbInf") || $("vlEdTitle"); if (ti) ti.focus(); }, 30);
  }
  /* el borrador pasa a ser un set de verdad (al escribir el título o la primera palabra) */
  async function materialize() {
    if (!ED || !ED.draft) return true;
    const d = ED.draft; if (!String(d.name || "").trim() && !realRows().length) return false;
    const now = B.now(), pid = d.folder && F[d.folder] ? d.folder : "", id = ED.id;
    const meta = { name: uniqueName(pid, String(d.name || "").trim() || t("vlUntitled"), "s"), folder: pid, cols: d.cols, fc: d.fc || defFc(d.cols), n: 0, order: nextOrd(pid), createdAt: now, updatedAt: now };
    if (d.desc && d.desc.trim()) meta.desc = d.desc.trim(); if (d.vis === "pub") meta.vis = "pub"; if (d.vb) meta.vb = d.vb;
    const pr = write({ ["s/" + id]: meta });                       // write() pone el set en S al momento: otro guardado a la vez ya no crea otro
    ED.draft = null; pushUndo(t("vlNewSet"), () => hardDelete([{ k: "s", id }]));
    try { await pr; } catch (e) { if (ED && ED.id === id && !S[id]) ED.draft = d; throw e; }
    return true;
  }
  async function openEd(id, { push = true } = {}) {
    const s = S[id]; if (!s) return;
    if (ED && await closeEd(true) === false) return;
    ED = newED(id, { loading: true }); if (window.NUEVO) NUEVO.abre("fc", id);
    X.cur = sFol(s); X.sel.clear(); X.q = ""; if ($("vlQ")) $("vlQ").value = ""; expandTo(X.cur); render(); if (push) V.navPush();
    $("vlEd").innerHTML = `<p class="muted">${esc(t("loading"))}</p>`;
    const cards = await B.get(P("vlib/c/" + id)) || {}; if (s.vb) await vbu();
    if (!ED || ED.id !== id) return;
    ED.bib0 = JSON.parse(JSON.stringify(cards));
    ED.rows = Object.entries(cards).map(([cid, c]) => normRow({ ...c, id: cid })).sort((a, b) => (a.pos || 0) - (b.pos || 0));
    ED.loading = false; ensureBlank();
    let ch = false; ED.rows.forEach(r => { if (r.img && !V.hasImg(r.img)) { r.img = ""; r.imgM = false; ch = true; } if (autoImg(r)) ch = true; });
    if (s.vb && VBU && !RO() && separaVb(s)) ch = true;                                          // v0.44-b6.1: «él/ella» → él y ella
    buildEd(); window.scrollTo(0, 0); if (ch) scheduleSave();
  }
  async function closeEd(silent) {
    if (!ED) return; if (window.NUEVO && !await NUEVO.salir()) return false; if (!ED) { render(); if (!silent) V.navPush(); return; }
    commitPending(); if (ED.timer || ED.draft || ED.metaP) await saveNow();
    ED = null; render(); if (!silent) V.navPush();
  }
  /* v0.41-b2 · lo que necesita js/nuevo.js de unas flashcards recién creadas */
  const nuevoEd = {
    flush: async id => { if (ED && ED.id === id) { commitPending(); if (ED.timer || ED.draft || ED.metaP) await saveNow(); } return true; }, hay: id => !!S[id], nombre: id => nameOf("s", id), pinta: () => {},
    bib: async id => Object.keys((await rawOf(id)) || {}).map(c => `fc|${id}|${c}|pi`),
    borrar: async id => { if (ED && ED.id === id) { clearTimeout(ED.timer); if (ED.u0 !== undefined) X.undo.length = Math.min(X.undo.length, ED.u0); ED = null; } await hardDelete([{ k: "s", id }]); rawSet(id, null); render(); }
  };
  const tb = () => $("vlTab") && $("vlTab").querySelector("tbody");
  const trOf = r => tb() && tb().querySelector(`tr[data-id="${CSS.escape(r.id)}"]`);
  function setSave(cls, txt) { const e = $("vlSave"); if (e) { e.className = "vlsave " + cls; e.textContent = txt; } }
  const langOpts = (sel, label) => LANGS.map(l => `<option value="${l}"${l === (sel || "") ? " selected" : ""}>${esc(l ? langName(l) : (label || langName("")))}</option>`).join("");
  function buildEd() {
    if (!ED) return; const s = curS(); if (!s) return;
    $("vlEd").innerHTML = `
      <div class="edtop"><button class="btn small" id="vlEdBack" aria-label="${esc(t("back").replace(/^\W+/u, ""))}">${esc(t("back")).replace(/^(\S+)\s+(.+)$/, "$1<span class=\"nvtx\"> $2</span>")}</button>${ED.draft || !window.NAV ? "" : NAV.html("fc", ED.id)}<span class="sp"></span><span id="vlSave" class="vlsave"></span><button class="btn small acc" id="vlEdSave">${esc(t("save"))}</button></div>
      <div class="vlhead">
        <input class="field vltitle" id="vlEdTitle" maxlength="80" autocomplete="off" placeholder="${esc(t("vlTitlePh"))}" aria-label="${esc(t("vlSetName"))}">
        <input class="field vldesc" id="vlEdDesc" maxlength="300" autocomplete="off" placeholder="${esc(t("vlDescPh"))}" aria-label="${esc(t("vlDesc"))}">
        <div class="vlhrow">
          <div class="vllangs"><span class="muted">${esc(t("vlLangs"))}</span><select class="field" id="vlEdL1" aria-label="${esc(t("vlLang1"))}"></select><button class="btn icon" id="vlEdSwap" title="${esc(t("vlSwap"))}">⇄</button><select class="field" id="vlEdL2" aria-label="${esc(t("vlLang2"))}"></select><span id="vlEdLx" class="vlxls"></span><button class="btn small" id="vlEdLAdd">＋ ${esc(t("vlLangAdd"))}</button></div>
          <button class="btn small" id="vlEdCover" title="${esc(t("vlCoverH"))}">🖼 ${esc(t("vlCover"))}<span id="vlEdCovI"></span></button>
          <span class="sp"></span>
        </div>
        <div class="muted vlmeta" id="vlEdMeta"></div>
      </div>
      ${s.vb && VBU ? `<div class="vbpan" id="vlVb"></div><div class="row vbacts"><button class="btn" id="vbClase">🖥 ${esc(t("vbClase"))}</button><button class="btn" id="vbSet">➕ ${esc(t("s14bCreate"))}</button><button class="btn" id="vbTr">🌐 ${esc(t("vbTr"))}</button><span class="sp"></span><button class="btn" id="vbLista"></button></div><div class="vbdos" id="vlVbT"></div>` : ""}
      <div class="vlimp">
        <span class="muted vlimpl">${esc(t("vlImport"))}</span>
        <button class="btn small acc" id="vlEdPaste">📋 ${esc(t("vlPasteList"))}</button>
        <button class="btn small" id="vlEdImp">📊 ${esc(t("vlExcelCsv"))}</button><input type="file" id="vlEdFile" accept=".csv,.tsv,.txt,.xlsx,.xls" hidden>
        <button class="btn small" id="vlEdJson">{ } JSON</button><input type="file" id="vlEdJsonF" accept=".json,.txt,application/json" hidden>
        <button class="btn small" id="vlEdImgs">🖼 ${esc(t("vlImgWords"))}</button><input type="file" id="vlEdImgF" accept="image/*" multiple hidden>
        <button class="btn small" id="vlEdTranslate">🌐 ${esc(t("vlTranslate"))}</button>
        <button class="btn small" id="vlEdTrConfirmAll" disabled>✔ ${esc(t("vlTrConfirmAll"))}</button>
        <span class="sp"></span>
        <button class="btn icon" id="vlEdUndo" title="Ctrl+Z">↶</button><button class="btn icon" id="vlEdRedo" title="Ctrl+Y">↷</button>
        <button class="btn small" id="vlEdFc">🃏 ${esc(t("vlFc"))}</button>${window.PLTS ? `<button class="btn small" id="vlEdTpl" title="${esc(t("tplPlayFc"))}">▶ 🧩</button>` : ""}
        <button class="btn small" id="vlEdPub"></button>
        <button class="btn icon" id="vlEdMore" title="${esc(t("actions"))}">⋯</button>
      </div>
      <div id="vlImpMsg"></div>
      <div class="vlpp" id="vlPP" style="display:none"></div>
      <div class="selbar" id="vlEdSel"><b id="vlEdSelN"></b><span class="sp"></span><button class="btn small acc" id="vlEdSelSet" title="${esc(t("b7SelSetH"))}">🎮 ${esc(t("b7SelSet"))}</button><button class="btn small" id="vlEdSelCp">⧉ ${esc(t("vlCardsCopy"))}</button><button class="btn small" id="vlEdSelMv">➜ ${esc(t("vlCardsMove"))}</button><button class="btn small bad" id="vlEdSelDel">🗑 ${esc(t("delete"))}</button><button class="btn small" id="vlEdSelX">✕</button></div>
      <div class="twrap"><table class="ed vltab" id="vlTab"><thead></thead><tbody></tbody></table></div>
      <div class="row vladd"><button class="btn" id="vlEdAdd">＋ ${esc(t("vlAddCard"))}</button><span class="muted vlkbd">Ctrl+Enter</span><span class="sp"></span><span class="muted" id="vlEdCount"></span></div>
      <p class="muted" style="font-size:var(--t13)">${esc(t("vlEdHelp14"))}</p>`;
    renderEdHead(); renderRows();
    if (ED.panel) openPaste(true); soloVer();
  }
  /* 16D · sin conexión, las Flashcards de la copia se ven, se oyen y se juegan, pero para cambiarlas se duplican */
  function soloVer() {
    const el = $("vlEd"); if (el._ro) { el._ro.disconnect(); el._ro = null; } el.classList.toggle("rover", RO()); if (!RO()) return;
    el.insertAdjacentHTML("afterbegin", `<div class="banner cubar" id="vlRo"><span>🔒 ${esc(t("ofOrig"))}</span> <button class="btn small acc" id="vlRoD">⧉ ${esc(t("ofDup"))}</button></div>`);
    $("vlRoD").onclick = async () => { const id = ED.id, c = await copyItems([{ k: "s", id }], sFol(S[id]), { label: t("duplicate") }); if (c && c[0]) { ED = null; await openEd(c[0].id); } };
    const pon = () => el.querySelectorAll("input, select, textarea, button").forEach(x => { if (!x.disabled && !x.matches("#vlEdBack, #vlEdFc, #vlEdTpl, #vlRoD, [data-say], [data-more]")) x.disabled = true; });
    pon(); el._ro = new MutationObserver(pon); el._ro.observe(el, { childList: true, subtree: true });
  }
  function renderEdHead() {
    if (!ED || !$("vlEdTitle")) return; const s = curS(); if (!s) return;
    if (!ED.draft && S[ED.id] && window.NAV && !document.querySelector("#vlEd .edtop .nvnav, #vlEd .edtop [data-nva]")) $("vlEdBack").insertAdjacentHTML("afterend", NAV.html("fc", ED.id));      // recién creada: ‹ ›, Duplicar y Nuevo salen en cuanto se guarda
    const ti = $("vlEdTitle"), de = $("vlEdDesc"), ci = $("vlEdCovI");
    if (ci) { const c = s.cover && V.hasImg(s.cover) ? s.cover : ""; ci.innerHTML = c ? ` <img class="vlcovi" data-img="${esc(c)}" alt="">` : ""; if (c) V.hydrate(ci); }
    if (document.activeElement !== ti && !(ED.metaP && ED.metaP.name !== undefined)) ti.value = ED.draft ? ED.draft.name : (s.name || "");
    if (document.activeElement !== de && !(ED.metaP && ED.metaP.desc !== undefined)) de.value = (ED.draft ? ED.draft.desc : s.desc) || "";
    const tc = textCols(s), sig = JSON.stringify(tc.map(c => [c.id, c.lang, c.label]));
    if ($("vlEdL1").dataset.sig !== sig) {
      $("vlEdL1").dataset.sig = sig;
      $("vlEdL1").innerHTML = langOpts(tc[0] && tc[0].lang, tc[0] && tc[0].label);
      $("vlEdL2").innerHTML = tc[1] ? langOpts(tc[1].lang, tc[1].label) : `<option value="-" selected>—</option>` + langOpts("@none");
      $("vlEdSwap").disabled = tc.length < 2;
      $("vlEdLx").innerHTML = tc.slice(2).map(c => `<span class="vlxl"><select class="field" data-xl="${esc(c.id)}" aria-label="${esc(c.label)}">${langOpts(c.lang, c.label)}</select><button class="btn icon" data-xlrm="${esc(c.id)}" title="${esc(t("vlLangRm"))}">✕</button></span>`).join("");
      $("vlEdLAdd").disabled = colsOf(s).length >= MAXC;
    }
    const vis = (ED.draft ? ED.draft.vis : s.vis) === "pub" ? "pub" : "";
    $("vlEd").querySelectorAll("[data-vis]").forEach(b => b.classList.toggle("acc", b.dataset.vis === vis));
    const fp = fPath(ED.draft ? ED.draft.folder : sFol(s)).map(p => p.name).join(" › "), n = realRows().length;
    $("vlEdMeta").textContent = [fp ? "📁 " + fp : "🃏 " + t("vlTitle"), ED.draft ? t("vlDraft") : t("vlNCards", { n }), langsOf(s)].join(" · ");
    $("vlEdPub").textContent = s.pub ? "▦ " + t("vlPubQR", { code: s.pub }) : "🔗 " + t("vlPublish");
    $("vlEdCount").textContent = t("vlNCards", { n });
    if (ED.draft) setSave("wait", t("vlDraftNote"));
    renderPath();
  }
  function headHTML() {
    const s = curS(), vc = visCols(s);
    const th = c => c ? `${esc(c.label)} <small class="muted">${esc((c.lang || "").toUpperCase())}</small>` : "";
    return `<tr><th class="c-chk"><input type="checkbox" id="vlSelAll" aria-label="${esc(t("selAllTitle"))}"></th><th class="c-num">#</th><th class="c-img">🖼</th>${[...vc, ...Array(Math.max(0, 2 - vc.length)).fill(null)].map((c, k) => `<th class="c-l${k + 1}">${th(c)}</th>`).join("")}<th class="c-acts" colspan="4"></th></tr>`;
  }
  function imgCell(r) {
    return r.img && V.hasImg(r.img) ? `<button class="imgbtn has" data-pick="1" tabindex="-1" title="${esc(t("vlColImg"))}"><img data-img="${r.img}" alt=""></button>`
      : r.imgM ? `<button class="imgbtn off" data-pick="1" tabindex="-1" title="${esc(t("imgOff"))}">🚫</button>`                     // 14.0: «sin imagen» a propósito
      : `<button class="imgbtn" data-pick="1" tabindex="-1" title="${esc(t("noImage"))}">＋</button>`;
  }
  function cellHTML(c, r) {
    const cl = lgOf(r, c), own = cl !== (c.lang || "");
    const art = !c.art || own ? "" : c.lang === "es" ? `<select data-a="${esc(c.id)}" class="vlart${esPro(c) ? " pro" : ""}" tabindex="-1" aria-label="${esc(t(esPro(c) ? "vbPron" : "vlColArt"))}">${(esPro(c) ? [...new Set(["", ...((curS().vb || {}).tipo === "g" ? VERBOS.TON : VERBOS.PRO), r.a[c.id] || ""])] : ES_ARTS).map(a => `<option value="${a}"${a === (r.a[c.id] || "") ? " selected" : ""}>${a || "—"}</option>`).join("")}</select>`
      : `<input data-a="${esc(c.id)}" class="vlart" tabindex="-1" value="${esc(r.a[c.id] || "")}" placeholder="${esc(t("vlArtPh"))}" autocomplete="off" spellcheck="false">`;
    const marked = r.tr && r.tr[c.id] ? `<button type="button" class="btn small" data-tr-confirm="${esc(c.id)}" title="${esc(t("vlTrConfirm"))}" aria-label="${esc(t("vlTrConfirm"))}" style="padding:0 4px;line-height:1">🤖</button>` : "";
    return `<div class="vlcell">${art}<input data-v="${esc(c.id)}" value="${esc(r.v[c.id] || "")}" placeholder="${esc(own ? langName(cl) : c.label)}" autocomplete="off" spellcheck="false"${cl ? ` lang="${esc(cl)}"` : ""}>${marked}${cl ? `<button type="button" class="vlsay" data-say="${esc(c.id)}" tabindex="-1" title="${esc(t("vzSay", { l: langName(cl) }))}" aria-label="${esc(t("vzSay", { l: langName(cl) }))}">🔊</button>` : ""}<button type="button" class="vllg${own ? " on" : ""}" data-lg="${esc(c.id)}" tabindex="-1" title="${esc(t("trCellLang", { l: langName(cl) }))}" aria-label="${esc(t("trCellLang", { l: langName(cl) }))}">${esc((cl || "·").toUpperCase())}</button></div>`;
  }
  const canMore = s => hidCols(s).length > 0 || textCols(s).some(c => c.syl);
  function hiddenN(r, s) { return hidCols(s).filter(c => String(r.v[c.id] || "").trim()).length + textCols(s).filter(c => c.syl && String(r.sy[c.id] || "").trim()).length; }
  const moreBtn = (r, s) => { const n = hiddenN(r, s), op = ED.open.has(r.id); return canMore(s) ? `<button data-more="1" tabindex="-1" aria-expanded="${op}" title="${esc(t("vlMoreRow"))}">${op ? "▾" : "▸"}${n ? `<b>${n}</b>` : ""}</button>` : ""; };
  function rowHTML(r, i) {
    const s = curS(), blank = rowEmpty(r), sel = ED.sel.has(r.id), vc = visCols(s), op = ED.open.has(r.id);
    let h = `<tr data-id="${r.id}" class="vlr${blank ? " blank" : ""}${sel ? " selrow" : ""}${op ? " open" : ""}">
      <td class="c-chk"><input type="checkbox" data-sel="1" tabindex="-1" ${blank ? "disabled" : ""}${sel ? " checked" : ""} aria-label="${esc(t("selRow"))}"></td><td class="c-num">${blank ? "" : i + 1}</td><td class="c-img">${imgCell(r)}</td>`;
    h += Array.from({ length: Math.max(2, vc.length) }, (_, k) => `<td class="c-t c-l${k + 1}">${vc[k] ? cellHTML(vc[k], r) : ""}</td>`).join("");
    h += `<td class="drag c-drag" ${blank ? "" : 'data-drag="1"'} title="${esc(t("vlDragRow"))}">${blank ? "" : "⋮⋮"}</td>
      <td class="act c-dup"><button data-dup="1" tabindex="-1" title="${esc(t("dupRow"))}" aria-label="${esc(t("dupRow"))}">⧉</button></td><td class="act c-del"><button data-del="1" tabindex="-1" title="${esc(t("deleteRow"))}">🗑</button></td><td class="act c-more">${moreBtn(r, s)}</td></tr>`;
    if (op && canMore(s)) h += detHTML(r, s);
    return h;
  }
  function detHTML(r, s) {
    const it = hidCols(s).map(c => `<label class="vldl"><span>${esc(c.label)} <small>${esc((c.lang || "").toUpperCase())}</small></span>${cellHTML(c, r)}</label>`).join("")
      + textCols(s).filter(c => c.syl).map(c => `<label class="vldl"><span>${esc(t("vlSyl"))} · ${esc(c.label)}</span><input data-sy="${esc(c.id)}" value="${esc(r.sy[c.id] || "")}" placeholder="${esc(autoSyl(r.v[c.id]))}" autocomplete="off" spellcheck="false"></label>`).join("");
    return `<tr class="vldet" data-det="${r.id}"><td colspan="${7 + Math.max(2, visCols(s).length)}"><div class="vldetin">${it}</div></td></tr>`;
  }
  function renderRows() {
    if (!ED || !$("vlTab")) return;
    const T = $("vlTab");
    T.classList.toggle("selmode", ED.selMode || ED.sel.size > 0);
    T.querySelector("thead").innerHTML = headHTML();
    let i = 0; tb().innerHTML = ED.rows.map(r => rowHTML(r, rowEmpty(r) ? i : i++)).join("");
    V.hydrate(T); refreshEdSel(); refreshUndoBtns(); pintaVb();
    refreshTrConfirmAll();
    if ($("vlEdCount")) $("vlEdCount").textContent = t("vlNCards", { n: realRows().length });
  }
  /* ---------- v0.44-b3 · verbos: panel (verbo, tiempo, formas) y tabla por personas ---------- */
  const vbCols = s => { const T = textCols(s), es = T.find(esPro) || T[0], ot = T.find(c => c !== es); return { es, ot }; };
  function pintaVb() {
    const s = curS(); $("vlEd").classList.toggle("vb", !!(s && s.vb && !ED.vbLista)); if (!s || !s.vb || !$("vlVb")) return; fijaVb(s);
    const foco = document.activeElement, id = foco && foco.dataset && foco.dataset.vb; if (!foco || foco.id !== "vbInf") { $("vlVb").innerHTML = VBU.panel(Object.assign({}, s.vb, { per: perVb(s.vb) })); if (id) { const b = $("vlVb").querySelector(`[data-vb="${id}"]`); if (b) b.focus(); } }
    $("vbLista").textContent = ED.vbLista ? "▦ " + t("vbVerT") : "☰ " + t("vbVerL");
    const { es, ot } = vbCols(s), L = realRows(), hay = L.some(r => (r.ex || {}).p);
    $("vbClase").disabled = $("vbSet").disabled = $("vbTr").disabled = !hay; if (RO() || !ot || !ot.lang) $("vbTr").style.display = "none";
    if (foco && foco.dataset && foco.dataset.vbr) return;                               // se está escribiendo en la tabla
    $("vlVbT").innerHTML = ED.vbLista ? "" : hay ? `<div>${VBU.tabla(s.vb, L, es.id, ot && ot.id, ot ? ot.label : "", ot && ot.lang)}</div><aside>${VBU.lado(s.vb, L, es.id, ot && ot.id)}</aside>` : `<div class="empty">${esc(t("vbVacia"))}</div>`;
  }
  /* personas que hay en la tabla: las elegidas menos las que se han borrado a mano; sin tabla, las elegidas */
  const perVb = vb => { const hay = new Set(ED.rows.map(r => (r.ex || {}).p).filter(Boolean)), E = VERBOS.lista(vb.per), L = E.length ? E : VERBOS.TODAS, T = VERBOS.personas(vb.reg); return VERBOS.guardaPer(hay.size ? VERBOS.TODAS.filter(p => T.includes(p) ? hay.has(p) : L.includes(p)) : L); };
  /* lista de la v0.44-b6: cada «él/ella» y «ellos/ellas» pasa a dos filas, con lo que tuviera escrito */
  function separaVb(s) {
    const { es } = vbCols(s), V8 = ED.rows.filter(r => (r.ex || {}).p); if (!V8.some(r => r.ex.p === 3 || r.ex.p === 7)) return false;
    ED.rows = VERBOS.separa(V8, r => r.ex, (r, p, ini) => { const n = normRow({ ...JSON.parse(JSON.stringify(r)), id: ini ? r.id : rid() }); n.ex = { ...r.ex, p }; n.a[es.id] = VERBOS.pron(p, /^a /.test(r.a[es.id] || "")); return n; }).concat(ED.rows.filter(r => !(r.ex || {}).p)); ensureBlank(); return true;
  }
  /* la casilla de cada fila, según su pronombre: lo añadido, quitado o movido en «Ver como lista» sale igual en la tabla */
  function fijaVb(s) { const { es } = vbCols(s); VERBOS.fija(ED.rows.map(r => ({ a: r.a[es.id], v: r.v[es.id], ex: r.ex })), s.vb).forEach((x, i) => { const r = ED.rows[i]; if (x) r.ex = x; else if ((r.ex || {}).p) { const { p, neg, num, ...e } = r.ex; r.ex = Object.keys(e).length ? e : null; } }); }
  async function cambiaVb(k, v) {
    const s = curS(); if (!s || !s.vb || RO()) return; fijaVb(s); const vb = Object.assign({}, s.vb), antes = VERBOS.base(vb.inf), { es, ot } = vbCols(s);
    vb.per = perVb(vb); if (k === "inf") { vb.inf = v; vb.tipo = VERBOS.tipoDe(v); } else if (k === "per") { const P = VERBOS.personas(vb.reg), L = VERBOS.lista(vb.per), E = L.length ? L : VERBOS.TODAS, N = E.includes(+v) ? E.filter(p => p !== +v) : [...E, +v]; if (!N.some(p => P.includes(p))) return; vb.per = VERBOS.guardaPer(N); LSset("vdmVbPer", vb.per); } else vb[k] = k === "num" ? +v : v; if (!vb.per) delete vb.per;
    if (k === "reg") LSset("vdmVbReg", vb.reg);
    if (vb.inf && !VERBOS.presente(vb.inf)) return toast(t("vbNoEs", { v: vb.inf }), true);
    const yo = ED, tr = vb.inf && ot && ot.lang ? await VBU.traductor(vb, ot.lang) : null; if (ED !== yo) return;                  // la traducción que se sabe sin internet va con las filas nuevas
    commitPending(); pushHist(); const veo = VERBOS.filasDe(ED.rows.map(r => r.ex || {})), cAntes = VERBOS.colsDe(ED.rows.map(r => r.ex || {})).map(c => c.neg + "|" + c.num);
    if (vb.inf) {
      const otro = VERBOS.base(vb.inf) !== antes || k === "tipo", llave = r => { const x = r.ex || {}; return x.p + "|" + (x.neg ? 1 : 0) + "|" + (x.num || 1); }, VI2 = new Map(ED.rows.filter(r => (r.ex || {}).p).map(r => [llave(r), r])), fuera = ED.vbFuera = otro || !ED.vbFuera ? new Map() : ED.vbFuera;      // fuera: filas quitadas; si vuelven, con lo que tenían escrito
      const fin = ED.rows.filter(r => !(r.ex || {}).p && !rowEmpty(r)), C = VERBOS.columnas(vb), OR = VERBOS.conOrden(veo, VERBOS.personas(vb.reg, vb.per)), nc = x => C.findIndex(c => c.neg === x.neg && c.num === x.num), F = VERBOS.fichas(vb).filter(x => VI2.has(VERBOS.casilla(x)) || !veo.includes(x.p) || !cAntes.includes(x.neg + "|" + x.num)).sort((a, b) => nc(a) - nc(b) || OR.indexOf(a.p) - OR.indexOf(b.p));      // las formas de la lista (la casilla que él haya borrado no vuelve), en su orden; lo añadido a mano (un ejemplo…) se queda
      ED.rows = F.map(x => { const ex = { p: x.p }; if (x.neg) ex.neg = 1; if (x.num === 2) ex.num = 2; const kx = x.p + "|" + (x.neg ? 1 : 0) + "|" + x.num, y = VI2.get(kx) || fuera.get(kx); if (y && !otro) return y;
        const r = normRow({ ex }); if (y) r.id = y.id; r.a[es.id] = x.a; r.v[es.id] = x.v; if (tr) r.v[ot.id] = tr(x); else if (ot && ot.lang === "et" && x.et) r.v[ot.id] = x.et; return r; }).concat(fin); if (!otro) { const hay = new Set(ED.rows); VI2.forEach((y, kx) => { if (!hay.has(y)) fuera.set(kx, y); }); }
      if (k === "inf" && !VERBOS.presente(vb.inf).cierto) toast(t("vbRegla", { v: VERBOS.base(vb.inf) }));
    }
    const tit = vb.inf ? vb.inf + (vb.f === "2" ? " · no " + vb.inf : "") : "";
    if (ED.draft) { const n0 = String(ED.draft.name || "").trim(); ED.draft.vb = vb; if (tit && (!n0 || n0 === ED.vbTit)) { ED.draft.name = tit; ED.vbTit = tit; } } else { await write({ [`s/${ED.id}/vb`]: vb }); if (tit && (S[ED.id] || {}).name === ED.vbTit) { ED.metaP = Object.assign(ED.metaP || {}, { name: tit }); ED.vbTit = tit; $("vlEdTitle").value = tit; } }
    if (document.activeElement && document.activeElement.id === "vbInf") document.activeElement.blur(); afterStructural(); if (!tr && vb.inf && k !== "reg") traduceVb(true);
  }
  /* 🌐 las casillas de la traducción que estén vacías; lo que venga de un traductor queda marcado 🤖 hasta que él lo confirme */
  async function traduceVb(solo) {
    const s = curS(), yo = ED; if (!s || !s.vb || RO() || yo.vbTr) return; if (!solo) commitPending(); fijaVb(s); const { es, ot } = vbCols(s); if (!ot || !ot.lang) return;
    const w = (r, c) => String(r.v[c.id] || "").trim(), H = realRows().filter(r => (r.ex || {}).p && w(r, es) && !w(r, ot)); if (!H.length) return solo ? undefined : toast(t("vbTrNo"));
    const b = $("vbTr"); yo.vbTr = true; if (b) b.setAttribute("aria-busy", "true"); let R; try { R = await VBU.traduce(s.vb, H.map(r => ({ p: r.ex.p, neg: r.ex.neg ? 1 : 0, num: r.ex.num || 1, a: r.a[es.id] || "", v: w(r, es) })), ot.lang); } catch (e) { console.warn("vbTr", e); R = { L: [] }; } finally { yo.vbTr = false; if (b) b.removeAttribute("aria-busy"); }
    if (ED !== yo) return; const P = H.map((r, i) => [ED.rows.find(x => x.id === r.id), R.L[i]]).filter(([r, x]) => r && x && !w(r, ot)); if (!P.length) return toast(t("vbTrMal"), true);
    commitPending(); pushHist(); P.forEach(([r, x]) => { r.v[ot.id] = x; if (R.red) r.tr[ot.id] = { provider: "tartunlp", at: Date.now() }; }); afterStructural(); toast(t(R.red ? "vbTrMira" : "vbTrOk", { n: P.length }));
  }
  const fichasVb = L => { const s = curS(), { es, ot } = vbCols(s); fijaVb(s); return L.filter(r => (r.ex || {}).p && String(r.v[es.id] || "").trim()).map(r => ({ p: r.ex.p, neg: r.ex.neg ? 1 : 0, num: r.ex.num || 1, a: r.a[es.id] || "", v: String(r.v[es.id]).trim(), tr: ot ? String(r.v[ot.id] || "").trim() : "" })); };
  /* la misma tabla y el mismo set desde la lista, sin abrir el editor */
  async function vbDe(id) { const s = S[id]; if (ED && ED.id === id) await flush(); const { es, ot } = vbCols(s), C = V.cardList(await B.get(P("vlib/c/" + id))); const X = VERBOS.fija(C.map(c => ({ a: (c.a || {})[es.id], v: (c.v || {})[es.id], ex: c.ex })), s.vb);
    return VERBOS.separa(C.map((c, i) => X[i] && (c.v || {})[es.id] ? { p: X[i].p, neg: X[i].neg ? 1 : 0, num: X[i].num || 1, a: (c.a || {})[es.id] || "", v: c.v[es.id], tr: ot ? String(c.v[ot.id] || "").trim() : "" } : null).filter(Boolean), x => x, (x, p) => ({ ...x, p, a: VERBOS.pron(p, /^a /.test(x.a)) })); }
  const vbSub = s => { const v = VERBOS.base(s.vb.inf); return v === "ser" || v === "estar" ? "olema" : ""; };
  async function vbClase(id) { const s = S[id], F = await vbu() ? await vbDe(id) : []; if (F.length) VBU.clase(s.vb.inf, vbSub(s), s.vb, F, (vbCols(s).ot || {}).lang); }
  async function vbSet(id) { const s = S[id], F = await vbu() ? await vbDe(id) : []; if (F.length) { const n = await VBU.crearSet(s.name, s.vb.inf, F); if (n) V.setEdit(n); } }
  function refreshTrConfirmAll() {
    if (!ED) return;
    const marked = ED.rows.some(r => Object.keys(r.tr || {}).some(k => String(r.v[k] || "").trim()));
    const button = $("vlEdTrConfirmAll"); if (button) button.disabled = !marked;
  }
  function renumber() { let i = 0; ED.rows.forEach(r => { const tr = trOf(r); if (!tr) return; const b = rowEmpty(r); tr.querySelector(".c-num").textContent = b ? "" : ++i; }); if ($("vlEdCount")) $("vlEdCount").textContent = t("vlNCards", { n: i }); }
  const rowOf = el => { const tr = el.closest("tr[data-id], tr[data-det]"); if (!tr || !ED) return null; const id = tr.dataset.id || tr.dataset.det; return ED.rows.find(r => r.id === id) || null; };
  function refreshEdSel() {
    if (!ED) return; for (const id of [...ED.sel]) if (!ED.rows.find(r => r.id === id && !rowEmpty(r))) ED.sel.delete(id);
    $("vlEdSel").classList.toggle("on", ED.sel.size > 0); $("vlEdSelN").textContent = t("vlNSelCards", { n: ED.sel.size });
    const all = $("vlSelAll"), n = realRows().length; if (all) { all.checked = n > 0 && ED.sel.size === n; all.indeterminate = ED.sel.size > 0 && ED.sel.size < n; }
  }
  function refreshUndoBtns() { if (!$("vlEdUndo")) return; $("vlEdUndo").disabled = !ED.hist.length && ED.pre == null; $("vlEdRedo").disabled = !ED.fut.length; }
  function pushHist(sn) { ED.hist.push(sn ?? snap()); if (ED.hist.length > 100) ED.hist.shift(); ED.fut = []; refreshUndoBtns(); }
  function commitPending() { if (ED && ED.pre != null) { if (snap() !== ED.pre) pushHist(ED.pre); ED.pre = null; } }
  function edUndo() { if (!ED) return; commitPending(); if (!ED.hist.length) return; ED.fut.push(snap()); ED.rows = JSON.parse(ED.hist.pop()); afterStructural(); }
  function edRedo() { if (!ED) return; commitPending(); if (!ED.fut.length) return; ED.hist.push(snap()); ED.rows = JSON.parse(ED.fut.pop()); afterStructural(); }
  function afterStructural() { ensureBlank(); renderRows(); renderEdHead(); scheduleSave(); }
  const RO = () => !!(ED && window.OFF && OFF.orig("vlib/s", ED.id));                      // 16D: lo que venía en la copia solo se ve
  function scheduleSave() { if (!ED || RO()) return; setSave("wait", t("saving")); clearTimeout(ED.timer); ED.timer = setTimeout(saveNow, 600); }
  async function saveNow() {
    if (!ED || ED.loading) return; clearTimeout(ED.timer); ED.timer = null; if (RO()) return;
    if (ED.draft) { let made; try { made = await materialize(); } catch (e) { console.error(e); return setSave("bad", t("saveError")); } if (!made) { setSave("wait", t("vlDraftNote")); return; } }
    if (!ED) return;
    const id = ED.id, s = S[id]; if (!s) return;
    const ids = new Set(colsOf(s).map(c => c.id)), obj = {}, prev0 = ED.bib0 || {}; let n = 0;
    ED.rows.forEach(r => {
      if (rowEmpty(r)) return; const c = { pos: n };
      const pick = o => { const out = {}; for (const [k, x] of Object.entries(o || {})) if (ids.has(k) && String(x ?? "").trim()) out[k] = String(x).trim(); return out; };
      const v = pick(r.v), a = pick(r.a), sy = pick(r.sy), tr = {}, lg = {};
      if (Object.keys(v).length) c.v = v; if (Object.keys(a).length) c.a = a; if (Object.keys(sy).length) c.sy = sy;
      for (const [k, mark] of Object.entries(r.tr || {})) if (ids.has(k) && mark && typeof mark === "object") {
        tr[k] = { provider: String(mark.provider || "unknown").slice(0, 40), at: Number(mark.at) || 0 };
      }
      if (Object.keys(tr).length) c.tr = tr;
      colsOf(s).forEach(col => { const l = (r.lg || {})[col.id]; if (l && l !== col.lang && v[col.id]) lg[col.id] = l; }); if (Object.keys(lg).length) c.lg = lg;      // 15D: idioma propio de la casilla
      if (r.img) c.img = r.img; if (r.imgM) c.imgM = true; if (r.ex) c.ex = r.ex;                  // 14.0: imgM se guarda también sin imagen («sin imagen»)
      obj[r.id] = c; n++;
    });
    const map = { [`s/${id}/n`]: n, [`s/${id}/updatedAt`]: B.now() }; let renamed = false;
    { const f = ED.rows.find(r => !rowEmpty(r) && r.img && V.hasImg(r.img)), pa = f ? f.img : ""; if (pa !== (s.pa || "") || s.pa === undefined) map[`s/${id}/pa`] = pa; }      // v0.39-b3: primera imagen
    if (ED.metaP) { const mp = ED.metaP; ED.metaP = null;
      if (mp.name !== undefined) { const nm = uniqueName(sFol(s), String(mp.name).trim() || t("vlUntitled"), "s", id); if (nm !== s.name) { map[`s/${id}/name`] = nm; renamed = true; } }
      if (mp.desc !== undefined) { const d = String(mp.desc).trim(); if (d !== (s.desc || "")) map[`s/${id}/desc`] = d || null; } }
    try {
      await B.set(P("vlib/c/" + id), Object.keys(obj).length ? obj : null);
      await write(map);
      rawSet(id, obj); aBib(id, s, prev0, obj);
      if (renamed && S[id] && S[id].pub) publish(id, { quiet: true });
      if (ED && ED.id === id) { setSave("ok", t("saved")); renderEdHead(); }
    } catch (e) { console.error(e); setSave("bad", t("saveError")); }
  }
  /* 16B · a la biblioteca común va solo lo que ha cambiado: parejas de palabras nuevas o corregidas (sin las 🤖) y la imagen recién puesta */
  function aBib(id, s, a, b) {
    if (ED && ED.id === id) ED.bib0 = JSON.parse(JSON.stringify(b)); if (!window.BIB) return; const w = c => JSON.stringify(c ? rowWords(s, c) : []), L = [];
    for (const [cid, c] of Object.entries(b)) { const o = a[cid], p = w(o) !== w(c) && rowWords(s, c).length > 1, i = c.img && (!o || o.img !== c.img); if (p || i) L.push(`fc|${id}|${cid}|${p ? "p" : ""}${i ? "i" : ""}`); if (o && c.img && o.img === c.img && w(o) !== w(c)) L.push(...viejas(id, cid, s, o, c)); } if (L.length) BIB.tocar(L);
  }
  /* fallo 23 · palabras que la ficha tenía y ya no tiene, con la misma imagen: hay que quitárselas a la imagen (js/bib.js, palVieja) */
  function viejas(id, cid, s, o, c) { const K = x => { const p = BIB._.palabra(x.l, x.w); return p ? p.l + ":" + p.k : ""; }, hay = new Set(rowWords(s, c).map(K)); return [...new Set(rowWords(s, o).map(K))].filter(k => k && !hay.has(k)).map(k => `pal|${c.img}|${id}|${cid}|${k}`); }
  async function bibCard(sid, cid) { const s = S[sid], c = s && !s.vb && ((await rawOf(sid)) || {})[cid]; return c ? { words: rowWords(s, c), img: c.img && c.img !== "" ? c.img : "" } : null; }
  async function bibAll() { const out = []; for (const [id, s] of Object.entries(S)) if (!(window.NUEVO && NUEVO.es("fc", id))) for (const c of Object.values(await rawOf(id))) if (c) { const w = rowWords(s, c); if (w.length > 1) out.push(w); } return out; }
  /* v0.43-b1.1 · «📍 Ir a la palabra» (js/revisa.js): fichas que cumplen test(palabras, ficha), con su número en la lista y la tarjeta entera */
  async function fichas(test) {
    const out = []; for (const [id, s] of Object.entries(S)) { if (window.NUEVO && NUEVO.es("fc", id)) continue;
      Object.entries(await rawOf(id)).filter(x => x[1]).sort((a, b) => (a[1].pos || 0) - (b[1].pos || 0)).forEach(([cid, c], i) => { if (test(rowWords(s, c), c)) out.push({ k: "fc", set: id, id: cid, name: s.name || "", n: i + 1, img: c.img || "",
        words: textCols(s).map(col => ({ l: lgOf(c, col), w: `${(c.a || {})[col.id] || ""} ${(c.v || {})[col.id] || ""}`.trim() })).filter(x => x.w) }); }); }
    return out;
  }
  /* cambia palabras de una ficha desde 🛡 → ✎ Corregir. f(idioma, texto, artículo) → {w, art?}, o null si esa casilla no cambia. Si ese set estaba abierto, se guarda y se cierra */
  async function corrigeFicha(id, cid, f) {
    const s = S[id]; if (!s) return 0; if (ED && ED.id === id && await closeEd(true) === false) return 0;
    const all = await rawOf(id), c = all[cid]; if (!c) return 0; const N = JSON.parse(JSON.stringify(c)), up = {}, pon = (k, col, v) => { up[P(`vlib/c/${id}/${cid}/${k}/${col}`)] = v || null; if (v) (N[k] = N[k] || {})[col] = v; else if (N[k]) delete N[k][col]; }; let n = 0;
    textCols(s).forEach(col => { const v = String((c.v || {})[col.id] || "").trim(); if (!v || (c.tr && c.tr[col.id])) return; const r = f(lgOf(c, col), v, col.art ? (c.a || {})[col.id] || "" : null); if (!r) return; n++; pon("v", col.id, r.w); if (r.art !== undefined && col.art) pon("a", col.id, r.art); if ((c.sy || {})[col.id]) pon("sy", col.id, null); });
    if (!n) return 0; up[P(`vlib/s/${id}/updatedAt`)] = B.now(); await B.update("", up); rawSet(id, { ...all, [cid]: N }); if (c.img && window.BIB) { const L = viejas(id, cid, s, c, N); if (L.length) BIB.tocar(L); } if (S[id] && S[id].pub) publish(id, { quiet: true }); return n;
  }
  const bibEditing = () => { const tr = ED && document.activeElement && document.activeElement.closest && document.activeElement.matches("input,textarea") && document.activeElement.closest("#vlEd tr[data-id]"); return tr ? ED.id + "|" + tr.dataset.id : ""; };
  async function flush() { if (ED) { commitPending(); if (ED.timer || ED.metaP) await saveNow(); } }
  /* el borrador se convierte en set para lo que lo necesita (flashcards, enlace, columnas…) */
  async function needSet() { commitPending(); await saveNow(); if (!ED || ED.draft) { toast(t("vlDraftFirst"), true); return null; } return ED.id; }
  window.addEventListener("pagehide", () => { if (ED && (ED.timer || ED.metaP)) saveNow(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && ED && (ED.timer || ED.metaP)) saveNow(); });

  /* ---------- columnas (idiomas) desde la cabecera ---------- */
  async function applyCols(cols, remap, swap) {
    commitPending(); const s = curS(); if (!s) return;
    if (remap && Object.keys(remap).length) ED.rows.forEach(r => ["v", "a", "sy", "tr", "lg"].forEach(f => { const o = r[f]; for (const [a, b] of Object.entries(remap)) if (a in o) { o[b] = o[a]; delete o[a]; } }));
    const f0 = fcOf(s), ren = id => (remap && remap[id]) || (swap ? (id === swap[0] ? swap[1] : id === swap[1] ? swap[0] : id) : id), ids = new Set(cols.map(c => c.id));
    const keep = l => l.map(ren).filter(i => ids.has(i));
    let fc = { front: keep(f0.front), back: keep(f0.back), audio: keep(f0.audio).filter(i => cols.some(c => c.id === i && c.type !== "img" && c.lang)), shuf: f0.shuf };
    cols.forEach(c => { if (![...fc.front, ...fc.back, ...fc.audio].includes(c.id)) (c.type === "img" ? fc.front : fc.back).push(c.id); });
    if (!fc.front.length && !fc.audio.length) fc = Object.assign(defFc(cols), { audio: [] });
    const tc = cols.filter(c => c.type !== "img"); LSset("vlLangs", [tc[0] ? tc[0].lang : "es", tc[1] ? tc[1].lang : ""]);
    if (ED.draft) { ED.draft.cols = cols; ED.draft.fc = fc; }
    else { await write({ [`s/${ED.id}/cols`]: cols, [`s/${ED.id}/fc`]: fc, [`s/${ED.id}/updatedAt`]: B.now() }); if (S[ED.id] && S[ED.id].pub) publish(ED.id, { quiet: true }); }
    if (!ED) return; ED.rows.forEach(autoImg); renderEdHead(); renderRows(); scheduleSave();
  }
  /* idioma de una columna de texto (colId) o, sin colId, segunda columna nueva. Si otro idioma ya lo tiene, se intercambian. */
  function setColLang(colId, lang) {
    const s = curS(); if (!s) return; const cols = colsOf(s).map(c => ({ ...c }));
    const tix = cols.map((c, i) => c.type !== "img" ? i : -1).filter(i => i >= 0);
    const ti = colId ? cols.findIndex(c => c.id === colId) : -1;
    const other = lang ? cols.findIndex((c, i) => c.type !== "img" && c.lang === lang && i !== ti) : -1;
    if (ti < 0 && other === tix[0]) { $("vlEdL1").dataset.sig = ""; return renderEdHead(); }          // el mismo idioma en las dos: no cambia nada
    if (other >= 0) {
      if (ti < 0) { const [c] = cols.splice(other, 1); cols.splice(cols.indexOf(cols[tix[0]]) + 1, 0, c); }
      else [cols[ti], cols[other]] = [cols[other], cols[ti]];
      return applyCols(cols);
    }
    if (ti < 0) { const c = mkCol(lang); if (cols.some(x => x.id === c.id)) c.id = "c" + rid().slice(-6); cols.splice(tix.length ? tix[0] + 1 : cols.length, 0, c); return applyCols(cols); }
    const c = cols[ti], old = c.lang, remap = {};
    c.lang = lang; if (!c.label || c.label === (old ? t("vlLang_" + old) : t("vlColText"))) c.label = lang ? t("vlLang_" + lang) : t("vlColText");
    if (lang === "es") { c.art = true; c.syl = true; } else { delete c.syl; if (old === "es") delete c.art; }
    if (lang && c.id !== lang && !cols.some(x => x.id === lang)) { remap[c.id] = lang; c.id = lang; }
    return applyCols(cols, remap);
  }
  function swapLangs() {
    const s = curS(), cols = colsOf(s).map(c => ({ ...c })), tix = cols.map((c, i) => c.type !== "img" ? i : -1).filter(i => i >= 0); if (tix.length < 2) return;
    const a = cols[tix[0]].id, b = cols[tix[1]].id; [cols[tix[0]], cols[tix[1]]] = [cols[tix[1]], cols[tix[0]]];
    return applyCols(cols, null, [a, b]);
  }
  function addLang() {
    const s = curS(), cols = colsOf(s).map(c => ({ ...c })); if (cols.length >= MAXC) return;
    const used = new Set(cols.map(c => c.lang)), l = ["es", "et", "en", "ru", "fr", "de", "it", "pt", "fi"].find(x => !used.has(x)) || "";
    const c = mkCol(l); if (cols.some(x => x.id === c.id)) c.id = "c" + rid().slice(-6); cols.push(c);
    toast(t(MOV.matches ? "vlLangAdded" : "vlLangAddedD", { l: c.label })); return applyCols(cols);
  }
  async function rmLang(colId) {
    const s = curS(), c = colsOf(s).find(x => x.id === colId); if (!c) return;
    const n = ED.rows.filter(r => String(r.v[colId] || "").trim()).length;
    if (n && !await confirmBox(t("vlColsGoneQ", { cols: c.label }), t("delete"))) return;
    return applyCols(colsOf(s).filter(x => x.id !== colId).map(x => ({ ...x })));
  }
  async function ensureImgCol() { const s = curS(); if (!s || imgCol(s)) return; await applyCols([imgColDef(), ...colsOf(s).map(c => ({ ...c }))]); }
  function setVis(v) {
    if (!ED) return;
    if (ED.draft) { ED.draft.vis = v; renderEdHead(); return; }
    write({ [`s/${ED.id}/vis`]: v === "pub" ? "pub" : null, [`s/${ED.id}/updatedAt`]: B.now() }).then(() => { renderEdHead(); toast(t(v === "pub" ? "vlVisPubOk" : "vlVisPrivOk")); });
  }

  /* ---------- filas: añadir, mover, enfocar ---------- */
  function focusRow(r, field) {
    const tr = trOf(r); if (!tr) return;
    const el = (field && tr.querySelector(`[data-v="${CSS.escape(field)}"]`)) || tr.querySelector("input[data-v]");
    if (el) { el.focus(); try { el.scrollIntoView({ block: "nearest" }); } catch (e) {} }
  }
  function addRowAfter(r) {
    commitPending(); let target;
    if (!r) target = ED.rows[ED.rows.length - 1];
    else if (rowEmpty(r)) target = r;
    else { const i = ED.rows.indexOf(r), nx = ED.rows[i + 1];
      if (nx && rowEmpty(nx)) target = nx;
      else { pushHist(); target = blankRow(); ED.rows.splice(i + 1, 0, target); renderRows(); } }
    const first = visCols(curS())[0]; focusRow(target, first && first.id);
  }
  function moveRow(r, d, field) {
    if (!r || rowEmpty(r)) return; const L = ED.rows, i = L.indexOf(r), j = i + d;
    if (j < 0 || j >= L.length || rowEmpty(L[j])) return;
    commitPending(); pushHist(); [L[i], L[j]] = [L[j], L[i]]; renderRows(); scheduleSave(); focusRow(r, field);
  }
  function focusSib(r, el, d) {
    const L = ED.rows, i = L.indexOf(r), nx = L[i + d]; if (!nx) return;
    const tr = trOf(nx); if (!tr) return; const sel = el.dataset.v ? `[data-v="${CSS.escape(el.dataset.v)}"]` : null;
    const target = (sel && tr.querySelector(sel)) || tr.querySelector("input[data-v]"); if (target) { target.focus(); try { target.select(); } catch (e) {} }
  }
  /* líneas → filas (pegar en una casilla o en «Pegar lista») */
  function linesToRows(lines, startCol, sep) {
    const tc = textCols(curS()), si = Math.max(0, startCol ? tc.findIndex(c => c.id === startCol) : 0);
    return lines.map(l => { const cells = VI.celdas(l, sep || "auto"), r = blankRow();
      cells.forEach((v, k) => { const c = tc[si + k]; if (!c || !v) return; if (c.art && c.lang === "es") { const p = partir(c, v); if (p.art) { r.a[c.id] = p.art; v = p.w; } } r.v[c.id] = v; });
      return r; }).filter(r => !rowEmpty(r));
  }
  function insertRows(rows, after) {
    if (!rows.length) return 0; commitPending(); pushHist();
    rows.forEach(autoImg);
    if (after && !rowEmpty(after)) { const i = ED.rows.indexOf(after); ED.rows.splice(i + 1, 0, ...rows); }
    else if (after && rowEmpty(after) && ED.rows.indexOf(after) < ED.rows.length - 1) { const i = ED.rows.indexOf(after); ED.rows.splice(i, 1, ...rows); }
    else ED.rows = [...realRows(), ...rows];
    afterStructural(); return rows.length;
  }
  /* b7: pegar varias líneas en una casilla de una fila que ya tiene algo = como en Excel: la línea 1 va a esa fila, la 2 a la de abajo…
     (solo cambian las casillas que trae lo pegado); las que sobran, filas nuevas al final */
  function fillDown(rows, start) {
    if (!rows.length) return { fill: 0, add: 0 }; commitPending(); pushHist();
    const real = realRows(), i0 = real.indexOf(start); let fill = 0; const news = [];
    rows.forEach((src, k) => { const tg = i0 >= 0 ? real[i0 + k] : null;
      if (!tg) { autoImg(src); news.push(src); return; }
      Object.keys(src.v).forEach(c => { if (String(src.v[c] || "").trim()) { tg.v[c] = src.v[c]; if (src.a && src.a[c] != null) tg.a[c] = src.a[c]; } });
      autoImg(tg); fill++; });
    if (news.length) ED.rows = [...realRows(), ...news];
    afterStructural(); return { fill, add: news.length };
  }
  /* «Quitar»/«🗑 Borrar»/«✂»/«↺»: el menú de imagen de siempre (14.0). 14A: elegir imagen en una fila sin palabra → la palabra sale del nombre */
  function fillWordFromImg(r, id) {
    const m = mainCol(curS()); if (!m || String(r.v[m.id] || "").trim()) return;
    const p = VI.palabraDeArchivo(((V.imgs() || {})[id] || {}).name || ""); if (!p.w) return;
    r.v[m.id] = p.w; if (p.art && m.art) r.a[m.id] = p.art;
  }

  /* ---------- «📋 Pegar lista» dentro del editor (sin ventana) ---------- */
  function openPaste(force) {
    const el = $("vlPP"); if (!el) return;
    if (!force && el.style.display !== "none") { ED.panel = false; el.style.display = "none"; el.innerHTML = ""; return; }
    ED.panel = true; const tc = textCols(curS());
    el.innerHTML = `<div class="row" style="margin:0 0 6px"><b>📋 ${esc(t("vlPasteList"))}</b><span class="sp"></span>
        <label class="muted" style="font-size:var(--t14)">${esc(t("vlSep"))} <select class="field" id="vlPPsep" style="padding:4px 6px;font-size:var(--t14)"><option value="auto">${esc(t("vlSepAuto"))}</option><option value="tab">Tab</option><option value=";">;</option><option value=",">,</option><option value="=">=</option><option value="-">-</option></select></label>
        <button class="btn icon" id="vlPPx" title="${esc(t("close"))}">✕</button></div>
      <p class="muted" style="font-size:var(--t13);margin:0 0 6px">${esc(t("vlPasteHelp14", { cols: tc.map(c => c.label).join(" ; ") }))}</p>
      <textarea class="field" id="vlPPt" spellcheck="false" placeholder="perro ; koer&#10;el gato ; kass&#10;la vaca ; lehm"></textarea>
      ${realRows().length ? `<div class="row" style="margin:4px 0;gap:10px;flex-wrap:wrap;font-size:var(--t14)"><label style="font-weight:600">${esc(t("b7PPmode"))} <select class="field" id="vlPPmode" style="padding:4px 6px;font-size:var(--t14)"><option value="add">➕ ${esc(t("b7PPadd"))}</option><option value="fill">🔗 ${esc(t("b7PPfill"))}</option></select></label>
        <label id="vlPPrepL" style="display:none"><input type="checkbox" id="vlPPrep"> ${esc(t("b7PPrep"))}</label></div>` : ""}
      <label style="font-weight:600;font-size:var(--t14)" id="vlPPskipL"><input type="checkbox" id="vlPPskip" checked> ${esc(t("pasteSkipDup"))}</label>
      <div class="msg" id="vlPPsum"></div><div class="prev" id="vlPPprev"></div>
      <div class="row"><button class="btn small acc" id="vlPPok" disabled></button></div>`;
    el.style.display = ""; const ta = $("vlPPt"); ta.focus(); ppUpdate();
  }
  let PP = { rows: [], json: null };
  function ppUpdate() {
    if (!ED || !$("vlPPt")) return; const txt = $("vlPPt").value, s = curS(), tc = textCols(s), m0 = mainCol(s), skip = $("vlPPskip").checked;
    const have = new Set(ED.rows.map(r => norm(r.v[m0.id] || "")).filter(Boolean)), seen = new Set(); PP = { rows: [], json: null };
    const sum = $("vlPPsum"); sum.className = "msg"; let errs = [];
    if (/^\s*[[{]/.test(txt) || /^\s*```/.test(txt)) {
      let r; try { r = parseJsonText(txt, ""); } catch (e) { sum.className = "msg bad"; sum.innerHTML = esc(e.json ? jsonErrMsg(e.json) : e.list ? e.list.map(cardErrMsg).join(" · ") : t("vlImpNone")); $("vlPPprev").innerHTML = ""; $("vlPPok").disabled = true; $("vlPPok").textContent = t("vlPasteAdd", { n: 0 }); return; }
      PP.json = r; errs = (r.report.errores || []).map(cardErrMsg);
      const src = r.sets[0]; if (src) { const cm = realRows().length ? mapCols(src.cols, colsOf(s)) : null; PP.rows = V.cardList(src.cards).map(c => { const x = blankRow();
        if (cm) for (const [f, to] of Object.entries(cm)) { if (c.v && c.v[f]) x.v[to] = c.v[f]; if (c.a && c.a[f]) x.a[to] = c.a[f]; if (c.sy && c.sy[f]) x.sy[to] = c.sy[f]; if (c.lg && LANGS.includes(c.lg[f])) x.lg[to] = c.lg[f]; }
        else { x.v = { ...(c.v || {}) }; x.a = { ...(c.a || {}) }; x.sy = { ...(c.sy || {}) }; }
        if (c.img) { x.img = c.img; x.imgM = !!c.imgM; } return x; }).filter(x => !rowEmpty(x)); }
    } else PP.rows = linesToRows(txt.split(/\r?\n/).filter(l => l.trim()), null, $("vlPPsep").value);
    const mk = PP.json && !realRows().length ? (mainCol(PP.json.sets[0]) || m0) : m0;
    PP.rows.forEach(r => { const k = norm(r.v[mk.id] || ""); r._dup = !!k && (have.has(k) || seen.has(k)); if (k) seen.add(k); });
    const add = PP.rows.filter(r => !(skip && r._dup)), cols = PP.json && !realRows().length ? textCols(PP.json.sets[0]) : tc;
    sum.innerHTML = (PP.rows.length ? esc(t("vlPasteSum", { add: add.length, dup: PP.rows.filter(r => r._dup).length })) : "") + (errs.length ? `<div class="lbbad">${errs.slice(0, 6).map(esc).join("<br>")}${errs.length > 6 ? "<br>…" : ""}</div>` : "");
    $("vlPPprev").innerHTML = PP.rows.length ? `<table><tr>${cols.map(c => `<th>${esc(c.label)}</th>`).join("")}</tr>${PP.rows.slice(0, 60).map(r => `<tr class="${r._dup ? (skip ? "skip" : "dupe") : ""}">${cols.map(c => `<td>${esc(((r.a[c.id] ? r.a[c.id] + " " : "") + (r.v[c.id] || "")))}</td>`).join("")}</tr>`).join("")}</table>` : "";
    const ok = $("vlPPok"); ok.disabled = !add.length; ok.textContent = t("vlPasteAdd", { n: add.length });
    if (ppFill()) {                                         // b7: «🔗 Completar las que ya hay»: busca cada línea por la palabra (sin artículo, mayúsculas ni tildes)
      const pl = ppPlan(); $("vlPPskipL").style.display = "none"; $("vlPPrepL").style.display = "";
      sum.innerHTML = esc(t("b7PPsum", { f: pl.fill.length, n: pl.news.length })) + (pl.news.length ? `<div class="lbbad">${esc(t("b7PPnewW", { w: pl.news.slice(0, 8).map(r => r.v[m0.id] || "").join(", ") + (pl.news.length > 8 ? "…" : "") }))}</div>` : "") + (errs.length ? `<div class="lbbad">${errs.slice(0, 6).map(esc).join("<br>")}</div>` : "");
      const fx = new Set(pl.fill.map(x => x[0])); $("vlPPprev").querySelectorAll("tr").forEach((tr, k) => { if (k) tr.className = fx.has(PP.rows[k - 1]) ? "fillrow" : "dupe"; });
      ok.disabled = !PP.rows.length; ok.textContent = t("b7PPgo", { f: pl.fill.length, n: pl.news.length });
    } else if ($("vlPPskipL")) { $("vlPPskipL").style.display = ""; if ($("vlPPrepL")) $("vlPPrepL").style.display = "none"; }
  }
  const ppFill = () => !!($("vlPPmode") && $("vlPPmode").value === "fill" && !PP.json);
  function ppPlan() {                                        // [[fila pegada, fila que ya está]] y las que no están (se añaden nuevas, con aviso)
    const m0 = mainCol(curS()), idx = new Map(); realRows().forEach(r => { const k = norm(r.v[m0.id] || ""); if (k && !idx.has(k)) idx.set(k, r); });
    const fill = [], news = []; PP.rows.forEach(r => { const k = norm(r.v[m0.id] || ""), ex = k && idx.get(k); if (ex) fill.push([r, ex]); else news.push(r); });
    return { fill, news };
  }
  async function ppAdd() {
    if (ppFill()) {
      const pl = ppPlan(), rep = $("vlPPrep") && $("vlPPrep").checked; commitPending(); pushHist(); let nc = 0;
      pl.fill.forEach(([src, tg]) => Object.keys(src.v).forEach(c => { const v = String(src.v[c] || "").trim(); if (!v || (!rep && String(tg.v[c] || "").trim())) return;
        if (tg.v[c] !== src.v[c]) { tg.v[c] = src.v[c]; if (src.a && src.a[c] != null) tg.a[c] = src.a[c]; nc++; } }));
      pl.news.forEach(autoImg); if (pl.news.length) ED.rows = [...realRows(), ...pl.news];
      afterStructural(); openPaste(); toast(t("b7PPdone", { f: pl.fill.length, n: pl.news.length }) + " · Ctrl+Z"); return;
    }
    const skip = $("vlPPskip").checked, add = PP.rows.filter(r => !(skip && r._dup)).map(r => { delete r._dup; return r; }); if (!add.length) return;
    if (PP.json && !realRows().length) await adoptFrom(PP.json.sets[0]);
    const n = insertRows(add, null); openPaste(); toast(t("pastedOk", { n }) + " · Ctrl+Z");
  }
  /* un set importado en un editor vacío: se queda con sus idiomas (y su título y descripción si están vacíos) */
  async function adoptFrom(src) {
    if (!ED || !src) return; const cols = src.cols.some(c => c.type === "img") ? src.cols.map(c => ({ ...c })) : [imgColDef(), ...src.cols.map(c => ({ ...c }))];
    if (ED.draft) { if (!String(ED.draft.name || "").trim() && src.title) ED.draft.name = src.title; if (!String(ED.draft.desc || "").trim() && src.desc) ED.draft.desc = src.desc; }
    else if (src.desc && !(S[ED.id] || {}).desc) ED.metaP = Object.assign({}, ED.metaP, { desc: src.desc });
    await applyCols(cols);
  }
  /* ---------- 🖼 Imágenes → palabras (varias a la vez o arrastrándolas; una sobre el hueco de una fila = la imagen de esa fila) ---------- */
  const isImgFile = f => /^image\//.test(f.type || "") || /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i.test(f.name || "");
  async function imagesToRows(files, target) {
    files = [...files].filter(isImgFile); if (!files.length || !ED) return;
    commitPending(); const m0 = mainCol(curS()), w0 = target && m0 ? String(target.v[m0.id] || "").trim() : "", single = target && files.length === 1;
    let ids;
    if (single) ids = await V.uploadFlow(files, w0 ? { forName: w0, words: rowWords(curS(), target) } : {});
    else {                                                              // 15D2: varias a la vez, emparejadas por el nombre del archivo; se revisa antes de guardar
      if (window.VDTr) await VDTr.dic(); if (!ED) return; const rows = realRows(), s = curS();
      ids = await V.uploadFlow(files, { pair: { cards: rows.map((r, i) => ({ id: r.id, label: (i + 1) + ". " + (m0 ? r.v[m0.id] || "" : ""), words: rowWords(s, r) })), guess: name => rowForFile(name, rows, s) } });
    }
    if (!ids || !ids.length || !ED) return;
    await ensureImgCol(); if (!ED) return;
    const m = mainCol(curS()), all = V.imgs() || {}; pushHist(); let added = 0, put = 0; const news = [];
    for (const id of ids) {
      if (single) { target.img = id; target.imgM = true; fillWordFromImg(target, id); put++; continue; }
      const to = (ids.pair || {})[id], ex = to && ED.rows.find(r => r.id === to); if (ex) { ex.img = id; ex.imgM = true; put++; continue; }
      const p = VI.palabraDeArchivo((all[id] || {}).name || ""); if (to === "none" || !p.w) continue;
      const r = blankRow(); r.v[m.id] = p.w; if (p.art && m.art) r.a[m.id] = p.art; r.img = id; r.imgM = true; news.push(r); added++;
    }
    if (news.length) ED.rows = [...realRows(), ...news];
    afterStructural(); toast(t("vlImgWordsDone", { n: added, m: put }));
  }
  /* tarjeta de un archivo: la que tiene su nombre en cualquier columna y, si no, la que lo tiene traducido («rain.jpg» → lluvia); con imagen puesta a mano, no */
  function rowForFile(name, rows, s) {
    const p = VI.palabraDeArchivo(name), w = norm(p.w || ""); if (!w) return "none"; const L = rows.filter(r => !(r.img && r.imgM)), d = DIC();
    const ex = L.find(r => rowWords(s, r).some(x => norm(x.w) === w)); if (ex) return ex.id;
    if (d && d.listo()) for (const l of d.LANGS) { const tr = L.find(r => rowWords(s, r).some(x => x.l !== l && d.buscar(p.w, l, x.l).slice(0, 4).some(y => norm(y) === norm(x.w)))); if (tr) return tr.id; }
    return "new";
  }
  /* 15D2 · «🖼 Imágenes»: zona grande para arrastrar o elegir varias (también una carpeta) */
  async function imgsZone() {
    const f = await V.dropZone({ title: t("vlImgWords"), text: t("imZone"), help: t("imZoneH") }); if (f && f.length && ED) imagesToRows(f, null);
  }
  function impMsg(lines, bad) {
    const el = $("vlImpMsg"); if (!el) return; lines = [].concat(lines || []).filter(Boolean);
    el.innerHTML = lines.length ? `<div class="banner vlimpmsg${bad ? " bad" : ""}"><div>${lines.slice(0, 8).map(esc).join("<br>")}${lines.length > 8 ? "<br>… (+" + (lines.length - 8) + ")" : ""}</div><span class="sp"></span><button class="btn icon" id="vlImpMsgX">✕</button></div>` : "";
  }

  /* 15D · idioma de una casilla suelta (excepciones): se respeta en la voz, en las flashcards y al pasar la palabra a un set */
  function cellLang(r, btn) {
    const c = textCols(curS()).find(x => x.id === btn.dataset.lg); if (!c) return;
    VDTr.langPick(btn, LANGS.filter(l => l || !c.lang).map(l => [l, l === c.lang ? t("trColLang", { l: langName(l) }) : langName(l)]), lgOf(r, c), l => {
      if (!ED || l === lgOf(r, c)) return; commitPending(); pushHist(); if (l === (c.lang || "")) delete r.lg[c.id]; else { r.lg[c.id] = l; delete r.a[c.id]; delete r.sy[c.id]; }
      renderRows(); scheduleSave(); focusRow(r, c.id); });
  }
  /* 15D · menú de traducciones en las casillas del editor: la otra palabra sale de la columna principal o, si no, de la primera que tenga texto */
  if (window.VDTr) VDTr.add("#vlTab input[data-v]", inp => {
    const s = curS(), r = ED && !ED.loading ? rowOf(inp) : null; if (!s || !r) return null; const C = textCols(s), c = C.find(x => x.id === inp.dataset.v); if (!c) return null;
    const lang = lgOf(r, c), m = mainCol(s), has = x => x && x !== c && String(r.v[x.id] || "").trim() && lgOf(r, x) && lgOf(r, x) !== lang, o = has(m) ? m : C.find(has);
    return { lang, word: o ? r.v[o.id] : "", pre: o ? r.a[o.id] || "" : "", src: o ? lgOf(r, o) : "", auto: !!(o && r.tr && r.tr[o.id]), srcEl: o ? tb().querySelector(`tr[data-id="${CSS.escape(r.id)}"] [data-v="${CSS.escape(o.id)}"], tr[data-det="${CSS.escape(r.id)}"] [data-v="${CSS.escape(o.id)}"]`) : null, box: inp.closest(".vlcell") };
  });

  function wireVb() {
    const E = $("vlEd");
    E.addEventListener("click", e => { if (!ED || !curS() || !curS().vb) return; const b = e.target.closest("[data-vb]"); if (b) { const [k, v] = b.dataset.vb.split(":"); return void cambiaVb(k, v); }
      if (e.target.closest("#vbOk")) return void cambiaVb("inf", $("vbInf").value.trim().toLowerCase()); if (e.target.closest("#vbLista")) { commitPending(); ED.vbLista = !ED.vbLista; return renderRows(); }
      if (e.target.closest("#vbTr")) return void traduceVb();
      if (e.target.closest("#vbClase")) { commitPending(); return VBU.clase(curS().vb.inf, vbSub(curS()), curS().vb, fichasVb(realRows()), (vbCols(curS()).ot || {}).lang); }
      if (e.target.closest("#vbSet")) { commitPending(); return void (async () => { await saveNow(); if (!ED) return; const s = curS(), n = await VBU.crearSet(s.name, s.vb.inf, fichasVb(realRows())); if (n) V.setEdit(n); })(); } });
    E.addEventListener("keydown", e => { if (e.target.id === "vbInf" && e.key === "Enter") { e.preventDefault(); cambiaVb("inf", e.target.value.trim().toLowerCase()); }
      if (e.target.dataset && e.target.dataset.vbr && (e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp") && !e.altKey) { const td = e.target.closest("td"), tr = td.parentNode, n = e.key === "ArrowUp" ? tr.previousElementSibling : tr.nextElementSibling, i = n && n.children[td.cellIndex].querySelector("input"); if (i) { e.preventDefault(); i.focus(); i.select(); } } });
    E.addEventListener("focusin", e => { if (ED && e.target.dataset && e.target.dataset.vbr && ED.pre == null) ED.pre = snap(); });
    E.addEventListener("input", e => { const d = e.target.dataset; if (!ED || !d || !d.vbr) return; const r = ED.rows.find(x => x.id === d.vbr); if (!r) return; r.v[d.vbc] = e.target.value; if (r.tr) delete r.tr[d.vbc]; scheduleSave(); });
    E.addEventListener("focusout", e => { if (ED && e.target.dataset && e.target.dataset.vbr) commitPending(); });
  }
  function wireEd() {
    wireVb();
    const ed = $("vlEd");
    /* 15D: el idioma de cada columna, con la lista que se filtra escribiendo (con ratón; con el dedo, la del móvil) */
    ed.addEventListener("mousedown", e => { const sel = e.target.closest && e.target.closest("#vlEdL1, #vlEdL2, select[data-xl]"); if (!sel || !fine() || e.button || !window.VDTr) return; e.preventDefault();
      VDTr.langPick(sel, [...sel.options].map(o => [o.value, o.textContent]), sel.value, v => { if (v === sel.value) return; sel.value = v; sel.dispatchEvent(new Event("change", { bubbles: true })); }); });
    ed.addEventListener("mousedown", e => { if (e.target.closest && e.target.closest("[data-say]")) e.preventDefault(); });      // 🔊: sin cambiar el foco (en el móvil movería la casilla y se perdería el toque)
    ed.addEventListener("click", async e => {
      if (!ED || ED.loading) return;
      const id = e.target.id || (e.target.closest("button") || {}).id;
      if (id === "vlEdBack") return closeEd();
      if (id === "vlEdFc") { const sid = await needSet(); return sid && openFc(sid); }
      if (id === "vlEdTpl") { const sid = await needSet(); if (sid) await flush(); return sid && window.PLTS && PLTS.openFlash([sid]); }
      if (id === "vlEdPub") { const sid = await needSet(); return sid && qrSet(sid); }
      if (id === "vlEdMore") { e.stopPropagation(); return edMore(e.target.closest("button")); }
      if (id === "vlEdUndo") return edUndo();
      if (id === "vlEdRedo") return edRedo();
      if (id === "vlEdTrConfirmAll") {
        commitPending();
        const marked = ED.rows.some(r => Object.keys(r.tr || {}).some(k => String(r.v[k] || "").trim()));
        if (!marked) return;
        pushHist(); ED.rows.forEach(r => { r.tr = {}; }); afterStructural(); return;
      }
      if (id === "vlEdPaste") return openPaste();
      if (id === "vlPPx") return openPaste();
      if (id === "vlPPok") return ppAdd();
      if (id === "vlEdImp") return $("vlEdFile").click();
      if (id === "vlEdJson") return $("vlEdJsonF").click();
      if (id === "vlEdImgs") return imgsZone();
      if (id === "vlEdTranslate") return translateModal();
      if (id === "vlImpMsgX") return impMsg(null);
      if (id === "vlEdSave") { commitPending(); await saveNow(); if (ED && ED.draft) toast(t("vlDraftFirst"), true); else if (ED && window.NUEVO && NUEVO.es("fc", ED.id)) { await NUEVO.guardar(); toast("💾 " + t("savedOk")); } return; }
      if (id === "vlEdAdd") return addRowAfter(null);
      if (id === "vlEdSwap") return swapLangs();
      if (id === "vlEdCover" || e.target.closest("#vlEdCover")) return setCover();
      if (id === "vlEdLAdd") return addLang();
      const xr = e.target.closest("[data-xlrm]"); if (xr) return rmLang(xr.dataset.xlrm);
      const vb = e.target.closest("[data-vis]"); if (vb) return setVis(vb.dataset.vis);
      if (id === "vlEdSelX") { ED.sel.clear(); ED.selMode = false; renderRows(); return; }
      if (id === "vlEdSelDel") return delRows([...ED.sel]);
      if (id === "vlEdSelSet") { const sid = await needSet(); if (!sid) return; await flush(); const m = mainCol(curS()), keys = new Set(realRows().filter(r => ED.sel.has(r.id)).map(r => norm(r.v[m.id] || "")).filter(Boolean));      // b7: un set solo con las tarjetas marcadas
        ED.sel.clear(); ED.selMode = false; return V.newSetFrom([sid], keys); }
      if (id === "vlEdSelCp") return cardsToSet([...ED.sel], false);
      if (id === "vlEdSelMv") return cardsToSet([...ED.sel], true);
      const r = rowOf(e.target); if (!r) return;
      const trConfirm = e.target.closest("[data-tr-confirm]");
      if (trConfirm) { commitPending(); pushHist(); delete r.tr[trConfirm.dataset.trConfirm]; renderRows(); scheduleSave(); return; }
      const lb = e.target.closest("[data-lg]"); if (lb) return cellLang(r, lb);
      if (e.target.closest("[data-pick]")) return pickImg(r);
      const sb = e.target.closest("[data-say]"); if (sb) { const c = textCols(curS()).find(x => x.id === sb.dataset.say); return c && speakLang(((r.a[c.id] ? r.a[c.id] + " " : "") + (r.v[c.id] || "")).trim(), lgOf(r, c)); }      // cada casilla, en su idioma
      if (e.target.closest("[data-more]")) { ED.open.has(r.id) ? ED.open.delete(r.id) : ED.open.add(r.id); renderRows(); return; }
      if (e.target.closest("[data-dup]")) { if (rowEmpty(r)) return; commitPending(); pushHist(); const c = normRow(JSON.parse(JSON.stringify(r))); c.id = rid(); ED.rows.splice(ED.rows.indexOf(r) + 1, 0, c); afterStructural(); if (window.NAV) NAV.brilla(`#vlTab tr[data-id="${CSS.escape(c.id)}"]`); return; }
      if (e.target.closest("[data-del]")) { if (rowEmpty(r)) return; return delRows([r.id]); }
      const ck = e.target.closest("[data-sel]");
      if (ck) {
        if (e.shiftKey && ED.last) { const list = realRows().map(x => x.id), a = list.indexOf(ED.last), b = list.indexOf(r.id); if (a >= 0 && b >= 0) { const [p, q] = a < b ? [a, b] : [b, a]; list.slice(p, q + 1).forEach(x => ED.sel.add(x)); } }
        else ck.checked ? ED.sel.add(r.id) : ED.sel.delete(r.id);
        ED.last = r.id; renderRows();
      }
    });
    ed.addEventListener("change", e => {
      if (!ED) return; const tg = e.target, d = tg.dataset;
      if (tg.id === "vlSelAll") { ED.rows.forEach(r => { if (!rowEmpty(r)) tg.checked ? ED.sel.add(r.id) : ED.sel.delete(r.id); }); return renderRows(); }
      if (tg.id === "vlEdFile" || tg.id === "vlEdJsonF") { const f = [...tg.files]; tg.value = ""; if (f.length) importIntoSet(f[0]); return; }
      if (tg.id === "vlEdImgF") { const f = [...tg.files]; tg.value = ""; if (f.length) imagesToRows(f, null); return; }
      if (tg.id === "vlEdL1" || tg.id === "vlEdL2") { const tc = textCols(curS()), k = tg.id === "vlEdL1" ? 0 : 1; if (tg.value === "-") return; return setColLang(tc[k] ? tc[k].id : null, tg.value); }
      if (d.xl) return setColLang(d.xl, tg.value);
      if (tg.id === "vlPPsep" || tg.id === "vlPPskip" || tg.id === "vlPPmode" || tg.id === "vlPPrep") return ppUpdate();
      if (tg.id === "vlEdTitle" || tg.id === "vlEdDesc") { if (!ED.draft) saveNow(); return; }
      if (d.a !== undefined) { const r = rowOf(tg); if (r) { r.a[d.a] = tg.value; scheduleSave(); } }
      if (d.v !== undefined) {                                                      // «el perro» escrito de corrido → artículo + palabra
        const r = rowOf(tg), c = textCols(curS()).find(x => x.id === d.v);
        if (r && c && c.art && lgOf(r, c) === "es" && c.lang === "es" && !r.a[c.id]) { const p = partir(c, tg.value); if (p.art) { r.a[c.id] = p.art; r.v[c.id] = p.w; tg.value = p.w; const sel = tg.parentNode.querySelector("select[data-a]"); if (sel) sel.value = p.art; if (autoImg(r)) { const tr = trOf(r), td = tr && tr.querySelector("td.c-img"); if (td) { td.innerHTML = imgCell(r); V.hydrate(td); } } scheduleSave(); } }
      }
      commitPending(); refreshUndoBtns();
    });
    ed.addEventListener("focusin", e => { if (ED && (e.target.dataset.v || e.target.dataset.a || e.target.dataset.sy) && ED.pre == null) ED.pre = snap(); });
    ed.addEventListener("focusout", e => {
      if (!ED) return;
      if ((e.target.id === "vlEdTitle" || e.target.id === "vlEdDesc") && ED.metaP) { saveNow(); return; }
      if ((e.target.dataset.v || e.target.dataset.a || e.target.dataset.sy) && ED.timer) saveNow();
    });
    ed.addEventListener("input", e => {
      if (!ED) return; const tg = e.target, d = tg.dataset;
      if (tg.id === "vlEdTitle" || tg.id === "vlEdDesc") {
        const k = tg.id === "vlEdTitle" ? "name" : "desc";
        if (ED.draft) { ED.draft[k] = tg.value; if (k === "name") renderPath(); } else ED.metaP = Object.assign({}, ED.metaP, { [k]: tg.value });
        return scheduleSave();
      }
      if (tg.id === "vlPPt") return ppUpdate();
      if (!d.v && !d.a && !d.sy) return;
      const r = rowOf(tg); if (!r) return; const tr = trOf(r); if (!tr) return;
      if (d.a) r.a[d.a] = tg.value;
      if (d.sy) r.sy[d.sy] = tg.value;
      if (d.v) {
        const wasBlank = rowEmpty(r); r.v[d.v] = tg.value;
        if (r.tr && r.tr[d.v]) { delete r.tr[d.v]; const mark = tr.querySelector(`[data-tr-confirm="${CSS.escape(d.v)}"]`); if (mark) mark.remove(); refreshTrConfirmAll(); }
        const det = tb().querySelector(`tr[data-det="${CSS.escape(r.id)}"]`), syl = det && det.querySelector(`[data-sy="${CSS.escape(d.v)}"]`); if (syl) syl.placeholder = autoSyl(tg.value);
        if (autoImg(r)) { const c = tr.querySelector("td.c-img"); if (c) { c.innerHTML = imgCell(r); V.hydrate(c); } }
        const blank = rowEmpty(r);
        if (blank !== wasBlank) {
          tr.classList.toggle("blank", blank);
          const dg = tr.querySelector(".c-drag"); if (blank) { delete dg.dataset.drag; dg.textContent = ""; } else { dg.dataset.drag = "1"; dg.textContent = "⋮⋮"; }
          const ck = tr.querySelector("[data-sel]"); if (ck) ck.disabled = blank;
          if (!blank && ED.rows[ED.rows.length - 1] === r) { const nb = blankRow(); ED.rows.push(nb); tb().insertAdjacentHTML("beforeend", rowHTML(nb, 0)); }
          renumber();
        }
      }
      if (d.sy || (d.v && hidCols(curS()).some(c => c.id === d.v))) { const mb = tr.querySelector(".c-more"); if (mb) mb.innerHTML = moreBtn(r, curS()); }
      refreshUndoBtns(); scheduleSave();
    });
    ed.addEventListener("keydown", e => {
      if (!ED) return; const tg = e.target, mod = e.ctrlKey || e.metaKey;
      if ((tg.id === "vlEdTitle" || tg.id === "vlEdDesc") && e.key === "Enter" && !mod) { e.preventDefault(); if (tg.id === "vlEdTitle") $("vlEdDesc").focus(); else { const r = realRows()[0] || ED.rows[0]; focusRow(r); } return; }
      const inp = tg.closest && tg.closest("tbody input[data-v], tbody input[data-a], tbody select[data-a], tbody input[data-sy]");
      if (mod && e.key === "Enter") { e.preventDefault(); return addRowAfter(inp ? rowOf(inp) : null); }
      if (!inp) return;
      if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); return moveRow(rowOf(inp), e.key === "ArrowUp" ? -1 : 1, inp.dataset.v); }
      if (e.key === "Enter" && !e.altKey && inp.tagName === "INPUT") { e.preventDefault(); focusSib(rowOf(inp), inp, e.shiftKey ? -1 : 1); }
    });
    /* pegar varias líneas en una casilla → una fila por línea */
    ed.addEventListener("paste", e => {
      const inp = e.target.closest && e.target.closest("tbody input[data-v]"); if (!inp || !ED) return;
      const txt = (e.clipboardData || window.clipboardData).getData("text") || "", lines = txt.replace(/\r/g, "").split("\n").filter(l => l.trim());
      if (lines.length < 2) return;
      e.preventDefault(); const r = rowOf(inp), rows = linesToRows(lines, inp.dataset.v, "auto");
      if (r && !rowEmpty(r)) { const f = fillDown(rows, r); if (f.fill + f.add) toast(t("b7Filled", f) + " · Ctrl+Z"); return; }      // b7: en una fila con palabra, como en Excel: rellena hacia abajo
      const n = insertRows(rows, r); if (n) toast(t("vlPastedRows", { n }) + " · Ctrl+Z");
    });
    /* arrastrar archivos al editor: imágenes → palabras (sobre el hueco de una fila: la imagen de esa fila) · CSV/Excel/JSON → importar */
    const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files");
    ed.addEventListener("dragover", e => { if (!ED || !hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; const c = e.target.closest && e.target.closest("td.c-img"); ed.querySelectorAll("td.vldropc").forEach(x => { if (x !== c) x.classList.remove("vldropc"); }); if (c) c.classList.add("vldropc"); ed.classList.toggle("vldrop", !c); });
    ed.addEventListener("dragleave", e => { if (e.target === ed) ed.classList.remove("vldrop"); const c = e.target.closest && e.target.closest("td.vldropc"); if (c && !c.contains(e.relatedTarget)) c.classList.remove("vldropc"); });
    ed.addEventListener("drop", async e => {
      if (!ED || !hasFiles(e)) return; e.preventDefault(); ed.classList.remove("vldrop"); ed.querySelectorAll("td.vldropc").forEach(x => x.classList.remove("vldropc"));
      const onC = e.target.closest && e.target.closest("td.c-img"), files = onC ? [...e.dataTransfer.files] : await V.filesFromDrop(e.dataTransfer), im = files.filter(isImgFile), other = files.filter(f => !isImgFile(f));
      const onCell = onC && onC.isConnected ? onC : null, r = onCell ? rowOf(onCell) : null;
      if (im.length) await imagesToRows(im, im.length === 1 && r ? r : null);
      if (other.length) importIntoSet(other[0]);
    });
    /* reordenar filas arrastrando ⋮⋮ (ratón y dedo) */
    ed.addEventListener("pointerdown", e => {
      const h = e.target.closest("[data-drag]"); if (!h || !ED) return;
      commitPending(); const tr = h.closest("tr"), fid = tr.dataset.id, old = snap(), E = ED;
      const det = tb().querySelector(`tr[data-det="${CSS.escape(fid)}"]`); if (det) det.remove();
      NAV.arrastra(e, { caja: tb(), fila: tr, sel: "tr[data-id]:not(.blank)", fin: () => {
        if (ED !== E || !tr.isConnected) return; const rows = [...tb().querySelectorAll("tr[data-id]")].map(x => ED.rows.find(r => r.id === x.dataset.id)).filter(Boolean);
        if (rows.map(r => r.id).join() === ED.rows.map(r => r.id).join()) return renderRows();
        pushHist(old); ED.rows = [...rows.filter(r => !rowEmpty(r)), ...rows.filter(r => rowEmpty(r))]; afterStructural(); NAV.brilla(`#vlTab tr[data-id="${CSS.escape(fid)}"]`);
      } });
    });
  }
  async function edMore(anchor) {
    const slow = +LSget("vdmRate", 1) < 1;
    openMenu(anchor, [
      { label: "⚙ " + t("vlFcCfg"), run: async () => { const id = await needSet(); if (id) fcCfgModal(id); } },
      { label: "▥ " + t("vlCols"), run: async () => { const id = await needSet(); if (id) colsModal(id); } },
      { label: "⬇ " + t("exportBtn"), run: async () => { const id = await needSet(); if (id) exportModal([id]); } },
      ...(window.COM && ED && !ED.draft ? COM.menu("f", ED.id) : []),
      { label: "☑ " + t(ED.selMode ? "vlSelRowsEnd" : "vlSelRows"), run: () => { ED.selMode = !ED.selMode; if (!ED.selMode) ED.sel.clear(); renderRows(); } },
      { label: "🔊 " + t(slow ? "vlRateNormal" : "vlRateSlow"), run: () => { LSset("vdmRate", slow ? 1 : 0.7); toast("🔊 " + t(slow ? "rateNormal" : "rateSlow")); } }
    ]);
  }
  async function delRows(ids) {
    if (!ids.length) return; const E = ED, m = mainCol(curS()), u = ids.length === 1 ? ED.rows.find(r => r.id === ids[0]) : null, w = u && m ? String(u.v[m.id] || "").trim() : "";      // v0.42-b1.2: pregunta antes; Enter = sí
    if (!await confirmBox(ids.length > 1 ? t("nvDelCards", { n: ids.length }) : w ? t("nvDelCard", { w }) : t("nvDelCard0"), t("nvSi"), true, t("nvNoB")) || ED !== E) return; commitPending(); pushHist();
    ED.rows = ED.rows.filter(r => !ids.includes(r.id)); ids.forEach(i => { ED.sel.delete(i); ED.open.delete(i); }); afterStructural();
    toast(ids.length > 1 ? t("vlCardsDeleted", { n: ids.length }) + " · Ctrl+Z" : t("nvGone1"));
  }
  async function pickImg(r) {
    commitPending();
    const s = curS(), m = mainCol(s), word = m ? (r.v[m.id] || "").trim() : "", words = rowWords(s, r);
    const act = await V.pickImg({ label: word || "—", words, img: r.img, imgM: r.imgM, auto: true, help: word ? "" : t("vlImgNameHelp") });      // 15D2: la ventana común (4 propuestas, banco, subir, URL)
    if (!act || !ED) return;
    if (act.frame) { if (await V.reframeImg(r.img)) renderRows(); return; }                       // 13.0
    if (act.del) { await saveNow(); await V.deleteImgs([r.img]); return; }                          // 14.0: borrar de la biblioteca de imágenes (y de todas las fichas)
    let img = act.img;
    if (act.upload) { const ids = await V.uploadFlow(act.upload, word ? { forName: word, words } : {}); if (!ids.length) return; img = ids[0]; }
    if (img) await ensureImgCol(); if (!ED) return;
    pushHist();
    if (act.auto) { r.imgM = false; r.img = ""; autoImg(r); } else { r.img = img || ""; r.imgM = true; if (img) fillWordFromImg(r, img); }      // 14.0: «Quitar imagen» = sin imagen a propósito
    afterStructural();
  }
  async function cardsToSet(ids, move) {
    commitPending(); await saveNow(); if (!ED || ED.draft) return;
    const others = Object.entries(S).filter(([id]) => id !== ED.id).map(([id, s]) => ({ id, ...s })).sort(byName);
    if (!others.length) return toast(t("vlNoOtherSet"), true);
    const r = await openModal(`<h2>${esc(t(move ? "vlCardsMove" : "vlCardsCopy"))} (${ids.length})</h2><select class="field w" id="vlTo" size="10" style="font-size:var(--tx)">${others.map(s => `<option value="${s.id}">${esc(pathText({ k: "s", id: s.id, ...s }))} › ${esc(s.name)}</option>`).join("")}</select>
      <p class="muted" style="font-size:var(--t13)">${esc(t("vlCardsMapHelp"))}</p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlToOk">${esc(t("ok"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#vlTo").selectedIndex = 0; m.querySelector("#vlToOk").onclick = () => done(m.querySelector("#vlTo").value); } });
    if (!r || !ED) return;
    const src = S[ED.id], dst = S[r]; if (!dst) return;
    const cmap = mapCols(colsOf(src), colsOf(dst)), cur = await B.get(P("vlib/c/" + r)) || {}; let pos = Object.keys(cur).length; const add = {};
    ED.rows.filter(x => ids.includes(x.id)).forEach(x => { const c = { pos: pos++ }, v = {}, a = {}, sy = {}, lg = {};
      for (const [from, to] of Object.entries(cmap)) { if (x.v[from]) v[to] = x.v[from]; if (x.a[from]) a[to] = x.a[from]; if (x.sy[from]) sy[to] = x.sy[from]; if (x.v[from]) { const l = lgOf(x, colsOf(src).find(k => k.id === from)), d = colsOf(dst).find(k => k.id === to); if (l && l !== d.lang) lg[to] = l; } }
      if (!Object.keys(v).length) return; c.v = v; if (Object.keys(a).length) c.a = a; if (Object.keys(sy).length) c.sy = sy; if (Object.keys(lg).length) c.lg = lg; if (x.img && imgCol(dst)) { c.img = x.img; if (x.imgM) c.imgM = true; } else if (x.imgM && !x.img && imgCol(dst)) c.imgM = true; if (x.ex) c.ex = x.ex;
      add[move && !cur[x.id] ? x.id : rid()] = c; });
    const n = Object.keys(add).length; if (!n) return toast(t("vlCardsNoMatch"), true);
    await B.update(P("vlib/c/" + r), add); rawSet(r, null); await write({ [`s/${r}/n`]: (dst.n || 0) + n, [`s/${r}/updatedAt`]: B.now() });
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
        <label>${c.lang === "es" ? `${esc(t("vbDelante"))} <select class="field" data-art="${i}">${[["1", "vlColArt"], ["pro", "vbPron"], ["", "vbNada"]].map(([k, l]) => `<option value="${k}"${(c.art === "pro" ? "pro" : c.art ? "1" : "") === k ? " selected" : ""}>${esc(t(l))}</option>`).join("")}</select>` : `<input type="checkbox" data-art="${i}" ${c.art ? "checked" : ""}> ${esc(t("vlColArt"))}`}</label>
        ${c.lang === "es" ? `<label><input type="checkbox" data-sy="${i}" ${c.syl ? "checked" : ""}> ${esc(t("vlSyl"))}</label>` : ""}`}
        <span class="sp"></span><button class="btn icon" data-rm="${i}" title="${esc(t("delete"))}">✕</button></div>`).join("");
      m.querySelector("#vlCAdd").disabled = W.length >= MAXC; m.querySelector("#vlCAddI").disabled = W.length >= MAXC || W.some(c => c.type === "img");
      m.querySelector("#vlCN").textContent = t("vlColsN", { n: W.length, max: MAXC });
    };
    const r = await openModal(`<h2>▥ ${esc(t("vlCols"))}: ${esc(s.name)}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("vlColsHelp"))}</p>
      <div id="vlCL"></div><div class="row"><button class="btn small" id="vlCAdd">＋ ${esc(t("vlColAdd"))}</button><button class="btn small" id="vlCAddI">＋ 🖼 ${esc(t("vlColImg"))}</button><span class="sp"></span><span class="muted" id="vlCN"></span></div>
      <p class="msg bad" id="vlCErr"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlCOk">${esc(t("save"))}</button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => {
        draw(m);
        m.addEventListener("input", e => { const i = e.target.dataset.lb; if (i != null) W[i].label = e.target.value; });
        m.addEventListener("change", e => { const d = e.target.dataset;
          if (d.lg != null) { const c = W[d.lg], old = c.lang; c.lang = e.target.value; if (!c.label || c.label === (old ? t("vlLang_" + old) : t("vlColText"))) c.label = c.lang ? t("vlLang_" + c.lang) : t("vlColText"); if (c.lang !== "es") c.syl = false; draw(m); }
          if (d.art != null) W[d.art].art = e.target.type === "checkbox" ? e.target.checked : e.target.value === "pro" ? "pro" : !!e.target.value; if (d.sy != null) W[d.sy].syl = e.target.checked; });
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
            done(W.map(c => { const o = { id: c.id, type: c.type || "text", label: String(c.label || "").trim() || t("vlColImg") }; if (c.type !== "img") { o.lang = c.lang || ""; if (c.art) o.art = c.art === "pro" && c.lang === "es" ? "pro" : true; if (c.syl && c.lang === "es") o.syl = true; } return o; }));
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
    const r = await openModal(`<h2>⚙ ${esc(t("vlFcCfg"))}: ${esc(s.name)}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("vlFcCfgHelp"))}</p>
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
      const o = { k: c.id, t: tx }, lg = {}; for (const col of cols) if (tx[col.id] && c.lg && c.lg[col.id] && c.lg[col.id] !== col.lang) lg[col.id] = c.lg[col.id]; if (Object.keys(lg).length) o.lg = lg; let img = c.img && V.hasImg(c.img) ? c.img : "";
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
  const vCol = id => VF.cols.find(c => c.id === id), vLang = (c, col) => (c.lg && c.lg[col.id]) || col.lang;      // 15D: idioma propio de la casilla
  function vLines(list, c, big) {
    return list.map(vCol).filter(col => col && col.type !== "img" && c.t[col.id]).map((col, i) =>
      `<div class="vfl${big && i === 0 ? " big" : ""}"><span class="vflt"${vLang(c, col) ? ` lang="${esc(vLang(c, col))}"` : ""}>${vLang(c, col) === "es" && window.VERBOS ? VERBOS.html(String(c.t[col.id]).replace(/[\[\]]/g, "")) : esc(String(c.t[col.id]).replace(/[\[\]]/g, ""))}</span>${col.lang ? `<button class="vfsay" data-vsay="${esc(col.id)}" aria-label="🔊">🔊</button>` : ""}<small class="vfll">${esc(vLang(c, col) !== col.lang ? langName(vLang(c, col)) : col.label)}</small></div>`).join("");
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
    box.innerHTML = `<div class="vftop"><button class="btn small" id="vfX">${esc(VF.teacher ? t("back") : "✕ " + t("close"))}</button><div class="vftitle">🃏 ${esc(VF.title)}</div><span class="vfcount">${n ? VF.i + 1 : 0} / ${n}</span>
        <button class="btn icon${VF.shuf ? " on" : ""}" id="vfShuf" title="${esc(t("fcShuffle"))}">🔀</button><button class="btn icon" id="vfCols" title="${esc(t("vlFcCfg"))}">⚙</button><button class="btn icon" id="vfFull" title="${esc(t("fcFull"))}">⛶</button></div>
      ${c ? `<div class="vfcard" id="vfCard" tabindex="0">
          ${imgF ? `<div class="vfimg"><img data-vimg="${esc(c.img)}" alt=""></div>` : ""}
          <div class="vffront">${au.length ? `<div class="vfaud">${au.map(col => `<button class="vfsay big" data-vsay="${esc(col.id)}" aria-label="🔊 ${esc(col.label)}">🔊</button>`).join("")}</div>` : ""}${fl}</div>
          ${hasBack ? `<div class="vfback${rev ? " on" : ""}">${rev ? (imgB ? `<div class="vfimg s"><img data-vimg="${esc(c.img)}" alt=""></div>` : "") + al + bl : `<span class="vfhide">${esc(t("vlFcTapShow"))}</span>`}</div>` : ""}
          ${mk ? `<span class="fcmk m${mk}">${mk === 1 ? "✔" : "↻"}</span>` : ""}</div>
        <div class="vfnav"><button class="btn" id="vfPrev" ${VF.i > 0 ? "" : "disabled"} aria-label="◀">◀</button>${hasBack ? `<button class="btn" id="vfRev">${esc(t(rev ? "vlFcHide" : "vlFcShow"))}</button>` : ""}<button class="btn" id="vfNext" ${VF.i < n - 1 ? "" : "disabled"} aria-label="▶">▶</button></div>
        <div class="vfnav"><button class="btn fcknow${mk === 1 ? " on" : ""}" id="vfKnow">✔ ${esc(t("fcKnow"))}</button><button class="btn fcrev${mk === 2 ? " on" : ""}" id="vfRevw">↻ ${esc(t("fcReview"))}</button></div>`
        : `<div class="card" style="max-width:480px;text-align:center"><p style="font-size:var(--t18)">${esc(t("fcNoReview"))}</p></div>`}
      <div class="vfnav vftools"><label class="fcopt"><input type="checkbox" id="vfOnly" ${VF.only ? "checked" : ""}> ${esc(t("fcOnlyRev", { n: nRev }))}</label>${nKnow || nRev ? `<button class="btn small" id="vfReset">${esc(t("fcResetMarks"))}</button>` : ""}
        <span class="muted" style="font-size:var(--t13)">${esc(t("fcStats", { k: nKnow, r: nRev, n: VF.cards.length }))}</span></div>`;
    box.querySelectorAll("img[data-vimg]").forEach(async el => { const id = el.dataset.vimg; let d = VF.mem.get(id); if (!d) { d = await VF.img(id); if (d) VF.mem.set(id, d); } if (d && el.dataset.vimg === id) el.src = d; });
    if (au.length && VF.spoken !== c.k) { VF.spoken = c.k; speakLang(c.t[au[0].id], vLang(c, au[0])); }       // «solo audio»: suena al llegar a la ficha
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
      <p class="muted" style="font-size:var(--t13)">${esc(t("vlFcViewNote"))}</p><div class="mbtns"><button class="btn small" id="vfDef">${esc(t("vlFcViewDef"))}</button><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vfOk">${esc(t("ok"))}</button></div>`,
      { wide: true, onOpen: (m, done) => {
        sidesWire(m);
        m.querySelector("#vfDef").onclick = () => done({ def: true });
        m.querySelector("#vfOk").onclick = () => { const sd = sidesRead(m); if (sd.front.length || sd.audio.length) done({ f: sd.front, b: sd.back, a: sd.audio }); };
      } });
    if (!r) return;
    if (r.def) { try { localStorage.removeItem("vdmVfcCols:" + VF.key); } catch (e) {} toast(t("vlFcViewReset")); return; }
    VF.front = r.f; VF.back = r.b; VF.audio = r.a; VF.spoken = ""; LSset("vdmVfcCols:" + VF.key, { f: r.f, b: r.b, a: r.a }); VF.rev = false; renderViewer();
  }
  const sinVoz = new Set();
  function speakLang(text, lang) {
    text = String(text || "").replace(/[\[\]]/g, "").replace(/él\/ella/g, "él, ella").replace(/ellos\/ellas/g, "ellos, ellas").trim();                   // b5: sin los corchetes
    if (!text) return; if (!("speechSynthesis" in window)) return toast(t("noVoice"), true);
    const code = VOICE[lang] || lang || "es-ES", vs = speechSynthesis.getVoices(), pre = (lang || "es").toLowerCase();
    const v = vs.find(x => x.lang.replace("_", "-").toLowerCase() === code.toLowerCase()) || vs.find(x => x.lang.toLowerCase().startsWith(pre));
    if (vs.length && !v && !sinVoz.has(pre)) { sinVoz.add(pre); toast("🔇 " + t("vzNo", { l: V.lang && V.lang() === "en" ? langName(lang || "es") : langName(lang || "es").toLowerCase() }), true); }      // una vez por idioma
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
      if (b.dataset.vsay) { e.stopPropagation(); const c = VF.cards[vVisible()[VF.i]], col = vCol(b.dataset.vsay); return c && col && speakLang(c.t[col.id], vLang(c, col)); }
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
  /* 14A: JSON con número de línea en los errores (js/importar.js). Formatos: el de la app (vdm-set/vdm-sets) y el de flashcards
     {"titulo", "descripcion", "idiomas": ["es","et"], "tarjetas": [{"es": "perro", "et": "koer", "imagen": "perro"}]} (o una lista de tarjetas). */
  function oneVdm(s, base, out) { if (!s || !Array.isArray(s.cols)) return; const cards = {}; arr(s.cards).forEach((c, i) => { const o = { v: c.v || {}, pos: i }; if (c.a) o.a = c.a; if (c.sy) o.sy = c.sy; if (c.lg && typeof c.lg === "object") o.lg = c.lg; if (c.ex) o.ex = c.ex; if (c.img) { const im = V.imgsByKey(c.img)[0]; if (im) { o.img = im; o.imgM = true; } } cards[rid() + i] = o; }); out.push({ name: s.name || base, desc: s.desc || "", cols: s.cols.slice(0, MAXC), cards, fc: s.fc, path: s.path || [] }); }
  function flashToSet(f, base, report) {
    const cols = [imgColDef()], idmap = {};
    f.idiomas.forEach(k => {
      const h = HEAD[norm(k)], lang = h && !h.startsWith("@") ? h : (LANGS.includes(k) && k ? k : "");
      if (h && h.startsWith("@")) return;
      const same = lang && cols.find(c => c.lang === lang); if (same) { idmap[k] = same.id; return; }
      if (cols.length >= MAXC) { report.cut = true; return; }
      const c = lang ? mkCol(lang) : { id: "c" + rid().slice(-6) + cols.length, type: "text", lang: "", label: k }; cols.push(c); idmap[k] = c.id;
    });
    const es = cols.find(c => c.lang === "es") || cols.find(c => c.type !== "img"), cards = {};
    f.tarjetas.forEach((c, i) => {
      const v = {}; for (const [k, x] of Object.entries(c.v)) if (idmap[k]) v[idmap[k]] = x; if (!Object.keys(v).length) return;
      const o = { v, pos: i }; if (c.art && es) o.a = { [es.id]: c.art }; if (c.syl && es) o.sy = { [es.id]: c.syl };
      if (c.imagen) { const im = V.imgsByKey(c.imagen)[0]; if (im) { o.img = im; o.imgM = true; } else report.noImg = (report.noImg || 0) + 1; }
      cards[rid() + i] = o;
    });
    return { name: f.titulo || base, title: f.titulo, desc: f.desc, cols, cards };
  }
  function parseJsonText(txt, base) {
    const out = [], report = {}, r = VI.parseJSON(txt);
    if (!r.ok) { const e = new Error("json"); e.json = r.error; throw e; }
    const j = r.value;
    if (j && j.format === "vdm-set") oneVdm(j, base, out); else if (j && j.format === "vdm-sets") arr(j.sets).forEach(s => oneVdm(s, base, out));
    else { const f = VI.flashDeJSON(j, r.locs); report.errores = f.errores; if (!f.tarjetas.length) { const e = new Error("json"); e.list = f.errores.length ? f.errores : [{ code: "sinTarjetas", line: 1 }]; throw e; } out.push(flashToSet(f, base, report)); }
    return { sets: out, report };
  }
  const jsonErrMsg = e => t("impJsonAt", { line: e.line, col: e.col, msg: t("impErr_" + e.code) }) + (e.near ? " · «" + e.near + "»" : "");
  const cardErrMsg = x => x.code === "sinTarjetas" ? t("impNoCards") : t("impCard_" + (x.code || "sinTexto"), { n: x.n || "?", line: x.line || "?" });
  async function parseFile(file) {
    const base = file.name.replace(/\.[a-z0-9]{2,5}$/i, "").trim() || "Set", report = {}, out = [];
    if (/\.json$/i.test(file.name)) return parseJsonText(await file.text(), base);
    if (/\.xlsx?$/i.test(file.name)) {
      await V.loadScript("xlsx"); const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      wb.SheetNames.forEach(sn => { const s = rowsToSet(wb.SheetNames.length > 1 ? `${base} · ${sn}` : base, XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: "" }), report); if (s) out.push(s); });
    } else { const txt = await file.text(); if (/^\s*[[{]/.test(txt)) return parseJsonText(txt, base); const s = rowsToSet(base, V.parseCSV(txt), report); if (s) out.push(s); }
    out.forEach(s => { s.title = ""; });
    return { sets: out, report };
  }
  async function importFiles(files, pid) {
    const all = [], rep = { cut: false, noImg: 0, fail: [], errs: [] };
    for (const f of files) { try { const r = await parseFile(f); all.push(...r.sets); if (r.report.cut) rep.cut = true; rep.noImg += r.report.noImg || 0; (r.report.errores || []).forEach(x => rep.errs.push(f.name + ": " + cardErrMsg(x))); }
      catch (e) { if (!e.json && !e.list) console.error(e); rep.fail.push(f.name + (e.json ? " → " + jsonErrMsg(e.json) : e.list ? " → " + e.list.map(cardErrMsg).join(" · ") : "")); } }
    if (!all.length) return toast(t("vlImpNone") + (rep.fail.length ? " (" + rep.fail.join(", ") + ")" : ""), true);
    const ok = await openModal(`<h2>⬆ ${esc(t("vlImpT"))}</h2><p>${esc(t("vlImpWhere", { where: folderLabel(pid) }))}</p>
      <div class="prev"><table><tr><th>${esc(t("vlColName"))}</th><th>${esc(t("vlCols"))}</th><th>${esc(t("vlColCards"))}</th></tr>${all.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.cols.map(c => c.type === "img" ? "🖼" : c.label).join(" · "))}</td><td>${Object.keys(s.cards).length}</td></tr>`).join("")}</table></div>
      ${rep.cut ? `<p class="lbbad" style="font-size:var(--t14)">${esc(t("vlImpCut", { max: MAXC }))}</p>` : ""}${rep.noImg ? `<p class="muted" style="font-size:var(--t14)">${esc(t("vlImpNoImg", { n: rep.noImg }))}</p>` : ""}${rep.fail.length ? `<p class="lbbad" style="font-size:var(--t14)">${esc(t("vlImpFail", { f: rep.fail.join(", ") }))}</p>` : ""}
      ${rep.errs.length ? `<p class="lbbad" style="font-size:var(--t14)">${rep.errs.slice(0, 8).map(esc).join("<br>")}</p>` : ""}
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vlIOk">${esc(t("vlImpGo", { n: all.length }))}</button></div>`,
      { wide: true, onOpen: (m, done) => { m.querySelector("#vlIOk").onclick = () => done(true); } });
    if (!ok) return;
    const created = [];
    for (const s of all) {
      let fid = pid;
      for (const nm of arr(s.path)) { const ex = kidsF(fid).find(f => norm(f.name) === norm(nm)); if (ex) fid = ex.id; else { const id = rid(), now = B.now(); await write({ ["f/" + id]: { name: nm, parent: fid, color: "", order: nextOrd(fid), createdAt: now, updatedAt: now } }); created.push({ k: "f", id }); fid = id; } }
      const extra = {}; if (s.fc) extra.fc = s.fc; if (s.desc) extra.desc = s.desc;
      const id = await createSet(fid, s.name, s.cols, s.cards, Object.keys(extra).length ? extra : null); if (fid === pid) created.push({ k: "s", id });
    }
    pushUndo(t("vlImpT"), () => hardDelete(created)); toast(t("vlImpDone", { n: all.length })); render();
  }
  async function importIntoSet(file) {
    if (!ED) return; commitPending(); impMsg(null);
    let r; try { r = await parseFile(file); } catch (e) { if (!e.json && !e.list) console.error(e); return impMsg(e.json ? [file.name, jsonErrMsg(e.json)] : e.list ? [file.name, ...e.list.map(cardErrMsg)] : t("vlImpNone"), true); }
    const src = r.sets[0]; if (!src) return impMsg(t("vlImpNone"), true);
    if (!realRows().length) { if (ED.draft && !String(ED.draft.name || "").trim() && !src.title) ED.draft.name = src.name; await adoptFrom(src); if (!ED) return; }
    const s = curS(), cm = mapCols(src.cols, colsOf(s)), lost = src.cols.filter(c => c.type !== "img" && !cm[c.id]).map(c => c.label);
    const m0 = mainCol(s), have = new Set(ED.rows.map(x => norm(x.v[m0.id] || "")).filter(Boolean)); let add = 0, dup = 0;
    const rows = [];
    V.cardList(src.cards).forEach(c => { const x = blankRow();
      for (const [f, to] of Object.entries(cm)) { if (c.v && c.v[f]) x.v[to] = c.v[f]; if (c.a && c.a[f]) x.a[to] = c.a[f]; if (c.sy && c.sy[f]) x.sy[to] = c.sy[f]; if (c.lg && LANGS.includes(c.lg[f])) x.lg[to] = c.lg[f]; }
      if (rowEmpty(x)) return; const k = norm(x.v[m0.id] || ""); if (k && have.has(k)) { dup++; return; } if (k) have.add(k);
      if (c.img && imgCol(s)) { x.img = c.img; x.imgM = !!c.imgM; } rows.push(x); add++; });
    const errs = (r.report.errores || []).map(cardErrMsg);
    if (!rows.length) return impMsg([t("vlImpIntoNone", { dup }), ...errs], true);
    insertRows(rows, null);
    const msg = t("vlImpInto", { n: add, dup }) + (lost.length ? " · " + t("vlImpLost", { cols: lost.join(", ") }) : "") + (r.report.noImg ? " · " + t("vlImpNoImg", { n: r.report.noImg }) : "");
    if (errs.length) impMsg([msg, ...errs], true); else toast(msg);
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
      <p class="muted" style="font-size:var(--t13)">${esc(t("vlExpHelp"))}</p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { onOpen: (m, done) => m.addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b) done(b.dataset.f); }) });
    if (!fmt) return;
    const slug = n => (String(n || "set").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "set").slice(0, 60);
    try {
      if (fmt === "csv") { const { head, rows } = await setTable(ids[0]); V.download(new Blob(["﻿" + [head, ...rows].map(r => r.map(csvCell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }), slug(S[ids[0]].name) + ".csv"); }
      else if (fmt === "xlsx") { await V.loadScript("xlsx"); const { head, rows } = await setTable(ids[0]); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head, ...rows]), "Set"); XLSX.writeFile(wb, slug(S[ids[0]].name) + ".xlsx"); }
      else {
        const all = V.imgs(), sets = [];
        for (const id of ids) { const s = S[id], cards = V.cardList(await B.get(P("vlib/c/" + id)));
          sets.push({ name: s.name, path: fPath(sFol(s)).map(p => p.name), cols: colsOf(s), fc: fcOf(s), cards: cards.map(c => { const o = { v: c.v || {} }; if (c.a) o.a = c.a; if (c.sy) o.sy = c.sy; if (c.lg) o.lg = c.lg; if (c.ex) o.ex = c.ex; if (c.img && all[c.img]) o.img = all[c.img].name; return o; }) }); }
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
    const by = l => { const L = textCols(s).filter(x => x.id !== m.id && lgOf(c, x) === l), col = L.find(x => String((c.v || {})[x.id] || "").trim()) || L[0]; return col ? String((c.v || {})[col.id] || "").trim() : ""; };
    const w = { type: "word", es }, art = String((c.a || {})[m.id] || "").toLowerCase();
    if (art && (ES_ARTS.includes(art) || (esPro(m) && VERBOS.esPron(art)))) w.art = art;                 // v0.44-b3: el pronombre va en el sitio del artículo
    const sy = String((c.sy || {})[m.id] || "").trim(); if (sy) { w.syl = sy; w.sylM = true; }
    ["et", "en", "ru"].forEach(l => { const v = by(l); if (v) w[l] = v; });
    if (c.img && V.hasImg(c.img)) { w.img = c.img; if (c.imgM) w.imgM = true; } else if (c.imgM && !c.img) w.imgM = true;      // 14.0: «sin imagen» pasa al set
    const ex = c.ex || {}; ["gap", "hint", "tm"].forEach(k => { if (ex[k] !== undefined && ex[k] !== "") w[k] = ex[k]; });
    /* 3A-0: la palabra en cada idioma de las columnas (para elegir «Palabra en / Pareja en» al importar); en español, con su artículo */
    const L = {}; textCols(s).forEach(col => { const l = lgOf(c, col); if (!l || L[l]) return; const v = String((c.v || {})[col.id] || "").trim(); if (!v) return;
      const a = l === "es" ? String((c.a || {})[col.id] || "").toLowerCase() : ""; L[l] = (a && (ES_ARTS.includes(a) || (esPro(col) && VERBOS.esPron(a))) ? a + " " : "") + v; });
    if (Object.keys(L).length) w.L = L; w.main = lgOf(c, m) || "es"; w.setName = s.name || "";
    return w;
  }
  /* 11C · para «Crear actividad» y «Añadir palabras de la Biblioteca» */
  const setRows = () => Object.entries(S).map(([id, s]) => ({ id, name: s.name, path: fPath(sFol(s)).map(p => p.name).join(" › "), n: s.n || 0, langs: langsOf(s), codes: [...new Set(textCols(s).map(c => c.lang).filter(Boolean))], img: !!imgCol(s), vb: s.vb ? s.vb.inf : "" }))
    .sort((a, b) => ORD.cmp(a.path, b.path) || ORD.cmp(a.name, b.name));
  async function wordCards(ids) {
    if (ED && ids.includes(ED.id)) await flush();
    const out = [], seen = new Set();
    for (const id of ids) { const s = S[id]; if (!s) continue;
      for (const c of V.cardList(await B.get(P("vlib/c/" + id)))) { const w = vlToWord(s, c); if (!w) continue; const k = norm((w.art || "") + " " + w.es); if (seen.has(k)) continue; seen.add(k); w._fc = { set: id, ficha: w.es }; if (s.vb) w._vb = { inf: s.vb.inf, tipo: s.vb.tipo }; if (c.tr) { const m = textCols(s).filter(x => c.tr[x.id]).map(x => lgOf(c, x)); if (m.length) w._ia = m; } out.push(w); } }      // b6 (G1): tarjeta de origen = ítem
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
      <p class="muted" style="font-size:var(--t14)">${esc(t("vlMigOld"))}</p><div class="mbtns"><button class="btn small acc" data-close>${esc(t("ok"))}</button></div>`, { wide: true });
  }
  const pendingFc = () => Object.values(V.lib() || {}).filter(n => n && n.type === "fc" && !n.vlSkip && !(n.vl && S[n.vl])).length;

  /* Imágenes: dónde se usan en la Biblioteca (para borrar imágenes sin dejar fichas rotas) */
  async function usage(ids) {
    const all = await B.get(P("vlib/c")) || {}, out = [];
    for (const [sid, cards] of Object.entries(all)) for (const [cid, c] of Object.entries(cards || {})) if (c && c.img && ids.includes(c.img)) out.push({ img: c.img, m: !!c.imgM, path: `vlib/c/${sid}/${cid}`, set: (S[sid] || {}).name || "?", word: Object.values(c.v || {})[0] || "" });
    return out;
  }
  function imgsGone(ids) { if (ED) { let ch = false; ED.rows.forEach(r => { if (ids.includes(r.img)) { r.img = ""; r.imgM = false; autoImg(r); ch = true; } }); if (ch) { renderRows(); scheduleSave(); } } }

  NAV.def("fc", { hay: id => !!S[id], nombre: id => (S[id] || {}).name || "", ids: id => sortItems(kidsS(sFol(S[id] || {}))).map(x => x.id),                              // v0.42-b1.2: ‹ ›
    abrir: async id => { await openEd(id, { push: false }); if (ED && ED.id === id) { V.navReplace(); window.scrollTo(0, 0); } },
    tit: "vlNewSet", dup: async id => { if (ED && ED.id === id) commitPending(); const c = await copyItems([{ k: "s", id }], sFol(S[id]), { label: t("duplicate") }), n = c && c[0] ? c[0].id : null; for (let i = 0; n && !S[n] && i < 60; i++) await new Promise(r => setTimeout(r, 50)); return n; },      // hasta que llega a la lista
    nuevo: id => { const s = S[id] || {}, c = mainCol(s) || {}; return newSet(sFol(s), s.vb || esPro(c) ? "v" : c.art ? "n" : "o"); } });                  // otra lista igual: palabras, verbos o frases
  return { nuevoEd, has: id => !!S[id], teacherOn, teacherOff, render, relang, navState, applyNav, leave: () => flush(), flush, restore, migrate, fullBackup, openPublicData, usage, imgsGone, imgWords, bibCard, bibAll, bibEditing, fichas, corrigeFicha, setRows, wordCards, pendingFc,
    abrir: id => openEd(id), newSet: pid => newSet(pid === undefined ? X.cur : pid), newFolder: pid => newFolder(pid === undefined ? X.cur : pid), openFc, publish,
    _state: () => ({ F, S, X, ED }) };
};
