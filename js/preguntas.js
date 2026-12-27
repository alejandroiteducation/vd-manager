/* VD Manager · Modelo único de pregunta (Fase 14.0). Sin pantalla: lo usan la migración (js/sets.js) y, desde la 14B/14C,
   la importación, el editor de sets, los juegos y los deberes. Funciona en el navegador (window.QM) y en node (module.exports).

   UNA PREGUNTA (teachers/{t}/setq/{set}/{id}). Mismas claves que el JSON para importar (fase14.md §3.8):
     tipo              uno de TIPOS (abajo)
     texto             enunciado / palabra / frase · «hueco»: Yo [tengo/tenía] fiebre · «ordena»: dolor_de_cabeza = un solo trozo
     texto_et          enunciado en estonio (opcional) · v0.40-b6 (15E): también texto_en, texto_ru y la explicación en expl_et, expl_en, expl_ru:
                        el alumno las ve en el idioma de su interfaz, debajo del original
     tr                15E: [claves de las anteriores] puestas por la traducción automática y sin confirmar por el profesor (🤖)
     correcta          [respuestas válidas] (elegir, intrusa = la intrusa, traduce = traducciones válidas)
     incorrectas       [incorrectas] (elegir; intrusa = las demás del banco)       auto_incorrectas  true = las pone la app
     idioma            idioma de la respuesta en «traduce» (es, et, en, ru)
     vf                true/false («Verdadero/falso»)
     grupo             grupo del elemento («Clasifica»; los grupos están en la cabecera del set)
     pares             [{a, b, ia, ib}] («Relaciona», 3–6) · 3A-0: ia / ib = imagen elegida a mano para cada lado (texto = su nombre, opcional)
     contiene          3A-0 · «⌨ Escribe»: respuestas válidas que valen si la respuesta las CONTIENE (las de correcta, si es exactamente)
     imgc / imgi       3A-0 · Elegir, Elegir con audio e Intrusa: imagen elegida a mano para cada respuesta (alineadas con correcta / incorrectas)
     pista             texto de ayuda («Ahorcado»; también la imagen o el audio de media)
     expl              explicación tras contestar
     palabra           {es, art, syl, sylM, et, en, ru, gap, hint}: solo «auto» = la ficha de palabra de siempre (el juego genera la pregunta)
     media             {img, imgM, aud, voz, fc:{set, ficha}}   img = id de la biblioteca de imágenes · imgM = elegida a mano
                        (imgM sin img = «sin imagen» a propósito: la imagen automática no la rellena)
                        aud = "tts" (voz automática) o id de un audio grabado (teachers/{t}/auds) · voz = lo que lee la voz automática
                        (vacío = lo de cada tipo: el texto; en «Elegir con audio», la correcta) · fc = flashcard de la que salen imagen y palabra
     opciones          14C: cómo se ven las opciones: "imagen" | "audio" (vacío = texto) · Elegir, Elegir con audio, Intrusa; Relaciona: la izquierda
     modo              14C: "elegir" en «Rellena el hueco» (vacío = escribir); las opciones = las del hueco + incorrectas (o automáticas)
     idioma_o          14C: idioma del texto en «Traduce» (vacío = es si la respuesta no es en español; si no, et)
     otras             14D: otras respuestas válidas escritas a mano (Dictado, Anagrama, Voz, Traduce, Hueco de un solo hueco y 🎲)
     compara           14D: "contiene" = vale si la respuesta contiene una válida (palabras enteras) · "exacta" · vacío = lo del tipo
                        (Voz: contiene, como siempre; los demás: exacta)
     tiempo            vacío = el del set · 0 = sin límite · segundos (3A-0: libre, 3–600)
     barajar           true/false        puntos  1 | 2 | "jefe"        tildes  "exigir" | "avisar" | "no"
     pos               orden
     x                 campos antiguos que no tienen sitio (para no perder nada)
   Mayúsculas y signos se ignoran siempre al corregir (14C). */
(function (root) {
  "use strict";
  const TIPOS = ["auto", "elegir", "vf", "intrusa", "hueco", "ordena", "letras", "anagrama", "traduce", "dictado", "ahorcado", "clasifica", "relaciona", "voz", "elegir_audio", "escribe"];
  const ICO = { auto: "🎲", elegir: "🔘", vf: "✅", intrusa: "🕵", hueco: "🧩", ordena: "🔀", letras: "🔤", anagrama: "🔠", traduce: "🌍", dictado: "✍", ahorcado: "🪢", clasifica: "🗂", relaciona: "🔗", voz: "🗣", elegir_audio: "🔘🔊", escribe: "⌨" };
  /* qué partes usa cada tipo (además de las comunes: media, tiempo, barajar, puntos, tildes, expl, texto_et, pos) */
  const USA = {
    auto: ["palabra", "formas"], elegir: ["texto", "correcta", "incorrectas", "auto_incorrectas", "opciones", "imgc", "imgi", "preg", "auds_c", "auds_i", "falsas_de"], elegir_audio: ["texto", "correcta", "incorrectas", "auto_incorrectas", "opciones", "imgc", "imgi", "auds_c", "auds_i", "falsas_de"],
    vf: ["texto", "vf", "vf_modo", "correcta", "falsas_de"], intrusa: ["texto", "correcta", "incorrectas", "auto_incorrectas", "opciones", "imgc", "imgi"], hueco: ["texto", "modo", "incorrectas", "auto_incorrectas", "nletras"], ordena: ["texto"], letras: ["texto"], anagrama: ["texto", "pista"],
    traduce: ["texto", "correcta", "idioma", "idioma_o", "nletras"], dictado: ["texto"], ahorcado: ["texto", "pista"], clasifica: ["texto", "grupo", "grupos_q"], relaciona: ["pares", "opciones"], voz: ["texto", "modo", "pista_letras"], escribe: ["texto", "correcta", "contiene", "nletras"]
  };
  const COMUNES = ["media", "tiempo", "barajar", "puntos", "tildes", "expl", ...["texto", "expl"].flatMap(c => ["et", "en", "ru"].map(l => c + "_" + l)), "tr", "otras", "compara", "idioma", "pos", "x"];      // 3A-0: idioma = el de la respuesta (en Traduce, el de la traducción)
  /* v0.40-b6 (15E) · traducciones de enunciado y explicación. enIdioma sirve para cualquier objeto con «campo» y «campo_xx» (también Historia, Fase 18) */
  const TRAD_L = ["et", "en", "ru"], TRAD = ["texto", "expl"].flatMap(c => TRAD_L.map(l => c + "_" + l));
  const enIdioma = (o, campo, lang) => (o && TRAD_L.includes(lang) && str(o[campo + "_" + lang])) || "";
  /* ¿la traducción chiva la respuesta? («perro» → «koer» cuando hay que elegir «koer»). Solo si la respuesta no estaba ya en el enunciado original */
  const plano = s => " " + str(s).toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, " ").trim() + " ";
  const chiva = (orig, trad, claves) => { const a = plano(orig), b = plano(trad); return (claves || []).flat().some(c => { const k = plano(c); return k.trim().length >= 2 && b.includes(k) && !a.includes(k); }); };
  const PAL = ["es", "art", "syl", "sylM", "et", "en", "ru", "gap", "hint"];
  const LANGS = ["es", "et", "en", "ru"];
  const TILDES = ["exigir", "avisar", "no"];
  const OPCIONES = ["imagen", "audio"], MODOS = ["elegir", "repite"], COMPARA = ["exacta", "contiene"];      // b5: «repite» = 👂 Escucha y repite (voz)
  const PREG = ["texto", "imagen", "audio"], VFMODO = ["palabra", "frase"];          // b5: H8 pregunta de la Elección múltiple · H1 V/F automático
  /* 14D: tipos en los que el alumno escribe o dice la respuesta (otras válidas y «Es exactamente / Contiene») */
  const ESCRIBEN = ["auto", "hueco", "anagrama", "traduce", "dictado", "voz"];

  const str = v => v == null ? "" : String(v).trim();
  const list = v => (Array.isArray(v) ? v : v == null || v === "" ? [] : typeof v === "object" ? Object.values(v) : String(v).split("|")).map(str).filter(Boolean);
  const isObj = v => v && typeof v === "object" && !Array.isArray(v);
  const empty = v => v == null || v === "" || v === false || (Array.isArray(v) && !v.length) || (isObj(v) && !Object.keys(v).length);
  const clean = o => { for (const k of Object.keys(o)) if (empty(o[k])) delete o[k]; return o; };
  const num = v => { const n = Math.round(+v); return isFinite(n) ? n : null; };

  /* ---------- normalizar: forma canónica (sin vacíos, listas de verdad, números) ---------- */
  function normalizar(q0) {
    const q = Object.assign({}, q0 || {}), o = {};
    if (q.tipo === "voz_repite") { q.tipo = "voz"; q.modo = "repite"; }
    o.tipo = TIPOS.includes(q.tipo) ? q.tipo : "elegir";
    if (q.texto != null) o.texto = str(q.texto);
    TRAD.forEach(k => { if (q[k] != null) o[k] = str(q[k]); });
    if (q.tr) { const L = list(q.tr).filter(k => TRAD.includes(k) && o[k]); if (L.length) o.tr = [...new Set(L)]; }
    /* 3A-0: imágenes por respuesta alineadas con su lista (se limpian juntas) */
    const alin = (L0, I0) => { const L = Array.isArray(L0) ? L0 : L0 == null || L0 === "" ? [] : typeof L0 === "object" ? Object.values(L0) : String(L0).split("|"), I = Array.isArray(I0) ? I0 : isObj(I0) ? Object.values(I0) : [];
      const t = [], im = []; L.forEach((v, i) => { const x = str(v); if (x) { t.push(x); im.push(str(I[i])); } }); return [t, im.some(Boolean) ? im : []]; };
    [o.correcta, o.imgc] = alin(q.correcta, q.imgc); [o.incorrectas, o.imgi] = alin(q.incorrectas, q.imgi);
    if (q.contiene != null) o.contiene = list(q.contiene);
    if (q.auto_incorrectas) o.auto_incorrectas = true;
    if (LANGS.includes(q.idioma)) o.idioma = q.idioma;
    if (LANGS.includes(q.idioma_o)) o.idioma_o = q.idioma_o;
    if (OPCIONES.includes(q.opciones)) o.opciones = q.opciones;
    if (MODOS.includes(q.modo)) o.modo = q.modo;
    if (q.grupo != null) o.grupo = str(q.grupo);
    if (q.pares != null) o.pares = (Array.isArray(q.pares) ? q.pares : Object.values(q.pares || {})).map(p => Array.isArray(p) ? { a: str(p[0]), b: str(p[1]) } : clean({ a: str(p && p.a), b: str(p && p.b), ia: str(p && p.ia), ib: str(p && p.ib) })).map(p => Object.assign({ a: "", b: "" }, p)).filter(p => p.a || p.b || p.ia || p.ib);
    if (q.pista != null) o.pista = str(q.pista);
    if (q.expl != null) o.expl = str(q.expl);
    if (isObj(q.palabra)) { const w = {}; PAL.forEach(k => { if (k === "sylM") { if (q.palabra.sylM) w.sylM = true; } else if (q.palabra[k] != null) w[k] = str(q.palabra[k]); }); o.palabra = clean(w); }
    if (isObj(q.media)) { const m = {}; if (str(q.media.img)) m.img = str(q.media.img); if (q.media.imgM) m.imgM = true; if (str(q.media.aud)) m.aud = str(q.media.aud); if (str(q.media.voz)) m.voz = str(q.media.voz);
      if (isObj(q.media.fc) && str(q.media.fc.set)) m.fc = clean({ set: str(q.media.fc.set), ficha: str(q.media.fc.ficha) }); o.media = clean(m); }
    if (q.puntos === 2 || q.puntos === "2") o.puntos = 2; else if (q.puntos === "jefe") o.puntos = "jefe";
    if (TILDES.includes(q.tildes)) o.tildes = q.tildes;
    if (q.otras != null) o.otras = list(q.otras);
    if (COMPARA.includes(q.compara)) o.compara = q.compara;
    if (q.pos != null && num(q.pos) != null) o.pos = num(q.pos);
    /* v0.39-b5 (fase14-b6.md §5): campos nuevos */
    if (PREG.includes(q.preg)) o.preg = q.preg;
    { const al = L0 => (Array.isArray(L0) ? L0 : isObj(L0) ? Object.values(L0) : []).map(str); const n1 = (o.correcta || []).length, n2 = (o.incorrectas || []).length;
      if (q.auds_c) { const a = al(q.auds_c).slice(0, n1); if (a.some(Boolean)) o.auds_c = a; } if (q.auds_i) { const a = al(q.auds_i).slice(0, n2); if (a.some(Boolean)) o.auds_i = a; } }
    if (VFMODO.includes(q.vf_modo)) o.vf_modo = q.vf_modo;
    if (str(q.falsas_de)) o.falsas_de = str(q.falsas_de);
    if (q.grupos_q != null) { const G = (Array.isArray(q.grupos_q) ? q.grupos_q : Object.values(q.grupos_q || {})).map(g => clean({ g: str(g && g.g), img: str(g && g.img),
        items: (Array.isArray(g && g.items) ? g.items : Object.values((g && g.items) || {})).map(it => clean({ t: str(it && it.t), img: str(it && it.img) })).filter(it => it.t || it.img) })).filter(g => g.g || g.img || (g.items || []).length);
      if (G.length) o.grupos_q = G; }
    if (q.formas != null) { const F = list(q.formas).filter(f => !["tilde", "tipo", "clasif", "intrusa", "huecos"].includes(f)); /* v0.45-b2.2: las de tildes ya no existen */ if (F.length) o.formas = [...new Set(F)]; }
    if (isObj(q.x) && Object.keys(q.x).length) o.x = JSON.parse(JSON.stringify(q.x));
    clean(o);
    /* después de limpiar: valores que pueden ser false o 0 a propósito */
    if (q.tiempo !== undefined && q.tiempo !== null && q.tiempo !== "") { const t = num(q.tiempo); if (t != null && t >= 0) o.tiempo = t === 0 ? 0 : Math.max(3, Math.min(600, t)); }   // 0 = sin límite
    if (q.vf != null && q.vf !== "") o.vf = q.vf === true || q.vf === "true" || q.vf === "V" || q.vf === "v" || q.vf === 1;
    if (q.barajar != null && q.barajar !== "") o.barajar = !!q.barajar;
    if (q.nletras != null && q.nletras !== "") o.nletras = !!q.nletras;              // b5 (H4): «mostrar cuántas letras» (falso a propósito en el hueco)
    if (q.pista_letras != null && q.pista_letras !== "") o.pista_letras = !!q.pista_letras;      // b5: pista «p _ _ _ o» de Escucha y repite
    return o;
  }

  /* ---------- validar: lista de lo que falta (claves de texto qm_*) ---------- */
  const huecos = s => (String(s || "").match(/\[[^\]]+\]/g) || []).map(h => h.slice(1, -1).split("/").map(str).filter(Boolean));
  const letrasDe = s => Array.from(String(s || "").normalize("NFC")).filter(c => /\p{L}/u.test(c));
  const parOk = p => !!(p && (p.a || p.ia) && (p.b || p.ib));                 // 3A-0: cada lado con texto o imagen
  function validar(q0) {
    const q = normalizar(q0), e = [], u = USA[q.tipo] || [];
    if (q.tipo === "auto") { if (!(q.palabra && q.palabra.es)) e.push("palabra"); return e; }
    const conImg = !!(q.media && q.media.img);
    const clasN = q.tipo === "clasifica" && (q.grupos_q || []).length;                      // b5 (H6): Clasifica con grupos y elementos
    if (u.includes("texto") && !q.texto && q.tipo !== "intrusa" && q.tipo !== "escribe" && !(q.tipo === "elegir_audio" && q.media && q.media.aud) && !(q.tipo === "clasifica" && conImg) && !clasN && !(q.tipo === "vf" && q.vf_modo === "palabra") && !(q.tipo === "elegir" && q.preg === "imagen" && conImg)) e.push("texto");
    if (clasN && ((q.grupos_q || []).length < 2 || (q.grupos_q || []).reduce((a, g) => a + (g.items || []).length, 0) < 2)) e.push("grupo");
    if (q.tipo === "escribe" && !(q.correcta || []).length && !(q.contiene || []).length) e.push("correcta");
    if (["elegir", "elegir_audio", "intrusa", "traduce"].includes(q.tipo) && !q.correcta) e.push("correcta");
    if (q.tipo === "elegir" && q.texto && !q.imgc && !(q.opciones || []).length && (!q.preg || q.preg === "texto") && [].concat(q.correcta || []).some(c => plano(c) === plano(q.texto))) e.push("igual");      // fallo 64: la solución está en el enunciado
    if (["elegir", "elegir_audio"].includes(q.tipo) && !q.incorrectas && !q.auto_incorrectas) e.push("incorrectas");
    if (q.tipo === "intrusa" && (q.incorrectas || []).length < 2 && !q.auto_incorrectas) e.push("incorrectas");
    if (q.tipo === "vf" && q.vf_modo !== "palabra" && q.vf == null) e.push("vf");
    if (q.tipo === "vf" && q.vf_modo === "palabra" && !(q.correcta || []).length) e.push("correcta");      // b5 (H1): V/F con la palabra (V o F al azar)
    if (q.tipo === "hueco" && q.texto && !huecos(q.texto).length) e.push("hueco");
    if (["letras", "anagrama", "ahorcado"].includes(q.tipo) && q.texto && letrasDe(q.texto).length < 2) e.push("texto");
    if (q.tipo === "ordena" && q.texto && q.texto.split(/\s+/).length < 2) e.push("ordena");
    if (q.tipo === "clasifica" && !q.grupo && !clasN) e.push("grupo");
    if (q.tipo === "relaciona" && ((q.pares || []).filter(parOk).length < 3 || (q.pares || []).length > 6)) e.push("pares");
    if (q.tipo === "elegir_audio" && !(q.media && q.media.aud) && !q.texto) e.push("audio");
    if (q.tiempo != null && q.tiempo !== 0 && (q.tiempo < 3 || q.tiempo > 600)) e.push("tiempo");        // 3A-0 (F8): tiempo libre 3–600 s
    return e;
  }

  /* ---------- nueva pregunta de un tipo ---------- */
  /* b5: «voz_repite» (👂 Escucha y repite) no es un tipo de los datos: es 🗣 Voz con modo «repite» (lo admiten nueva, cambiarTipo y normalizar) */
  const ALIAS = { voz_repite: { tipo: "voz", modo: "repite" } };
  function nueva(tipo, base) {
    if (ALIAS[tipo]) return nueva(ALIAS[tipo].tipo, Object.assign({}, base || {}, { modo: ALIAS[tipo].modo }));
    const q = Object.assign({ tipo: TIPOS.includes(tipo) ? tipo : "elegir" }, base || {});
    if (q.tipo === "vf" && q.vf == null) q.vf = true;
    if (q.tipo === "traduce" && !q.idioma) q.idioma = "et";
    if (q.tipo === "auto" && !q.palabra) q.palabra = { es: "" };
    return normalizar(q);
  }

  /* ---------- cambiar de tipo conservando lo que encaja (§3.5) ---------- */
  function cambiarTipo(q0, tipo) {
    if (tipo === "voz_repite" || (tipo === "voz" && q0 && q0.tipo === "voz")) { const c = cambiarTipo(q0, "voz_"); if (tipo === "voz_repite") c.modo = "repite"; else delete c.modo; return normalizar(c); }
    if (tipo === "voz_") tipo = "voz";
    const q = normalizar(q0); if (!TIPOS.includes(tipo) || tipo === q.tipo) return q;
    const o = { tipo }; COMUNES.forEach(k => { if (q[k] !== undefined) o[k] = q[k]; });
    const w = q.palabra || {}, txt = q.texto || w.es || "", u = USA[tipo];
    if (tipo === "auto") { o.palabra = clean({ es: q.texto ? q.texto.replace(/\[([^\]/]+)[^\]]*\]/g, "$1").replace(/_/g, " ") : "", et: q.tipo === "traduce" && q.idioma === "et" ? (q.correcta || [])[0] : "" }); if (!o.palabra.es && q.pares) o.palabra.es = q.pares[0].a; return normalizar(o); }
    const PALABRA = ["letras", "anagrama", "ahorcado", "dictado", "voz"];
    if (u.includes("texto")) o.texto = q.tipo === "escribe" && PALABRA.concat("ordena").includes(tipo) ? (q.correcta || [])[0] || (q.contiene || [])[0] || "" : txt;
    if (tipo === "elegir" && q.tipo === "auto") o.texto = w.et || w.en || w.ru || "";      // fallo 64: el enunciado es la traducción, no la respuesta; sin traducción se queda vacío (pregunta incompleta)
    if (tipo === "escribe") {                                                 // ⌨ Escribe: lo que era la respuesta pasa a «Respuestas válidas»
      o.texto = PALABRA.includes(q.tipo) || q.tipo === "auto" ? "" : q.tipo === "hueco" ? txt.replace(/\[[^\]]*\]/g, "___") : q.texto || "";
      o.correcta = q.tipo === "auto" ? [((w.art ? w.art + " " : "") + (w.es || "")).trim()].filter(Boolean) : PALABRA.includes(q.tipo) ? [q.texto].filter(Boolean)
        : q.tipo === "hueco" ? (huecos(q.texto)[0] || []) : q.tipo === "clasifica" ? [q.grupo].filter(Boolean) : q.tipo === "relaciona" && q.pares && q.pares[0] ? [q.pares[0].b] : (q.correcta || []);
      if (q.otras) o.correcta = o.correcta.concat(q.otras);
      if (q.compara === "contiene") { o.contiene = o.correcta; delete o.correcta; }
      if (q.contiene) o.contiene = q.contiene;
      delete o.otras; delete o.compara;
      return normalizar(o);
    }
    if (q.tipo === "escribe" && u.includes("correcta") && !q.correcta && q.contiene) q.correcta = q.contiene;
    if (u.includes("correcta")) o.correcta = q.correcta || (q.tipo === "auto" ? [tipo === "traduce" ? w.et || w.en || "" : w.es || ""].filter(Boolean) : q.tipo === "hueco" ? huecos(q.texto)[0] : undefined);
    if (u.includes("incorrectas")) { o.incorrectas = q.incorrectas; if (tipo !== "hueco" && (q.auto_incorrectas || !q.incorrectas)) o.auto_incorrectas = true; if (tipo === "hueco" && q.modo === "elegir" && q.auto_incorrectas) o.auto_incorrectas = true; }
    if (u.includes("opciones") && q.opciones) o.opciones = q.opciones;
    if (u.includes("imgc") && q.imgc && o.correcta === q.correcta) o.imgc = q.imgc;
    if (u.includes("imgi") && q.imgi && o.incorrectas === q.incorrectas) o.imgi = q.imgi;
    if (u.includes("modo") && q.modo && (tipo === "hueco" ? q.modo === "elegir" : tipo === "voz" ? q.modo === "repite" : true)) o.modo = q.modo;
    ["preg", "falsas_de", "nletras", "grupos_q", "pista_letras", "vf_modo"].forEach(k => { if (u.includes(k) && q[k] != null) o[k] = q[k]; });      // b5
    if (u.includes("auds_c") && q.auds_c && o.correcta === q.correcta) o.auds_c = q.auds_c;
    if (u.includes("auds_i") && q.auds_i && o.incorrectas === q.incorrectas) o.auds_i = q.auds_i;
    if (tipo === "elegir_audio") delete o.preg;
    if (u.includes("idioma_o") && q.idioma_o) o.idioma_o = q.idioma_o;
    if (q.tipo === "traduce" && tipo !== "traduce" && !["escribe", "elegir", "elegir_audio", "intrusa"].includes(tipo)) { if (q.idioma_o && q.idioma_o !== "es") o.idioma = q.idioma_o; else delete o.idioma; }      // el texto de Traduce está en idioma_o
    if (tipo === "traduce") o.idioma = q.idioma || (w.et ? "et" : w.en ? "en" : "et");
    if (tipo === "vf") o.vf = q.vf != null ? q.vf : true;
    if (tipo === "grupo" || tipo === "clasifica") o.grupo = q.grupo;
    if (tipo === "ahorcado") o.pista = q.pista || w.et || w.hint || (q.texto_et || "");
    if (tipo === "anagrama" && (q.pista || w.et || w.hint)) o.pista = q.pista || w.et || w.hint;
    if (["letras", "anagrama", "ahorcado", "dictado", "voz"].includes(tipo) && q.tipo === "hueco" && huecos(txt).length) o.texto = tipo === "dictado" || tipo === "voz" ? txt.replace(/\[([^\]/]+)[^\]]*\]/g, "$1") : huecos(txt)[0][0];
    if (["letras", "anagrama", "ahorcado"].includes(tipo) && q.tipo === "relaciona" && q.pares && q.pares[0]) o.texto = q.pares[0].a;
    if (tipo === "relaciona") o.pares = q.pares || (q.tipo === "auto" && w.es ? [{ a: w.es, b: w.et || w.en || "" }] : q.correcta && q.texto ? [{ a: q.texto, b: q.correcta[0] }] : []);
    if (tipo === "hueco" && q.correcta && txt && !huecos(txt).length && txt.includes(q.correcta[0])) o.texto = txt.replace(q.correcta[0], "[" + q.correcta.join("/") + "]");
    if (tipo === "elegir_audio" && !(o.media && o.media.aud)) o.media = Object.assign({}, o.media, { aud: "tts" });
    if (q.tipo === "elegir_audio" && tipo !== "elegir_audio" && o.media && o.media.aud === "tts") { o.media = Object.assign({}, o.media); delete o.media.aud; }
    return normalizar(o);
  }

  /* ---------- fichas antiguas (Actividades: teachers/{t}/cards) ↔ modelo ---------- */
  const W_KEYS = ["es", "art", "syl", "sylM", "et", "en", "ru", "gap", "hint"], Q_KEYS = ["q", "a", "alt", "w1", "w2", "w3", "qet", "exp"];
  const TEXT = new Set([...W_KEYS, ...Q_KEYS, "img"].filter(k => k !== "sylM"));
  /* forma canónica de una ficha antigua (para comparar): sin vacíos, tm numérico, type explícito */
  function legacyCanon(c0) {
    const c = Object.assign({}, c0 || {}), o = { type: c.type === "q" ? "q" : "word" };
    for (const [k, v] of Object.entries(c)) { if (k === "type" || k === "id" || k === "_b") continue;
      if (k === "tm") { const t = num(v); if (t > 0) o.tm = t; continue; }
      if (k === "pos") { if (num(v) != null) o.pos = num(v); continue; }
      if (k === "sylM" || k === "imgM") { if (v) o[k] = true; continue; }
      if (typeof v === "string" || (typeof v === "number" && TEXT.has(k))) { const s = String(v).trim(); if (s) o[k] = s; continue; }
      if (!empty(v)) o[k] = v; }
    if (o.type === "q") {                                                        // lo que el juego antiguo trata igual: alt «a | b» = «a|b», w1–w3 sin huecos, a vacío + alt = primera alternativa
      const alts = list(o.alt); delete o.alt; if (!o.a && alts.length) o.a = alts.shift(); if (alts.length) o.alt = alts.join("|");
      const ws = [o.w1, o.w2, o.w3].map(str).filter(Boolean); delete o.w1; delete o.w2; delete o.w3; ws.forEach((v, i) => { o["w" + (i + 1)] = v; });
    }
    return o;
  }
  function deLegacy(c0, prev) {
    const c = legacyCanon(c0), q = {}, x = {}, mine = new Set(["type", "img", "imgM", "tm", "pos", ...(c.type === "q" ? Q_KEYS : W_KEYS)]);
    for (const [k, v] of Object.entries(c)) if (!mine.has(k)) x[k] = v;           // campos que no son de su tipo: se guardan aparte
    if (c.type === "q") {
      q.tipo = "elegir"; q.texto = c.q || "";
      q.correcta = [c.a, ...list(c.alt)].map(str).filter(Boolean);
      q.incorrectas = [c.w1, c.w2, c.w3].map(str).filter(Boolean);
      if (!q.incorrectas.length) q.auto_incorrectas = true;
      if (c.qet) q.texto_et = c.qet; if (c.exp) q.expl = c.exp;
    } else {
      q.tipo = "auto"; const w = {}; W_KEYS.forEach(k => { if (c[k] != null) w[k] = c[k]; }); q.palabra = w; q.texto = c.es || "";
    }
    if (c.img || c.imgM) q.media = clean({ img: c.img || "", imgM: !!c.imgM });
    if (c.tm) q.tiempo = c.tm;
    if (c.pos != null) q.pos = c.pos;
    if (Object.keys(x).length) q.x = x;
    const p = prev ? normalizar(prev) : null;
    if (p && aLegacyTipo(p.tipo) === c.type) {                                  // lo que la ficha antigua no sabe guardar, se conserva
      ["barajar", "puntos", "tildes", "opciones", "otras", "compara", "idioma", ...TRAD.filter(k => k !== "texto_et"), "tr"].forEach(k => { if (p[k] !== undefined) q[k] = p[k]; });
      if (p.tiempo === 0 && !c.tm) q.tiempo = 0;
      if (p.media && (p.media.aud || p.media.fc || p.media.voz)) q.media = clean(Object.assign({}, q.media, { aud: p.media.aud, fc: p.media.fc, voz: p.media.voz }));
      if (c.type === "q" && p.incorrectas && p.incorrectas.length > 3 && p.incorrectas.slice(0, 3).join("\n") === q.incorrectas.join("\n")) q.incorrectas = p.incorrectas;
      if (c.type === "q" && p.tipo === "elegir_audio") q.tipo = "elegir_audio";
    }
    return normalizar(q);
  }
  const aLegacyTipo = tipo => tipo === "auto" ? "word" : tipo === "elegir" || tipo === "elegir_audio" ? "q" : null;
  /* null = no se puede representar como ficha antigua (tipos nuevos de la 14C): los juegos antiguos no la ven */
  function aLegacy(q0) {
    const q = normalizar(q0), lt = aLegacyTipo(q.tipo); if (!lt) return null;
    const c = Object.assign({}, q.x || {});
    if (lt === "word") { c.type = "word"; const w = q.palabra || {}; W_KEYS.forEach(k => { if (w[k] != null && w[k] !== "") c[k] = w[k]; }); if (!c.es) c.es = q.texto || ""; }
    else { c.type = "q"; c.q = q.texto || ""; const r = q.correcta || []; if (r[0]) c.a = r[0]; if (r.length > 1) c.alt = r.slice(1).join("|");
      (q.incorrectas || []).slice(0, 3).forEach((v, i) => { c["w" + (i + 1)] = v; }); if (q.texto_et) c.qet = q.texto_et; if (q.expl) c.exp = q.expl; }
    if (q.media && q.media.img) c.img = q.media.img; if (q.media && q.media.imgM) c.imgM = true;
    if (q.tiempo > 0) c.tm = q.tiempo;
    if (q.pos != null) c.pos = q.pos;
    return legacyCanon(c);
  }
  /* comparación estable (claves ordenadas) */
  const stable = v => Array.isArray(v) ? "[" + v.map(stable).join(",") + "]" : isObj(v) ? "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + stable(v[k])).join(",") + "}" : JSON.stringify(v);
  const igualLegacy = (a, b) => stable(legacyCanon(a)) === stable(legacyCanon(b));

  /* ---------- v0.37.1 · respuestas con género (las usan QG.check en los juegos actuales y js/vq.js) ----------
     Una barra al final de la palabra = variante de género/número: aburrido/a → aburrido, aburrida · trabajador/a → trabajadora ·
     inglés/a → inglesa (la tilde de -és/-án/-ón se va) · cansados/as → cansadas · aburrida/o → aburrido. Palabras enteras a los dos lados
     (tengo/tenía, el/la) = cualquiera de las dos; el/la, los/las, un/una… también se pueden omitir (el/la estudiante → estudiante).
     Con números (24/7, 1/2) no se toca nada. */
  const ARTP = /^(el|la|los|las|un|una|unos|unas)$/i;
  const sinTildeFinal = w => w.replace(/([áéíóú])([ns])$/i, (m, v, c) => v.normalize("NFD").replace(/́/g, "").normalize("NFC") + c);
  function femenino(w, suf) {                                                    // null = no es una variante de género (son dos palabras)
    w = String(w || ""); const s = String(suf || "").toLowerCase(), n = w.length;
    if (!/\p{L}$/u.test(w)) return null;
    if (s === "a") {
      if (/[oe]$/i.test(w)) return n >= 3 ? w.slice(0, -1) + "a" : null;          // aburrido → aburrida · este → esta
      if (/[aáéíóúiu]$/i.test(w)) return null;
      return n >= 4 || /^un$/i.test(w) ? sinTildeFinal(w) + "a" : null;           // trabajador → trabajadora · inglés → inglesa · un → una (no «en/a»)
    }
    if (s === "as") return n >= 3 && /[oe]s$/i.test(w) ? w.slice(0, -2) + "as" : null;      // cansados → cansadas · ingleses → inglesas · los → las
    if (s === "o") return n >= 3 && /a$/i.test(w) ? w.slice(0, -1) + "o" : null;
    if (s === "os") return n >= 3 && /as$/i.test(w) ? w.slice(0, -2) + "os" : null;
    return null;
  }
  /* 14D (§2.31, opción A): con varias barras, el género es COHERENTE: todas las variantes en masculino o todas en femenino
     («los/as alumnos/as» → los alumnos · las alumnas, nunca «los alumnas»). Las palabras enteras (tengo/tenía) siguen libres. */
  const GART = { el: "la", los: "las", un: "una", unos: "unas" }, GART_F = { la: "el", las: "los", una: "un", unas: "unos" };
  /* v0.39-b5 (fase14-b6.md §3.6, H10): partes opcionales entre corchetes y artículo opcional.
     · «la estantería [de libros]» → se ve y se lee «la estantería de libros» (limpiar) y valen las 4 combinaciones; varios corchetes, todas.
     · o.art !== false: si una válida empieza por artículo (el, la, los, las, un, una, unos, unas · EN the, a, an), vale también sin él.
       Dictado y Hueco no lo usan (se escribe lo que se dicta / el hueco es la palabra). La forma «corta» (sin corchetes ni artículo) es la de las
       plantillas de letras (sopa, crucigrama, serpiente, ahorcado, anagrama). */
  const ART_ES = /^(el|la|los|las|un|una|unos|unas)\s+(?=\S)/i, ART_EN = /^(the|a|an)\s+(?=\S)/i;      // «a» en español es preposición: solo en inglés
  const artRe = l => l === "en" ? ART_EN : ART_ES;
  const limpiar = s => String(s ?? "").replace(/[\[\]]/g, "").replace(/\s+/g, " ").trim();
  const sinCorchetes = s => String(s ?? "").replace(/\s*\[[^\]]*\]\s*/g, " ").replace(/\s+/g, " ").trim();
  const sinArticulo = (s, l) => String(s ?? "").trim().replace(artRe(l), "");
  const corta = (s, l) => { const b = sinCorchetes(s), c = sinArticulo(b, l); return /\s/.test(c) ? b : c; };      // el artículo solo se quita de «artículo + palabra» (no de una frase)
  const articuloDe = (s, l) => { const m = String(s ?? "").trim().match(artRe(l)); return m ? m[1].toLowerCase() : ""; };
  function opcionales(s) {                                                    // [a] [b] → con y sin cada una (máx. 16)
    s = String(s ?? ""); if (!/\[[^\]]*\]/.test(s)) return [s];
    let outs = [""]; s.split(/(\[[^\]]*\])/).forEach(p => { const m = p.match(/^\[([^\]]*)\]$/); outs = [].concat(...outs.map(o => m ? [o + m[1], o] : [o + p])).slice(0, 16); });
    return [...new Set(outs.map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean))];
  }
  function variantes(s, o) {
    s = String(s ?? ""); o = o || {};
    const base = opcionales(s), out = [];
    base.forEach(b => variantesG(b, o).forEach(x => out.push(x)));
    if (o.art !== false && o.idioma !== "et" && o.idioma !== "ru") out.slice().forEach(x => { const y = sinArticulo(x, o.idioma); if (y && y !== x) out.push(y); });
    return [...new Set(out)];
  }
  function variantesG(s, o) {
    s = String(s ?? ""); if (!s.includes("/")) return [s];
    const toks = [];                                                           // {free:[…]} libre · {m:[…], f:[…]} variante de género
    for (const tk of s.split(/(\s+)/)) {
      let T = { free: [tk] };
      const m = tk.includes("/") && tk.match(/^([¿¡"'«(]*)(\S*?)([?!.,;:"'»)]*)$/u);
      if (m) {
        const [, a, core, z] = m, parts = core.split("/"), w = x => a + x + z;
        if (parts.length > 1 && parts.every(x => /\p{L}/u.test(x))) {
          T = null;
          if (parts.length === 2) {
            const p0 = parts[0].toLowerCase(), p1 = parts[1].toLowerCase(), f = femenino(parts[0], parts[1]);
            if (f) T = p1 === "a" || p1 === "as" ? { m: [w(parts[0])], f: [w(f)] } : { m: [w(f)], f: [w(parts[0])] };
            else if (GART[p0] === p1) T = { m: [w(parts[0]), ""], f: [w(parts[1]), ""] };
            else if (GART_F[p0] === p1) T = { m: [w(parts[1]), ""], f: [w(parts[0]), ""] };
          }
          if (!T) { T = { free: parts.map(w) }; if (parts.every(x => ARTP.test(x))) T.free.push(""); }
        }
      }
      toks.push(T);
    }
    const combos = g => { let outs = [""]; for (const T of toks) { const alts = T.free || T[g]; const nx = []; outs.forEach(p => alts.forEach(x => nx.push(p + x))); outs = nx.slice(0, 64); } return outs; };
    const all = toks.some(T => !T.free) ? [...combos("m"), ...combos("f")].slice(0, 64) : combos("m");
    const res = all.map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean);
    if (!o || o.literal !== false) res.push(s.trim());
    return [...new Set(res)];
  }
  /* huecos: [cansado/a] llega partido en «cansado» y «a» → cansado, cansada (y [en/a] sigue siendo «en» o «a») */
  function unirGenero(L) {
    const o = []; let last = null;
    (L || []).forEach(p => {
      const m = last != null && /^(a|as|o|os)$/i.test(p) ? String(last).match(/^(.*?)(\p{L}+)$/u) : null, f = m && femenino(m[2], p);
      if (f) o.push(m[1] + f); else { o.push(p); last = p; }
    });
    return [...new Set(o)];
  }

  /* 3A-0 → 3A: «preguntas a partir de palabras de Flashcards» pasa a la pieza común «leer de un set» (js/leerset.js); aquí queda el nombre de antes */
  function desdeFlashcards(words, tipo, o) { const LS = root.LEERSET || (typeof require !== "undefined" ? require("./leerset.js") : null); return LS.desdeFlashcards(words, tipo, o); }

  const api = { TRAD, TRAD_L, enIdioma, chiva, limpiar, sinCorchetes, sinArticulo, corta, articuloDe, opcionales, desdeFlashcards, TIPOS, ICO, USA, LANGS, ESCRIBEN, parOk, normalizar, validar, nueva, cambiarTipo, deLegacy, aLegacy, aLegacyTipo, legacyCanon, igualLegacy, stable, huecos, letrasDe, variantes, unirGenero, femenino, version: 2 };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.QM = api;
})(typeof window !== "undefined" ? window : globalThis);
