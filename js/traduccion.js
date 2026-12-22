/* VD Manager · Fase 15: proveedor de traducción. */
window.VDTranslate = (() => {
  "use strict";
  const cache = new Map(), CACHE_MAX = 300;
  const localKey = () => { try { return localStorage.getItem("vdmTrGoogleKey") || ""; } catch (e) { return ""; } };
  const getGoogleKey = () => String(localKey()).trim();
  const hasGoogle = () => !!getGoogleKey();
  const lang = x => String(x || "").trim().toLowerCase();
  const bytes = s => new TextEncoder().encode(String(s || "")).length;

  async function mymemory(text, source, target, signal) {
    if (bytes(text) > 500) throw new Error("mymemory_too_long");
    const url = new URL("https://api.mymemory.translated.net/get");
    url.searchParams.set("q", text);
    url.searchParams.set("langpair", lang(source) + "|" + lang(target));
    url.searchParams.set("mt", "1");
    const res = await fetch(url.href, { signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(res.status === 429 ? "mymemory_limit" : "mymemory_http_" + res.status);
    const data = await res.json();
    const raw = String(data.responseData && data.responseData.translatedText || "").trim();
    const details = String(data.responseDetails || "").toLowerCase();
    const limitText = /you used all available free translations for today|daily usage limit|usage limit|quota exceeded|all available free translations/.test(details + " " + raw.toLowerCase());
    if (limitText) throw new Error("mymemory_limit");
    if (Number(data.responseStatus) !== 200) {
      throw new Error(/limit|quota|usage|daily/.test(details) ? "mymemory_limit" : "mymemory_response");
    }
    const translatedText = raw;
    if (!translatedText) throw new Error("empty_translation");
    const matches = Array.isArray(data.matches) ? data.matches.filter(x => x && String(x.translation || "").trim()).slice(0, 4).map(x => ({
      text: String(x.translation).trim(), quality: Number(x.quality) || 0, subject: String(x.subject || "")
    })) : [];
    return { text: translatedText, provider: "mymemory", matches };
  }

  async function google(text, source, target, signal) {
    const apiKey = getGoogleKey();
    if (!apiKey) throw new Error("google_not_configured");
    const res = await fetch("https://translation.googleapis.com/language/translate/v2", {
      method: "POST", signal,
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey },
      body: JSON.stringify({ q: text, source: lang(source), target: lang(target), format: "text" })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error("google_http_" + res.status);
    const translatedText = String(data.data && data.data.translations && data.data.translations[0] && data.data.translations[0].translatedText || "").trim();
    if (!translatedText) throw new Error("empty_translation");
    return { text: translatedText, provider: "google", matches: [] };
  }

  async function translate({ text, source, target, provider = "mymemory", signal } = {}) {
    text = String(text || "").trim(); source = lang(source); target = lang(target);
    if (!text) throw new Error("empty_source");
    if (!source || !target || source === target) throw new Error("invalid_language_pair");
    if (provider !== "google" && provider !== "mymemory") throw new Error("unknown_provider");
    const key = JSON.stringify([provider, source, target, text]);
    if (cache.has(key)) return { ...cache.get(key), cached: true };
    const result = provider === "google" ? await google(text, source, target, signal) : await mymemory(text, source, target, signal);
    cache.set(key, result);
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
    return result;
  }
  /* v0.40-b6 (15E) · FRASES (enunciados, explicaciones, Historia). fase15.md D4:
     · et, en y ru entre sí → TartuNLP (API pública de la Universidad de Tartu, sin clave) y, si no responde, MyMemory.
     · con español → MyMemory (hasta 25 consultas por tanda) y, si se agota o falla, TartuNLP (comprobado el 22/12/2026: también admite español).
     frases({ texts, source, target, signal, st }) → [{ text, provider } | { error }] alineado con texts. st = estado compartido de una tanda. */
  const ISO3 = { es: "spa", et: "est", en: "eng", ru: "rus" }, TARTU = "https://api.tartunlp.ai/translation/v2", TANDA = 20, LETRAS = 3000;
  const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#10": " " };
  const limpia = s => String(s == null ? "" : s).replace(/&(amp|lt|gt|quot|#39|#10);/g, (_, k) => ENT[k]).replace(/\s+/g, " ").trim();
  const estado = () => ({ mm: 25, tartuKo: false });
  async function tartu(texts, source, target, signal) {
    const ac = new AbortController(), stop = () => ac.abort(), tm = setTimeout(stop, 25000); if (signal) { if (signal.aborted) ac.abort(); else signal.addEventListener("abort", stop, { once: true }); }
    try {
      const res = await fetch(TARTU, { method: "POST", signal: ac.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: texts, src: ISO3[source], tgt: ISO3[target], domain: "general", application: "vd-manager" }) });
      if (!res.ok) throw new Error("tartu_http_" + res.status);
      const d = await res.json(), L = Array.isArray(d.result) ? d.result : [d.result]; if (L.length !== texts.length) throw new Error("tartu_response");
      return L.map(limpia);
    } finally { clearTimeout(tm); if (signal) signal.removeEventListener("abort", stop); }
  }
  async function frases({ texts, source, target, signal, st } = {}) {
    source = lang(source); target = lang(target); st = st || estado(); const T = (texts || []).map(x => String(x || "").trim()), out = T.map(() => null);
    if (!ISO3[source] || !ISO3[target] || source === target) throw new Error("invalid_language_pair");
    const abortado = () => { if (signal && signal.aborted) { const e = new Error("aborted"); e.name = "AbortError"; throw e; } };
    const porMM = async () => { for (let i = 0; i < T.length; i++) { if (out[i] || !T[i]) continue; abortado(); if (st.mm <= 0) return;
      if (bytes(T[i]) > 500) continue; st.mm--;
      try { const r = await translate({ text: T[i], source, target, provider: "mymemory", signal }); if (r.cached) st.mm++; out[i] = { text: limpia(r.text), provider: "mymemory" }; } catch (e) { abortado(); if (String(e.message) === "mymemory_limit" || e instanceof TypeError) { st.mm = 0; return; } } } };
    const porTartu = async () => { const idx = T.map((x, i) => i).filter(i => T[i] && !out[i]);
      while (idx.length && !st.tartuKo) { abortado(); const lote = []; let n = 0; while (idx.length && lote.length < TANDA && (!lote.length || n + T[idx[0]].length <= LETRAS)) { n += T[idx[0]].length; lote.push(idx.shift()); }
        try { (await tartu(lote.map(i => T[i]), source, target, signal)).forEach((x, k) => { if (x) out[lote[k]] = { text: x, provider: "tartunlp" }; }); } catch (e) { abortado(); st.tartuKo = true; } } };
    if (source === "es" || target === "es") { await porMM(); await porTartu(); } else { await porTartu(); await porMM(); }
    return out.map((x, i) => x || { error: T[i] ? "sin_respuesta" : "empty_source" });
  }
  function setGoogleKey(value) {
    try { if (String(value || "").trim()) localStorage.setItem("vdmTrGoogleKey", String(value).trim()); else localStorage.removeItem("vdmTrGoogleKey"); }
    catch (e) { throw new Error("google_key_storage"); }
  }
  return { translate, frases, estado, available: provider => provider === "mymemory" || (provider === "google" && hasGoogle()), hasGoogle, setGoogleKey };
})();
