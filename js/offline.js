/* VD Manager · 📤 Copia para usar sin conexión y ♻ restaurar (Fase 16D, v0.41-b4; fase16.md §9b y §18). index.html lo arranca con VDOff(VDM) → window.OFF, antes que Firebase.

   EL ARCHIVO (.vdm)  una línea JSON por elemento, para escribirlo y leerlo sin tenerlo entero en memoria:
     {"format":"vdmanager-copia","version":1,"app","at","uid","name","n":{fc,sets,cl,img,aud}} · {"k":"n","id":nodo,"v"} · {"k":"i"|"a","id","v":data URL} · {"k":"b","v":[[l1,w1,l2,w2,st,n]]}
     (palabras revisadas de la biblioteca común) · {"k":"d","v":base64} (diccionario) · {"k":"fin","n":líneas}. Sin alumnos, grupos, notas ni partidas.
   SIN CONEXIÓN       se guarda en este navegador (IndexedDB «vdmCopia») y se trabaja con un «servidor» local con la misma forma que Firebase (local()): el resto de la app no cambia.
     Lo que venía en la copia no se toca (se duplica); lo nuevo se queda aquí hasta «⬆ Subir a mi cuenta». Marca de la pestaña: sessionStorage vdmLocal = 1.
   RESTAURAR Y SUBIR  las dos cosas añaden, nunca pisan: si ya hay un elemento con ese identificador y es distinto, entra como copia con otro nombre. */
window.VDOff = function (V) {
  "use strict";
  const { $, esc, t, toast, openModal, confirmBox, rid } = V, ents = o => Object.entries(o || {}), FMT = "vdmanager-copia", ID = /^[\w@~:.\- ]{1,80}$/;
  const NODOS = ["sets", "setq", "setx", "setfolders", "vlib", "images", "auds", "imgfolders", "trmem", "prefs", "library", "categories", "videos", "story"];
  const L = { on: false, meta: null, T: null, orig: null };
  const fecha = ms => ms ? new Date(ms).toLocaleDateString(V.locale(), { day: "numeric", month: "short", year: "numeric" }) : "", mb = b => (b / 1048576).toLocaleString(V.locale(), { maximumFractionDigits: b < 1e7 ? 1 : 0 }) + " MB";
  const clon = v => v == null ? null : JSON.parse(JSON.stringify(v)), canon = v => Array.isArray(v) ? "[" + v.map(canon).join() + "]" : v && typeof v === "object" ? "{" + Object.keys(v).sort().filter(k => v[k] != null).map(k => JSON.stringify(k) + ":" + canon(v[k])).join() + "}" : JSON.stringify(v ?? null);
  const ss = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k) || ""; v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch (e) {} return ""; };

  /* ======================= GUARDADO EN ESTE NAVEGADOR ======================= */
  let dbp = null; const abre = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open("vdmCopia", 1); r.onupgradeneeded = () => r.result.createObjectStore("k"); r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); }; }));
  const tx = async (m, f) => { const d = await abre(); return new Promise((ok, no) => { const T = d.transaction("k", m), q = f(T.objectStore("k")); T.oncomplete = () => ok(q && q.result); T.onerror = T.onabort = () => no(T.error || new Error("IndexedDB")); }); };
  const K = { get: k => tx("readonly", s => s.get(k)), set: (k, v) => tx("readwrite", s => v == null ? s.delete(k) : s.put(v, k)), keys: () => tx("readonly", s => s.getAllKeys()), many: L => tx("readwrite", s => { let q; L.forEach(([k, v]) => { q = s.put(v, k); }); return q; }),
    limpia: async () => { const dir = await K.get("dir"); await tx("readwrite", s => s.clear()); if (dir) await K.set("dir", dir); } };
  const meta = async () => { try { return await K.get("meta") || null; } catch (e) { return null; } };

  /* ======================= LEER EL ARCHIVO ======================= */
  /* línea a línea, con sus posiciones: las imágenes se leen solo cuando hacen falta */
  async function* lineas(f, prog) {
    const R = f.stream().getReader(), dec = new TextDecoder(); let resto = new Uint8Array(0), pos = 0;
    for (;;) {
      const { value, done } = await R.read(); const b = value ? new Uint8Array(resto.length + value.length) : resto; if (value) { b.set(resto); b.set(value, resto.length); } let a = 0;
      for (let i = value ? resto.length : 0; i < b.length; i++) if (b[i] === 10) { if (i > a) yield { a: pos + a, b: pos + i, s: dec.decode(b.subarray(a, i)) }; a = i + 1; }
      pos += a; resto = b.slice(a); if (prog) prog(Math.min(1, pos / f.size)); if (done) { if (resto.length) yield { a: pos, b: pos + resto.length, s: dec.decode(resto) }; return; }
    }
  }
  const mal = k => Object.assign(new Error(k), { off: k });
  /* el archivo puede venir de otra persona: fuera los identificadores que no lo son */
  const sano = (o, n) => o && typeof o === "object" ? Object.fromEntries(ents(o).filter(([k, x]) => ID.test(k) && x != null).map(([k, x]) => [k, n > 1 ? sano(x, n - 1) : x])) : {};
  const NIVEL = { sets: 1, setq: 2, setx: 1, setfolders: 1, vlib: 2, images: 1, auds: 1, imgfolders: 1, library: 1, categories: 1, videos: 2, story: 2 };
  const limpios = N => { for (const k in NIVEL) N[k] = sano(N[k], NIVEL[k]); if (N.vlib.c) N.vlib.c = sano(N.vlib.c, 2); return N; };
  /* → {meta, N: nodos, img(id), aud(id), bib, dic(), cada(f)}: vale el archivo .vdm y la «copia completa» de siempre (.json) */
  async function leer(f, prog) {
    const cab = (await f.slice(0, 200).text()).trimStart(); if (!cab.startsWith("{")) throw mal("ofBad");
    if (/"format"\s*:\s*"vdmanager-full"/.test(cab)) {
      let d; try { d = JSON.parse(await f.text()); } catch (e) { throw mal("ofCut"); } const D = d.data || {}; if (!D.sets && !D.vlib) throw mal("ofOld");
      return { meta: { at: Date.parse(d.at) || 0, uid: d.uid || "", name: "" }, N: limpios(Object.fromEntries(NODOS.map(k => [k, D[k] || {}]))), img: async id => V.conCabecera((D.imgdata || {})[id]) || null, aud: async id => (D.auddata || {})[id] || null, bib: [], dic: null };
    }
    let M = null, fin = 0, n = 0, bib = [], dic = null; const N = Object.fromEntries(NODOS.map(k => [k, {}])), I = new Map(), A = new Map();
    for await (const l of lineas(f, prog)) {
      n++; const k = n > 1 && /^\{"k":"([a-z]+)"(?:,"id":"([^"\\]*)")?/.exec(l.s);
      try {
        if (n === 1) { M = JSON.parse(l.s); if (M.format !== FMT) throw mal("ofBad"); if (M.version > 1) throw mal("ofNew"); continue; }
        if (!k) throw mal("ofCut"); if (k[1] === "i" || k[1] === "a") { if (ID.test(k[2] || "")) (k[1] === "i" ? I : A).set(k[2], [l.a, l.b]); continue; } if (k[1] === "d") { dic = [l.a, l.b]; continue; }
        const o = JSON.parse(l.s); if (o.k === "n" && NODOS.includes(o.id)) N[o.id] = o.v || {}; else if (o.k === "b") bib = o.v || []; else if (o.k === "fin") fin = o.n;
      } catch (e) { if (e.off) throw e; throw mal("ofCut"); }
    }
    if (!M) throw mal("ofBad"); if (fin !== n) throw mal("ofCut");
    const trozo = async r => r ? JSON.parse(await f.slice(r[0], r[1]).text()).v : null, dat = v => typeof v === "string" && /^data:(image|audio|video)\//.test(v) ? v : null;
    return { meta: M, N: limpios(N), img: async id => dat(await trozo(I.get(id))), aud: async id => dat(await trozo(A.get(id))), bib, dic: dic ? () => trozo(dic) : null, ids: { i: [...I.keys()], a: [...A.keys()] } };
  }

  /* ======================= 📤 EXPORTAR ======================= */
  const b64 = u => { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  const de64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  /* lo de la cuenta, sin enlaces publicados ni grupos */
  async function nodos() {
    const raw = VDSets._raw(), u = V.user.uid, g = p => raw.get(`teachers/${u}/${p}`), C = CP.clean, N = {}, limpia = (o, f) => Object.fromEntries(ents(o).filter(([, x]) => x).map(([k, x]) => [k, f(x)]));
    const [sets, setq, setx, setfolders, vs, vc, vf, images, auds, imgfolders, trmem, def, rec, library, categories, vv, vi, vfo, st, sw, sw2] = await Promise.all(["sets", "setq", "setx", "setfolders", "vlib/s", "vlib/c", "vlib/f", "images", "auds", "imgfolders", "trmem", "prefs/def", "prefs/rec", "library", "categories", "videos/v", "videos/i", "videos/f", "story/s", "story/w", "story/w2"].map(g));
    Object.assign(N, { sets: limpia(sets, C.set), setq, setx, setfolders, vlib: { s: limpia(vs, C.fc), c: vc || {}, f: vf || {} }, images: limpia(images, x => C.img(x)), auds, imgfolders, trmem, prefs: { def, rec }, library: limpia(library, C.lib), categories, videos: { v: vv || {}, i: vi || {}, f: vfo || {} }, story: { s: limpia(st, C.story), w: sw || {}, w2: sw2 || {} } });
    return Object.fromEntries(NODOS.map(k => [k, N[k] || {}]));
  }
  const cuenta = N => { const S = Object.values(N.sets || {}); return { fc: Object.keys((N.vlib || {}).s || {}).length, sets: S.filter(h => h && h.motor !== "cl").length, cl: S.filter(h => h && h.motor === "cl").length, img: Object.keys(N.images || {}).length, aud: Object.keys(N.auds || {}).length }; };
  const resumen = n => [["fc", "🃏"], ["sets", "🎮"], ["cl", "🧲"], ["img", "🖼"], ["aud", "🎵"]].filter(([k]) => n && n[k]).map(([k, i]) => `${i} ${n[k]}`).join(" · ");
  /* palabras revisadas de la biblioteca común: el administrador puede listarlas; los demás, las de sus propias palabras (es lo que dejan las reglas) */
  async function comunes(N) {
    if (!window.BIB) return []; const out = new Map(), B = V.B, mete = p => out.set(`${p[0]}:${p[1]}:${p[2]}:${p[3]}`, p);
    try {
      if (CU.isAdmin()) { for (const st of ["ok", "col"]) Object.values(await B.query("bib/pal", "st", st) || {}).forEach(p => mete([p.l1, p.w1, p.l2, p.w2, p.st, p.n || 1])); return [...out.values()]; }
      const W = new Map(); Object.values(N.vlib.c).forEach(c => Object.values(c || {}).forEach(r => Object.values((r && r.v) || {}).forEach(w => { const p = BIB._.palabra("es", w); if (p) W.set(p.k, p.w); })));
      const q = [...W].slice(0, 1500); await Promise.all(Array.from({ length: 12 }, async () => { while (q.length) { const [k, w] = q.pop(); ents(await B.get("bib/dir/es/" + k)).forEach(([, x]) => { if (x && (x.st === "ok" || x.st === "col")) mete(["es", w, x.l, x.w, x.st, x.n || 1]); }); } }));
    } catch (e) { console.warn("biblioteca común", e); } return [...out.values()];
  }
  async function exportar() {
    if (VDSets.mode() !== "new") return toast(t("cpOldFmt"), true); if (window.VDMflush) await VDMflush(); if (window.VL) await VL.flush();
    toast("⏳ " + t("loading")); let N; try { N = await nodos(); } catch (e) { console.error(e); return toast(t("exportFail"), true); }
    const n = cuenta(N), sum = o => Object.values(o).reduce((s, m) => s + ((m && m.size) || 0), 0), peso = (sum(N.images) + sum(N.auds)) * 1.35 + JSON.stringify(N).length + 4.8e6, carpeta = !!window.showDirectoryPicker; let dir = carpeta ? await K.get("dir").catch(() => null) : null;
    const name = "vd-manager-copia-" + new Date().toISOString().slice(0, 10) + ".vdm";
    await openModal(`<h2>📤 ${esc(t("ofExp"))}</h2><p>${esc(t("ofExpH"))}</p><p style="font-size:18px"><b>${resumen(n)}</b> · ${esc(t("ofPeso", { mb: mb(peso) }))}</p><p class="cunote">🔓 ${esc(t("ofSinPw"))}</p>
      ${carpeta ? `<p id="ofDir">${dir ? "📁 " + esc(t("ofDirOk", { d: dir.name })) + ` <button class="btn small" id="ofDirX">${esc(t("ofDirCh"))}</button>` : esc(t("ofDirNo"))}</p>` : `<p class="muted">${esc(t("ofDesc"))}</p>`}
      <div class="cpprog" id="ofPr" role="progressbar" aria-label="${esc(t("ofExp"))}" aria-valuemin="0" aria-valuemax="100" hidden><i></i></div><p class="msg" id="ofM"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="ofGo">📤 ${esc(t("ofSave"))}</button></div>`,
      { sticky: true, onOpen: (m, done) => {
        const go = m.querySelector("#ofGo"), pick = async () => { try { dir = await window.showDirectoryPicker({ id: "vdm", mode: "readwrite" }); await K.set("dir", dir).catch(() => {}); return true; } catch (e) { if (e.name !== "AbortError") console.error(e); return false; } };
        const x = m.querySelector("#ofDirX"); if (x) x.onclick = async () => { if (await pick()) m.querySelector("#ofDir").textContent = "📁 " + t("ofDirOk", { d: dir.name }); };
        go.onclick = async () => {
          if (carpeta) { if (!dir && !await pick()) return; if (dir.requestPermission && await dir.requestPermission({ mode: "readwrite" }) !== "granted") { dir = null; return void (m.querySelector("#ofM").textContent = t("ofDirDen")); } }
          go.disabled = true; const p = m.querySelector("#ofPr"), bar = v => { if (!p.isConnected) throw mal("cancel"); p.hidden = false; p.firstElementChild.style.width = Math.round(100 * v) + "%"; p.setAttribute("aria-valuenow", Math.round(100 * v)); };
          let w = null; try {
            const parts = [], fh = dir ? await dir.getFileHandle(name, { create: true }) : null; w = fh ? await fh.createWritable() : null; let ln = 0;
            const pon = async o => { ln++; const s = JSON.stringify(o) + "\n"; w ? await w.write(s) : parts.push(new Blob([s])); };
            const r = await escribe(N, n, pon, bar, () => ln); if (w) await w.close(); w = null; if (!dir) V.download(new Blob(parts, { type: "application/octet-stream" }), name);
            done(true); openModal(`<h2>✅ ${esc(t("ofDone"))}</h2><p>${esc(t(dir ? "ofDoneD" : "ofDoneF", { f: name, d: dir ? dir.name : "" }))}</p>${r.falta ? `<p class="cunote">⚠ ${esc(t("ofLost", { n: r.falta }))}</p>` : ""}<p>${esc(t("ofNext"))}</p><div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`);
          } catch (e) { if (w) try { await w.abort(); } catch (x) {} if (e.off === "cancel") return; console.error(e); go.disabled = false; p.hidden = true; m.querySelector("#ofM").className = "msg bad"; m.querySelector("#ofM").textContent = t("ofFail"); }
        }; } });
  }
  async function escribe(N, n, pon, bar, ln) {
    let falta = 0, i = 0; const I = Object.keys(N.images), A = Object.keys(N.auds), tot = I.length + A.length + 3;
    await pon({ format: FMT, version: 1, app: window.VDM_VER || "", at: V.B.now(), uid: V.user.uid, name: V.user.name || "", n });
    for (const k of NODOS) await pon({ k: "n", id: k, v: N[k] }); bar(1 / tot);
    try { await VDTr.dic(); } catch (e) {} await pon({ k: "b", v: await comunes(N) }); bar(2 / tot);
    try { const r = await fetch("data/diccionario.json.gz"); if (!r.ok) throw new Error(r.status); await pon({ k: "d", v: b64(new Uint8Array(await r.arrayBuffer())) }); } catch (e) { console.warn("diccionario", e); falta++; }
    for (const [L, k, f] of [[I, "i", V.getImg], [A, "a", V.getAud]]) for (const id of L) { let d = null; try { d = await f(id); } catch (e) { console.warn(e); } if (d) await pon({ k, id, v: d }); else falta++; bar((++i + 3) / tot); }
    await pon({ k: "fin", n: ln() + 1 }); return { falta };
  }

  /* ======================= 📂 ABRIR UNA COPIA (sin iniciar sesión) ======================= */
  const elige = () => new Promise(ok => { const i = document.createElement("input"); i.type = "file"; i.id = "ofFile"; i.hidden = true; document.body.append(i); i.onchange = () => { const f = i.files[0]; i.remove(); ok(f || null); }; i.oncancel = () => { i.remove(); ok(null); }; i.click(); });
  const nuevas = async () => { const m = await meta(); if (!m) return []; const N = {}; for (const k of ["sets", "vlib", "images"]) N[k] = await K.get("n/" + k) || {}; return propias(N, m.orig); };
  const propias = (N, O) => { const f = (o, k) => Object.keys(o || {}).filter(id => o[id] && !((O || {})[k] || {})[id]); return [...f((N.vlib || {}).s, "vlib/s").map(id => ({ p: "vlib/s", id })), ...f(N.sets, "sets").map(id => ({ p: "sets", id }))]; };
  const origen = N => Object.fromEntries([["sets", N.sets], ["setfolders", N.setfolders], ["images", N.images], ["imgfolders", N.imgfolders], ["auds", N.auds], ["vlib/s", N.vlib.s], ["vlib/f", N.vlib.f]].map(([k, o]) => [k, Object.fromEntries(Object.keys(o || {}).map(id => [id, 1]))]));
  const espera = txt => { let d = $("ofWait"); if (!txt) { if (d) d.remove(); return; } if (!d) { d = document.createElement("div"); d.id = "ofWait"; d.className = "ovl"; d.innerHTML = `<div class="obox" style="text-align:center"><p class="cubig" aria-hidden="true">📂</p><p role="status"></p><div class="cpprog"><i></i></div></div>`; document.body.append(d); } d.querySelector("[role=status]").textContent = txt; return v => { d.querySelector("i").style.width = Math.round(100 * v) + "%"; }; };
  async function abrir() {
    const nu = await nuevas().catch(() => []); if (nu.length && !await confirmBox(t("ofLose", { n: nu.length }), t("ofLoseB"))) return; const f = await elige(); if (!f) return;
    const bar = espera(t("ofOpening"));
    try {
      const C = await leer(f, v => bar(v / 2)), N = C.N, at = C.meta.at || f.lastModified, uid = ID.test(C.meta.uid || "") ? C.meta.uid : "local"; if (!N.vlib.s) N.vlib = { s: {}, c: {}, f: {}, ...N.vlib };
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
      await K.limpia(); await K.many(NODOS.map(k => ["n/" + k, N[k]]));
      const I = Object.keys(N.images), A = Object.keys(N.auds || {}), tot = I.length + A.length || 1; let i = 0, lote = [];
      for (const [ids, k, g] of [[I, "i/", C.img], [A, "a/", C.aud]]) for (const id of ids) { const d = await g(id); if (d) lote.push([k + id, d]); if (lote.length > 24) { await K.many(lote); lote = []; } bar(.5 + ++i / tot / 2); }
      if (lote.length) await K.many(lote); await K.set("bib", C.bib); if (C.dic) await K.set("dic", de64(await C.dic()));
      await K.set("meta", { at, uid, name: String(C.meta.name || "").slice(0, 80), n: cuenta(N), size: f.size, file: f.name.slice(0, 120), orig: origen(N) });      // lo último: sin esto, no hay copia
      seguir();
    } catch (e) { console.error(e); espera(""); try { if (!await meta()) await K.limpia(); } catch (x) {} toast(t(e.off || (/quota/i.test(e.name + e.message) ? "ofFull" : "ofBad")), true); pinta(); }
  }
  const seguir = () => { ss("vdmLocal", "1"); location.href = location.origin + location.pathname; };
  const salir = () => { ss("vdmLocal", ""); location.href = location.origin + location.pathname; };
  async function borrar() { const nu = await nuevas().catch(() => []); if (!await confirmBox(nu.length ? t("ofLose", { n: nu.length }) : t("ofDelQ"), t("ofDel"))) return; await K.limpia(); if (L.on) return salir(); toast(t("ofDeled")); pinta(); }
  /* botones de la portada y de la pantalla «Sin conexión» */
  async function pinta() {
    const m = await meta(); ["ofHome", "ofOff", "ofGate", "ofSetO"].forEach(id => { const h = $(id); if (!h) return;
      h.innerHTML = m ? `<button class="btn${id === "ofOff" ? " acc" : ""}" data-of="go">📂 ${esc(t("ofGoOn", { d: fecha(m.at) }))}</button><div class="row c"><button class="btn small" data-of="open">${esc(t("ofOther"))}</button><button class="btn small" data-of="del">🗑 ${esc(t("ofDel"))}</button></div>` : `<button class="btn${id === "ofOff" ? " acc" : " small"}" data-of="open">📂 ${esc(t("ofOpen"))}</button><p class="muted" style="font-size:14px;margin:4px 0">${esc(t(id === "ofSetO" ? "ofOpenS" : "ofOpenH"))}</p>`;
      h.querySelectorAll("[data-of]").forEach(b => b.onclick = () => ({ go: seguir, open: abrir, del: borrar })[b.dataset.of]()); });
  }

  /* ======================= TRABAJAR SIN CONEXIÓN: el «servidor» de este navegador ======================= */
  const quiere = () => ss("vdmLocal") === "1";
  const err = (code, m) => Object.assign(new Error(m || code), { code });
  let aviso = 0; const noTocar = () => { if (Date.now() - aviso > 2500) { aviso = Date.now(); toast("🔒 " + t("ofOrig"), true); } setTimeout(() => suelta(true), 0); throw err("local/original", "PERMISSION_DENIED: original"); };
  const oyen = new Set(); let suelta = () => {};
  async function local() {
    const M = await meta(); if (!M) { ss("vdmLocal", ""); return null; } const T = L.T = {}, U = M.uid; for (const k of NODOS) T[k] = await K.get("n/" + k) || {}; for (const k of ["profile", "trash", "trashdata"]) T[k] = await K.get("n/" + k) || {};
    Object.assign(T.profile, { catsSeeded: true, libSeeded: true, pwHint: true, bibAsk: "no", vlMigAsk: true }); T.mig14 = { ok: true, at: 1, sync: 9e15 }; L.on = true; L.meta = M; L.orig = M.orig || {}; document.body.classList.add("local");
    const R = { teachers: { [U]: T }, profs: { [U]: { st: "ok", name: M.name || "—" } }, bib: { dir: dirs(await K.get("bib") || []) } }, segs = p => String(p).split("/").filter(Boolean), at = p => segs(p).reduce((o, k) => o == null ? null : o[k] === undefined ? null : o[k], R);
    const pon = (p, v) => { const s = segs(p), z = s.pop(); let o = R; for (const k of s) o = o[k] = o[k] && typeof o[k] === "object" ? o[k] : {}; v == null ? delete o[z] : o[z] = clon(v); };
    suelta = fuerza => oyen.forEach(l => { const j = JSON.stringify(l.f(at(l.p)) ?? null); if (j === l.j && !(fuerza && /\/(vlib|sets|images|setfolders)/.test(l.p))) return; l.j = j; l.cb(JSON.parse(j)); });
    const sucios = new Set(); let tm = null; const guarda = async () => { clearTimeout(tm); const S = [...sucios]; sucios.clear(); try { if (S.length) await K.many(S.map(k => ["n/" + k, T[k] || {}])); } catch (e) { console.error(e); S.forEach(k => sucios.add(k)); toast(t("ofFull"), true); } };
    window.addEventListener("pagehide", guarda); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") guarda(); }); L.guarda = guarda;
    const O = (k, id) => !!(id && L.orig[k] && L.orig[k][id]);
    async function escribe(map) {
      const hacer = [], data = [];
      for (const [p, v] of ents(map)) {
        const s = segs(p); if (s[0] !== "teachers" || s[1] !== U || !s[2]) throw err("PERMISSION_DENIED", "PERMISSION_DENIED: sin conexión"); const [r, a, b, c] = s.slice(2);
        if (r === "imgorig") continue;
        if (r === "imgdata" || r === "auddata") { if (O(r === "imgdata" ? "images" : "auds", a)) noTocar(); data.push([(r === "imgdata" ? "i/" : "a/") + a, v]); continue; }
        if (["sets", "setq", "setx"].includes(r) && O("sets", a) && !(r === "sets" && (b === "pa" || b === "paAt"))) noTocar();
        if (r === "vlib" && ((a === "s" || a === "c") && O("vlib/s", b) && !(a === "s" && /^pa/.test(c || "")) || a === "f" && O("vlib/f", b))) noTocar();
        if ((r === "setfolders" || r === "imgfolders") && O(r, a) || (r === "images" || r === "auds") && O(r, a) && v == null && !b) noTocar();
        hacer.push([p, v, r]);
      }
      for (const [k, v] of data) await K.set(k, v); hacer.forEach(([p, v, r]) => { pon(p, v); if (NODOS.includes(r) || ["profile", "trash", "trashdata"].includes(r)) sucios.add(r); }); clearTimeout(tm); tm = setTimeout(guarda, 300); setTimeout(() => { suelta(); const h = $("ofBar"); if (h && +h.dataset.n !== propias(T, L.orig).length) panel(); }, 0);
    }
    const une = (p, m) => Object.fromEntries(ents(m).map(([k, v]) => [(p ? p + "/" : "") + k, v])), oye = (p, f, cb) => { const l = { p, f, cb, j: undefined }; oyen.add(l); setTimeout(() => { if (oyen.has(l) && l.j === undefined) { l.j = JSON.stringify(f(at(p)) ?? null); cb(JSON.parse(l.j)); } }, 0); return () => oyen.delete(l); };
    const filtra = (c, v) => o => { const r = Object.fromEntries(ents(o).filter(([, x]) => x && x[c] === v)); return Object.keys(r).length ? r : null; };
    const user = { uid: U, name: M.name || "", mail: "", provs: ["google.com"], prov: "google.com", verified: true, anon: true, teacher: false, stu: false, cand: true }, no = async () => { throw err("auth/network-request-failed"); };
    return { demo: false, local: true, onAuth: cb => { setTimeout(() => cb({ ...user }), 0); }, accInfo: async () => ({ ...user }), accFresh: async () => ({ ...user }), accVerify: no, accReset: no, accLinkPw: no, teacherLogin: no, studentLogin: no, accCreate: no, accSignIn: no, accDelete: no,
      logout: async () => { await guarda(); salir(); }, get: async p => { const s = segs(p); if (s[0] === "teachers" && s[1] === U && s[3] && (s[2] === "imgdata" || s[2] === "auddata")) return await K.get((s[2] === "imgdata" ? "i/" : "a/") + s[3]) || null; return clon(at(p)); },
      set: (p, v) => escribe({ [p]: v }), update: (p, m) => escribe(une(p, m)), remove: p => escribe({ [p]: null }), push: (p, v) => escribe({ [p + "/" + rid()]: v }), create: async (p, v) => { if (at(p) != null) return false; try { await escribe({ [p]: v }); return true; } catch (e) { return false; } },
      on: (p, cb) => oye(p, x => x, cb), query: async (p, c, v) => clon(filtra(c, v)(at(p))), onQuery: (p, c, v, cb) => oye(p, filtra(c, v), cb), now: () => Date.now() };
  }
  const llave = w => String(w).toLowerCase().replace(/[.#$\[\]\/]/g, "_");
  function dirs(P) { const D = {}; P.forEach(p => { if (!Array.isArray(p)) return; const [l1, w1, l2, w2, st, n] = p, k = `${l1}:${llave(w1)}:${l2}:${llave(w2)}`, m = (l, w, x) => { const a = D[l] = D[l] || {}, b = a[llave(w)] = a[llave(w)] || {}; b[k] = x; }; m(l1, w1, { l: l2, w: w2, st, n }); m(l2, w2, { l: l1, w: w1, st, n }); }); return D; }
  /* el diccionario que venía en la copia (js/diccionario.js lo pide si no llega el de la app) */
  const dic = async () => { try { return await K.get("dic") || null; } catch (e) { return null; } };
  /* L = [[clase, id]]: ¿hay algo de la copia? Avisa y devuelve true */
  const veta = P => { if (!P.some(([k, id]) => orig(k, id))) return false; toast("🔒 " + t("ofOrig"), true); return true; };
  const orig = (k, id) => L.on && !!(L.orig[k] && L.orig[k][id]);
  function panel() {
    const h = $("ofBar"); if (!h) return; if (!L.on) return; const n = propias(L.T, L.orig).length; h.style.display = ""; h.dataset.n = n;
    h.innerHTML = `<span>📴 <b>${esc(t("ofBar", { d: fecha(L.meta.at) }))}</b>${n ? " · " + esc(t(n > 1 ? "ofNu" : "ofNu1", { n })) : ""}</span> ${n ? `<button class="btn small acc" id="ofUpG">⬆ ${esc(t("ofUp"))}</button>` : ""} <button class="btn small" id="ofX">${esc(t("ofExit"))}</button>`;
    $("ofX").onclick = async () => { await L.guarda(); salir(); }; if (n) $("ofUpG").onclick = async () => { if (!navigator.onLine) return toast(t("ofUpNet"), true); await L.guarda(); ss("vdmSubir", "1"); salir(); };
    const p = $("hdrOf"); if (p) { p.style.display = ""; p.textContent = "📴 " + fecha(L.meta.at); p.title = t("ofBar", { d: fecha(L.meta.at) }); }
  }
  function ajustes(el) {
    if (!el) return; const b = (id, x, c = "") => `<button class="btn ${c}" id="${id}">${x}</button>`;
    el.innerHTML = L.on ? `<h2>📴 ${esc(t("ofBar", { d: fecha(L.meta.at) }))}</h2><p>${resumen(L.meta.n)}</p><p class="muted">${esc(t("ofLocalH"))}</p><div class="row">${b("ofS1", "📂 " + esc(t("ofOther")))}${b("ofS2", "🗑 " + esc(t("ofDel")), "bad")}</div>`
      : `<h2>📤 ${esc(t("ofT"))}</h2><p>${esc(t("ofTH"))}</p><div class="row">${b("ofS3", "📤 " + esc(t("ofExp")), "acc")}${b("ofS4", "♻ " + esc(t("ofRest")))}</div><p class="muted" style="font-size:14px">${esc(t("ofRestH"))}</p><div class="ofbox" id="ofSetO"></div>`; if (!L.on) pinta();      // b1.1: también con la sesión iniciada
    const on = (id, f) => { if ($(id)) $(id).onclick = f; }; on("ofS1", async () => { await L.guarda(); abrir(); }); on("ofS2", async () => { await L.guarda(); borrar(); }); on("ofS3", exportar); on("ofS4", restaurar);
  }

  /* ======================= AÑADIR A LA CUENTA: ⬆ subir y ♻ restaurar ======================= */
  const TIPOS = { "vlib/s": { cl: "fc", name: "name", dir: ["vlib/f", "folder"], cuerpos: () => ["vlib/c"] }, sets: { cl: "set", name: "titulo", dir: ["setfolders", "carpeta"], cuerpos: h => [h.motor === "q" ? "setq" : "setx"] }, "videos/v": { cl: "same", name: "name", dir: ["videos/f", "folder"], cuerpos: () => ["videos/i"] }, "story/s": { cl: "story", name: "name", dir: null, cuerpos: h => [h.fmt === 2 ? "story/w2" : "story/w"] } };
  /* mundos de una Historia para compararlos, vengan en el formato que vengan (una copia de antes de la 18A contra la misma Historia ya convertida) */
  const mundos = m => Object.fromEntries(ents(VDStoryCore.convierte(m || {}).W).map(([k, w]) => [k, { ...w, updatedAt: null }]));
  const nodo = (N, p) => p.split("/").reduce((o, k) => (o || {})[k], N) || {};
  /* cadenas que son identificadores de una imagen o un audio de la copia */
  function usados(o, N, out) { if (typeof o === "string") { if (N.images[o]) out.i.add(o); else if (N.auds[o]) out.a.add(o); } else if (o && typeof o === "object") Object.values(o).forEach(x => usados(x, N, out)); return out; }
  /* lista = [{p, id}] · C = {N, img, aud} · o = {sueltas: [ids de imagen], prog(v), hecho(x)} → {n, igual, copia, img, claves (biblioteca)} */
  async function anade(C, lista, o = {}) {
    const raw = VDSets._raw(), u = V.user.uid, T = p => `teachers/${u}/${p}`, N = C.N, R = { n: 0, igual: 0, copia: 0, img: 0, falta: 0, claves: [] }, ya = new Map(), hay = async p => { if (!ya.has(p)) ya.set(p, await raw.get(T(p))); return ya.get(p); };
    const [mi, ma] = await Promise.all(["images", "auds"].map(async k => await raw.get(T(k)) || {})); let i = 0; const tot = lista.length + (o.sueltas || []).length || 1, suf = " " + t("ofSuf", { d: fecha(C.meta && C.meta.at || Date.now()) });
    async function carpeta(base, id, sube) { const f = id && nodo(N, base)[id]; if (!f) return ""; if (await hay(`${base}/${id}`)) return id; const up = { ...f }; if (sube) up[sube] = await carpeta(base, f[sube], sube); await raw.set(T(`${base}/${id}`), up); ya.set(`${base}/${id}`, up); return id; }
    async function imagen(id) { if (mi[id]) return; const m = CP.clean.img(N.images[id]), d = await C.img(id); if (!d) { R.falta++; return; } if (m.folder) m.folder = await carpeta("imgfolders", m.folder); await raw.update("", { [T("images/" + id)]: m, [T("imgdata/" + id)]: d }); mi[id] = m; R.img++; }
    async function audio(id) { if (ma[id]) return; const d = await C.aud(id); if (!d) { R.falta++; return; } await raw.update("", { [T("auds/" + id)]: N.auds[id], [T("auddata/" + id)]: d }); ma[id] = 1; }
    for (const x of lista) {
      const Q = TIPOS[x.p], h0 = nodo(N, x.p)[x.id]; if (!Q || !h0 || !ID.test(x.id)) { i++; continue; } const h = clon(CP.clean[Q.cl](h0)), cs = Q.cuerpos(h).map(b => [b, nodo(N, b)[x.id]]).filter(([, v]) => v != null), viejo = await raw.get(T(`${x.p}/${x.id}`)); let id = x.id;
      if (x.p === "story/s" && !cs.length && nodo(N, "story/w")[x.id]) { delete h.fmt; delete h.mig; cs.push(["story/w", nodo(N, "story/w")[x.id]]); }
      if (viejo) {
        const mm = y => { const z = { ...CP.clean[Q.cl](y) }; ["updatedAt", "order", "fav", "pa", "paAt", "fmt", "mig", Q.dir && Q.dir[1]].forEach(k => delete z[k]); return canon(z); }; let igual = mm(viejo) === mm(h0); if (x.p === "story/s") { if (igual && canon(mundos(await raw.get(T(`${viejo.fmt === 2 ? "story/w2" : "story/w"}/${x.id}`)))) !== canon(mundos((cs[0] || [])[1]))) igual = false; } else for (const [b, v] of cs) if (igual && canon(await raw.get(T(`${b}/${x.id}`))) !== canon(v)) igual = false;
        if (igual) { R.igual++; if (o.hecho) await o.hecho(x); if (o.prog) o.prog(++i / tot); continue; } id = rid(); h[Q.name] = (h[Q.name] || "—").slice(0, 60) + suf; h.createdAt = h.updatedAt = V.B.now(); if (h.fmt === 2) h.mig = h.createdAt; R.copia++;
      }
      const us = usados([h, ...cs.map(c => c[1])], N, { i: new Set(), a: new Set() }); for (const y of us.i) await imagen(y); for (const y of us.a) await audio(y); if (Q.dir) h[Q.dir[1]] = await carpeta(Q.dir[0], h[Q.dir[1]], "parent");
      await raw.update("", { [T(`${x.p}/${id}`)]: h, ...Object.fromEntries(cs.map(([b, v]) => [T(`${b}/${id}`), v])) }); R.n++; if (o.hecho) await o.hecho(x);
      if (x.p === "vlib/s") Object.keys(nodo(N, "vlib/c")[x.id] || {}).forEach(k => R.claves.push(`fc|${id}|${k}|pi`)); else if (x.p === "sets" && h.motor === "cl") R.claves.push("cl|" + id); else if (h.motor === "q") ents(N.setq[x.id]).forEach(([k, q]) => { if (q && /^(auto|traduce)$/.test(q.tipo)) R.claves.push(`q|${id}|${k}`); });
      if (o.prog) o.prog(++i / tot);
    }
    for (const id of o.sueltas || []) { await imagen(id); if (o.prog) o.prog(++i / tot); } return R;
  }
  /* ⬆ lo creado sin conexión, al entrar en la cuenta */
  async function entrar() {
    const h = $("ofBar"); if (!h || L.on) return; h.style.display = "none"; h.innerHTML = ""; let nu = []; try { nu = await nuevas(); } catch (e) { return; } if (!nu.length || !V.user || V.user.anon) return void ss("vdmSubir", ""); const ya = ss("vdmSubir"); ss("vdmSubir", "");
    h.style.display = ""; h.innerHTML = `<span>⬆ ${esc(t("ofPend", { n: nu.length }))}</span> <button class="btn small acc" id="ofUp">${esc(t("ofUp"))}</button> <button class="btn small" id="ofUpNo">${esc(t("ofLater"))}</button>`; $("ofUpNo").onclick = () => { h.style.display = "none"; }; $("ofUp").onclick = subir; if (ya) subir();
  }
  async function subir() {
    for (let i = 0; i < 100 && !(V.imgsReady() && ["new", "old"].includes(VDSets.mode())); i++) await new Promise(r => setTimeout(r, 100)); if (VDSets.mode() !== "new") return toast(t("cpOldFmt"), true);
    const m = await meta(); if (!m) return; const N = {}; for (const k of NODOS) N[k] = await K.get("n/" + k) || {}; const nu = propias(N, m.orig), sueltas = Object.keys(N.images).filter(id => !(m.orig.images || {})[id]), nom = x => nodo(N, x.p)[x.id][TIPOS[x.p].name] || "—", ico = x => x.p === "vlib/s" ? "🃏" : N.sets[x.id].motor === "cl" ? "🧲" : "🎮";
    if (!nu.length || !await openModal(`<h2>⬆ ${esc(t("ofUp"))}</h2><p>${esc(t("ofUpQ", { n: nu.length, mail: (CU.info() || {}).mail || V.user.name || "" }))}</p><div class="cplist">${nu.map(x => `<div style="padding:6px 10px">${ico(x)} ${esc(nom(x))}</div>`).join("")}</div><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="ofUpOk">⬆ ${esc(t("ofUp"))}</button></div>`, { onOpen: (mm, done) => { mm.querySelector("#ofUpOk").onclick = () => done(true); } })) return;
    const bar = espera(t("ofUping")); try {
      const R = await anade({ N, meta: { at: Date.now() }, img: id => K.get("i/" + id), aud: id => K.get("a/" + id) }, nu, { sueltas, prog: bar, hecho: async x => { (m.orig[x.p] = m.orig[x.p] || {})[x.id] = 1; await K.set("meta", m); } });
      sueltas.forEach(id => { m.orig.images[id] = 1; }); await K.set("meta", m); if (window.BIB && R.claves.length) BIB.tocar(R.claves); $("ofBar").style.display = "none"; toast("✔ " + t("ofUped", { n: R.n + R.igual }));
    } catch (e) { console.error(e); toast(t("ofUpFail"), true); entrar(); } finally { espera(""); }
  }
  async function restaurar() {
    if (VDSets.mode() !== "new") return toast(t("cpOldFmt"), true); const f = await elige(); if (!f) return; let C; const b0 = espera(t("ofOpening")); try { C = await leer(f, b0); } catch (e) { console.error(e); return toast(t(e.off || "ofBad"), true); } finally { espera(""); }
    const N = C.N, G = [["vlib/s", "🃏", "nv_vlib", () => true], ["sets", "🎮", "nv_banks", h => h.motor !== "cl"], ["sets", "🧲", "nv_cl", h => h.motor === "cl"], ["videos/v", "🎬", "nv_vid", () => true], ["story/s", "🗺", "nv_story", () => true]], raw = VDSets._raw(), mios = {}; for (const p of Object.keys(TIPOS)) mios[p] = await raw.get(`teachers/${V.user.uid}/${p}`) || {};
    const L2 = G.map(([p, i, k, ok]) => ({ p, i, k, L: ents(nodo(N, p)).filter(([id, h]) => h && ID.test(id) && ok(h)).map(([id, h]) => ({ p, id, n: h[TIPOS[p].name] || "—", ya: !!mios[p][id] })).sort((a, b) => a.n.localeCompare(b.n, "es", { numeric: true })) })).filter(g => g.L.length), T = L2.flatMap(g => g.L); if (!T.length) return toast(t("ofEmpty"), true);
    const us = usados([N.vlib, N.sets, N.setq, N.setx, N.videos, N.story], N, { i: new Set(), a: new Set() }).i, suel = Object.keys(N.images).filter(id => !us.has(id) && !V.imgs()[id]); let k = 0;
    const r = await openModal(`<h2>♻ ${esc(t("ofRest"))}</h2><p>${esc(t("ofRestQ", { d: fecha(C.meta.at) }))}</p>${L2.map((g, gi) => `<details class="cudet"${L2.length < 3 ? " open" : ""}><summary>${g.i} ${esc(t(g.k))} (${g.L.length}) <label class="ofall"><input type="checkbox" data-rg="${gi}"> ${esc(t("ofAll"))}</label></summary><div class="cplist">${g.L.map(x => `<label class="cprow"><input type="checkbox" data-rx="${k++}" data-g="${gi}"${x.ya ? "" : " checked"}> <span>${esc(x.n)}${x.ya ? ` <small class="muted">· ${esc(t("ofYa"))}</small>` : ""}</span></label>`).join("")}</div></details>`).join("")}
      ${suel.length ? `<label class="cuchk"><input type="checkbox" id="rxS"> <span>🖼 ${esc(t("ofSueltas", { n: suel.length }))}</span></label>` : ""}<div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="rxOk"></button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => { const q = s => [...m.querySelectorAll(s)], pin = () => { const n = q("[data-rx]:checked").length, b = m.querySelector("#rxOk"); b.textContent = "♻ " + t("ofRestB", { n }); b.disabled = !n && !(m.querySelector("#rxS") || {}).checked; q("[data-rg]").forEach(c => { const L = q(`[data-g="${c.dataset.rg}"]`), on = L.filter(x => x.checked).length; c.checked = on === L.length; c.indeterminate = !!on && on < L.length; }); }; pin();
        m.addEventListener("change", e => { if (e.target.dataset.rg) q(`[data-g="${e.target.dataset.rg}"]`).forEach(x => { x.checked = e.target.checked; }); pin(); }); q(".ofall").forEach(l => l.onclick = e => e.stopPropagation());
        m.querySelector("#rxOk").onclick = () => done({ L: q("[data-rx]:checked").map(x => T[+x.dataset.rx]), s: (m.querySelector("#rxS") || {}).checked ? suel : [] }); } });
    if (!r) return; const bar = espera(t("ofResting"));
    try { const R = await anade(C, r.L, { sueltas: r.s, prog: bar }); espera(""); openModal(`<h2>✅ ${esc(t("ofRested"))}</h2><p>${esc(t("ofRes1", { n: R.n - R.copia }))}${R.copia ? "<br>" + esc(t("ofRes2", { n: R.copia })) : ""}${R.igual ? "<br>" + esc(t("ofRes3", { n: R.igual })) : ""}${R.img ? "<br>" + esc(t("ofRes4", { n: R.img })) : ""}${R.falta ? "<br>⚠ " + esc(t("ofLost", { n: R.falta })) : ""}</p><div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`); }
    catch (e) { console.error(e); espera(""); toast(t("ofRestFail"), true); }
  }
  const relang = () => { pinta(); if (L.on) panel(); if ($("ofSet")) ajustes($("ofSet")); };
  return { on: () => L.on, quiere, local, orig, veta, dic, pinta, panel, ajustes, exportar, abrir, restaurar, entrar, relang, seguir, salir, _: { leer, anade, K, L, propias, meta } };
};
