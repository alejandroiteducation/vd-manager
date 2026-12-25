"""Fase 16B (v0.41-b2) · biblioteca común: palabras e imágenes de los profesores, 🔒, ⚑, retiradas, repaso de lo anterior y 🛡 → 📚 Biblioteca. Escritorio y móvil, modo demo.
   Lo que la app lee y escribe en la biblioteca se graba y se pasa por las reglas de verdad (test-16a-reglas.js, targaryen).
   python3 test-16b-demo.py [d|m|all]     CAPTURAS=carpeta → guarda capturas"""
import os, sys, json, time, subprocess, tempfile, importlib.util, re
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); URL = os.environ.get("VDM_URL", "http://127.0.0.1:8765/index.html"); RULES = os.environ.get("VDM_RULES", os.path.join(HERE, "..", "vdmanager", "database.rules.json"))
REC = re.search(r'REC = """(.*?)"""', open(os.path.join(HERE, "test-16a-demo.py"), encoding="utf-8").read(), re.S).group(1).replace("\\\\", "\\").replace("copia|cfg", "copia|bib|cfg")
CAP = os.environ.get("CAPTURAS"); res, errs, ops = [], [], []
def ok(tag, name, yes, extra=""): res.append(bool(yes)); print(("PASS " if yes else "FAIL ") + tag + " " + name + (" · " + str(extra)[:600] if not yes else ""), flush=True)
DIR = tempfile.mkdtemp()
def foto(name, kind, bg="white", dx=0):
    im = Image.new("RGB", (800, 800), bg); d = ImageDraw.Draw(im)
    if kind == "perro": d.ellipse((150 + dx, 200, 650 + dx, 700), fill=(150, 90, 40)); d.ellipse((250 + dx, 320, 310 + dx, 380), fill="black")
    elif kind == "gato": d.polygon([(100, 700), (400, 100), (700, 700)], fill=(60, 60, 70)); d.rectangle((300, 450, 500, 520), fill="yellow")
    elif kind == "sol": d.ellipse((200, 200, 600, 600), fill=(250, 200, 0))
    else: d.rectangle((120, 120, 680, 680), fill=(20, 120, 200)); d.line((120, 120, 680, 680), fill="white", width=40)
    f = os.path.join(DIR, name); im.save(f); return f
COLS = [{"id": "img", "type": "img", "label": "Imagen"}, {"id": "es", "type": "text", "lang": "es", "label": "Español"}, {"id": "et", "type": "text", "lang": "et", "label": "Estonio"}]
def cuenta(cards, **k):
    return dict({"profile": {"catsSeeded": True, "libSeeded": True, "pwHint": True, "bibAsk": "no"}, "vlib": {"s": {"v": {"name": "Prueba", "folder": "", "cols": COLS, "n": len(cards), "order": 0, "updatedAt": 5}}, "c": {"v": cards}}}, **k)
fila = lambda i, es, et="", **k: dict({"v": {x: y for x, y in (("es", es), ("et", et)) if y}, "pos": i}, **k)

def limpia(v):                                          # la base demo deja objetos vacíos; Firebase no
    return {k: x for k, x in ((k, limpia(x)) for k, x in v.items()) if x not in ({}, None)} if isinstance(v, dict) else v

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); cx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile, locale="es-ES")
        cx.expose_function("__rec", lambda o: ops.append(o)); cx.add_init_script(REC); cx.add_init_script("window.VDM_BIB_MS = 250")
        def db(p, path): return p.evaluate("(q) => q.split('\\u0001').reduce((o, k) => o == null ? null : (o[k] === undefined ? null : o[k]), JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'))", path.replace("/", "\u0001"))
        def put(p, path, v): p.evaluate("""([q, v]) => { const d = JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'), s = q.split('/'); let o = d; s.slice(0, -1).forEach(k => o = o[k] = o[k] || {}); if (v === null) delete o[s[s.length - 1]]; else o[s[s.length - 1]] = v; localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }""", [path, v])
        def ls(p, k, v): p.evaluate("([k, v]) => v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v))", [k, v])
        def cap(p, n):
            if CAP: os.makedirs(CAP, exist_ok=True); p.screenshot(path=os.path.join(CAP, tag + "-" + n + ".png"))
        def page(uid=None, name=""):
            p = cx.new_page(); p.set_default_timeout(12000); p.on("pageerror", lambda e: errs.append(tag + " " + str(e))); p.goto(URL); p.wait_for_selector("#goTeacher")
            if uid: ls(p, "vdmDemoGoogle", {"uid": uid, "name": name, "mail": name.lower() + "@gmail.com"}); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(700)
            return p
        def until(p, js, arg=None, n=60):
            for _ in range(n):
                if p.evaluate(js, arg): return True
                p.wait_for_timeout(150)
            return False
        idle = lambda p: until(p, "() => BIB._.S.on && !BIB._.S.q.size && !BIB._.S.run", n=120)
        nav = lambda p, k: p.evaluate("(k) => VDM.setMain(k)", k)
        def abrir(p):
            nav(p, "vlib"); p.wait_for_timeout(200)
            if p.locator("#vlEd tr[data-id='r0']").count() and p.locator("#vlEd tr[data-id='r0']").is_visible(): return
            it = p.locator('#vlPane [data-k="s:v"]'); it.wait_for(); it.tap() if mobile else it.dblclick(); p.wait_for_selector("#vlEd tr[data-id='r0']"); p.wait_for_timeout(200)
        cell = lambda p, r, c="et": p.locator(f"#vlEd tr[data-id='{r}'] input[data-v='{c}']")
        def pon(p, r, v, c="et"): x = cell(p, r, c); x.focus(); x.fill(v); p.keyboard.press("Escape"); p.evaluate("document.activeElement.blur()"); p.wait_for_timeout(60)
        def ventana(p, r):
            b_ = p.locator(f"#vlEd tr[data-id='{r}'] td.c-img button, #vlEd tr[data-id='{r}'] td.c-img [data-img], #vlEd tr[data-id='{r}'] td.c-img").first; b_.tap() if mobile else b_.click(); p.wait_for_selector("#mbox #kUp")
        def subir(p, r, f, priv=False):
            ventana(p, r); p.set_input_files("#kFile", f); p.wait_for_selector("#uOk")
            if priv: p.check("#uPriv")
            p.click("#uOk"); p.wait_for_selector("#uOk", state="detached"); p.wait_for_timeout(1000)
        img = lambda p, u, r: (db(p, f"teachers/{u}/vlib/c/v/{r}") or {}).get("img")
        menu = lambda p, r: (cell(p, r).focus(), p.wait_for_function("document.querySelectorAll('#trMenu.on .tropt').length > 0"), p.wait_for_timeout(200), p.eval_on_selector_all("#trMenu.on .tropt", "L => L.map(x => [x.querySelector('span').textContent, (x.querySelector('small') || {}).textContent || '', (x.querySelector('small') || {}).title || ''])"))[-1]

        s0 = page(); put(s0, "admins/AD", True); [put(s0, f"profs/{u}", {"st": "ok", "name": n, "mail": n.lower() + "@gmail.com", "at": 1}) for u, n in (("AD", "Admin"), ("P1", "Uno"), ("P2", "Dos"), ("P3", "Tres"))]
        W = ["perro", "chisme", "egemplo", "Tabasalu", "el perro de la casa de mi tía", "tú", "mesa", "coche", "gato"]
        put(s0, "teachers/P1", cuenta({**{f"r{i}": fila(i, w) for i, w in enumerate(W)}, "r6": fila(6, "mesa", "laud"), "r7": fila(7, "coche", "auto", tr={"et": {"provider": "mymemory", "at": 1}})}))
        put(s0, "teachers/P2", cuenta({"r0": fila(0, "chisme"), "r1": fila(1, "egemplo"), "r2": fila(2, "perro")})); put(s0, "teachers/P3", cuenta({"r0": fila(0, "perro"), "r1": fila(1, "gato"), "r2": fila(2, "chisme")})); put(s0, "teachers/AD", cuenta({})); s0.close()
        # ---------- palabras ----------
        p1 = page("P1", "Uno"); abrir(p1)
        for r, v in (("r0", "koer"), ("r1", "vidinakene"), ("r2", "näide"), ("r3", "Tabasalu"), ("r4", "minu tädi maja koer"), ("r5", "sina")): pon(p1, r, v)
        p1.wait_for_timeout(1300); idle(p1); P = db(p1, "bib/pal") or {}; st = {k: v["st"] for k, v in P.items()}
        ok(tag, "A1 entran solas al guardar: diccionario, nueva y posible falta", st == {"es:perro:et:koer": "dic", "es:chisme:et:vidinakene": "new", "es:egemplo:et:näide": "sus", "es:tú:et:sina": "dic"}, st)
        ok(tag, "A2 no entran nombres propios, frases, 🤖 ni lo que no se ha tocado", len(P) == 4 and not any("laud" in k or "auto" in k or "tabasalu" in k.lower() for k in P))
        ok(tag, "A3 se busca en los dos sentidos; la posible falta no sale", db(p1, "bib/dir/et/koer/es:perro:et:koer") == {"l": "es", "w": "perro", "st": "dic", "n": 1} and db(p1, "bib/dir/es/chisme") and not db(p1, "bib/dir/es/egemplo"))
        ok(tag, "A4 huella de quién", list((db(p1, "bib/palh/es:perro:et:koer") or {})) == ["P1"])
        pon(p1, "r0", "Koer"); pon(p1, "r0", "koer"); p1.wait_for_timeout(1200); idle(p1); ok(tag, "A5 volver a guardar no suma dos veces", db(p1, "bib/pal/es:perro:et:koer/n") == 1)
        p2 = page("P2", "Dos"); abrir(p2); M = menu(p2, "r0"); cap(p2, "menu")
        ok(tag, "A6 otro profesor la ve en el menú, con cuántos y «sin revisar»", M[0][0] == "vidinakene" and "👥 1" in M[0][1] and "sin revisar" in M[0][2], M)
        (p2.locator("#trMenu .tropt").first.tap if mobile else p2.locator("#trMenu .tropt").first.click)(); p2.evaluate("document.activeElement.blur()"); p2.wait_for_timeout(1300); idle(p2); ok(tag, "A7 al elegirla, suma un profesor (en los dos sitios)", db(p2, "bib/pal/es:chisme:et:vidinakene/n") == 2 and db(p2, "bib/dir/et/vidinakene/es:chisme:et:vidinakene/n") == 2)
        cell(p2, "r1").focus(); p2.wait_for_timeout(900); ok(tag, "A8 la posible falta no se propone a nadie", "näide" not in (p2.inner_text("#trMenu") if p2.locator("#trMenu.on").count() else "")); p2.keyboard.press("Escape")
        # ---------- administrador: palabras ----------
        ad = page("AD", "Admin"); until(ad, "() => CU.pending() === 2"); ok(tag, "B1 el aviso del menú suma lo pendiente", ad.evaluate("CU.pending()") == 2)
        nav(ad, "admin"); ad.click('[data-adt="bib"]'); ad.click('[data-bt="sus"]'); ad.wait_for_selector(".bbdym"); cap(ad, "faltas"); ok(tag, "B2 ¿Faltas?: propone la correcta", "¿ejemplo?" in ad.inner_text("#adBody") and "Sõnaveeb" in ad.inner_text("#adBody"))
        ad.click('[data-p="fix"]'); ad.wait_for_selector("#bf1"); ok(tag, "B3 Corregir ya trae la propuesta", ad.input_value("#bf1") == "ejemplo"); ad.click("#bfOk"); ad.wait_for_timeout(400)
        ok(tag, "B4 la corregida entra revisada y la mala queda rechazada", db(ad, "bib/pal/es:ejemplo:et:näide/st") == "ok" and db(ad, "bib/pal/es:egemplo:et:näide/st") == "no" and db(ad, "bib/dir/es/ejemplo") and list(db(ad, "bib/palh/es:ejemplo:et:näide")) == ["P1"] and db(ad, "teachers/P1/vlib/c/v/r2/v/es") == "egemplo", db(ad, "bib/pal"))
        pon(p2, "r1", "näide"); p2.wait_for_timeout(1300); idle(p2); ok(tag, "B5 la rechazada no vuelve a entrar", db(p2, "bib/pal/es:egemplo:et:näide") and db(p2, "bib/pal/es:egemplo:et:näide/st") == "no" and db(p2, "bib/pal/es:egemplo:et:näide/n") == 1)
        ad.click('[data-bt="nue"]'); ad.wait_for_selector('[data-p="col"]'); ad.click('[data-p="col"]'); until(ad, "() => !Object.keys(BIB._.A.nue).length"); p3 = page("P3", "Tres"); abrir(p3); M = menu(p3, "r2"); ok(tag, "B6 coloquial: sale con su etiqueta", "Coloquial" in M[0][1] and "👥 2" in M[0][1], M); p3.keyboard.press("Escape")
        put(ad, "bib/pal/es:perro:et:krants", {"l1": "es", "w1": "perro", "l2": "et", "w2": "krants", "st": "new", "n": 5, "at": 1}); put(ad, "bib/dir/es/perro/es:perro:et:krants", {"l": "et", "w": "krants", "st": "new", "n": 5}); put(ad, "bib/dir/et/krants/es:perro:et:krants", {"l": "es", "w": "perro", "st": "new", "n": 5})
        M = menu(p3, "r0"); ok(tag, "B7 orden: por número de profesores y después el diccionario", [x[0] for x in M[:2]] == ["krants", "koer"], M); p3.keyboard.press("Escape")
        ad.reload(); ad.wait_for_selector("#sDash.on"); until(ad, "() => CU.pending() === 1"); nav(ad, "admin"); ad.click('[data-adt="bib"]'); ad.click('[data-bt="nue"]'); ad.wait_for_selector("#bpAll"); ad.check("#bpAll"); ad.click('[data-many="no"]'); ad.click("#mOk"); until(ad, "() => !Object.keys(BIB._.A.nue).length")
        p3.evaluate("document.activeElement.blur()"); M = menu(p3, "r0"); ok(tag, "B8 borrar varias a la vez: dejan de proponerse", db(ad, "bib/pal/es:perro:et:krants/st") == "no" and "krants" not in [x[0] for x in M], M); p3.keyboard.press("Escape"); p3.evaluate("document.activeElement.blur()")

        # ---------- imágenes ----------
        F = foto("perro.png", "perro"); subir(p1, "r0", F); idle(p1); i1 = img(p1, "P1", "r0"); m1 = db(p1, f"teachers/P1/images/{i1}") or {}; iid = m1.get("bid") or "?"; B1 = db(p1, "bib/img/" + iid) or {}
        ok(tag, "C1 la imagen de una tarjeta entra sola: 640 px, miniatura y palabras de los dos idiomas", len(iid) == 40 and B1.get("st") == "new" and B1.get("w") == 640 and 100 < len(db(p1, "bib/imgm/" + iid)) <= 12000 and list(db(p1, "bib/imgk/" + iid)) == ["es:perro", "et:koer"] and db(p1, f"bib/imgp/et/koer/{iid}") is True, [m1, B1])
        subir(p1, "r8", foto("gato.png", "gato"), priv=True); idle(p1); i8 = img(p1, "P1", "r8"); ok(tag, "C2 «🔒 No compartir» al subir: no entra", db(p1, f"teachers/P1/images/{i8}/priv") is True and len(db(p1, "bib/img")) == 1)
        pon(p2, "r2", "koer"); subir(p2, "r2", F); idle(p2); ok(tag, "C3 la misma imagen de otro profesor no entra otra vez: suma su huella", len(db(p2, "bib/img")) == 1 and sorted(db(p2, "bib/imgh/" + iid)) == ["P1", "P2"])
        subir(p1, "r6", foto("perro-igual.png", "perro", bg=(253, 253, 253), dx=3)); idle(p1); put(p1, "x", None)
        # parecida de la misma palabra: la de r0 cambiada por otra casi igual
        subir(p1, "r0", foto("perro3.png", "perro", bg=(254, 254, 254), dx=2)); idle(p1); i3 = img(p1, "P1", "r0"); ok(tag, "C4 una casi igual para la misma palabra no entra", (db(p1, f"teachers/P1/images/{i3}/bid") or "").startswith("~"), db(p1, f"teachers/P1/images/{i3}"))
        ventana(p3, "r0"); p3.wait_for_selector("#kBib [data-bib]"); cap(p3, "ventana"); n = p3.locator("#kBib [data-bib]").count(); p3.locator(f'[data-bib="{iid}"]').click(); p3.wait_for_selector("#kUp", state="detached"); p3.wait_for_timeout(1300); idle(p3); i = img(p3, "P3", "r0"); mc = db(p3, f"teachers/P3/images/{i}") or {}
        ok(tag, "C5 «De otros profesores»: al elegirla se copia a la cuenta (misma imagen) y no cuenta como suya", n >= 1 and mc.get("bc") == iid and mc["name"] == "perro" and db(p3, f"teachers/P3/imgdata/{i}") == db(p3, "bib/imgd/" + iid) and "P3" not in db(p3, "bib/imgh/" + iid), mc)
        def conf(p, i_, txt):
            p.evaluate("document.activeElement.blur()"); nav(p, "settings"); p.evaluate("document.querySelector('[data-vsub=imgs]').click()"); b_ = p.locator(f'[data-imore="{i_}"]'); b_.wait_for(); b_.scroll_into_view_if_needed(); b_.click(); p.locator("#menu button", has_text=txt).click()
        conf(p1, i1, "No compartir"); until(p1, "(i) => VDM.imgs()[i].priv", i1); p1.wait_for_timeout(300); ok(tag, "C6 🔒 después: si otro también la subió, se queda", db(p1, "bib/img/" + iid) and list(db(p1, "bib/imgh/" + iid)) == ["P2"] and not db(p1, f"teachers/P1/images/{i1}/bid"))
        i2 = img(p2, "P2", "r2"); conf(p2, i2, "No compartir"); until(p2, "(i) => VDM.imgs()[i].priv", i2); p2.wait_for_timeout(300); BB = limpia(db(p2, "bib")); ok(tag, "C7 si nadie más la tiene, sale entera; las copias se quedan", iid not in json.dumps({k: BB.get(k) for k in ("img", "imgd", "imgm", "imgh", "imgk", "imgp")}) and db(p2, f"teachers/P3/imgdata/{i}"), [[k for k in BB if iid in json.dumps(BB[k])], db(p2, f"teachers/P2/images/{i2}")])
        conf(p1, i8, "Compartir"); p1.wait_for_timeout(700); idle(p1); g = db(p1, f"teachers/P1/images/{i8}/bid"); ok(tag, "C8 quitar el 🔒 la comparte (aquí solo con «gato»)", g and list(db(p1, "bib/imgk/" + g)) == ["es:gato"], g)

        # ---------- denuncias y retiradas ----------
        ventana(p3, "r1"); p3.locator(f'[data-bib="{g}"]').click(); p3.wait_for_selector("#kUp", state="detached"); p3.wait_for_timeout(900); c3 = img(p3, "P3", "r1")
        abrir(p2); pon(p2, "r1", "gato", "es"); ventana(p2, "r1"); p2.wait_for_selector(f'[data-den="{g}"]'); p2.locator(f'[data-den="{g}"]').click(); p2.wait_for_selector("#bbDenOk"); cap(p2, "denunciar"); p2.check('[value="per"]'); p2.click("#bbDenOk"); p2.wait_for_timeout(300)
        ok(tag, "D1 ⚑ Denunciar: se oculta al momento", db(p2, f"bib/img/{g}/st") == "den" and db(p2, f"bib/den/{g}/P2/why") == "per"); ventana(p2, "r1"); p2.wait_for_timeout(700); ok(tag, "D2 ya no sale en la ventana", not p2.locator(f'[data-bib="{g}"]').count()); p2.click("#mbox .mbtns [data-close]")
        conf(p1, i8, "No compartir"); until(p1, "(i) => VDM.imgs()[i].priv", i8); p1.wait_for_timeout(300); ok(tag, "D3 estando denunciada, quien la subió no la puede hacer desaparecer", db(p1, f"bib/img/{g}/st") == "den")
        ad.click('[data-bt="den"]'); ad.wait_for_selector(f'[data-iid="{g}"]'); ad.click(f'[data-iid="{g}"]'); ad.wait_for_selector("#bkOk"); cap(ad, "ficha"); x = ad.inner_text("#mbox"); ok(tag, "D4 el administrador ve el motivo, quién denunció y quién la subió", "Sale una persona" in x and "Dos" in x and "Uno" in x and ad.is_checked('[name=bkR][value="a"]'), x)
        ad.fill("#bkW", "kass"); ad.select_option("#bkG", "et"); ad.click("#bkOk"); ad.wait_for_timeout(400); ok(tag, "D5 «Dejar» la devuelve, con las palabras cambiadas", db(ad, f"bib/img/{g}/st") == "ok" and db(ad, f"bib/imgp/et/kass/{g}") is True)
        ventana(p2, "r1"); p2.wait_for_selector(f'[data-den="{g}"]'); p2.locator(f'[data-den="{g}"]').click(); p2.click("#bbDenOk"); p2.wait_for_timeout(300); ok(tag, "D6 el mismo profesor no puede denunciarla dos veces", db(p2, f"bib/img/{g}/st") == "ok")
        conf(p3, c3, "Denunciar"); p3.wait_for_selector("#bbDenOk"); p3.click("#bbDenOk"); p3.wait_for_timeout(300); ad.wait_for_selector(f'[data-iid="{g}"]'); ad.click(f'[data-iid="{g}"]'); ad.wait_for_selector("#bkOut"); ad.click("#bkOut"); ad.click("#mOk"); ad.wait_for_timeout(500); BB = limpia(db(ad, "bib"))
        ok(tag, "D7 retirar la quita de todas partes y no puede volver", g not in json.dumps({k: BB.get(k) for k in ("img", "imgd", "imgm", "imgh", "imgk", "imgp", "den")}) and BB["ret"][g] > 0)
        p3.reload(); p3.wait_for_selector("#brV"); cap(p3, "retirada"); ok(tag, "D8 a quien la copió le sale el aviso al entrar", "1" in p3.inner_text("#bibRet")); p3.click("#brV"); p3.click('[data-r="del"]'); p3.click("#mOk"); p3.wait_for_timeout(700); ok(tag, "D9 al cambiarla o borrarla, el aviso desaparece", not p3.locator("#bibRet").is_visible())
        conf(p1, i8, "Compartir"); p1.wait_for_timeout(700); idle(p1); ok(tag, "D10 quien la subió no puede volver a meterla", db(p1, "bib/img/" + g) is None)
        # ---------- administrador: imágenes nuevas ----------
        abrir(p1); pon(p1, "r7", "auto"); subir(p1, "r7", foto("coche.png", "coche")); idle(p1); ad.click('[data-bt="img"]'); ad.wait_for_selector("#biAll"); cap(ad, "nuevas"); n = ad.locator("[data-iid]").count(); ad.click("#biAll"); until(ad, "() => !Object.keys(BIB._.A.img).length"); ok(tag, "E1 «Dejar las de esta página»", n >= 1 and all(v["st"] == "ok" for v in db(ad, "bib/img").values()), n)

        # ---------- sin internet: la cola espera ----------
        ls(p1, "vdmDemoFail", {"get": "bib/"}); pon(p1, "r8", "kass"); p1.wait_for_timeout(1500); ok(tag, "F1 sin conexión, se queda apuntado y el set se guarda igual", db(p1, "teachers/P1/vlib/c/v/r8/v/et") == "kass" and "r8" in (p1.evaluate("localStorage.getItem('vdmBibQ:P1')") or "") and not db(p1, "bib/pal/es:gato:et:kass"))
        ls(p1, "vdmDemoFail", None); p1.reload(); p1.wait_for_selector("#sDash.on"); p1.wait_for_timeout(800); idle(p1); ok(tag, "F2 al volver a entrar, se manda", (db(p1, "bib/pal/es:gato:et:kass") or {}).get("st") == "dic" and not p1.evaluate("localStorage.getItem('vdmBibQ:P1')"))

        # ---------- lo que ya había ----------
        s = page(); put(s, "profs/P4", {"st": "ok", "name": "Cuatro", "mail": "cuatro@gmail.com", "at": 1}); im = lambda n, **k: dict({"name": n, "key": n, "w": 600, "h": 600, "size": 900, "createdAt": 5}, **k)
        dat = lambda k: s.evaluate("(k) => { const c = document.createElement('canvas'); c.width = c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 600); x.fillStyle = k; x.fillRect(100, 60, 300, 420); return c.toDataURL('image/webp', .8); }", k)
        put(s, "teachers/P4", dict(cuenta({"a": fila(0, "luna", "kuu", img="j1", imgM=True), "b": fila(1, "sol", "päike", img="j2", imgM=True), "c": fila(2, "Ana", "Ana")}), images={"j1": im("luna"), "j2": im("sol"), "j3": im("dibujo"), "j4": im("mapa", fondo=1)}, imgdata={"j1": dat("#339"), "j2": dat("#fc0"), "j3": dat("#0a0"), "j4": dat("#a00")},
            sets={"q": {"motor": "q", "creacion": "manual", "titulo": "T", "n": 1, "createdAt": 1, "updatedAt": 1}}, setq={"q": {"x": {"tipo": "traduce", "texto": "la casa", "idioma_o": "es", "idioma": "et", "correcta": ["maja"], "pos": 0}}}, mig14={"ok": True, "at": 1, "sync": 1})); put(s, "teachers/P4/profile/bibAsk", None); s.close()
        p4 = page("P4", "Cuatro"); p4.wait_for_selector("#bbYes"); p4.wait_for_timeout(500); ok(tag, "G1 lo de antes no entra solo: se pregunta", db(p4, "bib/pal/es:luna:et:kuu") is None); cap(p4, "pregunta"); p4.click("#bbYes"); p4.wait_for_selector("#rvOk"); cap(p4, "repaso"); x = p4.inner_text("#mbox")
        ok(tag, "G2 repaso: parejas (también de los Sets) e imágenes con palabra; la que no tiene, no", "Parejas de palabras: 3" in x and "Imágenes con palabra: 2" in x, x)
        p4.uncheck('[data-ri="1"]'); p4.click("#rvOk"); p4.wait_for_selector("#rvOk", state="detached"); p4.wait_for_timeout(500); until(p4, "() => !BIB._.S.bulk", n=100); idle(p4); I = db(p4, "teachers/P4/images"); ok(tag, "G3 entra lo marcado; la desmarcada queda 🔒", db(p4, "bib/pal/es:casa:et:maja") and db(p4, "bib/pal/es:luna:et:kuu") and len(I["j1"].get("bid", "")) == 40 and I["j2"].get("priv") is True and "bid" not in I["j2"] and "bid" not in I["j4"], I)
        p4.reload(); p4.wait_for_selector("#sDash.on"); p4.wait_for_timeout(1200); ok(tag, "G4 no se vuelve a preguntar", not p4.locator("#bbYes").count())

        # ---------- idiomas y tamaños ----------
        for l, a in (("et", "Sõnastikus"), ("en", "Library")):
            ad.evaluate("(l) => { const s = document.getElementById('lang'); s.value = l; s.dispatchEvent(new Event('change')); }", l); ad.wait_for_timeout(300); x = ad.inner_text("#pAdm"); ok(tag, "H1 textos en " + l, not re.search(r"\bbb[A-Z]\w+", x) and ("Ühiskogu" in x if l == "et" else a in x), x)
        ad.click('[data-bt="nue"]'); ov = [p.evaluate("document.documentElement.scrollWidth - innerWidth") for p in (ad, p4)]; ok(tag, "H2 nada se sale por los lados", all(v <= 1 for v in ov), ov)
        ad.evaluate("localStorage.removeItem('vdmLang')"); b.close()

w = sys.argv[1] if len(sys.argv) > 1 else "all"
for m in ([False] if w == "d" else [True] if w == "m" else [False, True]): run(m)
ok("·", "sin errores de JavaScript", not errs, errs[:5])
f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8"); json.dump(ops, f); f.close()
r = subprocess.run(["node", os.path.join(HERE, "test-16a-reglas.js"), RULES, f.name], capture_output=True, text=True, cwd=HERE); print(r.stdout[-3000:].replace("correctas", "operaciones permitidas o denegadas como se esperaba"), r.stderr[-1500:])
ok("·", f"las {len(ops)} operaciones grabadas cuadran con las reglas de verdad", r.returncode == 0 and len(ops) > 100)
print(f"\n{sum(res)}/{len(res)} correctas"); sys.exit(0 if all(res) else 1)
