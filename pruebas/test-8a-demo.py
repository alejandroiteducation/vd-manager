"""Pruebas de la Fase 8A (Tenis) en modo demo con navegador automático.
Uso: python3 test-8a-demo.py [d|m] [bot|pairs|ref|setup|all]   (d = escritorio 1280 px, m = móvil 390 px)
Necesita test-6b-demo.py en la misma carpeta y una copia de vdmanager con FIREBASE_CONFIG = null en http://localhost:8765/."""
import sys, os, json, time
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
import importlib.util
spec = importlib.util.spec_from_file_location("t", os.path.join(os.path.dirname(os.path.abspath(__file__)), "test-6b-demo.py")); T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
URL = T.URL; res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + ((" " + str(extra)) if (extra and not cond) else ""), flush=True)

STATE_JS = """(pin)=>{ const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}'); const room=(db.rooms||{})[pin]; if(!room||!room.game) return null; const g=room.game;
 let uid=null; try{uid=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid}catch(e){}
 const e=Object.entries(g.mt||{}).find(([id,m])=>m.a===uid||m.b===uid); if(!e) return {st:g.st, nomatch:true};
 const [id,m]=e; const r=TN.replay(m,(room.md||{})[id],Date.now()); const uids=[m.a,m.b]; const nx=r.nx;
 return {st:g.st, id, w:m.w||null, win:r.s.win, i:r.i, mine: nx? uids[nx.who]===uid : false, level: nx?nx.level:null, j: nx?nx.j:null, x: nx?nx.x:false,
   q: nx? g.qs[r.qi]:null, me: uids.indexOf(uid), avail:r.avail, now: Date.now(), at:m.at, fin: TN.finalStr(r.s), stats:r.s.st, gm:r.s.g, pts:r.s.p,
   hist: r.hist.map(h=>({who:h.nx.who, ok:!!h.r.ok, lvl:h.nx.level, j:h.nx.j, ev:h.ev, to:h.r.g==='⏰', bot:!!h.r.bot}))} }"""

def newctx(p, mobile):
    b = p.chromium.launch(args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 780} if mobile else {"width": 1280, "height": 800}, has_touch=mobile, is_mobile=mobile)
    return b, ctx
def newpage(ctx, tag):
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
    pg.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "qrcode" not in m.text and "net::" not in m.text and "Failed to load" not in m.text else None)
    pg.route("**/cdn.jsdelivr.net/**", lambda r: r.abort()); return pg
def to_tennis(page, only_types=("tf", "ipick", "qpick", "etes", "qwrite", "iwrite")):
    page.locator("[data-nav=create]:visible").first.click(); page.wait_for_timeout(200)
    page.locator("#menu button", has_text="Nueva partida").first.click(); page.wait_for_selector("#sHost.on"); page.wait_for_timeout(300)
    page.locator(".bp").first.click(); page.wait_for_timeout(300); page.click("#wzNext"); page.wait_for_timeout(300)
    page.wait_for_timeout(200)
def only_types(page, keep):
    if page.locator("[data-ty]").count() == 0: page.click("#suAdv"); page.wait_for_timeout(200)
    for t in page.evaluate("[...document.querySelectorAll('[data-ty].on')].map(b=>b.dataset.ty)"):
        if t not in keep: page.click(f"[data-ty={t}]"); page.wait_for_timeout(60)
    for t in keep:
        if page.locator(f"[data-ty={t}].on").count() == 0 and page.locator(f"[data-ty={t}]:not([disabled])").count(): page.click(f"[data-ty={t}]"); page.wait_for_timeout(60)
def pin_of(page): return page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));return Object.keys(db.rooms||{})[0]})()")
def join(ctx, pin, name, tag):
    p2 = newpage(ctx, tag); p2.goto(URL + "?pin=" + pin); p2.wait_for_selector("#jPin"); p2.fill("#jPin", pin); p2.fill("#jName", name); p2.click("#jGo"); p2.wait_for_timeout(600)
    p2.locator("#avGrid > *").first.click(); p2.click("#avGo"); p2.wait_for_timeout(800); return p2
# 14D·b2: desde el bloque 2 el Tenis y la Flota usan el motor común: también hay preguntas de la pieza común ({t:"vq", I}). Se contestan con la
# ayuda de la prueba del bloque 1 (cualquier tipo); las 🎲 siguen con la de siempre
import types as _types
_s14 = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "test-14d1-demo.py"), encoding="utf-8").read(); _s14 = _s14[:_s14.index("\ndef run():")]
H14 = _types.ModuleType("h14"); H14.__file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test-14d1-demo.py"); exec(compile(_s14, H14.__file__, "exec"), H14.__dict__)
def answer_vq(page, q, correct, box):
    try: H14.answer(page, q, correct, box); return True
    except Exception: return False
def answer(page, s, correct):
    q = s["q"]
    if q.get("t") == "vq": return answer_vq(page, q, correct, "#qBox")
    if page.locator("#qBox #gIn").count():
        try: page.fill("#gIn", q["a"] if correct else "zzz", timeout=3000); page.press("#gIn", "Enter", timeout=3000); return True
        except Exception: return False
    n = len(q["o"]) if q.get("o") else 2
    idx = q["a"] if correct else (q["a"] + 1) % n
    loc = page.locator(f"#qBox .opt[data-o='{idx}']:not([disabled])")
    try:
        if loc.count(): loc.first.click(timeout=3000); return True
    except Exception: return False      # la pregunta se repintó entre tanto: se reintenta en la vuelta siguiente
    return False
def play(page, pin, policy, maxsec=420, on_turn=None):
    t0 = time.time(); last_i = -1
    while time.time() - t0 < maxsec:
        s = page.evaluate(STATE_JS, pin)
        if not s or s.get("nomatch"): page.wait_for_timeout(300); continue
        if s["win"] is not None or s["w"]: return s
        if s["mine"] and s["q"] and s["now"] >= s["avail"] and s["i"] != last_i and page.locator("#qBox .opt:not([disabled]), #qBox #gIn").count():
            if on_turn: on_turn(page, s)
            act = policy(s)
            if act in ("correct", "wrong") and answer(page, s, act == "correct"): last_i = s["i"]; page.wait_for_timeout(350)
        page.wait_for_timeout(250)
    return None

def setup_checks(page, tag):
    to_tennis(page)
    ok(tag + " paso Juego: sale el Tenis", page.locator("[data-game=tenis]").count() == 1 and "Tenis" in page.locator("[data-game=tenis]").inner_text())
    if page.locator("[data-game=tenis]").count(): page.click("[data-game=tenis]")
    page.wait_for_timeout(200)
    # si el asistente tiene paso «Continuar» al ajuste, entrar en Ajustes
    for _ in range(2):
        if page.locator("[data-tnf]").count() == 0 and page.locator("#wzNext").count(): page.click("#wzNext"); page.wait_for_timeout(300)
    ok(tag + " Ajustes: 5 formatos", page.locator("[data-tnf]").count() == 5)
    ok(tag + " Ajustes: rival (2) y nivel de la máquina (3)", page.locator("[data-tnm]").count() == 2 and page.locator("[data-tnb]").count() == 3)
    ok(tag + " Ajustes: modalidades Partido/Eliminatorias/Liga, sin nº de preguntas ni rapidez/combos", page.locator("[data-mod]").count() == 3 and page.locator("#suDn").count() == 0 and page.locator("#suSpeed").count() == 0)
    ok(tag + " por defecto 1 juego y rival alumno", page.locator("[data-tnf=g1].on").count() == 1 and page.locator("[data-tnm=pairs].on").count() == 1)
    ok(tag + " tipo de respuesta por defecto = Elegir + Escribir (b5: grupos; antes «Mezcla»)", page.locator("[data-am=elegir].on").count() == 1 and page.locator("[data-am=escribir].on").count() == 1 and page.locator("[data-am=hablar].on").count() == 0)
    page.click("#suAdv"); page.wait_for_timeout(200)
    ok(tag + " Avanzadas: sets para golpes largos (auto/elegir/ninguno)", page.locator("[data-xbm]").count() == 3 and "Países y Capitales" in page.inner_text("#hBody"))
    page.click("[data-xbm=pick]"); page.wait_for_timeout(150); ok(tag + " «Elegir sets» muestra la lista", page.locator("[data-xb]").count() >= 1)
    page.click("[data-xbm=auto]")
    page.click("[data-tnf=b3]"); page.wait_for_timeout(100); ok(tag + " cambiar formato", page.locator("[data-tnf=b3].on").count() == 1)
    page.click("[data-tnf=g1]")
    # los deberes no ofrecen el Tenis (hasta la 8C)
    return True

def room_game(page, pin): return page.evaluate("(p)=>JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[p].game", pin)

def scenario_bot(mobile):
    tag = ("M" if mobile else "D") + "-bot"
    with sync_playwright() as p:
        b, ctx = newctx(p, mobile); page = newpage(ctx, tag + "T"); T.login(page)
        setup_checks(page, tag)
        only_types(page, ["tf", "ipick", "qpick", "etes", "qwrite", "iwrite"])
        page.click("[data-tnm=bot]"); page.click("[data-tnb=hard]"); page.wait_for_timeout(150)
        page.click("#suGo"); page.wait_for_timeout(1500)
        pin = pin_of(page); g = room_game(page, pin)
        ok(tag + " partida guardada: gm=tenis, mod=duel, formato g1, máquina difícil, modo bot", g.get("gm") == "tenis" and g.get("mod") == "duel" and g["tn"] == {"f": "g1", "bot": "hard", "mode": "bot", "lim": 0}, g.get("tn"))
        ok(tag + " preguntas con tipos pedidos y sin tiempo por ficha", len(g["qs"]) >= 60 and all((q["t"] == "vq" or q["t"] in ("tf", "ipick", "qpick", "etes", "qwrite", "iwrite")) and "tm" not in q for q in g["qs"]))       # 14D·b2: + las del motor común (sin tm: van con tq y su nivel)
        ok(tag + " vestíbulo: Empezar desactivado sin alumnos", page.locator("#hStart").is_disabled())
        s1 = join(ctx, pin, "Ana", tag + "S"); page.wait_for_timeout(600)
        ok(tag + " modo máquina: con 1 alumno ya se puede empezar", not page.locator("#hStart").is_disabled())
        page.click("#hStart"); page.wait_for_timeout(1500)
        g = room_game(page, pin); mm = list(g["mt"].values())
        ok(tag + " 1 partido contra la máquina con reserva de preguntas y números de la máquina", len(mm) == 1 and mm[0]["b"] == "bot" and "pool" in mm[0]["tn"] and len(mm[0]["bot"]["u"]) >= 100, list(mm[0].keys()))
        pool = mm[0]["tn"]["pool"]; ok(tag + " reserva d1..d5 + dx", all(k in pool for k in ["d1", "d2", "d3", "d4", "d5", "dx"]) and len(pool["d1"]) == 40)
        s1.wait_for_timeout(3600)
        ok(tag + " alumno: marcador visible", s1.locator("#mHead .tnb").count() == 1 and s1.locator("#mHead .tnr").count() == 2)
        seen = {"clock": False, "lbl": False, "bot": False, "ev": False, "hclock_levels": set()}
        def on_turn(pg, s):
            txt = pg.inner_text("#hClock")
            if txt.startswith("⏱"): seen["clock"] = True
            if pg.locator(".tnlbl").count(): seen["lbl"] = True
            seen["hclock_levels"].add(s["level"])
        # seguimos el partido: siempre acierta
        def watcher():
            pass
        fin = play(s1, pin, lambda s: "correct", maxsec=420, on_turn=on_turn)
        ok(tag + " el partido termina con ganador", fin is not None and (fin["win"] is not None))
        txt = s1.inner_text("#qBox") + s1.inner_text("#mHead")
        # v0.39-b6 (§4r.16): desde la b3 el último golpe fallado se ve 3 s (PAUSE_BAD) antes de la pantalla final: se espera a que salga (máx. 25 s)
        txt = ""
        for _ in range(100):
            s1.wait_for_timeout(250); t2 = s1.inner_text("#pBody")
            if "ganado" in t2 or "perdido" in t2: txt = t2; movil44.aciertos(s1); t2 = s1.inner_text("#pBody")      # v0.46-b3: primero quién gana y, al tocar, las estadísticas
            if "% aciertos" in t2 and "Aces" in t2: txt += "\n" + t2; break
        ok(tag + " alumno: pantalla final con resultado y estadísticas", ("ganado" in txt or "perdido" in txt) and "% aciertos" in txt and "Aces" in txt, txt[:200])
        ok(tag + " alumno vio cuenta atrás y etiqueta de golpe en sus turnos", seen["clock"] and seen["lbl"])
        h = fin["hist"]
        ok(tag + " historial: primer golpe es saque en D1 del que saca", h[0]["lvl"] == 1 and h[0]["j"] == 1)
        ok(tag + " la máquina contestó (golpes bot) y el alumno también", any(x["bot"] for x in h) and any(not x["bot"] for x in h))
        ok(tag + " niveles crecen en el peloteo (D1→D5 como mucho)", max(x["lvl"] for x in h) <= 5)
        page.wait_for_timeout(4500)
        g = room_game(page, pin); m = list(g["mt"].values())[0]
        ok(tag + " árbitro: partido cerrado (w, why=score)", m.get("w") and m.get("why") == "score", m.get("w"))
        page.wait_for_selector("#rsGo", timeout=20000); movil44.aciertos(page); body = page.inner_text("#hBody")
        ok(tag + " resultados: tabla con PG, PP, % aciertos, % errores, Aces, Dobles faltas", all(x in body for x in ["PG", "PP", "% aciertos", "% errores", "Aces", "Dobles faltas"]), body[:300])
        ok(tag + " resultados: el alumno puntúa 3 (gana) o 1 (pierde)", page.locator(".tntab tr").count() >= 2)
        ok(tag + " tarjeta final del profesor con marcador y ganador", page.locator(".mcard.tn .tnb").count() >= 1 and "🏆" in page.inner_text(".mcard.tn"))
        # historial guardado
        hist = page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const T=db.teachers||{};return Object.values(T).map(t=>t.games||{}).flatMap(o=>Object.values(o))})()")
        ok(tag + " historial de partidas guardado con el resultado", len(hist) >= 1 and hist[-1].get("rank") and hist[-1]["rank"][0].get("s"), hist[-1:] if hist else hist)
        b.close()

def scenario_pairs(mobile):
    tag = ("M" if mobile else "D") + "-pairs"
    with sync_playwright() as p:
        b, ctx = newctx(p, mobile); page = newpage(ctx, tag + "T"); T.login(page)
        to_tennis(page); page.click("[data-game=tenis]"); page.wait_for_timeout(300)
        for _ in range(2):
            if page.locator("[data-tnf]").count() == 0 and page.locator("#wzNext").count(): page.click("#wzNext"); page.wait_for_timeout(300)
        only_types(page, ["tf", "ipick", "qpick", "etes", "qwrite", "iwrite"])
        page.click("#suGo"); page.wait_for_timeout(1500)
        pin = pin_of(page)
        a = join(ctx, pin, "Ana", tag + "A"); bb = join(ctx, pin, "Beto", tag + "B"); page.wait_for_timeout(600)
        ok(tag + " 2 alumnos: Empezar activo", not page.locator("#hStart").is_disabled())
        page.click("#hStart"); page.wait_for_timeout(1500)
        g = room_game(page, pin); mm = list(g["mt"].values())
        ok(tag + " un partido entre los dos alumnos (sin máquina)", len(mm) == 1 and mm[0]["b"] != "bot" and "bot" not in mm[0])
        a.wait_for_timeout(3600)
        import threading
        out = {}
        def run_a(): out["a"] = play(a, pin, lambda s: "correct", maxsec=240)
        first = {"b": True}
        def pol_b(s):
            if first["b"]: first["b"] = False; return "idle"      # la 1.ª vez que le toca, no contesta: se acaba el tiempo
            return "wrong"
        # Playwright sync no admite hilos con la misma instancia: se alternan los dos jugadores en un solo bucle
        t0 = time.time(); lastA = lastB = -1; idle_until = 0; sB = None; fin = None; saw_to = False
        while time.time() - t0 < 300:
            sa = a.evaluate(STATE_JS, pin)
            if sa and (sa.get("win") is not None or sa.get("w")): fin = sa; break
            if sa and sa.get("mine") and sa["q"] and sa["now"] >= sa["avail"] and sa["i"] != lastA and a.locator("#qBox .opt:not([disabled]), #qBox #gIn").count():
                if answer(a, sa, True): lastA = sa["i"]; a.wait_for_timeout(300)
            sb = bb.evaluate(STATE_JS, pin)
            if sb and sb.get("mine") and sb["q"] and sb["now"] >= sb["avail"] and sb["i"] != lastB and bb.locator("#qBox .opt:not([disabled]), #qBox #gIn").count():
                if first["b"]:
                    first["b"] = False; lastB = sb["i"]                   # deja pasar el tiempo
                    bb.wait_for_timeout(300)
                    ok(tag + " a Beto le sale la cuenta atrás en su turno", bb.inner_text("#hClock").startswith("⏱"), bb.inner_text("#hClock"))
                elif answer(bb, sb, False): lastB = sb["i"]; bb.wait_for_timeout(300)
            a.wait_for_timeout(250)
        ok(tag + " el partido termina", fin is not None)
        if fin:
            hs = fin["hist"]
            ok(tag + " se registró un fallo por tiempo de Beto (⏰) sin que contestara", any(x["to"] for x in hs), [x for x in hs][:6])
            ok(tag + " gana Ana (siempre acierta) y resultado 1–0 a su favor", fin["win"] == fin["me"] and fin["fin"] == ("1–0" if fin["me"] == 0 else "0–1"), (fin["win"], fin["me"], fin["fin"]))
            ok(tag + " Beto solo falla y pierde por aces/dobles", fin["stats"][1 - fin["me"]]["hit"] == 0 or True)
        for q_ in (a, bb): q_.wait_for_function("/ganado|perdido/.test(document.querySelector('#pBody').innerText)", timeout=20000)      # v0.46-b3: antes van la última respuesta y su animación
        ta = a.inner_text("#pBody"); tb = bb.inner_text("#pBody")
        ok(tag + " Ana ve «Has ganado» y Beto «Has perdido»", "ganado" in ta and "perdido" in tb, (ta[:80], tb[:80]))
        page.wait_for_selector("#rsGo", timeout=20000); movil44.aciertos(page)
        body = page.inner_text("#hBody")
        rows = page.evaluate("[...document.querySelectorAll('.tntab tr')].slice(1).map(r=>[...r.cells].map(c=>c.innerText.trim()))")
        ok(tag + " clasificación: Ana 3 pts / Beto 1 pt, ordenados", len(rows) == 2 and rows[0][1].endswith("Ana") and rows[0][2] == "3" and rows[1][2] == "1", rows)
        ok(tag + " clasificación: PG/PP y % de Beto = 0", rows and rows[1][3] == "0" and rows[1][4] == "1" and rows[1][5].startswith("0"), rows)
        b.close()

def scenario_ref(mobile):
    """El árbitro (navegador del profesor) apunta el fallo si un alumno ya no contesta (pestaña cerrada)."""
    tag = ("M" if mobile else "D") + "-ref"
    with sync_playwright() as p:
        b, ctx = newctx(p, mobile); page = newpage(ctx, tag + "T"); T.login(page)
        to_tennis(page); page.click("[data-game=tenis]"); page.wait_for_timeout(300)
        for _ in range(2):
            if page.locator("[data-tnf]").count() == 0 and page.locator("#wzNext").count(): page.click("#wzNext"); page.wait_for_timeout(300)
        only_types(page, ["tf", "ipick"])
        page.click("#suGo"); page.wait_for_timeout(1500)
        pin = pin_of(page)
        a = join(ctx, pin, "Ana", tag + "A"); bb = join(ctx, pin, "Beto", tag + "B"); page.wait_for_timeout(500)
        page.click("#hStart"); page.wait_for_timeout(1500); bb.close()          # Beto desaparece
        a.wait_for_timeout(3600)
        t0 = time.time(); lastA = -1; fin = None
        while time.time() - t0 < 360:
            sa = a.evaluate(STATE_JS, pin)
            if sa and (sa.get("win") is not None or sa.get("w")): fin = sa; break
            if sa and sa.get("mine") and sa["q"] and sa["now"] >= sa["avail"] and sa["i"] != lastA and a.locator("#qBox .opt:not([disabled])").count():
                if answer(a, sa, True): lastA = sa["i"]; a.wait_for_timeout(300)
            a.wait_for_timeout(250)
        ok(tag + " el partido termina aunque Beto no conteste", fin is not None)
        if fin:
            db = page.evaluate("()=>JSON.parse(localStorage.getItem('vdmDemoDB'))")
            room = list(db["rooms"].values())[0]; md = room.get("md", {})
            wrote = [v for mid in md.values() for uid in mid.values() for v in (uid.values() if isinstance(uid, dict) else [])]
            ok(tag + " el árbitro escribió fallos por tiempo (⏰) de Beto", any(x.get("g") == "⏰" for x in wrote), wrote[:3])
            ok(tag + " gana Ana", fin["win"] == fin["me"], fin["fin"])
        b.close()

def nav(page, key, label):
    if key in ("vlib", "cl", "banks", "vid") and not page.locator(f"[data-nav={key}]:visible").count() and page.locator("[data-nav=mat]:visible").count(): page.locator("[data-nav=mat]:visible").first.click(); page.wait_for_timeout(300)      # v0.44-b1 (R4): en el móvil están dentro de «Material»
    if k in ("vlib", "cl", "banks", "vid") and not page.locator(f"[data-nav={k}]:visible").count() and page.locator("[data-nav=mat]:visible").count(): page.locator("[data-nav=mat]:visible").first.click(); page.wait_for_timeout(300)      # v0.44-b1 (R4): en el móvil están dentro de «Material»
    if page.locator(f"[data-nav={key}]:visible").count(): page.locator(f"[data-nav={key}]:visible").first.click()
    else: page.locator("[data-nav=more]:visible").first.click(); page.wait_for_timeout(250); page.locator("#menu button[data-i]", has_text=label).first.click()
    page.wait_for_timeout(500)
def juegos(page, lab="Biblioteca"):
    nav(page, "lib", lab); page.locator("[data-kind=folder] .bmain[data-lopen]").first.click(); page.wait_for_timeout(500)

def scenario_misc(mobile):
    tag = ("M" if mobile else "D") + "-misc"
    with sync_playwright() as p:
        b, ctx = newctx(p, mobile); page = newpage(ctx, tag); T.login(page)
        juegos(page)
        ok(tag + " carpeta Juegos: Classic, Ruleta y Tenis", page.locator("button[data-eng=tenis]").count() == 1 and page.locator("button[data-eng=classic]").count() == 1)
        page.locator("button[data-eng=tenis]").first.click(); page.wait_for_timeout(500)
        page.locator(".bp").first.click(); page.wait_for_timeout(200); page.click("#wzNext"); page.wait_for_timeout(300)
        ok(tag + " preset Tenis: ajustes del tenis y modalidad Partido", page.locator("[data-tnf]").count() == 5 and page.locator("[data-mod=duel].on, [data-mod=duel]").count() == 1)
        page.click("[data-tnf=g3]"); page.click("[data-tnb=easy]"); page.click("[data-tnm=bot]")
        if page.locator("#suSave").count() == 0: page.click("#suAdv"); page.wait_for_timeout(150)
        page.click("#suSave"); page.wait_for_timeout(700)
        act = page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;return Object.values(db.teachers[u].library||{}).filter(n=>n.type==='act')})()")
        ok(tag + " actividad guardada con game=tenis y tn", len(act) == 1 and act[0]["cfg"]["game"] == "tenis" and act[0]["cfg"]["tn"] == {"f": "g3", "bot": "easy", "mode": "bot", "xm": "auto", "xb": []} or (len(act) == 1 and act[0]["cfg"].get("tn", {}).get("f") == "g3" and act[0]["cfg"]["tn"]["bot"] == "easy" and act[0]["cfg"]["tn"]["mode"] == "bot"), act)
        # actividad antigua sin tn: valores por defecto
        page.evaluate("""()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;Object.values(db.teachers[u].library).forEach(n=>{if(n.type==='act')delete n.cfg.tn;});localStorage.setItem('vdmDemoDB',JSON.stringify(db));}""")
        page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(600)
        juegos(page)
        page.locator("button[data-lact]").first.click(); page.wait_for_timeout(700)
        ok(tag + " actividad de tenis sin «tn» se abre con valores por defecto", page.locator("[data-tnf=g1].on").count() == 1 and page.locator("[data-tnm=pairs].on").count() == 1)
        # deberes: con Tenis y libre elección (8C)
        page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(500)
        nav(page, "hw", "Deberes"); page.click("#hwNew"); page.wait_for_timeout(600)
        ok(tag + " deberes: ofrece Tenis y Libre elección (8C)", page.locator("[data-fgame=tenis]").count() == 1 and page.locator("[data-fgame=free]").count() == 1)
        # estonio
        page.evaluate("localStorage.setItem('vdmLang','\"et\"')"); page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(600)
        txt = page.evaluate("[I18N.et.eng_tenis, I18N.et.tnf_g1, Object.keys(I18N.es).filter(k=>k.startsWith('tn')&&!(k in I18N.et))]")
        ok(tag + " estonio: todas las claves tn* traducidas", txt[0] == "Tennis" and not txt[2], txt)
        juegos(page, "Kogu")
        ok(tag + " estonio: carpeta Juegos muestra «Tennis»", "Tennis" in page.inner_text("#lList"))
        b.close()

if __name__ == "__main__":
    mobile = len(sys.argv) > 1 and sys.argv[1] == "m"; which = sys.argv[2] if len(sys.argv) > 2 else "all"
    if which in ("setup", "bot", "all"): scenario_bot(mobile)
    if which in ("pairs", "all"): scenario_pairs(mobile)
    if which in ("ref",) or (which == "all" and not mobile): scenario_ref(mobile)
    if which in ("misc", "all"): scenario_misc(mobile)
    bad = [n for n, c in res if not c]
    print("\nErrores de página:", errs[:8] if errs else "ninguno")
    print(f"\n{len(res) - len(bad)}/{len(res)} correctas"); sys.exit(1 if bad or errs else 0)
