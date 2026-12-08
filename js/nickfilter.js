/* VD Manager · filtro de apodos (13.0). El mismo código en el navegador (window.VDNick) y en las pruebas (node: pruebas/test-apodos.js).
   Se usa en: apodo de la Historia, usuario al crear la cuenta y apodo de las salas en vivo (con la lista del profe).
   1) Red básica = la misma lista que las reglas de Firebase (students/$sid/nick), sobre el texto en minúsculas: lo que el servidor rechaza,
      la app también (así el alumno ve el aviso en vez de un error).
   2) Filtro ampliado (solo en la app): minúsculas, sin tildes (salvo ñ y ü), números y símbolos por letras (put4, j0der, $hit),
      letras cirílicas que parecen latinas (рuta), sin espacios ni signos (p.u.t.a), letras repetidas (puuuta), y palabras en ruso.
      Excepciones conocidas (computadora, disputa, diputado, shitake…) en el filtro ampliado; desde la 14.0 la red básica tampoco las bloquea.
   3) La moderación de verdad sigue siendo del profe: aviso 🆕 de apodo nuevo, borrar o fijar el apodo, bloquear. */
(function (root) {
  "use strict";
  /* 14.0 (AUD-008): sin falsos positivos con clases de caracteres (Firebase no admite lookahead): «puta/puto» no detrás de m/s/i (computadora,
     disputa, diputado, imputado), «shit» no seguido de a (shitake), «nazi» no seguido de r (Nazir). Sigue bloqueando hijoputa, puta, nazi, nazis, shit. */
  const BASIC = ["[^msi]put[ao]", "mierda", "joder", "coño", "polla", "cabron", "cabrón", "gilipollas", "imbecil", "imbécil", "subnormal", "maricon", "maricón", "zorra",
    "fuck", "shit[^a]", "bitch", "nigg", "hitler", "nazi[^r]", "raisk", "türa", "сука", "бля", "хуй", "хуе", "хуя", "пизд", "ебан", "ебат", "мудак", "cyka", "blyat", "blyad", "pizd"];
  /* palabras del filtro ampliado (ya normalizadas: sin tildes salvo ñ/ü; las letras dobles cuentan como mínimo: zorra ≠ zora) */
  const EXT = ["puta", "puto", "mierda", "joder", "coño", "polla", "cabron", "gilipollas", "imbecil", "subnormal", "maricon", "zorra", "pendejo", "follar", "cojones",
    "fuck", "fuk", "fck", "shit", "bitch", "nigg", "whore", "slut", "cunt", "hitler", "nazi", "raisk", "türa", "sitapea", "cyka", "blyat", "blyad", "pizd", "khuy", "mudak", "suka"];
  const CYR_EXT = ["сука", "бля", "хуй", "хуе", "хуя", "пизд", "ебан", "ебат", "мудак", "пидор", "гандон"];
  const ALLOW = ["computad", "computo", "disput", "reput", "imput", "amput", "diputa", "deputa", "shitak", "shiitak", "nazir", "nazira", "sukar", "yasuka", "kosuka"];
  const LEET = { "4": "a", "@": "a", "3": "e", "€": "e", "1": "i", "!": "i", "|": "i", "0": "o", "5": "s", "$": "s", "7": "t", "+": "t", "8": "b", "9": "g" };
  const LOOK = { "а": "a", "в": "b", "е": "e", "ё": "e", "к": "k", "м": "m", "н": "h", "о": "o", "р": "p", "с": "c", "т": "t", "у": "y", "х": "x", "і": "i" };
  const START = ["put[ao]"], END = ["shit", "nazi"];                                    // al principio / al final del apodo (Firebase solo admite ^ y $ en los extremos)
  const RULE = new RegExp(".*(" + BASIC.join("|") + ").*|^(" + START.join("|") + ").*|.*(" + END.join("|") + ")$");
  const label = x => (x.match(/put[ao]|shit|nazi/) || [x])[0];                          // «oputa» → «puta» (para el aviso)
  /* forma ampliada: minúsculas, sin tildes (ñ y ü se quedan), símbolos y cirílico parecido → letras latinas, solo letras */
  function norm(s) {
    let x = String(s || "").toLowerCase().replace(/ñ/g, "\u0001").replace(/ü/g, "\u0002").normalize("NFD").replace(/[̀-ͯ]/g, "");
    x = [...x].map(c => LEET[c] || LOOK[c] || c).join("");
    return x.replace(/\u0001/g, "ñ").replace(/\u0002/g, "ü").replace(/[^a-zñü]+/g, "");
  }
  const cyr = s => String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[^а-я]+/g, "");
  /* «zorra» → /z+o+r{2,}a+/ : admite letras repetidas (zorrrra) pero no menos de las que tiene (Zora pasa) */
  const pat = w => new RegExp(w.match(/(.)\1*/gu).map(g => g[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (g.length > 1 ? `{${g.length},}` : "+")).join(""), "u");
  const EXT_RX = EXT.map(w => [w, pat(w)]);
  const strip = (n, words) => words.reduce((a, w) => a.split(w).join("·"), n);
  /* → la palabra que lo bloquea, o "" si el apodo vale. extra = lista del profe (ya normalizada con V.letters o en bruto) */
  function hit(name, extra) {
    const raw = String(name || "").toLowerCase();
    const m = raw.match(RULE); if (m) return label(m[1] || m[2] || m[3]);                  // 1) red básica (= servidor)
    const n = strip(norm(name), ALLOW);
    for (const [w, rx] of EXT_RX) if (rx.test(n)) return w;                                // 2) filtro ampliado
    const c = cyr(name); for (const w of CYR_EXT) if (c.includes(w)) return w;
    for (const w0 of extra || []) { const w = norm(w0); if (w && (n.includes(w) || norm(name).includes(w))) return String(w0); }   // lista del profe
    return "";
  }
  const api = { BASIC, START, END, EXT, ALLOW, norm, hit, RULE };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.VDNick = api;
})(typeof window !== "undefined" ? window : globalThis);
