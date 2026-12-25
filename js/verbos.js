/* VD Manager · v0.44-b3 · Verbos: el pronombre en lugar del artículo (fase18r-interfaz.md §8, V1–V5 aprobadas el 25/12).
   Una lista de verbos es una lista de Flashcards con la columna de español en «art: "pro"» y su cabecera vb = {inf, tipo, f, reg, num}:
     tipo  n = normal (yo soy) · s = con se (yo me levanto) · g = como gustar (a mí me gusta)     f = s afirmativo | n negativo | 2 las dos
     reg   es = España (con vosotros) | am = América (sin él)                                     num = 1 una cosa (gusta) | 2 varias (gustan) | 3 las dos (solo tipo g)
     per   personas elegidas, «1.2.4…» (v0.44-b6.1); sin él, todas
   Cada ficha: a.es = lo que se puede omitir (yo · a mí) · v.es = lo obligatorio (soy · me levanto · no me gusta) · ex = {p: persona, neg: 1, num: 2}.
   Personas, en el orden de la tabla (v0.44-b6.1, pedido por Alejandro: todas separadas, y usted detrás de tú y ustedes detrás de vosotros, como en estonio sina–teie):
     1 yo · 2 tú · 4 usted · 9 él · 10 ella · 5 nosotros · 11 nosotras · 6 vosotros · 12 vosotras · 8 ustedes · 13 ellos · 14 ellas.   3 él/ella y 7 ellos/ellas: solo en listas de la v0.44-b6; «separa» las parte en dos.
   Al pasar a un set, el pronombre va en «art», como el artículo: «soy» y «yo soy» valen; «tú soy», no.
   Funciona también en node. Lo que solo usa el profesor (pantallas, preguntas que salen solas, separar listas viejas) está en js/verbos-ui.js. */
(function (root) {
  "use strict";
  const ORD = [1, 2, 4, 3, 9, 10, 5, 11, 6, 12, 8, 7, 13, 14], JUNTAS = { 3: [9, 10], 7: [13, 14] }, TODAS = ORD.filter(p => !JUNTAS[p]), VOS = [6, 12], orden = p => ORD.indexOf(p);
  const NOM = { 1: "yo", 2: "tú", 3: "él/ella", 4: "usted", 5: "nosotros", 6: "vosotros", 7: "ellos/ellas", 8: "ustedes", 9: "él", 10: "ella", 11: "nosotras", 12: "vosotras", 13: "ellos", 14: "ellas" };
  const pron = (p, g) => g ? "a " + ({ 1: "mí", 2: "ti" }[p] || NOM[p]) : NOM[p], PRO = TODAS.map(p => pron(p)), TON = TODAS.map(p => pron(p, 1));
  const B8 = { 9: 3, 10: 3, 11: 5, 12: 6, 13: 7, 14: 7 }, b8 = p => (B8[p] || p) - 1;                       // la forma del verbo es la misma en él y ella, nosotros y nosotras…
  const IDX = [0, 1, 2, 2, 3, 4, 5, 5], SE = ["me", "te", "se", "se", "nos", "os", "se", "se"], LE = ["me", "te", "le", "le", "nos", "os", "les", "les"];
  const IRR = {};
  `ser soy eres es somos sois son|estar estoy estás está estamos estáis están|tener tengo tienes tiene tenemos tenéis tienen|ir voy vas va vamos vais van|haber he has ha hemos habéis han|hacer hago haces hace hacemos hacéis hacen|decir digo dices dice decimos decís dicen
|venir vengo vienes viene venimos venís vienen|poder puedo puedes puede podemos podéis pueden|querer quiero quieres quiere queremos queréis quieren|poner pongo pones pone ponemos ponéis ponen|salir salgo sales sale salimos salís salen|dar doy das da damos dais dan|ver veo ves ve vemos veis ven
|saber sé sabes sabe sabemos sabéis saben|traer traigo traes trae traemos traéis traen|caer caigo caes cae caemos caéis caen|oír oigo oyes oye oímos oís oyen|jugar juego juegas juega jugamos jugáis juegan|reír río ríes ríe reímos reís ríen|sonreír sonrío sonríes sonríe sonreímos sonreís sonríen|freír frío fríes fríe freímos freís fríen
|oler huelo hueles huele olemos oléis huelen|enviar envío envías envía enviamos enviáis envían|esquiar esquío esquías esquía esquiamos esquiáis esquían|confiar confío confías confía confiamos confiáis confían|continuar continúo continúas continúa continuamos continuáis continúan|actuar actúo actúas actúa actuamos actuáis actúan
|reunir reúno reúnes reúne reunimos reunís reúnen|prohibir prohíbo prohíbes prohíbe prohibimos prohibís prohíben|valer valgo vales vale valemos valéis valen|caber quepo cabes cabe cabemos cabéis caben|seguir sigo sigues sigue seguimos seguís siguen|conseguir consigo consigues consigue conseguimos conseguís consiguen
|elegir elijo eliges elige elegimos elegís eligen|corregir corrijo corriges corrige corregimos corregís corrigen|cocer cuezo cueces cuece cocemos cocéis cuecen|torcer tuerzo tuerces tuerce torcemos torcéis tuercen|proponer propongo propones propone proponemos proponéis proponen|suponer supongo supones supone suponemos suponéis suponen
|mantener mantengo mantienes mantiene mantenemos mantenéis mantienen|obtener obtengo obtienes obtiene obtenemos obtenéis obtienen|contener contengo contienes contiene contenemos contenéis contienen|deshacer deshago deshaces deshace deshacemos deshacéis deshacen|mecer mezo meces mece mecemos mecéis mecen`.replace(/\n/g, "").split("|").forEach(l => { const [i, ...f] = l.split(" "); IRR[i] = f; });
  const L = s => new Set(s.split(" "));
  const IE = L("pensar empezar comenzar cerrar despertar sentar calentar recomendar merendar nevar entender perder encender defender atender preferir sentir mentir divertir hervir convertir sugerir atravesar fregar regar negar tropezar gobernar confesar temblar apretar"),
    UE = L("contar costar encontrar mostrar demostrar recordar soñar volar probar aprobar comprobar almorzar acostar acordar volver devolver envolver mover doler llover morder resolver dormir morir colgar rogar rodar sonar tronar"), EI = L("pedir servir repetir vestir medir despedir impedir");
  const GUSTAR = L("gustar doler encantar interesar apetecer molestar sorprender fascinar faltar quedar importar parecer aburrir");
  const REG = L("hablar cantar bailar estudiar trabajar escuchar mirar comprar cocinar nadar viajar visitar llamar llevar lavar duchar peinar levantar llegar tomar desayunar cenar pintar dibujar terminar ayudar esperar entrar usar necesitar desear preguntar contestar practicar buscar pagar tocar sacar explicar descansar patinar montar pasear caminar saltar limpiar ordenar planchar preparar cortar mezclar ganar gritar llorar besar abrazar odiar amar invitar celebrar regalar pasar quedar dejar cambiar bajar parar girar cruzar alquilar reservar chatear navegar maquillar afeitar secar bañar enfadar preocupar relajar casar llamar comer beber leer correr aprender comprender vender responder creer deber temer romper meter vivir escribir abrir subir recibir compartir asistir decidir describir descubrir cubrir partir sufrir añadir existir unir aburrir conocer parecer nacer crecer ofrecer agradecer conducir traducir producir construir destruir huir incluir coger recoger proteger dirigir vencer");
  const limpia = s => String(s || "").trim().toLowerCase().normalize("NFC").replace(/^no\s+/, "").replace(/\s+/g, " ");
  const base = inf => limpia(inf).replace(/([aeií]r)se$/, "$1");
  /* tipo que propone la app al escribir el verbo */
  const tipoDe = inf => /[aeií]rse$/.test(limpia(inf)) ? "s" : GUSTAR.has(base(inf)) && base(inf) !== "aburrir" && base(inf) !== "parecer" ? "g" : "n";
  /* seis formas del presente: [yo, tú, él, nosotros, vosotros, ellos]; cierto = false si es un verbo que no está en las listas (se rellena con la regla y se avisa) */
  function presente(inf) {
    const v = base(inf), m = v.match(/^(.+)([aeií])r$/); if (IRR[v]) return { f: IRR[v].slice(), cierto: true }; if (!m) return null;
    const r = m[1], k = m[2] === "í" ? "i" : m[2]; let q = r, cierto = false; const cam = (a, b) => { const i = r.lastIndexOf(a); return i < 0 ? r : r.slice(0, i) + b + r.slice(i + 1); };
    if (IE.has(v)) { q = cam("e", "ie"); cierto = true; } else if (UE.has(v)) { q = cam("o", "ue"); cierto = true; } else if (EI.has(v)) { q = cam("e", "i"); cierto = true; }
    if (REG.has(v) || GUSTAR.has(v)) cierto = true;
    if (k === "a") return { f: [q + "o", q + "as", q + "a", r + "amos", r + "áis", q + "an"], cierto };
    let yo = q; if (/gu$/.test(q) && k === "i") yo = q.slice(0, -1); else if (/g$/.test(q)) yo = q.slice(0, -1) + "j"; else if (/[aeiou]c$/.test(q)) yo = q.slice(0, -1) + "zc"; else if (/c$/.test(q)) yo = q.slice(0, -1) + "z";
    if (k === "i" && /[^gq]u$/.test(r)) { const y = r + "y"; return { f: [y + "o", y + "es", y + "e", r + "imos", r + "ís", y + "en"], cierto }; }
    return { f: [yo + "o", q + "es", q + "e", r + (k === "i" ? "imos" : "emos"), r + (k === "i" ? "ís" : "éis"), q + "en"], cierto };
  }
  /* per: las elegidas («1.2.4» o lista); sin ellas, todas. En América, sin vosotros ni vosotras */
  const lista = per => (Array.isArray(per) ? per : String(per || "").split(".")).map(Number).filter(p => TODAS.includes(p));
  const personas = (reg, per) => { const L = lista(per), T = TODAS.filter(p => reg !== "am" || !VOS.includes(p)), E = T.filter(p => L.includes(p)); return E.length ? E : T; };
  const guardaPer = L => { const E = TODAS.filter(p => L.includes(p)); return E.length === TODAS.length ? "" : E.join("."); };
  /* qué casilla de la tabla es cada fila [{a, v, ex}] → [ex | null]. Manda el pronombre que se ve: lo añadido a mano también cuenta. Si dos filas son la misma casilla, vale la primera */
  const P_DE = Object.fromEntries(Object.entries(NOM).map(([p, n]) => [n, +p])), casilla = x => x.p + "|" + (x.neg ? 1 : 0) + "|" + (x.num || 1);
  function fija(L, vb) {
    const usa = new Set(), out = L.map(() => null), pd = a => P_DE[String(a || "").trim().toLowerCase().replace(/^a /, "").replace(/^mí$/, "yo").replace(/^ti$/, "tú")];
    L.forEach((x, i) => { const e = x.ex || {}; if (e.p && (!pd(x.a) || pd(x.a) === e.p) && !usa.has(casilla(e))) { usa.add(casilla(e)); out[i] = e; } });
    L.forEach((x, i) => { if (out[i]) return; const { p: p0, neg, num, ...e } = x.ex || {}, v = String(x.v || "").trim(), p = pd(x.a); if (!p || !v) return;
      const y = Object.assign(e, { p }); if (p0 ? neg : /^no\s/i.test(v)) y.neg = 1; if (p0 ? num === 2 : (vb || {}).tipo === "g" && /n$/i.test(v)) y.num = 2; if (!usa.has(casilla(y))) { usa.add(casilla(y)); out[i] = y; } });
    return out;
  }
  const enOrden = L => [...new Set(L)];
  /* personas y columnas de la tabla: las que hay en la lista y en su orden (pedido por Alejandro) · F = [{p, neg, num}] */
  const filasDe = F => enOrden(F.map(x => x.p).filter(Boolean)), colsDe = F => enOrden(F.filter(x => x.p).map(x => (x.neg ? 1 : 0) + "|" + (x.num || 1))).map(k => ({ neg: +k[0], num: +k[2] }));
  /* el estonio, ya puesto en ser, estar y tener */
  const ET1 = ["mina", "sina", "tema", "teie", "meie", "teie", "nemad", "teie"], ETA = ["mul", "sul", "tal", "teil", "meil", "teil", "neil", "teil"], ETV = ["olen", "oled", "on", "olete", "oleme", "olete", "on", "olete"];
  const estonio = (inf, p, neg) => { const v = base(inf); p = b8(p); return v === "ser" || v === "estar" ? ET1[p] + " " + (neg ? "ei ole" : ETV[p]) : v === "tener" ? ETA[p] + " " + (neg ? "ei ole" : "on") : ""; };
  /* combinaciones que son columnas de la tabla */
  const columnas = vb => { const N = vb.tipo === "g" ? (vb.num === 3 ? [1, 2] : [vb.num || 1]) : [1], S = vb.f === "n" ? [1] : vb.f === "s" ? [0] : [0, 1]; return S.flatMap(neg => N.map(num => ({ neg, num }))); };
  function forma(vb, p, neg, num) {
    const P = presente(vb.inf); if (!P) return null; const g = vb.tipo === "g", k = b8(p), f = g ? P.f[num === 2 ? 5 : 2] : P.f[IDX[k]], cl = g ? LE[k] : vb.tipo === "s" ? SE[k] : "";
    return { a: pron(p, g), v: (neg ? "no " : "") + (cl ? cl + " " : "") + f };
  }
  const fichas = vb => columnas(vb).flatMap(({ neg, num }) => personas(vb.reg, vb.per).map(p => ({ p, neg, num, ...forma(vb, p, neg, num), et: estonio(vb.inf, p, neg) }))).filter(x => x.v);
  /* ---------- lo que va delante: artículo o pronombre ---------- */
  const RART = /^(el|la|los|las|un|una|unos|unas)\s+(?=\S)/i, RPRO = /^(a (?:mí|ti|él\/ella|él|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos\/ellas|ellos|ellas|ustedes)|yo|tú|él\/ella|él|ella|usted|nosotros\/as|nosotros|nosotras|vosotros|vosotras|ellos\/ellas|ellos|ellas|ustedes)\s+(?=\S)/i;
  const esPron = a => { a = String(a || "").trim().toLowerCase(); return PRO.includes(a) || TON.includes(a) || RPRO.test(a + " x"); };
  /* «yo soy» → {k:"p", a:"yo", r:"soy"} · «la mesa» → {k:"a", …}; solo palabras o formas (hasta 4 palabras detrás), no frases largas */
  function parte(tx) { const s = String(tx || ""), p = s.match(RPRO), m = p || s.match(RART); if (!m) return null; const r = s.slice(m[0].length); return r.split(/\s+/).length > 4 || /[.!?¿¡,;]/.test(r) ? null : { k: p ? "p" : "a", a: m[1], r }; }
  const plural = a => /^(a )?(nosotr|vosotr|ell[oa]s|ustedes)/i.test(a);
  /* en estonio, él y ella son «tema», nosotros y nosotras «meie», y usted, vosotros, vosotras y ustedes «teie»: con la frase en estonio no se puede saber cuál es.
     cual(«ella no es») → {g: grupo, a, neg, r} · mismas(«él es») → otras que dicen lo mismo («ella es») · confunde(x, y): y no puede salir como opción falsa de x */
  const GR = { "él": "tema", "ella": "tema", "nosotros": "meie", "nosotras": "meie", "ellos": "nemad", "ellas": "nemad", "usted": "teie", "vosotros": "teie", "vosotras": "teie", "ustedes": "teie" };
  const cual = tx => { const x = parte(String(tx || "").trim()); if (!x || x.k !== "p") return null; const a = x.a.toLowerCase(), n = a.replace(/^a /, ""); return { a, n, g: GR[n] || "", neg: /^no\s/i.test(x.r), r: x.r }; };
  const mismas = tx => { const x = cual(tx); return !x || !x.g || x.g === "teie" && !/^vosotr/.test(x.n) ? [] : Object.keys(GR).filter(n => n !== x.n && GR[n] === x.g && (x.g !== "teie" || /^vosotr/.test(n))).map(n => (x.a === x.n ? "" : "a ") + n + " " + x.r); };
  const confunde = (tx, ty) => { const x = cual(tx), y = cual(ty); return !!(x && y && x.g && x.g === y.g && x.a !== y.a && x.neg === y.neg); };
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pers = a => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${plural(a) ? "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3 3-5 6-5s6 2 6 5M16 5.500a3 3 0 0 1 0 5.500M17.500 14.500c2 .600 3.500 2.200 3.500 4.500" : "M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.600-4 3.600-6 7.500-6s6.900 2 7.500 6"}"/></svg>`;
  const pastilla = (k, a) => `<span class="pre ${k === "p" ? "pp" : "pa"}">${k === "p" ? pers(a) : ""}${esc(a)}</span>`;
  /* texto → con la pastilla delante, si lleva artículo o pronombre; en las formas, lo obligatorio (me, te, le…) en negrita */
  const html = tx => { const x = parte(tx); if (!x) return esc(tx); const m = x.k === "p" && x.r.match(/^(no )?(me|te|se|le|nos|os|les)( .+)$/i); return pastilla(x.k, x.a) + " " + (m ? esc(m[1] || "") + "<b>" + esc(m[2]) + "</b>" + esc(m[3]) : esc(x.r)); };
  const A = { JUNTAS, PRO, TON, ORD, TODAS, NOM, pron, orden, lista, guardaPer, casilla, fija, filasDe, colsDe, cual, mismas, confunde, presente, tipoDe, personas, columnas, forma, fichas, estonio, esPron, parte, pastilla, html, base };
  if (typeof module !== "undefined" && module.exports) module.exports = A; root.VERBOS = A;
})(typeof window !== "undefined" ? window : globalThis);
