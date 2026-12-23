/* VD Manager · Lo recién creado (v0.41-b2). index.html lo arranca con VDNuevo(VDM, {fc, q, cl}) → window.NUEVO.
   En Flashcards, Sets y 🧲 Actividades, lo nuevo se sigue guardando mientras se escribe (así no se pierde si se cierra la pestaña), pero al salir por
   primera vez se pregunta: Guardar · Descartar (lo borra del todo, sin papelera) · Seguir editando. Con «💾 Guardar» ya no se pregunta.
   Hasta que se elige Guardar, sus palabras e imágenes no van a la biblioteca común (js/bib.js pregunta a espera()).

   La lista de lo que está sin decidir se queda en este navegador: localStorage vdmNew:{uid} = {"fc:id": [imágenes que esperan]}. Si se cerró la pestaña,
   lo creado se conserva y se vuelve a preguntar la próxima vez que se abra y se salga.
   (VDM_NUEVO = "g" en la página: responde «Guardar» sin preguntar; solo lo usan las pruebas de pruebas/ci.sh.)
   Cada editor da: {flush(id) → false = no se puede salir todavía, hay(id), nombre(id), bib(id) → claves para la biblioteca, borrar(id), pinta()} */
window.VDNuevo = function (V, ED) {
  "use strict";
  const { esc, t, toast, openModal } = V, dormir = ms => new Promise(r => setTimeout(r, ms));
  let M = null, uid = "", A = null, busy = false;
  const LK = () => "vdmNew:" + V.user.uid, K = (k, id) => k + ":" + id;
  function lista() { const u = (V.user && !V.user.anon && V.user.uid) || ""; if (M && uid === u) return M; uid = u; M = {}; if (u) try { M = JSON.parse(localStorage.getItem(LK())) || {}; } catch (e) {} return M; }
  const guarda = () => { if (!uid) return; try { Object.keys(M).length ? localStorage.setItem(LK(), JSON.stringify(M)) : localStorage.removeItem(LK()); } catch (e) {} };
  const es = (k, id) => !!(id && lista()[K(k, id)]);
  function nuevo(k, id) { lista()[K(k, id)] = []; A = { k, id }; guarda(); }
  function abre(k, id) { A = es(k, id) ? { k, id } : null; }                            // al abrir un editor
  function olvida(k, id) { if (!es(k, id)) return; delete lista()[K(k, id)]; guarda(); if (A && A.k === k && A.id === id) A = null; }
  const abierto = () => A && es(A.k, A.id) ? A : null;
  /* ¿esta clave de la biblioteca tiene que esperar? "fc|set|…", "q|set|…", "cl|set", "img|id" (una imagen puesta mientras se crea) */
  function espera(x) {
    const [k, id] = x.split("|"); if (k !== "img") return (k === "fc" || k === "q" || k === "cl") && es(k, id);
    const a = abierto(); if (!a) return Object.values(lista()).some(L => L.includes(id)); const L = lista()[K(a.k, a.id)]; if (!L.includes(id)) { L.push(id); guarda(); } return true;
  }
  async function guardar() {
    const a = abierto(); if (!a) return; const im = lista()[K(a.k, a.id)]; olvida(a.k, a.id); ED[a.k].pinta();
    if (window.BIB) { let L = []; try { L = await ED[a.k].bib(a.id); } catch (e) { console.warn(e); } BIB.tocar([...L, ...im.map(i => "img|" + i)]); }
  }
  /* true = se puede salir. Lo llaman todas las salidas de un editor (menú, ← Volver, «Atrás» del navegador, abrir otra cosa) */
  async function salir() {
    const a = abierto(); if (!a) return true; if (busy) return false; busy = true;
    try {
      const E = ED[a.k]; if (await Promise.race([E.flush(a.id), dormir(2500)]) === false) return false;
      if (!E.hay(a.id)) { olvida(a.k, a.id); return true; }                                                          // no se llegó a escribir nada
      const r = window.VDM_NUEVO === "g" ? "g" : await openModal(`<h2>💾 ${esc(t("nuT", { name: E.nombre(a.id) }))}</h2><p>${esc(t("nuH"))}</p><div class="mbtns"><button class="btn bad" id="nuD">🗑 ${esc(t("nuDel"))}</button><button class="btn" id="nuS">✏ ${esc(t("nuStay"))}</button><button class="btn acc" id="nuG">💾 ${esc(t("save"))}</button></div>`,
        { sticky: true, onOpen: (m, done) => { m.querySelector("#nuG").onclick = () => done("g"); m.querySelector("#nuD").onclick = () => done("d"); m.querySelector("#nuS").onclick = () => done(null); setTimeout(() => { const b = m.querySelector("#nuG"); if (b) b.focus(); }, 0); } });
      if (r === "g") { guardar(); return true; }
      if (r !== "d") return false;
      try { await E.borrar(a.id); } catch (e) { console.error(e); toast(t("saveError"), true); return false; }
      olvida(a.k, a.id); toast("🗑 " + t("nuGone")); return true;
    } finally { busy = false; }
  }
  return { nuevo, abre, es, olvida, abierto, espera, guardar, salir, fuera: () => { A = null; M = null; uid = ""; }, imgs: () => new Set(Object.values(lista()).flat()) };
};
