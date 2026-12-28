/* VD Manager · v0.46 · ⚽ Sonidos del fútbol (juego nuevo y Tanda de penaltis). Una sola global: window.FUTSON. El público son las dos grabaciones del 🏀; lo demás se hace con código.
   const son = FUTSON({ activo: () => true, vol: () => 1, publico: { vitores: "vitores.mp3", uuuh: "uuuh.mp3" } });
   son("prepara")  al primer toque: deja cargado el público · son(clave)  las que pide FUT.escena, más bocina (pitido final) y cofre */
window.FUTSON = function (op) {
  "use strict";
  op = op || {}; let ax = null, gente = null, suena = null, ruido = null;
  const V = () => { const v = op.vol ? +op.vol() : 1; return v >= 0 ? Math.min(1, v) : 1; }, ac = () => { try { ax = ax || new (window.AudioContext || window.webkitAudioContext)(); if (ax.state === "suspended") ax.resume(); return ax; } catch (e) { return null; } };
  function prepara() {
    const P = op.publico || {}, a = ac(); if (!a) return Promise.resolve({});
    if (!gente) gente = Promise.all(Object.keys(P).map(k => fetch(P[k]).then(r => r.arrayBuffer()).then(b => a.decodeAudioData(b)).then(b => [k, b]).catch(() => [k, null]))).then(L => Object.fromEntries(L));
    return gente;
  }
  /* un solo público a la vez: el nuevo apaga al anterior */
  function grita(k, v, si_no) {
    const a = ac(); if (!a) return; const pide = a.currentTime;
    prepara().then(B => {
      if (a.currentTime - pide > .6) return; if (!B[k]) { if (si_no) si_no(); return; } if (suena) try { suena.g.gain.setTargetAtTime(.0001, a.currentTime, .06); suena.s.stop(a.currentTime + .4); } catch (e) { /* ya había acabado */ }
      const s = a.createBufferSource(), g = a.createGain(); s.buffer = B[k]; g.gain.value = Math.max(.0001, v * V()); s.connect(g).connect(a.destination); s.start(); suena = { s, g };
    });
  }
  function tono(f0, f1, d, v, tipo, r) { const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (r || 0); o.type = tipo || "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(Math.max(.0001, v * V()), t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .02); }
  function soplo(f0, f1, d, v, q, sube) {
    const a = ac(); if (!a) return; if (!ruido) { ruido = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const x = ruido.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime, w = Math.max(.0002, v * V()); s.buffer = ruido; s.loop = true; f.type = "bandpass"; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(sube ? .0001 : w, t); if (sube) g.gain.exponentialRampToValueAtTime(w, t + sube); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + d + .02);
  }
  const pito = (r, d) => { tono(2350, 2300, d, .1, "square", r); tono(2440, 2390, d, .08, "square", r); };
  const SON = {
    prepara, paso: () => soplo(380, 140, .09, .25, 1), chut: () => { tono(190, 42, .22, .7); soplo(1900, 260, .13, .55, .7); }, vuela: () => soplo(500, 2600, .42, .3, 1.4), red: () => { soplo(4200, 1100, .3, .32, .8); tono(120, 60, .12, .25); },
    gol: () => { grita("vitores", .7, () => soplo(620, 900, 1.5, .55, .5, .18)); [523, 659, 784, 1047].forEach((f, i) => tono(f, f, .26, .1, "triangle", .1 + i * .1)); },
    toque: () => { tono(260, 90, .1, .4); soplo(1500, 500, .06, .3, .8); }, salto: () => soplo(300, 1300, .24, .3, 1.2), roce: () => soplo(1400, 300, .4, .4, .7), golpe: () => { tono(140, 38, .25, .7); soplo(900, 160, .16, .6, .8); }, para: () => { tono(210, 60, .18, .7); soplo(2600, 700, .12, .5, .8); },
    silbato: () => { pito(0, .12); pito(.16, .42); }, tension: () => { tono(82, 78, .5, .4, "sawtooth"); tono(164, 150, .4, .12, "square"); }, bien: () => [659, 988].forEach((f, i) => tono(f, f, .2, .14, "triangle", i * .1)), tarjeta: () => { tono(740, 740, .1, .22, "square"); tono(1110, 1110, .3, .2, "square", .09); soplo(2400, 900, .2, .4, .9); },
    mal: () => { grita("uuuh", .7); [392, 370, 349, 262].forEach((f, i) => tono(f, f * .97, i === 3 ? .5 : .2, .09, "sawtooth", i * .17)); }, tic: () => tono(1500, 1480, .05, .1, "square"),
    bocina: () => { pito(0, .3); pito(.42, .3); pito(.84, .9); }, cofre: () => { tono(1319, 1319, .09, .1, "square"); tono(1760, 1760, .3, .09, "triangle", .09); }
  };
  const son = k => { if (op.activo && !op.activo()) return; try { if (SON[k]) SON[k](); } catch (e) { /* sin sonido */ } };
  son.claves = Object.keys(SON); return son;
};
