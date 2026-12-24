/* VD Manager · Fase 15C: diccionario es · en · et · ru dentro de la app (data/diccionario.json.gz, ~3,5 MB).
   - Se carga SOLO al traducir o al buscar imágenes y SOLO para el profesor: no está en SHELL (sw.js), así los alumnos no lo descargan nunca.
   - Datos: {palabra_es: {en:[…], et:[…], ru:[…], g}} + la clave "" = {v, fr:{idioma: "palabra palabra…"}} (las más usadas, de más a menos).
     Se cambia de archivo sin tocar este código (pruebas/preparar-diccionario.py). Licencias: THIRD_PARTY_LICENSES.md.
   - Se busca en los dos sentidos; entre en/et/ru, a través del español.
   - Las tildes distinguen palabras (tú/tu, más/mas): primero la búsqueda exacta y, solo si no hay ninguna, por letras («camion» → «camión»; v0.41-b2). «parecida» solo avisa. */
window.VDDic = (() => {
  "use strict";
  const URL_DATOS = "data/diccionario.json.gz", LANGS = ["es", "en", "et", "ru"];
  let D = null, prom = null, low = null, rank = {}, inv = {}, folds = {}, lets = {};
  const usa = l => LANGS.includes(l);
  const fold = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  /* texto que se escribe en la casilla: el ruso va sin la marca de la sílaba tónica (U+0301), que no se escribe */
  const limpio = (s, l) => { s = String(s || "").trim(); return (l === "ru" ? s.normalize("NFD").replace(/\u0301/g, "") : s).normalize("NFC").replace(/\s+/g, " "); };
  const clave = (s, l) => limpio(s, l || (/[а-яё]/i.test(s) ? "ru" : "")).toLowerCase();
  const sinArt = (k, l) => { const m = l === "es" ? /^(?:el|la|los|las|un|una|unos|unas) (.+)$/.exec(k) : l === "en" ? /^(?:the|a|an|to) (.+)$/.exec(k) : null; return m ? m[1] : k; };

  async function leer() {
    let buf = null; try { const r = await fetch(URL_DATOS); if (!r.ok) throw new Error("dic_http_" + r.status); buf = await r.arrayBuffer(); } catch (e) { buf = window.OFF ? await OFF.dic() : null; if (!buf) throw e; }      // 16D: sin red, el de la copia
    const b = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
    if (!(b[0] === 0x1f && b[1] === 0x8b)) return JSON.parse(new TextDecoder().decode(buf));             // el servidor ya lo ha descomprimido
    if (!window.DecompressionStream) throw new Error("dic_navegador");
    return JSON.parse(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
  }
  function usar(datos) {
    const meta = datos[""] || {}; delete datos[""]; D = datos; low = new Map(); rank = {}; inv = {}; folds = {}; lets = {};
    for (const k of Object.keys(D)) { const c = clave(k, "es"); low.has(c) ? low.get(c).push(k) : low.set(c, [k]); }
    for (const l of LANGS) { rank[l] = new Map(); String((meta.fr || {})[l] || "").split(" ").forEach((w, i) => { if (w) rank[l].set(w, i); }); }
    return true;
  }
  /* si falla (sin red), se puede volver a intentar en la siguiente traducción */
  const cargar = () => prom || (prom = leer().then(usar).catch(e => { prom = null; throw e; }));

  const frec = (l, w) => { const r = rank[l].get(clave(w, l)); return r === undefined ? 0 : Math.max(0, 1 - Math.log10(r + 10) / 4.7); };      // 0 (rara) … 1 (muy usada)
  function inversa(l) {
    if (inv[l]) return inv[l]; const m = inv[l] = new Map();
    for (const e of Object.keys(D)) (D[e][l] || []).forEach((w, p) => { const k = clave(w, l), x = m.get(k); x ? x.push([e, p]) : m.set(k, [[e, p]]); });
    return m;
  }
  const esAfijo = w => /^-|-$/.test(w);
  function unicas(L, l, w) { const seen = new Set(), out = []; for (const x of L) { const k = clave(x, l); if (!k || seen.has(k) || (esAfijo(x) && !esAfijo(w))) continue; seen.add(k); out.push(x); } return out; }
  /* v0.41-b2 · sin mayúsculas, tildes ni símbolos. letras(palabra, idioma) = las del diccionario con las mismas letras, solo si la palabra exacta no está */
  const soloLetras = s => fold(s).replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
  const claves = l => l === "es" ? low : inversa(l);
  /* ¿se puede buscar por letras? No, si la palabra exacta está o si con y sin tilde son dos palabras (tu ≠ tú, mas ≠ más…) */
  function suelta(word, l) { const full = clave(word, l), corto = sinArt(full, l); if (l === "es" && PARES.test(fold(corto))) return false; return !D || !usa(l) || !(claves(l).has(full) || claves(l).has(corto)); }
  function letras(word, l) {
    if (!D || !usa(l) || !suelta(word, l)) return []; const full = clave(word, l), corto = sinArt(full, l), m = claves(l);
    if (!lets[l]) { lets[l] = new Map(); for (const k of m.keys()) { const f = soloLetras(k), x = lets[l].get(f); if (f) x ? x.push(k) : lets[l].set(f, [k]); } }
    return (lets[l].get(soloLetras(full)) || lets[l].get(soloLetras(corto)) || []).slice().sort((a, b) => frec(l, b) - frec(l, a));
  }
  /* traducciones de una palabra, las más comunes primero: orden del diccionario + frecuencia de uso. exacta: sin buscar por letras */
  function buscar(word, src, dst, exacta) {
    if (!D || !usa(src) || !usa(dst) || src === dst) return [];
    const full = clave(word, src), corto = sinArt(full, src), w = claves(src).has(full) ? full : corto, otras = exacta ? [] : letras(word, src);
    if (src === "es") {
      const ks = low.get(w) || otras.flatMap(k => low.get(k)); if (!ks.length) return []; const L = [];
      [...ks].sort((a, b) => (b === word) - (a === word)).forEach((k, j) => (D[k][dst] || []).forEach((x, i) => L.push([x, i + j * 2 - 1 * frec(dst, x)])));
      return unicas(L.sort((a, b) => a[1] - b[1]).map(x => x[0]), dst, word);
    }
    const hits = inversa(src).get(w) || otras.flatMap(k => inversa(src).get(k)); if (!hits.length) return [];
    if (dst === "es") return unicas(hits.map(([e, p]) => [e, (.2 + frec("es", e)) / (p + 1)]).sort((a, b) => b[1] - a[1]).map(x => x[0]), dst, word).slice(0, 24);
    const sc = new Map();
    for (const [e, p] of hits) (D[e][dst] || []).forEach((x, q) => sc.set(x, (sc.get(x) || 0) + (.15 + frec("es", e)) / ((p + 1) * (q + 1))));
    return unicas([...sc].map(([x, s]) => [x, s * (.5 + frec(dst, x))]).sort((a, b) => b[1] - a[1]).map(x => x[0]), dst, word).slice(0, 24);
  }

  /* ---------- ¿Querías decir…? ---------- */
  const enDic = (k, l) => l === "es" ? low.has(k) : inversa(l).has(k);
  const FIN_V = "o as a amos áis an es e emos éis en imos ís é aste ó asteis aron í iste ió imos isteis ieron aba abas ábamos abais aban ía ías íamos íais ían ando iendo ado ido ada ida ados idos adas idas aré arás ará aremos aréis arán eré erás erá eremos eréis erán iré irás irá iremos iréis irán".split(" ").sort((a, b) => b.length - a.length);
  /* plurales, femeninos y formas verbales no están en el diccionario y no son faltas */
  function forma(k, l) {
    if (l === "es") {
      const b = [k.replace(/s$/, ""), k.replace(/es$/, ""), k.replace(/ces$/, "z"), k.replace(/as?$/, "o"), k.replace(/as?$/, ""), k.replace(/mente$/, ""), k.replace(/amente$/, "o"), k.replace(/(it|cit)[oa]s?$/, "o"), k.replace(/(it|cit)[oa]s?$/, "a"), k.replace(/(it|cit)[oa]s?$/, "")];
      if (b.some(x => x !== k && x.length > 1 && enDic(x, l))) return true;
      if (/(ones|enes|anes|ines|unes)$/.test(k) && enDic(k.replace(/([oeaiu])nes$/, (_, v) => ({ o: "ó", e: "é", a: "á", i: "í", u: "ú" })[v] + "n"), l)) return true;
      return FIN_V.some(f => k.endsWith(f) && k.length - f.length > 1 && ["ar", "er", "ir"].some(i => enDic(k.slice(0, -f.length) + i, l)));
    }
    if (l === "en") return ["s", "es", "ed", "d", "ing", "er", "est", "ly"].some(f => k.endsWith(f) && k.length - f.length > 2 && [k.slice(0, -f.length), k.slice(0, -f.length) + "e", k.slice(0, -f.length - 1)].some(x => enDic(x, l)));
    for (let n = 1; n <= 4 && k.length - n >= 3; n++) { const b = k.slice(0, -n); if (enDic(b, l) || (l === "ru" && n < 4 && ["а", "я", "о", "е", "ь", "й", "ый", "ий", "ть"].some(f => enDic(b + f, l)))) return true; }      // et/ru: terminaciones de caso
    return false;
  }
  function plegadas(l) {
    if (folds[l]) return folds[l]; const m = folds[l] = new Map();
    const pon = w => { if (/\s/.test(w)) return; const f = fold(w), x = m.get(f); x ? x.includes(w) || x.push(w) : m.set(f, [w]); };
    for (const k of l === "es" ? low.keys() : inversa(l).keys()) pon(k); for (const k of rank[l].keys()) pon(k); return m;
  }
  const conocida = (k, l) => enDic(k, l) || rank[l].has(k);
  function unCambio(a, b) {                              // una letra de más, de menos, cambiada o dos cruzadas → [letras iguales al principio, al final]
    if (Math.abs(a.length - b.length) > 1 || a === b) return null; let i = 0, j = 0; const n = Math.min(a.length, b.length);
    while (i < n && a[i] === b[i]) i++; while (j < n - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    const ra = a.length - i - j, rb = b.length - i - j; if (ra <= 1 && rb <= 1) return [i, j];
    return ra === 2 && rb === 2 && a[i] === b[i + 1] && a[i + 1] === b[i] ? [i, j] : null;
  }
  const PARES = /^(tu|el|mas|si|se|de|te|mi|aun|solo|que|cual|quien|como|cuando|donde|cuanto|esta|este|ese|esa|porque)$/;      // con y sin tilde son dos palabras: nunca se propone la otra
  function parecida(word, l) {
    if (!D || !usa(l)) return ""; const orig = limpio(word, l), k = sinArt(clave(orig, l), l);
    if (k.length < 3 || /[^\p{L}]/u.test(k) || conocida(k, l) || (l === "es" && PARES.test(fold(k)))) return "";
    const yo = s => s.replace(/ё/g, "е"), masUsada = L => L.sort((a, b) => frec(l, b) - frec(l, a))[0];
    const iguales = (plegadas(l).get(fold(k)) || []).filter(x => x !== k);
    if (l === "ru" && iguales.some(x => yo(x) === yo(k))) return "";                                              // е por ё es normal en ruso
    let r = iguales.length ? masUsada(iguales) : "";
    if (!r) {
      if (forma(k, l) || k.length < (l === "es" || l === "en" ? 5 : 6) || /^\p{Lu}/u.test(orig)) return "";       // nombres propios: sin aviso
      const fin = l === "es" || l === "en" ? 1 : 2, L = [];
      for (const w of rank[l].keys()) { const c = Math.abs(w.length - k.length) < 2 && unCambio(k, w); if (c && c[1] >= fin && enDic(w, l)) L.push(w); }
      r = L.length ? masUsada(L) : "";
    }
    if (!r) return ""; if (/^\p{Lu}/u.test(orig)) r = r[0].toUpperCase() + r.slice(1);
    const art = clave(orig, l) !== k ? orig.slice(0, orig.length - k.length) : ""; return art + r;
  }

  /* ---------- filtrar al escribir ---------- */
  /* lista de textos + lo escrito → [{t, a, b}] con la parte que coincide (de a a b); tolera letras especiales («oun» → «õun»), las exactas primero */
  function filtrar(L, typed) {
    const q = String(typed || "").trim().toLowerCase(); if (!q) return L.map(t => ({ t, a: 0, b: 0 }));
    const out = [];
    L.forEach((t, i) => {
      const cs = []; [...t].forEach((c, x) => { const f = fold(c); if (f || /\s/.test(c)) cs.push([f || " ", x, c]); else if (cs.length) cs[cs.length - 1][3] = x; });      // letra a letra: cada una, sin marcas, con su sitio
      const s = cs.map(c => c[0]).join(""), fq = fold(q); if (!fq) return; const p = s.indexOf(fq); if (p < 0) return;
      let n = 0, from = 0, to = cs.length; for (let x = 0; x < cs.length; x++) { if (n <= p) from = x; n += cs[x][0].length; if (n >= p + fq.length) { to = x + 1; break; } }
      const chars = [...t], end = to < cs.length ? cs[to][1] : chars.length, a = chars.slice(0, cs[from][1]).join("").length, b = chars.slice(0, end).join("").length;
      const exact = t.slice(a, b).replace(/\u0301/g, "").toLowerCase() === q, ini = a === 0 ? 0 : /[\s(-]/.test(t[a - 1]) ? 1 : 2;
      out.push({ t, a, b, o: ini * 2 + (exact ? 0 : 1), i });
    });
    return out.sort((x, y) => x.o - y.o || x.i - y.i).map(({ t, a, b }) => ({ t, a, b }));
  }
  return { LANGS, usa, cargar, listo: () => !!D, buscar, suelta, letras, soloLetras, parecida, conocida: (w, l) => !!D && usa(l) && conocida(clave(w, l), l), filtrar, clave, limpio, fold, sinArt, _usar: usar };
})();
