/* VD Manager · v0.45-b2 · 📋 Tabla (actividad de clase; fase14f.md §2, 14F-3). Se baja la primera vez que hace falta (CL.tabla(), en js/clase.js).
   Los datos y las cuentas están en js/tablero.js (norm, cuenta, valida): {esq, cols: ["ser", "estar"], filas: [{t: "yo", c: [{t: "soy"}, {t: "estoy", d: 1}]}], modo: "arrastra" | "escribe", tildes}
     casilla: t = lo que va dentro (varias válidas con «|»; vacía = sin hueco) · d = ya puesta (modelo)
   TABLA.montar(el, act, o) = lo mismo que TABLERO.montar (repartir, reintentar, comprobar, destruir, estado, momento, fichas)
     arrastra: la tarjeta se arrastra a su casilla o se toca y luego se toca la casilla. Dos formas iguales («tenía») valen en las dos casillas
     escribe:  Intro pasa a la casilla de debajo. Al 2.º fallo sale la primera letra; al 3.º, la respuesta (no cuenta como acierto): nadie se queda atascado
   TABLA.html(E, u) y TABLA.wire(el, E, u) = la tabla del editor · TABLA.elige(u) = qué listas de Flashcards se importan */
(function (root) {
  "use strict";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), TB = () => root.TABLERO, str = v => v == null ? "" : String(v).trim();
  /* comparar: sin mayúsculas ni espacios de más; las tildes siempre distinguen dos tarjetas (hablo / habló) y, al escribir, solo si «Las tildes cuentan». La ñ no es una tilde */
  const llano = s => str(s).toLowerCase().normalize("NFC").replace(/[¡!¿?.]+/g, "").replace(/\s+/g, " ").trim(), sinTilde = s => llano(s).replace(/[áéíóú]/g, c => "aeiou"["áéíóú".indexOf(c)]);
  const VALE = s => str(s).split("|").map(str).filter(Boolean), una = s => VALE(s)[0] || "";
  /* fallo 68: lo que va entre paréntesis («es (formal)») es opcional, también en las tablas ya guardadas */
  const VALEN = s => VALE(s).flatMap(v => /\(/.test(v) ? [v, str(v.replace(/\s*\([^)]*\)/g, " ")), str(v.replace(/[()]/g, ""))] : [v]).filter(Boolean);
  /* escribir: null = mal · "" = bien · "tilde" = bien, pero con la tilde mal. El encabezado de la fila («yo soy») se puede poner o no */
  function corrige(v, casilla, fila, tildes) {
    const x = llano(v), f = llano(fila); if (!x) return null; const V = [x]; if (f && x.startsWith(f + " ")) V.push(x.slice(f.length + 1)); const T = VALEN(casilla);
    if (T.some(a => V.includes(llano(a)))) return ""; return !tildes && T.some(a => V.some(y => sinTilde(y) === sinTilde(a))) ? "tilde" : null;
  }
  const cabe = (tarjeta, casilla) => { const A = VALEN(tarjeta).map(llano); return VALEN(casilla).some(b => A.includes(llano(b))); };

  function montar(el, act, o) {
    o = o || {}; const X = TB().norm("tabla", act.x), corr = o.corr || X.corr, momento = corr === "momento", escribe = X.modo === "escribe", sonido = o.sonido != null ? o.sonido : X.sonido, tx = (k, p) => o.tx ? o.tx(k, p) : k, seed0 = o.semilla || (Date.now() % 100000) + 1;
    const S = { fin: false, sel: null }; el.classList.add("tb", "tb-tabla"); el.classList.toggle("esc", escribe);
    const key = (r, c) => "c" + r + "." + c, res = () => ({ aciertos: S.H.filter(h => h.st === "ok").length, total: S.H.length, fallos: S.fallos, intentos: S.intentos, ms: Date.now() - S.t0, porPareja: Object.assign({}, S.pp) }), snd = k => { if (sonido) TB().beep(k); }, cambio = () => { if (o.onCambio) o.onCambio(res()); };
    const bump = h => { S.pp[h.k] = (S.pp[h.k] || 0) + 1; }, jugada = (ok, h) => { S.intentos++; if (!ok) { S.fallos++; bump(h); } snd(ok ? "ok" : "bad"); if (o.onJugada) o.onJugada({ ok, key: h.k }); cambio(); };
    const acaba = () => { if (S.fin || !S.H.every(h => h.st === "ok" || h.st === "vis")) return; S.fin = true; snd("win"); el.classList.add("tb-fin"); if (o.onFin) setTimeout(() => o.onFin(res()), 600); };
    const hueco = k => S.H.find(h => h.k === k), ficha = id => S.F.find(f => f.id === id), dentro = h => S.F.find(f => f.en === h.k), $c = k => el.querySelector(`[data-k="${k}"]`);

    function empezar(seed) {
      Object.assign(S, { t0: Date.now(), fallos: 0, intentos: 0, pp: {}, fin: false, sel: null, H: [], F: [] }); el.classList.remove("tb-fin");
      X.filas.forEach((f, r) => f.c.forEach((z, c) => { if (z.t && !z.d) S.H.push({ k: key(r, c), r, c, t: z.t, st: "", v: "", n: 0 }); }));
      if (!escribe) S.F = TB().barajar(S.H.map((h, i) => ({ id: "f" + i, t: una(h.t), en: null })), TB().rng(seed));
      el.innerHTML = `<div class="tbt"><div class="tbt-w"><div class="tbt-g" role="table" style="--c:${X.cols.length}">${`<div class="tbt-h esq" role="columnheader">${esc(X.esq)}</div>` + X.cols.map(c => `<div class="tbt-h" role="columnheader">${esc(c)}</div>`).join("")}${X.filas.map((f, r) => `<div class="tbt-f" role="rowheader">${esc(f.t)}</div>` + f.c.map((z, c) => !z.t ? `<div class="tbt-n" role="cell"></div>` : z.d ? `<div class="tbt-d" role="cell">${esc(una(z.t))}</div>` : `<div class="tbt-c" role="cell" data-k="${key(r, c)}"></div>`).join("")).join("")}</div></div>${escribe ? "" : `<div class="tbt-p" aria-label="${esc(tx("tbPalabras"))}"></div>`}</div>`;
      S.H.forEach(pinta); monton(); medir(); cambio();
    }
    const nombre = h => [X.filas[h.r].t, X.cols[h.c]].filter(Boolean).join(" · ");
    function pinta(h) {
      const d = $c(h.k); if (!d) return; d.className = "tbt-c" + (h.st ? " " + h.st : "") + (h.mal ? " bad" : ""); const cerrada = h.st === "ok" || h.st === "vis";
      if (escribe) {
        if (cerrada) { d.innerHTML = `<span class="tbt-t">${h.st === "ok" ? "✔ " : ""}${esc(una(h.t))}${h.av ? `<small>⚠ ${esc(tx("accentSlip"))}</small>` : ""}</span>`; return; }
        d.innerHTML = `<input data-in="${h.k}" value="${esc(h.v)}" maxlength="60" lang="${esc(X.lados[0])}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="${esc(nombre(h))}"${h.mal ? ` aria-invalid="true"` : ""} placeholder="${h.n >= 2 ? esc(Array.from(una(h.t))[0] + "…") : ""}">`; return;
      }
      const f = dentro(h); d.innerHTML = f ? cerrada ? `<span class="tbt-t">✔ ${esc(f.t)}</span>` : tarjeta(f) : `<button type="button" class="tbt-v" data-v="${h.k}" aria-label="${esc(nombre(h) + ": " + tx("tbVacia"))}"></button>`;
    }
    const tarjeta = f => `<button type="button" class="tbt-x${S.sel === f.id ? " sel" : ""}" data-f="${f.id}" aria-pressed="${S.sel === f.id}">${esc(f.t)}</button>`;
    function monton() { const p = el.querySelector(".tbt-p"); if (p) p.innerHTML = S.F.filter(f => !f.en).map(tarjeta).join("") || `<span class="muted">✔</span>`; }
    /* la letra más grande con la que caben la tabla y las tarjetas */
    function medir() {
      const r = el.getBoundingClientRect(), W = Math.max(240, r.width), H = Math.max(200, r.height), L = (a, m) => Math.max(m || 1, ...a.map(x => Array.from(x || "").length)), izq = L([X.esq, ...X.filas.map(f => f.t)], 3), med = X.cols.map((c, j) => L([c, ...X.filas.map(f => una(f.c[j].t))], 4) + (escribe ? 2 : 1)), F = S.F.map(f => Array.from(f.t).length), k = TB().TAM[o.tam || X.tam] || 1; let f = 40;
      for (; f > 14; f -= 1) { const g = f * k, an = x => x * g * .57 + 26; if (an(izq) + med.reduce((a, m) => a + an(m), 0) > W - 12) continue; let l = F.length ? 1 : 0, x = 0; F.forEach(m => { const w = m * g * .57 + 40; if (x + w > W - 20) { l++; x = 0; } x += w; }); if ((X.filas.length + 1) * Math.max(40, g * 1.95) + 16 + Math.min(H * .42, l * (Math.max(44, g * 1.9) + 8) + 16) <= H) break; }
      S.W = r.width; S.HH = r.height; el.style.setProperty("--tbf", Math.max(14, Math.round(f * k)) + "px"); el.querySelector(".tbt-g").style.gridTemplateColumns = `minmax(max-content,${izq}fr) ${med.map(m => `minmax(64px,${m}fr)`).join(" ")}`;
    }

    /* ---------- arrastrar o tocar ---------- */
    function pon(f, h) {
      if (S.fin || !h || h.st === "ok") return suelta(f); const otra = dentro(h), de = f.en && hueco(f.en); if (otra === f) { S.sel = null; pinta(h); return; }
      if (otra) otra.en = null; f.en = h.k; S.sel = null; if (de) { de.mal = false; pinta(de); } h.mal = false;
      if (momento) { const ok = cabe(f.t, h.t); if (ok) h.st = "ok"; else h.mal = true; pinta(h); monton(); jugada(ok, h); acaba(); } else { S.intentos++; pinta(h); monton(); cambio(); }
    }
    function suelta(f) { const h = f.en && hueco(f.en); f.en = null; S.sel = null; if (h) { h.mal = false; pinta(h); } monton(); cambio(); }
    function elige(f) { const v = S.sel; S.sel = v === f.id ? null : f.id; [v, f.id].forEach(id => { const x = id && ficha(id); if (!x) return; if (x.en) pinta(hueco(x.en)); }); monton(); const b = el.querySelector(`[data-f="${f.id}"]`); if (b) b.focus({ preventScroll: true }); el.classList.toggle("tbt-sel", !!S.sel); }
    let dr = null, tras = 0;
    const down = e => { const b = e.target.closest("[data-f]"); el.classList.add("tb-used"); if (o.onToque) o.onToque(); if (!b || S.fin || e.button > 0) return; dr = { f: ficha(b.dataset.f), b, id: e.pointerId, sx: e.clientX, sy: e.clientY, g: null }; try { b.setPointerCapture(e.pointerId); } catch (x) {} };
    const sobre = e => { const d = document.elementFromPoint(e.clientX, e.clientY), c = d && el.contains(d) ? d.closest(".tbt-c") : null; return c ? hueco(c.dataset.k) : null; };
    const move = e => {
      if (!dr || e.pointerId !== dr.id) return; if (!dr.g) { if (Math.hypot(e.clientX - dr.sx, e.clientY - dr.sy) < 6) return; const r = dr.b.getBoundingClientRect(), g = dr.g = dr.b.cloneNode(true); g.className = "tbt-x tbt-fan"; g.removeAttribute("data-f"); g.style.width = r.width + "px"; g.style.height = r.height + "px"; dr.dx = e.clientX - r.left; dr.dy = e.clientY - r.top; el.append(g); dr.b.classList.add("va"); }
      const R = el.getBoundingClientRect(); dr.g.style.left = e.clientX - R.left - dr.dx + "px"; dr.g.style.top = e.clientY - R.top - dr.dy + "px"; const h = sobre(e); el.querySelectorAll(".tbt-c.hov").forEach(c => c.classList.remove("hov")); if (h && h.st !== "ok") $c(h.k).classList.add("hov"); e.preventDefault();
    };
    const up = e => { if (!dr || e.pointerId !== dr.id) return; const d = dr; dr = null; el.querySelectorAll(".tbt-c.hov").forEach(c => c.classList.remove("hov")); d.b.classList.remove("va"); if (!d.g) return; d.g.remove(); tras = Date.now(); if (e.type === "pointercancel") return; const h = sobre(e); if (h && h.st !== "ok") pon(d.f, h); else if (d.f.en) suelta(d.f); };
    const click = e => {
      if (S.fin || escribe || Date.now() - tras < 60) return; const b = e.target.closest("[data-f]"), c = e.target.closest(".tbt-c"), s = S.sel && ficha(S.sel);
      if (s && c && (!b || b.dataset.f !== s.id)) { el.classList.remove("tbt-sel"); return pon(s, hueco(c.dataset.k)); } if (b) return elige(ficha(b.dataset.f)); if (s && e.target.closest(".tbt-p")) { el.classList.remove("tbt-sel"); suelta(s); }
    };

    /* ---------- escribir ---------- */
    const abajo = h => { const L = S.H.slice().sort((a, b) => a.c - b.c || a.r - b.r), i = L.indexOf(h), n = L.slice(i + 1).concat(L.slice(0, i)).find(x => x.st !== "ok" && x.st !== "vis"); if (n) { const x = el.querySelector(`[data-in="${n.k}"]`); if (x) x.focus(); } };
    function mira(h) {                                                          // corrige una casilla escrita («al momento»): una sola vez por cada texto
      if (h.st === "ok" || h.st === "vis" || !str(h.v) || h.visto === h.v) return; h.visto = h.v; const r = corrige(h.v, h.t, X.filas[h.r].t, X.tildes); h.mal = r === null; if (r !== null) { h.st = "ok"; h.av = r === "tilde"; } else if (++h.n >= 3) { h.st = "vis"; h.mal = false; } pinta(h); jugada(r !== null, h); acaba();
    }
    const input = e => { const h = e.target.dataset.in && hueco(e.target.dataset.in); if (!h) return; h.v = e.target.value; if (h.mal) { h.mal = false; $c(h.k).classList.remove("bad"); e.target.removeAttribute("aria-invalid"); } if (!momento) { h.st = ""; cambio(); } };
    const tecla = e => { const h = e.target.dataset && e.target.dataset.in && hueco(e.target.dataset.in); if (!h || e.key !== "Enter") return; e.preventDefault(); if (momento) { mira(h); if (h.mal && h.st !== "vis") { const x = el.querySelector(`[data-in="${h.k}"]`); if (x) { x.focus(); x.select(); } return; } } abajo(h); };
    const sale = e => { const h = e.target.dataset && e.target.dataset.in && hueco(e.target.dataset.in); if (h && momento && !S.fin) mira(h); };

    /* ✔ al final */
    function comprobar() {
      if (S.fin) return res(); let todo = true;
      S.H.forEach(h => { if (h.st === "ok") return; const f = !escribe && dentro(h), r = escribe ? corrige(h.v, h.t, X.filas[h.r].t, X.tildes) : f && cabe(f.t, h.t) ? "" : null; if (r !== null) { h.st = "ok"; h.av = r === "tilde"; h.mal = false; } else { todo = false; h.mal = !!(escribe ? str(h.v) : f); if (h.mal) { bump(h); if (escribe) h.n++; } } pinta(h); });
      if (!todo) { S.fallos++; snd("bad"); } monton(); cambio(); acaba(); return res();
    }
    const EV = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["click", click], ["input", input], ["keydown", tecla], ["focusout", sale]]; EV.forEach(([k, f]) => el.addEventListener(k, f));
    empezar(seed0); let ro = null; if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(() => { const r = el.getBoundingClientRect(); if (Math.abs(r.width - S.W) > 2 || Math.abs(r.height - S.HH) > 2) medir(); }); ro.observe(el); }
    return { repartir: () => { if (S.fin || escribe) return; S.F = TB().barajar(S.F, Math.random); monton(); }, comprobar, reintentar: () => empezar(seed0 + 101 + Math.floor(Math.random() * 1000)), estado: res, momento: () => momento, fichas: () => S.F,
      destruir: () => { if (ro) ro.disconnect(); EV.forEach(([k, f]) => el.removeEventListener(k, f)); el.innerHTML = ""; el.classList.remove("tb", "tb-tabla", "esc", "tb-fin", "tb-used", "tbt-sel"); } };
  }

  /* ======================= EDITOR =======================  u = {t, touch, renderEd, refreshMiss, confirma} */
  const vacia = x => !x.cols.some(str) && !x.filas.some(f => str(f.t) || f.c.some(z => str(z.t)));
  function html(E, u) {
    const x = E.x, t = u.t, I = (d, v, ph, c) => `<input class="field${c ? " " + c : ""}" ${d} value="${esc(v || "")}" placeholder="${esc(ph || "")}" maxlength="60" autocomplete="off" spellcheck="false">`;
    return `<p class="muted" style="margin:4px 0">${esc(t("tbEdH"))}</p><div class="tbted"><table><thead><tr><th>${I(`data-te="esq"`, x.esq, t("tbEsq"))}</th>${x.cols.map((c, j) => `<th><span>${I(`data-te="c.${j}"`, c, t("tbCol", { n: j + 1 }), "tbtc")}<button class="btn icon" data-tcd="${j}" aria-label="${esc(t("tbDelCol", { n: c || j + 1 }))}">🗑</button></span></th>`).join("")}<th><button class="btn small" id="tbAddC">＋ ${esc(t("tbAddCol"))}</button></th></tr></thead>
      <tbody>${x.filas.map((f, r) => `<tr><th>${I(`data-te="f.${r}"`, f.t, t("tbFila", { n: r + 1 }), "tbtc")}</th>${f.c.map((z, j) => `<td><span class="${z.d ? "dada" : ""}">${I(`data-te="z.${r}.${j}"`, z.t, "")}<button class="btn icon" data-tdd="${r}.${j}" aria-pressed="${!!z.d}" title="${esc(t("tbDada"))}" aria-label="${esc(t("tbDada"))}">👁</button></span></td>`).join("")}<td><button class="btn icon" data-tfd="${r}" aria-label="${esc(t("tbDelFila", { n: f.t || r + 1 }))}">🗑</button></td></tr>`).join("")}</tbody></table></div>
      <div class="row"><button class="btn small" id="tbAddF">＋ ${esc(t("tbAddFila"))}</button><span class="muted" style="font-size:var(--t13)">${esc(t("tbPega"))}</span></div>`;
  }
  const nueva = x => ({ t: "", c: x.cols.map(() => ({ t: "" })) }), col = x => { x.cols.push(""); x.filas.forEach(f => f.c.push({ t: "" })); };
  function wire(el, E, u) {
    const x = E.x, foco = d => setTimeout(() => { const i = el.querySelector(`[data-te="${d}"]`); if (i) i.focus(); }, 20), re = d => { u.touch(); u.renderEd(); if (d) foco(d); };
    const pon = (d, v) => { const [k, a, b] = d.split("."); if (k === "esq") x.esq = v; else if (k === "c") x.cols[+a] = v; else if (k === "f") x.filas[+a].t = v; else x.filas[+a].c[+b].t = v; };
    el.querySelectorAll("[data-te]").forEach(i => {
      i.oninput = () => { pon(i.dataset.te, i.value); u.touch(); u.refreshMiss(); };
      i.onkeydown = e => { if (e.key !== "Enter") return; e.preventDefault(); const [k, a, b] = i.dataset.te.split("."); if (k !== "f" && k !== "z") return foco(k === "esq" ? "f.0" : `z.0.${a}`); const r = +a + 1, d = k === "f" ? `f.${r}` : `z.${r}.${b}`; if (!x.filas[r]) { x.filas.push(nueva(x)); return re(d); } foco(d); };
      /* pegar de Excel desde esta casilla: tabuladores = columnas, líneas = filas */
      i.onpaste = e => { const s = (e.clipboardData || root.clipboardData).getData("text"); if (!/[\n\t]/.test(s.trim())) return; e.preventDefault(); const [k, a, b] = i.dataset.te.split("."), r0 = k === "f" || k === "z" ? +a : -1, c0 = k === "c" ? +a : k === "z" ? +b : -1; pega(x, s, r0, c0); re(); };
    });
    el.querySelectorAll("[data-tdd]").forEach(b => b.onclick = () => { const [r, c] = b.dataset.tdd.split(".").map(Number), z = x.filas[r].c[c]; if (z.d) delete z.d; else z.d = 1; re(); });
    el.querySelectorAll("[data-tcd]").forEach(b => b.onclick = async () => { const j = +b.dataset.tcd; if ((str(x.cols[j]) || x.filas.some(f => str(f.c[j].t))) && !await u.confirma(x.cols[j])) return; x.cols.splice(j, 1); x.filas.forEach(f => f.c.splice(j, 1)); if (!x.cols.length) col(x); re(); });
    el.querySelectorAll("[data-tfd]").forEach(b => b.onclick = async () => { const f = x.filas[+b.dataset.tfd]; if ((str(f.t) || f.c.some(z => str(z.t))) && !await u.confirma(f.t)) return; x.filas.splice(x.filas.indexOf(f), 1); if (!x.filas.length) x.filas.push(nueva(x)); re(); });
    el.querySelector("#tbAddC").onclick = () => { col(x); re(`c.${x.cols.length - 1}`); }; el.querySelector("#tbAddF").onclick = () => { x.filas.push(nueva(x)); re(`f.${x.filas.length - 1}`); };
  }
  /* un bloque de Excel (o «yo ; soy ; estoy») a partir de una casilla: −1 = el encabezado */
  function pega(x, s, r0, c0) {
    const L = String(s).replace(/\r/g, "").split("\n").filter(l => str(l)).map(l => l.split(/\t|\s;\s|;/).map(str)); L.forEach((l, i) => l.forEach((v, j) => {
      const r = r0 + i, c = c0 + j; while (c >= x.cols.length) col(x); while (r >= x.filas.length) x.filas.push(nueva(x)); if (r < 0 && c < 0) x.esq = v; else if (r < 0) x.cols[c] = v; else if (c < 0) x.filas[r].t = v; else x.filas[r].c[c].t = v; })); return L.length;
  }
  /* añade otra tabla: las filas con el mismo nombre se juntan y las columnas van detrás. Con el editor vacío, la sustituye */
  function junta(x, n) {
    if (vacia(x)) { x.cols = n.cols.slice(); x.esq = n.esq || x.esq || ""; x.filas = n.filas.map(f => ({ t: f.t, c: f.c.map(z => Object.assign({}, z)) })); return; }
    x.filas = x.filas.filter(f => str(f.t) || f.c.some(z => str(z.t))); const k0 = x.cols.length; n.cols.forEach(c => { col(x); x.cols[x.cols.length - 1] = c; });
    n.filas.forEach(f => { let g = x.filas.find(q => str(q.t) && llano(q.t) === llano(f.t)); if (!g) { g = nueva(x); g.t = f.t; x.filas.push(g); } f.c.forEach((z, j) => { g.c[k0 + j] = Object.assign({}, z); }); });
  }
  /* 🃏 qué listas: varias de verbos a la vez (una columna por verbo) o una de palabras → {ids, verbos} */
  function elige(u) {
    const R = u.rows, V = R.filter(r => r.vb), O = R.filter(r => !r.vb), t = u.t, n = r => (r.path ? r.path + " › " : "") + r.name + " (" + r.n + ")";
    return u.openModal(`<h2>🃏 Flashcards</h2>${V.length ? `<h3 class="clh3">${esc(t("tbVerbos"))}</h3><p class="muted" style="margin:0 0 6px">${esc(t("tbVerbosH"))}</p><div class="tbtvs">${V.map(r => `<label class="clopt"><input type="checkbox" value="${esc(r.id)}"> ${esc(n(r))}</label>`).join("")}</div>` : ""}
      ${O.length ? `<h3 class="clh3">${esc(t("tbOtras"))}</h3><select class="field w" id="tbOt" aria-label="${esc(t("tbOtras"))}"><option value="">—</option>${O.map(r => `<option value="${esc(r.id)}">${esc(n(r))}</option>`).join("")}</select>` : ""}
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="tbElOk">${esc(t("seImport"))}</button></div>`,
      { wide: true, onOpen: (m, done) => { const ot = m.querySelector("#tbOt"), cb = [...m.querySelectorAll(".tbtvs input")]; cb.forEach(c => c.onchange = () => { if (c.checked && ot) ot.value = ""; }); if (ot) ot.onchange = () => { if (ot.value) cb.forEach(c => { c.checked = false; }); }; m.querySelector("#tbElOk").onclick = () => { const ids = cb.filter(c => c.checked).map(c => c.value); if (ids.length) done({ ids, verbos: true }); else if (ot && ot.value) done({ ids: [ot.value], verbos: false }); }; } });
  }
  const api = { montar, html, wire, pega, junta, elige, corrige, cabe, llano, vacia };
  if (typeof module !== "undefined" && module.exports) module.exports = api; root.TABLA = api;
})(typeof window !== "undefined" ? window : globalThis);
