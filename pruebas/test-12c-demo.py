"""Fase 12C · Historia: publicar (copia, imágenes, índice por grupo), abrir mundos por grupo, pantalla del alumno (mapa, desbloqueos,
   progreso guardado, vidas globales con recarga, flashcards, cofre), retirar publicación. Modo demo. python3 test-12c-demo.py [d|m|all]"""
import sys, json, os, time, traceback
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
ns = {"__file__": os.path.join(HERE, "test-12b-demo.py")}; exec(open(os.path.join(HERE, "test-12b-demo.py")).read().split("\ndef run(mobile):")[0], ns)
login, nav, menu, story, me, step, nxt, SOLVE, WORLD = ns["login"], ns["nav"], ns["menu"], ns["story"], ns["me"], ns["step"], ns["nxt"], ns["SOLVE"], ns["WORLD"]
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
DB = "JSON.parse(localStorage.getItem('vdmDemoDB'))"
UID = "JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid"
def db(p, path):
    return p.evaluate(f"(path) => {{ let o = {DB}; for (const k of path.split('/')) {{ if (o == null) return null; o = o[k]; }} return o; }}", path)
def dbset(p, path, val):
    p.evaluate(f"""([path, val]) => {{ const d = {DB}; const ks = path.split('/'); let o = d; ks.slice(0, -1).forEach(k => {{ o = o[k] = o[k] || {{}}; }}); if (val === null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = val; localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }}""", [path, val])
def uid(p): return p.evaluate(UID)

W1 = json.loads(json.dumps(WORLD)); W1["name"] = "La casa"
W1["subs"]["voc"]["nodes"] = [W1["subs"]["voc"]["nodes"][2], {"id": "c1", "k": "cards", "name": "Tarjetas", "set": "s1"}, {"id": "ch1", "k": "chest", "name": "Cofre"}, W1["subs"]["voc"]["nodes"][0]]
W2 = {"name": "El barrio", "ico": "🏙", "col": "#e76f51", "createdAt": 2, "updatedAt": 2, "subs": {"voc": {"nodes": [{"id": "x1", "k": "lesson", "name": "Barrio 1", "items": [{"t": "tf", "s": "Hay un parque.", "a": True}]}]}}}
CFG = {"stars": [60, 80, 95], "lives": {"mode": "lesson", "n": 3, "refill": 30, "ya": 1}, "streak": {"mode": "none", "n": 3, "skipWe": True}, "tildeFrom": 3, "rank": False, "langB": "et"}

def teacher_setup(p):
    u = uid(p)
    dbset(p, f"teachers/{u}/story", {"s": {"st1": {"name": "Historia 7", "curso": "7", "groups": {"g1": True}, "cfg": CFG, "order": ["w1", "w2"], "createdAt": 1, "updatedAt": 1}}, "w": {"st1": {"w1": W1, "w2": W2}}})
    p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600); nav(p, "story", "Historia")
def as_student(p, on=True):
    u = uid(p)
    if on:
        dbset(p, "uidmap/" + u, {"sid": "s1", "v": 1}); dbset(p, "students/s1", {"u": "Mari", "v": 1, "t": u, "grp": "g1", "gname": "7A", "av": "a1"})
    p.evaluate("(on) => { const us = JSON.parse(sessionStorage.getItem('vdmDemoUser')); us.stu = on; us.anon = on; sessionStorage.setItem('vdmDemoUser', JSON.stringify(us)); }", on)
    p.reload(); p.wait_for_timeout(1800)
def reopen(p, world=True):
    """el modo demo no avisa de cambios hechos a mano en la base de datos: cerrar y volver a abrir la historia"""
    for _ in range(3):
        if p.locator(".ssw #ssX").count(): p.locator(".ssw #ssX").click(); p.wait_for_timeout(250)
    p.locator("[data-sst='st1']").click(); p.wait_for_timeout(800)
    if world: p.locator(".ssw .stisle:not(.locked)").first.click(); p.wait_for_timeout(700)
def etapa(p, k=""):
    """18A: entra en el camino de una etapa (la que toca, si no se dice cuál)"""
    if not p.locator(".ssw .sset").count() and k: p.locator(".ssw #ssX").click(); p.wait_for_timeout(250)
    if p.locator(".ssw .sset").count(): p.locator(f".ssw [data-ss='{k}']" if k else ".ssw .sset.now").first.click(); p.wait_for_timeout(300)
def nodebtn(p, i): etapa(p) if p.locator(".ssw .sset").count() else None; p.locator(".ssw .stnode button").nth(i).evaluate("e => e.click()"); p.wait_for_timeout(600)
def play_all(p, good=True, cap=30):
    for _ in range(cap):
        if p.locator(".slwrap:not(.ssw) .slq").count():
            step(p, good); nxt(p); continue
        if p.locator(".slwrap:not(.ssw) #slNext").count(): nxt(p); continue
        break

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 880}, has_touch=mobile, is_mobile=mobile)
        p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "youtube" not in m.text.lower() and "ERR_" not in m.text and "lib yt" not in m.text else None)
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort()); p.route("**/*youtube*/**", lambda r: r.abort())
        p.add_init_script("window.speechSynthesis && (window.speechSynthesis.speak = u => { window.__said = (window.__said||[]).concat([u.text]); });")
        p.on("dialog", lambda d: d.accept())
        login(p); teacher_setup(p); u = uid(p)
        # ---------- A. profe: publicar ----------
        p.locator("[data-open='st1']").first.click(); p.wait_for_timeout(400)
        ok(tag + " A1 historia sin publicar: chip «Sin publicar» y botón 📤 Publicar", "Sin publicar" in p.inner_text(".sychips") and "Publicar" in p.inner_text("#syPub"))
        p.click("#syPub"); p.wait_for_timeout(1500)
        m = db(p, f"story/{u}/st1/m")
        ok(tag + " A2 copia publicada: meta con 2 mundos, grupos y sus etapas en orden", m and len(m["worlds"]) == 2 and m["groups"] == {"g1": True} and [e["id"] for e in m["worlds"][0]["et"]][::4] == ["voc", "final"] and m["worlds"][0]["et"][0]["ids"] == ["n3", "c1", "ch1", "n1"], m and m.get("worlds"))
        w1 = db(p, f"story/{u}/st1/w/w1")
        cards = [n for n in w1["et"][0]["nodes"] if n["k"] == "cards"][0]
        ok(tag + " A3 las flashcards llevan su baraja copiada (con artículo, traducción e imagen)", cards.get("cards") and cards["cards"][0]["a"] == "el perro" and cards["cards"][0]["b"] == "koer" and cards["cards"][0]["img"] == "im0", cards.get("cards", [None])[:1])
        imgs = db(p, f"storyimg/{u}/st1") or {}
        ok(tag + " A4 imágenes copiadas a storyimg (las de las preguntas y las tarjetas)", {"im0", "im1", "im2", "im3"} <= set(imgs.keys()), list(imgs.keys()))
        ok(tag + " A5 índice por grupo: storyl/…/g1/st1", (db(p, f"storyl/{u}/g1/st1") or {}).get("name") == "Historia 7")
        ok(tag + " A6 vídeo copiado con la historia", (db(p, f"story/{u}/st1/vid/v1") or {}).get("name") == "Vídeo local" if db(p, f"teachers/{u}/videos/v/v1") else True)
        ok(tag + " A7 chip «Publicada» y panel de mundos abiertos (7A × 2 mundos, cerrados)", "Publicado" in p.inner_text(".sychips") and p.locator(".sylock").count() == 2 and p.locator(".sylock.on").count() == 0)
        p.locator(".sylock[data-ow='w1']").click(); p.wait_for_timeout(500)
        ok(tag + " A8 abrir «La casa» para 7A", db(p, f"story/{u}/st1/open/g1/w1") is True and p.locator(".sylock.on").count() == 1)
        p.locator("[data-wed='w2']").first.click(); p.wait_for_timeout(400); p.fill("#swName", "El barrio nuevo"); p.wait_for_timeout(900); p.click("#swBack"); p.wait_for_timeout(500)
        ok(tag + " A9 tras editar: aviso «Hay cambios sin publicar»", "cambios sin publicar" in p.inner_text(".sychips"))
        p.click("#syPub"); p.wait_for_timeout(1500)
        ok(tag + " A10 «Actualizar publicación» sube la versión y conserva los mundos abiertos", db(p, f"story/{u}/st1/m/v") == 2 and db(p, f"story/{u}/st1/open/g1/w1") is True and db(p, f"story/{u}/st1/m/worlds")[1]["name"] == "El barrio nuevo")
        # ---------- B. alumno: lista y mapa ----------
        as_student(p)
        ok(tag + " B1 alumno: «Mi perfil» enseña la historia de su grupo", p.locator("#sMe.on").count() == 1 and p.locator("[data-sst='st1']").count() == 1 and "Historia 7" in p.inner_text("#meStList"))
        p.locator("[data-sst='st1']").click(); p.wait_for_timeout(900)
        ok(tag + " B2 mapa: 2 islas; «La casa» abierta y «El barrio nuevo» con candado («La abre tu profe»)", p.locator(".ssw .stisle").count() == 2 and p.locator(".ssw .stisle.locked").count() == 1 and "La abre tu profe" in p.inner_text(".ssw"))
        ok(tag + " B3 barra superior: apodo, ⭐ 0 y ❤ 3 (corazones por lección)", "Mari" in p.inner_text(".ssw .sstop") and "⭐ 0" in p.inner_text(".ssw .sstop") and "❤ 3" in p.inner_text(".ssw .sstop"))
        p.locator(".ssw .stisle.locked").click(); p.wait_for_timeout(300)
        ok(tag + " B4 tocar un mundo cerrado no entra", p.locator(".ssw .stroad").count() == 0)
        p.locator(".ssw .stisle:not(.locked)").click(); p.wait_for_timeout(700)
        tabs = [x.inner_text() for x in p.locator(".ssw .sset").all()]
        ok(tag + " B5 mundo: 5 etapas; Vocabulario abierto y el resto con candado", len(tabs) == 5 and "🔒" not in tabs[0] and all("🔒" in x for x in tabs[1:]), tabs)
        etapa(p); ok(tag + " B6 camino: el 1.º paso abierto (con el avatar) y los demás cerrados", p.locator(".ssw .stnode.now").count() == 1 and p.locator(".ssw .stnode.lock").count() == 3)
        # ---------- C. jugar y guardar ----------
        nodebtn(p, 0); play_all(p, True)
        pr = db(p, f"stp/s1/{u}_st1/n/n3") or {}
        ok(tag + " C1 progreso guardado: ★★★, 100 %, 1 intento, tiempo activo y mundo/submundo", pr.get("s") == 3 and pr.get("best") == 100 and pr.get("tries") == 1 and pr.get("ms", 0) >= 0 and pr.get("w") == "w1" and pr.get("sub") == "voc", pr)
        ty = db(p, f"stp/s1/{u}_st1/ty") or {}
        ok(tag + " C2 aciertos por tipo de pregunta (V/F: 4 de 4)", ty.get("tf") == {"ok": 4, "n": 4}, ty)
        ok(tag + " C3 en el camino: paso 1 hecho con ★★★ y el 2.º abierto; ⭐ 3 arriba", "★★★" in p.inner_text(".ssw .stroad") and p.locator(".ssw .stnode.done").count() == 1 and p.locator(".ssw .stnode.now").count() == 1 and "⭐ 3" in p.inner_text(".ssw .sstop"))
        nodebtn(p, 0); step(p, False); nxt(p); play_all(p, True)
        pr = db(p, f"stp/s1/{u}_st1/n/n3") or {}
        ok(tag + " C4 repetir con un fallo: se queda la mejor nota (★★★) y suma intentos y errores", pr.get("s") == 3 and pr.get("tries") == 2 and pr.get("err") == 1 and pr.get("last") == 75, pr)
        # flashcards
        nodebtn(p, 1)
        ok(tag + " C5 flashcards: tarjeta con imagen y «Continuar» bloqueado hasta verlas todas", p.locator(".slwrap:not(.ssw) .slcard").count() == 1 and p.locator(".slwrap:not(.ssw) #slNext").is_disabled())
        p.locator(".slwrap:not(.ssw) #slFlip").click(); p.wait_for_timeout(150)
        ok(tag + " C6 tocar la tarjeta enseña la traducción", "koer" in p.inner_text(".slwrap:not(.ssw) .slcard") or "kass" in p.inner_text(".slwrap:not(.ssw) .slcard") or "puu" in p.inner_text(".slwrap:not(.ssw) .slcard"))
        for _ in range(12):
            nb = p.locator(".slwrap:not(.ssw) #slNx")
            if nb.count() and nb.is_enabled(): nb.click(); p.wait_for_timeout(80)
            else: break
        p.locator(".slwrap:not(.ssw) #slNext").click(); p.wait_for_timeout(500)
        ok(tag + " C7 tarjetas vistas → paso hecho", (db(p, f"stp/s1/{u}_st1/n/c1") or {}).get("s") == 3)
        nodebtn(p, 2); p.locator("#modal.on [data-ch]").first.click(); p.wait_for_timeout(200); p.locator("#modal.on #ssChOk").click(); p.wait_for_timeout(500)
        ok(tag + " C8 cofre abierto → hecho y se abre el siguiente paso", (db(p, f"stp/s1/{u}_st1/n/ch1") or {}).get("s") == 3 and p.locator(".ssw .stnode.now").count() == 1)
        # ---------- D. desbloqueos de submundos y pruebas finales ----------
        dbset(p, f"stp/s1/{u}_st1/n/n1", {"s": 1, "best": 60, "tries": 1, "w": "w1", "sub": "voc"}); reopen(p)
        tabs = [x.inner_text() for x in p.locator(".ssw .sset").all()]
        ok(tag + " D1 Vocabulario completo → Gramática se abre (✔ en Vocabulario)", "✔" in tabs[0] and "🔒" not in tabs[1] and "🔒" in tabs[2], tabs)
        ok(tag + " D2 la primera etapa pendiente (Gramática), resaltada", "now" in (p.locator(".ssw .sset").nth(1).get_attribute("class") or "").split())
        for nid, sub in (("g1", "gram"), ("r1", "read"), ("l1", "listen")): dbset(p, f"stp/s1/{u}_st1/n/{nid}", {"s": 2, "best": 85, "tries": 1, "w": "w1", "sub": sub})
        reopen(p); etapa(p, "final"); p.wait_for_timeout(300)
        ok(tag + " D3 con los 4 submundos hechos se abren las Pruebas finales: P1 abierta, el resto cerrado", p.locator(".ssw .stnode").count() == 5 and p.locator(".ssw .stnode.now").count() == 1 and p.locator(".ssw .stnode.lock").count() == 4)
        nodebtn(p, 0); play_all(p, True)
        ok(tag + " D4 P1 superada se guarda con el id del mundo (p0_w1) y abre P2", (db(p, f"stp/s1/{u}_st1/n/p0_w1") or {}).get("s", 0) >= 1 and p.locator(".ssw .stnode.done").count() == 1)
        # ---------- E. vidas globales con recarga ----------
        as_student(p, False); nav(p, "story", "Historia")
        dbset(p, f"teachers/{u}/story/s/st1/cfg/lives", {"mode": "global", "n": 2, "refill": 30}); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(500); nav(p, "story", "Historia")
        p.locator("[data-open='st1']").first.click(); p.wait_for_timeout(400); p.click("#syPub"); p.wait_for_timeout(1500)
        as_student(p, True); p.locator("[data-sst='st1']").click(); p.wait_for_timeout(800)
        ok(tag + " E1 vidas globales: ❤ 2 en la barra", "❤ 2" in p.inner_text(".ssw .sstop"))
        p.locator(".ssw .stisle:not(.locked)").click(); p.wait_for_timeout(600); etapa(p, "voc")
        nodebtn(p, 0); step(p, False); nxt(p); step(p, False); nxt(p); p.wait_for_timeout(300)
        if p.locator(".slwrap:not(.ssw) #slNext").count(): nxt(p)
        lv = db(p, f"stp/s1/{u}_st1/me/lives") or {}
        ok(tag + " E2 dos fallos → sin corazones; se guardan 0 vidas", lv.get("n") == 0, lv)
        nodebtn(p, 0); p.wait_for_timeout(300)
        ok(tag + " E3 sin vidas no deja empezar (aviso con los minutos)", p.locator(".slwrap:not(.ssw)").count() == 0 and "Sin vidas" in p.inner_text("#toasts"))
        dbset(p, f"stp/s1/{u}_st1/me/lives", {"n": 0, "at": int(time.time() * 1000) - 31 * 60000}); reopen(p, False)
        ok(tag + " E4 a los 31 min se recarga 1 vida (❤ 1)", "❤ 1" in p.inner_text(".ssw .sstop"))
        # ---------- F. retirar la publicación ----------
        p.locator(".ssw #ssX").click(); p.wait_for_timeout(300)
        as_student(p, False); nav(p, "story", "Historia"); p.locator("[data-smenu='st1']").click(); p.wait_for_timeout(200); menu(p, "Retirar publicación"); p.locator("#mOk").click(); p.wait_for_timeout(900)
        ok(tag + " F1 retirar: se borran la copia, las imágenes y el índice; el progreso del alumno se queda", db(p, f"story/{u}/st1") is None and db(p, f"storyimg/{u}/st1") is None and not db(p, f"storyl/{u}/g1/st1") and db(p, f"stp/s1/{u}_st1/n/n3") is not None)
        as_student(p, True)
        ok(tag + " F2 el alumno ya no la ve («Tu profe aún no ha publicado…»)", "aún no ha publicado" in p.inner_text("#meStList"))
        p.select_option("#lang", "et") if p.locator("#lang:visible").count() else None
        b.close()

def safe(m):
    try: run(m)
    except Exception as e: traceback.print_exc(limit=1); res.append(("EXC " + str(e)[:120], False))
modes = sys.argv[1] if len(sys.argv) > 1 else "all"
if modes in ("d", "all"): safe(False)
if modes in ("m", "all"): safe(True)
print("\nErrores de página:", errs if errs else "ninguno")
print(f"\n{sum(1 for _, r in res if r)}/{len(res)} correctas")
sys.exit(0 if all(r for _, r in res) and not errs else 1)
