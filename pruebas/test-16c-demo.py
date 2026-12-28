"""Fase 16C (v0.41-b4) · 💡 sugerencias de los alumnos: el botón tras un fallo (partida con PIN, contrarreloj, partido y deberes con cuenta), límite de 5, palabrotas, repetidas,
   agrupar y enviar sin nombres, 🛡 → 💡 (aceptar, coloquial, rechazar, Sõnaveeb, pregunta para una IA) y el informe («también vale»). Escritorio y móvil, modo demo.
   Lo que la app lee y escribe se graba y se pasa por las reglas de verdad (test-16a-reglas.js).   python3 test-16c-demo.py [d|m|all]     CAPTURAS=carpeta"""
import os, sys, json, time, subprocess, tempfile, re
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__)); URL = os.environ.get("VDM_URL", "http://127.0.0.1:8765/index.html"); RULES = os.environ.get("VDM_RULES", os.path.join(HERE, "..", "vdmanager", "database.rules.json"))
REC = re.search(r'REC = """(.*?)"""', open(os.path.join(HERE, "test-16a-demo.py"), encoding="utf-8").read(), re.S).group(1).replace("\\\\", "\\").replace("copia|cfg", "copia|bib|hwsug|rooms\\/\\d+\\/sug|cfg").replace("return u && u.cand ? u : null", "return u")
CAP = os.environ.get("CAPTURAS"); res, errs, ops = [], [], []
def ok(tag, name, yes, extra=""): res.append(bool(yes)); print(("PASS " if yes else "FAIL ") + tag + " " + name + (" · " + str(extra)[:700] if not yes else ""), flush=True)
QS = {"t1": {"tipo": "traduce", "texto": "calvo", "idioma_o": "es", "idioma": "et", "correcta": ["kiilakas"], "pos": 0},
      "e1": {"tipo": "elegir", "texto": "koer", "correcta": ["el perro"], "incorrectas": ["el gato", "la vaca"], "pos": 1},
      "a1": {"tipo": "auto", "palabra": {"es": "sofá", "et": "diivan"}, "formas": ["etes"], "pos": 2},
      "v1": {"tipo": "vf", "texto": "El gato ladra", "vf": False, "pos": 3}}
SETS = {"s1": {"motor": "q", "creacion": "manual", "titulo": "Palabras", "tipo": "elegir", "tiempo": 0, "n": 2, "nx": 2, "nw": 1, "nq": 1, "createdAt": 1, "updatedAt": 1}}
SID = "sara00001"; ORO = "Ingrid"

def run(mobile):
    tag = "M" if mobile else "D"; n0 = int(time.time() * 1000)
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); cx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile, locale="es-ES", permissions=["clipboard-read", "clipboard-write"])
        cx.expose_function("__rec", lambda o: ops.append(o)); cx.add_init_script(REC); cx.add_init_script("window.VDM_BIB_MS = 250; window.VDM_SUG_MS = 300")
        cx.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        def db(p, path): return p.evaluate("(q) => q.split('\\u0001').reduce((o, k) => o == null ? null : (o[k] === undefined ? null : o[k]), JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'))", path.replace("/", "\u0001"))
        def put(p, path, v): p.evaluate("""([q, v]) => { const d = JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'), s = q.split('/'); let o = d; s.slice(0, -1).forEach(k => o = o[k] = o[k] || {}); if (v === null) delete o[s[s.length - 1]]; else o[s[s.length - 1]] = v; localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }""", [path, v])
        def cap(p, n):
            if CAP: os.makedirs(CAP, exist_ok=True); p.screenshot(path=os.path.join(CAP, tag + "-" + n + ".png"))
        def page(uid=None, name="", url=""):
            p = cx.new_page(); p.set_default_timeout(12000); p.on("pageerror", lambda e: errs.append(tag + " " + str(e))); p.on("dialog", lambda d: d.accept()); p.goto(URL + url); p.wait_for_selector("#goTeacher", state="attached")
            if uid: p.evaluate("(v) => localStorage.setItem('vdmDemoGoogle', JSON.stringify(v))", {"uid": uid, "name": name, "mail": name.lower() + "@gmail.com"}); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(700)
            return p
        def until(p, js, arg=None, n=60):
            for _ in range(n):
                if p.evaluate(js, arg): return True
                p.wait_for_timeout(150)
            return False
        nav = lambda p, k: p.evaluate("(k) => VDM.setMain(k)", k)
        def entra(pin, name):
            s = page(url="?pin=" + pin); s.fill("#jName", name); s.click("#jGo"); s.wait_for_selector("#avGrid > *"); s.locator("#avGrid > *").first.click(); s.click("#avGo"); s.wait_for_timeout(700); return s
        uid = lambda s: s.evaluate("JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid")
        def partida(p, **c):
            p.evaluate("(c) => GM.openSetup(null, Object.assign({ game: 'classic', mod: 'ffa', banks: ['s1'], rit: 'dir', ord: 'set', nAll: true, n: 15, min: 3, tmode: 'none', combo: false, troll: false, sfx: false, show: 'all', tc: false }, c))", c); p.wait_for_selector("#suGo, .suNav, #sHost.on"); p.wait_for_timeout(400)
            until(p, "() => !!document.querySelector('#suGo')"); p.locator("#suGo").click(); until(p, "() => !!document.querySelector('#hStart')"); r = db(p, "rooms"); pin = list(r)[0]; return pin
        def escribe(s, box, v):
            i = s.locator(f"{box} input.typein"); i.wait_for(); i.fill(v); s.locator(f"{box} [data-vqok], {box} #gVal").first.click()
        def cerrar(p, k):
            until(p, "(k) => { const g = VDM.room().game; return g.cur && g.cur.k === k; }", k); x = p.locator("#dBtns button", has_text="⏹")
            try:
                if x.count(): x.first.click(timeout=2500)
            except Exception: pass                              # si ya han contestado todos, se cierra sola
            until(p, "() => VDM.room().game.cur.st === 'closed'")
        sig = lambda p: p.locator("#dBtns button.acc").first.click()
        def con_fallo(s): return until(s, "() => !!document.querySelector('#qFeedback .verdict.bad, #hwFb .verdict.bad')")

        s0 = page(); put(s0, "admins/AD", True); [put(s0, f"profs/{u}", {"st": "ok", "name": n, "mail": n.lower() + "@gmail.com", "at": 1}) for u, n in (("AD", "Admin"), ("P1", ORO), ("P2", "Dos"))]
        base = {"profile": {"catsSeeded": True, "libSeeded": True, "pwHint": True, "bibAsk": "no"}, "mig14": {"ok": True, "at": 1, "sync": 1}}
        put(s0, "teachers/P1", dict(base, sets=SETS, setq={"s1": QS}, groups={"g1": {"name": "7A", "createdAt": 1}})); put(s0, "teachers/P2", dict(base, sets=SETS, setq={"s1": QS})); put(s0, "teachers/AD", base); s0.close()

        # ---------- A. partida con PIN, dirigida ----------
        p = page("P1", ORO); pin = partida(p); g = db(p, f"rooms/{pin}/game"); qs = g["qs"]; K = {q["qid"]: i for i, q in enumerate(qs)}
        ana, bea = entra(pin, "Anita"), entra(pin, "Beatriz"); p.wait_for_timeout(400); p.click("#hStart")
        for i, q in enumerate(qs):
            until(p, "(k) => { const g = VDM.room().game; return g.cur && g.cur.k === k; }", i)
            for s in (ana, bea): until(s, "(k) => GM._ps() && GM._ps().shownK === k", i)
            if q["qid"] == "t1":
                escribe(ana, "#qBox", "kiilas"); escribe(bea, "#qBox", "Kiilas")
            elif q["qid"] == "e1":
                for s in (ana, bea): s.locator("#qBox .opt", has_text="gato").first.click()
            elif q["qid"] == "a1": escribe(ana, "#qBox", "diván"); escribe(bea, "#qBox", "sofa")
            else:
                for s in (ana, bea): s.locator("#qBox .opt, #qBox .vqo").first.click()
            ok(tag, f"A1.{i} antes de corregir no sale el botón", not ana.locator(".sugb").count())
            cerrar(p, i); con_fallo(ana); ana.wait_for_timeout(200)
            if q["qid"] == "t1":
                cap(ana, "boton"); ok(tag, "A2 escribir: el botón sale tras corregir y es de un toque", ana.locator("#qFeedback [data-sug]").count() == 1); pt = ana.evaluate("GM._ps().score")
                ana.click("#qFeedback [data-sug]"); bea.click("#qFeedback [data-sug]"); until(ana, "() => /Gracias/.test(document.querySelector('.sugb').textContent)")
                x = db(p, f"rooms/{pin}/sug/{uid(ana)}"); v = list(x.values())[0] if isinstance(x, dict) else x[0]
                ok(tag, "A3 se guarda la palabra en la sala, sin nada más, y no cambian los puntos", v["w"] == "kiilas" and v["q"] == str(i) and set(v) == {"q", "w", "at"} and ana.evaluate("GM._ps().score") == pt, v)
                ok(tag, "A4 responde «Gracias…» y no se vuelve a ver", "tu profe lo mirará" in ana.inner_text(".sugb") and not ana.locator(".sugb button").count())
            elif q["qid"] == "e1":
                ana.click("#qFeedback [data-sug]"); i_ = ana.locator(".sugb input"); ok(tag, "A5 elegir: casilla de 40 caracteres", i_.get_attribute("maxlength") == "40"); cap(ana, "casilla")
                i_.fill("puta"); ana.click(".sugb [data-ok]"); ok(tag, "A6 palabrotas: no se envía", "no se puede enviar" in ana.inner_text(".sugb") and len(db(p, f"rooms/{pin}/sug/{uid(ana)}")) == 1)
                i_.fill("Perro"); i_.press("Enter"); ok(tag, "A7 si ya vale (con o sin artículo), no se envía", "ya vale" in ana.inner_text(".sugb") and len(db(p, f"rooms/{pin}/sug/{uid(ana)}")) == 1)
                bea.click("#qFeedback [data-sug]"); bea.fill(".sugb input", "el can"); bea.press(".sugb input", "Enter"); until(bea, "() => /Gracias/.test(document.querySelector('.sugb').textContent)"); ok(tag, "A8 elegir: se envía lo escrito", len(db(p, f"rooms/{pin}/sug/{uid(bea)}")) == 2)
            elif q["qid"] == "a1":
                ok(tag, "A9 quien acierta (una tilde de menos vale) no ve el botón; quien falla, sí", ana.locator("[data-sug]").count() == 1 and not bea.locator("[data-sug]").count()); ana.click("[data-sug]"); until(ana, "() => /Gracias/.test(document.querySelector('.sugb').textContent)")
            else: ok(tag, "A10 en verdadero o falso no sale", not ana.locator("[data-sug]").count() and not bea.locator("[data-sug]").count())
            sig(p)
        until(p, "() => VDM.room().game.st === 'end'"); gid = g["id"]; until(p, "(g) => { const d = JSON.parse(localStorage.vdmDemoDB); return d.bib && d.bib.sug && Object.keys(d.bib.sug).length >= 3 && !((d.teachers.P1.sugq || {})[g]); }", gid); S = db(p, "bib/sug") or {}
        ok(tag, "B1 al terminar llegan a 🛡 agrupadas: «kiilas», propuesta por 2", (S.get("es:calvo:et:kiilas") or {}).get("t") == {"P1": 2} and S["es:calvo:et:kiilas"]["ex"] == "kiilakas" and S["es:calvo:et:kiilas"]["st"] == "new", S)
        ok(tag, "B2 «koer» no dice su idioma: lo saca del diccionario; la 🎲, de su tarjeta", "et:koer:es:can" in S and "et:diivan:es:diván" in S, list(S))
        tx = json.dumps(S, ensure_ascii=False); ok(tag, "B3 sin nombres, apodos, grupo ni centro", not any(w in tx for w in ("Anita", "Beatriz", uid(ana), uid(bea), "7A", ORO, pin)))
        # más tarde, desde «Tus respuestas»
        ana.wait_for_selector("#pEnd .arow"); cap(ana, "final"); ok(tag, "B4 «Tus respuestas»: el botón sigue en lo que no se propuso", ana.locator("#pEnd [data-sug]").count() == 1)
        ana.locator("#pEnd [data-sug]").click(); ana.fill("#pEnd .sugb input", "el chucho"); ana.click("#pEnd .sugb [data-ok]"); until(p, "() => { const d = JSON.parse(localStorage.vdmDemoDB); return !!d.bib.sug['et:koer:es:chucho']; }"); ok(tag, "B5 lo propuesto después de terminar también llega, sin sumar dos veces lo anterior", db(p, "bib/sug/et:koer:es:chucho") and db(p, "bib/sug/es:calvo:et:kiilas/t/P1") == 2)
        # límite de 5 (también tras recargar)
        olvidar = "sessionStorage.removeItem('vdmSug:' + GM._ps().gid); Object.keys(SUG._.mem).forEach(k => delete SUG._.mem[k]);"
        r = ana.evaluate("""async () => { %s const P = GM._ps(), out = [], g = P.g, k = g.qs.findIndex(q => q.qid === 't1'), q = g.qs[k], d = document.createElement('div'); document.body.append(d);
          for (const w of ['uno', 'dos', 'tres', 'cuatro']) { if (w === 'cuatro') { %s } d.innerHTML = ''; const y = SUG.pon(d, { base: `rooms/${P.pin}/sug/${P.uid}`, sala: g.id, k, q, given: w }); if (!y) { out.push('-'); continue; } d.querySelector('[data-sug]').click(); await new Promise(r => setTimeout(r, 350)); out.push(d.textContent.trim()); } d.remove(); return out; }""" % (olvidar, olvidar))
        x = db(p, f"rooms/{pin}/sug/{uid(ana)}"); ok(tag, "B6 cinco como mucho, aunque recargue", len(x) == 5 and "Gracias" in r[1] and r[2] == "-" and "todas las que podías" in r[3], [r, x])
        # ---------- informe ----------
        p.wait_for_timeout(900); ok(tag, "C1 el botón del informe dice cuántas hay", "💡" in p.inner_text("#rInf")); p.click("#rInf"); p.wait_for_selector("#infSug [data-sg]"); cap(p, "informe"); x = p.inner_text("#infSug")
        ok(tag, "C2 el informe las enseña con cuántos alumnos", "kiilas" in x and "2 alumnos" in x and "kiilakas" in x, x)
        fila = lambda w: p.locator("#infSug [data-sg]", has_text=re.compile("→ " + w)); ok(tag, "C3 en una de elegir no hay nada que decidir", not fila("el can").locator("[data-sgd]").count() and "no se escribe" in fila("el can").inner_text())
        fila("[Kk]iilas").locator('[data-sgd="si"]').click(); until(p, "() => !!(JSON.parse(localStorage.vdmDemoDB).teachers.P1.setq.s1.t1.otras)"); o = db(p, "teachers/P1/setq/s1/t1/otras"); ok(tag, "C4 «También vale»: pasa a valer en la tarjeta de ese profesor", o in (["kiilas"], ["Kiilas"]) and not db(p, "teachers/P2/setq/s1/t1/otras") and db(p, "bib/sug/es:calvo:et:kiilas/st") == "new", o)
        until(p, "() => !!document.querySelector('#infSug [data-sgd=si][aria-pressed=true]')"); ok(tag, "C5 queda marcada", True)
        fila("[Kk]iilas").locator('[data-sgd="no"]').click(); until(p, "() => !(JSON.parse(localStorage.vdmDemoDB).teachers.P1.setq.s1.t1.otras)"); ok(tag, "C6 «No vale» lo deshace", not db(p, "teachers/P1/setq/s1/t1/otras")); p.wait_for_timeout(300)
        fila("diván").locator('[data-sgd="si"]').click(); until(p, "() => !!(JSON.parse(localStorage.vdmDemoDB).teachers.P1.setq.s1.a1.otras)"); p.wait_for_timeout(300)
        ov = p.evaluate("document.documentElement.scrollWidth - innerWidth"); p.click("#infX")
        # otra vez: «diván» ya vale
        for s in (bea,): s.close()
        p.click("#rAgain"); until(p, "(g) => VDM.room().game && VDM.room().game.id !== g", gid); ok(tag, "C7 jugar otra vez: la sala se vacía de sugerencias y empieza de cero", not db(p, f"rooms/{pin}/sug"))
        q = [q for q in db(p, f"rooms/{pin}/game/qs") if q["qid"] == "a1"][0]; ok(tag, "C8 y «diván» ya vale en la partida nueva", "diván" in json.dumps(q, ensure_ascii=False), q)
        p.evaluate("VDM.goEditor()"); p.wait_for_timeout(200); nav(p, "games"); p.evaluate("document.querySelector('[data-vsub=room]').click()"); p.wait_for_timeout(200)
        # ---------- contrarreloj: la casilla para el salto automático ----------
        ana.wait_for_timeout(500); g2 = db(p, f"rooms/{pin}/game"); p.evaluate("async () => { await GM.openSetup(null, { game: 'classic', mod: 'ffa', banks: ['s1'], rit: 'time', min: 3, tmode: 'none', combo: false, troll: false, sfx: false, show: 'all' }); }"); p.wait_for_timeout(300); p.locator("#suGo").click(); until(p, "(g) => VDM.room().game.id !== g", g2["id"]); p.wait_for_timeout(300); p.click("#hStart"); until(ana, "() => GM._ps() && GM._ps().started && GM._ps().q")
        for _ in range(12):
            k = ana.evaluate("[GM._ps().k, GM._ps().q.qid, GM._ps().q.t]")
            if k[1] == "e1" and k[2] == "vq": break
            ana.evaluate("() => { const P = GM._ps(); P.k = P.g.qs.findIndex(q => q.qid === 'e1' && q.t === 'vq'); }"); ana.evaluate("() => { const P = GM._ps(), k = P.k; P.pk.next = () => k; }"); ana.locator("#qBox .opt, #qBox .vqo").first.click() if ana.locator("#qBox .opt, #qBox .vqo").count() else escribe(ana, "#qBox", "zzz"); ana.wait_for_timeout(1700); ana.locator("#qNext").click() if ana.locator("#qNext").count() else None; ana.wait_for_timeout(300)
        ana.locator("#qBox .opt", has_text="vaca").first.click(); ana.wait_for_selector("#qFeedback [data-sug]"); ana.click("#qFeedback [data-sug]"); ana.wait_for_timeout(200); ok(tag, "D1 contrarreloj: también sale; mientras está abierta, la partida espera", ana.evaluate("() => !!document.querySelector('.sugb.ab') && SUG.abierta()") and (ana.wait_for_timeout(4600), ana.evaluate("() => !!document.querySelector('.sqfr') && SUG.abierta()"))[1])
        ana.press(".sugb input", "Escape"); ok(tag, "D2 se puede cerrar sin enviar", ana.locator("[data-sug]").count() == 1); ana.click("#qFeedback [data-sug]"); ana.fill(".sugb input", "el chucho"); ana.press(".sugb input", "Enter"); until(ana, "() => /Gracias/.test(document.querySelector('.sugb').textContent)"); ok(tag, "D3 Intro envía y no salta la pregunta", ana.locator("#qNext").count() == 1)
        # cerrar la sala sin terminar: no se pierde
        p.evaluate("document.querySelector('#hBack').click()"); p.wait_for_timeout(300); p.evaluate("() => { const o = SUG._.P; return VDM.room() && SUG.suelta(VDM.room()); }"); until(p, "() => JSON.parse(localStorage.vdmDemoDB).bib.sug['et:koer:es:chucho'].t.P1 === 2"); ok(tag, "D4 al cerrar o repetir sin haber terminado, se agrupa lo que haya y suma", db(p, "bib/sug/et:koer:es:chucho/t/P1") == 2, db(p, "bib/sug/et:koer:es:chucho")); ana.close()
        # ---------- partido: al final ----------
        cris = entra(pin, "Cristo"); g3 = db(p, f"rooms/{pin}/game/id"); p.evaluate("async () => { await GM.openSetup(null, { game: 'classic', mod: 'duel', banks: ['s1'], tmode: 'none', combo: false, troll: false, sfx: false, show: 'all', duel: { n: 7, timer: 120 } }); }"); p.wait_for_timeout(300); p.locator("#suGo").click(); until(p, "(g) => VDM.room().game.id !== g", g3); p.wait_for_timeout(300); p.click("#hStart")
        for _ in range(8):
            until(cris, "() => GM._ms() && GM._ms().q && !GM._ms().busy", n=80); t_ = cris.evaluate("[GM._ms().q.t, (GM._ms().q.I || {}).tipo || '']")
            if t_[1] == "traduce": escribe(cris, "#qBox", "kiilapea"); break
            if t_[0] == "etes": escribe(cris, "#qBox", "zzz")
            else: cris.locator("#qBox .opt, #qBox .vqo").first.click()
            cris.wait_for_timeout(2600)
        ok(tag, "D5 partido: entre preguntas no sale (no hay tiempo)", not cris.locator(".sugb").count()); p.evaluate("VDM.B.update(`rooms/${VDM.roomPin()}/game`, { st: 'end' })"); cris.wait_for_selector("#pSide .arow [data-sug]"); cap(cris, "partido")
        cris.locator("#pSide .arow", has_text="kiilapea").locator("[data-sug]").click(); until(p, "() => !!JSON.parse(localStorage.vdmDemoDB).bib.sug['es:calvo:et:kiilapea']"); ok(tag, "D6 al terminar el partido salen los fallos con el botón, y llega", db(p, "bib/sug/es:calvo:et:kiilapea/t") == {"P1": 1}); cris.close()

        # ---------- E. deberes, alumno con cuenta ----------
        hw = {"owner": "P1", "title": "Deberes", "game": "classic", "goal": 5, "groups": {"g1": "7A"}, "openAt": n0 - 9e6, "dueAt": n0 + 9e6, "due0": n0 + 9e6, "banks": ["Palabras"], "qs": [q for q in qs if q["qid"] in ("t1",)], "bk": [{"id": "s1", "name": "Palabras", "n": 4}], "at": n0, "motor": 1}
        put(p, "hw/h1", hw); put(p, "hwl/P1/g1/h1", {k: hw[k] for k in ("title", "game", "goal", "openAt", "dueAt", "at")}); put(p, f"students/{SID}", {"t": "P1", "u": "Sara", "v": 1, "grp": "g1", "av": "a01", "at": n0, "last": n0}); put(p, "uidmap/acc-sara", {"sid": SID, "t": "P1", "v": 1, "inv": "X"})
        p.evaluate("() => { const A = JSON.parse(localStorage.vdmDemoAuth || '{}'); A['sara@alumnos.vd-manager.app'] = { pw: '123456', uid: 'acc-sara' }; localStorage.vdmDemoAuth = JSON.stringify(A); }")
        s = page(); s.evaluate("sessionStorage.setItem('vdmDemoUser', JSON.stringify({ uid: 'acc-sara', name: '', anon: true, stu: true }))"); s.reload(); s.wait_for_timeout(900); s.evaluate("HW.openPlay('h1')"); escribe(s, "#hwBox", "kiilane"); s.wait_for_selector("#hwFb [data-sug]"); cap(s, "deberes"); s.click("#hwFb [data-sug]"); until(s, "() => /Gracias/.test(document.querySelector('.sugb').textContent)")
        x = db(p, f"hwsug/h1/{SID}"); ok(tag, "E1 deberes con cuenta: se guarda aparte y no cambia las respuestas", x and "kiilane" in json.dumps(x) and list(db(p, f"hwans/h1/{SID}").values())[0]["g"] == "kiilane", x)
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900); p.evaluate("HW.openDetail('h1')"); p.wait_for_selector("#hdSug [data-sg]"); ok(tag, "E2 en el detalle se ven ya, pero a 🛡 no van hasta que se cierran", "kiilane" in p.inner_text("#hdSug") and not db(p, "bib/sug/es:calvo:et:kiilane")); cap(p, "detalle")
        for k in ("hw/h1/dueAt", "hwl/P1/g1/h1/dueAt"): put(p, k, n0 - 1000)
        s.close(); p.reload(); p.wait_for_selector("#sDash.on"); until(p, "() => { const d = JSON.parse(localStorage.vdmDemoDB); return !!((d.bib.sug || {})['es:calvo:et:kiilane'] && (d.teachers.P1.sugh || {}).h1); }"); ok(tag, "E3 al pasar el plazo, se envían solas", (db(p, "bib/sug/es:calvo:et:kiilane") or {}).get("t") == {"P1": 1} and db(p, "teachers/P1/sugh/h1") == n0 - 1000)

        x = p.evaluate("""() => { const T = { vf: { vf: true }, vfp: { tipo: 'vf', vf_modo: 'palabra', correcta: ['sol'] }, elegir: { texto: 'koer', correcta: ['perro'], incorrectas: ['gato'] }, elegir_audio: { texto: 'perro', correcta: ['perro'], incorrectas: ['gato'] }, intrusa: { correcta: ['sol'], incorrectas: ['a', 'b', 'c'] }, hueco: { texto: 'Yo [soy] alto' }, ordena: { texto: 'yo soy alto' }, letras: { texto: 'perro' }, anagrama: { texto: 'perro' }, traduce: { texto: 'calvo', idioma_o: 'es', idioma: 'et', correcta: ['kiilakas'] }, escribe: { texto: 'koer', correcta: ['perro'] }, dictado: { texto: 'perro' }, voz: { texto: 'perro' }, ahorcado: { texto: 'perro' }, relaciona: { pares: [{ a: 'x', b: 'y' }, { a: 'z', b: 'w' }] }, clasifica: { texto: 'perro', grupo: 'A' }, tablero: { tipo: 'clasifica', grupos_q: [{ g: 'A', items: [{ t: 'x' }] }, { g: 'B', items: [{ t: 'y' }] }] }, auto: { palabra: { es: 'sol', et: 'päike' } } }, out = [];
          for (const [k, q] of Object.entries(T)) { try { const I = VQ.preparar({ tipo: k, ...q }, { pool: ['uno', 'dos', 'tres', 'cuatro'], grupos: ['A', 'B'], seed: 's' }); if (SUGL.de({ t: 'vq', I }) && k !== 'auto') out.push(k); } catch (e) { out.push('ERROR ' + k + ' ' + e.message); } } return out; }""")
        ok(tag, "E4 todos los tipos de pregunta: solo Elegir, Traduce y Escribe; ninguno da error", x == ["elegir", "traduce", "escribe"], x)
        # ---------- otro profesor propone lo mismo ----------
        p2 = page("P2", "Dos"); x = p2.evaluate("""async (q) => { await SUG._.procesa({ id: 'gx', sug: { a: { 0: { q: '0', w: 'kiilas', at: 1 } }, b: { 0: { q: '0', w: 'kiilas ', at: 1 } }, c: { 0: { q: '0', w: 'KIILAS', at: 1 } } }, qs: [q], bk: ['s1'] }, true); return JSON.parse(localStorage.vdmDemoDB).bib.sug['es:calvo:et:kiilas']; }""", qs[K["t1"]])
        ok(tag, "F1 dos profesores, una sola fila: 2 + 3", x["t"] == {"P1": 2, "P2": 3}, x)
        # ---------- 🛡 ----------
        ad = page("AD", "Admin"); until(ad, "() => CU.pending() >= 5"); n = len(db(ad, "bib/sug")); ok(tag, "G1 el aviso del menú suma las pendientes", ad.evaluate("CU.pending() - BIB.pending()") == n, [ad.evaluate("CU.pending()"), n]); nav(ad, "admin"); ad.click('[data-adt="sug"]'); ad.wait_for_selector("[data-sp]"); ad.wait_for_timeout(600); cap(ad, "admin"); x = ad.inner_text("#adBody")
        f = lambda k: ad.locator(f'[data-sp="{k}"]'); K1 = "es:calvo:et:kiilas"; r1 = f(K1).inner_text(); ok(tag, "G2 fila: «calvo → kiilas», propuesta por 5, lo que decía la tarjeta y Sõnaveeb; la más pedida, primero", "propuesta por 5" in r1 and "kiilakas" in r1 and "Sõnaveeb" in r1 and ad.locator("[data-sp]").first.get_attribute("data-sp") == K1, r1)
        f(K1).locator('[data-s="ia"]').click(); ad.wait_for_timeout(200); c = ad.evaluate("navigator.clipboard.readText()"); ok(tag, "G3 pregunta para una IA, lista para pegar", "«kiilas» (estonio)" in c and "«calvo» (español)" in c and "kiilakas" in c, c)
        f(K1).locator('[data-s="col"]').click(); until(ad, "(k) => !document.querySelector(`[data-sp='${k}']`)", K1); ok(tag, "G4 Coloquial: entra en la biblioteca común en los dos sentidos y sale de la lista", db(ad, "bib/pal/es:calvo:et:kiilas/st") == "col" and db(ad, "bib/dir/et/kiilas/es:calvo:et:kiilas") == {"l": "es", "w": "calvo", "st": "col", "n": 1} and db(ad, f"bib/sug/{K1}/st") == "col")
        K2 = "et:diivan:es:diván"; f(K2).locator('[data-s="ok"]').click(); until(ad, "(k) => !document.querySelector(`[data-sp='${k}']`)", K2); ok(tag, "G5 Aceptar: revisada", db(ad, "bib/pal/es:diván:et:diivan/st") == "ok"); K3 = "es:calvo:et:kiilane"; f(K3).locator('[data-s="no"]').click(); until(ad, "(k) => !document.querySelector(`[data-sp='${k}']`)", K3); ok(tag, "G6 Rechazar: no entra en la biblioteca", db(ad, f"bib/sug/{K3}/st") == "no" and not db(ad, "bib/pal/es:calvo:et:kiilane"))
        ad.locator("#toasts .seundo button").click(); until(ad, "(k) => !!document.querySelector(`[data-sp='${k}']`)", K3); ok(tag, "G6b ↩ Deshacer: vuelve a la lista (v0.45)", db(ad, f"bib/sug/{K3}/st") == "new"); f(K3).locator('[data-s="no"]').click(); until(ad, "(k) => !document.querySelector(`[data-sp='${k}']`)", K3)
        x = p2.evaluate("""async (q) => { for (const [i, w] of ['kiilane', 'kiilas'].entries()) await SUG._.procesa({ id: 'gy' + i, sug: { a: { 0: { q: '0', w, at: 1 } } }, qs: [q], bk: ['s1'] }, true); const S = JSON.parse(localStorage.vdmDemoDB).bib.sug; return [S['es:calvo:et:kiilane'], S['es:calvo:et:kiilas']]; }""", qs[K["t1"]]); ok(tag, "G7 lo ya decidido no vuelve a la lista", x[0]["st"] == "no" and "P2" not in x[0]["t"] and x[1]["t"]["P2"] == 3, x)
        x = p2.evaluate("BIB.trad('calvo', 'es', 'et')"); ok(tag, "G8 los demás profesores la ven al traducir, como coloquial", x and x[0]["t"] == "kiilas" and x[0]["st"] == "col", x)
        # ---------- sin diccionario o sin internet: espera ----------
        p2.evaluate("localStorage.setItem('vdmDemoFail', JSON.stringify({ get: 'bib/sug' }))"); p2.evaluate("""async (q) => { try { await SUG._.procesa({ id: 'gz', sug: { a: { 0: { q: '0', w: 'paljaspea', at: 1 } } }, qs: [q], bk: ['s1'] }, true); } catch (e) {} }""", qs[K["t1"]]); pend = db(p2, "teachers/P2/sugq/gz"); p2.evaluate("localStorage.removeItem('vdmDemoFail')"); p2.reload(); p2.wait_for_selector("#sDash.on"); until(p2, "() => !!JSON.parse(localStorage.vdmDemoDB).bib.sug['es:calvo:et:paljaspea']"); ok(tag, "H1 si se corta, se envía al volver a entrar", pend is True and db(p2, "bib/sug/es:calvo:et:paljaspea/t") == {"P2": 1} and not db(p2, "teachers/P2/sugq"))
        for l, w in (("et", "Ettepanekud"), ("en", "Suggestions")):
            ad.evaluate("(l) => { const s = document.getElementById('lang'); s.value = l; s.dispatchEvent(new Event('change')); }", l); ad.wait_for_timeout(300); x = ad.inner_text("#pAdm"); ok(tag, "I1 textos en " + l, not re.search(r"\bsg[A-Z]\w+", x) and w in x, x)
        ov2 = [q.evaluate("document.documentElement.scrollWidth - innerWidth") for q in (ad, p)] + [ov]; ok(tag, "I2 nada se sale por los lados", all(v <= 1 for v in ov2), ov2)
        # borrar la partida del historial borra sus sugerencias
        p.evaluate("(l) => { const s = document.getElementById('lang'); s.value = l; s.dispatchEvent(new Event('change')); }", "es"); nav(p, "games"); p.click('[data-vsub="hist"]'); p.locator(f'[data-hdel="{gid}"]').click(); p.click("#mOk"); p.wait_for_timeout(500); ok(tag, "I3 al borrar la partida, se borran sus sugerencias de mi cuenta (lo enviado se queda)", not db(p, f"teachers/P1/sugp/{gid}") and db(p, "bib/sug/es:calvo:et:kiilas"))
        b.close()

w = sys.argv[1] if len(sys.argv) > 1 else "all"
for m in ([False] if w == "d" else [True] if w == "m" else [False, True]): run(m)
ok("·", "sin errores de JavaScript", not errs, errs[:5])
f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8"); json.dump(ops, f); f.close()
r = subprocess.run(["node", os.path.join(HERE, "test-16a-reglas.js"), RULES, f.name], capture_output=True, text=True, cwd=HERE); print(r.stdout[-3000:].replace("correctas", "operaciones permitidas o denegadas como se esperaba"), r.stderr[-1500:])
ok("·", f"las {len(ops)} operaciones grabadas cuadran con las reglas de verdad", r.returncode == 0 and len(ops) > 60)
print(f"\n{sum(res)}/{len(res)} correctas"); sys.exit(0 if all(res) else 1)
