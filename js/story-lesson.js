/* VD Manager · Historia (Fase 12B) · motor de lección tipo Duolingo. Sin Firebase: recibe las preguntas y devuelve el resultado.
   VDLesson.play({title, items, kind:"lesson"|"read"|"listen"|"test"|"boss", text, audio:{text,lang,yt,a,b}, hearts (0 = sin vidas), tildeFrom, langB,
                  pool:[preguntas del mundo para distractores], getImg(k)→dataURL, stars:[60,80,95], pass (% para aprobar; jefe), requeue, onEnd(res), onQuit()})
     res = {pct, ok, bad, tot, stars, passed, ms, hearts, out:"done"|"hearts"|"quit", d:[{t, lv, ok, a}]}
   VDLesson.boss({mode:"tenis"|"flota", lvl, items, …mismas opciones}) → partido contra el jefe con TN / FL (las preguntas salen de items).
   Tipos (js/story-core.js): imgword pairs trans color tf gap tilde writeimg build classify label pick expr audiogap dictado. */
window.VDLesson = (function () {
  "use strict";
  const C = () => window.VDStoryCore;
  let TT = null; const tr = (k, o) => (TT ? TT(k, o) : k);      // el traductor llega con setT (story.js le pasa V.t)
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const vals = o => Array.isArray(o) ? o.filter(x => x != null) : o && typeof o === "object" ? Object.values(o) : [];
  const ART = /^(el|la|los|las|un|una|unos|unas|lo)\s+/i;
  const clean = s => String(s || "").toLowerCase().replace(/[¡!¿?.,;:"«»()]/g, " ").replace(/\s+/g, " ").trim();
  const noAcc = s => s.replace(/ñ/g, "\u0001").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\u0001/g, "ñ");
  /* compara una respuesta escrita: alternativas con | o /; con «strict» la tilde cuenta como fallo; sin «strict», acierto con aviso */
  function cmp(inp, target, strict) {
    const a = clean(inp), alts = String(target || "").split(/\s*[|/]\s*/).map(clean).filter(Boolean);
    const forms = x => [x, x.replace(ART, "")];                      // con o sin artículo
    const same = (f) => alts.some(b => forms(a).some(x => forms(b).some(y => f(x) === f(y))));
    if (same(x => x)) return { ok: true };
    if (same(noAcc)) return strict ? { ok: false, acc: true } : { ok: true, warn: true };
    return { ok: false };
  }
  const LANGS = { es: "es-ES", et: "et-EE", en: "en-GB", ru: "ru-RU" };
  function say(txt, lang, slow) {
    try { const u = new SpeechSynthesisUtterance(String(txt || "")); u.lang = LANGS[lang] || "es-ES"; u.rate = slow ? 0.6 : 0.95;
      const vs = speechSynthesis.getVoices ? speechSynthesis.getVoices() : []; const v = vs.find(x => x.lang && x.lang.toLowerCase().startsWith((lang || "es").toLowerCase())); if (v) u.voice = v;
      speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
  }
  const fill = s => String(s || "").replace(/\[([^\]]+)\]/g, "$1");
  /* clave estable de una pregunta (para el repaso y las estadísticas): hash del contenido sin el nivel */
  function keyOf(q) { const o = Object.assign({}, q); delete o.lv; delete o.__seen; let h = 5381; const s = JSON.stringify(o); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return "q" + h.toString(36); }
  const COLORS = () => C().COLORS;
  /* dibujos para «Colorea» (N2): una zona que se pinta (.z) y trazos fijos */
  const DRAW = {
    manzana: `<path class="z" d="M50 30c-14-10-36-4-36 22 0 22 16 40 28 40 4 0 6-2 8-2s4 2 8 2c12 0 28-18 28-40 0-26-22-32-36-22z"/><path d="M50 30c0-10 4-16 10-20" class="s"/><path d="M52 18c8-8 18-6 22-2-8 6-16 6-22 2z" class="s"/>`,
    casa: `<path class="z" d="M18 50 50 20l32 30v40H18z"/><path d="M42 90V66h16v24" class="s"/><path d="M12 54 50 18l38 36" class="s"/>`,
    coche: `<path class="z" d="M10 64v-12l14-4 10-14h32l12 14 12 4v12z"/><circle cx="30" cy="68" r="9" class="s"/><circle cx="72" cy="68" r="9" class="s"/>`,
    camiseta: `<path class="z" d="M34 14 18 22 8 40l14 8 6-8v48h44V40l6 8 14-8-10-18-16-8c-2 8-8 12-16 12s-14-4-16-12z"/>`,
    sol: `<circle class="z" cx="50" cy="50" r="20"/><path class="s" d="M50 10v14M50 76v14M10 50h14M76 50h14M22 22l10 10M68 68l10 10M78 22 68 32M22 78l10-10"/>`,
    "árbol": `<path class="z" d="M50 8c-20 0-32 16-28 32-10 6-10 24 6 28h44c16-4 16-22 6-28 4-16-8-32-28-32z"/><path class="s" d="M46 68h8v26h-8z"/>`,
    flor: `<g class="z"><circle cx="50" cy="26" r="12"/><circle cx="68" cy="40" r="12"/><circle cx="32" cy="40" r="12"/><circle cx="60" cy="60" r="12"/><circle cx="40" cy="60" r="12"/></g><circle cx="50" cy="44" r="8" class="s"/><path class="s" d="M50 70v26"/>`,
    pez: `<path class="z" d="M14 50c14-20 44-22 60 0-16 22-46 20-60 0z"/><path class="z" d="m74 50 16-14v28z"/><circle cx="30" cy="46" r="3" class="s"/>`,
    pelota: `<circle class="z" cx="50" cy="50" r="34"/><path class="s" d="M16 50h68M50 16c-14 18-14 50 0 68M50 16c14 18 14 50 0 68"/>`,
    gato: `<path class="z" d="M24 30 30 8l12 14h16l12-14 6 22c6 8 8 16 8 24 0 18-16 32-34 32S16 72 16 54c0-8 2-16 8-24z"/><circle cx="38" cy="48" r="3" class="s"/><circle cx="62" cy="48" r="3" class="s"/><path class="s" d="M46 60h8l-4 4z"/>`,
    perro: `<path class="z" d="M28 30c0-10 10-18 22-18s22 8 22 18v26c0 16-10 28-22 28S28 72 28 56z"/><path class="z" d="M28 30 12 40l8 22 10-8zM72 30l16 10-8 22-10-8z"/><circle cx="42" cy="44" r="3" class="s"/><circle cx="58" cy="44" r="3" class="s"/><circle cx="50" cy="58" r="4" class="s"/>`,
    barco: `<path class="z" d="M10 62h80l-12 22H22z"/><path class="s" d="M48 62V12"/><path class="z" d="m50 14 26 40H50z"/>`
  };

  /* ---------- palabras del mundo para distractores ---------- */
  function wordsOf(items) {
    const es = new Set(), b = new Set(), ph = new Set();
    vals(items).forEach(q => {
      if (q.t === "imgword" || q.t === "writeimg" || q.t === "dictado" || q.t === "tilde") { if (q.a && !/\s.+\s/.test(q.a)) es.add(q.a); }
      if (q.t === "trans") { (String(q.a).replace(ART, "").split(" ").length > 1 ? ph : es).add(q.a); if (q.b) b.add(q.b); }
      if (q.t === "pairs") vals(q.p).forEach(p => { es.add(p.l); b.add(p.r); });
      if (q.t === "build" || q.t === "dictado") String(q.a || "").split(/\s+/).forEach(w => { if (w.length > 1) ph.add(w); });
    });
    return { es: [...es], b: [...b], ph: [...ph] };
  }
  /* 4 opciones: las incorrectas se parecen a la correcta (mismo nº de palabras y artículo sí/no) si las hay */
  const opts4 = (right, cands, n = 4) => {
    const R = String(right), nw = x => String(x).replace(ART, "").split(/\s+/).length, hasArt = x => ART.test(String(x));
    const pool = shuf(cands.filter(x => clean(x) !== clean(R) && clean(String(x).replace(ART, "")) !== clean(R.replace(ART, ""))));
    const score = x => (nw(x) === nw(R) ? 0 : 2) + (hasArt(x) === hasArt(R) ? 0 : 1);
    return shuf([R, ...pool.sort((a, b) => score(a) - score(b)).slice(0, n - 1)]);
  };

  /* ---------- orden de una lección: por nivel, mezclando dentro de cada nivel ---------- */
  const orderByLevel = items => { const lv = q => C().lvOf(q); return shuf(items).sort((a, b) => lv(a) - lv(b)); };

  /* ======================= PLAY ======================= */
  function play(o) {
    o = Object.assign({ hearts: 3, tildeFrom: 3, stars: [60, 80, 95], requeue: true, kind: "lesson" }, o || {});
    const items = vals(o.items).filter(q => C().QT[q.t] && !C().need(q));
    const W = wordsOf([...items, ...vals(o.pool)]);
    const ov = document.createElement("div"); ov.className = "slwrap"; document.body.append(ov); document.body.classList.add("slopen");
    const S = { q: o.kind === "test" || o.kind === "boss" ? items.slice() : orderByLevel(items), i: 0, first: {}, ok: 0, bad: 0, hearts: o.hearts || 0, t0: Date.now(), d: [], again: [], done: false, cur: null, act: 0, last: Date.now() };
    const tick = () => { const n = Date.now(); if (document.visibilityState !== "hidden") S.act += Math.min(n - S.last, 120000); S.last = n; };      // tiempo activo
    const vis = () => { if (document.visibilityState === "hidden") tick(); else S.last = Date.now(); };
    ov.addEventListener("pointerdown", tick, true); ov.addEventListener("keydown", tick, true); document.addEventListener("visibilitychange", vis);
    const imgs = {}; let alive = true;
    const close = () => { alive = false; try { speechSynthesis.cancel(); } catch (e) {} document.removeEventListener("keydown", key); document.removeEventListener("visibilitychange", vis); ov.remove(); if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen"); };
    const key = e => { if (!alive) return; if (e.key === "Enter" && !e.isComposing) { const b = ov.querySelector("#slGo:not([disabled])") || ov.querySelector("#slNext"); if (b && document.activeElement && document.activeElement.tagName !== "BUTTON") { e.preventDefault(); b.click(); } } };
    document.addEventListener("keydown", key);
    const total = () => S.q.length;
    function frame(body, foot) {
      const pr = Math.round(100 * Math.min(S.i, total()) / Math.max(1, total()));
      ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="slX" title="${esc(tr("slQuit"))}">✕</button><div class="slbar"><i style="width:${pr}%"></i></div>
          ${o.kind === "read" && o.text ? `<button class="btn small" id="slTxt">📄</button>` : ""}${o.kind === "listen" && o.audio && o.audio.text ? `<button class="btn small" id="slAud">🔊</button>` : ""}
          <span class="slhearts">${o.hearts ? "❤ " + S.hearts : "∞"}</span></div>
        <div class="slmain">${body}</div><div class="slfoot" id="slFoot">${foot || ""}</div></div>`;
      ov.querySelector("#slX").onclick = () => quit();
      const tx = ov.querySelector("#slTxt"); if (tx) tx.onclick = () => panel(`<h3>📄 ${esc(o.title || "")}</h3><div class="slread">${esc(o.text)}</div>`);
      const au = ov.querySelector("#slAud"); if (au) au.onclick = () => say(o.audio.text, o.audio.lang);
    }
    function panel(html) {
      const p = document.createElement("div"); p.className = "slpanel"; p.innerHTML = `<div class="slpbox">${html}<div class="mbtns"><button class="btn acc" id="slPOk">${esc(tr("slBack"))}</button></div></div>`;
      ov.append(p); p.querySelector("#slPOk").onclick = () => p.remove();
    }
    function quit() {
      if (S.done) { const n = ov.querySelector("#slNext"); if (n) n.click(); return; }       // en la pantalla final, ✕ = Continuar
      if (!confirm(tr("slQuitQ"))) return;
      finish("quit");
    }
    /* intro de lectura/escucha */
    function intro() {
      if (o.kind === "read" && o.text) {
        frame(`<h2 class="slh">📖 ${esc(o.title || "")}</h2><div class="slread big">${esc(o.text)}</div>`, `<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slStart"))} ➜</button>`);
        ov.querySelector("#slNext").onclick = () => next(); return;
      }
      if (o.kind === "listen" && o.audio && (o.audio.text || o.audio.yt)) {
        const yt = o.audio.yt && ytId(o.audio.yt);
        frame(`<h2 class="slh">🎧 ${esc(o.title || "")}</h2>
          ${yt ? `<div class="slyt"><iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0${o.audio.a ? "&start=" + Math.floor(o.audio.a) : ""}${o.audio.b ? "&end=" + Math.ceil(o.audio.b) : ""}" allow="autoplay; encrypted-media" allowfullscreen></iframe></div>` : ""}
          ${o.audio.text ? `<div class="row c"><button class="btn big" id="slPlay">🔊 ${esc(tr("slListen"))}</button><button class="btn big" id="slSlow">🐢</button></div><p class="muted c">${esc(tr("slListenH"))}</p>` : ""}`,
          `<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slStart"))} ➜</button>`);
        const p = ov.querySelector("#slPlay"); if (p) { p.onclick = () => say(o.audio.text, o.audio.lang); ov.querySelector("#slSlow").onclick = () => say(o.audio.text, o.audio.lang, true); setTimeout(() => alive && say(o.audio.text, o.audio.lang), 400); }
        ov.querySelector("#slNext").onclick = () => next(); return;
      }
      next();
    }
    function next() {
      if (!alive) return;
      if (S.i >= S.q.length) { if (S.again.length && o.requeue) { S.q.push(...S.again); S.again = []; } else return finish("done"); }
      const q = S.q[S.i]; S.cur = { q, idx: S.i, lv: C().lvOf(q) };
      ask(q, S.cur.lv, r => answered(q, r));
    }
    /* pinta una pregunta y llama a cb({ok, sol, warn}) tras «Comprobar» */
    function ask(q, lv, cb) {
      const R = render(q, lv, o, W, imgs);
      frame(`<div class="slq" data-t="${q.t}"><p class="slprompt">${R.prompt}</p>${R.html}</div>`,
        `<span class="sllv">N${lv}</span><span class="sp"></span><button class="btn acc big" id="slGo" ${R.auto ? "style=\"display:none\"" : "disabled"}>${esc(tr("slCheck"))}</button>`);
      const box = ov.querySelector(".slq"), go = ov.querySelector("#slGo");
      const ready = v => { go.disabled = !v; };
      R.wire(box, ready, res => done(res));
      const done = res => { go.disabled = true; cb(res); };
      go.onclick = () => { const res = R.check(); if (res) done(res); };
      const f = box.querySelector("input"); if (f && !("ontouchstart" in window)) setTimeout(() => f.focus(), 50);
    }
    function answered(q, r) {
      const k = S.cur.idx, firstTry = !(q.__seen);
      if (firstTry) { q.__seen = 1; if (r.ok) S.ok++; else S.bad++; S.d.push({ t: q.t, lv: S.cur.lv, ok: !!r.ok, a: r.sol || "", k: keyOf(q) }); }
      if (!r.ok) { if (o.requeue && o.kind !== "test" && o.kind !== "boss" && firstTry) S.again.push(q); if (o.hearts) S.hearts--; }
      const foot = ov.querySelector("#slFoot");
      foot.className = "slfoot " + (r.ok ? "ok" : "bad");
      foot.innerHTML = `<div class="slverd"><b>${r.ok ? "✔ " + esc(tr(r.warn ? "slOkAcc" : pickOk())) : "✘ " + esc(tr(r.acc ? "slAccent" : "slWrong"))}</b>${r.sol && (!r.ok || r.warn) ? `<span>${esc(tr("slSol"))}: <b>${esc(r.sol)}</b></span>` : ""}</div>
        ${r.say ? `<button class="btn" id="slSay">🔊</button>` : ""}<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slContinue"))}</button>`;
      const hs = ov.querySelector(".slhearts"); if (hs && o.hearts) hs.textContent = "❤ " + S.hearts;
      const sb = ov.querySelector("#slSay"); if (sb) sb.onclick = () => say(r.say, "es");
      ov.querySelector("#slNext").onclick = () => { if (o.hearts && S.hearts <= 0) return finish("hearts"); S.i = k + 1; next(); };
      ov.querySelector("#slNext").focus();
      try { if (window.GM && GM.kit && GM.kit.sfx) GM.kit.sfx(r.ok ? "ok" : "bad"); } catch (e) {}
    }
    const pickOk = () => ["slOk1", "slOk2", "slOk3"][Math.floor(Math.random() * 3)];
    function finish(out) {
      if (S.done) return; S.done = true;
      const tot = S.ok + S.bad, pct = tot ? Math.round(100 * S.ok / tot) : 0;
      const pass = o.pass || o.stars[0];
      const passed = out === "done" && pct >= pass;
      const stars = out === "done" ? (pct >= o.stars[2] ? 3 : pct >= o.stars[1] ? 2 : pct >= o.stars[0] ? 1 : 0) : 0;
      tick(); const res = { pct, ok: S.ok, bad: S.bad, tot, stars, passed, ms: S.act, wall: Date.now() - S.t0, hearts: S.hearts, out, d: S.d };
      if (out === "quit") { close(); o.onQuit && o.onQuit(res); o.onEnd && o.onEnd(res); return; }
      const big = out === "hearts" ? `<div class="slend bad"><div class="slbig">💔</div><h2>${esc(tr("slNoHearts"))}</h2><p>${esc(tr("slNoHeartsH"))}</p></div>`
        : `<div class="slend ${passed ? "ok" : "bad"}"><div class="slstars">${[1, 2, 3].map(i => `<span class="${i <= stars ? "on" : ""}" style="animation-delay:${i * 0.25}s">★</span>`).join("")}</div>
            <h2>${esc(passed ? (o.kind === "boss" ? tr("slBossWin") : tr("slDone")) : (o.kind === "boss" ? tr("slBossLose") : tr("slFail")))}</h2>
            <div class="slstats"><div><b>${pct} %</b><small>${esc(tr("slAcc"))}</small></div><div><b>${S.ok}/${tot}</b><small>${esc(tr("slRight"))}</small></div><div><b>${fmtT(res.ms)}</b><small>${esc(tr("slTime"))}</small></div></div>
            ${!passed && pass ? `<p class="muted">${esc(tr("slNeed", { n: pass }))}</p>` : ""}</div>`;
      frame(big, `<button class="btn" id="slRe">↻ ${esc(tr("slRetry"))}</button><span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slContinue"))}</button>`);
      ov.querySelector(".slbar i").style.width = "100%";
      try { if (passed && window.GM && GM.kit) { GM.kit.confetti && GM.kit.confetti(); GM.kit.sfx && GM.kit.sfx("win"); } } catch (e) {}
      ov.querySelector("#slNext").onclick = () => { close(); o.onEnd && o.onEnd(res); };
      ov.querySelector("#slRe").onclick = () => { close(); o.onEnd && o.onEnd(res); vals(o.items).forEach(q => delete q.__seen); play(o); };
    }
    const fmtT = ms => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
    (async () => {
      vals(o.items).forEach(q => delete q.__seen);
      if (!items.length) { frame(`<div class="slend"><h2>${esc(tr("slEmpty"))}</h2></div>`, `<span class="sp"></span><button class="btn acc" id="slNext">${esc(tr("slBack"))}</button>`); ov.querySelector("#slNext").onclick = () => { close(); o.onEnd && o.onEnd({ pct: 0, ok: 0, bad: 0, tot: 0, stars: 0, passed: false, out: "empty", d: [] }); }; return; }
      const ks = new Set(); items.forEach(q => { if (q.img) ks.add(q.img); }); vals(o.pool).forEach(q => { if (q.img && q.t === "imgword") ks.add(q.img); });
      if (o.getImg) await Promise.all([...ks].map(async k => { try { const s = await o.getImg(k); if (s) imgs[k] = s; } catch (e) {} }));
      if (alive) intro();
    })();
    const ctrl = { stop: close, _S: S }; api._last = ctrl; return ctrl;
  }
  function ytId(u) { const m = String(u || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(u) ? u : ""; }

  /* ======================= RENDER POR TIPO =======================
     Devuelve {prompt, html, wire(box, ready, done), check() → {ok, sol, warn, acc, say} | null, auto?} */
  function render(q, lv, o, W, imgs) {
    const strict = lv >= (o.tildeFrom || 3) && (o.tildeFrom || 3) <= 4;
    const pic = k => imgs[k] ? `<img class="slimg" src="${imgs[k]}" alt="">` : "";
    const choice = (prompt, html, options, right, extra) => {
      let sel = null;
      return Object.assign({ prompt, html: html + `<div class="slopts">${options.map((x, i) => `<button class="slopt" data-o="${i}">${esc(x)}</button>`).join("")}</div>`,
        wire(box, ready) { box.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { sel = +b.dataset.o; box.querySelectorAll("[data-o]").forEach(x => x.classList.toggle("on", x === b)); ready(true); }); },
        check() { if (sel == null) return null; const ok = clean(options[sel]) === clean(right); return { ok, sol: right }; } }, extra || {});
    };
    const tildeBar = `<div class="sltilde">${["á", "é", "í", "ó", "ú", "ñ", "ü", "¿", "¡"].map(c => `<button tabindex="-1" data-ch="${c}">${c}</button>`).join("")}</div>`;
    const wireInput = (box, ready) => { const f = box.querySelector("input"); f.oninput = () => ready(!!f.value.trim());
      box.querySelectorAll("[data-ch]").forEach(b => b.onmousedown = e => e.preventDefault()); box.querySelectorAll("[data-ch]").forEach(b => b.onclick = () => { const s = f.selectionStart ?? f.value.length, e = f.selectionEnd ?? s; f.value = f.value.slice(0, s) + b.dataset.ch + f.value.slice(e); f.setSelectionRange(s + 1, s + 1); f.focus(); ready(true); }); };
    const writeQ = (prompt, html, target, sayTxt) => ({ prompt, html: html + `<input class="field slin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(tr("slTypePh"))}">${tildeBar}`,
      wire: wireInput, check: () => { const inp = document.querySelector(".slwrap .slin"); const r = cmp(inp.value, target, strict); return Object.assign(r, { sol: String(target).split("|")[0], say: sayTxt || String(target).split("|")[0] }); } });
    const audioBtns = txt => `<div class="row c slaud"><button class="btn big" data-say>🔊</button><button class="btn" data-slow>🐢</button></div>`;
    const wireAudio = (box, txt) => { box.querySelector("[data-say]").onclick = () => say(txt, "es"); box.querySelector("[data-slow]").onclick = () => say(txt, "es", true); setTimeout(() => say(txt, "es"), 300); };
    const tiles = (prompt, html, words, right, extra) => {
      const pool = words.map((w, i) => ({ w, i })), ans = [];
      return Object.assign({ prompt, html: html + `<div class="slans" data-ans></div><div class="sltiles" data-tiles></div>`,
        wire(box, ready) {
          const draw = () => {
            box.querySelector("[data-ans]").innerHTML = ans.map((x, k) => `<button class="sltile in" data-a="${k}">${esc(x.w)}</button>`).join("") || `<span class="muted">${esc(tr("slTapTiles"))}</span>`;
            box.querySelector("[data-tiles]").innerHTML = pool.map(x => `<button class="sltile${ans.includes(x) ? " used" : ""}" data-p="${x.i}" ${ans.includes(x) ? "disabled" : ""}>${esc(x.w)}</button>`).join("");
            box.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { ans.push(pool.find(x => x.i === +b.dataset.p)); draw(); });
            box.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { ans.splice(+b.dataset.a, 1); draw(); });
            ready(ans.length > 0);
          };
          draw();
        },
        check() { const s = ans.map(x => x.w).join(extra && extra.joiner != null ? extra.joiner : " "); const r = cmp(s, right, true); return { ok: r.ok, sol: right, say: right }; } }, extra || {});
    };

    switch (q.t) {
      case "imgword": {
        const opts = opts4(q.a, W.es);
        return choice(esc(tr("slP_imgword")), `<div class="slpic">${pic(q.img) || `<b class="slbigtxt">🖼</b>`}</div>`, opts, q.a, { });
      }
      case "trans": {
        const ph = String(q.a).replace(ART, "").split(" ").length > 1;
        if (ph) { const ws = String(q.a).replace(/[¡!¿?.,]/g, "").split(/\s+/).filter(Boolean); const extra = shuf(W.ph.filter(x => !ws.map(clean).includes(clean(x)))).slice(0, 2);
          return tiles(esc(tr("slP_transB")), `<p class="slbigtxt">${esc(q.b)}</p>`, shuf([...ws, ...extra]), String(q.a).replace(/[¡!¿?.,]/g, "")); }
        return Math.random() < 0.5 ? choice(esc(tr("slP_transA", { l: (o.langB || "et").toUpperCase() })), `<p class="slbigtxt">${esc(q.a)}</p>`, opts4(q.b, W.b), q.b)
          : choice(esc(tr("slP_transB")), `<p class="slbigtxt">${esc(q.b)}</p>`, opts4(q.a, W.es), q.a);
      }
      case "pairs": {
        const P = vals(q.p).filter(p => p.l && p.r), L = shuf(P.map((p, i) => ({ t: p.l, i }))), Rr = shuf(P.map((p, i) => ({ t: p.r, i })));
        let selL = null, selR = null, mis = 0; const done = new Set();
        return { prompt: esc(tr("slP_pairs")), auto: true,
          html: `<div class="slpairs"><div>${L.map(x => `<button class="slopt" data-l="${x.i}">${esc(x.t)}</button>`).join("")}</div><div>${Rr.map(x => `<button class="slopt" data-r="${x.i}">${esc(x.t)}</button>`).join("")}</div></div>`,
          wire(box, ready, fin) {
            const tryM = () => { if (selL == null || selR == null) return; const bl = box.querySelector(`[data-l="${selL}"]`), br = box.querySelector(`[data-r="${selR}"]`);
              if (selL === selR) { bl.classList.add("done"); br.classList.add("done"); bl.disabled = br.disabled = true; done.add(selL); }
              else { mis++; bl.classList.add("bad"); br.classList.add("bad"); setTimeout(() => { bl.classList.remove("bad"); br.classList.remove("bad"); }, 500); }
              box.querySelectorAll(".slopt.on").forEach(x => x.classList.remove("on")); selL = selR = null;
              if (done.size === P.length) setTimeout(() => fin({ ok: mis === 0, sol: mis ? tr("slPairsMis", { n: mis }) : "" }), 250); };
            box.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { selL = +b.dataset.l; box.querySelectorAll("[data-l]").forEach(x => x.classList.toggle("on", x === b)); tryM(); });
            box.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { selR = +b.dataset.r; box.querySelectorAll("[data-r]").forEach(x => x.classList.toggle("on", x === b)); tryM(); });
          }, check: () => null };
      }
      case "color": {
        const key = C().colorKey(q.a), CL = COLORS(), others = shuf(Object.keys(CL).filter(k => k !== key && !["violeta", "celeste", "dorado", "plateado"].includes(k))).slice(0, 5), pal = shuf([key, ...others]);
        const palette = `<div class="slpal">${pal.map(k => `<button class="slsw" data-c="${k}" title="${esc(k)}" style="background:${CL[k]}"></button>`).join("")}</div>`;
        if (!q.obj || !DRAW[q.obj]) {
          let sel = null;
          return { prompt: esc(tr("slP_color1")) + ` <b>${esc(q.a)}</b> <button class="btn small" data-say>🔊</button>`, html: palette,
            wire(box, ready) { box.querySelector("[data-say]").onclick = () => say(q.a, "es"); box.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { sel = b.dataset.c; box.querySelectorAll("[data-c]").forEach(x => x.classList.toggle("on", x === b)); ready(true); }); },
            check: () => ({ ok: sel === key, sol: q.a, say: q.a }) };
        }
        let sel = null, painted = null;
        return { prompt: esc(tr("slP_color2", { obj: q.obj })) + ` <b>${esc(q.a)}</b>`, html: `<svg class="sldraw" viewBox="0 0 100 100">${DRAW[q.obj]}</svg>${palette}<p class="muted c">${esc(tr("slColorH"))}</p>`,
          wire(box, ready) {
            box.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { sel = b.dataset.c; box.querySelectorAll("[data-c]").forEach(x => x.classList.toggle("on", x === b)); });
            box.querySelector(".sldraw").onclick = () => { if (!sel) return; painted = sel; box.querySelectorAll(".sldraw .z").forEach(z => z.style.fill = CL[sel]); ready(true); };
          }, check: () => ({ ok: painted === key, sol: q.a, say: q.a }) };
      }
      case "tf": return choice(esc(tr("slP_tf")), `<p class="slbigtxt">${esc(q.s)}</p>`, [tr("slTrue"), tr("slFalse")], q.a ? tr("slTrue") : tr("slFalse"), { html: `<p class="slbigtxt">${esc(q.s)}</p><div class="slopts two"><button class="slopt" data-o="0">✔ ${esc(tr("slTrue"))}</button><button class="slopt" data-o="1">✘ ${esc(tr("slFalse"))}</button></div>` });
      case "gap": case "pick": case "expr": {
        const right = q.t === "gap" ? (C().gapsOf(q.s)[0] || "") : q.a, opts = shuf([right, ...vals(q.w)]);
        const head = q.t === "gap" ? `<p class="slbigtxt">${esc(String(q.s).replace(/\[[^\]]+\]/, "____"))}</p>` : `<p class="slbigtxt">${esc(q.t === "pick" ? q.q : q.s)}</p>`;
        return choice(esc(tr("slP_" + q.t)), head, opts, right);
      }
      case "tilde": {
        if (q.write) return writeQ(esc(tr("slP_tildeW")), audioBtns(q.a), q.a, q.a);
        const base = noAcc(q.a).split(""); let pick = -1;
        const isV = c => /[aeiouAEIOU]/.test(c), ACC = { a: "á", e: "é", i: "í", o: "ó", u: "ú", A: "Á", E: "É", I: "Í", O: "Ó", U: "Ú" };
        return { prompt: esc(tr("slP_tilde")), html: `<div class="slword">${base.map((c, i) => isV(c) ? `<button class="slch" data-v="${i}">${esc(c)}</button>` : `<span class="slch">${esc(c)}</span>`).join("")}</div>`,
          wire(box, ready) { box.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { const i = +b.dataset.v; pick = pick === i ? -1 : i;
            box.querySelectorAll("[data-v]").forEach(x => { const k = +x.dataset.v; x.textContent = k === pick ? ACC[base[k]] : base[k]; x.classList.toggle("on", k === pick); }); ready(pick >= 0); }); },
          check: () => { const w = base.map((c, i) => i === pick ? ACC[c] : c).join(""); return { ok: w === q.a, sol: q.a, say: q.a }; } };
      }
      case "writeimg": {
        const target = String(q.a).split("|")[0], head = `<div class="slpic">${pic(q.img) || `<b class="slbigtxt">🖼</b>`}</div>`;
        if (q.help === "letters") { const ls = target.replace(/\s+/g, "").split(""); return tiles(esc(tr("slP_writeimg")), head, shuf(ls), target.replace(/\s+/g, ""), { joiner: "" }); }
        const w = writeQ(esc(tr("slP_writeimg")) + (q.help === "first" ? ` <span class="slhint">${esc(tr("slFirst", { c: target[0] }))}</span>` : ""), head, q.a, target);
        return w;
      }
      case "build": { const ws = String(q.a).replace(/[¡!¿?.,]/g, "").split(/\s+/).filter(Boolean); return tiles(esc(tr("slP_build")), "", shuf([...ws, ...vals(q.extra)]), ws.join(" ")); }
      case "classify": {
        const G = vals(q.g), its = shuf(vals(q.it)); const asg = {};
        return { prompt: esc(tr("slP_classify")), html: `<div class="slchips" data-free></div><div class="slgroups">${G.map((g, k) => `<div class="slgrp" data-g="${k}"><b>${esc(g)}</b><div data-in="${k}"></div></div>`).join("")}</div><p class="muted c">${esc(tr("slClassH"))}</p>`,
          wire(box, ready) { let sel = null;
            const draw = () => {
              box.querySelector("[data-free]").innerHTML = its.map((x, i) => asg[i] == null ? `<button class="sltile${sel === i ? " on" : ""}" data-i="${i}">${esc(x.t)}</button>` : "").join("");
              G.forEach((g, k) => { box.querySelector(`[data-in="${k}"]`).innerHTML = its.map((x, i) => asg[i] === k ? `<button class="sltile in" data-i="${i}">${esc(x.t)}</button>` : "").join(""); });
              box.querySelectorAll("[data-i]").forEach(b => b.onclick = e => { e.stopPropagation(); const i = +b.dataset.i; if (asg[i] != null) { delete asg[i]; sel = null; } else sel = sel === i ? null : i; draw(); });
              ready(its.every((x, i) => asg[i] != null));
            };
            box.querySelectorAll("[data-g]").forEach(gb => gb.onclick = () => { if (sel == null) return; asg[sel] = +gb.dataset.g; sel = null; draw(); });
            draw(); },
          check: () => { const ok = its.every((x, i) => asg[i] === (+x.g || 0)); return { ok, sol: G.map((g, k) => g + ": " + its.filter(x => (+x.g || 0) === k).map(x => x.t).join(", ")).join(" · ") }; } };
      }
      case "label": {
        const pins = vals(q.pins).filter(p => p.t), labels = shuf(pins.map(p => p.t)); const asg = {}; let sel = 0;
        return { prompt: esc(tr("slP_label")), html: `<div class="sllabel"><div class="sldiag">${pic(q.img)}${pins.map((p, i) => `<button class="slpin" data-pin="${i}" style="left:${p.x}%;top:${p.y}%">${i + 1}</button>`).join("")}</div><div class="slpinl" data-pl></div></div>`,
          wire(box, ready) {
            const draw = () => {
              box.querySelectorAll("[data-pin]").forEach(b => { const i = +b.dataset.pin; b.classList.toggle("on", i === sel); b.textContent = asg[i] != null ? (i + 1) + "✓" : i + 1; });
              box.querySelector("[data-pl]").innerHTML = `<p><b>${sel + 1}.</b> ${asg[sel] != null ? esc(labels[asg[sel]]) : "…"}</p>` + labels.map((l, k) => `<button class="sltile${Object.values(asg).includes(k) ? " used" : ""}" data-lb="${k}">${esc(l)}</button>`).join("");
              box.querySelectorAll("[data-lb]").forEach(b => b.onclick = () => { const k = +b.dataset.lb; Object.keys(asg).forEach(x => { if (asg[x] === k) delete asg[x]; }); asg[sel] = k; const nx = pins.findIndex((p, i) => asg[i] == null); if (nx >= 0) sel = nx; draw(); });
              ready(pins.every((p, i) => asg[i] != null));
            };
            box.querySelectorAll("[data-pin]").forEach(b => b.onclick = () => { sel = +b.dataset.pin; draw(); }); draw(); },
          check: () => { const ok = pins.every((p, i) => labels[asg[i]] === p.t); return { ok, sol: pins.map((p, i) => (i + 1) + " " + p.t).join(" · ") }; } };
      }
      case "audiogap": {
        const word = C().gapsOf(q.s)[0] || "", full = fill(q.s);
        const w = writeQ(esc(tr("slP_audiogap")), audioBtns(full) + `<p class="slbigtxt">${esc(String(q.s).replace(/\[[^\]]+\]/, "____"))}</p>`, word, full);
        const wire0 = w.wire; w.wire = (box, ready) => { wire0(box, ready); wireAudio(box, full); }; return w;
      }
      case "dictado": { const w = writeQ(esc(tr("slP_dictado")), audioBtns(q.a), q.a, q.a); const wire0 = w.wire; w.wire = (box, ready) => { wire0(box, ready); wireAudio(box, q.a); }; return w; }
    }
    return { prompt: "?", html: "", wire() {}, check: () => ({ ok: true }) };
  }

  /* ======================= JEFE: TENIS O HUNDIR LA FLOTA (motores TN / FL) ======================= */
  function boss(o) {
    o = Object.assign({ tildeFrom: 3, mode: "tenis", lvl: "med" }, o || {});
    const lv = o.lvl === "mid" ? "med" : ["easy", "med", "hard"].includes(o.lvl) ? o.lvl : "med";
    const items = vals(o.items).filter(q => C().QT[q.t] && !C().need(q) && q.t !== "pairs");
    const W = wordsOf([...items, ...vals(o.pool)]), imgs = {};
    const ov = document.createElement("div"); ov.className = "slwrap"; document.body.append(ov); document.body.classList.add("slopen");
    let alive = true, qi = 0, deck = shuf(items); const st = { ok: 0, bad: 0, t0: Date.now(), d: [] };
    const close = () => { alive = false; try { speechSynthesis.cancel(); } catch (e) {} ov.remove(); if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen"); };
    const nextQ = () => { if (qi >= deck.length) { deck = shuf(items); qi = 0; } return deck[qi++]; };
    const kit = () => (window.GM && GM.kit) || {};
    function shell(score, body, foot) {
      ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="slX">✕</button><div class="slscore">${score}</div></div><div class="slmain">${body}</div><div class="slfoot" id="slFoot">${foot || ""}</div></div>`;
      ov.querySelector("#slX").onclick = () => { if (confirm(tr("slQuitQ"))) end(false, true); };
    }
    /* una pregunta dentro del partido → Promise<bool> */
    function askOne(score) {
      return new Promise(res => {
        const q = nextQ(), lvq = C().lvOf(q), R = render(q, lvq, o, W, imgs); api._last = { _S: { cur: { q, lv: lvq } }, boss: true };
        shell(score, `<div class="slq" data-t="${q.t}"><p class="slprompt">${R.prompt}</p>${R.html}</div>`, `<span class="sllv">N${lvq}</span><span class="sp"></span><button class="btn acc big" id="slGo" ${R.auto ? "style=\"display:none\"" : "disabled"}>${esc(tr("slCheck"))}</button>`);
        const box = ov.querySelector(".slq"), go = ov.querySelector("#slGo");
        const fin = r => { go.disabled = true; if (r.ok) st.ok++; else st.bad++; st.d.push({ t: q.t, lv: lvq, ok: !!r.ok, a: r.sol || "", k: keyOf(q) });
          const f = ov.querySelector("#slFoot"); f.className = "slfoot " + (r.ok ? "ok" : "bad");
          f.innerHTML = `<div class="slverd"><b>${r.ok ? "✔ " + esc(tr("slOk1")) : "✘ " + esc(tr("slWrong"))}</b>${!r.ok && r.sol ? `<span>${esc(tr("slSol"))}: <b>${esc(r.sol)}</b></span>` : ""}</div><span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slContinue"))}</button>`;
          ov.querySelector("#slNext").onclick = () => res(!!r.ok); ov.querySelector("#slNext").focus(); };
        R.wire(box, v => { go.disabled = !v; }, fin); go.onclick = () => { const r = R.check(); if (r) fin(r); };
      });
    }
    function end(won, quit) {
      const tot = st.ok + st.bad, pct = tot ? Math.round(100 * st.ok / tot) : 0, res = { pct, ok: st.ok, bad: st.bad, tot, stars: won ? (pct >= 90 ? 3 : pct >= 70 ? 2 : 1) : 0, passed: !!won, ms: Date.now() - st.t0, out: quit ? "quit" : "done", d: st.d, mode: o.mode };
      if (quit) { close(); o.onEnd && o.onEnd(res); return; }
      shell("", `<div class="slend ${won ? "ok" : "bad"}"><div class="slbig">${won ? "🏆" : "😵"}</div><h2>${esc(tr(won ? "slBossWin" : "slBossLose"))}</h2><p><b>${esc(o.final || "")}</b></p>
        <div class="slstats"><div><b>${pct} %</b><small>${esc(tr("slAcc"))}</small></div><div><b>${st.ok}/${tot}</b><small>${esc(tr("slRight"))}</small></div></div></div>`,
        `<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slContinue"))}</button>`);
      try { if (won) { kit().confetti && kit().confetti(); kit().sfx && kit().sfx("win"); } } catch (e) {}
      ov.querySelector("#slNext").onclick = () => { close(); o.onEnd && o.onEnd(res); };
    }
    async function tenis() {
      const TN = window.TN, s = TN.init("g1", Math.random() < 0.5 ? 1 : 0), bot = TN.mkBot(lv); let i = 0;
      const score = () => `🎾 ${esc(tr("slYou"))} <b>${TN.ptsStr(s, 0)}–${TN.ptsStr(s, 1)}</b> ${esc(o.name || tr("stBoss"))}`;
      while (alive && s.win === null) {
        const nx = TN.next(s); if (!nx) break;
        if (nx.who === 1) { TN.apply(s, nx, TN.botOk(bot, i, nx.level), TN.botMs(bot, i)); i++; continue; }
        const t0 = Date.now(), ok = await askOne(score() + `<span class="muted"> · ${esc(nx.j === 1 ? tr("slServe") : tr("slReturn"))}</span>`); if (!alive) return;
        TN.apply(s, nx, ok, Date.now() - t0);
      }
      if (alive) { o.final = TN.finalStr(s); end(s.win === 0); }
    }
    async function flota() {
      const FL = window.FL, size = 6, m = { a: "me", b: "bot", at: 1, st: 1, fl: { size, rep: false, pw: false, nt: false, first: Math.random() < 0.5 ? 1 : 0, lv: FL.mkLevels(300), pool: {} }, bot: FL.mkBot(lv) };
      const mine = FL.randomFleet(size, false), his = FL.randomFleet(size, false), fr = []; let notes = [];
      const R = () => FL.replay(m, fr, Infinity), tot = FL.lensOf(size).length;
      const boards = (r, aim) => { const K = kit(); if (!K.flGrid) return "";
        return `<div class="flboards slfl"><div><h4>🎯 ${esc(o.name || tr("stBoss"))}</h4>${K.flGrid(size, K.flBoardCells(size, r.rec[1], r.sunk[1], null, c => (aim && !r.rec[1].has(c) ? { b: true } : {})), "big" + (aim ? " aim" : ""))}</div><div><h4>🛡 ${esc(tr("slMine"))}</h4>${K.flGrid(size, K.flBoardCells(size, r.rec[0], r.sunk[0], mine), "mine")}</div></div>`; };
      const score = r => `🚢 ${esc(tr("slYou"))} <b>⚓ ${tot - r.sunk[0].length}</b> · <b>⚓ ${tot - r.sunk[1].length}</b> ${esc(o.name || tr("stBoss"))}`;
      while (alive) {
        let r = R(); if (r.win !== null) break;
        const nx = r.nx; if (!nx) break;
        if (nx.who === 1) {
          if (!FL.botOk(m.bot, nx.k, nx.level)) { fr.push({ by: 1, k: nx.k, ok: 0, at: Date.now() }); notes = ["🤖 " + tr("slBotMiss")]; continue; }
          const c = FL.botShot(size, lv, r.rec[0], r.sunk[0]), rs = FL.resolve(size, mine, r.rec[0], [c]); const e = { by: 1, k: nx.k, ok: 1, c: rs.c, r: rs.r, at: Date.now() }; if (rs.sk.length) e.sk = rs.sk; fr.push(e);
          notes = ["🤖 " + tr(Math.max(0, ...rs.r) === 2 ? "slSunk" : Math.max(0, ...rs.r) ? "slHit" : "slWater")]; continue;
        }
        const ok = await askOne(score(r) + (notes.length ? ` <span class="muted">· ${esc(notes.join(" "))}</span>` : "")); if (!alive) return;
        if (!ok) { fr.push({ by: 0, k: nx.k, ok: 0, at: Date.now() }); notes = []; continue; }
        r = R();
        const cell = await new Promise(res => {
          shell(score(r), `<p class="c slprompt">🎯 ${esc(tr("slAim"))}</p>${boards(r, true)}`, "");
          ov.querySelectorAll(".slfl [data-flc]").forEach(b => b.onclick = () => { const c = +b.dataset.flc; if (!r.rec[1].has(c)) res(c); });
        }); if (!alive) return;
        const rs = FL.resolve(size, his, r.rec[1], [cell]), e = { by: 0, k: nx.k, ok: 1, c: rs.c, r: rs.r, at: Date.now() }; if (rs.sk.length) e.sk = rs.sk; fr.push(e);
        const best = Math.max(0, ...rs.r); notes = [tr(best === 2 ? "slSunk" : best ? "slHit" : "slWater")];
        try { kit().sfx && kit().sfx(best ? "ok" : "tick"); } catch (er) {}
        shell(score(R()), `<div class="verdict ${best ? "ok" : "wait"} c">${esc(notes[0])}</div>${boards(R(), false)}`, ""); await new Promise(z => setTimeout(z, 900));
      }
      if (alive) { const r = R(); o.final = `⚓ ${tot - r.sunk[0].length} – ${tot - r.sunk[1].length}`; end(r.win === 0); }
    }
    (async () => {
      if (!items.length || !window.TN || !window.FL) { close(); o.onEnd && o.onEnd({ out: "empty", passed: false, stars: 0, pct: 0, ok: 0, bad: 0, tot: 0, d: [] }); return; }
      const ks = new Set(items.map(q => q.img).filter(Boolean)); if (o.getImg) await Promise.all([...ks].map(async k => { try { const s = await o.getImg(k); if (s) imgs[k] = s; } catch (e) {} }));
      shell("", `<div class="slend"><div class="slbig">${o.mode === "flota" ? "🚢" : "🎾"}</div><h2>${esc(o.title || tr("stBoss"))}</h2><p>${esc(tr(o.mode === "flota" ? "slBossFlH" : "slBossTnH"))}</p></div>`, `<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slStart"))} ➜</button>`);
      ov.querySelector("#slNext").onclick = () => (o.mode === "flota" ? flota() : tenis());
    })();
    return { stop: close };
  }

  /* ======================= FLASHCARDS (paso 🃏 del alumno) ======================= */
  function cards(o) {
    const L = vals(o.cards).filter(c => c.a), ov = document.createElement("div"); ov.className = "slwrap"; document.body.append(ov); document.body.classList.add("slopen");
    let i = 0, flip = false; const seen = new Set(), imgs = {}, t0 = Date.now();
    const close = done => { ov.remove(); if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen"); o.onEnd && o.onEnd(done ? { out: "done", pct: 100, ok: L.length, bad: 0, tot: L.length, ms: Date.now() - t0, stars: 3, passed: true, d: [] } : { out: "quit" }); };
    const draw = () => { const c = L[i]; seen.add(i);
      ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="slX">✕</button><div class="slbar"><i style="width:${Math.round(100 * seen.size / L.length)}%"></i></div><span>${i + 1}/${L.length}</span></div>
        <div class="slmain"><button class="slcard" id="slFlip">${imgs[c.img] ? `<img class="slimg" src="${imgs[c.img]}" alt="">` : ""}<b class="slbigtxt">${esc(c.a)}</b>${flip ? `<span class="slbigtxt muted">${esc(c.b || "")}</span>` : `<small class="muted">${esc(tr("slFlip"))}</small>`}</button>
          <div class="row c"><button class="btn big" id="slPrev" ${i ? "" : "disabled"}>◀</button><button class="btn big" id="slSay">🔊</button><button class="btn big" id="slNx" ${i < L.length - 1 ? "" : "disabled"}>▶</button></div></div>
        <div class="slfoot"><span class="muted">${esc(tr("slCardsH"))}</span><span class="sp"></span><button class="btn acc big" id="slNext" ${seen.size === L.length ? "" : "disabled"}>${esc(tr("slContinue"))}</button></div></div>`;
      ov.querySelector("#slX").onclick = () => close(false); ov.querySelector("#slFlip").onclick = () => { flip = !flip; draw(); };
      ov.querySelector("#slPrev").onclick = () => { i--; flip = false; draw(); }; ov.querySelector("#slNx").onclick = () => { i++; flip = false; draw(); };
      ov.querySelector("#slSay").onclick = () => say(c.a, "es"); ov.querySelector("#slNext").onclick = () => close(true); };
    (async () => { if (o.getImg) await Promise.all([...new Set(L.map(c => c.img).filter(Boolean))].map(async k => { try { const s = await o.getImg(k); if (s) imgs[k] = s; } catch (e) {} })); if (L.length) draw(); else close(false); })();
    return { stop: () => close(false) };
  }

  const api = { play, boss, cards, cmp, render, say, keyOf, DRAW, ytId, setT: f => { TT = f; }, _last: null };
  return api;
})();
