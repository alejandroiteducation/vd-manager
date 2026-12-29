/* VD Manager · Partidas (Fase 3): motor de partida, modalidades, ligas, pizarra e historial.
   Se carga como script normal (funciona abriendo el archivo sin servidor). index.html lo arranca con VDGame(VDM),
   donde VDM le da acceso al backend (Firebase o demo), al usuario, a los bancos y a las utilidades de la página.

   DATOS (todo dentro de la sala del vestíbulo; al cerrar la sala desaparece):
   rooms/{pin}/game          partida actual (solo el profesor): {id, at, st:"lobby"|"play"|"end", mod, rit, n, timer, min, speed, combo, troll,
                             sfx, voice, title, qs:[preguntas], imgs:[ids], startAt, endAt, cur:{k, st, openAt, closeAt}, teams, tm, boss,
                             duel, mt (partidos), ko (eliminatorias), lg (liga), lk / lkx (identificación en la liga), res}
   rooms/{pin}/gimg/{id}     imágenes de la partida (solo las que usan las preguntas; WebP de ~20 KB)
   rooms/{pin}/sc/{uid}      marcador de cada alumno (lo escribe el propio alumno)
   rooms/{pin}/ans/{uid}/…   respuestas para el informe · live/{k}/{uid} respuestas del modo dirigido · md/{partido}/{uid}/{k} respuestas de un partido
   rooms/{pin}/fx/{uid}/…    troleos recibidos · feed/… avisos en directo · pev/… eventos lanzados por alumnos · role/{uid} papel del eliminado
   teachers/{uid}/leagues/{id}  ligas (duran entre sesiones) · teachers/{uid}/games/{id} historial de partidas */
window.VDGame = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { $, esc, t, toast, openModal, confirmBox, openMenu, show, rid, norm, LSget, LSset, avImg, avSrc, fmtPin, copyText, showQR } = V;
  const QG = window.QG; SEQ.usa(V);
  const me = () => V.user;
  const TP = p => `teachers/${V.user.uid}/${p}`;
  const shuffle = QG.shuffle, pick = QG.pick;
  const fmt = ms => { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const multOf = (streak, combo) => combo ? Math.min(5, 1 + Math.floor(streak / 3)) : 1;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const vals = o => Object.values(o || {});
  const ents = o => Object.entries(o || {});
  const num = (v, d) => { const n = parseInt(v, 10); return isNaN(n) ? d : n; };
  const hash4 = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };   // PIN de la liga (no es criptografía: basta para que nadie suplante a otro)

  const goalOf = g => g.goal || g.qs.length;                     // b6 (G1, D3): carrera = meta de N aciertos (con repeticiones); antes, todas las de la lista
  /* ---------- modalidades, ritmos y textos ---------- */
  const MODS = ["ffa", "teams", "boss", "duel", "ko", "league"];
  const MOD_ICO = { ffa: "🏆", teams: "👥", boss: "👹", duel: "⚔️", ko: "🏅", league: "📅" };
  const RITS = ["dir", "time", "race"];
  const RIT_ICO = { dir: "🎓", time: "⏱", race: "🏁" };
  const modName = m => MOD_ICO[m] + " " + t("mod_" + m);
  const ritName = r => RIT_ICO[r] + " " + t("rit_" + r);
  const BOSS_EMO = ["👹", "🐉", "👾", "🤖", "🦖", "🧟", "🐙", "🧛"];
  const TEAM_COL = [["#e63946", "🔴"], ["#4895ef", "🔵"], ["#2ec4b6", "🟢"], ["#ffd166", "🟡"], ["#9b5de5", "🟣"], ["#f4a261", "🟠"]];
  const teamName = i => t("team" + i);
  const JAMS = { terremoto: "🌋", apagon: "🌑", gigante: "🔍", diminuto: "🐜", espejo: "🪞", nieve: "📺" };
  const jamName = k => (JAMS[k] || "🌀") + " " + t("jam_" + k);
  const qTypeName = ty => (QG.TYPES[ty] ? QG.TYPES[ty].ico + " " : "") + t("qt_" + ty);

  /* ---------- sonido y voz ---------- */
  const SND = { on: LSget("vdmSnd", true), vol: Math.max(0, Math.min(1, +LSget("vdmVol", 1))) };      // 14D: volumen (⚙ en partida)
  let actx = null;
  function tone(f, d, type) { if (!SND.on) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f; g.gain.value = .12 * (SND.vol ?? 1); if (!(g.gain.value > 0)) return; o.connect(g); g.connect(actx.destination); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + d); o.start(); o.stop(actx.currentTime + d); } catch (e) {} }
  const sfx = k => k === "ok" ? [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .13, "triangle"), i * 80))
    : k === "bad" ? [330, 262].forEach((f, i) => setTimeout(() => tone(f, .25, "sawtooth"), i * 200))
    : k === "hit" ? [200, 140].forEach((f, i) => setTimeout(() => tone(f, .12, "square"), i * 60))
    : k === "win" ? [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, i === 4 ? .45 : .14, "triangle"), i * 90))
    : k === "tick" ? tone(900, .03, "square") : null;
  let esVoice = null;
  const pickVoice = () => { try { const vs = speechSynthesis.getVoices(); esVoice = vs.find(v => /^es[-_]ES/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null; } catch (e) {} };
  if ("speechSynthesis" in window) { pickVoice(); try { speechSynthesis.addEventListener("voiceschanged", pickVoice); } catch (e) {} }
  function say(text, slow) {
    if (!text || !("speechSynthesis" in window)) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text).replace(/_{2,}/g, " … ").replace(/[\[\]]/g, "")); u.lang = "es-ES"; if (esVoice) u.voice = esVoice; u.rate = slow ? .7 : .95; u.volume = SND.vol ?? 1; speechSynthesis.speak(u); } catch (e) {}
  }
  const unlockAudio = () => { try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume && actx.resume(); } catch (e) {} };
  const SRC = window.SpeechRecognition || window.webkitSpeechRecognition;

  function confetti() {
    const cols = ["#e63946", "#fca311", "#2ec4b6", "#4895ef", "#9b5de5", "#ffd166"];
    for (let i = 0; i < 110; i++) { const c = document.createElement("div"); c.className = "confetti"; c.style.left = Math.random() * 100 + "vw"; c.style.background = cols[i % 6];
      c.style.animationDuration = (2.5 + Math.random() * 2.5) + "s"; c.style.animationDelay = (Math.random() * 1.2) + "s"; document.body.append(c); setTimeout(() => c.remove(), 6500); }
  }
  /* aviso grande en el centro de la pantalla */
  function announce(html, ms) { let a = $("gAnnc"); if (!a) { a = document.createElement("div"); a.id = "gAnnc"; document.body.append(a); }
    a.innerHTML = html; a.classList.remove("on"); void a.offsetWidth; a.classList.add("on"); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove("on"), ms || 3000); }
  function gtoast(html, cls) { const d = document.createElement("div"); d.className = "toast " + (cls || ""); d.innerHTML = html; $("toasts").append(d); setTimeout(() => d.remove(), 3800); }

  /* ---------- imágenes de las preguntas ----------
     Profesor: su biblioteca (V.getImg). Alumno: rooms/{pin}/gimg, con caché en el navegador (no se vuelven a descargar). */
  const IMGS = { mem: new Map(), pin: "", owner: "", src: null };          // src: otra fuente (deberes, Fase 5C)
  async function qImg(id) {
    if (!id) return null;
    if (IMGS.mem.has(id)) return IMGS.mem.get(id);
    let d = null;
    if (me() && !me().anon && V.hasImg(id)) d = await V.getImg(id);
    if (!d && IMGS.src) { try { d = await IMGS.src(id); } catch (e) { d = null; } }
    if (!d && IMGS.pin && !IMGS.src) {
      if (IMGS.iv === undefined) { try { IMGS.iv = await B.get(`rooms/${IMGS.pin}/game/iv`) || {}; } catch (e) { IMGS.iv = {}; } }
      const k = "g/" + IMGS.owner + "/" + id + (IMGS.iv[id] ? "@" + IMGS.iv[id] : "");
      d = await V.IDB.get(k);
      if (!d) { try { d = await B.get(`rooms/${IMGS.pin}/gimg/${id}`); } catch (e) { d = null; } if (d) V.IDB.set(k, d); }
    }
    if (d) IMGS.mem.set(id, d);
    return d;
  }
  /* 14D · audios grabados de las preguntas: profesor = su biblioteca (V.getAud) · alumno = la copia de la sala (rooms/{pin}/gaud)
     o de los deberes (IMGS.aud = hwaud), con caché en el navegador */
  async function qAud(id) {
    if (!id || id === "tts") return null;
    if (me() && !me().anon && V.getAud) return V.getAud(id);
    if (IMGS.aud) { try { return await IMGS.aud(id); } catch (e) { return null; } }
    if (!IMGS.pin) return null;
    const k = "a/" + IMGS.owner + "/" + id; let d = null; try { d = await V.IDB.get(k); } catch (e) {}
    if (!d) { try { d = await B.get(`rooms/${IMGS.pin}/gaud/${id}`); } catch (e) { d = null; } if (d) try { V.IDB.set(k, d); } catch (e) {} }
    return d;
  }
  /* imágenes de la pieza común (data-img) en el móvil del alumno: las mismas fuentes que las de siempre (qImg) */
  function hydrateVQ(root) { root.querySelectorAll("img[data-img]").forEach(async el => { const id = el.dataset.img; if (!id || el.dataset.done === id) return; const d = await qImg(id); if (d && el.dataset.img === id) { el.src = d; el.dataset.done = id; } }); }
  let vqPrev = null;
  function vqStudentEnv() { if (!window.VQ || vqPrev) return; vqPrev = { hydrate: VQ.ENV.hydrate, audio: VQ.ENV.audio }; VQ.setEnv({ hydrate: el => hydrateVQ(el), audio: qAud }); }
  function vqRestoreEnv() { if (window.VQ && vqPrev) { VQ.setEnv(vqPrev); vqPrev = null; } }
  function hydrateQ(root) { root.querySelectorAll("img[data-qimg]").forEach(async el => { const id = el.dataset.qimg; if (el.dataset.done === id) return; const d = await qImg(id); if (d && el.dataset.qimg === id) { el.src = d; el.dataset.done = id; } }); }
  /* Zoom: tocar la imagen → pantalla completa; pellizco (zoom del móvil) o rueda del ratón. El reloj sigue corriendo. */
  function zoomImg(src) {
    if (!src) return;
    const ov = document.createElement("div"); ov.className = "gzoom"; ov.innerHTML = `<img src="${src}" alt=""><button class="xbtn" aria-label="✕">✕</button>`; document.body.append(ov);
    const im = ov.querySelector("img"); let sc = 1, tx = 0, ty = 0, d0 = 0, s0 = 1, drag = null;
    const apply = () => { im.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`; };
    ov.addEventListener("wheel", e => { e.preventDefault(); sc = clamp(sc * (e.deltaY < 0 ? 1.15 : .87), 1, 6); if (sc === 1) tx = ty = 0; apply(); }, { passive: false });
    ov.addEventListener("touchstart", e => { if (e.touches.length === 2) { d0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); s0 = sc; } else if (e.touches.length === 1) drag = { x: e.touches[0].clientX - tx, y: e.touches[0].clientY - ty }; }, { passive: true });
    ov.addEventListener("touchmove", e => { if (e.touches.length === 2 && d0) { e.preventDefault(); const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); sc = clamp(s0 * d / d0, 1, 6); apply(); }
      else if (e.touches.length === 1 && drag && sc > 1) { e.preventDefault(); tx = e.touches[0].clientX - drag.x; ty = e.touches[0].clientY - drag.y; apply(); } }, { passive: false });
    ov.addEventListener("touchend", () => { d0 = 0; drag = null; });
    const close = () => ov.remove();
    ov.querySelector(".xbtn").onclick = close; ov.addEventListener("click", e => { if (e.target === ov) close(); });
    document.addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", k); } });
  }
  /* en Relacionar (.mt) tocar la imagen la selecciona: no abre el zoom (causa de que «no se viera» la selección) */
  document.addEventListener("click", e => { const im = e.target.closest("img.qimg"); if (im && im.src && !im.closest(".gzoom") && !im.closest(".mt") && !im.closest(".opt")) zoomImg(im.src); });      // 3A-0: tocar la imagen de una respuesta = contestar (no zoom)

  /* ===================== Dibujo de una pregunta (móvil del alumno y pizarra) =====================
     renderQ(el, q, st, {interactive, reveal, board, onPick})
     st guarda el estado de la respuesta (ans, gv, hint, miss…); onPick(respuesta) se llama al responder. */
  const KIND = q => q && q.t === "vq" ? "vq" : (QG.TYPES[q.t] || {}).k || "";
  const needsValidate = q => ["wr", "hu"].includes(KIND(q)) || (KIND(q) === "tl");
  const speakable = q => !!q.sp;
  const imgTag = (id, cls = "") => id ? `<img class="qimg ${cls}" data-qimg="${esc(id)}" alt="">` : "";
  const accKeys = () => `<div class="acck">${["á", "é", "í", "ó", "ú", "ü", "ñ", "¿", "¡"].map(k => `<button type="button" class="btn small" data-k="${k}">${k}</button>`).join("")}</div>`;
  const qPrompt = q => q.t === "qpick" || q.t === "qwrite" ? "" : t("qp_" + q.t);
  /* texto de verdadero/falso: «enunciado → opción» o la frase con el hueco rellenado */
  const tfText = q => q.t === "qtf" ? (/_{3}/.test(q.w) ? esc(q.w).replace(/_{3,}/, `<span class="blank">${esc(q.w2)}</span>`) : `${esc(q.w)}<div class="tf2">→ ${esc(q.w2)}</div>`)
    : q.im ? `<b>${esc(q.w)}</b>` : `${esc(q.w2)} <span class="muted2">=</span> <b>${esc(q.w)}</b>`;

  /* v0.46-b5 (Alejandro, 29/12): «Repetir» y «Más lento» en todas las preguntas de audio, juntos y con su nombre, como en js/vq.js. chico = en la esquina, cuando lo que se lee es el enunciado (voz de la partida) */
  const audPar = (o, chico) => chico ? `<div class="spks"><button class="btn small" id="gSpk" type="button" title="${esc(t("auRep"))}" aria-label="${esc(t("auRep"))}">🔊</button><button class="btn small" id="gLento" type="button" title="${esc(t("auLento"))}" aria-label="${esc(t("auLento"))}">🐢</button></div>`
    : `<div class="vqaud"><button class="btn acc vqbig" id="gSpk" type="button">🔊 ${esc(t(o.board ? "vqListen" : "auRep"))}</button><button class="btn small" id="gLento" type="button">🐢 ${esc(t("auLento"))}</button></div>`;
  /* las letras que ha dado la pista: las del dictado (hasta 4) o la primera (💡 de los potenciadores y de los juegos) */
  const letrasP = (q, st) => KIND(q) !== "wr" ? "" : Array.from(String(q.a || "")).slice(0, Math.max(q.t === "dict" ? st.hint || 0 : 0, st.pow === "hint" ? 1 : 0)).join("");
  const conLetrasP = (q, st, v) => QG.conPista(letrasP(q, st), v, x => QG.check(q, x, { tc: TC }), Array.from(String(q.a || "")).length);

  function renderQ(el, q, st, o = {}) {
    if (q.t === "vq" && window.VQ) {                                       // 14C: pregunta de un tipo nuevo → pieza común (js/vq.js) · 14D: también en los móviles
      return VQ.render(el, q.I, st, { interactive: !!o.interactive, reveal: !!o.reveal, board: !!o.board, manual: !!o.board, self: !o.board, resp: st.vqResp, res: o.res, focus: !o.board, noHint: !!o.noHint, autoplay: !!o.interactive && !o.board,
        onAnswer: v => { st.vqResp = v; if (o.onPick) o.onPick(v); } });
    }
    const k = KIND(q), I = !!o.interactive, R = !!o.reveal;
    const oye = q.t === "dict" || q.t === "repetir", aud = speakable(q) && (oye || o.voice), preP = letrasP(q, st); if (I && preP && st.ans == null) st.ans = preP;
    let h = `<div class="qPrompt${aud && !oye ? " cs" : ""}">${esc(qPrompt(q))}</div>` + (aud ? audPar(o, !oye) : "");
    const side = (q.im ? imgTag(q.im) : "");
    if (k === "ch") {
      if (q.t === "tipo") h += `<div class="qWord">${esc(q.w)}</div>`;
      else if (q.t === "intrusa" || q.t === "odd") h += "";
      else h += side + (q.w ? `<div class="qText${q.t === "qpick" ? " long" : ""}">${esc(q.w).replace(/_{3,}/, '<span class="blank">___</span>')}</div>` : "") + (q.h ? `<div class="qHint">(${esc(q.h)})</div>` : "");
      const grid = q.o.length === 4 ? " grid2" : "";
      const gone = i => !R && st.pow === "hint" && [].concat(st.hide).includes(i);
      h += `<div class="opts${grid}">${q.o.map((x, i) => `<button class="opt c${i % 4}${R ? (i === q.a ? " good" : (st.ans === i ? " wrong" : "")) : ""}${gone(i) ? " gone" : ""}" ${I && !gone(i) ? "" : "disabled"} data-o="${i}">${esc(x)}${R && (q.t === "intrusa") ? `<small>${esc(QG.TLABEL[q.ty[i]] || "")}</small>` : ""}</button>`).join("")}</div>`;
    } else if (k === "tf") {
      h += side + `<div class="qText">${tfText(q)}</div>` + (q.h ? `<div class="qHint">(${esc(q.h)})</div>` : "");
      h += `<div class="opts">${[t("tfTrue"), t("tfFalse")].map((x, i) => `<button class="opt tf${i}${R ? (i === q.a ? " good" : (st.ans === i ? " wrong" : "")) : ""}" ${I ? "" : "disabled"} data-o="${i}">${i ? "✘" : "✔"} ${esc(x)}</button>`).join("")}</div>`;
    } else if (k === "wr") {
      if (q.t === "dict") {
        const w = Array.from(q.a), shown = R ? w.length : Array.from(preP).length;
        h += `<div class="mask">${w.map((c, i) => `<span>${i < shown ? esc(c) : (c === " " ? "&nbsp;" : "_")}</span>`).join("")}</div>`;
      } else h += side + (q.w ? `<div class="qText${q.t === "qwrite" ? " long" : ""}">${esc(q.w).replace(/_{3,}/, '<span class="blank">___</span>')}</div>` : "") + (q.h ? `<div class="qHint">(${esc(q.h)})</div>` : "");
      if (I) {
        if (st.pow === "hint") h += `<div class="qHint powhint">💡 ${esc(t("powFirst", { c: Array.from(String(q.a || ""))[0] || "" }))}</div>`;
        h += `<input class="typein" id="gIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${esc(t("typeHere"))}" value="${esc(st.ans || "")}">${accKeys()}`;
        if (q.t === "dict" && !o.noHint) { const mx = Math.min(4, Array.from(q.a).length); h += `<div><button class="btn small" id="gHint" ${(st.hint || 0) >= mx ? "disabled" : ""}>💡 ${esc(t("hintBtn", { n: mx - (st.hint || 0) }))}</button> <span class="muted2" style="font-size:var(--t13)">${esc(t("hintCost"))}</span></div>`; }
      }
    } else if (k === "mt") {
      st.done = st.done || {};
      h += `<div class="mt"><div class="mtc">${q.pr.map((p, i) => `<button class="mtl${st.done[i] != null ? " ok" : ""}${st.sel === i ? " sel" : ""}" data-l="${i}" aria-pressed="${st.sel === i}" ${I && st.done[i] == null ? "" : "disabled"}>${p.l.im ? imgTag(p.l.im, "small") : esc(p.l.tx)}</button>`).join("")}</div>
        <div class="mtc">${q.ro.map(i => `<button class="mtr${vals(st.done).includes(i) || R ? " ok" : ""}${st.selR === i ? " sel" : ""}" data-r="${i}" aria-pressed="${st.selR === i}" ${I && !vals(st.done).includes(i) ? "" : "disabled"}>${esc(q.pr[i].r)}</button>`).join("")}</div></div>
        ${I ? `<div class="muted2" style="font-size:var(--t14);margin-top:6px">${esc(t("matchHelp"))}${st.miss ? " · ✘ " + st.miss : ""}</div>` : ""}`;
    } else if (k === "tl") {
      const it = q.it;
      if (it.kind === "word") {
        const pl = Array.from(QG.stripAcute(it.word));
        if (R) h += `<div class="qWord">${esc(it.word)}</div>`;
        else h += `<div class="qWord">${pl.map((c, i) => QG.VOW.includes(c) ? `<span class="vow${st.ans === i ? " sel" : ""}${!I ? " off" : ""}" data-i="${i}">${st.ans === i ? QG.ACUTE[c] : c}</span>` : `<span>${esc(c)}</span>`).join("")}</div>`;
        if (I) h += `<div class="qTip">${esc(t("tildeTip"))}</div>`;
      } else {
        h += `<div class="qWord sentence">${esc(it.q).replace("___", `<span class="blank">${R ? esc(it.a) : (st.ans ? esc(st.ans) : "___")}</span>`)}</div><div class="qHint">${it.h ? "(" + esc(it.h) + ")" : ""}</div>
          <div class="opts">${q.o.map(x => `<button class="opt${st.ans === x ? " sel" : ""}${R && x === it.a ? " good" : ""}" ${I ? "" : "disabled"} data-s="${esc(x)}">${esc(x)}</button>`).join("")}</div>`;
      }
    } else if (k === "cl") {
      st.bins = st.bins || { aguda: [], llana: [], esdrujula: [] };
      h += `<div class="qWord">${esc(q.w)}</div><div class="bins">${QG.TIPOS.map((x, i) => `<div class="bin b${i}${I ? "" : " off"}${R && x === q.a ? " good" : ""}" data-b="${x}"><h4>${QG.TLABEL[x]}</h4>${(st.bins[x] || []).map(w => `<span class="w${w.x ? " x" : ""}">${esc(w.w)}</span>`).join("")}</div>`).join("")}</div>`;
    } else if (k === "hu") {
      const w = Array.from(q.it.word); st.gv = st.gv || {};
      h += `<div class="qWord">${w.map((c, i) => q.gaps.includes(i) ? (I ? `<input class="gap" data-g="${i}" maxlength="1" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(st.gv[i] || "")}">` : `<span class="gapv">${R ? esc(c) : "_"}</span>`) : `<span>${esc(c)}</span>`).join("")}</div>${I ? accKeys() : ""}`;
    } else if (k === "vo") {
      const w = q.it.word;
      h += q.t === "leer" || R || o.board ? `<div class="qWord">${esc(w)}</div>` : `<div class="qWord" style="font-size:70px">🎧</div>`;
      if (I) {
        h += SRC ? `<button class="btn acc mic" id="gMic">🎤 ${esc(t("micGo"))}</button><div id="gMicMsg" class="muted2" style="min-height:24px;margin-top:6px">${esc(st.msg || t("micTries"))}</div>`
                 : `<div class="verdict wait" style="font-size:var(--t18)">${esc(t("micNo"))}</div>`;
        h += `<div style="margin-top:8px"><button class="btn small" id="gMicSkip">🙈 ${esc(t("micSkip"))}</button></div>`;
      }
    }
    if (I && needsValidate(q)) h += `<div><button class="btn ok" id="gVal">✔ ${esc(t("validate"))}</button></div><div class="qTip" id="gTip"></div>`;
    el.innerHTML = h; hydrateQ(el);
    if (aud) { el.querySelector("#gSpk").onclick = () => say(q.sp); el.querySelector("#gLento").onclick = () => say(q.sp, true); }
    if (!I) return;
    const pickNow = v => { if (st.sent) return; st.sent = true; o.onPick && o.onPick(v); };
    const val = el.querySelector("#gVal"), tip = el.querySelector("#gTip");
    if (k === "ch" || k === "tf") { el.querySelectorAll("[data-o]:not([disabled])").forEach(b => b.onclick = () => { st.ans = +b.dataset.o; pickNow(+b.dataset.o); }); return; }
    if (k === "cl") { el.querySelectorAll("[data-b]").forEach(b => b.onclick = () => { st.ans = b.dataset.b; pickNow(b.dataset.b); }); return; }
    if (k === "mt") {                                     // b7 (R2): se puede empezar por cualquiera de los dos lados; tocar otra vez la marcada la quita
      const mark = () => { el.querySelectorAll("[data-l]").forEach(x => { const on = +x.dataset.l === st.sel; x.classList.toggle("sel", on); x.setAttribute("aria-pressed", on); });
        el.querySelectorAll("[data-r]").forEach(x => { const on = +x.dataset.r === st.selR; x.classList.toggle("sel", on); x.setAttribute("aria-pressed", on); }); };
      const tryPair = (l, r) => {
        const b = el.querySelector(`[data-r="${r}"]`), lb = el.querySelector(`[data-l="${l}"]`); st.sel = null; st.selR = null;
        (st.tries = st.tries || []).push([l, r]);                                    // 14D: parejas probadas (los deberes se corrigen con la clave)
        if (r === l) { st.done[l] = r; sfx("tick"); }
        else {                                               // pareja equivocada: las dos casillas en rojo + temblor + vibración (iOS Safari no vibra)
          st.miss = (st.miss || 0) + 1;
          [b, lb].forEach(x => { if (x) { x.classList.add("wrong", "shake"); setTimeout(() => x.classList.remove("wrong", "shake"), 400); } });
          try { navigator.vibrate && navigator.vibrate([70, 40, 70]); } catch (e) {} sfx("bad");
        }
        if (Object.keys(st.done).length === q.pr.length) { st.ans = { miss: st.miss || 0, p: st.tries || [] }; renderQ(el, q, { ...st }, { ...o, interactive: false }); pickNow(st.ans); }
        else setTimeout(() => renderQ(el, q, st, o), r === l ? 0 : 420);
      };
      el.querySelectorAll("[data-l]").forEach(b => b.onclick = () => {      // 7A: marcar en el sitio, sin volver a dibujar (evita el parpadeo de imágenes y que se pierda la marca)
        const l = +b.dataset.l; if (st.selR != null) return tryPair(l, st.selR);
        st.sel = st.sel === l ? null : l; mark(); });
      el.querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
        const r = +b.dataset.r; if (st.sel != null) return tryPair(st.sel, r);
        st.selR = st.selR === r ? null : r; mark(); });
      return;
    }
    if (k === "vo") {
      const msg = m => { st.msg = m; const x = el.querySelector("#gMicMsg"); if (x) x.textContent = m; };
      el.querySelector("#gMicSkip").onclick = () => { st.ans = { skip: true }; pickNow(st.ans); };
      const b = el.querySelector("#gMic"); if (!b) return;
      b.onclick = () => {
        if (st.listening) return; let rec; try { rec = new SRC(); } catch (e) { msg(t("micErr")); return; }
        rec.lang = "es-ES"; rec.interimResults = false; rec.maxAlternatives = 5; st.listening = true; b.textContent = "👂 " + t("micListen"); b.classList.add("bad");
        try { speechSynthesis.cancel(); } catch (e) {}
        let got = false; const target = QG.normW(QG.stripAcute(q.it.word));
        const nv = s => QG.stripAcute(String(s || "").toLowerCase()).replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim();
        rec.onresult = ev => { got = true; const alts = [...ev.results[0]].map(a => a.transcript);
          const hit = alts.find(a => { const n = nv(a); return n === nv(target) || n.split(" ").includes(nv(target)) || !!(window.VQ && VQ.parecido && VQ.parecido(a, target, true)); });      // b5 (G5): también «como suena»
          if (hit) { st.ans = { ok: true, heard: hit }; msg("✔ " + t("micHeard", { w: hit })); pickNow(st.ans); return; }
          st.tries = (st.tries || 0) + 1; const heard = alts[0] || "";
          if (st.tries >= 3) { st.ans = { ok: false, heard: heard || "—" }; msg(t("micHeard", { w: heard })); pickNow(st.ans); return; }
          msg(t("micAgain", { w: heard, n: 3 - st.tries })); };
        rec.onerror = e => msg(e.error === "not-allowed" ? t("micAllow") : t("micNotHeard"));
        rec.onend = () => { st.listening = false; b.textContent = "🎤 " + t("micGo"); b.classList.remove("bad"); if (!got && !st.msg) msg(t("micNotHeard")); };
        try { rec.start(); } catch (e) { st.listening = false; }
      }; return;
    }
    const submit = () => {
      if (k === "tl" && q.it.kind === "sentence" && !st.ans) { tip.textContent = "⚠ " + t("pickFirst"); return; }
      if ((k === "wr") && !String(st.ans || "").trim()) { tip.textContent = "⚠ " + t("writeFirst"); return; }
      if (k === "hu" && q.gaps.some(i => !st.gv[i])) { tip.textContent = "⚠ " + t("writeFirst"); return; }
      if (k === "wr") st.ans = conLetrasP(q, st, st.ans);      // con pista: la palabra entera o solo lo que falta
      pickNow(st.ans ?? null);
    };
    if (val) val.onclick = submit;
    if (k === "tl") {
      if (q.it.kind === "word") el.querySelectorAll(".vow").forEach(s => s.onclick = () => { const i = +s.dataset.i; st.ans = st.ans === i ? null : i; renderQ(el, q, st, o); });
      else el.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { st.ans = b.dataset.s; renderQ(el, q, st, o); });
      return;
    }
    if (k === "wr") {
      const inp = el.querySelector("#gIn");
      inp.oninput = () => { st.ans = inp.value; }; inp.onkeydown = e => { if (e.key === "Enter") submit(); };
      setTimeout(() => { try { inp.focus({ preventScroll: true }); if (preP) inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {} }, 60);
      el.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const s = inp.selectionStart ?? inp.value.length; inp.value = inp.value.slice(0, s) + b.dataset.k + inp.value.slice(inp.selectionEnd ?? s); st.ans = inp.value; inp.focus(); inp.selectionStart = inp.selectionEnd = s + 1; });
      const hb = el.querySelector("#gHint"); if (hb) hb.onclick = () => { st.hint = Math.max(st.hint || 0, st.pow === "hint" ? 1 : 0) + 1; st.ans = QG.escribePista(letrasP(q, st), inp.value, q.a); renderQ(el, q, st, o); };
      return;
    }
    if (k === "hu") {
      const w = Array.from(q.it.word), gs = [...el.querySelectorAll(".gap")]; let last = gs[0];
      const sync = () => { st.ans = w.map((c, i) => q.gaps.includes(i) ? (st.gv[i] || "·") : c).join(""); };
      gs.forEach((g, n) => { g.onfocus = () => last = g; g.onkeydown = e => { if (e.key === "Enter") submit(); };
        g.oninput = () => { st.gv[+g.dataset.g] = g.value.slice(-1); g.value = st.gv[+g.dataset.g]; sync(); if (g.value && gs[n + 1]) gs[n + 1].focus(); }; });
      el.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { if (!last) return; last.value = b.dataset.k; st.gv[+last.dataset.g] = b.dataset.k; sync(); const n = gs.indexOf(last); (gs[n + 1] || last).focus(); });
      sync(); setTimeout(() => gs[0] && gs[0].focus({ preventScroll: true }), 60);
    }
  }
  /* comprobar una respuesta (con la pista del dictado, que cuenta como fallo) */
  /* v0.39-b5 (fase14-b6.md §3.7): «☐ Las tildes cuentan» es de la partida (g.tc; deberes: hw.tc; Pizarra: su ajuste). TC = la regla de la pantalla actual */
  let TC = false; const setTC = v => { TC = !!v; };
  const isRight = (q, given, st) => q.t === "vq" ? !!(window.VQ && VQ.corregir(q.I, given, { tc: TC }).ok) : QG.check(q, given, { tc: TC }) && !(q.t === "dict" && st && st.hint > 0);
  /* bien escrito, pero con pista: cuenta como fallo (lo dice el botón), y la franja lo explica en vez de tachar una respuesta buena */
  const soloPista = (q, given, st) => !!(q && q.t === "dict" && given != null && st && st.hint > 0 && QG.check(q, given, { tc: TC }));
  const pisDe = (q, given, st) => soloPista(q, given, st) ? { pi: 1 } : {};      // v0.46-b5.1 (Alejandro, 29/12: «que salga en amarilla»): la marca con la que se guarda, para que no salga ni verde ni roja
  const tfWord = (q, s) => QG.isTF(q.t) && (s === "V" || s === "F") ? (s === "V" ? t("tfTrue") : t("tfFalse")) : s;
  const gText = (q, given) => q.t === "vq" ? VQ.textoDado(q.I, given) : tfWord(q, QG.givenText(q, given));      // 14D: tipos nuevos con la pieza común
  const rText = q => q.t === "vq" ? VQ.solDe(q.I) : tfWord(q, QG.rightText(q));
  const vqSlip = (q, given) => q.t === "vq" && VQ.corregir(q.I, given, { tc: TC }).aviso === "tilde";
  const givenOf = (q, given, st) => gText(q, given) + (st && st.hint ? " 💡×" + st.hint : "");

  /* solución que se enseña después de responder */
  function solutionHTML(q) {
    if (q.t === "vq") return `<div class="sol good">${esc(VQ.solDe(q.I))}</div>${window.VQ && VQ.explHTML ? VQ.explHTML(q.I, "rule", "💡") : ""}`;      // 14C · 15E: también en el idioma del alumno
    const k = KIND(q);
    if (q.it && (k === "tl" || k === "cl" || k === "hu" || k === "vo" || q.t === "tipo" || (q.t === "dict" && q.it))) {
      const it = q.it, r = QG.tildeRule(it);
      if (r.sent) return `<div class="sol">${esc(it.q).replace("___", `<span class="ton">${esc(it.a)}</span>`)}</div><div class="chips2"><span class="chip2">${esc(r.n)}</span></div>`;
      return `<div class="sol">${it.syl.map((s, i) => i === it.ton ? `<span class="ton">${esc(s)}</span>` : esc(s)).join('<span class="dot">·</span>')}</div>
        <div class="chips2"><span class="chip2">${r.type}</span>${r.n > 1 ? `<span class="chip2">Salta el ${r.ton + 1}.º</span>` : ""}<span class="chip2 ${r.has ? "yes" : "no"}">${r.has ? "✔ Lleva tilde" : "✘ No lleva tilde"}</span></div><div class="rule">${r.r}</div>`;
    }
    if (q.t === "intrusa") return `<div class="rule">${esc(t("oddWhyT", { w: q.o[q.a], ty: (QG.TLABEL[q.ty[q.a]] || "").toLowerCase(), m: (QG.TLABEL[q.model] || "").toLowerCase() }))}</div>`;
    if (q.t === "odd") return `<div class="rule">${esc(t("oddWhy", { w: q.o[q.a], b: q.bn[1], a: q.bn[0] }))}</div>`;
    let h = "";
    if (k === "ch") h = `<div class="sol good">${esc(q.o[q.a])}</div>`;
    else if (k === "tf") h = `<div class="sol">${q.a === 0 ? "✔ " + esc(t("tfTrue")) : "✘ " + esc(t("tfFalse")) + " · " + esc(t("rightIs")) + " <b>" + esc(q.cr) + "</b>"}</div>`;
    else if (k === "wr") h = `<div class="sol good">${esc(q.a)}</div>${(q.al || []).length ? `<div class="rule">${esc(t("alsoValid"))}: ${q.al.map(esc).join(" · ")}</div>` : ""}`;
    else if (k === "mt") h = `<div class="mtsol">${q.pr.map(p => `<span>${p.l.im ? imgTag(p.l.im, "tiny") : esc(p.l.tx)} → <b>${esc(p.r)}</b></span>`).join("")}</div>`;
    if (q.x) h += `<div class="rule">💡 ${esc(q.x)}</div>`;
    return h;
  }
  /* veredicto (acierto / fallo) + solución */
  function verdictHTML(q, ok, given, pts, extra, nosol) {
    const slip = q.t === "vq" ? vqSlip(q, given) : QG.accentSlip(q, given);          // b5: también en un acierto (tildes que no cuentan)
    const aslip = !ok && (q.t === "vq" ? VQ.corregir(q.I, given, { tc: TC }).aviso === "articulo" : !!(QG.artSlip && QG.artSlip(q, given)));     // b5: artículo equivocado
    return `<div class="verdict ${ok ? "ok" : "bad"}">${ok ? "✔ " + esc(t("right")) + (pts ? " +" + pts : "") : "✘ " + esc(t("wrong")) + (pts < 0 ? " " + pts : "")}
      <small>${ok ? (extra || "") : esc(t("youPut")) + ": <b><s>" + esc(gText(q, given)) + "</s></b>"}${slip ? " · ⚠ " + esc(t("accentSlip")) : ""}${aslip ? " · ⚠ " + esc(t("b5ArtSlip")) : ""}</small></div>${nosol ? "" : solutionHTML(q)}`;
  }
  /* v0.46 · LA RESPUESTA, en todos los juegos (js/secuencia.js): los colores en la pregunta, la franja arriba y, debajo, solo lo que los colores no dicen.
     o = {q, st, given, ok, box, fb, sol: enseñar la correcta, tarde: se acabó el tiempo, tit, extra (HTML de la franja), bajo (HTML debajo), expl: también la explicación al acertar, id, toca, queda, max} → Promise: true = seguir; false = la han cortado */
  const tieneExpl = q => !!(q.x || (q.t === "vq" && q.I && (q.I.expl || q.I.expl_et || q.I.expl_en || q.I.expl_ru)));
  const enOps = q => q.t === "vq" ? !!(q.I && ((q.I.opts || []).length || q.I.tipo === "vf")) : KIND(q) === "tf" || (KIND(q) === "ch" && !["tipo", "intrusa", "odd"].includes(q.t));
  const solBajo = q => !enOps(q) || (KIND(q) === "tf" && q.a !== 0) ? solutionHTML(q) : q.t === "vq" ? (window.VQ && VQ.explHTML ? VQ.explHTML(q.I, "rule", "💡") : "") : q.x ? `<div class="rule">💡 ${esc(q.x)}</div>` : "";
  function muestraResp(o) {
    const { q, given } = o, ok = !!o.ok, sol = o.sol !== false, box = o.box || $("qBox"), fb = o.fb || $("qFeedback"), conP = !ok && !o.tarde && soloPista(q, given, o.st), puso = !conP && !ok && !o.tarde && given !== undefined && given !== null && !enOps(q);
    const slip = given != null && (q.t === "vq" ? vqSlip(q, given) : QG.accentSlip(q, given)), aslip = !ok && given != null && (q.t === "vq" ? VQ.corregir(q.I, given, { tc: TC }).aviso === "articulo" : !!(QG.artSlip && QG.artSlip(q, given)));
    renderQ(box, q, o.st, { interactive: false, reveal: ok || sol }); const h = (ok ? (KIND(q) === "wr" || (q.t === "vq" && !enOps(q)) ? `<div class="sol good">${esc(rText(q))}</div>` : "") + (o.expl && tieneExpl(q) ? (q.t === "vq" ? VQ.explHTML(q.I, "rule", "💡") : `<div class="rule">💡 ${esc(q.x)}</div>`) : "") : sol ? solBajo(q) : "") + (o.bajo || ""); fb.innerHTML = h; fb.className = h ? "on" : "";
    const sub = [o.extra || "", conP ? esc(t("auPista2")) : "", puso ? `${esc(t("youPut"))}: <s>${esc(gText(q, given))}</s>` : "", slip ? "⚠ " + esc(t("accentSlip")) : "", aslip ? "⚠ " + esc(t("b5ArtSlip")) : ""].filter(Boolean).join(" · ");
    return SEQ.respuesta({ caja: box, ok, pista: conP, tit: o.tit || (o.tarde ? t("timeUp") : t(ok ? "right" : conP ? "auPista" : "wrong")), sub, id: o.id, toca: o.toca, queda: o.queda, max: o.max || (ok && slip ? 2500 : 0), lee: tieneExpl(q) && (ok ? !!o.expl : sol) && o.toca !== false, pausa: () => !!(window.SUG && SUG.abierta()) });
  }
  /* 14D · «Mostrar si acierta»: all = ✔/✘ y solución (como siempre) · ok = solo ✔/✘ · none = «respuesta guardada» (los puntos, al final) */
  const showOf = g => (g && g.show) || "all";
  const sentHTML = () => `<div class="verdict wait">📨 ${esc(t("jgSaved"))}<small>${esc(t("jgSavedH"))}</small></div>`;

  /* ===================== Pantallas propias (se añaden al cargar) ===================== */
  const host = document.createElement("section"); host.className = "screen"; host.id = "sHost";
  host.innerHTML = `<div class="gtop"><button class="btn small" id="hBack">← ${esc(t("backPanel"))}</button><span class="sp"></span><span id="hInfo" class="muted"></span>
    <span id="hTools"></span><button class="btn small" id="hSnd"></button></div><div id="hBody"></div>`;
  const play = document.createElement("section"); play.className = "screen"; play.id = "sPlay";
  play.innerHTML = `<div id="pTop"></div><div id="pBody"></div>`;
  const board = document.createElement("section"); board.className = "screen"; board.id = "sBoard";
  document.body.append(host, play, board);
  ["gChest", "gFlash", "gCount"].forEach(id => { const d = document.createElement("div"); d.id = id; document.body.append(d); });
  const sndLabel = () => SND.on ? "🔊" : "🔇";
  const toggleSnd = () => { SND.on = !SND.on; LSset("vdmSnd", SND.on); $("hSnd").textContent = sndLabel(); };
  $("hSnd").onclick = toggleSnd;
  /* 14D · ⋯ de cada alumno en la sala de espera y en los rankings (js/mando.js) */
  $("hBody").addEventListener("click", e => { const b = e.target.closest("[data-pm]"); if (b && MANDO) { e.stopPropagation(); e.preventDefault(); MANDO.playerMenu(b, b.dataset.pm); } }, true);
  $("hBack").onclick = () => { closeChest(); if (H.mode === "setup" && SU && SU._steps) return suBack(); V.backToDash(); };

  /* ===================== CONFIGURAR UNA PARTIDA (profesor) ===================== */
  const DEF = { game: "classic", mod: "ffa", banks: [], types: window.FORMAS ? FORMAS.porDefecto(f => !!QG.TYPES[f]) : ["ipick", "etes", "qpick", "tf"],  /* b5: grupos por defecto */  cats: { aguda: true, llana: true, esdrujula: true, especial: false },
    rit: "dir", n: 15, timer: 20, tmode: "card", min: 3, speed: true, combo: true, troll: false, sfx: true, voice: false, nTeams: 2,
    ord: "rand", nAll: false, show: "all", late: true, pistas: true, tc: false,      // b5: tc = «Las tildes cuentan» · 14D: orden, «todas», mostrar si acierta, unirse tarde, pistas
    dtm: "nivel",                                                                    // 14D·b2: tiempo en Tenis y Flota (nivel = el del nivel, con mínimo por tamaño · q = el de cada pregunta)
    boss: { emo: "👹", name: "", diff: "med", ctrl: "cpu" }, duel: { n: 7, timer: 20 }, ko: { type: "A", fanTroll: true, fanInt: "med" }, tn: { f: "g1", bot: "med", mode: "pairs", xm: "auto", xb: [], lim: 5, l5: 1 }, fl: { size: 8, bot: "med", mode: "pairs", rep: false, pw: true, nt: false, auto: false, lim: 4, limD: 0 }, ar: { fut: 5, mode: "pairs", bot: "med", ig: false, rob: true, lim: 4 }, league: "", title: "" };
  const clone = o => JSON.parse(JSON.stringify(o));
  let SU = null, SUact = null;                     // configuración en pantalla · actividad de la biblioteca que se está editando
  const CARDS = {};                                // fichas de los bancos (se cargan al marcarlos)
  async function loadCards(id) {
    if (CARDS[id]) return CARDS[id];
    const raw = await B.get(TP("cards/" + id)) || {};
    CARDS[id] = vals(raw).sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0)).map(c => { const x = { ...c }; if (x.type !== "q" && !x.img && !x.imgM) { const im = V.autoImg(x.es); if (im) x.img = im; } if (x.img && !V.hasImg(x.img)) delete x.img; return x; });
    return CARDS[id];
  }

  /* 14D · todas las preguntas de un set en el modelo único (con su id), para el motor común (js/motor.js) y las fichas de los juegos.
     Con el formato v0.33 (↩ Deshacer) se leen las fichas antiguas. */
  const SETQ = {};
  async function loadSetQ(id) {
    if (SETQ[id]) return SETQ[id];
    let L = [];
    try {
      if (!V.v14 || V.v14()) { const raw = await B.get(TP("setq/" + id)); L = ents(raw).filter(([, q]) => q).map(([qid, q]) => Object.assign(QM.normalizar(q), { id: qid })); }
      else { const raw = await B.get(TP("cards/" + id)); L = ents(raw).filter(([, c]) => c).map(([cid, c]) => Object.assign(QM.deLegacy(c), { id: cid })); }
    } catch (e) { console.error(e); }
    return (SETQ[id] = L.sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0)));
  }
  /* b5 (H1/H2): «Falsas de» otro set: las palabras (y sus imágenes) de los sets que nombran las preguntas, para el motor (o.pools) */
  async function poolsFor(ids) {
    const want = new Set(); ids.forEach(id => (SETQ[id] || []).forEach(q => { if (q.falsas_de) want.add(q.falsas_de); }));
    const P = {};
    for (const id of want) { let L = []; try { L = await loadSetQ(id); } catch (e) { console.error(e); } const W = { words: [], imgs: {} };
      L.forEach(q => { const w = q.tipo === "auto" ? (((q.palabra || {}).art ? q.palabra.art + " " : "") + ((q.palabra || {}).es || "")).trim() : ((q.correcta || [])[0] || "");
        if (!w) return; W.words.push(w); const im = (q.media && q.media.img) || (q.tipo === "auto" && !(q.media && q.media.imgM) ? V.autoImg((q.palabra || {}).es || "") : "") || ((q.imgc || [])[0] || ""); if (im) W.imgs[w] = im; });
      P[id] = W; }
    return P;
  }
  const setsFor = ids => ids.filter(id => V.banks()[id]).map(id => { const b = V.banks()[id]; return { id, name: b.name, tiempo: b.tiempo, grupos: b.grupos || [], idioma: b.idioma || (V.sets && (V.sets()[id] || {}).idioma) || "", qs: SETQ[id] || [] }; });
  /* 14D·b2 (riesgo 17): si no se pueden guardar los últimos ajustes, la partida sigue y sale un aviso discreto; se vuelve a intentar en la
     siguiente partida (se guardan los de esa). En memoria se quedan igual (LAST), para que esta sesión los recuerde */
  function saveLast(k, cfg) {
    LAST[k] = cfg;
    Promise.resolve(B.set(TP("prefs/last/" + k), cfg)).catch(e => { console.warn(e); gtoast("⚠ " + esc(t("jgLastFail"))); });
  }
  /* 14D · últimos ajustes de cada juego (teachers/{t}/prefs/last/{juego}); sustituyen a «Mis predeterminados» de las partidas */
  let LAST = {};
  const LAST_DROP = ["banks", "title", "league", "xb"];
  const lastOut = c => { const o = clone(c); LAST_DROP.forEach(k => delete o[k]); Object.keys(o).forEach(k => { if (k[0] === "_") delete o[k]; }); if (o.tn) delete o.tn.xb; return o; };
  function gameDefaults(k) {
    const o = clone(DEF); o.game = GAMES[k] ? k : "classic";
    if (["classic", "ruleta", "pick"].includes(o.game)) o.troll = true;                 // b7: 🌀 Interferencias, por defecto sí (§2.48)
    if (!GAMES[o.game].mods.includes(o.mod)) o.mod = GAMES[o.game].mods[0];
    if (GAMES[o.game].rits) o.rit = GAMES[o.game].rits[0]; if (o.game === "mercado") o.min = 8; else if (GAMES[o.game].jg) o.min = 4; else if (o.rit === "time" && GAMES[o.game].ar) o.min = 6; if (o.game === "atletismo") o.n = 12;
    return o;
  }
  function fixNested(c) { if (c.tn && c.tn.lim === 4 && !c.tn.l5) c.tn.lim = 5;      /* v0.46: los 4 minutos de serie del tenis pasan a 5, también en lo guardado */ ["boss", "duel", "ko", "tn", "fl", "ar", "cats"].forEach(k => { c[k] = Object.assign(clone(DEF[k]), c[k] || {}); }); c.types = limpiaT(c.types); return sinDuelo(c); }
  /* v0.46: 🏀 ya no es un partido 1 contra 1: lo guardado antes (últimos ajustes, 💾 Guardadas, «Repetir») se abre con el juego nuevo */
  function sinDuelo(c) { if (GAMES[c.game] && GAMES[c.game].jg && (c.rit !== "time" || !GAMES[c.game].mods.includes(c.mod))) Object.assign(c, { mod: "ffa", rit: "time", min: 4, league: "" }); return c; }
  /* v0.45-b2.2: á Tildes ya no está en ningún juego; lo guardado antes (últimos ajustes, 💾 Guardadas, «Repetir») se abre sin ellas */
  function limpiaT(L) { return window.FORMAS ? FORMAS.limpia(L, f => !!QG.TYPES[f]) : L || []; }
  /* aplica los últimos ajustes del juego k (o sus predeterminados) sin tocar los sets ni el nombre */
  function applyLast(k) {
    const keep = { banks: SU.banks, title: SU.title }, pdef = k === "classic" && window.PREFS ? PREFS.def("game") : null;
    const L = LAST[k] || (pdef && (!pdef.game || pdef.game === "classic") ? pdef : null);
    const base = gameDefaults(k);
    const steps = { _steps: SU._steps, _step: SU._step, _adv: SU._adv, _bq: SU._bq };
    SU = fixNested(Object.assign(base, L ? clone(L) : {}, keep, { game: base.game }, steps));
    if (!GAMES[SU.game].mods.includes(SU.mod)) SU.mod = GAMES[SU.game].mods[0];
    if (!(SU.timer > 0)) SU.timer = 20;
  }
  function resetDefaults() { const keep = { banks: SU.banks, title: SU.title, _steps: SU._steps, _step: SU._step, _adv: SU._adv }; SU = fixNested(Object.assign(gameDefaults(SU.game), keep)); renderSetup(); toast("↺ " + t("jgResetDone")); }

  const selBanks = () => (SU.banks || []).filter(id => V.banks()[id]);
  function suCtx() { return QG.context(selBanks().map(id => ({ id, name: V.banks()[id].name, cards: CARDS[id] || [] })), SU.cats); }
  const needsRit = m => ["ffa", "teams", "boss", "league"].includes(m);
  /* Fase 4: juegos ≠ modalidades. Cada juego declara sus modalidades y (si quiere) los tipos de pregunta que admite */
  const GAMES = { classic: { ico: "🎯", mods: MODS }, ruleta: { ico: "🎡", mods: ["ffa", "teams", "boss", "league"], wheel: true }, pick: { ico: "🎁", mods: ["ffa", "teams", "league"], pick: true, noHw: true }, tenis: { ico: "🎾", mods: ["duel", "ko", "league"] }, flota: { ico: "🚢", mods: ["duel", "ko", "league"] },
    futbol: { ico: "⚽", mods: ["duel", "ko", "league"], ar: 1 }, basket: { ico: "🏀", mods: ["ffa"], rits: ["time"], ar: 1, jg: 1 }, gol: { ico: "⚽", mods: ["ffa"], rits: ["time"], ar: 1, jg: 1 }, atletismo: { ico: "🏃", mods: ["ffa", "teams", "league"], rits: ["race"], ar: 1 },      // Fase 19 (js/juegos.js, a demanda)
    invasion: { ico: "🛸", mods: ["boss"], rits: ["time", "dir"], ar: 1 }, zombies: { ico: "🧟", mods: ["boss"], rits: ["time", "dir"], ar: 1 }, mercado: { ico: "📰", mods: ["ffa", "league"], rits: ["time"], ar: 1, cuenta: 1 } };   // Flota (Fase 9): igual que el Tenis   // Tenis: Partido, Eliminatorias y Liga (8A/8B) y deberes contra la máquina (8C)
  const RDK = { futbol: "fut" }, isAR = g => !!(g && GAMES[g.gm] && GAMES[g.gm].ar), AR2 = g => isAR(g) && !RDK[g.gm], JG = g => !!(g && GAMES[g.gm] && GAMES[g.gm].jg);      // Fase 19: partidos por rondas (los dos contestan a la vez) y los que van sobre Classic
  const MG = k => k === "tenis" || k === "flota" || !!RDK[k];          // juegos de partido 1 contra 1 con árbitro (Tenis 8A, Flota 9)
  const gameOf = c => GAMES[(c && c.game) || "classic"] ? (c && c.game) || "classic" : "classic";
  const gTitle = g => g.title || (g.gm && GAMES[g.gm] ? gameName(g.gm) + " · " : "") + modName(g.mod);
  const gameName = k => GAMES[k] ? GAMES[k].ico + " " + t("eng_" + k) : "";
  const PRESET = {
    classic: { game: "classic" },
    ruleta: { game: "ruleta", mod: "ffa", rit: "dir", title: "🎡 " + "Ruleta" },
    tenis: { game: "tenis", mod: "duel" }, flota: { game: "flota", mod: "duel" }, futbol: { game: "futbol", mod: "duel" }, basket: { game: "basket", mod: "ffa" }, gol: { game: "gol", mod: "ffa" }, atletismo: { game: "atletismo", mod: "ffa" }, invasion: { game: "invasion", mod: "boss" }, zombies: { game: "zombies", mod: "boss" }, mercado: { game: "mercado", mod: "ffa" }, ffa: { mod: "ffa" }, teams: { mod: "teams" }, boss: { mod: "boss", rit: "dir" }, duel: { mod: "duel" }, ko: { mod: "ko" }, league: { mod: "league" }
  };
  /* Abrir la configuración (6B): asistente Banco → Juego → Ajustes, con ← Atrás en cada paso.
     preset = juego elegido en la carpeta «Juegos» · cfg = actividad guardada o repetir · opts.from = "bank" (el banco ya está elegido) */
  async function openSetup(preset, cfg, actId, opts) {
    opts = opts || {};
    /* 14D: con una partida guardada o «repetir», sus ajustes; si no, los últimos de ese juego (prefs/last) o sus predeterminados */
    const lsLast = LSget("vdmGameCfg", null) || {};
    if (cfg) {
      SU = fixNested(Object.assign(clone(DEF), clone(cfg)));
      if (!cfg.tmode) SU.tmode = cfg.rit === "dir" && cfg.timer > 0 ? "fixed" : (cfg.rit === "dir" && cfg.timer === 0 ? "none" : "card");   // configuraciones anteriores a la 7B
    } else {
      SU = clone(DEF); SU.banks = lsLast.banks || []; SU.title = "";
      const pg = preset && PRESET[preset] && PRESET[preset].game;
      applyLast(pg || (GAMES[lsLast.game] ? lsLast.game : "classic"));
      if (preset && PRESET[preset] && !pg) Object.assign(SU, clone(PRESET[preset]));          // atajos de modalidad (jefe, liga…)
      if (preset === "ruleta") { const tb = Object.entries(V.banks()).filter(([, b]) => /tilde|ruleta/i.test(b.name + " " + V.catName(b.cat))).map(([id]) => id); if (tb.length && !SU.banks.length) SU.banks = tb; }
    }
    if (!(SU.timer > 0)) SU.timer = 20;
    SU.game = gameOf(SU); SUact = actId || null; H.mode = "setup";
    if (!GAMES[SU.game].mods.includes(SU.mod)) SU.mod = GAMES[SU.game].mods[0];
    if (!cfg) SU.title = "";
    SU.banks = selBanks();
    /* pasos: con actividad guardada o «repetir» solo Ajustes; con un banco ya elegido, Juego → Ajustes; desde ➕, Banco → Juego → Ajustes */
    const fresh = !cfg && !actId && opts.from !== "bank";
    if (fresh && !preset) SU.banks = [];
    SU._steps = cfg || actId ? ["set"] : opts.from === "bank" ? (preset ? ["set"] : ["game", "set"]) : preset ? ["banks", "set"] : ["banks", "game", "set"];
    if (cfg && !SU.banks.length) SU._steps = ["banks", "set"];
    if (opts.from === "nueva" && cfg && SU.banks.length) SU._steps = ["banks", "game", "set"];      // v0.45: «Nueva partida» en los resultados: elegir otro juego (o, con ← Atrás, otro set) sin sacar a nadie de la sala
    SU._step = SU._steps[0]; SU._adv = false;
    show("sHost"); $("hSnd").textContent = sndLabel(); $("hInfo").textContent = "";
    $("hBody").innerHTML = `<p class="muted">${esc(t("loading"))}</p>`;
    await Promise.all(SU.banks.map(loadCards)); await Promise.all(SU.banks.map(loadSetQ));
    renderSetup(); if (opts.from === "nueva" && SU._steps.length > 1 && SU.banks.length) { try { V.navReplace(); } catch (e) {} suGo("game"); }
  }
  const stepIdx = () => (SU._steps || []).indexOf(SU._step);
  function suGo(step) {                            // avanzar: añade una entrada al historial para que el «atrás» del navegador funcione
    readSetupInputs(); SU._step = step; try { V.navPush({ su: step }); } catch (e) {}
    renderSetup(); window.scrollTo(0, 0);
  }
  function suBack() {                              // ← Atrás: un paso; en el primero, al panel
    readSetupInputs();
    if (stepIdx() <= 0) return V.backToDash();
    const was = SU._step; try { history.back(); } catch (e) {}
    setTimeout(() => { if (SU && H.mode === "setup" && SU._step === was) { SU._step = SU._steps[stepIdx() - 1]; renderSetup(); } }, 200);
  }
  /* «Atrás»/«Adelante» del navegador mientras se configura: devuelve true si lo ha gestionado */
  function setupPop(st) {
    if (!SU || !SU._steps || H.mode !== "setup") return false;
    const want = (st && st.su) || SU._steps[0];
    if (want === SU._step || !SU._steps.includes(want)) return false;
    readSetupInputs(); SU._step = want; renderSetup(); window.scrollTo(0, 0); return true;
  }
  function stepHead(titleKey) {
    const bk = $("hBack"); if (bk) bk.textContent = "← " + t(stepIdx() > 0 ? "backStep" : "backPanel");
    const n = SU._steps.length, i = stepIdx();
    return `<div class="wzhead"><div class="wzdots">${SU._steps.map((s, k) => `<span class="${k === i ? "on" : k < i ? "done" : ""}"></span>`).join("")}</div><h2 style="margin:0">${esc(t(titleKey))}</h2>${n > 1 ? `<span class="muted" style="font-size:var(--t14)">${i + 1}/${n}</span>` : ""}</div>`;
  }
  /* ---- tipo de respuesta: atajo sobre las formas del 🎲 ---- */
  const kindOfT = ty => (QG.TYPES[ty] || {}).k;
  const isTG = ty => (QG.TYPES[ty] || {}).g === "t" && kindOfT(ty) !== "vo";         // tipos de tildes (sin los orales)
  function usableTypes() { const ctx = suCtx(); return QG.ORDER.filter(ty => QG.usable(ty, ctx)); }
  /* v0.39-b5 (fase14-b6.md §2): las casillas son los 6 grupos del catálogo común (js/formas.js), los mismos del desplegable del editor:
     👆 Elegir · ⌨ Escribir · 🔀 Ordenar y relacionar · 👂 Escuchar · 🗣 Hablar · á Tildes. Un grupo está marcado si tiene alguna forma marcada;
     tocarlo marca o quita todas sus formas (las que tengan preguntas). Las formas sueltas, en «Avanzadas» (agrupadas igual). */
  const GRPS = () => window.FORMAS ? FORMAS.GRUPOS : [];
  const formasG = id => (FORMAS.G(id) || { formas: [] }).formas.filter(f => QG.TYPES[f]);
  function ansState() { const st = {}; GRPS().forEach(g => { st[g.id] = SU.types.some(x => formasG(g.id).includes(x)); }); return st; }
  function setAns(gid, on) {
    const all = usableTypes(), mine = formasG(gid);
    const list = on ? [...new Set([...SU.types, ...mine.filter(f => all.includes(f))])] : SU.types.filter(x => !mine.includes(x));
    if (!list.filter(x => all.includes(x)).length) { const e = $("suErr"); if (e) e.textContent = t("amNone"); return; }
    if (on && !mine.some(f => all.includes(f))) { const e = $("suErr"); if (e) e.textContent = t("amNone"); return; }
    SU.types = list; renderSetup();
  }
  /* Tenis y Fleet Hunter, la primera vez: los grupos por defecto sin las de voz (en un duelo no valen) */
  const duelDefTypes = () => { const u = usableTypes(), d = window.FORMAS ? FORMAS.porDefecto(f => !!QG.TYPES[f]) : u; return u.filter(ty => d.includes(ty) && kindOfT(ty) !== "vo" && !isTG(ty)); };
  const ansButtons = AS => `<div class="seg2 amgrid" role="group" aria-label="${esc(t("ansMode"))}">${GRPS().map(g =>
    `<button class="tgl big${AS[g.id] ? " on" : ""}" data-am="${g.id}" aria-pressed="${!!AS[g.id]}">${g.ico} ${esc(t("b5G_" + g.id))}<small>${esc(t("b5Gh_" + g.id))}</small></button>`).join("")}</div>`;
  /* chips de las formas sueltas, agrupadas como las casillas (Avanzadas, deberes y Pizarra) */
  const formChipsHTML = (typeChip, filtro) => GRPS().map(g => { const L = formasG(g.id).filter(f => !filtro || filtro(f));
    return L.length ? `<div class="tgroup"><div class="tgh">${g.ico} ${esc(t("b5G_" + g.id))}</div>${L.map(typeChip).join("")}</div>` : ""; }).join("");
  /* ---- pantallas ---- */
  function renderSetup() {
    const s = SU._step || "set";
    if (s === "banks") return renderStepBanks();
    if (s === "game") return renderStepGame();
    renderStepSet();
  }
  function bankPicker(q) {
    const banks = Object.entries(V.banks()).map(([id, b]) => ({ id, ...b })).sort((a, b) => ORD.cmp(a.name || "", b.name || ""));
    const rows = banks.filter(b => !q || norm(b.name).includes(norm(q)));
    return `<div class="bpick">${rows.map(b => `<label class="bp${SU.banks.includes(b.id) ? " on" : ""}"><input type="checkbox" data-bank="${b.id}" ${SU.banks.includes(b.id) ? "checked" : ""}>
        <span><b>${esc(b.name)}</b><small>${esc(V.bankPath ? V.bankPath(b) : V.catName(b.cat))} · ${esc(V.cuentaSet(b))}</small></span></label>`).join("") || `<p class="muted">${esc(t("setupNoBanks"))}</p>`}</div>`;
  }
  function bindBankPick(after) {
    const el = $("hBody");
    el.querySelectorAll("[data-bank]").forEach(b => b.onchange = async () => { readSetupInputs(); const id = b.dataset.bank;
      SU.banks = b.checked ? [...new Set([...SU.banks, id])] : SU.banks.filter(x => x !== id); if (b.checked) { await loadCards(id); await loadSetQ(id); } after(); });
    const bq = $("suBq"); if (bq) bq.oninput = () => { SU._bq = bq.value; const pos = bq.selectionStart; after(); const n = $("suBq"); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
  }
  /* Paso 1 · Banco(s) (solo al empezar desde ➕ o desde la carpeta «Juegos») */
  function renderStepBanks() {
    const bq = (SU._bq || "").trim(), n = selBanks().length, next = SU._steps[stepIdx() + 1];
    $("hBody").innerHTML = `<div class="card">${stepHead("wzBanksTitle")}
      <p class="muted" style="margin:6px 0">${esc(t("setupBanksHelp"))}</p>
      <input class="field" id="suBq" type="search" aria-label="${esc(t("searchPh"))}" placeholder="${esc(t("searchPh"))}" value="${esc(bq)}" style="width:100%;max-width:360px">
      ${bankPicker(bq)}
      <p class="msg bad" id="suErr"></p>
      <div class="row"><span class="muted">${esc(t("wzBanksSel", { n }))}</span><span class="sp"></span><button class="btn acc" id="wzNext" style="font-size:var(--t18)" ${n ? "" : "disabled"}>${esc(t("wzNext"))} →</button></div></div>`;
    bindBankPick(renderStepBanks);
    $("wzNext").onclick = () => { if (!selBanks().length) { $("suErr").textContent = t("errNoBank"); return; } suGo(next); };
  }
  /* Paso 2 · Elegir juego (14D): fichas con dificultad, tiempo ideal, jugadores, modalidades y QUÉ TIPOS DEL SET USA;
     fila «Sin móviles»: 🖥 Pizarra (abre su configuración, sin sala). */
  const GMETA = { classic: { d: 2, time: "5–15", pl: "1–40" }, ruleta: { d: 2, time: "10–20", pl: "1–40" }, pick: { d: 2, time: "10–20", pl: "2–40" }, tenis: { d: 3, time: "3–20", pl: "2–40" }, flota: { d: 2, time: "5–20", pl: "1–40" }, futbol: { d: 2, time: "3–10", pl: "2–40" }, basket: { d: 1, time: "4–6", pl: "2–40" }, gol: { d: 1, time: "4–6", pl: "2–40" }, atletismo: { d: 1, time: "4–10", pl: "2–40" }, invasion: { d: 2, time: "5–10", pl: "1–40" }, zombies: { d: 2, time: "5–10", pl: "1–40" }, mercado: { d: 3, time: "6–12", pl: "1–40" }, board: { d: 1, time: "5–20", pl: "👥" } };
  const dots = n => "●".repeat(n) + "○".repeat(3 - n);
  const tipoName = tipo => V.qName ? V.qName(tipo) : (window.QM && QM.ICO[tipo] ? QM.ICO[tipo] + " " : "") + tipo;
  /* lo que no se usa: con 1–2 tipos, «3 de 🗣 Di en voz alta no se usan»; con más, «8 preguntas no se usan: ✅ 🧩 🔀…» (los nombres, al pasar el ratón) */
  /* 14D·b2: con el motivo («: en un duelo no vale», «: incompletas»); con más de 2 tipos, los motivos van al pasar el ratón */
  const whyTxt = w => w ? t("jgWhy_" + w) : "";
  function skipText(salta, por) {
    const sk = ents(salta); if (!sk.length) return "";
    if (sk.length <= 2) return sk.map(([tipo, n]) => t(n === 1 ? "jgSkip1" : "jgSkip", { n, tipo: tipoName(tipo) }) + (por && por[tipo] ? ": " + whyTxt(por[tipo]) : "")).join(" · ");
    return t("jgSkipN", { n: sk.reduce((a, x) => a + x[1], 0), ico: sk.map(([tipo]) => (window.QM && QM.ICO[tipo]) || tipo).join(" ") });
  }
  /* b6 (G1): aviso cuando el nº de preguntas obliga a repetir palabras */
  function repAviso() {
    if (!window.MOTOR || !MOTOR.items || ["duel", "ko"].includes(SU.mod)) return "";
    let S = 0; try { S = MOTOR.items(setsFor(selBanks()), SU.game); } catch (e) { return ""; } if (!S) return "";
    if (SU.rit === "time") return `<p class="muted" id="suRep" style="font-size:var(--t13);margin:2px 0">🔁 ${esc(t("b6Rep1", { s: S }))}</p>`;
    const n = SU.nAll ? 0 : SU.n; if (!n || n <= S) return "";
    return `<p class="muted" id="suRep" style="font-size:var(--t13);margin:2px 0">🔁 ${esc(t("b6Rep", { s: S, n, r: Math.round(n / S * 10) / 10 }))}</p>`;
  }
  function tiposLine(k) {
    const qs = selBanks().flatMap(id => SETQ[id] || []); if (!qs.length || !window.MOTOR) return "";
    const r = MOTOR.resumen(qs, k), sk = ents(r.salta);
    return sk.length ? `<div class="gtipos warn" title="${esc(sk.map(([tipo, n]) => n + " × " + tipoName(tipo) + (r.por[tipo] ? ": " + whyTxt(r.por[tipo]) : "")).join(" · "))}">⚠ ${esc(skipText(r.salta, r.por))}</div>`
      : `<div class="gtipos">✔ ${esc(t(r.usa === 1 ? "jgUsesAll1" : "jgUsesAll", { n: r.usa }))}</div>`;
  }
  function gameCard(k) {
    const m = GMETA[k] || { d: 2, time: "5–15", pl: "1–40" }, G = GAMES[k];
    return `<button class="gcard${SU.game === k ? " on" : ""}" data-game="${k}"><div class="gico">${G.ico}</div><h3>${esc(t("eng_" + k))}</h3><p>${esc(t(k === "ruleta" ? "jgRuletaH" : "engh_" + k))}</p>
      <div class="gmeta"><span title="${esc(t("gm_diff"))}">🎚 ${dots(m.d)}</span><span title="${esc(t("gm_time"))}">⏱ ${m.time} min</span><span title="${esc(t("gm_players"))}">👥 ${m.pl}</span></div>
      <div class="gmods">${G.mods.map(x => `<span class="chip2">${MOD_ICO[x]} ${esc(t("mod_" + x))}</span>`).join("")}</div>${tiposLine(k)}</button>`;
  }
  function renderStepGame() {
    const chips = selBanks().map(id => `<span class="chip2">${esc(V.banks()[id].name)}</span>`).join(""), mb = GMETA.board;
    $("hBody").innerHTML = `<div class="card">${stepHead("wzGameTitle")}
      <div class="row" style="margin:4px 0">${chips ? `<span class="muted">${esc(t("jgSetsLbl"))}:</span>${chips}` : ""}</div>
      <div class="gcards">${Object.keys(GAMES).filter(k => !GAMES[k].ar).map(gameCard).join("")}</div>
      <h3 class="gsec">🏟 ${esc(t("arSec"))}</h3><div class="gcards">${Object.keys(GAMES).filter(k => GAMES[k].ar).map(gameCard).join("")}</div>
      <h3 class="gsec">📵 ${esc(t("jgNoPhones"))}</h3>
      <div class="gcards"><button class="gcard board" data-board="1"><div class="gico">🖥</div><h3>${esc(t("boardBtn"))}</h3><p>${esc(t("jgBoardH"))}</p>
        <div class="gmeta"><span title="${esc(t("gm_diff"))}">🎚 ${dots(mb.d)}</span><span title="${esc(t("gm_time"))}">⏱ ${mb.time} min</span><span title="${esc(t("gm_players"))}">👥 ${esc(t("jgWholeClass"))}</span></div>
        <div class="gmods"><span class="chip2">👥 ${esc(t("boardTeams"))}</span><span class="chip2">👹 ${esc(t("mod_boss"))}</span><span class="chip2">🎾 ${esc(t("eng_tenis"))}</span></div>${tiposLine("board")}</button></div>
      <div id="tplRowBox"></div><div id="clRowBox"></div>
      <p class="msg bad" id="suErr"></p></div>`;
    $("hBody").querySelectorAll("[data-game]").forEach(b => b.onclick = () => { pickGame(b.dataset.game); suGo("set"); });
    $("hBody").querySelector("[data-board]").onclick = () => { LSset("vdmGameCfg", Object.assign({}, LSget("vdmGameCfg", {}) || {}, { banks: selBanks() })); openBoard(); };
    /* 3A (E3): fila «🧩 Plantillas» con las que se pueden jugar con lo que tiene el set (en memoria, sin guardar nada) */
    if (window.PLTS && window.LEERSET && window.VDExCore) { SU._tplSt = SU._tplSt || { pal: "", par: null };
      PLTS.section($("tplRowBox"), () => { const ids = selBanks(), bk = V.banks(), grupos = []; ids.forEach(id => ((bk[id] || {}).grupos || []).forEach(g => { if (!grupos.includes(g)) grupos.push(g); }));
        return { src: { qs: ids.flatMap(id => SETQ[id] || []), grupos }, titulo: ids.length === 1 ? ((bk[ids[0]] || {}).name || "") : "", idioma: ((V.sets && V.sets()[ids[0]]) || {}).idioma || "" }; }, { state: SU._tplSt, id: "tplG" }); }
    /* 14F (P1): fila «🧲 Actividades de clase» (en memoria, sin guardar nada) */
    if (window.CL && window.LEERSET && window.TABLERO) { SU._clSt = SU._clSt || { pal: "", par: null };
      CL.section($("clRowBox"), () => { const ids = selBanks(), bk = V.banks(), grupos = []; ids.forEach(id => ((bk[id] || {}).grupos || []).forEach(g => { if (!grupos.includes(g)) grupos.push(g); }));
        return { src: { qs: ids.flatMap(id => SETQ[id] || []), grupos }, titulo: ids.length === 1 ? ((bk[ids[0]] || {}).name || "") : "", idioma: ((V.sets && V.sets()[ids[0]]) || {}).idioma || "",
          portada: ids.length === 1 ? ((V.sets && V.sets()[ids[0]]) || {}).portada || "" : "" }; }, { state: SU._clSt }); }          // 14F-2: la portada = la imagen del 🖼 Puzle
  }
  /* elegir juego: sus últimos ajustes (o sus predeterminados); el Tenis y la Flota, «Mezcla» la primera vez */
  function pickGame(k) {
    applyLast(k);
    if (!LAST[k] && MG(k)) { const l = duelDefTypes(); if (l.length) SU.types = l; }
  }
  /* 14D · pie de Ajustes: ↺ Volver a los predeterminados · 🍳 recetas de serie y propias (sustituye a ⭐ «Mis predeterminados» en las partidas) */
  const footBar = () => `<div class="pfbar jgfoot"><button type="button" class="btn small" id="suReset">↺ ${esc(t("jgReset"))}</button>${window.PREFS ? `<label>🍳 <select class="field" id="suRec"><option value="">${esc(t("pfRecPick"))}</option>${PREFS.recipes("game").map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join("")}</select></label>` : ""}
    <span class="muted" style="font-size:var(--t13)">${esc(t(LAST[SU.game] ? "jgLastOn" : "jgLastOff"))}</span></div>`;
  /* Paso 3 · Ajustes (14D): modalidad · cómo termina · orden · tiempo · opciones · 🎲 automáticas (si el set las tiene). Classic y Ruleta. */
  function renderStepSet() {
    if (!window.MOTOR || !MOTOR.usaMotor(SU.game)) return renderStepSetOld();
    if ((GAMES[SU.game].ar || SU.game === "tenis") && !window.ARJ && !SU._arF) { const k = SU.game; $("hBody").innerHTML = `<p class="muted">${esc(t("loading"))}</p>`; V.arcade().catch(e => { console.error(e); if (SU) SU._arF = 1; }).then(() => { if (SU && SU.game === k && H.mode === "setup" && SU._step === "set") renderSetup(); }); return; }
    const ctx = suCtx(), room = V.room(), groups = V.groups(), bq = (SU._bq || "").trim();
    const qs = selBanks().flatMap(id => SETQ[id] || []), nAuto = qs.filter(q => q.tipo === "auto").length;
    const typeChip = ty => { const n = QG.countFor(ty, ctx), on = SU.types.includes(ty); return `<button class="tgl${on ? " on" : ""}${n ? "" : " off"}" data-ty="${ty}" ${n || on ? "" : "disabled"} title="${esc(t("qth_" + ty))}">${esc(qTypeName(ty))}<small>${n === Infinity ? "✓" : n}</small></button>`; };
    const grp = (g, title) => { const L = QG.ORDER.filter(x => QG.TYPES[x].g === g); return L.length ? `<div class="tgroup"><div class="tgh">${esc(t(title))}</div>${L.map(typeChip).join("")}</div>` : ""; };
    const AS = ansState(), G = GAMES[SU.game], wheel = !!G.wheel;
    const chips = selBanks().map(id => `<span class="chip2">${esc(V.banks()[id].name)}</span>`).join("");
    const rits = G.rits ? G.rits : SU.mod === "boss" || wheel || G.pick ? ["dir", "time"] : RITS; if (!rits.includes(SU.rit)) SU.rit = rits[0];
    const mg = MG(SU.game);                                                   // 14D·b2: Tenis y Flota con la pantalla común (partido, eliminatorias, liga)
    const showRit = rits.length > 1 && !["duel", "ko"].includes(SU.mod) && !(mg && SU.mod === "league");
    const shows = wheel || mg || G.jg ? ["all", "ok"] : ["all", "ok", "none"]; if (!shows.includes(SU.show)) SU.show = "all";
    const rsm = MOTOR.resumen(qs, SU.game), sk = ents(rsm.salta);
    $("hBody").innerHTML = `<div class="card">${stepHead(SUact ? "setupEditAct" : "wzSetTitle")}
      <div class="row" style="margin:4px 0"><span class="gtag">${esc(gameName(SU.game))}</span>${chips}<span class="muted" style="font-size:var(--t14)">${esc(t("jgNQs", { n: qs.length }))}</span></div>
      <h3>${esc(t("setupMod"))}</h3>
      <div class="seg2">${G.mods.map(m => `<button class="tgl big${SU.mod === m ? " on" : ""}" data-mod="${m}">${esc(modName(m))}<small>${esc(t("modh_" + m))}</small></button>`).join("")}</div>
      ${modOptions()}
      ${showRit ? `<h3>${esc(t("jgEnds"))}</h3><div class="seg2">${rits.map(r => `<button class="tgl big${SU.rit === r ? " on" : ""}" data-rit="${r}">${esc(ritName(r))}<small>${esc(t(r === "race" ? "jgRaceH" : "rith_" + r))}</small></button>`).join("")}</div>` : ""}
      ${mainRules()}
      ${mg ? `<h3>⏱ ${esc(t("jgDuelTm"))}</h3><div class="seg2">${["nivel", "q"].map(x => `<button class="tgl big${(SU.dtm || "nivel") === x ? " on" : ""}" data-dtm="${x}">${esc(t("jgDuelTm_" + x))}<small>${esc(t("jgDuelTmH_" + x))}</small></button>`).join("")}</div>`
        : `<h3>${esc(t("jgOrder"))}</h3>
      <div class="seg2">${["rand", "set"].map(x => `<button class="tgl big${SU.ord === x ? " on" : ""}" data-ord="${x}">${x === "rand" ? "🔀" : "🔢"} ${esc(t("jgOrd_" + x))}<small>${esc(t("jgOrdH_" + x))}</small></button>`).join("")}</div>`}
      <h3>${esc(t("setupExtras"))}</h3>
      ${extraToggles()}
      <div class="row">👁 ${esc(t("jgShow"))}: ${shows.map(x => `<button class="tgl${SU.show === x ? " on" : ""}" data-show="${x}" title="${esc(t("jgShowH_" + x))}">${esc(t("jgShow_" + x))}</button>`).join("")}</div>
      <div class="row">${mg ? "" : `<label><input type="checkbox" id="suLate" ${SU.late !== false ? "checked" : ""}> 🚪 ${esc(t("jgLate"))}</label>`}<label><input type="checkbox" id="suPistas" ${SU.pistas !== false ? "checked" : ""}> 💡 ${esc(t("jgPistas"))}</label><label title="${esc(t("b5TcH"))}"><input type="checkbox" id="suTc" ${SU.tc === true ? "checked" : ""}> á ${esc(t("b5Tc"))}</label></div>
      ${wheel ? `<p class="muted" style="font-size:var(--t14)">🎡 ${esc(t("jgWheelH"))}</p>` : ""}
      ${nAuto ? `<h3>🎲 ${esc(t("jgAutoT", { n: nAuto }))}</h3><p class="muted" style="font-size:var(--t14);margin:2px 0">${esc(t("jgAutoH"))}</p>
      ${ansButtons(AS)}` : ""}
      ${sk.length ? `<p class="msg bad" style="font-size:var(--t14)">⚠ ${esc(skipText(rsm.salta, rsm.por))}</p>` : ""}
      ${room ? `<p class="muted">📡 ${esc(t("setupRoom", { pin: fmtPin(V.roomPin()) }))}${room.group && room.group.name ? " · " + esc(room.group.name) : ""}</p>`
        : `<div class="row"><span>📡 ${esc(t("setupOpenRoom"))}</span><select class="field" id="suGroup" aria-label="${esc(t("setupOpenRoom"))}"><option value="">${esc(t("noGroup"))}</option>${groups.map(g => `<option value="${g.id}"${g.id === LSget("vdmGroup", "") ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select></div>`}
      <button class="advbtn" id="suAdv">${SU._adv ? "▾" : "▸"} ⚙ ${esc(t("advBtn"))}</button>
      ${SU._adv ? `<div class="advbox">
        <div class="row"><span class="muted">${esc(t("setupNamePh"))}:</span><input class="field" id="suTitle" maxlength="60" aria-label="${esc(t("setupNamePh"))}" placeholder="${esc(t("setupNamePh"))}" value="${esc(SU.title || "")}" style="flex:0 1 280px"></div>
        ${commonToggles()}
        ${nAuto ? `<h3>🎲 ${esc(t("setupTypes"))} <span class="muted" style="font-weight:400;font-size:var(--t14)">${esc(t("setupTypesHelp"))}</span></h3>
        ${formChipsHTML(typeChip, f => QG.TYPES[f].g !== "q")}` : ""}
        <h3>${esc(t("setupBanks"))}</h3>
        <input class="field" id="suBq" type="search" aria-label="${esc(t("searchPh"))}" placeholder="${esc(t("searchPh"))}" value="${esc(bq)}" style="width:100%;max-width:360px">
        ${bankPicker(bq)}
        ${SU.game === "tenis" ? xbPicker() : ""}
        <div class="row"><button class="btn" id="suSave">💾 ${esc(t(SUact ? "setupSaveAct" : "setupSaveNew"))}</button></div></div>` : ""}
      ${footBar()}
      <p class="msg bad" id="suErr"></p>
      <div class="row"><span class="sp"></span><button class="btn acc" id="suGo" style="font-size:var(--t18)">▶ ${esc(t("setupCreate"))}</button></div>
    </div>`;
    bindSetup();
  }
  /* Ajustes de siempre: solo para quien no usa el motor común (formato v0.33 tras ↩ Deshacer). Desde el bloque 2, Tenis y Flota usan la pantalla común */
  function renderStepSetOld() {
    const ctx = suCtx(), room = V.room(), groups = V.groups(), bq = (SU._bq || "").trim();
    const typeChip = ty => { const n = QG.countFor(ty, ctx), on = SU.types.includes(ty); return `<button class="tgl${on ? " on" : ""}${n ? "" : " off"}" data-ty="${ty}" ${n || on ? "" : "disabled"} title="${esc(t("qth_" + ty))}">${esc(qTypeName(ty))}<small>${n === Infinity ? "✓" : n}</small></button>`; };
    const grp = (g, title) => { const L = QG.ORDER.filter(x => QG.TYPES[x].g === g);
      return L.length ? `<div class="tgroup"><div class="tgh">${esc(t(title))}</div>${L.map(typeChip).join("")}</div>` : ""; };
    const AS = ansState();
    const chips = selBanks().map(id => `<span class="chip2">${esc(V.banks()[id].name)}</span>`).join("");
    const rits = SU.mod === "boss" ? ["dir", "time"] : RITS; if (!rits.includes(SU.rit)) SU.rit = "dir";
    const showRit = !["duel", "ko"].includes(SU.mod) && !(MG(SU.game) && SU.mod === "league");
    $("hBody").innerHTML = `<div class="card">${stepHead(SUact ? "setupEditAct" : "wzSetTitle")}
      <div class="row" style="margin:4px 0"><span class="gtag">${esc(gameName(SU.game))}</span>${chips}</div>
      <h3>${esc(t("setupMod"))}</h3>
      <div class="seg2">${GAMES[SU.game].mods.map(m => `<button class="tgl big${SU.mod === m ? " on" : ""}" data-mod="${m}">${esc(modName(m))}<small>${esc(t("modh_" + m))}</small></button>`).join("")}</div>
      ${modOptions()}
      <h3>${esc(t("ansMode"))}</h3>
      ${ansButtons(AS)}
      <h3>${esc(t("setupExtras"))}</h3>
      ${extraToggles()}
      <h3>${esc(t("wzHowMany"))}</h3>
      ${mainRules()}
      ${showRit ? `<p class="muted" style="font-size:var(--t13);margin:4px 0">${esc(t("rhythmNow", { r: ritName(SU.rit) }))}</p>` : ""}
      ${room ? `<p class="muted">📡 ${esc(t("setupRoom", { pin: fmtPin(V.roomPin()) }))}${room.group && room.group.name ? " · " + esc(room.group.name) : ""}</p>`
        : `<div class="row"><span>📡 ${esc(t("setupOpenRoom"))}</span><select class="field" id="suGroup" aria-label="${esc(t("setupOpenRoom"))}"><option value="">${esc(t("noGroup"))}</option>${groups.map(g => `<option value="${g.id}"${g.id === LSget("vdmGroup", "") ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select></div>`}
      <button class="advbtn" id="suAdv">${SU._adv ? "▾" : "▸"} ⚙ ${esc(t("advBtn"))}</button>
      ${SU._adv ? `<div class="advbox">
        <div class="row"><span class="muted">${esc(t("setupNamePh"))}:</span><input class="field" id="suTitle" maxlength="60" aria-label="${esc(t("setupNamePh"))}" placeholder="${esc(t("setupNamePh"))}" value="${esc(SU.title || "")}" style="flex:0 1 280px"></div>
        ${showRit ? `<h3>${esc(t("setupRules"))}</h3><div class="seg2">${rits.map(r => `<button class="tgl big${SU.rit === r ? " on" : ""}" data-rit="${r}">${esc(ritName(r))}<small>${esc(t("rith_" + r))}</small></button>`).join("")}</div>` : ""}
        ${commonToggles()}
        <h3>${esc(t("setupTypes"))} <span class="muted" style="font-weight:400;font-size:var(--t14)">${esc(t("setupTypesHelp"))}</span></h3>
        ${formChipsHTML(typeChip)}
        <p class="muted" style="font-size:var(--t13)">${esc(t("setupTypesNote"))}</p>
        <h3>${esc(t("setupBanks"))}</h3>
        <input class="field" id="suBq" type="search" aria-label="${esc(t("searchPh"))}" placeholder="${esc(t("searchPh"))}" value="${esc(bq)}" style="width:100%;max-width:360px">
        ${bankPicker(bq)}
        ${SU.game === "tenis" ? xbPicker() : ""}
        <div class="row"><button class="btn" id="suSave">💾 ${esc(t(SUact ? "setupSaveAct" : "setupSaveNew"))}</button></div></div>` : ""}
      ${footBar()}
      <p class="msg bad" id="suErr"></p>
      <div class="row"><span class="sp"></span><button class="btn acc" id="suGo" style="font-size:var(--t18)">▶ ${esc(t("setupCreate"))}</button></div>
    </div>`;
    bindSetup();
  }
  /* ---------- Tenis (8A): opciones ---------- */
  function tnOptions() {
    const T = SU.tn, m = SU.mod, qsL = selBanks().flatMap(id => SETQ[id] || []), mo = window.MOTOR && MOTOR.usaMotor("tenis");
    const lv = [...new Set([...(mo && !qsL.some(q => q.tipo === "auto") ? [] : SU.types.map(x => TN.DT[x])), ...(mo ? qsL.filter(q => q.tipo !== "auto" && MOTOR.admite("tenis", q.tipo)).map(q => MOTOR.nivelTipo(q.tipo, q.modo)) : [])].filter(Boolean))].sort();
    return `<div class="row">${esc(t("tnFmt"))}: ${TN.FMT_ORDER.map(x => `<button class="tgl big${T.f === x ? " on" : ""}" data-tnf="${x}">${esc(t("tnf_" + x))}<small>${esc(t("tnfh_" + x))}</small></button>`).join("")}</div>
      ${m === "duel" ? `<div class="row">${esc(t("tnOpp"))}: ${["pairs", "bot"].map(x => `<button class="tgl big${T.mode === x ? " on" : ""}" data-tnm="${x}">${esc(t("tnm_" + x))}<small>${esc(t("tnmh_" + x))}</small></button>`).join("")}</div>
      <div class="row">🤖 ${esc(t("tnBot"))}: ${["easy", "med", "hard"].map(x => `<button class="tgl${T.bot === x ? " on" : ""}" data-tnb="${x}">${esc(t("diff_" + x))}</button>`).join("")}</div>` : ""}
      ${m === "ko" ? `<div class="row">⏳ ${esc(t("tnLim"))}: <input class="field num" type="number" id="suTl" min="2" max="10" value="${T.lim || 5}" aria-label="${esc(t("tnLim"))}"> min <span class="muted" style="font-size:var(--t14)">${esc(t("tnLimHelp"))}</span></div>` : ""}
      ${igBox()}${lv.length < 3 ? `<p class="msg bad" style="font-size:var(--t14)">${esc(t("tnLevels", { l: lv.map(x => "D" + x).join(", ") || "—" }))}</p>` : ""}`;
  }
  /* ---------- Flota (Fase 9): opciones ---------- */
  function flOptions() {
    const F = SU.fl, m = SU.mod;
    return `<div class="row">${esc(t("flSize"))}: ${[6, 8, 10].map(x => `<button class="tgl big${+F.size === x ? " on" : ""}" data-fls="${x}">${x}×${x}<small>${esc(t("flSizeH" + x))}</small></button>`).join("")}</div>
      ${m === "duel" ? `<div class="row">${esc(t("tnOpp"))}: ${["pairs", "bot"].map(x => `<button class="tgl big${F.mode === x ? " on" : ""}" data-flm="${x}">${esc(t("tnm_" + x))}<small>${esc(t("tnmh_" + x))}</small></button>`).join("")}</div>
      <div class="row">🤖 ${esc(t("tnBot"))}: ${["easy", "med", "hard"].map(x => `<button class="tgl${F.bot === x ? " on" : ""}" data-flb="${x}">${esc(t("diff_" + x))}</button>`).join("")}</div>` : ""}
      <div class="row"><label><input type="checkbox" id="suFlRep" ${F.rep ? "checked" : ""}> 🔁 ${esc(t("flRep"))}</label><label><input type="checkbox" id="suFlPw" ${F.pw ? "checked" : ""}> ⚡ ${esc(t("flPwOpt"))}</label></div>
      <div class="row"><label><input type="checkbox" id="suFlAuto" ${F.auto ? "checked" : ""}> 🎲 ${esc(t("flAutoOpt"))}</label><label><input type="checkbox" id="suFlNt" ${F.nt ? "checked" : ""}> ↔ ${esc(t("flNtOpt"))}</label></div>
      ${m === "ko" ? `<div class="row">⏳ ${esc(t("tnLim"))}: <input class="field num" type="number" id="suFlTl" min="2" max="10" value="${F.lim || 4}" aria-label="${esc(t("tnLim"))}"> min <span class="muted" style="font-size:var(--t14)">${esc(t("flLimHelp"))}</span></div>` : ""}
      ${m === "duel" ? `<div class="row">⏳ ${esc(t("flLimD"))}: <input class="field num" type="number" id="suFlTd" min="0" max="10" value="${F.limD || 0}" aria-label="${esc(t("flLimD"))}"> min <span class="muted" style="font-size:var(--t14)">${esc(t("flLimDHelp"))}</span></div>` : ""}`;
  }
  /* ---------- Fase 19: Fútbol (partido), y «todos iguales» en todos los juegos nuevos ---------- */
  const igBox = () => `<div class="row"><label title="${esc(t("arIgH"))}"><input type="checkbox" id="suArIg" ${SU.ar.ig ? "checked" : ""}> ⚖ ${esc(t("arIg"))}</label><span class="muted" style="font-size:var(--t14)">${esc(t("arIgH"))}</span></div>`;
  const robBox = () => `<div class="row"><label title="${esc(t("arRobH"))}"><input type="checkbox" id="suArRob" ${SU.ar.rob !== false ? "checked" : ""}> 🎁 ${esc(t("arRob"))}</label><span class="muted" style="font-size:var(--t14)">${esc(t(["invasion", "zombies"].includes(SU.game) ? "arRobD" : "arRobH"))}</span></div>`;      // v0.45-b2: cajas y robos entre alumnos en los juegos de toda la clase
  function arOptions() {
    const A = SU.ar, m = SU.mod, k = RDK[SU.game];
    return `<div class="row">${esc(t("arToF"))}: ${[3, 5].map(x => `<button class="tgl big${+A[k] === x ? " on" : ""}" data-aro="${x}">${x}<small>${esc(t("arToFh", { n: x }))}</small></button>`).join("")}</div>
      ${m === "duel" ? `<div class="row">${esc(t("tnOpp"))}: ${["pairs", "bot"].map(x => `<button class="tgl big${A.mode === x ? " on" : ""}" data-arm="${x}">${esc(t("tnm_" + x))}<small>${esc(t("tnmh_" + x))}</small></button>`).join("")}</div>
      <div class="row">🤖 ${esc(t("tnBot"))}: ${["easy", "med", "hard"].map(x => `<button class="tgl${A.bot === x ? " on" : ""}" data-arv="${x}">${esc(t("diff_" + x))}</button>`).join("")}</div>` : ""}
      ${m === "ko" ? `<div class="row">⏳ ${esc(t("tnLim"))}: <input class="field num" type="number" id="suArTl" min="2" max="10" value="${A.lim || 4}" aria-label="${esc(t("tnLim"))}"> min <span class="muted" style="font-size:var(--t14)">${esc(t("tnLimHelp"))}</span></div>` : ""}${igBox()}`;
  }
  /* sets para los golpes largos (7 en adelante): automático = los de Países y Capitales de Europa si existen */
  function xbAuto() { return Object.entries(V.banks()).filter(([id, b]) => { const n = norm(b.name); return n.includes("europa") && (n.includes("capital") || n.includes("pais")); }).map(([id]) => id); }
  function xbPicker() {
    const T = SU.tn, auto = xbAuto(), banks = Object.entries(V.banks()).map(([id, b]) => ({ id, ...b })).sort((a, b) => ORD.cmp(a.name || "", b.name || ""));
    return `<h3>${esc(t("tnXb"))}</h3><p class="muted" style="font-size:var(--t14);margin:2px 0">${esc(t("tnXbHelp"))}</p>
      <div class="seg2">${["auto", "pick", "none"].map(x => `<button class="tgl${T.xm === x ? " on" : ""}" data-xbm="${x}">${esc(t("tnXb_" + x))}</button>`).join("")}</div>
      ${T.xm === "auto" ? `<p class="muted" style="font-size:var(--t14)">${auto.length ? esc(t("tnXbFound", { n: auto.length, names: auto.map(id => V.banks()[id].name).join(", ") })) : esc(t("tnXbNone0"))}</p>` : ""}
      ${T.xm === "pick" ? `<div class="bpick">${banks.map(b => `<label class="bp${(T.xb || []).includes(b.id) ? " on" : ""}"><input type="checkbox" data-xb="${b.id}" ${(T.xb || []).includes(b.id) ? "checked" : ""}><span><b>${esc(b.name)}</b></span></label>`).join("")}</div>` : ""}`;
  }
  function modOptions() {
    const m = SU.mod;
    if (m === "teams") return `<div class="row">${esc(t("nTeams"))}: <select class="field" id="suTeams" aria-label="${esc(t("nTeams"))}">${[2, 3, 4, 5, 6].map(n => `<option${n === SU.nTeams ? " selected" : ""}>${n}</option>`).join("")}</select><span class="muted" style="font-size:var(--t14)">${esc(t("teamsHelp"))}</span></div>`;
    if (m === "boss" && GAMES[SU.game].ar) return `<div class="row">${esc(t("bossDiff"))}: ${["easy", "med", "hard"].map(d => `<button class="tgl${SU.boss.diff === d ? " on" : ""}" data-bdiff="${d}">${esc(t("diff_" + d))}</button>`).join("")}</div><p class="muted" style="font-size:var(--t14)">${esc(t("arReg_" + SU.game))}</p>`;
    if (m === "boss") return `<div class="row">${esc(t("bossLook"))}: ${BOSS_EMO.map(e => `<button class="tgl emo${SU.boss.emo === e ? " on" : ""}" data-bemo="${e}">${e}</button>`).join("")}
        <input class="field" id="suBname" maxlength="24" aria-label="${esc(t("bossNamePh"))}" placeholder="${esc(t("bossNamePh"))}" value="${esc(SU.boss.name || "")}" style="width:180px"></div>
      <div class="row">${esc(t("bossDiff"))}: ${["easy", "med", "hard"].map(d => `<button class="tgl${SU.boss.diff === d ? " on" : ""}" data-bdiff="${d}">${esc(t("diff_" + d))}</button>`).join("")}
        · ${esc(t("bossCtrl"))}: ${["cpu", "teacher"].map(c => `<button class="tgl${SU.boss.ctrl === c ? " on" : ""}" data-bctrl="${c}">${esc(t("bctrl_" + c))}</button>`).join("")}</div>
      <p class="muted" style="font-size:var(--t14)">${esc(t("bossHelp"))}</p>`;
    if (m === "duel" && SU.game === "tenis") return tnOptions();
    if (m === "duel" && SU.game === "flota") return flOptions();
    if (m === "duel" && RDK[SU.game]) return arOptions();
    if (m === "ko") return (SU.game === "tenis" ? tnOptions() : SU.game === "flota" ? flOptions() : RDK[SU.game] ? arOptions() : "") + `<div class="row">${esc(t("koType"))}: ${["A", "C"].map(x => `<button class="tgl big${SU.ko.type === x ? " on" : ""}" data-kot="${x}">${esc(t("ko_" + x))}<small>${esc(t("koh_" + x))}</small></button>`).join("")}</div>
      ${SU.ko.type === "A" ? `<div class="row"><label><input type="checkbox" id="suFan" ${SU.ko.fanTroll ? "checked" : ""}> 📣 ${esc(t("fanTroll"))}</label>
        <select class="field" id="suFanInt" aria-label="${esc(t("fanTroll"))}">${["soft", "med", "hard"].map(x => `<option value="${x}"${SU.ko.fanInt === x ? " selected" : ""}>${esc(t("int_" + x))}</option>`).join("")}</select></div>` : ""}`;
    if (m === "league") {
      const ls = ents(V.leagues()).filter(([, l]) => l.st !== "closed").sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
      return (SU.game === "tenis" ? tnOptions() : SU.game === "flota" ? flOptions() : RDK[SU.game] ? arOptions() : "") + `<div class="row">${esc(t("leaguePick"))}: <select class="field" id="suLeague" aria-label="${esc(t("leaguePick"))}"><option value="">— ${esc(t("leagueNew"))} —</option>${ls.map(([id, l]) => `<option value="${id}"${SU.league === id ? " selected" : ""}>${esc(l.name)}${l.group && l.group.name ? " · " + esc(l.group.name) : ""}</option>`).join("")}</select>
        <span class="muted" style="font-size:var(--t14)">${esc(t("leagueSetupHelp"))}</span></div>`;
    }
    return "";
  }
  /* lo que se ve siempre en Ajustes: nº de preguntas (o minutos) y tiempo por pregunta */
  function mainRules() {
    const m = SU.mod;
    if (SU.game === "tenis" && ["duel", "ko", "league"].includes(m)) return `<p class="muted" style="font-size:var(--t14)">${esc(t(m === "ko" ? "tnHelpKo" : m === "league" ? "tnHelpLg" : "tnHelp"))}</p>`;
    if (SU.game === "flota" && ["duel", "ko", "league"].includes(m)) return `<p class="muted" style="font-size:var(--t14)">${esc(t(m === "ko" ? "flHelpKo" : m === "league" ? "flHelpLg" : "flHelp"))}</p>`;
    if (RDK[SU.game]) return `<p class="muted" style="font-size:var(--t14)">${esc(t("arReg_" + SU.game))}</p>`;
    if (m === "duel" || m === "ko") return `<div class="row">${esc(t("duelN"))}: <input class="field num" type="number" id="suDn" min="3" max="20" value="${SU.duel.n}" aria-label="${esc(t("duelN"))}">
      · ${esc(t("timerQ"))}: <input class="field num" type="number" id="suDt" min="5" max="120" value="${SU.duel.timer}" aria-label="${esc(t("timerQ"))}"> s</div>
      <div class="row"><label><input type="checkbox" id="suTq" ${SU.duel.tq ? "checked" : ""}> ⏱ ${esc(t("duelTq"))}</label></div>
      <p class="muted" style="font-size:var(--t13);margin:0">${esc(t("duelTqH"))}</p>
      <p class="muted" style="font-size:var(--t14)">${esc(t("duelHelp"))}</p>`;
    const mo = window.MOTOR && MOTOR.usaMotor(SU.game), nq = mo ? selBanks().reduce((a, id) => a + (SETQ[id] || []).length, 0) : 0;
    return `<div class="row">${SU.rit === "time" ? `${esc(t("minutes"))}: <input class="field num" type="number" id="suMin" min="1" max="30" value="${SU.min}" aria-label="${esc(t("minutes"))}">`
        : `${esc(t("nQuestions"))}: <input class="field num" type="number" id="suN" min="3" max="100" value="${SU.n}" aria-label="${esc(t("nQuestions"))}" ${mo && SU.nAll ? "disabled" : ""}>${mo ? ` <label><input type="checkbox" id="suAll" ${SU.nAll ? "checked" : ""}> ${esc(t("jgAll", { n: nq }))}</label>` : ""}`}
      </div>${mo ? `<div id="suRepBox">${repAviso()}</div>` : ""}
      <div class="row">⏱ ${esc(t("timerQ"))}: ${["card", "fixed", "none"].map(m => `<button class="tgl${SU.tmode === m ? " on" : ""}" data-tmo="${m}" title="${esc(t((mo && m === "card" ? "jgTmH_" : "tmoh_") + m))}">${esc(t(mo && m === "card" ? "jgTmCard" : "tmo_" + m))}</button>`).join("")}
        ${SU.tmode === "fixed" ? `<input class="field num" type="number" id="suT" min="5" max="300" value="${SU.timer > 0 ? SU.timer : 20}" aria-label="${esc(t("timerQ"))}"> s` : ""}</div>
      <p class="muted" style="font-size:var(--t13);margin:2px 0">${esc(t((mo && SU.tmode === "card" ? "jgTmH_" : "tmoh_") + SU.tmode))}</p>`;
  }
  /* 7B: Rapidez, Combos y Troleo salen en el menú normal (el troleo solo donde vale: no en jefe, partido ni eliminatorias) */
  const extraToggles = () => MG(SU.game) ? `<p class="muted" style="font-size:var(--t14)">${esc(t(RDK[SU.game] ? "arExtras" : SU.game === "flota" ? "flExtras" : "tnExtras"))}</p>` : GAMES[SU.game].ar ? `<p class="muted" style="font-size:var(--t14)">${esc(t(SU.mod === "boss" ? "arExtras" : "arReg_" + SU.game))}</p>${GAMES[SU.game].jg ? "" : igBox() + robBox()}` : `<div class="row">
      <label><input type="checkbox" id="suSpeed" ${SU.speed ? "checked" : ""}> ⚡ ${esc(t("optSpeed"))}</label>
      <label><input type="checkbox" id="suCombo" ${SU.combo ? "checked" : ""}> 🔥 ${esc(t("optCombo"))}</label>
      ${["ffa", "teams", "league"].includes(SU.mod) && SU.game !== "tenis" ? `<label><input type="checkbox" id="suTroll" ${SU.troll ? "checked" : ""}> 🌀 ${esc(t("optTroll"))}</label>` : ""}
      ${SU.mod === "boss" && SU.boss.ctrl === "teacher" ? `<label><input type="checkbox" id="suTroll" ${SU.troll ? "checked" : ""}> 🎮 ${esc(t("optBossTroll"))}</label>` : ""}</div>`;
  const commonToggles = () => `<div class="row">
      <label><input type="checkbox" id="suSfx" ${SU.sfx ? "checked" : ""}> 🔔 ${esc(t("optSfx"))}</label>
      <label><input type="checkbox" id="suVoice" ${SU.voice ? "checked" : ""}> 🗣 ${esc(t("optVoice"))}</label></div>`;
  function readSetupInputs() {
    const v = id => $(id) ? $(id).value : null, c = id => $(id) ? $(id).checked : null;
    if ($("suTitle")) SU.title = v("suTitle").trim();
    if ($("suTeams")) SU.nTeams = num(v("suTeams"), 2);
    if ($("suBname")) SU.boss.name = v("suBname").trim();
    if ($("suFan")) SU.ko.fanTroll = c("suFan"); if ($("suFanInt")) SU.ko.fanInt = v("suFanInt");
    if ($("suLeague")) SU.league = v("suLeague");
    if ($("suTl")) SU.tn.lim = clamp(num(v("suTl"), 5), 2, 10);
    if ($("suFlTl")) SU.fl.lim = clamp(num(v("suFlTl"), 4), 2, 10);
    if ($("suFlTd")) { const x = num(v("suFlTd"), 0); SU.fl.limD = x <= 0 ? 0 : clamp(x, 2, 10); }   // 10C: límite del Partido amistoso (0 = sin límite)
    if ($("suArTl")) SU.ar.lim = clamp(num(v("suArTl"), 4), 2, 10); if ($("suArIg")) SU.ar.ig = c("suArIg"); if ($("suArRob")) SU.ar.rob = c("suArRob");
    if ($("suFlRep")) SU.fl.rep = c("suFlRep"); if ($("suFlPw")) SU.fl.pw = c("suFlPw"); if ($("suFlNt")) SU.fl.nt = c("suFlNt"); if ($("suFlAuto")) SU.fl.auto = c("suFlAuto");
    if ($("suDn")) SU.duel.n = clamp(num(v("suDn"), 7), 3, 20); if ($("suDt")) SU.duel.timer = clamp(num(v("suDt"), 20), 5, 120); if ($("suDt")) SU.duel.tq = !!($("suTq") && $("suTq").checked);
    if ($("suMin")) SU.min = clamp(num(v("suMin"), 3), 1, 30); if ($("suN")) SU.n = clamp(num(v("suN"), 15), 3, 100); if ($("suT")) SU.timer = clamp(num(v("suT"), 20), 5, 300);
    ["Speed", "Combo", "Troll", "Sfx", "Voice", "Late", "Pistas", "Tc"].forEach(k => { if ($("su" + k)) SU[k.toLowerCase()] = c("su" + k); });
    if ($("suAll")) SU.nAll = c("suAll");
  }
  function bindSetup() {
    const el = $("hBody"), rer = () => { readSetupInputs(); renderSetup(); }; if (V.ariaTgl) V.ariaTgl(el);
    ["suN", "suAll"].forEach(id => { const x = $(id); if (x) x.addEventListener("input", () => { readSetupInputs(); const b = $("suRepBox"); if (b) b.innerHTML = repAviso(); }); });      // b6 (G1)
    el.querySelectorAll("[data-mod]").forEach(b => b.onclick = () => { readSetupInputs(); SU.mod = b.dataset.mod; renderSetup(); });
    el.querySelectorAll("[data-am]").forEach(b => b.onclick = () => { readSetupInputs(); const k = b.dataset.am; setAns(k, !ansState()[k]); });
    el.querySelectorAll("[data-tmo]").forEach(b => b.onclick = () => { readSetupInputs(); SU.tmode = b.dataset.tmo; renderSetup(); });
    el.querySelectorAll("[data-ord]").forEach(b => b.onclick = () => { readSetupInputs(); SU.ord = b.dataset.ord; renderSetup(); });
    el.querySelectorAll("[data-show]").forEach(b => b.onclick = () => { readSetupInputs(); SU.show = b.dataset.show; renderSetup(); });
    el.querySelectorAll("[data-dtm]").forEach(b => b.onclick = () => { readSetupInputs(); SU.dtm = b.dataset.dtm; renderSetup(); });        // 14D·b2: tiempo en Tenis y Flota
    const sa = $("suAll"); if (sa) sa.onchange = () => { readSetupInputs(); renderSetup(); };
    el.querySelectorAll("[data-rit]").forEach(b => b.onclick = () => { readSetupInputs(); SU.rit = b.dataset.rit; renderSetup(); });
    el.querySelectorAll("[data-ty]").forEach(b => b.onclick = () => { readSetupInputs(); const ty = b.dataset.ty; SU.types = SU.types.includes(ty) ? SU.types.filter(x => x !== ty) : [...SU.types, ty]; renderSetup(); });
    el.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => { readSetupInputs(); SU.cats[b.dataset.cat] = !SU.cats[b.dataset.cat]; renderSetup(); });
    el.querySelectorAll("[data-bemo]").forEach(b => b.onclick = () => { readSetupInputs(); SU.boss.emo = b.dataset.bemo; renderSetup(); });
    el.querySelectorAll("[data-bdiff]").forEach(b => b.onclick = () => { readSetupInputs(); SU.boss.diff = b.dataset.bdiff; renderSetup(); });
    el.querySelectorAll("[data-bctrl]").forEach(b => b.onclick = () => { readSetupInputs(); SU.boss.ctrl = b.dataset.bctrl; renderSetup(); });
    el.querySelectorAll("[data-kot]").forEach(b => b.onclick = () => { readSetupInputs(); SU.ko.type = b.dataset.kot; renderSetup(); });
    el.querySelectorAll("[data-tnf]").forEach(b => b.onclick = () => { readSetupInputs(); SU.tn.f = b.dataset.tnf; renderSetup(); });
    el.querySelectorAll("[data-tnm]").forEach(b => b.onclick = () => { readSetupInputs(); SU.tn.mode = b.dataset.tnm; renderSetup(); });
    el.querySelectorAll("[data-tnb]").forEach(b => b.onclick = () => { readSetupInputs(); SU.tn.bot = b.dataset.tnb; renderSetup(); });
    el.querySelectorAll("[data-fls]").forEach(b => b.onclick = () => { readSetupInputs(); SU.fl.size = +b.dataset.fls; renderSetup(); });
    el.querySelectorAll("[data-flm]").forEach(b => b.onclick = () => { readSetupInputs(); SU.fl.mode = b.dataset.flm; renderSetup(); });
    el.querySelectorAll("[data-flb]").forEach(b => b.onclick = () => { readSetupInputs(); SU.fl.bot = b.dataset.flb; renderSetup(); });
    el.querySelectorAll("[data-aro]").forEach(b => b.onclick = () => { readSetupInputs(); SU.ar[RDK[SU.game]] = +b.dataset.aro; renderSetup(); });
    el.querySelectorAll("[data-arm]").forEach(b => b.onclick = () => { readSetupInputs(); SU.ar.mode = b.dataset.arm; renderSetup(); });
    el.querySelectorAll("[data-arv]").forEach(b => b.onclick = () => { readSetupInputs(); SU.ar.bot = b.dataset.arv; renderSetup(); });
    el.querySelectorAll("[data-xbm]").forEach(b => b.onclick = () => { readSetupInputs(); SU.tn.xm = b.dataset.xbm; renderSetup(); });
    el.querySelectorAll("[data-xb]").forEach(b => b.onchange = () => { SU.tn.xb = b.checked ? [...new Set([...(SU.tn.xb || []), b.dataset.xb])] : (SU.tn.xb || []).filter(x => x !== b.dataset.xb); renderSetup(); });
    bindBankPick(renderSetup);
    $("suAdv").onclick = () => { readSetupInputs(); SU._adv = !SU._adv; renderSetup(); };
    if ($("suReset")) $("suReset").onclick = () => { readSetupInputs(); resetDefaults(); };
    const rec = $("suRec"); if (rec && window.PREFS) rec.onchange = () => { const r = PREFS.recipe("game", rec.value); if (!r) return; readSetupInputs();
      const keep = { banks: SU.banks, title: SU.title, game: SU.game }; Object.assign(SU, clone(r.cfg), keep); fixNested(SU); if (!GAMES[SU.game].mods.includes(SU.mod)) SU.mod = GAMES[SU.game].mods[0]; renderSetup(); toast(r.name); };
    if ($("suSave")) $("suSave").onclick = () => { readSetupInputs(); saveAct(); };
    $("suGo").onclick = async () => { readSetupInputs(); $("suGo").disabled = true; try { await createGame(); } catch (e) { console.error(e); $("suErr").textContent = t("gameFail"); } const b = $("suGo"); if (b) b.disabled = false; };
  }
  function setGame(k) {
    const was = SU.game; SU.game = GAMES[k] ? k : "classic"; const G = GAMES[SU.game];
    if (!G.mods.includes(SU.mod)) SU.mod = G.mods[0];
    if (MG(SU.game) && !MG(was)) {           // el Tenis necesita preguntas de varios niveles D1–D5: por defecto, «Mezcla» (tocar + escribir)
      const l = duelDefTypes(); if (l.length) SU.types = l;
    }
  }
  const cfgOut = () => { const o = clone(SU); Object.keys(o).forEach(k => { if (k[0] === "_") delete o[k]; }); return o; };      // la configuración guardada (cfg) no cambia: lo de _ es solo de la pantalla
  async function saveAct() {
    const name = SU.title || (t("eng_" + SU.game) + " · " + t("mod_" + SU.mod) + " · " + selBanks().map(id => V.banks()[id].name).join(", ")).slice(0, 80);
    const now = B.now();
    if (SUact && V.lib()[SUact]) { await B.update(TP("library/" + SUact), { name, cfg: cfgOut(), updatedAt: now }); toast(t("savedOk")); return; }
    const gen = ents(V.lib()).find(([, n]) => n.fixed === "generic"), parent = gen ? gen[0] : null;
    const order = ents(V.lib()).filter(([, n]) => (n.parent || null) === parent).reduce((m, [, n]) => Math.max(m, n.order ?? 0), -1) + 1;
    const id = rid(); await B.set(TP("library/" + id), { type: "act", name, parent, order, cfg: cfgOut(), createdAt: now, updatedAt: now });
    SUact = id; SU.title = name; renderSetup(); toast(t("actSaved"));
  }

  /* 7B: tiempo por pregunta. Se resuelve al crear la partida y queda en cada pregunta (q.tm, en segundos; sin él = sin límite).
     tmode: card = el de cada ficha · fixed = el mismo para todas · none = sin límite */
  function applyTm(qs, S) { qs.forEach(q => { if (S.tmode === "fixed") q.tm = clamp(S.timer || 20, 5, 300); else if (S.tmode === "none") delete q.tm; }); }
  /* ---------- crear la partida en la sala ---------- */
  async function createGame(again) {
    const err = m => { const e = $("suErr"); if (e) e.textContent = m; else toast(m, true); return false; };
    if (!selBanks().length) return err(t("errNoBank"));
    await Promise.all(selBanks().map(loadCards));
    const motor = !!(window.MOTOR && MOTOR.usaMotor(SU.game));                // 14D: Classic y Ruleta con el motor común (js/motor.js)
    if (motor) await Promise.all(selBanks().map(loadSetQ));
    const ctx = suCtx(), types = SU.types.filter(ty => QG.usable(ty, ctx));
    if (!types.length && !motor) return err(t("errNoTypes"));
    if (GAMES[SU.game].ar) { try { await V.arcade(); } catch (e) { console.error(e); return err(t("arNoCarga")); } }
    let MC = null;
    if (motor) {
      const duelo = SU.mod === "duel" || SU.mod === "ko", libre = !MG(SU.game) && !duelo && (SU.rit === "time" || SU.rit === "race");      // b6 (G1): bolsa de cada alumno
      const nQ0 = MG(SU.game) ? 120 : SU.rit === "time" ? 150 : duelo ? Math.max(60, (SU.duel.n + 6) * 4) : SU.rit === "race" ? Math.max(150, SU.n) : SU.nAll ? 0 : SU.n;
      let audM = {}; if (MG(SU.game)) { try { audM = (await B.get(TP("auds"))) || {}; } catch (e) {} }        // 14D·b2: duración de los audios grabados (tiempo mínimo del dictado)
      const pools = await poolsFor(selBanks());
      MC = MOTOR.construir({ sets: setsFor(selBanks()), game: SU.game, types, cats: SU.cats, n: nQ0, rondas: libre ? 2 : 0, ord: MG(SU.game) ? "rand" : SU.ord, imgOf: V.autoImg, hasImg: V.hasImg, seed: rid(), pools,
        statOf: (sid, ck) => statKey(sid, ck), audDur: id => (audM[id] || {}).dur || 0 });
      if (!MC.qs.length) return err(t(MC.sinTipo ? "jgNoQsAuto" : "jgNoQs"));
    }
    if ((SU.mod === "ko" || SU.mod === "duel") && !MG(SU.game)) { if (SU.duel.n < 3) SU.duel.n = 3; }
    let pin = V.roomPin();
    if (!pin) { const sel = $("suGroup"); pin = await V.openRoom(sel ? sel.value : ""); if (!pin) return err(t("roomFail")); }
    LSset("vdmGameCfg", cfgOut());
    saveLast(SU.game, lastOut(SU));                                                                    // 14D: se recuerdan los ajustes de este juego
    LAST[SU.game] = lastOut(SU);
    const S = SU, now = B.now();
    let nQ = S.rit === "time" ? 150 : S.n;
    if (S.mod === "duel" || S.mod === "ko") nQ = Math.max(60, (S.duel.n + 6) * 4);
    const tenis = S.game === "tenis", flota = S.game === "flota", rondas = RDK[S.game] || "", arc = !!GAMES[S.game].ar;
    if (tenis || flota || rondas) nQ = 120;
    let qs = motor ? MC.qs : QG.makeList(ctx, types, nQ); applyDw(qs, selBanks());
    if (!qs.length) return err(t("errNoTypes"));
    if (tenis) {                                       // Tenis: sin tiempo por ficha (cada golpe tiene el de su nivel) + preguntas de otros sets para el peloteo largo (golpe 7 en adelante)
      qs.forEach(q => delete q.tm);
      const xids = (S.tn.xm === "none" ? [] : S.tn.xm === "pick" ? (S.tn.xb || []) : xbAuto()).filter(id => V.banks()[id] && !selBanks().includes(id));
      if (xids.length) {
        await Promise.all(xids.map(loadCards));
        const ctx2 = QG.context(xids.map(id => ({ id, name: V.banks()[id].name, cards: CARDS[id] || [] })), S.cats), xt = ["qpick", "qwrite", "iwrite", "etes", "pick", "ipick", "mean"].filter(ty => QG.usable(ty, ctx2));
        if (xt.length) { const xq = QG.makeList(ctx2, xt, 30); xq.forEach(q => { q.xo = 1; q.dl = 5; delete q.tm; }); qs = qs.concat(xq); }
      }
    } else if (flota || rondas) qs.forEach(q => delete q.tm);       // Flota: cada pregunta tiene el tiempo de su nivel
    else applyTm(qs, S);
    const ids = new Set(motor ? MC.ids : []); qs.forEach(q => { if (q.im) ids.add(q.im); (q.pr || []).forEach(p => p.l.im && ids.add(p.l.im)); });
    const cr = !arc && dopaFor(gameOf(S), !!S.troll && ["ffa", "teams", "league"].includes(S.mod)) && !["duel", "ko"].includes(S.mod) ? crKeyed(motor ? MC.cr : QG.cromoInfo(ctx, qs)) : null;   // cromos (Fase 5D)
    if (cr) vals(cr).forEach(x => x.im && ids.add(x.im));
    const gimg = {}, iv = {}; for (const id of ids) { const d = await V.getImg(id); if (d) gimg[id] = d; const v = V.imgV ? V.imgV(id) : 0; if (v) iv[id] = v; }   // 13.0: iv = versión (reencuadre) para la caché del alumno
    const gaud = {}; if (motor) for (const id of MC.auds) { try { const d = V.getAud ? await V.getAud(id) : null; if (d) gaud[id] = d; } catch (e) { console.error(e); } }   // 14D: audios grabados (los alumnos los oyen)
    const tnLg = (tenis || flota || rondas) && S.mod === "league";           // Liga con Tenis: es un Partido (parejas) cuyo resultado puntúa en la liga (3 victoria / 1 derrota / 0 incomparecencia)
    const game = { bkIds: selBanks().slice(), id: rid(), at: now, st: "lobby", gm: gameOf(S), mod: tnLg ? "duel" : S.mod, rit: needsRit(S.mod) && !tnLg ? S.rit : "duel", n: S.n, timer: S.tmode === "fixed" ? S.timer : 0, min: S.min, speed: !!S.speed && !(arc && S.mod !== "boss"), combo: !!S.combo && !(arc && S.mod !== "boss"), ...(arc || tenis ? { ig: !!S.ar.ig } : {}), ...(arc && !rondas && !GAMES[S.game].jg && S.ar.rob !== false ? { rob: 1 } : {}),
      troll: !!S.troll && ["ffa", "teams", "league"].includes(S.mod) && !tenis && !flota && !arc, bt: !!S.troll && S.mod === "boss" && S.boss.ctrl === "teacher", sfx: !!S.sfx, voice: !!S.voice, title: S.title || "", types, qs, imgs: [...ids], ...(Object.keys(iv).length ? { iv } : {}),
      banks: selBanks().map(id => V.banks()[id].name),
      ...(motor ? { motor: 1, ...(S.rit === "race" && needsRit(S.mod) && !tnLg && !MG(S.game) ? { goal: Math.min(qs.length, S.nAll ? MC.base : S.n) } : {}), ord: S.ord === "set" ? "set" : "rand", show: S.show || "all", late: S.late !== false, pistas: S.pistas !== false, tc: S.tc === true, tipos: MC.tipos, ...(GAMES[S.game].wheel ? { wheel: 1 } : {}), ...(GAMES[S.game].pick ? { pick: 1 } : {}), ...(MC.auds.length ? { auds: MC.auds } : {}),
        ...((tenis || flota || rondas) ? { dtm: S.dtm === "q" ? "q" : "nivel", show: S.show === "ok" ? "ok" : "all" } : {}) } : {}) };
    if (cr && Object.keys(cr).length) { game.cr = cr; game.bk = selBanks().map(id => ({ id, name: V.banks()[id].name, n: (CARDS[id] || []).length })); }
    if (S.mod === "teams") { game.teams = {}; for (let i = 0; i < S.nTeams; i++) game.teams["t" + i] = { i }; game.tm = {}; }
    if (S.mod === "boss") game.boss = { emo: S.boss.emo, name: S.boss.name || t("bossDefault"), diff: S.boss.diff, ctrl: S.boss.ctrl };
    if (S.mod === "duel" || S.mod === "ko") game.duel = { n: S.duel.n, timer: S.duel.timer, tq: !!S.duel.tq };
    if (tenis) { game.duel = { n: 0, timer: 20 }; game.tn = { f: S.tn.f, bot: S.tn.bot, mode: S.mod === "duel" ? S.tn.mode : "pairs", lim: S.mod === "ko" ? clamp(S.tn.lim || 5, 2, 10) : 0 }; }
    if (flota) { game.duel = { n: 0, timer: 20 }; game.fl = { size: [6, 8, 10].includes(+S.fl.size) ? +S.fl.size : 8, bot: S.fl.bot, mode: S.mod === "duel" ? S.fl.mode : "pairs", rep: !!S.fl.rep, pw: !!S.fl.pw, nt: !!S.fl.nt, auto: !!S.fl.auto, lim: S.mod === "ko" ? clamp(S.fl.lim || 4, 2, 10) : S.mod === "duel" && S.fl.limD ? clamp(S.fl.limD, 2, 10) : 0 }; }
    if (arc && S.mod === "boss") Object.assign(game.boss, { emo: GAMES[S.game].ico, name: t(S.game === "zombies" ? "arJefeZ" : "arNodriza").replace(/[¡!]/g, ""), ctrl: "cpu" }), game.bt = false;
    if (rondas) { game.duel = { n: 0, timer: 20 }; game.rd = { k: rondas, to: +S.ar[rondas] || 5, bot: S.ar.bot, mode: S.mod === "duel" ? S.ar.mode : "pairs", ig: !!S.ar.ig, lim: S.mod === "ko" ? clamp(S.ar.lim || 4, 2, 10) : 0 }; }
    if (S.mod === "ko") game.ko = { type: S.ko.type, fanTroll: S.ko.type === "A" && !!S.ko.fanTroll, fanInt: S.ko.fanInt, round: 0 };
    if (S.mod === "league") {
      let lid = S.league;
      if (!lid || !V.leagues()[lid]) lid = await createLeague(V.room() && V.room().group);
      if (!lid) return err(t("errLeague"));
      const L = V.leagues()[lid] || await B.get(TP("leagues/" + lid));
      game.lg = { id: lid, name: L.name, mem: {} }; ents(L.mem).forEach(([k, m]) => game.lg.mem[k] = { n: m.n, h: m.h || "" });
    }
    const upd = { game, gimg: Object.keys(gimg).length ? gimg : null, gaud: Object.keys(gaud).length ? gaud : null, sc: null, ans: null, live: null, md: null, fr: null, fx: null, feed: null, pev: null, role: null };
    B.remove("fleets/" + pin).catch(() => {}); H.flFix = {}; H.flW = {};
    if (window.SUG) await SUG.suelta(); upd.sug = null;                                                  // 16C: las sugerencias de la partida anterior se agrupan antes de borrarla
    await B.update("rooms/" + pin, upd);
    H.reset(); H.mode = "game"; showHost();
    return true;
  }

  /* ===================== PROFESOR: partida en directo ===================== */
  let LEAGUES = {}; V.leagues = () => LEAGUES;
  const H = {
    reset() { Object.assign(H, { rk: "", ended: false, seenFeed: null, seenPe: null, nextEv: 0, lastEv: 0, miles: {}, midDone: false, bossTurn: 0, bossK: -1, ending: false, sfxK: -1, saved: false, showTop: true, tab: "rank", koT: 0, lkSeen: {}, bossEnd: 0 }); },
    rafPending: false
  };
  H.reset();
  const G = () => { const r = V.room(); return r && r.game ? r.game : null; };
  /* 14D·b2 (C3): reloj efectivo = ahora − pausas. Partido, Eliminatorias, Tenis y Flota cuentan con él (árbitro y móviles): en pausa se para
     para todos y al reanudar todo sigue donde estaba, sin mover plazos partido a partido. Lo que se escribe en los registros (at) va en este reloj */
  const EN = g => { const n = B.now(); return !g ? n : n - (g.pzT || 0) - (g.pz ? n - g.pz : 0); };
  const R = () => V.room() || {};
  const PIN = () => V.roomPin();
  /* 14D · «unirse tarde» = no: al empezar se guarda quién está (game.inP); los demás esperan a que el profesor los deje entrar */
  const lateOut = (g, uid) => !!(g && g.st && g.st !== "lobby" && g.late === false && g.inP && !g.inP[uid] && g.mod !== "duel" && g.mod !== "ko");
  const curPlayers = () => ents(R().players).filter(([uid, p]) => p && p.name && !p.rej && !lateOut(G(), uid)).map(([uid, p]) => ({ uid, ...p }));
  const waitingPlayers = () => {                    // 14D·b2 (AUD-026): los que esperan en wait/ (las reglas no les dejan crear el jugador) + los de antes (lateOut)
    const r = R(), pl = r.players || {}, out = ents(pl).filter(([uid, p]) => p && p.name && !p.rej && lateOut(G(), uid)).map(([uid, p]) => ({ uid, ...p }));
    ents(r.wait).forEach(([uid, w]) => { if (w && w.name && !pl[uid] && !(r.kicked || {})[uid]) out.push({ uid, name: w.name, av: w.av, wait: true }); });
    return out;
  };
  const scOf = uid => (R().sc || {})[uid] || {};
  const pName = uid => uid === "bot" ? t("bot") : ((R().players || {})[uid] || {}).name || "?";
  const pAv = uid => uid === "bot" ? `<span class="av" style="font-size:var(--t28);line-height:40px;text-align:center">🤖</span>` : avImg(((R().players || {})[uid] || {}).av);
  /* clasificación: en carrera manda quién termina antes; si no, los puntos */
  function rankOf(g, list) {
    const S = R().sc || {};
    return list.map(p => ({ ...p, ...(S[p.uid] || {}) })).sort((a, b) => {
      if (g && g.rit === "race") { const fa = a.fin || Infinity, fb = b.fin || Infinity; if (fa !== fb) return fa - fb; if ((b.prog || 0) !== (a.prog || 0)) return (b.prog || 0) - (a.prog || 0); }
      return (b.score || 0) - (a.score || 0) || (b.cor || 0) - (a.cor || 0);
    });
  }
  /* equipos: la media de sus miembros (así no gana el equipo más grande) */
  function teamRank(g) {
    const S = R().sc || {}, pl = curPlayers();
    return ents(g.teams).map(([tid, tm]) => { const mem = pl.filter(p => (g.tm || {})[p.uid] === tid), tot = mem.reduce((a, p) => a + ((S[p.uid] || {}).score || 0), 0);
      return { tid, i: tm.i, mem, tot, avg: mem.length ? Math.round(tot / mem.length) : 0, prog: mem.reduce((a, p) => a + ((S[p.uid] || {}).prog || 0), 0) }; }).sort((a, b) => b.avg - a.avg || b.tot - a.tot);
  }
  const teamBadge = (g, uid) => { const tid = (g.tm || {})[uid]; if (!tid || !g.teams || !g.teams[tid]) return ""; const i = g.teams[tid].i; return `<span class="tbadge" style="background:${TEAM_COL[i][0]}">${TEAM_COL[i][1]} ${esc(teamName(i))}</span>`; };

  /* Fase 19: los juegos nuevos se bajan la primera vez. AV() = js/juegos.js en directo, o null mientras llega (y entonces se vuelve a pintar) */
  let ARV = null, arWait = null, ARX = null; const arGo = () => { if (H.mode === "game" && G()) scheduleHost(); if (MS) duelView(); if (PS) { arAlumno(); hud(); } jgElige(); };
  function AV() {
    if (ARV) return ARV; if (!arWait) arWait = V.jugador().then(() => { const snd = { get on() { const g = (MS || PS || {}).g || G(); return SND.on && !(g && g.sfx === false); }, get vol() { return SND.vol; } }; ARC.sonido(snd);
      ARX = { snd, rText, waitMsg, qTimerStart, rankOf, fmt, feedTxt, MS: () => MS, PS: () => PS, R, G, H, PIN, EN, ents, pName, pNameP, setH, tnQ, showOf, solutionHTML, renderQ, say, backBtn, wireBack, isRight, givenOf, duelLog, pisDe, misDatos, sfx, myM, shotSec, duelView: () => duelView(), confetti, gtoast, tkBack, tkNew, curPlayers, psRank, goalOf, saveMe: () => saveMe(), hud: () => hud(), sendFx, feed, ponProg, JAMS }; ARV = ARJ.vivo(ARX); arGo(); }).catch(e => { console.error(e); arWait = null; if (!AV._av) { AV._av = 1; gtoast("📡 " + esc(t("arNoCarga")), "bad"); } setTimeout(arGo, 8000); });
    return null;
  }
  /* v0.46 · juegos con jugadas (🏀 y, cuando toque, ⚽): JGS(g) = js/jugadas.js con lo de ese juego, o null mientras llega (y entonces se vuelve a pintar) */
  let jgWait = false, LBG = null;
  function JGS(g) {
    if (!JG(g) || !AV()) return null; if (window.JUGADAS && JUGADAS.listo(g.gm)) return JUGADAS;
    if (!jgWait) { jgWait = true; V.jugadas(g.gm).then(() => { jgWait = false; arGo(); }).catch(e => { console.error(e); if (!JGS._av) { JGS._av = 1; gtoast("📡 " + esc(t("arNoCarga")), "bad"); } setTimeout(() => { jgWait = false; arGo(); }, 8000); }); } return null;
  }
  const tnElige = () => { const c = $("tnElige"); if (!c || c.firstChild || !me()) return; if (window.TNV) return TNV.elige(c, me().uid, V.myName()); V.tenis().then(() => { if (window.TNV) tnElige(); }).catch(e => console.warn(e)); };      // v0.46: 🎾
  const jgElige = () => { tnElige(); const c = $("jgElige"); if (c && !c.firstChild && LBG && me()) { if (LBG.gm === "futbol") { if (AV() && window.TANDA) TANDA.elige(c, me().uid, V.myName()); return; } const J = JGS(LBG); if (J) J.elige(c, LBG.gm, me().uid, V.myName()); } };
  const arProfe = g => { if (!AR2(g) || JG(g)) return; const b = $("arProf"), A = AV(); if (b && A) A.profe(g, b); };
  function showHost() { H.mode = "game"; show("sHost"); $("hBack").textContent = "← " + t("backPanel"); $("hSnd").textContent = sndLabel(); scheduleHost(); }
  function scheduleHost() { if (H.rafPending) return; H.rafPending = true; requestAnimationFrame(() => { H.rafPending = false; renderHost(); }); }
  function renderHost() {
    if (!$("sHost").classList.contains("on") || H.mode !== "game") return;
    const g = G();
    if (MANDO) { const tl = $("hTools"), h = MANDO.toolsHTML(g); if (tl && tl.dataset.h !== h) { tl.innerHTML = h; tl.dataset.h = h; MANDO.bindTools(tl); } }
    if (!g) { $("hBody").innerHTML = `<div class="card"><p>${esc(t("noGame"))}</p><button class="btn acc" id="hNew">🎮 ${esc(t("newGame"))}</button></div>`; $("hNew").onclick = () => openSetup(); return; }
    if (g.gm === "video") return;      // la sala aún enseña el vídeo de antes: al llegar la partida nueva se vuelve a pintar
    $("hInfo").textContent = `${g.pz ? "⏸ " + t("jgPausedT") + " · " : ""}${g.gm && GAMES[g.gm] ? gameName(g.gm) + " · " : ""}${modName(g.mod)}${g.rit !== "duel" ? " · " + ritName(g.rit) : ""} · ${t("roomCode")} ${fmtPin(PIN())}`;
    if (g.st === "lobby") return renderLobbyHost(g);
    if (g.st === "end") return renderResults(g);
    if (g.mod === "duel" || g.mod === "ko") return renderDuelHost(g);
    if (g.rit === "dir") return renderDirHost(g);
    renderFreeHost(g);
  }

  const minPlayers = g => (g.mod === "duel" || g.mod === "ko") ? ((g.gm === "tenis" && g.tn && g.tn.mode === "bot") || (g.gm === "flota" && g.fl && g.fl.mode === "bot") || (g.rd && g.rd.mode === "bot") ? 1 : 2) : 1;
  const duelInfoTxt = g => g.rd ? t("arInfoF", { n: g.rd.to, o: t("tnm_" + g.rd.mode) }) : g.gm === "flota" && g.fl ? t("flInfo", { s: g.fl.size, o: t("tnm_" + g.fl.mode) }) : g.gm === "tenis" && g.tn ? t("tnInfo", { f: t("tnf_" + g.tn.f), o: t("tnm_" + g.tn.mode) }) : t("duelInfo", { n: g.duel.n, s: g.duel.timer }) + (g.duel.tq ? " · ⏱ " + t("duelTqShort") : "");
  /* ---------- vestíbulo de la partida ---------- */
  function renderLobbyHost(g) {
    const pl = curPlayers(), el = $("hBody");
    let extra = "";
    if (g.mod === "teams") {
      const tr = teamRank(g);
      extra = `<div class="row"><h3 style="margin:0">👥 ${esc(t("teamsT"))}</h3><span class="sp"></span><button class="btn small" id="hShuffle">🔀 ${esc(t("teamsShuffle"))}</button></div>
        <p class="muted" style="font-size:var(--t14)">${esc(t("teamsTap"))}</p>
        <div class="tcols">${tr.sort((a, b) => a.i - b.i).map(x => `<div class="tcol" style="border-color:${TEAM_COL[x.i][0]}"><h4 style="color:${TEAM_COL[x.i][0]}">${TEAM_COL[x.i][1]} ${esc(teamName(x.i))} (${x.mem.length})</h4>
          ${x.mem.map(p => `<span class="pchipw"><button class="pchip2" data-tmv="${esc(p.uid)}">${avImg(p.av)} ${esc(p.name)}</button><button class="btn icon small" data-pm="${esc(p.uid)}" aria-label="${esc(t("actions"))}">⋯</button></span>`).join("")}</div>`).join("")}</div>`;
    } else if (g.lg) {
      const lk = g.lk || {}, ok = pl.filter(p => lk[p.uid]).length;
      extra = `<h3>📅 ${esc(g.lg.name)} · ${esc(t("leagueIdT", { n: ok, total: pl.length }))}</h3><p class="muted" style="font-size:var(--t14)">${esc(t("leagueIdHelp"))}</p>`;
    } else if (g.mod === "boss") extra = `<div class="bossprev">${esc(g.boss.emo)}<div><b>${esc(g.boss.name)}</b><small>${esc(t("diff_" + g.boss.diff))} · ${esc(t("bctrl_" + g.boss.ctrl))}</small></div></div>`;
    else if (g.mod === "ko") extra = `<p class="muted">${esc(t("ko_" + g.ko.type))}: ${esc(t("koh_" + g.ko.type))}</p>`;
    const right = `${extra}
      ${g.mod === "teams" ? "" : `<div class="row"><b style="font-size:var(--t18)">${esc(t("roomCount", { n: pl.length }))}</b></div>
      <div class="pgrid">${V.lobbyOrder(pl).map(p => `<div class="pcard${V.lobbyNew(p)}">${avImg(p.av)}<span class="pn">${esc(p.name)}</span><button class="btn icon" data-pm="${esc(p.uid)}" aria-label="${esc(t("actionsFor", { name: p.name }))}">⋯</button>${g.lg ? ((g.lk || {})[p.uid] ? `<span title="${esc(t("leagueIdOk"))}">✔ ${esc((g.lg.mem[g.lk[p.uid]] || {}).n || "")}</span>` : "⏳") : ""}</div>`).join("") || `<p class="muted">${esc(t("roomWaiting"))}</p>`}</div>`}
      <div class="rstart"><div class="row c" style="margin-top:18px"><button class="btn acc" id="hStart" style="font-size:var(--t24);padding:16px 40px" ${pl.length >= minPlayers(g) ? "" : "disabled"}>▶ ${esc(t("start"))}</button></div>
      ${pl.length < minPlayers(g) ? `<p class="muted" style="text-align:center">${esc(t(minPlayers(g) > 1 ? "need2" : "need1"))}</p>` : ""}</div>`;
    el.innerHTML = `<div class="card">
      <div class="row"><h2 style="margin:0">${esc(gTitle(g))}</h2><span class="muted">${esc(g.rit !== "duel" ? ritName(g.rit) : duelInfoTxt(g))} · ${esc((g.banks || []).join(", "))}</span><span class="sp"></span>
        <button class="btn small bad" id="hCancel">✖ ${esc(t("cancelGame"))}</button></div>
      ${V.roomLobby(PIN(), right)}
    </div>`;
    $("hCancel").onclick = () => toVestibule(true);
    $("hStart").onclick = () => startGame();
    const sh = $("hShuffle"); if (sh) sh.onclick = () => shuffleTeams(true);
    el.querySelectorAll("[data-tmv]").forEach(b => b.onclick = () => { const uid = b.dataset.tmv, ids = ents(g.teams).sort((a, b) => a[1].i - b[1].i).map(x => x[0]); const cur = (g.tm || {})[uid];
      const nx = ids[(ids.indexOf(cur) + 1) % ids.length]; B.update(`rooms/${PIN()}/game/tm`, { [uid]: nx }); });
  }
  function shuffleTeams(all) {
    const g = G(); if (!g || !g.teams) return;
    const ids = ents(g.teams).sort((a, b) => a[1].i - b[1].i).map(x => x[0]), tm = all ? {} : { ...(g.tm || {}) }, pl = curPlayers();
    const cnt = Object.fromEntries(ids.map(i => [i, 0])); pl.forEach(p => { if (tm[p.uid] && cnt[tm[p.uid]] != null) cnt[tm[p.uid]]++; });
    shuffle(pl.filter(p => !tm[p.uid] || cnt[tm[p.uid]] == null)).forEach(p => { const tid = ids.reduce((m, i) => cnt[i] < cnt[m] ? i : m, ids[0]); tm[p.uid] = tid; cnt[tid]++; });
    B.update(`rooms/${PIN()}/game`, { tm });
  }
  /* volver al vestíbulo: se borra la partida (los alumnos siguen en la sala) */
  async function toVestibule(ask) {
    if (ask && !await confirmBox(t("cancelGameConfirm"), t("cancelGame"))) return;
    if (window.SUG) await SUG.suelta();
    await B.update("rooms/" + PIN(), { sug: null, game: null, gimg: null, gaud: null, sc: null, ans: null, live: null, md: null, fr: null, fx: null, feed: null, pev: null, role: null, wait: null }); B.remove("fleets/" + PIN()).catch(() => {});
    closeChest(); V.backToDash("live");
  }

  /* ---------- empezar ---------- */
  async function startGame() {
    const g = G(); if (!g) return; unlockAudio();
    const now = B.now(), startAt = now + 3500, upd = { st: "play", startAt };
    const pl = curPlayers();
    if (g.late === false) { upd.inP = {}; pl.forEach(p => { upd.inP[p.uid] = true; }); }
    if (g.mod === "teams") shuffleTeams(false);
    if (g.rit === "time") upd.endAt = startAt + g.min * 60000;
    if (g.rit === "dir") upd.cur = { k: 0, st: "open", openAt: startAt, closeAt: qLim(g, 0) ? startAt + qLim(g, 0) : 0 };
    if (g.mod === "boss") {
      const f = { easy: .30, med: .40, hard: .50 }[g.boss.diff] || .4, n = Math.max(1, pl.length);
      const perQ = g.rit === "dir" ? 1000 : 100 * (g.speed ? 1.2 : 1), qn = g.rit === "dir" ? g.qs.length : g.min * 7;
      upd.boss = { ...g.boss, hp: Math.max(500, Math.round(n * qn * perQ * f * (g.rob ? 1.1 : 1) / 50) * 50), chp: 100, cd: 0, hl: 0, heals: 0, shU: 0, fu: 0, log: null };
    }
    if (g.mod === "duel") Object.assign(upd, duelPairs(g, pl.map(p => p.uid), 1, startAt));
    if (g.mod === "ko") Object.assign(upd, koInit(g, pl.map(p => p.uid), startAt));
    await B.update(`rooms/${PIN()}/game`, upd);
  }
  async function endGame() {
    const g = G(); if (!g || H.ending || g.st === "end") return; H.ending = true;
    try { await B.update(`rooms/${PIN()}/game`, { st: "end", endedAt: B.now() }); } finally { H.ending = false; }
  }

  /* ---------- dirigido: la pizarra ---------- */
  const qLim = (g, k) => (g.tov != null ? g.tov : (((g.qs || [])[k] || {}).tm || g.timer || 0)) * 1000;       // límite de la pregunta k en ms (0 = sin límite) · 14D: g.tov = cambiado en ⚙
  function openQ(k) { const g = G(), now = B.now(); B.update(`rooms/${PIN()}/game`, { cur: { k, st: "open", openAt: now, closeAt: qLim(g, k) ? now + qLim(g, k) : 0 } }); }
  function closeQ() { const g = G(); if (g && g.cur && g.cur.st === "open") B.update(`rooms/${PIN()}/game/cur`, { st: "closed", closedAt: B.now() }); }
  function skipQ() { const g = G(), k = g.cur.k; B.update(`rooms/${PIN()}/game`, { [`skip/${k}`]: true }); if (k < g.qs.length - 1) openQ(k + 1); else endGame(); }
  function renderDirHost(g) {
    const c = g.cur, N = g.qs.length; if (!c) return;
    const q = g.qs[c.k], closed = c.st === "closed", el = $("hBody"), key = c.k + ":" + c.st;
    const live = ((R().live || {})[c.k]) || {}, ans = vals(live), pl = curPlayers();
    if (H.rk !== key || !el.querySelector("#dQ")) {
      H.rk = key;
      el.innerHTML = `<div id="dTop"><span id="dNum">${esc(t("qNofN", { k: c.k + 1, n: N }))}</span><span id="dClock"></span></div>
        ${g.mod === "boss" ? `<div id="bossBox"></div>` : ""}${AR2(g) ? `<div id="arProf"></div>` : ""}
        <div id="dQ" class="board"></div><div id="dCount"></div><div id="dBtns"></div><div id="dStats"></div><div id="dFeed"></div>`;
      const box = $("dQ"), st = { ans: null };
      renderQ(box, q, st, { interactive: false, reveal: closed, board: true, voice: true });
      if (closed) box.insertAdjacentHTML("beforeend", `<div class="solbox">${solutionHTML(q)}</div>`);
      if (!closed && g.voice && q.sp && B.now() >= c.openAt) say(q.sp);
      const btns = $("dBtns"), mk = (txt, cls, fn) => { const b = document.createElement("button"); b.className = "btn " + cls; b.textContent = txt; b.onclick = fn; btns.append(b); return b; };
      if (!closed) { mk("⏹ " + t("closeQ"), "acc", closeQ); mk("⏭ " + t("skipQ"), "", skipQ); }
      else {
        if (c.k < N - 1) mk(t("nextQ") + " ➜", "acc", () => openQ(c.k + 1)); else mk("🏁 " + t("finishPodium"), "acc", endGame);
        const tb = mk(H.showTop ? "🙈 " + t("hideRank") : "🏆 " + t("showRank"), "", () => { H.showTop = !H.showTop; tb.textContent = H.showTop ? "🙈 " + t("hideRank") : "🏆 " + t("showRank"); renderDirStats(g); });
        if (H.sfxK !== c.k) { H.sfxK = c.k; if (ans.length && g.sfx) sfx(ans.filter(a => a.ok).length / Math.max(1, pl.length) >= .5 ? "ok" : "bad"); }
      }
      if (g.troll || g.bt) mk("💣 " + t("fireEvent"), "", () => fireEvent());
      if (g.mod === "boss" && g.boss.ctrl === "teacher") bossButtons(btns);
      mk("✖ " + t("endNow"), "bad", async () => { if (await confirmBox(t("endNowConfirm"), t("endNow"))) endGame(); });
    }
    $("dCount").textContent = closed ? "" : t("answeredN", { n: ans.length, total: pl.length });
    if (closed) renderDirStats(g); else $("dStats").innerHTML = "";
    if (g.mod === "boss") renderBossBox(g); arProfe(g);
    renderFeedHost();
  }
  function renderDirStats(g) {
    const c = g.cur, q = g.qs[c.k], live = ((R().live || {})[c.k]) || {}, ans = vals(live), pl = curPlayers(), right = rText(q);
    const cnt = {}, conP = {}; ans.forEach(a => { const k = a.g || "—"; cnt[k] = (cnt[k] || 0) + 1; if (a.pi) conP[k] = 1; });
    const none = Math.max(0, pl.length - ans.length); if (none) cnt[t("noAnswer")] = none;
    const tot = Math.max(1, ans.length + none), ok = ans.filter(a => a.ok).length;
    let h = `<h2 style="text-align:center">✔ ${Math.round(100 * ok / tot)} % ${esc(t("ofRight"))}</h2>`;
    h += ents(cnt).sort((a, b) => (b[0] === right) - (a[0] === right) || b[1] - a[1]).slice(0, 8).map(([k, v]) => `<div class="dist${k === right ? " right" : conP[k] ? " pis" : ""}"><span class="lbl">${esc(k)}</span><div class="track"><div class="fillb" style="width:${Math.round(100 * v / tot)}%">${v}</div></div></div>`).join("");
    if (H.showTop && g.mod !== "boss") h += standingsHTML(g, 5);
    $("dStats").innerHTML = h;
  }
  function standingsHTML(g, top) {
    if (g.mod === "teams") { const tr = teamRank(g); return `<h2 style="margin-top:20px">👥 ${esc(t("teamsT"))}</h2>` + tr.map((x, i) => `<div class="rk" style="border-left:8px solid ${TEAM_COL[x.i][0]}"><span class="pos">${i + 1}.º</span><span class="nm">${TEAM_COL[x.i][1]} ${esc(teamName(x.i))} <small class="muted">(${x.mem.length})</small></span><span class="sc">${x.avg}</span></div>`).join(""); }
    const list = rankOf(g, curPlayers()).slice(0, top || 99);
    return `<h2 style="margin-top:20px">🏆 ${esc(t("topN", { n: list.length }))}</h2>` + list.map((p, i) => `<div class="rk"><span class="pos">${i + 1}.º</span>${avImg(p.av)}<span class="nm">${esc(p.name)}</span><button class="btn icon small rkpm" data-pm="${esc(p.uid)}" aria-label="${esc(t("actions"))}">⋯</button>${g.combo && (p.str || 0) >= 3 ? `<span class="fire">🔥 ×${multOf(p.str, true)}</span>` : ""}<span class="sc">${p.score || 0}</span></div>`).join("");
  }

  /* ---------- contrarreloj y carrera: ranking en directo ---------- */
  const mkTxt = p => p.pj ? (p.score || 1000) + " €" : p.na || p.cor || p.wr ? `✔ ${p.cor || 0} · ${t("arSinC")}` : "—";      // 📰 solo con cuenta: los demás contestan sin puestos
  function renderFreeHost(g) {
    const el = $("hBody"), JV = JGS(g); if (JV) return JV.profe(ARX, g, el, { termina: async () => { if (await confirmBox(t("endNowConfirm"), t("endNow"))) endGame(); } });
    if (!el.querySelector("#fRank")) {
      el.innerHTML = `<div id="bigClock"></div>${g.mod === "boss" ? `<div id="bossBox"></div>` : ""}${AR2(g) ? `<div id="arProf"></div>` : ""}<div id="liveWrap"><div id="fRank"></div><div><h2>📣 ${esc(t("liveFeed"))}</h2><div id="dFeed"></div><div id="fBtns"></div></div></div>`;
      const btns = $("fBtns"), mk = (txt, cls, fn) => { const b = document.createElement("button"); b.className = "btn " + cls; b.style.width = "100%"; b.style.marginTop = "10px"; b.textContent = txt; b.onclick = fn; btns.append(b); return b; };
      if (g.troll || g.bt) mk("💣 " + t("fireEvent"), "acc", () => fireEvent());
      if (g.mod === "boss" && g.boss.ctrl === "teacher") bossButtons(btns);
      mk("🏁 " + t("endNow"), "bad", async () => { if (await confirmBox(t("endNowConfirm"), t("endNow"))) endGame(); });
    }
    const race = g.rit === "race", N = goalOf(g);
    if (g.mod === "teams") {
      const tr = teamRank(g), mx = Math.max(1, ...tr.map(x => race ? x.prog : x.avg));
      $("fRank").innerHTML = tr.map((x, i) => `<div class="rk" style="border-left:8px solid ${TEAM_COL[x.i][0]}"><div class="bar" style="width:${Math.round(100 * (race ? x.prog : x.avg) / mx)}%"></div><span class="pos">${i + 1}.º</span><span class="nm">${TEAM_COL[x.i][1]} ${esc(teamName(x.i))} <small class="muted">(${x.mem.length})</small></span><span class="sc">${race ? x.prog : x.avg}</span></div>`).join("");
    } else {
      const list = rankOf(g, curPlayers()), mx = race ? N : Math.max(1, ...list.map(p => p.score || 0));
      $("fRank").innerHTML = list.map((p, i) => { const v = race ? (p.prog || 0) : (p.score || 0);
        return `<div class="rk"><div class="bar" style="width:${Math.round(100 * v / mx)}%"></div><span class="pos">${i + 1}.º</span>${avImg(p.av)}<span class="nm">${esc(p.name)}</span><button class="btn icon small rkpm" data-pm="${esc(p.uid)}" aria-label="${esc(t("actions"))}">⋯</button>
          ${p.fin ? `<span class="done">✔ ${esc(t("finished"))}</span>` : (g.combo && (p.str || 0) >= 3 ? `<span class="fire">🔥 ×${multOf(p.str, true)}</span>` : "")}<span class="sc">${race ? `${v}/${N}` : g.gm === "mercado" ? mkTxt(p) : v}</span></div>`; }).join("") || `<p class="muted">${esc(t("roomWaiting"))}</p>`;
    }
    if (g.mod === "boss") renderBossBox(g); arProfe(g);
    renderFeedHost();
  }
  const feedTxt = x => x.k && x.v && typeof x.v === "object" && t(String(x.k)) !== String(x.k) ? t(String(x.k), x.v) : String(x.txt || "");
  function renderFeedHost() {
    const f = $("dFeed"); if (!f) return;
    const all = ents(R().feed).sort((a, b) => b[1].t - a[1].t);
    f.innerHTML = all.slice(0, 8).map(([, x]) => `<div>${esc(feedTxt(x))}</div>`).join("");
    if (H.seenFeed === null) { H.seenFeed = new Set(all.map(x => x[0])); return; }
    all.forEach(([id, x]) => { if (H.seenFeed.has(id)) return; H.seenFeed.add(id); if (x.big && B.now() - x.t < 8000) announce(esc(feedTxt(x))); });
  }

  /* ---------- modo troleo: eventos para todos ---------- */
  const EVTS = { ...JAMS, lluvia: "🌧" };
  function fireEvent(type, label, by, byName) {
    type = type || pick(Object.keys(EVTS)); const now = B.now(), dur = type === "lluvia" ? 20000 : (type === "terremoto" || type === "apagon" ? 10000 : 8000);
    const lk = Array.isArray(label) ? label : ["ev_" + type, null], ev = { id: rid(), type, at: now, until: now + dur, label: t(lk[0], lk[1] || undefined), lk: lk[0], lv: lk[1] || null }; if (by) { ev.by = by; ev.byName = by === "prof" ? t("mdTeacher") : byName || ""; }        // v0.42-b1.2: clave y datos, para que cada móvil lo lea en su idioma
    B.update(`rooms/${PIN()}/game`, { ev });
    announce(`${EVTS[type]} ${esc(ev.label)}${ev.byName ? `<small>${esc(t("evBy", { name: ev.byName }))}</small>` : ""}`);
  }

  /* ---------- reloj del profesor (cada 250 ms) ---------- */
  function hostTick() {
    const g = G(); if (!g || g.st !== "play" || g.gm === "video" || !me() || me().anon) return;
    const now = B.now(), pl = curPlayers();
    try {
      if (g.mod === "duel" || g.mod === "ko") return duelTick(g, EN(g));
      if (g.pz) { const ck = $("dClock") || $("bigClock"); if (ck) ck.textContent = "⏸ " + t("jgPausedT"); return; }      // 14D: pausa (los relojes se corren al reanudar)
      if (g.troll) trollTick(g, now, pl);
      if (g.mod === "boss") bossTick(g, now, pl);
      if (g.rit === "dir") {
        const c = g.cur; if (!c) return; const clk = $("dClock");
        if (now < c.openAt) { if (clk) clk.textContent = t("startsIn", { s: Math.ceil((c.openAt - now) / 1000) }); return; }
        if (c.st === "open") {
          if (clk) clk.textContent = c.closeAt ? "⏱ " + Math.ceil(Math.max(0, c.closeAt - now) / 1000) : "";
          const nA = Object.keys(((R().live || {})[c.k]) || {}).filter(u => pl.some(p => p.uid === u)).length;
          if ((c.closeAt && now >= c.closeAt + 300) || (pl.length > 0 && nA >= pl.length)) closeQ();
          if (H.voiceK !== c.k && g.voice && g.qs[c.k].sp) { H.voiceK = c.k; say(g.qs[c.k].sp); }
        } else if (clk) clk.textContent = "";
        return;
      }
      const bc = $("bigClock");
      if (g.startAt && now < g.startAt) { if (bc) bc.textContent = t("startsIn", { s: Math.ceil((g.startAt - now) / 1000) }); return; }
      if (JG(g)) { const J = JGS(g); if (J) { if (J.tic(ARX, g, now)) endGame(); return; } if (now >= g.endAt && now < g.endAt + 25000) return; }      // 🏀: al acabar el tiempo se espera la última pregunta de cada uno
      if (g.rit === "time") { if (bc) bc.textContent = "⏱ " + fmt(g.endAt - now); if (now >= g.endAt + 1500) endGame(); }
      else { const done = pl.filter(p => scOf(p.uid).fin).length; if (bc) bc.textContent = `🏁 ${fmt(now - g.startAt)} · ${t("doneN", { n: done, total: pl.length })}`; if (pl.length && done === pl.length) endGame(); }
    } catch (e) { console.warn(e); }
  }
  setInterval(hostTick, 250);
  function trollTick(g, now, pl) {                    // b7: 🌀 Interferencias automáticas: una cada 80–100 s y nunca dos a menos de 60 s (los hitos cuentan)
    const start = g.rit === "dir" ? (g.startAt || (g.cur && g.cur.openAt) || now) : g.startAt; if (!start || now < start) return;
    const gap = () => 80000 + Math.random() * 20000, free = () => now - (H.lastEv || 0) >= 60000;
    const auto = (type, label) => { fireEvent(type, label); H.lastEv = now; H.nextEv = Math.max(H.nextEv || 0, now + gap()); };
    if (!H.nextEv) H.nextEv = start + gap();
    if (now >= H.nextEv && free()) { fireEvent(); H.lastEv = now; H.nextEv = now + gap(); }
    const S = pl.map(p => scOf(p.uid)), c = S.reduce((a, s) => a + (s.cor || 0), 0), w = S.reduce((a, s) => a + (s.wr || 0), 0);
    if (!H.miles.p90 && c + w >= 20 && c / (c + w) >= .9 && free()) { H.miles.p90 = 1; auto("lluvia", ["ev90"]); }
    const st = pl.find(p => (scOf(p.uid).str || 0) >= 10); if (!H.miles.r10 && st && free()) { H.miles.r10 = 1; auto(pick(["terremoto", "nieve", "espejo"]), ["ev10", { name: st.name }]); }
    if (g.rit === "time" && !H.miles.last && g.endAt && g.endAt - now <= 60000 && g.endAt - now > 0 && free()) { H.miles.last = 1; auto("lluvia", ["evLast"]); }
    // eventos que lanzan los alumnos
    const pe = ents(R().pev); if (H.seenPe === null) H.seenPe = new Set(pe.map(x => x[0]));
    pe.forEach(([id, x]) => { if (H.seenPe.has(id)) return; H.seenPe.add(id); if (now - x.t < 20000) fireEvent(x.type, null, x.by, x.name); });
  }

  /* ===================== CLASE VS JEFE ===================== */
  /* Vida del jefe = hp + curaciones − daño de la clase (suma de los puntos de los aciertos; con escudo, la mitad).
     Vida de la clase = 100 − ataques del jefe. El jefe ataca después de cada pregunta (dirigido) o cada 20 s (contrarreloj):
     cuantos más fallos, más fuerte. La máquina usa además escudo, curación y furia al azar; si lo controla el profesor, los usa él. */
  const BOSS_A = { easy: [12, 1, .15], med: [16, 2, .25], hard: [20, 3, .35] };
  const bossDmg = () => vals(R().sc).reduce((a, s) => a + (s.dmg || 0), 0);
  const bossHP = g => Math.max(0, (g.boss.hp || 0) + (g.boss.hl || 0) - bossDmg());
  const classHP = g => Math.max(0, (g.boss.chp || 100) - (g.boss.cd || 0));
  function bossLog(txt) { B.update(`rooms/${PIN()}/game/boss/log`, { [rid()]: { t: B.now(), txt } }); }
  function bossAbility(kind, g) {
    const b = g.boss, now = B.now(), upd = {};
    if (kind === "shield") { upd.shU = now + (g.rit === "dir" ? ((g.timer || 20) * 1000 + 6000) : 20000); bossLog("🛡 " + t("bShield")); }
    if (kind === "heal") { if ((b.heals || 0) >= 2) return toast(t("bHealMax"), true); upd.hl = (b.hl || 0) + Math.round(b.hp * .12); upd.heals = (b.heals || 0) + 1; bossLog("💚 " + t("bHeal")); }
    if (kind === "fury") { upd.fu = 1; bossLog("😡 " + t("bFury")); }
    if (kind === "attack") { const a = 8 + Math.round(Math.random() * 7); upd.cd = (b.cd || 0) + a; bossLog("⚔️ " + t("bAttack", { n: a })); }
    B.update(`rooms/${PIN()}/game/boss`, upd);
    announce(`${b.emo} ${esc({ shield: "🛡 " + t("bShield"), heal: "💚 " + t("bHeal"), fury: "😡 " + t("bFury"), attack: "⚔️ " + t("bAttackShort") }[kind])}`);
  }
  function bossButtons(btns) {
    [["attack", "⚔️"], ["shield", "🛡"], ["heal", "💚"], ["fury", "😡"]].forEach(([k, e]) => { const b = document.createElement("button"); b.className = "btn"; b.textContent = e + " " + t("bb_" + k); b.onclick = () => bossAbility(k, G()); btns.append(b); });
    const g = G(); if (g && g.bt) bossTrollButtons(btns);
  }
  /* 7C: el profesor-jefe trolea a la clase: interferir a uno, robar al líder, lluvia de puntos (el evento para todos ya sale con «Lanzar evento») */
  function bossTrollButtons(btns) {
    const cool = () => { if (B.now() - (H.btAt || 0) < 5000) { toast(t("btWait"), true); return false; } H.btAt = B.now(); return true; };
    const fxTo = (uid, o) => B.push(`rooms/${PIN()}/fx/${uid}`, { ...o, from: (G().boss || {}).name || "👹", at: B.now() });
    const pickPlayer = async (title, fn) => {
      const pl = curPlayers().sort((a, b) => (scOf(b.uid).score || 0) - (scOf(a.uid).score || 0)); if (!pl.length) return toast(t("btNobody"), true);
      const r = await openModal(`<h2>${esc(title)}</h2><div class="tgts">${pl.map(p => `<button class="btn" data-pu="${esc(p.uid)}">${esc(p.name)} <small>${scOf(p.uid).score || 0} ${esc(t("pts"))}</small></button>`).join("")}</div><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button></div>`,
        { onOpen: (m, done) => m.querySelectorAll("[data-pu]").forEach(b => b.onclick = () => done(b.dataset.pu)) });
      if (r && cool()) fn(r);
    };
    const add = (txt, fn) => { const b = document.createElement("button"); b.className = "btn"; b.textContent = txt; b.onclick = fn; btns.append(b); };
    add("🎯 " + t("btJamOne"), () => pickPlayer(t("btJamOne"), uid => { const j = pick(Object.keys(JAMS)); fxTo(uid, { t: "jam", kind: j }); const n = (curPlayers().find(p => p.uid === uid) || {}).name || ""; B.push(`rooms/${PIN()}/feed`, { t: B.now(), txt: `${JAMS[j]} ${t("btFeedJam", { b: n, j: t("jam_" + j) })}` }); toast(`${JAMS[j]} ${n}`); }));
    add("💰 " + t("btSteal"), () => { const g = G(), top = curPlayers().filter(p => (scOf(p.uid).score || 0) > 0).sort((a, b) => (scOf(b.uid).score || 0) - (scOf(a.uid).score || 0))[0];
      if (!top) return toast(t("btNobody"), true); if (!cool()) return;
      const amt = Math.round((scOf(top.uid).score || 0) * .2); fxTo(top.uid, { t: "steal", amount: amt });
      B.push(`rooms/${PIN()}/feed`, { t: B.now(), txt: "💰 " + t("btFeedSteal", { b: top.name, n: amt }), big: true }); });
    add("🌧 " + t("btRain"), () => { if (cool()) fireEvent("lluvia"); });
  }
  function bossTurn(g, wf) {
    const [A, base, p] = BOSS_A[g.boss.diff] || BOSS_A.med; let a = Math.round(A * wf + base); if (g.boss.fu) a *= 2;
    B.update(`rooms/${PIN()}/game/boss`, { cd: (g.boss.cd || 0) + a, fu: 0 });
    bossLog(`💥 ${t("bHits", { n: a })}${g.boss.fu ? " (😡)" : ""}`); if (g.sfx) sfx("hit");
    if (g.boss.ctrl === "cpu" && Math.random() < p) setTimeout(() => { const gg = G(); if (gg && gg.id === g.id && gg.st === "play" && gg.boss) bossAbility(pick(gg.boss.heals >= 2 ? ["shield", "fury"] : ["shield", "heal", "fury"]), gg); }, 1500);
  }
  function bossTick(g, now, pl) {
    if (!g.boss || g.boss.hp == null) return;
    const start = g.rit === "dir" ? (g.cur && g.cur.openAt) : g.startAt; if (!start || now < start) return;
    const endSame = () => { const gg = G(); if (gg && gg.id === g.id) endGame(); };          // v0.11: solo si sigue siendo la misma partida
    if (bossHP(g) <= 0 && !H.bossEnd) { H.bossEnd = 1; B.update(`rooms/${PIN()}/game/boss`, { res: "win" }); setTimeout(endSame, 2500); return; }
    if (classHP(g) <= 0 && !H.bossEnd) { H.bossEnd = 1; B.update(`rooms/${PIN()}/game/boss`, { res: "lose" }); setTimeout(endSame, 2500); return; }
    if (g.rit === "dir") {
      const c = g.cur; if (!c || c.st !== "closed" || H.bossK === c.k) return; H.bossK = c.k;
      const live = ((R().live || {})[c.k]) || {}, n = Math.max(1, pl.length), ok = pl.filter(p => live[p.uid] && live[p.uid].ok).length;
      bossTurn(g, 1 - ok / n);
    } else {
      if (!H.bossTurn) { H.bossTurn = now + 20000; H.bossBase = pl.map(p => scOf(p.uid)).reduce((a, s) => [a[0] + (s.cor || 0), a[1] + (s.wr || 0)], [0, 0]); return; }
      if (now < H.bossTurn) return;
      const cur = pl.map(p => scOf(p.uid)).reduce((a, s) => [a[0] + (s.cor || 0), a[1] + (s.wr || 0)], [0, 0]);
      const dc = cur[0] - H.bossBase[0], dw = cur[1] - H.bossBase[1]; H.bossBase = cur; H.bossTurn = now + 20000;
      bossTurn(g, dc + dw ? dw / (dc + dw) : .5);
    }
  }
  function bossBarsHTML(g, big) {
    const b = g.boss, hp = bossHP(g), max = Math.max(1, (b.hp || 1) + (b.hl || 0)), ch = classHP(g), sh = b.shU && B.now() < b.shU;
    return `<div class="boss${big ? " big" : ""}"><div class="bemo${sh ? " shield" : ""}${b.fu ? " fury" : ""}">${esc(b.emo)}</div>
      <div class="bbars"><div class="bname">${esc(b.name)}${sh ? " 🛡" : ""}${b.fu ? " 😡" : ""}</div>
        <div class="hpbar"><div class="hpf hb" style="width:${Math.round(100 * hp / max)}%"></div><span>${hp} / ${max}</span></div>
        <div class="bname">🛡 ${esc(t("theClass"))}</div>
        <div class="hpbar"><div class="hpf hc" style="width:${ch}%"></div><span>${ch} / 100</span></div></div></div>`;
  }
  function renderBossBox(g) {
    const box = $("bossBox"); if (!box || !g.boss || g.boss.hp == null) return;
    const hp = bossHP(g);
    box.innerHTML = bossBarsHTML(g, true) + `<div class="blog">${ents(g.boss.log).sort((a, b) => b[1].t - a[1].t).slice(0, 3).map(([, x]) => `<span>${esc(x.txt)}</span>`).join("")}</div>`;
    if (H.lastBossHP != null && hp < H.lastBossHP) { const e = box.querySelector(".bemo"); if (e) { e.classList.add("hit"); } }
    H.lastBossHP = hp;
  }

  /* ===================== ALUMNO: jugar (todos contra todos, equipos, liga y jefe) ===================== */
  let PS = null;
  const isTroll = () => PS && PS.g.troll;                                        // b7: troll = 🌀 Interferencias (solo eventos; sin cofres)
  const isPick = () => PS && PS.g.pick;                                          // b7: 🎁 Pick a Box (cajas tras cada acierto)
  const pIn = () => $("sPlay").classList.contains("on");
  function psNode() { return { score: PS.score, cor: PS.cor, wr: PS.wr, str: PS.str, best: PS.best, prog: PS.solved.size, ms: PS.ms, na: PS.na, fin: PS.fin || null, hit: PS.hit || null, dmg: PS.dmg || 0, ...(PS.mu != null ? { mu: PS.mu } : {}), ...(PS.jg ? { jg: PS.jg } : {}), name: PS.name }; }
  const saveMe = () => B.update(`rooms/${PS.pin}/sc/${PS.uid}`, psNode());
  /* v0.42-b1.2: el aviso lleva la clave (k) y los datos (v), y cada pantalla lo escribe en su idioma; txt se queda para una web anterior */
  const feed = (k, v, big) => B.push(`rooms/${PS.pin}/feed`, { t: B.now(), txt: t(k, v), k, v, big: !!big });
  function psRank() {
    const S = PS.S || {}, players = ents(PS.players).filter(([uid, p]) => p && p.name && !p.rej && !lateOut(PS.g, uid)).map(([uid, p]) => ({ uid, ...p, ...(S[uid] || {}) }));
    const race = PS.g.rit === "race";
    return players.sort((a, b) => { if (race) { const fa = a.fin || Infinity, fb = b.fin || Infinity; if (fa !== fb) return fa - fb; if ((b.prog || 0) !== (a.prog || 0)) return (b.prog || 0) - (a.prog || 0); } return (b.score || 0) - (a.score || 0) || (b.cor || 0) - (a.cor || 0); });
  }
  async function startPlayer(pin, g) {
    stopPlayer();
    const uid = me().uid;
    PS = { pin, uid, gid: g.id, g, name: V.myName(), score: 0, cor: 0, wr: 0, str: 0, best: 0, ms: 0, na: 0, fin: null, hit: null, dmg: 0, wrongStreak: 0,
      solved: new Set(), queue: [], q: null, k: null, st: null, busy: false, over: false, S: {}, players: {}, tick: null, started: false, bins: { aguda: [], llana: [], esdrujula: [] },
      applied: new Set(), pending: null, shownK: null, log: [], qStart: 0, lluviaUntil: 0, token: false, fxDone: new Set(), evDone: null, practice: null, lastPts: 0, offs: [],
      dp: dopaFor(g.gm, g.troll) ? newDopa() : null, sid: "", wh: {}, paused: false };
    IMGS.pin = pin; IMGS.src = null; IMGS.aud = null; IMGS.iv = undefined; try { IMGS.owner = await B.get(`rooms/${pin}/owner`) || ""; } catch (e) {}
    vqStudentEnv();                                                             // 14D: imágenes y audios de la pieza común desde la sala
    try {
      const mine = await B.get(`rooms/${pin}/sc/${uid}`); if (mine) Object.assign(PS, { score: mine.score || 0, cor: mine.cor || 0, wr: mine.wr || 0, str: mine.str || 0, best: mine.best || 0, ms: mine.ms || 0, na: mine.na || 0, fin: mine.fin || null, dmg: mine.dmg || 0, ...(mine.mu != null ? { mu: mine.mu } : {}), ...(mine.jg ? { jg: mine.jg } : {}) });
      const prev = await B.get(`rooms/${pin}/ans/${uid}`);
      if (prev) Object.keys(prev).sort().forEach(id => { const a = prev[id]; const q = a.k != null ? g.qs[a.k] : null;
        if (a.ok && a.k != null && g.rit === "race") PS.solved.add(a.k);
        if (a.k != null && g.rit === "dir") PS.applied.add(a.k);
        if (q) PS.log.push({ q, k: a.k, given: parseGv(q, a.gv), gt: a.g, ok: !!a.ok, ms: a.ms || 0, pi: !!a.pi }); });
      if (g.rob && g.rit === "race" && mine) ponProg(mine.prog || 0);            // v0.45-b2: al recargar vuelven también las zancadas robadas
    } catch (e) { console.error(e); }
    if (PS.dp && me().stu) { try { const m = await B.get("uidmap/" + uid); if (m && m.sid && PS) PS.sid = m.sid; } catch (e) {} }     // cromos de clase con perfil (Fase 5D)
    PS.pk = QG.picker(g.qs);                                     // sorteo por alumno (Fase 4); tras recargar se reconstruye con lo ya contestado
    PS.log.forEach(x => { const k = g.qs.indexOf(x.q); if (k >= 0) PS.pk.replay(k, x.ok); });
    PS.offs.push(B.on(`rooms/${pin}/sc`, v => { if (!PS) return; PS.S = v || {}; hud(); }));
    PS.offs.push(B.on(`rooms/${pin}/players`, v => { if (!PS) return; PS.players = v || {}; hud(); }));
    if (window.INF) PS.offs.push(INF.escucha(pin, uid));                         // v0.46-b5: 💬 comentarios del profe al acabar
    PS.offs.push(B.on(`rooms/${pin}/fx/${uid}`, v => handleFx(v || {})));        // 14D: siempre (🎭 el profesor puede trolear a mano aunque el troleo esté apagado)
    (g.imgs || []).forEach(id => qImg(id));                      // se descargan al empezar (y se guardan en el navegador)
    show("sPlay"); if (window.JUG) JUG.cierra(); if (AR2(g)) AV(); $("pTop").innerHTML = `<div id="hud"><span id="hScore"></span><span id="hMult" class="mult" style="display:none"></span><span id="hEn"></span><span id="hPos"></span><span id="hClock"></span></div><div id="hExtra"></div>`;
    $("pBody").innerHTML = `<div id="pWait" class="center" style="min-height:60vh"><h1>👋 ${esc(PS.name)}</h1><p class="muted" style="font-size:var(--t18)">${esc(t("getReady"))}</p></div>
      <div id="pGame" style="display:none">${AR2(g) ? `<div id="arAl"></div>` : ""}<div id="qBox"></div><div id="qFeedback"></div></div><div id="pEnd" style="display:none"></div>`;
    PS.tick = setInterval(playerTick, 200);
    onGameUpdate(g);
  }
  function arAlumno() { if (PS && !PS.ar && !PS.sinC && AR2(PS.g) && ARV && $("arAl")) { if (GAMES[PS.g.gm].cuenta && !JUG._.sid) { PS.sinC = true; $("arAl").innerHTML = `<p class="arsin">🔒 ${esc(t("arMkSin"))}</p>`; return; } } else return; if (JG(PS.g)) { const J = JGS(PS.g); if (!J) return; PS.ar = J.alumno(ARX, $("arAl"), PS.g); if (PS.fxV) handleFx(PS.fxV); return; } PS.ar = ARV.alumno($("arAl"), PS.g); }
  /* monedas al acabar (tope semanal en js/jugador.js): por jugar de verdad (3 respuestas o más) y por el resultado */
  const paga = n => { if (window.JUG && JUG._.sid) JUG.premia(n).then(x => { if (x) gtoast(`+${x} 🪙`, "good"); }); };
  function arPremio(g) {
    if (!PS || PS.prem || !AR2(g) || PS.na < 3) return; PS.prem = true; const i = psRank().findIndex(p => p.uid === PS.uid), b = g.boss || {};
    paga(g.gm === "mercado" ? (PS.sinC ? 0 : Math.max(3, Math.min(10, Math.round((PS.score - 1000) / 100)))) : g.mod === "boss" ? (b.res === "win" ? 8 : 4) : [10, 8, 6][i] || 4);
  }
  function stopPlayer() {
    if (!PS) return; if (PS.ar) PS.ar.fin(); clearInterval(PS.tick); PS.offs.forEach(u => { try { u(); } catch (e) {} }); closeChest(); $("gCount").classList.remove("on"); $("gFlash").classList.remove("on");
    document.body.className = document.body.className.replace(/\bfx-\S+/g, "").trim(); PS = null; SEQ.quita();
    ["gWheel", "gPause"].forEach(id => { const e = $(id); if (e) e.classList.remove("on"); }); vqRestoreEnv();
  }
  /* cada cambio de rooms/{pin}/game llega aquí */
  function onGameUpdate(g) {
    if (!PS) return; const prevCur = PS.g.cur; PS.g = g; setTC(g.tc);
    arAlumno(); if (g.st === "end") { arPremio(g); return finalScreen(); }
    pauseUI(g);
    if (g.ev) handleEvent(g.ev);
    if (g.rit === "dir" && JSON.stringify(prevCur) !== JSON.stringify(g.cur)) dirPlayer();
    hud();
  }
  function hud() {
    if (!PS || !$("hScore") || PS.practice) return;
    const g = PS.g, race = g.rit === "race"; if (PS.ar) PS.ar.estado(g);
    const hide = showOf(g) === "none";
    $("hScore").textContent = g.gm === "mercado" ? (PS.sinC ? `✔ ${PS.cor}` : `💶 ${PS.score || 1000} €`) : hide ? `📨 ${PS.cor + PS.wr}` : race ? `✔ ${PS.vs != null ? PS.vs : PS.solved.size}/${goalOf(g)}` : `${PS.ve != null ? PS.ve : PS.score} ${t("pts")}`;
    const m = hide ? 1 : multOf(PS.str, g.combo) * (B.now() < PS.lluviaUntil ? 2 : 1);
    $("hMult").style.display = m > 1 ? "" : "none"; $("hMult").textContent = `🔥 ×${m}`;
    let pos = "";
    if (g.mod === "teams" && g.teams) {
      const S = PS.S, tm = g.tm || {}, my = tm[PS.uid]; const L = ents(g.teams).map(([tid, x]) => { const mem = Object.keys(tm).filter(u => tm[u] === tid && PS.players[u]); const tot = mem.reduce((a, u) => a + ((S[u] || {}).score || 0), 0); return { tid, i: x.i, avg: mem.length ? tot / mem.length : 0 }; }).sort((a, b) => b.avg - a.avg);
      const i = L.findIndex(x => x.tid === my); pos = i >= 0 ? `${TEAM_COL[L[i].i][1]} ${i + 1}.º/${L.length}` : "";
    } else if (g.mod !== "boss") { const L = psRank(), i = L.findIndex(p => p.uid === PS.uid); pos = i >= 0 ? t("posOf", { n: i + 1, total: L.length }) : ""; }
    if (PS.ve == null) $("hPos").textContent = hide ? "" : pos;                     // 🏀: el puesto tampoco se adelanta a la canasta
    const en = $("hEn"); if (en) { const h = enHTML(PS.dp); if (en._h !== h) { en.innerHTML = h; en._h = h; } }
    const ex = $("hExtra");
    if (AR2(g) && g.mod === "boss" && PS.ar) ex.innerHTML = PS.ar.barra(g);
    else if (g.mod === "boss" && g.boss && g.boss.hp != null) { const b = g.boss, dmg = vals(PS.S).reduce((a, s) => a + (s.dmg || 0), 0), hp = Math.max(0, b.hp + (b.hl || 0) - dmg), max = b.hp + (b.hl || 0), ch = Math.max(0, (b.chp || 100) - (b.cd || 0));
      ex.innerHTML = `<div class="boss mini"><div class="bemo${b.shU && B.now() < b.shU ? " shield" : ""}">${esc(b.emo)}</div><div class="bbars"><div class="hpbar"><div class="hpf hb" style="width:${Math.round(100 * hp / Math.max(1, max))}%"></div><span>${hp}</span></div><div class="hpbar"><div class="hpf hc" style="width:${ch}%"></div><span>🛡 ${ch}</span></div></div></div>`; }
    else if (g.mod === "teams") { const tid = (g.tm || {})[PS.uid]; ex.innerHTML = tid && g.teams[tid] ? `<div class="tbadge big" style="background:${TEAM_COL[g.teams[tid].i][0]}">${TEAM_COL[g.teams[tid].i][1]} ${esc(teamName(g.teams[tid].i))}</div>` : ""; }
    else ex.innerHTML = "";
  }
  function playerTick() {
    if (!PS || PS.practice) return;
    if (PS.token) { const b = $("gEvBtn"); if (b) b.style.display = (PS.g.st === "play" && !PS.over) ? "" : "none"; }
    const g = PS.g; if (g.st !== "play" || PS.over) return;
    if (PS.paused) { $("hClock").textContent = "⏸"; return; }                     // 14D: pausa del profesor
    const now = B.now(), startAt = g.rit === "dir" ? ((g.cur && g.cur.openAt) || 0) : g.startAt;
    if (startAt && now < startAt && (g.rit !== "dir" || (g.cur && g.cur.k === 0))) { const c = $("gCount"); c.classList.add("on"); c.textContent = Math.ceil((startAt - now) / 1000); return; }
    $("gCount").classList.remove("on");
    if (g.rit === "dir") {
      const c = g.cur; if (c && c.st === "open") { if (PS.shownK !== c.k) dirPlayer(); $("hClock").textContent = c.closeAt ? "⏱ " + Math.ceil(Math.max(0, c.closeAt - now) / 1000) : ""; } else $("hClock").textContent = "";
      return;
    }
    if (!PS.started) { if (AR2(g) && !PS.ar && !PS.sinC && arWait && now - startAt < 8000) return; PS.started = true; $("pWait").style.display = "none"; $("pGame").style.display = ""; if (PS.fin) return waitOthers(); nextQ(); }
    if (g.rit === "time") { $("hClock").textContent = "⏱ " + fmt(g.endAt - now); if (now >= g.endAt && PS.ar && PS.ar.bocina) return PS.ar.bocina(); if (now >= g.endAt) { PS.over = true; closeChest(); waitMsg("⏰ " + t("timeUp"), t("waitResults")); } }
    else $("hClock").textContent = "🏁 " + fmt(now - g.startAt);
  }
  function waitMsg(title, msg) { $("pGame").style.display = "none"; $("pWait").style.display = ""; $("pWait").innerHTML = `<h1>${esc(title)}</h1><p class="muted" style="font-size:var(--t18)">${esc(msg)}</p>`; }
  /* ---------- puntos ---------- */
  const boost = () => B.now() < PS.lluviaUntil ? 2 : 1;
  const tmOf = q => PS && PS.g && PS.g.tov != null ? PS.g.tov : q.tm;               // 14D: tiempo cambiado en ⚙ (g.tov)
  /* b5 (H6): 🗂 Clasifica con tablero: si no está todo bien, puntos proporcionales (Classic y Ruleta; en los duelos, todo o nada) */
  const fracOf = (q, given) => { try { return q && q.t === "vq" && q.I.tipo === "clasifica" && q.I.tab && given ? (VQ.corregir(q.I, given, { tc: TC }).frac || 0) : 0; } catch (e) { return 0; } };
  function ptsFor(q, ok, ms, x2, given) {
    if (PS.g.gm === "mercado") return 0;                                         // Fase 19: la puntuación es lo que vale su puesto
    if (JG(PS.g)) return ok ? 2 : 0;                                             // 🏀 sin las jugadas (no se han podido bajar): 2 puntos por acierto
    if (!ok) { const fr = fracOf(q, given); if (fr > 0) { const g = PS.g, xx = (x2 ? 2 : 1) * (g.rit !== "race" && q.pt > 1 ? q.pt : 1), base = g.rit === "dir" ? 1000 : 100; return Math.round(base * fr * xx); } }
    const g = PS.g, tf = QG.isTF(q.t) || (q.t === "vq" && q.I.tipo === "vf"), xx = (x2 ? 2 : 1) * (g.rit !== "race" && q.pt > 1 ? q.pt : 1);     // 14D: ×2 / 👑 ×3 de la pregunta
    if (g.rit === "dir") {
      const lim = (tmOf(q) || g.timer || 20) * 1000, base = g.speed ? Math.round(500 + 500 * Math.max(0, 1 - ms / lim)) : 1000;
      if (ok) return Math.round(base * multOf(PS.str, g.combo) * boost() * xx * (tf ? .5 : 1));
      return tf ? -Math.round((g.speed ? 750 : 1000) * .5) : 0;
    }
    const base = 100 + (g.speed ? Math.round(50 * Math.max(0, 1 - ms / 8000)) : 0);
    if (ok) return Math.round(base * multOf(PS.str, g.combo) * boost() * xx * (tf ? .5 : 1));
    return tf ? -Math.round((g.speed ? 125 : 100) * .5) : 0;
  }
  function applyPts(pts) {
    PS.score = Math.max(0, PS.score + pts); PS.lastPts = pts;
    if (PS.g.mod === "boss" && pts > 0) { const b = PS.g.boss || {}, d = Math.round(pts * (b.shU && B.now() < b.shU ? .5 : 1)); PS.dmg += d; return d; }
    return 0;
  }
  /* b7 · 🎁 Pick a Box: al fallar se pierde el 5 % de los puntos (nunca por debajo de 0); sin contestar no resta */
  function pickFail() { if (!isPick() || !(PS.score > 0)) return 0; const n = Math.max(1, Math.round(PS.score * .05)); PS.score = Math.max(0, PS.score - n); gtoast(`💸 ${esc(t("b7Fail5", { n }))}`, "bad"); return n; }
  function logAnswer(q, given, ok, ms, k, nr, pi) {                                  // b4: nr = no contestó (ritmo dirigido) → casilla gris del informe
    const gt = nr ? "" : givenOf(q, given, PS.st); pi = !ok && !nr && !!(pi || soloPista(q, given, PS.st)); PS.log.push({ q, k, given, gt, ok, ms, pi }); PS.ms += ms; PS.na++;
    const gv = packGv(q, given);
    B.push(`rooms/${PS.pin}/ans/${PS.uid}`, { k: k ?? null, l: q.lbl || q.t, ok, g: gt, ms, gv, ...(nr ? { nr: true } : {}), ...(pi ? { pi: 1 } : {}), ...(PS.wh && PS.wh[k] > 1 ? { w: PS.wh[k] } : {}) });
  }
  function afterStreaks(ok) {
    if (ok) PS.wrongStreak = 0; else PS.wrongStreak++;                           // b7: sin fichas de racha ni de venganza
  }
  /* ---------- mostrar una pregunta ---------- */
  function showQ(q) {
    PS.q = q; PS.busy = false; PS.st = { ans: null, bins: PS.bins };
    if (PS.dp && !PS.practice) dopaPrep(PS.dp, q, PS.st, PS.k);
    $("qFeedback").className = ""; $("qFeedback").innerHTML = "";
    renderQ($("qBox"), q, PS.st, { interactive: true, voice: PS.g.voice, noHint: PS.g.pistas === false, onPick: ans => { PS.st.ans = ans; submit(); } });
    PS.qStart = B.now(); qTimerStart(q);
    if (q.sp && (PS.g.voice || q.t === "dict" || q.t === "repetir")) say(q.sp);
    hud();
  }
  /* 7B: cuenta atrás de la pregunta (contrarreloj y carrera; en dirigido manda el reloj del profesor). Al agotarse = fallo con solución */
  function qTimerStop() { if (PS) { clearTimeout(PS.qT); PS.qT = 0; } const b = $("qTimeBar"); if (b) b.remove(); }
  function qTimerStart(q, remMs) {
    qTimerStop(); const g = PS.g, tm = tmOf(q) || (PS.ar && PS.ar.limite ? PS.ar.limite() : 0); if (!tm || g.rit === "dir" || PS.practice) return;
    const tot = tm * 1000, rem = remMs != null ? Math.max(0, remMs) : tot, w0 = Math.round(100 * rem / tot);
    const box = $("qBox"); box.insertAdjacentHTML("beforebegin", `<div class="lockbar" id="qTimeBar" style="background:var(--hu)"><div class="cbar" style="background:var(--sel);width:${w0}%;transition:width ${rem / 1000}s linear"></div></div>`);
    const f = $("qTimeBar").firstChild; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = "0%"; }));
    PS.qEnd = B.now() + rem;
    PS.qT = setTimeout(() => { if (!PS || PS.busy || PS.over || PS.q !== q || PS.paused) return; PS.busy = true; qTimerStop(); gtoast("⏰ " + esc(t("timeUpQ"))); freeResult(q, undefined, false); }, rem);
  }
  /* 14D · pausa del profesor (game.pz): el móvil se tapa, no se puede responder y el reloj de la pregunta se para */
  function pauseUI(g) {
    if (!PS || PS.practice) return;
    let ov = $("gPause"); if (!ov) { ov = document.createElement("div"); ov.id = "gPause"; document.body.append(ov); }
    if (g.pz && !PS.paused) {
      PS.paused = true; PS.pzAt = B.now(); ov.innerHTML = `<div class="gpbox">⏸<b>${esc(t("jgPausedT"))}</b><small>${esc(t("jgPausedH"))}</small></div>`; ov.classList.add("on");
      if (PS.qT && PS.q) { PS.qRem = Math.max(0, (PS.qEnd || 0) - B.now()); clearTimeout(PS.qT); PS.qT = 0; const b = $("qTimeBar"); if (b) { const f = b.firstChild, w = getComputedStyle(f).width; f.style.transition = "none"; f.style.width = w; } }
      else PS.qRem = null;
    } else if (!g.pz && PS.paused) {
      PS.paused = false; ov.classList.remove("on"); const d = B.now() - (PS.pzAt || B.now()); PS.qStart += d;
      if (PS.qRem != null && PS.q && !PS.busy && g.rit !== "dir") qTimerStart(PS.q, PS.qRem); PS.qRem = null;
    }
  }
  function submit() {
    if (!PS || PS.busy || !PS.q || PS.paused) return;
    qTimerStop();
    if (PS.practice) return practiceSubmit();
    if (PS.over) return;
    const q = PS.q, given = PS.st.ans;
    if (KIND(q) === "vo" && given && given.skip) { PS.busy = true; return voiceSkip(); }
    const ok = isRight(q, given, PS.st); PS.busy = true;
    if (PS.g.rit === "dir") return dirSubmit(q, given, ok);
    freeResult(q, given, ok);
  }
  function voiceSkip() {
    const g = PS.g;
    if (g.rit === "dir") { const c = g.cur; if (!c || c.st !== "open" || c.k !== PS.k) { PS.busy = false; return; }
      PS.pending = { given: { skip: true }, ok: false, ms: Math.max(0, B.now() - c.openAt), skip: true };
      B.set(`rooms/${PS.pin}/live/${c.k}/${PS.uid}`, { g: "(—)", ok: false, ms: PS.pending.ms, skip: true }); waitingCard(); return; }
    if (g.rit === "race") { PS.solved.add(PS.k); saveMe(); }
    gtoast("🙈 " + esc(t("skipped"))); if (PS.ar && PS.ar.acaba && PS.ar.acaba()) return; setTimeout(() => { if (PS && !PS.over) nextQ(); }, 500);
  }
  /* ---------- contrarreloj y carrera ---------- */
  function nextQ() {
    if (!PS || PS.over) return; const g = PS.g; if (PS.jg && PS.jg.fb && PS.ar && PS.ar.bocina) return PS.ar.bocina();      // 🏀: al recargar después de la última pregunta
    if (g.rit === "race") {
      if (PS.solved.size >= goalOf(g)) return finishRace();
      PS.k = PS.pk.next(PS.solved); if (PS.k == null) return finishRace(); showQ(g.qs[PS.k]);
    } else { const rep = JG(g) && PS.ar && PS.ar.repite ? PS.ar.repite() : -1; PS.k = rep >= 0 && g.qs[rep] ? rep : PS.pk.next(); showQ(g.qs[PS.k]); }      // ⚽: con el VAR, la pregunta fallada otra vez
  }
  async function freeResult(q, given, ok) {
    const g = PS.g, ms = Math.max(0, B.now() - PS.qStart), pw = powOf(PS.dp, PS.k), sh = showOf(g); if (PS.ar && PS.ar.juega) return juegaQ(q, given, ok, ms);
    if (ok) { PS.str++; PS.cor++; if (g.rit === "race") PS.solved.add(PS.k); }
    else { if (pw !== "shield") PS.str = 0; PS.wr++; }
    PS.pk.result(PS.k, ok);
    const wm = ok && g.wheel ? wheelPick() : 1;                                  // 14D · Ruleta: el sector sale ya; la ruleta solo lo enseña
    if (sh !== "none" && (g.wheel ? ok : PS.ar && g.gm !== "mercado")) { PS.ve = PS.score; if (g.rit === "race") PS.vs = PS.solved.size - (ok ? 1 : 0); }
    const p = PS, sigo = () => PS === p && !p.over, muestra = () => { if (p.ve != null || p.vs != null) { p.ve = p.vs = null; if (PS === p) hud(); } };      // los puntos cambian al acabar la animación, no antes
    const p0 = ptsFor(q, ok, ms, pw === "x2", given), pts = p0 > 0 ? p0 * wm : p0, dmg = applyPts(pts); if (!ok) pickFail();
    if (wm > 1) PS.wh[PS.k] = wm;
    const dr = PS.dp ? dopaAfter(PS.dp, ok, PS.k) : {};
    const cro = ok && PS.dp && PS.str > 0 && PS.str % 3 === 0 ? cromoGain(g, q, PS.sid) : null;
    if (q.t === "clasif") PS.bins[q.a].push({ w: q.w, x: !ok });
    PS.best = Math.max(PS.best, PS.str);
    logAnswer(q, given, ok, ms, PS.k);
    const finished = g.rit === "race" && PS.solved.size >= goalOf(g); if (finished) PS.fin = B.now();
    saveMe();
    if (ok && g.combo && PS.str >= 3 && PS.str % 3 === 0) feed("feedStreak", { name: PS.name, n: PS.str, m: multOf(PS.str, true) });
    if (wm > 1) feed("feedWheel", { name: PS.name, m: wm });
    if (finished) feed("feedFinished", { name: PS.name }, true);
    afterStreaks(ok); hud(); if (g.sfx && sh !== "none") sfx(ok ? "ok" : "bad");
    const after = async () => { if (!PS || PS.over) return;
      if (cro) { const c = await cro; if (!PS || PS.over) return; await showCromo(c, !PS.sid); if (!PS || PS.over) return; }
      if (PS.ar) { const p = PS; await p.ar.tras(true, ms); muestra(); if (PS !== p || p.over) return; if (finished) return finishRace(); return tocaCaja() ? openChest(() => nextQ(), p.ar.robos) : nextQ(); }
      if (isPick()) openChest(() => nextQ()); else if (dr.fill) { hud(); dopaPick(PS.dp, () => { hud(); nextQ(); }); } else nextQ(); };
    if (sh === "none") {                                                         // 14D · «mostrar si acierta» = nada: «respuesta guardada»
      renderQ($("qBox"), q, PS.st, { interactive: false }); $("qFeedback").className = "on"; $("qFeedback").innerHTML = sentHTML();
      setTimeout(() => { if (sigo()) after(); }, 1100); return;
    }
    const sub = ok ? [g.rit === "race" || g.wheel || g.gm === "mercado" ? "" : "+" + pts + (pw === "x2" ? " ✖️2" : ""), dmg && !g.wheel ? "💥 −" + dmg + " " + esc(g.boss.name) : "", g.combo && PS.str >= 3 ? "🔥 " + esc(t("streakOf", { n: PS.str })) : ""] : [pts < 0 ? String(pts) : "", dr.shield ? "🛡 " + esc(t("powShieldUsed")) : ""];
    const v = muestraResp({ q, st: PS.st, given, ok, sol: sh === "all", tarde: given === undefined, extra: sub.filter(Boolean).join(" · "), id: "qNext" }); if (!ok && sh === "all") sugPon(q, given, PS.k);
    if (!await v || !sigo()) return muestra(); $("qFeedback").className = ""; $("qFeedback").innerHTML = "";
    if (ok) { if (g.wheel) { $("qBox").innerHTML = ""; await spinWheelP(wm, `+${pts}${dmg ? " · 💥 −" + dmg : ""}`); muestra(); if (!sigo()) return; } return after(); }
    if (PS.ar && !PS.ar.siempre) { await PS.ar.falla(); muestra(); if (!sigo()) return; } sigueQ();
  }
  /* v0.46 · juegos con jugadas (js/jugadas.js): la respuesta se apunta como siempre; los puntos los pone la jugada. No cuentan para el informe */
  /* lo que ha puesto, para la franja: en las de elegir ya se ve en la propia pregunta */
  const tuya = (q, given) => given == null || ["ch", "tf"].includes(KIND(q)) || (q.t === "vq" && !VQ.ESCRIBE(q.I)) ? "" : gText(q, given).slice(0, 60);
  async function juegaQ(q, given, ok, ms) {
    const p = PS, g = p.g, racha = p.str; if (ok) { p.str++; p.cor++; } else { p.str = 0; p.wr++; }
    p.pk.result(p.k, ok); p.best = Math.max(p.best, p.str); if (q.t === "clasif") p.bins[q.a].push({ w: q.w, x: !ok });
    logAnswer(q, given, ok, ms, p.k); if (g.sfx) sfx(ok ? "ok" : "bad");
    const slip = ok && (q.t === "vq" ? vqSlip(q, given) : QG.accentSlip(q, given)), all = showOf(g) === "all";
    renderQ($("qBox"), q, p.st, { interactive: false, reveal: ok || all }); $("qFeedback").className = ""; $("qFeedback").innerHTML = "";
    p.ar.prepara(ok, q, racha, p.k); if (!await p.ar.responde({ ok, sol: !ok && all ? rText(q) : "", tuya: tuya(q, given), pista: !ok && soloPista(q, given, p.st), nota: slip ? t("accentSlip") + " " + rText(q) : "", tarde: given == null }) || PS !== p || p.over) return;      // primero la respuesta, sola; luego la jugada, sola (js/sec-jugadas.js)
    await p.ar.juega(ok, q, racha); if (PS === p && !p.over && p.g.st === "play") nextQ();
  }
  /* 14D · Ruleta en el móvil: los 8 sectores de la Pizarra (×1 ×2 ×3 ×1 ×2 ×3 ×1 ×5). wheelPick() decide el sector; spinWheelP lo enseña girando */
  const wheelPick = () => WHEEL[Math.floor(Math.random() * WHEEL.length)];
  function spinWheelP(m, sub, antes) {      // antes: ms hasta que gira sola (2,5 s; con el profesor al mando, casi al momento)
    return new Promise(res => {
      let ov = $("gWheel"); if (!ov) { ov = document.createElement("div"); ov.id = "gWheel"; document.body.append(ov); }
      const idx = WHEEL.map((v, i) => i).filter(i => WHEEL[i] === m), sec = idx[Math.floor(Math.random() * idx.length)] ?? 0, rot = 5 * 360 + (360 - (sec * 45 + 22.5));
      ov.innerHTML = `<div class="gwbox"><div class="wheelbox"><div class="wptr">▼</div><div class="wheel pwheel" id="gWheelEl" style="background:conic-gradient(${WHEEL.map((v, i) => `${WCOL[i]} ${i * 45}deg ${(i + 1) * 45}deg`).join(",")})">${WHEEL.map((v, i) => `<span style="transform:rotate(${i * 45 + 22.5}deg) translateY(calc(min(42vh,70vw) * -0.36))">×${v}</span>`).join("")}</div></div>
        <button class="btn acc" id="gSpin" style="font-size:var(--t24);margin-top:12px">🎡 ${esc(t("spin"))}</button><div id="gWres" class="gwres"></div></div>`;
      ov.classList.add("on"); ov.dataset.m = m;
      let spun = false; const auto = setTimeout(() => go(), antes || 2500); ov.corta = () => { clearTimeout(auto); spun = true; res(m); };
      function go() {
        if (spun) return; spun = true; clearTimeout(auto); const w = $("gWheelEl"), b = $("gSpin"); if (!w) return res(m);
        if (b) b.disabled = true; w.style.transition = "transform 2.4s cubic-bezier(.1,.5,.06,1)"; w.style.transform = `rotate(${rot}deg)`;
        let n = 0; const tk = setInterval(() => { if (PS && PS.g.sfx) sfx("tick"); if (++n > 12) clearInterval(tk); }, 140);
        setTimeout(() => { const r = $("gWres"); if (r) r.innerHTML = `×${m}${sub ? `<small>${esc(sub)}</small>` : ""}`; if (PS && PS.g.sfx) sfx(m > 1 ? "ok" : "tick");
          setTimeout(() => { ov.classList.remove("on"); res(m); }, 1000); }, 2500);
      }
      $("gSpin").onclick = go;
    });
  }
  /* 16C · «💡 Mi respuesta también vale»: tras la solución y, al final, en «Tus respuestas» */
  const sugCtx = (pin, uid, g, q, given, k) => ({ base: `rooms/${pin}/sug/${uid}`, sala: g.id, k, q, given });
  function sugPon(q, given, k) { if (window.SUG && PS && k != null && !PS.practice && !soloPista(q, given, PS.st)) SUG.pon($("qFeedback"), { ...sugCtx(PS.pin, PS.uid, PS.g, q, given, k), antes: ".b3nx" }); }
  function sugFinal(root, S, L) { if (window.SUG) root.querySelectorAll("[data-sugf]").forEach(el => { const x = L[+el.dataset.sugf], j = x && x.k == null ? JSON.stringify(x.q) : "", k = !x ? -1 : x.k != null ? x.k : S.g.qs.findIndex(y => JSON.stringify(y) === j); if (k >= 0) SUG.pon(el, sugCtx(S.pin, S.uid, S.g, x.q, x.given, k)); }); }
  function sigueQ() { const p = PS; if (p && p.ar && p.ar.siempre) p.ar.tras(false).then(() => { if (PS === p && !p.over) nextQ(); }); else nextQ(); }      // 📰: el mercado abre también tras un fallo
  function finishRace() { PS.over = true; closeChest(); waitOthers(); }
  function waitOthers() { const i = psRank().findIndex(p => p.uid === PS.uid); waitMsg("🏁 " + t("finishedT"), (i >= 0 ? t("arrivedPos", { n: i + 1 }) + " " : "") + t("waitOthers")); }
  /* ---------- dirigido ---------- */
  async function dirPlayer() {
    if (!PS || PS.over || PS.g.st !== "play" || PS.practice) return;
    const g = PS.g, c = g.cur; if (!c) return;
    if (PS.k != null && PS.k !== c.k && !PS.applied.has(PS.k)) await applyClosed(PS.k, false);
    if (B.now() < c.openAt) return;
    const q = g.qs[c.k];
    $("pWait").style.display = "none"; $("pGame").style.display = "";
    if (c.st === "open" && PS.shownK !== c.k) {
      closeChest(); cortaAnim(); PS.shownK = c.k; PS.pending = null; PS.k = c.k;
      const mine = await B.get(`rooms/${PS.pin}/live/${c.k}/${PS.uid}`); if (PS.shownK !== c.k) return;
      if (mine) { PS.q = q; PS.st = { ans: null, bins: PS.bins }; PS.busy = true; PS.pending = { given: parseGv(q, mine.gv ?? null), gt: mine.g, ok: mine.ok, ms: mine.ms, pi: mine.pi }; if (mine.w) PS.wh[c.k] = mine.w; waitingCard(); return; }
      showQ(q);
    }
    if (c.st === "closed" && !PS.applied.has(c.k)) {
      if (PS.shownK !== c.k) { PS.shownK = c.k; PS.k = c.k; PS.q = q; PS.st = { ans: null, bins: PS.bins }; PS.pending = null; }
      await applyClosed(c.k, true);
    }
  }
  async function applyClosed(k, showIt) {
    if (PS.applied.has(k)) return; PS.applied.add(k);
    const g = PS.g, q = g.qs[k];
    if (g.skip && g.skip[k]) return;
    let pend = PS.k === k ? PS.pending : null;
    if (!pend) { const mine = await B.get(`rooms/${PS.pin}/live/${k}/${PS.uid}`); if (mine) { pend = { given: parseGv(q, mine.gv ?? null), gt: mine.g, ok: mine.ok, ms: mine.ms, pi: mine.pi, skip: !!mine.skip }; if (mine.w) PS.wh[k] = mine.w; } }
    if (pend && pend.skip) { if (showIt) { $("qFeedback").className = "on"; $("qFeedback").innerHTML = `<div class="verdict wait">🙈 ${esc(t("skipped"))}</div>${solutionHTML(q)}`; } return; }
    if (pend && pend.pi && PS.k === k && !PS.st.hint) PS.st.hint = 1;      // recargada: la pista ya no está en la pantalla, pero sí en lo guardado
    const ok = !!(pend && pend.ok), ms = pend ? pend.ms || 0 : (tmOf(q) || g.timer || 20) * 1000, pw = powOf(PS.dp, k);
    if (ok) { PS.str++; PS.cor++; } else { if (pw !== "shield") PS.str = 0; PS.wr++; }
    const wm = ok && g.wheel ? (PS.wh[k] || 1) : 1, sh = showOf(g); if (showIt && sh !== "none" && (g.wheel ? ok : PS.ar)) PS.ve = PS.score;                                  // 14D · Ruleta: el sector se decidió al responder
    const p0 = pend ? ptsFor(q, ok, ms, pw === "x2", pend.given) : 0, pts = p0 > 0 ? p0 * wm : p0, dmg = applyPts(pts); if (!ok && pend) pickFail();
    const dr = PS.dp ? dopaAfter(PS.dp, ok, k) : {};
    const cro = ok && PS.dp && PS.str > 0 && PS.str % 3 === 0 ? cromoGain(g, q, PS.sid) : null;
    if (q.t === "clasif") PS.bins[q.a].push({ w: q.w, x: !ok });
    PS.best = Math.max(PS.best, PS.str);
    logAnswer(q, pend ? pend.given : undefined, ok, ms, k, !pend, !!(pend && pend.pi)); saveMe(); afterStreaks(ok); hud();
    const p = PS, sigo = () => PS === p && !p.over && p.g.cur && p.g.cur.k === k && p.g.cur.st === "closed", muestra = () => { if (p.ve != null) { p.ve = null; if (PS === p) hud(); } };
    const guardaPod = () => { if (PS === p && p.dp && !p.dp.pend) { p.dp.pend = pick(POWS); hud(); } }; if (!showIt) { if (dr.fill && !isPick()) guardaPod(); return; }
    if (sh === "none") { renderQ($("qBox"), q, PS.st, { interactive: false }); $("qFeedback").className = "on"; $("qFeedback").innerHTML = pend ? sentHTML() : `<div class="verdict bad">⏰ ${esc(t("noAnswerYou"))}</div>`; if (dr.fill && !isPick()) guardaPod(); return; }
    if (pend && g.sfx) sfx(ok ? "ok" : "bad"); if (ok && (isPick() || tocaCaja())) p.debe = (p.debe || 0) + 1;      // la caja ganada; si el profesor pasa antes de que salga, se abre tras la pregunta siguiente
    /* misma secuencia, sin «Toca para seguir»: avanza el profesor o el reloj. La franja se queda; la animación sale después y vuelve a la respuesta */
    const sub = ok ? [wm > 1 || g.wheel ? "" : "+" + pts, pw === "x2" ? "✖️2" : "", dmg && !g.wheel ? "💥 −" + dmg + " " + esc(g.boss.name) : "", g.combo && PS.str >= 3 ? "🔥 " + esc(t("streakOf", { n: PS.str })) + " (×" + multOf(PS.str, true) + ")" : ""] : [pend && pts < 0 ? String(pts) : "", dr.shield ? "🛡 " + esc(t("powShieldUsed")) : ""];
    const v = muestraResp({ q, st: PS.st, given: pend ? pend.given : undefined, ok, sol: sh === "all", tarde: !pend, tit: pend ? "" : t("noAnswerYou"), extra: sub.filter(Boolean).join(" · "), expl: sh === "all", toca: false, queda: true, max: 1500 }); if (!ok && pend && sh === "all") sugPon(q, pend.given, k);
    if (!await v || !sigo()) { muestra(); if (dr.fill && !isPick()) guardaPod(); return; }
    if (ok && g.wheel) await spinWheelP(wm, `+${pts}${dmg ? " · 💥 −" + dmg : ""}`, 500);
    if (PS === p && p.ar && pend) { if (ok) await p.ar.tras(true, ms, true); else if (!p.ar.siempre) await p.ar.falla(); }
    muestra(); if (cro) { const c = await cro; if (sigo()) await showCromo(c, !PS.sid, 2400); }
    if (dr.fill && !isPick()) { if (sigo()) dopaPick(PS.dp, hud); else guardaPod(); }
    const cajas = () => { if (p.debe && sigo()) { p.debe--; openChest(cajas, isPick() ? undefined : p.ar.robos); } }; cajas();
  }
  /* llega otra pregunta (o el final) con la animación a medias: fuera */
  function cortaAnim() { SEQ.quita(); if (PS) PS.ve = PS.vs = null; const w = $("gWheel"); if (w && w.classList.contains("on")) { w.classList.remove("on"); if (w.corta) w.corta(); } const a = $("arAl"); if (a) a.classList.remove("grande"); if (PS && $("hScore")) hud(); }
  function dirSubmit(q, given, ok) {
    const c = PS.g.cur; if (!c || c.st !== "open" || c.k !== PS.k) { PS.busy = false; return; }
    const ms = Math.max(0, B.now() - c.openAt), gt = givenOf(q, given, PS.st);
    const pi = pisDe(q, given, PS.st); PS.pending = { given, gt, ok, ms, ...pi };
    const gv = packGv(q, given), wm = ok && PS.g.wheel ? wheelPick() : 0;       // 14D · Ruleta: el sector sale al responder (se guarda con la respuesta)
    if (wm) PS.wh[c.k] = wm;
    B.set(`rooms/${PS.pin}/live/${c.k}/${PS.uid}`, { g: gt, ok, ms, gv: gv ?? null, ...pi, ...(wm > 1 ? { w: wm } : {}) });
    waitingCard();
  }
  function waitingCard() {
    renderQ($("qBox"), PS.q, PS.st, { interactive: false });
    $("qFeedback").className = "on"; $("qFeedback").innerHTML = `<div class="verdict wait">📨 ${esc(t("sent"))}<small>${esc(t("youPut"))}: <b>${esc(PS.pending.gt || givenOf(PS.q, PS.pending.given, PS.st))}</b> · ${esc(t("waitRest"))}</small></div>`;
  }

  /* respuesta guardada (gv) → valor. 14D: las de la pieza común se guardan siempre en JSON (texto, lista u objeto) */
  const parseGv = (q, v) => { const k = KIND(q); if ((k === "vo" || k === "mt" || k === "vq") && typeof v === "string") { try { return JSON.parse(v); } catch (e) {} } return v; };
  const packGv = (q, given) => given === undefined ? null : KIND(q) === "vq" ? JSON.stringify(given) : (typeof given === "object" && given !== null ? JSON.stringify(given) : given);
  /* ===================== MODO TROLEO: cofres, robos, interferencias y eventos (de Tildes en juego) ===================== */
  /* b4.1 (§2.49 F3): robar a un compañero ELEGIDO es lo principal (roba15 + roba30: 9 → 37 %; todos los robos 19 → 48 %); menos premio sin robar
     (extra 10 → 4 · doble 7 → 3) y menos cofres vacíos (30 → 20). Antes: nada 30 · robaLider20 12 · robaLider50 4 · cambio 12 · extra 10 · roba15 6 · roba30 3 · jam 9 · doble 7 · pierde25 5 · pierde50 2 */
  /* b7 · 🎁 Pick a Box (§2.48 + §2.49 F3): tras cada acierto, 1 de 3 cajas. Más robos a quien elige el alumno; menos doble.
     Antes (troleo de Classic, b4.1): nada 20 · robaLider20 8 · robaLider50 3 · cambio 10 · extra 4 · roba15 24 · roba30 13 · jam 9 · doble 3 · pierde25 4 · pierde50 2 */
  const CHEST = [["vacia", 5], ["r10", 24], ["r25", 22], ["r50", 12], ["r75", 5], ["swap", 11], ["bk", 4], ["x2", 10], ["half", 5], ["bkSelf", 2]];
  const WHO = [["elige", 60], ["azar", 10], ["lider", 30]];                       // a quién: lo elige el alumno (8 s; si no, el líder) · al azar · el líder
  const roll = L => { let r = Math.random() * 100; for (const [k, w] of L) { if ((r -= w) < 0) return k; } return L[0][0]; };
  const COOLDOWN = 10000;
  const tocaCaja = () => !!(PS.g.rob && PS.ar && PS.ar.robos && PS.cor > 0 && PS.cor % PS.ar.robos.cada === 0);      // v0.45-b2: en los juegos de toda la clase (game.rob), una caja cada 2 o 3 aciertos (js/juegos.js)
  /* carrera: dejar el progreso en n quitando aciertos (la pregunta puede volver) o añadiendo zancadas ganadas («+1», «+2»…) */
  function ponProg(n) { const L = [...PS.solved]; while (PS.solved.size > n) PS.solved.delete(L.pop()); for (let i = 1; PS.solved.size < n; i++) PS.solved.add("+" + i); }
  const mates = uid => PS.g.mod === "teams" && (PS.g.tm || {})[uid] && (PS.g.tm || {})[uid] === (PS.g.tm || {})[PS.uid];   // en equipos no se roba a los compañeros
  const others = () => psRank().filter(p => p.uid !== PS.uid && !mates(p.uid));
  const hittable = p => !(p.hit && B.now() - p.hit < COOLDOWN);
  function chestUI(html) { const c = $("gChest"); c.innerHTML = `<div class="cbox">${html}</div>`; c.classList.add("on"); }
  function closeChest() { if (dpOpen) { const f = dpOpen; dpOpen = null; f(); return; } if (PS) clearTimeout(PS.chestT); $("gChest").classList.remove("on"); }
  const timerBar = sec => `<div class="lockbar" style="background:var(--hu)"><div class="cbar" style="background:var(--sel);width:100%;transition:width ${sec}s linear"></div></div>`;
  const runBar = () => requestAnimationFrame(() => requestAnimationFrame(() => { const b = $("gChest").querySelector(".cbar"); if (b) b.style.width = "0%"; }));
  function openChest(done, D) {
    D = D || PICK; if (!PS || PS.over) { done && done(); return; }
    PS.busy = true; let picked = false;
    const finish = () => { closeChest(); hud(); if (PS && !PS.over) done && done(); };
    chestUI(`<h2>🎁 ${esc(t("chestPick"))}</h2><div class="chests">${[0, 1, 2].map(i => `<button class="ch" data-i="${i}">🎁</button>`).join("")}</div>${timerBar(5)}`); runBar();
    const go = () => { if (picked) return; picked = true; clearTimeout(PS.chestT); revealChest(roll(D.tabla), finish, D); };
    $("gChest").querySelectorAll(".ch").forEach(b => b.onclick = go); PS.chestT = setTimeout(go, 5000);
  }
  const fxFrom = o => o.prof ? t("mdTeacher") : o.from;                          // 🎭 del profesor: «El profesor», en el idioma del móvil
  const sendFx = (uid, o) => B.push(`rooms/${PS.pin}/fx/${uid}`, { ...o, from: PS.name, at: B.now() });
  function steal(tg, amount, n) {
    if (n) { sendFx(tg.uid, { t: "prog", n }); feed("feedStealN", { a: PS.name, n, b: tg.name }); }
    else { PS.score += amount; saveMe(); sendFx(tg.uid, { t: "steal", amount }); feed("feedSteal", { a: PS.name, n: amount, b: tg.name }); }
  }
  function loseSolved(n) { const s = [...PS.solved]; for (let i = 0; i < n && s.length; i++) { const k = s.splice(Math.floor(Math.random() * s.length), 1)[0]; PS.solved.delete(k); } }
  const BOXI = { vacia: "📦", r10: "💰", r25: "💰", r50: "💰", r75: "💰", swap: "🔄", bk: "💥", x2: "✖️2", half: "💸", bkSelf: "😱" };
  const BOXP = { r10: .1, r25: .25, r50: .5, r75: .75 };
  /* una familia de cajas: tabla [clave, %] · ico · propio(k) → {emo, tx, cls, ms} si no va contra nadie · vale(p), lider(L), val(p): a quién se le puede y qué tiene · que(k) · da(k, p) → {tx, cls} */
  const PICK = { tabla: CHEST, ico: k => BOXI[k], vale: () => true, val: p => (p.score || 0) + " " + t("pts"), que: k => BOXP[k] ? t("b7What_r", { p: Math.round(BOXP[k] * 100) }) : t("b7What_" + k),
    propio(kind) {
      switch (kind) {
        case "vacia": return { emo: "📦", tx: t("chEmpty"), ms: 1300 };
        case "x2": PS.score *= 2; saveMe(); feed("feedDouble", { name: PS.name }, true); return { emo: "✖️2", tx: t("chDouble", { n: PS.score }), cls: "great", ms: 1900 };
        case "half": { const lost = Math.round(PS.score / 2); PS.score -= lost; saveMe(); return { emo: "💸", tx: t("b7Half", { n: lost }), cls: "bad", ms: 1900 }; }
        case "bkSelf": PS.score = 0; saveMe(); feed("b7FeedBkSelf", { name: PS.name }, true); return { emo: "😱", tx: t("b7BkSelf"), cls: "bad", ms: 2100 };
      }
      return null;
    },
    da(kind, tg) {
      if (BOXP[kind]) { const amt = Math.round((tg.score || 0) * BOXP[kind]); steal(tg, amt, 0); return t("chStole", { n: amt, name: tg.name }); }
      if (kind === "swap") { const mine = PS.score; PS.score = tg.score || 0; saveMe(); sendFx(tg.uid, { t: "set", score: mine }); feed("feedSwap", { a: PS.name, b: tg.name }); return t("chSwap", { name: tg.name }); }
      sendFx(tg.uid, { t: "bk" }); feed("b7FeedBk", { a: PS.name, b: tg.name }, true); return t("b7Bk", { name: tg.name });
    } };
  function revealChest(kind, finish, D) {
    const showC = (emo, txt, cls) => chestUI(`<div class="creveal ${cls || ""}">${emo}</div><h2>${txt}</h2>`);
    const later = (ms = 1800) => { PS.chestT = setTimeout(finish, ms); }, own = D.propio(kind);
    if (own) { hud(); showC(own.emo, esc(own.tx), own.cls); return later(own.ms); }
    /* robos, intercambio y bancarrota: a quién (60 % elige el alumno · 10 % al azar · 30 % el líder); nunca a los de su equipo ni a quien acaban de robar (10 s) */
    let cands = others().filter(p => hittable(p) && D.vale(p, kind)); if (D.lider) cands = D.lider(cands);
    if (!cands.length) { showC("😅", esc(t("chNobodyNow"))); return later(1300); }
    const what = D.que(kind), ico = D.ico(kind), apply = (tg, how) => { const tx = D.da(kind, tg); hud(); showC(ico, esc(tx) + `<small>${esc(how)}</small>`, "good"); later(2100); };
    const who = roll(WHO), leader = cands[0];
    if (who !== "elige") { const tg = who === "azar" ? pick(cands) : leader; showC(ico, esc(what) + `<small>${esc(t("b7Who_" + who, { name: tg.name }))}</small>`); PS.chestT = setTimeout(() => apply(tg, t("b7How_" + who)), 1500); return; }
    chestUI(`<div class="creveal">${ico}</div><h2>${esc(what)}</h2><p style="margin:2px 0 8px">🎯 ${esc(t("b7WhoPick"))}</p><div class="tgts">${cands.map(p => `<button class="btn" data-u="${esc(p.uid)}">${esc(p.name)} <small>${esc(D.val(p))}</small></button>`).join("")}</div>${timerBar(8)}`); runBar();
    let done = false;
    const choose = uid => { if (done) return; done = true; clearTimeout(PS.chestT); const tg = cands.find(p => p.uid === uid); apply(tg || leader, t(tg ? "b7How_elige" : "b7How_tarde")); };
    $("gChest").querySelectorAll("[data-u]").forEach(b => b.onclick = () => choose(b.dataset.u));
    PS.chestT = setTimeout(() => choose(null), 8000);
  }
  function handleFx(all) {
    if (!PS) return; PS.fxV = all; if (JG(PS.g) && !PS.ar && PS.g.st === "play") return;      // 🏀: los ataques esperan a que lleguen las jugadas
    ents(all).forEach(([id, o]) => { if (PS.fxDone.has(id)) return; PS.fxDone.add(id);
      const ar = PS.ar && PS.ar.fx ? PS.ar.fx(o, fxFrom(o)) : null;               // v0.45-b2: los juegos nuevos dicen qué se pierde (dinero, zancadas o munición)
      if (ar != null) { if (ar) gtoast(ar, "bad"); o = {}; }
      if (o.t === "steal") { const a = Math.min(PS.score, o.amount || 0); PS.score -= a; gtoast(`😱 ${esc(t("fxStole", { name: fxFrom(o), n: a }))}`, "bad"); }
      if (o.t === "set") { PS.score = o.score || 0; gtoast(`🔄 ${esc(t("fxSwap", { name: fxFrom(o) }))}`, "bad"); }
      if (o.t === "bk") { PS.score = 0; gtoast(`💥 ${esc(t("b7FxBk", { name: fxFrom(o) }))}`, "bad"); }
      if (o.t === "prog") { loseSolved(o.n || 1); gtoast(`🦹 ${esc(t("fxTook", { name: fxFrom(o), n: o.n || 1 }))}`, "bad"); }
      if (o.t === "jam") { applyJam(o.kind, o.ms || 8000); gtoast(`${JAMS[o.kind] || "🌀"} ${esc(t("fxJam", { name: fxFrom(o), j: t("jam_" + o.kind) }))}`, "bad"); }
      PS.hit = B.now(); saveMe(); B.remove(`rooms/${PS.pin}/fx/${PS.uid}/${id}`); hud();
    });
  }
  const jamT = {};
  function applyJam(kind, ms) { const c = "fx-" + kind; document.body.classList.add(c); clearTimeout(jamT[kind]); jamT[kind] = setTimeout(() => document.body.classList.remove(c), ms); }
  function handleEvent(ev) {
    if (!PS || !ev || ev.id === PS.evDone) return;
    const first = PS.evDone === null; PS.evDone = ev.id;
    if (first && B.now() - ev.at > 15000) return;
    if (ev.by === PS.uid) return;
    if (ev.type === "lluvia") { PS.lluviaUntil = ev.until; gtoast("🌧 <b>" + esc(t("ev_lluvia")) + "</b>", "good"); hud(); return; }
    applyJam(ev.type, Math.max(2000, (ev.until || 0) - B.now())); gtoast(`${JAMS[ev.type] || "⚡"} <b>${esc(ev.lk && t(ev.lk) !== ev.lk ? t(ev.lk, ev.lv || undefined) : ev.label || t("ev_" + ev.type))}</b>${ev.byName ? " · " + esc(t("evBy", { name: ev.by === "prof" ? t("mdTeacher") : ev.byName })) : ""}`);
  }


  /* ===================== DOPAMINA (Fase 5D): barra de energía y cromos — solo Classic en modo estándar =====================
     Barra: 5 aciertos SEGUIDOS (decisión del 17/11; un fallo la vacía) → el alumno elige ×2, escudo o pista para la pregunta siguiente.
       No se acumulan: elegir otro sustituye al que esperaba. La pista espera a una pregunta en la que sirva (elegir con ≥ 3 opciones o escribir).
     Cromos: cada racha de 3 aciertos da el cromo de la ficha que acaba de acertar (decisión del 17/11), con rareza al azar
       (normal 80 %, plata 15 %, oro 5 %). Repetido: 3 copias suben de rareza. Solo se guardan con perfil: album/{sid}/{banco}/c/{ficha} y …/m. */
  const EN_MAX = 5, POWS = ["x2", "shield", "hint"], POW_ICO = { x2: "✖️2", shield: "🛡", hint: "💡" };
  const powName = p => POW_ICO[p] + " " + t("pow_" + p);
  const dopaFor = gm => (gm || "classic") === "classic";                        // b7: con 🌀 Interferencias también (ya no hay cofres que se crucen)
  const newDopa = () => ({ en: 0, pend: null, cur: null, curK: null });
  const hintFits = q => { const k = KIND(q); return (k === "ch" && (q.o || []).length >= 3) || k === "wr"; };        // 14D: los tipos nuevos (vq) no tienen el poder de pista
  /* al enseñar una pregunta: el potenciador elegido se usa en ella */
  function dopaPrep(D, q, st, k) {
    D.cur = null; D.curK = k;
    if (!D.pend || (D.pend === "hint" && !hintFits(q))) return;
    D.cur = D.pend; D.pend = null; st.pow = D.cur;
    if (D.cur === "hint" && KIND(q) === "ch") st.hide = pick(q.o.map((_, i) => i).filter(i => i !== q.a));
  }
  const powOf = (D, k) => D && D.curK === k ? D.cur : null;
  /* después de corregir → {fill: barra llena, shield: el fallo no rompe la racha} */
  function dopaAfter(D, ok, k) {
    const cur = powOf(D, k); D.cur = null; D.curK = null;
    if (ok) { if (++D.en >= EN_MAX) { D.en = 0; return { fill: true }; } return {}; }
    if (cur === "shield") return { shield: true };
    D.en = 0; return {};
  }
  function enHTML(D) {
    if (!D) return "";
    return `<span class="enbar" title="${esc(t("enTitle"))}">⚡${Array.from({ length: EN_MAX }, (_, i) => `<i class="${i < D.en ? "on" : ""}"></i>`).join("")}</span>`
      + (D.cur ? `<span class="powp on" title="${esc(t("pow_" + D.cur))}">${POW_ICO[D.cur]}</span>` : D.pend ? `<span class="powp" title="${esc(t("powNext", { p: t("pow_" + D.pend) }))}">${POW_ICO[D.pend]}</span>` : "");
  }
  let dpOpen = null;                               // elección abierta: si se cierra a la fuerza (llega otra pregunta), se elige al azar
  function dopaPick(D, done) {
    let picked = false, tm = 0;
    const fin = p => { if (picked) return; picked = true; clearTimeout(tm); dpOpen = null; D.pend = p; closeChest();
      gtoast(`${POW_ICO[p]} <b>${esc(t("powGot", { p: t("pow_" + p) }))}</b>`, "good"); done && done(); };
    dpOpen = () => fin(pick(POWS));
    chestUI(`<h2>⚡ ${esc(t("enFull"))}</h2><p style="font-size:var(--tx);margin:4px 0 10px">${esc(t("enPick"))}</p>
      <div class="tgts powpick">${POWS.map(p => `<button class="btn" data-pw="${p}">${esc(powName(p))}<small>${esc(t("powh_" + p))}</small></button>`).join("")}</div>${timerBar(8)}`); runBar();
    $("gChest").querySelectorAll("[data-pw]").forEach(b => b.onclick = () => fin(b.dataset.pw));
    tm = setTimeout(() => fin(pick(POWS)), 8000);
  }
  /* cromos */
  const RAR_ICO = ["🃏", "⭐", "🌟"];
  const rollRar = () => { const r = Math.random() * 100; return r < 5 ? 2 : r < 20 ? 1 : 0; };
  const albKey = s => String(s ?? "").replace(/[.#$\[\]\/\u0000-\u001f\u007f]/g, "_").slice(0, 140) || "_";
  const crKeyed = cr => { if (!cr) return null; const o = {}; ents(cr).forEach(([k, v]) => o[albKey(k)] = v); return o; };
  /* src = partida o deberes ({cr, bk}); sid = alumno con perfil (sin perfil no se guarda) */
  async function cromoGain(src, q, sid) {
    const info = q && q.ck && src && src.cr ? src.cr[albKey(q.ck)] : null; if (!info) return null;
    const bank = (src.bk || [])[info.b], r = rollRar();
    const res = { r, w: info.w, im: info.im || "", nw: true, up: false, n: 1, saved: false };
    if (!sid || !bank) return res;
    const base = `album/${sid}/${albKey(bank.id)}`, key = albKey(q.ck);
    try {
      const cur = await B.get(`${base}/c/${key}`); let e;
      if (!cur) e = { r, n: 1 };
      else { res.nw = false; e = { r: cur.r || 0, n: cur.n || 1 };
        if (r > e.r) { e.r = r; e.n = 1; res.up = true; } else if (++e.n >= 3 && e.r < 2) { e.r++; e.n = 1; res.up = true; } }
      Object.assign(res, { r: e.r, n: e.n });
      const now = B.now(), node = { r: e.r, n: e.n, w: String(info.w).slice(0, 80), at: now }; if (info.im) node.im = info.im;
      await B.update(base, { ["c/" + key]: node, m: { name: String(bank.name || "").slice(0, 80), n: bank.n || 0, at: now } });
      res.saved = true;
      if (res.nw) { const all = await B.get(`${base}/c`); res.have = Object.keys(all || {}).length; res.tot = bank.n || 0; res.page = res.tot > 0 && res.have >= res.tot; res.bank = bank.name; }
    } catch (e) { console.error(e); }
    return res;
  }
  /* se ve 1,8 s; quien llama puede esperar (contrarreloj, deberes) para no tapar la pregunta siguiente */
  function showCromo(c, anon, ms = 1800) {
    if (!c) return Promise.resolve();
    const rar = t("rar" + c.r), sub = c.page ? "🏆 " + t("albPageDone", { b: c.bank }) : c.nw ? t("cromoNew") : c.up ? t("cromoUp", { r: rar }) : t("cromoRep", { n: c.n });
    announce(`<div class="cromo r${c.r}">${c.im ? `<img class="cimg" data-qimg="${esc(c.im)}" alt="">` : `<div class="cimg emo">${RAR_ICO[c.r]}</div>`}<b>${esc(c.w)}</b><span>${RAR_ICO[c.r]} ${esc(rar)}</span></div>
      <small>${esc(sub)}${anon ? " · " + esc(t("cromoAnon")) : ""}</small>`, ms);
    hydrateQ($("gAnnc")); if (c.page) confetti();
    return sleep(ms + 250);
  }
  /* puntos en contrarreloj, carrera y deberes */
  function ptsFree(q, ok, ms, o) {
    const tf = QG.isTF(q.t) || (q.t === "vq" && q.I.tipo === "vf"), base = 100 + (o.speed ? Math.round(50 * Math.max(0, 1 - ms / 8000)) : 0);
    if (ok) return Math.round(base * multOf(o.str, o.combo) * (o.x2 ? 2 : 1) * (q.pt > 1 ? q.pt : 1) * (tf ? .5 : 1));      // 14D: ×2 / 👑 ×3 de la pregunta
    return tf ? -Math.round((o.speed ? 125 : 100) * .5) : 0;
  }
  /* contenido de unos deberes (Fase 5C): misma lógica que una partida · 14D: Classic y Ruleta con el motor común (todos los tipos, tiempo y puntos de cada pregunta)
     · bloque 2: también Tenis, Flota y 🎲 Libre elección (game "free": todo salvo la Voz, con nivel y tiempo mínimo para Tenis y Flota) */
  async function buildContent(o) {
    const banks = (o.banks || []).filter(id => V.banks()[id]); await Promise.all(banks.map(loadCards));
    if (window.MOTOR && MOTOR.usaMotor(o.game) && !o.legacy) {
      await Promise.all(banks.map(loadSetQ));
      const ctx0 = QG.context(banks.map(id => ({ id, name: V.banks()[id].name, cards: CARDS[id] || [] })), o.cats);
      const types0 = (o.types || []).filter(ty => QG.usable(ty, ctx0));
      let audM = {}; if (MOTOR.esDuelo(o.game) || o.game === "free") { try { audM = (await B.get(TP("auds"))) || {}; } catch (e) {} }
      const pools = await poolsFor(banks);
      const MC = MOTOR.construir({ sets: setsFor(banks), game: o.game, types: types0, cats: o.cats, n: o.n || 120, rondas: 2, ord: "rand", imgOf: V.autoImg, hasImg: V.hasImg, seed: rid(), pools,
        statOf: (sid, ck) => statKey(sid, ck), audDur: id => (audM[id] || {}).dur || 0 });
      applyDw(MC.qs, banks);
      const cr = dopaFor(o.game === "free" ? "classic" : o.game) ? crKeyed(MC.cr) : null, ids = new Set(MC.ids); if (cr) vals(cr).forEach(x => x.im && ids.add(x.im));
      return { qs: MC.qs, types: types0, tipos: MC.tipos, ids: [...ids], auds: MC.auds, cr, bk: banks.map(id => ({ id, name: V.banks()[id].name, n: (SETQ[id] || []).length })), ctx: MC.ctx, salta: MC.salta, sinTipo: MC.sinTipo };
    }
    const ctx = QG.context(banks.map(id => ({ id, name: V.banks()[id].name, cards: CARDS[id] || [] })), o.cats);
    const allow = (GAMES[o.game] || GAMES.classic).types;
    const types = (o.types || []).filter(ty => (!allow || allow.includes(ty)) && QG.usable(ty, ctx));
    const qs = types.length ? QG.makeList(ctx, types, o.n || 120) : []; applyDw(qs, banks);
    const cr = dopaFor(o.game) ? crKeyed(QG.cromoInfo(ctx, qs)) : null;
    const ids = new Set(); qs.forEach(q => { if (q.im) ids.add(q.im); (q.pr || []).forEach(p => p.l.im && ids.add(p.l.im)); });
    if (cr) vals(cr).forEach(x => x.im && ids.add(x.im));
    return { qs, types, ids: [...ids], cr, bk: banks.map(id => ({ id, name: V.banks()[id].name, n: (CARDS[id] || []).length })), ctx };
  }

  /* ===================== Pantalla final del alumno ===================== */
  function statsOf(p) { const n = (p.cor || 0) + (p.wr || 0); return { acc: n ? (p.cor || 0) / n : 0, n, avg: p.na ? (p.ms || 0) / p.na : Infinity }; }
  function finalScreen() {
    if (!PS || PS.practice || PS.finP) return; PS.over = true; closeChest(); cortaAnim(); const eb = $("gEvBtn"); if (eb) eb.style.display = "none"; $("gCount").classList.remove("on"); $("gFlash").classList.remove("on");
    if (!pIn()) show("sPlay");
    $("pWait").style.display = "none"; $("pGame").style.display = "none"; $("pEnd").style.display = "";
    const g = PS.g, list = psRank(), i = list.findIndex(p => p.uid === PS.uid), S = statsOf({ cor: PS.cor, wr: PS.wr, ms: PS.ms, na: PS.na });
    const kp = (v, l) => `<div class="kpi"><b>${v}</b><span>${esc(l)}</span></div>`;
    let title = `${["🥇", "🥈", "🥉"][i] || "🏁"} ${i >= 0 ? t("posOf", { n: i + 1, total: list.length }) : t("theEnd")}`, sub = "";
    if (g.mod === "boss") { const res = g.boss && g.boss.res, dmg = vals(PS.S).reduce((a, s) => a + (s.dmg || 0), 0), win = res === "win" || (g.boss && g.boss.hp != null && g.boss.hp + (g.boss.hl || 0) - dmg <= 0);
      title = win ? "🏆 " + t("bossWin", { name: g.boss.name }) : g.boss.emo + " " + t("bossLose", { name: g.boss.name }); sub = `<p style="font-size:var(--t18)">💥 ${esc(t("yourDmg", { n: PS.dmg }))}</p>`; }
    if (g.mod === "teams" && g.teams) { const tm = g.tm || {}, my = tm[PS.uid], L = ents(g.teams).map(([tid, x]) => { const mem = Object.keys(tm).filter(u => tm[u] === tid && PS.players[u]); const tot = mem.reduce((a, u) => a + ((PS.S[u] || {}).score || 0), 0); return { tid, i: x.i, avg: mem.length ? Math.round(tot / mem.length) : 0 }; }).sort((a, b) => b.avg - a.avg);
      const j = L.findIndex(x => x.tid === my); if (j >= 0) sub = `<p style="font-size:var(--t24)">${TEAM_COL[L[j].i][1]} ${esc(t("teamPos", { team: teamName(L[j].i), n: j + 1, total: L.length }))}</p>`; }
    const nPi = Math.min(PS.wr, PS.log.filter(x => x.pi).length), nadie = sinPuntos(g, list); if (nadie && g.mod !== "boss") title = "🏁 " + t("theEnd");      // fallo 94: si nadie ha sumado nada, no hay ganador
    /* v0.46: primero el podio, luego los aciertos: los tuyos y los de la clase */
    const cl = list.reduce((a, p) => [a[0] + (p.cor || 0), a[1] + (p.wr || 0)], [0, 0]);
    let h = `<h1 style="font-size:var(--t28)">${esc(title)}</h1>${sub}${SEQ.anillo({ ok: PS.cor, mal: PS.wr - nPi, pis: nPi, tit: t("sqTuyo"), extra: [...(g.rit === "race" ? [[`${PS.solved.size}/${goalOf(g)}`, t("kSolved")]] : g.gm === "mercado" ? (PS.sinC ? [] : [[(PS.score || 1000) + " €", t("arTotal").replace(":", "")]]) : [[PS.score, t("pts")]]), [PS.best, t("kStreak")], [S.avg === Infinity ? "—" : (S.avg / 1000).toFixed(1) + " s", t("kAvg")], ...(cl[0] + cl[1] ? [[Math.round(100 * cl[0] / (cl[0] + cl[1])) + " %", t("infPctClase")]] : [])] })}`;
    if (JG(g) && PS.ar) h = `<div class="jgesc jgfin" id="jgFin"></div><h1>${esc(title)}</h1><div class="kpis" style="max-width:620px;margin:10px auto">${kp(PS.score, t("jdPuntos"))}</div>`;
    const above = i > 0 ? list[i - 1] : null, falta = above ? (g.rit === "race" ? (above.prog || 0) - PS.solved.size : (above.score || 0) - PS.score) : 0;
    if (above && falta > 0 && g.mod !== "boss" && !PS.sinC) h += `<div class="card" style="max-width:620px;font-size:var(--t18)">🎯 ${esc(t("gapTo", { n: falta, u: g.rit === "race" ? t("kSolved") : g.gm === "mercado" ? "€" : t("pts"), name: above.name }))}</div>`;
    const fails = PS.log.filter(x => !x.ok).sort((a, b) => !!a.pi - !!b.pi), nF = fails.length - nPi, oks = PS.log.filter(x => x.ok), dosP = JG(g) && PS.ar ? h : ""; if (dosP) h = SECJ.mio({ c: PS.cor, w: PS.wr - nPi, h: nPi, mas: [[PS.best, t("kStreak")]] });      // ⚽ 🏀: primero el resultado y luego tu %
    h += `<div class="card" style="text-align:left;max-width:640px">${fails.length ? `<button class="btn acc" id="prBtn" style="width:100%;margin-bottom:12px">🔁 ${esc(nF > 0 ? t("practiceBtn", { n: nF }) : t("sqRepPis", { n: nPi }))}${nF > 0 && nPi ? ` + 💡 ${nPi}` : ""}</button>` : `<h2>${esc(t("noFails"))} 👏</h2>`}
      <h2>${esc(t("yourAnswers"))}</h2>${[...fails, ...oks].map((x, xi) => `<div class="arow ${x.ok ? "y" : x.pi ? "p" : "n"}"><b>${x.ok ? "✔" : x.pi ? "💡" : "✘"} ${esc(x.q.lbl || "")}</b>
        <div class="muted">${esc(t("youPut"))}: <b>${esc(x.gt || "—")}</b>${x.ok ? "" : ` · ${esc(t("rightIs"))}: <b>${esc(rText(x.q))}</b>`} · ${(x.ms / 1000).toFixed(1)} s</div>
        ${x.ok ? "" : `<details><summary>${esc(t("seeWhy"))}</summary><div class="mq">${solutionHTML(x.q)}</div></details>${x.pi ? "" : `<div data-sugf="${xi}"></div>`}`}</div>`).join("")}</div>
      <p class="muted" style="text-align:center">${esc(t("waitTeacher"))}</p>`;
    const pinta = () => { const p = PS, ps = p.finPaso; if (dosP) { const S2 = SECJ.pasos($("pEnd"), [dosP, h], { tit2: t("jqMios"), alCambiar: n => { p.finPaso = n; } }); if (ps === 2) S2.va(2); } else $("pEnd").innerHTML = h; hydrateQ($("pEnd")); sugFinal($("pEnd"), PS, fails);
      if (JG(g) && PS.ar) PS.ar.final($("jgFin"), i >= 0 && i < 3);
      const pb = $("prBtn"); if (pb) pb.onclick = () => startPractice(fails.map(x => x.q)); };
    if (PS.finV) return pinta(); PS.finV = true; if ((i === 0 && !nadie && g.mod !== "boss") || (g.mod === "boss" && /🏆/.test(title))) confetti(); if (JG(g)) return pinta();
    const p = PS, race = g.rit === "race", sc = x => g.gm === "mercado" ? (x.score || 1000) + " €" : race ? (x.fin ? "✔ " + fmt(x.fin - g.startAt) : `${x.prog || 0}/${goalOf(g)}`) : `${x.score || 0} ${t("pts")}`;
    p.finP = true; SEQ.previo($("pEnd"), { tit: title, sub: sub.replace(/<\/?p[^>]*>/g, ""), html: !nadie && (g.mod === "ffa" || g.mod === "league") ? podium(list.slice(0, 3).map(x => ({ name: x.name, sub: sc(x) }))) : "" }).then(() => { p.finP = false; if (PS === p && p.g.st === "end") { pinta(); window.scrollTo(0, 0); } });
  }
  function startPractice(list) { PS.practice = { list: shuffle(list), i: 0, ok: 0 }; $("pEnd").style.display = "none"; $("pGame").style.display = ""; practiceNext(); }
  function practiceNext() {
    const pr = PS.practice;
    if (pr.i >= pr.list.length) { const n = pr.list.length; PS.practice = null; finalScreen(); gtoast("🔁 " + esc(t("practiceDone", { ok: pr.ok, n })), "good"); return; }
    showQ(pr.list[pr.i]); $("hScore").textContent = `🔁 ${pr.i + 1}/${pr.list.length}`; $("hMult").style.display = "none"; $("hPos").textContent = ""; $("hClock").textContent = "";
  }
  function practiceSubmit() {
    const q = PS.q, pr = PS.practice, given = PS.st.ans;
    if (KIND(q) === "vo" && given && given.skip) { pr.i++; return practiceNext(); }
    const ok = isRight(q, given, PS.st); PS.busy = true;
    if (ok) { if (!pr.retry) pr.ok++; pr.retry = false; } else pr.retry = true; const p = PS;
    muestraResp({ q, st: PS.st, given, ok, expl: true, tit: ok ? t("nowYes") : "", id: ok ? "prNext" : "prAgain" }).then(v => { if (!v || PS !== p || PS.practice !== pr) return; if (ok) { pr.i++; practiceNext(); } else showQ(q); });
  }

  /* ===================== PARTIDO (1 vs 1) Y ELIMINATORIAS ===================== */
  /* game.mt[id] = {a, b (uid, "bot" o null = pase), q:[índices de qs], sd:[muerte súbita], r: ronda, gi: grupo, at: inicio, lim: hora límite,
                    bot:{i:{ok,ms}} (si juega la máquina), w: ganador, why: score|sd|time|bye}
     Respuestas: rooms/{pin}/md/{id}/{uid}/{i} = {ok, ms, g}. Gana quien más acierte; empate → muerte súbita (la misma pregunta
     para los dos hasta que uno acierte y el otro falle). A la hora límite, lo no contestado cuenta como fallo. */
  const SDN = 6;
  function mkMatch(g, a, b, r, gi, at) {
    if (g.gm === "flota" && g.fl) {                 // Flota (Fase 9): colocación desde «at»; el árbitro pone «st» al empezar los turnos
      const m = { a, b, r, gi: gi || 0, at, lim: at + 4 * 3600000, fl: { size: g.fl.size, rep: !!g.fl.rep, pw: !!g.fl.pw, nt: !!g.fl.nt, auto: !!g.fl.auto, lim: g.fl.lim || 0, first: Math.random() < .5 ? 1 : 0, lv: FL.mkLevels(200), pool: TN.buildPool(g.qs) } };
      if (b === "bot") m.bot = FL.mkBot(g.fl.bot);
      return m;
    }
    if (g.gm === "tenis" && g.tn) {                 // Tenis (8A): el partido se reconstruye de los golpes (js/tenis.js); sin límite de duración (lim = 4 h por si se abandona)
      const m = { a, b, r, gi: gi || 0, at, lim: at + 4 * 3600000, tn: { f: g.tn.f, first: Math.random() < .5 ? 1 : 0, pool: TN.buildPool(g.qs), ...(g.tn.lim ? { dl: at + g.tn.lim * 60000 } : {}) } };
      if (b === "bot") m.bot = TN.mkBot(g.tn.bot);
      return m;
    }
    if (g.rd) {                                     // Fase 19 (Fútbol): se reconstruye de las respuestas de los dos (js/rondas.js)
      const m = { a, b, r, gi: gi || 0, at, lim: at + 4 * 3600000, rd: { k: g.rd.k, to: g.rd.to, ig: !!g.rd.ig, first: Math.random() < .5 ? 1 : 0, seed: rid(), pool: TN.buildPool(g.qs), ...(g.rd.lim ? { dl: at + g.rd.lim * 60000 } : {}) } };
      if (b === "bot") m.bot = TN.mkBot(g.rd.bot); return m;
    }
    const n = g.duel.n, P = QG.picker(g.qs), idx = Array.from({ length: n + SDN }, () => P.next()), q = idx.slice(0, n), sd = idx.slice(n);
    const tmax = Math.max(g.duel.timer, ...(g.duel.tq ? [...q, ...sd].map(k => dTm(g, k)) : [0]));
    const m = { a, b, q, sd, r, gi: gi || 0, at, lim: at + (n + 4) * tmax * 1000 + 15000 };
    if (b === "bot") { m.bot = {}; [...q, ...sd].forEach((k, i) => m.bot[i] = { ok: Math.random() < .6, ms: Math.round((.35 + Math.random() * .5) * dTm(g, k) * 1000) }); }
    return m;
  }
  const dTm = (g, k) => { const q = (g.qs || [])[k]; return g.duel.tq && q && q.tm ? q.tm : g.duel.timer; };   // Fase 8C: segundos de esa pregunta en Partido/Eliminatorias (su ficha o el general)
  function duelPairs(g, uids, r, at) {
    const s = shuffle(uids), mt = {};
    if ((g.gm === "tenis" && g.tn && g.tn.mode === "bot") || (g.gm === "flota" && g.fl && g.fl.mode === "bot") || (g.rd && g.rd.mode === "bot")) { s.forEach((u, i) => mt[rid() + i] = mkMatch(g, u, "bot", r, 0, at)); return { mt }; }   // cada alumno contra la máquina
    for (let i = 0; i < s.length; i += 2) mt[rid() + i] = mkMatch(g, s[i], s[i + 1] || "bot", r, 0, at);
    return { mt };
  }
  /* respuestas de la máquina que ya «han llegado» */
  function botAns(m, now) { const out = {}; let acc = m.at; const L = m.q.length + m.sd.length; for (let i = 0; i < L; i++) { acc += m.bot[i].ms; if (now >= acc) out[i] = m.bot[i]; else break; } return out; }
  function matchState(m, md, now) {
    const n = m.q.length, A = (md || {})[m.a] || {}, Bv = m.b === "bot" ? botAns(m, now || B.now()) : ((md || {})[m.b] || {});
    const cnt = (X, a, b) => { let c = 0, d = 0, ms = 0; for (let i = a; i < b; i++) if (X[i]) { d++; ms += X[i].ms || 0; if (X[i].ok) c++; } return { c, d, ms }; };
    const sa = cnt(A, 0, n), sb = cnt(Bv, 0, n), st = { ca: sa.c, cb: sb.c, da: sa.d, db: sb.d, n, sd: -1, w: null, why: "" };
    if (sa.d < n || sb.d < n) return st;
    if (sa.c !== sb.c) { st.w = sa.c > sb.c ? m.a : m.b; st.why = "score"; return st; }
    for (let i = n; i < n + m.sd.length; i++) {
      if (!A[i] || !Bv[i]) { st.sd = i; return st; }
      if (!!A[i].ok !== !!Bv[i].ok) { st.w = A[i].ok ? m.a : m.b; st.why = "sd"; st.sdA = A[i].ok; return st; }
    }
    const ta = cnt(A, 0, n + m.sd.length).ms, tb = cnt(Bv, 0, n + m.sd.length).ms;   // sin desempate: el más rápido
    st.w = ta <= tb ? m.a : m.b; st.why = "time"; return st;
  }
  function forceDecide(m, md) {             // hora límite: lo no contestado es fallo
    const n = m.q.length, A = (md || {})[m.a] || {}, Bv = m.b === "bot" ? botAns(m, Infinity) : ((md || {})[m.b] || {});
    let ca = 0, cb = 0, ta = 0, tb = 0; for (let i = 0; i < n; i++) { if (A[i] && A[i].ok) ca++; if (Bv[i] && Bv[i].ok) cb++; ta += A[i] ? A[i].ms : 99999; tb += Bv[i] ? Bv[i].ms : 99999; }
    if (ca !== cb) return { w: ca > cb ? m.a : m.b, why: "time" };
    for (let i = n; i < n + m.sd.length; i++) { const x = A[i], y = Bv[i]; if (!x && !y) break; if (!!(x && x.ok) !== !!(y && y.ok)) return { w: x && x.ok ? m.a : m.b, why: "sd" }; }
    return { w: ta <= tb ? m.a : m.b, why: "time" };
  }
  const isTK = g => g.mod === "ko" && MG(g.gm);        // Tenis en Eliminatorias: cada cuadro avanza por su cuenta (8B)
  const tkGroups = g => ((g.ko && g.ko.groups) || []).filter(x => x.ids && x.ids.length > 1);
  const curRound = g => g.mod === "ko" ? (isTK(g) ? Math.max(1, ...tkGroups(g).map(x => x.r || 1)) : (g.ko.round || 1)) : 1;
  const roundMatches = g => isTK(g) ? ents(g.mt || {}).filter(([, m]) => tkGroups(g).some(gr => gr.id === m.gid && gr.r === m.r)) : ents(g.mt).filter(([, m]) => m.r === curRound(g));

  /* ---------- eliminatorias: grupos que juegan por los puestos lo..lo+n−1 ---------- */
  function buildRound(g, groups, r, at, byes) {
    const mt = {}, rank = {};
    groups.forEach((gr, gi) => {
      if (gr.ids.length === 1) { rank[gr.ids[0]] = gr.lo; return; }
      let ids = shuffle(gr.ids);
      if (ids.length % 2) {                      // número impar: pase de ronda (nunca dos veces la misma persona si se puede evitar)
        const cand = ids.slice().sort((x, y) => (byes[x] || 0) - (byes[y] || 0))[0];
        ids = ids.filter(x => x !== cand); byes[cand] = (byes[cand] || 0) + 1;
        mt[rid() + "y" + gi] = { a: cand, b: null, q: [], sd: [], r, gi, at, lim: at, w: cand, why: "bye" };
      }
      for (let i = 0; i < ids.length; i += 2) mt[rid() + gi + "_" + i] = mkMatch(g, ids[i], ids[i + 1], r, gi, at);
    });
    return { mt, rank };
  }
  function tnKoBuild(g, gr, at, byes) {
    const mt = {}; let ids = shuffle(gr.ids);
    if (ids.length % 2) {                          // número impar: descansa uno (nunca dos veces el mismo si se puede) y practica contra las preguntas
      const cand = ids.slice().sort((x, y) => (byes[x] || 0) - (byes[y] || 0))[0];
      ids = ids.filter(x => x !== cand); byes[cand] = (byes[cand] || 0) + 1;
      mt[rid() + "y" + gr.id] = { a: cand, b: null, q: [], sd: [], r: gr.r, gid: gr.id, gi: 0, at, lim: at, w: cand, why: "bye" };
    }
    for (let i = 0; i < ids.length; i += 2) mt[rid() + gr.id + "_" + i] = Object.assign(mkMatch(g, ids[i], ids[i + 1], gr.r, 0, at), { gid: gr.id });
    return mt;
  }
  function tnKoInit(g, uids, at) {
    const gr = { id: "G1", lo: 1, ids: uids, r: 1 }, byes = {};
    return { mt: tnKoBuild(g, gr, at, byes), ko: { ...g.ko, round: 1, groups: [gr], rank: {}, byes, elim: {}, gn: 1 } };
  }
  function tnKoAdvance(g, gr) {
    H.koAdvS = H.koAdvS || new Set(); const key = g.id + ":" + gr.id + ":" + gr.r; if (H.koAdvS.has(key)) return; H.koAdvS.add(key);
    const ko = g.ko, r = gr.r, ms = ents(g.mt).filter(([, m]) => m.gid === gr.id && m.r === r).map(([, m]) => m);
    const rank = { ...(ko.rank || {}) }, elim = { ...(ko.elim || {}) }, byes = { ...(ko.byes || {}) }; let gn = ko.gn || 1;
    const win = ms.map(m => m.w), lose = gr.ids.filter(u => !win.includes(u)), groups = (ko.groups || []).filter(x => x.id !== gr.id), at = EN(g) + 4000, upd = {};
    const add = (lo, ids) => {
      if (ids.length === 1) { rank[ids[0]] = lo; return; } if (!ids.length) return;
      const ng = { id: "G" + (++gn), lo, ids, r: r + 1 }; groups.push(ng); ents(tnKoBuild(g, ng, at, byes)).forEach(([id, m]) => upd["mt/" + id] = m);
    };
    add(gr.lo, win);
    const lo2 = gr.lo + win.length;
    if (ko.type === "C") add(lo2, lose);
    else lose.forEach(u => { rank[u] = lose.length > 1 ? `${lo2}–${gr.lo + gr.ids.length - 1}` : lo2; elim[u] = r; });
    const S = R().sc || {}, fu = {};
    ents(R().role).forEach(([u, ro]) => { if (ro && ro.r === "fan" && ro.f && ms.some(m => m.w === ro.f && m.why !== "bye")) fu[`sc/${u}/fan`] = ((S[u] || {}).fan || 0) + 1; });
    if (Object.keys(fu).length) B.update("rooms/" + PIN(), fu);
    const done = !groups.some(x => x.ids.length > 1);
    upd.ko = { ...ko, groups, rank, elim, byes, gn, ...(done ? { done: true } : {}) };
    B.update(`rooms/${PIN()}/game`, upd).then(() => { if (done) endGame(); });
  }
  function koInit(g, uids, at) {
    if (isTK(g)) return tnKoInit(g, uids, at);
    const groups = [{ lo: 1, ids: uids }], byes = {};
    const { mt, rank } = buildRound(g, groups, 1, at, byes);
    return { mt, ko: { ...g.ko, round: 1, groups, rank, byes, elim: {} } };
  }
  function koAdvance(g) {
    const key = g.id + ":" + curRound(g); if (H.koAdv === key) return; H.koAdv = key;   // Fase 4: nunca avanzar dos veces la misma ronda (doble clic + avance automático)
    const r = curRound(g), ms = roundMatches(g).map(([, m]) => m), ko = g.ko, rank = { ...(ko.rank || {}) }, elim = { ...(ko.elim || {}) }, byes = { ...(ko.byes || {}) }, next = [];
    (ko.groups || []).forEach((gr, gi) => {
      if (gr.ids.length < 2) return;
      const mine = ms.filter(m => (m.gi || 0) === gi), win = mine.map(m => m.w), lose = gr.ids.filter(u => !win.includes(u));
      if (win.length === 1) rank[win[0]] = gr.lo; else if (win.length) next.push({ lo: gr.lo, ids: win });
      const lo2 = gr.lo + win.length;
      if (ko.type === "C") { if (lose.length === 1) rank[lose[0]] = lo2; else if (lose.length) next.push({ lo: lo2, ids: lose }); }
      else lose.forEach(u => { rank[u] = lose.length > 1 ? `${lo2}–${gr.lo + gr.ids.length - 1}` : lo2; elim[u] = r; });
    });
    // puntos de la afición: +1 si su favorito gana el partido de esta ronda
    const S = R().sc || {}, upd = {};
    ents(R().role).forEach(([u, ro]) => { if (ro && ro.r === "fan" && ro.f && ms.some(m => m.w === ro.f && m.why !== "bye")) upd[`sc/${u}/fan`] = ((S[u] || {}).fan || 0) + 1; });
    if (Object.keys(upd).length) B.update("rooms/" + PIN(), upd);
    const live = next.filter(x => x.ids.length >= 2);
    if (!live.length) { B.update(`rooms/${PIN()}/game`, { ko: { ...ko, rank, elim, groups: next, done: true } }).then(endGame); return; }
    const at = EN(g) + 4000, built = buildRound(g, next, r + 1, at, byes); Object.assign(rank, built.rank);
    const upd2 = { ko: { ...ko, round: r + 1, groups: next, rank, elim, byes } }; ents(built.mt).forEach(([id, m]) => upd2["mt/" + id] = m);
    B.update(`rooms/${PIN()}/game`, upd2);
  }
  /* árbitro: lo ejecuta el navegador del profesor */
  function duelTick(g, now) {
    if (!g.mt) return;
    const md = R().md || {}, rm = roundMatches(g), upd = {};
    if (rm.some(([, m]) => (m.tn || m.fl || m.rd) && !m.w) && now - (H.tnRef || 0) > 900) { H.tnRef = now; scheduleHost(); }     // la máquina contesta sin escribir en la base: refrescar los marcadores
    rm.forEach(([id, m]) => { if (m.w) return;
      if (m.tn) { tnReferee(id, m, md[id], now, upd); return; }
      if (m.fl) { flReferee(id, m, md[id], now, upd); return; }
      if (m.rd) { const A = AV(); if (A) A.arbitro(id, m, md[id], now, upd); return; }
      const s = matchState(m, md[id], now); let w = s.w, why = s.why;
      if (!w && now > m.lim) ({ w, why } = forceDecide(m, md[id]));
      if (w) { upd[`mt/${id}/w`] = w; upd[`mt/${id}/why`] = why; upd[`mt/${id}/end`] = now; } });
    if (Object.keys(upd).length) { B.update(`rooms/${PIN()}/game`, upd); if (g.sfx) sfx("tick"); return; }
    if (isTK(g)) {                                           // cada cuadro avanza cuando acaban sus partidos (con 5 s para ver el resultado)
      H.koG = H.koG || {};
      tkGroups(g).forEach(gr => { const ms = rm.filter(([, m]) => m.gid === gr.id && m.r === gr.r), k = g.id + gr.id + ":" + gr.r;
        if (!ms.length || !ms.every(([, m]) => m.w)) { delete H.koG[k]; return; }
        if (!H.koG[k]) H.koG[k] = now + 5000; else if (now >= H.koG[k]) tnKoAdvance(g, gr); });
      const bc2 = $("dClock"); if (bc2) bc2.textContent = ""; return;
    }
    const allDone = rm.length && rm.every(([, m]) => m.w);
    if (allDone) {
      if (g.mod === "duel") { if (!H.koT) { H.koT = now + 3000; } else if (now >= H.koT) { H.koT = 0; endGame(); } }
      else { if (!H.koT) H.koT = now + 9000; const b = $("koNext"); if (b) b.textContent = "▶ " + t("koNextIn", { s: Math.ceil((H.koT - now) / 1000) });
        if (now >= H.koT) { H.koT = 0; koAdvance(g); } }
    } else H.koT = 0;
    const bc = $("dClock"); if (bc) { const lim = rm.some(([, m]) => m.tn || m.fl || m.rd) ? 0 : Math.max(...rm.map(([, m]) => m.lim || 0)); bc.textContent = lim && rm.length && !allDone ? "⏱ " + fmt(lim - now) : ""; }
  }
  function matchCard(id, m, g, live) {
    if (m.tn) return tnCard(id, m);
    if (m.fl) return flCard(id, m);
    if (m.rd) { const A = AV(); return A ? A.tarjeta(id, m, (R().md || {})[id], pName, pAv) : `<div class="mcard"><b>${esc(pName(m.a))}</b> – <b>${esc(pName(m.b))}</b></div>`; }
    if (m.why === "bye") return `<div class="mcard bye">${pAv(m.a)}<b>${esc(pName(m.a))}</b><span class="muted">${esc(t("byeT"))}</span></div>`;
    const s = matchState(m, (R().md || {})[id], EN(G())), dots = (u, X) => { let h = ""; for (let i = 0; i < m.q.length; i++) { const x = X[i]; h += `<i class="${x ? (x.ok ? "y" : "n") : ""}"></i>`; } return h; };
    const md = (R().md || {})[id] || {}, A = md[m.a] || {}, Bv = m.b === "bot" ? botAns(m, EN(G())) : (md[m.b] || {});
    const side = (u, c, X) => `<div class="ms${m.w === u ? " win" : m.w ? " lose" : ""}">${pAv(u)}<b>${esc(pName(u))}</b><span class="mscore">${c}</span><div class="mdots">${dots(u, X)}</div></div>`;
    return `<div class="mcard${m.w ? " done" : ""}">${side(m.a, s.ca, A)}<span class="vs">${s.sd >= 0 && !m.w ? "⚡" : "–"}</span>${side(m.b, s.cb, Bv)}
      ${m.w ? `<div class="mwhy">${esc(t("why_" + m.why))}</div>` : s.sd >= 0 ? `<div class="mwhy">⚡ ${esc(t("suddenDeath"))}</div>` : ""}</div>`;
  }
  function renderDuelHost(g) {
    const el = $("hBody"), r = curRound(g), rm = roundMatches(g), done = rm.length && rm.every(([, m]) => m.w);
    let bracket = "";
    if (g.mod === "ko") {
      const rounds = [...new Set(vals(g.mt).map(m => m.r))].sort((a, b) => a - b);
      bracket = `<div class="bracket">${rounds.map(x => `<div class="bcol"><h4>${esc(t("roundN", { n: x }))}</h4>${ents(g.mt).filter(([, m]) => m.r === x).map(([id, m]) => `<div class="bm">${m.why === "bye" ? `${esc(pName(m.a))} <small>(${esc(t("byeT"))})</small>` : `<span class="${m.w === m.a ? "bw" : ""}">${esc(pName(m.a))}</span> · <span class="${m.w === m.b ? "bw" : ""}">${esc(pName(m.b))}</span>`}</div>`).join("")}</div>`).join("")}</div>`;
    }
    const fans = ents(R().role).filter(([, x]) => x && x.r === "fan");
    el.innerHTML = `<div id="dTop"><span>${isTK(g) ? GAMES[g.gm].ico + " " + esc(t("ko_" + g.ko.type)) + " · " + esc(t("tnKoLive", { n: tkGroups(g).length })) : g.mod === "ko" ? esc(t("roundN", { n: r })) + " · " + esc(t("ko_" + g.ko.type)) : "⚔️ " + esc(t("mod_duel"))}</span><span id="dClock"></span></div>
      ${g.rd ? `<div id="arGrande"></div>` : ""}<div class="mgrid">${rm.map(([id, m]) => matchCard(id, m, g)).join("")}</div>
      ${g.mod === "ko" && done && !isTK(g) ? `<div class="row c"><button class="btn acc" id="koNext" style="font-size:var(--t18)">▶ ${esc(t("koNext"))}</button></div>` : ""}
      ${bracket}
      ${fans.length ? `<p class="muted">📣 ${esc(t("fansN", { n: fans.length }))}</p>` : ""}
      <div class="row c"><button class="btn bad" id="dEnd">✖ ${esc(t("endNow"))}</button></div>`;
    if (g.rd) { const A = AV(); if (A) A.grande(g, $("arGrande"), rm); }
    $("dEnd").onclick = async () => { if (await confirmBox(t("endNowConfirm"), t("endNow"))) endGame(); };
    const kn = $("koNext"); if (kn) kn.onclick = () => { kn.disabled = true; H.koT = 0; koAdvance(G()); };
  }

  /* ---------- ALUMNO: jugar un partido ---------- */
  let MS = null;                                   // estado del partido del alumno
  function myMatch(g, uid) { const L = roundMatches(g).filter(([, m]) => m.a === uid || m.b === uid); return L.length ? L[0] : null; }
  async function startDuelPlayer(pin, g) {
    stopPlayer(); stopDuel();
    const uid = me().uid;
    MS = { pin, uid, gid: g.id, g, mid: null, md: {}, ans: {}, i: -1, busy: false, st: null, offs: [], tick: null, role: null, S: {}, fxDone: new Set(), practice: null, ammo: 0, hit: 0, mdAll: {} };
    IMGS.pin = pin; IMGS.src = null; IMGS.aud = null; IMGS.iv = undefined; try { IMGS.owner = await B.get(`rooms/${pin}/owner`) || ""; } catch (e) {}
    vqStudentEnv();
    (g.imgs || []).forEach(id => qImg(id));
    show("sPlay"); if (window.JUG) JUG.cierra(); $("pTop").innerHTML = `<div id="hud"><span id="hScore"></span><span id="hPos"></span><span id="hClock"></span></div>`;
    $("pBody").innerHTML = `<div id="mHead"></div><div id="pGame"><div id="qBox"></div><div id="qFeedback"></div></div><div id="pSide"></div>`;
    MS.offs.push(B.on(`rooms/${pin}/players`, v => { if (!MS) return; MS.players = v || {}; }));
    MS.offs.push(B.on(`rooms/${pin}/role/${uid}`, v => { if (!MS) return; MS.role = v; duelView(); }));
    MS.offs.push(B.on(`rooms/${pin}/sc`, v => { if (!MS) return; MS.S = v || {}; MS.ammo = ((v || {})[uid] || {}).ammo || 0; }));
    if (window.INF) MS.offs.push(INF.escucha(pin, uid));
    MS.offs.push(B.on(`rooms/${pin}/fx/${uid}`, v => duelFx(v || {})));            // 14D·b2: interferencias de la afición (eliminatorias) y del profe (🎭, en todos los partidos)
    MS.tick = setInterval(duelPlayerTick, 250);
    onDuelUpdate(g);
  }
  function stopDuel() { if (!MS) return; if (ARV) ARV.para(); if (MS.tp) { MS.tp.fin(); MS.tp = null; } vqRestoreEnv(); duelPauseUI(null); clearInterval(MS.tick); MS.offs.forEach(u => { try { u(); } catch (e) {} }); if (MS.mdOff) try { MS.mdOff(); } catch (e) {} if (MS.allOff) try { MS.allOff(); } catch (e) {} if (MS.frOff) try { MS.frOff(); } catch (e) {} (MS.flOffs || []).forEach(u => { try { u(); } catch (e) {} }); MS = null; }
  function duelPauseUI(g) {                       // 14D·b2: ⏸ también en Partido, Eliminatorias, Tenis y Flota (el reloj efectivo se para: EN)
    let ov = $("gPause"); if (!ov) { ov = document.createElement("div"); ov.id = "gPause"; document.body.append(ov); }
    if (g && g.pz && g.st === "play") { if (!ov.classList.contains("on")) { ov.innerHTML = `<div class="gpbox">⏸<b>${esc(t("jgPausedT"))}</b><small>${esc(t("jgPausedH"))}</small></div>`; ov.classList.add("on"); } }
    else ov.classList.remove("on");
  }
  function onDuelUpdate(g) {
    if (!MS) return; MS.g = g; setTC(g.tc); duelPauseUI(g);
    { const mm0 = myMatch(g, MS.uid), m0 = mm0 && mm0[1];                         // 14D·b2: aviso de las troleadas del profe a este jugador (las nuevas, no las que ya había al entrar)
      if (m0) { const meI = m0.a === MS.uid ? 0 : 1;
        if (MS.trMid !== mm0[0]) { MS.trMid = mm0[0]; MS.trSeen = new Set(Object.keys(m0.tr || {})); }
        ents(m0.tr || {}).forEach(([id, e]) => { if (MS.trSeen.has(id)) return; MS.trSeen.add(id); if (e && e.to === meI) gtoast(`${TR_ICO[e.k] || "🎭"} ${esc(t("trYou", { j: t("tr_" + e.k), h: t("tr_" + e.k + "H") }))}`, "bad"); }); } }
    if (g.st === "end") return duelFinal();
    const mm = myMatch(g, MS.uid);
    if (mm && mm[0] !== MS.mid) {                   // partido nuevo (ronda nueva)
      SEQ.quita(); MS.finP = false; MS.flVe = 0;
      if (MS.mdOff) try { MS.mdOff(); } catch (e) {}
      MS.mid = mm[0]; MS.md = {}; MS.i = -1; MS.busy = false; MS.shown = null; MS.result = false; MS.mine = {}; MS.r = null; MS.sub = null; MS.practice = false;
      MS.mdOff = B.on(`rooms/${MS.pin}/md/${MS.mid}`, v => { if (!MS) return; MS.md = v || {}; duelView(); });
    }
    if (!mm) MS.mid = null;
    const needAll = !mm || (MS.role && (MS.role.r === "spec" || MS.role.r === "fan"));
    if (needAll && !MS.allOff) MS.allOff = B.on(`rooms/${MS.pin}/md`, v => { if (!MS) return; MS.mdAll = v || {}; sideView(); });
    if (needAll && isFL(g) && !MS.frOff) MS.frOff = B.on(`rooms/${MS.pin}/fr`, v => { if (!MS) return; MS.frAll = v || {}; sideView(); });
    duelView();
  }
  const quitaEsc = () => { const v = $("arVivo"); if (v) { v.remove(); if (ARV) ARV.para(); if (MS) MS.ar = null; } if (MS && MS.tp) { MS.tp.fin(); MS.tp = null; } };
  const myM = () => MS && MS.mid && MS.g.mt ? MS.g.mt[MS.mid] : null;
  function duelView() {
    if (!MS || MS.g.st !== "play") return;
    const g = MS.g, m = myM();
    if (!m || !(m.rd || m.tn) || m.why === "bye") quitaEsc();
    if (!m) return elimView();
    $("pSide").innerHTML = "";
    const opp = m.a === MS.uid ? m.b : m.a, now = EN(g);
    if (m.why === "bye" && MG(g.gm)) {
      setH($("mHead"), `<div class="row c"><span class="tbadge big" style="background:var(--hu);color:var(--ink)">🎟 ${esc(t("tnByeBadge"))}</span></div>`);
      $("hScore").textContent = GAMES[g.gm].ico; $("hClock").textContent = "";
      if (!MS.practice) { MS.practice = true; MS.shown = "practice"; practiceDuelNext(); }
      return;
    }
    if (m.why === "bye") { $("mHead").innerHTML = ""; $("qBox").innerHTML = `<div class="center" style="min-height:40vh"><h1>🎟 ${esc(t("byeYou"))}</h1><p class="muted">${esc(t("waitNextRound"))}</p></div>`; $("qFeedback").innerHTML = ""; return; }
    if (m.tn) return tnView(m, opp, now);
    if (m.fl) return flView(m, opp, now);
    if (m.rd) { const A = AV(); return A ? A.vista(m, opp, now) : undefined; }
    const s = matchState(m, MS.md, now), meA = m.a === MS.uid, mine = meA ? s.ca : s.cb, his = meA ? s.cb : s.ca;
    setH($("mHead"), `<div class="mhead"><div class="ms">${avImg(V.myAv())}<b>${esc(t("you"))}</b><span class="mscore">${mine}</span></div><span class="vs">${s.sd >= 0 && !m.w ? "⚡" : "VS"}</span><div class="ms">${pAvP(opp)}<b>${esc(pNameP(opp))}</b><span class="mscore">${his}</span></div></div>`);
    $("hScore").textContent = g.mod === "ko" ? t("roundN", { n: curRound(g) }) : "⚔️";
    if (now < m.at) { MS.shown = "count"; setH($("qBox"), `<div class="center" style="min-height:40vh"><h1>⚔️ ${esc(t("vsName", { name: pNameP(opp) }))}</h1><p class="muted">${esc(t("startsIn", { s: Math.ceil((m.at - now) / 1000) }))}</p></div>`); return; }
    if (m.w) { if (!MS.result) { MS.result = true; const won = m.w === MS.uid; if (g.sfx) sfx(won ? "win" : "bad"); if (won) confetti(); }
      const won = m.w === MS.uid; MS.shown = "result"; MS.q = null; setH($("qBox"), `<div class="center" style="min-height:40vh"><h1>${won ? "🏆 " + esc(t("youWon")) : "😔 " + esc(t("youLost"))}</h1><p class="muted">${esc(t("why_" + m.why))} · ${mine} – ${his}</p>
        <p style="font-size:var(--t18)">${esc(g.mod === "ko" ? (won ? t("waitNextRound") : (g.ko.type === "A" ? t("koOutA") : t("koOutC"))) : t("waitTeacher"))}</p></div>`); $("qFeedback").innerHTML = ""; return; }
    if (MS.busy) return;
    const A = MS.md[MS.uid] || {}, n = m.q.length;
    let i = 0; while (A[i]) i++;
    if (i >= n) {
      if (s.sd >= 0 && i === s.sd) return showDuelQ(m, i);
      if (s.sd >= 0 && i > s.sd) { waitCard(t("waitOpp")); return; }
      waitCard(s.da >= n && s.db < n ? t("waitOppFinish") : t("waitOpp")); return;
    }
    showDuelQ(m, i);
  }
  function waitCard(msg) { if (MS.shown === "wait:" + msg) return; MS.shown = "wait:" + msg; MS.q = null; $("qBox").innerHTML = `<div class="center" style="min-height:30vh"><h2>⏳ ${esc(msg)}</h2></div>`; $("qFeedback").innerHTML = ""; }
  const pNameP = uid => uid === "bot" ? t("bot") : ((MS && MS.players && MS.players[uid]) || {}).name || (MS && MS.S[uid] && MS.S[uid].name) || "?";
  const pAvP = uid => uid === "bot" ? `<span class="av" style="font-size:var(--t28);line-height:40px;text-align:center">🤖</span>` : avImg(((MS && MS.players && MS.players[uid]) || {}).av);
  function showDuelQ(m, i) {
    const key = MS.mid + ":" + i; if (MS.shown === key) return; MS.shown = key;
    const n = m.q.length, k = i < n ? m.q[i] : m.sd[i - n], q = MS.g.qs[k];
    MS.i = i; MS.q = q; MS.st = { ans: null }; MS.qStart = EN(MS.g);
    $("qFeedback").innerHTML = i >= n ? `<div class="verdict wait">⚡ ${esc(t("suddenDeath"))}</div>` : "";
    renderQ($("qBox"), q, MS.st, { interactive: true, voice: MS.g.voice, noHint: MS.g.pistas === false, onPick: ans => duelSubmit(ans) });
    if (q.sp && (MS.g.voice || q.t === "dict" || q.t === "repetir")) say(q.sp);
    $("hPos").textContent = i < n ? t("qNofN", { k: i + 1, n }) : "⚡";
  }
  /* 16C: en los partidos no hay tiempo de proponer nada entre preguntas: los fallos de palabra o traducción salen al final */
  function duelLog(q, given, ok, timeout) { if (!ok && !timeout && given != null && !soloPista(q, given, MS.st) && window.SUGL && SUGL.de(q)) (MS.fails = MS.fails || []).push({ q, given }); }
  function duelSubmit(ans, timeout) {
    if (!MS || MS.busy || !MS.q) return;
    if (MS.g.pz && !timeout) return;                                                       // 14D·b2: en pausa no se contesta
    const q = MS.q, ok = !timeout && isRight(q, ans, MS.st), ms = Math.max(0, EN(MS.g) - MS.qStart), i = MS.i, mid = MS.mid;
    MS.busy = true; duelLog(q, ans, ok, timeout);
    B.set(`rooms/${MS.pin}/md/${mid}/${MS.uid}/${i}`, { ok, ms, g: timeout ? "⏰" : givenOf(q, ans, MS.st), ...pisDe(q, ans, MS.st) });
    if (MS.g.sfx) sfx(ok ? "ok" : "bad");
    const M = MS; muestraResp({ q, st: MS.st, given: ans, ok, tarde: timeout, id: "qNext" }).then(() => { if (MS !== M) return; MS.busy = false; MS.shown = null; duelView(); });
  }
  function duelPlayerTick() {
    if (!MS || MS.g.st !== "play" || MS.busy || MS.g.pz) return;                          // 14D·b2: en pausa no avanza nada
    const m = myM(), now = EN(MS.g);
    if (m && m.tn) return tnTick(m, now);
    if (m && m.fl && m.why !== "bye") return flTick(m, now);
    if (m && m.rd && m.why !== "bye") { const A = AV(); if (A) A.reloj(m, now); return; }
    if (m && !m.w && MS.q && MS.shown === MS.mid + ":" + MS.i) {
      const left = (MS.g.duel.tq && MS.q.tm ? MS.q.tm : MS.g.duel.timer) * 1000 - (now - MS.qStart); $("hClock").textContent = "⏱ " + Math.max(0, Math.ceil(left / 1000));
      if (left <= 0) return duelSubmit(null, true);
      if (m.b === "bot") duelView();                        // la máquina va contestando
      return;
    }
    if ($("hClock")) $("hClock").textContent = "";
    duelView();                                             // cuenta atrás, espera al rival, resultado…
  }
  /* repintar solo si cambia (así no se pierden toques en los botones que se repintan cada 250 ms) */
  const setH = (el, h) => { if (!el) return false; if (el._h === h && el.firstElementChild && el.firstElementChild === el._fc) return false; el.innerHTML = h; el._h = h; el._fc = el.firstElementChild; return true; };
  function duelFx(all) {
    if (!MS) return; const int = { soft: 4000, med: 7000, hard: 10000 }[(MS.g.ko || {}).fanInt] || 7000;
    ents(all).forEach(([id, o]) => { if (MS.fxDone.has(id)) return; MS.fxDone.add(id);
      if (o.t === "jam") { applyJam(o.kind, int); gtoast(`${JAMS[o.kind] || "🌀"} ${esc(t("fxJamFan", { name: fxFrom(o), j: t("jam_" + o.kind) }))}`, "bad"); }
      B.update(`rooms/${MS.pin}/sc/${MS.uid}`, { hit: B.now(), name: V.myName() }); B.remove(`rooms/${MS.pin}/fx/${MS.uid}/${id}`); });
  }
  /* ---------- eliminados (cerrada): espectador, afición o entrenamiento ---------- */
  function elimView() {
    const g = MS.g, ro = MS.role;
    $("hScore").textContent = g.mod === "ko" ? t("roundN", { n: curRound(g) }) : "⚔️"; $("hPos").textContent = ""; $("hClock").textContent = "";
    if (g.mod !== "ko") { $("mHead").innerHTML = ""; $("qBox").innerHTML = `<div class="center"><h2>⏳ ${esc(t("waitTeacher"))}</h2></div>`; return; }
    const elim = (g.ko.elim || {})[MS.uid];
    if (!elim && g.ko.type === "C") { const rk = (g.ko.rank || {})[MS.uid]; $("mHead").innerHTML = ""; $("qFeedback").innerHTML = "";
      setH($("qBox"), `<div class="center"><h2>${rk ? "🏅 " + esc(t("koFinalPos", { p: rk })) : "⏳ " + esc(t("waitNextRound"))}</h2>${rk ? `<p class="muted">${esc(t("waitTeacher"))}</p>` : ""}</div>`); return; }
    if (!ro) {
      if (MS.shown === "roles") return; MS.shown = "roles"; $("mHead").innerHTML = ""; $("qFeedback").innerHTML = "";
      $("qBox").innerHTML = `<div class="center"><h1>😔 ${esc(t("koOutA"))}</h1><p style="font-size:var(--t18)">${esc(t("rolePick"))}</p>
        <div class="tgts" style="max-width:420px;width:100%"><button class="btn" data-ro="spec">👀 ${esc(t("role_spec"))}<small>${esc(t("roleh_spec"))}</small></button>
        <button class="btn" data-ro="fan">📣 ${esc(t("role_fan"))}<small>${esc(t(g.ko.fanTroll ? "roleh_fan" : "roleh_fan0"))}</small></button>
        <button class="btn" data-ro="train">🏋 ${esc(t("role_train"))}<small>${esc(t("roleh_train"))}</small></button></div></div>`;
      $("qBox").querySelectorAll("[data-ro]").forEach(b => b.onclick = () => { B.set(`rooms/${MS.pin}/role/${MS.uid}`, { r: b.dataset.ro }); });
      return;
    }
    if (ro.r === "fan" && (!ro.f || (g.ko.elim || {})[ro.f] || !aliveIds(g).includes(ro.f))) { MS.practice = false; return pickFav(); }
    if (!MS.allOff) MS.allOff = B.on(`rooms/${MS.pin}/md`, v => { if (!MS) return; MS.mdAll = v || {}; sideView(); });
    if (isFL(g) && !MS.frOff) MS.frOff = B.on(`rooms/${MS.pin}/fr`, v => { if (!MS) return; MS.frAll = v || {}; sideView(); });
    if (ro.r === "train" || ro.r === "fan") { if (!MS.practice) { MS.practice = true; MS.shown = "practice"; practiceDuelNext(); } }
    else { MS.practice = false; $("qBox").innerHTML = ""; $("qFeedback").innerHTML = ""; }
    if (setH($("mHead"), `<div class="row c"><span class="tbadge big" style="background:var(--hu);color:var(--ink)">${esc({ spec: "👀 ", fan: "📣 ", train: "🏋 " }[ro.r] + t("role_" + ro.r))}</span><button class="btn small" id="roChange">${esc(t("roleChange"))}</button></div>`))
      $("roChange").onclick = () => { MS.practice = false; MS.shown = null; B.remove(`rooms/${MS.pin}/role/${MS.uid}`); };
    sideView();
  }
  function aliveIds(g) { return [...new Set(roundMatches(g).flatMap(([, m]) => [m.a, m.b]).filter(u => u && u !== "bot" && !(g.ko.elim || {})[u]))]; }
  function pickFav() {
    const g = MS.g, ids = aliveIds(g); if (MS.shown === "fav:" + ids.join()) return; MS.shown = "fav:" + ids.join();
    $("mHead").innerHTML = ""; $("qFeedback").innerHTML = "";
    $("qBox").innerHTML = `<div class="center"><h2>📣 ${esc(t("favPick"))}</h2><div class="pgrid" style="width:100%;max-width:560px">${ids.map(u => `<button class="pcard" data-fav="${esc(u)}">${pAvP(u)}<span class="pn">${esc(pNameP(u))}</span></button>`).join("")}</div>
      <button class="btn small" id="favBack" style="margin-top:10px">${esc(t("back"))}</button></div>`;
    $("qBox").querySelectorAll("[data-fav]").forEach(b => b.onclick = () => { MS.shown = null; B.set(`rooms/${MS.pin}/role/${MS.uid}`, { r: "fan", f: b.dataset.fav }); });
    $("favBack").onclick = () => B.remove(`rooms/${MS.pin}/role/${MS.uid}`);
  }
  function sideView() {
    if (!MS || !MS.role || myM()) return;
    const g = MS.g, ro = MS.role, rm = roundMatches(g);
    let h = "";
    if (ro.r === "fan" && ro.f) {
      const mm = rm.find(([, m]) => m.a === ro.f || m.b === ro.f);
      h += `<h3>📣 ${esc(t("yourFav", { name: pNameP(ro.f) }))} · ⭐ ${((MS.S[MS.uid] || {}).fan || 0)}</h3>`;
      if (mm) { const [id, m] = mm, opp = m.a === ro.f ? m.b : m.a; h += fanMatchHTML(id, m);
        if (g.ko.fanTroll && opp && opp !== "bot" && !m.w) { const os = MS.S[opp] || {}, cool = os.hit && B.now() - os.hit < 15000;
          h += `<div class="row c"><button class="btn acc" id="fanTroll" ${MS.ammo > 0 && !cool ? "" : "disabled"}>🌀 ${esc(t("fanTrollBtn", { name: pNameP(opp) }))} (${MS.ammo})</button></div><p class="muted" style="text-align:center;font-size:var(--t13)">${esc(cool ? t("fanCool") : t("fanAmmoHelp"))}</p>`; } }
    }
    if (ro.r === "spec" || ro.r === "fan") h += `<h3>${esc(t("roundN", { n: curRound(g) }))}</h3><div class="mgrid small">${rm.map(([id, m]) => fanMatchHTML(id, m)).join("")}</div>`;
    if (!setH($("pSide"), h)) return;
    const ft = $("fanTroll"); if (ft) ft.onclick = () => {
      const mm = rm.find(([, m]) => m.a === ro.f || m.b === ro.f); if (!mm || MS.ammo <= 0) return; const m = mm[1], opp = m.a === ro.f ? m.b : m.a, j = pick(Object.keys(JAMS));
      B.push(`rooms/${MS.pin}/fx/${opp}`, { t: "jam", kind: j, from: V.myName(), at: B.now() }); B.update(`rooms/${MS.pin}/sc/${MS.uid}`, { ammo: MS.ammo - 1, name: V.myName() });
      gtoast("🌀 " + esc(t("fanSent", { j: t("jam_" + j), name: pNameP(opp) })), "good"); };
  }
  function fanMatchHTML(id, m) {
    if (m.fl) return flFan(id, m); if (m.rd) { const A = AV(); return A ? A.tarjeta(id, m, MS.mdAll[id], pNameP, pAvP) : ""; }
    if (m.tn) { const r = TN.replay(m, MS.mdAll[id] || {}, EN(MS.g)); return `<div class="mcard tn${m.w ? " done" : ""}">${tnBoard(m, r.s, pNameP, pAvP, -1)}</div>`; }
    if (m.why === "bye") return `<div class="mcard bye"><b>${esc(pNameP(m.a))}</b> <span class="muted">${esc(t("byeT"))}</span></div>`;
    const s = matchState(m, MS.mdAll[id] || {}, EN(MS.g));
    return `<div class="mcard${m.w ? " done" : ""}"><div class="ms${m.w === m.a ? " win" : ""}">${pAvP(m.a)}<b>${esc(pNameP(m.a))}</b><span class="mscore">${s.ca}</span></div><span class="vs">${s.sd >= 0 && !m.w ? "⚡" : "–"}</span><div class="ms${m.w === m.b ? " win" : ""}">${pAvP(m.b)}<b>${esc(pNameP(m.b))}</b><span class="mscore">${s.cb}</span></div></div>`;
  }
  function practiceDuelNext() {
    const mm = myM(); if (!MS || !MS.practice || (mm ? mm.why !== "bye" : !MS.role)) return; if (!MS.pk) MS.pk = QG.picker(MS.g.qs); const qk = MS.pk.next(), q = MS.g.qs[qk]; MS.q = q; MS.st = { ans: null }; $("qFeedback").innerHTML = "";
    renderQ($("qBox"), q, MS.st, { interactive: true, onPick: ans => { if (!MS || !MS.practice) return; const ok = isRight(q, ans, MS.st); MS.pk.result(qk, ok);
      const M = MS; muestraResp({ q, st: MS.st, given: ans, ok, expl: true, id: "qNext" }).then(v => { if (v && MS === M) practiceDuelNext(); });
      if (ok && MS.role && MS.role.r === "fan") { const a = Math.min(5, MS.ammo + 1); MS.ammo = a; B.update(`rooms/${MS.pin}/sc/${MS.uid}`, { ammo: a, name: V.myName() }); }
    } });
  }
  /* mis aciertos y fallos en el partido que tengo delante */
  const misPis = () => { const m = myM(); return m ? Object.values((m.fl ? MS.flAns : (MS.md || {})[MS.uid]) || {}).filter(x => x && x.pi && !x.ok).length : 0; };      // las que he escrito bien, pero con pista
  function misDatos() {
    const m = myM(); if (!m || m.why === "bye") return null; const me = m.a === MS.uid ? 0 : 1, x = m.tn ? TN.replay(m, MS.md, Infinity).s.st[me] : m.fl ? FL.replay(m, frList(MS.fr), Infinity).st[me] : m.rd && window.RD ? RD.replay(m, MS.md, Infinity).s.st[me] : null;
    if (x) { const ok = m.fl ? x.qok : x.hit, n = m.fl ? x.turns : x.sh, pis = Math.min(n - ok, misPis()); return { ok, mal: n - ok - pis, pis }; } const L = Object.values((MS.md || {})[MS.uid] || {}).filter(y => y && y.ok != null), ok = L.filter(y => y.ok).length, pis = misPis(); return { ok, mal: L.length - ok - pis, pis };
  }
  /* al acabar un partido: pantalla 1, quién ha ganado; pantalla 2, los números (pinta) */
  function finPartido(won, sub, pinta, mas) {
    if (MS.finV === MS.mid) return MS.finP ? undefined : pinta(); const M = MS, id = MS.mid; MS.finV = id; MS.finP = true; $("qFeedback").innerHTML = "";
    SEQ.previo($("qBox"), Object.assign({ tit: won ? "🏆 " + t("youWon") : "😔 " + t("youLost"), sub }, mas)).then(() => { M.finP = false; if (MS === M && MS.mid === id && MS.g.st === "play") { MS.shown = null; duelView(); } });
  }
  function duelFinal() {
    if (!MS) return; const g = MS.g; clearInterval(MS.tick); quitaEsc(); SEQ.quita(); MS.finP = false;
    let h;
    if (g.mod === "ko") { const r = (g.ko.rank || {})[MS.uid]; h = `<h1>${r === 1 ? "🥇" : r === 2 ? "🥈" : r === 3 ? "🥉" : "🏅"} ${esc(r ? t("koFinalPos", { p: r }) : t("theEnd"))}</h1>`; if (r === 1) confetti(); }
    else { const m = myM(); h = m && m.w ? `<h1>${m.w === MS.uid ? "🏆 " + esc(t("youWon")) : "😔 " + esc(t("youLost"))}</h1>` : `<h1>🏁 ${esc(t("theEnd"))}</h1>`; }
    const fan = (MS.S[MS.uid] || {}).fan, mis = g.mod === "duel" ? misDatos() : null; if (mis && mis.ok + mis.mal + mis.pis) h += SEQ.anillo({ ok: mis.ok, mal: mis.mal, pis: mis.pis, tit: t("sqTuyo") }) + (myM().tn ? tnPairStats(TN.replay(myM(), MS.md, Infinity).s, myM().a === MS.uid ? 0 : 1) : ""); if (fan) h += `<p style="font-size:var(--t18)">📣 ⭐ ${esc(t("fanPts", { n: fan }))}</p>`;
    $("mHead").innerHTML = ""; $("pSide").innerHTML = ""; $("qFeedback").innerHTML = "";
    $("qBox").innerHTML = `<div class="center" style="min-height:40vh">${h}<p class="muted">${esc(t("waitTeacher"))}</p></div>`;
    const F = MS.fails || []; if (F.length) { $("pSide").innerHTML = `<div class="card" style="text-align:left;max-width:640px"><h2>${esc(t("sgFails"))}</h2>${F.map((x, i) => `<div class="arow n"><b>✘ ${esc(x.q.lbl || "")}</b><div class="muted">${esc(t("youPut"))}: <b>${esc(gText(x.q, x.given))}</b> · ${esc(t("rightIs"))}: <b>${esc(rText(x.q))}</b></div><div data-sugf="${i}"></div></div>`).join("")}</div>`; sugFinal($("pSide"), MS, F); }
  }

  /* ===================== HUNDIR LA FLOTA (Fase 9) =====================
     Partido = game.mt[id] con m.fl = {size, rep, pw, nt, auto, first, lv, pool, lim, dl}. Lo copia del Tenis: árbitro en el navegador del profesor.
     Secreto: cada flota está en fleets/{pin}/{id}/{uid} (la lee solo ese jugador y el profesor; reglas). El árbitro resuelve y publica
     el resultado de cada turno en rooms/{pin}/fr/{id}/{n} (js/flota.js explica el formato). Al terminar publica las dos flotas en fr/{id}/end.
     Turno: el jugador contesta en md/{id}/{uid}/{k} = {ok, ms, g, at}; si acierta, añade t = [celdas] y pw (potenciador). */
  const isFL = g => !!g && g.gm === "flota";
  const FLC = "ABCDEFGHIJ";
  const flCell = (c, size) => FLC[c % size] + (Math.floor(c / size) + 1);
  const frList = o => { const a = []; if (!o) return a; for (let i = 0; i < 2000; i++) { const e = o[i] !== undefined ? o[i] : o[String(i)]; if (!e) break; a.push(e); } return a; };
  const flShips = f => (f && Array.isArray(f.s) ? f.s : f && f.s ? Object.values(f.s) : []).filter(Boolean).map(s => ({ x: +s.x, y: +s.y, l: +s.l, h: s.h ? 1 : 0 }));
  const flTk = (m, u, n) => TN.tkOn(m.tk && m.tk[u], n);
  /* v0.39-b3: la máquina juega por quien dejó de contestar (relevo, amistosos); el alumno puede volver con «✋ Vuelvo a jugar yo»: escribe md/{partido}/{uid}/back
     y el árbitro cierra el tramo de la máquina (tk/{uid}/to). Si se duerme otra vez, el tramo anterior pasa a tk/{uid}/prev. */
  const tkNew = (old, from, bot, now) => Object.assign({ from, at: now }, bot, old && old.to != null ? { prev: [].concat(Array.isArray(old.prev) ? old.prev : old.prev ? Object.values(old.prev) : [], [[old.from, old.to]]) } : {});
  const tkBack = (tk, mdU) => !!(tk && tk.to == null && mdU && mdU.back && mdU.back > (tk.at || 0));
  const backBtn = () => `<button class="btn acc" id="tkBack" style="margin-top:8px">✋ ${esc(t("b3Back"))}</button>`;
  function wireBack() { const b = $("tkBack"); if (b) b.onclick = () => { if (!MS) return; b.disabled = true; b.textContent = "⏳ " + t("b3BackWait"); B.set(`rooms/${MS.pin}/md/${MS.mid}/${MS.uid}/back`, B.now()); }; }
  const flPwIco = { r: "📡", m: "💣", d: "✌️" };
  /* rejilla: cell(c) → {k: clase, x: texto, b: se puede tocar} */
  function flGrid(size, cell, cls) {
    let h = `<div class="flg${cls ? " " + cls : ""}" style="--n:${size}"><i></i>`;
    for (let x = 0; x < size; x++) h += `<i>${FLC[x]}</i>`;
    for (let y = 0; y < size; y++) { h += `<i>${y + 1}</i>`; for (let x = 0; x < size; x++) { const c = y * size + x, o = cell(c) || {};
      h += o.b ? `<button class="flc ${o.k || ""}" data-flc="${c}" aria-label="${flCell(c, size)}">${o.x || ""}</button>` : `<span class="flc ${o.k || ""}">${o.x || ""}</span>`; } }
    return h + "</div>";
  }
  /* tablero de lo disparado contra un lado: rec = Map celda→estado, sunk = barcos hundidos (celdas), ships = barcos (si se conocen) */
  function flBoardCells(size, rec, sunk, ships, extra) {
    const own = new Set(), sk = new Set(), wk = new Set();
    (ships || []).forEach(s => FL.shipCells(s, size).forEach(c => own.add(c)));
    (sunk || []).forEach(cs => { cs.forEach(c => sk.add(c)); FL.outline(size, cs).forEach(c => wk.add(c)); });
    return c => { const r = rec.get(c), e = extra ? extra(c) : null; let o;
      if (sk.has(c)) o = { k: "k", x: "✖" }; else if (r >= 1) o = { k: "h", x: "✸" }; else if (r === 0) o = { k: "w", x: "•" }; else if (wk.has(c)) o = { k: "wk" }; else o = { k: own.has(c) ? "sh" : "" };
      if (own.has(c) && o.k !== "sh") o.k += " sh";
      return e ? Object.assign(o, e, { k: (o.k || "") + " " + (e.k || "") }) : o; };
  }
  /* ---------- colocación (también la usan los deberes, js/hw.js) ---------- */
  function flPlacer(el, size, nt, init, done) {
    const lens = FL.lensOf(size).slice().sort((a, b) => b - a), P = { ships: (init || []).slice(), h: 1, err: "" };
    const pend = () => { const r = lens.slice(); P.ships.forEach(s => { const i = r.indexOf(s.l); if (i >= 0) r.splice(i, 1); }); return r; };
    const draw = () => {
      const rest = pend(), cur = rest[0], own = new Map(); P.ships.forEach((s, n) => FL.shipCells(s, size).forEach(c => own.set(c, n)));
      el.innerHTML = `<div class="flplace"><p class="muted" style="margin:4px 0">${esc(t(rest.length ? "flPlaceHelp" : "flPlaceDone"))}</p>
        <div class="row c">${lens.map((l, i) => `<span class="flship${i === lens.length - rest.length ? " cur" : ""}${i < lens.length - rest.length ? " ok" : ""}">${"■".repeat(l)}</span>`).join("")}</div>
        ${flGrid(size, c => ({ b: true, k: own.has(c) ? "sh" : "" }), "big")}
        <p class="msg bad" style="min-height:1.2em;margin:2px 0">${esc(P.err)}</p>
        <div class="row c"><button class="btn" id="flRot">↻ ${esc(t(P.h ? "flHoriz" : "flVert"))}</button><button class="btn" id="flRnd">🎲 ${esc(t("flRandom"))}</button><button class="btn" id="flClr">🗑 ${esc(t("flClear"))}</button>
        <button class="btn acc" id="flOk" ${rest.length ? "disabled" : ""}>✔ ${esc(t("flReady"))}</button></div>${cur ? `<p class="muted c" style="margin:2px 0">${esc(t("flNext", { n: cur }))}</p>` : ""}</div>`;
      el.querySelectorAll("[data-flc]").forEach(b => b.onclick = () => {
        const c = +b.dataset.flc; P.err = "";
        if (own.has(c)) { P.ships.splice(own.get(c), 1); return draw(); }
        if (!cur) return draw();
        const [x, y] = FL.xy(c, size), sh = { x, y, l: cur, h: P.h };
        if (FL.validPartial(size, P.ships.concat([sh]), nt)) P.ships.push(sh); else P.err = t(nt ? "flBadNt" : "flBad");
        draw(); });
      el.querySelector("#flRot").onclick = () => { P.h = P.h ? 0 : 1; draw(); };
      el.querySelector("#flRnd").onclick = () => { P.ships = FL.randomFleet(size, nt); P.err = ""; draw(); };
      el.querySelector("#flClr").onclick = () => { P.ships = []; P.err = ""; draw(); };
      el.querySelector("#flOk").onclick = () => { if (!pend().length && FL.validate(size, P.ships, nt)) done(P.ships.slice()); };
    };
    draw();
    return { ships: () => P.ships.slice(), finish: () => done(FL.complete(size, P.ships, nt)) };
  }
  /* ---------- árbitro (navegador del profesor) ---------- */
  function flFleets() { const pin = PIN(); if (H.flPin !== pin) { if (H.flOff) try { H.flOff(); } catch (e) {} H.flPin = pin; H.FLT = {}; H.flOff = B.on("fleets/" + pin, v => { H.FLT = v || {}; }); } return H.FLT || {}; }
  function flFleetOf(id, u) { H.flFix = H.flFix || {}; const loc = (H.flFix[id] || {})[u]; if (loc) return loc; const f = (flFleets()[id] || {})[u]; return f && f.s ? flShips(f) : null; }
  function flSetFleet(id, u, ships, extra) { H.flFix = H.flFix || {}; (H.flFix[id] = H.flFix[id] || {})[u] = ships; B.set(`fleets/${PIN()}/${id}/${u}`, Object.assign({ s: ships, rdy: true }, extra || {})); }
  function flReferee(id, m, mdM, now, upd) {
    const f = m.fl, size = f.size, uids = [m.a, m.b], human = uids.filter(u => u && u !== "bot"); H.flW = H.flW || {};
    flFleets();
    if (!m.st) {                                                // colocación
      if (m.b === "bot" && !flFleetOf(id, "bot")) flSetFleet(id, "bot", FL.randomFleet(size, f.nt));
      if (f.auto) human.forEach(u => { if (!flFleetOf(id, u)) flSetFleet(id, u, FL.randomFleet(size, f.nt), { auto: 1 }); });
      const ready = u => { const x = flFleetOf(id, u); return x && FL.validate(size, x, f.nt) && ((H.flFix[id] || {})[u] || ((flFleets()[id] || {})[u] || {}).rdy); };
      const dl = m.at + (f.auto ? 2500 : FL.PLACE_MS);
      if (now < m.at) return;
      if (human.every(ready) || now >= dl) {
        if (H.flW[id + ":st"]) return; H.flW[id + ":st"] = 1;
        human.forEach(u => { const x = flFleetOf(id, u); if (!x || !FL.validate(size, x, f.nt)) flSetFleet(id, u, FL.complete(size, x || [], f.nt), { auto: 1 }); });
        if (m.b === "bot" && !flFleetOf(id, "bot")) flSetFleet(id, "bot", FL.randomFleet(size, f.nt));
        const st = now + 2500; upd[`mt/${id}/st`] = st; if (f.lim) upd[`mt/${id}/fl/dl`] = st + f.lim * 60000;
      }
      return;
    }
    const fr = frList((R().fr || {})[id]), r = FL.replay(m, fr, now);
    if (r.win !== null) { upd[`mt/${id}/w`] = uids[r.win]; upd[`mt/${id}/why`] = r.lim ? "limit" : "score"; upd[`mt/${id}/end`] = now; flReveal(id, m); return; }
    if (now > m.lim) { const l = FL.leader(r.st); upd[`mt/${id}/w`] = uids[l === null ? 0 : l]; upd[`mt/${id}/why`] = "time"; upd[`mt/${id}/end`] = now; flReveal(id, m); return; }
    if (f.dl && r.sdn && now > f.dl + FL.LATE) { upd[`mt/${id}/w`] = uids[FL.lateWinner(r, m)]; upd[`mt/${id}/why`] = "limit"; upd[`mt/${id}/end`] = now; flReveal(id, m); return; }   // muerte súbita sin impactos: decide el % de preguntas
    const nx = r.nx, n = fr.length, wk = id + ":" + n; if (!nx || H.flW[wk] || now < r.avail) return;
    const who = nx.who, u = uids[who], opp = uids[1 - who], oppF = flFleetOf(id, opp); if (!oppF) return;
    const put = e => { H.flW[wk] = 1; e.by = who; e.k = nx.k; e.at = e.at || now; if (nx.qi >= 0) e.q = nx.qi; B.set(`rooms/${PIN()}/fr/${id}/${n}`, e); scheduleHost(); };
    const shoot = (cells, pw) => {
      if (pw === "r") return put({ ok: 1, pw: "r", c: [cells[0]], rad: FL.radarCount(size, oppF, r.rec[1 - who], cells[0]) });
      let res = FL.resolve(size, oppF, r.rec[1 - who], cells);
      if (!res.c.length) { const c = FL.botShot(size, "easy", r.rec[1 - who], r.sunk[1 - who]); res = FL.resolve(size, oppF, r.rec[1 - who], [c]); pw = null; }
      const e = { ok: 1, c: res.c, r: res.r }; if (res.sk.length) e.sk = res.sk; if (pw) e.pw = pw;
      if (r.sunk[1 - who].length + res.sk.length >= FL.lensOf(size).length) e.win = who;
      put(e);
    };
    if (u !== "bot" && tkBack((m.tk || {})[u], (mdM || {})[u])) { upd[`mt/${id}/tk/${u}/to`] = n; return; }      // v0.39-b3: vuelve a jugar él (desde este turno)
    const bd = u === "bot" ? m.bot : flTk(m, u, n) ? m.tk[u] : null;
    if (bd) {                                                   // la máquina (o la que sigue por alguien desconectado)
      const eta = r.avail + FL.botMs(bd, nx.k); if (now < eta) return;
      if (!FL.botOk(bd, nx.k, nx.level)) return put({ ok: 0, bot: 1, at: eta });
      return shoot([FL.botShot(size, bd.lv, r.rec[1 - who], r.sunk[1 - who])]);
    }
    const a = ((mdM || {})[u] || {})[nx.k];
    if (!a) {                                                   // nadie contesta: fallo por tiempo; ≈ 1 min de silencios → derrota (torneo) o relevo de la máquina (amistoso)
      if (now <= r.avail + shotSec(G(), nx, (G().qs || [])[nx.qi]) * 1000 + 9000) return;
      let c = 0; for (let h = fr.length - 1; h >= 0; h--) { const x = fr[h]; if ((x.by === 1 ? 1 : 0) !== who) continue; if (x.to) c++; else break; }
      const gg = G(), tourney = gg && (gg.mod === "ko" || gg.lg);
      if (c >= 2 && tourney) { H.flW[wk] = 1; upd[`mt/${id}/w`] = opp; upd[`mt/${id}/why`] = "dc"; upd[`mt/${id}/end`] = now; flReveal(id, m); return; }
      if (c >= 2) { if (!H.flW[wk + ":tk"]) { H.flW[wk + ":tk"] = 1; upd[`mt/${id}/tk/${u}`] = tkNew((m.tk || {})[u], n, FL.mkBot("med"), now); } return; }   // la máquina juega este mismo turno en cuanto llegue tk
      return put({ ok: 0, to: 1 });
    }
    if (!a.ok) return put({ ok: 0 });
    if (!a.t) { if (now > (a.at || r.avail) + 25000) shoot([FL.botShot(size, "easy", r.rec[1 - who], r.sunk[1 - who])]); return; }
    const t0 = (Array.isArray(a.t) ? a.t : Object.values(a.t)).map(Number).filter(Number.isInteger);
    let pw = f.pw && FL.PW.includes(a.pw) && r.pu[who].earned > r.pu[who].used ? a.pw : null, cells = t0.slice(0, 1);
    if (pw === "m") { const ok3 = t0.length === 3 && [0, 1].some(d => { const L = FL.cellsFor(size, "m", t0[0], d); return L && L.join() === t0.join(); }); if (ok3) cells = t0; else pw = null; }
    else if (pw === "d") { if (t0.length === 2 && t0[0] !== t0[1]) cells = t0; else pw = null; }
    shoot(cells, pw);
  }
  function flReveal(id, m) { const k = id + ":end"; if (H.flW[k]) return; H.flW[k] = 1; const o = {}; [m.a, m.b].forEach(u => { if (u) o[u] = flFleetOf(id, u) || []; }); B.set(`rooms/${PIN()}/fr/${id}/end`, o); }
  /* ---------- tarjeta del profesor (en vivo y en resultados): solo lo público (se puede proyectar) ---------- */
  function flCard(id, m) {
    const fr = frList((R().fr || {})[id]), r = FL.replay(m, fr, EN(G())), uids = [m.a, m.b], size = m.fl.size, win = m.w || (r.win !== null ? uids[r.win] : null), tot = FL.lensOf(size).length;
    let info;
    if (win) info = `🏆 ${esc(pName(win))}${m.why && m.why !== "score" ? " · " + esc(t("why_" + m.why)) : ""}`;
    else if (r.phase === "place") info = "🚢 " + esc(t("flPlacing"));
    else info = `🎯 ${esc(pName(uids[r.nx.who]))} · D${r.nx.level}${r.sdn ? " · ⚡ " + esc(t("tnSudden")) : m.fl.dl ? " · ⏳ " + fmt(m.fl.dl - EN(G())) : ""}`;
    const side = i => `<div class="flside${win === uids[i] ? " win" : ""}">${pAv(uids[i])}<b>${esc(pName(uids[i]))}</b><span class="muted">💥 ${r.st[i].hit} · ⚓ ${r.st[i].sunk}/${tot}</span>
      ${flGrid(size, flBoardCells(size, r.rec[i], r.sunk[i], null), "mini")}</div>`;
    return `<div class="mcard fl${win ? " done" : ""}" data-fld="${id}" style="cursor:pointer" title="${esc(t("tnDetailT"))}"><div class="flpair">${side(0)}${side(1)}</div><div class="mwhy">${info}</div></div>`;
  }
  function flStatsRows(r, i) { const x = r.st[i]; return { pc: FL.pct(x.hit, x.sh) + " %", sh: x.sh, hit: x.hit, sunk: x.sunk, str: x.maxStreak, q: FL.pct(x.qok, x.turns) + " %", lv: x.byL.map((b, k) => `D${k + 1} ${b.ok}/${b.n}`).join(" · "), pw: FL.PW.map(p => x.pw[p] ? flPwIco[p] + x.pw[p] : "").join(" ") || "—" }; }
  function flStatsTable(r, n0, n1) {
    const a = flStatsRows(r, 0), b = flStatsRows(r, 1), row = (k, f) => `<tr><td>${a[f]}</td><td class="muted">${esc(t(k))}</td><td>${b[f]}</td></tr>`;
    return `<table class="rtab tnpair">${n0 !== undefined ? `<tr><th>${esc(n0)}</th><th></th><th>${esc(n1)}</th></tr>` : ""}${row("flShots", "sh")}${row("flHits", "hit")}${row("flAim", "pc")}${row("flSunk", "sunk")}${row("flStreak", "str")}${row("flQok", "q")}${row("flPwUsed", "pw")}</table>
      <p class="muted" style="font-size:var(--t13);text-align:center">${esc(t("flByLevel"))}: ${esc(a.lv)} | ${esc(b.lv)}</p>`;
  }
  /* detalle: estadísticas y mapa con los disparos numerados (las flotas solo al terminar) */
  function flDetail(id) {
    const g = G(), m = g && g.mt && g.mt[id]; if (!m || !m.fl) return;
    const all = (R().fr || {})[id] || {}, fr = frList(all), r = FL.replay(m, fr, Infinity), uids = [m.a, m.b], size = m.fl.size, end = m.w ? all.end : null;
    const num = i => { const o = {}; let k = 0; fr.forEach(e => { if ((e.by === 1 ? 1 : 0) !== i || !e.ok || e.pw === "r") return; k++; (e.c || []).forEach(c => { if (!o[c]) o[c] = k; }); }); return o; };
    const map = i => { const nb = num(1 - i), ships = end && end[uids[i]] ? flShips({ s: end[uids[i]] }) : null;
      return `<div class="flside"><b>${esc(pName(uids[i]))}</b>${flGrid(size, flBoardCells(size, r.rec[i], r.sunk[i], ships, c => nb[c] ? { x: `<small>${nb[c]}</small>` } : null), "")}</div>`; };
    openModal(`<h2>🚢 ${esc(pName(m.a))} – ${esc(pName(m.b))}</h2><p style="font-size:var(--t18)">${m.w ? "🏆 " + esc(pName(m.w)) + (m.why ? " · " + esc(t("why_" + m.why)) : "") : esc(t("flLive"))}</p>
      ${flStatsTable(r, pName(m.a), pName(m.b))}<h3>${esc(t("flMap"))}</h3><p class="muted" style="font-size:var(--t13)">${esc(t(end ? "flMapHelp" : "flMapHelpLive"))}</p><div class="flpair">${map(0)}${map(1)}</div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("close"))}</button></div>`, { wide: true });
  }
  document.addEventListener("click", e => { const c = e.target.closest && e.target.closest("[data-fld]"); if (c && G() && isFL(G())) flDetail(c.dataset.fld); });
  /* clasificación: 3 por victoria, 1 por derrota (0 si pierde por no contestar); desempate por % de puntería y luego barcos hundidos */
  function flStandings(g) {
    const rows = {}, row = u => rows[u] = rows[u] || { uid: u, w: 0, l: 0, dc: 0, pts: 0, sh: 0, hit: 0, sunk: 0, str: 0, qok: 0, turns: 0 };
    ents(g.mt || {}).forEach(([id, m]) => { if (!m.fl || m.why === "bye") return;
      const r = FL.replay(m, frList((R().fr || {})[id]), Infinity), uids = [m.a, m.b], win = m.w || (r.win !== null ? uids[r.win] : null);
      uids.forEach((u, i) => { if (!u || u === "bot") return; const x = row(u), s = r.st[i];
        if (win) { if (win === u) x.w++; else { x.l++; if (m.why === "dc") x.dc++; } }
        x.sh += s.sh; x.hit += s.hit; x.sunk += s.sunk; x.qok += s.qok; x.turns += s.turns; x.str = Math.max(x.str, s.maxStreak); x.pts = x.w * 3 + x.l - x.dc; }); });
    return Object.values(rows).sort((a, b) => b.pts - a.pts || (b.hit / (b.sh || 1)) - (a.hit / (a.sh || 1)) || b.sunk - a.sunk);
  }
  function flTable(rows) {
    if (!rows.length) return "";
    return `<h3>🏅 ${esc(t("tnTable"))}</h3><div style="overflow:auto"><table class="rtab"><tr><th>#</th><th>${esc(t("name"))}</th><th>${esc(t("pts"))}</th><th>${esc(t("tnW"))}</th><th>${esc(t("tnL"))}</th><th>${esc(t("flAim"))}</th><th>${esc(t("flHits"))}</th><th>${esc(t("flSunk"))}</th><th>${esc(t("flStreak"))}</th><th>${esc(t("flQok"))}</th></tr>
      ${rows.map((x, i) => `<tr><td>${i + 1}</td><td>${pAv(x.uid)} ${esc(pName(x.uid))}</td><td><b>${x.pts}</b></td><td>${x.w}</td><td>${x.l}</td><td>${FL.pct(x.hit, x.sh)} %</td><td>${x.hit}</td><td>${x.sunk}</td><td>${x.str}</td><td>${FL.pct(x.qok, x.turns)} %</td></tr>`).join("")}</table></div>`;
  }
  const flCsvRows = g => [[t("name"), t("pts"), t("tnW"), t("tnL"), t("flAim"), t("flShots"), t("flHits"), t("flSunk"), t("flStreak"), t("flQok")], ...flStandings(g).map(x => [pName(x.uid), x.pts, x.w, x.l, FL.pct(x.hit, x.sh), x.sh, x.hit, x.sunk, x.str, FL.pct(x.qok, x.turns)])];
  const flScoreTxt = (id, m) => { const r = FL.replay(m, frList((R().fr || {})[id]), Infinity); return `💥 ${r.st[0].hit}–${r.st[1].hit} · ⚓ ${r.st[0].sunk}–${r.st[1].sunk}`; };
  /* ---------- alumno ---------- */
  function flSubs() {
    if (MS.flSub === MS.mid) return; MS.flSub = MS.mid; MS.fr = null; MS.myF = null; MS.flAns = {}; MS.tg = null; MS.placer = null; MS.flPwT = 0;
    (MS.flOffs || []).forEach(u => { try { u(); } catch (e) {} });
    const mid = MS.mid;
    MS.flOffs = [B.on(`rooms/${MS.pin}/fr/${mid}`, v => { if (!MS || MS.mid !== mid) return; MS.fr = v || {}; duelView(); }),
      B.on(`fleets/${MS.pin}/${mid}/${MS.uid}`, v => { if (!MS || MS.mid !== mid) return; MS.myF = v || null; duelView(); })];
  }
  function flHead(m, r, me) {
    const uids = [m.a, m.b], tot = FL.lensOf(m.fl.size).length, side = i => `<div class="ms${r.nx && r.nx.who === i ? " turn" : ""}">${i === me ? avImg(V.myAv()) : pAvP(uids[i])}<b>${esc(i === me ? t("you") : pNameP(uids[i]))}</b><span class="mscore">⚓ ${tot - r.sunk[i].length}</span><small class="muted">💥 ${r.st[i].hit}</small></div>`;
    let st = ""; if (m.fl.dl && r.phase === "play") { const rem = m.fl.dl - EN(MS.g); st = `<div class="tnst">${r.sdn || rem <= 0 ? "⚡ " + esc(t("tnSudden")) : "⏳ " + fmt(rem)}</div>`; }
    return `<div class="mhead">${side(me)}<span class="vs">🚢</span>${side(1 - me)}</div>${st}`;
  }
  function flPwKey() { return `vdmFlPw:${MS.mid}`; }
  function flPwHeld(r) { const p = r.pu[MS.me]; return MS.g.fl && MS.g.fl.pw && p.earned > p.used ? p.earned : 0; }
  function flPwChoice(r) { const e = flPwHeld(r); if (!e) return null; const s = LSget(flPwKey(), null); return s && s.e === e ? s.t : null; }
  function flView(m, opp, now) {
    flSubs();
    const g = MS.g, me = m.a === MS.uid ? 0 : 1, uids = [m.a, m.b], size = m.fl.size, fr = frList(MS.fr), r = FL.replay(m, fr, now); MS.r = r; MS.me = me;
    $("hScore").textContent = "🚢"; $("hPos").textContent = r.nx ? "D" + r.nx.level : "";
    if (now < m.at) { setH($("mHead"), ""); MS.shown = "count"; setH($("qBox"), `<div class="center" style="min-height:40vh"><h1>🚢 ${esc(t("vsName", { name: pNameP(opp) }))}</h1><p class="muted">${esc(t("startsIn", { s: Math.ceil((m.at - now) / 1000) }))}</p></div>`); $("qFeedback").innerHTML = ""; return; }
    const win = m.w || (r.win !== null ? uids[r.win] : null);
    if (win) return flFinal(m, r, win);
    const myShips = flShips(MS.myF);
    if (r.phase === "place") {
      setH($("mHead"), `<div class="row c"><b style="font-size:var(--t18)">🚢 ${esc(t("flPlaceT"))}</b></div>`);
      const rdy = MS.myF && MS.myF.rdy && myShips.length;
      if (!rdy && !m.fl.auto) {
        if (MS.shown !== "place:" + MS.mid) { MS.shown = "place:" + MS.mid; $("qFeedback").innerHTML = ""; $("qBox").innerHTML = `<div id="flClk" class="c muted" style="font-size:var(--t18)"></div><div id="flPl"></div>`;
          MS.placer = flPlacer($("flPl"), size, m.fl.nt, [], ships => { MS.placer = null; MS.myF = { s: ships, rdy: true }; B.set(`fleets/${MS.pin}/${MS.mid}/${MS.uid}`, { s: ships, rdy: true }).catch(e => console.error(e)); MS.shown = null; duelView(); }); }
        const left = m.at + FL.PLACE_MS - now, ck = $("flClk"); if (ck) ck.textContent = "⏱ " + Math.max(0, Math.ceil(left / 1000)) + " s";
        if (left <= 0 && MS.placer) MS.placer.finish();
        return;
      }
      const key = "placed:" + MS.mid + ":" + myShips.length; if (MS.shown === key) return; MS.shown = key; $("qFeedback").innerHTML = "";
      $("qBox").innerHTML = `<div class="center"><h2>⏳ ${esc(t(m.fl.auto ? "flAutoWait" : "flWaitOpp"))}</h2>${myShips.length ? flGrid(size, flBoardCells(size, new Map(), [], myShips), "") : ""}</div>`;
      return;
    }
    /* juego */
    if (MS.flVe && now < MS.flVe) return;                                       // acabo de contestar: se ve la respuesta, sola; el tablero, después
    if (MS.shown !== "fl:" + MS.mid) { MS.shown = "fl:" + MS.mid; $("qFeedback").innerHTML = ""; $("qBox").innerHTML = `<div id="flTkB"></div><div id="flStat"></div><div id="flPw"></div><div id="flQ"></div><div class="flboards"><div id="flRiv"></div><div id="flMine"></div></div>`; MS.flQk = null; }
    { const fogOn = (r.fog || []).some(f => f.to === me && now >= f.at && now - f.at < 5000), fm = $("flMine"); if (fm) fm.classList.toggle("flfog", fogOn); }   // 14D·b2: 🌫 niebla (5 s sin ver su tablero)
    const nx = r.nx, mineT = nx && nx.who === me && !flTk(m, uids[me], nx.n), last = r.last, a = mineT ? (MS.flAns[nx.k] || ((MS.md || {})[MS.uid] || {})[nx.k]) : null;
    const reveal = last && now < r.avail;
    /* aviso del último turno */
    let stat = "";
    if (reveal) { const e = last.e, byMe = last.by === me, nm = byMe ? t("you") : pNameP(uids[last.by]);
      if (!e.ok) stat = `<div class="verdict bad">${e.to ? "⏰" : "✘"} ${esc(t(byMe ? "flMissQMe" : "flMissQ", { name: nm }))}</div>`;
      else if (e.pw === "r") stat = `<div class="verdict wait">📡 ${esc(t("flRadarRes", { name: nm, c: flCell(e.c[0], size), n: e.rad }))}</div>`;
      else { const best = Math.max(...(e.r || [0])), cs = (e.c || []).map(c => flCell(c, size)).join(", ");
        stat = `<div class="verdict ${best ? (byMe ? "ok" : "bad") : "wait"}">${best === 2 ? "💥🚢 " + esc(t("flSunkT")) : best === 1 ? "💥 " + esc(t("flHitT")) : "🌊 " + esc(t("flWaterT"))}<small>${esc(nm)} · ${esc(cs)}${e.pw ? " · " + flPwIco[e.pw] : ""}</small></div>`; }
      const sk = "snd:" + MS.mid + ":" + last.n; if (MS.flSnd !== sk) { MS.flSnd = sk; if (g.sfx) sfx(last.e.ok && Math.max(...(last.e.r || [0])) ? (last.by === me ? "ok" : "bad") : "tick"); if (last.by === me && (last.e.sk || []).length) confetti(); }
    } else if (nx) stat = mineT ? "" : `<div class="verdict wait">${uids[nx.who] === "bot" || flTk(m, uids[nx.who], nx.n) ? "🤖 " + esc(t("tnBotThinks")) : "⏳ " + esc(t("tnWaitName", { name: pNameP(uids[nx.who]) }))} · D${nx.level}</div>`;
    if (nx && nx.who === me && flTk(m, uids[me], nx.n)) stat = `<div class="verdict wait">🤖 ${esc(t("tnTakeover"))}</div>`;
    setH($("flStat"), stat);
    { const tk = (m.tk || {})[uids[me]], on = !!(tk && tk.to == null && nx && flTk(m, uids[me], nx.n));      // v0.39-b3: el botón para volver se ve todo el rato (no solo en su turno)
      if (setH($("flTkB"), on ? `<div class="verdict wait">🤖 ${esc(t("tnTakeover"))}<br>${backBtn()}</div>` : "")) wireBack(); }
    /* potenciador: elegir (8 s; si no, al azar) */
    const held = flPwHeld(r), choice = flPwChoice(r);
    if (held && !choice) {
      if (!MS.flPwT) MS.flPwT = now + 8000;
      if (now >= MS.flPwT) { LSset(flPwKey(), { e: held, t: pick(FL.PW) }); MS.flPwT = 0; }
      else if (setH($("flPw"), `<div class="flpw"><b>⚡ ${esc(t("flPwPick"))}</b> <span class="muted">(${Math.ceil((MS.flPwT - now) / 1000)} s)</span><div class="row c">${FL.PW.map(p => `<button class="btn" data-flp="${p}">${flPwIco[p]} ${esc(t("flPw_" + p))}<small>${esc(t("flPwh_" + p))}</small></button>`).join("")}</div></div>`))
        $("flPw").querySelectorAll("[data-flp]").forEach(b => b.onclick = () => { LSset(flPwKey(), { e: held, t: b.dataset.flp }); MS.flPwT = 0; duelView(); });
    } else { MS.flPwT = 0; setH($("flPw"), choice ? `<div class="flpw small">⚡ ${esc(t("flPwHave"))}: ${flPwIco[choice]} ${esc(t("flPw_" + choice))}</div>` : ""); }
    /* pregunta / disparo / espera */
    const target = mineT && !reveal && a && a.ok && !a.t;
    if (mineT && !reveal && !a) {
      const qk = MS.mid + ":" + nx.k;
      if (MS.flQk !== qk) { MS.flQk = qk; const q = (g.qs || [])[nx.qi]; MS.q = q; MS.st = { ans: null }; MS.qStart = Math.max(now, r.avail); MS.tg = null;
        if (q) { $("flQ").innerHTML = `<div class="tnlbl">🎯 ${esc(t("flYourTurn"))} · D${nx.level}</div><div id="flQq"></div>`; renderQ($("flQq"), q, MS.st, { interactive: true, voice: g.voice, onPick: ans => flSubmitQ(ans) }); if (q.sp && (g.voice || q.t === "dict" || q.t === "repetir")) say(q.sp); } }
    } else if (target) {
      if (!MS.tg || MS.tg.k !== nx.k) MS.tg = { k: nx.k, sel: [], pw: null, dir: 1, at: a.at || now };
      const T = MS.tg, cells = flTgCells(size, T), can = flTgOk(size, T, r.rec[1 - me]);
      const left = Math.max(0, Math.ceil(((T.at || now) + 25000 - now) / 1000));
      if (setH($("flQ"), `<div class="tnlbl">✔ ${esc(t("flAim1"))} <span class="muted">(${left} s)</span></div><div class="row c">
          ${choice ? `<button class="btn${T.pw === choice ? " acc" : ""}" id="flUsePw">${flPwIco[choice]} ${esc(t(T.pw ? "flPwOn" : "flPwUse", { p: t("flPw_" + choice) }))}</button>` : ""}
          ${T.pw === "m" ? `<button class="btn" id="flDir">${T.dir ? "↔" : "↕"}</button>` : ""}
          <button class="btn acc" id="flFire" ${can ? "" : "disabled"} style="font-size:var(--t18)">${T.pw === "r" ? "📡 " + esc(t("flScan")) : "🔥 " + esc(t("flFire"))}${cells.length ? " · " + cells.map(c => flCell(c, size)).join(" ") : ""}</button></div>
          <p class="muted c" style="font-size:var(--t13);margin:2px 0">${esc(t(T.pw ? "flPwh_" + T.pw : "flAimHelp"))}</p>`)) {
        const up = $("flUsePw"); if (up) up.onclick = () => { T.pw = T.pw ? null : choice; T.sel = []; duelView(); };
        const dr = $("flDir"); if (dr) dr.onclick = () => { T.dir = T.dir ? 0 : 1; duelView(); };
        $("flFire").onclick = () => flFire();
      }
    } else if (mineT && !reveal && a) {
      if (a.ok) setH($("flQ"), `<div class="verdict wait">🔥 ${esc(t("flSent"))}</div>`);
    } else if (!mineT || reveal) { if (MS.flQk && !reveal) MS.flQk = null; if (!(mineT && reveal)) setH($("flQ"), ""); }
    /* tableros */
    const T = target ? MS.tg : null, selSet = new Set(T ? flTgCells(size, T) : []), radSet = new Set();
    if (T && T.pw === "r" && T.sel.length) { const [x, y] = FL.xy(T.sel[0], size); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (x + dx >= 0 && y + dy >= 0 && x + dx < size && y + dy < size) radSet.add((y + dy) * size + x + dx); }
    const radars = {}; fr.forEach(e => { if ((e.by === 1 ? 1 : 0) === me && e.pw === "r") radars[e.c[0]] = e.rad; });
    if (reveal && window.ARC && last.e.ok && last.e.pw !== "r" && MS.flTir !== MS.mid + ":" + last.n) { MS.flTir = MS.mid + ":" + last.n; const mio = last.by === me, e = last.e, M0 = MS; if (!ARC.quieto()) { MS.flVue = MS.flTir; setTimeout(() => { if (MS === M0) { MS.flVue = ""; duelView(); } }, 900); } setTimeout(() => { const T0 = $(mio ? "flRiv" : "flMine"), tb = T0 && T0.querySelector(".flg"); if (tb && MS) { const L = [...tb.querySelectorAll(".flc")]; ARC.canon(tb, (e.c || []).map(c => L[c]), e.r || [0], mio && window.JUG && JUG._.jg ? JUG.yo().ext : ""); } }, 40); }
    else if (!window.ARC && !MS.arP) { MS.arP = 1; V.jugador().catch(e => console.warn(e)); }
    const vue = MS.flVue && reveal && MS.flVue === MS.mid + ":" + last.n; if (!vue) setH($("mHead"), flHead(m, r, me)); $("qBox").classList.toggle("flsolo", !!(mineT && !reveal && !a)); if (vue) setH($("flStat"), `<div class="verdict wait">🚀 ${esc(last.by === me ? t("you") : pNameP(uids[last.by]))}…</div>`);      // mientras vuela, no se dice si ha dado
    const lastC = new Set(reveal && last.e.ok && last.e.pw !== "r" ? last.e.c || [] : []);
    const riv = flBoardCells(size, r.rec[1 - me], r.sunk[1 - me], null, c => {
      const o = {}; if (radars[c] !== undefined && !r.rec[1 - me].has(c)) { o.x = "📡" + radars[c]; o.k = "rd"; }
      if (radSet.has(c)) o.k = (o.k || "") + " rz"; if (selSet.has(c)) o.k = (o.k || "") + " sel"; if (lastC.has(c) && last.by === me) o.k = (o.k || "") + (vue ? " vuela" : " last");
      if (target && !r.rec[1 - me].has(c)) o.b = true; return o; });
    const mineB = flBoardCells(size, r.rec[me], r.sunk[me], myShips, c => lastC.has(c) && last.by !== me ? { k: vue ? "vuela" : "last" } : null);
    if (setH($("flRiv"), `<h4>🎯 ${esc(t("flRivBoard", { name: pNameP(opp) }))}</h4>${flGrid(size, riv, "big" + (target ? " aim" : ""))}`))
      $("flRiv").querySelectorAll("[data-flc]").forEach(b => b.onclick = () => flPick(+b.dataset.flc));
    setH($("flMine"), `<h4>🛡 ${esc(t("flMyBoard"))}</h4>${flGrid(size, mineB, "mine")}`);
  }
  const flTgCells = (size, T) => { if (!T.sel.length) return []; if (T.pw === "m") return FL.cellsFor(size, "m", T.sel[0], T.dir) || []; if (T.pw === "d") return T.sel.slice(0, 2); return [T.sel[0]]; };
  function flTgOk(size, T, rec) { const c = flTgCells(size, T); if (!c.length) return false; if (T.pw === "d") return c.length === 2 && c.every(x => !rec.has(x)); if (T.pw === "m") return c.length === 3 && c.some(x => !rec.has(x)); if (T.pw === "r") return true; return !rec.has(c[0]); }
  function flPick(c) { const T = MS && MS.tg; if (!T) return; if (T.pw === "d") { if (T.sel.includes(c)) T.sel = T.sel.filter(x => x !== c); else T.sel = T.sel.concat([c]).slice(-2); } else T.sel = [c]; duelView(); }
  function flFire() {
    const T = MS && MS.tg, r = MS && MS.r; if (!T || !r || !r.nx) return; const m = myM(); if (!m) return; const size = m.fl.size;
    if (!flTgOk(size, T, r.rec[1 - MS.me])) return; const cells = flTgCells(size, T), k = T.k, a = MS.flAns[k] || {};
    const o = { t: cells }; if (T.pw) { o.pw = T.pw; LSset(flPwKey(), null); }
    MS.flAns[k] = Object.assign({}, a, o); MS.tg = null;
    B.update(`rooms/${MS.pin}/md/${MS.mid}/${MS.uid}/${k}`, o); duelView();
  }
  function flSubmitQ(ans, timeout) {
    const r = MS && MS.r; if (!MS || !MS.q || !r || !r.nx || MS.flAns[r.nx.k]) return;
    if (MS.g.pz && !timeout) return;                                                       // 14D·b2: en pausa no se contesta
    const q = MS.q, nx = r.nx, now = EN(MS.g), ok = !timeout && isRight(q, ans, MS.st), ms = Math.max(0, Math.min(now - MS.qStart, shotSec(MS.g, nx, q) * 1000)), gv = timeout ? "⏰" : givenOf(q, ans, MS.st);
    const rec = { ok, ms, g: gv, at: now, ...pisDe(q, ans, MS.st) }; MS.flAns[nx.k] = rec; MS.q = null; duelLog(q, ans, ok, timeout);
    B.set(`rooms/${MS.pin}/md/${MS.mid}/${MS.uid}/${nx.k}`, rec);
    if (MS.g.sfx) sfx(ok ? "ok" : "bad");
    const M = MS, t1 = now + (ok ? SEQ.BIEN : SEQ.MAL); MS.flVe = t1;
    muestraResp({ q, st: MS.st, given: ans, ok, tarde: timeout, sol: showOf(MS.g) !== "ok", box: $("flQq") || $("flQ"), extra: ok ? "" : esc(t("flLoseTurn")), toca: false }).then(() => { if (MS !== M) return; if (MS.flVe === t1) MS.flVe = 0; $("qFeedback").innerHTML = ""; $("qFeedback").className = ""; MS.flQk = null; duelView(); });
  }
  function flTick(m, now) {
    duelView();
    const r = MS.r, clk = $("hClock"); if (!clk) return;
    if (r && r.nx && r.phase === "play" && !m.w && r.nx.who === MS.me && MS.q && MS.flQk === MS.mid + ":" + r.nx.k && !MS.flAns[r.nx.k] && now >= r.avail) {
      const left = r.avail + shotSec(MS.g, r.nx, MS.q) * 1000 - now; clk.textContent = "⏱ " + Math.max(0, Math.ceil(left / 1000));
      if (left <= 0) flSubmitQ(null, true);
    } else clk.textContent = "";
  }
  function flFinal(m, r, win) {
    const key = "fin:" + MS.mid + ":" + (MS.fr && MS.fr.end ? 1 : 0); if (MS.shown === key) return; MS.shown = key; MS.q = null;
    const g = MS.g, won = win === MS.uid, size = m.fl.size, uids = [m.a, m.b], me = MS.me, end = MS.fr && MS.fr.end;
    if (!MS.result) { MS.result = true; if (g.sfx) sfx(won ? "win" : "bad"); if (won) confetti(); if (m.why !== "dc" || won) paga(won ? 10 : 4); }
    setH($("mHead"), flHead(m, r, me)); $("qFeedback").innerHTML = ""; $("hClock").textContent = ""; $("qBox").classList.remove("flsolo");
    finPartido(won, m.why && m.why !== "score" ? esc(t("why_" + m.why)) : `⚓ ${r.st[me].sunk} – ${r.st[1 - me].sunk}`, () => {
    const oppShips = end && end[uids[1 - me]] ? flShips({ s: end[uids[1 - me]] }) : null;
    $("qBox").innerHTML = `<div class="center" style="min-height:30vh">${SEQ.anillo(Object.assign({ tit: t("sqTuyo") }, misDatos()))}
      ${flStatsTable(r)}<div class="flboards"><div><h4>🎯 ${esc(pNameP(uids[1 - me]))}</h4>${flGrid(size, flBoardCells(size, r.rec[1 - me], r.sunk[1 - me], oppShips), "")}</div><div><h4>🛡 ${esc(t("flMyBoard"))}</h4>${flGrid(size, flBoardCells(size, r.rec[me], r.sunk[me], flShips(MS.myF)), "mine")}</div></div>
      <p class="muted">${esc(g.mod === "ko" ? (won ? t("waitNextRound") : (g.ko.type === "A" ? t("koOutA") : t("koOutC"))) : t("waitTeacher"))}</p></div>`; });
  }
  /* vista pequeña (afición, espectadores): solo lo público */
  function flFan(id, m) {
    const r = FL.replay(m, frList((MS.frAll || {})[id]), EN(MS.g)), tot = FL.lensOf(m.fl.size).length;
    return `<div class="mcard${m.w ? " done" : ""}"><div class="ms${m.w === m.a ? " win" : ""}">${pAvP(m.a)}<b>${esc(pNameP(m.a))}</b><span class="mscore">⚓ ${tot - r.sunk[0].length}</span></div><span class="vs">🚢</span><div class="ms${m.w === m.b ? " win" : ""}">${pAvP(m.b)}<b>${esc(pNameP(m.b))}</b><span class="mscore">⚓ ${tot - r.sunk[1].length}</span></div></div>`;
  }

  /* ===================== TENIS (Fase 8A) =====================
     El partido se reconstruye de los golpes (TN.replay, js/tenis.js): todos los navegadores calculan lo mismo.
     Respuestas: rooms/{pin}/md/{partido}/{uid}/{i} = {ok, ms, g, at} (i = nº de golpe del partido). La máquina no escribe: sale de m.bot.
     El árbitro (navegador del profesor) cierra el partido, y si alguien no contesta a tiempo (+9 s) apunta el fallo por tiempo. */
  const tnUids = m => [m.a, m.b];
  const tnQ = (g, qi) => ((g && g.qs) || [])[qi] || null;
  /* 14D·b2 (D2): segundos de un golpe (Tenis) o de una pregunta (Flota): el de su nivel, nunca menos que el mínimo de la pregunta (tmin), o
     «el de cada pregunta» (g.dtm = "q"); 🌬 Viento resta 3 s (nx.vt). En js/motor.js (tiempoDuelo) */
  const shotSec = (g, nx, q) => window.MOTOR ? MOTOR.tiempoDuelo(nx.time, q, g && g.dtm, nx.vt) : nx.time;
  /* Fase 19: destrezas en el Tenis (suaves, y con «Todos iguales», nada): Velocidad da algo más de tiempo; la Fuerza del rival quita un poco si no tienes su Resistencia */
  const tnSeg = (nx, q) => { const s = shotSec(MS.g, nx, q); if (MS.g.ig !== false || !window.RD || !window.JUG || !JUG._.jg) return s; const m = myM(), d = JUG.yo().d, o = m && ((MS.md || {})[tnUids(m)[1 - MS.me]] || {}).p, f = o ? RD.dz(o.d)[0] : 1; return RD.conTiempo(s, d) * (1 - .03 * Math.max(0, f - d[3])); };
  const tnLvl = nx => (nx.x ? "🌍" : "D" + nx.level) + ((nx.fx || []).map(k => " " + (TR_ICO[k] || "🎭")).join(""));
  /* 14D·b2: lo que «contesta» la máquina en una pregunta de tipo nuevo: la solución si acierta; si falla, una opción incorrecta o «—» */
  function vqBotGiven(I, ok, i, bd) {
    if (ok) return VQ.solucion(I) || "";
    const r = bd && bd.u ? bd.u[(i + 7) % bd.u.length] / 1000 : Math.random(), bad = (I.opts || []).filter(o => !o.ok).map(o => o.v);
    if (bad.length) return bad[Math.floor(r * bad.length)];
    if (I.tipo === "vf") return I.clave ? t("vqFalse") : t("vqTrue");
    return "—";
  }
  const TR_ICO = { viento: "🌬", efecto: "🌀", niebla: "🌫", averia: "🔧", marejada: "🌊" };
  const tnShotLbl = nx => nx.j === 1 ? t(nx.serve === 2 ? "tnServe2" : "tnServe") : nx.j === 2 ? t("tnReturn") : t("tnShotN", { n: nx.j });
  const tnStatus = (s, m, now) => {
    if (s.win !== null) return "";
    const p = []; if (m && m.tn && m.tn.dl) { const rem = m.tn.dl - (now || EN(MS ? MS.g : G())); p.push(s.sdn || rem <= 0 ? "⚡ " + t("tnSudden") : "⏳ " + fmt(rem)); }
    if (s.tb) p.push("🔥 " + t("tnTB")); else if (s.golden) p.push("🥇 " + t("tnGold"));
    return p.join(" · ");
  };
  const botSlip = a => { a = String(a); const m = a.match(/[aeiou]/i); if (!m) return a.slice(0, -1) || "?"; const sw = { a: "o", e: "i", i: "e", o: "a", u: "o", A: "O", E: "I", I: "E", O: "A", U: "O" }; return a.slice(0, m.index) + sw[m[0]] + a.slice(m.index + 1); };
  function tnBoard(m, s, nm, av, me) {
    const uids = tnUids(m), sets = TN.FMT[s.f].k === "s";
    const row = i => `<div class="tnr${s.win === i ? " win" : ""}${me === i ? " me" : ""}"><span class="tnsv">${s.win === null && s.srv === i ? "🎾" : ""}</span>${av(uids[i])}<b class="tnn">${esc(i === me ? t("you") : nm(uids[i]))}</b>
      ${sets ? `<span class="tnsl">${s.setsLog.map(x => `<i>${x[i]}</i>`).join("")}</span><span class="tnset" title="${esc(t("tnSets"))}">${s.sets[i]}</span>` : ""}<span class="tng" title="${esc(t("tnGames"))}">${s.g[i]}</span><span class="tnp" title="${esc(t("tnPoints"))}">${TN.ptsStr(s, i)}</span></div>`;
    return `<div class="tnb">${row(0)}${row(1)}</div>`;
  }
  /* tarjeta del profesor (en vivo y en resultados) */
  function tnCard(id, m) {
    const now = EN(G()), r = TN.replay(m, (R().md || {})[id], now), s = !m.w && r.antes && now < r.avail ? r.antes : r.s, uids = tnUids(m), win = m.w || (s.win !== null ? uids[s.win] : null);      // v0.46: la pizarra no se adelanta a la animación
    let info = "";
    if (win) info = `🏆 ${esc(pName(win))} · ${esc(TN.finalStr(s))}`;
    else if (r.nx) { const u = uids[r.nx.who]; info = `${esc(tnShotLbl(r.nx))} · ${tnLvl(r.nx)} · ${esc(pName(u))}${r.wait ? " 🤔" : ""}`; }
    const st = tnStatus(s, m, EN(G()));
    return `<div class="mcard tn${win ? " done" : ""}" data-tnd="${id}" style="cursor:pointer" title="${esc(t("tnDetailT"))}">${tnBoard(m, s, pName, pAv, -1)}<div class="mwhy">${info}${st ? " · " + esc(st) : ""}</div></div>`;
  }
  /* árbitro: ¿ha terminado? ¿alguien se ha dormido? */
  function tnReferee(id, m, md, now, upd) {
    const r = TN.replay(m, md, now), uids = tnUids(m);
    if (r.s.win !== null) { if (now < r.avail + 3000) return; upd[`mt/${id}/w`] = uids[r.s.win]; upd[`mt/${id}/why`] = r.s.lim ? "limit" : "score"; upd[`mt/${id}/end`] = now; return; }      // v0.46: 3 s para ver quién ha ganado
    if (now > m.lim) { const l = TN.leader(r.s); upd[`mt/${id}/w`] = uids[l === null ? 0 : l]; upd[`mt/${id}/why`] = "time"; upd[`mt/${id}/end`] = now; return; }
    const nx = r.nx, u = uids[nx.who]; H.tnTo = H.tnTo || {};
    if (u !== "bot" && !r.wait && tkBack((m.tk || {})[u], (md || {})[u])) { upd[`mt/${id}/tk/${u}/to`] = r.i; return; }      // v0.39-b3: vuelve a jugar él
    const sec = shotSec(G(), nx, tnQ(G(), r.qi));
    if (u !== "bot" && !r.wait && now > r.avail + sec * 1000 + 9000) {
      const k = id + ":" + r.i;
      if (!H.tnTo[k]) { H.tnTo[k] = 1;
        let c = 0; for (let h = r.hist.length - 1; h >= 0; h--) { const x = r.hist[h]; if (x.nx.who !== nx.who) continue; if (x.r.rf) c++; else break; }     // silencios seguidos del árbitro
        const gg = G(), tourney = gg && (gg.mod === "ko" || gg.lg);
        if (c >= 2 && tourney) { upd[`mt/${id}/w`] = uids[1 - nx.who]; upd[`mt/${id}/why`] = "dc"; upd[`mt/${id}/end`] = now; }                 // ≈ 1 min sin contestar en un torneo o liga: pierde
        else if (c >= 2) upd[`mt/${id}/tk/${u}`] = tkNew((m.tk || {})[u], r.i, TN.mkBot("med"), now);                                              // amistoso: la máquina sigue por él
        else B.set(`rooms/${PIN()}/md/${id}/${u}/${r.i}`, { ok: false, ms: sec * 1000, g: "⏰", at: now, rf: 1 });
      }
    }
  }
  /* 14D·b2 (D4): 🎭 del profe en los partidos. Los jugadores de los partidos en juego y la troleada escrita en el propio partido (m.tr): se aplica
     desde su siguiente golpe o pregunta (no la que ya tiene en pantalla), y todos los navegadores la reproducen igual (TN.replay / FL.replay) */
  function duelTargets() {
    const g = G(); if (!g || !g.mt) return [];
    const out = []; roundMatches(g).forEach(([mid, m]) => { if (!m || m.w || m.why === "bye") return; [m.a, m.b].forEach((u, idx) => { if (u && u !== "bot") out.push({ uid: u, name: pName(u), mid, idx, m }); }); });
    return out;
  }
  function duelTroll(T, k) {
    const g = G(), now = EN(g), id = rid(), base = `rooms/${PIN()}/game/mt/${T.mid}/tr/${id}`;
    if (T.m.tn && TN.TROLLS.includes(k)) return B.set(base, { to: T.idx, k, i: TN.replay(T.m, (R().md || {})[T.mid] || {}, now).i + 1, at: now });
    if (T.m.fl && FL.TROLLS.includes(k)) return B.set(base, { to: T.idx, k, n: frList((R().fr || {})[T.mid]).length + (k === "niebla" ? 0 : 1), at: k === "niebla" ? now + 600 : now });
    return null;
  }
  /* ---------- alumno ---------- */
  function tnEvent(h, m) {
    const uids = tnUids(m), nmOf = i => i === MS.me ? t("tnYouDat") : pNameP(uids[i]);
    let o = "";
    if (h.fault) o += `<div class="tnev bad">⚠ ${esc(t("tnFault"))}</div>`;
    if (h.ace) o += `<div class="tnev ok">🎯 ${esc(t("tnAce"))}</div>`;
    if (h.df) o += `<div class="tnev bad">⚠ ${esc(t("tnDouble"))}</div>`;
    if (h.pw !== null) o += `<div class="tnev ${h.pw === MS.me ? "ok" : "bad"}">🎾 ${esc(t("tnPointFor", { name: nmOf(h.pw) }))}</div>`;
    if (h.ev === "game") o += `<div class="tnev ${h.pw === MS.me ? "ok" : "bad"}">🏅 ${esc(t("tnGameFor", { name: nmOf(h.pw) }))}</div>`;
    if (h.ev === "set") o += `<div class="tnev ${h.pw === MS.me ? "ok" : "bad"}">🏅 ${esc(t("tnSetFor", { name: nmOf(h.pw) }))}</div>`;
    if (h.ev === "match") o += `<div class="tnev ${h.pw === MS.me ? "ok" : "bad"}">🏆 ${esc(t("tnMatchFor", { name: nmOf(h.pw) }))}</div>`;
    return o;
  }
  /* el resultado visto por el jugador i: «1–0», «6–4 6–3» */
  const tnMarc = (s, i) => TN.FMT[s.f].k === "g" ? s.g[i] + "–" + s.g[1 - i] : s.setsLog.map(x => x[i] + "–" + x[1 - i]).join(" ");
  function tnPairStats(s, me) {
    const a = s.st[me], b = s.st[1 - me], pc = x => TN.pct(x.hit, x.sh) + " %";
    const row = (k, x, y) => `<tr><td>${x}</td><td class="muted">${esc(t(k))}</td><td>${y}</td></tr>`;
    return `<table class="rtab tnpair">${row("tnPctOk", pc(a), pc(b))}${row("tnAces", a.ace, b.ace)}${row("tnDF", a.df, b.df)}${row("tnUNF", a.une, b.une)}${row("tnHi", a.hih + "/" + a.hi, b.hih + "/" + b.hi)}${row("tnLong", a.long, b.long)}${row("tnBP", a.bpw + "/" + a.bpc, b.bpw + "/" + b.bpc)}</table>`;
  }
  function tnView(m, opp, now) {
    const g = MS.g, me = m.a === MS.uid ? 0 : 1, uids = tnUids(m), r = TN.replay(m, MS.md, now), ult = r.i ? r.hist[r.i - 1] : null, fase = ult && now < r.avail ? (now < ult.t1 ? "resp" : "cine") : "", s = fase ? r.antes : r.s; MS.r = r; MS.me = me;
    /* v0.46 (js/secuencia.js): pregunta → respuesta → el golpe, solo y a pantalla entera → pregunta siguiente. El marcador cambia al acabar el golpe */
    tnEscena(m, r, me); if (fase) { clearTimeout(MS.tnT); MS.tnT = setTimeout(() => { if (MS) duelView(); }, Math.max(20, (fase === "resp" ? ult.t1 : r.avail) - now + 15)); }
    const head = lbl => setH($("mHead"), tnBoard(m, s, pNameP, pAvP, me) + (tnStatus(s, m, now) ? `<div class="tnst">${esc(tnStatus(s, m, now))}</div>` : "") + (lbl || ""));
    $("hScore").textContent = "🎾"; $("hPos").textContent = r.nx ? tnLvl(r.nx) : "";
    if (now < m.at) { head(); MS.shown = "count"; MS.q = null; setH($("qBox"), `<div class="center" style="min-height:40vh"><h1>🎾 ${esc(t("vsName", { name: pNameP(opp) }))}</h1><p class="muted">${esc(t("startsIn", { s: Math.ceil((m.at - now) / 1000) }))}</p></div>`); $("qFeedback").innerHTML = ""; return; }
    if (MS.sub === r.i && r.nx && MS.q === null && /^pre:/.test(MS.shown || "")) { head(); return; }          // acabo de contestar: espero a que llegue mi golpe
    if (fase === "resp") { head(); return tnReveal(m, r, now); } if (fase === "cine") { head(); return tnCine(m, r, now); }
    if (MS.tp) MS.tp.ver(false); if (MS.shown && /^(rev|cine|pre):/.test(MS.shown)) SEQ.quita();
    const win = m.w || (s.win !== null ? uids[s.win] : null);
    if (win) { head(); return tnFinal(m, r, win); }
    const nx = r.nx, q = tnQ(g, r.qi);
    if (!nx || !q) { head(); return waitCard(t("waitOpp")); }
    const tkOf = u => TN.tkOn(m.tk && m.tk[u], r.i), mine = nx.who === me && !tkOf(uids[me]), key = (mine ? "q:" : "o:") + MS.mid + ":" + r.i + (r.wait ? ":w" : "");
    head(`<div class="tnlbl">${esc(tnShotLbl(nx))} · ${tnLvl(nx)}${nx.x ? " · " + esc(t("tnLongShot")) : ""}</div>`);
    if (MS.shown === key) return;
    MS.shown = key; $("qFeedback").innerHTML = "";
    if (mine) {
      MS.q = q; MS.st = { ans: null }; MS.qStart = Math.max(now, r.avail);
      renderQ($("qBox"), q, MS.st, { interactive: true, voice: g.voice, onPick: ans => tnSubmit(ans) });
      if (q.sp && (g.voice || q.t === "dict" || q.t === "repetir")) say(q.sp);
    } else {
      MS.q = null;
      renderQ($("qBox"), q, { ans: null }, { interactive: false });
      $("qFeedback").innerHTML = `<div class="verdict wait">${nx.who === me && tkOf(uids[me]) ? "🤖 " + esc(t("tnTakeover")) : uids[nx.who] === "bot" || tkOf(uids[nx.who]) ? "🤖 " + esc(t("tnBotThinks")) : "⏳ " + esc(t("tnWaitName", { name: pNameP(uids[nx.who]) }))}</div>${tkOf(uids[me]) && m.tk[uids[me]].to == null ? `<div class="verdict wait">🤖 ${esc(t("tnTakeover"))}<br>${backBtn()}</div>` : ""}`; wireBack();
    }
  }
  /* v0.46: las animaciones (js/tenis-vista.js). Sin ellas, si no hay conexión para bajarlas, todo sigue igual y el golpe se dice con letras */
  function tnEscena(m, r, me) {
    if (!window.TNV) { if (!MS.tpP) { MS.tpP = 1; V.tenis().then(() => { if (MS) duelView(); }).catch(e => console.warn(e)); } return; }
    if (MS.tpM !== MS.mid) {
      quitaEsc(); MS.tpM = MS.mid; const u = tnUids(m)[1 - me], mio = TNV.mio(MS.uid); MS.tpY = TNV.jugador(mio, "", MS.uid); MS.tpR = TNV.jugador(null, pNameP(u), u === "bot" ? MS.mid : u); MS.tpO = 0;
      MS.tp = TNV.pista($("sPlay"), () => $("mHead"), { yo: MS.tpY, ri: MS.tpR, semilla: MS.mid, snd: { get on() { return SND.on && !(MS && MS.g.sfx === false); }, get vol() { return SND.vol; } } }); MS.tp.saca(r.s.srv === me ? 0 : 1);
      const p = ((MS.md || {})[MS.uid] || {}).p; if (!p || !p.sx) B.set(`rooms/${MS.pin}/md/${MS.mid}/${MS.uid}/p`, JSON.parse(JSON.stringify(mio)));
    }
    const u = tnUids(m)[1 - me], o = ((MS.md || {})[u] || {}).p; if (o && !MS.tpO && MS.tp) { MS.tpO = 1; MS.tpR = TNV.jugador(o, pNameP(u), u); MS.tp.rival(MS.tpR); }
  }
  /* la respuesta de quien ha golpeado: la ven los dos. La mía ya está puesta desde que contesté (tnSubmit) */
  function tnReveal(m, r, now) {
    const hi = r.i - 1, h = r.hist[hi], key = "rev:" + MS.mid + ":" + hi; if (!h || MS.shown === key) return; const ya = MS.shown === "pre:" + MS.mid + ":" + hi; MS.shown = key; MS.q = null; if (ya) return;
    const g = MS.g, q = tnQ(g, h.qi); if (!q) return;
    const mine = h.nx.who === MS.me && !h.r.bot, uid = tnUids(m)[h.nx.who], ok = !!h.r.ok; let given = h.r.g || "", st = { ans: null };
    if (mine && MS.mine[hi]) { st = MS.mine[hi].st; given = MS.mine[hi].g; }
    else if (h.r.bot && q.t === "vq") given = vqBotGiven(q.I, ok, hi, uid === "bot" ? m.bot : (m.tk || {})[uid]);       // 14D·b2: la máquina con preguntas de tipos nuevos
    else if (h.r.bot) {
      const gv = TN.botGiven(q, ok, hi, uid === "bot" ? m.bot : (m.tk || {})[uid], botSlip), k = KIND(q);
      if (k === "ch" && typeof gv === "number") { st = { ans: gv }; given = gText(q, gv); } else if (k === "wr" && typeof gv === "string") given = gv; else given = "";
    }
    if (g.sfx) sfx(ok ? "ok" : "bad"); const tarde = given === "⏰";
    muestraResp({ q, st, given: null, ok, tarde, sol: showOf(g) !== "ok", tit: h.nx.who === MS.me ? "" : pNameP(uid), extra: tarde ? (h.nx.who === MS.me ? "" : esc(t("timeUp"))) : given ? `${esc(t("tnAnswered"))}: <b style="display:inline;font-size:inherit">${esc(given)}</b>` : "", toca: false, queda: true, max: Math.max(300, h.t1 - now) });
  }
  /* el golpe, solo */
  function tnCine(m, r, now) {
    const hi = r.i - 1, h = r.hist[hi], key = "cine:" + MS.mid + ":" + hi; if (MS.shown === key) return; MS.shown = key; MS.q = null; SEQ.quita(); $("qFeedback").innerHTML = ""; $("qFeedback").className = "";
    const fin = h.pw == null ? null : h.pw === MS.me ? 0 : 1, ev = { quien: h.nx.who === MS.me ? 0 : 1, ok: !!h.r.ok, fin, ace: h.ace, df: h.df, fuerte: h.nx.level >= 4, ev: ["game", "set", "match"].includes(h.ev) ? h.ev : "", azar: window.RD ? RD.azar(MS.mid, "golpe", hi) : undefined };
    if (MS.tp) { MS.tp.golpe(ev, r.avail - now); if (fin != null) MS.tp.saca(h.srv === MS.me ? 0 : 1); } else $("qBox").innerHTML = `<div class="center" style="min-height:30vh">${tnEvent(h, m) || "🎾"}</div>`;
  }
  function tnFinal(m, r, win) {
    const key = "fin:" + MS.mid; if (MS.shown === key) return; MS.shown = key; MS.q = null;
    const g = MS.g, won = win === MS.uid; if (MS.tp) MS.tp.ver(false);
    if (!MS.result) { MS.result = true; if (g.sfx) sfx(won ? "win" : "bad"); if (won) confetti(); if (m.why !== "dc" || won) paga(won ? 10 : 4); }
    const a = r.s.st[MS.me], sub = esc(tnMarc(r.s, MS.me)); $("qFeedback").innerHTML = "";
    finPartido(won, sub, () => { $("qBox").innerHTML = `<div class="center" style="min-height:30vh">${SEQ.anillo(Object.assign({ tit: t("sqTuyo") }, misDatos()))}${tnPairStats(r.s, MS.me)}
      <p class="muted">${esc(t(g.mod === "ko" ? (won ? "waitNextRound" : g.ko.type === "A" ? "koOutA" : "koOutC") : "waitTeacher"))}</p></div>`; }, window.TNV ? { html: `<div class="tnfin" id="tnFin"></div>`, monta: () => TNV.final($("tnFin"), MS.tpY || TNV.jugador(TNV.mio(MS.uid), "", MS.uid), MS.tpR || TNV.jugador(null, "", MS.mid), won) } : null);
  }
  function tnTick(m, now) {
    duelView();
    const r = MS.r, clk = $("hClock"); if (!clk) return;
    if (r && r.nx && !m.w && r.s.win === null && now >= m.at && r.nx.who === MS.me && MS.shown === "q:" + MS.mid + ":" + r.i && MS.sub !== r.i && MS.q) {
      const left = r.avail + tnSeg(r.nx, MS.q) * 1000 - now; clk.textContent = "⏱ " + Math.max(0, Math.ceil(left / 1000));
      if (left <= 0) tnSubmit(null, true);
    } else clk.textContent = "";
  }
  function tnSubmit(ans, timeout) {
    const r = MS && MS.r; if (!MS || !MS.q || !r || !r.nx || MS.sub === r.i) return;
    if (MS.g.pz && !timeout) return;                                                       // 14D·b2: en pausa no se contesta
    const q = MS.q, nx = r.nx, i = r.i, now = EN(MS.g);
    const ok = !timeout && isRight(q, ans, MS.st), ms = Math.max(0, Math.min(now - MS.qStart, shotSec(MS.g, nx, q) * 1000)), gv = timeout ? "⏰" : givenOf(q, ans, MS.st);
    MS.sub = i; MS.mine[i] = { st: MS.st, g: gv }; duelLog(q, ans, ok, timeout);
    B.set(`rooms/${MS.pin}/md/${MS.mid}/${MS.uid}/${i}`, { ok, ms, g: gv, at: now, ...pisDe(q, ans, MS.st) });
    if (MS.g.sfx) sfx(ok ? "ok" : "bad");
    MS.shown = "pre:" + MS.mid + ":" + i; MS.q = null;
    muestraResp({ q, st: MS.st, given: ans, ok, tarde: timeout, sol: showOf(MS.g) !== "ok", toca: false, queda: true });
  }
  /* detalle de un partido: marcador, estadísticas y golpe a golpe */
  function tnDetail(id) {
    const g = G(), m = g && g.mt && g.mt[id]; if (!m || !m.tn) return;
    const r = TN.replay(m, (R().md || {})[id], Infinity), s = r.s, uids = tnUids(m), nm = i => pName(uids[i]), pc = x => TN.pct(x.hit, x.sh) + " %";
    const a = s.st[0], b = s.st[1], row = (k, x, y) => `<tr><td>${x}</td><td class="muted">${esc(t(k))}</td><td>${y}</td></tr>`;
    const stats = `<table class="rtab tnpair"><tr><th>${esc(nm(0))}</th><th></th><th>${esc(nm(1))}</th></tr>${row("tnPctOk", pc(a), pc(b))}${row("tnAces", a.ace, b.ace)}${row("tnDF", a.df, b.df)}${row("tnUNF", a.une, b.une)}${row("tnHi", a.hih + "/" + a.hi, b.hih + "/" + b.hi)}${row("tnLong", a.long, b.long)}${row("tnBP", a.bpw + "/" + a.bpc, b.bpw + "/" + b.bpc)}</table>`;
    const shots = r.hist.map((h, i) => { const q = tnQ(g, h.qi), who = h.nx.who, tag = h.r.bot ? " 🤖" : h.r.rf ? " ⏰" : "";
      return `<tr class="${h.r.ok ? "" : "tnbad"}"><td>${i + 1}</td><td>${esc(nm(who))}${tag}</td><td>${esc(tnShotLbl(h.nx))} · ${tnLvl(h.nx)}</td><td>${q ? esc(qTypeName(q.t)) : ""}</td><td>${h.r.ok ? "✔" : "✘"}</td><td>${esc(h.r.g && h.r.g !== "⏰" ? String(h.r.g).slice(0, 24) : "")}</td><td>${h.pw !== null ? "🎾 " + esc(nm(h.pw)) : ""}${h.ev === "game" ? " 🏅" : ""}</td></tr>`; }).join("");
    openModal(`<h2>🎾 ${esc(nm(0))} – ${esc(nm(1))}</h2><p style="font-size:var(--t18)"><b>${esc(TN.finalStr(s))}</b>${m.w ? " · 🏆 " + esc(pName(m.w)) + (m.why ? " · " + esc(t("why_" + m.why)) : "") : ""}</p>${stats}
      <h3>${esc(t("tnShotByShot"))}</h3><div style="max-height:40vh;overflow:auto"><table class="rtab tnshots"><tr><th>#</th><th>${esc(t("name"))}</th><th>${esc(t("tnShot"))}</th><th>${esc(t("tnQType"))}</th><th></th><th>${esc(t("tnAnswered"))}</th><th></th></tr>${shots}</table></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("close"))}</button></div>`, { wide: true });
  }
  document.addEventListener("click", e => { const c = e.target.closest && e.target.closest("[data-rdd]"); if (c && G() && G().rd && ARV) ARV.detalle(c.dataset.rdd); });
  document.addEventListener("click", e => { const c = e.target.closest && e.target.closest("[data-tnd]"); if (c && G() && G().gm === "tenis") tnDetail(c.dataset.tnd); });
  /* clasificación de la partida (también servirá a la liga, 8B): puntos 3/1, desempate por % de aciertos y luego aces */
  function tnStandings(g, md) {
    const rows = {};
    const row = u => rows[u] = rows[u] || { uid: u, w: 0, l: 0, sh: 0, hit: 0, ace: 0, df: 0, une: 0, hih: 0, hi: 0, long: 0, bpc: 0, bpw: 0, pts: 0, dc: 0 };
    ents(g.mt || {}).forEach(([id, m]) => {
      if (!m.tn) return;
      const r = TN.replay(m, (md || {})[id], Infinity), uids = tnUids(m), win = m.w || (r.s.win !== null ? uids[r.s.win] : null);
      uids.forEach((u, i) => {
        if (u === "bot") return; const x = row(u), st = r.s.st[i];
        if (win) { if (win === u) x.w++; else { x.l++; if (m.why === "dc") x.dc++; } }
        ["sh", "hit", "ace", "df", "une", "hih", "hi", "bpc", "bpw"].forEach(k => x[k] += st[k]); x.long = Math.max(x.long, st.long); x.pts = x.w * 3 + x.l - x.dc;
      });
    });
    return Object.values(rows).sort((a, b) => b.pts - a.pts || (b.hit / (b.sh || 1)) - (a.hit / (a.sh || 1)) || b.ace - a.ace);
  }
  function tnTable(rows) {
    if (!rows.length) return "";
    return `<h3>📊 ${esc(t("tnTable"))}</h3><div style="overflow-x:auto"><table class="rtab tntab"><tr><th>#</th><th>${esc(t("name"))}</th><th>${esc(t("tnPts"))}</th><th>${esc(t("tnW"))}</th><th>${esc(t("tnL"))}</th><th>${esc(t("tnPctOk"))}</th><th>${esc(t("tnPctErr"))}</th><th>${esc(t("tnAces"))}</th><th>${esc(t("tnDF"))}</th><th>${esc(t("tnUNF"))}</th><th>${esc(t("tnHi"))}</th><th>${esc(t("tnLong"))}</th><th>${esc(t("tnBP"))}</th></tr>
      ${rows.map((x, i) => `<tr><td>${i + 1}</td><td>${pAv(x.uid)} ${esc(pName(x.uid))}</td><td><b>${x.pts}</b></td><td>${x.w}</td><td>${x.l}</td><td>${TN.pct(x.hit, x.sh)} %</td><td>${TN.pct(x.sh - x.hit, x.sh)} %</td><td>${x.ace}</td><td>${x.df}</td><td>${x.une}</td><td>${x.hih}/${x.hi}</td><td>${x.long}</td><td>${x.bpw}/${x.bpc}</td></tr>`).join("")}</table></div>
      <p class="muted" style="font-size:var(--t13)">${esc(t("tnTableHelp"))}</p>`;
  }
  /* ===================== RESULTADOS (profesor) ===================== */
  const LEAGUE_PTS = [10, 8, 6, 5, 4, 3, 2];
  function resultsData(g) {
    const pl = curPlayers(), allSc = R().sc || {};
    // también los que se fueron durante la partida (tienen marcador)
    const extra = Object.keys(allSc).filter(u => !pl.some(p => p.uid === u)).map(u => ({ uid: u, name: allSc[u].name || "?", av: "" }));
    const fuera = H.fuera && H.fuera.id === g.id ? H.fuera.u : {}, list = rankOf(g, [...pl, ...extra]).filter(p => !fuera[p.uid] && ((p.na || 0) + (p.cor || 0) + (p.wr || 0) > 0 || pl.some(x => x.uid === p.uid)));      // fuera: los que se han borrado de esta partida (v0.46-b5)
    const answers = Object.fromEntries(ents(R().ans).filter(([u]) => !fuera[u]));
    const words = {}; ents(answers).forEach(([u, A]) => vals(A).forEach(x => { const w = x.l || "?"; words[w] = words[w] || { w, tries: 0, fails: 0, who: new Set(), wrongs: {} }; words[w].tries++;
      if (!x.ok) { words[w].fails++; words[w].who.add((allSc[u] || {}).name || pName(u)); words[w].wrongs[x.g] = (words[w].wrongs[x.g] || 0) + 1; if (x.pi) (words[w].pis = words[w].pis || {})[x.g] = 1; } }));
    const hard = vals(words).filter(x => x.fails).sort((a, b) => b.fails / b.tries - a.fails / a.tries || b.fails - a.fails);
    list.forEach(p => { p.pis = vals(answers[p.uid]).filter(x => x.pi && !x.ok).length; });
    return { list, answers, hard };
  }
  function renderResults(g) {
    if (H.ended === g.id) return; if (g.rd && !AV() && arWait) return; const JV = JGS(g); if (JG(g) && !JV && ((jgWait && !JGS._av) || (arWait && !ARV))) return; H.ended = g.id;
    const el = $("hBody"), D = resultsData(g), race = g.rit === "race";
    const scoreTxt = p => g.gm === "mercado" ? mkTxt(p) : race ? (p.fin ? "✔ " + fmt(p.fin - g.startAt) : `${p.prog || 0}/${goalOf(g)}`) : `${p.score || 0} ${t("pts")}`;
    /* los aciertos salen de las respuestas guardadas, como en el informe: así las dos pantallas dicen lo mismo, también si se corta la partida con una jugada a medias */
    const REP = repOf(g, D); if (H.gxv && H.gxv.id === g.id) INFL.junta(REP.gx, H.gxv.gx); H.gxv = { id: g.id, gx: REP.gx }; const CU = {}, SU = REP.gx ? INFL.construir(REP.gx) : null; if (SU) SU.a.forEach(a => { if (a.tot || a.nr) CU[a.uid] = a; });
    const cuenta = p => { const a = CU[p.uid], c = a ? a.c : p.cor || 0, h = a ? a.h : 0, w = a ? a.w : p.wr || 0; return { c, w, h, p: a ? a.pct : INFL.pct(c, c + w) }; }, nadie = sinPuntos(g, D.list);
    let main = "", pod = "", SQ = "";      // v0.46: pantalla 1, el podio solo; pantalla 2, el % de la clase y lo demás. SQ: la 1 de ⚽ 🏀 y la tanda (js/sec-jugadas.js); pod: la de los demás (js/secuencia.js)
    if (g.rd && window.SECJ && AV()) [SQ, main] = rdFinal(g);
    else if (g.mod === "duel" || g.mod === "ko") { pod = duelPod(g); main = duelResults(g); }
    else if (g.mod === "teams") {
      const tr = teamRank(g);
      pod = nadie ? `<h1>🏁 ${esc(t("theEnd"))}</h1>` : `<h1>${tr.length ? "🏆 " + esc(t("sqGana", { name: TEAM_COL[tr[0].i][1] + " " + teamName(tr[0].i) })) : ""}</h1>` + podium(tr.map(x => ({ name: TEAM_COL[x.i][1] + " " + teamName(x.i), sub: `${x.avg} ${t("ptsAvg")}` }))); main =
        tr.map((x, i) => `<div class="card2"><h3 style="color:${TEAM_COL[x.i][0]}">${i + 1}.º ${TEAM_COL[x.i][1]} ${esc(teamName(x.i))} · ${x.avg} ${esc(t("ptsAvg"))}</h3>${rankTable(g, rankOf(g, x.mem), scoreTxt, false, cuenta)}</div>`).join("");
    } else if (g.mod === "boss") {
      const win = g.boss.res === "win" || bossHP(g) <= 0, mvp = [...D.list].sort((a, b) => (b.dmg || 0) - (a.dmg || 0))[0];
      pod = `<div class="bossend ${win ? "win" : "lose"}"><div style="font-size:90px">${win ? "🏆" : esc(g.boss.emo)}</div><h1>${esc(win ? t("bossWinT", { name: g.boss.name }) : t("bossLoseT", { name: g.boss.name }))}</h1>
        ${bossBarsHTML(g, true)}${mvp && mvp.dmg ? `<p style="font-size:var(--t24)">⭐ ${esc(t("mvp", { name: mvp.name, n: mvp.dmg }))}</p>` : ""}</div>`; main = rankTable(g, D.list, scoreTxt, true, cuenta);
      if (win && !H.quieto) { confetti(); if (g.sfx) sfx("win"); }
    } else if (JV) { SQ = JV.final(ARX, g, D); main = SECJ.clase(D.list.map(p => Object.assign({ name: p.name, av: p.av ? avImg(p.av) : "", pts: p.score || 0, uid: p.uid }, cuenta(p))), false, SU && SU.clase.pct); }
    else { pod = nadie ? `<h1>🏁 ${esc(t("theEnd"))}</h1>` : (D.list.length ? `<h1>🏆 ${esc(t("sqGana", { name: D.list[0].name }))}</h1>` : "") + podium(D.list.map(p => ({ name: p.name, sub: scoreTxt(p) }))); main = rankTable(g, D.list, scoreTxt, false, cuenta); }
    if (!SQ) { const F = g.mod === "duel" || g.mod === "ko" ? duelRows(g).reduce((a, x) => { a[x.ok ? 0 : x.pi ? 2 : 1]++; return a; }, [0, 0, 0]) : D.list.reduce((a, p) => { const x = cuenta(p); return [a[0] + x.c, a[1] + x.w, a[2] + x.h]; }, [0, 0, 0]); main = SEQ.anillo({ p: SU ? SU.clase.pct : null, ok: F[0], mal: F[1], pis: F[2], alumnos: D.list.length, tit: t("sqClase") }) + main; }
    const HT = `<div class="card"><div class="row"><h2 style="margin:0">🏁 ${esc(t("results"))} · ${esc(gTitle(g))}</h2><span class="sp"></span>
        ${SQ ? `<button class="btn small" data-jq="1">🏆 ${esc(t("jqPodio"))}</button>` : `<button class="btn small" id="rsVuelve">🏆 ${esc(t("sqPodio"))}</button>`}<button class="btn small acc" id="rInf">📊 ${esc(t("infVer"))}</button><button class="btn small" id="rCopy">📋 ${esc(t("copy"))}</button><button class="btn small" id="rCsv">⬇ CSV</button></div>
      <div class="row"><button class="btn acc" id="rAgain">🔁 ${esc(t("playAgain"))}</button><button class="btn" id="rNew">⚙ ${esc(t("newGame"))}</button><span class="sp"></span><button class="btn" id="rLobby">🚪 ${esc(t("toVestibule"))}</button></div></div>
      <div class="card" id="rsVis">${REP.gx ? `<div class="subtabs" role="tablist"><button class="tab on" role="tab" aria-selected="true" data-rv="res">📊 ${esc(t("infResumen"))}</button><button class="tab" role="tab" aria-selected="false" data-rv="rsp">🧩 ${esc(t("rsTit"))}</button></div>` : ""}
        <div id="rv_res">${main}${REP.gx && !noTabla(g) ? `<div class="row sqpie"><span class="muted">${esc(t("infTocaAlumno"))}</span></div>` : ""}</div><div id="rv_rsp" hidden></div></div>
      ${g.mod === "duel" || g.mod === "ko" ? "" : `<div class="card"><h2>${esc(t("hardest"))}</h2>
        <div id="rt_hard">${D.hard.length ? `<table class="rtab"><tr><th>${esc(t("question"))}</th><th>${esc(t("fails"))}</th><th>%</th><th>${esc(t("wrongAnswers"))}</th><th>${esc(t("whoFailed"))}</th></tr>${D.hard.slice(0, 30).map(x => `<tr><td><b>${esc(x.w)}</b></td><td>${x.fails}/${x.tries}</td><td>${Math.round(100 * x.fails / x.tries)} %</td><td>${ents(x.wrongs).map(([k, v]) => (x.pis && x.pis[k] ? `<span class="pisT">${esc(k)}</span>` : esc(k)) + (v > 1 ? " ×" + v : "")).join(", ")}</td><td>${[...x.who].map(esc).join(", ")}</td></tr>`).join("")}</table>` : `<p class="muted">${esc(t("noFailsAll"))}</p>`}</div></div>`}`;
    if (SQ) SECJ.pasos(el, [`<div class="card">${SQ}</div>`, HT]);
    else { el.innerHTML = `<div class="card sqfin sqpro" id="rsPod">${pod}<button class="btn acc big sqgo" id="rsGo">📊 ${esc(t("sqStats"))} ➜</button></div><div id="rsStat" style="display:none">${HT}</div>`;
      const ve = st => { $("rsPod").style.display = st ? "none" : ""; $("rsStat").style.display = st ? "" : "none"; window.scrollTo(0, 0); }; $("rsGo").onclick = () => ve(true); $("rsVuelve").onclick = () => ve(false); setTimeout(() => { const b = $("rsGo"); if (b) try { b.focus({ preventScroll: true }); } catch (x) {} }, 60); }
    $("rAgain").onclick = () => replay(g);
    $("rNew").onclick = () => openSetup(null, LSget("vdmGameCfg", null), null, { from: "nueva" });
    $("rLobby").onclick = () => toVestibule(false);
    $("rCopy").onclick = () => copyText(reportText(g, D));
    $("rCsv").onclick = () => downloadCSV(g, D);
    /* v0.46-b5: 📊 Resumen (como en Blooket) y 🧩 Respuestas (la barra de cada uno partida, como en Formative). Al tocar a un alumno, su ventana */
    const DAT = repDatos(REP.rec, REP.gx, g.id); DAT.cambia = u => { H.fuera = H.fuera && H.fuera.id === g.id ? H.fuera : { id: g.id, u: {} }; H.fuera.u[u] = true; H.gxv = { id: g.id, gx: DAT.gx }; refinal(g); };
    $("rInf").onclick = () => { if (window.INF) INF.abrir(DAT); }; $("rInf").dataset.g = g.id;
    const vista = v => { H.vista = v; el.querySelectorAll("[data-rv]").forEach(b => { const s = b.dataset.rv === v; b.classList.toggle("on", s); b.setAttribute("aria-selected", s); }); $("rv_res").hidden = v !== "res"; $("rv_rsp").hidden = v !== "rsp"; if (v === "rsp") INF.monta($("rv_rsp"), DAT); };
    if (REP.gx && window.INF) { el.querySelectorAll("[data-rv]").forEach(b => b.onclick = () => vista(b.dataset.rv)); if (H.quieto && H.vista === "rsp") vista("rsp"); else H.vista = "res"; }
    if (REP.gx && window.INF) el.querySelectorAll("[data-sqa]").forEach(b => { const ve = () => INF.alumno(DAT, b.dataset.sqa); b.onclick = ve; b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ve(); } }; }); if (window.SUG) SUG.marca(g.id);
    if (JV) JV.monta(ARX, g, D);
    if (!g.saved) saveOutcome(g, D, REP); else if (REP.gx && !(H.junto === g.id)) { H.junto = g.id;      // recargada: los comentarios ya escritos y los alumnos ya borrados están en el informe
      B.get(TP("gamesx/" + g.id)).then(x => { if (!x) DAT.borrada = true; if (!x || !x.a || H.ended !== g.id) return; const f = INFL.junta(REP.gx, x); if (f.length) { H.fuera = { id: g.id, u: Object.fromEntries(f.map(u => [u, true])) }; refinal(g); } else if (H.vista === "rsp") vista("rsp"); }).catch(e => console.error(e)); }
    if (!H.quieto && (g.mod === "ffa" || g.mod === "league")) { if (D.list.length && !nadie) { confetti(); if (g.sfx) sfx("win"); } }
  }
  /* volver a pintar el final tras borrar a un alumno: sin confeti y en la misma pantalla en la que estaba */
  function refinal(g) {
    if (H.ended !== g.id) return; const e1 = $("rsStat"), p = document.querySelector("#hBody .jqpa"), dos = (e1 && e1.style.display !== "none") || (p && p.dataset.p === "2"), y = scrollY; H.ended = null; H.quieto = true; try { renderResults(g); } finally { H.quieto = false; }
    if (dos) { const b = $("rsGo") || document.querySelector('#hBody [data-jq="2"]'); if (b) b.click(); window.scrollTo(0, y); }
  }
  /* ⚽ Tanda de penaltis: [quién ha ganado, los aciertos de la clase y la clasificación] */
  function rdFinal(g) {
    const ko = g.mod === "ko", pis = {}; duelRows(g).forEach(x => { if (x.pi) pis[x.u] = (pis[x.u] || 0) + 1; }); const hay = !ko && ents(g.mt || {}).some(([, m]) => m.w && m.why !== "bye"), rk = (g.ko || {}).rank || {}, L = AV().clasif(g, R().md).filter(x => !(H.fuera && H.fuera.id === g.id && H.fuera.u[x.uid])).map(x => ({ uid: x.uid === "bot" ? "" : x.uid, name: pName(x.uid), av: ((R().players || {})[x.uid] || {}).av ? avImg(R().players[x.uid].av) : "", c: x.hit, h: pis[x.uid] || 0, w: x.sh - x.hit - (pis[x.uid] || 0), pts: x.pts }));
    const P = Object.keys(rk).filter(u => rk[u] === 1 || rk[u] === 2 || rk[u] === 3).sort((a, b) => rk[a] - rk[b]), par = () => `<div class="mgrid">${ents(g.mt || {}).filter(([, m]) => m.why !== "bye").map(([id, m]) => matchCard(id, m, g)).join("")}</div>`;      // si se ha terminado antes de tiempo no hay podio: los partidos
    return [ko && P.length ? podium(P.map(u => ({ name: pName(u), sub: rk[u] + ".º" }))) : hay ? `<div class="sqfin">${duelPod(g)}</div>` : par(), SECJ.clase(L, ko) + (hay ? par() : "") + (ko ? duelResults(g).replace(/^<div id="podium">[\s\S]*?(?=<table)/, "") : AV().tabla(g))];
  }
  /* fallo 94: nadie ha sumado ni un punto (ni una zancada): no gana nadie. En 📰 se empieza con dinero: ahí siempre hay orden */
  const sinPuntos = (g, L) => g.gm !== "mercado" && L.every(p => !(p.score > 0) && !(p.prog > 0) && !p.fin);
  function podium(arr) {
    const col = (i, cls, medal) => arr[i] ? `<div class="pcol ${cls}"><div class="pname">${esc(arr[i].name)}</div><div class="ppts">${esc(arr[i].sub)}</div><div class="pblock">${medal}</div></div>` : `<div class="pcol ${cls}"></div>`;
    return `<div id="podium">${col(1, "p2", "🥈")}${col(0, "p1", "🥇")}${col(2, "p3", "🥉")}</div>`;
  }
  function rankTable(g, list, scoreTxt, dmg, cuenta) {
    return `<table class="rtab sqrk"><tr><th>#</th><th>${esc(t("name"))}</th><th>${esc(g.rit === "race" ? t("timeProg") : t("pts"))}</th>${dmg ? `<th>💥</th>` : ""}<th>%</th><th>✔ / ✘</th><th>🔥</th>${g.mod === "league" ? `<th>📅</th>` : ""}</tr>
      ${list.map((p, i) => { const x = cuenta(p); return `<tr data-sqa="${esc(p.uid)}" tabindex="0" title="${esc(t("infVerFicha"))}"><td>${i + 1}.º</td><td class="sqal">${p.av ? avImg(p.av) : ""} ${esc(p.name)}</td><td class="sqpt">${esc(scoreTxt(p))}</td>${dmg ? `<td class="sqx">${p.dmg || 0}</td>` : ""}<td>${SEQ.aro(x.p)}</td><td class="sqbt">${SEQ.barra(x.c, x.w, "", x.h)}</td><td class="sqx">${p.best || 0}</td>${g.mod === "league" ? `<td class="sqx">${esc(((g.lg.mem || {})[(g.lk || {})[p.uid]] || {}).n || "—")}</td>` : ""}</tr>`; }).join("")}</table>`;
  }
  /* quién ha ganado: un partido, en grande; varios, la lista; Eliminatorias, el podio */
  function duelPod(g) {
    if (g.mod === "ko") { const rk = g.ko.rank || {}, L = Object.keys(rk).filter(u => rk[u] === 1 || rk[u] === 2 || rk[u] === 3).sort((a, b) => rk[a] - rk[b]); return (L.length ? `<h1>🏆 ${esc(t("sqGana", { name: pName(L[0]) }))}</h1>` : `<h1>🏁 ${esc(t("theEnd"))}</h1>`) + podium(L.map(u => ({ name: pName(u), sub: rk[u] + ".º" }))); }
    const L = ents(g.mt || {}).filter(([, m]) => m && m.w && m.why !== "bye"), marc = (id, m) => { const w = m.w === m.a ? 0 : 1, md = (R().md || {})[id];
      if (m.tn) return tnMarc(TN.replay(m, md, Infinity).s, w); if (m.fl) return ""; if (m.rd) return AV() ? AV().marcador(id, m) : ""; const s = matchState(m, md, Infinity); return w ? s.cb + "–" + s.ca : s.ca + "–" + s.cb; };
    if (!L.length) return `<h1>🏁 ${esc(t("theEnd"))}</h1>`;      // el profesor lo termina antes de que haya ganador
    if (L.length === 1) { const [id, m] = L[0], x = marc(id, m); return `<h1>🏆 ${esc(t("sqGana", { name: pName(m.w) }))}</h1><p class="sqsub">${esc(t("sqGanaA", { name: pName(m.w === m.a ? m.b : m.a) }))}${x ? " · " + esc(x) : ""}</p>`; }
    return `<h1>🏆 ${esc(t("sqGanan"))}</h1><ul class="sqpart">${L.map(([id, m]) => { const x = marc(id, m); return `<li><b>🏆 ${esc(pName(m.w))}</b><span>${esc(t("sqGanaA", { name: pName(m.w === m.a ? m.b : m.a) }))}${x ? " · " + esc(x) : ""}</span></li>`; }).join("")}</ul>`;
  }
  function duelResults(g) {
    if (g.mod === "ko") {
      const rk = g.ko.rank || {}, ids = Object.keys(rk).sort((a, b) => parseInt(rk[a]) - parseInt(rk[b]) || String(rk[a]).localeCompare(String(rk[b])));
      const fans = ents(R().sc).filter(([, s]) => s.fan).sort((a, b) => b[1].fan - a[1].fan);
      const AT = g.rd && AV();
      return `<table class="rtab"><tr><th>${esc(t("position"))}</th><th>${esc(t("name"))}</th></tr>${ids.map(u => `<tr><td>${esc(String(rk[u]))}.º</td><td>${pAv(u)} ${esc(pName(u))}</td></tr>`).join("")}</table>
        ${fans.length ? `<h3>📣 ${esc(t("bestFans"))}</h3><table class="rtab">${fans.map(([u, s]) => `<tr><td>${esc(pName(u))}</td><td>⭐ ${s.fan}</td></tr>`).join("")}</table>` : ""}
        ${g.gm === "tenis" ? `<h3>🎾 ${esc(t("tnMatches"))}</h3><div class="mgrid">${ents(g.mt || {}).sort((a, b) => (a[1].r || 0) - (b[1].r || 0)).map(([id, m]) => matchCard(id, m, g)).join("")}</div>` + tnTable(tnStandings(g, R().md)) : ""}
        ${AT ? `<h3>${GAMES[g.gm].ico} ${esc(t("tnMatches"))}</h3><div class="mgrid">${ents(g.mt || {}).sort((a, b) => (a[1].r || 0) - (b[1].r || 0)).map(([id, m]) => matchCard(id, m, g)).join("")}</div>` + AT.tabla(g) : ""}
        ${isFL(g) ? `<h3>🚢 ${esc(t("tnMatches"))}</h3><div class="mgrid">${ents(g.mt || {}).sort((a, b) => (a[1].r || 0) - (b[1].r || 0)).map(([id, m]) => matchCard(id, m, g)).join("")}</div>` + flTable(flStandings(g)) : ""}`;
    }
    const ms = ents(g.mt || {});
    if (g.gm === "tenis") return `<div class="mgrid">${ms.map(([id, m]) => matchCard(id, m, g)).join("")}</div>` + tnTable(tnStandings(g, R().md));
    if (g.rd) return `<div class="mgrid">${ms.map(([id, m]) => matchCard(id, m, g)).join("")}</div>` + (AV() ? AV().tabla(g) : "");
    if (isFL(g)) return `<div class="mgrid">${ms.map(([id, m]) => matchCard(id, m, g)).join("")}</div>` + flTable(flStandings(g));
    return `<div class="mgrid">${ms.map(([id, m]) => matchCard(id, m, g)).join("")}</div>`;
  }
  function reportText(g, D) {
    const head = `VD Manager · ${g.title || t("mod_" + g.mod)} · ${new Date(g.at).toLocaleString(V.locale())} · ${(g.banks || []).join(", ")}\n\n`;
    if (g.mod === "ko") { const rk = g.ko.rank || {}; return head + Object.keys(rk).sort((a, b) => parseInt(rk[a]) - parseInt(rk[b])).map(u => `${rk[u]}.º ${pName(u)}`).join("\n"); }
    if (g.mod === "duel" && g.gm === "tenis") return head + ents(g.mt).map(([id, m]) => `${pName(m.a)} – ${pName(m.b)}: ${m.w ? pName(m.w) : "—"} (${TN.finalStr(TN.replay(m, (R().md || {})[id], Infinity).s)})`).join("\n") + "\n\n" + tnStandings(g, R().md).map((x, i) => `${i + 1}.º ${pName(x.uid)} — ${x.pts} ${t("pts")} · ${x.w}-${x.l} · ✔${TN.pct(x.hit, x.sh)}% · ${t("tnAces")} ${x.ace} · ${t("tnDF")} ${x.df}`).join("\n");
    if (g.mod === "duel" && isFL(g)) return head + ents(g.mt).map(([id, m]) => `${pName(m.a)} – ${pName(m.b)}: ${m.w ? pName(m.w) : "—"} (${flScoreTxt(id, m)})`).join("\n") + "\n\n" + flStandings(g).map((x, i) => `${i + 1}.º ${pName(x.uid)} — ${x.pts} ${t("pts")} · ${x.w}-${x.l} · 🎯${FL.pct(x.hit, x.sh)}% · ⚓ ${x.sunk}`).join("\n");
    if (g.mod === "duel" && g.rd && AV()) return head + ents(g.mt).map(([id, m]) => `${pName(m.a)} – ${pName(m.b)}: ${m.w ? pName(m.w) : "—"} (${AV().marcador(id, m)})`).join("\n") + "\n\n" + AV().clasif(g, R().md).map((x, i) => `${i + 1}.º ${pName(x.uid)} — ${x.pts} ${t("pts")} · ${x.w}-${x.l} · ✔${RD.pct(x.hit, x.sh)}%`).join("\n");
    if (g.mod === "duel") return head + vals(g.mt).map(m => { const s = matchState(m, {}, B.now()); return `${pName(m.a)} – ${pName(m.b)}: ${m.w ? pName(m.w) : "—"}`; }).join("\n");
    return head + D.list.map((p, i) => `${i + 1}.º ${p.name} — ${p.score || 0} ${t("pts")} — ✔${p.cor || 0} ✘${(p.wr || 0) - p.pis}${p.pis ? ` 💡${p.pis}` : ""}`).join("\n") +
      (D.hard.length ? `\n\n${t("hardest").toUpperCase()}\n` + D.hard.slice(0, 15).map(x => `${x.w}: ${x.fails}/${x.tries}`).join("\n") : "");
  }
  function downloadCSV(g, D) {
    const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    let rows;
    if (g.mod === "ko") { const rk = g.ko.rank || {}; rows = [[t("position"), t("name")], ...Object.keys(rk).map(u => [rk[u], pName(u)])]; }
    else if (g.mod === "duel" && g.gm === "tenis") rows = [["A", "B", t("winner"), t("tnScore")], ...ents(g.mt).map(([id, m]) => [pName(m.a), pName(m.b), m.w ? pName(m.w) : "", TN.finalStr(TN.replay(m, (R().md || {})[id], Infinity).s)]),
      [], [t("name"), t("pts"), t("tnW"), t("tnL"), t("tnPctOk"), t("tnPctErr"), t("tnAces"), t("tnDF"), t("tnUNF"), t("tnHi"), t("tnLong"), t("tnBP")], ...tnStandings(g, R().md).map(x => [pName(x.uid), x.pts, x.w, x.l, TN.pct(x.hit, x.sh), TN.pct(x.sh - x.hit, x.sh), x.ace, x.df, x.une, x.hih + "/" + x.hi, x.long, x.bpw + "/" + x.bpc])];
    else if (g.mod === "duel" && isFL(g)) rows = [["A", "B", t("winner"), t("flScore")], ...ents(g.mt).map(([id, m]) => [pName(m.a), pName(m.b), m.w ? pName(m.w) : "", flScoreTxt(id, m)]), [], ...flCsvRows(g)];
    else if (g.mod === "duel" && g.rd && AV()) rows = [["A", "B", t("winner"), t("arMarcador")], ...ents(g.mt).map(([id, m]) => [pName(m.a), pName(m.b), m.w ? pName(m.w) : "", AV().marcador(id, m)]), [], AV().cab(), ...AV().clasif(g, R().md).map(AV().fila)];
    else if (g.mod === "duel") rows = [["A", "B", t("winner")], ...vals(g.mt).map(m => [pName(m.a), pName(m.b), m.w ? pName(m.w) : ""])];
    else { const hP = D.list.some(p => p.pis); rows = [["#", t("name"), t("pts"), "✔", "✘", ...(hP ? ["💡 " + t("sqPis")] : []), "%", "🔥", ...(g.mod === "boss" ? ["💥"] : []), ...(g.rit !== "time" ? g.qs.map((x, k) => (k + 1) + " " + (x.lbl || "")) : [])],
      ...D.list.map((p, i) => { const n = (p.cor || 0) + (p.wr || 0); return [i + 1, p.name, p.score || 0, p.cor || 0, (p.wr || 0) - p.pis, ...(hP ? [p.pis] : []), n ? Math.round(100 * (p.cor || 0) / n) : 0, p.best || 0, ...(g.mod === "boss" ? [p.dmg || 0] : []),
        ...(g.rit !== "time" ? g.qs.map((x, k) => { const a = vals(D.answers[p.uid]).filter(y => y.k === k); return a.length ? (a.some(y => y.ok) ? "1" : "0") : ""; }) : [])]; })]; }
    const blob = new Blob(["﻿" + rows.map(r => r.map(q).join(";")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `vdmanager-${new Date(g.at).toISOString().slice(0, 10)}-${PIN()}.csv`; a.click();
  }
  /* ---------- 10C · dificultad real de cada ficha (% de aciertos) ----------
     teachers/{uid}/stats/{setId}/{claveFicha} = {n, ok}. Lo escribe el navegador del profesor al terminar una partida (resultados) y al abrir «por pregunta» de unos deberes
     (con un registro en statsrc/ para no contar dos veces). Con el ajuste «Usar dificultad real» (Ajustes), las fichas de < 40 % salen ×1,5 más y las de > 85 %, ×0,8 (q.dw). */
  const STAT_MIN = 10; let STATS = {};
  const realDiff = () => !!LSget("vdmRealDiff", false);
  const statKey = (bankId, key) => { const x = (STATS[bankId] || {})[albKey(key)]; return x && x.n >= STAT_MIN ? { n: x.n, ok: x.ok, pct: Math.round(100 * x.ok / x.n) } : null; };   // 14D: x:{id} = pregunta de tipo nuevo
  const statCell = (bankId, card) => statKey(bankId, QG.cardKey(card));
  function applyDw(qs, bankIds) {
    if (!realDiff()) return;
    qs.forEach(q => { const id = bankIds[q.bk], x = id && (STATS[id] || {})[albKey(q.ck)]; delete q.dw;
      if (x && x.n >= STAT_MIN) { const p = x.ok / x.n; if (p < .4) q.dw = 1.5; else if (p > .85) q.dw = .8; } });
  }
  async function addStats(delta) {                                   // delta = {setId: {claveFicha: {n, ok}}}
    for (const [bid, m] of Object.entries(delta)) {
      if (!V.banks()[bid]) continue; const upd = {};
      Object.entries(m).forEach(([ck, d]) => { const cur = (STATS[bid] || {})[ck] || { n: 0, ok: 0 }; upd[ck] = { n: cur.n + d.n, ok: cur.ok + d.ok }; });
      STATS[bid] = Object.assign({}, STATS[bid], upd); await B.update(TP("stats/" + bid), upd);
    }
  }
  /* 14D·b2: respuestas de los partidos → filas {k, ok} (k = índice en g.qs). Sin la máquina ni las preguntas de otros sets del Tenis (xo) */
  function duelRows(g) {                                                  // v0.46-b5: también quién, qué puso y en cuánto tiempo (para la vista «Respuestas»)
    const rows = [], md = R().md || {}, fr = R().fr || {}, okQ = k => g.qs[k] && !g.qs[k].xo, fuera = H.fuera && H.fuera.id === g.id ? H.fuera.u : {}, fila = (k, u, x) => { if (!fuera[u]) rows.push({ k: +k, ok: !!x.ok, u, g: x.g == null ? "" : String(x.g), ms: +x.ms || 0, ...(x.pi && !x.ok ? { pi: 1 } : {}) }); };
    ents(g.mt).forEach(([id, m]) => {
      if (!m || m.why === "bye") return;
      if (m.tn) TN.replay(m, md[id] || {}, Infinity).hist.forEach(h => { if (!h.r.bot && h.qi >= 0 && okQ(h.qi)) fila(h.qi, h.nx.who ? m.b : m.a, h.r); });
      else if (m.rd && window.RD) { const U = [m.a, m.b]; RD.replay(m, md[id] || {}, Infinity).hist.forEach(h => U.forEach((u, j) => { if (u !== "bot" && !h.E[j].bot && h.qi >= 0 && okQ(h.qi)) fila(h.qi, u, h.E[j]); })); }
      else if (m.fl) frList(fr[id]).forEach(e => { if (e && !e.bot && e.q != null && okQ(e.q)) fila(e.q, e.by, Object.assign({}, ((md[id] || {})[e.by] || {})[e.k], { ok: e.ok })); });
      else if (m.q) [m.a, m.b].forEach(u => { if (!u || u === "bot") return; ents((md[id] || {})[u] || {}).forEach(([i, x]) => { const n = m.q.length, k = +i < n ? m.q[+i] : (m.sd || [])[+i - n]; if (x && typeof x === "object" && k != null && okQ(k)) fila(k, u, x); }); });
    });
    return rows;
  }
  function statsFromAnswers(qs, bkIds, rows) {                       // rows: [{k, ok}] → delta
    const d = {}; rows.forEach(x => { const q = qs[x.k]; if (!q || !q.ck || x.k == null) return; const bid = bkIds[q.bk]; if (!bid) return;
      const c = ((d[bid] = d[bid] || {})[albKey(q.ck)] = d[bid][albKey(q.ck)] || { n: 0, ok: 0 }); c.n++; if (x.ok) c.ok++; });
    return d;
  }
  async function statsFromHw(id, hw, byK) {                          // byK = {k: {n, ok}} con TODAS las respuestas actuales; se suma solo lo nuevo
    const old = (await B.get(TP("statsrc/" + id))) || {}, d = {}, led = {};
    Object.entries(byK).forEach(([k, c]) => { const q = (hw.qs || [])[k]; if (!q || !q.ck) return; const bid = ((hw.bk || [])[q.bk] || {}).id; if (!bid) return;
      const ck = albKey(q.ck), prev = ((old[bid] || {})[ck]) || { n: 0, ok: 0 }, dn = c.n - prev.n, dok = c.ok - prev.ok;
      (led[bid] = led[bid] || {})[ck] = { n: (((led[bid] || {})[ck] || { n: 0 }).n) + c.n, ok: (((led[bid] || {})[ck] || { ok: 0 }).ok) + c.ok };
      if (dn > 0 || dok > 0) { const t0 = (d[bid] = d[bid] || {}); const cc = (t0[ck] = t0[ck] || { n: 0, ok: 0 }); cc.n += Math.max(0, dn); cc.ok += Math.max(0, dok); } });
    if (!Object.keys(d).length) return; await addStats(d); await B.set(TP("statsrc/" + id), led);
  }
  /* historial + liga (una sola vez por partida) */
  /* ---------- v0.39-b4 · 📊 informe: detalle de la partida (gamesx/{id}) y resumen (games/{id}.sum); js/informe.js ---------- */
  const noTabla = g => g.mod === "duel" || g.mod === "ko" || MG(g.gm);       // Partido, Eliminatorias, Tenis y Fleet Hunter: sin tabla
  const keySort = o => Object.keys(o || {}).sort().map(k => o[k]).filter(Boolean);
  function tildeOf(q, gv, ok) {
    try { const v = parseGv(q, gv); return q.t === "vq" ? (window.VQ && VQ.corregir(q.I, v).aviso === "tilde") : !!QG.accentSlip(q, v); } catch (e) { return false; }
  }
  /* v0.42-b1.2: verdadero o falso, en el idioma del profesor (el móvil lo guarda escrito en el del alumno) */
  const gDe = (q, x) => { if (x.gv != null && (q.t === "vq" ? q.I && q.I.tipo === "vf" : QG.isTF(q.t))) try { return String(gText(q, x.gv)); } catch (e) {} return x.g == null ? "" : String(x.g); };
  function gxOf(g, D) {
    /* una columna por pregunta del set: en contrarreloj (y con «Todas» en varias rondas) la misma pregunta sale varias veces en g.qs → se juntan
       (misma pregunta = mismo qid o la misma ficha 🎲 con el mismo tipo); cada vez que la contesta es un intento más */
    const idOf = (x, k) => x.qid ? "q:" + x.qid : x.ck ? "c:" + x.ck + "|" + x.t : "k:" + k, col = {}, q = [];
    g.qs.forEach((x, k) => { const id = idOf(x, k); if (id in col) { col[k] = col[id]; return; }
      let sol = ""; try { sol = rText(x); } catch (e) {}
      col[id] = col[k] = q.length; q.push({ k: q.length, l: String(x.lbl || x.t || "").trim(), s: String(sol ?? ""), ...(g.skip && g.skip[k] ? { x: true } : {}) }); });
    const a = {};
    if (noTabla(g)) {      // v0.46-b5: partidos (también tenis, flota y tanda): sin tabla, pero con las respuestas de cada uno en orden
      const rk = (g.ko || {}).rank || {}; duelRows(g).forEach(x => { if (!x.u) return; const k = col[x.k], P = (R().players || {})[x.u] || {}, A = a[x.u] = a[x.u] || { n: pName(x.u), ...(P.av ? { av: P.av } : {}), ...(g.mod === "ko" && parseInt(rk[x.u]) ? { p: parseInt(rk[x.u]) } : {}), r: [], v: {} };
        A.v[k] = (A.v[k] || 0) + 1; A.r.push({ k, g: x.g, ok: x.ok, ms: Math.round(x.ms), i: A.v[k], ...(x.pi ? { pi: 1 } : {}) }); });
      Object.values(a).forEach(x => { delete x.v; }); return Object.keys(a).length ? { v: 1, tabla: false, rit: "", mod: g.mod, gm: g.gm || "", q, a } : null;
    }
    D.list.forEach((p, i) => {
      const n = {}, r = keySort((D.answers || {})[p.uid]).filter(x => x.k != null && g.qs[x.k]).map(x => {
        const k = col[+x.k]; n[k] = (n[k] || 0) + (x.nr ? 0 : 1);
        return x.nr ? { k, nr: true, i: 0 } : { k, g: gDe(g.qs[+x.k], x), ok: !!x.ok, ms: Math.max(0, Math.round(+x.ms || 0)), i: n[k], ...(x.pi && !x.ok ? { pi: 1 } : {}), ...(tildeOf(g.qs[+x.k], x.gv, x.ok) ? { tl: true } : {}) };
      });
      a[p.uid] = { n: p.name || "?", ...(p.av ? { av: String(p.av) } : {}), p: i + 1, s: p.score || 0, r };
    });
    return { v: 1, tabla: true, rit: g.rit || "", mod: g.mod, gm: g.gm || "", q, a };
  }
  function repOf(g, D) {
    const room = R(), now = B.now(), gx = gxOf(g, D);
    const rec = { at: g.at, end: now, title: g.title || "", mod: g.mod, rit: g.rit, gm: g.gm || "", group: (room.group && room.group.name) || "", banks: g.banks || [], nq: g.qs.length, ...(g.motor ? { tc: g.tc === true } : {}) };      // b5: con qué regla de tildes se jugó
    if (g.mod === "ko") { const rk = g.ko.rank || {}; rec.rank = Object.keys(rk).map(u => ({ n: pName(u), pos: rk[u] })).sort((a, b) => parseInt(a.pos) - parseInt(b.pos)); }
    else if (g.mod === "duel") rec.rank = ents(g.mt).map(([id, m]) => ({ n: pName(m.a) + " – " + pName(m.b), pos: m.w ? pName(m.w) : "", ...(m.tn ? { s: TN.finalStr(TN.replay(m, (R().md || {})[id], Infinity).s) } : m.fl ? { s: flScoreTxt(id, m) } : m.rd && AV() ? { s: AV().marcador(id, m) } : {}) }));
    else rec.rank = D.list.map((p, i) => ({ n: p.name, pos: i + 1, s: p.score || 0, c: p.cor || 0, w: p.wr || 0, ...(g.mod === "teams" && (g.tm || {})[p.uid] ? { t: teamName(g.teams[g.tm[p.uid]].i) } : {}), ...(g.mod === "boss" ? { d: p.dmg || 0 } : {}) }));
    if (g.mod === "boss") rec.boss = { name: g.boss.name, win: g.boss.res === "win" || bossHP(g) <= 0 };
    if (g.mod === "teams") rec.teams = teamRank(g).map(x => ({ n: teamName(x.i), avg: x.avg }));
    rec.hard = D.hard.slice(0, 10).map(x => ({ w: x.w, f: x.fails, t: x.tries }));
    if (gx) { const S = INFL.construir(gx).clase; rec.sum = S; rec.gx = 1; }
    else if (noTabla(g)) { const rows = duelRows(g), c = rows.filter(x => x.ok).length; rec.sum = { pct: INFL.pct(c, rows.length), c, w: rows.length - c, np: D.list.length, na: rows.length, ms: null }; }
    return { rec, gx };
  }
  function openReport(rec, gx, id, hist, en) {
    if (window.INF) INF.abrir(Object.assign(repDatos(rec, gx, id, hist), { en }));
  }
  /* lo que necesita js/informe.js de una partida (el informe, la vista «Respuestas» del final y la ventana de cada alumno) */
  function repDatos(rec, gx, id, hist) {
    const r = rec || {}, duel = r.mod === "duel" || r.mod === "ko";
    let extra = "";
    if (r.teams) extra += `<p class="infextra">👥 ${r.teams.map((x, i) => `${i + 1}.º ${esc(x.n)} (${x.avg})`).join(" · ")}</p>`;
    if (r.boss) extra += `<p class="infextra">${r.boss.win ? "🏆 " + esc(t("bossWinT", { name: r.boss.name })) : "👹 " + esc(t("bossLoseT", { name: r.boss.name }))}</p>`;
    if (r.mod === "duel") extra += `<h3>${esc(t("tnMatches"))}</h3><table class="rtab">${(r.rank || []).map(x => `<tr><td>${esc(x.n)}</td><td>${x.pos ? "🏆 " + esc(String(x.pos)) : "—"}</td><td>${esc(x.s || "")}</td></tr>`).join("")}</table>`;
    if (r.tc != null) extra += `<p class="infextra">á ${esc(t(r.tc ? "b5TcYes" : "b5TcNo"))}</p>`;            // b5
    if (!gx && (r.hard || []).length) extra += `<h3>${esc(t("hardest"))}</h3>${r.hard.map(x => `<div class="muted">${esc(x.w)}: ${x.f}/${x.t}</div>`).join("")}`;
    const text = `${r.title || t("mod_" + r.mod)} · ${new Date(r.at).toLocaleString(V.locale())}\n` + (r.rank || []).map(x => `${x.pos} ${x.n} ${x.s ?? ""}`).join("\n");
    return { id, sug: id || "", nav: hist ? id : "", gx, pin: () => { const g = G(); return g && g.id === id && PIN() || ""; }, borra: () => borraPartida(id), rec: r.mod === "duel" ? Object.assign({}, r, { rank: [] }) : r, extra, nota: gx ? "" : duel || MG(r.gm) ? "infSinTablaJ" : "infAntigua",
      title: recTit(r), sub: [new Date(r.at).toLocaleString(V.locale(), { dateStyle: "medium", timeStyle: "short" }), r.group, (r.banks || []).join(", ")].filter(Boolean).join(" · "),
      file: new Date(r.at || Date.now()).toISOString().slice(0, 10) + "-" + (r.title || r.mod || id || ""), copy: text };
  }
  async function borraPartida(id) { await B.remove(TP("gamesx/" + id)); if (window.SUG) await B.update("", SUG.olvida(id)); await B.remove(TP("games/" + id)); }      // b4: el detalle se borra con la partida
  async function saveOutcome(g, D, REP) {
    if (g.gm === "video" || g.mod === "video") return;                       // 12A: las partidas de vídeo guardan su historial en video-live.js
    if (H.saved === g.id) return; H.saved = g.id;
    try {
      await B.update(`rooms/${PIN()}/game`, { saved: true });
      REP = REP || repOf(g, D);
      const rec = REP.rec;
      if (REP.gx) { try { await B.set(TP("gamesx/" + g.id), REP.gx); } catch (e) { console.error(e); delete rec.gx; } }     // b4: detalle aparte (el Historial solo lee games/)
      await B.set(TP("games/" + g.id), rec);
      if (g.bkIds && !(await B.get(TP("statsrc/" + g.id)))) {      // 10C: estadística por ficha · 14D·b2: también Partido, Eliminatorias, Tenis y Flota (las respuestas de la máquina no cuentan)
        const rows = (g.mod === "duel" || g.mod === "ko") ? duelRows(g) : []; if (g.mod !== "duel" && g.mod !== "ko") ents(D.answers || {}).forEach(([u, A]) => vals(A).forEach(x => { if (x.k != null) rows.push({ k: x.k, ok: !!x.ok }); }));
        const dl = statsFromAnswers(g.qs, g.bkIds, rows); if (Object.keys(dl).length) { await addStats(dl); await B.set(TP("statsrc/" + g.id), 1); }
      }
      if (g.lg) await leagueRound(g, D);
    } catch (e) { console.error(e); toast(t("saveError"), true); }
  }
  /* repetir: la misma configuración y preguntas nuevas, con los mismos alumnos */
  async function replay(g) {
    const cfg = LSget("vdmGameCfg", null); if (!cfg) return openSetup();
    SU = Object.assign(clone(DEF), cfg); SU.boss = Object.assign(clone(DEF.boss), SU.boss || {}); SU.duel = Object.assign(clone(DEF.duel), SU.duel || {}); SU.ko = Object.assign(clone(DEF.ko), SU.ko || {}); SU.tn = Object.assign(clone(DEF.tn), SU.tn || {}); SU.fl = Object.assign(clone(DEF.fl), SU.fl || {}); SU.ar = Object.assign(clone(DEF.ar), SU.ar || {}); SU.cats = Object.assign(clone(DEF.cats), SU.cats || {}); SU.types = limpiaT(SU.types); sinDuelo(SU);
    if (g.lg) SU.league = g.lg.id;
    H.mode = "game"; const ok = await createGame(true); if (!ok) openSetup(null, cfg);
  }

  /* ===================== LIGAS ===================== */
  /* teachers/{uid}/leagues/{id} = {name, group:{id,name}, at, st:"open"|"closed", end:{date, rounds},
       mem/{clave}: {n: pseudónimo, h: PIN (huella), pts, j: jornadas, w: victorias, cor, tot, at},
       rounds/{idPartida}: {at, n, res/{clave}: {pos, pts, s}}}
     La continuidad del alumno va con su pseudónimo + PIN de 4 cifras (las cuentas anónimas se borran a los 30 días).
     Puntos por jornada según el puesto: 10, 8, 6, 5, 4, 3, 2 y 1 por participar. */
  const leagueName = g => `${t("mod_league")}${g && g.name ? " " + g.name : ""} · ${new Date().toLocaleDateString(V.locale(), { month: "short", year: "numeric" })}`;
  async function createLeague(group, name, end) {
    const id = rid(), now = B.now();
    const L = { name: name || leagueName(group), at: now, st: "open", mem: null };
    if (group && group.id) L.group = { id: group.id, name: group.name || "" };
    if (end && (end.date || end.rounds)) L.end = end;
    await B.set(TP("leagues/" + id), L); LEAGUES[id] = L; return id;
  }
  /* el profesor comprueba las identificaciones (players/{uid}/lc = {k, n, h, at}) */
  async function leagueVerify(g) {
    if (!g.lg || g.st === "end") return;
    const L = LEAGUES[g.lg.id]; if (!L) return;
    const lk = g.lk || {}, upd = {}, lupd = {}, taken = new Set(vals(lk));
    for (const [uid, p] of ents(R().players)) {
      const c = p && p.lc; if (!c || !c.at || H.lkSeen[uid] === c.at) continue; H.lkSeen[uid] = c.at;
      if (lk[uid] && lk[uid] === c.k) continue;
      if (c.k === "new") {
        const n = String(c.n || "").replace(/\s+/g, " ").trim().slice(0, 16);
        if (n.length < 2 || !c.h || ents(L.mem).some(([, m]) => norm(m.n) === norm(n)) || V.banHit(n)) { upd["lkx/" + uid] = c.at; continue; }
        const key = rid(); lupd["mem/" + key] = { n, h: c.h, pts: 0, j: 0, w: 0, cor: 0, tot: 0, at: B.now() };
        upd["lg/mem/" + key] = { n, h: c.h }; upd["lk/" + uid] = key; taken.add(key);
      } else {
        const m = (L.mem || {})[c.k]; if (!m || (taken.has(c.k) && lk[uid] !== c.k)) { upd["lkx/" + uid] = c.at; continue; }
        if (!m.h) { lupd[`mem/${c.k}/h`] = c.h; upd[`lg/mem/${c.k}/h`] = c.h; }
        else if (m.h !== c.h) { upd["lkx/" + uid] = c.at; continue; }
        upd["lk/" + uid] = c.k; taken.add(c.k);
      }
    }
    if (Object.keys(lupd).length) await B.update(TP("leagues/" + g.lg.id), lupd);
    if (Object.keys(upd).length) await B.update(`rooms/${PIN()}/game`, upd);
  }
  async function leagueRound(g, D) {
    const lid = g.lg.id, L = await B.get(TP("leagues/" + lid)); if (!L) return;
    const lk = g.lk || {}, res = {}, upd = {};
    if (MG(g.gm)) {                          // Tenis y Flota: 3 por victoria, 1 por derrota, 0 si pierde por incomparecencia; desempate (en la tabla) por % de aciertos
      const st = (g.rd ? (AV() ? AV().clasif(g, R().md) : []) : isFL(g) ? flStandings(g).map(x => ({ ...x, hit: x.qok, sh: x.turns })) : tnStandings(g, R().md)).filter(x => lk[x.uid] && (L.mem || {})[lk[x.uid]]);
      st.forEach((x, i) => { const k = lk[x.uid], m = L.mem[k];
        res[k] = { pos: i + 1, pts: x.pts, s: x.pts, w: x.w, l: x.l };
        upd["mem/" + k] = { ...m, pts: (m.pts || 0) + x.pts, j: (m.j || 0) + x.w + x.l, w: (m.w || 0) + x.w, cor: (m.cor || 0) + x.hit, tot: (m.tot || 0) + x.sh }; });
      upd["rounds/" + g.id] = { at: g.at, n: st.length, res };
      const nr = Object.keys(L.rounds || {}).length + 1;
      if ((L.end && L.end.rounds && nr >= L.end.rounds) || (L.end && L.end.date && B.now() > L.end.date)) { upd.st = "closed"; upd.closedAt = B.now(); toast(t("leagueClosedAuto"), false); }
      await B.update(TP("leagues/" + lid), upd); toast(t("leagueSaved", { n: st.length })); return;
    }
    const ranked = D.list.filter(p => lk[p.uid] && (L.mem || {})[lk[p.uid]]);
    ranked.forEach((p, i) => { const k = lk[p.uid], m = L.mem[k], pts = LEAGUE_PTS[i] || 1;
      res[k] = { pos: i + 1, pts, s: p.score || 0 };
      upd["mem/" + k] = { ...m, pts: (m.pts || 0) + pts, j: (m.j || 0) + 1, w: (m.w || 0) + (i === 0 ? 1 : 0), cor: (m.cor || 0) + (p.cor || 0), tot: (m.tot || 0) + (p.cor || 0) + (p.wr || 0) }; });
    upd["rounds/" + g.id] = { at: g.at, n: ranked.length, res };
    const nr = Object.keys(L.rounds || {}).length + 1;
    if ((L.end && L.end.rounds && nr >= L.end.rounds) || (L.end && L.end.date && B.now() > L.end.date)) { upd.st = "closed"; upd.closedAt = B.now(); toast(t("leagueClosedAuto"), false); }
    await B.update(TP("leagues/" + lid), upd);
    toast(t("leagueSaved", { n: ranked.length }));
  }
  const standings = L => ents(L.mem).map(([k, m]) => ({ k, ...m })).sort((a, b) => (b.pts || 0) - (a.pts || 0) || (b.w || 0) - (a.w || 0) || ((b.cor || 0) / Math.max(1, b.tot || 0)) - ((a.cor || 0) / Math.max(1, a.tot || 0)));

  /* ---------- alumno: «¿quién eres en la liga?» (en el vestíbulo) ---------- */
  const LI = { mode: "", k: "" };
  function leagueIdHTML(g, uid, me2) {
    const lk = (g.lk || {})[uid], mem = g.lg.mem || {};
    if (lk && mem[lk]) return `<div class="lgid ok">📅 ${esc(g.lg.name)}<br>✔ ${esc(t("leagueYouAre", { name: mem[lk].n }))}</div>`;
    const c = me2 && me2.lc, rej = c && (g.lkx || {})[uid] === c.at;
    if (c && !rej) return `<div class="lgid">📅 ${esc(g.lg.name)}<br>⏳ ${esc(t("leagueChecking"))}</div>`;
    let h = `<div class="lgid"><b>📅 ${esc(g.lg.name)}</b><p>${esc(t("leagueWho"))}</p>${rej ? `<p class="lbbad">${esc(t(c.k === "new" ? "leagueNewBad" : "leaguePinBad"))}</p>` : ""}`;
    if (LI.mode === "pin" && mem[LI.k]) h += `<p><b>${esc(mem[LI.k].n)}</b> · ${esc(t(mem[LI.k].h ? "leaguePinAsk" : "leaguePinSet"))}</p><input class="field pin4" id="lgPin" inputmode="numeric" maxlength="4" placeholder="••••">
      <div class="row c"><button class="btn small" id="lgBack">${esc(t("back"))}</button><button class="btn acc" id="lgGo">${esc(t("enter"))}</button></div>`;
    else if (LI.mode === "new") h += `<input class="field w" id="lgName" maxlength="16" value="${esc(V.myName())}" placeholder="${esc(t("leagueNamePh"))}" style="font-size:var(--t18);text-align:center">
      <input class="field pin4" id="lgPin" inputmode="numeric" maxlength="4" placeholder="${esc(t("leaguePinNew"))}"><input class="field pin4" id="lgPin2" inputmode="numeric" maxlength="4" placeholder="${esc(t("leaguePinRepeat"))}">
      <p class="muted" style="font-size:var(--t13)">${esc(t("leaguePinHelp"))}</p><div class="row c"><button class="btn small" id="lgBack">${esc(t("back"))}</button><button class="btn acc" id="lgGo">${esc(t("create"))}</button></div>`;
    else h += `<div class="lgnames">${ents(mem).sort((a, b) => ORD.cmp(a[1].n, b[1].n)).map(([k, m]) => `<button class="btn small" data-lgk="${k}">${esc(m.n)}</button>`).join("")}</div>
      <button class="btn acc" id="lgNew" style="margin-top:8px">🆕 ${esc(t("leagueImNew"))}</button>`;
    return h + `<p class="msg bad" id="lgErr"></p></div>`;
  }
  function bindLeagueId(root, g, pin, uid) {
    root.querySelectorAll("[data-lgk]").forEach(b => b.onclick = () => { LI.mode = "pin"; LI.k = b.dataset.lgk; V.refreshLobby(); });
    const nw = root.querySelector("#lgNew"); if (nw) nw.onclick = () => { LI.mode = "new"; V.refreshLobby(); };
    const bk = root.querySelector("#lgBack"); if (bk) bk.onclick = () => { LI.mode = ""; V.refreshLobby(); };
    const go = root.querySelector("#lgGo"); if (!go) return;
    go.onclick = async () => {
      const err = m => { root.querySelector("#lgErr").textContent = m; };
      const pinv = (root.querySelector("#lgPin").value || "").trim(); if (!/^\d{4}$/.test(pinv)) return err(t("leaguePin4"));
      const h = hash4(g.lg.id + ":" + pinv); let c;
      if (LI.mode === "new") { const n = (root.querySelector("#lgName").value || "").replace(/\s+/g, " ").trim(); if (n.length < 2) return err(t("joinBadName"));
        if ((root.querySelector("#lgPin2").value || "").trim() !== pinv) return err(t("leaguePinDiff")); c = { k: "new", n, h, at: B.now() }; }
      else c = { k: LI.k, h, at: B.now() };
      go.disabled = true; try { await B.update(`rooms/${pin}/players/${uid}`, { lc: c }); LI.mode = ""; } catch (e) { console.error(e); err(t("joinFail")); } go.disabled = false;
    };
  }

  /* ---------- profesor: pestaña «Ligas» ---------- */
  const LV2 = { open: null };
  /* v0.42-b1.2: ‹ › entre ligas y entre informes del historial */
  const ligas = () => ents(LEAGUES).sort((a, b) => (a[1].st === "closed") - (b[1].st === "closed") || (b[1].at || 0) - (a[1].at || 0)), juegos = () => ents(HIST).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  NAV.def("lg", { hay: id => !!LEAGUES[id], nombre: id => (LEAGUES[id] || {}).name || "", ids: () => ligas().map(x => x[0]), abrir: id => { LV2.open = id; V.renderLive(); window.scrollTo(0, 0); } });
  NAV.def("hist", { hay: id => !!HIST[id], nombre: id => { const r = HIST[id] || {}; return (r.title || t("mod_" + r.mod)) + (r.at ? " · " + new Date(r.at).toLocaleDateString(V.locale()) : ""); }, ids: () => juegos().map(x => x[0]), abrir: id => historyView(id) });
  function renderLeagues(el) {
    if (LV2.open && LEAGUES[LV2.open]) return renderLeague(el, LV2.open);
    LV2.open = null;
    const ls = ligas();
    el.innerHTML = `<div class="row"><h2 style="margin:0">📅 ${esc(t("leaguesT"))}</h2><span class="sp"></span><button class="btn acc small" id="lgNewL">➕ ${esc(t("leagueCreate"))}</button></div>
      <p class="muted" style="font-size:var(--t14)">${esc(t("leaguesHelp"))}</p>
      <div class="blist">${ls.map(([id, l]) => `<div class="bitem"><div class="bmain" data-lgo="${id}"><div class="bname">${l.st === "closed" ? "🔒 " : ""}${esc(l.name)}</div>
        <div class="bmeta">${l.group && l.group.name ? `<span class="cat">${esc(l.group.name)}</span> · ` : ""}${esc(t("leagueMeta", { m: Object.keys(l.mem || {}).length, r: Object.keys(l.rounds || {}).length }))}</div></div>
        <button class="btn small acc" data-lgplay="${id}" ${l.st === "closed" ? "disabled" : ""}>▶ ${esc(t("leaguePlay"))}</button></div>`).join("") || `<p class="muted">${esc(t("leaguesEmpty"))}</p>`}</div>`;
    $("lgNewL").onclick = () => leagueModal(null, el);
    el.querySelectorAll("[data-lgo]").forEach(b => b.onclick = () => { LV2.open = b.dataset.lgo; renderLeagues(el); });
    el.querySelectorAll("[data-lgplay]").forEach(b => b.onclick = () => openSetup("league", Object.assign(clone(LSget("vdmGameCfg", DEF) || DEF), { mod: "league", league: b.dataset.lgplay })));
  }
  async function leagueModal(id, el) {
    const L = id ? LEAGUES[id] : null, groups = V.groups(), end = (L && L.end) || {};
    const r = await openModal(`<h2>${esc(t(id ? "leagueEdit" : "leagueCreate"))}</h2>
      <label>${esc(t("name"))} *</label><input class="field w" id="mName" maxlength="60" value="${esc(L ? L.name : leagueName(null))}">
      <label>${esc(t("group"))}</label><select class="field w" id="mGroup"><option value="">${esc(t("noGroup"))}</option>${groups.map(g => `<option value="${g.id}"${L && L.group && L.group.id === g.id ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select>
      <label>${esc(t("leagueEnd"))}</label><div class="row"><input class="field" type="date" id="mDate" value="${end.date ? new Date(end.date).toISOString().slice(0, 10) : ""}"><span>${esc(t("or"))}</span><input class="field num" type="number" id="mRounds" min="1" max="200" placeholder="—" value="${end.rounds || ""}"> ${esc(t("rounds"))}</div>
      <p class="muted" style="font-size:var(--t13)">${esc(t("leagueEndHelp"))}</p><p class="msg bad" id="mErr"></p>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="mOk">${esc(t(id ? "save" : "create"))}</button></div>`,
      { sticky: true, onOpen: (m, done) => { m.querySelector("#mOk").onclick = () => { const n = m.querySelector("#mName").value.trim(); if (!n) { m.querySelector("#mErr").textContent = t("nameRequired"); return; }
        const gid = m.querySelector("#mGroup").value, g = groups.find(x => x.id === gid), d = m.querySelector("#mDate").value, rr = num(m.querySelector("#mRounds").value, 0);
        done({ n, group: g ? { id: g.id, name: g.name } : null, end: { date: d ? new Date(d + "T23:59:59").getTime() : null, rounds: rr || null } }); }; } });
    if (!r) return;
    const endO = r.end.date || r.end.rounds ? r.end : null;
    if (id) await B.update(TP("leagues/" + id), { name: r.n, group: r.group, end: endO }); else { const nid = await createLeague(r.group, r.n, endO); LV2.open = nid; }
    toast(t("savedOk")); renderLeagues(el);
  }
  function renderLeague(el, id) {
    const L = LEAGUES[id], st = standings(L), rounds = ents(L.rounds).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
    el.innerHTML = `<div class="row"><button class="btn small" id="lgBackL">← ${esc(t("leaguesT"))}</button>${NAV.html("lg", id)}<h2 style="margin:0">${L.st === "closed" ? "🔒 " : "📅 "}${esc(L.name)}</h2><span class="sp"></span>
      <button class="btn small acc" id="lgPlay" ${L.st === "closed" ? "disabled" : ""}>▶ ${esc(t("leaguePlay"))}</button><button class="btn icon" id="lgMore">⋯</button></div>
      <p class="muted">${L.group && L.group.name ? esc(L.group.name) + " · " : ""}${esc(t("leagueMeta", { m: st.length, r: rounds.length }))}${L.end && L.end.date ? " · " + esc(t("leagueUntil", { d: new Date(L.end.date).toLocaleDateString(V.locale()) })) : ""}${L.end && L.end.rounds ? " · " + esc(t("leagueRoundsMax", { n: L.end.rounds })) : ""}</p>
      <table class="rtab"><tr><th>#</th><th>${esc(t("name"))}</th><th>${esc(t("pts"))}</th><th>${esc(t("roundsShort"))}</th><th>🏆</th><th>%</th><th></th></tr>
      ${st.map((m, i) => `<tr><td>${i + 1}.º</td><td><b>${esc(m.n)}</b>${m.h ? "" : ` <span class="muted" title="${esc(t("leagueNoPin"))}">🔓</span>`}</td><td><b>${m.pts || 0}</b></td><td>${m.j || 0}</td><td>${m.w || 0}</td><td>${m.tot ? Math.round(100 * (m.cor || 0) / m.tot) : 0} %</td>
        <td><button class="btn icon" data-mm="${m.k}">⋯</button></td></tr>`).join("") || `<tr><td colspan="7" class="muted">${esc(t("leagueNoMembers"))}</td></tr>`}</table>
      <h3>${esc(t("roundsT"))}</h3>${rounds.map(([gid, r], i) => `<div class="muted" style="margin:4px 0">${esc(t("jornadaN", { n: rounds.length - i }))} · ${new Date(r.at).toLocaleString(V.locale(), { dateStyle: "short", timeStyle: "short" })} · ${r.n} ${esc(t("players"))} · 🥇 ${esc(((ents(r.res).find(([, x]) => x.pos === 1) || [])[0] && (L.mem || {})[ents(r.res).find(([, x]) => x.pos === 1)[0]] || {}).n || "—")}</div>`).join("") || `<p class="muted">${esc(t("leagueNoRounds"))}</p>`}
      <p class="muted" style="font-size:var(--t13)">${esc(t("leaguePtsHelp"))}</p>`;
    $("lgBackL").onclick = () => { LV2.open = null; renderLeagues(el); };
    $("lgPlay").onclick = () => openSetup("league", Object.assign(clone(LSget("vdmGameCfg", DEF) || DEF), { mod: "league", league: id }));
    $("lgMore").onclick = e => { e.stopPropagation(); openMenu($("lgMore"), [
      { label: t("leagueEdit"), run: () => leagueModal(id, el) },
      { label: "📋 " + t("copy"), run: () => copyText(`${L.name}\n` + st.map((m, i) => `${i + 1}.º ${m.n} — ${m.pts || 0} ${t("pts")} (${m.j || 0} ${t("roundsShort")})`).join("\n")) },
      { label: L.st === "closed" ? "🔓 " + t("leagueReopen") : "🔒 " + t("leagueClose"), run: async () => { await B.update(TP("leagues/" + id), { st: L.st === "closed" ? "open" : "closed", closedAt: L.st === "closed" ? null : B.now() }); } },
      { label: t("delete"), bad: true, run: async () => { if (!await confirmBox(t("leagueDelConfirm", { name: L.name }), t("delete"))) return; await B.remove(TP("leagues/" + id)); LV2.open = null; } }]); };
    el.querySelectorAll("[data-mm]").forEach(b => b.onclick = e => { e.stopPropagation(); const k = b.dataset.mm, m = L.mem[k]; openMenu(b, [
      { label: t("rename"), run: async () => { const n = await openModal(`<h2>${esc(t("rename"))}</h2><input class="field w" id="mName" maxlength="16" value="${esc(m.n)}"><div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="mOk">${esc(t("save"))}</button></div>`,
          { onOpen: (mm, done) => { const i = mm.querySelector("#mName"); i.focus(); mm.querySelector("#mOk").onclick = () => { const v = i.value.trim(); if (v.length >= 2) done(v); }; } }); if (n) await B.update(TP(`leagues/${id}/mem/${k}`), { n }); } },
      { label: "🔓 " + t("leaguePinReset"), run: async () => { if (await confirmBox(t("leaguePinResetConfirm", { name: m.n }), t("leaguePinReset"), false)) { await B.update(TP(`leagues/${id}/mem/${k}`), { h: null }); toast(t("leaguePinResetDone")); } } },
      { label: t("delete"), bad: true, run: async () => { if (await confirmBox(t("leagueMemDel", { name: m.n }), t("delete"))) await B.remove(TP(`leagues/${id}/mem/${k}`)); } }]); });
  }

  /* ---------- profesor: pestaña «Historial» ---------- */
  let HIST = {};
  /* v0.42-b1.2: en los Partidos, rank tiene un partido por fila, no un alumno */
  const nAlu = r => { const n = r.mod === "duel" ? new Set((r.rank || []).flatMap(x => String(x.n || "").split(" – "))).size : (r.rank || []).length; return t(n === 1 ? "nPlayer1" : "nPlayers", { n }); };
  /* v0.46-b4: con el nombre del juego; antes, un ⚽ y un 🏀 se llamaban igual («Todos contra todos») */
  const recTit = r => r.title ? (MOD_ICO[r.mod] || "🎮") + " " + r.title : gTitle(r);
  function renderHistory(el) {
    const L = juegos();
    el.innerHTML = `<h2>🗂 ${esc(t("historyT"))}</h2><p class="muted" style="font-size:var(--t14)">${esc(t("historyHelp"))}</p>
      <div class="blist">${L.map(([id, r]) => `<div class="bitem"><div class="bmain" data-hg="${id}"><div class="bname">${esc(recTit(r))}</div>
        <div class="bmeta">${new Date(r.at).toLocaleString(V.locale(), { dateStyle: "medium", timeStyle: "short" })}${r.group ? ` · <span class="cat">${esc(r.group)}</span>` : ""}${(r.banks || []).length ? " · " + esc(r.banks.join(", ")) : ""} · ${esc(nAlu(r))}${r.sum && r.sum.pct != null ? ` · ✔ ${r.sum.pct} %` : ""}${r.boss ? " · " + (r.boss.win ? "🏆" : "👹") : ""}</div></div>
        <button class="btn icon" data-hdel="${id}" title="${esc(t("delete"))}">🗑</button></div>`).join("") || `<p class="muted">${esc(t("historyEmpty"))}</p>`}</div>`;
    el.querySelectorAll("[data-hg]").forEach(b => b.onclick = () => historyView(b.dataset.hg));
    el.querySelectorAll("[data-hdel]").forEach(b => b.onclick = async () => { if (await confirmBox(t("historyDel"), t("delete"))) await borraPartida(b.dataset.hdel); });
  }
  async function historyView(id) {                                   // b4: el informe (resumen, tabla y ficha); el detalle se lee al abrir (gamesx/{id})
    const r = HIST[id]; if (!r) return;
    let gx = null;
    if (r.gx) { try { gx = await B.get(TP("gamesx/" + id)); } catch (e) { console.error(e); toast(t("infLoadFail"), true); } }
    openReport(r, gx || null, id, true);
  }

  /* ===================== PIZARRA (sin conexión): equipos con ruleta o Clase vs Jefe ===================== */
  /* No usa la sala ni los móviles: la clase contesta en voz alta y el profesor marca ✔ o ✘. Nada se guarda en Firebase. */
  const WHEEL = [1, 2, 3, 1, 2, 3, 1, 5];
  const WCOL = ["#e63946", "#fca311", "#2ec4b6", "#4895ef", "#9b5de5", "#f4a261", "#ffd166", "#06d6a0"];
  let BD = null;
  const boardTouchOK = ty => !["wr", "hu"].includes((QG.TYPES[ty] || {}).k);          // la pizarra es táctil: sin preguntas de escribir (las orales las marca el profesor)
  const bdOral = q => q.t === "vq" ? !!(window.VQ && VQ.ORAL(q.I)) : KIND(q) === "vo";      // b7 (R3): 🗣 y 👂 en la pizarra con 🎤 (el profe sigue pudiendo marcar ✔/✘)
  const bdManual = q => q.t === "vq" ? !!(window.VQ && (VQ.ESCRIBE(q.I) || VQ.ORAL(q.I))) : KIND(q) === "vo";      // 14C: las de escribir y hablar las marca el profesor
  const BDEF = { mode: "teams", wheel: true, nTeams: 2, names: [], n: 12, diff: "med", emo: "👹", f: "g1", tmode: "card", timer: 20 };
  async function openBoard(preset) {
    H.mode = "board";
    const last = LSget("vdmBoardCfg", {}); SU = Object.assign(clone(DEF), LSget("vdmGameCfg", {}) || {}); SU.types = limpiaT(SU.types);
    SU.cats = Object.assign(clone(DEF.cats), SU.cats || {}); SU.banks = selBanks();
    BD = { cfg: Object.assign(clone(BDEF), last), qs: [], i: 0 };
    if (preset === "boss") BD.cfg.mode = "boss"; if (preset === "ruleta") { BD.cfg.mode = "teams"; BD.cfg.wheel = true; }
    show("sBoard"); window.scrollTo(0, 0); $("sBoard").innerHTML = `<p class="muted">${esc(t("loading"))}</p>`;
    await Promise.all(SU.banks.map(loadCards)); await Promise.all(SU.banks.map(loadSetQ)); renderBoardSetup();
  }
  /* 14D·b2 (C4): la Pizarra usa el motor común para todo (Equipos, Jefe y Tenis): todas las preguntas del set con su tipo, tiempo y puntos;
     lo que se elige aquí son solo las formas de las 🎲 (si el set las tiene). Lo que no se usa, con su motivo (Tenis: la Voz) */
  function bdTypesHTML(c, typeChip) {
    const qs = SU.banks.flatMap(id => SETQ[id] || []), nAuto = qs.filter(q => q.tipo === "auto").length, game = c.mode === "tenis" ? "boardtenis" : "board";
    const r = window.MOTOR ? MOTOR.resumen(qs, game) : { usa: qs.length, salta: {}, por: {} }, sk = ents(r.salta);
    return `<h3>3. ${esc(t("bdQsT"))}</h3><p class="${sk.length ? "msg bad" : "muted"}" style="font-size:var(--t14);margin:2px 0">${sk.length ? "⚠ " + esc(skipText(r.salta, r.por)) : "✔ " + esc(t(r.usa === 1 ? "jgUsesAll1" : "jgUsesAll", { n: r.usa }))}</p>
      ${nAuto ? `<h3>🎲 ${esc(t("jgAutoT", { n: nAuto }))}</h3>${formChipsHTML(typeChip, x => QG.TYPES[x].g !== "q" && boardTouchOK(x))}
        <p class="muted" style="font-size:var(--t13)">${esc(t("bdOnlyTouch"))}</p>` : ""}`;
  }
  function renderBoardSetup() {
    const c = BD.cfg, ctx = suCtx(), banks = Object.entries(V.banks()).map(([id, b]) => ({ id, ...b })).sort((a, b) => ORD.cmp(a.name || "", b.name || ""));
    const typeChip = ty => { const n = QG.countFor(ty, ctx), on = SU.types.includes(ty); return `<button class="tgl${on ? " on" : ""}${n ? "" : " off"}" data-ty="${ty}" ${n || on ? "" : "disabled"}>${esc(qTypeName(ty))}<small>${n === Infinity ? "✓" : n}</small></button>`; };
    $("sBoard").innerHTML = `<div class="gtop"><button class="btn small" id="bdBack">← ${esc(t("backPanel"))}</button><span class="sp"></span><b>🖥 ${esc(t("boardT"))}</b></div>
      <div class="card"><p class="muted">${esc(t("boardHelp"))}</p>
      <h3>1. ${esc(t("setupMod"))}</h3><div class="seg2"><button class="tgl big${c.mode === "teams" ? " on" : ""}" data-bm="teams">👥 ${esc(t("boardTeams"))}<small>${esc(t("boardTeamsH"))}</small></button>
        <button class="tgl big${c.mode === "boss" ? " on" : ""}" data-bm="boss">👹 ${esc(t("mod_boss"))}<small>${esc(t("boardBossH"))}</small></button>
        <button class="tgl big${c.mode === "tenis" ? " on" : ""}" data-bm="tenis">🎾 ${esc(t("eng_tenis"))}<small>${esc(t("boardTenisH"))}</small></button></div>
      ${c.mode === "tenis" ? `<div class="row">${esc(t("tnFmt"))}: ${["g1", "g3", "s1"].map(x => `<button class="tgl big${c.f === x ? " on" : ""}" data-bf="${x}">${esc(t("tnf_" + x))}<small>${esc(t("tnfh_" + x))}</small></button>`).join("")}</div><p class="muted" style="font-size:var(--t14)">${esc(t("boardTenisHelp"))}</p>`
      : c.mode === "teams" ? `<div class="row">${esc(t("nTeams"))}: <select class="field" id="bdN">${[2, 3, 4, 5, 6].map(n => `<option${n === c.nTeams ? " selected" : ""}>${n}</option>`).join("")}</select>
        <label><input type="checkbox" id="bdWheel" ${c.wheel ? "checked" : ""}> 🎡 ${esc(t("boardWheel"))}</label></div>`
      : `<div class="row">${BOSS_EMO.map(e => `<button class="tgl emo${c.emo === e ? " on" : ""}" data-be="${e}">${e}</button>`).join("")} · ${["easy", "med", "hard"].map(d => `<button class="tgl${c.diff === d ? " on" : ""}" data-bd="${d}">${esc(t("diff_" + d))}</button>`).join("")}</div>`}
      ${c.mode === "tenis" ? "" : `<div class="row">${esc(t("nQuestions"))}: <input class="field num" type="number" id="bdQ" min="3" max="100" value="${c.n}"></div>
      <div class="row">⏱ ${esc(t("timerQ"))}: ${["card", "fixed", "none"].map(m => `<button class="tgl${(c.tmode || "card") === m ? " on" : ""}" data-btm="${m}" title="${esc(t("tmoh_" + m))}">${esc(t("tmo_" + m))}</button>`).join("")}
        ${c.tmode === "fixed" ? `<input class="field num" type="number" id="bdT" min="5" max="300" value="${c.timer > 0 ? c.timer : 20}"> s` : ""}</div><p class="muted" style="font-size:var(--t13);margin:2px 0">${esc(t("bdTmNote"))}</p>`}
      <h3>2. ${esc(t("setupBanks"))}</h3><div class="bpick">${banks.map(b => `<label class="bp${SU.banks.includes(b.id) ? " on" : ""}"><input type="checkbox" data-bank="${b.id}" ${SU.banks.includes(b.id) ? "checked" : ""}><span><b>${esc(b.name)}</b><small>${esc(V.cuentaSet(b))}</small></span></label>`).join("")}</div>
      ${bdTypesHTML(c, typeChip)}
      <div class="row"><label title="${esc(t("b5TcH"))}"><input type="checkbox" id="bdTc" ${c.tc ? "checked" : ""}> á ${esc(t("b5Tc"))}</label></div>
      <p class="msg bad" id="bdErr"></p><div class="row c"><button class="btn acc" id="bdGo" style="font-size:var(--t24)">▶ ${esc(t("start"))}</button></div></div>`;
    if (V.ariaTgl) V.ariaTgl($("sBoard"));
    const read = () => { if ($("bdN")) c.nTeams = num($("bdN").value, 2); if ($("bdWheel")) c.wheel = $("bdWheel").checked; if ($("bdQ")) c.n = clamp(num($("bdQ").value, 12), 3, 100); if ($("bdT")) c.timer = clamp(num($("bdT").value, 20), 5, 300); if ($("bdTc")) c.tc = $("bdTc").checked; };
    const re = () => { read(); renderBoardSetup(); }; BD._lee = read;
    $("bdBack").onclick = () => V.backToDash();
    $("sBoard").querySelectorAll("[data-bm]").forEach(b => b.onclick = () => { read(); c.mode = b.dataset.bm; renderBoardSetup(); });
    $("sBoard").querySelectorAll("[data-btm]").forEach(b => b.onclick = () => { read(); c.tmode = b.dataset.btm; renderBoardSetup(); });
    $("sBoard").querySelectorAll("[data-bf]").forEach(b => b.onclick = () => { read(); c.f = b.dataset.bf; renderBoardSetup(); });
    $("sBoard").querySelectorAll("[data-be]").forEach(b => b.onclick = () => { read(); c.emo = b.dataset.be; renderBoardSetup(); });
    $("sBoard").querySelectorAll("[data-bd]").forEach(b => b.onclick = () => { read(); c.diff = b.dataset.bd; renderBoardSetup(); });
    $("sBoard").querySelectorAll("[data-ty]").forEach(b => b.onclick = () => { read(); const ty = b.dataset.ty; SU.types = SU.types.includes(ty) ? SU.types.filter(x => x !== ty) : [...SU.types, ty]; renderBoardSetup(); });
    $("sBoard").querySelectorAll("[data-bank]").forEach(b => b.onchange = async () => { read(); const id = b.dataset.bank; SU.banks = b.checked ? [...new Set([...SU.banks, id])] : SU.banks.filter(x => x !== id); if (b.checked) { await loadCards(id); await loadSetQ(id); } try { BD.pools = await poolsFor(SU.banks); } catch (e) { console.error(e); } renderBoardSetup(); });      // b5: «Falsas de»
    $("bdGo").onclick = () => { read(); const ctx2 = suCtx(); let types = SU.types.filter(ty => QG.usable(ty, ctx2) && boardTouchOK(ty) && QG.TYPES[ty].g !== "q");
      if (!types.length && SU.banks.length) types = QG.ORDER.filter(ty => QG.usable(ty, ctx2) && boardTouchOK(ty) && QG.TYPES[ty].g !== "q" && (QG.TYPES[ty].k !== "vo"));
      if (!SU.banks.length) { $("bdErr").textContent = t("errNoBank"); return; }
      const N = c.mode === "tenis" ? 120 : c.n;
      const MC = MOTOR.construir({ sets: setsFor(SU.banks), game: c.mode === "tenis" ? "boardtenis" : "board", types, cats: SU.cats, n: N, ord: "rand", imgOf: V.autoImg, hasImg: V.hasImg, seed: rid(), pools: BD.pools || {},
        statOf: (sid, ck) => statKey(sid, ck) });                                       // 14D·b2: el motor común también en la Pizarra (tipo, tiempo y puntos de cada pregunta)
      LSset("vdmBoardCfg", c); const qs = MC.qs;
      if (!qs.length) { $("bdErr").textContent = t(MC.sinTipo ? "jgNoQsAuto" : "errNoTypes"); return; }
      if (c.mode !== "tenis" && (c.tmode || "card") !== "card") applyTm(qs, { tmode: c.tmode, timer: c.timer });
      BD.auds = MC.auds; setTC(c.tc);                                                // b5: «Las tildes cuentan» en la Pizarra
      const f = { easy: .5, med: .6, hard: .7 }[c.diff] || .6;
      const wheel = c.wheel && c.mode === "teams";
      Object.assign(BD, { qs, i: 0, tKey: -1, turn: 0, rev: false, st: {}, res: null, applied: null, val: wheel ? 0 : 1, spun: !wheel, rot: 0, over: false,
        teams: Array.from({ length: c.nTeams }, (_, i) => ({ i, s: 0 })), bhp: Math.max(2, Math.round(qs.length * f)), bmax: Math.max(2, Math.round(qs.length * f)), chp: { easy: 6, med: 5, hard: 4 }[c.diff] || 5 });
      BD.cmax = BD.chp; if (c.mode === "tenis") tnBdInit(); renderBoard(); window.scrollTo(0, 0); };
  }
  function renderBoard() {
    const c = BD.cfg, q = BD.qs[BD.i];
    let top;
    if (c.mode === "tenis") top = tnBdTop();
    else if (c.mode === "boss") top = `<div class="boss big"><div class="bemo">${esc(c.emo)}</div><div class="bbars"><div class="bname">${esc(t("bossDefault"))}</div><div class="hpbar"><div class="hpf hb" style="width:${100 * BD.bhp / BD.bmax}%"></div><span>${"❤️".repeat(BD.bhp)}</span></div>
        <div class="bname">🛡 ${esc(t("theClass"))}</div><div class="hpbar"><div class="hpf hc" style="width:${100 * BD.chp / BD.cmax}%"></div><span>${"💙".repeat(BD.chp)}</span></div></div></div>`;
    else top = `<div class="bdteams">${BD.teams.map(x => `<div class="bdteam${x.i === BD.turn && !BD.over ? " on" : ""}" style="border-color:${TEAM_COL[x.i][0]}"><span>${TEAM_COL[x.i][1]} ${esc(teamName(x.i))}</span><b>${x.s}</b><span class="bdadj"><button data-adj="${x.i}:-1">−</button><button data-adj="${x.i}:1">+</button></span></div>`).join("")}</div>`;
    let mid;
    if (BD.over || !q) { BD.over = true; mid = boardEnd(); }
    else if (!BD.spun) mid = `<div class="wheelbox"><div class="wptr">▼</div><div class="wheel" id="bdWheelEl" style="transform:rotate(${BD.rot}deg);background:conic-gradient(${WHEEL.map((v, i) => `${WCOL[i]} ${i * 45}deg ${(i + 1) * 45}deg`).join(",")})">${WHEEL.map((v, i) => `<span style="transform:rotate(${i * 45 + 22.5}deg) translateY(calc(min(60vh,80vw) * -0.36))">${v}</span>`).join("")}</div>
        <button class="btn acc" id="bdSpin" style="font-size:var(--t24);margin-top:14px">🎡 ${esc(t("spin"))}</button><p class="muted" style="font-size:var(--t18)">${esc(t("turnOf", { team: teamName(BD.turn) }))}</p></div>`;
    else { const man = bdManual(q), res = BD.res; BD.st = BD.st || {};
      mid = `<div class="row"><b style="font-size:var(--t24)">${esc(BD.tn ? t("nvPreg", { n: BD.tn.num }) : t("qNofN", { k: BD.i + 1, n: BD.qs.length }))}</b>${c.mode === "teams" ? `<span class="tbadge big" style="background:${TEAM_COL[BD.turn][0]}">${TEAM_COL[BD.turn][1]} ${esc(teamName(BD.turn))}${c.wheel || (q.pt || 1) > 1 ? " · " + esc(t("worthN", { n: BD.val * (q.pt || 1) })) : ""}</span>` : ""}${(q.pt || 1) > 1 ? `<span class="tbadge big" style="background:var(--avF)">${q.pt === 3 ? "👑 ×3" : "×2"}</span>` : ""}</div>
      <div id="bdQ" class="board${res ? (res.ok ? " rok" : " rbad") : ""}"></div>
      ${res ? `<div class="verdict ${res.ok ? "ok" : res.pi ? "pis" : "bad"} bdres">${res.ok ? "✔ " + esc(t("bdRight")) + (c.mode === "teams" ? " +" + BD.val * (q.pt || 1) : "") : res.pi ? "💡 " + esc(t("auPista")) : "✘ " + esc(t("bdWrong"))}<small>${res.pi ? esc(t("auPista2")) + " · " : ""}${esc(t("bdAuto"))}</small></div>` : ""}
      ${man && bdOral(q) && BD.heard != null && !BD.rev ? `<p class="muted bdheard" style="font-size:var(--t18)">🎤 ${esc(t("b7Heard", { w: BD.heard || "—" }))}</p>` : ""}
      <div id="dBtns">${man && bdOral(q) && !BD.rev ? `<button class="btn ok" id="bdOk" style="font-size:var(--t24)">✔ ${esc(t("right"))}</button><button class="btn bad" id="bdBad" style="font-size:var(--t24)">✘ ${esc(t("wrong"))}</button><button class="btn" id="bdRev">👁 ${esc(t("showAnswer"))}</button>` : man ? (BD.rev ? `<button class="btn ok" id="bdOk" style="font-size:var(--t24)">✔ ${esc(t("right"))}</button><button class="btn bad" id="bdBad" style="font-size:var(--t24)">✘ ${esc(t("wrong"))}</button>` : `<button class="btn acc" id="bdRev" style="font-size:var(--t24)">👁 ${esc(t("showAnswer"))}</button>`)
        : res ? `<button class="btn acc" id="bdNext" style="font-size:var(--t24)">▶ ${esc(t("bdNext"))}</button><button class="btn ${res.ok ? "bad" : "ok"}" id="bdFix">${res.ok ? "✘ " + esc(t("bdFixBad")) : "✔ " + esc(t("bdFixOk"))}</button>` : ""}
        ${res ? "" : `<button class="btn" id="bdSkip">⏭ ${esc(t("skipQ"))}</button>`}</div>`; }
    if (c.mode === "tenis" && !BD.over && q) mid = tnBdLbl() + mid;
    $("sBoard").innerHTML = `<div class="gtop"><button class="btn small" id="bdBack">← ${esc(t("backPanel"))}</button><span class="sp"></span><button class="btn small" id="bdEnd">🏁 ${esc(t("endNow"))}</button></div>${top}${mid}`;
    $("bdBack").onclick = () => V.backToDash();
    $("bdEnd").onclick = () => { BD.over = true; renderBoard(); };
    if ($("bdQ")) { const man = bdManual(q); const oral = man && bdOral(q); renderQ($("bdQ"), q, BD.st, { interactive: (!man || oral) && !BD.rev, reveal: BD.rev, board: true, voice: true, onPick: oral ? boardVoice : boardPick }); if (BD.rev) $("bdQ").insertAdjacentHTML("beforeend", `<div class="solbox">${solutionHTML(q)}</div>`); }
    const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
    on("bdSpin", spinWheel); on("bdRev", () => { BD.rev = true; renderBoard(); });
    on("bdOk", () => boardScore(true)); on("bdBad", () => boardScore(false)); on("bdSkip", () => c.mode === "tenis" ? tnBdSkip() : boardNext(false));
    on("bdNext", () => { if (c.mode === "boss" && (BD.bhp <= 0 || BD.chp <= 0)) { BD.over = true; return renderBoard(); } boardNext(true); });
    on("bdFix", () => { const ok = !BD.res.ok; boardUndo(); boardApply(ok); BD.res = { ok }; renderBoard(); });
    on("bdAgain", () => renderBoardSetup());
    $("sBoard").querySelectorAll("[data-adj]").forEach(b => b.onclick = () => { const [i, d] = b.dataset.adj.split(":").map(Number); BD.teams[i].s = Math.max(0, BD.teams[i].s + d); renderBoard(); });
    bdTimer(q);
  }
  /* 10C: cuenta atrás por pregunta en la pizarra (q.tm). Al agotarse se puntúa como fallo y se enseña la solución; el profesor aún puede «Corregir a ✔». Las orales (las marca el profesor) y el Tenis no la llevan. */
  function bdTimer(q) {
    clearTimeout(BD.tmr); clearInterval(BD.tmi);
    const c = BD.cfg; if (!q || !q.tm || BD.over || !BD.spun || BD.res || bdManual(q) || c.mode === "tenis" || !$("bdQ")) return;
    if (BD.tKey !== BD.i) { BD.tKey = BD.i; BD.tEnd = Date.now() + q.tm * 1000; }
    const left = Math.max(0, BD.tEnd - Date.now()), key = BD.i;
    $("bdQ").insertAdjacentHTML("beforebegin", `<div class="lockbar" style="background:var(--hu)"><div class="cbar" id="bdQT" style="background:var(--sel);width:${100 * left / (q.tm * 1000)}%;transition:width ${left / 1000}s linear"></div></div><div class="c" style="font-size:var(--t24);font-weight:700" id="bdClk">⏱ ${Math.ceil(left / 1000)}</div>`);
    requestAnimationFrame(() => { const b = $("bdQT"); if (b) b.style.width = "0%"; });
    BD.tmi = setInterval(() => { const e = $("bdClk"); if (e) e.textContent = "⏱ " + Math.max(0, Math.ceil((BD.tEnd - Date.now()) / 1000)); }, 250);
    BD.tmr = setTimeout(() => {
      clearInterval(BD.tmi); if (!BD || BD.i !== key || BD.res || BD.over || H.mode !== "board" || !$("sBoard").offsetParent) return;
      gtoast("⏰ " + t("timeUpQ")); BD.rev = true; BD.res = { ok: false }; boardApply(false); renderBoard();
    }, left);
  }
  /* pizarra de Tenis (8B): dos equipos, el marcador es el del motor y cada golpe es una pregunta de la clase */
  function tnBdInit() { BD.teams = [{ i: 0, s: 0 }, { i: 1, s: 0 }]; BD.tn = { s: TN.init(BD.cfg.f, Math.random() < .5 ? 1 : 0), pool: TN.buildPool(BD.qs), nx: null, prev: null }; tnBdSet(); }
  function tnBdSet() {
    const T = BD.tn; T.nx = TN.next(T.s); if (!T.nx) { BD.over = true; return; }
    let k = TN.qIndex(T.pool, T.s, T.nx); if (k < 0) k = 0; BD.i = k; BD.turn = T.nx.who; T.num = (T.num || 0) + 1;                       // v0.42-b1.2: en el Tenis, las que van saliendo (antes, su sitio en el set)
  }
  function tnBdSkip() { const T = BD.tn, s = T.s, pk = s._pk; s._pk = null; s.ptr[T.nx.key] = (pk ? pk.pos : s.ptr[T.nx.key] || 0) + 1; if (pk) { (s.rq = s.rq || []).push(pk.qi); if (s.rq.length > TN.RQ) s.rq.shift(); (s.pq = s.pq || []).push(pk.qi); }      // fallo 76: la saltada cuenta como vista; si no, volvía a salir la misma
    BD.rev = false; BD.st = {}; BD.res = null; BD.heard = null; tnBdSet(); renderBoard(); }
  function tnBdTop() {
    const s = BD.tn.s, nmx = u => teamName(u === "A" ? 0 : 1), avx = u => `<span class="av" style="font-size:var(--t24);line-height:34px;text-align:center">${TEAM_COL[u === "A" ? 0 : 1][1]}</span>`;
    return tnBoard({ a: "A", b: "B" }, s, nmx, avx, -1) + (tnStatus(s) ? `<div class="tnst">${esc(tnStatus(s))}</div>` : "");
  }
  function tnBdLbl() { const nx = BD.tn.nx; return `<div class="tnlbl"><span class="tbadge big" style="background:${TEAM_COL[nx.who][0]}">${TEAM_COL[nx.who][1]} ${esc(teamName(nx.who))}</span> ${esc(tnShotLbl(nx))} · ${tnLvl(nx)}${nx.x ? " · " + esc(t("tnLongShot")) : ""}</div>`; }
  function spinWheel() {
    const w = $("bdWheelEl"), sec = Math.floor(Math.random() * 8), turns = 5 + Math.floor(Math.random() * 3);
    BD.rot = BD.rot - (BD.rot % 360) + turns * 360 + (360 - (sec * 45 + 22.5));
    w.style.transition = "transform 6.2s cubic-bezier(.1,.5,.06,1)"; w.style.transform = `rotate(${BD.rot}deg)`;
    let n = 0; const tk = setInterval(() => { sfx("tick"); if (++n > 18) clearInterval(tk); }, 120);
    $("bdSpin").disabled = true;
    setTimeout(() => { BD.val = WHEEL[sec]; BD.spun = true; sfx("ok"); renderBoard(); }, 6400);
  }
  /* puntuar: el efecto se guarda en BD.applied para poder corregirlo (✔ ↔ ✘) sin duplicar puntos ni corazones */
  function boardApply(ok) {
    if (BD.cfg.mode === "tenis") { BD.tn.prev = JSON.parse(JSON.stringify(BD.tn.s)); TN.apply(BD.tn.s, BD.tn.nx, ok, 0); sfx(ok ? "ok" : "bad"); BD.applied = ok; return; }
    const pt = (BD.qs[BD.i] || {}).pt || 1; BD.apt = pt;                          // 14D·b2: ×2 y 👑 ×3 de la pregunta (en el jefe, golpes)
    if (BD.cfg.mode === "boss") { if (ok) { BD.bhp = Math.max(0, BD.bhp - pt); sfx("hit"); } else { BD.chp = Math.max(0, BD.chp - 1); sfx("bad"); } }
    else if (ok) { BD.teams[BD.turn].s += BD.val * pt; sfx("ok"); } else sfx("bad");
    BD.applied = ok;
  }
  function boardUndo() {
    if (BD.applied == null) return;
    if (BD.cfg.mode === "tenis") { BD.tn.s = BD.tn.prev; BD.applied = null; return; }
    const pt = BD.apt || 1;
    if (BD.cfg.mode === "boss") { if (BD.applied) BD.bhp = Math.min(BD.bmax, BD.bhp + pt); else BD.chp++; } else if (BD.applied) BD.teams[BD.turn].s = Math.max(0, BD.teams[BD.turn].s - BD.val * pt);
    BD.applied = null;
  }
  /* b7 (R3): con 🎤 en la pizarra, si lo dice bien se puntúa solo (y el profe puede corregirlo); si no, no cuenta: se puede repetir y el profe decide */
  function boardVoice(v) {
    const q = BD.qs[BD.i]; if (!q || BD.res) return;
    if (v && !v.skip && isRight(q, v, BD.st)) { BD.heard = null; return boardPick(v); }
    BD.heard = v && v.heard != null ? String(v.heard) : ""; BD.st = {}; renderBoard();
  }
  function boardPick(v) {                          // la clase toca la respuesta en la pizarra: se puntúa sola y se enseña la solución
    const q = BD.qs[BD.i]; if (!q || BD.res) return;
    const ok = !!isRight(q, v, BD.st); BD.rev = true; BD.res = { ok, ...pisDe(q, v, BD.st) }; boardApply(ok); renderBoard();
  }
  function boardScore(ok) {                        // preguntas orales: el profesor marca ✔ o ✘
    boardApply(ok);
    if (BD.cfg.mode === "boss" && (BD.bhp <= 0 || BD.chp <= 0)) { BD.over = true; return renderBoard(); }
    boardNext(true);
  }
  function boardNext(turn) {
    if (BD.cfg.mode === "tenis") { BD.rev = false; BD.st = {}; BD.res = null; BD.heard = null; BD.applied = null; if (BD.tn.s.win !== null) BD.over = true; else tnBdSet(); return renderBoard(); }
    BD.i++; BD.rev = false; BD.st = {}; BD.res = null; BD.heard = null; BD.applied = null; if (BD.cfg.mode === "teams" && turn !== null) BD.turn = (BD.turn + 1) % BD.teams.length;
    const wheel = BD.cfg.wheel && BD.cfg.mode === "teams"; BD.spun = !wheel; BD.val = wheel ? 0 : 1;
    if (BD.i >= BD.qs.length) BD.over = true; renderBoard();
  }
  function boardEnd() {
    const c = BD.cfg;
    if (c.mode === "tenis") {
      const s = BD.tn.s, w = s.win !== null ? s.win : TN.leader(s), a = s.st[0], b = s.st[1], pc = x => TN.pct(x.hit, x.sh) + " %", row = (k, x, y) => `<tr><td>${x}</td><td class="muted">${esc(t(k))}</td><td>${y}</td></tr>`; confetti(); sfx("win");
      return `<div class="center"><h1>🏆 ${esc(w === null ? t("bdDraw") : TEAM_COL[w][1] + " " + teamName(w))}</h1><p style="font-size:var(--t24)"><b>${esc(TN.finalStr(s))}</b></p>
        <table class="rtab tnpair"><tr><th>${esc(teamName(0))}</th><th></th><th>${esc(teamName(1))}</th></tr>${row("tnPctOk", pc(a), pc(b))}${row("tnAces", a.ace, b.ace)}${row("tnDF", a.df, b.df)}${row("tnUNF", a.une, b.une)}${row("tnLong", a.long, b.long)}</table>
        <div class="row c"><button class="btn acc" id="bdAgain">🔁 ${esc(t("playAgain"))}</button></div></div>`;
    }
    if (c.mode === "boss") { const win = BD.bhp <= 0 || (BD.chp > 0 && BD.bhp <= 0); if (win) { confetti(); sfx("win"); }
      return `<div class="bossend ${win ? "win" : "lose"}"><div style="font-size:110px">${win ? "🏆" : esc(c.emo)}</div><h1>${esc(win ? t("bossWinT", { name: t("bossDefault") }) : t("bossLoseT", { name: t("bossDefault") }))}</h1><button class="btn acc" id="bdAgain">🔁 ${esc(t("playAgain"))}</button></div>`; }
    const L = [...BD.teams].sort((a, b) => b.s - a.s); confetti(); sfx("win");
    return podium(L.map(x => ({ name: TEAM_COL[x.i][1] + " " + teamName(x.i), sub: x.s + " " + t("pts") }))) + `<div class="row c"><button class="btn acc" id="bdAgain">🔁 ${esc(t("playAgain"))}</button></div>`;
  }

  /* 14D · mando del profesor: ⚙ en partida, 🎭 trolear a mano y ⋯ en cada alumno (js/mando.js) */
  const MANDO = window.VDMando ? window.VDMando(V, { G, PIN, curPlayers, waitingPlayers, scOf, avImg, fireEvent, endGame, JAMS, jamName, pick, MG, SND, toggleSnd, duelTargets, duelTroll, EN,
    setVol: v => { SND.vol = Math.max(0, Math.min(1, v)); LSset("vdmVol", SND.vol); } }) : null;

  /* ===================== Conexión con index.html ===================== */
  const ENGINES = Object.keys(GAMES).map(k => [k, GAMES[k].ico]);          // carpeta «Juegos»: solo juegos (Fase 4); la pizarra está en En vivo
  let tOffs = [];
  function teacherOn() {
    teacherOff();
    tOffs.push(B.on(TP("leagues"), v => { LEAGUES = v || {}; V.renderLive(); }));
    tOffs.push(B.on(TP("games"), v => { HIST = v || {}; V.renderLive(); }));
    tOffs.push(B.on(TP("stats"), v => { STATS = v || {}; }));
    tOffs.push(B.on(TP("prefs/last"), v => { LAST = v || {}; }));                 // 14D: últimos ajustes de cada juego
  }
  function teacherOff() { tOffs.forEach(u => { try { u(); } catch (e) {} }); tOffs = []; LEAGUES = {}; HIST = {}; STATS = {}; Object.keys(CARDS).forEach(k => delete CARDS[k]); Object.keys(SETQ).forEach(k => delete SETQ[k]); LAST = {}; }
  function onRoom(v) {
    const g = v && v.game;
    if (window.VID) VID.onRoom(v);                                 // 11D: los vídeos en directo los lleva js/video-live.js
    if (v && me() && !me().anon && v.owner === me().uid) {      // 10E: el plan gratuito de Firebase admite 100 conexiones a la vez; avisa al acercarse
      const np = Object.values(v.players || {}).filter(p => p && p.name && !p.rej).length;
      if (np >= 60 && !H.connWarn) { H.connWarn = 1; gtoast("⚠ " + t("connWarn", { n: np }), "bad"); } else if (np < 50) H.connWarn = 0;
    }
    if (g && g.gm === "video") return;
    if (window.SUG) SUG.sala(v);                                   // 16C: sugerencias de los alumnos, al terminar
    if (g && me() && !me().anon && v.owner === me().uid) {
      if ((g.mod === "league" || g.lg) && g.st !== "end") leagueVerify(g).catch(e => console.error(e));
      if (g.mod === "teams" && g.st !== "end" && g.teams) { const tm = g.tm || {}; if (curPlayers().some(p => !tm[p.uid] || !g.teams[tm[p.uid]])) shuffleTeams(false); }
    }
    if (H.mode === "game") scheduleHost();
  }
  /* alumno: cada cambio de la partida (desde el vestíbulo) */
  function studentGame(pin, g) {
    if (g && g.gm === "video" && window.VID) {                      // 11D: vídeo en directo
      if (g.st === "end" && VID._S.gid !== g.id) { const was = VID.stopStudent(); if (was) show("sLobby"); return false; }
      stopPlayer(); stopDuel(); return VID.student(pin, g);
    }
    if (window.VID && VID._S.gid) { const was = VID.stopStudent(); if (was && (!g || g.st === "lobby")) show("sLobby"); }
    const mine = g && ((PS && PS.gid === g.id) || (MS && MS.gid === g.id));
    if (g && g.st === "play" && !mine && me() && lateOut(g, me().uid)) { const was = pIn(); stopPlayer(); stopDuel(); if (was) show("sLobby"); return false; }   // 14D: espera a que lo dejen entrar
    if (!g || g.st === "lobby" || (g.st === "end" && !mine)) {          // quien llega cuando la partida ya ha terminado se queda en el vestíbulo
      const was = pIn(); stopPlayer(); stopDuel();
      if (was) show("sLobby");
      return false;
    }
    if (g.mod === "duel" || g.mod === "ko") { if (!MS || MS.gid !== g.id) startDuelPlayer(pin, g); else onDuelUpdate(g); }
    else { if (!PS || PS.gid !== g.id) startPlayer(pin, g); else onGameUpdate(g); }
    return true;
  }
  function stopAll() { const was = pIn() || (window.VID && VID.stopStudent()); stopPlayer(); stopDuel(); return was; }
  /* bloque del vestíbulo cuando hay una partida preparada */
  function lobbyExtra(g, pin, uid, meNode) {
    if (g && g.st === "play" && lateOut(g, uid)) return `<div class="lgame">⏳ <b>${esc(gTitle(g))}</b><br><span class="muted">${esc(t("jgLateWait"))}</span></div>`;
    if (!g || g.st !== "lobby") return "";
    if (g.gm === "video") return window.VID ? VID.lobbyHTML(g) : "";
    if (isAR(g)) AV(); LBG = g;                                       // Fase 19: se va bajando mientras espera
    let h = `<div class="lgame">🎮 <b>${esc(gTitle(g))}</b><br><span class="muted">${esc(g.rit !== "duel" ? ritName(g.rit) : duelInfoTxt(g))}</span></div>`;
    if (g.mod === "teams") { const tid = (g.tm || {})[uid]; if (tid && g.teams[tid]) { const i = g.teams[tid].i; h += `<div class="tbadge big" style="background:${TEAM_COL[i][0]}">${TEAM_COL[i][1]} ${esc(t("yourTeam", { team: teamName(i) }))}</div>`; } }
    if (g.mod === "boss") h += `<div style="font-size:60px">${esc(g.boss.emo)}</div><b>${esc(g.boss.name)}</b>`;
    if (g.lg) h += leagueIdHTML(g, uid, meNode); if (JG(g) || g.gm === "futbol") { JGS(g); h += `<div id="jgElige"></div>`; } if (g.gm === "tenis") h += `<div id="tnElige"></div>`;
    return h;
  }
  function bindLobby(root, g, pin, uid) { if (JG(g) || (g && (g.gm === "futbol" || g.gm === "tenis"))) jgElige(); if (g && g.lg && g.st === "lobby") bindLeagueId(root, g, pin, uid); }
  function openEngine(k) { unlockAudio(); V.navPush && V.navPush(); if (k === "board") return openBoard(); openSetup(k); }
  function openAct(id) { const n = V.lib()[id]; if (!n || !n.cfg) return; unlockAudio(); V.navPush && V.navPush(); openSetup(null, n.cfg, id); }
  function setupMode() { H.mode = "setup"; }
  const engineName = k => t("eng_" + k), engineDesc = k => t("engh_" + k);

  /* 11D · «▶ Jugar ya»: partida sin pasar por la configuración · 14D: con los últimos ajustes de Classic (o sus predeterminados) */
  async function quickPlay(bankIds) {
    const pd = window.PREFS && PREFS.def("game"), base = LAST.classic || (pd && (!pd.game || pd.game === "classic") ? pd : null) || gameDefaults("classic");
    await openSetup(null, Object.assign(clone(base), { banks: bankIds, title: "" }), null, {});
    try { const ok = await createGame(); if (ok === false) return; } catch (e) { console.error(e); toast(t("gameFail"), true); }
  }
  return {
    quickPlay,
    openSetup: (p, c, a, o) => { H.mode = "setup"; return openSetup(p, c, a, o); }, setupPop, openBoard, showHost: () => { H.mode = "game"; showHost(); },
    statCell, statKey, statsFromHw, realDiff, mode: () => H.mode, relang: () => { if (H.mode === "setup" && SU) { readSetupInputs(); renderSetup(); } else if (H.mode === "board" && $("bdBack") && $("sBoard").classList.contains("on") && !BD.qs.length) { if (BD._lee) BD._lee(); renderBoardSetup(); } }, dropCards: id => { delete CARDS[id]; delete SETQ[id]; },          // 14C: el set se ha editado → se vuelve a leer al jugar
    plays: name => Object.values(HIST || {}).filter(g => (g.banks || []).includes(name)).length,
    onRoom, studentGame, stopAll, lobbyExtra, bindLobby, renderLeagues, renderHistory, teacherOn, teacherOff,
    ENGINES, engineName, engineDesc, openEngine, openAct, unlockAudio, modName, gameName, gameOf, _ps: () => PS, _ms: () => MS, _chest: () => CHEST.map(x => x.slice()), _bd: () => BD, EN: g => EN(g || G()),
    _bdAt: k => { if (!BD) return; BD.i = k; BD.res = null; BD.rev = false; BD.st = {}; BD.applied = null; BD.spun = true; renderBoard(); },          // pruebas: ir a una pregunta de la Pizarra
    /* Fase 5C/5D: piezas que usan los deberes y el álbum (js/hw.js) */
    kit: { SND, arcade: () => V.jugador(), tuya, soloPista, renderQ, muestraResp, tieneExpl, misc: { tnPairStats }, isRight, setTC, formChipsHTML, verdictHTML, solutionHTML, givenOf, rText, parseGv, KIND, sfx, say, confetti, announce, gtoast, hydrateQ, qImg,
      setImgSrc: f => { IMGS.src = f; IMGS.pin = ""; }, setAudSrc: f => { IMGS.aud = f; }, vqStudentEnv, vqRestoreEnv, wheelPick, spinWheelP, multOf, ptsFree, newDopa, dopaFor, dopaPrep, dopaAfter, powOf, dopaPick, enHTML, cromoGain, showCromo, albKey,
      statsFromHw, RAR_ICO, POW_ICO, closeChest, buildContent, loadCards, GAMES, ficha: k => GMETA[k] || { d: 2, time: "5–15" }, dots, resumen: async (id, k) => { await loadSetQ(id); return window.MOTOR ? MOTOR.resumen(SETQ[id] || [], k) : { usa: 0, salta: {} }; }, gameName, qTypeName, stopAll: () => stopAll(),
      flGrid, flBoardCells, flPlacer, flCell, flPwIco }
  };
};
