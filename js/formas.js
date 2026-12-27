/* VD Manager · v0.39-b5 «Tipos de pregunta» (fase14-b6.md §2): catálogo único de grupos, tipos del editor y formas del 🎲.
   Funciones puras (navegador: window.FORMAS · node: require). Lo leen el desplegable de tipos del editor, las casillas del 🎲 en Ajustes
   (juegos, deberes, Pizarra), «Crear set» (H12) y los dos 🎲 (QG en los juegos y VQ.concretar en la vista previa).
   · Los nombres internos no cambian (sin migración). «Escucha y elige» = Elección múltiple con la pregunta en audio (elegir_audio) ·
     «Escucha y escribe» = Dictado · «Escucha y repite» = 🗣 en modo «repite» (entrada del desplegable voz_repite).
   · Formas del 🎲: las 21 de siempre (js/qgen.js) + las nuevas de la b5 (anagrama, serpiente, escucha), que se hacen con la pieza común.
   · á Tildes (poner la tilde, aguda/llana…): FUERA de todos los juegos desde la v0.45-b2.2 (Alejandro, 27/12: es para alumnos muy avanzados). TILDES las sigue nombrando para
     quitarlas de lo guardado; el motor aún sabe pintarlas y corregirlas, por los deberes y las partidas de antes. */
(function (root) {
  "use strict";
  const GRUPOS = [
    { id: "elegir", ico: "👆", tipos: ["elegir", "vf"], formas: ["ipick", "mean", "pick", "art", "tf", "qpick", "qtf"], def: true },
    { id: "escribir", ico: "⌨", tipos: ["escribe", "traduce", "hueco", "ahorcado"], formas: ["iwrite", "etes", "gap", "qwrite"], def: true },
    { id: "ordenar", ico: "🔀", tipos: ["ordena", "relaciona", "clasifica", "intrusa", "anagrama", "letras"], formas: ["match", "odd", "anagrama", "serpiente"], def: true },
    { id: "escuchar", ico: "👂", tipos: ["elegir_audio", "dictado", "voz_repite"], formas: ["dict", "repetir", "escucha"], def: true },
    { id: "hablar", ico: "🗣", tipos: ["voz"], formas: ["leer"], def: false }
  ];
  /* entradas del desplegable que no son un tipo propio: valor → {tipo, modo} */
  const ENTRADAS = { voz_repite: { tipo: "voz", modo: "repite" } };
  const G = id => GRUPOS.find(g => g.id === id) || null;
  const grupoDeForma = f => (GRUPOS.find(g => g.formas.includes(f)) || {}).id || "";
  /* el grupo de una pregunta del editor (con su modo: la voz en modo repite es de Escuchar) */
  const entradaDe = q => q && q.tipo === "voz" && q.modo === "repite" ? "voz_repite" : (q && q.tipo) || "";
  const grupoDeTipo = (tipo, q) => { const e = q ? entradaDe(q) : tipo; return (GRUPOS.find(g => g.tipos.includes(e)) || {}).id || ""; };
  /* formas de unos grupos (existe = las que sabe hacer el motor de esta pantalla; sin existe, todas) */
  const formasDe = (ids, existe) => [].concat(...ids.map(id => (G(id) || { formas: [] }).formas)).filter(f => !existe || existe(f));
  const porDefecto = existe => formasDe(GRUPOS.filter(g => g.def).map(g => g.id), existe);
  /* tipos de una configuración guardada, sin las de tildes; si solo llevaba esas, los de por defecto */
  const TILDES = ["tilde", "tipo", "clasif", "intrusa", "huecos"], esTilde = f => TILDES.includes(f);
  const limpia = (L, existe) => { const r = (L || []).filter(f => !esTilde(f)); return r.length || !(L || []).length ? r : porDefecto(existe); };
  /* tipos del desplegable del editor, por grupo; el 🎲 va aparte, al final */
  const menuEditor = () => GRUPOS.filter(g => g.tipos.length).map(g => ({ g: g.id, ico: g.ico, items: [...g.tipos] }));
  const resolver = v => ENTRADAS[v] ? Object.assign({}, ENTRADAS[v]) : { tipo: v };
  const FORMAS = { GRUPOS, ENTRADAS, G, grupoDeForma, grupoDeTipo, entradaDe, formasDe, porDefecto, TILDES, esTilde, limpia, menuEditor, resolver, version: 1 };
  if (typeof module !== "undefined" && module.exports) module.exports = FORMAS;
  root.FORMAS = FORMAS;
})(typeof window !== "undefined" ? window : globalThis);
