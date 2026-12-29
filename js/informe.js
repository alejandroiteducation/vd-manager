/* VD Manager · v0.39-b4 · 📊 Informe y revisión de partidas (fase14.md §2.48, parte B). Modelo: Blooket (resumen y ficha) + Formative (tabla).
   - Datos (sin reglas nuevas): teachers/{t}/gamesx/{id} = detalle de la partida, aparte de games/{id} (el resumen) para que el Historial cargue rápido;
     se borra con la partida. Las partidas anteriores a la b4 solo tienen el resumen.
       gamesx/{id} = {v: 1, tabla: bool, rit, mod, gm, q: [{k, l, s, x}], a: {uid: {n, p, s, r: [{k, g, ok, ms, i, tl, nr}]}}}
         q: pregunta k (l = texto corto, s = solución, x = anulada) · a: alumno (n = nombre, p = puesto, s = puntos)
         r: sus respuestas en orden: k = pregunta, g = lo que puso, ok, ms = tiempo, i = intento (1, 2…), tl = aviso de tilde, nr = no contestó (ritmo dirigido)
       games/{id}.sum = {pct, c, w, np, na, ms} (resumen de la clase) y games/{id}.gx = 1 (tiene detalle)
   - Tabla alumnos × preguntas: exacta en ritmo dirigido (una respuesta por pregunta); en contrarreloj y carrera cuenta el PRIMER intento y marca «×N».
     En Partido, Eliminatorias, Tenis y Fleet Hunter no hay tabla (tabla: false).
   - Parte pura (navegador y node: pruebas/test-informe.js) → window.INFL · pantalla → window.VDInforme(VDM) → window.INF. */
(function (G) {
  "use strict";
  /* ======================= PARTE PURA ======================= */
  const pct = (c, n) => n ? Math.round(100 * c / n) : null;
  const color = p => p == null ? "" : p >= 80 ? "v" : p >= 60 ? "a" : "r";            // verde ≥ 80 · amarillo 60–79 · rojo < 60
  const lista = o => Array.isArray(o) ? o.filter(x => x != null) : o && typeof o === "object" ? Object.keys(o).sort((a, b) => (+a) - (+b) || (a < b ? -1 : 1)).map(k => o[k]).filter(x => x != null) : [];
  const nkey = s => String(s == null ? "" : s).trim().toLowerCase().replace(/\s+/g, " ");

  /* gx → modelo del informe */
  function construir(gx) {
    gx = gx || {};
    const Q = lista(gx.q).map(q => ({ k: +q.k, l: q.l || "", s: q.s || "", x: !!q.x, c: 0, w: 0, n: 0, nc: 0, nr: [], ok: [], mal: {}, multi: 0 }));
    const QK = {}; Q.forEach(q => { QK[q.k] = q; });
    const A = Object.keys(gx.a || {}).map(uid => {
      const a = gx.a[uid] || {}, rs = lista(a.r), cells = {};
      let c = 0, w = 0, nr = 0, msT = 0, msN = 0;
      rs.forEach(r => {
        const k = +r.k; if (!(k in QK)) return;
        const cell = cells[k] = cells[k] || { all: [] }; cell.all.push(r);
        if (r.nr) { nr++; return; }
        if (r.ok) c++; else w++;
        if (r.ms != null && isFinite(r.ms)) { msT += +r.ms; msN++; }
      });
      Object.values(cells).forEach(cell => {
        const ans = cell.all.filter(r => !r.nr); cell.n = ans.length; cell.first = ans[0] || null;
        cell.st = cell.first ? (cell.first.ok ? "v" : "r") : "g";
        cell.okLater = !!(cell.first && !cell.first.ok && ans.some(r => r.ok));
      });
      return { uid, n: a.n || "?", av: a.av || "", p: a.p, s: a.s, c, w, nr, tot: c + w, pct: pct(c, c + w + nr), ms: msN ? Math.round(msT / msN) : null, cells };
    });
    A.forEach(a => Q.forEach(q => {
      const cell = a.cells[q.k];
      if (!cell || !cell.first) { q.nr.push(a.n); if (cell) q.nc++; return; }      // v0.45: quien estaba y no contestó cuenta como fallo en los % (quien no estaba, no)
      q.n++; if (cell.n > 1) q.multi++;
      if (cell.first.ok) { q.c++; q.ok.push(a.n); }
      else { q.w++; const g = cell.first.g == null || cell.first.g === "" ? "—" : String(cell.first.g), key = nkey(g);
        (q.mal[key] = q.mal[key] || { g, who: [] }).who.push(a.n); }
    }));
    Q.forEach(q => { q.pct = pct(q.c, q.n + q.nc); q.malL = Object.values(q.mal).sort((x, y) => y.who.length - x.who.length || (x.g < y.g ? -1 : 1)); });
    const c = A.reduce((s, a) => s + a.c, 0), w = A.reduce((s, a) => s + a.w, 0), nc = A.reduce((s, a) => s + a.nr, 0);
    const msAll = A.reduce((s, a) => { Object.values(a.cells).forEach(cell => cell.all.forEach(r => { if (!r.nr && r.ms != null && isFinite(r.ms)) { s.t += +r.ms; s.n++; } })); return s; }, { t: 0, n: 0 });
    const rank = A.slice().sort((x, y) => (x.p != null && y.p != null ? x.p - y.p : 0) || (y.pct || 0) - (x.pct || 0) || y.c - x.c || (x.n < y.n ? -1 : 1));
    return { tabla: gx.tabla !== false && Q.length > 0, rit: gx.rit || "", q: Q, a: rank, clase: { pct: pct(c, c + w + nc), c, w, np: A.length, na: c + w, ms: msAll.n ? Math.round(msAll.t / msAll.n) : null } };
  }
  /* resumen de la clase desde games/{id} (también de las partidas anteriores a la b4) */
  function resumenDeRec(rec) {
    rec = rec || {};
    if (rec.sum) return Object.assign({ pct: null, c: 0, w: 0, np: 0, na: 0, ms: null }, rec.sum);
    const rk = lista(rec.rank).filter(x => x && (x.c != null || x.w != null)), c = rk.reduce((s, x) => s + (+x.c || 0), 0), w = rk.reduce((s, x) => s + (+x.w || 0), 0);
    return { pct: pct(c, c + w), c, w, np: lista(rec.rank).length, na: c + w, ms: null };
  }
  /* clasificación del resumen: del detalle si lo hay; si no, de games/{id}.rank */
  function clasificacion(M, rec) {
    if (M && M.a.length) return M.a.map((a, i) => ({ uid: a.uid, n: a.n, av: a.av, p: a.p != null ? a.p : i + 1, s: a.s, c: a.c, w: a.w, pct: a.pct }));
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
    if (o.solo) rows = rows.filter(r => r.cell && r.cell.st === "r");
    if (o.orden === "f") { const ord = preguntas(M, true).map(q => q.k); rows.sort((x, y) => ord.indexOf(x.q.k) - ord.indexOf(y.q.k)); }      // v0.45: el mismo orden que la tabla
    return { a, rows };
  }
  const segs = ms => ms == null || !isFinite(ms) ? "—" : (Math.round(ms / 100) / 10).toLocaleString(G.INF_LOC || "es", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " s";
  /* filas para el Excel: Resumen · Tabla · Respuestas. T(clave) = texto de la app */
  function filasExcel(M, rec, T, head) {
    const S = M ? M.clase : resumenDeRec(rec), cl = clasificacion(M, rec), num = v => v == null ? "" : v;
    const res = [[head || ""], [], [T("infPctClase"), num(S.pct) === "" ? "" : S.pct + " %"], ["✔", S.c], ["✘", S.w], [T("infAlumnos"), S.np], [T("infRespuestas"), S.na], [T("infTiempoMedio"), S.ms == null ? "" : +(S.ms / 1000).toFixed(1)], [],
      ["#", T("name"), T("pts"), "✔", "✘", "%"], ...cl.map(x => [x.p, x.n, num(x.s), x.c, x.w, num(x.pct)])];
    const out = { Resumen: res };
    if (M && M.tabla) {
      const Q = preguntas(M, false);
      out.Tabla = [[T("name"), "%", ...Q.map(q => (q.k + 1) + ". " + q.l)], ["% " + T("infClase"), num(S.pct), ...Q.map(q => num(q.pct))],
        ...M.a.map(a => [a.n, num(a.pct), ...Q.map(q => { const c = a.cells[q.k]; return !c || c.st === "g" ? "" : (c.st === "v" ? "✔" : "✘") + (c.n > 1 ? " ×" + c.n : ""); })])];
      const rr = [[T("name"), "#", T("question"), T("infRespuesta"), "✔/✘", T("infSolucion"), T("infTiempoS"), T("infIntento"), T("infTilde")]];
      M.a.forEach(a => Q.slice().sort((x, y) => x.k - y.k).forEach(q => { const c = a.cells[q.k]; if (!c) return;
        c.all.forEach(r => rr.push([a.n, q.k + 1, q.l, r.nr ? "" : r.g == null ? "" : String(r.g), r.nr ? T("infSinResp") : r.ok ? "✔" : "✘", q.s, r.ms == null || r.nr ? "" : +(r.ms / 1000).toFixed(1), r.i || 1, r.tl ? "⚠" : ""])); }));
      out.Respuestas = rr;
    }
    return out;
  }
  const L = { pct, color, lista, construir, resumenDeRec, clasificacion, preguntas, ficha, segs, filasExcel };
  G.INFL = L;
  if (typeof module !== "undefined" && module.exports) module.exports = L;

  /* ======================= PANTALLA ======================= */
  G.VDInforme = function (V) {
    const { esc, t, toast, openModal } = V;
    const ST = { M: null, rec: null, gx: null, tab: "res", mf: false, uid: null, solo: false, orden: "n", back: null };
    const box = () => document.getElementById("infBox");
    const bar = (c, w) => G.SEQ.barra(c, w, "infbar"), cara = av => av && V.avImg ? V.avImg(av) : "";      // v0.46-b4: anillo, barra con los números dentro y avatares, como en Blooket
    const big = (p, l, av) => `<div class="infbig ${color(p)}"><div class="sqani" style="--p:${p == null ? 0 : p}${p == null ? ";--badF:var(--ln)" : ""}"><b${p === 100 ? ' class="c"' : ""}>${esc(pctTxt(p))}</b></div><span>${cara(av)}${esc(l)}</span></div>`;
    const pctTxt = p => p == null ? "—" : p + " %";
    const tile = (ico, v, l, cls) => `<div class="inftile ${cls || ""}"><b>${ico} ${esc(String(v))}</b><span>${esc(l)}</span></div>`;

    /* abrir(o): o = {gx, rec, title, sub, file, copy (texto de 📋), extra (HTML del resumen), nota (clave del aviso sin detalle), onClose} */
    function abrir(o) {
      const de = o.nav && box() ? ST.back : document.activeElement; cerrar(true);
      G.INF_LOC = V.locale ? V.locale() : "es";
      ST.gx = o.gx || null; ST.rec = o.rec || {}; ST.M = ST.gx ? construir(ST.gx) : null; ST.tab = "res"; ST.mf = false; ST.uid = null; ST.solo = false; ST.orden = "n"; ST.o = o; if (o.en && ST.M) { if (o.en.uid && ST.M.a.some(a => a.uid === o.en.uid)) { ST.uid = o.en.uid; ST.tab = "alu"; } else if (o.en.tab === "tab" && ST.M.tabla) ST.tab = "tab"; }
      ST.back = de;
      const d = document.createElement("div"); d.id = "infBox"; d.className = "infbox"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "infT");
      document.body.append(d); document.body.classList.add("infopen");
      ST.key = e => { if (e.key === "Escape" && box() && !document.querySelector("#modal.on")) { e.stopPropagation(); e.preventDefault(); cerrar(); } };
      document.addEventListener("keydown", ST.key, true);              // en el documento: al cambiar de pestaña se vuelve a pintar y el foco se pierde
      pintar();
      const x = d.querySelector("#infX"); if (x) x.focus({ preventScroll: true });
    }
    function cerrar(silent) {
      const d = box(); if (ST.key) { document.removeEventListener("keydown", ST.key, true); ST.key = null; } if (!d) return; d.remove(); document.body.classList.remove("infopen");
      if (!silent) { const f = ST.o && ST.o.onClose; if (ST.back && ST.back.focus) try { ST.back.focus({ preventScroll: true }); } catch (e) {} if (f) f(); }
    }
    function pintar() {
      const d = box(); if (!d) return;
      const M = ST.M, o = ST.o, hasT = !!(M && M.tabla);
      const tabs = [["res", "📊 " + t("infResumen")], ...(hasT ? [["tab", "🔲 " + t("infTabla")]] : []), ...(ST.uid ? [["alu", "👤 " + ((M.a.find(a => a.uid === ST.uid) || {}).n || "")]] : [])];
      d.innerHTML = `<div class="infhead"><button class="btn small" id="infX" aria-label="${esc(t("close"))}">✕</button>${o.nav && G.NAV ? G.NAV.html("hist", o.nav) : ""}
          <div class="inftt"><h2 id="infT">📊 ${esc(o.title || t("infTitle"))}</h2><div class="muted">${esc(o.sub || "")}</div></div>
          ${o.copy ? `<button class="btn small" id="infCopy">📋 ${esc(t("copy"))}</button>` : ""}<button class="btn small acc" id="infXls">⬇ ${esc(t("infExcel"))}</button></div>
        <div class="subtabs inftabs" role="tablist">${tabs.map(([k, l]) => `<button class="tab${ST.tab === k ? " on" : ""}" role="tab" aria-selected="${ST.tab === k}" data-inft="${k}">${esc(l)}</button>`).join("")}</div>
        <div class="infbody" id="infBody">${ST.tab === "tab" && hasT ? tablaHTML() : ST.tab === "alu" && ST.uid ? fichaHTML() : resumenHTML()}</div>`;
      d.querySelector("#infX").onclick = () => cerrar();
      d.querySelector("#infXls").onclick = () => excel();
      const cp = d.querySelector("#infCopy"); if (cp) cp.onclick = () => V.copyText(o.copy);
      d.querySelectorAll("[data-inft]").forEach(b => b.onclick = () => { ST.tab = b.dataset.inft; pintar(); const f = d.querySelector(`[data-inft="${ST.tab}"]`); if (f) f.focus({ preventScroll: true }); });
      d.querySelectorAll("[data-infu]").forEach(b => b.onclick = () => { if (!ST.M || !ST.M.a.some(a => a.uid === b.dataset.infu)) return; ST.uid = b.dataset.infu; ST.tab = "alu"; ST.solo = false; pintar(); });
      d.querySelectorAll("[data-infq]").forEach(b => b.onclick = () => verPregunta(+b.dataset.infq));
      d.querySelectorAll("[data-infc]").forEach(b => b.onclick = () => { const [u, k] = b.dataset.infc.split("|"); verCasilla(u, +k); });
      const sg = d.querySelector("#infSug"); if (sg && G.SUG) G.SUG.pinta(sg, o.sug);                                       // 16C
      const mf = d.querySelector("#infMf"); if (mf) mf.onchange = () => { ST.mf = mf.checked; pintar(); };
      const so = d.querySelector("#infSolo"); if (so) so.onchange = () => { ST.solo = so.value === "f"; pintar(); };
      const or = d.querySelector("#infOrd"); if (or) or.onchange = () => { ST.orden = or.value; pintar(); };
    }
    function resumenHTML() {
      const M = ST.M, S = M ? M.clase : resumenDeRec(ST.rec), cl = clasificacion(M, ST.rec);
      return `<div class="infsum">${big(S.pct, t("infPctClase"))}
          <div class="inftiles">${tile("✔", S.c, t("infCorrectas"), "v")}${tile("✘", S.w, t("infIncorrectas"), "r")}${tile("👥", S.np, t("infAlumnos"))}${tile("📝", S.na, t("infRespuestas"))}${tile("⏱", L.segs(S.ms), t("infTiempoMedio"))}</div></div>
        ${ST.o.extra || ""}${ST.o.sug ? `<div id="infSug"></div>` : ""}
        ${M || !ST.o.nota ? "" : `<p class="muted inftip">${esc(t(ST.o.nota))}</p>`}
        ${cl.length ? `<h3>${esc(t("infClasif"))}</h3><table class="rtab infrank sqrk"><tr><th>#</th><th>${esc(t("name"))}</th><th>%</th><th>✔ / ✘</th><th>${esc(t("pts"))}</th></tr>
          ${cl.map(x => `<tr${x.uid ? ` class="infrow" data-infu="${esc(x.uid)}" tabindex="0" title="${esc(t("infVerFicha"))}"` : ""}><td>${esc(String(x.p))}${typeof x.p === "number" ? ".º" : ""}</td><td class="sqal">${cara(x.av)}<b>${esc(x.n)}</b></td><td>${G.SEQ.aro(x.pct)}</td>
            <td class="infbc">${bar(x.c || 0, x.w || 0)}</td><td class="sqpt">${x.s == null ? "" : esc(String(x.s))}</td></tr>`).join("")}</table>
          ${M ? `<p class="muted inftip">${esc(t("infTocaAlumno"))}</p>` : ""}` : ""}`;
    }
    function tablaHTML() {
      const M = ST.M, Q = preguntas(M, ST.mf);
      return `<div class="row inftools"><label class="fcopt"><input type="checkbox" id="infMf"${ST.mf ? " checked" : ""}> ${esc(t("infMasFalladas"))}</label><span class="sp"></span>
          <span class="infleg"><i class="v"></i> ≥ 80 % <i class="a"></i> 60–79 % <i class="r"></i> &lt; 60 % <i class="g"></i> ${esc(t("infSinResp"))}</span></div>
        ${M.rit && M.rit !== "dir" ? `<p class="muted inftip">${esc(t("infPrimerIntento"))}</p>` : ""}
        <div class="gridWrap"><table class="rg inftab"><tr><th class="st">${esc(t("name"))}</th><th class="infpc">%</th>${Q.map(q => `<th class="qh infqn" data-infq="${q.k}" title="${esc((q.k + 1) + ". " + q.l)}">${q.k + 1}</th>`).join("")}</tr>
          <tr class="infmed"><td class="st">${esc(t("sqMedia"))}</td><td class="infpc ${color(M.clase.pct)}">${esc(pctTxt(M.clase.pct))}</td>${Q.map(q => `<td class="infqh ${color(q.pct)}" data-infq="${q.k}" tabindex="0" title="${esc((q.k + 1) + ". " + q.l)}" aria-label="${q.k + 1}: ${esc(pctTxt(q.pct))}">${esc(pctTxt(q.pct))}</td>`).join("")}</tr>
          ${M.a.map(a => `<tr><td class="st infrow" data-infu="${esc(a.uid)}" tabindex="0">${cara(a.av)}${esc(a.n)}</td><td class="infpc ${color(a.pct)}">${esc(pctTxt(a.pct))}</td>${Q.map(q => { const c = a.cells[q.k], st = c ? c.st : "g";
            return `<td class="gc infc ${st}" data-infc="${esc(a.uid)}|${q.k}" tabindex="0" aria-label="${esc(a.n + " · " + (q.k + 1) + ": " + (st === "v" ? "✔" : st === "r" ? "✘" : t("infSinResp")))}">${st === "v" ? "✔" : st === "r" ? "✘" : ""}${c && c.n > 1 ? `<small>×${c.n}</small>` : ""}</td>`; }).join("")}</tr>`).join("")}</table></div>
        <p class="muted inftip">${esc(t("infTablaH"))}</p>`;
    }
    function fichaHTML() {
      const F = ficha(ST.M, ST.uid, { solo: ST.solo, orden: ST.orden }); if (!F) return "";
      const a = F.a;
      return `<div class="infsum">${big(a.pct, (a.p ? a.p + ".º · " : "") + a.n, a.av)}
          <div class="inftiles">${tile("✔", a.c, t("infCorrectas"), "v")}${tile("✘", a.w, t("infIncorrectas"), "r")}${tile("📝", a.tot, t("infTotal"))}${tile("⏱", L.segs(a.ms), t("infTiempoMedio"))}</div></div>
        <div class="row inftools"><select class="field" id="infSolo" aria-label="${esc(t("infMostrar"))}"><option value="t"${ST.solo ? "" : " selected"}>${esc(t("infTodas"))}</option><option value="f"${ST.solo ? " selected" : ""}>${esc(t("infSoloFalladas"))}</option></select>
          <select class="field" id="infOrd" aria-label="${esc(t("infOrden"))}"><option value="n"${ST.orden === "n" ? " selected" : ""}>${esc(t("infPorNum"))}</option><option value="f"${ST.orden === "f" ? " selected" : ""}>${esc(t("infPorFallos"))}</option></select></div>
        <div class="inflist">${F.rows.map(({ q, cell }) => { const st = cell ? cell.st : "g", r = cell && cell.first;
          return `<div class="infit ${st}"><div class="infitn">${q.k + 1}</div><div class="infitb"><div><b>${esc(q.l)}</b> <span class="muted">· ${esc(t("infClase"))} ${esc(pctTxt(q.pct))}</span></div>
            ${r ? `<div>${esc(t("infRespuesta"))}: <b class="${st === "v" ? "infok" : "infko"}">${esc(r.g == null || r.g === "" ? "—" : String(r.g))}</b>${r.tl ? " · ⚠ " + esc(t("accentSlip")) : ""}${cell.n > 1 ? " · ×" + cell.n + (cell.okLater ? " (" + esc(t("infLuegoBien")) + ")" : "") : ""}</div>` : `<div class="muted">${esc(t("infSinResp"))}</div>`}
            ${st !== "v" ? `<div>${esc(t("infSolucion"))}: <b class="infok">${esc(q.s)}</b></div>` : ""}</div>
            <div class="infitt">${st === "v" ? "✔" : st === "r" ? "✘" : "—"}<small>${r ? esc(L.segs(r.ms)) : ""}</small></div></div>`; }).join("") || `<p class="muted">${esc(t("infNada"))}</p>`}</div>`;
    }
    function verCasilla(uid, k) {
      const M = ST.M, a = M.a.find(x => x.uid === uid), q = M.q.find(x => x.k === k); if (!a || !q) return;
      const c = a.cells[k], ans = c ? c.all.filter(r => !r.nr) : [];
      openModal(`<h2>${esc(a.n)} · ${k + 1}</h2><p><b>${esc(q.l)}</b></p>
        ${ans.length ? ans.map(r => `<div class="infans ${r.ok ? "v" : "r"}"><div>${ans.length > 1 ? esc(t("infIntento")) + " " + (r.i || 1) + " · " : ""}${esc(t("infRespuesta"))}: <b>${esc(r.g == null || r.g === "" ? "—" : String(r.g))}</b> ${r.ok ? "✔" : "✘"}</div>
          <div class="muted">⏱ ${esc(L.segs(r.ms))}${r.tl ? " · ⚠ " + esc(t("accentSlip")) : ""}</div></div>`).join("") : `<p class="muted">${esc(t("infSinResp"))}</p>`}
        <p>${esc(t("infSolucion"))}: <b class="infok">${esc(q.s)}</b></p>
        <div class="mbtns"><button class="btn small" id="infGoU">👤 ${esc(t("infVerFicha"))}</button><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`,
        { onOpen: (m, done) => { m.querySelector("#infGoU").onclick = () => { done(null); ST.uid = uid; ST.tab = "alu"; pintar(); }; } });
    }
    function verPregunta(k) {
      const M = ST.M, q = M.q.find(x => x.k === k); if (!q) return;
      openModal(`<h2>${k + 1}. ${esc(q.l)}</h2><p>${esc(t("infSolucion"))}: <b class="infok">${esc(q.s)}</b> · <span class="infp ${color(q.pct)}">${esc(pctTxt(q.pct))}</span> (✔ ${q.c} · ✘ ${q.w}${q.multi ? " · " + esc(t("infVarios", { n: q.multi })) : ""})</p>
        <h3>✔ ${esc(t("infCorrectas"))} (${q.c})</h3><p>${q.ok.map(esc).join(", ") || "—"}</p>
        <h3>✘ ${esc(t("infIncorrectas"))} (${q.w})</h3>${q.malL.length ? `<table class="rtab"><tr><th>${esc(t("infRespuesta"))}</th><th>#</th><th>${esc(t("whoFailed"))}</th></tr>${q.malL.map(x => `<tr><td><b>${esc(x.g)}</b></td><td>${x.who.length}</td><td>${x.who.map(esc).join(", ")}</td></tr>`).join("")}</table>` : "<p>—</p>"}
        ${q.nr.length ? `<h3>— ${esc(t("infSinResp"))} (${q.nr.length})</h3><p>${q.nr.map(esc).join(", ")}</p>` : ""}
        ${M.rit && M.rit !== "dir" ? `<p class="muted" style="font-size:var(--t13)">${esc(t("infPrimerIntento"))}</p>` : ""}
        <div class="mbtns"><button class="btn small acc" data-close>${esc(t("close"))}</button></div>`, { wide: true });
    }
    async function excel() {
      const o = ST.o, head = (o.title || "") + (o.sub ? " · " + o.sub : "");
      const F = filasExcel(ST.M, ST.rec, k => t(k), head), name = "informe-" + String(o.file || "partida").replace(/[^\w\-]+/g, "-").slice(0, 60);
      try {
        await V.loadScript("xlsx");
        const wb = XLSX.utils.book_new();
        Object.entries(F).forEach(([n, aoa]) => { const ws = XLSX.utils.aoa_to_sheet(aoa); ws["!cols"] = (aoa[2] || aoa[0] || []).map((_, i) => ({ wch: i === 0 ? 22 : n === "Respuestas" && (i === 2 || i === 3 || i === 5) ? 30 : 12 })); XLSX.utils.book_append_sheet(wb, ws, t("infHoja_" + n).slice(0, 31)); });
        XLSX.writeFile(wb, name + ".xlsx");
      } catch (e) {                                                      // sin conexión no carga la librería: CSV de la hoja principal
        console.error(e); const rows = F.Respuestas || F.Resumen, q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
        V.download(new Blob(["\ufeff" + rows.map(r => r.map(q).join(";")).join("\n")], { type: "text/csv" }), name + ".csv"); toast(t("infXlsFail"), true);
      }
    }
    return { abrir, cerrar, abierto: () => !!box(), _st: ST };
  };
})(typeof window !== "undefined" ? window : globalThis);
