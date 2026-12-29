/* VD Manager · Historia (Fase 12B) · motor de lección tipo Duolingo. Sin Firebase: recibe las preguntas y devuelve el resultado.
   VDLesson.play({title, items, kind:"lesson"|"read"|"listen"|"test"|"boss", text, audio:{text,lang,yt,a,b}, hearts (0 = sin vidas), tildeFrom, langB,
                  pool:[preguntas del mundo para distractores], getImg(k)→dataURL, stars:[60,80,95], pass (% para aprobar; jefe), requeue, onEnd(res), onQuit()})
     res = {pct, ok, bad, tot, stars, passed, ms, hearts, out:"done"|"hearts"|"quit", d:[{t, lv, ok, a}]}
   VDLesson.boss({mode:"tenis"|"flota", lvl, items, …mismas opciones}) → partido contra el jefe con TN / FL (las preguntas salen de items).
   VDLesson.teo({n: paso 📜, …}) → teoría: lectura con reloj, cuestionario y pantalla protegida (18A; ver más abajo).
   textos:[pasos 📜] (en play, boss y cards) = teorías que se pueden consultar: botón 📖 arriba, que abre el texto encima de la pregunta sin perderla. onRetry(p) = qué hacer con «↻ Repetir» (p = lo que devuelve onEnd).
   Un toque (v0.43-b1.2): en imgword, trans de una palabra, tf, gap, pick, expr, tilde y color sin dibujo, tocar es contestar; no sale «Comprobar» (R.uno).
   Jefes (v0.43-b2): 20 preguntas en tres tramos (js/story-core.js, JEFE); los partidos son jefeTenis y jefeFlota. regla(q) = teoría con el recuadro de regla de esa pregunta (📖 Ver la regla, al fallar).
   Ordenar, letras, clasificar y etiquetar: tocar o arrastrar. En d va además e (1 = escrita) y pt (punto que practica), para las estadísticas.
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
  /* compara una respuesta escrita: alternativas con | o / (también en el dictado y el hueco con audio). strict = true: la tilde cuenta como fallo solo en él, tú, té, está, estás y están (v0.43-b2);
     en las demás palabras, sin tilde es acierto con aviso. strict = "todo" (fichas): cuentan todas */
  const difTilde = (a, b) => { const A = a.normalize("NFC").split(" "), D = b.normalize("NFC").split(" "); return A.some((x, i) => x !== D[i] && (C().esTilde(x) || C().esTilde(D[i] || ""))); };
  /* artículo (fallo 36, v0.43-b2.1). art = "todo": tal cual (lo que se oye y lo que completa una frase) · "falta" (una palabra suelta): se puede dejar sin poner; «una mesa» vale por «la mesa»; «el mesa», no.
     gen(palabra) = artículo de esa palabra, si se sabe, para cuando la respuesta no lo lleva. Sin art, con o sin artículo (así comparan las fichas) */
  const GEN = { el: "ms", un: "ms", la: "fs", una: "fs", los: "mp", unos: "mp", las: "fp", unas: "fp", lo: "n" }, deArt = x => { const m = ART.exec(x); return m ? GEN[m[1]] : ""; }, sinA = x => x.replace(ART, "");
  function cmp(inp, target, strict, art, gen) {
    const a = clean(inp), alts = String(target || "").split(/\s*[|/]\s*/).map(clean).filter(Boolean);
    const forms = x => [x, x.replace(ART, "")];                      // con o sin artículo
    const pares = b => art === "todo" ? [[a, b]] : art === "falta" ? (g => !deArt(a) || !g || g === deArt(a) ? [[a, b], [sinA(a), sinA(b)]] : [[a, b]])(deArt(b) || deArt((gen && gen(b)) || "")) : forms(a).flatMap(x => forms(b).map(y => [x, y]));
    const same = (f) => alts.some(b => pares(b).some(([x, y]) => f(x) === f(y)));
    if (same(x => x)) return { ok: true };
    if (!same(noAcc)) return art && alts.some(b => noAcc(sinA(a)) === noAcc(sinA(b))) ? { ok: false, art: true } : { ok: false };
    const mal = strict === "todo" || (strict && !alts.some(b => pares(b).some(([x, y]) => noAcc(x) === noAcc(y) && !difTilde(x, y))));
    return mal ? { ok: false, acc: true } : { ok: true, warn: true };
  }
  /* además de la solución, las otras respuestas correctas de la pregunta (alt). pon = cómo se mira cada una (el hueco admite la frase entera) */
  function cmpAlt(inp, target, strict, alt, art, gen) {
    const r = cmp(inp, target, strict, art, gen); if (r.ok && !r.warn) return r;
    for (const a of vals(alt)) { const x = cmp(inp, a, strict, art, gen); if (x.ok && (!r.ok || !x.warn)) return { ok: true, alt: true }; if (x.acc && !r.ok) r.acc = true; } return r;
  }
  const LANGS = { es: "es-ES", et: "et-EE", en: "en-GB", ru: "ru-RU" };
  /* diálogo (v0.43-b2): líneas «Ana: …», «Leo: …» → una voz para cada uno (si el equipo solo tiene una, dos tonos); el nombre no se lee */
  function turnos(txt) {
    const L = String(txt || "").split(/\n+/).map(x => x.trim()).filter(Boolean), out = [], Q = []; let q = "";
    L.forEach(l => { const m = /^[-–—•\s]*(\p{Lu}[\p{L}.' -]{0,24}?)\s*:\s+(.+)$/u.exec(l); if (m) { q = m[1]; if (!Q.includes(q)) Q.push(q); } out.push({ i: q ? Q.indexOf(q) : -1, t: m ? m[2] : l }); });
    return Q.length > 1 ? out : null;
  }
  function dialogo(T, lang, slow) {
    const vs = (speechSynthesis.getVoices ? speechSynthesis.getVoices() : []).filter(x => x.lang && x.lang.toLowerCase().startsWith((lang || "es").toLowerCase())), loc = (LANGS[lang] || "es-ES").toLowerCase(), bien = vs.filter(x => x.lang.toLowerCase().replace("_", "-") === loc), V = [...bien, ...vs.filter(x => !bien.includes(x))];
    speechSynthesis.cancel(); T.forEach(x => { const u = new SpeechSynthesisUtterance(x.t), i = Math.max(0, x.i); u.lang = LANGS[lang] || "es-ES"; u.rate = slow ? 0.6 : 0.95; const v = V[i % 2] || V[0]; if (v) u.voice = v; u.pitch = (V.length > 1 ? 1 : i % 2 ? 0.7 : 1.25) + (i > 1 ? 0.2 : 0); speechSynthesis.speak(u); });
  }
  function say(txt, lang, slow) {
    try { const T = turnos(txt); if (T) return dialogo(T, lang, slow); } catch (e) { return; }
    try { const u = new SpeechSynthesisUtterance(String(txt || "")); u.lang = LANGS[lang] || "es-ES"; u.rate = slow ? 0.6 : 0.95;
      const vs = speechSynthesis.getVoices ? speechSynthesis.getVoices() : []; const v = vs.find(x => x.lang && x.lang.toLowerCase().startsWith((lang || "es").toLowerCase())); if (v) u.voice = v;
      speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
  }
  const una = s => String(s == null ? "" : s).split(/\s*[|/]\s*/).find(x => x.trim()) || "";                      // «doce|12»: la que se dice y se enseña es la primera; al escribir valen todas (cmp)
  const fill = s => String(s || "").replace(/\[([^\]]+)\]/g, (_, x) => una(x));
  const LISTA = 350, PAUSA = 250;                                                                                 // un toque (v0.43-b1.2): en el cuestionario de la teoría, lo que tarda en admitir el siguiente toque y lo que se ve la elección antes de pasar
  /* clave estable de una pregunta (repaso y estadísticas): js/story-core.js, solo con los campos de siempre de cada tipo */
  const keyOf = q => C().keyOf(q);
  const COLORS = () => C().COLORS;

  /* ---------- 📖 teoría consultable: el texto, en el idioma que se elija ---------- */
  let LANG = () => "es"; const NL = { es: "Español", et: "Eesti", en: "English", ru: "Русский" };
  const idiomas = n => ["es", ...["et", "en", "ru"].filter(l => n["text_" + l])], textoDe = (n, l) => (l !== "es" && n["text_" + l]) || n.text || "";
  const chipsId = (n, l) => { const L = idiomas(n); return L.length > 1 ? `<div class="teolang" role="group">${L.map(x => `<button type="button" class="tab${x === l ? " on" : ""}" data-tl="${x}" lang="${x}">${NL[x]}</button>`).join("")}</div>` : ""; };
  const avisoTr = (n, l) => n.tr && n.tr[l] ? `<p class="teoauto">🤖 ${esc(tr("teoAuto"))}</p>` : "";                  // sin revisar por el profe
  const conTexto = o => vals(o.textos).filter(n => n && n.text), botonTx = o => conTexto(o).length ? `<button class="btn small slcon" data-con title="${esc(tr("teoCon"))}" aria-label="${esc(tr("teoCon"))}">📖</button>` : "";
  function consulta(caja, o) {
    const L = conTexto(o); if (!L.length || caja.querySelector(".slpanel.con")) return; let i = 0, l = idiomas(L[0]).includes(LANG()) ? LANG() : "es";
    const p = document.createElement("div"); p.className = "slpanel con"; caja.append(p); const antes = document.activeElement;
    const cierra = () => { p.remove(); document.removeEventListener("keydown", k, true); try { antes && antes.focus && antes.focus({ preventScroll: true }); } catch (e) {} };
    const k = e => { if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); cierra(); } }; document.addEventListener("keydown", k, true);
    const pinta = async () => { const n = L[i]; if (!idiomas(n).includes(l)) l = "es";
      p.innerHTML = `<div class="slpbox" role="dialog" aria-modal="true" aria-label="${esc(tr("teoCon"))}">${L.length > 1 ? `<div class="teolang">${L.map((x, j) => `<button type="button" class="tab${j === i ? " on" : ""}" data-tn="${j}">📜 ${esc(x.name || tr("syK_teo") + " " + (j + 1))}</button>`).join("")}</div>` : `<h3>📖 ${esc(n.name || tr("syK_teo"))}</h3>`}${chipsId(n, l)}
        <div class="teotxt" lang="${l}">${n.img ? `<img class="teoimg" data-ti alt="">` : ""}${avisoTr(n, l)}${C().md(textoDe(n, l))}</div><div class="mbtns"><button class="btn acc" data-tx>${esc(tr("slBack"))}</button></div></div>`;
      p.querySelector("[data-tx]").onclick = cierra; p.querySelectorAll("[data-tl]").forEach(b => b.onclick = () => { l = b.dataset.tl; pinta(); }); p.querySelectorAll("[data-tn]").forEach(b => b.onclick = () => { i = +b.dataset.tn; pinta(); });
      const im = p.querySelector("[data-ti]"); if (im) { const src = o.getImg ? await o.getImg(n.img) : ""; if (src) im.src = src; else im.remove(); } };
    p.addEventListener("pointerdown", e => { if (e.target === p) cierra(); }); pinta(); const f = p.querySelector("[data-tx]"); if (f) f.focus();
  }
  /* 📖 Ver la regla (v0.43-b2): el recuadro de la teoría, encima de la pregunta */
  function verRegla(caja, n) {
    if (caja.querySelector(".slpanel.con")) return; let l = idiomas(n).includes(LANG()) ? LANG() : "es"; const p = document.createElement("div"), antes = document.activeElement; p.className = "slpanel con regla"; caja.append(p);
    const cierra = () => { p.remove(); document.removeEventListener("keydown", k, true); try { antes && antes.focus && antes.focus({ preventScroll: true }); } catch (e) {} }, k = e => { if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); cierra(); } }; document.addEventListener("keydown", k, true);
    const pinta = () => { p.innerHTML = `<div class="slpbox" role="dialog" aria-modal="true" aria-label="${esc(tr("slRegla"))}"><h3>📖 ${esc(n.name || tr("syK_teo"))}</h3>${chipsId(n, l)}<div class="teotxt" lang="${l}">${avisoTr(n, l)}${C().reglaDe(textoDe(n, l)) || C().reglaDe(n.text)}</div><div class="mbtns"><button class="btn acc" data-tx>${esc(tr("slBack"))}</button></div></div>`;
      p.querySelector("[data-tx]").onclick = cierra; p.querySelectorAll("[data-tl]").forEach(b => b.onclick = () => { l = b.dataset.tl; pinta(); }); };
    p.addEventListener("pointerdown", e => { if (e.target === p) cierra(); }); pinta(); p.querySelector("[data-tx]").focus();
  }
  /* pie de una pregunta ya contestada: igual en las lecciones, la prueba y los jefes */
  const pieRes = (r, ok, regla) => `<div class="slverd"><b>${r.ok ? "✔ " + esc(tr(r.warn ? "slOkAcc" : ok)) : "✘ " + esc(tr(r.acc ? "slAccent" : r.art ? "slArt" : "slWrong"))}</b>${r.sol && (!r.ok || r.warn) ? `<span>${esc(tr("slSol"))}: <b class="slbuena">${esc(r.sol)}</b></span>` : !r.ok && r.nota ? `<span>${esc(r.nota)}</span>` : r.ok && r.alt ? `<span>${esc(tr("slAlt"))}: <b>${esc(r.sol)}</b></span>` : ""}</div>
        ${regla ? `<button class="btn" id="slRegla">📖 ${esc(tr("slRegla"))}</button>` : ""}`;
  /* fallo 52: al fallar, la opción correcta queda señalada en verde */
  const senala = (box, q, r) => { if (r.ok || !box) return; const N = s => String(s == null ? "" : s).normalize("NFC").replace(/^[✔✘]\s*/, "").replace(/\s+/g, " ").trim();
    if (r.sol) box.querySelectorAll(".slopts .slopt").forEach(b => { if (N(b.textContent) === N(r.sol)) b.classList.add("buena"); }); if (q.t === "color") { const c = box.querySelector(`[data-c="${C().colorKey(q.a)}"]`); if (c) c.classList.add("buena"); } };
  const pregunta = msg => window.confirmTop ? confirmTop(msg, tr("finSalir"), tr("slSigo")) : Promise.resolve(confirm(msg));
  const reglaPara = (o, q, r) => !r.ok && o.regla ? o.regla(q) : null;
  const sinQ = x => { const o = { t: x.t, lv: x.lv, ok: !!x.ok, k: x.k, e: x.e }; if (x.pt) o.pt = x.pt; return o; };
  const dato = (q, lv, r) => { const d = { t: q.t, lv, ok: !!r.ok, a: r.sol || "", k: keyOf(q), e: C().escrita(q) ? 1 : 0 }; if (q.pt) d.pt = q.pt; return d; };
  const NTR = ["slTr1", "slTr2", "slTr3"], ICTR = ["🟢", "🟡", "🔴"], tramoTx = (i, T, n) => { const x = C().tramoDe(i, T); return `<span class="sltr t${x + 1}">${ICTR[x]} <b>${esc(tr(NTR[x]))}</b> · ${i + 1}${n ? "/" + n : ""}</span>`; };
  /* arrastrar con el dedo, el ratón o el lápiz (tocar sigue valiendo). sel = fichas · dest = sitios · suelta(ficha, sitio, x, y) */
  function arrastra(box, sel, dest, suelta) {
    let d = null, clic = false; box.classList.add("slarr");
    const sitio = (x, y) => { const e = document.elementFromPoint(x, y), s = e && e.closest(dest); if (s && box.contains(s)) return s; let m = null, dm = 34; box.querySelectorAll(dest).forEach(z => { const r = z.getBoundingClientRect(), k = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (k < dm) { dm = k; m = z; } }); return m; };
    const marca = s => box.querySelectorAll(".slsobre").forEach(z => z !== s && z.classList.remove("slsobre"));
    const fin = () => { if (!d) return; if (d.g) d.g.remove(); d.f.classList.remove("slcoge"); marca(null); document.removeEventListener("pointermove", mueve); document.removeEventListener("pointerup", sube); document.removeEventListener("pointercancel", fin); d = null; };
    const mueve = e => {
      if (!d || e.pointerId !== d.id) return; if (!document.contains(d.f)) return fin(); if (!d.g) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return; const r = d.f.getBoundingClientRect(); d.dx = d.x - r.left; d.dy = d.y - r.top; d.g = d.f.cloneNode(true); d.g.className += " slfant"; d.g.style.width = r.width + "px"; d.g.style.height = r.height + "px"; ["data-p", "data-a", "data-i", "data-lb"].forEach(a => d.g.removeAttribute(a)); box.closest(".slwrap").append(d.g); d.f.classList.add("slcoge"); }
      e.preventDefault(); d.g.style.left = e.clientX - d.dx + "px"; d.g.style.top = e.clientY - d.dy + "px"; const s = sitio(e.clientX, e.clientY); marca(s); if (s) s.classList.add("slsobre");
      const w = box.closest(".slwrap"); if (e.clientY < 60) w.scrollBy(0, -10); else if (e.clientY > innerHeight - 60) w.scrollBy(0, 10);
    };
    const sube = e => { if (!d || e.pointerId !== d.id) return; const { f, g } = d; if (!g) return fin(); const s = sitio(e.clientX, e.clientY); fin(); clic = true; setTimeout(() => { clic = false; }, 0); if (s) suelta(f, s, e.clientX, e.clientY); };
    box.addEventListener("pointerdown", e => { if (d || e.button) return; const f = e.target.closest(sel); if (!f || f.disabled) return; try { if (e.target.hasPointerCapture && e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId); } catch (x) {} d = { f, x: e.clientX, y: e.clientY, id: e.pointerId, g: null }; document.addEventListener("pointermove", mueve, { passive: false }); document.addEventListener("pointerup", sube); document.addEventListener("pointercancel", fin); });
    box.addEventListener("click", e => { if (clic) { clic = false; e.stopPropagation(); e.preventDefault(); } }, true);
  }
  const ponCon = (ov, o) => { const b = ov.querySelector("[data-con]"); if (b) b.onclick = () => consulta(ov, o); };
  /* en las pausas de juego, el botón va en la barra del juego (fallo 30) y el texto se abre encima. null = no hay nada que consultar */
  function botonJuego(o, caja) { if (!conTexto(o).length || !caja) return null; const h = document.createElement("span"); h.innerHTML = botonTx(o); h.firstChild.onclick = () => consulta(caja, o); return h.firstChild; }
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
    const fichas = x => una(x).replace(/[¡!¿?.,;:«»"()…]/g, " ").split(/\s+/).forEach(w => { if (w.length > 1) ph.add(w); });      // fallo 20: a las fichas de sobra van palabras sueltas, nunca una frase
    vals(items).forEach(q => {
      if (q.t === "imgword" || q.t === "writeimg" || q.t === "dictado" || q.t === "tilde") { const a = una(q.a); if (a && !/\s.+\s/.test(a)) es.add(a); }
      if (q.t === "trans") { if (String(q.a).replace(ART, "").split(" ").length > 1) fichas(q.a); else es.add(q.a); if (q.b) b.add(q.b); }
      if (q.t === "pairs") vals(q.p).forEach(p => { es.add(p.l); b.add(p.r); });
      if (q.t === "build" || q.t === "dictado") fichas(q.a);
    });
    return { es: [...es], b: [...b], ph: [...ph] };
  }
  /* 4 opciones: las incorrectas se parecen a la correcta (mismo nº de palabras y artículo sí/no) si las hay */
  const opts4 = (right, cands, n = 4) => {
    const R = String(right), nw = x => String(x).replace(ART, "").split(/\s+/).length, hasArt = x => ART.test(String(x));
    const sin = x => clean(String(x).replace(ART, "")), pool = shuf(cands.filter(x => clean(x) !== clean(R) && sin(x) !== sin(R)));
    const score = x => (nw(x) === nw(R) ? 0 : 2) + (hasArt(x) === hasArt(R) ? 0 : 1);
    const ya = new Set(), L = pool.sort((a, b) => score(a) - score(b)).filter(x => !ya.has(sin(x)) && ya.add(sin(x)));      // fallo 51: «perro» y «el perro» no salen a la vez (se queda la que más se parece a la correcta)
    return shuf([R, ...L.slice(0, n - 1)]);
  };

  /* ---------- orden de una lección: por nivel, mezclando dentro de cada nivel ---------- */
  const orderByLevel = items => { const lv = q => C().lvOf(q); return shuf(items).sort((a, b) => lv(a) - lv(b)); };

  /* ======================= PLAY ======================= */
  function play(o) {
    o = Object.assign({ hearts: 3, tildeFrom: 3, stars: [60, 80, 95], requeue: true, kind: "lesson" }, o || {});
    const items = vals(o.items).filter(q => C().QT[q.t] && !C().need(q));
    const W = wordsOf([...items, ...vals(o.pool)]);
    const ov = document.createElement("div"); ov.className = "slwrap"; document.body.append(ov); document.body.classList.add("slopen");
    const S = { q: o.kind === "test" || o.kind === "boss" ? items.slice() : orderByLevel(items), i: 0, first: {}, ok: 0, bad: 0, hearts: o.hearts || 0, t0: Date.now(), d: [], again: [], mal: [], done: false, cur: null, act: 0, last: Date.now() };
    const tick = () => { const n = Date.now(); if (document.visibilityState !== "hidden") S.act += Math.min(n - S.last, 120000); S.last = n; };      // tiempo activo
    const vis = () => { if (document.visibilityState === "hidden") tick(); else S.last = Date.now(); };
    ov.addEventListener("pointerdown", tick, true); ov.addEventListener("keydown", tick, true); document.addEventListener("visibilitychange", vis);
    const imgs = {}; let alive = true;
    const close = () => { alive = false; try { speechSynthesis.cancel(); } catch (e) {} document.removeEventListener("keydown", key); document.removeEventListener("visibilitychange", vis); ov.remove(); if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen"); };
    const key = e => { if (!alive || ov.querySelector(".slpanel")) return; if (e.key === "Enter" && !e.isComposing) { const b = ov.querySelector("#slGo:not([disabled])") || ov.querySelector("#slNext"); if (b && document.activeElement && document.activeElement.tagName !== "BUTTON") { e.preventDefault(); b.click(); } } };
    document.addEventListener("keydown", key);
    const total = () => S.q.length;
    function frame(body, foot) {
      const pr = Math.round(100 * Math.min(S.i, total()) / Math.max(1, total()));
      ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="slX" title="${esc(tr("slQuit"))}">✕</button><div class="slbar"><i style="width:${pr}%"></i></div>
          ${botonTx(o)}${o.kind === "read" && o.text ? `<button class="btn small" id="slTxt">📄</button>` : ""}${o.kind === "listen" && o.audio && o.audio.text ? `<button class="btn small" id="slAud">🔊</button>` : ""}
          ${o.kind === "boss" && !S.done && S.cur ? tramoTx(S.i, C().tramos(total()), total()) : ""}<span class="slhearts">${o.hearts ? "❤ " + S.hearts : "∞"}</span></div>
        <div class="slmain">${body}</div><div class="slfoot" id="slFoot">${foot || ""}</div></div>`;
      ov.querySelector("#slX").onclick = () => quit(); ponCon(ov, o);
      const tx = ov.querySelector("#slTxt"); if (tx) tx.onclick = () => panel(`<h3>📄 ${esc(o.title || "")}</h3><div class="slread">${esc(o.text)}</div>`);
      const au = ov.querySelector("#slAud"); if (au) au.onclick = () => say(o.audio.text, o.audio.lang);
    }
    function panel(html) {
      const p = document.createElement("div"); p.className = "slpanel"; p.innerHTML = `<div class="slpbox">${html}<div class="mbtns"><button class="btn acc" id="slPOk">${esc(tr("slBack"))}</button></div></div>`;
      ov.append(p); p.querySelector("#slPOk").onclick = () => p.remove();
    }
    let saliendo = false;
    async function quit() {
      if (S.done) { const n = ov.querySelector("#slNext"); if (n) n.click(); return; }       // en la pantalla final, ✕ = Continuar
      if (saliendo) return; saliendo = true; const si = await pregunta(tr("slQuitQ")); saliendo = false; if (!si || !alive) return;
      finish("quit");
    }
    /* intro de lectura/escucha */
    function intro() {
      if (o.kind === "boss" && o.fin && o.fin.esc && window.FINAL) {                                               // 18C: el jefe reta antes de empezar
        frame(`<div class="slend">${FINAL.figura(o.fin.esc.jefe("reta"), "")}<h2>${esc(o.jefe || o.fin.esc.quien)}</h2><p>${esc(tr("escReta", { n: total(), p: o.pass || o.stars[0] }))}</p></div>`, `<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slStart"))} ➜</button>`);
        ov.querySelector("#slNext").onclick = () => next(); return;
      }
      if (o.kind === "read" && o.text) {
        frame(`<h2 class="slh">📖 ${esc(o.title || "")}</h2><div class="slread big">${esc(o.text)}</div>`, `<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slStart"))} ➜</button>`);
        ov.querySelector("#slNext").onclick = () => next(); return;
      }
      if (o.kind === "listen" && o.audio && (o.audio.text || o.audio.yt)) {
        const yt = o.audio.yt && ytId(o.audio.yt);
        frame(`<h2 class="slh">🎧 ${esc(o.title || "")}</h2>
          ${yt ? `<div class="slyt"><iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0${o.audio.a ? "&start=" + Math.floor(o.audio.a) : ""}${o.audio.b ? "&end=" + Math.ceil(o.audio.b) : ""}" allow="autoplay; encrypted-media" allowfullscreen></iframe></div>` : ""}
          ${o.audio.text ? `<div class="row c"><button class="btn big" id="slPlay">🔊 ${esc(tr("slListen"))}</button><button class="btn big" id="slSlow">🐢 ${esc(tr("auLento"))}</button></div><p class="muted c">${esc(tr("slListenH"))}</p>` : ""}`,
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
        `<span class="sllv">N${lv}</span><span class="sp"></span><button class="btn acc big" id="slGo" ${R.auto || R.uno ? "disabled style=\"display:none\"" : "disabled"}>${esc(tr("slCheck"))}</button>`);
      const box = ov.querySelector(".slq"), go = ov.querySelector("#slGo");
      const ready = v => { go.disabled = !v; };
      R.wire(box, ready, res => done(res));
      const done = res => { go.disabled = true; cb(res); };
      go.onclick = () => { const res = R.check(); if (res) done(res); };
      const f = box.querySelector("input"); if (f && !("ontouchstart" in window)) setTimeout(() => { f.focus(); if (f.value && f.classList.contains("slin")) f.setSelectionRange(f.value.length, f.value.length); }, 50);
    }
    function answered(q, r) {
      const k = S.cur.idx, firstTry = !(q.__seen);
      if (firstTry) { q.__seen = 1; if (r.ok) S.ok++; else S.bad++; S.d.push(dato(q, S.cur.lv, r)); if (!r.ok) S.mal.push({ q, sol: r.sol || "" }); const cq = ov.querySelector(".slq"); if (cq) cq.classList.add("fia", r.ok ? "bien" : "mal"); }
      if (!r.ok) { if (o.requeue && o.kind !== "test" && o.kind !== "boss" && firstTry) S.again.push(q); if (o.hearts) S.hearts--; }
      senala(ov.querySelector(".slq"), q, r); const foot = ov.querySelector("#slFoot");
      foot.className = "slfoot " + (r.ok ? "ok" : "bad");
      const rg = reglaPara(o, q, r);
      foot.innerHTML = `${pieRes(r, pickOk(), rg)}
        ${r.say ? `<button class="btn" id="slSay">🔊</button>` : ""}<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slContinue"))}</button>`;
      const hs = ov.querySelector(".slhearts"); if (hs && o.hearts) hs.textContent = "❤ " + S.hearts;
      const sb = ov.querySelector("#slSay"); if (sb) sb.onclick = () => say(r.say, "es"); if (rg) ov.querySelector("#slRegla").onclick = () => verRegla(ov, rg);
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
      const st0 = out === "done" ? (pct >= o.stars[2] ? 3 : pct >= o.stars[1] ? 2 : pct >= o.stars[0] ? 1 : 0) : 0, stars = o.kind === "boss" ? (passed ? Math.max(1, st0) : 0) : st0;      // fallo 18 (v0.43-b1.1): contra un jefe manda «Para vencerlo» (ganar = al menos 1 ⭐; perder = 0), como en Tenis y Flota
      tick(); const res = { pct, ok: S.ok, bad: S.bad, tot, stars, passed, ms: S.act, wall: Date.now() - S.t0, hearts: S.hearts, out, d: S.d };
      if (out === "quit") { close(); o.onQuit && o.onQuit(res); o.onEnd && o.onEnd(res); return; }
      const fx = o.fin || {}, F = window.FINAL, rec = out === "hearts" && fx.recarga ? fx.recarga() : 0, rep = rec && fx.repasar ? fx.repasar : null, bien = out !== "hearts" && passed, tit = o.title || "";
      if (F) F.setT(tr);
      if (out === "done" && passed && (o.kind === "boss" || o.kind === "test") && fx.superaCiudad && fx.superaCiudad(stars)) { close(); o.onEnd && o.onEnd(res); return; }      // 18C: el final de la ciudad sustituye al del jefe
      if (F && fx.esc && o.kind === "boss" && out === "done" && !passed) {                                       // 18C: ciudad no superada
        ov.innerHTML = F.ciudadNo({ k: fx.esc.k, fondo: ESC.fondo(fx.esc.k), nom: fx.esc.w.name, ico: fx.esc.w.ico, mon: fx.esc.mon, quien: o.jefe || fx.esc.quien, roba: fx.esc.jefe("roba"), anima: fx.guia("anima"), pct, meta: pass, ok: S.ok, tot }); ov.classList.add("esfin"); F.monta(ov);
        const sal = () => { close(); return o.onEnd && o.onEnd(res); }; ov.querySelector("#slNext").onclick = sal; ov.querySelector("#slRe").onclick = () => { const p = sal(); if (o.onRetry) return o.onRetry(p); vals(o.items).forEach(q => delete q.__seen); play(o); };
        const rp = ov.querySelector("#slRep"); if (fx.repaso) rp.onclick = async () => { try { await sal(); } catch (e) { console.error(e); } fx.repaso(); }; else rp.remove(); ov.querySelector("#slRe").focus({ preventScroll: true }); return;
      }
      const big = F ? (out === "hearts" ? F.sinVidas({ n: o.hearts, recarga: rec, ok: S.ok, tot, titulo: tit, g: fx.guia, reloj: fx.reloj ? fx.reloj() : "" })
        : passed ? F.leccion({ stars, pct, ok: S.ok, tot, ms: fmtT(res.ms), titulo: tit, jefe: o.kind === "boss", vencido: o.kind === "boss" && fx.esc ? fx.esc.jefe("vencido") : "", gana: fx.gana ? fx.gana(stars) : null, racha: fx.racha ? fx.racha() : null, g: fx.guia })
          : F.noSuperada({ pct, meta: pass, ok: S.ok, tot, titulo: tit, falladas: S.mal.map(x => falladaDe(x, W, [...items, ...vals(o.pool)])), g: fx.guia, jefe: o.kind === "boss" }))
        : out === "hearts" ? `<div class="slend bad"><div class="slbig">💔</div><h2>${esc(tr("slNoHearts"))}</h2><p>${esc(tr("slNoHeartsH"))}</p></div>`
        : `<div class="slend ${passed ? "ok" : "bad"}"><div class="slstars">${[1, 2, 3].map(i => `<span class="${i <= stars ? "on" : ""}" style="animation-delay:${i * 0.25}s">★</span>`).join("")}</div>
            <h2>${esc(passed ? (o.kind === "boss" ? tr("slBossWin") : tr("slDone")) : (o.kind === "boss" ? tr("slBossLose") : tr("slFail")))}</h2>
            <div class="slstats"><div><b>${pct} %</b><small>${esc(tr("slAcc"))}</small></div><div><b>${S.ok}/${tot}</b><small>${esc(tr("slRight"))}</small></div><div><b>${fmtT(res.ms)}</b><small>${esc(tr("slTime"))}</small></div></div>
            ${!passed && pass ? `<p class="muted">${esc(tr("slNeed", { n: pass }))}</p>` : ""}</div>`;
      /* bien: Repetir · Continuar — mal: Salir · Repetir — sin vidas con recarga: Volver · Repasar */
      frame(big, bien ? `<button class="btn big" id="slRe">↻ ${esc(tr("slRetry"))}</button><button class="btn acc big" id="slNext">${esc(tr("slContinue"))}</button>`
        : `<button class="btn big" id="slNext">${esc(tr(rec ? "slBack" : "finSalir"))}</button>${rec ? (rep ? `<button class="btn acc big" id="slRep">🔁 ${esc(tr("syRepasar"))}</button>` : "") : `<button class="btn acc big" id="slRe">↻ ${esc(tr("slRetry"))}</button>`}`);
      ov.querySelector("#slFoot").classList.add("dos"); if (F) F.monta(ov);
      ov.querySelector(".slbar i").style.width = "100%";
      try { if (passed && window.GM && GM.kit) { !F && GM.kit.confetti && GM.kit.confetti(); GM.kit.sfx && GM.kit.sfx("win"); } } catch (e) {}
      ov.querySelector("#slNext").onclick = () => { close(); o.onEnd && o.onEnd(res); };
      if (rep && ov.querySelector("#slRep")) ov.querySelector("#slRep").onclick = async () => { close(); try { await (o.onEnd && o.onEnd(res)); } catch (e) { console.error(e); } rep(); };
      if (ov.querySelector("#slRe")) ov.querySelector("#slRe").onclick = () => { close(); const p = o.onEnd && o.onEnd(res); if (o.onRetry) return o.onRetry(p); vals(o.items).forEach(q => delete q.__seen); play(o); };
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
  /* una fallada, para «Mira estas antes de repetir»: la forma buena y su traducción (la de la pregunta o, si no, la de la misma palabra en otra pregunta) */
  function falladaDe(x, W, L) {
    const q = x.q, sol = una(x.sol) || una(q.a) || "", k = s => clean(sinA(una(s))), otra = s => { const a = k(s); if (!a) return ""; for (const y of L) { if (y.t === "trans" && y.b && k(y.a) === a) return y.b; if (y.t === "pairs") { const p = vals(y.p).find(z => k(z.l) === a); if (p) return p.r; } } return ""; };
    if (q.t === "trans") return { es: una(q.a), tr: q.b }; if (q.t === "gap" || q.t === "audiogap") return { es: fill(q.s), tr: otra(q.s) }; if (q.t === "tf") return { es: q.s, tr: q.a ? "✔" : "✘" }; if (q.t === "pick" || q.t === "expr") return { es: sol, tr: otra(sol) || q.q || q.s || "" };
    if (["pairs", "classify", "label"].includes(q.t)) return { es: sol || (q.t === "pairs" ? vals(q.p).map(p => p.l).join(" · ") : q.t === "classify" ? vals(q.it).map(p => p.t).join(" · ") : vals(q.pins).map(p => p.t).join(" · ")), tr: "" };
    return { es: sol, tr: otra(sol) };
  }
  function ytId(u) { const m = String(u || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(u) ? u : ""; }

  /* ======================= RENDER POR TIPO =======================
     Devuelve {prompt, html, wire(box, ready, done), check() → {ok, sol, warn, acc, say} | null, auto? (se corrige sola), uno? (un toque = respuesta)} */
  function render(q, lv, o, W, imgs) {
    const strict = lv >= (o.tildeFrom || 3) && (o.tildeFrom || 3) <= 4;
    const pic = k => imgs[k] ? `<img class="slimg" src="${imgs[k]}" alt="">` : "";
    /* un clic o un toque = respuesta, sin «Comprobar» (R.uno). La caja se cierra: un segundo toque no cambia nada */
    const toque = (b, elige, fin, R) => { const c = b.closest(".slq"); if (!c || c.dataset.fin || (c.dataset.desde && Date.now() < +c.dataset.desde)) return; c.dataset.fin = "1"; elige(); fin(R.check()); };
    const choice = (prompt, html, options, right, extra) => {
      let sel = null; const igual = s => String(s == null ? "" : s).normalize("NFC").replace(/\s+/g, " ").trim();      // fallo 21: «Estonia» y «estonia» son dos opciones distintas
      return Object.assign({ prompt, uno: true, html: html + `<div class="slopts">${options.map((x, i) => `<button class="slopt" data-o="${i}">${esc(x)}</button>`).join("")}</div>`,
        wire(box, ready, fin) { box.querySelectorAll("[data-o]").forEach(b => b.onclick = () => toque(b, () => { sel = +b.dataset.o; box.querySelectorAll("[data-o]").forEach(x => x.classList.toggle("on", x === b)); }, fin, this)); },
        check() { if (sel == null) return null; return { ok: igual(options[sel]) === igual(right), sol: right }; } }, extra || {});
    };
    const tildeBar = `<div class="sltilde">${["á", "é", "í", "ó", "ú", "ñ", "ü", "¿", "¡"].map(c => `<button tabindex="-1" data-ch="${c}">${c}</button>`).join("")}</div>`;
    const wireInput = (box, ready) => { const f = box.querySelector("input"); f.oninput = () => ready(!!f.value.trim());
      box.querySelectorAll("[data-ch]").forEach(b => b.onmousedown = e => e.preventDefault()); box.querySelectorAll("[data-ch]").forEach(b => b.onclick = () => { const s = f.selectionStart ?? f.value.length, e = f.selectionEnd ?? s; f.value = f.value.slice(0, s) + b.dataset.ch + f.value.slice(e); f.setSelectionRange(s + 1, s + 1); f.focus(); ready(true); }); };
    /* ayuda al escribir: letras desordenadas · primera letra · nada */
    const ayuda = (h, w) => { if (h === "first") return ` <span class="slhint">${esc(tr("slFirst", { c: w.trim()[0] || "" }))}</span>`; if (h !== "letters") return "";
      const mez = p => { if (new Set(p).size < 2) return p; let x = p, k = 0; while (x === p && k++ < 20) x = shuf(p.split("")).join(""); return x; }; return `<div class="slletras" aria-label="${esc(tr("slLetras"))}">${w.trim().split(/\s+/).map(p => `<span>${mez(p.normalize("NFC")).split("").map(c => `<i>${esc(c)}</i>`).join("")}</span>`).join("")}</div>`; };
    const writeQ = (prompt, html, target, sayTxt, alt, art, pre) => ({ prompt, html: html + `<input class="field slin" type="text" value="${esc(pre || "")}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${esc(tr("slTypePh"))}">${tildeBar}`,
      wire: wireInput, check: () => { const inp = document.querySelector(".slwrap .slin"), mira = v => cmpAlt(v, target, strict, typeof alt === "function" ? alt(v) : alt, art, w => W.es.find(x => ART.test(x) && noAcc(clean(sinA(x))) === noAcc(w)));
        const v = pre ? QG.conPista(pre, inp.value, x => mira(x).ok, Array.from(una(target)).length) : inp.value, r = mira(v); return Object.assign(r, { sol: una(target), say: sayTxt || una(target) }); } });
    const audioBtns = txt => `<div class="row c slaud"><button class="btn big" data-say>🔊 ${esc(tr("auRep"))}</button><button class="btn" data-slow>🐢 ${esc(tr("auLento"))}</button></div>`;
    const conAudio = (w, txt) => { const f = w.wire; w.wire = (box, ready) => { f(box, ready); wireAudio(box, txt); }; return w; };
    const wireAudio = (box, txt) => { box.querySelector("[data-say]").onclick = () => say(txt, "es"); box.querySelector("[data-slow]").onclick = () => say(txt, "es", true); setTimeout(() => say(txt, "es"), 300); };
    const tiles = (prompt, html, words, right, extra, alt, entera) => {      // entera = la frase con sus signos, para enseñarla
      const pool = words.map((w, i) => ({ w, i })), ans = [];
      return Object.assign({ prompt, html: html + `<div class="slans" data-ans></div><div class="sltiles" data-tiles></div>`,
        wire(box, ready) {
          const draw = () => {
            box.querySelector("[data-ans]").innerHTML = ans.map((x, k) => `<button class="sltile in" data-a="${k}">${esc(x.w)}</button>`).join("") || `<span class="muted">${esc(tr("slTapTiles2"))}</span>`;
            box.querySelector("[data-tiles]").innerHTML = pool.map(x => `<button class="sltile${ans.includes(x) ? " used" : ""}" data-p="${x.i}" ${ans.includes(x) ? "disabled" : ""}>${esc(x.w)}</button>`).join("");
            box.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { ans.push(pool.find(x => x.i === +b.dataset.p)); draw(); });
            box.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { ans.splice(+b.dataset.a, 1); draw(); });
            ready(ans.length > 0);
          };
          draw();
          arrastra(box, "[data-p],[data-a]", "[data-ans],[data-tiles]", (f, s, x, y) => {
            const de = f.dataset.a != null ? +f.dataset.a : -1, it = de >= 0 ? ans[de] : pool.find(z => z.i === +f.dataset.p); if (!it) return;
            if (s.hasAttribute("data-tiles")) { if (de >= 0) { ans.splice(de, 1); draw(); } return; }
            let k = [...s.querySelectorAll("[data-a]")].findIndex(b => { const r = b.getBoundingClientRect(); return y < r.top || (y <= r.bottom && x < r.left + r.width / 2); }); if (k < 0) k = ans.length;
            if (de >= 0) { ans.splice(de, 1); if (k > de) k--; } else if (ans.includes(it)) return; ans.splice(k, 0, it); draw();
          });
        },
        check() { const s = ans.map(x => x.w).join(extra && extra.joiner != null ? extra.joiner : " "); const r = cmpAlt(s, right, "todo", alt); return { ok: r.ok, alt: r.alt, sol: r.alt && entera ? entera : right, say: right }; } }, extra || {});
    };

    /* no = palabras que no pueden salir como opción porque también son verdad; las de alt, tampoco */
    const veto = new Set([...vals(q.no), ...vals(q.alt)].flatMap(x => [clean(x), clean(String(x).replace(ART, ""))])), sirve = x => !veto.size || !(veto.has(clean(x)) || veto.has(clean(String(x).replace(ART, ""))));
    switch (q.t) {
      case "imgword": {
        const opts = opts4(q.a, W.es.filter(sirve));
        return choice(esc(tr("slP_imgword")), `<div class="slpic">${pic(q.img) || `<b class="slbigtxt">🖼</b>`}</div>`, opts, q.a, { });
      }
      case "trans": {
        if (q.esc) return writeQ(esc(tr("slP_transW")), `<p class="slbigtxt">${esc(q.b)}</p>`, q.a, una(q.a), q.alt, String(una(q.a)).replace(ART, "").trim().includes(" ") ? "todo" : "falta");
        const ph = String(q.a).replace(ART, "").split(" ").length > 1;
        if (ph) { const ws = String(q.a).replace(/[¡!¿?.,]/g, "").split(/\s+/).filter(Boolean); const extra = shuf(W.ph.filter(x => !ws.map(clean).includes(clean(x)))).slice(0, 2);
          return tiles(esc(tr("slP_transB")), `<p class="slbigtxt">${esc(q.b)}</p>`, shuf([...ws, ...extra]), String(q.a).replace(/[¡!¿?.,]/g, ""), null, q.alt, String(q.a)); }
        return Math.random() < 0.5 ? choice(esc(tr("slP_transA", { l: (o.langB || "et").toUpperCase() })), `<p class="slbigtxt">${esc(q.a)}</p>`, opts4(q.b, W.b.filter(sirve)), q.b)
          : choice(esc(tr("slP_transB")), `<p class="slbigtxt">${esc(q.b)}</p>`, opts4(q.a, W.es.filter(sirve)), q.a);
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
              if (done.size === P.length) setTimeout(() => fin({ ok: mis === 0, sol: "", nota: mis ? tr("slPairsMis", { n: mis }) : "" }), 250); };
            box.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { selL = +b.dataset.l; box.querySelectorAll("[data-l]").forEach(x => x.classList.toggle("on", x === b)); tryM(); });
            box.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { selR = +b.dataset.r; box.querySelectorAll("[data-r]").forEach(x => x.classList.toggle("on", x === b)); tryM(); });
          }, check: () => null };
      }
      case "color": {
        const key = C().colorKey(q.a), CL = COLORS(), others = shuf(Object.keys(CL).filter(k => k !== key && !["violeta", "celeste", "dorado", "plateado"].includes(k))).slice(0, 5), pal = shuf([key, ...others]);
        const palette = `<div class="slpal">${pal.map(k => `<button class="slsw" data-c="${k}" title="${esc(k)}" style="background:${CL[k]}"></button>`).join("")}</div>`;
        if (!q.obj || !DRAW[q.obj]) {
          let sel = null;
          return { uno: true, prompt: esc(tr("slP_color1")) + ` <b>${esc(q.a)}</b> <button class="btn small" data-say>🔊</button>`, html: palette,
            wire(box, ready, fin) { box.querySelector("[data-say]").onclick = () => say(q.a, "es"); box.querySelectorAll("[data-c]").forEach(b => b.onclick = () => toque(b, () => { sel = b.dataset.c; box.querySelectorAll("[data-c]").forEach(x => x.classList.toggle("on", x === b)); }, fin, this)); },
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
        if (q.t === "gap" && q.esc) { const w = C().gapsOf(q.s)[0] || "", una1 = una(w), S0 = String(q.s);
          /* alt: la palabra del hueco o la frase entera */
          const L = v => vals(q.alt).map(a => { const f = S0.replace(/\[[^\]]+\]/, () => v); return cmp(f, a, strict, "todo").ok ? v : a; });
          return writeQ(esc(tr("slP_gapW")) + (q.help === "first" ? ayuda("first", una1) : ""), `<p class="slbigtxt">${esc(S0.replace(/\[[^\]]+\]/, "____"))}</p>` + (q.help === "letters" ? ayuda("letters", una1) : ""), w, fill(S0), L, "todo", q.help === "first" ? una1.trim()[0] : ""); }
        const right = q.t === "gap" ? (C().gapsOf(q.s)[0] || "") : q.a, opts = shuf([right, ...vals(q.w)]);
        const head = q.t === "gap" ? `<p class="slbigtxt">${esc(String(q.s).replace(/\[[^\]]+\]/, "____"))}</p>` : `<p class="slbigtxt">${esc(q.t === "pick" ? q.q : q.s)}</p>`;
        return choice(esc(tr("slP_" + q.t)), head, opts, right);
      }
      case "tilde": {
        if (q.write) return conAudio(writeQ(esc(tr("slP_tildeW")), audioBtns(q.a), q.a, q.a, null, "todo"), una(q.a));
        const base = noAcc(q.a).split(""); let pick = -1;
        const isV = c => /[aeiouAEIOU]/.test(c), ACC = { a: "á", e: "é", i: "í", o: "ó", u: "ú", A: "Á", E: "É", I: "Í", O: "Ó", U: "Ú" };
        return { uno: true, prompt: esc(tr("slP_tilde")), html: `<div class="slword">${base.map((c, i) => isV(c) ? `<button class="slch" data-v="${i}">${esc(c)}</button>` : `<span class="slch">${esc(c)}</span>`).join("")}</div>`,
          wire(box, ready, fin) { box.querySelectorAll("[data-v]").forEach(b => b.onclick = () => toque(b, () => { pick = +b.dataset.v;
            box.querySelectorAll("[data-v]").forEach(x => { const k = +x.dataset.v; x.textContent = k === pick ? ACC[base[k]] : base[k]; x.classList.toggle("on", k === pick); }); }, fin, this)); },
          check: () => { const w = base.map((c, i) => i === pick ? ACC[c] : c).join(""); return { ok: w === q.a, sol: q.a, say: q.a }; } };
      }
      case "writeimg": {
        const target = String(q.a).split("|")[0], head = `<div class="slpic">${pic(q.img) || `<b class="slbigtxt">🖼</b>`}</div>`;
        if (q.help === "letters") { const ls = target.replace(/\s+/g, "").split(""); return tiles(esc(tr("slP_writeimg")), head, shuf(ls), target.replace(/\s+/g, ""), { joiner: "" }, vals(q.alt).map(a => a.replace(/\s+/g, ""))); }
        const w = writeQ(esc(tr("slP_writeimg")) + (q.help === "first" ? ` <span class="slhint">${esc(tr("slFirst", { c: target[0] }))}</span>` : ""), head, q.a, target, q.alt, "falta", q.help === "first" ? target.trim()[0] : "");
        return w;
      }
      case "build": { const ws = String(q.a).replace(/[¡!¿?.,]/g, "").split(/\s+/).filter(Boolean), sobra = vals(q.extra).filter(x => clean(x) !== clean(q.a)); return tiles(esc(tr("slP_build")), "", shuf([...ws, ...sobra]), ws.join(" "), null, q.alt, String(q.a)); }
      case "classify": {
        const G = vals(q.g), its = shuf(vals(q.it)); const asg = {};
        return { prompt: esc(tr("slP_classify")), html: `<div class="slchips" data-free></div><div class="slgroups">${G.map((g, k) => `<div class="slgrp" data-g="${k}"><b>${esc(g)}</b><div data-in="${k}"></div></div>`).join("")}</div><p class="muted c">${esc(tr("slClassH2"))}</p>`,
          wire(box, ready) { let sel = null;
            const draw = () => {
              box.querySelector("[data-free]").innerHTML = its.map((x, i) => asg[i] == null ? `<button class="sltile${sel === i ? " on" : ""}" data-i="${i}">${esc(x.t)}</button>` : "").join("");
              G.forEach((g, k) => { box.querySelector(`[data-in="${k}"]`).innerHTML = its.map((x, i) => asg[i] === k ? `<button class="sltile in" data-i="${i}">${esc(x.t)}</button>` : "").join(""); });
              box.querySelectorAll("[data-i]").forEach(b => b.onclick = e => { e.stopPropagation(); const i = +b.dataset.i; if (asg[i] != null) { delete asg[i]; sel = null; } else sel = sel === i ? null : i; draw(); });
              ready(its.every((x, i) => asg[i] != null));
            };
            box.querySelectorAll("[data-g]").forEach(gb => gb.onclick = () => { if (sel == null) return; asg[sel] = +gb.dataset.g; sel = null; draw(); });
            draw(); arrastra(box, "[data-i]", "[data-g],[data-free]", (f, s) => { const i = +f.dataset.i; if (s.dataset.g != null) asg[i] = +s.dataset.g; else delete asg[i]; sel = null; draw(); }); },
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
            box.querySelectorAll("[data-pin]").forEach(b => b.onclick = () => { sel = +b.dataset.pin; draw(); }); draw();
            arrastra(box, "[data-lb]", "[data-pin]", (f, s) => { const k = +f.dataset.lb, p = +s.dataset.pin; Object.keys(asg).forEach(x => { if (asg[x] === k) delete asg[x]; }); asg[p] = k; const nx = pins.findIndex((z, i) => asg[i] == null); sel = nx >= 0 ? nx : p; draw(); }); },
          check: () => { const ok = pins.every((p, i) => labels[asg[i]] === p.t); return { ok, sol: pins.map((p, i) => (i + 1) + " " + p.t).join(" · ") }; } };
      }
      case "audiogap": {
        const word = C().gapsOf(q.s)[0] || "", full = fill(q.s);
        const w = writeQ(esc(tr("slP_audiogap")), audioBtns(full) + `<p class="slbigtxt">${esc(String(q.s).replace(/\[[^\]]+\]/, "____"))}</p>`, word, full, null, "todo");
        return conAudio(w, full);
      }
      case "dictado": return conAudio(writeQ(esc(tr("slP_dictado")), audioBtns(q.a), q.a, "", q.alt, "todo"), una(q.a));      // fallo 22: la voz lee solo la primera respuesta
    }
    return { prompt: "?", html: "", wire() {}, check: () => ({ ok: true }) };
  }

  /* ======================= JEFE: TENIS O HUNDIR LA FLOTA (motores TN / FL) ======================= */
  function boss(o) {
    o = Object.assign({ tildeFrom: 3, mode: "tenis", lvl: "easy" }, o || {}); if (o.mode === "basket") o.mode = "futbol";      // v0.46: el jefe 🏀 ya no existe
    const items = vals(o.items).filter(q => C().QT[q.t] && !C().need(q) && q.t !== "pairs");
    const W = wordsOf([...items, ...vals(o.pool)]), imgs = {};
    const ov = document.createElement("div"); ov.className = "slwrap"; document.body.append(ov); document.body.classList.add("slopen");
    let alive = true, qi = 0, sale = null, esc19 = null, msQ = 0; const deck = items.slice(), st = { ok: 0, bad: 0, t0: Date.now(), d: [] };
    const close = () => { alive = false; if (sale) sale(null); if (esc19) esc19.fin(); try { speechSynthesis.cancel(); } catch (e) {} ov.remove(); if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen"); };
    const nextQ = () => { if (qi >= deck.length) deck.push(...shuf(items.slice(-Math.max(6, Math.ceil(items.length / 3))))); return deck[qi++]; };      // ya vienen de fácil a difícil (bossItems); si no llegan, otra vez las últimas
    const kit = () => (window.GM && GM.kit) || {};
    const quien = esc(o.name || tr("stTrampas"));
    function shell(score, body, foot) {
      ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="slX">✕</button><div class="slscore">${score}</div>${botonTx(o)}</div><div class="slmain">${body}</div><div class="slfoot" id="slFoot">${foot || ""}</div></div>`;
      ov.querySelector("#slX").onclick = async () => { if (await pregunta(tr("slQuitQ")) && alive) end(false, true); }; ponCon(ov, o); if (esc19) ov.querySelector(".sltop").after(esc19.caja);
    }
    /* una pregunta dentro del partido → Promise<bool> */
    function askOne(score, k) {
      return new Promise(res => { sale = res;
        const q = nextQ(), tq = Date.now(), lvq = C().lvOf(q), R = render(q, lvq, o, W, imgs); api._last = { _S: { cur: { q, lv: lvq } }, boss: true };
        shell(score, `<div class="slq" data-t="${q.t}"><p class="slprompt">${R.prompt}</p>${R.html}</div>`, `${tramoTx(k, C().JEFE.tr)}<span class="sllv">N${lvq}</span><span class="sp"></span><button class="btn acc big" id="slGo" ${R.auto || R.uno ? "disabled style=\"display:none\"" : "disabled"}>${esc(tr("slCheck"))}</button>`);
        const box = ov.querySelector(".slq"), go = ov.querySelector("#slGo"), inp = box.querySelector("input"); if (inp && !("ontouchstart" in window)) setTimeout(() => inp.focus(), 50);
        const fin = r => { msQ = Date.now() - tq; go.disabled = true; if (r.ok) st.ok++; else st.bad++; st.d.push(dato(q, lvq, r)); const rg = reglaPara(o, q, r); senala(box, q, r);
          const f = ov.querySelector("#slFoot"); f.className = "slfoot " + (r.ok ? "ok" : "bad");
          f.innerHTML = `${pieRes(r, "slOk1", rg)}<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slContinue"))}</button>`;
          if (rg) ov.querySelector("#slRegla").onclick = () => verRegla(ov, rg);
          ov.querySelector("#slNext").onclick = () => res(!!r.ok); ov.querySelector("#slNext").focus(); };
        R.wire(box, v => { go.disabled = !v; }, fin); go.onclick = () => { const r = R.check(); if (r) fin(r); };
      });
    }
    function end(won, quit) {
      const tot = st.ok + st.bad, pct = tot ? Math.round(100 * st.ok / tot) : 0, res = { pct, ok: st.ok, bad: st.bad, tot, stars: won ? (pct >= 90 ? 3 : pct >= 70 ? 2 : 1) : 0, passed: !!won, ms: Date.now() - st.t0, out: quit ? "quit" : "done", d: st.d, mode: o.mode };
      if (quit) { close(); o.onEnd && o.onEnd(res); return; } const fx = o.fin || {}; if (won && fx.superaCiudad && fx.superaCiudad(res.stars)) { close(); o.onEnd && o.onEnd(res); return; }
      shell("", `<div class="slend ${won ? "ok" : "bad"}">${window.FINAL && fx.guia ? FINAL.figura(won ? fx.esc.jefe("vencido") : fx.guia("anima"), "") : won ? `<div class="slbig">🏆</div>` : ""}<h2>${esc(tr(won ? "slBossWin" : "slBossLose"))}</h2><p><b>${esc(o.final || "")}</b></p>
        <div class="slstats"><div><b>${pct} %</b><small>${esc(tr("slAcc"))}</small></div><div><b>${st.ok}/${tot}</b><small>${esc(tr("slRight"))}</small></div></div></div>`,
        `<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slContinue"))}</button>`);
      try { if (won) { kit().confetti && kit().confetti(); kit().sfx && kit().sfx("win"); } } catch (e) {}
      ov.querySelector("#slNext").onclick = () => { close(); o.onEnd && o.onEnd(res); };
    }
    async function tenis() {
      const TN = window.TN, score = (s, nx) => `🎾 ${esc(tr("slYou"))} <b>${s.g[0]}–${s.g[1]}</b> <small>(${TN.ptsStr(s, 0)}–${TN.ptsStr(s, 1)})</small> ${quien}<span class="muted"> · ${esc(nx.j === 1 ? tr("slServe") : tr("slReturn"))}</span>`;
      const r = await C().jefeTenis(TN, { lvl: o.lvl, pregunta: (s, nx, k) => askOne(score(s, nx), k) }); if (r && alive) { o.final = r.final; end(r.win); }
    }
    async function flota() {
      const FL = window.FL, size = 6, tot = FL.lensOf(size).length, espera = ms => new Promise(z => setTimeout(z, ms)), mejor = x => Math.max(0, ...vals(x.r)); let notes = [];
      const boards = (r, mia, aim) => { const K = kit(); if (!K.flGrid) return "";
        return `<div class="flboards slfl"><div><h4>🎯 ${quien}</h4>${K.flGrid(size, K.flBoardCells(size, r.rec[1], r.sunk[1], null, c => (aim && !r.rec[1].has(c) ? { b: true } : {})), "big" + (aim ? " aim" : ""))}</div><div><h4>🛡 ${esc(tr("slMine"))}</h4>${K.flGrid(size, K.flBoardCells(size, r.rec[0], r.sunk[0], mia), "mine")}</div></div>`; };
      const score = r => `🚢 ${esc(tr("slYou"))} <b>⚓ ${tot - r.sunk[0].length}</b> · <b>⚓ ${tot - r.sunk[1].length}</b> ${quien}`, nota = x => tr(!x.ok ? "slBotMiss" : mejor(x) === 2 ? "slSunk" : mejor(x) ? "slHit" : "slWater");
      const dispara = (r, mia, n) => new Promise(res => { sale = res; const sel = [];
        shell(score(r), `<p class="c slprompt">🎯 ${esc(tr(n > 1 ? "slAim2" : "slAim"))}</p>${boards(r, mia, true)}`, "");
        ov.querySelectorAll(".slfl [data-flc]").forEach(b => b.onclick = () => { const c = +b.dataset.flc; if (r.rec[1].has(c)) return; const i = sel.indexOf(c); if (i >= 0) sel.splice(i, 1); else sel.push(c); b.classList.toggle("sel", i < 0); if (sel.length >= n) res(sel); }); });
      const r = await C().jefeFlota(FL, { lvl: o.lvl, dispara, pregunta: (r, mia, k) => { const x = notes.join(" "); return askOne(score(r) + (x ? ` <span class="muted">· ${esc(x)}</span>` : ""), k); },
        async tras(x, r, mia) { if (!alive) return null; if (x.by === 1) { notes = ["🤖 " + nota(x)]; return; } notes = []; if (!x.ok) return;
          try { kit().sfx && kit().sfx(mejor(x) ? "ok" : "tick"); } catch (er) {} shell(score(r), `<div class="verdict ${mejor(x) ? "ok" : "wait"} c">${esc(nota(x))}</div>${boards(r, mia, false)}`, ""); await espera(1100); if (!alive) return null; } });
      if (r && alive) { o.final = r.final; end(r.win); }
    }
    /* Fase 19: los juegos nuevos contra el jefe; cada pregunta de la Historia es una ronda. Sin ayudas ni tiempo: la nota es la de la Historia */
    async function arcade() {
      try { await kit().arcade(); } catch (e) { console.error(e); return tenis(); } if (!alive) return; ARC.sonido(kit().SND); const ico = ARJ.ICO[o.mode], A = ARJ.sesion(o.mode, { qs: [], lv: { mid: "med", hard: "hard" }[o.lvl] || "easy", to: 3, rival: o.name || tr("stTrampas"), ayudas: false }), caja = document.createElement("div");
      esc19 = { caja, fin: A.fin }; shell(ico, "", ""); A.monta(caja);
      for (let k = 0; k < 60 && alive; k++) { A.siguiente(); if (A.over) break; const ok = await askOne(`${ico} <b>${esc(A.linea())}</b> <span class="muted">${quien}</span>`, k); if (!alive) return; shell(`${ico} <b>${esc(A.linea())}</b>`, `<div id="slElige"></div>`, ""); ov.classList.add("ar19"); await A.tras(ok, msQ, ov.querySelector("#slElige")); ov.classList.remove("ar19"); }
      if (!alive) return; const g = A.gana(); if (g) JUG.premia(10); o.final = A.linea(); A.fin(); esc19 = null; end(g);
    }
    (async () => {
      if (!items.length || !window.TN || !window.FL) { close(); o.onEnd && o.onEnd({ out: "empty", passed: false, stars: 0, pct: 0, ok: 0, bad: 0, tot: 0, d: [] }); return; }
      const ks = new Set(items.map(q => q.img).filter(Boolean)); if (o.getImg) await Promise.all([...ks].map(async k => { try { const s = await o.getImg(k); if (s) imgs[k] = s; } catch (e) {} }));
      shell("", `<div class="slend">${o.fin && o.fin.esc && window.FINAL ? FINAL.figura(o.fin.esc.jefe("reta"), "") : `<div class="slbig">${{ flota: "🚢", tenis: "🎾", futbol: "⚽", atletismo: "🏃", invasion: "🛸", zombies: "🧟" }[o.mode]}</div>`}<h2>${esc(o.title || quien)}</h2><p>${esc(tr(o.mode === "flota" ? "slBossFlH2" : o.mode === "tenis" ? "slBossTnH2" : "engh_" + o.mode))}</p></div>`, `<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slStart"))} ➜</button>`);
      ov.querySelector("#slNext").onclick = () => (o.mode === "flota" ? flota() : o.mode === "tenis" ? tenis() : arcade());
    })();
    return { stop: close };
  }

  /* ======================= FLASHCARDS (paso 🃏 del alumno) ======================= */
  function cards(o) {
    const L = vals(o.cards).filter(c => c.a), ov = document.createElement("div"); ov.className = "slwrap"; document.body.append(ov); document.body.classList.add("slopen");
    let i = 0, flip = false; const seen = new Set(), imgs = {}, t0 = Date.now();
    const close = done => { ov.remove(); if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen"); o.onEnd && o.onEnd(done ? { out: "done", pct: 100, ok: L.length, bad: 0, tot: L.length, ms: Date.now() - t0, stars: 3, passed: true, d: [] } : { out: "quit" }); };
    const draw = () => { const c = L[i]; seen.add(i);
      ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="slX">✕</button><div class="slbar"><i style="width:${Math.round(100 * seen.size / L.length)}%"></i></div><span>${i + 1}/${L.length}</span>${botonTx(o)}</div>
        <div class="slmain"><button class="slcard" id="slFlip">${imgs[c.img] ? `<img class="slimg" src="${imgs[c.img]}" alt="">` : ""}<b class="slbigtxt">${esc(c.a)}</b>${flip ? `<span class="slbigtxt muted">${esc(c.b || "")}</span>` : `<small class="muted">${esc(tr("slFlip"))}</small>`}</button>
          <div class="row c"><button class="btn big" id="slPrev" ${i ? "" : "disabled"}>◀</button><button class="btn big" id="slSay">🔊</button><button class="btn big" id="slNx" ${i < L.length - 1 ? "" : "disabled"}>▶</button></div></div>
        <div class="slfoot"><span class="muted">${esc(tr("slCardsH"))}</span><span class="sp"></span><button class="btn acc big" id="slNext" ${seen.size === L.length ? "" : "disabled"}>${esc(tr("slContinue"))}</button></div></div>`;
      ov.querySelector("#slX").onclick = () => close(false); ponCon(ov, o); ov.querySelector("#slFlip").onclick = () => { flip = !flip; draw(); };
      ov.querySelector("#slPrev").onclick = () => { i--; flip = false; draw(); }; ov.querySelector("#slNx").onclick = () => { i++; flip = false; draw(); };
      ov.querySelector("#slSay").onclick = () => say(c.a, "es"); ov.querySelector("#slNext").onclick = () => close(true); };
    (async () => { if (o.getImg) await Promise.all([...new Set(L.map(c => c.img).filter(Boolean))].map(async k => { try { const s = await o.getImg(k); if (s) imgs[k] = s; } catch (e) {} })); if (L.length) draw(); else close(false); })();
    return { stop: () => close(false) };
  }

  /* ======================= 📜 TEORÍA (18A, fase17-historia.md §18.2) =======================
     teo({n: paso {text, text_et…, img, min, items, nq, pass, tq, prot, sal}, title, hecha (ya superada: sin reloj), sal0 (salidas que ya constaban), memo {vistas:{clave}, fallos:{clave}} (dura mientras la app está abierta),
          vidas (hay vidas que quitar), pool, getImg, stars, tildeFrom, langB,
          onTry(res) = intento suspendido (se guarda, sin XP y sin repaso) · onEnd(res) = superada o "quit" · onSalida(total) · onVida()})
     Leer → cuenta atrás (solo corre con la pantalla a la vista) → cuestionario al azar, con tiempo por pregunta y sin decir si está bien → aprobado (estrellas y soluciones) o a leer otra vez con otras preguntas.
     Protegida: pantalla completa, sin copiar ni pegar. Salida = más de 2 s en otra pestaña o aplicación, o sin pantalla completa, DURANTE el cuestionario. La primera es siempre solo un aviso. Mientras lee no se castiga: el reloj se para. */
  function teo(o) {
    const n = o.n, items = vals(n.items).filter(q => C().vale(q)), nq = Math.min(n.nq, items.length), memo = Object.assign({ vistas: {}, fallos: {} }, o.memo || {}), W = wordsOf([...items, ...vals(o.pool)]), imgs = {}; if (o.memo) Object.assign(o.memo, memo);
    const ov = document.createElement("div"); ov.className = "slwrap teo" + (n.prot ? " prot" : ""); document.body.append(ov); document.body.classList.add("slopen");
    const S = { fase: "", leido: 0, lec: 0, ms: 0, i: 0, q: [], d: [], sal: 0, t0: 0, contada: false, fin: 0, vivo: true, lang: idiomas(n).includes(LANG()) ? LANG() : "es" }; let ult = Date.now(), R = null, cerrado = false;
    const fsEl = document.documentElement, fsHay = () => document.fullscreenElement || document.webkitFullscreenElement; let fsPedida = false;
    const aVista = () => document.visibilityState !== "hidden", fuera = () => !aVista() || (n.prot && (!document.hasFocus() || (fsPedida && !fsHay())));
    async function llena() { if (!n.prot || fsHay()) return; const f = fsEl.requestFullscreen || fsEl.webkitRequestFullscreen; if (!f) return; try { await f.call(fsEl, { navigationUI: "hide" }); fsPedida = !!fsHay(); } catch (e) { fsPedida = false; } mira(); }      // iPhone: no hay
    const cierra = () => { if (cerrado) return; cerrado = true; S.vivo = false; clearInterval(tm); try { speechSynthesis.cancel(); } catch (e) {} EV.forEach(([t, k, f, c]) => t.removeEventListener(k, f, c)); ov.remove(); if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen");
      if (fsPedida && fsHay()) try { const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
    const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }, resto = () => o.hecha ? 0 : Math.max(0, n.min * 1000 - S.leido);
    const res = x => Object.assign({ pct: 0, ok: 0, bad: 0, tot: 0, stars: 0, passed: false, ms: Math.round(S.ms), lec: Math.round(S.lec), sal: S.sal, d: [], rv: [] }, x);

    /* ---------- reloj y vigilancia ---------- */
    function mira() {
      if (!S.vivo) return; const ya = Date.now(), dt = Math.min(1000, Math.max(0, ya - ult)), f = fuera(); ult = ya; if (!f) { S.ms += dt; if (S.fase === "leer") { S.leido += dt; S.lec += dt; } }
      if (S.fase === "leer") relojLeer();
      if (S.fase === "quiz") { if (n.prot) { if (S.t0 && !S.contada && ya - S.t0 > 2000) { S.contada = true; salida(); } if (f) S.t0 = S.t0 || ya; else { S.t0 = 0; S.contada = false; } } if (S.fase === "quiz" && S.fin) relojQ(); } else S.t0 = 0;
      const falta = n.prot && fsPedida && !fsHay() && (S.fase === "leer" || S.fase === "quiz"), v = ov.querySelector(".teofs");
      if (falta && !v) { const p = document.createElement("div"); p.className = "slpanel teofs"; p.innerHTML = `<div class="slpbox c"><h3>⛶ ${esc(tr("teoFs"))}</h3><p>${esc(tr(S.fase === "leer" ? "teoFsL" : "teoFsQ"))}</p><button class="btn acc big" data-fs>${esc(tr("teoFsB"))}</button></div>`; ov.append(p); p.querySelector("[data-fs]").onclick = llena; } else if (!falta && v) v.remove();
    }
    function salida() {
      S.sal++; const tot = (o.sal0 || 0) + S.sal, k = tot === 1 ? "aviso" : n.sal === "vida" && !o.vidas ? "aviso" : n.sal; o.onSalida && o.onSalida(tot);
      if (k === "leer") { aviso(tr("teoSalLeer")); return leer(true); } if (k === "vida") o.onVida && o.onVida();
      aviso(tr(k === "vida" ? "teoSalVida" : tot === 1 && n.sal !== "aviso" ? (n.sal === "vida" && !o.vidas ? "teoSal1" : "teoSal1" + n.sal) : "teoSal1"));
    }
    function aviso(txt) { const v = ov.querySelector(".teoav"); if (v) v.remove(); const p = document.createElement("div"); p.className = "slpanel teoav"; p.innerHTML = `<div class="slpbox c" role="alertdialog"><h3>⚠ ${esc(tr("teoSalT"))}</h3><p>${esc(txt)}</p><button class="btn acc" data-ok>${esc(tr("slContinue"))}</button></div>`; ov.append(p); p.querySelector("[data-ok]").onclick = () => p.remove(); p.querySelector("[data-ok]").focus(); }
    const EV = [], oye = (t, k, f, c) => { t.addEventListener(k, f, c); EV.push([t, k, f, c]); };
    ["visibilitychange", "fullscreenchange", "webkitfullscreenchange"].forEach(k => oye(document, k, mira)); ["blur", "focus"].forEach(k => oye(window, k, mira));
    if (n.prot) ["copy", "cut", "paste", "contextmenu", "dragstart", "selectstart"].forEach(k => oye(document, k, e => { if (k === "selectstart" && /^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName || "")) return; e.preventDefault(); }, true));
    oye(document, "keydown", e => { if (!S.vivo || ov.querySelector(".slpanel")) return; if (e.key === "Enter" && !e.isComposing && !(document.activeElement && document.activeElement.tagName === "BUTTON")) { const b = ov.querySelector("#slGo:not([disabled])") || ov.querySelector("#slNext:not([disabled])"); if (b) { e.preventDefault(); b.click(); } } });
    const tm = setInterval(mira, 200);

    /* ---------- pantallas ---------- */
    function marco(centro, cuerpo, pie) { ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="slX" title="${esc(tr("slQuit"))}">✕</button>${centro}</div><div class="slmain">${cuerpo}</div><div class="slfoot" id="slFoot">${pie}</div></div>`; ov.querySelector("#slX").onclick = salir; ov.scrollTop = 0; }
    function salir() {
      if (S.fase !== "quiz" && S.fase !== "leer") return fin({ out: S.aprob ? "done" : "quit" });
      const p = document.createElement("div"); p.className = "slpanel"; p.innerHTML = `<div class="slpbox c"><h3>${esc(tr(S.fase === "quiz" ? "teoQuitQ" : "teoQuitL"))}</h3><div class="row c"><button class="btn" data-no>${esc(tr("teoSeguir"))}</button><button class="btn bad" data-si>${esc(tr("slQuit"))}</button></div></div>`; ov.append(p);
      p.querySelector("[data-no]").onclick = () => p.remove(); p.querySelector("[data-si]").onclick = () => fin({ out: "quit" }); p.querySelector("[data-no]").focus();
    }
    const fin = x => { const r = S.aprob || res(x); cierra(); o.onEnd && o.onEnd(x.out === "quit" ? Object.assign(r, { out: "quit" }) : r); };
    function reglas() {
      S.fase = "reglas"; const cons = !nq ? "" : n.sal === "vida" && o.vidas ? "teoR_vida" : n.sal === "leer" ? "teoR_leer" : "teoR_aviso";
      marco(`<b class="teotit">📜 ${esc(o.title || "")}</b>`, `<div class="slend"><div class="slbig">🛡</div><h2>${esc(tr(nq ? "teoProt" : "teoProt0"))}</h2><ul class="teoreg"><li>⛶ ${esc(tr("teoR_fs"))}</li><li>📋 ${esc(tr("teoR_cp"))}</li>${cons ? `<li>👀 ${esc(tr(cons))}</li>` : ""}${nq ? `<li>❓ ${esc(tr("teoR_q", { n: nq, p: n.pass }))}${n.tq ? " " + esc(tr("teoR_t", { s: n.tq })) : ""}</li>` : ""}</ul></div>`, `<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slStart"))} ➜</button>`);
      ov.querySelector("#slNext").onclick = async () => { await llena(); leer(); }; ov.querySelector("#slNext").focus();
    }
    function leer(otra) {
      S.fase = "leer"; S.fin = 0; S.t0 = 0; S.leido = 0; if (otra) S.otra = true; const av = ov.querySelector(".teoav");
      marco(`<b class="teotit">📜 ${esc(o.title || "")}</b>`, `${chipsId(n, S.lang)}<div class="teotxt grande" lang="${S.lang}">${n.img && imgs[n.img] ? `<img class="teoimg" src="${imgs[n.img]}" alt="">` : ""}<div data-md>${avisoTr(n, S.lang)}${C().md(textoDe(n, S.lang))}</div></div>`, `<span class="teorel" id="teoRel" aria-live="off"></span><span class="sp"></span><button class="btn acc big" id="slNext" disabled>${esc(tr(nq ? "teoIr" : "teoFin"))} ${nq ? "➜" : "✔"}</button>`);
      if (av) ov.append(av); ov.querySelectorAll("[data-tl]").forEach(b => b.onclick = () => { S.lang = b.dataset.tl; ov.querySelectorAll("[data-tl]").forEach(x => x.classList.toggle("on", x === b)); ov.querySelector(".teotxt").lang = S.lang; ov.querySelector("[data-md]").innerHTML = avisoTr(n, S.lang) + C().md(textoDe(n, S.lang)); });
      ov.querySelector("#slNext").onclick = () => { if (resto() > 0) return; if (nq) quiz(); else aprueba([], 100); }; ult = Date.now(); relojLeer();
    }
    function relojLeer() { const r = resto(), e = ov.querySelector("#teoRel"), b = ov.querySelector("#slNext"); if (!e || !b) return; const t = r > 0 ? "⏱ " + tr("teoEspera", { t: mmss(r) }) : ""; if (e.textContent !== t) e.textContent = t; if (b.disabled !== r > 0) b.disabled = r > 0; }
    function quiz() {
      const nuevas = shuf(items.filter(q => !memo.vistas[keyOf(q)])), viejas = items.filter(q => memo.vistas[keyOf(q)]).sort((a, b) => memo.vistas[keyOf(a)] - memo.vistas[keyOf(b)]);
      S.q = shuf(nuevas.concat(viejas).slice(0, nq)); S.q.forEach(q => { memo.vistas[keyOf(q)] = Date.now(); }); S.fase = "quiz"; S.i = 0; S.d = []; pregunta();
    }
    function pregunta() {
      const q = S.q[S.i], lv = C().lvOf(q); R = render(q, lv, o, W, imgs); let ya = false;
      marco(`<div class="slbar"><i style="width:${Math.round(100 * S.i / S.q.length)}%"></i></div><span>${S.i + 1}/${S.q.length}</span>${n.tq ? `<b class="teoq" id="teoQ"></b>` : ""}`, `<div class="slq" data-t="${q.t}"><p class="slprompt">${R.prompt}</p>${R.html}</div>`, `<span class="muted">${esc(tr("teoSinSol"))}</span><span class="sp"></span><button class="btn acc big" id="slGo" ${R.auto || R.uno ? "disabled style=\"display:none\"" : "disabled"}>${esc(tr(S.i < S.q.length - 1 ? "teoSig" : "teoAcabar"))} ➜</button>`);
      const box = ov.querySelector(".slq"), go = ov.querySelector("#slGo"), sig = r => { if (ya || S.fase !== "quiz") return; ya = true; S.fin = 0; try { speechSynthesis.cancel(); } catch (e) {} S.d.push(Object.assign(dato(q, lv, r), { q })); S.i++; if (S.i < S.q.length) pregunta(); else nota(); };
      S.tarde = () => { let r = null; try { r = R.check(); } catch (e) {} sig({ ok: false, sol: r && r.sol || "" }); };                    // se acabó el tiempo: cuenta como fallo
      if (R.uno) box.dataset.desde = Date.now() + LISTA;                                                          // aquí se pasa solo a la siguiente: un doble toque no puede contestar dos preguntas
      R.wire(box, v => { go.disabled = !v; }, r => { if (!R.uno) return sig(r); if (ya) return; S.fin = 0; setTimeout(() => sig(r), PAUSA); }); go.onclick = () => { const r = R.check(); if (r) sig(r); }; S.fin = n.tq ? Date.now() + n.tq * 1000 : 0; relojQ();
      const f = box.querySelector("input"); if (f && !("ontouchstart" in window)) setTimeout(() => { f.focus(); if (f.value && f.classList.contains("slin")) f.setSelectionRange(f.value.length, f.value.length); }, 50);
    }
    function relojQ() { const e = ov.querySelector("#teoQ"); if (!e || !S.fin) return; const r = S.fin - Date.now(); e.textContent = "⏱ " + Math.max(0, Math.ceil(r / 1000)); e.classList.toggle("poco", r < 5000); if (r <= 0) S.tarde(); }
    function nota() {
      const ok = S.d.filter(x => x.ok).length, tot = S.d.length, pct = Math.round(100 * ok / tot); if (pct >= n.pass) return aprueba(S.d, pct);
      S.fase = "nota"; S.d.forEach(x => { if (!x.ok) memo.fallos[x.k] = { t: x.t, lv: x.lv, ok: false, k: x.k }; });
      o.onTry && o.onTry(res({ out: "done", pct, ok, bad: tot - ok, tot, d: S.d.map(sinQ) })); S.ms = S.lec = 0;
      marco(`<b class="teotit">📜 ${esc(o.title || "")}</b>`, `<div class="slend bad"><div class="slbig">📖</div><h2>${esc(tr("teoSusp"))}</h2><p class="teonota"><b>${ok}/${tot}</b> · ${pct} %</p><p>${esc(tr("teoSuspH", { p: n.pass }))}</p></div>`, `<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("teoReleer"))}</button>`);
      ov.querySelector("#slNext").onclick = () => leer(true); ov.querySelector("#slNext").focus();
    }
    function aprueba(D, pct) {
      S.fase = "fin"; const st = o.stars || [60, 80, 95], stars = Math.max(1, C().starsOf(pct, st)), ok = D.filter(x => x.ok).length, lim = sinQ, hoy = new Set(D.map(x => x.k));
      S.aprob = res({ out: "done", pct, ok, bad: D.length - ok, tot: D.length, stars, passed: true, d: D.map(lim), rv: [...D.map(lim), ...Object.values(memo.fallos).filter(x => !hoy.has(x.k))] }); memo.fallos = {}; if (o.memo) o.memo.fallos = {};      // al aprobar, lo fallado entra en 🔁 Repasar
      const mal = D.filter(x => !x.ok && x.a);
      marco(`<b class="teotit">📜 ${esc(o.title || "")}</b>`, `<div class="slend ok"><div class="slstars">${[1, 2, 3].map(i => `<span class="${i <= stars ? "on" : ""}" style="animation-delay:${i * 0.25}s">★</span>`).join("")}</div><h2>${esc(tr("teoOk"))}</h2>${D.length ? `<p class="teonota"><b>${ok}/${D.length}</b> · ${pct} %</p>` : ""}
        ${mal.length ? `<div class="teosol"><b>${esc(tr("teoSols"))}</b><ul>${mal.map(x => `<li>${esc(enun(x.q))} → <b>${esc(x.a)}</b></li>`).join("")}</ul></div>` : ""}</div>`, `<span class="sp"></span><button class="btn acc big" id="slNext">${esc(tr("slContinue"))}</button>`);
      ov.querySelector("#slNext").onclick = () => fin({ out: "done" }); ov.querySelector("#slNext").focus(); try { if (window.GM && GM.kit) { GM.kit.confetti && GM.kit.confetti(); GM.kit.sfx && GM.kit.sfx("win"); } } catch (e) {}
    }
    (async () => {
      const ks = new Set([n.img, ...items.map(q => q.img), ...vals(o.pool).filter(q => q.t === "imgword").map(q => q.img)].filter(Boolean)); if (o.getImg) await Promise.all([...ks].map(async k => { try { const s = await o.getImg(k); if (s) imgs[k] = s; } catch (e) {} }));
      if (S.vivo) n.prot ? reglas() : leer();
    })();
    const ctrl = { stop: () => fin({ out: "quit" }), _S: S, _n: n }; api._last = ctrl; return ctrl;
  }
  /* enunciado corto de una pregunta (para la lista de soluciones) */
  const enun = q => q.t === "gap" || q.t === "audiogap" ? String(q.s).replace(/\[[^\]]+\]/, "____") : q.t === "pick" ? q.q : q.t === "expr" || q.t === "tf" ? q.s : q.t === "trans" ? q.b : q.t === "classify" ? vals(q.g).join(" / ") : tr("syQ_" + q.t);

  const api = { play, boss, cards, teo, consulta, botonTx, ponCon, botonJuego, cmp, render, say, keyOf, cmpAlt, turnos, verRegla, DRAW, ytId, setT: (f, l) => { TT = f; if (l) LANG = l; }, _last: null };
  return api;
})();
