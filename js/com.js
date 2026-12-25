/* VD Manager · 🌍 Comunidad: catálogo de Flashcards, Sets, plantillas y 🧲 entre profesores aceptados (Fase 17, v0.42-b1; fase17.md). index.html lo arranca con VDCom(VDM, {...}) → window.COM.

   BASE   cat/{pid} = FICHA {k: fc|set|tpl|cl, owner, oname, t, d?, n, lg:"es,et", lvl?, tema?, tp?, ni, na, size, at, at0, st?:"den"} · pid = {uid}_f_{id} (Flashcards) o {uid}_s_{id} (lo que vive en sets/)
          catm/{pid} miniatura · catd/{pid} CONTENIDO (texto JSON) · catx/{pid}/{i0…|a0…} imágenes y audios que no están en la biblioteca común
          catq/{pid}/{uid} = {why, at} denuncia · catr/{pid} = {why, at, t, oname} retirada por el administrador: no se puede volver a publicar hasta que la borre
          El catálogo descarga solo cat; lo demás, al abrir. at es la versión: actualizar exige uno mayor. La Historia (Fase 18) añadirá un tipo a k.
   CONTENIDO  {v:1, k, id, h: cabecera limpia, c: contenido, im: {imagen: {…, r: "b:"+huella de la biblioteca común | "i3", p: era 🔒}}, au: {audio: {…, r: "a0"}}, mas?: [{id, h, c}] sets de palabras de una plantilla antigua}
   EN LA CUENTA  cabecera.comu = {at, u: updatedAt al publicar} · cabecera.de = {id, at, oname} en una copia · favcom/{pid} = fecha · profile/comAsk = ya se preguntó por lo marcado 🌐
   Nunca va: alumnos, grupos de clase, enlaces publicados, carpetas ni estadísticas. Manda database.rules.json. */
window.VDCom = function (V, X) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] }), { $, esc, t, toast, openModal, confirmBox, openMenu, rid, norm } = V;
  const me = () => V.user.uid, T = p => `teachers/${me()}/${p}`, ents = o => Object.entries(o || {}), vals = o => Object.values(o || {}).filter(x => x != null);
  const PID = /^[\w@:-]{1,64}_[fs]_[\w@~: -]{1,80}$/, IDOK = /^[\w@~: -]{1,80}$/, IID = /^[a-f0-9]{40}$/, MAXT = 8e6, MAXJ = 990000, MAXI = 560000, MAXA = 1300000, PAG = 24;
  const ICO = { fc: "🃏", set: "🎮", tpl: "🧩", cl: "🧲" }, KS = ["fc", "set", "tpl", "cl"], LV = ["A1", "A2", "B1", "B2", "C1"], WHY = ["der", "per", "ina", "otr"];
  const denied = e => /permission[-_ ]?denied/i.test(String((e && (e.code || "")) + " " + ((e && e.message) || "")));
  const S = { on: false, seq: 0, cat: null, at: 0, tab: "cat", f: { q: "", k: "", l: "", lv: "", fav: false }, n: PAG, fav: {}, off: null, mini: new Map(), una: new Map(), busy: false };
  const A = { on: false, off: null, den: {}, q: "", cat: null, ret: null };
  const pidDe = (tp, id) => `${me()}_${tp}_${id}`, mia = p => !!V.user && String(p).startsWith(me() + "_");
  const FC = () => (window.VL ? VL._state().S : {}) || {}, SETS = () => V.sets() || {};
  const cab = (tp, id) => (tp === "f" ? FC() : SETS())[id], base = tp => tp === "f" ? "vlib/s/" : "sets/", tit = h => String((h && (h.titulo || h.name)) || "").trim();
  const kDe = (tp, h) => tp === "f" ? "fc" : h.motor === "q" ? "set" : h.motor === "cl" ? "cl" : "tpl";
  const fecha = ms => ms ? new Date(ms).toLocaleDateString(V.locale(), { day: "numeric", month: "short", year: "numeric" }) : "", mb = n => (n / 1048576).toLocaleString(V.locale(), { maximumFractionDigits: n < 1e6 ? 2 : 1, minimumFractionDigits: 0 }) + " MB";
  const listo = () => !!(S.on && window.VDSets && VDSets.mode() === "new" && !(window.OFF && OFF.on()));

  /* ======================= REUNIR LO QUE SE PUBLICA ======================= */
  const FUERA = ["pub", "pubAt", "pubAt0", "share", "ind", "com", "comu", "de", "vis", "fav", "carpeta", "folder", "pa", "paAt", "cat", "parent", "order", "from", "fromFc", "createdAt", "updatedAt"];
  const limpia = h => { const o = JSON.parse(JSON.stringify(h || {})); FUERA.forEach(k => delete o[k]); return o; };
  const recorre = (o, f) => { if (typeof o === "string") f(o); else if (o && typeof o === "object") Object.values(o).forEach(x => recorre(x, f)); };
  function sinFc(o) { if (o && typeof o === "object") { if (o.media && o.media.fc) delete o.media.fc; Object.values(o).forEach(sinFc); } return o; }                 // de qué flashcard salió: es de la cuenta de origen
  /* quita una imagen 🔒. En una tarjeta de 🧲 que era solo la imagen queda su nombre, para que la pareja siga teniendo dos lados */
  function quita(o, ids) {
    if (!o || typeof o !== "object") return;
    for (const [k, x] of Object.entries(o)) { if (typeof x === "string" && ids.has(x)) { if (Array.isArray(o)) o[k] = ""; else { delete o[k]; if (k === "img" && o.m === "img") { o.m = "t"; if (!o.t) o.t = ids.get(x); } } } else quita(x, ids); }
  }
  async function reune(tp, id) {
    for (let i = 0; i < 100 && !V.imgsReady(); i++) await new Promise(r => setTimeout(r, 100));                                    // sin la lista de imágenes no se sabría cuáles lleva
    const h0 = cab(tp, id); if (!h0) return null; const k = kDe(tp, h0), lee = (h, i) => B.get(T((h.motor === "q" ? "setq/" : "setx/") + i));
    const [c, au0] = await Promise.all([tp === "f" ? B.get(T("vlib/c/" + id)) : lee(h0, id), B.get(T("auds"))]);
    const D = { v: 1, k, id, h: limpia(h0), c: sinFc(JSON.parse(JSON.stringify(c || {}))) };
    if (h0.motor === "pz") { const L = vals((D.c.cfg || {}).banks).filter(b => SETS()[b]); D.mas = await Promise.all(L.map(async b => ({ id: b, h: limpia(SETS()[b]), c: sinFc(await lee(SETS()[b], b) || {}) }))); }      // parejas, sopa y crucigrama antiguos: sus palabras están en otros sets
    const im = new Set(), au = new Set(), I = V.imgs(); recorre([D.h, D.c, D.mas], s => { if (I[s]) im.add(s); else if (au0 && au0[s]) au.add(s); });
    const n = k === "fc" ? Object.keys(D.c).length : k === "set" ? (h0.n || 0) + (h0.nx || 0) || Object.keys(D.c).length : k === "cl" ? (window.TABLERO ? TABLERO.cuenta(h0.tipo, D.c) : 0) || h0.n || 0 : D.mas ? D.mas.reduce((s, x) => s + Object.keys(x.c).length, 0) : h0.n || vals(D.c.items).length;
    return { tp, id, h0, k, D, n, im: [...im], au: [...au], auM: au0 || {}, priv: [...im].filter(x => I[x].priv), peso: [...im].reduce((s, x) => s + (IID.test(I[x].bid || "") || IID.test(I[x].bc || "") ? 0 : Math.min(I[x].size || 0, I[x].fondo ? 1e9 : 90000) * 1.34), 0) + [...au].reduce((s, x) => s + ((au0[x] || {}).size || 0) * 1.34, 0) + JSON.stringify(D).length };
  }
  function idiomas(D) {
    const L = new Set(); if (D.k === "fc") vals(D.h.cols).forEach(c => { if (/^[a-z]{2}$/.test(c.lang || "")) L.add(c.lang); });
    else { L.add(/^[a-z]{2}$/.test(D.h.idioma || (D.c || {}).lang || "") ? D.h.idioma || D.c.lang : "es"); const w = o => { if (o && typeof o === "object") for (const [k, x] of Object.entries(o)) { const m = /^(?:texto_|expl_)?(es|et|en|ru)$/.exec(k); if (m && typeof x === "string" && x.trim()) L.add(m[1]); else w(x); } }; w([D.c, D.mas]); }
    const O = ["es", "et", "en", "ru"]; return [...L].sort((a, b) => (O.indexOf(a) + 9) % 9 - (O.indexOf(b) + 9) % 9).slice(0, 8).join(",") || "es";
  }
  const huella = async d => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(d)))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 40);
  /* las que ya están en la biblioteca común no se guardan otra vez: solo se apuntan */
  async function enBib(m, id) {
    for (const [k, i] of [["bid", m.bid], ["bc", m.bc]]) if (IID.test(i || "")) { const r = await B.get("bib/img/" + i); if (!r || r.st === "den") continue; if (k === "bc") { const d = await V.getImg(id); if (!d || await huella(d) !== i) continue; } return { i, r }; }      // copiada y después recortada: ya no es la misma
    return null;
  }
  async function monta(R, incl, prog) {
    const { D } = R, I = V.imgs(), F = {}, falta = []; let mini = "", ni = 0, na = 0, peso = 0; D.im = {}; D.au = {};
    const no = incl ? new Set() : new Set(R.priv); if (no.size) { const M = new Map([...no].map(x => [x, I[x].name || ""])); [D.h, D.c, D.mas].forEach(o => quita(o, M)); }
    const L = R.im.filter(x => !no.has(x)), tot = L.length + R.au.length + 1; let i = 0; const cara = [D.h.portada, D.h.cover].find(x => L.includes(x)) || L[0];
    for (const id of L) {
      const m = I[id], x = { name: m.name || "", key: m.key || "" }; if (m.pal && !m.priv) x.pal = m.pal; if (m.fondo) x.fondo = 1; if (m.priv) x.p = 1; const b = m.fondo || m.priv ? null : await enBib(m, id);
      if (b) Object.assign(x, { r: "b:" + b.i, w: b.r.w, h: b.r.h, size: b.r.size });
      else { let d = await V.getImg(id), w = m.w || 0, h = m.h || 0; if (d && !m.fondo) { try { const l = await BIB._.lista(d); if (l) { d = l.d; w = l.w; h = l.h; } } catch (e) { console.warn(e); } } if (!d || !d.startsWith("data:image/") || d.length > MAXI || ni > 299) { falta.push(m.name || id); quita(D.h, new Map([[id, m.name]])); quita(D.c, new Map([[id, m.name]])); continue; }
        F["i" + ni] = d; Object.assign(x, { r: "i" + ni++, w, h, size: Math.round(d.length * .75) }); peso += d.length; }
      if (id === cara) try { mini = b ? await B.get("bib/imgm/" + b.i) || "" : (await BIB._.lista(F[x.r])).mini; } catch (e) { console.warn(e); }
      D.im[id] = x; if (prog) prog(++i / tot);
    }
    for (const id of R.au) { const m = R.auM[id] || {}, d = await V.getAud(id); if (!d || !/^data:(audio|video)\//.test(d) || d.length > MAXA || na > 99) { falta.push("🎵"); continue; } F["a" + na] = d; D.au[id] = { r: "a" + na++, dur: m.dur || 0, mime: m.mime || "", size: m.size || 0 }; peso += d.length; if (prog) prog(++i / tot); }
    const json = JSON.stringify(D); return { D, F, mini, json, falta, peso: peso + json.length + mini.length };
  }

  /* ======================= PUBLICAR · ACTUALIZAR · RETIRAR ======================= */
  const nombre = async () => { const p = await B.get("profs/" + me()); return String((p && p.name) || (V.user && V.user.name) || "—").slice(0, 60); };
  const cambiado = h => !!(h && h.comu && (h.updatedAt || 0) !== (h.comu.u || 0));
  /* o = {lvl, tema, d, incl} → "ok" | null (ya ha avisado) */
  async function sube(R, o, prog) {
    const pid = pidDe(R.tp, R.id), [v, ret] = await Promise.all([B.get("cat/" + pid), B.get("catr/" + pid)]);
    if (ret) { espera(""); await openModal(`<h2>🌍 ${esc(t("cmRetT"))}</h2><p>${esc(t("cmRetNo", { t: tit(R.h0), why: t("cmW_" + ret.why) }))}</p><div class="mbtns"><button class="btn small acc" data-close>${esc(t("ok"))}</button></div>`); return null; }
    if (v && v.st === "den") { toast("⚑ " + t("cmDenMia"), true); return null; }
    const P = await monta(R, o.incl, prog); if (P.json.length > MAXJ || P.peso > MAXT) { toast(t("cmBig", { mb: mb(P.peso) }), true); return null; }
    const at = Math.max(B.now(), v ? v.at + 1 : 0), f = { k: R.k, owner: me(), oname: await nombre(), t: tit(R.h0).slice(0, 80) || "—", n: Math.max(1, Math.min(5000, R.n)), lg: idiomas(P.D), ni: Object.keys(P.D.im).length, na: Object.keys(P.D.au).length, size: Math.max(1, P.peso), at, at0: v ? v.at0 : at };
    if (o.d) f.d = o.d.slice(0, 300); if (o.lvl) f.lvl = o.lvl; if (o.tema) f.tema = o.tema.slice(0, 60); const tp = R.k === "tpl" ? R.h0.creacion : R.k === "cl" ? R.h0.tipo : ""; if (/^[a-zA-Z0-9_-]{1,24}$/.test(tp || "")) f.tp = tp;
    const h = cab(R.tp, R.id); if (!h) return null;
    await B.update("", { ["cat/" + pid]: f, ["catd/" + pid]: P.json, ["catm/" + pid]: P.mini || null, ["catx/" + pid]: Object.keys(P.F).length ? P.F : null, [T(base(R.tp) + R.id + "/comu")]: { at, u: R.h0.updatedAt || 0 }, [T(base(R.tp) + R.id + "/vis")]: "pub" });
    if (S.cat) S.cat[pid] = f; S.mini.delete(pid); S.una.delete(pid); return P;
  }
  async function guardado(tp, id) { if (tp === "f") { if (window.VL) await VL.flush(); } else { if (window.VDMflush) await VDMflush(); } }
  const esNuevo = (tp, id) => !!(window.NUEVO && NUEVO.es(tp === "f" ? "fc" : (SETS()[id] || {}).motor === "cl" ? "cl" : "q", id));
  async function publicar(tp, id) {
    if (!listo() || S.busy) return; if (esNuevo(tp, id)) return toast(t("cmGuarda"), true); await guardado(tp, id); const h = cab(tp, id); if (!h) return;
    S.busy = true; try {
      const ya = cargando(); let R, v; try { [R, v] = await Promise.all([reune(tp, id), B.get("cat/" + pidDe(tp, id))]); } finally { ya(); } if (!R) return; if (!R.n) return toast(t("cmVacio"), true);
      if (R.k === "cl" && window.TABLERO && TABLERO.valida(h.tipo, R.D.c).length) return toast(t("cmIncompleta"), true);
      const I = V.imgs(), fondo = R.priv.some(x => I[x].fondo || x === R.D.c.fondo), nb = R.im.length - R.priv.length;
      const r = await openModal(`<h2>🌍 ${esc(t(v ? "cmUpd" : "cmPub"))}</h2><p><b>${ICO[R.k]} ${esc(tit(h))}</b><br><span class="muted">${esc(cuenta(R.k, R.n))} · 🖼 ${R.im.length} · 🎵 ${R.au.length} · ≈ ${mb(R.peso)}</span></p><p class="muted">${esc(t("cmPubH"))}</p>
        <div class="cmform"><label>${esc(t("cmLvl"))}<select class="field w" id="cpL"><option value="">${esc(t("cmLvl0"))}</option>${LV.map(x => `<option${(v || {}).lvl === x ? " selected" : ""}>${x}</option>`).join("")}</select></label><label>${esc(t("cmTema"))}<input class="field w" id="cpT" maxlength="60" value="${esc((v || {}).tema || "")}" placeholder="${esc(t("exTopicPh"))}"></label></div>
        <label for="cpD">${esc(t("cmDesc"))}</label><textarea class="field w" id="cpD" maxlength="300" rows="2">${esc(v ? v.d || "" : (h.desc || "").slice(0, 300))}</textarea>
        ${R.priv.length ? `<div class="cunote" id="cpPriv">🔒 ${esc(t(R.priv.length > 1 ? "cmPrivN" : "cmPriv1", { n: R.priv.length }))} <b>${esc(R.priv.slice(0, 12).map(x => I[x].name).join(", "))}${R.priv.length > 12 ? "…" : ""}</b><label class="cuchk"><input type="checkbox" id="cpI"> <span>${esc(t("cmPrivInc"))}</span></label></div>` : ""}
        <p class="muted" style="font-size:var(--t14)">👤 ${esc(t("cmFirma", { n: await nombre() }))}</p><p class="msg" id="cpM"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="cpOk">🌍 ${esc(t(v ? "cmUpdB" : "cmPubB"))}</button></div>`,
        { sticky: true, onOpen: (m, done) => { m.querySelector("#cpOk").onclick = () => { const i = !!(m.querySelector("#cpI") || {}).checked; if (fondo && !i) { m.querySelector("#cpM").className = "msg bad"; m.querySelector("#cpM").textContent = t("cmFondo"); return; } done({ lvl: m.querySelector("#cpL").value, tema: m.querySelector("#cpT").value.trim(), d: m.querySelector("#cpD").value.trim(), incl: i }); }; } });
      if (!r) return; const w = espera(t("cmPubing")); let P = null; try { P = await sube(R, r, w); } finally { espera(""); }
      if (P) { toast("🌍 " + t(v ? "cmUpdOk" : "cmPubOk")); if (P.falta.length) toast("⚠ " + t("cmFalta", { n: P.falta.length }), true); pinta(); }
    } catch (e) { console.error(e); toast(t(denied(e) ? "cmNoPuede" : "saveError"), true); } finally { S.busy = false; }
  }
  const NADA = p => ({ ["cat/" + p]: null, ["catd/" + p]: null, ["catm/" + p]: null, ["catx/" + p]: null });
  const olvida = p => { if (S.cat) delete S.cat[p]; if (A.cat) delete A.cat[p]; S.mini.delete(p); S.una.delete(p); };
  const partes = p => mia(p) ? { tp: p[me().length + 1], id: p.slice(me().length + 3) } : null;
  async function sinMarca(p) { const x = partes(p); if (x && cab(x.tp, x.id)) await B.update(T(base(x.tp) + x.id), { comu: null, vis: null }); }
  async function retirar(p, ask = true) {
    const v = (S.cat || {})[p] || await B.get("cat/" + p); if (v && v.st === "den") { toast("⚑ " + t("cmDenMia"), true); return false; }
    if (ask && !await confirmBox(t("cmQuitaQ", { t: (v || {}).t || "" }), t("cmQuita"))) return false;
    try { if (v) await B.update("", NADA(p)); await sinMarca(p); olvida(p); toast(t("cmQuitaOk")); pinta(); return true; } catch (e) { console.error(e); toast(t("saveError"), true); return false; }
  }
  /* al borrar el original (papelera): su publicación se va con él. No frena el borrado si falla */
  async function borrado(tp, id, h) { if (!h || !h.comu || !listo()) return; const p = pidDe(tp, id); try { await B.update("", NADA(p)); olvida(p); } catch (e) { console.warn("comunidad", e); } }
  const avisoBorrar = L => L.some(h => h && h.comu) ? " " + t("cmBorraQ") : "";
  function menu(tp, id) {
    const h = cab(tp, id); if (!h || !listo()) return [];
    return h.comu ? [{ label: (cambiado(h) ? "⚠ " : "🔄 ") + t("cmUpd"), run: () => publicar(tp, id) }, { label: "🌍 " + t("cmVer"), run: () => ver(pidDe(tp, id)) }, { label: "🌍 ✕ " + t("cmQuitaM"), run: () => retirar(pidDe(tp, id)) }] : [{ label: "🌍 " + t("cmPub"), run: () => publicar(tp, id) }];
  }
  const marca = h => h && h.comu ? cambiado(h) ? "⚠ " + t("cmCambios") : "🌍 " + t("cmPublicado") : "";

  /* ======================= CATÁLOGO ======================= */
  const cuenta = (k, n) => t((n === 1 ? "cmN1_" : "cmN_") + (["fc", "set", "tpl", "cl"].includes(k) ? k : "tpl"), { n });
  const cargando = () => { const x = setTimeout(() => toast("⏳ " + t("loading")), 500); return () => clearTimeout(x); };            // solo si tarda
  const tipoN = f => f.k === "tpl" && f.tp ? X.tplNom(f.tp) : f.k === "cl" && f.tp ? t("clT_" + f.tp) : t("cmK_" + f.k);
  async function carga(fuerza) { if (!fuerza && S.cat && B.now() - S.at < 60000) return S.cat; const v = await B.get("cat") || {}; S.cat = Object.fromEntries(ents(v).filter(([p, f]) => PID.test(p) && f && KS.includes(f.k))); S.at = B.now(); return S.cat; }
  const copias = () => { const m = new Map(); [...vals(FC()), ...vals(SETS())].forEach(h => { if (h.de && h.de.id && (m.get(h.de.id) || 0) < (h.de.at || 0)) m.set(h.de.id, h.de.at || 0); }); return m; };
  function ficha(p, f, C, o = {}) {
    const c = C.get(p), den = f.st === "den", mio = mia(p), pr = mio && partes(p), h = pr && cab(pr.tp, pr.id);
    return `<div class="cmcard${den ? " den" : ""}" data-p="${esc(p)}"><button class="cmth" data-ver="1" tabindex="-1" aria-hidden="true"><span>${ICO[f.k]}</span></button><div class="cmin"><button class="cmt" data-ver="1">${esc(f.t)}</button>
      <small>${ICO[f.k]} ${esc(tipoN(f))} · ${esc(cuenta(f.k, f.n))} · ${esc(String(f.lg || "").toUpperCase().replace(/,/g, "-"))}${f.lvl ? " · <b>" + esc(f.lvl) + "</b>" : ""}</small>${f.tema ? `<small>🏷 ${esc(f.tema)}</small>` : ""}<small class="muted">👤 ${esc(mio ? t("cmYo") : f.oname)} · ${esc(fecha(f.at))}</small>
      ${den ? `<small class="cmw">⚑ ${esc(t(mio ? "cmDenMia" : "cmDen"))}</small>` : ""}${c ? `<small class="${c < f.at ? "cmw" : "cmok"}">${c < f.at ? "🔄 " + esc(t("cmNueva")) : "✔ " + esc(t("cmYa"))}</small>` : ""}${o.mias && h && cambiado(h) ? `<small class="cmw">⚠ ${esc(t("cmCambios"))}</small>` : ""}${o.mias && !h ? `<small class="muted">${esc(t("cmSinOrig"))}</small>` : ""}
      ${o.mias ? `<div class="cubtns">${h && !den ? `<button class="btn small${cambiado(h) ? " acc" : ""}" data-upd="1">🔄 ${esc(t("cmUpdB"))}</button>` : ""}${den ? "" : `<button class="btn small" data-ret="1">🗑 ${esc(t("cmQuita"))}</button>`}</div>` : ""}</div>
      ${mio ? "" : `<button class="btn icon cmst${S.fav[p] ? " on" : ""}" data-st="1" aria-pressed="${!!S.fav[p]}" aria-label="${esc(t(S.fav[p] ? "s14Unfav" : "s14Fav"))}">${S.fav[p] ? "⭐" : "☆"}</button>`}</div>`;
  }
  const src = d => typeof d === "string" && d.startsWith("data:image/") ? d : "";
  async function minis(el) {
    const L = [...el.querySelectorAll(".cmcard[data-p]")]; let i = 0;
    await Promise.all(Array.from({ length: 6 }, async () => { while (i < L.length) { const c = L[i++], p = c.dataset.p; if (!S.mini.has(p)) S.mini.set(p, B.get("catm/" + p).catch(() => null)); const d = src(await S.mini.get(p)), b = c.querySelector(".cmth"); if (d && b && c.isConnected && !b.querySelector("img")) b.innerHTML = `<img alt="" src="${esc(d)}">`; } }));
  }
  function wire(el) {
    el.onclick = async e => {
      const c = e.target.closest("[data-p]"); if (!c) return; const p = c.dataset.p;
      if (e.target.closest("[data-st]")) return estrella(p); if (e.target.closest("[data-upd]")) { const x = partes(p); return publicar(x.tp, x.id); } if (e.target.closest("[data-ret]")) return retirar(p);
      if (e.target.closest("[data-noes]")) return estrella(p, false); if (e.target.closest("[data-ver]")) return ver(p);
    };
  }
  async function estrella(p, on = !S.fav[p]) { try { await B.set(T("favcom/" + p), on ? B.now() : null); if (on) S.fav[p] = 1; else delete S.fav[p]; toast(on ? "⭐ " + t("s14Faved") : t("s14Unfaved")); pinta(); } catch (e) { console.error(e); toast(t("saveError"), true); } }
  const pasa = f => { const q = norm(S.f.q), F = S.f; return (!q || norm([f.t, f.tema, f.d, f.oname].filter(Boolean).join(" ")).includes(q)) && (!F.k || f.k === F.k) && (!F.l || String(f.lg).split(",").includes(F.l)) && (!F.lv || f.lvl === F.lv); };
  const dato = f => ({ n: f.t, c: f.n, cr: f.at0 || f.at, up: f.at });                    // «Ordenar por» (js/orden.js)
  ORD.def("com", () => { S.n = PAG; lista(); });
  function lista() {
    const el = $("cmList"); if (!el || !S.cat) return; const C = copias(); let L = ents(S.cat);
    if (S.tab === "mias") L = L.filter(([p]) => mia(p)); else L = L.filter(([p, f]) => f.st !== "den" && pasa(f) && (!S.f.fav || S.fav[p]));
    L = ORD.sort("com", L, x => dato(x[1]));
    NAV.orden("com", L.map(([p]) => p));                                            // v0.42-b1.2: ‹ ›
    const n = $("cmN"); if (n) n.textContent = t(L.length === 1 ? "cmHay1" : "cmHay", { n: L.length }); const vacio = S.tab === "mias" ? "cmMias0" : ents(S.cat).some(([, f]) => f.st !== "den") ? "cmNinguno" : "cmCat0";
    el.innerHTML = L.slice(0, S.n).map(([p, f]) => ficha(p, f, C, { mias: S.tab === "mias" })).join("") || `<div class="empty muted">${esc(t(vacio))}</div>`;
    const m = $("cmMas"); if (m) { m.hidden = L.length <= S.n; m.textContent = t("cmMas", { n: L.length - S.n }); m.onclick = () => { S.n += PAG; lista(); }; } minis(el);
  }
  async function render() {
    const el = $("pCom"); if (!el || V.MAIN() !== "com") return;
    if (!listo()) { el.innerHTML = `<h2>🌍 ${esc(t("nv_com"))}</h2><p class="muted">${esc(t(S.on ? "cpOldFmt" : "loading"))}</p>`; return; }
    const F = S.f, op = (L, v) => L.map(([k, x]) => `<option value="${k}"${k === v ? " selected" : ""}>${esc(x)}</option>`).join("");
    el.innerHTML = `<div class="row" style="margin-top:0"><h2 class="tsec" style="margin:0">🌍 ${esc(t("nv_com"))}</h2><span class="sp"></span><button class="btn small" id="cmRe" title="${esc(t("cmRe"))}" aria-label="${esc(t("cmRe"))}">🔄</button></div><p class="muted" style="margin-top:4px">${esc(t("cmH"))}</p>
      <div class="subtabs"><button class="tab${S.tab === "cat" ? " on" : ""}" data-ct="cat">${esc(t("cmTCat"))}</button><button class="tab${S.tab === "mias" ? " on" : ""}" data-ct="mias">${esc(t("cmTMias"))}</button></div>
      ${S.tab === "cat" ? `<input class="field w" id="cmQ" type="search" value="${esc(F.q)}" placeholder="${esc(t("cmBusca"))}" aria-label="${esc(t("cmBusca"))}"><div class="row cmf"><select class="field" id="cmK" aria-label="${esc(t("cmTipo"))}">${op([["", t("cmTodo")], ...KS.map(k => [k, ICO[k] + " " + t("cmK_" + k)])], F.k)}</select><select class="field" id="cmL" aria-label="${esc(t("cmLang"))}">${op([["", t("cmLang")], ...["es", "et", "en", "ru"].map(l => [l, t("vlLang_" + l)])], F.l)}</select><select class="field" id="cmLv" aria-label="${esc(t("cmLvl"))}">${op([["", t("cmLvl")], ...LV.map(x => [x, x])], F.lv)}</select>${ORD.html("com")}<label class="cuchk cmfav"><input type="checkbox" id="cmF"${F.fav ? " checked" : ""}> <span>⭐ ${esc(t("cmSoloFav"))}</span></label></div>` : `<p class="muted">${esc(t("cmMiasH"))}</p><div class="row"><span class="sp"></span>${ORD.html("com")}</div>`}
      <p class="muted" id="cmN" aria-live="polite"></p><div class="cmlist" id="cmList"><p class="muted">⏳ ${esc(t("loading"))}</p></div><div class="row c"><button class="btn" id="cmMas" hidden></button></div>`;
    el.querySelectorAll("[data-ct]").forEach(b => b.onclick = () => { S.tab = b.dataset.ct; S.n = PAG; render(); }); $("cmRe").onclick = () => { S.at = 0; S.mini.clear(); render(); };
    const on = (id, ev, f) => { const x = $(id); if (x) x[ev] = () => { f(x); S.n = PAG; lista(); }; }; on("cmQ", "oninput", x => { F.q = x.value; }); on("cmK", "onchange", x => { F.k = x.value; }); on("cmL", "onchange", x => { F.l = x.value; }); on("cmLv", "onchange", x => { F.lv = x.value; }); on("cmF", "onchange", x => { F.fav = x.checked; });
    wire($("cmList")); const s = S.seq; try { await carga(); if (s === S.seq) lista(); } catch (e) { console.error(e); if ($("cmList")) $("cmList").innerHTML = `<p class="msg bad">${esc(t("loadError"))}</p>`; }
  }
  const pinta = () => { if (V.MAIN() === "com") { if ($("cmList")) lista(); else render(); } if (V.MAIN() === "fav") X.favs(); if (V.MAIN() === "admin") adraw(); X.redraw(); };

  /* ======================= VER ANTES ======================= */
  /* el contenido viene de otra persona: se comprueba antes de usarlo */
  const sano = (o, n = 0) => { if (n > 14) return null; if (Array.isArray(o)) return o.map(x => sano(x, n + 1)); if (o && typeof o === "object") return Object.fromEntries(Object.entries(o).filter(([k]) => k && k.length < 100 && !/[.#$\/\[\]]|^__proto__$/.test(k)).map(([k, x]) => [k, sano(x, n + 1)])); return ["string", "number", "boolean"].includes(typeof o) ? o : null; };
  async function abre(p) {
    const [f, j] = await Promise.all([B.get("cat/" + p), B.get("catd/" + p).catch(e => { if (denied(e)) return null; throw e; })]); if (!f || !j) return null; let D; try { D = sano(JSON.parse(j)); } catch (e) { console.error(e); return null; }
    const motor = (D.h || {}).motor, bien = D.v === 1 && D.k === f.k && IDOK.test(D.id || "") && D.h && (D.k === "fc" ? Array.isArray(D.h.cols) || typeof D.h.cols === "object" : D.k === "set" ? motor === "q" : D.k === "cl" ? motor === "cl" : ["ex", "pz"].includes(motor)); if (!bien) return null;
    D.c = D.c || {}; const R = /^(b:[a-f0-9]{40}|i\d{1,3}|a\d{1,2})$/; for (const k of ["im", "au"]) D[k] = Object.fromEntries(ents(D[k]).filter(([i, x]) => IDOK.test(i) && x && R.test(x.r || ""))); D.mas = vals(D.mas).filter(x => x && IDOK.test(x.id || "") && x.h && x.h.motor === "q").map(x => ({ ...x, c: x.c || {} })); return { p, f, D };
  }
  const bytes = (W, r, chica) => { const k = r + (chica ? "m" : ""); W.mem = W.mem || new Map(); if (!W.mem.has(k)) W.mem.set(k, B.get(r.startsWith("b:") ? `bib/${chica ? "imgm" : "imgd"}/${r.slice(2)}` : `catx/${W.p}/${r}`).catch(e => { if (!denied(e)) W.mem.delete(k); return null; })); return W.mem.get(k); };
  const NOVER = new Set(["id", "m", "col", "x", "y", "tipo", "pos", "motor", "creacion", "lang", "idioma", "idioma_o", "opciones", "modo", "preg", "compara", "tildes", "syl", "nletras", "vf_modo", "key", "voz", "style", "tpl", "k", "u", "opts", "cfg", "pal", "tr", "formas", "puntos", "aud", "orden"]);
  function trozos(o, D, out = [], k = "") {
    if (o == null || o === "") return out; if (typeof o === "string") { if (D.im[o]) out.push({ i: o }); else if (D.au[o]) out.push({ a: o }); else if (!NOVER.has(k) && !/^(tts|elegir|auto)$/.test(o) && !(/^[a-z0-9]{10,}$/.test(o) && /\d/.test(o))) out.push({ s: o }); return out; }
    if (typeof o === "object") for (const [q, x] of Object.entries(o)) if (typeof x === "string" && (D.im[x] || D.au[x]) || !NOVER.has(q)) trozos(x, D, out, Array.isArray(o) ? k : q); return out;
  }
  const porPos = o => ents(o).map(([id, x]) => ({ id, ...x })).sort((a, b) => (a.pos || 0) - (b.pos || 0));
  function filas(D) {
    if (D.k === "fc") { const C = vals(D.h.cols).filter(c => c.type !== "img"); return porPos(D.c).map(r => ({ L: [...(r.img && D.im[r.img] ? [{ i: r.img }] : []), ...C.map((c, j) => ({ s: ((c.art && r.art ? r.art + " " : "") + String((r.v || {})[c.id] || "")).trim(), l: c.lang })).filter(x => x.s)] })); }
    const q = c => porPos(c).map(x => { const w = x.palabra; return { ic: V.qName(x.tipo || "auto"), L: w ? [...trozos({ m: (x.media || {}).img }, D), { s: ((w.art ? w.art + " " : "") + (w.es || "")).trim(), l: "es" }, ...["et", "en", "ru"].filter(l => w[l]).map(l => ({ s: w[l], l }))] : [...trozos({ m: (x.media || {}).img }, D), ...trozos({ a: (x.media || {}).aud }, D), ...(x.texto ? [{ s: x.texto, b: 1 }] : []), ...(x.vf !== undefined && x.vf !== null ? [{ s: x.vf === true || x.vf === "v" ? "✔" : "✘" }] : []), ...trozos(x.correcta, D).map(y => ({ ...y, ok: 1 })), ...trozos(x.contiene, D).map(y => ({ ...y, ok: 1 })), ...trozos(x.incorrectas, D), ...trozos([x.pares, x.grupo, x.grupos_q, x.imgc, x.imgi], D)] }; });
    if (D.k === "set") return q(D.c); if (D.mas.length) return D.mas.flatMap(m => q(m.c));
    const out = []; for (const [k, x] of Object.entries(D.c)) { if (x && typeof x === "object") { if (!NOVER.has(k)) vals(x).forEach(y => { const L = trozos(y, D); if (L.length) out.push({ L }); }); } else { const L = D.im[x] ? [{ i: x }] : []; if (L.length) out.unshift({ L }); } } return out;
  }
  const contHTML = D => { const F = filas(D); return `<div class="cmrows">${F.map((r, i) => `<div class="cmrow"><small>${i + 1}</small>${r.ic ? `<small class="cmq">${esc(r.ic)}</small>` : ""}${r.L.slice(0, 40).map(x => x.i ? `<img alt="${esc(D.im[x.i].name || "")}" data-r="${esc(D.im[x.i].r)}">` : x.a ? `<button class="btn icon" data-au="${esc(D.au[x.a].r)}" aria-label="🔊">🎵</button>` : `<span class="${x.ok ? "ok" : ""}${x.b ? " b" : ""}"${x.l ? ` lang="${esc(x.l)}"` : ""}>${esc(x.s)}${x.l && D.k === "fc" ? ` <button class="cmsay" data-say="${esc(x.s)}" data-l="${esc(x.l)}" aria-label="🔊 ${esc(x.s)}">🔊</button>` : ""}</span>`).join("")}</div>`).join("")}</div>`; };
  function pintaImgs(m, W) {
    const pon = async i => { const d = src(await bytes(W, i.dataset.r, true)); if (d) i.src = d; else i.classList.add("no"); }, L = [...m.querySelectorAll("img[data-r]")];
    if (!("IntersectionObserver" in window)) return L.forEach(pon); const O = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { O.unobserve(e.target); pon(e.target); } }), { rootMargin: "300px" }); L.forEach(i => O.observe(i));
  }
  const suena = async (W, r) => { const d = await bytes(W, r); if (typeof d === "string" && /^data:(audio|video)\//.test(d)) try { await new Audio(d).play(); } catch (e) { console.warn(e); } else toast(t("cmNoAud"), true); };
  NAV.def("com", { hay: p => !!(S.cat || {})[p], nombre: p => ((S.cat || {})[p] || {}).t || "", ids: () => [], abrir: p => { ver(p); } });
  async function ver(p) {
    if (!PID.test(p) || !S.on) return; const ya = cargando(); let W; try { W = await abre(p); } catch (e) { console.error(e); return toast(t("loadError"), true); } finally { ya(); }
    if (!W) { olvida(p); pinta(); return toast(t("cmYaNo"), true); } const { f, D } = W, mio = mia(p), c = copias().get(p), prob = D.k === "cl" || D.h.motor === "ex", den = f.st === "den";
    const r = await openModal(`${NAV.html("com", p)}<h2>${ICO[f.k]} ${esc(f.t)}</h2><p class="muted" style="margin-top:0">${esc(tipoN(f))} · ${esc(cuenta(f.k, f.n))} · ${esc(String(f.lg).toUpperCase().replace(/,/g, "-"))}${f.lvl ? " · " + esc(f.lvl) : ""}${f.tema ? " · 🏷 " + esc(f.tema) : ""}<br>👤 ${esc(mio ? t("cmYo") : f.oname)} · ${esc(fecha(f.at))} · 🖼 ${f.ni} · 🎵 ${f.na} · ${mb(f.size)}</p>${f.d ? `<p>${esc(f.d)}</p>` : ""}
      ${den ? `<p class="cunote">⚑ ${esc(t(mio ? "cmDenMia" : "cmDen"))}</p>` : ""}${c ? `<p class="${c < f.at ? "cmw" : "cmok"}">${c < f.at ? "🔄 " + esc(t("cmNuevaH")) : "✔ " + esc(t("cmYaH"))}</p>` : ""}${contHTML(D)}
      <div class="mbtns cmacts">${mio ? den ? "" : `<button class="btn small" data-go="ret">🗑 ${esc(t("cmQuita"))}</button>` : `<button class="btn small" data-go="den"${den ? " hidden" : ""}>⚑ ${esc(t("cmDenB"))}</button>${A.on ? `<button class="btn small bad" data-go="adm">🗑 ${esc(t("cmQuita"))}</button>` : ""}<button class="btn small" data-go="st">${S.fav[p] ? "⭐ " + esc(t("s14Unfav")) : "☆ " + esc(t("s14Fav"))}</button>`}${prob ? `<button class="btn small" data-go="try">▶ ${esc(t("cmProbar"))}</button>` : ""}<button class="btn small" data-close>${esc(t("close"))}</button>${mio || den ? "" : `<button class="btn small acc" data-go="cp">⬇ ${esc(t("cmCopiar"))}</button>`}</div>`,
      { wide: true, onOpen: (m, done) => { pintaImgs(m, W); m.addEventListener("click", e => { const s = e.target.closest("[data-say]"), a = e.target.closest("[data-au]"), g = e.target.closest("[data-go]"); if (s) return V.sayQ(s.dataset.say, false, s.dataset.l); if (a) return suena(W, a.dataset.au); if (!g) return; if (g.dataset.go === "try") return probar(W); done(g.dataset.go); }); } });
    if (r === "cp") return copiar(W); if (r === "st") { await estrella(p); return ver(p); } if (r === "ret") return retirar(p); if (r === "den") return denunciar(p); if (r === "adm") return admRetira(p, f);
  }
  async function probar(W) {
    const { D, f } = W, img = async id => D.im[id] ? src(await bytes(W, D.im[id].r)) || null : null;
    if (D.k === "cl") return CL.play({ tipo: D.h.tipo, x: D.c, titulo: f.t }, { individual: true, vista: true, img, aud: async id => D.au[id] ? await bytes(W, D.au[id].r) : null });
    const ex = VDSets._conv.toEx(D.h, D.c); ex.imgs = {}; for (const id of Object.keys(D.im)) { const d = await img(id); if (d) ex.imgs[id] = d; } EX.tryPlay(ex);
  }

  /* ======================= COPIAR A MI CUENTA ======================= */
  function carpetas() { const F = (window.VL ? VL._state().F : {}) || {}, out = [], baja = (p, n) => ents(F).filter(([, f]) => (f.parent || "") === p).sort((a, b) => ORD.cmp(String(a[1].name), String(b[1].name))).forEach(([id, f]) => { if (n > 20) return; out.push([id, "  ".repeat(n) + f.name]); baja(id, n + 1); }); baja("", 0); return `<option value="">${esc(t("cmRaiz"))}</option>` + out.map(([id, n]) => `<option value="${esc(id)}">${esc(n)}</option>`).join(""); }
  async function copiar(W) {
    if (!listo() || S.busy) return; const { D, f, p } = W, fc = D.k === "fc";
    const dir = await openModal(`<h2>⬇ ${esc(t("cmCopiar"))}</h2><p><b>${ICO[f.k]} ${esc(f.t)}</b></p><p>${esc(t("cmCopiaH"))}</p><label for="cyF">${esc(t("bfFolder"))}</label><select class="field w" id="cyF">${fc ? carpetas() : V.bfOptions("")}</select><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="cyOk">⬇ ${esc(t("exCopy"))}</button></div>`, { onOpen: (m, done) => { m.querySelector("#cyOk").onclick = () => done({ f: m.querySelector("#cyF").value }); } });
    if (!dir) return; S.busy = true; const w = espera(t("cmCopiando")); let id = "";
    try {
      const now = B.now(), I = V.imgs(), M = new Map(), ya = new Map(); let s = 0; const nid = x => (x || "") + rid() + (s++).toString(36);
      ents(I).forEach(([i, m]) => { [m.bc, m.bid].forEach(h => { if (IID.test(h || "") && !ya.has(h)) ya.set(h, i); }); });                           // la misma imagen de la biblioteca, si ya la tengo, no se repite
      id = nid(); M.set(D.id, id); D.mas.forEach(x => M.set(x.id, nid())); for (const [i, x] of ents(D.im)) M.set(i, x.r.startsWith("b:") && ya.get(x.r.slice(2)) || nid()); Object.keys(D.au).forEach(a => M.set(a, nid("a")));
      const cambia = o => { if (typeof o === "string") return M.has(o) ? M.get(o) : o; if (Array.isArray(o)) return o.map(cambia); if (o && typeof o === "object") return Object.fromEntries(Object.entries(o).map(([k, x]) => [M.has(k) && k.length > 6 ? M.get(k) : k, cambia(x)])); return o; };
      const cab2 = (h, x) => { const o = limpia(cambia(h)); return Object.assign(o, { createdAt: now, updatedAt: now }, x); }, N = { images: {}, auds: {}, sets: {}, setq: {}, setx: {}, vlib: { s: {}, c: {}, f: {} }, setfolders: {} }, R = {};
      for (const [i, x] of ents(D.im)) { const n = M.get(i); if (I[n]) continue; R[n] = x.r; const m = { name: String(x.name || "imagen").slice(0, 60), key: String(x.key || ""), w: +x.w || 0, h: +x.h || 0, size: +x.size || 0, createdAt: now }; if (x.pal) m.pal = x.pal; if (x.fondo) m.fondo = 1; if (x.r.startsWith("b:")) m.bc = x.r.slice(2); if (x.p) m.priv = true; N.images[n] = m; }
      for (const [a, x] of ents(D.au)) { const n = M.get(a); R[n] = x.r; N.auds[n] = { dur: +x.dur || 0, size: +x.size || 0, mime: String(x.mime || "").slice(0, 60), createdAt: now }; }
      const de = { id: p, at: f.at, oname: f.oname }, L = [];
      if (fc) { if (dir.f) N.vlib.f[dir.f] = VL._state().F[dir.f]; N.vlib.s[id] = cab2(D.h, { folder: dir.f, order: now, de }); N.vlib.c[id] = cambia(D.c); L.push({ p: "vlib/s", id }); }
      else { if (dir.f) N.setfolders[dir.f] = (V.bfolders() || {})[dir.f]; D.mas.forEach(x => { const n = M.get(x.id); N.sets[n] = cab2(x.h, { carpeta: dir.f }); N.setq[n] = cambia(x.c); L.push({ p: "sets", id: n }); }); N.sets[id] = cab2(D.h, { carpeta: dir.f, de }); (D.h.motor === "q" ? N.setq : N.setx)[id] = cambia(D.c); L.push({ p: "sets", id }); }
      const r = await OFF._.anade({ N, meta: { at: now }, img: async n => src(await bytes(W, R[n])) || null, aud: async n => { const d = await bytes(W, R[n]); return typeof d === "string" && /^data:(audio|video)\//.test(d) ? d : null; } }, L, { prog: w }); espera("");
      const go = await openModal(`<h2>✅ ${esc(t("cmCopiado"))}</h2><p>${esc(t("cmCopiadoH", { t: f.t }))}</p>${D.mas.length ? `<p class="muted">${esc(t("cmCopiaMas", { n: D.mas.length }))}</p>` : ""}${r.falta ? `<p class="cunote">⚠ ${esc(t("cmFalta", { n: r.falta }))}</p>` : ""}<div class="mbtns"><button class="btn small" data-close>${esc(t("close"))}</button><button class="btn small acc" id="cyGo">✏ ${esc(t("cmAbrir"))}</button></div>`, { onOpen: (m, done) => { m.querySelector("#cyGo").onclick = () => done(true); } });
      pinta(); if (go) { if (fc) { await V.setMain("vlib"); await VL.abrir(id); } else if (D.k === "cl") { await V.setMain("cl"); await V.setEdit(id); } else { await V.setMain("banks"); await V.setEdit(id); } }
    } catch (e) { console.error(e); toast(t("cmCopiaMal"), true); } finally { espera(""); S.busy = false; } return id;
  }
  function espera(txt) {
    let h = $("comWait"); if (!txt) { if (h) h.remove(); return; } if (!h) { h = document.createElement("div"); h.id = "comWait"; h.className = "ovl"; h.setAttribute("role", "status"); document.body.append(h); }
    h.innerHTML = `<div class="card center" style="max-width:420px"><p style="font-size:var(--t18)">⏳ ${esc(txt)}</p><div class="cpprog"><i></i></div></div>`; return v => { const i = h.querySelector("i"); if (i) i.style.width = Math.round(100 * Math.min(1, v || 0)) + "%"; };
  }

  /* ======================= ⭐ FAVORITOS DE COMPAÑEROS ======================= */
  async function favoritos(el) {
    if (!el) return; let ids = Object.keys(S.fav).filter(p => PID.test(p)); if (!listo() || !ids.length) { el.innerHTML = listo() ? `<h3>👥 ${esc(t("cmFavT"))}</h3><p class="muted">${esc(t("cmFav0"))}</p>` : ""; return; }
    let F = await Promise.all(ids.map(p => { if (S.cat && S.cat[p]) return S.cat[p]; if (!S.una.has(p)) S.una.set(p, B.get("cat/" + p).catch(() => undefined)); return S.una.get(p); })), C = copias(); if (!el.isConnected) return;
    { const J = ORD.sort("fav", ids.map((p, i) => ({ p, f: F[i] })), x => x.f ? dato(x.f) : {}); ids = J.map(x => x.p); F = J.map(x => x.f); }                      // el mismo orden que los favoritos propios
    el.innerHTML = `<h3>👥 ${esc(t("cmFavT"))}</h3><div class="cmlist">${ids.map((p, i) => F[i] && F[i].st !== "den" ? ficha(p, F[i], C) : `<div class="cmcard den" data-p="${esc(p)}"><div class="cmin"><b>${esc(t(F[i] === undefined ? "loadError" : "cmYaNo"))}</b></div><button class="btn small" data-noes="1">✕ ${esc(t("s14Unfav"))}</button></div>`).join("")}</div>`; wire(el); minis(el);
  }

  /* ======================= DENUNCIAR ======================= */
  const motivos = (tt, h, b) => openModal(`<h2>${tt}</h2><p>${esc(h)}</p><div class="bbwhy">${WHY.map((x, i) => `<label class="cuchk"><input type="radio" name="cmW" value="${x}"${i ? "" : " checked"}> <span>${esc(t("cmW_" + x))}</span></label>`).join("")}</div><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small bad" id="cmWOk">${b}</button></div>`, { onOpen: (m, done) => { m.querySelector("#cmWOk").onclick = () => done(m.querySelector("[name=cmW]:checked").value); } });
  async function denunciar(p) {
    const why = await motivos("⚑ " + esc(t("cmDenT")), t("cmDenH"), "⚑ " + esc(t("cmDenB"))); if (!why) return;
    try { const f = await B.get("cat/" + p); if (!f) return toast(t("cmYaNo"), true); await B.update("", { [`cat/${p}/st`]: "den", [`catq/${p}/${me()}`]: { why, at: Math.max(B.now(), f.at + 1) } }); olvida(p); toast("⚑ " + t("cmDenOk")); pinta(); }
    catch (e) { console.warn(e); toast(t(denied(e) ? "cmDenYa" : "saveError"), true); }
  }

  /* ======================= 🛡 ADMINISTRACIÓN → 🌍 ======================= */
  function adminOn() { adminOff(); A.on = true; A.off = B.onQuery("cat", "st", "den", v => { A.den = v || {}; X.nav(); adraw(); }, 200, e => console.warn("cat", e)); }
  function adminOff() { if (A.off) try { A.off(); } catch (e) {} A.off = null; A.on = false; A.den = {}; A.cat = A.ret = null; }
  let at = null; const adraw = () => { clearTimeout(at); at = setTimeout(() => { const el = $("adBody"); if (A.on && el && el.dataset.com && V.MAIN() === "admin" && document.activeElement !== $("caQ")) CU.render(); }, 60); };
  async function renderAdmin(el) {
    if (!el) return; el.dataset.com = "1"; const s = S.seq, fila = (p, f, b, x = "") => `<div class="curow" data-p="${esc(p)}"><div class="cuinfo"><b>${ICO[f.k] || ""} ${esc(f.t)}</b><span class="muted">👤 ${esc(f.oname || "")} · ${esc(fecha(f.at))}${f.size ? " · " + mb(f.size) : ""}</span>${x}</div><div class="cubtns">${b}</div></div>`;
    if (!A.cat) { el.innerHTML = `<p class="muted">⏳ ${esc(t("loading"))}</p>`; try { [A.cat, A.ret] = await Promise.all([B.get("cat"), B.get("catr")]); A.cat = A.cat || {}; A.ret = A.ret || {}; } catch (e) { console.error(e); el.innerHTML = `<p class="msg bad">${esc(t("loadError"))}</p>`; return; } if (s !== S.seq || !el.isConnected) return; }
    const D = ents(A.den), Q = await Promise.all(D.map(([p]) => B.get("catq/" + p).catch(() => null))); if (!el.isConnected) return; const vB = `<button class="btn small" data-a="ver">👁 ${esc(t("view"))}</button>`, rB = `<button class="btn small bad" data-a="ret">🗑 ${esc(t("cmQuita"))}</button>`;
    el.innerHTML = `<h3>⚑ ${esc(t("cmADen"))} <small class="muted">(${D.length})</small></h3>${D.map(([p, f], i) => fila(p, f, `${vB}<button class="btn small acc" data-a="deja">✔ ${esc(t("cmADeja"))}</button>${rB}`, ents(Q[i]).filter(([, x]) => x.at > f.at).map(([u, x]) => `<small class="cmw">⚑ ${esc(t("cmW_" + x.why))} · ${esc(CU.quien(u) || u)}</small>`).join(""))).join("") || `<p class="muted">${esc(t("cmADen0"))}</p>`}
      <h3>🌍 ${esc(t("cmATodas"))} <small class="muted">(${Object.keys(A.cat).length})</small></h3><input class="field w" id="caQ" type="search" value="${esc(A.q)}" placeholder="${esc(t("cmBusca"))}" aria-label="${esc(t("cmBusca"))}"><div id="caL"></div>
      <h3>🚫 ${esc(t("cmARet"))} <small class="muted">(${ents(A.ret).length})</small></h3>${ents(A.ret).sort((a, b) => b[1].at - a[1].at).map(([p, x]) => fila(p, { k: "", t: x.t, oname: x.oname, at: x.at }, `<button class="btn small" data-a="perm">↩ ${esc(t("cmAPerm"))}</button>`, `<small>${esc(t("cmW_" + x.why))}</small>`)).join("") || `<p class="muted">${esc(t("cmARet0"))}</p>`}`;
    const L = () => { const q = norm(A.q), F = ents(A.cat).filter(([, f]) => !q || norm([f.t, f.oname, f.tema].filter(Boolean).join(" ")).includes(q)).sort((a, b) => b[1].at - a[1].at); el.querySelector("#caL").innerHTML = F.slice(0, 100).map(([p, f]) => fila(p, f, vB + rB)).join("") || `<p class="muted">${esc(t("cmNinguno"))}</p>`; }; L(); el.querySelector("#caQ").oninput = e => { A.q = e.target.value; L(); };
    el.onclick = async e => { const b = e.target.closest("[data-a]"), c = b && b.closest("[data-p]"); if (!c) return; const p = c.dataset.p, a = b.dataset.a; if (a === "ver") return ver(p); if (a === "ret") return admRetira(p, A.cat[p] || A.den[p]); b.disabled = true;
      try { if (a === "deja") { await B.set(`cat/${p}/st`, null); if (A.cat[p]) delete A.cat[p].st; S.at = 0; toast("✔ " + t("cmADejaOk")); } else { await B.set("catr/" + p, null); delete A.ret[p]; toast("✔ " + t("cmAPermOk")); } adraw(); } catch (x) { console.error(x); b.disabled = false; toast(t("saveError"), true); } };
  }
  async function admRetira(p, f) {
    if (mia(p) && !(f && f.st === "den")) return retirar(p); const why = await motivos("🗑 " + esc(t("cmARetT", { t: (f || {}).t || "" })), t("cmARetH"), "🗑 " + esc(t("cmQuita"))); if (!why) return;
    const r = { why, at: B.now(), t: String((f || {}).t || "—").slice(0, 80), oname: String((f || {}).oname || "—").slice(0, 60) };
    try { await B.update("", { ...NADA(p), ["catr/" + p]: r, ["catq/" + p]: null }); olvida(p); if (A.ret) A.ret[p] = r; toast(t("cmQuitaOk")); pinta(); adraw(); } catch (e) { console.error(e); toast(t("saveError"), true); }
  }

  /* ======================= AL ENTRAR: retiradas y lo que estaba marcado 🌐 ======================= */
  const bar = html => { const h = $("comBar"); if (!h) return null; h.style.display = html ? "" : "none"; h.innerHTML = html || ""; return h; };
  function on() { off(); S.on = true; const s = S.seq; S.off = B.on(T("favcom"), v => { S.fav = v || {}; if (V.MAIN() === "fav") X.favs(); if (V.MAIN() === "com") lista(); }); if (V.MAIN() === "com") render(); setTimeout(() => entrar(s).catch(e => console.warn("comunidad", e)), window.VDM_COM_MS || 2500); }
  function off() { S.seq++; if (S.off) try { S.off(); } catch (e) {} S.off = null; S.on = false; S.cat = null; S.at = 0; S.fav = {}; S.mini.clear(); S.una.clear(); S.tab = "cat"; S.f = { q: "", k: "", l: "", lv: "", fav: false }; bar(""); espera(""); }
  const todas = () => [...ents(FC()).map(([id, h]) => ({ tp: "f", id, h })), ...ents(SETS()).map(([id, h]) => ({ tp: "s", id, h }))].filter(x => x.h);
  async function entrar(s) {
    if (s !== S.seq || !listo()) return; const L = todas(), P = L.filter(x => x.h.comu);
    if (P.length) {
      const mio = await B.query("cat", "owner", me()) || {}; if (s !== S.seq) return; const ret = [];
      for (const x of P) { const p = pidDe(x.tp, x.id); if (mio[p]) continue; const r = await B.get("catr/" + p); if (s !== S.seq) return; if (r) ret.push({ p, r }); else await sinMarca(p); }
      if (ret.length) { const h = bar(`<span>⚠ ${ret.map(({ r }) => esc(t("cmRetAv", { t: r.t, why: t("cmW_" + r.why) }))).join("<br>")}</span> <button class="btn small acc" id="cbOk">${esc(t("ok"))}</button>`); if (h) $("cbOk").onclick = async () => { bar(""); for (const { p } of ret) await sinMarca(p); preguntar(s); }; return; }
    } await preguntar(s);
  }
  async function preguntar(s) {
    if (await B.get(T("profile/comAsk")) || s !== S.seq) return; const L = todas().filter(x => (x.h.vis === "pub" || x.h.com) && !x.h.comu && !esNuevo(x.tp, x.id)); if (!L.length) return;
    const h = bar(`<span>🌍 ${esc(t(L.length > 1 ? "cmAskN" : "cmAsk1", { n: L.length }))}</span> <button class="btn small acc" id="cbSi">${esc(t("bbAskY"))}</button> <button class="btn small" id="cbNo">${esc(t("cmAskNo"))}</button>`); if (!h) return;
    const cierra = async (no, v) => { for (const x of no) { const up = { [T(base(x.tp) + x.id + "/vis")]: null }; if (x.h.com) Object.assign(up, { [T(base(x.tp) + x.id + "/com")]: null, ["com/" + x.h.com]: null }); try { await B.update("", up); } catch (e) { console.warn(e); } } await B.set(T("profile/comAsk"), v); bar(""); };
    $("cbNo").onclick = () => cierra(L, "no").catch(e => { console.error(e); toast(t("saveError"), true); });
    $("cbSi").onclick = async () => {
      const r = await openModal(`<h2>🌍 ${esc(t("cmAskT"))}</h2><p>${esc(t("cmAskH"))}</p><div class="cplist">${L.map((x, i) => `<label class="cprow"><input type="checkbox" data-i="${i}" checked> <span>${ICO[kDe(x.tp, x.h)]} ${esc(tit(x.h))}</span></label>`).join("")}</div><p class="muted" style="font-size:var(--t14)">🔒 ${esc(t("cmAskP"))}</p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="ckOk"></button></div>`,
        { sticky: true, onOpen: (m, done) => { const q = () => [...m.querySelectorAll("[data-i]:checked")].map(x => L[+x.dataset.i]), b = m.querySelector("#ckOk"), pin = () => { b.textContent = "🌍 " + t("cmAskB", { n: q().length }); }; pin(); m.addEventListener("change", pin); b.onclick = () => done(q()); } });
      if (!r) return; const w = espera(t("cmPubing")), no = L.filter(x => !r.includes(x)); let ok = 0, mal = 0, i = 0;
      for (const x of r) { try { const R = await reune(x.tp, x.id), viejo = x.h.com ? { lvl: await B.get(`com/${x.h.com}/lvl`), tema: await B.get(`com/${x.h.com}/topic`) } : {}; if (!R || !R.n || !await sube(R, { lvl: LV.includes(viejo.lvl) ? viejo.lvl : "", tema: viejo.tema || "", d: x.h.desc || "", incl: false })) throw new Error("no publicada"); ok++; if (x.h.com) await B.update("", { ["com/" + x.h.com]: null, [T(base(x.tp) + x.id + "/com")]: null }); } catch (e) { console.warn(e); mal++; } w(++i / r.length); }
      espera(""); try { if (mal) { await cierra(no, null); toast("⚠ " + t("cmAskMal", { n: mal }), true); } else { await cierra(no, "si"); toast("🌍 " + t("cmAskOk", { n: ok })); } } catch (e) { console.error(e); toast(t("saveError"), true); } pinta();
    };
  }
  let cat_ = null; const cambio = () => { if (!S.on || V.MAIN() !== "com" || S.tab !== "mias") return; clearTimeout(cat_); cat_ = setTimeout(() => { if (S.on && V.MAIN() === "com" && $("cmList")) lista(); }, 60); };      // la cabecera ha cambiado (aquí o en otra pestaña)
  const relang = () => { if (V.MAIN() === "com") render(); };
  return { on, off, render, cambio, menu, marca, publicar, retirar, ver, borrado, avisoBorrar, favoritos, adminOn, adminOff, renderAdmin, pending: () => A.on ? Object.keys(A.den).length : 0, relang, plantillas: () => { S.tab = "cat"; S.f.k = "tpl"; return V.MAIN() === "com" ? render() : V.setMain("com"); }, _: { S, A, reune, monta, sube, abre, copiar, filas, entrar, pidDe, quita, carga } };
};
