/* VD Manager · Ejercicios (Fase 11E, modelo Wordwall). index.html lo arranca con VDEx(VDM) → window.EX. El motor está en js/ex-core.js.
   Datos:
     teachers/{uid}/ex/{id}        ejercicio {name, tpl, style, lang, items, groups, text, extra, diag, opts, createdAt, updatedAt, com?}
     teachers/{uid}/tasks/{code}   tareas y enlaces publicados {kind:"ex"|"video", id, name, named, due, at}
     pub/fc/{code}                 copia publicada {owner, kind:"ex2"|"vtask", name, cards:[0], named, due, ex|vid, imgs}
     pub/res/{code}/{uid}          resultado del alumno {n, s, ok, bad, tot, ms, at, tries, reps?, d}
     com/{id}                      Comunidad {owner, oname, name, tpl, lvl, topic, n, at, ex}
   Formas de uso: ▶ jugar · 📽 pizarra · 🔗 enlace/QR (con nombre y resultados, o práctica libre) · 💾 HTML suelto · 🌍 Comunidad. */
window.VDEx = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, openMenu, rid, norm, copyText } = V;
  const X = window.VDExCore, P = p => `teachers/${V.user.uid}/${p}`;
  const CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", STYLES = ["pizarra", "aula", "anil", "noche"], LANGS = ["es", "et", "en", "ru"];
  const clone = o => JSON.parse(JSON.stringify(o == null ? null : o));
  const vals = o => Array.isArray(o) ? o.filter(x => x != null) : o ? Object.values(o) : [];
  const S = { ex: {}, tasks: {}, offs: [], box: null, q: "", play: null };
  const tn = k => (X.T[k] ? X.T[k].ico + " " : "") + t("exT_" + k);

  function teacherOn() {
    teacherOff();
    S.offs.push(B.on(P("ex"), v => { S.ex = v || {}; if (S.box && S.box.isConnected) render(S.box); if (window.s14FavRefresh) window.s14FavRefresh(); }));
    S.offs.push(B.on(P("tasks"), v => { S.tasks = v || {}; }));
  }
  function teacherOff() { S.offs.forEach(f => { try { f(); } catch (e) {} }); S.offs = []; S.ex = {}; S.tasks = {}; }
  const list = () => Object.entries(S.ex).map(([id, e]) => ({ id, ...e })).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  /* ======================= LISTA (en la sección 🧩 Ejercicios) ======================= */
  function render(box) {
    S.box = box; if (!box) return;
    const q = norm(S.q || ""), L = list().filter(e => !q || norm(e.name || "").includes(q));
    box.innerHTML = `<div class="row exlisth"><h3 style="margin:0">✨ ${esc(t("exMine"))}</h3><span class="sp"></span>
        <button class="btn small" id="exTasks">📊 ${esc(t("exTasks"))}</button><button class="btn small" id="exCom">🌍 ${esc(t("exCom"))}</button><button class="btn small" id="exMath">🧮 ${esc(t("exT_mates"))}</button><button class="btn acc" id="exNew">➕ ${esc(t("exCreate"))}</button></div>
      ${list().length > 6 ? `<input class="field" id="exQ" type="search" placeholder="${esc(t("searchPh"))}" value="${esc(S.q)}" style="max-width:320px">` : ""}
      <div class="exlist">${L.map(e => `<div class="excardt"><div class="exico" data-xplay="${e.id}">${X.T[e.tpl] ? X.T[e.tpl].ico : "🧩"}</div><div class="exinfo"><b data-xed="${e.id}">${esc(e.name || "—")}</b>
        <small>${esc(t("exT_" + e.tpl))} · ${vals(e.items).length || (e.text ? "📝" : "")} ${esc(t("exItems"))}${e.com ? " · 🌍" : ""}</small></div>
        <div class="exacts"><button class="btn small acc" data-xplay="${e.id}">▶</button><button class="btn small" data-xboard="${e.id}" title="${esc(t("exBoard"))}">📽</button><button class="btn small" data-xlink="${e.id}" title="${esc(t("exLink"))}">🔗</button><button class="btn small" data-xmenu="${e.id}">⋯</button>${V.starBtn ? V.starBtn("ex", e.id, e.fav) : ""}</div></div>`).join("")
        || `<p class="muted">${esc(t("exEmpty"))}</p>`}</div><h3 style="margin:18px 0 4px">🧩 ${esc(t("exOld"))}</h3>`;
    box.querySelectorAll("[data-xplay]").forEach(b => b.onclick = () => playId(b.dataset.xplay));
    box.querySelectorAll("[data-xboard]").forEach(b => b.onclick = () => playId(b.dataset.xboard, true));
    box.querySelectorAll("[data-xed]").forEach(b => b.onclick = () => edit(b.dataset.xed));
    box.querySelectorAll("[data-xlink]").forEach(b => b.onclick = () => publish(b.dataset.xlink));
    box.querySelectorAll("[data-xmenu]").forEach(b => b.onclick = e => { e.stopPropagation(); menu(b, b.dataset.xmenu); });
    $("exNew").onclick = () => catalog(); $("exMath").onclick = () => mathModal(); $("exCom").onclick = () => community(); $("exTasks").onclick = () => tasksModal();
    if ($("exQ")) $("exQ").oninput = e => { S.q = e.target.value; const p = e.target.selectionStart; render(box); const n = $("exQ"); n.focus(); try { n.setSelectionRange(p, p); } catch (er) {} };
  }
  function menu(anchor, id) {
    const e = S.ex[id]; if (!e) return;
    const cp = X.compat(e).filter(k => k !== e.tpl);
    openMenu(anchor, [
      { label: "✏ " + t("edit"), run: () => edit(id) }, { label: "🔀 " + t("exConvert"), run: () => convertModal(id), disabled: !cp.length },
      { label: "🔗 " + t("exLink"), run: () => publish(id) }, { label: "📊 " + t("exResults"), run: () => tasksModal(id) },
      { label: "💾 " + t("exHtml"), run: () => exportHtml(id) }, { label: "🌍 " + t(e.com ? "exComUpd" : "exComPub"), run: () => comPublish(id) },
      { label: "⧉ " + t("duplicate"), run: async () => { const n = clone(e); n.name += " (" + t("copyOf") + ")"; n.createdAt = n.updatedAt = B.now(); delete n.com; await B.set(P("ex/" + rid()), n); } },
      { label: "🗑 " + t("delete"), run: async () => { if (await confirmBox(t("exDelQ", { name: e.name }), t("delete"))) await B.remove(P("ex/" + id)); } }]);
  }

  /* 14B: lo propio de las plantillas para el ⋯ de la tarjeta del set (lo común —mover, copiar, borrar, título— lo pone la lista) */
  function menuExtra(id) {
    const e = S.ex[id]; if (!e) return [];
    const cp = X.compat(e).filter(k => k !== e.tpl);
    return [{ label: "🔀 " + t("exConvert"), run: () => convertModal(id), disabled: !cp.length }, { label: "🔗 " + t("exLink"), run: () => publish(id) }, { label: "📊 " + t("exResults"), run: () => tasksModal(id) },
      { label: "💾 " + t("exHtml"), run: () => exportHtml(id) }];      // 🌍 publicar: v0.42, en el menú común (js/com.js)
  }
  /* ======================= CATÁLOGO «➕ Crear» ======================= */
  function catalog(cb) {
    const cats = {}; X.ORDER.forEach(k => { const c = X.T[k].cat; (cats[c] = cats[c] || []).push(k); });
    return openModal(`<h2>➕ ${esc(t("exCreate"))}</h2><p class="muted" style="margin-top:0">${esc(t("exCatHelp"))}</p>
      ${Object.entries(cats).map(([c, ks]) => `<h3>${esc(t("exC_" + c))}</h3><div class="excat">${ks.map(k => `<button class="extpl" data-tpl="${k}"><span>${X.T[k].ico}</span><b>${esc(t("exT_" + k))}</b><small>${esc(t("exD_" + k))}</small></button>`).join("")}</div>`).join("")}
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { wide: true, onOpen: (m, done) => m.querySelectorAll("[data-tpl]").forEach(b => b.onclick = () => { done(b.dataset.tpl); if (cb) cb(b.dataset.tpl); else if (b.dataset.tpl === "mates") setTimeout(mathModal, 50); else setTimeout(() => edit(null, b.dataset.tpl), 50); }) });
  }

  /* ======================= EDITOR ======================= */
  const blank = tpl => ({ name: "", tpl, style: "pizarra", lang: "es", items: [{ a: "", b: "" }, { a: "", b: "" }, { a: "", b: "" }], groups: (X.T[tpl].defGroups || (X.T[tpl].cols.includes("g") ? ["", ""] : [])).slice(), text: "", extra: [], diag: { img: "", pins: [] }, opts: {} });
  async function edit(id, tpl) {
    const E = id ? Object.assign(blank(S.ex[id].tpl), clone(S.ex[id])) : blank(tpl || "cuestionario");
    E.items = vals(E.items).map(i => Object.assign({ a: "", b: "", img: "", w: [] }, i, { w: vals(i.w) })); E.groups = vals(E.groups); E.extra = vals(E.extra); E.diag = E.diag || { img: "", pins: [] }; E.diag.pins = vals(E.diag.pins); E.opts = E.opts || {};
    const thumbs = {};
    const thumb = async k => { if (!k) return ""; if (thumbs[k] == null) thumbs[k] = (E.imgs && E.imgs[k]) || await V.getImg(k) || ""; return thumbs[k]; };
    await Promise.all([...E.items.map(i => thumb(i.img)), thumb(E.diag.img)]);
    const cols = () => X.T[E.tpl].cols, tpLbl = k => t("exL_" + E.tpl + "_" + k) !== "exL_" + E.tpl + "_" + k ? t("exL_" + E.tpl + "_" + k) : t("exL_" + k);
    const body = () => {
      const c = cols(), msg = X.need(E);
      return `${id ? NAV.html("tpl", id, { propio: true }) : ""}<h2>✏ ${esc(tn(E.tpl))}</h2>
      <div class="row"><input class="field" id="xeName" maxlength="80" style="flex:1;min-width:200px;font-size:var(--t18)" placeholder="${esc(t("exNamePh"))}" value="${esc(E.name)}"></div>
      <div class="row exopts2"><label>${esc(t("exTpl"))} <select class="field" id="xeTpl">${X.ORDER.filter(k => !X.T[k].generator || k === E.tpl).map(k => `<option value="${k}"${k === E.tpl ? " selected" : ""}>${esc(tn(k))}</option>`).join("")}</select></label>
        <label>🎨 <select class="field" id="xeStyle">${STYLES.map(s => `<option value="${s}"${s === E.style ? " selected" : ""}>${esc(t("exS_" + s))}</option>`).join("")}</select></label>
        <label>🔊 <select class="field" id="xeLang">${LANGS.map(l => `<option value="${l}"${l === E.lang ? " selected" : ""}>${l.toUpperCase()}</option>`).join("")}</select></label>
        <label>⏱ <input class="field num" type="number" min="0" max="3600" id="xeTimer" value="${E.opts.timer || 0}"> s</label>
        ${E.tpl === "concurso" ? `<label>❓⏱ <input class="field num" type="number" min="5" max="120" id="xeQt" value="${E.opts.qt || 20}"> s</label>` : ""}
        ${["escribe", "deletrea"].includes(E.tpl) ? `<label><input type="checkbox" id="xeDict" ${E.opts.dict ? "checked" : ""}> 🔊 ${esc(t("exDict"))}</label>` : ""}
        ${E.tpl === "escribe" ? `<label><input type="checkbox" id="xeStrict" ${E.opts.strict ? "checked" : ""}> ${esc(t("vdStrictTilde"))}</label>` : ""}</div>
      <div class="row"><button class="btn small" id="xeConv">🔀 ${esc(t("exConvert"))}</button>${c ? `<button class="btn small" id="xeLib">📚 ${esc(t("exFromLib"))}</button><button class="btn small" id="xeAct">🎮 ${esc(t("exFromAct"))}</button><button class="btn small" id="xePaste">📋 ${esc(t("exPaste"))}</button>` : ""}</div>
      ${c.includes("g") ? `<div class="exgedit"><b>${esc(t("exGroups"))}:</b> ${E.groups.map((g, k) => `<input class="field" data-grp="${k}" value="${esc(g)}" placeholder="${esc(t("exGroup"))} ${k + 1}">`).join("")}${E.groups.length < 8 ? `<button class="btn small" id="xeGAdd">+</button>` : ""}</div>` : ""}
      ${E.tpl === "completar" ? `<label class="lbl">${esc(t("exText"))}</label><textarea class="field w" id="xeText" rows="5" placeholder="${esc(t("exTextPh"))}">${esc(E.text)}</textarea>
        <label class="lbl">${esc(t("exExtra"))}</label><input class="field w" id="xeExtra" value="${esc(E.extra.join(" | "))}" placeholder="saltar | correr">` : ""}
      ${E.tpl === "diagrama" ? `<div class="row"><button class="btn small" id="xeDImg">🖼 ${esc(t("vdImg"))}</button><span class="muted">${esc(t("exDiagH"))}</span></div>
        <div class="exdiag edit" id="xeDiag">${thumbs[E.diag.img] ? `<img src="${thumbs[E.diag.img]}" alt="">` : ""}${E.diag.pins.map((p, k) => `<span class="expin" style="left:${p.x}%;top:${p.y}%">${k + 1}</span>`).join("")}</div>
        ${E.diag.pins.map((p, k) => `<div class="vdorow"><b>${k + 1}</b><input class="field" data-pin="${k}" value="${esc(p.t)}"><button class="btn icon small" data-pdel="${k}">✕</button></div>`).join("")}` : ""}
      ${c ? `<table class="extab"><tr><th>#</th><th>${esc(tpLbl("a"))}</th>${c.includes("b") ? `<th>${esc(tpLbl("b"))}</th>` : ""}${c.includes("w") ? `<th>${esc(t("exL_w"))}</th>` : ""}${c.includes("g") ? `<th>${esc(t("exGroup"))}</th>` : ""}<th>🖼</th><th></th></tr>
        ${E.items.map((it, k) => `<tr data-r="${k}"><td>${k + 1}</td><td><input class="field" data-f="a" value="${esc(it.a)}"></td>${c.includes("b") ? `<td><input class="field" data-f="b" value="${esc(it.b)}"></td>` : ""}
          ${c.includes("w") ? `<td><input class="field" data-f="w" value="${esc(vals(it.w).join(" | "))}" placeholder="${esc(t("exAutoW"))}"></td>` : ""}
          ${c.includes("g") ? `<td><select class="field" data-f="g"><option value=""></option>${E.groups.map((g, n) => `<option value="${n}"${it.g === n || it.g === String(n) ? " selected" : ""}>${esc(g || n + 1)}</option>`).join("")}</select></td>` : ""}
          <td><button class="vdimb${it.img ? " has" : ""}" data-img="${k}">${thumbs[it.img] ? `<img src="${thumbs[it.img]}" alt="">` : "🖼"}</button></td><td><button class="btn icon small" data-del="${k}">✕</button></td></tr>`).join("")}</table>
        <button class="btn small" id="xeAdd">+ ${esc(t("exAddRow"))}</button>` : ""}
      <p class="msg ${msg ? "bad" : "ok"}" id="xeMsg">${esc(msg || "✔ " + t("exReady"))}</p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small" id="xeTry">▶ ${esc(t("vdTest"))}</button><button class="btn small acc" id="xeOk">💾 ${esc(t("save"))}</button></div>`;
    };
    const read = m => {
      const v = s => m.querySelector(s); if (v("#xeName")) E.name = v("#xeName").value.trim();
      E.style = v("#xeStyle").value; E.lang = v("#xeLang").value; E.opts.timer = Math.max(0, +v("#xeTimer").value || 0);
      if (v("#xeQt")) E.opts.qt = Math.max(5, +v("#xeQt").value || 20); if (v("#xeDict")) E.opts.dict = v("#xeDict").checked; if (v("#xeStrict")) E.opts.strict = v("#xeStrict").checked;
      m.querySelectorAll("[data-r]").forEach(tr => { const it = E.items[+tr.dataset.r]; tr.querySelectorAll("[data-f]").forEach(i => { const f = i.dataset.f; it[f] = f === "w" ? i.value.split("|").map(x => x.trim()).filter(Boolean) : f === "g" ? (i.value === "" ? null : +i.value) : i.value; }); });
      m.querySelectorAll("[data-grp]").forEach(i => E.groups[+i.dataset.grp] = i.value.trim());
      if (v("#xeText")) E.text = v("#xeText").value; if (v("#xeExtra")) E.extra = v("#xeExtra").value.split("|").map(x => x.trim()).filter(Boolean);
      m.querySelectorAll("[data-pin]").forEach(i => E.diag.pins[+i.dataset.pin].t = i.value);
    };
    const out = () => { const o = clone(E); o.items = o.items.filter(i => i.a || i.b || i.img).map(i => { const r = { a: i.a, b: i.b }; if (i.img) r.img = i.img; if (i.g != null && i.g !== "") r.g = +i.g; if (vals(i.w).length) r.w = i.w; return r; }); o.name = o.name || tn(o.tpl).replace(/^\S+ /, ""); return o; };
    let paso = null; const veci = id ? NAV.lista("tpl", id) : [], foto0 = {};                 // v0.42-b1.2: ‹ › guarda (si ha cambiado algo) y abre la de al lado
    const r = await sheet(body(), (m, done) => {
      const re = () => { const ov = m.parentNode, sc = ov.scrollTop; m.innerHTML = `<button class="xbtn" data-close>✕</button>` + body(); m.querySelectorAll("[data-close]").forEach(b => b.onclick = () => done(null)); wire(); ov.scrollTop = sc; };
      const wire = () => {
        m.querySelector("#xeTpl").onchange = e => { read(m); E.tpl = e.target.value; if (X.T[E.tpl].defGroups && !E.groups.filter(Boolean).length) E.groups = X.T[E.tpl].defGroups.slice(); if (X.T[E.tpl].cols.includes("g") && E.groups.length < 2) E.groups = ["", ""]; re(); };
        m.querySelector("#xeConv").onclick = () => { read(m); const ok = X.compat(E); openMenu(m.querySelector("#xeConv"), X.ORDER.filter(k => !X.T[k].generator && k !== E.tpl).map(k => ({ label: tn(k) + (ok.includes(k) ? "" : " ⚠"), run: () => { E.tpl = k; if (X.T[k].defGroups && !E.groups.filter(Boolean).length) E.groups = X.T[k].defGroups.slice(); re(); } }))); };
        m.querySelectorAll("input,select,textarea").forEach(i => i.addEventListener("change", () => { read(m); const msg = X.need(E), el = m.querySelector("#xeMsg"); el.className = "msg " + (msg ? "bad" : "ok"); el.textContent = msg || "✔ " + t("exReady"); }));
        if (m.querySelector("#xeAdd")) m.querySelector("#xeAdd").onclick = () => { read(m); E.items.push({ a: "", b: "", img: "", w: [] }); re(); const ins = m.querySelectorAll('[data-f="a"]'); ins[ins.length - 1].focus(); };
        m.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { read(m); E.items.splice(+b.dataset.del, 1); re(); });
        m.querySelectorAll("[data-img]").forEach(b => b.onclick = async () => { read(m); const k = await pickImg(); if (k == null) return; const it = E.items[+b.dataset.img]; it.img = k; if (k) await thumb(k); re(); });
        if (m.querySelector("#xeGAdd")) m.querySelector("#xeGAdd").onclick = () => { read(m); E.groups.push(""); re(); };
        if (m.querySelector("#xeLib")) m.querySelector("#xeLib").onclick = async () => { read(m); const its = await fromLib(); if (its) { E.items = E.items.filter(i => i.a || i.b).concat(its); for (const i of its) await thumb(i.img); re(); } };
        if (m.querySelector("#xeAct")) m.querySelector("#xeAct").onclick = async () => { read(m); const its = await fromAct(); if (its) { E.items = E.items.filter(i => i.a || i.b).concat(its); for (const i of its) await thumb(i.img); re(); } };
        if (m.querySelector("#xePaste")) m.querySelector("#xePaste").onclick = async () => { read(m); const its = await pasteModal(); if (its) { E.items = E.items.filter(i => i.a || i.b).concat(its); re(); } };
        if (m.querySelector("#xeDImg")) m.querySelector("#xeDImg").onclick = async () => { read(m); const k = await pickImg(); if (k) { E.diag.img = k; await thumb(k); re(); } };
        const dg = m.querySelector("#xeDiag"); if (dg) dg.onclick = e => { if (!E.diag.img) return; read(m); const rc = dg.getBoundingClientRect(); E.diag.pins.push({ x: Math.round(100 * (e.clientX - rc.left) / rc.width), y: Math.round(100 * (e.clientY - rc.top) / rc.height), t: "" }); re(); const ins = m.querySelectorAll("[data-pin]"); ins[ins.length - 1].focus(); };
        m.querySelectorAll("[data-pdel]").forEach(b => b.onclick = () => { read(m); E.diag.pins.splice(+b.dataset.pdel, 1); re(); });
        m.querySelector("#xeTry").onclick = async () => { read(m); const o = out(); o.imgs = await imgsOf(o); tryPlay(o); };
        m.querySelector("#xeOk").onclick = () => { read(m); done(out()); };
        m.querySelectorAll("[data-nvd]").forEach(b => b.onclick = () => { paso = NAV.lado("tpl", id, +b.dataset.nvd); if (!paso) return; read(m); done(JSON.stringify(out()) === foto0.t ? null : out()); });
      };
      wire(); read(m); foto0.t = JSON.stringify(out());
    });
    if (paso) setTimeout(() => NAV.salta("tpl", paso, veci), 0);
    if (!r) return;
    const now = B.now(); r.updatedAt = now; if (!id) r.createdAt = now; delete r.imgs;
    const nid = id || rid(); await B.set(P("ex/" + nid), r); toast("💾 " + r.name); return nid;
  }
  /* hoja propia del editor (por debajo de las ventanas normales, para poder abrir selectores encima) */
  function sheet(html, onOpen) {
    return new Promise(res => {
      const ov = document.createElement("div"); ov.className = "exsheet"; ov.innerHTML = `<div class="mbox wide exsheetbox"><button class="xbtn" data-close>✕</button>${html}</div>`; document.body.append(ov);
      const m = ov.firstChild; let fin = false; const done = v => { if (fin) return; fin = true; ov.remove(); document.removeEventListener("keydown", esc_); res(v); };
      const esc_ = e => { if (e.key === "Escape" && !document.querySelector("#modal.on")) done(null); }; document.addEventListener("keydown", esc_);
      m.querySelectorAll("[data-close]").forEach(b => b.onclick = () => done(null)); onOpen(m, done);
    });
  }
  async function convertModal(id) {
    const e = S.ex[id], ok = X.compat(e).filter(k => k !== e.tpl);
    const k = await openModal(`<h2>🔀 ${esc(t("exConvert"))}</h2><p class="muted">${esc(t("exConvH"))}</p><div class="excat">${ok.map(k => `<button class="extpl" data-tpl="${k}"><span>${X.T[k].ico}</span><b>${esc(t("exT_" + k))}</b></button>`).join("")}</div><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { wide: true, onOpen: (m, done) => m.querySelectorAll("[data-tpl]").forEach(b => b.onclick = () => done(b.dataset.tpl)) });
    if (!k) return;
    const n = clone(e); n.tpl = k; if (X.T[k].defGroups && !vals(n.groups).filter(Boolean).length) n.groups = X.T[k].defGroups; n.name = e.name + " · " + t("exT_" + k); n.createdAt = n.updatedAt = B.now(); delete n.com;
    await B.set(P("ex/" + rid()), n); toast("🔀 " + n.name);
  }
  /* imágenes */
  async function imgsOf(e) { const ks = new Set([...vals(e.items).map(i => i.img), e.diag && e.diag.img].filter(Boolean)), out = {}; for (const k of ks) { const s = (e.imgs && e.imgs[k]) || await V.getImg(k); if (s) out[k] = s; } return out; }
  async function pickImg() {
    const lib = Object.entries(V.imgs()).map(([id, m]) => ({ id, ...m })).sort((a, b) => ORD.cmp(a.name || "", b.name || ""));
    return openModal(`<h2>🖼 ${esc(t("vdImg"))}</h2><div class="row"><input class="field" id="piQ" type="search" placeholder="${esc(t("imgSearchPh"))}" style="flex:1"><button class="btn small" id="piX">✕ ${esc(t("vdImgRemove"))}</button></div>
      <div class="vdpick">${lib.map(m => `<button class="vdpi" data-pi="${m.id}" data-n="${esc(norm(m.name || ""))}"><img data-pimg="${m.id}" alt=""><small>${esc(m.name || "")}</small></button>`).join("") || `<p class="muted">${esc(t("vdNoImgs"))}</p>`}</div><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { wide: true, onOpen: (m, done) => { m.querySelectorAll("[data-pimg]").forEach(async im => { const s = await V.getImg(im.dataset.pimg); if (s) im.src = s; });
        m.querySelector("#piQ").oninput = e => { const q = norm(e.target.value); m.querySelectorAll("[data-pi]").forEach(b => b.style.display = !q || b.dataset.n.includes(q) ? "" : "none"); };
        m.querySelectorAll("[data-pi]").forEach(b => b.onclick = () => done(b.dataset.pi)); m.querySelector("#piX").onclick = () => done(""); } });
  }
  /* importar contenido */
  async function fromLib() {
    const rows = window.VL ? VL.setRows() : []; if (!rows.length) { toast(t("vdNoSets"), true); return null; }
    const id = await openModal(`<h2>📚 ${esc(t("exFromLib"))}</h2><select class="field w" id="flS">${rows.map(s => `<option value="${s.id}">${esc((s.path ? s.path + " › " : "") + s.name)} (${s.n})</option>`).join("")}</select><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="flOk">${esc(t("import"))}</button></div>`,
      { onOpen: (m, done) => m.querySelector("#flOk").onclick = () => done(m.querySelector("#flS").value) });
    if (!id) return null;
    return (await VL.wordCards([id])).map(w => ({ a: ((w.art ? w.art + " " : "") + w.es).trim(), b: w.et || w.en || w.ru || "", img: w.img || "", w: [] }));
  }
  async function fromAct() {
    const bs = Object.entries(V.banks()).map(([id, b]) => ({ id, ...b })).sort((a, b) => ORD.cmp(a.name || "", b.name || "")); if (!bs.length) return null;
    const id = await openModal(`<h2>🎮 ${esc(t("exFromAct"))}</h2><select class="field w" id="faS">${bs.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join("")}</select><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="faOk">${esc(t("import"))}</button></div>`,
      { onOpen: (m, done) => m.querySelector("#faOk").onclick = () => done(m.querySelector("#faS").value) });
    if (!id) return null;
    const cards = await GM.kit.loadCards(id);
    return vals(cards).map(c => c.type === "q" ? { a: c.q || "", b: c.a || "", img: c.img || "", w: [c.w1, c.w2, c.w3].filter(Boolean) } : { a: ((c.art ? c.art + " " : "") + (c.es || "")).trim(), b: c.et || c.en || c.ru || "", img: c.img || "", w: [] }).filter(i => i.a);
  }
  async function pasteModal() {
    const txt = await openModal(`<h2>📋 ${esc(t("exPaste"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("exPasteH"))}</p><textarea class="field w" id="pmT" rows="10"></textarea><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="pmOk">${esc(t("import"))}</button></div>`,
      { wide: true, onOpen: (m, done) => m.querySelector("#pmOk").onclick = () => done(m.querySelector("#pmT").value) });
    if (!txt) return null;
    return txt.split(/\n/).map(l => l.split(/\t|;/).map(x => x.trim())).filter(p => p[0]).map(p => ({ a: p[0], b: p[1] || "", w: (p[2] || "").split("|").map(x => x.trim()).filter(Boolean), g: p[3] !== undefined && p[3] !== "" && !isNaN(+p[3]) ? +p[3] - 1 : null, img: "" }));
  }

  /* ======================= JUGAR / PIZARRA ======================= */
  async function playId(id, board) { const e = S.ex[id]; if (!e) return; const ex = clone(e); ex.imgs = await imgsOf(ex); tryPlay(ex, board); }
  function tryPlay(ex, board, onEnd, x) {      // x (Historia, v0.43-b2): {cont: true = «Continuar» al acabar, boton: elemento que va en la barra}
    const scr = $("sEx"), prev = document.querySelector(".screen.on"); if (!scr) return;
    scr.classList.add("on"); scr.style.zIndex = 90; $("exRoot").innerHTML = ""; document.body.classList.add("exopen");
    const close = () => { if (S.play) S.play.stop(); scr.classList.remove("on"); document.body.classList.remove("exopen"); };
    S.play = X.play($("exRoot"), ex, { board, lang: (/^(et|en)/.exec(V.locale ? V.locale() : "") || ["es"])[0], onClose: close, onEnd, cont: !!(x && x.cont), boton: x && x.boton });      // 12B: onEnd para las pausas de juego de la Historia
    if (board && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  }

  /* ======================= ENLACE / TAREA (pub/fc + pub/res) ======================= */
  async function newCode(data) { for (let i = 0; i < 12; i++) { let c = ""; for (let k = 0; k < 6; k++) c += CH[Math.floor(Math.random() * CH.length)]; if (await B.create("pub/fc/" + c, data)) return c; } return ""; }
  async function publishDialog(name, opts) {                                     // 14B: opts.free = «👤 Individual» (práctica libre marcada)
    const d = new Date(B.now() + 7 * 864e5); d.setHours(23, 59, 0, 0);
    return openModal(`<h2>🔗 ${esc(t("exLink"))} · ${esc(name)}</h2>
      <label class="exradio"><input type="radio" name="pm" value="named" ${opts && opts.free ? "" : "checked"}> <b>👤 ${esc(t("exNamed"))}</b><br><small class="muted">${esc(t("exNamedH"))}</small></label>
      <label class="exradio"><input type="radio" name="pm" value="free" ${opts && opts.free ? "checked" : ""}> <b>🏃 ${esc(t("exPractice"))}</b><br><small class="muted">${esc(t("exPracticeH"))}</small></label>
      <label class="lbl">${esc(t("exDue"))}</label><input class="field" type="datetime-local" id="pdDue" value="">
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="pdOk">🔗 ${esc(t("exPublish"))}</button></div>`,
      { onOpen: (m, done) => m.querySelector("#pdOk").onclick = () => { const v = m.querySelector("#pdDue").value; done({ named: m.querySelector("[name=pm]:checked").value === "named", due: v ? new Date(v).getTime() : 0 }); } });
  }
  async function publish(id, opts) {
    const e = S.ex[id]; if (!e) return; const msg = X.need(e); if (msg) return toast(msg, true);
    const o = await publishDialog(e.name, opts); if (!o) return;
    const ex = clone(e); const imgs = await imgsOf(ex); delete ex.com;
    const code = await newCode({ owner: V.user.uid, kind: "ex2", name: e.name, cards: [0], ex, imgs, named: o.named, due: o.due, createdAt: B.now() });
    if (!code) return toast(t("saveError"), true);
    await B.set(P("tasks/" + code), { kind: "ex", id, name: e.name, named: o.named, due: o.due, at: B.now() });
    showLink(code, e.name);
  }
  function showLink(code, name) {
    const url = location.origin + location.pathname + "?fc=" + code;
    openModal(`<h2>🔗 ${esc(name)}</h2><p>${esc(t("exCode"))}: <b style="font-size:var(--t24);letter-spacing:2px">${code}</b></p><input class="field w" readonly value="${esc(url)}">
      <div class="mbtns"><button class="btn small" id="slC">📋 ${esc(t("copy"))}</button><button class="btn small" id="slQ">▦ QR</button><button class="btn small" id="slE">⧉ iframe</button><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { onOpen: m => { m.querySelector("#slC").onclick = () => copyText(url); m.querySelector("#slQ").onclick = () => V.showQR(url, name); m.querySelector("#slE").onclick = () => copyText(`<iframe src="${url}" width="800" height="600" style="border:0;max-width:100%" allowfullscreen></iframe>`); } });
  }
  async function tasksModal(onlyId) {
    const L = Object.entries(S.tasks).map(([code, x]) => ({ code, ...x })).filter(x => !onlyId || x.id === onlyId).sort((a, b) => (b.at || 0) - (a.at || 0));
    const res = {}; await Promise.all(L.map(async x => { res[x.code] = (await B.get("pub/res/" + x.code)) || {}; }));
    const fmtD = ms => ms ? new Date(ms).toLocaleString(V.locale(), { dateStyle: "short", timeStyle: "short" }) : "";
    openModal(`<h2>📊 ${esc(t("exTasks"))}</h2>${L.map(x => { const R = Object.values(res[x.code]).sort((a, b) => (b.s || 0) - (a.s || 0));
      return `<details class="extask" ${onlyId || L.length <= 3 ? "open" : ""}><summary><b>${x.kind === "video" ? "🎬" : "🧩"} ${esc(x.name)}</b> · ${x.code} · ${x.named ? "👤" : "🏃"} · ${R.length} ${esc(t("exAnswers"))}${x.due ? " · ⏰ " + fmtD(x.due) : ""}</summary>
        ${R.length ? `<table class="rtab"><tr><th>${esc(t("name"))}</th><th>⭐</th><th>✔</th><th>✘</th>${x.kind === "video" ? "<th>🔁</th>" : ""}<th>⏱</th><th>×</th><th></th></tr>${R.map(r => `<tr><td>${esc(r.n || "?")}</td><td>${r.s || 0}</td><td>${r.ok || 0}</td><td>${r.bad || 0}</td>${x.kind === "video" ? `<td>${r.reps || 0}</td>` : ""}<td>${Math.round((r.ms || 0) / 1000)} s</td><td>${r.tries || 1}</td><td>${fmtD(r.at)}</td></tr>`).join("")}</table>` : `<p class="muted">${esc(t("exNoAnswers"))}</p>`}
        ${x.kind === "video" && R.length ? repsTable(R) : ""}
        <div class="row"><button class="btn small" data-tl="${x.code}">🔗</button><button class="btn small" data-tcsv="${x.code}">📋 CSV</button><button class="btn small" data-trev="${x.code}">🚫 ${esc(t("exRevoke"))}</button></div></details>`; }).join("") || `<p class="muted">${esc(t("exNoTasks"))}</p>`}
      <div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { wide: true, onOpen: (m, done) => {
        m.querySelectorAll("[data-tl]").forEach(b => b.onclick = () => showLink(b.dataset.tl, S.tasks[b.dataset.tl].name));
        m.querySelectorAll("[data-tcsv]").forEach(b => b.onclick = () => copyText(["nombre;puntos;bien;mal;repeticiones;segundos;intentos", ...Object.values(res[b.dataset.tcsv]).map(r => [r.n, r.s, r.ok, r.bad, r.reps || 0, Math.round((r.ms || 0) / 1000), r.tries || 1].join(";"))].join("\n")));
        m.querySelectorAll("[data-trev]").forEach(b => b.onclick = async () => { if (!await confirmBox(t("exRevokeQ"), t("exRevoke"))) return; const c = b.dataset.trev; await B.remove("pub/fc/" + c); await B.remove("pub/res/" + c); await B.remove(P("tasks/" + c)); done(); });
      } });
  }
  /* repeticiones por pregunta (vídeo) */
  function repsTable(R) {
    const Q = {}; R.forEach(r => vals(r.d).forEach(x => { const q = Q[x.a] = Q[x.a] || { n: 0, ok: 0, r: 0 }; q.n++; if (x.ok) q.ok++; q.r += x.r || 0; }));
    return `<table class="rtab"><tr><th>${esc(t("exQuestion"))}</th><th>✔ %</th><th>🔁</th></tr>${Object.entries(Q).map(([a, q]) => `<tr><td>${esc(a)}</td><td>${Math.round(100 * q.ok / q.n)}%</td><td>${q.r}</td></tr>`).join("")}</table>`;
  }
  /* alumno: enlace ?fc=CÓDIGO con kind "ex2" */
  async function openPublicData(d, code) {
    const box = $("fcBox"); V.show("sFc");
    if (d.due && B.now() > d.due) { box.innerHTML = `<div class="card" style="max-width:460px;text-align:center"><p style="font-size:var(--t18)">⏰ ${esc(t("exClosed"))}</p></div>`; V.volverEn(box); return; }
    const ex = d.ex || {}; ex.imgs = d.imgs || {};
    const go = name => {
      box.innerHTML = `<div id="exPub"></div>`; let tries = 0, fuera = false;
      /* fallo 60: con nombre y a medias, se pregunta (el resultado solo se manda al acabar). Al salir se para el juego con su ✕, ya sin mandar nada */
      V.volverEn(box, async () => { if (d.named && !box.querySelector(".exend") && !await confirmBox(t("exQuitQ"), t("exQuit"))) return false; fuera = true; const x = box.querySelector("[data-x]"); if (x) x.click(); box.innerHTML = ""; });
      X.play($("exPub"), ex, { lang: (/^(et|en)/.exec(V.locale ? V.locale() : "") || ["es"])[0], onEnd: async r => { tries++;
        if (!d.named || fuera) return;
        try { await B.set(`pub/res/${code}/${V.user.uid}`, { n: name, s: r.score, ok: r.ok, bad: r.bad, tot: r.tot, ms: r.ms, at: B.now(), tries, d: r.d.slice(0, 60) }); toast("✔ " + t("exSent")); } catch (e) { console.error(e); toast(t("saveError"), true); } } });
    };
    if (!d.named) return go("");
    const known = V.user && V.user.name ? V.user.name : "";
    box.innerHTML = `<div class="card" style="max-width:460px;text-align:center"><h2>${X.T[ex.tpl] ? X.T[ex.tpl].ico : "🧩"} ${esc(d.name)}</h2><p>${esc(t("exYourName"))}</p>
      <input class="field w" id="pnN" maxlength="40" value="${esc(known)}" placeholder="${esc(t("exNamePh2"))}" style="font-size:var(--t18);text-align:center"><p class="msg bad" id="pnE"></p><button class="btn acc big" id="pnGo">▶ ${esc(t("exStart"))}</button></div>`; V.volverEn(box);
    const ok = () => { const n = $("pnN").value.trim(); if (n.length < 2) { $("pnE").textContent = t("exNameErr"); return; } if (V.banHit && V.banHit(n)) { $("pnE").textContent = t("exNameErr"); return; } go(n); };
    $("pnGo").onclick = ok; $("pnN").onkeydown = e => e.key === "Enter" && ok();
  }

  /* ======================= HTML SUELTO ======================= */
  async function exportHtml(id) {
    const e = clone(S.ex[id]); if (!e) return; e.imgs = await imgsOf(e);
    const [js, tem, css] = await Promise.all(["js/ex-core.js", "css/tema.css", "css/ex.css"].map(f => fetch(f).then(r => r.text())));
    const lang = (/^(et|en)/.exec(V.locale ? V.locale() : "") || ["es"])[0];
    const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(e.name)}</title>
<style>${tem}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--letra)}#app{max-width:1000px;margin:0 auto;padding:10px}
${css}</style></head><body><div id="app"></div><script>${js.replace(/<\/script/gi, "<\\/script")}<\/script>
<script>const EX=${JSON.stringify(e).replace(/</g, "\\u003c")};VDExCore.play(document.getElementById("app"),EX,{lang:"${lang}"});<\/script></body></html>`;
    V.download(new Blob([html], { type: "text/html" }), (e.name || "ejercicio").replace(/[^\w\- áéíóúñÁÉÍÓÚÑ]+/g, "").trim() + ".html");
  }

  /* ======================= COMUNIDAD (com/{id}) ======================= */
  async function comPublish(id) {
    const e = S.ex[id]; if (!e) return; const msg = X.need(e); if (msg) return toast(msg, true);
    const r = await openModal(`<h2>🌍 ${esc(t("exComPub"))}</h2><p class="muted">${esc(t("exComPubH"))}</p>
      <label class="lbl">${esc(t("exLevel"))}</label><select class="field" id="cpL">${["A1", "A2", "B1", "B2", "—"].map(x => `<option>${x}</option>`).join("")}</select>
      <label class="lbl">${esc(t("exTopic"))}</label><input class="field w" id="cpT" maxlength="60" placeholder="${esc(t("exTopicPh"))}">
      <label class="lbl">${esc(t("exAuthor"))}</label><input class="field w" id="cpA" maxlength="40" value="${esc((V.user && V.user.name) || "")}">
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="cpOk">🌍 ${esc(t("exPublish"))}</button></div>`,
      { onOpen: (m, done) => m.querySelector("#cpOk").onclick = () => done({ lvl: m.querySelector("#cpL").value, topic: m.querySelector("#cpT").value.trim(), oname: m.querySelector("#cpA").value.trim() }) });
    if (!r) return;
    const ex = clone(e); delete ex.com; ex.imgs = await imgsOf(ex);
    const cid = e.com || rid();
    await B.set("com/" + cid, { owner: V.user.uid, oname: r.oname, name: e.name, tpl: e.tpl, lvl: r.lvl, topic: r.topic, n: vals(e.items).length, at: B.now(), ex });
    await B.update(P("ex/" + id), { com: cid }); toast("🌍 " + t("exComDone"));
  }
  async function community() {
    const all = Object.entries((await B.get("com")) || {}).map(([id, x]) => ({ id, ...x })).sort((a, b) => (b.at || 0) - (a.at || 0));
    const draw = (m, q, tp) => { const L = all.filter(x => (!q || norm(x.name + " " + (x.topic || "") + " " + (x.oname || "")).includes(norm(q))) && (!tp || x.tpl === tp));
      m.querySelector("#cmL").innerHTML = L.map(x => `<div class="excardt"><div class="exico">${X.T[x.tpl] ? X.T[x.tpl].ico : "🧩"}</div><div class="exinfo"><b>${esc(x.name)}</b><small>${esc(t("exT_" + x.tpl))} · ${esc(x.lvl || "")} · ${esc(x.topic || "")} · ${x.n || 0} ${esc(t("exItems"))} · 👤 ${esc(x.oname || "")}</small></div>
        <div class="exacts"><button class="btn small" data-cp="${x.id}">▶</button><button class="btn small acc" data-cc="${x.id}">⬇ ${esc(t("exCopy"))}</button>${x.owner === V.user.uid ? `<button class="btn small" data-cd="${x.id}">🗑</button>` : ""}</div></div>`).join("") || `<p class="muted">${esc(t("exComEmpty"))}</p>`;
      m.querySelectorAll("[data-cp]").forEach(b => b.onclick = () => { const x = all.find(y => y.id === b.dataset.cp); tryPlay(clone(x.ex)); });
      m.querySelectorAll("[data-cc]").forEach(b => b.onclick = async () => { const x = all.find(y => y.id === b.dataset.cc), n = clone(x.ex); n.createdAt = n.updatedAt = B.now(); n.from = x.id; await B.set(P("ex/" + rid()), n); toast("⬇ " + n.name); });
      m.querySelectorAll("[data-cd]").forEach(b => b.onclick = async () => { if (!await confirmBox(t("exComDelQ"), t("delete"))) return; await B.remove("com/" + b.dataset.cd); const i = all.findIndex(y => y.id === b.dataset.cd); all.splice(i, 1); draw(m, q, tp); }); };
    openModal(`<h2>🌍 ${esc(t("exCom"))}</h2><p class="muted" style="margin-top:0">${esc(t("exComH"))}</p><div class="row"><input class="field" id="cmQ" type="search" placeholder="${esc(t("searchPh"))}" style="flex:1"><select class="field" id="cmT"><option value="">${esc(t("vdAll"))}</option>${X.ORDER.map(k => `<option value="${k}">${esc(tn(k))}</option>`).join("")}</select></div>
      <div class="exlist" id="cmL"></div><div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { wide: true, onOpen: m => { const re = () => draw(m, m.querySelector("#cmQ").value, m.querySelector("#cmT").value); m.querySelector("#cmQ").oninput = re; m.querySelector("#cmT").onchange = re; re(); } });
  }

  /* ======================= GENERADOR DE MATEMÁTICAS ======================= */
  async function mathModal() {
    const r = await openModal(`<h2>🧮 ${esc(t("exT_mates"))}</h2><p class="muted" style="margin-top:0">${esc(t("exD_mates"))}</p>
      <div class="row"><label>${esc(t("exOp"))} <select class="field" id="mgO">${["+", "−", "×", "÷", "mix"].map(o => `<option value="${o}">${o === "mix" ? esc(t("exMix")) : o}</option>`).join("")}</select></label>
        <label>${esc(t("exLevel"))} <select class="field" id="mgL">${["10", "20", "100", "miss", "2d", "3d", "dec", "frac"].map(l => `<option value="${l}"${l === "20" ? " selected" : ""}>${esc(t("exML_" + l))}</option>`).join("")}</select></label>
        <label>${esc(t("exN"))} <input class="field num" type="number" id="mgN" min="3" max="50" value="10"></label></div>
      <label class="lbl">${esc(t("exOut"))}</label><select class="field" id="mgT">${["cuestionario", "concurso", "pierde", "fruta", "avion", "laberinto", "une", "oveja", "globos", "parejas", "flash", "escribe", "sino"].map(k => `<option value="${k}">${esc(tn(k))}</option>`).join("")}</select>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="mgOk">🧮 ${esc(t("create"))}</button></div>`,
      { onOpen: (m, done) => m.querySelector("#mgOk").onclick = () => done({ op: m.querySelector("#mgO").value, lvl: m.querySelector("#mgL").value, n: Math.max(3, Math.min(50, +m.querySelector("#mgN").value || 10)), tpl: m.querySelector("#mgT").value }) });
    if (!r) return;
    const items = X.mathGen(r.op, r.lvl, r.n), now = B.now(), id = rid();
    const ex = { name: `🧮 ${r.op === "mix" ? t("exMix") : r.op} · ${t("exML_" + r.lvl)}`, tpl: r.tpl, style: "pizarra", lang: "es", items, groups: [], opts: {}, createdAt: now, updatedAt: now, math: r };
    await B.set(P("ex/" + id), ex); toast("🧮 " + ex.name); return id;
  }

  return { teacherOn, teacherOff, render, catalog, edit, playId, tryPlay, publish, openPublicData, exportHtml, community, mathModal, tasksModal, newCode, showLink, publishDialog, repsTable, menuExtra, _S: S };
};
