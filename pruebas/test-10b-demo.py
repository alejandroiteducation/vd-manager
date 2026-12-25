import sys, json, time, os
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "test-6b-demo.py"), encoding="utf8").read().split("def run")[0])
exec("def student" + open(os.path.join(_d, "test-8c-demo.py"), encoding="utf8").read().split("def student")[1].split("def drive_hw")[0])
DB = "(()=>JSON.parse(localStorage.getItem('vdmDemoDB')))()"
def mk(page, game, tmode=None, secs=None):
    page.evaluate("(g)=>HW.create({banks:['b1'], game:g})", game); page.wait_for_selector("#hfGo"); page.wait_for_timeout(300)
    if tmode: page.click(f"[data-ftmo={tmode}]"); page.wait_for_timeout(150)
    if secs: page.fill("#hfT", str(secs))
    if not page.locator("#pHw .chip.on").count(): page.locator("#pHw .chip").first.click(); page.wait_for_timeout(100)      # 14B: solo los grupos del formulario
    page.fill("#hfTitle", f"H {game} {tmode}"); page.click("#hfGo"); page.wait_for_timeout(1500)
    return [(k, h) for k, h in page.evaluate(DB + ".hw||{}").items() if h["title"] == f"H {game} {tmode}"][-1]
def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 780} if mobile else {"width": 1280, "height": 800}, has_touch=mobile, is_mobile=mobile)
        page = ctx.new_page(); page.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        page.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        login(page)
        # Flota: límite en Partido
        page.locator("[data-nav=create]:visible").first.click(); page.wait_for_timeout(200)
        page.locator("#menu button", has_text="Nueva partida").first.click(); page.wait_for_selector("#sHost.on"); page.wait_for_timeout(300)
        page.locator(".bp").first.click(); page.wait_for_timeout(300); page.click("#wzNext"); page.wait_for_timeout(300)
        page.click("[data-game=flota]"); page.wait_for_timeout(300)
        for _ in range(2):
            if page.locator("[data-fls]").count() == 0 and page.locator("#wzNext").count(): page.click("#wzNext"); page.wait_for_timeout(300)
        page.click("[data-mod=duel]"); page.wait_for_timeout(250)
        ok(tag + " Flota Partido: campo límite con 0 por defecto", page.locator("#suFlTd").count() == 1 and page.input_value("#suFlTd") == "0")
        page.click("[data-mod=ko]"); page.wait_for_timeout(250)
        ok(tag + " Flota Eliminatorias: sin campo de Partido, con el suyo", page.locator("#suFlTd").count() == 0 and page.locator("#suFlTl").count() == 1)
        page.click("[data-mod=duel]"); page.wait_for_timeout(250); page.fill("#suFlTd", "3"); page.click("[data-flm=bot]"); page.wait_for_timeout(200)
        page.click("#suGo"); page.wait_for_timeout(1500)
        lim = page.evaluate("(()=>{const r=Object.values(JSON.parse(localStorage.getItem('vdmDemoDB')).rooms||{});const g=r.map(x=>x.game).filter(Boolean).pop();return g&&g.fl?g.fl.lim:null})()")
        ok(tag + " Flota Partido: game.fl.lim = 3", lim == 3, lim)
        # deberes: formulario
        page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(600)
        page.evaluate("HW.create({banks:['b1']})"); page.wait_for_selector("#hfGo"); page.wait_for_timeout(300)
        ok(tag + " deberes Classic: 3 opciones de tiempo", page.locator("[data-ftmo]").count() == 3)
        page.click("[data-fgame=tenis]"); page.wait_for_timeout(200)
        ok(tag + " deberes Tenis: sin tiempo por pregunta", page.locator("[data-ftmo]").count() == 0)
        page.click("[data-fgame=free]"); page.wait_for_timeout(200)
        ok(tag + " deberes Libre: con tiempo por pregunta", page.locator("[data-ftmo]").count() == 3)
        page.click("[data-fgame=classic]"); page.wait_for_timeout(200)
        page.click("[data-ftmo=fixed]"); page.wait_for_timeout(200)
        ok(tag + " fijo: aparece el campo de segundos", page.locator("#hfT").count() == 1)
        page.click("#hfCancel"); page.wait_for_timeout(300)
        kN, hN = mk(page, "classic", "none")
        ok(tag + " deberes sin límite: ninguna pregunta con tm, tmode none", hN["tmode"] == "none" and not any("tm" in q for q in hN["qs"]))
        kF, hF = mk(page, "classic", "fixed", 5)
        ok(tag + " deberes fijo 5 s: todas con tm=5", hF["tmode"] == "fixed" and hF["timer"] == 5 and all(q.get("tm") == 5 for q in hF["qs"]))
        kT, hT = mk(page, "tenis", None)
        ok(tag + " deberes Tenis: sin tm", not any("tm" in q for q in hT["qs"]))
        # el alumno juega con tiempo
        student(page)
        page.evaluate("(id)=>HW.openPlay(id)", kF); page.wait_for_selector("#hwBox .qPrompt, #hwBox .vqbox", timeout=8000); page.wait_for_timeout(300)
        ok(tag + " alumno: barra de cuenta atrás visible", vis(page, "#hwQT"))
        page.wait_for_timeout(6200)
        ans = page.evaluate("(id)=>Object.values(Object.values(JSON.parse(localStorage.getItem('vdmDemoDB')).hwans[id])[0])", kF)
        ok(tag + " alumno: al agotarse, fallo guardado con ⏰", len(ans) >= 1 and ans[0]["g"] == "⏰" and "ok" not in ans[0] and ans[0].get("a") == "null", ans[:1])   # 13.0: sin veredicto
        ok(tag + " alumno: verdicto con Siguiente y sin barra", vis(page, "#hwNext") and not vis(page, "#hwQT"))
        page.click("#hwNext"); page.wait_for_timeout(500)
        ok(tag + " alumno: la siguiente pregunta vuelve a tener barra", vis(page, "#hwQT"))
        page.evaluate("(id)=>HW.openPlay(id)", kN); page.wait_for_selector("#hwBox .qPrompt, #hwBox .vqbox", timeout=8000); page.wait_for_timeout(300)
        ok(tag + " alumno: sin límite = sin barra", not vis(page, "#hwQT"))
        b.close()
for m in (False, True): run(m)
print(sum(1 for _, c in res if c), "correctas,", sum(1 for _, c in res if not c), "fallos"); print("ERRORES:", errs[:5])
