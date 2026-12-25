/* VD Manager · 🗺 Historia: 🔁 «Actualizar desde un JSON» (v0.43-b2). Lo arranca js/story.js.
   Mundo → Etapa → Subetapa → Base se emparejan por nombre (VDStoryCore.compara). Se conservan los identificadores, así que el progreso, el repaso, los premios, los grupos y los deberes no se tocan.
   Antes de guardar enseña qué cambia, qué se añade y qué no está en el JSON (eso se queda, si no se dice otra cosa). Una base cambiada a mano no se pisa sin preguntar.
   Copia de seguridad, en la misma escritura que el cambio:
     teachers/{uid}/story/bk/{stId}/{wId}   {w: la etapa como estaba, at}
     teachers/{uid}/story/bki/{stId}/{wId}  at (para saber que hay copia sin bajarla)
   abre(sid, wid) · wid null = todas las etapas del Mundo · menu(wid) → opciones del menú de una etapa · deshacer(sid, [wid]) */
window.VDStoryAct = function (V, X) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] }), { esc, t, toast, openModal, confirmBox } = V, { S, C, P, VI } = X, vals = C.vals, clone = o => JSON.parse(JSON.stringify(o));
  const fecha = at => new Date(at).toLocaleString(V.locale ? V.locale() : undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), en = (w, e) => VI.etName(w, e), nom = n => VI.icoPaso(n) + " " + VI.nomPaso(n);
  const menu = wid => [{ label: "🔁 " + t("syAct"), run: () => abre(S.sid, wid) }, ...(S.bk && S.bk[wid] ? [{ label: "↶ " + t("syActUndo", { d: fecha(S.bk[wid]) }), run: () => deshacer(S.sid, [wid]) }] : [])];

  /* 1 · los archivos */
  async function pide(wid) {
    return openModal(`<h2>🔁 ${esc(t("syAct"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t(wid ? "syActH1" : "syActH"))}</p>
      <div class="row"><button class="btn acc" id="acF">📂 ${esc(t("syActF"))}</button><span class="muted" id="acN"></span></div>
      <label class="lbl">${esc(t("syActP"))}</label><textarea class="field w" id="acT" rows="6" placeholder='{"type":"vd-world", …}'></textarea>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="acOk">${esc(t("syActVer"))} ➜</button></div>`,
      { wide: true, onOpen: (m, done) => { let L = []; const q = s => m.querySelector(s);
        q("#acF").onclick = () => { const i = document.createElement("input"); i.type = "file"; i.id = "acI"; i.multiple = !wid; i.accept = ".json,application/json,.txt"; i.style.display = "none"; m.append(i); i.onchange = async () => { L = await Promise.all([...i.files].map(async f => ({ f: f.name, x: await f.text() }))); q("#acN").textContent = L.map(x => x.f).join(" · "); i.remove(); }; i.click(); };
        q("#acOk").onclick = () => { const p = q("#acT").value.trim(), R = L.concat(p ? [{ f: "", x: p }] : []); if (!R.length) return toast(t("syActNada"), true); done(R); }; } });
  }
  /* 2 · leer y comparar */
  async function abre(sid, wid) {
    if (!S.st[sid] || X.vieja(S.st[sid])) return toast(t("syMigBadH"), true); if (S.W) await X.saveW(true);
    const T = await pide(wid); if (!T) return; const N = [], miss = new Set(), mal = []; let quitadas = 0;
    T.forEach(x => { try { const R = C.fromJSON(x.x, X.findImg); if (!R.worlds.length) throw new Error("vacío"); N.push(...R.worlds); R.miss.forEach(k => miss.add(k)); quitadas += R.dropped; } catch (e) { console.warn("actualizar", x.f, e); mal.push(x.f || "JSON"); } });
    if (mal.length) return toast(t("syActMal", { f: mal.join(", ") }), true);
    const ws = clone(await B.get(P("story/w2/" + sid)) || {}), ids = Object.keys(ws), ya = new Set(), A = [], nuevos = [], fuera = [];
    if (wid) { const w = N.find(x => C.nk(x.name) === C.nk((ws[wid] || {}).name)) || (N.length === 1 ? N[0] : null); if (!ws[wid] || !w) return toast(t("syActNoEt", { n: (ws[wid] || {}).name || "" }), true); A.push({ id: wid, c: C.compara(ws[wid], wid, w), otro: C.nk(w.name) !== C.nk(ws[wid].name) ? w.name : "" }); N.forEach(x => { if (x !== w) fuera.push(x.name); }); }
    else N.forEach(w => { const id = ids.find(k => !ya.has(k) && C.nk(ws[k].name) === C.nk(w.name)); if (id) { ya.add(id); A.push({ id, c: C.compara(ws[id], id, w) }); } else nuevos.push(w); });
    const D = await resumen(A, nuevos, { miss: [...miss], quitadas, fuera }); if (!D) return;
    return guarda(sid, A, nuevos, D, ws);
  }
  /* 3 · resumen: todo lo que va a pasar, y lo que hay que decidir */
  function resumen(A, nuevos, x) {
    const cta = f => A.reduce((a, w) => a + w.c.E.reduce((b, e) => b + e.L.filter(f).length, 0), 0), camb = cta(y => y.est === "cambia"), nue = cta(y => y.est === "nueva"), igu = cta(y => y.est === "igual"), falt = A.reduce((a, w) => a + w.c.faltan.length, 0), mano = cta(y => y.mano === 1), sinSaber = cta(y => y.mano === null);
    const algo = A.some(w => w.c.cambia) || nuevos.length;
    const una = ({ id, c, otro }) => {
      const cam = c.E.flatMap(z => z.L.filter(y => y.est === "cambia").map(y => ({ z, y }))), nv = c.E.flatMap(z => z.L.filter(y => y.est === "nueva").map(y => ({ z, y }))), manos = cam.filter(k => k.y.mano === 1), otras = cam.filter(k => k.y.mano !== 1), etn = c.E.filter(z => !z.de);
      const dq = q => q && (q.mas || q.menos) ? ` <small>${q.mas ? "+" + q.mas : ""}${q.mas && q.menos ? " " : ""}${q.menos ? "−" + q.menos : ""} ${esc(t("syActQ"))}</small>` : "", li = ({ z, y }) => `<li>${esc(nom(y.n))}${dq(y.q)} <small class="muted">${esc(en(c.N, z.e))}</small></li>`;
      return `<details class="syact" data-aw="${esc(id)}" ${A.length < 4 || manos.length || c.faltan.length ? "open" : ""}><summary><b>${esc(c.V.ico)} ${esc(c.V.name)}</b> <span class="syactn">${c.cambia ? [cam.length ? "✏ " + cam.length : "", nv.length ? "➕ " + nv.length : "", c.faltan.length ? "❔ " + c.faltan.length : ""].filter(Boolean).join(" · ") || "💬" : esc(t("syActIgual"))}</span></summary>
        ${otro ? `<p class="sywarn">⚠ ${esc(t("syActOtro", { a: otro, b: c.V.name }))}</p>` : ""}
        ${manos.length ? `<div class="syactb mano"><b>✋ ${esc(t("syActMano"))}</b>${manos.map(({ z, y }) => `<div class="row" data-mano="${esc(y.x.id)}"><span class="syactt">${esc(nom(y.x))}${dq(y.q)} <small class="muted">${esc(en(c.N, z.e))}</small></span><label><input type="radio" name="m_${esc(id + y.x.id)}" value="mia" checked> ${esc(t("syActMia"))}</label><label><input type="radio" name="m_${esc(id + y.x.id)}" value="json"> ${esc(t("syActJson"))}</label></div>`).join("")}</div>` : ""}
        ${c.faltan.length ? `<div class="syactb"><b>❔ ${esc(t("syActFalta"))}</b>${c.faltan.map(({ e, x: n }) => { const cand = nv.filter(k => k.y.n.k === n.k); return `<div class="row"><span class="syactt">${esc(nom(n))} <small class="muted">${esc(en(c.V, e))}</small></span><select class="field small" data-falta="${esc(n.id)}"><option value="">${esc(t("syActQueda"))}</option>${cand.map(k => `<option value="es:${esc(k.y.n.id)}">${esc(t("syActEs", { n: VI.nomPaso(k.y.n) }))}</option>`).join("")}<option value="quita">🗑 ${esc(t("syActQuita"))}</option></select></div>`; }).join("")}</div>` : ""}
        ${otras.length ? `<div class="syactb"><b>✏ ${esc(t("syActCam", { n: otras.length }))}</b><ul>${otras.map(li).join("")}</ul></div>` : ""}
        ${nv.length || etn.length ? `<div class="syactb"><b>➕ ${esc(t("syActNue", { n: nv.length }))}</b><ul>${etn.map(z => `<li>${esc(z.e.ico)} <b>${esc(en(c.N, z.e))}</b> <small class="muted">${esc(t("syActEtN"))}</small></li>`).join("")}${nv.map(li).join("")}</ul></div>` : ""}
        ${c.dif.sit || c.dif.fr ? `<p>💬 ${esc(t("syActFr"))}</p>` : ""}</details>`; };
    return openModal(`<h2>🔁 ${esc(t("syActT"))}</h2><p class="syactr"><b>✏ ${camb}</b> ${esc(t("syActR_c"))} · <b>➕ ${nue}</b> ${esc(t("syActR_n"))} · <b>❔ ${falt}</b> ${esc(t("syActR_f"))} · <b>=</b> ${igu} ${esc(t("syActR_i"))}</p>
      <p class="muted" style="font-size:var(--t14)">${esc(t("syActProg"))}</p>
      ${mano ? `<p class="sywarn">✋ ${esc(t("syActManoN", { n: mano }))}</p>` : ""}${sinSaber ? `<p class="sywarn">⚠ ${esc(t("syActNoSe", { n: sinSaber }))}</p>` : ""}
      ${x.miss.length ? `<p class="sywarn">🖼 ${esc(t("syRepMiss", { n: x.miss.length }))}<br><small>${esc(x.miss.join(", "))}</small></p>` : ""}${x.quitadas ? `<p class="sywarn">⚠ ${esc(t("syRepDropped", { n: x.quitadas }))}</p>` : ""}${x.fuera.length ? `<p class="sywarn">⚠ ${esc(t("syActFuera", { n: x.fuera.join(", ") }))}</p>` : ""}
      ${nuevos.length ? `<div class="syactb"><b>🏝 ${esc(t("syActWN"))}</b>${nuevos.map((w, i) => `<label class="row"><input type="checkbox" data-nw="${i}" checked> ${esc(w.ico)} ${esc(w.name)}</label>`).join("")}</div>` : ""}
      ${A.map(una).join("")}
      <div class="mbtns"><button class="btn small" data-close>${esc(t(algo ? "cancel" : "close"))}</button>${algo ? `<button class="btn small acc" id="acGo">🔁 ${esc(t("syActGo"))}</button>` : ""}</div>`,
      { wide: true, onOpen: (m, done) => { const b = m.querySelector("#acGo"); if (!b) return;
        const sel = [...m.querySelectorAll("[data-falta]")]; sel.forEach(s => s.onchange = () => { const v = s.value; if (v.startsWith("es:")) sel.forEach(o => { if (o !== s && o.value === v) o.value = ""; }); });      // una base nueva solo puede ser una de las viejas
        b.onclick = () => done({ W: Object.fromEntries(A.map(({ id, c }) => { const q = [...m.querySelectorAll("[data-aw]")].find(z => z.dataset.aw === id), nv = new Map(c.E.flatMap(z => z.L.map(y => [y.n.id, y.n]))), d = { mia: new Set(), quita: new Set(), es: {} };
          q.querySelectorAll("[data-mano]").forEach(r => { if (r.querySelector("input:checked").value === "mia") d.mia.add(r.dataset.mano); }); q.querySelectorAll("[data-falta]").forEach(s => { if (s.value === "quita") d.quita.add(s.dataset.falta); else if (s.value) d.es[s.dataset.falta] = nv.get(s.value.slice(3)); }); return [id, d]; })),
          nuevos: [...m.querySelectorAll("[data-nw]")].filter(i => i.checked).map(i => +i.dataset.nw) }); } });
  }
  /* 4 · guardar: copia y cambio en la misma escritura */
  async function guarda(sid, A, nuevos, D, ws) {
    const now = B.now(), up = {}, tocados = [], hechos = [];
    try {
      const quitar = A.reduce((a, w) => a + D.W[w.id].quita.size, 0); if (quitar && !await confirmBox(t("syActQuitaQ", { n: quitar }), "🗑 " + t("syActQuita"), true)) return;
      const videos = async L => { for (const n of L) if (n.k === "video" && n.yt && !n.vid) { const v = await X.makeVideo(n.yt, n.name); if (v) n.vid = v; } };
      const hoy = await B.get(P("story/w2/" + sid)) || {};
      for (const { id, c } of A) { if (!c.cambia && !D.W[id].quita.size) continue; if (JSON.stringify(hoy[id]) !== JSON.stringify(ws[id])) return toast(t("syActOtroSitio"), true);      // cambiada desde otro sitio mientras se miraba el resumen
        await videos(c.E.flatMap(z => z.L.filter(y => y.est !== "igual").map(y => y.n))); const w = clone(C.aplica(c, D.W[id])); w.updatedAt = now; if (ws[id].createdAt) w.createdAt = ws[id].createdAt;
        up[P(`story/w2/${sid}/${id}`)] = w; up[P(`story/bk/${sid}/${id}`)] = { w: ws[id], at: now }; up[P(`story/bki/${sid}/${id}`)] = now; tocados.push(id); }
      if (tocados.length) { up[P(`story/s/${sid}/updatedAt`)] = now; await B.update("", up); }
      for (const i of D.nuevos) { const w = nuevos[i]; await videos(C.nodos(w)); C.nodos(w).forEach(n => { n.h = C.huella(n); }); hechos.push(await X.newWorldRec(sid, w)); }
    } catch (e) { console.error(e); return toast(t("saveError"), true); }
    if (!tocados.length && !hechos.length) return; refresca(sid, tocados, up);
    const s = S.st[sid] || {}, r = await openModal(`<h2>✔ ${esc(t("syActOk"))}</h2><ul class="syrep"><li>🏝 ${esc(t("syActOkW", { n: tocados.length }))}${hechos.length ? " · ➕ " + hechos.length : ""}</li><li>💾 ${esc(t("syActCopia"))}</li>${s.pub ? `<li class="sywarn">📤 ${esc(t("syActPub"))}</li>` : ""}</ul><div class="mbtns"><button class="btn small" id="acU">↶ ${esc(t("syActDes"))}</button><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
      { onOpen: (m, done) => { m.querySelector("#acU").onclick = () => done("undo"); } });
    if (r === "undo") await deshacer(sid, tocados, hechos, true);
  }
  function refresca(sid, L, up) {
    if (S.sid !== sid) return; L.forEach(id => { const w = up[P(`story/w2/${sid}/${id}`)]; if (w) S.w[id] = w; }); if (S.view === "world" && L.includes(S.wid)) { const et = S.et; clearTimeout(S.timer); X.openWorld(S.wid); if (S.W.et.some(e => e.id === et)) S.et = et; } X.render();
  }
  /* ↶ la etapa vuelve a como estaba antes de la última actualización */
  async function deshacer(sid, L, hechos, ya) {
    if (S.W) await X.saveW(true); const at = (S.bk || {})[L[0]]; if (!ya && !await confirmBox(t("syActUndoQ", { d: at ? fecha(at) : "" }), "↶ " + t("syActDes"), false)) return;
    try {
      const up = {}, now = B.now(); for (const id of L) { const b = await B.get(P(`story/bk/${sid}/${id}`)); if (!b || !b.w) continue; up[P(`story/w2/${sid}/${id}`)] = Object.assign({}, b.w, { updatedAt: now }); up[P(`story/bk/${sid}/${id}`)] = null; up[P(`story/bki/${sid}/${id}`)] = null; }
      vals(hechos).forEach(id => { up[P(`story/w2/${sid}/${id}`)] = null; }); if (!Object.keys(up).length) return toast(t("syActNoCopia"), true);
      if (vals(hechos).length) up[P(`story/s/${sid}/order`)] = vals((S.st[sid] || {}).order).filter(x => !hechos.includes(x)); up[P(`story/s/${sid}/updatedAt`)] = now; await B.update("", up);
      if (S.sid === sid) { vals(hechos).forEach(id => { delete S.w[id]; }); refresca(sid, L, up); } toast("↶ " + t("syActDesOk") + ((S.st[sid] || {}).pub ? " " + t("syActPub") : ""));
    } catch (e) { console.error(e); toast(t("saveError"), true); }
  }
  return { abre, menu, deshacer };
};
