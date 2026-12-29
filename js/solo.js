/* VD Manager · v0.45-b2 · ▶ Solo: el profesor prueba o juega un set él solo, como en Blooket (Alejandro, 26/12). A demanda (con los juegos nuevos).
   ⋯ del set → parrilla de juegos con su ficha → ▶ Jugar. Usa el juego de los deberes (HW.solo) con el set en memoria: sin enlace, sin sala, sin cuenta,
   y NO escribe nada (ni respuestas, ni monedas, ni cromos). 🎁 Pick a Box y los robos no están: hacen falta compañeros. 🏀 (v0.46-b2): contra 4 rivales de la máquina, como en clase (JUGADAS.solo).
   SOLO.abre(idDelSet) · on() · atras() (botón «Atrás» del navegador) · sale() */
window.SOLO = (function () {
  "use strict";
  /* window.VDC, no window.VDM: ese solo existe en el modo demo (fallo 59, v0.45-b2.1) */
  const V = window.VDC, { $, esc, t, toast, LSget, LSset } = V, K = () => GM.kit;
  const LISTA = ["classic", "ruleta", "gol", "basket", "futbol", "tenis", "atletismo", "flota", "invasion", "zombies", "mercado"];
  const COLOR = { classic: ["#D92D3A", "#7A1230"], ruleta: ["#7A3FD0", "#2C1463"], futbol: ["#1F9E55", "#0B3B2A"], basket: ["#F07A13", "#7C2D0A"], gol: ["#2BA84A", "#0A3D2B"], tenis: ["#C25B2F", "#5E2412"], atletismo: ["#D8452F", "#6A1A1A"], flota: ["#1B86C9", "#0B2C5E"], invasion: ["#4338CA", "#110C3A"], zombies: ["#4D7C2A", "#1B2B12"], mercado: ["#0F8F7E", "#0A3A3A"] };
  /* lo que se puede ajustar en cada juego: largo de la partida; el nivel de la máquina, en los que tienen rival */
  const LARGO = { classic: ["n", [10, 20, 40]], ruleta: ["n", [10, 20, 40]], futbol: ["to", [3, 5]], basket: ["min", [2, 4, 6]], gol: ["min", [2, 4, 6]], tenis: ["f", ["g1", "g3", "s1"]], flota: ["size", [6, 8, 10]] }, SERIE = { classic: 20, ruleta: 20, futbol: 5, basket: 4, gol: 4, tenis: "g1", flota: 8 };
  const sinRival = k => k === "classic" || k === "ruleta" || k === "mercado";
  let S = null;                                                             // {id, h, k (juego marcado), cfg, vis (dibujo), con (set preparado), fase: "elige"|"juega"|"fin", rq}
  const on = () => !!S, cfgDe = k => { const c = Object.assign({ lv: "med", largo: SERIE[k] }, (S.cfg[k] || {})); if (LARGO[k] && !LARGO[k][1].includes(c.largo)) c.largo = SERIE[k]; return c; };
  const quitaVis = () => { if (S && S.vis) { try { S.vis.fin(); } catch (e) {} S.vis = null; } };
  function cierra() { quitaVis(); SEQ.quita(); if (HW.hayPartida()) HW.stopPlay(); S = null; }
  function sale() { cierra(); V.backToDash(); }
  /* «Atrás» del navegador: de la partida a la parrilla; de la parrilla, al panel */
  function atras() { if (!S) return false; if (S.fase === "elige") { sale(); return true; } if (HW.hayPartida()) HW.stopPlay(); parrilla(); return true; }

  async function abre(id) {
    const h = (V.sets && V.sets()[id]) || null; if (!h) return; const g = LSget("vdmSolo", null) || {};
    V.navPush(); V.show("sHw"); $("hwTop").innerHTML = ""; $("hwBody").innerHTML = `<p class="muted center" style="margin-top:40px">${esc(t("loading"))}</p>`;
    try { await V.jugador(); } catch (e) { console.error(e); toast(t("arNoCarga"), true); return V.backToDash(); }
    ARC.sonido(K().SND); S = { id, h, k: LISTA.includes(g.k) ? g.k : "classic", cfg: g.cfg || {}, vis: null, con: {}, usa: {}, fase: "elige", rq: [] }; const P = S;
    for (const k of LISTA) { try { P.usa[k] = await K().resumen(id, k); } catch (e) { P.usa[k] = { usa: 0, salta: {} }; } } if (S !== P || !$("sHw").classList.contains("on")) return;
    if (!valen(P.k)) P.k = LISTA.find(valen) || "classic"; parrilla();
  }
  const valen = k => ((S.usa[k] || {}).usa || 0) > 0, nombre = () => S.h.titulo || S.h.name || (V.banks()[S.id] || {}).name || "";

  /* en el móvil la ficha está encima de la parrilla: al elegir un juego, se sube hasta ella */
  function parrilla() {
    S.fase = "elige"; quitaVis(); SEQ.quita(); $("hwTop").innerHTML = "";
    $("hwBody").innerHTML = `<div class="solo"><div class="solcab"><button class="btn small" id="soX">← ${esc(t("soVolver"))}</button><h1>▶ ${esc(t("soT"))}</h1><span class="solset">${esc(nombre())}</span></div>
      <div class="solcols"><div class="solgr" role="group" aria-label="${esc(t("soElige"))}">${LISTA.map(k => `<button class="solj" data-soj="${k}" aria-pressed="${S.k === k}"${valen(k) ? "" : " disabled"} style="--a:${COLOR[k][0]};--b:${COLOR[k][1]}"><span class="ico" aria-hidden="true">${K().GAMES[k].ico}</span><b>${esc(t("eng_" + k))}</b>${valen(k) ? "" : `<small>${esc(t("soNoVale"))}</small>`}</button>`).join("")}</div>
      <aside class="solfi" id="soFicha" aria-live="polite"></aside></div></div>`;
    $("soX").onclick = sale; $("hwBody").querySelectorAll("[data-soj]").forEach(b => { b.onclick = () => { S.k = b.dataset.soj; $("hwBody").querySelectorAll("[data-soj]").forEach(x => x.setAttribute("aria-pressed", x === b)); ficha(); if (matchMedia("(max-width:860px)").matches) $("soFicha").scrollIntoView({ block: "start", behavior: ARC.quieto() ? "auto" : "smooth" }); }; b.ondblclick = () => jugar(); });
    ficha(); window.scrollTo(0, 0);
  }
  /* la ficha del juego marcado: dibujo en marcha, de qué va, dificultad, tiempo, qué se practica, preguntas que valen, ajustes y ▶ Jugar */
  function ficha() {
    quitaVis(); const k = S.k, G = K().ficha(k), c = cfgDe(k), u = S.usa[k] || {}, L = LARGO[k], caja = $("soFicha"), eti = x => k === "tenis" ? t("tnf_" + x) : k === "flota" ? x + "×" + x : k === "classic" || k === "ruleta" ? t("soN", { n: x }) : String(x), dato = (l, v) => `<div><small>${esc(t(l))}</small><b>${v}</b></div>`;
    caja.style.setProperty("--a", COLOR[k][0]); caja.style.setProperty("--b", COLOR[k][1]);
    caja.innerHTML = `<div class="solvis" id="soVis"><span class="ico" aria-hidden="true">${K().GAMES[k].ico}</span></div><h2>${esc(t("eng_" + k))}</h2><p class="soltx">${esc(t("soD_" + k))}</p>
      <div class="soldat">${dato("gm_diff", `<span title="${G.d}/3">${K().dots(G.d)}</span>`)}${dato("gm_time", esc(G.time) + " min")}${dato("soPractica", esc(t("soP_" + k)))}${dato("soPreg", u.usa || 0)}</div>
      ${L ? `<div class="solaj"><span>${esc(t(k === "futbol" ? "arToF" : K().GAMES[k].jg ? "minutes" : k === "tenis" ? "tnFmt" : k === "flota" ? "flSize" : "soLargo"))}</span>${L[1].map(x => `<button class="tgl${String(c.largo) === String(x) ? " on" : ""}" aria-pressed="${String(c.largo) === String(x)}" data-sol="${x}">${esc(eti(x))}</button>`).join("")}</div>` : ""}
      ${sinRival(k) ? "" : `<div class="solaj"><span>🤖 ${esc(t("tnBot"))}</span>${["easy", "med", "hard"].map(x => `<button class="tgl${c.lv === x ? " on" : ""}" aria-pressed="${c.lv === x}" data-solv="${x}">${esc(t("diff_" + x))}</button>`).join("")}</div>`}
      ${K().GAMES[k].jg || k === "futbol" ? `<div id="soJg"></div>` : k === "tenis" ? `<div id="soTn"></div>` : ""}<button class="btn acc big" id="soGo"${valen(k) ? "" : " disabled"}>▶ ${esc(t("bpPlay"))}</button><p class="muted solno">${esc(t("soNada"))}</p><button class="btn small" id="soLink">🔗 ${esc(t("soLink"))}${S.h.ind ? " ✔" : ""}</button>`;
    const pon = q => { S.cfg[k] = Object.assign({}, S.cfg[k], q); guarda(); ficha(); };
    caja.querySelectorAll("[data-sol]").forEach(b => b.onclick = () => pon({ largo: k === "tenis" ? b.dataset.sol : +b.dataset.sol })); caja.querySelectorAll("[data-solv]").forEach(b => b.onclick = () => pon({ lv: b.dataset.solv }));
    $("soGo").onclick = () => jugar(); $("soLink").onclick = () => HW.indModal(S.id); dibuja(k);
  }
  const guarda = () => LSset("vdmSolo", { k: S.k, cfg: S.cfg });
  /* el juego, de muestra, quieto en su primera escena (los jugadores respiran y el público se mueve) */
  function dibuja(k) {
    const el = $("soVis"); if (!el || !window.ARJ) return; const e = document.createElement("div");
    if (k === "tenis") { V.tenis().then(() => { if (!S || S.fase !== "elige" || S.k !== k || !el.isConnected) return; e.className = "tnesc"; el.append(e); el.classList.add("con"); const M = S.vis = TNV.muestra(e); TNV.elige($("soTn"), "solo", "", () => M.pon()); }).catch(x => console.warn("solo", x)); el.classList.remove("con"); return; }      // v0.46
    if (K().GAMES[k].jg) { V.jugadas(k).then(() => { if (!S || S.fase !== "elige" || S.k !== k || !el.isConnected) return; e.className = "jgesc"; el.append(e); el.classList.add("con"); const M = S.vis = JUGADAS.muestra(k, e); JUGADAS.elige($("soJg"), k, "solo", "", () => M.pon()); }).catch(x => console.warn("solo", x)); el.classList.remove("con"); return; }
    try {
      if (ARJ.ICO[k] && k !== "mercado") { el.append(e); const pon = () => { const A = ARJ.sesion(k, { qs: [], ayudas: false }); A.monta(e); if (k === "invasion" || k === "zombies") A.siguiente(); S.vis = A; }; pon(); if (k === "futbol" && window.TANDA) TANDA.elige($("soJg"), "solo", "", () => { if (S && S.vis) S.vis.fin(); pon(); }); }
    } catch (x) { console.error(x); e.remove(); S.vis = null; } el.classList.toggle("con", !!S.vis);
  }

  /* el set, preparado para ese juego como en clase (con el motor común) y guardado mientras no se salga */
  async function contenido(k) {
    if (S.con[k]) return S.con[k]; const cats = { aguda: true, llana: true, esdrujula: true, especial: false }, ctx = QG.context(await HW.cardsOf([S.id]), cats), types = QG.ORDER.filter(ty => QG.usable(ty, ctx) && HW.MIX_K.includes((QG.TYPES[ty] || {}).k));
    const C = await K().buildContent({ game: K().GAMES[k].ar ? "free" : k, banks: [S.id], types, cats, n: 120 }); return S.con[k] = C.qs;
  }
  async function jugar(otra) {
    const P = S, k = P.k, c = cfgDe(k), b = $("soGo"); if (!valen(k)) return; if (b) b.disabled = true; guarda(); let qs = [];
    try { qs = await contenido(k); } catch (e) { console.error(e); } if (S !== P) return; if (!qs.length) { toast(t("indNone"), true); if (b) b.disabled = false; return; }
    quitaVis(); if (P.fase !== "juega") V.navPush(); P.fase = "juega"; P.t0 = Date.now(); if (!otra) P.rq = [];
    const hw = { title: nombre(), qs, game: k, goal: k === "classic" || k === "ruleta" ? Math.min(c.largo, Math.max(qs.length, 1)) : 1e9, speed: true, combo: true, tc: false, openAt: 0, dueAt: 1e15, tn: { f: c.largo, lv: c.lv }, fl: { size: c.largo, lv: c.lv }, ar: { lv: c.lv, fut: c.largo, min: c.largo } };
    await HW.solo(hw, { sale, hud, fin }, P.rq);
  }
  function hud(HP) {
    const r = HP.r, n = HP.hw.goal < 1e6 ? HP.hw.goal : 0; if (S) S.hp = HP;
    if (HP.ar && HP.ar.jg) {                                                      // 🏀: el marcador de clase, con salir y terminar
      JUGADAS.barra($("hwTop"), { tit: t("soJuegos"), sale: () => { HW.stopPlay(); parrilla(); }, der: `<button class="btn small" id="soFin" aria-label="${esc(t("soAcaba"))}" title="${esc(t("soAcaba"))}">🏁</button>`, alDer: d => { d.firstChild.onclick = () => fin({ corta: true, linea: HP.ar.linea(), extra: HP.ar.extra(), tras: HP.ar.podio }); } });
      return HP.ar.marca($("hwTop"));
    }
    $("hwTop").innerHTML = `<div id="hud" class="hwhud"><button class="btn small" id="hwExit">← ${esc(t("soJuegos"))}</button>${n ? `<div class="hwprog big"><div style="width:${Math.min(100, Math.round(100 * r.n / n))}%"></div><span>${Math.min(r.n, n)}/${n}</span></div>` : ""}<span class="solmar"><b class="y">✔ ${r.cor}</b> <b class="n">✘ ${r.wr}</b></span><span id="hwEn">${K().enHTML(HP.dp)}</span><button class="btn small" id="soFin">🏁 ${esc(t("soAcaba"))}</button></div>
      <div class="hwtitle">${K().GAMES[HP.gm].ico} ${esc(HP.hw.title)}${HP.ar ? `<b id="hwClk" class="arclk"></b>` : ""}</div>`;
    $("hwExit").onclick = () => { HW.stopPlay(); parrilla(); }; $("soFin").onclick = () => fin({ corta: true });
  }
  /* el final: resultado, aciertos, otra vez / otro juego / salir y el repaso (primero, lo que ha fallado) */
  function fin(res) {
    const HP = S && S.hp; if (!HP) return; const L = HP.log.slice(), n = L.length, ok = L.filter(x => x.ok).length, p = n ? Math.round(100 * ok / n) : 0, seg = Math.round((Date.now() - S.t0) / 1000), k = HP.gm; S.rq = HP.rq.slice(-80); HW.stopPlay(); S.fase = "fin"; $("hwTop").innerHTML = "";
    const tit = res.gana === true ? "🏆 " + t("youWon") : res.gana === false ? "👏 " + t("arCasi") : p >= 80 ? "🎉 " + t("soBien") : "🏁 " + t("soHecho"); if (res.gana === true || (res.gana == null && !res.corta && p >= 80)) { K().confetti(); K().sfx("win"); }
    const F = L.filter(x => !x.ok).sort((a, b) => !!a.pi - !!b.pi), B = L.filter(x => x.ok), P = S;
    /* primero el resultado y luego tu %. ⚽ 🏀 y la tanda, con js/sec-jugadas.js (se vuelve atrás); los demás, con js/secuencia.js */
    const jq = window.SECJ && (K().GAMES[k].jg || k === "futbol"), cab = `${jq && k === "futbol" && res.gana != null ? `<div class="tndfin"></div>` : ""}<h1>${esc(tit)}</h1>${res.linea ? `<p class="arres"><b>${esc(res.linea)}</b></p>` : ""}${res.extra || ""}`;
    const H = `<div class="card solfin">
      <div class="solpct"><div class="solani" style="--p:${p}"><b>${p} %</b></div><div><p>${esc(t("soAciertos", { ok, n }))}</p><p class="muted">⏱ ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")} · ${K().GAMES[k].ico} ${esc(t("eng_" + k))}</p></div></div>
      <div class="row c"><button class="btn acc big" id="soOtra">↻ ${esc(t("soOtra"))}</button><button class="btn" id="soCambia">🎮 ${esc(t("soCambia"))}</button><button class="btn" id="soSale">✕ ${esc(t("soSale"))}</button></div><p class="muted solno">${esc(t("soNada"))}</p></div>
      ${n ? `<div class="card solrep"><h2>${esc(t("soRepaso"))}${F.length ? "" : " 👏"}</h2>${[...F, ...B].map(x => `<div class="arow ${x.ok ? "y" : x.pi ? "p" : "n"}"><b>${x.ok ? "✔" : x.pi ? "💡" : "✘"} ${esc(x.q.lbl || "")}</b><div class="muted">${esc(t("youPut"))}: <b>${esc(x.gt || "—")}</b>${x.ok ? "" : ` · ${esc(t("rightIs"))}: <b>${esc(K().rText(x.q))}</b>`} · ${(x.ms / 1000).toFixed(1)} s</div>${x.ok ? "" : `<details><summary>${esc(t("seeWhy"))}</summary><div class="mq">${K().solutionHTML(x.q)}</div></details>`}</div>`).join("")}</div>` : ""}`;
    const monta = () => { K().hydrateQ($("hwBody")); $("soOtra").onclick = () => { $("soOtra").disabled = true; S.fase = "juega"; jugar(true); }; $("soCambia").onclick = parrilla; $("soSale").onclick = sale; window.scrollTo(0, 0); try { ($("hwBody").querySelector("[data-jq]") || $("soOtra")).focus({ preventScroll: true }); } catch (e) {} };
    if (jq) { $("hwBody").innerHTML = `<div class="solo"></div>`; SECJ.pasos($("hwBody").firstChild, [`<div class="card solfin">${cab}</div>`, H], { tit2: t("jqMios") }); const f = $("hwBody").querySelector(".tndfin"); if (f) TANDA.final(f, SECJ.ASP.mio("solo"), res.gana); if (res.tras) res.tras(); return monta(); }
    SEQ.previo($("hwBody"), { tit, sub: res.linea ? esc(res.linea) : "", html: (res.html || "") + (res.extra || ""), monta: res.monta }).then(() => { if (S === P && S.fase === "fin") { $("hwBody").innerHTML = `<div class="solo">${H}</div>`; monta(); } });
  }
  const relang = () => { if (S && S.fase === "elige" && $("sHw").classList.contains("on")) parrilla(); };
  return { abre, on, atras, sale, relang, LISTA, _s: () => S };
})();
