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
  const icoPaso = n => n.k === "boss" ? (n.mode === "flota" ? "🚢" : n.mode === "tenis" ? "🎾" : { futbol: "⚽", basket: "🏀", atletismo: "🏃", invasion: "🛸", zombies: "🧟" }[n.mode] || "👹") : (C.KINDS[n.k] || {}).ico || "⭐";
  const nomPaso = n => n.name || (n.k === "test" ? "P" + n.lv : n.k === "boss" ? n.jefe || t("stTrampas") : t("syK_" + n.k));
  const PASO = 132, pos = (i, n) => ({ x: [8, 52, 20, 58, 30, 60, 10, 54][i % 8], y: 100 * (18 + i * PASO) / (n * PASO + 60) });      // fallo 49: cada burbuja con su sitio, sin pisarse ni salirse
  /* ---------- v0.44-b6 (18C): con escenario. Solo cambia el dibujo; los botones son los mismos ([data-sw], [data-ss], [data-sn]) ---------- */
  const E = window.ESC || { vale: () => false }, enE = k => !!k && E.vale(k), M0 = (a, b) => a + "%", quien = k => k === "piratas" ? t("escCap") : t("stTrampas");
  /* un sitio por mundo; W entero, para que no cambien al abrir unos u otros */
  function mapaE(W, o) {
    const k = o.esc, S = E.L[k].sitios, A = E.asigna(k, W), con = W.filter(w => A[w.id]), sin = W.filter(w => !A[w.id]), now = o.libre ? null : W.filter(o.abierto).find(w => o.pct(w) < 100) || W.filter(o.abierto).pop();
    const P = con.map(w => S[A[w.id]]), boton = (w, i, s) => { const ab = o.abierto(w), pc = ab ? o.pct(w) : 0, X = s ? (s[3] || s[1]) / 15.36 : 0, Y = s ? (s[4] || s[2]) / 10.24 : 0;
      return `<button class="eci${ab ? "" : " cer"}${w === now ? " now" : ""}${ab && pc >= 100 ? " hec" : ""}${i % 2 ? " dcha" : ""}" data-sw="${w.id}" style="--x:${X.toFixed(1)}%;--y:${Y.toFixed(1)}%"><span class="ecm">${E.img(E.mon(k, A[w.id]), w.ico, "", "")}${w === now && o.av ? `<span class="stme">${o.av}</span>` : ""}${ab ? pc >= 100 ? `<i class="esel ok">✓</i>` : "" : `<i class="esel">🔒</i>`}</span><b>${esc(w.name)}</b><small>${ab ? `<span class="ecb"><u style="width:${pc}%"></u></span>${pc} %${o.extra ? o.extra(w) : ""}` : esc(t("ssLockedW"))}</small></button>`; };
    return `<div class="esmap claro e-${k}${E.L[k].islas ? " islas" : ""}"><div class="esmapa">${E.img(`esc/${k}/mapa.webp`, "", "esmapi", "")}<svg viewBox="0 0 1536 1024" aria-hidden="true">${P.length > 1 ? `<polyline class="esrut" points="${P.map(s => s[1] + "," + s[2]).join(" ")}"/>` : ""}${P.map(s => `${s[3] ? `<line class="eslin" x1="${s[1]}" y1="${s[2]}" x2="${s[3]}" y2="${s[4]}"/>` : ""}<circle class="espun" cx="${s[1]}" cy="${s[2]}" r="13"/>`).join("")}</svg></div>
      <div class="eciu">${W.map((w, i) => A[w.id] ? boton(w, i, S[A[w.id]]) : "").join("") || `<p class="c">${esc(t("syNoWorlds"))}</p>`}</div>${sin.length ? `<div class="ecmas">${sin.map((w, i) => boton(w, i, null)).join("")}</div>` : ""}</div>`;
  }
  /* cabecera de un sitio: fondo, monumento y guía. pose = neutra | anima | saluda. La guía abre las frases si las hay */
  const cabE = (k, w, sit, o, tit) => `${tit ? `<h3 class="escht">${tit}</h3>` : ""}${E.img(E.mon(k, sit), w.ico, "esmon", "")}${w.fr && o.fr !== false ? `<button class="esgui" data-esfr aria-label="${esc(t("escOir"))}">${E.img(E.guia(k, o.pose || "neutra"), "🐦", "", "")}<i>💬</i></button>` : `<span class="esgui">${E.img(E.guia(k, o.pose || "neutra"), "🐦", "", "")}</span>`}`;
  const etapasE = (w, o) => `<div class="escab claro e-${o.esc}">${E.fondo(o.esc)}${cabE(o.esc, w, o.sit, o, "")}</div>${etapas(w, Object.assign({}, o, { esc: "" }))}`;
  /* el camino: en el móvil, de arriba abajo; en el ordenador, en filas de cinco que van y vuelven */
  const MX = [30, 60.5, 70, 39.5], FIL = 5, curva = L => { let d = `M${L[0].x} ${L[0].y}`; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], m = (a.y + b.y) / 2; d += a.y === b.y ? ` L${b.x} ${b.y}` : a.x === b.x ? ` C${a.x + (a.x > 50 ? 9 : -9)} ${a.y} ${b.x + (a.x > 50 ? 9 : -9)} ${b.y} ${b.x} ${b.y}` : ` C${a.x} ${m} ${b.x} ${m} ${b.x} ${b.y}`; } return d; };
  function caminoE(w, i, o) {
    const e = w.et[i], P = o.P || {}, M = o.M || {}, k = o.esc, ab = n => o.libre || C.pasoAbierto(w, w.id, i, n, P, M), hecho = n => C.hecho(P, n.id), cam = e.nodes.filter(n => !n.fuera), fue = e.nodes.filter(n => n.fuera);
    const now = o.libre ? cam[0] : cam.find(n => ab(n) && !hecho(n) && !C.opcional(n)) || cam.find(n => ab(n) && !hecho(n)), fila = Math.min(FIL, cam.length), xs = j => Math.round((j + 0.5) / fila * 1000) / 10;
    const jef = j => cam.slice(0, j + 1).filter(n => n.k === "boss").length * 34, pm = cam.map((n, j) => ({ x: MX[j % 4], y: 52 + j * 112 + jef(j) })), pd = cam.map((n, j) => { const r = Math.floor(j / FIL), c = j % FIL; return { x: xs(r % 2 ? fila - 1 - c : c), y: 66 + r * 178 }; }), hm = cam.length * 112 + jef(cam.length) + 10, hd = Math.ceil(cam.length / FIL) * 178;
    const uno = (n, j) => { const a = ab(n), d = hecho(n), st = (P[n.id] || {}).s || 0, nom = nomPaso(n), jf = n.k === "boss" && !n.nombre && !n.name && !n.jefe && k === "piratas" ? t("escCap") : nom;
      return `<div class="esn stn${n === now ? " now" : ""}${d ? " done" : ""}${a ? "" : " lock"}${n.k === "boss" ? " boss" : ""}${j >= 0 ? (pm[j].x < 50 ? " izq" : " der") : ""}"${j >= 0 ? ` style="--mx:${pm[j].x}%;--my:${pm[j].y}px;--dx:${pd[j].x}%;--dy:${pd[j].y}px"` : ""}><button data-sn="${esc(n.id)}" ${a ? "" : "disabled"} aria-label="${esc(jf)}">${E.img(E.obj(k, n), icoPaso(n), "", "")}${d ? `<i class="esel ok">✓</i>` : a ? "" : `<i class="esel">🔒</i>`}</button>${n === now ? `<span class="stme">${o.av || "🧑‍🎓"}</span>` : ""}
        <small>${esc(jf)}${d && n.k !== "chest" ? ` <span class="ssst">${"★".repeat(st)}</span>` : ""}${!n.fuera && C.opcional(n) ? ` <span class="ssopt">${esc(t("ssOpt"))}</span>` : ""}${n.fuera && !a && n.tras ? ` <span class="ssopt">${esc(t("ssAtBase", { n: nomPaso(e.nodes.find(x => x.id === n.tras) || n) }))}</span>` : ""}</small></div>`; };
    const cerr = !o.libre && !C.etAbierta(w, w.id, i, P, M), nq = now ? C.vals(now.items).filter(C.vale).length : 0;
    return `<div class="escam claro e-${k}">${E.fondo(k)}<div class="escie">${cabE(k, w, o.sit, o, `${esc(e.ico)} ${esc(etName(w, e))}${o.fin ? " ✔" : ""}`)}</div>${cerr ? `<p class="c ssmsg esav">🔒 ${esc(t(w.lib && e.fin ? "ssLockedF" : bloqTeo(w, e, P) ? "ssLockedT" : "ssLockedS"))}</p>` : ""}
      ${cam.length ? `<div class="esvia" style="--hm:${hm}px;--hd:${hd}px">${cam.length > 1 ? `<svg class="esvm" viewBox="0 0 100 ${hm}" preserveAspectRatio="none" aria-hidden="true"><path d="${curva(pm)}"/></svg><svg class="esvd" viewBox="0 0 100 ${hd}" preserveAspectRatio="none" aria-hidden="true"><path d="${curva(pd)}"/></svg>` : ""}${cam.map(uno).join("")}</div>` : fue.length ? "" : `<p class="c">${esc(t("syNoNodes"))}</p>`}
      ${fue.length ? `<div class="esfue"><h3>${esc(t("ssFuera"))}</h3><div class="ssfl">${fue.map(n => uno(n, -1)).join("")}</div></div>` : ""}
      ${now ? `<div class="esir"><span><b>${esc(nomPaso(now))}</b><small>${esc(t("syK_" + now.k))}${nq && now.k !== "teo" ? " · " + esc(t("s14NQ", { n: nq })) : ""}</small></span><button class="btn acc" data-esgo="${esc(now.id)}">${esc(t("slStart"))}</button></div>` : ""}</div>`;
  }
  /* al pintar un camino con escenario: el botón «Empezar» y la pantalla, en la base actual (solo al entrar) */
  function listoE(caja, entra) {
    const g = caja.querySelector("[data-esgo]"); if (g) g.onclick = () => { const b = [...caja.querySelectorAll("[data-sn]")].find(x => x.dataset.sn === g.dataset.esgo); if (b) b.click(); };
    if (entra) { const n = caja.querySelector(".esvia .esn.now"); if (n && n.offsetTop > 420) n.scrollIntoView({ block: "center" }); }
  }
  /* 💬 frases de historia: en español, con botón para el estonio. k = escenario ("" = sin dibujo) */
  function frase(o) {
    const f = o.f || {}, p = document.createElement("div"), antes = document.activeElement; let l = "es"; if (!f.es && !f.et) return o.fin && o.fin(); if (!f.es) l = "et";
    p.className = "slpanel esfra claro"; const cierra = () => { p.remove(); document.removeEventListener("keydown", k, true); try { antes && antes.isConnected && antes.focus({ preventScroll: true }); } catch (x) {} if (o.fin) o.fin(); }, k = ev => { if (ev.key === "Escape" || ev.key === "Enter") { if (ev.key === "Enter" && document.activeElement && document.activeElement.dataset.fl) return; ev.preventDefault(); ev.stopPropagation(); cierra(); } }; document.addEventListener("keydown", k, true);
    const pinta = () => { p.innerHTML = `<div class="esfbox" role="dialog" aria-modal="true" aria-label="${esc(o.tit || "")}">${enE(o.k) ? E.img(E.guia(o.k, o.pose || "saluda"), "🐦", "esfgui", "") : ""}<div class="esfb"><p lang="${l}">${esc(f[l])}</p>${l === "et" && !o.rev ? `<small>🤖 ${esc(t("teoAuto"))}</small>` : ""}<div class="row">${f.es && f.et ? `<button class="btn" data-fl="1">${l === "es" ? "Eesti" : "Español"}</button>` : ""}<span class="sp"></span><button class="btn acc" data-fx>${esc(t("slContinue"))}</button></div></div></div>`;
      p.querySelector("[data-fx]").onclick = cierra; const b = p.querySelector("[data-fl]"); if (b) b.onclick = () => { l = l === "es" ? "et" : "es"; pinta(); p.querySelector("[data-fl]").focus(); }; };
    p.addEventListener("pointerdown", ev => { if (ev.target === p) cierra(); }); (o.en || document.body).append(p); pinta(); p.querySelector("[data-fx]").focus({ preventScroll: true });
  }
  /* lo que necesitan los finales con escenario (js/finales.js) */
  const finE = (k, w, sit) => !enE(k) ? {} : { guia: p => E.guia(k, p), reloj: () => E.obj(k, { obj: "repaso" }), esc: { k, w, mon: E.mon(k, sit), jefe: p => E.jefe(k, p), quien: quien(k), limo: E.obj(k, { obj: "final" }) } };
  /* 🏁 ciudad superada, encima de todo. o = {k, w, sit, r (resultado), gana, dice, rev, sig: {n, mon, ab}, ir()} */
  function ciudad(o) {
    const F = window.FINAL; if (!F || !enE(o.k)) return o.fin && o.fin(); F.setT(t); const ov = document.createElement("div"); ov.className = "slwrap esfin"; document.body.append(ov); document.body.classList.add("slopen"); const antes = document.activeElement;
    ov.innerHTML = F.ciudad({ k: o.k, fondo: E.fondo(o.k), nom: o.w.name, mon: E.mon(o.k, o.sit), ico: o.w.ico, limo: E.obj(o.k, { obj: "final" }), vuela: E.guia(o.k, "vuela"), celebra: E.guia(o.k, "celebra"), stars: o.r.stars || 0, pct: o.r.pct, tot: o.r.tot, gana: o.gana, dice: o.dice, rev: o.rev, sig: o.sig, auto: t("teoAuto") });
    const cierra = ir => { ov.remove(); if (!document.querySelector(".slwrap")) document.body.classList.remove("slopen"); if (o.fin) o.fin(ir); }; F.monta(ov); try { if (window.GM && GM.kit && GM.kit.sfx) GM.kit.sfx("win"); } catch (x) {}
    ov.querySelector("#slNext").onclick = () => cierra(!!(o.sig && o.sig.ab)); const x = ov.querySelector("#slX"); if (x) x.onclick = () => cierra(false); const f = ov.querySelector("[data-fl]"); if (f) f.onclick = () => { const q = ov.querySelector(".cidi p"), et = f.dataset.fl === "et"; q.textContent = et ? o.dice.et : o.dice.es; q.lang = et ? "et" : "es"; f.dataset.fl = et ? "es" : "et"; f.textContent = et ? "ES" : "ET"; const a = ov.querySelector(".cidi small"); if (a) a.hidden = !et; }; ov.querySelector("#slNext").focus({ preventScroll: true });
  }
  function mapa(W, o) {
    if (enE(o.esc)) return mapaE(W, o);
    return `<div class="stmap" style="height:${Math.max(420, W.length * PASO + 60)}px">${W.map((w, i) => { const p = pos(i, W.length), ab = o.abierto(w), pc = ab ? o.pct(w) : 0;
      return `<button class="stisle${ab ? "" : " locked"}" data-sw="${w.id}" style="--c:${w.col};--x:${p.x}%;--y:${p.y}%"><span class="sti">${ab ? esc(w.ico) : "🔒"}</span><b title="${esc(w.name)}">${esc(w.name)}</b><i style="--p:${pc}%"></i>${ab ? `<small>${pc} %${o.extra ? o.extra(w) : ""}</small>` : `<small>${esc(t("ssLockedW"))}</small>`}</button>`; }).join("") || `<p style="padding:40px;color:var(--ink)">${esc(t("syNoWorlds"))}</p>`}
      ${W.length > 1 ? `<svg class="stpath" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${W.map((x, i) => { const p = pos(i, W.length); return (p.x + 8) + "," + (p.y + 5); }).join(" ")}" /></svg>` : ""}</div>`;
  }
  /* pantalla de las etapas de un mundo */
  function etapas(w, o) {
    if (enE(o.esc)) return etapasE(w, o);
    const L = visibles(w), P = o.P || {}, M = o.M || {}, ab = e => o.libre || C.etAbierta(w, w.id, w.et.indexOf(e), P, M), ya = e => C.terminada(w.id, e, P, M), now = L.find(e => ab(e) && !ya(e));
    return `<div class="ssets">${L.map((e, i) => { const a = ab(e), d = ya(e), x = C.avance(w.id, C.etIds({ et: [e] }), P, M);
      return `<button class="sset${d ? " done" : ""}${a ? "" : " lk"}${e === now ? " now" : ""}" data-ss="${esc(e.id)}" style="--c:${w.col}"><span class="ssetn">${i + 1}</span><span class="sseti">${a ? esc(e.ico) : "🔒"}</span>
        <span class="ssett"><b>${esc(etName(w, e))}</b><small>${a ? (x.tot ? `${x.d}/${x.tot}` : esc(t("ssExtra"))) : esc(t(w.lib && e.fin ? "ssLockedF" : bloqTeo(w, e, P) ? "ssLockedT" : "ssLockedS"))}</small><i class="ssetb"><u style="width:${x.pct}%"></u></i></span>${d ? `<span class="ssetd">✔</span>` : ""}</button>`; }).join("") || `<p class="muted c">${esc(t("syNoNodes"))}</p>`}</div>`;
  }
  const bloqTeo = (w, e, P) => { const T = (w.et[0].nodes || [])[0]; return e !== w.et[0] && T && T.k === "teo" && T.bl === "mundo" && !C.opcional(T) && !C.hecho(P, T.id) && (w.lib || w.et.indexOf(e) === 1); };
  /* camino de una etapa */
  function camino(w, i, o) {
    if (enE(o.esc)) return caminoE(w, i, o);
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
    const { w, e, n, c } = o, base = { title: nomPaso(n), tildeFrom: c.tildeFrom, langB: c.langB, pool: C.allItems(w), getImg: o.getImg, stars: c.stars, hearts: o.hearts || 0, fin: o.fin || null, textos: C.textosDe(e, n), regla: C.reglaDeQ(w, n), onEnd: o.done, onRetry: o.retry };
    const copia = L => JSON.parse(JSON.stringify(vals(L)));
    if (n.k === "lesson" || n.k === "read" || n.k === "listen")
      return VDLesson.play(Object.assign(base, { items: copia(n.items), kind: n.k, text: n.text, audio: n.k === "listen" ? { text: n.text, lang: n.lang || "es", yt: n.yt, a: n.a, b: n.b } : null }));
    if (n.k === "teo") return VDLesson.teo(Object.assign(base, { n: JSON.parse(JSON.stringify(n)), hecha: !!o.hecha, sal0: o.sal0 || 0, memo: o.memo, vidas: !!o.vidas, onTry: o.onTry, onSalida: o.onSalida, onVida: o.onVida }));
    if (n.k === "test") return VDLesson.play(Object.assign(base, { title: "🏁 " + base.title, items: copia(C.testItems(w, n.lv, n.n, n)), kind: "test", requeue: false }));
    if (n.k === "boss") {
      if (n.mode === "test") return VDLesson.play(Object.assign(base, { title: "👹 " + base.title, items: copia(C.bossItems(w, n)), kind: "boss", requeue: false, pass: n.pass, jefe: n.jefe || "" }));
      return VDLesson.boss(Object.assign(base, {  title: n.name || t((["flota", "tenis"].includes(n.mode) ? "syBoss_" : "eng_") + n.mode), mode: n.mode, lvl: n.lvl, items: copia(C.bossItems(w, n, ["tenis", "atletismo", "invasion", "zombies", "basket"].includes(n.mode) ? C.JEFE.tope - C.JEFE.n : C.JEFE.n)), name: n.jefe || (o.fin && o.fin.esc ? o.fin.esc.quien : t("stTrampas")) })); }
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
  return { enE, finE, ciudad, frase, listoE, etName, visibles, icoPaso, nomPaso, mapa, etapas, camino, jugar, verVideo };
};
