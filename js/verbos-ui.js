/* VD Manager · Verbos: las pantallas del profesor (qué crear, panel, tabla, Ver en clase, set con las preguntas). Lo de contestar y mostrar está en js/verbos.js. La parte sin pantalla funciona también en node.
   v0.44-b6.1: aparte, con sus textos (i18n/s44vb.js); solo se cargan en la cuenta del profesor (js/vlib.js, vbu), así los alumnos no lo bajan. */
((root) => {
  "use strict";
  const A = root.VERBOS || require("./verbos.js"), { JUNTAS, NOM, TODAS, orden, casilla, filasDe, colsDe, personas, forma, pastilla, html } = A;
  /* orden al rellenar: el de la lista; las personas nuevas, detrás de la que les toca */
  const conOrden = (hay, quiere) => { const L = hay.filter(p => quiere.includes(p)); TODAS.filter(p => quiere.includes(p) && !L.includes(p)).forEach(p => { const a = L.filter(q => orden(q) < orden(p)).sort((x, y) => orden(y) - orden(x))[0]; L.splice(a ? L.indexOf(a) + 1 : 0, 0, p); }); return L; };
  /* listas de la v0.44-b6: «él/ella» → él y ella, con lo que tuviera escrito cada fila (haz(fila, persona, esLaPrimera)). Si estaban en el orden de entonces, pasan al de ahora; si las había movido él, se quedan */
  function separa(F, ex, haz) {
    if (!F.some(x => JUNTAS[ex(x).p])) return F; const G = colsDe(F.map(ex)).map(c => c.neg + "|" + c.num), g = x => G.indexOf((ex(x).neg ? 1 : 0) + "|" + (ex(x).num || 1)), P = filasDe(F.map(ex)), era = P.every((p, i) => !i || P[i - 1] < p);
    const N = F.flatMap(x => { const J = JUNTAS[ex(x).p]; return J ? J.map((p, i) => haz(x, p, i === 0)) : [x]; }); return era ? N.sort((a, b) => g(a) - g(b) || orden(ex(a).p) - orden(ex(b).p)) : N;
  }
  /* ---------- preguntas que salen solas ---------- */
  function preguntas(L, quiere, inf) {                                              // L = [{a, v, neg, p, num}] · quiere = {quien, forma, une, neg}
    const out = [], K = x => x.neg + "|" + (x.num || 1), G = {}; L.filter(x => x.a && x.v).forEach(x => (G[K(x)] = G[K(x)] || []).push(x)); const mcd = (a, b) => b ? mcd(b, a % b) : a, rot = (A, i) => { const paso = [3, 5, 7, 1].find(k => mcd(A.length, k) === 1); return A.map((_, j) => A[(i + j * paso + 1) % A.length]); };
    const pista = inf ? { pista: inf } : {};
    Object.values(G).forEach(g => {
      if (quiere.quien) g.forEach((x, i) => { const mal = [...new Set(rot(g, i).filter(y => y.v !== x.v).map(y => y.a))].slice(0, 3); if (mal.length) out.push({ tipo: "elegir", texto: "___ " + x.v, correcta: [x.a], incorrectas: mal }); });
      if (quiere.forma) g.forEach(x => out.push(Object.assign({ tipo: "hueco", texto: x.a + " [" + x.v + "]" }, pista)));
      if (quiere.une) { const u = [...new Set(g.map(x => x.v))].map(v => { const c = g.filter(x => x.v === v); return c.find(x => x.p !== 4 && x.p !== 8) || c[0]; }); for (let i = 0; i < u.length; i += 6) { let s = u.slice(i, i + 6); if (s.length < 3) s = u.slice(-3); if (s.length >= 3) out.push({ tipo: "relaciona", texto: "", pares: s.map(x => ({ a: x.a, b: x.v })) }); } }
    });
    if (quiere.neg) L.filter(x => x.a && x.v && !x.neg).forEach(x => out.push({ tipo: "escribe", texto: "Dilo en negativo: " + x.a + " " + x.v, texto_et: "Ütle eitavalt: " + x.a + " " + x.v, texto_en: "Say it in the negative: " + x.a + " " + x.v, texto_ru: "Скажи с отрицанием: " + x.a + " " + x.v, correcta: [x.a + " no " + x.v, "no " + x.v] }));
    return out;
  }
  Object.assign(A, { conOrden, separa, preguntas }); if (typeof module !== "undefined" && module.exports) module.exports = A;

  /* ======================= pantallas ======================= */
  if (typeof document === "undefined") return;
  A.ui = function (V) {
    const { t, openModal, toast } = V, e = s => V.esc(s);
    const seg = (id, l, v, O) => `<div class="vbc"><span id="vbL${id}">${e(t(l))}</span><div class="vista vbseg" role="group" aria-labelledby="vbL${id}">${O.map(([k, n]) => `<button type="button" data-vb="${id}:${k}" aria-pressed="${String(v) === String(k)}">${e(n)}</button>`).join("")}</div></div>`;
    /* ¿Qué vas a crear? */
    const elegir = () => openModal(`<h2>${e(t("vbQue"))}</h2><div class="vbtipos">${[["n", pastilla("a", "la") + " manzana", "õun", "vbK_n"], ["v", pastilla("p", "yo") + " soy", "mina olen", "vbK_v"], ["o", "¡Buenos días!", "Tere hommikust!", "vbK_o"]].map(([k, a, b, l], i) =>
      `<button type="button" class="vbtipo" data-vk0="${k}"${i ? "" : " autofocus"}><span class="vbej"><b>${a}</b><small>${e(b)}</small></span><span class="vbn"><b>${e(t(l))}</b><small>${e(t(l + "h"))}</small></span></button>`).join("")}</div><div class="mbtns"><button class="btn" data-close>${e(t("cancel"))}</button></div>`,
      { wide: true, onOpen: (m, done) => m.querySelectorAll("[data-vk0]").forEach(b => b.onclick = () => done(b.dataset.vk0)) });
    /* verbo, tiempo y formas */
    const panel = vb => `<div class="vbc vbinf"><label for="vbInf">${e(t("vbVerbo"))}</label><span><input class="field" id="vbInf" value="${e(vb.inf)}" maxlength="30" autocomplete="off" autocapitalize="none" spellcheck="false" lang="es"><button type="button" class="btn" id="vbOk">${e(t("vbRellena"))}</button></span></div>
      ${seg("tipo", "vbComo", vb.tipo, [["n", t("vbT_n")], ["s", t("vbT_s")], ["g", t("vbT_g")]])}<div class="vbc"><span>${e(t("vbTiempo"))}</span><b class="vbpres">${e(t("vbPres"))}</b></div>
      ${vb.tipo === "g" ? seg("num", "vbCosas", vb.num || 1, [[1, t("vbN1")], [2, t("vbN2")], [3, t("vbF_2")]]) : ""}${seg("f", "vbFormas", vb.f, [["2", t("vbF_2")], ["s", t("vbF_s")], ["n", t("vbF_n")]])}${seg("reg", "vbReg", vb.reg, [["es", t("vbR_es")], ["am", t("vbR_am")]])}
      <div class="vbc vbpers"><span id="vbLper">${e(t("vbPers"))}</span><div role="group" aria-labelledby="vbLper">${(E => personas(vb.reg).map(p => `<button type="button" data-vb="per:${p}" aria-pressed="${E.includes(p)}">${e(NOM[p])}</button>`).join(""))(personas(vb.reg, vb.per))}</div></div>`;
    /* tabla: una fila por persona y, por cada forma, español + idioma */
    function tabla(vb, rows, es, ot, nomOt, idOt) {
      const X = rows.map(r => r.ex || {}), C = colsDe(X), P = filasDe(X), f = (p, c) => rows.find(r => (r.ex || {}).p === p && !!(r.ex || {}).neg === !!c.neg && ((r.ex || {}).num || 1) === c.num);
      const cab = c => t(c.neg ? "vbF_n" : "vbF_s") + (vb.tipo === "g" && C.some(x => x.num !== C[0].num) ? " · " + t(c.num === 2 ? "vbN2" : "vbN1") : "");
      const inp = (r, col, l) => r ? `<input data-vbr="${e(r.id)}" data-vbc="${e(col)}" value="${e(r.v[col] || "")}" aria-label="${e(((r.a || {})[es] || "") + " · " + l)}" lang="${col === es ? "es" : e(idOt || "")}" autocomplete="off" spellcheck="false">` : "";
      return `<div class="twrap"><table class="vbtab"><thead><tr><th scope="col">${e(t("vbPron"))}</th>${C.map(c => `<th scope="col">${e(cab(c))}</th>${ot ? `<th scope="col">${e(nomOt)}</th>` : ""}`).join("")}</tr></thead><tbody>${P.map(p => { const r0 = rows.find(r => (r.ex || {}).p === p); return `<tr><th scope="row">${pastilla("p", (r0.a || {})[es] || "")}</th>${C.map(c => { const r = f(p, c); return `<td>${inp(r, es, cab(c))}</td>${ot ? `<td>${inp(r, ot, nomOt)}</td>` : ""}`; }).join("")}</tr>`; }).join("")}</tbody></table></div>`;
    }
    const lado = (vb, rows, es, ot) => { const x = rows.find(r => (r.v || {})[es]) || { a: {}, v: {} }, s = rows.find(r => (r.ex || {}).p === 5) || x, d = rows.find(r => (r.ex || {}).p === 2) || x, w = (r, c) => (r.v || {})[c] || "", neg = rows.some(r => !(r.ex || {}).neg);
      return `<section class="vbtarj"><h3>${e(t("vbTarj"))}</h3><div><p>${html(((x.a || {})[es] || "") + " " + w(x, es))}</p><small>${e(w(x, ot))}</small></div></section><section><h3>${e(t("vbSolas"))}</h3><ul class="vbsol"><li><b>${e(t("vbQ_quien"))}</b><span>___ ${e(w(s, es))} → ${e((s.a || {})[es] || "")}</span></li><li><b>${e(t("vbQ_forma"))}</b><span>${e((d.a || {})[es] || "")} ___ → ${e(w(d, es))}</span></li><li><b>${e(t("vbQ_une"))}</b><span>${e(t("vbQ_uneH"))}</span></li>${neg ? `<li><b>${e(t("vbQ_neg"))}</b><span>${e(((x.a || {})[es] || "") + " " + w(x, es))} → no ${e(w(x, es))}</span></li>` : ""}</ul></section>`; };
    /* ▶ Ver en clase: la tabla a pantalla entera; cada casilla se destapa con un toque */
    function clase(titulo, sub, vb, F, idOt) {
      const C = colsDe(F), P = filasDe(F), hayTr = F.some(x => x.tr); let modo = "0", trad = false, aviso = "", ab = new Set();
      const d = document.createElement("div"), antes = document.activeElement; d.className = "vbclase"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", titulo);
      const cel = (k, tx, h, tap, tr) => { const ve = !tap || ab.has(k); return `<button type="button" data-cel="${k}" class="${ve ? "" : "tapa"}${tr ? " contr" : ""}" aria-label="${(ve ? e(tx) : e(t("vbDest"))) + (tr ? " · " + e(tr) : "")}"${tap ? "" : " data-fija"}>${tr ? `<span>${ve ? h : "?"}</span><small${idOt ? ` lang="${e(idOt)}"` : ""}>${e(tr)}</small>` : ve ? h : "?"}</button>`; };
      const pinta = () => { const foco = document.activeElement && d.contains(document.activeElement) ? document.activeElement.dataset.cel || document.activeElement.dataset.vbm || ("vbt" in document.activeElement.dataset ? "+" : null) : null;
        d.innerHTML = `<header><h1>${e(titulo)} <small>${e(sub)}</small></h1><div class="vista" role="group" aria-label="${e(t("vbTapa"))}">${[["0", "vbVer"], ["f", "vbTapF"], ["p", "vbTapP"]].map(([k, l]) => `<button type="button" data-vbm="${k}" aria-pressed="${modo === k}"><span>${e(t(l))}</span></button>`).join("")}</div><button type="button" class="vbtr" data-vbt aria-pressed="${trad}">${e(t("vbTrad"))}</button><button type="button" class="xbtn" data-vbx aria-label="${e(t("close"))}">✕</button>${aviso ? `<p class="vbav" role="status">${e(aviso)}</p>` : ""}</header>
          <div class="vbgrid${P.length > 9 ? " muchas" : ""}" style="--c:${C.length};--r:${P.length}"><span class="vbh">${e(t("vbQ_quien"))}</span>${C.map(c => `<span class="vbh">${c.neg ? "no " : ""}${e(vb.tipo === "g" ? forma(vb, 1, 0, c.num).v.replace(/^me /, "") : vb.inf)}</span>`).join("")}${P.map(p => { const x0 = F.find(x => x.p === p); return cel("p" + p, x0.a, pastilla("p", x0.a), modo === "p") + C.map(c => { const x = F.find(y => y.p === p && !!y.neg === !!c.neg && y.num === c.num); return x ? cel(`c${p}-${c.neg}${c.num}`, x.v, e(x.v), modo === "f", trad ? x.tr : "") : "<span></span>"; }).join(""); }).join("")}</div>`;
        if (foco) { const b = d.querySelector(foco === "+" ? "[data-vbt]" : `[data-cel="${foco}"],[data-vbm="${foco}"]`); if (b) b.focus(); } };
      const fin = () => { document.removeEventListener("keydown", tecla, true); d.remove(); try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (x) {} if (antes && antes.isConnected) antes.focus(); };
      const tecla = ev => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); fin(); } };
      d.addEventListener("click", ev => { const m = ev.target.closest("[data-vbm]"), c = ev.target.closest("[data-cel]"); if (ev.target.closest("[data-vbx]")) return fin(); if (ev.target.closest("[data-vbt]")) { if (hayTr) trad = !trad; else aviso = t("vbSinTr"); return pinta(); } if (m) { modo = m.dataset.vbm; ab.clear(); return pinta(); }
        if (c && !("fija" in c.dataset)) { const k = c.dataset.cel; ab.has(k) ? ab.delete(k) : ab.add(k); pinta(); } else if (c) { const p = parseInt(c.dataset.cel.slice(1), 10), x = c.dataset.cel[0] === "p" ? F.find(y => y.p === p) : F.find(y => `c${y.p}-${y.neg ? 1 : 0}${y.num}` === c.dataset.cel); if (x) V.speak(c.dataset.cel[0] === "p" ? x.a : x.a + " " + x.v); } });
      document.addEventListener("keydown", tecla, true); document.body.append(d); pinta(); d.querySelector("[data-vbm]").focus(); try { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } catch (x) {}
    }
    /* ➕ Crear set con las preguntas que salen solas */
    async function crearSet(nombre, inf, F) {
      const hay = F.some(x => !x.neg), Q = [["quien", "vbQ_quien"], ["forma", "vbQ_forma"], ["une", "vbQ_une"], ...(hay ? [["neg", "vbQ_neg"]] : [])];
      const q = await openModal(`<h2>➕ ${e(t("s14bCreate"))}</h2><p class="muted">${e(t("vbSolas"))}</p>${Q.map(([k, l]) => `<label class="fcopt"><input type="checkbox" data-vq="${k}" checked> ${e(t(l))} <small class="muted" data-vn="${k}"></small></label>`).join("")}<div class="mbtns"><button class="btn" data-close>${e(t("cancel"))}</button><button class="btn acc" id="vbCrea">${e(t("create"))}</button></div>`,
        { onOpen: (m, done) => { Q.forEach(([k]) => m.querySelector(`[data-vn="${k}"]`).textContent = "· " + t("s14NQ", { n: preguntas(F, { [k]: 1 }, inf).length })); const lee = () => { const o = {}; m.querySelectorAll("[data-vq]").forEach(i => { if (i.checked) o[i.dataset.vq] = 1; }); return o; };
          m.addEventListener("change", () => m.querySelector("#vbCrea").disabled = !Object.keys(lee()).length); m.querySelector("#vbCrea").onclick = () => done(lee()); } });
      if (!q) return; const L = preguntas(F, q, inf); if (!L.length) return toast(t("fcEmpty"), true);
      const id = await V.crearSet({ name: nombre, tipo: "elegir", tiempo: 20 }, L.map(x => window.QM ? QM.normalizar(x) : x)); toast("✔ " + t("vbHecho", { n: L.length })); return id;
    }
    /* 🌐 la traducción de las formas (v0.44-b6.1). traductor: sin internet, con la tabla de js/trformas.js (estonio) o el infinitivo del diccionario (inglés) → f({p, neg, num}) | null */
    async function traductor(vb, lang) {
      const T = lang === "et" || lang === "en" ? await VDTr.formas() : null; if (!T || !vb.inf) return null; const inf = A.base(vb.inf);
      if (lang === "et") return T.conoce(vb.inf, vb.tipo) ? x => T.et(vb.inf, { tipo: vb.tipo, p: x.p, neg: x.neg, num: x.num }) : null; if (vb.tipo === "g") return null;
      let w = { ser: "be", estar: "be", tener: "have", poder: "can" }[inf]; if (!w && await VDTr.dic()) w = (vb.tipo === "s" ? VDDic.buscar(inf + "se", "es", "en", true) : []).concat(VDDic.buscar(inf, "es", "en", true)).map(y => y.replace(/^to /, "")).find(y => /^[a-z]+( [a-z]+){0,2}$/.test(y));
      return w ? x => T.en(w, x.p, x.neg) : null;
    }
    /* traduce(vb, [{p, neg, num, a, v}], lengua) → {L: textos, red: los ha hecho un traductor}. Verbo que no está en la tabla: se pide «yo preparo» y de ahí salen todas las personas; si no se puede (ruso, los de gustar…), se piden todas */
    async function traduce(vb, F, lang) {
      const f = await traductor(vb, lang); if (f) return { L: F.map(f), red: false };
      const pide = async L => { const st = Object.assign(VDTranslate.estado(), { mm: 0 }), va = async () => (await VDTranslate.frases({ texts: L, source: "es", target: lang, st })).map(x => x.text || ""); let R = await va(); if (!R.some(Boolean)) { st.mm = 25; st.tartuKo = true; R = await va(); } return R; };
      const T = await VDTr.formas(), y = vb.tipo !== "g" && T && forma(vb, 1, 0, 1), d = y && (lang === "et" || lang === "en") ? T.deriva((await pide([y.a + " " + y.v]))[0], lang) : null;
      return { L: d ? F.map(x => d(x.p, x.neg)) : (await pide(F.map(x => x.a + " " + x.v))).map(x => x.replace(/[.!]+$/, "")), red: true };
    }
    return { elegir, panel, tabla, lado, clase, crearSet, traductor, traduce };
  };
})(typeof window !== "undefined" ? window : globalThis);
