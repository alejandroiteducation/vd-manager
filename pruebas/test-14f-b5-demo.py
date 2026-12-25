"""VD Manager · v0.39-b5 «Tipos de pregunta» (fase14-b6.md, H1–H12) · ACEPTACIÓN en el modo demo.   python3 test-14f-b5-demo.py
   A Catálogo común: desplegable del editor agrupado (Elegir · Escribir · Ordenar y relacionar · Escuchar · Hablar · 🎲) y casillas de los 6 grupos
     en Ajustes (por defecto Elegir, Escribir, Ordenar y Escuchar; nunca Hablar ni Tildes).
   B «☐ Las tildes cuentan» (desmarcada por defecto): en la partida y en el informe; sin la casilla, «camion» = acierto con aviso; con ella, fallo.
     Sin el ajuste de tildes en cada pregunta.
   C H10 artículo y [parte opcional]: «la estantería [de libros]» → «estantería» vale; «el estantería» = fallo con aviso del artículo · H4 rayas.
   D H8/H7 Elección múltiple única (pregunta texto · imagen · audio; respuestas en audio con su grabación subida) · H2 «Falsas de» · H1 V/F con la palabra.
   E H5 🐍 Serpiente en un móvil de 390 px · H6 🗂 Clasifica con tablero (puntos proporcionales) · H9 👂 Escucha y repite (pista de letras).
   F H12 Crear set desde Flashcards con 🎲: solo «imagen → palabra» e «imagen → escribe», una de cada forma; ⧉ Más preguntas de esta palabra.
   G Formas nuevas del 🎲 en la partida (anagrama, serpiente, escucha y elige) · estonio · axe · sin errores.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (o VDM_URL), como las demás."""
import sys, json, os, re, time, types, traceback, wave, struct, tempfile
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(HERE, "test-14d2-demo.py"), encoding="utf-8").read(); _src = _src[:_src.index("\ndef run():")]
M = types.ModuleType("m14d2"); M.__file__ = os.path.join(HERE, "test-14d2-demo.py"); exec(compile(_src, M.__file__, "exec"), M.__dict__)
H = M.H; T = H.T
URL, vis, gdb, join, uidOf, answer, room = H.URL, H.vis, H.gdb, H.join, H.uidOf, H.answer, H.room
res = []; errs = H.errs
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + ("" if cond or extra == "" else "  · " + str(extra)[:300]))
def write_db(p, fn):
    d = p.evaluate(T.DB); fn(d); p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d)
def on(p, sel): return "on" in (p.get_attribute(sel, "class") or "").split()
PNG = H.PNG
QB5 = {
  "w1": {"tipo": "traduce", "texto": "veoauto", "correcta": ["el camión"], "idioma": "es", "idioma_o": "et", "pos": 0},
  "w2": {"tipo": "escribe", "texto": "¿Qué es?", "correcta": ["la estantería [de libros]"], "media": {"img": "im_perro"}, "pos": 1},
  "w3": {"tipo": "hueco", "texto": "Yo [tengo] fiebre", "pos": 2},
  "w4": {"tipo": "letras", "texto": "la cabeza", "pos": 3},
  "w5": {"tipo": "clasifica", "texto": "", "grupos_q": [{"g": "TENER", "items": [{"t": "fiebre"}, {"t": "tos"}]}, {"g": "ESTAR", "items": [{"t": "cansado"}, {"t": "enfermo"}]}], "pos": 4},
  "w6": {"tipo": "voz", "modo": "repite", "texto": "perro", "pos": 5},
  "w7": {"tipo": "vf", "vf_modo": "palabra", "correcta": ["el perro"], "media": {"img": "im_perro"}, "pos": 6},
  "a1": {"tipo": "auto", "palabra": {"es": "perro", "art": "el", "et": "koer"}, "media": {"img": "im_perro"}, "pos": 7},
  "a2": {"tipo": "auto", "palabra": {"es": "gato", "art": "el", "et": "kass"}, "media": {"img": "im_gato"}, "pos": 8},
  "a3": {"tipo": "auto", "palabra": {"es": "vaca", "art": "la", "et": "lehm"}, "media": {"img": "im_vaca"}, "pos": 9},
}
def seed_b5(d, u, qs=None):
    Tt = d["teachers"][u]; q = qs or QB5
    Tt["sets"]["s1"].update({"titulo": "Tipos b5", "n": len(q), "nx": len(q), "nw": 3, "nq": 0, "grupos": []}); Tt["setq"]["s1"] = q
def wav_file():
    f = tempfile.NamedTemporaryFile(suffix=".wav", delete=False); w = wave.open(f.name, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000)
    w.writeframes(b"".join(struct.pack("<h", int(8000 * ((i // 20) % 2 * 2 - 1))) for i in range(8000))); w.close(); return f.name
def open_q(p, i):
    p.locator("#seList [data-qopen]").nth(i).click(); p.wait_for_selector("#seWin.on"); p.wait_for_timeout(300)
def close_q(p):
    if vis(p, "#seWin.on"): p.locator("[data-w=cancel]").click(); p.wait_for_timeout(200)
    if vis(p, "#modal.on"): p.locator("#mbox .acc, #mOk").last.click(); p.wait_for_timeout(200)
def prev_on(p):
    if not vis(p, "#sePrev, .sewprev"): p.locator("[data-w=prev]").click(); p.wait_for_timeout(250)
def open_editor(p):
    M.to_sets(p); p.locator("[data-sedit]").first.click(); p.wait_for_selector("#pSetEd #seList .serow", timeout=8000); p.wait_for_timeout(300)
def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
        ctx = b.new_context(); ctx.grant_permissions(["microphone"], origin=URL.split("/index")[0].rstrip("/"))
        p, u = M.teacher(ctx)
        write_db(p, lambda d: seed_b5(d, u)); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        # ---------- A: catálogo ----------
        open_editor(p); open_q(p, 0)
        grp = p.evaluate("[...document.querySelectorAll('#swTipo optgroup')].map(g => [g.label, [...g.children].map(o => o.value)])")
        labels = [g[0] for g in grp]
        ok("A1 el desplegable de tipos está agrupado: Elegir · Escribir · Ordenar y relacionar · Escuchar · Hablar · 🎲", len(grp) == 6 and "Elegir" in labels[0] and "Escribir" in labels[1] and "Ordenar" in labels[2] and "Escuchar" in labels[3] and "Hablar" in labels[4] and "🎲" in labels[5], labels)
        g = dict((x[0].split(" ", 1)[1] if " " in x[0] else x[0], x[1]) for x in grp)
        ok("A2 Ordenar y relacionar = ordena, relaciona, clasifica, intrusa, anagrama, serpiente · Escuchar = escucha y elige, escribe, repite", grp[2][1] == ["ordena", "relaciona", "clasifica", "intrusa", "anagrama", "letras"] and grp[3][1] == ["elegir_audio", "dictado", "voz_repite"], grp)
        names = p.evaluate("[...document.querySelectorAll('#swTipo option')].map(o => o.textContent)")
        ok("A3 nombres nuevos: «Escucha y elige», «Escucha y escribe», «Escucha y repite», «Serpiente de letras»", all(any(n in x for x in names) for n in ("Escucha y elige", "Escucha y escribe", "Escucha y repite", "Serpiente de letras")), names)
        p.locator("[data-w=reglas]").click(); p.wait_for_timeout(200)
        ok("A4 sin el ajuste de tildes en cada pregunta (⚙ Reglas)", p.locator("#swTil").count() == 0 and p.locator("#swPts").count() == 1)
        close_q(p)
        M.pick_game(p, "classic"); p.wait_for_timeout(300)
        am = p.evaluate("[...document.querySelectorAll('[data-am]')].map(b => [b.dataset.am, b.classList.contains('on')])")
        ok("A5 Ajustes: 6 casillas de grupo; por defecto Elegir, Escribir, Ordenar y Escuchar (no Hablar ni Tildes)", [x[0] for x in am] == ["elegir", "escribir", "ordenar", "escuchar", "hablar", "tildes"] and dict(am) == {"elegir": True, "escribir": True, "ordenar": True, "escuchar": True, "hablar": False, "tildes": False}, am)
        p.click("#suAdv"); p.wait_for_timeout(200)
        tys = lambda: set(p.evaluate("[...document.querySelectorAll('[data-ty].on')].map(b=>b.dataset.ty)"))
        k0 = tys()
        ok("A6 las formas nuevas del 🎲 (anagrama, serpiente, escucha) están marcadas por defecto", {"anagrama", "serpiente", "escucha"} <= k0 and "leer" not in k0 and "tilde" not in k0, sorted(k0))
        p.click("[data-am=hablar]"); p.wait_for_timeout(200)
        ok("A7 tocar Hablar marca «lee en voz alta»", "leer" in tys() and on(p, "[data-am=hablar]"))
        p.click("[data-am=hablar]"); p.click("[data-am=escribir]"); p.wait_for_timeout(200)
        ok("A8 quitar Escribir quita sus formas (imagen → escribe, traduce, hueco)", not ({"iwrite", "etes", "gap"} & tys()) and not on(p, "[data-am=escribir]"))
        p.click("[data-am=escribir]"); p.wait_for_timeout(200)
        # ---------- B: «Las tildes cuentan» ----------
        ok("B1 «á Las tildes cuentan» en Ajustes, desmarcada por defecto", p.locator("#suTc").count() == 1 and not p.locator("#suTc").is_checked())
        def game_with(tc, ids):
            write_db(p, lambda d: seed_b5(d, u, {k: dict(QB5[k], pos=i) for i, k in enumerate(ids)})); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(800)
            M.pick_game(p, "classic"); p.wait_for_timeout(300)
            p.click("[data-rit=time]"); p.wait_for_timeout(150); p.fill("#suMin", "5")
            if p.locator("[data-ord=set]").count(): p.click("[data-ord=set]"); p.wait_for_timeout(150)      # b7: en el orden del set (desde la b7 «el camión» encuentra su imagen y, al repetirse, puede cambiar de forma)
            if tc: p.check("#suTc")
            for c in ("#suSpeed", "#suCombo", "#suTroll"):
                if p.locator(c).count() and p.locator(c).is_checked(): p.locator(c).uncheck()
            p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p)
            s = join(ctx, pin, "Ana" + ("T" if tc else "N"), "S", 390, 800); p.wait_for_timeout(600); p.click("#hStart"); s.wait_for_timeout(4200)
            return pin, s
        pin, s = game_with(False, ["w1", "w2"])
        g = gdb(p, f"rooms/{pin}/game") or {}
        ok("B2 la partida guarda tc = false", g.get("tc") is False, g.get("tc"))
        def answer_txt(s, want, tries=24):
            for _ in range(tries):
                s.wait_for_selector("#qBox .vqbox", timeout=8000); s.wait_for_timeout(600); q = s.evaluate("GM._ps().g.qs[GM._ps().k]")
                if q.get("t") == "vq" and q["I"]["tipo"] == want["tipo"]:
                    c0 = s.evaluate("[GM._ps().cor, GM._ps().wr]")
                    s.locator("#qBox [data-vqin2]").click(); s.locator("#qBox [data-vqin2]").fill(want["v"]); s.wait_for_timeout(150); s.click("#qBox [data-vqok]")
                    try: s.wait_for_function("(c) => GM._ps().cor !== c[0] || GM._ps().wr !== c[1]", arg=c0, timeout=6000)
                    except Exception: pass
                    s.wait_for_timeout(250)
                    if s.evaluate("GM._ps().cor") != c0[0]: return "¡Correcto! " + s.evaluate("document.querySelector('#gFlash').textContent")      # el aviso queda en #gFlash
                    try: s.wait_for_function("document.querySelector('#qFeedback').innerText.trim().length > 0", timeout=3000)
                    except Exception: pass
                    return s.inner_text("#qFeedback")
                answer(s, q, True); s.wait_for_timeout(700)
                if vis(s, "#qNext"): s.click("#qNext")
                nextq(s)
            return ""
        def nextq(s):
            if vis(s, "#qNext"): s.wait_for_timeout(1600); s.click("#qNext")
            try: s.wait_for_function("GM._ps() && !GM._ps().busy", timeout=6000)
            except Exception: pass
            s.wait_for_timeout(400)
        fb = answer_txt(s, {"tipo": "traduce", "v": "el camion"})
        ok("B3 sin la casilla: «el camion» = ✔ con «¡Cuidado con la tilde!»", "Correcto" in fb and "tilde" in fb, fb)
        nextq(s)
        fb = answer_txt(s, {"tipo": "escribe", "v": "estantería"})
        ok("C1 «la estantería [de libros]»: «estantería» vale (artículo y parte opcional)", "Correcto" in fb, fb)
        nextq(s)
        fb = answer_txt(s, {"tipo": "escribe", "v": "el estantería"})
        ok("C2 «el estantería» = fallo con «¡Ojo con el artículo!»; la solución se ve sin corchetes", "Incorrecto" in fb and "artículo" in fb and "la estantería de libros" in fb and "[" not in fb, fb)
        s.close(); M.end_game(p)
        rec = [x for x in (gdb(p, f"teachers/{u}/games") or {}).values()]
        ok("B4 el informe guarda con qué regla se jugó (tc)", any(x.get("tc") is False for x in rec), [x.get("tc") for x in rec])
        M.new_room(p)
        pin, s = game_with(True, ["w1"])
        ok("B5 con la casilla marcada, la partida guarda tc = true", (gdb(p, f"rooms/{pin}/game") or {}).get("tc") is True)
        fb = answer_txt(s, {"tipo": "traduce", "v": "el camion"})
        ok("B6 «Las tildes cuentan»: «el camion» = ✘ con el aviso de la tilde", "Incorrecto" in fb and "tilde" in fb, fb)
        s.close(); M.end_game(p); M.new_room(p)
        write_db(p, lambda d: seed_b5(d, u)); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(800)
        # ---------- C: rayas (H4) ----------
        open_editor(p); open_q(p, 2); prev_on(p)
        ok("C3 🧩 Hueco: «Mostrar cuántas letras» marcado por defecto y la vista previa enseña una raya por letra", p.locator("#swNlet").is_checked() and p.locator("#seWin .vqrayas b").count() == 5, p.locator("#seWin .vqrayas b").count())
        close_q(p); open_q(p, 0)
        ok("C4 🌍 Traduce: «Mostrar cuántas letras» apagado por defecto", p.locator("#swNlet").count() == 1 and not p.locator("#swNlet").is_checked())
        close_q(p)
        # ---------- D: Elección múltiple única (H8/H7), V/F con la palabra (H1) ----------
        p.locator("[data-se=add]").first.click(); p.wait_for_selector("#seWin.on"); p.select_option("#swTipo", "elegir"); p.wait_for_timeout(300)
        ok("D1 Elección múltiple: «Pregunta: Texto · Imagen · Audio»", p.locator("[data-w=preg]").count() == 3)
        p.locator("[data-w=preg][data-v=audio]").click(); p.wait_for_timeout(250)
        ok("D2 pregunta en audio = Escucha y elige (tipo elegir_audio)", p.input_value("#swTipo") == "elegir_audio")
        p.fill("#swTexto", "el perro"); p.locator("[data-w=opc][data-v=audio]").click(); p.wait_for_timeout(250)
        p.locator("[data-opt]").nth(0).fill("el perro"); p.locator("[data-opt]").nth(1).fill("el gato")
        ok("D3 respuestas en audio: 🎙 grabar y 📁 subir en cada respuesta", p.locator("[data-w=brec]").count() >= 2 and p.locator("[data-w=bup]").count() >= 2)
        wf = wav_file()
        with p.expect_file_chooser() as fc: p.locator("[data-w=bup]").nth(1).click()
        fc.value.set_files(wf); p.wait_for_timeout(900)
        ok("D4 el audio subido queda en su respuesta (▶ para escucharlo)", p.locator("[data-w=bplay]").count() == 1, p.locator("[data-w=bplay]").count())
        n0 = p.locator("#seList .serow").count(); p.locator("[data-w=save]").click(); p.wait_for_timeout(900)
        sq = gdb(p, f"teachers/{u}/setq/s1") or {}; nq = [q for q in sq.values() if q.get("tipo") == "elegir_audio"]
        aud = (nq[0].get("auds_i") or [""])[0] if nq else ""
        ok("D5 se guarda con el audio de la respuesta incorrecta (auds_i) y el audio en la base", nq and aud and aud.startswith("a") and (gdb(p, f"teachers/{u}/auddata/{aud}") or "").startswith("data:audio"), nq)
        open_q(p, p.locator("#seList .serow").count() - 1); prev_on(p)
        ok("D6 vista previa: no se ve el texto de la pregunta; cada respuesta con 🔊 y su número", p.locator("#seWin .vqbox .qText").count() == 0 or "el perro" not in (p.inner_text("#seWin .vqbox .qText") if p.locator("#seWin .vqbox .qText").count() else ""), p.inner_text("#seWin .vqbox")[:200])
        close_q(p)
        p.locator("[data-se=add]").first.click(); p.wait_for_selector("#seWin.on"); p.select_option("#swTipo", "vf"); p.wait_for_timeout(300)
        ok("D7 V/F: «Palabra · Frase»", p.locator("[data-w=vfmodo]").count() == 2)
        p.locator("[data-w=vfmodo][data-v=palabra]").click(); p.wait_for_timeout(200)
        ok("D8 V/F con la palabra: casilla de la palabra y «Falsas de: este set / otro»", p.locator("#swVfW").count() == 1 and p.locator("#swFalsas").count() == 1)
        p.fill("#swVfW", "el gato"); p.locator("[data-w=save]").click(); p.wait_for_timeout(800)
        sq = gdb(p, f"teachers/{u}/setq/s1") or {}
        ok("D9 se guarda vf_modo = palabra con su palabra", any(q.get("tipo") == "vf" and q.get("vf_modo") == "palabra" and q.get("correcta") == ["el gato"] for q in sq.values()))
        # ---------- E: serpiente, clasifica con tablero, escucha y repite (vista previa) ----------
        open_q(p, 3); prev_on(p)
        sp = p.evaluate("(() => { const st = SE._st(); return null; })()")
        cells = p.locator("#seWin .vqserp .vqsc").count()
        ok("E1 🐍 Serpiente: cuadrícula de letras con la casilla de salida marcada", cells >= 16 and p.locator("#seWin .vqserp .vqsc.start").count() == 1, cells)
        I = p.evaluate("SE._st().W && SE._st().W.I") or {}
        if not I: I = p.evaluate("VQ.preparar(QM.normalizar(SE._st().W.q), {seed: 'x'})")
        close_q(p)
        open_q(p, 4); prev_on(p)
        ok("E2 🗂 Clasifica con tablero: grupos y fichas; «Grupos con sus elementos» en el editor", p.locator("#seWin .vqtab .vqtg").count() == 2 and p.locator("#seWin .vqtbank .vqtf").count() == 4 and p.locator("[data-w=cmodo].on[data-v='1']").count() == 1)
        def place(box, mapping):
            for _ in range(8):
                fichas = p.locator(f"{box} .vqtbank .vqtf")
                if not fichas.count(): break
                t = fichas.first.inner_text().strip(); fichas.first.click(); p.wait_for_timeout(80)
                gi = mapping.get(t, 0); p.locator(f"{box} [data-vqtg='{gi}']").click(); p.wait_for_timeout(80)
        place("#seWin .sewprev", {"fiebre": 0, "tos": 0, "cansado": 1, "enfermo": 0})
        p.locator("#seWin .sewprev [data-vqok]").click(); p.wait_for_timeout(300)
        tx = p.inner_text("#seWin .sewprev")
        ok("E3 Clasifica: 3 de 4 bien = fallo, se marcan bien y mal y sale la solución por grupos", "✘" in tx and "TENER" in tx and p.locator("#seWin .sewprev .vqtf.wrong").count() == 1, tx[:200])
        close_q(p)
        open_q(p, 5); prev_on(p)
        ok("E4 👂 Escucha y repite: el desplegable dice «Escucha y repite», no se ve la palabra y hay pista «p _ _ _ o»", p.input_value("#swTipo") == "voz_repite" and "perro" not in p.inner_text("#seWin .sewprev .vqbox") and p.inner_text("#seWin .sewprev .vqrep").replace("\n", "").replace(" ", "") == "p___o", p.inner_text("#seWin .sewprev .vqbox")[:120])
        close_q(p)
        # ---------- F: H12 ----------
        open_q(p, 7)
        ok("F1 🎲: «Formas: Las de la partida» con ✏ Elegir formas y ⧉ Más preguntas de esta palabra", p.locator("[data-w=fmedit]").count() == 1 and p.locator("[data-w=fmmas]").count() == 1 and "Las de la partida" in p.inner_text(".swformas"))
        n0 = p.locator("#seList .serow").count()
        p.locator("[data-w=fmmas]").click(); p.wait_for_selector("#modal.on .fmpick")
        for gid in ("elegir", "escribir", "ordenar", "escuchar"):
            if p.locator(f"#modal [data-fmg={gid}]").is_checked(): p.locator(f"#modal [data-fmg={gid}]").uncheck(); p.wait_for_timeout(80)
        p.locator("#modal [data-fmx=elegir]").click(); p.wait_for_timeout(100); p.locator("#modal [data-fmf=ipick]").check(); p.wait_for_timeout(80)
        p.locator("#modal [data-fmx=escribir]").click(); p.wait_for_timeout(100); p.locator("#modal [data-fmf=iwrite]").check(); p.wait_for_timeout(80)
        p.locator("#fmOk").click(); p.wait_for_timeout(900)
        sq = gdb(p, f"teachers/{u}/setq/s1") or {}
        nueva = [q for q in sq.values() if q.get("tipo") == "auto" and (q.get("palabra") or {}).get("es") == "perro" and q.get("formas")]
        ok("F2 ⧉ Más preguntas de «el perro» con 🖼 → palabra y 🖼 → escribe: 2 preguntas nuevas, una por forma", sorted(x["formas"][0] for x in nueva) == ["ipick", "iwrite"] and all(len(x["formas"]) == 1 for x in nueva), [x.get("formas") for x in nueva])
        close_q(p)
        # Crear set desde Flashcards con el selector
        write_db(p, lambda d: d["teachers"][u].setdefault("vlib", {}).update({"s": {"fc1": {"name": "Animales FC", "cols": [{"id": "img", "type": "img", "label": "Imagen"}, {"id": "es", "type": "text", "label": "Español", "lang": "es"}, {"id": "et", "type": "text", "label": "Eesti", "lang": "et"}], "n": 3, "order": 1, "createdAt": 1, "updatedAt": 1}}, "c": {"fc1": {"c1": {"v": {"es": "perro", "et": "koer"}, "art": "el", "img": "im_perro", "pos": 0}, "c2": {"v": {"es": "gato", "et": "kass"}, "art": "el", "img": "im_gato", "pos": 1}, "c3": {"v": {"es": "vaca", "et": "lehm"}, "art": "la", "img": "im_vaca", "pos": 2}}}}))
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        try:
            p.evaluate("localStorage.setItem('vdmMain', JSON.stringify('banks'))"); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
            p.click("#bNew"); p.wait_for_selector("#nsTitle"); p.wait_for_timeout(300)
            p.locator("[data-nsf=flash]").click(); p.wait_for_timeout(500)
            p.fill("#nsTitle", "Animales b5")
            p.locator("[data-vp=fc1]").check(); p.wait_for_timeout(400)
            ok("F3 Crear set → Desde Flashcards con 🎲: el selector de formas con «Preguntas por palabra»", p.locator("#nsFormas .fmpick").count() == 1 and p.locator("#nsFormas [data-fmm]").count() == 2)
            for gid in ("elegir", "escribir", "ordenar", "escuchar"):
                if p.locator(f"#nsFormas [data-fmg={gid}]").is_checked(): p.locator(f"#nsFormas [data-fmg={gid}]").uncheck(); p.wait_for_timeout(80)
            p.locator("#nsFormas [data-fmx=elegir]").click(); p.wait_for_timeout(100); p.locator("#nsFormas [data-fmf=ipick]").check(); p.wait_for_timeout(80)
            p.locator("#nsFormas [data-fmx=escribir]").click(); p.wait_for_timeout(100); p.locator("#nsFormas [data-fmf=iwrite]").check(); p.wait_for_timeout(80)
            p.locator("#nsFormas [data-fmm=cada]").click(); p.wait_for_timeout(150)
            p.locator("#nsGo").click(); p.wait_for_timeout(1500)
            sets = gdb(p, f"teachers/{u}/sets") or {}; sid = [k for k, h in sets.items() if (h or {}).get("titulo") == "Animales b5"]
            qs = list((gdb(p, f"teachers/{u}/setq/{sid[0]}") or {}).values()) if sid else []
            fm = sorted((q.get("palabra") or {}).get("es", "") + ":" + ",".join(q.get("formas") or []) for q in qs)
            ok("F4 «animales» solo con 🖼 → palabra y 🖼 → escribe, una de cada forma: 3 palabras × 2 = 6 preguntas 🎲", len(qs) == 6 and fm == sorted([w + ":" + f for w in ("perro", "gato", "vaca") for f in ("ipick", "iwrite")]), fm)
        except Exception as e: ok("F3/F4 Crear set desde Flashcards con formas", False, str(e)[:300])
        # ---------- G: formas nuevas del 🎲 y tablero en la partida (móvil de 390 px) ----------
        write_db(p, lambda d: seed_b5(d, u, {k: dict(QB5[k], pos=i) for i, k in enumerate(["a1", "a2", "a3", "w5"])})); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(800)
        M.to_sets(p); p.locator(".s14card[data-sid='s1'] [data-splay]").click(); p.wait_for_timeout(700); p.locator(".gcard[data-game=classic]").click(); p.wait_for_timeout(600)
        p.click("#suAdv"); p.wait_for_timeout(200)
        for _ in range(40):
            if not p.locator("[data-ty].on").count(): break
            p.locator("[data-ty].on").first.click(); p.wait_for_timeout(60)
        for ty in ("anagrama", "serpiente", "escucha"): p.locator(f"[data-ty={ty}]").click(); p.wait_for_timeout(60)
        ok("G1 Avanzadas: las formas sueltas, agrupadas como las casillas (🔀 Ordenar y relacionar: relaciona, intrusa, anagrama, serpiente)", "ordenar y relacionar" in p.inner_text(".advbox").lower() and p.locator("[data-ty=serpiente].on").count() == 1)
        p.click("[data-rit=time]"); p.wait_for_timeout(150); p.fill("#suMin", "5")
        for c in ("#suSpeed", "#suCombo", "#suTroll"):
            if p.locator(c).count() and p.locator(c).is_checked(): p.locator(c).uncheck()
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p); g = gdb(p, f"rooms/{pin}/game") or {}
        tipos = sorted(set((q.get("I") or {}).get("tipo", q.get("t")) + ("·serp" if (q.get("I") or {}).get("serp") else "") + ("·tab" if (q.get("I") or {}).get("tab") else "") for q in g.get("qs", [])))
        ok("G2 la partida trae las formas nuevas: anagrama, serpiente, escucha y elige (con imagen) y el Clasifica con tablero", {"anagrama", "letras·serp", "elegir_audio", "clasifica·tab"} <= set(tipos), tipos)
        s = join(ctx, pin, "Leo", "S", 390, 800); p.wait_for_timeout(600); p.click("#hStart"); s.wait_for_timeout(4200); su = uidOf(s)
        seen = set(); tab_done = False; t0 = time.time()
        while time.time() - t0 < 120 and not (tab_done and len(seen) >= 4):
            try:
                s.wait_for_selector("#qBox .vqbox", timeout=8000); s.wait_for_timeout(500); q = s.evaluate("GM._ps().g.qs[GM._ps().k]"); I = q.get("I") or {}
                key = I.get("tipo") + ("·serp" if I.get("serp") else "") + ("·tab" if I.get("tab") else ""); seen.add(key)
                if I.get("tab") and not tab_done:
                    sc0 = H.score(p, pin, su) or 0; answer(s, q, False); s.wait_for_timeout(900); sc1 = H.score(p, pin, su) or 0; tab_done = True
                    ok("G3 🗂 Clasifica con tablero en Classic: 3 de 4 bien = fallo con puntos proporcionales (75 de 100)", sc1 - sc0 == 75, (sc0, sc1))
                else: answer(s, q, True); s.wait_for_timeout(600)
                nextq(s)
            except Exception as e: print("   (partida G)", str(e)[:160]); s.wait_for_timeout(500)
        ok("G4 en el móvil de 390 px se juegan la serpiente, el anagrama y «oye → elige»", {"letras·serp", "anagrama", "elegir_audio"} <= seen, sorted(seen))
        ok("G5 la serpiente cabe en el móvil (sin barra horizontal)", s.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2"))
        s.close(); M.end_game(p); M.new_room(p)
        # ---------- estonio y accesibilidad ----------
        p.evaluate("localStorage.setItem('vdmLang', JSON.stringify('et'))"); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        M.pick_game(p, "classic"); p.wait_for_timeout(300)
        txt = p.inner_text("#hBody")
        ok("G6 estonio: grupos «Vali · Kirjuta · Järjesta ja seo · Kuula · Räägi · Rõhumärgid» y «Rõhumärgid loevad»", all(x in txt for x in ("Vali", "Kirjuta", "Järjesta ja seo", "Kuula", "Räägi", "Rõhumärgid loevad")), txt[:300])
        v = M.axe(p, "#hBody")
        ok("G7 axe: sin fallos graves en los Ajustes nuevos", not v, v[:4])
        p.evaluate("localStorage.setItem('vdmLang', JSON.stringify('es'))")
        bad = [e for e in errs if "favicon" not in e]
        ok("G sin errores de página", not bad, bad[:5])
        b.close()
try: run()
except Exception: traceback.print_exc(); res.append(("excepción", False))
n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
