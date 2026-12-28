/* VD Manager · Mando del profesor en las partidas (Fase 14D, bloque 1): ⚙ en partida, 🎭 trolear a mano y ⋯ en cada alumno.
   Lo arranca js/game.js con VDMando(VDM, A), donde A le da la partida y lo que necesita del motor de partidas.

   ⚙  pausar / reanudar (game.pz = cuándo empezó la pausa; al reanudar se corren los relojes: endAt, startAt, cur.openAt/closeAt)
      · tiempo por pregunta desde la siguiente (game.tov: sin él = el de cada pregunta · 0 = sin límite · N s = el mismo para todas)
      · troleo sí/no · mostrar si acierta (all / ok / none) · unirse tarde (game.late; al apagarlo durante la partida se guarda quién está: game.inP)
      · sonido, volumen y pantalla completa (de este ordenador) · 👥 alumnos con ⋯ · 🏁 terminar ya
   🎭 a un alumno, al líder o a todos: 🌀 interferencia (las 6 o al azar) · 💰 quitar el 20 % de los puntos · 🌧 lluvia de puntos (todos ×2 20 s).
      Usa los efectos de siempre (rooms/{pin}/fx/{uid} y el evento de la partida). Espera de 4 s entre troleos.
   ⋯  Renombrar · 🚫 Prohibir apodo · 🚪 Sacar de la sala (puede volver) · ⛔ Expulsar (bloqueado) — los de la sala (index.html: playerMenu)
      + «✅ Dejar entrar» si espera con «unirse tarde» apagado.
   Bloque 2: ⏸ también en Partido, Eliminatorias, Tenis y Flota (reloj efectivo: al reanudar solo se suma la pausa a pzT; los partidos cuentan con
   ahora − pzT) · 🎭 en los partidos: a un jugador o a todos, las interferencias de siempre y las propias de cada juego (🎾 🌬 viento, 🌀 efecto ·
   🚢 🌫 niebla, 🔧 avería, 🌊 marejada), escritas en el propio partido (game/mt/{id}/tr) para que todos reproduzcan lo mismo. */
window.VDMando = function (V, A) {
  "use strict";
  const B = new Proxy({}, { get: (_, k) => V.B[k] });
  const { esc, t, toast, openModal, confirmBox } = V;
  const GP = () => `rooms/${A.PIN()}/game`;
  const TROLL_MODS = ["ffa", "teams", "league", "boss"];
  const DUEL = g => g.mod === "duel" || g.mod === "ko";
  const canPause = g => !!g && g.st === "play" && g.gm !== "video";
  const canTroll = g => !!g && g.st === "play" && (DUEL(g) || (TROLL_MODS.includes(g.mod) && !A.MG(g.gm)));

  /* ---------- pausa ---------- */
  async function pause() { const g = A.G(); if (!canPause(g) || g.pz) return; await B.update(GP(), { pz: B.now() }); }
  async function resume() {
    const g = A.G(); if (!g || !g.pz) return;
    const now = B.now(), d = Math.max(0, now - g.pz), upd = { pz: null, pzT: (g.pzT || 0) + d };
    if (DUEL(g)) return B.update(GP(), upd);                                       // partidos: reloj efectivo (A.EN), no se mueve ningún plazo
    if (g.endAt) upd.endAt = g.endAt + d;
    if (g.rit === "race" && g.startAt) upd.startAt = g.startAt + d;
    if (g.cur && g.cur.st === "open") { upd["cur/openAt"] = (g.cur.openAt || now) + d; if (g.cur.closeAt) upd["cur/closeAt"] = g.cur.closeAt + d; }
    if (g.boss && g.boss.shU && g.boss.shU > g.pz) upd["boss/shU"] = g.boss.shU + d;
    await B.update(GP(), upd);
  }
  const togglePause = () => { const g = A.G(); return g && g.pz ? resume() : pause(); };

  /* ---------- pantalla completa ---------- */
  function fullscreen() {
    try { if (document.fullscreenElement) document.exitFullscreen(); else (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen).call(document.documentElement); } catch (e) { toast(t("mdFsNo"), true); }
  }

  /* ---------- ⚙ ---------- */
  function playersHTML(g) {
    const pl = A.curPlayers(), wait = A.waitingPlayers();
    /* dentro de la ventana, las acciones se despliegan en la fila (el menú flotante quedaría debajo de la ventana) */
    const acts = (p, w) => `<div class="mdacts">${w ? `<button class="btn small acc" data-pa="in" data-u="${esc(p.uid)}">✅ ${esc(t("mdLetIn"))}</button>` : ""}<button class="btn small" data-pa="rename" data-u="${esc(p.uid)}">✏ ${esc(t("rename"))}</button><button class="btn small" data-pa="ban" data-u="${esc(p.uid)}">🚫 ${esc(t("banNick"))}</button><button class="btn small" data-pa="out" data-u="${esc(p.uid)}">🚪 ${esc(t("pmOut"))}</button><button class="btn small bad" data-pa="kick" data-u="${esc(p.uid)}">⛔ ${esc(t("pmKick"))}</button></div>`;
    const row = (p, w) => `<div class="mdpl"><span>${A.avImg(p.av)} ${esc(p.name)}${w ? ` <small class="muted">⏳ ${esc(t("mdWaiting"))}</small>` : ""}</span><button class="btn icon" data-pmx="${esc(p.uid)}" aria-label="${esc(t("actions"))}">⋯</button>${acts(p, w)}</div>`;
    return pl.map(p => row(p)).join("") + wait.map(p => row(p, true)).join("") || `<p class="muted">${esc(t("roomWaiting"))}</p>`;
  }
  function gearHTML() {
    const g = A.G(); if (!g) return "";
    const play = g.st === "play", duel = g.mod === "duel" || g.mod === "ko", motor = !!g.motor;
    const tov = g.tov, tm = tov == null ? "card" : tov === 0 ? "none" : "fixed";
    const shows = g.wheel || g.gm === "basket" || g.gm === "gol" ? ["all", "ok"] : ["all", "ok", "none"], sh = g.show || "all";
    const trollOK = ["ffa", "teams", "league"].includes(g.mod) && !A.MG(g.gm);
    return `<h2>⚙ ${esc(t(play ? "mdGearT" : "mdGearLobby"))}</h2>
      ${canPause(g) ? `<div class="row"><button class="btn ${g.pz ? "acc" : ""}" data-md="pz">${g.pz ? "▶ " + esc(t("mdResume")) : "⏸ " + esc(t("mdPause"))}</button></div>` : ""}
      ${!duel && !A.MG(g.gm) ? `<h3>⏱ ${esc(t("timerQ"))} <small class="muted" style="font-weight:400">${esc(t(play ? "mdFromNext" : "mdNow"))}</small></h3>
      <div class="row">${["card", "fixed", "none"].map(m => `<button class="tgl${tm === m ? " on" : ""}" data-mdt="${m}">${esc(t(m === "card" ? (motor ? "jgTmCard" : "tmo_card") : "tmo_" + m))}</button>`).join("")}
        <input class="field num" type="number" id="mdT" min="5" max="300" value="${tov > 0 ? tov : 20}" ${tm === "fixed" ? "" : "style=\"display:none\""}> ${tm === "fixed" ? "s" : ""}</div>` : ""}
      ${!duel ? `<div class="row">${trollOK ? `<label><input type="checkbox" data-mdk="troll" ${g.troll ? "checked" : ""}> 🌀 ${esc(t("optTroll"))}</label>` : ""}${["mercado", "atletismo", "invasion", "zombies"].includes(g.gm) ? `<label><input type="checkbox" data-mdk="rob" ${g.rob ? "checked" : ""}> 🎁 ${esc(t("arRob"))}</label>` : ""}
        <label><input type="checkbox" data-mdk="late" ${g.late !== false ? "checked" : ""}> 🚪 ${esc(t("jgLate"))}</label></div>
      ${motor ? `<div class="row">👁 ${esc(t("jgShow"))}: ${shows.map(x => `<button class="tgl${sh === x ? " on" : ""}" data-mds="${x}">${esc(t("jgShow_" + x))}</button>`).join("")}</div>` : ""}` : ""}
      ${motor ? `<div class="row"><label title="${esc(t("b5TcH"))}"><input type="checkbox" data-mdk="tc" ${g.tc === true ? "checked" : ""}> á ${esc(t("b5Tc"))}</label>${play ? ` <small class="muted">${esc(t("mdFromNext"))}</small>` : ""}</div>` : ""}
      <h3>🔊 ${esc(t("mdSound"))}</h3>
      <div class="row"><button class="btn small" data-md="snd">${A.SND.on ? "🔊 " + esc(t("mdSndOn")) : "🔇 " + esc(t("mdSndOff"))}</button>
        <label>${esc(t("mdVol"))} <input type="range" id="mdVol" min="0" max="100" value="${Math.round((A.SND.vol ?? 1) * 100)}"></label>
        <button class="btn small" data-md="fs">⛶ ${esc(t("mdFs"))}</button></div>
      <h3>👥 ${esc(t("mdPlayers", { n: A.curPlayers().length }))}</h3>
      <div class="mdpls">${playersHTML(g)}</div>
      ${play ? `<div class="row" style="margin-top:10px"><button class="btn bad" data-md="end">🏁 ${esc(t("endNow"))}</button></div>` : ""}
      <div class="mbtns"><button class="btn small acc" data-close>${esc(t("ok"))}</button></div>`;
  }
  function gear() {
    if (!A.G()) return;
    openModal(gearHTML(), { onOpen: (m, done) => {
      const redo = () => { if (!m.isConnected || !A.G()) return; try { m.innerHTML = `<button class="xbtn" data-close aria-label="${esc(t("close"))}">✕</button>` + gearHTML(); m.querySelectorAll("[data-close]").forEach(b => b.onclick = () => done(null)); wire(); } catch (e) { console.error(e); } };
      function wire() {
        if (V.ariaTgl) V.ariaTgl(m);
        const on = (sel, fn) => m.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
        on("[data-md=pz]", async () => { await togglePause(); setTimeout(redo, 150); });
        on("[data-md=end]", async () => { if (await confirmBox(t("endNowConfirm"), t("endNow"))) { done(); A.endGame(); } });
        on("[data-md=snd]", () => { A.toggleSnd(); redo(); });
        on("[data-md=fs]", () => fullscreen());
        on("[data-mdt]", async b => { const k = b.dataset.mdt, inp = m.querySelector("#mdT"), v = Math.max(5, Math.min(300, parseInt(inp && inp.value, 10) || 20));
          await B.update(GP(), { tov: k === "card" ? null : k === "none" ? 0 : v }); toast("⏱ " + t("mdTimeSet")); setTimeout(redo, 150); });
        const ti = m.querySelector("#mdT"); if (ti) ti.onchange = async () => { const v = Math.max(5, Math.min(300, parseInt(ti.value, 10) || 20)); await B.update(GP(), { tov: v }); toast("⏱ " + t("mdTimeSet")); };
        on("[data-mds]", async b => { await B.update(GP(), { show: b.dataset.mds }); setTimeout(redo, 150); });
        m.querySelectorAll("[data-mdk]").forEach(c => c.onchange = async () => {
          const k = c.dataset.mdk, g = A.G(); if (!g) return; const upd = { [k]: c.checked };
          if (k === "late" && !c.checked && g.st === "play" && !g.inP) { upd.inP = {}; A.curPlayers().forEach(p => { upd.inP[p.uid] = true; }); }   // apagado durante la partida: se quedan los que ya están
          await B.update(GP(), upd); setTimeout(redo, 150); });
        const vol = m.querySelector("#mdVol"); if (vol) vol.oninput = () => A.setVol(+vol.value / 100);
        m.querySelectorAll("[data-pmx]").forEach(b => b.onclick = () => b.parentElement.classList.toggle("open"));
        m.querySelectorAll("[data-pa]").forEach(b => b.onclick = async () => { const a = b.dataset.pa, u = b.dataset.u;
          if (a === "in") { await letIn(u); setTimeout(redo, 150); return; }
          if (V.playerAct) await V.playerAct(u, a); });
      }
      wire();
    } });
  }

  /* ---------- 🎭 trolear a mano ---------- */
  let lastTroll = 0;
  /* 🎭 en los partidos (bloque 2, D4) */
  const OWN = { tenis: ["viento", "efecto"], flota: ["niebla", "averia", "marejada"] };
  const TRI = { viento: "🌬", efecto: "🌀", niebla: "🌫", averia: "🔧", marejada: "🌊" };
  function trollDuel() {
    const g = A.G(); if (!canTroll(g)) return;
    const pl = A.duelTargets(); if (!pl.length) return toast(t("btNobody"), true);
    const JAMS = A.JAMS, own = OWN[g.gm] || []; let who = "all";
    const html = () => `<h2>🎭 ${esc(t("mdTrollT"))}</h2><p class="muted" style="margin-top:0;font-size:var(--t14)">${esc(t("mdTrollDuelH"))}</p>
      <h3>1. ${esc(t("mdWho"))}</h3>
      <div class="tgts"><button class="btn${who === "all" ? " acc" : ""}" data-who="all" aria-pressed="${who === "all"}">👥 ${esc(t("mdAll"))}</button>
        ${pl.map(p => `<button class="btn${who === p.uid ? " acc" : ""}" data-who="${esc(p.uid)}" aria-pressed="${who === p.uid}">${esc(p.name)}</button>`).join("")}</div>
      <h3>2. ${esc(t("mdWhat"))}</h3>
      ${own.length ? `<div class="tgts">${own.map(k => `<button class="btn" data-own="${k}" title="${esc(t("tr_" + k + "H"))}">${TRI[k]} ${esc(t("tr_" + k))} <small>${esc(t("tr_" + k + "H"))}</small></button>`).join("")}</div>` : ""}
      <div class="tgts">${Object.keys(JAMS).map(k => `<button class="btn" data-jam="${k}">${esc(A.jamName(k))}</button>`).join("")}<button class="btn" data-jam="rand">🎲 ${esc(t("mdJamRand"))}</button></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("close"))}</button></div>`;
    openModal(html(), { onOpen: (m, done) => {
      const wire = () => { if (V.ariaTgl) V.ariaTgl(m);
        m.querySelectorAll("[data-who]").forEach(b => b.onclick = () => { who = b.dataset.who; m.innerHTML = `<button class="xbtn" data-close aria-label="${esc(t("close"))}">✕</button>` + html(); m.querySelectorAll("[data-close]").forEach(x => x.onclick = () => done(null)); wire(); });
        m.querySelectorAll("[data-own]").forEach(b => b.onclick = () => { if (fire("own", b.dataset.own)) done(); });
        m.querySelectorAll("[data-jam]").forEach(b => b.onclick = () => { if (fire("jam", b.dataset.jam === "rand" ? A.pick(Object.keys(JAMS)) : b.dataset.jam)) done(); });
      };
      wire();
    } });
    function fire(kind, k) {
      if (B.now() - lastTroll < 4000) { toast(t("btWait"), true); return false; }
      const gg = A.G(); if (!canTroll(gg)) return false;
      const L = A.duelTargets(), T = who === "all" ? L : L.filter(p => p.uid === who); if (!T.length) { toast(t("btNobody"), true); return false; }
      lastTroll = B.now(); const pin = A.PIN(), from = t("mdTeacher");
      T.forEach(p => { if (kind === "own") A.duelTroll(p, k); else B.push(`rooms/${pin}/fx/${p.uid}`, { t: "jam", kind: k, from, prof: true, at: B.now() }); });
      const what = kind === "own" ? TRI[k] + " " + t("tr_" + k) : t("jam_" + k), names = who === "all" ? t("mdAll") : T[0].name;
      B.push(`rooms/${pin}/feed`, { t: B.now(), txt: "🎭 " + t("mdFeedJam", { name: names, j: what }) }); toast("🎭 " + names + " · " + what);
      return true;
    }
  }
  function troll() {
    const g = A.G(); if (!canTroll(g)) return;
    if (DUEL(g)) return trollDuel();
    const pl = A.curPlayers().sort((a, b) => (A.scOf(b.uid).score || 0) - (A.scOf(a.uid).score || 0));
    if (!pl.length) return toast(t("btNobody"), true);
    const JAMS = A.JAMS, boss = g.mod === "boss";
    let who = "leader";
    const html = () => `<h2>🎭 ${esc(t("mdTrollT"))}</h2><p class="muted" style="margin-top:0;font-size:var(--t14)">${esc(t("mdTrollH"))}</p>
      <h3>1. ${esc(t("mdWho"))}</h3>
      <div class="tgts"><button class="btn${who === "leader" ? " acc" : ""}" data-who="leader">👑 ${esc(t("mdLeader"))} <small>${esc(pl[0].name)}</small></button><button class="btn${who === "all" ? " acc" : ""}" data-who="all">👥 ${esc(t("mdAll"))}</button>
        ${pl.map(p => `<button class="btn${who === p.uid ? " acc" : ""}" data-who="${esc(p.uid)}">${esc(p.name)} <small>${A.scOf(p.uid).score || 0} ${esc(t("pts"))}</small></button>`).join("")}</div>
      <h3>2. ${esc(t("mdWhat"))}</h3>
      <div class="tgts">${Object.keys(JAMS).map(k => `<button class="btn" data-jam="${k}">${esc(A.jamName(k))}</button>`).join("")}<button class="btn" data-jam="rand">🎲 ${esc(t("mdJamRand"))}</button></div>
      <div class="tgts">${!boss ? `<button class="btn" data-ta="steal" ${who === "all" ? "disabled" : ""}>💰 ${esc(t("mdSteal"))}</button>` : ""}<button class="btn" data-ta="rain" ${who !== "all" ? "disabled" : ""}>🌧 ${esc(t("ev_lluvia"))}</button></div>
      <div class="mbtns"><button class="btn small" data-close>${esc(t("close"))}</button></div>`;
    openModal(html(), { onOpen: (m, done) => {
      const wire = () => { if (V.ariaTgl) V.ariaTgl(m);
        m.querySelectorAll("[data-who]").forEach(b => b.onclick = () => { who = b.dataset.who; m.innerHTML = `<button class="xbtn" data-close aria-label="${esc(t("close"))}">✕</button>` + html(); m.querySelectorAll("[data-close]").forEach(x => x.onclick = () => done(null)); wire(); });
        m.querySelectorAll("[data-jam]").forEach(b => b.onclick = () => { if (fire("jam", b.dataset.jam === "rand" ? A.pick(Object.keys(JAMS)) : b.dataset.jam)) done(); });
        m.querySelectorAll("[data-ta]").forEach(b => b.onclick = () => { if (fire(b.dataset.ta)) done(); });
      };
      wire();
    } });
    function target() { const list = A.curPlayers(); if (who === "leader") return list.sort((a, b) => (A.scOf(b.uid).score || 0) - (A.scOf(a.uid).score || 0))[0] || null; return list.find(p => p.uid === who) || null; }
    function fire(kind, jam) {
      if (B.now() - lastTroll < 4000) { toast(t("btWait"), true); return false; }
      const gg = A.G(); if (!canTroll(gg)) return false;
      const from = t("mdTeacher"), pin = A.PIN();
      if (kind === "rain") { lastTroll = B.now(); A.fireEvent("lluvia"); return true; }
      if (who === "all") { if (kind !== "jam") return false; lastTroll = B.now(); A.fireEvent(jam, null, "prof"); return true; }
      const p = target(); if (!p) { toast(t("btNobody"), true); return false; }
      lastTroll = B.now();
      if (kind === "jam") { B.push(`rooms/${pin}/fx/${p.uid}`, { t: "jam", kind: jam, from, prof: true, at: B.now() }); B.push(`rooms/${pin}/feed`, { t: B.now(), txt: "🎭 " + t("mdFeedJam", { name: p.name, j: t("jam_" + jam) }) }); toast("🎭 " + p.name); }
      if (kind === "steal") { const x = A.scOf(p.uid), car = gg.gm === "atletismo", amt = car ? Math.min(x.prog || 0, Math.max(1, Math.round((x.prog || 0) * .2))) : Math.round((x.score || (gg.gm === "mercado" ? 1000 : 0)) * .2);      // fallo 54: en 🏃 se quitan zancadas y en 📰, dinero de verdad
        B.push(`rooms/${pin}/fx/${p.uid}`, { ...(car ? { t: "prog", n: amt } : { t: "steal", amount: amt }), from, prof: true, at: B.now() });
        B.push(`rooms/${pin}/feed`, { t: B.now(), txt: car || gg.gm === "mercado" ? t("arFRoba", { a: from, n: amt + (car ? " 👟" : " €"), b: p.name }) : "💰 " + t("mdFeedSteal", { name: p.name, n: amt }), big: true }); toast("💰 " + p.name + " −" + amt); }
      return true;
    }
  }

  /* 14D·b2 (AUD-026): dejar entrar = inP/{uid} (lo exigen las reglas para crear su jugador) y fuera de la espera, en una sola escritura */
  let letting = {};   // AUD-033: si falla, sigue esperando, aviso con reintento y nunca dos admisiones a la vez
  const letIn = async uid => { if (letting[uid]) return false; letting[uid] = true;
    try { await B.update(`rooms/${A.PIN()}`, { ["game/inP/" + uid]: true, ["wait/" + uid]: null }); return true; }
    catch (e) { console.error(e); toast(t("mdLetInFail"), true); return false; }
    finally { delete letting[uid]; } };
  /* ---------- ⋯ en cada alumno ---------- */
  function playerMenu(anchor, uid, after) {
    const g = A.G(), extra = [];
    if (g && g.st === "play" && g.late === false && g.inP && !g.inP[uid]) extra.push({ label: "✅ " + t("mdLetIn"), run: async () => { await letIn(uid); if (after) setTimeout(after, 150); } });
    if (V.playerMenu) V.playerMenu(anchor, uid, extra, after);
  }

  /* ---------- v0.39-b3 · «➕ Unirse» durante la partida: QR grande, PIN, enlace y quién entra, sin parar el juego ----------
     No en Partido ni Eliminatorias (Classic, Tenis, Fleet Hunter): los emparejamientos ya están hechos. Con «unirse tarde» apagado, avisa y deja entrar desde aquí. */
  const canJoin = g => !!g && g.st === "play" && !DUEL(g) && g.gm !== "video" && !!V.roomLobby;
  function joinRight() {
    const pl = A.curPlayers(), w = A.waitingPlayers();
    return `<div class="mdjoin"><h3>👥 ${esc(t("b3JoinIn"))} · ${pl.length}</h3><div class="mdjl">${pl.map(p => `<span class="mdjp">${A.avImg(p.av)} ${esc(p.name)}</span>`).join("")}</div>
      ${w.length ? `<h3>⏳ ${esc(t("b3JoinWait"))} · ${w.length}</h3>${w.map(p => `<div class="mdpl"><span>${A.avImg(p.av)} ${esc(p.name)}</span><button class="btn small acc" data-jin="${esc(p.uid)}">✅ ${esc(t("mdLetIn"))}</button></div>`).join("")}` : ""}</div>`;
  }
  function joinPanel() {
    const g = A.G(); if (!canJoin(g)) return;
    openModal(`<h2>➕ ${esc(t("b3JoinT"))}</h2>${g.late === false ? `<p class="msg" style="display:block">${esc(t("b3JoinLate"))}</p>` : ""}
      <div class="mdjwrap">${V.roomLobby(A.PIN(), `<div id="mdJoinR">${joinRight()}</div>`)}</div>
      <div class="mbtns"><button class="btn acc" data-close>${esc(t("b3JoinBack"))}</button></div>`, { wide: true, onOpen: m => {
      let sig = "";
      const draw = () => { const r = m.querySelector("#mdJoinR"); if (!r) return; const h = joinRight(); if (h === sig) return; sig = h; r.innerHTML = h;
        r.querySelectorAll("[data-jin]").forEach(b => b.onclick = async () => { b.disabled = true; await letIn(b.dataset.jin); setTimeout(draw, 200); }); };
      draw(); const iv = setInterval(() => { if (!m.isConnected || !A.G() || A.G().st !== "play") { clearInterval(iv); return; } draw(); }, 1000);
    } });
  }

  /* ---------- barra de la pantalla del profesor (⏸ ⚙ 🎭) ---------- */
  function toolsHTML(g) {
    if (!g || g.gm === "video" || g.st === "end") return "";
    const b = (k, txt, title) => `<button class="btn small" data-mdtool="${k}" title="${esc(title || "")}">${txt}</button>`;
    return (canPause(g) ? b("pz", g.pz ? "▶" : "⏸", t(g.pz ? "mdResume" : "mdPause")) : "") + (canJoin(g) ? b("join", esc(t("b3Join")), t("b3JoinT")) : "") + b("gear", "⚙", t("mdGearT")) + (canTroll(g) ? b("troll", "🎭", t("mdTrollT")) : "");
  }
  function bindTools(el) { el.querySelectorAll("[data-mdtool]").forEach(x => x.onclick = () => { const k = x.dataset.mdtool; if (k === "pz") togglePause(); else if (k === "gear") gear(); else if (k === "troll") troll(); else if (k === "join") joinPanel(); }); }
  return { joinPanel, canJoin, pause, resume, togglePause, gear, troll, playerMenu, toolsHTML, bindTools, canPause, canTroll, fullscreen };
};
