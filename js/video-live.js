/* VD Manager · Vídeos en directo (Fase 11D-1). Se arranca después de video.js: VDVideoLive(VDM, VID).

   Sala: rooms/{pin}/game = {id, gm:"video", mod:"video", st:"play"|"end", at, title, vid (sin imágenes), cfg,
                            ph:{p:"wait"|"pre"|"video"|"note"|"q"|"rev"|"free"|"wall"|"rank", n, list:"pre"|"stop"|"post", si, qi,
                                openAt, closeAt, pz (ms congelados), pausedAt, rep}}
         rooms/{pin}/vimg      imágenes del vídeo
   El alumno escribe: ans/{uid}/{idPregunta} {ok, g, p, ms} · sc/{uid} {s, c, w} · live/prog/{uid} {list, i, n} · live/wall/{uid}/{idPregunta} {txt, at}
   El profesor manda los troleos a fx/{uid}/{id}.
   - El vídeo solo se ve en la pantalla del profesor; los móviles contestan.
   - 🔁 congela el reloj de la pregunta (que sigue abierta); el alumno puede contestar mientras se repite.
   - El ritmo de «Antes» y «Después» puede ser del profesor (pregunta a pregunta) o libre (cada uno a su ritmo). */
window.VDVideoLive = function (V, VID) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, show, rid, LSget, LSset } = V;
  const X = VID._, { fmt, clone, arr, shuffle } = X;
  const TP = p => `teachers/${V.user.uid}/${p}`;
  const JAMS = { terremoto: "🌋", apagon: "🌑", gigante: "🔍", diminuto: "🐜", espejo: "🪞", nieve: "📺" };
  const H = { vid: null, id: "", cfg: null, pin: "", solo: false, pl: null, run: null, iv: null, ph: null, room: null, seq: 0, reps: {}, mount: null, soloRes: null, rate: 100, quick: false };

  /* ======================= PROFESOR: PREPARAR ======================= */
  async function live(id, quick) {
    const v = await X.getVideo(id); if (!v) return;
    const def = window.PREFS ? PREFS.def("video") : null;
    H.vid = v; H.id = id; H.cfg = Object.assign({}, X.CFG0, v.cfg, quick && def ? def : {}); H.solo = false; H.quick = !!quick;
    if (quick) return launch();
    show("sVid"); renderSetup();
  }
  function renderSetup() {
    const el = $("vhBody"), v = H.vid, gs = V.groups(), lastG = LSget("vdmGroup", "");
    $("vhTop").innerHTML = `<button class="btn small" id="vhBack">← ${esc(t("backPanel"))}</button><b class="vhtitle">🎬 ${esc(v.name)}</b>`;
    $("vhBack").onclick = () => leaveHost();
    const rp = V.roomPin();
    el.innerHTML = `<div class="card vhsetup"><h2>📡 ${esc(t("vdLiveT"))}</h2>
      <p class="muted">${esc(t("vdMeta", { s: v.stops.length, q: X.nQs(v) }))}${v.src.type === "file" ? " · " + esc(t("vdLocalNote")) : ""}</p>
      ${window.PREFS ? PREFS.barHTML("video") : ""}
      <div id="vhCfg">${X.cfgHTML(H.cfg, "l")}</div>
      ${rp ? `<p class="msg ok">📡 ${esc(t("vdRoomOpen", { pin: V.fmtPin(rp) }))}</p>` : gs.length ? `<label class="lbl">${esc(t("vdGroup"))}</label><select class="field" id="vhGroup"><option value="">—</option>${gs.map(g => `<option value="${g.id}"${g.id === lastG ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select>` : ""}
      <p class="msg bad" id="vhErr"></p>
      <div class="row"><button class="btn" id="vhTest">👁 ${esc(t("vdTest"))}</button><span class="sp"></span><button class="btn acc" id="vhGo" style="font-size:var(--t18)">📡 ${esc(t("vdOpenRoom"))}</button></div></div>`;
    X.wireCfg($("vhCfg"), H.cfg, () => {});
    if (window.PREFS) PREFS.wireBar(el, "video", () => clone(H.cfg), c => { Object.assign(H.cfg, c); $("vhCfg").innerHTML = X.cfgHTML(H.cfg, "l"); X.wireCfg($("vhCfg"), H.cfg, () => {}); });
    $("vhTest").onclick = () => test(H.id, H.cfg);
    $("vhGo").onclick = async () => { $("vhGo").disabled = true; try { await launch($("vhGroup") ? $("vhGroup").value : undefined); } catch (e) { console.error(e); $("vhErr").textContent = t("gameFail"); } const b = $("vhGo"); if (b) b.disabled = false; };
  }
  async function launch(gid) {
    let pin = V.roomPin();
    if (!pin) { pin = await V.openRoom(gid !== undefined ? gid : LSget("vdmGroup", "")); if (!pin) return; }
    const r = V.room() || await B.get("rooms/" + pin);
    if (r && r.game && r.game.st !== "end" && !await confirmBox(t("vdReplaceGame"), t("vdOpenRoom"))) return;
    const v = H.vid, vd = clone(v); delete vd.imgs; delete vd.folder; delete vd.createdAt; delete vd.updatedAt;
    H.pin = pin; H.seq = 0; H.reps = {}; H.solo = false; H.rate = H.cfg.speed || 100;
    const game = { id: rid(), gm: "video", mod: "video", st: "play", at: B.now(), title: v.name, vid: vd, cfg: H.cfg, ph: { p: "wait", n: 0 } };
    await B.update("rooms/" + pin, { game, vimg: v.imgs || {}, sc: null, ans: null, live: null, fx: null });
    H.ph = game.ph; showHost();
  }
  function test(id, cfg) {
    X.getVideo(id).then(v => { if (!v) return; H.vid = v; H.id = id; H.cfg = Object.assign({}, X.CFG0, v.cfg, cfg || {}); H.solo = true; H.pin = ""; H.seq = 0; H.reps = {}; H.rate = H.cfg.speed || 100; H.ph = { p: "wait", n: 0 }; showHost(); });
  }

  /* ======================= PROFESOR: PANTALLA EN DIRECTO ======================= */
  const G = () => H.solo ? { st: "play", ph: H.ph } : (H.room && H.room.game && H.room.game.gm === "video" ? H.room.game : null);
  const players = () => H.solo ? [] : Object.entries((H.room && H.room.players) || {}).filter(([, p]) => p && p.name && !p.rej && !((H.room.kicked || {})[p.uid])).map(([uid, p]) => ({ uid, ...p }));
  const listOf = (l, si) => l === "pre" ? H.vid.pre : l === "post" ? H.vid.post : (H.vid.stops[si] || {}).qs || [];
  const curQ = ph => ph && ph.list ? listOf(ph.list, ph.si)[ph.qi] : null;
  async function showHost() {
    show("sVid");
    $("vhBody").innerHTML = `<div class="vhmain"><div class="vhvid"><div class="vhpl" id="vhPl"></div>
        <div class="vhctl"><button class="btn" id="vhRep">🔁 ${esc(t("vdRepeat"))}</button><button class="btn" id="vhSlow">🐢</button><button class="btn" id="vhPP">⏯</button>
          <span class="sp"></span><label class="vdspd">⚡ <input class="field num" type="number" id="vhRate" min="25" max="200" step="1" value="${H.rate}">%</label><span class="vdtime" id="vhTime"></span></div></div>
      <div class="vhside" id="vhSide"></div></div>`;
    topBar();
    if (H.run) H.run.stop(); if (H.pl) H.pl.destroy(); H.run = H.pl = null;
    try {
      H.pl = await X.makePlayer($("vhPl"), H.vid, { id: H.id, controls: false, cc: "" });          // 3A (E6): en la sala, subtítulos siempre apagados y sin 💬 (las tareas de vídeo siguen con su cc)
      if (!H.pl) return;
      H.pl.rate(H.rate / 100); if (H.vid.trim.a) H.pl.seek(H.vid.trim.a);
      H.run = X.runner(H.pl, H.vid, { onStop, onEnd, onTick: x => { const tm = $("vhTime"); if (tm) tm.textContent = fmt(x) + " / " + fmt(H.vid.trim.b || H.pl.dur()); } });
      const ph = G() && G().ph; if (ph && ph.p !== "wait" && ph.list === "stop" && H.vid.stops[ph.si]) { H.pl.seek(H.vid.stops[ph.si].t); H.run.sync(H.vid.stops[ph.si].t); }
      if (ph && ph.p === "wait" && !H.solo) loopOn();
    } catch (e) { console.error(e); $("vhPl").innerHTML = `<p class="msg bad">${esc(t("vdPlErr"))}</p>`; }
    $("vhRep").onclick = () => repeat(false); $("vhSlow").onclick = () => repeat(true);
    $("vhPP").onclick = () => { if (!H.pl) return; const ph = G() && G().ph; if (H.pl.paused()) { if (ph && ph.p === "video") H.pl.play(); else if (H.run && H.run.rep) H.pl.play(); } else H.pl.pause(); };
    $("vhRate").onchange = e => { const x = Math.max(25, Math.min(200, Math.round(+e.target.value || 100))); e.target.value = x; H.rate = x; if (H.pl) H.pl.rate(x / 100); };
    clearInterval(H.iv); H.iv = setInterval(tick, 250);
    side();
  }
  function topBar() {
    const np = players().length;
    $("vhTop").innerHTML = `<button class="btn small" id="vhBack">← ${esc(t("backPanel"))}</button><b class="vhtitle">🎬 ${esc(H.vid.name)}${H.solo ? " · 👁 " + esc(t("vdTest")) : ""}</b>
      ${H.solo ? "" : `<span class="vhpin">${esc(t("roomCode"))} <b>${V.fmtPin(H.pin)}</b></span><span>👥 ${np}</span>`}<span class="sp"></span>
      ${H.cfg.troll && !H.solo ? `<button class="btn small" id="vhTroll">😈</button>` : ""}${H.solo ? "" : `<button class="btn small" id="vhRank">🏆</button><button class="btn small" id="vhWallB">🧱</button>`}<button class="btn small" id="vhEnd">✕ ${esc(t("vdEnd"))}</button>`;
    $("vhBack").onclick = () => leaveHost();
    $("vhEnd").onclick = () => endGame();
    if ($("vhTroll")) $("vhTroll").onclick = e => { e.stopPropagation(); trollMenu($("vhTroll")); };
    if ($("vhRank")) $("vhRank").onclick = () => rankModal();
    if ($("vhWallB")) $("vhWallB").onclick = () => wallModal();
  }
  function leaveHost() { H.loop = false; clearInterval(H.iv); if (H.run) H.run.stop(); if (H.pl) H.pl.destroy(); H.run = H.pl = null; if (H.mount) H.mount.stop(); V.backToDash(); }
  async function setPh(ph) {
    H.ph = ph;
    if (!H.solo && H.pin) await B.update(`rooms/${H.pin}/game`, { ph });
    side();
  }
  /* ---------- desarrollo de la partida ---------- */
  /* 3A (E6, §2.42.14): sala de espera = el vídeo en bucle, seguido (sin paradas) y sin subtítulos; al empezar, vuelve al inicio y para en cada pregunta */
  function loopOn() { if (!H.pl || !H.run) return; H.loop = true; H.run.stopsOn = false; H.pl.play(); }
  function loopOff() { if (!H.loop) return; H.loop = false; if (H.pl && H.run) { H.pl.pause(); const a = H.vid.trim.a || 0; H.pl.seek(a); H.run.sync(a); H.run.stopsOn = true; H.run.endDone = false; } }
  function start() { loopOff(); goList("pre", 0); }
  function goList(list, i) {
    const L = listOf(list);
    if (!L.length || i >= L.length) return list === "pre" ? goVideo() : goEnd();
    if (H.cfg.pace === "libre" && !H.solo) return setPh({ p: "free", list, n: ++H.seq, at: B.now() });
    openQ(list, -1, i);
  }
  function openQ(list, si, qi) {
    const q = listOf(list, si)[qi]; if (!q) return afterQ({ list, si, qi });
    const tm = X.qTime(q, H.cfg), now = B.now();
    setPh({ p: "q", list, si, qi, n: ++H.seq, openAt: now, closeAt: tm ? now + tm * 1000 : 0, pz: 0, pausedAt: 0, rep: false });
  }
  function goVideo() {
    setPh({ p: "video", n: ++H.seq, list: "", si: -1 });
    if (H.pl) { const x = H.pl.time(), b = H.vid.trim.b || H.pl.dur(); if (b && x >= b - 0.3) { H.pl.seek(H.vid.trim.a || 0); H.run.sync(H.vid.trim.a || 0); } H.pl.play(); }
  }
  function onStop(s, si) {
    const ph = G() && G().ph; if (!ph || ph.p !== "video") return;
    if (s.note) return setPh({ p: "note", list: "stop", si, qi: -1, n: ++H.seq });
    if (s.qs.length) return openQ("stop", si, 0);
    H.pl.play();
  }
  function onEnd() { const ph = G() && G().ph; if (H.loop && ph && ph.p === "wait") { const a = H.vid.trim.a || 0; H.pl.seek(a); H.run.sync(a); setTimeout(() => { if (H.loop && H.pl) { H.run.endDone = false; H.pl.play(); } }, 150); return; }
    if (ph && ph.p === "video") goList("post", 0); }
  function afterQ(ph) {
    if (ph.list === "pre") return goList("pre", ph.qi + 1);
    if (ph.list === "post") return goList("post", ph.qi + 1);
    const st = H.vid.stops[ph.si]; if (st && ph.qi + 1 < st.qs.length) return openQ("stop", ph.si, ph.qi + 1);
    goVideo();
  }
  function goEnd() {
    const wallQs = [...H.vid.pre, ...H.vid.post, ...H.vid.stops.flatMap(s => s.qs)].some(q => q.k === "free" && q.wall);
    if (wallQs && !H.solo) return setPh({ p: "wall", n: ++H.seq });
    setPh({ p: "rank", fin: true, n: ++H.seq });
  }
  function reveal() { const ph = Object.assign({}, H.ph); if (ph.p !== "q") return; if (ph.pausedAt) { ph.pz = (ph.pz || 0) + B.now() - ph.pausedAt; ph.pausedAt = 0; } ph.p = "rev"; setPh(ph); }
  /* reloj del profesor */
  function tick() {
    const g = G(); if (!g) { if (!H.solo && H.pin && !V.roomPin()) leaveHost(); return; }
    const ph = g.ph || {};
    if (ph.p === "q" && !H.solo) {
      const q = curQ(ph), pl = players(), ans = (H.room && H.room.ans) || {};
      const nAns = pl.filter(p => ans[p.uid] && ans[p.uid][q.id]).length;
      const left = ph.closeAt ? ph.closeAt + (ph.pz || 0) - (ph.pausedAt || B.now()) : 1;
      if ((pl.length && nAns >= pl.length) || left <= 0) return reveal();
      const c = $("vhCount"); if (c) c.textContent = `${nAns}/${pl.length}`;
    }
    if (ph.p === "q" && H.solo && ph.closeAt && ph.closeAt + (ph.pz || 0) - (ph.pausedAt || B.now()) <= 0 && !H.soloRes) { H.soloRes = { ok: false, late: true }; reveal(); }
    const tb = $("vhTimer"); if (tb) tb.innerHTML = timerHTML(ph);
  }
  const timerHTML = ph => { if (!ph.closeAt) return ph.p === "q" ? "⏱ ∞" : ""; const left = Math.max(0, ph.closeAt + (ph.pz || 0) - (ph.pausedAt || B.now())), tot = ph.closeAt - ph.openAt;
    return `<div class="vtbar${ph.pausedAt ? " frz" : ""}"><i style="width:${Math.min(100, 100 * left / tot)}%"></i></div><b>${ph.pausedAt ? "🧊 " : ""}${Math.ceil(left / 1000)} s</b>`; };
  /* ---------- 🔁 repetir ---------- */
  function repeat(slow) {
    const g = G(); if (!g || !H.pl || !H.run) return; const ph = g.ph || {};
    if (H.run.rep) { H.run.cancelRep(); return; }
    const F = X.frags(H.vid, H.pl.dur()); if (!F.length) return;
    let f;
    if (ph.p === "video") f = F[X.fragAt(F, H.pl.time())];
    else if (ph.list === "stop" && H.vid.stops[ph.si]) f = F[X.fragEnding(F, H.vid.stops[ph.si].t)];
    else return toast(t("vdNoRepHere"), true);
    const wasPlaying = ph.p === "video", back = H.rate / 100, key = ph.p === "q" || ph.p === "rev" ? curQ(ph).id : "v" + (ph.si ?? "");
    H.reps[key] = (H.reps[key] || 0) + 1;
    if (ph.p === "q" && ph.closeAt && !ph.pausedAt) setPh(Object.assign({}, ph, { pausedAt: B.now(), rep: true }));
    else if (ph.p === "q") setPh(Object.assign({}, ph, { rep: true }));
    $("vhRep").textContent = "⏹ " + t("vdRepStop");
    H.run.repeat(f[0], f[1], () => {
      const p2 = Object.assign({}, G().ph);
      if (p2.p === "q") { if (p2.pausedAt) { p2.pz = (p2.pz || 0) + B.now() - p2.pausedAt; p2.pausedAt = 0; } p2.rep = false; setPh(p2); }
      $("vhRep").textContent = "🔁 " + t("vdRepeat");
      if (wasPlaying && G().ph.p === "video") H.pl.play();
    }, slow ? (H.cfg.slow || 75) / 100 : back, back);
  }
  /* ---------- panel lateral según la fase ---------- */
  /* 14D·b2: con el QR ampliado y esperando a los alumnos, la columna de la derecha ocupa todo el ancho (el vídeo sigue cargado, fuera de la vista) */
  function qrWide() { const m = document.querySelector("#vhBody .vhmain"); if (!m) return; const g = G(), w = !!(g && (g.ph || {}).p === "wait" && !H.solo && V.qrIsBig()); m.classList.toggle("qrbig", w); }
  document.addEventListener("vdm:qrbig", () => qrWide());
  function side() {
    const el = $("vhSide"); if (!el) return; const g = G(); if (!g) return;
    const ph = g.ph || {}, pl = players();
    if (H.mount && ph.p !== "q") { H.mount.stop(); H.mount = null; }
    if (H.loop && ph.p !== "wait") loopOff();                                         // 3A: fuera de la sala de espera, se acaba el bucle
    topBar(); qrWide();
    const btn = (id, txt, acc) => `<button class="btn${acc ? " acc" : ""} big" id="${id}">${txt}</button>`;
    if (ph.p === "wait") {
      /* 14D·b2: QR integrado (pequeño junto al PIN; ⤢ la columna ocupa todo el ancho mientras se espera, con la lista y ▶ Empezar) */
      const list = `<div class="row"><b>${esc(t("roomCount", { n: pl.length }))}</b></div><div class="vhpls">${V.lobbyOrder(pl).map(p => `<span class="vhp${V.lobbyNew(p)}">${V.avImg(p.av)} ${esc(p.name)}</span>`).join("") || `<span class="muted">${esc(t("vdNoPlayers"))}</span>`}</div>
        <p class="muted" style="font-size:var(--t13)">🔁 ${esc(t("vlLoopH"))}</p><div class="rstart">${btn("vhStart", "▶ " + esc(t("vdStart")), true)}</div>`;
      el.innerHTML = H.solo ? `<p>${esc(t("vdTestH"))}</p>${btn("vhStart", "▶ " + esc(t("vdStart")), true)}` : V.roomLobby(H.pin, list);
      qrWide();
      $("vhStart").onclick = start;
    } else if (ph.p === "video") {
      el.innerHTML = `<div class="vhphase">▶ ${esc(t("vdWatching"))}</div><p class="muted">${esc(t("vdWatchingH"))}</p>${btn("vhSkipEnd", "⏭ " + esc(t("vdToPost")))}`;
      $("vhSkipEnd").onclick = () => { if (H.pl) H.pl.pause(); goList("post", 0); };
    } else if (ph.p === "note") {
      const s = H.vid.stops[ph.si];
      el.innerHTML = `<div class="vhnote">📝 ${esc(s.note)}</div>${btn("vhNext", (s.qs.length ? "❓ " + esc(t("vdToQs")) : "▶ " + esc(t("vdContinue"))), true)}`;
      $("vhNext").onclick = () => s.qs.length ? openQ("stop", ph.si, 0) : goVideo();
    } else if (ph.p === "q" || ph.p === "rev") {
      const q = curQ(ph), rev = ph.p === "rev", ans = (H.room && H.room.ans) || {};
      const A = pl.map(p => (ans[p.uid] || {})[q.id]).filter(Boolean), nOk = A.filter(a => a.ok).length;
      const pos = ph.list === "stop" ? `📍 ${ph.si + 1} · ${ph.qi + 1}/${H.vid.stops[ph.si].qs.length}` : `${esc(t(ph.list === "pre" ? "vdPre" : "vdPost"))} · ${ph.qi + 1}/${listOf(ph.list).length}`;
      let stats = "";
      if (rev && !H.solo) {
        if (q.k === "pick" || q.k === "tf") { const opts = q.k === "tf" ? [1, 0] : q.o.map((_, i) => i), n = A.length || 1;
          stats = `<div class="vhst">${opts.map(i => { const c = A.filter(a => a.g === i).length, good = q.k === "tf" ? (i === 1) === !!q.a : i === q.a;
            return `<div class="vhsr${good ? " good" : ""}"><span>${q.k === "tf" ? (i ? "✔ " + esc(t("true")) : "✘ " + esc(t("false"))) : esc(q.o[i] || "🖼")}</span><i style="width:${100 * c / n}%"></i><b>${c}</b></div>`; }).join("")}</div>`; }
        else if (q.k === "free") stats = `<div class="vhwall">${pl.map(p => ({ p, a: (ans[p.uid] || {})[q.id] })).filter(x => x.a).map(x => `<div><b>${esc(x.p.name)}</b> ${esc(x.a.g)}</div>`).join("")}</div>`;
        else stats = `<div class="vhst">${A.filter(a => !a.ok).slice(0, 8).map(a => `<div class="vhsr bad"><span>${esc(typeof a.g === "string" ? a.g : "")}</span></div>`).join("")}</div>`;
      }
      const keepQ = H.solo && !rev && H.mount && H.mount.n === ph.n ? $("vhQ") : null;      // la prueba: no se rehace la pregunta que se está contestando
      el.innerHTML = `<div class="row"><span class="muted">${pos}</span><span class="sp"></span><span id="vhTimer">${timerHTML(ph)}</span>${H.solo ? "" : ` · ✍ <b id="vhCount">${A.length}/${pl.length}</b>`}${H.reps[q.id] ? ` · 🔁 ${H.reps[q.id]}` : ""}</div>
        <div class="vhq" id="vhQ"></div>
        ${rev ? `<div class="vhsol">${q.k === "free" ? "" : `✔ ${X.solution(q, H.vid.imgs)}`}${q.exp ? `<div class="muted">📖 ${esc(q.exp)}</div>` : ""}${H.solo ? "" : `<div class="vhpct">${A.length ? Math.round(100 * nOk / A.length) : 0}% ✔ (${nOk}/${A.length})</div>`}</div>${stats}` : ""}
        <div class="row">${rev ? btn("vhNext", "▶ " + esc(t("next")), true) : `${ph.closeAt ? `<button class="btn" id="vhPlus">+5 s</button>` : ""}${btn("vhClose", "⏹ " + esc(t("vdCloseQ")))}`}</div>`;
      /* la pregunta grande para la pizarra (y para contestar en la prueba) */
      if (keepQ) $("vhQ").replaceWith(keepQ);
      const box = $("vhQ");
      if (H.solo && !rev) { if (!H.mount || H.mount.n !== ph.n) { H.soloRes = null; H.mount = X.mountItem(box, q, H.vid.imgs, { onDone: r => { H.soloRes = r; reveal(); } }); H.mount.n = ph.n; } }
      else boardQ(box, q, rev);
      if (H.solo && rev && H.soloRes) box.insertAdjacentHTML("afterbegin", `<div class="vverd ${H.soloRes.ok ? "ok" : "ko"}">${H.soloRes.ok ? "✔" : H.soloRes.late ? "⏰" : "✘"}</div>`);
      if ($("vhNext")) $("vhNext").onclick = () => { if (H.mount) { H.mount.stop(); H.mount = null; } afterQ(ph); };
      if ($("vhClose")) $("vhClose").onclick = () => reveal();
      if ($("vhPlus")) $("vhPlus").onclick = () => setPh(Object.assign({}, G().ph, { closeAt: G().ph.closeAt + 5000 }));
    } else if (ph.p === "free") {
      const L = listOf(ph.list), prog = ((H.room && H.room.live) || {}).prog || {};
      el.innerHTML = `<div class="vhphase">🚶 ${esc(t(ph.list === "pre" ? "vdPre" : "vdPost"))} · ${esc(t("vdPace_libre"))}</div>
        <div class="vhprog">${pl.map(p => { const pr = prog[p.uid]; const d = pr && pr.list === ph.list ? pr.i : 0; return `<div>${V.avImg(p.av)} ${esc(p.name)} <i style="--w:${100 * d / L.length}%"></i> <b>${d}/${L.length}</b></div>`; }).join("") || `<span class="muted">${esc(t("vdNoPlayers"))}</span>`}</div>
        ${btn("vhNext", (ph.list === "pre" ? "▶ " + esc(t("vdToVideo")) : "🏁 " + esc(t("vdFinish"))), true)}`;
      $("vhNext").onclick = () => ph.list === "pre" ? goVideo() : goEnd();
    } else if (ph.p === "wall") {
      el.innerHTML = `<div class="vhphase">🧱 ${esc(t("vdWallT"))}</div><div class="vhwall big">${wallHTML()}</div>${btn("vhNext", "🏆 " + esc(t("vdToRank")), true)}`;
      $("vhNext").onclick = () => setPh({ p: "rank", fin: true, n: ++H.seq });
    } else if (ph.p === "rank") {
      el.innerHTML = `<div class="vhphase">🏆 ${esc(t(ph.fin ? "vdPodium" : "vdRanking"))}</div>${rankHTML(ph.fin)}${ph.fin ? btn("vhFin", "🏁 " + esc(t("vdEnd")), true) : btn("vhBackPh", "▶ " + esc(t("vdContinue")), true)}`;
      if ($("vhFin")) $("vhFin").onclick = () => endGame(true);
      if ($("vhBackPh")) $("vhBackPh").onclick = () => setPh(Object.assign({}, ph.prev, { n: ++H.seq }));
      if (ph.fin) confetti();
    }
  }
  /* la pregunta tal y como la ven en la pizarra (sin interacción) */
  function boardQ(box, q, rev) {
    const imgs = H.vid.imgs || {}, im = k => k && imgs[k] ? `<img src="${imgs[k]}" alt="">` : "";
    let h = `<div class="vqt">${X.img(q.img, imgs)}${q.t ? `<div class="vqtext">${esc(q.t).replace(/_{3,}/g, '<span class="blank">____</span>')}</div>` : ""}${q.tip ? `<div class="vqtip">${esc(q.tip)}</div>` : ""}</div>`;
    if (q.k === "pick") h += `<div class="vopts board${q.big ? " big" : ""}${q.oimg.some(Boolean) ? " imgs" : ""}">${q.o.map((o, i) => `<div class="vopt c${i % 4}${rev && i === q.a ? " good" : rev ? " dim" : ""}">${im(q.oimg[i])}${o ? `<span>${esc(o)}</span>` : ""}</div>`).join("")}</div>`;
    else if (q.k === "tf") h += `<div class="vopts board"><div class="vopt c0${rev && q.a ? " good" : rev ? " dim" : ""}">✔ ${esc(t("true"))}</div><div class="vopt c1${rev && !q.a ? " good" : rev ? " dim" : ""}">✘ ${esc(t("false"))}</div></div>`;
    else if (q.k === "match") h += `<div class="vmatch board"><div class="vmcol">${q.pairs.map(p => `<div class="vmi">${esc(p.l)}</div>`).join("")}</div><div class="vmcol">${shuffle(q.pairs).map(p => `<div class="vmi">${im(p.ri)}${p.r ? `<span>${esc(p.r)}</span>` : ""}</div>`).join("")}</div></div>`;
    else if (q.k === "memory") h += `<div class="muted">🃏 ${q.items.length} ${esc(t("vdPairs"))}</div>`;
    else if (q.k === "order") h += `<div class="vordbank board">${shuffle(String(q.a).split(String(q.a).includes("/") ? "/" : /\s+/).map(x => x.trim()).filter(Boolean)).map(w => `<span class="vchip">${esc(w)}</span>`).join("")}</div>`;
    else if (q.k === "write") h += `<div class="muted">⌨️ ${esc(t("vdWriteBoard"))}</div>`;
    else if (q.k === "free") h += `<div class="vqtip">${esc(q.tpl || "")}</div>`;
    box.innerHTML = h;
  }
  /* ---------- clasificación, muro, troleos ---------- */
  function ranking() {
    const sc = (H.room && H.room.sc) || {};
    return players().map(p => ({ ...p, s: (sc[p.uid] || {}).s || 0, c: (sc[p.uid] || {}).c || 0, w: (sc[p.uid] || {}).w || 0 })).sort((a, b) => b.s - a.s);
  }
  function rankHTML(fin) {
    const R = ranking(); if (!R.length) return `<p class="muted">${esc(t("vdNoPlayers"))}</p>`;
    const top = fin ? `<div class="vpod">${[1, 0, 2].map(i => R[i] ? `<div class="vp p${i + 1}">${V.avImg(R[i].av)}<b>${esc(R[i].name)}</b><span>${R[i].s}</span><i>${i + 1}</i></div>` : "").join("")}</div>` : "";
    return top + `<ol class="vrank">${R.slice(fin ? 3 : 0, 30).map(p => `<li>${V.avImg(p.av)} <b>${esc(p.name)}</b><span class="sp"></span>✔${p.c} ✘${p.w} · <b>${p.s}</b></li>`).join("")}</ol>`;
  }
  function rankModal() { const ph = G() && G().ph; if (!ph) return; if (ph.p === "rank") return setPh(Object.assign({}, ph.prev || { p: "video" }, { n: ++H.seq })); setPh({ p: "rank", prev: ph, n: ++H.seq }); }
  function wallHTML() {
    const W = ((H.room && H.room.live) || {}).wall || {}, P = (H.room && H.room.players) || {};
    const L = Object.entries(W).flatMap(([uid, o]) => Object.values(o || {}).map(x => ({ uid, ...x }))).sort((a, b) => (a.at || 0) - (b.at || 0));
    return L.map(x => `<div>${P[x.uid] ? V.avImg(P[x.uid].av) + " <b>" + esc(P[x.uid].name) + "</b><br>" : ""}${esc(x.txt)}</div>`).join("") || `<p class="muted">${esc(t("vdWallEmpty"))}</p>`;
  }
  function wallModal() { openModal(`<h2>🧱 ${esc(t("vdWallT"))}</h2><div class="vhwall">${wallHTML()}</div><div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`, { wide: true }); }
  function trollMenu(anchor) {
    const R = ranking(); if (!R.length) return toast(t("vdNoPlayers"), true);
    V.openMenu(anchor, Object.entries(JAMS).flatMap(([k, ico]) => [
      { label: `${ico} ${t("jam_" + k)} → ${t("vdAll")}`, run: () => troll(k, R) },
      { label: `${ico} ${t("jam_" + k)} → 🥇 ${R[0].name}`, run: () => troll(k, [R[0]]) }]).concat([{ label: "🎲 " + t("vdTrollRandom"), run: () => troll(Object.keys(JAMS)[Math.floor(Math.random() * 6)], [R[Math.floor(Math.random() * R.length)]]) }]));
  }
  function troll(kind, list) {
    const up = {}; list.forEach(p => { up[`fx/${p.uid}/${rid()}`] = { t: "jam", kind, ms: 6000, at: B.now() }; });
    B.update("rooms/" + H.pin, up); toast(`${JAMS[kind]} ${t("jam_" + kind)} · ${list.length === 1 ? list[0].name : t("vdAll")}`);
  }
  function confetti() { for (let i = 0; i < 60; i++) { const c = document.createElement("div"); c.className = "confetti"; c.style.left = Math.random() * 100 + "vw"; c.style.background = `hsl(${Math.random() * 360},90%,60%)`; c.style.animationDuration = 2 + Math.random() * 2 + "s"; document.body.append(c); setTimeout(() => c.remove(), 4500); } }
  /* ---------- terminar y guardar en el historial ---------- */
  async function endGame(direct) {
    if (H.solo) return leaveHost();
    if (!direct && !await confirmBox(t("vdEndQ"), t("vdEnd"))) return;
    const g = G(); if (g) {
      const R = ranking(), ans = (H.room && H.room.ans) || {};
      const all = [...H.vid.pre, ...H.vid.stops.flatMap(s => s.qs), ...H.vid.post].filter(q => q.k !== "free");
      const hard = all.map(q => { const A = Object.values(ans).map(a => (a || {})[q.id]).filter(Boolean); return { w: (q.t || "").slice(0, 80) || X.KICO[q.k], f: A.filter(a => !a.ok).length, t: A.length, r: H.reps[q.id] || 0 }; }).filter(x => x.t).sort((a, b) => b.f / b.t - a.f / a.t).slice(0, 10);
      const rec = { mod: "video", title: "🎬 " + H.vid.name, at: B.now(), group: (H.room.group || {}).name || "", banks: [H.vid.name], rank: R.map((p, i) => ({ pos: i + 1, n: p.name, s: p.s, c: p.c, w: p.w })), hard,
        reps: Object.values(H.reps).reduce((a, b) => a + b, 0) };
      try { await B.set(TP("games/" + g.id), rec); } catch (e) { console.error(e); }
      await B.update(`rooms/${H.pin}/game`, { st: "end", ph: { p: "rank", fin: true, n: ++H.seq } });
    }
    leaveHost();
  }
  function onRoom(v) {
    H.room = v;
    const g = v && v.game;
    if (g && g.gm === "video" && $("sVid").classList.contains("on") && !H.solo && $("vhSide")) {
      if (g.ph) H.ph = g.ph; const ph = g.ph || {}, k = [ph.p, ph.n, ph.pausedAt, ph.closeAt, ph.rep].join("|");
      if (k === H.sideKey && ["q", "video", "note"].includes(ph.p)) { topBar(); return; }
      H.sideKey = k; side();
    }
  }
  async function showHostFromRoom() {
    const r = V.room(); if (!r || !r.game || r.game.gm !== "video") return;
    H.room = r; H.pin = V.roomPin(); H.solo = false; H.cfg = r.game.cfg; H.ph = r.game.ph; H.seq = (r.game.ph && r.game.ph.n) || 0;
    const v = X.normVid(r.game.vid); v.imgs = (await B.get(`rooms/${H.pin}/vimg`)) || {};
    H.vid = v; H.id = Object.keys(X.D.v).find(id => X.D.v[id].name === v.name) || H.id; H.rate = H.cfg.speed || 100;
    showHost();
  }

  /* ======================= ALUMNO ======================= */
  const S = { pin: "", gid: "", imgs: {}, n: -1, mount: null, score: 0, c: 0, w: 0, ans: {}, fxOff: null, fxDone: new Set(), iv: null, g: null, free: null, wallSent: {} };
  function student(pin, g) {
    if (S.gid !== g.id || S.pin !== pin) startStudent(pin, g);
    S.g = g; renderStu();
    return true;
  }
  async function startStudent(pin, g) {
    stopStudent();
    Object.assign(S, { pin, gid: g.id, imgs: {}, n: -1, score: 0, c: 0, w: 0, ans: {}, free: null, wallSent: {} });
    const uid = V.user.uid;
    show("sVidS"); $("vsBody").innerHTML = `<p class="muted">${esc(t("loading"))}</p>`;
    const [im, mySc, myAns] = await Promise.all([B.get(`rooms/${pin}/vimg`), B.get(`rooms/${pin}/sc/${uid}`), B.get(`rooms/${pin}/ans/${uid}`)]);
    S.imgs = im || {}; if (mySc) Object.assign(S, { score: mySc.s || 0, c: mySc.c || 0, w: mySc.w || 0 }); S.ans = myAns || {};
    S.fxOff = B.on(`rooms/${pin}/fx/${uid}`, v => Object.entries(v || {}).forEach(([id, o]) => { if (S.fxDone.has(id)) return; S.fxDone.add(id); B.remove(`rooms/${pin}/fx/${uid}/${id}`);
      if (o && o.t === "jam" && B.now() - (o.at || 0) < 15000) jam(o.kind, o.ms || 6000); }));
    S.scOff = B.on(`rooms/${pin}/sc`, v => { S.scAll = v || {}; });
    S.iv = setInterval(stuTick, 250);
    S.view = ""; renderStu();
  }
  const jamT = {};
  function jam(kind, ms) { const c = "fx-" + kind; document.body.classList.add(c); clearTimeout(jamT[kind]); jamT[kind] = setTimeout(() => document.body.classList.remove(c), ms); V.toast(`${JAMS[kind] || "😈"} ${t("vdTrolled", { j: t("jam_" + kind) })}`, true); }
  function stopStudent() {
    clearInterval(S.iv); S.iv = null; [S.fxOff, S.scOff].forEach(f => { if (f) { try { f(); } catch (e) {} } }); S.fxOff = S.scOff = null; if (S.mount) S.mount.stop(); S.mount = null; S.gid = ""; S.pin = "";
    Object.keys(JAMS).forEach(k => document.body.classList.remove("fx-" + k));
    const was = $("sVidS") && $("sVidS").classList.contains("on"); return was;
  }
  function stuHead() { const me = ((V.room() || {}).players || {})[V.user.uid] || {}; $("vsTop").innerHTML = `<span>${V.avImg(V.myAv())} <b>${esc(V.myName())}</b></span><span class="sp"></span><span class="vsscore">⭐ ${S.score}</span>`; }
  function stuMsg(html) { if (S.mount) { S.mount.stop(); S.mount = null; } $("vsBody").innerHTML = `<div class="vsmsg">${html}</div>`; }
  function renderStu() {
    const g = S.g; if (!g || !$("vsBody")) return; stuHead();
    const ph = g.ph || {}, v = g.vid || {};
    const view = k => { if (S.view === k) return false; S.view = k; return true; };
    if (g.st === "end" || ph.p === "rank") { if (!view("rank:" + ph.n + g.st)) return; const pos = myPos(); return stuMsg(`<div class="emo">🏆</div><div class="big">${esc(t("vdLookBoard"))}</div>${pos ? `<div class="vsrank">${pos}.º · ⭐ ${S.score}</div>` : ""}`); }
    if (ph.p === "free") { S.view = "free:" + ph.n; return stuFree(g, ph); }
    if (ph.p === "wait") { if (view("wait")) stuMsg(`<div class="emo">🎬</div><div class="big">${esc(g.title || "")}</div><p>⏳ ${esc(t("vdWaitStart"))}</p>`); return; }
    if (ph.p === "video") { if (view("video:" + ph.n)) stuMsg(`<div class="emo vswatch">👀</div><div class="big">${esc(t("vdLookBoard"))}</div>`); return; }
    if (ph.p === "note") { const s = X.arr(v.stops)[ph.si] || {}; if (view("note:" + ph.n)) stuMsg(`<div class="vsnote">📝 ${esc(s.note || "")}</div><p class="muted">👀 ${esc(t("vdLookBoard"))}</p>`); return; }
    if (ph.p === "wall") { if (view("wall:" + ph.n)) stuMsg(`<div class="emo">🧱</div><div class="big">${esc(t("vdLookBoard"))}</div>`); return; }
    if (ph.p === "q" || ph.p === "rev") {
      const q = qOf(v, ph); if (!q) return;
      const a = S.ans[q.id];
      if (ph.p === "rev") { if (!view("rev:" + ph.n)) return; if (!a && q.k !== "free") { S.w++; saveSc(); } return stuVerdict(q, a); }
      if (a) { if (view("sent:" + ph.n)) stuMsg(`<div class="emo">✍️</div><div class="big">${esc(t("vdSent"))}</div><p class="muted">${esc(t("vdWaitOthers"))}</p>`); return; }
      if (!view("q:" + ph.n)) return;
      if (S.mount) S.mount.stop();
      $("vsBody").innerHTML = `<div class="vstimer" id="vsTimer"></div><div class="vqbox" id="vsQ"></div>`;
      S.mount = X.mountItem($("vsQ"), q, S.imgs, { onDone: r => answer(q, r, g) });
    }
  }
  const qOf = (v, ph) => { const L = ph.list === "pre" ? X.arr(v.pre) : ph.list === "post" ? X.arr(v.post) : X.arr((X.arr(v.stops)[ph.si] || {}).qs); const q = L[ph.qi]; return q ? X.normVid({ pre: [q] }).pre[0] : null; };
  function pointsFor(q, r, g, ph) {
    if (r.free) return r.score; if (!r.ok && !r.part) return 0;
    const cfg = g.cfg || {}, tm = X.qTime(q, cfg) * 1000;
    if (!cfg.speedBonus || !tm || !ph || !ph.openAt) return r.score;
    const now = B.now(), el = cfg.repFreeze === false ? now - ph.openAt : (ph.pausedAt || now) - ph.openAt - (ph.pz || 0);
    return Math.round(r.score * (0.5 + 0.5 * Math.max(0, 1 - el / tm)));
  }
  async function answer(q, r, g, free) {
    const ph = free ? null : g.ph, p = pointsFor(q, r, g, ph), uid = V.user.uid;
    const a = { ok: !!r.ok, g: r.g == null ? "" : r.g, p, at: B.now() }; if (ph && ph.openAt) a.ms = B.now() - ph.openAt;
    S.ans[q.id] = a; S.score += p; if (!r.free) { if (r.ok) S.c++; else S.w++; }
    try {
      await B.set(`rooms/${S.pin}/ans/${uid}/${q.id}`, a); await saveSc();
      if (r.free && q.wall) await B.set(`rooms/${S.pin}/live/wall/${uid}/${q.id}`, { txt: String(r.g).slice(0, 300), at: B.now() });
    } catch (e) { console.error(e); }
    if (!free) renderStu();
  }
  const saveSc = () => B.set(`rooms/${S.pin}/sc/${V.user.uid}`, { s: S.score, c: S.c, w: S.w }).catch(e => console.error(e));
  function stuVerdict(q, a) {
    if (S.mount) { S.mount.stop(); S.mount = null; }
    const ok = a && a.ok, sol = X.solution(q, S.imgs);
    $("vsBody").innerHTML = `<div class="vsmsg"><div class="vverd ${q.k === "free" ? "ok" : ok ? "ok" : "ko"}">${q.k === "free" ? "📤" : ok ? "✔" : a ? "✘" : "⏰"}</div>
      ${a && a.p ? `<div class="big">+${a.p}</div>` : ""}${!ok && sol ? `<div class="vssol">${sol}</div>` : ""}${q.exp ? `<p class="muted">📖 ${esc(q.exp)}</p>` : ""}</div>`;
    stuHead();
  }
  function myPos() { const sc = S.scAll || {}; const L = Object.entries(sc).map(([u, x]) => ({ u, s: (x || {}).s || 0 })).sort((a, b) => b.s - a.s); const i = L.findIndex(x => x.u === V.user.uid); return i >= 0 ? i + 1 : 0; }
  /* ritmo libre: cada alumno recorre las preguntas a su aire */
  function stuFree(g, ph) {
    const v = g.vid || {}, L = (ph.list === "pre" ? X.arr(v.pre) : X.arr(v.post)).map(q => X.normVid({ pre: [q] }).pre[0]);
    if (S.free && S.free.n === ph.n) return;
    S.free = { n: ph.n };
    const next = () => {
      if (!S.free || S.free.n !== ph.n) return;
      const i = L.findIndex(q => !S.ans[q.id]);
      B.set(`rooms/${S.pin}/live/prog/${V.user.uid}`, { list: ph.list, i: i < 0 ? L.length : i, n: L.length }).catch(() => {});
      if (i < 0) return stuMsg(`<div class="emo">🏁</div><div class="big">${esc(t("vdFreeDone"))}</div><p class="muted">👀 ${esc(t("vdLookBoard"))}</p>`);
      if (S.mount) S.mount.stop();
      $("vsBody").innerHTML = `<div class="muted vsprog">${i + 1}/${L.length}</div><div class="vqbox" id="vsQ"></div>`;
      const q = L[i];
      S.mount = X.mountItem($("vsQ"), q, S.imgs, { onDone: async r => { await answer(q, r, g, true); const a = S.ans[q.id];
        $("vsQ").insertAdjacentHTML("afterbegin", `<div class="vverd sm ${r.free || r.ok ? "ok" : "ko"}">${r.free ? "📤" : r.ok ? "✔ +" + a.p : "✘"}</div>${!r.ok && !r.free && X.solution(q, S.imgs) ? `<div class="vssol">${X.solution(q, S.imgs)}</div>` : ""}`);
        stuHead(); setTimeout(next, r.ok || r.free ? 1100 : 2600); } });
    };
    next();
  }
  function stuTick() {
    const g = S.g, el = $("vsTimer"); if (!g || !el) return; const ph = g.ph || {};
    if (ph.p !== "q" || !ph.closeAt) { el.innerHTML = ""; return; }
    const left = Math.max(0, ph.closeAt + (ph.pz || 0) - (ph.pausedAt || B.now())), tot = ph.closeAt - ph.openAt;
    el.innerHTML = `<div class="vtbar${ph.pausedAt ? " frz" : ""}"><i style="width:${Math.min(100, 100 * left / tot)}%"></i></div><b>${ph.pausedAt ? "🧊 🔁 " : ""}${Math.ceil(left / 1000)}</b>`;
    if (left <= 0 && S.mount) { S.mount.stop(); S.mount = null; $("vsBody").innerHTML = `<div class="vsmsg"><div class="emo">⏰</div></div>`; }
  }

  /* ======================= 11D-2 · TAREA / ENLACE / HTML (el alumno ve el vídeo a su ritmo) ======================= */
  async function publishTask(id) {
    const v = await X.getVideo(id); if (!v) return;
    if (!["yt", "vimeo"].includes(v.src.type)) return toast(t("vdTaskNoFile"), true);
    if (!window.EX) return;
    const o = await EX.publishDialog(v.name); if (!o) return;
    const vd = clone(v); delete vd.imgs; delete vd.folder; delete vd.createdAt; delete vd.updatedAt;
    const code = await EX.newCode({ owner: V.user.uid, kind: "vtask", name: v.name, cards: [0], vid: vd, imgs: v.imgs || {}, named: o.named, due: o.due, createdAt: B.now() });
    if (!code) return toast(t("saveError"), true);
    await B.set(TP("tasks/" + code), { kind: "video", id, name: v.name, named: o.named, due: o.due, at: B.now() });
    EX.showLink(code, v.name);
  }
  async function openTask(d, code) {
    const box = $("fcBox"); show("sFc");
    if (d.due && B.now() > d.due) { box.innerHTML = `<div class="card" style="max-width:460px;text-align:center"><p style="font-size:var(--t18)">⏰ ${esc(t("exClosed"))}</p></div>`; V.volverEn(box); return; }
    const go = name => { let fin = false; const T = runTask(box, d, { onEnd: async r => { fin = true; if (!d.named) return; try { await B.set(`pub/res/${code}/${V.user.uid}`, Object.assign({ n: name, at: B.now() }, r)); toast("✔ " + t("exSent")); } catch (e) { console.error(e); toast(t("saveError"), true); } } });
      /* fallo 60: con nombre y a medias, se pregunta (el resultado solo se manda al acabar) */
      V.volverEn(box, async () => { if (d.named && !fin && !$("tkStart") && !await confirmBox(t("exQuitQ"), t("exQuit"))) return false; T.stop(); box.innerHTML = ""; }); };
    if (!d.named) return go("");
    box.innerHTML = `<div class="card" style="max-width:460px;text-align:center"><h2>🎬 ${esc(d.name)}</h2><p>${esc(t("exYourName"))}</p><input class="field w" id="tkN" maxlength="40" value="${esc((V.user && V.user.name) || "")}" placeholder="${esc(t("exNamePh2"))}" style="font-size:var(--t18);text-align:center"><p class="msg bad" id="tkE"></p><button class="btn acc big" id="tkGo">▶ ${esc(t("exStart"))}</button></div>`; V.volverEn(box);
    const ok = () => { const n = $("tkN").value.trim(); if (n.length < 2) { $("tkE").textContent = t("exNameErr"); return; } go(n); };
    $("tkGo").onclick = ok; $("tkN").onkeydown = e => e.key === "Enter" && ok();
  }
  /* reproductor del alumno: Antes → vídeo con paradas → Después. 🔁 con límite por fragmento y resta en la pregunta; el reloj se congela al repetir */
  function runTask(box, d, o = {}) {
    const v = X.normVid(d.vid), cfg = Object.assign({}, X.CFG0, v.cfg), imgs = d.imgs || {};
    const R = { s: 0, ok: 0, bad: 0, reps: 0, d: [], t0: Date.now(), tries: 1 }, fragReps = {};
    let pl = null, run = null, mount = null, stopReps = 0, cur = null, timer = null, repeating = false, muerto = false;
    box.innerHTML = `<div class="tkwrap"><div class="row tktop"><b>🎬 ${esc(d.name || v.name)}</b><span class="sp"></span><span class="vsscore" id="tkS">⭐ 0</span></div>
      <div class="vhpl" id="tkPl"></div><div class="vhctl"><button class="btn" id="tkRep">🔁 ${esc(t("vdRepeat"))} <small id="tkRepN"></small></button><button class="btn" id="tkSlow">🐢</button><button class="btn" id="tkPP">⏯</button><span class="sp"></span><span class="vdtime" id="tkTime"></span></div>
      <div class="tkq" id="tkQ"></div></div>`;
    const hud = () => { $("tkS").textContent = "⭐ " + R.s; };
    const F = () => X.frags(v, pl ? pl.dur() : 0);
    const curFrag = () => { const f = F(); if (!f.length || !pl) return -1; return cur && cur.stop != null ? X.fragEnding(f, v.stops[cur.stop].t) : X.fragAt(f, pl.time()); };
    const repLeft = () => { const k = curFrag(); return cfg.reps > 0 ? Math.max(0, cfg.reps - (fragReps[k] || 0)) : Infinity; };
    const repUi = () => { const n = repLeft(), b = $("tkRep"); if (!b) return; const rn = $("tkRepN"); if (rn) rn.textContent = n === Infinity ? "" : `(${n})`; b.disabled = n <= 0 || !pl || (cur && cur.stop == null && cur.list); };
    const ask = (q, list, done) => {
      if (mount) mount.stop(); const tm = X.qTime(q, cfg) * 1000; let left = tm, used = 0, t1 = Date.now(), sent = false;
      $("tkQ").innerHTML = `${tm ? `<div class="vstimer"><div class="vtbar"><i id="tkBar"></i></div><b id="tkLeft"></b></div>` : ""}<div class="vqbox" id="tkBox"></div>`;
      const fin = r => { if (sent) return; sent = true; clearInterval(timer); const pen = cfg.repPen > 0 ? Math.max(0, 1 - cfg.repPen / 100 * stopReps) : 1;
        let p = r.free ? r.score : (r.ok || r.part ? r.score : 0); if (!r.free && p && cfg.speedBonus && tm) { const el = cfg.repFreeze === false ? Date.now() - t1 : tm - left; p = Math.round(p * (0.5 + 0.5 * Math.max(0, 1 - el / tm))); }
        p = Math.round(p * pen); R.s += p; if (!r.free) { if (r.ok) R.ok++; else R.bad++; } R.d.push({ a: (q.t || q.k).slice(0, 60), ok: !!r.ok, p, r: stopReps }); hud();
        const sol = X.solution(q, imgs);
        $("tkQ").insertAdjacentHTML("afterbegin", `<div class="vverd sm ${r.free || r.ok ? "ok" : "ko"}">${r.free ? "📤" : r.ok ? "✔ +" + p : r.late ? "⏰" : "✘"}${stopReps && cfg.repPen ? ` <small>(🔁 −${Math.round(100 - pen * 100)}%)</small>` : ""}</div>${!r.ok && !r.free && sol ? `<div class="vssol">${sol}</div>` : ""}`);
        setTimeout(done, r.ok || r.free ? 1100 : 2400); };
      mount = X.mountItem($("tkBox"), q, imgs, { onDone: fin });
      if (tm) timer = setInterval(() => { if (!repeating) left = Math.max(0, left - 200); const b = $("tkBar"); if (b) { b.style.width = (100 * left / tm) + "%"; b.parentNode.classList.toggle("frz", repeating); $("tkLeft").textContent = (repeating ? "🧊 " : "") + Math.ceil(left / 1000); }
        if (left <= 0) { if (mount) mount.stop(); fin({ ok: false, late: true, score: 0 }); } }, 200);
    };
    const seqList = (L, list, done, stop = null) => { let i = 0; const nx = () => { if (muerto) return; if (i >= L.length) return done(); cur = { list, stop }; repUi(); ask(L[i++], list, nx); }; nx(); };
    const finish = () => { if (run) run.stop(); $("tkQ").innerHTML = `<div class="vsmsg"><div class="emo">🏁</div><div class="big">⭐ ${R.s}</div><p>✔ ${R.ok} · ✘ ${R.bad} · 🔁 ${R.reps}</p></div>`;
      o.onEnd && o.onEnd({ s: R.s, ok: R.ok, bad: R.bad, reps: R.reps, ms: Date.now() - R.t0, tries: R.tries, d: R.d.slice(0, 80) }); };
    const playVideo = () => { cur = null; $("tkQ").innerHTML = `<div class="vsmsg"><div class="emo vswatch">👀</div></div>`; repUi(); pl.play(); };
    const onStop = (s, si) => { cur = { list: "stop", stop: si }; stopReps = 0; repUi();
      const qs = s.qs.slice(); const go = () => seqList(qs, "stop", () => { cur = null; stopReps = 0; playVideo(); }, si);
      if (s.note) { $("tkQ").innerHTML = `<div class="vsnote">📝 ${esc(s.note)}</div><button class="btn acc" id="tkNx">▶ ${esc(t(qs.length ? "vdToQs" : "vdContinue"))}</button>`; $("tkNx").onclick = () => qs.length ? go() : playVideo(); }
      else if (qs.length) go(); else playVideo(); };
    const repeat = slow => { if (!pl || !run || repeating) return; if (repLeft() <= 0) return toast(t("vdRepNoMore"), true);
      const f = F(), k = curFrag(); if (k < 0) return; const fr = f[k], wasPlaying = !pl.paused();
      fragReps[k] = (fragReps[k] || 0) + 1; R.reps++; if (cur && cur.stop != null) stopReps++; else stopReps++;
      repeating = true; $("tkRep").textContent = "⏹";
      const back = (cfg.speed || 100) / 100;
      run.repeat(fr[0], fr[1], () => { repeating = false; $("tkRep").innerHTML = `🔁 ${esc(t("vdRepeat"))} <small id="tkRepN"></small>`; repUi(); if (wasPlaying && !cur) pl.play(); }, slow ? (cfg.slow || 75) / 100 : back, back);
    };
    $("tkRep").onclick = () => repeating ? run.cancelRep() : repeat(false); $("tkSlow").onclick = () => repeat(true);
    $("tkPP").onclick = () => { if (!pl) return; if (pl.paused()) { if (!cur || repeating) pl.play(); } else pl.pause(); };
    (async () => {
      try { pl = await X.makePlayer($("tkPl"), v, { controls: false }); } catch (e) { console.error(e); }
      if (muerto) { if (pl) pl.destroy(); return; }
      if (!pl) { $("tkPl").innerHTML = `<p class="msg bad">${esc(t("vdPlErr"))}</p>`; return; }
      pl.rate((cfg.speed || 100) / 100); if (v.trim.a) pl.seek(v.trim.a);
      run = X.runner(pl, v, { onStop, onEnd: () => { cur = { list: "post" }; seqList(v.post, "post", finish); }, onTick: x => { const tm = $("tkTime"); if (tm) tm.textContent = X.fmt(x) + " / " + X.fmt(v.trim.b || pl.dur()); } });
      $("tkQ").innerHTML = `<div class="vsmsg"><button class="btn acc big" id="tkStart">▶ ${esc(t("exStart"))}</button></div>`;
      $("tkStart").onclick = () => v.pre.length ? seqList(v.pre, "pre", playVideo) : playVideo();
      repUi();
    })();
    return { R, get pl() { return pl; }, get run() { return run; }, repeat, stop: () => { muerto = true; clearInterval(timer); if (mount) mount.stop(); if (run) run.stop(); if (pl) try { pl.destroy(); } catch (e) {} } };
  }
  /* HTML suelto del vídeo (YouTube/Vimeo): práctica sin resultados */
  async function exportTaskHtml(id) {
    const v = await X.getVideo(id); if (!v) return;
    if (!["yt", "vimeo"].includes(v.src.type)) return toast(t("vdTaskNoFile"), true);
    const vd = clone(v); delete vd.imgs; const lang = (/^(et|en)/.exec(V.locale ? V.locale() : "") || ["es"])[0];
    const dict = {}; Object.entries(I18N[lang] || I18N.es).forEach(([k, x]) => { if (/^(vd|ex)/.test(k) || ["true", "false", "send", "loading"].includes(k)) dict[k] = x; });
    const [a, b, tem, css] = await Promise.all(["js/video.js", "js/video-live.js", "css/tema.css", "css/video.css"].map(f => fetch(f).then(r => r.text())));
    const stub = `const D=${JSON.stringify(dict).replace(/</g, "\\u003c")};const $=id=>document.getElementById(id);const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const t=(k,p)=>{let s=D[k]||k;if(p)for(const x in p)s=s.replace("{"+x+"}",p[x]);return s};const LIB={yt:"https://www.youtube.com/iframe_api",vimeo:"https://player.vimeo.com/api/player.js"};
const V={B:{now:()=>Date.now()},$,esc,t,toast:(m)=>{const d=document.createElement("div");d.className="tst";d.textContent=m;document.body.append(d);setTimeout(()=>d.remove(),2500)},openModal:()=>Promise.resolve(null),confirmBox:()=>Promise.resolve(false),openMenu:()=>{},show:()=>{},rid:()=>Math.random().toString(36).slice(2),norm:s=>String(s||"").toLowerCase(),LSget:(k,d)=>d,LSset:()=>{},copyText:()=>{},
loadScript:k=>new Promise((res,rej)=>{const s=document.createElement("script");s.src=LIB[k];s.onload=res;s.onerror=rej;document.head.append(s)}),IDB:{get:async()=>null},MAIN:()=>"",locale:()=>"${lang}",user:{uid:"x"}};`;
    const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(v.name)}</title>
<style>${tem}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--letra)}.btn{background:var(--sf);color:var(--ink);border:1px solid var(--lf);border-radius:10px;padding:9px 14px;min-height:44px;font:600 16px var(--letra);cursor:pointer}.btn.acc{background:var(--ac);color:var(--aT);border-color:var(--ac)}.btn.big{font-size:20px}.field{background:var(--sf);color:var(--ink);border:1px solid var(--lf);border-radius:10px;padding:8px 10px;font-size:16px}.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.sp{flex:1}.muted{color:var(--i2)}.acck{display:flex;gap:5px;justify-content:center;flex-wrap:wrap;margin:8px 0}.btn.small{font-size:14px;padding:5px 10px}.tst{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:var(--ink);color:var(--sf);padding:10px 16px;border-radius:10px}#box{max-width:900px;margin:0 auto;padding:10px}
${css}</style></head><body><div id="box"></div><script>window.I18N={};<\/script><script>${a.replace(/<\/script/gi, "<\\/script")}<\/script><script>${b.replace(/<\/script/gi, "<\\/script")}<\/script>
<script>${stub}const VID=VDVideo(V);VDVideoLive(V,VID);VID.runTask($("box"),${JSON.stringify({ name: v.name, vid: vd, imgs: v.imgs || {} }).replace(/</g, "\\u003c")},{});<\/script></body></html>`;
    V.download(new Blob([html], { type: "text/html" }), (v.name || "video").replace(/[^\w\- áéíóúñÁÉÍÓÚÑ]+/g, "").trim() + ".html");
  }

  const lobbyHTML = g => `<div class="lgame">🎬 <b>${esc(g.title || "")}</b></div>`;

  Object.assign(VID, { live, test, onRoom, showHost: showHostFromRoom, student, stopStudent, lobbyHTML, publishTask, openTask, runTask, exportTaskHtml, _H: H, _S: S });
  return VID;
};
