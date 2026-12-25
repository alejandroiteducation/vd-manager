"""14D · bloque 3A-0 · Preguntas con imagen, idiomas y tiempo (modo demo).   python3 test-14d3a0-demo.py
   A. ⌨ Escribe («Typing Answer» de Blooket): barra sin 🔀 · enunciado vacío con imagen · respuestas válidas, cada una con «= Es exactamente / ↔ Contiene»
      · la vista previa corrige con la clave (exacta, contiene, otra ✘) · se guarda (correcta / contiene) · ⌨ junto a 🔘 Elegir en el desplegable.
   B. Imagen elegida a mano: 🔘 Elegir (🖼 en cada respuesta; respuesta solo imagen → su nombre) · 🕵 Intrusa · 🔗 Relaciona en los dos lados
      (5 imágenes ↔ 5 palabras) · 🗂 Clasifica con el elemento solo imagen · la vista previa las enseña y corrige.
   C. Idiomas y tiempo: idioma del set en ✏ Info · «Importar de 🃏 Flashcards» con «Palabra en / Pareja en» (solo los idiomas del set; 🖼) → Relaciona
      🖼 ↔ palabra EN ESTONIO; 🎲 en estonio → ⌨ Respuesta con teclado estonio · Crear set desde Flashcards (Traduce, palabra en estonio) · ⏱ casilla libre: 7 s y 4 s.
   D. ACEPTACIÓN: las preguntas nuevas se juegan en Classic (dos móviles: una bien y otra mal; cada una con su tiempo, 7 s y 4 s), en Tenis (la partida
      las lleva con sus imágenes copiadas a la sala) y como deberes (respuesta por valor, el profesor corrige con la clave y cuadra).
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, os, traceback, importlib.util
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("t14c", os.path.join(HERE, "test-14c-demo.py")); C = importlib.util.module_from_spec(_s); _s.loader.exec_module(C)
T = C.T; URL = T.URL; db = T.db; vis = T.vis
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra)[:500] if (extra and not cond) else ""))
add, prev_on, verdict, again, save, nrows, qs_of, set_by, to_sets = C.add, C.prev_on, C.verdict, C.again, C.save, C.nrows, C.qs_of, C.set_by, C.to_sets
EXTRA_IMGS = {k: T.old_data()["images"]["im_perro"] | {"name": k[3:], "key": k[3:]} for k in ["im_cerdo", "im_oveja", "im_pato"]}
def pick(p, loc, name):
    loc.click(); p.wait_for_selector("#kQ"); p.fill("#kQ", name); p.wait_for_timeout(250); p.locator("#kAll [data-id]").first.click(); p.wait_for_timeout(350)

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 1366, "height": 900})
        p = ctx.new_page(); p.set_default_timeout(10000)
        p.on("pageerror", lambda e: errs.append(str(e) + " " + str(getattr(e, "stack", ""))[:300]))
        p.on("console", lambda m: errs.append("console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "ERR_" not in m.text else None)
        p.on("dialog", lambda d: d.accept())
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        d0 = T.old_data(); imgs = dict(d0["images"], **EXTRA_IMGS); data = dict(d0["imgdata"], **{k: T.PNG for k in EXTRA_IMGS})
        u = T.inject(p, {"images": imgs, "imgdata": data}); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1500)
        to_sets(p)
        if vis(p, "#s14Ok"): p.click("#s14Ok"); p.wait_for_timeout(200)
        p.click("#bNew"); p.wait_for_selector("#nsTitle"); p.fill("#nsTitle", "Prueba 3A-0"); p.click("#nsGo"); p.wait_for_timeout(1200)
        sid, _ = set_by(p, u, "Prueba 3A-0")
        # ---------- A. ⌨ Escribe ----------
        p.locator("#pSetEd .seadd").first.click(); p.wait_for_selector("#seWin.on")
        opts = p.eval_on_selector_all("#swTipo option", "os => os.map(o => o.value)")
        names = p.eval_on_selector_all("#swTipo option", "os => os.map(o => o.textContent)")
        ok("A0 nombres: «🔘 Elección múltiple», «⌨ Respuesta» y (b5) «🔘🔊 Escucha y elige»", "🔘 Elección múltiple" in names and "⌨ Respuesta" in names and "🔘🔊 Escucha y elige" in names, names)
        ok("A1 ⌨ Respuesta en el desplegable: b5, la primera del grupo ⌨ Escribir (justo después de 👆 Elegir)", opts.index("escribe") == opts.index("vf") + 1 and opts.index("vf") == opts.index("elegir") + 1, opts)
        p.select_option("#swTipo", "escribe"); p.wait_for_timeout(250)
        ok("A2 ventana de ⌨ Escribe: sin 🔀 barajar · enunciado opcional · «Respuestas válidas» con «= Es exactamente» y ＋ Añadir otra",
           not vis(p, "#swShuf") and vis(p, "#swTexto") and p.locator("[data-escr]").count() == 1 and "Es exactamente" in p.inner_text("[data-w=ecmp]") and vis(p, "[data-w=addesc]"))
        pick(p, p.locator("#seWin [data-w=img]"), "perro")
        p.fill("[data-esc='0']", "el perro"); p.locator("[data-w=addesc]").click(); p.wait_for_timeout(200)
        p.fill("[data-esc='1']", "perro"); p.locator("[data-escr='1'] [data-w=ecmp]").click(); p.wait_for_timeout(200)
        a3 = p.inner_text("[data-escr='1'] [data-w=ecmp]"); p.locator("[data-w=addesc]").click(); p.wait_for_timeout(200)
        ok("A3 cada respuesta con su modo: pulsar cambia a «↔ Contiene»; lo escrito se conserva al añadir otra", "Contiene" in a3 and p.input_value("[data-esc='0']") == "el perro" and p.input_value("[data-esc='1']") == "perro", a3)
        prev_on(p); os.environ.get("SHOT") and p.screenshot(path="/tmp/shot-esc.png")
        pt = p.inner_text("#swPrev .vqbox"); img = p.locator("#swPrev img[data-img=im_perro]").count()
        p.fill("#swPrev [data-vqin2]", "El perro."); p.locator("#swPrev [data-vqok]").click(); p.wait_for_timeout(300); v1 = verdict(p)
        again(p); p.fill("#swPrev [data-vqin2]", "es un perro"); p.locator("#swPrev [data-vqok]").click(); p.wait_for_timeout(300); v2 = verdict(p)
        again(p); p.fill("#swPrev [data-vqin2]", "un gato"); p.locator("#swPrev [data-vqok]").click(); p.wait_for_timeout(300); v3 = verdict(p)
        ok("A4 vista previa con enunciado vacío: solo la imagen y la casilla (sin texto de la app) · «El perro.» ✔ (exacta) · «es un perro» ✔ (contiene) · «un gato» ✘",
           img == 1 and v1 == "ok" and v2 == "ok" and v3 == "bad" and "Escribe" not in pt.split("\n")[0], (img, v1, v2, v3, pt[:80]))
        sv = save(p); L = qs_of(p, u, sid); q = L[-1][1] if L else {}
        ok("A5 se guarda: tipo escribe, sin enunciado, imagen, correcta = [el perro], contiene = [perro] (la fila vacía no cuenta)",
           sv and q.get("tipo") == "escribe" and not q.get("texto") and (q.get("media") or {}).get("img") == "im_perro" and q.get("correcta") == ["el perro"] and q.get("contiene") == ["perro"], q)
        ok("A6 la lista del editor lo resume («= el perro · ↔ perro»)", "= el perro" in p.inner_text("#seList") and "↔ perro" in p.inner_text("#seList"))
        p.locator("#seList [data-qopen]").last.click(); p.wait_for_selector("#seWin.on")
        ok("A7 al reabrirla trae las dos respuestas con su modo", p.input_value("[data-esc='0']") == "el perro" and "Contiene" in p.inner_text("[data-escr='1'] [data-w=ecmp]"))
        p.select_option("#swTipo", "dictado"); p.wait_for_timeout(250); a8 = p.input_value("#swTexto")
        p.locator("[data-w=cancel]").click(); p.wait_for_timeout(200); vis(p, "#modal.on") and p.click("#mOk"); p.wait_for_timeout(200)
        ok("A8 cambiar ⌨ Escribe → ✍ Dictado: la respuesta pasa a ser el texto", a8 == "el perro", a8)
        # ---------- B. imágenes a mano ----------
        add(p, "elegir"); p.fill("#swTexto", "¿Cuál es la vaca?")
        for i, v in enumerate(["la vaca", "el perro", "", ""]): v and p.fill(f"[data-opt='{i}']", v)
        pick(p, p.locator("[data-blk='0'] [data-w=oimg]"), "vaca"); pick(p, p.locator("[data-blk='2'] [data-w=oimg]"), "cerdo")
        b1 = p.locator("[data-blk='0'] .swoimg img[data-img=im_vaca]").count() == 1 and p.input_value("[data-opt='0']") == "la vaca"
        prev_on(p); os.environ.get("SHOT") and p.screenshot(path="/tmp/shot-el.png")
        pi = p.locator("#swPrev [data-vqo] img.vqoimg").count(); no = p.locator("#swPrev [data-vqo]").count(); ptx = p.inner_text("#swPrev .vqopts")
        p.locator("#swPrev [data-vqo]", has=p.locator("img[data-img=im_vaca]")).first.click(); p.wait_for_timeout(300); v1 = verdict(p)
        # b6 (§2.50 G4): la respuesta con imagen se ve SOLO con la imagen (la palabra, al corregir); la que no tiene imagen, con su texto
        ok("B1 🔘 Elegir: 🖼 en cada respuesta; la respuesta solo imagen toma su nombre («cerdo»); la vista previa enseña las imágenes sin su palabra (b6) y corrige", b1 and pi == 2 and no == 3 and "el perro" in ptx and v1 == "ok", (b1, pi, no, ptx, v1))
        sv = save(p); q = qs_of(p, u, sid)[-1][1]
        ok("B2 se guarda alineado: correcta [la vaca] con imgc [im_vaca]; incorrectas [el perro, cerdo] con imgi [—, im_cerdo]",
           sv and q.get("correcta") == ["la vaca"] and q.get("imgc") == ["im_vaca"] and q.get("incorrectas") == ["el perro", "cerdo"] and q.get("imgi") == ["", "im_cerdo"], q)
        add(p, "intrusa"); p.fill("#swIntr", "")
        pick(p, p.locator("#swIntr").locator("xpath=..").locator("[data-w=oimg]"), "pato")
        for i, n in enumerate(["perro", "vaca", "cerdo"]): pick(p, p.locator(f"[data-oth='{i}']").locator("xpath=..").locator("[data-w=oimg]"), n)
        prev_on(p); ni = p.locator("#swPrev [data-vqo] img.vqoimg").count(); p.locator("#swPrev [data-vqo]", has=p.locator("img[data-img=im_pato]")).first.click(); p.wait_for_timeout(300); vi = verdict(p)
        sv = save(p); q = qs_of(p, u, sid)[-1][1]
        ok("B3 🕵 Intrusa con 4 imágenes (sin texto): nombres automáticos, la vista previa enseña las 4 y corrige · se guarda", ni == 4 and vi == "ok" and sv and q.get("correcta") == ["pato"] and q.get("imgc") == ["im_pato"] and len(q.get("imgi") or []) == 3, (ni, vi, q))
        add(p, "relaciona")
        for _ in range(2): p.locator("[data-w=addpair]").click(); p.wait_for_timeout(150)
        ANI = [("perro", "koer"), ("vaca", "lehm"), ("cerdo", "siga"), ("oveja", "lammas"), ("pato", "part")]
        for i, (a, bb) in enumerate(ANI):
            pick(p, p.locator(".swpair").nth(i).locator("[data-side=a]"), a); p.fill(f"[data-pb='{i}']", bb)
        pick(p, p.locator(".swpair").nth(4).locator("[data-side=b]"), "pato")
        prev_on(p); os.environ.get("SHOT") and p.screenshot(path="/tmp/shot-rel.png")
        nl = p.locator("#swPrev .mtl img").count(); nr = p.locator("#swPrev .mtr img").count()
        for i in range(5): p.locator(f"#swPrev [data-vql='{i}']").click(); p.locator(f"#swPrev [data-vqr='{i}']").click(); p.wait_for_timeout(120)
        p.wait_for_timeout(300); vr = verdict(p)
        sv = save(p); q = qs_of(p, u, sid)[-1][1]; P = q.get("pares") or []
        ok("B4 🔗 Relaciona 5 imágenes ↔ 5 palabras elegidas a mano (y una imagen también a la derecha): la vista previa las enseña y corrige",
           nl == 5 and nr == 1 and vr == "ok" and sv and len(P) == 5 and [x.get("ia") for x in P] == ["im_" + a for a, _ in ANI] and P[4].get("ib") == "im_pato" and P[0].get("a") == "perro" and P[0].get("b") == "koer", (nl, nr, vr, P))
        add(p, "clasifica"); p.fill("#swTexto", ""); pick(p, p.locator("#seWin [data-w=img]"), "oveja")
        p.fill("#swNewG", "ANIMALES"); p.locator("[data-w=addgrp]").click(); p.wait_for_timeout(200)
        prev_on(p); ci = p.locator("#swPrev img[data-img=im_oveja]").count(); p.locator("#swPrev [data-vqgr]", has_text="ANIMALES").first.click(); p.wait_for_timeout(300); vc = verdict(p)
        sv = save(p); q = qs_of(p, u, sid)[-1][1]
        ok("B5 🗂 Clasifica con el elemento solo imagen (sin texto): vista previa y se guarda", ci == 1 and vc == "ok" and sv and not q.get("texto") and (q.get("media") or {}).get("img") == "im_oveja" and q.get("grupo") == "ANIMALES", (ci, vc, q))
        valid = p.evaluate("(qs) => qs.map(q => QM.validar(q))", [q for _, q in qs_of(p, u, sid)])
        ok("B6 todas las preguntas guardadas validan en el modelo", all(len(v) == 0 for v in valid), valid)
        b.close()

LOOMAD = {"s": {"v2": {"name": "Loomad", "folder": "", "cols": [{"id": "img", "type": "img", "label": "Pilt"}, {"id": "et", "type": "text", "lang": "et", "label": "Eesti"}], "n": 4, "order": 1, "createdAt": 1, "updatedAt": 1}},
          "c": {"v2": {f"k{i}": {"v": {"et": et}, "img": im, "pos": i} for i, (et, im) in enumerate([("koer", "im_perro"), ("lehm", "im_vaca"), ("siga", "im_cerdo"), ("part", "im_pato")])}}}

def run_c():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); ctx = b.new_context(viewport={"width": 1366, "height": 900})
        p = ctx.new_page(); p.set_default_timeout(10000)
        p.on("pageerror", lambda e: errs.append("C " + str(e))); p.on("dialog", lambda d: d.accept()); p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        d0 = T.old_data(); vl = d0["vlib"]; vl["s"].update(LOOMAD["s"]); vl["c"].update(LOOMAD["c"])
        u = T.inject(p, {"images": dict(d0["images"], **EXTRA_IMGS), "imgdata": dict(d0["imgdata"], **{k: T.PNG for k in EXTRA_IMGS}), "vlib": vl}); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1500)
        to_sets(p); vis(p, "#s14Ok") and p.click("#s14Ok")
        p.click("#bNew"); p.wait_for_selector("#nsTitle"); p.fill("#nsTitle", "Muusika"); p.click("#nsGo"); p.wait_for_timeout(1200)
        sid, _ = set_by(p, u, "Muusika")
        p.locator("#seSide .sebtns [data-se=info]").click(); p.wait_for_selector("#siIdi"); p.select_option("#siIdi", "et"); p.fill("#siTm", "4"); p.click("#siOk"); p.wait_for_timeout(700)
        h = T.db(p, f"teachers/{u}/sets/{sid}") or {}
        ok("C1 ✏ Info: idioma del set = estonio y tiempo libre del set (4 s)", h.get("idioma") == "et" and h.get("tiempo") == 4, h)
        p.locator("#seSide [data-se=impfc]").click(); p.wait_for_selector("#ifT"); p.locator("[data-vp=v2]").check(); p.wait_for_timeout(250)
        pal = p.eval_on_selector_all("#fcPal option", "os => os.map(o => o.value)"); par = p.eval_on_selector_all("#fcPar option", "os => os.map(o => o.value)")
        ok("C2 «Palabra en / Pareja en»: solo los idiomas del set de Flashcards (estonio) y 🖼", pal == ["et"] and "img" in par and "es" not in par, (pal, par))
        p.select_option("#fcPar", "img"); p.select_option("#ifT", "relaciona"); p.click("#ifOk"); p.wait_for_timeout(900)
        L = qs_of(p, u, sid); q = L[-1][1] if L else {}; P = q.get("pares") or []
        ok("C3 Relaciona 🖼 ↔ palabra EN ESTONIO desde Flashcards: una pregunta con las 4 parejas (sin idioma propio: es el del set)",
           q.get("tipo") == "relaciona" and [x.get("b") for x in P] == ["koer", "lehm", "siga", "part"] and all(x.get("ia") for x in P) and not q.get("idioma"), q)
        p.locator("#seSide [data-se=impfc]").click(); p.wait_for_selector("#ifT"); p.locator("[data-vp=v2]").check(); p.wait_for_timeout(250)
        p.select_option("#fcPar", "img"); p.select_option("#ifT", "auto"); p.click("#ifOk"); p.wait_for_timeout(900)
        L = qs_of(p, u, sid); news = [q for _, q in L if q.get("tipo") == "escribe"]
        ok("C4 🎲 en estonio → ⌨ Respuesta (imagen → escribe la palabra en estonio), con aviso", len(news) == 4 and news[0].get("correcta") == ["koer"] and (news[0].get("media") or {}).get("img") == "im_perro"
           and "español" in p.inner_text("#toasts"), news[:1])
        p.locator(f"#seList [data-qid='{[k for k, q in L if q.get('tipo') == 'escribe'][0]}'] [data-qopen]").click(); p.wait_for_selector("#seWin.on"); prev_on(p)
        kb = p.eval_on_selector_all("#swPrev [data-vqk]", "bs => bs.map(b => b.dataset.vqk)"); idi = p.evaluate("SE._st().W.I.idioma")
        if not vis(p, "#swIdi"): p.locator("[data-w=reglas]").click(); p.wait_for_timeout(200)
        ok("C5 la pregunta se juega en estonio: teclado õ ä ö ü y voz en estonio (idioma del set); ⚙ Reglas enseña «Estonio»", "õ" in kb and "ñ" not in kb and idi == "et" and p.input_value("#swIdi") == "et", (kb, idi))
        p.fill("#swTime", "7"); sv = save(p)
        p.locator("#seList [data-qopen]").nth(2).click(); p.wait_for_selector("#seWin.on"); p.wait_for_timeout(120)      # v0.42-b1.2: a los 30 ms la ventana pone el cursor en el primer campo; si la prueba escribía justo entonces, el 4 caía en otro (1 de cada ~15 veces)
        ph = p.get_attribute("#swTime", "placeholder"); p.fill("#swTime", "4"); sv2 = save(p)
        T2 = [q.get("tiempo") for _, q in qs_of(p, u, sid)]
        ok("C6 ⏱ casilla libre: 7 s y 4 s se guardan tal cual; vacía = el del set (se ve en gris: 4)", sv and sv2 and T2[1] == 7 and T2[2] == 4 and ph == "4" and "7 s" in p.inner_text("#seList"), (T2, ph))
        p.locator("#seSide [data-se=timeall]").click(); p.wait_for_selector("#taT"); p.fill("#taT", "13"); p.click("#taOk"); p.wait_for_timeout(700)
        ok("C7 ⏱ Tiempo para todas con un número libre (13 s)", (T.db(p, f"teachers/{u}/sets/{sid}") or {}).get("tiempo") == 13 and all(q.get("tiempo") is None for _, q in qs_of(p, u, sid)))
        to_sets(p); p.click("#bNew"); p.wait_for_selector("#nsTitle"); p.locator("[data-nsf=flash]").click(); p.wait_for_timeout(250)
        p.locator("[data-vp=v1]").check(); p.wait_for_timeout(250); p.select_option("#nsTipo", "traduce"); p.select_option("#fcPal", "et"); p.wait_for_timeout(150); p.select_option("#fcPar", "es")
        p.fill("#nsTitle", "Granja ET-ES"); p.click("#nsGo"); p.wait_for_timeout(1500)
        sid2, h2 = set_by(p, u, "Granja ET-ES"); L2 = [q for _, q in qs_of(p, u, sid2)] if sid2 else []
        ok("C8 Crear set desde Flashcards con idiomas: Traduce del estonio al español (palabra en estonio: koer → perro); el set toma el estonio", len(L2) == 3 and L2[0].get("texto") == "koer" and L2[0].get("correcta") == ["perro"] and L2[0].get("idioma_o") == "et" and L2[0].get("idioma") == "es" and h2.get("idioma") == "et", L2[:1])
        b.close()

def run_d():
    import types                                                     # las piezas de test-14d1-demo.py (sin ejecutar su prueba: se corta antes de «try: run()»)
    src = open(os.path.join(HERE, "test-14d1-demo.py"), encoding="utf-8").read().split("\ntry: run()")[0]
    D = types.ModuleType("t14d1"); D.__file__ = os.path.join(HERE, "test-14d1-demo.py"); exec(compile(src, D.__file__, "exec"), D.__dict__)
    D.errs = errs
    QN = {"w1": {"tipo": "escribe", "media": {"img": "im_perro"}, "correcta": ["el perro"], "contiene": ["perro"], "pos": 0, "tiempo": 7},
          "w2": {"tipo": "elegir", "texto": "¿Cuál es la vaca?", "correcta": ["la vaca"], "imgc": ["im_vaca"], "incorrectas": ["el gato", "perro"], "imgi": ["im_gato", "im_perro"], "pos": 1, "tiempo": 4},
          "w3": {"tipo": "intrusa", "correcta": ["vaca"], "imgc": ["im_vaca"], "incorrectas": ["koer", "kass", "kana"], "imgi": ["im_perro", "im_gato", ""], "pos": 2},
          "w4": {"tipo": "relaciona", "pares": [{"a": "perro", "ia": "im_perro", "b": "koer"}, {"a": "gato", "ia": "im_gato", "b": "kass"}, {"a": "vaca", "b": "lehm", "ib": "im_vaca"}], "pos": 3},
          "w5": {"tipo": "clasifica", "media": {"img": "im_gato"}, "grupo": "ANIMALES", "pos": 4},
          "w6": {"tipo": "escribe", "texto": "Mis see on?", "media": {"img": "im_vaca"}, "correcta": ["lehm"], "idioma": "et", "pos": 5}}
    def answer(s, q, right, box="#qBox"):
        if q["t"] == "vq" and q["I"]["tipo"] == "escribe":
            I = q["I"]; s.locator(box + " [data-vqin2]").fill(([*I.get("clave", []), *I.get("contiene", [])][0]) if right else "zzz"); s.locator(box + " [data-vqok]").click()
        else: D.answer(s, q, right, box)
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); ctx = b.new_context()
        p = D.page(ctx, "P"); p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on")
        u = D.seed(p); prof = p.evaluate("sessionStorage.getItem('vdmDemoUser')")
        d = p.evaluate(T.DB); Tt = d["teachers"][u]
        Tt["sets"] = {"s3": {"motor": "q", "creacion": "manual", "titulo": "Imágenes", "tipo": "escribe", "tiempo": 20, "grupos": ["ANIMALES", "COSAS"], "n": 1, "nx": 5, "createdAt": 1, "updatedAt": 1}}
        Tt["setq"] = {"s3": QN}; p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d); D.to_sets(p)
        p.locator("[data-splay]").first.click(); p.wait_for_timeout(800)
        cards = {c.get_attribute("data-game"): c.inner_text() for c in p.locator(".gcard[data-game]").all()}
        ok("D1 Elegir juego: Classic, Tenis y Flota usan las 6 preguntas nuevas (⌨ Respuesta también en duelos)", "Usa las 6 preguntas" in cards.get("classic", "") and "Usa las 6 preguntas" in cards.get("tenis", ""), {k: v[-60:] for k, v in cards.items()})
        p.locator(".gcard[data-game=classic]").click(); p.wait_for_timeout(500)
        p.locator("#suAll").check(); p.click("[data-ord=set]"); p.locator("#suSpeed").uncheck(); p.locator("#suCombo").uncheck(); p.locator("#suGo").click(); p.wait_for_timeout(1800)
        pin = D.room(p); g = D.gdb(p, f"rooms/{pin}/game"); qs = g["qs"]; gimg = set((D.gdb(p, f"rooms/{pin}/gimg") or {}).keys())
        ok("D2 la partida lleva las 6 en orden, con su tiempo (7 s, 4 s, el del set) y las imágenes de respuestas y parejas copiadas a la sala",
           [q["qid"] for q in qs] == list(QN) and qs[0].get("tm") == 7 and qs[1].get("tm") == 4 and qs[2].get("tm") == 20 and {"im_perro", "im_gato", "im_vaca"} <= gimg and qs[5]["I"].get("idioma") == "et", ([q.get("tm") for q in qs], gimg))
        ana = D.join(ctx, pin, "Ana", "Ana"); bea = D.join(ctx, pin, "Bea", "Bea"); ua, ub = D.uidOf(ana), D.uidOf(bea)
        p.wait_for_timeout(500); p.click("#hStart"); ana.wait_for_timeout(4200)
        bad_tm = []; ans_err = []; imgs_seen = 0
        for k, q in enumerate(qs):
            cur = D.gdb(p, f"rooms/{pin}/game/cur") or {}
            if (cur.get("closeAt") or 0) - (cur.get("openAt") or 0) != q["tm"] * 1000: bad_tm.append((q["qid"], cur))
            try:
                ana.wait_for_selector("#qBox .vqbox", timeout=6000); bea.wait_for_selector("#qBox .vqbox", timeout=6000)
                imgs_seen += ana.locator("#qBox img[data-img]").count() > 0
                answer(ana, q, True); answer(bea, q, False)
            except Exception as e: ans_err.append((q["qid"], str(e)[:160]))
            for _ in range(30):
                if (D.gdb(p, f"rooms/{pin}/game/cur") or {}).get("st") == "closed": break
                p.wait_for_timeout(200)
            ana.wait_for_timeout(700)
            if k < len(qs) - 1: p.locator("#dBtns button", has_text="Siguiente").click(); ana.wait_for_timeout(700)
        sa = D.gdb(p, f"rooms/{pin}/sc/{ua}") or {}; sb = D.gdb(p, f"rooms/{pin}/sc/{ub}") or {}
        ok("D3 ACEPTACIÓN Classic: cada pregunta abre con su tiempo; Ana (bien) 6 aciertos, Bea (mal) 6 fallos; el móvil ve las imágenes",
           not bad_tm and not ans_err and sa.get("cor") == 6 and sb.get("wr") == 6 and imgs_seen == 6, (bad_tm[:2], ans_err[:2], sa, sb, imgs_seen))
        p.locator("#dBtns button", has_text="ver resultados").click(); p.wait_for_timeout(1200)
        ana.close(); bea.close(); D.to_sets(p)
        p.locator("[data-splay]").first.click(); p.wait_for_timeout(700); p.locator(".gcard[data-game=tenis]").click(); p.wait_for_timeout(500)
        p.locator("#suGo").click(); p.wait_for_timeout(1800)
        pin = D.room(p); g = D.gdb(p, f"rooms/{pin}/game") or {}; tq = [q for q in g.get("qs", []) if q.get("t") == "vq"]; gimg = set((D.gdb(p, f"rooms/{pin}/gimg") or {}).keys())
        ok("D4 Tenis: la partida lleva las preguntas nuevas con su nivel (⌨ Respuesta = 4) y las imágenes copiadas", {"escribe", "elegir", "intrusa", "relaciona", "clasifica"} <= set(q["I"]["tipo"] for q in tq)
           and all(q.get("dl") for q in tq) and next(q for q in tq if q["I"]["tipo"] == "escribe")["dl"] in (3, 4, 5) and {"im_perro", "im_gato", "im_vaca"} <= gimg, (len(tq), gimg))
        p.locator("#hCancel").click(); p.wait_for_timeout(300); p.locator("#mbox .acc, #mOk").last.click(); p.wait_for_timeout(800)
        D.to_sets(p); p.locator("[data-shw]").first.click(); p.wait_for_timeout(700)
        p.evaluate("(()=>{const c=document.querySelector('#mbox [data-qg=g1]'); if(!c.checked){c.checked=true;c.dispatchEvent(new Event('change'))}})()"); p.click("#qhOk"); p.wait_for_timeout(2600)
        hw = D.gdb(p, "hw") or {}; hid = list(hw)[0] if hw else None; h = hw.get(hid) or {}; himg = set((D.gdb(p, f"hwimg/{hid}") or {}).keys())
        ok("D5 deberes: las preguntas nuevas con el motor común y las imágenes copiadas (hwimg)", h.get("motor") == 1 and {"escribe", "relaciona", "clasifica"} <= set(q["I"]["tipo"] for q in h.get("qs", []) if q["t"] == "vq") and {"im_perro", "im_vaca"} <= himg, himg)
        p.evaluate("(u) => sessionStorage.setItem('vdmDemoUser', JSON.stringify(u))", {"uid": "acc-mari", "name": "", "anon": True, "stu": True}); p.reload(); p.wait_for_timeout(1600)
        p.evaluate("(id) => HW.openPlay(id)", hid); p.wait_for_selector("#hwBox .vqbox", timeout=8000)
        seen = set()
        for i in range(40):
            if p.locator("#gChest.on #hdGo").count(): p.click("#hdGo"); p.wait_for_timeout(400)
            q = p.evaluate("HW._test.play() && HW._test.play().q")
            if not q: break
            try: answer(p, q, i % 2 == 0, "#hwBox"); seen.add(q["I"]["tipo"])
            except Exception as e: print("  (deberes)", str(e)[:120])
            p.wait_for_timeout(700)
            if p.locator("#hwNext").count() and p.locator("#hwNext").is_visible(): p.click("#hwNext")
            p.wait_for_timeout(400)
            if len(seen) >= 5 and i >= 9: break
        A = list(((D.gdb(p, f"hwans/{hid}") or {}).get(D.MARI) or {}).values())
        X = p.evaluate("([id, sid]) => { const db = JSON.parse(localStorage.getItem('vdmDemoDB')); return { X: HW._test.recalc(db.hw[id], (db.hwans[id] || {})[sid] || {}), r: (db.hwres[id] || {})[sid] }; }", [hid, D.MARI])
        dif = p.evaluate("([r, X]) => HW._test.diffOf(r, X)", [X["r"], X["X"]])
        ok("D6 ACEPTACIÓN deberes: respuestas por valor; el profesor corrige con la clave (⌨ Respuesta, imágenes, Relaciona…) y cuadra con el móvil",
           A and all("ok" not in a for a in A) and "escribe" in seen and X["X"]["n"] == len(A) and not dif and X["X"]["dev"] == 0, (seen, X, dif))
        b.close()

if __name__ == "__main__":
    for f in (run, run_c, run_d):
        try: f()
        except Exception as e: traceback.print_exc(); ok(f.__name__ + " sin errores inesperados", False, repr(e))
    ok("sin errores de página", not errs, errs[:5])
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); print("errores de página: " + ("ninguno" if not errs else str(len(errs))))
    sys.exit(0 if n == len(res) else 1)
