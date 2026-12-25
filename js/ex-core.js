/* VD Manager · motor de las plantillas de Ejercicios (Fase 11E, modelo Wordwall + LearningApps).
   Independiente de la app: lo usan js/ex.js (profesor, enlace, pizarra) y el HTML exportado (sin Firebase).
   Contenido común de un ejercicio: {name, tpl, style, lang, items:[{a, b, img, g, w:[incorrectas]}], groups:[nombres], text (huecos [así]), extra:[distractores],
     diag:{img, pins:[{x,y,t}]}, opts:{timer (s, 0 = sin), qt (s por pregunta), lives, dict (dictado)}}
   - a = palabra clave / pregunta / respuesta · b = definición / respuesta correcta / pista · w = respuestas incorrectas · g = nº de grupo.
   - «Convertir en…»: el mismo contenido sirve para todas las plantillas cuyo need() no pone pegas.
   play(root, ex, {imgs, board, onEnd(res), lang}) → {stop()} · res = {score, ok, bad, tot, ms, d:[{a, ok}]} */
window.VDExCore = (() => {
  "use strict";
  const TX = {
    es: { score: "Puntos", time: "Tiempo", lives: "Vidas", next: "Siguiente", check: "Comprobar", skip: "Saltar", again: "Otra vez", cont: "Continuar", end: "Terminar", done: "¡Terminado!", correct: "¡Correcto!", wrong: "No…", sol: "Solución",
      spin: "Girar", deal: "Sacar carta", open: "Abrir", reveal: "Ver respuesta", know: "Lo sé", dontknow: "Repasar", flip: "Dar la vuelta", match: "Coinciden", nomatch: "No coinciden", buzz: "¡Lo sé!", bet: "¿Cuánto apuestas?",
      clear: "Borrar", seen: "¿Cuáles has visto?", memorize: "Memoriza…", ready: "¡Ya!", left: "Quedan", copy: "Copiar", write: "Escribe la respuesta", listen: "Escucha y escribe", tapOrder: "Toca en orden", tapGroup: "Toca un elemento y luego su grupo",
      tapGap: "Toca una palabra y luego su hueco", tapPin: "Toca una etiqueta y luego su chincheta", findWords: "Toca la primera y la última letra de cada palabra", across: "Horizontales", down: "Verticales", fifty: "50:50", plusT: "+10 s", empty: "No hay contenido suficiente",
      sTrue: "Verdadero", sFalse: "Falso", hit: "Golpea solo:", avoid: "", moveHelp: "Flechas o botones para moverte", start: "Empezar", pairsLeft: "Parejas", rest: "Quedan {n}", yourSentence: "Tu frase", ok: "Correctas", ko: "Fallos" },
    en: { score: "Points", time: "Time", lives: "Lives", next: "Next", check: "Check", skip: "Skip", again: "Again", cont: "Continue", end: "Finish", done: "Finished!", correct: "Correct!", wrong: "No…", sol: "Solution",
      spin: "Spin", deal: "Draw a card", open: "Open", reveal: "See answer", know: "I know it", dontknow: "Review", flip: "Flip", match: "They match", nomatch: "They don't match", buzz: "I know it!", bet: "How much do you bet?",
      clear: "Delete", seen: "Which ones did you see?", memorize: "Memorise…", ready: "Go!", left: "Left", copy: "Copy", write: "Type the answer", listen: "Listen and type", tapOrder: "Tap in order", tapGroup: "Tap an item and then its group",
      tapGap: "Tap a word and then its gap", tapPin: "Tap a label and then its pin", findWords: "Tap the first and last letter of each word", across: "Across", down: "Down", fifty: "50:50", plusT: "+10 s", empty: "There isn't enough content",
      sTrue: "True", sFalse: "False", hit: "Hit only:", avoid: "", moveHelp: "Arrows or buttons to move", start: "Start", pairsLeft: "Pairs", rest: "{n} left", yourSentence: "Your sentence", ok: "Correct", ko: "Mistakes" },
    et: { score: "Punktid", time: "Aeg", lives: "Elud", next: "Edasi", check: "Kontrolli", skip: "Jäta vahele", again: "Uuesti", cont: "Jätka", end: "Lõpeta", done: "Valmis!", correct: "Õige!", wrong: "Ei…", sol: "Lahendus",
      spin: "Keeruta", deal: "Võta kaart", open: "Ava", reveal: "Näita vastust", know: "Tean", dontknow: "Kordan", flip: "Pööra", match: "Sobivad", nomatch: "Ei sobi", buzz: "Tean!", bet: "Kui palju panustad?",
      clear: "Kustuta", seen: "Milliseid nägid?", memorize: "Jäta meelde…", ready: "Nüüd!", left: "Jäänud", copy: "Kopeeri", write: "Kirjuta vastus", listen: "Kuula ja kirjuta", tapOrder: "Puuduta õiges järjekorras", tapGroup: "Puuduta elementi ja siis selle rühma",
      tapGap: "Puuduta sõna ja siis lünka", tapPin: "Puuduta silti ja siis nõela", findWords: "Puuduta iga sõna esimest ja viimast tähte", across: "Paremale", down: "Alla", fifty: "50:50", plusT: "+10 s", empty: "Sisu ei piisa",
      sTrue: "Õige", sFalse: "Vale", hit: "Löö ainult:", avoid: "", moveHelp: "Liigu noolte või nuppudega", start: "Alusta", pairsLeft: "Paarid", rest: "Jäänud {n}", yourSentence: "Sinu lause", ok: "Õiged", ko: "Vead" }
  };
  let LANG = "es";
  const L = (k, p) => { let s = (TX[LANG] || TX.es)[k] ?? TX.es[k] ?? k; if (p) for (const x in p) s = s.replace("{" + x + "}", p[x]); return s; };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rnd = n => Math.floor(Math.random() * n);
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const strip = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const clean = (s, strict) => { s = String(s || "").toLowerCase().replace(/[.,;:!¡¿?"«»()]/g, " ").replace(/\s+/g, " ").trim(); return strict ? s : strip(s.replace(/ñ/g, "\u0001")).replace(/\u0001/g, "ñ"); };
  const alts = s => String(s || "").split("|").map(x => x.trim()).filter(Boolean);
  const first = s => alts(s)[0] || "";
  const same = (given, want, strict) => alts(want).some(w => clean(w, strict) === clean(given, strict));
  const letters = w => [...first(w).toUpperCase()];
  const ACC = ["á", "é", "í", "ó", "ú", "ü", "ñ"];
  const vals = (o) => Array.isArray(o) ? o : o ? Object.values(o) : [];

  /* ---------- plantillas ---------- */
  const C = { list: "Lista simple", quiz: "Opción múltiple", pairs: "Dos columnas", groups: "Grupos", text: "Texto y frases", special: "Especiales", board: "Pizarra" };
  const hasA = ex => ex.items.filter(i => i.a).length, hasAB = ex => ex.items.filter(i => i.a && i.b).length, hasAI = ex => ex.items.filter(i => i.a && (i.b || i.img)).length,      /* 3A: parejas palabra ↔ imagen (como ya las dibujaban) */
    hasImg = ex => ex.items.filter(i => i.img && i.b).length;
  const needN = (n, f = hasA) => ex => f(ex) >= n ? "" : L("empty") + ` (≥ ${n})`;
  const needG = ex => (ex.groups || []).filter(Boolean).length >= 2 && ex.items.some(i => i.a && i.g != null) ? "" : L("empty") + " (2 grupos)";
  const T = {};
  const def = (k, o) => { T[k] = Object.assign({ k, cols: "ab" }, o); };

  /* opciones de una pregunta: la correcta (b) + incorrectas (w) o, si faltan, respuestas de otras preguntas */
  function qOpts(it, all, n = 4) {
    const right = first(it.b) || first(it.a); let w = vals(it.w).map(String).filter(Boolean);
    if (w.length < n - 1) w = w.concat(shuffle(all.filter(x => x !== it).map(x => first(x.b) || first(x.a)).filter(x => x && x !== right && !w.includes(x)))).slice(0, n - 1);
    return { right, o: shuffle([right, ...w.slice(0, n - 1)]) };
  }
  const qHead = (c, it) => `<div class="exq">${c.img(it.img)}<div class="exqt">${esc(it.a)}</div></div>`;

  /* --- Lista simple / pizarra --- */
  def("rueda", { ico: "🎡", cat: "board", cols: "ab", need: needN(3), board: true, run(c) {
    let pool = [...c.items], ang = 0;
    const draw = () => { const n = pool.length || 1, cols = ["#e63946", "#4d96ff", "#f4a261", "#2ec4b6", "#9b5de5", "#ffd166", "#06d6a0", "#f15bb5"];
      c.area.innerHTML = `<div class="exwheelbox"><div class="expointer">▼</div><div class="exwheel" style="transform:rotate(${ang}deg);background:conic-gradient(${pool.map((_, i) => `${cols[i % 8]} ${i * 360 / n}deg ${(i + 1) * 360 / n}deg`).join(",")})">
        ${pool.map((it, i) => `<span style="transform:rotate(${(i + .5) * 360 / n}deg) translateY(-42%)">${esc(it.a).slice(0, 18)}</span>`).join("")}</div></div>
        <div class="exrow"><button class="exbtn big acc" data-spin>🎡 ${L("spin")}</button></div><div id="exPick"></div>`;
      c.area.querySelector("[data-spin]").onclick = spin; };
    const spin = () => { if (!pool.length) return c.end(); const i = rnd(pool.length), n = pool.length; ang += 1440 + (360 - ((i + .5) * 360 / n) - (ang % 360) + 360) % 360;
      c.area.querySelector(".exwheel").style.transform = `rotate(${ang}deg)`; c.area.querySelector("[data-spin]").disabled = true;
      setTimeout(() => { const it = pool[i]; c.area.querySelector("#exPick").innerHTML = `<div class="excard big">${c.img(it.img)}<b>${esc(it.a)}</b>${it.b ? `<button class="exbtn" data-rv>${L("reveal")}</button><div class="exhid">${esc(it.b)}</div>` : ""}</div><div class="exrow"><button class="exbtn" data-rm>✕ ${esc(it.a).slice(0, 20)}</button><button class="exbtn acc" data-again>🎡 ${L("spin")}</button></div>`;
        c.say(it.a); c.point(); const p = c.area.querySelector("#exPick"); if (p.querySelector("[data-rv]")) p.querySelector("[data-rv]").onclick = e => { e.target.nextElementSibling.classList.remove("exhid"); };
        p.querySelector("[data-rm]").onclick = () => { pool.splice(i, 1); ang = 0; pool.length ? draw() : c.end(); }; p.querySelector("[data-again]").onclick = () => { draw(); spin(); }; }, 2600); };
    draw();
  } });
  def("cajas", { ico: "🎁", cat: "board", need: needN(2), board: true, run(c) {
    const its = c.items; let open = 0;
    c.area.innerHTML = `<div class="exboxes">${its.map((it, i) => `<button class="exbox" data-i="${i}"><span>${i + 1}</span></button>`).join("")}</div><div id="exPick"></div>`;
    c.area.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { if (b.classList.contains("on")) return; b.classList.add("on"); open++; const it = its[+b.dataset.i];
      b.innerHTML = `${c.img(it.img, "sm")}<span>${esc(it.a)}</span>`; c.say(it.a); c.point();
      c.area.querySelector("#exPick").innerHTML = it.b ? `<div class="excard"><b>${esc(it.a)}</b><button class="exbtn" data-rv>${L("reveal")}</button><div class="exhid">${esc(it.b)}</div></div>` : "";
      const rv = c.area.querySelector("[data-rv]"); if (rv) rv.onclick = () => rv.nextElementSibling.classList.remove("exhid");
      if (open === its.length) setTimeout(() => c.end(), 1500); });
  } });
  def("cartas", { ico: "🃏", cat: "board", cols: "a", need: needN(3), board: true, run(c) {
    let i = -1; const its = c.items;
    const draw = () => { c.area.innerHTML = `<div class="exdeck">${i >= 0 ? `<div class="excard big flipin">${c.img(its[i].img)}<b>${esc(its[i].a)}</b>${its[i].b ? `<small>${esc(its[i].b)}</small>` : ""}</div>` : `<div class="excard big back">🂠</div>`}</div>
      <div class="exrow"><span>${L("rest", { n: its.length - i - 1 })}</span><button class="exbtn big acc" data-deal ${i >= its.length - 1 ? "disabled" : ""}>🃏 ${L("deal")}</button></div>`;
      c.area.querySelector("[data-deal]").onclick = () => { i++; c.point(); c.say(its[i].a); draw(); if (i >= its.length - 1) setTimeout(() => c.end(), 2500); }; };
    draw();
  } });
  /* una palabra cada vez: anagrama, ahorcado, deletrear, escribir */
  function seq(c, one) { let i = 0; const nx = () => { if (!c.alive()) return; if (i >= c.items.length) return c.end(); one(c.items[i], i, r => { c.mark(c.items[i].a, r); i++; setTimeout(nx, r ? 700 : 1600); }); }; nx(); }
  const hint = (c, it) => `<div class="exq">${c.img(it.img)}${it.b ? `<div class="exqt">${esc(it.b)}</div>` : ""}</div>`;
  def("anagrama", { ico: "🔤", cat: "list", need: needN(1), run(c) {
    seq(c, (it, i, done) => { const W = letters(it.a), bank = shuffle(W.map((l, k) => ({ l, k }))); let got = [];
      if (W.length > 1 && bank.every((x, k) => x.l === W[k])) bank.reverse();
      const draw = () => { c.area.innerHTML = hint(c, it) + `<div class="exslots">${W.map((_, k) => `<span class="exslot">${got[k] ? esc(got[k].l) : ""}</span>`).join("")}</div>
        <div class="extiles">${bank.map((x, k) => `<button class="extile" data-k="${k}" ${got.includes(x) ? "disabled" : ""}>${x.l === " " ? "␣" : esc(x.l)}</button>`).join("")}</div>
        <div class="exrow"><button class="exbtn" data-clr>⌫ ${L("clear")}</button><button class="exbtn" data-skip>${L("skip")}</button></div>`;
        c.area.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { got.push(bank[+b.dataset.k]); draw();
          if (got.length === W.length) { const ok = got.map(x => x.l).join("") === W.join(""); c.area.querySelector(".exslots").classList.add(ok ? "good" : "bad"); if (ok) done(true); else setTimeout(() => { got = []; draw(); c.bad(); }, 700); } });
        c.area.querySelector("[data-clr]").onclick = () => { got.pop(); draw(); }; c.area.querySelector("[data-skip]").onclick = () => done(false); };
      draw(); });
  } });
  def("ahorcado", { ico: "🪢", cat: "list", need: needN(1), run(c) {
    const KB = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");
    seq(c, (it, i, done) => { const W = letters(it.a), N = W.map(l => strip(l)); const used = new Set(); let miss = 0; const MAX = 6;
      const draw = () => { const won = N.every(l => !/[A-ZÑ]/.test(l) || used.has(l));
        c.area.innerHTML = hint(c, it) + `<div class="exhang">${"💀".repeat(miss)}${"❤️".repeat(MAX - miss)}</div>
          <div class="exslots">${W.map((l, k) => `<span class="exslot${/[A-ZÑÁÉÍÓÚÜ]/.test(l) ? "" : " sp"}">${used.has(N[k]) || !/[A-ZÑ]/.test(N[k]) || miss >= MAX ? esc(l) : ""}</span>`).join("")}</div>
          <div class="exkb">${KB.map(k => `<button class="extile sm" data-l="${k}" ${used.has(k) || won || miss >= MAX ? "disabled" : ""}>${k}</button>`).join("")}</div>`;
        c.area.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { const l = b.dataset.l; used.add(l); if (!N.includes(l)) miss++; draw(); });
        if (won) done(true); else if (miss >= MAX) done(false); };
      draw(); });
  } });
  function typed(c, it, prompt, done, strict) {
    c.area.innerHTML = prompt + `<div class="exwrite"><input class="exin" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="exbtn acc" data-go>✔</button></div><div class="exacc">${ACC.map(a => `<button class="extile sm" data-acc="${a}">${a}</button>`).join("")}</div><div class="exrow"><button class="exbtn" data-skip>${L("skip")}</button></div>`;
    const inp = c.area.querySelector(".exin"); setTimeout(() => inp.focus(), 30);
    c.area.querySelectorAll("[data-acc]").forEach(b => b.onclick = () => { inp.value += b.dataset.acc; inp.focus(); });
    const go = () => { if (!inp.value.trim()) return; const ok = same(inp.value, it.a, strict); inp.disabled = true; inp.classList.add(ok ? "good" : "bad");
      if (!ok) c.area.insertAdjacentHTML("beforeend", `<div class="exsol">${L("sol")}: <b>${esc(first(it.a))}</b></div>`); done(ok); };
    c.area.querySelector("[data-go]").onclick = go; inp.onkeydown = e => { if (e.key === "Enter") go(); }; c.area.querySelector("[data-skip]").onclick = () => done(false);
  }
  def("deletrea", { ico: "🐝", cat: "list", need: needN(1), run(c) {
    seq(c, (it, i, done) => { const sayIt = !it.b || c.ex.opts.dict; if (sayIt) setTimeout(() => c.say(first(it.a)), 300);
      typed(c, it, hint(c, sayIt ? { img: it.img, b: "" } : it) + (sayIt ? `<div class="exrow"><button class="exbtn big" data-say>🔊 ${L("listen")}</button></div>` : "") + `<div class="exslots">${letters(it.a).map(l => `<span class="exslot sm${l === " " ? " sp" : ""}"></span>`).join("")}</div>`, done);
      const sb = c.area.querySelector("[data-say]"); if (sb) sb.onclick = () => c.say(first(it.a)); });
  } });
  def("escribe", { ico: "⌨️", cat: "pairs", need: needN(1), run(c) {
    seq(c, (it, i, done) => { const dict = c.ex.opts.dict || !it.b && !it.img; if (dict) setTimeout(() => c.say(first(it.a)), 300);
      typed(c, it, (dict ? `<div class="exq">${c.img(it.img)}<div class="exqt">${L("listen")}</div></div><div class="exrow"><button class="exbtn big" data-say>🔊</button></div>` : hint(c, it)), done, c.ex.opts.strict);
      const sb = c.area.querySelector("[data-say]"); if (sb) sb.onclick = () => c.say(first(it.a)); });
  } });
  def("orden", { ico: "🔢", cat: "list", cols: "a", need: needN(3), run(c) {
    const W = c.ex.items.filter(i => i.a); let bank = shuffle(W.map((it, k) => ({ it, k }))), got = [];
    if (bank.every((x, k) => x.k === k)) bank.reverse();
    const draw = () => { c.area.innerHTML = `<div class="exhelp">${L("tapOrder")}</div><ol class="exord">${got.map((x, k) => `<li><button class="extile wide on" data-u="${k}">${c.img(x.it.img, "xs")}${esc(x.it.a)}</button></li>`).join("")}</ol>
      <div class="extiles col">${bank.filter(x => !got.includes(x)).map(x => `<button class="extile wide" data-b="${x.k}">${c.img(x.it.img, "xs")}${esc(x.it.a)}</button>`).join("")}</div><div class="exrow"><button class="exbtn acc" data-chk ${got.length === W.length ? "" : "disabled"}>${L("check")}</button></div>`;
      c.area.querySelectorAll("[data-b]").forEach(b => b.onclick = () => { got.push(bank.find(x => x.k === +b.dataset.b)); draw(); });
      c.area.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { got.splice(+b.dataset.u, 1); draw(); });
      c.area.querySelector("[data-chk]").onclick = () => { got.forEach((x, k) => { const ok = x.k === k; c.mark(x.it.a, ok); c.area.querySelectorAll(".exord li")[k].classList.add(ok ? "good" : "bad"); }); setTimeout(() => c.end(), 1500); }; };
    draw();
  } });
  def("observar", { ico: "👀", cat: "list", cols: "a", need: needN(4), run(c) {
    const all = c.items, n = Math.max(2, Math.min(8, Math.floor(all.length / 2))), show = all.slice(0, n), sel = new Set();
    c.area.innerHTML = `<div class="exhelp">${L("memorize")}</div><div class="exgrid">${show.map(it => `<div class="excard">${c.img(it.img, "sm")}<b>${esc(it.a)}</b></div>`).join("")}</div>`;
    c.later(() => { const mix = shuffle(all.slice(0, Math.min(all.length, n * 2)));
      c.area.innerHTML = `<div class="exhelp">${L("seen")}</div><div class="exgrid">${mix.map((it, k) => `<button class="excard" data-k="${k}">${c.img(it.img, "sm")}<b>${esc(it.a)}</b></button>`).join("")}</div><div class="exrow"><button class="exbtn acc" data-chk>${L("check")}</button></div>`;
      c.area.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const k = +b.dataset.k; sel.has(k) ? sel.delete(k) : sel.add(k); b.classList.toggle("on"); });
      c.area.querySelector("[data-chk]").onclick = () => { mix.forEach((it, k) => { const was = show.includes(it), on = sel.has(k); if (was || on) c.mark(it.a, was === on); c.area.querySelector(`[data-k="${k}"]`).classList.add(was ? "good" : on ? "bad" : "dim"); }); setTimeout(() => c.end(), 1800); }; }, 3000 + n * 900);
  } });
  def("magneticas", { ico: "🧲", cat: "list", cols: "a", need: needN(2), run(c) {
    let line = [];
    const draw = () => { c.area.innerHTML = `<div class="exboard">${line.map((w, k) => `<button class="exmag on" data-u="${k}">${esc(w)}</button>`).join("") || `<span class="exhelp">${L("yourSentence")}</span>`}</div>
      <div class="extiles">${c.ex.items.filter(i => i.a).map((it, k) => `<button class="exmag" data-k="${k}">${esc(it.a)}</button>`).join("")}</div><div class="exrow"><button class="exbtn" data-clr>⌫</button><button class="exbtn" data-cp>📋 ${L("copy")}</button><button class="exbtn acc" data-end>${L("end")}</button></div>`;
      const W = c.ex.items.filter(i => i.a);
      c.area.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { line.push(W[+b.dataset.k].a); draw(); });
      c.area.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { line.splice(+b.dataset.u, 1); draw(); });
      c.area.querySelector("[data-clr]").onclick = () => { line.pop(); draw(); };
      c.area.querySelector("[data-cp]").onclick = () => { try { navigator.clipboard.writeText(line.join(" ")); } catch (e) {} };
      c.area.querySelector("[data-end]").onclick = () => { c.result.text = line.join(" "); if (line.length) c.ok(); c.end(); }; };
    draw();
  } });
  /* sopa de letras */
  function genWS(words, size) {
    const g = Array(size * size).fill(""), D = [[0, 1], [1, 0], [1, 1], [-1, 1]], placed = [];
    for (const w of [...words].sort((a, b) => b.length - a.length)) { let ok = false;
      for (let t = 0; t < 300 && !ok; t++) { const [dr, dc] = D[rnd(4)], r = rnd(size), col = rnd(size), er = r + dr * (w.length - 1), ec = col + dc * (w.length - 1);
        if (er < 0 || er >= size || ec >= size) continue; let fit = true;
        for (let i = 0; i < w.length && fit; i++) { const x = g[(r + dr * i) * size + col + dc * i]; if (x && x !== w[i]) fit = false; }
        if (!fit) continue; for (let i = 0; i < w.length; i++) g[(r + dr * i) * size + col + dc * i] = w[i]; placed.push({ w, r, c: col, dr, dc }); ok = true; } }
    const AB = "ABCDEFGHIJLMNOPRSTUV"; for (let i = 0; i < g.length; i++) if (!g[i]) g[i] = AB[rnd(AB.length)];
    return { g, placed, size };
  }
  const wsWord = s => strip(first(s)).toUpperCase().replace(/[^A-ZÑ]/g, "");
  def("sopa", { ico: "🔎", cat: "list", need: needN(3), run(c) {
    const its = c.items.filter(i => wsWord(i.a).length >= 2 && wsWord(i.a).length <= 12).slice(0, 15), size = Math.max(8, Math.min(14, Math.max(...its.map(i => wsWord(i.a).length)) + 3));
    const S = genWS(its.map(i => wsWord(i.a)), size), found = new Set(); let a = null;
    const P = S.placed;
    c.area.innerHTML = `<div class="exhelp">${L("findWords")}</div><div class="exws" style="grid-template-columns:repeat(${size},1fr)">${S.g.map((l, k) => `<button class="exwsc" data-k="${k}">${l}</button>`).join("")}</div>
      <div class="exwl">${P.map(p => { const it = its.find(i => wsWord(i.a) === p.w); return `<span data-w="${p.w}">${it && it.b ? esc(it.b) : esc(p.w)}</span>`; }).join("")}</div>`;
    c.area.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const k = +b.dataset.k;
      if (a == null) { a = k; b.classList.add("sel"); return; }
      const r1 = Math.floor(a / size), c1 = a % size, r2 = Math.floor(k / size), c2 = k % size;
      const p = P.find(p => !found.has(p.w) && ((p.r === r1 && p.c === c1 && p.r + p.dr * (p.w.length - 1) === r2 && p.c + p.dc * (p.w.length - 1) === c2) || (p.r === r2 && p.c === c2 && p.r + p.dr * (p.w.length - 1) === r1 && p.c + p.dc * (p.w.length - 1) === c1)));
      c.area.querySelectorAll(".exwsc.sel").forEach(x => x.classList.remove("sel")); a = null;
      if (p) { found.add(p.w); for (let i = 0; i < p.w.length; i++) c.area.querySelector(`[data-k="${(p.r + p.dr * i) * size + p.c + p.dc * i}"]`).classList.add("got");
        c.area.querySelector(`[data-w="${p.w}"]`).classList.add("got"); c.mark(p.w, true); if (found.size === P.length) setTimeout(() => c.end(), 900); } else c.bad(); });
    c.result.tot = P.length;
  } });
  /* --- opción múltiple --- */
  function quiz(c, o = {}) {
    let i = 0, lifelines = { fifty: 1, plus: 1, skip: 1 };
    const nx = () => { if (!c.alive()) return; if (i >= c.items.length) return c.end(); const it = c.items[i], Q = qOpts(it, c.ex.items); let bet = 0, t0 = Date.now();
      const ask = () => { const qt = o.qt ? (c.ex.opts.qt || 20) : 0;
        c.area.innerHTML = `<div class="exprog">${i + 1}/${c.items.length}${bet ? ` · 🎲 ${bet}` : ""}</div>${qHead(c, it)}${qt ? `<div class="exqbar"><i></i></div>` : ""}
          <div class="exopts">${Q.o.map((x, k) => `<button class="exopt c${k % 4}" data-o="${esc(x)}">${esc(x)}</button>`).join("")}</div>
          ${o.lifelines ? `<div class="exrow">${lifelines.fifty ? `<button class="exbtn" data-ll="fifty">${L("fifty")}</button>` : ""}${lifelines.plus ? `<button class="exbtn" data-ll="plus">${L("plusT")}</button>` : ""}${lifelines.skip ? `<button class="exbtn" data-ll="skip">${L("skip")}</button>` : ""}</div>` : ""}`;
        let left = qt, end = Date.now() + qt * 1000;
        if (qt) c.every(() => { const r = Math.max(0, end - Date.now()); const b = c.area.querySelector(".exqbar i"); if (b) b.style.width = (100 * r / (left * 1000)) + "%"; if (r <= 0 && !picked) pick(null); }, 200);
        let picked = false;
        const pick = x => { if (picked) return; picked = true; const ok = x === Q.right;
          c.area.querySelectorAll("[data-o]").forEach(b => { b.disabled = true; if (b.dataset.o === Q.right) b.classList.add("good"); else if (b.dataset.o === x) b.classList.add("bad"); });
          let pts = ok ? (qt ? Math.round(500 + 500 * Math.max(0, end - Date.now()) / (left * 1000)) : 1000) : 0; if (bet) pts = ok ? bet : -bet;
          c.mark(it.a, ok, pts); i++; c.later(nx, ok ? 900 : 1700); };
        c.area.querySelectorAll("[data-o]").forEach(b => b.onclick = () => pick(b.dataset.o));
        c.area.querySelectorAll("[data-ll]").forEach(b => b.onclick = () => { const k = b.dataset.ll; lifelines[k] = 0; b.remove();
          if (k === "fifty") shuffle([...c.area.querySelectorAll("[data-o]")].filter(x => x.dataset.o !== Q.right)).slice(0, Math.max(0, Q.o.length - 2)).forEach(x => x.style.visibility = "hidden");
          if (k === "plus") { end += 10000; left += 10; } if (k === "skip") { picked = true; i++; nx(); } }); };
      if (o.bet) { const pts = c.result.score; c.area.innerHTML = `<div class="exprog">${i + 1}/${c.items.length}</div><div class="exhelp">${L("bet")}</div><div class="exopts">${[100, 200, 500, Math.max(100, pts)].map(v => `<button class="exopt c${v % 4}" data-bet="${v}">${v === Math.max(100, pts) && v > 500 ? "🔥 " : ""}${v}</button>`).join("")}</div>`;
        c.area.querySelectorAll("[data-bet]").forEach(b => b.onclick = () => { bet = +b.dataset.bet; ask(); }); } else ask(); };
    nx();
  }
  def("cuestionario", { ico: "❓", cat: "quiz", cols: "abw", need: needN(1, hasAB), run: c => quiz(c) });
  def("concurso", { ico: "🏆", cat: "quiz", cols: "abw", need: needN(2, hasAB), run: c => quiz(c, { qt: true, lifelines: true }) });
  def("pierde", { ico: "🎲", cat: "quiz", cols: "abw", need: needN(3, hasAB), run: c => quiz(c, { bet: true }) });
  def("acertijo", { ico: "🖼", cat: "quiz", cols: "abw", need: needN(1, hasImg), run(c) {
    const its = c.items.filter(i => i.img && i.b); let i = 0;
    const nx = () => { if (i >= its.length) return c.end(); const it = its[i], N = 25, cov = new Set(shuffle([...Array(N).keys()])); let stop = false;
      c.area.innerHTML = `<div class="exprog">${i + 1}/${its.length}</div><div class="exreveal">${c.img(it.img, "full")}<div class="excover">${[...Array(N).keys()].map(k => `<i data-c="${k}"></i>`).join("")}</div></div>${it.a ? `<div class="exqt">${esc(it.a)}</div>` : ""}<div class="exrow"><button class="exbtn big acc" data-buzz>🔔 ${L("buzz")}</button></div><div id="exOpts"></div>`;
      const order = [...cov]; let k = 0;
      c.every(() => { if (stop || k >= N) return; const x = c.area.querySelector(`[data-c="${order[k++]}"]`); if (x) x.style.opacity = 0; if (k >= N) buzz(); }, 450);
      const buzz = () => { if (stop) return; stop = true; const Q = qOpts(it, its), frac = 1 - k / N;
        c.area.querySelector("[data-buzz]").disabled = true;
        c.area.querySelector("#exOpts").innerHTML = `<div class="exopts">${Q.o.map((x, n) => `<button class="exopt c${n % 4}" data-o="${esc(x)}">${esc(x)}</button>`).join("")}</div>`;
        c.area.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { const ok = b.dataset.o === Q.right; c.area.querySelectorAll(".excover i").forEach(x => x.style.opacity = 0);
          c.area.querySelectorAll("[data-o]").forEach(x => { x.disabled = true; if (x.dataset.o === Q.right) x.classList.add("good"); else if (x === b) x.classList.add("bad"); });
          c.mark(it.a || Q.right, ok, ok ? Math.round(300 + 700 * frac) : 0); i++; c.later(nx, 1500); }); };
      c.area.querySelector("[data-buzz]").onclick = buzz; };
    nx();
  } });
  /* arcade de opción múltiple: fruta voladora, avión, laberinto */
  function arcadeQ(c, mode) {
    let i = 0;
    const nx = () => { if (!c.alive()) return; if (i >= c.items.length || c.lives() <= 0) return c.end(); const it = c.items[i], Q = qOpts(it, c.ex.items, mode === "avion" ? 3 : 4);
      c.area.innerHTML = `<div class="exprog">${i + 1}/${c.items.length} · ${"❤️".repeat(c.lives())}</div>${qHead(c, it)}<div class="exarena ${mode}" tabindex="0"></div>${mode !== "fruta" ? `<div class="expad"><button class="exbtn" data-mv="up">⬆</button>${mode === "laberinto" ? `<button class="exbtn" data-mv="left">⬅</button><button class="exbtn" data-mv="right">➡</button>` : ""}<button class="exbtn" data-mv="down">⬇</button></div>` : ""}`;
      const ar = c.area.querySelector(".exarena"), W = () => ar.clientWidth || 320, H = () => ar.clientHeight || 260;
      let done = false; const fin = (ok, x) => { if (done) return; done = true; c.mark(it.a, ok, ok ? 1000 : 0); if (!ok) c.loseLife(); i++; c.later(nx, 900); };
      if (mode === "fruta") {
        const F = Q.o.map((x, k) => { const d = document.createElement("button"); d.className = "exfruit c" + (k % 4); d.textContent = x; ar.append(d); return { d, x, px: rnd(200), py: rnd(150), vx: (Math.random() < .5 ? -1 : 1) * (1 + Math.random() * 1.5), vy: (Math.random() < .5 ? -1 : 1) * (1 + Math.random() * 1.5) }; });
        F.forEach(f => f.d.onclick = () => { f.d.classList.add(f.x === Q.right ? "good" : "bad"); fin(f.x === Q.right); });
        c.every(() => { F.forEach(f => { const w = W() - f.d.offsetWidth, h = H() - f.d.offsetHeight; f.px += f.vx * 3; f.py += f.vy * 3; if (f.px < 0 || f.px > w) f.vx *= -1; if (f.py < 0 || f.py > h) f.vy *= -1;
          f.px = Math.max(0, Math.min(w, f.px)); f.py = Math.max(0, Math.min(h, f.py)); f.d.style.transform = `translate(${f.px}px,${f.py}px)`; }); }, 40);
      } else if (mode === "avion") {
        let lane = 1; const pl = document.createElement("div"); pl.className = "explane"; pl.textContent = "✈️"; ar.append(pl);
        const O = Q.o.map((x, k) => { const d = document.createElement("div"); d.className = "exobj c" + k; d.textContent = x; ar.append(d); return { d, x, lane: k, px: W() + k * 30 }; });
        const mv = d => { lane = Math.max(0, Math.min(2, lane + (d === "up" ? -1 : 1))); };
        c.area.querySelectorAll("[data-mv]").forEach(b => b.onclick = () => mv(b.dataset.mv)); c.key(e => { if (e.key === "ArrowUp") mv("up"); if (e.key === "ArrowDown") mv("down"); });
        c.every(() => { const lh = H() / 3; pl.style.transform = `translate(10px,${lane * lh + lh / 2 - 20}px)`;
          O.forEach(o => { if (o.gone) return; o.px -= 2.2 * Math.max(1, W() / 700); o.d.style.transform = `translate(${o.px}px,${o.lane * lh + lh / 2 - 16}px)`;
            if (o.px < 60 && o.px > 0 && o.lane === lane) { o.gone = true; o.d.classList.add(o.x === Q.right ? "good" : "bad"); fin(o.x === Q.right); } });
          if (O.every(o => o.px < -o.d.offsetWidth)) fin(false); }, 30);
      } else {
        const N = 9; let pr = 4, pc = 4; const zones = [[0, 0], [0, N - 1], [N - 1, 0], [N - 1, N - 1]].slice(0, Q.o.length), ghosts = [[2, 4], [6, 4]];
        const draw = () => { ar.innerHTML = `<div class="exmaze" style="grid-template-columns:repeat(${N},1fr)">${[...Array(N * N).keys()].map(k => { const r = Math.floor(k / N), cc = k % N, z = zones.findIndex(([zr, zc]) => zr === r && zc === cc);
          return `<span class="${z >= 0 ? "z c" + z : ""}">${r === pr && cc === pc ? "🙂" : ghosts.some(([gr, gc]) => gr === r && gc === cc) ? "👻" : z >= 0 ? esc(Q.o[z]).slice(0, 14) : ""}</span>`; }).join("")}</div>`; };
        const hit = () => { if (ghosts.some(([gr, gc]) => gr === pr && gc === pc)) { pr = 4; pc = 4; c.loseLife(); if (c.lives() <= 0) fin(false); }
          const z = zones.findIndex(([zr, zc]) => zr === pr && zc === pc); if (z >= 0) fin(Q.o[z] === Q.right); };
        const mv = d => { if (done) return; if (d === "up") pr = Math.max(0, pr - 1); if (d === "down") pr = Math.min(N - 1, pr + 1); if (d === "left") pc = Math.max(0, pc - 1); if (d === "right") pc = Math.min(N - 1, pc + 1); hit(); draw(); };
        c.area.querySelectorAll("[data-mv]").forEach(b => b.onclick = () => mv(b.dataset.mv)); c.key(e => { const m = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key]; if (m) { e.preventDefault(); mv(m); } });
        c.every(() => { if (done) return; ghosts.forEach(g => { const d = [[0, 1], [1, 0], [0, -1], [-1, 0]][rnd(4)]; g[0] = Math.max(1, Math.min(N - 2, g[0] + d[0])); g[1] = Math.max(1, Math.min(N - 2, g[1] + d[1])); }); hit(); if (!done) draw(); }, 700);
        draw();
      }
    };
    nx();
  }
  def("fruta", { ico: "🍉", cat: "quiz", cols: "abw", need: needN(1, hasAB), lives: 3, run: c => arcadeQ(c, "fruta") });
  def("avion", { ico: "✈️", cat: "quiz", cols: "abw", need: needN(1, hasAB), lives: 3, run: c => arcadeQ(c, "avion") });
  def("laberinto", { ico: "👻", cat: "quiz", cols: "abw", need: needN(1, hasAB), lives: 3, run: c => arcadeQ(c, "laberinto") });
  /* --- dos columnas --- */
  /* b6 (§2.50 G4): la pareja es su texto (el idioma elegido en «Pareja en») o, si no tiene, SOLO su imagen: nunca imagen + texto */
  const fA = (c, it) => esc(it.a), fB = (c, it) => it.b ? `<span>${esc(it.b)}</span>` : c.img(it.img, "sm");
  def("une", { ico: "🔗", cat: "pairs", need: needN(3, hasAI), run(c) {
    const its = c.items.filter(i => i.a && (i.b || i.img)).slice(0, 12), place = {}; let sel = null;
    const R = shuffle(its.map((it, k) => k));
    const draw = () => { c.area.innerHTML = `<div class="exune">${its.map((it, k) => `<div class="exunr"><span class="exuna">${fA(c, it)}</span><button class="exslotb" data-s="${k}">${place[k] != null ? fB(c, its[place[k]]) : "…"}</button></div>`).join("")}</div>
      <div class="extiles">${R.filter(k => !Object.values(place).includes(k)).map(k => `<button class="extile wide${sel === k ? " on" : ""}" data-b="${k}">${fB(c, its[k])}</button>`).join("")}</div><div class="exrow"><button class="exbtn acc" data-chk ${Object.keys(place).length === its.length ? "" : "disabled"}>${L("check")}</button></div>`;
      c.area.querySelectorAll("[data-b]").forEach(b => b.onclick = () => { sel = +b.dataset.b; draw(); });
      c.area.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { const s = +b.dataset.s; if (sel != null) { place[s] = sel; sel = null; } else delete place[s]; draw(); });
      c.area.querySelector("[data-chk]").onclick = () => { its.forEach((it, k) => { const ok = place[k] === k; c.mark(it.a, ok); c.area.querySelector(`[data-s="${k}"]`).classList.add(ok ? "good" : "bad"); }); c.later(() => c.end(), 1800); }; };
    draw();
  } });
  def("oveja", { ico: "🐑", cat: "pairs", need: needN(3, hasAI), run(c) {
    const its = c.items.filter(i => i.a && (i.b || i.img)).slice(0, 16), left = new Set(its.map((_, k) => k)); let cur = 0;
    const order = shuffle(its.map((_, k) => k));
    const draw = () => { if (cur >= order.length) return c.end(); const q = order[cur];
      c.area.innerHTML = `<div class="exq"><div class="exqt">${fA(c, its[q])}</div></div><div class="exgrid">${its.map((it, k) => left.has(k) ? `<button class="excard" data-k="${k}">${fB(c, it)}</button>` : `<div class="excard gone"></div>`).join("")}</div>`;
      c.area.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const k = +b.dataset.k, ok = k === q; b.classList.add(ok ? "good" : "bad"); c.mark(its[q].a, ok); if (ok) left.delete(k); else left.delete(q); cur++; c.later(draw, ok ? 500 : 1200); }); };
    draw();
  } });
  def("globos", { ico: "🎈", cat: "pairs", need: needN(3, hasAI), run(c) {
    const its = c.items.filter(i => i.a && (i.b || i.img)).slice(0, 12); const order = shuffle(its.map((_, k) => k)); let cur = 0;
    c.area.innerHTML = `<div class="exarena globos"></div><div class="extrain" id="exTrain"></div>`;
    const ar = c.area.querySelector(".exarena"), B = its.map((it, k) => { const d = document.createElement("button"); d.className = "exballoon c" + (k % 4) + (n => n > 11 ? " largo muy" : n > 9 ? " largo" : "")(Math.max(...String(it.a).split(/\s+/).map(w => w.length))); d.innerHTML = fA(c, it); ar.append(d); return { d, k }; });
    /* cada globo sube por su calle y los de la misma calle van a la misma velocidad, separados: no se tapan (v0.43-b2) */
    let calles = 0; const reparte = () => { const n = Math.max(1, Math.min(B.length, Math.floor((ar.clientWidth || 320) / 104))); if (n === calles) return; calles = n; const V = Array.from({ length: n }, () => .28 + Math.random() * .3), O = shuffle(Array.from({ length: n }, (_, i) => i)), alto = 100 * 122 / (ar.clientHeight || 340);
      shuffle(B).forEach((b, i) => { b.c = O[i % n]; b.v = V[b.c]; b.x = (b.c + .5) * 100 / n; b.y = 100 - (b.c % 2) * alto * .4 + Math.floor(i / n) * alto * 1.08; }); };
    const show = () => { if (cur >= order.length) return c.end(); c.area.querySelector("#exTrain").innerHTML = `🚂 ${fB(c, its[order[cur]])}`; };
    B.forEach(b => b.d.onclick = () => { if (b.pop) return; const ok = b.k === order[cur]; if (ok) { b.pop = true; b.d.classList.add("pop"); c.mark(its[b.k].a, true); cur++; show(); } else { b.d.classList.add("bad"); setTimeout(() => b.d.classList.remove("bad"), 400); c.bad(); } });
    c.every(() => { reparte(); const alto = 100 * 122 / (ar.clientHeight || 340); B.forEach(b => { if (b.pop) return; b.y -= b.v; if (b.y < -alto) b.y = Math.max(100, ...B.filter(x => x !== b && !x.pop && x.c === b.c).map(x => x.y + alto * 1.08)); b.d.style.left = `calc(${b.x}% - 48px)`; b.d.style.top = b.y + "%"; }); }, 40);
    show();
  } });
  def("flash", { ico: "📇", cat: "pairs", need: needN(1), run(c) {
    let i = 0, up = false;
    const draw = () => { if (i >= c.items.length) return c.end(); const it = c.items[i];
      c.area.innerHTML = `<div class="exprog">${i + 1}/${c.items.length}</div><button class="exflash${up ? " up" : ""}" data-f><div class="ff">${c.img(it.img)}<b>${esc(it.a)}</b></div><div class="fb">${esc(it.b || it.a)}</div></button>
        <div class="exrow"><button class="exbtn" data-say>🔊</button><button class="exbtn" data-flip>↻ ${L("flip")}</button></div><div class="exrow"><button class="exbtn bad" data-n="0">↻ ${L("dontknow")}</button><button class="exbtn acc" data-n="1">✔ ${L("know")}</button></div>`;
      c.area.querySelector("[data-f]").onclick = c.area.querySelector("[data-flip]").onclick = () => { up = !up; c.area.querySelector(".exflash").classList.toggle("up", up); };
      c.area.querySelector("[data-say]").onclick = () => c.say(up && it.b ? it.b : it.a);
      c.area.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { c.mark(it.a, b.dataset.n === "1"); i++; up = false; draw(); }); };
    draw();
  } });
  def("giratorias", { ico: "🔄", cat: "pairs", need: needN(2), run(c) {
    const its = c.items; let seen = 0;
    c.area.innerHTML = `<div class="exgrid">${its.map((it, k) => `<button class="extile big" data-k="${k}">${k + 1}</button>`).join("")}</div><div id="exBig"></div>`;
    c.area.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const it = its[+b.dataset.k]; if (!b.classList.contains("on")) { b.classList.add("on"); seen++; c.point(); }
      const big = c.area.querySelector("#exBig"); big.innerHTML = `<button class="exflash" data-f><div class="ff">${c.img(it.img)}<b>${esc(it.a)}</b></div><div class="fb">${esc(it.b || it.a)}</div></button>`;
      big.querySelector("[data-f]").onclick = e => e.currentTarget.classList.toggle("up"); c.say(it.a); if (seen === its.length) c.later(() => c.end(), 4000); });
  } });
  def("parejas", { ico: "🧠", cat: "pairs", cols: "ab", need: needN(3), run(c) {
    const its = c.items.slice(0, 10), cards = shuffle(its.flatMap((it, k) => [{ k, h: `<b>${esc(it.a)}</b>` }, { k, h: it.b || it.img ? fB(c, it) : `<b>${esc(it.a)}</b>` }]));      // b6 (G4): palabra ↔ imagen (o su pareja)
    let open = [], got = 0, lock = false;
    c.area.innerHTML = `<div class="exmem">${cards.map((x, n) => `<button class="exmc" data-n="${n}"><span class="b">?</span><span class="f">${x.h}</span></button>`).join("")}</div>`;
    c.area.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { if (lock || b.classList.contains("up")) return; b.classList.add("up"); open.push(b);
      if (open.length === 2) { lock = true; const [x, y] = open, ok = cards[+x.dataset.n].k === cards[+y.dataset.n].k;
        if (ok) { x.classList.add("got"); y.classList.add("got"); got++; c.mark(its[cards[+x.dataset.n].k].a, true); open = []; lock = false; if (got === its.length) c.later(() => c.end(), 800); }
        else { c.bad(); setTimeout(() => { x.classList.remove("up"); y.classList.remove("up"); open = []; lock = false; }, 900); } } });
    c.result.tot = its.length;
  } });
  def("sino", { ico: "⚖️", cat: "pairs", need: needN(3, hasAI), run(c) {
    let i = 0; const its = c.items.filter(i => i.a && (i.b || i.img));
    const nx = () => { if (i >= its.length) return c.end(); const it = its[i], match = Math.random() < .5 || its.length < 2, other = match ? it : shuffle(its.filter(x => x !== it))[0];
      c.area.innerHTML = `<div class="exprog">${i + 1}/${its.length}</div><div class="expair"><div class="excard big"><b>${fA(c, it)}</b></div><div class="excard big">${fB(c, other)}</div></div>
        <div class="exrow"><button class="exbtn big acc" data-y="1">✔ ${L("match")}</button><button class="exbtn big bad" data-y="0">✘ ${L("nomatch")}</button></div>`;
      c.area.querySelectorAll("[data-y]").forEach(b => b.onclick = () => { const ok = (b.dataset.y === "1") === match; b.classList.add(ok ? "good" : "bad"); c.mark(it.a, ok); i++; c.later(nx, 700); }); };
    nx();
  } });
  /* crucigrama sencillo: cruza cada palabra con alguna ya puesta */
  function genCW(words) {
    const cell = new Map(), K = (r, c) => r + "," + c, placed = [];
    const can = (w, r, c, d) => { let cross = 0; for (let i = -1; i <= w.length; i++) { const rr = r + (d ? i : 0), cc = c + (d ? 0 : i), x = cell.get(K(rr, cc));
        if (i < 0 || i === w.length) { if (x) return false; continue; } if (x) { if (x.l !== w[i] || x.d & (d ? 2 : 1)) return false; cross++; }
        else if (cell.has(K(rr + (d ? 0 : 1), cc + (d ? 1 : 0))) || cell.has(K(rr - (d ? 0 : 1), cc - (d ? 1 : 0)))) return false; } return cross > 0; };
    const put = (w, r, c, d, it) => { for (let i = 0; i < w.length; i++) { const k = K(r + (d ? i : 0), c + (d ? 0 : i)), x = cell.get(k); cell.set(k, { l: w[i], d: (x ? x.d : 0) | (d ? 2 : 1) }); } placed.push({ w, r, c, d, it }); };
    const W = [...words].sort((a, b) => b.w.length - a.w.length); if (!W.length) return null; put(W[0].w, 0, 0, 0, W[0].it);
    for (const x of W.slice(1)) { let ok = false; for (const p of shuffle(placed)) { for (let i = 0; i < p.w.length && !ok; i++) for (let j = 0; j < x.w.length && !ok; j++) if (p.w[i] === x.w[j]) {
      const d = p.d ? 0 : 1, r = p.d ? p.r + i : p.r - j, c = p.d ? p.c - j : p.c + i; if (can(x.w, r, c, d)) { put(x.w, r, c, d, x.it); ok = true; } } if (ok) break; } }
    let r0 = 1e9, c0 = 1e9, r1 = -1e9, c1 = -1e9; for (const k of cell.keys()) { const [r, c] = k.split(",").map(Number); r0 = Math.min(r0, r); c0 = Math.min(c0, c); r1 = Math.max(r1, r); c1 = Math.max(c1, c); }
    const ps = placed.map(p => ({ ...p, r: p.r - r0, c: p.c - c0 })), starts = [...new Set(ps.map(p => p.r * 100 + p.c))].sort((a, b) => a - b);
    ps.forEach(p => p.n = starts.indexOf(p.r * 100 + p.c) + 1);
    return { rows: r1 - r0 + 1, cols: c1 - c0 + 1, ps };
  }
  def("crucigrama", { ico: "✏️", cat: "pairs", need: needN(2, hasAB), run(c) {
    const its = c.items.filter(i => wsWord(i.a).length >= 2 && i.b).slice(0, 14), G = genCW(its.map(it => ({ w: wsWord(it.a), it })));
    const at = {}; G.ps.forEach(p => { for (let i = 0; i < p.w.length; i++) at[(p.r + (p.d ? i : 0)) + "," + (p.c + (p.d ? 0 : i))] = p.w[i]; });
    const nums = {}; G.ps.forEach(p => nums[p.r + "," + p.c] = p.n);
    c.area.innerHTML = `<div class="excw" style="grid-template-columns:repeat(${G.cols},minmax(22px,34px))">${[...Array(G.rows * G.cols).keys()].map(k => { const r = Math.floor(k / G.cols), cc = k % G.cols, key = r + "," + cc;
      return at[key] ? `<label class="excwc">${nums[key] ? `<small>${nums[key]}</small>` : ""}<input maxlength="1" data-cw="${key}"></label>` : `<span></span>`; }).join("")}</div>
      <div class="excl"><div><b>${L("across")}</b>${G.ps.filter(p => !p.d).map(p => `<div>${p.n}. ${esc(p.it.b)}</div>`).join("")}</div><div><b>${L("down")}</b>${G.ps.filter(p => p.d).map(p => `<div>${p.n}. ${esc(p.it.b)}</div>`).join("")}</div></div>
      <div class="exrow"><button class="exbtn acc" data-chk>${L("check")}</button></div>`;
    const ins = [...c.area.querySelectorAll("[data-cw]")];
    ins.forEach((inp, n) => inp.oninput = () => { inp.value = inp.value.toUpperCase(); if (inp.value && ins[n + 1]) ins[n + 1].focus(); });
    c.area.querySelector("[data-chk]").onclick = () => { G.ps.forEach(p => { let ok = true; for (let i = 0; i < p.w.length; i++) { const inp = c.area.querySelector(`[data-cw="${(p.r + (p.d ? i : 0)) + "," + (p.c + (p.d ? 0 : i))}"]`); if (strip(inp.value).toUpperCase() !== p.w[i]) ok = false; }
      c.mark(p.it.a, ok); }); ins.forEach(inp => inp.parentNode.classList.add(strip(inp.value).toUpperCase() === at[inp.dataset.cw] ? "good" : "bad")); c.later(() => c.end(), 2000); };
    c.result.tot = G.ps.length;
  } });
  /* --- grupos --- */
  const gname = (c, g) => esc((c.ex.groups || [])[g] || (g + 1));
  def("grupos", { ico: "🗂", cat: "groups", cols: "ag", need: needG, run(c) {
    const its = c.items.filter(i => i.a && i.g != null), G = (c.ex.groups || []).map((g, k) => k).filter(k => c.ex.groups[k]), place = {}; let sel = null;
    const draw = () => { c.area.innerHTML = `<div class="exhelp">${L("tapGroup")}</div><div class="extiles">${its.map((it, k) => place[k] == null ? `<button class="extile wide${sel === k ? " on" : ""}" data-k="${k}">${c.img(it.img, "xs")}${esc(it.a)}</button>` : "").join("")}</div>
      <div class="exgroups">${G.map(g => `<div class="exgrp" data-g="${g}"><b>${gname(c, g)}</b>${its.map((it, k) => place[k] === g ? `<span class="extile sm" data-u="${k}">${esc(it.a)}</span>` : "").join("")}</div>`).join("")}</div>
      <div class="exrow"><button class="exbtn acc" data-chk ${Object.keys(place).length === its.length ? "" : "disabled"}>${L("check")}</button></div>`;
      c.area.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { sel = +b.dataset.k; draw(); });
      c.area.querySelectorAll("[data-g]").forEach(b => b.onclick = e => { if (e.target.closest("[data-u]")) { delete place[+e.target.closest("[data-u]").dataset.u]; return draw(); } if (sel != null) { place[sel] = +b.dataset.g; sel = null; draw(); } });
      c.area.querySelector("[data-chk]").onclick = () => { its.forEach((it, k) => { const ok = place[k] === +it.g; c.mark(it.a, ok); c.area.querySelector(`[data-u="${k}"]`).classList.add(ok ? "good" : "bad"); }); c.later(() => c.end(), 1800); }; };
    draw();
  } });
  function oneByOne(c, ms, btns) {
    let i = 0; const its = c.items.filter(i => i.a && i.g != null);
    const nx = () => { if (!c.alive()) return; if (i >= its.length) return c.end(); const it = its[i]; let done = false;
      c.area.innerHTML = `<div class="exprog">${i + 1}/${its.length}</div>${ms ? `<div class="exqbar"><i></i></div>` : ""}<div class="excard big">${c.img(it.img)}<b>${esc(it.a)}</b></div><div class="exrow">${btns.map(g => `<button class="exbtn big c${g % 4}" data-g="${g}">${gname(c, g)}</button>`).join("")}</div>`;
      const pick = g => { if (done) return; done = true; const ok = g === +it.g; const b = c.area.querySelector(`[data-g="${g}"]`); if (b) b.classList.add(ok ? "good" : "bad"); c.mark(it.a, ok, ok ? 500 : 0); i++; c.later(nx, 500); };
      c.area.querySelectorAll("[data-g]").forEach(b => b.onclick = () => pick(+b.dataset.g));
      if (ms) { const end = Date.now() + ms; c.every(() => { const r = end - Date.now(), bar = c.area.querySelector(".exqbar i"); if (bar) bar.style.width = Math.max(0, 100 * r / ms) + "%"; if (r <= 0) pick(-1); }, 100); } };
    nx();
  }
  def("rapida", { ico: "⚡", cat: "groups", cols: "ag", need: needG, run: c => oneByOne(c, 5000, (c.ex.groups || []).map((g, k) => k).filter(k => c.ex.groups[k])) });
  def("vf", { ico: "✅", cat: "groups", cols: "ag", need: needG, defGroups: ["Verdadero", "Falso"], run: c => oneByOne(c, 3500, [0, 1]) });
  def("topos", { ico: "🔨", cat: "groups", cols: "ag", need: needG, defGroups: ["Correcto", "Incorrecto"], run(c) {
    const its = c.items.filter(i => i.a && i.g != null), good = its.filter(i => +i.g === 0).length; let hits = 0, t = 0, total = Math.max(12, its.length * 2);
    c.area.innerHTML = `<div class="exhelp">${L("hit")} <b>${gname(c, 0)}</b></div><div class="exholes">${[...Array(9).keys()].map(k => `<button class="exhole" data-h="${k}"></button>`).join("")}</div>`;
    const H = [...c.area.querySelectorAll("[data-h]")];
    H.forEach(h => h.onclick = () => { if (!h._it) return; const ok = +h._it.g === 0; h.classList.add(ok ? "good" : "bad"); c.mark(h._it.a, ok, ok ? 300 : -100); h._it = null; setTimeout(() => { h.className = "exhole"; h.textContent = ""; }, 300); });
    c.every(() => { if (t++ >= total) return c.end(); H.forEach(h => { h._it = null; h.className = "exhole"; h.textContent = ""; }); shuffle(H).slice(0, 2).forEach(h => { const it = its[rnd(its.length)]; h._it = it; h.classList.add("up"); h.textContent = it.a; }); }, 1400);
    c.result.tot = total;
  } });
  /* --- texto y frases --- */
  def("completar", { ico: "📝", cat: "text", cols: "", need: ex => /\[[^\]]+\]/.test(ex.text || "") ? "" : L("empty") + " ([…])", run(c) {
    const parts = []; String(c.ex.text || "").replace(/\[([^\]]+)\]|([^[]+)/g, (m, g, x) => parts.push(g != null ? { g } : { x }));
    const gaps = parts.filter(p => p.g), bank = shuffle([...gaps.map(p => p.g), ...vals(c.ex.extra).filter(Boolean)]), fill = {}; let sel = null;
    const draw = () => { let gi = -1; c.area.innerHTML = `<div class="exhelp">${L("tapGap")}</div><div class="extext">${parts.map(p => p.x != null ? esc(p.x).replace(/\n/g, "<br>") : (gi++, `<button class="exgap" data-gap="${gi}">${fill[gi] != null ? esc(bank[fill[gi]]) : "____"}</button>`)).join("")}</div>
      <div class="extiles">${bank.map((w, k) => Object.values(fill).includes(k) ? "" : `<button class="extile${sel === k ? " on" : ""}" data-k="${k}">${esc(w)}</button>`).join("")}</div><div class="exrow"><button class="exbtn acc" data-chk ${Object.keys(fill).length === gaps.length ? "" : "disabled"}>${L("check")}</button></div>`;
      c.area.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { sel = +b.dataset.k; draw(); });
      c.area.querySelectorAll("[data-gap]").forEach(b => b.onclick = () => { const g = +b.dataset.gap; if (sel != null) { fill[g] = sel; sel = null; } else delete fill[g]; draw(); });
      c.area.querySelector("[data-chk]").onclick = () => { gaps.forEach((p, g) => { const ok = clean(bank[fill[g]]) === clean(p.g); c.mark(p.g, ok); c.area.querySelector(`[data-gap="${g}"]`).classList.add(ok ? "good" : "bad"); }); c.later(() => c.end(), 1800); }; };
    draw(); c.result.tot = gaps.length;
  } });
  def("reordenar", { ico: "🔀", cat: "text", cols: "ab", need: needN(1), run(c) {
    seq(c, (it, i, done) => { const W = first(it.a).includes("/") ? first(it.a).split("/").map(x => x.trim()).filter(Boolean) : first(it.a).split(/\s+/).filter(Boolean); let bank = shuffle(W.map((w, k) => ({ w, k }))), got = [];
      if (W.length > 1 && bank.every((x, k) => x.k === k)) bank.reverse();
      const draw = () => { c.area.innerHTML = hint(c, it) + `<div class="exboard">${got.map((x, k) => `<button class="extile on" data-u="${k}">${esc(x.w)}</button>`).join("") || `<span class="exhelp">${L("tapOrder")}</span>`}</div>
        <div class="extiles">${bank.filter(x => !got.includes(x)).map(x => `<button class="extile" data-b="${x.k}">${esc(x.w)}</button>`).join("")}</div><div class="exrow"><button class="exbtn acc" data-chk ${got.length === W.length ? "" : "disabled"}>${L("check")}</button></div>`;
        c.area.querySelectorAll("[data-b]").forEach(b => b.onclick = () => { got.push(bank.find(x => x.k === +b.dataset.b)); draw(); });
        c.area.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { got.splice(+b.dataset.u, 1); draw(); });
        c.area.querySelector("[data-chk]").onclick = () => { const ok = got.map(x => x.w).join(" ") === W.join(" "); c.area.querySelector(".exboard").classList.add(ok ? "good" : "bad"); if (!ok) c.area.insertAdjacentHTML("beforeend", `<div class="exsol">${esc(W.join(" "))}</div>`); done(ok); }; };
      draw(); });
  } });
  /* --- especiales --- */
  def("diagrama", { ico: "📍", cat: "special", cols: "", need: ex => ex.diag && ex.diag.img && vals(ex.diag.pins).length >= 2 ? "" : L("empty") + " (🖼 + 📍)", run(c) {
    const P = vals(c.ex.diag.pins), place = {}; let sel = null;
    const draw = () => { c.area.innerHTML = `<div class="exhelp">${L("tapPin")}</div><div class="exdiag">${c.img(c.ex.diag.img, "full")}${P.map((p, k) => `<button class="expin" data-p="${k}" style="left:${p.x}%;top:${p.y}%">${place[k] != null ? esc(P[place[k]].t) : k + 1}</button>`).join("")}</div>
      <div class="extiles">${shuffle(P.map((p, k) => k)).filter(k => !Object.values(place).includes(k)).sort((a, b) => P[a].t.localeCompare(P[b].t)).map(k => `<button class="extile${sel === k ? " on" : ""}" data-k="${k}">${esc(P[k].t)}</button>`).join("")}</div>
      <div class="exrow"><button class="exbtn acc" data-chk ${Object.keys(place).length === P.length ? "" : "disabled"}>${L("check")}</button></div>`;
      c.area.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { sel = +b.dataset.k; draw(); });
      c.area.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { const p = +b.dataset.p; if (sel != null) { place[p] = sel; sel = null; } else delete place[p]; draw(); });
      c.area.querySelector("[data-chk]").onclick = () => { P.forEach((p, k) => { const ok = place[k] === k; c.mark(p.t, ok); c.area.querySelector(`[data-p="${k}"]`).classList.add(ok ? "good" : "bad"); }); c.later(() => c.end(), 1800); }; };
    draw(); c.result.tot = P.length;
  } });
  def("mates", { ico: "🧮", cat: "special", cols: "abw", generator: true, need: needN(1, hasAB), run: c => quiz(c) });
  const ORDER = ["cuestionario", "concurso", "pierde", "acertijo", "fruta", "avion", "laberinto", "une", "oveja", "globos", "flash", "giratorias", "parejas", "sino", "crucigrama", "escribe",
    "anagrama", "ahorcado", "sopa", "deletrea", "orden", "observar", "magneticas", "grupos", "rapida", "vf", "topos", "completar", "reordenar", "diagrama", "mates", "rueda", "cajas", "cartas"];

  /* generador de matemáticas → items de opción múltiple */
  function mathGen(op, lvl, n) {
    const R = (a, b) => a + rnd(b - a + 1), out = [], seen = new Set(), ops = op === "mix" ? ["+", "−", "×", "÷"] : [op];
    for (let t = 0; out.length < n && t < n * 30; t++) { const o = ops[rnd(ops.length)]; let a, b, r;
      const max = { "10": 10, "20": 20, "100": 100, "2d": 99, "3d": 999 }[lvl] || 20;
      if (lvl === "dec") { a = R(1, 99) / 10; b = R(1, 99) / 10; } else if (lvl === "frac") { a = R(1, 9); b = R(1, 9); } else { a = R(o === "×" || o === "÷" ? 1 : 0, o === "×" || o === "÷" ? Math.min(max, 12) : max); b = R(o === "×" || o === "÷" ? 1 : 0, o === "×" || o === "÷" ? Math.min(max, 12) : max); }
      if (lvl === "frac") { const d = R(2, 9); r = o === "+" ? `${a + b}/${d}` : o === "−" ? `${Math.max(a, b) - Math.min(a, b)}/${d}` : o === "×" ? `${a * b}/${d * d}` : `${a}/${b}`; const q = o === "÷" ? `${a}/${d} ÷ ${b}/${d}` : o === "−" ? `${Math.max(a, b)}/${d} − ${Math.min(a, b)}/${d}` : `${a}/${d} ${o} ${b}/${d}`; if (!seen.has(q)) { seen.add(q); out.push({ a: q + " =", b: r }); } continue; }
      if (o === "−" && b > a) [a, b] = [b, a]; if (o === "÷") { r = a; a = a * b; }
      else r = o === "+" ? a + b : o === "−" ? a - b : a * b;
      if (lvl === "dec") r = Math.round((o === "÷" ? a / b : r) * 100) / 100;
      const q = lvl === "miss" ? `${a} ${o} ? = ${o === "÷" ? r : r}` : `${a} ${o} ${b} =`, ans = lvl === "miss" ? String(o === "÷" ? b : b) : String(r);
      if (seen.has(q)) continue; seen.add(q);
      const w = new Set(); for (let k = 1; w.size < 3 && k < 20; k++) { const v = +ans + (rnd(2) ? k : -k) * (lvl === "dec" ? .1 : 1); if (v >= 0 && String(Math.round(v * 100) / 100) !== ans) w.add(String(Math.round(v * 100) / 100)); }
      out.push({ a: q, b: ans, w: [...w] }); }
    return out;
  }

  /* ---------- reproductor común ---------- */
  function normEx(ex) {
    ex = Object.assign({}, ex); ex.items = vals(ex.items).map(i => ({ a: String(i.a || ""), b: String(i.b || ""), img: i.img || "", g: i.g == null || i.g === "" ? null : +i.g, w: vals(i.w).map(String).filter(Boolean) })).filter(i => i.a || i.b || i.img);
    ex.groups = vals(ex.groups).map(String); ex.extra = vals(ex.extra).map(String); ex.opts = Object.assign({ timer: 0, qt: 20, lives: 3, dict: false, strict: false, shuffle: true }, ex.opts || {});
    if (!ex.groups.length && T[ex.tpl] && T[ex.tpl].defGroups) ex.groups = T[ex.tpl].defGroups.slice();
    return ex;
  }
  const need = ex => { ex = normEx(ex); const tp = T[ex.tpl]; return tp ? tp.need(ex) : "?"; };
  const compat = ex => { ex = normEx(ex); return ORDER.filter(k => !T[k].generator && !T[k].need(Object.assign({}, ex, { tpl: k, groups: ex.groups.length ? ex.groups : (T[k].defGroups || []) }))); };
  function say(text, lang) { try { if (!window.speechSynthesis || !text) return; const u = new SpeechSynthesisUtterance(String(text).replace(/[\[\]]/g, "")); u.lang = { es: "es-ES", et: "et-EE", en: "en-GB", ru: "ru-RU" }[lang || "es"] || lang || "es-ES"; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
  function play(root, exIn, o = {}) {
    if (o.lang) LANG = o.lang;
    const ex = normEx(exIn), tp = T[ex.tpl] || T.cuestionario, imgs = o.imgs || ex.imgs || {}, offs = [], keys = [];
    let alive = true, lives = ex.opts.lives || tp.lives || 3; const t0 = Date.now();
    const result = { score: 0, ok: 0, bad: 0, tot: 0, ms: 0, d: [] };
    root.innerHTML = `<div class="explayer exs-${esc(ex.style || "pizarra")}${o.board ? " board" : ""}"><div class="exhud"><b class="exttl">${tp.ico} ${esc(ex.name || "")}</b><span class="sp"></span><span data-hs>⭐ 0</span><span data-hk>✔ 0 · ✘ 0</span><span data-ht></span><button class="exx" data-x title="${L("end")}">✕</button></div><div class="exarea"></div></div>`;
    if (o.boton) root.querySelector(".exhud").insertBefore(o.boton, root.querySelector("[data-x]"));
    const area = root.querySelector(".exarea"), hud = () => { const s = root.querySelector("[data-hs]"); if (s) { s.textContent = "⭐ " + result.score; root.querySelector("[data-hk]").textContent = `✔ ${result.ok} · ✘ ${result.bad}`; } };
    const kh = e => keys.forEach(f => f(e)); document.addEventListener("keydown", kh);
    const c = {
      ex, area, imgs, L, esc, alive: () => alive, result,
      items: ex.opts.shuffle === false || ["orden"].includes(ex.tpl) ? ex.items.slice() : shuffle(ex.items),
      img: (k, cls = "") => k && imgs[k] ? `<img class="eximg ${cls}" src="${imgs[k]}" alt="">` : "",
      say: txt => say(txt, ex.lang), point: (v = 0) => { result.score += v; hud(); },
      ok: (v = 1000) => { result.ok++; result.score += v; hud(); }, bad: (v = 0) => { result.bad++; result.score += v; hud(); },
      mark: (a, ok, pts) => { result.d.push({ a: String(a || "").slice(0, 60), ok: !!ok }); if (ok) c.ok(pts == null ? 1000 : pts); else c.bad(pts && pts < 0 ? pts : 0); },
      lives: () => lives, loseLife: () => { lives--; },
      every: (f, ms) => { const id = setInterval(() => { if (!alive) return clearInterval(id); f(); }, ms); offs.push(() => clearInterval(id)); return id; },
      later: (f, ms) => { const id = setTimeout(() => alive && f(), ms); offs.push(() => clearTimeout(id)); },
      key: f => keys.push(f),
      end: extra => { if (!alive) return; alive = false; offs.forEach(f => f()); document.removeEventListener("keydown", kh);
        result.ms = Date.now() - t0; result.tot = result.tot || result.d.length || ex.items.length; Object.assign(result, extra || {});
        area.innerHTML = `<div class="exend"><div class="exbig">🏁 ${L("done")}</div><div class="exstat"><span>⭐ ${result.score}</span><span>✔ ${result.ok}</span><span>✘ ${result.bad}</span><span>⏱ ${Math.round(result.ms / 1000)} s</span></div>
          ${result.d.length ? `<div class="exdl">${result.d.map(x => `<span class="${x.ok ? "good" : "bad"}">${x.ok ? "✔" : "✘"} ${esc(x.a)}</span>`).join("")}</div>` : ""}${result.text ? `<div class="excard">${esc(result.text)}</div>` : ""}
          ${o.noAgain && !o.cont ? "" : `<div class="exrow">${o.noAgain ? "" : `<button class="exbtn ${o.cont ? "" : "acc "}big" data-again>↻ ${L("again")}</button>`}${o.cont ? `<button class="exbtn acc big" data-cont>${L("cont")} ➜</button>` : ""}</div>`}</div>`;
        const co = area.querySelector("[data-cont]"); if (co) { co.onclick = () => o.onClose && o.onClose(); co.focus(); }
        const ag = area.querySelector("[data-again]"); if (ag) ag.onclick = () => play(root, exIn, o);
        o.onEnd && o.onEnd(result); }
    };
    root.querySelector("[data-x]").onclick = () => { if (o.onClose) { c.end(); o.onClose(); } else c.end(); };
    if (ex.opts.timer > 0) { const end = Date.now() + ex.opts.timer * 1000; c.every(() => { const r = Math.max(0, end - Date.now()), el = root.querySelector("[data-ht]"); if (el) el.textContent = "⏱ " + Math.ceil(r / 1000); if (r <= 0) c.end(); }, 250); }
    const msg = tp.need(ex); if (msg) { area.innerHTML = `<div class="exend"><p>${esc(msg)}</p></div>`; return { stop: () => { alive = false; } }; }
    try { tp.run(c); } catch (e) { console.error(e); area.innerHTML = `<p>⚠ ${esc(e.message)}</p>`; }
    return { stop: () => { if (alive) { alive = false; offs.forEach(f => f()); document.removeEventListener("keydown", kh); } }, end: () => c.end(), c };
  }
  return { T, ORDER, CATS: C, play, need, compat, normEx, mathGen, say, L, esc, setLang: l => { LANG = TX[l] ? l : "es"; }, TX, qOpts };
})();
