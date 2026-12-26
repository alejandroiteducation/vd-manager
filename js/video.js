/* VD Manager · Vídeos interactivos (Fase 11D-1). index.html lo arranca con VDVideo(VDM) → window.VID; js/video-live.js añade el directo.

   Datos (teachers/{uid}/videos):
     f/{id}  carpeta (un solo nivel) {name, order}
     v/{id}  vídeo {name, folder, src:{type:"yt"|"vimeo"|"file", id, url, file:{name,size}}, trim:{a, b, skip:[[x,y]]}, cuts:[t], cc ("" | "auto" | "es"… subtítulos de YouTube/Vimeo; vacío = apagados),
                    stops:[{id, t, note, qs:[pregunta]}], pre:[pregunta], post:[pregunta], cfg, dur, createdAt, updatedAt}
     i/{id}  imágenes propias del vídeo {clave: dataURL}  (aparte: no se reenvían en cada guardado)
   - Los archivos de vídeo locales no se suben: se guardan en este navegador (IndexedDB «vid/{uid}/{id}»).
   - Pregunta {id, k:"pick"|"write"|"tf"|"match"|"memory"|"order"|"free", t, img, tip, exp, tm (s propios),
               o:[texto], oimg:[clave], a (índice | texto con alternativas «|» | true/false | frase en orden), tm2 (exigir tildes),
               pairs:[{l, r, ri}], items:[{t, img}], tpl (texto libre: {a|b} = desplegable, [...] = hueco libre), wall}
   - Fragmentos = tramos entre inicio, paradas, cortes y fin. 🔁 repite solo ese tramo (la parada no vuelve a saltar). */
window.VDVideo = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, openMenu, rid, norm, LSget, LSset, copyText } = V;
  const P = p => `teachers/${V.user.uid}/${p}`;
  const clone = o => JSON.parse(JSON.stringify(o == null ? null : o));
  const arr = v => Array.isArray(v) ? v.filter(x => x != null) : v && typeof v === "object" ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]).filter(x => x != null) : [];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const KINDS = ["pick", "write", "tf", "match", "memory", "order", "free"];
  const KICO = { pick: "🔘", write: "⌨️", tf: "✔✘", match: "🔗", memory: "🃏", order: "🔀", free: "✍️" };
  const QUICK = ["pick", "write", "tf"];                       // las demás no llevan reloj salvo que la pregunta tenga el suyo
  const CCOPT = ["", "auto", "es", "et", "en", "ru"];   // 14D·b2: subtítulos del vídeo (YouTube/Vimeo): no · los del vídeo · idioma
  const ccName = k => !k ? t("vdCcOff") : k === "auto" ? t("vdCcAuto") : t("vdCcLang", { l: ({ es: "español", et: "eesti", en: "English", ru: "русский" })[k] || k });
  const CFG0 = { speed: 100, slow: 75, qtime: 20, reps: 0, repPen: 10, repFreeze: true, speedBonus: true, troll: false, pace: "profe" };
  const ACC = ["á", "é", "í", "ó", "ú", "ü", "ñ", "¿", "¡"];
  const fmt = (s, dec) => { s = Math.max(0, +s || 0); const m = Math.floor(s / 60), r = s - m * 60; return m + ":" + (dec ? r.toFixed(1).padStart(4, "0") : String(Math.floor(r)).padStart(2, "0")); };
  const D = { f: {}, v: {}, offs: [], folder: "all", ed: null, edId: "", imgs: {}, imgsDirty: false, tab: "stop", si: -1, pl: null, run: null, skipA: null, saveT: null, rate: 100, q: "" };

  /* ======================= DATOS ======================= */
  function teacherOn() {
    teacherOff();
    D.offs.push(B.on(P("videos/f"), v => { D.f = v || {}; if (V.MAIN() === "vid" && !D.ed) render(); }));
    D.offs.push(B.on(P("videos/v"), v => { D.v = v || {}; if (V.MAIN() === "vid" && !D.ed) render(); }));
  }
  function teacherOff() { D.offs.forEach(f => { try { f(); } catch (e) {} }); D.offs = []; D.f = {}; D.v = {}; }
  function normItem(q) {
    q = Object.assign({}, q || {}); if (!KINDS.includes(q.k)) q.k = "pick"; if (!q.id) q.id = rid();
    q.o = arr(q.o).map(String); q.oimg = arr(q.oimg).map(x => x || ""); q.pairs = arr(q.pairs).map(p => ({ l: String(p.l || ""), r: String(p.r || ""), ri: p.ri || "" }));
    q.items = arr(q.items).map(x => typeof x === "string" ? { t: x } : { t: String(x.t || ""), img: x.img || "" });
    if (q.k === "pick") { q.a = Math.max(0, Math.min(q.o.length - 1, +q.a || 0)); }
    if (q.k === "tf") q.a = q.a === true || q.a === "true";
    if (["write", "order"].includes(q.k)) q.a = String(q.a == null ? "" : Array.isArray(q.a) ? q.a.join(" | ") : q.a);
    return q;
  }
  function normVid(v) {
    v = Object.assign({}, v || {});
    v.src = v.src || {}; v.trim = Object.assign({ a: 0, b: 0 }, v.trim || {}); v.trim.skip = arr(v.trim.skip).map(x => arr(x).map(Number)).filter(x => x.length === 2 && x[1] > x[0]);
    v.cuts = arr(v.cuts).map(Number).sort((a, b) => a - b);
    v.stops = arr(v.stops).map(s => ({ id: s.id || rid(), t: +s.t || 0, note: s.note || "", qs: arr(s.qs).map(normItem) })).sort((a, b) => a.t - b.t);
    v.pre = arr(v.pre).map(normItem); v.post = arr(v.post).map(normItem);
    v.cfg = Object.assign({}, CFG0, v.cfg || {});
    return v;
  }
  const nQs = v => arr(v.stops).reduce((n, s) => n + arr(s.qs).length, 0) + arr(v.pre).length + arr(v.post).length;
  const dataOut = v => { const o = clone(v); delete o.imgs; return o; };
  async function save(now) {
    clearTimeout(D.saveT);
    const go = async () => {
      if (!D.ed) return; D.ed.updatedAt = B.now();
      try { await B.set(P("videos/v/" + D.edId), dataOut(D.ed)); if (D.imgsDirty) { D.imgsDirty = false; await B.set(P("videos/i/" + D.edId), D.imgs || {}); } const s = $("vdSaved"); if (s) s.textContent = "✔ " + t("vdSavedOk"); }
      catch (e) { console.error(e); toast(t("saveError"), true); }
    };
    if (now) return go();
    const s = $("vdSaved"); if (s) s.textContent = "…"; D.saveT = setTimeout(go, 700);
  }
  const loadImgs = async id => (await B.get(P("videos/i/" + id))) || {};
  async function getVideo(id) { const v = D.v[id] || await B.get(P("videos/v/" + id)); return v ? Object.assign(normVid(v), { imgs: await loadImgs(id) }) : null; }

  /* ======================= FUENTES Y REPRODUCTOR ======================= */
  function parseSrc(u) {
    u = String(u || "").trim(); let m;
    if ((m = u.match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/)) || (m = u.match(/^([\w-]{11})$/))) return { type: "yt", id: m[1], url: u };
    if ((m = u.match(/vimeo\.com\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/)?(\d{6,})/))) return { type: "vimeo", id: m[1], url: u };
    return null;
  }
  const fileKey = id => `vid/${V.user.uid}/${id}`;
  const thumb = v => v.src && v.src.type === "yt" ? `<img src="https://img.youtube.com/vi/${esc(v.src.id)}/mqdefault.jpg" alt="" loading="lazy">` : window.PORTADA ? PORTADA.html(v.name, v.id, "🎬") : `<span>${v.src && v.src.type === "vimeo" ? "🎞" : "🎬"}</span>`;
  const waitFor = (f, ms = 15000) => new Promise((res, rej) => { const t0 = Date.now(); (function k() { if (f()) return res(); if (Date.now() - t0 > ms) return rej(new Error("timeout")); setTimeout(k, 100); })(); });
  /* makePlayer(box, vid, {id, controls}) → {play, pause, seek, time, dur, rate, paused, destroy} · null si falta el archivo local */
  async function makePlayer(box, vid, o = {}) {
    box.innerHTML = ""; const s = vid.src || {};
    if (s.type === "yt") {
      if (!window.YT || !window.YT.Player) { window.onYouTubeIframeAPIReady = window.onYouTubeIframeAPIReady || (() => {}); await V.loadScript("yt"); await waitFor(() => window.YT && window.YT.Player); }
      const d = document.createElement("div"); box.append(d);
      return new Promise(res => {
        /* 14D·b2: subtítulos de YouTube apagados salvo que el vídeo diga otra cosa (vid.cc = "" | "auto" | "es" | "et" | "en" | "ru").
           Sin controles de YouTube no hay botón CC: si la cuenta o el vídeo los traen encendidos, se quitan al arrancar y al cargar el módulo. */
        let api, cc = o.cc != null ? o.cc : (vid.cc || ""), ccN = 0;
        const ccApply = () => { try { if (!cc) { p.unloadModule("captions"); p.unloadModule("cc"); } else { p.loadModule("captions"); if (cc !== "auto") p.setOption("captions", "track", { languageCode: cc }); } } catch (e) {} };
        const p = new YT.Player(d, { videoId: s.id, width: "100%", height: "100%", playerVars: { rel: 0, modestbranding: 1, playsinline: 1, controls: o.controls ? 1 : 0, disablekb: o.controls ? 0 : 1, iv_load_policy: 3, cc_load_policy: cc ? 1 : 0, ...(cc && cc !== "auto" ? { cc_lang_pref: cc } : {}) },
          events: { onReady: () => { ccApply(); res(api); }, onError: () => toast(t("vdYtErr"), true), onApiChange: ccApply,
            onStateChange: e => { if (e.data === 1 && ccN < 3) { ccN++; ccApply(); setTimeout(ccApply, 600); } } } });
        api = { kind: "yt", play: () => p.playVideo(), pause: () => p.pauseVideo(), seek: x => p.seekTo(x, true), time: () => (p.getCurrentTime && p.getCurrentTime()) || 0, dur: () => (p.getDuration && p.getDuration()) || 0,
          rate: r => { try { p.setPlaybackRate(r); } catch (e) {} }, realRate: () => (p.getPlaybackRate && p.getPlaybackRate()) || 1, paused: () => !p.getPlayerState || p.getPlayerState() !== 1, ended: () => !!p.getPlayerState && p.getPlayerState() === 0,
          hasCc: true, ccOn: () => !!cc, cc: w => { cc = w || ""; ccApply(); }, destroy: () => { try { p.destroy(); } catch (e) {} } };
      });
    }
    if (s.type === "vimeo") {
      if (!window.Vimeo) await V.loadScript("vimeo");
      const d = document.createElement("div"); d.className = "vdvim"; box.append(d);
      const p = new Vimeo.Player(d, { id: +s.id, responsive: true, controls: !!o.controls, playsinline: true, dnt: true });
      let tm = 0, du = 0, pa = true, rr = 1, en = false;
      p.on("timeupdate", e => { tm = e.seconds; du = e.duration; }); p.on("play", () => { pa = false; en = false; }); p.on("pause", () => pa = true); p.on("ended", () => { pa = true; en = true; });
      let cc = o.cc != null ? o.cc : (vid.cc || "");
      const ccApply = () => cc ? p.getTextTracks().then(ts => { const x = ts.find(k => cc === "auto" || (k.language || "").startsWith(cc)) || ts[0]; return x ? p.enableTextTrack(x.language, x.kind) : null; }).catch(() => {}) : p.disableTextTrack().catch(() => {});
      try { await p.ready(); du = await p.getDuration(); ccApply(); } catch (e) { toast(t("vdVimErr"), true); }
      return { kind: "vimeo", play: () => p.play().catch(() => {}), pause: () => p.pause().catch(() => {}), seek: x => { tm = x; p.setCurrentTime(x).catch(() => {}); }, time: () => tm, dur: () => du,
        rate: r => p.setPlaybackRate(r).then(() => rr = r).catch(() => toast(t("vdVimRate"), true)), realRate: () => rr, paused: () => pa, ended: () => en, hasCc: true, ccOn: () => !!cc, cc: w => { cc = w || ""; ccApply(); }, destroy: () => { try { p.destroy(); } catch (e) {} } };
    }
    /* archivo local: se guarda en este navegador */
    const blob = o.blob || (o.id ? await V.IDB.get(fileKey(o.id)) : null);
    if (!blob) {
      box.innerHTML = `<div class="vdnofile"><p>🎬 ${esc(t("vdNoFile", { name: (s.file && s.file.name) || "?" }))}</p><label class="btn acc">📁 ${esc(t("vdPickFile"))}<input type="file" accept="video/*" hidden></label><p class="muted" style="font-size:var(--t13)">${esc(t("vdFileHelp"))}</p></div>`;
      return new Promise(res => { box.querySelector("input").onchange = async e => { const f = e.target.files[0]; if (!f) return; if (o.id) await V.IDB.set(fileKey(o.id), f); if (o.onFile) o.onFile(f); res(await makePlayer(box, vid, Object.assign({}, o, { blob: f }))); }; });
    }
    const v = document.createElement("video"); v.playsInline = true; v.preload = "auto"; v.controls = !!o.controls; v.src = URL.createObjectURL(blob); box.append(v);
    await new Promise(r => { if (v.readyState >= 1) r(); else { v.onloadedmetadata = r; v.onerror = r; } });
    return { kind: "file", el: v, play: () => v.play().catch(() => {}), pause: () => v.pause(), seek: x => { v.currentTime = x; }, time: () => v.currentTime || 0, dur: () => v.duration || 0,
      rate: r => { v.playbackRate = r; }, realRate: () => v.playbackRate, paused: () => v.paused, ended: () => v.ended, destroy: () => { v.pause(); URL.revokeObjectURL(v.src); v.remove(); } };
  }
  /* fragmentos: tramos entre inicio, paradas, cortes y fin */
  function frags(vid, dur) {
    const a = vid.trim.a || 0, b = vid.trim.b || dur || 0;
    const pts = [...new Set([a, ...vid.stops.map(s => s.t), ...vid.cuts, b].filter(x => x >= a && x <= b && (b > 0)).map(x => Math.round(x * 10) / 10))].sort((x, y) => x - y);
    const out = []; for (let i = 0; i < pts.length - 1; i++) if (pts[i + 1] - pts[i] > 0.15) out.push([pts[i], pts[i + 1]]);
    return out;
  }
  const fragAt = (F, x) => { let k = 0; F.forEach((f, i) => { if (x >= f[0] - 0.05) k = i; }); return k; };
  const fragEnding = (F, x) => { const i = F.findIndex(f => Math.abs(f[1] - x) < 0.2); return i >= 0 ? i : fragAt(F, x - 0.2); };
  /* el «motor»: cada 100 ms hace cumplir inicio/fin, tramos saltados, paradas y el final de una repetición */
  function runner(pl, vid, h = {}) {
    const R = { pl, vid, next: 0, rep: null, stopsOn: h.stopsOn !== false, alive: true };
    const A = () => vid.trim.a || 0, Bn = () => vid.trim.b || pl.dur() || 1e9;
    R.sync = x => { R.next = vid.stops.findIndex(s => s.t > x + 0.05); if (R.next < 0) R.next = vid.stops.length; };
    R.tick = () => {
      if (!R.alive) return; const x = pl.time();
      if (h.onTick) h.onTick(x);
      if (pl.paused()) {      // 14D·b2: si el vídeo llega solo al final entre dos vueltas, ya está en pausa: antes no se avisaba del final (la tarea no terminaba)
        if (R.wasOn && !R.rep && !R.endDone && pl.ended && pl.ended() && x >= Bn() - 0.3) { R.endDone = true; h.onEnd && h.onEnd(); }
        R.wasOn = false; return;
      }
      R.wasOn = true; if (x < Bn() - 0.5) R.endDone = false;
      if (x < A() - 0.3) { pl.seek(A()); return; }
      for (const [s0, s1] of vid.trim.skip) if (x >= s0 && x < s1 - 0.2) { pl.seek(s1); return; }
      if (R.rep) { if (x >= R.rep.b - 0.06) { pl.pause(); R.wasOn = false; const d = R.rep; R.rep = null; pl.seek(d.b); if (d.rate) pl.rate(d.rate); d.done && d.done(); } return; }
      if (R.stopsOn && R.next < vid.stops.length && x >= vid.stops[R.next].t - 0.06) { pl.pause(); R.wasOn = false; const i = R.next; R.next++; pl.seek(vid.stops[i].t); h.onStop && h.onStop(vid.stops[i], i); return; }
      if (x >= Bn() - 0.06) { pl.pause(); R.wasOn = false; if (!R.endDone) { R.endDone = true; h.onEnd && h.onEnd(); } }
    };
    R.iv = setInterval(R.tick, 100);
    /* repetir el tramo [a,b]; al acabar vuelve a b y llama a done. rate = velocidad durante la repetición (🐢) */
    R.repeat = (a, b, done, rate, back) => { R.rep = { b, done, rate: back }; pl.seek(a); if (rate) pl.rate(rate); setTimeout(() => pl.play(), 120); };
    R.cancelRep = () => { if (R.rep) { const d = R.rep; R.rep = null; pl.pause(); pl.seek(d.b); if (d.rate) pl.rate(d.rate); d.done && d.done(); } };
    R.stop = () => { R.alive = false; clearInterval(R.iv); };
    return R;
  }

  /* ======================= LISTA ======================= */
  const vids = () => ORD.sort("vid", Object.entries(D.v).map(([id, v]) => ({ id, ...v })), v => ({ n: v.name, c: nQs(v), cr: ORD.nace(v.id, v), up: v.updatedAt }));      // «Ordenar por» (js/orden.js)
  const folders = lista => { const L = Object.entries(D.f).map(([id, f]) => ({ id, ...f })); if (!lista) return L.sort((a, b) => ORD.cmp(a.name, b.name));
    return ORD.sort("vid", L, f => { const I = Object.values(D.v).filter(v => v && v.folder === f.id); return { n: f.name, c: I.length, cr: ORD.nace(f.id, f), up: Math.max(0, ...I.map(v => v.updatedAt || 0)) }; }); };
  ORD.def("vid", () => { if (!D.ed) render(); }); if (window.VISTA) VISTA.def("vid", () => { if (!D.ed) render(); });
  function render() {
    const el = $("pVid"); if (!el) return;
    if (D.ed) return renderEd();
    if (D.folder !== "all" && D.folder !== "none" && !D.f[D.folder]) D.folder = "all";
    const q = norm(D.q || "");
    const L = vids().filter(v => (D.folder === "all" || (D.folder === "none" ? !D.f[v.folder] : v.folder === D.folder)) && (!q || norm(v.name || "").includes(q)));
    const cnt = id => vids().filter(v => id === "none" ? !D.f[v.folder] : v.folder === id).length;
    NAV.orden("vid", L.map(v => v.id));                                             // v0.42-b1.2: ‹ ›
    el.innerHTML = `<div class="row"><h2 class="tsec" style="margin:0">🎬 ${esc(t("vdTitle"))}</h2><span class="sp"></span>
        <button class="btn small" id="vdImp">⬆ ${esc(t("vdImport"))} ▾</button><button class="btn small" id="vdNewF">📁 ${esc(t("vdNewFolder"))}</button><button class="btn acc" id="vdNew">+ ${esc(t("vdNew"))}</button></div>
      <p class="muted" style="font-size:var(--t14);margin:4px 0 8px">${esc(t("vdHelp"))}</p>
      <div class="row"><input class="field" id="vdQ" type="search" autocomplete="off" placeholder="${esc(t("searchPh"))}" value="${esc(D.q)}" style="flex:1;max-width:360px">${ORD.html("vid")}${VISTA.html("vid")}</div>
      <div class="chips vdfol"><button class="chip${D.folder === "all" ? " on" : ""}" data-vf="all">${esc(t("vdAll"))} <small>${vids().length}</small></button>
        ${folders(true).map(f => `<button class="chip${D.folder === f.id ? " on" : ""}" data-vf="${f.id}">📁 ${esc(f.name)} <small>${cnt(f.id)}</small></button>`).join("")}
        ${cnt("none") && folders().length ? `<button class="chip${D.folder === "none" ? " on" : ""}" data-vf="none">${esc(t("vdNoFolder"))} <small>${cnt("none")}</small></button>` : ""}
        ${D.f[D.folder] ? `<button class="btn small" id="vdFMenu">⋯</button>` : ""}</div>
      <div class="vdgrid${VISTA.cls("vid")}">${L.map(v => `<div class="vdcard" data-v="${v.id}"><div class="vdth" data-vedit="${v.id}">${thumb(v)}</div>
        <div class="vdcb"><div class="vdname" data-vedit="${v.id}">${esc(v.name || "—")}</div>
        <div class="muted vdmeta">${esc(t("vdMeta", { s: arr(v.stops).length, q: nQs(v) }))}${v.dur ? " · " + fmt(v.dur) : ""}${D.f[v.folder] && D.folder === "all" ? ` · 📁 ${esc(D.f[v.folder].name)}` : ""}</div>
        <div class="row vdbtns"><button class="btn small" data-vedit="${v.id}">✏ ${esc(t("edit"))}</button><button class="btn small acc" data-vplay="${v.id}" title="${esc(t("pfPlayNowH"))}">▶ ${esc(t("pfPlayNow"))}</button><button class="btn small" data-vlive="${v.id}">📡</button><button class="btn small" data-vmenu="${v.id}" aria-label="${esc(t("actions"))}">⋯</button></div><div class="lcol">${v.updatedAt ? new Date(v.updatedAt).toLocaleDateString(V.locale(), { day: "numeric", month: "short", year: "numeric" }) : ""}</div></div></div>`).join("")
        || `<div class="vdempty"><p>${esc(t(vids().length ? "vdNoMatch" : "vdEmpty"))}</p>${vids().length ? "" : `<button class="btn" id="vdBurro">🫏 ${esc(t("vdBurro"))}</button>`}</div>`}</div>`;
    el.querySelectorAll("[data-vf]").forEach(b => b.onclick = () => { D.folder = b.dataset.vf; render(); });
    el.querySelectorAll("[data-vedit]").forEach(b => b.onclick = () => openEd(b.dataset.vedit));
    el.querySelectorAll("[data-vplay]").forEach(b => b.onclick = () => VID.live(b.dataset.vplay, true));
    el.querySelectorAll("[data-vlive]").forEach(b => b.onclick = () => VID.live(b.dataset.vplay || b.dataset.vlive, false));
    el.querySelectorAll("[data-vmenu]").forEach(b => b.onclick = e => { e.stopPropagation(); cardMenu(b, b.dataset.vmenu); });
    const qi = $("vdQ"); qi.oninput = () => { D.q = qi.value; const p = qi.selectionStart; render(); const n = $("vdQ"); n.focus(); try { n.setSelectionRange(p, p); } catch (e) {} };
    $("vdNew").onclick = () => newVideo();
    $("vdNewF").onclick = () => folderModal();
    $("vdImp").onclick = e => { e.stopPropagation(); openMenu($("vdImp"), [
      { label: "📄 " + t("vdImpFile"), run: () => importFile() }, { label: "📋 " + t("vdImpPaste"), run: () => importPaste() },
      { label: "🤖 " + t("vdGptBtn"), run: () => gptHelp() }, { label: "🫏 " + t("vdBurro"), run: () => importBurro() }]); };
    if ($("vdBurro")) $("vdBurro").onclick = () => importBurro();
    if ($("vdFMenu")) $("vdFMenu").onclick = e => { e.stopPropagation(); openMenu($("vdFMenu"), [{ label: "✏ " + t("rename"), run: () => folderModal(D.folder) }, { label: "🗑 " + t("delete"), run: () => delFolder(D.folder) }]); };
  }
  function cardMenu(anchor, id) {
    const v = D.v[id]; if (!v) return;
    openMenu(anchor, [
      { label: "✏ " + t("edit"), run: () => openEd(id) }, { label: "📡 " + t("vdLive"), run: () => VID.live(id, false) },
      { label: "📝 " + t("vdTask"), run: () => VID.publishTask(id) }, { label: "📊 " + t("exResults"), run: () => window.EX && EX.tasksModal(id) },
      { label: "💾 " + t("vdHtml"), run: () => VID.exportTaskHtml(id) }, { label: "📁 " + t("moveToFolder"), run: () => moveModal(id) }, { label: "⧉ " + t("duplicate"), run: () => duplicate(id) },
      { label: "💾 " + t("vdExport"), run: () => exportJSON(id) }, { label: "🗑 " + t("delete"), run: () => delVideo(id) }]);
  }
  async function folderModal(id) {
    const f = id ? D.f[id] : null;
    const name = await openModal(`<h2>📁 ${esc(t(f ? "rename" : "vdNewFolder"))}</h2><input class="field w" id="vfN" maxlength="40" value="${esc(f ? f.name : "")}" placeholder="${esc(t("vdFolderPh"))}">
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vfOk">${esc(t(f ? "save" : "create"))}</button></div>`,
      { onOpen: (m, done) => { const i = m.querySelector("#vfN"); i.focus(); const ok = () => i.value.trim() && done(i.value.trim().slice(0, 40)); m.querySelector("#vfOk").onclick = ok; i.onkeydown = e => e.key === "Enter" && ok(); } });
    if (!name) return;
    if (f) await B.update(P("videos/f/" + id), { name }); else { const nid = rid(); await B.set(P("videos/f/" + nid), { name, order: folders().length }); D.folder = nid; }
  }
  async function delFolder(id) {
    const n = vids().filter(v => v.folder === id).length;
    if (!await confirmBox(t("vdDelFolderQ", { n }), t("delete"))) return;
    for (const v of vids().filter(v => v.folder === id)) await B.update(P("videos/v/" + v.id), { folder: "" });
    await B.remove(P("videos/f/" + id)); D.folder = "all";
  }
  const folderSel = (cur, id = "vnF") => `<select class="field" id="${id}"><option value="">${esc(t("vdNoFolder"))}</option>${folders().map(f => `<option value="${f.id}"${f.id === cur ? " selected" : ""}>📁 ${esc(f.name)}</option>`).join("")}</select>`;
  async function moveModal(id) {
    const r = await openModal(`<h2>📁 ${esc(t("moveToFolder"))}</h2>${folderSel(D.v[id].folder || "")}<div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vmOk">${esc(t("save"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#vmOk").onclick = () => done({ f: m.querySelector("#vnF").value }); } });
    if (r) await B.update(P("videos/v/" + id), { folder: r.f, updatedAt: B.now() });
  }
  async function newVideo() {
    const r = await openModal(`<h2>🎬 ${esc(t("vdNew"))}</h2>
      <label class="lbl">${esc(t("vdName"))}</label><input class="field w" id="vnN" maxlength="80" placeholder="${esc(t("vdNamePh"))}">
      <label class="lbl">${esc(t("vdSrc"))}</label><input class="field w" id="vnU" placeholder="https://www.youtube.com/watch?v=… · https://vimeo.com/…">
      <div class="row" style="margin:6px 0"><span class="muted">${esc(t("or"))}</span><label class="btn small">📁 ${esc(t("vdPickFile"))}<input type="file" id="vnFile" accept="video/*" hidden></label><span class="muted" id="vnFN"></span></div>
      <label class="lbl">${esc(t("folder"))}</label>${folderSel(D.f[D.folder] ? D.folder : "")}
      <p class="msg bad" id="vnErr"></p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vnOk">${esc(t("create"))}</button></div>`,
      { onOpen: (m, done) => {
        let file = null; m.querySelector("#vnN").focus();
        m.querySelector("#vnFile").onchange = e => { file = e.target.files[0] || null; m.querySelector("#vnFN").textContent = file ? file.name : ""; if (file && !m.querySelector("#vnN").value) m.querySelector("#vnN").value = file.name.replace(/\.\w+$/, ""); };
        m.querySelector("#vnOk").onclick = () => {
          const u = m.querySelector("#vnU").value.trim(), src = file ? { type: "file", file: { name: file.name, size: file.size } } : parseSrc(u);
          if (!src) { m.querySelector("#vnErr").textContent = t(u ? "vdBadUrl" : "vdNeedSrc"); return; }
          done({ name: m.querySelector("#vnN").value.trim() || t("vdUntitled"), src, folder: m.querySelector("#vnF").value, file });
        };
      } });
    if (!r) return;
    const id = rid(), now = B.now();
    const v = normVid({ name: r.name, folder: r.folder, src: r.src, createdAt: now, updatedAt: now });
    if (r.file) await V.IDB.set(fileKey(id), r.file);
    await B.set(P("videos/v/" + id), dataOut(v)); D.v[id] = dataOut(v);
    openEd(id);
  }
  async function duplicate(id) {
    const v = await getVideo(id); if (!v) return; const nid = rid(), now = B.now();
    v.name = (v.name || "") + " (" + t("copyOf") + ")"; v.createdAt = v.updatedAt = now;
    if (v.src.type === "file") { const b = await V.IDB.get(fileKey(id)); if (b) await V.IDB.set(fileKey(nid), b); }
    await B.set(P("videos/v/" + nid), dataOut(v)); D.v[nid] = dataOut(v); if (Object.keys(v.imgs || {}).length) await B.set(P("videos/i/" + nid), v.imgs);
    toast("⧉ " + v.name); return nid;
  }
  async function delVideo(id) {
    if (!await confirmBox(t("vdDelQ", { name: D.v[id].name || "" }), t("delete"))) return;
    await B.remove(P("videos/v/" + id)); await B.remove(P("videos/i/" + id)); V.IDB.del(fileKey(id));
  }

  /* ======================= IMPORTAR / EXPORTAR ======================= */
  async function exportJSON(id) {
    const v = await getVideo(id); if (!v) return;
    const o = Object.assign({ vdm: "video", ver: 1 }, v); delete o.folder; delete o.createdAt; delete o.updatedAt;
    V.download(new Blob([JSON.stringify(o, null, 1)], { type: "application/json" }), (v.name || "video").replace(/[^\w\- áéíóúñÁÉÍÓÚÑ]+/g, "").trim() + ".json");
  }
  async function importObj(o, opts = {}) {
    if (!o || typeof o !== "object") throw new Error("json");
    if (Array.isArray(o)) o = { stops: o };
    const id = rid(), now = B.now(), v = normVid(o);
    if (!v.src.type) { const s = parseSrc(o.url || o.youtube || o.link || ""); if (s) v.src = s; }
    v.name = String(o.name || o.title || t("vdUntitled")).slice(0, 80); v.folder = D.f[D.folder] ? D.folder : ""; v.createdAt = v.updatedAt = now;
    await B.set(P("videos/v/" + id), dataOut(v)); if (Object.keys(o.imgs || {}).length) await B.set(P("videos/i/" + id), o.imgs);
    D.v[id] = dataOut(v);
    if (!opts.quiet) toast("✔ " + t("vdImported", { name: v.name }));
    return id;
  }
  function importFile() {
    const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json";
    i.onchange = async () => { const f = i.files[0]; if (!f) return; try { const id = await importObj(JSON.parse(await f.text())); openEd(id); } catch (e) { console.error(e); toast(t("vdBadJson"), true); } };
    i.click();
  }
  async function importPaste(intoEd) {
    const txt = await openModal(`<h2>📋 ${esc(t(intoEd ? "vdImpQs" : "vdImpPaste"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("vdImpPasteH"))}</p>
      <textarea class="field w" id="vpT" rows="10" style="font-family:monospace;font-size:var(--t13)"></textarea><p class="msg bad" id="vpE"></p>
      <div class="mbtns"><button class="btn small" id="vpG">🤖 ${esc(t("vdGptBtn"))}</button><span class="sp"></span><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="vpOk">${esc(t("import"))}</button></div>`,
      { wide: true, onOpen: (m, done) => { m.querySelector("#vpG").onclick = () => gptHelp(); m.querySelector("#vpOk").onclick = () => { const s = m.querySelector("#vpT").value.trim().replace(/^```(?:json)?|```$/g, ""); try { done(JSON.parse(s)); } catch (e) { m.querySelector("#vpE").textContent = t("vdBadJson"); } }; } });
    if (!txt) return;
    try {
      if (intoEd && D.ed) {                                   // añade al vídeo abierto: paradas (se juntan por segundo), antes y después
        const o = normVid(Array.isArray(txt) ? { stops: txt } : txt);
        o.stops.forEach(s => { const ex = D.ed.stops.find(x => Math.abs(x.t - s.t) < 0.3); if (ex) ex.qs.push(...s.qs); else D.ed.stops.push(s); });
        D.ed.stops.sort((a, b) => a.t - b.t); D.ed.pre.push(...o.pre); D.ed.post.push(...o.post);
        if (txt.imgs) { Object.assign(D.imgs, txt.imgs); D.imgsDirty = true; }
        save(); renderEd(); toast("✔ " + t("vdImpQsOk", { n: nQs(o) }));
      } else openEd(await importObj(txt));
    } catch (e) { console.error(e); toast(t("vdBadJson"), true); }
  }
  async function importBurro() {
    try { const r = await fetch("data/a-mi-burro.json"); const id = await importObj(await r.json()); openEd(id); }
    catch (e) { console.error(e); toast(t("vdBadJson"), true); }
  }
  function gptHelp() {
    const txt = t("vdGptPrompt");
    openModal(`<h2>🤖 ${esc(t("vdGptT"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("vdGptH"))}</p>
      <textarea class="field w" rows="14" readonly style="font-family:monospace;font-size:var(--t13)">${esc(txt)}</textarea>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("close"))}</button><button class="btn small acc" id="gpC">📋 ${esc(t("copy"))}</button></div>`,
      { wide: true, onOpen: m => { m.querySelector("#gpC").onclick = () => copyText(txt); } });
  }

  /* ======================= EDITOR ======================= */
  NAV.def("vid", { hay: id => !!D.v[id], nombre: id => (D.v[id] || {}).name || "", ids: id => { const f = v => D.f[v.folder] ? v.folder : ""; return vids().filter(v => f(v) === f(D.v[id] || {})).map(v => v.id); },
    abrir: async id => { await openEd(id, { push: false }); window.scrollTo(0, 0); }, tit: "vdNew", dup: async id => { if (D.ed && D.edId === id) await save(true); return duplicate(id); }, nuevo: () => newVideo() });
  async function openEd(id, o = {}) {
    const v = await getVideo(id); if (!v) return;
    await closeEd(true);
    D.ed = v; D.edId = id; D.imgs = v.imgs || {}; delete D.ed.imgs; D.imgsDirty = false; D.tab = v.stops.length ? "stop" : "pre"; D.si = v.stops.length ? 0 : -1; D.skipA = null; D.rate = v.cfg.speed || 100;
    if (V.MAIN() !== "vid") await window.setMainVid(); else render();
    if (o.push === false) V.navReplace(); else V.navPush();
  }
  async function closeEd(silent) {
    if (!D.ed) return; await save(true);
    if (D.run) D.run.stop(); if (D.pl) D.pl.destroy(); D.run = D.pl = null; D.ed = null; D.edId = "";
    if (V.vidTabs) V.vidTabs(); if (!silent) render();
  }
  const ED = () => D.ed;
  function edFrags() { return frags(D.ed, D.pl ? D.pl.dur() : D.ed.dur || 0); }
  /* v0.45 (fallo 43): el editor entero en el otro idioma, por el mismo segundo del vídeo */
  function otroIdioma() {
    let s = 0; try { s = D.pl ? D.pl.time() : 0; } catch (e) {} const n = $("vdName"); if (n) D.ed.name = n.value;
    if (D.run) D.run.stop(); if (D.pl) D.pl.destroy(); D.run = D.pl = null; $("pVid").innerHTML = ""; renderEd(); if (s > 0) D._ir = s;
  }
  function renderEd() {
    const el = $("pVid"), v = D.ed; if (!el || !v) return;
    const hadPl = D.pl && $("vdPl") && $("vdPl").firstChild;
    if (!hadPl) {
      el.innerHTML = `<div class="row vdtop"><button class="btn small" id="vdBack">← ${esc(t("vdTitle"))}</button>${NAV.html("vid", D.edId)}<input class="field vdtitle" id="vdName" maxlength="80" value="${esc(v.name || "")}">
          <span class="muted" id="vdSaved"></span><span class="sp"></span>
          <button class="btn small" id="vdTest">👁 ${esc(t("vdTest"))}</button><button class="btn small acc" id="vdGo">📡 ${esc(t("vdLive"))}</button><button class="btn small" id="vdMore">⋯</button></div>
        <div class="vded"><div class="vdleft">
          <div class="vdpl" id="vdPl"></div>
          <div class="vdctl"><button class="btn" id="vdM5">⏪ 5</button><button class="btn acc vdpp" id="vdPP">▶</button><button class="btn" id="vdP5">5 ⏩</button>
            <span class="vdtime" id="vdTime">0:00.0</span><span class="sp"></span>
            <label class="vdspd">⚡ <input type="range" id="vdRateR" min="25" max="200" step="1" value="${D.rate}"><input class="field num" type="number" id="vdRate" min="25" max="200" step="1" value="${D.rate}">%</label>
            ${["yt", "vimeo"].includes((v.src || {}).type) ? `<label class="vdspd" title="${esc(t("vdCcH"))}">💬 <select class="field" id="vdCc" aria-label="${esc(t("vdCc"))}">${CCOPT.map(k => `<option value="${k}"${(v.cc || "") === k ? " selected" : ""}>${esc(ccName(k))}</option>`).join("")}</select></label>` : ""}</div>
          <div class="vdmk"><button class="btn acc big" id="vdStop">📍 ${esc(t("vdStopHere"))}</button><button class="btn big" id="vdCut">✂ ${esc(t("vdCutHere"))}</button>
            <button class="btn small" id="vdA">⇤ ${esc(t("vdStartHere"))}</button><button class="btn small" id="vdB">⇥ ${esc(t("vdEndHere"))}</button><button class="btn small" id="vdSkip">⤼ ${esc(t("vdSkip"))}</button></div>
          <div class="vdbar" id="vdBar"></div><div class="vdmarks" id="vdMarks"></div>
        </div><div class="vdright" id="vdRight"></div></div>`;
      wireEdTop();
      mountEdPlayer();
    }
    renderBar(); renderRight();
  }
  async function mountEdPlayer() {
    const box = $("vdPl"); if (!box) return;
    box.innerHTML = `<p class="muted" style="padding:30px">${esc(t("loading"))}</p>`;
    try {
      const pl = await makePlayer(box, D.ed, { id: D.edId, controls: false, onFile: f => { D.ed.src.file = { name: f.name, size: f.size }; save(); } });
      if (!pl || !D.ed || $("vdPl") !== box) { if (pl) pl.destroy(); return; }
      D.pl = pl; pl.rate(D.rate / 100);
      D.run = runner(pl, D.ed, { stopsOn: false, onTick: x => { const tm = $("vdTime"); if (tm) tm.textContent = fmt(x, 1) + " / " + fmt(pl.dur()); const pp = $("vdPP"); if (pp) pp.textContent = pl.paused() ? "▶" : "⏸"; markNow(x); },
        onEnd: () => {} });
      const d = Math.round(pl.dur()); if (d && d !== D.ed.dur) { D.ed.dur = d; save(); }
      if (D.ed.trim.a) pl.seek(D.ed.trim.a); if (D._ir) { pl.seek(D._ir); D._ir = 0; }
      renderBar();
    } catch (e) { console.error(e); box.innerHTML = `<p class="msg bad" style="padding:20px">${esc(t("vdPlErr"))}</p>`; }
  }
  function wireEdTop() {
    $("vdBack").onclick = () => { closeEd(); V.navPush(); };
    $("vdName").oninput = e => { D.ed.name = e.target.value.trim() || t("vdUntitled"); save(); };
    $("vdTest").onclick = async () => { await save(true); VID.test(D.edId); };
    $("vdGo").onclick = async () => { await save(true); VID.live(D.edId, false); };
    $("vdMore").onclick = e => { e.stopPropagation(); openMenu($("vdMore"), [
      { label: "📋 " + t("vdImpQs"), run: () => importPaste(true) }, { label: "📚 " + t("vdFromLib"), run: () => fromLibrary() }, { label: "🤖 " + t("vdGptBtn"), run: () => gptHelp() },
      { label: "📝 " + t("vdTask"), run: async () => { await save(true); VID.publishTask(D.edId); } }, { label: "💾 " + t("vdHtml"), run: async () => { await save(true); VID.exportTaskHtml(D.edId); } },
      { label: "🔗 " + t("vdChangeSrc"), run: () => changeSrc() }, { label: "💾 " + t("vdExport"), run: async () => { await save(true); exportJSON(D.edId); } }]); };
    const pl = () => D.pl;
    $("vdPP").onclick = () => { if (!pl()) return; if (pl().paused()) { const x = pl().time(), b = D.ed.trim.b || pl().dur(); if (b && x >= b - 0.2) pl().seek(D.ed.trim.a || 0); pl().play(); } else pl().pause(); };
    $("vdM5").onclick = () => pl() && pl().seek(Math.max(0, pl().time() - 5));
    $("vdP5").onclick = () => pl() && pl().seek(pl().time() + 5);
    const setRate = (x, from) => { x = Math.max(25, Math.min(200, Math.round(+x || 100))); D.rate = x; if (from !== "r") $("vdRateR").value = x; if (from !== "n") $("vdRate").value = x; if (pl()) pl().rate(x / 100); };
    $("vdRateR").oninput = e => setRate(e.target.value, "r"); $("vdRate").onchange = e => setRate(e.target.value, "n");
    if ($("vdCc")) $("vdCc").onchange = e => { D.ed.cc = e.target.value; if (!D.ed.cc) delete D.ed.cc; save(); if (pl() && pl().cc) pl().cc(e.target.value); };
    const now = () => pl() ? Math.round(pl().time() * 10) / 10 : 0;
    $("vdStop").onclick = () => { if (!pl()) return; pl().pause(); const x = now(); let i = D.ed.stops.findIndex(s => Math.abs(s.t - x) < 0.3);
      if (i < 0) { D.ed.stops.push({ id: rid(), t: x, note: "", qs: [] }); D.ed.stops.sort((a, b) => a.t - b.t); i = D.ed.stops.findIndex(s => s.t === x); }
      D.tab = "stop"; D.si = i; save(); renderBar(); renderRight(); };
    $("vdCut").onclick = () => { if (!pl()) return; const x = now(); if (!D.ed.cuts.some(c => Math.abs(c - x) < 0.3)) { D.ed.cuts.push(x); D.ed.cuts.sort((a, b) => a - b); save(); renderBar(); } };
    $("vdA").onclick = () => { if (!pl()) return; D.ed.trim.a = now(); save(); renderBar(); };
    $("vdB").onclick = () => { if (!pl()) return; D.ed.trim.b = now(); pl().pause(); save(); renderBar(); };
    $("vdSkip").onclick = () => { if (!pl()) return; const x = now();
      if (D.skipA == null) { D.skipA = x; toast("⤼ " + t("vdSkipA", { t: fmt(x, 1) })); $("vdSkip").classList.add("on"); }
      else { const a = Math.min(D.skipA, x), b = Math.max(D.skipA, x); D.skipA = null; $("vdSkip").classList.remove("on"); if (b - a > 0.3) { D.ed.trim.skip.push([a, b]); save(); renderBar(); } } };
  }
  function markNow(x) { const F = edFrags(), k = fragAt(F, x); document.querySelectorAll("#vdBar [data-fr]").forEach(b => b.classList.toggle("now", +b.dataset.fr === k)); }
  function renderBar() {
    const bar = $("vdBar"), mk = $("vdMarks"), v = D.ed; if (!bar || !v) return;
    const F = edFrags();
    bar.innerHTML = F.length ? F.map((f, i) => { const st = v.stops.find(s => Math.abs(s.t - f[1]) < 0.15), n = st ? st.qs.length : 0;
      return `<div class="vdfr${st ? " q" : ""}" data-fr="${i}"><button class="vdfrb" data-frgo="${i}"><b>${i + 1}</b><small>${fmt(f[0])}–${fmt(f[1])}</small>${st ? `<span>📍${n ? " " + n + "❓" : ""}</span>` : ""}</button>
        <button class="vdrep" data-frrep="${i}" title="${esc(t("vdRepeat"))}">🔁</button><button class="vdrep" data-frslow="${i}" title="${esc(t("vdRepSlow"))}">🐢</button></div>`; }).join("")
      : `<p class="muted" style="font-size:var(--t14)">${esc(t("vdBarHelp"))}</p>`;
    const chip = (ico, txt, key, extra = "") => `<span class="vdmc${extra}">${ico} ${esc(txt)} <button data-mdel="${key}" title="${esc(t("delete"))}">✕</button></span>`;
    mk.innerHTML = [
      v.trim.a ? chip("⇤", fmt(v.trim.a, 1), "a") : "", v.trim.b ? chip("⇥", fmt(v.trim.b, 1), "b") : "",
      ...v.stops.map((s, i) => `<span class="vdmc st${D.tab === "stop" && D.si === i ? " on" : ""}" data-msel="${i}">📍 ${fmt(s.t, 1)} <small>${s.qs.length}❓</small><button data-mmv="${i}|-0.5">−</button><button data-mmv="${i}|0.5">+</button><button data-mdel="s${i}">✕</button></span>`),
      ...v.cuts.map((c, i) => chip("✂", fmt(c, 1), "c" + i)), ...v.trim.skip.map((s, i) => chip("⤼", fmt(s[0], 1) + "–" + fmt(s[1], 1), "k" + i))].join("");
    bar.querySelectorAll("[data-frgo]").forEach(b => b.onclick = () => { const f = F[+b.dataset.frgo]; if (D.pl) { D.pl.pause(); D.pl.seek(f[0]); }
      const si = v.stops.findIndex(s => Math.abs(s.t - f[1]) < 0.15); if (si >= 0) { D.tab = "stop"; D.si = si; renderRight(); renderBar(); } });
    const rep = (i, slow) => { if (!D.pl || !D.run) return; const f = F[i]; const back = D.rate / 100; D.run.repeat(f[0], f[1], null, slow ? (D.ed.cfg.slow || 75) / 100 : back, back); };
    bar.querySelectorAll("[data-frrep]").forEach(b => b.onclick = () => rep(+b.dataset.frrep));
    bar.querySelectorAll("[data-frslow]").forEach(b => b.onclick = () => rep(+b.dataset.frslow, true));
    mk.querySelectorAll("[data-msel]").forEach(b => b.onclick = e => { if (e.target.closest("button")) return; const i = +b.dataset.msel; D.tab = "stop"; D.si = i; if (D.pl) { D.pl.pause(); D.pl.seek(v.stops[i].t); } renderRight(); renderBar(); });
    mk.querySelectorAll("[data-mmv]").forEach(b => b.onclick = () => { const [i, d] = b.dataset.mmv.split("|"); const s = v.stops[+i]; s.t = Math.max(0, Math.round((s.t + +d) * 10) / 10); const keep = s; v.stops.sort((a, b) => a.t - b.t); D.si = v.stops.indexOf(keep); if (D.pl) D.pl.seek(s.t); save(); renderBar(); renderRight(); });
    mk.querySelectorAll("[data-mdel]").forEach(b => b.onclick = async () => { const k = b.dataset.mdel;
      if (k === "a") v.trim.a = 0; else if (k === "b") v.trim.b = 0;
      else if (k[0] === "s") { const s = v.stops[+k.slice(1)]; if (s.qs.length && !await confirmBox(t("vdDelStopQ", { n: s.qs.length }), t("delete"))) return; v.stops.splice(+k.slice(1), 1); if (D.si >= v.stops.length) D.si = v.stops.length - 1; if (D.si < 0 && D.tab === "stop") D.tab = "pre"; }
      else if (k[0] === "c") v.cuts.splice(+k.slice(1), 1); else if (k[0] === "k") v.trim.skip.splice(+k.slice(1), 1);
      save(); renderBar(); renderRight(); });
  }
  /* ---------- panel derecho: Antes · Parada · Después · Ajustes ---------- */
  function renderRight() {
    const box = $("vdRight"), v = D.ed; if (!box || !v) return;
    const st = D.tab === "stop" ? v.stops[D.si] : null;
    const list = D.tab === "pre" ? v.pre : D.tab === "post" ? v.post : st ? st.qs : null;
    box.innerHTML = `<div class="subtabs vdtabs"><button class="tab${D.tab === "pre" ? " on" : ""}" data-rt="pre">⏮ ${esc(t("vdPre"))} <small>${v.pre.length}</small></button>
        <button class="tab${D.tab === "stop" ? " on" : ""}" data-rt="stop">📍 ${st ? fmt(st.t, 1) : esc(t("vdStops"))} <small>${v.stops.length}</small></button>
        <button class="tab${D.tab === "post" ? " on" : ""}" data-rt="post">⏭ ${esc(t("vdPost"))} <small>${v.post.length}</small></button><button class="tab${D.tab === "cfg" ? " on" : ""}" data-rt="cfg">⚙</button></div>
      ${D.tab === "cfg" ? cfgHTML(v.cfg, "e") : D.tab === "stop" && !st ? `<p class="muted vdhint">${esc(t("vdNoStopSel"))}</p>` : `
        ${st ? `<div class="row"><b>📍 ${esc(t("vdStop"))} ${D.si + 1} · ${fmt(st.t, 1)}</b><span class="sp"></span><button class="btn small" id="vdSeek">▶ ${esc(t("vdGoThere"))}</button></div>
          <label class="lbl">📝 ${esc(t("vdNote"))}</label><textarea class="field w" id="vdNote" rows="2" maxlength="400" placeholder="${esc(t("vdNotePh"))}">${esc(st.note || "")}</textarea>` : `<p class="muted vdhint">${esc(t(D.tab === "pre" ? "vdPreH" : "vdPostH"))}</p>`}
        <div id="vdItems">${list.map((q, i) => itemCard(q, i, list.length)).join("") || `<p class="muted vdhint">${esc(t("vdNoQs"))}</p>`}</div>
        <div class="vdadd">${KINDS.map(k => `<button class="btn small" data-add="${k}">+ ${KICO[k]} ${esc(t("vdK_" + k))}</button>`).join("")}</div>`}`;
    box.querySelectorAll("[data-rt]").forEach(b => b.onclick = () => { D.tab = b.dataset.rt; if (D.tab === "stop" && D.si < 0 && v.stops.length) D.si = 0; renderRight(); renderBar(); });
    if (D.tab === "cfg") return wireCfg(box, v.cfg, () => save());
    if ($("vdSeek")) $("vdSeek").onclick = () => { if (D.pl) { D.pl.seek(Math.max(0, st.t - 3)); D.pl.play(); } };
    if ($("vdNote")) $("vdNote").oninput = e => { st.note = e.target.value; save(); };
    if (list) wireItems(box, list);
  }
  /* ---------- ajustes del vídeo (editor y pantalla previa al directo) ---------- */
  function cfgHTML(c, p) {
    const tg = (k, on) => `<button class="tgl${on ? " on" : ""}" data-c${p}="${k}">`;
    return `<div class="vdcfg">
      <div class="row">⚡ ${esc(t("vdSpeed"))}: <input class="field num" type="number" data-cn${p}="speed" min="25" max="200" step="1" value="${c.speed}">% <span class="muted" style="font-size:var(--t13)">${esc(t("vdSpeedH"))}</span></div>
      <div class="row">🐢 ${esc(t("vdSlow"))}: <input class="field num" type="number" data-cn${p}="slow" min="25" max="100" step="1" value="${c.slow}">%</div>
      <div class="row">⏱ ${esc(t("vdQtime"))}: <input class="field num" type="number" data-cn${p}="qtime" min="0" max="600" value="${c.qtime}"> s <span class="muted" style="font-size:var(--t13)">${esc(t("vdQtimeH"))}</span></div>
      <div class="row">${tg("speedBonus", c.speedBonus)}⚡ ${esc(t("vdSpeedBonus"))}</button>${tg("troll", c.troll)}😈 ${esc(t("vdTroll"))}</button></div>
      <div class="row">🚶 ${esc(t("vdPace"))}: ${["profe", "libre"].map(x => `<button class="tgl${c.pace === x ? " on" : ""}" data-cp${p}="${x}">${esc(t("vdPace_" + x))}</button>`).join("")} <span class="muted" style="font-size:var(--t13)">${esc(t("vdPaceH"))}</span></div>
      <h4>🔁 ${esc(t("vdRepT"))}</h4>
      <div class="row">${esc(t("vdReps"))}: <input class="field num" type="number" data-cn${p}="reps" min="0" max="20" value="${c.reps}"> <span class="muted" style="font-size:var(--t13)">${esc(t("vdRepsH"))}</span></div>
      <div class="row">${esc(t("vdRepPen"))}: <input class="field num" type="number" data-cn${p}="repPen" min="0" max="100" value="${c.repPen}">% <span class="muted" style="font-size:var(--t13)">${esc(t("vdRepPenH"))}</span></div>
      <div class="row">${tg("repFreeze", c.repFreeze)}🧊 ${esc(t("vdRepFreeze"))}</button></div></div>`;
  }
  function wireCfg(box, c, onChange, rerender) {
    const p = box.querySelector("[data-cne]") ? "e" : "l";
    box.querySelectorAll(`[data-cn${p}]`).forEach(i => i.onchange = () => { const k = i.getAttribute("data-cn" + p), lim = { speed: [25, 200], slow: [25, 100], qtime: [0, 600], reps: [0, 20], repPen: [0, 100] }[k];
      c[k] = Math.max(lim[0], Math.min(lim[1], Math.round(+i.value || 0))); if (k === "speed" && !c[k]) c[k] = 100; i.value = c[k]; onChange(); });
    box.querySelectorAll(`[data-c${p}]`).forEach(b => b.onclick = () => { const k = b.getAttribute("data-c" + p); c[k] = !c[k]; b.classList.toggle("on", c[k]); onChange(); });
    box.querySelectorAll(`[data-cp${p}]`).forEach(b => b.onclick = () => { c.pace = b.getAttribute("data-cp" + p); box.querySelectorAll(`[data-cp${p}]`).forEach(x => x.classList.toggle("on", x === b)); onChange(); });
  }
  /* ---------- editor de preguntas ---------- */
  const imgSrc = k => k ? (D.imgs[k] || "") : "";
  const imgBtn = (k, attr) => `<button class="vdimb${k ? " has" : ""}" ${attr} title="${esc(t("vdImg"))}">${k && imgSrc(k) ? `<img src="${imgSrc(k)}" alt="">` : "🖼"}</button>`;
  function itemCard(q, i, n) {
    const k = q.k, nm = "a" + q.id;
    let body = "";
    if (k === "pick") body = q.o.map((o, j) => `<div class="vdorow"><input type="radio" name="${nm}" data-a="${j}" ${q.a === j ? "checked" : ""} title="${esc(t("vdCorrect"))}"><input class="field" data-o="${j}" value="${esc(o)}" placeholder="${esc(t("vdOpt"))} ${j + 1}">${imgBtn(q.oimg[j], `data-oimg="${j}"`)}<button class="btn icon small" data-odel="${j}">✕</button></div>`).join("")
      + `<button class="btn small" data-oadd>+ ${esc(t("vdAddOpt"))}</button>`;
    else if (k === "write") body = `<input class="field w" data-f="a" value="${esc(q.a)}" placeholder="${esc(t("vdWriteAPh"))}"><label class="muted" style="font-size:var(--t14)"><input type="checkbox" data-fb="tm2" ${q.tm2 ? "checked" : ""}> ${esc(t("vdStrictTilde"))}</label>`;
    else if (k === "tf") body = `<div class="row"><button class="tgl${q.a ? " on" : ""}" data-tf="1">✔ ${esc(t("true"))}</button><button class="tgl${!q.a ? " on" : ""}" data-tf="0">✘ ${esc(t("false"))}</button></div>`;
    else if (k === "match") body = q.pairs.map((p, j) => `<div class="vdorow"><input class="field" data-pl="${j}" value="${esc(p.l)}"><span>↔</span><input class="field" data-pr="${j}" value="${esc(p.r)}">${imgBtn(p.ri, `data-pimg="${j}"`)}<button class="btn icon small" data-pdel="${j}">✕</button></div>`).join("") + `<button class="btn small" data-padd>+ ${esc(t("vdAddPair"))}</button>`;
    else if (k === "memory") body = q.items.map((x, j) => `<div class="vdorow"><input class="field" data-mt="${j}" value="${esc(x.t)}" placeholder="${esc(t("vdMemPh"))}">${imgBtn(x.img, `data-mimg="${j}"`)}<button class="btn icon small" data-mdl="${j}">✕</button></div>`).join("") + `<button class="btn small" data-madd>+ ${esc(t("vdAddCard"))}</button>`;
    else if (k === "order") body = `<input class="field w" data-f="a" value="${esc(q.a)}" placeholder="${esc(t("vdOrderPh"))}"><p class="muted" style="font-size:var(--t13);margin:2px 0">${esc(t("vdOrderH"))}</p>`;
    else if (k === "free") body = `<textarea class="field w" data-f="tpl" rows="2" placeholder="${esc(t("vdTplPh"))}">${esc(q.tpl || "")}</textarea><p class="muted" style="font-size:var(--t13);margin:2px 0">${esc(t("vdTplH"))}</p><label class="muted" style="font-size:var(--t14)"><input type="checkbox" data-fb="wall" ${q.wall ? "checked" : ""}> 🧱 ${esc(t("vdWall"))}</label>`;
    return `<div class="vditem" data-i="${i}"><div class="row vdih"><b>${i + 1}. ${KICO[k]} ${esc(t("vdK_" + k))}</b><span class="sp"></span>
        <label class="muted vdtm" title="${esc(t("vdOwnTimeH"))}">⏱<input class="field num" type="number" data-f="tm" min="0" max="600" value="${q.tm || ""}" placeholder="${QUICK.includes(k) ? esc(t("vdDef")) : "∞"}"></label>
        <button class="btn icon small" data-mv="-1" ${i ? "" : "disabled"}>↑</button><button class="btn icon small" data-mv="1" ${i < n - 1 ? "" : "disabled"}>↓</button><button class="btn icon small" data-dup>⧉</button><button class="btn icon small" data-del>🗑</button></div>
      <div class="vdorow">${imgBtn(q.img, "data-qimg")}<input class="field" style="flex:1" data-f="t" value="${esc(q.t || "")}" placeholder="${esc(t(k === "free" ? "vdFreePh" : "vdPromptPh"))}"></div>
      ${body}
      <details class="vdmore"${q.tip || q.exp ? " open" : ""}><summary>${esc(t("vdMoreOpts"))}</summary><input class="field w" data-f="tip" value="${esc(q.tip || "")}" placeholder="💡 ${esc(t("vdTipPh"))}"><input class="field w" data-f="exp" value="${esc(q.exp || "")}" placeholder="📖 ${esc(t("vdExpPh"))}"></details></div>`;
  }
  function newItem(k) {
    const q = { id: rid(), k, t: "" };
    if (k === "pick") Object.assign(q, { o: ["", ""], oimg: [], a: 0 }); if (k === "tf") q.a = true; if (k === "write" || k === "order") q.a = "";
    if (k === "match") q.pairs = [{ l: "", r: "" }, { l: "", r: "" }, { l: "", r: "" }]; if (k === "memory") q.items = [{ t: "" }, { t: "" }, { t: "" }];
    if (k === "free") Object.assign(q, { tpl: "", wall: true });
    return normItem(q);
  }
  function wireItems(box, list) {
    const items = box.querySelector("#vdItems"), rerender = () => { renderRight(); renderBar(); };
    box.querySelectorAll("[data-add]").forEach(b => b.onclick = () => { list.push(newItem(b.dataset.add)); save(); rerender(); const c = box.querySelectorAll(".vditem"); const last = c[c.length - 1]; if (last) { last.scrollIntoView({ block: "nearest" }); const f = last.querySelector("[data-f=t]"); f && f.focus(); } });
    if (!items) return;
    items.oninput = items.onchange = e => {
      const c = e.target.closest(".vditem"); if (!c) return; const q = list[+c.dataset.i], d = e.target.dataset;
      if (d.f) { q[d.f] = d.f === "tm" ? Math.max(0, Math.min(600, parseInt(e.target.value, 10) || 0)) : e.target.value; if (d.f === "tm" && !q.tm) delete q.tm; }
      else if (d.fb) q[d.fb] = e.target.checked;
      else if (d.a != null && e.type === "change") q.a = +d.a;
      else if (d.o != null) q.o[+d.o] = e.target.value;
      else if (d.pl != null) q.pairs[+d.pl].l = e.target.value; else if (d.pr != null) q.pairs[+d.pr].r = e.target.value;
      else if (d.mt != null) q.items[+d.mt].t = e.target.value; else return;
      save();
    };
    items.onclick = async e => {
      const b = e.target.closest("button"); if (!b) return; const c = b.closest(".vditem"); if (!c) return; const i = +c.dataset.i, q = list[i], d = b.dataset;
      if (d.mv) { const j = i + +d.mv; [list[i], list[j]] = [list[j], list[i]]; }
      else if (d.dup != null) list.splice(i + 1, 0, normItem(Object.assign(clone(q), { id: rid() })));
      else if (d.del != null) { if ((q.t || "").trim() && !await confirmBox(t("vdDelQQ"), t("delete"))) return; list.splice(i, 1); }
      else if (d.tf) q.a = d.tf === "1";
      else if (d.oadd != null) { if (q.o.length < 6) q.o.push(""); } else if (d.odel != null) { if (q.o.length > 2) { const j = +d.odel; q.o.splice(j, 1); q.oimg.splice(j, 1); if (q.a >= q.o.length || q.a === j) q.a = 0; else if (q.a > j) q.a--; } }
      else if (d.padd != null) q.pairs.push({ l: "", r: "" }); else if (d.pdel != null) { if (q.pairs.length > 2) q.pairs.splice(+d.pdel, 1); }
      else if (d.madd != null) q.items.push({ t: "" }); else if (d.mdl != null) { if (q.items.length > 2) q.items.splice(+d.mdl, 1); }
      else if (d.qimg != null || d.oimg != null || d.pimg != null || d.mimg != null) {
        const cur = d.qimg != null ? q.img : d.oimg != null ? q.oimg[+d.oimg] : d.pimg != null ? q.pairs[+d.pimg].ri : q.items[+d.mimg].img;
        const key = await pickImage(!!cur); if (key == null) return;
        if (d.qimg != null) q.img = key; else if (d.oimg != null) { while (q.oimg.length < q.o.length) q.oimg.push(""); q.oimg[+d.oimg] = key; } else if (d.pimg != null) q.pairs[+d.pimg].ri = key; else q.items[+d.mimg].img = key;
      } else return;
      save(); rerender();
    };
  }
  /* elegir imagen: de «Mis imágenes» (se copia al vídeo) o subir una nueva. Devuelve la clave, "" para quitarla o null */
  async function pickImage(canRemove) {
    const lib = Object.entries(V.imgs()).map(([id, m]) => ({ id, ...m })).sort((a, b) => ORD.cmp(a.name || "", b.name || ""));
    const r = await openModal(`<h2>🖼 ${esc(t("vdImg"))}</h2><div class="row"><input class="field" id="piQ" type="search" placeholder="${esc(t("imgSearchPh"))}" style="flex:1"><label class="btn small acc">📤 ${esc(t("uploadImgs"))}<input type="file" id="piF" accept="image/*" hidden></label>${canRemove ? `<button class="btn small" id="piX">✕ ${esc(t("vdImgRemove"))}</button>` : ""}</div>
      <div class="vdpick" id="piG">${lib.map(m => `<button class="vdpi" data-pi="${m.id}" data-n="${esc(norm(m.name || ""))}"><img data-pimg="${m.id}" alt=""><small>${esc(m.name || "")}</small></button>`).join("") || `<p class="muted">${esc(t("vdNoImgs"))}</p>`}</div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
      { wide: true, onOpen: (m, done) => {
        m.querySelectorAll("[data-pimg]").forEach(async im => { const s = await V.getImg(im.dataset.pimg); if (s) im.src = s; });
        m.querySelector("#piQ").oninput = e => { const q = norm(e.target.value); m.querySelectorAll("[data-pi]").forEach(b => b.style.display = !q || b.dataset.n.includes(q) ? "" : "none"); };
        m.querySelectorAll("[data-pi]").forEach(b => b.onclick = async () => { const s = await V.getImg(b.dataset.pi); if (s) { D.imgs[b.dataset.pi] = s; D.imgsDirty = true; done(b.dataset.pi); } });
        if (m.querySelector("#piX")) m.querySelector("#piX").onclick = () => done("");
        m.querySelector("#piF").onchange = async e => { const f = e.target.files[0]; if (!f) return; const s = await shrink(f); if (!s) return toast(t("saveError"), true); const k = "u" + rid(); D.imgs[k] = s; D.imgsDirty = true; done(k); };
      } });
    return r;
  }
  function shrink(file, max = 560) {
    return new Promise(res => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); let d = c.toDataURL("image/webp", 0.8); if (!d.startsWith("data:image/webp")) d = c.toDataURL("image/jpeg", 0.82); res(d); }; im.onerror = () => res(null); im.src = fr.result; }; fr.onerror = () => res(null); fr.readAsDataURL(file); });
  }
  async function changeSrc() {
    const r = await openModal(`<h2>🔗 ${esc(t("vdChangeSrc"))}</h2><input class="field w" id="csU" value="${esc(D.ed.src.url || "")}" placeholder="https://…"><div class="row" style="margin:6px 0"><span class="muted">${esc(t("or"))}</span><label class="btn small">📁 ${esc(t("vdPickFile"))}<input type="file" id="csF" accept="video/*" hidden></label></div>
      <p class="muted" style="font-size:var(--t13)">${esc(t("vdChangeSrcH"))}</p><p class="msg bad" id="csE"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="csOk">${esc(t("save"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#csF").onchange = e => { const f = e.target.files[0]; if (f) done({ file: f }); };
        m.querySelector("#csOk").onclick = () => { const s = parseSrc(m.querySelector("#csU").value); if (!s) { m.querySelector("#csE").textContent = t("vdBadUrl"); return; } done({ src: s }); }; } });
    if (!r) return;
    if (r.file) { await V.IDB.set(fileKey(D.edId), r.file); D.ed.src = { type: "file", file: { name: r.file.name, size: r.file.size } }; } else D.ed.src = r.src;
    await save(true); if (D.run) D.run.stop(); if (D.pl) D.pl.destroy(); D.run = D.pl = null; $("vdPl").innerHTML = ""; mountEdPlayer();
  }
  /* preguntas desde un set de la Biblioteca: imagen → palabra (elegir) o escribir la palabra */
  async function fromLibrary() {
    const rows = window.VL ? VL.setRows() : [];
    if (!rows.length) return toast(t("vdNoSets"), true);
    const r = await openModal(`<h2>📚 ${esc(t("vdFromLib"))}</h2><select class="field w" id="flS">${rows.map(s => `<option value="${s.id}">${esc((s.path ? s.path + " › " : "") + s.name)} (${s.n})</option>`).join("")}</select>
      <div class="row" style="margin:8px 0">${["pick", "write"].map((k, i) => `<label><input type="radio" name="flK" value="${k}" ${i ? "" : "checked"}> ${KICO[k]} ${esc(t("vdK_" + k))}</label>`).join(" ")}</div>
      <div class="row">${esc(t("vdFlWhere"))}: <select class="field" id="flW"><option value="cur">${esc(t("vdFlCur"))}</option><option value="pre">${esc(t("vdPre"))}</option><option value="post">${esc(t("vdPost"))}</option></select></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="flOk">${esc(t("import"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#flOk").onclick = () => done({ id: m.querySelector("#flS").value, k: m.querySelector("[name=flK]:checked").value, w: m.querySelector("#flW").value }); } });
    if (!r) return;
    const ws = await VL.wordCards([r.id]); if (!ws.length) return toast(t("vdNoSets"), true);
    const word = w => ((w.art ? w.art + " " : "") + w.es).trim(), out = [];
    for (const w of ws) {
      let img = ""; if (w.img) { const s = await V.getImg(w.img); if (s) { D.imgs[w.img] = s; D.imgsDirty = true; img = w.img; } }
      const clue = w.et || w.en || w.ru || "";
      if (r.k === "write") out.push(normItem({ k: "write", t: img ? t("vdLibWhat") : clue || word(w), img, a: word(w) + (w.art ? " | " + w.es : "") }));
      else { const others = shuffle(ws.filter(x => x !== w)).slice(0, 3).map(word), o = shuffle([word(w), ...others]); out.push(normItem({ k: "pick", t: img ? t("vdLibWhat") : clue, img, o, a: o.indexOf(word(w)) })); }
    }
    const v = D.ed, list = r.w === "pre" ? v.pre : r.w === "post" ? v.post : (D.tab === "stop" && v.stops[D.si] ? v.stops[D.si].qs : D.tab === "pre" ? v.pre : v.post);
    list.push(...out); save(); renderRight(); renderBar(); toast("✔ " + t("vdImpQsOk", { n: out.length }));
  }

  /* ======================= PREGUNTAS PARA EL ALUMNO (directo, prueba y, en 11D-2, deberes) ======================= */
  const strip = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const clean = (s, tildes) => { s = String(s || "").toLowerCase().replace(/[.,;:!¡¿?"«»()]/g, " ").replace(/\s+/g, " ").trim(); return tildes ? s : strip(s).replace(/ñ/g, "n"); };
  const alts = a => String(a || "").split("|").map(x => x.trim()).filter(Boolean);
  function gradeText(q, given) { const g = clean(given, q.tm2); return alts(q.a).some(a => clean(a, q.tm2) === g); }
  const orderWords = q => String(q.a || "").includes("/") ? String(q.a).split("/").map(x => x.trim()).filter(Boolean) : String(q.a || "").split(/\s+/).filter(Boolean);
  const qTime = (q, cfg) => q.tm > 0 ? q.tm : QUICK.includes(q.k) ? (cfg.qtime || 0) : 0;
  const img = (k, imgs, cls = "") => k && imgs[k] ? `<img class="vqimg ${cls}" src="${imgs[k]}" alt="">` : "";
  function parseTpl(tpl) { const parts = []; String(tpl || "").replace(/\{([^}]*)\}|\[([^\]]*)\]|([^{[]+)/g, (m, sel, gap, txt) => { parts.push(sel != null ? { s: sel.split("|").map(x => x.trim()) } : gap != null ? { g: gap } : { x: txt }); }); return parts; }
  /* mountItem(el, q, imgs, {onDone(r)}) → r = {ok, g (respuesta), score (0..1000 sin bonus), part}. Devuelve {stop(), reveal(r)} */
  function mountItem(el, q, imgs, o = {}) {
    let alive = true, sent = false;
    const done = r => { if (!alive || sent) return; sent = true; o.onDone && o.onDone(r); };
    const head = `<div class="vqt">${img(q.img, imgs)}${q.t ? `<div class="vqtext">${esc(q.t).replace(/_{3,}/g, '<span class="blank">____</span>')}</div>` : ""}${q.tip ? `<div class="vqtip">${esc(q.tip)}</div>` : ""}</div>`;
    const accBar = `<div class="acck">${ACC.map(c => `<button type="button" class="btn small" data-acc="${c}">${c}</button>`).join("")}</div>`;
    const wireAcc = inp => el.querySelectorAll("[data-acc]").forEach(b => b.onclick = () => { const i = inp(); if (!i) return; const p = i.selectionStart ?? i.value.length; i.value = i.value.slice(0, p) + b.dataset.acc + i.value.slice(i.selectionEnd ?? p); i.focus(); i.setSelectionRange(p + 1, p + 1); });
    const k = q.k;
    if (k === "pick" || k === "tf") {
      const opts = k === "tf" ? [{ i: 1, h: "✔ " + esc(t("true")) }, { i: 0, h: "✘ " + esc(t("false")) }] : q.o.map((x, i) => ({ i, h: (q.oimg[i] && imgs[q.oimg[i]] ? `<img src="${imgs[q.oimg[i]]}" alt="">` : "") + (x ? `<span>${esc(x)}</span>` : "") }));
      el.innerHTML = head + `<div class="vopts${q.big ? " big" : ""}${opts.some(x => /<img/.test(x.h)) ? " imgs" : ""}">${(k === "tf" ? opts : shuffle(opts)).map((x, n) => `<button class="vopt c${n % 4}" data-v="${x.i}">${x.h}</button>`).join("")}</div>`;
      el.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { if (sent) return; const g = +b.dataset.v, ok = k === "tf" ? (g === 1) === !!q.a : g === q.a;
        b.classList.add("sel"); el.querySelectorAll("[data-v]").forEach(x => x.disabled = true); done({ ok, g, score: ok ? 1000 : 0 }); });
    } else if (k === "write") {
      el.innerHTML = head + `<div class="vwrite"><input class="field" id="vqIn" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn acc" id="vqGo">✔</button></div>${accBar}`;
      const inp = () => el.querySelector("#vqIn"); wireAcc(inp); setTimeout(() => inp() && inp().focus(), 50);
      const go = () => { const g = inp().value.trim(); if (!g) return; inp().disabled = true; el.querySelector("#vqGo").disabled = true; const ok = gradeText(q, g); done({ ok, g, score: ok ? 1000 : 0 }); };
      el.querySelector("#vqGo").onclick = go; inp().onkeydown = e => e.key === "Enter" && go();
    } else if (k === "order") {
      const W = orderWords(q); let got = [];
      const draw = () => { el.innerHTML = head + `<div class="vord"><div class="vordline">${got.map((w, i) => `<button class="vchip on" data-u="${i}">${esc(w.w)}</button>`).join("") || `<span class="muted">${esc(t("vdOrderTap"))}</span>`}</div>
        <div class="vordbank">${bank.map((w, i) => `<button class="vchip" data-b="${i}" ${w.used ? "disabled" : ""}>${esc(w.w)}</button>`).join("")}</div><button class="btn acc" id="vqGo" ${got.length === W.length ? "" : "disabled"}>✔</button></div>`;
        el.querySelectorAll("[data-b]").forEach(b => b.onclick = () => { if (sent) return; const w = bank[+b.dataset.b]; w.used = true; got.push(w); draw(); });
        el.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { if (sent) return; const w = got.splice(+b.dataset.u, 1)[0]; w.used = false; draw(); });
        el.querySelector("#vqGo").onclick = () => { const g = got.map(w => w.w).join(" "), ok = clean(g, true) === clean(W.join(" "), true); el.querySelectorAll("button").forEach(x => x.disabled = true); done({ ok, g, score: ok ? 1000 : 0 }); }; };
      let bank = shuffle(W.map(w => ({ w, used: false }))); if (W.length > 1 && bank.every((x, i) => x.w === W[i])) bank.reverse(); draw();
    } else if (k === "match") {
      const L = shuffle(q.pairs.map((p, i) => ({ i, h: esc(p.l) }))), R = shuffle(q.pairs.map((p, i) => ({ i, h: (p.ri && imgs[p.ri] ? `<img src="${imgs[p.ri]}" alt="">` : "") + (p.r ? `<span>${esc(p.r)}</span>` : "") })));
      el.innerHTML = head + `<div class="vmatch"><div class="vmcol">${L.map(x => `<button class="vmi" data-s="L" data-id="${x.i}">${x.h}</button>`).join("")}</div><div class="vmcol">${R.map(x => `<button class="vmi" data-s="R" data-id="${x.i}">${x.h}</button>`).join("")}</div></div>`;
      let sel = null, got = 0, bad = 0;
      el.querySelectorAll(".vmi").forEach(b => b.onclick = () => { if (sent || b.classList.contains("done")) return;
        if (!sel || sel.dataset.s === b.dataset.s) { if (sel) sel.classList.remove("sel"); sel = b; b.classList.add("sel"); return; }
        if (sel.dataset.id === b.dataset.id) { sel.classList.remove("sel"); sel.classList.add("done"); b.classList.add("done"); got++; sel = null; if (o.onPart) o.onPart(got / q.pairs.length);
          if (got === q.pairs.length) done({ ok: bad === 0, g: { bad }, score: Math.max(200, 1000 - bad * 100), part: 1 }); }
        else { [sel, b].forEach(x => { x.classList.remove("bad"); void x.offsetWidth; x.classList.add("bad"); }); sel.classList.remove("sel"); sel = null; bad++; } });
    } else if (k === "memory") {
      const cards = shuffle([...q.items, ...q.items].map((x, i) => ({ id: q.items.indexOf(x), h: x.img && imgs[x.img] ? `<img src="${imgs[x.img]}" alt="">` : esc(x.t) })));
      el.innerHTML = head + `<div class="vmem">${cards.map((c, i) => `<button class="vmc" data-c="${i}"><span class="b">?</span><span class="f">${c.h}</span></button>`).join("")}</div><div class="muted" id="vmInfo"></div>`;
      let open = [], got = 0, flips = 0, lock = false;
      el.querySelectorAll(".vmc").forEach(b => b.onclick = () => { if (sent || lock || b.classList.contains("up") || b.classList.contains("got")) return;
        b.classList.add("up"); open.push(b);
        if (open.length === 2) { flips++; lock = true; const [x, y] = open;
          if (cards[+x.dataset.c].id === cards[+y.dataset.c].id) { x.classList.add("got"); y.classList.add("got"); open = []; lock = false; got++; if (o.onPart) o.onPart(got / q.items.length);
            if (got === q.items.length) done({ ok: true, g: { flips }, score: Math.max(200, 1000 - Math.max(0, flips - q.items.length) * 50), part: 1 }); }
          else setTimeout(() => { x.classList.remove("up"); y.classList.remove("up"); open = []; lock = false; }, 800); } });
    } else if (k === "free") {
      const parts = parseTpl(q.tpl);
      el.innerHTML = head + `<div class="vfree">${parts.length ? parts.map((p, i) => p.s ? `<select class="field" data-p="${i}">${p.s.map(x => `<option>${esc(x)}</option>`).join("")}</select>` : p.g != null ? `<input class="field" data-p="${i}" maxlength="60" placeholder="${esc(p.g || "…")}">` : `<span>${esc(p.x)}</span>`).join("")
        : `<textarea class="field w" data-p="0" rows="3" maxlength="300"></textarea>`}</div>${accBar}<button class="btn acc" id="vqGo">📤 ${esc(t(q.wall ? "vdSendWall" : "send"))}</button>`;
      let last = null; el.querySelectorAll("input[data-p],textarea[data-p]").forEach(i => i.onfocus = () => last = i); wireAcc(() => last || el.querySelector("input[data-p],textarea[data-p]"));
      el.querySelector("#vqGo").onclick = () => {
        const txt = parts.length ? parts.map((p, i) => p.x != null ? p.x : el.querySelector(`[data-p="${i}"]`).value.trim()).join("") : el.querySelector("[data-p]").value.trim();
        if (parts.some((p, i) => p.g != null && !el.querySelector(`[data-p="${i}"]`).value.trim()) || !txt.trim()) return toast(t("vdFillGaps"), true);
        el.querySelectorAll("input,select,textarea,button").forEach(x => x.disabled = true); done({ ok: true, g: txt.replace(/\s+/g, " ").trim(), score: 500, free: true });
      };
    }
    return { stop: () => { alive = false; } };
  }
  /* solución en texto (pantalla del profesor y verdicto del alumno) */
  function solution(q, imgs) {
    if (q.k === "pick") return (q.oimg[q.a] && imgs && imgs[q.oimg[q.a]] ? `<img class="vsolimg" src="${imgs[q.oimg[q.a]]}" alt=""> ` : "") + esc(q.o[q.a] || "");
    if (q.k === "tf") return esc(t(q.a ? "true" : "false"));
    if (q.k === "write") return esc(alts(q.a).join(" · "));
    if (q.k === "order") return esc(orderWords(q).join(" "));
    if (q.k === "match") return q.pairs.map(p => `${esc(p.l)} ↔ ${esc(p.r)}`).join("<br>");
    return "";
  }

  const VID = {
    teacherOn, teacherOff, render, openEd, closeEd, leave: () => closeEd(true), editing: () => !!D.ed, navState: () => D.ed ? { ed: D.edId } : null,
    applyNav: async st => { if (st && st.ed) { if (D.edId !== st.ed) await openEd(st.ed); } else if (D.ed) await closeEd(); else render(); },
    relang: () => { if (V.MAIN() === "vid") { if (D.ed) otroIdioma(); else render(); } },
    /* piezas para js/video-live.js */
    _: { D, normVid, getVideo, makePlayer, runner, frags, fragAt, fragEnding, mountItem, solution, qTime, cfgHTML, wireCfg, fmt, arr, clone, shuffle, KICO, QUICK, CFG0, img, parseSrc, nQs }
  };
  return VID;
};
