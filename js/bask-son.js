/* Sonidos del baloncesto. Una sola global: window.BASKSON. El público son dos grabaciones; lo demás se hace con código.
   const son = BASKSON({ activo: () => true, vol: () => 1, publico: { vitores: "vitores.mp3", uuuh: "uuuh.mp3" } });   // vol, de 0 a 1
   son("prepara");                                              // al primer toque: deja cargado el público
   son(clave);                                                  // las claves que pide BASK.escena y BASK.cofres */
window.BASKSON = function (op) {
  "use strict";
  op = op || {};
  let ax = null, ruido = null, gente = null, suena = null;
  const V = function () { const v = op.vol ? +op.vol() : 1; return v >= 0 ? Math.min(1, v) : 1; };
  const ac = function () { try { ax = ax || new (window.AudioContext || window.webkitAudioContext)(); if (ax.state === "suspended") ax.resume(); return ax; } catch (e) { return null; } };
  const dado = function (s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const blanco = function (c, seg, r) { const b = c.createBuffer(1, Math.ceil(c.sampleRate * seg), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return b; };

  // ---------- el público: dos grabaciones cortas (op.publico = { vitores: dirección, uuuh: dirección }) ----------
  function prepara() {
    const P = op.publico || {}, a = ac(); if (!a) return Promise.resolve({});
    if (!gente) gente = Promise.all(Object.keys(P).map(function (k) { return fetch(P[k]).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return a.decodeAudioData(b); }).then(function (b) { return [k, b]; }).catch(function () { return [k, null]; }); }))
      .then(function (L) { const o = {}; L.forEach(function (x) { o[x[0]] = x[1]; }); return o; });
    return gente;
  }
  function grita(k, v) {                              // un solo público a la vez: el nuevo apaga al anterior
    const a = ac(); if (!a) return;
    const pide = a.currentTime;
    prepara().then(function (B) {
      if (!B[k] || a.currentTime - pide > 0.6) return;
      if (suena) try { suena.g.gain.cancelScheduledValues(a.currentTime); suena.g.gain.setTargetAtTime(0.0001, a.currentTime, 0.06); suena.s.stop(a.currentTime + 0.4); } catch (e) { /* ya había acabado */ }
      const s = a.createBufferSource(), g = a.createGain(); s.buffer = B[k]; g.gain.value = Math.max(0.0001, v * V()); s.connect(g); g.connect(a.destination); s.start(); suena = { s: s, g: g };
    });
  }

  // ---------- efectos cortos ----------
  function tono(f, d, o) {
    o = o || {}; const a = ac(); if (!a) return; const t = a.currentTime + (o.en || 0), os = a.createOscillator(), g = a.createGain(), v = Math.max(0.0001, (o.v || 0.14) * V());
    os.type = o.t || "triangle"; os.frequency.setValueAtTime(f, t); if (o.a) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.a), t + d);
    g.gain.setValueAtTime(v, t); if (o.fijo) { g.gain.setValueAtTime(v, t + d * 0.9); g.gain.linearRampToValueAtTime(0.0001, t + d); } else g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    os.connect(g); g.connect(a.destination); os.start(t); os.stop(t + d + 0.02);
  }
  function soplo(d, o) {
    o = o || {}; const a = ac(); if (!a) return; if (!ruido) ruido = blanco(a, 2, dado(3));
    const t = a.currentTime + (o.en || 0), s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = ruido; s.loop = true; f.type = "bandpass"; f.frequency.setValueAtTime(o.f || 900, t); if (o.a) f.frequency.exponentialRampToValueAtTime(o.a, t + d); f.Q.value = o.q || 0.8;
    g.gain.setValueAtTime(Math.max(0.0001, (o.v || 0.2) * V()), t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + d + 0.02);
  }
  const SON = {
    prepara: function () { ac(); prepara(); },
    salto: function () { soplo(0.06, { f: 420, v: 0.14 }); tono(170, 0.1, { a: 260, v: 0.05 }); },
    tiro: function () { soplo(0.24, { f: 900, a: 2400, v: 0.26 }); },
    pase: function () { soplo(0.14, { f: 1500, a: 700, v: 0.18 }); tono(210, 0.07, { t: "sine", a: 120, v: 0.16 }); },
    canasta: function () { soplo(0.42, { f: 5200, a: 1500, q: 1.2, v: 0.42 }); },
    golpe: function () { tono(100, 0.22, { t: "sine", a: 42, v: 0.45 }); soplo(0.14, { f: 420, v: 0.32 }); },
    aro: function () { tono(540, 0.3, { t: "square", v: 0.05 }); tono(330, 0.2, { en: 0.05, v: 0.12 }); },
    robo: function () { soplo(0.12, { f: 1900, v: 0.3 }); tono(420, 0.16, { a: 880, v: 0.13 }); },
    tapon: function () { soplo(0.35, { f: 1400, a: 120, q: 0.4, v: 0.42 }); tono(90, 0.22, { t: "sine", a: 40, v: 0.42 }); },
    silbato: function () { [0, 0.19].forEach(function (en, i) { for (let k = 0; k < (i ? 9 : 4); k++) tono(k % 2 ? 2450 : 2280, 0.034, { en: en + k * 0.034, t: "square", v: 0.06, fijo: 1 }); }); },
    fallo: function () { tono(540, 0.22, { t: "square", v: 0.04 }); tono(330, 0.2, { en: 0.05, v: 0.1 }); },
    tic: function () { tono(1500, 0.05, { t: "square", v: 0.07 }); },
    bocina: function () { [[233, 0.12], [235.5, 0.1], [311, 0.09], [466, 0.05], [117, 0.09]].forEach(function (q) { tono(q[0], 1.05, { t: "sawtooth", v: q[1], fijo: 1 }); }); soplo(0.5, { f: 700, v: 0.06 }); },
    cofre: function () { tono(1319, 0.09, { v: 0.1, t: "square" }); tono(1760, 0.3, { en: 0.09, v: 0.09 }); },
    vitores: function () { grita("vitores", 0.7); },
    uuuh: function () { grita("uuuh", 0.75); }
  };
  const son = function (k) { if (op.activo && !op.activo()) return; try { if (SON[k]) SON[k](); } catch (e) { /* sin sonido */ } };
  son.claves = Object.keys(SON);
  return son;
};
