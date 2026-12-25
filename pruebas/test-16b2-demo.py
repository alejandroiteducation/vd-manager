"""v0.41-b2 · arreglos vistos al probar la b1.1: imágenes sin cabecera, lo recién creado (Guardar · Descartar · Seguir editando) y su espera en la
   biblioteca común, un 🔊 por casilla, aviso sin voz, una columna por idioma, idioma propio de la casilla, «← Volver», búsquedas sin tildes. Escritorio y móvil, modo demo.
   python3 test-16b2-demo.py [d|m|all]     CAPTURAS=carpeta → guarda capturas"""
import os, sys, base64, io
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
from PIL import Image, ImageDraw
URL = os.environ.get("VDM_URL", "http://127.0.0.1:8765/index.html"); CAP = os.environ.get("CAPTURAS"); res, errs = [], []
def ok(tag, name, yes, extra=""): res.append(bool(yes)); print(("PASS " if yes else "FAIL ") + tag + " " + name + (" · " + str(extra)[:600] if not yes else ""), flush=True)
def b64(kind, color):
    im = Image.new("RGB", (300, 300), "white"); ImageDraw.Draw(im).ellipse((40, 40, 260, 260), fill=color); f = io.BytesIO(); im.save(f, kind); return base64.b64encode(f.getvalue()).decode()
COLS = [{"id": "img", "type": "img", "label": "Imagen"}, {"id": "es", "type": "text", "lang": "es", "label": "Español"}, {"id": "et", "type": "text", "lang": "et", "label": "Estonio"}]
VOZ = """window.__dicho = []; class U { constructor(t) { this.text = t; } }; window.SpeechSynthesisUtterance = U;
Object.defineProperty(window, "speechSynthesis", { value: { getVoices: () => [{ lang: "es-ES", name: "es" }, { lang: "en-GB", name: "en" }], speak: u => window.__dicho.push([u.text, u.lang]), cancel() {}, addEventListener() {}, speaking: false }, configurable: true });
window.VDM_BIB_MS = 250; Object.defineProperty(window, "VDM_NUEVO", { value: "", writable: false });"""

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); cx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile, locale="es-ES"); cx.add_init_script(VOZ)
        p = cx.new_page(); p.set_default_timeout(12000); p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        def db(path): return p.evaluate("(q) => q.split('/').reduce((o, k) => o == null ? null : (o[k] === undefined ? null : o[k]), JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'))", path)
        def cap(n):
            if CAP: os.makedirs(CAP, exist_ok=True); p.screenshot(path=os.path.join(CAP, tag + "x-" + n + ".png"))
        def until(js, arg=None, n=60):
            for _ in range(n):
                if p.evaluate(js, arg): return True
                p.wait_for_timeout(150)
            return False
        idle = lambda: until("() => BIB._.S.on && !BIB._.S.q.size && !BIB._.S.run", n=120)
        nav = lambda k: p.evaluate("(k) => { VDM.setMain(k); }", k)
        modal = lambda: p.locator("#modal.on #nuG").count() > 0
        fc = lambda: db("teachers/P1/vlib/s") or {}
        sets = lambda: db("teachers/P1/sets") or {}
        lleno = lambda d: {k: v for k, v in (d or {}).items() if v}
        def nueva(titulo, filas):
            p.evaluate("() => { VL.newSet(''); }"); p.wait_for_selector("#vlEdTitle"); p.wait_for_timeout(150); p.fill("#vlEdTitle", titulo)
            for es, et in filas:
                tr = p.locator("#vlEd tbody tr.blank").first; rid = tr.get_attribute("data-id"); p.fill(f"tr[data-id='{rid}'] input[data-v=es]", es); p.fill(f"tr[data-id='{rid}'] input[data-v=et]", et); p.keyboard.press("Escape")
            p.evaluate("document.activeElement.blur()"); p.wait_for_timeout(900)
        def volver():
            p.locator("#vlEdBack").click(); p.wait_for_timeout(400)
        mal = {"m1": b64("WEBP", "red"), "m2": b64("PNG", "green"), "m3": b64("JPEG", "blue")}; im = lambda n, **k: dict({"name": n, "key": n, "w": 300, "h": 300, "size": 900, "createdAt": 5}, **k)
        T = {"profile": {"catsSeeded": True, "libSeeded": True, "pwHint": True, "bibAsk": "no"},
             "images": {"m1": im("tomate"), "m2": im("hoja"), "m3": im("cielo"), "u1": im("Ucrania"), "u2": im("lluvia", pal=["es:lluvia"])}, "imgdata": {**mal, "u1": "data:image/png;base64," + mal["m2"], "u2": "data:image/png;base64," + mal["m2"]},
             "vlib": {"s": {"v": {"name": "Prueba", "folder": "", "cols": COLS, "n": 3, "order": 0, "updatedAt": 5}},
                      "c": {"v": {"r0": {"v": {"es": "camión", "et": "veoauto"}, "pos": 0}, "r1": {"v": {"es": "camión de juguete", "et": "truck"}, "lg": {"et": "en"}, "pos": 1}, "r2": {"v": {"es": "tomate", "et": "tomat"}, "img": "m1", "imgM": True, "pos": 2}}}},
             "trmem": {"es-et": {"árbol": {"y": {"puu": 5}, "n": {"võll": 5}}}}}
        p.goto(URL); p.wait_for_selector("#goTeacher")
        p.evaluate("(T) => { const d = JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'); d.profs = { P1: { st: 'ok', name: 'Uno', mail: 'uno@gmail.com', at: 1 } }; d.teachers = { P1: T }; localStorage.setItem('vdmDemoDB', JSON.stringify(d)); localStorage.setItem('vdmDemoGoogle', JSON.stringify({ uid: 'P1', name: 'Uno', mail: 'uno@gmail.com' })); }", T)
        p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)

        # ---------- 1 · imágenes sin cabecera ----------
        r = p.evaluate("async () => { const o = {}; for (const i of ['m1', 'm2', 'm3', 'u1']) o[i] = (await VDM.getImg(i)).slice(0, 23); return o; }")
        ok(tag, "A1 webp, png y jpg sin cabecera: se añade al leer; las buenas no cambian", r["m1"].startswith("data:image/webp;base64,") and r["m2"].startswith("data:image/png;base64,") and r["m3"].startswith("data:image/jpeg;base64,") and r["u1"].startswith("data:image/png;base64,"), r)
        nav("vlib"); p.wait_for_timeout(300); it = p.locator('#vlPane [data-k="s:v"]'); it.tap() if mobile else it.dblclick(); p.wait_for_selector("#vlEd tr[data-id='r2']"); p.wait_for_timeout(600)
        ok(tag, "A2 y se ve en la tarjeta", until("() => { const i = document.querySelector(\"#vlEd tr[data-id='r2'] img\"); return !!i && i.naturalWidth > 0; }"))
        p.evaluate("() => VDM.imgAssoc('m2', [{ l: 'es', w: 'hoja' }])"); p.wait_for_timeout(500); idle(); d = lleno(db("bib/imgd"))
        ok(tag, "A3 en la biblioteca común entra con su cabecera", len(d) == 1 and all(v.startswith("data:image/") for v in d.values()), {k: v[:30] for k, v in d.items()})

        # ---------- 3, 4, 6 · voz por casilla e idioma propio ----------
        say = lambda r_, c: (p.evaluate("() => { __dicho.length = 0; }"), p.locator(f"#vlEd tr[data-id='{r_}'] [data-say='{c}']").click(), p.wait_for_timeout(150), p.evaluate("() => __dicho[0]"))[-1]
        a, b_, c = say("r0", "es"), say("r1", "et"), say("r0", "et")
        ok(tag, "B1 un 🔊 por casilla, cada una en su idioma", a == ["camión", "es-ES"] and b_ and b_[0] == "truck" and b_[1].startswith("en") and c and c[0] == "veoauto" and c[1].startswith("et"), (a, b_, c))
        tx = p.inner_text("#toasts"); say("r2", "et"); n = p.inner_text("#toasts").count("no tiene voz")
        ok(tag, "B2 sin voz en estonio: avisa, y solo una vez", "no tiene voz en" in tx and "estonio" in tx.lower() and n <= 1, (tx, n))
        ph = p.evaluate("() => [...document.querySelectorAll(\"#vlEd [data-v='et']\")].map(i => i.placeholder)")
        ok(tag, "B3 el texto gris de la casilla dice su idioma", ph[0] == "Estonio" and ph[1] == "Inglés", ph); cap("casillas")
        p.locator("#vlEdFc").click(); p.wait_for_selector("#sVfc.on"); p.wait_for_timeout(300); v = p.inner_text("#vfX"); p.click("#vfNext"); p.click("#vfRev"); p.wait_for_timeout(200); L = p.eval_on_selector_all("#vfcBox .vfll", "L => L.map(x => x.textContent)")
        ok(tag, "B4 🃏 Flashcards: «← Volver» con una flecha y la etiqueta del idioma propio", v.count("←") == 1 and "Inglés" in L and "Estonio" not in L, (v, L)); cap("visor"); p.click("#vfX"); p.wait_for_selector("#vlEd tr[data-id='r0']"); p.wait_for_timeout(300)

        # ---------- 5 · una columna por idioma ----------
        p.click("#vlEdLAdd"); p.wait_for_timeout(700); n = p.locator("#vlEd tr[data-id='r0'] td.c-t").count(); inp = p.locator("#vlEd tr[data-id='r0'] input[data-v='en']")
        if mobile:
            ok(tag, "C1 ＋ Idioma en el móvil: sigue en ▸", n == 2 and inp.count() == 0); p.locator("#vlEd tr[data-id='r0'] [data-more]").click(); p.wait_for_timeout(200); inp = p.locator("#vlEd tr[data-det='r0'] input[data-v='en']")
        else: ok(tag, "C1 ＋ Idioma: columna visible con su cabecera", n == 3 and inp.count() == 1 and "Inglés" in p.inner_text("#vlTab thead"), (n, p.inner_text("#vlTab thead")))
        inp.focus(); g = until("() => document.querySelectorAll('#trMenu.on .tropt').length > 0"); L = p.eval_on_selector_all("#trMenu.on .tropt span", "L => L.map(x => x.textContent)")
        ok(tag, "C2 con su menú de traducciones", g and any("truck" in x or "lorry" in x for x in L), L); cap("columnas"); p.keyboard.press("Escape")
        nav("banks"); p.wait_for_timeout(500); ok(tag, "C3 lo que ya existía se guarda solo y no pregunta", not modal() and any(x["id"] == "en" for x in fc()["v"]["cols"])); 

        # ---------- 2 · lo recién creado ----------
        nav("vlib"); p.wait_for_timeout(300); P0 = len(lleno(db("bib/pal")))
        nueva("Nuevas", [("chisme", "vidinakene")]); idle(); p.wait_for_timeout(500); k = next((i for i, s in fc().items() if s and s["name"] == "Nuevas"), None)
        ok(tag, "D1 se guarda mientras se escribe, pero no va a la biblioteca común", k and len(lleno(db("bib/pal"))) == P0, (k, db("bib/pal")))
        volver(); ok(tag, "D2 al salir, pregunta", modal() and "Nuevas" in p.inner_text("#mbox")); cap("preguntar")
        p.click("#nuS"); p.wait_for_timeout(300); ok(tag, "D3 Seguir editando: se queda", p.locator("#vlEdTitle").is_visible() and not modal())
        nav("banks"); p.wait_for_timeout(500); ok(tag, "D4 también al ir a otra sección", modal()); p.click("#nuD"); p.wait_for_timeout(700)
        ok(tag, "D5 Descartar: fuera del todo, sin papelera ni biblioteca", not (fc().get(k)) and not (db("teachers/P1/vlib/c") or {}).get(k) and not lleno(db("teachers/P1/trash")) and len(lleno(db("bib/pal"))) == P0 and not p.locator("#vlEdTitle").is_visible(), fc())
        nav("vlib"); p.wait_for_timeout(300); nueva("Buenas", [("chisme", "vidinakene")]); volver(); p.click("#nuG"); p.wait_for_timeout(800); idle(); k = next((i for i, s in fc().items() if s and s["name"] == "Buenas"), None)
        ok(tag, "D6 Guardar: se queda y sus palabras entran en la biblioteca", k and "es:chisme:et:vidinakene" in lleno(db("bib/pal")), lleno(db("bib/pal")).keys())
        nueva("Con botón", [("mesa", "laud")]); p.click("#vlEdSave"); p.wait_for_timeout(900); volver()
        ok(tag, "D7 si ya pulsé Guardar, no pregunta", not modal() and not p.locator("#vlEdTitle").is_visible())
        nueva("", []); volver(); ok(tag, "D8 sin escribir nada: ni pregunta ni deja nada", not modal() and len([1 for s in fc().values() if s]) == 3, [s and s["name"] for s in fc().values()])
        nueva("Pestaña", [("silla", "tool")]); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1200); nav("vlib"); p.wait_for_timeout(400); idle()
        k = next((i for i, s in fc().items() if s and s["name"] == "Pestaña"), None); ok(tag, "D9 si se cierra la pestaña, se conserva; la biblioteca sigue esperando", k and not any("silla" in x for x in lleno(db("bib/pal"))), k)
        if not p.locator("#vlEdTitle").is_visible(): it = p.locator(f'#vlPane [data-k="s:{k}"]'); it.tap() if mobile else it.dblclick(); p.wait_for_selector("#vlEdTitle"); p.wait_for_timeout(500)
        p.evaluate("() => history.back()"); p.wait_for_timeout(700); m1 = modal(); 
        if m1: p.click("#nuS"); p.wait_for_timeout(400)
        ok(tag, "D10 «Atrás» del navegador: pregunta y, si sigo editando, no me mueve", m1 and p.locator("#vlEdTitle").is_visible())
        volver(); 
        if modal(): p.click("#nuG"); p.wait_for_timeout(600)
        idle(); ok(tag, "D11 y al guardar, entra", any("silla" in x for x in lleno(db("bib/pal"))))

        # sets
        def crear(titulo, forma="manual", texto=""):
            nav("banks"); p.wait_for_timeout(300); p.locator("#bNew").click(); p.wait_for_selector("#nsTitle"); p.fill("#nsTitle", titulo)
            if forma != "manual": p.locator(f"[data-nsf={forma}]").click(); p.wait_for_timeout(200); p.fill("#nsText", texto); p.locator("#nsText").dispatch_event("input"); p.wait_for_timeout(900)
            p.click("#nsGo"); p.wait_for_selector("#seSide [data-se=back]"); p.wait_for_timeout(700)
        crear("Set uno"); s1 = next(i for i, s in sets().items() if s and s.get("titulo") == "Set uno"); p.locator("[data-se=back]").click(); p.wait_for_timeout(400); m1 = modal(); cap("set"); p.click("#nuD"); p.wait_for_timeout(700)
        ok(tag, "E1 Set: pregunta y Descartar lo borra", m1 and not sets().get(s1) and not lleno(db("teachers/P1/trash")) and not p.locator("#seSide [data-se=back]").is_visible(), sets())
        crear("Set dos"); g = p.locator("[data-se=guardar]").count(); p.locator("[data-se=guardar]").click(); p.wait_for_timeout(500); q = p.locator("[data-se=guardar]").count(); p.locator("[data-se=back]").click(); p.wait_for_timeout(500)
        ok(tag, "E2 «💾 Guardar» en el editor: después no pregunta", g == 1 and q == 0 and not modal() and any(s and s.get("titulo") == "Set dos" for s in sets().values()), (g, q))
        crear("Set tres"); nav("vlib"); p.wait_for_timeout(500); m1 = modal(); p.click("#nuG"); p.wait_for_timeout(500); ok(tag, "E3 al ir a otra sección pregunta; Guardar sigue el camino", m1 and p.evaluate("() => VDM.setMain && document.querySelector('#vlPane') && document.querySelector('#vlPane').offsetParent !== null"))

        # plantillas: su editor es una ventana aparte
        def plant(ti):
            nav("banks"); p.wait_for_timeout(300); p.locator("#bNew").click(); p.wait_for_selector("#nsTitle"); p.fill("#nsTitle", ti); p.locator("[data-nsf=tpl]").click(); p.wait_for_timeout(200); p.locator("[data-nstpl=escribe]").click(); p.wait_for_timeout(200); p.fill("#nsWords", "uno\ndos"); p.locator("#nsWords").dispatch_event("input"); p.click("#nsGo"); p.wait_for_selector(".exsheet #xeOk"); p.wait_for_timeout(300)
        plant("Plantilla uno"); p.locator(".exsheet [data-close]").last.click(); p.wait_for_timeout(500); m1 = modal(); p.click("#nuS"); p.wait_for_timeout(500); m2 = p.locator(".exsheet #xeOk").count(); p.locator(".exsheet [data-close]").last.click(); p.wait_for_timeout(400); p.click("#nuD"); p.wait_for_timeout(700)
        ok(tag, "E4 Plantilla cerrada sin guardar: pregunta, deja seguir y Descartar la borra", m1 and m2 == 1 and not any(s and s.get("titulo") == "Plantilla uno" for s in sets().values()), (m1, m2, sets()))
        plant("Plantilla dos"); p.click(".exsheet #xeOk"); p.wait_for_timeout(700); m1 = modal(); nav("vlib"); p.wait_for_timeout(400); ok(tag, "E5 con su «💾 Guardar», no pregunta", not m1 and not modal() and any(s and s.get("titulo") == "Plantilla dos" for s in sets().values()), sets())

        # actividades de clase
        nav("cl"); p.wait_for_selector("#clNew"); p.click("#clNew"); p.locator("[data-clt=relaciona]").click(); p.wait_for_selector("#clEdT"); p.wait_for_timeout(300); p.locator("#clBack").click(); p.wait_for_timeout(400)
        ok(tag, "F1 Actividad sin nada escrito: no pregunta ni deja nada", not modal() and not [1 for s in sets().values() if s and s.get("motor") == "cl"])
        def act(ti):
            p.click("#clNew"); p.locator("[data-clt=relaciona]").click(); p.wait_for_selector("#clEdT"); p.wait_for_timeout(300); p.fill("#clEdT", ti); p.wait_for_timeout(1000)
        act("Pares"); a1 = [i for i, s in sets().items() if s and s.get("motor") == "cl"]; p.locator("#clBack").click(); p.wait_for_timeout(500); m1 = modal(); p.click("#nuD"); p.wait_for_timeout(700)
        ok(tag, "F2 Actividad: pregunta y Descartar la borra", len(a1) == 1 and m1 and not sets().get(a1[0]) and not (db("teachers/P1/setx") or {}).get(a1[0]) and p.locator("#clNew").count() == 1, (a1, m1))
        act("Pares dos"); p.click("#clSave"); p.wait_for_timeout(700); cap("actividad"); p.locator("#clBack").click(); p.wait_for_timeout(500)
        ok(tag, "F3 con «💾 Guardar», no pregunta", not modal() and p.locator("#clNew").count() == 1 and any(s and s.get("titulo") == "Pares dos" for s in sets().values()))

        # ---------- búsquedas sin tildes, orden y menores ----------
        o = p.evaluate("async () => { await VDTr.dic(); const f = async w => (await VDTr.options(w, 'es', 'et')).list.map(x => x.t); return { camion: await f('camion'), Camion: VDDic.buscar('CAMIÓN!', 'es', 'et').length, tu: VDDic.letras('tu', 'es'), arbol: await f('arbol'), no: (await VDTr.options('arbol', 'es', 'et')).no, dym: VDDic.parecida('camion', 'es'), img: (await VDM.imgFind('rain'))[0], uk: (await VDM.imgFind('rain')).includes('u1') }; }")
        ok(tag, "G1 «camion» encuentra lo de «camión» (y sigue avisando)", any("veoauto" in x for x in o["camion"]) and o["Camion"] > 0 and o["dym"] == "camión", o)
        ok(tag, "G2 la exacta manda: «tu» no se mezcla con «tú»", o["tu"] == [], o["tu"])
        ok(tag, "G3 lo tuyo y 🚫, también sin tildes", o["arbol"][:1] == ["puu"] and o["no"] == ["võll"] and "võll" not in o["arbol"], (o["arbol"], o["no"]))
        ok(tag, "G4 buscar «rain»: lluvia antes que Ucrania", o["img"] == "u2", o)
        nav("settings"); p.wait_for_timeout(400); x = p.evaluate("() => document.getElementById('subTrashBtn').textContent"); ok(tag, "G5 🗑 Papelera, con un solo icono", x.count("🗑") == 1, x)
        ok(tag, "G6 🌐 Público, escondido hasta la Fase 17", p.evaluate("() => !document.querySelector('[data-vis],[data-nsvis]')"))
        b.close()

W = sys.argv[1] if len(sys.argv) > 1 else "all"
for m in ([False, True] if W == "all" else [W == "m"]): run(m)
ok("·", "sin errores en la página", not errs, errs); print(f"\n{sum(res)}/{len(res)} correctas"); sys.exit(0 if all(res) else 1)
