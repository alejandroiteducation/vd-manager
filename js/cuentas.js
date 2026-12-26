/* VD Manager · Cuentas de profesor (Fase 16A, v0.41-b1). index.html lo arranca con VDCuentas(VDM, {enter, clear}) → window.CU.

   Datos (raíz de la base; manda database.rules.json, no los botones):
     admins/{uid} = true                       se pone a mano en Firebase; nadie la escribe desde la app
     profs/{uid}  = {st:"ok"|"off"|"no", name, mail, centro?, at, by?, inv?}
     profreq/{uid}= {name, mail, centro?, msg?, at}
     tinv/{código de 20} = {exp, mail?, nota?, at, used?}

   PUERTA. onAuth entrega las cuentas de profesor como «candidato» (u.cand: true, u.anon: true): la app no carga nada suyo hasta que profs/{uid}/st = "ok".
     Entonces enter(usuario con anon:false, teacher:true) abre el panel. La ficha se sigue escuchando: si el administrador la retira, clear() cierra la app
     al momento. Sin respuesta (sin internet, permiso denegado, reglas antiguas) → «No se puede comprobar tu cuenta» + Reintentar; NUNCA «sin acceso».
   Los alumnos (PIN o …@alumnos.vd-manager.app) no pasan por aquí.
   ADMINISTRADOR = admins/{uid} y haber entrado con Google (con contraseña, la misma cuenta es solo profesor). */
window.VDCuentas = function (V, X) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, show, copyText } = V;
  const WAIT = window.VDM_GATE_MS || 12000, DAY = 86400000, CH = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const G = { u: null, seq: 0, offs: [], view: "", in: false, prof: undefined, req: undefined, tm: null, quiet: false, inv: "", err: "", busy: false, draft: null };
  const A = { on: false, offs: [], profs: {}, req: {}, inv: {}, tab: "profs", ready: false };
  const ss = { get: k => { try { return sessionStorage.getItem(k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch (e) {} } };
  const code20 = () => { let c = ""; while (c.length < 20) for (const x of crypto.getRandomValues(new Uint8Array(32))) if (x < CH.length * 4 && c.length < 20) c += CH[x % CH.length]; return c; };
  const site = () => location.origin + location.pathname;
  const fmtD = ms => ms ? new Date(ms).toLocaleString(V.lang() === "et" ? "et-EE" : V.lang() === "en" ? "en-GB" : "es-ES", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
  const okMail = m => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m) && m.length <= 120;
  const isStuMail = m => /@alumnos\.vd-manager\.app$/i.test(m);
  const denied = e => /permission[-_ ]?denied/i.test(String((e && (e.code || "")) + " " + ((e && e.message) || "")));
  const offs = L => { L.forEach(f => { try { f && f(); } catch (e) {} }); L.length = 0; };
  const authErr = e => { const c = String((e && e.code) || ""); return c.includes("network") ? "accNet" : c.includes("too-many") ? "accTooMany" : c.includes("email-already-in-use") ? "cuMailUsed" : c.includes("weak-password") || c.includes("password-does-not-meet") ? "cuPwShort"
    : c.includes("invalid-email") ? "cuMailBad" : /invalid-credential|wrong-password|user-not-found|invalid-login/.test(c) ? "cuBadLogin" : c.includes("user-disabled") ? "cuDisabled" : ""; };
  const msg = (el, k, cls, p) => { if (!el) return; el.className = "msg " + (cls || ""); el.textContent = k ? (p === false ? k : t(k, p)) : ""; };
  const fail = (el, e, k) => { console.error(e); const a = authErr(e); a ? msg(el, a, "bad") : msg(el, t(k || "cuFail") + " " + ((e && (e.code || e.message)) || ""), "bad", false); };

  /* ======================= PUERTA ======================= */
  function stop() { if (window.BIB) BIB.off(); if (window.SUG) SUG.off(); if (window.COM) COM.off(); G.seq++; clearTimeout(G.tm); offs(G.offs); adminOff(); G.in = false; G.u = null; G.prof = G.req = undefined; G.view = ""; G.busy = false; }
  /* quiet = ha llegado con un enlace de sala (?pin=): si no es profesor aceptado, se queda en la pantalla del alumno */
  async function check(u, o = {}) {
    stop(); const s = G.seq; G.u = u; G.quiet = !!o.quiet; G.inv = ss.get("vdmProfe"); if (!G.quiet) view("load");
    G.tm = setTimeout(() => { if (s === G.seq && !G.in && G.prof === undefined) bad("timeout"); }, WAIT);
    let info; try { info = await B.accInfo(); } catch (e) { if (s === G.seq) bad(e); return; }
    if (s !== G.seq) return; if (info) Object.assign(G.u, info);
    G.offs.push(B.on("profs/" + u.uid, v => { if (s === G.seq) onProf(v); }, e => { if (s === G.seq) { G.prof = undefined; bad(e); } }));
  }
  function bad(e) {
    if (e !== "timeout") console.error(e); clearTimeout(G.tm); G.err = e === "timeout" ? "" : String((e && (e.code || e.message)) || "");
    if (G.in) return;                                              // ya dentro: un fallo de red no echa a nadie
    if (!G.quiet) view("err");
  }
  function onProf(v) {
    const was = G.in; G.prof = v || null; clearTimeout(G.tm);
    if (v && v.st === "ok") { if (was) return adminDraw(); return enter(v); }
    if (was) { G.in = false; adminOff(); X.clear(); G.quiet = false; }                 // retirado mientras la usaba
    if (G.quiet) return;
    if (v) return view("no");
    gate();
  }
  function enter(p) {
    const u = G.u; G.in = true; view("");
    if (ss.get("vdmProfe")) { ss.set("vdmProfe", ""); if (!G.redeemed) toast(t("cuInvHave")); G.inv = ""; } G.redeemed = false;
    try { if (/[?&](profe|copia)=/.test(location.search)) history.replaceState(null, "", location.pathname); } catch (e) {}
    X.enter({ ...u, name: u.name || p.name || (u.mail || "").split("@")[0], anon: false, teacher: true, cand: false });
    if (window.OFF && OFF.on()) return;                                              // 16D: trabajando con una copia, sin internet: nada de administración, biblioteca ni avisos
    const s = G.seq; if (u.prov === "google.com") G.offs.push(B.on("admins/" + u.uid, x => { if (s === G.seq) x === true ? adminOn() : adminOff(); }, () => {}));
    setTimeout(() => { if (s === G.seq) { hint(); if (window.CP) CP.entered(); if (window.BIB) BIB.on(); if (window.SUG) SUG.on(); if (window.COM) COM.on(); if (window.OFF) OFF.entrar(); } }, 0);
  }
  /* cuenta sin ficha: confirmar correo → canjear invitación → pedir acceso / en espera */
  function gate() {
    const u = G.u; if (!u) return;
    if (!u.verified && u.prov !== "google.com") return view("mail");
    if (G.inv) return redeem();
    if (G.reqOn === G.seq) return view(G.req ? "wait" : "ask");
    const s = G.reqOn = G.seq; view("load");
    G.offs.push(B.on("profreq/" + u.uid, v => { if (s !== G.seq || G.in) return; G.req = v || null; if (!G.prof && !G.quiet && !G.inv) view(G.req ? "wait" : "ask"); }, e => { if (s === G.seq) { G.reqOn = 0; bad(e); } }));
  }
  async function redeem() {
    const s = G.seq, u = G.u, c = G.inv; if (G.busy) return; G.busy = true; view("load");
    const end = k => { G.busy = false; if (s !== G.seq) return; ss.set("vdmProfe", ""); G.inv = ""; G.note = k; try { history.replaceState(null, "", location.pathname); } catch (e) {} gate(); };
    try {
      if (!/^[A-Za-z0-9]{20}$/.test(c)) return end("cuInvBad");
      await B.accFresh(); const exp = await B.get(`tinv/${c}/exp`); if (s !== G.seq) return;
      if (!exp) return end("cuInvBad"); if (exp <= B.now()) return end("cuInvOld");
      const req = await B.get("profreq/" + u.uid); if (s !== G.seq) return;
      const upd = { [`profs/${u.uid}`]: { st: "ok", name: nameOf(u), mail: u.mail, at: B.now(), inv: c }, [`tinv/${c}/used`]: u.uid }; if (req) upd[`profreq/${u.uid}`] = null;
      G.redeemed = true; await B.update("", upd);                      // las dos cosas a la vez, o ninguna (§10.4)
      G.busy = false; if (s === G.seq) toast(t("cuInvOk"));
    } catch (e) { G.redeemed = false; if (s !== G.seq) return; if (denied(e)) { console.warn(e); return end("cuInvNo"); } G.busy = false; bad(e); }
  }
  const nameOf = u => (u.name || (u.mail || "").split("@")[0] || "—").slice(0, 60);

  /* --- pantallas --- */
  function view(k) {
    G.view = k; const el = $("cuBox"); if (!el) return; if (!k) { el.innerHTML = ""; return; }
    const u = G.u || {}, out = `<button class="btn small" id="cuOut">${esc(t("logout"))}</button>`, who = u.mail ? `<p class="muted cuwho">${esc(u.mail)}</p>` : "", note = G.note && (k === "ask" || k === "wait") ? `<p class="cunote" id="cuNote" role="alert">⚠ ${esc(t(G.note, { mail: u.mail || "" }))}</p>` : "";
    const d = G.draft || {};
    el.innerHTML = k === "load" ? `<p class="cubig" aria-hidden="true">⏳</p><h2>${esc(t("cuLoad"))}</h2>`
      : k === "err" ? `<p class="cubig" aria-hidden="true">📡</p><h2>${esc(t("cuErrT"))}</h2><p>${esc(t("cuErr"))}</p>${G.err ? `<p class="muted cucode">${esc(G.err)}</p>` : ""}<div class="row c"><button class="btn acc" id="cuRetry">🔄 ${esc(t("offRetryB"))}</button>${out}</div><div class="ofbox" id="ofGate"></div>`
      : k === "no" ? `<p class="cubig" aria-hidden="true">🚫</p><h2>${esc(t("cuNoT"))}</h2>${who}<p>${esc(t("cuNo"))}</p><div class="row c">${out}</div>`
      : k === "mail" ? `<p class="cubig" aria-hidden="true">✉️</p><h2>${esc(t("cuMailT"))}</h2><p>${esc(t("cuMail", { mail: u.mail || "" }))}</p><div class="row c"><button class="btn acc" id="cuMailOk">✔ ${esc(t("cuMailDone"))}</button><button class="btn small" id="cuMailRe">${esc(t("cuMailAgain"))}</button>${out}</div><p class="msg" id="cuMsg"></p>`
      : k === "wait" ? `${note}<p class="cubig" aria-hidden="true">⏳</p><h2>${esc(t("cuWaitT"))}</h2>${who}<p>${esc(t("cuWait", { d: fmtD((G.req || {}).at) }))}</p><div class="row c"><button class="btn small" id="cuUndo">${esc(t("cuUndo"))}</button>${out}</div><p class="msg" id="cuMsg"></p>`
      : `${note}<h2>${esc(t("cuHi", { name: nameOf(u) }))}</h2><p>${esc(t("cuAskH"))}</p>${who}<div class="cuform"><label class="lbl" for="cuName">${esc(t("cuName"))}</label><input class="field w" id="cuName" maxlength="60" autocomplete="name" value="${esc(d.name ?? (u.name || ""))}">
        <label class="lbl" for="cuCentro">${esc(t("cuCentro"))}</label><input class="field w" id="cuCentro" maxlength="80" autocomplete="organization" value="${esc(d.centro || "")}"><label class="lbl" for="cuTxt">${esc(t("cuTxt"))}</label><textarea class="field w" id="cuTxt" maxlength="200" rows="3">${esc(d.msg || "")}</textarea></div>
        <div class="row c"><button class="btn acc" id="cuAsk">${esc(t("cuAsk"))}</button>${out}</div><p class="msg" id="cuMsg"></p>`;
    if (k === "err" && window.OFF) OFF.pinta();                                       // b1.1: sin conexión con el servidor, se puede abrir la copia
    if (!$("sGate").classList.contains("on")) show("sGate");
    const on = (id, f) => { if ($(id)) $(id).onclick = f; };
    on("cuOut", () => { G.note = ""; G.draft = null; ss.set("vdmProfe", ""); ss.set("vdmCopia", ""); B.logout(); });
    on("cuRetry", () => check(G.u, {})); on("cuAsk", ask); on("cuUndo", undo);
    on("cuMailOk", mailCheck); on("cuMailRe", async () => { try { await B.accVerify(V.lang(), back()); msg($("cuMsg"), "cuMailSent", "ok"); } catch (e) { fail($("cuMsg"), e); } });
    ["cuName", "cuCentro", "cuTxt"].forEach(id => { if ($(id)) $(id).oninput = () => { G.draft = { name: $("cuName").value, centro: $("cuCentro").value, msg: $("cuTxt").value }; }; });
  }
  const back = () => { const c = ss.get("vdmProfe"); return site() + (c ? "?profe=" + c : ""); };
  async function mailCheck(e) {
    const s = G.seq, quiet = !e || !e.type; if (G.view !== "mail") return;
    try { const u = await B.accFresh(true); if (s !== G.seq || G.view !== "mail") return; if (u) Object.assign(G.u, u);
      if (G.u.verified) gate(); else if (!quiet) msg($("cuMsg"), "cuMailNot", "bad"); } catch (x) { if (!quiet) fail($("cuMsg"), x); }
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && G.view === "mail") mailCheck(); });
  async function ask() {
    const u = G.u, name = $("cuName").value.trim().slice(0, 60), centro = $("cuCentro").value.trim().slice(0, 80), txt = $("cuTxt").value.trim().slice(0, 200), b = $("cuAsk");
    if (!name) { $("cuName").focus(); return msg($("cuMsg"), "cuNeedName", "bad"); }
    b.disabled = true;
    try { await B.accFresh(); await B.set("profreq/" + u.uid, { name, mail: u.mail, ...(centro ? { centro } : {}), ...(txt ? { msg: txt } : {}), at: B.now() }); G.note = ""; G.draft = null; }
    catch (e) { b.disabled = false; fail($("cuMsg"), e, "cuAskFail"); }
  }
  async function undo() { try { await B.set("profreq/" + G.u.uid, null); G.note = ""; } catch (e) { fail($("cuMsg"), e); } }

  /* ======================= ENTRAR CON CORREO Y CONTRASEÑA ======================= */
  const PW = { mode: "in" };
  function openPw(mode) { PW.mode = mode === "new" ? "new" : "in"; show("sProf"); drawPw(); }
  function drawPw() {
    const nw = PW.mode === "new", old = $("pfMail") ? $("pfMail").value : "";
    $("pfBox").innerHTML = `<div class="subtabs" style="justify-content:center"><button class="tab${nw ? "" : " on"}" data-pf="in">${esc(t("cuTabIn"))}</button><button class="tab${nw ? " on" : ""}" data-pf="new">${esc(t("cuTabNew"))}</button></div>
      <form id="pfForm"><label class="lbl" for="pfMail">${esc(t("cuMailL"))}</label><input class="field w" id="pfMail" type="email" maxlength="120" autocomplete="username" value="${esc(old)}">
      <label class="lbl" for="pfPw">${esc(t(nw ? "cuPwNew" : "cuPwL"))}</label><div class="pwrow"><input class="field w" id="pfPw" type="password" maxlength="64" autocomplete="${nw ? "new-password" : "current-password"}"><button class="btn icon" data-eye="pfPw" type="button" aria-label="${esc(t("cuEye"))}">👁</button></div>
      <button class="btn acc" id="pfGo" type="submit" style="width:100%;margin-top:12px">${esc(t(nw ? "cuCreate" : "cuEnter"))}</button></form><p class="msg" id="pfMsg"></p>
      ${nw ? `<p class="muted" style="font-size:var(--t14)">${esc(t("cuNewH"))}</p>` : `<button class="btn small" id="pfForgot">${esc(t("cuForgot"))}</button>`}
      <hr class="cuhr"><button class="btn" id="pfGoogle" style="width:100%">${esc(t("cuGoogle"))}</button>`;
    $("pfBox").querySelectorAll("[data-pf]").forEach(b => b.onclick = () => { PW.mode = b.dataset.pf; drawPw(); });
    $("pfForm").onsubmit = e => { e.preventDefault(); goPw(); };
    if ($("pfForgot")) $("pfForgot").onclick = forgot;
    $("pfGoogle").onclick = async () => { try { await B.teacherLogin(); } catch (e) { fail($("pfMsg"), e, "loginFail"); } };
    $("pfMail").focus();
  }
  async function goPw() {
    const m = $("pfMail").value.trim(), pw = $("pfPw").value, b = $("pfGo"), el = $("pfMsg"), nw = PW.mode === "new";
    if (!okMail(m) || isStuMail(m)) return msg(el, isStuMail(m) ? "cuMailStu" : "cuMailBad", "bad");
    if (!pw) return msg(el, "cuPwNeed", "bad"); if (nw && pw.length < 10) return msg(el, "cuPwShort", "bad");
    b.disabled = true; msg(el, "");
    try { if (nw) { await B.accCreate(m, pw); try { await B.accVerify(V.lang(), back()); } catch (e) { console.error(e); } } else await B.accSignIn(m, pw); }
    catch (e) { b.disabled = false; fail(el, e); }
  }
  async function forgot() {
    const m = $("pfMail").value.trim(), el = $("pfMsg"); if (!okMail(m) || isStuMail(m)) { $("pfMail").focus(); return msg(el, "cuForgotNeed", "bad"); }
    try { await B.accReset(m, V.lang()); } catch (e) { if (!/user-not-found/.test(String(e && e.code))) return fail(el, e); }
    msg(el, "cuForgotOk", "ok", { mail: m });                                         // no se dice si esa cuenta existe
  }

  /* ======================= AJUSTES → MI CUENTA ======================= */
  const legacy = () => !!(G.u && !G.u.mail);                                             // profesor del modo demo sin correo
  function renderAcc(el) {
    if (!el) return; const u = G.u; if (!u || !G.in) { el.innerHTML = ""; return; }
    const g = (u.provs || []).includes("google.com"), pw = (u.provs || []).includes("password");
    el.innerHTML = `<h2>👤 ${esc(t("cuAccT"))}</h2><p style="font-size:var(--tx)"><b>${esc((V.user || {}).name || "")}</b>${u.mail ? `<br><span class="muted">${esc(u.mail)}</span>` : ""}</p>
      <p>${esc(t("cuHow"))} ${g ? "✔ Google" : ""}${g && pw ? " · " : ""}${pw ? "✔ " + esc(t("cuPwWord")) : ""}${A.on ? ` · 🛡 ${esc(t("cuIsAdm"))}` : ""}</p>
      ${pw ? `<div class="row"><button class="btn" id="acPw">🔑 ${esc(t("cuPwChange"))}</button></div><p class="muted" style="font-size:var(--t14)">${esc(t("cuPwChangeH", { mail: u.mail || "" }))}</p>`
        : legacy() ? "" : `<div class="row"><button class="btn acc" id="acAdd">🔑 ${esc(t("cuPwAdd"))}</button></div><p class="muted" style="font-size:var(--t14)">${esc(t(A.on ? "cuPwAddAdm" : "cuPwAddH"))}</p>`}<p class="msg" id="acMsg"></p>`;
    if ($("acPw")) $("acPw").onclick = async () => { try { await B.accReset(u.mail, V.lang()); msg($("acMsg"), "cuForgotOk", "ok", { mail: u.mail }); } catch (e) { fail($("acMsg"), e); } };
    if ($("acAdd")) $("acAdd").onclick = addPw;
  }
  async function addPw() {
    const u = G.u; if (!u || !u.mail) return;
    const ok = await openModal(`<h2>🔑 ${esc(t("cuPwAdd"))}</h2><p>${esc(t("cuPwAddT", { mail: u.mail }))}</p><form id="apF"><input type="text" autocomplete="username" value="${esc(u.mail)}" hidden><label for="apPw">${esc(t("cuPwNew"))}</label><div class="pwrow"><input class="field w" id="apPw" type="password" maxlength="64" autocomplete="new-password"><button class="btn icon" data-eye="apPw" type="button" aria-label="${esc(t("cuEye"))}">👁</button></div>
      <p class="msg" id="apMsg"></p><div class="mbtns"><button class="btn small" type="button" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="apGo" type="submit">${esc(t("save"))}</button></div></form>`,
      { sticky: true, onOpen: (m, done) => { m.querySelector("#apF").onsubmit = async e => { e.preventDefault(); const pw = $("apPw").value, b = $("apGo"); if (pw.length < 10) return msg($("apMsg"), "cuPwShort", "bad"); b.disabled = true;
        try { await B.accLinkPw(pw); done(true); } catch (x) { b.disabled = false; fail($("apMsg"), x); } }; } });
    if (!ok) return; if (!(u.provs || []).includes("password")) u.provs = [...(u.provs || []), "password"]; hideHint(); toast(t("cuPwAdded")); renderAcc($("s_acc"));
  }
  /* recordatorio único a quien entra solo con Google (al administrador no: se le recomienda no ponerla) */
  const hintBox = () => $("accHint"); const hideHint = () => { const h = hintBox(); if (h) { h.style.display = "none"; h.innerHTML = ""; } };
  async function hint() {
    hideHint(); const u = G.u, s = G.seq; if (!u || !u.mail || (u.provs || []).includes("password")) return;
    try { if (await B.get("admins/" + u.uid)) return; const p = `teachers/${u.uid}/profile/pwHint`; if (await B.get(p) || s !== G.seq || !G.in) return;
      const h = hintBox(); h.innerHTML = `<span>🔑 ${esc(t("cuHint"))}</span> <button class="btn small acc" id="ahAdd">${esc(t("cuPwAdd"))}</button> <button class="btn small" id="ahNo">${esc(t("cuHintNo"))}</button>`; h.style.display = "";
      const seen = () => { hideHint(); B.set(p, true).catch(() => {}); };
      $("ahNo").onclick = seen; $("ahAdd").onclick = () => { seen(); addPw(); };
    } catch (e) { console.warn(e); }
  }

  /* ======================= 🛡 ADMINISTRACIÓN ======================= */
  function adminOn() {
    if (A.on) return; A.on = true; const w = k => [k, v => { A[k === "profreq" ? "req" : k === "tinv" ? "inv" : k] = v || {}; if (k === "profs") A.ready = true; X.nav(); adminDraw(); }, e => console.warn(k, e)];
    ["profs", "profreq", "tinv"].forEach(k => A.offs.push(B.on(...w(k)))); hideHint(); if (window.CP) CP.adminOn(); if (window.BIB) BIB.adminOn(); if (window.SUG) SUG.adminOn(); if (window.COM) COM.adminOn(); X.nav(); renderAcc($("s_acc"));
  }
  function adminOff() { offs(A.offs); const was = A.on; A.on = false; A.profs = {}; A.req = {}; A.inv = {}; A.ready = false; if (window.CP) CP.adminOff(); if (window.BIB) BIB.adminOff(); if (window.SUG) SUG.adminOff(); if (window.COM) COM.adminOff(); if (was) X.nav(true); }
  const reqs = () => A.on ? Object.keys(A.req).filter(k => !A.profs[k]).length : 0, pending = () => reqs() + (A.on && window.BIB ? BIB.pending() : 0) + (A.on && window.SUG ? SUG.pending() : 0) + (A.on && window.COM ? COM.pending() : 0);      // solicitudes + biblioteca (16B) + sugerencias (16C)
  const adminDraw = () => { if (A.on && V.MAIN() === "admin") render(); };
  const invState = x => x.used ? "used" : (x.exp || 0) <= B.now() ? "old" : "pend";
  const invLink = c => site() + "?profe=" + c;
  function render() {
    const el = $("pAdm"); if (!el || !A.on) return;
    const act = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : "";
    el.innerHTML = `<h2>🛡 ${esc(t("nv_admin"))}</h2><div class="subtabs"><button class="tab${A.tab === "profs" ? " on" : ""}" data-adt="profs">👥 ${esc(t("cuTeachers"))}${reqs() ? ` <span class="cubadge">${reqs()}</span>` : ""}</button><button class="tab${A.tab === "bib" ? " on" : ""}" data-adt="bib">📚 ${esc(t("bbTab"))}${window.BIB && BIB.pending() ? ` <span class="cubadge">${BIB.pending()}</span>` : ""}</button><button class="tab${A.tab === "sug" ? " on" : ""}" data-adt="sug">💡 ${esc(t("sgTab"))}${window.SUG && SUG.pending() ? ` <span class="cubadge">${SUG.pending()}</span>` : ""}</button><button class="tab${A.tab === "com" ? " on" : ""}" data-adt="com">🌍 ${esc(t("nv_com"))}${window.COM && COM.pending() ? ` <span class="cubadge">${COM.pending()}</span>` : ""}</button><button class="tab${A.tab === "copy" ? " on" : ""}" data-adt="copy">📦 ${esc(t("cpTab"))}</button></div><div id="adBody"></div>`;
    el.querySelectorAll("[data-adt]").forEach(b => b.onclick = () => { A.tab = b.dataset.adt; render(); });
    if (A.tab === "copy") { if (window.CP) CP.renderAdmin($("adBody")); } else if (A.tab === "com") { if (window.COM) COM.renderAdmin($("adBody")); } else if (A.tab === "sug") { if (window.SUG) SUG.renderAdmin($("adBody")); } else if (A.tab === "bib") { if (window.BIB) BIB.renderAdmin($("adBody")); } else drawProfs($("adBody"));
    if (act && $(act)) $(act).focus({ preventScroll: true });
    if (window.REV) REV.llega();                                                      // v0.43-b1.1: si se vuelve de «📍 Ir a la palabra»
  }
  function drawProfs(el) {
    if (!A.ready) { el.innerHTML = `<p class="muted">${esc(t("loading"))}</p>`; return; }
    const E = Object.entries, me = V.user.uid, by = (a, b) => (b[1].at || 0) - (a[1].at || 0), P = E(A.profs), req = E(A.req).filter(([k]) => !A.profs[k]).sort(by), ok = P.filter(([, x]) => x.st === "ok").sort(by), out = P.filter(([, x]) => x.st !== "ok").sort(by), inv = E(A.inv).sort(by);
    const row = (id, x, sub, btns) => `<div class="curow" data-id="${esc(id)}"><div class="cuinfo"><b>${esc(x.name || x.mail || id)}</b>${x.mail && x.name ? `<span class="muted">${esc(x.mail)}</span>` : ""}${x.centro ? `<span>🏫 ${esc(x.centro)}</span>` : ""}${x.msg ? `<span class="cumsg">«${esc(x.msg)}»</span>` : ""}<small class="muted">${sub}</small></div><div class="cubtns">${btns}</div></div>`;
    const sec = (ico, k, L, empty) => `<h3>${ico} ${esc(t(k))} <small class="muted">(${L.length})</small></h3>${L.join("") || `<p class="muted">${esc(t(empty))}</p>`}`;
    el.innerHTML = sec("📨", "cuReqs", req.map(([id, x]) => row(id, x, esc(fmtD(x.at)), `<button class="btn small acc" data-a="ok">✔ ${esc(t("cuAccept"))}</button><button class="btn small bad" data-a="no">✘ ${esc(t("cuReject"))}</button>`)), "cuReqs0")
      + sec("👥", "cuOks", ok.map(([id, x]) => row(id, id === me ? { name: V.user.name, mail: (G.u || {}).mail, ...x } : x, id === me ? "🛡 " + esc(t("cuYou")) : esc(t(x.inv ? "cuByInv" : "cuByAdm", { d: fmtD(x.at) })), id === me ? "" : `<button class="btn small" data-a="off">⛔ ${esc(t("cuRetire"))}</button>`)), "cuOks0")
      + sec("🚫", "cuOuts", out.map(([id, x]) => row(id, x, esc(t(x.st === "off" ? "cuStOff" : "cuStNo")), `<button class="btn small" data-a="back">↩ ${esc(t("cuBack"))}</button>`)), "cuOuts0")
      + `<div class="row" style="margin-top:18px"><h3 style="margin:0">✉️ ${esc(t("cuInvs"))} <small class="muted">(${inv.length})</small></h3><span class="sp"></span><button class="btn acc" id="adInv">➕ ${esc(t("cuInvite"))}</button></div>`
      + (inv.map(([c, x]) => { const s = invState(x), w = x.used && A.profs[x.used]; return `<div class="curow" data-inv="${esc(c)}"><div class="cuinfo"><b>${esc(x.nota || x.mail || t("cuInvAny"))}</b>${x.mail && x.nota ? `<span class="muted">${esc(x.mail)}</span>` : ""}<small class="muted">${esc(s === "used" ? t("cuInvUsed", { name: w ? w.name || w.mail || "" : "—" }) : s === "old" ? t("cuInvExp") : t("cuInvPend", { d: fmtD(x.exp) }))}</small></div>
          <div class="cubtns">${s === "pend" ? `<button class="btn small" data-i="copy">🔗 ${esc(t("cuCopy"))}</button><button class="btn small" data-i="qr">▦ QR</button>` : ""}<button class="btn small" data-i="del">${s === "pend" ? "🗑 " + esc(t("cuInvDel")) : "✕ " + esc(t("cuInvClean"))}</button></div></div>`; }).join("") || `<p class="muted">${esc(t("cuInvs0"))}</p>`);
    $("adInv").onclick = invite;
    el.querySelectorAll("[data-a]").forEach(b => b.onclick = () => act(b.closest("[data-id]").dataset.id, b.dataset.a, b));
    el.querySelectorAll("[data-i]").forEach(b => b.onclick = async () => { const c = b.closest("[data-inv]").dataset.inv, x = A.inv[c] || {};
      if (b.dataset.i === "copy") return copyText(invLink(c)); if (b.dataset.i === "qr") return V.showQR(invLink(c), "✉️ " + (x.nota || x.mail || t("cuInvite")));
      if (invState(x) === "pend" && !await confirmBox(t("cuInvDelQ"), t("cuInvDel"))) return; try { await B.set("tinv/" + c, null); } catch (e) { console.error(e); toast(t("saveError"), true); } });
  }
  async function act(id, a, b) {
    const r = A.req[id], p = A.profs[id], n = (r || p || {}).name || (r || p || {}).mail || "";
    if (a === "no" && !await confirmBox(t("cuRejectQ", { name: n }), t("cuReject"))) return;
    if (a === "off" && !await confirmBox(t("cuRetireQ", { name: n }), t("cuRetire"))) return;
    if (b.isConnected) b.disabled = true;
    try {
      if (a === "off") await B.set(`profs/${id}/st`, "off"); else if (a === "back") await B.set(`profs/${id}/st`, "ok");
      else await B.update("", { [`profs/${id}`]: { st: a === "ok" ? "ok" : "no", name: r.name, mail: r.mail, ...(r.centro ? { centro: r.centro } : {}), at: B.now(), by: V.user.uid }, [`profreq/${id}`]: null });
      toast(t({ ok: "cuAccepted", no: "cuRejected", off: "cuRetired", back: "cuBacked" }[a], { name: n }));
    } catch (e) { console.error(e); if (b.isConnected) b.disabled = false; toast(t("saveError"), true); }
  }
  async function invite() {
    const r = await openModal(`<h2>➕ ${esc(t("cuInvite"))}</h2><label for="ivN">${esc(t("cuInvFor"))}</label><input class="field w" id="ivN" maxlength="80"><label for="ivM">${esc(t("cuInvMail"))}</label><input class="field w" id="ivM" type="email" maxlength="120" autocomplete="off">
      <p class="muted" style="font-size:var(--t14)">${esc(t("cuInvH"))}</p><p class="msg" id="ivMsg"></p><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="ivGo">${esc(t("cuInvMake"))}</button></div>`,
      { sticky: true, onOpen: (m, done) => { m.querySelector("#ivGo").onclick = () => { const mail = $("ivM").value.trim().toLowerCase(), nota = $("ivN").value.trim(); if (mail && (!okMail(mail) || isStuMail(mail))) return msg($("ivMsg"), "cuMailBad", "bad"); done({ mail, nota }); }; } });
    if (!r) return; const c = code20(), now = B.now();
    try { await B.set("tinv/" + c, { exp: now + 7 * DAY, ...(r.mail ? { mail: r.mail } : {}), ...(r.nota ? { nota: r.nota } : {}), at: now }); } catch (e) { console.error(e); return toast(t("saveError"), true); }
    linkBox(`✉️ ${r.nota || r.mail || t("cuInvite")}`, invLink(c), t(r.mail ? "cuInvMade1" : "cuInvMade", { mail: r.mail }), { a: r.mail || "", n: r.nota || "" });
  }
  function linkBox(title, url, help, cor) {          // cor = {a: correo, n: nombre}: la app no manda correos; el botón abre el del profesor con el texto escrito
    const ml = cor ? `mailto:${encodeURIComponent(cor.a).replace(/%40/g, "@")}?subject=${encodeURIComponent(t("cuMailSub"))}&body=${encodeURIComponent(t("cuMailBody", { n: cor.n ? " " + cor.n : "", u: url }))}` : "";
    return openModal(`<h2>${esc(title)}</h2><p>${esc(help)}</p>${cor ? `<p><b>${esc(t("cuNoMail"))}</b></p>` : ""}<input class="field w" id="lkU" readonly value="${esc(url)}"><div class="mbtns">${ml ? `<a class="btn small" id="lkM" href="${esc(ml)}">✉ ${esc(t("cuOpenMail"))}</a>` : ""}<button class="btn small" id="lkQ">▦ QR</button><button class="btn small acc" id="lkC">🔗 ${esc(t("cuCopy"))}</button><button class="btn small" data-close>${esc(t("close"))}</button></div>`,
      { onOpen: m => { m.querySelector("#lkC").onclick = () => copyText(url); m.querySelector("#lkQ").onclick = () => V.showQR(url, title); } });
  }

  function relang() { if (G.view) view(G.view); if ($("sProf") && $("sProf").classList.contains("on")) drawPw(); if (G.in) { adminDraw(); renderAcc($("s_acc")); hint(); if (window.BIB) BIB.relang(); if (window.COM) COM.relang(); } }
  const quien = u => { const p = A.profs[u] || {}; return p.name || p.mail || (V.user && u === V.user.uid ? V.user.name : ""); };
  return { quien, check, stop, openPw, render, renderAcc, relang, linkBox, code20, site, isAdmin: () => A.on, pending, inside: () => G.in, info: () => G.u, retry: () => { if (G.u) { if (G.view && !G.in) { G.quiet = false; view(G.view); } else check(G.u, {}); } } };
};
