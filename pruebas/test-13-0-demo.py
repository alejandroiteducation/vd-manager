"""Fase 13.0 · consolidación de la auditoría v0.32 (modo demo). python3 test-13-0-demo.py [d|m|all]
   A. Borrado completo del alumno: «qué se borra», una sola escritura, 0 rastros en toda la base; la cuenta se limpia sola al volver a entrar.
   B. Deberes: la respuesta se guarda sin veredicto; % y tiempo con la clave; ⚠ si no cuadra; nota a mano («ajustada por el profesor»); CSV.
   14.0: AUD-012 (si falla una lectura previa, no se borra nada) y AUD-013 (texto honesto de la cuenta de acceso; el error de borrarla se dice).
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, json, os, time, traceback
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
URL = os.environ.get("VDM_URL", "http://localhost:8765/index.html")
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
DB = "JSON.parse(localStorage.getItem('vdmDemoDB')||'{}')"
def db(p, path): return p.evaluate(f"(path) => {{ let o = {DB}; for (const k of path.split('/')) {{ if (o == null) return null; o = o[k]; }} return o ?? null; }}", path)
def dbset(p, path, val):
    p.evaluate(f"""([path, val]) => {{ const d = {DB}; const ks = path.split('/'); let o = d; ks.slice(0, -1).forEach(k => {{ o = o[k] = o[k] || {{}}; }}); if (val === null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = val; localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }}""", [path, val])
def uid(p): return p.evaluate("JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid")
def nav(p, k, label):
    if k in ("vlib", "cl", "banks", "vid") and not p.locator(f"[data-nav={k}]:visible").count() and p.locator("[data-nav=mat]:visible").count(): p.locator("[data-nav=mat]:visible").first.click(); p.wait_for_timeout(300)      # v0.44-b1 (R4): en el móvil están dentro de «Material»
    if p.locator(f"[data-nav={k}]:visible").count(): p.locator(f"[data-nav={k}]:visible").first.click()
    else: p.locator("[data-nav=more]:visible").first.click(); p.wait_for_timeout(250); p.locator("#menu button[data-i]", has_text=label).first.click()
    p.wait_for_timeout(450)
def vis(p, sel):
    try: return p.locator(sel).first.is_visible()
    except Exception: return False
NOW = lambda: int(time.time() * 1000); D = 86400000
MARI, KATI = "mari00001", "kati00001"
QS = [{"t": "qpick", "q": "¿Capital de España?", "o": ["Lisboa", "Madrid", "Roma", "París"], "a": 1, "lbl": "Capital"},
      {"t": "qpick", "q": "¿2 + 2?", "o": ["4", "3", "5", "6"], "a": 0, "lbl": "Suma"},
      {"t": "qwrite", "q": "«koer» en español", "a": "perro", "lbl": "koer"}]
def seed(p):
    u = uid(p); n = NOW()
    d = p.evaluate(DB)
    T = d.setdefault("teachers", {}).setdefault(u, {})
    T["groups"] = {"g1": {"name": "7A", "createdAt": 1}}
    T["roster"] = {MARI: {"name": "María Pérez"}, KATI: {"name": "Katrin Tamm"}}; T["nickok"] = {MARI: "Mariposa"}
    T["hwg"] = {"h1": {MARI: {"n": "4", "at": n}}}; T["tasks"] = {"C1": {"name": "Enlace", "at": n}}
    T["story"] = {"s": {"st1": {"name": "Historia 7", "groups": {"g1": True}, "createdAt": 1, "updatedAt": 1}}}
    d["students"] = {MARI: {"t": u, "u": "Mari", "v": 1, "grp": "g1", "av": "a01", "at": n - 3 * D, "last": n, "nick": "Mariposa", "au": {"acc-mari": True}},
                     KATI: {"t": u, "u": "Kati", "v": 1, "grp": "g1", "av": "a02", "at": n - 3 * D, "last": n}}
    d["usernames"] = {"mari": {"sid": MARI, "v": 1}, "kati": {"sid": KATI, "v": 1}}
    d["uidmap"] = {"acc-mari": {"sid": MARI, "t": u, "v": 1, "inv": "OLD111"}, "acc-kati": {"sid": KATI, "t": u, "v": 1, "inv": "OLD222"}}
    d["invites"] = {"REC333": {"t": u, "sid": MARI, "u": "Mari", "v": 2, "exp": n + D, "at": n}}
    d["hw"] = {"h1": {"owner": u, "title": "Deberes 13", "game": "classic", "goal": 3, "groups": {"g1": "7A"}, "openAt": n - D, "dueAt": n + D, "qs": QS, "banks": ["Prueba"], "at": n}}
    d["hwl"] = {u: {"g1": {"h1": {"title": "Deberes 13", "game": "classic", "goal": 3, "openAt": n - D, "dueAt": n + D, "at": n}}}}
    d["hwres"] = {"h1": {MARI: {"cor": 2, "wr": 1, "pts": 30, "ms": 6000, "n": 3, "ses": 1, "first": n, "last": n},
                         KATI: {"cor": 3, "wr": 0, "pts": 45, "ms": 4000, "n": 3, "ses": 1, "first": n, "last": n, "done": True, "doneAt": n}}}   # Kati: el móvil miente
    d["hwans"] = {"h1": {MARI: {"a0": {"k": 0, "a": "1", "g": "Madrid", "ms": 2000}, "a1": {"k": 1, "a": "0", "g": "4", "ms": 2000}, "a2": {"k": 2, "a": "\"pero\"", "g": "pero", "ms": 2000}},
                         KATI: {"b0": {"k": 0, "a": "1", "g": "Madrid", "ms": 1500}, "b1": {"k": 1, "a": "2", "g": "5", "ms": 1500}, "b2": {"k": 2, "a": "\"gato\"", "g": "gato", "ms": 1000}}}}
    d["album"] = {MARI: {"b1": {"m": {"name": "Prueba", "n": 3}, "c": {"w1": {"r": 1, "n": 1}, "w2": {"r": 2, "n": 1}}}}}
    d["stp"] = {MARI: {f"{u}_st1": {"me": {"xp": 5}}, "me": {"xp": 5, "coins": 3}}, KATI: {"me": {"xp": 1}}}
    d["storyrk"] = {u: {"st1": {"g1": {MARI: {"u": "Mariposa", "xp": 5}, KATI: {"u": "Kati", "xp": 1}}}}}
    d["strep"] = {u: {"r1": {"sid": MARI, "u": "Mari", "st": "st1", "at": n, "snap": {"xp": 5}}, "r2": {"sid": KATI, "u": "Kati", "st": "st1", "at": n, "snap": {"xp": 1}}}}
    d["pub"] = {"fc": {"C1": {"owner": u, "named": True}}, "res": {"C1": {"acc-mari": {"n": "Mari", "s": 5}, "anon-pepe": {"n": "Pepe", "s": 3}}}}
    p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d)
    p.evaluate("""() => { const A = {}; A['mari00001.1@alumnos.vd-manager.app'] = {pw:'secreto1', uid:'acc-mari'}; A['kati00001.1@alumnos.vd-manager.app'] = {pw:'secreto2', uid:'acc-kati'}; localStorage.setItem('vdmDemoAuth', JSON.stringify(A)); }""")
    return u
def as_user(p, u):
    p.evaluate("(u) => sessionStorage.setItem('vdmDemoUser', JSON.stringify(u))", u); p.reload(); p.wait_for_timeout(1600)

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 880}, has_touch=mobile, is_mobile=mobile, accept_downloads=True)
        p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "ERR_" not in m.text else None)
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on")
        U = seed(p); teacher = {"uid": U, "name": "Profesor (demo)", "anon": False, "teacher": True}
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(700)
        # ---------- B. deberes (antes de borrar) ----------
        p.evaluate("HW.openDetail('h1')"); p.wait_for_timeout(1200)
        txt = p.inner_text("#pHw")
        ok(tag + " B1 tabla: columnas % aciertos, Tiempo, Nota (sin «✔ / ✘»)", "% aciertos" in txt and "Nota" in txt and "✔ / ✘" not in txt, txt[:300])
        row = lambda sid: p.locator(f"[data-hstu='{sid}']").inner_text()
        ok(tag + " B2 Mari: 67 % con la clave (2 de 3) y sin ⚠", "67 %" in row(MARI) and "⚠" not in row(MARI), row(MARI))
        ok(tag + " B3 Kati: el móvil dice 3/3 pero con la clave 1/3 → 33 % y ⚠", "33 %" in row(KATI) and "⚠" in row(KATI), row(KATI))
        ok(tag + " B4 aviso «1 no cuadran» arriba", "1 no cuadran" in txt)
        ok(tag + " B5 nota a mano de Mari visible (4 ✏)", "4 ✏" in row(MARI))
        p.locator(f"[data-hwarn='{KATI}']").click(); p.wait_for_timeout(600)
        mt = p.inner_text("#mbox")
        ok(tag + " B6 detalle de Kati: diferencias explicadas", "Aciertos: el móvil dice 3; con la clave, 1" in mt and "Fallos: el móvil dice 0; con la clave, 2" in mt, mt[:400])
        ok(tag + " B7 detalle: lo que puso y la correcta", "Puso: gato" in mt.replace("\n", " ") or "Puso:" in mt and "perro" in mt)
        p.locator("[data-a=grade]").click(); p.wait_for_timeout(500)
        p.fill("#hgIn", "5−"); p.press("#hgIn", "Enter"); p.wait_for_timeout(700)
        ok(tag + " B8 nota a mano guardada en la cuenta del profe", (db(p, f"teachers/{U}/hwg/h1/{KATI}") or {}).get("n") == "5−", db(p, f"teachers/{U}/hwg/h1"))
        ok(tag + " B9 se ve «5− ✏» en la tabla", "5− ✏" in row(KATI), row(KATI))
        p.locator("#hdCSV").click(); p.wait_for_timeout(400)
        csv = p.evaluate("window.__vdmLastCSV || ''")
        ok(tag + " B10 CSV con % aciertos, Nota, ajustada y ⚠", "% aciertos" in csv and "5−" in csv and "⚠" in csv and ";33;" in csv, csv[:300])
        # el alumno juega: se guarda la respuesta, no el veredicto
        as_user(p, {"uid": "acc-kati", "name": "", "anon": True, "stu": True})
        p.evaluate("HW.openPlay('h1')"); p.wait_for_selector("#hwBox .opt, #hwBox #gIn", timeout=8000); p.wait_for_timeout(300)
        if p.locator("#hwBox .opt").count(): p.locator("#hwBox .opt").first.click()
        else: p.fill("#gIn", "perro"); p.press("#gIn", "Enter")
        p.wait_for_timeout(900)
        A = db(p, f"hwans/h1/{KATI}") or {}
        new = [x for k, x in A.items() if k not in ("b0", "b1", "b2")]
        ok(tag + " B11 respuesta nueva: con «a» (lo que contestó) y SIN «ok»", len(new) == 1 and "a" in new[0] and "ok" not in new[0], new)
        as_user(p, teacher); p.wait_for_selector("#sDash.on")
        # ---------- A. borrado completo ----------
        nav(p, "class", "Clase"); p.locator("[data-vsub='stu']:visible").first.click(); p.wait_for_timeout(600)
        # 14.0 · AUD-012: si una lectura previa falla, NO se borra nada (antes seguía como si no hubiera nada que borrar)
        p.evaluate("localStorage.setItem('vdmDemoFail', JSON.stringify({get: 'hwres/h1/'}))"); before0 = json.dumps(p.evaluate(DB), sort_keys=True)
        p.locator(f"[data-smore='{MARI}']").click(); p.wait_for_timeout(250); p.locator("#menu.on button[data-i]", has_text="Borrar").last.click(); p.wait_for_timeout(1200)
        mt0 = p.inner_text("#mbox")
        ok(tag + " AUD-012a lectura fallida: «No se ha borrado nada… inténtalo otra vez» y sin botón de borrar", "No se ha borrado nada" in mt0 and not vis(p, "#delGo"), mt0[:200])
        ok(tag + " AUD-012b la base no ha cambiado", json.dumps(p.evaluate(DB), sort_keys=True) == before0)
        p.locator("#mbox [data-close]").last.click(); p.wait_for_timeout(300); p.evaluate("localStorage.removeItem('vdmDemoFail')")
        p.locator(f"[data-smore='{MARI}']").click(); p.wait_for_timeout(250); p.locator("#menu.on button[data-i]", has_text="Borrar").last.click(); p.wait_for_timeout(1200)
        mt = p.inner_text("#mbox")
        ok(tag + " AUD-013a texto honesto: la app no puede borrar la cuenta de acceso; queda pendiente", "no la puede borrar" in mt and "pendiente" in mt, mt[:500])
        ok(tag + " A1 «qué se borra» con recuentos", all(s in mt for s in ["usuario «Mari»", "nombre real", "respuestas de deberes (1)", "Notas puestas a mano (1)", "Historia (2)", "Informes de progreso (1)", "cromos (2)", "sin usar (1)", "enlaces de ejercicios (1)", "cuenta de acceso"]), mt[:600])
        ok(tag + " A2 ofrece Bloquear y avisa de que no se puede deshacer", vis(p, "#mbox [data-a=blk]") and "No se puede deshacer" in mt)
        before = p.evaluate(DB)
        p.locator("#delGo").click(); p.wait_for_timeout(900)
        ok(tag + " AUD-013b aviso: «datos borrados · cuenta de acceso pendiente»", "cuenta de acceso pendiente" in p.inner_text("#toasts"), p.inner_text("#toasts"))
        p.wait_for_timeout(300)
        after = p.evaluate(DB); s_after = json.dumps(after, ensure_ascii=False)
        leftovers = [w for w in [MARI, "acc-mari", "María Pérez", "Mariposa", "\"Mari\"", "REC333"] if w in s_after]
        ok(tag + " A3 0 rastros de Mari en TODA la base (sid, cuenta, nombre real, apodo, usuario, código)", not leftovers, leftovers)
        ok(tag + " A4 Kati intacta (ficha, deberes, informe, ranking)", after["students"].get(KATI) and after["hwres"]["h1"].get(KATI) and after["strep"][U].get("r2") and after["storyrk"][U]["st1"]["g1"].get(KATI))
        ok(tag + " A5 resultados de enlaces de otros intactos", (after.get("pub", {}).get("res", {}).get("C1", {}) or {}).get("anon-pepe") is not None)
        ok(tag + " A6 la lista ya no muestra a Mari", "Mari" not in p.inner_text("#pStu").replace("Mariposa", ""), p.inner_text("#pStu")[:200])
        # la cuenta de Mari vuelve a entrar → se limpia sola
        as_user(p, {"uid": "acc-mari", "name": "", "anon": True, "stu": True}); p.wait_for_timeout(1200)
        auth = p.evaluate("JSON.parse(localStorage.getItem('vdmDemoAuth')||'{}')")
        ok(tag + " A7 la cuenta de acceso borrada se elimina al entrar y se avisa", not any(a["uid"] == "acc-mari" for a in auth.values()) and "ya no existe" in p.inner_text("#homeErr"), (auth, p.inner_text("#homeErr")))
        # Kati: cuenta antigua sin «au» → al borrarla, su uidmap queda y se limpia sola al entrar
        as_user(p, teacher); p.wait_for_selector("#sDash.on")
        nav(p, "class", "Clase"); p.locator("[data-vsub='stu']:visible").first.click(); p.wait_for_timeout(600)
        p.locator(f"[data-smore='{KATI}']").click(); p.wait_for_timeout(250); p.locator("#menu.on button[data-i]", has_text="Borrar").last.click(); p.wait_for_timeout(1200)
        p.locator("#delGo").click(); p.wait_for_timeout(1200)
        ok(tag + " A8 Kati borrada: solo queda su enlace técnico (uidmap, sin nombre)", db(p, "students/" + KATI) is None and db(p, "uidmap/acc-kati") is not None and db(p, f"teachers/{U}/hwg/h1/{KATI}") is None)
        p.evaluate("localStorage.setItem('vdmDemoFail', JSON.stringify({accDelete: true}))")        # 14.0 · AUD-013: la cuenta de acceso no se puede borrar
        as_user(p, {"uid": "acc-kati", "name": "", "anon": True, "stu": True}); p.wait_for_timeout(1200)
        s_after = json.dumps(p.evaluate(DB), ensure_ascii=False)
        ok(tag + " A9 al entrar, la cuenta limpia su uidmap → 0 rastros de Kati", KATI not in s_after and "acc-kati" not in s_after and "Katrin" not in s_after, [w for w in [KATI, "acc-kati", "Katrin"] if w in s_after])
        ok(tag + " AUD-013c si borrar la cuenta de acceso falla, se dice (y se reintentará)", "no se ha podido borrar" in p.inner_text("#homeErr"), p.inner_text("#homeErr"))
        p.evaluate("localStorage.removeItem('vdmDemoFail')")
        p.screenshot(path=f"/tmp/t130_{tag}.png")
        b.close()

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    try:
        if mode in ("d", "all"): run(False)
        if mode in ("m", "all"): run(True)
    except Exception: traceback.print_exc(); res.append(("excepción", False))
    print("\nErrores de página:", "; ".join(errs[:8]) if errs else "ninguno")
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) and not errs else 1)
