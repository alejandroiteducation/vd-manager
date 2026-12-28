"""VD Manager · v0.39-b4.1 (feedback de Alejandro del 18/12, fase14.md §2.49) · ACEPTACIÓN en el modo demo.   python3 test-14f-b41-demo.py
   F1 🎲 Preguntas automáticas: cuatro casillas combinables (👆 Tocar · ⌨ Escribir · 🔊 Oral · á Tildes), sin «Mezcla».
   F2 Sin repetir: en contrarreloj, ningún ítem vuelve hasta que han salido todos; un fallado no vuelve antes de otros 10.
   F3 Cofres del troleo: robar a un compañero elegido es lo principal (37 %), menos «extra» y «doble» (7 %).
   F4 «👁 Jugar yo también»: el profe abre la vista del alumno en otra pestaña (sesión aparte, nombre «Profe») y la partida empieza con él solo.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, json, os, re, time, types, traceback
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
WORDS = [("perro", "koer"), ("gato", "kass"), ("vaca", "lehm"), ("caballo", "hobune"), ("cerdo", "siga"), ("oveja", "lammas"), ("pato", "part"),
         ("gallina", "kana"), ("ratón", "hiir"), ("conejo", "jänes"), ("pez", "kala"), ("pájaro", "lind")]
QS12 = {f"e{i}": {"tipo": "elegir", "texto": f"¿Cómo se dice «{es}»?", "correcta": [et], "incorrectas": [x[1] for x in WORDS if x[1] != et][:3], "pos": i} for i, (es, et) in enumerate(WORDS)}
AUTO = {"a1": {"tipo": "auto", "palabra": {"es": "perro", "art": "el", "et": "koer"}, "pos": 20}, "a2": {"tipo": "auto", "palabra": {"es": "gato", "art": "el", "et": "kass"}, "pos": 21},
        "a3": {"tipo": "auto", "palabra": {"es": "casa", "art": "la", "et": "maja", "syl": "ca-sa"}, "pos": 22}}
def ready(s): s.wait_for_selector("#qBox .vqbox, #qBox .opt", timeout=8000)
def on(p, sel): return "on" in (p.get_attribute(sel, "class") or "").split()
def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context()
        p, u = M.teacher(ctx)
        def seedx(d, auto=True):
            Tt = d["teachers"][u]; q = dict(QS12); q.update(AUTO if auto else {})
            Tt["sets"]["s1"].update({"titulo": "Animales", "n": len(q), "nx": len(q), "nw": 0, "nq": 0}); Tt["setq"]["s1"] = q
        write_db(p, seedx); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        # ---------- F1 ----------
        M.pick_game(p, "classic"); p.wait_for_timeout(300)
        p.click("#suAdv"); p.wait_for_timeout(200)
        kinds = lambda: p.evaluate("[...document.querySelectorAll('[data-ty].on')].map(b=>b.dataset.ty)")
        G6 = ["elegir", "escribir", "ordenar", "escuchar", "hablar"]; btn = lambda g: f"[data-am={g}]"           # b5: las casillas son los 6 grupos del catálogo
        ok("F1a casillas combinables (b5: los 6 grupos) y sin «Mezcla»", all(p.locator(btn(g)).count() == 1 for g in G6) and p.locator("[data-am=mix]").count() == 0)
        ok("F1b por defecto: Elegir, Escribir, Ordenar y Escuchar marcadas, con aria-pressed", all(on(p, btn(g)) for g in G6[:4]) and not any(on(p, btn(g)) for g in G6[4:]) and p.get_attribute(btn("elegir"), "aria-pressed") == "true")
        WR = ("etes", "iwrite", "gap", "qwrite")
        p.click(btn("escribir")); p.wait_for_timeout(200); k1 = kinds()
        ok("F1c quitar Escribir → sin las de escribir", k1 and not any(x in WR for x in k1) and on(p, btn("elegir")) and not on(p, btn("escribir")), k1)
        p.click(btn("hablar")); p.wait_for_timeout(200); k2 = kinds()
        ok("F1d Elegir + Hablar (sin Escribir ni Tildes)", "leer" in k2 and not any(x in WR for x in k2) and any(x in k2 for x in ("pick", "ipick", "mean")) and "tilde" not in k2 and on(p, btn("elegir")) and on(p, btn("hablar")), k2)
        p.click(btn("escribir")); p.click(btn("elegir")); p.wait_for_timeout(200); k3 = kinds()
        ok("F1e Escribir + Hablar (sin Elegir)", any(x in WR for x in k3) and "leer" in k3 and not any(x in k3 for x in ("pick", "ipick", "mean")) and not on(p, btn("elegir")) and on(p, btn("escribir")), k3)
        for g in ("escribir", "hablar", "ordenar"): p.click(btn(g)); p.wait_for_timeout(120)
        p.click(btn("escuchar")); p.wait_for_timeout(200)
        ok("F1f sin ninguna marcada: aviso y no se queda vacío", p.locator("#suErr").inner_text() != "" and len(kinds()) >= 1, p.locator("#suErr").inner_text())
        # ---------- F3 ----------
        ch = dict((k, w) for k, w in p.evaluate("GM._chest()"))
        ok("F3 cajas (b7: pasan a 🎁 Pick a Box, §2.49 F3): suman 100; robos 63 %; doble 10 %; vacía 5 %", sum(ch.values()) == 100 and ch["r10"] + ch["r25"] + ch["r50"] + ch["r75"] == 63 and ch["x2"] == 10 and ch["vacia"] == 5, ch)
        p.click("#hBack") if vis(p, "#hBack") else None; p.wait_for_timeout(300)
        write_db(p, lambda d: seedx(d, False)); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        # ---------- F4 + F2 ----------
        M.pick_game(p, "classic"); p.wait_for_timeout(300)
        p.click("[data-rit=time]"); p.wait_for_timeout(200); p.fill("#suMin", "5")
        for c in ("#suSpeed", "#suCombo", "#suTroll"):
            if p.locator(c).count() and p.locator(c).is_checked(): p.locator(c).uncheck()
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p); g = gdb(p, f"rooms/{pin}/game") or {}; qs = g.get("qs") or []
        ok("F4a sala: botón «👁 Jugar yo también»", vis(p, "[data-rqr=prev]") and "Jugar yo también" in p.inner_text("[data-rqr=prev]"))
        with ctx.expect_page(timeout=8000) as np: p.click("[data-rqr=prev]")
        s = np.value; s.set_viewport_size({"width": 390, "height": 800}); s.on("pageerror", lambda e: errs.append("S " + str(e))); s.wait_for_selector("#jPin"); s.wait_for_timeout(600)
        ok("F4b se abre otra pestaña con la entrada del alumno: PIN puesto, nombre «Profe» y aviso de vista previa", "prueba=1" in s.url and s.input_value("#jPin") == pin and s.input_value("#jName") == "Profe" and vis(s, "#jPrev") and vis(s, "#sJoin"), (s.url, s.input_value("#jPin"), s.input_value("#jName")))
        s.click("#jGo"); s.wait_for_timeout(700); s.locator("#avGrid > *").first.click(); s.click("#avGo"); s.wait_for_timeout(1200)
        pl = gdb(p, f"rooms/{pin}/players") or {}; su = s.evaluate("JSON.parse(sessionStorage.getItem('vdmDemoUser')||'null')") or {}
        ok("F4c entra como un alumno más (sesión propia, no la del profe) y el profe sigue en su panel", any(x.get("name") == "Profe" for x in pl.values()) and su.get("anon") and su.get("uid") != u and vis(p, "#hStart"), (list(pl.values()), su))
        ok("F4d con un solo jugador se puede empezar", p.locator("#hStart").is_enabled())
        p.click("#hStart"); s.wait_for_timeout(4500)
        seq = []; t0 = time.time()
        fk = None
        while len(s.evaluate("GM._ps().pk.hist")) < 26 and time.time() - t0 < 230:      # v0.46-b3: 1,5 s de respuesta tras cada acierto
            try:
                ready(s); k = s.evaluate("GM._ps().k"); ck = qs[k].get("ik") or qs[k].get("ck") or qs[k].get("qid"); seq.append(ck)
                fail = fk is None and len(s.evaluate("GM._ps().pk.hist")) >= 13            # se falla la 13.ª que sale (la 1.ª de la 2.ª ronda)
                if fail: fk = ck
                answer(s, qs[k], not fail); s.wait_for_timeout(500)
                if vis(s, "#qNext"): s.click("#qNext")
                for _ in range(40):                                                   # espera a la pregunta siguiente (nunca la misma seguida)
                    if s.evaluate("GM._ps().k") != k and not vis(s, "#qNext"): break
                    s.wait_for_timeout(150)
                s.wait_for_timeout(200)
            except Exception as e: print("   (contrarreloj)", str(e)[:140]); s.wait_for_timeout(500)
        hist = s.evaluate("GM._ps().pk.hist")                      # lo que ha salido de verdad en el móvil, en orden
        if os.environ.get("DBG"): print("LOG", s.evaluate("GM._ps().log.map(x=>[x.q.ik||x.q.ck,x.ok,x.q.t,x.q.I&&x.q.I.tipo,x.gt])"))
        # b6 (§2.50 G1): las reglas se comprueban con lo que ha pasado de verdad en el móvil (ítem = palabra; distancias según el nº de ítems S)
        LG = s.evaluate("GM._ps().log.map(x=>[x.q.ik||x.q.ck,x.ok])"); gp = s.evaluate("GM._ps().pk.gaps"); S = s.evaluate("GM._ps().pk.S")
        if os.environ.get("DBG"): print("LOG", LG, gp, S)
        okb, fb = [], []
        for i, (k, good) in enumerate(LG):
            j = max([x for x in range(i) if LG[x][0] == k], default=-1)
            if j >= 0: (okb if LG[j][1] else fb).append((k, i - j - 1))
        ok("F2a la primera ronda trae todos los ítems sin repetir ninguno (salvo un fallado que vuelve)", len(LG) >= S and len({k for k, _ in LG[:S]}) >= S - sum(1 for _, g in LG[:S] if not g), (S, LG[:S]))
        ok("F2b un ítem acertado no vuelve antes de otros ⌈2/3·S⌉ (b6)", len(LG) >= 24 and all(d >= gp["ok"] for _, d in okb), (gp, okb))
        ok("F2c un ítem fallado no vuelve antes de otros ⌈S/4⌉ (mín. 3) (b6)", fk is not None and all(d >= gp["bad"] for _, d in fb), (gp, fb))
        bad = [e for e in errs if "favicon" not in e]
        ok("G sin errores de página", not bad, bad[:5])
        b.close()
try: run()
except Exception: traceback.print_exc(); res.append(("excepción", False))
n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
