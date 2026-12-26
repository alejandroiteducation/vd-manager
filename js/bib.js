/* VD Manager · 📚 Biblioteca común de los profesores (Fase 16B, v0.41-b2; fase16.md §4, §4b, §8 y §10). index.html lo arranca con VDBib(VDM, {...}) → window.BIB.

   PALABRAS  bib/pal/{pid} = {l1,w1,l2,w2,st,n,at} · pid = l1:w1:l2:w2 (l1 < l2, minúsculas, . # $ [ ] / → _) · bib/dir/{l}/{w}/{pid} = {l,w,st,n} (los dos sentidos)
             bib/palh/{pid}/{uid} = fecha. st: dic (está en el diccionario) · new · sus (posible falta: sin dir, solo la ve el administrador) · ok · col (coloquial) · no (rechazada: sin dir y no vuelve)
   IMÁGENES  bib/img/{iid} = {st,w,h,size,at} · iid = 40 primeras letras del SHA-256 de la imagen · imgd, imgm (160 px), imgh/{iid}/{uid}, imgp/{l}/{w}/{iid}, imgk/{iid}/{l:w} · den/{iid}/{uid} = {why,at}
             bib/ret/{iid} = ±fecha: retirada (no vuelve a entrar); positiva = por derechos o por una persona → aviso a quien la copió
   EN LA CUENTA  images/{id}/bid = iid compartida ("~iid" = se parece mucho a esa y no ha entrado) · bc = iid de la que se copió · priv = 🔒 No compartir · profile/bibAsk = ya se ha preguntado por lo anterior

   CUÁNDO ENTRA: lo que el profesor escribe, elige o pone se apunta en una cola (tocar) y se manda unos segundos después de guardar, ya con la palabra terminada.
   REVISAR (v0.43-b1.1): propuesta, dónde está, quién y «para luego», en js/revisa.js.
   La cola se guarda en este navegador: si se cierra la app o no hay internet, sigue la próxima vez. Manda database.rules.json. */
window.VDBib = function (V, X) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] }), { $, esc, t, toast, openModal, confirmBox } = V, D = () => window.VDDic;
  const LG = ["es", "et", "en", "ru"], ESPERA = window.VDM_BIB_MS || 12000, SIDE = 640, MAXB = 75000, MAXD = 100000, MINI = 160, MAXM = 12000, LIM = 300;
  const me = () => V.user.uid, T = p => `teachers/${me()}/${p}`, ents = o => Object.entries(o || {}), dormir = ms => new Promise(r => setTimeout(r, ms));
  const denied = e => /permission[-_ ]?denied/i.test(String((e && (e.code || "")) + " " + ((e && e.message) || "")));
  const RV = () => window.REV;                                                              // v0.43-b1.1: js/revisa.js
  const S = { on: false, seq: 0, q: new Map(), tm: null, run: false, hecho: new Set(), bulk: 0, ret: {}, dic: null };
  const A = { on: false, offs: [], sus: {}, nue: {}, den: {}, img: {}, tab: "", pg: 0, sel: new Set(), mini: new Map(), pal: new Map(), who: new Map(), solo: false, esp: false };
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  const huella = async d => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(d))).slice(0, 40), IID = /^[a-f0-9]{40}$/;

  /* ======================= PALABRAS ======================= */
  const keyOf = w => w.toLowerCase().replace(/[.#$\[\]\/]/g, "_");
  const VALE = /^[¡¿]?[\p{L}\p{M}][\p{L}\p{M}\s'’.,!?-]*$/u;
  /* texto de una casilla → {l, w, k} sin artículo, o null si no es una palabra o expresión corta */
  function palabra(l, w) {
    if (!LG.includes(l) || !D()) return null; w = D().limpio(w, l).replace(/^-|-$/g, ""); if (!w) return null;
    const k = D().clave(w, l), s = D().sinArt(k, l); if (s !== k) w = w.slice(w.length - s.length);                          // «el perro» y «perro» son la misma
    if (!VALE.test(w) || w.length > 40 || w.split(/\s+/).length > 4) return null;
    if (/^\p{Lu}\P{Lu}*$/u.test(w) && D().listo() && LG.some(x => x !== l && D().buscar(w.toLowerCase(), l, x, true).length)) w = w.toLowerCase();      // «Perro» → «perro»; los nombres propios se quedan
    return { l, w, k: keyOf(w) };
  }
  function pareja(a, b) { if (!a || !b || a.l === b.l) return null; if (a.l > b.l) [a, b] = [b, a]; return { l1: a.l, w1: a.w, k1: a.k, l2: b.l, w2: b.w, k2: b.k, pid: `${a.l}:${a.k}:${b.l}:${b.k}` }; }
  const parejas = L => { const W = L.map(x => palabra(x.l, x.w)).filter(Boolean), out = []; W.forEach((a, i) => W.slice(i + 1).forEach(b => { const p = pareja(a, b); if (p) out.push(p); })); return out; };
  const enDic = p => { const h = (a, la, b, lb) => D().buscar(a, la, lb, true).some(x => D().clave(x, lb) === D().clave(b, lb)); return h(p.w1, p.l1, p.w2, p.l2) || h(p.w2, p.l2, p.w1, p.l1); };
  const dirs = (p, st, n) => { const vis = /^(dic|new|ok|col)$/.test(st); return { [`bib/dir/${p.l1}/${keyOf(p.w1)}/${p.pid}`]: vis ? { l: p.l2, w: p.w2, st, n } : null, [`bib/dir/${p.l2}/${keyOf(p.w2)}/${p.pid}`]: vis ? { l: p.l1, w: p.w1, st, n } : null }; };
  const sirve = p => !(D().fold(p.w1) === D().fold(p.w2) && !enDic(p)) && !RV().mal(p).length;      // iguales en los dos idiomas y fuera del diccionario: nombre propio · v0.43-b1.1 (fallo 19): tampoco «cara» ↔ «la cara» con el segundo lado puesto como estonio
  async function contarPareja(p) {
    if (!p || S.hecho.has(p.pid) || !sirve(p)) return false;
    for (let k = 0; ; k++) {
      if (await B.get(`bib/palh/${p.pid}/${me()}`)) { S.hecho.add(p.pid); return false; }
      const c = await B.get("bib/pal/" + p.pid); if (c && c.st === "no") { S.hecho.add(p.pid); return false; }
      const x = c ? { ...c, n: (c.n || 0) + 1 } : { l1: p.l1, w1: p.w1, l2: p.l2, w2: p.w2, st: enDic(p) ? "dic" : D().parecida(p.w1, p.l1) || D().parecida(p.w2, p.l2) ? "sus" : "new", n: 1, at: B.now() };
      const up = { ["bib/pal/" + p.pid]: x, [`bib/palh/${p.pid}/${me()}`]: B.now() }; if (x.st !== "sus") Object.assign(up, dirs({ ...x, pid: p.pid }, x.st, x.n));
      try { await B.update("", up); S.hecho.add(p.pid); return true; } catch (e) { if (!denied(e) || k) throw e; }                     // otro profesor la ha sumado a la vez: se lee otra vez
    }
  }
  /* para el menú de traducciones: lo que usan los demás, por número de profesores */
  async function trad(word, src, dst) {
    if ((!S.on && !(window.OFF && OFF.on())) || !LG.includes(src) || !LG.includes(dst)) return []; const p = palabra(src, word); if (!p) return [];      // 16D: sin conexión, las revisadas que venían en la copia
    try { const lee = k => Promise.race([B.get(`bib/dir/${src}/${k}`), dormir(2500)]); let v = await lee(p.k); if (!v && D().usa(dst) && await window.VDTr.dic()) for (const k of D().letras(p.w, src).slice(0, 3)) if ((v = await lee(keyOf(k)))) break; return Object.values(v || {}).filter(x => x && x.l === dst).sort((a, b) => (b.n || 0) - (a.n || 0)).map(x => ({ t: x.w, n: x.n || 1, st: x.st })); }
    catch (e) { console.warn("biblioteca", e); return []; }
  }

  /* ======================= IMÁGENES ======================= */
  const bmp = d => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("imagen ilegible")); i.src = d; });
  function encaja(i, side, white) { const k = Math.min(1, side / Math.max(i.naturalWidth || 1, i.naturalHeight || 1)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round((i.naturalWidth || 1) * k)); c.height = Math.max(1, Math.round((i.naturalHeight || 1) * k)); const x = c.getContext("2d"); if (white) { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); } x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, c.width, c.height); return c; }
  function comprime(i, side, max) {
    for (const s of [side, side * .8, side * .6]) { let c = encaja(i, s, false), webp = c.toDataURL("image/webp", .8).startsWith("data:image/webp"); if (!webp) c = encaja(i, s, true);
      for (const q of [.8, .7, .6, .5, .4, .3]) { const d = c.toDataURL(webp ? "image/webp" : "image/jpeg", q); if (d.length <= max) return { d, w: c.width, h: c.height }; } } return null;
  }
  /* tal cual si ya cabe (así la misma imagen da la misma huella); si no, a 640 px */
  async function lista(d) { const i = await bmp(d), w = i.naturalWidth, h = i.naturalHeight; let r = Math.max(w, h) <= SIDE && d.length <= MAXD && d.length * .75 <= MAXB ? { d, w, h } : comprime(i, SIDE, Math.floor(Math.min(MAXD, MAXB / .75))); if (!r) return null; const m = comprime(i, MINI, MAXM); return m && { ...r, i, mini: m.d, size: Math.round(r.d.length * .75), iid: await huella(r.d) }; }
  /* «se parece mucho»: mismas proporciones y casi los mismos colores en lo que no es fondo blanco (24 × 24) */
  const N = 24; function muestra(i) { const c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, N, N); x.drawImage(i, 0, 0, N, N); return { p: x.getImageData(0, 0, N, N).data, r: (i.naturalWidth || 1) / (i.naturalHeight || 1) }; }
  function parecidas(a, b) { if (Math.abs(Math.log(a.r / b.r)) > .06) return false; let s = 0, n = 0; for (let k = 0; k < a.p.length; k += 4) { if (Math.min(a.p[k], a.p[k + 1], a.p[k + 2]) > 240 && Math.min(b.p[k], b.p[k + 1], b.p[k + 2]) > 240) continue; n++; s += (Math.abs(a.p[k] - b.p[k]) + Math.abs(a.p[k + 1] - b.p[k + 1]) + Math.abs(a.p[k + 2] - b.p[k + 2])) / 3; } return !n || s / n < 12; }
  const lwPath = (iid, lw) => { const i = lw.indexOf(":"); return `bib/imgp/${lw.slice(0, i)}/${lw.slice(i + 1)}/${iid}`; };
  const lws = L => [...new Set(L.map(x => palabra(x.l, x.w)).filter(x => x && !RV().esp(x.l, x.w)).map(x => x.l + ":" + x.k))];
  async function marcaImg(id, patch) { const m = V.imgs()[id]; if (!m) return; for (const [k, v] of Object.entries(patch)) v == null ? delete m[k] : m[k] = v; await B.update(T("images/" + id), patch); }
  const compartible = m => !!(m && !m.fondo && !m.priv && !m.bc);
  async function compartir(id, extra) {
    const m = V.imgs()[id]; if (!compartible(m)) return false; const W = lws([...X.palOf(m), ...(extra || [])]); if (!W.length) return false;
    const pon = (iid, L) => Object.fromEntries(L.flatMap(lw => [[lwPath(iid, lw), true], [`bib/imgk/${iid}/${lw}`, true]]));
    if (IID.test(m.bid || "")) { const k = await B.get("bib/imgk/" + m.bid); if (k) { const L = W.filter(x => !k[x]); if (L.length) await B.update("", pon(m.bid, L)); return !!L.length; } }     // ya estaba: solo las palabras nuevas
    if (/^[~-]/.test(m.bid || "")) return false;
    const d = await V.getImg(id); if (!d) return false; let r = null; try { r = await lista(d); } catch (e) { console.warn(e); } if (!r) return false;
    const ya = V.imgs()[id]; if (!ya || ya.priv || ya.size !== m.size || ya.w !== m.w || ya.h !== m.h) return false;                                                                         // la ha hecho privada, la ha cambiado o la ha borrado mientras tanto (el objeto puede ser otro: Firebase lo renueva al guardar)
    if (S.ret[r.iid] || await B.get("bib/ret/" + r.iid)) { await marcaImg(id, { bid: "-" }); return false; }
    const c = await B.get("bib/img/" + r.iid);
    if (c) { if (c.st === "den") return false; const up = pon(r.iid, W), h = `bib/imgh/${r.iid}/${me()}`; if (!await B.get(h)) up[h] = B.now(); await B.update("", up); await marcaImg(id, { bid: r.iid }); return true; }
    const vs = new Set(); for (const lw of W.slice(0, 6)) { const i = lw.indexOf(":"); ents(await B.get(`bib/imgp/${lw.slice(0, i)}/${lw.slice(i + 1)}`)).forEach(([x]) => vs.add(x)); }
    const mia = muestra(r.i); for (const x of [...vs].slice(0, 12)) { let o = null; try { o = await B.get("bib/imgm/" + x); } catch (e) { if (!denied(e)) throw e; } if (o) try { if (parecidas(mia, muestra(await bmp(o)))) { await marcaImg(id, { bid: "~" + x }); return false; } } catch (e) { console.warn(e); } }
    await B.update("", { ["bib/img/" + r.iid]: { st: "new", w: r.w, h: r.h, size: r.size, at: B.now() }, ["bib/imgd/" + r.iid]: r.d, ["bib/imgm/" + r.iid]: r.mini, [`bib/imgh/${r.iid}/${me()}`]: B.now(), ...pon(r.iid, W) });
    await marcaImg(id, { bid: r.iid }); return true;
  }
  /* quita la mía: entera si nadie más la había subido; si no, solo mi huella → "out" | "stay" | "den" */
  async function retirarMia(iid) {
    if (!IID.test(iid || "") || !await B.get(`bib/imgh/${iid}/${me()}`)) return "out"; const k = Object.keys(await B.get("bib/imgk/" + iid) || {}), up = { ["bib/img/" + iid]: null, ["bib/imgd/" + iid]: null, ["bib/imgm/" + iid]: null, [`bib/imgh/${iid}/${me()}`]: null };
    k.forEach(lw => { up[lwPath(iid, lw)] = null; up[`bib/imgk/${iid}/${lw}`] = null; });
    try { await B.update("", up); return "out"; } catch (e) { if (!denied(e)) throw e; }
    try { await B.set(`bib/imgh/${iid}/${me()}`, null); return "stay"; } catch (e) { if (!denied(e)) throw e; return "den"; }
  }
  async function privada(id, on) {
    const m = V.imgs()[id]; if (!m) return;
    try {
      if (!on) { await marcaImg(id, { priv: null }); toast("📚 " + t("bbPubOk")); return tocar("img|" + id); }
      const r = await retirarMia(m.bid); await marcaImg(id, { priv: true, bid: null }); toast("🔒 " + t(r === "stay" ? "bbPrivStay" : r === "den" ? "bbPrivDen" : "bbPrivOk"));
    } catch (e) { console.error(e); toast(t("saveError"), true); } finally { X.redraw(); }
  }
  /* fallo 23 (v0.43-b1.2) · una ficha ha cambiado de palabra y conserva la imagen: la vieja se quita de las palabras de la imagen, aquí y en la biblioteca, si ninguna otra tarjeta, pregunta o pareja la usa con ella.
     Las reglas solo dejan quitar palabras al administrador: los demás retiran la suya y la vuelven a compartir sin ella (si otro profesor también la había subido, en la común se queda) */
  /* fallo 27 (v0.43-b2): lo mismo con la pregunta de un set que lleva imagen. set = "q:" + set */
  const preg = async (sid, qid) => { const q = await B.get(T(`setq/${sid}/${qid}`)); return q ? { words: RV().palQ(q), img: (q.media || {}).img || "" } : null; };
  function viejasQ(sid, qid, a, b) { const i = b && (b.media || {}).img; if (!a || !i || (a.media || {}).img !== i || !RV()) return []; const K = x => { const p = palabra(x.l, x.w); return p ? p.l + ":" + p.k : ""; }, hay = new Set(RV().palQ(b).map(K)); return [...new Set(RV().palQ(a).map(K))].filter(k => k && !hay.has(k)).map(k => `pal|${i}|q:${sid}|${qid}|${k}`); }
  async function palVieja(id, sid, cid, lw) {
    const m = V.imgs()[id], l = lw.slice(0, 2), clave = x => { const p = palabra(x.l, x.w); return p ? p.l + ":" + p.k : ""; }; if (!m || !lw) return;
    const mia = X.palOf(m), propia = mia.some(x => clave(x) === lw), comun = IID.test(m.bid || "") && await B.get(`bib/imgk/${m.bid}/${lw}`); if (!propia && !comun) return;
    if ((await RV().donde({ img: [id] })).some(x => x.k !== "img" && x.words.some(w => clave(w) === lw))) return;
    const c = sid.startsWith("q:") ? await preg(sid.slice(2), cid) : window.VL ? await VL.bibCard(sid, cid) : null, nue = c && c.img === id ? c.words.filter(x => x.l === l) : [];
    if (propia) { const Q = mia.filter(x => clave(x) !== lw), H = new Set(Q.map(clave)); nue.forEach(x => { if (!H.has(clave(x))) { H.add(clave(x)); Q.push(x); } }); await marcaImg(id, { pal: Q.length ? Q.map(x => x.l + ":" + x.w) : [":"] }); }
    if (!comun) return; const iid = m.bid, L = lws(nue);
    if (window.CU && CU.isAdmin()) { const up = { [lwPath(iid, lw)]: null, [`bib/imgk/${iid}/${lw}`]: null }; L.forEach(x => { up[lwPath(iid, x)] = true; up[`bib/imgk/${iid}/${x}`] = true; }); await B.update("", up); A.pal.delete(iid); return draw(); }
    const K = Object.keys(await B.get("bib/imgk/" + iid) || {}).filter(x => x !== lw).map(x => ({ l: x.slice(0, 2), w: x.slice(3) })); if (await retirarMia(iid) === "den") return; await marcaImg(id, { bid: null }); try { await compartir(id, [...K, ...nue]); } catch (e) { tocar("img|" + id, true); throw e; }      // sin conexión a medias: se vuelve a compartir en cuanto se pueda
  }
  /* ✂ o 🔁: la imagen ya no es la misma. nueva = otra foto (deja de ser una copia de la común) */
  async function cambiada(id, nueva) { const m = V.imgs()[id]; if (!m) return; try { const o = m.bid; if (nueva && m.bc) await marcaImg(id, { bc: null }); if (o) { await marcaImg(id, { bid: null }); await retirarMia(o); } } catch (e) { console.warn("biblioteca", e); } tocar("img|" + id); avisoRet(); }

  /* --- usar una común --- */
  const mias = () => new Set(Object.values(V.imgs()).flatMap(m => [m.bid, m.bc]).filter(Boolean));
  async function comunes(words, max = 8) {
    if (!S.on || !words || !words.length) return []; const K = [], put = (l, w) => { const p = palabra(l, w); if (p && !K.some(x => x.l === p.l && x.k === p.k)) K.push(p); };
    words.forEach(x => x.l ? put(x.l, x.w) : LG.forEach(l => put(l, x.w)));
    if (D().listo()) words.forEach(x => (x.l ? [x.l] : LG).forEach(a => LG.forEach(b => { if (a !== b) D().buscar(x.w, a, b).slice(0, 2).forEach(y => put(b, y)); })));
    const sc = new Map(), yo = mias(); await Promise.all(K.slice(0, 14).map(async (p, i) => { try { ents(await B.get(`bib/imgp/${p.l}/${p.k}`)).forEach(([iid]) => sc.set(iid, (sc.get(iid) || 0) + 1 / (1 + i))); } catch (e) { console.warn(e); } }));
    const L = [...sc].filter(([iid]) => !yo.has(iid)).sort((a, b) => b[1] - a[1]).slice(0, max), out = await Promise.all(L.map(async ([iid]) => { try { const [m, src] = await Promise.all([B.get("bib/img/" + iid), B.get("bib/imgm/" + iid)]); return m && src && m.st !== "den" ? { iid, src, m } : null; } catch (e) { return null; } }));
    return out.filter(Boolean).sort((a, b) => (b.m.st === "ok") - (a.m.st === "ok"));
  }
  async function usar(iid, name) {
    const [m, d, k] = await Promise.all([B.get("bib/img/" + iid), B.get("bib/imgd/" + iid), B.get("bib/imgk/" + iid)]); if (!m || !d) throw new Error("ya no está");
    const L = Object.keys(k || {}), n = name || (L.find(x => x.startsWith("es:")) || L[0] || "x:imagen").slice(3);
    return X.nueva(d, n, { w: m.w, h: m.h, size: m.size, bc: iid, pal: L.length ? L : null });
  }
  const PORQUE = ["der", "per", "ina", "pal"];
  async function denunciar(iid) {
    const why = await openModal(`<h2>⚑ ${esc(t("bbDenT"))}</h2><p>${esc(t("bbDenH"))}</p><div class="bbwhy">${PORQUE.map((x, i) => `<label class="cuchk"><input type="radio" name="bbW" value="${x}"${i ? "" : " checked"}> <span>${esc(t("bbW_" + x))}</span></label>`).join("")}</div><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small bad" id="bbDenOk">⚑ ${esc(t("bbDen"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#bbDenOk").onclick = () => done(m.querySelector("[name=bbW]:checked").value); } });
    if (!why) return false;
    try { await B.update("", { [`bib/img/${iid}/st`]: "den", [`bib/den/${iid}/${me()}`]: { why, at: B.now() } }); toast("⚑ " + t("bbDenOk")); return true; }
    catch (e) { console.warn(e); toast(t(denied(e) ? "bbDenYa" : "saveError"), true); return denied(e); }
  }
  /* --- retiradas por derechos o por una persona: aviso a quien la copió --- */
  const retiradas = () => ents(V.imgs()).filter(([, m]) => m && m.bc && S.ret[m.bc] > 0).map(x => x[0]);
  const box = () => $("bibRet");
  function avisoRet() {
    const h = box(); if (!h) return; const L = S.on ? retiradas() : []; h.style.display = L.length ? "" : "none"; h.innerHTML = L.length ? `<span>⚠ ${esc(t("bbRet", { n: L.length }))}</span> <button class="btn small acc" id="brV">${esc(t("bbRetV"))}</button>` : "";
    if (L.length) $("brV").onclick = async () => {
      const r = await openModal(`<h2>⚠ ${esc(t("bbRetT"))}</h2><p>${esc(t("bbRetH"))}</p>${retiradas().map(id => `<div class="curow"><img class="bbth" data-img="${esc(id)}" alt=""><div class="cuinfo"><b>${esc((V.imgs()[id] || {}).name || "")}</b></div><div class="cubtns"><button class="btn small acc" data-r="rep" data-id="${esc(id)}">🔁 ${esc(t("frReplace"))}</button><button class="btn small" data-r="use" data-id="${esc(id)}">${esc(t("whereUsed"))}</button><button class="btn small bad" data-r="del" data-id="${esc(id)}">🗑 ${esc(t("delete"))}</button></div></div>`).join("")}<div class="mbtns"><button class="btn small" data-close>${esc(t("close"))}</button></div>`,
        { onOpen: (m, done) => { V.hydrate(m); m.querySelectorAll("[data-r]").forEach(b => b.onclick = () => done(b.dataset)); } });
      if (!r) return; if (r.r === "rep") await V.replaceImg(r.id); else if (r.r === "del") await V.deleteImgs([r.id]); else await X.whereUsed(r.id); avisoRet();
    };
  }

  /* ======================= COLA ======================= */
  const QK = () => "vdmBibQ:" + me();
  const guarda = () => { try { S.q.size ? localStorage.setItem(QK(), JSON.stringify([...S.q.keys()])) : localStorage.removeItem(QK()); } catch (e) {} };
  /* "fc|set|ficha|pi" (p = parejas, i = imagen) · "q|set|pregunta" · "cl|set" · "img|id" · "par|pid" (de lo que ya había) · "pal|imagen|set|ficha|idioma:palabra" (la palabra que esa ficha ha dejado de tener) */
  function tocar(k, ya) { if (!S.on) return; k = [].concat(k); if (!ya && window.NUEVO) k = k.filter(x => !NUEVO.espera(x)); if (!k.length) return; k.forEach(x => S.q.set(x, 1));      /* lo recién creado espera a «Guardar» (js/nuevo.js) */ guarda(); clearTimeout(S.tm); S.tm = setTimeout(vaciar, ya ? 0 : ESPERA); }
  async function hacer(k) {
    const [a, x, y, z] = k.split("|");
    if (a === "img") return void await compartir(x);
    if (a === "pal") return void await palVieja(x, y, z, k.split("|")[4] || "");
    if (a === "par") { const [l1, w1, l2, w2] = JSON.parse(k.slice(4)); return void await contarPareja(pareja(palabra(l1, w1), palabra(l2, w2))); }
    let P = [];
    if (a === "fc") { const c = window.VL ? await VL.bibCard(x, y) : null; if (!c) return; if (z.includes("p")) P = parejas(c.words); if (z.includes("i") && c.img) await compartir(c.img, c.words); }
    else if (a === "q") { const q = await B.get(T(`setq/${x}/${y}`)); if (!q) return; P = deQ(q); }
    else if (a === "cl") P = deCl(await B.get(T("setx/" + x)));
    for (const p of P) await contarPareja(p);
  }
  const deQ = q => { if (!q) return []; if (q.tipo === "auto") { const w = q.palabra || {}; return parejas(LG.map(l => ({ l, w: w[l] || "" })).filter(x => x.w)); }
    if (q.tipo !== "traduce") return []; const ld = q.idioma || "et", lo = q.idioma_o || (ld === "es" ? "et" : "es"); return Object.values(q.correcta || []).flatMap(c => parejas([{ l: lo, w: q.texto || "" }, { l: ld, w: c || "" }])); };
  const deCl = x => { const L = (x && x.lados) || []; if (!x || !x.pares || !L[0] || !L[1]) return []; return Object.values(x.pares).flatMap(p => { const a = (p && p.a) || {}, b = (p && p.b) || {}; return a.t && b.t && !a.ia && !b.ia ? parejas([{ l: L[0], w: a.t }, { l: L[1], w: b.t }]) : []; }); };
  async function vaciar() {
    if (S.run || !S.on || !S.q.size) return; S.run = true; const s = S.seq; let red = false;
    try {
      if (!D() || !await window.VDTr.dic()) { red = true; return; }                          // sin diccionario no se sabe si es una falta: más tarde
      while (S.q.size && s === S.seq) {
        const L = [...S.q.keys()], ahora = window.VL && VL.bibEditing ? VL.bibEditing() : "", cl = !!(document.activeElement && document.activeElement.matches("#pCl [data-castx]")), libres = L.filter(k => !(ahora && (k.startsWith("fc|" + ahora + "|") || (k.startsWith("pal|") && k.includes("|" + ahora + "|")))) && !(cl && k.startsWith("cl|"))); if (!libres.length) { red = true; break; }     // la fila donde se está escribiendo espera
        const par = libres[0].startsWith("par|"), G = par ? libres.filter(k => k.startsWith("par|")).slice(0, 4) : [libres[0]];
        const R = await Promise.all(G.map(async k => { S.q.delete(k); try { await hacer(k); } catch (e) { if (s !== S.seq) return true; console.warn("biblioteca", k, e); if (!denied(e)) { S.q.set(k, 1); return false; } } return true; }));
        if (s !== S.seq) return; guarda(); avance(); if (R.includes(false)) { red = true; break; }
      }
    } finally { S.run = false; if (s === S.seq) { avance(); if (S.q.size) { clearTimeout(S.tm); S.tm = setTimeout(vaciar, red ? Math.max(ESPERA, 1000) * 2 : 0); } } }
  }
  function avance() { const h = $("bibBar"); if (!h || !S.bulk) return; const q = S.q.size; if (!q) { h.style.display = "none"; h.innerHTML = ""; toast("📚 " + t("bbAllOk")); S.bulk = 0; X.redraw(); return; } h.style.display = ""; h.innerHTML = `<span>📚 ${esc(t("bbDoing", { k: Math.max(0, S.bulk - q), n: S.bulk }))}</span>`; }

  /* ======================= LO QUE YA HABÍA: se pregunta una vez y se puede repasar ======================= */
  async function reunir() {
    await window.VDTr.dic(); const used = window.VL && VL.imgWords ? await VL.imgWords() : {}, im = [], P = new Map(), N = window.NUEVO, esp = N ? N.imgs() : new Set(); let sin = 0;
    for (const [id, m] of ents(V.imgs())) { if (!compartible(m) || m.bid || esp.has(id)) continue; const w = lws([...X.palOf(m), ...(used[id] || [])]); w.length ? im.push({ id, m, w, words: used[id] || [] }) : sin++; }
    const put = L => L.forEach(p => { if (sirve(p)) P.set(p.pid, p); });
    if (window.VL && VL.bibAll) (await VL.bibAll()).forEach(w => put(parejas(w)));
    for (const [id, qs] of ents(await B.get(T("setq")))) if (!N || !N.es("q", id)) for (const q of Object.values(qs || {})) put(deQ(q));
    for (const [id, x] of ents(await B.get(T("setx")))) if (!N || !N.es("cl", id)) put(deCl(x));
    return { im: im.sort((a, b) => ORD.cmp(a.m.name || "", b.m.name || "")), sin, P: [...P.values()].sort((a, b) => ORD.cmp(a.w1, b.w1)) };
  }
  async function preguntar() {
    const h = $("bibBar"), s = S.seq; if (!h || !(window.CU && (CU.info() || {}).mail)) return;
    try { if (await B.get(T("profile/bibAsk")) || s !== S.seq) return; const c = await B.get(T("vlib/s")); if (s !== S.seq || S.bulk) return; if (!ents(c).length && !Object.keys(V.imgs()).length && !Object.keys(V.sets()).length) { await B.set(T("profile/bibAsk"), "0"); return; } } catch (e) { return console.warn(e); }
    h.style.display = ""; h.innerHTML = `<span>📚 ${esc(t("bbAsk"))}</span> <button class="btn small acc" id="bbYes">${esc(t("bbAskY"))}</button> <button class="btn small" id="bbNo">${esc(t("bbAskN"))}</button>`;
    const fin = v => { h.style.display = "none"; h.innerHTML = ""; B.set(T("profile/bibAsk"), v).catch(() => {}); };
    $("bbNo").onclick = () => { fin("no"); toast(t("bbAskLater")); }; $("bbYes").onclick = async () => { if (await repasar()) fin("si"); };
  }
  async function repasar() {
    toast("⏳ " + t("loading")); let R; try { R = await reunir(); } catch (e) { console.error(e); toast(t("loadError"), true); return false; }
    if (!R.im.length && !R.P.length) { toast(t("bbNada")); return true; }
    const r = await openModal(`<h2>📚 ${esc(t("bbRevT"))}</h2><p>${esc(t("bbRevH"))}</p>
      ${R.P.length ? `<label class="cuchk"><input type="checkbox" id="rvP" checked> <span><b>${esc(t("bbRevP", { n: R.P.length }))}</b></span></label><details class="cudet"><summary>${esc(t("bbRevL"))}</summary><div class="bbpl">${R.P.map((p, i) => `<label><input type="checkbox" data-rp="${i}" checked> ${esc(p.w1)} <small>${p.l1.toUpperCase()}</small> ↔ ${esc(p.w2)} <small>${p.l2.toUpperCase()}</small></label>`).join("")}</div></details>` : ""}
      ${R.im.length ? `<label class="cuchk"><input type="checkbox" id="rvI" checked> <span><b>${esc(t("bbRevI", { n: R.im.length }))}</b><br><small class="muted">${esc(t("bbRevI2"))}</small></span></label><div class="bbgrid">${R.im.map((x, i) => `<label class="bbc"><input type="checkbox" data-ri="${i}" checked><img data-img="${esc(x.id)}" alt=""><small>${esc(x.w.map(y => y.slice(3)).slice(0, 4).join(" · "))}</small></label>`).join("")}</div>` : ""}
      ${R.sin ? `<p class="muted" style="font-size:var(--t14)">${esc(t("bbRevSin", { n: R.sin }))}</p>` : ""}<div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="rvOk"></button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => { V.hydrate(m, true); const g = s => [...m.querySelectorAll(s)], pinta = () => { m.querySelector("#rvOk").textContent = t("bbRevOk", { n: g("[data-rp]:checked,[data-ri]:checked").length }); }; pinta();
        m.addEventListener("change", e => { if (e.target.id === "rvP") g("[data-rp]").forEach(x => { x.checked = e.target.checked; }); if (e.target.id === "rvI") g("[data-ri]").forEach(x => { x.checked = e.target.checked; }); pinta(); });
        m.querySelector("#rvOk").onclick = () => done({ p: g("[data-rp]:checked").map(x => R.P[+x.dataset.rp]), i: g("[data-ri]:checked").map(x => R.im[+x.dataset.ri]), no: g("[data-ri]:not(:checked)").map(x => R.im[+x.dataset.ri].id) }); } });
    if (!r) return false;
    try { if (r.no.length) { const up = {}; r.no.forEach(id => { if (V.imgs()[id]) { V.imgs()[id].priv = true; up[id + "/priv"] = true; } }); await B.update(T("images"), up); }
      for (const x of r.i) if (x.words.length && !X.palOf(x.m).some(y => y.l)) await X.imgAssoc(x.id, x.words, true); } catch (e) { console.error(e); toast(t("saveError"), true); return false; }
    const L = [...r.i.map(x => "img|" + x.id), ...r.p.map(p => "par|" + JSON.stringify([p.l1, p.w1, p.l2, p.w2]))]; if (L.length) { tocar(L, true); S.bulk = S.q.size; avance(); }                       // v0.42-b1.2: sin contar dos veces lo que ya estaba en la cola
    X.redraw(); return true;
  }

  /* ======================= 🛡 → 📚 BIBLIOTECA ======================= */
  const TABS = [["den", "⚑"], ["sus", "✍"], ["nue", "🔤"], ["img", "🖼"], ["lue", "🕓"]], PG = { sus: 50, nue: 50, den: 30, img: 30, lue: 50 };
  const esImg = id => IID.test(id), lue = () => ["sus", "nue", "img"].flatMap(k => ents(A[k])).filter(([id]) => RV().luego(id));                  // 🕓 lo que el administrador ha dejado para luego: aparte y sin contar en el aviso
  const deTab = k => k === "lue" ? lue() : k === "den" ? ents(A.den) : ents(A[k]).filter(([id]) => !RV().luego(id));
  const cuantos = () => A.on ? ["den", "sus", "nue", "img"].reduce((s, k) => s + deTab(k).length, 0) : 0;
  function adminOn() { adminOff(); A.on = true; const w = (k, p, st) => A.offs.push(B.onQuery(p, "st", st, v => { A[k] = v || {}; X.nav(); draw(); }, LIM, e => console.warn(k, e))); w("den", "bib/img", "den"); w("sus", "bib/pal", "sus"); w("nue", "bib/pal", "new"); w("img", "bib/img", "new"); RV().adminOn(() => { X.nav(); draw(); const h = $("adBody"); if (h && h.dataset.sug && V.MAIN() === "admin") CU.render(); }); }
  function adminOff() { A.offs.forEach(f => { try { f(); } catch (e) {} }); A.offs = []; A.on = false; RV().adminOff(); A.solo = false; A.sus = {}; A.nue = {}; A.den = {}; A.img = {}; A.sel.clear(); }
  let dt = null; const draw = () => { clearTimeout(dt); dt = setTimeout(() => { const el = $("adBody"); if (A.on && el && el.dataset.bib && V.MAIN() === "admin" && !el.contains(document.activeElement && document.activeElement.matches("input,select,textarea") && document.activeElement.type !== "checkbox" ? document.activeElement : null)) CU.render(); }, 60); };
  const lim = n => n >= LIM ? LIM + "+" : n;
  const listo = () => !!D() && D().listo();
  function renderAdmin(el) {
    if (!el) return; el.dataset.bib = "1"; if (!A.tab) A.tab = (TABS.find(([k]) => k !== "lue" && deTab(k).length) || ["nue"])[0]; const pal = A.tab === "sus" || A.tab === "nue";
    if (!listo() && cuantos() && !A.esp) { A.esp = true; window.VDTr.dic().then(ok => { A.esp = false; if (ok) draw(); }); }                      // las propuestas salen del diccionario: al llegar, se repinta
    const M = pal && listo() ? deTab(A.tab).filter(([, p]) => RV().mal(p).length) : []; if (!M.length) A.solo = false;
    const L = (A.solo && M.length ? M : deTab(A.tab)).sort((a, b) => esImg(a[0]) - esImg(b[0]) || (b[1].n || 0) - (a[1].n || 0) || (a[1].at || 0) - (b[1].at || 0)), n = PG[A.tab], max = Math.max(0, Math.ceil(L.length / n) - 1); A.pg = Math.min(A.pg, max); const V0 = L.slice(A.pg * n, A.pg * n + n), ids = new Set(L.map(x => x[0])); [...A.sel].forEach(x => { if (!ids.has(x)) A.sel.delete(x); });
    const VP = V0.filter(x => !esImg(x[0])), VI = V0.filter(x => esImg(x[0]));
    el.innerHTML = `<div class="subtabs bbtabs">${TABS.map(([k, i]) => { const c = deTab(k).length; return `<button class="tab${k === A.tab ? " on" : ""}" data-bt="${k}">${i} ${esc(t("bbT_" + k))}${c ? ` <span class="cubadge${k === "lue" ? " gris" : ""}">${lim(c)}</span>` : ""}</button>`; }).join("")}</div><p class="muted" style="font-size:var(--t14)">${esc(t("bbH_" + A.tab))}</p>`
      + (M.length ? `<div class="cunote rvbar2"><span>⚠ ${esc(t(M.length > 1 ? "rvEspN" : "rvEsp1", { n: M.length }))}</span><button class="btn small" id="rvSolo">${esc(t(A.solo ? "rvTodas" : "rvSolo"))}</button><button class="btn small bad" id="rvOut">🗑 ${esc(t("rvQuitar", { n: M.length }))}</button></div>` : "")
      + (!V0.length ? `<p class="bbnada">✔ ${esc(t("bbVacio"))}</p>` : (VP.length ? palHTML(VP) : "") + (VI.length ? imgHTML(VI) : ""))
      + (max ? `<div class="row c"><button class="btn small" data-pg="-1"${A.pg ? "" : " disabled"}>‹</button><span>${A.pg + 1} / ${max + 1}</span><button class="btn small" data-pg="1"${A.pg < max ? "" : " disabled"}>›</button></div>` : "");
    el.querySelectorAll("[data-bt]").forEach(b => b.onclick = () => { A.tab = b.dataset.bt; A.pg = 0; A.solo = false; A.sel.clear(); renderAdmin(el); });
    el.querySelectorAll("[data-pg]").forEach(b => b.onclick = () => { A.pg += +b.dataset.pg; A.sel.clear(); renderAdmin(el); });
    if (M.length) { $("rvSolo").onclick = () => { A.solo = !A.solo; A.pg = 0; A.sel.clear(); renderAdmin(el); };
      $("rvOut").onclick = async e => { const b = e.currentTarget; if (!await confirmBox(t("rvQuitarQ", { n: M.length }) + " " + M.slice(0, 6).map(([, p]) => orden(p).map(x => x[1]).join(" ↔ ")).join(" · ") + (M.length > 6 ? "…" : ""), t("delete"))) return; b.disabled = true; let ok = 0; for (const [pid] of M) if (await palSt(pid, "no")) ok++; toast("✔ " + t("bbDone", { n: ok })); draw(); }; }
    if (VP.length) palWire(el, VP); if (VI.length) imgWire(el, VI);
  }
  /* --- palabras --- */
  const snUrl = p => { const w = p.l1 === "et" ? p.w1 : p.l2 === "et" ? p.w2 : ""; return w ? "https://sonaveeb.ee/search/unif/dlall/dsall/" + encodeURIComponent(w) : ""; };
  const orden = p => p.l2 === "es" ? [[p.l2, p.w2], [p.l1, p.w1]] : [[p.l1, p.w1], [p.l2, p.w2]];                                     // el español, delante
  const LEN = l => t("vlLang_" + l).toLowerCase();
  const propHTML = p => { if (!listo()) return ""; const M = RV().mal(p), r = RV().propuesta(p), n = r && (r.w1 !== p.w1 ? 1 : 2);
    return (M.length ? `<small class="rvesp">⚠ ${esc(M.map(i => t("rvEsp", { w: p["w" + i], l: LEN(p["l" + i]) })).join(" · "))}</small>` : "")
      + (r ? `<small class="rvprop">💡 ${esc(t(r.por === "dic" ? "rvDic" : "rvProp"))} <b lang="${p["l" + n]}">${esc(r.por === "dic" ? r["w" + n] : orden({ ...p, w1: r.w1, w2: r.w2 }).map(x => x[1]).join(" ↔ "))}</b> <button class="btn small" data-p="use">${esc(t("rvUsar"))}</button></small>` : ""); };
  const palHTML = L => `<div class="row bbsel"><label class="cuchk" style="margin:0"><input type="checkbox" id="bpAll"> <span>${esc(t("selectAll"))}</span></label><span class="sp"></span><button class="btn small acc" data-many="ok" disabled>✔ ${esc(t("bbKeep"))}</button><button class="btn small" data-many="fix" disabled>✎ ${esc(t("bbFix"))}</button><button class="btn small" data-many="col" disabled>💬 ${esc(t("bbCol"))}</button><button class="btn small bad" data-many="no" disabled>🗑 ${esc(t("delete"))}</button></div>`
    + L.map(([pid, p]) => { const [a, b] = orden(p), u = snUrl(p), lg = RV().luego(pid); return `<div class="curow" data-pid="${esc(pid)}"><input type="checkbox" class="bbck" data-ck="${esc(pid)}"${A.sel.has(pid) ? " checked" : ""} aria-label="${esc(a[1])}"><div class="cuinfo"><span class="bbpar"><b lang="${a[0]}">${esc(a[1])}</b> <small>${a[0].toUpperCase()}</small> ↔ <b lang="${b[0]}">${esc(b[1])}</b> <small>${b[0].toUpperCase()}</small></span><small class="muted"><span data-who="${esc(pid)}">👥 ${esc(t(p.n > 1 ? "bbN" : "bbN1", { n: p.n }))}</span><span data-dym="${esc(pid)}"></span></small>${propHTML(p)}</div>
      <div class="cubtns"><button class="btn small acc" data-p="ok" title="${esc(t("bbKeep"))}">✔ ${esc(t("bbKeep"))}</button><button class="btn small" data-p="fix">✎ ${esc(t("bbFix"))}</button><button class="btn small" data-p="ir">📍 ${esc(t("rvIr"))}</button><button class="btn small" data-p="lue">${lg ? "↩ " + esc(t("rvLuegoX")) : "🕓 " + esc(t("rvLuego"))}</button><button class="btn small" data-p="col">💬 ${esc(t("bbCol"))}</button><button class="btn small" data-p="no">🗑 ${esc(t("delete"))}</button>${u ? `<a class="btn small" href="${esc(u)}" target="_blank" rel="noopener">🔎 Sõnaveeb</a>` : ""}</div></div>`; }).join("");
  const parHTML = p => orden(p).map(([l, w]) => `<b lang="${l}">${esc(w)}</b> <small>${l.toUpperCase()}</small>`).join(" ↔ ");
  function palWire(el, L) {
    const q = s => [...el.querySelectorAll(s)], sel = () => q("[data-many]").forEach(b => { b.disabled = !A.sel.size; if (b.dataset.many === "fix") b.textContent = "✎ " + (A.sel.size ? t("rvFixN", { n: A.sel.size }) : t("bbFix")); }); sel(); const all = el.querySelector("#bpAll"); if (all) all.onchange = () => { q("[data-ck]").forEach(c => { c.checked = all.checked; all.checked ? A.sel.add(c.dataset.ck) : A.sel.delete(c.dataset.ck); }); sel(); };
    q("[data-ck]").forEach(c => c.onchange = () => { c.checked ? A.sel.add(c.dataset.ck) : A.sel.delete(c.dataset.ck); sel(); });
    q("[data-many]").forEach(b => b.onclick = async () => { const ids = L.map(x => x[0]).filter(x => A.sel.has(x)); if (b.dataset.many === "fix") return corregirVarias(ids); if (b.dataset.many === "no" && !await confirmBox(t("bbDelQ", { n: ids.length }), t("delete"))) return; q("[data-many]").forEach(x => { x.disabled = true; }); let ok = 0; for (const pid of ids) if (await palSt(pid, b.dataset.many)) ok++; A.sel.clear(); toast("✔ " + t("bbDone", { n: ok })); draw(); });
    q("[data-p]").forEach(b => b.onclick = async () => { const pid = b.closest("[data-pid]").dataset.pid; const k = b.dataset.p; if (k === "fix" || k === "use") return corregir(pid, k === "use"); if (k === "ir") return verPar(pid); b.disabled = true; if (k === "lue") { if (!await RV().ponLuego(pid, !RV().luego(pid)) && b.isConnected) b.disabled = false; return; } if (!await palSt(pid, b.dataset.p)) { if (b.isConnected) b.disabled = false; } });
    L.forEach(async ([pid]) => { try { const h = await huellas(pid), s = el.querySelector(`[data-who="${CSS.escape(pid)}"]`), q = RV().quien(h); if (s && q) s.innerHTML = "👤 " + q; } catch (e) { console.warn(e); } });
    if (A.tab === "sus" && L.length) window.VDTr.dic().then(ok => { if (ok) L.forEach(([pid, p]) => { const s = el.querySelector(`[data-dym="${CSS.escape(pid)}"]`), x = [D().parecida(p.w1, p.l1), D().parecida(p.w2, p.l2)].filter(Boolean); if (s && x.length) s.innerHTML = ` · <b class="bbdym">${esc(x.map(y => "¿" + y + "?").join(" "))}</b>`; }); });
  }
  const huellas = pid => memo(A.who, pid, () => B.get("bib/palh/" + pid));
  /* 📍 la pareja, con quién la puso */
  async function verPar(pid) { const p = A.sus[pid] || A.nue[pid] || await B.get("bib/pal/" + pid); if (!p) return; const h = await huellas(pid).catch(() => null) || {}; return RV().lugares({ titulo: parHTML(p), busca: { par: pid }, quien: RV().quien(h), ajena: Object.keys(h).length > 0 && !h[me()], desde: { par: pid } }); }
  /* al volver de corregir en la tarjeta: si la pareja ya no está en ningún sitio y solo era mía, sale de la biblioteca (borrada, no rechazada) */
  async function olvida(pid, falta) { const p = await B.get("bib/pal/" + pid); if (!p || !/^(new|sus)$/.test(p.st)) return false; const h = Object.keys(await B.get("bib/palh/" + pid) || {}); if (h.length !== 1 || h[0] !== me() || !await falta()) return false; await B.update("", { ["bib/pal/" + pid]: null, ["bib/palh/" + pid]: null, ...dirs({ ...p, pid }, "no", 0), ...RV().limpia(pid) }); S.hecho.delete(pid); return true; }
  async function palSt(pid, st) { try { const p = await B.get("bib/pal/" + pid); if (!p) return true; await B.update("", { ["bib/pal/" + pid]: { ...p, st }, ...dirs({ ...p, pid }, st, p.n), ...RV().limpia(pid) }); return true; } catch (e) { console.error(e); toast(t("saveError"), true); return false; } }
  /* 16C · una sugerencia de los alumnos aceptada: entra revisada (o coloquial). Devuelve las escrituras, que van junto con la de la sugerencia */
  async function acepta(la, wa, lb, wb, st) {
    const p = pareja(palabra(la, wa), palabra(lb, wb)); if (!p) return {}; const c = await B.get("bib/pal/" + p.pid), x = c ? { ...c, st } : { l1: p.l1, w1: p.w1, l2: p.l2, w2: p.w2, st, n: 1, at: B.now() };
    return { ["bib/pal/" + p.pid]: x, ...dirs({ ...x, pid: p.pid }, st, x.n), ...(c ? {} : { [`bib/palh/${p.pid}/${me()}`]: B.now() }) };
  }
  /* la corregida entra revisada con los profesores que usaban la mala; la mala queda rechazada. v0.43-b1.1: con la casilla, cambia también en mis tarjetas, sets y 🧲 (los de los demás, nunca) */
  async function corregir(pid, usar) {
    const p = await B.get("bib/pal/" + pid); if (!p) return; await window.VDTr.dic(); const pr = listo() ? RV().propuesta(p) : null, ya = pr && (usar || pr.por !== "dic") ? pr : p; let L = null;
    const f = n => { const l = p["l" + n], w = p["w" + n], v = ya["w" + n], O = listo() ? RV().opciones(p, n).filter(x => x !== v) : []; return `<label for="bf${n}">${esc(t("vlLang_" + l))}</label><input class="field w" id="bf${n}" maxlength="40" lang="${l}" value="${esc(v)}">${v !== w ? `<small class="muted">${esc(t("bbEra", { w }))}</small>` : ""}${O.length ? `<div class="rvop">📖 ${O.map(x => `<button type="button" class="chip" data-op="${n}" lang="${l}">${esc(x)}</button>`).join(" ")}</div>` : ""}`; };
    const r = await openModal(`<h2>✎ ${esc(t("bbFix"))}</h2>${p.l2 === "es" ? f(2) + f(1) : f(1) + f(2)}<div id="bfD" class="rvdon"><span class="muted">⏳ ${esc(t("rvBusca"))}</span></div><p class="muted" style="font-size:var(--t14)">${esc(t("rvFixH"))}</p><p class="msg" id="bfM"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="bfOk">${esc(t("save"))}</button></div>`,
      { sticky: true, onOpen: (m, done) => {
        RV().donde({ par: pid }).then(x => { L = x; const d = m.querySelector("#bfD"); if (!d) return; d.innerHTML = L.length ? `<label class="cuchk"><input type="checkbox" id="bfMio" checked> <span><b>${esc(t(L.length > 1 ? "rvMioN" : "rvMio1", { n: L.length }))}</b></span></label><details class="cudet"><summary>${esc(t("rvVer"))}</summary>${L.map((y, i) => RV().sitioHTML(y, i)).join("")}</details>` : `<span class="muted">${esc(t("rvNoMio"))}</span>`; V.hydrate(d); }).catch(e => { console.error(e); const d = m.querySelector("#bfD"); if (d) d.innerHTML = `<span class="msg bad">${esc(t("loadError"))}</span>`; });
        m.querySelectorAll("[data-op]").forEach(b => b.onclick = () => { $("bf" + b.dataset.op).value = b.textContent; });
        m.querySelector("#bfOk").onclick = () => { const a = palabra(p.l1, $("bf1").value), b = palabra(p.l2, $("bf2").value); if (!a || !b) { $("bfM").className = "msg bad"; $("bfM").textContent = t("bbFixBad"); return; } if (!L) { $("bfM").className = "msg"; $("bfM").textContent = t("rvBusca"); return; } done({ r: pareja(a, b), raw: [$("bf1").value, $("bf2").value], mio: !!(m.querySelector("#bfMio") || {}).checked }); }; } });
    if (!r) return;
    try { const n = await aplica(pid, p, r.r, r.raw, r.mio ? L : null); toast("✔ " + t("bbFixed") + (n ? " · " + t(n > 1 ? "rvHechoN" : "rvHecho1", { n }) : "")); } catch (e) { console.error(e); toast(t("saveError"), true); }
  }
  /* guarda una corrección: p = la mala · N = la buena · raw = lo escrito en las dos casillas · L = mis sitios donde cambiarla (null = ninguno). Devuelve en cuántos ha cambiado */
  async function aplica(pid, p, N, raw, L) {
    const n = L ? await RV().corrige(L, p, N, raw) : 0; if (L) await corrigeImgs(p, N);
    if (N.pid === pid) { const x = { ...p, w1: N.w1, w2: N.w2, st: "ok" }; await B.update("", { ["bib/pal/" + pid]: x, ...dirs({ ...x, pid }, "ok", x.n), ...RV().limpia(pid) }); return n; }
    const [o, h1, h2] = await Promise.all([B.get("bib/pal/" + N.pid), B.get("bib/palh/" + pid), B.get("bib/palh/" + N.pid)]), H = { ...(h1 || {}), ...(h2 || {}) }, x = { l1: N.l1, w1: N.w1, l2: N.l2, w2: N.w2, st: "ok", n: Math.max(1, Object.keys(H).length), at: (o && o.at) || B.now() }, up = { ["bib/pal/" + N.pid]: x, ...dirs({ ...x, pid: N.pid }, "ok", x.n), ["bib/pal/" + pid]: { ...p, st: "no" }, ...dirs({ ...p, pid }, "no", p.n), ...RV().limpia(pid) };
    ents(h1).forEach(([u, at]) => { if (!(h2 || {})[u]) up[`bib/palh/${N.pid}/${u}`] = at; }); await B.update("", up); return n;
  }
  /* v0.43-b1.2 · ✎ Corregir (n): una fila por pareja, con las dos casillas. Las propuestas salen ya puestas, como al corregir una; las del diccionario se ofrecen al lado.
     Solo se guarda lo que cambia; lo demás sigue en la lista sin revisar. La fila que no vale se queda abierta con su aviso. */
  async function corregirVarias(ids) {
    const tm = setTimeout(() => toast("⏳ " + t("loading")), 500); let F, D0;
    try { await window.VDTr.dic(); F = (await Promise.all(ids.map(pid => B.get("bib/pal/" + pid).then(p => p && { pid, p })))).filter(Boolean); } catch (e) { console.error(e); return toast(t("loadError"), true); } finally { clearTimeout(tm); }
    if (!F.length) return draw();
    F.forEach((x, i) => { const r = listo() ? RV().propuesta(x.p) : null; x.i = i; x.o = x.p.l2 === "es" ? [2, 1] : [1, 2]; x.pr = r && r.por !== "dic" ? r : null; x.v = x.pr ? { 1: r.w1, 2: r.w2 } : { 1: x.p.w1, 2: x.p.w2 }; });
    const dondeT = RV().dondeVarias(F.map(x => x.pid)); dondeT.catch(() => {}); let hechas = 0, sitios = 0, trabaja = false; const total = F.length;
    const casilla = (x, n) => { const l = x.p["l" + n]; return `<div class="rvvc"><label for="rv${x.i}_${n}">${esc(t("vlLang_" + l))}</label><input class="field w" id="rv${x.i}_${n}" data-vi="${x.i}" data-vn="${n}" maxlength="40" lang="${l}" value="${esc(x.v[n])}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="rv${x.i}_${n}e"><small class="muted" id="rv${x.i}_${n}e">${esc(t("bbEra", { w: x.p["w" + n] }))}</small><div class="rvop" data-vop="${x.i}_${n}"></div></div>`; };
    const fila = x => `<div class="rvvf" data-vf="${x.i}">${casilla(x, x.o[0])}<span class="rvvs" aria-hidden="true">↔</span>${casilla(x, x.o[1])}<button type="button" class="btn small icon rvvr" data-vr="${x.i}" tabindex="-1" title="${esc(t("rvVarVuelve"))}" aria-label="${esc(t("rvVarVuelve"))}: ${esc(x.p.w1)} – ${esc(x.p.w2)}">↺</button><p class="msg bad rvvm" data-vm="${x.i}" role="alert"></p></div>`;
    await openModal(`<h2>✎ ${esc(t(total > 1 ? "rvVarT" : "rvVarT1", { n: total }))}</h2><p class="muted" style="font-size:var(--t14);margin-top:0">${esc(t("rvVarH"))}</p><div class="row" style="margin:0 0 8px"><button type="button" class="btn small" id="rvvP"></button></div>
      <div id="rvvL">${F.map(fila).join("")}</div><div id="rvvD" class="rvdon"><span class="muted">⏳ ${esc(t("rvBusca"))}</span></div><p class="muted" style="font-size:var(--t14)">${esc(t("rvFixH"))}</p><p class="msg" id="rvvM" role="status"></p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="rvvOk">💾 ${esc(t("rvVarGuarda"))}</button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => {
        const q = s => m.querySelector(s), caja = (x, n) => q(`#rv${x.i}_${n}`), igual = (a, b) => String(a).trim() === String(b).trim(), dice = (x, k) => { q(`[data-vm="${x.i}"]`).textContent = k ? t(k) : ""; q(`[data-vf="${x.i}"]`).classList.toggle("mal", !!k); };
        /* al lado de cada casilla, lo que dice el diccionario según el otro lado de la pareja; y lo que ha cambiado, marcado */
        const pinta = x => { [1, 2].forEach(n => { const c = caja(x, n), O = listo() ? RV().opciones(x.p, n).filter(y => !igual(y, c.value)) : []; q(`[data-vop="${x.i}_${n}"]`).innerHTML = O.length ? "📖 " + O.map(y => `<button type="button" class="chip" tabindex="-1" data-vo="${x.i}_${n}" lang="${x.p["l" + n]}">${esc(y)}</button>`).join(" ") : ""; c.classList.toggle("cambia", !igual(c.value, x.p["w" + n])); });
          q(`[data-vr="${x.i}"]`).disabled = [1, 2].every(n => igual(caja(x, n).value, x.p["w" + n])); const P = F.filter(y => y.pr && [1, 2].some(n => !igual(caja(y, n).value, y.pr["w" + n]))), b = q("#rvvP"), k = F.filter(y => y.pr).length; b.textContent = "💡 " + t("rvVarTodas", { n: k }); b.disabled = !P.length; };
        const pon = (x, w) => { [1, 2].forEach(n => { caja(x, n).value = w["w" + n]; }); dice(x); pinta(x); }; F.forEach(pinta);
        q("#rvvP").onclick = () => F.forEach(x => { if (x.pr) pon(x, x.pr); });
        q("#rvvL").addEventListener("input", e => { if (e.target.dataset.vi) { const x = F.find(y => y.i === +e.target.dataset.vi); dice(x); pinta(x); } });
        q("#rvvL").addEventListener("click", e => { const o = e.target.closest("[data-vo]"), v = e.target.closest("[data-vr]"); if (o) { const [i, n] = o.dataset.vo.split("_").map(Number), x = F.find(y => y.i === i), c = caja(x, n); c.value = o.textContent; dice(x); pinta(x); c.focus(); } else if (v) { const x = F.find(y => y.i === +v.dataset.vr); pon(x, x.p); caja(x, x.o[0]).focus(); } });
        q("#rvvL").addEventListener("keydown", e => { if (e.key !== "Enter" || e.isComposing || !e.target.dataset.vi) return; e.preventDefault(); const j = F.findIndex(y => y.i === +e.target.dataset.vi), lado = F[j].o.indexOf(+e.target.dataset.vn), y = F[j + (e.shiftKey ? -1 : 1)]; if (y) { const c = caja(y, y.o[lado]); c.focus(); c.select(); } else if (!e.shiftKey) q("#rvvOk").focus(); });      // Enter baja de fila, en la misma columna
        dondeT.then(M => { D0 = M; const d = q("#rvvD"), U = new Map(); if (!d) return; M.forEach(L => L.forEach(y => U.set(y.k + "|" + y.set + "|" + y.id, y))); const L = [...U.values()];
          d.innerHTML = L.length ? `<label class="cuchk"><input type="checkbox" id="rvvMio" checked> <span><b>${esc(t(L.length > 1 ? "rvVarMio" : "rvVarMio1", { n: L.length }))}</b></span></label><details class="cudet"><summary>${esc(t("rvVer"))}</summary>${L.map((y, i) => RV().sitioHTML(y, i)).join("")}</details>` : `<span class="muted">${esc(t("rvVarNoMio"))}</span>`; V.hydrate(d); })
          .catch(e => { console.error(e); const d = q("#rvvD"); if (d) d.innerHTML = `<span class="msg bad">${esc(t("loadError"))}</span>`; });
        const c0 = caja(F[0], F[0].o[0]); c0.focus({ preventScroll: true });
        q("#rvvOk").onclick = async () => {
          if (trabaja) return; const M = q("#rvvM"), dic = (k, v, mal) => { M.className = "msg" + (mal ? " bad" : ""); M.textContent = t(k, v); }; if (!D0) return dic(q("#rvvD .bad") ? "loadError" : "rvBusca", {}, !!q("#rvvD .bad"));
          const cambian = F.filter(x => [1, 2].some(n => !igual(caja(x, n).value, x.p["w" + n]))); if (!cambian.length) return dic("rvVarNada");
          const mio = !!(q("#rvvMio") || {}).checked, bien = [], mal = []; let k = 0;
          cambian.forEach(x => { const raw = [caja(x, 1).value, caja(x, 2).value], a = palabra(x.p.l1, raw[0]), b = palabra(x.p.l2, raw[1]); if (!a || !b) { mal.push(x); return dice(x, "bbFixBad"); } bien.push({ x, raw, N: pareja(a, b) }); });
          trabaja = true; m.querySelectorAll("input,button").forEach(e => { e.disabled = true; }); const H = new Set(bien.map(y => y.N.pid)); bien.sort((a, b) => H.has(b.x.pid) - H.has(a.x.pid));      // si una pasa a ser como estaba otra, primero se retira esa otra
          for (const { x, raw, N } of bien) { dic("rvVarVa", { k: ++k, n: bien.length }); if (N.w1 === x.p.w1 && N.w2 === x.p.w2) { x.ya = true; continue; }                                              // solo cambia el artículo: la pareja es la misma
            try { sitios += await aplica(x.pid, x.p, N, raw, mio ? D0.get(x.pid) || [] : null); hechas++; x.ya = true; A.sel.delete(x.pid); } catch (e) { console.error(e); mal.push(x); dice(x, "rvVarErr"); } }
          trabaja = false; if (!m.isConnected) return; if (!mal.length) return done(true);
          F = F.filter(x => { if (mal.includes(x)) return true; q(`[data-vf="${x.i}"]`).remove(); return false; }); m.querySelectorAll("input,button").forEach(e => { e.disabled = false; }); F.forEach(pinta); dic("rvVarMal", { ok: hechas, n: mal.length }, true); caja(mal[0], mal[0].o[0]).focus();
        }; } });
    if (hechas) toast("✔ " + t("rvVarOk", { n: hechas }) + (sitios ? " · " + t(sitios > 1 ? "rvHechoN" : "rvHecho1", { n: sitios }) : "") + (total > hechas ? " · " + t("rvVarQueda", { n: total - hechas }) : "")); draw();
  }
  /* las palabras de mis imágenes que llevaban esa pareja, y las de su copia en la biblioteca */
  async function corrigeImgs(p, r) {
    const C = [1, 2].filter(n => r["w" + n] !== p["w" + n]).map(n => [`${p["l" + n]}:${keyOf(p["w" + n])}`, `${p["l" + n]}:${r["w" + n]}`]), par = [1, 2].map(n => `${p["l" + n]}:${keyOf(p["w" + n])}`), k = x => { const w = palabra(x.l, x.w); return w ? w.l + ":" + w.k : ""; };
    for (const [id, m] of ents(V.imgs())) { const W = X.palOf(m), K = W.map(k); if (!m.pal || !par.every(x => K.includes(x))) continue; const N = [...new Set(W.map((x, i) => { const c = C.find(y => y[0] === K[i]); return c ? c[1] : x.l + ":" + x.w; }))]; await marcaImg(id, { pal: N });
      if (IID.test(m.bid || "") && await B.get("bib/img/" + m.bid)) { const up = {}; C.forEach(([a, b]) => { const y = lws([{ l: b.slice(0, 2), w: b.slice(3) }])[0]; up[lwPath(m.bid, a)] = null; up[`bib/imgk/${m.bid}/${a}`] = null; if (y) { up[lwPath(m.bid, y)] = true; up[`bib/imgk/${m.bid}/${y}`] = true; } }); await B.update("", up); A.pal.delete(m.bid); } }
  }
  /* --- imágenes --- */
  const imgHTML = L => `<div id="biEsp"></div>${A.tab === "img" ? `<div class="row bbsel"><span class="sp"></span><button class="btn small acc" id="biAll">✔ ${esc(t("bbKeepAll", { n: L.length }))}</button></div>` : ""}<div class="bbgrid adm">${L.map(([iid]) => `<button class="bbc" data-iid="${iid}"><img data-m="${iid}" alt=""><small data-k="${iid}">…</small></button>`).join("")}</div>`;
  const memo = (M, k, f) => { if (!M.has(k)) M.set(k, f().catch(e => { M.delete(k); throw e; })); return M.get(k); };
  const mini = iid => memo(A.mini, iid, () => B.get("bib/imgm/" + iid)), pals = iid => memo(A.pal, iid, () => B.get("bib/imgk/" + iid).then(v => Object.keys(v || {})));
  function imgWire(el, L) {
    L.forEach(async ([iid]) => { try { const [m, k] = await Promise.all([mini(iid), pals(iid)]), i = el.querySelector(`[data-m="${iid}"]`), s = el.querySelector(`[data-k="${iid}"]`); if (i && m) i.src = m; if (s) s.textContent = k.map(x => x.slice(3)).join(" · ") || "—"; } catch (e) { console.warn(e); } });
    el.querySelectorAll("[data-iid]").forEach(b => b.onclick = () => ficha(b.dataset.iid));
    if (A.tab !== "den") Promise.all(L.map(([iid]) => pals(iid).then(k => k.filter(x => RV().esp(x.slice(0, 2), x.slice(3))).map(x => [iid, x])).catch(() => []))).then(M => { const h = el.querySelector("#biEsp"), Q = M.flat(); if (!h || !listo() || !Q.length) return;      // palabras españolas puestas en otro idioma, en las imágenes de esta página
      h.innerHTML = `<div class="cunote rvbar2"><span>⚠ ${esc(t("rvImgEsp", { w: [...new Set(Q.map(x => `${x[1].slice(3)} (${x[1].slice(0, 2).toUpperCase()})`))].slice(0, 6).join(", ") }))}</span><button class="btn small" id="biEspOk">🧹 ${esc(t("rvImgQuitar", { n: Q.length }))}</button></div>`;
      $("biEspOk").onclick = async e => { e.currentTarget.disabled = true; try { await B.update("", Object.fromEntries(Q.flatMap(([iid, x]) => [[lwPath(iid, x), null], [`bib/imgk/${iid}/${x}`, null]]))); Q.forEach(([iid]) => A.pal.delete(iid)); toast("✔ " + t("bbDone", { n: Q.length })); draw(); } catch (x) { console.error(x); toast(t("saveError"), true); draw(); } }; });
    const a = $("biAll"); if (a) a.onclick = async () => { a.disabled = true; try { await B.update("", Object.fromEntries(L.map(([iid]) => [`bib/img/${iid}/st`, "ok"]))); toast("✔ " + t("bbDone", { n: L.length })); } catch (e) { console.error(e); toast(t("saveError"), true); if (a.isConnected) a.disabled = false; } };
  }
  async function ficha(iid) {
    let I; try { I = await Promise.all([B.get("bib/img/" + iid), B.get("bib/imgd/" + iid), B.get("bib/imgk/" + iid), B.get("bib/imgh/" + iid), B.get("bib/den/" + iid)]); } catch (e) { console.error(e); return toast(t("loadError"), true); }
    const [m, d, k0, h, den] = I; if (!m) return draw(); const W = Object.keys(k0 || {}), W0 = [...W], quien = u => X.quien(u) || "—", f = ms => new Date(ms).toLocaleDateString(V.locale ? V.locale() : undefined), malo = ents(den).some(([, x]) => x.why === "der" || x.why === "per");
    const r = await openModal(`<h2>🖼 ${esc(t("bbFicha"))}</h2><div style="text-align:center"><img class="bbbig" src="${esc(d || "")}" alt=""></div>
      ${den && m.st === "den" ? `<div class="cunote">${ents(den).map(([u, x]) => `⚑ <b>${esc(t("bbW_" + x.why))}</b> · ${esc(quien(u))} · ${esc(f(x.at))}`).join("<br>")}</div>` : ""}
      <p class="muted" style="font-size:var(--t14)">${m.w}×${m.h} · ${ents(h).map(([u, at]) => esc(t("bbSubio", { name: quien(u), d: f(at) }))).join(" · ")}</p>
      <label>🏷 ${esc(t("imWords"))}</label><div class="row" id="bkL"></div><div class="row"><input class="field" id="bkW" maxlength="40" style="flex:1;min-width:130px" placeholder="${esc(t("imWordAdd"))}" aria-label="${esc(t("imWordAdd"))}"><select class="field" id="bkG" aria-label="${esc(t("bbLang"))}">${LG.map(l => `<option value="${l}">${esc(t("vlLang_" + l))}</option>`).join("")}</select><button class="btn small" id="bkA">＋</button></div>
      <details class="cudet"${m.st === "den" ? " open" : ""}><summary>🗑 ${esc(t("bbOut"))}</summary><label class="cuchk"><input type="radio" name="bkR" value="a"${malo ? " checked" : ""}> <span>${esc(t("bbOutA"))}</span></label><label class="cuchk"><input type="radio" name="bkR" value="b"${malo ? "" : " checked"}> <span>${esc(t("bbOutB"))}</span></label><button class="btn small bad" id="bkOut">🗑 ${esc(t("bbOut"))}</button></details>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small" id="bkIr">📍 ${esc(t("rvIrI"))}</button>${m.st === "den" ? "" : `<button class="btn small" id="bkLue">${RV().luego(iid) ? "↩ " + esc(t("rvLuegoX")) : "🕓 " + esc(t("rvLuego"))}</button>`}<button class="btn small acc" id="bkOk">✔ ${esc(t("bbKeep"))}</button></div>`,
      { wide: true, onOpen: (mm, done) => { const L = mm.querySelector("#bkL"), w = mm.querySelector("#bkW"), pinta = () => { L.innerHTML = W.map((x, i) => `<span class="chip on${listo() && RV().esp(x.slice(0, 2), x.slice(3)) ? " rvmal" : ""}">${listo() && RV().esp(x.slice(0, 2), x.slice(3)) ? "⚠ " : ""}${esc(x.slice(3))} <small>${esc(x.slice(0, 2).toUpperCase())}</small> <button class="btn icon" data-rm="${i}" aria-label="${esc(t("delete"))}">✕</button></span>`).join("") || `<span class="muted">—</span>`; }; pinta();
        const add = () => { const p = palabra(mm.querySelector("#bkG").value, w.value); if (p && !W.includes(p.l + ":" + p.k)) W.push(p.l + ":" + p.k); if (p) w.value = ""; pinta(); };
        mm.querySelector("#bkA").onclick = () => { add(); w.focus(); }; w.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); add(); } }; L.onclick = e => { const b = e.target.closest("[data-rm]"); if (b) { W.splice(+b.dataset.rm, 1); pinta(); } };
        mm.querySelector("#bkIr").onclick = () => done("ir"); const bl = mm.querySelector("#bkLue"); if (bl) bl.onclick = () => done("lue");
        mm.querySelector("#bkOk").onclick = () => { add(); done("ok"); }; mm.querySelector("#bkOut").onclick = () => done(mm.querySelector("[name=bkR]:checked").value); } });
    if (!r) return; if (r === "lue") return void await RV().ponLuego(iid, !RV().luego(iid));
    if (r === "ir") return RV().lugares({ titulo: W0.map(x => `<b>${esc(x.slice(3))}</b> <small>${esc(x.slice(0, 2).toUpperCase())}</small>`).join(" · "), busca: { img: ents(V.imgs()).filter(([, x]) => x && (x.bid === iid || x.bc === iid)).map(x => x[0]) }, quien: RV().quien(h), ajena: !(h || {})[me()], desde: { img: iid } });
    const up = { ...RV().limpia(iid) };
    if (r === "ok") { up[`bib/img/${iid}/st`] = "ok"; W0.filter(x => !W.includes(x)).forEach(x => { up[lwPath(iid, x)] = null; up[`bib/imgk/${iid}/${x}`] = null; }); W.filter(x => !W0.includes(x)).forEach(x => { up[lwPath(iid, x)] = true; up[`bib/imgk/${iid}/${x}`] = true; }); }
    else { if (!await confirmBox(t("bbOutQ"), t("bbOut"))) return; ["img", "imgd", "imgm", "imgh", "imgk", "den"].forEach(x => { up[`bib/${x}/${iid}`] = null; }); W0.forEach(x => { up[lwPath(iid, x)] = null; }); up["bib/ret/" + iid] = r === "a" ? B.now() : -B.now(); }
    try { await B.update("", up); A.pal.delete(iid); toast(r === "ok" ? "✔ " + t("bbKept") : "🗑 " + t("bbOuted")); draw(); } catch (e) { console.error(e); toast(t("saveError"), true); }
  }

  /* ======================= ENTRAR Y SALIR ======================= */
  async function on() {
    off(); S.on = true; const s = S.seq; try { JSON.parse(localStorage.getItem(QK()) || "[]").forEach(k => S.q.set(k, 1)); } catch (e) {}
    try { S.ret = await B.get("bib/ret") || {}; } catch (e) { console.warn("biblioteca", e); }
    for (let i = 0; i < 100 && s === S.seq && !(V.imgsReady() && ["new", "old"].includes(window.VDSets.mode())); i++) await dormir(200);
    if (s !== S.seq) return; avisoRet(); if (S.q.size) { clearTimeout(S.tm); S.tm = setTimeout(vaciar, ESPERA); } preguntar();
  }
  function off() { S.seq++; S.on = false; clearTimeout(S.tm); S.q.clear(); S.run = false; S.hecho.clear(); S.bulk = 0; S.ret = {}; ["bibBar", "bibRet"].forEach(i => { const h = $(i); if (h) { h.style.display = "none"; h.innerHTML = ""; } }); }
  function relang() { if (!S.on) return; avisoRet(); avance(); if ($("bbYes")) preguntar(); }
  return { viejasQ, olvida, on, off, tocar, trad, comunes, usar, denunciar, privada, cambiada, repasar, relang, adminOn, adminOff, renderAdmin, pending: cuantos, acepta, _: { palabra, pareja, parejas, enDic, contarPareja, compartir, vaciar, lista, deQ, deCl, S, A } };
};
