/* VD Manager · Fase 19 · «Mi jugador»: país, arquetipo o jugador propio, cuatro destrezas, ropa y tienda. Uno solo para todos los juegos.
   Con cuenta de alumno se guarda en su perfil común, el mismo de la Historia (sin reglas nuevas):
     stp/{sid}/me/jg   {q: arquetipo | "yo", b: [9 puntos repartidos], x: [puntos comprados], pais, piel, pelo, pc, cab, cam, pan, zap, ext, c1, c2, n}
     stp/{sid}/me/inv  j_{capa}_{pieza}: true · me/coins = las monedas de siempre · me/jm = {wk, n}: lo ganado jugando esta semana (tope TOPE)
   Sin cuenta: país, arquetipo y ropa de serie, en este navegador (vdmJug). El avatar de siempre no cambia ni tiene destrezas.
   JUG.carga(sid) · yo() → aspecto + d · abre() · premia(n) → lo que se ha sumado de verdad · monedas() */
window.JUG = (function () {
  "use strict";
  const V = () => window.VDC || {}, B = () => V().B, t = (k, v) => V().t(k, v), esc = s => V().esc(s), toast = (m, b) => V().toast(m, b);
  const ARQ = { canonero: [4, 2, 1, 2], velocista: [2, 4, 2, 1], estratega: [1, 2, 4, 2], muro: [2, 1, 2, 4], equilibrado: [3, 2, 2, 2], audaz: [4, 1, 3, 1] };
  /* fallo 72: el precio depende de cuántos puntos se han comprado ya, no del nivel: 3 a 50, 4 a 80 y 4 a 120 (950 en total, se repartan como se repartan) */
  const precio = j => { const n = j.x.reduce((a, b) => a + b, 0); return n < 3 ? 50 : n < 7 ? 80 : 120; }, TOPE = 40, PUNTOS = 9, ICO = ["⚔️", "⏱", "💡", "🛡"], CAPAS = ["cab", "cam", "pan", "zap", "ext"];
  const PAISES = ["es", "ee", "fr", "de", "it", "gb", "us", "br", "ar", "mx", "co", "jp", "kr", "ma", "jm", "ke", "gq", "cl", "cu", "pe", "pt", "fi", "lv", "lt", "se", "no", "dk", "pl", "ua", "ru", "ca", "au", "cn", "in", "eg", "il", "za", "paz"];
  const S = { sid: "", me: {}, off: null, jg: null };
  const LS = { get: () => { try { return JSON.parse(localStorage.getItem("vdmJug") || "null"); } catch (e) { return null; } }, set: x => { try { localStorage.setItem("vdmJug", JSON.stringify(x)); } catch (e) {} } };
  const arr = (a, d) => { const L = Array.isArray(a) ? a : a ? Object.values(a) : d; return [0, 1, 2, 3].map(i => +L[i] || 0); };
  const norma = j => { j = Object.assign({}, ARC.BASE, { q: "equilibrado", b: [3, 2, 2, 2], x: [0, 0, 0, 0], ext: "nada" }, j || {}); j.b = arr(j.b, [3, 2, 2, 2]); j.x = arr(j.x, [0, 0, 0, 0]); return j; };
  const total = j => [0, 1, 2, 3].map(i => Math.min(5, Math.max(1, j.b[i] + j.x[i]))), d = j => j.q === "yo" ? total(j) : (ARQ[j.q] || ARQ.equilibrado).slice();
  const mio = () => S.jg || (S.jg = norma(LS.get())), monedas = () => (S.me && S.me.coins) || 0;
  const tengo = (capa, k) => { const it = (ARC.ROPA[capa] || []).find(x => x[0] === k); return !!it && (it[1] === 0 || !!((S.me || {}).inv || {})[`j_${capa}_${k}`]); };
  async function carga(sid) {
    if (!sid) { S.sid = ""; S.me = {}; S.jg = norma(LS.get()); return S.jg; } if (S.sid === sid && S.jg) return S.jg;
    try { S.me = await B().get(`stp/${sid}/me`) || {}; S.sid = sid; S.jg = norma(S.me.jg); if (S.off) S.off(); S.off = B().on(`stp/${sid}/me`, v => { S.me = v || {}; if (!UI.ov) S.jg = norma(S.me.jg); else pinta(); }); } catch (e) { console.warn("jugador", e); S.sid = ""; S.jg = norma(LS.get()); }
    return S.jg;
  }
  /* lo que se lleva a un partido: aspecto y destrezas */
  const yo = () => { const j = mio(); return { pais: j.pais, piel: j.piel, pelo: j.pelo, pc: j.pc, cab: j.cab, cam: j.cam, pan: j.pan, zap: j.zap, ext: j.ext, c1: j.c1, c2: j.c2, n: j.n, d: d(j) }; };
  async function guarda(up) { const j = S.jg = norma(Object.assign({}, mio(), up)); if (!S.sid) return LS.set(j); try { await B().update(`stp/${S.sid}/me`, { jg: j }); } catch (e) { console.error(e); toast(t("saveError"), true); } }
  async function paga(precio, up) { if (monedas() < precio) { toast(t("ssNoCoins"), true); return false; } try { const c = monedas() - precio; await B().update(`stp/${S.sid}/me`, Object.assign({ coins: c }, up)); S.me = Object.assign({}, S.me, { coins: c }); ARC.son("caja"); return true; } catch (e) { console.error(e); toast(t("saveError"), true); return false; } }
  const semana = () => { const R = window.VDRewards; return R && R.weekKey ? R.weekKey(B().now ? B().now() : Date.now()) : "w"; };
  async function premia(n) { if (!S.sid || !(n > 0)) return 0; const wk = semana(), jm = S.me.jm && S.me.jm.wk === wk ? S.me.jm : { wk, n: 0 }, q = Math.max(0, Math.min(n, TOPE - (jm.n || 0))); if (!q) return 0; const c = monedas() + q; try { await B().update(`stp/${S.sid}/me`, { coins: c, jm: { wk, n: (jm.n || 0) + q } }); S.me = Object.assign({}, S.me, { coins: c, jm: { wk, n: (jm.n || 0) + q } }); return q; } catch (e) { console.warn(e); return 0; } }
  const bandera = p => `avatars/f-${PAISES.includes(p) ? p : "es"}.webp`, banImg = (p, c) => `<img class="arban ${c || ""}" src="${bandera(p)}" alt="">`; window.V_FLAG = bandera;
  const nomPais = p => t("arPais_" + p);

  /* ---------- la ventana ---------- */
  const UI = { ov: null, tab: "jug", capa: "cab", pide: null, foco: null };
  const puntos = (n, max) => `<span class="ardots" aria-label="${n} / 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? "on" : ""}${max && i > max ? " x" : ""}"></i>`).join("")}</span>`;
  const barras = L => `<span class="arbars">${L.map((n, i) => `<span title="${esc(t("arD" + i))}">${ICO[i]}${puntos(n)}</span>`).join("")}</span>`;
  function abre(o) {
    if (UI.ov) return; UI.foco = document.activeElement; UI.tab = (o && o.tab) || "jug"; UI.pide = null; const ov = UI.ov = document.createElement("div"); ov.className = "arjug"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", t("arMio")); document.body.append(ov); document.body.classList.add("arabierto");
    ov.addEventListener("click", clic); ov.addEventListener("change", e => { if (e.target.id === "arNum") guarda({ n: Math.max(0, Math.min(99, parseInt(e.target.value, 10) || 0)) }).then(pinta); }); UI.tecla = e => { if (e.key === "Escape") { e.stopPropagation(); cierra(); } }; document.addEventListener("keydown", UI.tecla, true); UI.al = o && o.alCerrar; pinta(); const b = ov.querySelector("[data-arx]"); if (b) b.focus();
  }
  function cierra() { if (!UI.ov) return; UI.ov.remove(); UI.ov = null; document.body.classList.remove("arabierto"); document.removeEventListener("keydown", UI.tecla, true); if (UI.foco && UI.foco.isConnected) UI.foco.focus(); if (UI.al) UI.al(); }
  function pinta() {
    const ov = UI.ov; if (!ov) return; const j = mio(), D = d(j), con = !!S.sid, sc = ov.querySelector(".arcu") ? ov.querySelector(".arcu").scrollTop : 0;
    const T = [["jug", "🏃", "arTJug"], ["ent", "💪", "arTEnt"], ["ropa", "👕", "arTRopa"]];
    ov.innerHTML = `<div class="arcab"><button class="btn" data-arx>${esc(t("back"))}</button><h2>${esc(t("arMio"))}</h2>${con ? `<span class="arcoin" title="${esc(t("arCoinsH"))}">🪙 ${monedas()}</span>` : ""}</div>
      <div class="arcos"><div class="arpre"><canvas id="arPre"></canvas><div class="arid">${banImg(j.pais, "g")}<b>${esc(j.q === "yo" ? t("arMio") : t("arQ_" + j.q))}</b>${barras(D)}</div></div>
      <div class="arder"><div class="artabs" role="tablist">${T.map(([k, i, l]) => `<button role="tab" aria-selected="${UI.tab === k}" class="${UI.tab === k ? "on" : ""}" data-art="${k}"><span aria-hidden="true">${i}</span> ${esc(t(l))}</button>`).join("")}</div>
      <div class="arcu">${con ? "" : `<p class="arsin">🔒 ${esc(t("arSinCuenta"))}</p>`}${UI.tab === "jug" ? tJug(j) : UI.tab === "ent" ? tEnt(j, con) : tRopa(j, con)}</div></div></div>`;
    ov.querySelector(".arcu").scrollTop = sc; ARC.retrato(ov.querySelector("#arPre"), j); ov.querySelectorAll("canvas[data-arz]").forEach(c => { const [capa, k] = c.dataset.arz.split("|"); if (capa === "q") ARC.retrato(c, Object.assign({}, j)); else ARC.retrato(c, Object.assign({}, j, { [capa]: k }), { zoom: capa }); });
  }
  const tJug = j => `<h3>1. ${esc(t("arPais"))}</h3><p class="muted">${esc(t("arPaisH"))}</p><div class="arflags">${PAISES.map(p => `<button class="${j.pais === p ? "on" : ""}" data-arp="${p}" aria-pressed="${j.pais === p}">${banImg(p)}<span>${esc(nomPais(p))}</span></button>`).join("")}</div>
      <h3>2. ${esc(t("arElige"))}</h3><div class="arqs">${Object.keys(ARQ).map(q => `<button class="${j.q === q ? "on" : ""}" data-arq="${q}" aria-pressed="${j.q === q}"><b>${esc(t("arQ_" + q))}</b><small>${esc(t("arQH_" + q))}</small>${barras(ARQ[q])}</button>`).join("")}<button class="mio${j.q === "yo" ? " on" : ""}" data-arq="yo" aria-pressed="${j.q === "yo"}"${S.sid ? "" : " disabled"}><b>⭐ ${esc(t("arMio"))}</b><small>${esc(t("arMioH"))}</small>${barras(total(j))}</button></div>`;
  function tEnt(j, con) {
    const T = total(j), libres = PUNTOS - j.b.reduce((a, b) => a + b, 0);
    return `<h3>${esc(t("arReparte"))}</h3><p class="muted">${esc(t(libres ? "arLibres" : "arReparteH", { n: libres }))}</p>${ICO.map((ic, i) => { const pr = precio(j), ya = T[i] >= 5, pide = UI.pide === "x" + i;
      return `<div class="arsk"><div class="arskt"><b>${ic} ${esc(t("arD" + i))}</b><small>${esc(t("arDH" + i))}</small></div><div class="arskb"><button class="btn small" data-arb="${i},-1" aria-label="${esc(t("arMenos", { d: t("arD" + i) }))}"${con && j.b[i] > 1 ? "" : " disabled"}>−</button>${puntos(T[i])}<button class="btn small" data-arb="${i},1" aria-label="${esc(t("arMas", { d: t("arD" + i) }))}"${con && libres > 0 && !ya ? "" : " disabled"}>+</button></div>
        <button class="btn${pide ? " acc" : ""} arcompra" data-arc="${i}"${con && !ya ? "" : " disabled"}>${ya ? "✔ " + esc(t("arTope")) : pide ? esc(t("arSeguro", { n: pr })) : `+1 · 🪙 ${pr}`}</button></div>`; }).join("")}<p class="muted">${esc(t("arGanas", { n: TOPE }))}</p>`;
  }
  function tRopa(j, con) {
    const sw = (campo, L, v) => `<div class="arsw" role="group" aria-label="${esc(t("arC_" + campo))}"><span>${esc(t("arC_" + campo))}</span>${L.map((c, i) => `<button data-arw="${campo},${i}" class="${v === i ? "on" : ""}" aria-pressed="${v === i}" aria-label="${i + 1}" style="background:${c}"></button>`).join("")}</div>`;
    return `<div class="arcapas">${CAPAS.map(c => `<button class="${UI.capa === c ? "on" : ""}" data-ark="${c}" aria-pressed="${UI.capa === c}">${esc(t("arCapa_" + c))}</button>`).join("")}</div>
      <div class="arropa">${ARC.ROPA[UI.capa].map(([k, pr]) => { const ten = tengo(UI.capa, k), on = (j[UI.capa] || "nada") === k, id = UI.capa + "|" + k, pide = UI.pide === id; return `<button class="${on ? "on" : ""}${ten ? "" : " no"}" data-arr="${id}" aria-pressed="${on}"${ten || con ? "" : " disabled"}>${UI.capa === "ext" ? `<span class="arext">${{ nada: "—", loro: "🦜", tostadora: "🍞", patitos: "🦆", vacas: "🐄", sandias: "🍉" }[k]}</span>` : `<canvas data-arz="${id}"></canvas>`}<b>${esc(t("arR_" + k))}</b><small>${on ? "✔ " + esc(t("arPuesto")) : ten ? esc(t("arPonte")) : pide ? esc(t("arSeguro", { n: pr })) : "🪙 " + pr}</small></button>`; }).join("")}</div>
      ${UI.capa === "ext" ? `<p class="muted">${esc(t("arExtH"))}</p>` : ""}${sw("c1", ARC.COL, j.c1)}${sw("c2", ARC.COL, j.c2)}${sw("piel", ARC.PIEL.slice(0, 6), j.piel)}${sw("pelo", ARC.PELO, j.pelo)}
      <div class="arsw"><span>${esc(t("arC_pc"))}</span>${[0, 1, 2, 3].map(i => `<button class="tx${j.pc === i ? " on" : ""}" data-arw="pc,${i}" aria-pressed="${j.pc === i}">${esc(t("arPc" + i))}</button>`).join("")}</div><div class="arsw"><label for="arNum">${esc(t("arC_n"))}</label><input class="field num" id="arNum" type="number" min="0" max="99" value="${j.n}"></div>`;
  }
  async function clic(e) {
    const b = e.target.closest("button"); if (!b || b.disabled) return; const x = b.dataset, j = mio(), rep = up => { UI.pide = null; const f = Object.keys(x)[0], v = x[f]; return guarda(up).then(() => { pinta(); const n = UI.ov && [...UI.ov.querySelectorAll("button")].find(q => q.dataset[f] === v); if (n) n.focus({ preventScroll: true }); }); };
    if ("arx" in x) return cierra(); if (x.art) { UI.tab = x.art; UI.pide = null; return pinta(); } if (x.arp) return rep({ pais: x.arp }); if (x.arq) return rep({ q: x.arq }); if (x.ark) { UI.capa = x.ark; UI.pide = null; return pinta(); }
    if (x.arb) { const [i, k] = x.arb.split(",").map(Number), b2 = j.b.slice(); b2[i] += k; if (b2[i] < 1 || b2[i] + j.x[i] > 5 || b2.reduce((a, c) => a + c, 0) > PUNTOS) return; return rep({ b: b2, q: "yo" }); }
    if (x.arw) { const [c, i] = x.arw.split(","); return rep({ [c]: +i }); }
    if (x.arc) { const i = +x.arc, T = total(j), pr = precio(j); if (monedas() < pr) return toast(t("arFaltan", { n: pr - monedas() }), true); if (UI.pide !== "x" + i) { UI.pide = "x" + i; return pinta(); } const x2 = j.x.slice(); x2[i]++; const nj = norma(Object.assign({}, j, { x: x2, q: "yo" })); b.disabled = true; if (await paga(pr, { jg: nj })) { S.jg = nj; ARC.son("sube"); toast(t("arSubida", { d: t("arD" + i), n: T[i] + 1 })); } UI.pide = null; return pinta(); }
    if (x.arr) { const [c, k] = x.arr.split("|"), pr = ARC.ROPA[c].find(q => q[0] === k)[1]; if (tengo(c, k)) return rep({ [c]: k }); if (monedas() < pr) return toast(t("arFaltan", { n: pr - monedas() }), true); if (UI.pide !== x.arr) { UI.pide = x.arr; return pinta(); } const nj = norma(Object.assign({}, j, { [c]: k })); b.disabled = true; if (await paga(pr, { jg: nj, [`inv/j_${c}_${k}`]: true })) { S.jg = nj; S.me = Object.assign({}, S.me, { inv: Object.assign({}, S.me.inv, { [`j_${c}_${k}`]: true }) }); } UI.pide = null; return pinta(); }
  }
  /* piel y pelo, al lado de «chica o chico» (sala, antes de los deberes y ▶ Solo). Es el mismo jugador de «Mi jugador». Quien no lo había tocado llevaba uno al azar: al elegir, se queda con ese y cambia lo elegido */
  function tonos(caja, uid, tras) {
    const nv = !(S.me && S.me.jg) && !LS.get(), r = nv ? ARC.rival(uid) : mio(), d = document.createElement("div"), L = { piel: ARC.PIEL.slice(0, 6), pelo: ARC.PELO }; d.className = "jtono";
    d.innerHTML = ["piel", "pelo"].map(k => `<div role="group" aria-label="${esc(t("arC_" + k))}"><span>${esc(t("arC_" + k))}</span>${L[k].map((c, i) => `<button type="button" data-jt="${k},${i}" class="${+r[k] === i ? "on" : ""}" aria-pressed="${+r[k] === i}" aria-label="${esc(t("arC_" + k))} ${i + 1}" style="background:${c}"></button>`).join("")}</div>`).join("");
    d.querySelectorAll("[data-jt]").forEach(b => { b.onclick = async () => { const [k, i] = b.dataset.jt.split(","); await guarda(Object.assign(nv ? { piel: r.piel, pelo: r.pelo, c1: r.c1, c2: r.c2, n: r.n } : {}, { [k]: +i })); if (tras) tras(b.dataset.jt); }; }); caja.append(d);
  }
  return { ARQ, precio, TOPE, PAISES, ICO, carga, yo, mio, d, total, abre, cierra, premia, monedas, nuevo: () => !(S.me && S.me.jg) && !LS.get(), tonos, bandera, banImg, nomPais, relang: () => pinta(), suelta: () => { if (S.off) try { S.off(); } catch (e) {} S.off = null; S.sid = ""; S.me = {}; S.jg = null; }, _: S };
})();
