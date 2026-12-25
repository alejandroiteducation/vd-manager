"""v0.37.1 · AUD-023: fallo al guardar en el editor del set (modo demo).   python3 test-14c1-demo.py
   Con un fallo de escritura simulado (localStorage vdmDemoFail = {update: "teachers/"}, solo en el modo demo, como el de lectura de la 13.0):
   F1 la ventana de pregunta (con audio grabado) NO se cierra: campos intactos, botón activo, «No se ha guardado: inténtalo otra vez»,
      la base sin cambios (ni pregunta ni audio huérfano), la lista igual y ningún aviso de éxito.
   F2 reintento (sin fallo) → UNA sola pregunta (mismo id) y UN solo audio, el de la pregunta.
   F3–F9 duplicar, borrar, ↩ Deshacer, reordenar (Alt+↓ y arrastrar), importar, cambios en bloque, tiempo para todas y copiar a otro set
      con el fallo → la lista vuelve a como estaba, la base no cambia y no sale aviso de éxito. F10 editar una pregunta con el fallo.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, json, os, traceback, importlib.util
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("t14c", os.path.join(HERE, "test-14c-demo.py")); C = importlib.util.module_from_spec(_s); _s.loader.exec_module(C)
T = C.T; URL = T.URL; db = T.db; vis = T.vis
res = []; errs = []
SIM = "fallo simulado"
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra)[:500] if (extra and not cond) else ""))
def fail_on(p): p.evaluate("localStorage.setItem('vdmDemoFail', JSON.stringify({update: 'teachers/'}))")
def fail_off(p): p.evaluate("localStorage.removeItem('vdmDemoFail')")
def snap(p, u): return json.dumps(db(p, f"teachers/{u}"), sort_keys=True, ensure_ascii=False)
def toasts_reset(p): p.evaluate("window.__T = []")
def good_toasts(p): return p.evaluate("(window.__T || []).filter(x => !/\\bbad\\b/.test(x.c))")     # avisos de éxito (y el de ↩ Deshacer)
def rows(p): return [r.get_attribute("data-qid") for r in p.locator("#seList .serow").all()]
def order(p, u, sid): return [k for k, _ in C.qs_of(p, u, sid)]

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
        ctx = b.new_context(viewport={"width": 1366, "height": 900}, permissions=["clipboard-read", "clipboard-write", "microphone"])
        p = ctx.new_page(); p.set_default_timeout(10000)
        p.on("pageerror", lambda e: errs.append("D " + str(e)))
        p.on("console", lambda m: errs.append("D console " + m.text) if m.type == "error" and SIM not in m.text and "net::" not in m.text and "Failed to load" not in m.text and "ERR_" not in m.text else None)
        p.on("dialog", lambda d: d.accept())
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        u = T.inject(p); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1500)
        p.evaluate("""() => { window.__T = []; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && window.__T.push({ c: n.className, t: n.textContent })))).observe(document.getElementById('toasts'), { childList: true }); }""")
        C.to_sets(p)
        if vis(p, "#s14Ok"): p.click("#s14Ok"); p.wait_for_timeout(200)
        C.card(p, "Capitales").locator("[data-sedit]").click(); p.wait_for_selector("#pSetEd .serow"); p.wait_for_timeout(500)
        sid = p.evaluate("SE.cur()"); r0 = rows(p); n0 = len(r0)
        # ---------- F1: guardar pregunta nueva con audio grabado, con fallo ----------
        C.add(p, "elegir"); p.fill("#swTexto", "¿Capital de Italia?")
        for i, v in enumerate(["Roma", "Milán", "Nápoles", "Turín"]): p.fill(f"[data-opt='{i}']", v)
        p.locator("[data-w=aud][data-v=rec]").click(); p.wait_for_timeout(200); p.locator("[data-w=rec]").click(); p.wait_for_timeout(1500)
        if vis(p, "[data-w=recstop]"): p.locator("[data-w=recstop]").click()
        p.wait_for_timeout(900); has_rec = vis(p, "[data-w=recplay]")
        s0 = snap(p, u); toasts_reset(p); fail_on(p)
        p.locator("#seWin [data-w=save]").click(); p.wait_for_timeout(800)
        er = p.inner_text("#swErr") if vis(p, "#swErr") else ""
        fields = [p.input_value("#swTexto")] + [p.input_value(f"[data-opt='{i}']") for i in range(4)]
        btn_on = p.locator("#seWin [data-w=save]").is_enabled()
        ok("F1 fallo al guardar: la ventana sigue abierta con todo lo escrito (y el audio), botón activo y «No se ha guardado: inténtalo otra vez»",
           has_rec and vis(p, "#seWin.on") and fields == ["¿Capital de Italia?", "Roma", "Milán", "Nápoles", "Turín"] and btn_on and "No se ha guardado" in er and "otra vez" in er and vis(p, "[data-w=recplay]"), (has_rec, fields, btn_on, er))
        ok("F1b la base no cambia (ni pregunta ni audio huérfano), la lista sigue igual y no sale ningún aviso de éxito",
           snap(p, u) == s0 and not db(p, f"teachers/{u}/auddata") and rows(p) == r0 and not good_toasts(p), (rows(p), good_toasts(p)))
        # ---------- F2: reintento ----------
        fail_off(p); p.locator("#seWin [data-w=save]").click(); p.wait_for_timeout(900)
        L = C.qs_of(p, u, sid); news = [(k, q) for k, q in L if q.get("texto") == "¿Capital de Italia?"]; auds = db(p, f"teachers/{u}/auddata") or {}
        aid = ((news[0][1].get("media") or {}).get("aud") if news else None)
        ok("F2 reintento: se cierra y hay UNA sola pregunta (mismo id) con UN solo audio (el suyo, en auds y auddata)",
           not vis(p, "#seWin.on") and len(news) == 1 and len(L) == n0 + 1 and len(auds) == 1 and aid in auds and bool(db(p, f"teachers/{u}/auds/{aid}")) and len(rows(p)) == n0 + 1, (len(news), len(L), list(auds), aid))
        r1 = rows(p); n1 = len(r1)
        # ---------- F3: duplicar con fallo ----------
        s0 = snap(p, u); toasts_reset(p); fail_on(p)
        p.locator("#seList .serow").first.locator("[data-qdup]").click(); p.wait_for_timeout(700)
        ok("F3 ⧉ duplicar con fallo: la lista como estaba, la base igual, sin aviso de éxito", rows(p) == r1 and snap(p, u) == s0 and not good_toasts(p), (rows(p), good_toasts(p)))
        # ---------- F4: borrar con fallo ----------
        toasts_reset(p); p.locator("#seList .serow").nth(1).locator("[data-qdel]").click(); p.click("#mOk"); p.wait_for_timeout(700)
        ok("F4 🗑 borrar con fallo: la pregunta sigue en la lista y en la base, sin «↩ Deshacer» ni aviso de éxito", rows(p) == r1 and snap(p, u) == s0 and not good_toasts(p) and p.locator(".seundo").count() == 0, (rows(p), good_toasts(p)))
        # ---------- F5: ↩ Deshacer con fallo ----------
        fail_off(p); victim = r1[1]; p.locator("#seList .serow").nth(1).locator("[data-qdel]").click(); p.click("#mOk"); p.wait_for_timeout(700)
        gone = rows(p) == [x for x in r1 if x != victim]
        s0 = snap(p, u); toasts_reset(p); fail_on(p); p.locator(".seundo button").first.click(); p.wait_for_timeout(700)
        und_fail = rows(p) == [x for x in r1 if x != victim] and snap(p, u) == s0 and p.locator(".seundo").count() == 1
        fail_off(p); p.locator(".seundo button").first.click(); p.wait_for_timeout(700)
        ok("F5 ↩ Deshacer con fallo: la lista sigue sin la pregunta, la base igual y ↩ Deshacer se ofrece otra vez; al reintentar vuelve a su sitio",
           gone and und_fail and rows(p) == r1 and order(p, u, sid) == r1, (gone, und_fail, rows(p)))
        # ---------- F6: reordenar con fallo (Alt+↓ y arrastrar) ----------
        s0 = snap(p, u); fail_on(p)
        p.locator("#seList .serow").first.locator("[data-qopen]").focus(); p.keyboard.press("Alt+ArrowDown"); p.wait_for_timeout(700)
        alt_ok = rows(p) == r1 and snap(p, u) == s0
        h0 = p.locator("#seList .serow").nth(0).locator("[data-qdrag]").bounding_box(); h2 = p.locator("#seList .serow").nth(2).bounding_box()
        p.mouse.move(h0["x"] + 5, h0["y"] + 5); p.mouse.down(); p.mouse.move(h0["x"] + 5, h2["y"] + h2["height"] - 3, steps=8); p.mouse.up(); p.wait_for_timeout(800)
        ok("F6 reordenar con fallo (Alt+↓ y arrastrar ⋮⋮): la lista vuelve al orden guardado y la base no cambia", alt_ok and rows(p) == r1 and snap(p, u) == s0 and order(p, u, sid) == r1, (alt_ok, rows(p)))
        # ---------- F7: importar una lista con fallo ----------
        toasts_reset(p); p.locator("#seSide [data-se=imppaste]").click(); p.wait_for_selector("#seImpText"); p.select_option("#seImpTipo", "traduce")
        p.fill("#seImpText", "casa ; maja\nmesa ; laud"); p.wait_for_timeout(500); p.click("#seImpGo"); p.wait_for_timeout(800)
        ok("F7 importar con fallo: la lista y la base iguales, el panel sigue abierto con lo pegado y el botón activo, sin aviso de éxito",
           rows(p) == r1 and snap(p, u) == s0 and vis(p, "#seImpText") and "maja" in p.input_value("#seImpText") and p.locator("#seImpGo").is_enabled() and not good_toasts(p), (rows(p), good_toasts(p)))
        p.click("#seImpX"); p.wait_for_timeout(200)
        # ---------- F8: cambios en bloque y tiempo para todas con fallo ----------
        p.locator("#pSetEd [data-se=selmode]").first.click(); p.wait_for_timeout(250)
        for k in r1[:2]: p.locator(f"#seList [data-qid='{k}'] [data-qsel]").check()
        toasts_reset(p); p.locator("#seSelBar [data-se=bulk]").click(); p.wait_for_timeout(200); p.locator("#menu button", has_text="Puntos").click(); p.wait_for_selector("#bfV"); p.select_option("#bfV", "2"); p.click("#bfOk"); p.wait_for_timeout(700)
        b1 = snap(p, u) == s0 and "×2" not in p.inner_text("#seList") and not good_toasts(p)
        p.locator("#seSelBar [data-se=bulk]").click(); p.wait_for_timeout(200); p.locator("#menu button", has_text="Tipo de pregunta").first.click(); p.wait_for_selector("#btT"); p.select_option("#btT", "traduce"); p.click("#btOk"); p.wait_for_timeout(700)
        b2 = snap(p, u) == s0 and p.evaluate("(ids) => ids.every(id => SE._st().S.qs[id].tipo !== 'traduce')", r1[:2]) and not good_toasts(p)
        p.locator("#seSelBar [data-se=selmode]").click(); p.wait_for_timeout(200)
        p.locator("#seSide [data-se=timeall]").click(); p.wait_for_selector("#taT"); p.fill("#taT", "45"); p.click("#taOk"); p.wait_for_timeout(700)
        own_before = [k for k, q in C.qs_of(p, u, sid) if "tiempo" in q]
        b3 = snap(p, u) == s0 and p.locator("#seList .setime.own").count() == len(own_before) and "45 s" not in p.inner_text("#seList") and not good_toasts(p)
        ok("F8 cambios en bloque (puntos, tipo) y ⏱ tiempo para todas con fallo: nada cambia en la lista ni en la base, sin aviso de éxito", b1 and b2 and b3, (b1, b2, b3, good_toasts(p)))
        # ---------- F9: copiar a otro set con fallo ----------
        p.locator("#pSetEd [data-se=selmode]").first.click(); p.wait_for_timeout(250); p.locator(f"#seList [data-qid='{r1[0]}'] [data-qsel]").check()
        p.locator("#seSelBar [data-se=bulk]").click(); p.wait_for_timeout(200); p.locator("#menu button", has_text="Copiar a otro set").first.click(); p.wait_for_selector("#ctS"); p.click("#ctOk"); p.wait_for_timeout(800)
        ok("F9 copiar a otro set con fallo: la base no cambia y no sale «copiadas»", snap(p, u) == s0 and not good_toasts(p), good_toasts(p))
        p.locator("#seSelBar [data-se=selmode]").click(); p.wait_for_timeout(200)
        # ---------- F10: editar una pregunta con fallo ----------
        before = p.inner_text("#seList .serow:first-child .setxt")
        p.locator("#seList .serow").first.locator("[data-qopen]").click(); p.wait_for_selector("#seWin.on"); p.fill("#swTexto", "Texto cambiado"); p.locator("#seWin [data-w=save]").click(); p.wait_for_timeout(800)
        still = vis(p, "#seWin.on") and p.input_value("#swTexto") == "Texto cambiado" and "No se ha guardado" in p.inner_text("#swErr")
        p.locator("#seWin [data-w=cancel]").click(); p.wait_for_timeout(250); vis(p, "#modal.on") and p.click("#mOk"); p.wait_for_timeout(250)
        ok("F10 editar una pregunta con fallo: la ventana se queda con lo escrito; al salir sin guardar, la lista y la base siguen con lo de antes",
           still and p.inner_text("#seList .serow:first-child .setxt") == before and snap(p, u) == s0 and p.evaluate("(id) => SE._st().S.qs[id].texto", r1[0]) != "Texto cambiado", (still, before))
        fail_off(p)
        b.close()

if __name__ == "__main__":
    try: run()
    except Exception as e: traceback.print_exc(); ok("D sin errores inesperados", False, repr(e))
    ok("sin errores de página (salvo los fallos simulados)", not errs, errs[:5])
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); print("errores de página: " + ("ninguno" if not errs else str(len(errs))))
    sys.exit(0 if n == len(res) else 1)
