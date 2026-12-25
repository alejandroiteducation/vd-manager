/* VD Manager · 🛡 → 📚: «📍 Ir a la palabra», «💡 Propuesta», 👤 quién y 🕓 «Para luego» (v0.43-b1.1; fase16.md §19). index.html lo arranca con VDRevisa(VDM, {…}) → window.REV.
   v0.43-b1.2: ✎ Corregir (n), varias parejas a la vez (la ventana está en js/bib.js, corregirVarias).
   Lo usan js/bib.js (palabras e imágenes) y js/sug.js (sugerencias de los alumnos).
   - DÓNDE ESTÁ: solo se mira el contenido de la cuenta que está abierta (Flashcards, preguntas de los sets, 🧲 actividades y sus imágenes). El de otros profesores no se lee: las reglas no dejan.
   - ESPAÑOL EN EL OTRO LADO: «la cara» puesta como estonio. Ya no entra en la biblioteca, y las que habían entrado se señalan y se quitan juntas.
   - PARA LUEGO: teachers/{admin}/bibl/{clave} = fecha · clave = pareja, imagen o "s:" + sugerencia. En la biblioteca no cambia nada: los demás la siguen viendo «sin revisar».
   Sin reglas nuevas. */
window.VDRevisa = function (V, X) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] }), { esc, t, toast, openModal } = V, D = () => window.VDDic, LG = ["es", "et", "en", "ru"], $ = id => document.getElementById(id);
  const T = p => `teachers/${V.user.uid}/${p}`, ents = o => Object.entries(o || {}), P = () => window.BIB._;
  const A = { luego: {}, off: null, v: null };

  /* ======================= ¿ESTÁ EN ESPAÑOL? ======================= */
  const ART = /^(?:el|la|los|las|un|una|unos|unas)\s+(?=\S)/i, LETRAS = { et: /[ñáéíóú¿¡]/i, en: /[ñ¿¡]/i, ru: /[ñ¿¡]/i };
  /* palabra puesta como estonio, inglés o ruso que en realidad es española: no existe en ese idioma y lleva artículo español, letras que solo tiene el español, o está en el diccionario como española con traducción a ese idioma */
  function esp(l, w) {
    if (!l || l === "es" || !D() || !D().listo() || !w) return false; if (D().conocida(w, l) || D().buscar(w, l, "es", true).length) return false;
    const s = w.replace(ART, ""); return s !== w || LETRAS[l].test(w) || D().buscar(s, "es", l, true).length > 0;
  }
  const mal = p => [1, 2].filter(n => esp(p["l" + n], p["w" + n]));

  /* ======================= PROPUESTA ======================= */
  /* → {w1, w2, por: "esp" | "sus" | "dic"} con la pareja entera ya corregida, o null si no hay nada mejor que proponer */
  function propuesta(p) {
    if (!D() || !D().listo()) return null; const w = { 1: p.w1, 2: p.w2 }, lado = n => p["l" + n], otro = n => 3 - n, primera = (x, a, b) => D().buscar(x, a, b, true)[0] || "";
    const M = mal(p); if (M.length === 1) { const n = M[0], o = otro(n), x = lado(o) === "es" ? primera(w[o], "es", lado(n)) : primera(w[n].replace(ART, ""), "es", lado(n)); return x ? { w1: p.w1, w2: p.w2, ["w" + n]: x, por: "esp" } : null; }
    if (M.length) return null; const f1 = D().parecida(p.w1, p.l1), f2 = D().parecida(p.w2, p.l2); if (f1 || f2) return { w1: f1 || p.w1, w2: f2 || p.w2, por: "sus" };
    const a = lado(2) === "es" ? 2 : 1, b = otro(a), L = D().buscar(w[a], lado(a), lado(b), true); if (L.some(x => D().clave(x, lado(b)) === D().clave(w[b], lado(b)))) return null;
    if (L.length) return { w1: p.w1, w2: p.w2, ["w" + b]: L[0], por: "dic" }; const R = primera(w[b], lado(b), lado(a)); return R && D().clave(R, lado(a)) !== D().clave(w[a], lado(a)) ? { w1: p.w1, w2: p.w2, ["w" + a]: R, por: "dic" } : null;
  }
  /* las del diccionario para cada lado, según lo que pone en el otro */
  const opciones = (p, n) => { const o = 3 - n, w = p["w" + o].replace(p["l" + o] === "es" ? "" : ART, ""); return (esp(p["l" + o], p["w" + o]) ? D().buscar(w, "es", p["l" + n], true) : D().buscar(p["w" + o], p["l" + o], p["l" + n], true)).slice(0, 4); };

  /* ======================= ¿DÓNDE ESTÁ? ======================= */
  const nuevo = (k, id) => !!(window.NUEVO && NUEVO.es(k, id)), porPos = o => ents(o).filter(x => x[1]).sort((a, b) => (a[1].pos ?? 1e9) - (b[1].pos ?? 1e9) || a[0].localeCompare(b[0])), nomSet = id => { const h = (V.sets() || {})[id]; return h ? h.titulo || h.title || "—" : ""; };
  const palQ = q => { if (q.tipo === "auto") { const w = q.palabra || {}; return LG.map(l => ({ l, w: l === "es" ? `${w.art || ""} ${w.es || ""}`.trim() : w[l] || "" })).filter(x => x.w); }
    if (q.tipo === "traduce") { const ld = q.idioma || "et", lo = q.idioma_o || (ld === "es" ? "et" : "es"); return [{ l: lo, w: q.texto || "" }, ...Object.values(q.correcta || []).map(c => ({ l: ld, w: c || "" }))].filter(x => x.w); }
    return [{ l: "", w: q.texto || "" }, ...Object.values(q.correcta || []).map(c => ({ l: "", w: String(c || "") }))].filter(x => x.w); };
  const imgsQ = q => [(q.media || {}).img, ...Object.values(q.imgc || {}), ...Object.values(q.imgi || {}), ...Object.values(q.pares || {}).flatMap(p => p ? [p.ia, p.ib] : [])].filter(Boolean);
  /* busca = {par: pid} · {img: [ids de imágenes propias]} · {pal: {l, k}} */
  async function donde(busca) {
    const { palabra, parejas, deQ, deCl } = P(), hay = L => L.some(p => p.pid === busca.par), una = L => L.some(x => { const p = palabra(x.l, x.w); return p && p.l === busca.pal.l && p.k === busca.pal.k; }), I = new Set(busca.img || []);
    const out = window.VL ? await VL.fichas((w, c) => busca.par ? hay(parejas(w)) : busca.pal ? una(w) : I.has(c.img)) : [];
    const [Q, C] = await Promise.all([B.get(T("setq")), B.get(T("setx"))]);
    for (const [id, qs] of ents(Q)) if (nomSet(id) && !nuevo("q", id)) porPos(qs).forEach(([qid, q], i) => { if (busca.par ? hay(deQ(q)) : busca.pal ? una(palQ(q)) : imgsQ(q).some(x => I.has(x))) out.push({ k: "q", set: id, id: qid, name: nomSet(id), n: i + 1, words: palQ(q), img: (q.media || {}).img || imgsQ(q)[0] || "" }); });
    for (const [id, x] of ents(C)) if (nomSet(id) && x && x.pares && !nuevo("cl", id)) { const L = x.lados || []; ents(x.pares).forEach(([i, p]) => { if (!p) return; const a = p.a || {}, b = p.b || {}, w = [{ l: L[0] || "", w: a.t || "" }, { l: L[1] || "", w: b.t || "" }].filter(y => y.w);
      if (busca.par ? hay(deCl({ lados: L, pares: [p] })) : busca.pal ? una(w) : I.has(a.img) || I.has(b.img)) out.push({ k: "cl", set: id, id: i, name: nomSet(id), n: +i + 1, words: w, img: a.img || b.img || "" }); }); }
    (busca.img || []).forEach(id => { const m = V.imgs()[id]; if (m) out.push({ k: "img", set: "", id, name: m.name || "", n: 0, words: X.palOf(m), img: id }); });
    return out;
  }
  /* lo mismo para varias parejas, leyendo una sola vez → Map(pareja → [sitios]) */
  async function dondeVarias(pids) {
    const { parejas, deQ, deCl } = P(), M = new Map(pids.map(p => [p, []])), de = L => [...new Set(L.map(p => p.pid))].filter(p => M.has(p)), cola = [];
    const F = window.VL ? await VL.fichas(w => { const h = de(parejas(w)); if (h.length) cola.push(h); return h.length > 0; }) : []; F.forEach((x, i) => cola[i].forEach(p => M.get(p).push(x)));
    const [Q, C] = await Promise.all([B.get(T("setq")), B.get(T("setx"))]);
    for (const [id, qs] of ents(Q)) if (nomSet(id) && !nuevo("q", id)) porPos(qs).forEach(([qid, q], i) => de(deQ(q)).forEach(p => M.get(p).push({ k: "q", set: id, id: qid, name: nomSet(id), n: i + 1, words: palQ(q), img: (q.media || {}).img || imgsQ(q)[0] || "" })));
    for (const [id, x] of ents(C)) if (nomSet(id) && x && x.pares && !nuevo("cl", id)) { const L = x.lados || []; ents(x.pares).forEach(([i, p]) => { if (!p) return; const a = p.a || {}, b = p.b || {}; de(deCl({ lados: L, pares: [p] })).forEach(z => M.get(z).push({ k: "cl", set: id, id: i, name: nomSet(id), n: +i + 1, words: [{ l: L[0] || "", w: a.t || "" }, { l: L[1] || "", w: b.t || "" }].filter(y => y.w), img: a.img || b.img || "" })); }); }
    return M;
  }
  const ICO = { fc: "🃏", q: "🎮", cl: "🧲", img: "🖼" };
  const sitioHTML = (x, i, boton) => `<div class="curow rvs"${boton ? ` data-si="${i}"` : ""}>${x.img ? `<img class="bbth" data-img="${esc(x.img)}" alt="">` : ""}<div class="cuinfo"><b>${ICO[x.k]} ${esc(x.name || "—")}</b><small class="muted">${esc(t("rvN_" + x.k, { n: x.n }))}</small>
    <span class="rvw">${x.words.map(w => `<span class="chip"${w.l ? ` lang="${w.l}"` : ""}>${esc(w.w)}${w.l ? ` <small>${w.l.toUpperCase()}</small>` : ""}</span>`).join(" ") || "—"}</span></div>${boton ? `<div class="cubtns"><button class="btn small acc" data-ir="${i}">${x.k === "img" ? "🏷 " + esc(t("imWords")) : "📍 " + esc(t("rvAbrir"))}</button></div>` : ""}</div>`;

  /* ventana «📍 ¿Dónde está?» → abre el sitio elegido. o = {titulo, busca, quien (texto ya escapado), ajena (de otro profesor), desde: {par | img | sug}} */
  async function lugares(o) {
    let L; const tm = setTimeout(() => toast("⏳ " + t("rvBusca")), 700); try { await window.VDTr.dic(); L = await donde(o.busca); } catch (e) { console.error(e); return toast(t("loadError"), true); } finally { clearTimeout(tm); }
    const r = await openModal(`<h2>📍 ${esc(t("rvDonde"))}</h2><p class="rvtit">${o.titulo}</p>${o.quien ? `<p class="muted" style="font-size:var(--t14)">👤 ${o.quien}</p>` : ""}${L.map((x, i) => sitioHTML(x, i, true)).join("") || `<p>${esc(t(o.ajena ? "rvAjena" : "rvNada"))}</p>`}${L.length && o.ajena ? `<p class="muted" style="font-size:var(--t14)">${esc(t("rvAjena2"))}</p>` : ""}<div class="mbtns"><button class="btn small" data-close>${esc(t("close"))}</button></div>`,
      { wide: true, onOpen: (m, done) => { V.hydrate(m); m.querySelectorAll("[data-ir]").forEach(b => b.onclick = () => done({ i: +b.dataset.ir })); } });
    if (r) await ir(L[r.i], o);
  }

  /* ======================= IR Y VOLVER ======================= */
  const espera = async (sel, n = 60) => { for (; n; n--) { const e = document.querySelector(sel); if (e && e.offsetParent !== null) return e; await new Promise(r => setTimeout(r, 100)); } return null; };
  function marca(sel) { let s = $("rvSt"); if (!sel) { if (s) s.remove(); return; } if (!s) { s = document.createElement("style"); s.id = "rvSt"; document.head.appendChild(s); } s.textContent = `${sel}{outline:3px solid var(--sI)!important;outline-offset:-2px;border-radius:10px}`; }      // con una regla y no con una clase: la lista se repinta sola al guardar
  async function ir(x, o) {
    if (x.k === "img") return X.imgWordsModal(x.id);
    const id = CSS.escape(x.id), sel = x.k === "fc" ? `#vlTab tr[data-id="${id}"]` : x.k === "q" ? `#seList [data-qid="${id}"]` : `#clRows [data-row="${id}"]`;
    await V.setMain(x.k === "fc" ? "vlib" : x.k === "q" ? "banks" : "cl"); if (V.MAIN() === "admin") return;                                                      // había algo recién creado sin decidir y ha preferido quedarse
    A.v = { ...o.desde, titulo: o.titulo }; barra(); marca(sel);
    if (x.k === "fc") await VL.abrir(x.set); else if (x.k === "q") await SE.open(x.set); else await CL.edit(x.set);
    const e = await espera(sel); if (!e) return; e.scrollIntoView({ block: "center" }); NAV.brilla(sel); if (x.k === "q") SE.openWin(x.id);
  }
  function barra() {
    let h = $("rvBar"); if (!A.v) { if (h) h.remove(); marca(""); return; } if (!h) { h = document.createElement("div"); h.id = "rvBar"; document.body.appendChild(h); }
    h.innerHTML = `<button class="btn small acc" id="rvVolver">← ${esc(t(A.v.sug ? "rvVolverS" : "rvVolver"))}</button><button class="btn small icon" id="rvX" title="${esc(t("close"))}" aria-label="${esc(t("close"))}">✕</button>`;
    $("rvVolver").onclick = volver; $("rvX").onclick = () => { A.v = null; barra(); };
  }
  async function volver() { if (window.SE && SE.win() && !await SE.closeWin()) return; await V.setMain("admin"); }
  /* al llegar a 🛡 (con el botón o por el menú): se quita la barra y, si la pareja ya no está en ningún sitio y solo era de esta cuenta, sale de la lista */
  async function llega() {
    const v = A.v; if (!v) return; A.v = null; barra(); const k = v.par || v.img || v.sug, sel = `#adBody [data-pid="${CSS.escape(k)}"],#adBody [data-iid="${CSS.escape(k)}"],#adBody [data-sp="${CSS.escape(k)}"]`;
    if (v.par) try { if (await BIB.olvida(v.par, async () => !(await donde({ par: v.par })).length)) return toast("✔ " + t("rvFuera")); } catch (e) { console.warn("revisar", e); }
    const e = await espera(sel, 20); if (e) { e.scrollIntoView({ block: "center" }); NAV.brilla(sel.split(",").find(x => document.querySelector(x))); }
  }

  /* ======================= CORREGIR TAMBIÉN EN MIS TARJETAS Y SETS ======================= */
  const pre = (w, l) => { const k = D().clave(w, l), s = D().sinArt(k, l); return s === k ? "" : w.slice(0, w.length - s.length); }, May = /^\p{Lu}/u;
  /* p = pareja mala · r = la buena · raw = lo escrito en las dos casillas (con su artículo, si lo lleva) → f(idioma, texto, artículo aparte o null) */
  function cambio(p, r, raw) {
    const { palabra } = P(), K = [1, 2].map(n => palabra(p["l" + n], p["w" + n]));
    return (l, v, art) => { const n = p.l1 === l ? 1 : p.l2 === l ? 2 : 0; if (!n || r["w" + n] === p["w" + n]) return null; const x = palabra(l, v); if (!x || !K[n - 1] || x.k !== K[n - 1].k) return null;
      const a0 = pre(v, l), a1 = pre(String(raw[n - 1]).trim(), l); let w = r["w" + n]; if (May.test(v.slice(a0.length)) && !May.test(p["w" + n])) w = w[0].toUpperCase() + w.slice(1);
      return art === null || a0 || l !== "es" ? { w: (a1 || a0) + w } : { w, art: a1 ? a1.trim().toLowerCase() : undefined }; };
  }
  async function corrigeQ(x, f) {
    const b = T(`setq/${x.set}/${x.id}`), q = await B.get(b); if (!q) return 0; const up = {}; let n = 0;
    if (q.tipo === "auto") LG.forEach(l => { const w = q.palabra || {}, v = w[l]; if (!v) return; const r = f(l, v, l === "es" ? w.art || "" : null); if (!r) return; n++; up[`${b}/palabra/${l}`] = r.w;
      if (l === "es") { if (r.art !== undefined) up[b + "/palabra/art"] = r.art; ["syl", "sylM", "gap"].forEach(k => { if (w[k] != null) up[`${b}/palabra/${k}`] = null; }); if (q.texto === v) up[b + "/texto"] = r.w; } });
    else if (q.tipo === "traduce") { const ld = q.idioma || "et", lo = q.idioma_o || (ld === "es" ? "et" : "es"), a = q.texto && f(lo, q.texto, null); if (a) { n++; up[b + "/texto"] = a.w; } ents(q.correcta).forEach(([i, c]) => { const r = c && f(ld, String(c), null); if (r) { n++; up[`${b}/correcta/${i}`] = r.w; } }); }
    if (!n) return 0; up[T(`sets/${x.set}/updatedAt`)] = B.now(); await B.update("", up); if (V.dropCards) V.dropCards(x.set); return n;
  }
  async function corrigeCl(x, f) {
    const b = T(`setx/${x.set}`), c = await B.get(b), p = c && (c.pares || {})[x.id], L = (c && c.lados) || []; if (!p) return 0; const up = {}; let n = 0;
    ["a", "b"].forEach((k, i) => { const v = (p[k] || {}).t, r = v && f(L[i], v, null); if (r) { n++; up[`${b}/pares/${x.id}/${k}/t`] = r.w; } }); if (!n) return 0; up[T(`sets/${x.set}/updatedAt`)] = B.now(); await B.update("", up); return n;
  }
  /* cambia la pareja en todos los sitios de la lista; devuelve en cuántos */
  async function corrige(L, p, r, raw) { const f = cambio(p, r, raw); let n = 0; for (const x of L) if (await (x.k === "fc" ? VL.corrigeFicha(x.set, x.id, f) : x.k === "q" ? corrigeQ(x, f) : x.k === "cl" ? corrigeCl(x, f) : 0)) n++; return n; }

  /* ======================= 👤 QUIÉN · 🕓 PARA LUEGO ======================= */
  const f = ms => new Date(ms).toLocaleDateString(V.locale ? V.locale() : undefined);
  /* huella {uid: fecha} → «tú y TK · 23/12/2026» */
  function quien(h) { const L = ents(h).sort((a, b) => a[1] - b[1]); if (!L.length) return ""; const N = L.map(([u]) => u === V.user.uid ? t("rvTu") : X.quien(u) || "—"); return esc(N.slice(0, 2).join(", ") + (N.length > 2 ? " +" + (N.length - 2) : "")) + " · " + esc(f(L[0][1])); }
  const luego = k => !!A.luego[k];
  async function ponLuego(k, on) { try { await B.update("", { [T("bibl/" + k)]: on ? B.now() : null }); toast(on ? "🕓 " + t("rvLuegoOk") : "↩ " + t("rvLuegoNo")); return true; } catch (e) { console.error(e); toast(t("saveError"), true); return false; } }
  function adminOn(cb) { adminOff(); A.off = B.on(T("bibl"), v => { A.luego = v || {}; cb(); }); }
  function adminOff() { if (A.off) try { A.off(); } catch (e) {} A.off = null; A.luego = {}; A.v = null; barra(); }
  return { esp, mal, propuesta, opciones, palQ, donde, dondeVarias, sitioHTML, lugares, ir, llega, corrige, quien, luego, limpia: k => A.luego[k] ? { [T("bibl/" + k)]: null } : {}, ponLuego, adminOn, adminOff, _: { A, cambio } };
};
