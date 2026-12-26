"""Fase 14A · editor de Flashcards tipo Quizlet (modo demo).   python3 test-14a-demo.py [d|m|all]
   A. Sin ventana previa: «＋ Nuevas flashcards» abre el editor (título, descripción, idiomas, privado/público, importar a la vista);
      un borrador vacío no crea nada.
   B. ACEPTACIÓN: banco de 20 palabras escrito con el teclado (Tab, Ctrl+Enter) sin abrir NINGUNA ventana; se guarda solo y al reabrir está igual
      (artículo «el …» separado, imagen automática por la palabra).
   C. Teclado: Ctrl+Enter en medio inserta debajo · Alt+↑ mueve · Enter baja.
   D. Más de 2 idiomas: 2 visibles y el resto al desplegar ▸ (con contador) · cambiar idioma (intercambio) · ⇄.
   E. Importar: pegar varias líneas en una casilla · «Pegar lista» dentro del editor · JSON con error → línea (sin ventana) ·
      JSON de flashcards en un borrador (título, descripción, idiomas, imágenes por nombre) · CSV en un set con fichas.
   F. Imágenes → palabras (nombre del archivo; a una fila que ya tiene la palabra) · elegir imagen en una fila vacía pone la palabra.
   G. Se conserva: carpetas, pantalla completa, enlace, ⋯ (caras, columnas, exportar, seleccionar), público/privado.
   M. Móvil 390 px: palabra y traducción una encima de otra, sin barra horizontal, «＋ Añadir tarjeta».
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, json, os, io, tempfile, traceback
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
URL = os.environ.get("VDM_URL", "http://localhost:8765/index.html")
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra)[:400] if (extra and not cond) else ""))
DB = "JSON.parse(localStorage.getItem('vdmDemoDB')||'{}')"
def db(p, path): return p.evaluate(f"(path) => {{ let o = {DB}; for (const k of path.split('/')) {{ if (o == null) return null; o = o[k]; }} return o ?? null; }}", path)
def uid(p): return p.evaluate("JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid")
def vis(p, sel):
    try: return p.locator(sel).first.is_visible()
    except Exception: return False
def nav(p, k, label):
    if k in ("vlib", "cl", "banks", "vid") and not p.locator(f"[data-nav={k}]:visible").count() and p.locator("[data-nav=mat]:visible").count(): p.locator("[data-nav=mat]:visible").first.click(); p.wait_for_timeout(300)      # v0.44-b1 (R4): en el móvil están dentro de «Material»
    if p.locator(f"[data-nav={k}]:visible").count(): p.locator(f"[data-nav={k}]:visible").first.click()
    else: p.locator("[data-nav=more]:visible").first.click(); p.wait_for_timeout(250); p.locator("#menu button[data-i]", has_text=label).first.click()
    p.wait_for_timeout(500)
PNG1 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
def png_file(name, color):
    from PIL import Image
    d = tempfile.mkdtemp(); path = os.path.join(d, name); Image.new("RGB", (64, 64), color).save(path); return path
def seed():
    img = lambda n: {"name": n, "key": n, "w": 1, "h": 1, "size": 10, "createdAt": 1}
    return {"images": {"im_perro": img("perro"), "im_gato": img("gato"), "im_vaca": img("vaca"), "im_lobo": img("lobo")},
            "imgdata": {"im_perro": PNG1, "im_gato": PNG1, "im_vaca": PNG1, "im_lobo": PNG1},
            "vlib": {"f": {"fo1": {"name": "Carpeta 7", "parent": "", "color": "", "order": 0, "createdAt": 1, "updatedAt": 1}},
                     "s": {"v1": {"name": "Granja", "folder": "", "cols": [{"id": "img", "type": "img", "label": "Imagen"}, {"id": "es", "type": "text", "lang": "es", "label": "Español", "art": True, "syl": True}, {"id": "et", "type": "text", "lang": "et", "label": "Estonio"}], "n": 2, "order": 1, "createdAt": 1, "updatedAt": 1}},
                     "c": {"v1": {"c1": {"v": {"es": "perro", "et": "koer"}, "pos": 0}, "c2": {"v": {"es": "gato", "et": "kass"}, "pos": 1}}}}}
def inject(p):
    u = uid(p); d = p.evaluate(DB); T = d.setdefault("teachers", {}).setdefault(u, {}); T.update(seed())
    p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d); return u
WATCH = """() => { window.__modals = 0; const m = document.getElementById('modal'); let was = m.classList.contains('on');
  new MutationObserver(() => { const on = m.classList.contains('on'); if (on && !was) window.__modals++; was = on; }).observe(m, {attributes: true, attributeFilter: ['class']}); }"""
def sets(p, u): return db(p, f"teachers/{u}/vlib/s") or {}
def set_by(p, u, name): return next(((k, s) for k, s in sets(p, u).items() if s.get("name") == name), (None, None))
def cards(p, u, sid): return sorted((db(p, f"teachers/{u}/vlib/c/{sid}") or {}).values(), key=lambda c: c.get("pos", 0))
def rows(p): return p.locator("#vlEd tbody tr[data-id]")
def real_rows(p): return p.locator("#vlEd tbody tr[data-id]:not(.blank)")
def paste_into(p, sel, text):
    p.evaluate("""([sel, text]) => { const el = document.querySelector(sel); el.focus(); const dt = new DataTransfer(); dt.setData('text/plain', text);
      el.dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true})); }""", [sel, text])
def open_set(p, name):
    nav(p, "vlib", "Flashcards")
    if vis(p, "#vlEdBack"): p.click("#vlEdBack"); p.wait_for_timeout(400)
    p.fill("#vlQ", name); p.wait_for_timeout(300)                                     # búsqueda: encuentra el set esté en la carpeta que esté
    p.locator("#vlPane [data-k]", has_text=name).first.dblclick(); p.wait_for_selector("#vlEdTitle"); p.wait_for_timeout(600)

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile, accept_downloads=True)
        p = ctx.new_page(); p.set_default_timeout(10000)
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e) + " " + str(getattr(e, "stack", ""))[:600]))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "ERR_" not in m.text else None)
        p.on("dialog", lambda d: d.accept())
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        u = inject(p); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1200)
        if mobile: return run_mobile(p, b, tag, u)
        nav(p, "vlib", "Flashcards"); p.evaluate(WATCH)
        # ---------- A. sin ventana previa ----------
        p.click("#vlNewS"); p.wait_for_timeout(500)
        ok(tag + " A1 «＋ Nuevas flashcards» abre el editor directamente (sin ventana) con el cursor en el título", p.evaluate("window.__modals") == 0 and vis(p, "#vlEdTitle") and p.evaluate("document.activeElement.id") == "vlEdTitle")
        top = p.inner_text("#vlEd")
        ok(tag + " A2 cabecera: descripción, idiomas ES ↔ ET, y a la vista: Pegar lista · Excel/CSV · JSON · Imágenes → palabras",
           vis(p, "#vlEdDesc") and p.input_value("#vlEdL1") == "es" and p.input_value("#vlEdL2") == "et" and all(x in top for x in ["Pegar lista", "Excel/CSV", "JSON", "Imágenes → palabras"]), top[:300])
        n0 = len(sets(p, u)); p.click("#vlEdBack"); p.wait_for_timeout(700)
        ok(tag + " A3 borrador vacío → al salir no queda ningún set vacío", len(sets(p, u)) == n0 and not vis(p, "#vlEdTitle"))
        # ---------- B. aceptación: 20 palabras sin ventana ----------
        p.locator("#vlPane [data-k]", has_text="Carpeta 7").first.dblclick(); p.wait_for_timeout(400)
        p.evaluate("window.__modals = 0")
        p.click("#vlNewS"); p.wait_for_timeout(400)
        W = [("el perro", "koer"), ("el gato", "kass"), ("la vaca", "lehm"), ("el caballo", "hobune"), ("la oveja", "lammas"), ("el cerdo", "siga"), ("la gallina", "kana"), ("el pato", "part"),
             ("el conejo", "jänes"), ("la cabra", "kits"), ("el burro", "eesel"), ("el gallo", "kukk"), ("el ratón", "hiir"), ("el lobo", "hunt"), ("el zorro", "rebane"), ("el oso", "karu"),
             ("el pez", "kala"), ("el pájaro", "lind"), ("la rana", "konn"), ("la abeja", "mesilane")]
        p.keyboard.type("Animales de la granja"); p.keyboard.press("Enter"); p.keyboard.type("Vocabulario de 5.º"); p.keyboard.press("Enter")
        for es, et in W:
            p.keyboard.type(es); p.keyboard.press("Tab"); p.keyboard.type(et); p.keyboard.press("Control+Enter")
        p.wait_for_timeout(1500)
        sid, s = set_by(p, u, "Animales de la granja"); C = cards(p, u, sid) if sid else []
        ok(tag + " B1 ACEPTACIÓN: banco de 20 palabras escrito con el teclado sin abrir ninguna ventana", p.evaluate("window.__modals") == 0 and len(C) == 20 and real_rows(p).count() == 20, (p.evaluate("window.__modals"), len(C)))
        ok(tag + " B2 guardado solo: título, descripción, carpeta, idiomas ES/ET; «el perro» → artículo + palabra; orden", s and s.get("desc") == "Vocabulario de 5.º" and s.get("folder") == "fo1" and [c["id"] for c in s["cols"]] == ["img", "es", "et"]
           and C[0]["v"] == {"es": "perro", "et": "koer"} and C[0].get("a") == {"es": "el"} and C[19]["v"]["et"] == "mesilane" and C[13]["v"]["es"] == "lobo", (s, C[:2]))
        ok(tag + " B3 imagen automática por la palabra (perro, gato, vaca, lobo de la biblioteca de imágenes)", rows(p).nth(0).locator(".imgbtn.has").count() == 1 and rows(p).nth(13).locator(".imgbtn.has").count() == 1 and rows(p).nth(3).locator(".imgbtn.has").count() == 0)
        open_set(p, "Granja"); open_set(p, "Animales de la granja")
        ok(tag + " B4 al reabrir: las 20 tarjetas en orden, con título y descripción", real_rows(p).count() == 20 and p.input_value("#vlEdTitle") == "Animales de la granja" and p.input_value("#vlEdDesc") == "Vocabulario de 5.º"
           and real_rows(p).nth(2).locator("[data-v=es]").input_value() == "vaca" and real_rows(p).nth(2).locator("select[data-a=es]").input_value() == "la")
        # ---------- C. teclado ----------
        real_rows(p).nth(2).locator("[data-v=et]").click(); p.keyboard.press("Control+Enter"); p.wait_for_timeout(200)
        foc = p.evaluate("(() => { const tr = document.activeElement.closest('tr'); return [...document.querySelectorAll('#vlEd tbody tr[data-id]')].indexOf(tr); })()")
        p.keyboard.type("el ternero"); p.keyboard.press("Tab"); p.keyboard.type("vasikas"); p.wait_for_timeout(1200)
        C = cards(p, u, sid)
        ok(tag + " C1 Ctrl+Enter en medio: tarjeta nueva justo debajo (posición 4) con el cursor en la palabra", foc == 3 and len(C) == 21 and C[3]["v"] == {"es": "ternero", "et": "vasikas"} and C[3].get("a") == {"es": "el"}, (foc, C[3] if len(C) > 3 else None))
        p.keyboard.press("Alt+ArrowUp"); p.wait_for_timeout(1000); C = cards(p, u, sid)
        ok(tag + " C2 Alt+↑ mueve la fila hacia arriba (se guarda)", C[2]["v"]["es"] == "ternero" and C[3]["v"]["es"] == "vaca")
        real_rows(p).nth(0).locator("[data-v=es]").click(); p.keyboard.press("Enter")
        ok(tag + " C3 Enter baja a la misma casilla de la fila siguiente", p.evaluate("document.activeElement.value") == "gato")
        # ---------- D. más de 2 idiomas ----------
        p.click("#vlEdLAdd"); p.wait_for_timeout(900)
        s = sets(p, u)[sid]
        mv = p.evaluate("matchMedia('(max-width:640px)').matches")      # v0.41-b2: en el ordenador, una columna por idioma; en el móvil, 2 y el resto en ▸
        ok(tag + " D1 ＋ Idioma → inglés como 3.ª columna; visible en el ordenador, en ▸ en el móvil", [c["id"] for c in s["cols"]] == ["img", "es", "et", "en"] and real_rows(p).nth(0).locator("input[data-v]").count() == (2 if mv else 3) and p.locator("#vlEdLx select").count() == 1)
        r0 = real_rows(p).nth(0); r0.locator("[data-more]").click(); p.wait_for_timeout(300)
        det = p.locator("#vlEd tr.vldet").first
        ok(tag + " D2 ▸ despliega la fila: sílabas y, en el móvil, inglés", det.locator("[data-v=en]").count() == (1 if mv else 0) and det.locator("[data-sy=es]").count() == 1)
        (det if mv else r0).locator("[data-v=en]").fill("dog"); p.wait_for_timeout(1100)
        ok(tag + " D3 lo escrito en el tercer idioma se guarda (en el móvil, el ▸ cuenta lo escondido)", cards(p, u, sid)[0]["v"].get("en") == "dog" and (not mv or "1" in real_rows(p).nth(0).locator("[data-more]").inner_text()))
        p.select_option("#vlEdL2", "en"); p.wait_for_timeout(1000); s = sets(p, u)[sid]
        ok(tag + " D4 elegir «Inglés» como 2.º idioma: se intercambia con el estonio (ninguna palabra se pierde)", [c["id"] for c in s["cols"]] == ["img", "es", "en", "et"] and real_rows(p).nth(0).locator("[data-v=en]").input_value() == "dog" and cards(p, u, sid)[0]["v"]["et"] == "koer")
        p.click("#vlEdSwap"); p.wait_for_timeout(1000); s = sets(p, u)[sid]
        ok(tag + " D5 ⇄ intercambia los dos idiomas visibles (y las caras de las flashcards)", [c["id"] for c in s["cols"]] == ["img", "en", "es", "et"] and "en" in s["fc"]["front"] and "es" in s["fc"]["back"], s.get("fc"))
        p.click("#vlEdSwap"); p.wait_for_timeout(700); p.select_option("#vlEdL2", "et"); p.wait_for_timeout(700)
        p.locator("#vlEdLx [data-xlrm]").first.click(); p.wait_for_timeout(300)
        if vis(p, "#mOk"): p.click("#mOk")
        p.wait_for_timeout(900); s = sets(p, u)[sid]
        ok(tag + " D6 ✕ quita un idioma (con aviso si tiene palabras)", [c["id"] for c in s["cols"]] == ["img", "es", "et"])
        # ---------- E. importar ----------
        p.evaluate("window.__modals = 0")
        paste_into(p, "#vlEd tbody tr.blank [data-v=es]", "la ardilla ; orav\nel ciervo ; hirv\nel búho ; öökull"); p.wait_for_timeout(1200)
        C = cards(p, u, sid)
        ok(tag + " E1 pegar varias líneas en una casilla → una tarjeta por línea", len(C) == 24 and C[-1]["v"] == {"es": "búho", "et": "öökull"} and C[-3].get("a") == {"es": "la"}, len(C))
        p.click("#vlEdPaste"); p.wait_for_timeout(300)
        ok(tag + " E2 «Pegar lista» se abre dentro del editor (sin ventana)", vis(p, "#vlPP textarea") and p.evaluate("window.__modals") == 0)
        p.fill("#vlPPt", "la tortuga\tkilpkonn\nel perro\tkoer\nla foca\thüljes"); p.wait_for_timeout(300)
        sm = p.inner_text("#vlPPsum")
        ok(tag + " E3 vista previa: 2 nuevas y 1 repetida (perro), separador automático (tabulador de Excel)", "2" in p.inner_text("#vlPPok") and "1" in sm, sm)
        p.click("#vlPPok"); p.wait_for_timeout(1200); C = cards(p, u, sid)
        ok(tag + " E4 «Añadir 2» → tarjetas añadidas y el panel se cierra", len(C) == 26 and C[-1]["v"]["es"] == "foca" and not vis(p, "#vlPP textarea"))
        p.click("#vlEdPaste"); p.fill("#vlPPt", '{\n "titulo": "x",\n "tarjetas": [\n  {"es": "uno", "et": "üks"}\n  {"es": "dos"}\n ]\n}'); p.wait_for_timeout(300)
        sm = p.inner_text("#vlPPsum")
        ok(tag + " E5 JSON pegado con un error → «línea 4» y qué pasa (falta una coma), sin ventana", "línea 4" in sm and "coma" in sm and p.locator("#vlPPok").is_disabled() and p.evaluate("window.__modals") == 0, sm)
        p.click("#vlPPx")
        bad = os.path.join(tempfile.mkdtemp(), "malo.json"); open(bad, "w", encoding="utf-8").write('{\n  "titulo": "Malo",\n  "tarjetas": [\n    {"es": "uno" "et": "üks"}\n  ]\n}')
        p.set_input_files("#vlEdJsonF", bad); p.wait_for_timeout(800); im = p.inner_text("#vlImpMsg") if p.locator("#vlImpMsg").count() else ""
        ok(tag + " E6 archivo JSON con error → aviso con la línea dentro del editor (sin ventana) y nada importado", "línea 4" in im and "malo.json" in im and p.evaluate("window.__modals") == 0 and len(cards(p, u, sid)) == 26, im)
        csv = os.path.join(tempfile.mkdtemp(), "mas.csv"); open(csv, "w", encoding="utf-8").write("español;estonio\nel toro;pull\nla mosca;kärbes\nel gato;kass\n")
        p.set_input_files("#vlEdFile", csv); p.wait_for_timeout(1300); C = cards(p, u, sid)
        ok(tag + " E7 CSV en un set con tarjetas: 2 nuevas, la repetida no", len(C) == 28 and C[-2]["v"] == {"es": "toro", "et": "pull"} and C[-2].get("a") == {"es": "el"})
        # JSON de flashcards en un borrador nuevo
        p.click("#vlEdBack"); p.wait_for_timeout(500); p.evaluate("window.__modals = 0"); p.click("#vlNewS"); p.wait_for_timeout(400)
        good = os.path.join(tempfile.mkdtemp(), "colores.json"); json.dump({"titulo": "Colores", "descripcion": "Los colores en inglés", "idiomas": ["es", "en"],
            "tarjetas": [{"es": "rojo", "en": "red"}, {"es": "el perro", "en": "dog", "imagen": "perro"}, ["azul", "blue"], {"es": "", "en": ""}]}, open(good, "w", encoding="utf-8"), ensure_ascii=False)
        p.set_input_files("#vlEdJsonF", good); p.wait_for_timeout(1500)
        sid2, s2 = set_by(p, u, "Colores"); C2 = cards(p, u, sid2) if sid2 else []
        im = p.inner_text("#vlImpMsg") if p.locator("#vlImpMsg").count() else ""
        ok(tag + " E8 JSON de flashcards en un borrador: título, descripción e idiomas del JSON, imagen por nombre", s2 and s2.get("desc") == "Los colores en inglés" and [c.get("lang") for c in s2["cols"] if c["type"] != "img"] == ["es", "en"]
           and len(C2) == 3 and C2[1].get("img") == "im_perro" and C2[1].get("a") == {"es": "el"} and C2[2]["v"] == {"es": "azul", "en": "blue"}, (s2, C2))
        ok(tag + " E9 …y avisa de la tarjeta vacía con su número y línea, sin ventana", "Tarjeta 4" in im and p.evaluate("window.__modals") == 0, im)
        # ---------- F. imágenes → palabras ----------
        f1, f2, f3 = png_file("caballo.png", "red"), png_file("el_burro-2.png", "blue"), png_file("rojo.png", "green")
        p.set_input_files("#vlEdImgF", [f1, f2, f3]); p.wait_for_selector("#uOk"); p.wait_for_timeout(500); p.click("#uOk"); p.wait_for_timeout(2500)
        C2 = cards(p, u, sid2); imgs = db(p, f"teachers/{u}/images") or {}
        byw = {c["v"].get("es"): c for c in C2}
        ok(tag + " F1 🖼 Imágenes → palabras: una tarjeta por imagen con la palabra del nombre («el_burro-2.png» → el burro)", "caballo" in byw and "burro" in byw and byw["burro"].get("a") == {"es": "el"} and byw["caballo"].get("imgM") and imgs.get(byw["caballo"].get("img"), {}).get("name") == "caballo", list(byw))
        ok(tag + " F2 …y si ya hay una tarjeta con esa palabra, la imagen va a esa tarjeta (rojo)", len(C2) == 5 and byw["rojo"].get("img") and byw["rojo"].get("imgM"), len(C2))
        p.locator("#vlEd tbody tr.blank [data-pick]").click(); p.wait_for_selector("#kQ"); p.fill("#kQ", "lobo"); p.wait_for_timeout(300)
        p.locator("#kAll [data-id=im_lobo]").click(); p.wait_for_timeout(1300)
        C2 = cards(p, u, sid2)
        ok(tag + " F3 elegir imagen en una fila vacía → la palabra sale del nombre de la imagen («lobo»)", any(c["v"].get("es") == "lobo" and c.get("img") == "im_lobo" for c in C2), [c["v"] for c in C2])
        # ---------- G. se conserva ----------
        ok(tag + " G1 🌐 Público no sale (escondido hasta la Fase 17, v0.41-b2)", p.locator("[data-vis]").count() == 0)
        p.click("#vlEdMore"); p.wait_for_timeout(200); mt = p.inner_text("#menu")
        ok(tag + " G2 ⋯: caras de las flashcards, columnas, exportar, seleccionar tarjetas, voz lenta", all(x in mt for x in ["Ajustes de flashcards", "Columnas", "Exportar", "Seleccionar", "Voz"]) or all(x in mt for x in ["⚙", "▥", "⬇", "☑", "🔊"]), mt)
        p.locator("#menu button", has_text="Seleccionar").first.click(); p.wait_for_timeout(300)
        ok(tag + " G3 «Seleccionar tarjetas» muestra las casillas para copiar o mover filas", vis(p, "#vlEd tbody tr[data-id] [data-sel]"))
        real_rows(p).nth(0).locator("[data-sel]").check(); p.wait_for_timeout(200)
        ok(tag + " G4 …con la barra de copiar/mover/borrar", vis(p, "#vlEdSel.on"))
        p.click("#vlEdSelX"); p.wait_for_timeout(200)
        p.click("#vlEdPub"); p.wait_for_timeout(1200)
        ok(tag + " G5 🔗 enlace/QR publicado como siempre", bool((sets(p, u).get(sid2) or {}).get("pub")))
        if vis(p, "#mbox"): p.keyboard.press("Escape"); p.wait_for_timeout(300)
        if p.locator(".qrov [data-x]").count(): p.locator(".qrov [data-x]").first.click(); p.wait_for_timeout(300)      # 14D·b2: el QR ya sale sin conexión (librería dentro de la app)
        p.click("#vlEdFc"); p.wait_for_timeout(1000)
        ok(tag + " G6 🃏 flashcards a pantalla completa", vis(p, "#sVfc.on"))
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        if vis(p, "#sVfc.on"): p.locator("#sVfc .btn").first.click(); p.wait_for_timeout(400)
        nav(p, "vlib", "Flashcards"); p.wait_for_timeout(400)
        if vis(p, "#vlEdBack"): p.click("#vlEdBack"); p.wait_for_timeout(400)
        p.evaluate("() => VL.applyNav({ vf: 'fo1' })"); p.wait_for_timeout(300)      # v0.45 (fallo 49): pulsar «Flashcards» con una lista abierta lleva a la lista de arriba del todo
        pane = p.inner_text("#vlPane")
        ok(tag + " G7 explorador: «Animales de la granja» dentro de «Carpeta 7»; «Colores»; sin 🌐 hasta la Fase 17", "Colores" in pane and "🌐" not in pane and (sets(p, u).get(sid) or {}).get("folder") == "fo1", pane[:300])
        p.screenshot(path="/tmp/t14a_D.png", full_page=True); b.close()

def run_mobile(p, b, tag, u):
    nav(p, "vlib", "Flashcards"); p.evaluate(WATCH)
    p.click("#vlNewS"); p.wait_for_timeout(500)
    p.fill("#vlEdTitle", "Móvil"); r = rows(p).nth(0)
    r.locator("[data-v=es]").fill("perro"); r.locator("[data-v=et]").fill("koer"); p.wait_for_timeout(300)
    a, c = rows(p).nth(0).locator("td.c-l1").bounding_box(), rows(p).nth(0).locator("td.c-l2").bounding_box()
    ok(tag + " M1 sin ventana previa en el móvil; palabra y traducción una encima de otra", p.evaluate("window.__modals") == 0 and c["y"] > a["y"] + 10 and abs(c["x"] - a["x"]) < 5, (a, c))
    ok(tag + " M2 sin barra horizontal en la tabla", p.evaluate("(() => { const w = document.querySelector('#vlEd .twrap'); return w.scrollWidth <= w.clientWidth + 2; })()"))
    p.click("#vlEdAdd"); p.wait_for_timeout(200); p.keyboard.type("gato"); p.wait_for_timeout(200)
    rows(p).nth(1).locator("[data-v=et]").fill("kass"); p.click("#vlEdAdd"); p.wait_for_timeout(200); p.keyboard.type("vaca"); p.wait_for_timeout(1500)
    sid, s = set_by(p, u, "Móvil"); C = cards(p, u, sid) if sid else []
    ok(tag + " M3 «＋ Añadir tarjeta» y guardado solo", len(C) == 3 and C[1]["v"] == {"es": "gato", "et": "kass"} and C[2]["v"]["es"] == "vaca", C)
    ok(tag + " M4 importar a la vista en el móvil (Pegar lista, Excel/CSV, JSON, Imágenes)", all(vis(p, x) for x in ["#vlEdPaste", "#vlEdImp", "#vlEdJson", "#vlEdImgs"]))
    p.screenshot(path="/tmp/t14a_M.png", full_page=True); b.close()

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    try:
        if mode in ("d", "all"): run(False)
        if mode in ("m", "all"): run(True)
    except Exception: traceback.print_exc(); res.append(("excepción", False))
    print("\nErrores de página:", "; ".join(errs[:8]) if errs else "ninguno")
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) and not errs else 1)
