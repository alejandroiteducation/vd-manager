/* VD Manager · v0.44-b6 (18C) · Escenarios de 🗺 Historia: una capa de dibujo. Cambiarlo no toca preguntas, progreso, deberes ni estadísticas.
   ESC.L[clave] = {n (nombre), carpeta, comun (personajes y objetos comunes), sitios: {id: [nombre, x, y del punto en el mapa de 1536 × 1024, x, y de su tarjeta]}, …}. Añadir otro país = poner sus archivos en esc/ y una ficha aquí.
   Las imágenes NO están en la lista que se baja al instalar (sw.js): cada una se baja la primera vez que se ve y queda guardada. Si falta una, sale el icono de siempre.
   ESC.vale(k) · de(mundo, etapas) → el que toca · opciones(t, automático) · asigna(k, mundos) → {id del mundo: id del sitio | null} · mon(k, sitio) · guia(k, pose) · jefe(k, pose) · obj(k, paso) · fondo(k) · html de una imagen: ESC.img(src, icono, clase, alt) */
window.ESC = (function () {
  "use strict";
  const L = {
    espana: { n: "España", sitios: { madrid: ["Madrid", 675, 468], granada: ["Granada", 683, 788, 745, 800], santiago: ["Santiago de Compostela", 303, 214, 330, 235], sevilla: ["Sevilla", 500, 767, 445, 735], valencia: ["Valencia", 931, 563, 950, 570], barcelona: ["Barcelona", 1128, 369, 1140, 340] }, alias: { "santiago de compostela": "santiago" } },
    mexico: { n: "México", sitios: { "ciudad-de-mexico": ["Ciudad de México", 879, 704, 850, 620], monterrey: ["Monterrey", 832, 432, 910, 290], guadalajara: ["Guadalajara", 710, 652, 590, 700], merida: ["Mérida", 1262, 638, 1262, 610], tijuana: ["Tijuana", 161, 118, 190, 150], oaxaca: ["Oaxaca", 976, 804, 1030, 860] }, alias: { cdmx: "ciudad-de-mexico", mexico: "ciudad-de-mexico" } },
    colombia: { n: "Colombia", sitios: { cali: ["Cali", 593, 546, 430, 690], medellin: ["Medellín", 641, 409, 440, 420], bogota: ["Bogotá", 713, 484, 900, 500], leticia: ["Leticia", 915, 909, 1100, 850], "santa-marta": ["Santa Marta", 707, 163, 900, 150], cartagena: ["Cartagena", 643, 205, 450, 180] } },
    argentina: { n: "Argentina", sitios: { "buenos-aires": ["Buenos Aires", 866, 372, 1070, 440], mendoza: ["Mendoza", 669, 333, 460, 370], salta: ["Salta", 734, 158, 540, 140], bariloche: ["Bariloche", 623, 528, 430, 610], cordoba: ["Córdoba", 757, 300, 950, 210], ushuaia: ["Ushuaia", 679, 909, 880, 860] } },
    guinea: { n: "Guinea Ecuatorial", sitios: { malabo: ["Malabo", 465, 131, 660, 150], bata: ["Bata", 743, 647, 560, 600], evinayong: ["Evinayong", 956, 756, 820, 880], luba: ["Luba", 406, 204, 230, 260], ebebiyin: ["Ebebiyín", 1158, 573, 1300, 480], "ciudad-de-la-paz": ["Ciudad de la Paz", 1031, 724, 1200, 790] } },
    piratas: { n: "Piratas", propio: true, islas: true, sitios: { "la-graciosa": ["La Graciosa", 1454, 131, 1260, 120], lanzarote: ["Lanzarote", 1413, 276, 1365, 300], fuerteventura: ["Fuerteventura", 1277, 566], "gran-canaria": ["Gran Canaria", 852, 685], tenerife: ["Tenerife", 580, 551, 600, 515], "la-gomera": ["La Gomera", 375, 637, 350, 665], "la-palma": ["La Palma", 200, 408], "el-hierro": ["El Hierro", 155, 816] } }
  };
  const OBJ = { base: "🧳", teoria: "📜", cartas: "🃏", lectura: "📖", escucha: "🎧", video: "🎬", juego: "🎮", cofre: "🎁", repaso: "⏰", especial: "🎈", final: "🏁" };
  const DE = { lesson: "base", teo: "teoria", cards: "cartas", read: "lectura", listen: "escucha", video: "video", game: "juego", chest: "cofre", test: "final" };
  const POSE = { vuela: "barco-pirata", roba: "jefe-reta", discurso: "jefe-reta" };                                    // piratas: lo que no tiene dibujo propio
  const llano = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const vale = k => !!L[k], dir = k => "esc/" + (L[k].propio ? k : "comun") + "/";
  function busca(k, nombre) { const S = L[k].sitios, n = llano(nombre); if (!n) return ""; if (S[nombre]) return nombre; const a = (L[k].alias || {})[n]; if (a) return a; return Object.keys(S).find(id => llano(S[id][0]) === n || id === n.replace(/ /g, "-")) || ""; }
  /* cada mundo en su sitio: el que dice (sit), el de su nombre y, si no, el primero libre. Los que no caben → null (van debajo del mapa) */
  function asigna(k, W) {
    const out = {}, S = L[k].sitios, usados = new Set(), pon = (w, id) => { out[w.id] = id; usados.add(id); };
    [w => w.sit && busca(k, w.sit), w => busca(k, w.name)].forEach(f => W.forEach(w => { if (out[w.id]) return; const id = f(w); if (id && !usados.has(id)) pon(w, id); }));
    W.forEach(w => { if (out[w.id]) return; const id = Object.keys(S).find(x => !usados.has(x)); if (id) pon(w, id); else out[w.id] = null; }); return out;
  }
  const mon = (k, id) => id ? `esc/${k}/${id}.webp` : "", guia = (k, p) => L[k].propio ? (POSE[p] ? `${dir(k)}${POSE[p]}.webp` : `${dir(k)}guia-${p}.webp`) : `${dir(k)}guia-${p}.webp`;
  const jefe = (k, p) => L[k].propio && POSE[p] ? `${dir(k)}${POSE[p]}.webp` : `${dir(k)}jefe-${p}.webp`;
  const REP = /^(repaso|repasar|kordamine|korda|review|повтор)/i;
  const clase = n => n.obj && OBJ[n.obj] ? n.obj : n.fuera ? "especial" : n.k === "lesson" && REP.test(String(n.name || "").trim()) ? "repaso" : DE[n.k] || "base";
  const obj = (k, n) => n.k === "boss" && !n.obj ? jefe(k, "reta") : `${dir(k)}obj-${clase(n)}.webp`;
  const e0 = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const img = (src, ico, cls, alt) => src ? `<img src="${src}" class="${cls || ""}" alt="${e0(alt || "")}" data-eico="${e0(ico || "")}" draggable="false">` : `<span class="${cls || ""} esico">${e0(ico || "")}</span>`;
  const fondo = k => `<picture class="esfon" aria-hidden="true"><source media="(min-width:700px)" srcset="esc/${k}/camino-h.webp"><img src="esc/${k}/camino-v.webp" alt="" data-eico="" draggable="false"></picture>`;
  /* v0.44-b6.1 · el escenario sale solo (lo pidió Alejandro): el elegido en Ajustes o, si no se ha tocado, el del nombre del Mundo, el de sus ciudades, el de su curso y, si nada dice cuál, España. «no» = sin escenario a propósito.
     Se calcula igual en el editor, la vista previa y el alumno, también con lo que se publicó antes. VDM_ESC = "no" en la página: solo en las pruebas de antes, que miran la Historia sin dibujo */
  const NOM = [["espana", /\bespana\b|\bhispaania\b|\bspain\b/], ["mexico", /\bmexico\b|\bmehhiko\b/], ["colombia", /\bcolombia\b|\bkolumbia\b/], ["argentina", /\bargentin/], ["guinea", /\bguinea\b/], ["piratas", /\bpirat|\bcanarias\b/]], CUR = { 5: "espana", 6: "mexico", 7: "colombia", 8: "argentina", 9: "guinea" };
  function de(s, W) {
    s = s || {}; if (s.esc === "no") return ""; if (L[s.esc]) return s.esc; if (window.VDM_ESC === "no") return "";
    const n = llano(s.name), x = NOM.find(([, r]) => r.test(n)); if (x) return x[0];
    const P = Object.keys(L).map(k => [k, (W || []).filter(w => w && (w.sit && busca(k, w.sit) || busca(k, w.name))).length]).sort((a, b) => b[1] - a[1])[0]; if (P[1]) return P[0];
    return CUR[parseInt(s.curso, 10)] || "espana";
  }
  const nombre = (k, t) => k === "piratas" ? t("escPir") : L[k].n, opciones = (t, auto) => [["", t("escSale", { n: nombre(auto, t) })], ...Object.keys(L).map(k => [k, nombre(k, t)]), ["no", t("escNo")]];
  /* una imagen que no llega (sin internet la primera vez, o un archivo que falta): el icono de siempre en su sitio */
  document.addEventListener("error", e => { const i = e.target; if (!i || i.tagName !== "IMG" || i.dataset.eico == null) return; if (!i.dataset.eico) { i.remove(); return; } const s = document.createElement("span"); s.className = i.className + " esico"; s.textContent = i.dataset.eico; i.replaceWith(s); }, true);
  const pre = {}; const precarga = L0 => L0.forEach(u => { if (!u || pre[u]) return; pre[u] = new Image(); pre[u].src = u; });
  return { L, OBJ, vale, busca, asigna, de, mon, guia, jefe, obj, clase, img, fondo, opciones, precarga, max: k => Object.keys(L[k].sitios).length };
})();
