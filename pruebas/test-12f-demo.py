"""Fase 12F · Historia: gestión de alumnos. Nombre real (solo el profe), apodo libre con filtro (el alumno lo cambia; el profe lo borra o lo fija),
   bloquear (no entra y ve un aviso), cambiar de grupo desde la ficha, reiniciar el progreso de una historia y registro de actividad. Modo demo.
   python3 test-12f-demo.py [d|m|all]"""
import sys, json, os, time, traceback
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
ns = {"__file__": os.path.join(HERE, "test-12e-demo.py")}; exec(open(os.path.join(HERE, "test-12e-demo.py")).read().split("\ndef run(mobile):")[0], ns)
login, nav, db, dbset, uid, as_student, reopen, nodebtn, play_all, setup, teacher, stats, tab, NOW = [ns[k] for k in "login nav db dbset uid as_student reopen nodebtn play_all setup teacher stats tab NOW".split()]
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
def stu_tab(p):
    nav(p, "class", "Clase"); p.locator("[data-vsub='stu']:visible").first.click(); p.wait_for_timeout(500)
def smenu(p, sid, text):
    p.locator(f"[data-smore='{sid}']").click(); p.wait_for_timeout(200); p.locator("#menu.on button[data-i]", has_text=text).first.click(); p.wait_for_timeout(350)
def to_student(p):
    p.evaluate("() => { const us = JSON.parse(sessionStorage.getItem('vdmDemoUser')); us.stu = true; us.anon = true; sessionStorage.setItem('vdmDemoUser', JSON.stringify(us)); }"); p.reload(); p.wait_for_timeout(1800)
def back_teacher(p):
    as_student(p, False); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(400)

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
        login(p); u = setup(p)
        dbset(p, f"teachers/{u}/banned", {"b1": {"w": "tonto"}})
        for sid, nm, g in (("s1", "Mari", "g1"), ("s2", "Kati", "g1")): dbset(p, "students/" + sid, {"u": nm, "v": 1, "t": u, "grp": g, "av": "a1", "at": NOW() - 86400000 * 3, "last": NOW() - 3600000})
        dbset(p, f"stp/s2/{u}_st1", {"n": {"n3": {"s": 3, "best": 100, "tries": 1, "ms": 60000, "at": NOW(), "w": "w1", "sub": "voc", "k": "lesson"}}, "me": {"xp": 33, "ms": 60000, "at": NOW()}})
        dbset(p, "stp/s2/me", {"xp": 33, "coins": 15}); dbset(p, f"storyrk/{u}/st1/g1/s2", {"u": "Kati", "av": "", "xp": 33, "wk": "x", "wxp": 0, "at": 1})
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        # ---------- A. pestaña Alumnos ----------
        stu_tab(p)
        ok(tag + " A1 Alumnos: aviso de privacidad nuevo (nombre real solo para el profe)", "solo lo ves tú" in p.inner_text("#pStu"))
        ok(tag + " A2 lista de apodos prohibidos copiada para los alumnos (nban)", db(p, f"nban/{u}") == ["tonto"], db(p, f"nban/{u}"))
        smenu(p, "s2", "Nombre real"); p.fill("#rnN", "Katrin Tamm"); p.locator("#rnOk").click(); p.wait_for_timeout(500)
        ok(tag + " A3 nombre real guardado en la cuenta del profe (no en la ficha del alumno) y visible en la lista", (db(p, f"teachers/{u}/roster/s2") or {}).get("name") == "Katrin Tamm" and "name" not in (db(p, "students/s2") or {}) and "Katrin Tamm" in p.inner_text("#pStu"))
        smenu(p, "s2", "Fijar el apodo")
        ok(tag + " A4 fijar el apodo → nickLock y 🔒 en la lista", (db(p, "students/s2") or {}).get("nickLock") is True and "🔒" in p.inner_text("#pStu"))
        smenu(p, "s2", "Dejar cambiar"); ok(tag + " A5 dejar cambiar el apodo", not (db(p, "students/s2") or {}).get("nickLock"))
        # ---------- B. alumno: apodo ----------
        as_student(p, True)
        ok(tag + " B1 «Mi perfil»: botón 🏷 Apodo (con el usuario de momento)", p.locator("#meNick").count() == 1 and "Mari" in p.inner_text("#meNick"))
        p.locator("#meNick").click(); p.wait_for_timeout(500); p.fill("#nkN", "El Tonto"); p.locator("#nkOk").click(); p.wait_for_timeout(250)
        ok(tag + " B2 apodo con palabra prohibida del profe: no se guarda", "no está permitido" in p.inner_text("#nkErr") and not (db(p, "students/s1") or {}).get("nick"))
        p.fill("#nkN", "ab"); p.locator("#nkOk").click(); p.wait_for_timeout(200)
        ok(tag + " B3 apodo demasiado corto: aviso", "3 a 16" in p.inner_text("#nkErr"))
        p.fill("#nkN", "Lobo Gris"); p.locator("#nkOk").click(); p.wait_for_timeout(600)
        ok(tag + " B4 apodo válido guardado", (db(p, "students/s1") or {}).get("nick") == "Lobo Gris")
        p.reload(); p.wait_for_timeout(1500)
        ok(tag + " B5 «Mi perfil» enseña el apodo", "Lobo Gris" in p.inner_text("#meNick"))
        p.locator("[data-sst='st1']").click(); p.wait_for_timeout(900)
        ok(tag + " B6 en la Historia aparece el apodo", "Lobo Gris" in p.inner_text(".ssw .sstop"))
        p.locator(".ssw .stisle:not(.locked)").click(); p.wait_for_timeout(600); nodebtn(p, 0); play_all(p, True); p.wait_for_timeout(400)
        ok(tag + " B7 la clasificación guarda el apodo, no el usuario", (db(p, f"storyrk/{u}/st1/g1/s1") or {}).get("u") == "Lobo Gris")
        [(p.locator(".ssw #ssX").click(), p.wait_for_timeout(200)) for _ in range(4) if p.locator(".ssw #ssX").count()]; p.wait_for_timeout(200)
        # ---------- C. profe: borrar y fijar apodo, bloquear ----------
        back_teacher(p); stu_tab(p)
        ok(tag + " C1 el profe ve el apodo del alumno en la lista", "Lobo Gris" in p.inner_text("#pStu"))
        smenu(p, "s1", "Borrar el apodo"); smenu(p, "s1", "Fijar el apodo")
        ok(tag + " C2 apodo borrado y fijado", not (db(p, "students/s1") or {}).get("nick") and (db(p, "students/s1") or {}).get("nickLock") is True)
        smenu(p, "s1", "Bloquear"); p.locator("#mOk").click(); p.wait_for_timeout(500)
        ok(tag + " C3 bloquear (con confirmación) → blk y ⛔ en la lista", (db(p, "students/s1") or {}).get("blk") is True and "⛔" in p.inner_text("#pStu"))
        to_student(p)
        ok(tag + " C4 alumno bloqueado: solo ve el aviso y «Salir» (ni Historia ni deberes)", "bloqueado tu cuenta" in p.inner_text("#meBox") and p.locator("#meStList").count() == 0 and p.locator("#meOut").count() == 1)
        p.evaluate("() => { const d = JSON.parse(localStorage.getItem('vdmDemoDB')); delete d.students.s1.blk; localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }"); p.reload(); p.wait_for_timeout(1500)
        ok(tag + " C5 apodo fijado: el botón 🏷 está desactivado", p.locator("#meNick").is_disabled() and "🔒" in p.inner_text("#meNick"))
        # ---------- D. ficha del alumno en Estadísticas ----------
        back_teacher(p); nav(p, "story", "Historia"); p.locator("[data-open='st1']").first.click(); p.wait_for_timeout(400); stats(p)
        ok(tag + " D1 tabla: nombre real junto al apodo", "Katrin Tamm" in p.inner_text("tr[data-sstu='s2']"))
        p.locator("tr[data-sstu='s2']").click(); p.wait_for_timeout(400); pm = p.inner_text("#modal.on")
        ok(tag + " D2 ficha: nombre real, usuario, alta y último acceso, y botones de gestión", "Katrin Tamm" in pm and "🔑 Kati" in pm and "Alta" in pm and "Último acceso" in pm and p.locator("#modal.on [data-pa]").count() >= 5, pm[:300])
        p.locator("#modal.on [data-pa='blk']").click(); p.wait_for_timeout(300); p.locator("#mOk").click(); p.wait_for_timeout(700)
        ok(tag + " D3 bloquear desde la ficha: ⛔ en la ficha y en la tabla", (db(p, "students/s2") or {}).get("blk") is True and "⛔" in p.inner_text("#modal.on h2") and "⛔" in p.inner_text("tr[data-sstu='s2']"))
        p.locator("#modal.on [data-pa='blk']").click(); p.wait_for_timeout(700)
        ok(tag + " D4 desbloquear", not (db(p, "students/s2") or {}).get("blk"))
        p.locator("#modal.on [data-pa='reset']").click(); p.wait_for_timeout(300); p.locator("#mOk").click(); p.wait_for_timeout(800)
        ok(tag + " D5 reiniciar progreso: se borran el de la historia y su fila del ranking; XP y monedas del perfil se quedan", db(p, f"stp/s2/{u}_st1") is None and db(p, f"storyrk/{u}/st1/g1/s2") is None and (db(p, "stp/s2/me") or {}).get("coins") == 15)
        ok(tag + " D6 la tabla ya enseña 0 ⭐ para Kati", p.locator("tr[data-sstu='s2'] td").nth(3).inner_text() == "0")
        p.locator("#modal.on [data-pa='grp']").click(); p.wait_for_timeout(300); p.select_option("#gSel", "g2"); p.locator("#gOk").click(); p.wait_for_timeout(800)
        ok(tag + " D7 cambiar de grupo desde la ficha (7B no está en la historia → sale de la tabla)", (db(p, "students/s2") or {}).get("grp") == "g2" and p.locator("tr[data-sstu='s2']").count() == 0)
        p.select_option("#lang", "et") if p.locator("#lang:visible").count() else None; p.wait_for_timeout(400)
        ok(tag + " D8 en estonio: «Statistika»", "Statistika" in p.inner_text("#pStory"))
        b.close()

def safe(m):
    try: run(m)
    except Exception as e: traceback.print_exc(limit=2); res.append(("EXC " + str(e)[:160], False))
modes = sys.argv[1] if len(sys.argv) > 1 else "all"
if modes in ("d", "all"): safe(False)
if modes in ("m", "all"): safe(True)
print("\nErrores de página:", errs if errs else "ninguno")
print(f"\n{sum(1 for _, r in res if r)}/{len(res)} correctas")
sys.exit(0 if all(r for _, r in res) and not errs else 1)
