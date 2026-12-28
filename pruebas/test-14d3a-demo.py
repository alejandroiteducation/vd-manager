"""14D · bloque 3A · Plantillas que leen sets, 👤 Individual de los sets manuales y vídeo de la sala (modo demo).   python3 test-14d3a-demo.py
   A. ▶ de un set → Elegir juego con la fila «🧩 Plantillas»: solo las compatibles, con «Palabra en / Pareja en» y, plegadas, las que no
      se pueden jugar con su motivo · se juega en memoria (no se crea ni se guarda nada).
      ACEPTACIÓN: un set de Flashcards de 12 palabras se juega como plantilla de parejas desde ▶ sin copiar nada (menú del set y editor de Flashcards).
      «Palabras de un set» al crear una plantilla (copia con «Palabra en / Pareja en», con imágenes).
   B. 👤 Individual de un set manual (⋯ de la tarjeta): copia publicada (pub/fc, kind "set"), se abre en un móvil (390 px) y se practica con el
      motor común sin guardar nada · ↻ Actualizar · 🗑 Retirar (el enlace deja de funcionar) · al borrar el set se retira.
   C. Vídeo de la sala (§2.42.14, E6): sin 💬 · espera en bucle, seguida (sin paradas) y sin subtítulos · al empezar vuelve al inicio y para en cada pregunta.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ y /tmp/test40.webm (como 11d)."""
import sys, os, re, json, traceback, importlib.util
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("t14c", os.path.join(HERE, "test-14c-demo.py")); C = importlib.util.module_from_spec(_s); _s.loader.exec_module(C)
T = C.T; URL = T.URL; db = T.db; vis = T.vis
VIDEO = "/tmp/test40.webm"
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra)[:500] if (extra and not cond) else ""))
W12 = [("perro", "el", "koer"), ("gato", "el", "kass"), ("vaca", "la", "lehm"), ("caballo", "el", "hobune"), ("oveja", "la", "lammas"), ("cerdo", "el", "siga"),
       ("pato", "el", "part"), ("gallina", "la", "kana"), ("conejo", "el", "küülik"), ("ratón", "el", "hiir"), ("pez", "el", "kala"), ("pájaro", "el", "lind")]
def extra():
    d = T.old_data(); s = d["vlib"]["s"]; c = d["vlib"]["c"]
    s["v12"] = dict(s["v1"], name="Animales 12", n=12, order=1)
    c["v12"] = {f"c{i}": {"v": {"es": es, "et": et}, "a": {"es": art}, **({"img": "im_" + es} if es in ("perro", "gato", "vaca") else {}), "pos": i} for i, (es, art, et) in enumerate(W12)}
    return {"vlib": d["vlib"]}
def card(p, name): return p.locator("#bList .s14card", has=p.locator(".bname", has_text=re.compile("^" + re.escape(name) + "$"))).first
def find(p, name):
    C.to_sets(p); p.fill("#bSearch", name); p.wait_for_timeout(400); return card(p, name)
def menu_item(p, text): p.locator("#menu [role=menuitem], #menu button[data-i]", has_text=text).first.click(); p.wait_for_timeout(400)
def nsets(p, u): return len(db(p, f"teachers/{u}/sets") or {}), len(db(p, f"teachers/{u}/ex") or {})

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        ctx = b.new_context(viewport={"width": 1366, "height": 900})
        p = ctx.new_page(); p.set_default_timeout(10000)
        p.on("pageerror", lambda e: errs.append(str(e) + " " + str(getattr(e, "stack", ""))[:300]))
        p.on("console", lambda m: errs.append("console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "ERR_" not in m.text else None)
        p.on("dialog", lambda d: d.accept())
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        u = T.inject(p, extra()); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1500)
        C.to_sets(p)
        if vis(p, "#s14Ok"): p.click("#s14Ok"); p.wait_for_timeout(200)
        # ---------- A. plantillas que leen sets ----------
        n0 = nsets(p, u)
        find(p, "Animales").locator("[data-splay]").click(); p.wait_for_selector("#tplRowBox .tplcards"); p.wait_for_timeout(500)
        ks = p.eval_on_selector_all("#tplRowBox [data-tplk]", "bs => bs.map(b => b.dataset.tplk)"); no = p.eval_on_selector_all("#tplRowBox [data-tplno]", "ls => ls.map(l => l.dataset.tplno)")
        notxt = p.evaluate("(document.querySelector('#tplRowBox .tplno')||{}).textContent||''")
        ok("A1 ▶ de un set: Elegir juego con la fila «🧩 Plantillas» (solo las compatibles); las demás plegadas con el motivo",
           "une" in ks and "parejas" in ks and "cuestionario" in ks and "grupos" not in ks and "grupos" in no and "reordenar" in no and "diagrama" not in ks and "2 grupos" in notxt and "Ordena la frase" in notxt, (ks, no, notxt[:200]))
        pal = p.eval_on_selector_all("#tplGPal option", "os => os.map(o => o.value)"); par = p.eval_on_selector_all("#tplGPar option", "os => os.map(o => o.value)")
        ok("A2 «Palabra en / Pareja en» con los idiomas del set (ES, ET) y 🖼", pal == ["es", "et"] and "et" in par and "img" in par, (pal, par))
        p.select_option("#tplGPar", "img"); p.wait_for_timeout(300)
        p.locator("#tplRowBox [data-tplk=une]").click(); p.wait_for_selector("#sEx.on .exune"); p.wait_for_timeout(500)
        rows = p.locator("#sEx .exunr").count(); im = p.locator("#sEx .extiles img.eximg").count()
        ok("A3 se juega en memoria: 🔗 Une con las imágenes del set (pareja 🖼; la pregunta de Elección múltiple, con su enunciado)", rows == 4 and im == 3, (rows, im))
        p.locator("#sEx [data-x]").click(); p.wait_for_timeout(300)
        ok("A4 no se ha creado ni guardado nada (sets y plantillas iguales)", nsets(p, u) == n0, (n0, nsets(p, u)))
        # ACEPTACIÓN: Flashcards de 12 palabras → plantilla de parejas desde ▶, sin copiar nada
        p.goto(URL); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900); T.nav(p, "vlib", "Flashcards"); p.wait_for_timeout(400)
        p.locator("#vlPane [data-k]", has_text="Animales 12").first.click(button="right"); p.wait_for_timeout(300)
        mt = p.inner_text("#menu")
        menu_item(p, "Jugar con una plantilla"); p.wait_for_selector("#tplFcBox .tplcards"); p.wait_for_timeout(400)
        ok("A5 Flashcards: «▶ 🧩 Jugar con una plantilla» en el menú del set → solo la fila de plantillas", "Jugar con una plantilla" in mt and p.locator("#tplFcBox [data-tplk]").count() >= 20 and not p.locator("#modal.on [data-game]").count())
        p.locator("#tplFcBox [data-tplk=une]").click(); p.wait_for_selector("#sEx.on .exune"); p.wait_for_timeout(400)
        L = p.eval_on_selector_all("#sEx .exunr .exuna", "es => es.map(e => e.textContent.trim())"); R = p.eval_on_selector_all("#sEx .extiles .extile", "es => es.map(e => e.textContent.trim())")
        ok("A6 ACEPTACIÓN: 12 palabras de Flashcards → 🔗 Une las parejas con 12 parejas ES ↔ ET, sin copiar nada", len(L) == 12 and "el perro" in L and "koer" in R and "lind" in R and nsets(p, u) == n0, (len(L), L[:3], R[:3], nsets(p, u)))
        p.locator("#sEx [data-x]").click(); p.wait_for_timeout(300)
        p.locator("#vlPane [data-k]", has_text="Animales 12").first.dblclick(); p.wait_for_selector("#vlEdTitle"); p.wait_for_timeout(500)
        p.click("#vlEdTpl"); p.wait_for_selector("#tplFcBox .tplcards"); p.select_option("#tplFcPal", "et"); p.wait_for_timeout(200); p.select_option("#tplFcPar", "es"); p.wait_for_timeout(300)
        p.locator("#tplFcBox [data-tplk=parejas]").click(); p.wait_for_selector("#sEx.on .exmem"); p.wait_for_timeout(300)
        mem = p.eval_on_selector_all("#sEx .exmc .f", "es => es.map(e => e.textContent.trim())")
        ok("A7 desde el editor de Flashcards (▶ 🧩), con la palabra en estonio: 🧠 Parejas (memory) con 10 parejas ET ↔ ES", len(mem) == 20 and (("koer" in mem and "el perro" in mem) or ("kass" in mem and "el gato" in mem) or ("lehm" in mem and "la vaca" in mem)), mem)
        p.locator("#sEx [data-x]").click(); p.wait_for_timeout(300); p.click("#vlEdBack"); p.wait_for_timeout(400)
        # «Palabras de un set» al crear una plantilla
        C.to_sets(p); p.click("#bNew"); p.wait_for_selector("#nsTitle"); p.locator("[data-nsf=tpl]").click(); p.wait_for_timeout(300)
        p.locator("[data-nstpl=une]").click(); p.wait_for_selector("#tplFrom"); p.select_option("#tplFrom", "f:v12"); p.wait_for_timeout(500)
        p.select_option("#tplFrPar", "et"); p.wait_for_timeout(200); p.click("#tplFromGo"); p.wait_for_timeout(300)
        lines = p.input_value("#nsWords").split("\n")
        ok("A8 Crear set → 🧩 Une: «Palabras de un set» copia las 12 (palabra ; pareja) con «Palabra en / Pareja en»", len(lines) == 12 and lines[0] == "el perro ; koer" and "12" in p.inner_text("#tplFromMsg"), (lines[:2], p.inner_text("#tplFromMsg")))
        p.fill("#nsTitle", "Une 12"); p.click("#nsGo"); p.wait_for_timeout(1500)
        tid, _ = C.set_by(p, u, "Une 12"); ex = (db(p, f"teachers/{u}/setx/{tid}") or {}) if tid else {}          # las plantillas, en sets/setx (adaptador de la 14.0)
        its = ex.get("items") or []
        ok("A9 la plantilla creada lleva las 12 parejas y las imágenes de las palabras que las tienen", len(its) == 12 and its[0].get("a") == "el perro" and its[0].get("b") == "koer" and its[0].get("img") == "im_perro" and sum(1 for i in its if i.get("img")) == 3, (len(its), its[:2], ex.get("name")))
        # ---------- B. 👤 Individual de un set manual ----------
        if vis(p, "#modal.on"): p.keyboard.press("Escape")
        p.goto(URL); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        sid, _ = C.set_by(p, u, "Capitales")
        find(p, "Capitales").locator("[data-smore]").click(); p.wait_for_timeout(300)
        menu_item(p, "Solo"); p.wait_for_selector("#soLink", timeout=15000); p.click("#soLink"); p.wait_for_selector("#indGo")      # v0.45-b2: el enlace de práctica, dentro de ▶ Solo
        ok("B1 ⋯ del set manual: ▶ Solo → 🔗 el enlace de práctica explica que no se guardan resultados", "No se guardan resultados" in p.inner_text("#modal.on"))
        p.click("#indGo"); p.wait_for_selector("#indCode", timeout=8000); p.wait_for_timeout(300)
        code = p.inner_text("#indCode").strip(); pub = db(p, f"pub/fc/{code}") or {}; hd = db(p, f"teachers/{u}/sets/{sid}") or {}
        ok("B2 copia publicada (pub/fc, kind «set») con las 3 preguntas; la cabecera del set guarda el código; enlace + QR", pub.get("kind") == "set" and pub.get("owner") == u and len(pub.get("qs") or []) == 3 and (hd.get("ind") or {}).get("code") == code
           and p.locator("#modal.on svg").count() == 1 and ("?fc=" + code) in p.input_value("#indUrl"), (pub.get("kind"), len(pub.get("qs") or []), hd.get("ind")))
        p.keyboard.press("Escape"); p.wait_for_timeout(300); p.click("#soX"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(400)
        snap = json.dumps({k: v for k, v in p.evaluate(T.DB).items() if k != "pub"}, sort_keys=True)
        m = ctx.new_page(); m.set_viewport_size({"width": 390, "height": 800}); m.on("pageerror", lambda e: errs.append("móvil " + str(e)))
        m.goto(URL + "?fc=" + code); m.wait_for_selector("#indStartGo", timeout=10000)
        ok("B3 ACEPTACIÓN: el enlace abre la práctica en el móvil (390 px): título, «Práctica libre: no se guarda nada», nº de preguntas", "Capitales" in m.inner_text("#hwBody") and "no se guarda nada" in m.inner_text("#hwBody") and "3 preguntas" in m.inner_text("#hwBody"))
        m.click("#indStartGo"); m.wait_for_timeout(500)
        got = []
        for i in range(3):
            m.wait_for_function("(()=>{const h=HW._ip(); return h && h.q && !h.busy})()", timeout=8000)
            q = m.evaluate("JSON.parse(JSON.stringify(HW._ip().q))"); opts = q["I"]["opts"]; good = [k for k, o in enumerate(opts) if o.get("ok")]
            right = i != 1; k = good[0] if right else next(k for k in range(len(opts)) if k not in good)
            m.locator(f"#hwBox [data-vqo='{k}']").first.click(); m.wait_for_timeout(500); got.append(right)
            if vis(m, "#indNx"): m.click("#indNx")
            m.wait_for_timeout(900)
        m.wait_for_selector("#indRound", timeout=8000)
        movil44.aciertos(m); x = m.locator(".sqdat").inner_text().split()      # v0.46-b3: primero «Ronda terminada» y luego los aciertos
        ok("B4 se practica con el motor común: 2 bien y 1 mal → fin de ronda con 2 aciertos y 1 fallo, y ↻ Otra vez", x[:1] == ["2"] and "1" in x[2:3] and vis(m, "#indR1"), m.inner_text("#hwBody")[:200])
        after = json.dumps({k: v for k, v in m.evaluate(T.DB).items() if k != "pub"}, sort_keys=True)
        ok("B5 práctica libre: no se ha guardado nada en la base (fuera de pub, igual byte a byte)", after == snap)
        ok("B6 sin desbordamiento en el móvil", m.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2"))
        p.bring_to_front()
        find(p, "Capitales").locator("[data-sedit]").click(); p.wait_for_selector("#pSetEd"); p.wait_for_timeout(500)
        p.locator("#seList [data-qopen]").first.click(); p.wait_for_selector("#seWin.on"); p.fill("#swTexto", "¿Capital de España? (editada)"); C.save(p); p.wait_for_timeout(400)
        find(p, "Capitales").locator("[data-smore]").click(); p.wait_for_timeout(300); menu_item(p, "Solo"); p.wait_for_selector("#soLink", timeout=15000); p.click("#soLink"); p.wait_for_selector("#indUpd")
        ok("B7 el set ha cambiado después de publicar: lo avisa", "Actualizar" in p.inner_text("#modal.on") and "ha cambiado" in p.inner_text("#modal.on"))
        p.click("#indUpd"); p.wait_for_timeout(1500)
        pub = db(p, f"pub/fc/{code}") or {}
        ok("B8 ↻ Actualizar: el mismo código con la pregunta editada", any("editada" in json.dumps(q, ensure_ascii=False) for q in pub.get("qs") or []), [q.get("I", {}).get("texto") for q in pub.get("qs") or []])
        p.click("#indDel"); p.wait_for_selector("#mOk"); p.click("#mOk"); p.wait_for_timeout(1000)
        ok("B9 🗑 Retirar: se borra la copia y la marca del set", db(p, f"pub/fc/{code}") is None and not (db(p, f"teachers/{u}/sets/{sid}") or {}).get("ind") and vis(p, "#indGo"))
        m.goto(URL + "?fc=" + code); m.wait_for_timeout(2500)
        ok("B10 el enlace retirado ya no funciona en el móvil", not vis(m, "#indStartGo") and vis(m, "#sFc.on"), m.inner_text("body")[:150])
        p.click("#indGo"); p.wait_for_selector("#indCode", timeout=8000); code2 = p.inner_text("#indCode").strip(); p.keyboard.press("Escape"); p.wait_for_timeout(300); p.click("#soX"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(400)
        find(p, "Capitales").locator("[data-sdel]").click(); p.wait_for_selector("#mOk"); p.click("#mOk"); p.wait_for_timeout(1200)
        ok("B11 al borrar el set (papelera) su enlace 👤 se retira", db(p, f"pub/fc/{code2}") is None)
        m.close()
        # ---------- C. vídeo de la sala ----------
        T.nav(p, "vid", "Vídeos"); p.wait_for_timeout(400)
        p.click("#vdNew"); p.wait_for_selector("#vnN"); p.set_input_files("#vnFile", VIDEO); p.wait_for_timeout(200); p.fill("#vnN", "Sala 3A"); p.click("#vnOk"); p.wait_for_selector("#vdPl video", timeout=8000); p.wait_for_timeout(800)
        vp = next((k for k, v in (db(p, f"teachers/{u}/videos/v") or {}).items() if v.get("name") == "Sala 3A"), None)
        p.click("#vdBack"); p.wait_for_timeout(500)
        p.evaluate("""([u, vp]) => { const d = JSON.parse(localStorage.getItem('vdmDemoDB')); const v = d.teachers[u].videos.v[vp];
          v.trim = { a: 2, b: 20, skip: [] }; v.stops = [{ id: 's1', t: 10, note: '', qs: [{ id: 'q1', k: 'pick', t: '¿Qué color?', o: ['rojo', 'azul'], a: 0 }] }];
          localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }""", [u, vp])
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900); T.nav(p, "vid", "Vídeos"); p.wait_for_timeout(500)
        p.locator(f"[data-vlive='{vp}']").click(); p.wait_for_selector("#vhGo", timeout=5000); p.click("#vhGo"); p.wait_for_selector("#vhStart", timeout=8000); p.wait_for_timeout(800)
        ok("C1 sala del vídeo en directo: sin 💬 y con el aviso «el vídeo se repite sin subtítulos»", not p.locator("#vhCc").count() and "se repite sin subtítulos" in p.inner_text("#vhSide"))
        t0 = p.evaluate("VID._H.pl.time()"); p.wait_for_timeout(1500); t1 = p.evaluate("VID._H.pl.time()")
        ok("C2 sala de espera: el vídeo va solo (en bucle) mientras entran", t1 > t0 + 0.8 and p.evaluate("VID._H.loop === true"), (t0, t1))
        p.evaluate("VID._H.pl.seek(9)"); p.wait_for_timeout(2200)
        ok("C3 en la espera no para en las preguntas (pasa la parada de 0:10) y sigue en «wait»", p.evaluate("VID._H.pl.time()") > 10.5 and not p.evaluate("VID._H.pl.paused()") and p.evaluate("VID._H.ph ? VID._H.ph.p : (VID._H.room.game.ph||{}).p") == "wait")
        p.evaluate("VID._H.pl.seek(19.2)"); p.wait_for_timeout(2500); tl = p.evaluate("VID._H.pl.time()")
        ok("C4 al llegar al final vuelve a empezar (desde el inicio recortado) y sigue sonando", 2 <= tl < 6 and not p.evaluate("VID._H.pl.paused()"), tl)
        p.click("#vhStart"); p.wait_for_timeout(900)
        ph = p.evaluate("JSON.parse(JSON.stringify(VID._H.ph || {}))")
        ok("C5 ▶ Empezar: se acaba el bucle y el vídeo arranca desde el inicio", p.evaluate("!VID._H.loop") and ph.get("p") == "video" and p.evaluate("VID._H.pl.time()") < 4.5, (ph, p.evaluate("VID._H.pl.time()")))
        p.evaluate("VID._H.pl.seek(9)"); p.wait_for_timeout(2500)
        ok("C6 la actividad para en cada pregunta (parada de 0:10 → pregunta abierta, vídeo en pausa)", p.evaluate("(VID._H.ph||{}).p") == "q" and p.evaluate("VID._H.pl.paused()") and abs(p.evaluate("VID._H.pl.time()") - 10) < 0.6, (p.evaluate("JSON.parse(JSON.stringify(VID._H.ph))"), p.evaluate("VID._H.pl.time()")))
        ok("C7 en la actividad tampoco hay 💬 (subtítulos siempre apagados)", not p.locator("#vhCc").count())
        ok("C8 sin errores de página", not errs, errs[:5])
        b.close()

if __name__ == "__main__":
    try: run()
    except Exception: traceback.print_exc(); res.append(("excepción", False))
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); print("ERRORES:", errs[:8])
    sys.exit(0 if n == len(res) and res else 1)
