/* Cinemáticas de baloncesto. Una sola global: window.BASK. */
(function () {
  "use strict";

  // ====== TABLA DE MEDIDAS (corregir aquí) ======
  // «mundo» = píxeles de pabellon-vertical a tamaño completo (1024 × 1536).
  const M = {
    ancho: 1024, alto: 1536, centro: 512,
    grada: { y0: 356, y1: 850, pasillo: [452, 572] },
    canasta: { baseY: 945, hojaX: 511, hojaBaseY: 1475, hojaAroY: 488, escala: 0.28 },
    aro: { y: 669, rx: 41, redAlto: 58 },
    balonAro: 44,                                   // diámetro del balón al llegar al aro
    triple: { pies: 1236, alto: 420, cima: 250, cam0: [1.22, 682], cam1: [1.3, 712] },    // justo detrás de la línea
    tiro: { pies: 1062, alto: 300, cima: 400, cam0: [1.55, 655], cam1: [1.66, 664] },      // dentro de la zona
    libre: { pies: 1092, alto: 320, cima: 400, cam0: [1.5, 668], cam1: [1.6, 668] }        // detrás de la línea de tiros libres
  };
  // Pabellón apaisado: dónde cae en el mundo, escala y ancho de la franja lateral que se puede repetir en espejo.
  const AP = { x: -435, y0: 171, y1: 1436, e: 1.235, franja: 218, pasillo: [408, 617] };
  // Figuras: hoja, recorte x0-x1, eje del cuerpo, pies, mano del balón, dorsal [x, y] y altura de la figura de pie.
  const F = {
    bota:    { hoja: "1-tiro",   x0: 0,    x1: 560,  eje: 282,  pies: 980, mano: [505, 628],  dorsal: [284, 540],  alto: 723 },
    prepara: { hoja: "1-tiro",   x0: 600,  x1: 930,  eje: 768,  pies: 980, mano: [792, 292],  dorsal: [766, 540],  alto: 723 },
    suelta:  { hoja: "1-tiro",   x0: 1130, x1: 1420, eje: 1258, pies: 980, mano: [1345, 175], dorsal: [1257, 445], alto: 723 },
    puno:    { hoja: "2-al-aro", x0: 425,  x1: 940,  eje: 768,  pies: 835, mano: [837, 75],   dorsal: [768, 410],  alto: 817 },
    bandeja: { hoja: "2-al-aro", x0: 0,    x1: 425,  eje: 300,  pies: 1010, mano: [345, 60],   dorsal: [310, 410],  alto: 817 },
    colgada: { hoja: "2-al-aro", x0: 1000, x1: 1536, eje: 1203, pies: 868, mano: [1156, 104], dorsal: [1203, 425], dorsalO: [1177, 425], alto: 817 },
    libre:   { hoja: "libre",    x0: 1130, x1: 1420, eje: 1258, pies: 953, mano: [1345, 175], dorsal: [1257, 445], alto: 723 },
    roba:    { hoja: "3-defensa", x0: 530, x1: 985,  eje: 790,  pies: 966, mano: [606, 640],  dorsal: [800, 470],  alto: 800 },
    rebota:  { hoja: "3-defensa", x0: 1010, x1: 1455, eje: 1255, pies: 893, mano: [1252, 118], dorsal: [1254, 440], alto: 800 },
    frente:  { hoja: "modelo",   x0: 40,   x1: 500,  eje: 266,  pies: 978, mano: [266, 500],  dorsal: [266, 300],  alto: 940 },
    tapona:  { hoja: "3-defensa", x0: 100, x1: 465, eje: 268, pies: 984, mano: [180, 84], dorsal: [264, 440], alto: 800 },
    cae:     { hoja: "4-reacciones", x0: 0, x1: 590, eje: 420, pies: 913, mano: [225, 385], dorsal: [226, 402], alto: 785, gira: -0.52 },
    inocente: { hoja: "4-reacciones", x0: 596, x1: 988, eje: 788, pies: 918, mano: [788, 300], dorsal: [789, 372], alto: 785 },
    robada:  { hoja: "4-reacciones", x0: 1000, x1: 1536, eje: 1276, pies: 912, mano: [1500, 400], dorsal: [1254, 385], alto: 785 },
    celebra: { hoja: "5-final",  x0: 0,    x1: 490,  eje: 255,  pies: 963, mano: [165, 40],   dorsal: [262, 385],  alto: 840 },
    lamenta: { hoja: "5-final",  x0: 500,  x1: 890,  eje: 693,  pies: 963, mano: [693, 160],  dorsal: [692, 385],  alto: 840 },
    pase:    { hoja: "5-final",  x0: 905,  x1: 1536, eje: 1180, pies: 963, mano: [1486, 285], dorsal: [1180, 418], alto: 850 },
    recoge:  { hoja: "6-mates",  x0: 80,   x1: 475,  eje: 232,  pies: 822, mano: [418, 468],  dorsal: [214, 402],  alto: 865 },
    dosmanos: { hoja: "6-mates", x0: 488,  x1: 985,  eje: 733,  pies: 890, mano: [733, 88],   dorsal: [733, 428],  alto: 865 },
    cambio:  { hoja: "6-mates",  x0: 990,  x1: 1536, eje: 1158, pies: 983, mano: [1470, 288], dorsal: [1158, 400], alto: 865 },
    // Del revés (hoja con «~»): para entrar por la derecha. El dorsal se escribe siempre del derecho.
    punoE:   { hoja: "2-al-aro~", x0: 596, x1: 1111, eje: 768,  pies: 835, mano: [699, 75],   dorsal: [768, 410],  alto: 817 },
    correE:  { hoja: "1-tiro~",  x0: 976,  x1: 1536, eje: 1254, pies: 980, mano: [1031, 628], dorsal: [1252, 540], alto: 723 },
    quieta:  { hoja: "modelo",   x0: 540,  x1: 1000, eje: 770,  pies: 975, mano: [770, 500],  dorsal: [768, 285],  alto: 940 }
  };
  // Mano que bota: gira entera por la muñeca; el brazo no se mueve (px de la hoja).
  const MANO = { "chica-1-tiro": { giro: [456, 597], r: 15, palma: [488, 616], zona: [436, 556, 526, 646] },
    "chico-1-tiro": { giro: [447, 586], r: 15, palma: [486, 608], zona: [427, 556, 526, 646] } };
  // Una fila por jugada. sonidos: [segundo, clave]. saltable: false = no se puede saltar.
  const TIPOS = {
    triple: { pts: 3, dura: 1.5, salto: 0.18, suelta: 0.32, cae: 0.76, aro: 1.02, texto: "triple", alt: "¡TRIPLE!", festeja: true, sonidos: [[0.32, "tiro"], [1.02, "canasta"], [1.02, "vitores"]] },
    tiro:   { pts: 2, dura: 1.2, salto: 0.12, suelta: 0.24, cae: 0.62, aro: 0.80, texto: "canasta", alt: "¡CANASTA!", festeja: false, sonidos: [[0.24, "tiro"], [0.80, "canasta"], [0.80, "vitores"]] },
    bandeja: { pts: 2, dura: 1.2, texto: "bandeja", alt: "¡BANDEJA!", sonidos: [[0.14, "salto"], [0.50, "tiro"], [0.74, "canasta"], [0.74, "vitores"]] },
    mate:    { pts: 2, dura: 1.4, texto: "mate", alt: "¡MATE!", sonidos: [[0.14, "salto"], [0.54, "golpe"], [0.62, "canasta"], [0.62, "vitores"]] },
    alley:   { pts: 2, dura: 1.74, texto: "alley", alt: "¡ALLEY-OOP!", sonidos: [[0.18, "pase"], [0.28, "salto"], [0.88, "golpe"], [0.96, "canasta"], [0.96, "vitores"]] },
    libre:   { pts: 1, dura: 1.2, texto: "libre", alt: "¡TIRO LIBRE!", sonidos: [[0.30, "tiro"], [0.85, "canasta"], [0.85, "vitores"]] },
    fallo:   { pts: 0, dura: 3.5, texto: "fallo", alt: "¡FALLO!", saltable: false, sonidos: [[0.32, "tiro"], [1.0, "fallo"]] },
    bocina:  { pts: 3, dura: 3.9, texto: "bocina", alt: "¡BOCINA!", sonidos: [[0.4, "tic"], [0.9, "tic"], [1.0, "tiro"], [1.4, "tic"], [1.65, "tic"], [1.9, "tic"], [2.15, "tic"], [2.4, "bocina"], [2.75, "canasta"], [2.75, "vitores"]] },
    // «foto»: segundo que se enseña con «sin animaciones»
    entrada: { pts: 2, dura: 1.4, foto: 1.4, texto: "entrada", alt: "¡ENTRADA!", sonidos: [[0.32, "salto"], [0.98, "canasta"], [0.98, "vitores"]] },
    asistencia: { pts: 2, dura: 1.7, foto: 1.7, texto: "asistencia", alt: "¡ASISTENCIA!", sonidos: [[0.26, "pase"], [1.02, "canasta"], [1.02, "vitores"]], conTiro: [[0.26, "pase"], [0.68, "tiro"], [1.24, "canasta"], [1.24, "vitores"]] },
    rebote:  { pts: 2, dura: 1.5, foto: 0.7, texto: "rebote", alt: "¡REBOTE!", sonidos: [[0.2, "aro"], [0.66, "golpe"]] },
    robo:    { pts: 0, dura: 1.8, foto: 0.8, texto: "robo", alt: "¡ROBO!", sonidos: [[0.78, "robo"]] },
    tapon:   { pts: 0, dura: 1.6, foto: 0.56, texto: "tapon", alt: "¡TAPÓN!", sonidos: [[0.14, "salto"], [0.54, "tapon"], [0.58, "uuuh"]] },
    falta:   { pts: 0, dura: 1.8, foto: 1.8, texto: "falta", alt: "¡FALTA!", sonidos: [[0.5, "golpe"], [0.54, "uuuh"], [0.66, "silbato"]] }
  };
  const LETRA = "Bungee, Impact, 'Arial Black', sans-serif";

  const imgs = Object.create(null);
  const hojas = new Map();                          // hojas ya coloreadas (solo las últimas)
  const lim = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const mez = function (a, b, u) { return a + (b - a) * u; };
  const suave = function (u) { u = lim(u, 0, 1); return u * u * (3 - 2 * u); };

  // ====== CARGA ======
  function nombreHoja(sexo, hoja) {
    const s = sexo === "chico" ? "chico" : "chica";
    const n = hoja === "modelo" ? "modelo-" + s : s + "-" + hoja;
    return imgs[n] || s === "chica" ? n : nombreHoja("chica", hoja);   // si falta una hoja del chico, se usa la de la chica
  }
  function trae(src) {
    return new Promise(function (ok) {
      const im = new Image();
      im.onload = function () { ok(im); };
      im.onerror = function () { ok(null); };
      im.src = src;
    });
  }
  async function carga(op) {
    op = op || {};
    const ext = op.ext || ".webp";
    const lista = op.lista || ["pabellon-vertical", "pabellon-horizontal", "canasta", "balon", "cofres", "modelo-chica", "modelo-chico"].concat(
      ["chica", "chico"].flatMap(function (s) { return ["1-tiro", "2-al-aro", "3-defensa", "4-reacciones", "5-final", "6-mates"].map(function (n) { return s + "-" + n; }); }));
    await Promise.all(lista.map(async function (n) {
      if (imgs[n]) return;
      const f = op.imagenes && (op.imagenes[n + ext] || op.imagenes[n]);
      imgs[n] = await trae(f || (op.ruta || "") + n + ext);
    }));
    return true;
  }

  // ====== COLORES: se cambian una vez por jugador y se guardan ======
  function hex(v, def) {
    const s = /^#[0-9a-f]{6}$/i.test(v || "") ? v : def;
    return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  }
  function lienzo(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  function tiroLibre(j) {
    const arriba = viste(j, "1-tiro"), abajo = viste(j, "modelo");
    if (!arriba || !abajo) return null;
    const clave = "libre|" + [j && j.sexo, j && j.c1, j && j.c2, j && j.piel, j && j.pelo, j && j.dorsal].join("|");
    if (hojas.has(clave)) return hojas.get(clave);
    const c = lienzo(arriba.width, arriba.height), x = c.getContext("2d"), e = c.width / 1536, k = 723 / 940;
    x.scale(e, e); x.imageSmoothingQuality = "high";
    x.save(); x.translate(1258, 500); x.scale(k, k); x.translate(-770, -386);
    x.beginPath(); [[670, 386], [634, 590], [590, 640], [590, 990], [950, 990], [950, 640], [906, 590], [870, 386]].forEach(function (p) { x.lineTo(p[0], p[1]); }); x.clip();
    x.drawImage(abajo, 0, 0, 1536, 1024); x.restore();
    x.drawImage(arriba, 1130 * e, 0, 290 * e, 509 * e, 1130, 0, 290, 509);
    hojas.set(clave, c);
    return c;
  }
  function viste(j, hoja) {
    j = j || {};
    if (hoja === "libre") return tiroLibre(j);
    const reves = hoja.slice(-1) === "~", nom = nombreHoja(j.sexo, hoja.replace("~", "")), im = imgs[nom];
    const clave = [nom + (reves ? "~" : ""), j.c1, j.c2, j.piel, j.pelo, j.dorsal].join("|");
    if (hojas.has(clave)) { const c = hojas.get(clave); hojas.delete(clave); hojas.set(clave, c); return c; }
    if (!im) return null;
    const c = lienzo(im.naturalWidth, im.naturalHeight), x = c.getContext("2d", { willReadFrequently: true });
    if (reves) { x.translate(c.width, 0); x.scale(-1, 1); }
    x.drawImage(im, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
    const p = x.getImageData(0, 0, c.width, c.height), d = p.data;
    const c1 = hex(j.c1, "#FF00FF"), c2 = hex(j.c2, "#00FFFF"), cp = hex(j.piel, "#D9905F"), ch = hex(j.pelo, "#8A8A8A");
    const pon = function (i, col, k) {               // k = luz: menos de 1 oscurece, más de 1 aclara
      for (let n = 0; n < 3; n++) d[i + n] = k <= 1 ? col[n] * k : col[n] + (255 - col[n]) * Math.min(0.55, (k - 1) * 0.85);
    };
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 16) { d[i + 3] = 0; continue; }
      const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), dif = mx - mn;
      const sat = mx ? dif / mx : 0;
      let h = 0;
      if (dif) h = mx === r ? ((g - b) / dif + 6) % 6 * 60 : mx === g ? ((b - r) / dif + 2) * 60 : ((r - g) / dif + 4) * 60;
      if (sat > 0.27 && h >= 268 && h <= 345) pon(i, c1, mx / 250);
      else if (sat > 0.27 && h >= 150 && h <= 215) pon(i, c2, mx / 250);
      else if (sat > 0.33 && mx > 40 && (h <= 50 || h >= 352)) pon(i, cp, Math.pow((r * 0.35 + g * 0.5 + b * 0.15) / 160, 1.1));
      else if (sat < 0.27 && mx < 232) {              // gris: pelo (arriba) o zapatillas (abajo, no se tocan)
        const y = (i / 4 / c.width | 0) / c.height;
        if (y < 0.47) pon(i, ch, (r + g + b) / 3 / 138);
      }
    }
    x.putImageData(p, 0, 0);
    if (j.dorsal != null && j.dorsal !== "") {
      const e = c.width / 1536;
      x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
      const claro = (c1[0] * 0.3 + c1[1] * 0.59 + c1[2] * 0.11) > 150;
      Object.keys(F).forEach(function (k) {
        const f = F[k]; if (f.hoja !== hoja || f.copia) return;
        x.font = (0.098 * f.alto * e) + "px " + LETRA;
        x.lineWidth = 0.02 * f.alto * e; x.strokeStyle = claro ? "#FFFFFF" : "#0A1020"; x.fillStyle = claro ? "#0A1020" : "#FFFFFF";
        const D = j.sexo === "chico" && f.dorsalO || f.dorsal, n = String(j.dorsal).slice(0, 2);
        x.save(); x.translate(D[0] * e, D[1] * e); x.rotate(f.gira || 0); x.strokeText(n, 0, 0); x.fillText(n, 0, 0); x.restore();
      });
    }
    if (MANO[nom] && !reves) c.mano = separaMano(c, MANO[nom]);
    hojas.set(clave, c);
    if (hojas.size > 28) hojas.delete(hojas.keys().next().value);
    return c;
  }

  // Saca la mano de la hoja, como una pieza aparte con la articulación redonda.
  function separaMano(c, B) {
    const e = c.width / 1536, z = B.zona, w = (z[2] - z[0]) * e, h = (z[3] - z[1]) * e;
    const p = lienzo(Math.ceil(w), Math.ceil(h)), x = p.getContext("2d");
    x.drawImage(c, z[0] * e, z[1] * e, w, h, 0, 0, w, h);
    x.globalCompositeOperation = "destination-in"; x.scale(e, e); x.translate(-z[0], -z[1]);
    x.beginPath(); x.rect(B.giro[0], z[1], z[2] - B.giro[0], z[3] - z[1]); x.moveTo(B.giro[0] + B.r, B.giro[1]); x.arc(B.giro[0], B.giro[1], B.r, 0, 7); x.fill();
    const y = c.getContext("2d");
    y.save(); y.scale(e, e); y.globalCompositeOperation = "destination-out"; y.fillRect(B.giro[0] + 4, z[1], z[2] - B.giro[0], z[3] - z[1]); y.restore();
    return { e: e, img: p };
  }

  // ====== ESCENA ======
  function escena(el, op) {
    if (!el) throw new Error("BASK.escena: falta el elemento");
    op = op || {};
    const cv = document.createElement("canvas"), g = cv.getContext("2d");
    const quieto = function () { return !!(op.quieto && op.quieto()); };
    const son = function (k) { if (op.son) op.son(k); };
    const txt = function (k, def) { const v = op.t ? op.t(k) : ""; return v && v !== k ? String(v) : def; };
    let ancha = false, tam = [0, 0], vista = [0, 1024];           // pantalla apaisada; trozo del mundo que se ve a lo ancho
    let yo = null, raf = 0, acaba = null, muerta = false;

    // carteles: dos capas de texto (borde detrás, relleno delante)
    function cartel(top, color, sombra) {
      const c = document.createElement("div"), a = document.createElement("span"), b = document.createElement("span");
      c.style.cssText = "position:absolute;left:0;right:0;top:" + top + ";text-align:center;pointer-events:none;opacity:0;line-height:1;white-space:nowrap;font-family:" + LETRA;
      a.style.cssText = "position:absolute;left:0;right:0;top:0;color:#0A1020;-webkit-text-stroke:.2em #0A1020;text-shadow:0 .09em 0 #0A1020";
      b.style.cssText = "position:relative;color:" + color + ";text-shadow:0 .07em 0 " + sombra;
      a.setAttribute("aria-hidden", "true"); c.append(a, b);
      return { caja: c, pon: function (s, otro) { if (b.textContent !== s) a.textContent = b.textContent = s; b.style.color = otro || color; } };
    }
    const rotulo = cartel("9%", "#FFFFFF", "#C8202F"), puntos = cartel("17.5%", "#FFD23F", "#C97A00");
    const cuenta = cartel("20%", "#FFFFFF", "#C8202F");
    const sub = cartel("18.5%", "#FFFFFF", "#0A1020"), etis = [0, 1].map(function () {   // frase del cartel y nombres sobre los jugadores
      const e = document.createElement("div");
      e.style.cssText = "position:absolute;transform:translate(-50%,-100%);pointer-events:none;opacity:0;line-height:1;white-space:nowrap;text-shadow:0 2px 0 #0A1020,0 0 6px #0A1020,0 0 3px #0A1020;font-family:" + LETRA;
      return e;
    });
    const nombre = document.createElement("div");
    nombre.style.cssText = "position:absolute;left:0;right:0;bottom:2.5%;text-align:center;pointer-events:none;color:#fff;text-shadow:0 2px 0 #0A1020,0 0 6px #0A1020;font-family:" + LETRA;
    cv.style.cssText = "display:block;width:100%;height:100%;image-rendering:pixelated;touch-action:manipulation";
    el.replaceChildren(cv, rotulo.caja, puntos.caja, cuenta.caja, sub.caja, etis[0], etis[1], nombre);
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    el.style.overflow = "hidden";

    function mide() {
      const w = el.clientWidth || 390, h = el.clientHeight || 844, px = w < 700 ? 2 : w <= 1500 ? 3 : 4;
      const a = Math.max(1, Math.round(w / px)), b = Math.max(1, Math.round(h / px));
      if (cv.width !== a) cv.width = a;
      if (cv.height !== b) cv.height = b;
      if (w === tam[0] && h === tam[1] && ancha === (w > h * 1.05 && !!imgs["pabellon-horizontal"])) return;
      tam = [w, h]; ancha = w > h * 1.05 && !!imgs["pabellon-horizontal"]; el.dataset.ancha = ancha ? 1 : 0;
      const letra = ancha ? Math.min(h * 0.17, w * 0.054) : Math.min(w * 0.142, h * 0.13), lado = function (c, izq, der, top, f) { const e = c.caja.style; e.left = izq; e.right = der; e.top = top; e.fontSize = f + "px"; };
      if (ancha) {                                    // apaisado: el cartel a la izquierda, los puntos a la derecha y la frase abajo
        lado(rotulo, "0", "62%", "30%", letra); lado(puntos, "62%", "0", "27%", letra * 2.1); lado(cuenta, "62%", "0", "calc(36% - " + letra * 0.65 + "px)", letra * 1.3); lado(sub, "0", "0", "87%", letra * 0.6);
      } else { lado(rotulo, "0", "0", "9%", letra); lado(puntos, "0", "0", "17.5%", letra * 1.45); lado(cuenta, "0", "0", "20%", letra * 0.95); lado(sub, "0", "0", "18.5%", letra * 0.41); }
      nombre.style.fontSize = etis[0].style.fontSize = etis[1].style.fontSize = Math.max(13, ancha ? h * 0.03 : letra * 0.32) + "px";
    }

    // --- piezas (todas en coordenadas del mundo) ---
    function camara(zoom, y, tx, ty) {
      if (ancha) { const z = zoom * mez(1.05, 1.32, lim((zoom - 1.2) / 0.6, 0, 1)); y += 384 / zoom - 384 / z; zoom = z; }   // apaisado: más cerca, sin perder los pies
      const k = ancha ? Math.max(cv.height / M.alto * zoom, cv.height / (AP.y1 - AP.y0)) : Math.max(cv.height / M.alto * zoom, cv.width / M.ancho);   // en huecos casi cuadrados basta con llenar el ancho: así no se cortan los pies
      const media = cv.height / 2 / k, y0 = ancha ? AP.y0 : 0, y1 = ancha ? AP.y1 : M.alto;
      y = lim(y, y0 + media, y1 - media); vista = [M.centro - cv.width / 2 / k - 8, M.centro + cv.width / 2 / k + 8];
      g.setTransform(k, 0, 0, k, Math.round(cv.width / 2 - M.centro * k + tx), Math.round(cv.height / 2 - y * k + ty));
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    }
    function fondo(fiesta, t) {
      if (ancha) { fondoAncho(fiesta, t); return; }
      const im = imgs["pabellon-vertical"];
      if (!im) { g.fillStyle = "#0B0A18"; g.fillRect(0, 0, M.ancho, M.alto); g.fillStyle = "#E9A850"; g.fillRect(0, 916, M.ancho, 620); return; }
      g.drawImage(im, 0, 0, M.ancho, M.alto);
      if (fiesta <= 0) return;
      const e = im.naturalWidth / M.ancho, G = M.grada, a = 38;   // el público salta por columnas
      for (let x = 0, n = 0; x < M.ancho; x += a, n++) {
        if (x + a > G.pasillo[0] && x < G.pasillo[1]) continue;
        const sube = Math.abs(Math.sin(t * 13 + n * 1.9)) * 9 * fiesta;
        g.drawImage(im, x * e, G.y0 * e, a * e, (G.y1 - G.y0) * e, x, G.y0 - sube, a, G.y1 - G.y0);
      }
    }
    function fondoAncho(fiesta, t) {
      const im = imgs["pabellon-horizontal"], q = im.naturalWidth / 1536, W = 1536 * AP.e, H = 1024 * AP.e, G = M.grada, f = AP.franja * AP.e;
      g.drawImage(im, AP.x, AP.y0, W, H);
      const lado = function (x, n, izq) {             // más allá de los bordes, la misma grada en espejo
        const sx = izq ? 0 : (1536 - AP.franja) * q, vuelta = n % 2 === 0;
        g.save(); if (vuelta) { g.translate(2 * x + f, 0); g.scale(-1, 1); } g.drawImage(im, sx, 0, AP.franja * q, im.naturalHeight, x, AP.y0, f + 0.6, H); g.restore();
      };
      for (let n = 0, x = AP.x - f; x + f > vista[0]; n++, x -= f) lado(x, n, true);
      for (let n = 0, x = AP.x + W; x < vista[1]; n++, x += f) lado(x, n, false);
      if (fiesta <= 0) return;
      const a = 38, y = (G.y0 - AP.y0) / AP.e * q, al = (G.y1 - G.y0) / AP.e * q;
      for (let x = AP.x, n = 0; x < AP.x + W - 1; x += a, n++) {
        if (x + a < vista[0] || x > vista[1] || (x + a > AP.pasillo[0] && x < AP.pasillo[1])) continue;
        const w = Math.min(a, AP.x + W - x), sube = Math.abs(Math.sin(t * 13 + n * 1.9)) * 9 * fiesta;
        g.drawImage(im, (x - AP.x) / AP.e * q, y, w / AP.e * q, al, x, G.y0 - sube, w, G.y1 - G.y0);
      }
    }
    function flashes(t) {                             // cámaras de fotos en la grada
      for (let i = 0; i < (ancha ? 24 : 14); i++) {
        const v = (t * 3.2 + i * 0.37) % 1; if (v > 0.22) continue;
        const x = ancha ? (i * 211 + 60) % 1840 - 410 : (i * 211 + 60) % 1000, y = 380 + (i * 137) % 400;
        if (x > (ancha ? 395 : 430) && x < (ancha ? 630 : 590)) continue;
        g.fillStyle = "#FFFFFF"; g.fillRect(x - 9, y - 2, 18, 4); g.fillRect(x - 2, y - 9, 4, 18);
      }
    }
    function canasta(dy) {
      const im = imgs.canasta, C = M.canasta; if (!im) return;
      g.drawImage(im, M.centro - C.hojaX * C.escala, C.baseY - C.hojaBaseY * C.escala + dy, 1024 * C.escala, 1536 * C.escala);
    }
    function frenteAro(dy) {                          // solo la mitad de delante del aro
      const im = imgs.canasta, C = M.canasta; if (!im) return;
      const e = im.naturalWidth / 1024, x0 = 345, y0 = C.hojaAroY + 6, w = 334, h = 36;
      g.drawImage(im, x0 * e, y0 * e, w * e, h * e, M.centro + (x0 - C.hojaX) * C.escala, C.baseY + (y0 - C.hojaBaseY) * C.escala + dy, w * C.escala, h * C.escala);
    }
    function red(dy, bulto, vaiven, t) {              // bulto: 0-1 por dónde baja el balón, o -1
      const N = 6, P = 5, y0 = M.aro.y + 7 + dy, H = M.aro.redAlto * (1 + vaiven * 0.18 * Math.sin(t * 34));
      const pt = function (i, r) {
        const v = r / P, hin = bulto >= 0 ? Math.exp(-Math.pow((v - bulto) * 3.2, 2)) * 9 : 0;
        const w = mez(M.aro.rx, 19, Math.pow(v, 0.7)) + hin, u = lim((i + (r % 2 ? 0.5 : 0)) / N, 0, 1);
        return [M.centro + (u * 2 - 1) * w + Math.sin(t * 26 + v * 3) * 7 * vaiven * v, y0 + v * H + Math.sin(u * Math.PI) * 5 * (1 - v)];
      };
      g.strokeStyle = "#F4F7FB"; g.lineWidth = 2.7; g.beginPath();
      for (let r = 0; r < P; r++) for (let i = 0; i <= N; i++) {
        const a = pt(i, r), izq = r % 2 ? i : i - 1, der = r % 2 ? i + 1 : i;
        [izq, der].forEach(function (k) { if (k < 0 || k > N) return; const b = pt(k, r + 1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); });
      }
      g.stroke();
    }
    function sombra(x, y, rx, a) { g.fillStyle = "rgba(48,18,4," + a + ")"; g.beginPath(); g.ellipse(x, y, rx, rx * 0.2, 0, 0, 7); g.fill(); }
    function figura(j, cual, x, pies, alto) {         // devuelve dónde queda la mano
      const f = F[cual], c = viste(j, f.hoja), e = alto / f.alto;
      const px = x - (f.eje - f.x0) * e, py = pies - f.pies * e;
      if (c) { const q = c.width / 1536; g.drawImage(c, f.x0 * q, 0, (f.x1 - f.x0) * q, c.height, px, py, (f.x1 - f.x0) * e, c.height / q * e); }
      else { g.fillStyle = (j && j.c1) || "#C8202F"; g.fillRect(x - alto * 0.13, pies - alto, alto * 0.26, alto); }
      return [x + (f.mano[0] - f.eje) * e, pies - (f.pies - f.mano[1]) * e];
    }
    // Dónde poner «x» y «pies» para que la mano de la figura caiga justo en (mx, my).
    function porMano(cual, mx, my, alto) { const f = F[cual], e = alto / f.alto; return [mx - (f.mano[0] - f.eje) * e, my + (f.pies - f.mano[1]) * e]; }
    // Mano que bota, girada «a» radianes por la muñeca. Devuelve dónde queda la palma.
    function mano(j, x, pies, alto, a, pinta) {
      const c = viste(j, "1-tiro"), b = c && c.mano, B = MANO[nombreHoja(j && j.sexo, "1-tiro")], f = F.bota, e = alto / f.alto;
      const mx = x + (B.giro[0] - f.eje) * e, my = pies - (f.pies - B.giro[1]) * e, p = [B.palma[0] - B.giro[0], B.palma[1] - B.giro[1]];
      if (pinta && b) {
        g.save(); g.translate(mx, my); g.rotate(a); g.scale(e, e);
        g.drawImage(b.img, B.zona[0] - B.giro[0], B.zona[1] - B.giro[1], b.img.width / b.e, b.img.height / b.e); g.restore();
      }
      return [mx + (p[0] * Math.cos(a) - p[1] * Math.sin(a)) * e, my + (p[0] * Math.sin(a) + p[1] * Math.cos(a)) * e];
    }
    function balon(x, y, d, giro) {
      const im = imgs.balon;
      if (!im) { g.fillStyle = "#F47A18"; g.beginPath(); g.arc(x, y, d / 2, 0, 7); g.fill(); return; }
      const n = Math.max(1, Math.round(im.naturalWidth / im.naturalHeight)), a = im.naturalHeight;
      const i = ((Math.floor(giro) % n) + n) % n;
      g.drawImage(im, i * a, 0, a, a, x - d / 2, y - d / 2, d, d);
    }
    function rayos(v) {                               // v de 0 a 1
      g.lineWidth = 5 * (1 - v) + 1.5;
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + 0.26, r0 = 46 + v * 90, r1 = r0 + 46 * (1 - v) + 8;
        g.strokeStyle = i % 2 ? "#FFFFFF" : "#FFD23F"; g.beginPath();
        g.moveTo(M.centro + Math.cos(a) * r0, M.aro.y + Math.sin(a) * r0 * 0.8); g.lineTo(M.centro + Math.cos(a) * r1, M.aro.y + Math.sin(a) * r1 * 0.8); g.stroke();
      }
    }

    // Cinta de luz detrás del balón. p = puntos [x, y, ancho], del más nuevo al más viejo.
    function cinta(p, fuego) {
      if (p.length < 2) return;
      const C = fuego ? ["#C8202F", "#FF8A1F", "#FFE27A"] : ["#1F8FE8", "#7FDCFF", "#FFFFFF"], G = [1, 0.7, 0.36];
      g.lineCap = "round"; g.lineJoin = "round";
      for (let n = 0; n < 3; n++) {
        g.strokeStyle = C[n];
        for (let i = 1; i < p.length; i++) {
          const f = 1 - i / p.length; if (n === 2 && f < 0.12) continue;
          g.lineWidth = Math.max(1.5, p[i][2] * G[n] * (0.12 + 0.88 * f)); g.beginPath(); g.moveTo(p[i - 1][0], p[i - 1][1]); g.lineTo(p[i][0], p[i][1]); g.stroke();
        }
      }
    }
    // Panel de luz inclinado detrás de la canasta y esquirlas que saltan del aro. v de 0 a 1.
    function estallido(v, fuego) {
      const k = Math.min(1, v / 0.16), a = v < 0.3 ? 0.82 : 0.82 * (1 - (v - 0.3) / 0.7), w = mez(120, 205, 1 - (1 - k) * (1 - k)), y0 = 520, y1 = 742, i = 26;
      const pan = function (m, col, al) { g.globalAlpha = al; g.fillStyle = col; g.beginPath(); g.moveTo(M.centro - w - m, y0 + i - m); g.lineTo(M.centro + w + m, y0 - i - m); g.lineTo(M.centro + w + m, y1 - i + m); g.lineTo(M.centro - w - m, y1 + i + m); g.fill(); };
      pan(14, fuego ? "#C8202F" : "#0F5FC0", a * 0.7); pan(0, fuego ? "#FF7A1A" : "#28C8F5", a);
      const r = 60 + 130 * k, luz = g.createRadialGradient(M.centro, M.aro.y, 6, M.centro, M.aro.y, r);
      luz.addColorStop(0, "rgba(255,255,255," + a + ")"); luz.addColorStop(0.35, fuego ? "rgba(255,226,122," + a * 0.8 + ")" : "rgba(170,244,255," + a * 0.8 + ")"); luz.addColorStop(1, "rgba(255,255,255,0)");
      g.globalAlpha = 1; g.fillStyle = luz; g.fillRect(M.centro - r, M.aro.y - r, r * 2, r * 2);
    }
    function esquirlas(v, fuego) {
      const C = fuego ? ["#FFE27A", "#FF8A1F", "#FFFFFF"] : ["#FFFFFF", "#7FDCFF", "#FFB02E"];
      g.lineCap = "round";
      for (let i = 0; i < 18; i++) {
        const a = -Math.PI * (0.12 + 0.76 * ((i * 0.618) % 1)), r = 40 + (190 + (i * 53) % 150) * (1 - (1 - v) * (1 - v)), x = M.centro + Math.cos(a) * r, y = M.aro.y + Math.sin(a) * r + 170 * v * v, l = 62 * (1 - v) + 6;
        g.strokeStyle = C[i % 3]; g.lineWidth = 11 * (1 - v) + 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(a) * l, y - Math.sin(a) * l); g.stroke();
      }
      g.lineWidth = 9 * (1 - v) + 1; g.strokeStyle = C[0]; g.globalAlpha = 1 - v; g.beginPath(); g.ellipse(M.centro, M.aro.y, 45 + 130 * v, 14 + 38 * v, 0, 0, 7); g.stroke(); g.globalAlpha = 1;
    }

    // --- vuelo: siempre por la vertical del centro. Sube frenando y baja acelerando (gravedad) ---
    function vuelo(K, sale, d0, u) {
      const a = Math.sqrt(sale - K.cima), b = Math.sqrt(M.aro.y - K.cima), v = -a + (a + b) * u;
      return { y: K.cima + v * v, d: 1 / mez(1 / d0, 1 / M.balonAro, u), baja: v > 0 };
    }

    // --- un fotograma de la espera ---
    // Un bote: la mano empuja el balón hacia abajo (0 a E), el balón cae, toca el suelo (S) y sube hasta la mano, que lo espera arriba.
    // Alguien botando de espaldas en el segundo t. Devuelve dónde está el balón. Con «soloMide» no dibuja nada.
    function botando(p, x, suelos, alto, t, parada, soloMide) {
      const P = 0.62, E = 0.22, S = 0.48, q = parada ? 0.1 : (t / P) % 1, d = alto * 0.14;
      const ALTO = -0.72, BAJO = 0.5, w = lim(q / E, 0, 1), v = suave((q - E) / (1 - E));
      const a = q < E ? mez(ALTO, BAJO, Math.pow(w, 1.5)) : mez(BAJO, ALTO, v);
      const pies = suelos + (parada ? 0 : Math.sin(w * Math.PI) * 4);
      const palma = mano(p, x, pies, alto, a, false), sale = mano(p, x, suelos, alto, BAJO, false), llega = mano(p, x, suelos, alto, ALTO, false);
      const suelo = suelos - alto * 0.02 - d / 2, r = d * 0.5;
      let bx = palma[0], by = palma[1] + r;
      if (q >= E && q < S) { const k = (q - E) / (S - E); bx = mez(sale[0], llega[0], k * 0.4); by = mez(sale[1] + r, suelo, 0.45 * k + 0.55 * k * k); }
      else if (q >= S) { const k = (q - S) / (1 - S); bx = mez(sale[0], llega[0], 0.4 + 0.6 * k); by = mez(suelo, llega[1] + r, 1 - (1 - k) * (1 - k)); }
      if (soloMide) return [bx, by];
      sombra(x, suelos - 4, alto * 0.27, 0.32); sombra(bx, suelos - alto * 0.018, alto / 560 * mez(24, 40, lim((by - llega[1]) / (suelo - llega[1]), 0, 1)), 0.3);
      figura(p, "bota", x, pies, alto); balon(bx, by, d, -t * 9); mano(p, x, pies, alto, a, true);
      return [bx, by];
    }
    function pintaEspera(t, parada) {
      mide();
      const K = M.triple;
      if (ancha) camara(1.5, 870, 0, 0);               // hueco bajo y ancho (la cancha encima de la pregunta): más cerca
      else camara(K.cam0[0], Math.max(K.cam0[1], K.pies + 96 - cv.height / 2 / Math.max(cv.height / M.alto * K.cam0[0], cv.width / M.ancho)), 0, 0);
      fondo(0, t); canasta(0); red(0, -1, 0, t); frenteAro(0);
      botando(yo, M.centro - K.alto * 0.075, K.pies, K.alto, t, parada);
      nombre.textContent = yo && yo.nombre ? String(yo.nombre) : "";
    }

    // --- un fotograma de «triple» o «tiro» ---
    function pintaTiro(j, t, fijo) {
      mide();
      const T = TIPOS[j.tipo], K = M[j.tipo], quien = j.yo || yo, e = K.alto / 723, d0 = K.alto * 0.145;
      const u = (t - T.suelta) / (T.aro - T.suelta), tras = t - T.aro, dentro = tras >= 0;
      const xT = M.centro - (F.suelta.mano[0] - F.suelta.eje) * e;            // el cuerpo se aparta: la mano que tira queda en el centro
      const xP = M.centro - (F.prepara.mano[0] - F.prepara.eje) * e;
      const vs = (t - T.salto) / (T.cae - T.salto), hs = K.alto * 0.13;
      let alza = vs > 0 && vs < 1 ? 4 * hs * vs * (1 - vs) : 0;
      // cámara
      const ck = suave(u), golpe = dentro && !fijo ? Math.exp(-tras * 11) : 0, tiembla = j.tipo === "triple" ? 3 : 1.5;
      camara(mez(K.cam0[0], K.cam1[0], ck) * (1 + 0.035 * golpe), mez(K.cam0[1], K.cam1[1], ck), 0, golpe > 0.12 ? Math.round(tiembla * golpe * (Math.floor(t * 30) % 2 ? 1 : -1)) : 0);
      // pista
      const fiesta = dentro && !fijo ? Math.min(1, tras * 9) : 0;
      fondo(fiesta, t); if (fiesta) flashes(t);
      const cede = dentro && !fijo ? 5 * Math.exp(-tras * 9) * Math.cos(tras * 40) : 0;
      const ef = !fijo && !!(op.efectos && op.efectos());
      if (ef && dentro && tras < 0.42) estallido(tras / 0.42, j.fuego);
      canasta(cede);
      // balón
      const vsS = (T.suelta - T.salto) / (T.cae - T.salto), sale = K.pies - 4 * hs * vsS * (1 - vsS) - (980 - F.suelta.mano[1]) * e - d0 * 0.42;
      let b = null, lejos = false, bulto = -1, vaiven = 0;
      if (!fijo && t >= T.suelta && !dentro) { b = vuelo(K, sale, d0, u); b.x = M.centro + (j.desvio || 0) * u; lejos = b.baja; }
      else if (dentro && !fijo) {                     // red, caída y bote en el suelo
        const yRed = M.aro.y + tras * 330, baja = M.aro.y + M.aro.redAlto, tr = M.aro.redAlto / 330;
        let y = yRed; if (tras > tr) { const w = tras - tr; y = baja + 260 * w + 1500 * w * w; }
        const suelo = 962 - M.balonAro / 2;
        if (y > suelo) { const ts = tr + (-260 + Math.sqrt(67600 + 6000 * (suelo - baja))) / 3000, w = tras - ts; y = suelo - Math.max(0, 620 * w - 1500 * w * w); }
        b = { y: y, d: M.balonAro, baja: true }; lejos = true;
        bulto = tras < tr ? tras / tr : -1; vaiven = tras > tr * 0.7 ? Math.exp(-(tras - tr * 0.7) * 6) : 0;
        if (ef) { const q = donde(t); b.x = q[0]; b.y = q[1]; bulto = tras < 0.09 ? tras / 0.09 : -1; vaiven = tras > 0.05 ? Math.exp(-(tras - 0.05) * 6) : 0; }
      }
      function donde(s) {                             // con efectos: el balón sale más rápido de la red y, tras botar, se va a un lado
        const w = s - T.aro;
        if (w < 0) { const q = lim((s - T.suelta) / (T.aro - T.suelta), 0, 1), v = vuelo(K, sale, d0, q); return [M.centro + (j.desvio || 0) * q, v.y, v.d]; }
        if (w < 0.09) return [M.centro, M.aro.y + w / 0.09 * M.aro.redAlto, M.balonAro];
        const z = w - 0.09, y0 = M.aro.y + M.aro.redAlto, suelo = 962 - M.balonAro / 2, tb = (-600 + Math.sqrt(360000 + 6400 * 2 * (suelo - y0))) / 6400;
        if (z < tb) return [M.centro, y0 + 600 * z + 3200 * z * z, M.balonAro];
        const q = z - tb; return [M.centro + 260 * q, suelo - Math.max(0, 1150 * q - 3200 * q * q), M.balonAro];
      }
      const estela = function () {
        const n = j.fuego ? 26 : 9, salta = j.fuego ? 0.011 : 0.026;
        for (let i = n; i > 0; i--) {
          const v = vuelo(K, sale, d0, u - i * salta); if (u - i * salta < 0) continue;
          const f = 1 - i / (n + 1);
          if (j.fuego) {                              // llama: roja en la punta, amarilla junto al balón
            const r = v.d * (0.08 + 0.46 * f) * (0.86 + 0.14 * Math.sin(t * 70 + i * 1.7)), z = Math.sin(t * 38 + i * 0.75) * v.d * 0.13 * (1 - f);
            g.globalAlpha = 0.75; g.fillStyle = f < 0.38 ? "#C8202F" : f < 0.72 ? "#FF7A1A" : "#FFD23F";
            g.beginPath(); g.arc(M.centro + (j.desvio || 0) * (u - i * salta) + z, v.y, r, 0, 7); g.fill();
          } else { g.globalAlpha = 0.09 + 0.2 * f * f; g.fillStyle = "#FFC46B"; g.beginPath(); g.arc(M.centro + (j.desvio || 0) * (u - i * salta), v.y, v.d * 0.42 * f + 2, 0, 7); g.fill(); }
        }
        g.globalAlpha = 1;
      };
      const pintaBalon = function () {
        if (!b) return;
        if (ef) { const p = []; for (let s = t; s > Math.max(T.suelta, t - (dentro ? 0.26 : 0.17)); s -= 0.012) { const q = donde(s); q[2] *= 0.86; p.push(q); } cinta(p, j.fuego); }
        else if (!dentro) estela();
        if (j.fuego && !dentro) { g.globalAlpha = 0.35; g.fillStyle = "#FF7A1A"; g.beginPath(); g.arc(b.x || M.centro, b.y, b.d * 0.72, 0, 7); g.fill(); g.globalAlpha = 1; }
        if (dentro && tras > 0.17) sombra(M.centro, 962, 20, 0.3);
        balon(b.x || M.centro, b.y, b.d, -t * 20);
      };
      if (lejos) pintaBalon();
      red(cede, bulto, vaiven, t); frenteAro(cede);
      if (ef) { if (dentro && tras < 0.42) esquirlas(tras / 0.42, j.fuego); }
      else if (dentro && !fijo && tras < 0.3) rayos(tras / 0.3);
      // jugador
      let pose = "suelta", x = xT;
      if (fijo) pose = T.festeja ? "celebra" : "quieta";
      else if (t < T.suelta) { pose = "prepara"; x = mez(xP, xT, suave(t / T.suelta) * 0.5); }
      else if (vs >= 1) pose = "quieta";
      let pies = K.pies - alza;
      if (pose === "prepara" && t < T.salto) pies += Math.sin(t / T.salto * Math.PI) * K.alto * 0.012;
      if (pose === "quieta" && !fijo) pies += Math.max(0, 1 - (t - T.cae) * 14) * K.alto * 0.014;
      if (T.festeja && tras > 0.06 && !fijo) {        // se vuelve hacia nosotros y salta con el puño en alto
        const w = (tras - 0.06) / 0.32; pose = "celebra"; alza = w < 1 ? 4 * K.alto * 0.1 * w * (1 - w) : 0; pies = K.pies - alza;
      }
      if (j.fuego && !fijo) { const lz = g.createRadialGradient(x, K.pies - K.alto * 0.5, 10, x, K.pies - K.alto * 0.5, K.alto * 0.62); lz.addColorStop(0, "rgba(255,130,20,.5)"); lz.addColorStop(1, "rgba(255,130,20,0)"); g.fillStyle = lz; g.fillRect(x - K.alto, K.pies - K.alto * 1.2, K.alto * 2, K.alto * 1.4); }
      sombra(x, K.pies - 4, K.alto * 0.17 * (1 - alza / K.alto * 1.6), 0.34);
      const mano = figura(quien, pose, x, pies, K.alto);
      if (!fijo && t < T.suelta) { if (!j.sinBalon) balon(mano[0], mano[1] - d0 * 0.12, d0, 0); }
      else if (!lejos) pintaBalon();
      if (j.encima) j.encima();
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (golpe > 0.62) { g.fillStyle = "rgba(255,255,255," + (golpe - 0.6) * 0.4 + ")"; g.fillRect(0, 0, cv.width, cv.height); }
      if (j.mudo) return;
      nombre.textContent = quien && quien.nombre ? String(quien.nombre) : "";
      letras(j, T, fijo ? 1 : tras);
    }
    function letras(j, T, tras) {
      const pon = function (c, s, v, giro) {
        if (v <= 0) { c.caja.style.opacity = 0; return; }
        c.pon(s); c.caja.style.opacity = 1;
        c.caja.style.transform = "rotate(" + giro + "deg) scale(" + Math.min(1, 9 / s.length) * (1 + (s.length > 7 ? 0.12 : 0.32) * Math.pow(1 - Math.min(1, v / 0.13), 2)) + ")";
      };
      const n = j.pts != null ? j.pts : T.pts;
      pon(rotulo, txt(T.texto, T.alt), tras, -5); pon(puntos, "+" + n, n ? tras - 0.1 : 0, -5);   // sin puntos (fallo) no sale el «+»
    }
    // ====== PIEZAS DE LAS DEMÁS JUGADAS ======
    function tramo(t, a, b) {
      return suave((t - a) / (b - a));
    }
    function auraFuego(j, x, pies, alto, fijo) {
      if (!j.fuego || fijo) return;
      const lz = g.createRadialGradient(x, pies - alto * 0.5, 10, x, pies - alto * 0.5, alto * 0.62);
      lz.addColorStop(0, "rgba(255,130,20,.5)");
      lz.addColorStop(1, "rgba(255,130,20,0)");
      g.fillStyle = lz;
      g.fillRect(x - alto, pies - alto * 1.2, alto * 2, alto * 1.4);
    }
    function reboteSuelo(dt, suelo, velocidad, gravedad, rebote) {
      let resto = Math.max(0, dt),
        v = velocidad;
      for (let i = 0; i < 6; i++) {
        const duracion = (2 * v) / gravedad;
        if (resto <= duracion) return suelo - v * resto + 0.5 * gravedad * resto * resto;
        resto -= duracion;
        v *= rebote;
        if (v < 20) return suelo;
      }
      return suelo;
    }
    function caeYBota(t, inicio, y0, suelo, v0, gravedad, rebote) {
      if (t <= inicio) return y0;
      const delta = Math.max(0, suelo - y0);
      if (!delta) return reboteSuelo(t - inicio, suelo, Math.max(1, v0), gravedad, rebote);
      const hit = (-v0 + Math.sqrt(v0 * v0 + 2 * gravedad * delta)) / gravedad;
      const dt = t - inicio;
      if (dt < hit) return y0 + v0 * dt + 0.5 * gravedad * dt * dt;
      const velocidad = (v0 + gravedad * hit) * rebote;
      return reboteSuelo(dt - hit, suelo, velocidad, gravedad, rebote);
    }
    const conEfectos = function (fijo) { return !fijo && !!(op.efectos && op.efectos()); };
    // Balón con su estela: la estela sigue el camino que el balón ha hecho de verdad en los últimos 0,2 segundos.
    const rastro = [];
    function bola(j, t, x, y, d, giro, fijo) {
      if (!fijo) {
        if (rastro.length && t < rastro[0][3]) rastro.length = 0;
        if (!rastro.length || t > rastro[0][3]) rastro.unshift([x, y, d * 0.86, t]);
        while (rastro.length && t - rastro[rastro.length - 1][3] > 0.2) rastro.pop();
        if (conEfectos(fijo)) cinta(rastro, j.fuego);
        else for (let i = rastro.length - 1; i > 0; i--) {
          const f = 1 - i / rastro.length, p = rastro[i];
          g.globalAlpha = j.fuego ? 0.6 : 0.08 + 0.2 * f * f; g.fillStyle = !j.fuego ? "#FFC46B" : f < 0.4 ? "#C8202F" : f < 0.75 ? "#FF7A1A" : "#FFD23F";
          g.beginPath(); g.arc(p[0], p[1], p[2] * (0.1 + 0.42 * f), 0, 7); g.fill();
        }
        g.globalAlpha = 1;
      }
      balon(x, y, d, giro);
    }
    // Efectos al entrar: «antes» va detrás de la canasta y «despues», delante. v = segundos desde que entró.
    function antes(j, v, fijo) { if (conEfectos(fijo) && v >= 0 && v < 0.42) estallido(v / 0.42, j.fuego); }
    function despues(j, v, fijo) {
      if (fijo || v < 0) return;
      if (conEfectos(fijo)) { if (v < 0.42) esquirlas(v / 0.42, j.fuego); } else if (v < 0.3) rayos(v / 0.3);
    }
    function firma(quien) { nombre.textContent = quien && quien.nombre ? String(quien.nombre) : ""; }

    function pintaBandeja(j, t, fijo) {
      mide();
      const T = TIPOS.bandeja,
        quien = j.yo || yo,
        tiempo = fijo ? T.dura : lim(t, 0, T.dura),
        suelo = 962 - M.balonAro / 2;
      const z = mez(1.6, 2, tramo(Math.min(tiempo, 0.5), 0, 0.5));
      camara(z, 760, 0, 0);
      const fiesta = tiempo >= 0.74 && !fijo ? Math.min(1, (tiempo - 0.74) * 7) : 0;
      fondo(fiesta, tiempo);
      if (fiesta) flashes(tiempo);
      antes(j, tiempo - 0.74, fijo);
      canasta(0);
      let pose,
        x,
        pies,
        alto,
        mano,
        enMano = tiempo < 0.5,
        bolaX = M.centro,
        bolaY = 0,
        diametro = M.balonAro;
      if (tiempo < 0.14) {
        const u = tramo(tiempo, 0, 0.14);
        pose = "bota";
        x = mez(440, 456, u);
        pies = mez(1110, 1100, u);
        alto = 300;
        mano = figura(quien, pose, x, pies, alto);
      } else if (tiempo < 0.24) {
        const u = tramo(tiempo, 0.14, 0.24);
        pose = "prepara";
        x = mez(456, 500, u);
        pies = mez(1100, 1088, u);
        alto = 300;
        mano = figura(quien, pose, x, pies, alto);
      } else if (tiempo < 0.5) {
        const u = tramo(tiempo, 0.24, 0.5);
        pose = "bandeja";
        alto = mez(300, 260, u);
        const mx = mez(516, 536, u),
          my = mez(739, 660, u),
          p = porMano("bandeja", mx, my, alto);
        x = p[0];
        pies = p[1];
        mano = figura(quien, pose, x, pies, alto);
      } else if (tiempo < 0.82) {
        const u = tramo(tiempo, 0.5, 0.82);
        pose = "suelta";
        alto = 260;
        const p = porMano("suelta", mez(536, 470, u), 660 + 14 * u * u, alto);
        x = p[0];
        pies = p[1];
        mano = figura(quien, pose, x, pies, alto);
      } else {
        pose = "quieta";
        alto = 260;
        x = 470;
        pies = 965;
        mano = figura(quien, pose, x, pies, alto);
      }
      if (enMano) {
        bolaX = mano[0];
        bolaY = mano[1];
        diametro = 300 * 0.145;
      } else if (tiempo < 0.6) {
        const u = tramo(tiempo, 0.5, 0.6);
        bolaX = mez(536, 532, suave(u));
        bolaY = mez(660, 615, suave(u));
      } else if (tiempo < 0.74) {
        const u = tramo(tiempo, 0.6, 0.74);
        bolaX = mez(532, 512, suave(u));
        bolaY = mez(615, M.aro.y - 2, suave(u));
      } else if (tiempo < 0.9) {
        bolaX = 512;
        bolaY = mez(M.aro.y - 2, M.aro.y + M.aro.redAlto, suave(tramo(tiempo, 0.74, 0.9)));
      } else {
        bolaX = 512;
        bolaY = caeYBota(tiempo, 0.9, M.aro.y + M.aro.redAlto, suelo, 0, 7000, 0.48);
      }
      const dentro = tiempo >= 0.74,
        bulto = dentro && tiempo < 0.9 ? tramo(bolaY, M.aro.y, M.aro.y + M.aro.redAlto) : -1;
      const vaiven = dentro && tiempo >= 0.83 && !fijo ? Math.exp(-(tiempo - 0.83) * 6) : 0;
      if (!enMano) {
        bola(j, tiempo, bolaX, bolaY, diametro, -tiempo * 20, fijo);
      }
      red(0, bulto, vaiven, tiempo);
      frenteAro(0);
      despues(j, tiempo - 0.74, fijo);
      const sueloX = tiempo < 0.82 ? mez(x, 470, tramo(tiempo, 0.5, 0.82)) : 470;
      const sueloY = mez(1110, 962, tramo(tiempo, 0, 0.82));
      const alturaSalto = lim((sueloY - pies) / 150, 0, 1);
      sombra(sueloX, sueloY, mez(56, 36, alturaSalto), 0.32);
      auraFuego(j, x, pies, alto, fijo);
      figura(quien, pose, x, pies, alto);
      if (enMano) (tiempo < 0.25 ? balon(bolaX, bolaY, diametro, -tiempo * 8) : bola(j, tiempo, bolaX, bolaY, diametro, -tiempo * 8, fijo));
      g.setTransform(1, 0, 0, 1, 0, 0);
      nombre.textContent = quien && quien.nombre ? String(quien.nombre) : "";
      letras(j, T, fijo ? 1 : tiempo - 0.74);
    }

    function pintaRemate(j, t, fijo) {
      const pase = j.tipo === "alley";
      mide();
      const tipo = pase ? "alley" : "mate",
        T = TIPOS[tipo],
        quien = j.yo || yo,
        tiempo = fijo ? T.dura : Math.max(0, t);
      const salto = 0.54,
        corte = 0.62,
        pasado = Math.max(0, tiempo - corte);
      const dy = tiempo < corte ? 0 : fijo ? 8 : 8 * suave(pasado / 0.25) + 2.4 * Math.sin(pasado * 52) * Math.exp(-pasado * 10);
      const ty = !fijo && pasado < 0.25 ? Math.sin(tiempo * 90) * 3 * (1 - pasado / 0.25) : 0;
      const zoom = mez(1.6, 2, suave(Math.min(tiempo, salto) / salto));
      camara(zoom, 760, 0, ty);
      const fiesta = tiempo >= corte && !fijo ? Math.min(1, pasado * 7) : 0;
      fondo(fiesta, tiempo);
      if (fiesta) flashes(tiempo);
      antes(j, tiempo - salto, fijo);
      canasta(dy);
      let pose = "bota",
        x = 440,
        pies = 1120,
        alto = 310,
        mano = null,
        anguloColgada = 0,
        enMano = !pase || tiempo >= 0.4;
      if (pase && tiempo < 0.4) {
        const u = tramo(tiempo, 0, 0.4),
          e = mez(310, 260, u);
        const mx = mez(440, 512, suave(u)),
          my = mez(900, 620, suave(u));
        const p = porMano("puno", mx, my, e);
        pose = "puno";
        alto = e;
        x = p[0];
        pies = p[1];
        const by = 900 - 280 * u - 80 * 4 * u * (1 - u),
          bx = 300 + 212 * u;
        if (!fijo) {
          bola(j, tiempo, bx, by, 44, -tiempo * 18, false);
        }
        mano = figura(quien, pose, x, pies, alto);
      } else if (!pase && tiempo < 0.14) {
        const u = tramo(tiempo, 0, 0.14);
        pose = "bota";
        x = mez(440, 470, u);
        pies = mez(1120, 1120, u);
        alto = 310;
        mano = figura(quien, pose, x, pies, alto);
      } else if (!pase && tiempo < 0.24) {
        const u = tramo(tiempo, 0.14, 0.24);
        pose = "prepara";
        x = mez(470, 500, u);
        pies = mez(1120, 1100, u);
        alto = mez(310, 300, u);
        mano = figura(quien, pose, x, pies, alto);
      } else if (tiempo < salto) {
        pose = "puno";
        const u = tramo(tiempo, pase ? 0.4 : 0.24, salto);
        alto = pase ? 260 : mez(300, 260, u);
        if (pase) {
          const p = porMano("puno", 512, 620 + 8 * u, alto);
          x = p[0];
          pies = p[1];
        } else {
          x = mez(500, 490, u);
          pies = mez(1100, 870, suave(u));
        }
        mano = figura(quien, pose, x, pies, alto);
      } else if (tiempo < corte) {
        pose = "puno";
        alto = 260;
        const p = porMano("puno", 512, 628, alto);
        x = p[0];
        pies = p[1];
        mano = figura(quien, pose, x, pies, alto);
      } else {
        pose = "colgada";
        alto = 260;
        const p = porMano("colgada", 505, 682 + dy, alto);
        x = p[0];
        pies = p[1];
        anguloColgada = fijo ? 0 : 0.192 * Math.cos(pasado * 8) * Math.exp(-pasado * 2.8);
      }
      let bolaX = 512,
        bolaY = 0,
        diametro = 44,
        bulto = -1,
        vaiven = 0;
      if (pase && tiempo < 0.4) {
      } else if (tiempo < corte) {
        bolaX = mano[0];
        bolaY = mano[1];
        diametro = 48;
      } else if (tiempo < 0.82) {
        bolaY = mez(M.aro.y - 40, M.aro.y + M.aro.redAlto, suave(tramo(tiempo, corte, 0.82)));
        bulto = tramo(bolaY, M.aro.y, M.aro.y + M.aro.redAlto);
        vaiven = fijo ? 0 : tramo(tiempo, corte, 0.82) * 0.8;
      } else {
        bolaY = caeYBota(tiempo, 0.82, M.aro.y + M.aro.redAlto, 962 - 22, 0, 7000, 0.48);
      }
      if (tiempo >= corte) {
        bola(j, tiempo, bolaX, bolaY, diametro, -tiempo * 24, fijo);
      }
      red(dy, bulto, vaiven, tiempo);
      frenteAro(dy);
      despues(j, tiempo - salto, fijo);
      if (tiempo < corte) {
        const piso = pase ? mez(1188, 962, tramo(tiempo, 0, 0.4)) : mez(1120, 962, tramo(tiempo, 0.24, 0.54));
        const altura = lim((piso - pies) / 260, 0, 1);
        sombra(x, piso, mez(56, 36, altura), 0.32);
        auraFuego(j, x, pies, alto, fijo);
        figura(quien, pose, x, pies, alto);
        if (enMano && mano) {
          if (!pase && tiempo < 0.25) balon(mano[0], mano[1], 48, -tiempo * 10);
          else bola(j, tiempo, mano[0], mano[1], 48, -tiempo * 10, fijo);
        }
      } else {
        sombra(x, 962, 40, 0.32);
        auraFuego(j, x, pies, alto, fijo);
        g.save();
        g.translate(505, 682 + dy);
        g.rotate(anguloColgada);
        g.translate(-505, -(682 + dy));
        mano = figura(quien, pose, x, pies, alto);
        g.restore();
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (!fijo && tiempo >= salto && tiempo < corte) {
        const u = (tiempo - salto) / (corte - salto),
          a = 0.2 * Math.sin(Math.PI * u);
        g.fillStyle = "rgba(255,255,255," + a + ")";
        g.fillRect(0, 0, cv.width, cv.height);
      }
      nombre.textContent = quien && quien.nombre ? String(quien.nombre) : "";
      letras(j, T, fijo ? 1 : tiempo - corte);
    }

    // --- tiro libre: no salta. Solo flexiona, estira los brazos y mira ---
    function pintaLibre(j, t, fijo) {
      mide();
      const T = TIPOS.libre, K = M.libre, quien = j.yo || yo, e = K.alto / 723, d0 = K.alto * 0.145, SUELTA = 0.3, ENTRA = 0.85, tras = t - ENTRA;
      const u = lim((t - SUELTA) / (ENTRA - SUELTA), 0, 1), ck = suave(u);
      camara(mez(K.cam0[0], K.cam1[0], ck), mez(K.cam0[1], K.cam1[1], ck), 0, 0);
      const fiesta = !fijo && tras >= 0 ? Math.min(1, tras * 7) : 0;
      fondo(fiesta, t); if (fiesta) flashes(t);
      if (!fijo && tras < 0) { g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(vista[0] - 20, 0, vista[1] - vista[0] + 40, 905); }
      antes(j, tras, fijo); canasta(0);
      const xT = M.centro - (F.libre.mano[0] - F.libre.eje) * e, xP = M.centro - (F.prepara.mano[0] - F.prepara.eje) * e;
      const sale = K.pies - (F.libre.pies - F.libre.mano[1]) * e - d0 * 0.42, baja = M.aro.y + M.aro.redAlto;
      let bulto = -1, vaiven = 0;
      if (!fijo && t >= SUELTA) {
        if (tras < 0) { const b = vuelo(K, sale, d0, u); if (b.baja) bola(j, t, M.centro, b.y, b.d, -t * 20, false); }
        else {
          const y = tras < 0.12 ? mez(M.aro.y, baja, tras / 0.12) : caeYBota(t, ENTRA + 0.12, baja, 962 - M.balonAro / 2, 300, 6000, 0.5);
          bola(j, t, M.centro, y, M.balonAro, -t * 20, false); bulto = tras < 0.12 ? tras / 0.12 : -1; vaiven = tras > 0.06 ? Math.exp(-(tras - 0.06) * 6) : 0;
        }
      }
      red(0, bulto, vaiven, t); frenteAro(0); despues(j, tras, fijo);
      const pose = fijo || t >= 0.95 ? "quieta" : t < SUELTA ? "prepara" : "libre", x = pose === "prepara" ? mez(xP, xT, suave(t / SUELTA) * 0.5) : xT;
      const pies = K.pies + (pose === "prepara" ? 9 * Math.sin(Math.PI * t / SUELTA) : 0);
      sombra(x, K.pies - 4, K.alto * 0.24, 0.32); auraFuego(j, x, pies, K.alto, fijo);
      const m = figura(quien, pose, x, pies, K.alto);
      if (pose === "prepara") balon(m[0], m[1] - d0 * 0.12, d0, 0);
      else if (!fijo && tras < 0) { const b = vuelo(K, sale, d0, u); if (!b.baja) bola(j, t, M.centro, b.y, b.d, -t * 20, false); }
      g.setTransform(1, 0, 0, 1, 0, 0); firma(quien); letras(j, T, fijo ? 1 : tras);
    }

    // --- fallo: empieza como un triple y se tuerce. Cinco finales según «azar» ---
    // 0 se va fuera · 1 rebota en el tablero hacia la cámara · 2 da vueltas al aro · 3 se queda encajado · 4 se le escapa y le cae en la cabeza
    function finalDe(j) { const a = Number(j.azar); return lim(Math.floor((isFinite(a) ? a : 0) * 5), 0, 4); }
    function pasaPor(y) {                             // segundo en que el tiro, ya bajando, pasa por la altura «y»
      const K = M.triple, T = TIPOS.triple, a = Math.sqrt(saleTriple() - K.cima), b = Math.sqrt(M.aro.y - K.cima);
      return T.suelta + (a + Math.sqrt(y - K.cima)) / (a + b) * (T.aro - T.suelta);
    }
    function saleTriple() {
      const K = M.triple, T = TIPOS.triple, vs = (T.suelta - T.salto) / (T.cae - T.salto);
      return K.pies - 4 * K.alto * 0.13 * vs * (1 - vs) - (980 - F.suelta.mano[1]) * K.alto / 723 - K.alto * 0.145 * 0.42;
    }
    const CABEZA = 1.0;
    function cuandoFalla(j) { return [pasaPor(700), pasaPor(600), pasaPor(652) + 1.15, pasaPor(645), CABEZA][finalDe(j)]; }
    function pintaFallo(j, t, fijo) {
      const T = TIPOS.fallo, B = TIPOS.triple, v = finalDe(j), falla = cuandoFalla(j), corte = v === 4 ? 0.3 : v === 0 ? pasaPor(600) : [0, pasaPor(600), pasaPor(652), pasaPor(645)][v];
      const quien = j.yo || yo, K = M.triple, e = K.alto / 723, d0 = K.alto * 0.145, sale = saleTriple(), piso = 962 - M.balonAro / 2;
      if (!fijo && t < corte) { pintaTiro({ tipo: "triple", yo: quien, fuego: j.fuego, desvio: v === 0 ? 150 : 0 }, t, false); cuenta.caja.style.opacity = 0; return; }
      mide();
      const w = t - corte, choca = v === 1 && !fijo ? Math.exp(-w * 8) : 0;
      const ck = v === 4 ? 0 : 1, dy = choca * 7 * Math.cos(w * 55);
      camara(mez(K.cam0[0], K.cam1[0], ck), mez(K.cam0[1], K.cam1[1], ck), 0, choca > 0.1 ? Math.round(4 * choca * (Math.floor(t * 30) % 2 ? 1 : -1)) : 0);
      fondo(0, t); canasta(dy);
      let x = M.centro, y = 0, d = M.balonAro, donde = "detras", giro = -t * 16;
      if (v === 0) {                                  // sigue su camino por fuera, bota y se va
        const u = (t - B.suelta) / (B.aro - B.suelta), ts = pasaPor(piso);
        x = M.centro + 150 * u; y = t < ts ? vuelo(K, sale, d0, u).y : reboteSuelo(t - ts, piso, 1500, 7000, 0.55);
      } else if (v === 1) {                           // se acerca a la cámara: crece como 1 / distancia
        const s = 1 / Math.max(0.05, 1 - 1.55 * w);
        d = M.balonAro * s; x = M.centro + 95 * w * s; y = 640 + (-40 - 160 * w + 700 * w * w) * s; donde = w > 0.62 ? "" : s > 1.7 ? "encima" : "delante"; giro = t * 16;
      } else if (v === 2) {                           // vuelta y cuarto por el borde, duda y se sale
        const q = lim(w / 0.95, 0, 1), a = -Math.PI / 2 + 2.5 * Math.PI * (2 * q - q * q) + (w > 0.95 ? 0.16 * Math.sin((w - 0.95) * 31) : 0), z = w - 1.15;
        if (z < 0) { x = M.centro + 44 * Math.cos(a); y = M.aro.y - 13 + 13 * Math.sin(a); donde = Math.sin(a) > 0 ? "delante" : "detras"; }
        else { x = M.centro + 44 + 190 * z; y = caeYBota(t, corte + 1.15, M.aro.y - 13, piso, 40, 5200, 0.55); donde = "delante"; }
      } else if (v === 3) { y = 645 + 5 * Math.sin(w * 60) * Math.exp(-w * 4); giro = -corte * 16; }
      else {                                          // sube, le cae en la cabeza y se va botando
        const vs = (corte - B.salto) / (B.cae - B.salto), y0 = K.pies - 4 * K.alto * 0.13 * vs * (1 - vs) - (980 - F.prepara.mano[1]) * e - d0 * 0.12, y1 = K.pies - K.alto - d0 * 0.42, D = CABEZA - corte, G = 2800;
        const xT = M.centro - (F.suelta.mano[0] - F.suelta.eje) * e, z = t - CABEZA; d = d0; donde = "encima";
        if (z < 0) { x = mez(M.centro - 6, xT, w / D); y = y0 + ((y1 - y0) / D - G * D / 2) * w + G * w * w / 2; }
        else { x = xT + 270 * z; y = caeYBota(t, CABEZA, y1, K.pies - d0 * 0.45, -430, G, 0.6); giro = t * 16; }
      }
      if (fijo) donde = v === 3 ? "detras" : "";
      if (donde === "detras") bola(j, t, x, y, d, giro, fijo);
      red(dy, -1, v === 2 && !fijo ? 0.25 : choca * 0.6, t); frenteAro(dy);
      if (choca > 0.05) { g.globalAlpha = choca; g.strokeStyle = "#FFFFFF"; g.lineWidth = 9; g.strokeRect(398, 560 + dy, 227, 127); g.globalAlpha = 1; }
      if (donde === "delante") bola(j, t, x, y, d, giro, fijo);
      // jugador: igual que en el triple
      const xT = M.centro - (F.suelta.mano[0] - F.suelta.eje) * e, vs = (t - B.salto) / (B.cae - B.salto), aire = !fijo && vs < 1, alza = aire ? 4 * K.alto * 0.13 * vs * (1 - vs) : 0, golpe = v === 4 && t > CABEZA && !fijo ? Math.exp(-(t - CABEZA) * 9) * 16 : 0;
      sombra(xT, K.pies - 4, K.alto * 0.17 * (1 - alza / K.alto * 1.6), 0.34);
      const pena = fijo || t > falla + (v === 4 ? 0.1 : 0.3);   // manos a la nuca
      figura(quien, aire ? "suelta" : pena ? "lamenta" : "quieta", xT, K.pies - alza + golpe, K.alto);
      if (v === 4 && !fijo && t > CABEZA && t < 2.6) for (let i = 0; i < 4; i++) {   // estrellitas
        const a = t * 6 + i * Math.PI / 2, sx = xT + Math.cos(a) * 66, sy = K.pies - K.alto - 8 + Math.sin(a) * 18;
        g.fillStyle = "#0A1020"; g.fillRect(sx - 17, sy - 7, 34, 14); g.fillRect(sx - 7, sy - 17, 14, 34);
        g.fillStyle = i % 2 ? "#FFFFFF" : "#FFD23F"; g.fillRect(sx - 13, sy - 4, 26, 8); g.fillRect(sx - 4, sy - 13, 8, 26);
      }
      if (donde === "encima") { if (v === 1) balon(x, y, d, giro); else { if (t > CABEZA) sombra(x, K.pies - 6, 24, 0.28); bola(j, t, x, y, d, giro, fijo); } }
      g.setTransform(1, 0, 0, 1, 0, 0);
      firma(quien); letras(j, T, fijo ? 1 : t - falla);
      const queda = T.dura - t;                       // cuenta atrás con segundos de verdad
      if (fijo || t < falla + 0.15) cuenta.caja.style.opacity = 0;
      else {
        const cx = cv.width * (ancha ? 0.81 : 0.5), cy = ancha ? cv.height * 0.36 : cv.height * 0.2 + cv.width * 0.0675, r = ancha ? Math.min(cv.height * 0.17, cv.width * 0.054) * 1.15 : cv.width * 0.115;
        g.fillStyle = "rgba(10,16,32,.8)"; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
        g.lineWidth = Math.max(2, r * 0.16); g.strokeStyle = "#C8202F"; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lim(queda / (T.dura - falla), 0, 1)); g.stroke();
        cuenta.pon(String(Math.max(1, Math.ceil(queda)))); cuenta.caja.style.opacity = 1;
      }
    }

    // --- mate a dos manos (azar de 0,5 en adelante): recoge el balón en la cadera, lo sube y se queda colgado de espaldas ---
    function pintaMate(j, t, fijo) {
      if (!(Number(j.azar) >= 0.5)) { pintaRemate(j, t, fijo); return; }
      mide();
      const T = TIPOS.mate, quien = j.yo || yo, s = fijo ? T.dura : Math.max(0, t), GOLPE = 0.54, CAE = 0.8, w = s - GOLPE, z = Math.max(0, w);
      const dy = w < 0 ? 0 : fijo ? 8 : 8 * suave(z / 0.22) + 3 * Math.sin(z * 50) * Math.exp(-z * 9);
      camara(mez(1.6, 2, suave(Math.min(s, GOLPE) / GOLPE)), 760, 0, !fijo && w >= 0 && w < 0.28 ? Math.sin(s * 90) * 4 * (1 - w / 0.28) : 0);
      const fiesta = w >= 0 && !fijo ? Math.min(1, w * 7) : 0; fondo(fiesta, s); if (fiesta) flashes(s); antes(j, w, fijo); canasta(dy);
      const baja = M.aro.y + M.aro.redAlto; let bulto = -1, vaiven = 0;
      if (w >= 0) {
        const y = s < CAE ? mez(M.aro.y - 34, baja, Math.pow(w / (CAE - GOLPE), 1.3)) : caeYBota(s, CAE, baja, 940, 400, 7000, 0.48);
        if (y > M.aro.y - 6 && s < CAE) bulto = lim((y - M.aro.y) / M.aro.redAlto, 0, 1); vaiven = fijo ? 0 : 0.9 * Math.exp(-Math.max(0, s - CAE) * 5); bola(j, s, M.centro, y, 46, -s * 22, fijo);
      }
      red(dy, bulto, vaiven, s);
      let x, p, al, pose, giro = 0;
      if (s < 0.15) { const u = s / 0.15; pose = "bota"; x = mez(446, 474, u); p = 1118; al = 310; }
      else if (s < 0.36) { const u = (s - 0.15) / 0.21; pose = "recoge"; al = mez(306, 276, u); x = mez(482, 500, u); p = mez(1092, 928, 1 - Math.pow(1 - u, 1.5)); }
      else { const u = suave((s - 0.36) / (GOLPE - 0.36)); pose = "dosmanos"; al = mez(276, 262, u); const q = porMano("dosmanos", M.centro, mez(706, M.aro.y - 8, u) - (w < 0 ? 26 * Math.sin(Math.PI * u) : 0) + dy, al); x = q[0]; p = q[1]; if (w >= 0 && !fijo) giro = 0.13 * Math.sin(z * 8.5) * Math.exp(-z * 2.2); }
      sombra(x, mez(1112, 962, lim((s - 0.15) / 0.39, 0, 1)), mez(58, 34, lim((s - 0.15) / 0.39, 0, 1)), 0.32); auraFuego(j, x, p, al, fijo);
      let m; if (giro) { const h = [M.centro, M.aro.y - 8 + dy]; desdeMano(quien, "dosmanos", h[0], h[1], al, giro); m = h; } else m = figura(quien, pose, x, p - (pose === "bota" ? Math.abs(Math.sin(s * 21)) * 8 : 0), al);
      if (w < 0) { if (pose === "bota") balon(m[0] + 2, m[1] + 24, 47, -s * 10); else bola(j, s, m[0], m[1] - (pose === "dosmanos" ? 10 : 0), 47, -s * 10, false); }
      despues(j, w, fijo); g.setTransform(1, 0, 0, 1, 0, 0); if (!fijo) blanco(w); firma(quien); letras(j, T, fijo ? 1 : w - 0.06);
    }

    // Cronómetro del marcador, encima del tablero: dos cifras y una décima, de siete segmentos.
    function crono(seg, acabo, t) {
      const x = M.centro, y = 497, w = 196, h = 92, D = [0x77, 0x24, 0x5D, 0x6D, 0x2E, 0x6B, 0x7B, 0x25, 0x7F, 0x6F], n = Math.ceil(seg * 10 - 1e-6), apura = !acabo && seg < 1, col = acabo || apura ? "#FF3B30" : "#FFC21A";
      g.save(); g.translate(x, y); const late = apura ? 1 + 0.07 * Math.max(0, 1 - ((1 - seg) % 0.25) / 0.12) : 1; g.scale(late, late);
      g.fillStyle = "#3A4256"; g.fillRect(-w / 2 - 7, -h / 2 - 7, w + 14, h + 14); g.fillStyle = "#05070D"; g.fillRect(-w / 2, -h / 2, w, h);
      if (acabo) { g.strokeStyle = "#FF2A2A"; g.lineWidth = 7; if (Math.sin(t * 30) > -0.5) g.strokeRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6); }
      const cifra = function (v, cx) {                 // segmentos: arriba, izq. arriba, der. arriba, centro, izq. abajo, der. abajo, abajo
        const a = 38, b = 66, q = 9, L = [[0, -b / 2, 1], [-a / 2, -b / 4, 0], [a / 2, -b / 4, 0], [0, 0, 1], [-a / 2, b / 4, 0], [a / 2, b / 4, 0], [0, b / 2, 1]];
        L.forEach(function (S, i) { const on = D[v] >> i & 1, l = S[2] ? a : b / 2, r = l / 2 - 3; g.fillStyle = on ? col : "rgba(255,255,255,.06)"; g.beginPath();
          (S[2] ? [[-r, 0], [-r + q / 2, -q / 2], [r - q / 2, -q / 2], [r, 0], [r - q / 2, q / 2], [-r + q / 2, q / 2]] : [[0, -r], [q / 2, -r + q / 2], [q / 2, r - q / 2], [0, r], [-q / 2, r - q / 2], [-q / 2, -r + q / 2]]).forEach(function (p) { g.lineTo(cx + S[0] + p[0], S[1] + p[1]); }); g.fill(); });
      };
      cifra(Math.floor(n / 100) % 10, -62); cifra(Math.floor(n / 10) % 10, -6); g.fillStyle = col; g.fillRect(20, 28, 9, 9); cifra(n % 10, 60); g.restore();
    }
        // --- bocina: se apagan las luces y el balón vuela a cámara lenta ---
    function pintaBocina(j, t, fijo) {
      mide();
      const T = TIPOS.bocina, B = TIPOS.triple, K = M.triple, quien = j.yo || yo, e = K.alto / 723, d0 = K.alto * 0.145, SUELTA = 1.0, CERO = 2.4, ENTRA = 2.75, tras = t - ENTRA, dentro = tras >= 0;
      const ck = suave(t / ENTRA), golpe = dentro && !fijo ? Math.exp(-tras * 9) : 0, cede = golpe * 6 * Math.cos(tras * 40);
      camara(mez(K.cam0[0], 1.45, ck) * (1 + 0.03 * golpe), mez(K.cam0[1], 735, ck), 0, golpe > 0.12 ? Math.round(3 * golpe * (Math.floor(t * 30) % 2 ? 1 : -1)) : 0);
      const fiesta = dentro && !fijo ? Math.min(1, tras * 7) : 0, noche = dentro || fijo ? 0 : 0.66 * suave(t / 0.7), acabo = fijo || t >= CERO;
      fondo(fiesta, t); if (fiesta) flashes(t);
      if (noche) { g.fillStyle = "rgba(0,0,0," + noche + ")"; g.fillRect(vista[0] - 20, 0, vista[1] - vista[0] + 40, M.alto); }
      antes(j, tras, fijo); canasta(cede);
      if (acabo && !fijo) {                           // al llegar a cero, el tablero se enciende en rojo
        const luz = 0.7 + 0.3 * Math.sin((t - CERO) * 30);
        g.save(); g.globalAlpha = luz; g.strokeStyle = "#FF2A2A"; g.lineWidth = 9; g.shadowColor = "#FF2A2A"; g.shadowBlur = 16; g.strokeRect(398, 560 + cede, 227, 127); g.restore();
      }
      if (ancha || (!fijo && tras < 0.2)) {            // en vertical se va al encestar, para dejar sitio a los puntos
        g.save(); if (!ancha) g.globalAlpha = lim(1 - (tras - 0.04) / 0.16, 0, 1); crono(fijo ? 0 : Math.max(0, CERO - t), acabo, t); g.restore();
      }
      const u = lim((t - SUELTA) / (ENTRA - SUELTA), 0, 1), baja = M.aro.y + M.aro.redAlto;
      let b = null, bulto = -1, vaiven = 0;
      if (!fijo && t >= SUELTA) {
        if (!dentro) b = vuelo(K, saleTriple(), d0, u);
        else { b = { y: tras < 0.12 ? mez(M.aro.y, baja, tras / 0.12) : caeYBota(t, ENTRA + 0.12, baja, 962 - M.balonAro / 2, 300, 6000, 0.5), d: M.balonAro, baja: true }; bulto = tras < 0.12 ? tras / 0.12 : -1; vaiven = tras > 0.06 ? Math.exp(-(tras - 0.06) * 6) : 0; }
      }
      const lanza = function () {
        if (!dentro) { const r = b.d * 1.9, l = g.createRadialGradient(M.centro, b.y, b.d * 0.3, M.centro, b.y, r); l.addColorStop(0, "rgba(255,255,255,.6)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(M.centro - r, b.y - r, r * 2, r * 2); }
        bola(j, t, M.centro, b.y, b.d, -t * 14, fijo);
      };
      if (b && b.baja) lanza();
      red(cede, bulto, vaiven, t); frenteAro(cede); despues(j, tras, fijo);
      // jugador: el tiro va algo más lento que en el triple
      const s = t < SUELTA ? Math.max(0, t - 0.55) / (SUELTA - 0.55) * B.suelta : B.suelta + (t - SUELTA) * 0.8, vs = (s - B.salto) / (B.cae - B.salto);
      const xT = M.centro - (F.suelta.mano[0] - F.suelta.eje) * e, xP = M.centro - (F.prepara.mano[0] - F.prepara.eje) * e;
      let alza = !fijo && vs > 0 && vs < 1 ? 4 * K.alto * 0.13 * vs * (1 - vs) : 0, pose = fijo || vs >= 1 ? "quieta" : s < B.suelta ? "prepara" : "suelta", x = pose === "prepara" ? mez(xP, xT, suave(s / B.suelta) * 0.5) : xT, pies = K.pies - alza;
      const w = (tras - 0.06) / 0.34;                 // dos saltos con el puño en alto
      if (fijo) pose = "celebra"; else if (w > 0) { const q = w < 2 ? w % 1 : 0; pose = "celebra"; alza = 4 * K.alto * 0.12 * q * (1 - q); pies = K.pies - alza; }
      const BOTA = 0.5, bota = !fijo && t < BOTA;      // da un bote y sube el balón mientras corre el tiempo
      sombra(x, K.pies - 4, K.alto * 0.17 * (1 - alza / K.alto * 1.6), 0.34); auraFuego(j, x, K.pies, K.alto, fijo);
      if (bota) botando(quien, M.centro - K.alto * 0.075, K.pies, K.alto, t, false);
      else { const m = figura(quien, pose, x, pies, K.alto); if (!fijo && t < SUELTA) balon(m[0], m[1] - d0 * 0.12, d0, 0); else if (b && !b.baja) lanza(); }
      g.setTransform(1, 0, 0, 1, 0, 0); if (!fijo) blanco(t - CERO);
      if (golpe > 0.6) { g.fillStyle = "rgba(255,255,255," + (golpe - 0.55) * 0.5 + ")"; g.fillRect(0, 0, cv.width, cv.height); }
      firma(quien); letras(j, T, fijo ? 1 : tras);
    }


    // ====== JUGADAS CON RIVAL ======
    // El que la hace es «hace» y el que la sufre, «sufre»: con «recibo» me la hacen a mí; sin él, la hago yo.
    const RIVAL = { sexo: "chica", c1: "#7E8896", c2: "#343C4A", piel: "#C08A62", pelo: "#2A2320", dorsal: "" };
    function bandos(j) { const y = j.yo || yo, o = j.otro || RIVAL; return j.recibo ? { hace: o, sufre: y } : { hace: y, sufre: o }; }
    function frase(clave, def, j) {                   // «{n}» = nombre del otro; «{p}» = puntos
      const n = j.otro && j.otro.nombre ? String(j.otro.nombre) : txt("rival", "un rival");
      return txt(clave, def).split("{n}").join(n).split("{p}").join(j.pts != null ? j.pts : 2);
    }
    function congela(t, en, dura) { return t < en ? t : t < en + dura ? en : t - dura; }
    function momento(t, T, fijo) { return !fijo ? t : quieto() ? T.foto : T.dura; }
    function fila(p, cual, x, pies, alto, giro) {     // figura girada entera alrededor de los pies; devuelve la mano
      if (!giro) return figura(p, cual, x, pies, alto);
      g.save(); g.translate(x, pies); g.rotate(giro); g.translate(-x, -pies); const m = figura(p, cual, x, pies, alto); g.restore();
      const dx = m[0] - x, dy = m[1] - pies; return [x + dx * Math.cos(giro) - dy * Math.sin(giro), pies + dx * Math.sin(giro) + dy * Math.cos(giro)];
    }
    // Figura con la mano clavada en (mx, my) y el cuerpo entero girado alrededor de ella.
    function desdeMano(p, cual, mx, my, alto, giro) {
      const q = porMano(cual, mx, my, alto);
      g.save(); g.translate(mx, my); g.rotate(giro || 0); g.translate(-mx, -my); figura(p, cual, q[0], q[1], alto); g.restore();
      return q;
    }
    // Pase de pecho: v = segundos desde que suelta (antes, negativo). Se echa atrás, empuja y devuelve dónde quedan las manos.
    function pasa(p, x, pies, alto, v) { const u = lim(1 + v / 0.24, 0, 1), giro = v < 0 ? -0.17 * Math.sin(Math.PI * Math.pow(u, 0.8)) : 0.05 * Math.exp(-v * 5) * Math.min(1, v * 14); return fila(p, "pase", x - (v < 0 ? 16 * Math.sin(Math.PI * u) : 0), pies, alto, giro); }
    function conMiRopa(p, y) { return Object.assign({}, p, { c1: y.c1, c2: y.c2 }); }   // los compañeros visten igual
    // Estrella de cómic en el punto del golpe. v de 0 a 1.
    function impacto(x, y, v, R) {
      if (v < 0 || v >= 1) return;
      const r = R * (0.55 + 0.45 * (1 - Math.pow(1 - Math.min(1, v * 3), 2)));
      g.save(); g.translate(x, y); g.rotate(0.25); g.globalAlpha = v < 0.6 ? 1 : (1 - v) / 0.4;
      [["#0A1020", 1.1], ["#FF7A1A", 1], ["#FFD23F", 0.74], ["#FFFFFF", 0.42]].forEach(function (c) {
        g.fillStyle = c[0]; g.beginPath();
        for (let i = 0; i < 22; i++) { const q = r * c[1] * (i % 2 ? 0.52 : i % 4 ? 0.84 : 1), a = i * Math.PI / 11; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
        g.fill();
      });
      g.restore();
    }
    function sacude(v, fuerza, t) { return v < 0 || v > 0.35 ? 0 : Math.round(fuerza * Math.exp(-v * 9) * (Math.floor(t * 30) % 2 ? 1 : -1)); }
    function blanco(v) { if (v < 0 || v > 0.1) return; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "rgba(255,255,255," + 0.28 * (1 - v / 0.1) + ")"; g.fillRect(0, 0, cv.width, cv.height); }
    // Nombre encima de cada jugador. Hay que llamarla antes de g.setTransform(1, 0, 0, 1, 0, 0).
    function nombra(i, j, p, x, y) {
      const e = etis[i], m = g.getTransform(), f = (el.clientWidth || 390) / cv.width, soy = p === (j.yo || yo);
      e.textContent = soy ? txt("tu", "TÚ") : String((p && p.nombre) || ""); e.style.color = soy ? "#FFD23F" : "#FFFFFF";
      const mitad = e.offsetWidth / 2 + 4;
      e.style.left = lim((m.a * x + m.e) * f, mitad, (el.clientWidth || 390) - mitad) + "px"; e.style.top = (m.d * y + m.f) * f + "px"; e.style.opacity = 1;
    }
    function rotula(j, T, v, texto, num) {            // cartel, frase y, si hay, puntos
      nombre.textContent = "";
      const pop = 1 + (txt(T.texto, T.alt).length > 7 ? 0.12 : 0.32) * Math.pow(1 - Math.min(1, Math.max(0, v) / 0.13), 2), s = txt(T.texto, T.alt), w = el.clientWidth || 390;
      if (v <= 0) { rotulo.caja.style.opacity = puntos.caja.style.opacity = sub.caja.style.opacity = 0; return; }
      rotulo.pon(s); rotulo.caja.style.opacity = 1; rotulo.caja.style.transform = "rotate(-5deg) scale(" + Math.min(1, 9 / s.length) * pop + ")";
      sub.pon(texto); sub.caja.style.fontSize = (ancha ? Math.min((el.clientHeight || 640) * 0.075, w * 1.2 / Math.max(1, texto.length)) : Math.min(w * 0.058, w * 1.32 / Math.max(1, texto.length))) + "px"; sub.caja.style.opacity = v > 0.1 ? 1 : 0;
      if (!num || v < 0.2) { puntos.caja.style.opacity = 0; return; }
      puntos.pon(num, j.recibo && num[0] === "−" ? "#FF6B5E" : ""); puntos.caja.style.opacity = 1; puntos.caja.style.transform = (ancha ? "" : "translateY(42%) ") + "rotate(-5deg) scale(" + (1 + 0.32 * Math.pow(1 - Math.min(1, (v - 0.2) / 0.13), 2)) * (ancha ? 1 : 0.8) + ")";
    }
    function escenario(zoom, y, ty, t, fiesta) { camara(zoom, y, 0, ty || 0); fondo(fiesta || 0, t); }
    function aroQuieto(t) { red(0, -1, 0, t); frenteAro(0); }

    // --- robo: el otro llega corriendo de frente, se lleva el balón en pleno bote y pasa de largo ---
    function pintaRobo(j, t, fijo) {
      mide();
      const T = TIPOS.robo, B = bandos(j), K = M.triple, GOLPE = 0.78, r = momento(t, T, fijo), s = congela(r, GOLPE, 0.08), w = s - GOLPE, y0 = M.centro - K.alto * 0.075;
      escenario(K.cam0[0], K.cam0[1], fijo ? 0 : sacude(r - GOLPE, 3, t), t, 0); canasta(0); aroQuieto(t);
      const x = mez(y0, 428, suave(s / 0.45)), b0 = botando(B.sufre, 428, K.pies, K.alto, GOLPE, false, true), A = porMano("roba", b0[0], b0[1] - 14, 400);
      const d = K.alto * 0.14, paso = Math.sin(s * 14);
      if (w < 0) {
        const u = Math.pow(s / GOLPE, 1.35), al = mez(255, 400, u), ax = mez(610, A[0], u), ap = mez(980, A[1], u);
        sombra(ax, ap - 3, al * 0.2, 0.3); fila(B.hace, "roba", ax, ap - Math.abs(paso) * al * 0.035, al, paso * 0.045);
        botando(B.sufre, x, K.pies, K.alto, s, false);
        nombra(0, j, B.sufre, x, K.pies - K.alto * 0.96); nombra(1, j, B.hace, ax, ap - al * 0.94);
      } else {
        sombra(428, K.pies - 4, K.alto * 0.22, 0.34); figura(B.sufre, "robada", 428 - 10 * Math.exp(-w * 9), K.pies, K.alto);
        nombra(0, j, B.sufre, 428, K.pies - K.alto - 14);
        const k = Math.pow(w / 0.62, 1.5), al = 400 * (1 + 1.25 * k), ax = A[0] + 250 * k, ap = A[1] + 760 * k;
        if (k < 1.4) {
          sombra(ax, ap - 3, al * 0.2, 0.3); const m = fila(B.hace, "roba", ax, ap - Math.abs(paso) * al * 0.035, al, paso * 0.045);
          bola(j, r, m[0], m[1] + 14 * al / 400 + Math.abs(Math.sin(w * 11)) * al * 0.16, d * al / 400, -t * 9, true);
          if (k < 0.5) nombra(1, j, B.hace, ax, ap - al * 0.94); else etis[1].style.opacity = 0;
        } else etis[1].style.opacity = 0;
        if (s > 1.25) {                                // se queda mirando sus manos vacías
          const q = lim((s - 1.25) / 0.12, 0, 1);
          g.font = 86 * q + "px " + LETRA; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 16; g.strokeStyle = "#0A1020"; g.fillStyle = "#FFD23F";
          g.strokeText("?", 520, K.pies - K.alto + 14); g.fillText("?", 520, K.pies - K.alto + 14);
        }
      }
      if (!fijo) impacto(b0[0], b0[1], (r - GOLPE) / 0.26, 74);
      g.setTransform(1, 0, 0, 1, 0, 0); if (!fijo) blanco(r - GOLPE);
      rotula(j, T, fijo ? 1 : r - GOLPE, j.recibo ? frase("robo_a", "{n} te roba el balón", j) : frase("robo_h", "¡Le robas el balón a {n}!", j));
    }

    // --- tapón: parece que entra… y aparece una mano ---
    function pintaTapon(j, t, fijo) {
      mide();
      const T = TIPOS.tapon, B = bandos(j), GOLPE = 0.54, r = momento(t, T, fijo), s = congela(r, GOLPE, 0.1), w = s - GOLPE, ck = suave(s / 0.5);
      escenario(mez(1.6, 2, ck), 760, fijo ? 0 : sacude(r - GOLPE, 7, t), t, w > 0 && !fijo ? Math.min(1, w * 6) : 0); if (w > 0 && !fijo) flashes(t);
      canasta(0); aroQuieto(t);
      const C = [522, 612], u = suave((s - 0.24) / 0.3), pA = porMano("tapona", C[0] + 6, C[1] - 6, 262), pV = porMano("puno", C[0], C[1] + 12, 262);
      // quien tapona: de frente, sale por detrás del aro de la derecha
      let ax, ap, pose = "tapona";
      if (w < 0) { ax = mez(pA[0] + 34, pA[0], u); ap = mez(965, pA[1], u); if (s < 0.24) { pose = "frente"; ax = mez(690, pA[0] + 34, suave(s / 0.24)); ap = 965 - Math.abs(Math.sin(s * 15)) * 8; } }
      else { ax = pA[0] + 30 * Math.min(1, w / 0.3); ap = Math.min(965, pA[1] + 40 * w + 1500 * w * w); if (ap >= 965) pose = "celebra"; }
      sombra(ax, 962, mez(46, 30, (965 - ap) / 110), 0.32); if (pose === "tapona") { const h = [ax + (F.tapona.mano[0] - F.tapona.eje) * 262 / F.tapona.alto, ap - (F.tapona.pies - F.tapona.mano[1]) * 262 / F.tapona.alto]; desdeMano(B.hace, "tapona", h[0], h[1], 262, w < 0 ? mez(0, -0.2, u) : -0.2 * Math.max(0, 1 - w / 0.26)); } else figura(B.hace, pose, ax, ap, 262);
      // a quien se lo ponen: de espaldas, subiendo a machacar
      let vx, vp, al = 262, m;
      if (s < 0.14) { al = 300; vx = mez(440, 462, s / 0.14); vp = 1112; sombra(vx, vp - 3, 58, 0.32); m = figura(B.sufre, "bota", vx, vp, al); }
      else if (w < 0) { const q = 1 - Math.pow(1 - (s - 0.14) / 0.4, 1.8); al = mez(300, 262, q); vx = mez(462, pV[0], q); vp = mez(1085, pV[1], q); sombra(vx, mez(1100, 968, q), mez(56, 34, q), 0.32); m = figura(B.sufre, "puno", vx, vp, al); }
      else { vx = pV[0] - 46 * Math.min(1, w / 0.3); vp = Math.min(986, pV[1] + 30 * w + 1400 * w * w); sombra(vx, 984, mez(34, 50, (vp - pV[1]) / 110), 0.34); m = figura(B.sufre, vp >= 986 ? "lamenta" : "puno", vx, vp, al); }
      if (w < 0) balon(m[0], m[1] - 8, 47, -s * 8);
      else if (!fijo || quieto()) { const q = w; bola(j, r, C[0] - 1050 * q, C[1] - 330 * q + 900 * q * q, 47 * (1 + 3.4 * q), t * 22, fijo); }
      { const sube = s > 0.14 && w < 0.26 && !(fijo && !quieto()); nombra(0, j, B.sufre, vx - (sube ? 74 : 0), vp - al * (sube ? 0.76 : 1.06)); } nombra(1, j, B.hace, ax + (pose === "frente" ? 0 : pose === "celebra" ? 26 : 62), ap - (pose === "frente" ? 280 : 268));
      if (!fijo || quieto()) impacto(C[0], C[1], quieto() ? 0.4 : (r - GOLPE) / 0.34, 94);
      g.setTransform(1, 0, 0, 1, 0, 0); if (!fijo) blanco(r - GOLPE);
      rotula(j, T, fijo ? 1 : r - GOLPE, j.recibo ? frase("tapon_a", "{n} te ha hecho un tapón", j) : frase("tapon_h", "¡Tapón a toda la clase!", j));
    }

    // --- falta: choque, caída y cara de inocente ---
    function pintaFalta(j, t, fijo) {
      mide();
      const T = TIPOS.falta, B = bandos(j), GOLPE = 0.5, r = momento(t, T, fijo), s = congela(r, GOLPE, 0.1), w = s - GOLPE, SX = 546, SP = 1112, AL = 320;
      escenario(1.4, 850, fijo ? 0 : sacude(r - GOLPE, 6, t), t, 0); canasta(0); aroQuieto(t);
      const e = AL / F.roba.alto, ax1 = SX + 134, paso = Math.sin(s * 15);
      let ax, ap, al = AL * 0.98;
      if (w < 0) {
        const u = Math.pow(s / GOLPE, 1.5); al = mez(262, al, u); ax = mez(745, ax1, u); ap = mez(985, SP - 14, u);
        sombra(ax, ap - 3, al * 0.2, 0.3); fila(B.hace, "roba", ax, ap - Math.abs(paso) * 10, al, -0.08 * u + paso * 0.04);
        botando(B.sufre, mez(500, SX, s / GOLPE), SP, AL, s, false);
        nombra(0, j, B.sufre, mez(500, SX, s / GOLPE), SP - AL * 0.96); nombra(1, j, B.hace, ax, ap - al * 0.94);
      } else {
        ax = ax1; ap = SP - 14; const inocente = w > 0.42;
        sombra(ax, ap - 3, al * 0.22, 0.32); fila(B.hace, inocente ? "inocente" : "roba", ax, ap, al, inocente ? 0 : -0.08 * (1 - w / 0.42));
        // el balón se escapa rodando
        const bx = SX + 70 + 330 * w, by = caeYBota(s, GOLPE, SP - 120, SP + 22, -160, 2600, 0.5); if (bx < 860) { sombra(bx, SP + 40, 20, 0.28); bola(j, r, bx, by, 45, t * 12, fijo); }
        // cae de espaldas hacia la izquierda, girando entero sobre el pie
        const q = lim(w / 0.42, 0, 1), giro = 0.3 - 1.26 * q * q + (w > 0.42 ? 0.09 * Math.exp(-(w - 0.42) * 10) * Math.sin((w - 0.42) * 34) : 0);
        const vx = SX + 62 + 34 * q, vp = SP - 150 * q * (1 - q) + 4 * q, ev = AL / F.cae.alto, rel = function (dx, dy) { return [vx + (dx * Math.cos(giro) - dy * Math.sin(giro)) * ev, vp + (dx * Math.sin(giro) + dy * Math.cos(giro)) * ev]; };
        const ca = rel(-290, -640), ca2 = rel(-150, -420); sombra(mez(vx - 40, vx - 150, q), SP + 4, mez(60, 150, q), 0.34); fila(B.sufre, "cae", vx, vp, AL, giro);
        if (w > 0.5 && !fijo) for (let i = 0; i < 4; i++) { const a = t * 6 + i * Math.PI / 2, sx = ca[0] - 6 + Math.cos(a) * 46, sy = ca[1] - 44 + Math.sin(a) * 14; g.fillStyle = "#0A1020"; g.fillRect(sx - 14, sy - 6, 28, 12); g.fillRect(sx - 6, sy - 14, 12, 28); g.fillStyle = i % 2 ? "#FFFFFF" : "#FFD23F"; g.fillRect(sx - 10, sy - 3, 20, 6); g.fillRect(sx - 3, sy - 10, 6, 20); }
        nombra(0, j, B.sufre, mez(vx - 60, ca2[0], q), mez(vp - AL - 10, ca2[1] - 92, q)); nombra(1, j, B.hace, ax, ap - al * 1.05);
      }
      if (!fijo) impacto(SX + 66, SP - 196, (r - GOLPE) / 0.32, 104);
      g.setTransform(1, 0, 0, 1, 0, 0); if (!fijo) blanco(r - GOLPE);
      rotula(j, T, fijo ? 1 : r - GOLPE, j.recibo ? frase("falta_a", "{n} te hace falta", j) : frase("falta_h", "¡Le haces falta a {n}!", j));
    }

    // --- rebote: el balón sale rebotado del aro y uno lo caza por delante del otro ---
    function pintaRebote(j, t, fijo) {
      mide();
      const T = TIPOS.rebote, B = bandos(j), ARO = 0.2, COGE = 0.66, r = momento(t, T, fijo), s = congela(r, COGE, 0.07), w = s - COGE, C = [500, 596], AL = 300, SP = 1046;
      escenario(mez(1.5, 1.75, suave(s / COGE)), mez(800, 770, suave(s / COGE)), fijo ? 0 : sacude(r - COGE, 4, t), t, 0);
      const toque = s > ARO && !fijo ? Math.exp(-(s - ARO) * 9) * 6 * Math.cos((s - ARO) * 46) : 0;
      canasta(toque); red(toque, -1, 0.4 * Math.min(1, Math.abs(toque) / 5), t); frenteAro(toque);
      let b = null;
      if (s < ARO) b = [mez(512, 548, s / ARO), mez(470, 652, Math.pow(s / ARO, 1.4)), 44];
      else if (w < 0) { const q = s - ARO, D = COGE - ARO, G = 4400, v = (C[1] - 652) / D - G * D / 2; b = [mez(548, C[0], q / D), 652 + v * q + G * q * q / 2, mez(44, 52, q / D)]; }
      const alc = porMano("rebota", C[0], C[1], AL), sube = suave((s - 0.3) / (COGE - 0.3)), pies = w < 0 ? mez(SP, alc[1], sube) : Math.min(SP, alc[1] + 60 * w + 1500 * w * w), suelo = w > 0 && pies >= SP;
      // el que la coge
      const listo = s < 0.3, meneo = suelo && !fijo ? 0.05 * Math.sin((s - COGE) * 22) * Math.exp(-(w - 0.3) * 3) : 0;
      sombra(alc[0], SP - 3, mez(66, 40, (SP - pies) / 170), 0.33); const m = fila(B.hace, listo ? "frente" : "rebota", alc[0], pies, AL, meneo);
      // el que llega tarde, de espaldas y más cerca de la cámara
      const z = lim((s - 0.44) / 0.5, 0, 1), aire = z > 0 && z < 1, x2 = 632, p2 = 1092 - (aire ? 4 * 92 * z * (1 - z) : 0);
      if (b) bola(j, r, b[0], b[1], b[2], -t * 16, fijo); else balon(m[0], m[1] + 6, 52, 0);
      sombra(x2, 1089, aire ? 40 : 56, 0.33); figura(B.sufre, aire ? "puno" : "quieta", x2, p2 - (aire ? 34 : 0), 315);
      nombra(0, j, B.sufre, x2, p2 - (aire ? 300 : 332)); nombra(1, j, B.hace, alc[0] - (listo ? 0 : 74), pies - (listo ? AL + 14 : AL * 0.86));
      if (!fijo && w >= 0) impacto(C[0], C[1], (r - COGE) / 0.24, 70);
      g.setTransform(1, 0, 0, 1, 0, 0); if (!fijo) blanco(r - COGE);
      const n = j.pts != null ? j.pts : T.pts;
      rotula(j, T, fijo ? 1 : r - COGE, j.recibo ? frase("rebote_a", "{n} te quita {p} puntos", j) : frase("rebote_h", "¡Le quitas {p} puntos a {n}!", j), (j.recibo ? "−" : "+") + n);
    }

    // --- asistencia: uno pasa por encima y el otro la clava sin bajar al suelo ---
    // La asistencia acaba en bandeja (azar por debajo de 0,5) o en tiro normal.
    function conTiro(j) { return j.tipo === "asistencia" && Number(j.azar) >= 0.5; }
    function pintaPaseYTiro(j, t, fijo) {
      mide();
      const T = TIPOS.asistencia, Y = j.yo || yo, B0 = bandos(j), PASA = 0.26, COGE = 0.52, DESDE = 0.44, s = momento(t, T, fijo), K = M.tiro, e = K.alto / 723;
      const PX = 352, PP = 1138, PA = 352, mP = porManoDe("libre", PX, PP, PA), d0 = K.alto * 0.145, C = porManoDe("prepara", M.centro - (F.prepara.mano[0] - F.prepara.eje) * e, K.pies, K.alto);
      const tira = Object.assign({}, j, { tipo: "tiro", yo: conMiRopa(B0.sufre, Y), mudo: true, sinBalon: s < COGE, encima: function () {
        const lanza = s < PASA ? "prepara" : s < 0.95 ? "libre" : "quieta"; sombra(PX, PP - 4, PA * 0.24, 0.34);
        const m = figura(conMiRopa(B0.hace, Y), lanza, PX, PP + (lanza === "prepara" ? 7 * Math.sin(Math.PI * s / PASA) : 0), PA);
        if (s < PASA) balon(m[0], m[1] - 7, 51, 0);
        else if (s < COGE) { const D = COGE - PASA, q = s - PASA, G = 3600, y1 = C[1] - d0 * 0.12, v = (y1 - mP[1]) / D - G * D / 2; bola(j, s, mez(mP[0], C[0], q / D), mP[1] + v * q + G * q * q / 2, mez(51, d0, q / D), -t * 14, fijo); }
        nombra(0, j, B0.hace, PX, PP - PA * (lanza === "quieta" ? 1.05 : 0.98) - (lanza === "prepara" ? 40 : 0));
        nombra(1, j, B0.sufre, M.centro + 92, K.pies - K.alto * 0.86);
      } });
      const tt = Math.max(0, s - DESDE); pintaTiro(tira, fijo ? TIPOS.tiro.dura : tt, fijo);
      rotula(j, T, fijo ? 1 : tt - TIPOS.tiro.aro, frase("asistencia_h", "Para ti y para {n}", j), "+" + (j.pts != null ? j.pts : T.pts));
    }
    function pintaAsistencia(j, t, fijo) {
      if (conTiro(j)) { pintaPaseYTiro(j, t, fijo); return; }
      mide();
      const T = TIPOS.asistencia, Y = j.yo || yo, B0 = bandos(j), B = { hace: conMiRopa(B0.hace, Y), sufre: conMiRopa(B0.sufre, Y) }, PASA = 0.26, COGE = 0.62, DEJA = 0.82, ENTRA = 1.02, s = momento(t, T, fijo), tras = s - ENTRA, ck = suave((s - 0.2) / 0.6);
      escenario(mez(1.35, 1.7, ck), mez(800, 765, ck), 0, t, tras >= 0 && !fijo ? Math.min(1, tras * 7) : 0); if (tras >= 0 && !fijo) flashes(t);
      antes(j, tras, fijo); canasta(0);
      const PX = 366, PP = 1176, PA = 366, SA = 262, mP = porManoDe("pase", PX, PP, PA);
      const G1 = [566, 712], G2 = [538, 656], mov = suave((s - COGE) / (DEJA - COGE)), h = s < COGE ? G1 : [mez(G1[0], G2[0], mov), mez(G1[1], G2[1], mov)], baja = M.aro.y + M.aro.redAlto;
      let b = null, enMano = false, bulto = -1, vaiven = 0;
      if (s >= PASA && s < COGE) { const D = COGE - PASA, q = s - PASA, G = 3600, v = (G1[1] - mP[1]) / D - G * D / 2; b = [mez(mP[0], G1[0], q / D), mP[1] + v * q + G * q * q / 2, mez(54, 46, q / D)]; }
      else if (s >= COGE && s < DEJA) { enMano = true; b = [h[0], h[1] - 14, 46]; }
      else if (s >= DEJA && tras < 0) { const q = (s - DEJA) / (ENTRA - DEJA); b = [mez(G2[0], M.centro, q), mez(G2[1] - 14, M.aro.y - 6, q) - 4 * 46 * q * (1 - q), 44]; }
      else if (tras >= 0) { b = [M.centro, tras < 0.12 ? mez(M.aro.y, baja, tras / 0.12) : caeYBota(s, ENTRA + 0.12, baja, 940, 300, 6000, 0.5), M.balonAro]; bulto = tras < 0.12 ? tras / 0.12 : -1; vaiven = tras > 0.06 ? Math.exp(-(tras - 0.06) * 6) : 0; }
      if (b && !enMano && s >= DEJA) bola(j, s, b[0], b[1], b[2], -t * 18, fijo);
      red(0, bulto, vaiven, t); frenteAro(0); despues(j, tras, fijo);
      // quien anota: corre hacia el aro y salta
      const v1 = porMano("bandeja", h[0], h[1], SA); let x, p, al = SA, pose = "bandeja";
      if (s < 0.36) { const q = s / 0.36; x = mez(690, 604, q); p = mez(1100, 1046, q); al = mez(308, 290, q); pose = "bota"; }
      else if (s < COGE) { const q = 1 - Math.pow(1 - (s - 0.36) / (COGE - 0.36), 1.6); x = mez(604, v1[0], q); p = mez(1046, v1[1], q); al = mez(290, SA, q); }
      else if (s < DEJA) { x = v1[0]; p = v1[1]; }
      else { const q = s - DEJA, f = porMano("bandeja", G2[0], G2[1], SA); x = f[0] - 60 * Math.min(1, q / 0.24); p = Math.min(966, f[1] + 500 * q * q); if (q > 0.24) { pose = "quieta"; p = 966; } }
      sombra(x, pose === "bota" ? p - 3 : Math.max(964, mez(1046, 964, (s - 0.36) / 0.3)), 46, 0.32); figura(B.sufre, pose, x, p - (pose === "bota" ? Math.abs(Math.sin(s * 15)) * 10 : 0), al);
      if (enMano) bola(j, s, b[0], b[1], b[2], -t * 8, fijo);
      nombra(1, j, B0.sufre, x + (pose === "bandeja" ? -40 : 0), p - al * (pose === "bandeja" ? 0.98 : 1.06));
      // quien pasa: cerca de la cámara
      const gana = tras > 0.1; sombra(PX, PP - 4, PA * 0.26, 0.34); const m = gana ? figura(B.hace, "celebra", PX, PP - (fijo ? 0 : 40 * Math.max(0, Math.sin(Math.min(1, (tras - 0.1) / 0.32) * Math.PI))), PA) : pasa(B.hace, PX, PP, PA, s - PASA);
      if (s < PASA) balon(m[0], m[1] + 4, 54, 0); else if (s < COGE) bola(j, s, b[0], b[1], b[2], -t * 14, fijo);
      nombra(0, j, B0.hace, PX + (gana ? 22 : 0), PP - PA * 1.05);
      g.setTransform(1, 0, 0, 1, 0, 0);
      rotula(j, T, fijo ? 1 : tras, frase("asistencia_h", "Para ti y para {n}", j), "+" + (j.pts != null ? j.pts : T.pts));
    }

    // --- entrada: en diagonal, entre dos defensas, y cambia de mano en el aire ---
    function pintaEntrada(j, t, fijo) {
      mide();
      const T = TIPOS.entrada, quien = j.yo || yo, SALTA = 0.32, CAMBIA = 0.5, DEJA = 0.78, ENTRA = 0.98, s = momento(t, T, fijo), tras = s - ENTRA, ck = suave(s / 0.6);
      escenario(mez(1.6, 2, ck), mez(830, 760, ck), 0, t, tras >= 0 && !fijo ? Math.min(1, tras * 7) : 0); if (tras >= 0 && !fijo) flashes(t);
      antes(j, tras, fijo); canasta(0);
      const SX = 566, SP = 1072, FX = 466, FP = 966, CAE = 1.06, f = lim((s - SALTA) / (CAE - SALTA), 0, 1), G2 = [543, 652], fin2 = porMano("bandeja", G2[0], G2[1], 262), fd = (DEJA - SALTA) / (CAE - SALTA);
      // una sola parábola que pasa por el sitio justo donde deja el balón
      const H = (mez(SP, FP, fd) - fin2[1]) / (4 * fd * (1 - fd)), al = s < SALTA ? mez(312, 292, s / SALTA) : mez(292, 262, Math.min(1, f / fd));
      let x, p, pose;
      if (s < SALTA) { const q = s / SALTA; x = mez(622, SX, q); p = mez(1136, SP, q); pose = "bota"; }
      else { x = f < fd ? mez(SX, fin2[0], f / fd) : mez(fin2[0], FX, (f - fd) / (1 - fd)); p = mez(SP, FP, f) - 4 * H * f * (1 - f); pose = s < 0.41 ? "recoge" : s < 0.57 ? "cambio" : f < 1 ? "bandeja" : "quieta"; }
      const baja = M.aro.y + M.aro.redAlto; let b = null, bulto = -1, vaiven = 0;
      if (s >= DEJA && tras < 0) { const q = (s - DEJA) / (ENTRA - DEJA); b = q < 0.55 ? [mez(G2[0], 532, q / 0.55), mez(G2[1] - 14, 612, 1 - Math.pow(1 - q / 0.55, 2))] : [mez(532, M.centro, (q - 0.55) / 0.45), mez(612, M.aro.y - 4, Math.pow((q - 0.55) / 0.45, 1.6))]; }
      else if (tras >= 0) { b = [M.centro, tras < 0.12 ? mez(M.aro.y, baja, tras / 0.12) : caeYBota(s, ENTRA + 0.12, baja, 940, 300, 6000, 0.5)]; bulto = tras < 0.12 ? tras / 0.12 : -1; vaiven = tras > 0.06 ? Math.exp(-(tras - 0.06) * 6) : 0; }
      if (b) bola(j, s, b[0], b[1], M.balonAro, -t * 18, fijo);
      red(0, bulto, vaiven, t); frenteAro(0); despues(j, tras, fijo);
      [[382, 0.3], [650, 0.44]].forEach(function (q) {   // los dos defensas saltan a destiempo
        const z = lim((s - q[1]) / 0.52, 0, 1), aire = z > 0 && z < 1, y = 968 - (aire ? 4 * 84 * z * (1 - z) : 0);
        sombra(q[0], 965, aire ? 34 : 48, 0.3); figura(RIVAL, aire ? "rebota" : "frente", q[0], y, 262);
      });
      sombra(x, s < SALTA ? p - 3 : mez(SP, FP, f) - 3, s < SALTA ? 56 : 40, 0.33); auraFuego(j, x, p, al, fijo);
      const zanc = pose === "bota" ? Math.abs(Math.sin(s * 19)) * 11 : 0, m = figura(quien, pose, x, p - zanc, al);
      if (s < SALTA) balon(m[0] + 3, m[1] + 24, 46, -t * 9);
      else if (s < DEJA) bola(j, s, m[0], m[1] - (pose === "recoge" ? 0 : pose === "cambio" ? 22 : 14), 46, -t * 8, fijo);
      g.setTransform(1, 0, 0, 1, 0, 0); firma(quien); letras(j, T, fijo ? 1 : tras);
    }

    // --- alley-oop: un compañero la cuelga desde la banda; ella entra en diagonal por el otro lado, la caza y machaca de lado ---
    function pintaAlley(j, t, fijo) {
      const PASA = 0.18, SALTA = 0.28, COGE = 0.64, GOLPE = 0.88, SIGUE = 0.34;   // desde GOLPE + 0,08 continúa como el mate
      if (fijo || t >= GOLPE + 0.08) { pintaRemate(j, fijo ? TIPOS.mate.dura : t - SIGUE, fijo); return; }
      mide();
      const quien = j.yo || yo, amigo = conMiRopa({ sexo: quien && quien.sexo === "chica" ? "chico" : "chica", piel: "#8A5638", pelo: "#15110F", dorsal: "" }, quien || RIVAL), s = Math.min(t, GOLPE), ck = suave((s - 0.3) / 0.56);
      camara(mez(1.3, 2, ck), mez(770, 760, ck), 0, 0); fondo(0, t); antes(j, t - GOLPE, false); canasta(0);
      const AX = 338, AY = 1052, AA = 305, mA = porManoDe("pase", AX, AY, AA), C = [576, 600], D = [534, 596], G = [517, 634];
      let b = null, h = null, giro = 0, al = 262;
      if (s >= PASA && s < COGE) { const d = COGE - PASA, q = s - PASA, g0 = 3300, v = (C[1] - mA[1]) / d - g0 * d / 2; b = [mez(mA[0], C[0], q / d), mA[1] + v * q + g0 * q * q / 2, 46]; }
      if (s >= SALTA) {                               // la mano va de donde salta a donde caza el balón, y de ahí al aro
        const i = porManoDe("punoE", 654, 1064, 292), u = lim((s - SALTA) / (COGE - SALTA), 0, 1), k = 1 - Math.pow(1 - u, 1.7);
        if (s < COGE) { h = [mez(i[0], C[0], u), mez(i[1], C[1], k)]; al = mez(292, 262, u); giro = mez(0, -0.34, suave(u)); }
        else if (s < 0.8) { const q = suave((s - COGE) / 0.16); h = [mez(C[0], D[0], q), mez(C[1], D[1], q)]; giro = mez(-0.34, -0.26, q); }
        else { const q = Math.pow((s - 0.8) / (GOLPE - 0.8), 1.6); h = [mez(D[0], G[0], q), mez(D[1], G[1], q)]; giro = mez(-0.26, -0.16, q); }
      }
      red(0, -1, 0, t); frenteAro(0); despues(j, t - GOLPE, false);
      sombra(AX, AY - 3, AA * 0.26, 0.33); const m = pasa(amigo, AX, AY, AA, s - PASA);
      if (s < PASA) balon(m[0], m[1] + 3, 46, 0); else if (b) bola(j, s, b[0], b[1], b[2], -t * 16, false);
      if (!h) { const q = s / SALTA, x = mez(738, 654, q), p = mez(1122, 1064, q); sombra(x, p - 3, 62, 0.33); figura(quien, "correE", x, p - Math.abs(Math.sin(s * 20)) * 10, mez(312, 292, q)); }
      else {
        const u = lim((s - SALTA) / (GOLPE - SALTA), 0, 1); sombra(mez(654, 552, u), mez(1060, 966, u), mez(56, 36, u), 0.32);
        auraFuego(j, h[0] + 40, h[1] + 250, al, false); desdeMano(quien, "punoE", h[0], h[1], al, giro);
        if (s >= COGE) bola(j, s, h[0], h[1] - 6, 47, -t * 8, false);
      }
      g.setTransform(1, 0, 0, 1, 0, 0); blanco(t - GOLPE); firma(quien); letras(j, TIPOS.alley, 0);
    }
    function porManoDe(cual, x, pies, alto) { const f = F[cual], e = alto / f.alto; return [x + (f.mano[0] - f.eje) * e, pies - (f.pies - f.mano[1]) * e]; }

    // Qué función pinta cada jugada: pinta(jugada, segundo, fijo). Con fijo = true, la imagen final sin movimiento.
    const PINTA = { triple: pintaTiro, tiro: pintaTiro, bandeja: pintaBandeja, mate: pintaMate, alley: pintaAlley, libre: pintaLibre, fallo: pintaFallo, bocina: pintaBocina,
      entrada: pintaEntrada, asistencia: pintaAsistencia, rebote: pintaRebote, robo: pintaRobo, tapon: pintaTapon, falta: pintaFalta };

    function sinLetras() { rotulo.caja.style.opacity = puntos.caja.style.opacity = cuenta.caja.style.opacity = sub.caja.style.opacity = etis[0].style.opacity = etis[1].style.opacity = 0; }
    function para() { if (raf) cancelAnimationFrame(raf); raf = 0; }

    // --- lo que usa la aplicación ---
    function pon(d) {
      if (muerta) return;
      if (acaba) acaba();
      para(); sinLetras(); yo = d && d.yo ? d.yo : yo;
      if (quieto()) { pintaEspera(0, true); return; }
      let t0 = 0;
      const bucle = function (ms) { if (muerta || !el.isConnected) return; if (!t0) t0 = ms; pintaEspera((ms - t0) / 1000, false); raf = requestAnimationFrame(bucle); };
      pintaEspera(0, false); raf = requestAnimationFrame(bucle);
    }
    function hace(j) {
      if (muerta) return Promise.resolve();
      const T = TIPOS[j && j.tipo];
      const pinta = T && PINTA[j.tipo];
      if (!pinta) return Promise.reject(new Error("BASK: jugada sin hacer: " + (j && j.tipo)));
      if (acaba) acaba();
      para(); sinLetras();
      return new Promise(function (ok) {
        const lento = op.lento ? Math.max(1, +op.lento() || 1) : 1, sq = quieto();
        const corta = T.saltable !== false, sonidos = j.tipo === "fallo" ? [[0.32, "tiro"], [cuandoFalla(j), "fallo"], [cuandoFalla(j) + 0.08, "uuuh"]] : conTiro(j) ? T.conTiro : T.sonidos;
        [0, 0.2, 0.4, 0.6, 0.8, 0.99].forEach(function (k) { pinta(j, T.dura * k, false); });   // colorea antes las hojas que va a usar: así no da tirones
        pinta(j, 0, false); sinLetras(); rastro.length = 0;
        let t0 = 0, n = 0;
        const tecla = function (ev) {
          if (ev.code !== "Space" || ev.repeat || (ev.target.closest && ev.target.closest("button,input,textarea,select"))) return;
          ev.preventDefault(); toque();
        };
        const toque = function () { if (acaba) acaba(); };
        acaba = function () {                         // termina, se salte o no
          para(); el.removeEventListener("pointerdown", toque); document.removeEventListener("keydown", tecla); acaba = null;
          if (!muerta) pinta(j, T.dura, true);
          ok();
        };
        if (corta) { el.addEventListener("pointerdown", toque); document.addEventListener("keydown", tecla); }
        if (sq) { pinta(j, T.dura, true); son(sonidos[sonidos.length - 1][1]); }
        const paso = function (ms) {
          if (!el.isConnected) { if (acaba) acaba(); return; }   // se ha cambiado de pantalla
          if (!t0) t0 = ms;
          const t = (ms - t0) / 1000 / lento;
          if (sq) { if (t >= (corta ? 0.9 / lento : T.dura)) { acaba(); return; } }
          else {
            if (t >= T.dura) { acaba(); return; }
            pinta(j, t, false);
            while (n < sonidos.length && t >= sonidos[n][0]) son(sonidos[n++][1]);
          }
          raf = requestAnimationFrame(paso);
        };
        raf = requestAnimationFrame(paso);
      });
    }
    function bucleDe(pinta) {                         // una escena que no se acaba: espera, final y podio
      if (muerta) return; if (acaba) acaba(); para(); sinLetras(); nombre.textContent = "";
      if (quieto()) { pinta(0, true); return; }
      let t0 = 0; const paso = function (ms) { if (muerta || !el.isConnected) return; if (!t0) t0 = ms; pinta((ms - t0) / 1000, false); raf = requestAnimationFrame(paso); };
      pinta(0, false); raf = requestAnimationFrame(paso);
    }
    function confeti(t, x0, x1, y0, y1) {
      const C = ["#FFD23F", "#FF5A4E", "#3FD0C9", "#5AA9FF", "#FFFFFF"], H = y1 - y0;
      for (let i = 0; i < 46; i++) { const y = y0 + ((i * 0.618 + t * (0.16 + (i % 5) * 0.03)) % 1) * H, x = x0 + ((i * 0.377) % 1) * (x1 - x0) + Math.sin(t * 2 + i) * 16; g.save(); g.translate(x, y); g.rotate(t * 3 + i); g.fillStyle = C[i % 5]; g.fillRect(-8, -4, 16, 8); g.restore(); }
    }
    // Final del alumno. d: { yo, gana }: gana = salta y lo celebra; si no, espera de pie.
    function celebra(d) {
      const q = d.yo || yo, A = 520; yo = q;
      bucleDe(function (t, fijo) {
        mide(); if (ancha) camara(1.66, 965, 0, 0); else camara(1.3, 940, 0, 0); fondo(d.gana && !fijo ? 0.8 : 0, t); if (d.gana && !fijo) flashes(t); canasta(0); aroQuieto(0);
        const s = d.gana && !fijo ? Math.abs(Math.sin(t * 4.4)) : 0; sombra(M.centro, 1312, A * (0.26 - 0.05 * s), 0.34);
        figura(q, d.gana ? "celebra" : "frente", M.centro, 1316 - 58 * s, A); if (d.gana && !fijo) confeti(t, vista[0], vista[1], 260, 1420);
      });
    }
    // Podio. L: hasta tres { jugador, pts }, del primero al tercero.
    function podio(L) {
      const P = [[512, 236, "#FCA311", 330], [306, 150, "#C3CDDD", 300], [718, 104, "#D9925A", 290]], SUELO = 1370, W = 200, rot = P.map(function () { const d = document.createElement("div"); d.style.cssText = "position:absolute;transform:translateX(-50%);pointer-events:none;text-align:center;line-height:1.05;color:#0A1020;white-space:nowrap;font-family:" + LETRA; el.append(d); return d; });
      bucleDe(function (t, fijo) {
        mide(); if (ancha) camara(1.45, 985, 0, 0); else camara(1.24, 960, 0, 0); fondo(fijo ? 0 : 0.8, t); if (!fijo) flashes(t); canasta(0); aroQuieto(0);
        [1, 2, 0].forEach(function (i) {
          const p = P[i], x = L[i]; if (!x) return; const y = SUELO - p[1], s = fijo ? 0 : Math.abs(Math.sin(t * 4.2 + i * 1.3)) * (i ? 0.5 : 1);
          g.fillStyle = "#0A1020"; g.fillRect(p[0] - W / 2 - 7, y - 7, W + 14, p[1] + 14); g.fillStyle = p[2]; g.fillRect(p[0] - W / 2, y, W, p[1]); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(p[0] - W / 2, y, W, 14);
          sombra(p[0], y + 8, 62, 0.4); figura(x.jugador, i ? "frente" : "celebra", p[0], y + 8 - 44 * s, p[3]);
          const m = g.getTransform(), z = (el.clientWidth || 390) / cv.width, n = String((x.jugador || {}).nombre || ""), d = rot[i];   // nombre y puntos, nítidos: van encima del dibujo
          d.style.left = (m.a * p[0] + m.e) * z + "px"; d.style.top = (m.d * (y + 22) + m.f) * z + "px"; d.style.fontSize = Math.min(i ? 34 : 40, W * 1.3 / Math.max(3, n.length)) * m.a * z + "px";
          if (d._n !== n + x.pts) { d._n = n + x.pts; const s = document.createElement("span"); s.textContent = x.pts; s.style.cssText = "display:block;font-size:" + (i ? 1.25 : 1.9) * Math.max(1, n.length / 5) + "em"; d.replaceChildren(n, s); }
        });
        if (!fijo) confeti(t, vista[0], vista[1], 240, 1440);
      });
    }
    function fin() { if (muerta) return; muerta = true; if (acaba) acaba(); para(); el.replaceChildren(); }
    return { pon: pon, hace: hace, celebra: celebra, podio: podio, fin: fin };
  }

  // ====== COFRES ======
  // Tres cofres encima de la escena. op: { nombres: [a, b, c], t, son, quieto, limite (ms; si no elige, uno al azar), nota (frase debajo del título) }. Devuelve una promesa con el que se abre (0, 1 o 2).
  function cofres(el, op) {
    op = op || {};
    const txt = function (k, def) { const v = op.t ? op.t(k) : ""; return v && v !== k ? String(v) : def; }, son = function (k) { if (op.son) op.son(k); };
    const quieto = !!(op.quieto && op.quieto()), w = el.clientWidth || 390, h = el.clientHeight || 844, ancha = w > h * 1.05, letra = Math.min(w * 0.1, h * 0.1);
    const capa = document.createElement("div"), titulo = document.createElement("div"), fila = document.createElement("div"), im = imgs.cofres;
    capa.style.cssText = "position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:" + letra * 0.9 + "px;background:rgba(8,10,24,.8);font-family:" + LETRA;
    titulo.style.cssText = "color:#fff;text-align:center;line-height:1.05;text-shadow:0 .08em 0 #C8202F;font-size:" + letra + "px"; titulo.textContent = txt("cofre", "¡Elige un cofre!");
    fila.style.cssText = "display:flex;justify-content:center;align-items:flex-end;gap:" + (ancha ? 4 : 2) + "%;width:100%;padding:0 2%";
    const mueve = function (e, pasos, ms, mas) { if (!quieto && e.animate) e.animate(pasos, Object.assign({ duration: ms, easing: "ease-out" }, mas)); };
    const espera = function (ms) { return new Promise(function (ok) { setTimeout(ok, quieto ? ms * 0.5 : ms); }); };
    return new Promise(function (ok) {
      const L = [0, 1, 2].map(function (i) {
        const b = document.createElement("button"), c = lienzo(352, 400), n = document.createElement("span"), x = c.getContext("2d");
        const pinta = function (abierto) {
          x.clearRect(0, 0, 352, 400); if (!im) { x.fillStyle = "#C8202F"; x.fillRect(20, abierto ? 60 : 160, 312, 230); return; }
          const q = im.naturalWidth / 1536, R = abierto ? [798, 126, 670, 766] : [54, 324, 676, 568];
          x.drawImage(im, R[0] * q, R[1] * q, R[2] * q, R[3] * q, 176 - R[2] / 4, 392 - R[3] / 2, R[2] / 2, R[3] / 2);
        };
        b.type = "button"; b.setAttribute("aria-label", txt("cofre_n", "Cofre {n}").split("{n}").join(i + 1));
        b.style.cssText = "all:unset;box-sizing:border-box;cursor:pointer;width:" + (ancha ? "min(22%," + h * 0.42 + "px)" : "31%") + ";display:flex;flex-direction:column;align-items:center;border-radius:12px";
        b.addEventListener("focus", function () { if (b.matches(":focus-visible")) b.style.outline = "4px solid #FFD23F"; }); b.addEventListener("blur", function () { b.style.outline = ""; });
        c.style.cssText = "display:block;width:100%"; c.setAttribute("aria-hidden", "true");
        n.style.cssText = "min-height:1.3em;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:0;color:#fff;text-shadow:0 2px 0 #0A1020;font-size:" + letra * 0.46 + "px";
        n.textContent = String((op.nombres || [])[i] || ""); b.append(c, n); pinta(false); fila.append(b);
        if (!quieto && c.animate) c.animate([{ transform: "translateY(0)" }, { transform: "translateY(-5%)" }, { transform: "translateY(0)" }], { duration: 1100, delay: i * 160, iterations: Infinity, easing: "ease-in-out" });
        b.addEventListener("click", function () { abre(i); });
        return { b: b, c: c, n: n, pinta: pinta };
      });
      let hecho = false;
      const abre = async function (i) {
        if (hecho) return; hecho = true;
        L.forEach(function (q) { q.b.style.cursor = "default"; q.b.setAttribute("aria-disabled", "true"); if (q.c.getAnimations) q.c.getAnimations().forEach(function (a) { a.cancel(); }); });
        const m = L[i];
        mueve(m.c, [{ transform: "rotate(0)" }, { transform: "rotate(-7deg)" }, { transform: "rotate(7deg)" }, { transform: "rotate(-7deg)" }, { transform: "rotate(0)" }], 260); await espera(260);
        son("cofre"); m.pinta(true); m.n.style.opacity = 1; m.n.style.color = "#FFD23F"; m.n.setAttribute("role", "status");
        mueve(m.c, [{ transform: "scale(1.3)" }, { transform: "scale(1)" }], 260); mueve(m.n, [{ transform: "scale(0)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], 300); await espera(700);
        L.forEach(function (q, k) { if (k === i) return; q.pinta(true); q.n.style.opacity = 0.75; q.c.style.filter = "brightness(.45) saturate(.7)"; });   // se ve quién había en los otros dos
        await espera(1100); capa.remove(); ok(i);
      };
      if (op.nota) { const n = document.createElement("div"); n.style.cssText = "color:#fff;text-align:center;max-width:92%;line-height:1.3;margin-top:-" + letra * 0.6 + "px;font:600 " + Math.max(15, letra * 0.44) + "px/1.3 var(--letra,sans-serif)"; n.textContent = op.nota; capa.append(titulo, n, fila); } else capa.append(titulo, fila); capa.addEventListener("pointerdown", function (e) { e.stopPropagation(); }); el.append(capa);
      if (op.limite) setTimeout(function () { if (capa.isConnected) abre(Math.floor(Math.random() * 3)); }, op.limite);   // quien no elige: uno al azar
    });
  }

  // Un jugador quieto en un lienzo suelto (para elegir figura). Devuelve false si aún no están las imágenes.
  function retrato(cv, j, cual) {
    const f = F[cual || "frente"], c = viste(j, f.hoja); if (!c) return false;
    const x = cv.getContext("2d"), q = c.width / 1536, sy = Math.max(0, f.pies - f.alto - 24), sh = Math.min(c.height / q, f.pies + 24) - sy, sw = f.x1 - f.x0, e = Math.min(cv.width / sw, cv.height / sh);
    x.clearRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = "high";
    x.drawImage(c, f.x0 * q, sy * q, sw * q, sh * q, (cv.width - sw * e) / 2, (cv.height - sh * e) / 2, sw * e, sh * e); return true;
  }

  window.BASK = { retrato: retrato, carga: carga, escena: escena, cofres: cofres, lista: function () { return !!(imgs.canasta && imgs["modelo-chica"] && imgs["chica-1-tiro"]); } };
})();
