"""Pruebas de la v0.46: 🏀 Baloncesto, todos contra todos y a ritmo propio (js/jugadas.js, js/basket.js, js/bask-cine.js), en clase y en ▶ Solo contra la máquina.
v0.46-b2: también en deberes (con cuenta, 🔗 y «Libre elección») y en 👤 Individual. v0.46-b3: la respuesta, en su franja y sola; la jugada, sola; el final, en dos pantallas.
Uso: python3 test-46-demo.py [clase|sinimg|solo|deberes|ind|all]
Necesita las otras pruebas en la misma carpeta y la copia DEMO en http://localhost:8765/ (ci.sh la prepara)."""
import sys, os, json, time, re
_d = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _d)
exec(compile(open(os.path.join(_d, "test-45b2-demo.py"), encoding="utf8").read().split('\nif __name__ == "__main__":')[0], os.path.join(_d, "test-45b2-demo.py"), "exec"))
CINE = "document.querySelector('.jgj')&&document.querySelector('.jgj').classList.contains('cine')"      # la jugada, a pantalla entera
def mide(pg, L):
    x = pg.evaluate(TAPA)
    if x is not None: L.append(x)
NOM = ["Ana", "Berta", "Carl", "Dana"]
TAPA = """(sels)=>{if(!document.querySelector(".cine"))return null;const e=document.querySelector('.jgal .jgesc');if(!e)return 0;const r=e.getBoundingClientRect();let mal=0;for(let i=1;i<8;i++)for(let j=1;j<8;j++){const x=document.elementFromPoint(r.left+r.width*i/8,r.top+r.height*j/8);if(!x||!e.contains(x))mal++}return mal}"""      # puntos de la cancha que tapa otra cosa
def sala(p, n=4, minu="3", sinimg=False):
    b, ctx = newctx(p, False)
    if sinimg: ctx.route("**/img/bask/**", lambda r: r.abort())
    page = newpage(ctx, "T"); login(page); nueva(page); page.click("[data-game=basket]"); page.wait_for_selector("#suMin"); page.wait_for_timeout(600); page.fill("#suMin", minu); page.click("#suGo"); page.wait_for_timeout(1300); pin = pin_of(page); S = []
    for i in range(n):
        pg = newpage(ctx, NOM[i]); pg.set_viewport_size(dict(zip(("width", "height"), ((390, 780), (390, 780), (1366, 768), (360, 640))[i]))); pg.goto(URL + "?pin=" + pin); pg.wait_for_selector("#jPin"); pg.fill("#jPin", pin); pg.fill("#jName", NOM[i]); pg.click("#jGo"); pg.wait_for_timeout(500); pg.locator("#avGrid > *").first.click(); pg.click("#avGo"); pg.wait_for_timeout(600); S.append(pg)
    return b, ctx, page, pin, S
def marc(page, pin): r = room(page, pin); P = r.get("players") or {}; return {(P.get(u) or {}).get("name", u): v for u, v in r["sc"].items()}
def libre(pg, ms=15000): pg.wait_for_function("(()=>{const p=GM._ps();return !!p&&(p.over||!!(p.ar&&p.q&&!p.busy))})()", timeout=ms)
def tira(pg, k, bien=True):
    """contesta con la jugada k ya decidida (None: la que salga). Si el robot no sabe contestar ese tipo de pregunta, prueba con la siguiente"""
    pg.evaluate("k=>{window.__so=window.__so||BASKET.sortea;BASKET.sortea=k?()=>k:window.__so}", k); t0 = time.time(); cu = "cor" if bien else "wr"
    while time.time() - t0 < 60:
        libre(pg); a = pg.evaluate("c=>GM._ps()[c]", cu)
        if contesta(pg, bien, "#qBox"):
            pg.wait_for_timeout(200)
            if pg.evaluate("c=>GM._ps()[c]", cu) > a: return
        elif pg.evaluate("GM._ps().q&&!GM._ps().busy"): pg.wait_for_timeout(250)
def cofre_(pg): pg.wait_for_selector(".jgesc button:not([aria-disabled=true])", timeout=8000); pg.locator(".jgesc button:not([aria-disabled=true])").first.click(force=True)
CUR = "(()=>{const h=HW._test.play()||HW._ip();return h&&h.q&&!h.busy&&h.k!=null&&!document.querySelector('#gChest.on')?h.k:null})()"
def partido(page, bien, fin, tope=200):
    """juega hasta que sale «fin» (selector). Devuelve cuántas ha contestado, los segundos y lo que tapaba la cancha en cada jugada"""
    t0 = time.time(); n = 0; tapa = []; viejo = None; desde = t0
    while time.time() - t0 < tope and not page.locator(fin).count():
        if page.locator("#hdGo:visible").count(): return n, time.time() - t0, tapa
        c = page.locator(".jgal .jgesc button:not([aria-disabled=true]):visible")
        if c.count():
            try: c.first.click(timeout=800, force=True)
            except Exception: pass
            page.wait_for_timeout(200); continue
        if page.evaluate("document.querySelector('#sHw').classList.contains('cine')") and not page.locator(".jgesc button").count(): mide(page, tapa); page.wait_for_timeout(300); continue
        q = page.evaluate(CUR)
        if q is not None:
            if q != viejo: viejo, desde = q, time.time()
            elif time.time() - desde > 2.5 and page.evaluate("!!HW._test.play()"): page.evaluate("HW._test.pon(null)"); page.wait_for_timeout(150); continue
            page.wait_for_timeout(500)
            if contesta(page, bien(n), "#hwBox"): n += 1; continue
        page.wait_for_timeout(120)
    return n, time.time() - t0, tapa
def crea_hw(page, g, goal, extra=()):
    page.evaluate("(g)=>HW.create({banks:['b1'], game:g})", g); page.wait_for_selector("#hfGo"); page.wait_for_timeout(500)
    for s in extra: page.click(s); page.wait_for_timeout(200)
    if not page.locator("#pHw .chip.on").count(): page.locator("#pHw .chip").first.click(); page.wait_for_timeout(100)
    tit = "D46 " + g; page.fill("#hfGoal", str(goal)); page.fill("#hfTitle", tit); page.click("#hfGo"); page.wait_for_timeout(1300); return [(k, x) for k, x in db(page)["hw"].items() if x["title"] == tit][-1]
def e_deb46(p, tag, mob):
    b, ctx = newctx(p, mob); page = newpage(ctx, tag); login(page); page.evaluate("()=>HW.create({banks:['b1'], game:'basket'})"); page.wait_for_selector("#hfGo"); page.wait_for_timeout(400)
    ok(tag + " formulario: minutos, nivel y tiempo por pregunta; sin «Todos iguales»", page.locator("[data-farn]").count() == 3 and page.locator("[data-farl]").count() == 3 and page.locator("[data-ftmo]").count() == 3 and page.locator("#hfArIg").count() == 0)
    hid, h = crea_hw(page, "basket", 3, ("[data-farn='2']", "[data-farl=easy]")); ok(tag + " el deber guarda juego, minutos y nivel, y las preguntas van sin reloj", h["game"] == "basket" and h["ar"]["min"] == 2 and h["ar"]["lv"] == "easy" and all("tm" not in q for q in h["qs"]), h.get("ar"))
    alumno_demo(page); page.evaluate("(id)=>{HW.openPlay(id)}", hid); page.wait_for_selector("#jgGo", timeout=15000); page.wait_for_timeout(700); ok(tag + " antes de empezar: chica o chico, y el botón a la vista", page.locator("[data-jgsx]").count() == 2 and page.evaluate("document.querySelector('#jgGo').getBoundingClientRect().bottom<=innerHeight")); page.screenshot(path=f"/tmp/t46_{tag[0]}_previa.png")
    page.click("#jgGo"); page.wait_for_selector(".jgcl li", timeout=9000); page.wait_for_timeout(900); m = page.evaluate("(()=>{const h=document.querySelector('#hud');return [h.scrollWidth<=h.clientWidth+1,[...h.children].every(x=>x.getBoundingClientRect().right<=innerWidth+1&&x.getBoundingClientRect().left>=-1),h.innerText.replace(/\\s+/g,' ')]})()"); ok(tag + " marcador: puesto, puntos, reloj y objetivo, sin salirse", m[0] and m[1] and "🎯 0/3" in m[2] and "⏱" in m[2], m); page.screenshot(path=f"/tmp/t46_{tag[0]}_hw.png")
    n, s1, tp = partido(page, lambda i: i != 1, "#hwTnNew", 60); ok(tag + " a los 3 aciertos, «objetivo conseguido»", page.locator("#hdGo:visible").count() == 1 and db(page)["hwres"][hid]["s1"].get("done") is True, n); t1 = page.inner_text("#hClock"); r1 = page.inner_text(".jgcl"); page.wait_for_timeout(4000); ok(tag + " mientras tanto, el partido espera", page.inner_text("#hClock") == t1 and page.inner_text(".jgcl") == r1, (t1, page.inner_text("#hClock")))
    page.click("#hdGo"); page.wait_for_timeout(500); n2, s2, tp2 = partido(page, lambda i: i % 5 != 3, "#hwTnNew", 190); page.wait_for_timeout(1500); uno = page.locator("#jgSoPod canvas:visible").count() == 1 and page.locator(".jgrs li:visible").count() == 5 and not page.locator("#hwTnNew:visible").count(); aciertos(page); D = db(page); r = D["hwres"][hid]["s1"]; an = D["hwans"][hid]["s1"]; me = D["stp"]["s1"]["me"]
    ok(tag + " el partido acaba solo: primero podio y clasificación; luego, tus aciertos y «Otra vez»", uno and page.locator("#hwTnNew:visible").count() == 1 and page.locator(".jqan:visible").count() == 1 and "jgj" not in page.evaluate("document.querySelector('#sHw').className"), (n, n2, round(s1 + s2))); page.screenshot(path=f"/tmp/t46_{tag[0]}_hwfin.png", full_page=True)
    ok(tag + " dura los 2 minutos elegidos", 105 < s1 + s2 < 165, round(s1 + s2)); ok(tag + " se guarda cada respuesta (nota = aciertos, no puntos del partido)", r["n"] == len(an) == r["cor"] + r["wr"] and r["n"] >= 8, r); ok(tag + " da monedas, hasta 10", 0 < me["coins"] <= 10, me); ok(tag + " nada encima de las jugadas", tp + tp2 and max(tp + tp2) == 0, tp + tp2)
    page.click("#hwTnNew"); page.wait_for_selector(".jgcl li", timeout=9000); page.wait_for_timeout(500); ok(tag + " otro partido, de cero, y el objetivo sigue hecho", page.locator(".jgcl .yo strong").inner_text() == "0" and "🎯 ✔" in page.inner_text("#hud"), page.inner_text("#hud")); page.click("#hwExit"); page.wait_for_timeout(700); ok(tag + " ← sale y no queda nada en marcha", page.evaluate("[HW._test.play(),document.querySelector('#sHw').classList.contains('jgj')]") == [None, False])
    # un deber de 🏀 de la v0.45 (1 contra 1): se juega con el nuevo
    page.evaluate("(id)=>{const d=JSON.parse(localStorage.vdmDemoDB);d.hw[id].ar={fut:5,bas:7,lv:'med',ig:false};localStorage.vdmDemoDB=JSON.stringify(d)}", hid); page.reload(); page.wait_for_timeout(1500); login(page) if page.locator("#sHome.on").count() else None; alumno_demo(page); page.evaluate("(id)=>{HW.openPlay(id)}", hid); page.wait_for_selector("#jgGo", timeout=15000); page.click("#jgGo"); page.wait_for_selector(".jgcl li", timeout=9000); page.wait_for_timeout(700); ok(tag + " los deberes viejos de 🏀 se abren con el juego nuevo (4 minutos)", re.search(r"⏱ (4:00|3:5\d)", page.inner_text("#hud")) is not None, page.inner_text("#hud")); b.close()
    # «Libre elección» con «Sin límite»: sin reloj, a 20 preguntas
    b, ctx = newctx(p, mob); page = newpage(ctx, tag + "L"); login(page); hid, h = crea_hw(page, "free", 200); alumno_demo(page); page.evaluate("(id)=>{HW.openPlay(id)}", hid); page.wait_for_selector("[data-pg=basket]", timeout=15000); page.click("[data-pg=basket]"); page.wait_for_selector("#jgGo", timeout=15000); page.click("#jgGo"); page.wait_for_selector(".jgcl li", timeout=9000); page.wait_for_timeout(700); tx = page.inner_text("#hud"); ok(tag + " «Libre elección» sin límite: ningún reloj, 20 preguntas", "⏱" not in tx and "1/20" in tx, tx)
    page.wait_for_timeout(9000); ok(tag + " y los rivales no juegan mientras piensas", all(x == "0" for x in page.eval_on_selector_all(".jgcl strong", "e=>e.map(x=>x.textContent)")), page.inner_text(".jgcl")); vis = []
    n, s, tp = partido(page, lambda i: (vis.append(page.locator("#hwQT").count()), i % 6 != 4)[1], "#hwTnNew", 260); page.wait_for_timeout(700); ok(tag + " acaba a las 20, sin ningún reloj por medio", page.locator("#hwTnNew").count() == 1 and db(page)["hwres"][hid]["s1"]["n"] == 20 and not any(vis), (n, db(page)["hwres"][hid]["s1"]["n"], vis)); ok(tag + " los rivales también puntúan", sum(int(x) for x in page.eval_on_selector_all(".jgrs li:not(.yo) strong", "e=>e.map(x=>x.textContent)")) > 8, page.inner_text(".jgrs")); b.close()
def e_ind46(p, tag, mob):
    b, ctx = newctx(p, mob); page = newpage(ctx, tag); login(page); d = page.evaluate("()=>HW.indPublish('b1')"); pg = newpage(ctx, tag + "a"); pg.goto(URL + "?fc=" + str(d)); pg.wait_for_selector("[data-ing=basket]", timeout=9000); pg.click("[data-ing=basket]"); pg.wait_for_selector("#jgGo", timeout=15000); pg.wait_for_timeout(500); pg.locator("[data-jgsx=chico]").click(); pg.click("#jgGo"); pg.wait_for_selector(".jgcl li", timeout=9000); pg.wait_for_timeout(700)
    ok(tag + " 👤: marcador con ✕, puesto, puntos y reloj de 4 minutos", re.search(r"⏱ (4:00|3:5\d)", pg.inner_text("#hud")) is not None and pg.locator("#indX").count() == 1, pg.inner_text("#hud")); pg.screenshot(path=f"/tmp/t46_{tag[0]}_ind.png")
    n, s, tp = partido(pg, lambda i: i % 5 != 2, "#hwTnNew", 300); pg.wait_for_timeout(1000); ok(tag + " 👤: el partido acaba con podio y se puede repetir", pg.locator("#hwTnNew").count() == 1 and pg.locator(".jgrs li").count() == 5 and 225 < s < 290, (n, round(s))); ok(tag + " 👤: nada encima de las jugadas", tp and max(tp) == 0, tp); pg.screenshot(path=f"/tmp/t46_{tag[0]}_indfin.png", full_page=True); pg.click("#hwTnNew"); pg.wait_for_selector(".jgcl li", timeout=9000); pg.wait_for_timeout(400); ok(tag + " 👤: otro partido, de cero", pg.locator(".jgcl .yo strong").inner_text() == "0"); pg.click("#indX"); pg.wait_for_timeout(800); ok(tag + " 👤: ✕ sale y no queda nada en marcha", pg.evaluate("[HW._ip(),document.querySelector('#sHw').classList.contains('jgj')]") == [None, False]); b.close()
def e_clase(p, tag):
    b, ctx, page, pin, S = sala(p); ok(tag + " en la sala se elige chica o chico", S[0].locator("[data-jgsx]").count() == 2); page.click("#hStart"); [libre(x, 25000) for x in S]; A, B, C, D = S; N = lambda: {k: (v.get("score") or 0) for k, v in marc(page, pin).items()}
    for x in S: x.evaluate("BASKET.franjas=()=>[]")
    tira(A, "triple"); A.wait_for_function(CINE); A.wait_for_timeout(500); t1 = A.evaluate(TAPA); libre(A); tira(A, "mate"); libre(A); tira(C, "libre"); C.wait_for_function(CINE); C.wait_for_timeout(500); t2 = C.evaluate(TAPA); libre(C); ok(tag + " la jugada se ve entera: nada encima, en móvil y en ordenador", t1 == 0 and t2 == 0, (t1, t2)); ok(tag + " triple 3, mate 2, tiro libre 1", (N()["Ana"], N()["Carl"]) == (5, 1), N())
    tira(C, "tiro", False); v = C.evaluate("(()=>{const f=document.querySelector('.jqf.ko'),q=document.querySelector('#qBox');if(!f)return null;const r=f.getBoundingClientRect();return [r.top>=56&&r.bottom<=q.getBoundingClientRect().top+1,f.innerText.length>12,!document.querySelector('.jgj').classList.contains('cine'),!!q.innerText.trim()]})()"); t0 = time.time(); C.wait_for_function(CINE, timeout=9000); seg = time.time() - t0
    w = C.evaluate("[!document.querySelector('.jqf'),document.querySelector('.jgal .jgesc').getBoundingClientRect().height>300]"); ok(tag + " al fallar, primero la respuesta, en su franja y con la pregunta; a los 4 s, el fallo, solo", v == [True] * 4 and w == [True] * 2 and 3 < seg < 6, (v, w, round(seg, 1))); libre(C)
    x = N(); tira(D, "rebote"); libre(D); page.wait_for_timeout(500); y = N(); ok(tag + " rebote: 2 o 3 puntos del que más tiene", y["Dana"] in (2, 3) and x["Ana"] - y["Ana"] == y["Dana"], (x, y)); ok(tag + " y se le dice en la franja, no encima de la pregunta", "rebote" in A.inner_text(".jgband") or A.locator(".toast").count() == 0, A.inner_text(".jgband"))
    lider = max(((k, v) for k, v in N().items() if k != "Berta"), key=lambda z: z[1])[0]; tira(B, "robo"); libre(B); page.wait_for_timeout(400); L = S[NOM.index(lider)]; x = N(); tira(L, "triple"); libre(L); page.wait_for_timeout(600); y = N(); ok(tag + " robo: la siguiente canasta del primero son 2 puntos para quien roba", y[lider] == x[lider] and y["Berta"] == x["Berta"] + 2, (lider, x, y))
    tira(B, "falta"); cofre_(B); libre(B); page.wait_for_timeout(400); f = [k for k, v in marc(page, pin).items() if any(z["k"] == "falta" for z in (v.get("jg") or {}).get("p") or [])]; ok(tag + " falta: le toca a uno", len(f) == 1, f); x = N(); F = S[NOM.index(f[0])]; tira(F, "mate"); libre(F); y = N(); ok(tag + " falta: su próxima canasta no vale", y[f[0]] == x[f[0]], (x, y))
    x = N(); tira(C, "asistencia"); cofre_(C); libre(C); page.wait_for_timeout(600); y = N(); ok(tag + " asistencia: 2 para quien la da y 2 para otro", y["Carl"] == x["Carl"] + 2 and sum(y.values()) == sum(x.values()) + 4, (x, y))
    A.evaluate("BASKET.franjas=()=>[0.0001]"); tira(A, None); libre(A); page.wait_for_timeout(500); M = marc(page, pin); ok(tag + " tapón: afecta a toda la clase", all(any(z["k"] == "tapon" for z in (M[k].get("jg") or {}).get("p") or []) for k in ("Berta", "Carl", "Dana")), {k: (v.get("jg") or {}).get("p") for k, v in M.items()})
    x = N()["Berta"]; B.reload(); B.wait_for_function("GM._ps()&&GM._ps().ar&&GM._ps().q", timeout=25000); ok(tag + " al recargar sigue con sus puntos y sus ataques pendientes", B.evaluate("[GM._ps().score,GM._ps().jg.p.length]") == [x, 1])
    page.locator("#jgEnd").click(); page.click("#mOk"); page.wait_for_selector("#jgPod canvas", timeout=9000); page.wait_for_timeout(1500); ok(tag + " resultados: primero el podio, solo", page.locator("#jgPod canvas:visible").count() == 1 and not page.locator("#rInf:visible, .jqan:visible").count()); aciertos(page); tx = page.inner_text("#hBody"); ok(tag + " y después, el % de la clase y cada alumno con sus aciertos", page.locator(".jqan:visible").count() == 1 and page.locator(".jqli li:visible").count() == 4 and all(x in tx for x in NOM), tx[:200]); b.close()
    # sobre la bocina: una última pregunta y no se espera a quien se ha ido
    b, ctx, page, pin, S = sala(p, 2, "1"); page.click("#hStart"); [libre(x, 25000) for x in S]; [tira(x, "tiro") for x in S]; fin = room_game(page, pin)["endAt"]; page.wait_for_function("t=>VDM.B.now()>t+400" if page.evaluate("!!window.VDM&&!!VDM.B&&!!VDM.B.now") else "t=>Date.now()>t+400", arg=fin, timeout=90000)
    [libre(x) for x in S]; ok(tag + " bocina: «Tu última pregunta» en el móvil", all("última pregunta" in x.inner_text(".jgband") for x in S), [x.inner_text(".jgband") for x in S]); x = N() if False else {k: v.get("score") for k, v in marc(page, pin).items()}; [tira(z, None) for z in S]; t0 = time.time(); page.wait_for_function("p=>JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[p].game.st==='end'", arg=pin, timeout=40000); y = {k: v.get("score") for k, v in marc(page, pin).items()}
    ok(tag + " bocina: vale 3 y el partido acaba al contestar todos", all(y[k] == x[k] + 3 for k in x) and time.time() - t0 < 25, (x, y)); b.close()
def e_sinimg(p, tag):
    b, ctx, page, pin, S = sala(p, 1, "1", True); page.click("#hStart"); A = S[0]; libre(A, 25000); tira(A, "triple"); A.wait_for_function(CINE); A.wait_for_timeout(400); tx = A.inner_text(".jgal"); libre(A); ok(tag + " sin imágenes, la jugada sale escrita y se puede jugar (un solo alumno)", "TRIPLE" in tx.upper() and "+3" in tx and marc(page, pin)["Ana"].get("score") == 3, tx); errs[:] = [e for e in errs if "ERR_FAILED" not in str(e)]; b.close()
def e_solo46(p, tag, mob):
    b, ctx = newctx(p, mob); comoweb(ctx); page = newpage(ctx, tag); login(page); solo_abre(page); page.locator("#menu button", has_text="Solo").first.click(); page.wait_for_selector("[data-soj]", timeout=15000); page.wait_for_timeout(400); antes = json.dumps(db(page), sort_keys=True); page.click("[data-soj=basket]"); page.wait_for_selector("#soVis canvas", timeout=15000); page.wait_for_timeout(300)
    ok(tag + " ficha: minutos, nivel, chica o chico y la cancha", page.locator("[data-sol]").count() == 3 and page.locator("[data-solv]").count() == 3 and page.locator("#soVis canvas").count() >= 1); page.click("[data-sol='2']"); page.wait_for_timeout(300); page.click("#soGo"); page.wait_for_selector(".jgcl li", timeout=15000); page.wait_for_timeout(800)
    ok(tag + " cuatro rivales a la vista y el marcador arriba", page.locator(".jgcl li").count() == 5 and page.evaluate("Math.round(document.querySelector('#hwTop').getBoundingClientRect().top)") == 60 and page.evaluate("scrollY") == 0); t0 = time.time(); n = 0; tapa = []; viejo = None; desde = t0
    while time.time() - t0 < 190 and not page.locator("#soOtra").count():
        q = page.evaluate("(()=>{const h=HW._test.play();return h&&h.q&&!h.busy&&h.k!=null?h.k:null})()"); c = page.locator(".jgesc button:not([aria-disabled=true]):visible")
        if c.count():
            try: c.first.click(timeout=800, force=True)
            except Exception: pass
            page.wait_for_timeout(200); continue
        if page.evaluate("document.querySelector('#sHw').classList.contains('cine')") and not page.locator(".jgesc button").count(): mide(page, tapa); page.wait_for_timeout(400); continue
        if q is not None:
            if q != viejo: viejo, desde = q, time.time()
            elif time.time() - desde > 2.5: page.evaluate("HW._test.pon(null)"); page.wait_for_timeout(150); continue
            page.wait_for_timeout(1200)
            if contesta(page, n % 5 != 3, "#hwBox"): n += 1; continue
        page.wait_for_timeout(120)
    seg = time.time() - t0; tx = page.inner_text(".solfin") if page.locator(".solfin").count() else ""; ok(tag + " el partido acaba solo a los dos minutos, con podio y clasificación", 110 < seg < 165 and page.locator(".jgrs li").count() == 5 and "de 5" in tx, (round(seg), n, tx[:160])); ok(tag + " nada encima de las jugadas", tapa and max(tapa) == 0, tapa); ok(tag + " los rivales también puntúan", sum(int(x) for x in page.eval_on_selector_all(".jgrs li:not(.yo) strong", "e=>e.map(x=>x.textContent)")) > 8)
    page.click("#soOtra"); page.wait_for_selector(".jgcl li", timeout=9000); page.wait_for_timeout(600); ok(tag + " «Otra vez»: otro partido, de cero", page.locator(".jgcl .yo strong").inner_text() == "0"); page.go_back(); page.wait_for_timeout(600); ok(tag + " «Atrás» vuelve a los juegos y no queda nada en marcha", page.locator("[data-soj]").count() == 11 and "jgj" not in page.evaluate("document.querySelector('#sHw').className")); ok(tag + " no ha escrito nada en la base", json.dumps(db(page), sort_keys=True) == antes); b.close()

if __name__ == "__main__":
    cual = sys.argv[1] if len(sys.argv) > 1 else "all"
    with sync_playwright() as p:
        for k, f in {"clase": lambda: e_clase(p, "clase"), "sinimg": lambda: e_sinimg(p, "sinimg"), "solo": lambda: (e_solo46(p, "D solo", False), e_solo46(p, "M solo", True)), "deberes": lambda: (e_deb46(p, "D deberes", False), e_deb46(p, "M deberes", True)), "ind": lambda: (e_ind46(p, "D ind", False), e_ind46(p, "M ind", True))}.items():
            if cual in ("all", k):
                t0 = time.time()
                try: f()
                except Exception as e: ok(k + " sin excepciones", False, str(e)[:900])
                print(f"   {k}: {time.time() - t0:.0f} s")
    malos = [x for x in errs if "favicon" not in str(x)]; ok("sin errores de JavaScript", not malos, malos[:4]); n = sum(1 for r in res if r[1]); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
