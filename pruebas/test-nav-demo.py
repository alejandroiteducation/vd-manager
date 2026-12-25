"""v0.42-b1.2 · ‹ 3 / 12 › entre sets, Flashcards, actividades, vídeos, plantillas, deberes, informes, ligas y Comunidad; ventana de pregunta (para al final, guardar y añadir
   otra, duplicar); borrar con S/N y Enter; mover fichas; duplicar ficha; contador de la biblioteca común. Escritorio y móvil, modo demo (navegacion.md).
   python3 test-nav-demo.py [d|m|all]     CAPTURAS=carpeta → guarda capturas"""
import os, sys, base64, io, time
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
from PIL import Image, ImageDraw
URL = os.environ.get("VDM_URL", "http://127.0.0.1:8765/index.html"); CAP = os.environ.get("CAPTURAS"); res, errs = [], []
def ok(tag, name, yes, extra=""): res.append(bool(yes)); print(("PASS " if yes else "FAIL ") + tag + " " + name + (" · " + str(extra)[:600] if not yes else ""), flush=True)
def png(c):
    im = Image.new("RGB", (300, 300), "white"); ImageDraw.Draw(im).ellipse((40, 40, 260, 260), fill=c); f = io.BytesIO(); im.save(f, "PNG"); return "data:image/png;base64," + base64.b64encode(f.getvalue()).decode()
COLS = [{"id": "img", "type": "img", "label": "Imagen"}, {"id": "es", "type": "text", "lang": "es", "label": "Español", "art": True, "syl": True}, {"id": "et", "type": "text", "lang": "et", "label": "Estonio"}]
W = [("casa", "maja"), ("mesa", "laud"), ("silla", "tool"), ("gato", "kass"), ("perro", "koer")]
def datos():
    now = int(time.time() * 1000)
    fc = lambda n, f="", u=5: {"name": n, "folder": f, "cols": COLS, "n": 5, "order": 0, "updatedAt": u}
    cards = {f"r{i}": {"v": {"es": a, "et": b}, "a": {"es": "la"}, "pos": i, **({"img": "m1"} if not i else {})} for i, (a, b) in enumerate(W)}
    qs = {f"q{i}": {"tipo": "auto", "texto": a, "palabra": {"es": a, "et": b, "art": "la"}, "pos": i} for i, (a, b) in enumerate(W[:3])}
    qs["q3"] = {"tipo": "elegir", "texto": "¿Cuál es?", "correcta": ["sí"], "incorrectas": ["no", "quizá", "nunca"], "pos": 3}
    h = lambda motor, cre, n, u, **k: {"motor": motor, "creacion": cre, "titulo": n, "carpeta": "", "createdAt": u, "updatedAt": u, "n": 4, **k}
    st = lambda n, u: h("q", "manual", n, u, tipo="elegir", tiempo=20, nw=3, nq=1, nx=0)
    par = {"lados": ["es", "et"], "pares": [{"a": {"t": a, "m": "t"}, "b": {"t": b, "m": "t"}} for a, b in W[:4]] + [{"a": {"t": ""}, "b": {"t": ""}}], "extra": [], "corr": "momento"}
    orden = {"lados": ["es", "et"], "items": [{"t": a, "m": "t"} for a, _ in W[:4]], "modo": "vertical", "corr": "momento"}
    ex = {"tpl": "cuestionario", "style": "clasico", "lang": "es", "items": [{"a": a, "b": b} for a, b in W[:4]], "opts": {"timer": 0}, "groups": [], "text": "", "extra": []}
    pz = {"cfg": {"kind": "pairs", "banks": ["s1"], "a": "es", "b": "et", "n": 4}}
    vid = lambda n, u: {"name": n, "folder": "", "src": {"type": "file", "file": {"name": "x.webm", "size": 1}}, "dur": 40, "trim": {"a": 0, "b": 0}, "cuts": [], "stops": [], "pre": [], "post": [], "cfg": {}, "updatedAt": u}
    hw = lambda n, d: {"owner": "P1", "title": n, "game": "classic", "goal": 5, "groups": {"g1": "7A"}, "openAt": now - 1000, "dueAt": now + d * 86400000, "due0": now + d * 86400000, "types": ["ipick"], "banks": ["Uno"], "cfg": {"banks": ["s1"], "types": ["ipick"], "cats": {}}, "qs": [{"t": "ipick", "w": "casa", "o": ["maja", "laud"], "a": 0}], "bk": {}, "at": now}
    jg = lambda n, u: {"at": u, "end": u + 9, "title": n, "mod": "classic", "nq": 2, "rank": [{"n": "Ana", "pos": 1, "s": 10, "c": 2, "w": 0}]}
    H = {"h1": hw("Deber uno", 1), "h2": hw("Deber dos", 2), "h3": hw("Deber tres", 3)}
    T = {"profile": {"catsSeeded": True, "libSeeded": True, "pwHint": True, "comAsk": 1, "bibAsk": "no"}, "mig14": {"ok": True, "at": 5}, "groups": {"g1": {"name": "7A", "createdAt": 5}},
         "images": {"m1": {"name": "casa", "key": "casa", "w": 300, "h": 300, "size": 900, "createdAt": 5}}, "imgdata": {"m1": png("red")},
         "vlib": {"f": {"f1": {"name": "Casa", "parent": "", "order": 0}, "f2": {"name": "Ropa", "parent": "", "order": 1}, "f3": {"name": "Verano", "parent": "", "order": 2}},
                  "s": {"a1": fc("Animales"), "a2": fc("Baño"), "a3": fc("Cocina"), "b1": fc("Salón baño", "f1"), "b2": fc("Terraza", "f1")}, "c": {k: cards for k in ["a1", "a2", "a3", "b1", "b2"]}},
         "sets": {"s1": st("Uno", 40), "s2": st("Dos", 30), "s3": st("Tres", 20), "e1": h("ex", "cuestionario", "Plantilla ex uno", 35), "e2": h("ex", "cuestionario", "Plantilla ex dos", 25), "p1": h("pz", "parejas", "Parejas uno", 15),
                  "c1": h("cl", "clase", "Act uno", 30, tipo="relaciona"), "c2": h("cl", "clase", "Act dos", 20, tipo="ordena"), "c3": h("cl", "clase", "Act tres", 10, tipo="relaciona")},
         "setq": {k: qs for k in ["s1", "s2", "s3"]}, "setx": {"c1": par, "c2": orden, "c3": par, "e1": ex, "e2": ex, "p1": pz},
         "videos": {"v": {"v1": vid("Vídeo uno", 30), "v2": vid("Vídeo dos", 20), "v3": vid("Vídeo tres", 10)}},
         "leagues": {"l1": {"name": "Liga uno", "st": "open", "at": 30}, "l2": {"name": "Liga dos", "st": "open", "at": 20}}, "games": {"j1": jg("Partida uno", now - 1000), "j2": jg("Partida dos", now - 90000000)}}
    return {"profs": {"P1": {"st": "ok", "name": "Uno", "mail": "uno@gmail.com", "at": 1}}, "teachers": {"P1": T}, "hw": H, "hwl": {"P1": {"g1": {k: {"title": x["title"], "game": "classic", "openAt": x["openAt"], "dueAt": x["dueAt"], "goal": 5} for k, x in H.items()}}}}

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); cx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile, locale="es-ES")
        cx.add_init_script("window.VDM_BIB_MS = 250; Object.defineProperty(window, 'VDM_NUEVO', { value: '', writable: false });")
        p = cx.new_page(); p.set_default_timeout(10000); p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        def db(path): return p.evaluate("(q) => q.split('/').reduce((o, k) => o == null ? null : (o[k] === undefined ? null : o[k]), JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'))", path)
        def cap(n):
            if CAP: os.makedirs(CAP, exist_ok=True); p.screenshot(path=os.path.join(CAP, tag + "nav-" + n + ".png"))
        def until(js, arg=None, n=50):
            for _ in range(n):
                if p.evaluate(js, arg): return True
                p.wait_for_timeout(100)
            return False
        nav = lambda k: (p.evaluate("(k) => { VDM.setMain(k); }", k), p.wait_for_timeout(450))
        num = lambda s="": (p.locator((s + " " if s else "") + ".nvnav .sewnavn").first.inner_text() if p.locator((s + " " if s else "") + ".nvnav .sewnavn").count() else "")
        off = lambda d, s="": p.locator(f"{s} .nvnav [data-nvd='{d}']").first.is_disabled()
        go = lambda d, s="": (p.locator(f"{s} .nvnav [data-nvd='{d}']").first.click(), p.wait_for_timeout(600))
        alt = lambda k: (p.keyboard.press("Alt+Arrow" + k), p.wait_for_timeout(600))
        modal = lambda: p.locator("#modal.on").count() > 0
        def abre(sel): it = p.locator(sel); it.tap() if mobile else it.dblclick(); p.wait_for_selector("#vlEdTitle"); p.wait_for_selector("#vlEd tr[data-id]"); p.wait_for_timeout(500)
        titulo = lambda: p.input_value("#vlEdTitle"); D = datos()
        p.goto(URL); p.wait_for_selector("#goTeacher")
        p.evaluate("(D) => { localStorage.setItem('vdmDemoDB', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'), D))); localStorage.setItem('vdmDemoGoogle', JSON.stringify({ uid: 'P1', name: 'Uno', mail: 'uno@gmail.com' })); }", D)
        p.reload(); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)

        # ---------- A · Flashcards ----------
        nav("vlib"); ok(tag, "A1 en la lista de la raíz no hay ← → ↑ (no llevarían a ningún sitio)", not any(p.locator("#" + i).is_visible() for i in ("vlBack", "vlFwd", "vlUp")))
        abre('#vlPane [data-k="s:a1"]'); ok(tag, "A2 dentro: ‹ 1 / 3 ›, ‹ apagada en la primera; sin ↑ (hacía lo mismo que «Volver»)", num("#vlEd") == "1 / 3" and off(-1, "#vlEd") and not off(1, "#vlEd") and not any(p.locator("#" + i).is_visible() for i in ("vlBack", "vlFwd", "vlUp")), num("#vlEd"))
        ok(tag, "A3 el botón dice cuál es la siguiente", "Baño" in p.locator("#vlEd [data-nvd='1']").get_attribute("title")); cap("flashcards")
        p.fill("tr[data-id='r1'] input[data-v='et']", "laud uus"); go(1, "#vlEd"); x = db("teachers/P1/vlib/c/a1/r1/v/et")
        ok(tag, "A4 › guarda lo recién escrito y abre la siguiente", titulo() == "Baño" and num("#vlEd") == "2 / 3" and x == "laud uus", (titulo(), num("#vlEd"), x))
        p.locator("tr[data-id='r0'] input[data-v='es']").focus(); alt("Right"); ok(tag, "A5 Alt+→ también con el cursor en una casilla; en la última se apaga", titulo() == "Cocina" and num("#vlEd") == "3 / 3" and off(1, "#vlEd"), titulo())
        alt("Right"); ok(tag, "A6 en la última, Alt+→ no hace nada (ni da la vuelta ni crea)", titulo() == "Cocina" and len(db("teachers/P1/vlib/s")) == 5)
        alt("Left"); alt("Left"); ok(tag, "A7 Alt+← vuelve hasta la primera", titulo() == "Animales")
        p.go_back(); p.wait_for_timeout(500); ok(tag, "A8 «Atrás» del navegador: a la lista, no a cada set visitado", p.locator("#vlPane").is_visible() and not p.locator("#vlEdTitle").is_visible(), p.inner_text("#vlPath"))
        p.fill("#vlQ", "baño"); p.wait_for_timeout(500); abre('#vlPane [data-k="s:a2"]'); ok(tag, "A9 si se viene de una búsqueda, solo pasa por lo encontrado", num("#vlEd") == "1 / 2" and "Salón" in p.locator("#vlEd [data-nvd='1']").get_attribute("title"), num("#vlEd"))
        p.click("#vlEdBack"); p.wait_for_timeout(400); p.evaluate("() => VL.abrir('b2')"); p.wait_for_selector("#vlEdTitle"); p.wait_for_timeout(500); ok(tag, "A10 abierto desde otro sitio: las de su carpeta", num("#vlEd") == "2 / 2", num("#vlEd")); p.click("#vlEdBack"); p.wait_for_timeout(400)
        ok(tag, "A11 en una carpeta: ← → de carpeta y ↑", p.locator("#vlFwd").is_visible() and p.locator("#vlUp").is_visible() and p.locator("#vlBack").is_disabled() and "Ropa" in p.locator("#vlFwd").get_attribute("title"))
        p.click("#vlFwd"); p.wait_for_timeout(300); f2 = p.locator("#vlPath .crumb.on").inner_text(); alt("Right"); f3 = p.locator("#vlPath .crumb.on").inner_text(); z = p.locator("#vlFwd").is_disabled(); p.click("#vlUp"); p.wait_for_timeout(300)
        ok(tag, "A12 → y Alt+→ pasan a la carpeta de al lado; al final se apaga; ↑ sube", "Ropa" in f2 and "Verano" in f3 and z and not p.locator("#vlUp").is_visible(), (f2, f3, z))

        # ---------- B · Sets ----------
        nav("banks"); p.locator('#bList [data-sid="s1"] [data-sedit]').click(); p.wait_for_selector("#seList [data-qid]"); p.wait_for_timeout(400); T1 = lambda: p.inner_text("#seSide .setitle")
        ok(tag, "B1 set: ‹ 1 / 3 ›, sin contar las plantillas", num("#seSide") == "1 / 3" and off(-1, "#seSide"), num("#seSide")); cap("set")
        go(1, "#seSide"); ok(tag, "B2 › abre el siguiente", T1() == "Dos" and num("#seSide") == "2 / 3", T1())
        p.locator("#seList [data-qid='q1'] [data-qdup]").click(); p.wait_for_timeout(500); go(1, "#seSide"); a = T1(); alt("Left"); c = T1(); alt("Left")
        ok(tag, "B3 cambiar un set (orden por fecha) no lo mueve de sitio a mitad de camino", a == "Tres" and c == "Dos" and T1() == "Uno" and len(db("teachers/P1/setq/s2")) == 5, (a, c, T1()))
        p.go_back(); p.wait_for_timeout(500); ok(tag, "B4 «Atrás» del navegador: a la lista", p.locator("#bList").is_visible()); p.locator('#bList [data-sid="s3"] [data-sedit]').click(); p.wait_for_selector("#seList [data-qid]"); p.wait_for_timeout(400)

        # ---------- C · la ventana de pregunta ----------
        p.click("#seList [data-qid='q2'] [data-qopen]"); p.wait_for_selector("#seWin.on"); p.wait_for_timeout(200); n = lambda: p.inner_text("#seWin .sewnavn")
        alt("Right"); ok(tag, "C1 con una pregunta abierta, Alt+→ pasa de pregunta, no de set", n() == "4 / 4" and T1() == "Tres", (n(), T1()))
        q0 = len(db("teachers/P1/setq/s3")); dis = p.locator("#seWin [data-w=navn]").is_disabled(); alt("Right"); ok(tag, "C2 en la última se para: ni crea ni sale", dis and n() == "4 / 4" and p.inner_text("#seWin [data-w=navn]") == "›" and len(db("teachers/P1/setq/s3")) == q0)
        L = [x.strip() for x in p.locator("#seWin .sewacts button").all_inner_texts()]; ok(tag, "C3 arriba: Cancelar · Guardar · Guardar y añadir otra · Duplicar", len(L) == 4 and L[0] == "Cancelar" and "Guardar" in L[1] and "añadir otra" in L[2] and "Duplicar" in L[3] and p.locator("[data-w=saveadd]").count() == 1, L); cap("pregunta")
        if not mobile: ok(tag, "C4 los cuatro en la misma línea, a la derecha", len({round(x.bounding_box()["y"]) for x in p.locator("#seWin .sewacts button").all()}) == 1)
        p.fill("#seWin .sewform textarea", "¿Cuál es, otra vez?"); p.click("#seWin [data-w=dup]"); p.wait_for_timeout(900); Q = sorted((db("teachers/P1/setq/s3") or {}).items(), key=lambda kv: kv[1]["pos"])
        ok(tag, "C5 ⧉ Duplicar: guarda lo escrito y abre la copia, justo detrás", len(Q) == q0 + 1 and Q[3][1]["texto"] == Q[4][1]["texto"] == "¿Cuál es, otra vez?" and Q[3][0] == "q3" and n() == "5 / 5", ([(k, v["texto"], v["pos"]) for k, v in Q], n()))
        p.fill("#seWin .sewform textarea", "La copia"); p.click("#seWin [data-w=save]"); p.wait_for_timeout(700); Q = db("teachers/P1/setq/s3"); ok(tag, "C6 cambiar la copia no toca la original", Q["q3"]["texto"] == "¿Cuál es, otra vez?" and any(v["texto"] == "La copia" for v in Q.values()))
        p.click("#seList [data-qid='q3'] [data-qopen]"); p.wait_for_selector("#seWin.on"); p.click("#seWin [data-w=saveadd]"); p.wait_for_timeout(700); ok(tag, "C7 «Guardar y añadir otra» abre una nueva", p.locator("#seWin.on").count() == 1 and p.locator("#seWin .sewnav").count() == 0 and "6" in p.inner_text("#seWin .sewn"), p.inner_text("#seWin .sewn"))
        p.click("#seWin [data-w=dup]"); p.wait_for_timeout(300); ok(tag, "C8 Duplicar una sin rellenar: dice qué falta y no crea nada", "⚠" in p.inner_text("#swErr") and len(db("teachers/P1/setq/s3")) == 5); p.click("#seWin [data-w=cancel]"); p.wait_for_timeout(300)

        # ---------- D · borrar con S / N y Enter ----------
        nq = lambda: p.locator("#seList [data-qid]").count(); bor = lambda i=0: (p.locator("#seList [data-qdel]").nth(i).click(), p.wait_for_selector("#mOk"))
        bor(); tx = p.inner_text("#mbox"); foc = p.evaluate("() => document.activeElement.id"); cap("borrar"); p.keyboard.press("n"); p.wait_for_timeout(200)
        ok(tag, "D1 borrar una pregunta: pregunta cuál, con el Sí ya elegido; N = no", "casa" in tx and "Sí, eliminar" in tx and foc == "mOk" and not modal() and nq() == 5, (tx, foc, nq()))
        bor(); p.keyboard.press("Escape"); p.wait_for_timeout(200); a = nq(); bor(); p.keyboard.press("s"); p.wait_for_timeout(500); c = nq(); bor(); p.keyboard.press("Enter"); p.wait_for_timeout(500); ok(tag, "D2 Esc = no · S = sí · Enter = sí", (a, c, nq()) == (5, 4, 3) and p.locator(".seundo").count() >= 1, (a, c, nq()))
        bor(); p.evaluate("() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 's', repeat: true, bubbles: true }))"); p.wait_for_timeout(150); ok(tag, "D3 una tecla que venía apretada no cuenta", modal() and nq() == 3); p.click("#mbox .mbtns [data-close]"); p.wait_for_timeout(200)
        for lg, si, no in (("et", "j", "e"), ("en", "y", "n")):
            p.select_option("#lang", lg); p.wait_for_timeout(500); n0 = nq(); bor(); k = p.locator("#mOk").get_attribute("data-tk"), p.locator("#mbox .mbtns [data-close]").get_attribute("data-tk"); p.keyboard.press("s"); p.wait_for_timeout(150); a = modal(); p.keyboard.press(no); p.wait_for_timeout(200); c = nq()
            if lg == "en": bor(); p.keyboard.press(si); p.wait_for_timeout(500)
            ok(tag, f"D4 {lg}: {si.upper()} / {no.upper()}", k == (si, no) and a and c == n0 and nq() == (n0 - 1 if lg == "en" else n0), (k, a, c, nq()))
        p.select_option("#lang", "es"); p.wait_for_timeout(500)

        # ---------- E · mover y duplicar ----------
        def arrastra(asa, caja, dy):
            p.locator(asa).scroll_into_view_if_needed(); p.evaluate("(s) => { const r = document.querySelector(s).getBoundingClientRect(); window.scrollBy(0, r.top - 300); }", asa); p.wait_for_timeout(150); r = p.locator(asa).bounding_box(); x, y = r["x"] + r["width"] / 2, r["y"] + r["height"] / 2
            if mobile:
                c = cx.new_cdp_session(p); T_ = lambda t, yy: c.send("Input.dispatchTouchEvent", {"type": t, "touchPoints": [] if t == "touchEnd" else [{"x": x, "y": yy}]}); T_("touchStart", y); p.wait_for_timeout(200); v = p.locator(caja + " .nvmov").count()
                for i in range(1, 9): T_("touchMove", y + dy * i / 8); p.wait_for_timeout(25)
                p.wait_for_timeout(200); cap("mover-" + caja[1:3]); T_("touchEnd", 0)
            else:
                p.mouse.move(x, y); p.mouse.down(); p.wait_for_timeout(200); v = p.locator(caja + " .nvmov").count(); p.mouse.move(x, y + dy, steps=8); p.wait_for_timeout(200); cap("mover-" + caja[1:3]); p.mouse.up()
            p.wait_for_timeout(120); br = p.locator(caja + " .nvbrilla").count(); p.wait_for_timeout(900); return v, br, p.locator(caja + " .nvmov").count()
        nav("hw"); nav("banks"); p.locator('#bList [data-sid="s1"] [data-sedit]').click(); p.wait_for_selector("#seList [data-qid]"); p.wait_for_timeout(400); hh = p.locator("#seList [data-qid]").first.bounding_box()["height"]
        v = arrastra("#seList [data-qid='q0'] [data-qdrag]", "#seList", hh * 2.45); O = [k for k, _ in sorted(db("teachers/P1/setq/s1").items(), key=lambda kv: kv[1]["pos"])]
        ok(tag, "E1 mover una pregunta: se levanta, al soltarla brilla y se guarda el orden", v == (1, 1, 0) and O == ["q1", "q2", "q0", "q3"], (v, O))
        nav("vlib"); p.evaluate("() => VL.abrir('a3')"); p.wait_for_selector("#vlEd tr[data-id='r0']"); p.wait_for_timeout(500); hh = p.locator("#vlEd tr[data-id='r1']").bounding_box()["height"]
        v = arrastra("#vlEd tr[data-id='r0'] [data-drag]", "#vlTab", hh * 1.3); O = [k for k, _ in sorted(db("teachers/P1/vlib/c/a3").items(), key=lambda kv: kv[1]["pos"])]
        ok(tag, "E2 mover una ficha, igual", v == (1, 1, 0) and O == ["r1", "r0", "r2", "r3", "r4"], (v, O))
        v = arrastra("#vlEd tr[data-id='r1'] [data-drag]", "#vlTab", hh * 9); O = [k for k, _ in sorted(db("teachers/P1/vlib/c/a3").items(), key=lambda kv: kv[1]["pos"])]; L = p.locator("#vlEd tr.vlr").all(); ok(tag, "E3 hasta el final: queda la última, por encima de la fila vacía", O[-1] == "r1" and "blank" in L[-1].get_attribute("class"), O)
        L = p.evaluate("() => [...document.querySelector(\"#vlEd tr[data-id='r2']\").children].map(x => [...x.classList].pop())"); ok(tag, "E4 ⧉ a la vista, entre ⋮⋮ y 🗑", L[-4:] == ["c-drag", "c-dup", "c-del", "c-more"] and p.locator("#vlEd tr[data-id='r2'] [data-dup]").is_visible(), L); cap("fila")
        p.click("#vlEd tr[data-id='r2'] [data-dup]"); p.wait_for_timeout(1200); C = sorted(db("teachers/P1/vlib/c/a3").items(), key=lambda kv: kv[1]["pos"]); i = [k for k, _ in C].index("r2"); ok(tag, "E5 duplica la ficha justo debajo", len(C) == 6 and C[i + 1][1]["v"] == C[i][1]["v"], [(k, v["v"]["es"]) for k, v in C])
        p.click("#vlEd tr[data-id='r2'] [data-del]"); p.wait_for_selector("#mOk"); tx = p.inner_text("#mbox"); p.keyboard.press("n"); p.wait_for_timeout(900); a = len(db("teachers/P1/vlib/c/a3")); p.click("#vlEd tr[data-id='r2'] [data-del]"); p.wait_for_selector("#mOk"); p.keyboard.press("Enter"); p.wait_for_timeout(1000)
        ok(tag, "E6 borrar una ficha: pregunta; N la deja, Enter la borra", "silla" in tx and a == 6 and "r2" not in db("teachers/P1/vlib/c/a3"), (tx, a))
        if not mobile: p.keyboard.press("Control+z"); p.wait_for_timeout(1000); ok(tag, "E7 Ctrl+Z la recupera", "r2" in db("teachers/P1/vlib/c/a3"))
        p.click("#vlEdBack"); p.wait_for_timeout(400)

        # ---------- F · actividades de clase ----------
        nav("cl"); p.locator('#clList [data-sid="c1"] [data-sedit]').click(); p.wait_for_selector("#clEdT"); p.wait_for_timeout(400); tt = lambda: p.input_value("#clEdT")
        ok(tag, "F1 ‹ 1 / 3 ›", num("#pCl") == "1 / 3" and off(-1, "#pCl"), num("#pCl")); p.fill("#clEdT", "Act uno bis"); go(1, "#pCl")
        ok(tag, "F2 › guarda (sin esperar) y abre la siguiente, aunque sea de otro tipo", db("teachers/P1/sets/c1/titulo") == "Act uno bis" and tt() == "Act dos" and num("#pCl") == "2 / 3" and "Ordena" in p.inner_text("#pCl .cltp"), (db("teachers/P1/sets/c1/titulo"), tt())); cap("actividad")
        alt("Right"); a = tt(), off(1, "#pCl"); r = p.locator("#clRows [data-row]"); n0 = r.count(); p.locator("#clRows [data-del]").first.click(); p.wait_for_timeout(250); m1 = modal() and "casa" in p.inner_text("#mbox"); p.keyboard.press("Enter"); p.wait_for_timeout(300); n1 = r.count(); p.locator("#clRows [data-del]").last.click(); p.wait_for_timeout(250)
        ok(tag, "F3 Alt+→; borrar una pareja escrita pregunta; una vacía se quita sin más", a == ("Act tres", True) and m1 and n1 == n0 - 1 and not modal() and r.count() == n0 - 2, (a, m1, n0, n1, r.count()))
        p.locator("#clRows [data-dn]").first.click(); p.wait_for_timeout(120); ok(tag, "F4 al mover con ↑ ↓, brilla la fila movida", p.locator("#clRows .nvbrilla[data-row='1']").count() == 1); p.go_back(); p.wait_for_timeout(500); ok(tag, "F5 «Atrás»: a la lista", p.locator("#clList").count() == 1)

        # ---------- G · recién creado ----------
        nav("vlib"); p.evaluate("() => { VL.newSet(''); }"); p.wait_for_selector("#vlEdTitle"); p.wait_for_timeout(200); p.fill("#vlEdTitle", "Nuevas"); k = p.locator("#vlEd tbody tr.blank").first.get_attribute("data-id"); p.fill(f"tr[data-id='{k}'] input[data-v=es]", "chisme"); p.wait_for_timeout(1200)
        nid = next((i for i, s in db("teachers/P1/vlib/s").items() if s["name"] == "Nuevas"), None); p.evaluate("(i) => { NAV.ir('fc', i, -1); }", nid); p.wait_for_timeout(500); m1 = modal() and p.locator("#nuG").count(); p.click("#nuS"); p.wait_for_timeout(300); a = titulo(); p.evaluate("(i) => { NAV.ir('fc', i, -1); }", nid); p.wait_for_selector("#nuD"); p.click("#nuD"); p.wait_for_timeout(700)
        ok(tag, "G1 algo recién creado: pregunta «Guardar · Descartar · Seguir» antes de pasar", m1 and a == "Nuevas" and titulo() == "Cocina" and not db("teachers/P1/vlib/s/" + nid), (m1, a, titulo())); p.click("#vlEdBack"); p.wait_for_timeout(400)

        # ---------- H · vídeos, deberes, ligas, historial, Comunidad ----------
        nav("vid"); p.locator('[data-vedit="v1"]').first.click(); p.wait_for_selector("#vdName"); p.wait_for_timeout(400); a = num("#pVid"); p.fill("#vdName", "Vídeo uno bis"); go(1, "#pVid"); p.wait_for_timeout(300)
        ok(tag, "H1 vídeos: guarda y pasa", a == "1 / 3" and p.input_value("#vdName") == "Vídeo dos" and db("teachers/P1/videos/v/v1/name") == "Vídeo uno bis" and num("#pVid") == "2 / 3", (a, p.input_value("#vdName"), num("#pVid"))); p.click("#vdBack"); p.wait_for_timeout(400)
        nav("hw"); p.locator('[data-hopen="h1"]').first.click(); p.wait_for_selector("#hdBack"); p.wait_for_timeout(400); a = num("#pHw"); go(1, "#pHw"); c = p.inner_text("#pHw h2"); alt("Right"); ok(tag, "H2 deberes, por fecha de entrega", a == "1 / 3" and "Deber dos" in c and "Deber tres" in p.inner_text("#pHw h2") and off(1, "#pHw"), (a, c)); p.click("#hdBack")
        nav("games"); p.evaluate("() => document.querySelector('[data-vsub=leagues]').click()"); p.wait_for_timeout(300); p.locator('[data-lgo="l1"]').click(); p.wait_for_selector("#lgBackL"); a = num("#v_leagues"); go(1, "#v_leagues"); ok(tag, "H3 ligas", a == "1 / 2" and "Liga dos" in p.inner_text("#v_leagues h2") and off(1, "#v_leagues"), a)
        p.evaluate("() => document.querySelector('[data-vsub=hist]').click()"); p.wait_for_timeout(300); p.locator('[data-hg="j1"]').click(); p.wait_for_selector("#infBox"); a = num("#infBox"), p.inner_text("#infT"); alt("Right"); c = num("#infBox"), p.inner_text("#infT"); cap("informe"); p.click("#infX"); p.wait_for_timeout(200)
        ok(tag, "H4 informes del historial", a[0] == "1 / 2" and "Partida uno" in a[1] and c[0] == "2 / 2" and "Partida dos" in c[1] and not p.locator("#infBox").count(), (a, c))
        p.evaluate("async () => { for (const [k, i] of [['f', 'a1'], ['s', 's1'], ['f', 'a2']]) { COM.publicar(k, i); for (let n = 0; n < 60 && !document.querySelector('#cmPOk, #mbox .btn.acc'); n++) await new Promise(r => setTimeout(r, 50)); const b = document.querySelector('#cmPOk') || document.querySelector('#mbox .btn.acc'); b.click(); await new Promise(r => setTimeout(r, 900)); const c = document.querySelector('#modal.on [data-close]'); if (c) c.click(); await new Promise(r => setTimeout(r, 150)); } }")
        nav("com"); p.wait_for_timeout(700); L = p.locator("#cmList [data-p]"); nc = L.count()
        if nc >= 2:
            ids = p.evaluate("() => [...document.querySelectorAll('#cmList [data-p]')].map(x => x.dataset.p)"); p.evaluate("(q) => { COM.ver ? COM.ver(q) : COM._.ver(q); }", ids[0]); p.wait_for_selector("#mbox .nvnav"); a = num("#mbox"), p.inner_text("#mbox h2"); go(1, "#mbox"); c = num("#mbox"), p.inner_text("#mbox h2"); p.locator("#mbox .xbtn").click(); p.wait_for_timeout(300)
            ok(tag, "H5 Comunidad, «Ver»: pasa a la siguiente publicación y se cierra bien", a[0] == f"1 / {nc}" and c[0] == f"2 / {nc}" and a[1] != c[1] and not modal(), (a, c))
        else: ok(tag, "H5 Comunidad: no se ha podido publicar para probarlo", False, nc)

        # ---------- I · plantillas ----------
        nav("banks"); p.evaluate("() => { VDM.setEdit('e1'); }"); p.wait_for_selector(".exsheet #xeName"); p.wait_for_timeout(200); a = num(".exsheet"); go(1, ".exsheet"); u1 = db("teachers/P1/sets/e1/updatedAt")
        ok(tag, "I1 plantillas: ‹ › en su ventana, solo entre plantillas; sin cambios no guarda", a == "1 / 3" and p.input_value("#xeName") == "Plantilla ex dos" and num(".exsheet") == "2 / 3" and u1 == 35, (a, p.input_value("#xeName"), u1)); cap("plantilla")
        p.fill("#xeName", "Plantilla ex dos bis"); go(1, ".exsheet"); p.wait_for_timeout(400); z = p.input_value("#zName") if p.locator("#zName").count() else ""; ok(tag, "I2 con cambios guarda y pasa (también de una de las 34 a Parejas)", db("teachers/P1/sets/e2/titulo") == "Plantilla ex dos bis" and z == "Parejas uno" and num("#mbox") == "3 / 3", (db("teachers/P1/sets/e2/titulo"), z, num("#mbox")))
        p.fill("#zName", ""); go(-1, "#mbox"); a = modal() and bool(p.inner_text("#zErr")); p.fill("#zName", "Parejas bis"); go(-1, "#mbox"); p.wait_for_timeout(500)
        ok(tag, "I3 si falta algo, lo dice y no pasa; completo, guarda y vuelve", a and db("teachers/P1/sets/p1/titulo") == "Parejas bis" and p.locator(".exsheet #xeName").count() == 1 and p.input_value("#xeName") == "Plantilla ex dos bis", (a, db("teachers/P1/sets/p1/titulo"))); p.locator(".exsheet .xbtn").click(); p.wait_for_timeout(300)

        # ---------- J · biblioteca común: contador ----------
        r = p.evaluate("""async () => { const S = BIB._.S, t0 = S.run; S.run = true; const L = ['img|x1', 'img|x2', 'par|["es","uno","et","üks"]']; L.forEach(k => S.q.set(k, 1)); const n0 = S.q.size; return { n0, run: t0 }; }""") if p.evaluate("() => !!(BIB._ && BIB._.S)") else None
        p.evaluate("() => { BIB.repasar ? BIB.repasar() : 0; }"); 
        if p.evaluate("() => { const b = document.querySelector('#rvOk'); return !!b; }") or until("() => !!document.querySelector('#rvOk')", n=40):
            k = p.evaluate("() => { const n = +(document.querySelector('#rvOk').textContent.match(/\\d+/) || [0])[0]; document.querySelector('#rvOk').click(); return n; }"); until("() => /\\d+ .*\\d+/.test((document.querySelector('#bibBar') || {}).textContent || '')", n=30); tx = p.inner_text("#bibBar"); q = p.evaluate("() => BIB._.S.q.size")
            ok(tag, "J1 el contador no cuenta dos veces lo que ya estaba en la cola", str(k + 3) in tx and q == k + 3, (k, q, tx))
        else: ok(tag, "J1 contador: no se ha abierto «Repasar»", False)
        b.close()

if __name__ == "__main__":
    m = sys.argv[1] if len(sys.argv) > 1 else "all"
    for x in ([False] if m == "d" else [True] if m == "m" else [False, True]):
        try: run(x)
        except Exception as e:
            import traceback; traceback.print_exc(); ok("M" if x else "D", "excepción", False, str(e)[:300])
    real = [e for e in errs if "favicon" not in e]; ok("", "sin errores de página", not real, real[:6])
    n = sum(res); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
