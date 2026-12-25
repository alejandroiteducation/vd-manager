/* VD Manager · 📦 Copiar todo a otra cuenta (Fase 16A, v0.41-b1). index.html lo arranca con VDCopia(VDM) → window.CP.

   PERMISO (raíz): copia/{origen} = {c: código, exp, pet:{uid, mail, c}, ok}     origen = la cuenta de administrador, siempre
     1. origen: crea {c, exp: 24 h} y manda el enlace ?copia={origen}.{c}      2. destino (profesor aceptado): escribe pet      3. origen: ok = true
     4. destino: copia, comprueba y BORRA copia/{origen} (permiso cerrado). Ese borrado, con ok puesto, es la señal de «terminado y comprobado».
   Notas propias: teachers/{destino}/cpin = {t, c, at, st:"run"|"fin", n?} · teachers/{origen}/cpout = {mail, uid, at, st:"ok"|"fin", finAt?, origAt?}

   QUÉ SE COPIA (mismos identificadores: repetir no duplica): lista NODOS. Nunca: alumnos, notas, deberes, partidas, papelera, imgorig.
   Se vacían los enlaces publicados (sets, Flashcards, biblioteca) y los grupos de las Historias. Las imágenes van de una en una y tal cual se ven
   (imgdata sin volver a comprimir); si se corta, al seguir se saltan las que ya están. Se lee y escribe sin el adaptador de js/sets.js (_raw).

   ORIGINALES (imgorig, hasta 1024 px, D1): los de antes de la v0.41 solo se borran a mano desde aquí, tras una copia comprobada; los que se suben desde
   la v0.41 llevan images/{id}/oat y se borran solos a los 30 días. */
window.VDCopia = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, confirmBox, show } = V;
  const DAY = 86400000, ORIG_DAYS = 30, ents = o => Object.entries(o || {}), R = () => window.VDSets._raw();
  const S = { off: null, pub: undefined, out: undefined, outOff: null, run: null, wait: null };
  const ss = { get: k => { try { return sessionStorage.getItem(k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch (e) {} } };
  const denied = e => /permission[-_ ]?denied/i.test(String((e && (e.code || "")) + " " + ((e && e.message) || "")));
  const fmtD = ms => ms ? new Date(ms).toLocaleString(V.lang() === "et" ? "et-EE" : V.lang() === "en" ? "en-GB" : "es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const me = () => V.user.uid, T = (u, p) => `teachers/${u}/${p}`;
  const sin = (o, L) => { const x = Object.assign({}, o || {}); L.forEach(k => delete x[k]); return x; };
  const canon = v => Array.isArray(v) ? "[" + v.map(canon).join(",") + "]" : v && typeof v === "object" ? "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}" : JSON.stringify(v ?? null);

  /* ---------- limpieza: lo que apunta a algo publicado por la cuenta de origen ---------- */
  const PUB = ["pub", "pubAt", "pubAt0"];
  const clean = {
    set: h => sin(h, [...PUB, "share", "ind", "com", "comu"]), fc: s => sin(s, [...PUB, "comu"]), lib: n => sin(n, [...PUB, "share"]), story: s => sin(s, ["groups", "pub", "pubAt"]), img: m => sin(m, ["osz", "oat", "bid"]), same: x => x
  };
  /* nodos de texto que se copian hijo a hijo. depth 2 = se mezcla también el segundo nivel (no borra lo que la cuenta nueva ya tenga dentro) */
  const NODOS = [["imgfolders"], ["setfolders"], ["categories"], ["groups"], ["avatars"], ["avoff"], ["banned"], ["prefs", 2], ["trmem", 2], ["favcom"], ["library", 1, "lib"], ["vlib/f"], ["vlib/mig", 2], ["videos/f"]];
  /* cabecera + contenido en la misma escritura */
  const PARES = [["sets", "set", h => [h.motor === "q" ? "setq" : "setx"]], ["vlib/s", "fc", () => ["vlib/c"]], ["videos/v", "same", () => ["videos/i"]], ["story/s", "story", () => ["story/w", "story/w2"]]];                                    // 18A: w = lo de antes de convertir, w2 = por etapas

  /* ======================= CUENTA NUEVA: pedir permiso y copiar ======================= */
  function entered() {
    const p = ss.get("vdmCopia"); ss.set("vdmCopia", "");
    if (p) { const i = p.lastIndexOf("."), t0 = p.slice(0, i), c = p.slice(i + 1); return start(t0, c); }
    B.get(T(me(), "cpin")).then(x => { if (x && x.st === "run" && V.user && !V.user.anon) bar(x); }).catch(() => {});
  }
  function bar(x) {
    const h = $("cpBar"); if (!h) return; h.innerHTML = `<span>📦 ${esc(t("cpHalf"))}</span> <button class="btn small acc" id="cbGo">▶ ${esc(t("cpResume"))}</button> <button class="btn small" id="cbNo">${esc(t("cpForget"))}</button>`; h.style.display = "";
    const hide = () => { h.style.display = "none"; h.innerHTML = ""; };
    $("cbGo").onclick = () => { hide(); start(x.t, x.c, true); };
    $("cbNo").onclick = async () => { if (!await confirmBox(t("cpForgetQ"), t("cpForget"))) return; hide(); B.set(T(me(), "cpin"), null).catch(e => console.error(e)); };
  }
  const scr = (html, on) => { $("cpBody").innerHTML = html; if (!$("sCopia").classList.contains("on")) show("sCopia"); Object.entries(on || {}).forEach(([id, f]) => { if ($(id)) $(id).onclick = f; }); };
  const leave = () => { stopWait(); location.href = location.origin + location.pathname; };
  const stopWait = () => { if (S.wait) { try { S.wait(); } catch (e) {} S.wait = null; } };
  const bad = (k, p, again) => scr(`<p class="cubig" aria-hidden="true">⚠</p><h2>${esc(t("cpBadT"))}</h2><p id="cpErr" role="alert">${esc(t(k, p))}</p><div class="row c">${again ? `<button class="btn acc" id="cpAgain">▶ ${esc(t("cpResume"))}</button>` : ""}<button class="btn small" id="cpOut">${esc(t("cpGoApp"))}</button></div>`, { cpOut: leave, cpAgain: again });
  async function start(src, c, resume) {
    if (!src || !/^[A-Za-z0-9]{20}$/.test(c || "") || /[.#$\[\]\/]/.test(src)) return bad("cpBadLink");
    if (src === me()) return bad("cpSelf");
    scr(`<p class="cubig" aria-hidden="true">⏳</p><h2>${esc(t("cuLoad"))}</h2>`);
    for (let i = 0; i < 200 && !["new", "old"].includes(window.VDSets.mode()); i++) await new Promise(r => setTimeout(r, 100));      // openDash aún está preparando los sets
    if (window.VDSets.mode() !== "new") return bad("cpOldFmt");
    try {
      if (!resume) {
        const [a, b, i] = await Promise.all(["sets", "vlib/s", "images"].map(k => R().get(T(me(), k)))), n = Object.keys(a || {}).length + Object.keys(b || {}).length + Object.keys(i || {}).length;
        const go = await new Promise(res => scr(`<p class="cubig" aria-hidden="true">📦</p><h2>${esc(t("cpInT"))}</h2><p>${esc(t("cpIn", { mail: (window.CU && CU.info() || {}).mail || V.user.name || "" }))}</p>${n ? `<p class="cunote" id="cpWarn">⚠ ${esc(t("cpOver", { n }))}</p>` : ""}<div class="row c"><button class="btn acc" id="cpGo">${esc(t("cpAskGo"))}</button><button class="btn small" id="cpOut">${esc(t("cancel"))}</button></div>`, { cpGo: () => res(true), cpOut: () => res(false) }));
        if (!go) return leave();
      }
      scr(`<p class="cubig">⏳</p><h2>${esc(t("cuLoad"))}</h2>`);
      let cur = null; try { cur = await B.get("copia/" + src); } catch (e) { if (!denied(e)) throw e; }          // solo se puede leer si la petición ya es mía
      if (!cur || !cur.pet || cur.pet.uid !== me() || cur.pet.c !== c) {
        const mail = (window.CU && CU.info() || {}).mail || ""; try { await B.set(`copia/${src}/pet`, { uid: me(), mail, c }); } catch (e) { if (!denied(e)) throw e; return bad("cpBadLink"); }
      }
      await B.set(T(me(), "cpin"), { t: src, c, at: B.now(), st: "run" });
      scr(`<p class="cubig" aria-hidden="true">⏳</p><h2>${esc(t("cpWaitT"))}</h2><p>${esc(t("cpWait"))}</p><div class="row c"><button class="btn small" id="cpOut">${esc(t("cpGoApp"))}</button></div>`, { cpOut: leave });
      stopWait(); let going = false;
      S.wait = B.on("copia/" + src, v => { if (going) return; if (!v || !v.pet) { stopWait(); return bad("cpClosed"); } if (v.ok === true) { going = true; stopWait(); run(src, c); } }, e => { if (going) return; stopWait(); console.error(e); bad("cpClosed"); });
    } catch (e) { console.error(e); bad("cpCut", null, () => start(src, c, true)); }
  }
  const guard = e => { e.preventDefault(); e.returnValue = ""; };
  async function run(src, c) {
    const uid = me(), raw = R(), rd = p => raw.get(T(src, p)), my = p => raw.get(T(uid, p));
    const st = { step: "", i: 0, n: 0 }, C = {};
    const paint = () => { const p = st.n ? Math.round(100 * st.i / st.n) : 0; const l = $("cpStep"); if (l) { l.textContent = `${st.step} · ${st.i}/${st.n}`; $("cpFill").style.width = p + "%"; $("cpProg").setAttribute("aria-valuenow", p); } };
    const step = (k, n) => { st.step = t(k); st.i = 0; st.n = n; paint(); }, tick = () => { st.i++; paint(); };
    const tries = async f => { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (denied(e) || k >= 3) throw e; console.warn("copia: reintento", e); await new Promise(r => setTimeout(r, 800 * (k + 1))); } };
    const pool = async (L, f, n = 4) => { const q = L.slice(); await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()); })); };
    const many = async up => { const E = ents(up); for (let i = 0; i < E.length; i += 100) await tries(() => raw.update("", Object.fromEntries(E.slice(i, i + 100)))); };
    scr(`<p class="cubig" aria-hidden="true">📦</p><h2>${esc(t("cpRunT"))}</h2><p>${esc(t("cpRun"))}</p><div class="cpprog" id="cpProg" role="progressbar" aria-label="${esc(t("cpRunT"))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="cpFill"></i></div><p class="muted" id="cpStep" aria-live="off"></p>`);
    window.addEventListener("beforeunload", guard);
    try {
      /* 1 · imágenes y audios: de uno en uno; lo que ya está igual se salta */
      let lost = 0;
      for (const [k, data, cl, lbl] of [["images", "imgdata", clean.img, "cpS_img"], ["auds", "auddata", clean.same, "cpS_aud"]]) {
        const [L, have] = await tries(() => Promise.all([rd(k), my(k)])), E = ents(L).filter(([, m]) => m); C[k] = {}; step(lbl, E.length);
        for (const [id, m0] of E) {
          const m = C[k][id] = cl(m0);
          if (!(have && have[id] && canon(have[id]) === canon(m))) {
            let d = await tries(() => rd(`${data}/${id}`)); if (!d) lost++; else if (data === "imgdata") d = V.conCabecera(d);
            await tries(() => raw.update("", { [T(uid, `${data}/${id}`)]: d || null, [T(uid, `${k}/${id}`)]: m }));
          }
          tick();
        }
      }
      /* 2 · textos */
      step("cpS_txt", NODOS.length);
      for (const [k, depth, cl] of NODOS) {
        const v = await tries(() => rd(k)), up = {}; C[k] = {};
        for (const [id, x] of ents(v)) {
          if (k === "library" && x && x.type === "pz") continue;                     // formato antiguo ya pasado a sets (si no, se importaría otra vez)
          const y = clean[cl || "same"](x); C[k][id] = y;
          if (depth === 2 && y && typeof y === "object" && !Array.isArray(y)) ents(y).forEach(([k2, z]) => { up[T(uid, `${k}/${id}/${k2}`)] = z; }); else up[T(uid, `${k}/${id}`)] = y;
        }
        await many(up); tick();
      }
      for (const [k, cl, bodies] of PARES) {
        const H = await tries(() => rd(k)), E = ents(H).filter(([, h]) => h); C[k] = {}; step("cpS_" + k.split("/")[0], E.length);
        await pool(E, async ([id, h]) => {
          const y = clean[cl](h), up = { [T(uid, `${k}/${id}`)]: y }; C[k][id] = y;
          for (const b of bodies(h)) { const v = await tries(() => rd(`${b}/${id}`)); up[T(uid, `${b}/${id}`)] = v ?? null; if (v != null) (C[b] = C[b] || {})[id] = v; }
          await tries(() => raw.update("", up)); tick();
        });
      }
      await seeds(uid, C, my, many);
      /* 3 · comprobación: se vuelve a leer lo de aquí y se compara elemento a elemento con lo leído allí */
      step("cpS_chk", Object.keys(C).length); const F = {}, bads = {};
      for (const k of Object.keys(C)) {
        const v = await tries(() => my(k)) || {}; F[k] = v; bads[k] = 0; const d2 = (NODOS.find(x => x[0] === k) || [])[1] === 2;
        for (const [id, x] of ents(C[k])) { const y = v[id]; const eq = d2 && x && typeof x === "object" ? ents(x).every(([k2, z]) => canon((y || {})[k2]) === canon(z)) : canon(y) === canon(x) || (x && typeof x === "object" && !Object.keys(x).length && y == null); if (!eq) { bads[k]++; console.error("copia: no coincide", k, id); } }
        tick();
      }
      const cnt = (k, f) => { const a = Object.keys(C[k] || {}); return f ? [a.reduce((s, id) => s + f(C[k][id]), 0), a.reduce((s, id) => s + f((F[k] || {})[id]), 0)] : [a.length, a.filter(id => (F[k] || {})[id] != null).length]; };
      const kids = x => x && typeof x === "object" ? Object.keys(x).length : 0, motor = m => id => m === "cl" ? (C.sets[id] || {}).motor === "cl" : (C.sets[id] || {}).motor !== "cl";
      const setsBy = m => { const a = Object.keys(C.sets || {}).filter(motor(m)); return [a.length, a.filter(id => (F.sets || {})[id] != null).length]; };
      const worlds = () => Object.entries(C["story/s"] || {}).reduce(([a, b], [id, s]) => { const k = s.fmt === 2 && (C["story/w2"] || {})[id] ? "story/w2" : "story/w"; return [a + kids((C[k] || {})[id]), b + kids((F[k] || {})[id])]; }, [0, 0]);
      const rows = [["cpR_fc", cnt("vlib/s")], ["cpR_cards", cnt("vlib/c", kids)], ["cpR_sets", setsBy("x")], ["cpR_qs", cnt("setq", kids)], ["cpR_cl", setsBy("cl")], ["cpR_img", cnt("images")], ["cpR_aud", cnt("auds")], ["cpR_vid", cnt("videos/v")], ["cpR_story", cnt("story/s")], ["cpR_worlds", worlds()], ["cpR_groups", cnt("groups")], ["cpR_links", cnt("library")]];
      const nBad = Object.values(bads).reduce((a, b) => a + b, 0), good = !nBad && rows.every(([, [a, b]]) => a === b);
      if (good) { await tries(() => raw.set(T(uid, "cpin"), { t: src, at: B.now(), st: "fin", n: Object.fromEntries(rows.map(([k, [a]]) => [k.slice(4), a])) })); await tries(() => raw.remove("copia/" + src)); }
      window.removeEventListener("beforeunload", guard);
      scr(`<p class="cubig" aria-hidden="true">${good ? "✅" : "⚠"}</p><h2>${esc(t(good ? "cpOkT" : "cpNokT"))}</h2><p>${esc(t(good ? "cpOk" : "cpNok", { n: nBad }))}</p>
        <table class="cptab" id="cpTab"><tr><th></th><th>${esc(t("cpFrom"))}</th><th>${esc(t("cpHere"))}</th><th></th></tr>${rows.filter(([, [a, b]]) => a || b).map(([k, [a, b]]) => `<tr data-r="${k}"><td>${esc(t(k))}</td><td>${a}</td><td>${b}</td><td>${a === b ? "✔" : "✘"}</td></tr>`).join("")}</table>
        ${lost ? `<p class="muted">${esc(t("cpLost", { n: lost }))}</p>` : ""}${good ? `<p>${esc(t("cpRepub"))}</p>` : ""}
        <div class="row c">${good ? "" : `<button class="btn acc" id="cpAgain">🔄 ${esc(t("cpFix"))}</button>`}<button class="btn${good ? " acc" : " small"}" id="cpOut">${esc(t("cpGoApp"))}</button></div>`, { cpOut: leave, cpAgain: () => run(src, c) });
    } catch (e) {
      console.error(e); window.removeEventListener("beforeunload", guard);
      denied(e) ? bad("cpClosed") : bad("cpCut", null, () => start(src, c, true));
    }
  }
  /* La cuenta nueva nace con categorías y carpetas de inicio: si están sin usar y la copia trae las suyas con el mismo nombre, sobran */
  async function seeds(uid, C, my, many) {
    const [cat, lib, sets] = await Promise.all([my("categories"), my("library"), my("sets")]), up = {}, names = k => new Set(Object.values(C[k] || {}).map(x => x && x.name)), nc = names("categories"), nl = names("library");
    const usada = new Set(Object.values(sets || {}).map(h => h && h.cat)), padres = new Set(Object.values(lib || {}).map(x => x && x.parent)), fijo = Object.values(C.library || {}).some(x => x && x.fixed);
    ents(cat).forEach(([id, x]) => { if (!(id in (C.categories || {})) && nc.has(x && x.name) && !usada.has(id)) up[T(uid, "categories/" + id)] = null; });
    ents(lib).forEach(([id, x]) => { if (x && !(id in (C.library || {})) && x.type === "folder" && !padres.has(id) && x.createdAt === x.updatedAt && ((x.fixed && fijo) || nl.has(x.name))) up[T(uid, "library/" + id)] = null; });
    await many(up);
  }

  /* ======================= CUENTA ACTUAL (administrador): enlace, confirmar, originales ======================= */
  function adminOn() {
    adminOff(); const u = me();
    S.off = B.on("copia/" + u, v => { S.pub = v || null; settle(); draw(); }, e => console.warn("copia", e));
    S.outOff = B.on(T(u, "cpout"), v => { S.out = v || null; settle(); draw(); });
  }
  function adminOff() { [S.off, S.outOff].forEach(f => { try { f && f(); } catch (e) {} }); S.off = S.outOff = null; S.pub = S.out = undefined; }
  /* el permiso confirmado ha desaparecido y no lo he cerrado yo → la cuenta nueva ha terminado y comprobado la copia */
  function settle() { if (S.pub === null && S.out && S.out.st === "ok" && !S.closing) B.update(T(me(), "cpout"), { st: "fin", finAt: B.now() }).catch(e => console.error(e)); }
  const draw = () => { const el = $("adBody"); if (el && V.MAIN() === "admin" && el.dataset.cp) renderAdmin(el); };
  const link = c => location.origin + location.pathname + "?copia=" + me() + "." + c;
  const origs = () => ents(V.imgs()).filter(([, m]) => m && !m.oat);
  function renderAdmin(el) {
    el.dataset.cp = "1"; if (S.pub === undefined || S.out === undefined) { el.innerHTML = `<p class="muted">${esc(t("loading"))}</p>`; return; }
    const P = S.pub, O = S.out, now = B.now(), old = P && (P.exp || 0) <= now, k = !P ? "none" : old ? "old" : P.ok ? "ok" : P.pet ? "pet" : "link", mb = origs().reduce((s, [, m]) => s + (m.osz || 0), 0) / 1048576;
    const b = (id, l, c = "") => `<button class="btn ${c}" id="${id}">${l}</button>`;
    el.innerHTML = `<h3>📦 ${esc(t("cpT"))}</h3><p>${esc(t("cpH"))}</p><details class="cudet"><summary>${esc(t("cpWhat"))}</summary><p>✔ ${esc(t("cpYes"))}</p><p>✘ ${esc(t("cpNo"))}</p></details>
      ${window.VDSets.mode() !== "new" ? `<p class="cunote">⚠ ${esc(t("cpOldFmt"))}</p>`
      : k === "none" || k === "old" ? `${k === "old" ? `<p class="cunote">⚠ ${esc(t("cpExp"))}</p>` : ""}<div class="row">${b("cpMk", "🔗 " + esc(t("cpMake")), "acc")}</div>`
      : k === "link" ? `<p>${esc(t("cpLinkH", { d: fmtD(P.exp) }))}</p><input class="field w" id="cpU" readonly aria-label="${esc(t("cpMake"))}" value="${esc(link(P.c))}"><div class="row">${b("cpC", "🔗 " + esc(t("cuCopy")), "small acc")}${b("cpQ", "▦ QR", "small")}${b("cpX", "🗑 " + esc(t("cuInvDel")), "small")}</div><p class="muted">⏳ ${esc(t("cpLinkW"))}</p>`
      : k === "pet" ? `<div class="cunote" id="cpPet"><p style="font-size:var(--t18)">${esc(t("cpConfQ"))} <b>${esc(P.pet.mail)}</b>?</p><p>${esc(t("cpConfH"))}</p><div class="row">${b("cpY", "✔ " + esc(t("cpConf")), "acc")}${b("cpX", "✘ " + esc(t("cuReject")), "bad")}</div></div>`
      : `<p>⏳ ${esc(t("cpDoing", { mail: (P.pet || {}).mail || "" }))}</p><div class="row">${b("cpX", "⛔ " + esc(t("cpStop")), "small")}</div>`}
      ${O && O.st === "fin" ? `<div class="cudone" id="cpFin"><p>✅ <b>${esc(t("cpFin", { mail: O.mail || "", d: fmtD(O.finAt) }))}</b></p>${O.origAt ? `<p class="muted">🧹 ${esc(t("cpOrigDone", { d: fmtD(O.origAt) }))}</p>`
        : `<h3>🧹 ${esc(t("cpOrigT"))}</h3><p>${esc(t("cpOrigH", { mb: mb.toFixed(mb < 10 ? 1 : 0) }))}</p><label class="cuchk"><input type="checkbox" id="cpSeen"> <span>${esc(t("cpSeen", { mail: O.mail || "" }))}</span></label><div class="row">${b("cpOrig", "🧹 " + esc(t("cpOrigB")), "bad")}</div>`}</div>` : ""}`;
    const on = (id, f) => { if ($(id)) $(id).onclick = f; }, w = async f => { try { await f(); } catch (e) { console.error(e); toast(t("saveError"), true); } };
    const noOut = async () => { if (S.out && S.out.st === "ok") await B.update(T(me(), "cpout"), { st: "x" }); };      // cerrado por mí (o caducado): no es «terminado»
    on("cpMk", () => w(async () => { await noOut(); await B.set("copia/" + me(), { c: CU.code20(), exp: B.now() + DAY }); }));
    on("cpC", () => V.copyText(link(P.c))); on("cpQ", () => V.showQR(link(P.c), "📦 " + t("cpT")));
    on("cpX", () => w(async () => { S.closing = true; try { await noOut(); await B.set("copia/" + me(), null); } finally { S.closing = false; } }));
    on("cpY", async () => { if (!await confirmBox(t("cpConfQ2", { mail: P.pet.mail }), t("cpConf"), false)) return;
      w(async () => { await B.set(T(me(), "cpout"), { uid: P.pet.uid, mail: P.pet.mail, at: B.now(), st: "ok" }); await B.set(`copia/${me()}/ok`, true); }); });
    const ob = $("cpOrig"); if (ob) { ob.disabled = true; $("cpSeen").onchange = e => { ob.disabled = !e.target.checked; }; ob.onclick = delOrig; }
  }
  async function delOrig() {
    const L = origs(), ok = await confirmBox(t("cpOrigQ", { n: L.length }), t("cpOrigB")); if (!ok || !S.out || S.out.st !== "fin") return;
    try { $("cpOrig").disabled = true; await drop(L.map(x => x[0])); await B.update(T(me(), "cpout"), { origAt: B.now() }); toast("🧹 " + t("cpOrigOk", { n: L.length })); } catch (e) { console.error(e); toast(t("cpOrigFail"), true); draw(); }
  }
  /* borra la copia grande; la imagen que se ve (imgdata) no se toca */
  async function drop(ids) {
    const have = V.imgs();
    for (let i = 0; i < ids.length; i += 40) { const up = {}; ids.slice(i, i + 40).forEach(id => { up[T(me(), "imgorig/" + id)] = null; if (have[id]) { if (have[id].osz) up[T(me(), `images/${id}/osz`)] = null; if (have[id].oat) up[T(me(), `images/${id}/oat`)] = null; } }); await B.update("", up); }
  }
  let purged = "";
  async function purge() {                                                              // una vez por sesión, al tener la lista de imágenes
    if (!V.user || V.user.anon || purged === me()) return 0; purged = me();
    const now = B.now(), L = ents(V.imgs()).filter(([, m]) => m && m.oat && now - m.oat > ORIG_DAYS * DAY).map(x => x[0]); if (!L.length) return 0;
    try { await drop(L); } catch (e) { console.warn("originales", e); } return L.length;
  }
  return { entered, adminOn, adminOff, renderAdmin, purge, NODOS, PARES, clean };
};
