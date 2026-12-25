"""Fase 15B–15D2 (v0.40-b5) · banco propio, diccionario, menú de traducciones e imágenes por palabras. Escritorio y móvil, con el diccionario de verdad
   y MyMemory y las webs de imágenes simuladas.   python3 test-15b-demo.py [d|m|all]     CAPTURAS=carpeta → guarda capturas"""
import os, sys, base64, importlib.util, json, tempfile, re
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("test140", os.path.join(HERE, "test-14-0-demo.py"))
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
URL, nav, db, PNG = T.URL, T.nav, T.db, T.PNG
res, errs = [], []
CAP = os.environ.get("CAPTURAS")
def ok(tag, name, yes, extra=""):
    res.append(bool(yes)); print(("PASS " if yes else "FAIL ") + tag + " " + name + (" · " + str(extra)[:400] if not yes else ""), flush=True)
def cap(p, n):
    if CAP: os.makedirs(CAP, exist_ok=True); p.screenshot(path=os.path.join(CAP, n + ".png"))
IMGDIR = tempfile.mkdtemp()
def imgfile(name, color="red"):
    f = os.path.join(IMGDIR, name); Image.new("RGB", (640, 640), color).save(f); return f

COLS = [{"id": "img", "type": "img", "label": "Imagen"}, {"id": "es", "type": "text", "lang": "es", "label": "Español", "art": True, "syl": True}, {"id": "et", "type": "text", "lang": "et", "label": "Estonio"}]
def meta(name, order, n, cols=COLS, at=1): return {"name": name, "folder": "", "cols": cols, "pa": "", "n": n, "order": order, "updatedAt": at}
def fixture():
    im = lambda n, at, **k: dict({"name": n, "key": n, "w": 1, "h": 1, "size": 10, "createdAt": at}, **k)
    return {"images": {"i_lluvia": im("lluvia", 1), "i_banco1": im("banco", 2, pal=["es:banco", "et:pank"]), "i_banco2": im("banco-2", 3, key="banco", pal=["es:banco", "et:pink"]), "i_perro": im("perro", 4), "i_x": im("dibujo", 5)},
        "imgdata": {k: PNG for k in ("i_lluvia", "i_banco1", "i_banco2", "i_perro", "i_x")},
        "vlib": {"s": {"mio": meta("Mis palabras", 0, 3, at=50), "otro": meta("Otro", 1, 1, at=90), "q": meta("Prueba", 2, 9)},
            "c": {"mio": {"a": {"v": {"es": "casa", "et": "kodu"}, "pos": 0}, "b": {"v": {"es": "coche", "et": "sõiduk"}, "tr": {"et": {"provider": "mymemory", "at": 1}}, "pos": 1}, "c": {"v": {"es": "chisme", "et": "kõlakas"}, "pos": 2, "img": "i_x", "imgM": True}},
                  "otro": {"a": {"v": {"es": "tú", "et": "sina"}, "pos": 0}},
                  "q": {f"r{i}": {"v": {"es": w}, "pos": i} for i, w in enumerate(["perro", "casa", "coche", "tu", "camion", "banco", "lluvia", "cocinera", "cabeza"])}}}}

def cell(p, rid, col): return p.locator(f"#vlEd tr[data-id='{rid}'] input[data-v='{col}']")
def opts(p): return [re.sub(r"\u0301", "", x) for x in p.eval_on_selector_all("#trMenu.on .tropt > span", "L => L.map(x => x.textContent)")]
def wait_opts(p, n=1): p.wait_for_function(f"document.querySelectorAll('#trMenu.on .tropt').length >= {n}", timeout=20000)

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        cx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile)
        p = cx.new_page(); p.set_default_timeout(12000); p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        reqs, mm = [], []
        p.on("request", lambda r: reqs.append(r.url))
        def mymem(r): mm.append(r.request.url); r.fulfill(status=200, content_type="application/json", body='{"responseStatus":200,"responseData":{"translatedText":"naiskokk"},"matches":[]}')
        p.route("https://api.mymemory.translated.net/**", mymem)
        png = base64.b64decode(PNG.split(",")[1])
        p.route("https://fotos.example/**", lambda r: r.fulfill(status=200, content_type="image/png", body=open(imgfile("url.png"), "rb").read(), headers={"Access-Control-Allow-Origin": "*"}) if "libre" in r.request.url else r.abort())
        click = (lambda l: l.tap()) if mobile else (lambda l: l.click())
        otra = lambda l: (p.evaluate("document.activeElement.blur()"), p.wait_for_timeout(60), click(l))      # salir de la casilla (el menú tapa la fila de debajo) y tocar otra
        dic = lambda: sum("diccionario.json" in u for u in reqs)
        # el alumno (pantalla de entrada) no descarga nada
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.wait_for_timeout(500)
        ok(tag, "C1 en la entrada (alumnos) no se pide el diccionario", dic() == 0)
        p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        user = T.inject(p, fixture()); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1200)
        nav(p, "vlib", "Flashcards"); p.wait_for_selector("#pVlib")
        it = p.locator('#vlPane [data-k="s:q"]'); it.tap() if mobile else it.dblclick(); p.wait_for_selector("#vlEd tr[data-id='r0']")
        ok(tag, "C2 abrir un set tampoco lo carga (solo al traducir)", dic() == 0)
        # ---- 15D menú
        otra(cell(p, "r8", "et")); wait_opts(p)
        ok(tag, "D1 clic en la casilla vacía: máximo 4 opciones, pea la primera (v0.43-b1: con «cabeza»; «perro» se ha quedado en 3 al cruzar el diccionario con Ekilex)", len(opts(p)) == 4 and opts(p)[0] == "pea", opts(p))
        ok(tag, "C3 el diccionario se ha cargado una vez, al traducir", dic() == 1, dic())
        more = p.locator("#trMenu [data-trall]"); ok(tag, "D2 «Otras traducciones» con las que faltan", "Otras traducciones" in more.inner_text(), more.inner_text()); cap(p, tag + "1-menu")
        click(more); p.wait_for_timeout(150); ok(tag, "D3 al pulsarla salen todas", len(opts(p)) == 6, opts(p))
        r = p.evaluate("() => { const a = document.getElementById('trMenu').getBoundingClientRect(); return [a.left, a.right, innerWidth, document.documentElement.scrollWidth]; }")
        ok(tag, "D4 el menú cabe en la pantalla", r[0] >= 0 and r[1] <= r[2] + 1 and r[3] <= r[2] + 1, r)
        cell(p, "r8", "et").press_sequentially("nu", delay=20); p.wait_for_timeout(200)
        ok(tag, "D5 al escribir se filtra, con las letras que coinciden en negrita", opts(p) == ["nupp"] and p.inner_text("#trMenu .tropt b") == "nu", opts(p)); cap(p, tag + "2-filtro")
        cell(p, "r8", "et").fill("paa"); p.wait_for_timeout(200); ok(tag, "D6 letras especiales: «paa» encuentra «pää»", opts(p) == ["pää"], opts(p))
        cell(p, "r8", "et").fill("xyz"); p.wait_for_timeout(200); ok(tag, "D7 si no está, no hay menú y vale lo escrito", not opts(p) and cell(p, "r8", "et").input_value() == "xyz")
        cell(p, "r8", "et").fill(""); p.wait_for_timeout(200); wait_opts(p)
        p.keyboard.press("Escape"); p.wait_for_timeout(100); otra(cell(p, "r0", "et")); wait_opts(p)
        cell(p, "r0", "et").press("ArrowDown"); cell(p, "r0", "et").press("ArrowDown"); cell(p, "r0", "et").press("ArrowUp"); cell(p, "r0", "et").press("Enter"); p.wait_for_timeout(1200)
        c = db(p, f"teachers/{user}/vlib/c/q/r0")
        ok(tag, "D8 flechas + Intro escribe koer, sin marca 🤖, y se guarda", cell(p, "r0", "et").input_value() == "koer" and c["v"].get("et") == "koer" and "tr" not in c and not opts(p), c)
        ok(tag, "B1 lo elegido queda en tu banco en los dos sentidos", (db(p, f"teachers/{user}/trmem/es-et/perro") or {}).get("y", {}).get("koer") and (db(p, f"teachers/{user}/trmem/et-es/koer") or {}).get("y", {}).get("perro"), db(p, f"teachers/{user}/trmem"))
        # ---- 15B banco propio
        otra(cell(p, "r1", "et")); wait_opts(p); ok(tag, "B2 lo que tú escribiste en otro set sale primero (casa → kodu) y marcado como tuyo", opts(p)[0] == "kodu" and "tuya" in p.locator("#trMenu .tropt").first.inner_text(), opts(p))
        click(p.locator("#trMenu .tropt").nth(1)); p.wait_for_timeout(900); ok(tag, "D9 elegir tocando", cell(p, "r1", "et").input_value() == "maja", cell(p, "r1", "et").input_value())
        cell(p, "r1", "et").fill(""); p.wait_for_timeout(300); p.evaluate("document.activeElement.blur()"); p.wait_for_timeout(900)
        otra(cell(p, "r1", "et")); wait_opts(p); o = opts(p); ok(tag, "B3 borrar lo elegido lo quita; vuelve kodu la primera", o[0] == "kodu", o)
        p.keyboard.press("Escape"); p.wait_for_timeout(100); ok(tag, "D10 Esc cierra el menú y no el editor", not opts(p) and p.locator("#vlEd tr[data-id='r1']").count() == 1)
        otra(cell(p, "r2", "et")); wait_opts(p); o = opts(p); ok(tag, "B4 una 🤖 sin confirmar no cuenta como tuya (coche)", "sõiduk" not in o and o[0] == "auto" and "tuya" not in p.inner_text("#trMenu"), o)
        n0 = o[1]; click(p.locator("#trMenu .trno").nth(1)); p.wait_for_function("t => ![...document.querySelectorAll('#trMenu .tropt > span')].some(x => x.textContent === t)", arg=n0); p.wait_for_timeout(300)
        click(p.locator("#trMenu [data-trall]")) if p.locator("#trMenu [data-trall]").count() else None; p.wait_for_timeout(200)
        ok(tag, "B5 «🚫 No proponer esta» la quita y deja volver a ponerla", n0 not in opts(p) and n0 in p.inner_text("#trMenu .trhid") and cell(p, "r2", "et").input_value() == "", (n0, opts(p))); cap(p, tag + "3-ocultas")
        click(p.locator("#trMenu [data-tryes]").first); p.wait_for_timeout(500); ok(tag, "B6 ↺ la vuelve a proponer", n0 in opts(p), opts(p))
        # ---- tildes y ortografía
        otra(cell(p, "r3", "et")); p.wait_for_selector("#trMenu.on .trinfo"); p.wait_for_timeout(300); ok(tag, "D11 «tu» no usa las traducciones de «tú»", "sina" not in p.inner_text("#trMenu") and p.locator(".trdym").count() == 0, p.inner_text("#trMenu"))
        otra(cell(p, "r4", "et")); p.wait_for_selector(".trdym"); t = p.inner_text(".trdym"); ok(tag, "D12 «camion» → ¿Querías decir camión?", "camión" in t, t); cap(p, tag + "4-querias")
        click(p.locator(".trdymb")); p.wait_for_timeout(300); ok(tag, "D13 un toque lo corrige y desaparece el aviso", cell(p, "r4", "es").input_value() == "camión" and p.locator(".trdym").count() == 0)
        otra(cell(p, "r7", "et")); p.wait_for_selector("#trMenu.on [data-trmt]"); ok(tag, "D14 «cocinera» no está: sin aviso de falta", p.locator(".trdym").count() == 0)
        ok(tag, "D15 MyMemory no se consulta sin pedirlo", not mm, mm); click(p.locator("#trMenu [data-trmt]")); wait_opts(p)
        click(p.locator("#trMenu .tropt").first); p.wait_for_timeout(900); ok(tag, "D16 MyMemory como último recurso; lo elegido queda confirmado", len(mm) == 1 and cell(p, "r7", "et").input_value() == "naiskokk" and "tr" not in db(p, f"teachers/{user}/vlib/c/q/r7"), [mm, cell(p, "r7", "et").input_value(), db(p, f"teachers/{user}/vlib/c/q/r7")])
        cell(p, "r6", "et").fill("vihm"); cell(p, "r6", "et").press("Tab"); p.wait_for_timeout(300)
        # ---- idioma por casilla
        cell(p, "r5", "et").focus(); p.wait_for_timeout(200); lb = p.locator("#vlEd tr[data-id='r5'] [data-lg='et']"); click(lb); p.wait_for_selector("#trLq"); p.fill("#trLq", "ingl"); p.wait_for_timeout(100)
        ok(tag, "D17 el selector de idioma se filtra al escribir", p.eval_on_selector_all("#trLl [data-l]", "L => L.map(x => x.dataset.l)") == ["en"]); cap(p, tag + "5-idioma")
        p.press("#trLq", "Enter"); p.wait_for_timeout(400); wait_opts(p); ok(tag, "D18 casilla en inglés: propone en inglés (banco → bank, bench)", opts(p)[:2] == ["bank", "bench"], opts(p))
        cell(p, "r5", "et").press("ArrowDown"); cell(p, "r5", "et").press("ArrowDown"); cell(p, "r5", "et").press("Enter"); p.wait_for_timeout(1000)
        c = db(p, f"teachers/{user}/vlib/c/q/r5"); ok(tag, "D19 el idioma propio se guarda con la ficha", c.get("lg") == {"et": "en"} and c["v"]["et"] == "bench", c)
        w = p.evaluate("async () => (await VL.wordCards(['q'])).find(x => x.es === 'banco')"); ok(tag, "D20 al pasarla a un set va como inglés, no como estonio (corrección)", w["L"].get("en") == "bench" and not w["L"].get("et") and w.get("en") == "bench" and not w.get("et"), w)
        p.evaluate("() => { window.__say = []; speechSynthesis.speak = u => __say.push([u.lang, u.text]); }")
        p.evaluate("VL.openFc('q')"); p.wait_for_selector("#sVfc.on"); 
        for _ in range(5): p.click("#vfNext")
        p.click("#vfRev"); p.locator(".vfback [data-vsay='et']").click(); ok(tag, "D21 la voz la lee en su idioma", p.evaluate("__say.slice(-1)[0]") == ["en-GB", "bench"], p.evaluate("__say")); p.click("#vfX"); p.wait_for_timeout(500)
        if not p.locator("#vlEd tr[data-id='r0']").count(): it = p.locator('#vlPane [data-k="s:q"]'); it.tap() if mobile else it.dblclick(); p.wait_for_selector("#vlEd tr[data-id='r0']")
        # ---- 15D2 imágenes
        pick = lambda rid: otra(p.locator(f"#vlEd tr[data-id='{rid}'] [data-pick]"))
        ids = lambda s: p.eval_on_selector_all(s + " [data-id]", "L => L.map(x => x.dataset.id)")
        lgb = p.locator("#vlEd tr[data-id='r5'] [data-lg='et']"); p.evaluate("() => { const r = VL._state().ED.rows.find(x => x.id === 'r5'); r.lg = {}; r.v.et = 'pink'; }")
        pick("r5"); p.wait_for_function("document.querySelectorAll('#kCand [data-id]').length === 2 && document.querySelector('#kCand [data-id]').dataset.id === 'i_banco2'"); ok(tag, "I1 la segunda columna decide: banco · pink → primero el de sentarse", ids("#kCand")[0] == "i_banco2", ids("#kCand")); cap(p, tag + "6-imagen")
        ok(tag, "I2 subir, URL, banco y «Otras imágenes» a la vista", all(p.locator(x).is_visible() for x in ["#kUp", "#kUrlB", "#kQ", "#kMore"]))
        click(p.locator("#kMore")); p.wait_for_timeout(200); ok(tag, "I3 «Otras imágenes» enseña el resto del banco", set(ids("#kAll")) == {"i_lluvia", "i_perro", "i_x"}, ids("#kAll"))
        for w, n in (("rain", 4), ("дождь", 5), ("vihm", 6)):
            p.fill("#kQ", w); p.wait_for_timeout(500); ok(tag, f"I{n} buscar «{w}» encuentra la de lluvia", ids("#kAll")[:1] == ["i_lluvia"], ids("#kAll"))
        p.fill("#kQ", "kõlakas"); p.wait_for_timeout(500); ok(tag, "I7 por las palabras de la tarjeta que la usa (chisme · kõlakas)", ids("#kAll") == ["i_x"], ids("#kAll"))
        p.click("#kCand [data-id=i_banco2]"); p.wait_for_timeout(1000); ok(tag, "I8 elegirla la pone en la tarjeta", (db(p, f"teachers/{user}/vlib/c/q/r5") or {}).get("img") == "i_banco2")
        pick("r6"); p.wait_for_function("document.querySelector('#kCand [data-id=i_lluvia]')"); click(p.locator("#kCand [data-id=i_lluvia]")); p.wait_for_timeout(1000)
        ok(tag, "I9 la imagen se queda con las palabras de su tarjeta", {"es:lluvia", "et:vihm"} <= set(db(p, f"teachers/{user}/images/i_lluvia/pal") or []), db(p, f"teachers/{user}/images/i_lluvia"))
        pick("r6"); p.wait_for_selector("#kPal"); click(p.locator("#kPal")); p.wait_for_selector("#ipW"); cap(p, tag + "7-palabras"); p.fill("#ipW", "tormenta"); click(p.locator("#ipA"))
        p.locator("#ipL .chip", has_text="vihm").locator("[data-rm]").click(); p.click("#ipOk"); p.wait_for_timeout(500); pal = db(p, f"teachers/{user}/images/i_lluvia/pal"); ok(tag, "I10 añadir y quitar palabras", "es:tormenta" in pal and "et:vihm" not in pal, pal)
        # URL
        pick("r7"); p.wait_for_selector("#kUrlB"); click(p.locator("#kUrlB")); p.fill("#kUrl", "https://fotos.example/cerrada.jpg"); click(p.locator("#kUrlOk")); p.wait_for_function("/Descárgala/.test(document.getElementById('kUrlM').textContent)"); ok(tag, "I11 URL que no se deja copiar: pide descargarla y subirla", True); cap(p, tag + "8-url")
        p.fill("#kUrl", "https://fotos.example/libre/foto.png"); click(p.locator("#kUrlOk")); p.wait_for_selector("#uOk"); ok(tag, "I12 URL que sí: revisión con el nombre de la palabra y 640 px", p.input_value("#uList [data-n]") == "cocinera" and p.input_value("#uSize") == "640"); p.click("#uOk"); p.wait_for_timeout(1500)
        im = (db(p, f"teachers/{user}/vlib/c/q/r7") or {}).get("img"); m = db(p, f"teachers/{user}/images/{im}") if im else None; ok(tag, "I13 se guarda copia (640 px) con sus palabras", m and m["w"] == 640 and "es:cocinera" in m.get("pal", []), m)
        # arrastrar a la casilla
        p.evaluate("""async () => { const c = document.createElement('canvas'); c.width = c.height = 600; c.getContext('2d').fillRect(0, 0, 600, 600); const b = await new Promise(r => c.toBlob(r, 'image/png')), d = new DataTransfer(); d.items.add(new File([b], 'foto123.png', { type: 'image/png' }));
          const td = document.querySelector("#vlEd tr[data-id='r3'] td.c-img"); td.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: d })); window.__hi = td.classList.contains('vldropc'); td.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: d })); }""")
        p.wait_for_selector("#uOk"); ok(tag, "I14 arrastrar un archivo a la casilla: se marca y pasa a la revisión con el nombre de la palabra", p.evaluate("__hi") and p.input_value("#uList [data-n]") == "tu"); p.click("#uOk"); p.wait_for_timeout(1300); ok(tag, "I15 y queda en esa tarjeta", bool((db(p, f"teachers/{user}/vlib/c/q/r3") or {}).get("img")))
        # varias a la vez
        click(p.locator("#vlEdImgs")); p.wait_for_selector("#dzZ"); cap(p, tag + "9-zona"); p.set_input_files("#dzF", [imgfile("koer.png"), imgfile("house.png", "blue"), imgfile("silla.png", "green"), imgfile("maja.png", "black")]); p.wait_for_selector("#uOk"); p.wait_for_timeout(300)
        v = p.eval_on_selector_all("#uList [data-to]", "L => L.map(x => x.value)"); ok(tag, "I16 varias a la vez, emparejadas por nombre (koer → perro, house → casa, silla → nueva)", v[:3] == ["r0", "r1", "new"] and v[3] == "new", v); cap(p, tag + "10-parejas")
        p.locator("#uList [data-to]").nth(3).select_option("none"); p.click("#uOk"); p.wait_for_timeout(2500)
        q = db(p, f"teachers/{user}/vlib/c/q"); ok(tag, "I17 se ponen en su tarjeta; la nueva se crea y la del banco no", q["r0"].get("img") and q["r1"].get("img") and any(x["v"].get("es") == "silla" for x in q.values()) and not any(x["v"].get("es") == "maja" for x in q.values()), {k: (x["v"], x.get("img")) for k, x in q.items()})
        # ---- lista larga: tuyas → diccionario → MyMemory
        n0 = len(mm); cell(p, "r2", "et").fill(""); p.wait_for_timeout(800); p.evaluate("document.activeElement.blur()"); click(p.locator("#vlEdTranslate")); p.click("#vltRun"); p.wait_for_function("document.querySelectorAll('#vltResults input[data-vlt-text]').length >= 2"); p.wait_for_timeout(300)
        tx = p.inner_text("#vltResults"); ok(tag, "B7 🌐 Traducir usa el diccionario antes que MyMemory", "diccionario" in tx and "auto" in p.eval_on_selector_all("#vltResults input[data-vlt-text]", "L => L.map(x => x.value)"), tx); p.click("#vltApply"); p.wait_for_timeout(900)
        ok(tag, "B8 lo de la lista larga queda con 🤖 hasta confirmarlo", (db(p, f"teachers/{user}/vlib/c/q/r2/tr/et") or {}).get("provider") == "dict", db(p, f"teachers/{user}/vlib/c/q/r2"))
        cell(p, "r2", "es").fill("cochecito"); cell(p, "r2", "es").press("Tab"); p.wait_for_timeout(400); ok(tag, "B9 cambiar la palabra con la 🤖 sin confirmar no la convierte en tuya", not db(p, f"teachers/{user}/trmem/es-et/cochecito"))
        p.evaluate("document.activeElement.blur()"); p.click("#vlEdBack"); p.wait_for_timeout(700)
        # ---- Sets
        nav(p, "banks", "Sets"); p.evaluate("async () => { const B = VDM.B, u = VDM.user.uid; await B.update('teachers/' + u, { 'sets/s1': { titulo: 'Set 15', motor: 'q', creacion: 'manual', idioma: 'es', carpeta: '', createdAt: 1, updatedAt: 1, n: 0 } }); }"); p.wait_for_timeout(500)
        p.evaluate("SE.open('s1')"); p.wait_for_timeout(900); p.evaluate("SE.openWin(null, 'auto')"); p.wait_for_selector("#swEs"); p.fill("#swEs", "manzana"); p.press("#swEs", "Tab"); p.wait_for_timeout(200)
        click(p.locator("#swEt")); wait_opts(p); ok(tag, "S1 Sets · 🎲: menú en estonio", opts(p)[0] == "õun", opts(p)); cap(p, tag + "11-set"); click(p.locator("#trMenu .tropt").first); p.wait_for_timeout(200)
        otra(p.locator("#swRu")); wait_opts(p); click(p.locator("#trMenu .tropt").first); p.wait_for_timeout(200); ok(tag, "S2 en ruso se escribe sin la marca de la tónica", p.input_value("#swRu") == "яблоко" and p.input_value("#swEt") == "õun", p.input_value("#swRu"))
        p.evaluate("() => { SE.closeWin(); }"); p.wait_for_timeout(300); 
        if p.locator("#mbox #mOk").is_visible(): p.click("#mbox #mOk")
        p.wait_for_timeout(300)
        # ---- 🧲 actividades
        p.evaluate("() => { SE.leave(); VDM.setMain('vlib'); }"); p.wait_for_timeout(300); nav(p, "cl", "Actividades"); p.wait_for_timeout(400)
        p.evaluate("async () => { const u = VDM.user.uid; await VDM.B.update('teachers/' + u, { 'sets/k1': { titulo: 'Parejas', motor: 'cl', creacion: 'clase', tipo: 'relaciona', createdAt: 1, updatedAt: 1, n: 1 }, 'setx/k1': { lados: ['es', 'et'], pares: [{ a: { t: 'mesa', m: 't' }, b: { t: '', m: 't' } }] } }); }"); p.wait_for_timeout(500)
        p.evaluate("window.CL ? CL.edit('k1') : null"); 
        try: p.wait_for_selector("[data-cas='pares.0.b'] [data-castx]", timeout=5000)
        except Exception: pass
        x = p.locator("[data-cas='pares.0.b'] [data-castx]")
        if x.count(): click(x); wait_opts(p); ok(tag, "A1 🧲 Actividades: menú en la pareja (mesa → laud)", opts(p)[0] == "laud", opts(p)); cap(p, tag + "12-clase"); click(p.locator("#trMenu .tropt").first); p.wait_for_timeout(300); ok(tag, "A2 y se escribe", p.locator("[data-cas='pares.0.b'] [data-castx]").input_value() == "laud")
        else: ok(tag, "A1 🧲 Actividades: abre el editor", False, p.inner_text("#pCl")[:200])
        ok(tag, "C4 el diccionario no se ha vuelto a pedir en toda la sesión", dic() == 1, dic())
        cx.close(); b.close()

if __name__ == "__main__":
    a = sys.argv[1] if len(sys.argv) > 1 else "all"
    for m in ([False] if a == "d" else [True] if a == "m" else [False, True]):
        try: run(m)
        except Exception as e: errs.append(("M " if m else "D ") + str(e)[:900]); print("FAIL " + ("M" if m else "D") + " excepción: " + str(e)[:900])
    print(f"{sum(res)}/{len(res)} correctas · {len(errs)} errores")
    if errs: print("\n".join(errs))
    raise SystemExit(0 if res and all(res) and not errs else 1)
