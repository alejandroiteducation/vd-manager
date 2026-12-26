/* VD Manager · Fase 19 · 📰 El mercado: cuatro puestos, precios que suben y bajan y una noticia EN ESPAÑOL que dice (a quien la entiende) hacia dónde va uno de ellos.
   Funciones puras (pruebas/test-rondas.js). Acertar la pregunta trae el periódico, que siempre dice la verdad; fallarla trae el consejo de Don Trampas, que casi siempre miente.
   MK.nuevo(seed, d) · MK.dia(s, ok) → {p, tx, por, dir, fiable} · MK.compra(s, p, parte) · MK.vende(s, p) · MK.cierra(s) → precios nuevos · MK.total(s) · MK.gana(s) % · MK.quita(s, €) · MK.rata(s) */
(function (root) {
  "use strict";
  /* RD se busca al usarlo: los archivos a demanda llegan en cualquier orden (si este llegaba antes que rondas.js, el mercado no salía) */
  const req = typeof require !== "undefined" && typeof window === "undefined" ? require("./rondas.js").RD : null, RD = { get azar() { return (root.RD || req).azar; }, get dz() { return (root.RD || req).dz; }, get EF() { return (root.RD || req).EF; } };
  /* g = género y número del nombre; sitio = de dónde viene */
  const P = {
    naranjas: { i: "🍊", n: "naranjas", g: "f", s: "Valencia", p: 40 }, tomates: { i: "🍅", n: "tomates", g: "m", s: "Murcia", p: 30 }, aguacates: { i: "🥑", n: "aguacates", g: "m", s: "México", p: 60 }, platanos: { i: "🍌", n: "plátanos", g: "m", s: "Canarias", p: 35 },
    melones: { i: "🍈", n: "melones", g: "m", s: "Toledo", p: 70 }, fresas: { i: "🍓", n: "fresas", g: "f", s: "Huelva", p: 50 }, patatas: { i: "🥔", n: "patatas", g: "f", s: "Galicia", p: 20 }, uvas: { i: "🍇", n: "uvas", g: "f", s: "La Rioja", p: 45 },
    limones: { i: "🍋", n: "limones", g: "m", s: "Murcia", p: 25 }, sandias: { i: "🍉", n: "sandías", g: "f", s: "Almería", p: 55 }, pimientos: { i: "🌶️", n: "pimientos", g: "m", s: "Navarra", p: 35 }, mangos: { i: "🥭", n: "mangos", g: "m", s: "Colombia", p: 65 }
  };
  /* por qué cambia el precio: pocos (hay poco) · quieren (todos lo quieren) → sube · muchos (hay de sobra) · nadie (nadie lo quiere) → baja.
     {n} nombre · {N} con mayúscula · {s} sitio · {o|a} según el género. n: 1 fácil, 2 medio, 3 difícil */
  const NOT = [
    [1, 1, "pocos", "Hoy hay poc{o|a}s {n}."], [1, 1, "quieren", "¡Todos quieren {n}!"], [1, 1, "quieren", "L{o|a}s {n} de {s} son muy buen{o|a}s."], [1, 1, "pocos", "No hay {n} en {s}."],
    [2, 1, "pocos", "Llueve mucho en {s}: hay poc{o|a}s {n}."], [2, 1, "pocos", "El camión de l{o|a}s {n} no llega hoy."], [2, 1, "quieren", "Mañana es la fiesta de {s} y todos compran {n}."], [2, 1, "quieren", "Los médicos dicen: «Hay que comer más {n}»."],
    [2, 1, "quieren", "Los turistas compran much{o|a}s {n}."], [3, 1, "pocos", "En {s} ha hecho mucho frío y se han perdido l{o|a}s {n}."], [3, 1, "quieren", "Un cocinero famoso ha hecho un plato con {n} y ahora todo el mundo l{o|a}s busca."], [3, 1, "pocos", "Quedan tan poc{o|a}s {n} que las tiendas cierran antes."],
    [1, -1, "muchos", "Hoy hay much{o|a}s {n}."], [1, -1, "nadie", "Nadie quiere {n}."], [1, -1, "nadie", "Est{o|a}s {n} están mal{o|a}s."], [1, -1, "muchos", "Hay {n} en todas las tiendas."],
    [2, -1, "muchos", "Hace sol en {s} y hay much{o|a}s {n}."], [2, -1, "muchos", "Hoy llegan diez camiones de {n}."], [2, -1, "nadie", "A los niños no les gustan l{o|a}s {n}."], [2, -1, "nadie", "L{o|a}s {n} son muy viej{o|a}s y nadie compra."],
    [2, -1, "muchos", "Hay demasiad{o|a}s {n} en el mercado."], [3, -1, "muchos", "La cosecha de {n} ha sido la mejor en diez años."], [3, -1, "nadie", "Mucha gente se ha puesto mala después de comer {n}."], [3, -1, "muchos", "Sobran tant{o|a}s {n} que l{o|a}s regalan en la plaza."]
  ];
  const TRAMPA = [[1, "¡Compra {n}! Mañana valen el doble."], [1, "Amigo, yo compro {n}. ¡Es muy fácil!"], [-1, "¡Vende todas tus {n}, rápido!", "¡Vende todos tus {n}, rápido!"], [-1, "L{o|a}s {n} no valen nada. Palabra de Don Trampas."]];
  const pon = (tx, x) => tx.replace(/\{o\|a\}/g, x.g === "f" ? "a" : "o").replace(/\{n\}/g, x.n).replace(/\{N\}/g, x.n[0].toUpperCase() + x.n.slice(1)).replace(/\{s\}/g, x.s);
  const DINERO = 1000, DIAS = 10, red = x => Math.max(2, Math.round(x));
  function nuevo(seed, d) {
    const ks = Object.keys(P).map((k, i) => [RD.azar(seed, "p", i), k]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]), h = {};
    ks.forEach(k => { let v = P[k].p; h[k] = Array.from({ length: 6 }, (_, i) => v = red(v * (.93 + .14 * RD.azar(seed, k, "h", i)))); });
    return { seed, d: RD.dz(d), ks, h, din: DINERO, ten: Object.fromEntries(ks.map(k => [k, 0])), dia: 0, hoy: null, us: [] };
  }
  const precio = (s, k) => s.h[k][s.h[k].length - 1], total = s => Math.round(s.din + s.ks.reduce((a, k) => a + s.ten[k] * precio(s, k), 0)), gana = s => Math.round(100 * (total(s) - DINERO) / DINERO);
  /* la noticia del día. nivel 1–3: sube con los días */
  function dia(s, ok) {
    const R = (...k) => RD.azar(s.seed, "d", s.dia, ...k), k = s.ks[Math.floor(R("k") * s.ks.length)], x = P[k];
    if (!ok) { const di = R("s") < .5 ? 1 : -1, L = TRAMPA.filter(z => z[0] === di), z = L[Math.floor(R("t") * L.length)], tx = z[2] && x.g === "m" ? z[2] : z[1]; return s.hoy = { p: k, tx: pon(tx, x), por: "trampa", dir: R("m") < .8 ? -di : di, dice: di, fiable: false }; }
    const di = R("s") < .5 ? 1 : -1, nv = s.dia < 3 ? 1 : s.dia < 7 ? 2 : 3; let L = NOT.map((z, i) => [z, i]).filter(([z, i]) => z[1] === di && z[0] === nv && !s.us.includes(i)); if (!L.length) L = NOT.map((z, i) => [z, i]).filter(([z]) => z[1] === di);
    const [z, i] = L[Math.floor(R("t") * L.length)]; s.us.push(i); return s.hoy = { p: k, tx: pon(z[3], x), por: z[2], dir: di, dice: di, fiable: true };
  }
  function compra(s, k, parte) { const v = precio(s, k), n = Math.floor(s.din * (parte || 1) / v); if (n < 1) return 0; s.ten[k] += n; s.din -= n * v; return n; }
  function vende(s, k) { const n = s.ten[k]; if (!n) return 0; s.din += n * precio(s, k); s.ten[k] = 0; return n; }
  /* cierra el día: el de la noticia se mueve un 20–45 %; los demás, poco. Olfato: algo más de subida; seguro: algo menos de caída (solo en lo que tienes) */
  function cierra(s) {
    const a = total(s), R = (...k) => RD.azar(s.seed, "c", s.dia, ...k), t = s.hoy, cam = {}; let ex = 0;
    s.ks.forEach(k => { const v = precio(s, k), f = t && t.p === k ? t.dir * (.2 + .25 * R("f")) : (R(k) - .48) * .12, w = red(v * (1 + f)); cam[k] = Math.round(100 * (w - v) / v); s.h[k].push(w); if (s.ten[k] && w !== v) ex += s.ten[k] * (w - v) * (w > v ? RD.EF.olfato * (s.d[0] - 1) : -RD.EF.seguro * (s.d[3] - 1)); });
    s.din = Math.max(0, Math.round(s.din + ex)); s.dia++; const b = total(s); return { cam, antes: a, ahora: b, dif: b - a, hoy: t };
  }
  /* v0.45-b2 · robos: quita paga con la caja y, si no llega, vende del puesto que más vale; siempre quedan MIN € para seguir jugando. rata: se come la mitad del puesto que más vale (sin género, un 10 % de la caja) */
  const MIN = 200, mayor = s => s.ks.slice().sort((a, b) => s.ten[b] * precio(s, b) - s.ten[a] * precio(s, a))[0];
  function quita(s, n) { n = Math.max(0, Math.min(Math.round(n), total(s) - MIN)); let g = 0; while (s.din < n && g++ < 20) { const k = mayor(s), v = precio(s, k), u = Math.min(s.ten[k], Math.ceil((n - s.din) / v)); if (!u) break; s.ten[k] -= u; s.din += u * v; } n = Math.min(n, s.din); s.din -= n; return n; }
  function rata(s) { const k = mayor(s), u = Math.min(Math.ceil(s.ten[k] / 2), Math.floor((total(s) - MIN) / precio(s, k))); if (u > 0) { s.ten[k] -= u; return { k, n: u }; } return { k: null, n: quita(s, s.din * .1) }; }
  const level = s => [2, 2, 3, 2, 3, 4, 3, 4, 4, 5][s.dia % 10];
  const MK = { P, NOT, TRAMPA, DINERO, DIAS, MIN, quita, rata, nuevo, dia, compra, vende, cierra, precio, total, gana, level, _pon: pon };
  root.MK = MK; if (typeof module !== "undefined" && module.exports) module.exports = MK;
})(typeof window !== "undefined" ? window : globalThis);
