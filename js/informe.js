/* VD Manager · v0.39-b4 · 📊 Informe y revisión de partidas (fase14.md §2.48, parte B). Modelo: Blooket (resumen y ficha) + Formative (tabla).
   - Datos (sin reglas nuevas): teachers/{t}/gamesx/{id} = detalle de la partida, aparte de games/{id} (el resumen) para que el Historial cargue rápido;
     se borra con la partida. Las partidas anteriores a la b4 solo tienen el resumen.
       gamesx/{id} = {v: 1, tabla: bool, rit, mod, gm, q: [{k, l, s, x}], a: {uid: {n, p, s, r: [{k, g, ok, ms, i, tl, nr}]}}}
         q: pregunta k (l = texto corto, s = solución, x = anulada) · a: alumno (n = nombre, p = puesto, s = puntos)
         r: sus respuestas en orden: k = pregunta, g = lo que puso, ok, ms = tiempo, i = intento (1, 2…), tl = aviso de tilde, nr = no contestó (ritmo dirigido), pi = bien escrita, pero con pista (v0.46-b5.1)
       games/{id}.sum = {pct, c, w, h, np, na, ms} (h = con pista; no están en w) (resumen de la clase) y games/{id}.gx = 1 (tiene detalle)
   - Tabla alumnos × preguntas: exacta en ritmo dirigido (una respuesta por pregunta); en contrarreloj y carrera cuenta el PRIMER intento y marca «×N».
     En Partido, Eliminatorias, Tenis y Fleet Hunter no hay tabla (tabla: false); desde la v0.46-b5 sí hay detalle: las respuestas de cada uno, en orden.
   - v0.46-b5 (Alejandro, 29/12): vista «Respuestas» (la barra de cada alumno partida en trozos, uno por respuesta, como en Formative; en ritmo dirigido, una columna por pregunta),
     panel de una respuesta con el comentario del profesor, y ventana del alumno (como en Blooket) con descargar y borrar. Sin reglas nuevas. El comentario se guarda en
       gamesx/{id}/a/{uid}/r/{n}/com = {t, at}   → el informe
       rooms/{pin}/role/{uid}/com/{n}            → la pantalla del alumno mientras la sala siga abierta (solo lo leen él y el profesor)
       students/{sid}/gc/{id}_{n}                → el perfil de quien tiene cuenta (los 30 últimos) = {t, at, q, g, s, ok, pi, tt}
   - Parte pura (navegador y node: pruebas/test-informe.js) → window.INFL · pantalla → window.VDInforme(VDM) → window.INF. */
(function (G) {
  "use strict";
  /* ======================= PARTE PURA ======================= */
  const pct = (c, n) => n ? Math.round(100 * c / n) : null;
  const color = p => p == null ? "" : p >= 80 ? "v" : p >= 60 ? "a" : "r";            // verde ≥ 80 · amarillo 60–79 · rojo < 60
  const lista = o => Array.isArray(o) ? o.filter(x => x != null) : o && typeof o === "object" ? Object.keys(o).sort((a, b) => (+a) - (+b) || (a < b ? -1 : 1)).map(k => o[k]).filter(x => x != null) : [];
  const est = r => r.nr ? "g" : r.ok ? "v" : r.pi ? "p" : "r";                       // p: bien escrita, pero con pista: ni acierto ni fallo, en amarillo (Alejandro, 29/12)
  const COLA = / 💡×\d+$/;                                                            // «camión 💡×2» → «camión»: la bombilla ya va delante
  const nkey = s => String(s == null ? "" : s).trim().toLowerCase().replace(/\s+/g, " ");

  /* gx → modelo del informe */
  function construir(gx) {
    gx = gx || {};
    const Q = lista(gx.q).map(q => ({ k: +q.k, l: q.l || "", s: q.s || "", x: !!q.x, c: 0, w: 0, h: 0, n: 0, nc: 0, nr: [], ok: [], pis: [], mal: {}, multi: 0 }));
    const QK = {}; Q.forEach(q => { QK[q.k] = q; });
    const A = Object.keys(gx.a || {}).map(uid => {
      const a = gx.a[uid] || {}, rs = lista(a.r), cells = {}, lis = [], ns = Object.keys(a.r || {}).filter(n => a.r[n] != null).sort((x, y) => x - y);
      let c = 0, w = 0, h = 0, nr = 0, msT = 0, msN = 0;
      rs.forEach((r, i) => {
        const k = +r.k; if (!(k in QK)) return;
        const cell = cells[k] = cells[k] || { all: [] }; cell.all.push(r); if (!QK[k].x) lis.push({ n: ns[i], k, r });      // lis: sus respuestas en orden (n = dónde están guardadas)
        if (r.nr) { nr++; return; }
        if (r.ok) c++; else if (r.pi) h++; else w++;
        if (r.ms != null && isFinite(r.ms)) { msT += +r.ms; msN++; }
      });
      Object.values(cells).forEach(cell => {
        const ans = cell.all.filter(r => !r.nr); cell.n = ans.length; cell.first = ans[0] || null;
        cell.st = cell.first ? est(cell.first) : "g";
        cell.okLater = !!(cell.first && !cell.first.ok && ans.some(r => r.ok));
      });
      return { uid, n: a.n || "?", av: a.av || "", p: a.p, s: a.s, c, w, h, nr, tot: c + w + h, pct: pct(c, c + w + h + nr), ms: msN ? Math.round(msT / msN) : null, cells, lis };
    });
    A.forEach(a => Q.forEach(q => {
      const cell = a.cells[q.k];
      if (!cell || !cell.first) { q.nr.push(a.n); if (cell) q.nc++; return; }      // v0.45: quien estaba y no contestó cuenta como fallo en los % (quien no estaba, no)
      q.n++; if (cell.n > 1) q.multi++;
      if (cell.first.ok) { q.c++; q.ok.push(a.n); }
      else if (cell.first.pi) { q.h++; q.pis.push(a.n); }
      else { q.w++; const g = cell.first.g == null || cell.first.g === "" ? "—" : String(cell.first.g), key = nkey(g);
        (q.mal[key] = q.mal[key] || { g, who: [] }).who.push(a.n); }
    }));
    Q.forEach(q => { q.pct = pct(q.c, q.n + q.nc); q.malL = Object.values(q.mal).sort((x, y) => y.who.length - x.who.length || (x.g < y.g ? -1 : 1)); });
    const c = A.reduce((s, a) => s + a.c, 0), w = A.reduce((s, a) => s + a.w, 0), h = A.reduce((s, a) => s + a.h, 0), nc = A.reduce((s, a) => s + a.nr, 0);
    const msAll = A.reduce((s, a) => { Object.values(a.cells).forEach(cell => cell.all.forEach(r => { if (!r.nr && r.ms != null && isFinite(r.ms)) { s.t += +r.ms; s.n++; } })); return s; }, { t: 0, n: 0 });
    const rank = A.slice().sort((x, y) => (x.p != null && y.p != null ? x.p - y.p : 0) || (y.pct || 0) - (x.pct || 0) || y.c - x.c || (x.n < y.n ? -1 : 1));
    return { tabla: gx.tabla !== false && Q.length > 0, rit: gx.rit || "", mod: gx.mod || "", q: Q, a: rank, clase: { pct: pct(c, c + w + h + nc), c, w, h, np: A.length, na: c + w + h, ms: msAll.n ? Math.round(msAll.t / msAll.n) : null } };
  }
  /* resumen de la clase desde games/{id} (también de las partidas anteriores a la b4) */
  function resumenDeRec(rec) {
    rec = rec || {};
    if (rec.sum) return Object.assign({ pct: null, c: 0, w: 0, h: 0, np: 0, na: 0, ms: null }, rec.sum);
    const rk = lista(rec.rank).filter(x => x && (x.c != null || x.w != null)), c = rk.reduce((s, x) => s + (+x.c || 0), 0), w = rk.reduce((s, x) => s + (+x.w || 0), 0);
    return { pct: pct(c, c + w), c, w, h: 0, np: lista(rec.rank).length, na: c + w, ms: null };
  }
  /* clasificación del resumen: del detalle si lo hay; si no, de games/{id}.rank */
  function clasificacion(M, rec) {
    if (M && M.a.length) return M.a.map((a, i) => ({ uid: a.uid, n: a.n, av: a.av, p: a.p != null ? a.p : M.mod === "duel" ? "" : i + 1, s: a.s, c: a.c, w: a.w, h: a.h, pct: a.pct }));
    return lista((rec || {}).rank).map((x, i) => { const c = +x.c || 0, w = +x.w || 0; return { n: x.n, p: x.pos != null ? x.pos : i + 1, s: x.s, c, w, pct: x.c != null || x.w != null ? pct(c, c + w) : null }; });
  }
  /* preguntas de la tabla (sin las anuladas); «las más falladas primero» = % de aciertos de menor a mayor (sin respuestas, al final) */
  function preguntas(M, masFalladas) {
    const Q = M.q.filter(q => !q.x);
    if (!masFalladas) return Q;
    return Q.slice().sort((x, y) => (x.pct == null) - (y.pct == null) || (x.pct || 0) - (y.pct || 0) || y.w - x.w || x.k - y.k);
  }
  /* ficha del alumno: sus preguntas (todas o solo las falladas), por nº o por % de fallos de la clase */
  function ficha(M, uid, o) {
    o = o || {};
    const a = M.a.find(x => x.uid === uid); if (!a) return null;
    let rows = M.q.filter(q => !q.x).map(q => ({ q, cell: a.cells[q.k] || null }));
    if (o.solo) rows = rows.filter(r => r.cell && (r.cell.st === "r" || r.cell.st === "p"));
    if (o.orden === "f") { const ord = preguntas(M, true).map(q => q.k); rows.sort((x, y) => ord.indexOf(x.q.k) - ord.indexOf(y.q.k)); }      // v0.45: el mismo orden que la tabla
    return { a, rows };
  }
  /* v0.46-b5 · los trozos de la barra de un alumno: en ritmo dirigido, uno por pregunta y en el mismo orden para todos (sin respuesta = gris); en los demás, sus respuestas en orden.
     {id: para volver a encontrarlo, k, r: la respuesta o null, n: dónde está guardada, st: v | p | r | g} */
  function trozos(M, uid, masFalladas) {
    const a = M.a.find(x => x.uid === uid); if (!a) return [];
    if (M.tabla && M.rit === "dir") return preguntas(M, masFalladas).map(q => { const x = a.lis.find(y => y.k === q.k && !y.r.nr) || a.lis.find(y => y.k === q.k) || null; return { id: "k" + q.k, k: q.k, r: x && x.r, n: x && x.n, st: x ? est(x.r) : "g" }; });
    return a.lis.map(x => ({ id: "n" + x.n, k: x.k, r: x.r, n: x.n, st: est(x.r) }));
  }
  /* sin un alumno: el detalle y el resumen de la partida como si no hubiera jugado (los puestos de detrás suben uno) */
  function sinAlumno(gx, rec, uid) {
    const a = ((gx || {}).a || {})[uid]; if (!a) return { gx, rec };
    const A = {}; Object.keys(gx.a).forEach(u => { if (u !== uid) A[u] = a.p != null && gx.a[u].p > a.p ? Object.assign({}, gx.a[u], { p: gx.a[u].p - 1 }) : gx.a[u]; });
    const g2 = Object.assign({}, gx, { a: A }), R = lista((rec || {}).rank), duel = (rec || {}).mod === "duel", i = duel ? -1 : R.findIndex(x => x.n === a.n && (a.p == null || x.pos == null || +x.pos === +a.p)), j = duel || i >= 0 ? i : R.findIndex(x => x.n === a.n);
    const rank = R.filter((_, k) => k !== j).map(x => j >= 0 && typeof x.pos === "number" && typeof R[j].pos === "number" && x.pos > R[j].pos ? Object.assign({}, x, { pos: x.pos - 1 }) : x);
    return { gx: g2, rec: Object.assign({}, rec, { rank, sum: construir(g2).clase }) };
  }
  /* los comentarios ya guardados, puestos en el detalle recién hecho (al volver a pintar el final o al recargar). Devuelve quiénes se habían borrado */
  function junta(gx, antes) {
    if (!gx || !antes) return []; const A = antes.a || {};
    Object.keys(gx.a || {}).forEach(u => { const v = (A[u] || {}).r || {}, r = gx.a[u].r || {}; Object.keys(v).forEach(n => { if (v[n] && v[n].com && r[n] && +r[n].k === +v[n].k) r[n].com = v[n].com; }); });
    return Object.keys(gx.a || {}).filter(u => !A[u]);
  }
  const comDe = r => r && r.com && r.com.t ? r.com : null;
  const segs = ms => ms == null || !isFinite(ms) ? "—" : (Math.round(ms / 100) / 10).toLocaleString(G.INF_LOC || "es", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " s";
  /* filas para el Excel: Resumen · Tabla · Respuestas. T(clave) = texto de la app */
  function filasExcel(M, rec, T, head) {
    const S = M ? M.clase : resumenDeRec(rec), cl = clasificacion(M, rec), num = v => v == null ? "" : v, hP = !!(M && M.clase.h), marca = r => r.ok ? "✔" : r.pi ? "💡" : "✘";
    const res = [[head || ""], [], [T("infPctClase"), num(S.pct) === "" ? "" : S.pct + " %"], ["✔", S.c], ...(hP ? [["💡 " + T("sqPis"), S.h]] : []), ["✘", S.w], [T("infAlumnos"), S.np], [T("infRespuestas"), S.na], [T("infTiempoMedio"), S.ms == null ? "" : +(S.ms / 1000).toFixed(1)], [],
      ["#", T("name"), T("pts"), "✔", ...(hP ? ["💡 " + T("sqPis")] : []), "✘", "%"], ...cl.map(x => [x.p, x.n, num(x.s), x.c, ...(hP ? [x.h || 0] : []), x.w, num(x.pct)])];
    const out = { Resumen: res };
    if (M && M.tabla) {
      const Q = preguntas(M, false);
      out.Tabla = [[T("name"), "%", ...Q.map(q => (q.k + 1) + ". " + q.l)], ["% " + T("infClase"), num(S.pct), ...Q.map(q => num(q.pct))],
        ...M.a.map(a => [a.n, num(a.pct), ...Q.map(q => { const c = a.cells[q.k]; return !c || c.st === "g" ? "" : marca(c.first) + (c.n > 1 ? " ×" + c.n : ""); })])];
      const rr = [[T("name"), "#", T("question"), T("infRespuesta"), "✔/✘", T("infSolucion"), T("infTiempoS"), T("infIntento"), T("infTilde"), T("rsComent")]];
      M.a.forEach(a => Q.slice().sort((x, y) => x.k - y.k).forEach(q => { const c = a.cells[q.k]; if (!c) return;
        c.all.forEach(r => rr.push([a.n, q.k + 1, q.l, r.nr ? "" : r.g == null ? "" : String(r.g), r.nr ? T("infSinResp") : marca(r), q.s, r.ms == null || r.nr ? "" : +(r.ms / 1000).toFixed(1), r.i || 1, r.tl ? "⚠" : "", (comDe(r) || {}).t || ""])); }));
      out.Respuestas = rr;
    } else if (M && M.a.length) {
      const QK = {}; M.q.forEach(q => { QK[q.k] = q; });      // partidos: cada uno, sus respuestas en orden
      out.Respuestas = [[T("name"), "#", T("question"), T("infRespuesta"), "✔/✘", T("infSolucion"), T("infTiempoS"), T("rsComent")]]; M.a.forEach(a => a.lis.forEach((x, i) => out.Respuestas.push([a.n, i + 1, ...celdas(x, QK[x.k], T)])));
    }
    return out;
  }
  const celdas = (x, q, T) => { const r = x.r; return [q.l, r.nr || r.g == null ? "" : String(r.g), r.nr ? T("infSinResp") : r.ok ? "✔" : r.pi ? "💡" : "✘", q.s, r.ms == null || r.nr ? "" : +(r.ms / 1000).toFixed(1), (comDe(r) || {}).t || ""]; };
  /* el informe de un alumno: sus totales y sus respuestas en orden */
  function filasAlumno(M, uid, T, head) {
    const a = M.a.find(x => x.uid === uid); if (!a) return {}; const QK = {}; M.q.forEach(q => { QK[q.k] = q; });
    return { Resumen: [[head || ""], [], [T("name"), a.n], ...(a.p != null ? [[T("position"), a.p]] : []), ...(a.s != null ? [[T("pts"), a.s]] : []), ["%", a.pct == null ? "" : a.pct], ["✔", a.c], ...(a.h ? [["💡 " + T("sqPis"), a.h]] : []), ["✘", a.w], [T("infRespuestas"), a.tot], [T("infTiempoMedio"), a.ms == null ? "" : +(a.ms / 1000).toFixed(1)]],
      Respuestas: [["#", T("question"), T("infRespuesta"), "✔/✘", T("infSolucion"), T("infTiempoS"), T("rsComent")], ...a.lis.map((x, i) => [i + 1, ...celdas(x, QK[x.k], T)])] };
  }
  const L = { pct, color, lista, construir, resumenDeRec, clasificacion, preguntas, ficha, segs, filasExcel, filasAlumno, trozos, sinAlumno, junta, comDe };
  G.INFL = L;
  if (typeof module !== "undefined" && module.exports) module.exports = L;

  /* ======================= PANTALLA ======================= */
  G.VDInforme = function (V) {
    const { esc, t, toast, openModal } = V;
    const ST = { M: null, rec: null, gx: null, tab: "res", mf: false, uid: null, solo: false, orden: "n", back: null };
    const box = () => document.getElementById("infBox");
    const bar = (c, w, h) => G.SEQ.barra(c, w, "infbar", h), cara = av => av && V.avImg ? V.avImg(av) : "";      // v0.46-b4: anillo, barra con los números dentro y avatares, como en Blooket
    const big = (p, l, h, n) => `<div class="infbig ${color(p)}"><div class="sqani" style="--p:${p == null ? 0 : p}${h ? ";--q:" + G.SEQ.tramo(p || 0, h, n) : ""}${p == null ? ";--badF:var(--ln)" : ""}"><b${p === 100 ? ' class="c"' : ""}>${esc(pctTxt(p))}</b></div><span>${esc(l)}</span></div>`;
    const pctTxt = p => p == null ? "—" : p + " %";
    const tile = (ico, v, l, cls) => `<div class="inftile ${cls || ""}"><b>${ico} ${esc(String(v))}</b><span>${esc(l)}</span></div>`;

    /* abrir(o): o = {gx, rec, title, sub, file, copy (texto de 📋), extra (HTML del resumen), nota (clave del aviso sin detalle), onClose;
       v0.46-b5: id = la partida · pin() = la sala, si sigue abierta con esta partida · borra() → Promise: borrar la partida entera · cambia(): se ha borrado un alumno} */
    function abrir(o) {
      const de = o.nav && box() ? ST.back : document.activeElement; cerrar(true);
      G.INF_LOC = V.locale ? V.locale() : "es";
      ST.gx = o.gx || null; ST.rec = o.rec || {}; ST.M = ST.gx ? construir(ST.gx) : null; ST.tab = "res"; ST.mf = false; ST.uid = null; ST.o = o; ST.cx = cxDe(o, () => { ST.gx = ST.cx.gx; ST.rec = ST.cx.rec; ST.M = ST.cx.M; pintar(); }); if (o.en && ST.M) { if (o.en.uid) ST.uid = o.en.uid; else if (o.en.tab === "tab" && ST.M.tabla) ST.tab = "tab"; else if (o.en.tab === "rsp") ST.tab = "rsp"; }
      ST.back = de;
      const d = document.createElement("div"); d.id = "infBox"; d.className = "infbox"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "infT");
      document.body.append(d); document.body.classList.add("infopen");
      ST.key = e => { if (e.key === "Escape" && box() && !document.querySelector("#modal.on") && !PA) { e.stopPropagation(); e.preventDefault(); cerrar(); } };
      document.addEventListener("keydown", ST.key, true);              // en el documento: al cambiar de pestaña se vuelve a pintar y el foco se pierde
      pintar();
      const x = d.querySelector("#infX"); if (x) x.focus({ preventScroll: true });
      if (ST.uid) { const u = ST.uid; ST.uid = null; verAlumno(ST.cx, u); }
    }
    function cerrar(silent) {
      cierraPanel(); const d = box(); if (ST.key) { document.removeEventListener("keydown", ST.key, true); ST.key = null; } if (!d) return; d.remove(); document.body.classList.remove("infopen");
      if (!silent) { const f = ST.o && ST.o.onClose; if (ST.back && ST.back.focus) try { ST.back.focus({ preventScroll: true }); } catch (e) {} if (f) f(); }
    }
    function pintar() {
      const d = box(); if (!d) return;
      const M = ST.M, o = ST.o, hasT = !!(M && M.tabla), dir = hasT && M.rit === "dir", hasR = !!(M && M.a.length);
      /* en ritmo dirigido, «Respuestas» ya va por preguntas: es la tabla. En los demás hay las dos: las respuestas de cada uno en orden y la tabla por preguntas */
      const tabs = [["res", "📊 " + t("infResumen")], ...(hasR ? [["rsp", "🧩 " + t("rsTit")]] : []), ...(hasT && !dir ? [["tab", "🔲 " + t("infTabla")]] : [])]; if (dir && ST.tab === "tab") ST.tab = "rsp"; if (!tabs.some(x => x[0] === ST.tab)) ST.tab = "res";
      d.innerHTML = `<div class="infhead"><button class="btn small" id="infX" aria-label="${esc(t("close"))}">✕</button>${o.nav && G.NAV ? G.NAV.html("hist", o.nav) : ""}
          <div class="inftt"><h2 id="infT">📊 ${esc(o.title || t("infTitle"))}</h2><div class="muted">${esc(o.sub || "")}</div></div>
          ${o.copy ? `<button class="btn small" id="infCopy">📋 ${esc(t("copy"))}</button>` : ""}<button class="btn small acc" id="infXls">⬇ ${esc(t("infExcel"))}</button>${o.borra ? `<button class="btn small bad" id="infDel" title="${esc(t("rsBorraP"))}" aria-label="${esc(t("rsBorraP"))}">🗑</button>` : ""}</div>
        <div class="subtabs inftabs" role="tablist">${tabs.map(([k, l]) => `<button class="tab${ST.tab === k ? " on" : ""}" role="tab" aria-selected="${ST.tab === k}" data-inft="${k}">${esc(l)}</button>`).join("")}</div>
        <div class="infbody" id="infBody">${ST.tab === "tab" ? tablaHTML() : ST.tab === "rsp" ? respHTML(ST.cx) : resumenHTML()}</div>`;
      d.querySelector("#infX").onclick = () => cerrar();
      d.querySelector("#infXls").onclick = () => excel(filasExcel(ST.M, ST.rec, k => t(k), cab(ST.o)), ST.o.file);
      const dl = d.querySelector("#infDel"); if (dl) dl.onclick = async () => { if (await G.confirmTop(t("historyDel"), t("delete"))) { await o.borra(); o.borrada = true; cerrar(); toast(t("rsBorrada")); } };
      const cp = d.querySelector("#infCopy"); if (cp) cp.onclick = () => V.copyText(o.copy);
      d.querySelectorAll("[data-inft]").forEach(b => b.onclick = () => { ST.tab = b.dataset.inft; pintar(); const f = d.querySelector(`[data-inft="${ST.tab}"]`); if (f) f.focus({ preventScroll: true }); });
      cablea(d, ST.cx);
      d.querySelectorAll("[data-infq]").forEach(b => b.onclick = () => verPregunta(+b.dataset.infq));
      d.querySelectorAll("[data-infc]").forEach(b => b.onclick = () => { const [u, k] = b.dataset.infc.split("|"), z = trozos(ST.M, u).find(x => x.k === +k); if (z) verTrozo(ST.cx, u, z.id); else verPregunta(+k); });      // sin responder: lo que ha puesto la clase
      const sg = d.querySelector("#infSug"); if (sg && G.SUG) G.SUG.pinta(sg, o.sug);                                       // 16C
      const mf = d.querySelector("#infMf"); if (mf) mf.onchange = () => { ST.mf = mf.checked; ST.cx.mf = ST.mf; pintar(); };
    }
    function resumenHTML() {
      const M = ST.M, S = M ? M.clase : resumenDeRec(ST.rec), cl = clasificacion(M, ST.rec);
      return `<div class="infsum">${big(S.pct, t("infPctClase"), S.h, S.na)}
          <div class="inftiles">${tile("✔", S.c, t("infCorrectas", { n: S.c }), "v")}${S.h ? tile("💡", S.h, t("sqPis"), "p") : ""}${tile("✘", S.w, t("infIncorrectas", { n: S.w }), "r")}${tile("👥", S.np, t("infAlumnos", { n: S.np }))}${tile("📝", S.na, t("infRespuestas", { n: S.na }))}${tile("⏱", segs(S.ms), t("infTiempoMedio"))}</div></div>
        ${ST.o.extra || ""}${ST.o.sug ? `<div id="infSug"></div>` : ""}
        ${M || !ST.o.nota ? "" : `<p class="muted inftip">${esc(t(ST.o.nota))}</p>`}
        ${cl.length ? `<h3>${esc(t("infClasif"))}</h3><table class="rtab infrank sqrk"><tr><th>#</th><th>${esc(t("name"))}</th><th>%</th><th>✔ / ✘</th><th>${esc(t("pts"))}</th></tr>
          ${cl.map(x => `<tr${x.uid ? ` class="infrow" data-infu="${esc(x.uid)}" tabindex="0" title="${esc(t("infVerFicha"))}"` : ""}><td>${esc(String(x.p == null ? "" : x.p))}${typeof x.p === "number" ? ".º" : ""}</td><td class="sqal">${cara(x.av)}<b>${esc(x.n)}</b></td><td>${G.SEQ.aro(x.pct)}</td>
            <td class="infbc">${bar(x.c || 0, x.w || 0, x.h)}</td><td class="sqpt">${x.s == null ? "" : esc(String(x.s))}</td></tr>`).join("")}</table>
          ${M ? `<p class="muted inftip">${esc(t("infTocaAlumno"))}</p>` : ""}` : ""}`;
    }
    function tablaHTML() {
      const M = ST.M, Q = preguntas(M, ST.mf);
      return `<div class="row inftools"><label class="fcopt"><input type="checkbox" id="infMf"${ST.mf ? " checked" : ""}> ${esc(t("infMasFalladas"))}</label><span class="sp"></span>
          <span class="infleg"><i class="v"></i> ≥ 80 % <i class="a"></i> 60–79 % <i class="r"></i> &lt; 60 % ${M.clase.h ? `<i class="p"></i> 💡 ${esc(t("sqPis"))} ` : ""}<i class="g"></i> ${esc(t("infSinResp"))}</span></div>
        ${M.rit && M.rit !== "dir" ? `<p class="muted inftip">${esc(t("infPrimerIntento"))}</p>` : ""}
        <div class="gridWrap"><table class="rg inftab"><tr><th class="st">${esc(t("name"))}</th><th class="infpc">%</th>${Q.map(q => `<th class="qh infqn" data-infq="${q.k}" title="${esc((q.k + 1) + ". " + q.l)}">${q.k + 1}</th>`).join("")}</tr>
          <tr class="infmed"><td class="st">${esc(t("sqMedia"))}</td><td class="infpc ${color(M.clase.pct)}">${esc(pctTxt(M.clase.pct))}</td>${Q.map(q => `<td class="infqh ${color(q.pct)}" data-infq="${q.k}" tabindex="0" title="${esc((q.k + 1) + ". " + q.l)}" aria-label="${q.k + 1}: ${esc(pctTxt(q.pct))}">${esc(pctTxt(q.pct))}</td>`).join("")}</tr>
          ${M.a.map(a => `<tr><td class="st infrow" data-infu="${esc(a.uid)}" tabindex="0">${cara(a.av)}${esc(a.n)}</td><td class="infpc ${color(a.pct)}">${esc(pctTxt(a.pct))}</td>${Q.map(q => { const c = a.cells[q.k], st = c ? c.st : "g";
            return `<td class="gc infc ${st}" data-infc="${esc(a.uid)}|${q.k}" tabindex="0" aria-label="${esc(a.n + " · " + (q.k + 1) + ": " + (st === "g" ? t("infSinResp") : signo(st)))}">${st === "g" ? "" : signo(st)}${c && c.n > 1 ? `<small>×${c.n}</small>` : ""}</td>`; }).join("")}</tr>`).join("")}</table></div>
        <p class="muted inftip">${esc(t("infTablaH"))}</p>`;
    }
    /* ---------- v0.46-b5 · «Respuestas»: la barra partida, el panel de una respuesta y la ventana del alumno ----------
       cx = una partida abierta: {gx, rec, M, o: lo que da la partida (id, pin, título…), mf: las más falladas primero, alCambiar: volver a pintar} */
    const QK = (M, k) => M.q.find(q => q.k === k) || { l: "", s: "", k };
    const cxDe = (o, alCambiar) => ({ o, gx: o.gx || null, rec: o.rec || {}, M: o.gx ? construir(o.gx) : null, mf: false, alCambiar });
    const signo = st => ({ v: "✔", p: "💡", r: "✘" })[st] || "–", esDir = M => M.tabla && M.rit === "dir", puso = r => !r || r.nr ? t("infSinResp") : r.g == null || r.g === "" ? "—" : r.pi && !r.ok ? String(r.g).replace(COLA, "") : String(r.g);
    const sobra = (r, q) => !!(r && (r.ok || (r.pi && nkey(puso(r)) === nkey(q.s))));      // escrita igual que la solución: no hace falta repetirla
    function respHTML(cx) {
      const M = cx.M, dir = esDir(M), Q = dir ? preguntas(M, cx.mf) : [];
      const pz = (a, z, i) => `<button type="button" class="rsz ${z.st}${comDe(z.r) ? " com" : ""}" data-rz="${esc(a.uid)}|${z.id}" title="${esc((dir ? z.k + 1 : i + 1) + ". " + QK(M, z.k).l)}" aria-label="${esc(`${a.n} · ${dir ? z.k + 1 : i + 1}: ${QK(M, z.k).l} · ${signo(z.st)}${comDe(z.r) ? " · 💬" : ""}`)}">${signo(z.st)}</button>`;
      return `<div class="row inftools">${dir ? `<label class="fcopt"><input type="checkbox" id="infMf"${cx.mf ? " checked" : ""}> ${esc(t("infMasFalladas"))}</label>` : ""}<span class="muted rsay">${esc(t(dir ? "rsAyudaD" : "rsAyuda"))}</span></div>
        <div class="rsw${dir ? " dir" : ""}" style="--n:${Q.length || 1}">
          ${dir ? `<div class="rsf med"><div class="rsn"><b>${esc(t("sqMedia"))}</b></div><div class="rst">${G.SEQ.aro(M.clase.pct)}</div><div class="rsb">${Q.map(q => `<button type="button" class="rsm infqh ${color(q.pct)}" data-infq="${q.k}" title="${esc((q.k + 1) + ". " + q.l)}" aria-label="${q.k + 1}: ${esc(pctTxt(q.pct))}"><b>${q.k + 1}</b><small>${q.pct == null ? "—" : q.pct + "%"}</small></button>`).join("")}</div></div>` : ""}
          ${M.a.map(a => `<div class="rsf"><button type="button" class="rsn" data-infu="${esc(a.uid)}" title="${esc(t("infVerFicha"))}">${cara(a.av)}<b>${esc(a.n)}</b></button><div class="rst">${G.SEQ.aro(a.pct)}<span><b class="infok">✔ ${a.c}</b>${a.h ? `<b class="pisT">💡 ${a.h}</b>` : ""}<b class="rsko">✘ ${a.w}</b></span></div><div class="rsb">${trozos(M, a.uid, cx.mf).map((z, i) => pz(a, z, i)).join("") || `<span class="muted">${esc(t("infSinResp"))}</span>`}</div></div>`).join("")}</div>`;
    }
    /* pulsar un trozo → el panel; pulsar un alumno → su ventana (también con el teclado) */
    function cablea(d, cx) {
      d.querySelectorAll("[data-rz]").forEach(b => b.onclick = () => { const [u, id] = b.dataset.rz.split("|"); verTrozo(cx, u, id); });
      d.querySelectorAll("[data-infu]").forEach(b => { const ve = () => { if (cx.M && cx.M.a.some(a => a.uid === b.dataset.infu)) verAlumno(cx, b.dataset.infu); }; b.onclick = ve; if (b.tagName !== "BUTTON") b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ve(); } }; });
    }
    /* la vista «Respuestas» dentro de la pantalla final de la partida */
    function monta(el, o) {
      const cx = cxDe(o, () => pinta()), pinta = () => { if (!el.isConnected || !cx.M) return; el.innerHTML = respHTML(cx); cablea(el, cx); el.querySelectorAll("[data-infq]").forEach(b => b.onclick = () => verPregunta(+b.dataset.infq, cx)); const mf = el.querySelector("#infMf"); if (mf) mf.onchange = () => { cx.mf = mf.checked; pinta(); }; };
      pinta(); return cx;
    }

    /* ---------- el panel de una respuesta: pregunta, lo que puso, la correcta y el comentario del profesor ---------- */
    let PA = null;      // {cx, uid, id, el, k: teclas, de: dónde estaba el foco}
    function cierraPanel() { if (!PA) return; const p = PA; PA = null; document.removeEventListener("keydown", p.k, true); p.el.remove(); document.body.classList.remove("rsab"); document.querySelectorAll(".rsz.sel").forEach(x => x.classList.remove("sel")); if (p.de && p.de.isConnected) try { p.de.focus({ preventScroll: true }); } catch (e) {} }
    function verTrozo(cx, uid, id) {
      if (!PA) {
        const el = document.createElement("aside"); el.id = "rsPan"; el.className = "rspan"; el.setAttribute("role", "dialog"); el.setAttribute("aria-labelledby", "rsPanT");
        const k = e => { if (document.querySelector(".slpanel.conf")) return; const escribe = e.target.closest && e.target.closest("textarea"); if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cierraPanel(); } else if (!escribe && /^Arrow/.test(e.key)) { const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; e.preventDefault(); e.stopPropagation(); mueve(s[0], s[1]); } };
        PA = { el, k, de: document.activeElement }; document.body.append(el); document.body.classList.add("rsab"); document.addEventListener("keydown", k, true);
      }
      Object.assign(PA, { cx, uid, id }); pintaPanel(); const x = PA.el.querySelector("#rsPanX"); if (x && !PA.el.contains(document.activeElement)) x.focus({ preventScroll: true });
    }
    function mueve(dq, da) {
      const { cx, uid, id } = PA, L = trozos(cx.M, uid, cx.mf), i = L.findIndex(z => z.id === id);
      if (dq) { const z = L[i + dq]; if (z) verTrozo(cx, uid, z.id); return; }
      const A = cx.M.a, a = A[A.findIndex(x => x.uid === uid) + da]; if (!a) return; const L2 = trozos(cx.M, a.uid, cx.mf), z = esDir(cx.M) ? L2.find(x => x.id === id) : L2.find(x => x.st === "r") || L2.find(x => x.st === "p") || L2[0]; if (z) verTrozo(cx, a.uid, z.id);
    }
    const cuentaDe = uid => (V.students() || []).find(s => s.au && s.au[uid]) || null;
    function pintaPanel() {
      const { cx, uid, id, el } = PA, M = cx.M, a = M.a.find(x => x.uid === uid), L = trozos(M, uid, cx.mf), i = L.findIndex(z => z.id === id), z = L[i]; if (!a || !z) return cierraPanel();
      const q = QK(M, z.k), r = z.r, com = comDe(r), A = M.a, ia = A.indexOf(a), dir = esDir(M), pin = cx.o.pin && cx.o.pin(), cta = cuentaDe(uid);
      document.querySelectorAll(".rsz.sel").forEach(x => x.classList.remove("sel")); document.querySelectorAll(`[data-rz="${CSS.escape(uid)}|${id}"]`).forEach(x => { x.classList.add("sel"); if (x.offsetParent) x.scrollIntoView({ block: "nearest", inline: "nearest" }); });
      const fl = (at, v, dis, l) => `<button type="button" class="btn small" ${at}="${v}"${dis ? " disabled" : ""} aria-label="${esc(l)}" title="${esc(l)}">${v < 0 ? "‹" : "›"}</button>`;
      el.innerHTML = `<div class="rsph"><div class="rsnav">${fl("data-pq", -1, i < 1, t("rsAntP"))}<b id="rsPanT">${esc(dir ? t("rsPreg", { n: z.k + 1 }) : t("rsRespN", { n: i + 1, total: L.length }))}</b>${fl("data-pq", 1, i >= L.length - 1, t("rsSigP"))}</div><button type="button" class="btn small" id="rsPanX" aria-label="${esc(t("close"))}">✕</button>
          <div class="rsnav al">${fl("data-pa", -1, ia < 1, t("rsAntA"))}<b>${cara(a.av)}${esc(a.n)}</b>${fl("data-pa", 1, ia >= A.length - 1, t("rsSigA"))}</div></div>
        <div class="rspb"><p class="rsq">${esc(q.l)}</p>
          <div class="rsr ${z.st}"><small>${esc(t("rsSu"))}</small><b>${signo(z.st)} ${esc(puso(r))}</b>${z.st === "p" ? `<span>${esc(t("rsPista"))}</span>` : ""}${r && r.tl ? `<span>⚠ ${esc(t("accentSlip"))}</span>` : ""}</div>
          ${!sobra(r, q) ? `<div class="rsr v"><small>${esc(t("infSolucion"))}</small><b>${esc(q.s)}</b></div>` : ""}
          <p class="muted rsdat">${r && !r.nr && r.ms != null ? "⏱ " + esc(segs(r.ms)) : ""}${r && r.i > 1 ? " · " + esc(t("infIntento")) + " " + r.i : ""}${q.pct != null && M.tabla ? ` · ${esc(t("infClase"))} ${esc(pctTxt(q.pct))}` : ""}</p>
          ${r ? `<div class="rsco"><label for="rsTx">💬 ${esc(t("rsComPara", { name: a.n }))}</label>${com ? `<p class="rsya">✔ ${esc(t("rsEnviado"))} · ${esc(new Date(com.at).toLocaleString(V.locale(), { dateStyle: "short", timeStyle: "short" }))}</p>` : ""}
            <textarea class="field w" id="rsTx" rows="3" maxlength="300" placeholder="${esc(t("rsComPh"))}">${esc(com ? com.t : "")}</textarea>
            <div class="rsfr">${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" class="chip" data-rsfr="${n}">${esc(t("rsF" + n))}</button>`).join("")}</div>
            <p class="muted">${esc(t(cta ? (pin ? "rsLlega1" : "rsLlega4") : pin ? "rsLlega2" : "rsLlega3"))}</p>
            <div class="row">${com ? `<button type="button" class="btn small" id="rsBo">🗑 ${esc(t("rsBorraCom"))}</button>` : ""}<span class="sp"></span><button type="button" class="btn acc" id="rsEn">${esc(t(com ? "rsCambia" : "rsEnvia"))} ➤</button></div></div>` : ""}</div>`;
      const $ = s => el.querySelector(s); $("#rsPanX").onclick = cierraPanel;
      el.querySelectorAll("[data-pq]").forEach(b => b.onclick = () => mueve(+b.dataset.pq, 0)); el.querySelectorAll("[data-pa]").forEach(b => b.onclick = () => mueve(0, +b.dataset.pa));
      const tx = $("#rsTx"); if (!tx) return;
      el.querySelectorAll("[data-rsfr]").forEach(b => b.onclick = () => { const s = tx.value.trim(); tx.value = (s ? s + " " : "") + b.textContent; tx.focus(); });
      const manda = async v => { if (!v && !com) { tx.focus(); return; } const ok = await comenta(cx, uid, z, q, v); if (ok) { toast(t(v ? "rsEnviado" : "rsComBorrado")); if (PA && PA.cx === cx && PA.uid === uid && PA.id === id) pintaPanel(); } };
      $("#rsEn").onclick = () => manda(tx.value.trim().slice(0, 300)); if ($("#rsBo")) $("#rsBo").onclick = () => manda(""); tx.onkeydown = e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); manda(tx.value.trim().slice(0, 300)); } };
    }
    /* guardar (o borrar) el comentario: en el informe, en la pantalla del alumno si la sala sigue abierta y en su perfil si tiene cuenta */
    async function comenta(cx, uid, z, q, txt) {
      const B = V.B, id = cx.o.id, r = z.r, com = txt ? { t: txt, at: B.now() } : null, antes = r.com; if (!id || cx.o.borrada) { toast(t("rsBorrada"), true); return false; }
      if (com) r.com = com; else delete r.com;
      try { await B.set(`teachers/${V.user.uid}/gamesx/${id}/a/${uid}/r/${z.n}/com`, com); } catch (e) { console.error(e); if (antes) r.com = antes; else delete r.com; toast(t("saveError"), true); return false; }
      const pin = cx.o.pin && cx.o.pin(), cta = cuentaDe(uid), al = com ? { t: txt, at: com.at, q: String(q.l || "").slice(0, 200), g: puso(r).slice(0, 200), s: String(q.s || "").slice(0, 200), ok: !!r.ok, ...(r.pi && !r.ok ? { pi: 1 } : {}), tt: String(cx.o.title || "").slice(0, 80) } : null; let mal = false;
      if (pin) try { await B.set(`rooms/${pin}/role/${uid}/com/${z.n}`, al); } catch (e) { console.error(e); mal = !cta; }
      if (cta) try {
        const clave = `${id}_${z.n}`, gc = Object.assign({}, cta.gc), upd = { [clave]: al }; if (al) gc[clave] = al; else delete gc[clave];
        Object.keys(gc).sort((x, y) => gc[y].at - gc[x].at).slice(30).forEach(k => { upd[k] = null; }); await B.update(`students/${cta.sid}/gc`, upd);
      } catch (e) { console.error(e); mal = true; }
      if (mal) toast(t("rsNoLlega"), true); document.querySelectorAll(`[data-rz="${CSS.escape(uid)}|${CSS.escape(z.id)}"]`).forEach(b => b.classList.toggle("com", !!com)); if (AL && AL.cx === cx && AL.uid === uid) AL.pinta(); return true;
    }

    /* ---------- la ventana del alumno (como en Blooket): anillo, totales, sus respuestas, descargar y borrar ---------- */
    let AL = null;      // {cx, uid, orden, pinta}
    function verAlumno(cx, uid) {
      if (!cx.M || !cx.M.a.some(x => x.uid === uid)) return; cierraPanel();
      openModal(`<div id="rsAl"></div>`, { wide: true, onOpen: (m, done) => {
        const w = m.querySelector("#rsAl"); AL = { cx, uid, orden: "n" };
        const pinta = AL.pinta = () => {
          const M = cx.M, a = M.a.find(x => x.uid === uid); if (!a || !w.isConnected) return; const Z = trozos(M, uid).map((z, i) => ({ z, i })), PO = { r: 0, g: 1, p: 2, v: 3 }, L = AL.orden === "f" ? Z.slice().sort((x, y) => PO[x.z.st] - PO[y.z.st] || x.i - y.i) : Z;
          w.innerHTML = `<div class="rsah">${cara(a.av)}<div><h2>${esc(a.n)}</h2><p class="muted">${esc([a.p != null ? t("rsPuesto", { n: a.p }) : "", a.s != null ? a.s + " " + t("pts") : "", cx.o.title].filter(Boolean).join(" · "))}</p></div></div>
            <div class="infsum">${big(a.pct, t("sqAcer"), a.h, a.tot + a.nr)}<div class="inftiles">${tile("✔", a.c, t("infCorrectas", { n: a.c }), "v")}${a.h ? tile("💡", a.h, t("sqPis"), "p") : ""}${tile("✘", a.w, t("infIncorrectas", { n: a.w }), "r")}${tile("📝", a.tot, t("infTotal"))}${tile("⏱", segs(a.ms), t("infTiempoMedio"))}</div></div>
            <div class="row inftools"><select class="field" id="rsOrd" aria-label="${esc(t("infOrden"))}"><option value="n">${esc(t("rsOrdN"))}</option><option value="f"${AL.orden === "f" ? " selected" : ""}>${esc(t("rsOrdF"))}</option></select><span class="sp"></span>
              <button type="button" class="btn small bad" id="rsDel">🗑 ${esc(t("rsBorra"))}</button><button type="button" class="btn small acc" id="rsBaja">⬇ ${esc(t("rsBaja"))}</button></div>
            <div class="inflist">${L.map(({ z, i }) => { const q = QK(M, z.k), r = z.r, com = comDe(r); return `<div class="infit ${z.st}"><div class="infitn">${esDir(M) ? z.k + 1 : i + 1}</div><div class="infitb"><b>${esc(q.l)}</b><div class="rsch ${z.st}">${signo(z.st)} ${esc(puso(r))}${r && r.tl ? " · ⚠ " + esc(t("accentSlip")) : ""}</div>${!sobra(r, q) ? `<div class="rsch bien">${esc(t("infSolucion"))}: ${esc(q.s)}</div>` : ""}${com ? `<div class="rscm">💬 ${esc(com.t)}</div>` : ""}</div>
              <div class="infitt"><small>${r && !r.nr ? esc(segs(r.ms)) : ""}</small>${r ? `<button type="button" class="btn small" data-rsco="${z.id}" aria-label="${esc(t(com ? "rsCambia" : "rsComenta"))}" title="${esc(t(com ? "rsCambia" : "rsComenta"))}">💬</button>` : ""}</div></div>`; }).join("") || `<p class="muted">${esc(t("infNada"))}</p>`}</div>`;
          const o = w.querySelector("#rsOrd"); o.onchange = () => { AL.orden = o.value; pinta(); };
          w.querySelectorAll("[data-rsco]").forEach(b => b.onclick = () => verTrozo(cx, uid, b.dataset.rsco));
          w.querySelector("#rsBaja").onclick = () => excel(filasAlumno(M, uid, k => t(k), cab(cx.o)), (cx.o.file || "partida") + "-" + a.n);
          w.querySelector("#rsDel").onclick = async () => { if (!await G.confirmTop(t("rsBorraQ", { name: a.n }), t("rsBorra"))) return; if (await borraAlumno(cx, uid)) { done(null); toast(t("rsBorrado")); } };
        }; pinta();
      } }).then(() => { AL = null; cierraPanel(); });
    }
    async function borraAlumno(cx, uid) {
      const B = V.B, id = cx.o.id, x = sinAlumno(cx.gx, cx.rec, uid), T = `teachers/${V.user.uid}/`; if (!id || cx.o.borrada) { toast(t("rsBorrada"), true); return false; }
      try { await B.set(T + `gamesx/${id}/a/${uid}`, null); const u = {}; Object.keys(x.gx.a).forEach(k => { if (x.gx.a[k].p !== cx.gx.a[k].p) u[`${k}/p`] = x.gx.a[k].p; }); if (Object.keys(u).length) await B.update(T + `gamesx/${id}/a`, u); await B.update(T + "games/" + id, { rank: x.rec.rank, sum: x.rec.sum }); } catch (e) { console.error(e); toast(t("saveError"), true); return false; }
      const pin = cx.o.pin && cx.o.pin(), cta = cuentaDe(uid); if (pin) B.set(`rooms/${pin}/role/${uid}/com`, null).catch(() => {});
      if (cta && cta.gc) { const u = {}; Object.keys(cta.gc).forEach(k => { if (k.startsWith(id + "_")) u[k] = null; }); if (Object.keys(u).length) B.update(`students/${cta.sid}/gc`, u).catch(() => {}); }
      cx.gx = x.gx; cx.rec = x.rec; cx.o.gx = x.gx; cx.o.rec = x.rec; cx.M = construir(x.gx); if (cx.alCambiar) cx.alCambiar(); if (cx.o.cambia) cx.o.cambia(uid); return true;
    }

    /* ---------- lo que ve el alumno: los comentarios de su profe ---------- */
    const comentarios = L => `<div class="rscl">${L.map(c => `<div class="rscv ${c.ok ? "v" : c.pi ? "p" : "r"}"><p class="rscm">💬 ${esc(c.t)}</p><b>${esc(c.q)}</b><div class="rsch ${c.ok ? "v" : c.pi ? "p" : "r"}">${c.ok ? "✔" : c.pi ? "💡" : "✘"} ${esc(c.g)}</div>${c.ok || (c.pi && nkey(c.g) === nkey(c.s)) ? "" : `<div class="rsch bien">${esc(t("infSolucion"))}: ${esc(c.s)}</div>`}<small class="muted">${esc([c.tt, c.at ? new Date(c.at).toLocaleDateString(V.locale()) : ""].filter(Boolean).join(" · "))}</small></div>`).join("")}</div>`;
    const orden = o => Object.values(o || {}).filter(c => c && c.t).sort((x, y) => (y.at || 0) - (x.at || 0));
    /* en la sala: un botón abajo cuando llega uno; al pulsarlo, la lista. Devuelve cómo dejar de escuchar */
    function escucha(pin, uid) {
      let L = [], vistos = 0, b = null, ab = null; const quita = () => { if (b) b.remove(); b = null; };
      const abre = () => { vistos = Math.max(vistos, ...L.map(c => c.at || 0)); pinta(); openModal(`<h2>💬 ${esc(t("cmTit"))}</h2>${comentarios(L)}<div class="mbtns"><button class="btn acc" data-close>${esc(t("close"))}</button></div>`, { onOpen: (m, done) => { ab = done; } }); };
      const pinta = () => { if (!L.length) return quita(); if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "cmBot"; b.onclick = abre; document.body.append(b); } const n = L.filter(c => (c.at || 0) > vistos).length; b.className = "btn acc cmbot" + (n ? " nuevo" : ""); b.innerHTML = `💬 ${esc(t("cmBot"))}${n ? ` <b>${n}</b>` : ""}`; };
      const off = V.B.on(`rooms/${pin}/role/${uid}/com`, v => { L = orden(v); pinta(); }); return () => { quita(); if (ab) ab(null); try { off(); } catch (e) {} };      // fallo 92: si empieza otra partida con la ventana abierta, se cierra sola (tapaba la pregunta)
    }
    function verPregunta(k, cx) {
      const M = (cx || ST.cx).M, q = M.q.find(x => x.k === k); if (!q) return;
      openModal(`<h2>${k + 1}. ${esc(q.l)}</h2><p>${esc(t("infSolucion"))}: <b class="infok">${esc(q.s)}</b> · <span class="infp ${color(q.pct)}">${esc(pctTxt(q.pct))}</span> (✔ ${q.c} · ✘ ${q.w}${q.multi ? " · " + esc(t("infVarios", { n: q.multi })) : ""})</p>
        <h3>✔ ${esc(t("infCorrectas"))} (${q.c})</h3><p>${q.ok.map(esc).join(", ") || "—"}</p>
        ${q.h ? `<h3>💡 ${esc(t("sqPis"))} (${q.h})</h3><p>${q.pis.map(esc).join(", ")}</p>` : ""}
        <h3>✘ ${esc(t("infIncorrectas"))} (${q.w})</h3>${q.malL.length ? `<table class="rtab"><tr><th>${esc(t("infRespuesta"))}</th><th>#</th><th>${esc(t("whoFailed"))}</th></tr>${q.malL.map(x => `<tr><td><b>${esc(x.g)}</b></td><td>${x.who.length}</td><td>${x.who.map(esc).join(", ")}</td></tr>`).join("")}</table>` : "<p>—</p>"}
        ${q.nr.length ? `<h3>— ${esc(t("infSinResp"))} (${q.nr.length})</h3><p>${q.nr.map(esc).join(", ")}</p>` : ""}
        ${M.rit && M.rit !== "dir" ? `<p class="muted" style="font-size:var(--t13)">${esc(t("infPrimerIntento"))}</p>` : ""}
        <div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`, { wide: true });
    }
    const cab = o => (o.title || "") + (o.sub ? " · " + o.sub : "");
    async function excel(F, file) {
      const name = "informe-" + String(file || "partida").replace(/[^\w\-]+/g, "-").slice(0, 60);
      try {
        await V.loadScript("xlsx");
        const wb = XLSX.utils.book_new();
        Object.entries(F).forEach(([n, aoa]) => { const ws = XLSX.utils.aoa_to_sheet(aoa); ws["!cols"] = (n === "Respuestas" ? aoa[0] : aoa[2] || aoa[0] || []).map((h, i) => ({ wch: n === "Respuestas" && [t("question"), t("infRespuesta"), t("infSolucion"), t("rsComent")].includes(h) ? 30 : i === 0 ? 22 : 12 })); XLSX.utils.book_append_sheet(wb, ws, t("infHoja_" + n).slice(0, 31)); });
        XLSX.writeFile(wb, name + ".xlsx");
      } catch (e) {                                                      // sin conexión no carga la librería: CSV de la hoja principal
        console.error(e); const rows = F.Respuestas || F.Resumen, q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
        V.download(new Blob(["\ufeff" + rows.map(r => r.map(q).join(";")).join("\n")], { type: "text/csv" }), name + ".csv"); toast(t("infXlsFail"), true);
      }
    }
    return { abrir, cerrar, abierto: () => !!box(), monta, alumno: (o, uid) => verAlumno(cxDe(o), uid), comentarios, escucha, _st: ST };
  };
})(typeof window !== "undefined" ? window : globalThis);
