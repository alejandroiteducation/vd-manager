/* VD Manager · Mis predeterminados y recetas (Fase 11D-1). index.html lo arranca con VDPrefs(VDM) → window.PREFS.

   Datos: teachers/{uid}/prefs
     def/{ámbito}       ajustes por defecto del profesor  (ámbitos: "game" partidas en directo · "video" vídeos · "hw" deberes)
                        14D: en las partidas ya no se usa: cada juego recuerda sus últimos ajustes (teachers/{t}/prefs/last/{juego}, js/game.js);
                        un def/game anterior se toma como primeros ajustes de Classic (no se borra)
     rec/{id}           receta guardada {name, scope, cfg, at}
   - Cada pantalla de configuración pinta una barra: 🍳 receta (se aplica con un toque) · ⭐ guardar como mis ajustes · 💾 guardar receta.
   - Recetas de serie: Repaso tranquilo · Competición · Examen (no se pueden borrar).
   - «▶ Jugar ya» usa los ajustes por defecto y se salta la configuración. */
window.VDPrefs = function (V) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { esc, t, toast, openModal, confirmBox } = V;
  const P = p => `teachers/${V.user.uid}/${p}`;
  const clone = o => JSON.parse(JSON.stringify(o == null ? null : o));
  const SCOPES = ["game", "video", "hw"];
  /* lo que nunca forma parte de un ajuste: depende de cada vez (bancos, título, grupos, fechas…) */
  const DROP = { game: ["banks", "title", "xb"], hw: ["banks", "title", "gids", "openAt", "dueAt", "cats"], video: [] };
  const BUILT = {
    game: {
      calm: { tmode: "none", speed: false, combo: false, troll: false, sfx: true },
      comp: { tmode: "fixed", timer: 20, speed: true, combo: true, troll: true, sfx: true },
      exam: { tmode: "fixed", timer: 30, speed: false, combo: false, troll: false, sfx: false }
    },
    video: {
      calm: { qtime: 0, reps: 0, repPen: 0, troll: false, pace: "libre", speedBonus: false },
      comp: { qtime: 20, reps: 0, repPen: 10, troll: true, pace: "profe", speedBonus: true },
      exam: { qtime: 30, reps: 1, repPen: 0, troll: false, pace: "profe", speedBonus: false }
    },
    hw: {
      calm: { speed: false, combo: false, tmode: "none" },
      comp: { speed: true, combo: true, tmode: "fixed", timer: 20 },
      exam: { speed: false, combo: false, tmode: "fixed", timer: 30, gp: 80, goal: 20 }
    }
  };
  const ICO = { calm: "🌿", comp: "🏆", exam: "📝" };
  const PR = { def: {}, rec: {}, off: null, panel: null };

  function teacherOn() {
    teacherOff();
    PR.off = B.on(P("prefs"), v => { PR.def = (v && v.def) || {}; PR.rec = (v && v.rec) || {}; if (PR.panel && PR.panel.isConnected) renderPanel(PR.panel); });
  }
  function teacherOff() { if (PR.off) { try { PR.off(); } catch (e) {} } PR.off = null; PR.def = {}; PR.rec = {}; }
  const strip = (scope, cfg) => { const o = clone(cfg) || {}; (DROP[scope] || []).forEach(k => delete o[k]); Object.keys(o).forEach(k => { if (k[0] === "_") delete o[k]; }); return o; };
  const def = scope => PR.def[scope] ? clone(PR.def[scope]) : null;
  async function setDef(scope, cfg) { const c = strip(scope, cfg); PR.def[scope] = c; await B.set(P("prefs/def/" + scope), c); toast("⭐ " + t("pfSaved")); }
  async function clearDef(scope) { delete PR.def[scope]; await B.remove(P("prefs/def/" + scope)); }
  function recipes(scope) {
    const built = Object.entries(BUILT[scope] || {}).map(([k, cfg]) => ({ id: "b:" + k, name: ICO[k] + " " + t("pfR_" + k), cfg, built: true }));
    const mine = Object.entries(PR.rec || {}).filter(([, r]) => r && r.scope === scope).map(([id, r]) => ({ id, name: "🍳 " + r.name, cfg: r.cfg || {}, at: r.at || 0 })).sort((a, b) => a.at - b.at);
    return [...built, ...mine];
  }
  const recipe = (scope, id) => recipes(scope).find(r => r.id === id) || null;
  async function saveRecipe(scope, cfg) {
    const name = await askName(); if (!name) return;
    const id = "r" + Date.now().toString(36);
    await B.set(P("prefs/rec/" + id), { name, scope, cfg: strip(scope, cfg), at: B.now() });
    toast("🍳 " + t("pfRecSaved", { name }));
  }
  function askName() {
    return openModal(`<h2>🍳 ${esc(t("pfRecNew"))}</h2><input class="field w" id="pfName" maxlength="40" placeholder="${esc(t("pfRecPh"))}">
      <div class="mbtns"><button class="btn small" data-close>${esc(t("cancel"))}</button><button class="btn small acc" id="pfOk">${esc(t("save"))}</button></div>`,
      { onOpen: (m, done) => { const i = m.querySelector("#pfName"); i.focus(); const ok = () => { const v = i.value.trim(); if (v) done(v); };
        m.querySelector("#pfOk").onclick = ok; i.onkeydown = e => { if (e.key === "Enter") ok(); }; } });
  }
  async function delRecipe(id) { if (String(id).startsWith("b:")) return; await B.remove(P("prefs/rec/" + id)); }

  /* barra común para las pantallas de configuración. get() devuelve la configuración actual; apply(cfg) la cambia y repinta */
  const barHTML = scope => `<div class="pfbar"><label>🍳 <select class="field" data-pfrec><option value="">${esc(t("pfRecPick"))}</option>${recipes(scope).map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join("")}</select></label>
    <button type="button" class="btn small" data-pfdef title="${esc(t("pfDefH"))}">⭐ ${esc(t("pfDef"))}</button><button type="button" class="btn small" data-pfsave>💾 ${esc(t("pfRecSave"))}</button>${PR.def[scope] ? `<span class="muted pfon">⭐ ${esc(t("pfUsing"))}</span>` : ""}</div>`;
  function wireBar(root, scope, get, apply) {
    const sel = root.querySelector("[data-pfrec]"); if (!sel) return;
    sel.onchange = () => { const r = recipe(scope, sel.value); if (r) { apply(clone(r.cfg)); toast(r.name); } };
    root.querySelector("[data-pfdef]").onclick = () => setDef(scope, get());
    root.querySelector("[data-pfsave]").onclick = () => saveRecipe(scope, get());
  }

  /* Ajustes › Mis predeterminados */
  const LBL = {
    game: { rit: "pfK_rit", n: "pfK_n", timer: "pfK_timer", tmode: "pfK_tmode", speed: "pfK_speed", combo: "pfK_combo", troll: "pfK_troll", sfx: "pfK_sfx", voice: "pfK_voice", mod: "pfK_mod", game: "pfK_game", types: "pfK_types" },
    video: { speed: "vdSpeed", qtime: "vdQtime", reps: "vdReps", repPen: "vdRepPen", troll: "vdTroll", pace: "vdPace", speedBonus: "vdSpeedBonus", repFreeze: "vdRepFreeze", slow: "vdSlow" },
    hw: { game: "pfK_game", goal: "pfK_goal", gp: "pfK_gp", speed: "pfK_speed", combo: "pfK_combo", tmode: "pfK_tmode", timer: "pfK_timer", types: "pfK_types" }
  };
  const VALS = { libre: "vdPace_libre", profe: "vdPace_profe", none: "tmo_none", fixed: "tmo_fixed", card: "tmo_card" };      // v0.40-b6: los valores internos se leen en el idioma de la interfaz
  const valTxt = v => typeof v === "boolean" ? (v ? "✔" : "✘") : Array.isArray(v) ? String(v.length) : v && typeof v === "object" ? "…" : VALS[v] ? t(VALS[v]) : String(v);
  const summary = (scope, cfg) => Object.entries(cfg || {}).filter(([k]) => LBL[scope][k]).map(([k, v]) => `<span class="pfk">${esc(t(LBL[scope][k]))}: <b>${esc(valTxt(v))}</b></span>`).join(" ") || `<span class="muted">${esc(t("pfNone"))}</span>`;
  function renderPanel(el) {
    PR.panel = el;
    el.innerHTML = `<h2>⭐ ${esc(t("pfTitle"))}</h2><p class="muted" style="font-size:var(--t14);margin-top:0">${esc(t("pfHelp"))}</p>
      ${SCOPES.map(s => `<div class="pfsec"><h3>${esc(t("pfS_" + s))}</h3>
        ${s === "game" ? `<div class="pfrow"><span class="muted">🔁 ${esc(t("pfGameLast"))}</span></div>`          /* 14D: las partidas recuerdan los últimos ajustes de cada juego */
          : `<div class="pfrow"><b>⭐ ${esc(t("pfMine"))}</b> ${PR.def[s] ? summary(s, PR.def[s]) + ` <button class="btn small" data-pfclr="${s}">↺ ${esc(t("pfReset"))}</button>` : `<span class="muted">${esc(t("pfAppDef"))}</span>`}</div>`}
        ${recipes(s).map(r => `<div class="pfrow"><b>${esc(r.name)}</b> ${summary(s, r.cfg)}
          ${s === "game" ? "" : `<button class="btn small" data-pfuse="${esc(s + "|" + r.id)}">⭐ ${esc(t("pfMakeDef"))}</button>`}${r.built ? "" : ` <button class="btn small" data-pfdel="${esc(r.id)}">🗑</button>`}</div>`).join("")}</div>`).join("")}
      <p class="muted" style="font-size:var(--t13)">${esc(t("pfHow"))}</p>`;
    el.querySelectorAll("[data-pfclr]").forEach(b => b.onclick = async () => { if (await confirmBox(t("pfResetQ"), t("pfReset"))) await clearDef(b.dataset.pfclr); });
    el.querySelectorAll("[data-pfuse]").forEach(b => b.onclick = () => { const [s, id] = b.dataset.pfuse.split("|"); const r = recipe(s, id); if (r) setDef(s, Object.assign(def(s) || {}, r.cfg)); });
    el.querySelectorAll("[data-pfdel]").forEach(b => b.onclick = async () => { if (await confirmBox(t("pfDelQ"), t("delete"))) await delRecipe(b.dataset.pfdel); });
  }
  return { teacherOn, teacherOff, def, setDef, clearDef, recipes, recipe, saveRecipe, delRecipe, barHTML, wireBar, renderPanel, strip, BUILT };
};
