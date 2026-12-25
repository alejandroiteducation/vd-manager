import sys, json, time, os
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "test-6b-demo.py"), encoding="utf8").read().split("def run")[0])
exec(open(os.path.join(_d, "test-10b-demo.py"), encoding="utf8").read().split("def run")[0].split("DB = ")[1].join(["DB = ", ""]) if False else "")
DB = "(()=>JSON.parse(localStorage.getItem('vdmDemoDB')))()"
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"]); page = b.new_context(viewport={"width": 1280, "height": 800}).new_page()
    page.on("pageerror", lambda e: errs.append(str(e))); page.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
    login(page)
    page.evaluate("(g)=>HW.create({banks:['b1'], game:g})", "classic"); page.wait_for_selector("#hfGo"); page.wait_for_timeout(300)
    page.locator("#pHw .chip").first.click(); page.fill("#hfTitle", "HS"); page.click("#hfGo"); page.wait_for_timeout(1500)
    hid, hw = [(k, h) for k, h in page.evaluate(DB + ".hw||{}").items() if h["title"] == "HS"][-1]
    q = next(x for x in hw["qs"] if x.get("ck")); k = hw["qs"].index(q); bid = hw["bk"][q["bk"]]["id"]
    page.evaluate("""([id,k])=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB')); db.hwans=db.hwans||{}; db.hwans[id]={s1:{}};
      for(let i=0;i<12;i++) db.hwans[id].s1['a'+i]={k:k,ok:i<3,g:'x',ms:1000}; localStorage.setItem('vdmDemoDB',JSON.stringify(db));}""", [hid, k])
    page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(800)
    page.evaluate("(id)=>HW.openDetail ? HW.openDetail(id) : 0", hid); page.wait_for_timeout(600)
    if not vis(page, "#hdLoadQ"): page.locator("[data-nav=hw]:visible").first.click(); page.wait_for_timeout(500); page.locator(".hwrow, .hwcard, [data-hw]").first.click(); page.wait_for_timeout(600)
    ok("deberes: botón «por pregunta»", vis(page, "#hdLoadQ"))
    page.click("#hdLoadQ"); page.wait_for_timeout(1500)
    ck = q["ck"]
    st = page.evaluate("([b,c])=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB')); const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; return (db.teachers[u].stats||{})[b]}", [bid, ck])
    ok("estadística: 12 intentos, 3 aciertos guardados", st and st.get(ck) == {"n": 12, "ok": 3}, st)
    page.click("#hdBack") if vis(page, "#hdBack") else None; page.wait_for_timeout(300)
    page.evaluate("(id)=>HW.openDetail(id)", hid); page.wait_for_timeout(500)
    if vis(page, "#hdLoadQ"): page.click("#hdLoadQ"); page.wait_for_timeout(1500)
    st2 = page.evaluate("([b,c])=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB')); const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; return (db.teachers[u].stats||{})[b]}", [bid, ck])
    ok("estadística: reabrir «por pregunta» NO cuenta dos veces", st2 and st2.get(ck) == {"n": 12, "ok": 3}, st2)
    page.evaluate("""([id,k])=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB')); for(let i=0;i<3;i++) db.hwans[id].s1['b'+i]={k:k,ok:true,g:'x',ms:1}; localStorage.setItem('vdmDemoDB',JSON.stringify(db));}""", [hid, k])
    page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(800); page.evaluate("(id)=>HW.openDetail(id)", hid); page.wait_for_timeout(500)
    if vis(page, "#hdLoadQ"): page.click("#hdLoadQ"); page.wait_for_timeout(1500)
    st3 = page.evaluate("([b,c])=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB')); const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; return (db.teachers[u].stats||{})[b]}", [bid, ck])
    ok("estadística: respuestas nuevas suman solo la diferencia (15/6)", st3 and st3.get(ck) == {"n": 15, "ok": 6}, st3)
    b.close()
print(sum(1 for _, c in res if c), "correctas,", sum(1 for _, c in res if not c), "fallos"); print("ERRORES:", errs[:5])
