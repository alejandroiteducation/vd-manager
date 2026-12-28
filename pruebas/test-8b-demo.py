"""Pruebas de la Fase 8B (Tenis en Eliminatorias, Liga y pizarra) en modo demo con navegador automático.
Uso: python3 test-8b-demo.py d|m [setup|ko3|dc|take|league|board|all]
Necesita test-8a-demo.py y test-6b-demo.py en la misma carpeta y la copia demo (FIREBASE_CONFIG = null) en http://localhost:8765/."""
import sys, os, time, importlib.util
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("m8a", os.path.join(here, "test-8a-demo.py")); M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)
T = M.T; res = []; errs = M.errs
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + ((" " + str(extra)) if (extra and not cond) else ""), flush=True)

ST = """(pin)=>{ const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}'); const room=(db.rooms||{})[pin]; if(!room||!room.game) return null; const g=room.game;
 let uid=null; try{uid=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid}catch(e){}
 let best=null; for(const [id,m] of Object.entries(g.mt||{})) if(m.a===uid||m.b===uid){ if(!best||(m.r||0)>=(best[1].r||0)) best=[id,m]; }
 if(!best) return {st:g.st, nomatch:true};
 const [id,m]=best; if(m.why==='bye') return {st:g.st, bye:true, r:m.r, id};
 const r=TN.replay(m,(room.md||{})[id],Date.now()); const nx=r.nx;
 return {st:g.st, id, r:m.r, w:m.w||null, why:m.why||null, win:r.s.win, i:r.i, mine: nx? [m.a,m.b][nx.who]===uid && !(m.tk&&m.tk[uid]&&r.i>=m.tk[uid].from) : false,
   q: nx? g.qs[r.qi]:null, avail:r.avail, now:Date.now(), me:[m.a,m.b].indexOf(uid)} }"""
def game(page, pin): return page.evaluate("(p)=>JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[p].game", pin)
def db(page): return page.evaluate("()=>JSON.parse(localStorage.getItem('vdmDemoDB'))")

def setup_tennis(page, mod, tweak=None):
    M.to_tennis(page); page.click("[data-game=tenis]"); page.wait_for_timeout(300)
    for _ in range(2):
        if page.locator("[data-tnf]").count() == 0 and page.locator("#wzNext").count(): page.click("#wzNext"); page.wait_for_timeout(300)
    if mod != "duel": page.click(f"[data-mod={mod}]"); page.wait_for_timeout(300)
    M.only_types(page, ["tf", "ipick", "qpick", "etes", "qwrite", "iwrite"])
    if tweak: tweak(page)

def drive(pages, pin, policy, until, maxsec=420, tick=None):
    """pages: {nombre: page}. policy(nombre) -> 'correct' | 'wrong' | 'idle'. until(): True para terminar."""
    t0 = time.time(); last = {n: None for n in pages}
    while time.time() - t0 < maxsec:
        if until(): return True
        for n, pg in list(pages.items()):
            try: s = pg.evaluate(ST, pin)
            except Exception: continue
            if not s or s.get("nomatch") or s.get("bye") or s.get("win") is not None or s.get("w"): continue
            key = (s["id"], s["i"])
            if s["mine"] and s["q"] and s["now"] >= s["avail"] and last[n] != key and pg.locator("#qBox .opt:not([disabled]), #qBox #gIn").count():
                a = policy(n)
                if a in ("correct", "wrong"):
                    if M.answer(pg, s, a == "correct"): last[n] = key; pg.wait_for_timeout(250)
                else: last[n] = key
        if tick: tick()
        time.sleep(0.25)
    return False

def scenario_setup(mobile):
    tag = ("M" if mobile else "D") + "-8B-setup"
    with sync_playwright() as p:
        b, ctx = M.newctx(p, mobile); page = M.newpage(ctx, tag); T.login(page)
        M.to_tennis(page); page.click("[data-game=tenis]"); page.wait_for_timeout(300)
        for _ in range(2):
            if page.locator("[data-tnf]").count() == 0 and page.locator("#wzNext").count(): page.click("#wzNext"); page.wait_for_timeout(300)
        ok(tag + " el Tenis ofrece 3 modalidades (Partido, Eliminatorias, Liga)", page.locator("[data-mod]").count() == 3, page.locator("[data-mod]").count())
        page.click("[data-mod=ko]"); page.wait_for_timeout(300)
        ok(tag + " Eliminatorias: formato, límite por partido y variante (A/C)", page.locator("[data-tnf]").count() == 5 and page.locator("#suTl").count() == 1 and page.locator("[data-kot]").count() == 2)
        ok(tag + " Eliminatorias: sin rival ni nivel de máquina, sin nº de preguntas", page.locator("[data-tnm]").count() == 0 and page.locator("[data-tnb]").count() == 0 and page.locator("#suDn").count() == 0)
        ok(tag + " límite por defecto 5 min (v0.46-b3, Alejandro)", page.input_value("#suTl") == "5")
        page.fill("#suTl", "3"); page.click("[data-kot=C]"); page.wait_for_timeout(200)
        ok(tag + " el límite se conserva al cambiar de variante", page.input_value("#suTl") == "3")
        page.click("[data-mod=league]"); page.wait_for_timeout(300)
        ok(tag + " Liga: formato y selector de liga, sin límite ni troleo", page.locator("[data-tnf]").count() == 5 and page.locator("#suLeague").count() == 1 and page.locator("#suTl").count() == 0 and page.locator("#suTroll").count() == 0)
        page.click("[data-mod=duel]"); page.wait_for_timeout(300)
        ok(tag + " Partido: rival y máquina como en la 8A", page.locator("[data-tnm]").count() == 2 and page.locator("[data-tnb]").count() == 3)
        b.close()

def scenario_ko3(mobile):
    tag = ("M" if mobile else "D") + "-ko3"
    with sync_playwright() as p:
        b, ctx = M.newctx(p, mobile); page = M.newpage(ctx, tag + "T"); T.login(page)
        def tw(pg): pg.click("[data-tnf=g1]"); pg.fill("#suTl", "2")
        setup_tennis(page, "ko", tw); page.click("#suGo"); page.wait_for_timeout(1500)
        pin = M.pin_of(page); g = game(page, pin)
        ok(tag + " partida: ko de tenis, límite 2 min, 1 cuadro", g["mod"] == "ko" and g["gm"] == "tenis" and g["tn"]["lim"] == 2 and g["tn"]["mode"] == "pairs", g.get("tn"))
        pg = {n: M.join(ctx, pin, n, tag + n) for n in ("Ana", "Beto", "Carla")}; page.wait_for_timeout(800)
        page.click("#hStart"); page.wait_for_timeout(2000)
        g = game(page, pin); mt = list(g["mt"].values()); tn = [m for m in mt if m.get("tn")]; by = [m for m in mt if m.get("why") == "bye"]
        ok(tag + " ronda 1: 1 partido + 1 descanso (3 alumnos)", len(tn) == 1 and len(by) == 1, [list(m.keys()) for m in mt])
        ok(tag + " el partido lleva su límite de tiempo (dl = inicio + 2 min)", tn and tn[0]["tn"].get("dl") == tn[0]["at"] + 120000, tn[0]["tn"].get("dl") if tn else None)
        ok(tag + " cuadro G1 con 3 jugadores y ronda 1", g["ko"]["groups"][0]["id"] == "G1" and len(g["ko"]["groups"][0]["ids"]) == 3 and g["ko"]["groups"][0]["r"] == 1)
        ok(tag + " cabecera del profesor: cuadros en juego y sin botón «siguiente»", "1" in page.inner_text("#dTop") and page.locator("#koNext").count() == 0, page.inner_text("#dTop"))
        # el que descansa practica
        byu = by[0]["a"]; name = [n for n in pg if ST and pg[n].evaluate("()=>JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid") == byu][0]
        pg[name].wait_for_timeout(1200)
        ok(tag + " el que descansa ve el aviso y una pregunta de práctica", pg[name].locator(".tbadge").count() >= 1 and pg[name].locator("#qBox .opt, #qBox #gIn").count() >= 1, pg[name].inner_text("#pBody")[:100])
        pol = lambda n: "correct" if n == "Ana" else "wrong"
        # ronda 1 termina → el cuadro avanza solo
        drive(pg, pin, pol, lambda: (game(page, pin)["ko"]["groups"] or [{}])[0].get("r", 1) >= 2 or game(page, pin)["st"] == "end", maxsec=240)
        g = game(page, pin); gr = g["ko"]["groups"]
        ok(tag + " el cuadro avanza solo a la ronda 2 con 2 jugadores (ganador + descanso)", gr and gr[0]["r"] == 2 and len(gr[0]["ids"]) == 2, gr)
        ok(tag + " variante A: el perdedor queda eliminado", len(g["ko"]["elim"]) == 1, g["ko"].get("elim"))
        lo = list(g["ko"]["elim"].keys())[0]; lname = [n for n in pg if pg[n].evaluate("()=>JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid") == lo][0]
        pg[lname].wait_for_timeout(1200)
        ok(tag + " el eliminado elige Espectador / Afición / Entrenamiento", pg[lname].locator("[data-ro]").count() == 3)
        pg[lname].click("[data-ro=train]"); pg[lname].wait_for_timeout(800)
        ok(tag + " Entrenamiento: practica sin puntuar", pg[lname].locator("#qBox .opt, #qBox #gIn").count() >= 1)
        # ronda 2 → final
        drive({n: p2 for n, p2 in pg.items() if n != lname}, pin, pol, lambda: game(page, pin)["st"] == "end", maxsec=300)
        g = game(page, pin)
        ok(tag + " el torneo termina", g["st"] == "end", g["st"])
        rk = g["ko"]["rank"]; uid = {n: pg[n].evaluate("()=>JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid") for n in pg}
        ok(tag + " Ana (siempre acierta) es 1.ª y hay 3 posiciones", rk.get(uid["Ana"]) == 1 and len(rk) == 3, rk)
        page.wait_for_selector("#rsGo", timeout=20000); movil44.aciertos(page); body = page.inner_text("#hBody")      # v0.46-b3: primero el podio y después las tablas
        ok(tag + " resultados: podio, partidos del Tenis y tabla de estadísticas", page.locator(".mcard.tn").count() >= 2 and page.locator(".tntab").count() == 1, body[:120])
        page.locator(".mcard.tn").first.click(); page.wait_for_timeout(500)
        ok(tag + " clic en un partido: ventana con estadísticas y golpe a golpe", page.locator(".tnshots tr").count() >= 5 and page.locator(".tnpair").count() >= 1)
        page.keyboard.press("Escape"); page.wait_for_timeout(300)
        b.close()

def scenario_dc(mobile, tourney):
    tag = ("M" if mobile else "D") + ("-dc" if tourney else "-relevo")
    with sync_playwright() as p:
        b, ctx = M.newctx(p, mobile); page = M.newpage(ctx, tag + "T"); T.login(page)
        setup_tennis(page, "ko" if tourney else "duel", lambda pg: pg.click("[data-tnf=g1]"))
        if not tourney: page.click("[data-tnm=pairs]")
        page.click("#suGo"); page.wait_for_timeout(1500); pin = M.pin_of(page)
        pg = {n: M.join(ctx, pin, n, tag + n) for n in ("Ana", "Beto")}; page.wait_for_timeout(600)
        page.click("#hStart"); page.wait_for_timeout(2500)
        pg["Beto"].close(); gone = {"Ana": pg["Ana"]}
        pol = lambda n: "correct"
        if tourney:
            drive(gone, pin, pol, lambda: game(page, pin)["st"] == "end", maxsec=300)
            g = game(page, pin); m = [x for x in g["mt"].values() if x.get("tn")][0]
            ok(tag + " el torneo acaba: pierde por no contestar (dc) y gana Ana", g["st"] == "end" and m.get("why") == "dc", (g["st"], m.get("why")))
            uid = pg["Ana"].evaluate("()=>JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid"); ok(tag + " gana Ana", m.get("w") == uid)
            page.wait_for_timeout(2500)
            movil44.aciertos(page); ok(tag + " resultados: «por no contestar»", "no contestar" in page.inner_text("#hBody") or page.locator(".mcard.tn").count() >= 1)
        else:
            drive(gone, pin, pol, lambda: any("tk" in x for x in game(page, pin)["mt"].values()) or game(page, pin)["st"] == "end", maxsec=200)
            g = game(page, pin); m = [x for x in g["mt"].values() if x.get("tn")][0]
            ok(tag + " amistoso: la máquina relevó a Beto (tk) y el partido sigue sin darle la derrota", "tk" in m and len(m["tk"]) == 1 and not m.get("w"), list(m.keys()))
            uid = pg["Ana"].evaluate("()=>JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid")
            drive(gone, pin, pol, lambda: game(page, pin)["st"] == "end" or any(x.get("w") for x in game(page, pin)["mt"].values()), maxsec=300)
            g = game(page, pin); m = [x for x in g["mt"].values() if x.get("tn")][0]
            ok(tag + " el partido acaba por marcador (nadie pierde por incomparecencia)", m.get("w") and m.get("why") in ("score", "limit"), (m.get("w"), m.get("why")))
        b.close()

def scenario_league(mobile):
    tag = ("M" if mobile else "D") + "-liga"
    with sync_playwright() as p:
        b, ctx = M.newctx(p, mobile); page = M.newpage(ctx, tag + "T"); T.login(page)
        setup_tennis(page, "league", lambda pg: pg.click("[data-tnf=g1]"))
        page.click("#suGo"); page.wait_for_timeout(2000); pin = M.pin_of(page); g = game(page, pin)
        ok(tag + " partida: Tenis, Partido enlazado a una liga (lg), formato g1", g["gm"] == "tenis" and g["mod"] == "duel" and g.get("lg") and g["tn"]["f"] == "g1", {k: g.get(k) for k in ("gm", "mod", "lg")})
        pg = {}
        for n, pinv in (("Ana", "1234"), ("Beto", "4321")):
            p2 = M.join(ctx, pin, n, tag + n); pg[n] = p2; p2.wait_for_timeout(500)
            p2.click("#lgNew"); p2.wait_for_timeout(300); p2.fill("#lgName", n); p2.fill("#lgPin", pinv); p2.fill("#lgPin2", pinv); p2.click("#lgGo"); p2.wait_for_timeout(1500)
        page.wait_for_timeout(1500)
        g = game(page, pin); ok(tag + " los dos alumnos se identifican en la liga", len(g.get("lk", {})) == 2, g.get("lk"))
        ok(tag + " vestíbulo del profesor muestra la liga", "📅" in page.inner_text("#hBody"))
        page.click("#hStart"); page.wait_for_timeout(2500)
        pol = lambda n: "correct" if n == "Ana" else "wrong"
        drive(pg, pin, pol, lambda: game(page, pin)["st"] == "end", maxsec=300)
        page.wait_for_timeout(4000)
        d = db(page); u = list(d["teachers"].keys())[0]; L = list(d["teachers"][u]["leagues"].values())[0]; mem = {m["n"]: m for m in L["mem"].values()}
        ok(tag + " liga: Ana 3 puntos (victoria) y Beto 1 (derrota)", mem.get("Ana", {}).get("pts") == 3 and mem.get("Beto", {}).get("pts") == 1, {k: v.get("pts") for k, v in mem.items()})
        ok(tag + " liga: jornadas, victorias y golpes guardados", mem["Ana"]["w"] == 1 and mem["Ana"]["j"] == 1 and mem["Beto"]["j"] == 1 and mem["Beto"]["tot"] > 0 and len(L.get("rounds", {})) == 1, mem.get("Ana"))
        ok(tag + " historial guardado", len([x for x in d["teachers"][u].get("games", {}).values()]) == 1)
        b.close()

def scenario_board(mobile):
    tag = ("M" if mobile else "D") + "-pizarra"
    with sync_playwright() as p:
        b, ctx = M.newctx(p, mobile); page = M.newpage(ctx, tag); T.login(page)
        page.evaluate("GM.openBoard()"); page.wait_for_selector("[data-bm=tenis]"); page.wait_for_timeout(300)
        ok(tag + " pizarra: modo Tenis disponible", page.locator("[data-bm=tenis]").count() == 1)
        page.click("[data-bm=tenis]"); page.wait_for_timeout(300)
        ok(tag + " Tenis: formatos g1/g3/s1 y sin nº de preguntas", page.locator("[data-bf]").count() == 3 and page.locator("#bdQ").count() == 0)
        if page.locator("[data-bank]:checked").count() == 0: page.locator("[data-bank]").first.check(); page.wait_for_timeout(300)
        for ty in ("ipick", "tf", "qpick"):
            if page.locator(f"[data-ty={ty}]:not(.on):not([disabled])").count(): page.click(f"[data-ty={ty}]"); page.wait_for_timeout(100)
        page.click("[data-bf=g1]"); page.click("#bdGo"); page.wait_for_timeout(600)
        ok(tag + " marcador de tenis con 2 equipos y etiqueta del golpe", page.locator(".tnb .tnr").count() == 2 and page.locator(".tnlbl").count() == 1, page.inner_text("#sBoard")[:120])
        n_ok = 0; fixed = False; guard = 0
        while page.locator("#bdAgain").count() == 0 and guard < 200:
            guard += 1
            if page.locator("#bdQ .opt:not([disabled])").count():
                page.locator("#bdQ .opt:not([disabled])").first.click(); page.wait_for_timeout(120)
                if not fixed and page.locator("#bdFix").count():
                    cls = page.locator(".bdres").first.get_attribute("class"); page.click("#bdFix"); page.wait_for_timeout(150)
                    cls2 = page.locator(".bdres").first.get_attribute("class"); fixed = True
                    ok(tag + " corregir ✔↔✘ cambia el resultado del golpe", ("ok" in cls) != ("ok" in cls2), (cls, cls2))
                if page.locator("#bdNext").count(): page.click("#bdNext"); page.wait_for_timeout(100)
            elif page.locator("#bdRev").count(): page.click("#bdRev"); page.wait_for_timeout(100); (page.click("#bdOk") if page.locator("#bdOk").count() else None); page.wait_for_timeout(100)
            elif page.locator("#bdSkip").count(): page.click("#bdSkip"); page.wait_for_timeout(100)
        ok(tag + " el partido de pizarra termina con ganador y tabla", page.locator("#bdAgain").count() == 1 and page.locator(".tnpair").count() == 1, guard)
        b.close()

if __name__ == "__main__":
    mobile = len(sys.argv) > 1 and sys.argv[1] == "m"; which = sys.argv[2] if len(sys.argv) > 2 else "all"
    if which in ("setup", "all"): scenario_setup(mobile)
    if which in ("board", "all"): scenario_board(mobile)
    if which in ("ko3", "all"): scenario_ko3(mobile)
    if which in ("dc", "all"): scenario_dc(mobile, True)
    if which in ("take", "all"): scenario_dc(mobile, False)
    if which in ("league", "all"): scenario_league(mobile)
    bad = [n for n, c in res if not c]
    print("\nErrores de página:", errs[:8] if errs else "ninguno"); print(f"\n{len(res) - len(bad)}/{len(res)} correctas"); sys.exit(1 if bad or errs else 0)
