/* VD Manager · 🗺 Historia: editor del profesor (12A; etapas libres, 📜 Teoría, flechas y conversión, 18A).
   Historias por curso → mundos (temas) → ETAPAS (las que se quieran, en orden o libres) → pasos: lecciones con preguntas de 15 tipos y nivel N1–N4, lecturas, escuchas, vídeos, pausas de juego,
   flashcards, cofres, 🏁 pruebas, 👹 jefes y 📜 teoría. En pantalla se llaman Mundo → Etapa → Subetapa → Base (fase17-historia.md §19.1).
   ⚡ Generar Vocabulario desde sets de la Biblioteca · ⬆ JSON (historia o mundo) + 🤖 instrucciones para ChatGPT · ▶ Vista previa del alumno.
   El núcleo (tipos, niveles, conversión, apertura, JSON) está en js/story-core.js; lo que se ve igual que en el alumno, en js/story-vista.js; las lecciones, en js/story-lesson.js. */
window.VDStory = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, openMenu, rid, norm, copyText } = V;
  const C = window.VDStoryCore, VI = window.VDStoryVista(V), vals = C.vals, P = p => `teachers/${V.user.uid}/${p}`;
  if (window.VDLesson) VDLesson.setT(V.t, () => V.lang ? V.lang() : "es");
  const clone = o => JSON.parse(JSON.stringify(o == null ? null : o));
  const S = { st: {}, w: {}, offs: [], offW: null, view: "list", sid: "", wid: "", et: "", W: null, timer: null, pv: { w: "", s: "" }, mig: {} };
  const ICONS = ["🏝", "🏠", "🏫", "👪", "🍎", "🌦", "✈️", "🛒", "🍽", "🏥", "⚽", "🎮", "🌎", "🇪🇸", "🇪🇪", "🧑‍🤝‍🧑", "🐾", "🎉", "🚌", "🏖", "📺", "🎵", "🌋", "🏰"];
  const COLS = ["#4d96ff", "#f4a261", "#e63946", "#2ec4b6", "#9b5de5", "#ffd166", "#e76f51", "#06d6a0", "#ef476f", "#118ab2"];
  const CURSOS = ["5", "6", "7", "8", "9"];
  const qn = k => t("syQ_" + k), kn = k => t("syK_" + k), en = (w, e) => VI.etName(w, e);
  const pasos = w => C.nodos(w), etDe = id => S.W && S.W.et.find(e => e.nodes.some(n => n.id === id));
  const lvTag = (n, auto) => `<span class="sylv l${n}" title="${esc(t(auto ? "syLvAuto" : "syLvMan"))}">N${n}${auto ? "" : "✎"}</span>`;

  /* ======================= datos ======================= */
  function teacherOn() {
    teacherOff();
    S.offs.push(B.on(P("story/s"), v => { S.st = v || {}; if (S.sid && !S.st[S.sid]) { S.sid = ""; S.view = "list"; } convierteTodo(); live(); }));
    if (S.sid) watchWorlds(S.sid);
    if (ST) ST.on();
  }
  function teacherOff() { S.offs.forEach(f => { try { f(); } catch (e) {} }); S.offs = []; if (S.offW) { try { S.offW(); } catch (e) {} S.offW = null; } S.st = {}; S.w = {}; S.mig = {}; if (ST) ST.off(); }
  function watchWorlds(sid) {
    if (S.offW) { try { S.offW(); } catch (e) {} }
    S.w = {}; const a = B.on(P("story/w2/" + sid), v => { S.w = v || {}; live(); }), b = B.on(P("story/bki/" + sid), v => { S.bk = v || {}; }); S.bk = {}; S.offW = () => { a(); b(); };
  }
  /* ---------- conversión al formato por etapas (18A, §18.4) ----------
     Sola, la primera vez que se abre 🗺 Historia. Una Historia cada vez y de golpe: story/w2 y la marca fmt van en la misma escritura. story/w no se toca. Lo que no cuadra se queda como estaba y se avisa.
     Una copia hecha con la web anterior DESPUÉS de convertir trae fmt: 2 y los mundos en el sitio viejo: también se convierte (createdAt posterior a mig). */
  const vieja = s => !!s && (s.fmt !== 2 || (s.createdAt || 0) > (s.mig || 0));
  let migra = null;
  function convierteTodo() {
    if (migra || !isOn()) return; const L = Object.keys(S.st).filter(id => vieja(S.st[id]) && !S.mig[id]); if (!L.length) return;
    migra = (async () => { for (const sid of L) { S.mig[sid] = "va"; try { S.mig[sid] = await convierteUna(sid); } catch (e) { console.error("conversión", sid, e); S.mig[sid] = "mal"; } } })().finally(() => { migra = null; const n = L.filter(id => S.mig[id] === "mal").length; if (n) toast(t("syMigBad", { n }), true); live(); });
  }
  async function convierteUna(sid) {
    const raw = await B.get(P("story/w/" + sid)) || {}, R = C.convierte(raw); if (R.mal.length) { console.error("conversión: no cuadra", sid, R.mal); return "mal"; }
    const s = await B.get(P("story/s/" + sid)); if (!s || !vieja(s)) return "ok";                                       // otro dispositivo se ha adelantado: no se pisa lo suyo
    if (s.fmt === 2 && Object.keys(await B.get(P("story/w2/" + sid)) || {}).length) { await B.update(P("story/s/" + sid), { mig: B.now() }); return "ok"; }                  // ya tenía los suyos: solo se apunta
    const now = B.now(), up = {}; Object.entries(R.W).forEach(([id, w]) => { if (R.copias.includes(id)) w.updatedAt = now; up[P(`story/w2/${sid}/${id}`)] = clone(w); });
    up[P(`story/s/${sid}/fmt`)] = 2; up[P(`story/s/${sid}/mig`)] = now; await B.update("", up); return "ok";
  }
  const isOn = () => V.MAIN && V.MAIN() === "story" && $("pStory");
  const ST = window.VDStoryStats ? window.VDStoryStats(V, { S, C, VI, qText: q => qText(q), go: (v, x) => go(v, x), rerender: () => { if (isOn() && S.view !== "world" && S.view !== "preview") render(); } }) : null;
  let mueve = false;                                                                       // mientras se arrastra una fila no se repinta
  function live() { if (!isOn() || mueve) return; if (S.view === "world" && S.W) return; render(); }           // mientras se edita un mundo no se repinta desde fuera
  const nMundos = s => s.id === S.sid ? Object.keys(S.w).length : vals(s.order).length;
  const stories = () => ORD.sort("st", Object.entries(S.st).map(([id, s]) => ({ id, ...s })), s => ({ n: s.name, c: nMundos(s), cr: ORD.nace(s.id, s), up: s.updatedAt, cur: s.curso }));      // «Ordenar por» (js/orden.js)
  ORD.def("st", () => { if (S.view === "list") render(); });
  function worldIds(sid) {
    const s = S.st[sid] || {}, ids = Object.keys(S.w), ord = vals(s.order).filter(id => S.w[id]);
    return [...ord, ...ids.filter(id => !ord.includes(id)).sort((a, b) => (S.w[a].createdAt || 0) - (S.w[b].createdAt || 0))];
  }
  const escDe = () => ESC.de(S.st[S.sid] || {}, worldsOf(S.sid));                                                   // v0.44-b6.1: el escenario sale solo
  const worldsOf = sid => worldIds(sid).map(id => ({ id, ...C.normWorld(S.w[id], id) }));
  async function saveStory(sid, patch) { await B.update(P("story/s/" + sid), Object.assign({}, patch, { updatedAt: B.now() })); }
  function saveW(now) {
    if (!S.W || !S.sid || !S.wid) return Promise.resolve();
    clearTimeout(S.timer);
    const go = () => { const w = clone(C.normWorld(S.W, S.wid)), sin = x => JSON.stringify(Object.assign({}, x, { updatedAt: 0 })), otro = !S.w[S.wid] || sin(clone(C.normWorld(S.w[S.wid], S.wid))) !== sin(w); w.updatedAt = B.now(); S.w[S.wid] = w;
      if (otro) B.update(P("story/s/" + S.sid), { updatedAt: w.updatedAt }).catch(e => console.warn("historia", e));                                                             // «Por última modificación»: cuenta también lo que se cambia en sus etapas
      return B.set(P(`story/w2/${S.sid}/${S.wid}`), w).catch(e => { console.error(e); toast(t("saveError"), true); }); };
    if (now) return go();
    S.timer = setTimeout(go, 500); return Promise.resolve();
  }
  async function newWorldRec(sid, w) {
    const id = rid(), now = B.now(), o = clone(C.normWorld(w, id)); o.createdAt = o.updatedAt = now;
    await B.set(P(`story/w2/${sid}/${id}`), o);
    const ws = sid === S.sid ? S.w : await B.get(P("story/w2/" + sid)) || {}, ord = vals((S.st[sid] || {}).order).filter(x => x !== id && ws[x]);
    Object.keys(ws).filter(x => x !== id && !ord.includes(x)).sort((a, b) => (ws[a].createdAt || 0) - (ws[b].createdAt || 0)).forEach(x => ord.push(x)); ord.push(id);
    await saveStory(sid, { order: ord }); if (S.st[sid]) S.st[sid].order = ord; if (sid === S.sid) S.w[id] = o; return id;
  }

  /* ======================= pintar ======================= */
  function render() {
    const el = $("pStory"); if (!el) return; convierteTodo();
    if (S.view === "world" && S.W) return renderWorld(el);
    if (S.view === "preview" && S.st[S.sid]) return renderPreview(el);
    if (S.view === "story" && S.st[S.sid]) return renderStory(el);
    if (S.view === "stats" && S.st[S.sid] && ST) return ST.render(el);
    S.view = "list"; renderList(el);
  }
  function go(view, extra) { if (S.view === "world" && view !== "world") { saveW(true); S.W = null; } Object.assign(S, { view }, extra || {}); render(); window.scrollTo(0, 0); }

  /* ---------- ‹ › entre historias, mundos y pasos (js/nav.js) · mover con ⋮⋮ o Alt+↑/↓ ---------- */
  NAV.def("st", { hay: id => !!S.st[id], nombre: id => (S.st[id] || {}).name || "", ids: () => stories().map(s => s.id), abrir: id => { openStory(id); } });
  NAV.def("stw", { hay: id => !!S.w[id], nombre: id => (S.w[id] || {}).name || "", ids: () => worldIds(S.sid), abrir: id => { saveW(true); openWorld(id); } });
  NAV.def("stn", { hay: id => !!etDe(id), nombre: id => { const e = etDe(id), n = e && e.nodes.find(x => x.id === id); return n ? VI.nomPaso(n) : ""; }, ids: id => { const e = etDe(id); return e ? e.nodes.map(n => n.id) : []; }, abrir: id => { editNode(id); } });
  /* filas de caja con data-{at}=id. pon(ids) guarda el orden nuevo y repinta */
  function ordenable(caja, at, pon) {
    const ids = () => [...caja.children].map(x => x.dataset[at]).filter(Boolean), sel = id => `#pStory [data-${at}="${CSS.escape(id)}"]`;
    caja.addEventListener("pointerdown", e => { const h = e.target.closest("[data-qdrag]"), fila = h && h.closest(`[data-${at}]`); if (!fila || fila.parentNode !== caja || h.dataset.qdrag !== at) return; const id = fila.dataset[at], antes = ids().join(), y0 = fila.getBoundingClientRect().top; mueve = true; caja.classList.add("symueve"); window.scrollBy(0, fila.getBoundingClientRect().top - y0);      // la etapa desplegada se pliega mientras se arrastra: la fila sigue bajo el dedo
      NAV.arrastra(e, { caja, fila, sel: `[data-${at}]`, fin: () => { mueve = false; caja.classList.remove("symueve"); const L = ids(); const ver = () => { const f = document.querySelector(sel(id)); if (f) f.scrollIntoView({ block: "nearest" }); }; if (L.join() === antes) { live(); return ver(); } pon(L); ver(); NAV.brilla(sel(id)); } }); });
    caja.addEventListener("keydown", e => { if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return; const fila = e.target.closest(`[data-${at}]`); if (!fila || fila.parentNode !== caja) return; e.preventDefault(); e.stopPropagation(); unPaso(ids(), fila.dataset[at], e.key === "ArrowUp" ? -1 : 1, at, pon); });
  }
  function unPaso(L, id, d, at, pon) { const i = L.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; pon(L); const f = `#pStory [data-${at}="${CSS.escape(id)}"]`; NAV.brilla(f); const b = document.querySelector(`${f} [data-mv="${d}"]:not([disabled])`) || document.querySelector(`${f} [data-mv]:not([disabled])`); if (b) b.focus({ preventScroll: true }); }
  const asa = at => `<span class="sedrag" data-qdrag="${at}" title="${esc(t("seDrag"))}">⋮⋮</span>`;
  const quita = msg => confirmBox(msg, t("nvSi"), true, t("nvNoB"));
  /* deberes todavía abiertos de un mundo (o de una de sus etapas) */
  async function deberesDe(wid, eid) { try { const H = await B.get(PUB(S.sid + "/hw")) || {}, now = B.now(); return Object.values(H).filter(h => h && h.w === wid && (!eid || h.sub === eid) && (h.dueAt || 0) > now).length; } catch (e) { return 0; } }

  /* ---------- lista de historias ---------- */
  function renderList(el) {
    const L = stories(); NAV.orden("st", L.map(s => s.id));
    el.innerHTML = `<div class="row"><h2 class="tsec" style="margin:0">🗺 ${esc(t("stTitle"))}</h2><span class="sp"></span>
        <button class="btn small" id="syGpt">🤖 ${esc(t("vdGptBtn"))}</button><button class="btn small" id="syImp">⬆ ${esc(t("import"))}</button><button class="btn acc" id="syNew">➕ ${esc(t("syNewStory"))}</button></div>
      <p class="muted" style="margin-top:4px">${esc(t("syHelp"))}</p>${L.length > 1 ? `<div class="row" style="margin:0 0 8px"><span class="sp"></span>${ORD.html("st")}</div>` : ""}
      <div class="sylist">${L.map(s => { const n = nMundos(s);
        return `<div class="sycard"><div class="syico" data-open="${s.id}">${(k => VI.enE(k) ? ESC.img(`esc/${k}/camino-v.webp`, "", "", "") + ESC.img(ESC.mon(k, Object.keys(ESC.L[k].sitios)[0]), "", "symon", "") : PORTADA.html(s.name || "", s.id, "🗺"))(ESC.de(s, []))}</div><div class="syinfo"><b data-open="${s.id}">${esc(s.name || "—")}</b>
          <small>${s.curso ? esc(t("syCursoN", { n: s.curso })) + " · " : ""}${esc(t("syNWorlds", { n }))} · ${esc(groupNames(s) || t("syNoGroups"))}${S.mig[s.id] === "mal" ? ` · <span class="sywarn">⚠ ${esc(t("syMigOld"))}</span>` : ""}</small></div>
          <div class="syacts"><button class="btn small" data-open="${s.id}">✏ ${esc(t("edit"))}</button><button class="btn small" data-pv="${s.id}">▶ ${esc(t("syPreview"))}</button><button class="btn small icon" data-smenu="${s.id}" aria-label="${esc(t("nv_more"))}">⋯</button></div></div>`; }).join("")
        || `<div class="syempty"><p>${esc(t("syEmpty"))}</p></div>`}</div>`;
    el.querySelectorAll("[data-open]").forEach(b => b.onclick = () => openStory(b.dataset.open));
    el.querySelectorAll("[data-pv]").forEach(b => b.onclick = () => { openStory(b.dataset.pv, true); });
    el.querySelectorAll("[data-smenu]").forEach(b => b.onclick = e => { e.stopPropagation(); storyMenu(b, b.dataset.smenu); });
    $("syNew").onclick = () => newStory(); $("syImp").onclick = () => importModal(); $("syGpt").onclick = () => gptHelp();
  }
  const groupNames = s => { const G = V.groups ? V.groups() : []; return Object.keys(s.groups || {}).map(id => (G.find(g => g.id === id) || {}).name).filter(Boolean).join(", "); };
  function openStory(sid, preview) {
    if (S.sid !== sid) { S.sid = sid; watchWorlds(sid); }
    S.pv = { w: "", s: "" }; go(preview ? "preview" : "story");
  }
  function storyMenu(anchor, sid) {
    const s = S.st[sid]; if (!s) return;
    openMenu(anchor, [
      { label: "✏ " + t("edit"), run: () => openStory(sid) }, { label: "⚙ " + t("sySettings"), run: () => settingsModal(sid) },
      { label: "▶ " + t("syPreview"), run: () => openStory(sid, true) },
      { label: "⧉ " + t("duplicate"), run: () => dupStory(sid) }, { label: "💾 " + t("syExport"), run: () => exportStory(sid) }, ...(vieja(s) ? [] : [{ label: "🔁 " + t("syAct"), run: () => { if (S.sid !== sid) openStory(sid); ACT.abre(sid, null); } }]),
      ...(s.pub ? [{ label: "📤 " + t("syRepub"), run: () => publish(sid) }, { label: "⛔ " + t("syUnpub"), run: () => unpublish(sid) }] : [{ label: "📤 " + t("syPublish"), run: () => publish(sid) }]),
      { label: "🗑 " + t("delete"), bad: true, run: () => delStory(sid) }]);
  }
  async function newStory() {
    const r = await openModal(`<h2>➕ ${esc(t("syNewStory"))}</h2>
      <label class="lbl">${esc(t("syCurso"))}</label><div class="row" id="nsC">${CURSOS.map(c => `<button class="tgl${c === "7" ? " on" : ""}" data-c="${c}">${esc(t("syCursoN", { n: c }))}</button>`).join("")}<button class="tgl" data-c="">${esc(t("syOther"))}</button></div>
      <label class="lbl">${esc(t("name"))}</label><input class="field w" id="nsN" maxlength="80" value="${esc(t("syStoryDef", { n: "7" }))}">
      <label class="row" style="margin-top:10px"><input type="checkbox" id="nsT" checked> ${esc(t("syTemas"))}</label>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="nsOk">${esc(t("create"))}</button></div>`,
      { onOpen: (m, done) => {
        let cur = "7";
        m.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { const old = t("syStoryDef", { n: cur }); cur = b.dataset.c; m.querySelectorAll("[data-c]").forEach(x => x.classList.toggle("on", x === b));
          const n = m.querySelector("#nsN"); if (!n.value.trim() || n.value === old) n.value = cur ? t("syStoryDef", { n: cur }) : ""; });
        m.querySelector("#nsOk").onclick = () => done({ curso: cur, name: m.querySelector("#nsN").value.trim() || t("syStoryDef", { n: cur || "?" }), temas: m.querySelector("#nsT").checked }); } });
    if (!r) return;
    const sid = rid(), now = B.now();
    await B.set(P("story/s/" + sid), { name: r.name.slice(0, 80), curso: r.curso, groups: {}, cfg: C.CFG0(), order: [], createdAt: now, updatedAt: now, fmt: 2, mig: now });
    S.st[sid] = { name: r.name, curso: r.curso, order: [], createdAt: now, fmt: 2, mig: now }; S.sid = sid; watchWorlds(sid);
    if (r.temas) await addTemas(sid);
    toast("✔ " + r.name); go("story");
  }
  async function addTemas(sid) { for (const [name, ico, col] of C.TEMAS) await newWorldRec(sid, { fmt: 2, name, ico, col, et: C.plantilla("curr") }); }
  async function dupStory(sid) {
    const s = clone(S.st[sid]), ws = await B.get(P("story/w2/" + sid)) || {}, nid = rid(), now = B.now(), map = {};
    const nw = {}; Object.keys(ws).forEach(id => { const k = rid(); map[id] = k; nw[k] = Object.assign(C.newIds(ws[id], id), { createdAt: ws[id].createdAt || now, updatedAt: now }); });
    s.name = (s.name || "") + " (" + t("copyOf") + ")"; s.order = vals(s.order).map(id => map[id]).filter(Boolean); s.createdAt = s.updatedAt = now; s.fmt = 2; s.mig = now; delete s.pub; delete s.pubAt;      // la copia no está publicada
    await B.set(P("story/w2/" + nid), nw); await B.set(P("story/s/" + nid), s); toast("⧉ " + s.name);
  }
  async function delStory(sid) {
    const s = S.st[sid]; if (!s) return;
    if (!await quita(t("syDelStoryQ", { name: s.name || "" }))) return;
    if (s.pub) await unpublish(sid, true);
    await B.remove(P("story/w2/" + sid)); await B.remove(P("story/w/" + sid)); await B.remove(P("story/s/" + sid)); await B.remove(P("story/bk/" + sid)); await B.remove(P("story/bki/" + sid));
    if (S.sid === sid) { S.sid = ""; S.view = "list"; } toast("🗑 " + (s.name || "")); render();
  }

  /* ---------- una historia: sus mundos ---------- */
  function renderStory(el) {
    const s = S.st[S.sid], W = worldsOf(S.sid), cfg = C.normCfg(s.cfg); NAV.orden("stw", W.map(w => w.id));
    if (vieja(s)) {                                                                                         // sin convertir: no se edita ni se publica (saldría vacía)
      const mal = S.mig[S.sid] === "mal"; el.innerHTML = `<div class="row"><button class="btn small" id="syBack">← ${esc(t("stTitle"))}</button>${NAV.html("st", S.sid)}<h2 style="margin:0">🗺 ${esc(s.name || "")}</h2></div>
        ${mal ? `<div class="symig"><span>⚠ ${esc(t("syMigBadH"))}</span><button class="btn small" id="syMig">↻ ${esc(t("syMigRetry"))}</button></div>` : `<p class="muted">⏳ ${esc(t("syMigGo"))}</p>`}`;
      $("syBack").onclick = () => go("list"); if ($("syMig")) $("syMig").onclick = () => { delete S.mig[S.sid]; convierteTodo(); render(); }; return;
    }
    el.innerHTML = `<div class="row"><button class="btn small" id="syBack">← ${esc(t("stTitle"))}</button>${NAV.html("st", S.sid)}<h2 style="margin:0">🗺 ${esc(s.name || "")}</h2><span class="sp"></span>
        <button class="btn small" id="sySet">⚙ ${esc(t("sySettings"))}</button><button class="btn small" id="syPv">▶ ${esc(t("syPreview"))}</button>
        ${s.pub && ST ? `<button class="btn small" id="syStats">📊 ${esc(t("sstTitle"))}${ST.unseen(S.sid) ? ` <b class="sstbadge" title="${esc(t("sstTRep"))}">📥 ${ST.unseen(S.sid)}</b>` : ""}</button>` : ""}<button class="btn small ${s.pub ? "" : "acc"}" id="syPub">${s.pub ? "🔄 " + esc(t("syRepub")) : "📤 " + esc(t("syPublish"))}</button><button class="btn small" id="syMore">⋯</button></div>
      <div class="sychips">${s.curso ? `<span class="chip">🎓 ${esc(t("syCursoN", { n: s.curso }))}</span>` : ""}<span class="chip">👥 ${esc(groupNames(s) || t("syNoGroups"))}</span>
        <span class="chip">❤ ${esc(livesTxt(cfg.lives))}</span><span class="chip">🔥 ${esc(streakTxt(cfg.streak))}</span><span class="chip">⭐ ${cfg.stars.join(" / ")} %</span>
        <span class="chip ${s.pub ? (pubStale(s) ? "warn" : "okc") : ""}">${s.pub ? (pubStale(s) ? "⚠ " + esc(t("syPubStale")) : "✔ " + esc(t("syPubOk", { d: new Date(s.pubAt).toLocaleString(V.locale ? V.locale() : undefined, { dateStyle: "medium", timeStyle: "short" }) }))) : "✏ " + esc(t("syNotPub"))}</span></div>
      ${s.pub ? openPanel(s, W) : ""}
      <div class="row" style="margin:12px 0 4px"><h3 style="margin:0">🏝 ${esc(t("syWorlds"))} (${W.length})</h3><span class="sp"></span>
        <button class="btn small" id="syWAct">🔁 ${esc(t("syAct"))}</button><button class="btn small" id="syWImp">⬆ ${esc(t("import"))}</button><button class="btn small" id="syWLib">⚡ ${esc(t("syFromSets"))}</button><button class="btn acc small" id="syWNew">➕ ${esc(t("syNewWorld"))}</button></div>
      <div class="sywlist" id="syWL">${W.map((w, i) => { const L = pasos(w), c = w.et.slice(0, 8).map(e => `<span title="${esc(en(w, e))}">${esc(e.ico)} ${e.nodes.length}</span>`).join("") + (w.et.length > 8 ? "<span>…</span>" : ""), lv = C.levels(L.flatMap(n => vals(n.items))), mal = L.filter(n => C.falla(w, n)).length;
        return `<div class="sywrow" data-wrow="${w.id}" style="--c:${w.col}">${asa("wrow")}<span class="sywn">${i + 1}</span><span class="sywico" data-wed="${w.id}">${esc(w.ico)}</span><div class="syinfo"><b data-wed="${w.id}">${esc(w.name)}</b><small class="sycnt">${c}<span class="sylvs">${lv.map((n, k) => n ? lvTag(k + 1, true).replace("</span>", ` ${n}</span>`) : "").join("")}</span>${mal ? `<span class="sywarn" title="${esc(t("syFallaH"))}">⚠ ${esc(t("syFallaN", { n: mal }))}</span>` : ""}</small></div>
          <div class="syacts"><button class="btn icon small" data-mv="-1" data-wup="${i}" ${i ? "" : "disabled"} title="↑" aria-label="↑">↑</button><button class="btn icon small" data-mv="1" data-wdn="${i}" ${i < W.length - 1 ? "" : "disabled"} title="↓" aria-label="↓">↓</button>
          <button class="btn small" data-wed="${w.id}" aria-label="${esc(t("edit"))}">✏</button><button class="btn small" data-wmenu="${w.id}">⋯</button></div></div>`; }).join("")
        || `<div class="syempty"><p>${esc(t("syNoWorlds"))}</p><button class="btn acc" id="syTemas">🏫 ${esc(t("syTemasBtn"))}</button></div>`}</div>`;
    $("syBack").onclick = () => go("list"); $("sySet").onclick = () => settingsModal(S.sid); $("syPub").onclick = () => publish(S.sid);
    el.querySelectorAll("[data-og]").forEach(b => b.onclick = () => toggleOpen(S.sid, b.dataset.og, b.dataset.ow, b.classList.contains("on")));
    el.querySelectorAll("[data-oall]").forEach(b => b.onclick = () => openAll(S.sid, b.dataset.oall, W)); $("syPv").onclick = () => { S.pv = { w: "", s: "" }; go("preview"); };
    $("syMore").onclick = e => { e.stopPropagation(); storyMenu($("syMore"), S.sid); };
    if ($("syStats")) $("syStats").onclick = () => ST.open(S.sid);
    $("syWNew").onclick = () => newWorld(); $("syWImp").onclick = () => importModal(); $("syWAct").onclick = () => ACT.abre(S.sid, null); $("syWLib").onclick = () => fromSetsModal(null);
    if ($("syTemas")) $("syTemas").onclick = async () => { await addTemas(S.sid); toast("🏫 " + t("syTemasOk")); };
    el.querySelectorAll("[data-wed]").forEach(b => b.onclick = () => openWorld(b.dataset.wed));
    el.querySelectorAll("[data-wmenu]").forEach(b => b.onclick = e => { e.stopPropagation(); worldMenu(b, b.dataset.wmenu); });
    const pon = ids => { S.st[S.sid].order = ids; saveStory(S.sid, { order: ids }).catch(e => { console.error(e); toast(t("saveError"), true); }); render(); };
    ordenable($("syWL"), "wrow", pon);
    el.querySelectorAll("[data-wup]").forEach(b => b.onclick = () => unPaso(worldIds(S.sid), W[+b.dataset.wup].id, -1, "wrow", pon));
    el.querySelectorAll("[data-wdn]").forEach(b => b.onclick = () => unPaso(worldIds(S.sid), W[+b.dataset.wdn].id, 1, "wrow", pon));
  }
  const jefeK = m => (["test", "flota", "tenis"].includes(m) ? "syBoss_" : "eng_") + m;
  const livesTxt = l => l.mode === "none" ? t("syLivesNone") : l.mode === "global" ? t("syLivesGlobalTxt", { n: l.n, m: l.refill }) : t("syLivesLessonTxt", { n: l.n });
  const streakTxt = k => k.mode === "none" ? t("syStreakNone") : k.mode === "day" ? t("syStreakDayTxt") + (k.skipWe ? " · " + t("syStreakSkipWe") : "") : t("syStreakWeekTxt", { n: k.n });
  const movil = () => matchMedia("(max-width:899px)").matches;
  function worldMenu(anchor, wid) {
    const w = S.w[wid]; if (!w) return;
    openMenu(anchor, [
      { label: "✏ " + t("edit"), run: () => openWorld(wid) }, ...(movil() ? [[-1, "↑", "symSube"], [1, "↓", "symBaja"]].filter(([d]) => worldIds(S.sid)[worldIds(S.sid).indexOf(wid) + d]).map(([d, i, k]) => ({ label: i + " " + t(k), run: () => { const b = document.querySelector(`#pStory [data-wrow="${CSS.escape(wid)}"] [data-mv="${d}"]`); if (b) b.click(); } })) : []), { label: "▶ " + t("syPreview"), run: () => { S.pv = { w: wid, s: "" }; go("preview"); } },
      { label: "⧉ " + t("syDupW"), run: () => dupMundo(wid) },
      { label: "💾 " + t("syExport"), run: () => exportWorld(wid) }, ...ACT.menu(wid),
      { label: "🗑 " + t("delete"), bad: true, run: async () => { const h = await deberesDe(wid); if (!await quita(t("syDelWorldQ", { name: w.name || "" }) + (h ? " " + t("syDelHw", { n: h }) : ""))) return;
        await B.remove(P(`story/w2/${S.sid}/${wid}`)); if (S.bk[wid]) await B.update("", { [P(`story/bk/${S.sid}/${wid}`)]: null, [P(`story/bki/${S.sid}/${wid}`)]: null }); await saveStory(S.sid, { order: worldIds(S.sid).filter(x => x !== wid) }); } }]);
  }
  /* ⧉ copia independiente, en esta Historia o en otra: identificadores nuevos, así que empieza de cero y cerrada para los grupos */
  async function dupMundo(wid) {
    if (S.view === "world") await saveW(true); const w = S.w[wid]; if (!w) return; const L = stories().filter(s => !vieja(s) || s.id === S.sid);
    const r = await openModal(`<h2>⧉ ${esc(t("syDupW"))}</h2><label class="lbl">${esc(t("name"))}</label><input class="field w" id="dwN" maxlength="80" value="${esc(((w.name || "") + " (" + t("copyOf") + ")").slice(0, 80))}">
      <label class="lbl">${esc(t("syDupTo"))}</label><select class="field w" id="dwS">${L.map(s => `<option value="${s.id}"${s.id === S.sid ? " selected" : ""}>${esc(s.name || "—")}${s.id === S.sid ? " · " + esc(t("syDupThis")) : ""}</option>`).join("")}</select>
      <p class="muted" style="font-size:var(--t14)">${esc(t("syDupH"))}</p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="dwOk">⧉ ${esc(t("duplicate"))}</button></div>`,
      { onOpen: (m, done) => { const ok = () => done({ n: m.querySelector("#dwN").value.trim() || w.name, s: m.querySelector("#dwS").value }); m.querySelector("#dwOk").onclick = ok; m.querySelector("#dwN").onkeydown = e => { if (e.key === "Enter") ok(); }; m.querySelector("#dwN").select(); } });
    if (!r) return; const c = C.newIds(w, wid); c.name = r.n; const id = await newWorldRec(r.s, c); toast("⧉ " + r.n + (r.s === S.sid ? "" : " → " + ((S.st[r.s] || {}).name || "")));
    if (r.s === S.sid) { if (S.view === "world") openWorld(id); else { render(); NAV.brilla(`#pStory [data-wrow="${CSS.escape(id)}"]`); } }
  }
  async function newWorld() {
    const k = await openModal(`<h2>➕ ${esc(t("syNewWorld"))}</h2><div class="sybig">
        <button class="extpl" data-k="curr"><span>🏫</span><b>${esc(t("syWCurr"))}</b><small>${esc(t("syWCurrH"))}</small></button>
        <button class="extpl" data-k="empty"><span>🏝</span><b>${esc(t("syWEmpty"))}</b><small>${esc(t("syWEmptyH"))}</small></button>
        <button class="extpl" data-k="sets"><span>⚡</span><b>${esc(t("syFromSets"))}</b><small>${esc(t("syFromSetsH"))}</small></button>
        <button class="extpl" data-k="json"><span>⬆</span><b>${esc(t("syFromJson"))}</b><small>${esc(t("syFromJsonH"))}</small></button></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`, { wide: true, onOpen: (m, done) => m.querySelectorAll("[data-k]").forEach(b => b.onclick = () => done(b.dataset.k)) });
    if (k === "empty" || k === "curr") { const n = worldIds(S.sid).length; const id = await newWorldRec(S.sid, { fmt: 2, et: C.plantilla(k), name: t("syWorldN", { n: n + 1 }), ico: ICONS[n % ICONS.length], col: COLS[n % COLS.length] }); openWorld(id); }
    else if (k === "sets") setTimeout(() => fromSetsModal(null), 50);
    else if (k === "json") setTimeout(() => importModal(), 50);
  }

  /* ---------- 12C · publicar para los alumnos ----------
     Copia: story/{t}/{stId}/m (meta), /w/{wId} (mundos completos; las flashcards con su baraja), /vid/{vid} (vídeos), storyimg/{t}/{stId}/{img}, storyl/{t}/{grp}/{stId} (índice por grupo).
     story/{t}/{stId}/open/{grp}/{wId} = mundo abierto (no se toca al volver a publicar). */
  const pubStale = s => s.pub && (s.updatedAt || 0) > (s.pubAt || 0) + 1500 || Object.values(S.w).some(w => (w.updatedAt || 0) > (s.pubAt || 0) + 1500);
  const PUB = p => `story/${V.user.uid}/${p}`;
  async function publish(sid) {
    const s = S.st[sid]; if (!s) return; if (vieja(s)) return toast(t("syMigBadH"), true);
    if (!Object.keys(s.groups || {}).length) { toast(t("syPubNoGroups"), true); return settingsModal(sid); }
    toast("📤 " + t("syPublishing"));
    try {
      if (S.sid === sid && S.W) await saveW(true); const ws = await B.get(P("story/w2/" + sid)) || {}, ids = [...vals(s.order).filter(id => ws[id]), ...Object.keys(ws).filter(id => !vals(s.order).includes(id))];
      const cfg = C.normCfg(s.cfg), imgs = new Set(), vids = {}, worlds = {}, meta = [];
      for (const id of ids) {
        const w = C.normWorld(ws[id], id);
        for (const e of w.et) for (const n of e.nodes) {
          if (n.img) imgs.add(n.img); vals(n.items).forEach(q => { if (q.img) imgs.add(q.img); });
          if (n.k === "cards" && n.set && window.VL) { const cs = (await VL.wordCards([n.set])).map(c => ({ a: ((c.art ? c.art + " " : "") + c.es).trim(), b: c[cfg.langB] || c.et || c.en || c.ru || "", img: c.img || "" })); n.cards = cs; cs.forEach(c => { if (c.img) imgs.add(c.img); }); }
          if (n.k === "game" && !vals(n.items).length) { n.items = C.gameWords(w, e.id); n.items.forEach(x => { if (x.img) imgs.add(x.img); }); }
          if (n.k === "video" && n.vid && !vids[n.vid]) { const v = await B.get(P("videos/v/" + n.vid)); if (v) vids[n.vid] = { name: v.name || "", vid: v, imgs: await B.get(P("videos/i/" + n.vid)) || {} }; }
        }
        worlds[id] = clone(w);
        /* et[].ids = los pasos que cuentan para terminarla · op = los demás · bs = jefes. Con esto el alumno ve su avance sin bajar los mundos */
        const L = (e, f) => { const x = e.nodes.filter(f).map(n => n.id); return x.length ? x : null; }, no0 = o => { Object.keys(o).forEach(k => o[k] == null && delete o[k]); return o; };
        meta.push(no0({ id, name: w.name, ico: w.ico, col: w.col, lib: w.lib || null, lives: w.lives || null, sit: w.sit || null, et: w.et.map(e => no0({ id: e.id, name: e.name || null, ico: e.ico, fin: e.fin || null, ids: L(e, n => !C.opcional(n)), op: L(e, n => C.opcional(n)), bs: L(e, n => n.k === "boss") })) }));
      }
      const old = await B.get(PUB(sid + "/m")), now = B.now();
      const m = { fmt: 2, name: s.name || "", curso: s.curso || "", groups: s.groups || {}, cfg, ...(C.escOk(s.esc) ? { esc: s.esc } : {}), worlds: meta, v: ((old && old.v) || 0) + 1, at: now };
      await B.set(PUB(sid + "/w"), worlds); await B.set(PUB(sid + "/vid"), Object.keys(vids).length ? vids : null);
      const im = {}; for (const k of imgs) { const d = await V.getImg(k); if (d) im[k] = d; }
      await B.set(`storyimg/${V.user.uid}/${sid}`, Object.keys(im).length ? im : null);
      await B.set(PUB(sid + "/m"), m);
      for (const g of Object.keys((old && old.groups) || {})) if (!(s.groups || {})[g]) await B.remove(`storyl/${V.user.uid}/${g}/${sid}`);
      for (const g of Object.keys(s.groups || {})) await B.set(`storyl/${V.user.uid}/${g}/${sid}`, { name: s.name || "", curso: s.curso || "", at: now });
      await B.update(P("story/s/" + sid), { pub: true, pubAt: now }); Object.assign(S.st[sid], { pub: true, pubAt: now });
      toast("✔ " + t("syPublished", { n: meta.length, i: Object.keys(im).length })); render();
    } catch (e) { console.error(e); toast(t("saveError"), true); }
  }
  async function unpublish(sid, quiet) {
    const s = S.st[sid]; if (!s) return;
    if (!quiet && !await confirmBox(t("syUnpubQ", { name: s.name || "" }), t("syUnpub"))) return;
    const old = await B.get(PUB(sid + "/m"));
    for (const g of Object.keys(Object.assign({}, (old && old.groups) || {}, s.groups || {}))) await B.remove(`storyl/${V.user.uid}/${g}/${sid}`);
    await B.remove(PUB(sid)); await B.remove(`storyimg/${V.user.uid}/${sid}`);
    await B.update(P("story/s/" + sid), { pub: false }); Object.assign(S.st[sid], { pub: false }); if (!quiet) { toast("⛔ " + t("syUnpubOk")); render(); }
  }
  /* mundos abiertos por grupo (se lee de story/{t}/{stId}/open) */
  let OPEN = { sid: "", v: {}, off: null };
  function watchOpen(sid) { if (OPEN.sid === sid) return; if (OPEN.off) { try { OPEN.off(); } catch (e) {} } OPEN = { sid, v: {}, off: B.on(PUB(sid + "/open"), v => { OPEN.v = v || {}; if (S.view === "story") render(); }) }; }
  function openPanel(s, W) {
    watchOpen(S.sid); const G = (V.groups ? V.groups() : []).filter(g => (s.groups || {})[g.id]);
    if (!G.length || !W.length) return "";
    return `<div class="syopen"><h3>🔓 ${esc(t("syOpenT"))}</h3><p class="muted" style="margin:0 0 6px;font-size:var(--t13)">${esc(t("syOpenH"))}</p>
      <div class="syotab" style="--n:${G.length}"><span></span>${G.map(g => `<b>${esc(g.name)}<br><button class="btn small" data-oall="${g.id}">${esc(t("syOpenAll"))}</button></b>`).join("")}
      ${W.map(w => `<span>${esc(w.ico)} ${esc(w.name)}</span>${G.map(g => { const on = !!((OPEN.v[g.id] || {})[w.id]); return `<button class="sylock${on ? " on" : ""}" data-og="${g.id}" data-ow="${w.id}">${on ? "🔓" : "🔒"}</button>`; }).join("")}`).join("")}</div></div>`;
  }
  async function toggleOpen(sid, g, wid, on) { await B.set(PUB(`${sid}/open/${g}/${wid}`), on ? null : true); }
  async function openAll(sid, g, W) { const cur = OPEN.v[g] || {}, all = W.every(w => cur[w.id]); for (const w of W) await B.set(PUB(`${sid}/open/${g}/${w.id}`), all ? null : true); }

  /* ---------- ajustes de la historia ---------- */
  async function settingsModal(sid) {
    const s = S.st[sid]; if (!s) return; const c = C.normCfg(s.cfg), G = V.groups ? V.groups() : [];
    const sel = (id, opts, v) => `<select class="field" id="${id}">${opts.map(([k, l]) => `<option value="${k}"${String(k) === String(v) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    const r = await openModal(`<h2>⚙ ${esc(t("sySettings"))}</h2>
      <label class="lbl">${esc(t("name"))}</label><input class="field w" id="ssN" maxlength="80" value="${esc(s.name || "")}">
      <div class="row"><label>${esc(t("syCurso"))} ${sel("ssC", [...CURSOS.map(x => [x, t("syCursoN", { n: x })]), ["", t("syOther")]], s.curso || "")}</label>
        <label>🎨 ${esc(t("escT"))} ${sel("ssEsc", ESC.opciones(t, ESC.de(Object.assign({}, s, { esc: "" }), worldsOf(sid)) || "espana"), C.escOk(s.esc))}</label><label>🌍 ${esc(t("syLangB"))} ${sel("ssL", [["et", "Eesti"], ["en", "English"], ["ru", "Русский"]], c.langB)}</label></div>
      <p class="muted" id="ssEscN" style="font-size:var(--t13);margin:0"></p><label class="lbl">👥 ${esc(t("syGroups"))}</label><div class="sygrp">${G.map(g => `<label><input type="checkbox" data-g="${g.id}" ${(s.groups || {})[g.id] ? "checked" : ""}> ${esc(g.name)}</label>`).join("") || `<span class="muted">${esc(t("syNoGroupsYet"))}</span>`}</div>
      <label class="lbl">⭐ ${esc(t("syStars"))}</label><div class="row">${c.stars.map((v, i) => `<label>${"★".repeat(i + 1)} <input class="field num" type="number" min="1" max="100" data-st="${i}" value="${v}"> %</label>`).join("")}</div>
      <label class="lbl">❤ ${esc(t("syLives"))}</label><div class="row">${sel("ssLm", [["none", t("syLivesNone")], ["lesson", t("syLivesLesson")], ["global", t("syLivesGlobal")]], c.lives.mode)}
        <label>${esc(t("syLivesN"))} <input class="field num" type="number" min="1" max="10" id="ssLn" value="${c.lives.n}"></label>
        <label id="ssLrW">${esc(t("syLivesRefill"))} <input class="field num" type="number" min="1" max="1440" id="ssLr" value="${c.lives.refill}"> min</label></div>
      <label class="lbl">🔥 ${esc(t("syStreak"))}</label><div class="row">${sel("ssKm", [["none", t("syStreakNone")], ["day", t("syStreakDay")], ["week", t("syStreakWeek")]], c.streak.mode)}
        <label id="ssKnW">${esc(t("syStreakN"))} <input class="field num" type="number" min="1" max="30" id="ssKn" value="${c.streak.n}"></label>
        <label id="ssKwW"><input type="checkbox" id="ssKw" ${c.streak.skipWe ? "checked" : ""}> ${esc(t("syStreakSkipWe"))}</label></div>
      <div class="row"><label>´ ${esc(t("syTildeFrom"))} ${sel("ssT", [[1, "N1"], [2, "N2"], [3, "N3"], [4, "N4"], [5, t("syNever")]], c.tildeFrom)}</label>
        <label><input type="checkbox" id="ssR" ${c.rank ? "checked" : ""}> 🏆 ${esc(t("syRank"))}</label></div>
      <label class="row"><input type="checkbox" id="ssRew" ${c.rew ? "checked" : ""}> 🎁 ${esc(t("syRew"))}</label><p class="muted" style="font-size:var(--t13);margin:0 0 6px">${esc(t("syRewH"))}</p>
      <div class="row"><label><input type="checkbox" id="ssSL" ${c.shop.lives ? "checked" : ""}> 🛒 ${esc(t("syShopLives"))}</label><label>🪙 <input class="field num" type="number" min="1" max="500" id="ssSP" value="${c.shop.price}"></label></div>
      <p class="muted" style="font-size:var(--t13)">${esc(t("sySetNote"))}</p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="ssOk">💾 ${esc(t("save"))}</button></div>`,
      { wide: true, onOpen: (m, done) => {
        const vis = () => { const lm = m.querySelector("#ssLm").value, km = m.querySelector("#ssKm").value;
          m.querySelector("#ssLn").parentNode.style.display = lm === "none" ? "none" : ""; m.querySelector("#ssLrW").style.display = lm === "global" ? "" : "none";
          m.querySelector("#ssKnW").style.display = km === "week" ? "" : "none"; m.querySelector("#ssKwW").style.display = km === "day" ? "" : "none"; };
        const nw = nMundos(s), av = () => { const v = m.querySelector("#ssEsc").value, k = v === "no" ? "" : v || ESC.de(Object.assign({}, s, { esc: "" }), worldsOf(sid)); m.querySelector("#ssEscN").textContent = !k ? "" : nw > ESC.max(k) ? "⚠ " + t("escMas", { n: ESC.max(k), m: nw - ESC.max(k) }) : t("escH"); }; m.querySelector("#ssEsc").onchange = av; av();
        m.querySelector("#ssLm").onchange = vis; m.querySelector("#ssKm").onchange = vis; vis();
        m.querySelector("#ssOk").onclick = () => { const g = {}; m.querySelectorAll("[data-g]").forEach(i => { if (i.checked) g[i.dataset.g] = true; });
          const st = [...m.querySelectorAll("[data-st]")].map(i => +i.value);
          done({ name: m.querySelector("#ssN").value.trim() || s.name, curso: m.querySelector("#ssC").value, esc: m.querySelector("#ssEsc").value || null, groups: g,
            cfg: C.normCfg({ stars: st, langB: m.querySelector("#ssL").value, lives: { mode: m.querySelector("#ssLm").value, n: +m.querySelector("#ssLn").value, refill: +m.querySelector("#ssLr").value, ya: 1 },
              streak: { mode: m.querySelector("#ssKm").value, n: +m.querySelector("#ssKn").value, skipWe: m.querySelector("#ssKw").checked }, tildeFrom: +m.querySelector("#ssT").value, rank: m.querySelector("#ssR").checked, rew: m.querySelector("#ssRew").checked, shop: { lives: m.querySelector("#ssSL").checked, price: +m.querySelector("#ssSP").value } }) }); }; } });
    if (!r) return;
    const st = [...r.cfg.stars]; if (!(st[0] <= st[1] && st[1] <= st[2])) toast(t("syStarsBad"), true);
    await saveStory(sid, r); Object.assign(S.st[sid], r); toast("💾 " + r.name); render();
  }

  /* ---------- un mundo: sus etapas y los pasos de la que está desplegada ---------- */
  function openWorld(wid) {
    if (!S.w[wid]) return;
    S.wid = wid; S.W = C.normWorld(clone(S.w[wid]), wid); S.et = S.W.et[0].id; S.view = "world"; render(); window.scrollTo(0, 0);
  }
  /* «Escribir: 38 %» (v0.43-b2): dato, no bloqueo. Y los puntos que se preguntan en esta etapa y no explica ninguna teoría del Mundo */
  const escTx = L => { const x = C.escribir(L); return x.n ? `✍ ${esc(t("syEscr", { p: x.pct }))}` : ""; }, escTag = L => { const x = C.escribir(L); return x.n ? `<span class="syesc" title="${esc(t("syEscrH", { e: x.e, n: x.n }))}">${escTx(L)}</span>` : ""; };
  function puntos(W) { const mias = new Set(C.allItems(W).map(q => q.pt).filter(Boolean)), L = mias.size ? C.sinTeoria([W, ...worldsOf(S.sid).filter(w => w.id !== S.wid)]).filter(x => mias.has(x.pt)) : []; return L.length ? `<p class="sypts sywarn">📖 ${esc(t("syPtSin"))}: ${L.map(x => `<b>${esc(x.pt)}</b>`).join(" · ")}</p>` : ""; }
  function renderWorld(el) {
    const W = S.W, lv = C.levels(C.allItems(W)); if (S.et && !W.et.some(e => e.id === S.et)) S.et = W.et[0].id;
    const LV = { none: "syLivesNone", lesson: "syLivesLesson", global: "syLivesGlobal" };
    el.innerHTML = `<div class="row"><button class="btn small" id="swBack">← ${esc((S.st[S.sid] || {}).name || "")}</button>${NAV.html("stw", S.wid)}<span class="sp"></span>
        <button class="btn small" id="swAct">🔁 ${esc(t("syAct"))}</button><button class="btn small" id="swPv">▶ ${esc(t("syPreview"))}</button><button class="btn small" id="swMore">⋯</button></div>
      <div class="row swhead" style="--c:${W.col}"><button class="swico" id="swIco" title="${esc(t("syIcon"))}">${esc(W.ico)}</button>
        <input class="field" id="swName" maxlength="80" value="${esc(W.name)}" style="flex:1;min-width:180px;font-size:var(--t18);font-weight:700">
        <input type="color" id="swCol" value="${W.col}" title="${esc(t("syColor"))}">
        <label>❤ <select class="field" id="swL"><option value="">${esc(t("syLivesInherit"))}</option>${Object.keys(LV).map(k => `<option value="${k}"${W.lives && W.lives.mode === k ? " selected" : ""}>${esc(t(LV[k]))}</option>`).join("")}</select></label>
        ${W.lives ? `<label>× <input class="field num" type="number" min="1" max="10" id="swLn" value="${W.lives.n}"></label>` : ""}</div>
      <details class="syesce"${S.escAb ? " open" : ""}><summary>🎨 ${esc(t("escMundo"))}${W.fr ? ` <span class="sytag">💬</span>` : ""}</summary>${VI.enE(escDe()) ? (() => { const k = escDe(), A = ESC.asigna(k, worldsOf(S.sid).map(x => x.id === S.wid ? Object.assign({}, x, { name: W.name, sit: W.sit }) : x)), SS = ESC.L[k].sitios, a = A[S.wid]; return `<div class="row">${ESC.img(ESC.mon(k, a), W.ico, "symini", "")}<label>${esc(t("escSitio"))} <select class="field" id="swSit"><option value="">${esc(t("escAuto", { s: a ? SS[a][0] : t("escFuera") }))}</option>${Object.keys(SS).map(id => `<option value="${id}"${W.sit && ESC.busca(k, W.sit) === id ? " selected" : ""}>${esc(SS[id][0])}</option>`).join("")}</select></label></div>`; })() : `<p class="muted">${esc(t("escSin"))}</p>`}
        <p class="muted">${esc(t("escFrH"))}</p><div class="syfrs">${[["in", "escLlega"], ["fin", "escFin"]].map(([q, l]) => ["es", "et"].map(x => `<label>${esc(t(l))} · ${x.toUpperCase()}<textarea class="field w" rows="3" maxlength="200" data-fr="${q}:${x}" lang="${x}">${esc(((W.fr || {})[q] || {})[x] || "")}</textarea></label>`).join("")).join("")}</div>
        <label class="row"><input type="checkbox" id="swFrOk" ${W.fr && W.fr.ok ? "checked" : ""}> ${esc(t("escRev"))}</label></details>
      <div class="sylvbar">${esc(t("syBank"))}: ${lv.map((n, k) => lvTag(k + 1, true).replace("</span>", ` ${n}</span>`)).join(" ")} ${escTag(pasos(W))}</div>${puntos(W)}
      <div class="row syetbar"><h3 style="margin:0">${esc(t("syEts"))} (${W.et.length})</h3>
        <span class="syseg" role="group" aria-label="${esc(t("syEts"))}"><button class="tgl${W.lib ? "" : " on"}" id="swOrd">🔗 ${esc(t("syEtOrd"))}</button><button class="tgl${W.lib ? " on" : ""}" id="swLib">🔓 ${esc(t("syEtLib"))}</button></span><small class="muted">${esc(t(W.lib ? "syEtLibH" : "syEtOrdH"))}</small>
        <span class="sp"></span><button class="btn small acc" id="swEtAdd" ${W.et.length < C.MAX_ET ? "" : "disabled"}>➕ ${esc(t("syEtAdd"))}</button></div>
      <div class="syets" id="swEts">${W.et.map((e, i) => etRow(W, e, i)).join("")}</div>`;
    $("swBack").onclick = () => go("story"); $("swPv").onclick = async () => { await saveW(true); S.pv = { w: S.wid, s: "" }; go("preview"); };
    $("swAct").onclick = () => ACT.abre(S.sid, S.wid);
    $("swMore").onclick = e => { e.stopPropagation(); openMenu($("swMore"), [{ label: "⧉ " + t("syDupW"), run: () => dupMundo(S.wid) }, { label: "💾 " + t("syExport"), run: async () => { await saveW(true); exportWorld(S.wid); } }, ...ACT.menu(S.wid),
      { label: "⬆ " + t("syImpNodes"), run: () => importModal(true) }, { label: "🤖 " + t("vdGptBtn"), run: () => gptHelp() }]); };
    el.querySelector(".syesce").ontoggle = e => { S.escAb = e.target.open; };
    if ($("swSit")) $("swSit").onchange = e => { if (e.target.value) W.sit = e.target.value; else delete W.sit; saveW(); render(); };
    const frs = () => { const f = { in: {}, fin: {} }; el.querySelectorAll("[data-fr]").forEach(x => { const [q, l] = x.dataset.fr.split(":"), v = x.value.trim(); if (v) f[q][l] = v; }); if ($("swFrOk").checked) f.ok = 1; const n = C.normWorld({ fr: f }, "x").fr; if (n) W.fr = n; else delete W.fr; saveW(); };
    el.querySelectorAll("[data-fr]").forEach(x => x.oninput = frs); $("swFrOk").onchange = frs;
    $("swIco").onclick = e => { e.stopPropagation(); openMenu($("swIco"), ICONS.map(i => ({ label: i, run: () => { W.ico = i; saveW(); render(); } }))); };
    $("swName").oninput = e => { W.name = e.target.value; saveW(); };
    $("swCol").oninput = e => { W.col = e.target.value; saveW(); el.querySelector(".swhead").style.setProperty("--c", W.col); };
    $("swL").onchange = e => { const v = e.target.value; if (v) W.lives = C.normLives({ mode: v, n: W.lives ? W.lives.n : 5 }); else delete W.lives; saveW(); render(); };
    if ($("swLn")) $("swLn").onchange = e => { W.lives.n = Math.max(1, Math.min(10, +e.target.value || 5)); saveW(); };
    $("swOrd").onclick = () => { delete W.lib; saveW(); render(); }; $("swLib").onclick = () => { W.lib = true; saveW(); render(); };
    $("swEtAdd").onclick = () => { const e = C.normEt({ ico: "⭐" }); W.et.push(e); S.et = e.id; saveW(); render(); const i = el.querySelector(`[data-ename="${e.id}"]`); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); } };
    const pon = ids => { W.et = ids.map(id => W.et.find(e => e.id === id)); cambiado(); };
    ordenable($("swEts"), "et", pon);
    el.querySelectorAll("[data-eop]").forEach(b => b.onclick = () => { S.et = S.et === b.dataset.eop ? "" : b.dataset.eop; render(); });
    el.querySelectorAll("[data-emv]").forEach(b => b.onclick = () => unPaso(W.et.map(e => e.id), b.dataset.emv, +b.dataset.mv, "et", pon));
    el.querySelectorAll("[data-eico]").forEach(b => b.onclick = ev => { ev.stopPropagation(); const e = W.et.find(x => x.id === b.dataset.eico); openMenu(b, EICOS.map(i => ({ label: i, run: () => { e.ico = i; saveW(); render(); } }))); });
    el.querySelectorAll("[data-emenu]").forEach(b => b.onclick = ev => { ev.stopPropagation(); etMenu(b, b.dataset.emenu); });
    const e = W.et.find(x => x.id === S.et); if (e) renderNodes(el.querySelector(".syetb"), e);
  }
  const EICOS = ["⭐", "📚", "🧩", "📖", "🎧", "🏁", "👋", "🗣", "✍️", "🔢", "🎨", "👪", "🏠", "🍎", "⏰", "🌦", "🎵", "🧠", "💬", "🎯", "🏆", "👑"];
  /* tras mover o quitar algo: una teoría que bloqueaba todo el mundo y ya no va la primera pasa a bloquear solo su etapa */
  function cambiado() { if (C.blOk(S.W)) toast("📜 " + t("syTeoBl"), true); saveW(); render(); }
  function etRow(W, e, i) {
    const on = S.et === e.id, mal = e.nodes.filter(n => C.falla(W, n)).length, L = W.et.length;
    return `<div class="syet${on ? " on" : ""}" data-et="${esc(e.id)}"><div class="syeth">${asa("et")}<span class="synn">${i + 1}</span><button class="syetico" data-eico="${esc(e.id)}" title="${esc(t("syIcon"))}">${esc(e.ico)}</button>
        <button class="syetn" data-eop="${esc(e.id)}" aria-expanded="${on}"><b>${esc(en(W, e))}</b><small>${esc(t(e.nodes.length === 1 ? "syNBase1" : "syNBases", { n: e.nodes.length }))}${(x => x ? " · " + x : "")(escTx(e.nodes))}${W.lib && e.fin ? " · 🔒 " + esc(t("syEtFinS")) : ""}${mal ? ` · <span class="sywarn">⚠ ${mal}</span>` : ""}</small></button>
        <div class="syacts"><button class="btn icon small" data-mv="-1" data-emv="${esc(e.id)}" ${i ? "" : "disabled"} title="↑" aria-label="↑">↑</button><button class="btn icon small" data-mv="1" data-emv="${esc(e.id)}" ${i < L - 1 ? "" : "disabled"} title="↓" aria-label="↓">↓</button><button class="btn small" data-emenu="${esc(e.id)}">⋯</button><button class="btn icon small" data-eop="${esc(e.id)}" aria-hidden="true" tabindex="-1">${on ? "▴" : "▾"}</button></div></div>
      ${on ? `<div class="syetb"></div>` : ""}</div>`;
  }
  function etMenu(anchor, id) {
    const W = S.W, i = W.et.findIndex(e => e.id === id), e = W.et[i]; if (!e) return;
    openMenu(anchor, [{ label: "✏ " + t("syEtRen"), run: () => { S.et = id; render(); const x = document.querySelector(`[data-ename="${CSS.escape(id)}"]`); if (x) { x.focus(); x.select(); } } },
      ...(W.et.length < C.MAX_ET ? [{ label: "⧉ " + t("duplicate"), run: () => { const c = C.normEt(clone(e)); c.id = rid(); c.name = (en(W, e) + " (" + t("copyOf") + ")").slice(0, 60); C.nuevosIds(c.nodes); W.et.splice(i + 1, 0, c); S.et = c.id; cambiado(); NAV.brilla(`#pStory [data-et="${CSS.escape(c.id)}"]`); } }] : []),
      ...(W.et.length > 1 ? [{ label: "🗑 " + t("delete"), bad: true, run: async () => { const h = await deberesDe(S.wid, id), n = e.nodes.length;
        if (!await quita(t("syDelEtQ", { name: en(W, e) }) + (n ? " " + t("syDelEtN", { n }) : "") + (h ? " " + t("syDelHw", { n: h }) : "")) || S.W !== W) return;
        W.et = W.et.filter(x => x !== e); if (S.et === id) S.et = (W.et[i] || W.et[i - 1]).id; cambiado(); } }] : [])]);
  }
  const lvTags = L => C.levels(L).map((x, k) => x ? lvTag(k + 1, true).replace("</span>", ` ${x}</span>`) : "").join("");
  function nodeSummary(n) {
    if (n.k === "teo") { const w = n.text ? n.text.split(/\s+/).filter(Boolean).length : 0, tr = C.TRAD.filter(l => n["text_" + l]);
      return `📄 ${w} ${esc(t("syWordsW"))}${tr.length ? " · " + tr.map(l => l.toUpperCase() + (n.tr && n.tr[l] ? " 🤖" : "")).join(" ") : ""} · ⏱ ${n.min} s · ${n.nq ? "❓ " + n.nq + "/" + vals(n.items).filter(C.vale).length + " · " + n.pass + " %" : esc(t("teoNoQ"))}${n.prot ? " · 🛡" : ""}${n.con ? " · 📖" : ""}`; }
    if (n.k === "test" || n.k === "boss") { const r = C.reserva(S.W, n); return `${n.k === "boss" ? esc(t(jefeK(n.mode))) + " · " + n.pass + " %" : esc(t("syPLv" + n.lv))} · ${esc(t(n.k === "boss" && n.mode !== "test" ? "syNQca" : "syNQ", { n: n.k === "boss" ? C.JEFE.n : n.n }))} · ${esc(t(n.de === "mundo" ? "syDeW" : "syDeH"))} (${r.have})`; }
    if (C.KINDS[n.k].items) { const bad = vals(n.items).filter(q => q.t && C.need(q)).length, st = vals(n.items).filter(q => !q.t).length;
      return `${esc(t("syNQ", { n: vals(n.items).length }))} ${lvTags(vals(n.items).filter(q => q.t))}${(x => x ? " · " + x : "")(escTag([Object.assign({}, n, { fuera: false })]))}${bad ? ` <span class="sywarn">⚠ ${bad}</span>` : ""}${st ? ` · ${esc(t("syQSets", { n: st }))}` : ""}${n.k === "read" && n.text ? ` · 📄 ${n.text.split(/\s+/).length} ${esc(t("syWordsW"))}` : ""}${n.k === "listen" ? ` · ${n.yt ? "▶ YouTube" : "🔊 " + esc(t("syTTS"))}` : ""}`; }
    if (n.k === "game") return `${esc(t("exT_" + n.tpl))} · ${n.items ? esc(t("syNWords", { n: n.items.length })) : esc(t("syAutoWords"))}`;
    if (n.k === "video") return n.vid ? esc(videoName(n.vid) || "🎬") : n.yt ? "▶ YouTube" : `<span class="sywarn">⚠ ${esc(t("syNoVideo"))}</span>`;
    if (n.k === "cards") { const r = setRow(n.set); return r ? esc(r.name) + ` (${r.n})` : vals(n.cards).length ? "🃏 " + vals(n.cards).length : `<span class="sywarn">⚠ ${esc(t("syNoSet"))}</span>`; }
    return esc(t("syChestH"));
  }
  /* aviso de lo que un alumno no podría terminar, y cómo cuenta el paso */
  function nodeTags(e, n) {
    const f = C.falla(S.W, n), r = f && (n.k === "test" || n.k === "boss") ? C.reserva(S.W, n) : null, x = n.fuera && n.tras && e.nodes.find(y => y.id === n.tras);
    return `${n.fuera ? `<span class="sytag">🎈 ${esc(x ? t("syFueraTras", { n: VI.nomPaso(x) }) : t("syFuera"))}</span>` : C.opcional(n) ? `<span class="sytag">${esc(t("ssOpt"))}</span>` : ""}${n.k === "teo" && n.bl === "mundo" ? `<span class="sytag">🔒 ${esc(t("syTeoBlW"))}</span>` : ""}${f ? `<span class="sywarn">⚠ ${esc(r ? t("syFalla_banco", r) : t("syFalla_" + f))}</span>` : ""}`;
  }
  function renderNodes(box, e) {
    const L = e.nodes, W = S.W; let k = 0;
    box.innerHTML = `<div class="row syeto"><label>${esc(t("name"))} <input class="field" data-ename="${esc(e.id)}" maxlength="60" value="${esc(e.name || "")}" placeholder="${esc(en(W, Object.assign({}, e, { name: "" })))}"></label>
        ${W.lib ? `<label><input type="checkbox" id="snFin" ${e.fin ? "checked" : ""}> 🔒 ${esc(t("syEtFin"))}</label>` : ""}</div>
      <div class="row"><span class="muted">${esc(C.SUBS.includes(e.id) && !e.name ? t("syH_" + e.id) : "")}</span><span class="sp"></span>
        <button class="btn small" id="snGen">⚡ ${esc(t("syFromSets"))}</button><button class="btn acc small" id="snAdd">➕ ${esc(t("syAddNode"))}</button></div>
      <div class="synodes">${L.map((n, i) => `<div class="synrow k-${n.k}${n.fuera ? " fuera" : ""}" data-nid="${esc(n.id)}">${asa("nid")}<span class="synn">${n.fuera ? "🎈" : ++k}</span><span class="synico" data-ned="${i}">${VI.icoPaso(n)}</span>
        <div class="syinfo"><b data-ned="${i}">${esc(VI.nomPaso(n))}</b><small>${esc(kn(n.k))} · ${nodeSummary(n)}</small><small class="sytags">${nodeTags(e, n)}</small></div>
        <div class="syacts"><button class="btn icon small" data-mv="-1" data-nup="${i}" ${i ? "" : "disabled"} title="↑" aria-label="↑">↑</button><button class="btn icon small" data-mv="1" data-ndn="${i}" ${i < L.length - 1 ? "" : "disabled"} title="↓" aria-label="↓">↓</button>
          ${n.k !== "chest" ? `<button class="btn small" data-nplay="${i}" title="${esc(t("vdTest"))}">▶</button>` : ""}<button class="btn small acc" data-ned="${i}" aria-label="${esc(t("edit"))}">✏</button><button class="btn small" data-nmenu="${i}">⋯</button></div></div>`).join("")
        || `<div class="syempty"><p>${esc(t("syNoNodes"))}</p></div>`}</div>`;
    const q = x => box.querySelector(x), pon = ids => { e.nodes = ids.map(id => L.find(n => n.id === id)); cambiado(); };
    NAV.orden("stn", L.map(n => n.id)); ordenable(q(".synodes"), "nid", pon);
    q("[data-ename]").oninput = ev => { const v = ev.target.value.trim(); if (v) e.name = v; else delete e.name; saveW(); const b = box.parentNode.querySelector(".syetn b"); if (b) b.textContent = en(W, e); };
    if (q("#snFin")) q("#snFin").onchange = ev => { if (ev.target.checked) e.fin = true; else delete e.fin; saveW(); render(); };
    q("#snAdd").onclick = ev => { ev.stopPropagation(); addMenu(q("#snAdd"), e); }; q("#snGen").onclick = () => fromSetsModal(S.wid, e.id);
    box.querySelectorAll("[data-ned]").forEach(b => b.onclick = () => editNode(L[+b.dataset.ned].id));
    box.querySelectorAll("[data-nplay]").forEach(b => b.onclick = async () => { const n = L[+b.dataset.nplay]; await saveW(true); playNode(S.W, e, n); });
    box.querySelectorAll("[data-nup]").forEach(b => b.onclick = () => unPaso(L.map(n => n.id), L[+b.dataset.nup].id, -1, "nid", pon));
    box.querySelectorAll("[data-ndn]").forEach(b => b.onclick = () => unPaso(L.map(n => n.id), L[+b.dataset.ndn].id, 1, "nid", pon));
    box.querySelectorAll("[data-nmenu]").forEach(b => b.onclick = ev => { ev.stopPropagation(); const i = +b.dataset.nmenu, n = L[i];
      openMenu(b, [{ label: "✏ " + t("edit"), run: () => editNode(n.id) },
        { label: "⧉ " + t("duplicate"), run: () => { const c = clone(n); c.id = rid(); c.name = (VI.nomPaso(n) + " (" + t("copyOf") + ")").slice(0, 80); L.splice(i + 1, 0, c); cambiado(); NAV.brilla(`#pStory [data-nid="${CSS.escape(c.id)}"]`); } },
        ...(n.fuera ? [] : [{ label: (n.ob === 0 ? "🔒 " : "🔓 ") + t(n.ob === 0 ? "syObOn" : "syObOff"), run: () => { if (n.ob === 0) delete n.ob; else n.ob = 0; cambiado(); } }]),
        { label: (n.fuera ? "🛤 " : "🎈 ") + t(n.fuera ? "syFueraOff" : "syFueraOn"), run: () => { if (n.fuera) { delete n.fuera; delete n.tras; } else { n.fuera = true; delete n.ob; L.forEach(x => { if (x.tras === n.id) delete x.tras; }); } cambiado(); } },
        ...(W.et.length > 1 ? [{ label: "➜ " + t("syMoveTo"), run: () => mueveA(e, n) }] : []),
        { label: "🗑 " + t("delete"), bad: true, run: async () => { if (!await quita(t("syDelNodeQ", { name: VI.nomPaso(n) })) || S.W !== W) return; e.nodes = e.nodes.filter(x => x !== n); e.nodes.forEach(x => { if (x.tras === n.id) delete x.tras; }); cambiado(); } }]); });
  }
  /* ➜ llevar un paso a otra etapa (al final) */
  async function mueveA(e, n) {
    const W = S.W, id = await openModal(`<h2>➜ ${esc(t("syMoveTo"))}</h2><p class="muted">${esc(VI.nomPaso(n))}</p><div class="symv">${W.et.filter(x => x !== e).map(x => `<button class="btn" data-to="${esc(x.id)}">${esc(x.ico)} ${esc(en(W, x))} <small>${x.nodes.length}</small></button>`).join("")}</div><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { onOpen: (m, done) => m.querySelectorAll("[data-to]").forEach(b => b.onclick = () => done(b.dataset.to)) });
    const d = id && S.W === W && W.et.find(x => x.id === id); if (!d) return; e.nodes = e.nodes.filter(x => x !== n); e.nodes.forEach(x => { if (x.tras === n.id) delete x.tras; }); delete n.tras; d.nodes.push(n); cambiado(); toast("➜ " + en(W, d));
  }
  function addMenu(anchor, e) {
    const ks = ["lesson", ...(e.id === "read" ? ["read"] : e.id === "listen" ? ["listen"] : []), "teo", ...["read", "listen"].filter(k => k !== e.id), "video", "game", "cards", "chest", "test", "boss"];
    openMenu(anchor, ks.map(k => ({ label: C.KINDS[k].ico + " " + kn(k), run: () => {
      const lvs = e.nodes.filter(x => x.k === "test").map(x => x.lv), n = C.normNode({ k, name: k === "chest" ? kn(k) : "", tpl: "globos", lv: Math.min(4, Math.max(0, ...lvs) + 1), con: k === "teo" ? 1 : 0 });
      e.nodes.push(n); saveW(); render(); if (k !== "chest") editNode(n.id, true); } })));
  }

  /* ======================= editor de un nodo ======================= */
  let VIDS = {};
  const videoName = id => (VIDS[id] || {}).name || "";
  async function loadVids() { try { VIDS = await B.get(P("videos/v")) || {}; } catch (e) { VIDS = {}; } }
  const setRow = id => (window.VL ? VL.setRows() : []).find(r => r.id === id);
  const thumbs = {};
  async function thumb(k) { if (!k) return ""; if (thumbs[k] == null) thumbs[k] = await V.getImg(k) || ""; return thumbs[k]; }
  async function editNode(id, fresh) {
    const W = S.W, e0 = etDe(id), orig = e0 && e0.nodes.find(n => n.id === id); if (!orig) return;
    const N = clone(orig), foto = JSON.stringify(C.normNode(orig)), veci = NAV.lista("stn", id).slice(); N.items = vals(N.items);
    await loadVids(); await Promise.all([N.img, ...N.items.map(q => q.img)].map(k => thumb(k)));
    const isQ = !!C.KINDS[N.k].items, langB = C.normCfg((S.st[S.sid] || {}).cfg).langB.toUpperCase(), primero = e0 === W.et[0] && e0.nodes[0] === orig, global = (W.lives || C.normCfg((S.st[S.sid] || {}).cfg).lives).mode === "global";
    let TL = "es", autoMin = N.k === "teo" && (fresh || N.min === C.leeMin(N.text)), verTeo = false, paso = null;      // teoría: idioma que se está escribiendo, tiempo propuesto y vista
    const tk = l => l === "es" ? "text" : "text_" + l, sel = (id, L, v) => `<select class="field" id="${id}">${L.map(([k, x]) => `<option value="${k}"${String(k) === String(v) ? " selected" : ""}>${esc(x)}</option>`).join("")}</select>`, numI = (id, v, a, b) => `<input class="field num" type="number" min="${a}" max="${b}" id="${id}" value="${v}">`;
    const deSel = () => `<label>${esc(t("syDe"))} ${sel("neDe", [["hasta", t("syDeH")], ["mundo", t("syDeW")]], N.de)}</label>`;
    const teoBody = () => `<div class="row teoed"><span class="subtabs">${["es", ...C.TRAD].map(l => `<button type="button" class="tab${TL === l ? " on" : ""}" data-tl="${l}">${l.toUpperCase()}${l !== "es" ? (N[tk(l)] ? (N.tr && N.tr[l] ? " 🤖" : " ✔") : " —") : ""}</button>`).join("")}</span><span class="sp"></span>
          ${TL === "es" ? `<button type="button" class="btn small" id="neTrad">🌐 ${esc(t("teoTrAll"))}</button>` : `<button type="button" class="btn small" id="neTrad">🌐 ${esc(t("teoTrOne"))}</button>${N.tr && N.tr[TL] ? `<button type="button" class="btn small acc" id="neTrOk">✔ ${esc(t("teoTrOk"))}</button>` : ""}`}</div>
        ${TL !== "es" && N.tr && N.tr[TL] ? `<p class="sywarn" style="margin:4px 0">🤖 ${esc(t("teoTrRev"))}</p>` : ""}
        <div class="row teotools"><button type="button" class="btn small" data-fm="b" title="${esc(t("teoFmB"))}"><b>N</b></button><button type="button" class="btn small" data-fm="ul" title="${esc(t("teoFmL"))}">• ${esc(t("teoFmL"))}</button><button type="button" class="btn small" data-fm="tab" title="${esc(t("teoFmT"))}">▦ ${esc(t("teoFmT"))}</button>
          <button type="button" class="btn small" id="neImg">🖼 ${esc(t("vdImg"))}</button><span class="sp"></span><button type="button" class="btn small" id="neVer">${verTeo ? "✏ " + esc(t("teoEscr")) : "👁 " + esc(t("teoVer"))}</button></div>
        ${N.img && thumbs[N.img] ? `<img class="teoimg ed" src="${thumbs[N.img]}" alt="">` : ""}
        <textarea class="field w" id="neText" rows="10" lang="${TL}" ${verTeo ? "hidden" : ""} placeholder="${esc(t("teoPh"))}">${esc(N[tk(TL)] || "")}</textarea>${verTeo ? `<div class="teotxt caja" lang="${TL}">${C.md(N[tk(TL)] || "") || `<p class="muted">—</p>`}</div>` : ""}<p class="muted" style="font-size:var(--t13);margin:4px 0">${esc(t("teoFmH"))}</p>
        <div class="row syops"><label>⏱ ${esc(t("teoMin"))} ${numI("neMin", autoMin ? C.leeMin(N.text) : N.min, 0, 3600)} s</label><small class="muted" id="neMinH">${esc(t("teoMinH", { n: C.leeMin(N.text) }))}</small></div>
        <div class="row syops"><label>❓ ${esc(t("teoNq"))} ${numI("neNq", N.nq, 0, 30)}</label><label>${esc(t("teoPass"))} ${numI("nePass", N.pass, 10, 100)} %</label><label>${esc(t("teoTq"))} ${numI("neTq", N.tq, 0, 600)} s</label></div><p class="muted" style="font-size:var(--t13);margin:0">${esc(t("teoQH"))}</p>
        <div class="row syops"><label><input type="checkbox" id="neProt" ${N.prot ? "checked" : ""}> 🛡 ${esc(t("teoProtL"))}</label><label>${esc(t("teoSal"))} ${sel("neSal", [["aviso", t("teoSal_aviso")], ...(global ? [["vida", t("teoSal_vida")]] : []), ["leer", t("teoSal_leer")]], N.sal)}</label></div><p class="muted" style="font-size:var(--t13);margin:0">${esc(t("teoProtH"))}</p>
        <div class="row syops"><label><input type="checkbox" id="neCon" ${N.con ? "checked" : ""}> 📖 ${esc(t("teoConL"))}</label><label id="neCon2W"><input type="checkbox" id="neCon2" ${N.con === 2 ? "checked" : ""}> ${esc(t("teoCon2L"))}</label></div>
        <label class="lbl">🎯 ${esc(t("syPtTeo"))}</label><input class="field w" id="nePt" maxlength="300" placeholder="ser-estar | hay-esta" value="${esc(vals(N.pt).join(" | "))}">
        ${primero ? `<div class="row syops"><label>🔒 ${esc(t("teoBl"))} ${sel("neBl", [["et", t("teoBl_et")], ["mundo", t("teoBl_mundo")]], N.bl)}</label></div>` : ""}`;
    /* cómo cuenta en el camino: obligatoria · fuera del camino (siempre abierta o al llegar a una base) */
    const camBody = () => `<div class="sycam"><label><input type="checkbox" id="neOb" ${N.fuera || N.ob === 0 ? "" : "checked"} ${N.fuera ? "disabled" : ""}> <b>${esc(t("syOb"))}</b></label> <label><input type="checkbox" id="neFu" ${N.fuera ? "checked" : ""}> 🎈 ${esc(t("syFuera"))}</label>
        <label id="neTrW" ${N.fuera ? "" : "hidden"}>${esc(t("syTras"))} ${sel("neTr", [["", t("syTrasNo")], ...e0.nodes.filter(n => n !== orig && !n.fuera).map(n => [n.id, t("syTrasN", { n: VI.nomPaso(n) })])], N.tras || "")}</label><small class="muted">${esc(t(N.fuera ? "syFueraH" : "syObH"))}</small></div>`;
    const body = () => `${NAV.html("stn", id, { propio: true })}<h2>${C.KINDS[N.k].ico} ${esc(kn(N.k))}</h2>
      <div class="row"><input class="field" id="neName" maxlength="80" style="flex:1;min-width:200px;font-size:var(--t18)" placeholder="${esc(t("syNodeNamePh"))}" value="${esc(N.name)}">${VI.enE(escDe()) ? `<label>🎨 ${esc(t("escObj"))} <select class="field" id="neObj"><option value="">${esc(t("escObj0"))}</option>${C.OBJS.map(x => `<option value="${x}"${N.obj === x ? " selected" : ""}>${ESC.OBJ[x]} ${esc(t("escO_" + x))}</option>`).join("")}</select></label>` : ""}</div>
      ${N.k === "teo" ? teoBody() : ""}
      ${N.k === "test" ? `<div class="row syops"><label>${esc(t("syLvSel"))} ${sel("neLv", [1, 2, 3, 4].map(k => [k, "P" + k + " · " + t("syPLv" + k)]), N.lv)}</label><label>${esc(t("syQuestions"))} ${numI("neN", N.n, 3, 30)}</label>${deSel()}</div>` : ""}
      ${N.k === "boss" ? `<p class="muted">${esc(t("syBossH2"))}</p><div class="row syops"><label>👹 ${esc(t("syJefe"))} <input class="field" id="neJefe" maxlength="40" placeholder="${esc(t("stTrampas"))}" value="${esc(N.jefe || "")}"></label></div><div class="row syops"><label>${esc(t("syBossMode"))} ${sel("neMode", C.BOSS.map(k => [k, t(jefeK(k))]), N.mode)}</label><label>${esc(t("syPass"))} ${numI("nePass", N.pass, 30, 100)} %</label>
          <label id="neLvlW">🤖 ${sel("neLvl", ["easy", "mid", "hard"].map(k => [k, t("syBot_" + k)]), N.lvl)}</label>${deSel()}</div>` : ""}
      ${N.k === "test" || N.k === "boss" ? `<p id="neBk"></p><p class="muted" style="font-size:var(--t13)">${esc(t("syDeNote"))}</p>` : ""}
      ${N.k === "read" ? `<label class="lbl">📄 ${esc(t("syReadText"))}</label><textarea class="field w" id="neText" rows="8" placeholder="${esc(t("syReadTextPh"))}">${esc(N.text || "")}</textarea>` : ""}
      ${N.k === "listen" ? `<label class="lbl">🔊 ${esc(t("syListenText"))}</label><textarea class="field w" id="neText" rows="5" placeholder="${esc(t("syListenTextPh"))}">${esc(N.text || "")}</textarea>
        <div class="row"><label>${esc(t("syVoice"))} <select class="field" id="neLang">${["es", "et", "en", "ru"].map(l => `<option value="${l}"${(N.lang || "es") === l ? " selected" : ""}>${l.toUpperCase()}</option>`).join("")}</select></label>
          <button class="btn small" id="neSay">🔊 ${esc(t("syListenTry"))}</button></div>
        <label class="lbl">▶ ${esc(t("syListenYt"))}</label><div class="row"><input class="field" id="neYt" style="flex:1;min-width:220px" placeholder="https://youtu.be/…" value="${esc(N.yt || "")}">
          <label>${esc(t("syFrom"))} <input class="field num" type="number" min="0" id="neA" value="${N.a || 0}"> s</label><label>${esc(t("syTo"))} <input class="field num" type="number" min="0" id="neB" value="${N.b || 0}"> s</label></div>` : ""}
      ${N.k === "video" ? `<label class="lbl">🎬 ${esc(t("syVideoPick"))}</label><select class="field w" id="neVid"><option value="">—</option>${Object.entries(VIDS).sort((a, b) => ORD.cmp(a[1].name || "", b[1].name || "")).map(([id, v]) => `<option value="${id}"${N.vid === id ? " selected" : ""}>${esc(v.name || id)}</option>`).join("")}</select>
        <label class="lbl">${esc(t("syVideoYt"))}</label><input class="field w" id="neYt" placeholder="https://youtu.be/…" value="${esc(N.vid ? "" : N.yt || "")}"><p class="muted" style="font-size:var(--t13)">${esc(t("syVideoH"))}</p>` : ""}
      ${N.k === "game" ? `<div class="row"><label>🎮 ${esc(t("syGameTpl"))} <select class="field" id="neTpl">${C.GAMES.map(k => `<option value="${k}"${N.tpl === k ? " selected" : ""}>${esc(t("exT_" + k))}</option>`).join("")}</select></label>
          <label><input type="checkbox" id="neAuto" ${N.items.length ? "" : "checked"}> ${esc(t("syGameAuto"))}</label><button class="btn small" id="neTry">▶ ${esc(t("vdTest"))}</button></div>
        <div id="neOwn" style="${N.items.length ? "" : "display:none"}"><label class="lbl">${esc(t("syGameOwn", { l: langB }))}</label><textarea class="field w" id="neWords" rows="7" placeholder="el perro = koer">${esc(N.items.map(x => x.a + (x.b ? " = " + x.b : "")).join("\n"))}</textarea></div>` : ""}
      ${N.k === "cards" ? `<label class="lbl">🃏 ${esc(t("sySetPick"))}</label><select class="field w" id="neSet"><option value="">—</option>${(window.VL ? VL.setRows() : []).map(r => `<option value="${r.id}"${N.set === r.id ? " selected" : ""}>${esc((r.path ? r.path + " › " : "") + r.name)} (${r.n})</option>`).join("")}</select>` : ""}
      ${N.k === "chest" ? `<p class="muted">${esc(t("syChestH"))}</p>` : ""}
      ${isQ ? `<div class="row" style="margin-top:12px"><h3 style="margin:0">❓ ${esc(t("syQuestionsT"))} (${N.items.length})</h3> <small id="neEsc">${N.k === "teo" ? "" : escTx([Object.assign({}, N, { fuera: false })])}</small><span class="sp"></span>
          ${N.k === "teo" ? "" : `<button class="btn small" id="neTryL">▶ ${esc(t("vdTest"))}</button>`}<button class="btn small" id="neLib">⚡ ${esc(t("syQFromSet"))}</button><button class="btn small" id="nePaste">📋 ${esc(t("syQPaste"))}</button><button class="btn small acc" id="neAdd">➕ ${esc(t("syAddQ"))}</button></div>
        <div class="syqs">${N.items.map((q, i) => qRow(q, i, langB)).join("") || `<p class="muted">${esc(t("syNoQs"))}</p>`}</div>` : ""}
      ${camBody()}
      <div class="mbtns">${["teo", "test", "boss"].includes(N.k) ? `<button class="btn small" id="neTryL">▶ ${esc(t("vdTest"))}</button><span class="sp"></span>` : ""}<button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="neOk">💾 ${esc(t("save"))}</button></div>`;
    const read = m => {
      const v = s => m.querySelector(s); N.name = v("#neName").value.trim(); if (v("#neObj")) { if (v("#neObj").value) N.obj = v("#neObj").value; else delete N.obj; }
      if (N.k === "teo") {
        const x = v("#neText").value, k = tk(TL); if (x !== (N[k] || "")) { N[k] = x; if (TL !== "es" && N.tr) delete N.tr[TL]; }                         // lo que toca el profesor queda revisado
        if (!autoMin) N.min = v("#neMin").value; else N.min = C.leeMin(N.text); N.nq = v("#neNq").value; N.pass = v("#nePass").value; N.tq = v("#neTq").value; N.prot = v("#neProt").checked; N.sal = v("#neSal").value; N.con = v("#neCon").checked ? (v("#neCon2").checked ? 2 : 1) : 0; if (v("#neBl")) N.bl = v("#neBl").value; N.pt = C.list(v("#nePt").value);
      } else if (v("#neText")) N.text = v("#neText").value;
      if (N.k === "test") { N.lv = +v("#neLv").value; N.n = v("#neN").value; } if (N.k === "boss") { N.mode = v("#neMode").value; N.jefe = v("#neJefe").value.trim(); if (!N.jefe) delete N.jefe; N.pass = v("#nePass").value; N.lvl = v("#neLvl").value; } if (v("#neDe")) N.de = v("#neDe").value;
      if (v("#neFu").checked) { N.fuera = true; delete N.ob; N.tras = v("#neTr").value; } else { delete N.fuera; delete N.tras; if (v("#neOb").checked) delete N.ob; else N.ob = 0; }
      if (v("#neLang")) N.lang = v("#neLang").value;
      if (N.k === "listen") { N.yt = v("#neYt").value.trim(); N.a = +v("#neA").value || 0; N.b = +v("#neB").value || 0; }
      if (N.k === "video") { N.vid = v("#neVid").value; N.yt = N.vid ? ((VIDS[N.vid] || {}).src || {}).url || "" : v("#neYt").value.trim(); }
      if (N.k === "game") { N.tpl = v("#neTpl").value; N.items = v("#neAuto").checked ? [] : v("#neWords").value.split(/\n/).map(l => l.split(/=|\t|;/).map(x => x.trim())).filter(p => p[0]).map(p => ({ a: p[0], b: p[1] || "" })); }
      if (N.k === "cards") N.set = v("#neSet").value;
      m.querySelectorAll("[data-q]").forEach(row => { const q = N.items[+row.dataset.q]; if (!q) return;
        row.querySelectorAll("[data-f]").forEach(i => { const f = i.dataset.f, kind = i.dataset.k;
          if (kind === "bool") q[f] = i.checked; else if (kind === "list") q[f] = C.list(i.value);
          else if (kind === "pairs") q[f] = i.value.split(/\n/).map(l => l.split(/=|\t/).map(x => x.trim())).filter(p => p[0] || p[1]).map(p => ({ l: p[0] || "", r: p[1] || "" }));
          else if (kind === "groups") q[f] = i.value.split(/\n/).map(l => l.split(/=|\t/).map(x => x.trim())).filter(p => p[0]).map(p => ({ t: p[0], g: Math.max(0, (+p[1] || 1) - 1) }));
          else if (kind === "lv") { if (i.value) q.lv = +i.value; else delete q.lv; }
          else if (kind === "pin") { q.pins[+i.dataset.pi].t = i.value; }
          else q[f] = i.value; }); });
    };
    const out = () => { const o = C.normNode(N); if (o.k === "game" && !N.items.length) delete o.items; return o; };
    const r = await sheet(body(), (m, done) => {
      const re = () => { const ov = m.parentNode, sc = ov.scrollTop; m.innerHTML = `<button class="xbtn" data-close>✕</button>` + body(); m.querySelectorAll("[data-close]").forEach(b => b.onclick = () => done(null)); wire(); ov.scrollTop = sc; };
      const wire = () => {
        const q = s => m.querySelector(s);
        m.querySelectorAll("[data-nvd]").forEach(b => b.onclick = () => { if (document.querySelector(".slwrap")) return; paso = NAV.lado("stn", id, +b.dataset.nvd); if (!paso) return; read(m); const o = out(); done(fresh || JSON.stringify(o) !== foto ? o : null); });      // antes de pasar, guarda
        q("#neFu").onchange = () => { read(m); re(); };
        if (q("#neBk")) { const bk = () => { read(m); const o = out(), r = C.reserva(W, o); q("#neBk").innerHTML = `<span class="${r.falta ? "sywarn" : "muted"}">${r.falta ? "⚠ " : "✔ "}${esc(t("syFalla_banco", r))}</span>`; if (q("#neLvlW")) { q("#neLvlW").hidden = o.mode === "test"; } };
          ["#neLv", "#neN", "#neDe", "#neMode", "#nePass", "#neLvl"].forEach(x => q(x) && (q(x).onchange = bk)); bk(); }
        if (N.k === "teo") wireTeo(m, q, re);
        if (q("#neAdd")) q("#neAdd").onclick = e => { e.stopPropagation(); read(m); openMenu(q("#neAdd"), C.QORDER.map(k => ({ label: C.QT[k].ico + " " + qn(k) + " · N" + C.lvAuto({ t: k }), run: () => {
          N.items.push(k === "tf" ? { t: k, a: true } : k === "writeimg" ? { t: k, help: "letters" } : { t: k }); re(); const rows = m.querySelectorAll("[data-q]"); const last = rows[rows.length - 1]; if (last) { last.scrollIntoView({ block: "center" }); const i = last.querySelector("input,textarea"); if (i) i.focus(); } } }))); };
        if (q("#neLib")) q("#neLib").onclick = async () => { read(m); const its = await qFromSet(); if (its && its.length) { N.items.push(...its); await Promise.all(its.map(x => thumb(x.img))); re(); } };
        if (q("#nePaste")) q("#nePaste").onclick = async () => { read(m); const its = await qPaste(); if (its && its.length) { N.items.push(...its); re(); } };
        m.querySelectorAll("[data-qdel]").forEach(b => b.onclick = () => { read(m); N.items.splice(+b.dataset.qdel, 1); re(); });
        m.querySelectorAll("[data-qup]").forEach(b => b.onclick = () => { read(m); const i = +b.dataset.qup; if (i) { [N.items[i - 1], N.items[i]] = [N.items[i], N.items[i - 1]]; re(); } });
        m.querySelectorAll("[data-qdup]").forEach(b => b.onclick = () => { read(m); const i = +b.dataset.qdup; N.items.splice(i + 1, 0, clone(N.items[i])); re(); });
        m.querySelectorAll("[data-qimg]").forEach(b => b.onclick = async () => { read(m); const k = await pickImg(); if (k == null) return; const it = N.items[+b.dataset.qimg]; it.img = k; if (it.t === "label" && !k) it.pins = []; if (k) await thumb(k); re(); });
        m.querySelectorAll("[data-pinbox]").forEach(dg => dg.onclick = e => { if (e.target.closest(".expin")) return; read(m); const it = N.items[+dg.dataset.pinbox]; if (!it.img) return;
          const rc = dg.getBoundingClientRect(); it.pins = vals(it.pins); it.pins.push({ x: Math.round(100 * (e.clientX - rc.left) / rc.width), y: Math.round(100 * (e.clientY - rc.top) / rc.height), t: "" }); re();
          const ins = m.querySelectorAll(`[data-q="${dg.dataset.pinbox}"] [data-k="pin"]`); if (ins.length) ins[ins.length - 1].focus(); });
        m.querySelectorAll("[data-pdel]").forEach(b => b.onclick = () => { read(m); const [qi, pi] = b.dataset.pdel.split(":").map(Number); N.items[qi].pins.splice(pi, 1); re(); });
        m.querySelectorAll("[data-q] input,[data-q] select,[data-q] textarea").forEach(i => i.addEventListener("change", () => { read(m); const row = i.closest("[data-q]"), k = +row.dataset.q, it = N.items[k];
          const msg = C.need(it), w = row.querySelector(".syqmsg"); if (w) { w.textContent = msg ? "⚠ " + t("syNeed_" + msg) : ""; }
          if (i.dataset.f === "esc") return re(); const am = row.querySelector(".syqalt"); if (am) am.innerHTML = altMsg(it); const en = q("#neEsc"); if (en && N.k !== "teo") en.innerHTML = escTx([Object.assign({}, N, { fuera: false })]);
          const tag = row.querySelector(".syqlv"); if (tag) tag.innerHTML = lvTag(C.lvOf(it), !(it.lv >= 1)); }));
        if (q("#neSay")) q("#neSay").onclick = () => { read(m); speak(N.text, N.lang); };
        if (q("#neAuto")) q("#neAuto").onchange = e => { q("#neOwn").style.display = e.target.checked ? "none" : ""; if (!e.target.checked && !q("#neWords").value.trim()) q("#neWords").value = C.gameWords(S.W, e0.id).map(x => x.a + (x.b ? " = " + x.b : "")).join("\n"); };
        if (q("#neTry")) q("#neTry").onclick = () => { read(m); playNode(S.W, e0, out()); };
        if (q("#neTryL")) q("#neTryL").onclick = () => { read(m); playNode(S.W, e0, out()); };
        q("#neOk").onclick = () => { read(m); done(out()); };
      };
      wire();
    });
    const pasa = () => { if (paso) setTimeout(() => NAV.salta("stn", paso, veci), 0); };
    if (S.W !== W) return;
    if (!r) { if (fresh && !paso && foto === JSON.stringify(C.normNode(orig))) { e0.nodes = e0.nodes.filter(n => n !== orig); saveW(); render(); } return pasa(); }      // recién añadido y cancelado: no se queda
    if (r.k === "video" && !r.vid && r.yt) { const id = await makeVideo(r.yt, r.name); if (id) { r.vid = id; await loadVids(); } else toast(t("vdBadUrl"), true); }
    if (!r.name) r.name = r.k === "game" ? kn("game") + " · " + t("exT_" + r.tpl) : r.k === "video" && r.vid ? videoName(r.vid) : "";
    if (r.k === "teo" && orig.text && r.text !== orig.text) { const L = C.TRAD.filter(l => r[tk(l)] && r[tk(l)] === orig[tk(l)]); if (L.length) { r.tr = Object.assign({}, r.tr, Object.fromEntries(L.map(l => [l, 1]))); toast("🌐 " + t("teoTrCamb", { l: L.map(l => l.toUpperCase()).join(", ") }), true); } }      // ha cambiado el español: esas traducciones hay que revisarlas
    const i = e0.nodes.indexOf(orig); if (i < 0) return pasa(); e0.nodes[i] = r; if (r.fuera) e0.nodes.forEach(x => { if (x.tras === r.id) delete x.tras; }); cambiado(); toast("💾 " + VI.nomPaso(r)); pasa();

    /* lo propio de la 📜 Teoría: idiomas, formato, traducción y tiempo propuesto */
    function wireTeo(m, q, re) {
      const ta = q("#neText"), c2 = () => { q("#neCon2W").hidden = !q("#neCon").checked; }; q("#neCon").onchange = c2; c2();
      m.querySelectorAll("[data-tl]").forEach(b => b.onclick = () => { read(m); TL = b.dataset.tl; re(); }); q("#neVer").onclick = () => { read(m); verTeo = !verTeo; re(); };
      q("#neMin").oninput = () => { autoMin = false; }; ta.oninput = () => { if (TL !== "es") return; const n = C.leeMin(ta.value); q("#neMinH").textContent = t("teoMinH", { n }); if (autoMin) q("#neMin").value = n; };
      q("#neImg").onclick = async () => { read(m); const k = await pickImg(); if (k == null) return; N.img = k; if (k) await thumb(k); re(); };
      m.querySelectorAll("[data-fm]").forEach(b => b.onclick = () => { if (verTeo) return; const a = ta.selectionStart, z = ta.selectionEnd, x = ta.value, s0 = x.slice(a, z), k = b.dataset.fm;
        const y = k === "b" ? "**" + (s0 || t("teoFmB").toLowerCase()) + "**" : k === "ul" ? (s0 || t("teoFmL")).split("\n").map(l => "- " + l.replace(/^\s*-\s+/, "")).join("\n") : "| ser | estar |\n| --- | --- |\n| soy | estoy |\n| eres | estás |";
        const pre = k !== "b" && a > 0 && x[a - 1] !== "\n" ? "\n" : "", pos = k === "tab" ? "\n" : ""; ta.value = x.slice(0, a) + pre + y + pos + x.slice(z); ta.focus(); const d = a + pre.length; k === "b" ? ta.setSelectionRange(d + 2, d + y.length - 2) : ta.setSelectionRange(d + y.length + pos.length, d + y.length + pos.length); ta.dispatchEvent(new Event("input")); });
      if (q("#neTrOk")) q("#neTrOk").onclick = () => { read(m); if (N.tr) delete N.tr[TL]; re(); };
      q("#neTrad").onclick = async () => {
        read(m); if (!String(N.text || "").trim()) return toast(t("syFalla_text"), true); const b = q("#neTrad"), L = TL === "es" ? C.TRAD.filter(l => !N[tk(l)]) : [TL]; if (!L.length) return toast(t("teoTrYa"));
        if (TL !== "es" && N[tk(TL)] && !await confirmBox(t("teoTrQ", { l: TL.toUpperCase() }), t("teoTrOne"), false)) return;
        b.disabled = true; b.textContent = "⏳ " + t("vlTrWorking"); const { L: F, T } = C.trozos(N.text), base = N.text; let R = [];
        try { R = await VDFrases.traducir(T.map((text, i) => ({ id: i, campo: "teo", text, have: {} })), { source: "es", targets: L }); } catch (e) { console.warn("teoría", e); }
        if (!m.isConnected) return; read(m); let mal = 0;
        if (N.text === base) L.forEach(l => { const M = R.filter(r => r.lang === l), ok = M.filter(r => r.text); mal += M.length - ok.length; if (!ok.length) return; const X = T.slice(); ok.forEach(r => { X[r.id] = r.text; }); N[tk(l)] = C.une(F, X); N.tr = Object.assign({}, N.tr, { [l]: 1 }); });
        if (!R.length) toast(t("vlTrFail", { n: T.length }), true); else if (mal) toast(t("teoTrMal", { n: mal }), true); else toast("🌐 " + t("teoTrHecho")); re();
      };
    }
  }
  /* una fila de pregunta con los campos de su tipo */
  const altMsg = q => { const L = C.altFuera(q); return L.length ? "⚠ " + esc(t("syAltMal", { l: L.join(" · ") })) : ""; };
  function qRow(q, i, langB) {
    if (q.tipo && !q.t) return `<div class="syq" data-qs="${i}"><div class="row syqh"><b>${i + 1}. 📦 ${esc(t("syQSet1"))}</b><small class="muted">${esc(q.tipo)}${q.texto ? " · " + esc(String(q.texto).slice(0, 80)) : ""}</small><span class="sp"></span><button class="btn icon small" data-qdel="${i}">✕</button></div><small class="muted">${esc(t("syQSetH"))}</small></div>`;      // de los Sets: se guarda, se jugará en la 18B
    const T = C.QT[q.t]; if (!T) return "";
    const lbl = f => t("syF_" + q.t + "_" + f) !== "syF_" + q.t + "_" + f ? t("syF_" + q.t + "_" + f) : t("syF_" + f).replace("{l}", langB);
    const fld = ([f, kind]) => {
      const v = q[f];
      if (kind === "text" || kind === "sent") return `<label class="syfl"><span>${esc(lbl(f))}</span><input class="field" data-f="${f}" data-k="${kind}" value="${esc(v || "")}" placeholder="${esc(t("syPh_" + q.t + "_" + f) !== "syPh_" + q.t + "_" + f ? t("syPh_" + q.t + "_" + f) : "")}"></label>`;
      if (kind === "list") return `<label class="syfl"><span>${esc(lbl(f))}</span><input class="field" data-f="${f}" data-k="list" value="${esc(vals(v).join(" | "))}" placeholder="a | b | c"></label>`;
      if (kind === "bool") return `<label class="syfl syck"><input type="checkbox" data-f="${f}" data-k="bool" ${v ? "checked" : ""}> ${esc(lbl(f))}</label>`;
      if (kind === "help") return `<label class="syfl"><span>${esc(lbl(f))}</span><select class="field" data-f="${f}" data-k="help">${["letters", "first", "none"].map(k => `<option value="${k}"${(v || "letters") === k ? " selected" : ""}>${esc(t("syHelp_" + k))}</option>`).join("")}</select></label>`;
      if (kind === "obj") return `<label class="syfl"><span>${esc(lbl(f))}</span><select class="field" data-f="${f}" data-k="obj"><option value="">${esc(t("syObjNone"))}</option>${C.DRAW.map(k => `<option value="${k}"${v === k ? " selected" : ""}>${esc(k)}</option>`).join("")}</select></label>`;
      if (kind === "img") return q.t === "label" ? "" : `<div class="syfl syimg"><span>${esc(lbl(f))}</span><button class="vdimb${v ? " has" : ""}" data-qimg="${i}">${thumbs[v] ? `<img src="${thumbs[v]}" alt="">` : "🖼"}</button></div>`;
      if (kind === "pairs") return `<label class="syfl w"><span>${esc(lbl(f))}</span><textarea class="field" rows="4" data-f="${f}" data-k="pairs" placeholder="el perro = koer">${esc(vals(v).map(p => p.l + " = " + p.r).join("\n"))}</textarea></label>`;
      if (kind === "groups") return `<label class="syfl w"><span>${esc(lbl(f))}</span><textarea class="field" rows="4" data-f="${f}" data-k="groups" placeholder="soy = 1&#10;estoy = 2">${esc(vals(v).map(x => x.t + " = " + ((+x.g || 0) + 1)).join("\n"))}</textarea></label>`;
      if (kind === "pins") return `<div class="syfl w"><span>${esc(t("syF_pins"))}</span><div class="row"><button class="btn small" data-qimg="${i}">🖼 ${esc(t("vdImg"))}</button><small class="muted">${esc(t("exDiagH"))}</small></div>
        <div class="exdiag edit sypins" data-pinbox="${i}">${thumbs[q.img] ? `<img src="${thumbs[q.img]}" alt="">` : ""}${vals(v).map((p, k) => `<span class="expin" style="left:${p.x}%;top:${p.y}%">${k + 1}</span>`).join("")}</div>
        ${vals(v).map((p, k) => `<div class="vdorow"><b>${k + 1}</b><input class="field" data-f="pins" data-k="pin" data-pi="${k}" value="${esc(p.t)}"><button class="btn icon small" data-pdel="${i}:${k}">✕</button></div>`).join("")}</div>`;
      return "";
    };
    const msg = C.need(q);
    return `<div class="syq" data-q="${i}"><div class="row syqh"><b>${i + 1}. ${T.ico} ${esc(qn(q.t))}</b><span class="syqlv">${lvTag(C.lvOf(q), !(q.lv >= 1))}</span>
        <select class="field small" data-f="lv" data-k="lv" title="${esc(t("syLvSel"))}"><option value="">${esc(t("syLvAutoOpt", { n: C.lvAuto(q) }))}</option>${[1, 2, 3, 4].map(n => `<option value="${n}"${q.lv === n ? " selected" : ""}>N${n}</option>`).join("")}</select>
        <span class="sp"></span><button class="btn icon small" data-qup="${i}" ${i ? "" : "disabled"}>↑</button><button class="btn icon small" data-qdup="${i}">⧉</button><button class="btn icon small" data-qdel="${i}">✕</button></div>
      <div class="syqf">${T.f.map(fld).join("")}</div>
      <details class="syqx" ${q.esc || q.no || q.alt || q.pt ? "open" : ""}><summary>${esc(t("syQMas"))}</summary><div class="syqf">${vals(C.QX[q.t]).filter(([f]) => q.t !== "gap" || f === "esc" || q.esc).filter(([f]) => q.t !== "trans" || f !== "no" || !q.esc).map(fld).join("")}<label class="syfl"><span>${esc(t("syF_pt"))}</span><input class="field" data-f="pt" data-k="text" value="${esc(q.pt || "")}" placeholder="ser-estar"></label></div><small class="muted syqhelp">${esc([...vals(C.QX[q.t]).map(x => x[0]).filter(f => f !== "help" && (f !== "alt" || q.t !== "gap" || q.esc)), "pt"].map(f => t("syFH_" + f)).join(" "))}</small><small class="syqalt sywarn">${altMsg(q)}</small></details><small class="syqmsg sywarn">${msg ? "⚠ " + esc(t("syNeed_" + msg)) : ""}</small><small class="muted syqhelp">${esc(t("syQH_" + q.t))}</small></div>`;
  }
  function sheet(html, onOpen) {
    return new Promise(res => {
      const ov = document.createElement("div"); ov.className = "exsheet syshe"; ov.innerHTML = `<div class="mbox wide exsheetbox"><button class="xbtn" data-close>✕</button>${html}</div>`; document.body.append(ov);
      const m = ov.firstChild; let fin = false; const done = v => { if (fin) return; fin = true; ov.remove(); document.removeEventListener("keydown", k); res(v); };
      const k = e => { if (e.key === "Escape" && !document.querySelector(".slwrap") && !document.querySelector("#modal.on") && !document.querySelector("#menu.on")) done(null); }; document.addEventListener("keydown", k);
      m.querySelectorAll("[data-close]").forEach(b => b.onclick = () => done(null)); onOpen(m, done);
    });
  }
  async function pickImg() {
    const lib = Object.entries(V.imgs()).map(([id, m]) => ({ id, ...m })).sort((a, b) => ORD.cmp(a.name || "", b.name || ""));
    return openModal(`<h2>🖼 ${esc(t("vdImg"))}</h2><div class="row"><input class="field" id="piQ" type="search" placeholder="${esc(t("imgSearchPh"))}" style="flex:1"><button class="btn small" id="piX">✕ ${esc(t("vdImgRemove"))}</button></div>
      <div class="vdpick">${lib.map(m => `<button class="vdpi" data-pi="${m.id}" data-n="${esc(norm(m.name || ""))}"><img data-pimg="${m.id}" alt=""><small>${esc(m.name || "")}</small></button>`).join("") || `<p class="muted">${esc(t("vdNoImgs"))}</p>`}</div><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { wide: true, onOpen: (m, done) => { m.querySelectorAll("[data-pimg]").forEach(async im => { const s = await V.getImg(im.dataset.pimg); if (s) im.src = s; });
        m.querySelector("#piQ").oninput = e => { const q = norm(e.target.value); m.querySelectorAll("[data-pi]").forEach(b => b.style.display = !q || b.dataset.n.includes(q) ? "" : "none"); };
        m.querySelectorAll("[data-pi]").forEach(b => b.onclick = () => done(b.dataset.pi)); m.querySelector("#piX").onclick = () => done(""); } });
  }
  /* preguntas desde un set de la Biblioteca (tipos elegibles) */
  async function qFromSet() {
    const rows = window.VL ? VL.setRows() : []; if (!rows.length) { toast(t("vdNoSets"), true); return null; }
    const TY = ["imgword", "trans", "writeimg", "dictado", "pairs", "tilde", "color"];
    const r = await openModal(`<h2>⚡ ${esc(t("syQFromSet"))}</h2><select class="field w" id="qsS">${rows.map(s => `<option value="${s.id}">${esc((s.path ? s.path + " › " : "") + s.name)} (${s.n})</option>`).join("")}</select>
      <label class="lbl">${esc(t("syQTypes"))}</label><div class="sygrp">${TY.map(k => `<label><input type="checkbox" data-ty="${k}" ${["imgword", "trans"].includes(k) ? "checked" : ""}> ${C.QT[k].ico} ${esc(qn(k))}</label>`).join("")}</div>
      <label class="lbl">${esc(t("syWriteHelp"))}</label><select class="field" id="qsH">${["letters", "first", "none"].map(k => `<option value="${k}">${esc(t("syHelp_" + k))}</option>`).join("")}</select>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="qsOk">${esc(t("import"))}</button></div>`,
      { onOpen: (m, done) => m.querySelector("#qsOk").onclick = () => done({ id: m.querySelector("#qsS").value, ty: [...m.querySelectorAll("[data-ty]")].filter(i => i.checked).map(i => i.dataset.ty), help: m.querySelector("#qsH").value }) });
    if (!r || !r.ty.length) return null;
    const lb = C.normCfg((S.st[S.sid] || {}).cfg).langB, ws = (await VL.wordCards([r.id])).map(w => ({ a: ((w.art ? w.art + " " : "") + w.es).trim(), es: w.es, b: w[lb] || w.et || w.en || w.ru || "", img: w.img || "" }));
    const out = [];
    if (r.ty.includes("imgword")) ws.filter(w => w.img).forEach(w => out.push({ t: "imgword", a: w.a, img: w.img }));
    if (r.ty.includes("trans")) ws.filter(w => w.b).forEach(w => out.push({ t: "trans", a: w.a, b: w.b }));
    if (r.ty.includes("writeimg")) ws.filter(w => w.img).forEach(w => out.push({ t: "writeimg", a: w.es, img: w.img, help: r.help }));
    if (r.ty.includes("dictado")) ws.forEach(w => out.push({ t: "dictado", a: w.es }));
    if (r.ty.includes("tilde")) ws.filter(w => /[áéíóú]/i.test(w.es)).forEach(w => out.push({ t: "tilde", a: w.es }));
    if (r.ty.includes("color")) ws.filter(w => C.colorKey(w.es)).forEach(w => out.push({ t: "color", a: w.es }));
    if (r.ty.includes("pairs")) { const b = ws.filter(w => w.b); for (let i = 0; i + 2 < b.length; i += 5) out.push({ t: "pairs", p: b.slice(i, i + 5).map(w => ({ l: w.a, r: w.b })) }); }
    if (!out.length) toast(t("syNothing"), true);
    return out;
  }
  /* pegar preguntas: una por línea, «tipo ; campo1 ; campo2 …» o JSON */
  async function qPaste() {
    const txt = await openModal(`<h2>📋 ${esc(t("syQPaste"))}</h2><p class="muted" style="font-size:var(--t14);white-space:pre-line">${esc(t("syQPasteH"))}</p><textarea class="field w" id="qpT" rows="10"></textarea>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="qpOk">${esc(t("import"))}</button></div>`,
      { wide: true, onOpen: (m, done) => m.querySelector("#qpOk").onclick = () => done(m.querySelector("#qpT").value) });
    if (!txt || !txt.trim()) return null;
    try { const j = C.parse(txt.trim().startsWith("[") ? `{"items":${txt}}` : txt); const its = vals(j.items || j).map(q => { const x = Object.assign({}, q); if (x.img) x.img = findImg(x.img) || ""; return C.normQ(x); }).filter(Boolean); if (its.length) return its; } catch (e) { /* no es JSON: líneas */ }
    const out = [];
    txt.split(/\n/).map(l => l.split(";").map(x => x.trim())).filter(p => p[0]).forEach(p => {
      const k = p[0].toLowerCase(); let q = null;
      if (k === "gap") q = { t: k, s: p[1], w: p[2] }; else if (k === "tf") q = { t: k, s: p[1], a: !/^(f|falso|false|no|0|v[aä]le)$/i.test(p[2] || "") };
      else if (k === "trans") q = { t: k, a: p[1], b: p[2] }; else if (k === "pick") q = { t: k, q: p[1], a: p[2], w: p[3] };
      else if (k === "expr") q = { t: k, s: p[1], a: p[2], w: p[3] }; else if (k === "build") q = { t: k, a: p[1], extra: p[2] };
      else if (k === "dictado" || k === "tilde" || k === "color") q = { t: k, a: p[1] }; else if (k === "audiogap") q = { t: k, s: p[1] };
      else if (k === "imgword" || k === "writeimg") q = { t: k, a: p[1], img: findImg(p[2] || p[1]) || "" };
      else if (C.QT[k] === undefined && p.length >= 2) q = { t: "trans", a: p[0], b: p[1] };
      const n = q && C.normQ(q); if (n) out.push(n);
    });
    if (!out.length) toast(t("syNothing"), true);
    return out;
  }
  function speak(txt, lang) {
    if (V.speak && (lang || "es") === "es") return V.speak(txt);
    try { const u = new SpeechSynthesisUtterance(txt); u.lang = { es: "es-ES", et: "et-EE", en: "en-GB", ru: "ru-RU" }[lang] || "es-ES"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
  }
  async function makeVideo(url, name) {
    const ps = window.VID && VID._ && VID._.parseSrc; const src = ps ? ps(url) : null; if (!src) return "";
    const id = rid(), now = B.now();
    await B.set(P("videos/v/" + id), { name: String(name || url).slice(0, 80), folder: "", src, trim: { a: 0, b: 0 }, cuts: [], stops: [], pre: [], post: [], cfg: {}, createdAt: now, updatedAt: now });
    return id;
  }
  const findImg = name => { const ids = V.imgsByKey ? V.imgsByKey(name) : []; if (ids && ids.length) return ids[0]; const n = norm(name); const e = Object.entries(V.imgs() || {}).find(([, m]) => norm(m.name || "") === n || norm(m.key || "") === n); return e ? e[0] : ""; };
  const imgName = id => { const m = (V.imgs() || {})[id]; return m ? (m.name || m.key || id) : id; };

  /* ======================= ⚡ generar desde sets de la Biblioteca ======================= */
  async function fromSetsModal(wid, eid) {
    const rows = window.VL ? VL.setRows() : []; if (!rows.length) return toast(t("vdNoSets"), true);
    const r = await openModal(`<h2>⚡ ${esc(t("syFromSets"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t(wid ? "syGenInto" : "syGenNew"))}</p>
      <input class="field w" id="fsQ" type="search" placeholder="${esc(t("searchPh"))}">
      <div class="sysets">${rows.map(s => `<label data-n="${esc(norm(s.path + " " + s.name))}"><input type="checkbox" data-s="${s.id}"> ${esc((s.path ? s.path + " › " : "") + s.name)} <small class="muted">(${s.n})</small></label>`).join("")}</div>
      <div class="row"><label>${esc(t("syPerLesson"))} <select class="field" id="fsP">${[4, 5, 6, 8].map(n => `<option value="${n}"${n === 6 ? " selected" : ""}>${n}</option>`).join("")}</select></label>
        ${wid ? "" : `<label><input type="checkbox" id="fsSep"> ${esc(t("syOneWorldPerSet"))}</label>`}</div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="fsOk">⚡ ${esc(t("syGenerate"))}</button></div>`,
      { wide: true, onOpen: (m, done) => {
        m.querySelector("#fsQ").oninput = e => { const q = norm(e.target.value); m.querySelectorAll("[data-n]").forEach(l => l.style.display = !q || l.dataset.n.includes(q) ? "" : "none"); };
        m.querySelector("#fsOk").onclick = () => { const ids = [...m.querySelectorAll("[data-s]")].filter(i => i.checked).map(i => i.dataset.s); if (!ids.length) return toast(t("syPickSets"), true);
          done({ ids, per: +m.querySelector("#fsP").value, sep: !!(m.querySelector("#fsSep") && m.querySelector("#fsSep").checked) }); }; } });
    if (!r) return;
    const lb = C.normCfg((S.st[S.sid] || {}).cfg).langB, names = { words: t("syGenWords"), write: t("syGenWrite"), chest: kn("chest"), game: kn("game"), review: t("syGenReview") };
    const gen = async ids => C.genVocab(await VL.wordCards(ids), { per: r.per, langB: lb, names });
    if (wid) { const nodes = await gen(r.ids); const e = S.W && (S.W.et.find(x => x.id === eid) || S.W.et[0]); if (!e) return; e.nodes.push(...nodes); S.et = e.id; cambiado(); return toast("⚡ " + t("syGenOk", { n: nodes.length })); }
    const groups = r.sep ? r.ids.map(id => [id]) : [r.ids]; let last = "", n = worldIds(S.sid).length;
    for (const g of groups) { const nodes = await gen(g); const nm = rows.find(x => x.id === g[0]).name + (g.length > 1 ? " +" + (g.length - 1) : "");
      const et = C.plantilla("curr"); et[0].nodes = nodes; last = await newWorldRec(S.sid, { fmt: 2, name: nm, ico: ICONS[n % ICONS.length], col: COLS[n % COLS.length], et }); n++; }
    toast("⚡ " + t("syGenWorldsOk", { n: groups.length })); if (groups.length === 1) openWorld(last); else render();
  }

  /* ======================= JSON: importar / exportar / ChatGPT ======================= */
  async function importModal(intoWorld) {
    const txt = await openModal(`<h2>⬆ ${esc(t(intoWorld ? "syImpNodes" : "syImpT"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t(intoWorld ? "syImpNodesH" : "syImpH"))}</p>
      <div class="row"><button class="btn small" id="imF">📂 ${esc(t("vdImpFile"))}</button><button class="btn small" id="imG">🤖 ${esc(t("vdGptBtn"))}</button></div>
      <textarea class="field w" id="imT" rows="12" placeholder='{"type":"vd-world", …}'></textarea>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="imOk">${esc(t("import"))}</button></div>`,
      { wide: true, onOpen: (m, done) => {
        m.querySelector("#imG").onclick = () => gptHelp();
        m.querySelector("#imF").onclick = () => { const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json,.txt"; i.onchange = async () => { const f = i.files[0]; if (f) m.querySelector("#imT").value = await f.text(); }; i.click(); };
        m.querySelector("#imOk").onclick = () => done(m.querySelector("#imT").value); } });
    if (!txt || !txt.trim()) return;
    let R; try { R = C.fromJSON(txt, findImg); } catch (e) { console.error(e); return toast(t("vdBadJson"), true); }
    if (!R.worlds.length) return toast(t("vdBadJson"), true);
    let made = 0;
    for (const v of R.videos) { const id = await makeVideo(v.yt, v.node.name); if (id) { v.node.vid = id; made++; } }
    R.worlds.forEach(w => pasos(w).forEach(n => { n.h = C.huella(n); }));                                   // para saber después, al actualizar, si se ha cambiado a mano
    const nNodes = R.worlds.reduce((a, w) => a + pasos(w).length, 0), nQ = R.worlds.reduce((a, w) => a + pasos(w).reduce((b, n) => b + vals(n.items).length, 0), 0);
    if (intoWorld && S.W) {                                                                              // a la etapa que se llama igual (o la misma de siempre); si no está, se añade
      const W = S.W, tiene = pasos(W).some(n => n.k === "test" || n.k === "boss"), nk = (w, e) => norm(en(w, e));
      R.worlds.forEach(w => w.et.forEach(e => { if (!e.nodes.length || (R.viejo && e.id === "final" && tiene)) return; const d = W.et.find(x => (C.BASE_ET.includes(e.id) && x.id === e.id) || nk(W, x) === nk(w, e));
        if (d) d.nodes.push(...e.nodes); else if (W.et.length < C.MAX_ET) { if (W.et.some(x => x.id === e.id)) e.id = rid(); W.et.push(e); } else W.et[W.et.length - 1].nodes.push(...e.nodes); })); cambiado(); }
    else if (S.view === "list" || !S.sid || !S.st[S.sid] || (R.story && S.view === "list")) {
      const sid = rid(), now = B.now(), st = R.story || { name: R.worlds[0].name, curso: "" };
      await B.set(P("story/s/" + sid), { name: (st.name || R.worlds[0].name).slice(0, 80), curso: st.curso || "", ...(st.esc ? { esc: st.esc } : {}), groups: {}, cfg: C.CFG0(), order: [], createdAt: now, updatedAt: now, fmt: 2, mig: now });
      S.st[sid] = { name: st.name, order: [], createdAt: now, fmt: 2, mig: now, ...(st.esc ? { esc: st.esc } : {}) }; S.sid = sid; watchWorlds(sid);
      for (const w of R.worlds) await newWorldRec(sid, w);
      S.view = "story"; render();
    } else { for (const w of R.worlds) await newWorldRec(S.sid, w); if (S.view !== "world") render(); }
    openModal(`<h2>✔ ${esc(t("syImpDone"))}</h2><ul class="syrep"><li>🏝 ${esc(t("syRepWorlds", { n: R.worlds.length }))}</li><li>🧩 ${esc(t("syRepNodes", { n: nNodes, q: nQ }))}</li>
      ${made ? `<li>🎬 ${esc(t("syRepVideos", { n: made }))}</li>` : ""}${R.dropped ? `<li class="sywarn">⚠ ${esc(t("syRepDropped", { n: R.dropped }))}</li>` : ""}
      ${R.miss.length ? `<li class="sywarn">🖼 ${esc(t("syRepMiss", { n: R.miss.length }))}<br><small>${esc(R.miss.join(", "))}</small></li>` : `<li>🖼 ${esc(t("syRepImgsOk"))}</li>`}</ul>
      <div class="mbtns">${R.miss.length ? `<button class="btn small" id="rpC">📋 ${esc(t("syCopyMiss"))}</button>` : ""}<button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { onOpen: m => { const b = m.querySelector("#rpC"); if (b) b.onclick = () => copyText(R.miss.join("\n")); } });
  }
  function dl(obj, name) { const b = new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" }); (V.download || ((bl, n) => { const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = n; a.click(); }))(b, name); }
  const fname = s => String(s || "historia").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "_").slice(0, 60);
  async function exportStory(sid) {
    const s = S.st[sid]; if (!s) return; if (vieja(s)) return toast(t("syMigBadH"), true); const ws = await B.get(P("story/w2/" + sid)) || {};
    const ids = [...vals(s.order).filter(id => ws[id]), ...Object.keys(ws).filter(id => !vals(s.order).includes(id))];
    await loadVids(); const W = ids.map(id => ({ id, ...videoUrls(C.normWorld(ws[id], id)) }));
    dl(C.storyJSON(s, W, imgName), fname(s.name) + ".json");
  }
  async function exportWorld(wid) { const w = S.w[wid]; if (!w) return; await loadVids(); dl(C.toJSON(videoUrls(C.normWorld(w, wid)), imgName, wid), fname(w.name) + ".json"); }
  function videoUrls(w) { pasos(w).forEach(n => { if (n.k === "video" && n.vid && VIDS[n.vid]) n.yt = ((VIDS[n.vid].src || {}).url) || n.yt || ""; }); return w; }
  function gptHelp() {
    const txt = t("syGptPrompt") + "\n\n" + t("syGptMas");
    openModal(`<h2>🤖 ${esc(t("vdGptT"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("syGptH"))}</p>
      <textarea class="field w" rows="16" readonly style="font-family:monospace;font-size:var(--t13)">${esc(txt)}</textarea>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("close"))}</button><button class="btn small acc" id="gpC">📋 ${esc(t("copy"))}</button></div>`,
      { wide: true, onOpen: m => { m.querySelector("#gpC").onclick = () => copyText(txt); } });
  }

  /* 🔁 Actualizar desde un JSON (js/story-act.js) */
  const ACT = window.VDStoryAct(V, { S, C, P, VI, findImg, makeVideo, saveW, saveStory, newWorldRec, vieja, render, openWorld: id => openWorld(id), norm });

  /* ======================= ▶ vista previa del alumno ======================= (mismas pantallas que el alumno, js/story-vista.js; todo abierto y sin guardar nada) */
  function renderPreview(el) {
    const s = S.st[S.sid], W = worldsOf(S.sid), cfg = C.normCfg(s.cfg), top = `<div class="stbanner">👁 ${esc(t("syPvBanner"))}</div>`, w = W.find(x => x.id === S.pv.w), arriba = () => { render(); window.scrollTo(0, 0); };
    if (!w) {
      el.innerHTML = `${top}<div class="row"><button class="btn small" id="pvBack">← ${esc(s.name || "")}</button><h2 style="margin:0">🗺 ${esc(s.name || "")}</h2><span class="sp"></span>
          <span class="stchar">🧑‍🎓 · ⭐ 0 · ❤ ${cfg.lives.mode === "none" ? "∞" : cfg.lives.n} · 🔥 0</span><button class="btn small" disabled>🔁 ${esc(t("syRepasar"))}</button></div>${VI.mapa(W, { esc: escDe(), libre: true, abierto: () => true, pct: () => 0 })}`;
      $("pvBack").onclick = () => go("story"); el.querySelectorAll("[data-sw]").forEach(b => b.onclick = () => { S.pv = { w: b.dataset.sw, s: "" }; arriba(); }); return;
    }
    const kE = escDe(), EV = VI.enE(kE) ? { libre: true, esc: kE, sit: ESC.asigna(kE, W)[w.id] } : { libre: true }; const V0 = VI.visibles(w); if (V0.length === 1) S.pv.s = V0[0].id; const i = w.et.findIndex(e => e.id === S.pv.s), e = w.et[i], ed = `<button class="btn small" id="pvEd">✏ ${esc(t("edit"))}</button>`;
    el.innerHTML = `${top}<div class="row"><button class="btn small" id="pvBack">← ${esc(e && V0.length > 1 ? w.name : t("syMap"))}</button><h2 style="margin:0">${esc(w.ico)} ${esc(w.name)}</h2><span class="sp"></span>${ed}</div>
      ${e ? `${V0.length > 1 ? `<h3 class="c ssh">${esc(e.ico)} ${esc(en(w, e))}</h3>` : ""}${VI.camino(w, i, EV)}` : VI.etapas(w, EV)}`; if (EV.esc) { VI.listoE(el, false); el.querySelectorAll("[data-esfr]").forEach(b => b.onclick = () => frasesPv(w, kE)); } else if (w.fr) { const b = document.createElement("button"); b.className = "btn small"; b.textContent = "💬 " + t("escFrs"); b.onclick = () => frasesPv(w, ""); $("pvEd").before(b); }
    $("pvBack").onclick = () => { S.pv = { w: e && V0.length > 1 ? w.id : "", s: "" }; arriba(); }; $("pvEd").onclick = () => { openWorld(w.id); if (e) { S.et = e.id; render(); } };
    el.querySelectorAll("[data-ss]").forEach(b => b.onclick = () => { S.pv.s = b.dataset.ss; arriba(); });
    el.querySelectorAll("[data-sn]").forEach(b => b.onclick = () => playNode(w, e, e.nodes.find(n => n.id === b.dataset.sn)));
  }
  /* ▶ jugar un paso sin guardar nada */
  function frasesPv(w, k) { const f = w.fr || {}, dos = () => f.fin && VI.frase({ k, f: f.fin, rev: f.ok, tit: w.name, pose: "celebra" }); if (f.in) VI.frase({ k, f: f.in, rev: f.ok, tit: w.name, pose: "saluda", fin: dos }); else dos(); }
  /* final de ciudad en la vista previa: al ganar al último jefe (aquí no se guarda nada) */
  function finPv(w, n, r) {
    const k = escDe(); if (!VI.enE(k) || !r.passed) return false; const cu = w.et.flatMap(e => e.nodes.filter(x => !C.opcional(x))), W = worldsOf(S.sid), s = W[W.findIndex(x => x.id === w.id) + 1], A = ESC.asigna(k, W); if (n.k !== "boss" || cu[cu.length - 1].id !== n.id) return false;
    VI.ciudad({ k, w, sit: A[w.id], r: { stars: r.stars, pct: r.pct, tot: r.tot }, dice: w.fr && w.fr.fin, rev: w.fr && w.fr.ok, sig: s ? { n: s.name, ico: s.ico, mon: ESC.mon(k, A[s.id]), ab: true } : null, fin: ir => { if (ir && s) { S.pv = { w: s.id, s: "" }; render(); } } }); return true;
  }
  function playNode(w, e, n) {
    const kE = escDe(), ult = () => { const cu = w.et.flatMap(e => e.nodes.filter(x => !C.opcional(x))); return VI.enE(kE) && n.k === "boss" && cu[cu.length - 1].id === n.id; };
    const cfg = C.normCfg((S.st[S.sid] || {}).cfg), lv = w.lives || cfg.lives; if (!e) e = w.et.find(x => x.nodes.some(y => y.id === n.id));
    const done = r => { if (!r || r.out === "quit" || r.out === "empty") return; if (r.stars == null) r.stars = C.starsOf(r.pct || 0, cfg.stars); if (finPv(w, n, r)) return; if (n.k === "game" || n.k === "video") toast(`${"★".repeat(r.stars) || "☆"} · ${r.pct} %`); };
    return VI.jugar({ w, e, n, c: cfg, hearts: lv.mode === "none" ? 0 : lv.n, vidas: lv.mode === "global", getImg: V.getImg, fin: Object.assign({ superaCiudad: st => ult() && st >= 1 }, VI.finE(kE, w, VI.enE(kE) ? ESC.asigna(kE, worldsOf(S.sid))[w.id] : null)), done, memo: {}, onSalida: () => {}, retry: () => playNode(w, e, n),
      cards: () => { if (window.VL && n.set && setRow(n.set)) VL.openFc(n.set); else if (vals(n.cards).length) VDLesson.cards({ title: n.name, cards: vals(n.cards), getImg: V.getImg, textos: C.textosDe(e, n), onEnd: () => {} }); else toast(t("syNoSet"), true); }, chest: () => toast("🎁 " + t("syChestH")),
      video: async (x, fin, base) => { let d = null; if (n.vid) { const v = await B.get(P("videos/v/" + n.vid)); if (v) d = { name: v.name, vid: v, imgs: await B.get(P("videos/i/" + n.vid)) || {} }; } VI.verVideo(n, d, base, done); } });
  }
  function qText(q) {
    switch (q.t) {
      case "pairs": return vals(q.p).map(p => p.l + " ↔ " + p.r).join(" · ");
      case "trans": return q.a + " ↔ " + q.b;
      case "color": return q.a + (q.obj ? " → " + q.obj : "");
      case "gap": case "audiogap": return q.s + (q.w ? " (" + vals(q.w).join(", ") + ")" : "");
      case "expr": return q.s + " → " + q.a;
      case "build": return q.a + (q.extra ? " (+ " + vals(q.extra).join(", ") + ")" : "");
      case "classify": return vals(q.g).join(" / ") + ": " + vals(q.it).map(x => x.t).join(", ");
      case "label": return vals(q.pins).map(p => p.t).join(", ");
      case "tf": return q.s + " → " + (q.a ? "✔" : "✘");
      case "pick": return q.q + " → " + q.a;
      default: return q.a || "";
    }
  }

  function relang() { if (isOn()) render(); }
  return { render, teacherOn, teacherOff, relang, leave: () => saveW(true), inicio: async () => { await saveW(true); S.W = null; S.sid = ""; S.view = "list"; }, playNode, _S: S, _C: C };
};
