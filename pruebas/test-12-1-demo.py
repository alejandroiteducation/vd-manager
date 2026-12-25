"""Fase 12.1 · consolidación. Interruptor de monedas/cofres/tienda, retención (≥ 7 días) en el repaso y en Estadísticas,
   aviso «apodo nuevo» para el profe, entrar en una sala leyendo solo lo necesario (roomPeek) y DESPLIEGUE.md al día. Modo demo.
   python3 test-12-1-demo.py [d|m|all]"""
import sys, json, os, time, traceback, re
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
ns = {"__file__": os.path.join(HERE, "test-12f-demo.py")}; exec(open(os.path.join(HERE, "test-12f-demo.py")).read().split("\ndef run(mobile):")[0], ns)
login, nav, db, dbset, uid, as_student, nodebtn, play_all, setup, stats, tab, NOW, stu_tab, smenu, back_teacher, to_student = [ns[k] for k in "login nav db dbset uid as_student nodebtn play_all setup stats tab NOW stu_tab smenu back_teacher to_student".split()]
W1 = ns["ns"]["W1"]
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 880}, has_touch=mobile, is_mobile=mobile)
        p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "youtube" not in m.text.lower() and "ERR_" not in m.text and "lib yt" not in m.text else None)
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort()); p.route("**/*youtube*/**", lambda r: r.abort())
        p.add_init_script("window.speechSynthesis && (window.speechSynthesis.speak = u => {});")
        p.on("dialog", lambda d: d.accept())
        login(p); u = setup(p); K = f"stp/s1/{u}_st1"
        # ---------- A. interruptor de recompensas ----------
        p.locator("#syMore").click(); p.wait_for_timeout(200); p.locator("#menu.on button", has_text="⚙").first.click(); p.wait_for_timeout(400)
        ok(tag + " A1 ajustes: «Monedas, cofres y tienda» (encendido por defecto)", p.locator("#ssRew").is_checked())
        p.locator("#ssRew").uncheck(); p.locator("#ssOk").click(); p.wait_for_timeout(500)
        ok(tag + " A2 guardado rew: false", (db(p, f"teachers/{u}/story/s/st1/cfg") or {}).get("rew") is False, db(p, f"teachers/{u}/story/s/st1/cfg"))
        p.click("#syPub"); p.wait_for_timeout(1500)
        keys = p.evaluate("(its) => its.map(q => VDLesson.keyOf(q))", W1["subs"]["voc"]["nodes"][0]["items"])
        as_student(p, True)
        dbset(p, K + "/rv", {k: {"b": 2, "due": NOW() - 1000, "w": "w1", "at": NOW() - 8 * 864e5} for k in keys})
        p.locator("[data-sst='st1']").click(); p.wait_for_timeout(900)
        ok(tag + " A3 sin recompensas: la barra no enseña 🪙", "🪙" not in p.inner_text(".ssw .sstop"))
        p.locator(".ssw #ssAv").click(); p.wait_for_timeout(300)
        ok(tag + " A4 avatar: la tienda no se abre (aviso)", p.locator("#ssShop").count() == 0)
        p.locator(".ssw .stisle:not(.locked)").click(); p.wait_for_timeout(600)
        nodebtn(p, 0); play_all(p, True); p.wait_for_timeout(500)
        me = db(p, "stp/s1/me") or {}
        ok(tag + " A5 lección ★★★: XP sí, monedas no", me.get("xp", 0) > 0 and not me.get("coins"), me)
        nodebtn(p, 1)
        for _ in range(12):
            nb = p.locator(".slwrap:not(.ssw) #slNx")
            if nb.count() and nb.is_enabled(): nb.click(); p.wait_for_timeout(60)
            else: break
        p.locator(".slwrap:not(.ssw) #slNext").click(); p.wait_for_timeout(500)
        nodebtn(p, 2); p.wait_for_timeout(400)
        ok(tag + " A6 cofre sin recompensas: no hay elección; el paso queda hecho", p.locator("#modal.on .sschest").count() == 0 and ((db(p, K + "/n") or {}).get(W1["subs"]["voc"]["nodes"][2]["id"]) or {}).get("s") == 3 and not db(p, "album/s1"))
        # ---------- B. retención ----------
        rv = db(p, K + "/rv") or {}
        ok(tag + " B1 las preguntas vistas hace 8 días cuentan como «vueltas a salir» y acertadas", all((rv.get(k) or {}).get("rn") == 1 and (rv.get(k) or {}).get("rk") == 1 for k in keys) and len(keys) > 0, {k: rv.get(k) for k in keys[:2]})
        ok(tag + " B2 y guardan cuándo se vieron por última vez", all(abs((rv.get(k) or {}).get("at", 0) - NOW()) < 120000 for k in keys))
        [(p.locator(".ssw #ssX").click(), p.wait_for_timeout(200)) for _ in range(4) if p.locator(".ssw #ssX").count()]; p.wait_for_timeout(200)
        # ---------- C. apodo nuevo (aviso para el profe) ----------
        p.locator("#meNick").click(); p.wait_for_timeout(400); p.fill("#nkN", "Lobo Gris"); p.locator("#nkOk").click(); p.wait_for_timeout(600)
        p.locator("#meNick").click(); p.wait_for_timeout(400); p.fill("#nkN", "La Coño"); p.locator("#nkOk").click(); p.wait_for_timeout(250)
        ok(tag + " C1 «coño» (con ñ) no se admite; «Conor» sí", "no está permitido" in p.inner_text("#nkErr"))
        p.fill("#nkN", "Conor"); p.locator("#nkOk").click(); p.wait_for_timeout(600)
        ok(tag + " C2 apodo «Conor» guardado", (db(p, "students/s1") or {}).get("nick") == "Conor")
        back_teacher(p); stu_tab(p)
        ok(tag + " C3 Alumnos: «🆕 1 apodo nuevo sin revisar» y 🆕 en la fila", p.locator("#stuNickNew").count() == 1 and "🆕" in p.inner_text("#pStu"))
        smenu(p, "s1", "Apodo revisado")
        ok(tag + " C4 «Apodo revisado» quita el aviso (guardado en la cuenta del profe)", db(p, f"teachers/{u}/nickok/s1") == "Conor" and p.locator("#stuNickNew").count() == 0)
        # ---------- D. retención en Estadísticas ----------
        nav(p, "story", "Historia"); p.locator("[data-open='st1']").first.click(); p.wait_for_timeout(400); stats(p)
        ok(tag + " D1 resumen: tarjeta 🧠 retención 100 %", "100 %" in p.inner_text(".sstcards") and "retención" in p.inner_text(".sstcards"))
        cells = p.locator("tr[data-sstu='s1'] td").all_inner_texts()
        ok(tag + " D2 tabla: columna 🧠 con aciertos/vueltas", cells[6].startswith("100 %") and f"{len(keys)}/{len(keys)}" in cells[6], cells)
        p.locator("tr[data-sstu='s1']").click(); p.wait_for_timeout(300)
        ok(tag + " D3 ficha: «retención» con la explicación", "retención" in p.inner_text("#modal.on") and "≥ 7 días" in p.inner_text("#modal.on"))
        p.locator("#modal.on [data-close]").last.click(); p.wait_for_timeout(200)
        # ---------- E. sala: entrar leyendo solo lo necesario ----------
        dbset(p, "rooms/246810", {"owner": u, "createdAt": NOW(), "locked": False, "group": {"id": "g1", "name": "7A"}, "players": {"zz": {"name": "Ana", "av": "a01"}}, "ans": {"zz": {"0": 1}}, "game": {"st": "q"}})
        peek = p.evaluate("async () => await VDMroomPeek('246810', 'me1')")
        ok(tag + " E1 roomPeek: trae dueño, grupo y apodos, pero no las respuestas ni la partida", peek and peek.get("owner") == u and "players" in peek and "ans" not in peek and "game" not in peek, peek)
        ok(tag + " E2 roomPeek de un PIN que no existe: nada", p.evaluate("async () => await VDMroomPeek('999999', 'me1')") is None)
        b.close()

def docs():
    d = open(os.path.join(HERE, "..", "vdmanager", "DESPLIEGUE.md"), encoding="utf-8").read(); ix = open(os.path.join(HERE, "..", "vdmanager", "index.html"), encoding="utf-8").read()
    v = re.search(r'APP_VERSION = "([^"]+)"', ix).group(1)
    ok("Z1 DESPLIEGUE.md habla de la versión del código (" + v + ")", f"v{v}" in d.splitlines()[0] and f"«v{v}»" in d)

def safe(m):
    try: run(m)
    except Exception as e: traceback.print_exc(limit=2); res.append(("EXC " + str(e)[:160], False))
modes = sys.argv[1] if len(sys.argv) > 1 else "all"
if modes in ("d", "all"): safe(False)
if modes in ("m", "all"): safe(True)
docs()
print("\nErrores de página:", errs if errs else "ninguno")
print(f"\n{sum(1 for _, r in res if r)}/{len(res)} correctas")
sys.exit(0 if all(r for _, r in res) and not errs else 1)
