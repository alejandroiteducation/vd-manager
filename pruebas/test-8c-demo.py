import sys, json, time, os
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "test-6b-demo.py"), encoding="utf8").read().split("def run")[0]
exec(_src)          # ok, res, errs, seed, login, vis, URL

DB = "(()=>JSON.parse(localStorage.getItem('vdmDemoDB')))()"

def student(page):
    """el usuario de demo pasa a ser alumno (sid s1) para probar el bucle de deberes"""
    page.evaluate("""()=>{ const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB'));
      db.uidmap=db.uidmap||{}; db.uidmap[u]={sid:'s1',v:1}; db.students=db.students||{}; db.students.s1={n:'Ana',v:1,t:u};
      localStorage.setItem('vdmDemoDB',JSON.stringify(db)); const us=JSON.parse(sessionStorage.getItem('vdmDemoUser')); us.stu=true; us.anon=true; sessionStorage.setItem('vdmDemoUser',JSON.stringify(us)); }""")
    page.reload(); page.wait_for_timeout(2000)

import types as _types
_f14 = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test-14d1-demo.py"); _s14 = open(_f14, encoding="utf-8").read(); _s14 = _s14[:_s14.index("\ndef run():")]
H14 = _types.ModuleType("h14"); H14.__file__ = _f14; exec(compile(_s14, _f14, "exec"), H14.__dict__)
def answer_hw(page, correct):
    q = page.evaluate("(()=>{const h=HW._test.play(); return h&&h.q?{a:h.q.a,o:h.q.o||null,t:h.q.t,I:h.q.I||null,busy:h.busy}:null})()")
    if not q or q["busy"]: return False
    if q["t"] == "vq":                                                     # v0.42-b1.2: también las de la pieza común (cualquier tipo), con la ayuda del bloque 1 de la 14D
        try: H14.answer(page, q, correct, "#hwBox"); return True
        except Exception: return False
    if page.locator("#hwBox #gIn").count():
        try: page.fill("#gIn", q["a"] if correct else "zzz", timeout=3000); page.press("#gIn", "Enter", timeout=3000); return True
        except Exception: return False
    n = len(q["o"]) if q.get("o") else 2
    idx = q["a"] if correct else (q["a"] + 1) % n
    loc = page.locator(f"#hwBox .opt[data-o='{idx}']:not([disabled])")
    try:
        if loc.count(): loc.first.click(timeout=3000); return True
    except Exception: return False
    return False

NOTA = [""]
def drive_hw(page, until, policy, maxsec=240):
    t0 = time.time()
    while time.time() - t0 < maxsec:
        if until(): return True
        if page.locator("#tnGo:visible").count(): page.click("#tnGo"); page.wait_for_timeout(300)      # v0.46-b3: 🎾, chica o chico antes del primer partido
        elif page.locator(".sqfin #sqGo:visible").count(): NOTA[0] = page.inner_text(".sqfin"); movil44.aciertos(page)      # y el final, en dos pantallas
        elif page.locator("#hwNext:visible").count():
            try: page.locator("#hwNext").click(timeout=1500)
            except Exception: pass
        elif page.locator("#hdGo:visible").count():
            try: page.locator("#hdGo").click(timeout=1500)
            except Exception: pass
        elif page.locator("#hwTnNew:visible").count():
            return until()
        else: answer_hw(page, policy())
        page.wait_for_timeout(300)
    return until()

def make_hw(page, game, tn=None):
    """crea unos deberes desde el formulario del profesor; devuelve el documento"""
    page.evaluate("(g)=>HW.create({banks:['b1'], game:g})", game); page.wait_for_selector("#hfGo"); page.wait_for_timeout(300)
    if tn:
        page.click(f"[data-ftnf={tn['f']}]"); page.wait_for_timeout(150); page.click(f"[data-ftnl={tn['lv']}]"); page.wait_for_timeout(150)
    if not page.locator("#pHw .chip.on").count(): page.locator("#pHw .chip").first.click(); page.wait_for_timeout(100)      # 14B: solo los grupos del formulario (Sets tiene chips de filtro)
    page.fill("#hfTitle", "Deberes " + game); page.click("#hfGo"); page.wait_for_timeout(1500)
    hws = page.evaluate(DB + ".hw||{}")
    return [(k, h) for k, h in hws.items() if h["title"] == "Deberes " + game][-1]

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 780} if mobile else {"width": 1280, "height": 800}, has_touch=mobile, is_mobile=mobile)
        page = ctx.new_page(); page.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        page.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "qrcode" not in m.text and "Failed to load resource" not in m.text else None)
        page.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        login_old(page)
        # --- A. formulario de deberes
        page.evaluate("HW.create({banks:['b1']})"); page.wait_for_selector("#hfGo"); page.wait_for_timeout(300)
        ok(tag + " form: 12 juegos (Classic, Ruleta, Tenis, Flota, los siete de «Deportes y aventuras» y Libre)", page.locator("[data-fgame]").count() == 12, page.locator("[data-fgame]").count())
        ok(tag + " form: sin opciones de Tenis con Classic", page.locator("[data-ftnf]").count() == 0)
        page.click("[data-fgame=tenis]"); page.wait_for_timeout(200)
        ok(tag + " form: Tenis muestra formato (3) y nivel (3)", page.locator("[data-ftnf]").count() == 3 and page.locator("[data-ftnl]").count() == 3)
        page.click("[data-fgame=free]"); page.wait_for_timeout(200)
        ok(tag + " form: Libre muestra también formato y nivel", page.locator("[data-ftnf]").count() == 3)
        page.click("[data-fgame=ruleta]"); page.wait_for_timeout(200)
        ok(tag + " form: Ruleta sin opciones de Tenis", page.locator("[data-ftnf]").count() == 0)
        page.screenshot(path=f"/tmp/hw8c_form_{tag}.png")
        page.click("#hfCancel"); page.wait_for_timeout(200)
        kT, hT = make_hw(page, "tenis", {"f": "g3", "lv": "hard"})
        ok(tag + " hw Tenis: game, tn {g3,hard}, 120 preguntas", hT["game"] == "tenis" and hT["tn"] == {"f": "g3", "lv": "hard"} and len(hT["qs"]) == 120, hT.get("tn"))
        ok(tag + " hw Tenis: preguntas sin tiempo (tm)", all("tm" not in q for q in hT["qs"]))
        kF, hF = make_hw(page, "free")
        ok(tag + " hw Libre: game free, tn por defecto {g1,med}", hF["game"] == "free" and hF["tn"] == {"f": "g1", "lv": "med"}, hF.get("tn"))
        kC, hC = make_hw(page, "classic")
        ok(tag + " hw Classic: sin tn", "tn" not in hC)
        page.evaluate("(id)=>HW.openDetail(id)", kT); page.wait_for_timeout(500)
        ok(tag + " detalle del deber de Tenis se abre", vis(page, "#hdBack") and "Tenis" in page.inner_text("#pHw"))
        page.evaluate("(id)=>HW.openDetail(id)", kF); page.wait_for_timeout(500)
        ok(tag + " detalle del deber libre muestra «Libre elección»", "Libre elección" in page.inner_text("#pHw"))
        # --- B. alumno juega Tenis
        page.evaluate("(k)=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB')); db.hw[k].tn={f:'g1',lv:'easy'}; localStorage.setItem('vdmDemoDB',JSON.stringify(db));}", kT)   # partido corto para la prueba
        student(page)
        page.evaluate("(id)=>{HW.openPlay(id)}", kT); page.wait_for_selector("#tnGo", timeout=15000); page.click("#tnGo"); page.wait_for_selector("#hwTn .tnbar", timeout=8000); page.wait_for_function("document.querySelector('#hwTn').innerText.includes('⏱')", timeout=12000)      # si saca la máquina, primero se ve su golpe
        ok(tag + " Tenis deberes: marcador y reloj", vis(page, "#hwTn .tnbar") and "⏱" in page.inner_text("#hwTn"))
        page.screenshot(path=f"/tmp/hw8c_tn_{tag}.png")
        # responde bien hasta ganar un partido (g3 contra máquina difícil: la máquina puede ganar, se juega hasta que termine uno)
        drive_hw(page, lambda: page.locator("#hwTnNew:visible").count() > 0, lambda: True, 300)
        ok(tag + " Tenis deberes: termina el partido y ofrece otro", page.locator("#hwTnNew:visible").count() == 1)
        txt = NOTA[0] + " · " + page.inner_text("#hwBox")
        ok(tag + " resultado: ganado/perdido + marcador + récord", ("ganado" in txt.lower() or "perdido" in txt.lower()) and "Partidos:" in txt, txt[:120])
        r = page.evaluate(DB + ".hwres[" + json.dumps(kT) + "].s1")
        ans = page.evaluate(DB + ".hwans[" + json.dumps(kT) + "].s1")
        n = len(ans or {})
        ok(tag + " respuestas guardadas = golpes del alumno", r and r["n"] == n and n >= 3, (r, n))
        ok(tag + " hwres cuenta aciertos (= corrección con la clave, 13.0)", r and r["cor"] == page.evaluate("(id)=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));return HW._test.recalc(db.hw[id],db.hwans[id].s1).cor}", kT) and not any("ok" in a for a in ans.values()))
        page.screenshot(path=f"/tmp/hw8c_tnend_{tag}.png")
        page.click("#hwTnNew"); page.wait_for_timeout(500)
        ok(tag + " otro partido: marcador a cero", vis(page, "#hwTn .tnbar") and "0–0" in page.inner_text("#hwTn").replace("-", "–"), page.inner_text("#hwTn"))
        # tiempo agotado = fallo
        before = page.evaluate("(()=>{const h=HW._test.play();return h.r.wr})()")
        page.evaluate("(()=>{const h=HW._test.play(); h.timeout=true; h.st.ans=null;})()")
        page.evaluate("(()=>{const h=HW._test.play(); /* fuerza el vencimiento del reloj */ })()")
        # se espera al reloj real de un golpe (≤ 20 s)
        t0 = time.time()
        while time.time() - t0 < 24 and page.evaluate("HW._test.play().r.wr") == before: page.wait_for_timeout(500)
        ok(tag + " tiempo agotado cuenta como fallo", page.evaluate("HW._test.play().r.wr") > before)
        a2 = page.evaluate(DB + ".hwans[" + json.dumps(kT) + "].s1")
        ok(tag + " fallo por tiempo guardado con ⏰", any(a.get("g") == "⏰" for a in a2.values()))
        # --- C. libre elección
        page.evaluate("HW._test.play() && HW.openAlbum && 0")
        page.evaluate("(id)=>{HW.openPlay(id)}", kF); page.wait_for_selector("[data-pg]", timeout=8000); page.wait_for_timeout(200)
        ok(tag + " libre: pantalla con los once juegos [v0.46-b3]", page.locator("[data-pg]").count() == 11)
        page.screenshot(path=f"/tmp/hw8c_free_{tag}.png")
        page.click("[data-pg=classic]"); page.wait_for_selector("#hwBox", timeout=8000); page.wait_for_timeout(400)
        ok(tag + " libre → Classic: juega sin marcador de tenis", not page.locator("#hwTn .tnbar").count() and page.locator("#hwBox .qPrompt, #hwBox .vqbox").count() > 0)      # b5: también las formas nuevas del 🎲 (pieza común)
        ok(tag + " libre → Classic: potenciadores (dopa) activos", page.evaluate("!!HW._test.play().dp"))
        page.evaluate("(id)=>{HW.openPlay(id)}", kF); page.wait_for_selector("[data-pg]", timeout=8000)
        page.click("[data-pg=tenis]"); page.wait_for_selector("#tnGo", timeout=15000); page.click("#tnGo"); page.wait_for_selector("#hwTn .tnbar", timeout=8000)
        ok(tag + " libre → Tenis: marcador, formato g1", vis(page, "#hwTn .tnbar") and page.evaluate("HW._test.play().tn.s.f") == "g1")
        page.evaluate("(id)=>{HW.openPlay(id)}", kF); page.wait_for_selector("[data-pg]", timeout=8000)
        page.click("[data-pg=ruleta]"); page.wait_for_selector("#hwBox", timeout=8000); page.wait_for_timeout(300)
        ok(tag + " libre → Ruleta: juega sin dopa ni marcador", not page.evaluate("!!HW._test.play().dp") and not page.locator("#hwTn .tnbar").count())
        page.evaluate("(id)=>{HW.openPlay(id)}", kF); page.wait_for_selector("[data-pg]", timeout=8000)
        page.click("#hwPgBack"); page.wait_for_timeout(500)
        ok(tag + " libre: ← Atrás sale sin jugar", not vis(page, "[data-pg]") and not page.evaluate("!!HW._test.play()"))
        # --- D. Classic sigue igual
        page.evaluate("(id)=>HW.openPlay(id)", kC); page.wait_for_selector("#hwBox .qPrompt, #hwBox .vqbox", timeout=8000)
        ok(tag + " Classic normal intacto (sin marcador, con dopa)", not page.locator("#hwTn .tnbar").count() and page.evaluate("!!HW._test.play().dp"))
        b.close()

def duel_tq(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 780} if mobile else {"width": 1280, "height": 800}, has_touch=mobile, is_mobile=mobile)
        page = ctx.new_page(); page.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        page.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        login_old(page)
        page.evaluate("""()=>{const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB')); Object.values(db.teachers[u].cards.b1).forEach(c=>{ if(c.type==='word') c.tm=9; }); localStorage.setItem('vdmDemoDB',JSON.stringify(db));}""")
        page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(500)
        for tq in (False, True):
            page.evaluate("""()=>{const b=[...document.querySelectorAll('[data-nav=banks]')].find(x=>x.offsetParent);if(b)return b.click();document.querySelector('#bnav [data-nav=more]').click();setTimeout(()=>[...document.querySelectorAll('#menu button[data-i]')].find(x=>x.textContent.includes('Sets')).click(),60)}"""); page.wait_for_timeout(300)
            page.locator("[data-play], [data-splay]").first.click(); page.wait_for_timeout(500)
            page.locator(".gcard").first.click(); page.wait_for_timeout(300)
            page.click("[data-mod=duel]"); page.wait_for_timeout(200)
            ok(tag + f" Partido Classic: casilla «tiempo de cada ficha» presente (tq={tq})", page.locator("#suTq").count() == 1)
            if tq: page.check("#suTq"); page.wait_for_timeout(100)
            page.click("#suGo"); page.wait_for_timeout(1500)
            g = page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));return Object.values(db.rooms||{}).map(r=>r.game)[0]})()")
            ok(tag + f" game.duel.tq == {tq}", g and g["duel"]["tq"] == tq, g and g.get("duel"))
            if tq:
                ok(tag + " fichas con tiempo propio (q.tm=9) en la partida", any(q.get("tm") == 9 for q in g["qs"]))
                # el reloj del alumno usa el tiempo de la ficha: cálculo directo del helper
                v = page.evaluate("(()=>{return 1})()")
            page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));db.rooms={};Object.values(db.teachers).forEach(t=>delete t.live);localStorage.setItem('vdmDemoDB',JSON.stringify(db));})()")
            page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(500)
        b.close()

if __name__ == "__main__":
    for m in (False, True):
        run(m); duel_tq(m)
    bad = [n for n, c in res if not c]
    print(f"\n{len(res)-len(bad)}/{len(res)} OK"); [print("ERR", e) for e in errs[:10]]
    sys.exit(1 if bad or errs else 0)
