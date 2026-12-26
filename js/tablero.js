/* VD Manager · 14F-1 · Motor de las actividades de clase (fase14f.md §3B). Navegador (window.TABLERO) y node (lógica pura).
   Copia el motor de LearningApps (reparto libre con solapes desde el centro, la tocada encima, cinta que une la pareja, chinchetas por lado,
   franjas en Clasifica, número de posición en Ordena, escala por el lado mayor con posiciones proporcionales) con mejoras: 🔀 repartir lo que queda,
   ↺ reintentar, «14/20», acierto verde visible con ✔, sonido opcional, 🔊 en la tarjeta con idioma por lado, tamaño S/M/L, corrección «al momento»
   (lo correcto se va o se fija) o «✔ al final» en los 4 tipos.
   ACTIVIDAD (setx/{id}): comunes {tarea, tarea_et, lados: [es, et], corr: "momento"|"final", colores, orient: "v"|"h", tam: "S"|"M"|"L", feedback, sonido}
     tarjeta {t, img, imgM, aud, voz, pista}
     relaciona {pares: [{a, b}], extra: [tarjeta]} · clasifica {grupos: [{fondo, items}], mostrar: "una"|"todas", orden: "azar"|"turnos"}
     ordena {items (en el orden correcto), modo: "libre"|"vertical"|"horizontal", numeros} · memory {pares: [{a, b}], ocultar}
   MONTAR (para la pantalla de jugar y, más adelante, la Historia): TABLERO.montar(el, {tipo, x}, o) → {repartir, reintentar, comprobar, destruir, estado}
     o = {semilla, img(id) → dataURL, aud(id) → dataURL, say(texto, idioma), onJugada({ok, key}), onCambio(res), onFin(res), sonido, tam, corr, modo}
     res = {aciertos, total, fallos, intentos, ms, porPareja: {clave: fallos}}
   14F-2 «Imagen» (v0.39-b2, fase14.md §2.46): dos tipos sobre una imagen de fondo (id de la biblioteca; posiciones en %, como las chinchetas de 📍 Diagrama):
     marcas {fondo, marcas: [{x, y, col: 0–3, c: tarjeta (texto, imagen, texto para leer o audio)}], modo: "etiqueta" | "donde", zona: "S"|"M"|"L",
             opciones: "todas" | "color", ayuda, orden: "azar" | "fijo"}
       · Etiqueta: se toca una marca → zona ampliada + las tarjetas en botones grandes → se elige (como «Identificar elementos» de LearningApps)
       · ¿Dónde está?: sale una tarjeta → se toca su sitio en la imagen (acierto dentro de la zona: S/M/L = 5/8/12 % del lado menor)
     puzle  {fondo, preguntas: [preguntas del modelo único], rej: {f, c} | null (automática), fallo: "repite" | "tapada", adivina: "respuesta | otra"}
       · la imagen tapada por casillas numeradas; cada casilla lleva una pregunta (o.preguntar la enseña: js/vq.js); acertar la destapa
       · siempre «al momento»; «💡 ¿Qué es?» (o.adivinar) = +3 y fin · Historia: o.destapadas (casillas ya abiertas) y res.destapadas */
(function (root) {
  "use strict";
  const TIPOS = ["relaciona", "clasifica", "ordena", "memory", "marcas", "puzle", "tabla"];
  const IMAGEN = ["marcas", "puzle"];                                     // 14F-2: necesitan imagen de fondo
  const ICO = { relaciona: "🔗", clasifica: "🗂", ordena: "🔢", memory: "🃏", marcas: "📍", puzle: "🖼", tabla: "📋" };
  const MIN = { relaciona: 3, clasifica: 2, ordena: 3, memory: 3, marcas: 3, puzle: 4, tabla: 4 };
  const ZONA = { S: 5, M: 8, L: 12 };                                     // radio de acierto de una marca, en % del lado menor de la imagen
  const PZMAX = 36;                                                       // casillas del Puzle de preguntas (6 × 6)
  const QMx = () => root.QM || (typeof require !== "undefined" ? (() => { try { return require("./preguntas.js"); } catch (e) { return null; } })() : null);
  const TAM = { S: .8, M: 1, L: 1.22 };
  const str = v => v == null ? "" : String(v).trim();
  const vals = o => Array.isArray(o) ? o.filter(x => x != null) : o && typeof o === "object" ? Object.keys(o).sort((a, b) => (+a) - (+b)).map(k => o[k]).filter(x => x != null) : [];
  const nrm = s => str(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();

  /* ---------- datos ---------- */
  /* v0.39-b1.1 (§2.45): una cosa por tarjeta, como LearningApps: m = "t" texto · "img" imagen · "tts" texto para leer · "aud" audio · "vid" vídeo
     (vid = {u: URL de YouTube, Vimeo o .mp4, ini, fin} en segundos). Las tarjetas de la b1 sin m: audio → aud, imagen → img, voz → tts, si no, texto.
     El texto se guarda siempre (en imagen, audio y vídeo es el nombre interno: lista de fallos, ampliar). pista = «Sugerencia». */
  const MEDIOS = ["t", "img", "tts", "aud", "vid"];
  function vidOf(v) { if (!v) return null; if (typeof v === "string") v = { u: v }; const u = str(v.u); if (!u) return null; const o = { u }, a = +v.ini, b = +v.fin; if (a > 0) o.ini = Math.round(a * 10) / 10; if (b > 0 && (!o.ini || b > o.ini)) o.fin = Math.round(b * 10) / 10; return o; }
  function medio(c) { if (!c) return "t"; if (MEDIOS.includes(c.m)) return c.m; if (c.aud && !c.img) return "aud"; if (c.img) return "img"; if (c.vid) return "vid"; if (c.voz) return "tts"; return "t"; }
  function carta(c) {
    if (c == null) return { m: "t", t: "" }; if (typeof c === "string") return { m: "t", t: str(c) };
    const m = medio(c), o = { m, t: str(c.t) };
    if (m === "img" && c.img) { o.img = str(c.img); if (c.imgM) o.imgM = true; }
    if (m === "aud" && c.aud) o.aud = str(c.aud);
    if (m === "vid") { const v = vidOf(c.vid); if (v) o.vid = v; }
    if (str(c.pista)) o.pista = str(c.pista); if (c.ia === 1 && m === "t") o.ia = 1;      // ia = la escribió la traducción automática y nadie la ha confirmado
    return o;
  }
  const vacia = c => { if (!c) return true; const m = medio(c); return m === "img" ? !c.img : m === "aud" ? !c.aud : m === "vid" ? !vidOf(c.vid) : !str(c.t); };
  /* firma de una tarjeta: dos tarjetas con el mismo contenido valen lo mismo (como LearningApps) */
  const sig = c => { if (!c) return ""; const m = medio(c); if (m === "img") return "i|" + c.img; if (m === "aud") return "a|" + c.aud; if (m === "vid") { const v = vidOf(c.vid) || {}; return "v|" + v.u + "|" + (v.ini || 0) + "|" + (v.fin || 0); } return "t|" + nrm(c.t); };
  /* vídeo: YouTube, Vimeo o enlace a un archivo (.mp4, .webm…) */
  function vidInfo(u) {
    u = str(u); let m; if (!u) return null;
    if ((m = u.match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/)) || (m = u.match(/^([\w-]{11})$/))) return { type: "yt", id: m[1], thumb: "https://img.youtube.com/vi/" + m[1] + "/mqdefault.jpg" };
    if ((m = u.match(/vimeo\.com\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/)?(\d{6,})/))) return { type: "vimeo", id: m[1] };
    if (/^https?:\/\/\S+\.(mp4|webm|ogv|ogg|mov|m4v)(\?\S*)?$/i.test(u)) return { type: "mp4", url: u };
    return null;
  }
  function norm(tipo, x) {
    x = x || {}; const o = {
      tarea: str(x.tarea), tarea_et: str(x.tarea_et), lados: [str((x.lados || [])[0]) || "es", str((x.lados || [])[1]) || "et"],
      corr: x.corr === "final" ? "final" : "momento", ocultarOk: x.ocultarOk != null ? !!x.ocultarOk : x.ocultar != null ? !!x.ocultar : tipo === "relaciona", colores: !!x.colores, orient: x.orient === "h" ? "h" : "v", tam: TAM[x.tam] ? x.tam : "M",
      feedback: str(x.feedback), sonido: x.sonido !== false
    };
    if (tipo === "relaciona" || tipo === "memory") o.pares = vals(x.pares).map(p => ({ a: carta(p && p.a), b: carta(p && p.b) })).filter(p => !vacia(p.a) || !vacia(p.b));
    if (tipo === "relaciona") o.extra = vals(x.extra).map(carta).filter(c => !vacia(c)).slice(0, 3);
    if (tipo === "clasifica") { o.grupos = vals(x.grupos).map(g => ({ fondo: carta(g && g.fondo), items: vals(g && g.items).map(carta).filter(c => !vacia(c)) })).filter(g => !vacia(g.fondo) || g.items.length);
      o.mostrar = x.mostrar === "todas" ? "todas" : "una"; o.orden = x.orden === "turnos" ? "turnos" : "azar"; }
    if (tipo === "ordena") { o.items = vals(x.items).map(carta).filter(c => !vacia(c)); o.modo = ["libre", "horizontal"].includes(x.modo) ? x.modo : "vertical"; o.numeros = x.numeros !== false; }
    if (tipo === "marcas") {
      o.fondo = str(x.fondo); o.modo = x.modo === "donde" ? "donde" : "etiqueta"; o.zona = ZONA[x.zona] ? x.zona : "M"; o.opciones = x.opciones === "color" ? "color" : "todas";
      o.ayuda = !!x.ayuda; o.orden = x.orden === "fijo" ? "fijo" : "azar";
      o.marcas = vals(x.marcas).map(m => { const c = carta(m && m.c); if (c.m === "vid") c.m = "t"; const q = { x: pct(m && m.x), y: pct(m && m.y), col: Math.max(0, Math.min(3, Math.round(+(m && m.col) || 0))), c }; return q; })
        .filter(m => !vacia(m.c) || m.x != null);
    }
    if (tipo === "puzle") {
      o.fondo = str(x.fondo); o.corr = "momento"; o.fallo = x.fallo === "tapada" ? "tapada" : "repite"; o.adivina = str(x.adivina);
      const f = Math.round(+(x.rej && x.rej.f) || 0), c = Math.round(+(x.rej && x.rej.c) || 0); o.rej = f >= 1 && c >= 1 && f * c >= 2 && f <= 6 && c <= 6 ? { f, c } : null;
      o.preguntas = vals(x.preguntas).filter(q => q && typeof q === "object" && q.tipo);
    }
    /* v0.45-b2 · 📋 Tabla (se juega y se edita con js/tabla.js): {esq, cols: [texto], filas: [{t, c: [{t, d}]}], modo, tildes}. Las filas y columnas vacías no salen */
    if (tipo === "tabla") {
      const en = (L, i) => L == null ? null : L[i], C = vals(x.cols).map(str), F = vals(x.filas).map(f => ({ t: str(f && f.t), c: C.map((_, j) => { const z = en(f && f.c, j) || {}; return z.d && str(z.t) ? { t: str(z.t), d: 1 } : { t: str(z.t) }; }) })).filter(f => f.t || f.c.some(z => z.t)), J = C.map((_, j) => j).filter(j => C[j] || F.some(f => f.c[j].t));
      o.modo = x.modo === "escribe" ? "escribe" : "arrastra"; o.tildes = !!x.tildes; o.esq = str(x.esq); o.cols = J.map(j => C[j]); o.filas = F.map(f => ({ t: f.t, c: J.map(j => f.c[j]) }));
    }
    return o;
  }
  const pct = v => { if (v == null || v === "" || isNaN(+v)) return null; return Math.round(Math.max(0, Math.min(100, +v)) * 10) / 10; };
  /* 14F-2 · preguntas del Puzle que se pueden jugar (modelo único: QM.validar; sin QM, las que tienen tipo) */
  function pzValidas(L) { const QM = QMx(); return vals(L).filter(q => q && q.tipo && (!QM || !QM.validar(QM.normalizar(q)).filter(e => e !== "tiempo").length)); }
  /* cuántos elementos tiene (lo que sale en la tarjeta: «20 parejas») */
  function cuenta(tipo, x) {
    if (!x) return 0; if (tipo === "relaciona" || tipo === "memory") return vals(x.pares).length;
    if (tipo === "clasifica") return vals(x.grupos).reduce((a, g) => a + vals(g && g.items).length, 0);
    if (tipo === "ordena") return vals(x.items).length;
    if (tipo === "marcas") return vals(x.marcas).length;
    if (tipo === "puzle") return vals(x.preguntas).length; if (tipo === "tabla") return norm("tabla", x).filas.reduce((a, f) => a + f.c.filter(z => z.t && !z.d).length, 0); return 0;
  }
  /* qué falta para jugar (fase14f.md G5): [] = se puede jugar */
  function valida(tipo, x) {
    const o = norm(tipo, x), out = [];
    if (tipo === "relaciona" || tipo === "memory") {
      const ok = o.pares.filter(p => !vacia(p.a) && !vacia(p.b)).length; if (ok < MIN[tipo]) out.push("min");
      if (o.pares.some(p => vacia(p.a) || vacia(p.b))) out.push("medias");
    } else if (tipo === "clasifica") {
      const G = o.grupos.filter(g => g.items.length); if (G.length < 2 || G.some(g => g.items.length < 2)) out.push("min");
      if (o.grupos.some(g => vacia(g.fondo))) out.push("fondo");
    } else if (tipo === "ordena") { if (o.items.length < MIN.ordena) out.push("min"); }
    else if (tipo === "marcas") {
      if (!o.fondo) out.push("imagen");
      if (o.marcas.filter(m => m.x != null && !vacia(m.c)).length < MIN.marcas) out.push("min");
      if (o.marcas.some(m => m.x == null)) out.push("sitio");
      if (o.marcas.some(m => m.x != null && vacia(m.c))) out.push("vacias");
    } else if (tipo === "puzle") {
      if (!o.fondo) out.push("imagen");
      if (pzValidas(o.preguntas).length < MIN.puzle) out.push("min");                    // las incompletas no bloquean: no salen (el editor avisa)
    }
    else if (tipo === "tabla") { if (cuenta("tabla", x) < MIN.tabla) out.push("min"); if (o.cols.length > 1 && o.cols.some(c => !c)) out.push("cols"); if (o.filas.some(f => !f.t)) out.push("filas"); }
    else out.push("tipo");
    return out;
  }

  /* ---------- azar con semilla ---------- */
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const barajar = (L, r) => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- fichas del tablero ----------
     relaciona: lado "a" y "b" (key = nº de pareja; los distractores, lado "b" con key -1) · memory: igual (a y b) · clasifica: lado "i" (key = grupo)
     ordena: lado "i" (key = posición correcta) */
  function fichas(tipo, x, seed) {
    const o = norm(tipo, x), r = rng(seed || 1), out = []; let n = 0;
    const add = (side, key, c) => out.push({ id: "f" + (n++), side, key, c });
    if (tipo === "relaciona" || tipo === "memory") { o.pares.forEach((p, i) => { if (vacia(p.a) || vacia(p.b)) return; add("a", i, p.a); add("b", i, p.b); }); if (tipo === "relaciona") o.extra.forEach(c => add("b", -1, c)); }
    else if (tipo === "clasifica") {
      let L = []; o.grupos.forEach((g, gi) => g.items.forEach((c, k) => L.push({ gi, k, c })));
      L = barajar(L, r);
      if (o.orden === "turnos") L.sort((p, q) => p.k - q.k || p.gi - q.gi);
      L.forEach(it => add("i", it.gi, it.c));
    } else if (tipo === "ordena") o.items.forEach((c, i) => add("i", i, c));
    return tipo === "clasifica" ? out : barajar(out, r);
  }
  /* ---------- corrección (por contenido: lo repetido vale en cualquiera de sus sitios) ---------- */
  function okPar(tipo, x, fa, fb) {
    if (!fa || !fb || fa.side === fb.side) return false; const A = fa.side === "a" ? fa : fb, Bf = fa.side === "a" ? fb : fa; if (Bf.key === -1) return false;
    const o = norm(tipo, x); return o.pares.some(p => sig(p.a) === sig(A.c) && sig(p.b) === sig(Bf.c));
  }
  function okGrupo(x, f, g) { const o = norm("clasifica", x), G = o.grupos[g]; return !!G && G.items.some(c => sig(c) === sig(f.c)); }
  function okOrden(x, f, pos) { const o = norm("ordena", x); return !!o.items[pos] && sig(o.items[pos]) === sig(f.c); }
  /* lo que ve LearningApps con solapes: posición de lectura por filas (banda = media altura) */
  function ordenLectura(L) {
    const P = L.slice().sort((a, b) => a.y - b.y), rows = [];
    P.forEach(p => { const row = rows.find(rw => Math.abs(rw.y - p.y) < (p.h || 40) * .5); if (row) { row.L.push(p); row.y = row.L.reduce((s, q) => s + q.y, 0) / row.L.length; } else rows.push({ y: p.y, L: [p] }); });
    rows.sort((a, b) => a.y - b.y); return [].concat(...rows.map(rw => rw.L.sort((a, b) => a.x - b.x))).map(p => p.id);
  }

  /* ---------- escala: por el lado mayor (LearningApps: letra = lado/60, tarjeta = 17,5 %) × S/M/L, se encoge con muchas tarjetas hasta un mínimo legible ---------- */
  function escala(W, H, tam, n, frac) {
    const side = Math.max(W, H, 1), f = TAM[tam] || 1, minFont = Math.max(13, side / 120);
    let w = side * .175, font = side / 60; const h = w * .56;
    const need = n * w * h * 1.15, have = W * H * (frac || .62);
    if (need > have) { const k = Math.sqrt(have / need); w *= k; font *= k; }
    w *= f; font *= f;                                                       // S/M/L después de encajar: L se ve más grande aunque se solapen más
    if (font < minFont) { w *= minFont / font; font = minFont; }
    w = Math.max(w, font * 5.5);
    return { w: Math.round(w), h: Math.round(w * .56), hi: Math.round(w * .82), font: Math.round(font * 10) / 10, min: minFont };
  }
  /* ---------- reparto por fuerzas desde el centro (se solapan si no caben) ---------- */
  function reparto(R, W, H, seed, m) {
    m = m == null ? 6 : m; const r = rng(seed || 7), area = R.reduce((s, q) => s + q.w * q.h, 0) || 1, k = Math.max(1, Math.min(1.7, Math.sqrt(.5 * W * H / area)));     // se inflan para repelerse hasta los bordes (LearningApps)
    const P = R.map(q => ({ w: q.w, h: q.h, iw: q.w * k, ih: q.h * k, x: W / 2 + (r() - .5) * W * .12, y: H / 2 + (r() - .5) * H * .12 }));
    const clamp = p => { p.x = Math.min(Math.max(p.x, p.w / 2 + m), Math.max(p.w / 2 + m, W - p.w / 2 - m)); p.y = Math.min(Math.max(p.y, p.h / 2 + m), Math.max(p.h / 2 + m, H - p.h / 2 - m)); };
    const gap = 8;
    for (let it = 0; it < 400; it++) {
      let moved = false;
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j], dx = (a.iw + b.iw) / 2 + gap - Math.abs(a.x - b.x), dy = (a.ih + b.ih) / 2 + gap - Math.abs(a.y - b.y);
        if (dx <= 0 || dy <= 0) continue; moved = true;
        if (dx / (a.iw + b.iw) < dy / (a.ih + b.ih)) { const s = (a.x === b.x ? (r() < .5 ? -1 : 1) : Math.sign(a.x - b.x)) * dx / 2 * .9; a.x += s; b.x -= s; }
        else { const s = (a.y === b.y ? (r() < .5 ? -1 : 1) : Math.sign(a.y - b.y)) * dy / 2 * .9; a.y += s; b.y -= s; }
      }
      P.forEach(clamp); if (!moved) break;
      if (it % 60 === 59 && k > 1) P.forEach(p => { p.iw = Math.max(p.w, p.iw * .93); p.ih = Math.max(p.h, p.ih * .93); });      // no caben infladas: se desinflan poco a poco
    }
    return P.map(p => ({ x: p.x, y: p.y }));
  }
  /* solape de dos rectángulos {x, y (centro), w, h}: fracción del menor */
  function solape(a, b) {
    const ox = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2), oy = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2);
    if (ox <= 0 || oy <= 0) return 0; return ox * oy / Math.min(a.w * a.h, b.w * b.h);
  }
  /* cuadrícula de Memory que cabe sin desplazarse: [cols, filas] */
  function rejilla(n, W, H, asp) {
    asp = asp || 1.3; let best = [n, 1], bs = 0;
    for (let c = 1; c <= n; c++) { const rws = Math.ceil(n / c), cw = W / c, ch = H / rws, s = Math.min(cw, ch * asp); if (s > bs) { bs = s; best = [c, rws]; } }
    return best;
  }
  /* ---------- turnos «¿quién sale?» sin repetir hasta agotar la lista (y sin repetir seguido al volver a empezar) ---------- */
  function turnos(L, seed) {
    const r = rng(seed || 3), base = vals(L).map(str).filter(Boolean); let bolsa = [], ult = "";
    return { next() { if (!base.length) return ""; if (!bolsa.length) { bolsa = barajar(base, r); if (bolsa.length > 1 && bolsa[0] === ult) bolsa.push(bolsa.shift()); } ult = bolsa.shift(); return ult; }, left: () => bolsa.length, size: () => base.length };
  }
  /* ---------- equipos: +1 por acierto; fallo 0 o −1; el turno rota entre equipos ---------- */
  function equipos(names, penal) {
    const E = vals(names).map((n, i) => ({ n: str(n) || "Equipo " + (i + 1), p: 0 })); let cur = 0;
    return { E, penal: !!penal, cur: () => cur, jugada(ok, pts) { if (!E.length) return; if (ok) E[cur].p += pts > 0 ? pts : 1; else if (this.penal) E[cur].p -= 1; cur = (cur + 1) % E.length; return E; },
      podio: () => E.map((e, i) => Object.assign({ i }, e)).sort((a, b) => b.p - a.p) };
  }

  /* ---------- 14F-2 · 📍 Marcas: acierto dentro de la zona (px, py en % de la imagen; w, h = tamaño de la imagen) ---------- */
  function dentro(m, px, py, w, h, zona) {
    if (!m || m.x == null) return false; w = w || 100; h = h || 100;
    const d = Math.hypot((px - m.x) / 100 * w, (py - m.y) / 100 * h), r = (ZONA[zona] || ZONA.M) / 100 * Math.min(w, h); return d <= r;
  }
  /* la marca que se ha tocado: una sin resolver, con la misma tarjeta que la buscada (lo repetido vale en cualquiera de sus sitios), la más cercana */
  function marcaEn(X, px, py, w, h, s, hechas) {
    let best = -1, bd = 1e9; hechas = hechas || new Set();
    X.marcas.forEach((m, i) => { if (hechas.has(i) || m.x == null || (s && sig(m.c) !== s) || !dentro(m, px, py, w, h, X.zona)) return; const d = Math.hypot(px - m.x, py - m.y); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  /* Etiqueta: las tarjetas que se ofrecen al tocar la marca i (sin repetir; las de su color si «opciones: color»); la correcta siempre está */
  function opcionesDe(X, i, hechas) {
    const m = X.marcas[i]; if (!m) return []; hechas = hechas || new Set(); const out = [], seen = new Set();
    X.marcas.forEach((q, k) => { if (vacia(q.c) || (X.opciones === "color" && q.col !== m.col) || (hechas.has(k) && k !== i)) return; const s = sig(q.c); if (!seen.has(s)) { seen.add(s); out.push(q.c); } });
    if (!seen.has(sig(m.c))) out.push(m.c);
    return out;
  }
  /* ---------- 14F-2 · 🖼 Puzle de preguntas: rejilla (f filas × c columnas) según el nº de preguntas y la forma de la imagen ---------- */
  function rejillaPuzle(n, asp) {
    n = Math.max(MIN.puzle, Math.min(PZMAX, n || 0)); asp = asp > 0 ? asp : 4 / 3; let best = { f: 2, c: 2 }, bs = 1e9;
    for (let f = 1; f <= 6; f++) for (let c = 1; c <= 6; c++) { const k = f * c; if (k < n || k < MIN.puzle) continue; const sc = (k - n) * 2 + Math.abs(Math.log((c / f) / asp)) * 3; if (sc < bs) { bs = sc; best = { f, c }; } }
    return best;
  }
  /* qué pregunta lleva cada casilla (-1 = casilla sin pregunta: sale abierta). Con más preguntas que casillas, se eligen al azar. */
  function asignaPuzle(n, f, c, seed) {
    const r = rng(seed || 5), k = f * c, Q = barajar(Array.from({ length: n }, (_, i) => i), r).slice(0, k), T = barajar(Array.from({ length: k }, (_, i) => i), r), out = Array(k).fill(-1);
    Q.forEach((q, j) => { out[T[j]] = q; }); return out;
  }
  /* «¿Qué es?»: varias válidas con «|»; sin mayúsculas, signos ni tildes; el artículo no cuenta */
  function adivinaOk(resp, a) {
    const sinArt = s => nrm(s).replace(/^(el|la|los|las|un|una|unos|unas)\s+/, ""), R = sinArt(resp); if (!R) return false;
    return str(a).split("|").map(sinArt).filter(Boolean).some(v => v === R);
  }

  /* ======================= DIBUJO ======================= */
  const isNode = typeof window === "undefined" || typeof document === "undefined";
  let AC = null;
  function beep(kind) {
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const now = AC.currentTime;
      const tone = (f, t0, d, type, v) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || "sine"; o.frequency.value = f; g.gain.setValueAtTime(v || .16, now + t0); g.gain.exponentialRampToValueAtTime(.001, now + t0 + d); o.connect(g); g.connect(AC.destination); o.start(now + t0); o.stop(now + t0 + d + .02); };
      if (kind === "ok") { tone(660, 0, .12); tone(990, .1, .18); } else if (kind === "bad") { tone(180, 0, .25, "square", .07); } else if (kind === "win") { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .25)); } } catch (e) {}
  }
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  function montar(el, act, o) {
    if (act && IMAGEN.includes(act.tipo)) return montarImagen(el, act, o || {}); if (act && act.tipo === "tabla") return root.TABLA.montar(el, act, o || {});
    o = o || {}; const tipo = act.tipo, X = norm(tipo, act.x), seed0 = o.semilla || (Date.now() % 100000) + 1;
    if (o.ocultarOk != null) X.ocultarOk = !!o.ocultarOk;
    const corr = o.corr || X.corr, tam = o.tam || X.tam, sonido = o.sonido != null ? o.sonido : X.sonido;
    const libre = tipo === "ordena" && X.modo === "libre", momento = corr === "momento" && !libre && tipo !== "memory";
    const S = { F: [], W: 0, H: 0, sz: null, z: 10, t0: Date.now(), fallos: 0, intentos: 0, porPareja: {}, fin: false, seed: seed0, cur: -1, mem: [], memBad: null, fr: [], tray: null, slots: [] };
    el.classList.add("tb", "tb-" + tipo); if (X.colores) el.classList.add("tb-col");
    el.innerHTML = `<div class="tb-area"></div><div class="tb-zoom" hidden></div>`;
    const area = el.querySelector(".tb-area"), zoom = el.querySelector(".tb-zoom");
    const snd = k => { if (sonido) beep(k); };
    const keyOf = f => tipo === "clasifica" ? "g" + f.key + ":" + (f.c.t || f.c.img || "") : "p" + f.key;
    const bump = f => { S.porPareja[keyOf(f)] = (S.porPareja[keyOf(f)] || 0) + 1; };
    const res = () => { const tot = total(); return { aciertos: aciertos(), total: tot, fallos: S.fallos, intentos: S.intentos, ms: Date.now() - S.t0, porPareja: Object.assign({}, S.porPareja) }; };
    const total = () => tipo === "relaciona" || tipo === "memory" ? S.F.filter(f => f.side === "a").length : S.F.length;
    const aciertos = () => tipo === "relaciona" || tipo === "memory" ? S.F.filter(f => f.side === "a" && f.st === "ok").length : S.F.filter(f => f.st === "ok").length;
    const cambio = () => { if (o.onCambio) o.onCambio(res()); };
    const jugada = (ok, f) => { S.intentos++; if (!ok) { S.fallos++; if (f) bump(f); } snd(ok ? "ok" : "bad"); if (o.onJugada) o.onJugada({ ok, key: f ? keyOf(f) : "" }); cambio(); };
    const terminar = () => { if (S.fin) return; S.fin = true; snd("win"); el.classList.add("tb-fin"); if (o.onFin) setTimeout(() => o.onFin(res()), 600); };

    /* --- tarjetas --- */
    /* cada tarjeta enseña una sola cosa (§2.45): texto · imagen · 🔊 (texto para leer o audio: se oye al tocarla) · vídeo (miniatura con ▶: se abre en grande) */
    function cardHTML(f) {
      const c = f.c, m = c.m || "t", pin = tipo === "relaciona" ? `<span class="tb-pin ${f.side}"></span>` : "";
      let face = "";
      if (m === "img") face = `<div class="tb-im"><img alt="" data-tbimg="${esc(c.img)}"></div>`;      // b6 (G4): sin la palabra (ni en alt)
      else if (m === "tts" || m === "aud") face = `<div class="tb-snd" aria-label="${esc(m === "tts" ? "🔊" : "🎵")}">${m === "tts" ? "🔊" : "🎵"}</div>`;
      else if (m === "vid") { const vi = vidInfo(c.vid && c.vid.u) || {}; face = `<div class="tb-vid">${vi.thumb ? `<img alt="" src="${esc(vi.thumb)}">` : `<span>🎬</span>`}<b>▶</b></div>`; }
      else face = `<div class="tb-tx">${esc(c.t)}</div>`;
      const hint = c.pista ? `<button class="tb-hint" data-hint="1" aria-label="💡">💡</button>` : "";
      const back = tipo === "memory" ? `<div class="tb-back">?</div>` : "";
      return `${pin}${back}<div class="tb-face">${face}</div>${hint}<span class="tb-mk"></span>`;
    }
    function make(f) {
      const m = f.c.m || "t", d = document.createElement("div"); d.className = "tb-c side-" + f.side + " m-" + m + (m === "img" ? " has-img only-img" : ""); d.dataset.f = f.id; d.innerHTML = cardHTML(f);
      if (tipo === "memory") d.classList.add("down");
      area.append(d); f.el = d; f.st = ""; f.j = null;
      d.querySelectorAll("img[data-tbimg]").forEach(async im => { try { const s = o.img ? await o.img(im.dataset.tbimg) : null; if (s) im.src = s; } catch (e) {} });
    }
    const say = (f, lado) => { const c = f.c; if (c.m === "aud" && c.aud && o.aud) { o.aud(c.aud).then(s => { if (s) try { new Audio(s).play(); } catch (e) {} }); return; } if (c.m === "tts" && o.say && c.t) o.say(c.t, lado); };
    /* tocar sin arrastrar: 🔊 se oye · la imagen se amplía · el vídeo se abre en grande con su extracto */
    const tocar = f => { const m = f.c.m; if (m === "tts" || m === "aud") return say(f, ladoOf(f)); if (m === "img") return ampliar(f); if (m === "vid") return verVideo(f); };
    function verVideo(f) {
      const v = f.c.vid; if (!v) return; zoom.innerHTML = `<div class="tb-vbox"></div><button class="tb-vx" aria-label="✕">✕</button>`; zoom.hidden = false; zoom.classList.add("vid");
      const box = zoom.querySelector(".tb-vbox"); let stop = null;
      const close = () => { if (stop) try { stop(); } catch (e) {} zoom.hidden = true; zoom.innerHTML = ""; zoom.classList.remove("vid"); zoom.onclick = null; };
      zoom.querySelector(".tb-vx").onclick = e => { e.stopPropagation(); close(); }; zoom.onclick = e => { if (e.target === zoom) close(); };
      if (o.video) Promise.resolve(o.video(box, v, close)).then(s => { stop = s; }).catch(() => {});
    }
    const ladoOf = f => tipo === "relaciona" || tipo === "memory" ? (f.side === "a" ? X.lados[0] : X.lados[1]) : X.lados[0];

    /* --- medidas y posiciones --- */
    function medir() {
      const r = area.getBoundingClientRect(); S.W = Math.max(200, r.width); S.H = Math.max(160, r.height);
      const nf = tipo === "clasifica" ? (X.mostrar === "una" ? Math.min(6, S.F.length) : S.F.length) : S.F.length;
      S.sz = escala(S.W, S.H, tam, Math.max(1, nf), tipo === "clasifica" ? .25 : .62);
      el.style.setProperty("--tbf", S.sz.font + "px"); el.style.setProperty("--tbw", S.sz.w + "px");
    }
    const tall = f => f.c.m === "img" || f.c.m === "vid";
    const dimOf = f => tipo === "memory" ? { w: S.mw, h: S.mh } : { w: f.mini ? Math.round(S.sz.w * .72) : S.sz.w, h: Math.round((tall(f) ? S.sz.hi : S.sz.h) * (f.mini ? .72 : 1)) };
    function put(f, x, y, anim) {
      const d = dimOf(f); f.w = d.w; f.h = d.h; f.x = x; f.y = y; f.px = x / S.W; f.py = y / S.H;
      const s = f.el.style; s.width = d.w + "px"; s.height = d.h + "px"; s.left = (x - d.w / 2) + "px"; s.top = (y - d.h / 2) + "px";
      f.el.classList.toggle("mini", !!f.mini); if (anim) { f.el.classList.add("anim"); setTimeout(() => f.el && f.el.classList.remove("anim"), 320); }
    }
    const front = f => { f.el.style.zIndex = ++S.z; if (f.j) { const p = byId(f.j); if (p) p.el.style.zIndex = ++S.z; const ld = f.lead ? f : p; if (ld && ld.tape) ld.tape.style.zIndex = ++S.z; } };     // la cinta, siempre encima de su pareja
    const byId = id => S.F.find(f => f.id === id);

    /* --- zonas de Clasifica (bandeja arriba, franjas abajo) --- */
    function zonas() {
      const G = X.grupos, trayH = Math.round(S.H * (X.mostrar === "una" ? .3 : .38)), top = trayH, n = G.length;
      const rowsN = S.W >= S.H ? (n > 4 ? 2 : 1) : (n > 2 ? 2 : 1), perRow = Math.ceil(n / rowsN), fh = (S.H - top) / rowsN;
      S.tray = { x: 0, y: 0, w: S.W, h: trayH };
      S.fr = G.map((g, i) => ({ g: i, x: (i % perRow) * S.W / perRow, y: top + Math.floor(i / perRow) * fh, w: S.W / perRow, h: fh }));
    }
    function drawZonas() {
      area.querySelectorAll(".tb-fr,.tb-tray").forEach(z => z.remove());
      const tr = document.createElement("div"); tr.className = "tb-tray"; Object.assign(tr.style, { left: 0, top: 0, width: S.W + "px", height: S.tray.h + "px" }); area.prepend(tr);
      S.fr.forEach(z => { const g = X.grupos[z.g], d = document.createElement("div"); d.className = "tb-fr c" + (z.g % 8); d.dataset.g = z.g;
        Object.assign(d.style, { left: z.x + "px", top: z.y + "px", width: z.w + "px", height: z.h + "px" });
        d.innerHTML = `<div class="tb-frl">${g.fondo.img ? `<img alt="" data-tbimg="${esc(g.fondo.img)}">` : ""}<span>${esc(g.fondo.t)}</span></div>`; area.append(d);
        d.querySelectorAll("img[data-tbimg]").forEach(async im => { try { const s = o.img ? await o.img(im.dataset.tbimg) : null; if (s) im.src = s; } catch (e) {} }); });
    }
    function colocarFranja(g) {
      const z = S.fr[g]; if (!z) return; const L = S.F.filter(f => f.zone === g && !f.gone), w = Math.round(S.sz.w * .72) + 8, h0 = Math.round(S.sz.hi * .72) + 8, lh = Math.min(z.h * .3, S.sz.font * 2.6);
      const cols = Math.max(1, Math.floor((z.w - 8) / w)); L.forEach((f, i) => { const c = i % cols, r = Math.floor(i / cols); f.mini = true; put(f, z.x + 6 + w / 2 + c * w, z.y + lh + 6 + h0 / 2 + r * h0 * .82, true); });
    }
    const zonaDe = (x, y) => { if (y < S.tray.h) return -1; const z = S.fr.find(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h); return z ? z.g : -1; };

    /* --- huecos de Ordena (vertical: por columnas; horizontal: por filas) --- */
    function huecos() {
      const n = S.F.length, w = S.sz.w + 14, h = (S.F.some(tall) ? S.sz.hi : S.sz.h) + 12, vert = X.modo === "vertical";
      let cols, rows; if (vert) { rows = Math.max(1, Math.min(n, Math.floor((S.H - 10) / h))); cols = Math.ceil(n / rows); } else { cols = Math.max(1, Math.min(n, Math.floor((S.W - 10) / w))); rows = Math.ceil(n / cols); }
      const ox = (S.W - cols * w) / 2 + w / 2, oy = (S.H - rows * h) / 2 + h / 2;
      S.slots = Array.from({ length: n }, (_, i) => vert ? { x: ox + Math.floor(i / rows) * w, y: oy + (i % rows) * h } : { x: ox + (i % cols) * w, y: oy + Math.floor(i / cols) * h });
    }

    /* --- colocar todo --- */
    function layout(nuevo) {
      medir();
      if (tipo === "memory") {
        const n = S.F.length, [c, r] = rejilla(n, S.W, S.H, 1.3), gw = S.W / c, gh = S.H / r; S.mw = Math.round(Math.min(gw - 10, (gh - 10) * 1.3)); S.mh = Math.round(S.mw / 1.3);
        S.F.forEach((f, i) => put(f, (i % c) * gw + gw / 2, Math.floor(i / c) * gh + gh / 2));
        el.style.setProperty("--tbf", Math.max(S.sz.min, Math.min(S.sz.font, S.mh / 3.2)) + "px"); return;
      }
      if (tipo === "clasifica") { zonas(); drawZonas(); S.fr.forEach(z => colocarFranja(z.g));
        const loose = S.F.filter(f => f.zone == null && f.vis);
        if (nuevo || loose.some(f => f.px == null)) { const P = reparto(loose.map(f => dimOf(f)), S.W, S.tray.h, S.seed + 11); loose.forEach((f, i) => put(f, P[i].x, P[i].y)); }
        else loose.forEach(f => put(f, f.px * S.W, Math.min(f.py * S.H, S.tray.h - 10))); return; }
      if (tipo === "ordena" && !libre) { huecos(); S.F.forEach(f => { const s = S.slots[f.slot]; put(f, s.x, s.y); }); return; }
      const loose = S.F.filter(f => !f.gone && !(f.j && !f.lead));
      if (nuevo || loose.some(f => f.px == null)) { const P = reparto(loose.map(f => dimOf(f)), S.W, S.H, S.seed); loose.forEach((f, i) => put(f, P[i].x, P[i].y)); }
      else loose.forEach(f => put(f, f.px * S.W, f.py * S.H));
      S.F.filter(f => f.j && !f.lead && !f.gone).forEach(f => pegar(byId(f.j), f));
      if (libre) numeros();
    }
    function numeros() { if (!X.numeros) return; const ids = ordenLectura(S.F.map(f => ({ id: f.id, x: f.x, y: f.y, h: f.h }))); ids.forEach((id, i) => { const f = byId(id), b = f.el.querySelector(".tb-mk"); const v = String(i + 1); if (b.dataset.n !== v) { b.dataset.n = v; b.textContent = v; b.classList.remove("flash"); void b.offsetWidth; b.classList.add("flash"); } }); }

    /* --- Relaciona: pegar con cinta --- */
    function pegar(A, Bf) {
      if (!A || !Bf) return; const vert = X.orient === "v";
      const x = vert ? A.x : A.x + A.w / 2 + Bf.w / 2 - 4, y = vert ? A.y + A.h / 2 + Bf.h / 2 - 4 : A.y; put(Bf, x, y);
      let tp = A.tape; if (!tp) { tp = document.createElement("button"); tp.className = "tb-tape"; tp.setAttribute("aria-label", "✂"); area.append(tp); A.tape = tp; tp.onclick = e => { e.stopPropagation(); separar(A); }; }
      const tl = Math.max(40, Math.round(S.sz.w * .5)); Object.assign(tp.style, { width: tl + "px", height: Math.round(S.sz.font * 1.1) + "px", left: (vert ? A.x : A.x + A.w / 2) - tl / 2 + "px", top: (vert ? A.y + A.h / 2 : A.y) - S.sz.font * .55 + "px", zIndex: ++S.z + 1 });
      tp.classList.toggle("h", !vert);
    }
    function unir(A, Bf) {
      A.j = Bf.id; Bf.j = A.id; A.lead = true; Bf.lead = false; pegar(A, Bf); front(A); Bf.el.style.zIndex = ++S.z; if (A.tape) A.tape.style.zIndex = ++S.z;
      const ok = okPar(tipo, X, A, Bf);
      if (momento) {
        if (ok) [A, Bf].forEach(f => { f.st = "ok"; }); jugada(ok, A);
        if (ok) { [A, Bf].forEach(f => { f.st = "ok"; f.lock = true; f.el.classList.add("ok"); }); cambio();
          if (X.ocultarOk) setTimeout(() => { [A, Bf].forEach(f => { f.gone = true; f.el.classList.add("gone"); }); if (A.tape) A.tape.remove(); A.tape = null; cambio(); comprobarFin(); }, 650);
          else { if (A.tape) A.tape.disabled = true; comprobarFin(); } }
        else [A, Bf].forEach(f => f.el.classList.add("bad"));               // §2.45: la pareja equivocada se queda unida en rojo hasta que alguien toca la cinta
      } else { S.intentos++; cambio(); }
    }
    function separar(A, quiet) {
      if (!A) return; const Bf = byId(A.j); if (!Bf) return; if (!A.lead) return separar(Bf, quiet); if (A.lock) return;
      A.j = null; Bf.j = null; A.lead = false; [A, Bf].forEach(f => { f.st = ""; f.el.classList.remove("ok", "bad"); }); if (A.tape) { A.tape.remove(); A.tape = null; }
      const vert = X.orient === "v", dx = vert ? Bf.w * .35 : 16, dy = vert ? 16 : Bf.h * .35;
      put(Bf, Math.min(S.W - Bf.w / 2, Bf.x + dx), Math.min(S.H - Bf.h / 2, Bf.y + dy), true); put(A, A.x, A.y); if (!quiet) cambio();
    }

    /* --- Clasifica: la siguiente tarjeta (de una en una) --- */
    function siguiente() {
      if (X.mostrar !== "una") return; if (S.F.some(f => f.vis && f.zone == null)) return;
      const f = S.F.find(q => !q.vis); if (!f) return; f.vis = true; f.el.hidden = false; put(f, S.W / 2, S.tray.h / 2, true); front(f);
    }
    function soltarClasifica(f) {
      const g = zonaDe(f.x, f.y); f.el.classList.remove("ok", "bad"); f.st = "";
      if (g < 0) { f.zone = null; f.mini = false; put(f, f.x, Math.min(f.y, S.tray.h - dimOf(f).h / 2 - 4)); S.fr.forEach(z => colocarFranja(z.g)); cambio(); return; }
      if (momento) { const ok = okGrupo(X, f, g); if (ok) f.st = "ok"; jugada(ok, f);
        const prev = f.zone; f.zone = g; colocarFranja(g); if (prev != null && prev !== g) colocarFranja(prev);
        if (ok) { f.lock = true; f.el.classList.add("ok"); if (X.ocultarOk) setTimeout(() => { f.gone = true; f.el.classList.add("gone"); }, 650); siguiente(); comprobarFin(); }
        else { f.el.classList.add("bad"); siguiente(); }                   // §2.45: mal colocada = en rojo en ese grupo hasta que alguien la mueve
        return; }
      const prev = f.zone; f.zone = g; colocarFranja(g); if (prev != null && prev !== g) colocarFranja(prev); S.intentos++; siguiente(); cambio();
    }
    /* --- Ordena: intercambio de huecos --- */
    function soltarOrdena(f) {
      if (libre) { numeros(); S.intentos++; cambio(); return; }
      let best = -1, bd = 1e9; S.slots.forEach((s, i) => { const d = Math.hypot(s.x - f.x, s.y - f.y); if (d < bd) { bd = d; best = i; } });
      const other = S.F.find(q => q.slot === best && q !== f);
      if (!other || other.lock || best === f.slot) { const s = S.slots[f.slot]; put(f, s.x, s.y, true); return; }
      const s0 = f.slot; f.slot = best; other.slot = s0; put(f, S.slots[best].x, S.slots[best].y, true); put(other, S.slots[s0].x, S.slots[s0].y, true);
      if (momento) { let nuevos = 0; [f, other].forEach(q => { if (okOrden(X, q, q.slot)) { q.st = "ok"; q.lock = true; q.el.classList.add("ok"); nuevos++; } });
        jugada(nuevos > 0, f); comprobarFin(); } else { S.intentos++; cambio(); }
    }
    /* --- Memory --- */
    function tocarMemory(f) {
      if (S.memBad) { S.memBad.forEach(q => { q.el.classList.add("down"); q.el.classList.remove("bad", "up"); }); S.memBad = null; }      // la pareja fallada se tapa con el siguiente toque, que además gira la tocada
      if (f.st === "ok" || f.el.classList.contains("up")) return;
      f.el.classList.remove("down"); f.el.classList.add("up"); S.mem.push(f); if (f.c.m === "tts" || f.c.m === "aud") say(f, ladoOf(f));
      if (S.mem.length < 2) return; const [a, b] = S.mem; S.mem = []; const ok = okPar("memory", X, a, b); if (ok) [a, b].forEach(q => { q.st = "ok"; }); jugada(ok, a.side === "a" ? a : b);
      if (ok) { [a, b].forEach(q => { q.el.classList.add("ok"); q.el.classList.remove("up"); }); if (X.ocultarOk) setTimeout(() => [a, b].forEach(q => { q.gone = true; q.el.classList.add("gone"); }), 800); comprobarFin(); }
      else { [a, b].forEach(q => q.el.classList.add("bad")); S.memBad = [a, b]; }
    }
    function comprobarFin() {
      if (tipo === "relaciona") { if (S.F.filter(f => f.side === "a").every(f => f.st === "ok")) { S.F.filter(f => f.key === -1).forEach(f => f.el.classList.add("gone")); terminar(); } return; }
      if (S.F.every(f => f.st === "ok")) terminar();
    }
    /* ✔ al final: marca bien / mal lo colocado; si todo está bien, se termina */
    function comprobar() {
      if (S.fin) return res(); let todo = true;
      if (tipo === "relaciona") S.F.filter(f => f.side === "a").forEach(A => { const Bf = A.j && byId(A.j), ok = !!Bf && okPar(tipo, X, A, Bf); [A, Bf].filter(Boolean).forEach(f => { f.el.classList.remove("ok", "bad"); if (Bf) { f.el.classList.add(ok ? "ok" : "bad"); f.st = ok ? "ok" : ""; } else f.st = ""; }); if (Bf && !ok) { bump(A); front(A); } if (!ok) todo = false; });
      else if (tipo === "clasifica") S.F.forEach(f => { f.el.classList.remove("ok", "bad"); if (f.zone == null) { f.st = ""; todo = false; return; } const ok = okGrupo(X, f, f.zone); f.st = ok ? "ok" : ""; f.el.classList.add(ok ? "ok" : "bad"); if (!ok) { todo = false; bump(f); front(f); } });
      else if (tipo === "ordena") { const ord = libre ? ordenLectura(S.F.map(f => ({ id: f.id, x: f.x, y: f.y, h: f.h }))) : null;
        S.F.forEach(f => { const pos = libre ? ord.indexOf(f.id) : f.slot, ok = okOrden(X, f, pos); f.st = ok ? "ok" : ""; f.el.classList.remove("ok", "bad"); f.el.classList.add(ok ? "ok" : "bad"); if (!ok) { todo = false; bump(f); front(f); } }); }
      S.checks = (S.checks || 0) + 1; if (!todo) { S.fallos++; snd("bad"); } cambio(); if (todo) terminar(); return res();
    }

    /* --- arrastrar con el dedo, el ratón o el lápiz --- */
    let drag = null;
    function down(e) {
      if (S.fin) return; const sp = e.target.closest("[data-sp]"); const d = e.target.closest(".tb-c"); if (!d) return; const f = byId(d.dataset.f); if (!f || f.gone) return;
      el.classList.add("tb-used"); if (o.onToque) o.onToque();
      const hn = e.target.closest("[data-hint]"); if (hn) { e.stopPropagation(); pista(f); return; }
      if (sp) { e.stopPropagation(); say(f, ladoOf(f)); return; }
      if (tipo === "memory") { tocarMemory(f); return; }
      if (f.lock) return;
      const lead = f.j && !f.lead ? byId(f.j) : f; front(lead);
      const r = area.getBoundingClientRect(); drag = { f: lead, by: f, dx: e.clientX - r.left - lead.x, dy: e.clientY - r.top - lead.y, sx: e.clientX, sy: e.clientY, moved: false, id: e.pointerId };
      try { d.setPointerCapture(e.pointerId); } catch (er) {} lead.el.classList.add("drag"); e.preventDefault();
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return; const r = area.getBoundingClientRect(), f = drag.f;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return; drag.moved = true;
      const x = Math.min(Math.max(e.clientX - r.left - drag.dx, f.w / 2), S.W - f.w / 2), y = Math.min(Math.max(e.clientY - r.top - drag.dy, f.h / 2), S.H - f.h / 2);
      put(f, x, y); if (f.j) pegar(f, byId(f.j));
      if (tipo === "relaciona" && !f.j) { const c = candidato(f); area.querySelectorAll(".tb-c.hov").forEach(q => q.classList.remove("hov")); if (c) c.el.classList.add("hov"); }
      if (libre) numeros();
    }
    function candidato(f) {
      let best = null, bs = 0; S.F.forEach(q => { if (q === f || q.gone || q.side === f.side || q.j) return; const s = solape(f, q), below = Math.abs(f.x - q.x) < q.w / 2 && Math.abs((f.y - f.h / 2) - (q.y + q.h / 2)) <= 10;
        const v = Math.max(s, below ? .26 : 0); if (v >= .25 && v > bs) { bs = v; best = q; } }); return best;
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return; const { f, by, moved } = drag; drag = null; f.el.classList.remove("drag"); area.querySelectorAll(".tb-c.hov").forEach(q => q.classList.remove("hov"));
      if (!moved) { if (tipo !== "memory") tocar(by); return; }
      if (tipo === "relaciona") {
        if (f.j) { if (!momento) [f, byId(f.j)].forEach(q => { q.el.classList.remove("ok", "bad"); q.st = ""; }); return; }
        const c = candidato(f); if (!c) { f.el.classList.remove("ok", "bad"); f.st = ""; return; }
        return f.side === "a" ? unir(f, c) : unir(c, f);
      }
      if (tipo === "clasifica") return soltarClasifica(f);
      if (tipo === "ordena") return soltarOrdena(f);
    }
    function pista(f) {
      area.querySelectorAll(".tb-pbub").forEach(b => b.remove()); const b = document.createElement("div"); b.className = "tb-pbub"; b.textContent = "💡 " + f.c.pista;
      Object.assign(b.style, { left: Math.max(4, Math.min(S.W - 260, f.x - 120)) + "px", top: Math.max(4, f.y - f.h / 2 - S.sz.font * 2.6) + "px", zIndex: ++S.z + 5 }); area.append(b);
      setTimeout(() => b.remove(), 3500); if (o.say) o.say(f.c.pista, ladoOf(f));
    }
    function ampliar(f) {
      const im = f.el.querySelector(".tb-im img"); if (!im || !im.src) return;
      zoom.innerHTML = `<img alt="" src="${im.src}">${f.st === "ok" && f.c.t ? `<div>${esc(f.c.t)}</div>` : ""}`; zoom.hidden = false; zoom.onclick = () => { zoom.hidden = true; zoom.innerHTML = ""; };      // b6 (G4): la palabra solo si ya está resuelta · fallo 55: el resto de la línea había quedado dentro del comentario
    }
    area.addEventListener("pointerdown", down); area.addEventListener("pointermove", move); area.addEventListener("pointerup", up); area.addEventListener("pointercancel", up);

    /* --- empezar, repartir lo que queda, reintentar --- */
    function empezar(seed) {
      S.seed = seed; area.innerHTML = ""; Object.assign(S, { F: fichas(tipo, X, seed).map(f => Object.assign(f, {})), z: 10, t0: Date.now(), fallos: 0, intentos: 0, porPareja: {}, fin: false, mem: [], memBad: null, checks: 0 });
      el.classList.remove("tb-fin");
      S.F.forEach(make);
      if (tipo === "clasifica") S.F.forEach(f => { f.zone = null; f.vis = X.mostrar !== "una"; f.el.hidden = !f.vis; });
      if (tipo === "ordena" && !libre) {                                  // al empezar, ninguna en su sitio (si se puede): no hay puntos regalados
        const r = rng(seed + 5), fixed = perm => S.F.filter((f, i) => okOrden(X, f, perm[i])).length; let perm = barajar(S.F.map((_, i) => i), r), best = perm, bf = fixed(perm);
        for (let k = 0; k < 60 && bf > 0; k++) { perm = barajar(perm, r); const v = fixed(perm); if (v < bf) { bf = v; best = perm; } }
        S.F.forEach((f, i) => { f.slot = best[i]; }); }
      if (tipo === "ordena" && libre && X.numeros) S.F.forEach(f => f.el.classList.add("num"));
      layout(true); if (tipo === "clasifica") siguiente();
      if (tipo === "ordena" && !libre && momento) S.F.forEach(f => { if (okOrden(X, f, f.slot)) { f.st = "ok"; f.lock = true; f.el.classList.add("ok"); } });
      cambio();
    }
    function repartir() {
      if (S.fin) return;
      if (tipo === "clasifica") { const L = S.F.filter(f => f.vis && f.zone == null), P = reparto(L.map(f => dimOf(f)), S.W, S.tray.h, Date.now() % 9999); L.forEach((f, i) => put(f, P[i].x, P[i].y, true)); return; }
      if (tipo === "memory" || (tipo === "ordena" && !libre)) return;
      const L = S.F.filter(f => !f.gone && !f.j && f.st !== "ok"), P = reparto(L.map(f => dimOf(f)), S.W, S.H, Date.now() % 9999); L.forEach((f, i) => put(f, P[i].x, P[i].y, true)); if (libre) numeros();
    }
    let ro = null; if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(() => { if (!S.F.length) return; const r = area.getBoundingClientRect(); if (Math.abs(r.width - S.W) > 2 || Math.abs(r.height - S.H) > 2) layout(false); }); ro.observe(area); }
    empezar(seed0);
    return {
      repartir, comprobar, reintentar: () => empezar(seed0 + 101 + Math.floor(Math.random() * 1000)), estado: () => res(), fichas: () => S.F, momento: () => momento,
      destruir: () => { if (ro) ro.disconnect(); area.removeEventListener("pointerdown", down); el.innerHTML = ""; el.classList.remove("tb", "tb-" + tipo, "tb-col", "tb-fin", "tb-used"); }
    };
  }

  /* ======================= 14F-2 · 📍 MARCAS y 🖼 PUZLE DE PREGUNTAS (sobre una imagen de fondo) =======================
     La imagen se ajusta a la pantalla (contain; lo que falla en LearningApps) y todo lo de encima va en % de la imagen. */
  function montarImagen(el, act, o) {
    const tipo = act.tipo, X = norm(tipo, act.x), seed0 = o.semilla || (Date.now() % 100000) + 1;
    if (o.ocultarOk != null) X.ocultarOk = !!o.ocultarOk;
    const corr = tipo === "puzle" ? "momento" : (o.corr || X.corr), tam = o.tam || X.tam, sonido = o.sonido != null ? o.sonido : X.sonido, momento = corr === "momento";
    const S = { t0: Date.now(), fallos: 0, intentos: 0, porPareja: {}, fin: false, seed: seed0, W: 0, H: 0, iw: 4, ih: 3, ok: new Set(), z: 10 };
    el.classList.add("tb", "tb-" + tipo, "tb-imgact"); el.innerHTML = `<div class="tb-area"><div class="tb-pic"><img class="tb-bg" alt=""><div class="tb-lay"></div></div></div><div class="tb-zoom" hidden></div>`;
    const area = el.querySelector(".tb-area"), pic = el.querySelector(".tb-pic"), bg = el.querySelector(".tb-bg"), lay = el.querySelector(".tb-lay"), zoom = el.querySelector(".tb-zoom");
    const snd = k => { if (sonido) beep(k); };
    const total = () => tipo === "marcas" ? X.marcas.filter(m => m.x != null && !vacia(m.c)).length : S.T ? S.T.filter(q => q >= 0).length : 0;
    const res = () => ({ aciertos: S.ok.size, total: total(), fallos: S.fallos, intentos: S.intentos, ms: Date.now() - S.t0, porPareja: Object.assign({}, S.porPareja),
      destapadas: tipo === "puzle" ? [...(S.open || [])].sort((a, b) => a - b) : undefined, adivinada: tipo === "puzle" ? !!S.adivinada : undefined });
    const cambio = () => { if (o.onCambio) o.onCambio(res()); };
    const bump = k => { S.porPareja[k] = (S.porPareja[k] || 0) + 1; };
    const jugada = (ok, key, pts) => { S.intentos++; if (!ok) { S.fallos++; if (key) bump(key); } snd(ok ? "ok" : "bad"); if (o.onJugada) o.onJugada({ ok, key: key || "", pts }); cambio(); };
    const terminar = () => { if (S.fin) return; S.fin = true; snd("win"); el.classList.add("tb-fin"); if (o.onFin) setTimeout(() => o.onFin(res()), 700); };
    const imgInto = async (im, id) => { try { const d = id && o.img ? await o.img(id) : null; if (d) im.src = d; } catch (e) {} };
    const say = (c, lang) => { if (!c) return; if (c.m === "aud" && c.aud && o.aud) { o.aud(c.aud).then(d => { if (d) try { new Audio(d).play(); } catch (e) {} }); return; } if (o.say && c.t) o.say(c.t, lang || X.lados[0]); };
    /* cara de una tarjeta pequeña (etiqueta de una marca, botón de opción, tarjeta buscada) */
    const face = c => c.m === "img" ? `<img alt="" data-tbimg="${esc(c.img)}">` : c.m === "tts" || c.m === "aud" ? `<span class="tb-snd">${c.m === "tts" ? "🔊" : "🎵"}</span>` : `<span>${esc(c.t)}</span>`;
    const hydr = root => root.querySelectorAll("img[data-tbimg]").forEach(im => { if (!im.src) imgInto(im, im.dataset.tbimg); });
    /* --- encajar la imagen (contain) --- */
    function medir() {
      const r = area.getBoundingClientRect(); S.W = Math.max(200, r.width); S.H = Math.max(160, r.height);
      const k = Math.min(S.W / S.iw, S.H / S.ih), w = Math.round(S.iw * k), h = Math.round(S.ih * k);
      Object.assign(pic.style, { width: w + "px", height: h + "px", left: Math.round((S.W - w) / 2) + "px", top: Math.round((S.H - h) / 2) + "px" }); S.pw = w; S.ph = h;
      const sz = escala(S.W, S.H, tam, tipo === "marcas" ? Math.max(4, X.marcas.length) : 8); S.sz = sz;
      el.style.setProperty("--tbf", sz.font + "px"); el.style.setProperty("--tbpin", Math.max(sz.font * 1.9, 30) + "px");
      el.style.setProperty("--tbzona", ((ZONA[X.zona] || 8) / 100 * Math.min(w, h) * 2) + "px");
    }
    const at = e => { const r = pic.getBoundingClientRect(); return { px: (e.clientX - r.left) / r.width * 100, py: (e.clientY - r.top) / r.height * 100, inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom }; };
    const posPct = (d, x, y) => { d.style.left = x + "%"; d.style.top = y + "%"; };

    /* ======================= 📍 MARCAS ======================= */
    const M = X.marcas, OK = () => M.map((m, i) => i).filter(i => M[i].x != null && !vacia(M[i].c));
    function pinesEtiqueta() {
      lay.innerHTML = ""; S.ans = S.ans || {};
      OK().forEach(i => { const m = M[i], d = document.createElement("button"); d.type = "button"; d.className = "tb-mp c" + m.col; d.dataset.m = i; posPct(d, m.x, m.y); lay.append(d); pinTxt(i); });
    }
    function pinTxt(i) {
      const d = lay.querySelector(`[data-m="${i}"]`); if (!d) return; const m = M[i], st = S.ok.has(i) ? "ok" : S.bad && S.bad.has(i) ? "bad" : "";
      const shown = S.ok.has(i) ? (X.ocultarOk ? null : m.c) : S.ans[i] != null ? S.ans[i] : null;
      d.classList.toggle("ok", st === "ok"); d.classList.toggle("bad", st === "bad"); d.classList.toggle("lab", !!shown); d.classList.toggle("hid", S.ok.has(i) && X.ocultarOk);
      d.innerHTML = shown ? face(shown) : S.ok.has(i) ? "✔" : String(OK().indexOf(i) + 1); d.setAttribute("aria-label", shown ? (shown.t || "🔊") : String(OK().indexOf(i) + 1)); hydr(d);
    }
    function panelEtiqueta(i) {
      if (S.fin) return; const m = M[i]; if (momento && S.ok.has(i)) return say(m.c);
      const ops = barajar(opcionesDe(X, i, momento ? S.ok : new Set()), rng(S.seed + i * 7 + S.intentos)); if (S.bad) S.bad.delete(i); pinTxt(i);
      const z = 3, bx = S.pw * z, by = S.ph * z, cx = m.x / 100 * bx, cy = m.y / 100 * by;
      zoom.innerHTML = `<div class="tb-mpanel"><div class="tb-mzoom" style="background-image:url('${bg.src}');background-size:${bx}px ${by}px"><i class="c${m.col}"></i></div>
        <div class="tb-mops">${ops.map((c, k) => `<div class="tb-mop"><button type="button" class="tb-mob m-${c.m}" data-o="${k}">${face(c, true)}</button>${c.m === "tts" || c.m === "aud" ? `<button type="button" class="tb-mos" data-s="${k}" aria-label="🔊">▶</button>` : ""}</div>`).join("")}</div>
        <button type="button" class="tb-vx" data-x aria-label="✕">✕</button></div>`;
      zoom.hidden = false; zoom.classList.add("mk"); hydr(zoom);
      const zb = zoom.querySelector(".tb-mzoom"), zr = zb.getBoundingClientRect(); zb.style.backgroundPosition = `${zr.width / 2 - cx}px ${zr.height / 2 - cy}px`;       // la marca en el centro de la zona ampliada
      const close = () => { zoom.hidden = true; zoom.innerHTML = ""; zoom.classList.remove("mk"); };
      zoom.querySelector("[data-x]").onclick = close; zoom.onclick = e => { if (e.target === zoom) close(); };
      zoom.querySelectorAll("[data-s]").forEach(b => b.onclick = e => { e.stopPropagation(); say(ops[+b.dataset.s]); });
      zoom.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { const c = ops[+b.dataset.o], ok = sig(c) === sig(m.c); close(); elegir(i, c, ok); });
      if (o.onToque) o.onToque();
    }
    function elegir(i, c, ok) {
      if (momento) {
        if (ok) { S.ok.add(i); jugada(true, "m" + i); pinTxt(i); if (OK().every(k => S.ok.has(k))) terminar(); }
        else { S.bad = S.bad || new Set(); S.bad.add(i); jugada(false, "m" + i); pinTxt(i); const d = lay.querySelector(`[data-m="${i}"]`); if (d) { d.classList.remove("shk"); void d.offsetWidth; d.classList.add("shk"); } }
      } else { S.ans[i] = c; if (S.bad) S.bad.delete(i); S.ok.delete(i); S.intentos++; pinTxt(i); cambio(); }
    }
    /* ¿Dónde está?: una tarjeta cada vez; se toca su sitio */
    function colaDonde(seed) {
      const L = OK(); return X.orden === "fijo" ? L : barajar(L, rng(seed + 3));
    }
    function pintarDonde() {
      lay.innerHTML = "";
      OK().forEach(i => { const m = M[i], hecho = S.ok.has(i); if (!hecho && !X.ayuda) return;
        const d = document.createElement("div"); d.className = "tb-mc c" + m.col + (hecho ? " ok" : " help") + (hecho && X.ocultarOk ? " hid" : ""); d.dataset.m = i; posPct(d, m.x, m.y);
        d.innerHTML = hecho ? (X.ocultarOk ? "✔" : `<b>${face(m.c)}</b>`) : ""; lay.append(d); });
      (S.guess || []).forEach((g, k) => { const d = document.createElement("div"); d.className = "tb-mg" + (g.st ? " " + g.st : ""); posPct(d, g.px, g.py); d.textContent = g.st === "bad" ? "✘" : String(k + 1); lay.append(d); });
      hydr(lay); pintarBusca();
    }
    function pintarBusca() {
      let b = el.querySelector(".tb-busca"); const i = S.q[0];
      if (i == null) { if (b) b.remove(); if (!momento && (S.guess || []).length) el.classList.add("tb-listo"); return; }
      el.classList.remove("tb-listo");
      if (!b) { b = document.createElement("div"); b.className = "tb-busca"; el.append(b); }
      const c = M[i].c, n = OK().length; b.innerHTML = `<span class="tb-bq">${esc(o.tx ? o.tx("clWhere") : "¿Dónde está?")}</span><div class="tb-bc m-${c.m}">${face(c, true)}</div>${c.m === "tts" || c.m === "aud" ? `<button type="button" class="tb-mos" data-s="1" aria-label="🔊">▶</button>` : ""}<span class="tb-bn">${S.ok.size + (S.guess || []).length + 1}/${n}</span>`;
      hydr(b); const sp = b.querySelector("[data-s]"); if (sp) sp.onclick = () => say(c);
      if ((c.m === "tts" || c.m === "aud") && S.saidFor !== i + ":" + S.q.length) { S.saidFor = i + ":" + S.q.length; setTimeout(() => say(c), 250); }
    }
    function tocarDonde(p) {
      if (S.fin || !p.inside) return; const i = S.q[0]; if (i == null) return; const s = sig(M[i].c);
      if (momento) {
        const k = marcaEn(X, p.px, p.py, S.pw, S.ph, s, S.ok);
        if (k >= 0) { S.ok.add(k); S.q.shift(); if (k !== i) { const j = S.q.indexOf(k); if (j >= 0) S.q[j] = i; } jugada(true, "m" + k); pintarDonde(); if (!S.q.length) terminar(); }
        else { jugada(false, "m" + i); const d = document.createElement("div"); d.className = "tb-mg bad"; d.textContent = "✘"; posPct(d, p.px, p.py); lay.append(d); setTimeout(() => d.remove(), 1300); }
      } else { S.guess = S.guess || []; S.guess.push({ i, px: p.px, py: p.py }); S.q.shift(); S.intentos++; pintarDonde(); cambio(); }
    }
    /* ✔ al final */
    function comprobarMarcas() {
      if (S.fin) return res(); let todo = true;
      if (X.modo === "etiqueta") { S.bad = new Set(); OK().forEach(i => { const a = S.ans[i]; if (S.ok.has(i)) return; if (a && sig(a) === sig(M[i].c)) S.ok.add(i); else { todo = false; if (a) { S.bad.add(i); bump("m" + i); } } pinTxt(i); }); }
      else {
        const G = S.guess || [], usados = new Set(S.ok), vuelven = [];
        G.forEach(g => { const k = marcaEn(X, g.px, g.py, S.pw, S.ph, sig(M[g.i].c), usados); if (k >= 0) { usados.add(k); S.ok.add(k); g.st = "ok"; } else { g.st = "bad"; todo = false; bump("m" + g.i); vuelven.push(g.i); } });
        if (OK().some(i => !S.ok.has(i)) && !vuelven.length && S.q.length) todo = false;
        pintarDonde(); lay.querySelectorAll(".tb-mg.ok").forEach(d => d.remove());
        if (vuelven.length) setTimeout(() => { if (S.fin) return; S.guess = []; S.q = S.q.concat(vuelven); pintarDonde(); }, 1600); else S.guess = [];
      }
      S.checks = (S.checks || 0) + 1; if (!todo) { S.fallos++; snd("bad"); } cambio(); if (todo && OK().every(i => S.ok.has(i))) terminar(); return res();
    }

    /* ======================= 🖼 PUZLE DE PREGUNTAS ======================= */
    function pintarPuzle() {
      lay.innerHTML = ""; const { f, c } = S.rj;
      S.T.forEach((q, k) => { if (S.open.has(k) && !S.anim) return;
        const d = document.createElement("button"); d.type = "button"; d.className = "tb-pz c" + (k % 6) + (S.open.has(k) ? " open" : "") + (S.lost.has(k) ? " lost" : "") + (S.cur === k ? " cur" : "");
        d.dataset.k = k; Object.assign(d.style, { left: (k % c) * 100 / c + "%", top: Math.floor(k / c) * 100 / f + "%", width: 100 / c + "%", height: 100 / f + "%" });
        d.innerHTML = `<span>${S.lost.has(k) ? "✘" : k + 1}</span>`; d.setAttribute("aria-label", (S.lost.has(k) ? "✘ " : "") + (k + 1)); lay.append(d); });
      S.anim = false;
      let g = el.querySelector(".tb-guess"); if (X.adivina && !S.fin) { if (!g) { g = document.createElement("button"); g.type = "button"; g.className = "tb-guess"; el.append(g); g.onclick = () => adivinar(); } g.textContent = "💡 " + (o.tx ? o.tx("clGuess") : "¿Qué es?"); } else if (g) g.remove();
    }
    function abrir(k, anim) {
      S.open.add(k); S.lost.delete(k); const d = lay.querySelector(`[data-k="${k}"]`); if (d) { if (anim) { d.classList.add("open"); setTimeout(() => d.remove(), 700); } else d.remove(); }
    }
    function finPuzle() { if (S.T.every((q, k) => S.open.has(k) || S.lost.has(k))) { setTimeout(() => { S.T.forEach((q, k) => abrir(k, true)); }, 900); terminar(); } }
    function tocarCasilla(k) {
      if (S.fin || S.busy || S.open.has(k) || S.lost.has(k)) return; const qi = S.T[k]; if (qi < 0) return;
      S.cur = k; pintarPuzle(); if (o.onToque) o.onToque();
      if (!o.preguntar) return; S.busy = true;
      o.preguntar(X.preguntas[qi], ok => { S.busy = false; S.cur = -1; if (S.fin) return; if (ok == null) return pintarPuzle();          // ✕ sin contestar: no cuenta
        if (ok) { S.ok.add(k); jugada(true, "q" + qi); abrir(k, true); pintarPuzle(); finPuzle(); }
        else { jugada(false, "q" + qi); if (X.fallo === "tapada") S.lost.add(k); pintarPuzle(); const d = lay.querySelector(`[data-k="${k}"]`); if (d) { d.classList.add("bad", "shk"); setTimeout(() => d.classList.remove("bad", "shk"), 900); } finPuzle(); } }, { casilla: k + 1 });
    }
    function adivinar() {
      if (S.fin || S.busy || !X.adivina || !o.adivinar) return; S.busy = true;
      o.adivinar(resp => { S.busy = false; if (S.fin || resp == null) return; const ok = adivinaOk(resp, X.adivina);
        if (ok) { S.adivinada = true; jugada(true, "", 3); S.T.forEach((q, k) => abrir(k, true)); pintarPuzle(); terminar(); }
        else { jugada(false, "adivina"); const g = el.querySelector(".tb-guess"); if (g) { g.classList.remove("shk"); void g.offsetWidth; g.classList.add("shk"); } } });
    }

    /* --- toques --- */
    function down(e) {
      if (S.fin) return; el.classList.add("tb-used");
      if (tipo === "puzle") { const d = e.target.closest(".tb-pz"); if (d) { e.preventDefault(); tocarCasilla(+d.dataset.k); } return; }
      if (X.modo === "etiqueta") { const d = e.target.closest(".tb-mp"); if (d) { e.preventDefault(); panelEtiqueta(+d.dataset.m); } return; }
      if (e.target.closest(".tb-busca")) return; e.preventDefault(); if (o.onToque) o.onToque(); tocarDonde(at(e));
    }
    area.addEventListener("pointerdown", down);
    /* --- empezar / reintentar --- */
    function empezar(seed) {
      S.seed = seed; Object.assign(S, { t0: Date.now(), fallos: 0, intentos: 0, porPareja: {}, fin: false, ok: new Set(), bad: new Set(), ans: {}, guess: [], checks: 0, busy: false, cur: -1, adivinada: false });
      el.classList.remove("tb-fin", "tb-listo"); zoom.hidden = true; zoom.innerHTML = "";
      el.querySelectorAll(".tb-busca,.tb-guess").forEach(b => b.remove());
      if (tipo === "marcas") { medir(); if (X.modo === "etiqueta") pinesEtiqueta(); else { S.q = colaDonde(seed); pintarDonde(); } }
      else {
        X.preguntas = pzValidas(X.preguntas); const P = X.preguntas, n = Math.min(P.length, PZMAX); S.rj = X.rej || rejillaPuzle(n, S.iw / S.ih);
        S.T = asignaPuzle(P.length, S.rj.f, S.rj.c, seed); S.open = new Set(); S.lost = new Set();
        S.T.forEach((q, k) => { if (q < 0) S.open.add(k); }); vals(o.destapadas).forEach(k => { if (k >= 0 && k < S.T.length) S.open.add(+k); });
        medir(); pintarPuzle(); if (S.T.every((q, k) => S.open.has(k))) terminar();
      }
      cambio();
    }
    let ro = null, started = false;
    const go = () => { if (started) return; started = true; S.iw = bg.naturalWidth || 4; S.ih = bg.naturalHeight || 3; empezar(seed0);
      if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(() => { const r = area.getBoundingClientRect(); if (Math.abs(r.width - S.W) > 2 || Math.abs(r.height - S.H) > 2) medir(); }); ro.observe(area); } };
    bg.onload = go; bg.onerror = go;
    (async () => { const d = X.fondo && o.img ? await o.img(X.fondo).catch(() => null) : null; if (d) bg.src = d; else go(); })();
    return {
      repartir: () => {}, comprobar: () => tipo === "marcas" ? comprobarMarcas() : res(), reintentar: () => empezar(seed0 + 101 + Math.floor(Math.random() * 1000)), estado: () => res(),
      momento: () => momento, fichas: () => [], listo: () => started,
      destruir: () => { if (ro) ro.disconnect(); area.removeEventListener("pointerdown", down); el.innerHTML = ""; el.classList.remove("tb", "tb-" + tipo, "tb-imgact", "tb-fin", "tb-used", "tb-listo"); }
    };
  }

  const api = { MEDIOS, medio, vidOf, vidInfo, TIPOS, IMAGEN, ICO, MIN, TAM, ZONA, PZMAX, norm, pzValidas, dentro, marcaEn, opcionesDe, rejillaPuzle, asignaPuzle, adivinaOk, carta, sig, cuenta, valida, fichas, okPar, okGrupo, okOrden, ordenLectura, escala, reparto, solape, rejilla, turnos, equipos, rng, barajar, montar: isNode ? null : montar, beep };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.TABLERO = api;
})(typeof window !== "undefined" ? window : globalThis);
