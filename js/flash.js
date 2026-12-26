/* VD Manager · Flashcards (Fase 5B). index.html lo arranca con VDFlash(VDM).

   - Son un elemento de la biblioteca: teachers/{uid}/library/{id} = {type:"fc", name, parent, order, createdAt, updatedAt,
       cfg:{banks:[ids], a:[caras], b:[caras], shuf}, pub (código publicado), pubAt}
     caras: "img" imagen · "es" español con artículo · "et" estonio · "say" botón 🔊 (voz del navegador)
   - Solo fichas de palabra (decisión del 17/11/2026).
   - Publicar = copia en el momento: pub/fc/{código} = {owner, name, cfg:{a,b,shuf}, cards:[{es, art, et, img}], imgs:{id: dataURL}, createdAt, updatedAt}
     Enlace ?fc=CÓDIGO. «Actualizar» vuelve a copiar; «Anular» la borra.
   - El alumno no necesita perfil: entra con una cuenta anónima. Lo que marca («la sé» / «repasar») se guarda solo en su
     navegador (localStorage); el profesor no ve nada. */
window.VDFlash = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, openMenu, show, rid, LSget, LSset, copyText } = V;
  const CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const FACES = ["img", "es", "et", "say"];
  const DEF = { a: ["img"], b: ["es", "et", "say"], shuf: false };
  const fcLink = code => location.origin + location.pathname + "?fc=" + code;
  const P = p => `teachers/${V.user.uid}/${p}`;
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const faceName = f => ({ img: "🖼 " + t("fcImg"), es: t("fcEs"), et: t("fcEt"), say: "🔊 " + t("fcSay") })[f];
  const lib = () => V.lib();

  /* ======================= PROFESOR ======================= */
  const meta = n => { const c = n.cfg || {}, bs = (c.banks || []).map(id => (V.banks()[id] || {}).name).filter(Boolean);
    return [bs.join(", ") || t("fcNoBanks"), n.pub ? "🔗 " + t("fcPublished", { code: n.pub }) : t("fcNotPublished")].join(" · "); };

  async function create(preBanks, parent) { return editModal(null, preBanks || [], parent); }
  async function editModal(id, preBanks, parent) {
    const n = id ? lib()[id] : null; if (id && !n) return;
    const c = n ? { ...DEF, ...(n.cfg || {}) } : { ...DEF, banks: preBanks };
    const banks = Object.entries(V.banks()).map(([bid, b]) => ({ id: bid, ...b })).sort((a, b) => ORD.cmp(a.name || "", b.name || ""));
    const nameDef = n ? n.name : (preBanks.length === 1 && V.banks()[preBanks[0]] ? V.banks()[preBanks[0]].name : "");
    const sel = new Set((c.banks || []).filter(b => V.banks()[b]));
    const faceBox = (side, on) => FACES.map(f => `<label class="fcopt"><input type="checkbox" data-side="${side}" value="${f}" ${on.includes(f) ? "checked" : ""}> ${esc(faceName(f))}</label>`).join("");
    const r = await openModal(`<h2>🃏 ${esc(t(id ? "fcEditT" : "fcNewT"))}</h2>
      <label>${esc(t("fcName"))} *</label><input class="field w" id="fName" maxlength="80" value="${esc(nameDef)}">
      <label>${esc(t("fcBanks"))} *</label>
      <div class="cplist" id="fBanks" style="max-height:30vh">${banks.map(b => `<label class="cprow"><input type="checkbox" data-b="${b.id}" ${sel.has(b.id) ? "checked" : ""}><span><b>${esc(b.name)}</b> <span class="muted">· ${esc(t("nWords", { n: b.nw ?? b.n ?? 0 }))}</span></span></label>`).join("") || `<p class="muted" style="padding:8px">${esc(t("banksEmpty"))}</p>`}</div>
      <p class="muted" style="font-size:var(--t13);margin:2px 0 0">${esc(t("fcOnlyWords"))}</p>
      <div class="fcsides"><div><label>${esc(t("fcSideA"))}</label>${faceBox("a", c.a)}</div><div><label>${esc(t("fcSideB"))}</label>${faceBox("b", c.b)}</div></div>
      <label>${esc(t("fcOrder"))}</label>
      <label class="fcopt"><input type="radio" name="fOrd" value="0" ${c.shuf ? "" : "checked"}> ${esc(t("fcOrderFixed"))}</label>
      <label class="fcopt"><input type="radio" name="fOrd" value="1" ${c.shuf ? "checked" : ""}> ${esc(t("fcOrderShuf"))}</label>
      ${n && n.pub ? `<p class="muted" style="font-size:var(--t13)">${esc(t("fcEditPubNote"))}</p>` : ""}
      <p class="msg bad" id="fErr"></p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="fOk">${esc(t(id ? "save" : "create"))}</button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => {
        const nm = m.querySelector("#fName"); if (!nm.value) nm.focus();
        m.querySelector("#fBanks").onchange = e => { const b = e.target.dataset.b; if (!b) return; e.target.checked ? sel.add(b) : sel.delete(b);
          if (!nm.value.trim() && sel.size === 1) nm.value = V.banks()[[...sel][0]].name; };
        m.querySelector("#fOk").onclick = () => {
          const err = m.querySelector("#fErr"), name = nm.value.trim();
          const side = s => [...m.querySelectorAll(`[data-side="${s}"]:checked`)].map(i => i.value);
          const a = side("a"), b = side("b");
          if (!name) { err.textContent = t("nameRequired"); return; }
          if (!sel.size) { err.textContent = t("fcNeedBank"); return; }
          if (!a.filter(f => f !== "say").length || !b.filter(f => f !== "say").length) { err.textContent = t("fcNeedFace"); return; }
          done({ name, cfg: { banks: banks.map(x => x.id).filter(x => sel.has(x)), a, b, shuf: m.querySelector('[name="fOrd"]:checked').value === "1" } });
        };
      } });
    if (!r) return;
    const now = B.now();
    if (id) { await B.update(P("library/" + id), { name: r.name, cfg: r.cfg, updatedAt: now }); toast(t("savedOk")); if (n.pub) await publish(id, true, r); return id; }
    const nid = rid(), par = parent === undefined ? null : parent;
    await B.set(P("library/" + nid), { type: "fc", name: r.name, cfg: r.cfg, parent: par, order: V.nextOrder(par), createdAt: now, updatedAt: now });
    toast(t("fcCreated", { where: V.pathText(par) }));
    return nid;
  }

  /* baraja a partir de los bancos (solo fichas de palabra con texto en español) */
  async function buildDeck(cfg) {
    const cards = [], seen = new Set(), ids = new Set();
    for (const bid of cfg.banks || []) {
      if (!V.banks()[bid]) continue;
      for (const c of V.cardList(await B.get(P("cards/" + bid)))) {
        if (c.type === "q" || !(c.es || "").trim()) continue;
        const k = ((c.art || "") + " " + c.es).trim().toLowerCase(); if (seen.has(k)) continue; seen.add(k);
        const img = c.img && V.hasImg(c.img) ? c.img : (!c.imgM ? V.autoImg(c.es) : "");
        const o = { es: c.es.trim() }; if (c.art) o.art = c.art; if ((c.et || "").trim()) o.et = c.et.trim(); if (img) { o.img = img; ids.add(img); }
        cards.push(o);
      }
    }
    return { cards, ids: [...ids] };
  }
  async function publish(id, quiet, over) {               // over: cambios recién guardados (la biblioteca puede no haberse actualizado aún)
    const n0 = lib()[id]; if (!n0) return ""; const n = { ...n0, ...(over || {}) };
    const deck = await buildDeck(n.cfg || {});
    if (!deck.cards.length) { toast(t("fcEmpty"), true); return ""; }
    const imgs = {}; for (const i of deck.ids) { const d = await V.getImg(i); if (d) imgs[i] = d; }
    const now = B.now(), cfg = { a: n.cfg.a, b: n.cfg.b, shuf: !!n.cfg.shuf };
    const data = { owner: V.user.uid, name: n.name, cfg, cards: deck.cards, imgs, createdAt: now, updatedAt: now };
    let code = n.pub || "";
    try {
      if (code && await B.get("pub/fc/" + code)) await B.set("pub/fc/" + code, { ...data, createdAt: n.pubAt0 || now });
      else { code = ""; for (let i = 0; i < 12 && !code; i++) { const c = [...crypto.getRandomValues(new Uint32Array(6))].map(x => CH[x % CH.length]).join(""); if (await B.create("pub/fc/" + c, data)) code = c; } }
      if (!code) throw new Error("code");
      await B.update(P("library/" + id), { pub: code, pubAt: now, pubAt0: n.pubAt0 || now });
    } catch (e) { console.error(e); toast(t("saveError"), true); return ""; }
    if (!quiet) toast(t(n.pub ? "fcUpdated" : "fcPubDone", { code }));
    return code;
  }
  async function revoke(id, silent) {
    const n = lib()[id]; if (!n || !n.pub) return;
    if (!silent && !await confirmBox(t("fcRevokeQ", { name: n.name }), t("fcRevoke"))) return;
    try { await B.remove("pub/fc/" + n.pub); } catch (e) { console.error(e); }
    await B.update(P("library/" + id), { pub: null, pubAt: null, pubAt0: null });
    if (!silent) toast(t("fcRevoked"));
  }
  async function qr(id) {
    const n = lib()[id]; if (!n) return;
    const code = n.pub || await publish(id); if (!code) return;
    V.showQR(fcLink(code), "🃏 " + n.name);
  }
  async function copyLink(id) { const n = lib()[id]; if (!n) return; const code = n.pub || await publish(id); if (code) copyText(fcLink(code)); }
  function menu(anchor, id) {
    const n = lib()[id]; if (!n) return;
    openMenu(anchor, [
      { label: "▶ " + t("fcOpen"), run: () => openTeacher(id) },
      { label: "✏ " + t("edit"), run: () => editModal(id) },
      { label: "▦ " + t("libShowQR"), run: () => qr(id) },
      { label: t("copyLink"), run: () => copyLink(id) },
      { label: n.pub ? "↻ " + t("fcUpdate") : "🔗 " + t("fcPublish"), run: () => publish(id) },
      ...(n.pub ? [{ label: t("fcRevoke"), run: () => revoke(id) }] : []),
      { label: t("rename"), run: async () => { const r = await openModal(`<h2>${esc(t("rename"))}</h2><input class="field w" id="mName" maxlength="80" value="${esc(n.name || "")}"><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="mOk">${esc(t("save"))}</button></div>`,
          { onOpen: (m, done) => { const i = m.querySelector("#mName"); i.focus(); i.select(); m.querySelector("#mOk").onclick = () => { const v = i.value.trim(); if (v) done(v); }; i.onkeydown = e => { if (e.key === "Enter") m.querySelector("#mOk").click(); }; } });
        if (r) { await B.update(P("library/" + id), { name: r, updatedAt: B.now() }); if (n.pub) publish(id, true, { name: r }); } } },
      { label: t("duplicate"), run: () => V.duplicateLib(id) },
      { label: t("libMoveTo"), run: () => V.moveLibModal(id) },
      { label: t("delete"), bad: true, run: () => V.deleteLib(id) }
    ]);
  }
  async function openTeacher(id) {
    const n = lib()[id]; if (!n) return;
    const deck = await buildDeck(n.cfg || {});
    if (!deck.cards.length) return toast(t("fcEmpty"), true);
    start({ title: n.name, cfg: n.cfg, cards: deck.cards, img: i => V.getImg(i), key: "t:" + id, back: () => V.backToDash("lib"), teacher: true, code: n.pub || "" });
  }

  /* ======================= VISOR (alumno y profesor) ======================= */
  const FV = { cards: [], order: [], i: 0, flip: false, marks: {}, only: false, cfg: DEF, title: "", key: "", img: null, back: null, teacher: false, code: "", imgMem: new Map() };
  const cardKey = c => ((c.art || "") + " " + c.es).trim().toLowerCase();
  async function openPublic(code) {
    code = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    show("sFc"); $("fcBox").innerHTML = `<p class="muted" style="text-align:center;font-size:var(--t18)">${esc(t("loading"))}</p>`;
    try {
      if (!V.user) await B.studentLogin();
      const d = await B.get("pub/fc/" + code);
      if (d && d.ver === 2 && window.VL) return VL.openPublicData(d, code);    // Fase 11B: flashcards de la Biblioteca (N columnas)
      if (d && d.kind === "ex2" && window.EX) return EX.openPublicData(d, code);        // Fase 11E: ejercicios (plantillas)
      if (d && d.kind === "vtask" && window.VID) return VID.openTask(d, code);
      if (d && d.kind === "cl" && window.CL) return CL.openInd(d, code);                       // 14F: 👤 Individual de una actividad de clase
      if (d && d.kind === "hw" && window.HW && HW.openLn) return HW.openLn(d, code);            // Fase 19: 🔗 deberes con el enlace, sin cuenta
      if (d && d.kind === "set" && window.HW && HW.openInd) return HW.openInd(d, code);          // 3A (E5): 👤 Individual de un set manual          // Fase 11D-2: vídeo como tarea o enlace
      if (d && d.kind && window.PZ) return PZ.openPublicData(d, code);          // Fase 7D: actividades (parejas, sopa, crucigrama)
      if (!d || !Array.isArray(d.cards) || !d.cards.length) { $("fcBox").innerHTML = `<div class="card" style="max-width:440px;text-align:center"><p class="lbbad" style="font-size:var(--t18)">${esc(t("fcNotFound"))}</p><button class="btn acc" id="fcHome">${esc(t("lbHome"))}</button></div>`; return; }
      const im = d.imgs || {};
      start({ title: d.name || "", cfg: d.cfg || DEF, cards: d.cards, img: async i => im[i] || null, key: "p:" + code, back: () => { try { history.replaceState(null, "", location.pathname); } catch (e) {} V.homeOrMe(); }, teacher: false, code });
    } catch (e) { console.error(e); $("fcBox").innerHTML = `<div class="card" style="max-width:440px;text-align:center"><p class="lbbad">${esc(t("joinFail"))}</p><button class="btn acc" id="fcHome">${esc(t("lbHome"))}</button></div>`; }
  }
  function start(o) {
    Object.assign(FV, { title: o.title, cfg: { ...DEF, ...(o.cfg || {}) }, cards: o.cards, img: o.img, key: o.key, back: o.back, teacher: !!o.teacher, code: o.code || "", i: 0, flip: false, only: false });
    FV.imgMem = new Map();
    FV.marks = LSget("vdmFc:" + FV.key, {}) || {};
    FV.order = FV.cfg.shuf ? shuffle(FV.cards.map((_, i) => i)) : FV.cards.map((_, i) => i);
    show("sFc"); render();
  }
  const visible = () => FV.only ? FV.order.filter(i => FV.marks[cardKey(FV.cards[i])] === 2) : FV.order;
  const nRev = () => FV.cards.filter(c => FV.marks[cardKey(c)] === 2).length;
  const nKnow = () => FV.cards.filter(c => FV.marks[cardKey(c)] === 1).length;
  function faceHTML(list, c, other) {
    const L = x => String(x || "").replace(/[\[\]]/g, "").replace(/\s+/g, " ").trim(), es = `<div class="fces">${window.VERBOS ? VERBOS.html(L((c.art ? c.art + " " : "") + c.es)) : esc(L((c.art ? c.art + " " : "") + c.es))}</div>`, et = c.et ? `<div class="fcet">${esc(L(c.et))}</div>` : "";      // b5: sin corchetes
    const parts = [];
    if (list.includes("img") && c.img) parts.push(`<div class="fcimg"><img data-fimg="${esc(c.img)}" alt=""></div>`);
    if (list.includes("es")) parts.push(es);
    if (list.includes("et") && et) parts.push(et);
    let say = list.includes("say");
    if (!parts.length) {                                          // cara vacía (p. ej., ficha sin imagen): estonio; si no hay, español; si ya está detrás, el audio
      if (!other.includes("es")) parts.push(es); else if (et) parts.push(et); else say = true;
    }
    if (say) parts.push(`<button class="btn fcsay${parts.length ? "" : " big"}" data-say type="button" aria-label="🔊">🔊</button>`);
    return parts.join("");
  }
  function render() {
    const box = $("fcBox"); if (!box) return;
    const vis = visible(), n = vis.length;
    if (FV.i >= n) FV.i = Math.max(0, n - 1);
    const c = n ? FV.cards[vis[FV.i]] : null, mk = c ? FV.marks[cardKey(c)] || 0 : 0;
    box.innerHTML = `<div class="fctop"><button class="btn small" id="fcBack">${esc(FV.teacher ? t("back") : "✕ " + t("close"))}</button>
        <div class="fctitle">🃏 ${esc(FV.title)}</div><span class="fccount">${n ? FV.i + 1 : 0} / ${n}</span></div>
      ${c ? `<div class="fcard${FV.flip ? " flip" : ""}" id="fcCard" tabindex="0" aria-label="${esc(t("fcTapFlip"))}">
          <div class="fcin"><div class="fcf fca">${faceHTML(FV.cfg.a, c, FV.cfg.b)}</div><div class="fcf fcb">${faceHTML(FV.cfg.b, c, FV.cfg.a)}</div></div>
          ${mk ? `<span class="fcmk m${mk}">${mk === 1 ? "✔" : "↻"}</span>` : ""}</div>
        <p class="muted fchint">${esc(t("fcHint"))}</p>
        <div class="row c fcnav"><button class="btn" id="fcPrev" ${FV.i > 0 ? "" : "disabled"} aria-label="◀">◀</button><button class="btn" id="fcFlip">⟲ ${esc(t("fcFlip"))}</button><button class="btn" id="fcNext" ${FV.i < n - 1 ? "" : "disabled"} aria-label="▶">▶</button></div>
        <div class="row c"><button class="btn fcknow${mk === 1 ? " on" : ""}" id="fcKnow">✔ ${esc(t("fcKnow"))}</button><button class="btn fcrev${mk === 2 ? " on" : ""}" id="fcRev">↻ ${esc(t("fcReview"))}</button></div>`
        : `<div class="card" style="max-width:480px;text-align:center"><p style="font-size:var(--t18)">${esc(t("fcNoReview"))}</p></div>`}
      <div class="row c fctools"><button class="btn small" id="fcShuf">🔀 ${esc(t("fcShuffle"))}</button>
        <label class="fcopt fconly"><input type="checkbox" id="fcOnly" ${FV.only ? "checked" : ""}> ${esc(t("fcOnlyRev", { n: nRev() }))}</label>
        <button class="btn small" id="fcFull">⛶ ${esc(t("fcFull"))}</button>
        ${nKnow() || nRev() ? `<button class="btn small" id="fcReset">${esc(t("fcResetMarks"))}</button>` : ""}</div>
      <p class="muted" style="text-align:center;font-size:var(--t13)">${esc(t("fcStats", { k: nKnow(), r: nRev(), n: FV.cards.length }))}${FV.teacher ? " · " + esc(t("fcLocalNote")) : ""}</p>`;
    box.querySelectorAll("img[data-fimg]").forEach(async el => { const id = el.dataset.fimg; let d = FV.imgMem.get(id); if (!d) { d = await FV.img(id); if (d) FV.imgMem.set(id, d); } if (d && el.dataset.fimg === id) el.src = d; });
    const nx = vis[FV.i + 1]; if (nx != null && FV.cards[nx].img && !FV.imgMem.has(FV.cards[nx].img)) Promise.resolve(FV.img(FV.cards[nx].img)).then(d => d && FV.imgMem.set(FV.cards[nx].img, d));
  }
  const go = d => { const n = visible().length; const j = FV.i + d; if (j < 0 || j >= n) return; FV.i = j; FV.flip = false; render(); };
  const flip = () => { const el = $("fcCard"); if (!el) return; FV.flip = !FV.flip; el.classList.toggle("flip", FV.flip); };
  const say = () => { const vis = visible(), c = FV.cards[vis[FV.i]]; if (c) V.speak(((c.art ? c.art + " " : "") + c.es)); };
  function mark(v) {
    const vis = visible(), c = FV.cards[vis[FV.i]]; if (!c) return;
    const k = cardKey(c); FV.marks[k] = FV.marks[k] === v ? 0 : v; if (!FV.marks[k]) delete FV.marks[k];
    LSset("vdmFc:" + FV.key, FV.marks);
    if (FV.only && FV.marks[k] !== 2) { FV.flip = false; render(); return; }        // en «solo repasar», la que ya se sabe sale de la lista
    if (FV.marks[k] && FV.i < vis.length - 1) { FV.i++; FV.flip = false; }
    render();
  }
  function full() {
    const el = document.documentElement;
    if (document.fullscreenElement) { document.exitFullscreen && document.exitFullscreen(); return; }
    (el.requestFullscreen || el.webkitRequestFullscreen || (() => toast(t("fcNoFull"), true))).call(el);
  }
  let sw = null;
  document.addEventListener("pointerdown", e => { const c = e.target.closest("#fcCard"); if (!c || e.target.closest("[data-say]")) return; sw = { x: e.clientX, y: e.clientY, t: Date.now() }; });
  document.addEventListener("pointerup", e => {
    if (!sw) return; const s = sw; sw = null;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return go(dx < 0 ? 1 : -1);
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && e.target.closest("#fcCard")) flip();
  });
  document.addEventListener("click", e => {
    if (!e.target.closest("#sFc")) return;
    if (e.target.closest("[data-say]")) { e.stopPropagation(); return say(); }
    if (e.target.closest("#fcHome")) { try { history.replaceState(null, "", location.pathname); } catch (x) {} return V.homeOrMe(); }
    if (e.target.closest("#fcBack")) { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); return FV.back && FV.back(); }
    if (e.target.closest("#fcPrev")) return go(-1);
    if (e.target.closest("#fcNext")) return go(1);
    if (e.target.closest("#fcFlip")) return flip();
    if (e.target.closest("#fcKnow")) return mark(1);
    if (e.target.closest("#fcRev")) return mark(2);
    if (e.target.closest("#fcShuf")) { FV.order = shuffle(FV.order); FV.i = 0; FV.flip = false; return render(); }
    if (e.target.closest("#fcFull")) return full();
    if (e.target.closest("#fcReset")) { FV.marks = {}; LSset("vdmFc:" + FV.key, {}); FV.only = false; return render(); }
  });
  document.addEventListener("change", e => { if (e.target.id === "fcOnly") { FV.only = e.target.checked; FV.i = 0; FV.flip = false; render(); } });
  document.addEventListener("keydown", e => {
    if (!$("sFc") || !$("sFc").classList.contains("on") || e.target.closest("input,textarea,select") || $("modal").classList.contains("on")) return;
    if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); }
  });

  return { buildDeck, meta, create, editModal, menu, publish, revoke, qr, openTeacher, openPublic, render, isFc: n => !!n && n.type === "fc" };
};
