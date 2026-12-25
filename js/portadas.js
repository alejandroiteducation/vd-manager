/* VD Manager · v0.44-b2 · Portadas dibujadas y vista en tabla o en tarjetas.
   PORTADA.html(nombre, id): si no hay imagen, un pastel (de los seis de css/tema.css, siempre el mismo para el mismo id) con un dibujo de línea según el tema del nombre; si no se reconoce, la inicial.
   VISTA: cada sección recuerda la suya en este navegador (vdmVista:{sección} = "t" tabla | "c" tarjetas). VISTA.html(sección) = el botón; VISTA.def(sección, repintar). */
window.PORTADA = (() => {
  "use strict";
  const c = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, GLO = c(12, 12, 9) + "M3 12h18M12 3c3.500 3 3.500 15 0 18M12 3c-3.500 3-3.500 15 0 18", LIB = "M4 5h7a2 2 0 0 1 1 1v14a2 2 0 0 0-1-1H4zM20 5h-7a2 2 0 0 0-1 1v14a2 2 0 0 1 1-1h7z",
    SOL = c(12, 12, 4) + "M12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700", GENTE = "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3 3-5 6-5s6 2 6 5M16 5.500a3 3 0 0 1 0 5.500M17.500 14.500c2 .600 3.500 2.200 3.500 4.500";
  /* del más concreto al más general; se mira el nombre sin tildes, en español, estonio e inglés */
  const D = [
    [/pescad|marisc|kala\b|fish/, "M3 12c3-5 9-6.500 14-2.500L21 6v12l-4-3.500C12 18.500 6 17 3 12zM7.500 11h.01M12 8.500c1 2 1 5 0 7"],
    [/carne|liha|meat/, "M4 15.500C3 11 6 6 11 5s9.500 1.500 9.500 6-3.500 4-6 5.500-3 3-6 3-4-2-4.500-4zM15 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"],
    [/fruta|puuvil|fruit/, "M12 8c-1.500-1.500-4.500-1.700-6 .2-2.200 2.800-.6 9.300 2.500 11.600 1.200.8 2.300.2 3.500.2s2.300.6 3.500-.2c3.100-2.300 4.700-8.800 2.500-11.600-1.500-1.900-4.500-1.700-6-.2zM12 8c0-2.500 1-4 3-5"],
    [/legumbre/, "M3.500 17C3.500 9 10 3.500 20.500 3.500c0 10-6.500 16-14 16-1.700 0-3-.8-3-2.500zM8.500 14.500h.01M12 11.500h.01M15.500 8h.01"],
    [/verdura|koogivil|vegetab/, "M15.500 8.500c1.200 1.300.8 3-.7 4L5.500 19.500c-.7.5-1.500-.3-1-1l7-9.300c1-1.500 2.700-1.900 4-.7zM15.500 8.500L17 3.500M15.500 8.500l5-1.500M9 12.500l2 2"],
    [/bebida|joog|drink|\bcafe\b/, "M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 9.500h2a2.500 2.500 0 0 1 0 5h-2M8 5V3M12 5V3"],
    [/aliment|comida|cocina|restaurant|toit|food|desayun|menu/, "M7.500 3v18M5 3v5a2.500 2.500 0 0 0 5 0V3M17 3c-2 1.500-3 4-3 7.500V13h3M17 3v18"],
    [/animal|mascota|loom|pets?\b/, "M12 12c-2.500 0-5 2.700-5 5 0 1.700 1.500 2.500 3 2 1.300-.4 2.700-.4 4 0 1.500.5 3-.3 3-2 0-2.300-2.500-5-5-5zM5 11.500v-1M9.300 7V5.500M14.700 7V5.500M19 11.500v-1"],
    [/deport|sport|actividades fisicas|futbol|tenis/, c(12, 12, 9) + "M12 3v18M3 12h18M5.700 5.700c3.200 3.500 3.200 9.100 0 12.600M18.300 5.700c-3.200 3.500-3.200 9.100 0 12.600"],
    [/capital|ciudad|monument|linn/, "M4 21h16M6 21V9.500L12 5l6 4.500V21M10 21v-5h4v5M12 5V2.500h3"],
    [/\bpais|europa|asia|africa|america|geograf|nacionalidad|mundo|riig|countr/, GLO], [/cardinal|brujula|direccion/, c(12, 12, 9) + "M15.500 8.500l-2 5-5 2 2-5z"],
    [/lugar|ubicaci|plano|\bmapa|barrio|koht/, "M12 21s7-6.300 7-11.500a7 7 0 0 0-14 0C5 14.700 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z"],
    [/espana|mexico|colombia|argentina|guinea|peru|chile|cuba/, SOL], [/musica|instrument|cancion|muusika|music/, "M9 18V6l10-2v12" + c(6.5, 18, 2.5) + c(16.5, 16, 2.5)],
    [/tilde|acento|ortograf/, "M7 19l5-12 5 12M9 15h6M12 4.500l3-2.500"], [/tiempo atmos|clima|\bel tiempo\b|ilm\b|weather/, "M7 18a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1.500A3.300 3.300 0 0 1 17 18zM15 5l1-2M19.500 7.500l2-1"],
    [/estacion|\bmes|\bdia|semana|calendar|fecha|kuu|paev/, "M4 6h16v14H4zM4 11h16M8 3v5M16 3v5"], [/\bhora|reloj|rutina|cotidian|kell/, c(12, 12, 9) + "M12 7v5l3 2"],
    [/numero|numeral|contar|matemat|arv/, "M9 4L7 20M17 4l-2 16M4 9h16M3.500 15h16"], [/color|varv/, "M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.500.300-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10zM7.500 11h.01M10 7.500h.01M14.500 7.500h.01"],
    [/famil|pere/, GENTE], [/cuerpo|salud|medic|hospital|keha|body/, "M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500c0 3-2 6.500-9 11.500zM7 12h3l1.500-3 2 5 1-2H17"],
    [/ropa|prenda|riided|clothes/, "M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z"], [/mueble|salon|dormitorio|bano|habitaci|mobel|terraza/, "M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 12a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v6H3zM5 18v2M19 18v2"],
    [/\bcasa|vivienda|hogar|kodu|maja|house|home/, "M4 11l8-7 8 7v9H4zM10 20v-6h4v6"], [/clase|colegio|escuela|instituto|material escolar|kool|school/, "M3 9l9-5 9 5-9 5zM7 11.500V16c2 2 8 2 10 0v-4.500M21 9v5"],
    [/asignatura|libro|lectura|gramatic|raamat/, LIB], [/profesion|trabajo|oficio|amet|jobs/, "M4 8h16v11H4zM9 8V5h6v3M4 13h16M12 12v2"], [/viaj|transport|vacacion|avion|reis|travel/, "M10 13L3 10l1.500-1.500 6.500 1L15 5c1-1 3-1.500 3.500-1s0 2.500-1 3.500L13 11.500l1 6.500-1.500 1.500-3-7M7 14l-2 2-2 .500 4.500 4.500.500-2 2-2"],
    [/compra|tienda|dinero|precio|pood|shop/, "M5 8h14l1 12H4zM8.500 8a3.500 3.500 0 0 1 7 0"], [/planta|flor|naturaleza|arbol|loodus|nature/, "M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 15c0-3 2.500-5 7-5 0 4-3 5-7 5z"],
    [/fiesta|navidad|cumple|celebra|pidu/, "M4 9h16v4H4zM5.500 13v7h13v-7M12 9v11M12 9C6 9 7 4 9.500 4S12 7 12 9c0-2 0-5 2.500-5S18 9 12 9"], [/salud[oa]|presentar|frase|dialogo|conversa|expresion|pregunta/, "M4 5h16v11H10l-5 4v-4H4z"],
    [/verbo|\bser\b|estar|tener|gustar|presente|pasado|preterit|futuro|tegusona/, "M4 11V9a3 3 0 0 1 3-3h12M16 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3"], [/adjetiv|caracter|persona|descri|aspecto/, c(12, 8, 4) + "M4.500 20c0-4 3.500-6 7.500-6s7.500 2 7.500 6"],
    [/actividad|tiempo libre|aficion|ocio|hobi|vaba aeg/, "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"], [/video|pelicula|cine|tele/, "M3 6h12v12H3zM15 10l6-3v10l-6-3"], [/pirata|barco|mar\b|playa|meri/, "M4 15h16l-2.500 5h-11zM12 15V3l6 8h-6M9 11l3-4"]
  ];
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), hash = s => { let h = 7; for (const x of String(s)) h = (h * 31 + x.codePointAt(0)) >>> 0; return h; };
  const dib = n => { const x = norm(n), d = D.find(([r]) => r.test(x)); return d ? d[1] : ""; }, esc = s => String(s).replace(/[&<>"]/g, a => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[a]));
  /* ico: el icono de una plantilla o de una actividad (va cuando el nombre no dice el tema) */
  const html = (n, id, ico) => { const p = hash(id || n) % 6 + 1, d = dib(n); return `<span class="prt" style="background:var(--p${p});color:var(--p${p}t)">${d ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>` : ico ? `<span class="s14ico">${ico}</span>` : `<b>${esc((String(n || "?").trim().charAt(0) || "?").toUpperCase())}</b>`}</span>`; };
  return { html, dib };
})();
window.VISTA = (() => {
  "use strict";
  const R = {}, K = s => "vdmVista:" + s; let t = k => k;
  const get = s => { try { const v = localStorage.getItem(K(s)); if (v === "t" || v === "c") return v; } catch (e) {} return innerWidth < 900 ? "t" : "c"; };
  const html = s => { const v = get(s); return `<span class="vista" role="group" aria-label="${t("vsT")}" data-vista="${s}">${[["t", "▤", "vsTabla"], ["c", "▦", "vsTarj"]].map(([k, i, l]) => `<button type="button" data-vk="${k}" aria-pressed="${v === k}" title="${t(l)}" aria-label="${t(l)}">${i}<span> ${t(l)}</span></button>`).join("")}</span>`; };
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-vk]"), w = b && b.closest("[data-vista]"); if (!w) return; const s = w.dataset.vista; if (get(s) === b.dataset.vk) return; try { localStorage.setItem(K(s), b.dataset.vk); } catch (x) {} pinta(s); if (R[s]) R[s](); const n = document.querySelector(`[data-vista="${s}"] [data-vk="${b.dataset.vk}"]`); if (n) n.focus({ preventScroll: true }); });
  function pinta(s) { document.querySelectorAll("[data-vistah]").forEach(e => { if (!s || e.dataset.vistah === s) e.innerHTML = html(e.dataset.vistah); }); }
  return { get, html, pinta, cls: s => get(s) === "t" ? " tabla" : "", def: (s, f) => { R[s] = f; }, init: f => { t = f; } };
})();
