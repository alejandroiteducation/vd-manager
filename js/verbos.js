/* VD Manager · v0.44-b3 · Verbos: el pronombre en lugar del artículo (fase18r-interfaz.md §8, V1–V5 aprobadas el 25/12).
   Una lista de verbos es una lista de Flashcards con la columna de español en «art: "pro"» y su cabecera vb = {inf, tipo, f, reg, num}:
     tipo  n = normal (yo soy) · s = con se (yo me levanto) · g = como gustar (a mí me gusta)     f = s afirmativo | n negativo | 2 las dos
     reg   es = España (con vosotros) | am = América (sin él)                                     num = 1 una cosa (gusta) | 2 varias (gustan) | 3 las dos (solo tipo g)
   Cada ficha: a.es = lo que se puede omitir (yo · a mí) · v.es = lo obligatorio (soy · me levanto · no me gusta) · ex = {p: persona 1–8, neg: 1, num: 2}.
   Personas: 1 yo · 2 tú · 3 él/ella · 4 usted · 5 nosotros · 6 vosotros · 7 ellos/ellas · 8 ustedes. Al pasar a un set, el pronombre va en «art», como el artículo: «soy» y «yo soy» valen; «tú soy», no.
   La parte sin pantalla (VERBOS.conj, .fichas, .preguntas, .parte) funciona también en node. */
(function (root) {
  "use strict";
  const PRO = ["yo", "tú", "él/ella", "usted", "nosotros", "vosotros", "ellos/ellas", "ustedes"], TON = ["a mí", "a ti", "a él/ella", "a usted", "a nosotros", "a vosotros", "a ellos/ellas", "a ustedes"];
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
  const personas = reg => [1, 2, 3, 4, 5, ...(reg === "am" ? [] : [6]), 7, 8];
  /* el estonio, ya puesto en ser, estar y tener */
  const ET1 = ["mina", "sina", "tema", "teie", "meie", "teie", "nemad", "teie"], ETA = ["mul", "sul", "tal", "teil", "meil", "teil", "neil", "teil"], ETV = ["olen", "oled", "on", "olete", "oleme", "olete", "on", "olete"];
  const estonio = (inf, p, neg) => { const v = base(inf); return v === "ser" || v === "estar" ? ET1[p - 1] + " " + (neg ? "ei ole" : ETV[p - 1]) : v === "tener" ? ETA[p - 1] + " " + (neg ? "ei ole" : "on") : ""; };
  /* combinaciones que son columnas de la tabla */
  const columnas = vb => { const N = vb.tipo === "g" ? (vb.num === 3 ? [1, 2] : [vb.num || 1]) : [1], S = vb.f === "n" ? [1] : vb.f === "s" ? [0] : [0, 1]; return S.flatMap(neg => N.map(num => ({ neg, num }))); };
  function forma(vb, p, neg, num) {
    const P = presente(vb.inf); if (!P) return null; const g = vb.tipo === "g", f = g ? P.f[num === 2 ? 5 : 2] : P.f[IDX[p - 1]], cl = g ? LE[p - 1] : vb.tipo === "s" ? SE[p - 1] : "";
    return { a: g ? TON[p - 1] : PRO[p - 1], v: (neg ? "no " : "") + (cl ? cl + " " : "") + f };
  }
  const fichas = vb => columnas(vb).flatMap(({ neg, num }) => personas(vb.reg).map(p => ({ p, neg, num, ...forma(vb, p, neg, num), et: estonio(vb.inf, p, neg) }))).filter(x => x.v);
  /* ---------- lo que va delante: artículo o pronombre ---------- */
  const RART = /^(el|la|los|las|un|una|unos|unas)\s+(?=\S)/i, RPRO = /^(a (?:mí|ti|él\/ella|él|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos\/ellas|ellos|ellas|ustedes)|yo|tú|él\/ella|él|ella|usted|nosotros\/as|nosotros|nosotras|vosotros|vosotras|ellos\/ellas|ellos|ellas|ustedes)\s+(?=\S)/i;
  const esPron = a => { a = String(a || "").trim().toLowerCase(); return PRO.includes(a) || TON.includes(a) || RPRO.test(a + " x"); };
  /* «yo soy» → {k:"p", a:"yo", r:"soy"} · «la mesa» → {k:"a", …}; solo palabras o formas (hasta 4 palabras detrás), no frases largas */
  function parte(tx) { const s = String(tx || ""), p = s.match(RPRO), m = p || s.match(RART); if (!m) return null; const r = s.slice(m[0].length); return r.split(/\s+/).length > 4 || /[.!?¿¡,;]/.test(r) ? null : { k: p ? "p" : "a", a: m[1], r }; }
  const plural = a => /^(a )?(nosotr|vosotr|ell[oa]s|ustedes)/i.test(a);
  /* ---------- preguntas que salen solas ---------- */
  function preguntas(L, quiere, inf) {                                              // L = [{a, v, neg, p, num}] · quiere = {quien, forma, une, neg}
    const out = [], K = x => x.neg + "|" + (x.num || 1), G = {}; L.filter(x => x.a && x.v).forEach(x => (G[K(x)] = G[K(x)] || []).push(x)); const rot = (A, i) => A.map((_, j) => A[(i + j * 3 + 1) % A.length]);
    const pista = inf ? { pista: inf } : {};
    Object.values(G).forEach(g => {
      if (quiere.quien) g.forEach((x, i) => { const mal = [...new Set(rot(g, i).filter(y => y.v !== x.v).map(y => y.a))].slice(0, 3); if (mal.length) out.push({ tipo: "elegir", texto: "___ " + x.v, correcta: [x.a], incorrectas: mal }); });
      if (quiere.forma) g.forEach(x => out.push(Object.assign({ tipo: "hueco", texto: x.a + " [" + x.v + "]" }, pista)));
      if (quiere.une) { const u = g.filter((x, i) => g.findIndex(y => y.v === x.v) === i); for (let i = 0; i < u.length; i += 6) { let s = u.slice(i, i + 6); if (s.length < 3) s = u.slice(-3); if (s.length >= 3) out.push({ tipo: "relaciona", texto: "", pares: s.map(x => ({ a: x.a, b: x.v })) }); } }
    });
    if (quiere.neg) L.filter(x => x.a && x.v && !x.neg).forEach(x => out.push({ tipo: "escribe", texto: "Dilo en negativo: " + x.a + " " + x.v, texto_et: "Ütle eitavalt: " + x.a + " " + x.v, texto_en: "Say it in the negative: " + x.a + " " + x.v, texto_ru: "Скажи с отрицанием: " + x.a + " " + x.v, correcta: [x.a + " no " + x.v, "no " + x.v] }));
    return out;
  }
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pers = a => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${plural(a) ? "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3 3-5 6-5s6 2 6 5M16 5.500a3 3 0 0 1 0 5.500M17.500 14.500c2 .600 3.500 2.200 3.500 4.500" : "M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.600-4 3.600-6 7.500-6s6.900 2 7.500 6"}"/></svg>`;
  const pastilla = (k, a) => `<span class="pre ${k === "p" ? "pp" : "pa"}">${k === "p" ? pers(a) : ""}${esc(a)}</span>`;
  /* texto → con la pastilla delante, si lleva artículo o pronombre; en las formas, lo obligatorio (me, te, le…) en negrita */
  const html = tx => { const x = parte(tx); if (!x) return esc(tx); const m = x.k === "p" && x.r.match(/^(no )?(me|te|se|le|nos|os|les)( .+)$/i); return pastilla(x.k, x.a) + " " + (m ? esc(m[1] || "") + "<b>" + esc(m[2]) + "</b>" + esc(m[3]) : esc(x.r)); };
  const A = { PRO, TON, presente, tipoDe, personas, columnas, forma, fichas, estonio, esPron, parte, preguntas, pastilla, html, base };
  if (typeof module !== "undefined" && module.exports) module.exports = A; root.VERBOS = A;

  /* ======================= PANTALLAS (solo navegador) ======================= */
  if (typeof document === "undefined") return;
  A.ui = function (V) {
    const { t, openModal, toast } = V, e = s => V.esc(s);
    const seg = (id, l, v, O) => `<div class="vbc"><span id="vbL${id}">${e(t(l))}</span><div class="vista vbseg" role="group" aria-labelledby="vbL${id}">${O.map(([k, n]) => `<button type="button" data-vb="${id}:${k}" aria-pressed="${String(v) === String(k)}">${e(n)}</button>`).join("")}</div></div>`;
    /* ¿Qué vas a crear? */
    const elegir = () => openModal(`<h2>${e(t("vbQue"))}</h2><div class="vbtipos">${[["n", pastilla("a", "la") + " manzana", "õun", "vbK_n"], ["v", pastilla("p", "yo") + " soy", "mina olen", "vbK_v"], ["o", "¡Buenos días!", "Tere hommikust!", "vbK_o"]].map(([k, a, b, l], i) =>
      `<button type="button" class="vbtipo" data-vk0="${k}"${i ? "" : " autofocus"}><span class="vbej"><b>${a}</b><small>${e(b)}</small></span><span class="vbn"><b>${e(t(l))}</b><small>${e(t(l + "h"))}</small></span></button>`).join("")}</div><div class="mbtns"><button class="btn" data-close>${e(t("cancel"))}</button></div>`,
      { wide: true, onOpen: (m, done) => m.querySelectorAll("[data-vk0]").forEach(b => b.onclick = () => done(b.dataset.vk0)) });
    /* verbo, tiempo y formas */
    const panel = vb => `<div class="vbc vbinf"><label for="vbInf">${e(t("vbVerbo"))}</label><span><input class="field" id="vbInf" value="${e(vb.inf)}" maxlength="30" autocomplete="off" autocapitalize="none" spellcheck="false" lang="es"><button type="button" class="btn" id="vbOk">${e(t("vbRellena"))}</button></span></div>
      ${seg("tipo", "vbComo", vb.tipo, [["n", t("vbT_n")], ["s", t("vbT_s")], ["g", t("vbT_g")]])}<div class="vbc"><span>${e(t("vbTiempo"))}</span><b class="vbpres">${e(t("vbPres"))}</b></div>
      ${vb.tipo === "g" ? seg("num", "vbCosas", vb.num || 1, [[1, t("vbN1")], [2, t("vbN2")], [3, t("vbF_2")]]) : ""}${seg("f", "vbFormas", vb.f, [["2", t("vbF_2")], ["s", t("vbF_s")], ["n", t("vbF_n")]])}${seg("reg", "vbReg", vb.reg, [["es", t("vbR_es")], ["am", t("vbR_am")]])}`;
    /* tabla: una fila por persona y, por cada forma, español + idioma */
    function tabla(vb, rows, es, ot, nomOt, idOt) {
      const C = columnas(vb), P = [...new Set(rows.map(r => (r.ex || {}).p).filter(Boolean))].sort((a, b) => a - b), f = (p, c) => rows.find(r => (r.ex || {}).p === p && !!(r.ex || {}).neg === !!c.neg && ((r.ex || {}).num || 1) === c.num);
      const cab = c => t(c.neg ? "vbF_n" : "vbF_s") + (vb.tipo === "g" && vb.num === 3 ? " · " + t(c.num === 2 ? "vbN2" : "vbN1") : "");
      const inp = (r, col, l) => r ? `<input data-vbr="${e(r.id)}" data-vbc="${e(col)}" value="${e(r.v[col] || "")}" aria-label="${e(((r.a || {})[es] || "") + " · " + l)}" lang="${col === es ? "es" : e(idOt || "")}" autocomplete="off" spellcheck="false">` : "";
      return `<div class="twrap"><table class="vbtab"><thead><tr><th scope="col">${e(t("vbPron"))}</th>${C.map(c => `<th scope="col">${e(cab(c))}</th>${ot ? `<th scope="col">${e(nomOt)}</th>` : ""}`).join("")}</tr></thead><tbody>${P.map(p => { const r0 = rows.find(r => (r.ex || {}).p === p); return `<tr><th scope="row">${pastilla("p", (r0.a || {})[es] || "")}</th>${C.map(c => { const r = f(p, c); return `<td>${inp(r, es, cab(c))}</td>${ot ? `<td>${inp(r, ot, nomOt)}</td>` : ""}`; }).join("")}</tr>`; }).join("")}</tbody></table></div>`;
    }
    const lado = (vb, rows, es, ot) => { const x = rows.find(r => (r.v || {})[es]) || { a: {}, v: {} }, s = rows.find(r => (r.ex || {}).p === 5) || x, d = rows.find(r => (r.ex || {}).p === 2) || x, w = (r, c) => (r.v || {})[c] || "", neg = rows.some(r => !(r.ex || {}).neg);
      return `<section class="vbtarj"><h3>${e(t("vbTarj"))}</h3><div><p>${html(((x.a || {})[es] || "") + " " + w(x, es))}</p><small>${e(w(x, ot))}</small></div></section><section><h3>${e(t("vbSolas"))}</h3><ul class="vbsol"><li><b>${e(t("vbQ_quien"))}</b><span>___ ${e(w(s, es))} → ${e((s.a || {})[es] || "")}</span></li><li><b>${e(t("vbQ_forma"))}</b><span>${e((d.a || {})[es] || "")} ___ → ${e(w(d, es))}</span></li><li><b>${e(t("vbQ_une"))}</b><span>${e(t("vbQ_uneH"))}</span></li>${neg ? `<li><b>${e(t("vbQ_neg"))}</b><span>${e(((x.a || {})[es] || "") + " " + w(x, es))} → no ${e(w(x, es))}</span></li>` : ""}</ul></section>`; };
    /* ▶ Ver en clase: la tabla a pantalla entera; cada casilla se destapa con un toque */
    function clase(titulo, sub, vb, F) {
      const C = columnas(vb).filter(c => F.some(x => !!x.neg === !!c.neg && x.num === c.num)), P = [...new Set(F.map(x => x.p))].sort((a, b) => a - b); let modo = "0", ab = new Set();
      const d = document.createElement("div"), antes = document.activeElement; d.className = "vbclase"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", titulo);
      const cel = (k, tx, h, tap) => { const ve = !tap || ab.has(k); return `<button type="button" data-cel="${k}" class="${ve ? "" : "tapa"}" aria-label="${ve ? e(tx) : e(t("vbDest"))}"${tap ? "" : " data-fija"}>${ve ? h : "?"}</button>`; };
      const pinta = () => { const foco = document.activeElement && d.contains(document.activeElement) ? document.activeElement.dataset.cel || document.activeElement.dataset.vbm : null;
        d.innerHTML = `<header><h1>${e(titulo)} <small>${e(sub)}</small></h1><div class="vista" role="group" aria-label="${e(t("vbTapa"))}">${[["0", "vbVer"], ["f", "vbTapF"], ["p", "vbTapP"]].map(([k, l]) => `<button type="button" data-vbm="${k}" aria-pressed="${modo === k}"><span>${e(t(l))}</span></button>`).join("")}</div><button type="button" class="xbtn" data-vbx aria-label="${e(t("close"))}">✕</button></header>
          <div class="vbgrid" style="--c:${C.length}"><span class="vbh">${e(t("vbQ_quien"))}</span>${C.map(c => `<span class="vbh">${c.neg ? "no " : ""}${e(vb.tipo === "g" ? forma(vb, 1, 0, c.num).v.replace(/^me /, "") : vb.inf)}</span>`).join("")}${P.map(p => { const x0 = F.find(x => x.p === p); return cel("p" + p, x0.a, pastilla("p", x0.a), modo === "p") + C.map(c => { const x = F.find(y => y.p === p && !!y.neg === !!c.neg && y.num === c.num); return x ? cel(`c${p}${c.neg}${c.num}`, x.v, e(x.v), modo === "f") : "<span></span>"; }).join(""); }).join("")}</div>`;
        if (foco) { const b = d.querySelector(`[data-cel="${foco}"],[data-vbm="${foco}"]`); if (b) b.focus(); } };
      const fin = () => { document.removeEventListener("keydown", tecla, true); d.remove(); try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (x) {} if (antes && antes.isConnected) antes.focus(); };
      const tecla = ev => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); fin(); } };
      d.addEventListener("click", ev => { const m = ev.target.closest("[data-vbm]"), c = ev.target.closest("[data-cel]"); if (ev.target.closest("[data-vbx]")) return fin(); if (m) { modo = m.dataset.vbm; ab.clear(); return pinta(); }
        if (c && !("fija" in c.dataset)) { const k = c.dataset.cel; ab.has(k) ? ab.delete(k) : ab.add(k); pinta(); } else if (c) { const p = +c.dataset.cel.slice(1, 2), x = c.dataset.cel[0] === "p" ? F.find(y => y.p === p) : F.find(y => `c${y.p}${y.neg ? 1 : 0}${y.num}` === c.dataset.cel); if (x) V.speak(c.dataset.cel[0] === "p" ? x.a : x.a + " " + x.v); } });
      document.addEventListener("keydown", tecla, true); document.body.append(d); pinta(); d.querySelector("[data-vbm]").focus(); try { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } catch (x) {}
    }
    /* ➕ Crear set con las preguntas que salen solas */
    async function crearSet(nombre, inf, F) {
      const hay = F.some(x => !x.neg), Q = [["quien", "vbQ_quien"], ["forma", "vbQ_forma"], ["une", "vbQ_une"], ...(hay ? [["neg", "vbQ_neg"]] : [])];
      const q = await openModal(`<h2>➕ ${e(t("s14bCreate"))}</h2><p class="muted">${e(t("vbSolas"))}</p>${Q.map(([k, l]) => `<label class="fcopt"><input type="checkbox" data-vq="${k}" checked> ${e(t(l))} <small class="muted" data-vn="${k}"></small></label>`).join("")}<div class="mbtns"><button class="btn" data-close>${e(t("cancel"))}</button><button class="btn acc" id="vbCrea">${e(t("create"))}</button></div>`,
        { onOpen: (m, done) => { Q.forEach(([k]) => m.querySelector(`[data-vn="${k}"]`).textContent = "· " + t("s14NQ", { n: preguntas(F, { [k]: 1 }, inf).length })); const lee = () => { const o = {}; m.querySelectorAll("[data-vq]").forEach(i => { if (i.checked) o[i.dataset.vq] = 1; }); return o; };
          m.addEventListener("change", () => m.querySelector("#vbCrea").disabled = !Object.keys(lee()).length); m.querySelector("#vbCrea").onclick = () => done(lee()); } });
      if (!q) return; const L = preguntas(F, q, inf); if (!L.length) return toast(t("fcEmpty"), true);
      const id = await V.crearSet({ name: nombre, tipo: "elegir", tiempo: 20 }, L.map(x => window.QM ? QM.normalizar(x) : x)); toast("✔ " + t("vbHecho", { n: L.length })); return id;
    }
    return { elegir, panel, tabla, lado, clase, crearSet };
  };
})(typeof window !== "undefined" ? window : globalThis);
