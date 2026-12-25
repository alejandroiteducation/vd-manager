"""Fase 17 (v0.42-b1) · 🌍 Comunidad: publicar, actualizar, retirar, catálogo (buscar, filtrar, ver antes, copiar), ⭐ favoritos de compañeros, ⚑ denuncias, 🛡 → 🌍 y la pregunta única.
   Escritorio y móvil, modo demo. Lo que la app lee y escribe se graba y se pasa por las reglas de verdad (test-16a-reglas.js, targaryen).
   python3 test-17-demo.py [d|m|all]     CAPTURAS=carpeta → guarda capturas"""
import os, sys, json, time, subprocess, tempfile, re, base64, io
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); URL = os.environ.get("VDM_URL", "http://127.0.0.1:8765/index.html"); RULES = os.environ.get("VDM_RULES", os.path.join(HERE, "..", "vdmanager", "database.rules.json"))
REC = re.search(r'REC = """(.*?)"""', open(os.path.join(HERE, "test-16a-demo.py"), encoding="utf-8").read(), re.S).group(1).replace("\\\\", "\\").replace("copia|cfg", "copia|cat|catm|catd|catx|catq|catr|bib|com|cfg")
CAP = os.environ.get("CAPTURAS"); res, errs, ops = [], [], []
T0 = [time.time()]
def ok(tag, name, yes, extra=""): res.append(bool(yes)); s = time.time() - T0[0]; T0[0] = time.time(); print((f"[{s:.1f}s] " if os.environ.get("TIEMPOS") else "") + ("PASS " if yes else "FAIL ") + tag + " " + name + (" · " + str(extra)[:700] if not yes else ""), flush=True)
def foto(c, n=300, fmt="WEBP"):
    im = Image.new("RGB", (n, n), "white"); d = ImageDraw.Draw(im); d.ellipse((n * .15, n * .15, n * .85, n * .85), fill=c); d.rectangle((n * .4, n * .4, n * .6, n * .6), fill="black"); b = io.BytesIO(); im.save(b, fmt, quality=80); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
AUD = "data:audio/webm;base64," + base64.b64encode(b"\x1a\x45\xdf\xa3" * 60).decode()
COLS = [{"id": "img", "type": "img", "label": "Imagen"}, {"id": "es", "type": "text", "lang": "es", "label": "Español", "art": True}, {"id": "et", "type": "text", "lang": "et", "label": "Estonio"}]
fila = lambda i, es, et="", **k: dict({"v": {x: y for x, y in (("es", es), ("et", et)) if y}, "pos": i}, **k)
PROF = {"catsSeeded": True, "libSeeded": True, "pwHint": True, "bibAsk": "no"}; BID = "a" * 40
def cuenta(**k): return dict({"profile": dict(PROF), "mig14": {"ok": True, "at": 1}}, **k)
def autor(R, G, B_, F):
    im = lambda n, **k: dict({"name": n, "key": n, "w": 300, "h": 300, "size": 5000, "createdAt": 1}, **k)
    return cuenta(
        vlib={"f": {"fo": {"name": "Carpeta mía", "parent": ""}}, "s": {"v1": {"name": "El cuerpo humano", "folder": "fo", "cols": COLS, "n": 3, "order": 0, "createdAt": 1, "updatedAt": 5, "pub": "ABCDEF", "vis": "pub"}, "v2": {"name": "Animales", "folder": "", "cols": COLS, "n": 1, "order": 1, "updatedAt": 6, "vis": "pub"}},
              "c": {"v1": {"r0": fila(0, "ojo", "silm", art="el", img="imgojo1234"), "r1": fila(1, "nariz", "nina", art="la", img="imgpriv123"), "r2": fila(2, "mano", "käsi", art="la", img="imgbib1234")}, "v2": {"r0": fila(0, "perro", "koer")}}},
        sets={"q1": {"motor": "q", "creacion": "manual", "titulo": "Ser y tener", "desc": "Repaso", "n": 2, "nx": 2, "tipo": "elegir", "tiempo": 20, "carpeta": "", "cat": "cc", "createdAt": 1, "updatedAt": 7, "share": "ZZZZZZ"},
              "x1": {"motor": "ex", "creacion": "cuestionario", "titulo": "Cuestionario viejo", "n": 2, "createdAt": 1, "updatedAt": 8, "com": "oldcom"},
              "c1": {"motor": "cl", "creacion": "clase", "tipo": "relaciona", "titulo": "Une el cuerpo", "n": 3, "createdAt": 1, "updatedAt": 9},
              "w1": {"motor": "q", "creacion": "manual", "titulo": "Palabras de la casa", "n": 4, "tipo": "auto", "createdAt": 1, "updatedAt": 4}, "z1": {"motor": "pz", "creacion": "sopa", "titulo": "Sopa de la casa", "createdAt": 1, "updatedAt": 4}},
        setq={"q1": {"p1": {"tipo": "elegir", "texto": "Yo ___ alumno", "correcta": ["soy"], "incorrectas": ["tengo", "eres"], "pos": 0, "media": {"img": "imgojo1234", "imgM": True, "fc": {"set": "v1", "ficha": "r0"}}}, "p2": {"tipo": "dictado", "texto": "tengo hambre", "pos": 1, "media": {"aud": "audio12345"}}, "p3": {"tipo": "vf", "texto": "La mano tiene cinco dedos", "vf": True, "pos": 2}, "p4": {"tipo": "auto", "palabra": {"es": "mesa", "art": "la", "et": "laud", "ru": "стол"}, "pos": 3}},
              "w1": {f"w{i}": {"tipo": "auto", "palabra": {"es": w, "et": e}, "pos": i} for i, (w, e) in enumerate((("puerta", "uks"), ("ventana", "aken"), ("cocina", "köök"), ("mesa", "laud")))}},
        setx={"x1": {"tpl": "cuestionario", "lang": "es", "style": "pizarra", "groups": [], "opts": {}, "items": [{"q": "¿2 + 2?", "a": "4", "w": ["3", "5"]}, {"q": "¿Color del cielo?", "a": "azul", "w": ["rojo", "verde"]}]}, "z1": {"cfg": {"kind": "ws", "banks": ["w1"], "size": 12}},
              "c1": {"pares": [{"a": {"m": "img", "img": "imgojo1234", "t": "ojo"}, "b": {"m": "t", "t": "el ojo"}}, {"a": {"m": "img", "img": "imgpriv123", "t": ""}, "b": {"m": "t", "t": "la nariz"}}, {"a": {"m": "t", "t": "käsi"}, "b": {"m": "t", "t": "la mano"}}]}},
        images={"imgojo1234": im("ojo"), "imgpriv123": im("nariz", priv=True), "imgbib1234": im("mano", bid=BID)}, imgdata={"imgojo1234": R, "imgpriv123": G, "imgbib1234": B_},
        auds={"audio12345": {"dur": 1, "size": 240, "mime": "audio/webm", "createdAt": 1}}, auddata={"audio12345": AUD}, groups={"g1": {"name": "7A"}}, roster={"s": {"name": "Alumna Real"}})

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); cx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile, locale="es-ES")
        cx.expose_function("__rec", lambda o: ops.append(o)); cx.add_init_script(REC); cx.add_init_script("window.VDM_COM_MS = 300; window.VDM_BIB_MS = 999999")
        def db(p, path): return p.evaluate("(q) => q.split('/').reduce((o, k) => o == null ? null : (o[k] === undefined ? null : o[k]), JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'))", path)
        def put(p, path, v): p.evaluate("""([q, v]) => { const d = JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'), s = q.split('/'); let o = d; s.slice(0, -1).forEach(k => o = o[k] = o[k] || {}); if (v === null) delete o[s[s.length - 1]]; else o[s[s.length - 1]] = v; localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }""", [path, v])
        def cap(p, n):
            if CAP: os.makedirs(CAP, exist_ok=True); p.wait_for_timeout(250); p.screenshot(path=os.path.join(CAP, tag + "-" + n + ".png"))
        def page(uid=None, name=""):
            p = cx.new_page(); p.set_default_timeout(12000); p.on("pageerror", lambda e: errs.append(tag + " " + str(e))); p.on("console", lambda m: errs.append(tag + " consola: " + m.text[:200]) if m.type == "error" and "Failed to load" not in m.text else None); p.goto(URL); p.wait_for_selector("#goTeacher")
            if uid: p.evaluate("(v) => localStorage.setItem('vdmDemoGoogle', JSON.stringify(v))", {"uid": uid, "name": name, "mail": uid.lower() + "@gmail.com"}); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_function("COM._.S.on && VDSets.mode() === 'new' && VDM.imgsReady()"); p.wait_for_timeout(700)
            return p
        def until(p, js, arg=None, n=80):
            for _ in range(n):
                if p.evaluate(js, arg): return True
                p.wait_for_timeout(100)
            return False
        nav = lambda p, k: (p.evaluate("(k) => VDM.setMain(k)", k), p.wait_for_timeout(350))
        txt = lambda p, s: p.inner_text(s) if p.locator(s).count() else ""
        cards = lambda p: p.eval_on_selector_all("#cmList .cmcard .cmt", "L => L.map(x => x.textContent)")
        def cierra(p): p.locator("#mbox [data-close]").first.click(); p.wait_for_timeout(150)
        def publica(p, tp, i, **k):
            p.evaluate("([t, i]) => { COM.publicar(t, i); }", [tp, i]); p.wait_for_selector("#cpOk")
            if "lvl" in k: p.select_option("#cpL", k["lvl"])
            if "tema" in k: p.fill("#cpT", k["tema"])
            if k.get("incl"): p.check("#cpI")
            if k.get("cap"): cap(p, k["cap"])
            p.click("#cpOk"); p.wait_for_selector("#cpOk", state="detached"); p.wait_for_selector("#comWait", state="detached"); p.wait_for_timeout(300)
        def abre(p, titulo): p.locator("#cmList .cmcard", has_text=titulo).first.locator(".cmt").click(); p.wait_for_selector("#mbox .cmrows"); p.wait_for_timeout(300)

        R, G, B_ = foto("red"), foto("green"), foto("blue"); s0 = page()
        for u, n in (("AD", "Admin"), ("P1", "Uno Autor"), ("P2", "Dos"), ("P3", "Tres")): put(s0, f"profs/{u}", {"st": "ok", "name": n, "mail": n.lower() + "@gmail.com", "at": 1}); put(s0, f"teachers/{u}", cuenta())
        put(s0, "admins/AD", True); put(s0, "teachers/P1", autor(R, G, B_, None)); put(s0, "bib/img/" + BID, {"st": "ok", "w": 300, "h": 300, "size": 5000, "at": 1}); put(s0, "bib/imgd/" + BID, B_); put(s0, "bib/imgm/" + BID, foto("blue", 80))
        put(s0, "teachers/P2/setfolders", {"sf": {"name": "7.º", "parent": ""}}); put(s0, "teachers/P2/vlib", {"f": {"vf": {"name": "Del cole", "parent": ""}}}); put(s0, "com/oldcom", {"owner": "P1", "oname": "Uno", "name": "Cuestionario viejo", "tpl": "cuestionario", "lvl": "A2", "topic": "mates", "n": 2, "at": 5, "ex": {"items": []}}); s0.close()

        # ---------- A · pregunta única ----------
        p1 = page("P1", "Uno Autor"); p1.wait_for_selector("#cbSi"); ok(tag, "A1 lo marcado 🌐 (y lo de la comunidad antigua) no se publica solo: pregunta", "3 cosas" in txt(p1, "#comBar") and not db(p1, "cat"), txt(p1, "#comBar")); cap(p1, "pregunta")
        p1.click("#cbSi"); p1.wait_for_selector("#ckOk"); L = txt(p1, "#mbox"); ok(tag, "A2 lista con casillas", all(x in L for x in ("El cuerpo humano", "Animales", "Cuestionario viejo")) and "(3)" in txt(p1, "#ckOk"), L)
        p1.locator("#mbox .cprow", has_text="El cuerpo humano").locator("input").uncheck(); ok(tag, "A3 el botón cuenta lo marcado", "(2)" in txt(p1, "#ckOk")); p1.click("#ckOk"); until(p1, "() => (JSON.parse(localStorage.vdmDemoDB).teachers.P1.profile || {}).comAsk")
        C = db(p1, "cat") or {}; ok(tag, "A4 publica lo marcado; lo desmarcado queda privado", sorted(C) == ["P1_f_v2", "P1_s_x1"] and db(p1, "teachers/P1/vlib/s/v1/vis") is None and db(p1, "teachers/P1/vlib/s/v2/vis") == "pub", (list(C), db(p1, "teachers/P1/vlib/s/v1/vis")))
        ok(tag, "A5 la plantilla antigua pasa al catálogo con su nivel y su tema, y sale de la comunidad antigua", C.get("P1_s_x1", {}).get("lvl") == "A2" and C["P1_s_x1"].get("tema") == "mates" and C["P1_s_x1"]["k"] == "tpl" and not db(p1, "com/oldcom") and not db(p1, "teachers/P1/sets/x1/com"), C)
        p1.reload(); p1.wait_for_selector("#sDash.on"); p1.wait_for_timeout(1500); ok(tag, "A6 no se vuelve a preguntar", not p1.locator("#cbSi").count())

        # ---------- B · publicar ----------
        nav(p1, "vlib"); it = p1.locator('#vlPane [data-k="f:fo"]'); it.wait_for(); it.tap() if mobile else it.dblclick(); it = p1.locator('#vlPane [data-k="s:v1"]'); it.wait_for()
        if mobile: p1.evaluate("void COM.publicar('f', 'v1')")
        else: it.click(button="right"); p1.locator("#menu button", has_text="Publicar en la Comunidad").click()
        p1.wait_for_selector("#cpOk"); M = txt(p1, "#mbox"); ok(tag, "B1 ventana de publicar: qué lleva, firma y aviso de 🔒 con el nombre", all(x in M for x in ("El cuerpo humano", "3 tarjetas", "🖼 3", "1 imagen marcada", "nariz", "Uno Autor")) and not p1.is_checked("#cpI"), M); cap(p1, "publicar")
        p1.select_option("#cpL", "A1"); p1.fill("#cpT", "la salud"); p1.fill("#cpD", "Partes del cuerpo"); p1.click("#cpOk"); until(p1, "() => (JSON.parse(localStorage.vdmDemoDB).cat || {}).P1_f_v1"); p1.wait_for_selector("#comWait", state="detached")
        F = db(p1, "cat/P1_f_v1") or {}; D = json.loads(db(p1, "catd/P1_f_v1") or "{}"); X_ = db(p1, "catx/P1_f_v1") or {}; J = json.dumps(D)
        ok(tag, "B2 ficha", F.get("k") == "fc" and F.get("oname") == "Uno Autor" and F.get("lg") == "es,et" and F.get("n") == 3 and F.get("ni") == 2 and F.get("lvl") == "A1" and F.get("tema") == "la salud", F)
        ok(tag, "B3 la 🔒 no va, ni su nombre ni su dato", "imgpriv123" not in J and G not in json.dumps(X_) and "img" not in D["c"]["r1"], J[:500]); ok(tag, "B4 la de la biblioteca común solo se apunta; la otra se guarda una vez", D["im"]["imgbib1234"]["r"] == "b:" + BID and D["im"]["imgojo1234"]["r"] == "i0" and list(X_) == ["i0"], D.get("im"))
        ok(tag, "B5 nada de la cuenta: carpeta, enlace, grupos ni alumnos", not any(x in J for x in ("ABCDEF", '"fo"', "7A", "Alumna")) and "pub" not in D["h"], D["h"]); ok(tag, "B6 miniatura ≤ 12 KB", 100 < len(db(p1, "catm/P1_f_v1") or "") <= 12000)
        publica(p1, "s", "q1", lvl="A1", tema="verbos"); D = json.loads(db(p1, "catd/P1_s_q1")); ok(tag, "B7 set: preguntas de todos los tipos, audio, sin código de compartir ni categoría", len(D["c"]) == 4 and sorted(db(p1, "catx/P1_s_q1")) == ["a0", "i0"] and "share" not in D["h"] and "cat" not in D["h"] and "fc" not in D["c"]["p1"]["media"] and db(p1, "cat/P1_s_q1/lg") == "es,et,ru" and db(p1, "cat/P1_s_q1/n") == 4, (D["h"], db(p1, "cat/P1_s_q1")))
        publica(p1, "s", "c1", incl=True); D = json.loads(db(p1, "catd/P1_s_c1")); ok(tag, "B8 🧲 con «Incluirlas»: la 🔒 va marcada", D["k"] == "cl" and D["im"]["imgpriv123"].get("p") == 1 and len(db(p1, "catx/P1_s_c1")) == 2 and db(p1, "cat/P1_s_c1/tp") == "relaciona", D.get("im"))
        ok(tag, "B9 … y la imagen sigue siendo 🔒 en la cuenta", db(p1, "teachers/P1/images/imgpriv123/priv") is True); publica(p1, "s", "z1"); D = json.loads(db(p1, "catd/P1_s_z1")); ok(tag, "B10 sopa antigua: lleva también sus palabras", [m["id"] for m in D["mas"]] == ["w1"] and db(p1, "cat/P1_s_z1/n") == 4, D)
        nav(p1, "banks"); ok(tag, "B11 la tarjeta del set dice «Publicado»", "🌍 Publicado" in p1.locator('#bList .s14card[data-sid="q1"]').inner_text()); p1.evaluate("([k]) => localStorage.setItem('vdmNew:P1', JSON.stringify({'q:q9': []}))", ["x"])
        put(p1, "teachers/P1/sets/q8", {"motor": "q", "creacion": "manual", "titulo": "Vacío", "n": 0, "tipo": "elegir", "updatedAt": 1}); p1.reload(); p1.wait_for_selector("#sDash.on"); until(p1, "() => COM._.S.on && VDM.imgsReady() && VDM.sets().q8"); p1.wait_for_timeout(600); p1.evaluate("void COM.publicar('s','q8')"); p1.wait_for_timeout(700); ok(tag, "B12 un set vacío no se publica", not p1.locator("#cpOk").count() and not db(p1, "cat/P1_s_q8"))
        p1.evaluate("localStorage.removeItem('vdmNew:P1')")

        # ---------- C · catálogo ----------
        p2 = page("P2", "Dos"); n0 = len(ops); nav(p2, "com"); p2.wait_for_selector("#cmList .cmcard"); p2.wait_for_timeout(500); L = cards(p2); ok(tag, "C1 otro profesor ve las seis", sorted(L) == sorted(["El cuerpo humano", "Animales", "Ser y tener", "Une el cuerpo", "Cuestionario viejo", "Sopa de la casa"]), L); cap(p2, "catalogo")
        LE = [o["p"] for o in ops[n0:] if o["op"] == "read"]; ok(tag, "C2 al abrir solo se descargan las fichas y las miniaturas", "cat" in LE and not any(x.startswith(("catd", "catx", "com")) for x in LE), LE); ok(tag, "C3 miniaturas puestas", p2.locator("#cmList .cmth img").count() >= 3)
        p2.fill("#cmQ", "salud"); ok(tag, "C4 busca por tema", cards(p2) == ["El cuerpo humano"], cards(p2)); p2.fill("#cmQ", "uno autor"); ok(tag, "C4 y por autor", len(cards(p2)) == 6); p2.fill("#cmQ", ""); p2.select_option("#cmK", "cl"); ok(tag, "C5 filtra por tipo", cards(p2) == ["Une el cuerpo"]); p2.select_option("#cmK", ""); p2.select_option("#cmL", "ru"); ok(tag, "C5 por idioma", cards(p2) == ["Ser y tener"], cards(p2)); p2.select_option("#cmL", ""); p2.select_option("#cmLv", "A2"); ok(tag, "C5 por nivel", cards(p2) == ["Cuestionario viejo"]); p2.select_option("#cmLv", ""); p2.select_option("#cmO", "n"); ok(tag, "C6 por título", cards(p2) == sorted(cards(p2)) and len(cards(p2)) == 6, cards(p2)); p2.fill("#cmQ", "zzz"); ok(tag, "C6 sin resultados, lo dice", "No hay nada" in txt(p2, "#cmList")); p2.fill("#cmQ", "")
        abre(p2, "El cuerpo humano"); M = txt(p2, "#mbox"); ok(tag, "C7 ver antes: todas las tarjetas con sus dos idiomas y artículo", all(x in M for x in ("el ojo", "silm", "la nariz", "nina", "la mano", "käsi", "Partes del cuerpo", "A1")), M); ok(tag, "C8 imágenes en pequeño", until(p2, "() => document.querySelectorAll('#mbox .cmrow img[src]').length === 2")); cap(p2, "ver-flash"); cierra(p2)
        abre(p2, "Ser y tener"); M = txt(p2, "#mbox"); ok(tag, "C9 ver antes un set: preguntas y soluciones", all(x in M for x in ("Yo ___ alumno", "soy", "tengo hambre", "la mesa", "стол")) and p2.locator("#mbox [data-au]").count() == 1, M); cap(p2, "ver-set"); cierra(p2); abre(p2, "Cuestionario viejo"); p2.click('[data-go="try"]'); p2.wait_for_selector("#sEx.on"); p2.wait_for_timeout(300); ok(tag, "C10 ▶ Probar una plantilla", bool(txt(p2, "#exRoot").strip())); p2.evaluate("document.getElementById('sEx').classList.remove('on'); document.body.classList.remove('exopen')"); cierra(p2)
        abre(p2, "Une el cuerpo"); p2.click('[data-go="try"]'); p2.wait_for_selector("#clPlayBox"); p2.wait_for_timeout(500); ok(tag, "C11 ▶ Probar una 🧲", p2.locator("#clPlayBox .tb-lay, #clPlayBox [class*=tb-]").count() > 3); p2.click("#clpX"); cierra(p2)

        # ---------- D · copiar ----------
        def copia(p, titulo, carpeta=None, abrir=False):
            abre(p, titulo); p.click('[data-go="cp"]'); p.wait_for_selector("#cyOk")
            if carpeta: p.select_option("#cyF", carpeta)
            p.click("#cyOk"); p.wait_for_selector("#cyGo"); cap(p, "copiado")
            if abrir: p.click("#cyGo")
            else: cierra(p)
            p.wait_for_timeout(600)
        copia(p2, "El cuerpo humano", "vf"); S2 = db(p2, "teachers/P2/vlib/s"); i2 = list(S2)[0]; h = S2[i2]; c = db(p2, "teachers/P2/vlib/c/" + i2); I2 = db(p2, "teachers/P2/images") or {}
        ok(tag, "D1 copia independiente en la carpeta elegida, con quién es", h["folder"] == "vf" and h["name"] == "El cuerpo humano" and h["de"]["id"] == "P1_f_v1" and h["de"]["oname"] == "Uno Autor" and i2 != "v1" and "comu" not in h and "vis" not in h, h)
        ok(tag, "D2 imágenes propias, con su dato; la de la biblioteca, como copia suya", len(I2) == 2 and all((db(p2, "teachers/P2/imgdata/" + i) or "").startswith("data:image/") for i in I2) and sorted(m.get("bc", "") for m in I2.values()) == ["", BID] and c["r0"]["img"] in I2 and c["r2"]["img"] in I2 and not c["r1"].get("img"), (I2, c))
        ok(tag, "D3 el catálogo dice «Ya la tienes»", "Ya la tienes" in p2.locator("#cmList .cmcard", has_text="El cuerpo humano").inner_text()); copia(p2, "El cuerpo humano"); ok(tag, "D4 copiar otra vez añade otra y no toca la primera; no repite la imagen de la biblioteca", len(db(p2, "teachers/P2/vlib/s")) == 2 and db(p2, "teachers/P2/vlib/s/" + i2) == h and sum(1 for m in db(p2, "teachers/P2/images").values() if m.get("bc") == BID) == 1)
        copia(p2, "Ser y tener", "sf", True); p2.wait_for_selector("#pSetEd"); p2.wait_for_timeout(700); S2 = db(p2, "teachers/P2/sets"); q = [k for k, v in S2.items() if v["titulo"] == "Ser y tener"][0]; Q = db(p2, "teachers/P2/setq/" + q); A2 = db(p2, "teachers/P2/auds") or {}
        ok(tag, "D5 set: en su carpeta, con el audio, y se abre para editar", S2[q]["carpeta"] == "sf" and S2[q]["n"] == 2 and S2[q]["nx"] == 2 and Q["p2"]["media"]["aud"] in A2 and (db(p2, "teachers/P2/auddata/" + Q["p2"]["media"]["aud"]) == AUD) and p2.locator("#pSetEd").is_visible() and "Yo ___ alumno" in txt(p2, "#pSetEd"), (S2[q], Q, A2)); cap(p2, "editor")
        nav(p2, "com"); p2.wait_for_selector("#cmList .cmcard"); copia(p2, "Une el cuerpo"); I2 = db(p2, "teachers/P2/images"); S2 = db(p2, "teachers/P2/sets"); k = [i for i, v in S2.items() if v["motor"] == "cl"][0]; ok(tag, "D6 🧲: la que era 🔒 llega 🔒 (no pasa a la biblioteca común)", [m["name"] for m in I2.values() if m.get("priv")] == ["nariz"] and p2.evaluate("(x) => !TABLERO.valida(x[0].tipo, x[1]).length", [S2[k], db(p2, "teachers/P2/setx/" + k)]), I2)
        copia(p2, "Sopa de la casa"); S2 = db(p2, "teachers/P2/sets"); z = [i for i, v in S2.items() if v["motor"] == "pz"][0]; w = db(p2, f"teachers/P2/setx/{z}/cfg/banks")[0]; ok(tag, "D7 sopa: llega con su set de palabras y apunta a él", w in S2 and S2[w]["titulo"] == "Palabras de la casa" and len(db(p2, "teachers/P2/setq/" + w)) == 4, (S2, w)); p2.evaluate("(z) => PZ.openTeacher(z)", z); p2.wait_for_selector("#sPz.on"); p2.wait_for_timeout(300); ok(tag, "D8 … y se puede jugar", p2.locator("#pzBox table, #pzBox .ws, #pzBox [class*=ws]").count() > 0 or len(txt(p2, "#pzBox")) > 60, txt(p2, "#pzBox")[:200]); p2.evaluate("VDM.backToDash()"); p2.wait_for_timeout(300)
        copia_ex = None; nav(p2, "com"); p2.wait_for_selector("#cmList .cmcard"); copia(p2, "Cuestionario viejo"); S2 = db(p2, "teachers/P2/sets"); e = [i for i, v in S2.items() if v["motor"] == "ex"][0]; ok(tag, "D9 plantilla: con sus elementos y sin rastro de la comunidad antigua", len(db(p2, f"teachers/P2/setx/{e}/items")) == 2 and "com" not in S2[e], S2[e]); ok(tag, "D10 lo del autor no ha cambiado", db(p2, "teachers/P1/vlib/c/v1/r0/v/es") == "ojo" and len(db(p2, "teachers/P1/sets")) == 6)

        # ---------- E · actualizar ----------
        put(p1, "teachers/P1/vlib/c/v1/r0/v/es", "el ojo azul"); put(p1, "teachers/P1/vlib/s/v1/updatedAt", 999); a0 = db(p1, "cat/P1_f_v1"); p1.reload(); p1.wait_for_selector("#sDash.on"); until(p1, "() => COM._.S.on && VDM.imgsReady() && VL._state().S.v1"); p1.wait_for_timeout(500)
        ok(tag, "E1 los cambios no pasan solos", "ojo azul" not in db(p1, "catd/P1_f_v1")); nav(p1, "com"); p1.click('[data-ct="mias"]'); p1.wait_for_selector("#cmList [data-upd]"); K = p1.locator("#cmList .cmcard", has_text="El cuerpo humano"); ok(tag, "E2 Mis publicaciones avisa de «Cambios sin publicar» solo en esa", "Cambios sin publicar" in K.inner_text() and txt(p1, "#cmList").count("Cambios sin publicar") == 1 and len(cards(p1)) == 6, txt(p1, "#cmList")); cap(p1, "mias")
        K.locator("[data-upd]").click(); p1.wait_for_selector("#cpOk"); ok(tag, "E3 recuerda nivel, tema y descripción", p1.input_value("#cpL") == "A1" and p1.input_value("#cpT") == "la salud" and p1.input_value("#cpD") == "Partes del cuerpo"); p1.click("#cpOk"); until(p1, "(a) => JSON.parse(localStorage.vdmDemoDB).cat.P1_f_v1.at > a", a0["at"]); p1.wait_for_selector("#comWait", state="detached"); p1.wait_for_timeout(400); a1 = db(p1, "cat/P1_f_v1")
        ok(tag, "E4 actualizada, con la primera fecha", "ojo azul" in db(p1, "catd/P1_f_v1") and a1["at0"] == a0["at0"] and "Cambios sin publicar" not in txt(p1, "#cmList"), (db(p1, 'teachers/P1/vlib/s/v1/updatedAt'), db(p1, 'teachers/P1/vlib/s/v1/comu'), txt(p1, '#cmList'))); nav(p2, "fav"); nav(p2, "com"); p2.click("#cmRe"); p2.wait_for_timeout(700); ok(tag, "E5 quien la copió ve que hay versión nueva; su copia no cambia", "versión más nueva" in p2.locator("#cmList .cmcard", has_text="El cuerpo humano").inner_text() and db(p2, f"teachers/P2/vlib/c/{i2}/r0/v/es") == "ojo")

        # ---------- F · favoritos ----------
        p2.locator("#cmList .cmcard", has_text="Animales").locator("[data-st]").click(); p2.locator("#cmList .cmcard", has_text="Ser y tener").locator("[data-st]").click(); p2.wait_for_timeout(300); ok(tag, "F1 ⭐ de compañeros", sorted(db(p2, "teachers/P2/favcom")) == ["P1_f_v2", "P1_s_q1"]); p2.check("#cmF"); ok(tag, "F2 «Solo favoritos»", sorted(cards(p2)) == ["Animales", "Ser y tener"], cards(p2)); p2.uncheck("#cmF")
        nav(p2, "fav"); p2.wait_for_selector("#favCom .cmcard"); ok(tag, "F3 salen en ⭐ Favoritos, aparte de los míos", "De compañeros" in txt(p2, "#favCom") and "Animales" in txt(p2, "#favCom")); cap(p2, "favoritos"); p2.locator("#favCom .cmcard", has_text="Animales").locator(".cmt").click(); p2.wait_for_selector("#mbox .cmrows"); ok(tag, "F4 se abren desde ahí", "perro" in txt(p2, "#mbox")); cierra(p2)

        # ---------- G · retirar lo propio ----------
        p1.locator("#cmList .cmcard", has_text="Animales").locator("[data-ret]").click(); p1.wait_for_selector("#mOk"); p1.click("#mOk"); until(p1, "() => !JSON.parse(localStorage.vdmDemoDB).cat.P1_f_v2"); p1.wait_for_timeout(300); ok(tag, "G1 retirar lo mío: no queda nada en el catálogo y el original sigue", not any(db(p1, f"{n}/P1_f_v2") for n in ("cat", "catd", "catm", "catx")) and db(p1, "teachers/P1/vlib/s/v2/name") == "Animales" and not db(p1, "teachers/P1/vlib/s/v2/comu"))
        p2.reload(); p2.wait_for_selector("#sDash.on"); until(p2, "() => COM._.S.on"); p2.wait_for_timeout(500); nav(p2, "vlib"); nav(p2, "fav"); ok(tag, "G2 el favorito dice que ya no está y se puede quitar", until(p2, "() => (document.getElementById('favCom') || {innerText: ''}).innerText.includes('Ya no está')"), txt(p2, "#favCom")); p2.click("#favCom [data-noes]"); p2.wait_for_timeout(300); ok(tag, "G3 quitado", list(db(p2, "teachers/P2/favcom")) == ["P1_s_q1"])
        nav(p1, "banks"); (p1.locator('#bList .s14card[data-sid="z1"] [data-smore]').click(), p1.locator("#menu button:has-text('Eliminar'), #menu button:has-text('Borrar')").last.click()) if not p1.locator('#bList .s14card[data-sid="z1"] [data-sdel]').is_visible() else p1.locator('#bList .s14card[data-sid="z1"] [data-sdel]').click();       # v0.44: en el móvil, en ⋯
        p1.wait_for_selector("#mOk"); ok(tag, "G4 al borrar avisa de que también se retira", "También se retirará" in txt(p1, "#mbox")); p1.click("#mOk"); until(p1, "() => !JSON.parse(localStorage.vdmDemoDB).teachers.P1.sets.z1"); p1.wait_for_timeout(200); T_ = [v for v in (db(p1, "teachers/P1/trashdata") or {}).values()]; ok(tag, "G5 borrado: sin publicación, y en la papelera sin la marca", not db(p1, "cat/P1_s_z1") and not db(p1, "catd/P1_s_z1") and T_ and "comu" not in T_[0]["head"])

        # ---------- H · denuncias y administrador ----------
        nav(p2, "com"); p2.wait_for_selector("#cmList .cmcard"); abre(p2, "Une el cuerpo"); p2.click('[data-go="den"]'); p2.wait_for_selector("#cmWOk"); p2.check('[value="per"]'); cap(p2, "denunciar"); p2.click("#cmWOk"); until(p2, "() => JSON.parse(localStorage.vdmDemoDB).cat.P1_s_c1.st === 'den'"); p2.wait_for_timeout(400); ok(tag, "H1 denunciar la oculta al momento", "Une el cuerpo" not in cards(p2) and db(p2, "catq/P1_s_c1/P2/why") == "per")
        p3 = page("P3", "Tres"); nav(p3, "com"); p3.wait_for_selector("#cmList .cmcard"); ok(tag, "H2 otro profesor tampoco la ve", "Une el cuerpo" not in cards(p3)); p3.evaluate("void COM.ver('P1_s_c1')"); p3.wait_for_timeout(500); ok(tag, "H2 ni con su dirección", not p3.locator("#mbox .cmrows").count())
        nav(p1, "com"); p1.wait_for_timeout(300); p1.click("#cmRe"); p1.wait_for_timeout(600); K = p1.locator("#cmList .cmcard", has_text="Une el cuerpo"); 
        if not K.count(): p1.click('[data-ct="mias"]'); p1.wait_for_timeout(500)
        ok(tag, "H3 su autor lo sabe y no puede cambiarla ni retirarla", "Alguien la ha denunciado" in K.inner_text() and not K.locator("[data-upd],[data-ret]").count(), txt(p1, "#cmList"))
        ad = page("AD", "Admin"); until(ad, "() => CU.isAdmin() && COM.pending() === 1"); ok(tag, "H4 el aviso del menú la cuenta", ad.evaluate("CU.pending()") == 1); nav(ad, "admin"); ad.click('[data-adt="com"]'); ad.wait_for_selector('#adBody [data-a="deja"]'); M = txt(ad, "#adBody"); ok(tag, "H5 🛡: quién la denuncia y por qué", "Dos" in M and "Sale una persona" in M and "Todas las publicaciones" in M, M); cap(ad, "admin")
        ad.locator('#adBody [data-a="ver"]').first.click(); ad.wait_for_selector("#mbox .cmrows"); ok(tag, "H6 puede verla antes de decidir", "la nariz" in txt(ad, "#mbox")); cierra(ad); ad.click('#adBody [data-a="deja"]'); until(ad, "() => !JSON.parse(localStorage.vdmDemoDB).cat.P1_s_c1.st"); p2.click("#cmRe"); p2.wait_for_timeout(600); ok(tag, "H7 «Dejar»: vuelve a verse", "Une el cuerpo" in cards(p2)); abre(p2, "Une el cuerpo"); p2.click('[data-go="den"]'); p2.click("#cmWOk"); p2.wait_for_timeout(500); ok(tag, "H8 el mismo profesor no la puede denunciar otra vez", not db(p2, "cat/P1_s_c1/st"))
        ad.wait_for_timeout(400); ad.locator("#caL .curow", has_text="El cuerpo humano").locator('[data-a="ret"]').click(); ad.wait_for_selector("#cmWOk"); ad.check('[value="der"]'); ad.click("#cmWOk"); until(ad, "() => (JSON.parse(localStorage.vdmDemoDB).catr || {}).P1_f_v1"); ok(tag, "H9 retira la de otro con motivo, sin tocar su original", not db(ad, "cat/P1_f_v1") and not db(ad, "catx/P1_f_v1") and db(ad, "catr/P1_f_v1/why") == "der" and db(ad, "teachers/P1/vlib/s/v1/name") == "El cuerpo humano")
        ok(tag, "H10 y no puede cambiar nada de la publicación (no hay botón)", not ad.locator("#adBody [data-upd]").count()); p1.reload(); p1.wait_for_selector("#cbOk"); ok(tag, "H11 al autor le sale el aviso con el motivo", "El cuerpo humano" in txt(p1, "#comBar") and "Vulnera derechos" in txt(p1, "#comBar"), txt(p1, "#comBar")); cap(p1, "retirada"); p1.click("#cbOk"); until(p1, "() => !JSON.parse(localStorage.vdmDemoDB).teachers.P1.vlib.s.v1.comu")
        p1.evaluate("void COM.publicar('f', 'v1')"); p1.wait_for_selector("#cpOk"); p1.click("#cpOk"); until(p1, "() => document.getElementById('mbox').innerText.includes('No se puede publicar')"); ok(tag, "H12 no la puede volver a publicar", not db(p1, "cat/P1_f_v1") and "Vulnera derechos" in txt(p1, "#mbox")); cierra(p1); ad.wait_for_timeout(300); ad.click('#adBody [data-a="perm"]'); until(ad, "() => !(JSON.parse(localStorage.vdmDemoDB).catr || {}).P1_f_v1"); p1.wait_for_timeout(300); publica(p1, "f", "v1"); ok(tag, "H13 hasta que el administrador lo permite", bool(db(p1, "cat/P1_f_v1")))

        # ---------- I · otras ----------
        ok(tag, "I1 una publicación manipulada no se abre", p3.evaluate("""async () => { const d = JSON.parse(localStorage.vdmDemoDB); d.catd.P1_s_q1 = '{"v":1,"k":"set","id":"q1","h":{"motor":"cl"}}'; localStorage.vdmDemoDB = JSON.stringify(d); return (await COM._.abre('P1_s_q1')) === null; }"""))
        ok(tag, "I2 y el código dentro de un texto no se ejecuta", p3.evaluate("""async () => { const d = JSON.parse(localStorage.vdmDemoDB), x = '<img src=x onerror=window.MAL=1>'; d.catd.P1_s_q1 = JSON.stringify({v:1,k:'set',id:'q1',h:{motor:'q',titulo:x},c:{p:{tipo:'elegir',texto:x,correcta:[x],incorrectas:['b'],pos:0}},im:{},au:{}}); d.cat.P1_s_q1.t = x; d.cat.P1_s_q1.oname = x; localStorage.vdmDemoDB = JSON.stringify(d); void COM.ver('P1_s_q1'); await new Promise(r => setTimeout(r, 900)); return !window.MAL && document.querySelector('#mbox').innerText.includes('onerror'); }""")); cierra(p3)
        nav(p2, "banks"); p2.evaluate("document.getElementById('bMore').click()"); p2.wait_for_timeout(200); p2.locator("#menu button", has_text="Plantillas de la Comunidad").click(); p2.wait_for_selector("#cmK"); p2.wait_for_timeout(400); ok(tag, "I3 «Plantillas de la Comunidad» abre el catálogo filtrado", p2.input_value("#cmK") == "tpl")
        p2.select_option("#lang", "et"); p2.wait_for_timeout(500); ok(tag, "I4 en estonio", "Kogukond" in txt(p2, "#pCom") and "Kataloog" in txt(p2, "#pCom")); p2.select_option("#lang", "en"); p2.wait_for_timeout(500); ok(tag, "I4 en inglés", "Community" in txt(p2, "#pCom") and "Catalogue" in txt(p2, "#pCom")); p2.select_option("#lang", "es"); ok(tag, "I5 nada se sale del ancho", p2.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), p2.evaluate("document.documentElement.scrollWidth"))
        b.close()

m = sys.argv[1] if len(sys.argv) > 1 else "all"
if m in ("d", "all"): run(False)
if m in ("m", "all"): run(True)
ok("·", "sin errores de página ni de consola", not errs, errs[:6])
f = os.path.join(tempfile.mkdtemp(), "ops.json"); json.dump(ops, open(f, "w")); r = subprocess.run(["node", os.path.join(HERE, "test-16a-reglas.js"), RULES, f], capture_output=True, text=True, cwd=HERE); print("\n".join((r.stdout + r.stderr).strip().splitlines()[-14:]))
ok("·", f"las {len(ops)} operaciones grabadas cuadran con las reglas de verdad", r.returncode == 0 and len(ops) > 100)
print(f"\n{sum(res)}/{len(res)} correctas"); sys.exit(0 if all(res) else 1)
