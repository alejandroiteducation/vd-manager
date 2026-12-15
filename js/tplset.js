/* VD Manager · 3A (14D · bloque 3) · Plantillas que leen sets (fase14.md §2.42, E3–E4). index.html lo arranca con VDTplSet(VDM) → window.PLTS.
   - ▶ de un set → Elegir juego con la fila «🧩 Plantillas»: solo las plantillas que se pueden jugar con lo que tiene el set; las demás, plegadas, con el motivo.
     Se juegan EN MEMORIA (js/ex-core.js con el contenido de js/leerset.js): no se crea ni se guarda nada.
   - ▶ de Flashcards (menú del set y editor): la misma fila, sola, en una ventana.
   - «Palabras de un set» al crear una plantilla (Crear set → 🧩): copia las palabras de un set o de Flashcards, con «Palabra en / Pareja en».
   Los idiomas: «Palabra en» (la respuesta; la voz habla en ese idioma) y «Pareja en» (otro idioma, 🖼 imagen o lo que tenga cada pregunta). */
window.VDTplSet = function (V) {
  "use strict";
  const { $, esc, t, toast, openModal } = V;
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const X = () => window.VDExCore, LS = () => window.LEERSET;
  const vals = o => Array.isArray(o) ? o.filter(x => x != null) : o ? Object.values(o) : [];
  const P = p => `teachers/${V.user.uid}/${p}`;
  const nm = l => l === "img" ? "🖼 " + t("seOptImg") : t("vlLang_" + l);
  const imgOf = es => (V.autoImg ? V.autoImg(es) : "") || "";
  const hasImg = id => V.hasImg ? V.hasImg(id) : true;

  /* idiomas: «Palabra en» = los que tiene la fuente; «Pareja en» = los otros + 🖼 (si hay imágenes) + «—» (lo de cada pregunta) */
  function langState(src, st, setIdioma) {
    const I = LS().idiomas(src, { imgOf, hasImg }), codes = I.codes;
    if (!codes.length) return { codes, pars: [], show: false };
    if (!codes.includes(st.pal)) st.pal = codes.includes(setIdioma || "es") ? (setIdioma || "es") : codes[0];
    const pars = [...codes.filter(c => c !== st.pal), ...(I.img ? ["img"] : [])];
    if (st.par == null || (st.par !== "" && !pars.includes(st.par))) st.par = pars.find(c => c !== "img") || pars[0] || "";
    return { codes, pars, show: codes.length > 1 || I.img };
  }
  const langHTML = (L, st, id) => !L.show ? "" : `<div class="row fclangs tpllangs"><label>🗣 ${esc(t("fcPalEn"))} <select class="field" data-tl="pal" id="${id}Pal">${L.codes.map(l => `<option value="${l}"${l === st.pal ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label>
    <label>↔ ${esc(t("fcParEn"))} <select class="field" data-tl="par" id="${id}Par"><option value=""${st.par === "" ? " selected" : ""}>—</option>${L.pars.map(l => `<option value="${l}"${l === st.par ? " selected" : ""}>${esc(nm(l))}</option>`).join("")}</select></label></div>`;
  const whyOf = r => r.falta ? t("tplFalta_" + r.falta) : r.need;
  /* qué plantillas se pueden jugar: [{k, ex, n, ok, why}] */
  function lista(src, o) {
    const x = X(); if (!x || !LS()) return [];
    return LS().plantillas(src, o).filter(r => x.T[r.k]).map(r => { const need = r.ex ? x.need(r.ex) : ""; return Object.assign(r, { need, ok: !!r.ex && !need }); });
  }
  async function imgsOf(ex) { const ks = new Set(vals(ex.items).map(i => i.img).filter(Boolean)), out = {}; for (const k of ks) { try { const s = await V.getImg(k); if (s) out[k] = s; } catch (e) {} } return out; }
  async function play(src, k, o, before) {
    const r = LS().aEx(src, k, o); if (!r.ex) return toast(whyOf(r), true);
    const ex = JSON.parse(JSON.stringify(r.ex)); ex.imgs = await imgsOf(ex);
    if (before) before();
    if (window.EX && EX.tryPlay) EX.tryPlay(ex);
  }
  /* la sección «🧩 Plantillas» (en Elegir juego y en la ventana de Flashcards) */
  function section(el, get, opts) {
    opts = opts || {}; const st = opts.state || { pal: "", par: null }, id = opts.id || "tpl";
    const draw = () => {
      const S = get(); if (!el || !S) return;
      const src = S.src, L = langState(src, st, S.idioma), o = { pal: st.pal || S.idioma || "es", par: st.par == null ? "" : st.par, titulo: S.titulo || "", imgOf, hasImg, idioma: S.idioma };
      const R = lista(src, o), yes = R.filter(r => r.ok), no = R.filter(r => !r.ok), x = X();
      el.innerHTML = `${opts.head === false ? "" : `<h3 class="gsec">🧩 ${esc(t("tplRow"))}</h3>`}<p class="muted tplh">${esc(t("tplRowH"))}</p>${langHTML(L, st, id)}
        <div class="gcards tplcards">${yes.map(r => `<button class="gcard tpl" data-tplk="${r.k}" title="${esc(t("exD_" + r.k))}"><div class="gico">${x.T[r.k].ico}</div><h3>${esc(t("exT_" + r.k))}</h3><p>${esc(t("exD_" + r.k))}</p><div class="gtipos">✔ ${esc(t("tplN", { n: r.n }))}</div></button>`).join("")
          || `<p class="muted">${esc(t("tplNone"))}</p>`}</div>
        ${no.length ? `<details class="tplno"><summary>${esc(t("tplNo", { n: no.length }))}</summary><ul>${no.map(r => `<li data-tplno="${r.k}">${x.T[r.k].ico} <b>${esc(t("exT_" + r.k))}</b>: ${esc(whyOf(r))}</li>`).join("")}</ul></details>` : ""}`;
      el.querySelectorAll("[data-tl]").forEach(s => s.onchange = () => { st[s.dataset.tl] = s.value; draw(); });
      el.querySelectorAll("[data-tplk]").forEach(b => b.onclick = () => play(src, b.dataset.tplk, o, opts.before));
    };
    draw(); return { draw, state: st };
  }

  /* fuentes: un set manual (sus preguntas y grupos) o sets de Flashcards (sus palabras) */
  async function srcOfSets(ids) {
    const sets = (V.sets && V.sets()) || {}, qs = [], grupos = [];
    for (const id of ids) { const h = sets[id] || {}; vals(h.grupos).forEach(g => { if (!grupos.includes(g)) grupos.push(g); });
      const q = (await B.get(P("setq/" + id))) || {}; Object.values(q).sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0)).forEach(x => qs.push(window.QM ? QM.normalizar(x) : x)); }
    const h = sets[ids[0]] || {}; return { src: { qs, grupos }, titulo: ids.length === 1 ? (h.titulo || h.name || "") : "", idioma: h.idioma || "", portada: ids.length === 1 ? (h.portada || "") : "" };      // 14F-2: la portada = imagen del 🖼 Puzle
  }
  async function srcOfFlash(ids) {
    const words = window.VL ? await VL.wordCards(ids) : [], rows = window.VL ? VL.setRows() : [];
    const r = rows.find(x => x.id === ids[0]) || {};
    return { src: words, titulo: ids.length === 1 ? (r.name || "") : "", idioma: (words[0] && words[0].main) || "es" };
  }
  /* ▶ de Flashcards: solo la fila de plantillas (E4) */
  async function openFlash(ids) {
    ids = (ids || []).filter(Boolean); if (!ids.length) return;
    const S = await srcOfFlash(ids); if (!S.src.length) return toast(t("tplEmptyFc"), true);
    openModal(`<h2>▶ 🧩 ${esc(t("tplRow"))} · ${esc(S.titulo || t("nSelected", { n: ids.length }))}</h2><div id="tplFcBox"></div><div id="clFcBox"></div><div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { wide: true, onOpen: (m, done) => { section(m.querySelector("#tplFcBox"), () => S, { head: false, id: "tplFc", before: () => done(null) });
        if (window.CL && window.TABLERO) CL.section(m.querySelector("#clFcBox"), () => S, { before: () => done(null) }); } });          // 14F (P1): también las actividades de clase
  }

  /* «Palabras de un set» al crear una plantilla: desplegable de fuentes + idiomas → texto para la lista de palabras (copia) e imágenes por palabra */
  function fromPickerHTML() {
    const rows = window.VL ? VL.setRows() : [], sets = Object.entries((V.sets && V.sets()) || {}).filter(([, h]) => h && h.motor === "q").map(([id, h]) => ({ id, name: h.titulo || h.name || "—" }));
    const by = (a, b) => String(a.name).localeCompare(String(b.name), "es", { sensitivity: "base", numeric: true });
    if (!rows.length && !sets.length) return "";
    return `<div class="tplfrom"><div class="row"><label>📥 ${esc(t("tplFrom"))} <select class="field" id="tplFrom"><option value="">—</option>
      ${rows.length ? `<optgroup label="🃏 Flashcards">${rows.slice().sort(by).map(r => `<option value="f:${esc(r.id)}">${esc(r.name)}</option>`).join("")}</optgroup>` : ""}
      ${sets.length ? `<optgroup label="🎮 ${esc(t("s14bManual"))}">${sets.sort(by).map(s => `<option value="s:${esc(s.id)}">${esc(s.name)}</option>`).join("")}</optgroup>` : ""}</select></label>
      <span id="tplFromLang"></span><button class="btn small" id="tplFromGo" disabled>⬇ ${esc(t("tplFromGo"))}</button></div><div class="msg" id="tplFromMsg"></div></div>`;
  }
  /* onTake({lines, imgs: {texto: imgId}, lang, n}) */
  function wireFromPicker(root, getTpl, onTake) {
    const sel = root.querySelector("#tplFrom"); if (!sel) return;
    const st = { pal: "", par: null }; let S = null;
    const drawLang = () => { const box = root.querySelector("#tplFromLang"); if (!box) return; if (!S) { box.innerHTML = ""; return; }
      const L = langState(S.src, st, S.idioma); box.innerHTML = langHTML(L, st, "tplFr");
      box.querySelectorAll("[data-tl]").forEach(s => s.onchange = () => { st[s.dataset.tl] = s.value; drawLang(); }); };
    sel.onchange = async () => { const v = sel.value; S = null; root.querySelector("#tplFromGo").disabled = true; root.querySelector("#tplFromMsg").textContent = "";
      if (v) { S = v[0] === "f" ? await srcOfFlash([v.slice(2)]) : await srcOfSets([v.slice(2)]); root.querySelector("#tplFromGo").disabled = false; } drawLang(); };
    root.querySelector("#tplFromGo").onclick = () => {
      if (!S) return; const tpl = getTpl(); const o = { pal: st.pal || "es", par: st.par == null ? "" : st.par, imgOf, hasImg, idioma: S.idioma };
      const r = LS().aEx(S.src, tpl, o), msg = root.querySelector("#tplFromMsg");
      if (!r.ex) { msg.className = "msg bad"; msg.textContent = "⚠ " + whyOf(r); return; }
      const ex = r.ex, cols = ((X().T[tpl] || {}).cols) || "ab", imgs = {}, lines = [];
      if (tpl === "completar") lines.push(...String(ex.text || "").split("\n"));
      else ex.items.forEach(it => { const a = String(it.a || "").replace(/;/g, ","); if (!a) return;
        if (cols.includes("g")) lines.push(a + " ; " + (ex.groups[it.g] || "")); else if (cols.includes("b") && it.b) lines.push(a + " ; " + String(it.b).replace(/;/g, ",")); else lines.push(a);
        if (it.img) imgs[a] = it.img; });
      msg.className = "msg ok"; msg.textContent = "✔ " + t("tplFromOk", { n: lines.length, i: Object.keys(imgs).length });
      onTake({ lines, imgs, lang: o.pal, n: lines.length });
    };
  }

  return { section, lista, play, openFlash, srcOfSets, srcOfFlash, fromPickerHTML, wireFromPicker, langState };
};
