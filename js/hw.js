/* VD Manager · Deberes (Fase 5C) y álbum de cromos (Fase 5D). index.html lo arranca con VDHw(VDM).

   DATOS
   hw/{id}               {owner, title, game, goal, groups:{gid: nombre}, openAt, dueAt, due0 (cierre original: «tarde»), speed, combo,
                          types, banks:[nombres], cfg:{banks, types, cats}, qs:[preguntas], bk:[{id, name, n}], cr (cromos), at}
   hwimg/{id}/{imgId}    imágenes de las preguntas (copia, como en las salas)
   hwaud/{id}/{audId}    14D: audios grabados de las preguntas (copia, como las imágenes)
   14D: los deberes de Classic y Ruleta usan el motor común (js/motor.js): qs lleva también preguntas de la pieza común ({t:"vq", I}),
        con el tiempo (tm) y los puntos (pt: ×2, 👑 ×3) de cada pregunta; se corrigen con la clave (VQ.corregir). 📱 solo la voz marcada a mano.
   14D·b2: también Tenis, Flota y 🎲 Libre elección (todo salvo la Voz; nivel y tiempo mínimo de cada pregunta, js/motor.js tiempoDuelo).
   hwl/{prof}/{gid}/{id} {title, game, goal, openAt, dueAt, at}      lista ligera que lee cada grupo
   hwres/{id}/{sid}      {cor, wr, pts, ms, n, best, ses (intentos), first, last, done, doneAt}   solo el alumno y solo dentro de plazo
   hwans/{id}/{sid}/{k}  {k: nº de pregunta, a: respuesta dada (JSON), g: texto para leer, ms, h: pistas}   13.0: SIN veredicto; se corrige con la clave
   Fase 19 · 🔗 con el enlace, SIN CUENTA (como en Blooket; Alejandro, 26/12). hw/{id}/ln = código; groups/enlace = "🔗" si está abierto. Sin reglas nuevas:
     pub/fc/{código}        {owner, kind: "hw", name, cards: [0], named, hid: id, hw: {copia de lo que hace falta para jugar}, imgs, auds, createdAt}   named = false: enlace cerrado
     pub/res/{código}/{uid} {n: nombre que ha escrito, s: puntos, r: {lo mismo que hwres}, a: {lo mismo que hwans}}   una ficha por navegador
     En la app del profe, esas filas llevan sid = "@" + uid y se corrigen con la clave, como las demás. 📰 El mercado pide cuenta: no va con enlace.
   teachers/{t}/hwg/{id}/{sid}  {n: nota a mano (texto corto), at}                                   13.0: solo el profe
   album/{sid}/{banco}   {m:{name, n}, c:{ficha:{r, n, w, im, at}}}                              cromos (Fase 5D)

   - 13.0: % de aciertos y tiempo RECALCULADOS con la clave en la app del profe (⚠ si no cuadran con lo que dice el móvil); nota a mano
     («✏ ajustada por el profesor»); la nota calculada (fórmula de TK) llegará en la fase de deberes. Hecho = objetivo. Clasificación por puntos.
   - Al vencer el plazo, las reglas rechazan cualquier escritura; el profesor los reabre cambiando la fecha de cierre. */
window.VDHw = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, openMenu, show, rid, norm, LSget, LSset, copyText, showQR } = V;
  const QG = window.QG;
  const K = () => window.GM.kit;
  const me = () => V.user;
  const vals = o => Object.values(o || {}), ents = o => Object.entries(o || {});
  const DAY = 86400000, NQ = 120;
  const LK = "enlace", esLk = sid => String(sid)[0] === "@", pideCta = g => !!(K().GAMES[g] || {}).cuenta;
  const lnOn = h => !!(h && h.ln && (h.groups ? h.groups[LK] : (h.gids || []).includes(LK)));
  const hwLink = (id, h) => location.origin + location.pathname + (lnOn(h) ? "?fc=" + h.ln : "?hw=" + id);
  const nomG = (g, h, gm) => g === LK ? "🔗 " + t("hwLnS") : (gm[g] || {}).name || (h.groups || {})[g] || "?";
  const fmtWhen = ms => ms ? new Date(ms).toLocaleString(V.locale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
  const fmtDur = ms => { const s = Math.round((ms || 0) / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`; };
  const toInput = ms => { const d = new Date(ms); return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  const fromInput = v => { const ms = new Date(v).getTime(); return isNaN(ms) ? 0 : ms; };
  const pct = (a, n) => n ? Math.round(100 * a / n) : 0;
  /* 11C: objetivo en % (gp) = «gp % de aciertos en las últimas `goal` respuestas»; sin gp, objetivo = nº de aciertos (como siempre) */
  const goalTxt = h => h.gp ? t("hwGoalShortP", { p: h.gp, n: h.goal }) : t("hwGoalShort", { n: h.goal });
  /* 13.0 · corrección con la clave. a = lo que contestó (JSON). Orales (vo) y parejas (mt): el resultado lo decide el móvil (📱).
     Respuestas antiguas (con ok, sin a): se usa su ok («antigua»). */
  /* 14D: Relacionar guarda las parejas probadas (p) → se corrige con la clave; sin p (respuestas antiguas) sigue siendo 📱.
     Voz de la pieza común: lo oído (heard) se corrige con la clave; marcada a mano ({ok, manual}) = 📱 */
  const isDev = (q, g) => { const k = K().KIND(q); if (k === "vo") return true; if (k === "mt") return !(g && Array.isArray(g.p)); if (k === "vq") return q.I.tipo === "voz" && !!(g && g.manual) || (q.I.tipo === "relaciona" && !(g && Array.isArray(g.p))); return false; };
  function packAns(q, given) {
    const k = K().KIND(q); let v = given === undefined ? null : given;
    if (k === "vo" && v && typeof v === "object") v = { ok: !!v.ok, heard: String(v.heard || "").slice(0, 120) };
    else if ((k === "mt" || (k === "vq" && q.I.tipo === "relaciona")) && v && typeof v === "object") v = { miss: +v.miss || 0, ...(Array.isArray(v.p) ? { p: v.p.slice(0, 40).map(x => [+x[0], +x[1]]) } : {}) };
    let j = JSON.stringify(v); if (j == null) j = "null";
    if (j.length > 400) j = JSON.stringify(String(typeof v === "string" ? v : j).slice(0, 380));
    return j;
  }
  function judge(q, x, tc) {            // b5: tc = «Las tildes cuentan» de los deberes (hw.tc)
    if (!q || !x) return { ok: false, bad: true };
    if (x.a == null) return { ok: !!x.ok, old: true };
    let g; try { g = JSON.parse(x.a); } catch (e) { return { ok: false, bad: true }; }
    const bien = q.t === "vq" ? !!(window.VQ && VQ.corregir(q.I, g, { tc: !!tc }).ok) : !!QG.check(q, g, { tc: !!tc }), pi = bien && q.t === "dict" && (+x.h || 0) > 0, ok = bien && !pi;      // 14D: los tipos nuevos, con la pieza común · pi: bien escrita, pero con pista
    return { ok, pi, dev: isDev(q, g), g };
  }
  const ansList = o => ents(o).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([, x]) => x);
  /* totales de un alumno a partir de sus respuestas */
  function recalc(h, list) {
    let cor = 0, wr = 0, ms = 0, dev = 0, old = 0, bad = 0;
    ansList(list).forEach(x => { const j = judge(h.qs[x.k], x, h.tc); if (j.ok) cor++; else wr++; ms += Math.max(0, +x.ms || 0); if (j.dev) dev++; if (j.old) old++; if (j.bad) bad++; });
    return { cor, wr, n: cor + wr, ms, dev, old, bad };
  }
  /* ¿cuadra con lo que dice el móvil (hwres)? → lista de diferencias [campo, móvil, clave] */
  function diffOf(r, X) {
    r = r || {}; const out = [];
    [["cor", "hwDfCor"], ["wr", "hwDfWr"], ["n", "hwDfN"]].forEach(([f, k]) => { if ((+r[f] || 0) !== X[f]) out.push([k, +r[f] || 0, X[f]]); });
    if (Math.abs((+r.ms || 0) - X.ms) > 1500) out.push(["hwDfMs", fmtDur(r.ms), fmtDur(X.ms)]);
    if (X.bad) out.push(["hwDfBad", X.bad, ""]);
    return out;
  }
  const dueIn = d => { const x = new Date(B.now() + d * DAY); x.setHours(23, 59, 0, 0); return x.getTime(); };
  const dueBtns = attr => `<span class="hwdue">${[1, 7, 14].map(d => `<button type="button" class="tgl" ${attr}="${d}">${esc(t("hwDue_" + d))}</button>`).join("")}</span>`;
  const stateOf = (h, now) => now < h.openAt ? "soon" : now > h.dueAt ? "closed" : "open";
  const gameIco = g => g === "free" ? "🎲" : (K().GAMES[g] || {}).ico || "🎯";
  const gName = g => g === "free" ? "🎲 " + t("hwFree") : K().gameName(g);
  const conTm = g => ["classic", "ruleta", "free"].includes(g) || esJG(g);      // tienen tiempo propio en cada pregunta, si se pone
  const TNDEF = { f: "g1", lv: "med" }, FLDEF = { size: 8, lv: "med" }, ARDEF = { fut: 5, lv: "med", ig: false, min: 4 };
  const esAR = g => !!(K().GAMES[g] || {}).ar, arMarc = { futbol: "fut" }, esJG = g => !!(K().GAMES[g] || {}).jg, dscG = k => t(esJG(k) ? "enghS_" + k : "engh_" + k);      // jg: juegos con jugadas (🏀), contra 4 rivales de la máquina (JUGADAS.solo)
                        // Fase 19: juegos nuevos contra la máquina (js/juegos.js, a demanda)

  /* ======================= PROFESOR: pestaña «Deberes» ======================= */
  const TH = { list: {}, res: {}, lk: {}, lkOffs: {}, offs: [], resOffs: {}, view: "list", cur: null, filter: LSget("vdmHwF", "open"), full: {}, perQ: null, form: null };
  function teacherOn() {
    teacherOff();
    TH.offs.push(B.on(`hwl/${me().uid}`, v => { const L = {};
      ents(v).forEach(([gid, items]) => ents(items).forEach(([id, x]) => { if (!L[id]) L[id] = { id, ...x, gids: [] }; L[id].gids.push(gid); }));
      TH.list = L; syncRes(); render(); if (window.SUG) SUG.plazos(); }));
  }
  function teacherOff() { unsubDetail(); TH.offs.forEach(u => { try { u(); } catch (e) {} }); TH.offs = []; ents(TH.resOffs).concat(ents(TH.lkOffs)).forEach(([, u]) => { try { u(); } catch (e) {} });
    Object.assign(TH, { list: {}, res: {}, resOffs: {}, lk: {}, lkOffs: {}, view: "list", cur: null, full: {}, perQ: null, form: null }); }
  function syncRes() {
    for (const id of Object.keys(TH.resOffs)) if (!TH.list[id]) { try { TH.resOffs[id](); } catch (e) {} delete TH.resOffs[id]; delete TH.res[id]; }
    for (const id of Object.keys(TH.lkOffs)) if (!TH.list[id]) lkFuera(id);
    for (const id of Object.keys(TH.list)) if (TH.list[id].ln && !TH.lkOffs[id]) TH.lkOffs[id] = B.on(`pub/res/${TH.list[id].ln}`, v => { TH.lk[id] = v || {}; render(); });
    for (const id of Object.keys(TH.list)) if (!TH.resOffs[id]) TH.resOffs[id] = B.on(`hwres/${id}`, v => { TH.res[id] = v || {}; render(); });
  }
  const lkFuera = id => { try { if (TH.lkOffs[id]) TH.lkOffs[id](); } catch (e) {} delete TH.lkOffs[id]; delete TH.lk[id]; };
  const studs = () => (window.STUD && STUD.list ? STUD.list() : {});
  /* una ficha hecha con el enlace (sid = "@uid"): quién es, sus totales y sus respuestas */
  const lkDe = (id, sid) => (TH.lk[id] || {})[String(sid).slice(1)] || {};
  const sDe = (id, sid) => esLk(sid) ? { u: lkDe(id, sid).n || "?", ln: 1 } : studs()[sid] || { u: "?" };
  const rDe = (id, sid) => (esLk(sid) ? lkDe(id, sid).r : (TH.res[id] || {})[sid]) || {};
  const conLk = (id, A) => { const o = Object.assign({}, A); ents(TH.lk[id]).forEach(([u, x]) => { if (x && x.a) o["@" + u] = x.a; }); return o; };
  const groupsMap = () => { const o = {}; V.groups().forEach(g => o[g.id] = g); return o; };
  /* alumnos de los grupos de unos deberes + quien tenga resultados (aunque haya cambiado de grupo) */
  function rowsOf(id, gids) {
    const S = studs(), R = TH.res[id] || {}, set = new Set(gids || []), out = [];
    ents(S).forEach(([sid, s]) => { if (set.has(s.grp) || R[sid]) out.push({ sid, s, r: R[sid] || null }); });
    ents(R).forEach(([sid, r]) => { if (!S[sid]) out.push({ sid, s: { u: "(" + t("hwGoneStu") + ")" }, r }); });
    ents(TH.lk[id]).forEach(([u, x]) => { if (x && x.r) out.push({ sid: "@" + u, s: { u: x.n || "?", ln: 1 }, r: x.r }); });
    return out;
  }
  const stuState = (r, h) => !r || !(r.n > 0) ? "none" : r.done ? (r.doneAt > (h.due0 || h.dueAt) ? "late" : "done") : "doing";
  function counts(id, h) { const rows = rowsOf(id, h.gids || Object.keys(h.groups || {})); const c = { tot: rows.length, done: 0, doing: 0, none: 0 };
    rows.forEach(x => { const st = stuState(x.r, h); if (st === "done" || st === "late") c.done++; else c[st]++; }); return c; }

  /* «Ordenar por» (js/orden.js). Los cerrados tienen su propio orden: de serie, lo último primero */
  const ordenHw = sec => ORD.sort(sec, vals(TH.list), h => ({ n: h.title, c: h.goal || 0, cr: h.at, up: h.up || h.at, due: h.dueAt }));
  ["hw", "hwc"].forEach(s => ORD.def(s, () => render()));
  function render() {
    const el = $("pHw"); if (!el || !me() || me().anon || V.MAIN() !== "hw") return;
    if (TH.view === "form") return; // el formulario no se repinta solo
    if (TH.view === "detail" && TH.cur) return renderDetail(el);
    const now = B.now(), sec = TH.filter === "closed" ? "hwc" : "hw", all = ordenHw(sec);
    const n = st => all.filter(h => st === "all" || stateOf(h, now) === st).length;
    const L = all.filter(h => TH.filter === "all" || stateOf(h, now) === TH.filter);
    const gm = groupsMap();
    const chip = (k, label) => `<button class="chip${TH.filter === k ? " on" : ""}" data-hf="${k}">${esc(label)} (${n(k)})</button>`;
    NAV.orden("hw", L.map(h => h.id));                                              // v0.42-b1.2: ‹ ›
    el.innerHTML = `<div class="row"><h2 class="tsec" style="margin:0">📝 ${esc(t("hwTitle"))}</h2><span class="sp"></span><button class="btn acc small" id="hwNew">➕ ${esc(t("hwNew"))}</button></div>
      <p class="muted" style="font-size:var(--t14);margin-top:4px">${esc(t("hwHelp"))}</p>
      <div class="chips" style="margin:8px 0 12px">${chip("open", t("hwOpen"))}${chip("soon", t("hwSoon"))}${chip("closed", t("hwClosed"))}${chip("all", t("stuAll"))}<span class="sp"></span>${ORD.html(sec)}</div>
      ${L.length ? `<div class="hwlist">${L.map(h => { const c = counts(h.id, h), st = stateOf(h, now);
        return `<div class="hwrow" data-hopen="${esc(h.id)}"><div class="hwico">${gameIco(h.game)}</div><div class="hwmain"><b>${esc(h.title)}</b>
          <span class="muted">${esc(h.gids.map(g => nomG(g, h, gm)).join(", "))} · ${esc(st === "soon" ? t("hwOpensAt", { d: fmtWhen(h.openAt) }) : st === "closed" ? t("hwClosedAt", { d: fmtWhen(h.dueAt) }) : t("hwDueAt", { d: fmtWhen(h.dueAt) }))}</span></div>
          <div class="hwcnt"><b>✔ ${c.done}/${c.tot}</b><span class="muted">${esc(t("hwDoneShort"))}</span></div>
          <button class="btn icon" data-hmore="${esc(h.id)}" aria-label="${esc(t("actions"))}">⋯</button></div>`; }).join("")}</div>`
        : `<div class="empty muted">${esc(t(all.length ? "hwNoneHere" : "hwEmpty"))}</div>`}`;
  }
  document.addEventListener("click", e => {
    const root = e.target.closest("#pHw"); if (!root) return;
    const f = e.target.closest("[data-hf]"); if (f) { TH.filter = f.dataset.hf; LSset("vdmHwF", TH.filter); return render(); }
    if (e.target.closest("#hwNew")) return create({});
    const m = e.target.closest("[data-hmore]"); if (m) { e.stopPropagation(); return hwMenu(m, m.dataset.hmore); }
    const o = e.target.closest("[data-hopen]"); if (o) return openDetail(o.dataset.hopen);
  });
  function hwMenu(anchor, id) {
    const h = TH.list[id]; if (!h) return;
    openMenu(anchor, [
      { label: t("open"), run: () => openDetail(id) },
      { label: "✏️ " + t("hwEdit"), run: () => editHw(id) },
      ...(stateOf(h, B.now()) === "closed" ? [{ label: "🔓 " + t("hwReopen"), run: () => editHw(id, true) }] : []),
      { label: "▦ " + t("libShowQR"), run: () => showQR(hwLink(id, h), h.title) },
      { label: t("copyLink"), run: () => copyText(hwLink(id, h)) },
      { label: t("duplicate"), run: () => duplicate(id) },
      { label: t("delete"), bad: true, run: () => removeHw(id) }
    ]);
  }

  /* ---- crear ---- */
  const DEF = { title: "", game: "classic", banks: [], types: window.FORMAS ? FORMAS.porDefecto(f => !!QG.TYPES[f]) : ["ipick", "etes", "qpick", "tf"],  /* b5: grupos por defecto */ cats: { aguda: true, llana: true, esdrujula: true, especial: false }, goal: 20, gp: 0, gids: [], speed: true, combo: true, tc: false, tmode: "none", timer: 20, tn: { f: "g1", lv: "med" }, fl: { size: 8, lv: "med" } };
  /* pre: {banks, game, types, cats, title} (desde un banco o una actividad) */
  async function create(pre) {
    if (window.setMainHw) await window.setMainHw();
    const now = B.now(), d = new Date(now + 7 * DAY); d.setHours(23, 59, 0, 0);
    const lastG = LSget("vdmGroup", "");
    TH.form = Object.assign(JSON.parse(JSON.stringify(DEF)), (window.PREFS && PREFS.def("hw")) || {}, { openAt: now, dueAt: d.getTime(), gids: lastG && groupsMap()[lastG] ? [lastG] : [], ln: LSget("vdmHwLn", true) }, JSON.parse(JSON.stringify(pre || {}))); TH.form.types = FORMAS.limpia(TH.form.types, f => !!QG.TYPES[f]);
    TH.form.cats = Object.assign({}, DEF.cats, TH.form.cats || {});
    TH.form.banks = (TH.form.banks || []).filter(id => V.banks()[id]);
    TH.view = "form"; const el = $("pHw"); el.innerHTML = `<p class="muted">${esc(t("loading"))}</p>`;
    await Promise.all(TH.form.banks.map(id => K().loadCards(id)));
    renderForm();
  }
  async function cardsOf(ids) { return Promise.all(ids.map(async id => ({ id, name: V.banks()[id].name, cards: await K().loadCards(id) }))); }
  async function renderForm() {
    const F = TH.form, el = $("pHw"); if (!el || TH.view !== "form") return;
    if ((esAR(F.game) || F.game === "free") && !window.ARJ) { try { await V.arcade(); } catch (e) { console.error(e); } if (TH.form !== F || TH.view !== "form") return; }
    const ctx = QG.context(await cardsOf(F.banks), F.cats);
    const banks = Object.entries(V.banks()).map(([id, b]) => ({ id, ...b })).sort((a, b) => ORD.cmp(a.name || "", b.name || ""));
    const bq = (F._bq || "").trim();
    const typeChip = ty => { const n = QG.countFor(ty, ctx), on = F.types.includes(ty); return `<button class="tgl${on ? " on" : ""}${n ? "" : " off"}" data-fty="${ty}" ${n || on ? "" : "disabled"} title="${esc(t("qth_" + ty))}">${esc(K().qTypeName(ty))}<small>${n === Infinity ? "✓" : n}</small></button>`; };
    const grp = (g, title) => { const L = QG.ORDER.filter(x => QG.TYPES[x].g === g); return L.length ? `<div class="tgroup"><div class="tgh">${esc(t(title))}</div>${L.map(typeChip).join("")}</div>` : ""; };
    const gs = V.groups();
    el.innerHTML = `<div class="row"><button class="btn small" id="hfBack">← ${esc(t("hwTitle"))}</button><h2 style="margin:0">📝 ${esc(t("hwNew"))}</h2></div>
      <label class="lbl">${esc(t("hwFTitle"))} *</label><input class="field w" id="hfTitle" maxlength="80" value="${esc(F.title)}" placeholder="${esc(t("hwFTitlePh"))}">
      <h3>1. ${esc(t("setupGame"))}</h3>
      <div class="seg2">${[...Object.keys(K().GAMES).filter(k => !K().GAMES[k].noHw), "free"].map(k => `<button class="tgl big${F.game === k ? " on" : ""}" data-fgame="${k}">${esc(gName(k))}<small>${esc(t(k === "classic" ? "hwGameClassic" : k === "free" ? "hwFreeH" : esJG(k) ? "enghS_" + k : "engh_" + k))}</small></button>`).join("")}</div>
      ${F.game === "tenis" || F.game === "free" ? `<div class="row">${esc(t("tnFmt"))}: ${["g1", "g3", "s1"].map(x => `<button class="tgl${(F.tn || TNDEF).f === x ? " on" : ""}" data-ftnf="${x}">${esc(t("tnf_" + x))}</button>`).join("")}</div>
        <div class="row">🤖 ${esc(t("tnBot"))}: ${["easy", "med", "hard"].map(x => `<button class="tgl${(F.tn || TNDEF).lv === x ? " on" : ""}" data-ftnl="${x}">${esc(t("diff_" + x))}</button>`).join("")}</div>
        <p class="muted" style="font-size:var(--t13);margin:0">${esc(t(F.game === "free" ? "hwFreeTn" : "hwTnNote"))}</p>` : ""}
      ${F.game === "flota" || F.game === "free" ? `<div class="row">🚢 ${esc(t("flSize"))}: ${[6, 8, 10].map(x => `<button class="tgl${+(F.fl || FLDEF).size === x ? " on" : ""}" data-ffls="${x}">${x}×${x}</button>`).join("")}</div>
        <div class="row">🤖 ${esc(t("tnBot"))} (🚢): ${["easy", "med", "hard"].map(x => `<button class="tgl${(F.fl || FLDEF).lv === x ? " on" : ""}" data-ffll="${x}">${esc(t("diff_" + x))}</button>`).join("")}</div>
        <p class="muted" style="font-size:var(--t13);margin:0">${esc(t(F.game === "free" ? "hwFreeFl" : "hwFlNote"))}</p>` : ""}
      ${esAR(F.game) || F.game === "free" ? `<div id="hfAr">${arMarc[F.game] ? `<div class="row">${esc(t("arToF"))}: ${[3, 5].map(x => `<button class="tgl${+Object.assign({}, ARDEF, F.ar)[arMarc[F.game]] === x ? " on" : ""}" data-farm="${x}">${x}</button>`).join("")}</div>` : ""}${esJG(F.game) ? `<div class="row">⏱ ${esc(t("minutes"))}: ${[2, 4, 6].map(x => `<button class="tgl${+Object.assign({}, ARDEF, F.ar).min === x ? " on" : ""}" data-farn="${x}">${x}</button>`).join("")}</div>` : ""}
        <div class="row">🤖 ${esc(t("tnBot"))}${F.game === "free" ? " (🏟)" : ""}: ${["easy", "med", "hard"].map(x => `<button class="tgl${Object.assign({}, ARDEF, F.ar).lv === x ? " on" : ""}" data-farl="${x}">${esc(t("diff_" + x))}</button>`).join("")}${esJG(F.game) ? "" : `<label title="${esc(t("arIgH"))}"><input type="checkbox" id="hfArIg" ${(F.ar || {}).ig ? "checked" : ""}> ⚖ ${esc(t("arIg"))}</label>`}</div>
        <p class="muted" style="font-size:var(--t13);margin:0">${esc(t(esJG(F.game) ? "arHwNotaJ" : "arHwNota"))}</p></div>` : ""}
      <h3>2. ${esc(t("setupBanks"))}</h3>
      <input class="field" id="hfBq" type="search" placeholder="${esc(t("searchPh"))}" value="${esc(bq)}" style="width:100%;max-width:360px">
      <div class="bpick">${banks.filter(b => !bq || norm(b.name).includes(norm(bq))).map(b => `<label class="bp${F.banks.includes(b.id) ? " on" : ""}"><input type="checkbox" data-fbank="${b.id}" ${F.banks.includes(b.id) ? "checked" : ""}>
        <span><b>${esc(b.name)}</b><small>${esc(V.catName(b.cat))} · ${esc(V.cuentaSet(b))}</small></span></label>`).join("") || `<p class="muted">${esc(t("setupNoBanks"))}</p>`}</div>
      <h3>3. ${esc(t("setupTypes"))}</h3>
      ${K().formChipsHTML ? K().formChipsHTML(typeChip) : grp("w", "tgWords") + grp("q", "tgQs")}
      ${F.types.some(x => (QG.TYPES[x] || {}).k === "vo") ? `<p class="muted" style="font-size:var(--t13)">🎤 ${esc(t("hwVoiceNote"))}</p>` : ""}
      <h3>4. ${esc(t("hwFRules"))}</h3>
      <div class="row">🎯 ${esc(t("hwGoalMode"))}: <button class="tgl${F.gp ? "" : " on"}" data-fgm="n">${esc(t("hwGmN"))}</button><button class="tgl${F.gp ? " on" : ""}" data-fgm="p">${esc(t("hwGmP"))}</button></div>
      ${F.gp ? `<div class="row"><input class="field num" type="number" id="hfGp" min="50" max="100" value="${F.gp}"> ${esc(t("hwGpIn"))} <input class="field num" type="number" id="hfGoal" min="5" max="200" value="${F.goal}"> ${esc(t("hwGpLast"))}</div><p class="muted" style="font-size:var(--t13);margin:0">${esc(t("hwGpHelp"))}</p>`
        : `<div class="row">${esc(t("hwGoal"))}: <input class="field num" type="number" id="hfGoal" min="1" max="500" value="${F.goal}"> <span class="muted" style="font-size:var(--t14)">${esc(t("hwGoalHelp"))}</span></div>`}
      <div class="row"><label><input type="checkbox" id="hfSpeed" ${F.speed ? "checked" : ""}> ⚡ ${esc(t("optSpeed"))}</label><label><input type="checkbox" id="hfCombo" ${F.combo ? "checked" : ""}> 🔥 ${esc(t("optCombo"))}</label><label title="${esc(t("b5TcH"))}"><input type="checkbox" id="hfTc" ${F.tc ? "checked" : ""}> á ${esc(t("b5Tc"))}</label></div>
      ${conTm(F.game) ? `<div class="row">⏱ ${esc(t("timerQ"))}: ${["card", "fixed", "none"].map(m => `<button class="tgl${(F.tmode || "none") === m ? " on" : ""}" data-ftmo="${m}" title="${esc(t("tmoh_" + m))}">${esc(t(m === "card" && ["classic", "ruleta"].includes(F.game) ? "jgTmCard" : "tmo_" + m))}</button>`).join("")}
        ${F.tmode === "fixed" ? `<input class="field num" type="number" id="hfT" min="5" max="300" value="${F.timer > 0 ? F.timer : 20}"> s` : ""}</div>` : ""}
      ${F.game === "classic" ? `<p class="muted" style="font-size:var(--t13);margin:0">${esc(t("hwDopaNote"))}</p>` : ""}
      <h3>5. ${esc(t("hwQuien"))}</h3>
      <div class="hwln"><label><input type="checkbox" id="hfLn" ${F.ln && !pideCta(F.game) ? "checked" : ""} ${pideCta(F.game) ? "disabled" : ""}> 🔗 <b>${esc(t("hwLn"))}</b></label><p class="muted">${esc(t(pideCta(F.game) ? "hwLnNo" : "hwLnH"))}</p></div>
      <p style="margin:10px 0 4px">👥 <b>${esc(t("hwCta"))}</b></p>
      ${gs.length ? `<div class="chips">${gs.map(g => `<label class="chip${F.gids.includes(g.id) ? " on" : ""}"><input type="checkbox" data-fgrp="${g.id}" ${F.gids.includes(g.id) ? "checked" : ""} style="display:none">${esc(g.name)}</label>`).join("")}</div>`
        : `<p class="muted">${esc(t("hwNoGroups"))}</p>`}
      <div class="row" style="margin-top:10px"><label>${esc(t("hwOpenAt"))} <input class="field" type="datetime-local" id="hfOpen" value="${toInput(F.openAt)}"></label>
        <label>${esc(t("hwDueAtL"))} <input class="field" type="datetime-local" id="hfDue" value="${toInput(F.dueAt)}"></label>${dueBtns("data-fdue")}</div>
      ${window.PREFS ? PREFS.barHTML("hw") : ""}
      <p class="msg bad" id="hfErr"></p>
      <div class="row hwfin"><button class="btn small" id="hfCancel">${esc(t("cancel"))}</button><span class="sp"></span><button class="btn acc" id="hfGo" style="font-size:var(--t18)">📝 ${esc(t("hwCreate"))}</button></div>`;
    bindForm();
  }
  function readForm() {
    const F = TH.form, v = id => $(id) ? $(id).value : null;
    if ($("hfTitle")) F.title = v("hfTitle").trim(); if ($("hfArIg")) F.ar = Object.assign({}, ARDEF, F.ar, { ig: $("hfArIg").checked });
    if ($("hfGoal")) F.goal = Math.max(F.gp ? 5 : 1, Math.min(F.gp ? 200 : 500, parseInt(v("hfGoal"), 10) || 20));
    if ($("hfGp")) F.gp = Math.max(50, Math.min(100, parseInt(v("hfGp"), 10) || 80));
    if ($("hfT")) F.timer = Math.max(5, Math.min(300, parseInt(v("hfT"), 10) || 20));
    if ($("hfSpeed")) F.speed = $("hfSpeed").checked; if ($("hfCombo")) F.combo = $("hfCombo").checked; if ($("hfTc")) F.tc = $("hfTc").checked;      // b5
    if ($("hfLn") && !$("hfLn").disabled) F.ln = $("hfLn").checked;
    if ($("hfOpen")) F.openAt = fromInput(v("hfOpen")); if ($("hfDue")) F.dueAt = fromInput(v("hfDue"));
  }
  function bindForm() {
    const el = $("pHw"), F = TH.form, rer = () => { readForm(); renderForm(); };
    el.querySelectorAll("[data-fgame]").forEach(b => b.onclick = () => { readForm(); F.game = b.dataset.fgame; renderForm(); });
    el.querySelectorAll("[data-ftmo]").forEach(b => b.onclick = () => { readForm(); F.tmode = b.dataset.ftmo; renderForm(); });
    el.querySelectorAll("[data-fgm]").forEach(b => b.onclick = () => { readForm(); F.gp = b.dataset.fgm === "p" ? (F.gp || 80) : 0; if (F.gp && F.goal < 5) F.goal = 20; renderForm(); });
    el.querySelectorAll("[data-fdue]").forEach(b => b.onclick = () => { readForm(); F.dueAt = dueIn(+b.dataset.fdue); renderForm(); });
    el.querySelectorAll("[data-ftnf]").forEach(b => b.onclick = () => { readForm(); F.tn = Object.assign({}, TNDEF, F.tn, { f: b.dataset.ftnf }); renderForm(); });
    el.querySelectorAll("[data-ftnl]").forEach(b => b.onclick = () => { readForm(); F.tn = Object.assign({}, TNDEF, F.tn, { lv: b.dataset.ftnl }); renderForm(); });
    el.querySelectorAll("[data-ffls]").forEach(b => b.onclick = () => { readForm(); F.fl = Object.assign({}, FLDEF, F.fl, { size: +b.dataset.ffls }); renderForm(); });
    el.querySelectorAll("[data-ffll]").forEach(b => b.onclick = () => { readForm(); F.fl = Object.assign({}, FLDEF, F.fl, { lv: b.dataset.ffll }); renderForm(); });
    el.querySelectorAll("[data-farm]").forEach(b => b.onclick = () => { readForm(); F.ar = Object.assign({}, ARDEF, F.ar, { [arMarc[F.game]]: +b.dataset.farm }); renderForm(); });
    el.querySelectorAll("[data-farn]").forEach(b => b.onclick = () => { readForm(); F.ar = Object.assign({}, ARDEF, F.ar, { min: +b.dataset.farn }); renderForm(); });
    el.querySelectorAll("[data-farl]").forEach(b => b.onclick = () => { readForm(); F.ar = Object.assign({}, ARDEF, F.ar, { lv: b.dataset.farl }); renderForm(); });
    el.querySelectorAll("[data-fty]").forEach(b => b.onclick = () => { readForm(); const ty = b.dataset.fty; F.types = F.types.includes(ty) ? F.types.filter(x => x !== ty) : [...F.types, ty]; renderForm(); });
    el.querySelectorAll("[data-fcat]").forEach(b => b.onclick = () => { readForm(); F.cats[b.dataset.fcat] = !F.cats[b.dataset.fcat]; renderForm(); });
    el.querySelectorAll("[data-fbank]").forEach(b => b.onchange = async () => { readForm(); const id = b.dataset.fbank;
      F.banks = b.checked ? [...new Set([...F.banks, id])] : F.banks.filter(x => x !== id); if (b.checked) await K().loadCards(id); renderForm(); });
    el.querySelectorAll("[data-fgrp]").forEach(b => b.onchange = () => { readForm(); const id = b.dataset.fgrp; F.gids = b.checked ? [...new Set([...F.gids, id])] : F.gids.filter(x => x !== id); renderForm(); });
    const bq = $("hfBq"); bq.oninput = () => { F._bq = bq.value; const pos = bq.selectionStart; rer(); const n = $("hfBq"); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
    if (window.PREFS) PREFS.wireBar(el, "hw", () => { readForm(); return F; }, c => { readForm(); Object.assign(F, c); renderForm(); });
    $("hfBack").onclick = $("hfCancel").onclick = () => { TH.view = "list"; TH.form = null; render(); };
    $("hfGo").onclick = async () => { readForm(); $("hfGo").disabled = true; try { await saveNew(); } catch (e) { console.error(e); $("hfErr").textContent = t("saveError"); } const b = $("hfGo"); if (b) b.disabled = false; };
  }
  /* crea los deberes a partir de un formulario F ({title, game, banks, types, cats, goal, gids, openAt, dueAt, speed, combo}); err(clave) y status(texto) pintan los avisos; devuelve el id o false */
  async function submitHw(F, err, status) {
    const now = B.now();
    F.banks = F.banks.filter(id => V.banks()[id]); F.gids = F.gids.filter(id => groupsMap()[id]);
    if (!F.banks.length) return err("errNoBank");
    const conLn = !!F.ln && !pideCta(F.game); if (!F.gids.length && !conLn) return err(pideCta(F.game) ? "hwLnNo" : "hwErrGroup");
    if (!F.openAt || !F.dueAt) return err("hwErrDates");
    if (F.dueAt <= F.openAt || F.dueAt <= now) return err("hwErrDue");
    status(t("loading"));
    const C = await K().buildContent({ game: esAR(F.game) ? "free" : F.game, banks: F.banks, types: F.types, cats: F.cats, n: NQ });          // 14D·b2: todos con el motor común (también Tenis, Flota y Libre elección)
    if (!C.qs.length) return err(C.sinTipo ? "jgNoQsAuto" : "errNoTypes");
    /* 10C: tiempo por pregunta en Classic/Ruleta/Libre (card = el de cada ficha · fixed = igual para todas · none = sin límite); Tenis y Flota usan el tiempo de su nivel */
    const tmode = conTm(F.game) ? (F.tmode || "none") : "none", tsec = Math.max(5, Math.min(300, +F.timer || 20));
    C.qs.forEach(q => { if (tmode === "fixed") q.tm = tsec; else if (tmode === "none") delete q.tm; });
    const id = rid(), gm = groupsMap(), title = F.title || F.banks.map(b => V.banks()[b].name).join(", ").slice(0, 80);
    const imgs = {}; for (const im of C.ids) { const d = await V.getImg(im); if (d) imgs[im] = d; }
    const auds = {}; for (const a of (C.auds || [])) { try { const d = V.getAud ? await V.getAud(a) : null; if (d) auds[a] = d; } catch (e) { console.error(e); } }      // 14D: audios grabados
    const groups = {}; F.gids.forEach(g => groups[g] = gm[g].name); if (conLn) groups[LK] = "🔗";
    const hw = { owner: me().uid, title, game: F.game, goal: F.goal, ...(F.gp ? { gp: F.gp } : {}), groups, openAt: F.openAt, dueAt: F.dueAt, due0: F.dueAt, speed: !!F.speed, combo: !!F.combo, tc: F.tc === true, tmode, ...(tmode === "fixed" ? { timer: tsec } : {}),
      types: C.types, banks: F.banks.map(b => V.banks()[b].name), cfg: { banks: F.banks, types: F.types, cats: F.cats }, qs: C.qs, bk: C.bk, at: now,
      ...(C.tipos ? { motor: 1, tipos: C.tipos } : {}) };
    if (C.cr && Object.keys(C.cr).length) hw.cr = C.cr;
    if (F.game === "tenis" || F.game === "free") hw.tn = Object.assign({}, TNDEF, F.tn || {});
    if (F.game === "flota" || F.game === "free") hw.fl = Object.assign({}, FLDEF, F.fl || {});            // Fase 9: tablero y nivel de la máquina          // Fase 8C: formato y nivel de la máquina (el alumno juega contra ella)
    if (esAR(F.game) || F.game === "free") hw.ar = Object.assign({}, ARDEF, F.ar || {});                    // Fase 19: goles o puntos, nivel de la máquina y «todos iguales»
    if (conLn) { hw.ln = await lnPub(id, hw, imgs, auds); if (!hw.ln) return err("saveError"); }
    const upd = { ["hw/" + id]: hw }; if (Object.keys(imgs).length) upd["hwimg/" + id] = imgs; if (Object.keys(auds).length) upd["hwaud/" + id] = auds;
    Object.keys(groups).forEach(g => upd[`hwl/${me().uid}/${g}/${id}`] = { title, game: F.game, goal: F.goal, ...(F.gp ? { gp: F.gp } : {}), openAt: F.openAt, dueAt: F.dueAt, at: now, ...(hw.ln ? { ln: hw.ln } : {}) });
    try { await B.update("", upd); } catch (e) { if (hw.ln) B.remove("pub/fc/" + hw.ln).catch(() => {}); throw e; }
    if (F.gids[0]) LSset("vdmGroup", F.gids[0]); if (!pideCta(F.game)) LSset("vdmHwLn", !!F.ln); toast(t("hwCreated"));
    return id;
  }
  /* 🔗 copia publicada para hacerlos sin cuenta: solo lo que hace falta para jugar (sin grupos ni nombres de sets) */
  const LNFUERA = ["owner", "groups", "banks", "cfg", "bk", "types", "tipos", "cr", "ln", "at"];
  async function lnPub(id, hw, imgs, auds) {
    const c = JSON.parse(JSON.stringify(hw)); LNFUERA.forEach(k => delete c[k]); c.cta = Object.keys(hw.groups || {}).some(g => g !== LK);
    return window.EX && EX.newCode ? EX.newCode({ owner: me().uid, kind: "hw", name: hw.title, cards: [0], named: true, hid: id, hw: c, imgs: imgs || {}, auds: auds || {}, createdAt: B.now() }) : "";
  }
  async function saveNew() {
    const F = TH.form, id = await submitHw(F, k => { $("hfErr").textContent = t(k); return false; }, m => { $("hfErr").textContent = m; });
    if (!id) return false;
    TH.form = null; TH.view = "list"; openDetail(id);
  }
  /* Fase 6B · deberes desde la tarjeta del banco: título, cierre, objetivo y grupo; Classic con tipos en «Mezcla». Lo demás, en «Avanzadas» (el formulario completo). */
  const MIX_K = ["ch", "tf", "mt", "tl", "cl", "wr", "hu"];
  async function quick(pre) {
    pre = pre || {}; const banks = (pre.banks || []).filter(id => V.banks()[id]);
    if (!banks.length) return create(pre);
    const gs = V.groups(), now = B.now(), d = new Date(now + 7 * DAY); d.setHours(23, 59, 0, 0);
    const lastG = LSget("vdmGroup", ""), sel = new Set(lastG && groupsMap()[lastG] ? [lastG] : []);
    const title0 = banks.map(id => V.banks()[id].name).join(", ").slice(0, 80);
    const r = await openModal(`<h2>📝 ${esc(t("hwQuickTitle"))}</h2><p class="muted" style="margin:0 0 8px">${esc(t("hwQuickBank", { b: title0 }))}</p>
      <label>${esc(t("hwFTitle"))}</label><input class="field w" id="qhT" maxlength="80" value="${esc(title0)}">
      <label>${esc(t("hwDueAtL"))}</label><div class="row" style="margin:0"><input class="field" type="datetime-local" id="qhD" value="${toInput(d.getTime())}">${dueBtns("data-qdue")}</div>
      <label>${esc(t("hwGoal"))}</label><input class="field num" type="number" id="qhG" min="1" max="500" value="20">
      <label>${esc(t("hwQuien"))}</label>
      <label class="hwln" style="font-weight:400"><input type="checkbox" id="qhLn" ${LSget("vdmHwLn", true) ? "checked" : ""}> 🔗 ${esc(t("hwLn"))}</label>
      ${gs.length ? `<div class="chips">${gs.map(g => `<label class="chip${sel.has(g.id) ? " on" : ""}"><input type="checkbox" data-qg="${g.id}" ${sel.has(g.id) ? "checked" : ""} style="display:none">${esc(g.name)}</label>`).join("")}</div>` : ""}
      <p class="msg bad" id="qhErr"></p>
      <div class="mbtns"><button class="btn small" id="qhAdv">⚙ ${esc(t("hwQuickAdv"))}</button><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="qhOk">📝 ${esc(t("hwQuickGo"))}</button></div>`,
      { sticky: true, onOpen: (m, done) => {
        m.querySelectorAll("[data-qg]").forEach(c => c.onchange = () => c.parentElement.classList.toggle("on", c.checked));
        m.querySelectorAll("[data-qdue]").forEach(b => b.onclick = () => { m.querySelector("#qhD").value = toInput(dueIn(+b.dataset.qdue)); });
        const read = () => ({ title: m.querySelector("#qhT").value.trim() || title0, dueAt: fromInput(m.querySelector("#qhD").value), goal: Math.max(1, Math.min(500, parseInt(m.querySelector("#qhG").value, 10) || 20)), gids: [...m.querySelectorAll("[data-qg]:checked")].map(c => c.dataset.qg), ln: m.querySelector("#qhLn").checked });
        m.querySelector("#qhAdv").onclick = () => done({ adv: read() });
        m.querySelector("#qhOk").onclick = async () => {
          const o = read(), e = m.querySelector("#qhErr"), btn = m.querySelector("#qhOk"); e.textContent = "";
          if (!o.gids.length && !o.ln) { e.textContent = t("hwErrGroup"); return; }
          btn.disabled = true;
          try {
            const ctx = QG.context(await cardsOf(banks), DEF.cats), types = QG.ORDER.filter(ty => QG.usable(ty, ctx) && MIX_K.includes((QG.TYPES[ty] || {}).k));
            const F = Object.assign(JSON.parse(JSON.stringify(DEF)), o, { game: "classic", banks, types, openAt: B.now() });
            const id = await submitHw(F, k => { e.textContent = t(k); return false; }, x => { e.textContent = x; });
            if (id) done({ id }); else btn.disabled = false;
          } catch (x) { console.error(x); e.textContent = t("saveError"); btn.disabled = false; }
        }; } });
    if (!r) return;
    if (r.adv) return create(Object.assign({}, pre, { banks, title: r.adv.title, dueAt: r.adv.dueAt, goal: r.adv.goal, gids: r.adv.gids, ln: r.adv.ln }));
    if (window.setMainHw) await window.setMainHw();
    TH.form = null; TH.view = "list"; openDetail(r.id);
  }
  async function duplicate(id) {
    const h = TH.full[id] || await B.get("hw/" + id); if (!h) return;
    create({ title: h.title + " (2)", game: h.game, banks: (h.cfg && h.cfg.banks) || [], types: (h.cfg && h.cfg.types) || h.types || [], cats: (h.cfg && h.cfg.cats) || {}, goal: h.goal, gp: h.gp || 0, speed: h.speed, combo: h.combo, tmode: h.tmode || "none", timer: h.timer || 20, tn: h.tn || undefined, fl: h.fl || undefined, ar: h.ar || undefined, tc: h.tc === true, gids: Object.keys(h.groups || {}).filter(g => g !== LK), ln: lnOn(h) || !h.ln && LSget("vdmHwLn", true) });
  }

  /* ---- editar / reabrir (el contenido no cambia: los resultados dependen de él) ---- */
  async function editHw(id, reopen) {
    const h = await B.get("hw/" + id); if (!h) return; const gs = V.groups(), now = B.now();
    let due = h.dueAt; if (reopen && due < now) { const d = new Date(now + 2 * DAY); d.setHours(23, 59, 0, 0); due = d.getTime(); }
    const r = await openModal(`<h2>${esc(t(reopen ? "hwReopen" : "hwEdit"))}</h2>
      ${reopen ? `<p style="font-size:var(--tx)">${esc(t("hwReopenHelp"))}</p>` : ""}
      <label>${esc(t("hwFTitle"))}</label><input class="field w" id="eT" maxlength="80" value="${esc(h.title)}">
      ${h.gp ? `<label>🎯 ${esc(t("hwGmP"))}</label><div class="row" style="margin:0"><input class="field num" type="number" id="eP" min="50" max="100" value="${h.gp}"> ${esc(t("hwGpIn"))} <input class="field num" type="number" id="eG" min="5" max="200" value="${h.goal}"> ${esc(t("hwGpLast"))}</div>`
        : `<label>${esc(t("hwGoal"))}</label><input class="field num" type="number" id="eG" min="1" max="500" value="${h.goal}">`}
      <label>${esc(t("hwQuien"))}</label>${pideCta(h.game) ? "" : `<label class="hwln" style="font-weight:400"><input type="checkbox" id="eLn" ${lnOn(h) ? "checked" : ""}> 🔗 ${esc(t("hwLn"))}</label>`}
      <div class="chips">${gs.map(g => `<label class="chip${h.groups && h.groups[g.id] ? " on" : ""}"><input type="checkbox" data-eg="${g.id}" ${h.groups && h.groups[g.id] ? "checked" : ""} style="display:none">${esc(g.name)}</label>`).join("")}</div>
      <div class="row" style="margin-top:8px"><label>${esc(t("hwOpenAt"))} <input class="field" type="datetime-local" id="eO" value="${toInput(h.openAt)}"></label>
        <label>${esc(t("hwDueAtL"))} <input class="field" type="datetime-local" id="eD" value="${toInput(due)}"></label>${dueBtns("data-edue")}</div>
      <p class="muted" style="font-size:var(--t13)">${esc(t("hwEditNote"))}</p><p class="msg bad" id="eErr"></p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="eOk">${esc(t("save"))}</button></div>`,
      { sticky: true, onOpen: (m, done) => {
        m.querySelectorAll("[data-eg]").forEach(c => c.onchange = () => c.parentElement.classList.toggle("on", c.checked));
        m.querySelectorAll("[data-edue]").forEach(b => b.onclick = () => { m.querySelector("#eD").value = toInput(dueIn(+b.dataset.edue)); });
        m.querySelector("#eOk").onclick = () => { const o = { title: m.querySelector("#eT").value.trim() || h.title, goal: Math.max(h.gp ? 5 : 1, Math.min(h.gp ? 200 : 500, parseInt(m.querySelector("#eG").value, 10) || h.goal)),
            ...(h.gp ? { gp: Math.max(50, Math.min(100, parseInt(m.querySelector("#eP").value, 10) || h.gp)) } : {}),
            gids: [...m.querySelectorAll("[data-eg]:checked")].map(c => c.dataset.eg), ln: !!(m.querySelector("#eLn") || {}).checked, openAt: fromInput(m.querySelector("#eO").value), dueAt: fromInput(m.querySelector("#eD").value) };
          const e = m.querySelector("#eErr");
          if (!o.gids.length && !o.ln) { e.textContent = t("hwErrGroup"); return; }
          if (!o.openAt || !o.dueAt || o.dueAt <= o.openAt) { e.textContent = t("hwErrDue"); return; }
          done(o); }; } });
    if (!r) return;
    const gm = groupsMap(), groups = {}; r.gids.forEach(g => groups[g] = (gm[g] || {}).name || ""); if (r.ln) groups[LK] = "🔗";
    let ln = h.ln || ""; const hE = { ...h, title: r.title, goal: r.goal, ...(r.gp ? { gp: r.gp } : {}), openAt: r.openAt, dueAt: r.dueAt, groups };
    try { if (r.ln && !ln) { ln = await lnPub(id, hE, await B.get("hwimg/" + id), await B.get("hwaud/" + id)); if (!ln) throw new Error("ln"); } } catch (e) { console.error(e); return toast(t("saveError"), true); }
    const upd = { [`hw/${id}/title`]: r.title, [`hw/${id}/goal`]: r.goal, [`hw/${id}/groups`]: groups, [`hw/${id}/openAt`]: r.openAt, [`hw/${id}/dueAt`]: r.dueAt };
    if (r.gp) upd[`hw/${id}/gp`] = r.gp;
    if (ln) { const P = "pub/fc/" + ln; Object.assign(upd, { [`hw/${id}/ln`]: ln });      // la copia del enlace va a la par (named = false: enlace cerrado; lo hecho se conserva)
      if (h.ln) Object.assign(upd, { [P + "/named"]: r.ln, [P + "/name"]: r.title, [P + "/hw/title"]: r.title, [P + "/hw/goal"]: r.goal, [P + "/hw/openAt"]: r.openAt, [P + "/hw/dueAt"]: r.dueAt, [P + "/hw/cta"]: !!r.gids.length, ...(r.gp ? { [P + "/hw/gp"]: r.gp } : {}) }); }
    const old = Object.keys(h.groups || {});
    old.filter(g => !groups[g]).forEach(g => upd[`hwl/${me().uid}/${g}/${id}`] = null);
    Object.keys(groups).forEach(g => upd[`hwl/${me().uid}/${g}/${id}`] = { title: r.title, game: h.game, goal: r.goal, ...(r.gp ? { gp: r.gp } : {}), openAt: r.openAt, dueAt: r.dueAt, at: h.at || B.now(), up: B.now(), ...(ln ? { ln } : {}) });
    try { await B.update("", upd); delete TH.full[id]; toast(t(reopen ? "hwReopened" : "savedOk")); if (TH.view === "detail") openDetail(id); }
    catch (e) { console.error(e); toast(t("saveError"), true); }
  }
  async function removeHw(id) {
    const h = TH.list[id]; if (!h) return;
    if (!await confirmBox(t("hwDeleteQ", { name: h.title }), t("delete"))) return;
    if (window.SUG) try { await SUG.deberes(id, TH.full[id], true); } catch (e) { console.warn(e); }                        // 16C: lo que falte por enviar, antes de borrar
    const upd = { ["hw/" + id]: null, ["hwimg/" + id]: null, ["hwaud/" + id]: null, ["hwres/" + id]: null, ["hwans/" + id]: null, ["hwsug/" + id]: null, [`teachers/${me().uid}/hwg/${id}`]: null, ...(window.SUG ? SUG.olvida(id) : {}) };
    (h.gids || []).forEach(g => upd[`hwl/${me().uid}/${g}/${id}`] = null);
    if (h.ln) { lkFuera(id); try { await B.remove("pub/res/" + h.ln); } catch (e) { console.error(e); } upd["pub/fc/" + h.ln] = null; }      // primero los resultados: para borrarlos, la regla mira de quién es la copia
    try { await B.update("", upd); toast(t("hwDeleted")); if (TH.cur === id) { TH.view = "list"; TH.cur = null; } render(); } catch (e) { console.error(e); toast(t("saveError"), true); }
  }

  /* ---- detalle: estadísticas sin nota ---- */
  NAV.def("hw", { hay: id => !!TH.list[id], nombre: id => (TH.list[id] || {}).title || "", ids: () => ordenHw(TH.filter === "closed" ? "hwc" : "hw").map(h => h.id), abrir: async id => { await openDetail(id); window.scrollTo(0, 0); } });
  async function openDetail(id) {
    if (window.setMainHw) await window.setMainHw();
    TH.view = "detail"; TH.cur = id; TH.perQ = null; unsubDetail();
    const el = $("pHw"); el.innerHTML = `<p class="muted">${esc(t("loading"))}</p>`;
    try { TH.full[id] = await B.get("hw/" + id); } catch (e) { console.error(e); }
    if (!TH.full[id]) { TH.view = "list"; TH.cur = null; return render(); }
    subDetail(id); render();
    if (window.SUG) SUG.deberes(id, TH.full[id], B.now() > TH.full[id].dueAt).then(() => { const el2 = $("hdSug"); if (el2 && TH.cur === id) SUG.pinta(el2, id); }).catch(e => console.warn("sugerencias", e));      // 16C: se ven ya; a 🛡 van al pasar el plazo
  }
  /* 13.0: mientras está abierto el detalle, sus respuestas (para corregir con la clave) y las notas a mano */
  function unsubDetail() { (TH.dOffs || []).forEach(f => { try { f(); } catch (e) {} }); TH.dOffs = []; TH.ans = null; TH.grades = {}; }
  function subDetail(id) {
    unsubDetail();
    TH.dOffs = [B.on(`hwans/${id}`, v => { if (TH.cur !== id) return; TH.ans = v || {}; render(); }),
      B.on(`teachers/${me().uid}/hwg/${id}`, v => { if (TH.cur !== id) return; TH.grades = v || {}; render(); })];
  }
  function rankRows(id) {
    const h = TH.full[id], A = TH.ans;
    return rowsOf(id, Object.keys(h.groups || {})).map(x => { const X = A ? recalc(h, (esLk(x.sid) ? lkDe(id, x.sid).a : A[x.sid]) || {}) : null; return { ...x, X, df: X ? diffOf(x.r, X) : [], g: (TH.grades || {})[x.sid] || null }; })
      .sort((a, b) => ((b.r && b.r.pts) || 0) - ((a.r && a.r.pts) || 0) || ((b.X || b.r || {}).cor || 0) - ((a.X || a.r || {}).cor || 0) || ORD.cmp(String(a.s.u || ""), String(b.s.u || "")));
  }
  /* % y tiempo: con la clave (X) si ya están las respuestas; si no, lo que dice el móvil (r) */
  const accOf = x => { const o = x.X || x.r || {}, n = x.X ? x.X.n : (o.cor || 0) + (o.wr || 0); return { n, p: n ? pct(o.cor || 0, n) : null, ms: o.ms || 0 }; };
  const gradeTxt = g => g && g.n != null && g.n !== "" ? String(g.n) : "";
  function renderDetail(el) {
    const id = TH.cur, h = TH.full[id]; if (!h) return;
    const now = B.now(), st = stateOf(h, now), rows = rankRows(id), gm = groupsMap();
    const c = { done: 0, late: 0, doing: 0, none: 0 }; rows.forEach(x => c[stuState(x.r, h)]++);
    const played = rows.filter(x => accOf(x).n > 0), totN = played.reduce((a, x) => a + accOf(x).n, 0), totC = played.reduce((a, x) => a + ((x.X || x.r).cor || 0), 0);
    const nWarn = rows.filter(x => x.df.length).length;
    const kp = (v, l) => `<div class="kpi"><b>${v}</b><span>${esc(l)}</span></div>`;
    const stTag = x => { const s = stuState(x.r, h); return `<span class="hwst ${s}">${esc(t("hwSt_" + s))}</span>`; };
    const podium = played.filter(x => x.r && x.r.n > 0).slice(0, 3);
    el.innerHTML = `<div class="row"><button class="btn small" id="hdBack">← ${esc(t("hwTitle"))}</button>${NAV.html("hw", id)}<h2 style="margin:0;overflow-wrap:anywhere">${gameIco(h.game)} ${esc(h.title)}</h2><span class="sp"></span>
        <button class="btn icon" id="hdMore" aria-label="${esc(t("actions"))}">⋯</button></div>
      <p class="muted" style="margin:4px 0">${esc(gName(h.game))} · ${esc((h.banks || []).join(", "))} · ${esc(goalTxt(h))} · ${esc(Object.keys(h.groups || {}).map(g => nomG(g, h, gm)).join(", "))}</p>
      <p style="margin:4px 0;font-size:var(--tx)"><span class="hwst ${st}">${esc(t("hwS_" + st))}</span> ${esc(t("hwOpenAt"))}: ${esc(fmtWhen(h.openAt))} · ${esc(t("hwDueAtL"))}: <b>${esc(fmtWhen(h.dueAt))}</b>${h.due0 && h.due0 !== h.dueAt ? ` <span class="muted">(${esc(t("hwDue0", { d: fmtWhen(h.due0) }))})</span>` : ""}</p>
      <div class="row">${st === "closed" ? `<button class="btn small acc" id="hdReopen">🔓 ${esc(t("hwReopen"))}</button>` : ""}<button class="btn small" id="hdEdit">✏️ ${esc(t("hwEdit"))}</button>
        <button class="btn small${lnOn(h) && st === "open" ? " acc" : ""}" id="hdLn">⧉ ${esc(t("copyLink"))}</button><button class="btn small" id="hdQR">▦ ${esc(t("libShowQR"))}</button><button class="btn small" id="hdCSV">⬇ CSV</button></div>
      ${lnOn(h) ? `<p class="muted" style="font-size:var(--t14);margin:6px 0 0">🔗 ${esc(t(Object.keys(h.groups).length > 1 ? "hwLnDet2" : "hwLnDet"))}</p>` : ""}
      <div class="kpis" style="margin-top:10px">${kp(`${c.done + c.late}/${rows.length}`, t("hwSt_done"))}${kp(c.doing, t("hwSt_doing"))}${kp(c.none, t("hwSt_none"))}${kp(totN ? pct(totC, totN) + " %" : "—", t("kAcc"))}</div>
      <p class="muted hwkey" style="font-size:var(--t13);margin:6px 0 0">${TH.ans ? "🔑 " + esc(t("hwKeyNote")) : esc(t("loading"))}${nWarn ? ` · <b class="hwwarn">⚠ ${esc(t("hwWarnN", { n: nWarn }))}</b>` : ""}</p>
      ${podium.length ? `<div id="podium">${[[1, "p2", "🥈"], [0, "p1", "🥇"], [2, "p3", "🥉"]].map(([i, c, m]) => podium[i] ? `<div class="pcol ${c}"><div class="pname">${V.avImg(podium[i].s.av)} ${esc(podium[i].s.u)}</div><div class="ppts">${podium[i].r.pts || 0} ${esc(t("pts"))}</div><div class="pblock">${m}</div></div>` : `<div class="pcol ${c}"></div>`).join("")}</div>` : ""}
      <h3>${esc(t("hwRanking"))}</h3>
      ${rows.length ? `<div class="hwtable"><div class="hwtr head"><span>#</span><span>${esc(t("stuUser"))}</span><span>${esc(t("hwState"))}</span><span>${esc(t("pts"))}</span><span>${esc(t("hwAccCol"))}</span><span>${esc(t("hwTime"))}</span><span>${esc(t("hwTries"))}</span><span>${esc(t("hwGradeCol"))}</span></div>
        ${rows.map((x, i) => { const r = x.r || {}, a = accOf(x), gt = gradeTxt(x.g);
          return `<div class="hwtr" data-hstu="${esc(x.sid)}"><span>${r.n ? i + 1 : ""}</span><span class="hu">${V.avImg(x.s.av)}<b>${x.s.ln ? `<span title="${esc(t("hwLnS"))}">🔗</span> ` : ""}${esc(x.s.u)}</b></span><span>${stTag(x)}${r.doneAt ? `<small class="muted"> ${esc(fmtWhen(r.doneAt))}</small>` : ""}</span>
          <span>${r.pts || 0}</span><span class="hwacc">${a.p != null ? `<b>${a.p} %</b><small class="muted">${esc(t("hwNResp", { n: a.n }))}</small>` : "—"}${x.df.length ? ` <b class="hwwarn" data-hwarn="${esc(x.sid)}" title="${esc(t("hwWarnT"))}">⚠</b>` : ""}</span>
          <span>${a.ms ? esc(fmtDur(a.ms)) : "—"}</span><span>${r.ses || 0}</span>
          <span><button class="btn small hwgr${gt ? " set" : ""}" data-hgrade="${esc(x.sid)}" title="${esc(gt ? t("hwGradeAdj") : t("hwGradeSet"))}">${gt ? esc(gt) + " ✏" : "✏"}</button></span></div>`; }).join("")}</div>`
        : `<p class="muted">${esc(t(lnOn(h) ? "hwLnNadie" : "hwNoStudents"))}</p>`}
      <p class="muted" style="font-size:var(--t13);margin:6px 0 0">${esc(t("hwGradeNote"))}</p>
      <div id="hdSug"></div>
      <h3>${esc(t("hwPerQ"))}</h3>
      <div id="hdPerQ">${TH.perQ ? perQHTML(h) : `<button class="btn small" id="hdLoadQ">📊 ${esc(t("hwPerQLoad"))}</button>`}</div>`;
    $("hdBack").onclick = () => { TH.view = "list"; TH.cur = null; unsubDetail(); render(); };
    $("hdMore").onclick = e => { e.stopPropagation(); hwMenu($("hdMore"), id); };
    $("hdEdit").onclick = () => editHw(id); if ($("hdReopen")) $("hdReopen").onclick = () => editHw(id, true);
    $("hdQR").onclick = () => showQR(hwLink(id, h), h.title); $("hdLn").onclick = () => copyText(hwLink(id, h));
    $("hdCSV").onclick = () => csv(id);
    if (window.SUG) SUG.pinta($("hdSug"), id);
    const lq = $("hdLoadQ"); if (lq) lq.onclick = async () => { lq.disabled = true; try { TH.perQ = { id, a: conLk(id, await B.get("hwans/" + id) || {}) }; } catch (e) { console.error(e); }
      try { const hw = TH.full[id] || await B.get("hw/" + id), byK = {}; Object.values(TH.perQ.a).forEach(S => ansList(S).forEach(x => { if (x.k == null || !hw.qs[x.k]) return; const c = byK[x.k] = byK[x.k] || { n: 0, ok: 0 }; c.n++; if (judge(hw.qs[x.k], x, hw.tc).ok) c.ok++; })); if (hw) await K().statsFromHw(id, hw, byK); } catch (e) { console.error(e); }   // 10C: alimenta la dificultad real de cada ficha
      render(); };
    el.querySelectorAll("[data-hstu]").forEach(r => r.onclick = e => { if (e.target.closest("[data-hgrade],[data-hwarn]")) return; stuDetail(id, r.dataset.hstu); });
    el.querySelectorAll("[data-hgrade]").forEach(b => b.onclick = e => { e.stopPropagation(); gradeModal(id, b.dataset.hgrade); });
    el.querySelectorAll("[data-hwarn]").forEach(b => b.onclick = e => { e.stopPropagation(); stuDetail(id, b.dataset.hwarn); });
  }
  /* 13.0: nota a mano (texto corto libre: «4», «85 %», «5−»…) hasta que exista la fórmula de TK */
  async function gradeModal(id, sid) {
    const s = sDe(id, sid), g = (TH.grades || {})[sid] || null;
    const r = await openModal(`<h2>✏ ${esc(t("hwGradeT", { u: s.u }))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("hwGradeHelp"))}</p>
      <input class="field w" id="hgIn" maxlength="8" value="${esc(gradeTxt(g))}" autocomplete="off" style="font-size:var(--t24);text-align:center">
      ${g && g.at ? `<p class="muted" style="font-size:var(--t13)">${esc(t("hwGradeAdjAt", { d: fmtWhen(g.at) }))}</p>` : ""}
      <div class="mbtns">${g ? `<button class="btn small bad" data-a="del">🗑 ${esc(t("hwGradeDel"))}</button>` : ""}<button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" data-a="ok">${esc(t("save"))}</button></div>`,
      { onOpen: (m, done) => { const i = m.querySelector("#hgIn"); setTimeout(() => { i.focus(); i.select(); }, 30); i.onkeydown = e => { if (e.key === "Enter") done("ok:" + i.value); };
        m.querySelectorAll("[data-a]").forEach(b => b.onclick = () => done(b.dataset.a === "ok" ? "ok:" + i.value : b.dataset.a)); } });
    if (!r) return;
    const path = `teachers/${me().uid}/hwg/${id}/${sid}`, v = r.startsWith("ok:") ? r.slice(3).trim().slice(0, 8) : "";
    try { if (r === "del" || !v) await B.remove(path); else await B.set(path, { n: v, at: B.now() }); toast(t("savedOk")); } catch (e) { console.error(e); toast(t("saveError"), true); }
  }
  function perQHTML(h) {
    if (!TH.perQ || TH.perQ.id !== TH.cur) return "";
    const by = {};
    ents(TH.perQ.a).forEach(([, list]) => ansList(list).forEach(a => { const q = h.qs[a.k]; if (!q) return; const key = q.lbl || q.t, j = judge(q, a, h.tc), ok = j.ok;
      const o = by[key] = by[key] || { n: 0, ok: 0, bad: {}, pis: 0 }; o.n++; if (ok) o.ok++; else if (j.pi) o.pis++; else { const g = String(a.g || "—").slice(0, 40); o.bad[g] = (o.bad[g] || 0) + 1; } }));
    const L = ents(by).sort((a, b) => pct(a[1].ok, a[1].n) - pct(b[1].ok, b[1].n) || b[1].n - a[1].n);
    if (!L.length) return `<p class="muted">${esc(t("hwNoAnswers"))}</p>`;
    return `<div class="hwq">${L.map(([lbl, o]) => { const p = pct(o.ok, o.n), bad = ents(o.bad).sort((a, b) => b[1] - a[1]).slice(0, 3);
      return `<div class="hwqr"><div class="hwqb"><div style="width:${p}%;background:${p >= 70 ? "var(--ok)" : p >= 40 ? "var(--av)" : "var(--bad)"}"></div></div><b>${p} %</b><span class="ql">${esc(lbl)}</span><span class="muted">${o.ok}/${o.n}</span>
        ${o.pis ? `<span class="pisT">💡 ${esc(t("sqPis"))} ×${o.pis}</span>` : ""}${bad.length ? `<span class="qbad">✘ ${bad.map(([g, n]) => esc(g) + (n > 1 ? " ×" + n : "")).join(" · ")}</span>` : ""}</div>`; }).join("")}</div>`;
  }
  async function stuDetail(id, sid) {
    const h = TH.full[id], s = sDe(id, sid), r = rDe(id, sid);
    let a = esLk(sid) ? lkDe(id, sid).a || {} : (TH.ans && TH.cur === id) ? TH.ans[sid] : null; if (!a) { try { a = await B.get(`hwans/${id}/${sid}`) || {}; } catch (e) { console.error(e); a = {}; } }
    const X = recalc(h, a), df = diffOf(r, X), g = (TH.grades || {})[sid] || null, L = ansList(a);
    const rt = q => { try { return K().rText ? K().rText(q) : QG.rightText(q); } catch (e) { return ""; } };
    await openModal(`<h2>${V.avImg(s.av)} ${s.ln ? "🔗 " : ""}${esc(s.u)}</h2>
      <div class="kpis" style="margin:6px 0">${[[X.n ? pct(X.cor, X.n) + " %" : "—", t("kAcc")], [fmtDur(X.ms), t("hwTime")], [r.ses || 0, t("hwTries")], [r.pts || 0, t("pts")], [gradeTxt(g) || "—", t("hwGradeCol")]].map(([v, l]) => `<div class="kpi"><b>${esc(String(v))}</b><span>${esc(l)}</span></div>`).join("")}</div>
      <p style="margin:4px 0">${esc(t("hwSt_" + stuState(r, h)))} · ${esc(t("hwNResp", { n: X.n }))}${g ? ` · <b>✏ ${esc(t("hwGradeAdj"))}</b>${g.at ? ` <small class="muted">(${esc(fmtWhen(g.at))})</small>` : ""}` : ""}</p>
      ${df.length ? `<div class="hwdiff"><b>⚠ ${esc(t("hwWarnT"))}</b><ul>${df.map(([k, m, c]) => `<li>${esc(t(k, { m, c }))}</li>`).join("")}</ul></div>` : (X.n ? `<p class="muted" style="font-size:var(--t14)">🔑 ${esc(t("hwKeyOk"))}</p>` : "")}
      ${X.dev ? `<p class="muted" style="font-size:var(--t13)">📱 ${esc(t("hwDevNote", { n: X.dev }))}</p>` : ""}${X.old ? `<p class="muted" style="font-size:var(--t13)">🕘 ${esc(t("hwOldNote", { n: X.old }))}</p>` : ""}
      ${r.first ? `<p class="muted" style="font-size:var(--t14)">${esc(t("hwFirstLast", { a: fmtWhen(r.first), b: fmtWhen(r.last) }))}</p>` : ""}
      <div style="max-height:46vh;overflow:auto">${L.map(x => { const q = h.qs[x.k] || {}, j = judge(h.qs[x.k], x, h.tc);
        return `<div class="arow ${j.ok ? "y" : j.pi ? "p" : "n"}"><b>${j.ok ? "✔" : j.pi ? "💡" : "✘"} ${esc(q.lbl || "")}</b>${j.dev ? " 📱" : ""}${j.old ? " 🕘" : ""} <small class="muted">${esc(fmtDur(x.ms))}</small>
          <div class="muted">${esc(t("hwGave"))}: <b>${esc(x.g || "—")}</b>${j.ok ? "" : ` · ${esc(t("rightIs"))}: <b>${esc(rt(q))}</b>`}</div></div>`; }).join("") || `<p class="muted">${esc(t("hwNoAnswers"))}</p>`}</div>
      <div class="mbtns">${s.ln ? `<button class="btn small bad" data-a="fuera">🗑 ${esc(t("hwLnQuita"))}</button>` : ""}<button class="btn small" data-a="grade">✏ ${esc(t("hwGradeSet"))}</button><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { wide: true, onOpen: (m, done) => m.querySelectorAll("[data-a]").forEach(b => b.onclick = () => done(b.dataset.a)) }).then(v => { if (v === "grade") gradeModal(id, sid); if (v === "fuera") lkQuita(id, sid); });
  }
  async function lkQuita(id, sid) {
    if (!await confirmBox(t("hwLnQuitaQ", { name: sDe(id, sid).u }), t("hwLnQuita"))) return;
    try { await B.update("", { [`pub/res/${TH.full[id].ln}/${sid.slice(1)}`]: null, [`teachers/${me().uid}/hwg/${id}/${sid}`]: null }); toast(t("savedOk")); } catch (e) { console.error(e); toast(t("saveError"), true); }
  }
  function csv(id) {
    const h = TH.full[id]; if (!h) return; const gm = groupsMap();
    const q = v => { const s = String(v ?? ""); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const head = [t("stuUser"), t("group"), t("hwState"), t("pts"), t("hwRespCol"), t("hwAccCol"), t("hwTime") + " (min)", t("hwTries"), t("hwGradeCol"), t("hwGradeAdjCol"), t("hwWarnCol"), t("hwDoneAtCol"), t("hwLateCol")];
    const lines = rankRows(id).map(x => { const r = x.r || {}, a = accOf(x), s = stuState(r, h), gt = gradeTxt(x.g);
      return [x.s.u, x.s.ln ? t("hwLnS") : (gm[x.s.grp] || {}).name || "", t("hwSt_" + s), r.pts || 0, a.n, a.p != null ? a.p : "", (a.ms / 60000).toFixed(1), r.ses || 0, gt, gt ? "✔" : "", x.df.length ? "⚠" : "", r.doneAt ? new Date(r.doneAt).toLocaleString(V.locale()) : "", s === "late" ? "✔" : ""].map(q).join(";"); });
    const blob = new Blob(["﻿" + [head.map(q).join(";"), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = (h.title || "deberes").replace(/[\\/:*?"<>|]+/g, "_") + ".csv"; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    window.__vdmLastCSV = [head.join(";"), ...lines].join("\n");
  }

  /* ======================= ALUMNO: Mis deberes, jugar y álbum ======================= */
  const SM = { key: "", off: null, items: {}, res: {}, resOffs: {}, sid: "", s: null };
  function stuOff() { if (window.JUG) JUG.suelta(); if (SM.off) { try { SM.off(); } catch (e) {} } ents(SM.resOffs).forEach(([, u]) => { try { u(); } catch (e) {} });
    Object.assign(SM, { key: "", off: null, items: {}, res: {}, resOffs: {}, sid: "", s: null }); stopPlay(); }
  /* students.js llama a esto cada vez que pinta Mi perfil */
  function meRender(sid, s) {
    SM.sid = sid; SM.s = s;
    const key = s && s.t && s.grp ? `hwl/${s.t}/${s.grp}` : "";
    if (key !== SM.key) {
      if (SM.off) { try { SM.off(); } catch (e) {} } ents(SM.resOffs).forEach(([, u]) => { try { u(); } catch (e) {} });
      Object.assign(SM, { key, off: null, items: {}, res: {}, resOffs: {} });
      if (key) SM.off = B.on(key, v => { SM.items = v || {};
        for (const id of Object.keys(SM.items)) if (!SM.resOffs[id]) SM.resOffs[id] = B.on(`hwres/${id}/${sid}`, r => { SM.res[id] = r || null; meList(); });
        meList(); });
    }
    meList();
    const pend = sessionStorage.getItem("vdmHw"); if (pend && sid) { sessionStorage.removeItem("vdmHw"); setTimeout(() => openPlay(pend), 50); }
  }
  function meList() {
    const el = $("meHwList"); if (!el) return;
    const now = B.now(), L = ents(SM.items).map(([id, x]) => ({ id, ...x, r: SM.res[id] || null }));
    const sec = (title, arr, cls) => arr.length ? `<div class="mehwh">${esc(title)}</div>${arr.map(x => {
      const st = stateOf(x, now), r = x.r || {}, done = !!r.done, cor = r.cor || 0, nn = (r.cor || 0) + (r.wr || 0), p = x.gp ? (done ? 100 : Math.min(100, Math.round(pct(cor, nn) * 100 / x.gp))) : Math.min(100, pct(cor, x.goal));
      return `<div class="mehw ${cls}"><div class="mehwt"><b>${gameIco(x.game)} ${esc(x.title)}</b>
        <span class="muted">${esc(st === "soon" ? t("hwOpensAt", { d: fmtWhen(x.openAt) }) : st === "closed" ? t("hwClosedAt", { d: fmtWhen(x.dueAt) }) : t("hwDueAt", { d: fmtWhen(x.dueAt) }))}</span>
        <div class="hwprog${done ? " done" : ""}"><div style="width:${done ? 100 : p}%"></div><span>${done ? "✔ " : ""}${x.gp ? `${nn ? pct(cor, nn) : 0} % / ${x.gp} %` : `${cor}/${x.goal}`}</span></div></div>
        ${st === "open" ? `<button class="btn ${done ? "small" : "acc"}" data-hwplay="${esc(x.id)}">▶ ${esc(t(done ? "hwPlayMore" : cor ? "hwContinue" : "hwPlay"))}</button>` : st === "closed" ? `<span class="hwst closed">🔒</span>` : ""}</div>`; }).join("")}` : "";
    const open = L.filter(x => stateOf(x, now) === "open"), todo = open.filter(x => !(x.r && x.r.done)).sort((a, b) => a.dueAt - b.dueAt);
    const done = L.filter(x => x.r && x.r.done).sort((a, b) => b.dueAt - a.dueAt), soon = L.filter(x => stateOf(x, now) === "soon").sort((a, b) => a.openAt - b.openAt);
    const shut = L.filter(x => stateOf(x, now) === "closed" && !(x.r && x.r.done)).sort((a, b) => b.dueAt - a.dueAt);
    el.innerHTML = !L.length ? `<p class="muted">${esc(t(SM.s && !SM.s.grp ? "meHwNoGroup" : "meHwSoon"))}</p>`
      : sec(t("meHwTodo"), todo, "todo") + sec(t("meHwSoonL"), soon, "soon") + sec(t("meHwDone"), done, "done") + sec(t("meHwShut"), shut, "shut");
  }
  document.addEventListener("click", e => {
    const p = e.target.closest("[data-hwplay]"); if (p) return openPlay(p.dataset.hwplay);
    if (e.target.closest("#meAlbBtn")) return openAlbum();
    const j = e.target.closest("#meJugBtn,#lbJug"); if (j) { j.disabled = true; V.jugador().then(() => { ARC.sonido(K().SND); JUG.abre(); }).catch(er => { console.error(er); toast(t("arNoCarga"), true); }).then(() => { j.disabled = false; }); }
  });

  /* ---- jugar unos deberes: como un contrarreloj sin reloj ---- */
  const scr = document.createElement("section"); scr.className = "screen"; scr.id = "sHw";
  scr.innerHTML = `<div id="hwTop"></div><div id="hwBody"></div>`;
  const alb = document.createElement("section"); alb.className = "screen"; alb.id = "sAlb";
  alb.innerHTML = `<div id="albBox"></div>`;
  document.body.append(scr, alb);
  let HP = null, LN = null;      // LN: deberes abiertos con el enlace, sin cuenta
  const back = () => { const S = HP && HP.solo; stopPlay(); if (S) return S.sale(); if (LN) { LN = null; return indHome(); } if (window.STUD) STUD.openMe(); }, tBack = () => t(LN ? "lbHome" : "meBack");
  function stopPlay() { if (!HP) return; clearTimeout(HP.tm); clearInterval(HP.clk); if (HP.off) { try { HP.off(); } catch (e) {} } if (HP.ar) HP.ar.fin(); if (HP.pista) HP.pista.fin(); SEQ.quita(); { const w = $("gWheel"); if (w) w.classList.remove("on"); } K().closeChest(); if (K().vqRestoreEnv) K().vqRestoreEnv(); HP = null; }
  async function mySid() { if (SM.sid) return SM.sid; if (window.STUD && STUD.mySid()) return STUD.mySid(); const m = await B.get("uidmap/" + me().uid); return m && m.sid; }
  function msgScreen(title, msg, extra) {
    show("sHw"); $("hwTop").innerHTML = "";
    $("hwBody").innerHTML = `<div class="card center" style="max-width:560px;margin:40px auto"><h1>${title}</h1><p style="font-size:var(--t18)">${esc(msg)}</p>${extra || ""}<button class="btn acc" id="hwBack2">← ${esc(tBack())}</button></div>`;
    $("hwBack2").onclick = back;
  }
  /* ---- Fase 8C · libre elección y Tenis contra la máquina ----
     El partido vive solo en el navegador del alumno (no hay rival humano); lo único que se guarda en Firebase son sus respuestas, como en cualquier deber.
     Jugador 0 = alumno, 1 = máquina. Cada golpe del alumno es una pregunta de la reserva por niveles (TN.buildPool) con el tiempo de su nivel. */
  function chooseGame(hw) {
    return new Promise(res => {
      show("sHw"); $("hwTop").innerHTML = "";
      $("hwBody").innerHTML = `<div class="card center" style="max-width:640px;margin:30px auto"><h1>🎲 ${esc(hw.title)}</h1><p style="font-size:var(--t18)">${esc(t("hwFreePick"))}</p>
        <div class="seg2">${["classic", "ruleta", "tenis", "flota", ...Object.keys(K().GAMES).filter(k => esAR(k) && !K().GAMES[k].noHw && !(LN && pideCta(k)))].map(k => `<button class="tgl big" data-pg="${k}">${esc(K().gameName(k))}<small>${esc(esAR(k) ? dscG(k) : t(k === "classic" ? "hwGameClassic" : k === "tenis" ? "hwFreeTnS" : k === "flota" ? "hwFreeFlS" : "hwFreeRuS"))}</small></button>`).join("")}</div>
        <button class="btn" id="hwPgBack" style="margin-top:14px">← ${esc(tBack())}</button></div>`;
      $("hwBody").querySelectorAll("[data-pg]").forEach(b => b.onclick = () => res(b.dataset.pg)); $("hwPgBack").onclick = () => res(null);
    });
  }
  /* fallo 75: 🎾 y 🚢 contra la máquina van sin preguntas de voz, como en directo («🙈 No me reconoce · saltar» daba otra vez la misma) */
  function saco() {
    const qs = (HPhw() || {}).qs || [], voz = q => K().KIND(q) === "vo" || (q.t === "vq" && q.I && q.I.tipo === "voz"), hay = qs.some(q => !voz(q)), p = TN.buildPool(hay ? qs.map(q => voz(q) ? { xo: 1 } : q) : qs); if (hay) p.dx = p.d5; return p;
  }
  function tnNew(old) {
    const c = Object.assign({}, TNDEF, (HPhw() || {}).tn || {});
    const s = TN.init(c.f, Math.random() < .5 ? 1 : 0); if (old && old.s) s.rq = (old.s.rq || []).slice();      // v0.45-b2: otro partido, otras preguntas
    return { s, pool: saco(), bot: TN.mkBot(c.lv), i: 0, nx: null, over: false, note: "", np: 0, W: old ? old.W : 0, L: old ? old.L : 0, sal: rid(), listo: false, v: { np: 0, g: 0, st: 0 }, menos: window.JUG && JUG._.jg && !((HPhw() || {}).ar || {}).ig ? .01 * (JUG.yo().d[0] + JUG.yo().d[3] - 2) : 0 };
  }
  const HPhw = () => (HP && HP.hw) || TH._pendingHw || null;
  /* avanza el partido: la máquina golpea sola hasta que le toca al alumno o termina. v0.46: cada golpe se ve entero antes de seguir, y el marcador cambia al acabar */
  async function tnRun() {
    const P = HP, T = P.tn; T.nx = null;
    for (let g = 0; g < 500 && T.s.win === null; g++) {
      const nx = TN.next(T.s); if (nx.who === 0) { T.nx = nx; break; }
      const bk = TN.botOk(T.bot, T.i, nx.level) && !(T.menos && RD.azar("t", T.i, T.s.np, T.sal) < T.menos); TN.apply(T.s, nx, bk, TN.botMs(T.bot, T.i)); T.i++; await tnVe(P, 1, nx, bk); if (HP !== P) return;
    }
    T.over = T.s.win !== null; T.listo = true;
  }
  /* el golpe, solo y a pantalla entera (js/tenis-vista.js). Fuerza y Resistencia: la máquina falla un poco más (1 punto por nivel). Si falla quien resta (2.º golpe), es saque directo */
  async function tnVe(P, quien, nx, ok) {
    const T = P.tn, s = T.s, v = T.v, fin = s.np > v.np && s.last ? s.last.w : null, st = s.sets[0] + s.sets[1], ev = { quien, ok, fin, ace: fin != null && nx.j === 2, df: fin != null && nx.j === 1, fuerte: nx.level >= 4, ev: s.win !== null ? "match" : st !== v.st ? "set" : s.gameNo !== v.g ? "game" : "" };
    v.np = s.np; v.g = s.gameNo; v.st = st; if (fin != null) T.note = fin === 0 ? "✔ " + t("hwTnPtYou") : "✘ " + t("hwTnPtBot"); else if (ok) T.note = "";
    if (P.pista) { const p = P.pista.golpe(ev); if (fin != null) P.pista.saca(s.srv === 0 ? 0 : 1); await p; } if (HP === P) tnBar();
  }
  function tnScore() {
    const T = HP.tn, s = T.s, k = TN.FMT[s.f].k;
    return `${esc(t("you"))} <b>${TN.ptsStr(s, 0)}–${TN.ptsStr(s, 1)}</b> ${esc(t("hwTnBot"))}${k === "s" ? ` · <b>${s.sets[0]}–${s.sets[1]}</b>` : ""} · <b>${s.g[0]}–${s.g[1]}</b>`;
  }
  function tnBar() {
    const T = HP.tn, el = $("hwTn"); if (!el) return; const nx = T.nx;
    const lbl = nx ? (nx.j === 1 ? t(nx.serve === 2 ? "tnServe2" : "tnServe") : nx.j === 2 ? t("tnReturn") : t("tnShotN", { n: nx.j })) + " · " + (nx.x ? "🌍" : "D" + nx.level) : "";
    el.innerHTML = `<div class="tnbar">🎾 ${tnScore()}<span class="muted">${lbl ? " · " + esc(lbl) : ""}${T.note ? " · " + esc(T.note) : ""}</span><span class="sp"></span><b id="hwClk" style="font-size:var(--t18)"></b></div>`;
  }
  /* 14D·b2 (D2): segundos del golpe o la pregunta contra la máquina: el de su nivel, nunca menos que el mínimo de la pregunta (motor común) */
  const dsec = nx => window.MOTOR ? MOTOR.tiempoDuelo(nx.time, HP && HP.q, HP && HP.hw && HP.hw.dtm, nx.vt) : nx.time;
  function tnClock(sec) {
    const T = HP.tn; if (!sec && !T.nx) return; const end = B.now() + (sec || dsec(T.nx)) * 1000;
    HP.clk = setInterval(() => {
      if (!HP || HP.busy || !HP.q) return clearInterval(HP && HP.clk);
      const left = end - B.now(), e = $("hwClk"); if (e) e.textContent = "⏱ " + Math.max(0, Math.ceil(left / 1000));
      if (left <= 0) { clearInterval(HP.clk); HP.timeout = true; HP.st.ans = null; submit(); }
    }, 250);
  }
  const conPis = f => Math.min(f, (HP.mc || {}).pis || 0);      // de los fallos de este partido, los que estaban bien escritos con pista
  async function tnOver() {
    const T = HP.tn, s = T.s, won = s.win === 0; if (won) T.W++; else T.L++;
    tnBar(); if (HP.pista) HP.pista.ver(false); $("hwFb").className = ""; $("hwFb").innerHTML = ""; const vis = window.TNV && T.jug ? { html: `<div class="tnfin" id="tnFin"></div>`, monta: () => TNV.final($("tnFin"), T.jug, T.rival, won) } : {};
    if (HP.solo) return HP.solo.fin(Object.assign({ gana: won, linea: TN.finalStr(s) }, vis));
    if (won) { K().confetti(); K().sfx("win"); } else K().sfx("bad"); const P = HP;
    if (!await SEQ.previo($("hwBox"), Object.assign({ tit: won ? "🏆 " + t("youWon") : "😔 " + t("youLost"), sub: esc(TN.finalStr(s)) }, vis)) || HP !== P) return;
    $("hwBox").innerHTML = `<div class="center" style="min-height:30vh">${SEQ.anillo({ ok: s.st[0].hit, mal: s.st[0].sh - s.st[0].hit - conPis(s.st[0].sh - s.st[0].hit), pis: conPis(s.st[0].sh - s.st[0].hit), tit: t("sqTuyo") })}${K().misc.tnPairStats(s, 0)}
      <p class="muted">${esc(t("hwTnRec", { w: T.W, l: T.L }))}</p><button class="btn acc" id="hwTnNew" style="font-size:var(--t18)">🎾 ${esc(t("hwTnNew"))} ➜</button></div>`;
    $("hwTnNew").onclick = () => { if (!HP) return; HP.mc = null; HP.tn = Object.assign(tnNew(T), { jug: T.jug, rival: T.rival }); if (HP.pista) HP.pista.saca(HP.tn.s.srv === 0 ? 0 : 1); nextQ(); }; paga(won, "hwTnNew");
  }
  /* ---- Fase 9 · Hundir la flota contra la máquina (todo en el navegador del alumno; solo se guardan sus respuestas) ----
     Se usa el mismo motor que en vivo (FL.replay) con un registro local: jugador 0 = alumno, 1 = máquina. */
  function flNew(old) {
    const c = Object.assign({}, FLDEF, (HPhw() || {}).fl || {}), size = [6, 8, 10].includes(+c.size) ? +c.size : 8;
    const m = { a: "me", b: "bot", at: 1, st: 1, fl: { size, rep: false, pw: true, nt: false, first: Math.random() < .5 ? 1 : 0, lv: FL.mkLevels(300), pool: saco(), ...(old && old.r && old.r.rq ? { rq0: old.r.rq } : {}) }, bot: FL.mkBot(c.lv) };
    return { m, fr: [], mine: null, botF: FL.randomFleet(size, false), phase: "place", lv: c.lv, nx: null, r: null, over: false, notes: [], W: old ? old.W : 0, L: old ? old.L : 0, choice: null };
  }
  const flR = () => { const F = HP.fl; F.r = FL.replay(F.m, F.fr, Infinity); return F.r; };
  function flPush(e) { const F = HP.fl, r = F.r || flR(); e.by = 0; e.k = r.nx ? r.nx.k : 0; e.at = B.now(); F.fr.push(e); F.nx = null; flR(); }
  function flPlace() {
    const F = HP.fl; $("hwTn").innerHTML = ""; if ($("hwFlB")) $("hwFlB").innerHTML = ""; $("hwFb").className = ""; $("hwFb").innerHTML = ""; hud();
    $("hwBox").innerHTML = `<h2 class="c">🚢 ${esc(t("flPlaceT"))}</h2><div id="hwFlPl"></div>`;
    K().flPlacer($("hwFlPl"), F.m.fl.size, false, [], ships => { if (!HP || HP.fl !== F) return; F.mine = ships; F.phase = "play"; nextQ(); });
  }
  /* la máquina juega sus turnos hasta que le toca al alumno o se acaba el partido */
  async function flRun() {      // v0.46: cada disparo de la máquina se ve en tu tablero, sin la pregunta delante
    const P = HP, F = P.fl, size = F.m.fl.size; F.notes = []; const ve = async (tx, e) => { if (!$("hwBox")) return; $("hwBox").classList.remove("flsolo"); $("hwFb").className = ""; $("hwFb").innerHTML = ""; flBar(); $("hwBox").innerHTML = `<div class="verdict wait">🤖 ${esc(t("tnBotThinks").replace(/^🤖\s*/, ""))}</div>`;
      const tb = e && window.ARC && $("hwFlB").querySelector(".flg.mine"); if (tb) { const L = [...tb.querySelectorAll(".flc")]; await new Promise(f => setTimeout(f, 500)); if (HP !== P) return; await ARC.canon(tb, e.c.map(c => L[c]), e.r, ""); if (HP !== P) return; } if (e) { F.fr.push(e); flR(); } flBar(); $("hwBox").innerHTML = `<div class="verdict ${e && Math.max(0, ...e.r) ? "bad" : "wait"}">${esc(tx)}</div>`; await new Promise(f => setTimeout(f, 1300)); };
    for (let g = 0; g < 400; g++) {
      const r = flR(); if (r.win !== null) break; const nx = r.nx; if (nx.who === 0) { F.nx = nx; break; }
      if (!FL.botOk(F.m.bot, nx.k, nx.level)) { F.fr.push({ by: 1, k: nx.k, ok: 0, at: B.now() }); F.notes.push("🤖 " + t("hwFlBotMiss")); await ve("🤖 " + t("hwFlBotMiss")); if (HP !== P) return; continue; }
      const c = FL.botShot(size, F.lv, r.rec[0], r.sunk[0]), res = FL.resolve(size, F.mine, r.rec[0], [c]);
      const e = { by: 1, k: nx.k, ok: 1, c: res.c, r: res.r, at: B.now() }; if (res.sk.length) e.sk = res.sk;
      const best = Math.max(0, ...res.r), tx = "🤖 " + t("hwFlBotShot", { c: K().flCell(c, size), r: t(best === 2 ? "flSunkT" : best ? "flHitT" : "flWaterT") }); F.notes.push(tx); await ve(tx, e); if (HP !== P) return; if (!F.fr.includes(e)) F.fr.push(e);
    }
    const r = flR(); F.over = r.win !== null; F.listo = true;
  }
  function flBoards(aim) {
    const F = HP.fl, r = F.r || flR(), size = F.m.fl.size, T = F.tg;
    const sel = new Set(aim && T ? flTg(size, T) : []), radars = {}; F.fr.forEach(e => { if (e.by === 0 && e.pw === "r") radars[e.c[0]] = e.rad; });
    const riv = K().flBoardCells(size, r.rec[1], r.sunk[1], null, c => { const o = {}; if (radars[c] !== undefined && !r.rec[1].has(c)) { o.x = "📡" + radars[c]; o.k = "rd"; } if (sel.has(c)) o.k = (o.k || "") + " sel"; if (aim && !r.rec[1].has(c)) o.b = true; return o; });
    const tot = FL.lensOf(size).length;
    return [`<div class="tnbar">🚢 ${esc(t("you"))} <b>⚓ ${tot - r.sunk[0].length}</b> · <b>⚓ ${tot - r.sunk[1].length}</b> ${esc(t("hwFlBot"))}<span class="sp"></span><b id="hwClk" style="font-size:var(--t18)"></b></div>
      ${F.notes.length ? `<div class="muted c" style="font-size:var(--t14)">${F.notes.slice(-3).map(esc).join("<br>")}</div>` : ""}`,
      `<div class="flboards"><div id="hwFlRiv"><h4>🎯 ${esc(t("flRivBoard", { name: t("hwFlBot") }))}</h4>${K().flGrid(size, riv, "big" + (aim ? " aim" : ""))}</div><div><h4>🛡 ${esc(t("flMyBoard"))}</h4>${K().flGrid(size, K().flBoardCells(size, r.rec[0], r.sunk[0], F.mine), "mine")}</div></div>`];
  }
  function flBar(aim) { const [a, b] = flBoards(!!aim); if ($("hwTn")) $("hwTn").innerHTML = a; if ($("hwFlB")) $("hwFlB").innerHTML = b; }
  const flTg = (size, T) => { if (!T.sel.length) return []; if (T.pw === "m") return FL.cellsFor(size, "m", T.sel[0], T.dir) || []; if (T.pw === "d") return T.sel.slice(0, 2); return [T.sel[0]]; };
  /* tras acertar: elegir casilla (y potenciador) y disparar */
  function flAim(after) {
    const F = HP.fl, size = F.m.fl.size; F.tg = { sel: [], pw: null, dir: 1 }; $("hwBox").classList.remove("flsolo"); $("hwFb").className = ""; $("hwFb").innerHTML = "";
    const draw = () => {
      if (!HP || HP.fl !== F || F.vuela) return; const r = F.r || flR(), T = F.tg, p = r.pu[0], held = p.earned > p.used;
      const cells = flTg(size, T), can = cells.length && (T.pw === "r" || (T.pw === "d" ? cells.length === 2 && cells.every(c => !r.rec[1].has(c)) : T.pw === "m" ? cells.length === 3 && cells.some(c => !r.rec[1].has(c)) : !r.rec[1].has(cells[0])));
      $("hwBox").innerHTML = held && !F.choice ? `<div class="flpw"><b>⚡ ${esc(t("flPwPick"))}</b><div class="row c">${FL.PW.map(x => `<button class="btn" data-flp="${x}">${K().flPwIco[x]} ${esc(t("flPw_" + x))}<small>${esc(t("flPwh_" + x))}</small></button>`).join("")}</div></div>`
        : `<div class="tnlbl">✔ ${esc(t("flAim1"))}</div><div class="row c">${held && F.choice ? `<button class="btn${T.pw ? " acc" : ""}" id="hwFlPw">${K().flPwIco[F.choice]} ${esc(t(T.pw ? "flPwOn" : "flPwUse", { p: t("flPw_" + F.choice) }))}</button>` : ""}
          ${T.pw === "m" ? `<button class="btn" id="hwFlDir">${T.dir ? "↔" : "↕"}</button>` : ""}<button class="btn acc" id="hwFlFire" ${can ? "" : "disabled"} style="font-size:var(--t18)">${T.pw === "r" ? "📡 " + esc(t("flScan")) : "🔥 " + esc(t("flFire"))}${cells.length ? " · " + cells.map(c => K().flCell(c, size)).join(" ") : ""}</button></div>
          <p class="muted c" style="font-size:var(--t13);margin:2px 0">${esc(t(T.pw ? "flPwh_" + T.pw : "flAimHelp"))}</p>`;
      flBar(!(held && !F.choice));
      $("hwBox").querySelectorAll("[data-flp]").forEach(b => b.onclick = () => { F.choice = b.dataset.flp; draw(); });
      $("hwFlB").querySelectorAll("#hwFlRiv [data-flc]").forEach(b => b.onclick = () => { const c = +b.dataset.flc; if (T.pw === "d") T.sel = T.sel.includes(c) ? T.sel.filter(x => x !== c) : T.sel.concat([c]).slice(-2); else T.sel = [c]; draw(); });
      const pw = $("hwFlPw"); if (pw) pw.onclick = () => { T.pw = T.pw ? null : F.choice; T.sel = []; draw(); };
      const dr = $("hwFlDir"); if (dr) dr.onclick = () => { T.dir = T.dir ? 0 : 1; draw(); };
      const fi = $("hwFlFire"); if (fi) fi.onclick = () => { fi.disabled = true; fire(r, flTg(size, T), T.pw); };
    };
    const fire = async (r, cells, pw) => {
      if (F.vuela) return; F.vuela = true; let e;      // v0.45-b2 (fallo 58): mientras vuela la bala no se puede volver a disparar
      if (pw === "r") e = { ok: 1, pw: "r", c: [cells[0]], rad: FL.radarCount(size, F.botF, r.rec[1], cells[0]) };
      else { const res = FL.resolve(size, F.botF, r.rec[1], cells); e = { ok: 1, c: res.c, r: res.r }; if (res.sk.length) e.sk = res.sk; if (pw) e.pw = pw; }
      if (pw) F.choice = null;
      const tb = window.ARC && pw !== "r" && $("hwFlRiv") && $("hwFlRiv").querySelector(".flg"); if (tb) { const L = [...tb.querySelectorAll(".flc")]; await ARC.canon(tb, e.c.map(c => L[c]), e.r, window.JUG && JUG._.jg ? JUG.yo().ext : ""); if (!HP || HP.fl !== F) return; }      // Fase 19: el disparo se ve
      F.vuela = false; F.tg = null; flPush(e); const best = e.pw === "r" ? -1 : Math.max(0, ...e.r);
      if (!tb) K().sfx(best > 0 ? "ok" : "tick"); if ((e.sk || []).length) K().confetti();
      F.notes = [e.pw === "r" ? "📡 " + t("flRadarRes", { name: t("you"), c: K().flCell(e.c[0], size), n: e.rad }) : (best === 2 ? "💥🚢 " + t("flSunkT") : best ? "💥 " + t("flHitT") : "🌊 " + t("flWaterT")) + " · " + e.c.map(c => K().flCell(c, size)).join(" ")];
      flBar(); $("hwBox").innerHTML = `<div class="verdict ${best > 0 ? "ok" : "wait"}">${esc(F.notes[0])}</div>`;
      HP.tm = setTimeout(() => { if (!HP || HP.fl !== F) return; after(); }, 1200);
    };
    draw();
  }
  async function flOver() {
    const F = HP.fl, r = F.r || flR(), won = r.win === 0, size = F.m.fl.size; if (won) F.W++; else F.L++;
    $("hwBox").classList.remove("flsolo"); $("hwFb").className = ""; $("hwFb").innerHTML = ""; $("hwTn").innerHTML = ""; if ($("hwFlB")) $("hwFlB").innerHTML = ""; if (HP.solo) return HP.solo.fin({ gana: won, linea: `🎯 ${FL.pct(r.st[0].hit, r.st[0].sh)} % · ⚓ ${r.st[0].sunk}/${FL.lensOf(size).length}` });
    if (won) { K().confetti(); K().sfx("win"); } else K().sfx("bad"); const P = HP;
    if (!await SEQ.previo($("hwBox"), { tit: won ? "🏆 " + t("youWon") : "😔 " + t("youLost"), sub: `⚓ ${r.st[0].sunk} – ${r.st[1].sunk}` }) || HP !== P) return;
    $("hwBox").innerHTML = `<div class="center" style="min-height:30vh">${SEQ.anillo({ ok: r.st[0].qok, mal: r.st[0].turns - r.st[0].qok - conPis(r.st[0].turns - r.st[0].qok), pis: conPis(r.st[0].turns - r.st[0].qok), tit: t("sqTuyo") })}
      <p>🎯 ${esc(t("flAim"))}: <b>${FL.pct(r.st[0].hit, r.st[0].sh)} %</b> · ⚓ ${r.st[0].sunk}/${FL.lensOf(size).length}</p>
      <div class="flboards"><div><h4>🎯 ${esc(t("hwFlBot"))}</h4>${K().flGrid(size, K().flBoardCells(size, r.rec[1], r.sunk[1], F.botF), "")}</div><div><h4>🛡 ${esc(t("flMyBoard"))}</h4>${K().flGrid(size, K().flBoardCells(size, r.rec[0], r.sunk[0], F.mine), "mine")}</div></div>
      <p class="muted">${esc(t("hwFlRec", { w: F.W, l: F.L }))}</p><button class="btn acc" id="hwFlNew" style="font-size:var(--t18)">🚢 ${esc(t("hwFlNew"))} ➜</button></div>`;
    $("hwFlNew").onclick = () => { if (!HP) return; HP.mc = null; HP.fl = flNew(F); nextQ(); }; paga(won, "hwFlNew");
  }
  /* Fase 19: monedas también en 🎾 y 🚢 de deberes (tope semanal en js/jugador.js) */
  const paga = (won, id) => { if (window.JUG && JUG._.sid && !(HP && HP.solo)) JUG.premia(won ? 10 : 3).then(n => { const e = $(id); if (n && e) e.insertAdjacentHTML("beforebegin", `<p class="argan">+${n} 🪙</p>`); }); };
  async function openPlay(id) {
    if (!me() || !me().stu) { sessionStorage.setItem("vdmHw", id); if (window.STUD) STUD.openLogin(); return; }
    LN = null; stopPlay(); K().stopAll(); show("sHw"); $("hwTop").innerHTML = ""; $("hwBody").innerHTML = `<p class="muted center" style="margin-top:40px">${esc(t("loading"))}</p>`;
    let hw = null, sid = "", res = null, ans = null;
    try { sid = await mySid(); hw = await B.get("hw/" + id); if (hw && sid) { res = await B.get(`hwres/${id}/${sid}`); ans = await B.get(`hwans/${id}/${sid}`); } }
    catch (e) { console.error(e); }
    if (!hw || !sid) return msgScreen("😕", t("hwNotFound"));
    const now = B.now();
    if (now < hw.openAt) return msgScreen("⏳ " + esc(hw.title), t("hwOpensAt", { d: fmtWhen(hw.openAt) }));
    if (now > hw.dueAt) return closedScreen(hw, res);
    const imgDe = async im => { const k = "h/" + id + "/" + im; let d = V.conCabecera(await V.IDB.get(k)); if (!d) { d = V.conCabecera(await B.get(`hwimg/${id}/${im}`)); if (d) V.IDB.set(k, d); } return d; };
    const audDe = async a => { const k = "ha/" + id + "/" + a; let d = await V.IDB.get(k); if (!d) { try { d = await B.get(`hwaud/${id}/${a}`); } catch (e) { d = null; }      // 14D: audios de los deberes
      if (!d && hw.owner) { try { d = await B.get(`teachers/${hw.owner}/auddata/${a}`); } catch (e) { d = null; } } if (d) V.IDB.set(k, d); } return d; };
    return arranca({ id, hw, sid, res, ans, imgDe, audDe, base: `hwres/${id}/${sid}`, ansB: `hwans/${id}/${sid}`, due: `hw/${id}/dueAt` });
  }
  /* 🔗 ?fc=CÓDIGO con kind "hw": sin cuenta, solo el nombre. Quien ha entrado con su cuenta y es de uno de los grupos los hace con ella (monedas, álbum) */
  async function openLn(d, code) {
    LN = null; stopPlay(); indStop(); K().stopAll(); const h = (d && d.hw) || {}, now = B.now();
    if (V.user && V.user.stu && h.cta) try { const sid = await mySid(), s = await B.get("students/" + sid), x = await B.get("hw/" + d.hid); if (x && s && x.groups && x.groups[s.grp]) return openPlay(d.hid); } catch (e) {}
    LN = { code, uid: V.user.uid }; show("sHw"); $("hwTop").innerHTML = ""; const P = `pub/res/${code}/${LN.uid}`; let old = null; try { old = await B.get(P); } catch (e) { console.error(e); }
    if (!LN || LN.code !== code) return; if (!(h.qs || []).length || d.named !== true) return msgScreen("🔒 " + esc(h.title || d.name || ""), t("hwIsClosed"));
    if (now < h.openAt) return msgScreen("⏳ " + esc(h.title), t("hwOpensAt", { d: fmtWhen(h.openAt) })); if (now > h.dueAt) return closedScreen(h, old && old.r);
    const va = name => { LN.n = name; return arranca({ id: code, hw: h, sid: "", res: old && old.r, ans: old && old.a, imgDe: async im => (d.imgs || {})[im] || null, audDe: async a => (d.auds || {})[a] || null, base: P + "/r", ansB: P + "/a", due: `pub/fc/${code}/hw/dueAt`, lk: P }); };
    const soloEste = V.user.anon && !V.user.stu; V.volverEn($("hwTop"), () => { LN = null; });
    $("hwBody").innerHTML = `<div class="card center" style="max-width:520px;margin:30px auto;text-align:center" id="lnCard"><h1>📝 ${esc(h.title)}</h1><p style="font-size:var(--t18);margin:4px 0">${esc(gName(h.game))} · ${esc(goalTxt(h))}</p><p class="muted">${esc(t("hwDueAt", { d: fmtWhen(h.dueAt) }))}</p>
      ${old ? `<button class="btn acc big" id="lnSigue">▶ ${esc(t("hwLnSigue", { n: old.n }))}</button>${soloEste ? `<p style="margin:14px 0 0"><button class="btn small" id="lnOtro">${esc(t("hwLnOtro", { n: old.n }))}</button></p>` : ""}`
        : `<label for="lnN" style="display:block;margin:10px 0 4px">${esc(t("exYourName"))}</label><input class="field w" id="lnN" maxlength="30" autocomplete="off" placeholder="${esc(t("exNamePh2"))}" style="font-size:var(--t18);text-align:center"><p class="msg bad" id="lnE" role="alert"></p><button class="btn acc big" id="lnGo">▶ ${esc(t("exStart"))}</button>`}
      ${h.cta && soloEste ? `<p style="margin:14px 0 0"><button class="btn small" id="lnCta">👤 ${esc(t("hwLnCta"))}</button></p>` : ""}</div>`;
    if ($("lnSigue")) $("lnSigue").onclick = () => va(old.n);
    if ($("lnOtro")) $("lnOtro").onclick = async () => { try { await B.logout(); } catch (e) { console.error(e); } location.reload(); };      // otra persona en el mismo aparato: identidad nueva y ficha nueva
    if ($("lnCta")) $("lnCta").onclick = () => { LN = null; sessionStorage.setItem("vdmHw", d.hid); STUD.openLogin(); };
    const i = $("lnN"); if (i) { const ok = () => { const n = i.value.trim().replace(/\s+/g, " "); if (n.length < 2 || V.banHit(n)) { $("lnE").textContent = t("exNameErr"); i.focus(); return; } va(n); }; $("lnGo").onclick = ok; i.onkeydown = e => { if (e.key === "Enter") ok(); }; i.focus({ preventScroll: true }); }
  }
  /* ▶ Solo (v0.45-b2): el mismo juego, con el set en memoria y SIN escribir nada: ni respuestas, ni monedas, ni cromos. S = {sale(), fin(res), hud(HP)} (js/solo.js); rq = preguntas ya vistas en la partida de antes */
  const solo = (hw, S, rq) => { LN = null; stopPlay(); K().stopAll(); return arranca({ id: "solo", hw, sid: "", res: null, ans: null, imgDe: im => V.getImg(im), audDe: a => V.getAud ? V.getAud(a) : null, solo: S, rq: rq || [] }); };
  /* C = {id, hw, sid, res, ans, imgDe, audDe, base y ansB (dónde se guardan los totales y las respuestas), due, lk (🔗: la ficha en pub/res), solo (▶ Solo: no se guarda nada)} */
  async function arranca(C) {
    const { id, hw, sid, res, ans } = C, now = B.now(), lk = C.lk && LN;
    K().setImgSrc(C.imgDe); if (K().setAudSrc) { K().setAudSrc(C.audDe); K().vqStudentEnv(); }
    TH._pendingHw = hw;
    const gm = hw.game === "free" ? await chooseGame(hw) : hw.game;                  // libre elección: el alumno decide al abrir
    if (!gm) return back();
    if (esAR(gm) || gm === "tenis" || gm === "flota") { try { await V.jugador(); if (gm === "tenis") await V.tenis(); if (K().GAMES[gm].jg) await V.jugadas(gm); ARC.sonido(K().SND); } catch (e) { console.error(e); if (esAR(gm)) return msgScreen("📡", t("arNoCarga")); } if (!scr.classList.contains("on")) return; }      // 🎾 y 🚢 sin dibujos siguen funcionando
    if (esJG(gm) && !C.solo) { show("sHw"); $("hwTop").innerHTML = ""; V.volverEn($("hwTop"), back); await JUGADAS.previa($("hwBody"), gm, { tit: hw.title, quien: sid || "solo" }); if (!scr.classList.contains("on")) return; }
    if (gm === "tenis" && window.TNV && !C.solo) { show("sHw"); $("hwTop").innerHTML = ""; V.volverEn($("hwTop"), back); await TNV.previa($("hwBody"), { tit: hw.title, quien: sid || "solo" }); if (!scr.classList.contains("on")) return; }      // v0.46: chica o chico, y el partido empieza al pulsar
    const pk = QG.picker(hw.qs);
    ents(ans).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(-40).forEach(([, a]) => { if (hw.qs[a.k]) pk.replay(a.k, judge(hw.qs[a.k], a, hw.tc).ok); }); const rq = C.rq || [], ant = rq.length ? { W: 0, L: 0, s: { rq }, r: { rq } } : null; if (C.solo) rq.slice(-40).forEach(k => { if (hw.qs[k]) pk.replay(k, true); });
    const r = Object.assign({ cor: 0, wr: 0, pts: 0, ms: 0, n: 0, best: 0, ses: 0 }, res || {});
    const win = hw.gp ? ents(ans).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([, a]) => judge(hw.qs[a.k], a, hw.tc).ok).slice(-hw.goal) : null;     // 11C: últimas respuestas (objetivo en %)
    K().setTC(hw.tc); HP = { id, hw, sid, base: C.base, ansB: C.ansB, lk: C.lk || "", r, pk, gm, win, str: 0, k: null, q: null, st: null, busy: false, qStart: 0, dp: K().dopaFor(gm) ? K().newDopa() : null, tm: 0, tn: gm === "tenis" ? tnNew(ant) : null, fl: gm === "flota" ? flNew(ant) : null, ar: null, solo: C.solo || null, log: [], rq: rq.slice() };
    if (esAR(gm)) { const c = Object.assign({}, ARDEF, hw.ar); HP.ar = K().GAMES[gm].jg ? JUGADAS.solo(gm, { lv: c.lv, min: +c.min || 4, n: hw.game === "free" && hw.tmode === "none" ? 20 : 0, quien: C.solo ? "solo" : sid || "solo", scr, q: () => HP && HP.q, libre: () => !!HP && !HP.busy, reloj: s => { if (HP && !$("hwQT")) qBarOn(s); } }) : ARJ.sesion(gm, { qs: hw.qs, lv: c.lv, ig: c.ig, to: c[arMarc[gm]], ayudas: !!C.solo, rq }); }      // en deberes, sin ayudas: la nota es la nota
    if (!C.solo) {
    if (lk) try { await B.update(C.lk, { n: lk.n, s: r.pts }); } catch (e) { console.error(e); return closedScreen(hw, res); }
    try { await B.update(C.base, { cor: r.cor, wr: r.wr, pts: r.pts, ms: r.ms, n: r.n, best: r.best, ses: (r.ses || 0) + 1, first: r.first || now, last: now }); HP.r.ses = (r.ses || 0) + 1; }
    catch (e) { console.error(e); return closedScreen(hw, res); }
    HP.off = B.on(C.due, v => { if (HP && HP.id === id && v) HP.hw.dueAt = v; });     // el profesor puede cerrar o reabrir mientras juega
    }
    $("hwBody").innerHTML = `<div id="hwQ"${HP.ar ? ` class="${HP.ar.jg ? "jgq" : "arq"}"` : ""}><div id="hwTn"></div><div id="hwAr"></div><div id="hwBox"></div><div id="hwFb"></div><div id="hwFlB"></div></div>`;
    if (HP.ar && HP.ar.jg) jgMonta(HP, hud); else if (HP.ar) HP.ar.monta($("hwAr")); else if (HP.tn && window.TNV) { const T = HP.tn, quien = C.solo ? "solo" : sid || "solo"; T.jug = TNV.jugador(TNV.mio(quien), "", quien); T.rival = TNV.jugador(null, t("hwTnBot"), T.sal); HP.pista = TNV.pista(scr, () => $("hwTn"), { yo: T.jug, ri: T.rival, semilla: T.sal, snd: K().SND }); HP.pista.saca(T.s.srv === 0 ? 0 : 1); }
    hud(); nextQ();
  }
  /* 🏀 (juegos con jugadas): el marcador y la cancha; al pedir otro partido, otra vez */
  const jgMonta = (P, pinta) => { pinta(); P.ar.monta($("hwAr"), $("hwTop")); };
  function hud() {
    if (!HP) return; if (HP.solo) return HP.solo.hud(HP);
    if (HP.ar && HP.ar.jg && !HP.ar.over) {
      const h = HP.hw, r = HP.r, wp = HP.win ? pct(HP.win.filter(Boolean).length, HP.win.length) : 0, tx = r.done ? "✔" : HP.win ? `${wp}/${h.gp} %` : `${r.cor}/${h.goal}`;
      JUGADAS.barra($("hwTop"), { tit: tBack(), sale: back, der: `<b class="jgobj${r.done ? " ya" : ""}" title="${esc(t("hwGoal"))}" aria-label="${esc(t("hwGoal"))}: ${esc(tx)}">🎯 ${esc(tx)}</b>` }); return HP.ar.marca($("hwTop"));
    } const h = HP.hw, r = HP.r, m = K().multOf(HP.str, h.combo);
    const wp = HP.win ? pct(HP.win.filter(Boolean).length, HP.win.length) : 0, p = HP.win ? (r.done ? 100 : Math.min(100, Math.round(wp * (HP.win.length / h.goal) * 100 / h.gp))) : Math.min(100, pct(r.cor, h.goal));
    $("hwTop").innerHTML = `<div id="hud" class="hwhud"><button class="btn small" id="hwExit">← ${esc(tBack())}</button>
      <div class="hwprog big${r.done ? " done" : ""}"><div style="width:${r.done ? 100 : p}%"></div><span>${r.done ? "✔ " : ""}${HP.win ? `${wp} % / ${h.gp} % · ${esc(t("hwGpOfN", { k: HP.win.length, n: h.goal }))}` : `${r.cor}/${h.goal}`}</span></div>
      <span>${HP.ve != null ? HP.ve : r.pts} ${esc(t("pts"))}</span>${m > 1 ? `<span class="mult">🔥 ×${m}</span>` : ""}<span id="hwEn">${K().enHTML(HP.dp)}</span></div>
      <div class="hwtitle">${gameIco(HP.gm || h.game)} ${esc(h.title)}${HP.ar ? `<b id="hwClk" class="arclk"></b>` : ""}</div>`;
    $("hwExit").onclick = back;
  }
  function nextQ() {
    if (!HP) return; clearTimeout(HP.tm); clearInterval(HP.clk); HP.timeout = false;
    if (B.now() > HP.hw.dueAt) return closedScreen(HP.hw, HP.r);
    if (HP.tn && !HP.tn.listo) { const P = HP; P.busy = true; P.q = null; tnBar(); return tnRun().then(() => { if (HP === P) nextQ(); }); }
    if (HP.tn) { HP.tn.listo = false; if (HP.tn.over) return tnOver(); if (HP.pista) HP.pista.ver(false); HP.k = TN.qIndex(HP.tn.pool, HP.tn.s, HP.tn.nx); if (HP.k < 0) HP.k = HP.pk.next(); }
    else if (HP.fl) { if (HP.fl.phase === "place") return flPlace(); if (!HP.fl.listo) { const P = HP; P.busy = true; P.q = null; return flRun().then(() => { if (HP === P) nextQ(); }); } HP.fl.listo = false; if (HP.fl.over) return flOver(); HP.k = HP.fl.nx.qi; if (HP.k < 0 || !HP.hw.qs[HP.k]) HP.k = HP.pk.next(); }
    else if (HP.ar) { HP.k = HP.ar.siguiente(); if (HP.ar.over) { hud(); $("hwFb").className = ""; $("hwFb").innerHTML = ""; return HP.solo ? HP.solo.fin({ gana: HP.ar.gana(), linea: HP.ar.linea(), extra: HP.ar.extra ? HP.ar.extra() : "", tras: HP.ar.podio }) : HP.ar.final($("hwBox"), () => { if (!HP) return; HP.mc = null; if (HP.ar.jg) jgMonta(HP, hud); nextQ(); }, HP.mc || { ok: 0, mal: 0 }); } if (HP.k < 0 || !HP.hw.qs[HP.k]) HP.k = HP.pk.next(); }
    else { if (HP.solo && HP.r.n >= HP.hw.goal) return HP.solo.fin({}); HP.k = HP.pk.next(); }
    HP.q = HP.hw.qs[HP.k]; HP.busy = false; HP.st = { ans: null, bins: { aguda: [], llana: [], esdrujula: [] } };
    if (HP.dp) K().dopaPrep(HP.dp, HP.q, HP.st, HP.k); if (HP.fl) $("hwBox").classList.add("flsolo");
    $("hwFb").className = ""; $("hwFb").innerHTML = "";
    K().renderQ($("hwBox"), HP.q, HP.st, { interactive: true, noHint: HP.hw.pistas === false, onPick: ans => { HP.st.ans = ans; submit(); } });
    qBarOff(); const jg = HP.ar && HP.ar.jg, tm = HP.q.tm || (jg ? HP.ar.limite() : 0); if (tm && !HP.tn && !HP.fl && (!HP.ar || jg)) qBarOn(tm);
    HP.qStart = B.now(); hud(); const reloj = !(HP.hw.game === "free" && HP.hw.tmode === "none"); if (HP.tn) { tnBar(); if (reloj) tnClock(); } if (HP.fl) { flBar(); if (reloj) tnClock(dsec(HP.fl.nx)); } if (HP.ar && !jg && reloj) tnClock(dsec(HP.ar.nx()));      // fallo 69: en «Libre elección» con «Sin límite», sin reloj en ningún juego
    if (HP.q.sp && (HP.q.t === "dict" || HP.q.t === "repetir")) K().say(HP.q.sp);
  }
  /* 10C: cuenta atrás por pregunta en los deberes de Classic/Ruleta (q.tm). Al agotarse = fallo con solución y «⏰» en hwans (como Tenis y Flota). */
  function qBarOff() { const e = $("hwQT"); if (e) e.remove(); }
  function qBarOn(sec, P, fuera) {
    P = P || HP; fuera = fuera || (() => { HP.timeout = true; HP.st.ans = null; submit(); });
    $("hwBox").insertAdjacentHTML("beforebegin", `<div class="lockbar" id="hwQT" style="background:var(--hu)"><div class="cbar" style="background:var(--sel);width:100%;transition:width ${sec}s linear"></div></div>`);
    requestAnimationFrame(() => { const b = document.querySelector("#hwQT .cbar"); if (b) b.style.width = "0%"; });
    const end = B.now() + sec * 1000;
    clearInterval(P.clk); const clk = P.clk = setInterval(() => {
      if ((P !== HP && P !== IP) || P.busy || !P.q) return clearInterval(clk);
      if (end - B.now() <= 0) { clearInterval(clk); fuera(); }
    }, 250);
  }
  async function submit() {
    if (!HP || HP.busy || !HP.q) return;
    const q = HP.q, k = HP.k, given = HP.st.ans, h = HP.hw, now = B.now();
    if (K().KIND(q) === "vo" && given && given.skip) { HP.busy = true; return nextQ(); }
    if (now > h.dueAt) return closedScreen(h, HP.r);
    HP.busy = true;
    clearInterval(HP.clk); qBarOff();
    const ok = K().isRight(q, given, HP.st), pi = !ok && K().soloPista(q, given, HP.st), ms = Math.min(60000, Math.max(0, now - HP.qStart)), pw = K().powOf(HP.dp, k), r = HP.r;
    if (HP.tn && HP.tn.nx) { const T = HP.tn; const nx = T.nx; TN.apply(T.s, nx, ok, Math.min(ms, dsec(nx) * 1000)); T.i++; T.nx = null; T.mio = nx; }
    const flHit = HP.fl && HP.fl.nx && ok; if (HP.fl && HP.fl.nx && !ok) flPush({ ok: 0, ...(HP.timeout ? { to: 1 } : {}) });
    const racha = HP.str, mc = HP.mc = HP.mc || { ok: 0, mal: 0, pis: 0 }; mc[ok ? "ok" : pi ? "pis" : "mal"]++; if (ok) { HP.str++; r.cor++; } else { if (pw !== "shield") HP.str = 0; r.wr++; }
    HP.pk.result(k, ok);
    const wm = ok && h.game === "ruleta" && K().wheelPick ? K().wheelPick() : 1;            // 14D · Ruleta: tras cada acierto, la ruleta multiplica los puntos
    const p0 = K().ptsFree(q, ok, ms, { speed: h.speed, combo: h.combo, str: HP.str, x2: pw === "x2" }), pts = p0 > 0 ? p0 * wm : p0;
    HP.ve = ok && h.game === "ruleta" ? r.pts : null; r.pts = Math.max(0, r.pts + pts); r.ms += ms; /* 🎡: los puntos cambian al pararse la ruleta */ r.n++; r.best = Math.max(r.best || 0, HP.str); r.last = now;
    const dr = HP.dp ? K().dopaAfter(HP.dp, ok, k) : {};
    if (HP.win) { HP.win.push(!!ok); if (HP.win.length > h.goal) HP.win.splice(0, HP.win.length - h.goal); }
    const reached = HP.solo ? false : HP.win ? HP.win.length >= h.goal && pct(HP.win.filter(Boolean).length, HP.win.length) >= h.gp : r.cor >= h.goal;
    const newly = !r.done && reached; if (newly) { r.done = true; r.doneAt = now; }
    const base = HP.base, upd = HP.lk ? { [HP.lk + "/s"]: r.pts } : {};
    ["cor", "wr", "pts", "ms", "n", "best", "last"].forEach(f => upd[base + "/" + f] = r[f]);
    if (newly) { upd[base + "/done"] = true; upd[base + "/doneAt"] = now; }
    const gv = K().givenOf(q, given, HP.st);
    upd[`${HP.ansB}/${rid()}`] = { k, a: packAns(q, HP.timeout ? null : given), g: HP.timeout ? "⏰" : String(gv ?? "").slice(0, 80), ms, ...(HP.st.hint ? { h: Math.min(20, +HP.st.hint || 0) } : {}) };   // 13.0: respuesta dada, sin veredicto
    if (HP.solo) { HP.rq.push(k); HP.log.push({ q, ok, pi, gt: HP.timeout ? "⏰" : String(gv ?? ""), ms }); await new Promise(f => setTimeout(f, 0)); }      /* como al guardar: que el mismo Intro no pulse también «Siguiente» */
    else try { await B.update("", upd); } catch (e) { console.error(e); return closedScreen(h, r); }
    if (!HP) return;
    const cro = ok && !HP.lk && !HP.solo && HP.dp && HP.str > 0 && HP.str % 3 === 0 ? K().cromoGain(h, q, HP.sid) : null;
    hud(); K().sfx(ok ? "ok" : "bad");
    if (HP.ar && HP.ar.jg) {                                                        // 🏀: como en clase (js/game.js, juegaQ): se ve la respuesta marcada, sale la jugada y sigue solo
      const P = HP; await jgJuega(P, ok, q, given, racha, ms); if (HP !== P) return; if (!newly) return nextQ();
      P.ar.pausa(); return doneOverlay(() => { if (HP !== P) return; P.ar.sigue(); nextQ(); });
    }
    const after = async () => {
      if (!HP) return;
      if (HP.ar) { const P = HP; $("hwFb").className = ""; $("hwFb").innerHTML = ""; $("hwBox").innerHTML = ""; await P.ar.tras(ok, ms, $("hwBox")); if (HP !== P) return; }
      if (cro) { const c = await cro; if (!HP) return; await K().showCromo(c, false); if (!HP) return; }
      const go = () => { if (!HP) return; if (dr.fill) { hud(); K().dopaPick(HP.dp, () => { hud(); nextQ(); }); } else nextQ(); };
      if (newly) doneOverlay(go); else go();
    };
    if (HP.ar && HP.ar.sec) { const P = HP; if (await secRonda(P, ok, q, given) && HP === P) after(); return; }
    /* v0.46: la misma secuencia que en clase (js/secuencia.js): la respuesta en la pregunta, con su franja; luego la ruleta, el golpe, el disparo o la jugada, solos; y la pregunta siguiente */
    const P = HP, tarde = HP.timeout, sub = ok ? [h.game === "ruleta" || P.tn || P.fl || P.ar ? "" : "+" + pts, pw === "x2" ? "✖️2" : "", h.combo && HP.str >= 3 && !P.tn && !P.fl && !P.ar ? "🔥 " + esc(t("streakOf", { n: HP.str })) : ""] : [pts < 0 ? String(pts) : "", dr.shield ? "🛡 " + esc(t("powShieldUsed")) : ""];
    const v = K().muestraResp({ q, st: HP.st, given, ok, tarde, box: $("hwBox"), fb: $("hwFb"), extra: sub.filter(Boolean).join(" · "), expl: !HP.tn && !HP.fl && !HP.ar, id: "hwNext" });
    if (!ok && !pi && window.SUG && !tarde && !HP.lk && !HP.solo) SUG.pon($("hwFb"), { base: `hwsug/${HP.id}/${HP.sid}`, sala: HP.id, k, q, given });      // 16C
    if (!await v || HP !== P) return; $("hwFb").className = ""; $("hwFb").innerHTML = "";
    if (ok && h.game === "ruleta" && K().spinWheelP) { $("hwBox").innerHTML = ""; await K().spinWheelP(wm, "+" + pts); P.ve = null; if (HP !== P) return; hud(); }
    if (P.tn && P.tn.mio) { const nx = P.tn.mio; P.tn.mio = null; await tnVe(P, 0, nx, ok); if (HP !== P) return; }
    if (flHit) return flAim(after); after();
  }
  async function jgJuega(P, ok, q, given, racha, ms) {
    K().renderQ($("hwBox"), q, P.st, { interactive: false, reveal: true }); $("hwFb").className = ""; $("hwFb").innerHTML = "";
    P.ar.prepara(ok, q, racha, P.str, P.k); if (!await P.ar.responde(secDatos(P, ok, q, given)) || (HP !== P && IP !== P)) return; await P.ar.juega(ok, q, racha, P.str, ms);
  }
  /* la respuesta en su franja, como en clase (js/sec-jugadas.js): ⚽ 🏀 y la tanda de penaltis (HP.ar.sec) */
  const secDatos = (P, ok, q, given) => ({ ok, sol: ok ? "" : K().rText(q), tuya: K().tuya(q, given), pista: !ok && K().soloPista(q, given, P.st), nota: ok && q.t !== "vq" && QG.accentSlip(q, given) ? t("accentSlip") + " " + K().rText(q) : "", tarde: !!P.timeout || given == null });
  async function secRonda(P, ok, q, given) { K().renderQ($("hwBox"), q, P.st, { interactive: false, reveal: true }); $("hwFb").className = ""; $("hwFb").innerHTML = ""; return await SECJ.responde(Object.assign({ en: $("hwAr"), vivo: () => HP === P || IP === P }, secDatos(P, ok, q, given))); }
  function doneOverlay(go) {
    K().confetti(); K().sfx("win");
    const c = $("gChest"); c.innerHTML = `<div class="cbox"><div style="font-size:64px">✔</div><h2>${esc(t("hwDoneT"))}</h2><p style="font-size:var(--tx)">${esc(HP.hw.gp ? t("hwDoneMsgP", { p: HP.hw.gp, n: HP.hw.goal }) : t("hwDoneMsg", { n: HP.hw.goal }))}</p>
      <div class="row c"><button class="btn" id="hdOut">← ${esc(tBack())}</button><button class="btn acc" id="hdGo">${esc(t("hwKeepPlaying"))} ➜</button></div></div>`;
    c.classList.add("on");
    $("hdOut").onclick = () => { c.classList.remove("on"); back(); };
    $("hdGo").onclick = () => { c.classList.remove("on"); go(); };
  }
  function closedScreen(hw, r) {
    stopPlay(); r = r || {}; const n = (r.cor || 0) + (r.wr || 0);
    msgScreen("🔒 " + esc(hw.title), t("hwIsClosed"), `<div class="kpis" style="margin:12px 0">
      <div class="kpi"><b>${r.done ? "✔" : "✘"}</b><span>${esc(t(r.done ? "hwSt_done" : "hwNotDone"))}</span></div>
      <div class="kpi"><b>${hw.gp ? "🎯 " + hw.gp + " %" : (r.cor || 0) + "/" + hw.goal}</b><span>${esc(hw.gp ? t("hwGoalShortP", { p: hw.gp, n: hw.goal }) : t("hwCor"))}</span></div><div class="kpi"><b>${r.pts || 0}</b><span>${esc(t("pts"))}</span></div>
      <div class="kpi"><b>${n ? pct(r.cor || 0, n) + " %" : "—"}</b><span>${esc(t("kAcc"))}</span></div></div>`);
  }
  document.addEventListener("keydown", e => { if (e.key === "Enter" && HP && $("hwNext") && document.activeElement !== $("gIn")) { const b = $("hwNext"); if (b && !b.disabled) { e.preventDefault(); b.click(); } } });

  /* ---- Mi álbum ---- */
  async function openAlbum() {
    if (!me() || !me().stu) return;
    show("sAlb"); const box = $("albBox"); box.innerHTML = `<p class="muted center" style="margin-top:40px">${esc(t("loading"))}</p>`;
    let sid = "", A = {}, owner = SM.s && SM.s.t;
    try { sid = await mySid(); A = await B.get("album/" + sid) || {}; if (!owner) { const s = await B.get("students/" + sid); owner = s && s.t; } } catch (e) { console.error(e); }
    K().setImgSrc(async im => { const k = "g/" + owner + "/" + im; let d = V.conCabecera(await V.IDB.get(k)); if (!d && owner) { try { d = V.conCabecera(await B.get(`teachers/${owner}/imgdata/${im}`)); } catch (e) { d = null; } if (d) V.IDB.set(k, d); } return d; });
    const pages = ents(A).map(([bk, p]) => ({ bk, m: p.m || {}, c: ents(p.c).map(([k, x]) => ({ k, ...x })) })).filter(p => p.c.length)
      .sort((a, b) => ORD.cmp(String(a.m.name || ""), String(b.m.name || "")));
    const tot = pages.reduce((a, p) => a + p.c.length, 0), full = pages.filter(p => p.m.n && p.c.length >= p.m.n).length;
    const RI = K().RAR_ICO;
    box.innerHTML = `<div class="row"><button class="btn small" id="albBack">← ${esc(t("meBack"))}</button><h1 style="margin:0">🃏 ${esc(t("albTitle"))}</h1></div>
      <p class="muted" style="font-size:var(--tx)">${esc(t("albSum", { n: tot, p: full }))}</p>
      ${pages.length ? pages.map(p => { const n = Math.max(p.m.n || 0, p.c.length), done = p.m.n && p.c.length >= p.m.n, cs = p.c.sort((a, b) => (b.r || 0) - (a.r || 0) || ORD.cmp(String(a.w), String(b.w)));
        return `<div class="albpage${done ? " done" : ""}"><div class="row" style="margin:0 0 6px"><h2 style="margin:0">📒 ${esc(p.m.name || "?")}</h2><span class="sp"></span><b class="albcnt">${p.c.length}/${n}</b>${done ? `<span class="albdone">🏆 ${esc(t("albComplete"))}</span>` : ""}</div>
          <div class="hwprog"><div style="width:${pct(p.c.length, n)}%"></div></div>
          <div class="albgrid">${cs.map(c => `<div class="cromo r${c.r || 0}">${c.im ? `<img class="qimg cimg" data-qimg="${esc(c.im)}" alt="">` : `<div class="cimg emo">${RI[c.r || 0]}</div>`}<b>${esc(c.w)}</b><span>${RI[c.r || 0]} ${esc(t("rar" + (c.r || 0)))}${(c.n || 1) > 1 && (c.r || 0) < 2 ? ` · ${c.n}/3` : ""}</span></div>`).join("")}
            ${Array.from({ length: Math.min(60, n - p.c.length) }, () => `<div class="cromo empty"><div class="cimg emo">?</div></div>`).join("")}</div></div>`; }).join("")
        : `<div class="empty muted">${esc(t("albEmpty"))}</div>`}`;
    K().hydrateQ(box);
    $("albBack").onclick = () => { if (window.STUD) STUD.openMe(); };
  }


  /* ======================= 3A (E5) · 👤 INDIVIDUAL de los sets manuales =======================
     Copia publicada como las plantillas: pub/fc/{código} = {owner, kind: "set", name, cards: [0], qs (preguntas del motor común, como unos deberes de Classic),
     imgs, auds, setId, n, createdAt}. Se retira cuando se quiera (se borra la copia). Práctica libre: el alumno contesta a su ritmo, sin tiempo, y no se guarda nada.
     En la cabecera del set: sets/{id}/ind = {code, at, n}. Sin reglas nuevas (pub/fc ya admite copias del profesor). */
  const indUrl = code => location.origin + location.pathname + "?fc=" + code;
  async function indBuild(id) {
    const banks = [id], ctx = QG.context(await cardsOf(banks), DEF.cats), types = QG.ORDER.filter(ty => QG.usable(ty, ctx) && MIX_K.includes((QG.TYPES[ty] || {}).k));
    const h = (V.sets && V.sets()[id]) || {}, n = Math.min(NQ, Math.max(10, (h.n || 0) + (h.nx || 0)));
    const C = await K().buildContent({ game: "classic", banks, types, cats: DEF.cats, n });
    const seen = new Set(), qs = C.qs.filter(q => { const k = q.qid ? "x:" + q.qid : JSON.stringify(q).slice(0, 200); if (seen.has(k)) return false; seen.add(k); return true; });     // cada pregunta una vez (la práctica da vueltas)
    qs.forEach(q => { delete q.tm; });
    const imgs = {}; for (const im of C.ids) { try { const d = await V.getImg(im); if (d) imgs[im] = d; } catch (e) { console.error(e); } }
    const auds = {}; for (const a of (C.auds || [])) { try { const d = V.getAud ? await V.getAud(a) : null; if (d) auds[a] = d; } catch (e) { console.error(e); } }
    return { owner: me().uid, kind: "set", name: h.titulo || h.name || (V.banks()[id] || {}).name || "", cards: [0], qs, imgs, auds, setId: id, n: qs.length, createdAt: B.now(), skip: Object.values(C.salta || {}).reduce((a, x) => a + x, 0) };
  }
  async function indPublish(id) {
    const P = `teachers/${me().uid}/sets/${id}/ind`, h = (V.sets && V.sets()[id]) || {}, old = h.ind && h.ind.code;
    const d = await indBuild(id); if (!d.qs.length) { toast(t("indNone"), true); return null; }
    const skip = d.skip; delete d.skip; let code = old;
    if (old) await B.set("pub/fc/" + old, d); else { code = window.EX && EX.newCode ? await EX.newCode(d) : ""; }
    if (!code) { toast(t("saveError"), true); return null; }
    await B.set(P, { code, at: d.createdAt, n: d.n }); toast("👤 " + t("indDone") + (skip ? " · " + t("indSkip", { n: skip }) : ""));
    return code;
  }
  async function indRevoke(id) {
    const h = (V.sets && V.sets()[id]) || {}, code = h.ind && h.ind.code; if (!code) return;
    if (!await confirmBox(t("indRevokeQ", { name: h.titulo || "" }), t("indRevoke"))) return false;
    await B.update("", { ["pub/fc/" + code]: null, [`teachers/${me().uid}/sets/${id}/ind`]: null }); toast(t("indRevoked")); return true;
  }
  async function indModal(id) {
    const h0 = (V.sets && V.sets()[id]); if (!h0) return;
    try { if (V.loadScript) await V.loadScript("qr"); } catch (e) {}
    const qr = url => { try { return V.qrSvg ? V.qrSvg(url) : ""; } catch (e) { return ""; } };
    await openModal(`<h2>${esc(t("indT"))}</h2><p class="muted" style="margin-top:0">${esc(t("indH"))}</p><div id="indBox"></div><div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { onOpen: (m, done) => { const box = m.querySelector("#indBox");
        const draw = () => { const h = (V.sets && V.sets()[id]) || h0, ind = h.ind;
          if (!ind || !ind.code) { box.innerHTML = `<div class="row c"><button class="btn acc big" id="indGo">👤 ${esc(t("indPub"))}</button></div>`; }
          else { const url = indUrl(ind.code), old = (h.updatedAt || 0) > (ind.at || 0);
            box.innerHTML = `<div class="indqr" style="text-align:center"><div style="width:220px;max-width:70vw;margin:0 auto">${qr(url)}</div><div class="pin" style="font-size:var(--t28);letter-spacing:4px;margin:6px 0" id="indCode">${esc(ind.code)}</div>
              <input class="field w" id="indUrl" readonly value="${esc(url)}"><p class="muted" style="font-size:var(--t14)">${esc(t("indAt", { d: new Date(ind.at || 0).toLocaleString(V.locale()), n: ind.n || 0 }))}</p>${old ? `<p class="msg bad" style="font-size:var(--t14)">⚠ ${esc(t("indOld"))}</p>` : ""}</div>
              <div class="row c"><button class="btn small" id="indCopy">⧉ ${esc(t("copyLink"))}</button><button class="btn small" id="indBig">⤢ QR</button><button class="btn small" id="indUpd">↻ ${esc(t("indUpd"))}</button><button class="btn small bad" id="indDel">🗑 ${esc(t("indRevoke"))}</button></div>`; }
          const go = box.querySelector("#indGo"), up = box.querySelector("#indUpd");
          if (go) go.onclick = async () => { go.disabled = true; const c = await indPublish(id); if (c) { await waitHead(id, c); draw(); } else go.disabled = false; };
          if (up) up.onclick = async () => { up.disabled = true; await indPublish(id); await waitHead(id); draw(); };
          const cp = box.querySelector("#indCopy"); if (cp) cp.onclick = () => copyText(box.querySelector("#indUrl").value);
          const bg = box.querySelector("#indBig"); if (bg) bg.onclick = () => showQR(box.querySelector("#indUrl").value, h0.titulo || "");
          const dl = box.querySelector("#indDel"); if (dl) dl.onclick = async () => { const r = await indRevoke(id); if (r) await waitHead(id, null); if (box.isConnected) draw(); else indModal(id); };      // la confirmación cierra esta ventana: se vuelve a abrir
        };
        draw(); } });
  }
  async function waitHead(id, code) { for (let i = 0; i < 40; i++) { const h = (V.sets && V.sets()[id]) || {}; if (code === undefined ? true : code === null ? !h.ind : h.ind && h.ind.code === code) return; await new Promise(r => setTimeout(r, 50)); } }
  /* alumno: ?fc=CÓDIGO con kind "set" → práctica libre con el motor común (sin tiempo, sin guardar nada) */
  let IP = null;
  function indStop() { if (!IP) return; SEQ.quita(); clearTimeout(IP.tm); clearInterval(IP.clk); if (IP.ar) IP.ar.fin(); if (K().vqRestoreEnv) K().vqRestoreEnv(); IP = null; }
  function indHome() { indStop(); try { history.replaceState(null, "", location.pathname); } catch (e) {} V.homeOrMe(); }
  function openInd(d, code) {
    stopPlay(); indStop(); K().stopAll(); show("sHw"); $("hwTop").innerHTML = ""; V.volverEn($("hwTop"), indStop);
    if (d && d.qs) { const L = d.qs.filter(q => !FORMAS.esTilde(q.t)); if (L.length) d = Object.assign({}, d, { qs: L }); }      // fallo 62: los enlaces publicados antes de la v0.45-b2.2 llevan preguntas de tildes; se quitan al abrirlos
    const qs = (d && d.qs) || []; if (!qs.length) { $("hwBody").innerHTML = `<div class="card center" style="max-width:520px;margin:40px auto"><h1>😕</h1><p style="font-size:var(--t18)">${esc(t("indClosed"))}</p></div>`; return; }
    K().setImgSrc(async im => (d.imgs || {})[im] || null);
    if (K().setAudSrc) { K().setAudSrc(async a => (d.auds || {})[a] || null); K().vqStudentEnv(); }
    K().setTC(false); IP = { d, code, pk: QG.picker(qs), ok: 0, bad: 0, n: 0, k: null, q: null, st: null, busy: false };
    $("hwBody").innerHTML = `<div class="card center" style="max-width:560px;margin:30px auto" id="indStart"><h1>👤 ${esc(d.name || "")}</h1><p style="font-size:var(--t18)">${esc(t("indFree"))}</p><p class="muted">${esc(t("s14NQ", { n: qs.length }))}</p>
      <button class="btn acc big" id="indStartGo">▶ ${esc(t("indStart"))}</button><p class="muted" style="margin:18px 0 0">${esc(t("arIndO"))}</p><div class="arind">${Object.keys(K().GAMES).filter(k => esAR(k) && !K().GAMES[k].cuenta && !K().GAMES[k].noHw).map(k => `<button class="btn" data-ing="${k}">${esc(K().gameName(k))}</button>`).join("")}</div></div>`;
    $("indStart").querySelectorAll("[data-ing]").forEach(b => b.onclick = () => indJuego(b.dataset.ing, b));
    $("indStartGo").onclick = () => { $("hwBody").innerHTML = `<div id="hwQ"><div id="hwBox"></div><div id="hwFb"></div></div>`; indHud(); indNext(); };
  }
  /* Fase 19: la misma práctica con los juegos nuevos contra la máquina (con ayudas; sin cuenta no hay monedas) */
  async function indJuego(g, b) {
    b.disabled = true; const jg = esJG(g); try { await V.jugador(); if (jg) await V.jugadas(g); ARC.sonido(K().SND); } catch (e) { console.error(e); b.disabled = false; return toast(t("arNoCarga"), true); } if (!IP || !b.isConnected) return;
    if (jg) {
      const P = IP; await JUGADAS.previa($("hwBody"), g, { tit: K().gameName(g).replace(/^\S+ /, "") }); if (IP !== P || !scr.classList.contains("on")) return; P.str = 0; P.ar = JUGADAS.solo(g, { lv: "med", min: 4, scr, q: () => P.q, libre: () => !P.busy, reloj: s => { if (IP === P && !$("hwQT")) indBarra(s); } });
      $("hwBody").innerHTML = `<div id="hwQ" class="jgq"><div id="hwAr"></div><div id="hwBox"></div><div id="hwFb"></div></div>`; jgMonta(P, indHud); return indNext();
    }
    IP.ar = ARJ.sesion(g, { qs: IP.d.qs, lv: "med" }); $("hwBody").innerHTML = `<div id="hwQ" class="arq"><div id="hwAr"></div><div id="hwBox"></div><div id="hwFb"></div></div>`; IP.ar.monta($("hwAr")); indHud(); indNext();
  }
  function indReloj() { clearInterval(IP.clk); const P = IP, end = B.now() + P.ar.seg(window.MOTOR ? MOTOR.tiempoDuelo(P.ar.nx().time, P.q) : P.ar.nx().time) * 1000; P.t0 = B.now(); P.clk = setInterval(() => { if (IP !== P || P.busy) return clearInterval(P.clk); const l = end - B.now(), e = $("hwClk"); if (e) e.textContent = "⏱ " + Math.max(0, Math.ceil(l / 1000)); if (l <= 0) { clearInterval(P.clk); P.st.ans = null; indSubmit(); } }, 250); }
  const indBarra = s => qBarOn(s, IP, () => { IP.st.ans = null; indSubmit(); });      // la última pregunta, sobre la bocina
  function indHud() {
    if (!IP) return; if (IP.ar && IP.ar.jg && !IP.ar.over) { JUGADAS.barra($("hwTop"), { id: "indX", ico: "✕", tit: t("indEnd"), sale: indHome, der: `<b class="jgobj" title="${esc(indTx())}">✔ ${IP.ok}</b>` }); return IP.ar.marca($("hwTop")); }
    const L = IP.d.qs.length, i = Math.min(IP.n, L);
    $("hwTop").innerHTML = `<div id="hud" class="hwhud"><button class="btn small" id="indX">✕ ${esc(t("indEnd"))}</button><div class="hwprog big"><div style="width:${Math.round(100 * i / L)}%"></div><span>${i}/${L}</span></div>
      <span id="indSc">${esc(indTx())}</span></div><div class="hwtitle">👤 ${esc(IP.d.name || "")}${IP.ar ? `<b id="hwClk" class="arclk"></b>` : ""}</div>`;
    $("indX").onclick = indHome;
  }
  const indTx = () => t("indScore", { ok: IP.ok, bad: IP.bad }) + (IP.pis ? " · 💡 " + IP.pis : "");
  function indNext() {
    if (!IP) return; if (!IP.ar && IP.n > 0 && IP.n % IP.d.qs.length === 0 && !IP.roundShown) return indRound();
    IP.roundShown = false; if (IP.ar) { IP.k = IP.ar.siguiente(); if (IP.ar.over) { $("hwFb").className = ""; $("hwFb").innerHTML = ""; indHud(); return IP.ar.final($("hwBox"), () => { if (!IP) return; IP.mc = null; if (IP.ar.jg) jgMonta(IP, indHud); indNext(); }, IP.mc || { ok: 0, mal: 0 }); } if (IP.k < 0 || !IP.d.qs[IP.k]) IP.k = IP.pk.next(); } else IP.k = IP.pk.next(); IP.q = IP.d.qs[IP.k]; IP.busy = false; IP.st = { ans: null, bins: { aguda: [], llana: [], esdrujula: [] } };
    $("hwFb").className = ""; $("hwFb").innerHTML = "";
    const jg = IP.ar && IP.ar.jg, ay = IP.ar && !jg ? IP.ar.ayuda(IP.q, IP.st) : ""; qBarOff(); IP.t0 = jg ? B.now() : IP.t0;
    K().renderQ($("hwBox"), IP.q, IP.st, { interactive: true, onPick: ans => { IP.st.ans = ans; indSubmit(); } }); if (ay) $("hwFb").innerHTML = `<div class="arpis">${esc(ay)}</div>`; if (jg) { indHud(); if (IP.ar.limite()) indBarra(IP.ar.limite()); } else if (IP.ar) indReloj();
    if (IP.q.sp && (IP.q.t === "dict" || IP.q.t === "repetir")) K().say(IP.q.sp);
  }
  function indSubmit() {
    if (!IP || IP.busy || !IP.q) return; const q = IP.q, given = IP.st.ans;
    if (K().KIND(q) === "vo" && given && given.skip) { IP.busy = true; return indNext(); }
    IP.busy = true; const ok = K().isRight(q, given, IP.st), racha = IP.str || 0; IP.pk.result(IP.k, ok); IP.n++; const pi = !ok && K().soloPista(q, given, IP.st); if (ok) IP.ok++; else if (pi) IP.pis = (IP.pis || 0) + 1; else IP.bad++; { const mc = IP.mc = IP.mc || { ok: 0, mal: 0, pis: 0 }; mc[ok ? "ok" : pi ? "pis" : "mal"]++; } IP.str = ok ? racha + 1 : 0;
    if (IP.ar && IP.ar.jg) { const P = IP; clearInterval(P.clk); qBarOff(); indHud(); K().sfx(ok ? "ok" : "bad"); jgJuega(P, ok, q, given, racha, B.now() - (P.t0 || 0)).then(() => { if (IP === P) indNext(); }); return; }
    indHud(); K().sfx(ok ? "ok" : "bad"); const P = IP, ms = B.now() - (P.t0 || 0), sigue = async () => { if (IP !== P) return; if (P.ar) { $("hwFb").className = ""; $("hwFb").innerHTML = ""; $("hwBox").innerHTML = ""; await P.ar.tras(ok, ms, $("hwBox")); if (IP !== P) return; } indNext(); };
    if (P.ar && P.ar.sec) { secRonda(P, ok, q, given).then(v => { if (v) sigue(); }); return; }
    K().muestraResp({ q, st: IP.st, given, ok, tarde: given == null, box: $("hwBox"), fb: $("hwFb"), expl: !IP.ar, id: "indNx" }).then(v => { if (v) sigue(); });
  }
  function indRound() {
    IP.roundShown = true; K().sfx("win");
    $("hwBox").innerHTML = `<div class="card center" style="max-width:520px;margin:20px auto" id="indRound"><h1>🏁 ${esc(t("indDoneT"))}</h1>${SEQ.anillo({ ok: IP.ok, mal: IP.bad, pis: IP.pis, tit: t("sqTuyo") })}
      <div class="row c"><button class="btn" id="indR0">✕ ${esc(t("indEnd"))}</button><button class="btn acc" id="indR1">↻ ${esc(t("indAgain"))}</button></div></div>`; $("hwFb").innerHTML = "";
    $("indR0").onclick = indHome; $("indR1").onclick = () => { IP.ok = 0; IP.bad = 0; IP.pis = 0; IP.n = 0; indHud(); indNext(); };
  }
  function relang() { if (V.MAIN && V.MAIN() === "hw") { if (TH.view === "form") { readForm(); renderForm(); } else render(); } meList(); }
  return { lista: () => TH.list, teacherOn, teacherOff, render, create, quick, openDetail, meRender, stuOff, openPlay, openAlbum, relang, indModal, indPublish, indRevoke, openInd, openLn, solo, stopPlay, MIX_K, cardsOf, hayPartida: () => !!HP, _ip: () => IP, _test: { stateOf, toInput, fromInput, play: () => HP, pon: a => { if (HP) { HP.st.ans = a; submit(); } }, judge, recalc, diffOf, packAns } };
};
