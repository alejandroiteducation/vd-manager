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
  function setGoogleKey(value) {
    try { if (String(value || "").trim()) localStorage.setItem("vdmTrGoogleKey", String(value).trim()); else localStorage.removeItem("vdmTrGoogleKey"); }
    catch (e) { throw new Error("google_key_storage"); }
  }
  return { translate, available: provider => provider === "mymemory" || (provider === "google" && hasGoogle()), hasGoogle, setGoogleKey };
})();
