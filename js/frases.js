/* VD Manager · v0.40-b6 · Fase 15E: traducir FRASES (enunciados, explicaciones; preparado para los textos de Historia, Fase 18).
   El servicio (TartuNLP / MyMemory) está en js/traduccion.js → VDTranslate.frases. Aquí: qué se traduce y la ventana para revisarlo.
     item = { id, campo, text, etiqueta?, have: {et, en, ru}, claves? }     campo = nombre del campo original; la traducción va en campo_et, campo_en, campo_ru
     VDFrases.traducir(items, {source, targets, signal, onProg})  → [{id, campo, lang, orig, text, provider} | {…, error}] (solo lo que falta)
     VDFrases.dialogo({items, marcas})                            → null | {confirmar: true} | [{id, campo, lang, text, mano}] (lo marcado; mano = lo ha cambiado el profesor)
   Para leer la traducción en la pantalla del alumno: QM.enIdioma(objeto, "campo", idioma). */
(function (root) {
  "use strict";
  const QM = root.QM || (typeof require !== "undefined" ? require("./preguntas.js") : null);
  const DEST = ["et", "en", "ru"], LANGS = ["es", "et", "en", "ru"];
  let V = null;
  const init = v => { V = v; };
  /* Enunciado: los que se leen como frase. No: 🎲, Relaciona, Traduce (sería la respuesta) ni los tipos en los que el texto es la palabra que hay que escribir */
  const SIN = new Set(["auto", "relaciona", "traduce"]), PALABRA = new Set(["letras", "anagrama", "ahorcado", "dictado", "voz"]);
  const limpio = q => { let s = String(q.texto || ""); if (q.tipo === "hueco") s = s.replace(/\[[^\]]*\]/g, "___"); else s = s.replace(/[\[\]]/g, ""); if (q.tipo === "ordena") s = s.replace(/_/g, " "); return s.replace(/\s+/g, " ").trim(); };
  function dePregunta(id, q, o) {
    const out = [], have = c => Object.fromEntries(DEST.map(l => [l, !!q[c + "_" + l]])), hayLetras = s => /\p{L}{2}/u.test(s.replace(/_/g, " "));
    if (!SIN.has(q.tipo) && (!PALABRA.has(q.tipo) || (o && o.suelta))) { const s = limpio(q); if (hayLetras(s)) out.push({ id, campo: "texto", text: s, have: have("texto"), claves: q.tipo === "vf" || q.tipo === "hueco" ? [] : [...(q.correcta || []), ...(q.contiene || []), ...(q.otras || [])] }); }
    const e = String(q.expl || "").trim(); if (hayLetras(e)) out.push({ id, campo: "expl", text: e, have: have("expl") });
    return out;
  }
  const igual = (a, b) => { const f = s => String(s).toLowerCase().replace(/[\s.,;:!?¡¿«»"'“”„…]+/g, " ").trim(); return f(a) === f(b); };
  async function traducir(items, o) {
    const T = root.VDTranslate, src = o.source, out = [], st = T.estado();
    for (const l of (o.targets || DEST).filter(x => x !== src)) {
      const L = items.filter(i => i.text && !(i.have || {})[l]); if (!L.length) continue;
      const uniq = [...new Set(L.map(i => i.text))], R = await T.frases({ texts: uniq, source: src, target: l, signal: o.signal, st }), m = new Map(uniq.map((x, i) => [x, R[i]]));
      L.forEach(i => { const r = m.get(i.text) || {}; if (r.text && i.claves && QM.chiva(i.text, r.text, i.claves)) return;          // la traducción daría la respuesta: no se propone
        if (r.text && igual(r.text, i.text)) return;                                                        // v0.42-b1.2: igual que el original (koer → koer): no aporta nada
        out.push(Object.assign({ id: i.id, campo: i.campo, lang: l, orig: i.text }, r)); });
      if (o.onProg) o.onProg(out.length);
    }
    return out;
  }
  const origen = () => { const s = V ? V.LSget("vdmFrSrc", "es") : "es"; return LANGS.includes(s) ? s : "es"; };
  function dialogo({ items, marcas }) {
    const { esc, t, openModal, LSget, LSset } = V, nl = l => t("vlLang_" + l), src0 = origen(), dst0 = LSget("vdmFrDst", DEST);
    return openModal(`<h2>🌐 ${esc(t("frTitulo"))}</h2><p class="muted">${esc(t("frAlumno"))} ${esc(t("frNota"))}</p>
      ${marcas ? `<div class="row"><button class="btn small" id="frOk">✔ ${esc(t("vlTrConfirmAll"))} (${marcas} 🤖)</button></div>` : ""}
      <div class="row" style="gap:14px;flex-wrap:wrap;margin-top:8px"><label>${esc(t("vlTrSource"))} <select class="field" id="frSrc">${LANGS.map(l => `<option value="${l}"${l === src0 ? " selected" : ""}>${esc(nl(l))}</option>`).join("")}</select></label>
        <span class="row" role="group" aria-label="${esc(t("vlTrTarget"))}">${DEST.map(l => `<label class="frdst"><input type="checkbox" data-frd="${l}" ${dst0.includes(l) ? "checked" : ""}> ${esc(nl(l))}</label>`).join("")}</span>
        <label class="frdst"><input type="checkbox" id="frE" checked> ${esc(t("frEnuns"))}</label><label class="frdst"><input type="checkbox" id="frX" checked> ${esc(t("frExpls"))}</label></div>
      <div class="row" style="margin-top:8px"><button class="btn small acc" id="frRun">${esc(t("vlTrRun"))}</button><span class="muted" id="frSt" aria-live="polite"></span></div>
      <div id="frRes" class="frres"></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="frSave" disabled>${esc(t("vlTrApply"))}</button></div>`,
      { wide: true, sticky: true, onOpen: (m, done) => {
        let R = [], ac = null; const q = s => m.querySelector(s), st = s => { const e = q("#frSt"); if (e) e.textContent = s; };
        const src = q("#frSrc"), dis = () => m.querySelectorAll("[data-frd]").forEach(x => { x.disabled = x.dataset.frd === src.value; });
        src.onchange = dis; dis();
        const mo = new MutationObserver(() => { if (!q("#frRes")) { if (ac) ac.abort(); mo.disconnect(); } }); mo.observe(document.body, { childList: true, subtree: true });
        if (q("#frOk")) q("#frOk").onclick = () => done({ confirmar: true });
        q("#frRun").onclick = async () => {
          if (ac) return; const targets = [...m.querySelectorAll("[data-frd]")].filter(x => x.checked && !x.disabled).map(x => x.dataset.frd), I = items.filter(i => i.campo === "expl" ? q("#frX").checked : q("#frE").checked);
          LSset("vdmFrSrc", src.value); LSset("vdmFrDst", [...m.querySelectorAll("[data-frd]")].filter(x => x.checked).map(x => x.dataset.frd));
          if (!targets.length || !I.some(i => targets.some(l => !i.have[l]))) { R = []; q("#frRes").innerHTML = ""; q("#frSave").disabled = true; return st(t("frNada")); }
          ac = new AbortController(); q("#frRun").disabled = q("#frSave").disabled = true; st(t("vlTrWorking"));
          try { R = await traducir(I, { source: src.value, targets, signal: ac.signal, onProg: n => st(t("vlTrWorking") + " " + n) }); } catch (e) { console.warn("frases", e); R = []; }
          ac = null; if (!q("#frRes")) return; q("#frRun").disabled = false;
          const bien = R.filter(r => r.text).length, mal = R.length - bien; R.sort((a, b) => items.findIndex(i => i.id === a.id && i.campo === a.campo) - items.findIndex(i => i.id === b.id && i.campo === b.campo));
          let prev = ""; q("#frRes").innerHTML = R.map((r, i) => { const k = r.id + "|" + r.campo, h = k === prev ? "" : `<div class="fror">${r.campo === "expl" ? "💬 " : ""}${esc(r.orig)}</div>`; prev = k; if (!r.text) return h + `<div class="frit"><span></span><b>${r.lang.toUpperCase()}</b><span class="msg bad">${esc(t("vlTrFail", { n: 1 }))}</span></div>`;
            return h + `<div class="frit"><input type="checkbox" data-fru="${i}" checked aria-label="${esc(t("vlTrApply"))}"><b>${r.lang.toUpperCase()}</b><input class="field" lang="${r.lang}" data-frt="${i}" value="${esc(r.text)}" aria-label="${esc(t("vlTrSuggestion"))}"></div>`; }).join("");
          q("#frSave").disabled = !bien; st(bien ? t("vlTrReady", { n: bien }) + (mal ? " " + t("vlTrFail", { n: mal }) : "") : R.length ? t("frFallo") : t("frNada"));
        };
        q("#frSave").onclick = () => done(R.map((r, i) => { const u = q(`[data-fru="${i}"]`), x = q(`[data-frt="${i}"]`); if (!u || !u.checked || !x.value.trim()) return null; return { id: r.id, campo: r.campo, lang: r.lang, text: x.value.trim(), mano: x.value.trim() !== r.text }; }).filter(Boolean));
      } });
  }
  const api = { init, dePregunta, traducir, dialogo, origen, DEST };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.VDFrases = api;
})(typeof window !== "undefined" ? window : globalThis);
