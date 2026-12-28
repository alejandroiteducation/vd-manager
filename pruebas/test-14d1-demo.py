"""Fase 14D · bloque 1: Jugar + Classic + Ruleta + deberes (modo demo).   python3 test-14d1-demo.py
   A. Elegir juego: desde ▶ Jugar del set, fichas de Classic, Ruleta, Tenis y Flota (dicen qué tipos del set usan) y, en «Sin móviles», 🖥 Pizarra.
   B. Ajustes: modalidad, cómo termina, orden, tiempo, opciones (mostrar si acierta, unirse tarde, pistas), 🎲 automáticas; Ruleta sin Partido,
      Eliminatorias ni Carrera; se recuerdan los últimos ajustes de cada juego y «Volver a los predeterminados».
   C. ACEPTACIÓN: un set con los 14 tipos + 🎲 (y un audio grabado) se juega en Classic dirigido con dos móviles: cada pregunta con su tipo,
      su tiempo (cur.closeAt) y sus puntos (×2, 👑 ×3, V/F la mitad): los puntos de cada alumno cuadran pregunta a pregunta; el alumno oye el audio
      grabado (copia de la sala: gaud); estadística por pregunta (x:{id}).
   D. Ruleta (contrarreloj, 390 px): tras un acierto gira la ruleta y multiplica los puntos · unirse tarde = no + «Dejar entrar» · ⚙ (pausa con relojes
      corridos, tiempo por pregunta, mostrar si acierta = solo ✔/✘) · 🎭 interferencia, quitar el 20 %, lluvia · ⋯ Sacar de la sala (vuelve con sus puntos)
      y Expulsar (no puede volver).
   E. Deberes: 📝 Asignar desde el set → motor común (tipos nuevos, tiempo y puntos), copia del audio (hwaud); el alumno contesta, las respuestas se guardan
      POR VALOR y el profesor las corrige con la clave (📱 solo la voz marcada a mano).
   F. Ventana de pregunta: «Otras respuestas válidas» y «Contiene» (vista previa ✔ y guardado en setq).
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, json, os, time, base64, struct, io, traceback, importlib.util
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("t140", os.path.join(HERE, "test-14-0-demo.py")); T = importlib.util.module_from_spec(_s); _s.loader.exec_module(T)
URL = T.URL; vis = T.vis
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra)[:500] if (extra and not cond) else ""))
PNG = T.PNG
def wav():
    n = 1600; b = io.BytesIO(); b.write(b"RIFF" + struct.pack("<I", 36 + n * 2) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 1, 8000, 16000, 2, 16) + b"data" + struct.pack("<I", n * 2) + b"\0\0" * n)
    return "data:audio/wav;base64," + base64.b64encode(b.getvalue()).decode()
AUD = wav()
QS = {
  "a1": {"tipo": "auto", "palabra": {"es": "perro", "art": "el", "et": "koer"}, "media": {"img": "im_perro"}, "pos": 0, "puntos": 2},
  "a2": {"tipo": "auto", "palabra": {"es": "gato", "art": "el", "et": "kass"}, "media": {"img": "im_gato"}, "pos": 1, "tiempo": 0},
  "e1": {"tipo": "elegir", "texto": "¿Qué animal ladra?", "correcta": ["el perro"], "incorrectas": ["el gato", "la vaca"], "pos": 2, "puntos": "jefe"},
  "v1": {"tipo": "vf", "texto": "El gato ladra", "vf": False, "pos": 3},
  "i1": {"tipo": "intrusa", "correcta": ["el lunes"], "incorrectas": ["el perro", "el gato", "la vaca"], "pos": 4},
  "h1": {"tipo": "hueco", "texto": "Yo [tengo] fiebre", "pos": 5, "tiempo": 30},
  "o1": {"tipo": "ordena", "texto": "Yo tengo dolor_de_cabeza", "pos": 6},
  "l1": {"tipo": "letras", "texto": "gato", "pos": 7},
  "n1": {"tipo": "anagrama", "texto": "fiebre", "pos": 8},
  "t1": {"tipo": "traduce", "texto": "olen väsinud", "correcta": ["estoy cansado/a"], "idioma": "es", "idioma_o": "et", "pos": 9},
  "d1": {"tipo": "dictado", "texto": "estoy resfriado", "media": {"aud": "au1"}, "pos": 10},
  "g1": {"tipo": "ahorcado", "texto": "casa", "pista": "maja", "pos": 11},
  "c1": {"tipo": "clasifica", "texto": "fiebre", "grupo": "TENER", "pos": 12},
  "r1": {"tipo": "relaciona", "pares": [{"a": "perro", "b": "koer"}, {"a": "gato", "b": "kass"}, {"a": "vaca", "b": "lehm"}], "pos": 13},
  "z1": {"tipo": "voz", "texto": "Me duele la cabeza", "pos": 14},
  "u1": {"tipo": "elegir_audio", "texto": "el perro", "correcta": ["el perro"], "incorrectas": ["el gato", "la vaca"], "media": {"aud": "tts"}, "pos": 15}
}
MARI = "mari00001"
def gdb(p, path): return T.db(p, path)
def seed(p):
    u = T.uid(p); n = int(time.time() * 1000)
    d = p.evaluate(T.DB); Tt = d.setdefault("teachers", {}).setdefault(u, {})
    img = lambda nm: {"name": nm, "key": nm, "w": 1, "h": 1, "size": 10, "createdAt": 1}
    Tt.update({"images": {"im_perro": img("perro"), "im_gato": img("gato"), "im_vaca": img("vaca")}, "imgdata": {"im_perro": PNG, "im_gato": PNG, "im_vaca": PNG},
      "auds": {"au1": {"dur": 1, "size": 100, "mime": "audio/wav", "createdAt": 1}}, "auddata": {"au1": AUD}, "groups": {"g1": {"name": "7A", "createdAt": 1}},
      "mig14": {"ok": True, "at": 1, "ver": "0.38", "ids": {}, "f": {}}, "roster": {MARI: {"name": "María"}},
      "sets": {"s1": {"motor": "q", "creacion": "manual", "titulo": "Mixto", "tipo": "elegir", "tiempo": 20, "grupos": ["TENER", "ESTAR"], "n": 3, "nx": 13, "nw": 2, "nq": 1, "createdAt": 1, "updatedAt": 1}},
      "setq": {"s1": QS}})
    d["students"] = {MARI: {"t": u, "u": "Mari", "v": 1, "grp": "g1", "av": "a01", "at": n, "last": n}}
    d["usernames"] = {"mari": {"sid": MARI, "v": 1}}; d["uidmap"] = {"acc-mari": {"sid": MARI, "t": u, "v": 1, "inv": "X"}}
    p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d); return u
def page(ctx, tag, w=1280, h=860):
    p = ctx.new_page(); p.set_default_timeout(10000); p.set_viewport_size({"width": w, "height": h})
    p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
    p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "ERR_" not in m.text else None)
    p.on("dialog", lambda d: d.accept()); p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
    return p
def to_sets(p):
    p.evaluate("localStorage.setItem('vdmMain', JSON.stringify('banks'))"); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
def room(p):
    pins = list((gdb(p, "rooms") or {}).keys()); return pins[0] if pins else None
def join(ctx, pin, name, tag, w=1280, h=860):
    s = page(ctx, tag, w, h)
    s.goto(URL + "?pin=" + pin); s.wait_for_selector("#jPin"); s.fill("#jPin", pin); s.fill("#jName", name); s.click("#jGo"); s.wait_for_timeout(700)
    s.locator("#avGrid > *").first.click(); s.click("#avGo"); s.wait_for_timeout(900); return s
def uidOf(s): return s.evaluate("JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid")
def score(p, pin, uid): return ((gdb(p, f"rooms/{pin}/sc/{uid}") or {}).get("score", 0))

# ---------- contestar una pregunta (bien o mal) con lo que dice la propia pregunta de la partida ----------
def answer(s, q, right, box="#qBox"):
    B = lambda sel: s.locator(box + " " + sel)
    if q["t"] == "vq":
        I = q["I"]; tp = I["tipo"]; cl = I.get("clave")
        if tp in ("elegir", "elegir_audio", "intrusa"):
            opts = [o["v"] for o in I["opts"]]; good = [o["v"] for o in I["opts"] if o.get("ok")] or cl
            v = good[0] if right else next(o for o in opts if o not in good)
            B(f"[data-vqo='{opts.index(v)}']").click()
        elif tp == "vf": B(f"[data-vqvf='{'true' if (cl if right else not cl) else 'false'}']").click()
        elif tp == "hueco": B("input.vqgapin").first.fill(cl[0][0] if right else "zzz"); B("[data-vqok]").click()
        elif tp == "letras" and I.get("serp"):                                   # b5 (H5): 🐍 serpiente: el camino (bien) o una casilla de al lado que no toca (mal)
            S = I["serp"]; path = S["path"]
            if right:
                for c in path: B(f"[data-vqsn='{c}']").click(); s.wait_for_timeout(30)
            else:                                                                # otro camino de casillas contiguas del mismo largo que no da la palabra
                n, cells, L = S["n"], S["cells"], len(path); word = "".join(cells[c] for c in path)
                def dfs(pth):
                    if len(pth) == L: return pth if "".join(cells[c] for c in pth) != word else None
                    cur = pth[-1]
                    for x in (cur + 1, cur - 1, cur + n, cur - n):
                        if 0 <= x < n * n and x not in pth and (abs(x - cur) == n or x // n == cur // n):
                            r = dfs(pth + [x])
                            if r: return r
                    return None
                alt = dfs([path[0]]) or path
                for c in alt: B(f"[data-vqsn='{c}']").click(); s.wait_for_timeout(30)
        elif tp in ("ordena", "letras"):
            want = (cl if tp == "ordena" else list(I["texto"])) if right else [f["v"] for f in I["fichas"]]
            for v in want:
                B("[data-vqin]").filter(has_text=v).first.click() if tp == "ordena" else B("[data-vqin]").filter(has_text=v).first.click(); s.wait_for_timeout(40)
            if B("[data-vqok]:not([disabled])").count(): B("[data-vqok]").click()
        elif tp in ("anagrama", "traduce", "dictado"): B("[data-vqin2]").fill(cl[0].replace("/a", "") if right else "zzz"); B("[data-vqok]").click()
        elif tp == "clasifica" and I.get("tab"):                                 # b5 (H6): tablero: cada ficha a su grupo (mal: la primera al otro)
            for k, f in enumerate(I["fichas"]):
                B(f"[data-vqtf='{f['k']}']").first.click(); s.wait_for_timeout(40)
                g = f["g"] if (right or k) else (1 - f["g"] if len(I["gq"]) == 2 else (f["g"] + 1) % len(I["gq"])); B(f"[data-vqtg='{g}']").click(); s.wait_for_timeout(40)
            B("[data-vqok]").click()
        elif tp == "clasifica": B("[data-vqgr]").filter(has_text=cl if right else next(g for g in I["grupos"] if g != cl)).first.click()
        elif tp == "relaciona":
            if not right: B("[data-vql='0']").click(); B("[data-vqr='1']").click(); s.wait_for_timeout(450)
            for i in range(len(I["pares"])): B(f"[data-vql='{i}']").click(); B(f"[data-vqr='{i}']").click(); s.wait_for_timeout(60)
        elif tp == "voz": B(f"[data-vqman='{1 if right else 0}']").click()
        elif tp == "ahorcado":
            letters = I["necesarias"] if right else [c for c in "zxwvkjq" if c not in I["necesarias"]][:6]
            for c in letters: B(f"[data-vqlt='{c}']").click(); s.wait_for_timeout(30)
    else:
        if q["t"] in ("pick", "mean", "ipick", "art"): B(f"[data-o='{q['a'] if right else (q['a'] + 1) % len(q['o'])}']").click()
        elif q["t"] in ("tf", "qtf"): B(f"[data-o='{q['a'] if right else 1 - q['a']}']").click()
        else: B("#gIn").fill(q["a"] if right else "zzz"); B("#gVal").click()
QG_TF = ("tf", "qtf")
def expected(q, right):           # dirigido, sin rapidez ni combos: 1000 × puntos de la pregunta (V/F la mitad; el fallo de V/F resta la mitad)
    tf = q["t"] in QG_TF or (q["t"] == "vq" and q["I"]["tipo"] == "vf"); pt = q.get("pt") or 1
    return int(1000 * pt * (0.5 if tf else 1)) if right else (-500 if tf else 0)

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        ctx = b.new_context()
        p = page(ctx, "P")
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on")
        u = seed(p); prof = p.evaluate("sessionStorage.getItem('vdmDemoUser')"); to_sets(p)
        # ---------- A. Elegir juego ----------
        p.locator("[data-splay]").first.click(); p.wait_for_timeout(800)
        cards = {c.get_attribute("data-game"): c.inner_text() for c in p.locator(".gcard[data-game]").all()}
        ok("A1 ▶ Jugar del set → Elegir juego: Classic, Ruleta, Pick a Box (b7), Tenis, Flota y los siete de «Deportes y aventuras»", set(cards) == {"classic", "ruleta", "pick", "tenis", "flota", "futbol", "basket", "gol", "atletismo", "invasion", "zombies", "mercado"}, list(cards))
        ok("A2 fila «Sin móviles» con 🖥 Pizarra", vis(p, ".gcard[data-board]") and "Sin móviles" in p.inner_text("#hBody"))
        ok("A3 cada ficha: dificultad, tiempo ideal, jugadores y modalidades", all("⏱" in t and "👥" in t for t in cards.values()) and "Liga" in cards["classic"])
        ok("A4 Classic y Ruleta usan las 16 preguntas", "Usa las 16 preguntas" in cards["classic"] and "Usa las 16 preguntas" in cards["ruleta"], cards["classic"][-80:])
        ok("A5 Tenis y Flota dicen qué no usan y por qué (bloque 2: solo la Voz, «en un duelo no vale»)", "no se usa" in cards["tenis"] and "duelo" in cards["tenis"] and "duelo" in cards["flota"], cards["tenis"][-120:])
        ok("A6 la Ruleta explica su ruleta y no tiene Partido ni Eliminatorias", "ruleta" in cards["ruleta"].lower() and "Partido" not in cards["ruleta"] and "Eliminatorias" not in cards["ruleta"])
        p.locator(".gcard[data-board]").click(); p.wait_for_timeout(900)
        ok("A7 la ficha 🖥 Pizarra abre su configuración (sin sala)", vis(p, "#sBoard.on") and not room(p))
        p.locator("#bdBack").click(); p.wait_for_timeout(500); to_sets(p)
        # ---------- B. Ajustes ----------
        p.locator("[data-splay]").first.click(); p.wait_for_timeout(700); p.locator(".gcard[data-game=ruleta]").click(); p.wait_for_timeout(500)
        mods = [x.get_attribute("data-mod") for x in p.locator("[data-mod]").all()]; rits = [x.get_attribute("data-rit") for x in p.locator("[data-rit]").all()]
        ok("B1 Ruleta: Individual, Equipos, Jefe y Liga · Dirigido y Contrarreloj (sin Carrera)", mods == ["ffa", "teams", "boss", "league"] and rits == ["dir", "time"], (mods, rits))
        ok("B2 Ruleta: «mostrar si acierta» sin «Nada» (la ruleta enseña el acierto) y aviso de la ruleta", [x.get_attribute("data-show") for x in p.locator("[data-show]").all()] == ["all", "ok"] and "🎡" in p.inner_text("#hBody"))
        ok("B3 Ajustes: orden, tiempo por pregunta, unirse tarde, pistas y 🎲 automáticas (el set tiene 2)", p.locator("[data-ord]").count() == 2 and p.locator("[data-tmo]").count() == 3 and vis(p, "#suLate") and vis(p, "#suPistas") and "Preguntas automáticas (2)" in p.inner_text("#hBody"))
        ok("B4 primera vez: predeterminados", "predeterminados" in p.inner_text(".jgfoot").lower())
        p.click("[data-rit=time]"); p.wait_for_timeout(200); p.fill("#suMin", "3"); p.locator("#suLate").uncheck(); p.locator("#suSpeed").uncheck(); p.locator("#suCombo").uncheck()
        p.locator("#suGo").click(); p.wait_for_timeout(1600)
        last = gdb(p, f"teachers/{u}/prefs/last/ruleta") or {}
        ok("B5 al crear la sala se guardan los ajustes de ese juego (prefs/last/ruleta)", last.get("rit") == "time" and last.get("min") == 3 and last.get("late") is False and "banks" not in last, last)
        pin = room(p); g = gdb(p, f"rooms/{pin}/game")
        ok("B6 partida de Ruleta con el motor común y la ruleta", g and g.get("motor") == 1 and g.get("wheel") == 1 and g.get("rit") == "time" and g.get("late") is False, g and {k: g.get(k) for k in ("motor", "wheel", "rit", "late")})
        p.locator("#hCancel").click(); p.wait_for_timeout(300); p.locator("#mbox .acc, #mOk").last.click(); p.wait_for_timeout(800)
        to_sets(p); p.locator("[data-splay]").first.click(); p.wait_for_timeout(700); p.locator(".gcard[data-game=ruleta]").click(); p.wait_for_timeout(500)
        ok("B7 al volver a la Ruleta: sus últimos ajustes (contrarreloj, 3 min, unirse tarde apagado)", "on" in (p.get_attribute("[data-rit=time]", "class") or "") and p.input_value("#suMin") == "3" and not p.is_checked("#suLate"))
        p.locator("#suReset").click(); p.wait_for_timeout(300)
        ok("B8 «Volver a los predeterminados»: dirigido y unirse tarde encendido", "on" in (p.get_attribute("[data-rit=dir]", "class") or "") and p.is_checked("#suLate"))
        p.locator("#hBack").click(); p.wait_for_timeout(400); p.locator(".gcard[data-game=classic]").click(); p.wait_for_timeout(500)
        ok("B9 Classic tiene sus propios ajustes (no los de la Ruleta)", "on" in (p.get_attribute("[data-rit=dir]", "class") or "") and p.locator("[data-mod]").count() == 6)
        # ---------- C. ACEPTACIÓN: Classic dirigido, todos los tipos, tiempo y puntos por pregunta ----------
        p.locator("#suAll").check(); p.wait_for_timeout(200); p.click("[data-ord=set]"); p.wait_for_timeout(200)
        p.locator("#suSpeed").uncheck(); p.locator("#suCombo").uncheck()
        p.click("#suAdv"); p.wait_for_timeout(250)
        for _ in range(30):
            if not p.locator("[data-ty].on").count(): break
            p.locator("[data-ty].on").first.click(); p.wait_for_timeout(60)
        p.locator("[data-ty=etes]").click(); p.wait_for_timeout(80); p.locator("[data-ty=dict]").click(); p.wait_for_timeout(80)
        p.locator("#suGo").click(); p.wait_for_timeout(1800)
        pin = room(p); g = gdb(p, f"rooms/{pin}/game"); qs = g["qs"]
        tipos = [q["I"]["tipo"] if q["t"] == "vq" else "auto:" + q["t"] for q in qs]
        ok("C1 la partida lleva las 16 preguntas en el orden del set", [q["qid"] for q in qs] == sorted(QS, key=lambda k: QS[k]["pos"]), [q["qid"] for q in qs])
        ok("C2 los 14 tipos con la pieza común y las 🎲 con los tipos elegidos (etes/dict)", set(t for t in tipos if not t.startswith("auto:")) == {"elegir", "vf", "intrusa", "hueco", "ordena", "letras", "anagrama", "traduce", "dictado", "ahorcado", "clasifica", "relaciona", "voz", "elegir_audio"} and all(t in ("auto:etes", "auto:dict") for t in tipos if t.startswith("auto:")), tipos)
        byq = {q["qid"]: q for q in qs}
        ok("C3 tiempo de cada pregunta: el suyo (30) · el del set (20) · sin límite (0)", byq["h1"].get("tm") == 30 and byq["v1"].get("tm") == 20 and not byq["a2"].get("tm"))
        ok("C4 puntos de cada pregunta: ×2 y 👑 ×3", byq["a1"].get("pt") == 2 and byq["e1"].get("pt") == 3 and not byq["v1"].get("pt"))
        ok("C5 el audio grabado va en la sala (gaud) para los alumnos", (gdb(p, f"rooms/{pin}/gaud/au1") or "") == AUD)
        ana = join(ctx, pin, "Ana", "Ana"); bea = join(ctx, pin, "Bea", "Bea")
        ua, ub = uidOf(ana), uidOf(bea)
        p.wait_for_timeout(500); p.click("#hStart"); ana.wait_for_timeout(4200)
        tot_a = 0; exp_sum = 0; bad_pts = []; bad_tm = []; ans_err = []
        for k, q in enumerate(qs):
            cur = gdb(p, f"rooms/{pin}/game/cur") or {}
            want_tm = (q.get("tm") or 0) * 1000
            if (cur.get("closeAt") or 0) - (cur.get("openAt") or 0) != want_tm if want_tm else cur.get("closeAt"): bad_tm.append((q["qid"], cur))
            if q["t"] == "vq" and q["I"]["tipo"] == "dictado":
                got = ana.evaluate("async () => await VQ.ENV.audio('au1')")
                ok("C6 el alumno oye el audio grabado (copia de la sala, sin leer la biblioteca del profe)", got == AUD)
            pw2 = 1
            try:
                ana.wait_for_selector("#qBox .vqbox, #qBox .opt, #qBox #gIn", timeout=6000); bea.wait_for_selector("#qBox .vqbox, #qBox .opt, #qBox #gIn", timeout=6000)
                pw2 = 2 if ana.evaluate(f"(() => {{ const P = GM._ps(); return P && P.dp && P.dp.curK === {k} ? P.dp.cur : null; }})()") == "x2" else 1      # potenciador ×2 de la barra de energía (Classic, como siempre)
                answer(ana, q, True); answer(bea, q, False)
            except Exception as e: ans_err.append((q["qid"], str(e)[:160]))
            for _ in range(30):
                if (gdb(p, f"rooms/{pin}/game/cur") or {}).get("st") == "closed": break
                p.wait_for_timeout(200)
            ana.wait_for_timeout(900)
            tot_a += expected(q, True) * pw2; exp_sum += expected(q, True) * pw2
            if score(p, pin, ua) != tot_a: bad_pts.append((q["qid"], q["t"], score(p, pin, ua), tot_a)); tot_a = score(p, pin, ua)
            if k < len(qs) - 1: p.locator("#dBtns button", has_text="Siguiente").click(); ana.wait_for_timeout(700)
        ok("C7 cada pregunta abre con SU tiempo (cur.closeAt − openAt = tiempo de la pregunta; sin límite = 0)", not bad_tm, bad_tm[:3])
        ok("C8 los 16 tipos se contestan en el móvil (pieza común y los de siempre)", not ans_err, ans_err[:3])
        ok("C9 ACEPTACIÓN: los puntos de Ana cuadran pregunta a pregunta (1000 × ×2 / 👑 ×3, V/F la mitad)", not bad_pts and score(p, pin, ua) == exp_sum, (bad_pts[:4], score(p, pin, ua), exp_sum))
        sb = gdb(p, f"rooms/{pin}/sc/{ub}") or {}
        ok("C10 Bea (todo mal): 16 fallos y 0 puntos", sb.get("wr") == 16 and sb.get("cor", 0) == 0 and sb.get("score", 0) == 0, sb)
        lv = gdb(p, f"rooms/{pin}/live") or {}
        k_or = [k for k, q in enumerate(qs) if q["qid"] == "o1"][0]; gvo = ((lv.get(str(k_or)) or {}).get(ua) or {}).get("gv")
        ok("C11 la respuesta va por valor (Ordena = lista de fichas en JSON)", gvo and json.loads(gvo) == ["Yo", "tengo", "dolor de cabeza"], gvo)
        p.locator("#dBtns button", has_text="ver resultados").click(); p.wait_for_timeout(1800)
        st = gdb(p, f"teachers/{u}/stats/s1") or {}
        ok("C12 estadística por pregunta también para los tipos nuevos (x:{id})", st.get("x:t1", {}).get("n") == 2 and st.get("x:t1", {}).get("ok") == 1 and "q:¿que animal ladra?" in st, list(st)[:6])
        ok("C13 pantalla final del alumno", vis(ana, "#pEnd") and ana.locator("#pEnd").inner_text().strip() != "")
        ana.close(); bea.close()
        # ---------- D. Ruleta (contrarreloj, móvil 390 px), unirse tarde, ⚙, 🎭, ⋯ ----------
        p.locator("#hBack").click(); p.wait_for_timeout(600)
        T.nav(p, "games", "Partidas"); p.locator("[data-vsub=room]:visible").first.click(); p.wait_for_timeout(400)
        p.locator("[data-act=close]").click(); p.wait_for_timeout(300); p.locator("#mbox .acc, #mOk").last.click(); p.wait_for_timeout(900)
        to_sets(p); p.locator("[data-splay]").first.click(); p.wait_for_timeout(700); p.locator(".gcard[data-game=ruleta]").click(); p.wait_for_timeout(500)
        p.click("[data-rit=time]"); p.fill("#suMin", "4"); p.locator("#suLate").uncheck(); p.locator("#suSpeed").uncheck(); p.locator("#suCombo").uncheck(); p.click("[data-ord=set]")
        p.click("#suAdv"); p.wait_for_timeout(250)
        for _ in range(30):
            if not p.locator("[data-ty].on").count(): break
            p.locator("[data-ty].on").first.click(); p.wait_for_timeout(60)
        p.locator("[data-ty=etes]").click(); p.wait_for_timeout(80)
        p.locator("#suGo").click(); p.wait_for_timeout(1600)
        pin = room(p); g = gdb(p, f"rooms/{pin}/game"); qs = g["qs"]
        ana = join(ctx, pin, "Ana", "AnaM", 390, 780); ua = uidOf(ana)
        ok("D1 sala de espera: ⋯ en cada alumno y ⚙", p.locator("#hBody .pcard [data-pm]").count() == 1 and p.locator("#hTools [data-mdtool=gear]").count() == 1)
        p.click("#hStart"); ana.wait_for_timeout(4300)
        ok("D2 en partida: ⏸ ⚙ 🎭 en la pantalla del profesor", all(p.locator(f"#hTools [data-mdtool={k}]").count() == 1 for k in ("pz", "gear", "troll")))
        bea = join(ctx, pin, "Bea", "BeaM", 390, 780); ub = uidOf(bea)
        ok("D3 unirse tarde = no: Bea espera en la sala («espera a que el profesor te deje entrar»)", "deje entrar" in bea.inner_text("#lbGame") and not vis(bea, "#sPlay.on"))
        # Ana acierta la primera: gira la ruleta
        ana.wait_for_selector("#qBox .vqbox, #qBox .opt, #qBox #gIn"); q0 = qs[ana.evaluate("GM._ps().k")]; answer(ana, q0, True)
        ana.wait_for_selector("#gWheel.on", timeout=4000); m = int(ana.get_attribute("#gWheel", "data-m") or 0)
        ana.screenshot(path="/tmp/14d1_ruleta.png")
        ok("D4 Ruleta: tras un acierto aparece la ruleta en el móvil (390 px)", vis(ana, "#gWheel.on") and m in (1, 2, 3, 5) and vis(ana, "#gSpin"))
        ana.locator("#gSpin").click(); ana.wait_for_timeout(3800)
        base = 100 * (q0.get("pt") or 1) * (0.5 if (q0["t"] in QG_TF or (q0["t"] == "vq" and q0["I"]["tipo"] == "vf")) else 1)
        ok("D5 la ruleta multiplica los puntos de esa pregunta", score(p, pin, ua) == int(base * m), (score(p, pin, ua), base, m))
        # ⚙: dejar entrar a Bea · tiempo por pregunta · solo ✔/✘
        p.locator("#hTools [data-mdtool=gear]").click(); p.wait_for_timeout(500)
        row = [r for r in p.locator("#mbox .mdpl").all() if "Bea" in r.inner_text()]
        ok("D6 ⚙ › Alumnos: Bea sale como «esperando»", row and "esperando" in row[0].inner_text())
        row[0].locator("[data-pmx]").click(); p.wait_for_timeout(150); row[0].locator("[data-pa=in]").click(); p.wait_for_timeout(1500)
        ok("D7 «✅ Dejar entrar» → Bea entra en la partida", vis(bea, "#sPlay.on") and (gdb(p, f"rooms/{pin}/game/inP") or {}).get(ub) is True)
        p.locator("#mbox [data-mdt=fixed]").click(); p.wait_for_timeout(400)
        ok("D8 ⚙ tiempo por pregunta: fijo (game.tov) desde la siguiente", gdb(p, f"rooms/{pin}/game/tov") == 20)
        p.locator("#mbox [data-mds=ok]").click(); p.wait_for_timeout(500)
        ok("D9 ⚙ mostrar si acierta → solo ✔/✘", gdb(p, f"rooms/{pin}/game/show") == "ok")
        p.locator("#mbox [data-close]").first.click(); p.wait_for_timeout(300)
        # Bea falla: ✘ sin solución
        for _ in range(20):
            if bea.locator("#qBox .vqbox, #qBox .opt, #qBox #gIn").count() and not bea.locator("#qFeedback.on").count(): break
            bea.wait_for_timeout(300)
        k = bea.evaluate("GM._ps().k"); answer(bea, qs[k], False); bea.wait_for_timeout(500)
        bea.wait_for_selector(".sqfr"); fb = bea.inner_text(".sqfr")      # v0.46-b3: el veredicto, en la franja de arriba
        ok("D10 «solo ✔/✘»: el móvil dice ✘ pero no enseña la solución", "✘" in fb and bea.locator("#qFeedback .sol, #qFeedback .vqsol, #qBox .good").count() == 0, fb[:120])
        # pausa
        end0 = gdb(p, f"rooms/{pin}/game/endAt"); p.locator("#hTools [data-mdtool=pz]").click(); p.wait_for_timeout(900)
        ok("D11 ⏸ pausa: los móviles se tapan y la pantalla del profesor lo dice", vis(ana, "#gPause.on") and vis(bea, "#gPause.on") and "Pausa" in p.inner_text("#hInfo"))
        p.wait_for_timeout(1500); p.locator("#hTools [data-mdtool=pz]").click(); p.wait_for_timeout(900)
        shift = (gdb(p, f"rooms/{pin}/game/endAt") or 0) - (end0 or 0)
        ok("D12 ▶ reanudar: se quita la pausa y el final se corre lo que duró (≥ 2 s)", not vis(ana, "#gPause.on") and gdb(p, f"rooms/{pin}/game/pz") is None and shift >= 2000, shift)
        # 🎭
        p.locator("#hTools [data-mdtool=troll]").click(); p.wait_for_timeout(400)
        ok("D13 🎭 trolear: a quién (líder, todos, cada alumno) y qué (6 interferencias + al azar, quitar 20 %, lluvia)", p.locator("#mbox [data-who]").count() == 4 and p.locator("#mbox [data-jam]").count() == 7 and p.locator("#mbox [data-ta]").count() == 2)
        p.locator("#mbox [data-who=leader]").click(); p.wait_for_timeout(200); p.locator("#mbox [data-jam=espejo]").click(); p.wait_for_timeout(1300)
        lead = ana if score(p, pin, ua) >= score(p, pin, ub) else bea
        ok("D14 interferencia al líder: le llega al móvil", "fx-espejo" in lead.evaluate("document.body.className"))
        p.wait_for_timeout(4200)
        s_before = score(p, pin, ua); p.locator("#hTools [data-mdtool=troll]").click(); p.wait_for_timeout(300)
        p.locator(f"#mbox [data-who='{ua}']").click(); p.wait_for_timeout(200); p.locator("#mbox [data-ta=steal]").click(); p.wait_for_timeout(1500)
        ok("D15 quitar el 20 % a Ana", score(p, pin, ua) == s_before - round(s_before * .2) or (s_before == 0 and score(p, pin, ua) == 0), (s_before, score(p, pin, ua)))
        p.wait_for_timeout(4200); p.locator("#hTools [data-mdtool=troll]").click(); p.wait_for_timeout(300)
        p.locator("#mbox [data-who=all]").click(); p.wait_for_timeout(200); p.locator("#mbox [data-ta=rain]").click(); p.wait_for_timeout(800)
        ok("D16 🌧 lluvia de puntos para todos (evento de la partida)", (gdb(p, f"rooms/{pin}/game/ev") or {}).get("type") == "lluvia")
        # ⋯ Sacar de la sala y volver · Expulsar
        sb0 = score(p, pin, ub)
        rows = [r for r in p.locator("#fRank .rk").all() if "Bea" in r.inner_text()]
        rows[0].locator("[data-pm]").click(); p.wait_for_timeout(300)
        menu = p.inner_text("#menu")
        ok("D17 ⋯ en el ranking: Renombrar, Prohibir apodo, Sacar de la sala, Expulsar", all(w in menu for w in ("Renombrar", "Prohibir", "Sacar de la sala", "Expulsar")), menu)
        p.locator("#menu button", has_text="Sacar").click(); p.wait_for_timeout(300); p.locator("#mbox .acc, #mOk").last.click(); p.wait_for_timeout(1300)
        ok("D18 Sacar: Bea vuelve a la sala con «↩ Volver a entrar»", vis(bea, "#lbRejoin") and not gdb(p, f"rooms/{pin}/players/{ub}"))
        bea.click("#lbRejoin"); bea.wait_for_timeout(900); bea.locator("#avGrid > *").first.click(); bea.click("#avGo"); bea.wait_for_timeout(1600)
        ok("D19 Bea vuelve a la partida con sus puntos", vis(bea, "#sPlay.on") and score(p, pin, ub) == sb0 and bea.evaluate("GM._ps() && GM._ps().score") == sb0, (sb0, score(p, pin, ub)))
        rows = [r for r in p.locator("#fRank .rk").all() if "Bea" in r.inner_text()]
        rows[0].locator("[data-pm]").click(); p.wait_for_timeout(300); p.locator("#menu button", has_text="Expulsar").click(); p.wait_for_timeout(300); p.locator("#mbox .acc, #mOk").last.click(); p.wait_for_timeout(1300)
        ok("D20 Expulsar: Bea no tiene «Volver a entrar»", not vis(bea, "#lbRejoin") and gdb(p, f"rooms/{pin}/kicked/{ub}") is True)
        bea.goto(URL + "?pin=" + pin); bea.fill("#jPin", pin); bea.fill("#jName", "Bea2"); bea.click("#jGo"); bea.wait_for_timeout(900)
        ok("D21 … y no puede volver a entrar", "No puedes entrar" in bea.inner_text("#jMsg"))
        p.locator("#hTools [data-mdtool=gear]").click(); p.wait_for_timeout(300); p.locator("#mbox [data-md=end]").click(); p.wait_for_timeout(300); p.locator("#mbox .acc, #mOk").last.click(); p.wait_for_timeout(1500)
        ok("D22 ⚙ 🏁 Terminar ya", gdb(p, f"rooms/{pin}/game/st") == "end")
        ana.close(); bea.close()
        # ---------- E. Deberes ----------
        p.locator("#hBack").click(); p.wait_for_timeout(500); to_sets(p)
        p.locator("[data-shw]").first.click(); p.wait_for_timeout(700)
        p.evaluate("(()=>{const c=document.querySelector('#mbox [data-qg=g1]'); if(!c.checked){c.checked=true;c.dispatchEvent(new Event('change'))}})()"); p.click("#qhOk"); p.wait_for_timeout(2600)
        hw = gdb(p, "hw") or {}; hid = list(hw)[0] if hw else None; h = hw.get(hid) or {}
        ht = set(q["I"]["tipo"] for q in h.get("qs", []) if q["t"] == "vq")
        ok("E1 📝 Asignar desde el set: deberes con el motor común (tipos nuevos)", h.get("motor") == 1 and {"relaciona", "voz", "dictado", "hueco", "ordena"} <= ht, ht)
        ok("E2 puntos de cada pregunta en los deberes (👑 ×3); tiempo: los deberes rápidos, sin límite (como siempre)", any(q.get("pt") == 3 for q in h.get("qs", [])) and h.get("tmode") == "none" and not any(q.get("tm") for q in h.get("qs", [])), (h.get("tmode"), [q.get("tm") for q in h.get("qs", [])][:5]))
        ok("E3 copia del audio en los deberes (hwaud)", (gdb(p, f"hwaud/{hid}/au1") or "") == AUD)
        p.evaluate("(u) => sessionStorage.setItem('vdmDemoUser', JSON.stringify(u))", {"uid": "acc-mari", "name": "", "anon": True, "stu": True}); p.reload(); p.wait_for_timeout(1600)
        p.evaluate("(id) => HW.openPlay(id)", hid); p.wait_for_selector("#hwBox .vqbox, #hwBox .opt, #hwBox #gIn, #hwBox .qWord", timeout=8000)
        got = p.evaluate("async () => await VQ.ENV.audio('au1')")
        ok("E4 el alumno oye el audio de los deberes", got == AUD)
        SUP = ("pick", "mean", "ipick", "art", "tf", "qtf", "etes", "iwrite", "dict", "gap", "qwrite")
        done = {"voz": 0, "rel": 0, "vq": 0}; n_ans = 0
        for i in range(90):      # 14D·b2: hasta 90 (sale en cuanto ha visto Voz, Relaciona y 6 de la pieza común): con 40, a veces el orden al azar no traía Relaciona
            if p.locator("#gChest.on #hdGo").count(): p.click("#hdGo"); p.wait_for_timeout(400)
            q = p.evaluate("HW._test.play() && HW._test.play().q")
            if not q: break
            right = i % 3 != 2
            try:
                if q["t"] == "vq" or q["t"] in SUP: answer(p, q, right, "#hwBox")
                elif p.locator("#hwBox .opt").count(): p.locator("#hwBox .opt").first.click()
                elif p.locator("#hwBox .vow").count(): p.locator("#hwBox .vow").first.click(); p.wait_for_timeout(80); p.locator("#hwBox #gVal").click()
                elif p.locator("#hwBox .bin").count(): p.locator("#hwBox .bin").first.click()
                elif p.locator("#hwBox input.gap").count():
                    for x in p.locator("#hwBox input.gap").all(): x.fill("a")
                    p.locator("#hwBox #gVal").click()
                elif p.locator("#hwBox #gMicSkip").count(): p.locator("#hwBox #gMicSkip").click()
                if q["t"] == "vq":
                    done["vq"] += 1
                    if q["I"]["tipo"] == "voz": done["voz"] += 1
                    if q["I"]["tipo"] == "relaciona": done["rel"] += 1
                n_ans += 1
            except Exception as e: print("  (deberes)", q.get("t"), str(e)[:120])
            p.wait_for_timeout(750)
            if p.locator("#hwNext").count() and p.locator("#hwNext").is_visible(): p.click("#hwNext")
            p.wait_for_timeout(450)
            if done["voz"] and done["rel"] and done["vq"] >= 6 and n_ans >= 10: break
        A = ((gdb(p, f"hwans/{hid}") or {}).get(MARI) or {})
        AL = list(A.values())
        ok("E5 las respuestas se guardan POR VALOR, sin veredicto (también las de la pieza común)", AL and all("a" in a and "ok" not in a for a in AL) and done["vq"] >= 4, (done, AL[:2]))
        rel = [a for a in AL if '"p"' in (a.get("a") or "")]
        ok("E6 Relaciona guarda las parejas probadas", rel and json.loads(rel[0]["a"]).get("p"), (done, rel[:1]))
        X = p.evaluate("([id, sid]) => { const db = JSON.parse(localStorage.getItem('vdmDemoDB')); return { X: HW._test.recalc(db.hw[id], (db.hwans[id] || {})[sid] || {}), r: (db.hwres[id] || {})[sid] }; }", [hid, MARI])
        dif = p.evaluate("([r, X]) => HW._test.diffOf(r, X)", [X["r"], X["X"]])
        ok("E7 el profesor corrige con la clave y cuadra con lo que dice el móvil", X["X"]["n"] == len(AL) and not dif, (X, dif))
        nvoz = sum(1 for a in AL if '"manual":true' in (a.get("a") or "").replace(" ", ""))
        ok("E8 📱 solo la voz marcada a mano (Relaciona y los demás, con la clave)", X["X"]["dev"] == nvoz, (X["X"], nvoz))
        p.evaluate("(u) => sessionStorage.setItem('vdmDemoUser', u)", prof); p.reload(); p.wait_for_timeout(1600)
        T.nav(p, "hw", "Deberes"); p.wait_for_timeout(500); p.evaluate("(id) => HW.openDetail(id)", hid); p.wait_for_timeout(1000)
        p.locator("[data-hstu]").first.click(); p.wait_for_timeout(700)
        det = p.inner_text("#mbox")
        ok("E9 detalle del alumno: 🔑 cuadra con la clave", "🔑" in det, det[:300])
        p.locator("#mbox [data-close]").first.click(); p.wait_for_timeout(300)
        # ---------- F. Ventana de pregunta: otras válidas y «Contiene» ----------
        to_sets(p); p.locator("#bList .s14card .bname", has_text="Mixto").first.click(); p.wait_for_timeout(900)
        T.open_q(p, "estoy resfriado")
        if not p.locator("#swOtras").count(): p.locator("#seWin [data-w=reglas]").click(); p.wait_for_timeout(250)
        ok("F1 ⚙ Reglas: «Otras respuestas válidas» y «Comparar» en un Dictado", vis(p, "#swOtras") and vis(p, "#swCmp"))
        p.fill("#swOtras", "estoy constipado | estoy acatarrado"); p.select_option("#swCmp", "contiene"); p.wait_for_timeout(200)
        if not vis(p, "#seWin .sewprev"): p.locator("#seWin [data-w=prev]").click(); p.wait_for_timeout(400)
        p.fill("#swPrev [data-vqin2]", "hoy estoy acatarrado"); p.locator("#swPrev [data-vqok]").click(); p.wait_for_timeout(300)
        ok("F2 vista previa: «hoy estoy acatarrado» ✔ (otra válida + contiene)", vis(p, "#swPrev .vqverdict.ok"))
        T.save_q(p)
        dq = gdb(p, f"teachers/{u}/setq/s1/d1") or {}
        ok("F3 se guarda en la pregunta (otras, compara)", dq.get("otras") == ["estoy constipado", "estoy acatarrado"] and dq.get("compara") == "contiene", dq)
        T.open_q(p, "Me duele la cabeza")
        if not p.locator("#swCmp").count(): p.locator("#seWin [data-w=reglas]").click(); p.wait_for_timeout(250)
        ok("F4 Voz: «Contiene» por defecto (como siempre)", p.input_value("#swCmp") == "contiene")
        p.locator("#seWin [data-w=cancel]").click(); p.wait_for_timeout(300)
        b.close()

try: run()
except Exception: traceback.print_exc(); res.append(("excepción", False))
real = [e for e in errs if "favicon" not in e]
ok("sin errores de página", not real, real[:5])
n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
