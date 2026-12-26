/* VD Manager · 🗺 Historia del ALUMNO (Fase 12C). Lee la copia publicada por el profe y guarda el progreso.
   Datos (raíz):
     storyl/{t}/{grp}/{stId}          {name, curso, at}                 índice de historias de un grupo (lo escribe el profe al publicar)
     story/{t}/{stId}/m               meta {fmt:2, name, curso, groups, cfg, worlds:[{id, name, ico, col, lib?, lives?, et:[{id, name?, ico, fin?, ids:[pasos que cuentan], op:[los demás], bs:[jefes]}]}], v, at}   (18A)
                                      sin fmt = publicada con la web anterior: {…, worlds:[{id, …, ord:[subs], n:{sub: nº de pasos}}]}. También se juega: se convierte en memoria (story-core.js).
     story/{t}/{stId}/w/{wId}         mundo completo (pasos con preguntas; las flashcards llevan su baraja en «cards»)
     story/{t}/{stId}/vid/{vid}       copia de los vídeos {name, vid, imgs}
     story/{t}/{stId}/open/{grp}/{wId} true = mundo abierto para ese grupo
     storyimg/{t}/{stId}/{img}        imágenes
     stp/{sid}/{t}_{stId}/n/{nodeId}  progreso {s: estrellas (mejor), best %, last %, tries, err, ms (tiempo activo), at}
                                      en una 📜 teoría, además sal (salidas de la pantalla protegida) y lec (tiempo de lectura, ms)
     stp/{sid}/{t}_{stId}/et/{wId}_{etId}  fecha en que superó la etapa · et/{wId} = todo el mundo. Lo superado queda superado, aunque el profe añada pasos (18A)
     stp/{sid}/{t}_{stId}/ty/{tipo}   aciertos por tipo de pregunta {ok, n}
     stp/{sid}/{t}_{stId}/q/{clave}   por pregunta, para las estadísticas (v0.43-b2): {t: tipo, lv: nivel, e: 1 escrita | 0 elegida, f: 1 si acertó la primera vez que la vio, n: veces, ok: aciertos, at, pt?: punto que practica}
     stp/{sid}/{t}_{stId}/me          {lives:{n, at}, ms, at}
   Reglas: database.rules.json (story, storyimg, storyl, stp). */
window.VDStoryStudent = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast } = V;
  const C = window.VDStoryCore, VI = window.VDStoryVista(V), vals = C.vals, R = window.VDRewards;
  if (window.VDLesson) VDLesson.setT(t, () => V.lang ? V.lang() : "es");
  const S = { sid: "", s: null, key: "", offL: null, list: {}, cur: null, offs: [], wcache: {}, imgc: {}, ov: null, view: "map", wid: "", et: "", pme: {}, offMe: null, alb: {}, offAlb: null, hwc: {}, hwOff: {}, memo: {} };

  /* ---------- «Mi perfil»: lista de historias del grupo ---------- */
  function meRender(sid, s) {
    S.sid = sid; S.s = s;
    const key = s && s.t && s.grp ? `storyl/${s.t}/${s.grp}` : "";
    if (key !== S.key) {
      if (S.offL) { try { S.offL(); } catch (e) {} }
      Object.values(S.hwOff).forEach(f => { try { f(); } catch (e) {} }); S.hwOff = {}; S.hwc = {};
      S.key = key; S.list = {}; S.offL = key ? B.on(key, v => { S.list = v || {}; deberes(); meList(); }) : null;
    }
    if (sid && !S.offMe) { S.offMe = B.on(`stp/${sid}/me`, v => { S.pme = v || {}; meList(); draw(); }); S.offAlb = B.on(`album/${sid}`, v => { S.alb = v || {}; draw(); }); }
    meList();
  }
  /* deberes de cada historia, al momento: antes se leían una sola vez y uno nuevo no salía hasta volver a entrar */
  function deberes() {
    Object.keys(S.hwOff).filter(id => !S.list[id]).forEach(id => { try { S.hwOff[id](); } catch (e) {} delete S.hwOff[id]; delete S.hwc[id]; });
    Object.keys(S.list).filter(id => !S.hwOff[id] && S.s && S.s.t).forEach(id => { S.hwOff[id] = () => {}; const f = B.on(`story/${S.s.t}/${id}/hw`, v => { S.hwc[id] = v || {}; meList(); }); S.hwOff[id] = typeof f === "function" ? f : () => {}; });
  }
  function meList() {
    const el = $("meStList"); if (!el) return;
    const L = Object.entries(S.list || {}).sort((a, b) => ORD.cmp(String(a[1].curso || ""), String(b[1].curso || "")));
    const pm = S.pme || {}, ls = R.levelSpan(pm.xp || 0), nb = Object.keys(pm.badges || {}).length;
    el.innerHTML = (L.length ? `<div class="meprof">${avx(34)}<b>${esc(t("ssLvl", { n: ls.L }))}</b><span class="xpbar"><i style="width:${ls.pct}%"></i></span><span>🪙 ${pm.coins || 0}</span><span>🎖 ${nb}</span><button class="btn small" id="meAvx">🎨 ${esc(t("ssMyAv"))}</button></div>` : "")
      + (L.length ? L.map(([id, x]) => {
        const nh = vals(S.hwc[id] || {}).filter(h => h && (h.g || {})[S.s.grp] && (h.dueAt || 0) > B.now()).length;
        return `<button class="btn mestory" data-sst="${id}">🗺 <b>${esc(x.name || "")}</b>${nh ? ` <span class="sschip">📝 ${esc(t("ssHwN", { n: nh }))}</span>` : ""}<span class="sp"></span>▶</button>`; }).join("") : `<p class="muted">${esc(t("ssNone"))}</p>`);
    const ab = el.querySelector("#meAvx"); if (ab) ab.onclick = () => avatarShop();
    el.querySelectorAll("[data-sst]").forEach(b => b.onclick = () => openStory(b.dataset.sst));
  }
  function stuOff() { [S.offL, S.offMe, S.offAlb, ...Object.values(S.hwOff)].forEach(f => { if (f) { try { f(); } catch (e) {} } }); S.offL = S.offMe = S.offAlb = null; S.key = ""; S.list = {}; S.pme = {}; S.alb = {}; S.hwc = {}; S.hwOff = {}; S.memo = {}; closeStory(); }
  const nm = () => (S.s || {}).nick || (S.s || {}).u || "";               // 12F: apodo (si lo hay) o usuario
  const avx = size => R.avHTML(V.avImg ? V.avImg((S.s || {}).av, "") : "", (S.pme || {}).avx, size);

  /* ---------- abrir una historia ---------- */
  const T = () => S.s && S.s.t, KEY = () => `${T()}_${S.cur.id}`, PP = p => `stp/${S.sid}/${KEY()}/${p}`;
  function openStory(stId) {
    closeStory();
    S.cur = { id: stId, m: null, open: {}, prog: {}, me: {}, ty: {}, et: {}, listo: false }; S.view = "map"; S.wid = ""; S.et = ""; S.wcache = {};
    const ov = document.createElement("div"); ov.className = "slwrap ssw"; document.body.append(ov); document.body.classList.add("slopen"); S.ov = ov;
    ov.innerHTML = `<div class="slbox"><p class="muted c">${esc(t("loading"))}</p></div>`;
    const base = `story/${T()}/${stId}`;
    S.offs.push(B.on(base + "/m", v => { if (S.cur.m && v && S.cur.m.v !== v.v) S.wcache = {}; S.cur.m = v; draw(); }));      // vuelta a publicar: los mundos se leen otra vez
    S.offs.push(B.on(`${base}/open/${S.s.grp}`, v => { S.cur.open = v || {}; draw(); }));
    S.offs.push(B.on(`${base}/hw`, v => { S.cur.hw = v || {}; draw(); }));
    S.offs.push(B.on(`stp/${S.sid}/${T()}_${stId}`, v => { v = v || {}; S.cur.prog = v.n || {}; S.cur.me = v.me || {}; S.cur.ty = v.ty || {}; S.cur.rv = v.rv || {}; S.cur.qd = v.q || {}; S.cur.fr = Object.assign({}, S.cur.fr, v.fr); if (!v.n) S.cur.sel = {}; S.cur.et = Object.assign({}, S.cur.sel, v.et); S.cur.listo = true; draw(); }));
  }
  function closeStory() {
    S.offs.forEach(f => { try { f(); } catch (e) {} }); S.offs = [];
    document.querySelectorAll("body>.esfra").forEach(p => p.remove());
    if (S.ov) { S.ov.remove(); S.ov = null; if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen"); }
    S.cur = null;
  }
  /* 18C · escenario publicado y sitio de cada mundo (los mismos aunque solo haya uno abierto) */
  const escK = () => { const m = S.cur && S.cur.m; return m && window.ESC ? ESC.de(m, vals(m.worlds)) : ""; }, sitDe = wid => { const k = escK(); return k ? ESC.asigna(k, vals(S.cur.m.worlds))[wid] : null; };
  const vista = (w, i) => { const k = escK(); if (!k) return {}; const L = i == null ? w.et.flatMap(e => e.nodes) : w.et[i].nodes, u = L.map(n => S.cur.prog[n.id]).filter(x => x && x.at).sort((a, b) => b.at - a.at)[0]; return { esc: k, sit: sitDe(w.id), pose: u && !(u.s >= 1) ? "anima" : "neutra" }; };
  const marcaFr = (wid, n) => { if (((S.cur.fr || {})[wid] || 0) >= n) return; S.cur.fr = Object.assign({}, S.cur.fr, { [wid]: n }); B.update(PP("fr"), { [wid]: n }).catch(e => console.error(e)); };
  /* 💬 al llegar: una vez y solo en los mundos que aún no ha empezado · tocando a la guía, otra vez */
  function llega(w) { if (!w.fr || !w.fr.in || !S.cur.listo || (S.cur.fr || {})[w.id] || Object.values(S.cur.prog).some(x => x && x.w === w.id)) return; marcaFr(w.id, 1); VI.frase({ k: escK(), f: w.fr.in, rev: w.fr.ok, tit: w.name, pose: "saluda" }); }
  function otraVez(w) { const f = w.fr || {}, fin = ((S.cur.fr || {})[w.id] || 0) >= 2 && f.fin, dos = () => fin && VI.frase({ k: escK(), f: fin, rev: f.ok, tit: w.name, pose: "celebra" }); if (f.in) VI.frase({ k: escK(), f: f.in, rev: f.ok, tit: w.name, pose: "saluda", fin: dos }); else dos(); }
  const cfg = () => C.normCfg((S.cur && S.cur.m && S.cur.m.cfg) || {});
  async function world(wid) {
    if (S.wcache[wid] != null) return S.wcache[wid] || null;
    const c = S.cur, W = S.wcache, w = await B.get(`story/${T()}/${c.id}/w/${wid}`); W[wid] = w ? Object.assign(C.normWorld(w, wid), { id: wid }) : false; return S.cur === c ? W[wid] || null : null;      // false = ya no existe: no se vuelve a pedir
  }
  async function getImg(k) {
    if (!k) return ""; if (S.imgc[k] != null) return S.imgc[k];
    try { S.imgc[k] = await B.get(`storyimg/${T()}/${S.cur.id}/${k}`) || ""; } catch (e) { S.imgc[k] = ""; }
    return S.imgc[k];
  }

  /* ---------- estado (js/story-core.js): qué está hecho, abierto y superado ---------- */
  const nueva = () => (S.cur.m || {}).fmt === 2;
  /* etapas de un mundo con los pasos que cuentan: de lo publicado; si es del formato anterior, del mundo ya convertido (o null si aún no se ha leído) */
  function etsDe(wm) {
    if (nueva()) return vals(wm.et); const w = S.wcache[wm.id]; if (w) return w._et || (w._et = w.et.map(e => ({ id: e.id, name: e.name, ico: e.ico, fin: e.fin, ids: C.cuentan(e).map(n => n.id), op: e.nodes.filter(C.opcional).map(n => n.id), bs: e.nodes.filter(n => n.k === "boss").map(n => n.id) })));
    if (w !== false) pide(wm.id); return null;
  }
  const pide = wid => { S.pidiendo = S.pidiendo || {}; const c = S.cur, k = c.id + wid; if (S.pidiendo[k]) return; S.pidiendo[k] = true; world(wid).catch(e => { console.error(e); }).then(() => { delete S.pidiendo[k]; if (S.cur === c && S.wcache[wid] != null) draw(); }); };
  const worldPct = wm => { const L = etsDe(wm); return L ? C.avance(wm.id, L, S.cur.prog, S.cur.et).pct : 0; };
  /* sellos que faltan (etapas y mundos ya terminados). Se guardan al abrir la historia y al terminar un paso */
  function faltan(prog, ahora) { const out = {}; vals((S.cur.m || {}).worlds).filter(w => S.cur.open[w.id]).forEach(wm => { const L = etsDe(wm); if (L) Object.assign(out, C.sellos(wm.id, L, prog, S.cur.et, ahora)); }); return out; }
  function sella() {
    if (!S.cur.listo || !S.cur.m) return; const x = faltan(S.cur.prog, B.now()); if (!Object.keys(x).length) return;
    S.cur.sel = Object.assign({}, S.cur.sel, x); S.cur.et = Object.assign({}, S.cur.et, x); B.update(PP("et"), x).catch(e => console.error(e));
  }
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
    const w = S.wcache[h.w]; if (w == null) { pide(h.w); return null; }
    return C.hwStat(h, w || null, S.cur.prog, S.cur.et);
  }
  function hwBanner() {
    const now = B.now(), L = myHw().filter(([, h]) => (h.dueAt || 0) > now - 3 * 864e5); if (!L.length) return "";
    const wn = id => { const w = vals((S.cur.m || {}).worlds).find(x => x.id === id); return w ? w.ico + " " + w.name : ""; }, sn = h => { const w = vals((S.cur.m || {}).worlds).find(x => x.id === h.w), L = w && (nueva() ? vals(w.et) : etsDe(w)), e = L && L.find(x => x.id === h.sub); return e ? VI.etName({ et: L }, e) : C.BASE_ET.includes(h.sub) ? VI.etName(null, { id: h.sub }) : ""; };
    return `<div class="sshw">${L.map(([id, h]) => { const r = hwStat(h), late = now > h.dueAt;
      return `<div class="sshwi${r && r.ok ? " ok" : late ? " late" : ""}" data-hw="${esc(id)}">📝 <b>${esc(h.title)}</b> <small>${esc(wn(h.w))}${h.sub && sn(h) ? " · " + esc(sn(h)) : ""}${r && r.gone ? " · " + esc(t(S.wcache[h.w] ? "sstHwGone" : "sstHwGoneW")) : ""} · ${esc(h.goal === "stars" ? t("sstHwGoalS", { n: h.n }) : t("sstHwGoalA"))} · ⏰ ${new Date(h.dueAt).toLocaleString(V.locale ? V.locale() : undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small>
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
      { onOpen: m => { m.querySelector("#srImg").onclick = async () => { const bl = await R.reportPNG(r, null, V.locale && V.locale()); const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = "informe-" + new Date(r.at).toISOString().slice(0, 10) + ".png"; document.body.append(a); a.click(); setTimeout(() => a.remove(), 500); }; } });
  }
  /* ======================= PINTAR ======================= */
  function draw() {
    const ov = S.ov; if (!ov || !S.cur) return;
    if (document.querySelector(".slwrap:not(.ssw)")) return;                // hay una lección abierta encima
    const m = S.cur.m;
    if (!m) { ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="ssX">✕</button></div><p class="c">${esc(t("ssGone"))}</p></div>`; ov.querySelector("#ssX").onclick = closeStory; return; }
    sella(); if (S.view !== "map" && S.wid) return drawWorld();
    const W = vals(m.worlds), lv = livesNow(null);
    ov.innerHTML = `<div class="slbox ssbox">${top(m.name, lv)}${hwBanner()}
      ${VI.mapa(W, { esc: escK(), av: avx(30), abierto: w => !!S.cur.open[w.id], pct: worldPct, extra: w => (bossWon(w) ? " · 👑" : "") + (albumFull(w.id) ? " · 🏅" : "") })}<div class="row c ssrepbar"><button class="btn" id="ssRepSend">📤 ${esc(t("ssRepSend"))}</button></div></div>`;
    ov.classList.toggle("conesc", !!escK()); wireTop(); ov.querySelector("#ssRepSend").onclick = () => sendReport();
    const n0 = S.pinta !== "map"; S.pinta = "map"; ov.classList.remove("camino"); if (n0) ov.querySelector(".slbox").classList.add("entra"); if (escK() && n0) { const q = ov.querySelector(".eci.now"); if (q && q.offsetTop > innerHeight * .7) q.scrollIntoView({ block: "center" }); }
    ov.querySelectorAll("[data-sw]").forEach(b => b.onclick = () => { if (!S.cur.open[b.dataset.sw]) return toast("🔒 " + t("ssLockedW"), true); S.view = "world"; S.wid = b.dataset.sw; S.et = ""; ov.scrollTop = 0; draw(); });
  }
  /* 👑 al ganar a todos los jefes del mundo */
  const bossWon = wm => { const b = (etsDe(wm) || []).flatMap(e => vals(e.bs)); return b.length > 0 && b.every(id => C.hecho(S.cur.prog, id)); };
  const albKey = wid => `st_${S.cur.id}_${wid}`, albPage = wid => (S.alb || {})[albKey(wid)] || {};
  const albumFull = wid => { const a = albPage(wid); return a.m && a.m.n && Object.keys(a.c || {}).length >= a.m.n; };
  function top(title, lv) {
    const s = S.s || {};
    const pm = S.pme || {}, ls = R.levelSpan(pm.xp || 0), sk = cfg().streak, stk = R.streakNow((S.cur.me || {}).streak, sk, B.now()), due = R.dueKeys(S.cur.rv, B.now()).length;
    return `<div class="sltop sstop"><button class="slx" id="ssX" title="${esc(t("slBack"))}">✕</button><button class="ssavb" id="ssAv" title="${esc(t("ssMyAv"))}">${avx(38)}</button>
      <span class="sslv"><b class="ssname">${esc(nm())}</b><small>${esc(t("ssLvl", { n: ls.L }))} <span class="xpbar"><i style="width:${ls.pct}%"></i></span></small></span><span class="sp"></span>
      <span class="sschip">⭐ ${totalStars()}</span>${cfg().rew ? `<span class="sschip sscoin">🪙 ${pm.coins || 0}</span>` : ""}${sk.mode !== "none" ? `<span class="sschip" title="${esc(t("syStreak"))}">🔥 ${stk}${sk.mode === "week" ? ` <small>${Math.min(sk.n, (S.cur.me.streak || {}).wk === R.weekKey(B.now()) ? (S.cur.me.streak || {}).wn || 0 : 0)}/${sk.n}</small>` : ""}</span>` : ""}
      <span class="sschip" id="ssLives">❤ ${lv.mode === "none" ? "∞" : lv.n}${lv.mode === "global" && lv.next ? ` <small>+1 ${Math.ceil(lv.next / 60000)}′</small>` : ""}</span>
      <button class="btn small" id="ssRep" ${due ? "" : "disabled"}>🔁 ${esc(t("syRepasar"))}${due ? ` <b>${due}</b>` : ""}</button>${cfg().rank ? `<button class="btn small" id="ssRank">🏆</button>` : ""}</div>${title ? `<h2 class="c ssh">🗺 ${esc(title)}</h2>` : ""}`;
  }
  function wireTop() { S.ov.querySelector("#ssX").onclick = atras;
    S.ov.querySelector("#ssAv").onclick = () => cfg().rew ? avatarShop() : toast("🎨 " + t("ssShopOff")); S.ov.querySelector("#ssRep").onclick = () => review();
    const rk = S.ov.querySelector("#ssRank"); if (rk) rk.onclick = () => ranking(); }

  /* camino → etapas (si hay más de una) → mapa → fuera */
  function atras() { if (S.view === "et" && !S.sola) { S.view = "world"; S.et = ""; } else if (S.view !== "map") S.view = "map"; else return closeStory(); S.ov.scrollTop = 0; draw(); }
  /* fallo 52: acabada una subetapa, el paso a la siguiente (la primera abierta sin acabar que viene detrás; si no queda ninguna, el Mundo) */
  function sigue(w, e, P, M) {
    if (S.sola || !C.terminada(w.id, e, P, M)) return ""; const L = VI.visibles(w), i = L.indexOf(e), n = L.slice(i + 1).concat(L.slice(0, i)).find(x => C.etAbierta(w, w.id, w.et.indexOf(x), P, M) && !C.terminada(w.id, x, P, M));
    return `<div class="sssig">${n ? `<button class="btn acc big" data-ss="${esc(n.id)}">${esc(t("ssSig"))}: ${esc(n.ico)} ${esc(VI.etName(w, n))} ➜</button>` : ""}</div>`;
  }
  async function drawWorld() {
    const ov = S.ov, wid = S.wid, wm = vals(S.cur.m.worlds).find(x => x.id === wid);
    if (!wm || !S.cur.open[wid]) { S.view = "map"; return draw(); }
    const w = await world(wid); if (!w || !S.ov || S.view === "map" || S.wid !== wid) { if (w === null && S.ov && S.wid === wid && S.wcache[wid] === false) { S.view = "map"; draw(); } return; }
    if (document.querySelector(".slwrap:not(.ssw)")) return;
    const L = VI.visibles(w), P = S.cur.prog, M = S.cur.et; S.sola = L.length === 1; if (S.sola) { S.view = "et"; S.et = L[0].id; }      // con una sola etapa, esa pantalla se salta
    const i = S.view === "et" ? w.et.findIndex(e => e.id === S.et) : -1; if (i < 0) S.view = "world"; const e = w.et[i];
    ov.innerHTML = `<div class="slbox ssbox">${top("", livesNow(w))}<h2 class="c ssh">${esc(w.ico)} ${esc(w.name)}</h2>${e ? (S.sola ? "" : `<h3 class="c ssh sseth">${esc(e.ico)} ${esc(VI.etName(w, e))}${C.terminada(wid, e, P, M) ? " ✔" : ""}</h3>`) + VI.camino(w, i, Object.assign({ P, M, av: avx(30), fin: C.terminada(wid, e, P, M) }, vista(w, i))) + sigue(w, e, P, M) : VI.etapas(w, Object.assign({ P, M }, vista(w)))}</div>`;
    const nueva1 = S.pinta !== S.view + wid + S.et; S.pinta = S.view + wid + S.et; ov.classList.toggle("conesc", !!escK()); ov.classList.toggle("camino", !!e && !!escK()); if (nueva1) ov.querySelector(".slbox").classList.add("entra"); wireTop();
    if (escK()) { VI.listoE(ov, nueva1); ov.querySelectorAll("[data-esfr]").forEach(b => b.onclick = () => otraVez(w)); } llega(w);
    ov.querySelectorAll("[data-ss]").forEach(b => b.onclick = () => { S.view = "et"; S.et = b.dataset.ss; ov.scrollTop = 0; drawWorld(); });
    ov.querySelectorAll("[data-sn]").forEach(b => b.onclick = () => play(w, e, e.nodes.find(n => n.id === b.dataset.sn)));
  }

  /* ======================= JUGAR Y GUARDAR ======================= */
  const VIDAS = ["lesson", "read", "listen", "test", "boss"];                                    // las que gastan vidas. La 📜 teoría se puede hacer sin vidas
  async function play(w, e, n) {
    if (!n) return; const c = cfg(), lv = livesNow(w), wid = S.wid, ya = S.cur.prog[n.id] || {}, sal0 = ya.sal || 0, mk = S.cur.id + n.id;
    if (lv.mode === "global" && lv.n <= 0 && VIDAS.includes(n.k)) return toast(t("ssNoLives", { m: Math.ceil(lv.next / 60000) }), true);
    return VI.jugar({ w, e, n, c, hearts: lv.mode === "none" ? 0 : lv.n, vidas: lv.mode === "global", getImg, fin: finDe(w, n, lv, ya), done: r => save(w, e, n, r, lv), retry: async p => { await p; if (S.cur && S.wid === wid) play(w, e, n); },      // ↻ Repetir pasa otra vez por aquí: sin vidas no se repite
      hecha: ya.s >= 1, sal0, memo: S.memo[mk] = S.memo[mk] || {}, onTry: r => intento(e, n, r, sal0), onVida: () => { const l = livesNow(w); spendLives(w, l.n - 1); },
      onSalida: tot => { S.cur.prog[n.id] = Object.assign({}, S.cur.prog[n.id], { sal: tot, w: wid, sub: e.id, k: n.k }); B.update(PP("n/" + n.id), { sal: tot, w: wid, sub: e.id, k: n.k }).catch(x => console.error(x)); },
      cards: (x, fin, base) => VDLesson.cards(Object.assign(base, { title: n.name, cards: vals(n.cards) })), chest: () => chest(w, e, n, lv),
      video: async (x, fin, base) => VI.verVideo(n, n.vid ? await B.get(`story/${T()}/${S.cur.id}/vid/${n.vid}`) : null, base, fin) });
  }
  /* v0.44-b5: lo que enseñan los finales (js/finales.js). Solo calcula lo mismo que después guarda save(); aquí no se escribe nada */
  function finDe(w, n, lv, ya) {
    const c = cfg(), now = () => B.now(), k = c.streak;
    return Object.assign({
      superaCiudad: st => !!escK() && st >= 1 && !!faltan(Object.assign({}, S.cur.prog, { [n.id]: Object.assign({}, ya, { s: Math.max(ya.s || 0, st), w: S.wid }) }), now())[S.wid],
      repaso: () => review(),
      gana: st => { const g = R.gain(ya.s || 0, st, n.k, n.k === "boss" && !(ya.s >= 1) && st >= 1); return c.rew ? g : { xp: g.xp }; },
      racha: () => { if (!k || k.mode === "none") return null; const st = R.streakUpd((S.cur.me || {}).streak, k, now()), hoy = new Date(now()), lun = new Date(hoy); lun.setDate(hoy.getDate() - (hoy.getDay() + 6) % 7);
        const si = new Set(vals(S.cur.prog).filter(x => x.at).map(x => R.dayKey(x.at))); si.add(R.dayKey(hoy)); const dias = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = new Date(lun); d.setDate(lun.getDate() + i); return { l: d.toLocaleDateString(V.locale ? V.locale() : undefined, { weekday: "narrow" }).toUpperCase(), si: si.has(R.dayKey(d)), hoy: R.dayKey(d) === R.dayKey(hoy) }; });
        return { modo: k.mode, n: R.streakNow(st, k, now()), van: Math.min(st.wn || 0, k.n), meta: k.n, dias: k.mode === "day" && k.skipWe ? dias.slice(0, 5) : dias }; },
      recarga: () => lv.mode === "global" ? (lv.n < lv.max && lv.next ? lv.next : lv.R) : 0,
      repasar: lv.mode === "global" && R.dueKeys(S.cur.rv, now()).length ? () => review() : null
    }, VI.finE(escK(), w, sitDe(w.id)));
  }
  const sumTy = (r, up) => { vals(r.d).forEach(x => { const o = up["ty/" + x.t] || Object.assign({ ok: 0, n: 0 }, S.cur.ty[x.t] || {}); o.n++; if (x.ok) o.ok++; up["ty/" + x.t] = o; }); return up; };
  /* datos por pregunta (18B): cada intento suma; «a la primera» se decide una sola vez */
  const datosQ = (L, up, now) => { const Q = S.cur.qd = S.cur.qd || {}; vals(L).forEach(x => { if (!x || !x.k) return; const p = Q[x.k] || {}, r = { t: x.t, lv: x.lv || 1, e: x.e ? 1 : 0, f: p.n ? p.f || 0 : x.ok ? 1 : 0, n: (p.n || 0) + 1, ok: (p.ok || 0) + (x.ok ? 1 : 0), at: now }; if (x.pt) r.pt = x.pt; up["q/" + x.k] = Q[x.k] = r; }); return up; };
  const teoCampos = (prev, r, sal0) => ({ lec: (prev.lec || 0) + Math.max(0, r.lec || 0), sal: Math.max(prev.sal || 0, (sal0 || 0) + (r.sal || 0)) });
  /* cuestionario de una teoría suspendido: cuenta el intento, sin XP y sin 🔁 repaso (enseñaría la solución) */
  async function intento(e, n, r, sal0) {
    const now = B.now(), prev = S.cur.prog[n.id] || {}, rec = Object.assign({}, prev, { s: prev.s || 0, best: Math.max(prev.best || 0, r.pct), last: r.pct, tries: (prev.tries || 0) + 1, err: (prev.err || 0) + r.bad, ms: (prev.ms || 0) + r.ms, at: now, w: S.wid, sub: e.id, k: n.k }, teoCampos(prev, r, sal0));
    const up = datosQ(r.d, sumTy(r, { ["n/" + n.id]: rec, "me/ms": ((S.cur.me || {}).ms || 0) + r.ms, "me/at": now }), now); S.cur.prog = Object.assign({}, S.cur.prog, { [n.id]: rec }); S.cur.me = Object.assign({}, S.cur.me, { ms: up["me/ms"] });
    try { await B.update(`stp/${S.sid}/${KEY()}`, up); } catch (x) { console.error(x); toast(t("saveError"), true); }
  }
  async function chest(w, e, n, lv) {
    if (C.hecho(S.cur.prog, n.id)) return toast("🎁 " + t("ssChestDone"));
    if (!cfg().rew) { toast("✔ " + t("ssChestOff")); return save(w, e, n, { out: "done", pct: 100, ok: 0, bad: 0, tot: 0, ms: 0, stars: 3, passed: true, d: [] }, lv, true); }   // 12.1: recompensas apagadas
    const words = C.cromos(w), page = albPage(S.wid), prize = R.chestPrize(S.pme || {}, words, page.c);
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
    await save(w, e, n, { out: "done", pct: 100, ok: 0, bad: 0, tot: 0, ms: 0, stars: 3, passed: true, d: [] }, lv, true);
  }
  async function save(w, e, n, r, lv, noGain) {
    if (!S.cur) return; if (!r || r.out === "empty") { draw(); return; }
    const c = cfg(), now = B.now(), id = n.id, sal0 = (S.cur.prog[id] || {}).sal || 0;
    if (lv && lv.mode === "global" && r.hearts != null && VIDAS.includes(n.k)) await spendLives(w, r.hearts);
    if (r.out === "quit") {
      if (n.k === "teo" && (r.lec || 0) > 1000) { const prev = S.cur.prog[id] || {}, up = Object.assign({ ms: (prev.ms || 0) + r.ms, w: S.wid, sub: e.id, k: n.k }, teoCampos(prev, { lec: r.lec }, 0)); S.cur.prog = Object.assign({}, S.cur.prog, { [id]: Object.assign({}, prev, up) }); B.update(PP("n/" + id), up).catch(x => console.error(x)); }      // ha leído un rato y ha salido
      draw(); return;
    }
    let st = r.stars != null ? r.stars : C.starsOf(r.pct || 0, c.stars);
    if (n.k === "boss") st = r.passed ? Math.max(1, st) : 0;
    if (r.out === "hearts") st = 0;
    const prev = S.cur.prog[id] || {};
    const rec = { s: Math.max(prev.s || 0, st), best: Math.max(prev.best || 0, r.pct || 0), last: r.pct || 0, tries: (prev.tries || 0) + 1, err: (prev.err || 0) + (r.bad || 0), ms: (prev.ms || 0) + Math.max(0, Math.round(r.ms || 0)), at: now, w: S.wid, sub: e.id, k: n.k }; if (n.k === "teo") Object.assign(rec, teoCampos(prev, { lec: r.lec }, sal0));
    const up = {}; up["n/" + id] = rec; sumTy(r, up); datosQ(r.d, up, now);
    const se = faltan(Object.assign({}, S.cur.prog, { [id]: rec }), now); Object.keys(se).forEach(k => { up["et/" + k] = se[k]; }); S.cur.sel = Object.assign({}, S.cur.sel, se); S.cur.et = Object.assign({}, S.cur.et, se);      // etapa superada: queda superada
    up["me/ms"] = ((S.cur.me || {}).ms || 0) + Math.max(0, Math.round(r.ms || 0)); up["me/at"] = now;
    const stNew = R.streakUpd((S.cur.me || {}).streak, c.streak, now); up["me/streak"] = stNew;
    const lt = R.leitner(S.cur.rv, r.rv && r.rv.length ? r.rv : r.d, S.wid, now); Object.keys(lt).forEach(k => { up["rv/" + k] = lt[k]; });
    const g = noGain ? { xp: 0, coins: 0 } : R.gain(prev.s || 0, st, n.k, n.k === "boss" && !(prev.s >= 1) && st >= 1);      // solo cuenta lo de este intento
    const myXp = ((S.cur.me || {}).xp || 0) + g.xp, wk = R.weekKey(now), wx = (S.cur.me || {}).wx || {}; up["me/xp"] = myXp; up["me/wx"] = { wk, xp: (wx.wk === wk ? wx.xp || 0 : 0) + g.xp };
    if (se[S.wid]) finCiudad(w, r, st, prev, n);                                                              // 18C: ciudad superada (antes de guardar: también sin internet)
    S.cur.prog[id] = rec; S.cur.me = Object.assign({}, S.cur.me, { streak: stNew, xp: myXp, wx: up["me/wx"] }); Object.assign(S.cur.rv = S.cur.rv || {}, lt);
    try { await B.update(`stp/${S.sid}/${KEY()}`, up); } catch (e) { console.error(e); toast(t("saveError"), true); }
    S.cur.prog = Object.assign({}, S.cur.prog, { [id]: rec });           // por si el aviso de la base llega antes de completar la escritura
    await profileGain(g, stNew); if (!S.cur) return;
    if (c.rank) rankWrite();
    draw();
  }
  function finCiudad(w, r, st, prev, n) {
    const f = w.fr && w.fr.fin, k = escK(); if (f) marcaFr(w.id, 2); if (!k) { if (f) VI.frase({ k: "", f, rev: w.fr.ok, tit: w.name }); return; }
    S.espera = []; const W = vals(S.cur.m.worlds), s = W[W.findIndex(x => x.id === w.id) + 1], g = R.gain(prev.s || 0, st, n.k, n.k === "boss" && !(prev.s >= 1) && st >= 1);
    VI.ciudad({ k, w, sit: sitDe(w.id), r: { stars: st, pct: r.pct || 0, tot: r.tot || 0 }, gana: cfg().rew ? g : { xp: g.xp }, dice: f, rev: w.fr && w.fr.ok, sig: s ? { n: s.name, ico: s.ico, mon: ESC.mon(k, sitDe(s.id)), ab: !!S.cur.open[s.id] } : null,
      fin: ir => { const L = S.espera || []; S.espera = null; L.forEach(m => V.toast(m)); if (!S.cur || !S.ov) return; if (ir) { S.view = "world"; S.wid = s.id; S.et = ""; } else S.view = "map"; S.ov.scrollTop = 0; draw(); } });
  }
  /* XP, monedas, nivel e insignias (perfil común) */
  async function profileGain(g, stNew) {
    if (!cfg().rew) g = Object.assign({}, g, { coins: 0 });                     // 12.1: sin monedas si el profe apaga las recompensas
    const pm = S.pme || {}, xp = (pm.xp || 0) + g.xp, coins = (pm.coins || 0) + g.coins, L0 = R.levelOf(pm.xp || 0), L1 = R.levelOf(xp);
    const P = Object.values(S.cur.prog), stt = { done: P.filter(x => x.s >= 1 && x.k !== "chest").length, three: P.filter(x => x.s >= 3 && x.k !== "chest").length, stars: P.filter(x => x.k !== "chest").reduce((a, x) => a + (x.s || 0), 0),
      boss: Object.entries(S.cur.prog).filter(([k, x]) => (x.k === "boss" || k.startsWith("boss_")) && x.s >= 1).length, worlds: vals(S.cur.m.worlds).filter(w => worldPct(w) >= 100).length,
      streak: R.streakNow(stNew, cfg().streak, B.now()), albums: Object.values(S.alb || {}).filter(a => a.m && a.m.n && Object.keys(a.c || {}).length >= a.m.n).length, coins, xp };
    const nb = R.newBadges(pm.badges, stt), up = {};
    if (g.xp) up.xp = xp; if (g.coins) up.coins = coins; nb.forEach(b => { up["badges/" + b] = B.now(); });
    if (!Object.keys(up).length) return;
    try { await B.update(`stp/${S.sid}/me`, up); } catch (e) { console.error(e); }
    S.pme = Object.assign({}, pm, { xp, coins, badges: Object.assign({}, pm.badges, Object.fromEntries(nb.map(b => [b, B.now()]))) });
    const toast = m => S.espera ? S.espera.push(m) : V.toast(m);                                             // con el final de la ciudad en pantalla, los avisos esperan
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
    const c = cfg(), w0 = await world(pick[0].w), RG = {}; for (const f of pick) if (!RG[f.w]) RG[f.w] = C.reglaDeQ(await world(f.w), null);
    VDLesson.play({ title: "🔁 " + t("syRepasar"), items: pick.map(x => JSON.parse(JSON.stringify(x.q))), kind: "lesson", hearts: 0, tildeFrom: c.tildeFrom, langB: c.langB, pool: C.allItems(w0), getImg, stars: c.stars, regla: q => { const f = pick.find(x => x.k === VDLesson.keyOf(q)); return f ? RG[f.w](q) : null; },
      onEnd: async r => { if (!r || r.out !== "done") return draw(); const now = B.now(), up = {};
        vals(r.d).forEach(x => { const f = pick.find(p => p.k === x.k); const o = R.leitner(S.cur.rv, [x], f ? f.w : "", now); Object.assign(up, Object.fromEntries(Object.entries(o).map(([k, v]) => ["rv/" + k, v]))); Object.assign(S.cur.rv, o); }); datosQ(r.d, up, now);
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
              const sw = tab === "acc" ? `<span class="ssw0 big">${v || "∅"}</span>` : `<span class="ssw0 big" style="background:${tab === "bg" ? v : "var(--hu)"};${tab === "fr" && v !== "none" ? `box-shadow:0 0 0 4px ${v}` : ""}"></span>`;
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
  return { meRender, meList, stuOff, openStory, closeStory, relang: () => { if (S.ov && S.cur) draw(); }, _S: S };
};
