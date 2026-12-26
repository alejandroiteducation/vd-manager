/* VD Manager · 💡 Sugerencias de los alumnos (Fase 16C, v0.41-b4; fase16.md §5, §9 y §10). index.html lo arranca con VDSug(VDM, {...}) → window.SUG.

   ALUMNO     tras corregir una respuesta fallada de palabra o traducción: «Mi respuesta también vale». Escribir = un toque; elegir = casilla de 40 caracteres.
              rooms/{pin}/sug/{uid}/{0-4} · hwsug/{id}/{sid}/{0-4} = {q: nº de pregunta en qs (texto), w, at}. Cinco como mucho; no se leen, ni se cambian, ni se borran (reglas).
   SU PROFE   al terminar, su app las agrupa por tarjeta y palabra: teachers/{t}/sugp/{partida o deberes} = {at, i: {…: {k, l, s, set, qid, la, wa, lb, w, n, e, d}}}
              n = alumnos · e = ya enviadas a 🛡 · d = "si"|"no" (¿vale también como respuesta en su tarjeta?) · sugq/{id} = quedan por enviar · sugh/{deberes} = cierre ya
              agrupado · sugt/{pid} = las que ha enviado de cada palabra (las reglas no le dejan leer el total). Lo que sale de su cuenta no lleva nombres, apodos, grupo ni centro.
   🛡         bib/sug/{la:wa:lb:wb} = {la, wa, lb, wb, ex: lo que decía la tarjeta, st: new|ok|col|no, at, t/{profesor}: veces}. Aceptar o «coloquial» la mete en la biblioteca común.
   Manda database.rules.json (publicadas con la v0.41-b1.1). */
(function (root) {
  "use strict";
  const MAX = 5, LARGO = 40, LG = ["es", "et", "en", "ru"];
  const une = s => String(s ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
  const clave = s => une(s).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  /* ¿es una palabra o expresión corta? (una pregunta o una frase con hueco, no) */
  const corta = s => { s = une(s); return !!s && s.length <= LARGO && !/[?¿:_]/.test(s) && s.split(" ").length <= 4 && /\p{L}/u.test(s); };
  /* pregunta de la partida → {modo: "esc"|"eleg", la, wa (lo que se pregunta; la = "" si no se sabe el idioma; wa = "" si es una imagen), lb, sol: [válidas]} o null */
  function de(q) {
    if (!q) return null; const M = root.QM, lim = s => une(M && M.limpiar ? M.limpiar(s) : s);
    switch (q.t) {
      case "etes": return { modo: "esc", la: "et", wa: une(q.w), lb: "es", sol: [q.a, ...(q.al || [])] };
      case "iwrite": return { modo: "esc", la: "", wa: "", lb: "es", sol: [q.a, ...(q.al || [])] };
      case "pick": return { modo: "eleg", la: "et", wa: une(q.w), lb: "es", sol: [q.o[q.a]] };
      case "ipick": return { modo: "eleg", la: "", wa: "", lb: "es", sol: [q.o[q.a]] };
      case "mean": return { modo: "eleg", la: "es", wa: une(q.w), lb: "et", sol: [q.o[q.a]] };
      case "vq": break; default: return null;
    }
    const I = q.I || {}; if (!Array.isArray(I.clave)) return null;                          // V/F y 🗂 Clasifica: la clave no es una lista
    const sol = [...(I.clave || []), ...(I.contiene || [])], img = !!(I.media && I.media.img), wa = lim(I.texto);
    if (I.tipo === "traduce") return corta(wa) ? { modo: "esc", la: I.idioma_o || "", wa, lb: I.idioma || "et", sol } : null;
    if (I.tipo !== "escribe" && I.tipo !== "elegir") return null;
    if (I.tipo === "elegir" && (I.opciones === "imagen" || I.opciones === "audio" || I.preg === "audio" || (I.opts || []).some(x => x.img))) return null;
    if (!sol.length || !sol.every(corta) || !(corta(wa) || (!wa && img))) return null;
    return { modo: I.tipo === "escribe" ? "esc" : "eleg", la: "", wa, lb: I.idioma || "es", sol };
  }
  /* ¿ya vale? (sin contar tildes ni el artículo) → no se envía */
  const vale = (x, w) => !!(root.VQ && root.VQ.compara(w, x.sol, "no", "exacta", { idioma: x.lb }).ok);
  /* {uid: {n: {q, w}}} + qs → grupos por tarjeta y palabra, de más a menos alumnos */
  function agrupa(sug, qs) {
    const G = new Map();
    Object.entries(sug || {}).forEach(([uid, L]) => Object.values(L || {}).forEach(s => {
      const k = +(s || {}).q, q = (qs || [])[k], x = de(q), w = une((s || {}).w); if (!x || !w || vale(x, w)) return;
      const g = (q.qid ? q.bk + "|" + q.qid : q.ck ? q.bk + "|" + q.ck : "k" + k) + "|" + x.lb + "|" + clave(w); let o = G.get(g); if (!o) G.set(g, o = { g, k, x, w, us: new Set(), f: {} });
      o.us.add(uid); o.f[w] = (o.f[w] || 0) + 1; if (x.la && !o.x.la) { o.x = x; o.k = k; }
    }));
    return [...G.values()].map(o => ({ g: o.g, k: o.k, x: o.x, w: Object.entries(o.f).sort((a, b) => b[1] - a[1])[0][0], n: o.us.size })).sort((a, b) => b.n - a.n || a.k - b.k);
  }
  const L = { de, vale, agrupa, clave, corta, MAX, LARGO, LG };
  root.SUGL = L; if (typeof module !== "undefined" && module.exports) module.exports = L;

  root.VDSug = function (V, X) {
    const B = new Proxy({}, { get: (_, k) => V.B[k] }), { $, esc, t, toast } = V, W = root, ents = o => Object.entries(o || {});
    const denied = e => /permission[-_ ]?denied/i.test(String((e && (e.code || "")) + " " + ((e && e.message) || ""))), T = p => `teachers/${V.user.uid}/${p}`;

    /* ======================= ALUMNO ======================= */
    const SK = s => "vdmSug:" + s, mem = {};
    const lee = s => { if (!mem[s]) { try { mem[s] = JSON.parse(sessionStorage.getItem(SK(s))); } catch (e) {} mem[s] = mem[s] || { n: 0, w: [] }; } return mem[s]; };
    const guarda = s => { try { sessionStorage.setItem(SK(s), JSON.stringify(mem[s])); } catch (e) {} };
    const abierta = () => !!document.querySelector(".sugb.ab");                             // con la casilla abierta, la partida no salta sola a la siguiente
    /* pone el botón al final de el. o = {base: ruta, sala: id de la partida o los deberes, k, q, given, antes: selector delante del que va} */
    function pon(el, o) {
      const x = de(o.q); if (!el || !x || o.given == null) return false; const st = lee(o.sala), w0 = x.modo === "esc" ? une(typeof o.given === "string" ? o.given : "") : "";
      if (st.n >= MAX || (x.modo === "esc" && (!w0 || w0.length > LARGO || !/\p{L}/u.test(w0) || vale(x, w0) || st.w.includes(o.k + "|" + clave(w0))))) return false;
      if (x.modo === "eleg" && st.w.some(y => y.startsWith(o.k + "|"))) return false;
      const d = document.createElement("div"); d.className = "sugb"; const pide = () => {
        d.classList.add("ab"); d.innerHTML = `<label>${esc(t("sgQue"))} <input class="field" maxlength="${LARGO}" autocomplete="off" autocapitalize="off" spellcheck="false" lang="${esc(x.lb)}"></label><button type="button" class="btn small acc" data-ok>${esc(t("sgSend"))}</button><button type="button" class="btn small" data-no aria-label="${esc(t("cancel"))}">✕</button><small role="alert"></small>`;
        const i = d.querySelector("input"), go = () => manda(i.value, d.querySelector("small")); i.onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); go(); } if (e.key === "Escape") boton(); };
        d.querySelector("[data-ok]").onclick = go; d.querySelector("[data-no]").onclick = () => boton(); setTimeout(() => { try { i.focus({ preventScroll: true }); } catch (e) {} }, 30);
      };
      const boton = () => { d.classList.remove("ab"); d.innerHTML = `<button type="button" class="btn small" data-sug>💡 ${esc(t("sgBtn"))}</button><small role="alert"></small>`; d.querySelector("[data-sug]").onclick = x.modo === "esc" ? () => manda(w0, d.querySelector("small")) : pide; };
      const fin = k => { d.classList.remove("ab"); d.innerHTML = `<span role="status">💡 ${esc(t(k))}</span>`; };
      async function manda(v, msg) {
        const w = une(v), di = k => { msg.textContent = t(k); }; if (d.dataset.ya) return; if (!w || !/\p{L}/u.test(w)) return di("sgVacia"); if (w.length > LARGO) return di("sgVacia");
        if (vale(x, w)) return fin("sgYa"); if (W.VDNick && VDNick.hit(w)) return di("sgFea"); if (!root.navigator.onLine) return di("sgFallo");
        d.dataset.ya = 1; d.querySelectorAll("button,input").forEach(b => { b.disabled = true; });
        try {
          for (;; st.n++) {                                                             // el hueco puede estar usado (recargó la página): las reglas lo dicen y se prueba el siguiente
            if (st.n >= MAX) { guarda(o.sala); return fin("sgTope"); }
            try { await B.set(`${o.base}/${st.n}`, { q: String(o.k), w, at: B.now() }); break; } catch (e) { if (!denied(e)) throw e; }
          }
          st.n++; st.w.push(o.k + "|" + clave(w)); guarda(o.sala); fin("sgOk");
        } catch (e) { console.error(e); delete d.dataset.ya; d.querySelectorAll("button,input").forEach(b => { b.disabled = false; }); di("sgFallo"); }
      }
      boton(); const a = o.antes && el.querySelector(o.antes); a ? a.before(d) : el.append(d); return true;
    }

    /* ======================= PROFESOR: agrupar y enviar ======================= */
    const P = { on: false, seq: 0, tm: null, hwt: null, cola: Promise.resolve(), v: null, firma: "", hechos: {} }, ESPERA = root.VDM_SUG_MS || 4000;
    const nuevo = () => W.VDSets && VDSets.mode() === "new";
    /* una cosa detrás de otra, también entre pestañas: con dos abiertas no se cuenta dos veces */
    const turno = f => root.navigator.locks ? root.navigator.locks.request("vdmSug", f) : f();
    const enCola = f => (P.cola = P.cola.then(() => turno(f)).catch(e => { console.error("sugerencias", e); }));
    /* idioma de lo que se pregunta cuando la pregunta no lo dice: la ficha del set o, si es un texto suelto, el diccionario */
    async function pareja(x, set, qid) {
      if (x.la && x.wa) return { la: x.la, wa: x.wa };
      let q = null; try { q = set && qid && nuevo() ? await B.get(T(`setq/${set}/${qid}`)) : null; } catch (e) { console.warn(e); }
      if (q && q.tipo === "auto") { const p = q.palabra || {}; for (const l of LG) if (l !== x.lb && une(p[l])) return { la: l, wa: une(p[l]) }; }
      if (x.wa && W.VDDic && await VDTr.dic()) for (const l of LG) if (l !== x.lb && x.sol.some(s => VDDic.buscar(x.wa, l, x.lb, true).some(y => clave(y) === clave(s)) || VDDic.buscar(s, x.lb, l, true).some(y => clave(y) === clave(x.wa)))) return { la: l, wa: x.wa };
      return {};
    }
    /* src = {id, sug, qs, bk: [ids de set]}; envia = al terminar (si no, solo se guarda y se enseña) */
    async function procesa(src, envia) {
      const G = agrupa(src.sug, src.qs); if (!G.length) return null;
      const old = await B.get(T("sugp/" + src.id)) || {}, I = {}, prev = Object.values(old.i || {}); let i = 0;
      for (const g of G) {
        const q = src.qs[g.k], bk = q.xo ? null : (src.bk || [])[q.bk], a = prev.find(y => y.k === g.k && y.lb === g.x.lb && clave(y.w) === clave(g.w)) || prev.find(y => y.set === (bk || "") && y.qid === (q.qid || "") && y.lb === g.x.lb && clave(y.w) === clave(g.w));
        const p = a && a.la ? { la: a.la, wa: a.wa } : await pareja(g.x, bk, q.qid);
        I["p" + i++] = { k: g.k, l: une(g.x.wa || q.lbl || "").slice(0, 80), s: une(String(g.x.sol[0] || "").replace(/[\[\]]/g, "")).slice(0, 80), set: bk || "", qid: q.qid || "", la: p.la || "", wa: p.wa || "", lb: g.x.lb, w: g.w, n: Math.max(g.n, (a && a.n) || 0), e: (a && a.e) || 0, ...(a && a.d ? { d: a.d } : {}) };
      }
      const debe = envia && Object.values(I).some(x => x.e < x.n);
      await B.update("", { [T("sugp/" + src.id)]: { at: old.at || B.now(), i: I }, ...(debe ? { [T("sugq/" + src.id)]: true } : {}) });
      if (debe) await manda(src.id); return I;
    }
    /* lo agrupado → 🛡. Se guarda antes y se marca después: si se corta, sigue al volver a entrar (sugq) */
    async function manda(id) {
      const N = await B.get(T("sugp/" + id)); if (!N || !N.i) return B.set(T("sugq/" + id), null);
      if (!W.BIB || !await VDTr.dic()) return;                                             // sin diccionario no se sabe qué es una palabra: más tarde
      for (const [k, x] of ents(N.i)) { if (!(x.e < x.n)) continue; await una(x); await B.set(T(`sugp/${id}/i/${k}/e`), x.n); }
      await B.set(T("sugq/" + id), null);
    }
    async function una(x) {
      const { palabra, pareja: par } = BIB._, a = palabra(x.la, x.wa), b = palabra(x.lb, x.w), p = par(a, b); if (!p || VDDic.fold(a.w) === VDDic.fold(b.w)) return;       // sin las dos palabras no hay nada que decidir fuera de su set
      const c = await B.get("bib/pal/" + p.pid); if (c && /^(ok|col|no)$/.test(c.st)) return;                                                              // ya decidida en la biblioteca
      const pid = `${a.l}:${a.k}:${b.l}:${b.k}`, base = "bib/sug/" + pid, mas = x.n - x.e;
      for (let i = 0; i < 3; i++) {
        const st = await B.get(base + "/st"); if (st && st !== "new") return; const n = Math.min(1000, (await B.get(T("sugt/" + pid)) || 0) + mas);
        const up = st ? { [`${base}/t/${V.user.uid}`]: n } : { [base]: { la: a.l, wa: a.w, lb: b.l, wb: b.w, ...(x.s ? { ex: x.s } : {}), st: "new", at: B.now(), t: { [V.user.uid]: n } } };
        try { return await B.update("", { ...up, [T("sugt/" + pid)]: n }); } catch (e) { if (!denied(e) || i > 1) throw e; }                             // otro profesor la ha creado a la vez: se lee otra vez
      }
    }
    /* --- partidas: cada cambio de la sala llega aquí --- */
    const suya = v => v && v.game && v.sug && v.owner === V.user.uid && (v.game.qs || []).length;
    const deSala = v => ({ id: v.game.id, sug: v.sug, qs: v.game.qs, bk: v.game.bkIds || [] });
    function sala(v) {
      if (!P.on || !suya(v) || v.game.st !== "end") return; const f = v.game.id + JSON.stringify(v.sug); if (f === P.firma) return; P.v = v;
      clearTimeout(P.tm); P.tm = setTimeout(() => ya(v), ESPERA);
    }
    function ya(v) { clearTimeout(P.tm); if (!P.on || !suya(v)) return Promise.resolve(); const f = v.game.id + JSON.stringify(v.sug), s = P.seq; if (f === P.firma) return P.cola; P.firma = f; const src = deSala(v);
      return enCola(async () => { if (s !== P.seq) return; try { const I = await procesa(src, true); P.hechos[src.id] = I ? Object.keys(I).length : 0; marca(src.id); refresca(src.id); } catch (e) { P.firma = ""; throw e; } }); }
    /* antes de borrar la partida de la sala (jugar otra vez, vestíbulo, cerrar): se agrupa lo que haya. Nunca frena más de 3 s */
    const suelta = v => { v = v || (V.room && V.room()); return Promise.race([ya(v), new Promise(r => setTimeout(r, 3000))]); };
    function marca(id) { const b = $("rInf"), n = P.hechos[id]; if (!b || !n || b.dataset.g !== id) return; let s = b.querySelector(".cubadge"); if (!s) { s = document.createElement("span"); s.className = "cubadge"; b.append(" ", s); } s.textContent = "💡 " + n; }
    /* --- deberes: al pasar el plazo --- */
    async function deberes(id, h, fin) {
      const sug = await B.get("hwsug/" + id); if (!sug) return null; const hw = h && h.qs ? h : await B.get("hw/" + id); if (!hw || !hw.qs) return null;
      return procesa({ id, sug, qs: hw.qs, bk: (hw.bk || []).map(b => b && b.id) }, fin);
    }
    function plazos() {
      clearTimeout(P.hwt); if (!P.on) return; const s = P.seq; P.hwt = setTimeout(plazos, 600000);
      enCola(async () => {
        const H = (W.HW && HW.lista && HW.lista()) || {}, L = Object.values(H).filter(h => h && h.dueAt && h.dueAt < B.now()); if (!L.length) return;
        const done = P.sugh || (P.sugh = await B.get(T("sugh")) || {});
        for (const h of L) { if (s !== P.seq) return; if (done[h.id] === h.dueAt) continue; await deberes(h.id, null, true); done[h.id] = h.dueAt; await B.set(T("sugh/" + h.id), h.dueAt); refresca(h.id); }
      });
    }
    const olvida = id => ({ [T("sugp/" + id)]: null, [T("sugq/" + id)]: null, [T("sugh/" + id)]: null });
    async function on() { off(); P.on = true; const s = P.seq; enCola(async () => { for (const id of Object.keys(await B.get(T("sugq")) || {})) { if (s !== P.seq) return; await manda(id); } }); P.hwt = setTimeout(plazos, ESPERA); }
    function off() { P.on = false; P.seq++; clearTimeout(P.tm); clearTimeout(P.hwt); P.firma = ""; P.v = null; P.sugh = null; P.hechos = {}; }

    /* ======================= INFORME: ¿vale también en tu tarjeta? ======================= */
    /* solo tiene efecto donde se escribe: 🎲 (en español), Traduce y Escribe */
    const sirve = (q, x) => !!q && (q.tipo === "auto" ? x.lb === "es" : q.tipo === "traduce" ? (q.idioma || "et") === x.lb : q.tipo === "escribe");
    async function pinta(el, id) {
      if (!el) return; el.dataset.sugi = id; let N = null; try { N = await B.get(T("sugp/" + id)); } catch (e) { console.error(e); } if (!el.isConnected || el.dataset.sugi !== id) return;
      const L = ents(N && N.i).sort((a, b) => b[1].n - a[1].n); if (!L.length) { el.innerHTML = ""; return; }
      const Q = {}; await Promise.all(L.map(async ([k, x]) => { try { Q[k] = x.set && x.qid && nuevo() ? await B.get(T(`setq/${x.set}/${x.qid}`)) : null; } catch (e) {} })); if (!el.isConnected || el.dataset.sugi !== id) return;
      el.innerHTML = `<h3>💡 ${esc(t("sgTab"))} (${L.length})</h3><p class="muted inftip">${esc(t("sgInfH"))}</p>` + L.map(([k, x]) => { const q = Q[k], ok = sirve(q, x), b = (d, i, c) => `<button class="btn small${x.d === d ? " " + c : ""}" data-sgd="${d}" aria-pressed="${x.d === d}">${i} ${esc(t(d === "si" ? "sgSi" : "sgNo"))}</button>`;
        return `<div class="curow" data-sg="${esc(k)}"><div class="cuinfo"><span class="bbpar">${esc(x.wa || x.l)} → <b lang="${esc(x.lb)}">${esc(x.w)}</b></span><small class="muted">👥 ${esc(t(x.n > 1 ? "sgN" : "sgN1", { n: x.n }))} · ${esc(t("sgCard", { w: x.s }))}</small>${ok ? "" : `<small class="muted">${esc(t(q ? "sgEleg" : "sgGone"))}</small>`}</div>${ok ? `<div class="cubtns">${b("si", "✔", "acc")}${b("no", "✘", "bad")}</div>` : ""}</div>`; }).join("");
      el.querySelectorAll("[data-sgd]").forEach(b => b.onclick = async () => {
        const k = b.closest("[data-sg]").dataset.sg, x = N.i[k], d = b.dataset.sgd; el.querySelectorAll("[data-sgd]").forEach(y => { y.disabled = true; });
        try {
          const p = `setq/${x.set}/${x.qid}`, q = await B.get(T(p)); if (!q) { toast(t("sgGone"), true); return pinta(el, id); } const o = Object.values(q.otras || {}), hay = o.find(y => clave(y) === clave(x.w)), up = { [T(`sugp/${id}/i/${k}/d`)]: d };
          if (d === "si" && !hay) up[T(p + "/otras")] = [...o, x.w]; if (d === "no" && x.d === "si" && hay) { const r = o.filter(y => y !== hay); up[T(p + "/otras")] = r.length ? r : null; }
          await B.update("", up); if (V.dropCards) V.dropCards(x.set); toast(t(d === "si" ? "sgSiOk" : "sgNoOk", { w: x.w }));
        } catch (e) { console.error(e); toast(t("saveError"), true); } pinta(el, id);
      });
    }
    const refresca = id => document.querySelectorAll("[data-sugi]").forEach(el => { if (el.dataset.sugi === id) pinta(el, id); });

    /* ======================= 🛡 → 💡 ======================= */
    const A = { on: false, off: null, L: {}, pg: 0, lue: false }, LIM = 300, PG = 40;
    function adminOn() { adminOff(); A.on = true; A.off = B.onQuery("bib/sug", "st", "new", v => { A.L = v || {}; X.nav(); dibuja(); }, LIM, e => console.warn("sugerencias", e)); }
    function adminOff() { if (A.off) try { A.off(); } catch (e) {} A.off = null; A.on = false; A.L = {}; A.pg = 0; }
    let dt = null; const dibuja = () => { clearTimeout(dt); dt = setTimeout(() => { const el = $("adBody"); if (A.on && el && el.dataset.sug && V.MAIN() === "admin") CU.render(); }, 60); };
    const suma = o => Object.values(o || {}).reduce((s, n) => s + (+n || 0), 0), LEN = l => t("vlLang_" + l).toLowerCase();
    const sn = s => { const w = s.la === "et" ? s.wa : s.lb === "et" ? s.wb : ""; return w ? "https://sonaveeb.ee/search/unif/dlall/dsall/" + encodeURIComponent(w) : ""; };
    const paraIA = s => t("sgIA", { wa: s.wa, la: LEN(s.la), wb: s.wb, lb: LEN(s.lb) }) + (s.ex ? " " + t("sgIAex", { ex: s.ex }) : "") + " " + t("sgIAq");
    function renderAdmin(el) {
      if (!el) return; el.dataset.sug = "1"; const T1 = ents(A.L).map(([k, s]) => [k, s, suma(s.t)]), lg = k => REV.luego("s:" + k), nL = T1.filter(x => lg(x[0])).length; if (!nL) A.lue = false; const T0 = T1.filter(x => lg(x[0]) === !!A.lue).sort((a, b) => b[2] - a[2] || (a[1].at || 0) - (b[1].at || 0)), max = Math.max(0, Math.ceil(T0.length / PG) - 1); A.pg = Math.min(A.pg, max); const L = T0.slice(A.pg * PG, A.pg * PG + PG);
      el.innerHTML = (nL ? `<div class="subtabs bbtabs"><button class="tab${A.lue ? "" : " on"}" data-sl="">💡 ${esc(t("sgTab"))}${T1.length - nL ? ` <span class="cubadge">${T1.length - nL}</span>` : ""}</button><button class="tab${A.lue ? " on" : ""}" data-sl="1">🕓 ${esc(t("bbT_lue"))} <span class="cubadge gris">${nL}</span></button></div>` : "") + `<p class="muted" style="font-size:var(--t14)">${esc(t(A.lue ? "bbH_lue" : "sgAdmH"))}</p>` + (L.map(([k, s, n]) => { const u = sn(s); return `<div class="curow" data-sp="${esc(k)}"><div class="cuinfo"><span class="bbpar"><b lang="${s.la}">${esc(s.wa)}</b> <small>${esc(s.la.toUpperCase())}</small> → <b lang="${s.lb}">${esc(s.wb)}</b> <small>${esc(s.lb.toUpperCase())}</small></span><small class="muted">💡 ${esc(t(n > 1 ? "sgPor" : "sgPor1", { n }))}${s.ex ? " · " + esc(t("sgCard", { w: s.ex })) : ""}<span data-dic></span></small></div>
        <div class="cubtns"><button class="btn small acc" data-s="ok">✔ ${esc(t("sgAcc"))}</button><button class="btn small" data-s="col">💬 ${esc(t("bbCol"))}</button><button class="btn small" data-s="no">✘ ${esc(t("sgRej"))}</button><button class="btn small" data-s="ir">📍 ${esc(t("rvIr"))}</button><button class="btn small" data-s="lue">${A.lue ? "↩ " + esc(t("rvLuegoX")) : "🕓 " + esc(t("rvLuego"))}</button>${u ? `<a class="btn small" href="${esc(u)}" target="_blank" rel="noopener">🔎 Sõnaveeb</a>` : ""}<button class="btn small" data-s="ia">📋 ${esc(t("sgIAb"))}</button></div></div>`; }).join("") || `<p class="bbnada">✔ ${esc(t("bbVacio"))}</p>`)
        + (max ? `<div class="row c"><button class="btn small" data-spg="-1"${A.pg ? "" : " disabled"}>‹</button><span>${A.pg + 1} / ${max + 1}</span><button class="btn small" data-spg="1"${A.pg < max ? "" : " disabled"}>›</button></div>` : "");
      el.querySelectorAll("[data-sl]").forEach(b => b.onclick = () => { A.lue = !!b.dataset.sl; A.pg = 0; renderAdmin(el); });
      el.querySelectorAll("[data-spg]").forEach(b => b.onclick = () => { A.pg += +b.dataset.spg; renderAdmin(el); });
      el.querySelectorAll("[data-s]").forEach(b => b.onclick = async () => { const k = b.closest("[data-sp]").dataset.sp, s = A.L[k]; if (!s) return; if (b.dataset.s === "ia") return V.copyText(paraIA(s)); if (b.dataset.s === "ir") return ver(k, s); b.disabled = true; if (b.dataset.s === "lue") { if (!await REV.ponLuego("s:" + k, !lg(k)) && b.isConnected) b.disabled = false; return; } if (!await decide(k, s, b.dataset.s) && b.isConnected) b.disabled = false; });
      if (L.length) VDTr.dic().then(ok => { if (ok && el.isConnected) L.forEach(([k, s]) => { const h = el.querySelector(`[data-sp="${CSS.escape(k)}"] [data-dic]`), p = BIB._.pareja(BIB._.palabra(s.la, s.wa), BIB._.palabra(s.lb, s.wb)); if (h && p && BIB._.enDic(p)) h.innerHTML = ` · <b class="sgdic">📖 ${esc(t("sgDic"))}</b>`; else if (h) { const O = VDDic.buscar(s.wa, s.la, s.lb, true).slice(0, 3); if (O.length) h.innerHTML = ` · 📖 ${esc(t("rvDic"))} <b lang="${s.lb}">${esc(O.join(", "))}</b>`; } }); });
    }
    /* v0.43-b1.1 · 📍 la tarjeta donde se propuso (en esta cuenta). De los alumnos, solo cuántos: siguen sin nombre */
    async function ver(k, s) { await VDTr.dic(); const p = BIB._.palabra(s.la, s.wa) || { l: s.la, k: s.wa.toLowerCase() }; return REV.lugares({ titulo: `<b lang="${s.la}">${esc(s.wa)}</b> <small>${esc(s.la.toUpperCase())}</small> → <b lang="${s.lb}">${esc(s.wb)}</b> <small>${esc(s.lb.toUpperCase())}</small>`, busca: { pal: { l: p.l, k: p.k } }, quien: esc(t(suma(s.t) > 1 ? "sgPor" : "sgPor1", { n: suma(s.t) })), ajena: !(s.t || {})[V.user.uid], desde: { sug: k } }); }
    /* v0.45: al descartar, «↩ Deshacer» durante 7 s: vuelve a la lista de nuevas */
    function deshacer(msg, k) { const d = document.createElement("div"); d.className = "toast seundo"; d.innerHTML = `<span>${esc(msg)}</span> <button class="btn small">↩ ${esc(t("seUndo"))}</button>`; d.style.pointerEvents = "auto"; document.getElementById("toasts").append(d);
      const tm = setTimeout(() => d.remove(), 7000); d.querySelector("button").onclick = async () => { clearTimeout(tm); d.remove(); try { await B.update("", { [`bib/sug/${k}/st`]: "new" }); } catch (e) { console.error(e); toast(t("saveError"), true); } }; }
    async function decide(k, s, st) {
      try { const up = { [`bib/sug/${k}/st`]: st, ...REV.limpia("s:" + k) }; if (st !== "no") { await VDTr.dic(); Object.assign(up, await BIB.acepta(s.la, s.wa, s.lb, s.wb, st)); } await B.update("", up); if (st === "no") deshacer(t("sgRejOk", { w: s.wb }), k); else toast(t("sgAccOk", { w: s.wb })); return true; }
      catch (e) { console.error(e); toast(t("saveError"), true); return false; }
    }
    return { pon, abierta, on, off, sala, suelta, deberes, plazos, olvida, pinta, marca, adminOn, adminOff, renderAdmin, pending: () => A.on ? Object.keys(A.L).filter(k => !REV.luego("s:" + k)).length : 0, _: { P, A, procesa, manda, mem } };
  };
})(typeof window !== "undefined" ? window : globalThis);
