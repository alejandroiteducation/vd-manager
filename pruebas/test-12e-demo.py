"""Fase 12E · Historia: estadísticas del profesor (resumen, tabla, filtros, mapa de calor, más falladas, CSV, perfil del alumno),
   deberes de Historia que se marcan solos, informes de progreso (📤 alumno → 📥 profe, coincide/no coincide, ✔/✘, comentario, imagen).
   Modo demo. python3 test-12e-demo.py [d|m|all]"""
import sys, json, os, time, traceback
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
ns = {"__file__": os.path.join(HERE, "test-12d-demo.py")}; exec(open(os.path.join(HERE, "test-12d-demo.py")).read().split("\ndef run(mobile):")[0], ns)
login, nav, step, nxt, db, dbset, uid, as_student, reopen, nodebtn, play_all, setup, top = [ns[k] for k in "login nav step nxt db dbset uid as_student reopen nodebtn play_all setup top".split()]
W1 = ns["W1"]
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
NOW = lambda: int(time.time() * 1000)

def teacher(p, u):
    as_student(p, False); nav(p, "story", "Historia"); p.locator("[data-open='st1']").first.click(); p.wait_for_timeout(500)
def stats(p):
    p.locator("#syStats").click(); p.wait_for_timeout(1200)
def tab(p, k): p.locator(f"[data-stt='{k}']").click(); p.wait_for_timeout(400)

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 880}, has_touch=mobile, is_mobile=mobile, accept_downloads=True)
        p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "youtube" not in m.text.lower() and "ERR_" not in m.text and "lib yt" not in m.text else None)
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort()); p.route("**/*youtube*/**", lambda r: r.abort())
        p.add_init_script("window.speechSynthesis && (window.speechSynthesis.speak = u => {});")
        p.on("dialog", lambda d: d.accept())
        login(p); u = setup(p); K2 = f"stp/s2/{u}_st1"
        # alumnos del grupo: Mari (será el usuario de demo), Kati (con progreso y atascada), Juan (sin empezar); Pedro en otro grupo
        for sid, nm, g in (("s1", "Mari", "g1"), ("s2", "Kati", "g1"), ("s3", "Juan", "g1"), ("s4", "Pedro", "g2")): dbset(p, "students/" + sid, {"u": nm, "v": 1, "t": u, "grp": g, "av": "a1"})
        n1q = [n for n in W1["subs"]["voc"]["nodes"] if n["id"] == "n1"][0]["items"][1]
        qk = p.evaluate("(q) => VDLesson.keyOf(q)", n1q)
        dbset(p, K2, {"n": {"n3": {"s": 3, "best": 100, "last": 100, "tries": 1, "err": 0, "ms": 60000, "at": NOW(), "w": "w1", "sub": "voc", "k": "lesson"},
                            "n1": {"s": 0, "best": 40, "last": 40, "tries": 3, "err": 9, "ms": 120000, "at": NOW(), "w": "w1", "sub": "voc", "k": "lesson"}},
                      "ty": {"tf": {"ok": 4, "n": 4}, "imgword": {"ok": 1, "n": 5}}, "me": {"xp": 40, "ms": 180000, "at": NOW()}, "rv": {qk: {"b": 1, "due": NOW(), "w": "w1"}}})
        dbset(p, "stp/s2/me", {"xp": 40, "coins": 20, "badges": {"first": 1, "star3": 1}})
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600); nav(p, "story", "Historia"); p.locator("[data-open='st1']").first.click(); p.wait_for_timeout(500)
        # ---------- A. estadísticas ----------
        ok(tag + " A1 historia publicada: botón 📊 Estadísticas", p.locator("#syStats").count() == 1)
        stats(p)
        cards = p.inner_text(".sstcards")
        ok(tag + " A2 resumen: 1/3 activos (Pedro es de otro grupo), nota media 70 %, 3 con aviso", "1/3" in cards and "70 %" in cards and p.locator(".sstcards .warn b").inner_text() == "3", cards)
        ok(tag + " A3 tabla: 3 alumnos; Kati con ⚠ «3+ intentos sin aprobar: … Todos los tipos»", p.locator(".sstt tbody tr").count() == 3 and "3+ intentos" in p.inner_text("tr[data-sstu='s2']") and "Todos los tipos" in p.inner_text("tr[data-sstu='s2']"))
        ok(tag + " A4 Juan: «sin empezar»", "sin empezar" in p.inner_text("tr[data-sstu='s3']"))
        p.locator(".sstt th[data-sort='xp']").click(); p.wait_for_timeout(300)
        ok(tag + " A5 ordenar por XP: Kati primero (▼)", p.locator(".sstt tbody tr").first.get_attribute("data-sstu") == "s2" and "▼" in p.inner_text(".sstt th.on"))
        cells = p.locator("tr[data-sstu='s2'] td").all_inner_texts()
        ok(tag + " A6 Kati: 1/18 hechos (los 2 mundos con sus 5 finales), ⭐ 3, 9 errores", "1/18" in cells[4] and cells[3] == "3" and cells[7] == "9", cells)
        p.select_option("#sstW", "w1"); p.wait_for_timeout(200); p.select_option("#sstS", "gram"); p.wait_for_timeout(300)
        ok(tag + " A7 filtro Gramática: Kati 0/1 y sin el aviso de pasos (sí «sin empezar» para Juan)", "0/1" in p.inner_text("tr[data-sstu='s2']") and "3+ intentos" not in p.inner_text("tr[data-sstu='s2']"))
        p.select_option("#sstS", ""); p.select_option("#sstW", "w2"); p.wait_for_timeout(300)
        ok(tag + " A8 filtro mundo «El barrio»: 0/6", "0/6" in p.inner_text("tr[data-sstu='s2']"))
        p.select_option("#sstW", ""); p.wait_for_timeout(200)
        with p.expect_download() as dl: p.locator("#sstCsv").click()
        txt = open(dl.value.path(), encoding="utf-8-sig").read()
        ok(tag + " A9 CSV: cabecera y una fila por alumno (nombre real y grupo)", txt.splitlines()[0].startswith("Apodo;Nombre real;Grupo") and len(txt.strip().splitlines()) == 4 and "Kati;;7A" in txt, txt[:200])
        tab(p, "heat")
        ok(tag + " A10 mapa de calor: 3 filas; Kati ★★★ en «Corta» y ✘ en «Todos los tipos»", p.locator(".sstheat tbody tr").count() == 3 and p.locator(".sstheat td.h3").count() == 1 and p.locator(".sstheat td.hf").count() == 1)
        tab(p, "fail"); f = p.inner_text("#sstBody")
        ok(tag + " A11 más falladas: tipos (imagen ↔ palabra 20 % arriba), paso «Todos los tipos» y la pregunta pendiente con su texto", f.index("20 %") < f.index("100 %") and "Todos los tipos" in f and "1 alumnos" in f and p.locator("#sstBody ol").nth(1).locator("li .muted").count() == 1, f[:300])
        tab(p, "stu"); p.locator("tr[data-sstu='s2']").click(); p.wait_for_timeout(400)
        pm = p.inner_text("#modal.on")
        ok(tag + " A12 perfil del alumno: apodo, nivel, insignias, mundos con avance y tiempos, últimos pasos", "Kati" in pm and "Nivel 1" in pm and "🌱" in pm and "La casa" in pm and "Corta" in pm and "3 min" in pm, pm[:300])
        p.locator("#modal.on [data-close]").last.click(); p.wait_for_timeout(200)
        # ---------- B. deberes ----------
        tab(p, "hw"); p.locator("#sstHwNew").click(); p.wait_for_timeout(300)
        p.fill("#shT", "Vocabulario de la casa"); p.select_option("#shW", "w1"); p.select_option("#shS", "voc"); p.locator("#shOk").click(); p.wait_for_timeout(600)
        H = db(p, f"story/{u}/st1/hw") or {}
        ok(tag + " B1 deber guardado en la copia publicada (mundo, submundo, objetivo, grupo, plazo)", len(H) == 1 and list(H.values())[0]["sub"] == "voc" and list(H.values())[0]["goal"] == "all" and list(H.values())[0]["g"] == {"g1": True} and list(H.values())[0]["dueAt"] > NOW(), H)
        ok(tag + " B2 lista: 0/3 ✔", "0/3 ✔" in p.inner_text("#sstBody"))
        p.locator("#sstHwNew").click(); p.wait_for_timeout(300); p.fill("#shT", "Tres estrellas"); p.select_option("#shG", "stars"); p.fill("#shN", "3"); p.locator("#shOk").click(); p.wait_for_timeout(600)
        ok(tag + " B3 deber «3 ⭐» en todo el mundo: Kati ya lo cumple (1/3 ✔)", "1/3 ✔" in p.inner_text("#sstBody") and len(db(p, f"story/{u}/st1/hw") or {}) == 2)
        p.locator("details.ssthw").nth(0).locator("summary").click() if p.locator("details.ssthw").count() else None; p.wait_for_timeout(200)
        # ---------- C. alumno: deberes ----------
        as_student(p, True)
        ok(tag + " C1 «Mi perfil»: la historia avisa de 2 deberes", "2 deber" in p.inner_text("#meStList"))
        p.locator("[data-sst='st1']").click(); p.wait_for_timeout(1200)
        bn = p.inner_text(".ssw .sshw") if p.locator(".ssw .sshw").count() else ""
        ok(tag + " C2 mapa: los 2 deberes con su avance (⏳ 0/4 y ⏳ 0/3)", p.locator(".ssw .sshwi").count() == 2 and "0/4" in bn and "0/3" in bn, bn)
        p.locator(".ssw .stisle:not(.locked)").click(); p.wait_for_timeout(600); nodebtn(p, 0); play_all(p, True); p.wait_for_timeout(400)
        p.locator(".ssw #ssX").click(); p.wait_for_timeout(300); p.locator(".ssw #ssX").click(); p.wait_for_timeout(500)            # 18A: camino → etapas → mapa
        bn = p.inner_text(".ssw .sshw")
        ok(tag + " C3 tras una lección ★★★: el deber de estrellas se marca solo (✔ 3/3) y el otro sube a 1/4", "✔ 3/3" in bn and "1/4" in bn, bn)
        # ---------- D. informe ----------
        p.locator(".ssw #ssRepSend").click(); p.wait_for_timeout(300)
        ok(tag + " D1 enviar informe: resumen de lo que verá el profe", "⭐ 3" in p.inner_text("#modal.on"))
        p.fill("#srMsg", "Hecho el deber"); p.locator("#srOk").click(); p.wait_for_timeout(700)
        R = db(p, f"strep/{u}") or {}; r = list(R.values())[0] if R else {}
        ok(tag + " D2 informe guardado con la foto del progreso y el mensaje", len(R) == 1 and r.get("sid") == "s1" and r["snap"]["stars"] == 3 and r["snap"]["done"] == 1 and r.get("msg") == "Hecho el deber" and r["snap"]["worlds"][0]["p"] > 0, r)
        with p.expect_download() as dl: p.locator("#srImg").click()
        ok(tag + " D3 «Informe enviado» y ⬇ imagen PNG", dl.value.suggested_filename.endswith(".png") and os.path.getsize(dl.value.path()) > 2000)
        p.locator("#modal.on [data-close]").last.click(); p.wait_for_timeout(200); p.locator(".ssw #ssX").click(); p.wait_for_timeout(300)
        # ---------- E. profe: bandeja ----------
        teacher(p, u)
        ok(tag + " E1 aviso 📥 1 en el botón de estadísticas", "📥 1" in p.inner_text("#syStats"))
        stats(p); tab(p, "rep")
        ok(tag + " E2 bandeja: informe de Mari, nuevo, «coincide», con el mensaje", p.locator(".sstrep.new").count() == 1 and "Mari" in p.inner_text(".sstrep") and "coincide" in p.inner_text(".sstrep") and "no coincide" not in p.inner_text(".sstrep") and "Hecho el deber" in p.inner_text(".sstrep"))
        rid = list(R.keys())[0]
        p.locator(f"[data-rseen='{rid}'][data-v='1']").click(); p.wait_for_timeout(500)
        ok(tag + " E3 ✔ → visto y aprobado; sin aviso nuevo", (db(p, f"strep/{u}/{rid}") or {}).get("seen") is True and (db(p, f"strep/{u}/{rid}") or {}).get("ok") is True and p.locator(".sstrep.new").count() == 0)
        p.locator(f"[data-rnote='{rid}']").click(); p.wait_for_timeout(250); p.fill("#rnT", "¡Muy bien!"); p.locator("#rnOk").click(); p.wait_for_timeout(500)
        ok(tag + " E4 comentario guardado y visible", (db(p, f"strep/{u}/{rid}") or {}).get("note") == "¡Muy bien!" and "¡Muy bien!" in p.inner_text(".sstrep"))
        with p.expect_download() as dl: p.locator(f"[data-rimg='{rid}']").click()
        ok(tag + " E5 imagen del informe para el profe", dl.value.suggested_filename.startswith("informe-mari"))
        dbset(p, f"strep/{u}/{rid}/snap/stars", 30); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(500); nav(p, "story", "Historia"); p.locator("[data-open='st1']").first.click(); p.wait_for_timeout(500); stats(p); tab(p, "rep")
        ok(tag + " E6 informe con datos que no cuadran → «no coincide»", "no coincide" in p.inner_text(".sstrep"))
        tab(p, "hw")
        ok(tag + " E7 deberes: Mari ya cuenta en el de estrellas (2/3 ✔)", "2/3 ✔" in p.inner_text("#sstBody"))
        tab(p, "rep"); p.locator(f"[data-rdel='{rid}']").click(); p.wait_for_timeout(200); p.locator("#mOk").click(); p.wait_for_timeout(500)
        ok(tag + " E8 borrar informe", not db(p, f"strep/{u}/{rid}"))
        tab(p, "hw"); p.locator("[data-hwdel]").first.click(); p.wait_for_timeout(200); p.locator("#mOk").click(); p.wait_for_timeout(500)
        ok(tag + " E9 borrar deber", len(db(p, f"story/{u}/st1/hw") or {}) == 1)
        p.locator("#sstBack").click(); p.wait_for_timeout(300)
        ok(tag + " E10 ← vuelve a la historia", p.locator("#syStats").count() == 1)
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
