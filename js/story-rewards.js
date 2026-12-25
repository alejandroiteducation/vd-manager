/* VD Manager · Historia (Fase 12D) · recompensas sin interfaz: XP y nivel, monedas, insignias, tienda, avatar por capas, racha, repaso espaciado.
   Datos del alumno (stp/{sid}):
     me                      perfil común a todas las historias {xp, coins, inv:{pieza:true}, avx:{bg, fr, acc}, badges:{id: fecha}}
     {t}_{stId}/rv/{clave}   repaso (cajas de Leitner) {b: caja 1–5, due: cuándo toca, w: mundo}
     {t}_{stId}/me/streak    racha {d: último día, c: días seguidos, wk: semana, wn: lecciones esa semana, wc: semanas seguidas}
   Cromos: album/{sid}/st_{stId}_{wId} {m:{name, n}, c:{palabra:{r, n, w, im, at}}} (el álbum de la Fase 5D). */
window.VDRewards = (function () {
  "use strict";
  const vals = o => Array.isArray(o) ? o.filter(x => x != null) : o && typeof o === "object" ? Object.values(o) : [];
  /* ---------- XP y nivel: nivel L desde 50·L·(L−1) XP (0, 100, 300, 600, 1000…) ---------- */
  const levelOf = xp => { let L = 1; while (50 * L * (L + 1) <= (xp || 0)) L++; return L; };
  const levelSpan = xp => { const L = levelOf(xp), a = 50 * L * (L - 1), b = 50 * L * (L + 1); return { L, a, b, pct: Math.round(100 * ((xp || 0) - a) / (b - a)) }; };
  /* lo que da un resultado: estrellas nuevas (10 XP y 5 monedas por estrella ganada), práctica (+3 XP) y jefe vencido por primera vez (+50 XP, +50 monedas) */
  function gain(prevS, newS, kind, firstBoss) {
    const up = Math.max(0, (newS || 0) - (prevS || 0)); let xp = up * 10 + (newS > 0 ? 3 : 0), coins = up * 5;
    if (kind === "boss" && firstBoss) { xp += 50; coins += 50; }
    return { xp, coins };
  }
  /* ---------- piezas del avatar y tienda ---------- */
  const SHOP = {
    bg: [["b0", "#24365f", 0], ["b1", "#2ec4b6", 30], ["b2", "#ef476f", 30], ["b3", "#ffd166", 40], ["b4", "#9b5de5", 40], ["b5", "linear-gradient(135deg,#4d96ff,#06d6a0)", 60], ["b6", "linear-gradient(135deg,#f72585,#ffbe0b)", 80]],
    fr: [["f0", "none", 0], ["f1", "#a8b3cf", 30], ["f2", "#2ec4b6", 40], ["f3", "#c0c0c0", 60], ["f4", "#ffd166", 0, "boss1"], ["f5", "#ff006e", 90]],
    acc: [["a0", "", 0], ["a1", "🧢", 40], ["a2", "🎀", 40], ["a3", "🕶", 60], ["a4", "🎧", 60], ["a5", "🌸", 50], ["a6", "🎩", 90], ["a7", "⭐", 80], ["a8", "👑", 0, "lvl5"]]
  };
  const ITEM = id => { for (const k of Object.keys(SHOP)) { const x = SHOP[k].find(i => i[0] === id); if (x) return { slot: k, id: x[0], v: x[1], price: x[2], need: x[3] || "" }; } return null; };
  const owns = (me, id) => { const it = ITEM(id); return !!it && (it.price === 0 && !it.need || !!(me.inv || {})[id] || (it.need && (me.badges || {})[it.need])); };
  /* avatar con sus capas (fondo, marco, accesorio) alrededor de la imagen de siempre */
  function avHTML(avImg, avx, size) {
    const x = avx || {}, bg = ITEM(x.bg || "b0"), fr = ITEM(x.fr || "f0"), ac = ITEM(x.acc || "a0");
    return `<span class="avx" style="--s:${size || 40}px;background:${bg ? bg.v : "var(--hu)"};${fr && fr.v !== "none" ? `box-shadow:0 0 0 3px ${fr.v}` : ""}">${avImg || ""}${ac && ac.v ? `<i>${ac.v}</i>` : ""}</span>`;
  }
  /* ---------- insignias ---------- */
  const BADGES = [
    ["first", "🌱", s => s.done >= 1], ["star3", "⭐", s => s.three >= 1], ["lessons10", "📚", s => s.done >= 10], ["stars30", "🌟", s => s.stars >= 30],
    ["boss1", "👑", s => s.boss >= 1], ["world1", "🏝", s => s.worlds >= 1], ["streak3", "🔥", s => s.streak >= 3], ["album1", "🃏", s => s.albums >= 1],
    ["rich", "🪙", s => s.coins >= 100], ["lvl5", "🎓", s => levelOf(s.xp) >= 5]];
  const newBadges = (have, st) => BADGES.filter(([id, , f]) => !(have || {})[id] && f(st)).map(([id]) => id);
  const badgeIco = id => (BADGES.find(b => b[0] === id) || [])[1] || "🎖";
  /* ---------- racha ---------- */
  const dayKey = d => { d = new Date(d); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  function prevSchoolDay(d, skipWe) { const x = new Date(d); do { x.setDate(x.getDate() - 1); } while (skipWe && (x.getDay() === 0 || x.getDay() === 6)); return dayKey(x); }
  function weekKey(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + 3 - ((x.getDay() + 6) % 7)); const w1 = new Date(x.getFullYear(), 0, 4); return x.getFullYear() + "-W" + (1 + Math.round(((x - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7)); }
  function prevWeekKey(d) { const x = new Date(d); x.setDate(x.getDate() - 7); return weekKey(x); }
  /* devuelve la racha nueva tras completar algo hoy (now) */
  function streakUpd(st, cfg, now) {
    st = Object.assign({ d: "", c: 0, wk: "", wn: 0, wc: 0 }, st || {}); const k = cfg || { mode: "none" };
    if (k.mode === "day") { const dk = dayKey(now); if (st.d !== dk) { st.c = st.d && st.d === prevSchoolDay(now, k.skipWe) ? st.c + 1 : 1; st.d = dk; } }
    if (k.mode === "week") { const wk = weekKey(now);
      if (st.wk !== wk) { const keep = st.wk === prevWeekKey(now) && st.wn >= k.n; st.wc = keep ? st.wc : 0; st.wn = 0; st.wk = wk; }
      st.wn++; if (st.wn === k.n) st.wc++; }
    return st;
  }
  /* racha que se ve hoy (si se rompió, 0) */
  function streakNow(st, cfg, now) {
    st = st || {}; const k = cfg || { mode: "none" };
    if (k.mode === "day") { if (!st.d) return 0; const dk = dayKey(now); return st.d === dk || st.d === prevSchoolDay(now, k.skipWe) ? st.c || 0 : 0; }
    if (k.mode === "week") { const wk = weekKey(now); if (st.wk === wk) return st.wc || 0; return st.wk === prevWeekKey(now) && st.wn >= k.n ? st.wc || 0 : 0; }
    return 0;
  }
  /* ---------- repaso espaciado (Leitner): fallo → caja 1 (hoy); acierto → caja siguiente (1, 2, 4, 8, 16 días) ---------- */
  const DAYS = [0, 1, 2, 4, 8, 16];
  function leitner(rv, d, wid, now) {
    const up = {};
    vals(d).forEach(x => { if (!x.k) return; const o = Object.assign({}, (rv || {})[x.k] || {});
      if (o.at && now - o.at >= 7 * 864e5) { o.rn = (o.rn || 0) + 1; if (x.ok) o.rk = (o.rk || 0) + 1; }   // 12.1: retención (¿la acierta cuando vuelve a salir una semana después?)
      if (x.ok) { o.b = Math.min(5, (o.b || 0) + 1); o.due = now + DAYS[o.b] * 864e5; } else { o.b = 1; o.due = now; }
      o.w = wid; o.at = now; up[x.k] = o; });
    return up;
  }
  const dueKeys = (rv, now) => Object.entries(rv || {}).filter(([, o]) => (o.due || 0) <= now).sort((a, b) => (a[1].b || 0) - (b[1].b || 0)).map(([k]) => k);
  /* ---------- cofres: monedas + cromo del mundo + (a veces) una pieza ---------- */
  const RARITY = () => { const r = Math.random(); return r < 0.05 ? 2 : r < 0.30 ? 1 : 0; };
  const wordKey = w => String(w || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[.#$/\[\]]/g, "").replace(/\s+/g, "_").slice(0, 60) || "x";
  function chestPrize(me, words, album) {
    const coins = 10 + Math.floor(Math.random() * 21), have = album || {};
    const fresh = vals(words).filter(w => !have[wordKey(w.a)]), pool = fresh.length ? fresh : vals(words), w = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    let item = null; if (Math.random() < 0.2) { const free = Object.keys(SHOP).flatMap(k => SHOP[k]).filter(i => i[2] > 0 && !i[3] && !(me.inv || {})[i[0]]); if (free.length) item = free[Math.floor(Math.random() * free.length)][0]; }
    return { coins, cromo: w ? { k: wordKey(w.a), w: w.a, im: w.img || "", r: RARITY() } : null, item };
  }
  /* ---------- informe de progreso como imagen (lo descargan el alumno y el profe) ---------- */
  function reportPNG(r, verified, loc) {
    const s = r.snap || {}, W = 800, ws = (s.worlds || []).slice(0, 6), H = 330 + ws.length * 34;
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, "#1b2a4e"); grd.addColorStop(1, "#24365f"); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = "#ffd166"; g.fillRect(0, 0, W, 8);
    const txt = (t, x, y, f, col) => { g.font = f; g.fillStyle = col || "#fff"; g.fillText(t, x, y); };
    txt("🗺 " + (r.stn || "Historia"), 32, 58, "bold 30px system-ui, sans-serif", "#ffd166");
    txt((r.u || "") + "  ·  " + new Date(r.at || Date.now()).toLocaleString(loc || "es-ES", { dateStyle: "medium", timeStyle: "short" }), 32, 96, "22px system-ui, sans-serif", "#cfd8ef");
    const box = (x, y, big, small) => { g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(x, y, 170, 92); txt(big, x + 14, y + 46, "bold 30px system-ui, sans-serif"); txt(small, x + 14, y + 76, "17px system-ui, sans-serif", "#cfd8ef"); };
    box(32, 120, "⭐ " + (s.stars || 0), "estrellas · tähed"); box(218, 120, "Nv " + (s.lvl || 1), (s.xp || 0) + " XP"); box(404, 120, "✅ " + (s.done || 0), "bases · baasid"); box(590, 120, "🔥 " + (s.streak || 0), Math.round((s.ms || 0) / 60000) + " min");
    ws.forEach((w, i) => { const y = 250 + i * 34; txt(String(w.n || ""), 32, y + 20, "20px system-ui, sans-serif"); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(330, y + 4, 360, 18); g.fillStyle = "#06d6a0"; g.fillRect(330, y + 4, 3.6 * Math.min(100, w.p || 0), 18); txt((w.p || 0) + " %", 704, y + 20, "bold 18px system-ui, sans-serif"); });
    if (verified != null) txt(verified ? "✔ coincide · ühtib" : "⚠ no coincide · ei ühti", 32, H - 30, "bold 20px system-ui, sans-serif", verified ? "#06d6a0" : "#ef476f");
    txt("VD Manager", W - 150, H - 30, "18px system-ui, sans-serif", "#8fa0c8");
    return new Promise(res => c.toBlob(b => res(b), "image/png"));
  }
  return { reportPNG, levelOf, levelSpan, gain, SHOP, ITEM, owns, avHTML, BADGES, newBadges, badgeIco, dayKey, weekKey, streakUpd, streakNow, leitner, dueKeys, DAYS, chestPrize, wordKey };
})();
