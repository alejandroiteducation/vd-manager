/* VD Manager · ✂ Encuadre de imágenes (13.0). index.html lo arranca con VDFrame(VDM) → window.FRAME.
   fr = { ar: "orig" | "sq" | "r43" | "r169",  marco (orig = la imagen entera, sin recorte)
          fit: "contain" | "cover",            Encajar (se ve entera) / Rellenar (llena el marco y recorta)
          z: 0.5–3, x: 0–1, y: 0–1,            zoom y posición (0 = izquierda/arriba, 1 = derecha/abajo)
          bg: "white" | "transparent" | "edge" } fondo del hueco (blanco, transparente o el color del borde de la imagen)
   Automático: imágenes del vocabulario = Original (nunca se corta); avatares = Cuadrado + Rellenar centrado. */
window.VDFrame = function (V) {
  "use strict";
  const { esc, t } = V;
  const RATIO = { sq: 1, r43: 4 / 3, r169: 16 / 9 };
  const DEF = { ar: "orig", fit: "contain", z: 1, x: .5, y: .5, bg: "white" };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function auto(src, purpose) { return purpose === "avatar" ? { ar: "sq", fit: "cover", z: 1, x: .5, y: .5, bg: "edge" } : { ...DEF }; }
  const edgeMemo = new WeakMap();
  /* color medio del borde (para rellenar el hueco sin que se note) */
  function edgeColor(src) {
    if (edgeMemo.has(src)) return edgeMemo.get(src);
    const n = 32, c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(src, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data; let r = 0, g = 0, b = 0, k = 0;
    for (let i = 0; i < n; i++) for (const [px, py] of [[i, 0], [i, n - 1], [0, i], [n - 1, i]]) { const o = (py * n + px) * 4; if (d[o + 3] < 30) continue; r += d[o]; g += d[o + 1]; b += d[o + 2]; k++; }
    const col = k ? `rgb(${Math.round(r / k)},${Math.round(g / k)},${Math.round(b / k)})` : "#ffffff"; edgeMemo.set(src, col); return col;
  }
  function size(src, fr, maxSide) {
    const w = src.width, h = src.height;
    if (fr.ar === "orig" || !RATIO[fr.ar]) { const s = Math.min(1, maxSide / Math.max(w, h)); return { W: Math.max(1, Math.round(w * s)), H: Math.max(1, Math.round(h * s)) }; }
    const cap = Math.max(16, Math.min(maxSide, Math.max(w, h))), r = RATIO[fr.ar];
    return r >= 1 ? { W: cap, H: Math.round(cap / r) } : { W: Math.round(cap * r), H: cap };
  }
  /* dibuja la imagen encuadrada; opaque = sin transparencia (JPEG) */
  function render(src, fr0, maxSide, opaque) {
    const fr = { ...DEF, ...(fr0 || {}) }, { W, H } = size(src, fr, maxSide);
    const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); x.imageSmoothingQuality = "high";
    if (fr.ar === "orig" || !RATIO[fr.ar]) { if (opaque) { x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); } x.drawImage(src, 0, 0, W, H); return c; }
    const bg = fr.bg === "edge" ? edgeColor(src) : fr.bg === "transparent" && !opaque ? "" : "#fff";
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, H); }
    const s0 = fr.fit === "cover" ? Math.max(W / src.width, H / src.height) : Math.min(W / src.width, H / src.height);
    const s = s0 * clamp(+fr.z || 1, .5, 3), dw = src.width * s, dh = src.height * s;
    x.drawImage(src, (W - dw) * clamp(fr.x ?? .5, 0, 1), (H - dh) * clamp(fr.y ?? .5, 0, 1), dw, dh);
    return c;
  }
  /* miniatura cuadrada (la imagen encuadrada, entera, sobre fondo de cuadros) */
  function thumb(src, fr, side) {
    const c = document.createElement("canvas"); c.width = c.height = side; c.className = "frthumb"; const x = c.getContext("2d");
    const r = render(src, fr, side * 2), s = Math.min(side / r.width, side / r.height), w = r.width * s, h = r.height * s;
    x.drawImage(r, (side - w) / 2, (side - h) / 2, w, h); return c;
  }
  const lbl = { orig: "frOrig", sq: "frSq", r43: "fr43", r169: "fr169", contain: "frContain", cover: "frCover", white: "frWhite", transparent: "frTransp", edge: "frEdge" };
  /* editor: devuelve el nuevo fr o null (cancelar). opts: {purpose: "img"|"avatar", name, circle} */
  function open(src, fr0, opts = {}) {
    return new Promise(res => {
      const av = opts.purpose === "avatar", A0 = auto(src, opts.purpose);
      let fr = { ...A0, ...(fr0 || {}) }; if (av) fr.ar = "sq";
      const ov = document.createElement("div"); ov.className = "frov";
      const seg = (k, vals) => `<div class="frseg" data-k="${k}">${vals.map(v => `<button type="button" data-v="${v}">${esc(t(lbl[v]))}</button>`).join("")}</div>`;
      ov.innerHTML = `<div class="frbox" role="dialog" aria-modal="true"><button class="xbtn" data-fx="cancel" aria-label="${esc(t("close"))}">✕</button>
        <h2>✂ ${esc(t("frTitle"))}</h2><p class="muted" style="margin:0 0 8px;font-size:var(--t14)">${esc(opts.name || "")} · ${src.width}×${src.height}</p>
        <div class="frstage${av || opts.circle ? " circ" : ""}"><span class="frwrap"><canvas id="frCv"></canvas><i class="frmask"></i></span></div>
        <p class="muted frhelp">${esc(t("frHelp"))}</p>
        ${av ? "" : `<div class="frrow"><b>${esc(t("frFrame"))}</b>${seg("ar", ["orig", "sq", "r43", "r169"])}</div>`}
        <div class="frrow frfit"><b>${esc(t("frFit"))}</b>${seg("fit", ["contain", "cover"])}</div>
        <div class="frrow frfit"><b>${esc(t("frZoom"))}</b><input type="range" id="frZ" min="0.5" max="3" step="0.01"><span id="frZv"></span></div>
        <div class="frrow frfit"><b>${esc(t("frBg"))}</b>${seg("bg", ["white", "transparent", "edge"])}</div>
        <div class="mbtns"><button class="btn small" data-fx="auto">↺ ${esc(t("frAuto"))}</button><button class="btn small" data-fx="cancel">${esc(t("cancel"))}</button><button class="btn small acc" data-fx="ok" id="frOk">${esc(t("ok"))}</button></div></div>`;
      document.body.append(ov);
      const cv = ov.querySelector("#frCv"), z = ov.querySelector("#frZ");
      const draw = () => {
        const framed = fr.ar !== "orig";
        ov.querySelectorAll(".frfit").forEach(e => e.classList.toggle("off", !framed));
        ov.querySelectorAll(".frseg").forEach(sg => sg.querySelectorAll("button").forEach(b => b.classList.toggle("on", fr[sg.dataset.k] === b.dataset.v)));
        z.value = fr.z; ov.querySelector("#frZv").textContent = Math.round(fr.z * 100) + " %";
        const r = render(src, fr, 640); cv.width = r.width; cv.height = r.height; cv.getContext("2d").drawImage(r, 0, 0);
        cv.style.aspectRatio = r.width + " / " + r.height; cv.classList.toggle("move", framed);
      };
      const finish = v => { document.removeEventListener("keydown", key, true); ov.remove(); res(v); };
      const key = e => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); finish(null); } else if (e.key === "Enter" && e.target.tagName !== "BUTTON") { e.stopPropagation(); e.preventDefault(); finish({ ...fr }); } };
      document.addEventListener("keydown", key, true);
      ov.addEventListener("click", e => {
        const b = e.target.closest(".frseg button"); if (b) { const k = b.closest(".frseg").dataset.k; fr[k] = b.dataset.v; if (k === "ar" || k === "fit") { fr.z = 1; fr.x = fr.y = .5; } draw(); return; }
        const f = e.target.closest("[data-fx]"); if (!f) return;
        if (f.dataset.fx === "auto") { fr = { ...A0 }; draw(); } else finish(f.dataset.fx === "ok" ? { ...fr } : null);
      });
      z.oninput = () => { fr.z = +z.value; draw(); };
      /* arrastrar = mover; rueda o pellizco = zoom */
      const pts = new Map(); let pinch = 0, z0 = 1;
      const move = (dx, dy) => {
        const sc = cv.width / cv.clientWidth, { W, H } = size(src, fr, 640);
        const s0 = fr.fit === "cover" ? Math.max(W / src.width, H / src.height) : Math.min(W / src.width, H / src.height), s = s0 * fr.z;
        const fx = W - src.width * s, fy = H - src.height * s;
        if (Math.abs(fx) > .5) fr.x = clamp(fr.x + dx * sc / fx, 0, 1); if (Math.abs(fy) > .5) fr.y = clamp(fr.y + dy * sc / fy, 0, 1);
      };
      cv.addEventListener("pointerdown", e => { if (fr.ar === "orig") return; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = fr.z; } });
      cv.addEventListener("pointermove", e => {
        if (!pts.has(e.pointerId)) return; const [px, py] = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; fr.z = clamp(z0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch, .5, 3); }
        else move(e.clientX - px, e.clientY - py);
        draw();
      });
      const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
      cv.addEventListener("wheel", e => { if (fr.ar === "orig") return; e.preventDefault(); fr.z = clamp(fr.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), .5, 3); draw(); }, { passive: false });
      draw(); setTimeout(() => ov.querySelector("#frOk").focus(), 30);
    });
  }
  const label = fr => !fr || fr.ar === "orig" ? t("frOrig") : t(lbl[fr.ar]) + " · " + t(lbl[fr.fit] || "frContain");
  return { auto, render, thumb, open, edgeColor, label, DEF };
};
