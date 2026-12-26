"""Fase 14B · Sets: lista y creación (modo demo).   python3 test-14b-demo.py [d|m|all]
   A. Lista única (sets y plantillas, sin pestañas): tarjeta tipo Blooket (portada, «N preguntas» o el tipo de plantilla, ☆, ▶ Jugar, 📝 Asignar, ✏ 🗑 ⋯),
      filtro Todos/Sets/Plantillas, buscador, ordenar, carpetas (también para plantillas, y el editor de plantillas no las pierde), ⋯ por tipo,
      copiar, fusionar, papelera de los tres tipos (con todo su contenido), jugar, asignar, Guardadas → Partidas, Enlaces → Vídeos, «Atrás» del navegador.
   B. «Crear set» (pantalla, no ventana): manual · ACEPTACIÓN: tener/estar en un pegado → 40 «Clasifica» · aviso al jugar con tipos nuevos y el editor
      antiguo no los pierde · ACEPTACIÓN: JSON con error → aviso con la línea · JSON (§3.8) y CSV con errores por pregunta · texto para ChatGPT ·
      desde Flashcards (Traduce y 🎲) · plantilla con palabras · título obligatorio.
   C. ⭐ Favoritos con la misma tarjeta.   M. Móvil 390 px: lista, filtro y crear set con un pegado.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, json, os, tempfile, traceback, importlib.util
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("t140", os.path.join(HERE, "test-14-0-demo.py")); T = importlib.util.module_from_spec(_s); _s.loader.exec_module(T)   # datos antiguos de ejemplo
URL = T.URL; db = T.db; vis = T.vis; nav = T.nav
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra)[:400] if (extra and not cond) else ""))
def card(p, name): return p.locator("#bList .s14card", has=p.locator(".bname", has_text=name)).first
def sets(p, u): return db(p, f"teachers/{u}/sets") or {}
def set_by(p, u, title): return next(((k, h) for k, h in sets(p, u).items() if h.get("titulo") == title), (None, None))
def to_sets(p):
    if vis(p, "#seWin.on"): p.locator("#seWin [data-w=cancel]").click(); p.wait_for_timeout(200); vis(p, "#modal.on") and p.click("#mOk")
    if vis(p, "#pSetEd [data-se=back]"): p.locator("#pSetEd [data-se=back]").click(); p.wait_for_timeout(400)      # 14C: editor nuevo
    nav(p, "banks", "Sets")
    if vis(p, "#nsBack"): p.click("#nsBack"); p.wait_for_timeout(300)
    if vis(p, "#eBack"): p.click("#eBack"); p.wait_for_timeout(400)
    if p.locator("[data-bcrumb='']").count() and vis(p, "[data-bcrumb='']"): p.locator("[data-bcrumb='']").first.click(); p.wait_for_timeout(300)
    if vis(p, "#bKind [data-skind=all]"): p.locator("#bKind [data-skind=all]").click(); p.wait_for_timeout(250)
    if vis(p, "#bSearch") and p.input_value("#bSearch"): p.fill("#bSearch", ""); p.wait_for_timeout(250)
def menu_text(p, name):
    card(p, name).locator("[data-smore]").click(); p.wait_for_timeout(250); t = p.inner_text("#menu"); p.keyboard.press("Escape"); p.wait_for_timeout(150)
    if vis(p, "#menu.on"): p.mouse.click(5, 5); p.wait_for_timeout(150)
    return t
def menu_pick(p, name, label):
    card(p, name).locator("[data-smore]").click(); p.wait_for_timeout(250); p.locator("#menu button", has_text=label).first.click(); p.wait_for_timeout(400)
def new_set(p, forma="manual"):
    to_sets(p); p.click("#bNew"); p.wait_for_selector("#nsTitle")
    if forma != "manual": p.locator(f"[data-nsf={forma}]").click(); p.wait_for_timeout(250)
TENER = ["fiebre", "frío", "calor", "hambre", "sed", "sueño", "miedo", "prisa", "razón", "suerte", "dolor de cabeza", "dolor de muelas", "tos", "gripe", "catarro", "alergia", "ganas", "cuidado", "vergüenza", "celos"]
ESTAR = ["cansado", "enfermo", "resfriado", "mareado", "triste", "contento", "nervioso", "aburrido", "preocupado", "enfadado", "tranquilo", "ocupado", "listo", "solo", "harto", "de pie", "sentado", "de vacaciones", "de buen humor", "en forma"]
WATCH = """() => { window.__modals = 0; const m = document.getElementById('modal'); let was = m.classList.contains('on');
  new MutationObserver(() => { const on = m.classList.contains('on'); if (on && !was) window.__modals++; was = on; }).observe(m, {attributes: true, attributeFilter: ['class']}); }"""

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile, accept_downloads=True, permissions=["clipboard-read", "clipboard-write"])
        p = ctx.new_page(); p.set_default_timeout(10000)
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e) + " " + str(getattr(e, "stack", ""))[:300]))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "ERR_" not in m.text else None)
        p.on("dialog", lambda d: d.accept())
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        u = T.inject(p); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1500)
        p.evaluate(WATCH)
        if mobile: return run_mobile(p, b, tag, u)
        # ---------- A. lista ----------
        to_sets(p)
        if vis(p, "#s14Ok"): p.click("#s14Ok"); p.wait_for_timeout(200)
        lst = p.inner_text("#bList"); kinds = p.inner_text("#bKind")
        ok(tag + " A1 Sets sin pestañas: una sola lista con sets y plantillas («3 preguntas», «Sopa de letras», «Parejas») y filtro Todos 4 · Sets 2 · Plantillas 2",
           not vis(p, "#aTabsL .tab") and "Capitales" in lst and "3 preguntas" in lst and "Sopa de animales" in lst and "Sopa de letras" in lst and "Parejas de animales" in lst and "Todos 4" in kinds and "Sets 2" in kinds and "Plantillas 2" in kinds, (lst[:300], kinds))
        c = card(p, "Capitales")
        ok(tag + " A2 tarjeta: portada, etiqueta, ☆, ▶ Jugar, 📝 Asignar, ✏ 🗑 ⋯", all(c.locator(x).count() == 1 for x in [".bcov", ".s14lab", "[data-star]", "[data-splay]", "[data-shw]", "[data-sedit]", "[data-sdel]", "[data-smore]"]) and "Jugar" in c.inner_text())
        p.locator("#bKind [data-skind=tpl]").click(); p.wait_for_timeout(300); lt = p.inner_text("#bList")
        p.locator("#bKind [data-skind=q]").click(); p.wait_for_timeout(300); lq = p.inner_text("#bList")
        ok(tag + " A3 filtro: Plantillas → solo las 2 plantillas · Sets → solo los sets manuales", "Sopa de animales" in lt and "Parejas de animales" in lt and "Capitales" not in lt and "Capitales" in lq and "Sopa" not in lq)
        p.locator("#bKind [data-skind=all]").click(); p.fill("#bSearch", "anim"); p.wait_for_timeout(300); ls = p.inner_text("#bList")
        ok(tag + " A4 buscador: encuentra en todas las carpetas (Animales dentro de «Carpeta 7»)", "Animales" in ls and "Sopa de animales" in ls and "Parejas de animales" in ls and "Capitales" not in ls)
        p.fill("#bSearch", ""); p.select_option("#bSort", "n"); p.wait_for_timeout(300)
        names = p.locator("#bList .s14card .bname").all_inner_texts()
        ok(tag + " A5 ordenar A → Z", names == sorted(names, key=lambda x: x.lower()), names)
        mq, me, mp = menu_text(p, "Capitales"), menu_text(p, "Sopa de animales"), menu_text(p, "Parejas de animales")
        ok(tag + " A6 ⋯ del set: imprimir, mover, copiar, fusionar, título, jugar ya, pizarra, compartir, exportar, borrar", all(x in mq for x in ["Imprimir", "Mover", "Copiar", "Fusionar", "Título", "Jugar ya", "Pizarra", "Compartir", "Exportar", "Borrar"]), mq)
        ok(tag + " A7 ⋯ de la plantilla: Individual, mover, copiar, fusionar, convertir, enlace, resultados · clásica: Individual, imprimir, sin fusionar", all(x in me for x in ["Individual", "Mover", "Copiar", "Fusionar", "Convertir", "Resultados"]) and "Individual" in mp and "Imprimir" in mp and "Fusionar" not in mp, (me, mp))
        menu_pick(p, "Sopa de animales", "Mover"); p.select_option("#mCat", "f1"); p.click("#mOk"); p.wait_for_timeout(700)
        W = "VDSets.wrap(VDSets._raw())"                                                 # el backend con el adaptador (lo que usan los editores antiguos)
        ex = p.evaluate(f"(async () => await {W}.get('teachers/{u}/ex/e1'))()")
        ok(tag + " A8 una plantilla se mueve a una carpeta (la forma antigua de la plantilla no se entera)", sets(p, u)["e1"].get("carpeta") == "f1" and "Sopa de animales" not in p.inner_text("#bList") and ex and "carpeta" not in ex, ex)
        p.evaluate(f"(async () => {{ const B = {W}; const e = await B.get('teachers/{u}/ex/e1'); e.name = 'Sopa de animales'; e.items.push({{a: 'cerdo'}}); await B.set('teachers/{u}/ex/e1', e); }})()"); p.wait_for_timeout(500)
        h = sets(p, u)["e1"]
        ok(tag + " A9 al guardar desde el editor de plantillas (reescribe la plantilla entera) no se pierde la carpeta", h.get("carpeta") == "f1" and h.get("n") == 6 and h.get("titulo") == "Sopa de animales", h)
        p.locator("[data-fopen]", has_text="Carpeta 7").first.click(); p.wait_for_timeout(400)
        ok(tag + " A10 dentro de la carpeta: el set «Animales» y la plantilla «Sopa de animales»", "Animales" in p.inner_text("#bList") and "Sopa de animales" in p.inner_text("#bList"))
        to_sets(p)
        menu_pick(p, "Capitales", "Copiar"); p.wait_for_timeout(600)
        cid, ch = set_by(p, u, "Capitales (copia)")
        ok(tag + " A11 ⧉ Copiar: set nuevo con las mismas 3 preguntas (sin enlaces ni favorito)", cid and len(db(p, f"teachers/{u}/setq/{cid}") or {}) == 3 and not ch.get("share") and not ch.get("fav"), ch)
        menu_pick(p, "Capitales", "Fusionar"); p.wait_for_selector("#mgS")
        opts = p.locator("#mgS option").all_inner_texts()
        p.select_option("#mgS", "b1"); p.click("#mgOk"); p.wait_for_timeout(800)
        mid, mh = set_by(p, u, "Capitales + Animales")
        ok(tag + " A12 🔀 Fusionar (solo con sets, no plantillas): set nuevo «Capitales + Animales» con 7 preguntas; los dos originales igual", mid and len(db(p, f"teachers/{u}/setq/{mid}") or {}) == 7 and mh.get("n") == 7 and len(db(p, f"teachers/{u}/setq/b1") or {}) == 4 and len(db(p, f"teachers/{u}/setq/b2") or {}) == 3 and not any("Sopa" in o for o in opts), (mh, opts))
        card(p, "Capitales (copia)").locator("[data-sdel]").click(); p.wait_for_selector("#mOk"); p.click("#mOk"); p.wait_for_timeout(900)
        card(p, "Parejas de animales").locator("[data-sdel]").click(); p.wait_for_selector("#mOk"); p.click("#mOk"); p.wait_for_timeout(900)
        tr = db(p, f"teachers/{u}/trash") or {}
        ok(tag + " A13 🗑 a la papelera (set y plantilla clásica) con su contenido; desaparecen de la lista", cid not in sets(p, u) and "p1" not in sets(p, u) and sum(1 for x in tr.values() if x.get("kind") == "set") == 2 and not db(p, f"teachers/{u}/setq/{cid}"))
        nav(p, "settings", "Ajustes"); p.locator("[data-vsub=trash]:visible").first.click(); p.wait_for_timeout(500)
        for tid, x in tr.items():
            if x.get("kind") == "set": p.locator(f"#tList [data-res='{tid}']").click(); p.wait_for_timeout(900)
        S2 = sets(p, u)
        ok(tag + " A14 recuperar de la papelera: vuelven con sus preguntas y su contenido (plantilla clásica con su configuración)", cid in S2 and "p1" in S2 and len(db(p, f"teachers/{u}/setq/{cid}") or {}) == 3 and (db(p, f"teachers/{u}/setx/p1") or {}).get("cfg", {}).get("kind") == "pairs")
        to_sets(p); card(p, "Capitales").locator("[data-splay]").click(); p.wait_for_timeout(800)
        ok(tag + " A15 ▶ Jugar un set: elegir juego", p.locator(".gcard[data-game]").count() == 11)      # 14D: + la ficha 🖥 Pizarra
        p.goto(URL); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900); p.evaluate(WATCH); to_sets(p)
        p.fill("#bSearch", "Sopa de animales"); p.wait_for_timeout(300); card(p, "Sopa de animales").locator("[data-splay]").click(); p.wait_for_timeout(800)
        ok(tag + " A16 ▶ Jugar una plantilla: se abre la plantilla", vis(p, "#sEx.on"))
        p.goto(URL); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900); p.evaluate(WATCH); to_sets(p)
        card(p, "Capitales").locator("[data-shw]").click(); p.wait_for_timeout(700)
        ok(tag + " A17 📝 Asignar un set: deberes rápidos con el set ya puesto", vis(p, "#mbox") and "Capitales" in p.inner_text("#mbox"), p.inner_text("#mbox")[:200] if vis(p, "#mbox") else "")
        p.goto(URL); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900); p.evaluate(WATCH)
        nav(p, "games", "Partidas"); p.locator("[data-vsub=saved]:visible").first.click(); p.wait_for_timeout(500)
        ok(tag + " A18 💾 Guardadas está ahora en 📡 Partidas", "Classic guardado" in p.inner_text("#pGames"), p.inner_text("#pGames")[:300])
        nav(p, "vid", "Vídeos"); p.locator("[data-vidsub=links]").click(); p.wait_for_timeout(500)
        ok(tag + " A19 🔗 Enlaces está ahora en 🎬 Vídeos", "Escape room" in p.inner_text("#pVidWrap") and not vis(p, "#pVid"), p.inner_text("#pVidWrap")[:200])
        p.locator("[data-vidsub=vid]").click(); p.wait_for_timeout(300)
        nav(p, "banks", "Sets"); nav(p, "vlib", "Flashcards"); p.go_back(); p.wait_for_timeout(800)
        ok(tag + " A20 «Atrás» del navegador vuelve a la pantalla anterior (antes no hacía nada)", vis(p, "#pList") and not vis(p, "#pVlib"))
        # ---------- B. Crear set ----------
        p.evaluate("window.__modals = 0"); new_set(p)
        page = p.inner_text("#pNewSet")
        ok(tag + " B1 «+ Nuevo set» abre la pantalla Crear set (sin ventana): 4 formas, portada, título, descripción, carpeta, tipo, tiempo (sin 🔒/🌐 hasta la Fase 17)",
           p.evaluate("window.__modals") == 0 and p.locator("[data-nsf]").count() == 4 and all(vis(p, x) for x in ["#nsCover", "#nsTitle", "#nsDesc", "#nsFold", "#nsTipo", "#nsTime"]), page[:300])
        p.click("#nsGo"); p.wait_for_timeout(300)
        ok(tag + " B2 sin título no se crea nada", "obligatorio" in p.inner_text("#nsTErr") and vis(p, "#nsTitle"))
        n0 = len(sets(p, u)); p.fill("#nsTitle", "Vacío"); p.select_option("#nsFold", "f1"); p.fill("#nsTime", "30"); p.locator("#nsTime").dispatch_event("change"); p.click("#nsGo"); p.wait_for_timeout(1200)
        vid_, vh = set_by(p, u, "Vacío")
        ok(tag + " B3 manual: set vacío con carpeta, tipo y tiempo por defecto → se abre el editor", vid_ and len(sets(p, u)) == n0 + 1 and vh.get("carpeta") == "f1" and vh.get("tipo") == "elegir" and vh.get("tiempo") == 30 and vh.get("motor") == "q" and vis(p, "#pSetEd"), vh)
        # aceptación: tener/estar → 40 Clasifica
        new_set(p, "paste"); p.fill("#nsTitle", "Tener o estar")
        p.select_option("#nsTipo", "clasifica")
        p.fill("#nsText", "TENER: " + ", ".join(TENER) + "\nESTAR: " + ", ".join(ESTAR)); p.wait_for_timeout(500)
        pv = p.inner_text("#nsPrev")
        ok(tag + " B4 vista previa del pegado: «40 preguntas · 🗂 Clasifica · grupos: TENER, ESTAR»", "40 preguntas" in pv and "Clasifica" in pv and "TENER, ESTAR" in pv and "40" in p.inner_text("#nsGo"), pv[:300])
        p.click("#nsGo"); p.wait_for_timeout(1200)
        tid_, th = set_by(p, u, "Tener o estar"); Q = db(p, f"teachers/{u}/setq/{tid_}") or {}
        ok(tag + " B5 ACEPTACIÓN: lista de tener o estar → 40 preguntas «Clasifica» de un pegado (tarjeta «40 preguntas»)",
           tid_ and len(Q) == 40 and all(q["tipo"] == "clasifica" and q.get("grupo") in ("TENER", "ESTAR") for q in Q.values()) and th.get("grupos") == ["TENER", "ESTAR"] and th.get("nx") == 40 and th.get("n") == 0 and "40 preguntas" in card(p, "Tener o estar").inner_text() and p.evaluate("window.__modals") == 0, th)
        to_sets(p); card(p, "Tener o estar").locator("[data-splay]").click(); p.wait_for_timeout(500)
        # 14D: ya no hay aviso: se elige el juego y cada ficha dice qué usa (Classic las 40; Tenis y Flota, ninguna hasta el bloque 2)
        ok(tag + " B6 ▶ Jugar un set solo con tipos nuevos (14D): «Elige el juego» sin aviso; Classic y Tenis las usan todas (bloque 2)", not vis(p, "#mbox") and p.locator(".gcard[data-game]").count() == 11 and "Usa las 40 preguntas" in p.inner_text(".gcard[data-game=classic]") and "Usa las 40 preguntas" in p.inner_text(".gcard[data-game=tenis]"))
        p.locator("#hBack").click(); p.wait_for_timeout(400)
        card(p, "Tener o estar").locator("[data-sedit]").click(); p.wait_for_selector("#pSetEd .serow"); p.wait_for_timeout(600)
        ok(tag + " B7 (14C) el editor nuevo enseña las 40 «Clasifica» como preguntas editables", p.locator("#seList .serow").count() == 40 and "→ TENER" in p.inner_text("#seList"))
        p.locator("#pSetEd .seadd").first.click(); p.wait_for_selector("#seWin.on"); p.select_option("#swTipo", "auto"); p.wait_for_timeout(200); p.fill("#swEs", "perro")
        p.locator("#seWin [data-w=save]").click(); p.wait_for_timeout(900); Q = db(p, f"teachers/{u}/setq/{tid_}") or {}; th = sets(p, u)[tid_]
        ok(tag + " B8 añadir una pregunta no pierde las 40 «Clasifica» y el contador las cuenta todas", sum(1 for q in Q.values() if q["tipo"] == "clasifica") == 40 and len(Q) == 41 and th.get("n", 0) + th.get("nx", 0) == 41, (len(Q), th.get("n"), th.get("nx")))
        # aceptación: JSON con error → línea
        p.evaluate("window.__modals = 0"); new_set(p, "paste"); p.fill("#nsTitle", "JSON malo")
        p.fill("#nsText", '{\n  "titulo": "Tener o estar",\n  "preguntas": [\n    { "tipo": "clasifica", "texto": "fiebre", "grupo": "TENER" }\n    { "tipo": "clasifica", "texto": "cansado", "grupo": "ESTAR" }\n  ]\n}'); p.wait_for_timeout(500)
        pv = p.inner_text("#nsPrev")
        ok(tag + " B9 ACEPTACIÓN: JSON con error → aviso con la línea (4) y qué pasa; no se puede crear", "línea 4" in pv and "coma" in pv and p.locator("#nsGo").is_disabled() and p.evaluate("window.__modals") == 0, pv)
        J = '{\n "titulo": "Del JSON",\n "creacion": "manual",\n "tiempo": 25,\n "grupos": ["TENER", "ESTAR"],\n "preguntas": [\n' + \
            '  { "tipo": "clasifica", "texto": "fiebre", "grupo": "TENER" },\n  { "tipo": "ordena", "texto": "Yo tengo dolor de cabeza", "tiempo": 30 },\n' + \
            '  { "tipo": "elegir", "texto": "¿Qué es?", "imagen": "perro", "correcta": "el perro", "incorrectas": ["el gato", "el caballo", "el pájaro"] },\n' + \
            '  { "tipo": "hueco", "texto": "Mañana [estoy/estaré] de vacaciones" },\n  { "tipo": "dictado", "texto": "estoy resfriado" },\n  { "tipo": "clasifica", "texto": "cansado" }\n ]\n}'
        jf = os.path.join(tempfile.mkdtemp(), "set.json"); open(jf, "w", encoding="utf-8").write(J)
        p.fill("#nsTitle", ""); p.fill("#nsText", ""); p.set_input_files("#nsFile", jf); p.wait_for_timeout(700); pv = p.inner_text("#nsPrev")
        ok(tag + " B10 JSON (§3.8) desde archivo: 5 preguntas de 5 tipos y la mala señalada «Pregunta 6 (línea 12): falta el grupo»", "5 preguntas" in pv and "Pregunta 6 (línea 12)" in pv and "grupo" in pv, pv[:400])
        p.click("#nsGo"); p.wait_for_timeout(1200)
        jid, jh = set_by(p, u, "Del JSON"); JQ = sorted((db(p, f"teachers/{u}/setq/{jid}") or {}).values(), key=lambda q: q.get("pos", 0)) if jid else []
        ok(tag + " B11 …se crea con el título del JSON, su tiempo, la imagen por nombre y el tiempo de una pregunta", jid and len(JQ) == 5 and jh.get("tiempo") == 25 and JQ[1].get("tiempo") == 30 and (JQ[2].get("media") or {}).get("img") == "im_perro" and jh.get("n") == 1 and jh.get("nx") == 4, (jh, JQ[:3]))
        csv = os.path.join(tempfile.mkdtemp(), "preguntas.csv"); open(csv, "w", encoding="utf-8").write("tipo;texto;correcta;incorrecta 1;incorrecta 2\nelegir;¿Capital de Italia?;Roma;Madrid;París\nvf;El sol es frío;falso;;\ntraduce;el perro;koer;;\nelegir;;;;\n")
        new_set(p, "paste"); p.fill("#nsTitle", "Del CSV"); p.set_input_files("#nsFile", csv); p.wait_for_timeout(600); pv = p.inner_text("#nsPrev")
        ok(tag + " B12 CSV con cabecera (tipo por fila): 3 preguntas y la fila 5 sin texto señalada", "3 preguntas" in pv and "Línea 5" in pv, pv[:300])
        p.click("#nsGo"); p.wait_for_timeout(1200); cid2, ch2 = set_by(p, u, "Del CSV")
        ok(tag + " B13 …creado con 3 preguntas", cid2 and len(db(p, f"teachers/{u}/setq/{cid2}") or {}) == 3)
        new_set(p, "paste"); p.click("#nsGpt"); p.wait_for_timeout(400)
        clip = p.evaluate("navigator.clipboard.readText()")
        ok(tag + " B14 🤖 texto para ChatGPT copiado (formato JSON con los tipos)", "Crea un set" in clip and '"tipo": "clasifica"' in clip and "preguntas" in clip, clip[:120])
        p.click("#nsFmt"); p.wait_for_timeout(300)
        ok(tag + " B15 ❓ Formatos: un ejemplo de pegado para cada tipo (16: también ⌨ Respuesta)", p.locator("#mbox tr").count() == 16)
        p.locator("#mbox [data-close]").first.click(); p.wait_for_timeout(200)
        new_set(p, "flash"); p.locator("[data-vp=v1]").check(); p.wait_for_timeout(200)
        ok(tag + " B16 Desde Flashcards: con un set elegido, el título sale de él", p.input_value("#nsTitle") == "Granja")
        p.select_option("#nsTipo", "traduce"); p.fill("#nsTitle", "Granja traduce"); p.click("#nsGo"); p.wait_for_timeout(1300)
        gid, gh = set_by(p, u, "Granja traduce"); GQ = list((db(p, f"teachers/{u}/setq/{gid}") or {}).values()) if gid else []
        ok(tag + " B17 …cada palabra se convierte al tipo elegido (Traduce: perro → koer)", gid and len(GQ) == 3 and all(q["tipo"] == "traduce" for q in GQ) and any(q.get("texto") == "perro" and q.get("correcta") == ["koer"] for q in GQ), GQ[:2])
        new_set(p, "flash"); p.locator("[data-vp=v1]").check(); p.fill("#nsTitle", "Granja automático"); p.click("#nsGo"); p.wait_for_timeout(1500)
        aid, ah = set_by(p, u, "Granja automático")
        ok(tag + " B18 Desde Flashcards con 🎲 automático: fichas de palabra de siempre y se abre el editor", aid and ah.get("nw") == 3 and ah.get("nx") == 0 and vis(p, "#pSetEd") and p.locator("#seList .serow").count() >= 3)
        new_set(p, "tpl"); p.fill("#nsTitle", "Sopa nueva"); p.locator("[data-nstpl=sopa]").click(); p.wait_for_timeout(200)
        p.fill("#nsWords", "perro\ngato\nvaca\ncaballo"); p.click("#nsGo"); p.wait_for_timeout(1500)
        sid_, sh = set_by(p, u, "Sopa nueva")
        ok(tag + " B19 Plantilla: «Sopa de letras» con 4 palabras → se crea y se abre su editor para modificarla", sid_ and sh.get("motor") == "ex" and sh.get("creacion") == "sopa" and len((db(p, f"teachers/{u}/setx/{sid_}") or {}).get("items") or []) == 4 and vis(p, "#xeName"), sh)
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        # ---------- C. Favoritos ----------
        p.goto(URL); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900); to_sets(p)
        card(p, "Tener o estar").locator("[data-star]").click(); p.wait_for_timeout(500)
        nav(p, "fav", "Favoritos"); fv = p.inner_text("#pFav")
        ok(tag + " C1 ⭐ Favoritos con la misma tarjeta (41 preguntas, ▶ Jugar, 📝 Asignar)", "Tener o estar" in fv and "41 preguntas" in fv and p.locator("#pFav .s14card [data-splay]").count() == 1 and p.locator("#pFav .s14card [data-shw]").count() == 1, fv[:200])
        p.locator("#pFav .s14card [data-star]").click(); p.wait_for_timeout(600)
        ok(tag + " C2 quitar de Favoritos desde la tarjeta", p.locator("#pFav .s14card").count() == 0 and not sets(p, u)[tid_].get("fav"))
        p.screenshot(path="/tmp/t14b_D.png", full_page=True); b.close()

def run_mobile(p, b, tag, u):
    to_sets(p)
    if vis(p, "#s14Ok"): p.click("#s14Ok"); p.wait_for_timeout(200)
    boxes = [card(p, n).bounding_box() for n in ["Capitales", "Sopa de animales"]]
    ok(tag + " M1 lista en el móvil: tarjetas en una columna, filtro visible", all(boxes) and abs(boxes[0]["x"] - boxes[1]["x"]) < 3 and vis(p, "#bKind"), boxes)
    new_set(p, "paste"); p.fill("#nsTitle", "Móvil clasifica"); p.select_option("#nsTipo", "clasifica")
    p.fill("#nsText", "fiebre ; TENER\ncansado ; ESTAR\nhambre ; TENER"); p.wait_for_timeout(400)
    ok(tag + " M2 Crear set en el móvil: formas en 2 columnas y vista previa", "3 preguntas" in p.inner_text("#nsPrev") and p.evaluate("getComputedStyle(document.querySelector('.nsforms')).gridTemplateColumns.split(' ').length") == 2)
    p.click("#nsGo"); p.wait_for_timeout(1200); mid, mh = set_by(p, u, "Móvil clasifica")
    ok(tag + " M3 …creado (3 preguntas) y de vuelta en la lista", mid and mh.get("nx") == 3 and "Móvil clasifica" in p.inner_text("#bList"))
    p.screenshot(path="/tmp/t14b_M.png", full_page=True); b.close()

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    try:
        if mode in ("d", "all"): run(False)
        if mode in ("m", "all"): run(True)
    except Exception: traceback.print_exc(); res.append(("excepción", False))
    print("\nErrores de página:", "; ".join(errs[:8]) if errs else "ninguno")
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) and not errs else 1)
