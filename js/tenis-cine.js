/* VD Manager · v0.46 · 🎾 Tenis: dibujo de la pista, los jugadores y cada golpe. Una sola global: window.TCINE. JavaScript puro y Canvas 2D; no sabe nada de la app. A demanda: V.tenis(). Quien lo usa: js/tenis-vista.js.
   Todo depende del segundo en que está cada jugada (guion). Imágenes: img/tenis/ (20 hojas y la grada, hechas con ChatGPT para esta app). Documento: claude/vd-manager/tenis.md */
(function () {
  "use strict";
  // ====== MEDIDAS DE VERDAD, en metros ======
  const P = { largo: 23.77, ancho: 5.485, indiv: 4.115, saque: 6.40, red: 11.885, poste: 6.4, redAlto: 1.07, redMedio: 0.914, lejos: 19.35 };
  const P0 = P;
  // Superficies: dentro, fuera, muro, raya de más y polvo
  const SUP = {
    dura:   { dentro: "#2466CC", fuera: "#12806F", muro: "#0B2250", red: "#0A1428" },
    tierra: { dentro: "#CC6432", fuera: "#BC5628", muro: "#17402F", red: "#2A120A" },
    hierba: { dentro: "#6BA544", fuera: "#4C8A34", muro: "#123D2A", red: "#0E2414" }
  };
  // Medidas de cada hoja (las saca todo.py). a: altura de la persona de pie · e: escala · f: por figura, x0, x1, eje, pies, centro de las cuerdas x e y, arriba y x0 en la hoja original
  const M = {"modelo-chica":{"a":[694,694,694],"f":[[5.6,273.0,161.3,706.3,44.2,542.0,8.4,38.5],[282.8,547.4,401.6,704.2,512.5,539.0,9.1,392.7],[557.2,940.1,744.2,704.9,842.6,183.8,79.1,672.7]],"e":0.7},"derecha-chica":{"a":[694,694,694],"f":[[5.6,313.6,122.8,699.3,244.1,75.5,21.0,14.0],[323.4,814.1,498.1,697.2,763.2,279.7,75.6,308.0],[823.9,1131.2,1006.4,698.6,937.4,51.1,21.7,713.3]],"e":0.7},"reves-chica":{"a":[668,668,668],"f":[[5.6,366.8,223.9,626.5,47.4,415.6,119.0,3.5],[376.6,811.3,665.3,625.1,429.2,255.8,119.0,277.2],[821.1,1122.8,962.9,626.5,1073.8,168.4,112.0,752.5]],"e":0.7},"saque-chica":{"a":[652,652,652],"f":[[6.4,290.4,123.6,808.8,254.5,314.6,237.6,68.8],[301.6,581.6,437.8,808.0,530.4,264.5,184.0,463.2],[592.8,868.0,771.7,784.8,811.3,56.5,7.2,829.6]],"e":0.8},"apuros-chica":{"a":[640,640,640],"f":[[6.4,368.0,174.9,769.6,333.3,259.6,167.2,13.6],[379.2,1010.4,554.4,715.2,955.2,539.6,303.2,335.2],[1021.6,1415.2,1252.9,758.4,1348.0,95.5,50.4,822.4]],"e":0.8},"rival-chica":{"a":[609,609,609],"f":[[4.8,283.8,137.1,564.0,134.1,200.5,51.0,4.2],[292.2,679.8,541.6,564.0,337.2,225.8,51.0,225.0],[688.2,987.6,782.2,562.8,942.9,242.8,51.0,614.4]],"e":0.6},"rivalfin-chica":{"a":[595,595,595],"f":[[4.8,288.0,176.0,598.8,64.7,72.3,23.4,3.0],[296.4,591.0,432.4,597.6,512.7,34.1,3.0,300.6],[599.4,958.8,776.8,597.0,711.5,76.9,34.8,562.2]],"e":0.6},"rivalsaque-chica":{"a":[542,500,595],"f":[[5.6,273.7,161.3,704.2,126.8,195.9,147.7,9.1],[283.5,528.5,370.5,690.9,359.9,48.4,3.5,332.5],[538.3,1112.3,907.3,704.2,586.4,587.2,392.0,496.3]],"e":0.7},"reacciones-chica":{"a":[837,837,837],"f":[[7.2,279.0,188.3,913.5,54.7,180.2,112.5,108.9],[291.6,612.0,473.3,914.4,336.7,730.8,150.3,484.2],[624.6,1006.2,812.3,914.4,716.9,53.5,6.3,911.7]],"e":0.9},"grito-chica":{"a":[870],"f":[[6.8,1297.1,649.4,870.4,202.3,343.3,3.4,0.8]],"e":0.85},"modelo-chico":{"a":[694,694,694],"f":[[5.6,275.1,160.5,706.3,43.0,540.2,7.0,39.2],[284.9,553.7,404.1,703.5,520.2,537.8,7.0,386.4],[563.5,946.4,748.1,704.2,850.3,182.1,80.5,672.0]],"e":0.7},"derecha-chico":{"a":[694,694,694],"f":[[5.6,296.1,128.2,673.4,260.3,89.4,35.0,7.7],[305.9,755.3,429.6,669.9,708.6,299.7,88.9,320.6],[765.1,1091.3,906.6,624.4,803.7,82.0,42.0,742.0]],"e":0.7},"reves-chico":{"a":[668,668,668],"f":[[5.6,265.3,170.2,703.5,56.4,190.9,137.9,26.6],[275.1,714.7,558.5,704.2,317.9,393.4,156.1,258.3],[724.5,1075.2,877.9,704.2,1043.6,49.7,5.6,703.5]],"e":0.7},"saque-chico":{"a":[652,652,652],"f":[[6.4,308.0,139.8,808.8,265.8,322.4,249.6,55.2],[319.2,608.0,459.1,808.8,551.0,271.6,183.2,442.4],[619.2,924.8,807.6,792.8,835.7,64.0,13.6,810.4]],"e":0.8},"apuros-chico":{"a":[640,640,640],"f":[[6.4,368.8,174.6,769.6,333.7,274.8,188.8,26.4],[380.0,988.0,546.2,718.4,932.6,541.4,319.2,341.6],[999.2,1388.0,1223.2,764.0,1315.9,111.0,68.0,807.2]],"e":0.8},"rival-chico":{"a":[609,609,609],"f":[[4.8,273.6,136.4,561.6,134.6,208.3,56.4,5.4],[282.0,643.2,517.0,561.6,326.0,227.6,58.2,223.2],[651.6,970.8,757.3,560.4,925.7,249.6,58.8,594.0]],"e":0.6},"rivalfin-chico":{"a":[595,595,595],"f":[[4.8,279.6,169.9,595.2,54.3,117.1,70.8,19.2],[288.0,563.4,413.8,595.2,491.0,122.1,93.6,319.8],[571.8,917.4,772.0,594.6,604.5,43.2,5.4,561.6]],"e":0.6},"rivalsaque-chico":{"a":[542,500,595],"f":[[5.6,287.0,164.0,699.3,116.9,220.8,150.5,28.7],[296.8,551.6,382.6,693.0,359.8,55.6,9.1,348.6],[561.4,1140.3,937.1,702.8,611.2,579.8,381.5,485.1]],"e":0.7},"reacciones-chico":{"a":[837,837,837],"f":[[7.2,275.4,176.0,913.5,55.1,186.7,119.7,135.0],[288.0,615.6,470.6,913.5,334.4,747.0,153.9,480.6],[628.2,1022.4,825.2,913.5,725.8,60.9,10.8,875.7]],"e":0.9},"grito-chico":{"a":[870],"f":[[6.8,1303.9,696.8,870.4,205.0,372.1,0.0,0.8]],"e":0.85}};
  // Posturas: hoja y número de figura. Las que empiezan por «r» son de frente (el rival)
  const POSE = { frente: ["modelo", 0], espalda: ["modelo", 1], espera: ["modelo", 2], derA: ["derecha", 0], derB: ["derecha", 1], derC: ["derecha", 2], revA: ["reves", 0], revB: ["reves", 1], revC: ["reves", 2], saqA: ["saque", 0], saqB: ["saque", 1], saqC: ["saque", 2], corre: ["apuros", 0], estira: ["apuros", 1], aire: ["apuros", 2],
    rEsp: ["rival", 0], rDerB: ["rival", 1], rRevB: ["rival", 2], rDerA: ["rivalfin", 0], rDerC: ["rivalfin", 1], rRevC: ["rivalfin", 2], rSaqB: ["rivalsaque", 0], rSaqC: ["rivalsaque", 1], rEstira: ["rivalsaque", 2], gana: ["reacciones", 0], pierde: ["reacciones", 1], partido: ["reacciones", 2], grito: ["grito", 0] };
  // Mano que lleva la bola y ojos del primer plano, en px de la hoja original (1536 × 1024)
  const MANO = { saqA: { chica: [350, 455], chico: [345, 465] }, saqB: { chica: [645, 250], chico: [622, 252] }, frente: { chica: [408, 565], chico: [412, 565] }, rSaqB: { chica: [326, 232], chico: [330, 236] } }, OJOS = { chica: [785, 312], chico: [868, 305] }, CUERDAS = { chica: [230, 408], chico: [235, 440] };
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, mez = (a, b, u) => a + (b - a) * u;
  const lienzo = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const azar = n => { let s = n; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const imgs = {}, vestidos = new Map(), fondos = new Map();
  const trae = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function carga(ruta, lista) { lista = lista || HOJAS; await Promise.all(lista.map(async n => { imgs[n] = await trae(ruta[n] || ruta + n + ".webp"); })); }

  /* colores de cada jugador: polo magenta, pantalón cian, pelo verde de trabajo y piel */
  function viste(j, hoja) {
    const n = hoja + "-" + j.sexo, im = imgs[n], k = [n, j.c1, j.c2, j.pelo, j.piel].join("|"); if (vestidos.has(k)) return vestidos.get(k); if (!im) return null;
    const c = lienzo(im.naturalWidth, im.naturalHeight), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const p = x.getImageData(0, 0, c.width, c.height), d = p.data, A = rgb(j.c1), B = rgb(j.c2), H = rgb(j.pelo), S = rgb(j.piel);
    const pon = (i, q, l, t) => { for (let m = 0; m < 3; m++) d[i + m] = l <= 1 ? q[m] * l : q[m] + (255 - q[m]) * Math.min(t, (l - 1) * .8); };
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 8) continue; const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), df = mx - Math.min(r, g, b), s = mx ? df / mx : 0; if (s < .22 || mx < 26) continue;
      const h = (mx === r ? ((g - b) / df + 6) % 6 : mx === g ? (b - r) / df + 2 : (r - g) / df + 4) * 60;
      if (h > 275 && h < 345) pon(i, A, mx / 250, .5); else if (h > 155 && h < 215) pon(i, B, mx / 250, .5); else if (h >= 80 && h <= 155) pon(i, H, mx / 112, .55); else if ((h <= 52 || h > 350) && mx > 45) pon(i, S, Math.pow((r * .35 + g * .5 + b * .15) / 178, 1.05), .6);
    }
    x.putImageData(p, 0, 0); vestidos.set(k, c); return c;
  }

  /* CÁMARA. El suelo se ajusta al hueco: la línea de fondo cercana y la lejana caen donde se pide (en tanto por uno de la altura).
     Aplanar o estirar el suelo equivale a bajar o subir la cámara; las figuras nunca se estiran. */
  function camara(w, h, o) {
    const zc = P.lejos, zl = zc + P.largo, yc = h * o.cerca, yl = h * o.lejos, K = (yc - yl) / (1 / zc - 1 / zl), yh = yc - K / zc, f = o.ancho * w * zc / (2 * P.ancho);
    const X = (x, z) => w / 2 + f * x / (zc + z), Y = z => yh + K / (zc + z), e = z => f / (zc + z), Z = y => K / (y - yh) - zc;
    return { w, h, X, Y, Z, e, muro: h * o.muro, grada: h * o.grada, yo: o.yo, ri: o.ri };
  }
  const CAM = {                                       // yo y ri: cuánto se agrandan las figuras
    franja: { cerca: .93, lejos: .40, ancho: .62, muro: .33, grada: .13, yo: 1.05, ri: 1.15 },
    ancha:  { cerca: .88, lejos: .34, ancho: .70, muro: .30, grada: .10, yo: 1.8, ri: 1.8 },
    alta:   { cerca: .86, lejos: .30, ancho: .90, muro: .25, grada: .165, yo: 3.1, ri: 3.4 }
  };
  const formato = (w, h) => w / h > 3 ? "franja" : w / h > 1 ? "ancha" : "alta";

  /* dibujo del suelo visto desde arriba (24 × 44 m), que luego se pone en perspectiva fila a fila */
  function textura(sup) {
    const m = 26, W = 26, L = 46, c = lienzo(W * m, L * m), g = c.getContext("2d"), S = SUP[sup], r = azar(7 + sup.length), px = x => (x + W / 2) * m, pz = z => (L - 11 - z) * m;
    g.fillStyle = S.fuera; g.fillRect(0, 0, c.width, c.height);
    if (sup === "hierba") for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? "rgba(255,255,190,.075)" : "rgba(0,40,0,.075)"; g.fillRect(px(-13 + i * 1.0967), 0, 1.0967 * m, c.height); }
    g.fillStyle = S.dentro; g.globalAlpha = sup === "hierba" ? .55 : 1; g.fillRect(px(-P.ancho), pz(P.largo), 2 * P.ancho * m, P.largo * m); g.globalAlpha = 1;
    const mancha = (x, z, rx, rz, col) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.save(); g.translate(px(x), pz(z)); g.scale(rx * m, rz * m); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    if (sup === "hierba") for (const z of [-.6, P.largo + .6]) for (let i = 0; i < 26; i++) mancha((r() - .5) * 8.5, z + (r() - .5) * 1.6, .8 + r(), .35 + r() * .4, "rgba(196,164,104,.34)");
    if (sup === "tierra") for (let i = 0; i < 260; i++) { const z = r() * 40 - 10; g.save(); g.translate(px((r() - .5) * 22), pz(z)); g.rotate((r() - .5) * .9); g.fillStyle = r() < .5 ? "rgba(255,190,140,.10)" : "rgba(110,40,10,.10)"; g.beginPath(); g.ellipse(0, 0, (.3 + r() * 1.5) * m, (.05 + r() * .16) * m, 0, 0, 7); g.fill(); g.restore(); }
    if (sup === "dura") for (let i = 0; i < 40; i++) mancha((r() - .5) * 20, r() * 34 - 5, 1 + r() * 3, .6 + r() * 1.6, r() < .5 ? "rgba(255,255,255,.035)" : "rgba(0,0,30,.05)");
    const n = g.getImageData(0, 0, c.width, c.height), d = n.data, fz = sup === "dura" ? 5 : 11; for (let i = 0; i < d.length; i += 4) { const v = (r() - .5) * fz; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(n, 0, 0);
    // líneas, algo más gordas que las de verdad para que se vean en pequeño
    g.fillStyle = "#fff"; const ln = (x0, z0, x1, z1, a) => g.fillRect(px(Math.min(x0, x1)) - (x0 === x1 ? a * m / 2 : a * m / 2), pz(Math.max(z0, z1)) - a * m / 2, Math.abs(x1 - x0) * m + a * m, Math.abs(z1 - z0) * m + a * m), a = .115;
    ln(-P.ancho, 0, P.ancho, 0, .16); ln(-P.ancho, P.largo, P.ancho, P.largo, .2); for (const s of [-1, 1]) { ln(s * P.ancho, 0, s * P.ancho, P.largo, a); ln(s * P.indiv, 0, s * P.indiv, P.largo, a); ln(-P.indiv, P.red + s * P.saque, P.indiv, P.red + s * P.saque, s > 0 ? .17 : a); }
    ln(0, P.red - P.saque, 0, P.red + P.saque, a); ln(0, 0, 0, .25, a); ln(0, P.largo - .25, 0, P.largo, a);
    c.m = m; c.W = W; c.L = L; return c;
  }
  const tex = {};
  function fondo(C, sup) {
    const k = [C.w, C.h, sup].join(); if (fondos.has(k)) return fondos.get(k); const T = tex[sup] || (tex[sup] = textura(sup)), c = lienzo(C.w, C.h), g = c.getContext("2d"), S = SUP[sup]; g.imageSmoothingQuality = "high";
    const gr = imgs.grada; if (gr) { const a = Math.max(C.grada / gr.naturalHeight, C.w / gr.naturalWidth * .62), W = gr.naturalWidth * a, H = gr.naturalHeight * a; g.filter = "blur(" + Math.max(.6, C.h / 900).toFixed(1) + "px) saturate(.85)"; for (let x = (C.w - W) / 2 - W; x < C.w; x += W) if (x + W > 0) g.drawImage(gr, x, C.grada - H, W + 1, H); g.filter = "none"; g.fillStyle = "rgba(8,14,36,.34)"; g.fillRect(0, 0, C.w, C.grada); }
    g.fillStyle = S.muro; g.fillRect(0, C.grada, C.w, C.muro - C.grada); g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(0, C.grada, C.w, Math.max(1, C.h * .006)); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, C.muro - Math.max(1, C.h * .006), C.w, Math.max(1, C.h * .006));
    for (let y = Math.floor(C.muro); y < C.h; y++) {   // cada fila de la pantalla es una fila del suelo
      const z0 = C.Z(y + 1), z1 = C.Z(y), e = C.e((z0 + z1) / 2), sy = (T.L - 11 - z1) * T.m, sh = Math.max(1, (z1 - z0) * T.m), W = T.W * e; if (sy < 0) { g.fillStyle = S.fuera; g.fillRect(0, y, C.w, 1.5); }
      if (W < C.w) { g.fillStyle = S.fuera; g.fillRect(0, y, C.w, 1.5); } g.drawImage(T, 0, Math.max(0, sy), T.width, Math.min(sh, T.height - Math.max(0, sy)), C.w / 2 - W / 2, y, W, 1.02);
    }
    fondos.set(k, c); if (fondos.size > 6) fondos.delete(fondos.keys().next().value); return c;
  }
  function red(g, C, sup, tiembla) {
    const e = C.e(P.red), y = C.Y(P.red), ag = Math.max(1, C.ri * .72), a = P.redAlto * e * ag, m = P.redMedio * e * ag, x0 = C.X(-P.poste, P.red), x1 = C.X(P.poste, P.red), xm = C.w / 2;
    const bul = (tiembla || 0) * a * .28, alto = x => y - mez(m, a, Math.abs(x - xm) / (x1 - xm)) + bul * Math.max(0, 1 - Math.abs(x - xm) / (x1 - xm) * 1.6); g.fillStyle = "rgba(0,0,0,.20)"; g.fillRect(x0, y - 1, x1 - x0, Math.max(2, a * .12));
    g.beginPath(); g.moveTo(x0, y); g.lineTo(x0, alto(x0)); g.lineTo(xm, alto(xm)); g.lineTo(x1, alto(x1)); g.lineTo(x1, y); g.closePath(); g.fillStyle = SUP[sup].red; g.globalAlpha = .34; g.fill(); g.globalAlpha = .42; g.strokeStyle = "#EEF3FA"; g.lineWidth = Math.max(.6, e * .012);
    const p = Math.max(3.5, a / 7); g.beginPath(); for (let x = x0; x <= x1; x += p) { g.moveTo(x, y); g.lineTo(x, alto(x)); } for (let i = 1; i < 7; i++) { g.moveTo(x0, y - a * i / 7); g.lineTo(xm, y - m * i / 7); g.lineTo(x1, y - a * i / 7); } g.stroke(); g.globalAlpha = 1;
    g.strokeStyle = "#fff"; g.lineCap = "round"; g.lineWidth = Math.max(2, a * .11); g.beginPath(); g.moveTo(x0, alto(x0)); g.lineTo(xm, alto(xm)); g.lineTo(x1, alto(x1)); g.stroke(); g.lineWidth = Math.max(1.2, a * .06); g.beginPath(); g.moveTo(xm, alto(xm)); g.lineTo(xm, y); g.stroke();
    g.strokeStyle = "#1B2436"; g.lineWidth = Math.max(2.5, a * .12); for (const x of [x0, x1]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, alto(x) - 2); g.stroke(); }
  }
  /* una figura en el punto (x, z) de la pista. zurda = del revés · sube = metros que se levanta · giro = entera, sobre los pies */
  function datos(j, cual) { const q = POSE[cual], H = M[q[0] + "-" + j.sexo], f = H.f[q[1]]; return { hoja: q[0], x0: f[0], x1: f[1], eje: f[2], pies: f[3], raq: [f[4], f[5]], arriba: f[6], ox: f[7], e: H.e, alto: H.a[q[1]] || H.a[0], v: imgs[q[0] + "-" + j.sexo] }; }
  const zurda = j => j.sexo === "chica";
  function figura(g, C, j, cual, x, z, agranda, sube, giro) {
    const f = datos(j, cual), c = viste(j, f.hoja), h = 1.8 * C.e(z) * agranda, k = h / f.alto, X = C.X(x, z), Y = C.Y(z), y = Y - (sube || 0) * C.e(z) * agranda, an = (f.x1 - f.x0) * k;
    g.fillStyle = "rgba(0,0,0," + mez(.3, .15, lim((sube || 0) * 3, 0, 1)) + ")"; g.beginPath(); g.ellipse(X + h * .03, Y - h * .012, Math.min(h * .42, Math.max(h * .22, an * .38)), h * .042, 0, 0, 7); g.fill();
    g.save(); g.translate(X, y); if (giro) g.rotate(giro); g.scale(zurda(j) ? -1 : 1, 1); g.imageSmoothingQuality = "high"; if (c) g.drawImage(c, f.x0, 0, f.x1 - f.x0, c.height, (f.x0 - f.eje) * k, -f.pies * k, an, c.height * k); g.restore(); return h;
  }
  /* dónde cae en la pantalla un punto de la figura: sus cuerdas o la mano de la bola */
  function punto(C, j, cual, x, z, agranda, sube, mano) { const f = datos(j, cual), k = 1.8 * C.e(z) * agranda / f.alto, m = mano && MANO[cual][j.sexo], p = m ? [(m[0] - f.ox) * f.e + f.x0, m[1] * f.e] : f.raq; return [C.X(x, z) + (zurda(j) ? -1 : 1) * (p[0] - f.eje) * k, C.Y(z) - (f.pies - p[1]) * k - (sube || 0) * C.e(z) * agranda]; }
  // ====== LA BOLA ====== puntos { x, z, y }: metros; «y» se agranda igual que las figuras de ese lado
  const agr = (C, z) => mez(C.yo, C.ri, lim(z / P.largo, 0, 1));
  const enPant = (C, p) => [C.X(p.x, p.z), C.Y(p.z) - p.y * C.e(p.z) * agr(C, p.z)];
  const deRaq = (C, r, z) => ({ x: (r[0] - C.w / 2) / C.e(z), z, y: (C.Y(z) - r[1]) / (C.e(z) * agr(C, z)) });
  const tramo = (A, B, arco) => u => ({ x: mez(A.x, B.x, u), z: mez(A.z, B.z, u), y: mez(A.y, B.y, u) + 4 * arco * u * (1 - u) });
  const radio = (C, z) => Math.max(C.h * .006, C.e(z) * .062 * agr(C, z) + C.h * .003);
  function sombraBola(g, C, p) { const R = radio(C, p.z); g.fillStyle = "rgba(0,0,0,.34)"; g.beginPath(); g.ellipse(C.X(p.x, p.z), C.Y(p.z), R, R * .38, 0, 0, 7); g.fill(); }
  function bola(g, C, p, giro) {
    const R = radio(C, p.z), q = enPant(C, p); g.fillStyle = "#10200A"; g.beginPath(); g.arc(q[0], q[1], R + Math.max(1, R * .15), 0, 7); g.fill(); g.fillStyle = "#DDF23A"; g.beginPath(); g.arc(q[0], q[1], R, 0, 7); g.fill();
    if (R > 4) { g.save(); g.translate(q[0], q[1]); g.rotate(giro || 0); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = Math.max(1, R * .16); g.beginPath(); g.arc(-R * 1.05, 0, R * .95, -.85, .85); g.stroke(); g.beginPath(); g.arc(R * 1.05, 0, R * .95, Math.PI - .85, Math.PI + .85); g.stroke(); g.restore(); }
  }
  /* estela: p = puntos de la bola, del más nuevo al más viejo */
  function cinta(g, C, p, fuerte) {
    if (p.length < 2) return; const Q = p.map(q => [...enPant(C, q), radio(C, q.z)]), L = fuerte ? [["#C8202F", 2.5], ["#FF8A1F", 1.75], ["#FFE27A", .9]] : [["rgba(214,240,70,.42)", 1.9], ["rgba(255,255,255,.85)", .8]]; g.lineCap = "round";
    for (const [col, a] of L) { g.strokeStyle = col; for (let i = 1; i < Q.length; i++) { const f = 1 - i / Q.length; g.lineWidth = Math.max(1, Q[i][2] * a * (.1 + .9 * f)); g.beginPath(); g.moveTo(Q[i - 1][0], Q[i - 1][1]); g.lineTo(Q[i][0], Q[i][1]); g.stroke(); } }
  }
  /* estallido del golpe, v de 0 a 1 */
  function impacto(g, x, y, R, v, fuerte) {
    if (v < 0 || v >= 1) return; const n = 11, k = .55 + .45 * (1 - Math.pow(1 - Math.min(1, v / .3), 2)), a = v < .4 ? 1 : 1 - (v - .4) / .6, est = (r0, r1, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const an = i * Math.PI / n + .3, r = i % 2 ? r0 : r1 * (.78 + .22 * Math.sin(i * 2.7)); g[i ? "lineTo" : "moveTo"](x + Math.cos(an) * r, y + Math.sin(an) * r); } g.closePath(); g.fill(); };
    g.save(); g.globalAlpha = a; est(R * .55 * k, R * 1.22 * k, fuerte ? "#C8202F" : "#E8A200"); est(R * .46 * k, R * k, fuerte ? "#FF9A2E" : "#FFD84A"); est(R * .3 * k, R * .62 * k, "#FFFFFF"); g.strokeStyle = "#fff"; g.lineCap = "round";
    for (let i = 0; i < 12; i++) { const an = i * .5236 + .1, r0 = R * (1.1 + v * 1.1), r1 = r0 + R * .55 * (1 - v); g.lineWidth = Math.max(1, R * .07 * (1 - v)); g.beginPath(); g.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); g.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); g.stroke(); } g.restore();
  }
  /* líneas de velocidad de anime: salen de los bordes hacia el punto (x, y) */
  function lineasVel(g, C, x, y, a, paso, col) {
    if (a <= 0) return; const r = azar(31 + paso * 977), D = Math.hypot(C.w, C.h); g.save(); g.globalAlpha = a; g.fillStyle = col || "#fff";
    for (let i = 0; i < 46; i++) { const an = (i + r() * .8) / 46 * 6.2832, r0 = D * (.30 + r() * .16), an2 = .006 + r() * .014; g.beginPath(); g.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); g.lineTo(x + Math.cos(an - an2) * D, y + Math.sin(an - an2) * D); g.lineTo(x + Math.cos(an + an2) * D, y + Math.sin(an + an2) * D); g.fill(); } g.restore();
  }
  /* el bote: polvo en tierra, briznas en hierba, marca en dura */
  function bote(g, C, p, v, sup) {
    if (v < 0 || v >= 1) return; const X = C.X(p.x, p.z), Y = C.Y(p.z), R = radio(C, p.z), col = { dura: ["#fff", "#BFD8FF"], tierra: ["#F2B48A", "#8E3A14"], hierba: ["#CFE89A", "#2F6A1E"] }[sup], r = azar(91);
    g.save(); g.globalAlpha = 1 - v; g.strokeStyle = col[0]; g.lineWidth = Math.max(1, R * .3 * (1 - v)); g.beginPath(); g.ellipse(X, Y, R * (1 + v * 3.4), R * (.4 + v * 1.3), 0, 0, 7); g.stroke();
    for (let i = 0; i < 12; i++) { const an = -Math.PI * (.08 + .84 * r()), q = R * (1.5 + 5 * r()) * (1 - (1 - v) * (1 - v)); g.fillStyle = col[i % 2]; g.beginPath(); g.arc(X + Math.cos(an) * q, Y + Math.sin(an) * q * .6 + R * 3 * v * v, Math.max(1, R * (sup === "tierra" ? .75 : .32) * (1 - v * .6)), 0, 7); g.fill(); } g.restore();
  }

  // ====== CARTELES, PANELES Y PRIMEROS PLANOS ======
  const LETRA = "Bungee, Impact, 'Arial Black', sans-serif", TX = { ace: "¡ACE!", falta: "¡FALTA!", doble: "¡DOBLE FALTA!", punto: "¡PUNTO!", puntoRival: "PUNTO RIVAL", juego: "¡JUEGO!", set: "¡SET!", partido: "¡PARTIDO!", red: "A LA RED", fuera: "¡FUERA!", tu: "TÚ" };
  function cartel(g, C, s, x, y, tam, col, v, giro, ancho) {
    if (v <= 0) return; const p = v < .12 ? mez(1.7, .94, v / .12) : v < .2 ? mez(.94, 1, (v - .12) / .08) : 1; g.save(); g.translate(x, y); g.rotate(giro == null ? -.05 : giro); g.font = tam + "px " + LETRA; const w = g.measureText(s).width, k = p * Math.min(1, (ancho || C.w * .92) / w); g.scale(k, k);
    g.globalAlpha = lim(v / .06, 0, 1); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = tam * .26; g.strokeStyle = "#0A1020"; g.strokeText(s, 0, tam * .05); g.fillStyle = "rgba(0,0,0,.35)"; g.fillText(s, 0, tam * .09); g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
  }
  const oscuro = (h, k) => "rgb(" + rgb(h).map(v => Math.round(v * k)).join() + ")", lum = h => { const q = rgb(h); return (q[0] * .3 + q[1] * .59 + q[2] * .11) / 255; };
  const tono = j => { const a = lum(j.c1); return a > .82 ? (lum(j.c2) > .82 || lum(j.c2) < .16 ? "#2E6BD6" : j.c2) : a < .16 ? "#5A6478" : j.c1; };
  /* rayas de anime que corren en horizontal dentro del recorte puesto */
  function rayasH(g, C, y0, y1, t, col, a, sent) { const r = azar(53); g.fillStyle = col; g.globalAlpha = a; for (let i = 0; i < 26; i++) { const y = mez(y0, y1, r()), l = C.w * (.25 + r() * .6), v = 1.6 + r() * 2.4, x = ((r() + t * v * (sent || 1)) % 1.6 + 1.6) % 1.6 * C.w - C.w * .35, h = Math.max(1, (y1 - y0) * (.006 + r() * .03)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + h * .5); g.lineTo(x, y + h); g.fill(); } g.globalAlpha = 1; }
  function primerPlano(g, C, j, ex, ey, k, X, Y) { const f = datos(j, "grito"), c = viste(j, "grito"); if (!c) return; g.save(); g.translate(X, Y); g.scale(zurda(j) ? -k : k, k); g.imageSmoothingQuality = "high"; g.drawImage(c, f.x0, 0, f.x1 - f.x0, c.height, (f.ox - ex) , -ey, (f.x1 - f.x0) / f.e, c.height / f.e); g.restore(); }
  /* GOLPE ESPECIAL. v = segundos. Primero la franja de los ojos; luego, el primer plano que pega hacia la cámara */
  function especial(g, C, j, v, E) {
    const O = OJOS[j.sexo], R = CUERDAS[j.sexo], col = tono(j), m = E.ojos; g.setTransform(1, 0, 0, 1, 0, 0);
    if (v < m) {
      g.fillStyle = "rgba(6,8,24,.72)"; g.fillRect(0, 0, C.w, C.h); const a = sale(v / .1), h = C.h * (C.w > C.h ? .34 : .2) * a, y = C.h * .5, t = C.h * .035; g.save(); g.beginPath(); g.moveTo(0, y - h / 2 + t); g.lineTo(C.w, y - h / 2 - t); g.lineTo(C.w, y + h / 2 - t); g.lineTo(0, y + h / 2 + t); g.closePath(); g.clip();
      const G = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); G.addColorStop(0, oscuro(col, .32)); G.addColorStop(.5, oscuro(col, .85)); G.addColorStop(1, oscuro(col, .32)); g.fillStyle = G; g.fillRect(0, y - h, C.w, h * 2); rayasH(g, C, y - h * .6, y + h * .6, v * 1.3, "#fff", .38, zurda(j) ? 1 : -1);
      const alto = C.h * (C.w > C.h ? .34 : .2), k = alto / 172 * (1 + v * .12); primerPlano(g, C, j, O[0], O[1] - 4, k, C.w * .5 + (1 - sale(v / .16)) * C.w * .4 * (zurda(j) ? 1 : -1) + (v - .2) * C.w * .03, y); g.restore();
      g.strokeStyle = "#fff"; g.lineWidth = Math.max(2, C.h * .008); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(0, y + q * h / 2 + t); g.lineTo(C.w, y + q * h / 2 - t); g.stroke(); }
      const b = (v - m * .55) / .16; if (b > 0 && b < 1) { const bx = C.w * .5 + (zurda(j) ? -1 : 1) * 60 * k, by = y - 2 * k, r = alto * .5 * Math.sin(b * Math.PI); g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + b * .6, q = i % 2 ? r * .1 : r; g.lineTo(bx + Math.cos(an) * q, by + Math.sin(an) * q); } g.fill(); }
    } else {
      const u = (v - m) / (E.total - m), G = g.createRadialGradient(C.w * .5, C.h * .45, C.h * .05, C.w * .5, C.h * .5, Math.hypot(C.w, C.h) * .6); G.addColorStop(0, "#FFF3C4"); G.addColorStop(.3, col); G.addColorStop(1, oscuro(col, .25)); g.fillStyle = G; g.fillRect(0, 0, C.w, C.h); const ry = Math.floor(v * 24); lineasVel(g, C, C.w * .5, C.h * .42, .55, ry, "#fff"); lineasVel(g, C, C.w * .5, C.h * .42, .4, ry + 7, oscuro(col, .3));
      const k0 = C.w > C.h ? C.h / 1000 : Math.min(C.h / 1000, C.w / 760), k = k0 * mez(1.02, 1.3, u * u), s = zurda(j) ? -1 : 1, cx = C.w > C.h ? 700 : 640; primerPlano(g, C, j, cx, 512, k, C.w * .5 + s * 0, C.h * (C.w > C.h ? .53 : .5)); const X = C.w * .5 + s * (R[0] - cx) * k, Y = C.h * (C.w > C.h ? .53 : .5) + (R[1] - 512) * k;
      if (u > .42) impacto(g, X, Y, C.h * (C.w > C.h ? .30 : .16), (u - .42) / .9, true); if (u > .42 && u < .56) { g.fillStyle = "rgba(255,255,255,.6)"; g.fillRect(0, 0, C.w, C.h); }
    }
  }
  /* REACCIÓN. Dos paneles en diagonal: el del que gana es más grande. v = segundos */
  function reaccion(g, C, yo, ri, D, v) {
    g.setTransform(1, 0, 0, 1, 0, 0); const an = C.w > C.h * 1.05, gy = D.fin === 0, en = sale(v / .16), P = gy ? .64 : .36, inc = an ? C.h * .10 : C.h * .05, lado = [yo, ri], fin = D.ev === "match" || D.ev === "set";
    for (const L of [0, 1]) {
      const gana = L === D.fin, j = lado[L], col = tono(j), corte = an ? C.w * P : C.h * (1 - P), des = (1 - en) * (L ? 1 : -1); g.save(); g.beginPath();
      // en ancho: yo a la izquierda. En vertical: yo abajo
      if (an) { const dx = des * C.w * .6; if (!L) { g.moveTo(0, 0); g.lineTo(corte + inc + dx, 0); g.lineTo(corte - inc + dx, C.h); g.lineTo(0, C.h); } else { g.moveTo(C.w, 0); g.lineTo(corte + inc + dx, 0); g.lineTo(corte - inc + dx, C.h); g.lineTo(C.w, C.h); } }
      else { const dy = -des * C.h * .5; if (!L) { g.moveTo(0, C.h); g.lineTo(0, corte + inc + dy); g.lineTo(C.w, corte - inc + dy); g.lineTo(C.w, C.h); } else { g.moveTo(0, 0); g.lineTo(0, corte + inc + dy); g.lineTo(C.w, corte - inc + dy); g.lineTo(C.w, 0); } }
      g.closePath(); g.clip(); const x0 = an ? (L ? corte : 0) : 0, x1 = an ? (L ? C.w : corte) : C.w, y0 = an ? 0 : (L ? 0 : corte), y1 = an ? C.h : (L ? corte : C.h), cx = (x0 + x1) / 2, G = g.createLinearGradient(0, y0, 0, y1);
      if (gana) { G.addColorStop(0, oscuro(col, 1)); G.addColorStop(1, oscuro(col, .42)); } else { G.addColorStop(0, "#1B2338"); G.addColorStop(1, "#46526E"); } g.fillStyle = G; g.fillRect(0, 0, C.w, C.h);
      if (gana) { lineasVel(g, C, cx, mez(y0, y1, .45), .5, Math.floor(v * 14), "#fff"); } else { g.strokeStyle = "rgba(190,205,240,.22)"; g.lineWidth = Math.max(1, C.h * .004); const r = azar(17); for (let i = 0; i < 26; i++) { const x = mez(x0 - inc, x1 + inc, r()), l = (y1 - y0) * (.18 + r() * .4); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + l); g.stroke(); } }
      const cual = gana ? (fin ? "partido" : "gana") : "pierde", f = datos(j, cual), c = viste(j, f.hoja), an0 = x1 - x0, al0 = y1 - y0, k = Math.min(al0 * (gana && cual === "partido" ? 1.18 : 1.42) / (f.pies - f.arriba), an0 * (gana ? 1.05 : 1.35) / (f.x1 - f.x0)), bota = gana ? Math.abs(Math.sin(v * 8.5)) * al0 * .03 : 0, hu = cual === "partido" ? al0 * .05 : cual === "gana" ? al0 * .1 : al0 * .15;
      if (c) { g.save(); g.translate(an ? cx + (L ? inc * .3 : -inc * .1) : cx, y0 + hu - bota + (an ? 0 : al0 * .04)); g.scale(zurda(j) ? -1 : 1, 1); g.imageSmoothingQuality = "high"; g.drawImage(c, f.x0, 0, f.x1 - f.x0, c.height, -(f.x1 - f.x0) / 2 * k, -f.arriba * k, (f.x1 - f.x0) * k, c.height * k); g.restore(); }
      if (!gana && v > .3) { const s = (v - .3) * 1.2 % 1, gx = cx + an0 * .16, gy2 = y0 + hu + al0 * (.10 + s * .2), q = Math.min(an0, al0) * .035; g.globalAlpha = 1 - s; g.fillStyle = "#8FD3FF"; g.strokeStyle = "#0A1020"; g.lineWidth = q * .18; g.beginPath(); g.moveTo(gx, gy2 - q * 1.6); g.quadraticCurveTo(gx + q * 1.3, gy2, gx, gy2 + q * .7); g.quadraticCurveTo(gx - q * 1.3, gy2, gx, gy2 - q * 1.6); g.fill(); g.stroke(); g.globalAlpha = 1; }
      g.restore(); const nt = Math.max(13, Math.min(C.h * .045, C.w * .05)); if (j.nombre) cartel(g, C, String(j.nombre).toUpperCase(), an ? cx + (L ? inc * .5 : -inc * .5) : (L ? C.w * .8 : C.w * .2), an ? C.h * .94 : (L ? corte - inc * 1.1 - nt : C.h - nt), nt, "#fff", v - .1, 0, an0 * .8);
    }
    const dx = an ? 0 : 0; g.strokeStyle = "#fff"; g.lineWidth = Math.max(3, C.h * .012); g.beginPath(); if (an) { const c = C.w * P; g.moveTo(c + inc, -4); g.lineTo(c - inc, C.h + 4); } else { const c = C.h * (1 - P); g.moveTo(-4, c + inc); g.lineTo(C.w + 4, c - inc); } g.globalAlpha = lim((v - .1) / .06, 0, 1); g.stroke(); g.globalAlpha = 1;
    if (fin && en >= 1) { const r = azar(71), K = ["#FFD84A", "#E8453C", "#37B26C", "#3F8CFF", "#fff"]; for (let i = 0; i < 70; i++) { const x = r() * C.w, y = ((r() + v * (.35 + r() * .4)) % 1.15 - .1) * C.h, q = C.h * (.008 + r() * .01); g.save(); g.translate(x + Math.sin(v * 5 + i) * q * 2, y); g.rotate(v * 6 + i); g.fillStyle = K[i % 5]; g.fillRect(-q, -q * .5, q * 2, q); g.restore(); } }
    if (v < .08) { g.fillStyle = "rgba(255,255,255," + .8 * (1 - v / .08) + ")"; g.fillRect(0, 0, C.w, C.h); }
  }

  // ====== LA ESCENA ======
  /* Tiempos en segundos, medidos en un partido de verdad y comprimidos */
  const T = { llega: .13, para: .075, gesto: .11, vuela: .56, sube: .24, fuerte: .40, ojos: .40, especial: .74, alza: .10, lanza: .62, saque: .44, reac: 1.35, final: 1.65 };
  const Z = { yo: -.35, ri: 24.25, espYo: 2.9, espRi: 20.6, botaYo: 5.6, botaRi: 18.6, sacaYo: 6.9, sacaRi: 16.9 };
  const suave = u => { u = lim(u, 0, 1); return u * u * (3 - 2 * u); }, sale = u => 1 - Math.pow(1 - lim(u, 0, 1), 3);
  // qué postura toca en cada golpe: esperando, pegando y terminando. [yo, rival]
  const PO = { der: [["derA", "derB", "derC"], ["rDerA", "rDerB", "rDerC"]], rev: [["revA", "revB", "revC"], ["rEsp", "rRevB", "rRevC"]], est: [["corre", "estira", "estira"], ["rEsp", "rEstira", "rEstira"]], saque: [["saqA", "saqC", "saqC"], ["frente", "rSaqC", "rSaqC"]] };
  function escena(el, op) {
    op = op || {}; const cv = document.createElement("canvas"), g = cv.getContext("2d"); cv.style.cssText = "display:block;width:100%;height:100%"; el.replaceChildren(cv); el.style.overflow = "hidden";
    let sup = op.sup || "dura", J = [op.yo, op.ri], C = null, raf = 0, viva = true, duerme = false, fi = null, ac = null, reloj = 0, ult = 0, E = null; const cola = [], son = (k, v) => { if (op.son) op.son(k, v); }, quieto = () => !!(op.quieto && op.quieto()), tx = k => { const v = op.t ? op.t(k) : ""; return v && v !== k ? String(v) : TX[k]; };
    const ZL = L => L ? Z.ri : Z.yo, AG = L => L ? C.ri : C.yo, lad = (L, j) => (L ? -1 : 1) * (zurda(j) ? -1 : 1);     // lado de la pantalla donde lleva la raqueta
    function mide() { const d = Math.min(2, window.devicePixelRatio || 1), w = Math.max(2, Math.round(el.clientWidth * d)), h = Math.max(2, Math.round(el.clientHeight * d)); if (C && cv.width === w && cv.height === h) return; cv.width = w; cv.height = h; C = camara(w, h, CAM[formato(w, h)]); }
    const raqEn = (L, cual, x, sube) => deRaq(C, punto(C, J[L], cual, x, ZL(L), AG(L), sube), ZL(L));
    const xPara = (L, cual, bx) => bx - raqEn(L, cual, 0).x;
    const cuelga = (L, x, gol) => ({ x, z: L ? Z.espRi : Z.espYo, y: gol === "est" ? .5 : gol === "rev" ? .85 : .95 });
    const cualGolpe = (L, bx) => { const q = bx * lad(L, J[L]); return q > 2.25 ? "est" : q > -.25 ? "der" : "rev"; };
    /* en reposo. fase «saque»: saca E.saca, sv = primero o segundo, sx = lado desde el que saca (+1 | -1) */
    function alSaque(q, sx, sv) { mide(); const N = { fase: "saque", saca: q, sv: sv || 1, sx, lado: q, gol: "saque", bx: 0, esp: false, x: [0, 0] }; N.x[q] = .85 * sx; N.x[1 - q] = -2.35 * sx; return N; }
    function alPeloteo(L, bx, gol, esp, otro) { mide(); gol = gol || cualGolpe(L, bx); const N = { fase: "peloteo", saca: E ? E.saca : 0, sv: 1, sx: E ? E.sx : 1, lado: L, gol, bx, esp: !!esp, x: [0, 0] }; N.x[L] = xPara(L, PO[gol][L][1], bx); N.x[1 - L] = otro || 0; return N; }

    /* GUION: se calcula entero al empezar; luego solo se mira en qué segundo está.
       ev = { quien: 0 yo | 1 rival, ok, fin: 0 | 1 | null, ace, df, fuerte, ev: "game" | "set" | "match", nota, tipo: red | fuera | aire } */
    function guion(ev) {
      const L = ev.quien, otro = 1 - L, s = E.fase === "saque", a = ev.azar != null ? ev.azar : Math.random(), b = Math.random(), G = { ev, L, D: E, s, x: E.x[L], gol: E.gol, t0: 0, sube: 0 }, P = PO[E.gol][L]; G.P = P; const lej = L ? -1 : 1;
      G.esp = !!(ev.ok && ev.fuerte && !s && !E.esp); if (G.esp) G.t0 = T.especial;
      // --- hasta el golpe ---
      if (s) { G.sube = .2; G.R = raqEn(L, P[1], G.x, G.sube); const m0 = deRaq(C, punto(C, J[L], L ? "frente" : "saqA", G.x, ZL(L), AG(L), 0, true), ZL(L)), m1 = deRaq(C, punto(C, J[L], L ? "rSaqB" : "saqB", G.x, ZL(L), AG(L), 0, true), ZL(L)); G.t1 = T.lanza; G.mano = m0; G.sueltaT = T.alza + .1; const alza = tramo(m1, G.R, L ? .16 : Math.max(.35, (G.R.y - m1.y) * .45)), pr = tramo(m0, m1, 0); G.ida = t => t < G.sueltaT ? pr(suave(t / G.sueltaT)) : alza((t - G.sueltaT) / (G.t1 - G.sueltaT)); }
      else { G.R = raqEn(L, P[1], G.x, 0); G.t1 = G.t0 + (G.esp ? .03 : T.llega); const A = cuelga(L, E.bx, E.gol), i = tramo(A, G.R, .04); G.ida = t => i(lim((t - G.t0) / (G.t1 - G.t0), 0, 1)); }
      G.t2 = G.t1 + T.para; const N = { };
      // --- después ---
      if (ev.ok) {
        const nx = ev.x != null ? ev.x : s ? -E.sx * mez(1.7, 3.0, a) : (a * 2 - 1) * (b < .2 ? 3 : 2.4), vu = s ? (ev.fuerte ? .36 : T.saque) : ev.fuerte ? T.fuerte : T.vuela; G.bot = { x: mez(G.R.x, nx, .86), z: s ? (L ? Z.sacaYo : Z.sacaRi) : L ? Z.botaYo : Z.botaRi, y: 0 }; G.t3 = G.t2 + vu; G.t4 = G.t3 + T.sube;
        const g1 = cualGolpe(otro, nx), S = alPeloteo(otro, nx, g1, E.esp || G.esp, mez(G.x, 0, .8)), A = cuelga(otro, nx, g1), v1 = tramo(G.R, G.bot, s ? .12 : ev.fuerte ? .42 : 1.0), v2 = tramo(G.bot, A, .22); G.pasa = t => t < G.t3 ? v1((t - G.t2) / vu) : v2(lim((t - G.t3) / T.sube, 0, 1)); G.dura = G.t4; G.N = S; return G;
      }
      let tipo = ev.tipo || (ev.ace ? "ace" : s ? (a < .55 ? "red" : "fuera") : E.gol === "est" ? "noLlega" : a < .38 ? "red" : a < .7 || L ? "fuera" : "aire"); if (tipo === "noLlega" && s) tipo = "red"; G.tipo = tipo;
      if (tipo === "ace" || tipo === "aire" || tipo === "noLlega") {
        const A = cuelga(L, E.bx, E.gol), q = lad(L, J[L]) * (E.gol === "rev" ? -1 : 1), B = { x: E.bx + (tipo === "noLlega" ? q * 1.0 : q * .25), z: L ? 27.5 : -4.2, y: tipo === "noLlega" ? .5 : .9 }, v = tramo(A, B, 0); G.t1 = tipo === "ace" ? .06 : T.llega; G.t2 = G.t1; G.t3 = G.t1 + (tipo === "ace" ? .16 : .26); G.ida = t => t < G.t1 ? A : v((t - G.t1) / (G.t3 - G.t1)); G.pasa = G.ida; G.R = A; G.t4 = G.t3 + (tipo === "ace" ? .55 : .5); G.sinGolpe = true;
      } else if (tipo === "red") {
        const y = P0.redMedio * .55, n = { x: mez(G.R.x, s ? -E.sx * 1.6 : 0, .5), z: P0.red - lej * .12, y }, c = { x: n.x - .15, z: n.z - lej * .75, y: 0 }, d = { x: n.x - .25, z: n.z - lej * 1.25, y: 0 }, v1 = tramo(G.R, n, .1), v2 = tramo(n, c, .06), v3 = tramo(c, d, .16); G.t3 = G.t2 + (s ? .22 : .25); G.red = G.t3; G.pasa = t => t < G.t3 ? v1((t - G.t2) / (G.t3 - G.t2)) : t < G.t3 + .2 ? v2((t - G.t3) / .2) : v3(lim((t - G.t3 - .2) / .28, 0, 1)); G.t4 = G.t3 + .55;
      } else {
        const ancho = a * 7 % 1 < .5, sd = G.R.x > 0 ? -1 : 1, z = s ? (L ? 3.9 : 19.9) : ancho ? (L ? 7 : 16.5) : L ? -1.15 : 25.6, n = { x: s ? -E.sx * 2.2 : ancho ? sd * 6.35 : sd * 1.6, z, y: 0 }, c = { x: n.x * 1.12, z: z + lej * 4.5, y: 1.1 }, v1 = tramo(G.R, n, s ? .3 : 1.35), v2 = tramo(n, c, .4); G.bot = n; G.marca = true; G.t3 = G.t2 + (s ? .42 : .58); G.pasa = t => t < G.t3 ? v1((t - G.t2) / (G.t3 - G.t2)) : v2(lim((t - G.t3) / .5, 0, 1)); G.t4 = G.t3 + .52;
      }
      if (ev.fin == null) { G.dura = G.t4 + .22; G.N = alSaque(E.saca, E.sx, 2); }      // primera falta: vuelve a sacar el mismo
      else { const q = ev.ev === "match" ? T.final : T.reac; G.r = G.t4; G.dura = G.t4 + q; G.N = alSaque(ev.saca != null ? ev.saca : ev.ev ? 1 - E.saca : E.saca, ev.ev ? 1 : -E.sx, 1); }
      return G;
    }
    const donde = (G, t) => t < G.t1 ? G.ida(t) : t < G.t2 ? G.R : G.pasa(t);

    // ------- dibujo -------
    const pone = (L, cual, x, sube, giro) => figura(g, C, J[L], cual, x, ZL(L), AG(L), sube, giro);
    function base(zoom, cx, cy, dy) { g.setTransform(1, 0, 0, 1, 0, 0); g.setTransform(zoom, 0, 0, zoom, cx * (1 - zoom), cy * (1 - zoom) + (dy || 0)); g.drawImage(fondo(C, sup), 0, 0); }
    function etiqueta(L, x) { const j = J[L], n = j.nombre || (L ? "" : tx("tu")); if (!n) return; const t = Math.max(11, Math.min(C.h * .032, C.w * .04)), h = 1.8 * C.e(ZL(L)) * AG(L); g.font = t + "px " + LETRA; const w = g.measureText(String(n).toUpperCase()).width, y = L ? C.Y(ZL(L)) - h * .52 : C.Y(ZL(L)) + t * 1.15; if (y > C.h - t * .4) return; cartel(g, C, String(n).toUpperCase(), L ? C.X(x, ZL(L)) + h * .42 + w / 2 : C.X(x, ZL(L)), y, t, L ? "#fff" : "#FFE27A", 1, 0, C.w * .5); }
    /* TIEMPO DETENIDO: la bola flota delante de quien contesta. En el saque, quien saca la bota contra el suelo */
    function pintaEspera(t) {
      mide(); const m = quieto() ? 0 : t, L = E.lado, oy = quieto() ? 0 : Math.max(0, Math.sin(m * 3.1)) * .012; base(1, 0, 0); let p, R, b, dib;
      if (E.fase === "saque") { const mano = deRaq(C, punto(C, J[L], L ? "frente" : "saqA", E.x[L], ZL(L), AG(L), 0, true), ZL(L)), q = m * 1.5 % 1, w = Math.sin(q * Math.PI); b = { x: mano.x, z: mano.z + (L ? -.12 : .12), y: quieto() ? mano.y : mano.y * Math.abs(1 - 2 * q) * .96 + .04 }; if (q > 1) w; }
      else { b = cuelga(L, E.bx, E.gol); b.y += Math.sin(m * 1.7) * .045; b.z += Math.sin(m * .8) * .05; }
      dib = () => { sombraBola(g, C, b); bola(g, C, b, m * .9); }; pone(1, L ? PO[E.gol][1][0] : "rEsp", E.x[1], oy); if (L) dib(); red(g, C, sup); pone(0, L ? "espera" : PO[E.gol][0][0], E.x[0], L ? 0 : oy); if (!L) dib(); p = enPant(C, b); R = radio(C, b.z);
      const v = g.createRadialGradient(p[0], p[1], C.h * .12, p[0], p[1], Math.hypot(C.w, C.h) * .62); v.addColorStop(0, "rgba(6,12,34,0)"); v.addColorStop(1, "rgba(6,12,34,.5)"); g.fillStyle = v; g.fillRect(0, 0, C.w, C.h);
      if (E.fase !== "saque") for (let i = 0; i < 2; i++) { const u = (m * .55 + i * .5) % 1; g.strokeStyle = "rgba(255,255,255," + .7 * (1 - u) + ")"; g.lineWidth = Math.max(1, R * .18); g.beginPath(); g.arc(p[0], p[1], R * (1.5 + 2.6 * u), 0, 7); g.stroke(); } etiqueta(1, E.x[1]); etiqueta(0, E.x[0]);
    }
    /* postura del que pega en el segundo t: [figura, metros que sube] */
    function posePega(G, t) {
      const L = G.L, P = G.P, fin = G.t2 + (G.gol === "est" ? .5 : .46), tr = t - G.t2;
      if (G.sinGolpe) { if (G.tipo === "ace") return [L ? "rEsp" : "espera", t > G.t3 && t < G.t3 + .18 ? Math.sin((t - G.t3) / .18 * Math.PI) * .1 : 0]; if (G.tipo === "aire") return [t < G.t1 - .03 ? P[0] : "aire", 0]; return [t < G.t1 - .05 ? P[0] : L ? "rEstira" : "estira", 0]; }
      if (G.s) { if (t < T.alza) return [P[0], 0]; if (t < G.t1 - .07) return [L ? "rSaqB" : "saqB", 0]; if (tr < .24) return [P[1], G.sube * (t < G.t1 ? lim((t - G.t1 + .07) / .07, 0, 1) : 1 - suave(tr / .24))]; return [L ? "rEsp" : "espera", 0]; }
      if (t < G.t1 - .035 && !G.esp) return [P[0], 0]; if (tr < T.gesto) return [P[1], 0]; if (t < fin) return [P[2], P[2] === "derC" && !L ? Math.sin(lim((tr - T.gesto) / .3, 0, 1) * Math.PI) * .08 : 0]; return [L ? "rEsp" : "espera", 0];
    }
    function pintaGolpe(G, t) {
      mide(); if (G.t0 && t < G.t0) { base(1, 0, 0); pone(1, G.L ? G.P[0] : "rEsp", G.D.x[1]); red(g, C, sup); pone(0, G.L ? "espera" : G.P[0], G.D.x[0]); especial(g, C, J[G.L], t, { ojos: T.ojos, total: T.especial }); return; }
      if (G.r != null && t >= G.r) { reaccion(g, C, J[0], J[1], G.ev, t - G.r); const e = G.ev, k = e.ev === "match" ? "partido" : e.ev === "set" ? "set" : e.ev === "game" ? "juego" : e.ace ? "ace" : e.fin === 0 ? "punto" : "puntoRival"; cartel(g, C, tx(k), C.w * .5, C.h * (C.w > C.h ? .755 : e.fin === 0 ? .36 : .64), Math.min(C.h * .16, C.w * .15), e.fin === 0 ? "#FFD84A" : "#fff", t - G.r - .12); return; }
      const L = G.L, o = 1 - L, f = !!G.ev.fuerte && G.ev.ok, tras = t - G.t1, pega = !G.sinGolpe, imp = enPant(C, G.R), gol = pega && tras >= 0 ? Math.exp(-tras * 9) : 0, zoom = 1 + (G.s ? .05 * suave(t / G.t1) * (1 - suave(tras / .4)) : 0) + (f ? .08 : .045) * gol, tie = pega && tras >= 0 && tras < .3 ? Math.round(C.h * (f ? .012 : .005) * Math.exp(-tras * 10) * (Math.floor(tras * 40) % 2 ? 1 : -1)) : 0;
      base(zoom, imp[0], imp[1], tie); if (f && tras >= 0) { g.fillStyle = "rgba(8,6,30," + .45 * Math.exp(-tras * 3) + ")"; g.fillRect(-C.w, -C.h, C.w * 3, C.h * 3); }
      const b = donde(G, t), pp = posePega(G, t), N = G.N, uP = suave((t - G.t2 - T.gesto) / Math.max(.2, G.t4 - G.t2 - T.gesto)), uO = suave((t - G.t2) / Math.max(.2, G.t4 - G.t2)), ok = G.ev.ok, xP = ok ? mez(G.x, N.x[L], uP) : G.tipo === "noLlega" ? mez(G.x, xPara(L, PO.est[L][1], G.D.bx), suave(t / G.t1)) : G.x, dO = ok ? N.x[o] - G.D.x[o] : 0, xO = G.D.x[o] + dO * uO, corre = ok && Math.abs(dO) > .9 && uO > .05 && uO < .93;
      const cO = !ok ? (o ? "rEsp" : "espera") : uO >= .93 && t > G.t4 - .15 ? PO[N.gol][o][0] : corre && !o && N.gol !== "est" && dO * lad(0, J[0]) > 0 ? "corre" : o ? "rEsp" : "espera", sO = corre ? Math.abs(Math.sin(uO * 9.4)) * .07 : 0, fig = [[], []]; fig[L] = [pp[0], xP, pp[1]]; fig[o] = [cO, xO, sO]; if (cO === "corre" && dO * lad(0, J[0]) < 0) fig[o][0] = "espera";
      const col = []; if (t > G.t2 && !(G.sinGolpe && t > G.t3)) for (let i = 0; i < 13; i++) { const s = t - i * (f ? .016 : .012); if (s < G.t2 - (G.sinGolpe ? .05 : 0)) break; if (s < G.t3 && t > G.t3 + .1) break; col.push(donde(G, s)); }
      const lejos = b.z > P0.red, oculta = G.sinGolpe && t >= G.t3 || G.s && t < T.alza * .2, dib = () => { if (oculta) return; sombraBola(g, C, b); if (col.length > 1) cinta(g, C, col, f); bola(g, C, b, t * 26); }, bt = G.bot ? (t - G.t3) / .34 : -1;
      pone(1, ...fig[1]); if (G.bot && G.bot.z > P0.red) bote(g, C, G.bot, bt, sup); if (lejos) dib(); red(g, C, sup, G.red && t > G.red ? Math.exp(-(t - G.red) * 7) * Math.sin((t - G.red) * 45) : 0); if (G.bot && G.bot.z < P0.red) bote(g, C, G.bot, bt, sup); if (!lejos && L) dib(); pone(0, ...fig[0]); if (!lejos && !L) dib();
      if (pega && tras >= 0) { const h = 1.8 * C.e(ZL(L)) * AG(L); impacto(g, imp[0], imp[1], h * (f ? .36 : .22), (tras - .03) / (f ? .3 : .17), f); if (!L || f) lineasVel(g, C, imp[0], imp[1], (f ? .85 : .5) * lim(1 - tras / (f ? .5 : .24), 0, 1), Math.floor(t * 24), f ? "#FFF1C2" : "#fff"); if (t < G.t2 && tras < .045) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "rgba(255,255,255," + (f ? .55 : .28) + ")"; g.fillRect(0, 0, C.w, C.h); } }
      // lo que dice el cartel de cada fallo
      g.setTransform(1, 0, 0, 1, 0, 0); const tm = Math.min(C.h * .13, C.w * .13);
      if (G.marca && t > G.t3) { const X = C.X(G.bot.x, G.bot.z), Y = C.Y(G.bot.z), R = radio(C, G.bot.z) * 2.6, u = Math.min(1, (t - G.t3) / .12); g.strokeStyle = "#FF3B30"; g.lineWidth = Math.max(2, R * .22); g.beginPath(); g.ellipse(X, Y, R * mez(2, 1, u), R * .45 * mez(2, 1, u), 0, 0, 7); g.stroke(); }
      if (!ok && !G.sinGolpe && t > G.t3 + .05) cartel(g, C, tx(G.ev.df ? "doble" : G.s ? "falta" : G.tipo === "red" ? "red" : "fuera"), C.w > C.h ? C.w * (C.X(fig[0][1], Z.yo) > C.w * .5 ? .23 : .77) : C.w * .5, C.h * (C.w > C.h ? .66 : .535), tm, "#fff", t - G.t3 - .05, null, C.w * (C.w > C.h ? .4 : .9));
      if (G.tipo === "ace") { lineasVel(g, C, C.X(G.D.bx, ZL(L)), C.Y(ZL(L)) - C.h * .1, .6 * lim(1 - (t - G.t1) / .3, 0, 1), Math.floor(t * 24)); if (t > G.t3) { const h = 1.8 * C.e(ZL(L)) * AG(L); cartel(g, C, "!", C.X(xP, ZL(L)) + h * .22, C.Y(ZL(L)) - h * 1.05, h * .34, "#FFD84A", t - G.t3, .12); } }
      if (G.tipo === "aire" && t > G.t1 + .05) { const h = 1.8 * C.e(ZL(L)) * AG(L), u = lim((t - G.t1) / .22, 0, 1), s = lad(L, J[L]); g.strokeStyle = "rgba(255,255,255," + .8 * (1 - lim((t - G.t1 - .1) / .3, 0, 1)) + ")"; g.lineWidth = h * .05; g.lineCap = "round"; g.beginPath(); const a0 = s > 0 ? 2.2 : .94; g.arc(C.X(xP, ZL(L)), C.Y(ZL(L)) - h * .62, h * .62, s > 0 ? a0 - u * 3 : a0, s > 0 ? a0 : a0 + u * 3); g.stroke(); }
    }

    function pinta() { if (!E || !viva) return; mide(); g.setTransform(1, 0, 0, 1, 0, 0); if (fi) { const v = quieto() ? .9 : fi.t; reaccion(g, C, J[0], J[1], fi.ev, v); } else if (ac) pintaGolpe(ac.G, ac.t); else pintaEspera(reloj); }
    // sonidos: [segundo, clave, lado]
    function sones(G) { const S = [], e = G.ev, L = G.L; if (G.esp) S.push([0, "filo", L]); if (!G.sinGolpe) S.push([G.esp ? G.t0 - .2 : G.t1, e.fuerte && e.ok ? "golpazo" : G.s ? "saque" : "golpe", L]); if (G.sinGolpe) S.push([G.t1, "aire", L]); if (e.ok) S.push([G.t3, "bote", 1 - L]); else if (G.tipo === "red") S.push([G.t3, "red", L]); else if (G.bot) S.push([G.t3, "bote", 1 - L]); if (!e.ok && e.fin == null) S.push([G.t3 + .05, "uuuh"]); if (G.r != null) S.push([G.r, e.fin === 0 ? "vitores" : "uuuh"]); return S.sort((a, b) => a[0] - b[0]); }
    function sigue() { if (ac || !cola.length || !viva) return; const q = cola.shift(), ev = q.ev; mide(); if (!E) E = alSaque(ev.quien, 1, 1); if (E.lado !== ev.quien) E = alPeloteo(ev.quien, ev.quien ? -.6 : .9); const G = guion(ev); if (q.saca != null && G.r != null) { G.N.saca = q.saca; G.N = alSaque(q.saca, G.N.sx, 1); }
      if (quieto()) { ac = { G, t: G.r != null ? G.r + .6 : G.ev.ok ? G.t1 + .02 : G.t3 + .3, ok: q.ok }; pinta(); const yo = ac; setTimeout(() => { if (!viva || ac !== yo) return; ac = null; E = G.N; reloj = 0; pinta(); q.ok(); sigue(); }, 900); return; } ac = { G, t: 0, ok: q.ok, S: sones(G) }; }
    function late(ts) {
      if (!viva || duerme && !ac && !cola.length) { raf = 0; ult = 0; return; } const d = Math.min(.05, (ts - (ult || ts)) / 1000) / (op.lento ? op.lento() : 1); ult = ts; reloj += d; if (fi) fi.t += d; if (op.fps) op.fps(ts);
      if (ac && ac.S) { ac.t = Math.min(ac.G.dura, ac.t + d * (1 + Math.min(1.2, cola.length * .9))); while (ac.S.length && ac.S[0][0] <= ac.t) { const s = ac.S.shift(); son(s[1], s[2]); } if (ac.t >= ac.G.dura) { const q = ac; ac = null; E = q.G.N; reloj = 0; q.ok(); sigue(); } }
      pinta(); raf = requestAnimationFrame(late);
    }
    /* viste las hojas poco a poco, para que no haya tirones la primera vez que sale cada postura */
    let prep = 0; function prepara() { const n = ++prep, L = []; for (const h of ["saque", "derecha", "reves", "apuros", "modelo", "rival", "rivalfin", "rivalsaque", "reacciones", "grito"]) for (const j of J) if (j) L.push([j, h]); (function uno() { if (!viva || n !== prep || !L.length) return; const [j, h] = L.shift(); viste(j, h); setTimeout(uno, 30); })(); }
    function pon(d) { d = d || {}; const cambia = d.yo || d.ri; if (d.yo) J[0] = d.yo; if (d.ri) J[1] = d.ri; if (d.sup) sup = d.sup; if (!J[0] || !J[1]) return; mide(); if (d.saca != null) E = alSaque(d.saca, d.sx || 1, d.sv || 1); else if (d.lado != null) E = alPeloteo(d.lado, d.bx != null ? d.bx : -1.2, d.gol); else if (!E) E = alSaque(0, 1, 1); else if (!ac) E = E.fase === "saque" ? alSaque(E.saca, E.sx, E.sv) : alPeloteo(E.lado, E.bx, null, E.esp, E.x[1 - E.lado]); if (cambia || !prep) prepara(); if (!raf) raf = requestAnimationFrame(late); pinta(); }
    const despierta = () => { if (!raf && viva) { ult = 0; raf = requestAnimationFrame(late); } };
    const hace = ev => new Promise(ok => { fi = null; cola.push({ ev, ok }); sigue(); despierta(); });
    /* deja la jugada donde tenía que acabar, sin esperar más */
    function corta() { const q = ac; ac = null; const L = cola.splice(0); if (q) { E = q.G.N; q.ok(); } L.forEach(x => x.ok()); reloj = 0; pinta(); }
    /* escondida no gasta batería: se para en cuanto acaba lo que esté haciendo */
    function pausa(v) { duerme = !!v; if (!v) { despierta(); pinta(); } }
    /* pantalla final: quien ha ganado, con los brazos en alto, y el otro. q = 0 yo | 1 el rival */
    function celebra(q) { corta(); fi = { ev: { fin: q, ev: "match" }, t: 0 }; despierta(); pinta(); }
    /* quién saca el punto siguiente. Si hay una jugada en marcha, se apunta para cuando acabe */
    function saca(q) { if (cola.length) cola[cola.length - 1].saca = q; else if (ac && ac.G.r != null) ac.G.N = alSaque(q, ac.G.N.sx, 1); else if (!ac) { E = alSaque(q, E ? E.sx : 1, 1); pinta(); } }
    const ro = window.ResizeObserver ? new ResizeObserver(() => { if (!E || !viva) return; const w = cv.width, h = cv.height; mide(); if (cv.width !== w || cv.height !== h) { if (!ac) pon({}); else pinta(); } }) : null; if (ro) ro.observe(el);
    return { pon, hace, saca, corta, pausa, celebra, fin() { viva = false; cancelAnimationFrame(raf); if (ro) ro.disconnect(); cola.length = 0; if (ac) ac.ok(); ac = null; el.replaceChildren(); }, get libre() { return !ac && !cola.length; }, get estado() { return E; },
      prueba(ev, u, d) { pon(d); cancelAnimationFrame(raf); raf = 1; const G = guion(ev); g.setTransform(1, 0, 0, 1, 0, 0); pintaGolpe(G, u * G.dura); return G.dura; }, mira(d, t) { pon(d); cancelAnimationFrame(raf); raf = 1; pintaEspera(t || 0); } };
  }
  /* SONIDOS hechos con Web Audio; solo los del público son archivos. op = { activo(), vol(), vitores, uuuh } (direcciones) → son(clave, lado) */
  function sonidos(op) {
    let X = null; const B = {}, pide = {}; const abre = () => { if (!X) try { X = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } if (X.state === "suspended") X.resume(); return X; };
    const trae = k => pide[k] || (pide[k] = op[k] ? fetch(op[k]).then(r => r.arrayBuffer()).then(b => X.decodeAudioData(b)).then(b => { B[k] = b; }).catch(() => {}) : Promise.resolve());
    const tono = (t, f0, f1, d, v, tipo) => { const o = X.createOscillator(), h = X.createGain(); o.type = tipo || "triangle"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); h.gain.setValueAtTime(v, t); h.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(h).connect(X.destination); o.start(t); o.stop(t + d + .02); };
    const ruido = (t, d, f, q, v, sube) => { const n = Math.floor(X.sampleRate * d), b = X.createBuffer(1, n, X.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (sube ? Math.sin(i / n * Math.PI) : Math.pow(1 - i / n, 5)); const s = X.createBufferSource(), h = X.createGain(), c = X.createBiquadFilter(); c.type = "bandpass"; c.Q.value = q; c.frequency.setValueAtTime(f, t); if (sube) c.frequency.exponentialRampToValueAtTime(f * sube, t + d); h.gain.value = v; s.buffer = b; s.connect(c).connect(h).connect(X.destination); s.start(t); };
    const son = (k, lado) => {
      if (op.activo && !op.activo() || !abre()) return; const t = X.currentTime, v = (op.vol ? op.vol() : 1) * (lado ? .5 : 1);
      if (k === "golpe") { tono(t, 430, 150, .09, .5 * v); ruido(t, .05, 1700, .8, .8 * v); } else if (k === "saque") { tono(t, 520, 140, .1, .6 * v); ruido(t, .06, 2100, .8, 1 * v); } else if (k === "golpazo") { tono(t, 300, 60, .2, .85 * v); ruido(t, .09, 1300, .6, 1.3 * v); }
      else if (k === "bote") { tono(t, 210, 90, .05, .2 * v); ruido(t, .03, 700, .8, .25 * v); } else if (k === "red") { ruido(t, .16, 420, .7, .8 * v); tono(t, 130, 70, .12, .25 * v); } else if (k === "aire") ruido(t, .22, 500, 1.2, .5 * v, 3.2); else if (k === "filo") { ruido(t, .3, 900, 2, .5 * v, 5); tono(t + .2, 1900, 2600, .28, .1 * v, "sine"); }
      else if (op[k]) trae(k).then(() => { if (!B[k]) return; const s = X.createBufferSource(), h = X.createGain(); h.gain.value = .8 * (op.vol ? op.vol() : 1); s.buffer = B[k]; s.connect(h).connect(X.destination); s.start(); });
    };
    son.prepara = () => { if (abre()) { trae("vitores"); trae("uuuh"); } }; return son;
  }
  /* lo mismo que devolvía ARJ.pistaTenis: golpe(ev) · libre() · saca(quién) · rival(jugador) · fin() */
  function pista(el, yo, ri, op) { const e = escena(el, Object.assign({}, op, { yo, ri })); e.pon({}); return { sc: e, golpe: ev => e.hace(ev), libre: () => e.libre, saca: q => e.saca(q), rival: j => e.pon({ ri: j }), pon: d => e.pon(d), corta: () => e.corta(), pausa: v => e.pausa(v), celebra: q => e.celebra(q), fin: () => e.fin() }; }
  /* el jugador de pie, de frente, para elegir chica o chico */
  function retrato(cv, j) { const g = cv.getContext("2d"), f = datos(j, "frente"), c = viste(j, f.hoja); if (!c) return; const k = Math.min(cv.height * .96 / (f.pies - f.arriba), cv.width * .98 / (f.x1 - f.x0)); g.clearRect(0, 0, cv.width, cv.height); g.save(); g.translate(cv.width / 2, cv.height * .98); g.scale(zurda(j) ? -1 : 1, 1); g.imageSmoothingQuality = "high"; g.drawImage(c, f.x0, 0, f.x1 - f.x0, c.height, -(f.x1 - f.x0) / 2 * k, -f.pies * k, (f.x1 - f.x0) * k, c.height * k); g.restore(); }
  const HOJAS = Object.keys(M).concat("grada");
  window.TCINE = { HOJAS, SUP, T, retrato, carga, escena, pista, sonidos };
})();
