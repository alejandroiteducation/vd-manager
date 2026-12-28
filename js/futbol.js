/* VD Manager · v0.46 · ⚽ Fútbol: reglas, puntos y sorteo de jugadas. Todos contra todos y a ritmo propio, sobre la parte común (js/jugadas.js). A demanda: V.jugadas("gol"). La Tanda de penaltis es otro juego (clave «futbol»): js/tanda.js
   Dibujo: js/fut-cine.js (FUT) · sonido: js/fut-son.js (FUTSON) · imágenes: img/fut/ (y los cofres y el público del 🏀) · textos: i18n/s46g.js (gl_* los del dibujo, glF_* la pizarra, glTe_* los avisos en el móvil)
   Decidido por Alejandro (28/12/2026), en claude/vd-manager/futbol.md §2: aciertas, 80 % buena y 20 % mala; fallas, siempre mala; nadie baja de 0; al acertar, nunca tarjeta, protesta ni gol en contra o en propia puerta.
   «Lo importante son las estadísticas de aciertos y errores»: los puntos no protegen a nadie. Las frecuencias las puso Claude: a ajustar jugando, solo aquí. */
window.FUTBOL = (function () {
  "use strict";
  const V = () => window.VDC, t = (k, v) => V().t(k, v), az = () => Math.random(), uno = L => L[Math.floor(az() * L.length)];
  const PEOR = .2, VARF = .4, VART = .6, VARL = 1 / 3, PROT = .5;      // mala al acertar · VAR en un fuera de juego, en una tarjeta y en un gol entre líneas · protesta
  /* al acertar, buena: normal y con racha buena (3 aciertos seguidos) */
  const BUENA = { gol: 30, linea: 4, pase: 11, largo: 8, favor: 10, entrada: 9, paradon: 9, intercepta: 8, asis: 11 }, FUEGO = { gol: 47, linea: 6, pase: 6, largo: 5, favor: 7, entrada: 7, paradon: 7, intercepta: 5, asis: 10 };
  /* al acertar, mala · al fallar: normal y con racha mala (3 fallos seguidos) */
  const LEVE = { interceptan: 18, fuera: 18, encontra: 18, fallalinea: 18, fallaasis: 14, cantada: 8, cantadagol: 6 }, MALA = { encontra: 18, interceptan: 17, fuera: 15, encontragol: 15, amarilla: 13, fallalinea: 10, fallaasis: 5, cantada: 4, roja: 3 }, GRAVE = { encontragol: 35, amarilla: 25, encontra: 15, fallaasis: 15, roja: 10 };
  const GOLES = ["derecha", "izquierda", "volea", "cabeza", "chilena", "regate", "falta", "penalti", "culo", "folha", "folhamira", "zapatazo", "tresregates"], ESPECIAL = ["panenka", "olimpico", "tacon", "escorpion"];      // los especiales, solo con racha buena
  const VERS = { paradon: ["paradon", "parapie", "bloca", "unamano"], asis: ["asiscuchara", "asishueco", "asisvolea", "asistacon", "asismirar"], encontragol: ["contra", "propia", "cantadagol"], fallaasis: ["fallaasis", "fallaasisel"] };
  const PTS = { gol: 100, linea: 100, pase: 10, largo: 20, favor: 40, entrada: 30, paradon: 50, intercepta: 20, asis: 50, interceptan: 20, fuera: 20, encontra: 50, fallalinea: 20, fallaasis: 50, cantada: 20, gol_: 100, amarilla: 100, doble: 200, roja: 300, var: 50 }, TARJ = ["amarilla", "doble", "roja"];
  const sorteo = T => { const L = Object.entries(T); let r = az() * L.reduce((a, x) => a + x[1], 0); for (const [k, w] of L) if ((r -= w) < 0) return k; return L[0][0]; }, sin = (T, no) => Object.fromEntries(Object.entries(T).filter(x => !no.includes(x[0])));
  const pts = o => +o.score || 0;

  /* Qué sale. c = {ok, ult (última pregunta), fuego (racha buena), S (su marcador jg), L (los demás, de más a menos puntos), yo (sus puntos), k (nº de la pregunta)}
     → {ok, ult, q, g (de qué grupo), k (jugada), caso, otro, cofre: [los tres de dentro]}. No cambia nada: lo que pasa, en aplica() */
  function plan(c) {
    const S = c.S, L = c.L, con = L.filter(o => pts(o) > 0), mala = (S.mal || 0) >= 3, p = { ok: c.ok, ult: c.ult, q: c.k == null ? null : c.k };
    if (S.vr) return Object.assign(p, { g: "var", k: c.ok ? "varbien" : "varmal", caso: S.vr.c });
    if (!c.ok && S.pr && az() < PROT) return Object.assign(p, { g: "protesta", k: S.am ? "protestaroja" : "protesta", caso: S.pr === "fuera" ? "fuera" : undefined });
    let g;
    if (c.ok && mala) g = "gol";                                                                                       // remontada: el primer acierto tras una racha mala
    else if (c.ok && az() >= PEOR) g = sorteo(sin(c.fuego ? FUEGO : BUENA, [...(con.length ? [] : ["favor", "entrada", "paradon", "intercepta"]), ...(L.length ? [] : ["asis"])]));      // no se roba a quien no tiene
    else g = sorteo(sin(c.ok ? LEVE : mala ? GRAVE : MALA, con.length ? [] : ["fallaasis"]));
    p.g = g; p.k = g === "gol" ? gol(c) : g === "amarilla" ? (S.am ? "doble" : "amarilla") : VERS[g] ? uno(VERS[g]) : g;
    if (g === "paradon") p.cofre = con.slice(0, 3);                                                                    // tres cofres con los tres primeros
    else if (g === "favor") p.otro = uno(con.slice(0, Math.max(1, Math.ceil(L.length / 2))));                           // uno de la mitad de arriba
    else if (g === "entrada") p.otro = con.filter(o => pts(o) > c.yo).pop() || con[0];                                  // el que va justo delante
    else if (g === "intercepta") p.otro = uno(con);
    else if (g === "asis") p.otro = L[L.length - 1];                                                                   // el último
    else if (g === "fallaasis") p.otro = con[0];                                                                       // el primero
    else if (L.length) p.otro = g === "interceptan" ? uno(L.slice(-3)) : uno(L);                                       // el rival que sale en el dibujo
    return p;
  }
  /* con racha buena, cuatro de cada diez son especiales; nunca uno de los últimos cuatro */
  function gol(c) { const u = c.S.ug || [], L = c.fuego && az() < .4 ? ESPECIAL : GOLES, Q = L.filter(x => !u.includes(x)); return uno(Q.length ? Q : L); }

  /* Lo que pasa. A: suma(n) → lo que cambia de verdad (nadie baja de 0) · manda(quién, {k, m, n}) · aviso(clave, datos). S: su marcador jg, que se queda al día → las escenas [{tipo, pts, otro, caso, robo}] */
  function aplica(p, o, A, S) {
    const vr = S.vr, yo = A.nombre, E = [], pon = (tipo, n, mas) => { E.push(Object.assign({ tipo, pts: n, otro: o }, mas)); }, nom = o ? o.name : ""; S.mal = p.ok ? 0 : (S.mal || 0) + 1; S.pr = null; S.vr = null;
    const roba = n => { const q = Math.min(n, pts(o)); A.suma(q); A.manda(o, { k: "quita", m: p.g, n: q }); A.aviso("glF_" + p.g, { a: yo, b: nom, n: q }); pon(p.k, q, { robo: q }); }, resta = (n, mas) => { const q = -A.suma(-n); pon(p.k, -n, mas); return q; };
    const alVar = (c, y, am) => { S.vr = { c, y, am: am || 0, q: p.ok || p.q == null ? null : p.q }; pon("var", 0, { caso: c }); };
    if (p.g === "var") {
      const c = vr.c, tarj = TARJ.includes(c), n = p.k === "varbien" ? (c === "linea" ? PTS.var : vr.y) : c === "linea" ? -PTS.linea : c === "fuera" ? -PTS.fuera : -PTS.var; A.suma(n); if (tarj && p.k === "varbien") S.am = vr.am; pon(p.k, n, { caso: c });
    } else if (p.g === "protesta") { const am = S.am; S.am = am ? 0 : 1; resta(am ? PTS.doble : PTS.amarilla, { caso: p.caso }); }
    else if (p.g === "gol") { S.ug = [...(S.ug || []), p.k].slice(-4); A.suma(PTS.gol); pon(p.k, PTS.gol); }
    else if (p.g === "linea") { A.suma(PTS.linea); pon(p.k, PTS.linea); if (!p.ult && az() < VARL) alVar("linea", 0); }
    else if (p.g === "pase" || p.g === "largo") { A.suma(PTS[p.g]); pon(p.k, PTS[p.g]); }
    else if (["favor", "entrada", "paradon", "intercepta"].includes(p.g)) roba(PTS[p.g]);
    else if (p.g === "asis") { A.suma(PTS.asis); A.manda(o, { k: "da", m: "asis", n: PTS.asis }); A.aviso("glF_asis", { a: yo, b: nom, n: PTS.asis }); pon(p.k, PTS.asis); }
    else if (p.g === "interceptan") { const q = resta(PTS.interceptan); if (q && o) { A.manda(o, { k: "da", m: "interceptan", n: q }); A.aviso("glF_interceptan", { a: yo, b: nom, n: q }); } }
    else if (p.g === "fallaasis") { resta(PTS.fallaasis); const q = Math.min(PTS.fallaasis, pts(o)); A.manda(o, { k: "quita", m: p.k, n: q }); A.aviso("glF_" + p.k, { a: yo, b: nom, n: PTS.fallaasis }); }
    else if (p.g === "fuera") { const y = resta(PTS.fuera); if (!p.ult && az() < VARF) alVar("fuera", y); else S.pr = "fuera"; }
    else if (p.g === "encontra") { resta(PTS.encontra); S.pr = "falta"; }
    else if (p.g === "encontragol" || p.k === "cantadagol") resta(PTS.gol_);
    else if (p.g === "amarilla" || p.g === "roja") { const am = S.am || 0, y = resta(PTS[p.k]); S.am = p.k === "amarilla" ? 1 : 0; if (!p.ult && az() < VART) alVar(p.k, y, am); }
    else resta(PTS[p.g] || 20);                                                                                        // cantada, fallalinea
    return E;
  }
  /* tras una tarjeta o un fuera de juego que van al VAR, se repite la pregunta fallada («puede repetirse la pregunta fallada», croquis de Alejandro) */
  const repite = S => S.vr && S.vr.q != null ? S.vr.q : -1;
  /* lo que me hacen los demás: al momento → {suma, tx, bien} */
  function recibe(o, de, tengo) { const n = Math.max(0, Math.round(+o.n || 0)); if (o.k === "quita") { const q = Math.min(n, tengo); return { suma: -q, tx: t("glTe_" + o.m, { b: de, n: q }) }; } if (o.k === "da") return { suma: n, tx: t("glTe_" + o.m, { b: de, n }), bien: true }; return {}; }
  /* la franja de encima de la pregunta: el VAR, la racha mala y la amarilla. {cls, t, h, var, ico: [dibujo, texto]} */
  function franja(S) { const z = S.am ? { ico: ["🟨", t("glB_am")] } : {}; if (S.vr) return Object.assign(z, { cls: "var", var: 1, t: "📺 VAR", h: t("glB_vr_" + (TARJ.includes(S.vr.c) ? "tarjeta" : S.vr.c)) }); if ((S.mal || 0) >= 3) return Object.assign(z, { cls: "mala", t: t("glB_mala"), h: t("glB_malaH") }); return z; }

  let baja = null, hay = false, cof = null;
  const trae = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }), letra = f => document.fonts && document.fonts.load ? document.fonts.load(f, "AÕ").catch(() => 0) : 0;
  /* los fondos y las figuras de la sala, al entrar; las demás imágenes, según salen las jugadas y, mientras tanto, de fondo y de una en una (6 MB en total) */
  const carga = () => baja || (baja = Promise.all([FUT.carga({ ruta: "img/fut/" }).then(() => FUT.trae(["i1", "xi1"])), trae("img/bask/cofres.webp").then(i => { cof = i; }), letra("20px Bungee"), letra("900 20px Onest"), letra("800 20px Onest")]).then(() => { hay = true; const ah = (navigator.connection || {}).saveData; if (!ah) setTimeout(() => FUT.todo().catch(() => 0), 4000); return true; }, e => { console.warn("fútbol", e); baja = null; return false; }));
  return {
    ico: "⚽", pre: "gl_", MAL: 3000, PTS, plan, aplica, repite, recibe, franja, carga, BUENA, FUEGO, LEVE, MALA, GRAVE, GOLES, ESPECIAL,      // el aspecto y la luz (mio, jugador, distinto…) los pone js/jugadas.js
    listo: () => !!(window.FUT && window.FUTSON), imagenes: () => hay, escena: (el, o) => FUT.escena(el, o), cofre: () => cof, retrato: (cv, j) => FUT.retrato(cv, j),
    sonidos: o => FUTSON(Object.assign({ publico: { vitores: "img/bask/vitores.mp3", uuuh: "img/bask/uuuh.mp3" } }, o)),
    /* el rival del dibujo cuando no hay ningún compañero: sin nombre y de otro color */
    nadie: yo => ({ nombre: t("gl_rival"), sexo: yo.sexo === "chico" ? "chica" : "chico", c1: yo.c1 === "#F4C20D" ? "#1B86C9" : "#F4C20D", c2: "#23252E", piel: "#C98A5E", pelo: "#2B1D14", dorsal: 4 }),
    esGol: k => k === "linea" || GOLES.includes(k) || ESPECIAL.includes(k),
    grande: u => ESPECIAL.includes(u.k) || u.k === "unamano",
    /* qué jugada se enseña en el proyector si hay varias: la más vistosa. Solo salen las de quien acierta */
    peso: Object.assign(Object.fromEntries([...GOLES, "linea"].map(k => [k, 5])), Object.fromEntries(ESPECIAL.map(k => [k, 9])), { chilena: 7, folhamira: 7, zapatazo: 7, tresregates: 7, culo: 6, unamano: 7, paradon: 6, parapie: 6, bloca: 6, asiscuchara: 7, asishueco: 5, asisvolea: 5, asistacon: 5, asismirar: 5, varbien: 5, varmal: 4, cantadagol: 5, cantada: 4, favor: 3, entrada: 3, fallaasis: 4, fallaasisel: 4, fallalinea: 3, intercepta: 2, interceptan: 2, encontra: 2, fuera: 2, largo: 1, pase: 0 })
  };
})();
