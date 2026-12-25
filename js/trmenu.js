/* VD Manager · Fase 15D: menú de traducciones tipo Quizlet (fase15.md §6b). Común a Flashcards, Sets (🎲 y Traduce) y 🧲 Actividades (parejas).
   Cada editor registra sus casillas:  VDTr.add(selector, inp => ({lang, word, src, srcEl, box}))
     lang = idioma de la casilla · word/src = palabra e idioma de la otra casilla (si la tiene) · srcEl = su input · auto = la otra es una 🤖 sin confirmar (lo que se escriba no pasa a tu banco) · box = tras qué elemento va el aviso
   - Clic (o foco) en la casilla vacía cuando la otra tiene palabra → hasta 4 opciones + «Otras traducciones».
   - Al escribir se filtra entre todas, con las letras que coinciden en negrita. Flechas, Intro, Esc; en el móvil, tocar.
   - Orden: lo que el profesor escribió o eligió → diccionario. MyMemory solo si faltan opciones y al pedirlo.
   - Lo elegido se escribe en la casilla como si se tecleara (input + change): vale como confirmado. Si no está, se escribe a mano. */
window.VDTr = (() => {
  "use strict";
  const TOP = 4, R = [], D = () => window.VDDic;
  let V = null, own = null, box = null, cur = null, busy = false, seq = 0;
  const esc = s => V.esc(s), t = (k, o) => V.t(k, o);
  const init = (v, o) => { V = v; own = o; };
  const add = (sel, fn) => { R.push([sel, fn]); };
  const ctxOf = inp => { if (!V || !inp || !inp.matches || !V.user || V.user.anon) return null; const r = R.find(x => inp.matches(x[0])); const c = r && r[1](inp); return c && c.lang ? c : null; };
  const translatable = c => c && c.src && c.src !== c.lang && String(c.word || "").trim();
  async function dic() { const d = D(); if (!d) return false; if (d.listo()) return true; try { await d.cargar(); return true; } catch (e) { console.warn("diccionario", e); return false; } }

  /* v0.44-b6.1 · números y formas verbales (js/trformas.js): el diccionario solo trae los números sueltos y el infinitivo */
  const formas = async () => { if (!window.TRF) try { await V.carga("js/trformas.js"); } catch (e) { console.warn("trformas", e); } return window.TRF; };
  /* opciones de una palabra: [{t, own, set}] ya sin las que el profesor no quiere (esas, en .no) */
  async function options(word, src, dst, pre) {                                             // pre: el artículo o el pronombre de su casilla («yo», «la»)
    const [mine, com, ok] = await Promise.all([own ? own.options(word, src, dst) : { yes: [], no: [] }, window.BIB ? BIB.trad(word, src, dst) : [], D() && D().usa(src) && D().usa(dst) ? dic() : false, formas()]);
    const out = [], seen = new Set(), no = new Set(mine.no.map(x => D().clave(x, dst)));
    const put = (x, o) => { const k = D().clave(x, dst); if (!k || seen.has(k) || no.has(k)) return; seen.add(k); out.push({ t: x, ...o }); };
    mine.yes.forEach(x => put(x.t, { own: true, set: x.set || "" })); com.forEach(x => put(x.t, { com: x.n, col: x.st === "col", nue: x.st === "new" }));      // 16B: tuyas → biblioteca común (por número de profesores) → diccionario
    const T = window.TRF, L = ok ? D().buscar(word, src, dst) : [], n = T && T.num(word, src, dst), vb = T && !n ? T.verbo(word, pre, src, dst, inf => D().buscar(inf, "es", dst, true)) : [], pro = vb.length && src === "es" && window.VERBOS && (VERBOS.esPron(pre) || (VERBOS.parte(word) || {}).k === "p");
    if (n) put(n, {}); const antes = pro || !L.length || !ok || !D().buscar(word, src, dst, true).length; if (antes) vb.forEach(x => put(x, {})); L.forEach(x => put(x, {})); if (!antes) vb.forEach(x => put(x, {}));      // «trabajo» es antes un nombre; «yo trabajo», no
    return { list: out, no: mine.no, dic: ok };
  }

  /* ---------- ventana flotante ---------- */
  function ensure() {
    if (box) return box; box = document.createElement("div"); box.id = "trMenu"; box.className = "trmenu"; document.body.append(box);
    box.addEventListener("pointerdown", e => { if (!e.target.closest("input")) e.preventDefault(); });             // el foco sigue en la casilla
    box.addEventListener("mousedown", e => { if (!e.target.closest("input")) e.preventDefault(); });
    box.addEventListener("click", onClick); return box;
  }
  function place(el) {
    const r = el.getBoundingClientRect(), w = Math.min(Math.max(r.width, 250), 380, innerWidth - 12), b = box; b.style.width = w + "px";
    const h = b.offsetHeight, vv = window.visualViewport, top = vv ? vv.offsetTop : 0, fin = vv ? top + vv.height : innerHeight, abajo = r.bottom + 4 + h <= fin || r.top - top < h + 8;      // con el teclado del móvil abierto, lo que se ve
    b.style.left = Math.max(6, Math.min(r.left, innerWidth - w - 6)) + scrollX + "px"; b.style.top = (abajo ? r.bottom + 4 : r.top - h - 4) + scrollY + "px";
  }
  function close() {
    if (box) { box.classList.remove("on"); box.innerHTML = ""; }
    if (cur && cur.inp) ["aria-expanded", "aria-controls", "aria-activedescendant"].forEach(a => cur.inp.removeAttribute(a)); cur = null; seq++;
  }
  const hl = x => x.b > x.a ? esc(x.t.slice(0, x.a)) + "<b>" + esc(x.t.slice(x.a, x.b)) + "</b>" + esc(x.t.slice(x.b)) : esc(x.t);
  function draw() {
    const c = cur; if (!c) return; ensure(); const typed = c.inp.value.trim(), O = c.o;
    if (!O) { box.innerHTML = `<div class="trinfo">⏳ ${esc(t("trLoading"))}</div>`; }
    else {
      const by = new Map(O.list.map(x => [x.t, x])), F = D().filtrar(O.list.map(x => x.t), typed);
      if (typed && !F.length) { box.classList.remove("on"); box.innerHTML = ""; c.items = []; c.i = -1; c.inp.setAttribute("aria-expanded", "false"); return; }     // no está: se escribe a mano y vale
      const L = typed || c.all ? F : F.slice(0, TOP), rest = F.length - L.length; c.items = L.map(x => x.t); if (c.i >= L.length) c.i = -1;
      box.innerHTML = (L.length ? `<div role="listbox" id="trList" aria-label="${esc(t("trTitle", { w: c.word }))}">${L.map((x, i) => { const o = by.get(x.t);
        return `<div class="tropt${i === c.i ? " on" : ""}" role="option" id="trO${i}" aria-selected="${i === c.i}" data-tri="${i}"><span lang="${esc(c.lang)}">${hl(x)}</span>${o.own ? `<small title="${esc(o.set ? t("trOwnSet", { s: o.set }) : t("trOwn"))}">★ ${esc(t("trOwn"))}</small>` : o.mt ? "<small>🌐 MyMemory</small>" : o.com ? `<small title="${esc(t(o.com > 1 ? "bbN" : "bbN1", { n: o.com }) + (o.nue ? " · " + t("bbSinRev") : ""))}">${o.col ? "💬 " + esc(t("bbCol")) + " · " : ""}👥 ${o.com}</small>` : ""}<button type="button" class="trno" data-trno="${i}" tabindex="-1" title="${esc(t("trNo"))}" aria-label="${esc(t("trNo"))}">🚫</button></div>`; }).join("")}</div>`
        : `<div class="trinfo">${esc(t(O.dic || !D().usa(c.src) || !D().usa(c.lang) ? "trNone" : "trNoDic"))}</div>`)
        + (rest > 0 ? `<button type="button" class="trmore" data-trall="1">${esc(t("trMore"))} (${rest})</button>` : "")
        + (!typed && !O.mt && (c.all || O.list.length < TOP) ? `<button type="button" class="trmore" data-trmt="1">🌐 ${esc(t(O.wait ? "vlTrWorking" : "trMM"))}</button>` : "")
        + (O.err ? `<div class="trinfo bad">${esc(O.err)}</div>` : "")
        + ((c.all || rest <= 0) && !typed && O.no.length ? `<div class="trhid"><span>${esc(t("trHidden"))}</span>${O.no.map((x, i) => `<button type="button" class="btn small" data-tryes="${i}" title="${esc(t("trBack"))}">↺ ${esc(x)}</button>`).join("")}</div>` : "");
    }
    box.classList.add("on"); place(c.inp); c.inp.setAttribute("aria-expanded", "true"); c.inp.setAttribute("aria-controls", "trList");
    if (c.i >= 0) { c.inp.setAttribute("aria-activedescendant", "trO" + c.i); const e = box.querySelector(".tropt.on"); if (e) e.scrollIntoView({ block: "nearest" }); } else c.inp.removeAttribute("aria-activedescendant");
  }
  async function open(inp) {
    const x = ctxOf(inp); if (!translatable(x)) return close();
    if (cur && cur.inp === inp && cur.word === x.word && cur.src === x.src && cur.lang === x.lang) return draw();
    close(); const me = ++seq; cur = { inp, word: String(x.word).trim(), src: x.src, lang: x.lang, auto: x.auto, srcEl: x.srcEl, pre: x.pre || "", o: null, all: false, items: [], i: -1 }; draw();
    const o = await options(cur.word, cur.src, cur.lang, cur.pre); if (me !== seq || !cur || !inp.isConnected) { if (me === seq) close(); return; }
    cur.o = o; draw(); if (x.srcEl) spell(x.srcEl);                                          // el diccionario acaba de cargarse: también mira la palabra de origen
  }
  function write(inp, v) { busy = true; try { inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); } finally { busy = false; } }
  function pick(i) {
    const c = cur, v = c && c.items[i]; if (!v) return; const { inp, word, src, lang, auto } = c, prev = inp._tr0 || "", val = D().limpio(v, lang); close();
    write(inp, val); if (own && !auto) own.yes(word, src, val, lang, prev === val ? "" : prev); inp._tr0 = val; notice(inp, "");
    if (inp.isConnected) { inp.focus({ preventScroll: true }); try { inp.setSelectionRange(val.length, val.length); } catch (e) {} close(); }
  }
  async function refresh() { const c = cur; if (!c) return; const all = c.all, mt = (c.o.list || []).filter(x => x.mt), o = await options(c.word, c.src, c.lang, c.pre); if (cur !== c) return; mt.forEach(x => { if (!o.list.some(y => y.t === x.t) && !o.no.includes(x.t)) o.list.push(x); }); o.mt = c.o.mt; c.o = o; c.all = all; c.i = -1; draw(); }
  async function onClick(e) {
    const b = e.target.closest("[data-trno],[data-trall],[data-trmt],[data-tryes],[data-tri]"); if (!b || !cur) return; e.stopPropagation(); const d = b.dataset, c = cur;
    if (d.trno !== undefined) { const x = c.items[+d.trno]; await own.no(c.word, c.src, x, c.lang); V.toast(t("trNoOk", { t: x })); return refresh(); }
    if (d.tryes !== undefined) { await own.back(c.word, c.src, c.o.no[+d.tryes], c.lang); return refresh(); }
    if (d.trall) { c.all = true; return draw(); }
    if (d.trmt) return mymemory(c);
    pick(+d.tri);
  }
  async function mymemory(c) {
    if (c.o.wait || !window.VDTranslate) return; c.o.wait = true; draw(); let L = [], err = "";
    try { const r = await VDTranslate.translate({ text: c.word, source: c.src, target: c.lang }); L = [r.text, ...(r.matches || []).map(m => m.text)]; }
    catch (e) { err = t(e && e.message === "mymemory_limit" ? "vlTrMyMemoryLimit" : "trMMFail"); }
    if (cur !== c) return; const k = x => D().clave(x, c.lang); c.o.wait = false; c.o.mt = !err; c.o.err = err; c.all = true;
    L.forEach(x => { if (x && !c.o.list.some(y => k(y.t) === k(x)) && !c.o.no.some(y => k(y) === k(x))) c.o.list.push({ t: x, mt: true }); }); draw();
  }

  /* ---------- ¿Querías decir…? (aviso bajo la casilla; no impide guardar) ---------- */
  function notice(inp, sug, lang) {
    const x = ctxOf(inp), at = (x && x.box) || inp; let n = inp._trN; if (n) { n.remove(); inp._trN = null; } if (!sug || !at.isConnected) return;
    n = document.createElement("div"); n.className = "trdym"; n.innerHTML = `<span>${esc(t("trDym"))}</span> <button type="button" class="trdymb" lang="${esc(lang)}">${esc(sug)}</button><button type="button" class="trdymx" title="${esc(t("close"))}" aria-label="${esc(t("close"))}">✕</button>`;
    n.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); if (e.target.closest(".trdymb")) { notice(inp, ""); if (inp.isConnected) { const p = inp._tr0 || ""; write(inp, sug); remember(inp, p); } } else { inp._trOk = inp.value.trim(); notice(inp, ""); } });
    at.insertAdjacentElement("afterend", n); inp._trN = n;
  }
  function spell(inp) {
    const x = ctxOf(inp), d = D(); if (!x || !d || !d.listo() || !d.usa(x.lang)) return; const v = inp.value.trim();
    notice(inp, v && inp._trOk !== v ? d.parecida(v, x.lang) : "", x.lang);
  }
  /* lo escrito a mano en una casilla con traducción también cuenta como elección (y sustituye a lo que había antes en esa casilla) */
  function remember(inp, prev) { const x = ctxOf(inp), v = inp.value.trim(); inp._tr0 = v; if (translatable(x) && !x.auto && own && v !== prev) own.yes(x.word, x.src, v, x.lang, prev); }

  /* ---------- eventos (en captura: antes que los de cada editor) ---------- */
  document.addEventListener("focusin", e => { const i = e.target; if (box && box.contains(i)) return; const x = ctxOf(i); if (!x) { if (cur) close(); return; } i._tr0 = i.value.trim(); if (!i.value.trim() && translatable(x)) open(i); else if (cur && cur.inp !== i) close(); });
  document.addEventListener("click", e => { const i = e.target; if (ctxOf(i)) { if (!i.value.trim() && !(cur && cur.inp === i && box.classList.contains("on"))) open(i); } else if (cur && !(box && box.contains(i))) close(); });
  document.addEventListener("input", e => { if (busy) return; const i = e.target, x = ctxOf(i); if (!x) return; notice(i, ""); if (cur && cur.inp === i && cur.word === String(x.word || "").trim()) { cur.i = -1; if (cur.o) draw(); } else if (translatable(x)) open(i); });
  document.addEventListener("change", e => { if (busy) return; const i = e.target; if (!ctxOf(i)) return; const p = i._tr0 || ""; remember(i, p); spell(i); });
  document.addEventListener("focusout", e => { const i = e.target; if (cur && cur.inp === i) setTimeout(() => { if (cur && cur.inp === i && document.activeElement !== i && !(box && box.contains(document.activeElement))) close(); }, 0); });
  document.addEventListener("keydown", e => {
    const c = cur; if (!c || e.target !== c.inp || !box || !box.classList.contains("on")) return; const n = c.items.length;
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !e.altKey && !e.ctrlKey && n) { e.preventDefault(); e.stopPropagation(); c.i = e.key === "ArrowDown" ? (c.i + 1) % n : (c.i <= 0 ? n : c.i) - 1; return draw(); }
    if (e.key === "Enter" && c.i >= 0 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopPropagation(); return pick(c.i); }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return close(); }
    if (e.key === "Tab" || e.key === "Enter") close();
  }, true);
  const mover = () => { if (cur && box && box.classList.contains("on")) { if (!cur.inp.isConnected) return close(); place(cur.inp); } if (lg && lg.a.isConnected) place(lg.a); };
  window.addEventListener("resize", mover); if (window.visualViewport) visualViewport.addEventListener("resize", mover); document.addEventListener("scroll", e => { if (!(box && box.contains(e.target))) mover(); }, true);

  /* ---------- selector de idioma que se filtra escribiendo ---------- */
  let lg = null;
  function langPick(anchor, L, val, done) {                         // L = [[código, nombre]]
    close(); ensure(); const me = { a: anchor }; lg = me; let i = Math.max(0, L.findIndex(x => x[0] === val)), F = L;
    const fin = v => { if (lg !== me) return; lg = null; box.classList.remove("on"); box.innerHTML = ""; document.removeEventListener("pointerdown", out, true); if (v !== undefined) done(v); };
    const out = e => { if (!box.contains(e.target)) fin(); };
    box.innerHTML = `<input class="field w" id="trLq" autocomplete="off" placeholder="${esc(t("trLangQ"))}" aria-label="${esc(t("trLangQ"))}"><div role="listbox" id="trLl"></div>`;
    const q = box.querySelector("#trLq"), l = box.querySelector("#trLl");
    const pinta = () => { l.innerHTML = F.map((x, j) => `<div class="tropt${j === i ? " on" : ""}" role="option" aria-selected="${j === i}" data-l="${esc(x[0])}"><span>${esc(x[1])}</span><small>${esc(x[0].toUpperCase())}</small></div>`).join("") || `<div class="trinfo">${esc(t("noMatches"))}</div>`; const e = l.querySelector(".on"); if (e) e.scrollIntoView({ block: "nearest" }); };
    q.oninput = () => { const f = D().fold(q.value); F = L.filter(x => D().fold(x[1]).includes(f) || x[0].startsWith(f)); i = 0; pinta(); };
    q.onkeydown = e => { e.stopPropagation(); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (F.length) i = (i + (e.key === "ArrowDown" ? 1 : F.length - 1)) % F.length; pinta(); } else if (e.key === "Enter") { e.preventDefault(); if (F[i]) fin(F[i][0]); } else if (e.key === "Escape") { e.preventDefault(); fin(); anchor.focus && anchor.focus(); } else if (e.key === "Tab") fin(); };
    l.onclick = e => { const o = e.target.closest("[data-l]"); if (o) { e.stopPropagation(); fin(o.dataset.l); } };
    box.classList.add("on"); pinta(); place(anchor); q.focus(); setTimeout(() => document.addEventListener("pointerdown", out, true), 0);
  }
  return { init, add, options, close, langPick, dic, formas, isOpen: () => !!cur && !!box && box.classList.contains("on") };
})();
