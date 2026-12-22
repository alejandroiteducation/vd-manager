/* VD Manager · Importar (Fase 14A/14B). Sin pantalla: lo usan el editor de Flashcards (14A) y «Crear set» (14B).
   Funciona en el navegador (window.VImport) y en node (module.exports). Necesita js/preguntas.js (QM) para las preguntas.

   1. parseJSON(texto)            → {ok, value, locs} | {ok:false, error:{code, line, col, near}}
                                     JSON con número de línea de cada valor (locs["/preguntas/3"] = línea) y errores con línea y columna.
                                     Admite el JSON dentro de ```json … ``` (lo que suele devolver ChatGPT) sin cambiar los números de línea.
   2. celdas(línea, sep)          → separa una línea: "auto" (tabulador → ; → " = " → " - ") · "tab" · ";" · "," · "=" · "-"
   3. flashDeJSON(obj, locs)      → flashcards: {titulo, desc, idiomas, tarjetas:[{v:{es,et…}, art, syl, imagen}], errores, avisos}
   4. preguntasDeTexto(texto, tipo, opc) → pegado masivo, una pregunta por línea según el tipo (formatos: FORMATOS)
   5. preguntasDeFilas(filas, tipo, opc) → CSV/Excel: cabecera con las claves del modelo, o columnas en el orden del pegado
   6. setDeJSON(obj, locs, opc)   → set del JSON de fase14.md §3.8 (manual o plantilla) con errores por pregunta y línea
   7. textoChatGPT(lang)          → instrucciones para pedir a ChatGPT un set en este formato
   Errores: {line, n, code|faltan}. Los textos para el profesor están en i18n (claves imp*). */
(function (root) {
  "use strict";
  const QM = root.QM || (typeof require !== "undefined" ? (() => { try { return require("./preguntas.js"); } catch (e) { return null; } })() : null);
  const str = v => v == null ? "" : String(v).trim();
  const isObj = v => v && typeof v === "object" && !Array.isArray(v);
  const LANGS = ["es", "et", "en", "ru", "fr", "de", "it", "pt", "fi", "lv", "lt", "uk", "pl"];
  const ARTS = ["el", "la", "los", "las"];

  /* ===================== 1. JSON con líneas ===================== */
  function sinVallas(src) {                       // quita ```json … ``` y el texto de fuera (solo el primer bloque), conservando las líneas
    const L = String(src).split("\n"); if (!L.some(l => /^\s*```/.test(l))) return String(src);
    let estado = 0;                               // 0 = antes del bloque · 1 = dentro · 2 = después
    return L.map(l => { if (/^\s*```/.test(l)) { estado = estado === 0 ? 1 : 2; return ""; } return estado === 1 ? l : ""; }).join("\n");
  }
  function parseJSON(src) {
    let s = sinVallas(String(src == null ? "" : src)); if (s.charCodeAt(0) === 0xFEFF) s = " " + s.slice(1);
    const starts = [0]; for (let k = 0; k < s.length; k++) if (s[k] === "\n") starts.push(k + 1);
    const lc = idx => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= idx) lo = m; else hi = m - 1; } return { line: lo + 1, col: idx - starts[lo] + 1 }; };
    let i = 0, prevEnd = 0; const locs = {};
    const fail = (code, at) => { const e = new Error(code); e.code = code; e.at = at == null ? i : at; throw e; };
    const ws = () => { while (i < s.length && " \t\n\r".includes(s[i])) i++; };
    const quoteErr = c => { if ("“”„«»".includes(c)) fail("comillasraras"); if (c === "'" || c === "‘" || c === "’") fail("comillassimples"); };
    function str_() {
      const a = i; i++; let o = "";
      while (true) {
        if (i >= s.length || s[i] === "\n") fail("comillas", a);
        const c = s[i];
        if (c === '"') { i++; return o; }
        if (c === "\\") { const n = s[i + 1]; const m = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };
          if (n in m) { o += m[n]; i += 2; continue; }
          if (n === "u" && /^[0-9a-fA-F]{4}$/.test(s.substr(i + 2, 4))) { o += String.fromCharCode(parseInt(s.substr(i + 2, 4), 16)); i += 6; continue; }
          fail("escape"); }
        o += c; i++;
      }
    }
    function value(path) {
      ws(); if (i >= s.length) fail("fin");
      locs[path] = lc(i).line;
      const c = s[i]; let v;
      if (c === "{") v = obj(path); else if (c === "[") v = arr(path); else if (c === '"') v = str_();
      else if (c === "-" || (c >= "0" && c <= "9")) { const re = /-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/y; re.lastIndex = i; const m = re.exec(s); if (!m) fail("valor"); i += m[0].length; v = +m[0]; }
      else if (s.startsWith("true", i)) { i += 4; v = true; } else if (s.startsWith("false", i)) { i += 5; v = false; } else if (s.startsWith("null", i)) { i += 4; v = null; }
      else { quoteErr(c); fail("valor"); }
      prevEnd = i; return v;
    }
    function obj(path) {
      i++; const o = {}; ws(); if (s[i] === "}") { i++; return o; }
      while (true) {
        ws(); if (i >= s.length) fail("fin");
        if (s[i] === "}") fail("comasobra");
        if (s[i] !== '"') { quoteErr(s[i]); fail("clave"); }
        const k = str_(); ws();
        if (s[i] !== ":") fail(i >= s.length ? "fin" : "dospuntos");
        i++; o[k] = value(path === "/" ? "/" + k : path + "/" + k); ws();
        if (s[i] === ",") { i++; continue; }
        if (s[i] === "}") { i++; return o; }
        fail(i >= s.length ? "fin" : "coma", prevEnd);
      }
    }
    function arr(path) {
      i++; const a = []; ws(); if (s[i] === "]") { i++; return a; }
      while (true) {
        ws(); if (i >= s.length) fail("fin");
        if (s[i] === "]") fail("comasobra");
        a.push(value((path === "/" ? "" : path) + "/" + a.length)); ws();
        if (s[i] === ",") { i++; continue; }
        if (s[i] === "]") { i++; return a; }
        fail(i >= s.length ? "fin" : "coma", prevEnd);
      }
    }
    try {
      ws(); if (i >= s.length) fail("vacio");
      const v = value("/"); ws(); if (i < s.length) fail("sobra");
      return { ok: true, value: v, locs };
    } catch (e) {
      if (!e.code) throw e;
      const at = Math.min(e.at, Math.max(0, s.length - 1)), p = e.code === "fin" || e.code === "vacio" ? lc(Math.max(0, s.replace(/\s+$/, "").length - 1)) : lc(at);
      const near = (s.split("\n")[p.line - 1] || "").trim().slice(0, 70);
      return { ok: false, error: { code: e.code, line: p.line, col: p.col, near } };
    }
  }
  const lineaDe = (locs, path) => (locs && locs[path]) || 0;

  /* ===================== 2. celdas ===================== */
  function celdas(linea, sep) {
    const l = String(linea == null ? "" : linea);
    const cut = d => l.split(d).map(str);
    if (sep === "tab") return cut("\t"); if (sep === ";") return cut(";"); if (sep === ",") return cut(","); if (sep === "=") return cut("=");
    if (sep === "-") return l.split(/\s+[-–—]\s+/).map(str);
    if (l.includes("\t")) return cut("\t");
    if (l.includes(";")) return cut(";");
    if (/\s=\s/.test(l)) return l.split(/\s=\s/).map(str);
    if (/\s[-–—]\s/.test(l)) return l.split(/\s+[-–—]\s+/).map(str);
    return [str(l)];
  }
  const lineas = texto => String(texto == null ? "" : texto).replace(/\r/g, "").split("\n").map((l, k) => ({ l, n: k + 1 })).filter(x => x.l.trim() && !/^\s*(#|\/\/)/.test(x.l));
  function partirArt(w) { const m = String(w || "").match(/^(el|la|los|las)\s+(.+)$/i); return m ? { art: m[1].toLowerCase(), w: m[2].trim() } : { art: "", w: str(w) }; }
  /* nombre de archivo de imagen → palabra («el_perro-2.png» → art «el», palabra «perro») */
  function palabraDeArchivo(nombre) {
    const s = String(nombre || "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/\s*\(\d+\)$/, "").replace(/[-_ ]\d+$/, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
    return partirArt(s);
  }

  /* ===================== 3. Flashcards desde JSON ===================== */
  const KF = { imagen: "img", image: "img", img: "img", pilt: "img", articulo: "art", "artículo": "art", art: "art", silabas: "syl", "sílabas": "syl", syl: "syl" };
  function flashDeJSON(j, locs) {
    const out = { titulo: "", desc: "", idiomas: [], tarjetas: [], errores: [], avisos: [] };
    let lista = null, base = "";
    if (Array.isArray(j)) { lista = j; base = ""; }
    else if (isObj(j)) {
      out.titulo = str(j.titulo || j.title || j.nombre || j.name); out.desc = str(j.descripcion || j["descripción"] || j.desc || j.description);
      out.idiomas = (Array.isArray(j.idiomas) ? j.idiomas : Array.isArray(j.langs) ? j.langs : []).map(x => str(x).toLowerCase()).filter(Boolean);
      for (const k of ["tarjetas", "palabras", "cards", "items", "vocabulario"]) if (Array.isArray(j[k])) { lista = j[k]; base = "/" + k; break; }
    }
    if (!lista) { out.errores.push({ line: lineaDe(locs, "/"), code: "sinTarjetas" }); return out; }
    if (!out.idiomas.length) { const seen = []; lista.forEach(t => { if (isObj(t)) Object.keys(t).forEach(k => { const kk = k.toLowerCase(); if (!KF[kk] && !seen.includes(kk)) seen.push(kk); }); }); out.idiomas = seen.length ? seen : ["es", "et"]; }
    lista.forEach((t, n) => {
      const line = lineaDe(locs, base + "/" + n), c = { v: {}, art: "", syl: "", imagen: "" };
      if (typeof t === "string") t = celdas(t, "auto");
      if (Array.isArray(t)) t.forEach((x, k) => { const id = out.idiomas[k]; if (id && str(x)) c.v[id] = str(x); });
      else if (isObj(t)) Object.entries(t).forEach(([k, x]) => { const kk = k.toLowerCase(), f = KF[kk];
        if (f === "img") c.imagen = str(x); else if (f === "art") c.art = str(x).toLowerCase(); else if (f === "syl") c.syl = str(x);
        else if (x != null && typeof x !== "object" && str(x)) { if (!out.idiomas.includes(kk)) out.idiomas.push(kk); c.v[kk] = str(x); } });
      else { out.errores.push({ n: n + 1, line, code: "tarjetaMal" }); return; }
      const es = out.idiomas.includes("es") ? "es" : out.idiomas[0];
      if (es && c.v[es] && !c.art) { const p = partirArt(c.v[es]); if (p.art && es === "es") { c.art = p.art; c.v[es] = p.w; } }
      if (!Object.keys(c.v).length) { out.errores.push({ n: n + 1, line, code: "sinTexto" }); return; }
      out.tarjetas.push(c);
    });
    return out;
  }

  /* ===================== 4–6. Preguntas (14B) ===================== */
  const VF_SI = ["v", "verdadero", "verdad", "true", "t", "si", "sí", "1", "õige", "jah", "yes", "y", "c", "cierto"], VF_NO = ["f", "falso", "false", "no", "0", "vale", "ei", "n"];
  const vfDe = x => { const v = str(x).toLowerCase(); return VF_SI.includes(v) ? true : VF_NO.includes(v) ? false : null; };
  const lista = v => (Array.isArray(v) ? v : v == null || v === "" ? [] : String(v).split("|")).map(str).filter(Boolean);
  const parDe = x => { if (Array.isArray(x)) return { a: str(x[0]), b: str(x[1]) }; if (isObj(x)) return { a: str(x.a), b: str(x.b) };
    const m = String(x || "").split(/\s*(?:=|→|->|⇒)\s*/); return m.length >= 2 ? { a: str(m[0]), b: str(m.slice(1).join("=")) } : { a: str(x), b: "" }; };
  /* una línea pegada (ya en celdas) → pregunta del tipo */
  function deCeldas(c, tipo, opc) {
    const q = { tipo }, a = c[0] || "", rest = c.slice(1).filter(Boolean);
    switch (tipo) {
      case "auto": { const p = partirArt(a); q.palabra = { es: p.w }; if (p.art) q.palabra.art = p.art; ["et", "en", "ru"].forEach((l, k) => { if (c[k + 1]) q.palabra[l] = c[k + 1]; }); q.texto = p.w; break; }
      case "elegir": case "elegir_audio": q.texto = a; if (c[1]) q.correcta = lista(c[1]); q.incorrectas = c.slice(2).filter(Boolean); if (!q.incorrectas.length) q.auto_incorrectas = true; if (tipo === "elegir_audio") q.media = { aud: "tts" }; break;
      case "vf": { q.texto = a; const v = c.length > 1 ? vfDe(c[1]) : null; if (v != null) q.vf = v; break; }
      case "intrusa": q.texto = opc && opc.enunciado || ""; q.correcta = a ? [a] : []; q.incorrectas = rest; break;
      case "hueco": q.texto = a; if (rest.length) q.incorrectas = rest; break;
      case "traduce": q.texto = a; if (c[1]) q.correcta = lista(c[1]); q.idioma = (opc && opc.idioma) || "et"; break;
      case "escribe": if (c.length > 1) { q.texto = a; q.correcta = lista(c[1]); } else q.correcta = lista(a); break;      // 3A-0: «enunciado ; válida | otra» o solo la respuesta
      case "ahorcado": q.texto = a; if (c[1]) q.pista = c[1]; break;
      case "clasifica": q.texto = a; if (c[1]) q.grupo = c[1]; break;
      case "relaciona": q.pares = c.filter(Boolean).map(parDe).filter(p => p.a || p.b); break;
      default: q.texto = a; if (c[1]) q.texto_et = c[1];                        // ordena, letras, anagrama, dictado, voz
    }
    if (tipo === "intrusa" && !q.texto) delete q.texto;
    return q;
  }
  const faltas = q => QM ? QM.validar(q).filter(e => !(q.tipo === "intrusa" && e === "texto")) : [];
  const terminar = qs => qs.map((q, k) => QM ? QM.normalizar(Object.assign({}, q, { pos: k })) : Object.assign({}, q, { pos: k }));     // sin «tiempo» = el del set
  /* Clasifica admite también «TENER: fiebre, frío, hambre» y bloques «TENER:» + una palabra por línea */
  function preguntasDeTexto(texto, tipo, opc) {
    opc = opc || {}; const out = { qs: [], grupos: [], errores: [] }, sep = opc.sep || "auto";
    const addG = g => { g = str(g); if (g && !out.grupos.some(x => x.toLowerCase() === g.toLowerCase())) out.grupos.push(g); return out.grupos.find(x => x.toLowerCase() === g.toLowerCase()) || g; };
    let grupoAbierto = "";
    for (const { l, n } of lineas(texto)) {
      if (tipo === "clasifica") {
        const m = l.match(/^\s*([^:;\t=]{1,40}?)\s*:\s*(.*)$/);
        if (m && !l.includes(";") && !l.includes("\t")) {
          const g = addG(m[1]); if (!m[2].trim()) { grupoAbierto = g; continue; }
          grupoAbierto = ""; m[2].split(/[,;]/).map(str).filter(Boolean).forEach(w => out.qs.push({ tipo, texto: w, grupo: g, _n: n }));
          continue;
        }
        const c = celdas(l, sep);
        if (c.length < 2 && grupoAbierto) { c.push(grupoAbierto); }
        const q = deCeldas(c, tipo, opc); if (q.grupo) q.grupo = addG(q.grupo); q._n = n; out.qs.push(q); continue;
      }
      const q = deCeldas(celdas(l, tipo === "relaciona" ? ";" : sep), tipo, opc); q._n = n; out.qs.push(q);
    }
    return revisar(out, opc);
  }
  function revisar(out, opc) {
    const ok = [];
    out.qs.forEach((q, k) => { const f = faltas(q); if (f.length) out.errores.push({ line: q._n || 0, n: k + 1, faltan: f, texto: q.texto || (q.pares && q.pares[0] && q.pares[0].a) || "" }); else ok.push(q); });
    out.total = out.qs.length; out.qs = terminar(ok.map(q => { const o = Object.assign({}, q); delete o._n; return o; }));
    return out;
  }
  /* CSV/Excel: con cabecera de claves (tipo, texto, correcta, incorrectas…) o columnas como el pegado */
  const KQ = { tipo: "tipo", type: "tipo", texto: "texto", text: "texto", pregunta: "texto", enunciado: "texto", palabra: "texto", elemento: "texto", frase: "texto",
    texto_et: "texto_et", texto_en: "texto_en", texto_ru: "texto_ru", expl_et: "expl_et", expl_en: "expl_en", expl_ru: "expl_ru", correcta: "correcta", respuesta: "correcta", correctas: "correcta", incorrectas: "incorrectas", incorrecta: "incorrectas", distractores: "incorrectas",
    grupo: "grupo", group: "grupo", vf: "vf", "verdadero/falso": "vf", pista: "pista", hint: "pista", pares: "pares", pareja: "pares", idioma: "idioma", tiempo: "tiempo", time: "tiempo",
    imagen: "imagen", image: "imagen", expl: "expl", explicacion: "expl", "explicación": "expl", puntos: "puntos", tildes: "tildes", barajar: "barajar", traduccion: "correcta", "traducción": "correcta",
    auto_incorrectas: "auto_incorrectas", opciones: "opciones", modo: "modo", idioma_o: "idioma_o", voz: "voz", audio: "audio", et: "et", en: "en", ru: "ru", art: "art", "artículo": "art", articulo: "art", syl: "syl", "sílabas": "syl", silabas: "syl", gap: "gap",
    otras: "otras", "otras válidas": "otras", "otras validas": "otras", compara: "compara", comparar: "compara", contiene: "contiene",
    formas: "formas", nletras: "nletras", preg: "preg", pregunta_en: "preg", vf_modo: "vf_modo", falsas_de: "falsas_de", pista_letras: "pista_letras", grupos_q: "grupos_q" };      // b5      // 14D: otras respuestas válidas y «Es exactamente / Contiene»      // 14C: lo que exporta la app
  const keyQ = h => { const k = str(h).toLowerCase().replace(/\s*\d+$/, ""); return KQ[k] || null; };
  function preguntasDeFilas(filas, tipo, opc) {
    opc = opc || {}; filas = (filas || []).map(r => (r || []).map(str)).filter(r => r.some(Boolean));
    if (!filas.length) return { qs: [], grupos: [], errores: [], total: 0 };
    const hk = filas[0].map(keyQ);
    if (hk.filter(Boolean).length >= 1 && (hk.includes("texto") || hk.includes("tipo") || hk.includes("pares"))) {
      const out = { qs: [], grupos: [], errores: [] };
      filas.slice(1).forEach((r, k) => { const o = {}; hk.forEach((key, c) => { if (!key || !r[c]) return; if (key === "incorrectas" || key === "pares") (o[key] = o[key] || []).push(...(key === "pares" ? r[c].split(";").map(parDe) : lista(r[c]))); else o[key] = r[c]; });
        const q = deObj(o, tipo, opc); q._n = k + 2; if (q.tipo === "clasifica" && q.grupo && !out.grupos.includes(q.grupo)) out.grupos.push(q.grupo); out.qs.push(q); });
      return revisar(out, opc);
    }
    return preguntasDeTexto(filas.map(r => r.join("\t")).join("\n"), tipo, Object.assign({}, opc, { sep: "tab" }));
  }
  /* pregunta del JSON / de una fila con cabecera → modelo */
  function deObj(o, tipoDef, opc) {
    const q = {}, tipo = str(o.tipo || o.type || tipoDef || "elegir").toLowerCase();
    q.tipo = tipo === "eleccion" || tipo === "opcion" ? "elegir" : tipo === "verdaderofalso" || tipo === "v/f" ? "vf" : tipo;
    ["texto", "texto_et", "texto_en", "texto_ru", "expl_et", "expl_en", "expl_ru", "grupo", "pista", "expl", "idioma", "idioma_o", "tildes", "opciones", "modo"].forEach(k => { if (o[k] != null && o[k] !== "") q[k] = str(o[k]); });
    if (o.otras != null && o.otras !== "") q.otras = lista(o.otras);                                    // 14D
    /* b5 (fase14-b6.md §3): formas del 🎲, «mostrar cuántas letras», pregunta en texto/imagen/audio, V/F con la palabra, Clasifica con grupos, Escucha y repite */
    if (q.tipo === "voz_repite" || q.tipo === "escucha_repite") { q.tipo = "voz"; q.modo = "repite"; }
    if (q.tipo === "escucha_elige") q.tipo = "elegir_audio"; if (q.tipo === "escucha_escribe") q.tipo = "dictado"; if (q.tipo === "serpiente") q.tipo = "letras";
    if (o.formas != null && o.formas !== "") q.formas = lista(o.formas);
    ["preg", "vf_modo", "falsas_de"].forEach(k => { if (o[k] != null && o[k] !== "") q[k] = str(o[k]); });
    ["nletras", "pista_letras"].forEach(k => { if (o[k] != null && o[k] !== "") q[k] = !(o[k] === false || o[k] === "false" || o[k] === "no" || o[k] === 0 || o[k] === "0"); });
    if (o.grupos_q != null) { let G = o.grupos_q; if (typeof G === "string") { try { G = JSON.parse(G); } catch (e) { G = null; } }
      if (Array.isArray(G)) q.grupos_q = G.map(g => isObj(g) ? { g: str(g.g || g.grupo || g.nombre), items: (Array.isArray(g.items || g.elementos) ? (g.items || g.elementos) : lista(g.items || g.elementos || "")).map(x => isObj(x) ? { t: str(x.t || x.texto) } : { t: str(x) }) } : null).filter(Boolean); }
    else if (isObj(o.grupos) && q.tipo === "clasifica") q.grupos_q = Object.entries(o.grupos).map(([g, L]) => ({ g: str(g), items: lista(L).map(x => ({ t: x })) }));
    if (o.contiene != null && o.contiene !== "") q.contiene = lista(o.contiene);                        // 3A-0: ⌨ Escribe
    if (o.compara != null && o.compara !== "") { const c = str(o.compara).toLowerCase(); q.compara = /^cont/.test(c) ? "contiene" : /^exac/.test(c) ? "exacta" : undefined; if (!q.compara) delete q.compara; }
    if (o.correcta != null) q.correcta = lista(o.correcta); if (o.correctas != null) q.correcta = (q.correcta || []).concat(lista(o.correctas));
    if (o.incorrectas != null) q.incorrectas = lista(o.incorrectas);
    if (o.auto_incorrectas && o.auto_incorrectas !== "false" && o.auto_incorrectas !== "no") q.auto_incorrectas = true;
    if ((q.tipo === "elegir" || q.tipo === "elegir_audio") && !(q.incorrectas || []).length) q.auto_incorrectas = true;
    if (o.vf != null && o.vf !== "") { const v = typeof o.vf === "boolean" ? o.vf : vfDe(o.vf); if (v != null) q.vf = v; }
    if (q.tipo === "vf" && q.vf == null && q.correcta && q.correcta.length) { const v = vfDe(q.correcta[0]); if (v != null) { q.vf = v; delete q.correcta; } }      // V/F escrito en «correcta»
    if (o.pares != null) q.pares = (Array.isArray(o.pares) ? o.pares : String(o.pares).split(";")).map(x => {       // 3A-0: imagen de cada lado por su nombre (imagen_a / imagen_b)
      const p = parDe(x); if (isObj(x) && opc && opc.img) ["a", "b"].forEach(k => { const n = str(x["imagen_" + k]); if (!n) return; const id = opc.img(n); if (id) p["i" + k] = id; else (opc._sinImg = opc._sinImg || []).push(n); if (!p[k]) p[k] = n; });
      return p; }).filter(p => p.a || p.b);
    if (o.tiempo != null && o.tiempo !== "") q.tiempo = +o.tiempo;
    if (o.puntos != null && o.puntos !== "") q.puntos = o.puntos === "jefe" ? "jefe" : +o.puntos;
    if (o.barajar != null && o.barajar !== "") q.barajar = o.barajar === true || o.barajar === "true" || o.barajar === "sí" || o.barajar === 1;
    if (q.tipo === "auto") { const w = isObj(o.palabra) ? Object.assign({}, o.palabra) : {}; if (!w.es && q.texto) { const p = partirArt(q.texto); w.es = p.w; if (p.art && !w.art) w.art = p.art; } ["et", "en", "ru", "art", "syl", "gap"].forEach(k => { if (o[k] != null && o[k] !== "" && !w[k]) w[k] = str(o[k]); }); if (q.pista && !w.hint) { w.hint = q.pista; delete q.pista; } q.palabra = w; q.texto = w.es || q.texto || ""; }
    if (q.tipo === "traduce" && !q.idioma) q.idioma = (opc && opc.idioma) || "et";
    const img = str(o.imagen || o.image || o.img), aud = o.audio;
    if (img) { const id = opc && opc.img ? opc.img(img) : ""; q.media = Object.assign({}, q.media, id ? { img: id, imgM: true } : {}); if (!id && opc) (opc._sinImg = opc._sinImg || []).push(img); }
    if (aud === true || aud === "tts" || q.tipo === "elegir_audio") q.media = Object.assign({}, q.media, { aud: typeof aud === "string" && aud && aud !== "tts" ? aud : "tts" });
    if (o.voz != null && str(o.voz)) q.media = Object.assign({}, q.media, { voz: str(o.voz) });
    return q;
  }
  /* §3.8: {titulo, descripcion, creacion, tipo, tiempo, grupos, portada, preguntas:[…]} · plantilla: creacion = clave de plantilla + palabras/items */
  function setDeJSON(j, locs, opc) {
    opc = Object.assign({}, opc || {}); const out = { set: {}, qs: [], grupos: [], errores: [], avisos: [], plantilla: null, items: [] };
    let L = null, base = "";
    if (Array.isArray(j)) { L = j; base = ""; }
    else if (isObj(j)) {
      const s = out.set; s.titulo = str(j.titulo || j.title || j.nombre); s.desc = str(j.descripcion || j["descripción"] || j.desc);
      s.creacion = str(j.creacion || j["creación"] || "manual").toLowerCase(); if (j.tipo) s.tipo = str(j.tipo).toLowerCase(); if (j.tiempo != null && j.tiempo !== "") s.tiempo = +j.tiempo;
      if (j.portada) s.portada = str(j.portada);
      out.grupos = (Array.isArray(j.grupos) ? j.grupos : []).map(str).filter(Boolean);
      for (const k of ["preguntas", "questions", "items", "palabras", "tarjetas"]) if (Array.isArray(j[k])) { L = j[k]; base = "/" + k; break; }
      if (s.creacion && s.creacion !== "manual") {
        const pl = (opc.plantillas || []).find(x => x === s.creacion || x === s.creacion.replace(/\s+/g, ""));
        if (!pl) out.errores.push({ line: lineaDe(locs, "/creacion"), code: "plantilla", texto: s.creacion });
        else { out.plantilla = pl; (L || []).forEach((x, n) => { const line = lineaDe(locs, base + "/" + n);
          if (typeof x === "string") { const c = celdas(x, "auto"); out.items.push({ a: c[0] || "", b: c[1] || "" }); return; }
          if (Array.isArray(x)) { out.items.push({ a: str(x[0]), b: str(x[1]) }); return; }
          if (!isObj(x)) { out.errores.push({ n: n + 1, line, code: "tarjetaMal" }); return; }
          const it = { a: str(x.a != null ? x.a : x.texto != null ? x.texto : x.palabra), b: str(x.b != null ? x.b : x.correcta != null ? lista(x.correcta)[0] : x.traduccion || x.pareja || "") };
          if (x.grupo != null) { const g = str(x.grupo); if (!out.grupos.includes(g)) out.grupos.push(g); it.g = out.grupos.indexOf(g); }
          const im = str(x.imagen || x.img); if (im) { const id = opc.img ? opc.img(im) : ""; if (id) it.img = id; else (opc._sinImg = opc._sinImg || []).push(im); }
          if (!it.a && !it.b && !it.img) { out.errores.push({ n: n + 1, line, code: "sinTexto" }); return; }
          out.items.push(it); });
          if (opc._sinImg) out.avisos.push({ code: "sinImagen", lista: opc._sinImg });
          return out; }
      }
    }
    if (!L) { out.errores.push({ line: lineaDe(locs, "/"), code: "sinPreguntas" }); return out; }
    const tdef = out.set.tipo || opc.tipo || "elegir";
    L.forEach((x, n) => {
      const line = lineaDe(locs, base + "/" + n);
      if (typeof x === "string") x = { texto: x };
      if (!isObj(x)) { out.errores.push({ n: n + 1, line, code: "tarjetaMal" }); return; }
      const q = deObj(x, tdef, opc);
      if (QM && !QM.TIPOS.includes(q.tipo)) { out.errores.push({ n: n + 1, line, code: "tipo", texto: q.tipo }); return; }
      if (q.tipo === "clasifica" && q.grupo && !out.grupos.some(g => g.toLowerCase() === q.grupo.toLowerCase())) out.grupos.push(q.grupo);
      const f = faltas(q); if (f.length) { out.errores.push({ n: n + 1, line, faltan: f, texto: q.texto || "" }); return; }
      out.qs.push(q);
    });
    out.qs = terminar(out.qs); out.total = L.length;
    if (opc._sinImg) out.avisos.push({ code: "sinImagen", lista: opc._sinImg });
    return out;
  }

  /* formatos de pegado por tipo (los textos de ayuda están en i18n: impFmt_<tipo>) */
  const FORMATOS = {
    auto: "perro ; koer", elegir: "¿Qué animal ladra? ; el perro ; el gato ; la vaca", elegir_audio: "perro ; el perro ; el gato ; la vaca", vf: "El perro ladra ; V",
    intrusa: "el gato ; el lunes ; el martes ; el miércoles", hueco: "Yo [tengo/tenía] fiebre", ordena: "Yo tengo dolor_de_cabeza", letras: "perro", anagrama: "perro",
    traduce: "el perro ; koer | koera", escribe: "¿Cómo se dice «koer»? ; el perro | perro", dictado: "estoy resfriado", ahorcado: "perro ; koer", clasifica: "TENER: fiebre, frío, hambre\nESTAR: cansado, enfermo",
    relaciona: "perro = koer ; gato = kass ; vaca = lehm", voz: "Buenos días"
  };

  /* ===================== 7. Texto para ChatGPT ===================== */
  function textoChatGPT(lang) {
    const ej = `{
  "titulo": "Tener o estar",
  "descripcion": "Salud y estados · A2",
  "creacion": "manual",
  "tiempo": 20,
  "grupos": ["TENER", "ESTAR"],
  "preguntas": [
    { "tipo": "clasifica", "texto": "fiebre", "grupo": "TENER" },
    { "tipo": "elegir", "texto": "¿Qué es?", "imagen": "perro", "correcta": "el perro", "incorrectas": ["el gato", "el caballo", "el pájaro"] },
    { "tipo": "vf", "texto": "El perro ladra", "vf": true },
    { "tipo": "intrusa", "correcta": "el gato", "incorrectas": ["el lunes", "el martes", "el miércoles"] },
    { "tipo": "hueco", "texto": "Mañana [estoy/estaré] de vacaciones" },
    { "tipo": "hueco", "texto": "Yo [tengo] fiebre", "modo": "elegir", "incorrectas": ["estoy", "soy"] },
    { "tipo": "ordena", "texto": "Yo tengo dolor_de_cabeza", "tiempo": 30 },
    { "tipo": "letras", "texto": "resfriado" },
    { "tipo": "anagrama", "texto": "fiebre" },
    { "tipo": "traduce", "texto": "estoy cansado", "correcta": ["olen väsinud"], "idioma": "et", "idioma_o": "es" },
    { "tipo": "dictado", "texto": "estoy resfriado", "otras": ["estoy constipado"] },
    { "tipo": "ahorcado", "texto": "garganta", "pista": "kurk" },
    { "tipo": "relaciona", "pares": [ {"a": "la cabeza", "b": "pea"}, {"a": "la mano", "b": "käsi"}, {"a": "el pie", "b": "jalg"} ] },
    { "tipo": "voz", "texto": "Me duele la cabeza", "compara": "contiene" },
    { "tipo": "escribe", "texto": "", "imagen": "perro", "correcta": ["el perro"], "contiene": ["perro"] },
    { "tipo": "elegir_audio", "texto": "el perro", "correcta": "el perro", "incorrectas": ["el gato", "la vaca"] },
    { "tipo": "auto", "texto": "el perro", "et": "koer" },
    { "tipo": "auto", "texto": "la estantería [de libros]", "et": "raamaturiiul", "formas": ["ipick", "iwrite"] },
    { "tipo": "vf", "vf_modo": "palabra", "imagen": "gato", "correcta": "el gato" },
    { "tipo": "clasifica", "texto": "¿Tener o estar?", "grupos_q": [ {"g": "TENER", "items": ["fiebre", "tos"]}, {"g": "ESTAR", "items": ["cansado", "enfermo"]} ] },
    { "tipo": "voz", "modo": "repite", "texto": "me duele la garganta" }
  ]
}`;
    if (lang === "et") return `Koosta mulle hispaania keele õppimiseks küsimuste komplekt (VD Manager, JSON-vorming).
Teema: [TEEMA] · Tase: [nt A2] · Küsimuste arv: [nt 30] · Küsimuste tüübid: [nt clasifica, elegir]
Vasta AINULT kehtiva JSON-iga (topeltjutumärgid, ilma kommentaarideta), täpselt selle näite võtmetega:
${ej}
Tüübid (võti "tipo"): elegir · vf · intrusa · hueco · ordena · letras · anagrama · traduce · dictado · ahorcado · clasifica · relaciona · voz · elegir_audio · escribe · auto.
Reeglid: "correcta" võib olla mitu õiget vastust massiivina · "hueco": tühik nurksulgudes [nii] (mitu õiget: [tengo/tenía]) · "ordena": alakriips hoiab sõnad koos (dolor_de_cabeza) · "clasifica": iga element koos rühmaga, rühmad ka "grupos" all · "relaciona": 3–6 paari · "tiempo" sekundites (3–600, valikuline) · "imagen": pildi nimi hispaania keeles (valikuline) · "hueco" + "modo": "elegir" = õpilane valib lünga ja "incorrectas" vahel · "opciones": "imagen" (iga valik pildina) või "audio" (kuulatakse) · "voz": mida automaatne hääl ütleb (valikuline) · "otras": muud õiged vastused (dictado, anagrama, voz, traduce, hueco ühe lüngaga, auto) · "compara": "contiene" = õige, kui vastus sisaldab õiget vastust (vaikimisi täpselt sama; voz: sisaldab) · "escribe": õpilane kirjutab vastuse; "texto" võib olla tühi; "correcta" = täpselt sama, "contiene" = sisaldab · "relaciona": paaril võib olla pilt "imagen_a" / "imagen_b".
Uut: [nurksulgudes] = osa, mida ei pea kirjutama ("la estantería [de libros]") · "formas" küsimuses "auto": 🎲 vormid (ipick, iwrite, etes, gap, dict, match, odd, anagrama, serpiente, escucha…) · "vf_modo": "palabra" = juhuslikult õige või vale sõnaga "correcta" · "clasifica" koos "grupos_q": rühmad oma elementidega · "voz" koos "modo": "repite" = kuula ja korda.`;
    if (lang === "en") return `Create a set of questions for learning Spanish (VD Manager, JSON format).
Topic: [TOPIC] · Level: [e.g. A2] · Number of questions: [e.g. 30] · Question types: [e.g. clasifica, elegir]
Answer ONLY with valid JSON (double quotes, no comments), with exactly the keys in this example:
${ej}
Types (key "tipo"): elegir · vf · intrusa · hueco · ordena · letras · anagrama · traduce · dictado · ahorcado · clasifica · relaciona · voz · elegir_audio · escribe · auto.
Rules: "correcta" can be a list with several valid answers · "hueco": the gap in brackets [like this] (several valid ones: [tengo/tenía]) · "ordena": an underscore joins words in a single tile (dolor_de_cabeza) · "clasifica": each item with its group; the groups also go in "grupos" · "relaciona": 3 to 6 pairs · "tiempo" in seconds (3–600, optional) · "imagen": name of the image in Spanish (optional) · "hueco" with "modo": "elegir" = the student chooses between the gap and the "incorrectas" · "opciones": "imagen" (each option is shown as its image) or "audio" (it is heard) · "voz": what the automatic voice says (optional) · "otras": other valid answers (dictado, anagrama, voz, traduce, hueco with a single gap, auto) · "compara": "contiene" = valid if the answer contains a valid one (exact by default; in voz, contains) · "escribe": the student types the answer; "texto" can be empty; "correcta" = is exactly, "contiene" = contains it · "relaciona": each pair can have an image in "imagen_a" / "imagen_b".
New: [in brackets] = a part that doesn't have to be typed ("la estantería [de libros]") · "formas" in "auto": the 🎲 forms (ipick, iwrite, etes, gap, dict, match, odd, anagrama, serpiente, escucha…) · "vf_modo": "palabra" = true or false at random with the word in "correcta" · "clasifica" with "grupos_q": groups with their items · "voz" with "modo": "repite" = listen and repeat.
For a template (word search, crossword…): "creacion": "sopa" and "palabras": ["perro", "gato", …].`;
    return `Crea un set de preguntas para aprender español (VD Manager, formato JSON).
Tema: [TEMA] · Nivel: [p. ej. A2] · Número de preguntas: [p. ej. 30] · Tipos de pregunta: [p. ej. clasifica, elegir]
Responde SOLO con un JSON válido (comillas dobles, sin comentarios), con exactamente las claves de este ejemplo:
${ej}
Tipos (clave "tipo"): elegir · vf · intrusa · hueco · ordena · letras · anagrama · traduce · dictado · ahorcado · clasifica · relaciona · voz · elegir_audio · escribe · auto.
Reglas: "correcta" puede ser una lista con varias respuestas válidas · "hueco": el hueco entre corchetes [así] (varias válidas: [tengo/tenía]) · "ordena": el guion bajo une palabras en un solo trozo (dolor_de_cabeza) · "clasifica": cada elemento con su grupo; los grupos, también en "grupos" · "relaciona": de 3 a 6 parejas · "tiempo" en segundos (3–600, opcional) · "imagen": nombre de la imagen en español (opcional) · "hueco" con "modo": "elegir" = el alumno elige entre el hueco y las "incorrectas" · "opciones": "imagen" (cada opción se ve con su imagen) o "audio" (se escucha) · "voz": lo que dice la voz automática (opcional). · "otras": otras respuestas válidas (dictado, anagrama, voz, traduce, hueco de un solo hueco, auto) · "compara": "contiene" = vale si la respuesta contiene una válida (por defecto, exacta; en voz, contiene) · "escribe": el alumno escribe la respuesta; "texto" puede ir vacío; "correcta" = es exactamente, "contiene" = la contiene · "relaciona": cada pareja puede llevar imagen en "imagen_a" / "imagen_b"
Novedades: [entre corchetes] = parte que no hace falta escribir ("la estantería [de libros]") · "formas" en "auto": las formas del 🎲 (ipick, iwrite, etes, gap, dict, match, odd, anagrama, serpiente, escucha…) · "vf_modo": "palabra" = V o F al azar con la palabra de "correcta" · "clasifica" con "grupos_q": grupos con sus elementos · "voz" con "modo": "repite" = escucha y repite.
Para una plantilla (sopa de letras, crucigrama…): "creacion": "sopa" y "palabras": ["perro", "gato", …].`;
  }

  const api = { parseJSON, lineaDe, celdas, partirArt, palabraDeArchivo, flashDeJSON, preguntasDeTexto, preguntasDeFilas, setDeJSON, deObj, FORMATOS, textoChatGPT, LANGS, ARTS, version: 1 };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.VImport = api;
})(typeof window !== "undefined" ? window : globalThis);
