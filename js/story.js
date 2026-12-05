/* VD Manager · 🗺 Historia (Fase 12). Etapa 12A: editor del profesor.
   Historias por curso → mundos (temas) → 5 submundos en orden (Vocabulario, Gramática, Comprensión escrita/auditiva en orden sorteado o fijo, Pruebas finales)
   → camino de nodos (lecciones con preguntas de 15 tipos y nivel N1–N4, lecturas, escuchas, vídeos, pausas de juego, flashcards, cofres).
   ⚡ Generar el Vocabulario desde sets de la Biblioteca · ⬆ JSON (historia o mundo) + 🤖 instrucciones para ChatGPT · ▶ Vista previa del alumno.
   El núcleo (tipos, niveles, JSON, generación) está en js/story-core.js. Las lecciones se juegan con el motor de la 12B; aquí se juegan ya las pausas de juego. */
window.VDStory = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, openMenu, rid, norm, copyText } = V;
  const C = window.VDStoryCore, vals = C.vals, P = p => `teachers/${V.user.uid}/${p}`;
  if (window.VDLesson) VDLesson.setT(V.t);
  const clone = o => JSON.parse(JSON.stringify(o == null ? null : o));
  const S = { st: {}, w: {}, offs: [], offW: null, view: "list", sid: "", wid: "", sub: "voc", W: null, timer: null, pv: { w: "", s: "" } };
  const ICONS = ["🏝", "🏠", "🏫", "👪", "🍎", "🌦", "✈️", "🛒", "🍽", "🏥", "⚽", "🎮", "🌎", "🇪🇸", "🇪🇪", "🧑‍🤝‍🧑", "🐾", "🎉", "🚌", "🏖", "📺", "🎵", "🌋", "🏰"];
  const COLS = ["#4d96ff", "#f4a261", "#e63946", "#2ec4b6", "#9b5de5", "#ffd166", "#e76f51", "#06d6a0", "#ef476f", "#118ab2"];
  const CURSOS = ["5", "6", "7", "8", "9"];
  const qn = k => t("syQ_" + k), kn = k => t("syK_" + k), sn = k => t(k === "final" ? "syS_final" : "stS_" + k);
  const lvTag = (n, auto) => `<span class="sylv l${n}" title="${esc(t(auto ? "syLvAuto" : "syLvMan"))}">N${n}${auto ? "" : "✎"}</span>`;

  /* ======================= datos ======================= */
  function teacherOn() {
    teacherOff();
    S.offs.push(B.on(P("story/s"), v => { S.st = v || {}; if (S.sid && !S.st[S.sid]) { S.sid = ""; S.view = "list"; } live(); }));
    if (S.sid) watchWorlds(S.sid);
    if (ST) ST.on();
  }
  function teacherOff() { S.offs.forEach(f => { try { f(); } catch (e) {} }); S.offs = []; if (S.offW) { try { S.offW(); } catch (e) {} S.offW = null; } S.st = {}; S.w = {}; if (ST) ST.off(); }
  function watchWorlds(sid) {
    if (S.offW) { try { S.offW(); } catch (e) {} }
    S.w = {}; S.offW = B.on(P("story/w/" + sid), v => { S.w = v || {}; live(); });
  }
  const isOn = () => V.MAIN && V.MAIN() === "story" && $("pStory");
  const ST = window.VDStoryStats ? window.VDStoryStats(V, { S, C, worldsOf: sid => worldsOf(sid), qText: q => qText(q), go: (v, x) => go(v, x), rerender: () => { if (isOn() && S.view !== "world" && S.view !== "preview") render(); } }) : null;
  function live() { if (!isOn()) return; if (S.view === "world" && S.W) return; render(); }           // mientras se edita un mundo no se repinta desde fuera
  const stories = () => Object.entries(S.st).map(([id, s]) => ({ id, ...s })).sort((a, b) => String(a.curso || "").localeCompare(String(b.curso || ""), "es", { numeric: true }) || (a.name || "").localeCompare(b.name || "", "es"));
  function worldIds(sid) {
    const s = S.st[sid] || {}, ids = Object.keys(S.w), ord = vals(s.order).filter(id => S.w[id]);
    return [...ord, ...ids.filter(id => !ord.includes(id)).sort((a, b) => (S.w[a].createdAt || 0) - (S.w[b].createdAt || 0))];
  }
  const worldsOf = sid => worldIds(sid).map(id => ({ id, ...C.normWorld(S.w[id]) }));
  async function saveStory(sid, patch) { await B.update(P("story/s/" + sid), Object.assign({}, patch, { updatedAt: B.now() })); }
  function saveW(now) {
    if (!S.W || !S.sid || !S.wid) return Promise.resolve();
    clearTimeout(S.timer);
    const go = () => { const w = clone(C.normWorld(S.W)); w.updatedAt = B.now(); S.w[S.wid] = w; return B.set(P(`story/w/${S.sid}/${S.wid}`), w).catch(e => { console.error(e); toast(t("saveError"), true); }); };
    if (now) return go();
    S.timer = setTimeout(go, 500); return Promise.resolve();
  }
  async function newWorldRec(sid, w) {
    const id = rid(), now = B.now(), o = clone(C.normWorld(w)); o.createdAt = o.updatedAt = now;
    await B.set(P(`story/w/${sid}/${id}`), o);
    const ord = vals((S.st[sid] || {}).order).filter(x => x !== id); ord.push(id); await saveStory(sid, { order: ord });
    S.w[id] = o; return id;
  }

  /* ======================= pintar ======================= */
  function render() {
    const el = $("pStory"); if (!el) return;
    if (S.view === "world" && S.W) return renderWorld(el);
    if (S.view === "preview" && S.st[S.sid]) return renderPreview(el);
    if (S.view === "story" && S.st[S.sid]) return renderStory(el);
    if (S.view === "stats" && S.st[S.sid] && ST) return ST.render(el);
    S.view = "list"; renderList(el);
  }
  function go(view, extra) { if (S.view === "world" && view !== "world") { saveW(true); S.W = null; } Object.assign(S, { view }, extra || {}); render(); window.scrollTo(0, 0); }

  /* ---------- lista de historias ---------- */
  function renderList(el) {
    const L = stories();
    el.innerHTML = `<div class="row"><h2 style="margin:0">🗺 ${esc(t("stTitle"))}</h2><span class="sp"></span>
        <button class="btn small" id="syGpt">🤖 ${esc(t("vdGptBtn"))}</button><button class="btn small" id="syImp">⬆ ${esc(t("import"))}</button><button class="btn acc" id="syNew">➕ ${esc(t("syNewStory"))}</button></div>
      <p class="muted" style="margin-top:4px">${esc(t("syHelp"))}</p>
      <div class="sylist">${L.map(s => { const n = s.id === S.sid ? Object.keys(S.w).length : vals(s.order).length;
        return `<div class="sycard"><div class="syico" data-open="${s.id}">🗺</div><div class="syinfo"><b data-open="${s.id}">${esc(s.name || "—")}</b>
          <small>${s.curso ? esc(t("syCursoN", { n: s.curso })) + " · " : ""}${esc(t("syNWorlds", { n }))} · ${esc(groupNames(s) || t("syNoGroups"))}</small></div>
          <div class="syacts"><button class="btn small acc" data-open="${s.id}">✏ ${esc(t("edit"))}</button><button class="btn small" data-pv="${s.id}">▶ ${esc(t("syPreview"))}</button><button class="btn small" data-smenu="${s.id}">⋯</button></div></div>`; }).join("")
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
      { label: "⧉ " + t("duplicate"), run: () => dupStory(sid) }, { label: "💾 " + t("syExport"), run: () => exportStory(sid) },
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
    await B.set(P("story/s/" + sid), { name: r.name.slice(0, 80), curso: r.curso, groups: {}, cfg: C.CFG0(), order: [], createdAt: now, updatedAt: now });
    S.st[sid] = { name: r.name, curso: r.curso, order: [] }; S.sid = sid; watchWorlds(sid);
    if (r.temas) await addTemas(sid);
    toast("✔ " + r.name); go("story");
  }
  async function addTemas(sid) { for (const [name, ico, col] of C.TEMAS) await newWorldRec(sid, { name, ico, col }); }
  async function dupStory(sid) {
    const s = clone(S.st[sid]), ws = await B.get(P("story/w/" + sid)) || {}, nid = rid(), now = B.now(), map = {};
    const nw = {}; Object.keys(ws).forEach(id => { const k = rid(); map[id] = k; nw[k] = Object.assign(ws[id], { createdAt: now, updatedAt: now }); });
    s.name = (s.name || "") + " (" + t("copyOf") + ")"; s.order = vals(s.order).map(id => map[id]).filter(Boolean); s.createdAt = s.updatedAt = now;
    await B.set(P("story/w/" + nid), nw); await B.set(P("story/s/" + nid), s); toast("⧉ " + s.name);
  }
  async function delStory(sid) {
    const s = S.st[sid]; if (!s) return;
    if (!await confirmBox(t("syDelStoryQ", { name: s.name || "" }), t("delete"))) return;
    if (s.pub) await unpublish(sid, true);
    await B.remove(P("story/w/" + sid)); await B.remove(P("story/s/" + sid));
    if (S.sid === sid) { S.sid = ""; S.view = "list"; } toast("🗑 " + (s.name || "")); render();
  }

  /* ---------- una historia: sus mundos ---------- */
  function renderStory(el) {
    const s = S.st[S.sid], W = worldsOf(S.sid), cfg = C.normCfg(s.cfg);
    el.innerHTML = `<div class="row"><button class="btn small" id="syBack">← ${esc(t("stTitle"))}</button><h2 style="margin:0">🗺 ${esc(s.name || "")}</h2><span class="sp"></span>
        <button class="btn small" id="sySet">⚙ ${esc(t("sySettings"))}</button><button class="btn small" id="syPv">▶ ${esc(t("syPreview"))}</button>
        ${s.pub && ST ? `<button class="btn small" id="syStats">📊 ${esc(t("sstTitle"))}${ST.unseen(S.sid) ? ` <b class="sstbadge" title="${esc(t("sstTRep"))}">📥 ${ST.unseen(S.sid)}</b>` : ""}</button>` : ""}<button class="btn small ${s.pub ? "" : "acc"}" id="syPub">${s.pub ? "🔄 " + esc(t("syRepub")) : "📤 " + esc(t("syPublish"))}</button><button class="btn small" id="syMore">⋯</button></div>
      <div class="sychips">${s.curso ? `<span class="chip">🎓 ${esc(t("syCursoN", { n: s.curso }))}</span>` : ""}<span class="chip">👥 ${esc(groupNames(s) || t("syNoGroups"))}</span>
        <span class="chip">❤ ${esc(livesTxt(cfg.lives))}</span><span class="chip">🔥 ${esc(streakTxt(cfg.streak))}</span><span class="chip">⭐ ${cfg.stars.join(" / ")} %</span>
        <span class="chip ${s.pub ? (pubStale(s) ? "warn" : "okc") : ""}">${s.pub ? (pubStale(s) ? "⚠ " + esc(t("syPubStale")) : "✔ " + esc(t("syPubOk", { d: new Date(s.pubAt).toLocaleString() }))) : "✏ " + esc(t("syNotPub"))}</span></div>
      ${s.pub ? openPanel(s, W) : ""}
      <div class="row" style="margin:12px 0 4px"><h3 style="margin:0">🏝 ${esc(t("syWorlds"))} (${W.length})</h3><span class="sp"></span>
        <button class="btn small" id="syWImp">⬆ ${esc(t("import"))}</button><button class="btn small" id="syWLib">⚡ ${esc(t("syFromSets"))}</button><button class="btn acc small" id="syWNew">➕ ${esc(t("syNewWorld"))}</button></div>
      <div class="sywlist">${W.map((w, i) => { const c = C.SUBS.map(k => `<span title="${esc(sn(k))}">${C.SUBICO[k]} ${w.subs[k].nodes.length}</span>`).join(""), lv = C.levels(C.SUBS.flatMap(k => w.subs[k].nodes.flatMap(n => vals(n.items))));
        return `<div class="sywrow" style="--c:${w.col}"><span class="sywn">${i + 1}</span><span class="sywico" data-wed="${w.id}">${esc(w.ico)}</span><div class="syinfo"><b data-wed="${w.id}">${esc(w.name)}</b><small class="sycnt">${c}<span class="sylvs">${lv.map((n, k) => n ? lvTag(k + 1, true).replace("</span>", ` ${n}</span>`) : "").join("")}</span></small></div>
          <div class="syacts"><button class="btn icon small" data-wup="${i}" ${i ? "" : "disabled"} title="↑">↑</button><button class="btn icon small" data-wdn="${i}" ${i < W.length - 1 ? "" : "disabled"} title="↓">↓</button>
          <button class="btn small acc" data-wed="${w.id}">✏</button><button class="btn small" data-wmenu="${w.id}">⋯</button></div></div>`; }).join("")
        || `<div class="syempty"><p>${esc(t("syNoWorlds"))}</p><button class="btn acc" id="syTemas">🏫 ${esc(t("syTemasBtn"))}</button></div>`}</div>`;
    $("syBack").onclick = () => go("list"); $("sySet").onclick = () => settingsModal(S.sid); $("syPub").onclick = () => publish(S.sid);
    el.querySelectorAll("[data-og]").forEach(b => b.onclick = () => toggleOpen(S.sid, b.dataset.og, b.dataset.ow, b.classList.contains("on")));
    el.querySelectorAll("[data-oall]").forEach(b => b.onclick = () => openAll(S.sid, b.dataset.oall, W)); $("syPv").onclick = () => { S.pv = { w: "", s: "" }; go("preview"); };
    $("syMore").onclick = e => { e.stopPropagation(); storyMenu($("syMore"), S.sid); };
    if ($("syStats")) $("syStats").onclick = () => ST.open(S.sid);
    $("syWNew").onclick = () => newWorld(); $("syWImp").onclick = () => importModal(); $("syWLib").onclick = () => fromSetsModal(null);
    if ($("syTemas")) $("syTemas").onclick = async () => { await addTemas(S.sid); toast("🏫 " + t("syTemasOk")); };
    el.querySelectorAll("[data-wed]").forEach(b => b.onclick = () => openWorld(b.dataset.wed));
    el.querySelectorAll("[data-wmenu]").forEach(b => b.onclick = e => { e.stopPropagation(); worldMenu(b, b.dataset.wmenu); });
    const mv = async (i, d) => { const ids = worldIds(S.sid); [ids[i], ids[i + d]] = [ids[i + d], ids[i]]; S.st[S.sid].order = ids; await saveStory(S.sid, { order: ids }); };
    el.querySelectorAll("[data-wup]").forEach(b => b.onclick = () => mv(+b.dataset.wup, -1));
    el.querySelectorAll("[data-wdn]").forEach(b => b.onclick = () => mv(+b.dataset.wdn, 1));
  }
  const livesTxt = l => l.mode === "none" ? t("syLivesNone") : l.mode === "global" ? t("syLivesGlobalTxt", { n: l.n, m: l.refill }) : t("syLivesLessonTxt", { n: l.n });
  const streakTxt = k => k.mode === "none" ? t("syStreakNone") : k.mode === "day" ? t("syStreakDayTxt") + (k.skipWe ? " · " + t("syStreakSkipWe") : "") : t("syStreakWeekTxt", { n: k.n });
  function worldMenu(anchor, wid) {
    const w = S.w[wid]; if (!w) return;
    openMenu(anchor, [
      { label: "✏ " + t("edit"), run: () => openWorld(wid) }, { label: "▶ " + t("syPreview"), run: () => { S.pv = { w: wid, s: "" }; go("preview"); } },
      { label: "⧉ " + t("duplicate"), run: async () => { const n = clone(w); n.name += " (" + t("copyOf") + ")"; await newWorldRec(S.sid, n); toast("⧉ " + n.name); } },
      { label: "💾 " + t("syExport"), run: () => exportWorld(wid) },
      { label: "🗑 " + t("delete"), bad: true, run: async () => { if (!await confirmBox(t("syDelWorldQ", { name: w.name || "" }), t("delete"))) return;
        await B.remove(P(`story/w/${S.sid}/${wid}`)); await saveStory(S.sid, { order: worldIds(S.sid).filter(x => x !== wid) }); } }]);
  }
  async function newWorld() {
    const k = await openModal(`<h2>➕ ${esc(t("syNewWorld"))}</h2><div class="sybig">
        <button class="extpl" data-k="empty"><span>🏝</span><b>${esc(t("syWEmpty"))}</b><small>${esc(t("syWEmptyH"))}</small></button>
        <button class="extpl" data-k="sets"><span>⚡</span><b>${esc(t("syFromSets"))}</b><small>${esc(t("syFromSetsH"))}</small></button>
        <button class="extpl" data-k="json"><span>⬆</span><b>${esc(t("syFromJson"))}</b><small>${esc(t("syFromJsonH"))}</small></button></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`, { wide: true, onOpen: (m, done) => m.querySelectorAll("[data-k]").forEach(b => b.onclick = () => done(b.dataset.k)) });
    if (k === "empty") { const n = worldIds(S.sid).length; const id = await newWorldRec(S.sid, { name: t("syWorldN", { n: n + 1 }), ico: ICONS[n % ICONS.length], col: COLS[n % COLS.length] }); openWorld(id); }
    else if (k === "sets") setTimeout(() => fromSetsModal(null), 50);
    else if (k === "json") setTimeout(() => importModal(), 50);
  }

  /* ---------- 12C · publicar para los alumnos ----------
     Copia: story/{t}/{stId}/m (meta), /w/{wId} (mundos completos; las flashcards con su baraja), /vid/{vid} (vídeos), storyimg/{t}/{stId}/{img}, storyl/{t}/{grp}/{stId} (índice por grupo).
     story/{t}/{stId}/open/{grp}/{wId} = mundo abierto (no se toca al volver a publicar). */
  const pubStale = s => s.pub && (s.updatedAt || 0) > (s.pubAt || 0) + 1500 || Object.values(S.w).some(w => (w.updatedAt || 0) > (s.pubAt || 0) + 1500);
  const PUB = p => `story/${V.user.uid}/${p}`;
  async function publish(sid) {
    const s = S.st[sid]; if (!s) return;
    if (!Object.keys(s.groups || {}).length) { toast(t("syPubNoGroups"), true); return settingsModal(sid); }
    toast("📤 " + t("syPublishing"));
    try {
      const ws = await B.get(P("story/w/" + sid)) || {}, ids = [...vals(s.order).filter(id => ws[id]), ...Object.keys(ws).filter(id => !vals(s.order).includes(id))];
      const cfg = C.normCfg(s.cfg), imgs = new Set(), vids = {}, worlds = {}, meta = [];
      for (const id of ids) {
        const w = C.normWorld(ws[id]);
        for (const sub of C.SUBS) for (const n of w.subs[sub].nodes) {
          vals(n.items).forEach(q => { if (q.img) imgs.add(q.img); });
          if (n.k === "cards" && n.set && window.VL) { const cs = (await VL.wordCards([n.set])).map(c => ({ a: ((c.art ? c.art + " " : "") + c.es).trim(), b: c[cfg.langB] || c.et || c.en || c.ru || "", img: c.img || "" })); n.cards = cs; cs.forEach(c => { if (c.img) imgs.add(c.img); }); }
          if (n.k === "game" && !vals(n.items).length) n.items = C.subWords(w, sub);
          vals(n.k === "game" ? n.items : []).forEach(x => { if (x.img) imgs.add(x.img); });
          if (n.k === "video" && n.vid && !vids[n.vid]) { const v = await B.get(P("videos/v/" + n.vid)); if (v) vids[n.vid] = { name: v.name || "", vid: v, imgs: await B.get(P("videos/i/" + n.vid)) || {} }; }
        }
        worlds[id] = clone(w);
        meta.push({ id, name: w.name, ico: w.ico, col: w.col, ord: C.subOrder(w, id), n: Object.fromEntries(C.SUBS.map(k => [k, w.subs[k].nodes.length])), ...(w.lives ? { lives: w.lives } : {}) });
      }
      const old = await B.get(PUB(sid + "/m")), now = B.now();
      const m = { name: s.name || "", curso: s.curso || "", groups: s.groups || {}, cfg, worlds: meta, v: ((old && old.v) || 0) + 1, at: now };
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
    return `<div class="syopen"><h3>🔓 ${esc(t("syOpenT"))}</h3><p class="muted" style="margin:0 0 6px;font-size:13px">${esc(t("syOpenH"))}</p>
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
        <label>🌍 ${esc(t("syLangB"))} ${sel("ssL", [["et", "Eesti"], ["en", "English"], ["ru", "Русский"]], c.langB)}</label></div>
      <label class="lbl">👥 ${esc(t("syGroups"))}</label><div class="sygrp">${G.map(g => `<label><input type="checkbox" data-g="${g.id}" ${(s.groups || {})[g.id] ? "checked" : ""}> ${esc(g.name)}</label>`).join("") || `<span class="muted">${esc(t("syNoGroupsYet"))}</span>`}</div>
      <label class="lbl">⭐ ${esc(t("syStars"))}</label><div class="row">${c.stars.map((v, i) => `<label>${"★".repeat(i + 1)} <input class="field num" type="number" min="1" max="100" data-st="${i}" value="${v}"> %</label>`).join("")}</div>
      <label class="lbl">❤ ${esc(t("syLives"))}</label><div class="row">${sel("ssLm", [["none", t("syLivesNone")], ["lesson", t("syLivesLesson")], ["global", t("syLivesGlobal")]], c.lives.mode)}
        <label>${esc(t("syLivesN"))} <input class="field num" type="number" min="1" max="10" id="ssLn" value="${c.lives.n}"></label>
        <label id="ssLrW">${esc(t("syLivesRefill"))} <input class="field num" type="number" min="1" max="1440" id="ssLr" value="${c.lives.refill}"> min</label></div>
      <label class="lbl">🔥 ${esc(t("syStreak"))}</label><div class="row">${sel("ssKm", [["none", t("syStreakNone")], ["day", t("syStreakDay")], ["week", t("syStreakWeek")]], c.streak.mode)}
        <label id="ssKnW">${esc(t("syStreakN"))} <input class="field num" type="number" min="1" max="30" id="ssKn" value="${c.streak.n}"></label>
        <label id="ssKwW"><input type="checkbox" id="ssKw" ${c.streak.skipWe ? "checked" : ""}> ${esc(t("syStreakSkipWe"))}</label></div>
      <div class="row"><label>´ ${esc(t("syTildeFrom"))} ${sel("ssT", [[1, "N1"], [2, "N2"], [3, "N3"], [4, "N4"], [5, t("syNever")]], c.tildeFrom)}</label>
        <label><input type="checkbox" id="ssR" ${c.rank ? "checked" : ""}> 🏆 ${esc(t("syRank"))}</label></div>
      <label class="row"><input type="checkbox" id="ssRew" ${c.rew ? "checked" : ""}> 🎁 ${esc(t("syRew"))}</label><p class="muted" style="font-size:13px;margin:0 0 6px">${esc(t("syRewH"))}</p>
      <div class="row"><label><input type="checkbox" id="ssSL" ${c.shop.lives ? "checked" : ""}> 🛒 ${esc(t("syShopLives"))}</label><label>🪙 <input class="field num" type="number" min="1" max="500" id="ssSP" value="${c.shop.price}"></label></div>
      <p class="muted" style="font-size:13px">${esc(t("sySetNote"))}</p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="ssOk">💾 ${esc(t("save"))}</button></div>`,
      { wide: true, onOpen: (m, done) => {
        const vis = () => { const lm = m.querySelector("#ssLm").value, km = m.querySelector("#ssKm").value;
          m.querySelector("#ssLn").parentNode.style.display = lm === "none" ? "none" : ""; m.querySelector("#ssLrW").style.display = lm === "global" ? "" : "none";
          m.querySelector("#ssKnW").style.display = km === "week" ? "" : "none"; m.querySelector("#ssKwW").style.display = km === "day" ? "" : "none"; };
        m.querySelector("#ssLm").onchange = vis; m.querySelector("#ssKm").onchange = vis; vis();
        m.querySelector("#ssOk").onclick = () => { const g = {}; m.querySelectorAll("[data-g]").forEach(i => { if (i.checked) g[i.dataset.g] = true; });
          const st = [...m.querySelectorAll("[data-st]")].map(i => +i.value);
          done({ name: m.querySelector("#ssN").value.trim() || s.name, curso: m.querySelector("#ssC").value, groups: g,
            cfg: C.normCfg({ stars: st, langB: m.querySelector("#ssL").value, lives: { mode: m.querySelector("#ssLm").value, n: +m.querySelector("#ssLn").value, refill: +m.querySelector("#ssLr").value },
              streak: { mode: m.querySelector("#ssKm").value, n: +m.querySelector("#ssKn").value, skipWe: m.querySelector("#ssKw").checked }, tildeFrom: +m.querySelector("#ssT").value, rank: m.querySelector("#ssR").checked, rew: m.querySelector("#ssRew").checked, shop: { lives: m.querySelector("#ssSL").checked, price: +m.querySelector("#ssSP").value } }) }); }; } });
    if (!r) return;
    const st = [...r.cfg.stars]; if (!(st[0] <= st[1] && st[1] <= st[2])) toast(t("syStarsBad"), true);
    await saveStory(sid, r); Object.assign(S.st[sid], r); toast("💾 " + r.name); render();
  }

  /* ---------- un mundo: submundos y nodos ---------- */
  function openWorld(wid) {
    if (!S.w[wid]) return;
    S.wid = wid; S.W = C.normWorld(clone(S.w[wid])); S.sub = "voc"; S.view = "world"; render(); window.scrollTo(0, 0);
  }
  function renderWorld(el) {
    const W = S.W, ord = C.subOrder(W, S.wid), lv = C.levels(C.SUBS.flatMap(k => W.subs[k].nodes.flatMap(n => vals(n.items))));
    if (!ord.includes(S.sub)) S.sub = "voc";
    el.innerHTML = `<div class="row"><button class="btn small" id="swBack">← ${esc((S.st[S.sid] || {}).name || "")}</button><span class="sp"></span>
        <button class="btn small" id="swPv">▶ ${esc(t("syPreview"))}</button><button class="btn small" id="swMore">⋯</button></div>
      <div class="row swhead" style="--c:${W.col}"><button class="swico" id="swIco" title="${esc(t("syIcon"))}">${esc(W.ico)}</button>
        <input class="field" id="swName" maxlength="80" value="${esc(W.name)}" style="flex:1;min-width:180px;font-size:20px;font-weight:700">
        <input type="color" id="swCol" value="${W.col}" title="${esc(t("syColor"))}">
        <label>${esc(t("syOrder34"))} <select class="field" id="swO">${["rand", "read", "listen"].map(k => `<option value="${k}"${W.order34 === k ? " selected" : ""}>${esc(t("syO_" + k))}</option>`).join("")}</select></label>
        <label>❤ <select class="field" id="swL"><option value="">${esc(t("syLivesInherit"))}</option>${["none", "lesson", "global"].map(k => `<option value="${k}"${W.lives && W.lives.mode === k ? " selected" : ""}>${esc(t(k === "none" ? "syLivesNone" : k === "lesson" ? "syLivesLesson" : "syLivesGlobal"))}</option>`).join("")}</select></label>
        ${W.lives ? `<label>× <input class="field num" type="number" min="1" max="10" id="swLn" value="${W.lives.n}"></label>` : ""}</div>
      <div class="sylvbar">${esc(t("syBank"))}: ${lv.map((n, k) => lvTag(k + 1, true).replace("</span>", ` ${n}</span>`)).join(" ")}</div>
      <div class="subtabs sysubs">${ord.map((k, i) => { const n = k === "final" ? "" : ` <small>${W.subs[k].nodes.length}</small>`;
        return `<button class="tab${S.sub === k ? " on" : ""}" data-sub="${k}">${i + 1} · ${C.SUBICO[k]} ${esc(sn(k))}${n}</button>`; }).join("")}</div>
      ${W.order34 === "rand" && (S.sub === "read" || S.sub === "listen") ? `<p class="muted" style="margin:0 0 8px;font-size:13px">🎲 ${esc(t("syRandNote"))}</p>` : ""}
      <div id="swBody"></div>`;
    $("swBack").onclick = () => go("story"); $("swPv").onclick = async () => { await saveW(true); S.pv = { w: S.wid, s: "" }; go("preview"); };
    $("swMore").onclick = e => { e.stopPropagation(); openMenu($("swMore"), [{ label: "💾 " + t("syExport"), run: async () => { await saveW(true); exportWorld(S.wid); } },
      { label: "⬆ " + t("syImpNodes"), run: () => importModal(true) }, { label: "🤖 " + t("vdGptBtn"), run: () => gptHelp() }]); };
    $("swIco").onclick = e => { e.stopPropagation(); openMenu($("swIco"), ICONS.map(i => ({ label: i, run: () => { W.ico = i; saveW(); render(); } }))); };
    $("swName").oninput = e => { W.name = e.target.value; saveW(); };
    $("swCol").oninput = e => { W.col = e.target.value; saveW(); el.querySelector(".swhead").style.setProperty("--c", W.col); };
    $("swO").onchange = e => { W.order34 = e.target.value; saveW(); render(); };
    $("swL").onchange = e => { const v = e.target.value; if (v) W.lives = C.normLives({ mode: v, n: W.lives ? W.lives.n : 3 }); else delete W.lives; saveW(); render(); };
    if ($("swLn")) $("swLn").onchange = e => { W.lives.n = Math.max(1, Math.min(10, +e.target.value || 3)); saveW(); };
    el.querySelectorAll("[data-sub]").forEach(b => b.onclick = () => { S.sub = b.dataset.sub; render(); });
    if (S.sub === "final") renderFinal($("swBody")); else renderNodes($("swBody"), S.sub);
  }
  function nodeSummary(n) {
    if (C.KINDS[n.k].items) { const c = C.levels(n.items), bad = vals(n.items).filter(q => C.need(q)).length;
      return `${esc(t("syNQ", { n: vals(n.items).length }))} ${c.map((x, k) => x ? lvTag(k + 1, true).replace("</span>", ` ${x}</span>`) : "").join("")}${bad ? ` <span class="sywarn">⚠ ${bad}</span>` : ""}${n.k === "read" && n.text ? ` · 📄 ${n.text.split(/\s+/).length} ${esc(t("syWordsW"))}` : ""}${n.k === "listen" ? ` · ${n.yt ? "▶ YouTube" : "🔊 " + esc(t("syTTS"))}` : ""}`; }
    if (n.k === "game") return `${esc(t("exT_" + n.tpl))} · ${n.items ? esc(t("syNWords", { n: n.items.length })) : esc(t("syAutoWords"))}`;
    if (n.k === "video") return n.vid ? esc(videoName(n.vid) || "🎬") : n.yt ? "▶ YouTube" : `<span class="sywarn">⚠ ${esc(t("syNoVideo"))}</span>`;
    if (n.k === "cards") { const r = setRow(n.set); return r ? esc(r.name) + ` (${r.n})` : `<span class="sywarn">⚠ ${esc(t("syNoSet"))}</span>`; }
    return esc(t("syChestH"));
  }
  function renderNodes(box, sub) {
    const L = S.W.subs[sub].nodes;
    box.innerHTML = `<div class="row"><span class="muted">${esc(t("syH_" + sub))}</span><span class="sp"></span>
        ${sub === "voc" ? `<button class="btn small" id="snGen">⚡ ${esc(t("syFromSets"))}</button>` : ""}<button class="btn acc small" id="snAdd">➕ ${esc(t("syAddNode"))}</button></div>
      <div class="synodes">${L.map((n, i) => `<div class="synrow k-${n.k}"><span class="synn">${i + 1}</span><span class="synico" data-ned="${i}">${C.KINDS[n.k].ico}</span>
        <div class="syinfo"><b data-ned="${i}">${esc(n.name || kn(n.k))}</b><small>${esc(kn(n.k))} · ${nodeSummary(n)}</small></div>
        <div class="syacts"><button class="btn icon small" data-nup="${i}" ${i ? "" : "disabled"}>↑</button><button class="btn icon small" data-ndn="${i}" ${i < L.length - 1 ? "" : "disabled"}>↓</button>
          ${n.k !== "chest" ? `<button class="btn small" data-nplay="${i}" title="${esc(t("vdTest"))}">▶</button>` : ""}<button class="btn small acc" data-ned="${i}">✏</button><button class="btn small" data-nmenu="${i}">⋯</button></div></div>`).join("")
        || `<div class="syempty"><p>${esc(t("syNoNodes"))}</p></div>`}</div>`;
    box.querySelector("#snAdd").onclick = e => { e.stopPropagation(); addMenu(box.querySelector("#snAdd"), sub); };
    if (box.querySelector("#snGen")) box.querySelector("#snGen").onclick = () => fromSetsModal(S.wid);
    box.querySelectorAll("[data-ned]").forEach(b => b.onclick = () => editNode(sub, +b.dataset.ned));
    box.querySelectorAll("[data-nplay]").forEach(b => b.onclick = async () => { await saveW(true); playNode(S.W, sub, L[+b.dataset.nplay]); });
    const mv = (i, d) => { [L[i], L[i + d]] = [L[i + d], L[i]]; saveW(); render(); };
    box.querySelectorAll("[data-nup]").forEach(b => b.onclick = () => mv(+b.dataset.nup, -1));
    box.querySelectorAll("[data-ndn]").forEach(b => b.onclick = () => mv(+b.dataset.ndn, 1));
    box.querySelectorAll("[data-nmenu]").forEach(b => b.onclick = e => { e.stopPropagation(); const i = +b.dataset.nmenu;
      openMenu(b, [{ label: "✏ " + t("edit"), run: () => editNode(sub, i) },
        { label: "⧉ " + t("duplicate"), run: () => { const c = clone(L[i]); c.id = rid(); c.name = (c.name || kn(c.k)) + " (" + t("copyOf") + ")"; L.splice(i + 1, 0, c); saveW(); render(); } },
        ...C.SUBS.filter(s => s !== sub).map(s => ({ label: "➜ " + C.SUBICO[s] + " " + sn(s), run: () => { S.W.subs[s].nodes.push(L.splice(i, 1)[0]); saveW(); render(); toast("➜ " + sn(s)); } })),
        { label: "🗑 " + t("delete"), bad: true, run: async () => { if (await confirmBox(t("syDelNodeQ", { name: L[i].name || kn(L[i].k) }), t("delete"))) { L.splice(i, 1); saveW(); render(); } } }]); });
  }
  function addMenu(anchor, sub) {
    const ks = ["lesson", ...(sub === "read" ? ["read"] : []), ...(sub === "listen" ? ["listen"] : []), "video", "game", "cards", "chest", ...(sub !== "read" ? ["read"] : []), ...(sub !== "listen" ? ["listen"] : [])];
    openMenu(anchor, ks.map(k => ({ label: C.KINDS[k].ico + " " + kn(k), run: () => {
      const n = C.normNode({ k, name: k === "chest" ? kn(k) : "", tpl: "globos" }); S.W.subs[sub].nodes.push(n); saveW(); render();
      if (k !== "chest") editNode(sub, S.W.subs[sub].nodes.length - 1, true); } })));
  }

  /* ---------- Pruebas finales ---------- */
  function renderFinal(box) {
    const F = S.W.final, bk = C.bank(S.W), cnt = [1, 2, 3, 4].map(l => bk[l].length);
    box.innerHTML = `<p class="muted">${esc(t("syFinalH"))}</p>
      <div class="syfinal">${[0, 1, 2, 3].map(i => `<div class="syptest"><b>🏁 P${i + 1}</b><small>${esc(t("syPLv" + (i + 1)))}</small>
        <label>${esc(t("syQuestions"))} <input class="field num" type="number" min="3" max="30" data-pt="${i}" value="${F.tests[i]}"></label>
        ${cnt[i] ? "" : `<span class="sywarn">⚠ ${esc(t("syNoLv", { n: i + 1 }))}</span>`}</div>`).join("")}
      <div class="syptest boss"><b>👹 ${esc(t("stBoss"))}</b><small>${esc(t("syBossH"))}</small>
        <label>${esc(t("syBossMode"))} <select class="field" id="sfM">${C.BOSS.map(k => `<option value="${k}"${F.boss.mode === k ? " selected" : ""}>${esc(t("syBoss_" + k))}</option>`).join("")}</select></label>
        <label>${esc(t("syQuestions"))} <input class="field num" type="number" min="5" max="40" id="sfN" value="${F.boss.n}"></label>
        <label>${esc(t("syPass"))} <input class="field num" type="number" min="30" max="100" id="sfP" value="${F.boss.pass}"> %</label>
        ${F.boss.mode !== "test" ? `<label>🤖 <select class="field" id="sfL">${["easy", "mid", "hard"].map(k => `<option value="${k}"${F.boss.lvl === k ? " selected" : ""}>${esc(t("syBot_" + k))}</option>`).join("")}</select></label>` : ""}</div></div>
      <p class="muted" style="font-size:13px">${esc(t("syFinalNote"))}</p>`;
    box.querySelectorAll("[data-pt]").forEach(i => i.onchange = () => { F.tests[+i.dataset.pt] = Math.max(3, Math.min(30, +i.value || 8)); saveW(); });
    $("sfM").onchange = e => { F.boss.mode = e.target.value; saveW(); render(); };
    $("sfN").onchange = e => { F.boss.n = Math.max(5, Math.min(40, +e.target.value || 15)); saveW(); };
    $("sfP").onchange = e => { F.boss.pass = Math.max(30, Math.min(100, +e.target.value || 70)); saveW(); };
    if ($("sfL")) $("sfL").onchange = e => { F.boss.lvl = e.target.value; saveW(); };
  }

  /* ======================= editor de un nodo ======================= */
  let VIDS = {};
  const videoName = id => (VIDS[id] || {}).name || "";
  async function loadVids() { try { VIDS = await B.get(P("videos/v")) || {}; } catch (e) { VIDS = {}; } }
  const setRow = id => (window.VL ? VL.setRows() : []).find(r => r.id === id);
  const thumbs = {};
  async function thumb(k) { if (!k) return ""; if (thumbs[k] == null) thumbs[k] = await V.getImg(k) || ""; return thumbs[k]; }
  async function editNode(sub, idx, fresh) {
    const orig = S.W.subs[sub].nodes[idx]; if (!orig) return;
    const N = clone(orig); N.items = vals(N.items);
    await loadVids(); await Promise.all(N.items.map(q => thumb(q.img)));
    const isQ = !!C.KINDS[N.k].items, langB = C.normCfg((S.st[S.sid] || {}).cfg).langB.toUpperCase();
    const body = () => `<h2>${C.KINDS[N.k].ico} ${esc(kn(N.k))}</h2>
      <div class="row"><input class="field" id="neName" maxlength="80" style="flex:1;min-width:200px;font-size:18px" placeholder="${esc(t("syNodeNamePh"))}" value="${esc(N.name)}"></div>
      ${N.k === "read" ? `<label class="lbl">📄 ${esc(t("syReadText"))}</label><textarea class="field w" id="neText" rows="8" placeholder="${esc(t("syReadTextPh"))}">${esc(N.text || "")}</textarea>` : ""}
      ${N.k === "listen" ? `<label class="lbl">🔊 ${esc(t("syListenText"))}</label><textarea class="field w" id="neText" rows="5" placeholder="${esc(t("syListenTextPh"))}">${esc(N.text || "")}</textarea>
        <div class="row"><label>${esc(t("syVoice"))} <select class="field" id="neLang">${["es", "et", "en", "ru"].map(l => `<option value="${l}"${(N.lang || "es") === l ? " selected" : ""}>${l.toUpperCase()}</option>`).join("")}</select></label>
          <button class="btn small" id="neSay">🔊 ${esc(t("syListenTry"))}</button></div>
        <label class="lbl">▶ ${esc(t("syListenYt"))}</label><div class="row"><input class="field" id="neYt" style="flex:1;min-width:220px" placeholder="https://youtu.be/…" value="${esc(N.yt || "")}">
          <label>${esc(t("syFrom"))} <input class="field num" type="number" min="0" id="neA" value="${N.a || 0}"> s</label><label>${esc(t("syTo"))} <input class="field num" type="number" min="0" id="neB" value="${N.b || 0}"> s</label></div>` : ""}
      ${N.k === "video" ? `<label class="lbl">🎬 ${esc(t("syVideoPick"))}</label><select class="field w" id="neVid"><option value="">—</option>${Object.entries(VIDS).sort((a, b) => (a[1].name || "").localeCompare(b[1].name || "", "es")).map(([id, v]) => `<option value="${id}"${N.vid === id ? " selected" : ""}>${esc(v.name || id)}</option>`).join("")}</select>
        <label class="lbl">${esc(t("syVideoYt"))}</label><input class="field w" id="neYt" placeholder="https://youtu.be/…" value="${esc(N.vid ? "" : N.yt || "")}"><p class="muted" style="font-size:13px">${esc(t("syVideoH"))}</p>` : ""}
      ${N.k === "game" ? `<div class="row"><label>🎮 ${esc(t("syGameTpl"))} <select class="field" id="neTpl">${C.GAMES.map(k => `<option value="${k}"${N.tpl === k ? " selected" : ""}>${esc(t("exT_" + k))}</option>`).join("")}</select></label>
          <label><input type="checkbox" id="neAuto" ${N.items.length ? "" : "checked"}> ${esc(t("syGameAuto"))}</label><button class="btn small" id="neTry">▶ ${esc(t("vdTest"))}</button></div>
        <div id="neOwn" style="${N.items.length ? "" : "display:none"}"><label class="lbl">${esc(t("syGameOwn", { l: langB }))}</label><textarea class="field w" id="neWords" rows="7" placeholder="el perro = koer">${esc(N.items.map(x => x.a + (x.b ? " = " + x.b : "")).join("\n"))}</textarea></div>` : ""}
      ${N.k === "cards" ? `<label class="lbl">🃏 ${esc(t("sySetPick"))}</label><select class="field w" id="neSet"><option value="">—</option>${(window.VL ? VL.setRows() : []).map(r => `<option value="${r.id}"${N.set === r.id ? " selected" : ""}>${esc((r.path ? r.path + " › " : "") + r.name)} (${r.n})</option>`).join("")}</select>` : ""}
      ${N.k === "chest" ? `<p class="muted">${esc(t("syChestH"))}</p>` : ""}
      ${isQ ? `<div class="row" style="margin-top:12px"><h3 style="margin:0">❓ ${esc(t("syQuestionsT"))} (${N.items.length})</h3><span class="sp"></span>
          <button class="btn small" id="neTryL">▶ ${esc(t("vdTest"))}</button><button class="btn small" id="neLib">⚡ ${esc(t("syQFromSet"))}</button><button class="btn small" id="nePaste">📋 ${esc(t("syQPaste"))}</button><button class="btn small acc" id="neAdd">➕ ${esc(t("syAddQ"))}</button></div>
        <div class="syqs">${N.items.map((q, i) => qRow(q, i, langB)).join("") || `<p class="muted">${esc(t("syNoQs"))}</p>`}</div>` : ""}
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="neOk">💾 ${esc(t("save"))}</button></div>`;
    const read = m => {
      const v = s => m.querySelector(s); N.name = v("#neName").value.trim();
      if (v("#neText")) N.text = v("#neText").value; if (v("#neLang")) N.lang = v("#neLang").value;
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
          const tag = row.querySelector(".syqlv"); if (tag) tag.innerHTML = lvTag(C.lvOf(it), !(it.lv >= 1)); }));
        if (q("#neSay")) q("#neSay").onclick = () => { read(m); speak(N.text, N.lang); };
        if (q("#neAuto")) q("#neAuto").onchange = e => { q("#neOwn").style.display = e.target.checked ? "none" : ""; if (!e.target.checked && !q("#neWords").value.trim()) q("#neWords").value = C.subWords(S.W, sub).map(x => x.a + (x.b ? " = " + x.b : "")).join("\n"); };
        if (q("#neTry")) q("#neTry").onclick = () => { read(m); playGame(S.W, sub, out()); };
        if (q("#neTryL")) q("#neTryL").onclick = () => { read(m); playNode(S.W, sub, out()); };
        q("#neOk").onclick = () => { read(m); done(out()); };
      };
      wire();
    });
    if (!r) { if (fresh && !orig.name && !vals(orig.items).length && orig.k !== "chest") { S.W.subs[sub].nodes.splice(idx, 1); saveW(); render(); } return; }
    if (r.k === "video" && !r.vid && r.yt) { const id = await makeVideo(r.yt, r.name); if (id) { r.vid = id; await loadVids(); } else toast(t("vdBadUrl"), true); }
    if (!r.name) r.name = r.k === "game" ? kn("game") + " · " + t("exT_" + r.tpl) : r.k === "video" && r.vid ? videoName(r.vid) : "";
    S.W.subs[sub].nodes[idx] = r; saveW(); render(); toast("💾 " + (r.name || kn(r.k)));
  }
  /* una fila de pregunta con los campos de su tipo */
  function qRow(q, i, langB) {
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
      <div class="syqf">${T.f.map(fld).join("")}</div><small class="syqmsg sywarn">${msg ? "⚠ " + esc(t("syNeed_" + msg)) : ""}</small><small class="muted syqhelp">${esc(t("syQH_" + q.t))}</small></div>`;
  }
  function sheet(html, onOpen) {
    return new Promise(res => {
      const ov = document.createElement("div"); ov.className = "exsheet syshe"; ov.innerHTML = `<div class="mbox wide exsheetbox"><button class="xbtn" data-close>✕</button>${html}</div>`; document.body.append(ov);
      const m = ov.firstChild; let fin = false; const done = v => { if (fin) return; fin = true; ov.remove(); document.removeEventListener("keydown", k); res(v); };
      const k = e => { if (e.key === "Escape" && !document.querySelector("#modal.on") && !document.querySelector("#menu.on")) done(null); }; document.addEventListener("keydown", k);
      m.querySelectorAll("[data-close]").forEach(b => b.onclick = () => done(null)); onOpen(m, done);
    });
  }
  async function pickImg() {
    const lib = Object.entries(V.imgs()).map(([id, m]) => ({ id, ...m })).sort((a, b) => (a.name || "").localeCompare(b.name || "", "es"));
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
    const txt = await openModal(`<h2>📋 ${esc(t("syQPaste"))}</h2><p class="muted" style="font-size:14px;white-space:pre-line">${esc(t("syQPasteH"))}</p><textarea class="field w" id="qpT" rows="10"></textarea>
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
  async function playGame(w, sub, n, onEnd) {
    if (!window.EX) return;
    const items = vals(n.items).length ? vals(n.items) : C.subWords(w, sub);
    if (items.length < 3) return toast(t("syGameFew"), true);
    const imgs = {}; for (const it of items) if (it.img && !imgs[it.img]) { const s = await V.getImg(it.img); if (s) imgs[it.img] = s; }
    EX.tryPlay({ name: n.name || t("exT_" + n.tpl), tpl: n.tpl, style: "pizarra", lang: "es", items: items.map(x => ({ a: x.a, b: x.b || x.a, img: x.img || "" })), groups: [], text: "", extra: [], diag: { img: "", pins: [] }, opts: {}, imgs }, false,
      onEnd ? r => { const tot = r.tot || (r.ok || 0) + (r.bad || 0), pct = tot ? Math.round(100 * (r.ok || 0) / tot) : 0; onEnd({ pct, ok: r.ok || 0, bad: r.bad || 0, tot, ms: r.ms || 0, out: "done" }); } : undefined);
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
  async function fromSetsModal(wid) {
    const rows = window.VL ? VL.setRows() : []; if (!rows.length) return toast(t("vdNoSets"), true);
    const r = await openModal(`<h2>⚡ ${esc(t("syFromSets"))}</h2><p class="muted" style="font-size:14px">${esc(t(wid ? "syGenInto" : "syGenNew"))}</p>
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
    if (wid) { const nodes = await gen(r.ids); S.W.subs.voc.nodes.push(...nodes); saveW(); render(); return toast("⚡ " + t("syGenOk", { n: nodes.length })); }
    const groups = r.sep ? r.ids.map(id => [id]) : [r.ids]; let last = "", n = worldIds(S.sid).length;
    for (const g of groups) { const nodes = await gen(g); const nm = rows.find(x => x.id === g[0]).name + (g.length > 1 ? " +" + (g.length - 1) : "");
      last = await newWorldRec(S.sid, { name: nm, ico: ICONS[n % ICONS.length], col: COLS[n % COLS.length], subs: { voc: { nodes } } }); n++; }
    toast("⚡ " + t("syGenWorldsOk", { n: groups.length })); if (groups.length === 1) openWorld(last); else render();
  }

  /* ======================= JSON: importar / exportar / ChatGPT ======================= */
  async function importModal(intoWorld) {
    const txt = await openModal(`<h2>⬆ ${esc(t(intoWorld ? "syImpNodes" : "syImpT"))}</h2><p class="muted" style="font-size:14px">${esc(t(intoWorld ? "syImpNodesH" : "syImpH"))}</p>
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
    const nNodes = R.worlds.reduce((a, w) => a + C.SUBS.reduce((b, s) => b + w.subs[s].nodes.length, 0), 0), nQ = R.worlds.reduce((a, w) => a + C.SUBS.reduce((b, s) => b + w.subs[s].nodes.reduce((c, n) => c + vals(n.items).length, 0), 0), 0);
    if (intoWorld && S.W) { C.SUBS.forEach(s => R.worlds.forEach(w => S.W.subs[s].nodes.push(...w.subs[s].nodes))); saveW(); render(); }
    else if (S.view === "list" || !S.sid || !S.st[S.sid] || (R.story && S.view === "list")) {
      const sid = rid(), now = B.now(), st = R.story || { name: R.worlds[0].name, curso: "" };
      await B.set(P("story/s/" + sid), { name: (st.name || R.worlds[0].name).slice(0, 80), curso: st.curso || "", groups: {}, cfg: C.CFG0(), order: [], createdAt: now, updatedAt: now });
      S.st[sid] = { name: st.name, order: [] }; S.sid = sid; watchWorlds(sid);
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
    const s = S.st[sid]; if (!s) return; const ws = await B.get(P("story/w/" + sid)) || {};
    const ids = [...vals(s.order).filter(id => ws[id]), ...Object.keys(ws).filter(id => !vals(s.order).includes(id))];
    await loadVids(); const W = ids.map(id => videoUrls(C.normWorld(ws[id])));
    dl(C.storyJSON(s, W, imgName), fname(s.name) + ".json");
  }
  async function exportWorld(wid) { const w = S.w[wid]; if (!w) return; await loadVids(); dl(C.toJSON(videoUrls(C.normWorld(w)), imgName), fname(w.name) + ".json"); }
  function videoUrls(w) { C.SUBS.forEach(s => w.subs[s].nodes.forEach(n => { if (n.k === "video" && n.vid && VIDS[n.vid]) n.yt = ((VIDS[n.vid].src || {}).url) || n.yt || ""; })); return w; }
  function gptHelp() {
    const txt = t("syGptPrompt");
    openModal(`<h2>🤖 ${esc(t("vdGptT"))}</h2><p class="muted" style="font-size:14px">${esc(t("syGptH"))}</p>
      <textarea class="field w" rows="16" readonly style="font-family:monospace;font-size:12.5px">${esc(txt)}</textarea>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("close"))}</button><button class="btn small acc" id="gpC">📋 ${esc(t("copy"))}</button></div>`,
      { wide: true, onOpen: m => { m.querySelector("#gpC").onclick = () => copyText(txt); } });
  }

  /* ======================= ▶ vista previa del alumno ======================= */
  function renderPreview(el) {
    const s = S.st[S.sid], W = worldsOf(S.sid), cfg = C.normCfg(s.cfg);
    const top = `<div class="stbanner">👁 ${esc(t("syPvBanner"))}</div>`;
    const w = W.find(x => x.id === S.pv.w);
    if (!w) {
      const pos = i => ({ x: [8, 52, 20, 64, 30, 72, 10, 54][i % 8], y: 4 + i * (86 / Math.max(1, W.length)) });
      el.innerHTML = `${top}<div class="row"><button class="btn small" id="pvBack">← ${esc(s.name || "")}</button><h2 style="margin:0">🗺 ${esc(s.name || "")}</h2><span class="sp"></span>
          <span class="stchar">🧑‍🎓 · ⭐ 0 · ❤ ${cfg.lives.mode === "none" ? "∞" : cfg.lives.n} · 🔥 0</span><button class="btn small" disabled>🔁 ${esc(t("syRepasar"))}</button></div>
        <div class="stmap" style="height:${Math.max(420, W.length * 90 + 80)}px">${W.map((x, i) => { const p = pos(i);
          return `<button class="stisle" data-pw="${x.id}" style="--c:${x.col};--x:${p.x}%;--y:${p.y}%"><span class="sti">${esc(x.ico)}</span><b>${esc(x.name)}</b><i style="--p:0%"></i></button>`; }).join("") || `<p style="padding:40px;color:#fff">${esc(t("syNoWorlds"))}</p>`}
          ${W.length > 1 ? `<svg class="stpath" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${W.map((x, i) => { const p = pos(i); return (p.x + 8) + "," + (p.y + 5); }).join(" ")}" /></svg>` : ""}</div>`;
      $("pvBack").onclick = () => go("story");
      el.querySelectorAll("[data-pw]").forEach(b => b.onclick = () => { S.pv = { w: b.dataset.pw, s: "" }; render(); window.scrollTo(0, 0); });
      return;
    }
    const ord = C.subOrder(w, w.id); if (!ord.includes(S.pv.s)) S.pv.s = "voc";
    const sub = S.pv.s, L = sub === "final" ? [...[0, 1, 2, 3].map(i => ({ id: "p" + i, k: "test", name: "P" + (i + 1) + " · N" + (i + 1), n: w.final.tests[i] })), { id: "boss", k: "boss", name: t("stBoss"), n: w.final.boss.n }] : w.subs[sub].nodes;
    el.innerHTML = `${top}<div class="row"><button class="btn small" id="pvBack">← ${esc(t("syMap"))}</button><h2 style="margin:0">${esc(w.ico)} ${esc(w.name)}</h2><span class="sp"></span>
        <button class="btn small" id="pvEd">✏ ${esc(t("edit"))}</button></div>
      <div class="subtabs stsubs">${ord.map((k, i) => `<button class="tab${sub === k ? " on" : ""}" data-ps="${k}">${i + 1} · ${C.SUBICO[k]} ${esc(sn(k))}</button>`).join("")}</div>
      <div class="stroad" style="--c:${w.col}">${L.map((n, i) => { const ico = n.k === "boss" ? (w.final.boss.mode === "flota" ? "🚢" : w.final.boss.mode === "tenis" ? "🎾" : "👹") : n.k === "test" ? "🏁" : C.KINDS[n.k].ico;
        return `<div class="stnode ${i === 0 ? "now" : ""} ${n.k === "boss" ? "boss" : n.k === "chest" ? "chest" : "lesson"}" style="--o:${Math.round(Math.sin(i * 1.1) * 90)}px"><button data-pn="${i}">${ico}</button>${i === 0 ? `<span class="stme">🧑‍🎓</span>` : ""}<small>${esc(n.name || kn(n.k))}</small></div>`; }).join("") || `<p class="muted">${esc(t("syNoNodes"))}</p>`}</div>`;
    $("pvBack").onclick = () => { S.pv = { w: "", s: "" }; render(); };
    $("pvEd").onclick = () => openWorld(w.id);
    el.querySelectorAll("[data-ps]").forEach(b => b.onclick = () => { S.pv.s = b.dataset.ps; render(); });
    el.querySelectorAll("[data-pn]").forEach(b => b.onclick = () => nodeInfo(w, sub, L[+b.dataset.pn]));
  }
  /* ▶ jugar un paso con el motor de la 12B (vista previa del profesor: no se guarda nada). ctx.onDone(res con estrellas) lo usará el alumno en la 12C */
  function heartsOf(w, cfg) { const l = w.lives || cfg.lives; return l.mode === "none" ? 0 : l.n; }
  async function playNode(w, sub, n, cfg, ctx = {}) {
    cfg = cfg || C.normCfg((S.st[S.sid] || {}).cfg);
    const done = r => { if (!r || r.out === "quit" || r.out === "empty") { ctx.onDone && ctx.onDone(r); return; }
      if (r.stars == null) r.stars = C.starsOf(r.pct || 0, cfg.stars); if (r.passed == null) r.passed = r.stars > 0;
      if (ctx.onDone) ctx.onDone(r); else if (n.k === "game" || n.k === "video") toast(`${"★".repeat(r.stars) || "☆"} · ${r.pct} %`); };
    const base = { title: n.name || kn(n.k), tildeFrom: cfg.tildeFrom, langB: cfg.langB, pool: C.allItems(w), getImg: k => (ctx.getImg || V.getImg)(k), stars: cfg.stars, hearts: heartsOf(w, cfg), onEnd: done };
    if (n.k === "lesson" || n.k === "read" || n.k === "listen")
      return VDLesson.play(Object.assign(base, { items: clone(vals(n.items)), kind: n.k, text: n.text, audio: n.k === "listen" ? { text: n.text, lang: n.lang || "es", yt: n.yt, a: n.a, b: n.b } : null }));
    if (n.k === "test") { const k = +n.id.slice(1) + 1; return VDLesson.play(Object.assign(base, { title: "🏁 P" + k, items: C.testItems(w, k, w.final.tests[k - 1]), kind: "test", requeue: false })); }
    if (n.k === "boss") { const B0 = w.final.boss;
      if (B0.mode === "test") return VDLesson.play(Object.assign(base, { title: "👹 " + t("stBoss"), items: C.bossItems(w, B0.n), kind: "boss", requeue: false, pass: B0.pass }));
      return VDLesson.boss(Object.assign(base, { title: t("syBoss_" + B0.mode), mode: B0.mode, lvl: B0.lvl, items: C.bossItems(w, 40), name: t("stBoss"),
        onEnd: r => { if (r && r.out === "done") r.stars = r.passed ? Math.max(1, r.stars) : 0; done(r); } })); }
    if (n.k === "game") return playGame(w, sub, n, done);
    if (n.k === "video") return playVideo(n, ctx, done);
    if (n.k === "cards") { if (ctx.cards) return ctx.cards(n, done); if (window.VL && n.set && setRow(n.set)) { VL.openFc(n.set); return; } return toast(t("syNoSet"), true); }
    if (n.k === "chest") { if (ctx.chest) return ctx.chest(n, done); return toast("🎁 " + t("syChestH")); }
  }
  async function playVideo(n, ctx, done) {
    if (!window.VID || !VID.runTask) return;
    let d = ctx.video ? await ctx.video(n) : null;
    if (!d && n.vid) { const v = await B.get(P("videos/v/" + n.vid)); if (v) d = { name: v.name, vid: v, imgs: await B.get(P("videos/i/" + n.vid)) || {} }; }
    if (!d) return toast(t("syNoVideo"), true);
    const ov = document.createElement("div"); ov.className = "slwrap"; ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="svX">✕</button><b>🎬 ${esc(n.name || d.name || "")}</b></div><div class="slmain" id="svBox"></div></div>`;
    document.body.append(ov); document.body.classList.add("slopen");
    let run = null; const close = r => { try { run && run.pl && run.pl.pause && run.pl.pause(); } catch (e) {} ov.remove(); if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen"); done(r); };
    ov.querySelector("#svX").onclick = () => close({ out: "quit" });
    run = VID.runTask(ov.querySelector("#svBox"), d, { onEnd: r => { const tot = (r.ok || 0) + (r.bad || 0), pct = tot ? Math.round(100 * (r.ok || 0) / tot) : 100;
      setTimeout(() => close({ pct, ok: r.ok || 0, bad: r.bad || 0, tot, ms: r.ms || 0, out: "done" }), 1500); } });
  }
  async function nodeInfo(w, sub, n) {
    if (window.VDLesson && n.k !== "chest") return playNode(w, sub, n);
    if (n.k === "test" || n.k === "boss") { const bk = C.bank(w), lv = n.k === "boss" ? 4 : +n.id.slice(1) + 1, have = [1, 2, 3, 4].filter(l => l <= lv).reduce((a, l) => a + bk[l].length, 0);
      return openModal(`<h2>${n.k === "boss" ? "👹" : "🏁"} ${esc(n.name)}</h2><p>${esc(t(n.k === "boss" ? "syPvBoss" : "syPvTest", { n: n.n, lv, have, mode: t("syBoss_" + w.final.boss.mode), pass: w.final.boss.pass }))}</p><p class="muted">${esc(t("syPv12B"))}</p><div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`); }
    await Promise.all(vals(n.items).map(q => thumb(q.img)));
    const qs = vals(n.items).map((q, i) => `<li>${C.QT[q.t].ico} <b>${esc(qn(q.t))}</b> ${lvTag(C.lvOf(q), !(q.lv >= 1))} — ${esc(qText(q))}${q.img && thumbs[q.img] ? ` <img class="sythumb" src="${thumbs[q.img]}" alt="">` : ""}</li>`).join("");
    openModal(`<h2>${C.KINDS[n.k].ico} ${esc(n.name || kn(n.k))}</h2>${n.k === "read" && n.text ? `<div class="syread">${esc(n.text)}</div>` : ""}
      ${n.k === "listen" ? `<div class="row">${n.text ? `<button class="btn small" id="niSay">🔊 ${esc(t("syListenTry"))}</button>` : ""}${n.yt ? `<span class="muted">▶ ${esc(n.yt)} (${n.a || 0}–${n.b || "…"} s)</span>` : ""}</div>` : ""}
      ${n.k === "video" ? `<p>🎬 ${esc(videoName(n.vid) || n.yt || t("syNoVideo"))}</p>` : ""}${n.k === "cards" ? `<p>🃏 ${esc((setRow(n.set) || {}).name || t("syNoSet"))}</p>` : ""}${n.k === "chest" ? `<p>🎁 ${esc(t("syChestH"))}</p>` : ""}
      ${qs ? `<ol class="syqlist">${qs}</ol>` : ""}<p class="muted">${esc(t("syPv12B"))}</p><div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { wide: true, onOpen: m => { const b = m.querySelector("#niSay"); if (b) b.onclick = () => speak(n.text, n.lang); } });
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
  return { render, teacherOn, teacherOff, relang, leave: () => saveW(true), playNode, _S: S, _C: C };
};
