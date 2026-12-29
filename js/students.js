/* VD Manager · Perfiles de alumno (Fase 5A): códigos de alta, cuentas, Mi perfil y pestaña «Alumnos» del profesor.
   index.html lo arranca con VDStudents(VDM).

   CUENTAS: Firebase Authentication con correo y contraseña, pero el alumno nunca ve un correo: entra con usuario + contraseña.
   El correo interno es {sid}.{v}@alumnos.vd-manager.app (dirección inventada; no se envía nada). Va con el identificador
   del alumno (sid) y no con el usuario para que el profesor pueda renombrar el usuario sin romper el acceso.
   v = versión de la cuenta: cada «nueva contraseña» crea una cuenta de acceso nueva (v+1); la antigua deja de valer.

   DATOS (sin ningún nombre real):
   invites/{código}   {t: uid del profesor, grp, gname, ban (apodos prohibidos normalizados), exp, at,
                       sid, u, v (solo los de recuperación)}                         un solo uso; caducan a los 14 días
   students/{sid}     {t, u: usuario, av, grp, gname, v, at: alta, last: último acceso}
   usernames/{clave}  {sid, v}      clave = usuario sin tildes ni mayúsculas (único en toda la plataforma)
   uidmap/{authUid}   {sid, t, v, inv}   cuenta de acceso → alumno (vale solo si v coincide con students/{sid}/v) */
window.VDStudents = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, openMenu, show, norm, copyText } = V;
  const DOMAIN = "alumnos.vd-manager.app";
  const CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";            // sin 0/O ni 1/I/l
  const DAY = 86400000, EXP = 14 * DAY;
  const rnd = (n, set) => { const a = crypto.getRandomValues(new Uint32Array(n)); return [...a].map(x => set[x % set.length]).join(""); };
  const newCode = () => rnd(6, CH);
  const newSid = () => rnd(12, "abcdefghijkmnpqrstuvwxyz23456789");
  const cleanCode = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  const uKey = u => norm(u).replace(/[^\p{L}\p{N}-]/gu, "");
  const uValid = u => /^[\p{L}\p{N}-]{3,16}$/u.test(u);
  const mailOf = (sid, v) => `${sid}.${v}@${DOMAIN}`;
  const altaLink = code => location.origin + location.pathname + "?alta=" + code;
  const fmtDay = ms => ms ? new Date(ms).toLocaleDateString(V.locale(), { day: "numeric", month: "short" }) : "—";
  const fmtWhen = ms => ms ? new Date(ms).toLocaleString(V.locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
  const banIn = (list, u) => !!VDNick.hit(u, list || []);                                     // 13.0: filtro común (js/nickfilter.js)

  /* ======================= PROFESOR: pestaña «Alumnos» ======================= */
  const TS = { students: {}, invites: {}, roster: {}, nb: null, grp: LSget0("vdmStuGrp", "all"), offs: [] };
  function LSget0(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  const me = () => V.user;
  function teacherOn() {
    teacherOff();
    TS.offs.push(B.onQuery("students", "t", me().uid, v => { TS.students = v || {}; syncNames(); render(); if (window.HW) HW.render(); }));
    TS.offs.push(B.onQuery("invites", "t", me().uid, v => { TS.invites = v || {}; render(); }));
    TS.offs.push(B.on(`teachers/${me().uid}/roster`, v => { TS.roster = v || {}; render(); }));
    TS.offs.push(B.on(`teachers/${me().uid}/nickok`, v => { TS.nickok = v || {}; render(); }));       // 12.1: apodos ya revisados          // 12F: nombres reales (solo el profe)
  }
  function teacherOff() { TS.offs.forEach(u => { try { u(); } catch (e) {} }); TS.offs = []; TS.students = {}; TS.invites = {}; TS.roster = {}; TS.nickok = {}; TS.nb = null; }
  const groupsMap = () => { const o = {}; V.groups().forEach(g => o[g.id] = g); return o; };
  const gName = id => { const g = groupsMap()[id]; return g ? g.name : ""; };
  const stuList = () => Object.entries(TS.students || {}).map(([sid, s]) => ({ sid, ...s })).sort((a, b) => ORD.cmp(a.u || "", b.u || ""));
  const invList = () => Object.entries(TS.invites || {}).map(([code, x]) => ({ code, ...x })).sort((a, b) => (a.at || 0) - (b.at || 0) || a.code.localeCompare(b.code));
  const inGrp = x => TS.grp === "all" || (TS.grp === "none" ? !(x.grp && groupsMap()[x.grp]) : x.grp === TS.grp);
  /* el nombre del grupo se copia en la ficha del alumno (el alumno no puede leer los grupos del profesor) */
  function syncNames() {
    if (!me() || me().anon) return;
    const gm = groupsMap(), upd = {};
    for (const [sid, s] of Object.entries(TS.students || {})) {
      const want = s.grp && gm[s.grp] ? gm[s.grp].name : "";
      if ((s.gname || "") !== want) upd["students/" + sid + "/gname"] = want || null;
    }
    if (Object.keys(upd).length) Promise.resolve(B.update("", upd)).catch(e => console.error(e));
    syncNban();
  }
  function syncNban() {                                                                               // 12F: apodos prohibidos para el apodo libre del alumno
    if (!me() || me().anon) return; const bl = JSON.stringify(V.banList ? V.banList() : []);
    if (bl !== TS.nb) { TS.nb = bl; Promise.resolve(B.set("nban/" + me().uid, JSON.parse(bl).length ? JSON.parse(bl) : null)).catch(e => console.error(e)); }
  }

  function render() {
    syncNban();
    const el = $("pStu"); if (!el || !me() || me().anon || !V.inStu()) return;
    const gs = V.groups(), stu = stuList(), inv = invList(), now = B.now();
    const count = (arr, id) => arr.filter(x => id === "all" || (id === "none" ? !(x.grp && groupsMap()[x.grp]) : x.grp === id)).length;
    if (TS.grp !== "all" && TS.grp !== "none" && !groupsMap()[TS.grp]) TS.grp = "all";
    const chip = (id, label) => `<button class="chip${TS.grp === id ? " on" : ""}" data-sgrp="${esc(id)}">${esc(label)} (${count(stu, id)})</button>`;
    const S = stu.filter(inGrp), I = inv.filter(inGrp);
    const newI = I.filter(x => !x.sid), recI = I.filter(x => x.sid);
    el.innerHTML = `<div class="row"><h2 style="margin:0">${esc(t("stuTitle"))}</h2><span class="sp"></span>
        <button class="btn acc small" id="sNewCodes">➕ ${esc(t("stuCodesBtn"))}</button></div>
      <p class="muted" style="font-size:var(--t14);margin-top:4px">${esc(t("stuHelp"))}</p>
      <div class="chips" style="margin:8px 0 12px">${chip("all", t("stuAll"))}${gs.map(g => chip(g.id, g.name)).join("")}${count(stu, "none") || !gs.length ? chip("none", t("noGroup")) : ""}</div>
      ${newI.length ? `<div class="stubox"><div class="row" style="margin:0 0 6px"><b>${esc(t("stuPending", { n: newI.length }))}</b><span class="sp"></span>
          <button class="btn small" id="sPrintAll">🖨 ${esc(t("stuPrint"))}</button>${newI.some(x => x.exp < now) ? `<button class="btn small" id="sRegen">♻ ${esc(t("stuRegenExp"))}</button>` : ""}<button class="btn small bad" id="sVoidAll">${esc(t("stuVoidAll"))}</button></div>
        <div class="codegrid">${newI.map(x => `<div class="codechip${x.exp < now ? " exp" : ""}"><b>${esc(x.code)}</b><span class="muted">${esc(TS.grp === "all" ? (gName(x.grp) || t("noGroup")) + " · " : "")}${esc(x.exp < now ? t("stuExpired") : t("stuExpires", { d: fmtDay(x.exp) }))}</span><button class="btn icon" data-imore="${esc(x.code)}" aria-label="${esc(t("actions"))}">⋯</button></div>`).join("")}</div></div>` : ""}
      ${recI.length ? `<div class="stubox"><b>${esc(t("stuRecPending"))}</b><div class="codegrid" style="margin-top:6px">${recI.map(x => `<div class="codechip${x.exp < now ? " exp" : ""}"><b>${esc(x.code)}</b><span class="muted">🔑 ${esc(x.u || "")} · ${esc(x.exp < now ? t("stuExpired") : t("stuExpires", { d: fmtDay(x.exp) }))}</span><button class="btn icon" data-imore="${esc(x.code)}" aria-label="${esc(t("actions"))}">⋯</button></div>`).join("")}</div></div>` : ""}
      <div class="row" style="margin:14px 0 6px"><b style="font-size:var(--t18)">${esc(t("stuCount", { n: S.length }))}</b>${(() => { const nn = S.filter(nickNew).length; return nn ? `<span class="chip warn" id="stuNickNew" style="margin-left:10px">🆕 ${esc(t("stuNickNewN", { n: nn }))}</span>` : ""; })()}</div>
      ${S.length ? `<div class="stulist"><div class="sturow head"><span></span><span>${esc(t("stuUser"))}</span><span>${esc(t("group"))}</span><span>${esc(t("stuJoined"))}</span><span>${esc(t("stuLast"))}</span><span></span></div>
        ${S.map(s => `<div class="sturow${s.blk ? " blk" : ""}">${V.avImg(s.av)}<b class="su">${esc(s.u)}${s.blk ? " ⛔" : ""}${realName(s.sid) ? `<small class="sureal">👤 ${esc(realName(s.sid))}</small>` : ""}${s.nick ? `<small class="sunick${nickNew(s) ? " new" : ""}">${nickNew(s) ? "🆕 " : ""}🏷 ${esc(s.nick)}${s.nickLock ? " 🔒" : ""}</small>` : s.nickLock ? `<small class="sunick">🔒</small>` : ""}</b><span>${esc(gName(s.grp) || t("noGroup"))}</span><span class="muted">${esc(fmtDay(s.at))}</span><span class="muted">${esc(fmtWhen(s.last))}</span><button class="btn icon" data-smore="${esc(s.sid)}" aria-label="${esc(t("actions"))}">⋯</button></div>`).join("")}</div>`
        : `<div class="empty muted">${esc(t(stu.length ? "stuNoneHere" : "stuEmpty"))}</div>`}
      <p class="muted" style="font-size:var(--t13)">🔒 ${esc(t("stuPrivacy"))}</p>`;
  }
  document.addEventListener("click", e => {
    const root = e.target.closest("#pStu"); if (!root) return;
    const g = e.target.closest("[data-sgrp]"); if (g) { TS.grp = g.dataset.sgrp; try { localStorage.setItem("vdmStuGrp", JSON.stringify(TS.grp)); } catch (x) {} return render(); }
    if (e.target.closest("#sNewCodes")) return codesModal();
    if (e.target.closest("#sPrintAll")) return printCards(invList().filter(inGrp).filter(x => !x.sid && x.exp >= B.now()));
    if (e.target.closest("#sRegen")) return regenExpired();
    if (e.target.closest("#sVoidAll")) return voidAll();
    const im = e.target.closest("[data-imore]"); if (im) { e.stopPropagation(); return inviteMenu(im, im.dataset.imore); }
    const sm = e.target.closest("[data-smore]"); if (sm) { e.stopPropagation(); return studentMenu(sm, sm.dataset.smore); }
  });

  /* ---- códigos de alta ---- */
  async function makeInvite(data) {
    for (let i = 0; i < 12; i++) { const c = newCode(); if (await B.create("invites/" + c, data)) return c; }
    throw new Error("invite");
  }
  async function codesModal() {
    const gs = V.groups(), last = TS.grp !== "all" && TS.grp !== "none" ? TS.grp : LSget0("vdmGroup", "");
    const r = await openModal(`<h2>${esc(t("stuCodesT"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("stuCodesHelp"))}</p>
      <label>${esc(t("group"))}</label><select class="field w" id="cG"><option value="">${esc(t("noGroup"))}</option>${gs.map(g => `<option value="${g.id}"${g.id === last ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select>
      ${gs.length ? "" : `<p class="muted" style="font-size:var(--t13)">${esc(t("roomNoGroups"))}</p>`}
      <label>${esc(t("stuHowMany"))}</label><input class="field" id="cN" type="number" min="1" max="40" value="20" style="width:120px">
      <p class="msg bad" id="cErr"></p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="cOk">${esc(t("stuGenerate"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#cOk").onclick = () => { const n = parseInt(m.querySelector("#cN").value, 10);
        if (!(n >= 1 && n <= 40)) { m.querySelector("#cErr").textContent = t("stuHowManyBad"); return; } done({ grp: m.querySelector("#cG").value, n }); }; } });
    if (!r) return;
    const now = B.now(), data = { t: me().uid, grp: r.grp || "", gname: gName(r.grp) || "", exp: now + EXP, at: now };
    const bl = V.banList(); if (bl.length) data.ban = bl;
    let made = [];
    try { made = await Promise.all(Array.from({ length: r.n }, () => makeInvite(data))); }
    catch (e) { console.error(e); toast(t("saveError"), true); }
    if (!made.length) return;
    if (r.grp) { TS.grp = r.grp; render(); }
    const go = await openModal(`<h2>${esc(t("stuMadeT", { n: made.length }))}</h2><p style="font-size:var(--tx)">${esc(t("stuMadeHelp"))}</p>
      <div class="codegrid">${made.map(c => `<div class="codechip"><b>${esc(c)}</b></div>`).join("")}</div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("close"))}</button><button class="btn small acc" id="pOk">🖨 ${esc(t("stuPrint"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#pOk").onclick = () => done(true); } });
    if (go) printCards(made.map(code => ({ code, ...data })));
  }
  function inviteMenu(anchor, code) {
    const x = TS.invites[code]; if (!x) return;
    const exp = x.exp < B.now();
    openMenu(anchor, [
      ...(exp ? [{ label: "♻ " + t("stuRegen"), run: () => regen([code]) }] : [
        { label: "🖨 " + t("stuPrintOne"), run: () => printCards([{ code, ...x }]) },
        { label: "▦ " + t("libShowQR"), run: () => V.showQR(altaLink(code), t(x.sid ? "stuRecCardT" : "stuCardT") + ": " + code) },
        { label: t("copyLink"), run: () => copyText(altaLink(code)) }]),
      { label: t("stuVoid"), bad: true, run: async () => { await B.remove("invites/" + code); toast(t("stuVoided", { n: 1 })); } }
    ]);
  }
  async function regen(codes) {
    let n = 0;
    for (const c of codes) { const x = TS.invites[c]; if (!x) continue; const now = B.now();
      const { t: owner, grp, gname, ban, sid, u, v } = x; const d = { t: owner, grp: grp || "", gname: gName(grp) || gname || "", exp: now + EXP, at: now };
      if (ban) d.ban = V.banList(); if (sid) Object.assign(d, { sid, u, v });
      try { await makeInvite(d); await B.remove("invites/" + c); n++; } catch (e) { console.error(e); } }
    if (n) toast(t("stuRegenDone", { n }));
  }
  const regenExpired = () => regen(invList().filter(inGrp).filter(x => !x.sid && x.exp < B.now()).map(x => x.code));
  async function voidAll() {
    const list = invList().filter(inGrp).filter(x => !x.sid); if (!list.length) return;
    if (!await confirmBox(t("stuVoidAllQ", { n: list.length }), t("stuVoidAll"))) return;
    const upd = {}; list.forEach(x => upd["invites/" + x.code] = null); await B.update("", upd); toast(t("stuVoided", { n: list.length }));
  }

  /* ---- tarjetas imprimibles: A4, 10 por página (2 × 5) ---- */
  async function printCards(list) {
    if (!list.length) return toast(t("stuNothingToPrint"), true);
    let qr = c => "";
    try { await V.loadScript("qr"); qr = c => V.qrSvg(altaLink(c)); } catch (e) { toast(t("qrFail"), true); }
    const site = V.siteName();
    const card = x => `<div class="pc"><div class="qr">${qr(x.code)}</div><div class="tx">
        <div class="hd">🎲 VD Manager · ${esc(x.sid ? "Nueva contraseña · Uus parool" : "Código de alta · Registreerimiskood")}</div>
        ${x.sid ? `<div class="gr">👤 ${esc(x.u || "")}</div>` : (x.gname || gName(x.grp)) ? `<div class="gr">${esc(x.gname || gName(x.grp))}</div>` : ""}
        <div class="cd">${esc(x.code)}</div>
        <div class="st">1. ${esc(site)}/?alta=${esc(x.code)}<br>2. ${x.sid ? "Elige una contraseña nueva · Vali uus parool" : "Elige usuario y contraseña · Vali kasutajanimi ja parool"}</div>
        <div class="ex">Caduca · Kehtib kuni: ${esc(new Date(x.exp).toLocaleDateString("es-ES"))}</div></div></div>`;
    const pages = []; for (let i = 0; i < list.length; i += 10) pages.push(list.slice(i, i + 10));
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>VD Manager</title><style>
      @page{size:A4;margin:8mm}*{box-sizing:border-box}body{margin:0;font-family:"Segoe UI",Roboto,Arial,sans-serif;color:#14213d}
      .pg{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(5,55.5mm);gap:0;width:194mm;page-break-after:always}
      .pg:last-child{page-break-after:auto}
      .pc{border:1px dashed #9aa5bd;padding:4mm;display:flex;gap:3mm;align-items:center;overflow:hidden}
      .qr{width:30mm;height:30mm;flex:0 0 auto}.qr svg{width:100%;height:100%}
      .tx{min-width:0}.hd{font-size:8.5pt;font-weight:700;color:#55607a}.gr{font-size:11pt;font-weight:800;margin-top:1mm}
      .cd{font-size:26pt;font-weight:900;letter-spacing:2.5mm;margin:1mm 0;font-family:Consolas,"DejaVu Sans Mono",monospace}
      .st{font-size:8pt;line-height:1.35;overflow-wrap:anywhere}.ex{font-size:7.5pt;color:#55607a;margin-top:1mm}
      </style></head><body>${pages.map(p => `<div class="pg">${p.map(card).join("")}</div>`).join("")}</body></html>`;
    const f = document.createElement("iframe"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0"; f.setAttribute("aria-hidden", "true");
    document.body.append(f); f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { console.error(e); } setTimeout(() => f.remove(), 60000); };
    f.srcdoc = html; window.__vdmLastPrint = html;
  }

  /* ---- alumnos: menú ---- */
  function studentMenu(anchor, sid) {
    const s = TS.students[sid]; if (!s) return;
    openMenu(anchor, [
      { label: t("stuChangeGroup"), run: () => changeGroup(sid) },
      { label: t("rename"), run: () => renameStudent(sid) },
      { label: "🔑 " + t("stuNewPw"), run: () => newPassword(sid) },
      { label: "👤 " + t("stuRealName"), run: () => editRealName(sid) },
      ...(nickNew(s) ? [{ label: "✔ " + t("stuNickOk"), run: () => nickOk(sid) }] : []),
      ...(s.nick ? [{ label: "🏷 " + t("stuNickClear"), run: () => clearNick(sid) }] : []),
      { label: (s.nickLock ? "🔓 " + t("stuNickUnlock") : "🔒 " + t("stuNickLock")), run: () => toggleNickLock(sid) },
      { label: (s.blk ? "✅ " + t("stuUnblock") : "⛔ " + t("stuBlock")), bad: !s.blk, run: () => toggleBlock(sid) },
      { label: t("delete"), bad: true, run: () => deleteStudent(sid) }
    ]);
  }
  /* ---- 12F: nombre real (solo el profe), apodo y bloqueo ---- */
  const realName = sid => ((TS.roster || {})[sid] || {}).name || "";
  async function editRealName(sid) {
    const s = TS.students[sid] || {};
    const r = await openModal(`<h2>👤 ${esc(t("stuRealName"))} · ${esc(s.u || "")}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("stuRealNameH"))}</p>
      <input class="field w" id="rnN" maxlength="60" value="${esc(realName(sid))}"><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="rnOk">${esc(t("save"))}</button></div>`,
      { onOpen: (m, done) => { const i = m.querySelector("#rnN"); i.focus(); m.querySelector("#rnOk").onclick = () => done({ v: i.value.trim() }); i.onkeydown = e => { if (e.key === "Enter") done({ v: i.value.trim() }); }; } });
    if (!r) return; await B.set(`teachers/${me().uid}/roster/${sid}`, r.v ? { name: r.v.slice(0, 60) } : null); toast(t("savedOk"));
  }
  const nickNew = s => !!(s && s.nick && ((TS.nickok || {})[s.sid] || "") !== s.nick);
  async function nickOk(sid) { const s = TS.students[sid] || {}; if (s.nick) await B.set(`teachers/${me().uid}/nickok/${sid}`, s.nick); }
  async function clearNick(sid) { await B.update("students/" + sid, { nick: null }); await B.set(`teachers/${me().uid}/nickok/${sid}`, null); toast(t("savedOk")); }
  async function toggleNickLock(sid) { const s = TS.students[sid] || {}; await B.update("students/" + sid, { nickLock: s.nickLock ? null : true }); toast(t("savedOk")); }
  async function toggleBlock(sid) {
    const s = TS.students[sid] || {};
    if (!s.blk && !await confirmBox(t("stuBlockQ", { u: s.u || "" }), "⛔ " + t("stuBlock"), true)) return;
    await B.update("students/" + sid, { blk: s.blk ? null : true }); toast(s.blk ? "✅ " + t("stuUnblock") : "⛔ " + t("stuBlock"));
  }
  async function changeGroup(sid) {
    const s = TS.students[sid]; if (!s) return;
    const r = await openModal(`<h2>${esc(t("stuChangeGroupT", { u: s.u }))}</h2><select class="field w" id="gSel"><option value="">${esc(t("noGroup"))}</option>${V.groups().map(g => `<option value="${g.id}"${g.id === s.grp ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="gOk">${esc(t("save"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#gOk").onclick = () => done({ grp: m.querySelector("#gSel").value }); } });
    if (!r || r.grp === (s.grp || "")) return;
    await B.update("students/" + sid, { grp: r.grp || "", gname: gName(r.grp) || null }); toast(t("savedOk"));
  }
  async function renameStudent(sid) {
    const s = TS.students[sid]; if (!s) return;
    const r = await openModal(`<h2>${esc(t("stuRenameT", { u: s.u }))}</h2><input class="field w" id="rU" maxlength="16" value="${esc(s.u)}" autocomplete="off" spellcheck="false">
      <p class="muted" style="font-size:var(--t13)">${esc(t("accUserRules"))}</p><p class="msg bad" id="rErr"></p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="rOk">${esc(t("save"))}</button></div>`,
      { sticky: true, onOpen: (m, done) => { const i = m.querySelector("#rU"), err = m.querySelector("#rErr"); i.focus(); i.select();
        const ok = async () => { const u = i.value.trim(); err.textContent = "";
          if (!uValid(u)) { err.textContent = t("accUserBad"); return; }
          if (V.banHit(u)) { err.textContent = t("meNickBan"); return; }
          const k = uKey(u), cur = await B.get("usernames/" + k);
          if (cur && cur.sid !== sid) { err.textContent = t("accUserTaken"); return; }
          done(u); };
        m.querySelector("#rOk").onclick = ok; i.onkeydown = e => { if (e.key === "Enter") ok(); }; } });
    if (!r || r === s.u) return;
    const oldK = uKey(s.u), newK = uKey(r), upd = {};
    upd["students/" + sid + "/u"] = r;
    if (oldK !== newK) { upd["usernames/" + oldK] = null; upd["usernames/" + newK] = { sid, v: s.v || 1 }; }
    invList().filter(x => x.sid === sid).forEach(x => upd["invites/" + x.code + "/u"] = r);
    try { await B.update("", upd); toast(t("savedOk")); } catch (e) { console.error(e); toast(t("saveError"), true); }
  }
  async function newPassword(sid) {
    const s = TS.students[sid]; if (!s) return;
    if (!await confirmBox(t("stuNewPwQ", { u: s.u }), t("stuNewPw"), false)) return;
    const old = invList().filter(x => x.sid === sid), now = B.now();
    const d = { t: me().uid, grp: s.grp || "", gname: gName(s.grp) || "", exp: now + EXP, at: now, sid, u: s.u, v: (s.v || 1) + 1 };
    let code = "";
    try { code = await makeInvite(d); if (old.length) { const upd = {}; old.forEach(x => upd["invites/" + x.code] = null); await B.update("", upd); } }
    catch (e) { console.error(e); return toast(t("saveError"), true); }
    showRecovery(code, d);
  }
  async function showRecovery(code, d) {
    let svg = ""; try { await V.loadScript("qr"); svg = V.qrSvg(altaLink(code)); } catch (e) {}
    const a = await openModal(`<h2>🔑 ${esc(t("stuRecT", { u: d.u }))}</h2><p style="font-size:var(--tx)">${esc(t("stuRecHelp"))}</p>
      <div class="pinbox"><div class="pin" style="letter-spacing:8px">${esc(code)}</div>${svg ? `<div style="width:180px;margin:6px auto 0">${svg}</div>` : ""}
      <p class="muted" style="font-size:var(--t14);margin:6px 0 0;overflow-wrap:anywhere">${esc(altaLink(code))}</p></div>
      <div class="mbtns"><button class="btn small" data-a="copy">📋 ${esc(t("copyLink"))}</button><button class="btn small" data-a="print">🖨 ${esc(t("stuPrintOne"))}</button><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelectorAll("[data-a]").forEach(b => b.onclick = () => done(b.dataset.a)); } });
    if (a === "copy") copyText(altaLink(code));
    if (a === "print") printCards([{ code, ...d }]);
  }
  /* 13.0: borrado COMPLETO del alumno en UNA sola escritura multiruta (si una ruta falla, no se borra nada).
     Rutas: students · usernames · invites (suyas) · album · stp · teachers/{t}/roster|nickok|hwg/{id} · hwres|hwans|hwsug/{id}/{sid} (deberes del profe; hwsug desde la 16A)
     · storyrk/{t}/{historia}/{grupo}/{sid} · strep/{t}/{informe del alumno} · uidmap/{cuenta} y pub/res/{enlace}/{cuenta} (cuentas en students/{sid}/au).
     Lo único que no puede borrar la app sin servidor es la cuenta de acceso de Firebase Auth: se borra sola si vuelve a entrar (openMe). */
  async function deletePlan(sid) {
    const s = TS.students[sid] || await B.get("students/" + sid); if (!s) return null;
    const uid = me().uid, T = `teachers/${uid}`, upd = {}, n = { hw: 0, grades: 0, story: 0, rep: 0, cromos: 0, inv: 0, acc: 0, links: 0, real: !!realName(sid) };
    /* 14.0 (AUD-012): «no existe» (null) ≠ «no se pudo leer» (error). Si falla una lectura, el plan lo apunta y NO se borra nada. */
    const fails = [], get = async p => { try { return await B.get(p); } catch (e) { console.warn("no se pudo leer", p, e); fails.push(p); return null; } };
    upd["students/" + sid] = null; upd["album/" + sid] = null; upd["stp/" + sid] = null;
    upd[`${T}/roster/${sid}`] = null; upd[`${T}/nickok/${sid}`] = null;
    if (s.u) { const k = uKey(s.u), un = await get("usernames/" + k); if (un && un.sid === sid) upd["usernames/" + k] = null; }
    invList().filter(x => x.sid === sid).forEach(x => { upd["invites/" + x.code] = null; n.inv++; });
    const [hwl, hwg, stS, rep, alb, stp, tasks] = await Promise.all([get(`hwl/${uid}`), get(`${T}/hwg`), get(`${T}/story/s`), get(`strep/${uid}`), get("album/" + sid), get("stp/" + sid), get(`${T}/tasks`)]);
    const ids = new Set(); Object.values(hwl || {}).forEach(g => Object.keys(g || {}).forEach(id => ids.add(id)));
    await Promise.all([...ids].map(async id => { const [own, r] = await Promise.all([get(`hw/${id}/owner`), get(`hwres/${id}/${sid}`)]);
      if (own !== uid) return; upd[`hwres/${id}/${sid}`] = null; upd[`hwans/${id}/${sid}`] = null; upd[`hwsug/${id}/${sid}`] = null; if (r) n.hw++; }));
    Object.entries(hwg || {}).forEach(([id, o]) => { if (o && o[sid] != null) { upd[`${T}/hwg/${id}/${sid}`] = null; n.grades++; } });
    const grps = new Set(V.groups().map(g => g.id)); if (s.grp) grps.add(s.grp);
    Object.values(stS || {}).forEach(x => Object.keys((x && x.groups) || {}).forEach(g => grps.add(g)));
    Object.keys(stS || {}).forEach(st => grps.forEach(g => { upd[`storyrk/${uid}/${st}/${g}/${sid}`] = null; }));
    n.story = Object.keys(stp || {}).length;
    Object.entries(rep || {}).forEach(([id, r]) => { if (r && r.sid === sid) { upd[`strep/${uid}/${id}`] = null; n.rep++; } });
    Object.values(alb || {}).forEach(b => n.cromos += Object.keys((b && b.c) || {}).length);
    const au = Object.keys(s.au || {}), codes = Object.keys(tasks || {});
    for (const a of au) { upd["uidmap/" + a] = null; n.acc++;
      for (const c of codes) { upd[`pub/res/${c}/${a}`] = null; } }
    if (au.length && codes.length) { const rs = await Promise.all(codes.flatMap(c => au.map(a => get(`pub/res/${c}/${a}`)))); n.links = rs.filter(Boolean).length; }
    return { s, upd, n, fails };
  }
  async function deleteStudent(sid) {
    const s0 = TS.students[sid]; if (!s0) return;
    let P = null; try { P = await deletePlan(sid); } catch (e) { console.error(e); P = { fails: ["students/" + sid] }; }
    if (P && P.fails && P.fails.length) return openModal(`<h2>🗑 ${esc(t("delTitle", { u: s0.u }))}</h2><p class="lbbad" style="font-size:var(--tx)">⚠ ${esc(t("delReadFail"))}</p><div class="mbtns"><button class="btn small acc" data-close>${esc(t("ok"))}</button></div>`);
    if (!P) return;
    const { n } = P, li = (ico, k, p) => `<li>${ico} ${esc(t(k, p))}</li>`;
    const what = [li("👤", "delWhatProfile", { u: s0.u }), n.real ? li("🪪", "delWhatReal") : "", li("📝", "delWhatHw", { n: n.hw }), n.grades ? li("✏", "delWhatGrades", { n: n.grades }) : "",
      li("🗺", "delWhatStory", { n: n.story }), n.rep ? li("📤", "delWhatRep", { n: n.rep }) : "", li("🃏", "delWhatAlbum", { n: n.cromos }), n.inv ? li("🔑", "delWhatInv", { n: n.inv }) : "",
      n.links ? li("🔗", "delWhatLinks", { n: n.links }) : "", li("🔐", "delWhatAcc")].join("");
    const a = await openModal(`<h2>🗑 ${esc(t("delTitle", { u: s0.u }))}</h2><p>${esc(t("delIntro"))}</p><ul class="delwhat">${what}</ul>
      <p class="muted" style="font-size:var(--t14)">${esc(t("delKeep"))}</p><p class="lbbad" style="font-size:var(--tx)">⚠ ${esc(t("delNoUndo"))}</p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button>${s0.blk ? "" : `<button class="btn small" data-a="blk">⛔ ${esc(t("stuBlock"))}</button>`}<button class="btn small bad" data-a="del" id="delGo">🗑 ${esc(t("delAll"))}</button></div>`,
      { onOpen: (m, done) => m.querySelectorAll("[data-a]").forEach(b => b.onclick = () => done(b.dataset.a)) });
    if (a === "blk") return toggleBlock(sid);
    if (a !== "del") return;
    try { await B.update("", P.upd); toast(n.acc ? t("stuDeletedAcc", { u: s0.u }) : t("stuDeleted", { u: s0.u })); }        // 14.0 (AUD-013): texto honesto
    catch (e) { console.error(e); toast(t("delFail"), true); }
  }

  /* ======================= ALUMNO: alta, entrada y Mi perfil ======================= */
  const AL = { step: "code", code: "", inv: null, u: "", pw: "", av: "", tab: "normal", busy: false };
  const MEP = { sid: "", s: null, off: null, gone: false, tab: "normal" };
  const setM = (id, k, cls, p) => { const e = $(id); if (!e) return; e.className = "msg " + (cls || ""); e.textContent = k ? t(k, p) : ""; };
  const errKey = e => { const c = (e && e.code) || ""; return c.includes("network") ? "accNet" : c.includes("too-many") ? "accTooMany" : c.includes("weak-password") ? "accPwShort" : ""; };

  /* --- entrar con usuario y contraseña --- */
  function openLogin() { show("sAcc"); setM("aMsg"); $("aUser").value = ""; $("aPw").value = ""; $("aUser").focus(); }
  async function doLogin() {
    const u = $("aUser").value.trim(), pw = $("aPw").value;
    if (!u || !pw) return setM("aMsg", "accFill", "bad");
    if (me() && me().teacher) return setM("aMsg", "accTeacherOn", "bad");
    $("aGo").disabled = true; setM("aMsg", "loading", "");
    try {
      const rec = uValid(u) ? await B.get("usernames/" + uKey(u)) : null;
      if (!rec || !rec.sid) { setM("aMsg", "accBadLogin", "bad"); return; }
      await B.accSignIn(mailOf(rec.sid, rec.v || 1), pw);            // onAuth abre Mi perfil
    } catch (e) { console.error(e); setM("aMsg", errKey(e) || "accBadLogin", "bad"); }
    finally { $("aGo").disabled = false; }
  }

  /* --- crear la cuenta con un código de alta (o nueva contraseña con un código de recuperación) --- */
  function openAlta(code) {
    Object.assign(AL, { step: "code", code: cleanCode(code || ""), inv: null, u: "", pw: "", av: "", busy: false });
    show("sAlta"); renderAlta();
    if (AL.code.length === 6) checkCode();
    else setTimeout(() => { const i = $("alCode"); if (i) i.focus(); }, 0);
  }
  function renderAlta() {
    const el = $("alBox"); if (!el) return;
    const rec = AL.inv && AL.inv.sid;
    if (AL.step === "code") el.innerHTML = `<p style="font-size:var(--tx);margin-top:0">${esc(t("altaCodeHelp"))}</p>
      <input class="field w" id="alCode" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(AL.code)}" placeholder="ABC234" style="font-size:var(--t28);text-align:center;letter-spacing:6px;text-transform:uppercase">
      <button class="btn acc" id="alNext1" style="width:100%;margin-top:10px">${esc(t("next"))} ➜</button><p class="msg" id="alMsg"></p>`;
    else if (AL.step === "user") el.innerHTML = `${AL.inv.gname ? `<p class="muted" style="font-size:var(--tx);margin:0 0 6px">${esc(t("group"))}: <b>${esc(AL.inv.gname)}</b></p>` : ""}
      ${rec ? `<p style="font-size:var(--t18);margin:0 0 6px">${esc(t("altaRecFor"))}</p><div class="bigname">👤 ${esc(AL.inv.u || "")}</div>`
        : `<label class="lbl">${esc(t("accUser"))}</label><input class="field w" id="alU" maxlength="16" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(AL.u)}" style="font-size:var(--t24);text-align:center">
           <p class="muted" style="font-size:var(--t13);margin:4px 0 0">${esc(t("accUserRules"))}</p>`}
      <label class="lbl">${esc(t(rec ? "accNewPw" : "accPw"))}</label><div class="pwrow"><input class="field w" id="alPw" type="password" maxlength="64" autocomplete="new-password" value="${esc(AL.pw)}" style="font-size:var(--t24);text-align:center"><button class="btn icon" data-eye="alPw" type="button">👁</button></div>
      <p class="muted" style="font-size:var(--t13);margin:4px 0 0">${esc(t("accPwRules"))}</p>
      <button class="btn acc" id="alNext2" style="width:100%;margin-top:12px">${esc(t(rec ? "save" : "next"))} ➜</button><p class="msg" id="alMsg"></p>`;
    else if (AL.step === "av") el.innerHTML = `<div class="bigname">👤 ${esc(AL.u)}</div><p style="font-size:var(--tx);margin:6px 0">${esc(t("altaAvHelp"))}</p>
      <div class="subtabs" style="justify-content:center"><button class="tab${AL.tab === "normal" ? " on" : ""}" data-altab="normal">${esc(t("avNormal"))}</button><button class="tab${AL.tab === "people" ? " on" : ""}" data-altab="people">${esc(t("avPeople"))}</button><button class="tab${AL.tab === "flags" ? " on" : ""}" data-altab="flags">${esc(t("avFlags"))}</button></div>
      <div class="avgrid" id="alAv">${avButtons(AL.tab, AL.av)}</div>
      <button class="btn acc" id="alCreate" style="width:100%;margin-top:12px" ${AL.av ? "" : "disabled"}>${esc(t("altaCreate"))}</button><p class="msg" id="alMsg"></p>`;
  }
  const avButtons = (tab, cur) => (V.AVS[tab] || []).map(a => `<button data-av="${a.id}" class="${a.id === cur ? "on" : ""}" title="${esc(V.avLabel(a))}" aria-label="${esc(V.avLabel(a))}">${V.avImg(a.id)}</button>`).join("");
  async function checkCode() {
    const i = $("alCode"); if (i) AL.code = cleanCode(i.value);
    if (AL.code.length !== 6) return setM("alMsg", "altaCodeBad", "bad");
    if (me() && me().teacher) return setM("alMsg", "accTeacherOn", "bad");
    setM("alMsg", "loading", "");
    try {
      if (!me()) await B.studentLogin();
      const inv = await B.get("invites/" + AL.code);
      if (!inv || !inv.t) return setM("alMsg", "altaCodeNone", "bad");
      if (inv.exp < B.now()) return setM("alMsg", "altaCodeExp", "bad");
      AL.inv = inv; AL.step = "user"; renderAlta(); const f = $(inv.sid ? "alPw" : "alU"); if (f) f.focus();
    } catch (e) { console.error(e); setM("alMsg", errKey(e) || "joinFail", "bad"); }
  }
  async function stepUser() {
    const rec = AL.inv && AL.inv.sid;
    if (!rec) AL.u = ($("alU").value || "").trim();
    AL.pw = $("alPw").value;
    if (!rec) {
      if (!uValid(AL.u)) return setM("alMsg", "accUserBad", "bad");
      if (banIn(AL.inv.ban, AL.u)) return setM("alMsg", "accUserBanned", "bad");
    }
    if (AL.pw.length < 6) return setM("alMsg", "accPwShort", "bad");
    if (rec) return createAccount();
    setM("alMsg", "loading", "");
    try { const cur = await B.get("usernames/" + uKey(AL.u)); if (cur) return setM("alMsg", "accUserTaken", "bad"); }
    catch (e) { console.error(e); return setM("alMsg", errKey(e) || "joinFail", "bad"); }
    AL.step = "av"; renderAlta();
  }
  async function createAccount() {
    if (AL.busy) return;
    const inv = AL.inv, rec = !!inv.sid, code = AL.code;
    const sid = rec ? inv.sid : newSid(), v = rec ? inv.v : 1, key = uKey(rec ? inv.u : AL.u);
    AL.busy = true; const btn = $("alCreate") || $("alNext2"); if (btn) btn.disabled = true; setM("alMsg", "loading", "");
    let created = false;
    try {
      if (!rec) { const cur = await B.get("usernames/" + key); if (cur) throw { code: "taken" }; }
      await B.accCreate(mailOf(sid, v), AL.pw); created = true;
      const auid = me().uid, now = B.now(), upd = {};
      upd["invites/" + code] = null;
      upd["uidmap/" + auid] = { sid, t: inv.t, v, inv: code };
      if (rec) { upd["students/" + sid + "/v"] = v; upd["usernames/" + key + "/v"] = v; upd[`students/${sid}/au/${auid}`] = true; }        // 13.0: au = cuentas del alumno (para borrarlas con él)
      else {
        upd["students/" + sid] = { t: inv.t, u: AL.u, av: AL.av, grp: inv.grp || "", v: 1, at: now, last: now, au: { [auid]: true }, ...(inv.gname ? { gname: inv.gname } : {}) };
        upd["usernames/" + key] = { sid, v: 1 };
      }
      await B.update("", upd);
      AL.busy = false; AL.pw = "";
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
      toast(t(rec ? "altaPwDone" : "altaDone"));
      openMe();
    } catch (e) {
      console.error(e); AL.busy = false;
      let left = false; if (created) { try { await B.accDelete(); } catch (x) { console.error(x); left = true; } try { await B.logout(); } catch (x) {} }        // 14.0 (AUD-013): sin tragarse el error
      const k = e && e.code === "taken" ? "accUserTaken" : e && String(e.code || "").includes("email-already-in-use") ? "altaCodeNone" : errKey(e) || "altaFail";
      if (k === "accUserTaken") { AL.step = "user"; renderAlta(); }
      setM("alMsg", k, "bad"); if (left) { const el = $("alMsg"); if (el) el.textContent += " " + t("altaAccLeft"); } const b = $("alCreate") || $("alNext2"); if (b) b.disabled = false;
    }
  }
  document.addEventListener("click", e => {
    if (!e.target.closest("#sAlta")) return;
    if (e.target.closest("#alNext1")) return checkCode();
    if (e.target.closest("#alNext2")) return stepUser();
    if (e.target.closest("#alCreate")) return createAccount();
    const tb = e.target.closest("[data-altab]"); if (tb) { AL.tab = tb.dataset.altab; return renderAlta(); }
    const a = e.target.closest("#alAv [data-av]"); if (a) { AL.av = a.dataset.av; $("alAv").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === a)); $("alCreate").disabled = false; return; }
    if (e.target.closest("#alBack")) { if (AL.step === "av") { AL.step = "user"; return renderAlta(); } if (AL.step === "user") { AL.step = "code"; return renderAlta(); }
      try { history.replaceState(null, "", location.pathname); } catch (x) {} return homeOrMe(); }
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    if (e.target.id === "alCode") checkCode(); else if (e.target.id === "alU") { const p = $("alPw"); if (p) p.focus(); } else if (e.target.id === "alPw") stepUser();
    else if (e.target.id === "aUser") $("aPw").focus(); else if (e.target.id === "aPw") doLogin();
  });
  document.addEventListener("input", e => { if (e.target.id === "alCode") { const p = e.target.selectionStart; e.target.value = e.target.value.toUpperCase(); try { e.target.setSelectionRange(p, p); } catch (x) {} } });
  document.addEventListener("click", e => { const b = e.target.closest("[data-eye]"); if (!b) return; const i = $(b.dataset.eye); if (i) i.type = i.type === "password" ? "text" : "password"; });

  /* --- Mi perfil --- */
  function stopMe() { if (MEP.off) { try { MEP.off(); } catch (e) {} MEP.off = null; } }
  async function openMe() {
    stopMe(); Object.assign(MEP, { sid: "", s: null, gone: false }); show("sMe"); renderMe();
    const denied = e => /permission/i.test(String((e && (e.code || e.message)) || e));
    try {
      const map = await B.get("uidmap/" + me().uid);
      if (!map || !map.sid) { MEP.gone = true; renderMe(); return cleanGone(null); }
      MEP.sid = map.sid;
      let s0 = null; try { s0 = await B.get("students/" + map.sid); } catch (e) { if (!denied(e)) throw e; }
      if (!s0 || (s0.v || 1) !== (map.v || 1)) { MEP.gone = true; renderMe(); return cleanGone(map); }      // 13.0: alumno borrado o cuenta antigua
      MEP.off = B.on("students/" + map.sid, s => { MEP.s = s; MEP.gone = !s || (s.v || 1) !== (map.v || 1); renderMe(); if (MEP.gone) cleanGone(map); },
        e => { if (denied(e)) { MEP.gone = true; renderMe(); cleanGone(map); } });
      Promise.resolve(B.update("students/" + map.sid, { last: B.now() })).catch(() => {});
    } catch (e) { console.error(e); MEP.gone = true; renderMe(); }
  }
  /* 13.0: si el profesor ha borrado al alumno (o la cuenta es de una contraseña antigua), esta cuenta de acceso ya no sirve:
     se borra su enlace (uidmap) y la propia cuenta de Firebase Auth (lo único que el profesor no puede borrar sin servidor). */
  let cleaning = false;
  async function cleanGone(map) {
    if (cleaning || !me() || !me().stu) return; cleaning = true;
    try { if (map) await B.remove("uidmap/" + me().uid); } catch (e) { console.error(e); }
    sessionStorage.setItem("vdmGone", "1");
    try { await B.accDelete(); } catch (e) { console.warn("no se pudo borrar la cuenta de acceso", e); sessionStorage.setItem("vdmGone", "fail"); }       // 14.0 (AUD-013): si falla, se dice (se reintenta al volver a entrar)
    try { await B.logout(); } catch (e) { console.error(e); }
    cleaning = false;
  }
  /* v0.46-b5: 💬 lo que el profe le ha escrito sobre sus respuestas (students/{sid}/gc; lo escribe js/informe.js). Los nuevos se cuentan en este navegador */
  function gcHTML(s) {
    const L = Object.values(s.gc || {}).filter(c => c && c.t).sort((a, b) => (b.at || 0) - (a.at || 0)); if (!L.length || !window.INF) return ""; const v = V.LSget("vdmGcVis", 0), n = MEP.gcAb ? 0 : L.filter(c => (c.at || 0) > v).length;
    return `<details class="mesec megc" id="meGc"${MEP.gcAb ? " open" : ""}><summary>💬 ${esc(t("cmTit"))} (${L.length})${n ? ` <span class="chip">${esc(t(n === 1 ? "cmNuevo" : "cmNuevos", { n }))}</span>` : ""}</summary>${window.INF.comentarios(L)}</details>`;
  }
  function renderMe() {
    const el = $("meBox"); if (!el || !$("sMe").classList.contains("on")) return;
    const s = MEP.s;
    if (MEP.gone) { el.innerHTML = `<p class="lbbad" style="font-size:var(--t18)">${esc(t("meGone"))}</p><button class="btn acc" id="meOut">${esc(t("logout"))}</button>`; return; }
    if (!s) { el.innerHTML = `<p class="muted">${esc(t("loading"))}</p>`; return; }
    if (s.blk) { el.innerHTML = `${V.avImg(s.av, "bigav")}<h1 style="margin:10px 0 2px">${esc(s.u)}</h1><p class="lbbad" style="font-size:var(--t18)">⛔ ${esc(t("meBlocked"))}</p><button class="btn" id="meOut">${esc(t("logout"))}</button>`;
      if (window.SSTORY) SSTORY.stuOff(); return; }
    el.innerHTML = `${V.avImg(s.av, "bigav")}<h1 style="margin:10px 0 2px;overflow-wrap:anywhere">${esc(s.u)}</h1>
      ${s.gname ? `<p class="muted" style="margin:0 0 10px;font-size:var(--tx)">${esc(t("group"))}: ${esc(s.gname)}</p>` : ""}
      ${window.VDMpwa && VDMpwa.can() ? `<div class="row c"><button class="btn small" id="mePwa">${esc(t("pwaInstall"))}</button></div>` : ""}
      <div class="row c"><button class="btn small" id="meNick" ${s.nickLock ? "disabled" : ""}>🏷 ${esc(t("meNick"))}: <b>${esc(s.nick || s.u)}</b>${s.nickLock ? " 🔒" : ""}</button></div>
      <div class="row c"><button class="btn acc" id="meJoin">🎮 ${esc(t("meJoin"))}</button></div>
      <div class="row c"><button class="btn small" id="meAv">${esc(t("lbChangeAv"))}</button><button class="btn small" id="meOut">${esc(t("logout"))}</button></div>
      ${gcHTML(s)}
      <div class="mesec"><h3>📝 ${esc(t("meHw"))}</h3><div id="meHwList"><p class="muted">${esc(t("loading"))}</p></div></div>
      <div class="mesec"><h3>🗺 ${esc(t("stTitle"))}</h3><div id="meStList"><p class="muted">${esc(t("loading"))}</p></div></div>
      <div class="mesec"><button class="btn" id="meJugBtn" style="width:100%">🏃 ${esc(t("arMioB"))}</button></div><div class="mesec"><button class="btn" id="meAlbBtn" style="width:100%">🃏 ${esc(t("albTitle"))}</button></div>
      <p class="muted" style="font-size:var(--t14);margin:14px 0 0">👁 ${esc(t("meWatch"))}</p>`;
    const gc = $("meGc"); if (gc) gc.ontoggle = () => { MEP.gcAb = gc.open; if (gc.open) { V.LSset("vdmGcVis", Math.max(...Object.values(s.gc).map(c => (c && c.at) || 0))); const n = gc.querySelector(".chip"); if (n) n.remove(); } };
    if (window.HW) HW.meRender(MEP.sid, s);
    if (window.SSTORY) SSTORY.meRender(MEP.sid, s);         // 12C: historias del grupo
  }
  /* 12F: apodo libre (con filtro); el profe puede fijarlo o borrarlo */
  async function changeNick() {
    const s = MEP.s; if (!s || s.nickLock) return;
    let ban = []; try { ban = Object.values(await B.get("nban/" + s.t) || {}); } catch (e) {}
    const r = await openModal(`<h2>🏷 ${esc(t("meNick"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("meNickH"))}</p>
      <input class="field w" id="nkN" maxlength="16" value="${esc(s.nick || s.u)}"><p id="nkErr" class="err"></p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="nkOk">${esc(t("save"))}</button></div>`,
      { onOpen: (m, done) => { const i = m.querySelector("#nkN"), go = () => { const v = i.value.trim().replace(/\s+/g, " "), n = V.letters(v);
          if (!/^[\p{L}\p{N} _-]{3,16}$/u.test(v)) return m.querySelector("#nkErr").textContent = t("meNickBad");
          if (VDNick.hit(v, ban)) return m.querySelector("#nkErr").textContent = t("meNickBan");               // 13.0: misma red que las reglas + filtro ampliado
          done({ v }); }; i.focus(); i.select(); m.querySelector("#nkOk").onclick = go; i.onkeydown = e => { if (e.key === "Enter") go(); }; } });
    if (!r) return;
    try { await B.update("students/" + MEP.sid, { nick: r.v === s.u ? null : r.v }); toast(t("savedOk")); } catch (e) { console.error(e); toast(t("saveError"), true); }
  }
  async function changeAv() {
    const s = MEP.s; if (!s) return;
    let tab = String(s.av || "").startsWith("f-") ? "flags" : /^p\d\d$/.test(s.av || "") ? "people" : "normal";
    const r = await openModal(`<h2>${esc(t("lbChangeAv"))}</h2><div class="subtabs" style="justify-content:center"><button class="tab" data-mt="normal">${esc(t("avNormal"))}</button><button class="tab" data-mt="people">${esc(t("avPeople"))}</button><button class="tab" data-mt="flags">${esc(t("avFlags"))}</button></div><div class="avgrid" id="mAv"></div>`,
      { wide: true, onOpen: (m, done) => { const draw = () => { m.querySelectorAll("[data-mt]").forEach(b => b.classList.toggle("on", b.dataset.mt === tab)); m.querySelector("#mAv").innerHTML = avButtons(tab, s.av); };
        m.querySelectorAll("[data-mt]").forEach(b => b.onclick = () => { tab = b.dataset.mt; draw(); });
        m.querySelector("#mAv").onclick = e => { const b = e.target.closest("[data-av]"); if (b) done(b.dataset.av); }; draw(); } });
    if (r && r !== s.av) { try { await B.update("students/" + MEP.sid, { av: r }); } catch (e) { console.error(e); toast(t("saveError"), true); } }
  }
  document.addEventListener("click", async e => {
    if (!e.target.closest("#sMe")) return;
    if (e.target.closest("#meOut")) { stopMe(); await B.logout(); return; }
    if (e.target.closest("#meAv")) return changeAv();
    if (e.target.closest("#meNick")) return changeNick();
    if (e.target.closest("#mePwa")) return VDMpwa.install();
    if (e.target.closest("#meJoin")) { show("sJoin"); if (MEP.s) $("jName").value = String(MEP.s.u || "").slice(0, 16); $("jPin").focus(); }
  });
  function homeOrMe() { if (me() && me().stu) openMe(); else show("sHome"); }
  function stuOff() { stopMe(); Object.assign(MEP, { sid: "", s: null, gone: false }); if (window.HW) HW.stuOff(); if (window.SSTORY) SSTORY.stuOff(); }
  function relang() { if ($("sAlta").classList.contains("on")) { const keep = { code: ($("alCode") || {}).value, u: ($("alU") || {}).value, pw: ($("alPw") || {}).value };
      if (keep.code != null) AL.code = keep.code; if (keep.u != null) AL.u = keep.u; if (keep.pw != null) AL.pw = keep.pw; renderAlta(); }
    renderMe(); render(); }

  return { teacherOn, teacherOff, render, openLogin, doLogin, openAlta, openMe, homeOrMe, stuOff, relang, _deletePlan: deletePlan, busy: () => AL.busy, myProfile: () => MEP.s, mySid: () => MEP.sid, list: () => TS.students, roster: () => TS.roster || {}, realName, editRealName, clearNick, toggleNickLock, toggleBlock, changeGroup,
    _test: { uKey, uValid, cleanCode, mailOf } };
};
