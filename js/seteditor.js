/* VD Manager · Editor del set (Fase 14C), como el de Blooket. index.html lo arranca con VDSetEd(VDM) y lo usa con el menú nuevo (UI.v14).
   Con el formato anterior (↩ Deshacer) sigue el editor antiguo de fichas (index.html, «EDITOR DE BANCO»).

   Pantalla: columna izquierda (portada, título, ✏ Info, ⏱ tiempo para todas, ➕ Añadir pregunta, «Importar de»: Flashcards · Lista/CSV/JSON ·
   Otro set, ▶ Jugar, 📝 Asignar, ⋯) y lista de preguntas (nº · tipo · contenido · media · tiempo · % · ⧉ · 🗑 · ⋮⋮). Seleccionar: cambios en bloque.
   Ventana de pregunta (#seWin, encima de la pantalla; las ventanas normales #modal salen por encima de ella): tipo · ⏱ · barajar · ⚙ reglas
   (puntos, tildes, enunciado en estonio, explicación) · media (imagen, voz automática o audio grabado, 🃏 flashcard) · enunciado y la parte
   de respuesta de cada tipo · 👁 vista previa del alumno con js/vq.js (se responde y se corrige con la clave).

   Datos: escribe directamente en teachers/{t}/setq/{set}/{id} (modelo de js/preguntas.js) y los contadores de la cabecera sets/{set}
   (n = las que caben en la ficha antigua, nx = el resto, nw, nq). Los audios grabados: auds/{id} + auddata/{id} (lo guarda index.html). */
window.VDSetEd = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, openMenu, rid, norm, LSget, LSset } = V;
  const P = p => `teachers/${V.user.uid}/${p}`;
  const QM = window.QM, VQ = window.VQ;
  const TIEMPOS = [0, 5, 10, 15, 20, 30, 45, 60, 90, 120], ARTS = ["", "el", "la", "los", "las"], LANGS = ["es", "et", "en", "ru"], MAXREC = 15;
  const NEED_AUD = ["dictado", "elegir_audio"], OPC = { elegir: 1, elegir_audio: 1, intrusa: 1, relaciona: 1 };
  let S = null, W = null, drag = null;
  const head = () => (S && V.sets()[S.id]) || {};
  const qList = () => S ? S.order.filter(id => S.qs[id]).map(id => ({ id, q: S.qs[id] })) : [];
  const tTxt = v => v === 0 ? "∞" : t("s14bSecs", { n: v });
  const qmMsg = f => f.map(k => t("qmF_" + k)).join(", ");
  const langName = l => t("vlLang_" + l);
  const clone = o => JSON.parse(JSON.stringify(o || {}));
  const waitFor = async (fn, ms = 2500) => { for (let i = 0; i < ms / 50 && !fn(); i++) await new Promise(r => setTimeout(r, 50)); return fn(); };
  const newId = k => rid() + (k != null ? k.toString(36) : "");
  const sortOrder = () => { S.order = Object.keys(S.qs).sort((a, b) => (S.qs[a].pos ?? 1e9) - (S.qs[b].pos ?? 1e9) || a.localeCompare(b)); };
  const wordOf = q => q.tipo === "auto" ? ((q.palabra || {}).es || "") : (q.correcta || [])[0] || q.texto || ((q.pares || [])[0] || {}).a || "";
  /* 🎲: imagen automática por el nombre de la palabra (como siempre), salvo que se haya elegido a mano (imgM; imgM sin img = «sin imagen») */
  const autoImgOf = q => q.tipo === "auto" && !(q.media && q.media.imgM) && (q.palabra || {}).es ? (V.imgsByKey(q.palabra.es)[0] || "") : "";
  const imgOfQ = q => { const st = q.media && q.media.img && V.imgs()[q.media.img] ? q.media.img : ""; return q.tipo === "auto" && !(q.media && q.media.imgM) ? (autoImgOf(q) || st) : st; };

  /* ===================== abrir y cerrar ===================== */
  async function open(id, o = {}) {
    if (window.NUEVO) { const a = NUEVO.abierto(); if (a && a.id !== id && !await NUEVO.salir()) return; }
    if (W && !(await closeWin())) return;
    const h = await waitFor(() => V.sets()[id]); if (!h || h.motor !== "q") return;
    S = { id, qs: {}, order: [], sel: new Set(), selMode: false, loading: true, imp: null };
    if (window.NUEVO) NUEVO.abre("q", id);
    V.goEditor(); render();
    let qs = {}; try { qs = await B.get(P("setq/" + id)) || {}; } catch (e) { console.error(e); }
    if (!S || S.id !== id) return;
    Object.entries(qs).forEach(([k, q]) => { if (q) S.qs[k] = QM.normalizar(q); });
    sortOrder(); S.loading = false; render();
    if (o.push !== false) V.navPush();
    window.scrollTo(0, 0);
  }
  /* v0.41-b2 · lo que necesita js/nuevo.js de un set recién creado */
  const nuevoEd = {
    flush: async id => !(S && S.id === id && W) || !!(await closeWin()), hay: id => !!V.sets()[id], nombre: id => (V.sets()[id] || {}).titulo || "", pinta: () => { if (S) renderSide(); },
    bib: async id => Object.entries((S && S.id === id ? S.qs : await B.get(P("setq/" + id))) || {}).filter(([, q]) => q && (q.tipo === "auto" || q.tipo === "traduce")).map(([k]) => `q|${id}|${k}`),
    suelta: async id => { if (S && S.id === id) { if (W) closeWinNow(); S = null; } }
  };
  async function close(o = {}) { if (window.NUEVO && !await NUEVO.salir()) return false; if (W && !(await closeWin())) return false; S = null; V.leftEditor(o); return true; }
  async function leave() { if (W) closeWinNow(); S = null; }                                   // sin navegar (lo llama index.html al cambiar de sección)
  const cur = () => S ? S.id : null;
  function onHead() { if (!S) return; if (!V.sets()[S.id]) { S = null; return V.leftEditor({ silent: true }); } renderSide(); if (!S.loading && !drag) renderList(); }      // tiempo del set, grupos…

  /* ===================== guardar ===================== */
  function counts() {
    const L = Object.values(S.qs), n = L.filter(q => QM.aLegacyTipo(q.tipo)).length;
    return { n, nx: L.length - n, nw: L.filter(q => q.tipo === "auto").length, nq: L.filter(q => q.tipo === "elegir" || q.tipo === "elegir_audio").length };
  }
  function setSave(cls, txt) { const e = $("seSave"); if (e) { e.className = "sesave " + cls; e.textContent = txt; } }
  /* v0.37.1 (AUD-023): write() devuelve true solo si se ha guardado. Quien cambia la lista toma antes una foto (snap()) y la pasa en o.snap:
     si la escritura falla, la lista vuelve a como estaba (S.qs, S.order y pos) y no sale ningún aviso de éxito.
     o.abs = rutas absolutas que van en la MISMA escritura (el audio grabado: o se guardan pregunta y audio, o ninguno) · o.quiet = sin aviso flotante */
  const snap = () => ({ qs: clone(S.qs), order: [...S.order] });
  function restore(sn) { if (!S || !sn) return; S.qs = sn.qs; S.order = sn.order; [...S.sel].forEach(id => { if (!S.qs[id]) S.sel.delete(id); }); }
  async function write(map, extraHead, o = {}) {               // map: {qid: pregunta | null, "qid/campo": valor}
    if (!S) return false; const id = S.id, up = Object.assign({}, o.abs || {});
    Object.entries(map).forEach(([k, v]) => { up[P("setq/" + id + "/" + k)] = v === undefined ? null : v; });
    const c = counts(), now = B.now(); Object.entries(Object.assign(c, extraHead || {}, { updatedAt: now })).forEach(([k, v]) => { up[P("sets/" + id + "/" + k)] = v === undefined ? null : v; });
    setSave("wait", t("saving"));
    try { await B.update("", up); setSave("ok", "✔ " + t("saved")); if (V.dropCards) V.dropCards(id);
      if (window.BIB) { const L = Object.entries(map).filter(([k, v]) => !k.includes("/") && v && (v.tipo === "auto" || v.tipo === "traduce")).map(([k]) => `q|${id}|${k}`); if (o.snap) Object.entries(map).forEach(([k, v]) => { const q = k.split("/")[0]; if (v !== null || k.includes("/")) L.push(...BIB.viejasQ(id, q, o.snap.qs[q], S && S.id === id ? S.qs[q] : v)); }); if (L.length) BIB.tocar([...new Set(L)]); } return true; }      // 16B · fallo 27
    catch (e) {
      console.error(e); setSave("bad", t("saveError")); if (!o.quiet) toast(t("seNotSaved"), true);
      if (S && S.id === id && o.snap) { restore(o.snap); if (!drag) renderList(); }
      return false;
    }
  }
  const posMap = () => { const m = {}; S.order.forEach((id, i) => { if (S.qs[id]) { S.qs[id].pos = i; m[id + "/pos"] = i; } }); return m; };
  const withPos = ids => { const m = posMap(); ids.forEach(id => { delete m[id + "/pos"]; m[id] = S.qs[id]; }); return m; };     // sin rutas solapadas (Firebase no las admite)

  /* ===================== pantalla ===================== */
  function render() {
    const el = $("pSetEd"); if (!el || !S) return;
    el.innerHTML = `<div class="segrid"><aside class="seside" id="seSide"></aside>
      <div class="semain">
        <div class="row sehead"><h3 id="seN"></h3><span class="sp"></span><button class="btn small${S.selMode ? " acc" : ""}" data-se="selmode">☑ ${esc(t("seSelect"))}</button></div>
        <div id="seImp"></div>
        <div class="selbar seselbar${S.selMode ? " on" : ""}" id="seSelBar"></div>
        <div class="selist" id="seList"></div>
        <div class="row" style="margin-top:10px"><button class="btn acc" data-se="add">➕ ${esc(t("seAdd"))}</button></div>
        <p class="muted sehelp">${esc(t("seHelp"))}</p>
      </div></div>`;
    renderSide(); renderList(); renderImp();
  }
  function renderSide() {
    const el = $("seSide"); if (!el || !S) return; const h = head(), L = qList();
    const cov = h.portada && V.imgs()[h.portada] ? `<img data-img="${esc(h.portada)}" alt="">` : `<span>${esc((h.titulo || "?").trim().charAt(0).toUpperCase() || "?")}</span>`;
    el.innerHTML = `<div class="nvrow"><button class="btn small" data-se="back">← ${esc(t("banksTitle"))}</button>${window.NAV ? NAV.html("set", S.id) : ""}</div>
      <button class="secover" data-se="info" title="${esc(t("seInfo"))}">${cov}</button>
      <h2 class="setitle" data-se="info" title="${esc(t("seInfo"))}">${esc(h.titulo || "—")}</h2>
      ${h.desc ? `<p class="muted sedesc">${esc(h.desc)}</p>` : ""}
      <div class="semeta">${esc(t("s14NQ", { n: L.length }))} · ${esc(V.qName(h.tipo || "elegir"))} · ⏱ ${esc(h.tiempo === 0 ? t("s14bNoLimit") : t("s14bSecs", { n: h.tiempo != null ? h.tiempo : 20 }))}</div>
      <div class="sebtns"><button class="btn" data-se="info">✏ ${esc(t("seInfo"))}</button><button class="btn" data-se="timeall">⏱ ${esc(t("seTimeAll"))}</button><button class="btn" data-se="trad">🌐 ${esc(t("vlTranslate"))}</button>
        <button class="btn acc seadd" data-se="add">➕ ${esc(t("seAdd"))}</button></div>
      <div class="seimpb"><b>${esc(t("seImportFrom"))}</b><button class="btn small" data-se="impfc">🃏 ${esc(t("nv_vlib"))}</button><button class="btn small" data-se="imppaste">📋 ${esc(t("seImpList"))}</button><button class="btn small" data-se="impset">🎮 ${esc(t("seImpSet"))}</button></div>
      <div class="seplay"><button class="btn acc" data-se="play">▶ ${esc(t("bpPlay"))}</button><button class="btn" data-se="assign">📝 ${esc(t("s14bAssign"))}</button><button class="btn icon" data-se="more" title="${esc(t("actions"))}" aria-label="${esc(t("actions"))}">⋯</button></div>
      ${window.NUEVO && NUEVO.es("q", S.id) ? `<button class="btn acc" data-se="guardar" title="${esc(t("nuTip"))}">💾 ${esc(t("save"))}</button>` : ""}<div class="sesave" id="seSave"></div>`;
    V.hydrate(el);
    const n = $("seN"); if (n) n.textContent = t("seQuestions", { n: L.length });
  }
  function summary(q) {
    const w = q.palabra || {};
    const txt = q.tipo === "auto" ? ((w.art ? w.art + " " : "") + (w.es || "")) : q.tipo === "relaciona" ? (q.pares || []).map(p => p.a || "🖼").join(" · ") : q.tipo === "intrusa" ? (q.texto || t("vqp_intrusa")) : (q.texto || "");
    const ans = q.tipo === "auto" ? [w.et, w.en, w.ru].filter(Boolean).join(" · ") + ((q.formas || []).length ? " · 🎲 " + q.formas.map(f => window.QG && QG.TYPES[f] ? QG.TYPES[f].ico : f).join(" ") : "")
      : q.tipo === "vf" ? (q.vf ? "✔ " + t("vqTrue") : "✘ " + t("vqFalse"))
      : q.tipo === "clasifica" ? "→ " + (q.grupo || "?")
      : q.tipo === "relaciona" ? (q.pares || []).map(p => (p.ia ? "🖼 " : "") + (p.a || "") + " = " + (p.ib ? "🖼 " : "") + (p.b || "")).join(" · ")
      : q.tipo === "escribe" ? [...(q.correcta || []).map(c => "= " + c), ...(q.contiene || []).map(c => "↔ " + c)].join(" · ")
      : q.tipo === "traduce" ? "→ " + (q.correcta || []).join(" / ")
      : q.tipo === "ahorcado" || q.tipo === "anagrama" ? (q.pista ? "💡 " + q.pista : "")
      : q.tipo === "hueco" ? (q.modo === "elegir" ? "🔘 " : "✍ ") + QM.huecos(q.texto).map(g => g.join("/")).join(" · ") + ((q.incorrectas || []).length ? " · ✘ " + q.incorrectas.join(", ") : "")
      : ["elegir", "elegir_audio", "intrusa"].includes(q.tipo) ? [...(q.correcta || []).map(c => (q.tipo === "intrusa" ? "🕵 " : "✔ ") + c), ...(q.incorrectas || []).map(c => "✘ " + c)].join(" · ") + (q.auto_incorrectas ? " · 🎲" : "")
      : "";
    return { txt, ans };
  }
  /* 14D·b2 (PLAN14-001): en qué juegos no se usa esta pregunta y por qué («🎾🚢 ✕»; al pasar el ratón o al pulsarlo, el motivo) */
  const GICO = { classic: "🎯", ruleta: "🎡", tenis: "🎾", flota: "🚢", futbol: "⚽", basket: "🏀", board: "🖥" };
  const GNAME = g => g === "board" ? t("boardBtn") : t("eng_" + g);
  function noUsaTxt(q) {
    const L = window.MOTOR ? MOTOR.noUsa(q) : []; if (!L.length) return "";
    const by = {}; L.forEach(x => { (by[x.why] = by[x.why] || []).push(x.g); });
    return Object.entries(by).map(([w, gs]) => t("seNoUsa", { g: gs.map(g => GICO[g] + " " + GNAME(g)).join(", "), why: t("jgWhy_" + w) })).join(" · ");
  }
  function noUsaChip(q) {
    const L = window.MOTOR ? MOTOR.noUsa(q) : []; if (!L.length) return "";
    const tx = noUsaTxt(q);
    return `<button class="seno" data-qno="1" title="${esc(tx)}" aria-label="${esc(tx)}">${L.map(x => GICO[x.g]).join("")} ✕</button>`;
  }
  function rowHTML(x, i) {
    const q = x.q, sm = summary(q), bad = QM.validar(q), img = imgOfQ(q), m = q.media || {}, h = head();
    const own = q.tiempo != null, tv = own ? q.tiempo : (h.tiempo != null ? h.tiempo : 20), st = V.statCell ? V.statCell(S.id, q, x.id) : null;
    return `<div class="serow${S.sel.has(x.id) ? " sel" : ""}${bad.length ? " warn" : ""}" data-qid="${esc(x.id)}">
      ${S.selMode ? `<input type="checkbox" class="sechk" data-qsel="1" ${S.sel.has(x.id) ? "checked" : ""} aria-label="${esc(t("selRow"))}">` : ""}
      <span class="sedrag" data-qdrag="1" title="${esc(t("seDrag"))}" aria-hidden="true">⋮⋮</span>
      <span class="senum">${i + 1}</span>
      <span class="setipo" title="${esc(V.qName(q.tipo))}">${QM.ICO[q.tipo] || "?"}</span>
      <button class="sebody" data-qopen="1"><span class="setxt">${esc(sm.txt) || "—"}</span><span class="seans">${esc(sm.ans)}</span></button>
      <span class="semedia">${img ? `<img data-img="${esc(img)}" alt="">` : ""}${m.aud ? `<span title="${esc(t(m.aud === "tts" ? "seAudTts" : "seAudRec"))}">${m.aud === "tts" ? "🗣" : "🎙"}</span>` : ""}${m.fc ? "<span>🃏</span>" : ""}${QM.TRAD.some(k => q[k]) ? `<span title="${esc(t("frSecc"))}">${(q.tr || []).length ? "🤖" : "🌐"}</span>` : ""}${q.puntos === 2 ? "<b>×2</b>" : q.puntos === "jefe" ? "<span>👑</span>" : ""}</span>
      <span class="setime${own ? " own" : ""}" title="${esc(own ? t("seTimeOwn") : t("seTimeSet"))}">⏱ ${esc(tTxt(tv))}</span>
      ${st ? `<span class="sestat" title="${esc(t("statTip", { n: st.n }))}">${st.pct} %</span>` : ""}
      ${bad.length ? `<span class="sewarn" title="${esc(t("seIncomplete", { f: qmMsg(bad) }))}">⚠</span>` : noUsaChip(q)}
      <span class="seacts"><button class="btn icon" data-qdup="1" title="${esc(t("dupRow"))}" aria-label="${esc(t("dupRow"))}">⧉</button><button class="btn icon" data-qdel="1" title="${esc(t("deleteRow"))}" aria-label="${esc(t("deleteRow"))}">🗑</button></span>
    </div>`;
  }
  function renderList() {
    const el = $("seList"); if (!el || !S) return; const L = qList();
    el.innerHTML = S.loading ? `<p class="muted">${esc(t("loading"))}</p>` : L.length ? L.map(rowHTML).join("") : `<div class="empty muted">${esc(t("seEmpty"))}</div>`;
    V.hydrate(el);
    const n = $("seN"); if (n) n.textContent = t("seQuestions", { n: L.length });
    renderSelBar();
  }
  function renderSelBar() {
    const el = $("seSelBar"); if (!el) return; el.classList.toggle("on", !!S.selMode);
    if (!S.selMode) { el.innerHTML = ""; return; }
    const n = [...S.sel].filter(id => S.qs[id]).length;
    el.innerHTML = `<label class="muted"><input type="checkbox" id="seAll" ${n && n === qList().length ? "checked" : ""}> ${esc(t("selectAll"))}</label><b>${esc(t("nSelected", { n }))}</b><span class="sp"></span>
      <button class="btn small" data-se="bulk" ${n ? "" : "disabled"}>✏ ${esc(t("seBulk"))}</button><button class="btn small bad" data-se="bulkdel" ${n ? "" : "disabled"}>🗑 ${esc(t("delete"))}</button><button class="btn small" data-se="selmode">✕</button>`;
  }

  /* ---------- acciones de la pantalla ---------- */
  async function onClick(e) {
    if (!S) return;
    const b = e.target.closest("[data-se]"), row = e.target.closest("[data-qid]");
    if (row && !b) {
      const id = row.dataset.qid;
      if (e.target.closest("[data-qno]")) { const q = S.qs[id]; return q && toast("ℹ " + noUsaTxt(q)); }
      if (e.target.closest("[data-qdup]")) return dup(id);
      if (e.target.closest("[data-qdel]")) return del([id]);
      if (e.target.closest("[data-qsel]")) { e.target.checked ? S.sel.add(id) : S.sel.delete(id); row.classList.toggle("sel", e.target.checked); return renderSelBar(); }
      if (e.target.closest("[data-qopen]") || e.target.closest(".senum") || e.target.closest(".setipo") || e.target.closest(".semedia")) { if (S.selMode) { const c = row.querySelector("[data-qsel]"); c.checked = !c.checked; c.checked ? S.sel.add(id) : S.sel.delete(id); row.classList.toggle("sel", c.checked); return renderSelBar(); } return openWin(id); }
      return;
    }
    if (!b) return; const k = b.dataset.se;
    if (k === "back") return close();
    if (k === "guardar") { await NUEVO.guardar(); return toast("💾 " + t("savedOk")); }
    if (k === "info") return info();
    if (k === "trad") return traducirSet();
    if (k === "timeall") return timeAll();
    if (k === "add") return openWin(null);
    if (k === "impfc") return impFlash();
    if (k === "imppaste") { S.imp = S.imp ? null : { text: "", tipo: head().tipo || "", file: null, res: null }; renderImp(); const ta = $("seImpText"); if (ta) ta.focus(); return; }
    if (k === "impset") return impSet();
    if (k === "play") return V.setPlay(S.id);
    if (k === "assign") return V.setAssign(S.id);
    if (k === "more") { e.stopPropagation(); return V.setMenu(b, S.id); }            // sin que el clic llegue al documento (cerraría el menú)
    if (k === "selmode") { S.selMode = !S.selMode; S.sel.clear(); return render(); }
    if (k === "bulk") { e.stopPropagation(); return bulk(b); }
    if (k === "bulkdel") return del([...S.sel].filter(id => S.qs[id]));
  }
  async function dup(id) {
    const q = S.qs[id]; if (!q) return; const nid = newId(), i = S.order.indexOf(id), sn = snap();
    S.qs[nid] = clone(q); S.order.splice(i + 1, 0, nid);
    const ok = await write(withPos([nid]), null, { snap: sn }); renderList(); if (ok) { toast(t("rowDuplicated")); if (window.NAV) NAV.brilla(`#seList [data-qid="${CSS.escape(nid)}"]`); } return ok ? nid : null;
  }
  async function del(ids) {
    ids = ids.filter(id => S.qs[id]); if (!ids.length) return;
    const S0 = S, w1 = ids.length === 1 ? String(summary(S.qs[ids[0]]).txt || "").slice(0, 60) : "";                       // v0.42-b1.2: también al borrar una; Enter = sí
    if (!await confirmBox(ids.length > 1 ? t("seDelMany", { n: ids.length }) : w1 ? t("nvDelQ", { w: w1 }) : t("nvDelRow0"), t("nvSi"), true, t("nvNoB")) || S !== S0) return;
    const gone = ids.map(id => ({ id, q: clone(S.qs[id]), i: S.order.indexOf(id) })), m = {}, sn = snap(), sid = S.id;
    ids.forEach(id => { delete S.qs[id]; S.sel.delete(id); m[id] = null; }); S.order = S.order.filter(id => S.qs[id]);
    const ok = await write(Object.assign(m, posMap()), null, { snap: sn }); renderList(); if (!ok) return;
    const msg = t(ids.length > 1 ? "seDeletedN" : "seDeleted", { n: ids.length });
    const undo = async () => {
      if (!S || S.id !== sid) return; const sn2 = snap();
      gone.slice().sort((a, b) => a.i - b.i).forEach(g => { S.qs[g.id] = clone(g.q); S.order.splice(Math.min(g.i, S.order.length), 0, g.id); });
      const ok2 = await write(withPos(gone.map(g => g.id)), null, { snap: sn2 }); renderList();
      if (!ok2) undoToast(msg, undo);                                       // no se ha recuperado: se puede volver a intentar
    };
    undoToast(msg, undo);
  }
  function undoToast(msg, fn) {
    const d = document.createElement("div"); d.className = "toast seundo"; d.innerHTML = `<span>${esc(msg)}</span> <button class="btn small">↩ ${esc(t("seUndo"))}</button>`;
    d.style.pointerEvents = "auto"; $("toasts").append(d);
    const tm = setTimeout(() => d.remove(), 7000);
    d.querySelector("button").onclick = () => { clearTimeout(tm); d.remove(); fn(); };
  }
  async function move(id, dlt) {
    const i = S.order.indexOf(id), j = i + dlt; if (i < 0 || j < 0 || j >= S.order.length) return;
    const sn = snap(); S.order.splice(i, 1); S.order.splice(j, 0, id); await write(posMap(), null, { snap: sn }); renderList();
    const r = document.querySelector(`#seList [data-qid="${CSS.escape(id)}"] [data-qopen]`); if (r) r.focus();
  }
  /* ---------- Info del set ---------- */
  /* 14D·b2 (riesgo del audio): cuántos audios grabados usa el set y cuánto pesan en la base (data URL ≈ 4/3 del archivo) */
  async function audInfo() {
    const ids = [...new Set(qList().map(x => (x.q.media || {}).aud).filter(a => a && a !== "tts"))]; if (!ids.length) return "";
    let meta = {}; try { meta = (await B.get(P("auds"))) || {}; } catch (e) {}
    const bytes = ids.reduce((a, id) => a + Math.ceil(((meta[id] || {}).size || 0) * 4 / 3) + 30, 0);
    return t("seAudInfo", { n: ids.length, kb: Math.round(bytes / 1024) });
  }
  async function info() {
    const h = head(); let por = h.portada || ""; const ai = await audInfo();
    const covHTML = () => por && V.imgs()[por] ? `<img data-img="${esc(por)}" alt="">` : `<span>🖼</span><small>${esc(t("s14bCoverPick"))}</small>`;
    const r = await openModal(`<h2>✏ ${esc(t("seInfo"))}</h2>
      <div class="nsgrid"><button class="nscover" id="siCov" type="button">${covHTML()}</button><div class="nsfields">
        <label>${esc(t("s14bTitle"))} *</label><input class="field w" id="siT" maxlength="80" value="${esc(h.titulo || "")}">
        <label>${esc(t("s14bDesc"))}</label><textarea class="field w" id="siD" maxlength="500" style="min-height:60px">${esc(h.desc || "")}</textarea></div></div>
      <div class="nsrow"><label>${esc(t("bfFolder"))}<select class="field" id="siF">${V.bfOptions(h.carpeta || "")}</select></label>
        <label>${esc(t("s14bTipo"))}<select class="field" id="siTipo">${V.tipoOpts(h.tipo || "elegir")}</select></label>
        <label>${esc(t("s14bTiempo"))}${V.tiempoInput("siTm", h.tiempo != null ? h.tiempo : 20)}</label>
        <label>🗣 ${esc(t("seIdiomaSet"))}<select class="field" id="siIdi">${LANGS.map(l => `<option value="${l}"${(h.idioma || "es") === l ? " selected" : ""}>${esc(langName(l))}</option>`).join("")}</select></label></div>
      <label>🗂 ${esc(t("seGroups"))} <small class="muted">${esc(t("seGroupsH"))}</small></label><input class="field w" id="siG" value="${esc((h.grupos || []).join(", "))}">
      <input type="checkbox" id="siV" hidden ${h.vis === "pub" ? "checked" : ""}>${/* 🌐 Público: escondido hasta que publique algo (Fase 17); se conserva lo marcado */ ""}
      ${ai ? `<p class="muted" id="siAud" style="font-size:var(--t14);margin:8px 0 0">🎙 ${esc(ai)}</p>` : ""}
      <p class="msg bad" id="siE"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="siOk">${esc(t("save"))}</button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => { V.hydrate(m); const i = m.querySelector("#siT"); i.focus();
        m.querySelector("#siCov").onclick = async () => { const val = { t: i.value, d: m.querySelector("#siD").value, f: m.querySelector("#siF").value, ty: m.querySelector("#siTipo").value, tm: V.leerTiempo(m.querySelector("#siTm").value, 20), idi: m.querySelector("#siIdi").value, g: m.querySelector("#siG").value, v: m.querySelector("#siV").checked };
          done({ cover: true, val }); };
        m.querySelector("#siOk").onclick = () => { const v = i.value.trim(); if (!v) return m.querySelector("#siE").textContent = t("s14bTitleReq");
          done({ t: v, d: m.querySelector("#siD").value.trim(), f: m.querySelector("#siF").value || "", ty: m.querySelector("#siTipo").value, tm: V.leerTiempo(m.querySelector("#siTm").value, 20), idi: m.querySelector("#siIdi").value, g: m.querySelector("#siG").value, v: m.querySelector("#siV").checked }); }; } });
    if (!r || !S) return;
    if (r.cover) {                                                   // la portada abre su propia ventana; lo escrito se guarda antes y después vuelve a Info
      const v = r.val, g0 = v.g.split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
      try {
        if (v.t.trim()) await B.update(P("sets/" + S.id), { titulo: v.t.trim(), desc: v.d.trim() || null, carpeta: v.f || "", tipo: v.ty, tiempo: v.tm, idioma: v.idi && v.idi !== "es" ? v.idi : null, grupos: g0.length ? [...new Set(g0)] : null, vis: v.v ? "pub" : null });
        const c = await V.pickCover(por, v.t || h.titulo || ""); if (c !== null && S) { await B.update(P("sets/" + S.id), { portada: c || null, updatedAt: B.now() }); }
      } catch (e) { console.error(e); return toast(t("seNotSaved"), true); }
      return info();
    }
    const g = r.g.split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
    try { await B.update(P("sets/" + S.id), { titulo: r.t, desc: r.d || null, carpeta: r.f, tipo: r.ty, tiempo: r.tm, idioma: r.idi && r.idi !== "es" ? r.idi : null, grupos: g.length ? [...new Set(g)] : null, vis: r.v ? "pub" : null, updatedAt: B.now() }); }
    catch (e) { console.error(e); return toast(t("seNotSaved"), true); }
    toast(t("savedOk"));
  }
  async function timeAll() {
    const h = head(), L = qList(), own = L.filter(x => x.q.tiempo != null).length;
    const r = await openModal(`<h2>⏱ ${esc(t("seTimeAll"))}</h2><p class="muted">${esc(t("seTimeAllH", { n: L.length }))}</p>
      <p>${V.tiempoInput("taT", h.tiempo != null ? h.tiempo : 20, { style: "font-size:18px;width:110px" })} <span class="muted">${esc(t("tmHelp"))}</span></p>
      ${own ? `<p class="msg">${esc(t("seTimeAllOwn", { n: own }))}</p>` : ""}
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="taOk">${esc(t("seApplyAll"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#taOk").onclick = () => done({ tm: V.leerTiempo(m.querySelector("#taT").value, 20) }); } });
    if (!r || !S) return;
    const sn = snap(), m = {}; L.forEach(x => { if (x.q.tiempo != null) { delete x.q.tiempo; m[x.id + "/tiempo"] = null; } });
    const ok = await write(m, { tiempo: r.tm }, { snap: sn }); renderList(); if (ok) toast(t("seTimeAllDone", { t: r.tm === 0 ? t("s14bNoLimit") : t("s14bSecs", { n: r.tm }) }));
  }

  /* ---------- importar ---------- */
  async function addQs(qs, grupos) {
    if (!qs.length) { toast(t("importNothing"), true); return false; }
    const sn = snap(), m = {}, start = S.order.length;
    qs.forEach((q0, k) => { const id = newId(k), q = QM.normalizar(Object.assign({}, q0, { pos: start + k })); S.qs[id] = q; S.order.push(id); m[id] = q; });
    const extra = {}, g0 = head().grupos || [], g = [...g0]; (grupos || []).forEach(x => { if (x && !g.some(y => norm(y) === norm(x))) g.push(x); });
    qs.forEach(q => { if (q.tipo === "clasifica" && q.grupo && !g.some(y => norm(y) === norm(q.grupo))) g.push(q.grupo); });
    if (g.length !== g0.length) extra.grupos = g;
    const ok = await write(m, extra, { snap: sn }); renderList(); if (!ok) return false;
    toast("✔ " + t("seAdded", { n: qs.length }));
    const el = document.querySelector("#seList .serow:last-child"); if (el) try { el.scrollIntoView({ block: "center" }); } catch (e) {}
    return true;
  }
  async function impFlash() {
    const rows = window.VL ? VL.setRows() : [], sel = new Set();
    if (!rows.length) return toast(t("seNoFlash"), true);
    const r = await openModal(`<h2>🃏 ${esc(t("seImpFcT"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("seImpFcH"))}</p>${V.vlPicker(rows, sel)}
      <div id="ifCards" class="fcpkbox"></div><div id="ifLang"></div><label>${esc(t("s14bTipo"))}</label><select class="field w" id="ifT">${V.tipoOpts(head().tipo === "elegir" ? "auto" : head().tipo || "auto")}</select><div id="ifFm"></div>
      <p class="msg" id="ifS"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="ifOk" disabled>${esc(t("add"))}</button></div>`,
      { wide: true, onOpen: (m, done) => { const upd = () => { m.querySelector("#ifOk").disabled = !sel.size; const n = rows.filter(x => sel.has(x.id)).reduce((s, x) => s + (x.n || 0), 0); m.querySelector("#ifS").textContent = sel.size ? t("seImpFcN", { n }) : ""; };
        const lg = V.wireFcLang(() => m.querySelector("#ifLang"), rows, sel, head().idioma || "es");
        const FM = { sel: V.fmDefault(), modo: "una" }, fm = () => { const b = m.querySelector("#ifFm"); if (!b) return; if (m.querySelector("#ifT").value !== "auto") { b.innerHTML = ""; return; } b.innerHTML = `<h3 style="margin:10px 0 4px">🎲 ${esc(t("b5GenT"))}</h3>` + V.formasPickerHTML(FM, { modo: true }); V.wireFormas(b, FM, fm); };      // b5 (H12)
        m.querySelector("#ifT").onchange = fm; fm();
        const fcc = V.fcCardsBox(m.querySelector("#ifCards"), () => rows.map(x => x.id).filter(id => sel.has(id)));      // b7: elegir tarjetas
        V.wirePicker(m, sel, () => { lg(); upd(); fcc.refresh(); }); m.querySelector("#ifOk").onclick = async () => { if (m.querySelector("#ifT").value === "auto" && !FM.sel.size) return toast(t("b5FormasNone"), true);
          const words = await fcc.words(); if (!words.length) return toast(t("b7FcNoneSel"), true); done({ tipo: m.querySelector("#ifT").value, fm: FM, words }); }; } });
    if (!r || !S) return;
    const words = r.words || await VL.wordCards([...sel]), L = V.fcLang();
    const have = new Set(qList().filter(x => x.q.tipo === "auto").map(x => norm((x.q.palabra || {}).es || "")));
    const fresh = words.filter(w => !have.has(norm(w.es))), r2 = LEERSET.desdeFlashcards(fresh, r.tipo, { pal: L.pal || "es", par: L.par, setIdioma: head().idioma || "es" });      // 3A-0: con los idiomas elegidos
    const qs = r.tipo === "auto" ? V.aplicarFormas(r2.qs, r.fm) : r2.qs, conv = r2.cambio, dupN = words.length - fresh.length;      // b5 (H12)
    if (r2.salta.length) toast(t("fcSalta", { n: r2.salta.length }), true); if (r2.aResp) toast(t("fcAResp"));
    if (!await addQs(qs)) return;
    if (conv) toast(t("s14bFlashConv", { n: conv, t: V.qName(r.tipo) }));
    if (dupN) toast(t("seImpDup", { n: dupN }));
  }
  async function impSet() {
    const L = Object.entries(V.sets()).filter(([id, h]) => h && h.motor === "q" && id !== S.id).map(([id, h]) => ({ id, h })).sort((a, b) => ORD.cmp(a.h.titulo || "", b.h.titulo || ""));
    if (!L.length) return toast(t("seNoSets"), true);
    const pick = await openModal(`<h2>🎮 ${esc(t("seImpSetT"))}</h2><input class="field w" id="isQ" type="search" placeholder="${esc(t("searchPh"))}" style="margin-bottom:6px">
      <select class="field w" id="isS" size="8" style="font-size:var(--tx)">${L.map(x => `<option value="${esc(x.id)}">${esc(x.h.titulo || "—")} · ${esc(t("s14NQ", { n: (x.h.n || 0) + (x.h.nx || 0) }))}</option>`).join("")}</select>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="isOk">${esc(t("seNext"))} →</button></div>`,
      { onOpen: (m, done) => { const s = m.querySelector("#isS"); s.selectedIndex = 0; m.querySelector("#isQ").oninput = e => { const v = norm(e.target.value); [...s.options].forEach(o => o.hidden = !!v && !norm(o.textContent).includes(v)); };
        m.querySelector("#isOk").onclick = () => s.value && done(s.value); s.ondblclick = () => s.value && done(s.value); } });
    if (!pick || !S) return;
    const raw = await B.get(P("setq/" + pick)) || {}, qs = Object.values(raw).filter(Boolean).map(q => QM.normalizar(q)).sort((a, b) => (a.pos || 0) - (b.pos || 0));
    if (!qs.length) return toast(t("seImpSetEmpty"), true);
    const src = V.sets()[pick] || {};
    const r = await openModal(`<h2>🎮 ${esc(src.titulo || "")}</h2><label class="muted"><input type="checkbox" id="isAll" checked> ${esc(t("selectAll"))}</label>
      <div class="cplist" style="max-height:46vh">${qs.map((q, i) => { const sm = summary(q); return `<label class="cprow"><input type="checkbox" data-isq="${i}" checked><span>${QM.ICO[q.tipo]} <b>${esc(sm.txt || "—")}</b> <span class="muted">${esc(sm.ans)}</span></span></label>`; }).join("")}</div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="isGo">${esc(t("add"))}</button></div>`,
      { wide: true, onOpen: (m, done) => { m.querySelector("#isAll").onchange = e => m.querySelectorAll("[data-isq]").forEach(c => c.checked = e.target.checked);
        m.querySelector("#isGo").onclick = () => done([...m.querySelectorAll("[data-isq]:checked")].map(c => qs[+c.dataset.isq])); } });
    if (!r || !S) return;
    await addQs(r.map(q => { const o = clone(q); delete o.pos; return o; }), src.grupos || []);
  }
  /* «Lista/CSV/JSON»: panel dentro del editor (como el de «Crear set») */
  function renderImp() {
    const el = $("seImp"); if (!el || !S) return; const I = S.imp;
    if (!I) { el.innerHTML = ""; return; }
    el.innerHTML = `<div class="seimp card2"><div class="row"><b>📋 ${esc(t("seImpList"))}</b><span class="sp"></span><button class="btn small" id="seImpFmt">❓ ${esc(t("s14bFormats"))}</button><button class="btn small" id="seImpGpt">🤖 ${esc(t("s14bChatGPT"))}</button><button class="btn icon" id="seImpX" aria-label="${esc(t("close"))}">✕</button></div>
      <div class="row"><label>${esc(t("s14bTipo"))} <select class="field" id="seImpTipo">${V.tipoOpts(I.tipo, true)}</select></label><button class="btn small" id="seImpFileB">📂 ${esc(t("s14bFile"))}</button><input type="file" id="seImpFile" accept=".csv,.tsv,.txt,.xlsx,.xls,.json" hidden><span id="seImpFileN">${I.file ? `<span class="chip on">📄 ${esc(I.file.name)}</span>` : ""}</span></div>
      <textarea class="field nstext" id="seImpText" spellcheck="false" placeholder="${esc(I.tipo ? VImport.FORMATOS[I.tipo] : t("s14bNeedTipo"))}">${esc(I.text)}</textarea>
      <div id="seImpPrev"></div><div class="row"><span class="sp"></span><button class="btn acc" id="seImpGo" disabled></button></div></div>`;
    impPreview();
  }
  function impParse() {
    const I = S.imp, src = I.file || { text: I.text }, txt = src.text;
    if (!(txt && txt.trim()) && !(src.rows && src.rows.length)) return null;
    if (src.json || (txt != null && /^\s*([[{]|```)/.test(txt))) {
      const r = VImport.parseJSON(txt); if (!r.ok) return { err: r.error };
      const v = r.value;
      if (v && v.format === "vdmanager" && Array.isArray(v.banks)) {          // paquete exportado o compartido: sus preguntas (o sus fichas)
        const qs = []; v.banks.forEach(b => { if (Array.isArray(b.preguntas)) qs.push(...b.preguntas.map(q => QM.normalizar(q))); else (b.cards || []).forEach(c => qs.push(QM.deLegacy(c))); });
        return { qs: qs.map(q => { const o = clone(q); delete o.pos; if (o.media && o.media.aud && o.media.aud !== "tts") delete o.media.aud; if (o.media && o.media.img && !V.imgs()[o.media.img]) { delete o.media.img; delete o.media.imgM; } return o; }), grupos: [].concat(...v.banks.map(b => b.grupos || [])), errores: [], json: true };
      }
      const s = VImport.setDeJSON(v, r.locs, { tipo: I.tipo || head().tipo || "elegir", img: V.imgByName, plantillas: [], idioma: "et" }); s.json = true;
      if (s.plantilla) return { err0: t("seImpNoTpl") };
      return s;
    }
    const tipoCol = !!src.rows && (src.rows[0] || []).some(c => ["tipo", "type"].includes(String(c).trim().toLowerCase()));
    if (!I.tipo && !tipoCol) return { needTipo: true };
    return src.rows ? VImport.preguntasDeFilas(src.rows, I.tipo || "elegir", { idioma: "et", img: V.imgByName }) : VImport.preguntasDeTexto(txt, I.tipo, { idioma: "et" });
  }
  function impPreview() {
    const el = $("seImpPrev"), go = $("seImpGo"); if (!el || !S || !S.imp) return; const r = S.imp.res = impParse();
    let n = 0;
    if (!r) el.innerHTML = "";
    else if (r.err) el.innerHTML = `<div class="msg bad">${esc(t("impJsonAt", { line: r.err.line, col: r.err.col, msg: t("impErr_" + r.err.code) }) + (r.err.near ? " · «" + r.err.near + "»" : ""))}</div>`;
    else if (r.err0) el.innerHTML = `<div class="msg bad">${esc(r.err0)}</div>`;
    else if (r.needTipo) el.innerHTML = `<div class="msg">${esc(t("s14bNeedTipo"))}</div>`;
    else {
      n = r.qs.length; const by = {}; r.qs.forEach(q => { by[q.tipo] = (by[q.tipo] || 0) + 1; });
      const L = V.impErrLines(r);
      el.innerHTML = `<div class="msg ${n ? "ok" : "bad"}"><b>${esc(t("s14bPrevN", { n }))}</b> · ${esc(Object.entries(by).map(([k, c]) => V.qName(k) + " ×" + c).join(" · "))}</div>${L.length ? `<div class="msg bad nserrs"><b>${esc(t("s14bErrN", { n: L.length }))}</b><br>${L.slice(0, 8).map(esc).join("<br>")}</div>` : ""}`;
    }
    if (go) { go.textContent = t("seAddN", { n }); go.disabled = !n; }
  }
  async function impReadFile(f) {
    const I = S.imp; const name = f.name;
    try {
      if (/\.json$/i.test(name)) I.file = { name, text: await f.text(), json: true };
      else if (/\.xlsx?$/i.test(name)) { await V.loadScript("xlsx"); const wb = XLSX.read(await f.arrayBuffer(), { type: "array" }); I.file = { name, rows: XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" }) }; }
      else { const tx = await f.text(); I.file = /^\s*[[{]/.test(tx) ? { name, text: tx, json: true } : { name, rows: V.parseCSV(tx) }; }
    } catch (e) { console.error(e); I.file = null; toast(t("vlImpNone"), true); }
    renderImp();
  }
  function wireImp(root) {
    root.addEventListener("click", async e => {
      const id = e.target.id; if (!S || !S.imp) return;
      if (id === "seImpX") { S.imp = null; return renderImp(); }
      if (id === "seImpFileB") return $("seImpFile").click();
      if (id === "seImpGpt") { await V.copyText(VImport.textoChatGPT(V.lang())); return toast("🤖 " + t("s14bChatGPTDone")); }
      if (id === "seImpFmt") return V.showFormats();
      if (id === "seImpGo") { const r = S.imp.res; if (!r || !r.qs || !r.qs.length) return; e.target.disabled = true; const I0 = S.imp;
        if (await addQs(r.qs, r.grupos)) { if (S && S.imp === I0) { S.imp = null; renderImp(); } }
        else if (S && S.imp === I0) impPreview();                                // no se ha guardado: el panel sigue con lo pegado y el botón activo
        return; }
    });
    let tmr = 0;
    root.addEventListener("input", e => { if (e.target.id === "seImpText" && S && S.imp) { S.imp.text = e.target.value; clearTimeout(tmr); tmr = setTimeout(impPreview, 150); } });
    root.addEventListener("change", e => {
      if (!S || !S.imp) return;
      if (e.target.id === "seImpTipo") { S.imp.tipo = e.target.value; const ta = $("seImpText"); if (ta) ta.placeholder = S.imp.tipo ? VImport.FORMATOS[S.imp.tipo] : t("s14bNeedTipo"); impPreview(); }
      if (e.target.id === "seImpFile") { const f = [...e.target.files]; e.target.value = ""; if (f.length) impReadFile(f[0]); }
    });
  }
  /* ---------- selección: cambios en bloque ---------- */
  async function bulk(anchor) {
    const ids = [...S.sel].filter(id => S.qs[id]); if (!ids.length) return;
    openMenu(anchor, [
      { label: "🔀 " + t("seBulkTipo"), run: () => bulkTipo(ids) },
      { label: "⏱ " + t("seBulkTime"), run: () => bulkField(ids, "tiempo") },
      { label: "⭐ " + t("sePoints"), run: () => bulkField(ids, "puntos") },
      { label: "⧉ " + t("seCopyTo"), run: () => copyTo(ids) }
    ]);
  }
  async function bulkTipo(ids) {
    const r = await openModal(`<h2>🔀 ${esc(t("seBulkTipo"))}</h2><p class="muted">${esc(t("nSelected", { n: ids.length }))}</p><select class="field w" id="btT">${V.tipoOpts(head().tipo || "elegir")}</select>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="btOk">${esc(t("seApply"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#btOk").onclick = () => done(m.querySelector("#btT").value); } });
    if (!r || !S) return;
    let bad = 0; const m = {}, sn = snap();
    ids.forEach(id => { const c = QM.cambiarTipo(S.qs[id], r); if (QM.validar(c).filter(k => k !== "tiempo").length && !QM.validar(S.qs[id]).length) { bad++; return; } c.pos = S.qs[id].pos; S.qs[id] = c; m[id] = c; });
    const ok = await write(m, null, { snap: sn }); renderList(); if (ok) toast(t("seBulkTipoDone", { n: ids.length - bad, t: V.qName(r) }) + (bad ? " · " + t("seBulkTipoBad", { n: bad }) : ""), !!bad);
  }
  async function bulkField(ids, f) {
    const opts = f === "puntos" ? [["1", t("sePts1")], ["2", t("sePts2")], ["jefe", "👑 " + t("sePtsBoss")]].map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")
      : [["exigir", t("seTil_exigir")], ["avisar", t("seTil_avisar")], ["no", t("seTil_no")]].map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("");
    const r = await openModal(`<h2>${esc(t(f === "tiempo" ? "seBulkTime" : f === "puntos" ? "sePoints" : "seTildes"))}</h2><p class="muted">${esc(t("nSelected", { n: ids.length }))}</p>${f === "tiempo" ? `<p>${V.tiempoInput("bfV", "", { ph: String(head().tiempo != null ? head().tiempo : 20) })} <span class="muted">${esc(t("tmHelpQ"))}</span></p>` : `<select class="field w" id="bfV">${opts}</select>`}
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="bfOk">${esc(t("seApply"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#bfOk").onclick = () => done({ v: m.querySelector("#bfV").value }); } });
    if (!r || !S) return;
    const m = {}, sn = snap();
    ids.forEach(id => { const q = S.qs[id]; let v = r.v;
      if (f === "tiempo") { v = V.leerTiempo(v); if (v === null) v = undefined; } else if (f === "puntos") v = v === "1" ? undefined : v === "2" ? 2 : "jefe"; else v = v === "exigir" ? undefined : v;
      if (v === undefined) delete q[f]; else q[f] = v; m[id + "/" + f] = v === undefined ? null : v; });
    const ok = await write(m, null, { snap: sn }); renderList(); if (ok) toast(t("savedOk"));
  }
  async function copyTo(ids) {
    const L = Object.entries(V.sets()).filter(([id, h]) => h && h.motor === "q" && id !== S.id).sort((a, b) => ORD.cmp(a[1].titulo || "", b[1].titulo || ""));
    if (!L.length) return toast(t("seNoSets"), true);
    const r = await openModal(`<h2>⧉ ${esc(t("seCopyTo"))}</h2><p class="muted">${esc(t("nSelected", { n: ids.length }))}</p><select class="field w" id="ctS" size="8" style="font-size:var(--tx)">${L.map(([id, h]) => `<option value="${esc(id)}">${esc(h.titulo || "—")}</option>`).join("")}</select>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="ctOk">${esc(t("seCopy"))}</button></div>`,
      { onOpen: (m, done) => { const s = m.querySelector("#ctS"); s.selectedIndex = 0; m.querySelector("#ctOk").onclick = () => s.value && done(s.value); s.ondblclick = () => s.value && done(s.value); } });
    if (!r || !S) return;
    let ex0; try { ex0 = await B.get(P("setq/" + r)); } catch (e) { console.error(e); return toast(t("seNotSaved"), true); }
    const dst = V.sets()[r] || {}, ex = ex0 || {}, n0 = Object.keys(ex).length, up = {}, all = Object.assign({}, ex);
    ids.forEach((id, k) => { const q = clone(S.qs[id]); q.pos = n0 + k; const nid = newId(k); all[nid] = q; up[P("setq/" + r + "/" + nid)] = q; });
    const L2 = Object.values(all).map(q => QM.normalizar(q)), n = L2.filter(q => QM.aLegacyTipo(q.tipo)).length;
    Object.assign(up, { [P("sets/" + r + "/n")]: n, [P("sets/" + r + "/nx")]: L2.length - n, [P("sets/" + r + "/nw")]: L2.filter(q => q.tipo === "auto").length, [P("sets/" + r + "/nq")]: L2.filter(q => q.tipo === "elegir" || q.tipo === "elegir_audio").length, [P("sets/" + r + "/updatedAt")]: B.now() });
    const g = [...(dst.grupos || [])]; ids.forEach(id => { const q = S.qs[id]; if (q.tipo === "clasifica" && q.grupo && !g.some(x => norm(x) === norm(q.grupo))) g.push(q.grupo); });
    if (g.length !== (dst.grupos || []).length) up[P("sets/" + r + "/grupos")] = g;
    try { await B.update("", up); } catch (e) { console.error(e); return toast(t("seNotSaved"), true); }
    if (V.dropCards) V.dropCards(r); toast(t("seCopied", { n: ids.length, name: dst.titulo || "" }));
  }
  /* ---------- arrastrar para reordenar (ratón y dedo) ---------- */
  function wireDrag(root) {
    root.addEventListener("pointerdown", e => {
      const hnd = e.target.closest("[data-qdrag]"); if (!hnd || !S) return; const row = hnd.closest("[data-qid]"), qid = row.dataset.qid, S0 = S, orden = () => [...$("seList").children].map(x => x.dataset.qid).filter(Boolean), antes = orden().join(); drag = { row };
      NAV.arrastra(e, { caja: $("seList"), fila: row, sel: "[data-qid]", fin: async () => {
        drag = null; if (S !== S0) return; const ids = orden(); if (ids.join() === antes || ids.length !== S.order.length) return renderList();
        const sn = snap(); S.order = ids; const w = write(posMap(), null, { snap: sn }); renderList(); NAV.brilla(`#seList [data-qid="${CSS.escape(qid)}"]`); if (!await w) renderList();
      } });
    });
    root.addEventListener("keydown", e => {
      if (!S || !e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
      const row = e.target.closest && e.target.closest("[data-qid]"); if (!row) return;
      e.preventDefault(); move(row.dataset.qid, e.key === "ArrowUp" ? -1 : 1);
    });
  }

  /* ===================== VENTANA DE PREGUNTA ===================== */
  function winEl() {
    let el = $("seWin"); if (el) return el;
    el = document.createElement("div"); el.id = "seWin"; el.className = "sewin"; document.body.append(el);
    el.addEventListener("click", winClick); el.addEventListener("input", winInput); el.addEventListener("change", winChange);
    el.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); saveWin(); }
      if (e.altKey && !e.ctrlKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); navWin(e.key === "ArrowLeft" ? -1 : 1); } });      // b7
    return el;
  }
  /* Esc: primero las ventanas normales y los menús (index.html); después, esta */
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape" || !W) return;
    if (document.querySelector(".ovl") || ($("menu") && $("menu").classList.contains("on")) || ($("modal") && $("modal").classList.contains("on"))) return;
    e.stopPropagation(); closeWin();
  }, true);
  window.addEventListener("beforeunload", e => { if (W && dirty()) { e.preventDefault(); e.returnValue = ""; } });

  function initCounts(q) {
    const nOk = (q.correcta || []).length, nWr = (q.incorrectas || []).length;
    W.nb = Math.min(6, Math.max(4, nOk + nWr));                                  // bloques de «Elegir»
    W.no = Math.min(5, Math.max(3, nWr));                                        // «las demás» de la Intrusa
    W.np = Math.min(6, Math.max(3, (q.pares || []).length));                     // parejas
    W.nt = Math.min(6, Math.max(1, (q.correcta || []).length));                  // traducciones válidas
    W.ni = Math.min(4, Math.max(2, nWr));                                        // incorrectas del hueco
    W.ne = Math.min(10, Math.max(1, nOk + (q.contiene || []).length));          // 3A-0: respuestas válidas de ⌨ Escribe
  }
  function openWin(qid, tipo) {
    if (!S) return;
    const h = head(), base = qid ? S.qs[qid] : QM.nueva(tipo || LSget("seLastTipo", "") || h.tipo || "elegir");
    if (!qid && ["elegir", "elegir_audio"].includes(base.tipo)) base.correcta = [];
    W = { qid, q: clone(base), orig: QM.stable(QM.normalizar(base)), prev: !!LSget("sePrev", false), st: {}, I: null, aud: null, rec: null, reglas: false, audMode: null, okIdx: null };
    if (base.puntos || QM.TRAD.some(k => base[k]) || base.expl || base.idioma && base.tipo !== "traduce") W.reglas = true;
    if (navKeep) { if (navKeep.reglas) W.reglas = true; navKeep = null; }
    initCounts(W.q); W.audMode = audModeOf(W.q);
    renderWin(); winEl().classList.add("on"); document.body.classList.add("sewin-open"); markRow(qid);
    try { W.orig = QM.stable(readForm()); } catch (e) {}                            // valores por defecto del formulario: no cuentan como cambio
    setTimeout(() => { const f = winEl().querySelector("[data-first]") || winEl().querySelector(".sewform input, .sewform textarea"); if (f) try { f.focus(); } catch (e) {} }, 30);
  }
  const audModeOf = q => { const a = q.media && q.media.aud; return a ? (a === "tts" ? "tts" : "rec") : NEED_AUD.includes(q.tipo) ? "tts" : ""; };
  const dirty = () => { if (!W) return false; try { return QM.stable(readForm()) !== W.orig || !!W.aud; } catch (e) { return true; } };
  async function closeWin(force) {
    if (!W) return true;
    if (!force && dirty() && !await confirmBox(t("seDiscard"), t("seDiscardOk"))) return false;
    closeWinNow(); return true;
  }
  function closeWinNow() { if (W && W.rec) { try { W.rec.mr.stop(); } catch (e) {} } W = null; const el = $("seWin"); if (el) { el.classList.remove("on"); el.innerHTML = ""; } document.body.classList.remove("sewin-open"); }

  const timeOpts = (v, h) => `<option value=""${v == null ? " selected" : ""}>${esc(t("seTimeDefault", { t: tTxt(h.tiempo != null ? h.tiempo : 20) }))}</option>` + TIEMPOS.map(x => `<option value="${x}"${v === x ? " selected" : ""}>${esc(x ? t("s14bSecs", { n: x }) : t("s14bNoLimit"))}</option>`).join("");
  /* b7: ‹ › para ir a la pregunta anterior o siguiente sin cerrar (si hay preguntas seleccionadas, solo esas). Con cambios, guarda y pasa */
  let navKeep = null;
  const navIds = () => { const all = S ? S.order.filter(id => S.qs[id]) : [], sel = S && S.selMode ? all.filter(id => S.sel.has(id)) : []; return sel.length > 1 ? sel : all; };
  function navHTML() {
    if (!W || !W.qid) return ""; const L = navIds(), i = L.indexOf(W.qid); if (i < 0) return "";
    const last = i === L.length - 1;                                                       // v0.42-b1.2: en la última se para (para añadir está «Guardar y añadir otra»)
    return `<span class="sewnav"><button type="button" class="btn small" data-w="navp" ${i ? "" : "disabled"} title="${esc(t("b7NavP"))} (Alt+←)" aria-label="${esc(t("b7NavP"))}">‹</button><span class="muted sewnavn">${i + 1} / ${L.length}</span><button type="button" class="btn small" data-w="navn" ${last ? "disabled" : ""} title="${esc(t("b7NavN"))} (Alt+→)" aria-label="${esc(t("b7NavN"))}">›</button></span>`;
  }
  async function navWin(d) {
    if (!W || !W.qid || W.saving) return; const L = navIds(), i = L.indexOf(W.qid); if (i < 0) return;
    const to = L[i + d]; if (!to) return; navKeep = { reglas: W.reglas };
    if (!dirty()) { closeWinNow(); return openWin(to); }
    let q; try { q = readForm(); } catch (e) { q = null; }
    const f = q ? QM.validar(q) : ["?"];
    if (f.length) { if (!await confirmBox(t("b7NavMissing", { f: q ? qmMsg([...new Set(f)]) : "?" }), t("b7NavSkip"), false)) { navKeep = null; return; }
      closeWinNow(); return openWin(to); }
    return saveWin(false, to);
  }
  function markRow(qid) { document.querySelectorAll("#seList .secur").forEach(x => x.classList.remove("secur")); const r = qid && document.querySelector(`#seList [data-qid="${CSS.escape(qid)}"]`); if (r) { r.classList.add("secur"); try { r.scrollIntoView({ block: "nearest" }); } catch (e) {} } }
  function renderWin() {
    const el = winEl(), q = W.q, h = head(), n = W.qid ? S.order.indexOf(W.qid) + 1 : S.order.length + 1;
    el.innerHTML = `<div class="sewbox" role="dialog" aria-modal="true" aria-label="${esc(t("seQn", { n }))}">
      <div class="sewbar">${navHTML()}<b class="sewn">${esc(t("seQn", { n }))}</b><span class="sp"></span>
        <span class="sewacts"><button class="btn small" data-w="cancel">${esc(t("cancel"))}</button><button class="btn small acc" data-w="save">✔ ${esc(t("save"))}</button><button class="btn small" data-w="saveadd">＋ ${esc(t("seSaveAdd"))}</button><button class="btn small" data-w="dup" title="${esc(t("nvDupH"))}">⧉ ${esc(t("nvDup"))}</button></span>
        <div class="sewb2"><select class="field" id="swTipo" aria-label="${esc(t("s14bTipo"))}">${V.tipoOpts(window.FORMAS ? FORMAS.entradaDe(q) : q.tipo)}</select>
        <label class="sewtm" title="${esc(t("tmHelpQ"))}">⏱ ${V.tiempoInput("swTime", q.tiempo, { ph: String(h.tiempo != null ? h.tiempo : 20) })}</label>
        ${q.tipo === "escribe" ? "" : `<label class="sewchk" title="${esc(t("seShuffleH"))}"><input type="checkbox" id="swShuf" ${q.barajar !== false ? "checked" : ""}> 🔀 ${esc(t("seShuffle"))}</label>`}
        <button class="btn small${W.reglas ? " on" : ""}" data-w="reglas" aria-expanded="${W.reglas}">⚙ ${esc(t("seRules"))}</button>
        <span class="sp"></span>
        <button class="btn small${W.prev ? " acc" : ""}" data-w="prev" aria-pressed="${W.prev}">👁 ${esc(t("sePreview"))}</button></div></div>
      ${W.reglas ? reglasHTML(q) : ""}
      <div class="sewgrid${W.prev ? " withprev" : ""}"><div class="sewedit">
        <div class="sewmedia">${mediaHTML(q)}</div>
        <div class="sewform" data-tipo="${q.tipo}">${formHTML(q, h)}${["hueco", "escribe", "traduce"].includes(q.tipo) ? `<label class="swnlet" title="${esc(t("b5NLetH"))}"><input type="checkbox" id="swNlet" ${(q.nletras != null ? q.nletras : q.tipo === "hueco") ? "checked" : ""}> ＿ ＿ ＿ ${esc(t("b5NLetOpt"))}</label>` : ""}</div>
        <div class="msg bad" id="swErr" aria-live="polite"></div>
        <div class="row sewfoot"><span class="muted" style="font-size:var(--t13)">${esc(t("seWinHelp"))}</span></div>
      </div>${W.prev ? `<div class="sewprev"><div class="row"><b>👁 ${esc(t("sePrevT"))}</b><span class="sp"></span><button class="btn small" data-w="again">🔄 ${esc(t(q.tipo === "auto" ? "sePrevOther" : "sePrevAgain"))}</button></div><div id="swPrev"></div></div>` : ""}</div></div>`;
    V.hydrate(el); if (W.prev) renderPrev();
  }
  function reglasHTML(q) {
    return `<div class="sewreglas"><label>⭐ ${esc(t("sePoints"))} <select class="field" id="swPts">${[["", t("sePts1")], ["2", t("sePts2")], ["jefe", "👑 " + t("sePtsBoss")]].map(([v, l]) => `<option value="${v}"${String(q.puntos || "") === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
      ${q.tipo === "traduce" || q.tipo === "auto" ? "" : `<label>🗣 ${esc(t("seIdiomaQ"))} <select class="field" id="swIdi">${LANGS.map(l => `<option value="${l}"${(q.idioma || head().idioma || "es") === l ? " selected" : ""}>${esc(langName(l))}</option>`).join("")}</select></label>`}
      <label class="grow">💬 ${esc(t("seExpl"))} <input class="field" id="swExpl" value="${esc(q.expl || "")}" autocomplete="off" placeholder="${esc(t("seExplPh"))}"></label>${respHTML(q)}${tradHTML(q)}</div>`;
  }
  /* 15E · enunciado y explicación en et, en y ru (el alumno los ve en el idioma de su interfaz). 🤖 = automática sin confirmar: se confirma tocándola o editando */
  const TRID = { texto_et: "swTet", texto_en: "swTen", texto_ru: "swTru", expl_et: "swXet", expl_en: "swXen", expl_ru: "swXru" };
  function tradHTML(q) {
    const rb = k => (q.tr || []).includes(k) ? `<button type="button" class="btn small swbot" data-w="trok" data-k="${k}" title="${esc(t("vlTrConfirm"))}" aria-label="${esc(t("vlTrConfirm"))}">🤖</button>` : "";
    const fila = (c, l) => { const k = c + "_" + l; return `<label class="swtr"><span>${l.toUpperCase()}</span><input class="field" id="${TRID[k]}" lang="${l}" value="${esc(q[k] || "")}" autocomplete="off" aria-label="${esc(t(c === "texto" ? "frEnun" : "seExpl"))} · ${l.toUpperCase()}">${rb(k)}</label>`; };
    return `<div class="swtrs" title="${esc(t("frAlumno"))}"><div class="row"><b>🌐 ${esc(t("frSecc"))}</b><button type="button" class="btn small" data-w="trad" id="swTrad" ${W.trad ? "disabled" : ""}>${esc(t(W.trad ? "vlTrWorking" : "frRellenar"))}</button><span class="muted">${esc(t("frAlumno"))}</span></div>
      <div class="swtrg"><fieldset><legend>${esc(t("frEnun"))}</legend>${QM.TRAD_L.map(l => fila("texto", l)).join("")}</fieldset><fieldset><legend>${esc(t("seExpl"))}</legend>${QM.TRAD_L.map(l => fila("expl", l)).join("")}</fieldset></div></div>`;
  }
  async function traducirVentana() {
    const w0 = W; W.q = readForm(); const items = window.VDFrases ? VDFrases.dePregunta("q", W.q, { suelta: true }) : [];
    if (!items.some(i => QM.TRAD_L.some(l => !i.have[l]))) return toast(t("frNada"), true);
    W.trad = true; renderWin();
    let R = []; try { R = await VDFrases.traducir(items, { source: VDFrases.origen(), targets: QM.TRAD_L }); } catch (e) { console.warn(e); }
    if (W !== w0) return; W.trad = false; W.q = readForm(); let n = 0;
    R.forEach(r => { const k = r.campo + "_" + r.lang; if (r.text && !W.q[k]) { W.q[k] = r.text; W.q.tr = [...new Set([...(W.q.tr || []), k])]; n++; } });
    renderWin(); toast(n ? t("vlTrDone", { n }) : t("frFallo"), !n);
  }
  /* 🌐 Traducir el set entero: propuestas revisables; lo aplicado queda con 🤖 hasta confirmarlo */
  async function traducirSet() {
    const L = qList(), sid = S.id, marcas = L.reduce((a, x) => a + (x.q.tr || []).length, 0);
    const r = await VDFrases.dialogo({ items: L.flatMap(x => VDFrases.dePregunta(x.id, x.q)), marcas });
    if (!r || !S || S.id !== sid) return; const m = {}, antes = {}, sn = snap(); let n = 0;
    const toca = id => { if (!antes[id]) antes[id] = clone(S.qs[id]); return S.qs[id]; };
    if (r.confirmar) L.forEach(x => { if ((x.q.tr || []).length && S.qs[x.id]) { n += x.q.tr.length; delete toca(x.id).tr; } });
    else r.forEach(c => { const q = S.qs[c.id], k = c.campo + "_" + c.lang; if (!q || q[k] || !c.text) return; toca(c.id)[k] = c.text; if (!c.mano) q.tr = [...new Set([...(q.tr || []), k])]; n++; });
    if (!n) return; Object.keys(antes).forEach(id => { m[id] = S.qs[id]; });
    if (!await write(m, null, { snap: sn })) return; renderList();
    undoToast(t(r.confirmar ? "frConfirmadas" : "vlTrDone", { n }), async () => { if (!S || S.id !== sid) return; const s2 = snap(), m2 = {}; Object.entries(antes).forEach(([id, q]) => { if (S.qs[id]) { S.qs[id] = clone(q); m2[id] = S.qs[id]; } }); await write(m2, null, { snap: s2 }); renderList(); });
  }
  /* 14D · respuestas válidas a mano: «Otras respuestas válidas» y «Es exactamente / Contiene» (tipos de escribir o decir y 🎲) */
  function respHTML(q) {
    if (!(QM.ESCRIBEN || []).includes(q.tipo)) return "";
    const def = q.tipo === "voz" ? "contiene" : "exacta", cur = q.compara || def;
    return `${q.tipo !== "traduce" ? `<label class="grow">✅ ${esc(t("seOtras"))} <input class="field" id="swOtras" value="${esc((q.otras || []).join(" | "))}" autocomplete="off" placeholder="${esc(t(q.tipo === "hueco" ? "seOtrasPhH" : "seOtrasPh"))}"></label>` : ""}
      <label>🔎 ${esc(t("seCmp"))} <select class="field" id="swCmp">${["exacta", "contiene"].map(v => `<option value="${v}"${cur === v ? " selected" : ""}>${esc(t("seCmp_" + v))}</option>`).join("")}</select></label>`;
  }
  /* ---------- media ---------- */
  function mediaHTML(q) {
    const m = q.media || {}, img = imgOfQ(q), autoI = q.tipo === "auto" && !m.imgM && !!img, mode = W.audMode, need = NEED_AUD.includes(q.tipo);
    const hasRec = W.aud || (m.aud && m.aud !== "tts");
    return `<div class="swimg"><button type="button" class="swimgbtn${img ? " has" : ""}" data-w="img" title="${esc(t("seImg"))}">${img ? `<img data-img="${esc(img)}" alt="">${autoI ? `<span class="badge">${esc(t("seAutoImg"))}</span>` : ""}` : m.imgM && q.tipo === "auto" ? `<span class="swno">🚫</span><small>${esc(t("imgOff"))}</small>` : `<span>🖼</span><small>${esc(t("seImg"))}</small>`}</button></div>
      <div class="swaud"><div class="seg" role="group" aria-label="${esc(t("seAud"))}">${need ? "" : `<button type="button" class="btn small${mode === "" ? " on" : ""}" data-w="aud" data-v="">🔇 ${esc(t("seAudNone"))}</button>`}<button type="button" class="btn small${mode === "tts" ? " on" : ""}" data-w="aud" data-v="tts">🗣 ${esc(t("seAudTts"))}</button><button type="button" class="btn small${mode === "rec" ? " on" : ""}" data-w="aud" data-v="rec">🎙 ${esc(t("seAudRec"))}</button></div>
        ${mode === "tts" ? `<div class="row"><input class="field" id="swVoz" value="${esc(m.voz || "")}" placeholder="${esc(t("seVozPh", { s: VQ.vozDe(VQ.preparar(Object.assign({}, q, { media: {} }), {})) || "…" }))}" autocomplete="off"><button type="button" class="btn small" data-w="tryvoz" title="${esc(t("vqListen"))}">🔊</button></div>` : ""}
        ${mode === "rec" ? `<div class="row swrec">${W.rec ? `<button type="button" class="btn bad small" data-w="recstop">⏹ ${esc(t("seRecStop"))}</button><b id="swRecT">0:00</b><span class="muted">/ 0:${MAXREC}</span>`
          : hasRec ? `<button type="button" class="btn small acc" data-w="recplay">▶ ${esc(t("vqListen"))}</button>${W.aud ? `<span class="muted">${esc(W.aud.dur + " s")}</span>` : ""}<button type="button" class="btn small" data-w="rec">🎙 ${esc(t("seRecAgain"))}</button><button type="button" class="btn small" data-w="recdel" title="${esc(t("seRecDel"))}">✕</button>`
          : `<button type="button" class="btn small acc" data-w="rec">🎙 ${esc(t("seRecGo", { n: MAXREC }))}</button>`}</div>` : ""}
      </div>
      <div class="swfc"><button type="button" class="btn small" data-w="fc">🃏 ${esc(t("seFromFc"))}</button>${m.fc ? `<span class="chip on">🃏 ${esc(m.fc.ficha || "")} <button type="button" class="btn icon" data-w="fcx" aria-label="${esc(t("close"))}">✕</button></span>` : ""}</div>`;
  }
  /* ---------- formulario de cada tipo ---------- */
  const inp = (id, v, ph, ex) => `<input class="field w" id="${id}" value="${esc(v || "")}" placeholder="${esc(ph || "")}" autocomplete="off" spellcheck="false"${ex || ""}>`;
  /* 3A-0: botón de imagen de una respuesta o de un lado de una pareja (la imagen elegida va en data-img del contenedor) */
  const oimg = (img, extra) => `<button type="button" class="swoimg${img ? " has" : ""}" data-w="oimg"${extra || ""} title="${esc(t("seOptImg"))}" aria-label="${esc(t("seOptImg"))}">${img ? `<img data-img="${esc(img)}" alt="">` : "🖼"}</button>`;
  /* nombre de una imagen de la biblioteca (para la solución y la voz de una respuesta que es solo imagen) */
  const imgName = id => { const m = (V.imgs && V.imgs() || {})[id] || {}; return String(m.name || m.key || "🖼").replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim() || "🖼"; };
  function nombrar(L) {                                                       // respuesta solo imagen → su nombre (único: la corrección va por valor)
    const seen = new Set(L.filter(b => b.v).map(b => norm(b.v)));
    return L.map(b => { if (b.v || !b.img) return b; let v = imgName(b.img), k = 2; while (seen.has(norm(v))) v = imgName(b.img) + " " + k++; seen.add(norm(v)); return Object.assign({}, b, { v }); });
  }
  /* b5 (H6): Clasifica: «un elemento → su grupo» (como siempre) o «grupos con sus elementos» (tablero) */
  const clasModo = tab => `<div class="seg swcmodo" role="group" aria-label="${esc(t("b5ClasModo"))}"><span class="muted">${esc(t("b5ClasModo"))}</span>${[[false, "b5Clas_uno"], [true, "b5Clas_tab"]].map(([v, k]) => `<button type="button" class="btn small${tab === v ? " on" : ""}" data-w="cmodo" data-v="${v ? 1 : 0}" aria-pressed="${tab === v}">${esc(t(k))}</button>`).join("")}</div>`;
  /* b5 (H1/H2): «Falsas de» (las incorrectas automáticas o la palabra falsa del V/F, de este set o de otro) */
  function falsasSel(q, inline) {
    const L = Object.entries(V.sets()).filter(([id, h]) => h && h.motor === "q" && S && id !== S.id).sort((a, b) => ORD.cmp(a[1].titulo || "", b[1].titulo || ""));
    return `<label class="swl${inline ? " swfalsas" : ""}">🎲 ${esc(t("b5Falsas"))} <select class="field" id="swFalsas"><option value="">${esc(t("b5FalsasThis"))}</option>${L.map(([id, h]) => `<option value="${esc(id)}"${q.falsas_de === id ? " selected" : ""}>${esc(h.titulo || "—")}</option>`).join("")}</select></label>`;
  }
  /* b5 (H7): audio de cada respuesta (grabado ≤ 15 s o subido); sin audio, la voz automática lee su texto */
  const baudHTML = (b, i) => `<span class="swbaud">${b.aud ? `<button type="button" class="btn small" data-w="bplay" data-i="${i}" title="${esc(t("vqListen"))}">▶</button><button type="button" class="btn small" data-w="bdel" data-i="${i}" title="${esc(t("seRecDel"))}">✕</button>` : `<span class="muted" title="${esc(t("b5BAudTts"))}">🗣</span>`}${W.rec && W.recSlot === i ? `<button type="button" class="btn small bad" data-w="recstop">⏹ <b id="swRecT">0:00</b></button>` : `<button type="button" class="btn small" data-w="brec" data-i="${i}" title="${esc(t("b5BRec"))}">🎙</button>`}<button type="button" class="btn small" data-w="bup" data-i="${i}" title="${esc(t("b5BUp"))}">📁</button></span>`;
  function formHTML(q, h) {
    const tp = q.tipo, lbl = k => `<label class="swl">${esc(t(k))}</label>`;
    const textoL = { elegir: "seTx_q", elegir_audio: "seTx_qa", vf: "seTx_vf", intrusa: "seTx_odd", hueco: "seTx_gap", ordena: "seTx_ord", letras: "seTx_word", anagrama: "seTx_word", traduce: "seTx_src",
      dictado: "seTx_dict", ahorcado: "seTx_word", clasifica: "seTx_item", voz: "seTx_voz", escribe: "seTx_esc" }[tp];
    const opcSeg = OPC[tp] && !(tp === "relaciona" && !q.opciones) ? `<div class="seg swopc" role="group" aria-label="${esc(t("seOpc"))}"><span class="muted">${esc(t(tp === "relaciona" ? "seOpcL" : "seOpc"))}</span>${[["", "Aa " + t("seOpc_txt")], ["imagen", "🖼 " + t("seOpc_img")], ...(tp === "relaciona" ? [] : [["audio", "🔊 " + t("seOpc_aud")]])].map(([v, l]) => `<button type="button" class="btn small${(q.opciones || "") === v ? " on" : ""}" data-w="opc" data-v="${v}">${esc(l)}</button>`).join("")}</div>` : "";
    let x = "";
    if (tp === "auto") {
      const w = q.palabra || {};
      return `<div class="swauto"><p class="muted">${esc(t("seAutoH"))}</p><div class="row"><label class="swl">${esc(t("colArt"))}<select class="field" id="swArt">${[...new Set([...ARTS, w.art || ""])].map(a => `<option value="${a}"${a === (w.art || "") ? " selected" : ""}>${a || "—"}</option>`).join("")}</select></label>
        <label class="swl grow">${esc(t("colEs"))} *${inp("swEs", w.es, "perro", " data-first='1'")}</label></div>
        <div class="row"><label class="swl grow">${esc(t("colSyl"))}${inp("swSyl", w.sylM ? w.syl : "", (w.es && window.Silabeo ? Silabeo.split(w.es).syl : "") || "pe-rro")}</label></div>
        <div class="row"><label class="swl grow">🇪🇪 ${esc(t("colEt"))}${inp("swEt", w.et, "koer")}</label><label class="swl grow">🇬🇧 ${esc(t("colEn"))}${inp("swEn", w.en)}</label><label class="swl grow">🇷🇺 ${esc(t("colRu"))}${inp("swRu", w.ru)}</label></div>
        <div class="row"><label class="swl grow">${esc(t("colGap"))}${inp("swGapW", w.gap, t("seGapWPh"))}</label><label class="swl grow">${esc(t("colHint"))}${inp("swHint", w.hint)}</label></div>
        <div class="row swformas"><span>🎲 ${esc(t("b5Formas"))}: <b>${(q.formas || []).length ? esc(q.formas.map(f => V.qName ? (window.QG && QG.TYPES[f] ? QG.TYPES[f].ico + " " : "") + t("qt_" + f) : f).join(" · ")) : esc(t("b5FormasPartida"))}</b></span>
          <button type="button" class="btn small" data-w="fmedit">✏ ${esc(t("b5FormasEdit"))}</button>${(q.formas || []).length ? `<button type="button" class="btn small" data-w="fmclear">↺ ${esc(t("b5FormasPartida"))}</button>` : ""}<button type="button" class="btn small" data-w="fmmas">⧉ ${esc(t("b5MasPal"))}</button></div></div>`;
    }
    if (tp !== "relaciona") x += lbl(textoL) + (["hueco", "elegir", "elegir_audio", "vf", "escribe"].includes(tp) ? `<textarea class="field w swtexto" id="swTexto" rows="2" data-first="1" spellcheck="false" placeholder="${esc(t(textoL + "Ph"))}">${esc(q.texto || "")}</textarea>` : inp("swTexto", q.texto, t(textoL + "Ph"), " data-first='1'"));
    if (tp === "elegir" || tp === "elegir_audio") {
      const pg = tp === "elegir_audio" ? "audio" : q.preg || "texto";               // b5 (H8): una sola Elección múltiple: pregunta texto · imagen · audio
      x = `<div class="seg swpreg" role="group" aria-label="${esc(t("b5Preg"))}"><span class="muted">${esc(t("b5Preg"))}</span>${[["texto", "Aa"], ["imagen", "🖼"], ["audio", "🔊"]].map(([v, ic]) => `<button type="button" class="btn small${pg === v ? " on" : ""}" data-w="preg" data-v="${v}" aria-pressed="${pg === v}">${ic} ${esc(t("b5Preg_" + v))}</button>`).join("")}</div>` + x
        + (pg === "imagen" ? `<p class="muted" style="font-size:var(--t13)">${esc(t("b5PregImgH"))}</p>` : pg === "audio" ? `<p class="muted" style="font-size:var(--t13)">${esc(t("b5PregAudH"))}</p>` : "");
      const ok = q.correcta || [], wr = q.incorrectas || [], blocks = [...ok.map((v, i) => ({ v, ok: true, img: (q.imgc || [])[i] || "", aud: (q.auds_c || [])[i] || "" })), ...wr.map((v, i) => ({ v, ok: false, img: (q.imgi || [])[i] || "", aud: (q.auds_i || [])[i] || "" }))];
      while (blocks.length < W.nb) blocks.push({ v: "", ok: false, img: "", aud: "" });
      if (!blocks.some(b => b.ok)) blocks[0].ok = true;
      x += lbl("seAnswers") + `<div class="swblocks">${blocks.map((b, i) => `<div class="swblk c${i % 6}${b.ok ? " ok" : ""}" data-blk="${i}" data-img="${esc(b.img || "")}" data-aud="${esc(b.aud || "")}"><button type="button" class="swtick" data-w="tick" data-i="${i}" aria-pressed="${b.ok}" title="${esc(t("seTickH"))}">${b.ok ? "✔" : ""}</button>${q.opciones === "audio" ? baudHTML(b, i) : oimg(b.img)}<input class="field" data-opt="${i}" value="${esc(b.v)}" placeholder="${esc(b.img ? t("seImgName") : t(b.ok ? "seOptOkPh" : "seOptPh", { n: i + 1 }))}" autocomplete="off" spellcheck="false">${W.nb > 2 ? `<button type="button" class="btn icon" data-w="rmblk" data-i="${i}" aria-label="${esc(t("deleteRow"))}">−</button>` : ""}</div>`).join("")}</div>
        <div class="row">${W.nb < 6 ? `<button type="button" class="btn small" data-w="addblk">＋ ${esc(t("seAddOpt"))}</button>` : ""}<label class="sewchk"><input type="checkbox" id="swAuto" ${q.auto_incorrectas ? "checked" : ""}> 🎲 ${esc(t("seAutoInc"))}</label>${falsasSel(q, true)}<button type="button" class="btn small" data-w="suggest">🎲 ${esc(t("seSuggest"))}</button></div>` + opcSeg;
    } else if (tp === "vf") {
      const md = q.vf_modo === "palabra" ? "palabra" : "frase";                    // b5 (H1): Palabra (V o F al azar) · Frase (a mano)
      const segM = `<div class="seg swvfm" role="group" aria-label="${esc(t("b5VfModo"))}"><span class="muted">${esc(t("b5VfModo"))}</span>${["palabra", "frase"].map(v => `<button type="button" class="btn small${md === v ? " on" : ""}" data-w="vfmodo" data-v="${v}" aria-pressed="${md === v}">${esc(t("b5Vf_" + v))}</button>`).join("")}</div>`;
      if (md === "palabra") return segM + lbl("b5VfPal") + inp("swVfW", (q.correcta || [])[0], t("b5VfPalPh"), " data-first='1'") + `<p class="muted" style="font-size:var(--t13)">${esc(t("b5VfPalH"))}</p>` + falsasSel(q);
      x = segM + x;
      x += lbl("seVfIs") + `<div class="seg swvf">${[true, false].map(v => `<button type="button" class="btn${(q.vf !== false) === v ? (v ? " ok" : " bad") : ""}" data-w="vf" data-v="${v}">${v ? "✔ " + esc(t("vqTrue")) : "✘ " + esc(t("vqFalse"))}</button>`).join("")}</div>`;
    } else if (tp === "intrusa") {
      const oth = q.incorrectas || []; const L = []; for (let i = 0; i < W.no; i++) L.push({ v: oth[i] || "", img: (q.imgi || [])[i] || "" });
      const im0 = (q.imgc || [])[0] || "", noI = q.opciones === "audio";
      x += lbl("seOdd") + `<div class="swblk c0 ok" data-img="${esc(im0)}">🕵 ${noI ? "" : oimg(im0)}${inp("swIntr", (q.correcta || [])[0], im0 ? t("seImgName") : t("seOddPh"))}</div>` + lbl("seOthers") + `<div class="swblocks">${L.map((o, i) => `<div class="swblk c${(i + 1) % 6}" data-img="${esc(o.img)}">${noI ? "" : oimg(o.img)}<input class="field" data-oth="${i}" value="${esc(o.v)}" placeholder="${esc(o.img ? t("seImgName") : t("seOthPh", { n: i + 1 }))}" autocomplete="off"></div>`).join("")}</div>
        <div class="row">${W.no < 5 ? `<button type="button" class="btn small" data-w="addoth">＋</button>` : ""}<label class="sewchk"><input type="checkbox" id="swAuto" ${q.auto_incorrectas ? "checked" : ""}> 🎲 ${esc(t("seAutoOdd"))}</label></div>` + opcSeg;
    } else if (tp === "hueco") {
      const gaps = QM.huecos(q.texto);
      x += `<div class="row"><button type="button" class="btn small" data-w="mark">[ ] ${esc(t("seMarkGap"))}</button><span class="muted" style="font-size:var(--t13)">${esc(t("seGapH"))}</span></div>
        <div class="swgaps">${gaps.length ? gaps.map((g, i) => `<span class="chip on">${i + 1}: ${esc(g.join(" / "))}</span>`).join("") : `<span class="muted">${esc(t("seNoGap"))}</span>`}</div>
        <div class="seg"><span class="muted">${esc(t("seGapMode"))}</span><button type="button" class="btn small${q.modo !== "elegir" ? " on" : ""}" data-w="modo" data-v="">✍ ${esc(t("seGapWrite"))}</button><button type="button" class="btn small${q.modo === "elegir" ? " on" : ""}" data-w="modo" data-v="elegir">🔘 ${esc(t("seGapPick"))}</button></div>`;
      if (q.modo === "elegir") { const inc = q.incorrectas || [], L = []; for (let i = 0; i < W.ni; i++) L.push(inc[i] || "");
        x += lbl("seWrongs") + `<div class="swblocks">${L.map((v, i) => `<div class="swblk c${(i + 1) % 6}"><input class="field" data-inc="${i}" value="${esc(v)}" autocomplete="off"></div>`).join("")}</div><div class="row">${W.ni < 4 ? `<button type="button" class="btn small" data-w="addinc">＋</button>` : ""}<label class="sewchk"><input type="checkbox" id="swAuto" ${q.auto_incorrectas ? "checked" : ""}> 🎲 ${esc(t("seAutoInc"))}</label></div>`; }
      x += lbl("seHint") + inp("swPista", q.pista, t("seHintPh"));
    } else if (tp === "ordena" || tp === "letras") {
      const tk = tp === "ordena" ? String(q.texto || "").trim().split(/\s+/).filter(Boolean).map(s => s.replace(/_/g, " ")) : QM.letrasDe(q.texto);
      x += `<p class="muted" style="font-size:var(--t13)">${esc(t(tp === "ordena" ? "seOrdH" : "seLetH"))}</p><div class="swtiles">${tk.map(s => `<span class="vqtile">${esc(s)}</span>`).join("")}</div>`;
    } else if (tp === "anagrama" || tp === "ahorcado") {
      x += lbl("seHint") + inp("swPista", q.pista, t("seHintPh")) + (tp === "ahorcado" ? `<p class="muted" style="font-size:var(--t13)">${esc(t("seHangH"))}</p>` : "");
    } else if (tp === "traduce") {
      const lo = q.idioma_o || ((q.idioma || "et") === "es" ? "et" : "es"), ld = q.idioma || "et", tr = q.correcta || [], L = []; for (let i = 0; i < W.nt; i++) L.push(tr[i] || "");
      x = `<div class="row swlangs"><label class="swl">${esc(t("seLangFrom"))}<select class="field" id="swLo">${LANGS.map(l => `<option value="${l}"${l === lo ? " selected" : ""}>${esc(langName(l))}</option>`).join("")}</select></label><button type="button" class="btn icon" data-w="swaplang" title="⇄">⇄</button>
        <label class="swl">${esc(t("seLangTo"))}<select class="field" id="swLd">${LANGS.map(l => `<option value="${l}"${l === ld ? " selected" : ""}>${esc(langName(l))}</option>`).join("")}</select></label></div>` + x;
      x += lbl("seValid") + `<div class="swlist">${L.map((v, i) => `<input class="field w" data-tr="${i}" value="${esc(v)}" placeholder="${esc(i ? t("seValidMorePh") : t("seValidPh"))}" autocomplete="off" spellcheck="false">`).join("")}</div>${W.nt < 6 ? `<button type="button" class="btn small" data-w="addtr">＋ ${esc(t("seAddValid"))}</button>` : ""}`;
    } else if (tp === "clasifica" && (q.grupos_q || W.cTab)) {                         // b5 (H6): grupos con sus elementos (texto o imagen) → tablero
      const G = (q.grupos_q || []).map(g => ({ g: g.g || "", img: g.img || "", items: (g.items || []).slice() })); while (G.length < 2) G.push({ g: "", img: "", items: [] });
      G.forEach(g => { if (!g.items.length || g.items[g.items.length - 1].t || g.items[g.items.length - 1].img) g.items.push({ t: "", img: "" }); });
      x = clasModo(true) + lbl("seTx_item") + inp("swTexto", q.texto, t("b5ClasDef"), " data-first='1'") + lbl("b5ClasGs") + `<p class="muted" style="font-size:var(--t13);margin:0 0 4px">${esc(t("b5ClasGsH"))}</p>
        <div class="swcgs">${G.map((g, gi) => `<div class="swcg c${gi % 4}" data-cg="${gi}"><div class="swblk swcgh" data-img="${esc(g.img)}">🗂 ${oimg(g.img)}<input class="field" data-cgn="${gi}" value="${esc(g.g)}" placeholder="${esc(t("b5ClasGPh", { n: gi + 1 }))}" autocomplete="off">${G.length > 2 ? `<button type="button" class="btn icon" data-w="rmcg" data-i="${gi}" aria-label="${esc(t("deleteRow"))}">−</button>` : ""}</div>
          ${g.items.map((it, ii) => `<div class="swblk swci" data-img="${esc(it.img)}">${oimg(it.img)}<input class="field" data-cit="${gi}" value="${esc(it.t)}" placeholder="${esc(t("b5ClasIPh"))}" autocomplete="off">${it.t || it.img ? `<button type="button" class="btn icon" data-w="rmci" data-i="${gi}:${ii}" aria-label="${esc(t("deleteRow"))}">−</button>` : ""}</div>`).join("")}<button type="button" class="btn small" data-w="addci" data-i="${gi}">＋ ${esc(t("b5ClasAddI"))}</button></div>`).join("")}</div>
        ${G.length < 4 ? `<button type="button" class="btn small" data-w="addcg">＋ ${esc(t("b5ClasAddG"))}</button>` : ""}`;
    } else if (tp === "clasifica") {
      x = clasModo(false) + x;
      const g = [...new Set([...(h.grupos || []), ...(W.newGs || []), q.grupo].filter(Boolean))];
      x += lbl("seGroup") + `<div class="swgroups">${g.map(x2 => `<button type="button" class="btn small${norm(x2) === norm(q.grupo || "") ? " on acc" : ""}" data-w="grp" data-v="${esc(x2)}">🗂 ${esc(x2)}</button>`).join("")}</div>
        <div class="row"><input class="field" id="swNewG" placeholder="${esc(t("seNewGroupPh"))}" autocomplete="off"><button type="button" class="btn small" data-w="addgrp">＋ ${esc(t("seNewGroup"))}</button></div>`;
    } else if (tp === "relaciona") {
      const pr = q.pares || [], L = []; for (let i = 0; i < W.np; i++) L.push(pr[i] || { a: "", b: "" });
      x += lbl("sePairs") + `<p class="muted" style="font-size:var(--t13);margin:0 0 4px">${esc(t("sePairImgH"))}</p><div class="swpairs">${L.map((p, i) => `<div class="row swpair" data-ia="${esc(p.ia || "")}" data-ib="${esc(p.ib || "")}"><span class="senum">${i + 1}</span>${oimg(p.ia, ' data-side="a"')}<input class="field" data-pa="${i}" value="${esc(p.a)}" placeholder="${esc(p.ia ? t("seImgName") : t("sePairA"))}" autocomplete="off"${i === 0 ? " data-first='1'" : ""}><span>=</span>${oimg(p.ib, ' data-side="b"')}<input class="field" data-pb="${i}" value="${esc(p.b)}" placeholder="${esc(p.ib ? t("seImgName") : t("sePairB"))}" autocomplete="off">${W.np > 3 ? `<button type="button" class="btn icon" data-w="rmpair" data-i="${i}" aria-label="${esc(t("deleteRow"))}">−</button>` : ""}</div>`).join("")}</div>${W.np < 6 ? `<button type="button" class="btn small" data-w="addpair">＋ ${esc(t("seAddPair"))}</button>` : ""}` + opcSeg;
    } else if (tp === "escribe") {                                            // 3A-0: «Typing Answer» de Blooket: cada respuesta válida con su modo
      const R = [...(q.correcta || []).map(v => ({ v, c: false })), ...(q.contiene || []).map(v => ({ v, c: true }))]; while (R.length < W.ne) R.push({ v: "", c: false });
      x += lbl("seValidAns") + `<div class="swesc">${R.map((r, i) => `<div class="row swescr" data-escr="${i}"><button type="button" class="btn small swcmp${r.c ? " on" : ""}" data-w="ecmp" data-c="${r.c ? 1 : 0}" aria-pressed="${r.c}" title="${esc(t("seCmpH"))}">${r.c ? "↔ " + esc(t("seCmp_contiene")) : "= " + esc(t("seCmp_exacta"))}</button><input class="field grow" data-esc="${i}" value="${esc(r.v)}" placeholder="${esc(t("seValidAnsPh"))}" autocomplete="off" spellcheck="false">${R.length > 1 ? `<button type="button" class="btn icon" data-w="rmesc" data-i="${i}" aria-label="${esc(t("deleteRow"))}">🗑</button>` : ""}</div>`).join("")}</div>
        ${W.ne < 10 ? `<button type="button" class="btn small" data-w="addesc">＋ ${esc(t("seAddValidAns"))}</button>` : ""}<p class="muted" style="font-size:var(--t13)">${esc(t("seEscH"))}</p>`;
    } else if (tp === "dictado" || tp === "voz") {
      x += `<p class="muted" style="font-size:var(--t13)">${esc(t(tp === "dictado" ? "seDictH" : q.modo === "repite" ? "b5RepH" : "seVozH"))}</p>`;
      if (tp === "voz" && q.modo === "repite") x += `<label class="swnlet"><input type="checkbox" id="swPistaL" ${q.pista_letras !== false ? "checked" : ""}> p _ _ _ o ${esc(t("b5Pista"))}</label>`;      // b5 (H9)
    }
    return x;
  }
  /* 15D · menú de traducciones en la ventana de pregunta: 🎲 (es, et, en, ru) y Traduce (de … a …) */
  if (window.VDTr) VDTr.add("#swEs, #swEt, #swEn, #swRu, #swTexto, [data-tr]", inp => {
    const el = $("seWin"); if (!W || !el || !el.contains(inp)) return null; const g = s => el.querySelector(s), v = i => (i ? i.value.trim() : "");
    if (W.q.tipo === "auto") { const F = [["es", "#swEs"], ["et", "#swEt"], ["en", "#swEn"], ["ru", "#swRu"]], me = F.find(f => inp.matches(f[1])); if (!me) return null; const o = F.find(f => f !== me && v(g(f[1]))); return { lang: me[0], word: o ? v(g(o[1])) : "", src: o ? o[0] : "", srcEl: o ? g(o[1]) : null }; }
    if (W.q.tipo !== "traduce" || !(inp.id === "swTexto" || inp.dataset.tr !== undefined)) return null;
    const lo = v(g("#swLo")), ld = v(g("#swLd")), src = inp.id === "swTexto" ? [...el.querySelectorAll("[data-tr]")].find(x => x.value.trim()) : g("#swTexto");
    return { lang: inp.id === "swTexto" ? lo : ld, word: v(src), src: inp.id === "swTexto" ? ld : lo, srcEl: src || null };
  });
  /* ---------- leer el formulario → pregunta ---------- */
  function readForm(o) {
    const el = $("seWin"); if (!el || !W) return W ? W.q : null;
    const g = s => { const x = el.querySelector(s); return x ? x.value.trim() : undefined; }, all = s => [...el.querySelectorAll(s)].map(x => x.value.trim());
    const q = clone(W.q), tp = (o && o.tipo) || W.q.tipo; q.tipo = tp;                 // el formulario en pantalla es el del tipo de W.q
    const tm = g("#swTime"); q.tiempo = tm === undefined ? q.tiempo : (V.leerTiempo(tm) ?? undefined);
    { const nl = el.querySelector("#swNlet"); if (nl && ["hueco", "escribe", "traduce"].includes(tp)) { const def = tp === "hueco"; q.nletras = nl.checked === def ? undefined : nl.checked; } }      // b5 (H4): solo se guarda si no es lo de su tipo
    const sh = el.querySelector("#swShuf"); q.barajar = sh && !sh.checked ? false : undefined;
    if (el.querySelector("#swPts")) { const p = g("#swPts"); q.puntos = p === "2" ? 2 : p === "jefe" ? "jefe" : undefined; q.expl = g("#swExpl") || undefined;
      const quita = Object.keys(TRID).filter(k => { const v = g("#" + TRID[k]) || "", cambia = v !== (W.q[k] || ""); q[k] = v || undefined; return cambia; }); if (q.tr) q.tr = q.tr.filter(k => !quita.includes(k)); }      // 15E: editar = confirmar
    if (el.querySelector("#swIdi") && tp !== "traduce" && tp !== "auto") { const l = g("#swIdi"); q.idioma = l && l !== (head().idioma || "es") ? l : undefined; }      // 3A-0: solo si no es el del set
    if (el.querySelector("#swOtras")) { const L = (g("#swOtras") || "").split("|").map(x => x.trim()).filter(Boolean); q.otras = L.length ? L : undefined; }       // 14D
    if (el.querySelector("#swCmp")) { const c = g("#swCmp"), def = tp === "voz" ? "contiene" : "exacta"; q.compara = !c || c === def ? undefined : c; }
    if (el.querySelector("#swVoz")) { q.media = Object.assign({}, q.media); q.media.voz = g("#swVoz") || undefined; }
    if (el.querySelector("#swTexto")) q.texto = g("#swTexto");
    const auto = el.querySelector("#swAuto");
    if (tp === "auto") {
      const w = { art: g("#swArt") || "", es: g("#swEs") || "", et: g("#swEt"), en: g("#swEn"), ru: g("#swRu"), gap: g("#swGapW"), hint: g("#swHint") };
      const sy = g("#swSyl"); if (sy) { w.syl = sy; w.sylM = true; } else if (w.es && window.Silabeo) w.syl = Silabeo.split(w.es).syl;
      q.palabra = w; q.texto = w.es;
    } else if (tp === "elegir" || tp === "elegir_audio") {
      const blk = nombrar([...el.querySelectorAll("[data-blk]")].map(b => ({ v: b.querySelector("[data-opt]").value.trim(), ok: b.classList.contains("ok"), img: b.dataset.img || "", aud: b.dataset.aud || "" })));
      const C = blk.filter(b => b.ok && b.v), N = blk.filter(b => !b.ok && b.v);
      q.correcta = C.map(b => b.v); q.incorrectas = N.map(b => b.v); q.imgc = C.map(b => b.img); q.imgi = N.map(b => b.img); q.auto_incorrectas = auto ? auto.checked : undefined;
      q.auds_c = C.map(b => b.aud); q.auds_i = N.map(b => b.aud);                // b5 (H7)
      { const fs = el.querySelector("#swFalsas"); if (fs) q.falsas_de = fs.value || undefined; }
    } else if (tp === "voz") { const pl = el.querySelector("#swPistaL"); if (pl) q.pista_letras = pl.checked ? undefined : false;
    } else if (tp === "clasifica" && el.querySelector("[data-cg]")) {                 // b5 (H6)
      q.grupos_q = [...el.querySelectorAll("[data-cg]")].map(c => ({ g: (c.querySelector("[data-cgn]") || {}).value ? c.querySelector("[data-cgn]").value.trim() : "", img: (c.querySelector(".swcgh") || {}).dataset ? c.querySelector(".swcgh").dataset.img || "" : "",
        items: [...c.querySelectorAll(".swci")].map(b => ({ t: b.querySelector("[data-cit]").value.trim(), img: b.dataset.img || "" })).filter(x => x.t || x.img) }));
      delete q.grupo;
    } else if (tp === "vf") {
      if (q.vf_modo === "palabra") { const w = g("#swVfW"); q.correcta = w ? [w] : []; const fs = el.querySelector("#swFalsas"); q.falsas_de = fs ? fs.value || undefined : q.falsas_de; }      // b5 (H1)
    } else if (tp === "intrusa") {
      const box = x => (x && x.closest(".swblk") && x.closest(".swblk").dataset.img) || "";
      const L = nombrar([el.querySelector("#swIntr"), ...el.querySelectorAll("[data-oth]")].filter(Boolean).map(x => ({ v: x.value.trim(), img: box(x) })));
      const I0 = L[0] && L[0].v ? [L[0]] : [], O = L.slice(1).filter(b => b.v);
      q.correcta = I0.map(b => b.v); q.imgc = I0.map(b => b.img); q.incorrectas = O.map(b => b.v); q.imgi = O.map(b => b.img); q.auto_incorrectas = auto ? auto.checked : undefined;
    } else if (tp === "hueco") {
      q.pista = g("#swPista") || undefined; if (q.modo === "elegir") { q.incorrectas = all("[data-inc]").filter(Boolean); q.auto_incorrectas = auto ? auto.checked : undefined; } else { delete q.incorrectas; delete q.auto_incorrectas; }
    } else if (tp === "anagrama" || tp === "ahorcado") q.pista = g("#swPista") || undefined;
    else if (tp === "traduce") { q.idioma_o = g("#swLo"); q.idioma = g("#swLd"); q.correcta = all("[data-tr]").filter(Boolean); }
    else if (tp === "relaciona") { const rows = [...el.querySelectorAll(".swpair")];
      q.pares = rows.map(r => { const a = r.querySelector("[data-pa]").value.trim(), b = r.querySelector("[data-pb]").value.trim(), ia = r.dataset.ia || "", ib = r.dataset.ib || "";
        return { a: a || (ia ? imgName(ia) : ""), b: b || (ib ? imgName(ib) : ""), ia: ia || undefined, ib: ib || undefined }; }).filter(p => p.a || p.b || p.ia || p.ib); }
    else if (tp === "escribe") { const R = [...el.querySelectorAll("[data-escr]")].map(r => ({ v: r.querySelector("[data-esc]").value.trim(), c: r.querySelector("[data-w=ecmp]").dataset.c === "1" })).filter(r => r.v);
      q.correcta = R.filter(r => !r.c).map(r => r.v); q.contiene = R.filter(r => r.c).map(r => r.v); }
    /* media según el modo de audio */
    const m = Object.assign({}, q.media || {});
    if (W.audMode === "") { delete m.aud; delete m.voz; } else if (W.audMode === "tts") m.aud = "tts"; else if (W.audMode === "rec") { if (m.aud === "tts") delete m.aud; delete m.voz; }
    q.media = m;
    return QM.normalizar(q);
  }
  /* ---------- clics de la ventana ---------- */
  async function winClick(e) {
    const b = e.target.closest("[data-w]"); if (!b || !W) return; const k = b.dataset.w;
    if (k === "cancel") return closeWin();
    if (k === "save") return saveWin();
    if (k === "saveadd") return saveWin(true);
    if (k === "dup") return saveWin(false, null, true);
    if (k === "navp") return navWin(-1);
    if (k === "navn") return navWin(1);
    if (k === "prev") { W.q = readForm(); W.prev = !W.prev; LSset("sePrev", W.prev); W.st = {}; return renderWin(); }
    if (k === "again") { W.st = {}; W.seed = Math.random(); return renderPrev(); }
    if (k === "reglas") { W.q = readForm(); W.reglas = !W.reglas; return renderWin(); }
    if (k === "trad") return traducirVentana();
    if (k === "trok") { W.q = readForm(); W.q.tr = (W.q.tr || []).filter(x => x !== b.dataset.k); return renderWin(); }
    if (k === "img") return pickImg();
    if (k === "aud") { W.q = readForm(); W.audMode = b.dataset.v; if (W.audMode !== "rec") W.aud = null; W.q = readForm(); return renderWin(); }
    if (k === "tryvoz") { W.q = readForm(); return VQ.play(VQ.preparar(W.q, ctxOf()), false); }
    if (k === "rec") return recStart();
    if (k === "recstop") return recStop();
    if (k === "recplay") { W.q = readForm(); if (W.aud) { const a = new Audio(W.aud.data); return a.play().catch(() => {}); } return VQ.play(VQ.preparar(W.q, ctxOf()), false); }
    if (k === "recdel") { W.q = readForm(); W.aud = null; if (W.q.media) delete W.q.media.aud; return renderWin(); }
    if (k === "fc") return pickFc();
    if (k === "fcx") { W.q = readForm(); if (W.q.media) delete W.q.media.fc; return renderWin(); }
    if (k === "ecmp") { const c = b.dataset.c === "1" ? "0" : "1"; b.dataset.c = c; W.q = readForm(); return renderWin(); }          // 3A-0: = Es exactamente ↔ Contiene
    if (k === "oimg") return pickOptImg(b);
    if (k === "brec") { const i = +b.dataset.i; return recStart(i); }                                       // b5 (H7): audio de una respuesta
    if (k === "bup") return pickBAud(+b.dataset.i);
    if (k === "bplay") { const blk = $("seWin").querySelectorAll("[data-blk]")[+b.dataset.i], id = blk && blk.dataset.aud; if (!id) return; const d = (W.baud || {})[id] || (V.getAud ? await V.getAud(id) : null); if (d) { const a = new Audio(d.data || d); a.play().catch(() => {}); } return; }
    if (k === "bdel") { const blk = $("seWin").querySelectorAll("[data-blk]")[+b.dataset.i]; if (blk) blk.dataset.aud = ""; W.q = readForm(); return renderWin(); }
    W.q = readForm(); const q = W.q;
    if (k === "preg") { const v = b.dataset.v; if (v === "audio") { q.tipo = "elegir_audio"; delete q.preg; } else { q.tipo = "elegir"; q.preg = v === "imagen" ? "imagen" : undefined; }      // b5 (H8)
      W.q = QM.normalizar(q); W.audMode = audModeOf(W.q); return renderWin(); }
    if (k === "fmedit" || k === "fmmas") {                                     // b5 (H12): formas de esta 🎲 · más preguntas de esta palabra (una por forma)
      const mas = k === "fmmas", FM = { sel: new Set((q.formas || []).length && !mas ? q.formas : [...V.fmDefault()]), modo: "cada" };
      const r = await openModal(`<h2>🎲 ${esc(t(mas ? "b5MasPal" : "b5FormasEdit"))}</h2>${mas ? `<p class="muted">${esc(t("b5MasPalH", { w: ((q.palabra || {}).art ? q.palabra.art + " " : "") + ((q.palabra || {}).es || "") }))}</p>` : ""}<div id="fmBox"></div>
        <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="fmOk">${esc(t(mas ? "add" : "ok"))}</button></div>`,
        { wide: true, onOpen: (m, done) => { const box = m.querySelector("#fmBox"), dr = () => { box.innerHTML = V.formasPickerHTML(FM); V.wireFormas(box, FM, dr); }; dr();
          m.querySelector("#fmOk").onclick = () => FM.sel.size ? done(true) : toast(t("b5FormasNone"), true); } });
      if (!r || !W) return;
      if (!mas) { W.q = Object.assign(readForm(), { formas: [...FM.sel] }); return renderWin(); }
      const base = readForm(), nuevas = [...FM.sel].map(f => Object.assign(clone(base), { formas: [f] })); delete base.pos;
      nuevas.forEach(x => { delete x.pos; });
      if (await addQs(nuevas)) toast(t("b5MasPalOk", { n: nuevas.length }));
      return;
    }
    if (k === "fmclear") { delete q.formas; W.q = QM.normalizar(q); return renderWin(); }
    if (k === "cmodo") { const tab = b.dataset.v === "1"; W.cTab = tab; if (!tab) delete q.grupos_q; else if (!q.grupos_q) q.grupos_q = [{ g: q.grupo || "", items: q.texto || (q.media && q.media.img) ? [{ t: q.texto || "", img: (q.media && q.media.img) || "" }] : [] }, { g: "", items: [] }]; if (tab && q.texto && q.grupos_q[0].items.length) q.texto = ""; W.q = QM.normalizar(q); if (tab && !W.q.grupos_q) W.q.grupos_q = []; return renderWin(); }      // b5 (H6)
    if (k === "addcg") { q.grupos_q = (q.grupos_q || []).concat([{ g: "", items: [] }]).slice(0, 4); W.cTab = true; W.q = q; return renderWin(); }
    if (k === "rmcg") { const i = +b.dataset.i; q.grupos_q = (q.grupos_q || []).filter((_, j) => j !== i); W.cTab = true; W.q = q; return renderWin(); }
    if (k === "addci") { renderWin(); const L = $("seWin").querySelectorAll(`[data-cit="${b.dataset.i}"]`); if (L.length) L[L.length - 1].focus(); return; }      // siempre queda una fila vacía al final de cada grupo
    if (k === "rmci") { const [gi, ii] = b.dataset.i.split(":").map(Number); const g = (q.grupos_q || [])[gi]; if (g) g.items = (g.items || []).filter((_, j) => j !== ii); W.q = q; return renderWin(); }
    if (k === "vfmodo") { q.vf_modo = b.dataset.v === "palabra" ? "palabra" : undefined; W.q = QM.normalizar(q); return renderWin(); }
    if (k === "tick") { const blk = [...$("seWin").querySelectorAll("[data-blk]")], i = +b.dataset.i; blk[i].classList.toggle("ok"); W.q = readForm(); W.nb = Math.max(W.nb, blk.length); return renderWin(); }
    if (k === "addblk") { W.nb = Math.min(6, W.nb + 1); return renderWin(); }
    if (k === "rmblk") { const blk = [...$("seWin").querySelectorAll("[data-blk]")].map(x => ({ v: x.querySelector("[data-opt]").value.trim(), ok: x.classList.contains("ok"), img: x.dataset.img || "", aud: x.dataset.aud || "" })); blk.splice(+b.dataset.i, 1);
      const C = blk.filter(x => x.ok && x.v), N = blk.filter(x => !x.ok && x.v);
      q.correcta = C.map(x => x.v); q.incorrectas = N.map(x => x.v); q.imgc = C.map(x => x.img); q.imgi = N.map(x => x.img); q.auds_c = C.map(x => x.aud); q.auds_i = N.map(x => x.aud); W.nb = Math.max(2, W.nb - 1); W.q = QM.normalizar(q); return renderWin(); }
    if (k === "addesc") { W.ne = Math.min(10, W.ne + 1); return renderWin(); }
    if (k === "rmesc") { const R = [...(q.correcta || []).map(v => [v, 0]), ...(q.contiene || []).map(v => [v, 1])], row = $("seWin").querySelectorAll("[data-escr]")[+b.dataset.i], v = row && row.querySelector("[data-esc]").value.trim();
      if (v) { const k2 = R.findIndex(x => x[0] === v); if (k2 >= 0) R.splice(k2, 1); } q.correcta = R.filter(x => !x[1]).map(x => x[0]); q.contiene = R.filter(x => x[1]).map(x => x[0]); W.ne = Math.max(1, W.ne - 1); W.q = QM.normalizar(q); return renderWin(); }
    if (k === "suggest") { const ok = q.correcta || [], have = [...ok, ...(q.incorrectas || [])], n = Math.max(0, W.nb - have.length) || Math.max(0, 3 - (q.incorrectas || []).length);
      const add = poolOf().filter(v => !have.some(x => norm(x) === norm(v))).sort(() => Math.random() - .5).slice(0, n || 3);
      if (!add.length) toast(t("seSuggestNone"), true); q.incorrectas = [...(q.incorrectas || []), ...add]; W.nb = Math.min(6, Math.max(W.nb, ok.length + q.incorrectas.length)); W.q = QM.normalizar(q); return renderWin(); }
    if (k === "vf") { q.vf = b.dataset.v === "true"; W.q = q; return renderWin(); }
    if (k === "opc") { q.opciones = b.dataset.v || undefined; W.q = QM.normalizar(q); return renderWin(); }
    if (k === "addoth") { W.no = Math.min(5, W.no + 1); return renderWin(); }
    if (k === "addinc") { W.ni = Math.min(4, W.ni + 1); return renderWin(); }
    if (k === "addtr") { W.nt = Math.min(6, W.nt + 1); return renderWin(); }
    if (k === "addpair") { W.np = Math.min(6, W.np + 1); return renderWin(); }
    if (k === "rmpair") { const P2 = (q.pares || []).slice(); P2.splice(+b.dataset.i, 1); q.pares = P2; W.np = Math.max(3, W.np - 1); W.q = QM.normalizar(q); return renderWin(); }
    if (k === "swaplang") { const a = q.idioma_o, c = q.idioma; q.idioma_o = c; q.idioma = a; W.q = q; return renderWin(); }
    if (k === "modo") { q.modo = b.dataset.v || undefined; if (q.modo === "elegir" && !(q.incorrectas || []).length) q.auto_incorrectas = true; W.q = QM.normalizar(q); return renderWin(); }
    if (k === "grp") { q.grupo = b.dataset.v; W.q = q; return renderWin(); }
    if (k === "addgrp") { const v = ($("swNewG").value || "").trim(); if (!v) return; q.grupo = v; W.newGs = [...new Set([...(W.newGs || []), v])]; W.q = q; return renderWin(); }
    if (k === "mark") {
      const ta = $("swTexto"); if (!ta) return; const s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
      let a = s, z = en; if (a === z) { while (a > 0 && /\p{L}/u.test(v[a - 1])) a--; while (z < v.length && /\p{L}/u.test(v[z])) z++; }
      if (a === z) { ta.value = v.slice(0, a) + "[]" + v.slice(z); ta.focus(); ta.setSelectionRange(a + 1, a + 1); }
      else { const w = v.slice(a, z); ta.value = v.slice(0, a) + "[" + w + "]" + v.slice(z); }
      W.q = readForm(); return renderWin();
    }
  }
  let prevTmr = 0;
  function winInput(e) {
    if (!W || e.target.closest("#swPrev")) return;                                // lo que escribe el «alumno» en la vista previa no es el formulario
    if (e.target.id === "swTexto" && W.q.tipo === "hueco") { clearTimeout(prevTmr); prevTmr = setTimeout(() => { if (!W) return; const q = readForm(), gp = $("seWin").querySelector(".swgaps"); if (gp) { const gaps = QM.huecos(q.texto); gp.innerHTML = gaps.length ? gaps.map((g, i) => `<span class="chip on">${i + 1}: ${esc(g.join(" / "))}</span>`).join("") : `<span class="muted">${esc(t("seNoGap"))}</span>`; } if (W.prev) { W.st = {}; renderPrev(); } }, 250); return; }
    if ((e.target.id === "swTexto" && ["ordena", "letras"].includes(W.q.tipo))) { const tl = $("seWin").querySelector(".swtiles"), v = e.target.value; if (tl) tl.innerHTML = (W.q.tipo === "ordena" ? v.trim().split(/\s+/).filter(Boolean).map(s => s.replace(/_/g, " ")) : QM.letrasDe(v)).map(s => `<span class="vqtile">${esc(s)}</span>`).join(""); }
    if (W.prev) { clearTimeout(prevTmr); prevTmr = setTimeout(() => { if (W) { W.st = {}; renderPrev(); } }, 350); }
    const er = $("swErr"); if (er && er.textContent) er.textContent = "";
  }
  function winChange(e) {
    if (!W || e.target.closest("#swPrev")) return;
    if (e.target.id === "swTipo") {                                               // se lee con el tipo anterior y se convierte conservando lo que encaja
      const nt = e.target.value, q0 = readForm({ tipo: W.q.tipo });
      W.q = QM.cambiarTipo(q0, nt); initCounts(W.q); W.audMode = audModeOf(W.q); W.st = {}; LSset("seLastTipo", nt); return renderWin();
    }
    if (e.target.id === "swEs" && W.q.tipo === "auto") {                       // imagen automática y sílabas al escribir la palabra (sin redibujar: el foco sigue donde estaba)
      W.q = readForm(); const md = $("seWin").querySelector(".sewmedia"); if (md) { md.innerHTML = mediaHTML(W.q); V.hydrate(md); }
      const sy = $("swSyl"), es = (W.q.palabra || {}).es || ""; if (sy && window.Silabeo) sy.placeholder = (es && Silabeo.split(es).syl) || "pe-rro";
      if (W.prev) { W.st = {}; renderPrev(); } return;
    }
    if (W.prev && ["swTime", "swShuf", "swPts", "swNlet", "swPistaL", "swFalsas", "swArt", "swLo", "swLd", "swAuto", "swCmp", "swIdi"].includes(e.target.id)) { W.q = readForm(); W.st = {}; renderPrev(); }
  }
  /* ---------- vista previa del alumno (js/vq.js) ---------- */
  function poolOf() {
    const own = W && W.qid, L = [];
    qList().forEach(x => { if (x.id === own) return; const q = x.q, w = q.palabra || {};
      if (q.tipo === "auto") L.push(((w.art ? w.art + " " : "") + (w.es || "")).trim()); else if (["elegir", "elegir_audio", "traduce", "escribe"].includes(q.tipo)) L.push(...(q.correcta || q.contiene || []).slice(0, 1)); else if (q.tipo === "intrusa") L.push(...(q.incorrectas || []));
      else if (["letras", "anagrama", "ahorcado", "dictado", "voz", "clasifica"].includes(q.tipo)) L.push(q.texto); else if (q.tipo === "hueco") L.push(...QM.huecos(q.texto).map(g => g[0])); });
    return [...new Set(L.filter(Boolean))];
  }
  const ctxOf = () => { const h = head(); return { pool: poolOf(), grupos: [...(h.grupos || []), ...(W && W.newGs ? W.newGs : [])], tiempo: h.tiempo, idioma: h.idioma || undefined, imgOf: w => V.imgsByKey(w)[0] || "", seed: W ? W.seed : null }; };
  function renderPrev() {
    const el = $("swPrev"); if (!el || !W) return;
    let q; try { q = readForm(); } catch (e) { q = W.q; }
    const f = QM.validar(q).filter(k => k !== "tiempo");
    if (f.length) { el.innerHTML = `<div class="msg">${esc(t("sePrevMissing", { f: qmMsg(f) }))}</div>`; return; }
    if (W.aud) q.media = Object.assign({}, q.media, { aud: "__new" });
    const I = VQ.preparar(q, ctxOf()); W.I = I;
    const st = W.st = {};
    const draw = (o) => VQ.render(el, I, st, Object.assign({ focus: false }, o));
    draw({ interactive: true, onAnswer: r => { const res = VQ.corregir(I, r); draw({ reveal: true, resp: r, res }); } });
  }
  /* ---------- imagen, flashcard y audio ---------- */
  async function pickImg() {
    W.q = readForm(); const q = W.q, m = Object.assign({}, q.media || {}), key = wordOf(q), shown = imgOfQ(q);
    const lw = q.palabra || {}, words = q.tipo === "auto" ? ["es", "et", "en", "ru"].map(l => ({ l, w: lw[l] || "" })) : key ? [{ l: q.idioma || head().idioma || "es", w: key }] : [];
    const act = await V.pickImg({ words, label: key || q.texto || t("questionWord"), cand: key ? V.imgsByKey(key) : [], img: m.img || "", imgM: !!m.imgM, auto: q.tipo === "auto", cur: shown });
    if (!act || !W) return;
    if (act.frame) { await V.reframeImg(m.img || shown); return renderWin(); }
    if (act.del) { await V.deleteImgs([m.img || shown]); if (!W) return; W.q = readForm(); const m2 = Object.assign({}, W.q.media || {}); if (!V.imgs()[m2.img]) { delete m2.img; } W.q.media = m2; return renderWin(); }
    let img = act.img;
    if (act.upload) { const ids = await V.uploadFlow(act.upload, { forName: key || t("questionWord"), words: act.words }); if (!ids || !ids.length || !W) return; img = ids[0]; }
    if (act.auto) { delete m.img; delete m.imgM; }
    else if (!img) { delete m.img; if (q.tipo === "auto") m.imgM = true; else delete m.imgM; }
    else { m.img = img; m.imgM = true; }
    W.q.media = m; renderWin();
  }
  /* 3A-0: imagen de una respuesta (Elegir, Intrusa) o de un lado de una pareja (Relaciona): la ventana de imagen de siempre */
  async function pickOptImg(b) {
    const side = b.dataset.side, box = side ? b.closest(".swpair") : b.closest(".swblk"); if (!box) return;
    const attr = side ? "i" + side : "img", cur = box.dataset[attr] || "", inp2 = side ? box.querySelector(side === "a" ? "[data-pa]" : "[data-pb]") : box.querySelector("input");
    const key = (inp2 && inp2.value.trim()) || "";
    const act = await V.pickImg({ words: key ? [{ l: "", w: key }] : [], label: key || t("seOptImg"), cand: key ? V.imgsByKey(key) : [], img: cur, imgM: !!cur, auto: false, cur });
    if (!act || !W || !box.isConnected) return;
    if (act.frame) { await V.reframeImg(cur); return renderWin(); }
    let img = act.img;
    if (act.del) { await V.deleteImgs([cur]); img = ""; }
    if (act.upload) { const ids = await V.uploadFlow(act.upload, { forName: key || t("questionWord"), words: act.words }); if (!ids || !ids.length || !W) return; img = ids[0]; }
    if (act.auto) img = "";
    if (!box.isConnected) return;
    box.dataset[attr] = img || ""; W.q = readForm(); renderWin();
  }
  async function pickFc() {
    W.q = readForm(); const rows = window.VL ? VL.setRows() : []; if (!rows.length) return toast(t("seNoFlash"), true);
    let setId = LSget("seFcSet", ""); if (!rows.some(r => r.id === setId)) setId = rows[0].id;
    const words = async id => (await VL.wordCards([id])) || [];
    let W0 = await words(setId);
    const list = (L, q2) => L.filter(w => !q2 || norm((w.art || "") + " " + w.es + " " + (w.et || "")).includes(q2)).slice(0, 200).map((w, i) => `<button class="fcpick" data-fw="${i}">${w.img ? `<img data-img="${esc(w.img)}" alt="">` : "<span>🃏</span>"}<b>${esc((w.art ? w.art + " " : "") + w.es)}</b><small>${esc(w.et || w.en || "")}</small></button>`).join("") || `<p class="muted">${esc(t("noMatches"))}</p>`;
    const r = await openModal(`<h2>🃏 ${esc(t("seFromFc"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("seFcH"))}</p>
      <select class="field w" id="fpS">${rows.map(x => `<option value="${esc(x.id)}"${x.id === setId ? " selected" : ""}>${esc(x.name)}${x.path ? " · " + esc(x.path) : ""}</option>`).join("")}</select>
      <input class="field w" id="fpQ" type="search" placeholder="${esc(t("vlSearchPh"))}" style="margin-top:6px"><div class="fcpicks" id="fpL">${list(W0, "")}</div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { wide: true, onOpen: (m, done) => { V.hydrate(m); const L = m.querySelector("#fpL"), Q = m.querySelector("#fpQ");
        const redraw = () => { L.innerHTML = list(W0, norm(Q.value)); V.hydrate(L); };
        m.querySelector("#fpS").onchange = async e => { setId = e.target.value; LSset("seFcSet", setId); W0 = await words(setId); redraw(); };
        Q.oninput = redraw; L.addEventListener("click", e => { const b = e.target.closest("[data-fw]"); if (!b) return; const vis = W0.filter(w => !norm(Q.value) || norm((w.art || "") + " " + w.es + " " + (w.et || "")).includes(norm(Q.value))); done(vis[+b.dataset.fw]); }); } });
    if (!r || !W) return;
    const q = W.q, word = ((r.art ? r.art + " " : "") + r.es).trim(), m = Object.assign({}, q.media || {});
    m.fc = { set: setId, ficha: word }; if (r.img) { m.img = r.img; m.imgM = true; }
    if (q.tipo === "auto") q.palabra = Object.assign({}, q.palabra || {}, { es: r.es, art: r.art || "", et: r.et || (q.palabra || {}).et, en: r.en || (q.palabra || {}).en, ru: r.ru || (q.palabra || {}).ru });
    else if (q.tipo === "traduce") { if (!q.texto) q.texto = word; if (!(q.correcta || []).length && r.et) q.correcta = [r.et]; }
    else if (["elegir", "elegir_audio"].includes(q.tipo)) { if (!(q.correcta || []).length) q.correcta = [word]; if (q.tipo === "elegir_audio" && !m.aud) m.aud = "tts"; }
    else if (q.tipo === "intrusa") { if (!(q.correcta || []).length) q.correcta = [word]; }
    else if (q.tipo === "escribe") { if (!(q.correcta || []).length && !(q.contiene || []).length) q.correcta = [word]; }
    else if (q.tipo === "relaciona") { const P2 = (q.pares || []).filter(p => p.a || p.b || p.ia || p.ib); P2.push({ a: word, b: r.et || r.en || "" }); q.pares = P2; W.np = Math.max(W.np, Math.min(6, P2.length)); }
    else if (q.tipo === "ahorcado" || q.tipo === "anagrama") { if (!q.texto) q.texto = r.es; if (!q.pista && r.et) q.pista = r.et; }
    else if (!q.texto) q.texto = ["letras", "ahorcado"].includes(q.tipo) ? r.es : word;
    q.media = m; W.q = QM.normalizar(q); renderWin();
  }
  async function recStart(slot) {
    W.q = readForm(); W.recSlot = slot == null ? null : slot;                       // b5 (H7): slot = nº de la respuesta (si no, el audio de la pregunta)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return toast(t("seRecNo"), true);
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { console.error(e); return toast(t("seRecDenied"), true); }
    if (!W) { stream.getTracks().forEach(x => x.stop()); return; }
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"].find(x => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x)) || "";
    let mr; try { mr = new MediaRecorder(stream, Object.assign({ audioBitsPerSecond: 32000 }, mime ? { mimeType: mime } : {})); } catch (e) { mr = new MediaRecorder(stream); }
    const chunks = [], t0 = Date.now(), Wc = W;
    mr.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
    mr.onstop = () => {
      stream.getTracks().forEach(x => x.stop()); clearInterval(Wc.rec && Wc.rec.tick); clearTimeout(Wc.rec && Wc.rec.tmr);
      const blob = new Blob(chunks, { type: mr.mimeType || mime || "audio/webm" }), dur = Math.min(MAXREC, (Date.now() - t0) / 1000);
      const fr = new FileReader(); fr.onload = () => { if (W !== Wc) return; W.rec = null; const a = blob.size ? { data: fr.result, dur: Math.round(dur * 10) / 10, mime: blob.type, size: blob.size } : null;
        if (W.recSlot != null) { const i = W.recSlot; W.recSlot = null; if (a) setBAud(i, a); else renderWin(); return; }
        if (a) W.aud = a; W.q = readForm(); renderWin(); }; fr.readAsDataURL(blob);
    };
    W.rec = { mr, t0, tick: setInterval(() => { const e = $("swRecT"); if (e) { const s = Math.floor((Date.now() - t0) / 1000); e.textContent = "0:" + String(s).padStart(2, "0"); } }, 250), tmr: setTimeout(() => recStop(), MAXREC * 1000) };
    mr.start(250); renderWin();
  }
  /* b5 (H7): el audio de una respuesta queda en W.baud con un id provisional («tmp…»); al guardar se sube en la misma escritura que la pregunta */
  function setBAud(i, a) { W.baud = W.baud || {}; const key = "tmp" + rid(); W.baud[key] = a; const blk = $("seWin").querySelectorAll("[data-blk]")[i]; if (blk) blk.dataset.aud = key; W.q = readForm(); renderWin(); }
  function pickBAud(i) {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = "audio/*";
    inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; if (f.size > 400 * 1024) return toast(t("b5BUpBig"), true);
      const fr = new FileReader(); fr.onload = () => { const au = new Audio(fr.result); const go = d => { if (d > MAXREC + .5) return toast(t("b5BUpLong", { n: MAXREC }), true); setBAud(i, { data: fr.result, dur: Math.round((d || 0) * 10) / 10, mime: f.type, size: f.size }); };
        au.onloadedmetadata = () => go(au.duration); au.onerror = () => go(0); }; fr.readAsDataURL(f); };
    inp.click();
  }
  function recStop() { if (W && W.rec && W.rec.mr.state !== "inactive") try { W.rec.mr.stop(); } catch (e) {} }

  /* ---------- guardar la pregunta ----------
     v0.37.1 (AUD-023): la ventana NO se cierra hasta que se ha guardado. Si falla, se queda abierta con todo lo escrito, el botón activo y
     «No se ha guardado: inténtalo otra vez»; la lista vuelve a como estaba. Reintentar no duplica: la pregunta nueva conserva su id (W.nid)
     y el audio grabado el suyo (W.audId). El audio va en la MISMA escritura que la pregunta: o se guardan los dos o ninguno. */
  async function saveWin(andNew, goTo, copia) {
    if (!W || !S || W.saving) return;
    if (W.rec) recStop();
    const q = readForm(), f = QM.validar(q);
    if (W.audMode === "rec" && !W.aud && !(q.media && q.media.aud && q.media.aud !== "tts")) f.push("audio");
    const er = $("swErr");
    if (f.length) { if (er) er.textContent = "⚠ " + t("seMissing", { f: qmMsg([...new Set(f)]) }); return; }
    const box = $("seWin"), btns = [...box.querySelectorAll('[data-w="save"], [data-w="saveadd"], [data-w="dup"]')], Wc = W;
    const busy = v => { btns.forEach(b => { b.disabled = v; }); if (Wc) Wc.saving = v; };
    busy(true); if (er) er.textContent = "";
    let ok = false, qid = null, audId = null, audData = null;
    try {
      const abs = {};
      if (W.audMode === "rec" && W.aud) { const a = V.audUp(W.aud, W.audId); W.audId = audId = a.id; audData = W.aud.data; Object.assign(abs, a.up); q.media = Object.assign({}, q.media, { aud: a.id }); }
      ["auds_c", "auds_i"].forEach(k => { if (q[k]) q[k] = q[k].map(x => { if (x && /^tmp/.test(x) && W.baud && W.baud[x]) { const a = V.audUp(W.baud[x], W.bIds && W.bIds[x]); (W.bIds = W.bIds || {})[x] = a.id; Object.assign(abs, a.up); return a.id; } return x && /^tmp/.test(x) ? "" : x; }); });      // b5 (H7): suben con la pregunta
      if (q.tipo === "auto" && !(q.media && q.media.imgM)) { const a = autoImgOf(q), m = Object.assign({}, q.media); if (a) m.img = a; else delete m.img; q.media = m; }      // 🎲: la automática se guarda (como en el editor antiguo)
      const isNew = !W.qid, extra = {}, sn = snap();
      qid = W.qid || W.nid || (W.nid = newId());
      if (isNew) { q.pos = S.order.length; S.order.push(qid); } else q.pos = S.qs[qid] ? S.qs[qid].pos : S.order.indexOf(qid);
      { const a = S.qs[qid]; if (a && ["texto", "expl"].some(c => a[c] !== q[c] && QM.TRAD_L.some(l => q[c + "_" + l] && q[c + "_" + l] === a[c + "_" + l]))) toast("🌐 " + t("frRevisa")); }      // 15E
      S.qs[qid] = q;
      if (q.tipo === "clasifica") { const g0 = head().grupos || [], g = [...g0]; [...(W.newGs || []), q.grupo].filter(Boolean).forEach(x => { if (!g.some(y => norm(y) === norm(x))) g.push(x); }); if (g.length !== g0.length) extra.grupos = g; }
      ok = await write({ [qid]: q }, extra, { snap: sn, abs, quiet: true });
    } catch (e) { console.error(e); ok = false; }
    if (!ok) {                                                                   // se queda abierta, con lo escrito y el botón activo
      if (W === Wc) { busy(false); const e2 = $("swErr"); if (e2) e2.textContent = "⚠ " + t("seNotSaved"); }
      return;
    }
    if (audId && audData && V.audKeep) V.audKeep(audId, audData);
    if (V.audKeep && Wc && Wc.bIds) Object.entries(Wc.bIds).forEach(([k, id]) => { if (Wc.baud && Wc.baud[k]) V.audKeep(id, Wc.baud[k].data); });
    const tipo = q.tipo; if (W === Wc) closeWinNow();
    renderList();
    if (copia) { const nid = S && S.qs[qid] ? await dup(qid) : null; if (nid && S && S.qs[nid] && !W) openWin(nid); return; }      // v0.42-b1.2: ⧉ guarda y abre la copia
    if (goTo && S && S.qs[goTo]) { openWin(goTo); toast("✔ " + t("savedOk")); }       // b7: ‹ › guarda y pasa
    else if (andNew) openWin(null, tipo);
    else { const r = document.querySelector(`#seList [data-qid="${CSS.escape(qid)}"]`); if (r) { r.classList.add("s14hi"); try { r.scrollIntoView({ block: "nearest" }); } catch (e) {} setTimeout(() => r.classList.remove("s14hi"), 1600); } }
  }

  /* ===================== arranque ===================== */
  function wire() {
    const el = $("pSetEd"); if (!el || el.dataset.wired) return; el.dataset.wired = "1";
    el.addEventListener("click", onClick);
    el.addEventListener("change", e => { if (e.target.id === "seAll") { qList().forEach(x => e.target.checked ? S.sel.add(x.id) : S.sel.delete(x.id)); renderList(); } });
    wireImp(el); wireDrag(el);
  }
  wire();
  const draftAud = id => id === "__new" && W && W.aud ? W.aud.data : W && W.baud && W.baud[id] ? W.baud[id].data : null;
  return { nuevoEd, open, close, leave, cur, onHead, openWin, closeWin: () => closeWin(), renderList, draftAud, _print: (qs, g) => V.printCards(qs, g), isOpen: () => !!S, win: () => !!W, navWin, relang: () => { if (!S) return; if (W) try { W.q = readForm(); } catch (e) {} render(); if (W) renderWin(); }, _st: () => ({ S, W }) };
};
