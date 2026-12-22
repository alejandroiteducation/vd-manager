// VD Manager · Fase 15 · proveedor de traducción (aislado, sin llamadas externas)
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const APP = process.argv[2] || path.join(__dirname, "..");
const file = path.join(APP, "js", "traduccion.js");
const stored = new Map(), calls = [];
let response = null;
const localStorage = {
  getItem: k => stored.has(k) ? stored.get(k) : null,
  setItem: (k, v) => stored.set(k, String(v)),
  removeItem: k => stored.delete(k)
};
const fetch = async (url, opts = {}) => {
  calls.push({ url: String(url), opts });
  if (!response) throw new Error("fetch stub not configured");
  return response(url, opts);
};
const win = {};
vm.runInNewContext(fs.readFileSync(file, "utf8"), { window: win, localStorage, fetch, URL, TextEncoder, Map, JSON, String, Number, Error });
const T = win.VDTranslate;
let pass = 0, fail = 0;
const check = (id, yes, name, extra) => { if (yes) { pass++; console.log("PASS " + id + " " + name); } else { fail++; console.log("FAIL " + id + " " + name, extra || ""); } };
const json = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

(async () => {
  response = url => { const u = new URL(url); return json({ responseStatus: 200, responseData: { translatedText: "koer" }, matches: [{ translation: "koer", quality: "98", subject: "general" }] }); };
  const mm = await T.translate({ text: "perro", source: "es", target: "et" });
  check("A1", mm.text === "koer" && mm.provider === "mymemory" && mm.matches[0].quality === 98, "MyMemory devuelve propuesta y coincidencias");
  check("A2", new URL(calls[0].url).searchParams.get("langpair") === "es|et" && new URL(calls[0].url).searchParams.get("q") === "perro", "MyMemory recibe texto UTF-8 y par de idiomas");
  const cached = await T.translate({ text: "perro", source: "es", target: "et" });
  check("A3", cached.cached === true && calls.length === 1, "caché de sesión evita una consulta repetida");

  let longErr = "";
  try { await T.translate({ text: "é".repeat(251), source: "es", target: "et" }); } catch (e) { longErr = e.message; }
  check("A4", longErr === "mymemory_too_long" && calls.length === 1, "MyMemory rechaza más de 500 bytes antes de enviar");
  response = () => json({ responseStatus: 403, responseDetails: "Daily usage limit exceeded" });
  let limitErr = "";
  try { await T.translate({ text: "gato", source: "es", target: "et" }); } catch (e) { limitErr = e.message; }
  check("A5", limitErr === "mymemory_limit", "el límite diario se identifica como error propio");
  response = () => json({ responseStatus: 200, responseDetails: "", responseData: { translatedText: "MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY" } });
  let warningErr = "";
  try { await T.translate({ text: "casa", source: "es", target: "et" }); } catch (e) { warningErr = e.message; }
  check("A6", warningErr === "mymemory_limit", "el aviso diario con HTTP 200 nunca se acepta como traducción");
  response = () => json({}, 429);
  let httpErr = "";
  try { await T.translate({ text: "árbol", source: "es", target: "et" }); } catch (e) { httpErr = e.message; }
  check("A7", httpErr === "mymemory_limit", "HTTP 429 se clasifica como límite de MyMemory");

  let noKey = "";
  try { await T.translate({ text: "perro", source: "es", target: "en", provider: "google" }); } catch (e) { noKey = e.message; }
  check("B1", noKey === "google_not_configured" && !T.hasGoogle(), "Google queda protegido hasta configurar una clave");
  T.setGoogleKey("browser-restricted-key");
  response = (url, opts) => json({ data: { translations: [{ translatedText: "dog" }] } });
  const google = await T.translate({ text: "perro", source: "es", target: "en", provider: "google" });
  check("B2", google.text === "dog" && google.provider === "google" && T.hasGoogle(), "Google usa su respuesta normalizada");
  const g = calls[calls.length - 1];
  check("B3", g.opts.headers["X-Goog-Api-Key"] === "browser-restricted-key" && JSON.parse(g.opts.body).source === "es" && JSON.parse(g.opts.body).target === "en", "Google usa la clave en cabecera y el par de idiomas");
  T.setGoogleKey("");
  check("B4", !T.hasGoogle() && !stored.has("vdmTrGoogleKey"), "se puede quitar la clave local");

  console.log(`${pass}/${pass + fail} correctas`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
