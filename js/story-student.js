/* VD Manager · 🗺 Historia del ALUMNO (Fase 12C). Lee la copia publicada por el profe y guarda el progreso.
   Datos (raíz):
     storyl/{t}/{grp}/{stId}          {name, curso, at}                 índice de historias de un grupo (lo escribe el profe al publicar)
     story/{t}/{stId}/m               meta {name, curso, groups, cfg, worlds:[{id, name, ico, col, ord:[subs], n:{sub: nº de pasos}, lives?}], v, at}
     story/{t}/{stId}/w/{wId}         mundo completo (pasos con preguntas; las flashcards llevan su baraja en «cards»)
     story/{t}/{stId}/vid/{vid}       copia de los vídeos {name, vid, imgs}
     story/{t}/{stId}/open/{grp}/{wId} true = mundo abierto para ese grupo
     storyimg/{t}/{stId}/{img}        imágenes
     stp/{sid}/{t}_{stId}/n/{nodeId}  progreso {s: estrellas (mejor), best %, last %, tries, err, ms (tiempo activo), at}
     stp/{sid}/{t}_{stId}/ty/{tipo}   aciertos por tipo de pregunta {ok, n}
     stp/{sid}/{t}_{stId}/me          {lives:{n, at}, ms, at}
   Reglas: database.rules.json (story, storyimg, storyl, stp). */
window.VDStoryStudent = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast } = V;
  const C = window.VDStoryCore, vals = C.vals, R = window.VDRewards;
  if (window.VDLesson) VDLesson.setT(t);
  const S = { sid: "", s: null, key: "", offL: null, list: {}, cur: null, offs: [], wcache: {}, imgc: {}, ov: null, view: "map", wid: "", sub: "", pme: {}, offMe: null, alb: {}, offAlb: null, hwc: {} };

  /* ---------- «Mi perfil»: lista de historias del grupo ---------- */
  function meRender(sid, s) {
    S.sid = sid; S.s = s;
    const key = s && s.t && s.grp ? `storyl/${s.t}/${s.grp}` : "";
    if (key !== S.key) {
      if (S.offL) { try { S.offL(); } catch (e) {} }
      S.key = key; S.list = {}; S.offL = key ? B.on(key, v => { S.list = v || {}; meList(); }) : null;
    }
    if (sid && !S.offMe) { S.offMe = B.on(`stp/${sid}/me`, v => { S.pme = v || {}; meList(); draw(); }); S.offAlb = B.on(`album/${sid}`, v => { S.alb = v || {}; draw(); }); }
    meList();
  }
  function meList() {
    const el = $("meStList"); if (!el) return;
    const L = Object.entries(S.list || {}).sort((a, b) => String(a[1].curso || "").localeCompare(String(b[1].curso || ""), "es", { numeric: true }));
    const pm = S.pme || {}, ls = R.levelSpan(pm.xp || 0), nb = Object.keys(pm.badges || {}).length;
    el.innerHTML = (L.length ? `<div class="meprof">${avx(34)}<b>${esc(t("ssLvl", { n: ls.L }))}</b><span class="xpbar"><i style="width:${ls.pct}%"></i></span><span>🪙 ${pm.coins || 0}</span><span>🎖 ${nb}</span><button class="btn small" id="meAvx">🎨 ${esc(t("ssMyAv"))}</button></div>` : "")
      + (L.length ? L.map(([id, x]) => { if (S.hwc[id] === undefined && S.s && S.s.t) { S.hwc[id] = null; B.get(`story/${S.s.t}/${id}/hw`).then(v => { S.hwc[id] = v || {}; meList(); }, () => { S.hwc[id] = {}; }); }
        const nh = vals(S.hwc[id] || {}).filter(h => h && (h.g || {})[S.s.grp] && (h.dueAt || 0) > B.now()).length;
        return `<button class="btn mestory" data-sst="${id}">🗺 <b>${esc(x.name || "")}</b>${nh ? ` <span class="sschip">📝 ${esc(t("ssHwN", { n: nh }))}</span>` : ""}<span class="sp"></span>▶</button>`; }).join("") : `<p class="muted">${esc(t("ssNone"))}</p>`);
    const ab = el.querySelector("#meAvx"); if (ab) ab.onclick = () => avatarShop();
    el.querySelectorAll("[data-sst]").forEach(b => b.onclick = () => openStory(b.dataset.sst));
  }
  function stuOff() { [S.offL, S.offMe, S.offAlb].forEach(f => { if (f) { try { f(); } catch (e) {} } }); S.offL = S.offMe = S.offAlb = null; S.key = ""; S.list = {}; S.pme = {}; S.alb = {}; S.hwc = {}; closeStory(); }
  const nm = () => (S.s || {}).nick || (S.s || {}).u || "";               // 12F: apodo (si lo hay) o usuario
  const avx = size => R.avHTML(V.avImg ? V.avImg((S.s || {}).av, "") : "", (S.pme || {}).avx, size);

  /* ---------- abrir una historia ---------- */
  const T = () => S.s && S.s.t, KEY = () => `${T()}_${S.cur.id}`, PP = p => `stp/${S.sid}/${KEY()}/${p}`;
  function openStory(stId) {
    closeStory();
    S.cur = { id: stId, m: null, open: {}, prog: {}, me: {}, ty: {} }; S.view = "map"; S.wid = ""; S.sub = ""; S.wcache = {};
    const ov = document.createElement("div"); ov.className = "slwrap ssw"; document.body.append(ov); document.body.classList.add("slopen"); S.ov = ov;
    ov.innerHTML = `<div class="slbox"><p class="muted c">${esc(t("loading"))}</p></div>`;
    const base = `story/${T()}/${stId}`;
    S.offs.push(B.on(base + "/m", v => { S.cur.m = v; draw(); }));
    S.offs.push(B.on(`${base}/open/${S.s.grp}`, v => { S.cur.open = v || {}; draw(); }));
    S.offs.push(B.on(`${base}/hw`, v => { S.cur.hw = v || {}; draw(); }));
    S.offs.push(B.on(`stp/${S.sid}/${T()}_${stId}`, v => { v = v || {}; S.cur.prog = v.n || {}; S.cur.me = v.me || {}; S.cur.ty = v.ty || {}; S.cur.rv = v.rv || {}; draw(); }));
  }
  function closeStory() {
    S.offs.forEach(f => { try { f(); } catch (e) {} }); S.offs = [];
    if (S.ov) { S.ov.remove(); S.ov = null; if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen"); }
    S.cur = null;
  }
  const cfg = () => C.normCfg((S.cur && S.cur.m && S.cur.m.cfg) || {});
  async function world(wid) {
    if (S.wcache[wid]) return S.wcache[wid];
    const w = await B.get(`story/${T()}/${S.cur.id}/w/${wid}`); if (!w) return null;
    S.wcache[wid] = C.normWorld(w); return S.wcache[wid];
  }
  async function getImg(k) {
    if (!k) return ""; if (S.imgc[k] != null) return S.imgc[k];
    try { S.imgc[k] = await B.get(`storyimg/${T()}/${S.cur.id}/${k}`) || ""; } catch (e) { S.imgc[k] = ""; }
    return S.imgc[k];
  }

  /* ---------- estado: hecho, desbloqueado ---------- */
  const done = id => ((S.cur.prog[id] || {}).s || 0) >= 1;
  const stars = id => (S.cur.prog[id] || {}).s || 0;
  function subNodes(w, sub) {
    if (sub === "final") return [0, 1, 2, 3].map(i => ({ id: `p${i}_${S.wid}`, pi: i, k: "test", name: "P" + (i + 1) })).concat([{ id: "boss_" + S.wid, k: "boss", name: t("stBoss") }]);      // con el id del mundo
    return w.subs[sub].nodes;
  }
  const subDone = (w, sub) => subNodes(w, sub).every(n => done(n.id));
  /* un submundo se abre cuando el anterior (en el orden del mundo) está completo; las Pruebas finales, con los 4 completos. Un submundo vacío no bloquea. */
  function subOpen(w, ord, sub) {
    const i = ord.indexOf(sub); if (i <= 0) return true;
    if (sub === "final") return C.SUBS.every(x => subDone(w, x));
    return ord.slice(0, i).every(x => subDone(w, x));
  }
  const nodeOpen = (L, i) => i === 0 || done(L[i - 1].id) || (L[i - 1].k === "boss");
  function worldPct(wm) { const tot = Object.values(wm.n || {}).reduce((a, b) => a + b, 0) + 5; let d = 0; Object.keys(S.cur.prog).forEach(id => { if ((S.cur.prog[id].w || "") === wm.id && S.cur.prog[id].s >= 1) d++; }); return Math.min(100, Math.round(100 * d / tot)); }
  const totalStars = () => Object.values(S.cur.prog).reduce((a, x) => a + (x.s || 0), 0);

  /* ---------- vidas globales con recarga ---------- */
  function livesNow(w) {
    const L = (w && w.lives) || cfg().lives; if (L.mode === "none") return { mode: "none", n: Infinity };
    if (L.mode === "lesson") return { mode: "lesson", n: L.n };
    const st = S.cur.me.lives || { n: L.n, at: B.now() }, R = L.refill * 60000, now = B.now();
    const n = Math.min(L.n, (st.n || 0) + Math.floor(Math.max(0, now - (st.at || now)) / R));
    const next = n >= L.n ? 0 : R - ((now - (st.at || now)) % R);
    return { mode: "global", n, max: L.n, next, R, at: st.at || now };
  }
  async function spendLives(w, left) {
    const lv = livesNow(w); if (lv.mode !== "global") return;
    const now = B.now(), keepAt = lv.n < lv.max ? now - ((now - lv.at) % lv.R) : now;
    await B.update(PP("me"), { lives: { n: Math.max(0, Math.min(lv.max, left)), at: keepAt } });
  }

  /* ---------- 12E: deberes de Historia (se marcan solos) ---------- */
  const myHw = () => Object.entries((S.cur && S.cur.hw) || {}).filter(([, h]) => h && (h.g || {})[(S.s || {}).grp]).sort((a, b) => (a[1].dueAt || 0) - (b[1].dueAt || 0));
  function hwStat(h) {
    const w = S.wcache[h.w]; if (!w) { if (!S.hwLoading) { S.hwLoading = true; world(h.w).then(() => { S.hwLoading = false; draw(); }, () => { S.hwLoading = false; }); } return null; }
    const subs = h.sub ? [h.sub] : C.SUBS.concat(["final"]), ids = subs.flatMap(k => k === "final" ? [0, 1, 2, 3].map(i => `p${i}_${h.w}`).concat(["boss_" + h.w]) : w.subs[k].nodes.map(n => n.id)), P = S.cur.prog;
    if (h.goal === "stars") { const st = ids.reduce((a, id) => a + ((P[id] || {}).s || 0), 0); return { ok: st >= (h.n || 1), have: st, need: h.n || 1, at: Math.max(0, ...ids.map(id => (P[id] || {}).at || 0)) }; }
    const dn = ids.filter(id => (P[id] || {}).s >= 1).length; return { ok: ids.length > 0 && dn === ids.length, have: dn, need: ids.length, at: Math.max(0, ...ids.map(id => (P[id] || {}).at || 0)) };
  }
  function hwBanner() {
    const now = B.now(), L = myHw().filter(([, h]) => (h.dueAt || 0) > now - 3 * 864e5); if (!L.length) return "";
    const wn = id => { const w = vals((S.cur.m || {}).worlds).find(x => x.id === id); return w ? w.ico + " " + w.name : ""; };
    return `<div class="sshw">${L.map(([id, h]) => { const r = hwStat(h), late = now > h.dueAt;
      return `<div class="sshwi${r && r.ok ? " ok" : late ? " late" : ""}" data-hw="${esc(id)}">📝 <b>${esc(h.title)}</b> <small>${esc(wn(h.w))}${h.sub ? " · " + esc(t(h.sub === "final" ? "syS_final" : "stS_" + h.sub)) : ""} · ${esc(h.goal === "stars" ? t("sstHwGoalS", { n: h.n }) : t("sstHwGoalA"))} · ⏰ ${new Date(h.dueAt).toLocaleString(V.locale ? V.locale() : undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small>
        <span class="sp"></span><b>${r ? (r.ok ? (r.at > h.dueAt ? "⏰ " : "✔ ") : late ? "✘ " : "⏳ ") + r.have + "/" + r.need : "…"}</b></div>`; }).join("")}</div>`;
  }
  /* ---------- 12E: informe de progreso para el profe (📤 → 📥) ---------- */
  function snapNow() {
    const P = vals(S.cur.prog), me = S.cur.me || {}, pm = S.pme || {}, wk = R.weekKey(B.now());
    return { xp: me.xp || 0, lvl: R.levelOf(pm.xp || 0), stars: P.reduce((a, x) => a + (x.s || 0), 0), done: P.filter(x => x.s >= 1 && x.k !== "chest").length, streak: R.streakNow(me.streak, cfg().streak, B.now()), ms: me.ms || 0,
      wxp: (me.wx || {}).wk === wk ? me.wx.xp || 0 : 0, worlds: vals(S.cur.m.worlds).filter(w => S.cur.open[w.id]).slice(0, 8).map(w => ({ n: String(w.ico + " " + w.name).slice(0, 40), p: worldPct(w) })) };
  }
  async function sendReport() {
    const snap = snapNow();
    const msg = await V.openModal(`<h2>📤 ${esc(t("ssRepSend"))}</h2><p class="muted">${esc(t("ssRepH"))}</p>
      <p class="sstsnap">${esc(t("ssLvl", { n: snap.lvl }))} · ${snap.xp} XP · ⭐ ${snap.stars} · ✅ ${snap.done} · 🔥 ${snap.streak}</p>
      <textarea class="field w" id="srMsg" maxlength="140" rows="2" placeholder="${esc(t("ssRepMsg"))}"></textarea>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="srOk">📤 ${esc(t("ssRepGo"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#srOk").onclick = () => done(m.querySelector("#srMsg").value.trim()); } });
    if (msg == null) return;
    const r = { sid: S.sid, u: String(nm()).slice(0, 24), grp: (S.s || {}).grp || "", st: S.cur.id, stn: String(S.cur.m.name || "").slice(0, 80), at: B.now(), snap, ...(msg ? { msg: msg.slice(0, 140) } : {}) };
    const id = "r" + B.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try { await B.set(`strep/${T()}/${id}`, r); } catch (e) { console.error(e); return toast(t("saveError"), true); }
    V.openModal(`<h2>✔ ${esc(t("ssRepSent"))}</h2><p class="muted">${esc(t("ssRepSentH"))}</p><div class="mbtns"><button class="btn small" id="srImg">⬇ ${esc(t("sstImg"))}</button><button class="btn small acc" data-close>${esc(t("slContinue"))}</button></div>`,
      { onOpen: m => { m.querySelector("#srImg").onclick = async () => { const bl = await R.reportPNG(r, null); const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = "informe-" + new Date(r.at).toISOString().slice(0, 10) + ".png"; document.body.append(a); a.click(); setTimeout(() => a.remove(), 500); }; } });
  }
  /* ======================= PINTAR ======================= */
  function draw() {
    const ov = S.ov; if (!ov || !S.cur) return;
    if (document.querySelector(".slwrap:not(.ssw)")) return;                // hay una lección abierta encima
    const m = S.cur.m;
    if (!m) { ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="ssX">✕</button></div><p class="c">${esc(t("ssGone"))}</p></div>`; ov.querySelector("#ssX").onclick = closeStory; return; }
    if (S.view === "world" && S.wid) return drawWorld();
    const W = vals(m.worlds), lv = livesNow(null), c = cfg();
    const pos = i => ({ x: [8, 52, 20, 64, 30, 72, 10, 54][i % 8], y: 4 + i * (86 / Math.max(1, W.length)) });
    ov.innerHTML = `<div class="slbox ssbox">${top(m.name, lv)}${hwBanner()}
      <div class="stmap" style="height:${Math.max(420, W.length * 92 + 80)}px">${W.map((w, i) => { const p = pos(i), open = !!S.cur.open[w.id], pc = open ? worldPct(w) : 0;
          return `<button class="stisle${open ? "" : " locked"}" data-sw="${w.id}" style="--c:${w.col};--x:${p.x}%;--y:${p.y}%"><span class="sti">${open ? esc(w.ico) : "🔒"}</span><b>${esc(w.name)}</b><i style="--p:${pc}%"></i>${open ? `<small>${pc} %${bossWon(w.id) ? " · 👑" : ""}${albumFull(w.id) ? " · 🏅" : ""}</small>` : `<small>${esc(t("ssLockedW"))}</small>`}</button>`; }).join("")}
        ${W.length > 1 ? `<svg class="stpath" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${W.map((x, i) => { const p = pos(i); return (p.x + 8) + "," + (p.y + 5); }).join(" ")}" /></svg>` : ""}</div><div class="row c ssrepbar"><button class="btn" id="ssRepSend">📤 ${esc(t("ssRepSend"))}</button></div></div>`;
    wireTop(); ov.querySelector("#ssRepSend").onclick = () => sendReport();
    ov.querySelectorAll("[data-sw]").forEach(b => b.onclick = () => { if (!S.cur.open[b.dataset.sw]) return toast("🔒 " + t("ssLockedW"), true); S.view = "world"; S.wid = b.dataset.sw; S.sub = ""; draw(); });
  }
  const bossWon = wid => { const p = S.cur.prog["boss_" + wid]; return p && p.s >= 1; };
  const albKey = wid => `st_${S.cur.id}_${wid}`, albPage = wid => (S.alb || {})[albKey(wid)] || {};
  const albumFull = wid => { const a = albPage(wid); return a.m && a.m.n && Object.keys(a.c || {}).length >= a.m.n; };
  function top(title, lv) {
    const s = S.s || {};
    const pm = S.pme || {}, ls = R.levelSpan(pm.xp || 0), sk = cfg().streak, stk = R.streakNow((S.cur.me || {}).streak, sk, B.now()), due = R.dueKeys(S.cur.rv, B.now()).length;
    return `<div class="sltop sstop"><button class="slx" id="ssX" title="${esc(t("slBack"))}">✕</button><button class="ssavb" id="ssAv" title="${esc(t("ssMyAv"))}">${avx(38)}</button>
      <span class="sslv"><b class="ssname">${esc(nm())}</b><small>${esc(t("ssLvl", { n: ls.L }))} <span class="xpbar"><i style="width:${ls.pct}%"></i></span></small></span><span class="sp"></span>
      <span class="sschip">⭐ ${totalStars()}</span>${cfg().rew ? `<span class="sschip">🪙 ${pm.coins || 0}</span>` : ""}${sk.mode !== "none" ? `<span class="sschip" title="${esc(t("syStreak"))}">🔥 ${stk}${sk.mode === "week" ? ` <small>${Math.min(sk.n, (S.cur.me.streak || {}).wk === R.weekKey(B.now()) ? (S.cur.me.streak || {}).wn || 0 : 0)}/${sk.n}</small>` : ""}</span>` : ""}
      <span class="sschip" id="ssLives">❤ ${lv.mode === "none" ? "∞" : lv.n}${lv.mode === "global" && lv.next ? ` <small>+1 ${Math.ceil(lv.next / 60000)}′</small>` : ""}</span>
      <button class="btn small" id="ssRep" ${due ? "" : "disabled"}>🔁 ${esc(t("syRepasar"))}${due ? ` <b>${due}</b>` : ""}</button>${cfg().rank ? `<button class="btn small" id="ssRank">🏆</button>` : ""}</div>${title ? `<h2 class="c ssh">🗺 ${esc(title)}</h2>` : ""}`;
  }
  function wireTop() { S.ov.querySelector("#ssX").onclick = () => { if (S.view === "world") { S.view = "map"; draw(); } else closeStory(); };
    S.ov.querySelector("#ssAv").onclick = () => cfg().rew ? avatarShop() : toast("🎨 " + t("ssShopOff")); S.ov.querySelector("#ssRep").onclick = () => review();
    const rk = S.ov.querySelector("#ssRank"); if (rk) rk.onclick = () => ranking(); }

  async function drawWorld() {
    const ov = S.ov, wm = vals(S.cur.m.worlds).find(x => x.id === S.wid);
    if (!wm || !S.cur.open[S.wid]) { S.view = "map"; return draw(); }
    const w = await world(S.wid); if (!w || !S.ov || S.view !== "world") return;
    const ord = vals(wm.ord).length ? vals(wm.ord) : C.subOrder(w, S.wid);
    if (!S.sub) S.sub = ord.find(x => subOpen(w, ord, x) && !subDone(w, x)) || ord.filter(x => subOpen(w, ord, x)).pop() || "voc";
    const sub = S.sub, open = subOpen(w, ord, sub), L = subNodes(w, sub), lv = livesNow(w);
    const firstOpen = L.findIndex((n, i) => nodeOpen(L, i) && !done(n.id));
    ov.innerHTML = `<div class="slbox ssbox">${top("", lv)}<h2 class="c ssh">${esc(w.ico)} ${esc(w.name)}</h2>
      <div class="subtabs stsubs">${ord.map((k, i) => { const o = subOpen(w, ord, k), d = subDone(w, k) && subNodes(w, k).length;
        return `<button class="tab${sub === k ? " on" : ""}${o ? "" : " lk"}" data-ss="${k}">${i + 1} · ${o ? C.SUBICO[k] : "🔒"} ${esc(t(k === "final" ? "syS_final" : "stS_" + k))}${d ? " ✔" : ""}</button>`; }).join("")}</div>
      ${!open ? `<p class="c muted ssmsg">🔒 ${esc(t(sub === "final" ? "ssLockedF" : "ssLockedS"))}</p>` : ""}
      <div class="stroad" style="--c:${w.col}">${L.map((n, i) => { const o = open && nodeOpen(L, i), d = done(n.id), now = o && i === firstOpen, st = stars(n.id);
          const ico = n.k === "boss" ? (w.final.boss.mode === "flota" ? "🚢" : w.final.boss.mode === "tenis" ? "🎾" : "👹") : n.k === "test" ? "🏁" : C.KINDS[n.k].ico;
          return `<div class="stnode ${now ? "now " : ""}${d ? "done " : ""}${o ? "" : "lock "}${n.k === "boss" ? "boss" : n.k === "chest" ? "chest" : "lesson"}" style="--o:${Math.round(Math.sin(i * 1.1) * 90)}px">
            <button data-sn="${i}" ${o ? "" : "disabled"}>${o ? ico : "🔒"}</button>${now ? `<span class="stme">${avx(30)}</span>` : ""}
            <small>${esc(n.name || t("syK_" + n.k))}${d && n.k !== "chest" ? ` <span class="ssst">${"★".repeat(st)}</span>` : ""}</small></div>`; }).join("") || `<p class="muted c">${esc(t("syNoNodes"))}</p>`}</div></div>`;
    wireTop();
    ov.querySelectorAll("[data-ss]").forEach(b => b.onclick = () => { S.sub = b.dataset.ss; drawWorld(); });
    ov.querySelectorAll("[data-sn]").forEach(b => b.onclick = () => play(w, sub, L[+b.dataset.sn]));
  }

  /* ======================= JUGAR Y GUARDAR ======================= */
  async function play(w, sub, n) {
    const c = cfg(), lv = livesNow(w);
    if (lv.mode === "global" && lv.n <= 0 && ["lesson", "read", "listen", "test", "boss"].includes(n.k)) return toast(t("ssNoLives", { m: Math.ceil(lv.next / 60000) }), true);
    const hearts = lv.mode === "none" ? 0 : lv.n;
    const base = { title: n.name || t("syK_" + n.k), tildeFrom: c.tildeFrom, langB: c.langB, pool: C.allItems(w), getImg, stars: c.stars, hearts, onEnd: r => save(w, sub, n, r, lv) };
    if (n.k === "lesson" || n.k === "read" || n.k === "listen")
      return VDLesson.play(Object.assign(base, { items: JSON.parse(JSON.stringify(vals(n.items))), kind: n.k, text: n.text, audio: n.k === "listen" ? { text: n.text, lang: n.lang || "es", yt: n.yt, a: n.a, b: n.b } : null }));
    if (n.k === "test") { const k = n.pi + 1; return VDLesson.play(Object.assign(base, { title: "🏁 P" + k, items: C.testItems(w, k, w.final.tests[k - 1]), kind: "test", requeue: false })); }
    if (n.k === "boss") { const b = w.final.boss;
      if (b.mode === "test") return VDLesson.play(Object.assign(base, { title: "👹 " + t("stBoss"), items: C.bossItems(w, b.n), kind: "boss", requeue: false, pass: b.pass }));
      return VDLesson.boss(Object.assign(base, { title: t("syBoss_" + b.mode), mode: b.mode, lvl: b.lvl, items: C.bossItems(w, 40), name: t("stBoss") })); }
    if (n.k === "cards") return VDLesson.cards({ title: n.name, cards: vals(n.cards), getImg, onEnd: r => save(w, sub, n, r, lv) });
    if (n.k === "chest") return chest(w, sub, n, lv);
    if (n.k === "game") return game(w, sub, n, lv);
    if (n.k === "video") return video(w, sub, n, lv);
  }
  async function game(w, sub, n, lv) {
    if (!window.EX) return;
    const items = vals(n.items).length ? vals(n.items) : C.subWords(w, sub); if (items.length < 3) return toast(t("syGameFew"), true);
    const imgs = {}; for (const it of items) if (it.img && !imgs[it.img]) { const s = await getImg(it.img); if (s) imgs[it.img] = s; }
    EX.tryPlay({ name: n.name || t("exT_" + n.tpl), tpl: n.tpl, style: "pizarra", lang: "es", items: items.map(x => ({ a: x.a, b: x.b || x.a, img: x.img || "" })), groups: [], text: "", extra: [], diag: { img: "", pins: [] }, opts: {}, imgs }, false,
      r => { const tot = r.tot || (r.ok || 0) + (r.bad || 0), pct = tot ? Math.round(100 * (r.ok || 0) / tot) : 0; save(w, sub, n, { out: "done", pct, ok: r.ok || 0, bad: r.bad || 0, tot, ms: r.ms || 0, d: [] }, lv); });
  }
  async function video(w, sub, n, lv) {
    if (!window.VID || !VID.runTask || !n.vid) return toast(t("syNoVideo"), true);
    const d = await B.get(`story/${T()}/${S.cur.id}/vid/${n.vid}`); if (!d) return toast(t("syNoVideo"), true);
    const ov = document.createElement("div"); ov.className = "slwrap"; ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="svX">✕</button><b>🎬 ${esc(n.name || d.name || "")}</b></div><div class="slmain" id="svBox"></div></div>`;
    document.body.append(ov);
    const close = r => { ov.remove(); save(w, sub, n, r, lv); };
    ov.querySelector("#svX").onclick = () => close({ out: "quit" });
    VID.runTask(ov.querySelector("#svBox"), d, { onEnd: r => { const tot = (r.ok || 0) + (r.bad || 0), pct = tot ? Math.round(100 * (r.ok || 0) / tot) : 100; setTimeout(() => close({ out: "done", pct, ok: r.ok || 0, bad: r.bad || 0, tot, ms: r.ms || 0, d: [] }), 1500); } });
  }
  async function chest(w, sub, n, lv) {
    if (done(n.id)) return toast("🎁 " + t("ssChestDone"));
    if (!cfg().rew) { toast("✔ " + t("ssChestOff")); return save(w, sub, n, { out: "done", pct: 100, ok: 0, bad: 0, tot: 0, ms: 0, stars: 3, passed: true, d: [] }, lv, true); }   // 12.1: recompensas apagadas
    const words = C.subWords(w, "voc"), page = albPage(S.wid), prize = R.chestPrize(S.pme || {}, words, page.c);
    await V.openModal(`<div class="c"><h2>🎁 ${esc(t("ssChestPick"))}</h2><div class="sschests">${[0, 1, 2].map(i => `<button class="sschest" data-ch="${i}">🎁</button>`).join("")}</div><div id="ssPrize"></div></div>
      <div class="mbtns"><button class="btn acc" data-close id="ssChOk" style="display:none">${esc(t("slContinue"))}</button></div>`,
      { onOpen: m => m.querySelectorAll("[data-ch]").forEach(b => b.onclick = () => {
        m.querySelectorAll("[data-ch]").forEach(x => { x.disabled = true; x.classList.toggle("open", x === b); }); b.textContent = "✨";
        const it = prize.item && R.ITEM(prize.item);
        m.querySelector("#ssPrize").innerHTML = `<p class="ssprize">🪙 +${prize.coins}</p>${prize.cromo ? `<div class="cromo r${prize.cromo.r}" id="ssCromo"><b>${esc(prize.cromo.w)}</b><span>${["⚪", "🥈", "🥇"][prize.cromo.r]} ${esc(t("rar" + prize.cromo.r))}</span></div>` : ""}${it ? `<p class="ssprize">🎨 ${esc(t("ssNewItem"))} ${it.slot === "acc" ? it.v : `<span class="ssw0" style="background:${it.slot === "bg" ? it.v : "transparent"};${it.slot === "fr" ? `box-shadow:0 0 0 3px ${it.v}` : ""}"></span>`}</p>` : ""}`;
        m.querySelector("#ssChOk").style.display = ""; try { if (window.GM && GM.kit) { GM.kit.confetti && GM.kit.confetti(); GM.kit.sfx && GM.kit.sfx("win"); } } catch (e) {} }) });
    const pm = S.pme || {}, up = { coins: (pm.coins || 0) + prize.coins };
    if (prize.item) up["inv/" + prize.item] = true;
    try {
      await B.update(`stp/${S.sid}/me`, up); S.pme = Object.assign({}, pm, { coins: up.coins, inv: Object.assign({}, pm.inv, prize.item ? { [prize.item]: true } : {}) });
      if (prize.cromo) { const c = prize.cromo, prev = (page.c || {})[c.k];
        await B.update(`album/${S.sid}/${albKey(S.wid)}`, { m: { name: "🗺 " + w.name, n: words.length }, ["c/" + c.k]: { r: Math.max(c.r, prev ? prev.r || 0 : 0), n: ((prev && prev.n) || 0) + 1, w: c.w, im: c.im || "", at: B.now() } }); }
    } catch (e) { console.error(e); toast(t("saveError"), true); }
    await save(w, sub, n, { out: "done", pct: 100, ok: 0, bad: 0, tot: 0, ms: 0, stars: 3, passed: true, d: [] }, lv, true);
  }
  async function save(w, sub, n, r, lv, noGain) {
    if (!r || r.out === "empty") { draw(); return; }
    const c = cfg(), now = B.now(), id = n.id;
    if (lv && lv.mode === "global" && r.hearts != null && ["lesson", "read", "listen", "test", "boss"].includes(n.k)) await spendLives(w, r.hearts);
    if (r.out === "quit") { draw(); return; }
    let st = r.stars != null ? r.stars : C.starsOf(r.pct || 0, c.stars);
    if (n.k === "boss" && w.final.boss.mode !== "test") st = r.passed ? Math.max(1, st) : 0;
    if (r.out === "hearts") st = 0;
    const prev = S.cur.prog[id] || {};
    const rec = { s: Math.max(prev.s || 0, st), best: Math.max(prev.best || 0, r.pct || 0), last: r.pct || 0, tries: (prev.tries || 0) + 1, err: (prev.err || 0) + (r.bad || 0), ms: (prev.ms || 0) + Math.max(0, Math.round(r.ms || 0)), at: now, w: S.wid, sub, k: n.k };
    const up = {}; up["n/" + id] = rec;
    vals(r.d).forEach(x => { const k = x.t; const o = up["ty/" + k] || Object.assign({ ok: 0, n: 0 }, S.cur.ty[k] || {}); o.n++; if (x.ok) o.ok++; up["ty/" + k] = o; });
    up["me/ms"] = ((S.cur.me || {}).ms || 0) + Math.max(0, Math.round(r.ms || 0)); up["me/at"] = now;
    const stNew = R.streakUpd((S.cur.me || {}).streak, c.streak, now); up["me/streak"] = stNew;
    const lt = R.leitner(S.cur.rv, r.d, S.wid, now); Object.keys(lt).forEach(k => { up["rv/" + k] = lt[k]; });
    const g = noGain ? { xp: 0, coins: 0 } : R.gain(prev.s || 0, st, n.k, n.k === "boss" && !(prev.s >= 1) && st >= 1);      // solo cuenta lo de este intento
    const myXp = ((S.cur.me || {}).xp || 0) + g.xp, wk = R.weekKey(now), wx = (S.cur.me || {}).wx || {}; up["me/xp"] = myXp; up["me/wx"] = { wk, xp: (wx.wk === wk ? wx.xp || 0 : 0) + g.xp };
    S.cur.prog[id] = rec; S.cur.me = Object.assign({}, S.cur.me, { streak: stNew, xp: myXp, wx: up["me/wx"] }); Object.assign(S.cur.rv = S.cur.rv || {}, lt);
    try { await B.update(`stp/${S.sid}/${KEY()}`, up); } catch (e) { console.error(e); toast(t("saveError"), true); }
    S.cur.prog = Object.assign({}, S.cur.prog, { [id]: rec });           // por si el aviso de la base llega antes de completar la escritura
    await profileGain(g, stNew);
    if (c.rank) rankWrite(); 
    draw();
  }
  /* XP, monedas, nivel e insignias (perfil común) */
  async function profileGain(g, stNew) {
    if (!cfg().rew) g = Object.assign({}, g, { coins: 0 });                     // 12.1: sin monedas si el profe apaga las recompensas
    const pm = S.pme || {}, xp = (pm.xp || 0) + g.xp, coins = (pm.coins || 0) + g.coins, L0 = R.levelOf(pm.xp || 0), L1 = R.levelOf(xp);
    const P = Object.values(S.cur.prog), stt = { done: P.filter(x => x.s >= 1 && x.k !== "chest").length, three: P.filter(x => x.s >= 3 && x.k !== "chest").length, stars: P.filter(x => x.k !== "chest").reduce((a, x) => a + (x.s || 0), 0),
      boss: Object.keys(S.cur.prog).filter(k => k.startsWith("boss_") && S.cur.prog[k].s >= 1).length, worlds: vals(S.cur.m.worlds).filter(w => worldPct(w) >= 100).length,
      streak: R.streakNow(stNew, cfg().streak, B.now()), albums: Object.values(S.alb || {}).filter(a => a.m && a.m.n && Object.keys(a.c || {}).length >= a.m.n).length, coins, xp };
    const nb = R.newBadges(pm.badges, stt), up = {};
    if (g.xp) up.xp = xp; if (g.coins) up.coins = coins; nb.forEach(b => { up["badges/" + b] = B.now(); });
    if (!Object.keys(up).length) return;
    try { await B.update(`stp/${S.sid}/me`, up); } catch (e) { console.error(e); }
    S.pme = Object.assign({}, pm, { xp, coins, badges: Object.assign({}, pm.badges, Object.fromEntries(nb.map(b => [b, B.now()]))) });
    if (g.xp || g.coins) toast(`+${g.xp} XP${g.coins ? " · +" + g.coins + " 🪙" : ""}`);
    if (L1 > L0) toast("🎓 " + t("ssLvlUp", { n: L1 }));
    nb.forEach(b => toast(R.badgeIco(b) + " " + t("ssBadgeNew", { b: t("ssB_" + b) })));
  }
  /* clasificación del grupo (solo apodo, avatar y XP de esta historia) */
  function rankWrite() {
    const me = S.cur.me || {}, wk = R.weekKey(B.now());
    B.set(`storyrk/${T()}/${S.cur.id}/${S.s.grp}/${S.sid}`, { u: String(nm()).slice(0, 24), av: (S.s || {}).av || "", xp: me.xp || 0, wk, wxp: (me.wx || {}).wk === wk ? me.wx.xp || 0 : 0, at: B.now() }).catch(e => console.error(e));
  }
  async function ranking() {
    let L = {}; try { L = await B.get(`storyrk/${T()}/${S.cur.id}/${S.s.grp}`) || {}; } catch (e) { console.error(e); }
    const wk = R.weekKey(B.now()), rows = Object.entries(L).map(([sid, x]) => ({ sid, ...x, w: x.wk === wk ? x.wxp || 0 : 0 })).sort((a, b) => b.w - a.w || b.xp - a.xp).slice(0, 15);
    V.openModal(`<h2>🏆 ${esc(t("ssRankT"))}</h2><p class="muted">${esc(t("ssRankH"))}</p><ol class="ssrank">${rows.map(x => `<li class="${x.sid === S.sid ? "me" : ""}">${V.avImg ? V.avImg(x.av, "") : ""}<b>${esc(x.u || "?")}</b><span class="sp"></span><span>${x.w} XP</span><small class="muted">${x.xp} ${esc(t("ssTotal"))}</small></li>`).join("") || `<p class="muted">—</p>`}</ol>
      <div class="mbtns"><button class="btn acc" data-close>${esc(t("close"))}</button></div>`);
  }
  /* 🔁 Repasar: lo que toca según las cajas de Leitner, de los mundos abiertos */
  async function review() {
    const keys = R.dueKeys(S.cur.rv, B.now()); if (!keys.length) return toast(t("ssNoReview"));
    const wanted = new Set(keys), found = [], meta = vals(S.cur.m.worlds).filter(w => S.cur.open[w.id]);
    for (const wm of meta) { const w = await world(wm.id); if (!w) continue; C.allItems(w).forEach(q => { const k = VDLesson.keyOf(q); if (wanted.has(k) && !found.some(f => f.k === k)) found.push({ k, q, w: wm.id }); }); }
    const pick = found.slice(0, 12); if (!pick.length) return toast(t("ssNoReview"));
    const c = cfg(), w0 = await world(pick[0].w);
    VDLesson.play({ title: "🔁 " + t("syRepasar"), items: pick.map(x => JSON.parse(JSON.stringify(x.q))), kind: "lesson", hearts: 0, tildeFrom: c.tildeFrom, langB: c.langB, pool: C.allItems(w0), getImg, stars: c.stars,
      onEnd: async r => { if (!r || r.out !== "done") return draw(); const now = B.now(), up = {};
        vals(r.d).forEach(x => { const f = pick.find(p => p.k === x.k); const o = R.leitner(S.cur.rv, [x], f ? f.w : "", now); Object.assign(up, Object.fromEntries(Object.entries(o).map(([k, v]) => ["rv/" + k, v]))); Object.assign(S.cur.rv, o); });
        const g = { xp: 2 * (r.ok || 0), coins: 0 }, wk = R.weekKey(now), wx = (S.cur.me || {}).wx || {}; up["me/xp"] = ((S.cur.me || {}).xp || 0) + g.xp; up["me/wx"] = { wk, xp: (wx.wk === wk ? wx.xp || 0 : 0) + g.xp }; S.cur.me = Object.assign({}, S.cur.me, { xp: up["me/xp"], wx: up["me/wx"] });
        try { await B.update(`stp/${S.sid}/${KEY()}`, up); } catch (e) { console.error(e); } await profileGain(g, (S.cur.me || {}).streak); if (c.rank) rankWrite(); draw(); } });
  }
  /* 🎨 avatar por capas, tienda e insignias */
  async function avatarShop() {
    let tab = "bg", pend = null;
    await V.openModal(`<div id="ssShop"></div>`, { wide: true, onOpen: (m) => {
      const wear = async it => { await B.update(`stp/${S.sid}/me/avx`, { [it.slot]: it.id }); S.pme.avx = Object.assign({}, S.pme.avx, { [it.slot]: it.id }); drawShop(); draw(); meList(); };
      const drawShop = () => {
        const pm = S.pme || {}, eq = pm.avx || {}, ls = R.levelSpan(pm.xp || 0), c = S.cur ? cfg() : null, lv = S.cur ? livesNow(null) : null;
        const canLives = c && c.shop && c.shop.lives && lv && lv.mode === "global" && lv.n < lv.max;
        m.querySelector("#ssShop").innerHTML = `<div class="row c">${avx(84)}<div><h2 style="margin:0">${esc(nm())}</h2><p style="margin:4px 0">${esc(t("ssLvl", { n: ls.L }))} · ${pm.xp || 0} XP <span class="xpbar"><i style="width:${ls.pct}%"></i></span></p><p style="margin:0">🪙 <b>${pm.coins || 0}</b></p></div></div>
          <div class="subtabs" style="justify-content:center">${["bg", "fr", "acc", "badges"].map(k => `<button class="tab${tab === k ? " on" : ""}" data-tb="${k}">${esc(t("ssT_" + k))}</button>`).join("")}</div>
          ${tab === "badges" ? `<div class="ssbadges">${R.BADGES.map(([id, ico]) => `<div class="ssbadge${(pm.badges || {})[id] ? " on" : ""}"><span>${ico}</span><b>${esc(t("ssB_" + id))}</b><small>${esc(t("ssBh_" + id))}</small></div>`).join("")}</div>`
          : `<div class="ssitems">${R.SHOP[tab].map(([id, v, price, need]) => { const own = R.owns(pm, id), on = (eq[tab] || (tab === "bg" ? "b0" : tab === "fr" ? "f0" : "a0")) === id;
              const sw = tab === "acc" ? `<span class="ssw0 big">${v || "∅"}</span>` : `<span class="ssw0 big" style="background:${tab === "bg" ? v : "#24365f"};${tab === "fr" && v !== "none" ? `box-shadow:0 0 0 4px ${v}` : ""}"></span>`;
              return `<button class="ssitem${on ? " on" : ""}${own ? "" : " lock"}" data-it="${id}">${sw}<small>${on ? "✔ " + esc(t("ssWorn")) : own ? esc(t("ssWear")) : need ? "🔒 " + esc(t("ssB_" + need)) : "🪙 " + price}</small></button>`; }).join("")}</div>`}
          ${pend ? `<div class="row c ssbuy"><span>${esc(t("ssBuyQ", { n: R.ITEM(pend).price }))}</span><button class="btn acc" id="ssBuyOk">🪙 ${R.ITEM(pend).price}</button><button class="btn small" id="ssBuyNo">✕</button></div>` : ""}
          ${canLives ? `<div class="row c" style="margin-top:10px"><button class="btn" id="ssBuyLife">❤ +1 · 🪙 ${c.shop.price}</button></div>` : ""}`;
        m.querySelectorAll("[data-tb]").forEach(b => b.onclick = () => { tab = b.dataset.tb; drawShop(); });
        m.querySelectorAll("[data-it]").forEach(b => b.onclick = async () => { const it = R.ITEM(b.dataset.it), pm2 = S.pme || {};
          if (!R.owns(pm2, it.id)) { if (it.need) return toast("🔒 " + t("ssNeedBadge", { b: t("ssB_" + it.need) }), true); if ((pm2.coins || 0) < it.price) return toast(t("ssNoCoins"), true);
            pend = it.id; drawShop(); return; }
          pend = null; await wear(it); });
        const bo = m.querySelector("#ssBuyOk"); if (bo) bo.onclick = async () => { const it = R.ITEM(pend), pm2 = S.pme || {}; pend = null; if ((pm2.coins || 0) < it.price) return toast(t("ssNoCoins"), true);
          await B.update(`stp/${S.sid}/me`, { coins: (pm2.coins || 0) - it.price, ["inv/" + it.id]: true });
          S.pme = Object.assign({}, pm2, { coins: (pm2.coins || 0) - it.price, inv: Object.assign({}, pm2.inv, { [it.id]: true }) }); await wear(it); };
        const bn = m.querySelector("#ssBuyNo"); if (bn) bn.onclick = () => { pend = null; drawShop(); };
        const bl = m.querySelector("#ssBuyLife"); if (bl) bl.onclick = async () => { const pm2 = S.pme || {}, price = cfg().shop.price; if ((pm2.coins || 0) < price) return toast(t("ssNoCoins"), true);
          const l = livesNow(null); await B.update(`stp/${S.sid}/me`, { coins: (pm2.coins || 0) - price }); S.pme.coins = (pm2.coins || 0) - price;
          await B.update(PP("me"), { lives: { n: Math.min(l.max, l.n + 1), at: l.at } }); S.cur.me.lives = { n: Math.min(l.max, l.n + 1), at: l.at }; toast("❤ +1"); drawShop(); draw(); };
      };
      drawShop(); } });
  }
  /* las pruebas y el jefe llevan el id del mundo (p0_w1, boss_w1) para no mezclar mundos */

  return { meRender, meList, stuOff, openStory, closeStory, _S: S };
};
