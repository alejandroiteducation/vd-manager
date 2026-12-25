/* VD Manager · 🗺 Historia · ESTADÍSTICAS DEL PROFESOR, deberes de Historia e informes de progreso (Fase 12E).
   story.js lo arranca: VDStoryStats(V, api) con api = {S, C, VI, qText, go, rerender}.
   18A: los mundos y sus etapas salen de lo PUBLICADO (lo que ven los alumnos), no del borrador; un paso cuenta en la etapa en la que está ahora; el avance y los deberes se calculan igual que en el alumno (js/story-core.js).
   Datos que lee:  story/{t}/{stId}/m y /w (lo publicado) · students (consulta t = profe) · stp/{sid} (progreso de cada alumno) · strep/{t} (informes recibidos)
   Datos que escribe:
     story/{t}/{stId}/hw/{hid}   deber de Historia {title, g:{gid:true}, w, sub (id de la etapa; "" = todo el mundo), goal: "all"|"stars", n, dueAt, at}
                                 (va dentro de la copia publicada: los alumnos lo leen con las reglas de «story»; se marca solo)
     strep/{t}/{rid}             + seen (visto), ok (✔ true / ✘ false), note (comentario del profe)            */
window.VDStoryStats = function (V, api) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox } = V;
  const { S, C, VI } = api, R = window.VDRewards, vals = C.vals;
  const X = { stId: "", grp: "", fw: "", fs: "", tab: "stu", sort: "u", dir: 1, D: {}, loading: false, at: 0, hw: {}, rep: {}, offRep: null, pub: [] };
  const DAY = 864e5, uid = () => V.user.uid, KEYP = () => `${uid()}_${X.stId}`, PUB = p => `story/${uid()}/${p}`;
  const fmtDur = ms => { const s = Math.round((ms || 0) / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : m ? `${m} min` : s ? `${s} s` : "—"; };
  const fmtDay = ms => ms ? new Date(ms).toLocaleDateString(V.locale ? V.locale() : undefined, { day: "numeric", month: "short" }) : "—";
  const fmtWhen = ms => ms ? new Date(ms).toLocaleString(V.locale ? V.locale() : undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
  const toInput = ms => { const d = new Date(ms); return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  /* nombre de una etapa de un mundo (o de una que ya no está) */
  const sn = (w, id) => { const e = w && w.et.find(x => x.id === id); return e ? VI.etName(w, e) : C.BASE_ET.includes(id) ? VI.etName(null, { id }) : ""; };
  const story = () => S.st[X.stId] || {}, cfg = () => C.normCfg(story().cfg);
  const groups = () => (V.groups ? V.groups() : []).filter(g => (story().groups || {})[g.id]);

  /* ---------- informes recibidos (siempre escuchando mientras el profe está dentro) ---------- */
  function on() { off(); X.offRep = B.on(`strep/${uid()}`, v => { X.rep = v || {}; if (S.view === "stats" || S.view === "story" || S.view === "list") api.rerender(); }); }
  function off() { if (X.offRep) { try { X.offRep(); } catch (e) {} } X.offRep = null; X.rep = {}; }
  const unseen = stId => vals(X.rep).filter(r => r && !r.seen && (!stId || r.st === stId)).length;

  /* ---------- carga del progreso de los alumnos ---------- */
  async function load(force) {
    if (X.loading || (!force && Date.now() - X.at < 20000 && X.loadedFor === X.stId)) return;
    X.loading = true; X.loadedFor = X.stId;
    try {
      const st = X.stId, [m, ws] = await Promise.all([B.get(PUB(st + "/m")), B.get(PUB(st + "/w"))]); if (st !== X.stId) { X.loading = false; return; }
      X.pub = vals((m || {}).worlds).filter(x => (ws || {})[x.id]).map(x => Object.assign(C.normWorld(ws[x.id], x.id), { id: x.id })); X.lug = {}; X.pub.forEach(w => w.et.forEach(e => e.nodes.forEach(n => { X.lug[n.id] = X.lug[n.id] || { w, e, n }; })));
      const all = await B.query("students", "t", uid()) || {}, gs = story().groups || {}, D = {};
      await Promise.all(Object.entries(all).filter(([, s]) => s && gs[s.grp]).map(async ([sid, s]) => {
        let p = {}; try { p = await B.get(`stp/${sid}`) || {}; } catch (e) { console.error(e); }
        D[sid] = { sid, s, p: p[KEYP()] || {}, me: p.me || {} }; }));
      X.D = D; X.hw = await B.get(PUB(X.stId + "/hw")) || {}; X.at = Date.now();
    } catch (e) { console.error(e); toast(t("saveError"), true); }
    X.loading = false; api.rerender();
  }
  /* pasos de un mundo (o de una de sus etapas) */
  const nodesOf = (w, sub) => w.et.filter(e => !sub || e.id === sub).flatMap(e => e.nodes.map(n => ({ id: n.id, k: n.k, name: VI.nomPaso(n), sub: e.id, w: w.id })));
  const W = () => X.pub;
  /* dónde está ahora ese paso; si ya no existe, donde se jugó */
  function inScope(id, x) { const L = (X.lug || {})[id], w = L ? L.w.id : x.w, e = L ? L.e.id : x.sub; return (!X.fw || w === X.fw) && (!X.fs || e === X.fs); }
  /* métricas de un alumno con los filtros */
  function metrics(d) {
    const N = Object.entries(d.p.n || {}).filter(([id, x]) => x && inScope(id, x)), lessons = N.filter(([, x]) => x.k !== "chest" && x.k !== "cards");
    const av = W().filter(w => !X.fw || w.id === X.fw).map(w => C.avance(w.id, C.etIds({ et: w.et.filter(e => !X.fs || e.id === X.fs) }), d.p.n, d.p.et)), done = av.reduce((a, x) => a + x.d, 0), tot = av.reduce((a, x) => a + x.tot, 0);
    const stuck = lessons.filter(([, x]) => (x.tries || 0) >= 3 && !(x.s >= 1)).map(([id]) => id);
    const last = Math.max(0, ...N.map(([, x]) => x.at || 0)), lastAll = Math.max(0, d.p.me && d.p.me.at || 0, ...vals(d.p.n).map(x => x.at || 0));
    const why = stuck.length ? t("sstStuckTries", { n: stuck.map(nodeName).join(", ") }) : !lastAll ? t("sstNever") : Date.now() - lastAll > 7 * DAY ? t("sstIdle", { n: Math.floor((Date.now() - lastAll) / DAY) }) : "";
    const RV = vals(d.p.rv).filter(o => o && (!X.fw || o.w === X.fw)), rn = RV.reduce((a, o) => a + (o.rn || 0), 0), rk = RV.reduce((a, o) => a + (o.rk || 0), 0);
    return { ret: rn ? Math.round(100 * rk / rn) : null, rn, rk, u: d.s.nick || d.s.u || "?", real: real(d.sid), blk: !!d.s.blk, grp: d.s.grp, lvl: R.levelOf(d.me.xp || 0), xp: (d.p.me || {}).xp || 0, stars: N.reduce((a, [, x]) => a + (x.s || 0), 0), done, tot, pct: tot ? Math.min(100, Math.round(100 * done / tot)) : 0,
      avg: lessons.length ? Math.round(lessons.reduce((a, [, x]) => a + (x.best || 0), 0) / lessons.length) : null, err: lessons.reduce((a, [, x]) => a + (x.err || 0), 0), tries: lessons.reduce((a, [, x]) => a + (x.tries || 0), 0),
      ms: N.reduce((a, [, x]) => a + (x.ms || 0), 0), last, lastAll, streak: R.streakNow((d.p.me || {}).streak, cfg().streak, Date.now()), why, stuck };
  }
  const real = sid => window.STUD && STUD.realName ? STUD.realName(sid) : "";
  function nodeName(id) { for (const w of W()) { const n = nodesOf(w).find(x => x.id === id); if (n) return `${w.ico} ${n.name}`; } return t("sstGone"); }
  const rows = () => vals(X.D).filter(d => !X.grp || d.s.grp === X.grp).map(d => ({ d, m: metrics(d) }));

  /* ---------- pantalla ---------- */
  function render(el) {
    const s = story(); if (!s.pub) { el.innerHTML = `<p>${esc(t("sstNoPub"))}</p>`; return; }
    if (X.loadedFor !== X.stId) { X.D = {}; X.hw = {}; X.pub = []; X.lug = {}; load(true); }
    const G = groups(), Ws = W();
    if (X.grp && !G.some(g => g.id === X.grp)) X.grp = "";
    if (Ws.length && X.fw && !Ws.some(w => w.id === X.fw)) X.fw = ""; const wf = Ws.find(w => w.id === X.fw) || (Ws.length === 1 ? Ws[0] : null); if (Ws.length && X.fs && !(wf && wf.et.some(e => e.id === X.fs))) X.fs = "";
    const L = rows(), act = L.filter(r => r.m.lastAll && Date.now() - r.m.lastAll < 7 * DAY).length, avgs = L.map(r => r.m.avg).filter(x => x != null);
    const opt = (v, l, cur) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(l)}</option>`;
    const nRep = unseen(X.stId);
    el.innerHTML = `<div class="row"><button class="btn small" id="sstBack">← ${esc(s.name || "")}</button><h2 style="margin:0">📊 ${esc(t("sstTitle"))}</h2><span class="sp"></span>
        <button class="btn small" id="sstRe" title="${esc(t("sstReload"))}">🔄</button><button class="btn small" id="sstCsv">⬇ CSV</button></div>
      <div class="row sstf"><select class="field" id="sstG">${opt("", t("sstAllGroups"), X.grp)}${G.map(g => opt(g.id, g.name, X.grp)).join("")}</select>
        <select class="field" id="sstW">${opt("", t("sstAllWorlds"), X.fw)}${Ws.map(w => opt(w.id, w.ico + " " + w.name, X.fw)).join("")}</select>
        <select class="field" id="sstS" ${wf ? "" : "disabled"} title="${esc(wf ? "" : t("sstPickW"))}">${opt("", t("sstAllSubs"), X.fs)}${wf ? VI.visibles(wf).map(e => opt(e.id, e.ico + " " + VI.etName(wf, e), X.fs)).join("") : ""}</select></div>
      <div class="sstcards"><div><b>${act}/${L.length}</b><small>${esc(t("sstActive"))}</small></div><div><b>${avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length) + " %" : "—"}</b><small>${esc(t("sstAvg"))}</small></div>
        <div><b>${fmtDur(L.length ? L.reduce((a, r) => a + r.m.ms, 0) / L.length : 0)}</b><small>${esc(t("sstTime"))}</small></div>${(() => { const rn = L.reduce((a, r) => a + r.m.rn, 0), rk = L.reduce((a, r) => a + r.m.rk, 0); return `<div title="${esc(t("sstRetH"))}"><b>${rn ? Math.round(100 * rk / rn) + " %" : "—"}</b><small>🧠 ${esc(t("sstRet"))}</small></div>`; })()}<div class="${L.some(r => r.m.why) ? "warn" : ""}"><b>${L.filter(r => r.m.why).length}</b><small>⚠ ${esc(t("sstStuck"))}</small></div></div>
      <div class="subtabs">${[["stu", "👥 " + t("sstTStu")], ["heat", "🟩 " + t("sstTHeat")], ["fail", "❌ " + t("sstTFail")], ["hw", "📝 " + t("sstTHw")], ["rep", "📥 " + t("sstTRep") + (nRep ? ` <b class="sstbadge">${nRep}</b>` : "")]].map(([k, l]) => `<button class="tab${X.tab === k ? " on" : ""}" data-stt="${k}">${l}</button>`).join("")}</div>
      <div id="sstBody">${X.loading && !L.length ? `<p class="muted">⏳ ${esc(t("loading"))}</p>` : body(L)}</div>`;
    $("sstBack").onclick = () => api.go("story"); $("sstRe").onclick = () => load(true); $("sstCsv").onclick = () => csv(L);
    $("sstG").onchange = e => { X.grp = e.target.value; api.rerender(); }; $("sstW").onchange = e => { X.fw = e.target.value; X.fs = ""; api.rerender(); }; $("sstS").onchange = e => { X.fs = e.target.value; api.rerender(); };
    el.querySelectorAll("[data-stt]").forEach(b => b.onclick = () => { X.tab = b.dataset.stt; api.rerender(); });
    wire(el, L);
  }
  function body(L) {
    if (X.tab === "heat") return heat(L);
    if (X.tab === "fail") return fails(L);
    if (X.tab === "hw") return hwList();
    if (X.tab === "rep") return repList();
    const cols = [["u", t("sstNick")], ["lvl", t("sstLvl")], ["xp", "XP"], ["stars", "⭐"], ["pct", t("sstDone")], ["avg", "%"], ["ret", "🧠"], ["err", "❌"], ["ms", "⏱"], ["last", t("sstLast")], ["streak", "🔥"], ["why", "⚠"]];
    const sorted = L.slice().sort((a, b) => { const x = a.m[X.sort], y = b.m[X.sort]; return (typeof x === "string" ? ORD.cmp(String(x), String(y)) : (x == null ? -1 : x) - (y == null ? -1 : y)) * X.dir; });
    return L.length ? `<div class="ssttw"><table class="sstt"><thead><tr>${cols.map(([k, l]) => `<th data-sort="${k}" class="${X.sort === k ? "on" : ""}">${esc(l)}${X.sort === k ? (X.dir > 0 ? " ▲" : " ▼") : ""}</th>`).join("")}</tr></thead><tbody>
      ${sorted.map(({ d, m }) => `<tr data-sstu="${esc(d.sid)}" class="${m.why ? "warn" : ""}"><td><span class="sstav">${V.avImg ? V.avImg(d.s.av, "") : ""}</span> <b>${esc(m.u)}</b>${m.blk ? " ⛔" : ""}${m.real ? ` <small class="muted">${esc(m.real)}</small>` : ""}</td><td>${m.lvl}</td><td>${m.xp}</td><td>${m.stars}</td>
        <td><span class="sstbar"><i style="width:${m.pct}%"></i></span> ${m.done}/${m.tot}</td><td>${m.avg == null ? "—" : m.avg + " %"}</td><td title="${esc(t("sstRetH"))}">${m.ret == null ? "—" : m.ret + " %"} <small class="muted">${m.rn ? m.rk + "/" + m.rn : ""}</small></td><td>${m.err}</td><td>${fmtDur(m.ms)}</td><td>${fmtDay(m.lastAll)}</td><td>${m.streak || ""}</td><td class="sstwhy">${m.why ? "⚠ " + esc(m.why) : ""}</td></tr>`).join("")}</tbody></table></div>`
      : `<p class="muted">${esc(t("sstNoStu"))}</p>`;
  }
  function heat(L) {
    const w = W().find(x => x.id === X.fw) || W()[0]; if (!w) return `<p class="muted">—</p>`;
    const N = nodesOf(w, X.fs), TE = N.filter(n => n.k === "teo");
    return `<p class="muted" style="font-size:var(--t13)">${esc(w.ico + " " + w.name)} · ${esc(t("sstHeatH"))}</p><div class="ssttw"><table class="sstheat"><thead><tr><th></th>${N.map((n, i) => `<th title="${esc(sn(w, n.sub) + " · " + n.name)}">${i + 1}</th>`).join("")}</tr></thead><tbody>
      ${L.map(({ d, m }) => `<tr><th data-sstu="${esc(d.sid)}">${esc(m.u)}</th>${N.map(n => { const x = (d.p.n || {})[n.id]; return `<td class="h${x ? (x.s >= 1 ? x.s : "f") : ""}" title="${esc(n.name)}${x ? ` · ${"★".repeat(x.s || 0) || "✘"} · ${x.best || 0} % · ${x.tries || 0}×` : ""}">${x ? (x.s >= 1 ? x.s : "✘") : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="sstleg"><span class="h1">1</span> ★ <span class="h2">2</span> ★★ <span class="h3">3</span> ★★★ <span class="hf">✘</span> ${esc(t("sstHeatF"))}</p>
      ${TE.length ? `<h3>📜 ${esc(t("sstTeo"))}</h3><p class="muted" style="font-size:var(--t13);margin-top:0">${esc(t("sstTeoH"))}</p><div class="ssttw"><table class="sstt sstteo"><thead><tr><th></th>${TE.map(n => `<th>${esc(n.name)}</th>`).join("")}</tr></thead><tbody>${L.map(({ d, m }) => `<tr data-sstu="${esc(d.sid)}"><td><b>${esc(m.u)}</b></td>${TE.map(n => { const x = (d.p.n || {})[n.id]; return `<td>${x ? teoTxt(x) : "—"}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>` : ""}`;
  }
  /* lectura (tiempo), salidas de la pantalla protegida, nota e intentos */
  const teoTxt = x => `${x.s >= 1 ? "★".repeat(x.s) : x.tries ? "✘" : "…"} · <span title="${esc(t("sstLec"))}">⏱ ${fmtDur(x.lec)}</span> · <span class="${x.sal ? "sywarn" : ""}" title="${esc(t("sstSal"))}">👀 ${x.sal || 0}</span>${x.tries ? ` · ${x.best || 0} % · ${x.tries}×` : ""}`;
  function fails(L) {
    const ty = {}; L.forEach(({ d }) => Object.entries(d.p.ty || {}).forEach(([k, v]) => { const o = ty[k] = ty[k] || { ok: 0, n: 0 }; o.ok += v.ok || 0; o.n += v.n || 0; }));
    const tyR = Object.entries(ty).filter(([, v]) => v.n).map(([k, v]) => ({ k, ok: v.ok, n: v.n, p: Math.round(100 * v.ok / v.n) })).sort((a, b) => a.p - b.p);
    const st = {}; L.forEach(({ d }) => Object.entries(d.p.n || {}).forEach(([id, x]) => { if (!inScope(id, x) || x.k === "chest" || x.k === "cards") return; const o = st[id] = st[id] || { tries: 0, err: 0, fail: 0, n: 0 }; o.tries += x.tries || 0; o.err += x.err || 0; o.n++; if (!(x.s >= 1)) o.fail++; }));
    const stR = Object.entries(st).map(([id, o]) => ({ id, ...o, r: o.tries ? o.err / o.tries : 0 })).filter(x => x.fail || x.err).sort((a, b) => b.fail - a.fail || b.r - a.r).slice(0, 10);
    const qmap = {}; W().forEach(w => C.allItems(w).forEach(q => { try { qmap[C.keyOf(q)] = { q, w }; } catch (e) {} }));
    const qs = {}; L.forEach(({ d }) => Object.entries(d.p.rv || {}).forEach(([k, v]) => { if (v && v.b === 1 && (!X.fw || v.w === X.fw)) qs[k] = (qs[k] || 0) + 1; }));
    const qR = Object.entries(qs).sort((a, b) => b[1] - a[1]).slice(0, 10);
    return `<h3>🧩 ${esc(t("sstByType"))}</h3>${tyR.length ? `<div class="sstbars">${tyR.map(x => `<div><span>${(C.QT[x.k] || {}).ico || ""} ${esc(t("syQ_" + x.k))}</span><span class="sstbar big"><i style="width:${x.p}%"></i></span><b>${x.p} %</b><small class="muted">${x.ok}/${x.n}</small></div>`).join("")}</div>` : `<p class="muted">—</p>`}
      <h3>👣 ${esc(t("sstBySteps"))}</h3>${stR.length ? `<ol class="sstol">${stR.map(x => `<li><b>${esc(nodeName(x.id))}</b> <small class="muted">${esc(t("sstStepTxt", { f: x.fail, n: x.n, e: x.err, t: x.tries }))}</small></li>`).join("")}</ol>` : `<p class="muted">—</p>`}
      <h3>❓ ${esc(t("sstByQ"))}</h3><p class="muted" style="font-size:var(--t13);margin-top:0">${esc(t("sstByQH"))}</p>${qR.length ? `<ol class="sstol">${qR.map(([k, n]) => { const f = qmap[k]; return `<li>${f ? `${(C.QT[f.q.t] || {}).ico || ""} ${esc(api.qText(f.q))} <small class="muted">${esc(f.w.ico + " " + f.w.name)}</small>` : `<span class="muted">${esc(k)}</span>`} · <b>${esc(t("sstNStu", { n }))}</b></li>`; }).join("")}</ol>` : `<p class="muted">—</p>`}`;
  }
  function wire(el, L) {
    el.querySelectorAll("[data-sort]").forEach(b => b.onclick = () => { const k = b.dataset.sort; if (X.sort === k) X.dir = -X.dir; else { X.sort = k; X.dir = k === "u" ? 1 : -1; } api.rerender(); });
    el.querySelectorAll("[data-sstu]").forEach(b => b.onclick = () => profile(b.dataset.sstu));
    const nh = el.querySelector("#sstHwNew"); if (nh) nh.onclick = () => hwForm();
    el.querySelectorAll("[data-hwdel]").forEach(b => b.onclick = async () => { if (!await confirmBox(t("sstHwDelQ"), t("delete"), true)) return; await B.remove(PUB(`${X.stId}/hw/${b.dataset.hwdel}`)); delete X.hw[b.dataset.hwdel]; api.rerender(); });
    el.querySelectorAll("[data-rseen]").forEach(b => b.onclick = () => repMark(b.dataset.rseen, b.dataset.v));
    el.querySelectorAll("[data-rnote]").forEach(b => b.onclick = () => repNote(b.dataset.rnote));
    el.querySelectorAll("[data-rimg]").forEach(b => b.onclick = () => { const r = X.rep[b.dataset.rimg]; if (r) R.reportPNG(r, verify(r), V.locale && V.locale()).then(bl => (V.download || dlb)(bl, `informe-${slug(r.u)}-${new Date(r.at).toISOString().slice(0, 10)}.png`)); });
    el.querySelectorAll("[data-rdel]").forEach(b => b.onclick = async () => { if (!await confirmBox(t("sstRepDelQ"), t("delete"), true)) return; await B.remove(`strep/${uid()}/${b.dataset.rdel}`); });
  }
  const dlb = (bl, n) => { const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = n; document.body.append(a); a.click(); setTimeout(() => a.remove(), 500); };
  const slug = s => String(s || "x").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w-]+/g, "-").toLowerCase();
  function csv(L) {
    const H = [t("sstNick"), t("sstReal"), t("sstGroup"), t("sstLvl"), "XP", "⭐", t("sstDone"), "%", t("sstRet"), "❌", t("sstTries"), t("sstMin"), t("sstLast"), "🔥", "⚠"];
    const G = groups(), esc2 = v => { v = v == null ? "" : String(v); return /[";,\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
    const lines = [H].concat(L.map(({ m }) => [m.u, m.real, (G.find(g => g.id === m.grp) || {}).name || "", m.lvl, m.xp, m.stars, `${m.done}/${m.tot}`, m.avg == null ? "" : m.avg, m.ret == null ? "" : m.ret, m.err, m.tries, Math.round(m.ms / 60000), m.lastAll ? new Date(m.lastAll).toISOString().slice(0, 10) : "", m.streak, m.why]));
    (V.download || dlb)(new Blob(["﻿" + lines.map(r => r.map(esc2).join(";")).join("\n")], { type: "text/csv;charset=utf-8" }), `historia-${slug(story().name)}.csv`);
  }

  /* ---------- perfil estadístico de un alumno ---------- */
  function profile(sid) {
    const d = X.D[sid]; if (!d) return; const me = d.me || {}, pm = d.p.me || {}, ls = R.levelSpan(me.xp || 0), G = groups();
    const badges = R.BADGES.filter(([id]) => (me.badges || {})[id]);
    const PN = d.p.n || {}, wrow = w => { const a = C.avance(w.id, C.etIds(w), PN, d.p.et), ps = nodesOf(w).map(n => PN[n.id]).filter(Boolean), ms = L => L.reduce((x, y) => x + (y.ms || 0), 0);
      const subs = VI.visibles(w).map(e => { const b = C.avance(w.id, C.etIds({ et: [e] }), PN, d.p.et), f = (d.p.et || {})[C.marca(w.id, e.id)]; return `<span title="${esc(VI.etName(w, e) + (f ? " · ✔ " + fmtWhen(f) : ""))}">${esc(e.ico)} ${b.d}/${b.tot}${f ? " ✔" : ""} · ${fmtDur(ms(e.nodes.map(n => PN[n.id]).filter(Boolean)))}</span>`; }).join("");
      const te = nodesOf(w).filter(n => n.k === "teo" && PN[n.id]).map(n => `<span>📜 ${esc(n.name)}: ${teoTxt(PN[n.id])}</span>`).join("");
      return `<div class="sstpw"><b>${esc(w.ico + " " + w.name)}</b><span class="sstbar"><i style="width:${a.pct}%"></i></span><small>${a.d}/${a.tot} · ⭐ ${ps.reduce((x, y) => x + (y.s || 0), 0)} · ⏱ ${fmtDur(ms(ps))}</small><div class="sstsubs">${subs}</div>${te ? `<div class="sstsubs">${te}</div>` : ""}</div>`; };
    const recent = Object.entries(d.p.n || {}).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 8);
    const ty = Object.entries(d.p.ty || {}).filter(([, v]) => v.n).map(([k, v]) => ({ k, p: Math.round(100 * v.ok / v.n), n: v.n })).sort((a, b) => a.p - b.p);
    openModal(`<div class="row c">${R.avHTML(V.avImg ? V.avImg(d.s.av, "") : "", me.avx, 72)}<div><h2 style="margin:0">${esc(d.s.nick || d.s.u || "")}${d.s.blk ? " ⛔" : ""}</h2>
        <p class="muted" style="margin:2px 0">${real(sid) ? "👤 " + esc(real(sid)) + " · " : ""}🔑 ${esc(d.s.u || "")} · ${esc((G.find(g => g.id === d.s.grp) || {}).name || "")}</p>
        <p style="margin:2px 0">${esc(t("ssLvl", { n: ls.L }))} · ${me.xp || 0} XP · 🪙 ${me.coins || 0} · 🔥 ${R.streakNow(pm.streak, cfg().streak, Date.now())}</p></div></div>
      <p class="sstbdg">${badges.map(([id, ico]) => `<span title="${esc(t("ssB_" + id))}">${ico}</span>`).join("") || `<span class="muted">${esc(t("sstNoBadges"))}</span>`}</p>
      ${(() => { const RV = vals(d.p.rv), rn = RV.reduce((a, o) => a + (o.rn || 0), 0), rk = RV.reduce((a, o) => a + (o.rk || 0), 0); return `<p style="margin:0 0 6px">🧠 ${esc(t("sstRet"))}: <b>${rn ? Math.round(100 * rk / rn) + " %" : "—"}</b> <small class="muted">${rn ? esc(t("sstRetN", { k: rk, n: rn })) : esc(t("sstRetNone"))}</small></p>`; })()}
      <p class="muted" style="margin:0 0 6px">⏱ ${esc(t("sstTotalTime"))}: <b>${fmtDur(pm.ms || 0)}</b> · ${esc(t("sstLast"))}: <b>${fmtWhen(Math.max(pm.at || 0, ...vals(d.p.n).map(x => x.at || 0)))}</b></p>
      <h3>🏝 ${esc(t("syWorlds"))}</h3>${W().map(wrow).join("")}
      <h3>🧩 ${esc(t("sstByType"))}</h3>${ty.length ? `<div class="sstbars">${ty.map(x => `<div><span>${(C.QT[x.k] || {}).ico || ""} ${esc(t("syQ_" + x.k))}</span><span class="sstbar big"><i style="width:${x.p}%"></i></span><b>${x.p} %</b><small class="muted">${x.n}</small></div>`).join("")}</div>` : `<p class="muted">—</p>`}
      <p class="muted" style="margin:0 0 6px">📅 ${esc(t("sstJoined"))}: <b>${fmtDay(d.s.at)}</b> · 🔓 ${esc(t("sstLogin"))}: <b>${fmtWhen(d.s.last)}</b></p>
      <h3>🕒 ${esc(t("sstRecent"))}</h3>${recent.length ? `<ul class="sstol">${recent.map(([id, x]) => `<li>${esc(nodeName(id))} · ${"★".repeat(x.s || 0) || "✘"} · ${x.best || 0} % · ${x.tries || 0}× · <small class="muted">${fmtWhen(x.at)}</small></li>`).join("")}</ul>` : `<p class="muted">—</p>`}
      ${window.STUD && STUD.toggleBlock ? `<h3>⚙ ${esc(t("sstActs"))}</h3><div class="row sstacts"><button class="btn small" data-pa="real">👤 ${esc(t("stuRealName"))}</button>
        ${d.s.nick ? `<button class="btn small" data-pa="nick">🏷 ${esc(t("stuNickClear"))}</button>` : ""}<button class="btn small" data-pa="lock">${d.s.nickLock ? "🔓 " + esc(t("stuNickUnlock")) : "🔒 " + esc(t("stuNickLock"))}</button>
        <button class="btn small" data-pa="grp">👥 ${esc(t("stuChangeGroup"))}</button><button class="btn small ${d.s.blk ? "" : "bad"}" data-pa="blk">${d.s.blk ? "✅ " + esc(t("stuUnblock")) : "⛔ " + esc(t("stuBlock"))}</button>
        <button class="btn small bad" data-pa="reset">🔄 ${esc(t("sstReset"))}</button></div>` : ""}
      <div class="mbtns"><button class="btn acc" data-close>${esc(t("close"))}</button></div>`, { wide: true, onOpen: (m, done) => m.querySelectorAll("[data-pa]").forEach(b => b.onclick = () => { done(null); act(sid, b.dataset.pa); }) });
  }

  /* 12F: acciones sobre el alumno (las de la pestaña «Alumnos» + reiniciar el progreso de la historia) */
  async function act(sid, a) {
    const d = X.D[sid]; if (!d) return;
    const st = window.STUD, fresh = async () => { const s = await B.get("students/" + sid); if (s) d.s = s; api.rerender(); profile(sid); };
    if (a === "real") { await st.editRealName(sid); return fresh(); }
    if (a === "nick") { await st.clearNick(sid); return fresh(); }
    if (a === "lock") { await st.toggleNickLock(sid); return fresh(); }
    if (a === "blk") { await st.toggleBlock(sid); return fresh(); }
    if (a === "grp") { await st.changeGroup(sid); const s = await B.get("students/" + sid); if (s) d.s = s; if (s && !(story().groups || {})[s.grp]) delete X.D[sid]; api.rerender(); return X.D[sid] ? profile(sid) : null; }
    if (a === "reset") {
      if (!await confirmBox(t("sstResetQ", { u: d.s.nick || d.s.u || "" }), "🔄 " + t("sstReset"), true)) return profile(sid);
      try { await B.remove(`stp/${sid}/${KEYP()}`); for (const g of Object.keys(story().groups || {})) { try { await B.remove(`storyrk/${uid()}/${X.stId}/${g}/${sid}`); } catch (e) {} } d.p = {}; toast("🔄 " + t("sstResetOk")); }
      catch (e) { console.error(e); toast(t("saveError"), true); }
      api.rerender(); return profile(sid);
    }
  }
  /* ---------- deberes de Historia (se marcan solos) ---------- */
  const hwStatus = (h, d) => C.hwStat(h, W().find(x => x.id === h.w) || null, d.p.n || {}, d.p.et || {});
  function hwList() {
    const H = Object.entries(X.hw || {}).sort((a, b) => (b[1].dueAt || 0) - (a[1].dueAt || 0)), G = groups();
    return `<div class="row"><p class="muted" style="margin:0;flex:1">${esc(t("sstHwH"))}</p><button class="btn acc small" id="sstHwNew">➕ ${esc(t("sstHwNew"))}</button></div>
      ${H.map(([id, h]) => { const w = W().find(x => x.id === h.w), stu = vals(X.D).filter(d => (h.g || {})[d.s.grp]), st = stu.map(d => ({ d, r: hwStatus(h, d) }));
        const done = st.filter(x => x.r.ok).length, open = Date.now() <= (h.dueAt || 0);
        return `<details class="ssthw"><summary><b>📝 ${esc(h.title)}</b> <small class="muted">${esc(w ? w.ico + " " + w.name : "?")}${h.sub && sn(w, h.sub) ? " · " + esc(sn(w, h.sub)) : ""}${W().length && (!w || (h.sub && !w.et.some(e => e.id === h.sub))) ? ` · <span class="sywarn">${esc(t(w ? "sstHwGone" : "sstHwGoneW"))}</span>` : ""} · ${esc(h.goal === "stars" ? t("sstHwGoalS", { n: h.n }) : t("sstHwGoalA"))} · ${esc(Object.keys(h.g || {}).map(g => (G.find(x => x.id === g) || {}).name || "?").join(", "))} · ${open ? "⏳ " : "🔒 "}${fmtWhen(h.dueAt)}</small>
          <span class="sp"></span><b class="sstcnt">${done}/${stu.length} ✔</b><button class="btn small bad" data-hwdel="${esc(id)}">🗑</button></summary>
          <ul class="sstol">${st.sort((a, b) => Number(b.r.ok) - Number(a.r.ok)).map(({ d, r }) => `<li>${r.ok ? (r.at > h.dueAt ? "⏰" : "✔") : "✘"} <b>${esc(d.s.u || "?")}</b> <small class="muted">${r.have}/${r.need}${r.ok ? " · " + fmtWhen(r.at) + (r.at > h.dueAt ? " · " + esc(t("sstLate")) : "") : ""}</small></li>`).join("") || `<li class="muted">—</li>`}</ul></details>`; }).join("") || `<p class="muted">${esc(t("sstHwNone"))}</p>`}`;
  }
  async function hwForm() {
    const G = groups(), Ws = W(); if (!Ws.length) return toast(t("syNoWorlds"), true);
    const due = new Date(Date.now() + 7 * DAY); due.setHours(22, 0, 0, 0);
    const r = await openModal(`<h2>📝 ${esc(t("sstHwNew"))}</h2>
      <label class="lbl">${esc(t("name"))}</label><input class="field w" id="shT" maxlength="80" value="${esc(t("sstHwDef"))}">
      <label class="lbl">👥 ${esc(t("syGroups"))}</label><div class="sygrp">${G.map(g => `<label><input type="checkbox" data-hg="${g.id}" ${!X.grp || X.grp === g.id ? "checked" : ""}> ${esc(g.name)}</label>`).join("")}</div>
      <div class="row"><label>🏝 <select class="field" id="shW">${Ws.map(w => `<option value="${w.id}"${w.id === X.fw ? " selected" : ""}>${esc(w.ico + " " + w.name)}</option>`).join("")}</select></label>
        <label><select class="field" id="shS"></select></label></div>
      <div class="row"><label><select class="field" id="shG"><option value="all">${esc(t("sstHwGoalA"))}</option><option value="stars">${esc(t("sstHwGoalSx"))}</option></select></label><label id="shNW" style="display:none">⭐ <input class="field num" type="number" id="shN" min="1" max="300" value="10"></label></div>
      <label class="lbl">⏰ ${esc(t("sstHwDue"))}</label><input class="field" type="datetime-local" id="shD" value="${toInput(due.getTime())}">
      <p class="muted" style="font-size:var(--t13)">${esc(t("sstHwNote"))}</p>
      <p id="shErr" class="err"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="shOk">💾 ${esc(t("save"))}</button></div>`,
      { onOpen: (m, done) => { const g = m.querySelector("#shG"); g.onchange = () => { m.querySelector("#shNW").style.display = g.value === "stars" ? "" : "none"; };
        const sw = m.querySelector("#shW"), pinta = () => { const w = Ws.find(x => x.id === sw.value); m.querySelector("#shS").innerHTML = `<option value="">${esc(t("sstAllSubs"))}</option>` + (w ? VI.visibles(w).map(e => `<option value="${esc(e.id)}"${e.id === X.fs ? " selected" : ""}>${esc(e.ico + " " + VI.etName(w, e))}</option>`).join("") : ""); }; sw.onchange = pinta; pinta();
        m.querySelector("#shOk").onclick = () => { const gs = {}; m.querySelectorAll("[data-hg]").forEach(c => { if (c.checked) gs[c.dataset.hg] = true; });
          const dueAt = new Date(m.querySelector("#shD").value).getTime(), title = m.querySelector("#shT").value.trim();
          if (!title || !Object.keys(gs).length || !(dueAt > 0)) { m.querySelector("#shErr").textContent = t("sstHwBad"); return; }
          done({ title, g: gs, w: m.querySelector("#shW").value, sub: m.querySelector("#shS").value, goal: g.value, n: Math.max(1, +m.querySelector("#shN").value || 1), dueAt, at: B.now() }); }; } });
    if (!r) return; if (r.goal !== "stars") delete r.n;
    const id = V.rid ? V.rid() : "h" + Date.now().toString(36);
    try { await B.set(PUB(`${X.stId}/hw/${id}`), r); X.hw[id] = r; toast("📝 " + t("sstHwSaved")); } catch (e) { console.error(e); toast(t("saveError"), true); }
    api.rerender();
  }

  /* ---------- informes de progreso recibidos ---------- */
  function verify(r) {
    const d = X.D[r.sid]; if (!d || !r.snap) return null;
    const P = vals(d.p.n), now = { stars: P.reduce((a, x) => a + (x.s || 0), 0), done: P.filter(x => x.s >= 1 && x.k !== "chest").length, xp: (d.p.me || {}).xp || 0 };
    const lastAt = Math.max(0, ...P.map(x => x.at || 0)), sn0 = r.snap, ks = ["stars", "done", "xp"];
    return lastAt <= r.at + 2000 ? ks.every(k => (sn0[k] || 0) === now[k]) : ks.every(k => (sn0[k] || 0) <= now[k]);
  }
  function repList() {
    const L = Object.entries(X.rep).filter(([, r]) => r && r.st === X.stId && (!X.grp || r.grp === X.grp)).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
    return `<p class="muted" style="font-size:var(--t13);margin-top:0">${esc(t("sstRepH"))}</p>${L.map(([id, r]) => { const v = verify(r), s = r.snap || {};
      return `<div class="sstrep${r.seen ? "" : " new"}"><div class="row"><b>${esc(r.u || "?")}</b><small class="muted">${fmtWhen(r.at)}</small><span class="sp"></span>
          <span class="chip ${v === true ? "okc" : v === false ? "warn" : ""}">${v === true ? "✔ " + esc(t("sstMatch")) : v === false ? "⚠ " + esc(t("sstNoMatch")) : "… " + esc(t("sstNoData"))}</span></div>
        <p class="sstsnap">${esc(t("ssLvl", { n: s.lvl || 1 }))} · ${s.xp || 0} XP · ⭐ ${s.stars || 0} · ✅ ${s.done || 0} · 🔥 ${s.streak || 0} · ⏱ ${fmtDur(s.ms)}</p>
        ${vals(s.worlds).length ? `<p class="sstsnap">${vals(s.worlds).map(w => `${esc(w.n || "")} ${w.p || 0} %`).join(" · ")}</p>` : ""}
        ${r.msg ? `<p>💬 ${esc(r.msg)}</p>` : ""}${r.note ? `<p class="muted">📝 ${esc(r.note)}</p>` : ""}
        <div class="row"><button class="btn small${r.ok === true ? " acc" : ""}" data-rseen="${esc(id)}" data-v="1">✔</button><button class="btn small${r.ok === false ? " bad" : ""}" data-rseen="${esc(id)}" data-v="0">✘</button>
          <button class="btn small" data-rnote="${esc(id)}">📝 ${esc(t("sstNote"))}</button><button class="btn small" data-rimg="${esc(id)}">⬇ ${esc(t("sstImg"))}</button><span class="sp"></span><button class="btn small bad" data-rdel="${esc(id)}">🗑</button></div></div>`; }).join("")
      || `<p class="muted">${esc(t("sstRepNone"))}</p>`}`;
  }
  async function repMark(id, v) { const r = X.rep[id]; if (!r) return; const ok = v === "1"; await B.update(`strep/${uid()}/${id}`, { seen: true, ok: r.ok === ok && r.seen ? null : ok }); }
  async function repNote(id) {
    const r = X.rep[id]; if (!r) return;
    const n = await openModal(`<h2>📝 ${esc(t("sstNote"))}</h2><textarea class="field w" id="rnT" maxlength="300" rows="3">${esc(r.note || "")}</textarea><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="rnOk">💾 ${esc(t("save"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#rnOk").onclick = () => done(m.querySelector("#rnT").value.trim()); } });
    if (n == null) return; await B.update(`strep/${uid()}/${id}`, { note: n || null, seen: true });
  }

  function open(stId) { if (X.stId !== stId) { X.stId = stId; X.grp = ""; X.fw = ""; X.fs = ""; } X.loadedFor = ""; api.go("stats"); }
  function openReports(stId) { X.tab = "rep"; open(stId); }
  return { render, open, openReports, on, off, unseen, _X: X };
};
