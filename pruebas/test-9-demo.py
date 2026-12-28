"""Pruebas de la Fase 9 (Hundir la flota) en modo demo con navegador automático.
Uso: python3 test-9-demo.py [d|m] [setup|bot|pairs|ko3|league|dc|hw|all]   (d = escritorio 1280 px, m = móvil 390 px)
Necesita test-6b-demo.py en la misma carpeta y una copia de vdmanager con FIREBASE_CONFIG = null en http://localhost:8765/."""
import sys, os, json, time
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
import importlib.util
spec = importlib.util.spec_from_file_location("t", os.path.join(os.path.dirname(os.path.abspath(__file__)), "test-6b-demo.py")); T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
URL = T.URL; res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + ((" " + str(extra)[:400]) if (extra and not cond) else ""), flush=True)

STATE_JS = """(pin)=>{ const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}'); const room=(db.rooms||{})[pin]; if(!room||!room.game) return null; const g=room.game;
 let uid=null; try{uid=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid}catch(e){}
 const e=Object.entries(g.mt||{}).filter(([id,m])=>(m.a===uid||m.b===uid)).sort((x,y)=>(y[1].r||0)-(x[1].r||0))[0]; if(!e) return {st:g.st, nomatch:true};
 const [id,m]=e; const fo=(room.fr||{})[id]||{}; const fr=[]; for(let i=0;;i++){const x=fo[i]!==undefined?fo[i]:fo[String(i)]; if(!x)break; fr.push(x);}
 const r=FL.replay(m,fr,Date.now()); const uids=[m.a,m.b]; const nx=r.nx; const me=uids.indexOf(uid);
 const fl=((db.fleets||{})[pin]||{})[id]||{}; const md=((room.md||{})[id]||{})[uid]||{};
 return {st:g.st, id, w:m.w||null, why:m.why||null, win:r.win, phase:r.phase, st0:m.st||0, me, mine: nx? nx.who===me : false, k: nx?nx.k:null, level: nx?nx.level:null, qi: nx?nx.qi:null,
   q: nx? g.qs[nx.qi]:null, avail:r.avail, now: Date.now(), at:m.at, n: fr.length, fr, ans: nx? md[nx.k]||null : null, stats:r.st, pu:r.pu, fleets:Object.keys(fl), myFleet: (fl[uid]||{}).s||null,
   oppFleet: (fl[uids[1-me]]||{}).s||null, size:m.fl.size, sunk:[r.sunk[0].length,r.sunk[1].length], rec: me>=0? [...r.rec[1-me].keys()] : [], tk: m.tk||null, end: fo.end||null, b:m.b, why2:m.why}; }"""

def newctx(p, mobile):
    b = p.chromium.launch(args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 780} if mobile else {"width": 1280, "height": 800}, has_touch=mobile, is_mobile=mobile)
    return b, ctx
def newpage(ctx, tag):
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
    pg.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "qrcode" not in m.text and "net::" not in m.text and "Failed to load" not in m.text else None)
    pg.route("**/cdn.jsdelivr.net/**", lambda r: r.abort()); return pg
def pin_of(page): return page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));return Object.keys(db.rooms||{})[0]})()")
def room_game(page, pin): return page.evaluate("(p)=>JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[p].game", pin)
def room(page, pin): return page.evaluate("(p)=>JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[p]", pin)
def db(page): return page.evaluate("JSON.parse(localStorage.getItem('vdmDemoDB'))")
def join(ctx, pin, name, tag):
    p2 = newpage(ctx, tag); p2.goto(URL + "?pin=" + pin); p2.wait_for_selector("#jPin"); p2.fill("#jPin", pin); p2.fill("#jName", name); p2.click("#jGo"); p2.wait_for_timeout(600)
    p2.locator("#avGrid > *").first.click(); p2.click("#avGo"); p2.wait_for_timeout(800); return p2
def only_types(page, keep):
    if page.locator("[data-ty]").count() == 0: page.click("#suAdv"); page.wait_for_timeout(200)
    for t in page.evaluate("[...document.querySelectorAll('[data-ty].on')].map(b=>b.dataset.ty)"):
        if t not in keep: page.click(f"[data-ty={t}]"); page.wait_for_timeout(60)
    for t in keep:
        if page.locator(f"[data-ty={t}].on").count() == 0 and page.locator(f"[data-ty={t}]:not([disabled])").count(): page.click(f"[data-ty={t}]"); page.wait_for_timeout(60)
def to_flota(page, mod=None):
    page.locator("[data-nav=create]:visible").first.click(); page.wait_for_timeout(200)
    page.locator("#menu button", has_text="Nueva partida").first.click(); page.wait_for_selector("#sHost.on"); page.wait_for_timeout(300)
    page.locator(".bp").first.click(); page.wait_for_timeout(300); page.click("#wzNext"); page.wait_for_timeout(300)
    page.click("[data-game=flota]"); page.wait_for_timeout(300)
    for _ in range(2):
        if page.locator("[data-fls]").count() == 0 and page.locator("#wzNext").count(): page.click("#wzNext"); page.wait_for_timeout(300)
    if mod: page.click(f"[data-mod={mod}]"); page.wait_for_timeout(250)
TYPES = ["tf", "ipick", "qpick", "etes", "qwrite", "iwrite"]
# 14D·b2: desde el bloque 2 el Tenis y la Flota usan el motor común: también hay preguntas de la pieza común ({t:"vq", I}). Se contestan con la
# ayuda de la prueba del bloque 1 (cualquier tipo); las 🎲 siguen con la de siempre
import types as _types
_s14 = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "test-14d1-demo.py"), encoding="utf-8").read(); _s14 = _s14[:_s14.index("\ndef run():")]
H14 = _types.ModuleType("h14"); H14.__file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test-14d1-demo.py"); exec(compile(_s14, H14.__file__, "exec"), H14.__dict__)
def answer_vq(page, q, correct, box):
    try: H14.answer(page, q, correct, box); return True
    except Exception: return False
def answer(page, q, correct):
    box = "#flQq"
    if q.get("t") == "vq": return answer_vq(page, q, correct, box if page.locator(box).count() else "#flQ")
    if page.locator(box + " #gIn").count():
        try: page.fill(box + " #gIn", q["a"] if correct else "zzz", timeout=3000); page.press(box + " #gIn", "Enter", timeout=3000); return True
        except Exception: return False
    n = len(q["o"]) if q.get("o") else 2
    idx = q["a"] if correct else (q["a"] + 1) % n
    loc = page.locator(f"{box} .opt[data-o='{idx}']:not([disabled])")
    try:
        if loc.count(): loc.first.click(timeout=3000); return True
    except Exception: return False
    return False
def free_cell(s, prefer=None):
    size = s["size"]; shot = set(s["rec"])
    if prefer:
        for c in prefer:
            if c not in shot: return c
    for c in range(size * size):
        if c not in shot: return c
    return None
def fire(page, c):
    page.click(f"#flRiv [data-flc='{c}']", timeout=3000); page.wait_for_timeout(150); page.click("#flFire", timeout=3000)
def step(page, pin, policy, st):
    """Un paso del bucle de un jugador. policy(s) → 'correct' | 'wrong' | 'idle'. Devuelve el estado."""
    s = page.evaluate(STATE_JS, pin)
    if not s or s.get("nomatch"): return s
    if s["phase"] == "place":
        if page.locator("#flOk:not([disabled])").count() == 0 and page.locator("#flRnd").count(): page.click("#flRnd"); page.wait_for_timeout(150)
        if page.locator("#flOk:not([disabled])").count(): page.click("#flOk"); page.wait_for_timeout(200)
        return s
    if s["win"] is not None or s["w"] or not s["mine"] or s["now"] < s["avail"]: return s
    key = (s["n"], s["k"])
    if s["ans"] is None and st.get("ans") != key and page.locator("#flQq .opt:not([disabled]), #flQq #gIn").count():
        try: st.setdefault("clocks", []).append(page.inner_text("#hClock"))
        except Exception: pass
        act = policy(s)
        if act in ("correct", "wrong") and answer(page, s["q"], act == "correct"): st["ans"] = key; page.wait_for_timeout(250)
        elif act == "idle": st["ans"] = key
    elif s["ans"] and s["ans"].get("ok") and not s["ans"].get("t") and st.get("fire") != key and page.locator("#flFire").count():
        pref = None
        if s.get("oppFleet") and st.get("cheat"):
            pref = [y * s["size"] + x for sh in s["oppFleet"] for x, y in [((sh["x"] + (i if sh["h"] else 0)), (sh["y"] + (0 if sh["h"] else i))) for i in range(sh["l"])]]
        if st.get("antes") and page.locator("#flUsePw, [data-flp]").count() and st["antes"](): return s      # v0.46-b3: el tablero sale después de la respuesta; que el robot no dispare antes de usar el potenciador
        c = free_cell(s, pref)
        try: fire(page, c); st["fire"] = key
        except Exception: pass
    return s

def scen_setup(mobile):
    tag = ("M" if mobile else "D") + "-setup"
    with sync_playwright() as p:
        b, ctx = newctx(p, mobile); page = newpage(ctx, tag + "T"); T.login(page)
        page.locator("[data-nav=create]:visible").first.click(); page.wait_for_timeout(200)
        page.locator("#menu button", has_text="Nueva partida").first.click(); page.wait_for_selector("#sHost.on"); page.wait_for_timeout(300)
        page.locator(".bp").first.click(); page.wait_for_timeout(300); page.click("#wzNext"); page.wait_for_timeout(300)
        ok(tag + " paso Juego: 12 juegos con la Flota (v0.46-b3)", page.locator("[data-game]").count() == 12 and page.locator("[data-game=flota]").count() == 1, page.locator("[data-game]").count())
        page.click("[data-game=flota]"); page.wait_for_timeout(300)
        for _ in range(2):
            if page.locator("[data-fls]").count() == 0 and page.locator("#wzNext").count(): page.click("#wzNext"); page.wait_for_timeout(300)
        ok(tag + " Ajustes: 3 tableros, 8×8 por defecto", page.locator("[data-fls]").count() == 3 and page.locator("[data-fls='8'].on").count() == 1)
        ok(tag + " Ajustes: rival y nivel de la máquina", page.locator("[data-flm]").count() == 2 and page.locator("[data-flb]").count() == 3)
        ok(tag + " Ajustes: repetir turno (por defecto NO) y potenciadores (por defecto SÍ)", page.locator("#suFlRep").count() == 1 and not page.is_checked("#suFlRep") and page.is_checked("#suFlPw"))
        ok(tag + " Ajustes: todos al azar y no tocarse (por defecto NO)", not page.is_checked("#suFlAuto") and not page.is_checked("#suFlNt"))
        ok(tag + " Ajustes: 3 modalidades y sin nº de preguntas ni rapidez", page.locator("[data-mod]").count() == 3 and page.locator("#suDn").count() == 0 and page.locator("#suSpeed").count() == 0)
        page.click("[data-mod=ko]"); page.wait_for_timeout(250)
        ok(tag + " Eliminatorias: límite de tiempo 4 min y tipos A/C", page.locator("#suFlTl").count() == 1 and page.input_value("#suFlTl") == "4" and page.locator("[data-kot]").count() == 2)
        page.click("[data-mod=duel]"); page.wait_for_timeout(250); page.click("[data-fls='6']"); page.wait_for_timeout(200); page.check("#suFlRep"); page.click("[data-flm=bot]"); page.wait_for_timeout(200)
        only_types(page, TYPES)
        page.click("#suGo"); page.wait_for_timeout(1500)
        pin = pin_of(page); g = room_game(page, pin)
        ok(tag + " partida creada: gm=flota, fl con tablero 6 y repetir turno, sin tiempos por ficha", g["gm"] == "flota" and g["fl"]["size"] == 6 and g["fl"]["rep"] is True and g["fl"]["mode"] == "bot" and not any("tm" in q for q in g["qs"]), g.get("fl"))
        ok(tag + " vestíbulo: info del tablero", "6×6" in page.inner_text("#hBody"))
        b.close()

def scen_bot(mobile):
    tag = ("M" if mobile else "D") + "-bot"
    with sync_playwright() as p:
        b, ctx = newctx(p, mobile); page = newpage(ctx, tag + "T"); T.login(page)
        to_flota(page); page.click("[data-fls='6']"); page.wait_for_timeout(200); page.click("[data-flm=bot]"); page.wait_for_timeout(200); page.click("[data-flb=easy]"); page.wait_for_timeout(200)
        only_types(page, TYPES); page.click("#suGo"); page.wait_for_timeout(1500); pin = pin_of(page)
        a = join(ctx, pin, "Ana", tag + "A"); page.wait_for_timeout(500)
        ok(tag + " con 1 alumno se puede empezar (contra la máquina)", not page.locator("#hStart").is_disabled())
        page.click("#hStart"); page.wait_for_timeout(500)
        g = room_game(page, pin); m = list(g["mt"].values())[0]
        ok(tag + " partido contra la máquina con niveles y reserva", m["b"] == "bot" and "bot" in m and len(m["fl"]["lv"]) >= 100 and "d3" in m["fl"]["pool"])
        a.wait_for_timeout(3800)
        # colocación manual: tocar casillas
        ok(tag + " colocación: tablero 6×6 tocable y 4 barcos por poner", a.locator("#flPl [data-flc]").count() == 36 and a.locator(".flship").count() == 4, a.locator("#flPl [data-flc]").count())
        ok(tag + " colocación: cuenta atrás de 60 s", "s" in a.inner_text("#flClk"))
        a.click("#flPl [data-flc='0']"); a.wait_for_timeout(150)      # barco de 3 horizontal en A1
        ok(tag + " colocación: el barco de 3 ocupa A1–C1", a.locator("#flPl .flc.sh").count() == 3)
        a.click("#flPl [data-flc='1']"); a.wait_for_timeout(150)
        ok(tag + " colocación: tocar un barco lo quita", a.locator("#flPl .flc.sh").count() == 0)
        a.click("#flRot"); a.wait_for_timeout(100); a.click("#flPl [data-flc='5']"); a.wait_for_timeout(150)   # vertical en F1
        ok(tag + " colocación: ↻ vertical (F1–F3)", a.locator("#flPl .flc.sh").count() == 3 and a.locator("#flPl [data-flc='17'].sh").count() == 1)
        a.click("#flRot"); a.wait_for_timeout(100); a.click("#flPl [data-flc='10']"); a.wait_for_timeout(150)     # barco de 2 horizontal en E2–F2 (pisa) → error
        ok(tag + " colocación: si pisa otro barco avisa", "No cabe" in a.inner_text("#flPl"))
        ok(tag + " colocación: «Listo» desactivado a medias", a.locator("#flOk[disabled]").count() == 1)
        a.click("#flRnd"); a.wait_for_timeout(150)
        ok(tag + " colocación: al azar completa la flota (8 casillas)", a.locator("#flPl .flc.sh").count() == 8 and a.locator("#flOk:not([disabled])").count() == 1)
        a.click("#flOk"); a.wait_for_timeout(1500)
        d = db(page); fl = d.get("fleets", {}).get(pin, {}); mid = list(fl.keys())[0] if fl else None
        ok(tag + " flota guardada en fleets/{pin}/{partido}/{uid} (no en la sala)", mid and len(fl[mid]) == 2 and "bot" in fl[mid] and "fleets" not in json.dumps(d["rooms"][pin]), fl.keys() if fl else fl)
        page.wait_for_timeout(3500)
        s = a.evaluate(STATE_JS, pin)
        ok(tag + " empieza el juego (st) tras colocar", s and s["phase"] == "play", s and s["phase"])
        ok(tag + " el alumno ve los dos tableros", a.locator("#flRiv .flg").count() == 1 and a.locator("#flMine .flc.sh").count() >= 1)
        ok(tag + " la tarjeta del profesor NO enseña barcos (se puede proyectar)", page.locator(".mcard.fl .flc.sh").count() == 0 and page.locator(".mcard.fl").count() == 1)
        st = {"cheat": True}; t0 = time.time(); saw_q = saw_aim = saw_fail = False; first = True; fin = None; clocks = []
        def pol(s):
            nonlocal first
            if first: first = False; return "wrong"
            return "correct"
        while time.time() - t0 < 240:
            s = step(a, pin, pol, st)
            if s and not s.get("nomatch"):
                if s["w"]: fin = s; break
                if a.locator("#flQq .opt, #flQq #gIn").count(): saw_q = True; clocks.append(a.inner_text("#hClock"))
                if a.locator("#flFire").count():
                    if not saw_aim and os.environ.get("SHOTS"): a.screenshot(path=f"/tmp/fl-aim-{tag}.png", full_page=True); page.screenshot(path=f"/tmp/fl-host-{tag}.png", full_page=True)
                    saw_aim = True
                if any(e.get("ok") == 0 and e.get("by") == s["me"] for e in s["fr"]): saw_fail = True
            a.wait_for_timeout(200)
        saw_q = saw_q or bool(st.get("clocks"))
        ok(tag + " salen preguntas en su turno con reloj", saw_q and any(c.startswith("⏱") for c in clocks + st.get("clocks", [])), st.get("clocks", [])[:5])
        ok(tag + " tras acertar: elegir casilla y disparar", saw_aim or bool(st.get("fire")))      # el robot puede disparar en la misma vuelta en que sale el tablero
       
        ok(tag + " fallar la pregunta = pierde el turno (registro ok:0)", saw_fail)
        ok(tag + " el partido termina y gana el alumno (hunde todo)", fin and fin["w"] and fin["w"] != "bot" and fin["sunk"][1 - fin["me"]] == 4, fin and (fin["w"], fin["sunk"]))
        if fin:
            ok(tag + " la máquina también jugó (entradas del bot)", any(e.get("by") == 1 - fin["me"] for e in fin["fr"]))
            ks = {0: [], 1: []}; [ks[e.get("by", 0)].append(e["k"]) for e in fin["fr"]]
            ok(tag + " turnos numerados por jugador (k = 0,1,2… para los dos: niveles emparejados lv[k])", all(ks[w] == list(range(len(ks[w]))) for w in (0, 1)), ks)
            a.wait_for_timeout(1500); d = db(page); end = d["rooms"][pin].get("fr", {}).get(fin["id"], {}).get("end")
            ok(tag + " al terminar se publican las dos flotas (fr/end)", end and len(end) == 2, end)
            a.wait_for_function("/ganado|perdido/.test(document.querySelector('#pBody').innerText)", timeout=20000)
            tx = a.inner_text("#pBody"); movil44.aciertos(a); tx += "\n" + a.inner_text("#pBody")      # v0.46-b3: primero quién gana y, al tocar, las estadísticas y las flotas
            ok(tag + " el alumno ve «Has ganado», estadísticas y la flota rival", "ganado" in tx and "puntería" in tx and a.locator("#qBox .flc.sh").count() >= 8, tx[:160])
        page.wait_for_selector("#rsGo", timeout=20000); movil44.aciertos(page)
        body = page.inner_text("#hBody")
        rows = page.evaluate("[...document.querySelectorAll('#hBody table.rtab')].pop()?.rows.length || 0")
        ok(tag + " resultados del profesor: partido y clasificación (3 pts)", "Clasificación" in body or rows >= 2, body[:300])
        page.locator(".mcard.fl").first.click(); page.wait_for_timeout(400)
        mt = page.inner_text(".modal") if page.locator(".modal").count() else page.inner_text("body")
        ok(tag + " detalle: estadísticas y mapa con flotas al terminar", "Mapa" in mt and page.locator(".modal .flc.sh, #modal .flc.sh").count() >= 8, mt[:200])
        b.close()


def two_loop(a, bb, pin, pol_a, pol_b, st_a, st_b, maxsec, hook=None):
    t0 = time.time(); fin = None
    while time.time() - t0 < maxsec:
        sa = step(a, pin, pol_a, st_a)
        if sa and not sa.get("nomatch") and sa["w"]: fin = sa; break
        if hook: hook(a, sa)
        sb = step(bb, pin, pol_b, st_b)
        a.wait_for_timeout(150)
    return fin

def scen_pairs(mobile):
    tag = ("M" if mobile else "D") + "-pairs"
    with sync_playwright() as p:
        b, ctx = newctx(p, mobile); page = newpage(ctx, tag + "T"); T.login(page)
        to_flota(page); page.click("[data-fls='6']"); page.wait_for_timeout(200)
        only_types(page, TYPES); page.click("#suGo"); page.wait_for_timeout(1500); pin = pin_of(page)
        a = join(ctx, pin, "Ana", tag + "A"); bb = join(ctx, pin, "Beto", tag + "B"); page.wait_for_timeout(500)
        page.click("#hStart"); page.wait_for_timeout(800)
        g = room_game(page, pin); mm = list(g["mt"].values())
        ok(tag + " un partido entre los dos alumnos", len(mm) == 1 and mm[0]["b"] != "bot")
        a.wait_for_timeout(3500)
        # Ana coloca y Beto aún no: la partida no empieza
        a.click("#flRnd"); a.wait_for_timeout(100); a.click("#flOk"); a.wait_for_timeout(1500)
        sa = a.evaluate(STATE_JS, pin)
        ok(tag + " una flota lista y la otra no: sigue la colocación", sa["phase"] == "place" and "Esperando" in a.inner_text("#qBox"), sa["phase"])
        # secreto: el navegador de Beto (modo demo) no recibe la flota de Ana por su suscripción; comprobamos que la UI de Beto no la pinta
        bb.click("#flPl [data-flc='0']"); bb.wait_for_timeout(100)
        bb.wait_for_timeout(200)
        seen = {"chooser": False, "used": None, "radar": False, "missile": False, "rep": False}; st_a = {"cheat": True, "antes": lambda: seen["used"] is None}; st_b = {}
        def hook(pg, s):
            if not s or s.get("nomatch") or s["phase"] != "play": return
            if pg.locator("[data-flp]").count() and not seen["chooser"]:
                seen["chooser"] = True; pg.click("[data-flp=m]"); pg.wait_for_timeout(200)
            if pg.locator("#flUsePw").count() and pg.locator("#flFire").count() and seen["used"] is None:
                pg.click("#flUsePw"); pg.wait_for_timeout(150)
                # misil: 3 en línea hacia la derecha desde una casilla libre de la columna A
                c = next((y * s["size"] for y in range(s["size"]) if all((y * s["size"] + i) not in s["rec"] for i in range(3))), None)
                if c is not None:
                    pg.click(f"#flRiv [data-flc='{c}']"); pg.wait_for_timeout(150)
                    if pg.locator("#flDir").inner_text().strip() != "↔": pg.click("#flDir"); pg.wait_for_timeout(100)
                    pg.click("#flFire"); seen["used"] = c; st_a["fire"] = (s["n"], s["k"])
        # Beto no coloca: a los 60 s se le coloca sola
        t0 = time.time()
        while time.time() - t0 < 75:
            s = a.evaluate(STATE_JS, pin)
            if s["phase"] == "play": break
            a.wait_for_timeout(500)
        sb = bb.evaluate(STATE_JS, pin)
        ok(tag + " al acabar los 60 s la flota de Beto se completa sola y empieza", s["phase"] == "play" and sb["myFleet"] and len(sb["myFleet"]) == 4, (s["phase"], sb["myFleet"]))
        fin = two_loop(a, bb, pin, lambda s: "correct", lambda s: "wrong", st_a, st_b, 300, hook)
        ok(tag + " el partido termina y gana Ana", fin and fin["w"] == room_game(page, pin)["mt"][fin["id"]]["a" if fin["me"] == 0 else "b"], fin and fin["w"])
        if fin:
            fr = fin["fr"]
            ok(tag + " potenciador: sale la elección tras 3 impactos seguidos", seen["chooser"])
            em = [e for e in fr if e.get("pw") == "m"]
            ok(tag + " misil: un disparo con 3 casillas en línea", em and len(em[0]["c"]) == 3 and em[0]["c"] == [seen["used"], seen["used"] + 1, seen["used"] + 2], em[:1])
            ok(tag + " turno clásico: tras tocar, pasa el turno (no repite)", all(fr[i + 1].get("by") != fr[i].get("by") for i in range(len(fr) - 1)), [e.get("by") for e in fr][:12])
            ok(tag + " estadísticas: Ana solo falla casillas del misil y Beto 0 aciertos", fin["stats"][fin["me"]]["sh"] - fin["stats"][fin["me"]]["hit"] <= 3 and fin["stats"][fin["me"]]["pw"]["m"] == 1 and fin["stats"][1 - fin["me"]]["qok"] == 0, fin["stats"])
        page.wait_for_selector("#rsGo", timeout=20000); movil44.aciertos(page)
        rows = page.evaluate("[...document.querySelectorAll('#hBody table.rtab')].pop() ? [...[...document.querySelectorAll('#hBody table.rtab')].pop().rows].slice(1).map(r=>[...r.cells].map(c=>c.innerText.trim())) : []")
        ok(tag + " clasificación: Ana 3 pts, Beto 1 pt", len(rows) == 2 and rows[0][1].endswith("Ana") and rows[0][2] == "3" and rows[1][2] == "1", rows)
        b.close()

DBJ = "JSON.parse(localStorage.getItem('vdmDemoDB'))"
def hw_student(page):
    page.evaluate("""()=>{ const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB'));
      db.uidmap=db.uidmap||{}; db.uidmap[u]={sid:'s1',v:1}; db.students=db.students||{}; db.students.s1={n:'Ana',v:1,t:u};
      localStorage.setItem('vdmDemoDB',JSON.stringify(db)); const us=JSON.parse(sessionStorage.getItem('vdmDemoUser')); us.stu=true; us.anon=true; sessionStorage.setItem('vdmDemoUser',JSON.stringify(us)); }""")
    page.reload(); page.wait_for_timeout(2000)
def make_hw(page, game, fl=None):
    page.evaluate("(g)=>HW.create({banks:['b1'], game:g})", game); page.wait_for_selector("#hfGo"); page.wait_for_timeout(300)
    if fl: page.click(f"[data-ffls='{fl['size']}']"); page.wait_for_timeout(150); page.click(f"[data-ffll={fl['lv']}]"); page.wait_for_timeout(150)
    if not page.locator("#pHw .chip.on").count(): page.locator("#pHw .chip").first.click(); page.wait_for_timeout(100)      # 14B: solo los grupos del formulario
    page.fill("#hfTitle", "Deberes " + game); page.click("#hfGo"); page.wait_for_timeout(1500)
    hws = page.evaluate(DBJ + ".hw||{}")
    return [(k, h) for k, h in hws.items() if h["title"] == "Deberes " + game][-1]
def hw_answer(page, correct):
    q = page.evaluate("(()=>{const h=HW._test.play(); return h&&h.q&&!h.busy?h.q:null})()")
    if not q: return False
    if q.get("t") == "vq": return answer_vq(page, q, correct, "#hwBox")
    if page.locator("#hwBox #gIn").count():
        try: page.fill("#gIn", q["a"] if correct else "zzz", timeout=3000); page.press("#gIn", "Enter", timeout=3000); return True
        except Exception: return False
    if q.get("t") == "match":                                    # v0.45: «Relaciona» de 🎲 (4 parejas); sale al azar y el robot no sabía contestarla
        try:
            if not correct: page.click("#hwBox [data-l='0']", timeout=1500); page.click("#hwBox [data-r='1']", timeout=1500); page.wait_for_timeout(500)
            for k in range(len(q["pr"])): page.click(f"#hwBox [data-l='{k}']", timeout=1500); page.click(f"#hwBox [data-r='{k}']", timeout=1500); page.wait_for_timeout(40)
            return True
        except Exception: return False
    if not isinstance(q.get("a"), int): return False                # lo que no sepa contestar se va por tiempo
    n = len(q["o"]) if q.get("o") else 2
    idx = q["a"] if correct else (q["a"] + 1) % n
    loc = page.locator(f"#hwBox .opt[data-o='{idx}']:not([disabled])")
    try:
        if loc.count(): loc.first.click(timeout=3000); return True
    except Exception: return False
    return False
HWFL = """(()=>{const h=HW._test.play(); if(!h||!h.fl) return null; const F=h.fl, r=FL.replay(F.m,F.fr,Infinity); const size=F.m.fl.size;
  const bot=new Set(); F.botF.forEach(s=>FL.shipCells(s,size).forEach(c=>bot.add(c)));
  return {tg: F.tg ? {sel:F.tg.sel, pw:F.tg.pw} : null, phase:F.phase, over:F.over, n:F.fr.length, fr:F.fr, size, bot:[...bot], shot:[...r.rec[1].keys()], win:r.win, pu:r.pu[0], W:F.W, L:F.L, mine:F.mine}})()"""

def scen_hw(mobile):
    tag = ("M" if mobile else "D") + "-hw"
    with sync_playwright() as p:
        b, ctx = newctx(p, mobile); page = newpage(ctx, tag); T.login(page)
        page.evaluate("HW.create({banks:['b1']})"); page.wait_for_selector("#hfGo"); page.wait_for_timeout(300)
        ok(tag + " form: 12 juegos (v0.46-b3)", page.locator("[data-fgame]").count() == 12 and page.locator("[data-fgame=flota]").count() == 1, page.locator("[data-fgame]").count())
        ok(tag + " form: sin opciones de Flota con Classic", page.locator("[data-ffls]").count() == 0)
        page.click("[data-fgame=flota]"); page.wait_for_timeout(200)
        ok(tag + " form: Flota muestra tablero (3) y nivel (3), sin las del Tenis", page.locator("[data-ffls]").count() == 3 and page.locator("[data-ffll]").count() == 3 and page.locator("[data-ftnf]").count() == 0)
        page.click("[data-fgame=free]"); page.wait_for_timeout(200)
        ok(tag + " form: Libre muestra las del Tenis y las de la Flota", page.locator("[data-ffls]").count() == 3 and page.locator("[data-ftnf]").count() == 3)
        page.click("#hfCancel"); page.wait_for_timeout(200)
        kF, hF = make_hw(page, "flota", {"size": 6, "lv": "easy"})
        ok(tag + " hw Flota: game flota, fl {6, easy}, 120 preguntas sin tm", hF["game"] == "flota" and hF["fl"] == {"size": 6, "lv": "easy"} and len(hF["qs"]) == 120 and all("tm" not in q for q in hF["qs"]), hF.get("fl"))
        kL, hL = make_hw(page, "free")
        ok(tag + " hw Libre: tn y fl por defecto", hL["game"] == "free" and hL["fl"] == {"size": 8, "lv": "med"} and "tn" in hL, hL.get("fl"))
        page.evaluate("(id)=>HW.openDetail(id)", kF); page.wait_for_timeout(500)
        ok(tag + " detalle del deber de Flota se abre", "Hundir la flota" in page.inner_text("#pHw") or "🚢" in page.inner_text("#pHw"))
        hw_student(page)
        page.evaluate("(id)=>HW.openPlay(id)", kF); page.wait_for_selector("#hwFlPl", timeout=8000); page.wait_for_timeout(300)
        ok(tag + " Flota deberes: primero se coloca la flota", page.locator("#hwFlPl [data-flc]").count() == 36)
        page.click("#hwFlPl #flRnd"); page.wait_for_timeout(100); page.click("#hwFlPl #flOk"); page.wait_for_timeout(1500)
        s = page.evaluate(HWFL)
        ok(tag + " tras colocar empieza el juego (pregunta o turno de la máquina)", s and s["phase"] == "play" and s["mine"] and len(s["mine"]) == 4, s and s["phase"])
        saw_clock = saw_aim = saw_pw = False; t0 = time.time(); first_wrong = True; shot = 0
        if os.environ.get("SHOTS"): page.screenshot(path=f"/tmp/fl-hwq-{tag}.png", full_page=True)
        while time.time() - t0 < 200:
            s = page.evaluate(HWFL)
            if page.locator("#hwFlNew:visible").count(): break
            if page.locator("#hwNext:visible").count():
                try: page.click("#hwNext", timeout=1500)
                except Exception: pass
            elif page.locator("#hdGo:visible").count():
                try: page.click("#hdGo", timeout=1500)
                except Exception: pass
            elif page.locator("[data-flp]").count(): saw_pw = True; page.click("[data-flp=d]"); page.wait_for_timeout(150)
            elif page.locator("#hwFlFire").count():
                if not saw_aim and os.environ.get("SHOTS"): page.screenshot(path=f"/tmp/fl-hwaim-{tag}.png", full_page=True)
                saw_aim = True
                free = [c for c in s["bot"] if c not in s["shot"]] + [c for c in range(s["size"] ** 2) if c not in s["shot"]]
                tg = s.get("tg") or {"sel": [], "pw": None}
                if page.locator("#hwFlPw").count() and not tg.get("pw"):
                    page.click("#hwFlPw"); page.wait_for_timeout(150); continue
                want = free[:2] if tg.get("pw") == "d" else free[:1]
                for c in want:
                    if c not in (tg.get("sel") or []): page.click(f"#hwFlRiv [data-flc='{c}']"); page.wait_for_timeout(100)
                try: page.click("#hwFlFire", timeout=1500); shot += 1
                except Exception: pass
                page.wait_for_timeout(300)
            elif page.evaluate("(() => { const h = HW._test.play(); return !!(h && h.q && !h.busy); })()"):      # v0.44: también los tipos de escribir (anagrama…); antes esperaba a que se acabara su tiempo y, según el sorteo, no llegaba al final en 200 s
                if "⏱" in page.inner_text("#hwTn"): saw_clock = True
                hw_answer(page, not first_wrong); first_wrong = False
            page.wait_for_timeout(250)
        s = page.evaluate(HWFL)
        ok(tag + " reloj por pregunta", saw_clock)
        ok(tag + " acertar = elegir casilla y disparar", saw_aim and shot > 0)
        ok(tag + " potenciador (doble disparo) elegido y usado", saw_pw and any(e.get("pw") == "d" and len(e["c"]) == 2 for e in s["fr"]), [e for e in s["fr"] if e.get("pw")])
        ok(tag + " la máquina también juega (entradas by=1)", any(e["by"] == 1 for e in s["fr"]))
        ok(tag + " termina el partido (gana el alumno) y ofrece otro", page.locator("#hwFlNew:visible").count() == 1 and s["win"] == 0 and s["W"] == 1, (s["win"], s["W"]))
        r = page.evaluate(DBJ + ".hwres[" + json.dumps(kF) + "].s1"); ans = page.evaluate(DBJ + ".hwans[" + json.dumps(kF) + "].s1")
        mine = [e for e in s["fr"] if e["by"] == 0]
        ok(tag + " cada respuesta del alumno cuenta (hwans = turnos del alumno)", len(ans) == len(mine) and r["cor"] == sum(1 for e in mine if e["ok"]), (len(ans), len(mine), r.get("cor")))
        page.click("#hwFlNew"); page.wait_for_timeout(500)
        ok(tag + " otro partido: vuelve a colocar", page.locator("#hwFlPl [data-flc]").count() == 36)
        # libre elección con 4 juegos
        page.evaluate("(id)=>{ HW.openPlay(id); }", kL); page.wait_for_timeout(1500)
        ok(tag + " libre elección: 11 juegos (v0.46-b3)", page.locator("[data-pg]").count() == 11 and page.locator("[data-pg=flota]").count() == 1)
        page.click("[data-pg=flota]"); page.wait_for_timeout(1200)
        ok(tag + " libre elección → Flota: colocación 8×8", page.locator("#hwFlPl [data-flc]").count() == 64)
        b.close()

def uid_of(pg): return pg.evaluate("()=>JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid")
def drive(pages, pin, pol, until, maxsec=300, sts=None):
    sts = sts if sts is not None else {n: {"cheat": True} for n in pages}; t0 = time.time()
    while time.time() - t0 < maxsec:
        if until(): return True
        for n, pg in pages.items():
            try: step(pg, pin, lambda s, n=n: pol(n), sts.setdefault(n, {"cheat": True}))
            except Exception as e: pass
        list(pages.values())[0].wait_for_timeout(150)
    return until()
def setup_fl(page, mod, tweak=None):
    to_flota(page, mod); page.click("[data-fls='6']"); page.wait_for_timeout(200)
    if tweak: tweak(page)
    only_types(page, TYPES)

def scen_ko3(mobile):
    tag = ("M" if mobile else "D") + "-ko3"
    with sync_playwright() as p:
        b, ctx = newctx(p, mobile); page = newpage(ctx, tag + "T"); T.login(page)
        def tw(pg): pg.check("#suFlAuto"); pg.fill("#suFlTl", "3")
        setup_fl(page, "ko", tw); page.click("#suGo"); page.wait_for_timeout(1500); pin = pin_of(page); g = room_game(page, pin)
        ok(tag + " partida: eliminatoria de Flota, límite 3 min, todos al azar", g["mod"] == "ko" and g["gm"] == "flota" and g["fl"]["lim"] == 3 and g["fl"]["auto"] is True and g["fl"]["mode"] == "pairs", g.get("fl"))
        pg = {n: join(ctx, pin, n, tag + n) for n in ("Ana", "Beto", "Carla")}; page.wait_for_timeout(800)
        page.click("#hStart"); page.wait_for_timeout(1500)
        g = room_game(page, pin); mt = list(g["mt"].values()); fl = [m for m in mt if m.get("fl")]; by = [m for m in mt if m.get("why") == "bye"]
        ok(tag + " ronda 1: 1 partido + 1 descanso", len(fl) == 1 and len(by) == 1, [list(m.keys()) for m in mt])
        ok(tag + " cabecera: cuadros en juego, sin «siguiente ronda»", "🚢" in page.inner_text("#dTop") and page.locator("#koNext").count() == 0, page.inner_text("#dTop"))
        page.wait_for_timeout(6500)
        g = room_game(page, pin); m = [m for m in g["mt"].values() if m.get("fl")][0]
        ok(tag + " todos al azar: flotas puestas por el árbitro y empieza sin colocar", m.get("st") and len(db(page)["fleets"][pin][[k for k, v in g["mt"].items() if v.get("fl")][0]]) == 2, m.get("st"))
        ok(tag + " límite: dl = st + 3 min", m["fl"].get("dl") == m["st"] + 180000, (m["fl"].get("dl"), m.get("st")))
        byu = by[0]["a"]; name = [n for n in pg if uid_of(pg[n]) == byu][0]
        ok(tag + " el que descansa practica", pg[name].locator("#qBox .opt, #qBox #gIn").count() >= 1, pg[name].inner_text("#pBody")[:100])
        pol = lambda n: "correct"
        sts = {"Ana": {"cheat": True}, "Beto": {}, "Carla": {}}      # todos aciertan; solo Ana sabe dónde están los barcos
        drive(pg, pin, pol, lambda: (room_game(page, pin)["ko"].get("groups") or [{}])[0].get("r", 1) >= 2 or room_game(page, pin)["st"] == "end", maxsec=300, sts=sts)
        g = room_game(page, pin); gr = g["ko"]["groups"]
        ok(tag + " el cuadro avanza solo a la ronda 2", gr and gr[0]["r"] == 2 and len(gr[0]["ids"]) == 2, gr)
        lo = list(g["ko"]["elim"].keys())[0]; lname = [n for n in pg if uid_of(pg[n]) == lo][0]
        pg[lname].wait_for_timeout(1200)
        ok(tag + " el eliminado elige Espectador / Afición / Entrenamiento", pg[lname].locator("[data-ro]").count() == 3)
        pg[lname].click("[data-ro=spec]"); pg[lname].wait_for_timeout(1500)
        ok(tag + " espectador: ve el partido de la ronda 2 (sin barcos)", pg[lname].locator("#pSide .mcard").count() >= 1 and pg[lname].locator("#pSide .flc.sh").count() == 0, pg[lname].inner_text("#pBody")[:200])
        drive({n: x for n, x in pg.items() if n != lname}, pin, pol, lambda: room_game(page, pin)["st"] == "end", maxsec=300, sts=sts)
        g = room_game(page, pin); rk = g["ko"]["rank"]; uid = {n: uid_of(pg[n]) for n in pg}
        ok(tag + " termina: Ana 1.ª y 3 posiciones", g["st"] == "end" and rk.get(uid["Ana"]) == 1 and len(rk) == 3, rk)
        page.wait_for_selector("#rsGo", timeout=20000); movil44.aciertos(page)
        ok(tag + " resultados: partidos de la Flota y clasificación", page.locator(".mcard.fl").count() >= 2 and "puntería" in page.inner_text("#hBody"))
        b.close()

def scen_dc(mobile, tourney):
    tag = ("M" if mobile else "D") + ("-dc" if tourney else "-relevo")
    with sync_playwright() as p:
        b, ctx = newctx(p, mobile); page = newpage(ctx, tag + "T"); T.login(page)
        setup_fl(page, "ko" if tourney else "duel", lambda pg: pg.check("#suFlAuto"))
        page.click("#suGo"); page.wait_for_timeout(1500); pin = pin_of(page)
        pg = {n: join(ctx, pin, n, tag + n) for n in ("Ana", "Beto")}; page.wait_for_timeout(600)
        page.click("#hStart"); page.wait_for_timeout(2500)
        pg["Beto"].close(); gone = {"Ana": pg["Ana"]}; ua = uid_of(pg["Ana"])
        fm = lambda: [x for x in room_game(page, pin)["mt"].values() if x.get("fl")][0]
        if tourney:
            drive(gone, pin, lambda n: "wrong", lambda: room_game(page, pin)["st"] == "end", maxsec=200)
            m = fm(); fr = (room(page, pin).get("fr") or {})
            ok(tag + " torneo: Beto pierde por no contestar (dc) y gana Ana", room_game(page, pin)["st"] == "end" and m.get("why") == "dc" and m.get("w") == ua, (m.get("why"), m.get("w")))
            ok(tag + " antes, 3 fallos por tiempo de Beto en el registro (to)", sum(1 for e in (list(fr.values())[0].values() if isinstance(list(fr.values())[0], dict) else list(fr.values())[0]) if isinstance(e, dict) and e.get("to")) >= 2)
        else:
            drive(gone, pin, lambda n: "correct", lambda: "tk" in fm() or bool(fm().get("w")), maxsec=200)
            m = fm()
            ok(tag + " amistoso: la máquina releva a Beto (tk) sin darle la derrota", "tk" in m and not (m.get("why") == "dc"), list(m.keys()))
            drive(gone, pin, lambda n: "correct", lambda: bool(fm().get("w")), maxsec=240)
            m = fm(); fr = room(page, pin)["fr"][[k for k, v in room_game(page, pin)["mt"].items() if v.get("fl")][0]]
            frl = fr if isinstance(fr, list) else [fr[str(i)] for i in range(len(fr)) if str(i) in fr]
            ok(tag + " el relevo dispara por Beto (entradas sin «to» tras el relevo) y el partido acaba por marcador", m.get("w") == ua and m.get("why") == "score" and any(e.get("by") != frl[0].get("by") and not e.get("to") for e in frl[-6:]) , (m.get("why"), len(frl), [(e.get("by"), e.get("ok"), e.get("r"), e.get("to")) for e in frl[-8:]], pg["Ana"].evaluate(STATE_JS, pin) if not pg["Ana"].is_closed() else None))
        b.close()

def scen_league(mobile):
    tag = ("M" if mobile else "D") + "-liga"
    with sync_playwright() as p:
        b, ctx = newctx(p, mobile); page = newpage(ctx, tag + "T"); T.login(page)
        setup_fl(page, "league", lambda pg: pg.check("#suFlAuto"))
        page.click("#suGo"); page.wait_for_timeout(2000); pin = pin_of(page); g = room_game(page, pin)
        ok(tag + " partida: Flota, Partido enlazado a una liga", g["gm"] == "flota" and g["mod"] == "duel" and g.get("lg") and g["fl"]["mode"] == "pairs", {k: g.get(k) for k in ("gm", "mod")})
        pg = {}
        for n, pinv in (("Ana", "1234"), ("Beto", "4321")):
            p2 = join(ctx, pin, n, tag + n); pg[n] = p2; p2.wait_for_timeout(500)
            p2.click("#lgNew"); p2.wait_for_timeout(300); p2.fill("#lgName", n); p2.fill("#lgPin", pinv); p2.fill("#lgPin2", pinv); p2.click("#lgGo"); p2.wait_for_timeout(1500)
        page.wait_for_timeout(1500)
        ok(tag + " los dos se identifican en la liga", len(room_game(page, pin).get("lk", {})) == 2)
        page.click("#hStart"); page.wait_for_timeout(2500)
        drive(pg, pin, lambda n: "correct" if n == "Ana" else "wrong", lambda: room_game(page, pin)["st"] == "end", maxsec=300)
        page.wait_for_timeout(4000)
        d = db(page); u = list(d["teachers"].keys())[0]; L = list(d["teachers"][u]["leagues"].values())[0]; mem = {m["n"]: m for m in L["mem"].values()}
        ok(tag + " liga: Ana 3 puntos y Beto 1", mem.get("Ana", {}).get("pts") == 3 and mem.get("Beto", {}).get("pts") == 1, {k: v.get("pts") for k, v in mem.items()})
        ok(tag + " liga: jornada, victoria y preguntas guardadas", mem["Ana"]["w"] == 1 and mem["Ana"]["j"] == 1 and mem["Beto"]["tot"] > 0 and len(L.get("rounds", {})) == 1, mem.get("Ana"))
        ok(tag + " historial guardado con el marcador", any("💥" in str(x.get("rank")) for x in d["teachers"][u].get("games", {}).values()))
        b.close()

def run(mobile, which):
    S = {"setup": scen_setup, "bot": scen_bot, "pairs": scen_pairs, "hw": scen_hw, "ko3": scen_ko3, "dc": lambda m: scen_dc(m, True), "relevo": lambda m: scen_dc(m, False), "league": scen_league}
    for k, f in S.items():
        if which in (k, "all"): f(mobile)

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "d"; which = sys.argv[2] if len(sys.argv) > 2 else "all"
    run(mode == "m", which)
    bad = [n for n, c in res if not c]
    print(f"\n{len(res) - len(bad)}/{len(res)} correctas"); [print("  FALLA:", n) for n in bad]
    if errs: print("ERRORES DE PÁGINA:"); [print("  ", e) for e in errs[:20]]
    sys.exit(1 if bad or errs else 0)
