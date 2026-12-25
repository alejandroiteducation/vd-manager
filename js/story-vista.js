/* VD Manager · 🗺 Historia (18A): lo que comparten la app del alumno (js/story-student.js) y la ▶ Vista previa del profesor (js/story.js): mapa → etapas → camino, y poner en marcha un paso.
   Aquí no se lee ni se guarda nada. VDStoryVista(V) → {etName, etLista, visibles, icoPaso, nomPaso, mapa, etapas, camino, jugar}.
     mapa(W, {abierto(w), pct(w), extra(w)})     botones [data-sw]
     etapas(w, {P, M, libre})                    botones [data-ss] (libre = vista previa: todo abierto)
     camino(w, i, {P, M, libre, av})             botones [data-sn] con el id del paso; lo que va fuera del camino, debajo
     jugar({w, e, n, c (cfg), hearts, vidas, getImg, sal0, hecha, memo, done(r), retry(p), onTry, onSalida, onVida, cards, chest, video, game}) */
window.VDStoryVista = function (V) {
  "use strict";
  const { esc, t, toast } = V, C = window.VDStoryCore, vals = C.vals;
  const etName = (w, e) => e.name || (C.BASE_ET.includes(e.id) ? t(e.id === "final" ? "syS_final" : "stS_" + e.id) : t("syEtN", { n: vals(w && w.et).findIndex(x => x.id === e.id) + 1 || "" }).trim());
  const visibles = w => vals(w.et).filter(e => e.nodes.length);                                  // las etapas sin pasos no se enseñan (ni bloquean)
  const icoPaso = n => n.k === "boss" ? (n.mode === "flota" ? "🚢" : n.mode === "tenis" ? "🎾" : "👹") : (C.KINDS[n.k] || {}).ico || "⭐";
  const nomPaso = n => n.name || (n.k === "test" ? "P" + n.lv : n.k === "boss" ? n.jefe || t("stTrampas") : t("syK_" + n.k));
  const pos = (i, n) => ({ x: [8, 52, 20, 64, 30, 72, 10, 54][i % 8], y: 4 + i * (86 / Math.max(1, n)) });
  function mapa(W, o) {
    return `<div class="stmap" style="height:${Math.max(420, W.length * 92 + 80)}px">${W.map((w, i) => { const p = pos(i, W.length), ab = o.abierto(w), pc = ab ? o.pct(w) : 0;
      return `<button class="stisle${ab ? "" : " locked"}" data-sw="${w.id}" style="--c:${w.col};--x:${p.x}%;--y:${p.y}%"><span class="sti">${ab ? esc(w.ico) : "🔒"}</span><b>${esc(w.name)}</b><i style="--p:${pc}%"></i>${ab ? `<small>${pc} %${o.extra ? o.extra(w) : ""}</small>` : `<small>${esc(t("ssLockedW"))}</small>`}</button>`; }).join("") || `<p style="padding:40px;color:#fff">${esc(t("syNoWorlds"))}</p>`}
      ${W.length > 1 ? `<svg class="stpath" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${W.map((x, i) => { const p = pos(i, W.length); return (p.x + 8) + "," + (p.y + 5); }).join(" ")}" /></svg>` : ""}</div>`;
  }
  /* pantalla de las etapas de un mundo */
  function etapas(w, o) {
    const L = visibles(w), P = o.P || {}, M = o.M || {}, ab = e => o.libre || C.etAbierta(w, w.id, w.et.indexOf(e), P, M), ya = e => C.terminada(w.id, e, P, M), now = L.find(e => ab(e) && !ya(e));
    return `<div class="ssets">${L.map((e, i) => { const a = ab(e), d = ya(e), x = C.avance(w.id, C.etIds({ et: [e] }), P, M);
      return `<button class="sset${d ? " done" : ""}${a ? "" : " lk"}${e === now ? " now" : ""}" data-ss="${esc(e.id)}" style="--c:${w.col}"><span class="ssetn">${i + 1}</span><span class="sseti">${a ? esc(e.ico) : "🔒"}</span>
        <span class="ssett"><b>${esc(etName(w, e))}</b><small>${a ? (x.tot ? `${x.d}/${x.tot}` : esc(t("ssExtra"))) : esc(t(w.lib && e.fin ? "ssLockedF" : bloqTeo(w, e, P) ? "ssLockedT" : "ssLockedS"))}</small><i class="ssetb"><u style="width:${x.pct}%"></u></i></span>${d ? `<span class="ssetd">✔</span>` : ""}</button>`; }).join("") || `<p class="muted c">${esc(t("syNoNodes"))}</p>`}</div>`;
  }
  const bloqTeo = (w, e, P) => { const T = (w.et[0].nodes || [])[0]; return e !== w.et[0] && T && T.k === "teo" && T.bl === "mundo" && !C.opcional(T) && !C.hecho(P, T.id) && (w.lib || w.et.indexOf(e) === 1); };
  /* camino de una etapa */
  function camino(w, i, o) {
    const e = w.et[i], P = o.P || {}, M = o.M || {}, ab = n => o.libre || C.pasoAbierto(w, w.id, i, n, P, M), cam = e.nodes.filter(n => !n.fuera), fue = e.nodes.filter(n => n.fuera), hecho = n => C.hecho(P, n.id);
    const now = o.libre ? cam[0] : cam.find(n => ab(n) && !hecho(n) && !C.opcional(n)) || cam.find(n => ab(n) && !hecho(n));
    const uno = (n, k) => { const a = ab(n), d = hecho(n), st = (P[n.id] || {}).s || 0;
      return `<div class="stnode ${n === now ? "now " : ""}${d ? "done " : ""}${a ? "" : "lock "}${n.k === "boss" ? "boss" : n.k === "chest" ? "chest" : "lesson"}"${k >= 0 ? ` style="--o:${Math.round(Math.sin(k * 1.1) * 90)}px"` : ""}><button data-sn="${esc(n.id)}" ${a ? "" : "disabled"} aria-label="${esc(nomPaso(n))}">${a ? icoPaso(n) : "🔒"}</button>${n === now ? `<span class="stme">${o.av || "🧑‍🎓"}</span>` : ""}
        <small>${esc(nomPaso(n))}${d && n.k !== "chest" ? ` <span class="ssst">${"★".repeat(st)}</span>` : ""}${!n.fuera && C.opcional(n) ? ` <span class="ssopt">${esc(t("ssOpt"))}</span>` : ""}${n.fuera && !a && n.tras ? ` <span class="ssopt">${esc(t("ssAtBase", { n: nomPaso(e.nodes.find(x => x.id === n.tras) || n) }))}</span>` : ""}</small></div>`; };
    const cerr = !o.libre && !C.etAbierta(w, w.id, i, P, M);
    return `${cerr ? `<p class="c muted ssmsg">🔒 ${esc(t(w.lib && e.fin ? "ssLockedF" : bloqTeo(w, e, P) ? "ssLockedT" : "ssLockedS"))}</p>` : ""}<div class="stroad" style="--c:${w.col}">${cam.map(uno).join("") || (fue.length ? "" : `<p class="muted c">${esc(t("syNoNodes"))}</p>`)}</div>
      ${fue.length ? `<div class="ssfuera" style="--c:${w.col}"><h3>🎈 ${esc(t("ssFuera"))}</h3><div class="ssfl">${fue.map(n => uno(n, -1)).join("")}</div></div>` : ""}`;
  }
  /* ---------- poner en marcha un paso ---------- */
  function jugar(o) {
    const { w, e, n, c } = o, base = { title: nomPaso(n), tildeFrom: c.tildeFrom, langB: c.langB, pool: C.allItems(w), getImg: o.getImg, stars: c.stars, hearts: o.hearts || 0, textos: C.textosDe(e, n), regla: C.reglaDeQ(w, n), onEnd: o.done, onRetry: o.retry };
    const copia = L => JSON.parse(JSON.stringify(vals(L)));
    if (n.k === "lesson" || n.k === "read" || n.k === "listen")
      return VDLesson.play(Object.assign(base, { items: copia(n.items), kind: n.k, text: n.text, audio: n.k === "listen" ? { text: n.text, lang: n.lang || "es", yt: n.yt, a: n.a, b: n.b } : null }));
    if (n.k === "teo") return VDLesson.teo(Object.assign(base, { n: JSON.parse(JSON.stringify(n)), hecha: !!o.hecha, sal0: o.sal0 || 0, memo: o.memo, vidas: !!o.vidas, onTry: o.onTry, onSalida: o.onSalida, onVida: o.onVida }));
    if (n.k === "test") return VDLesson.play(Object.assign(base, { title: "🏁 " + base.title, items: copia(C.testItems(w, n.lv, n.n, n)), kind: "test", requeue: false }));
    if (n.k === "boss") {
      if (n.mode === "test") return VDLesson.play(Object.assign(base, { title: "👹 " + base.title, items: copia(C.bossItems(w, n)), kind: "boss", requeue: false, pass: n.pass }));
      return VDLesson.boss(Object.assign(base, { title: n.name || t("syBoss_" + n.mode), mode: n.mode, lvl: n.lvl, items: copia(C.bossItems(w, n, n.mode === "tenis" ? C.JEFE.tope - C.JEFE.n : C.JEFE.n)), name: n.jefe || t("stTrampas") })); }
    if (n.k === "game") return juego(o, base);
    return o[n.k === "cards" ? "cards" : n.k === "chest" ? "chest" : "video"](n, o.done, base);
  }
  async function juego(o, base) {
    if (!window.EX) return; const n = o.n, items = vals(n.items).length ? vals(n.items) : C.gameWords(o.w, (o.e || {}).id); if (items.length < 3) return toast(t("syGameFew"), true);
    const imgs = {}; for (const it of items) if (it.img && !imgs[it.img]) { const s = await o.getImg(it.img); if (s) imgs[it.img] = s; }
    const scr = document.getElementById("sEx");
    EX.tryPlay({ name: n.name || t("exT_" + n.tpl), tpl: n.tpl, style: "pizarra", lang: "es", items: items.map(x => ({ a: x.a, b: x.b || x.a, img: x.img || "" })), groups: [], text: "", extra: [], diag: { img: "", pins: [] }, opts: {}, imgs }, false,
      r => { const tot = r.tot || (r.ok || 0) + (r.bad || 0), pct = tot ? Math.round(100 * (r.ok || 0) / tot) : 0; o.done({ out: "done", pct, ok: r.ok || 0, bad: r.bad || 0, tot, ms: r.ms || 0, d: [] }); }, { cont: true, boton: VDLesson.botonJuego(base, scr) });
    const quita = () => scr && scr.querySelectorAll(".slpanel.con").forEach(p => p.remove()), mira = setInterval(() => { if (!scr || !scr.classList.contains("on")) { clearInterval(mira); quita(); } }, 300);
  }
  /* vídeo con sus paradas: d = {name, vid, imgs} */
  function verVideo(n, d, base, done) {
    if (!d || !window.VID || !VID.runTask) return toast(t("syNoVideo"), true);
    const ov = document.createElement("div"); ov.className = "slwrap"; ov.innerHTML = `<div class="slbox"><div class="sltop"><button class="slx" id="svX">✕</button><b>🎬 ${esc(n.name || d.name || "")}</b><span class="sp"></span>${VDLesson.botonTx(base)}</div><div class="slmain" id="svBox"></div></div>`;
    document.body.append(ov); document.body.classList.add("slopen"); VDLesson.ponCon(ov, base); let run = null, fin = false;
    const close = r => { if (fin) return; fin = true; try { run && run.pl && run.pl.pause && run.pl.pause(); } catch (x) {} ov.remove(); if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen"); done(r); };
    ov.querySelector("#svX").onclick = () => close({ out: "quit" });
    run = VID.runTask(ov.querySelector("#svBox"), d, { onEnd: r => { const tot = (r.ok || 0) + (r.bad || 0), pct = tot ? Math.round(100 * (r.ok || 0) / tot) : 100; setTimeout(() => close({ out: "done", pct, ok: r.ok || 0, bad: r.bad || 0, tot, ms: r.ms || 0, d: [] }), 1500); } });
  }
  return { etName, visibles, icoPaso, nomPaso, mapa, etapas, camino, jugar, verVideo };
};
