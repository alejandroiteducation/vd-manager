/* VD Manager · Actividades para imprimir y jugar: Parejas, Sopa de letras y Crucigrama (Fase 7D). index.html lo arranca con VDPuzzles(VDM).

   - Elemento de la biblioteca: teachers/{uid}/library/{id} = {type:"pz", name, parent, order, createdAt, updatedAt,
       cfg:{kind:"pairs"|"ws"|"cw", banks:[ids], n, a, b (parejas) | acc, size, back, clue (sopa/crucigrama)}, pub, pubAt}
   - Publicar = copia en el momento en pub/fc/{código} (mismo sitio y mismas reglas que las flashcards) con un campo `kind`.
     Enlace ?fc=CÓDIGO: flash.js ve el campo `kind` y entrega los datos a este módulo. El alumno no necesita perfil.
   - Solo fichas de palabra (decisión del 17/11/2026). Sin modo en directo ni deberes.
   - La sopa y el crucigrama se generan en el navegador cada vez («Nueva»); lo publicado son las fichas, no el tablero.
   - Sopa y crucigrama: solo palabras sueltas (sin espacios ni guiones); las demás se dejan fuera y se avisa.
     Con o sin tildes lo decide el profesor (la Ñ siempre se conserva).
   - Exportar: PDF = ventana de impresión del navegador («Guardar como PDF»); Word = archivo .doc (HTML que Word abre) sin imágenes.
     Ambos llevan hoja de soluciones. */
window.VDPuzzles = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, openMenu, show, rid, copyText } = V;
  const CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const KINDS = ["pairs", "ws", "cw"];
  const ICO = { pairs: "🎴", ws: "🔠", cw: "📰" };
  const DEF = { kind: "ws", n: 10, a: "img", b: "es", acc: false, size: 12, back: false, clue: "word" };
  const MINW = 4;
  const P = p => `teachers/${V.user.uid}/${p}`;
  const lib = () => V.lib();
  const link = code => location.origin + location.pathname + "?fc=" + code;
  const rnd = n => Math.floor(Math.random() * n);
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const kname = k => t("pzk_" + k);

  /* ---------- palabras ---------- */
  const norm = (s, acc) => {
    s = String(s || "").trim().toUpperCase().replace(/Ñ/g, "\u0001");
    s = acc ? s.normalize("NFC") : s.normalize("NFD").replace(/[̀-ͯ]/g, "").normalize("NFC");
    return s.replace(/\u0001/g, "Ñ");
  };
  const WRE = /^[A-ZÁÉÍÓÚÜÑ]+$/;
  const txt = (f, c) => f === "es" ? ((c.art ? c.art + " " : "") + (c.es || "")).trim() : f === "et" ? (c.et || "") : "";
  const hasFace = (f, c) => f === "img" ? !!c.img : !!txt(f, c);
  /* items {w, c} de palabras sueltas; skipped = nº de fichas ignoradas */
  function prepWords(cards, cfg, min, max) {
    const seen = new Set(), items = []; let skipped = 0;
    for (const c of cards) {
      const w = norm(c.es, !!cfg.acc);
      if (!WRE.test(w) || w.length < min || w.length > max || seen.has(w)) { if (!seen.has(w)) skipped++; continue; }
      seen.add(w); items.push({ w, c });
    }
    return { items, skipped };
  }
  const maxLen = cfg => cfg.kind === "ws" ? Math.min(+cfg.size || 12, 15) : 15;
  const eligible = (cards, cfg) => cfg.kind === "pairs" ? cards.filter(c => hasFace(cfg.a, c) && hasFace(cfg.b, c)).length : prepWords(cards, cfg, 3, maxLen(cfg)).items.length;

  /* ---------- generadores ---------- */
  function genWS(items, cfg) {
    const size = +cfg.size || 12, dirs = [[0, 1], [1, 0], [1, 1], [-1, 1]];
    if (cfg.back) dirs.push([0, -1], [-1, 0], [-1, -1], [1, -1]);
    const g = new Array(size * size).fill(""), placed = [], left = [];
    for (const it of [...items].sort((a, b) => b.w.length - a.w.length)) {
      const w = it.w; let ok = false;
      for (let k = 0; k < 400 && !ok; k++) {
        const [dr, dc] = dirs[rnd(dirs.length)], r = rnd(size), c = rnd(size), er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1);
        if (er < 0 || er >= size || ec < 0 || ec >= size) continue;
        let fit = true; for (let i = 0; i < w.length && fit; i++) { const x = g[(r + dr * i) * size + c + dc * i]; if (x && x !== w[i]) fit = false; }
        if (!fit) continue;
        for (let i = 0; i < w.length; i++) g[(r + dr * i) * size + c + dc * i] = w[i];
        placed.push({ w, c: it.c, r, col: c, dr, dc }); ok = true;
      }
      if (!ok) left.push(it);
    }
    const pool = [...new Set([...placed.map(p => p.w).join("") + "AEIOSNRLTDCM"])].filter(x => WRE.test(x) && !/[ÁÉÍÓÚ]/.test(x));
    for (let i = 0; i < g.length; i++) if (!g[i]) g[i] = pool[rnd(pool.length)];
    return { size, g, placed, left };
  }
  function genCW(items) {
    let best = null;
    const LIM = 21;
    for (let att = 0; att < 60; att++) {
      const sorted = [...items].sort((a, b) => b.w.length - a.w.length), first = sorted.shift(), rest = shuffle(sorted);
      const cell = new Map(), dirs = new Map(), placed = [], left = [];
      const key = (r, c) => r + "," + c;
      const put = (it, r, c, d) => { for (let i = 0; i < it.w.length; i++) { const k = key(r + (d ? i : 0), c + (d ? 0 : i)); cell.set(k, it.w[i]); dirs.set(k, (dirs.get(k) || 0) | (d ? 2 : 1)); } placed.push({ w: it.w, card: it.c, r, c, d }); };
      const box = () => { let a = 1e9, b = -1e9, x = 1e9, y = -1e9; for (const k of cell.keys()) { const [r, c] = k.split(",").map(Number); a = Math.min(a, r); b = Math.max(b, r); x = Math.min(x, c); y = Math.max(y, c); } return [b - a + 1, y - x + 1]; };
      const valid = (w, r, c, d) => {
        const dr = d ? 1 : 0, dc = d ? 0 : 1; let cross = 0;
        if (cell.has(key(r - dr, c - dc)) || cell.has(key(r + dr * w.length, c + dc * w.length))) return false;
        for (let i = 0; i < w.length; i++) {
          const rr = r + dr * i, cc = c + dc * i, k = key(rr, cc), ex = cell.get(k);
          if (ex) { if (ex !== w[i] || (dirs.get(k) & (d ? 2 : 1))) return false; cross++; }
          else if (cell.has(key(rr + dc, cc + dr)) || cell.has(key(rr - dc, cc - dr))) return false;
        }
        return cross > 0;
      };
      put(first, 0, 0, 0);
      for (const it of rest) {
        const cands = [];
        for (const p of placed) for (let i = 0; i < p.w.length; i++) for (let j = 0; j < it.w.length; j++) if (p.w[i] === it.w[j]) {
          const d = p.d ? 0 : 1, r = p.d ? p.r + i : p.r - j, c = p.d ? p.c - j : p.c + i;
          cands.push([r, c, d]);
        }
        let done = false;
        for (const [r, c, d] of shuffle(cands)) {
          if (!valid(it.w, r, c, d)) continue;
          put(it, r, c, d);
          const [h, wd] = box(); if (h > LIM || wd > LIM) { placed.pop(); for (let i = 0; i < it.w.length; i++) { const k = key(r + (d ? i : 0), c + (d ? 0 : i)); const m = dirs.get(k) & ~(d ? 2 : 1); if (m) dirs.set(k, m); else { dirs.delete(k); cell.delete(k); } } continue; }
          done = true; break;
        }
        if (!done) left.push(it);
      }
      const [h, wd] = box(), score = placed.length * 1000 - h * wd;
      if (!best || score > best.score) best = { score, placed, left, cell };
    }
    /* coordenadas desde 0, números por orden de lectura */
    let r0 = 1e9, c0 = 1e9, r1 = -1e9, c1 = -1e9;
    for (const p of best.placed) { r0 = Math.min(r0, p.r); c0 = Math.min(c0, p.c); r1 = Math.max(r1, p.r + (p.d ? p.w.length - 1 : 0)); c1 = Math.max(c1, p.c + (p.d ? 0 : p.w.length - 1)); }
    const ws = best.placed.map(p => ({ w: p.w, card: p.card, r: p.r - r0, col: p.c - c0, d: p.d }));
    const starts = [...new Set(ws.map(p => p.r + "," + p.col))].map(s => s.split(",").map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const num = {}; starts.forEach(([r, c], i) => num[r + "," + c] = i + 1);
    ws.forEach(p => p.n = num[p.r + "," + p.col]);
    const cells = new Map();
    ws.forEach(p => { for (let i = 0; i < p.w.length; i++) cells.set((p.r + (p.d ? i : 0)) + "," + (p.col + (p.d ? 0 : i)), p.w[i]); });
    return { rows: r1 - r0 + 1, cols: c1 - c0 + 1, words: ws, cells, num, left: best.left };
  }
  function genPairs(cards, cfg) {
    const ok = cards.filter(c => hasFace(cfg.a, c) && hasFace(cfg.b, c)), pick = shuffle(ok).slice(0, Math.max(2, Math.min(+cfg.n || 8, ok.length)));
    const tiles = []; pick.forEach((c, i) => { tiles.push({ p: i, s: "a", c }); tiles.push({ p: i, s: "b", c }); });
    return { pairs: pick, tiles: shuffle(tiles) };
  }
  const generate = (cards, cfg) => {
    if (cfg.kind === "pairs") return genPairs(cards, cfg);
    const pw = prepWords(cards, cfg, 3, maxLen(cfg)), pick = shuffle(pw.items).slice(0, Math.max(MINW, +cfg.n || 10));
    const g = cfg.kind === "ws" ? genWS(pick, cfg) : genCW(pick);
    g.skipped = pw.skipped; g.extra = Math.max(0, pw.items.length - pick.length); return g;
  };

  /* ---------- caras / pistas ---------- */
  const imgHTML = (id, imgs) => imgs ? (imgs[id] ? `<img src="${imgs[id]}" alt="">` : "") : `<img data-fimg="${esc(id)}" alt="">`;
  const faceHTML = (f, c, imgs) => f === "img" ? (c.img ? `<div class="pzimg">${imgHTML(c.img, imgs)}</div>` : "") : `<span class="pzt${f === "et" ? " et" : ""}">${esc(txt(f, c))}</span>`;
  const clueOf = (c, cfg, len, imgs) => {
    const img = cfg.clue === "img" && c.img ? `<span class="pzcimg">${imgHTML(c.img, imgs)}</span>` : "";
    const text = cfg.clue === "img" && c.img ? "" : (cfg.clue === "word" ? (c.es || "") : (c.et || ""));
    return img + esc(text || t("pzNoClue", { n: len })) + (len ? ` (${len})` : "");
  };

  /* ======================= PROFESOR ======================= */
  const meta = n => { const c = n.cfg || {}, bs = (c.banks || []).map(id => (V.banks()[id] || {}).name).filter(Boolean);
    return [kname(c.kind || "ws"), bs.join(", ") || t("fcNoBanks"), n.pub ? "🔗 " + t("fcPublished", { code: n.pub }) : t("fcNotPublished")].join(" · "); };
  const icoOf = n => ICO[(n.cfg || {}).kind] || "🧩";

  async function create(preBanks, parent, kind) { return editModal(null, preBanks || [], parent, kind); }
  async function editModal(id, preBanks, parent, kind0) {
    const n = id ? lib()[id] : null; if (id && !n) return;
    const c = n ? { ...DEF, ...(n.cfg || {}) } : { ...DEF, kind: kind0 || DEF.kind, banks: preBanks };
    const banks = Object.entries(V.banks()).map(([bid, b]) => ({ id: bid, ...b })).sort((a, b) => (a.name || "").localeCompare(b.name || "", "es", { numeric: true, sensitivity: "base" }));
    const nameDef = n ? n.name : (preBanks.length === 1 && V.banks()[preBanks[0]] ? V.banks()[preBanks[0]].name : "");
    const sel = new Set((c.banks || []).filter(b => V.banks()[b]));
    const opt = (list, cur, lab) => list.map(v => `<option value="${v}" ${String(v) === String(cur) ? "selected" : ""}>${esc(lab ? lab(v) : v)}</option>`).join("");
    const faceLab = f => ({ img: "🖼 " + t("fcImg"), es: t("fcEs"), et: t("fcEt") })[f];
    const clueLab = f => t("pzClue_" + f);
    const accBox = `<label>${esc(t("pzAcc"))}</label>
      <label class="fcopt"><input type="radio" name="zAcc" value="0" ${c.acc ? "" : "checked"}> ${esc(t("pzAccNo"))}</label>
      <label class="fcopt"><input type="radio" name="zAcc" value="1" ${c.acc ? "checked" : ""}> ${esc(t("pzAccYes"))}</label>`;
    let paso = null; const veci = id ? NAV.lista("tpl", id) : [];                            // v0.42-b1.2: ‹ › guarda (si ha cambiado algo) y abre la de al lado
    const r = await openModal(`${id ? NAV.html("tpl", id, { propio: true }) : ""}<h2>${ICO[c.kind]} ${esc(t(id ? "pzEditT" : "pzNewT"))}</h2>
      <label>${esc(t("pzKind"))}</label>
      <div class="pzkinds">${KINDS.map(k => `<label class="fcopt"><input type="radio" name="zKind" value="${k}" ${c.kind === k ? "checked" : ""} ${id ? "disabled" : ""}> ${ICO[k]} <span><b>${esc(kname(k))}</b><br><span class="muted" style="font-weight:500;font-size:13px">${esc(t("pzkh_" + k))}</span></span></label>`).join("")}</div>
      <label>${esc(t("fcName"))} *</label><input class="field w" id="zName" maxlength="80" value="${esc(nameDef)}">
      <label>${esc(t("fcBanks"))} *</label>
      <div class="cplist" id="zBanks" style="max-height:26vh">${banks.map(b => `<label class="cprow"><input type="checkbox" data-b="${b.id}" ${sel.has(b.id) ? "checked" : ""}><span><b>${esc(b.name)}</b></span></label>`).join("")}</div>
      <p class="muted" style="font-size:13px;margin:2px 0 0">${esc(t("fcOnlyWords"))}</p>
      <div data-k="pairs"><div class="fcsides"><div><label>${esc(t("pzSideA"))}</label><select class="field w" id="zA">${opt(["img", "es", "et"], c.a, faceLab)}</select></div>
        <div><label>${esc(t("pzSideB"))}</label><select class="field w" id="zB">${opt(["es", "et", "img"], c.b, faceLab)}</select></div></div>
        <label>${esc(t("pzNPairs"))}</label><select class="field" id="zNP">${opt([4, 6, 8, 10, 12], c.n, v => String(v))}</select></div>
      <div data-k="ws">${accBox.replace(/zAcc/g, "zAccW")}
        <div class="fcsides"><div><label>${esc(t("pzSize"))}</label><select class="field w" id="zSize">${opt([10, 12, 15], c.size, v => v + " × " + v)}</select></div>
        <div><label>${esc(t("pzNWords"))}</label><select class="field w" id="zNW">${opt([6, 8, 10, 12, 15, 20], c.n, v => String(v))}</select></div></div>
        <label class="fcopt"><input type="checkbox" id="zBack" ${c.back ? "checked" : ""}> ${esc(t("pzBack"))}</label>
        <label>${esc(t("pzClue"))}</label><select class="field w" id="zClueW">${opt(["word", "et", "img"], c.clue, clueLab)}</select></div>
      <div data-k="cw">${accBox.replace(/zAcc/g, "zAccC")}
        <label>${esc(t("pzNWords"))}</label><select class="field" id="zNC">${opt([6, 8, 10, 12, 15], c.n, v => String(v))}</select>
        <label>${esc(t("pzClue"))}</label><select class="field w" id="zClueC">${opt(["et", "img"], c.clue === "img" ? "img" : "et", clueLab)}</select></div>
      ${n && n.pub ? `<p class="muted" style="font-size:13px">${esc(t("fcEditPubNote"))}</p>` : ""}
      <p class="msg bad" id="zErr"></p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="zOk">${esc(t(id ? "save" : "create"))}</button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => {
        const kind = () => (m.querySelector('[name="zKind"]:checked') || {}).value || c.kind;
        const upd = () => m.querySelectorAll("[data-k]").forEach(e => e.style.display = e.dataset.k === kind() ? "" : "none");
        upd(); m.querySelectorAll('[name="zKind"]').forEach(i => i.onchange = upd);
        const nm = m.querySelector("#zName"); if (!nm.value) nm.focus();
        m.querySelector("#zBanks").onchange = e => { const b = e.target.dataset.b; if (!b) return; e.target.checked ? sel.add(b) : sel.delete(b);
          if (!nm.value.trim() && sel.size === 1) nm.value = V.banks()[[...sel][0]].name; };
        const foto = () => [...m.querySelectorAll("input,select")].map(i => /checkbox|radio/.test(i.type) ? i.checked : i.value).join("|"), f0 = foto();
        m.querySelectorAll("[data-nvd]").forEach(b => b.onclick = async () => { paso = NAV.lado("tpl", id, +b.dataset.nvd); if (!paso) return; if (foto() === f0) return done(null); await guarda(); if (m.querySelector("#zOk")) paso = null; });
        m.querySelector("#zOk").onclick = () => guarda();
        const guarda = async () => {
          const err = m.querySelector("#zErr"), name = nm.value.trim(), k = kind(), v = s => m.querySelector(s).value, rad = s => m.querySelector(`[name="${s}"]:checked`).value === "1";
          if (!name) { err.textContent = t("nameRequired"); return; }
          if (!sel.size) { err.textContent = t("fcNeedBank"); return; }
          const cfg = { kind: k, banks: banks.map(x => x.id).filter(x => sel.has(x)) };
          if (k === "pairs") { cfg.a = v("#zA"); cfg.b = v("#zB"); cfg.n = +v("#zNP"); if (cfg.a === cfg.b) { err.textContent = t("pzSameFace"); return; } }
          else if (k === "ws") { cfg.acc = rad("zAccW"); cfg.size = +v("#zSize"); cfg.n = +v("#zNW"); cfg.back = m.querySelector("#zBack").checked; cfg.clue = v("#zClueW"); }
          else { cfg.acc = rad("zAccC"); cfg.n = +v("#zNC"); cfg.clue = v("#zClueC"); }
          const deck = await buildDeck(cfg), ne = eligible(deck.cards, cfg);
          if (ne < (k === "pairs" ? 2 : MINW)) { err.textContent = t(k === "pairs" ? "pzFewPairs" : "pzFewWords", { n: ne, min: k === "pairs" ? 2 : MINW }); return; }
          done({ name, cfg });
        };
      } });
    if (paso) setTimeout(() => NAV.salta("tpl", paso, veci), 0);
    if (!r) return;
    const now = B.now();
    if (id) { await B.update(P("library/" + id), { name: r.name, cfg: r.cfg, updatedAt: now }); toast(t("savedOk")); if (n.pub) await publish(id, true, r); return id; }
    const nid = rid(), par = parent === undefined ? null : parent;
    await B.set(P("library/" + nid), { type: "pz", name: r.name, cfg: r.cfg, parent: par, order: V.nextOrder(par), createdAt: now, updatedAt: now });
    toast(t("pzCreated", { where: V.pathText(par) }));
    return nid;
  }

  /* fichas de los sets (reutiliza la lógica de flashcards); solo guarda imágenes si la actividad las usa */
  const needImg = cfg => cfg.kind === "pairs" ? (cfg.a === "img" || cfg.b === "img") : cfg.clue === "img";
  async function buildDeck(cfg) {
    const d = await window.FC.buildDeck(cfg), ni = needImg(cfg);
    if (!ni) { d.cards.forEach(c => { delete c.img; }); d.ids = []; }
    return d;
  }
  async function publish(id, quiet, over) {
    const n0 = lib()[id]; if (!n0) return ""; const n = { ...n0, ...(over || {}) };
    const deck = await buildDeck(n.cfg || {});
    if (eligible(deck.cards, n.cfg) < 2) { toast(t("fcEmpty"), true); return ""; }
    const imgs = {}; for (const i of deck.ids) { const d = await V.getImg(i); if (d) imgs[i] = d; }
    const now = B.now(), data = { owner: V.user.uid, name: n.name, kind: n.cfg.kind, cfg: n.cfg, cards: deck.cards, imgs, createdAt: now, updatedAt: now };
    let code = n.pub || "";
    try {
      if (code && await B.get("pub/fc/" + code)) await B.set("pub/fc/" + code, { ...data, createdAt: n.pubAt0 || now });
      else { code = ""; for (let i = 0; i < 12 && !code; i++) { const c = [...crypto.getRandomValues(new Uint32Array(6))].map(x => CH[x % CH.length]).join(""); if (await B.create("pub/fc/" + c, data)) code = c; } }
      if (!code) throw new Error("code");
      await B.update(P("library/" + id), { pub: code, pubAt: now, pubAt0: n.pubAt0 || now });
    } catch (e) { console.error(e); toast(t("saveError"), true); return ""; }
    if (!quiet) toast(t(n.pub ? "fcUpdated" : "pzPubDone", { code }));
    return code;
  }
  async function revoke(id, silent) {
    const n = lib()[id]; if (!n || !n.pub) return;
    if (!silent && !await confirmBox(t("fcRevokeQ", { name: n.name }), t("fcRevoke"))) return;
    try { await B.remove("pub/fc/" + n.pub); } catch (e) { console.error(e); }
    await B.update(P("library/" + id), { pub: null, pubAt: null, pubAt0: null });
    if (!silent) toast(t("fcRevoked"));
  }
  async function qr(id) { const n = lib()[id]; if (!n) return; const code = n.pub || await publish(id); if (code) V.showQR(link(code), icoOf(n) + " " + n.name); }
  async function copyLink(id) { const n = lib()[id]; if (!n) return; const code = n.pub || await publish(id); if (code) copyText(link(code)); }
  function menu(anchor, id) {
    const n = lib()[id]; if (!n) return;
    openMenu(anchor, [
      { label: "▶ " + t("fcOpen"), run: () => openTeacher(id) },
      { label: "✏ " + t("edit"), run: () => editModal(id) },
      { label: "🖨 " + t("pzPdf"), run: () => exportItem(id, "pdf") },
      { label: "📄 " + t("pzWord"), run: () => exportItem(id, "word") },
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
  /* 14B: lo propio de las parejas/sopa/crucigrama clásicos para el ⋯ de la tarjeta del set (lo común —mover, copiar, borrar, título— lo pone la lista) */
  function menuExtra(id) {
    const n = lib()[id]; if (!n) return [];
    return [
      { label: "📄 " + t("pzWord"), run: () => exportItem(id, "word") },
      { label: "▦ " + t("libShowQR"), run: () => qr(id) },
      { label: "🔗 " + t("copyLink"), run: () => copyLink(id) },
      { label: n.pub ? "↻ " + t("fcUpdate") : "🔗 " + t("fcPublish"), run: () => publish(id) },
      ...(n.pub ? [{ label: t("fcRevoke"), run: () => revoke(id) }] : [])
    ];
  }
  async function openTeacher(id) {
    const n = lib()[id]; if (!n) return;
    const deck = await buildDeck(n.cfg || {});
    if (eligible(deck.cards, n.cfg) < 2) return toast(t("fcEmpty"), true);
    start({ title: n.name, cfg: { ...DEF, ...n.cfg }, cards: deck.cards, img: i => V.getImg(i), back: () => V.backToDash("lib"), teacher: true, code: n.pub || "" });
  }
  async function exportItem(id, how) {
    const n = lib()[id]; if (!n) return;
    const cfg = { ...DEF, ...n.cfg }, deck = await buildDeck(cfg);
    if (eligible(deck.cards, cfg) < 2) return toast(t("fcEmpty"), true);
    const imgs = {}; if (how === "pdf") for (const i of deck.ids) { const d = await V.getImg(i); if (d) imgs[i] = d; }
    doExport(how, n.name, cfg, generate(deck.cards, cfg), imgs);
  }

  /* ======================= EXPORTAR ======================= */
  function printHTML(title, cfg, g, imgs, word) {
    const kind = cfg.kind, I = imgs || {};
    const sol = (inner) => `<h2>${esc(t("pzSolutions"))}</h2>${inner}`;
    const cwTable = show => { let h = `<table class="cw">`; for (let r = 0; r < g.rows; r++) { h += "<tr>"; for (let c = 0; c < g.cols; c++) { const k = r + "," + c, ch = g.cells.get(k); h += ch ? `<td class="L">${g.num[k] ? `<i>${g.num[k]}</i>` : ""}${show ? esc(ch) : "&nbsp;"}</td>` : `<td class="B"></td>`; } h += "</tr>"; } return h + "</table>"; };
    const wsTable = show => { const hit = new Set(); if (show) g.placed.forEach(p => { for (let i = 0; i < p.w.length; i++) hit.add((p.r + p.dr * i) * g.size + p.col + p.dc * i); });
      let h = `<table class="ws">`; for (let r = 0; r < g.size; r++) { h += "<tr>"; for (let c = 0; c < g.size; c++) { const k = r * g.size + c; h += `<td class="${hit.has(k) ? "H" : ""}">${esc(g.g[k])}</td>`; } h += "</tr>"; } return h + "</table>"; };
    let body = `<h1>${ICO[kind]} ${esc(title)}</h1>`;
    if (kind === "ws") {
      const list = `<ul class="wl">${g.placed.map(p => `<li>${cfg.clue === "word" ? esc(p.w) : `☐ ${clueOf(p.c, cfg, 0, I)}`}${cfg.clue === "word" ? "" : ""}</li>`).sort().join("")}</ul>`;
      body += `<p>${esc(t("pzWsInstr"))}</p>${wsTable(false)}${list}<div class="pb"></div>` + sol(wsTable(true) + `<ul class="wl">${g.placed.map(p => `<li>${esc(p.w)}</li>`).join("")}</ul>`);
    } else if (kind === "cw") {
      const cl = d => g.words.filter(p => p.d === d).sort((a, b) => a.n - b.n).map(p => `<li><b>${p.n}.</b> ${clueOf(p.card, cfg, p.w.length, I)}</li>`).join("");
      body += `<p>${esc(t("pzCwInstr"))}</p>${cwTable(false)}<div class="cols"><div><h3>${esc(t("pzAcross"))}</h3><ul class="cl">${cl(0)}</ul></div><div><h3>${esc(t("pzDown"))}</h3><ul class="cl">${cl(1)}</ul></div></div><div class="pb"></div>` + sol(cwTable(true));
    } else {
      const cell = x => `<td>${faceHTML(x.s === "a" ? cfg.a : cfg.b, x.c, I)}</td>`;
      let rows = ""; for (let i = 0; i < g.tiles.length; i += 4) rows += `<tr>${g.tiles.slice(i, i + 4).map(cell).join("")}</tr>`;
      body += `<p>${esc(t("pzPairsInstr"))}</p><table class="pr">${rows}</table><div class="pb"></div>` +
        sol(`<ul class="cl">${g.pairs.map(c => `<li>${esc(txt("es", c))}${c.et ? " — " + esc(c.et) : ""}</li>`).join("")}</ul>`);
    }
    const css = `body{font-family:Arial,Helvetica,sans-serif;color:#000;margin:18px}h1{font-size:22px}h2{font-size:18px}h3{font-size:15px;margin:8px 0 4px}
      table{border-collapse:collapse}.ws td{width:28px;height:28px;text-align:center;font:bold 16px monospace;border:0}.ws td.H{background:#ccc}
      .cw td{width:30px;height:30px;border:1px solid #000;text-align:center;font:bold 16px Arial;position:relative;padding:0}.cw td.B{border:0}.cw i{position:absolute;top:0;left:2px;font:10px Arial}
      .pr td{width:25%;height:90px;border:1px dashed #555;text-align:center;font-size:20px;padding:6px;vertical-align:middle}.pr img{max-width:90px;max-height:70px}
      .wl{columns:3;list-style:none;padding:0;font-size:16px}.cl{list-style:none;padding:0;font-size:14px}.cl li{margin:3px 0}.cols{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:12px}
      .pzcimg img{max-height:28px;vertical-align:middle;margin-right:4px}.pb{page-break-after:always;height:1px}`;
    return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(title)}</title>${word ? `<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->` : ""}<style>${css}</style></head><body>${body}</body></html>`;
  }
  function doExport(how, title, cfg, g, imgs) {
    if (how === "word") {
      const html = printHTML(title, cfg, g, {}, true), a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["﻿", html], { type: "application/msword" })); a.download = title.replace(/[^\p{L}\p{N}_ -]+/gu, "").trim().replace(/\s+/g, "_").slice(0, 60) + ".doc";
      document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return toast(t("pzWordDone"));
    }
    const f = document.createElement("iframe"); f.style.cssText = "position:fixed;width:0;height:0;border:0;right:0;bottom:0"; document.body.append(f);
    f.srcdoc = printHTML(title, cfg, g, imgs, false);
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { console.error(e); } setTimeout(() => f.remove(), 60000); };
    toast(t("pzPdfHint"));
  }

  /* ======================= VISOR ======================= */
  const S = { cards: [], cfg: DEF, title: "", img: null, back: null, teacher: false, code: "", g: null, imgs: new Map(), pairs: null, ws: null, cw: null };
  async function openPublicData(d, code) {
    const im = d.imgs || {}, cfg = { ...DEF, ...(d.cfg || {}), kind: d.kind };
    if (!KINDS.includes(cfg.kind) || !Array.isArray(d.cards) || eligible(d.cards, cfg) < 2) { show("sPz"); $("pzBox").innerHTML = `<div class="card" style="max-width:440px;text-align:center"><p class="lbbad" style="font-size:19px">${esc(t("pzNotFound"))}</p><button class="btn acc" id="pzHome">${esc(t("lbHome"))}</button></div>`; return; }
    start({ title: d.name || "", cfg, cards: d.cards, img: async i => im[i] || null, back: () => { try { history.replaceState(null, "", location.pathname); } catch (e) {} V.homeOrMe(); }, teacher: false, code });
  }
  function start(o) {
    Object.assign(S, { title: o.title, cfg: o.cfg, cards: o.cards, img: o.img, back: o.back, teacher: !!o.teacher, code: o.code || "" });
    S.imgs = new Map(); show("sPz"); fresh();
  }
  function fresh() { S.g = generate(S.cards, S.cfg); S.pairs = S.ws = S.cw = null; render(); }
  function hydrate(root) {
    root.querySelectorAll("img[data-fimg]").forEach(async el => { const id = el.dataset.fimg; let d = S.imgs.get(id); if (!d) { d = await S.img(id); if (d) S.imgs.set(id, d); } if (d && el.dataset.fimg === id) el.src = d; });
  }
  const full = () => { const el = document.documentElement; if (document.fullscreenElement) { document.exitFullscreen && document.exitFullscreen(); return; } (el.requestFullscreen || el.webkitRequestFullscreen || (() => toast(t("fcNoFull"), true))).call(el); };
  const notes = g => [g.left && g.left.length ? t("pzLeft", { n: g.left.length, w: g.left.map(x => x.w).join(", ") }) : "", g.skipped ? t("pzSkipped", { n: g.skipped }) : ""].filter(Boolean).map(s => `<p class="muted pznote">⚠ ${esc(s)}</p>`).join("");

  function render() {
    const box = $("pzBox"); if (!box || !S.g) return;
    const k = S.cfg.kind, g = S.g;
    const top = `<div class="fctop"><button class="btn small" id="pzBack">${esc(S.teacher ? t("back") : "✕ " + t("close"))}</button><div class="fctitle">${ICO[k]} ${esc(S.title)}</div></div>`;
    const tools = `<div class="row c fctools"><button class="btn small" id="pzNew">🔀 ${esc(t(k === "pairs" ? "pzNewPairs" : "pzNewOne"))}</button>
      ${k !== "pairs" ? `<button class="btn small" id="pzShow">👁 ${esc(t("pzShowSol"))}</button>` : ""}${k === "cw" ? `<button class="btn small" id="pzCheck">✔ ${esc(t("pzCheck"))}</button>` : ""}
      <button class="btn small" id="pzFull">⛶ ${esc(t("fcFull"))}</button>
      ${S.teacher ? `<button class="btn small" data-pzx="pdf">🖨 ${esc(t("pzPdf"))}</button><button class="btn small" data-pzx="word">📄 ${esc(t("pzWord"))}</button>` : ""}</div>`;
    let main = "";
    if (k === "pairs") {
      const n = g.tiles.length, cols = window.innerWidth < 640 ? 4 : n <= 16 ? 4 : n <= 20 ? 5 : 6, rows = Math.ceil(n / cols);
      S.pairs = { open: [], done: new Set(), moves: 0, lock: false };
      main = `<p class="pzstat" id="pzStat"></p><div class="pzboard pzpairs" style="--pc:${cols};--ar:${cols / rows}" id="pzBoard">${g.tiles.map((x, i) =>
        `<button class="pzcard" data-i="${i}" type="button" aria-label="?"><span class="pzfront">?</span><span class="pzback">${faceHTML(x.s === "a" ? S.cfg.a : S.cfg.b, x.c)}</span></button>`).join("")}</div>`;
    } else if (k === "ws") {
      S.ws = { found: new Set(), first: null, drag: null };
      const order = shuffle(g.placed.map((_, i) => i)).sort((a, b) => g.placed[a].w.localeCompare(g.placed[b].w, "es"));
      main = `<p class="pzstat" id="pzStat"></p><div class="pzwsw"><div class="pzboard pzws" style="--pc:${g.size};--ar:1" id="pzBoard">${g.g.map((ch, i) => `<div class="pzc" data-r="${Math.floor(i / g.size)}" data-c="${i % g.size}">${esc(ch)}</div>`).join("")}</div>
        <ul class="pzlist" id="pzList">${order.map(i => `<li data-w="${i}">${clueOf(g.placed[i].c, S.cfg, S.cfg.clue === "word" ? 0 : g.placed[i].w.length, null)}</li>`).join("")}</ul></div>`;
    } else {
      S.cw = { r: -1, c: -1, d: 0 };
      const cl = d => g.words.map((p, i) => ({ p, i })).filter(x => x.p.d === d).sort((a, b) => a.p.n - b.p.n).map(({ p, i }) => `<li data-w="${i}"><b>${p.n}.</b> ${clueOf(p.card, S.cfg, p.w.length, null)}</li>`).join("");
      let cells = ""; for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) { const kk = r + "," + c;
        cells += g.cells.has(kk) ? `<div class="cwc" data-r="${r}" data-c="${c}">${g.num[kk] ? `<i>${g.num[kk]}</i>` : ""}<input maxlength="2" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${r + 1},${c + 1}"></div>` : `<div class="cwb"></div>`; }
      main = `<p class="pzstat" id="pzStat"></p><div class="pzcww"><div class="pzboard pzcw" style="--pc:${g.cols};--ar:${g.cols / g.rows}" id="pzBoard">${cells}</div>
        <div class="pzclues"><h3>${esc(t("pzAcross"))}</h3><ul class="pzlist" data-d="0">${cl(0)}</ul><h3>${esc(t("pzDown"))}</h3><ul class="pzlist" data-d="1">${cl(1)}</ul></div></div>`;
    }
    box.innerHTML = top + notes(g) + main + `<p class="pzmsg" id="pzMsg"></p>` + tools;
    hydrate(box); if (k === "pairs") pairStat(); else if (k === "ws") wsStat();
  }

  /* ---- parejas ---- */
  const pairStat = () => { const el = $("pzStat"); if (el) el.textContent = t("pzPairsStat", { d: S.pairs.done.size / 2, n: S.g.pairs.length, m: S.pairs.moves }); };
  function pairClick(btn) {
    const P_ = S.pairs, i = +btn.dataset.i; if (P_.lock || P_.done.has(i) || P_.open.includes(i)) return;
    btn.classList.add("open"); P_.open.push(i);
    if (P_.open.length < 2) return;
    P_.moves++; const [a, b] = P_.open, ta = S.g.tiles[a], tb = S.g.tiles[b], els = [a, b].map(x => $("pzBoard").children[x]);
    if (ta.p === tb.p && ta.s !== tb.s) { P_.open = []; [a, b].forEach(x => P_.done.add(x)); els.forEach(e => e.classList.add("ok")); }
    else { P_.lock = true; els.forEach(e => e.classList.add("bad")); setTimeout(() => { els.forEach(e => e.classList.remove("open", "bad")); P_.open = []; P_.lock = false; }, 1100); }
    pairStat();
    if (P_.done.size === S.g.tiles.length) $("pzMsg").textContent = "🎉 " + t("pzWin", { m: P_.moves });
  }

  /* ---- sopa ---- */
  const wsStat = () => { const el = $("pzStat"); if (el) el.textContent = t("pzWsStat", { d: S.ws.found.size, n: S.g.placed.length }); };
  const wsCell = (r, c) => $("pzBoard").children[r * S.g.size + c];
  function wsLine(a, b) {
    const dr = Math.sign(b.r - a.r), dc = Math.sign(b.c - a.c), n = Math.max(Math.abs(b.r - a.r), Math.abs(b.c - a.c)) + 1;
    if ((dr && dc && Math.abs(b.r - a.r) !== Math.abs(b.c - a.c)) || (!dr && !dc && n > 1)) return null;
    return Array.from({ length: n }, (_, i) => ({ r: a.r + dr * i, c: a.c + dc * i }));
  }
  function wsPaint(a, b) {
    $("pzBoard").querySelectorAll(".sel").forEach(e => e.classList.remove("sel"));
    if (!a) return; const l = wsLine(a, b || a) || [a]; l.forEach(p => wsCell(p.r, p.c).classList.add("sel"));
  }
  function wsEval(a, b) {
    const line = wsLine(a, b); wsPaint(null);
    if (!line || line.length < 2) return;
    const s = line.map(p => S.g.g[p.r * S.g.size + p.c]).join(""), rv = [...s].reverse().join("");
    const i = S.g.placed.findIndex((p, j) => !S.ws.found.has(j) && (p.w === s || p.w === rv));
    if (i < 0) { line.forEach(p => wsCell(p.r, p.c).classList.add("shake")); setTimeout(() => $("pzBoard") && $("pzBoard").querySelectorAll(".shake").forEach(e => e.classList.remove("shake")), 400); return; }
    S.ws.found.add(i); line.forEach(p => wsCell(p.r, p.c).classList.add("found")); const li = $("pzList").querySelector(`[data-w="${i}"]`); if (li) li.classList.add("done");
    wsStat(); if (S.ws.found.size === S.g.placed.length) $("pzMsg").textContent = "🎉 " + t("pzWsWin");
  }
  const cellAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY), c = el && el.closest && el.closest(".pzc"); return c && $("pzBoard").contains(c) ? { r: +c.dataset.r, c: +c.dataset.c } : null; };
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest("#pzBoard.pzws"); if (!b || !S.ws) return; const c = cellAt(e); if (!c) return; S.ws.drag = { s: c, e: c, moved: false }; wsPaint(S.ws.first || c, S.ws.first ? c : c); });
  document.addEventListener("pointermove", e => { const d = S.ws && S.ws.drag; if (!d) return; const c = cellAt(e); if (!c || (c.r === d.e.r && c.c === d.e.c)) return; d.e = c; d.moved = true; wsPaint(d.s, c); });
  const wsUp = e => {
    const d = S.ws && S.ws.drag; if (!d) return; S.ws.drag = null;
    if (e.type === "pointercancel") { wsPaint(null); return; }
    if (d.moved) { S.ws.first = null; return wsEval(d.s, d.e); }
    if (S.ws.first && !(S.ws.first.r === d.s.r && S.ws.first.c === d.s.c)) { const f = S.ws.first; S.ws.first = null; return wsEval(f, d.s); }
    S.ws.first = d.s; wsPaint(d.s);
  };
  document.addEventListener("pointerup", wsUp); document.addEventListener("pointercancel", wsUp);

  /* ---- crucigrama ---- */
  const wordAt = (r, c, d) => S.g.words.findIndex(p => p.d === d && (d ? p.col === c && r >= p.r && r < p.r + p.w.length : p.r === r && c >= p.col && c < p.col + p.w.length));
  const inp = (r, c) => { const el = $("pzBoard").querySelector(`.cwc[data-r="${r}"][data-c="${c}"] input`); return el; };
  function cwActive(r, c, d) {
    const want = wordAt(r, c, d) >= 0 ? d : (wordAt(r, c, 1 - d) >= 0 ? 1 - d : d); Object.assign(S.cw, { r, c, d: want });
    const bd = $("pzBoard"); bd.querySelectorAll(".act,.cur").forEach(e => e.classList.remove("act", "cur"));
    document.querySelectorAll("#pzBox .pzlist li.act").forEach(e => e.classList.remove("act"));
    const wi = wordAt(r, c, want); if (wi < 0) return; const p = S.g.words[wi];
    for (let i = 0; i < p.w.length; i++) bd.querySelector(`.cwc[data-r="${p.r + (p.d ? i : 0)}"][data-c="${p.col + (p.d ? 0 : i)}"]`).classList.add("act");
    bd.querySelector(`.cwc[data-r="${r}"][data-c="${c}"]`).classList.add("cur");
    const li = document.querySelector(`#pzBox .pzlist li[data-w="${wi}"]`); if (li) li.classList.add("act");
  }
  const cwStep = (dr, dc) => { const r = S.cw.r + dr, c = S.cw.c + dc, el = S.g.cells.has(r + "," + c) && inp(r, c); if (el) { el.focus(); el.select(); } return !!el; };
  function cwWin() {
    const all = [...S.g.cells].every(([k, ch]) => { const [r, c] = k.split(",").map(Number); return norm(inp(r, c).value, S.cfg.acc) === ch; });
    $("pzMsg").textContent = all ? "🎉 " + t("pzCwWin") : "";
  }
  document.addEventListener("input", e => {
    const el = e.target; if (!(el.closest && el.closest(".cwc") && S.cw)) return;
    const v = [...norm(el.value.slice(-1), S.cfg.acc)].filter(x => WRE.test(x)).join(""); el.value = v; el.parentNode.classList.remove("okc", "badc");
    if (v) { S.cw.d ? cwStep(1, 0) : cwStep(0, 1); } cwWin();
  });
  document.addEventListener("keydown", e => {
    if ($("modal") && $("modal").classList.contains("on")) return;
    const el = e.target; if (!(el.closest && el.closest(".cwc") && S.cw)) return;
    const k = e.key;
    if (k === "Backspace" && !el.value) { e.preventDefault(); S.cw.d ? cwStep(-1, 0) : cwStep(0, -1); const x = inp(S.cw.r, S.cw.c); if (x) x.value = ""; }
    else if (k === "ArrowRight") { e.preventDefault(); cwStep(0, 1); } else if (k === "ArrowLeft") { e.preventDefault(); cwStep(0, -1); }
    else if (k === "ArrowDown") { e.preventDefault(); cwStep(1, 0); } else if (k === "ArrowUp") { e.preventDefault(); cwStep(-1, 0); }
  });
  document.addEventListener("focusin", e => { const c = e.target.closest && e.target.closest(".cwc"); if (c && S.cw && $("pzBoard").contains(c)) cwActive(+c.dataset.r, +c.dataset.c, S.cw.d); });
  function cwShow() { S.g.cells.forEach((ch, k) => { const [r, c] = k.split(",").map(Number), el = inp(r, c); el.value = ch; el.parentNode.classList.remove("badc"); el.parentNode.classList.add("okc"); }); cwWin(); }
  function cwCheck() { let bad = 0, empty = 0; S.g.cells.forEach((ch, k) => { const [r, c] = k.split(",").map(Number), el = inp(r, c), v = norm(el.value, S.cfg.acc);
    el.parentNode.classList.remove("okc", "badc"); if (!v) { empty++; return; } if (v === ch) el.parentNode.classList.add("okc"); else { el.parentNode.classList.add("badc"); bad++; } });
    $("pzMsg").textContent = bad ? t("pzCheckBad", { n: bad }) : empty ? t("pzCheckOk", { n: empty }) : "🎉 " + t("pzCwWin"); }

  /* ---- eventos del visor ---- */
  document.addEventListener("click", e => {
    if (!e.target.closest("#sPz")) return;
    if (e.target.closest("#pzHome")) { try { history.replaceState(null, "", location.pathname); } catch (x) {} return V.homeOrMe(); }
    if (e.target.closest("#pzBack")) { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); return S.back && S.back(); }
    if (e.target.closest("#pzNew")) return fresh();
    if (e.target.closest("#pzFull")) return full();
    const x = e.target.closest("[data-pzx]"); if (x) return doExport(x.dataset.pzx, S.title, S.cfg, S.g, x.dataset.pzx === "pdf" ? Object.fromEntries(S.imgs) : {}) ;
    if (e.target.closest("#pzShow")) {
      if (S.cfg.kind === "cw") return cwShow();
      S.g.placed.forEach((p, j) => { if (!S.ws.found.has(j)) { S.ws.found.add(j); for (let i = 0; i < p.w.length; i++) wsCell(p.r + p.dr * i, p.col + p.dc * i).classList.add("found", "shown"); const li = $("pzList").querySelector(`[data-w="${j}"]`); if (li) li.classList.add("done"); } });
      return wsStat();
    }
    if (e.target.closest("#pzCheck")) return cwCheck();
    const pc = e.target.closest(".pzcard"); if (pc && S.pairs) return pairClick(pc);
    const cc = e.target.closest(".cwc"); if (cc && S.cw) { const r = +cc.dataset.r, c = +cc.dataset.c; if (S.cw.r === r && S.cw.c === c && wordAt(r, c, 1 - S.cw.d) >= 0) S.cw.d = 1 - S.cw.d; cwActive(r, c, S.cw.d); const i = inp(r, c); i.focus(); i.select(); return; }
    const li = e.target.closest(".pzlist li"); if (li && S.cw && S.cfg.kind === "cw") { const p = S.g.words[+li.dataset.w]; S.cw.d = p.d; cwActive(p.r, p.col, p.d); const i = inp(p.r, p.col); i.focus(); }
  });

  /* ---- pruebas / acceso interno ---- */
  const dbg = { generate, genWS, genCW, genPairs, prepWords, norm, printHTML, eligible, state: S };
  return { meta, icoOf, create, editModal, menu, menuExtra, publish, revoke, qr, openTeacher, openPublicData, exportItem, isPz: n => !!n && n.type === "pz", dbg };
};
