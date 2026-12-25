/* VD Manager · v0.44-b6.1 · Lo que el diccionario no trae: números (treinta y uno, 250…) y formas verbales del presente (hablo, a mí me gusta…).
   Solo lo usa el profesor al traducir: se carga con el diccionario (VDTr.formas), no al abrir la app. Funciona también en node.
   TRF.num(texto, de, a) → "" | texto · TRF.et(inf, {tipo, p, neg, num}) → estonio con su pronombre | "" · TRF.verbo(texto, pronombre, de, a, buscar) → [traducciones] · TRF.deriva(yo, lengua) → de «ma valmistan» sale toda la tabla. */
(function (root) {
  "use strict";
  const V = () => root.VERBOS || (typeof require !== "undefined" ? require("./verbos.js") : null);
  /* ======================= números 0 – 999 999 999 ======================= */
  const D = {
    es: { u: "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve".split(" "), d: "- - - treinta cuarenta cincuenta sesenta setenta ochenta noventa".split(" "), c: "- ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos".split(" ") },
    et: { u: "null üks kaks kolm neli viis kuus seitse kaheksa üheksa kümme".split(" ") },
    en: { u: "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), d: "- - twenty thirty forty fifty sixty seventy eighty ninety".split(" ") },
    ru: { u: "ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать".split(" "), d: "- - двадцать тридцать сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто".split(" "), c: "- сто двести триста четыреста пятьсот шестьсот семьсот восемьсот девятьсот".split(" ") }
  };
  const C3 = {                                                                        // 1 … 999
    es: n => n < 30 ? D.es.u[n] : n < 100 ? D.es.d[n / 10 | 0] + (n % 10 ? " y " + D.es.u[n % 10] : "") : n === 100 ? "cien" : D.es.c[n / 100 | 0] + (n % 100 ? " " + C3.es(n % 100) : ""),
    et: n => n <= 10 ? D.et.u[n] : n < 20 ? D.et.u[n - 10] + "teist" : n < 100 ? D.et.u[n / 10 | 0] + "kümmend" + (n % 10 ? " " + D.et.u[n % 10] : "") : (n < 200 ? "" : D.et.u[n / 100 | 0]) + "sada" + (n % 100 ? " " + C3.et(n % 100) : ""),
    en: n => n < 20 ? D.en.u[n] : n < 100 ? D.en.d[n / 10 | 0] + (n % 10 ? "-" + D.en.u[n % 10] : "") : D.en.u[n / 100 | 0] + " hundred" + (n % 100 ? " and " + C3.en(n % 100) : ""),
    ru: (n, f) => n < 20 ? (f && n === 1 ? "одна" : f && n === 2 ? "две" : D.ru.u[n]) : n < 100 ? D.ru.d[n / 10 | 0] + (n % 10 ? " " + C3.ru(n % 10, f) : "") : D.ru.c[n / 100 | 0] + (n % 100 ? " " + C3.ru(n % 100, f) : "")
  };
  const apo = s => s.replace(/veintiuno$/, "veintiún").replace(/uno$/, "un"), plR = (n, a, b, c) => n % 100 > 10 && n % 100 < 20 ? c : n % 10 === 1 ? a : n % 10 > 1 && n % 10 < 5 ? b : c;
  const MIL = { es: n => n === 1 ? "mil" : apo(C3.es(n)) + " mil", et: n => n === 1 ? "tuhat" : C3.et(n) + " tuhat", en: n => C3.en(n) + " thousand", ru: n => n === 1 ? "тысяча" : C3.ru(n, 1) + " " + plR(n, "тысяча", "тысячи", "тысяч") };
  const MLL = { es: n => n === 1 ? "un millón" : apo(C3.es(n)) + " millones", et: n => n === 1 ? "miljon" : C3.et(n) + " miljonit", en: n => C3.en(n) + " million", ru: n => n === 1 ? "миллион" : C3.ru(n) + " " + plR(n, "миллион", "миллиона", "миллионов") };
  function di(n, l) { if (!C3[l] || !(n >= 0 && n < 1e9) || n % 1) return ""; if (!n) return D[l].u[0]; const m = n / 1e6 | 0, k = (n / 1000 | 0) % 1000, r = n % 1000; return [m ? MLL[l](m) : "", k ? MIL[l](k) : "", r ? (l === "en" && (m || k) && r < 100 ? "and " : "") + C3[l](r) : ""].filter(Boolean).join(" "); }
  const lla = s => String(s || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300\u0301]/g, "").normalize("NFC").replace(/\s+/g, " ");
  const igu = { es: s => lla(s).replace(/(cient)as\b/g, "$1os").replace(/\bquinientas\b/, "quinientos").replace(/\b(veinti)?una?\b/g, "$1uno"), et: s => lla(s).replace(/teistkümmend\b/, "teist").replace(/^ükssada/, "sada"), en: s => lla(s).replace(/-/g, " ").replace(/\band\b /g, "").replace(/^a (?=hundred|thousand|million)/, "one "), ru: s => lla(s).replace(/ё/g, "е").replace(/\bодна\b/, "один") };
  const inv = {};
  function lee(s, l) {                                                                 // texto → número | null. En español se lee entero; en los demás idiomas, de 0 a 1000
    const x = igu[l] ? igu[l](s) : ""; if (!x) return null; if (/^\d{1,9}$/.test(x)) return +x; if (/^\d{1,3}(?:[ .]\d{3})+$/.test(x)) return +x.replace(/\D/g, "");
    if (l !== "es") { if (!inv[l]) { inv[l] = new Map(); for (let n = 1000; n >= 0; n--) inv[l].set(igu[l](di(n, l)), n); } return inv[l].has(x) ? inv[l].get(x) : null; }
    if (x === "uno" && !/^uno$/i.test(String(s).trim())) return null;                   // «un» y «una» solos son artículos
    let t = 0, g = 0; for (const w of x.split(" ")) { if (w === "y") continue; let n = D.es.u.findIndex(u => lla(u) === w); if (n < 0) { n = D.es.d.indexOf(w); if (n > 0) n *= 10; } if (n < 0) { n = D.es.c.indexOf(w); if (n > 0) n *= 100; } if (w === "cien") n = 100;
      if (w === "mil") { g = (g || 1) * 1000; t += g; g = 0; } else if (w === "millon" || w === "millones") { t = (t + g || 1) * 1e6; g = 0; } else if (n < 0) return null; else g += n; }
    const n = t + g; return igu.es(di(n, "es")) === x ? n : null;
  }
  const num = (s, a, b) => { const n = lee(s, a); return n === null || !C3[b] ? "" : di(n, b); };

  /* ======================= presente en estonio ======================= */
  /* raíz del presente (ma räägi-n) y lo que va detrás (magama, duši all). La clave con «-se» es la del verbo con se cuando cambia */
  const E = {};
  `ser=|ir=lähe|hacer=tee|decir=ütle|venir=tule|poder=saa|querer=taha|poner=pane|salir=lähe välja|dar=anna|ver=näe|saber=tea|traer=too|caer=kuku|oír=kuule|jugar=mängi|reír=naera|sonreír=naerata|freír=prae|oler=lõhna|enviar=saada|esquiar=suusata|confiar=usalda|continuar=jätka|actuar=tegutse|reunir=kogu|prohibir=keela|valer=maksa|caber=mahu
seguir=järgi|conseguir=saavuta|elegir=vali|corregir=paranda|cocer=keeda|torcer=vääna|proponer=paku|suponer=oleta|mantener=säilita|obtener=saa|contener=sisalda|mecer=kiiguta
pensar=mõtle|empezar=alusta|comenzar=alusta|cerrar=sulge|despertar=ärata|despertarse=ärka|sentar=pane istuma|sentarse=istu|calentar=soojenda|recomendar=soovita|merendar=söö oodet|entender=saa aru|perder=kaota|encender=süüta|defender=kaitse|atender=teeninda|preferir=eelista|sentir=tunne|sentirse=tunne ennast|mentir=valeta|divertir=lõbusta|divertirse=lõbutse|convertir=muuda|sugerir=soovita|atravesar=ületa|fregar=pese|regar=kasta|negar=eita|tropezar=komista|gobernar=valitse|confesar=tunnista üles|temblar=värise|apretar=vajuta
contar=jutusta|costar=maksa|encontrar=leia|mostrar=näita|demostrar=tõesta|recordar=mäleta|soñar=unista|volar=lenda|probar=proovi|aprobar=soorita|comprobar=kontrolli|almorzar=söö lõunat|acostar=pane magama|acostarse=lähe magama|acordar=lepi kokku|acordarse=mäleta|volver=tule tagasi|devolver=tagasta|envolver=paki sisse|mover=liiguta|moverse=liigu|morder=hammusta|resolver=lahenda|dormir=maga|dormirse=jää magama|morir=sure|colgar=riputa|rogar=palu|rodar=veere|sonar=kõla
pedir=palu|servir=serveeri|repetir=korda|vestir=riieta|vestirse=riietu|medir=mõõda|despedir=vallanda|despedirse=jäta hüvasti|impedir=takista
hablar=räägi|cantar=laula|bailar=tantsi|estudiar=õpi|trabajar=tööta|escuchar=kuula|mirar=vaata|comprar=osta|cocinar=tee süüa|nadar=uju|viajar=reisi|visitar=külasta|llamar=helista|llevar=kanna|lavar=pese|lavarse=pese ennast|duchar=pese duši all|ducharse=käi duši all|peinar=kammi|peinarse=kammi juukseid|levantar=tõsta|levantarse=tõuse|llegar=jõua kohale|tomar=võta|desayunar=söö hommikust|cenar=söö õhtust|pintar=maali|dibujar=joonista|terminar=lõpeta|ayudar=aita|esperar=oota|entrar=sisene|usar=kasuta|necesitar=vaja|desear=soovi|preguntar=küsi|contestar=vasta|practicar=harjuta|buscar=otsi|pagar=maksa|tocar=puuduta|sacar=võta välja|explicar=selgita|descansar=puhka|patinar=uisuta|montar=sõida|pasear=jaluta|caminar=kõnni|saltar=hüppa|limpiar=korista|ordenar=korrasta|planchar=triigi|preparar=valmista|cortar=lõika|mezclar=sega|ganar=võida|gritar=karju|llorar=nuta|besar=suudle|abrazar=kallista|odiar=vihka|amar=armasta|invitar=kutsu|celebrar=tähista|regalar=kingi|quedarse=jää|dejar=jäta|cambiar=muuda|bajar=lähe alla|parar=peatu|girar=pööra|cruzar=ületa|alquilar=üüri|reservar=broneeri|chatear=vestle|maquillar=meigi|maquillarse=meigi ennast|afeitar=raseeri|afeitarse=aja habet|secar=kuivata|secarse=kuivata ennast|bañar=vannita|bañarse=käi vannis|enfadar=ärrita|enfadarse=vihasta|preocuparse=muretse|relajarse=lõõgastu|casarse=abiellu
comer=söö|beber=joo|leer=loe|correr=jookse|aprender=õpi|comprender=saa aru|vender=müü|responder=vasta|creer=usu|deber=pea|temer=karda|romper=lõhu|meter=pane|vivir=ela|escribir=kirjuta|abrir=ava|subir=lähe üles|recibir=saa|compartir=jaga|asistir=osale|decidir=otsusta|describir=kirjelda|descubrir=avasta|cubrir=kata|partir=lahku|sufrir=kannata|añadir=lisa|existir=eksisteeri|unir=ühenda|conocer=tunne|nacer=sünni|crecer=kasva|ofrecer=paku|agradecer=täna|conducir=juhi autot|traducir=tõlgi|producir=tooda|construir=ehita|destruir=hävita|huir=põgene|incluir=sisalda|coger=võta|recoger=korja|proteger=kaitse|dirigir=juhi|vencer=võida|ponerse=pane selga|irse=lähe ära`.replace(/\n/g, "|").split("|").forEach(l => { const [k, v] = l.split("="); if (v) E[k] = v; });
  /* como gustar: a quién (mulle · mul · mind) y la raíz */
  const G = { gustar: ["L", "meeldi"], encantar: ["L", "meeldi väga"], doler: ["D", "valuta"], interesar: ["P", "huvita"], molestar: ["P", "häiri"], sorprender: ["P", "üllata"], fascinar: ["P", "paelu"], faltar: ["D", "puudu"], aburrir: ["P", "tüüta"], parecer: ["L", "tundu"] };
  const QN = { L: "mulle sulle talle meile teile neile", D: "mul sul tal meil teil neil", P: "mind sind teda meid teid neid", N: "mina sina tema meie teie nemad" }, FIN = ["n", "d", "b", "me", "te", "vad"];
  const G6 = { 1: 0, 2: 1, 3: 2, 9: 2, 10: 2, 5: 3, 11: 3, 4: 4, 6: 4, 12: 4, 8: 4, 7: 5, 13: 5, 14: 5 }, quien = (k, p) => QN[k].split(" ")[G6[p]];      // usted, vosotros y ustedes: teie
  const conj = (r, i, neg) => { const [v, ...d] = r.split(" "); return (neg ? "ei " + v : v + FIN[i]) + (d.length ? " " + d.join(" ") : ""); };
  function et(inf, o) {
    const v = V().base(inf), se = o.tipo === "s", k = o.tipo === "g" ? "" : (se && E[v + "se"]) || E[v], i = G6[o.p];
    if (o.tipo === "g") { const g = G[v]; return g ? quien(g[0], o.p) + " " + conj(g[1], o.num === 2 ? 5 : 2, o.neg) : ""; }
    if (v === "llamar" && se) return "minu sinu tema meie teie nende".split(" ")[i] + " nimi " + (o.neg ? "ei ole" : "on");
    if (v === "tener") return quien("D", o.p) + (o.neg ? " ei ole" : " on"); if (v === "ser" || v === "estar") return quien("N", o.p) + " " + (o.neg ? "ei ole" : ["olen", "oled", "on", "oleme", "olete", "on"][i]);
    return k ? quien("N", o.p) + " " + conj(k, i, o.neg) : "";
  }
  /* de «ma valmistan (…)» o «I prepare (…)», traducido fuera, salen todas las personas · {et|en}(p, neg) */
  const s3 = v => /(?:s|x|z|ch|sh|o)$/.test(v) ? v + "es" : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + "ies" : v + "s", EN = { 0: "I", 1: "you", 2: "he", 3: "we", 4: "you", 5: "they" };
  const en = (v, p, neg) => { const i = G6[p], n = p === 10 ? "she" : EN[i], [a, ...d] = v.split(" "), x = d.length ? " " + d.join(" ") : ""; if (a === "be") return n + " " + (i === 0 ? "am" : i === 2 ? "is" : "are") + (neg ? " not" : "") + x; if (a === "can") return n + (neg ? " cannot" : " can") + x; return n + " " + (neg ? (i === 2 ? "does not " : "do not ") + a : i === 2 ? (a === "have" ? "has" : s3(a)) : a) + x; };
  function deriva(yo, l) {
    const s = String(yo || "").trim().replace(/[.!]+$/, ""); if (l === "et") { const m = s.match(/^(?:ma|mina)\s+(\p{L}{2,}?)n((?:\s\p{L}+){0,3})$/iu); return m && !/^ole$/i.test(m[1]) ? (p, neg) => quien("N", p) + " " + conj((m[1] + m[2]).toLowerCase(), G6[p], neg) : null; }
    if (l === "en") { const m = s.match(/^I\s+([a-z]{2,})((?:\s[a-z]+){0,3})$/i); return m && !/^(am|was|will|would|did)$/i.test(m[1]) ? (p, neg) => en((m[1] + m[2]).toLowerCase(), p, neg) : null; } return null;
  }

  /* ======================= una forma suelta: «hablo» · «yo hablo» · «no me levanto» ======================= */
  let FM = null; const SEP = ["me", "te", "se", "nos", "os", "se"], LEP = ["me", "te", "le", "nos", "os", "les"], PS = [[1], [2], [9, 10, 4], [5, 11], [6, 12], [13, 14, 8]];
  function formas() { if (FM) return FM; FM = new Map(); const pon = (k, x) => { FM.has(k) ? FM.get(k).push(x) : FM.set(k, [x]); };
    for (const v of new Set(["ser", "estar", "tener", ...Object.keys(E).map(k => V().base(k)), ...Object.keys(G)])) { const P = V().presente(v); if (P) P.f.forEach((f, i) => pon(f, { v, i })); } return FM; }
  const PP = { "yo": [1], "tú": [2], "usted": [4], "él": [9], "ella": [10], "él/ella": [9], "nosotros": [5], "nosotras": [11], "vosotros": [6], "vosotras": [12], "ustedes": [8], "ellos": [13], "ellas": [14], "ellos/ellas": [13] };
  /* → [{inf, tipo, ps: [personas], neg, num, dicho (lleva pronombre)}] */
  function analiza(texto, pre) {
    let s = (String(pre || "") + " " + String(texto || "")).trim().toLowerCase().normalize("NFC").replace(/\s+/g, " "), dicho = null, a = false; const x = V().parte(s); if (x && x.k === "a") return [];
    if (x) { const q = x.a.toLowerCase(); a = /^a /.test(q); dicho = a ? { "a mí": [1], "a ti": [2] }[q] || PP[q.slice(2)] : PP[q]; s = x.r; } const neg = /^no /.test(s) ? 1 : 0; if (neg) s = s.slice(3);
    const m = s.match(/^(me|te|se|le|nos|os|les) (\S+)$/), f = m ? m[2] : s, out = []; if (/\s/.test(f)) return [];
    for (const { v, i } of formas().get(f) || []) {
      if (m && G[v] && (i === 2 || i === 5) && LEP.includes(m[1])) { const k = LEP.indexOf(m[1]); out.push({ inf: v, tipo: "g", ps: dicho || PS[k], neg, num: i === 5 ? 2 : 1, dicho: !!dicho }); if (v !== "aburrir" && v !== "parecer") continue; }
      if (a || (m && SEP[i] !== m[1])) continue; const ps = dicho ? PS[i].filter(p => dicho.includes(p)) : PS[i]; if (ps.length) out.push({ inf: v, tipo: m ? "s" : "n", ps, neg, num: 1, dicho: !!dicho });
    }
    return out;
  }
  /* buscar(inf) → traducciones del infinitivo en inglés (el diccionario) */
  function verbo(texto, pre, de, a, buscar) {
    const out = [], pon = x => { if (x && !out.includes(x)) out.push(x); }, sin = s => s.replace(/^(?:mina|sina|tema|meie|teie|nemad) /, "");
    if (de === "es" && a === "et") { const A = analiza(texto, pre); A.forEach(x => x.ps.forEach(p => { const r = et(x.inf, { tipo: x.tipo, p, neg: x.neg, num: x.num }); if (x.dicho) { pon(r); if (sin(r) !== r) pon(sin(r)); } else { pon(sin(r)); pon(r); } })); }
    if (de === "es" && a === "en") analiza(texto, pre).filter(x => x.tipo !== "g").forEach(x => { const L = x.inf === "ser" || x.inf === "estar" ? ["be"] : x.inf === "tener" ? ["have"] : x.inf === "poder" ? ["can"] : (buscar ? buscar(x.inf + (x.tipo === "s" ? "se" : "")).concat(buscar(x.inf)) : []).filter(w => /^[a-z ]+$/.test(w) && w.split(" ").length < 4).slice(0, 3); L.forEach(w => x.ps.slice(0, x.dicho ? 3 : 1).forEach(p => pon(en(w, p, x.neg)))); });
    if (de === "et" && a === "es") { const s = lla(texto), con = /^(mina|ma|sina|sa|tema|ta|meie|me|teie|te|nemad|nad) /.exec(s), n = con ? { ma: "mina", sa: "sina", ta: "tema", me: "meie", te: "teie", nad: "nemad" }[con[1]] || con[1] : "", r = con ? s.slice(con[0].length) : s;
      for (const k of Object.keys(E)) for (let i = 0; i < 6; i++) for (const neg of [0, 1]) { if (n && QN.N.split(" ")[i] !== n || conj(E[k], i, neg) !== r) continue; const se = /[aeií]rse$/.test(k); PS[i].forEach(p => { const f = V().forma({ inf: k, tipo: se ? "s" : "n" }, p, neg, 1); if (f) { if (con) pon(f.a + " " + f.v); else pon(f.v); } }); if (neg && !n) break; } }
    return out.slice(0, 8);
  }
  const api = { num, lee, di, et, en, deriva, analiza, verbo, conoce: (inf, tipo) => !!et(inf, { tipo, p: 1 }) };
  if (typeof module !== "undefined" && module.exports) module.exports = api; root.TRF = api;
})(typeof window !== "undefined" ? window : globalThis);
