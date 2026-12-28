"""14F-1 · 🧲 Actividades de clase (modo demo).   python3 test-14f1-demo.py
   A. Pestaña y lista: menú 🃏 Flashcards · 🧲 Actividades de clase · 🎮 Sets · borrador (no se escribe nada hasta el título) · la lista de Sets no
      enseña actividades · carpetas compartidas con Sets · ⧉ copiar · ☆ Favoritos · 🗑 papelera y recuperar.
   B. Editor de una página: importar de Flashcards con «Pareja en 🖼» · pegar varias líneas en una casilla · lista pegada (Clasifica) · mínimo para
      jugar · ⇄ Memory · 🎙 audio grabado (micrófono de prueba) · 🖼 imagen de la biblioteca.
   C. Jugar a pantalla completa (1920 × 1080 y 1280 × 800). ACEPTACIÓN (fase14.md §4, fila 14F, parte del 14F-1):
      «Partes del cuerpo» (20 parejas imagen–palabra) desde Flashcards en < 2 min, jugada a 1920 px con ocultar correctas · Relaciona de 40 parejas
      con 🔀 · «Pillide» Clasifica tarjeta a tarjeta con 3 grupos · Ordena con 20 · Memory con voz estonia en un lado · «✔ al final» · S/M/L.
   D. Turnos («¿quién sale?» con los apodos de un grupo, sin repetir) y equipos (+1 / −1, el turno rota, podio).
   E. 👤 Individual en un móvil (390 px): copia en pub/fc (kind "cl"), se juega y no se escribe nada · ↻ Actualizar · 🗑 Retirar.
   F. P1: ⋯ de un set y de Flashcards → «🧲 Crear actividad de clase» (copia) · ⋯ de una actividad → «🎮 Crear set» · fila «🧲» en ▶ Jugar de un set
      y en ▶ 🧩 de Flashcards (en memoria, sin guardar nada).
   G. «Atrás» cierra la pantalla de jugar · textos en estonio · axe sin fallos graves · sin errores de página.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/."""
import sys, os, re, json, time, importlib.util
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("t140", os.path.join(HERE, "test-14-0-demo.py")); T = importlib.util.module_from_spec(_s); _s.loader.exec_module(T)
URL = T.URL; db = T.db; vis = T.vis
AXE = os.path.join(HERE, "node_modules", "axe-core", "axe.min.js")
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra)[:500] if (extra and not cond) else ""))
def axe(p, sel):
    if not os.path.exists(AXE): return ["(sin axe-core)"]
    if not p.evaluate("!!window.axe"): p.add_script_tag(path=AXE)
    return p.evaluate("(s) => axe.run(document.querySelector(s) || document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] }).then(r => r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', ')))", sel)

BODY = [("la cabeza", "pea"), ("el brazo", "käsi"), ("la pierna", "jalg"), ("el pie", "labajalg"), ("la mano", "käelaba"), ("la garganta", "kurk"), ("el ojo", "silm"),
        ("la boca", "suu"), ("la nariz", "nina"), ("la espalda", "selg"), ("la oreja", "kõrv"), ("el dedo", "sõrm"), ("la rodilla", "põlv"), ("el codo", "küünarnukk"),
        ("el hombro", "õlg"), ("el cuello", "kael"), ("la barriga", "kõht"), ("el pelo", "juuksed"), ("el diente", "hammas"), ("la lengua", "keel")]
def bare(w): return w.split(" ", 1)[1]
def extra():
    d = T.old_data(); s = d["vlib"]["s"]; c = d["vlib"]["c"]; img = lambda n: {"name": n, "key": n, "w": 1, "h": 1, "size": 10, "createdAt": 1}
    for es, et in BODY: d["images"]["im_" + bare(es)] = img(bare(es)); d["imgdata"]["im_" + bare(es)] = T.PNG
    s["vb"] = dict(s["v1"], name="Partes del cuerpo", n=20, order=1)
    c["vb"] = {f"c{i}": {"v": {"es": bare(es), "et": et}, "a": {"es": es.split(" ")[0]}, "img": "im_" + bare(es), "pos": i} for i, (es, et) in enumerate(BODY)}
    s["vc"] = dict(s["v1"], name="Colores", n=4, order=2)
    c["vc"] = {f"c{i}": {"v": {"es": es, "et": et}, "pos": i} for i, (es, et) in enumerate([("rojo", "punane"), ("azul", "sinine"), ("verde", "roheline"), ("blanco", "valge")])}
    return {"vlib": d["vlib"], "images": d["images"], "imgdata": d["imgdata"]}
def students(p, u):
    d = p.evaluate(T.DB); d["students"] = {f"s{i}": {"t": u, "u": n.lower(), "nick": n, "grp": "g1", "av": "a01", "at": 1, "v": 1} for i, n in enumerate(["Ana", "Bea", "Cris"])}
    p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d)
def add_cl(p, u, id, tipo, titulo, x, n=0):
    d = p.evaluate(T.DB); t = d["teachers"][u]
    t.setdefault("sets", {})[id] = {"motor": "cl", "creacion": "clase", "tipo": tipo, "titulo": titulo, "n": n, "createdAt": 1, "updatedAt": 1, "carpeta": ""}
    t.setdefault("setx", {})[id] = x
    p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d)
def cls(p, u): return {k: v for k, v in (db(p, f"teachers/{u}/sets") or {}).items() if v.get("motor") == "cl"}
def go_cl(p): T.nav(p, "cl", "Actividades de clase"); p.wait_for_timeout(400)
def menu_item(p, text): p.locator("#menu [role=menuitem], #menu button[data-i]", has_text=text).first.click(); p.wait_for_timeout(400)
def clcard(p, name): return p.locator("#clList .s14card", has=p.locator(".bname", has_text=re.compile("^" + re.escape(name) + "$"))).first

# ---------- tablero: puntos visibles y arrastres como con el dedo ----------
VP = """(el) => { const r = el.getBoundingClientRect(); for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { const x = r.left + r.width * j / 6, y = r.top + r.height * i / 6;
  const h = document.elementFromPoint(x, y); if (h && h.closest('.tb-c') === el && !h.closest('[data-sp]')) return { x, y, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; } return null; }"""
def tile(p, txt): return p.locator("#clpBoard .tb-c:not(.gone):not([hidden])", has=p.locator(".tb-tx", has_text=re.compile("^" + re.escape(txt) + "$"))).first
def tile_img(p, img): return p.locator(f"#clpBoard .tb-c:not(.gone) img[data-tbimg='{img}']").first.locator("xpath=ancestor::div[contains(@class,'tb-c')]")
def grab(p, loc):
    pt = loc.evaluate(VP)
    if not pt: loc.evaluate("e => { e.style.zIndex = 99999; }"); pt = loc.evaluate(VP)      # tapada del todo: como el profe, que la toca donde se ve (la tocada pasa encima)
    return pt
def drag_onto(p, a, b):
    pa = grab(p, a); bb = b.bounding_box()
    if not pa or not bb: return False
    tx, ty = bb["x"] + bb["width"] / 2 + (pa["x"] - pa["cx"]), bb["y"] + bb["height"] / 2 + (pa["y"] - pa["cy"])
    p.mouse.move(pa["x"], pa["y"]); p.mouse.down(); p.mouse.move(pa["x"] + 12, pa["y"] + 12, steps=2); p.mouse.move(tx, ty, steps=6); p.mouse.up(); p.wait_for_timeout(120); return True
def drag_to(p, a, x, y):
    pa = grab(p, a);
    if not pa: return False
    p.mouse.move(pa["x"], pa["y"]); p.mouse.down(); p.mouse.move(pa["x"] + 12, pa["y"] + 12, steps=2); p.mouse.move(x, y, steps=6); p.mouse.up(); p.wait_for_timeout(120); return True
def as_text(p, row, i, v):            # casilla i de la fila como «Texto» (la fila nueva hereda el tipo de la de arriba)
    c = row.locator("[data-cas]").nth(i)
    if not c.locator(".clmi").count() or c.locator("[data-casplay]").count():
        if c.locator("[data-casx]").count(): c.locator("[data-casx]").click(); p.wait_for_timeout(150); c = row.locator("[data-cas]").nth(i)
        c.locator("[data-casm=t]").click(); p.wait_for_timeout(150); c = row.locator("[data-cas]").nth(i)
    c.locator("[data-castx]").fill(v)
def cnt(p): return p.inner_text("#clpCnt")
def fin(p): return vis(p, "#clpOver .clfin")
def close_play(p): p.evaluate("CL.cerrar()"); p.wait_for_function("!document.fullscreenElement"); p.wait_for_timeout(200)

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
        ctx = b.new_context(viewport={"width": 1920, "height": 1080}, permissions=["microphone"])
        p = ctx.new_page(); p.set_default_timeout(10000)
        p.on("pageerror", lambda e: errs.append(str(e) + " " + str(getattr(e, "stack", ""))[:300]))
        p.on("console", lambda m: errs.append("console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "ERR_" not in m.text else None)
        p.on("dialog", lambda d: d.accept())
        p.route("**/example.com/**", lambda r: r.abort()); p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.add_init_script("window.__fs = 0; Element.prototype.requestFullscreen = function () { window.__fs++; return Promise.resolve(); };")
        p.add_init_script("window.__spk = []; try { const o = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = u => { window.__spk.push({ t: u.text, l: u.lang }); }; } catch (e) {}")
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        u = T.inject(p, extra()); students(p, u); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1500)
        if vis(p, "#s14Ok"): p.click("#s14Ok"); p.wait_for_timeout(200)

        # ---------- A. pestaña, lista, datos ----------
        side = p.inner_text("#side")
        ok("A1 menú: 🃏 Flashcards · 🧲 Actividades de clase · 🎮 Sets (en ese orden)", side.find("Flashcards") < side.find("Actividades de clase") < side.find("Sets"), side[:200])
        go_cl(p)
        ok("A2 pestaña vacía con su ayuda y «➕ Nueva actividad»", "Todavía no hay actividades" in p.inner_text("#pCl") and vis(p, "#clNew"))
        p.click("#clNew"); p.wait_for_selector("[data-clt]"); ts = p.eval_on_selector_all("[data-clt]", "bs => bs.map(b => b.dataset.clt)")
        ok("A3 «Nueva actividad»: los 4 tipos del 14F-1 (y, desde la 14F-2, 📍 y 🖼 detrás)", ts[:4] == ["relaciona", "clasifica", "ordena", "memory"] and ts[4:] == ["marcas", "puzle", "tabla"], ts)
        p.locator("[data-clt=relaciona]").click(); p.wait_for_selector("#clEdT"); p.wait_for_timeout(900)
        ok("A4 borrador: al abrir el editor no se escribe nada", not cls(p, u) and "Borrador" in p.inner_text("#clEdSt"))
        v_ed = axe(p, "#pCl")
        p.fill("#clEdT", "Partes del cuerpo"); p.wait_for_timeout(1300)
        C = cls(p, u); cid = next(iter(C), None)
        ok("A5 al escribir el título se guarda: sets/{id} con motor «cl», creacion «clase», tipo, y setx/{id}", cid and C[cid]["tipo"] == "relaciona" and C[cid]["creacion"] == "clase" and db(p, f"teachers/{u}/setx/{cid}") is not None and "guardado" in p.inner_text("#clEdSt"), C)
        # ---------- B. editor ----------
        t0 = time.time()
        p.click("#clImpF"); p.wait_for_selector("#clPkS"); p.select_option("#clPkS", "vb"); p.click("#clPkOk"); p.wait_for_selector("#clLq")
        lp0 = (p.input_value("#clLp"), p.input_value("#clLq")); p.click("#clLOk"); p.wait_for_timeout(1200)
        x = db(p, f"teachers/{u}/setx/{cid}") or {}; P = x.get("pares") or []
        P2 = [q for q in (P if isinstance(P, list) else list(P.values())) if q and (q.get("a", {}).get("t") or q.get("a", {}).get("img"))]
        ok("B1 importar de Flashcards: por defecto palabra en español y pareja 🖼 (el set tiene imágenes); una tarjeta palabra + una tarjeta imagen; 20 parejas", lp0 == ("es", "img") and len(P2) == 20 and all(q["b"].get("m") == "img" and q["b"].get("img") and q["a"].get("m") == "t" and q["a"].get("t") and not q["a"].get("img") for q in P2) and "Lista para jugar: 20" in p.inner_text("#clMiss"), (lp0, len(P2), P2[:2]))
        p.click("#clPlay"); p.wait_for_selector("#clpBoard .tb-c"); p.wait_for_timeout(700); dt = time.time() - t0
        ok("B2 ACEPTACIÓN: «Partes del cuerpo» (20 parejas imagen–palabra) desde Flashcards hasta la pizarra en < 2 min", dt < 120 and p.locator("#clpBoard .tb-c").count() == 40, round(dt, 1))
        # C1 · jugada a 1920 px con ocultar correctas (corrección al momento)
        font = p.evaluate("parseFloat(getComputedStyle(document.querySelector('#clpBoard')).getPropertyValue('--tbf'))")
        inside = p.evaluate("() => { const B = document.querySelector('#clpBoard').getBoundingClientRect(); return [...document.querySelectorAll('#clpBoard .tb-c')].every(e => { const r = e.getBoundingClientRect(); return r.left >= B.left - 1 && r.right <= B.right + 1 && r.top >= B.top - 1 && r.bottom <= B.bottom + 1; }); }")
        ok("C0 ▶ Jugar pide pantalla completa", p.evaluate("window.__fs") >= 1)
        ok("C1 a 1920 × 1080: 40 tarjetas dentro, letra ≥ 16 px (legible a 3–4 m), con chinchetas por lado, sin ✔ (corrección al momento)", inside and font >= 16 and p.locator("#clpBoard .tb-pin.a").count() == 20 and not vis(p, "#clpCheck"), (inside, font))
        v_play = axe(p, ".clhud")
        imgs = {bare(es): "im_" + bare(es) for es, et in BODY}
        drag_onto(p, tile(p, "la cabeza"), tile_img(p, imgs["brazo"])); p.wait_for_timeout(300)
        bad = p.locator("#clpBoard .tb-c.bad").count(); p.wait_for_timeout(1200); bad2 = p.locator("#clpBoard .tb-c.bad").count(); tp = p.locator("#clpBoard .tb-tape:not([disabled])").count()
        ok("C2 pareja equivocada (al momento): las dos en rojo, cuenta un fallo y siguen unidas", bad == 2 and bad2 == 2 and tp == 1 and "✘ 1" in cnt(p), (bad, bad2, tp, cnt(p)))
        p.locator("#clpBoard .tb-tape:not([disabled])").first.click(); p.wait_for_timeout(300)
        ok("C2b la cinta las separa a mano (y dejan de estar en rojo)", not p.locator("#clpBoard .tb-c.bad").count() and "✘ 1" in cnt(p), cnt(p))
        for es, et in BODY: drag_onto(p, tile(p, es), tile_img(p, imgs[bare(es)])); p.wait_for_timeout(250)
        p.wait_for_timeout(1300)
        ok("C3 al unir cada pareja bien, se va (ocultar correctas): 20/20 y la retroalimentación final", fin(p) and "20/20" in p.inner_text("#clpOver") and p.locator("#clpBoard .tb-c.gone").count() == 40, (cnt(p), fin(p)))
        ok("C4 final: recuento, tiempo y fallos por pareja («la cabeza ↔ …»)", "✘ 1" in p.inner_text("#clpOver") and "la cabeza" in p.inner_text("#clpOver .clfails"), p.inner_text("#clpOver")[:200])
        p.click("#clfRe"); p.wait_for_timeout(600)
        ok("C5 ↺ Otra vez: vuelve a empezar (0/20, tarjetas repartidas)", "0/20" in cnt(p) and p.locator("#clpBoard .tb-c:not(.gone)").count() == 40)
        close_play(p)
        # B · más editor
        p.click("#clBack"); p.wait_for_timeout(400); p.click("#clNew"); p.locator("[data-clt=relaciona]").click(); p.wait_for_selector("#clEdT")
        p.fill("#clEdT", "Colores"); p.locator('[data-cas="pares.0.a"] [data-casm=t]').click(); p.wait_for_timeout(200); p.locator('[data-cas="pares.0.a"] [data-castx]').focus()
        p.evaluate("""() => { const i = document.querySelector('[data-cas="pares.0.a"] [data-castx]'); const dt = new DataTransfer(); dt.setData('text/plain', 'rojo\\tpunane\\nazul\\tsinine\\nverde\\troheline\\namarillo\\tkollane'); i.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }""")
        p.wait_for_timeout(1200); cid2 = [k for k, v in cls(p, u).items() if v["titulo"] == "Colores"]
        x2 = db(p, f"teachers/{u}/setx/{cid2[0]}") if cid2 else {}
        P = x2.get("pares") or []; P = P if isinstance(P, list) else list(P.values())
        ok("B3 pegar 4 líneas (dos columnas de Excel) en una casilla = 4 parejas", [q["a"]["t"] for q in P[:4]] == ["rojo", "azul", "verde", "amarillo"] and P[3]["b"]["t"] == "kollane", P[:4])
        p.locator('[data-cas="pares.0.a"] [data-casx]').click(); p.wait_for_timeout(200)
        mb = p.eval_on_selector_all('[data-cas="pares.0.a"] [data-casm]', "bs => bs.map(b => b.dataset.casm)")
        ok("B3b ✕ vuelve a elegir el tipo: Texto · Imagen · Texto para leer · Audio · Vídeo", mb == ["t", "img", "tts", "aud", "vid"], mb)
        p.locator('[data-cas="pares.0.a"] [data-casm=img]').click(); p.wait_for_selector("#kQ"); p.fill("#kQ", "perro"); p.wait_for_timeout(300); p.locator("#kAll [data-id=im_perro]").click(); p.wait_for_timeout(1200)
        x2 = db(p, f"teachers/{u}/setx/{cid2[0]}"); P = x2["pares"]; P = P if isinstance(P, list) else list(P.values())
        ok("B4 🖼 Imagen: de la biblioteca; la tarjeta es solo imagen", P[0]["a"].get("img") == "im_perro" and P[0]["a"].get("m") == "img" and p.locator('[data-cas="pares.0.a"] .clim img').count() == 1, P[0])
        p.locator('[data-cas="pares.1.b"] [data-casx]').click(); p.wait_for_timeout(200); p.locator('[data-cas="pares.1.b"] [data-casm=aud]').click(); p.wait_for_timeout(200)
        p.locator('[data-cas="pares.1.b"] [data-casrec]').click(); p.wait_for_selector("#clRecOk"); p.wait_for_timeout(1500); p.click("#clRecOk"); p.wait_for_timeout(1500)
        x2 = db(p, f"teachers/{u}/setx/{cid2[0]}"); P = x2["pares"]; P = P if isinstance(P, list) else list(P.values()); aid = P[1]["b"].get("aud")
        ok("B5 🎙 audio grabado en la tarjeta (micrófono de prueba): auds/ y auddata/ del profesor", aid and db(p, f"teachers/{u}/auds/{aid}") and db(p, f"teachers/{u}/auddata/{aid}"), P[1])
        p.locator('[data-cas="pares.2.a"] [data-cashint]').click(); p.wait_for_timeout(200); p.locator('[data-cas="pares.2.a"] [data-caspista]').fill("es el color del césped"); p.wait_for_timeout(1200)
        x2 = db(p, f"teachers/{u}/setx/{cid2[0]}"); P = x2["pares"]; P = P if isinstance(P, list) else list(P.values())
        ok("B5b 💡 Sugerencia en la tarjeta", P[2]["a"].get("pista") == "es el color del césped" and P[1]["b"].get("m") == "aud", P[1:3])
        p.locator('[data-cas="pares.3.a"] [data-casx]').click(); p.wait_for_timeout(200); p.locator('[data-cas="pares.3.a"] [data-casm=vid]').click(); p.wait_for_selector("#clVU")
        p.fill("#clVU", "no es un vídeo"); p.click("#clVOk"); p.wait_for_timeout(200); badv = vis(p, "#clVE")
        p.fill("#clVU", "https://example.com/clip.mp4"); p.click("#clVOk"); p.wait_for_selector("#clVI"); p.fill("#clVI", "0:05"); p.fill("#clVF", "0:12"); p.click("#clVCOk"); p.wait_for_timeout(1200)
        x2 = db(p, f"teachers/{u}/setx/{cid2[0]}"); P = x2["pares"]; P = P if isinstance(P, list) else list(P.values())
        ok("B5c 🎬 Vídeo: «Elegir vídeo» rechaza lo que no es vídeo; «Corte» guarda desde 0:05 hasta 0:12; queda en «usados recientemente»", badv and P[3]["a"].get("m") == "vid" and P[3]["a"].get("vid") == {"u": "https://example.com/clip.mp4", "ini": 5, "fin": 12} and "0:05 – 0:12" in p.inner_text('[data-cas="pares.3.a"]') and "clip.mp4" in p.evaluate("localStorage.getItem('vdmClVids')"), P[3])
        for i in range(3):
            p.locator("#clRows [data-del]").last.click(); p.wait_for_timeout(150)
            if p.locator("#modal.on #mOk").count(): p.click("#mOk"); p.wait_for_timeout(150)      # v0.42-b1.2: con algo escrito, pregunta
        p.wait_for_timeout(300)
        ok("B6 mínimo para jugar: con 1 pareja ▶ no se puede y dice qué falta", p.locator("#clPlay[disabled]").count() == 1 and "mínimo 3" in p.inner_text("#clMiss"), p.inner_text("#clMiss"))
        for w, e in [("blanco", "valge"), ("negro", "must")]: p.click("#clAdd"); p.wait_for_timeout(150); rows = p.locator("#clRows [data-row]"); r = rows.nth(rows.count() - 1); as_text(p, r, 0, w); as_text(p, r, 1, e)
        p.wait_for_timeout(300); p.click("#clSwap"); p.wait_for_timeout(1200)
        h2 = db(p, f"teachers/{u}/sets/{cid2[0]}")
        ok("B7 ⇄ Memory con los mismos datos (3 parejas)", h2["tipo"] == "memory" and h2["n"] == 3 and "Memory" in p.inner_text(".cltp"), h2)
        p.select_option("#clLB", "et"); p.click("#clVozB"); p.wait_for_timeout(900)
        # C · Memory con voz estonia en un lado
        p.click("#clPlay"); p.wait_for_selector("#clpBoard .tb-c"); p.wait_for_timeout(500); p.evaluate("window.__spk = []")
        tl = p.locator("#clpBoard .tb-c"); K = ["", "punane", "blanco", "valge", "negro", "must"]          # fichas f0…f5 en el orden de las parejas
        tx = [K[int(v[1:])] for v in p.eval_on_selector_all("#clpBoard .tb-c", "es => es.map(e => e.dataset.f)")]
        snd = p.locator("#clpBoard .tb-c .tb-snd").count(); tl.nth(tx.index("valge")).click(); p.wait_for_timeout(300); spk = p.evaluate("window.__spk")
        ok("C6 Memory con el lado B «texto para leer»: la ficha muestra solo 🔊 y se lee con voz estonia (et-EE)", snd == 3 and any(s["l"] == "et-EE" and s["t"] == "valge" for s in spk), (snd, spk))
        tl.nth(tx.index("negro")).click(); p.wait_for_timeout(300)
        bad = p.locator("#clpBoard .tb-c.bad").count(); tl.nth(tx.index("blanco")).click(); p.wait_for_timeout(250)
        down_after = p.locator("#clpBoard .tb-c.bad").count()
        ok("C7 Memory: la pareja fallada sigue visible hasta el siguiente toque, que la tapa y gira la tocada", bad == 2 and down_after == 0 and "✘ 1" in cnt(p), (bad, down_after, cnt(p)))
        tl.nth(tx.index("valge")).click(); p.wait_for_timeout(400)
        for a, e in [("negro", "must")]: tl.nth(tx.index(a)).click(); p.wait_for_timeout(150); tl.nth(tx.index(e)).click(); p.wait_for_timeout(400)
        tl.nth(tx.index("")).click(); p.wait_for_timeout(150); tl.nth(tx.index("punane")).click(); p.wait_for_timeout(1300)
        ok("C8 Memory completo: «Intentos» y final", fin(p) and "3/3" in p.inner_text("#clpOver"), (cnt(p), tx))
        close_play(p); p.click("#clBack"); p.wait_for_timeout(300)
        # C9 · Relaciona de 40 parejas con 🔀
        add_cl(p, u, "r40", "relaciona", "Cuarenta", {"pares": [{"a": {"t": f"palabra {i}"}, "b": {"t": f"sõna {i}"}} for i in range(40)]}, 40)
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        p.evaluate("CL.play('r40')"); p.wait_for_selector("#clpBoard .tb-c"); p.wait_for_timeout(600)
        pos0 = p.eval_on_selector_all("#clpBoard .tb-c", "es => es.map(e => e.style.left + e.style.top)"); p.click("#clpMix"); p.wait_for_timeout(500)
        pos1 = p.eval_on_selector_all("#clpBoard .tb-c", "es => es.map(e => e.style.left + e.style.top)")
        font = p.evaluate("parseFloat(getComputedStyle(document.querySelector('#clpBoard')).getPropertyValue('--tbf'))")
        for i in range(5): drag_onto(p, tile(p, f"palabra {i}"), tile(p, f"sõna {i}")); p.wait_for_timeout(200)
        p.wait_for_timeout(900); before = p.eval_on_selector_all("#clpBoard .tb-c:not(.gone)", "es => es.length"); p.click("#clpMix"); p.wait_for_timeout(500)
        ok("C9 Relaciona de 40 parejas: 80 tarjetas, letra ≥ 16 px, 🔀 reparte de nuevo solo lo que queda (las acertadas no vuelven)", len(pos0) == 80 and pos0 != pos1 and font >= 16 and before == 70 and p.locator("#clpBoard .tb-c:not(.gone)").count() == 70 and "5/40" in cnt(p), (font, before, cnt(p)))
        # C10 · tamaño S/M/L
        w_m = p.evaluate("document.querySelector('#clpBoard .tb-c:not(.gone)').getBoundingClientRect().width")
        p.click("#clpCfg"); p.locator("#clpOver [data-cf=tam][data-v=L]").click(); p.click("#clcOk"); p.wait_for_timeout(500)
        w_l = p.evaluate("document.querySelector('#clpBoard .tb-c').getBoundingClientRect().width")
        ok("C10 ⚙ tamaño L: tarjetas más grandes (vuelve a empezar)", w_l > w_m, (w_m, w_l)); close_play(p)
        # C11 · «✔ al final»
        add_cl(p, u, "rf", "relaciona", "Final", {"corr": "final", "pares": [{"a": {"t": a}, "b": {"t": e}} for a, e in [("uno", "üks"), ("dos", "kaks"), ("tres", "kolm")]]}, 3)
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900); p.evaluate("CL.play('rf')"); p.wait_for_selector("#clpBoard .tb-c"); p.wait_for_timeout(500)
        drag_onto(p, tile(p, "uno"), tile(p, "kaks")); drag_onto(p, tile(p, "dos"), tile(p, "üks")); drag_onto(p, tile(p, "tres"), tile(p, "kolm")); p.wait_for_timeout(300)
        tape = p.locator("#clpBoard .tb-tape").count(); p.click("#clpCheck"); p.wait_for_timeout(300)
        ok("C11 «✔ al final»: las parejas quedan unidas con cinta; ✔ marca 2 mal (rojo) y 1 bien (verde)", tape == 3 and p.locator("#clpBoard .tb-c.bad").count() == 4 and p.locator("#clpBoard .tb-c.ok").count() == 2 and "1/3" in cnt(p), (tape, cnt(p)))
        p.locator("#clpBoard .tb-tape").first.click(); p.wait_for_timeout(300); tape2 = p.locator("#clpBoard .tb-tape").count()
        ok("C12 tocar la cinta separa la pareja", tape2 == 2, tape2); close_play(p)
        add_cl(p, u, "rv", "relaciona", "Verdes", {"ocultarOk": False, "pares": [{"a": {"t": a}, "b": {"t": e}} for a, e in [("uno", "üks"), ("dos", "kaks"), ("tres", "kolm")]]}, 3)
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900); p.evaluate("CL.play('rv')"); p.wait_for_selector("#clpBoard .tb-c"); p.wait_for_timeout(500)
        drag_onto(p, tile(p, "uno"), tile(p, "üks")); p.wait_for_timeout(1200)
        ok("C12b sin «Ocultar parejas correctas»: la pareja bien unida se queda en verde, fija (no se puede separar)", p.locator("#clpBoard .tb-c.ok:not(.gone)").count() == 2 and p.locator("#clpBoard .tb-tape[disabled]").count() == 1 and "1/3" in cnt(p), cnt(p))
        close_play(p); p.evaluate("CL.edit('rv')"); p.wait_for_selector("#clEdT"); p.select_option('[data-opts=corr]', "final"); p.wait_for_timeout(400)
        ok("C12c «✔ al final» desactiva «Ocultar parejas correctas»", p.locator('[data-opt=ocultarOk][disabled]').count() == 1); p.click("#clBack"); p.wait_for_timeout(300)

        # C13 · «Pillide»: Clasifica tarjeta a tarjeta con 3 grupos (desde «Lista pegada»)
        go_cl(p); p.click("#clNew"); p.locator("[data-clt=clasifica]").click(); p.wait_for_selector("#clEdT"); p.fill("#clEdT", "Pillide")
        p.click("#clImpL"); p.wait_for_selector("#clLi"); p.fill("#clLi", "Puhkpillid: flööt, klarnet, trompet\nLöökpillid: trumm, ksülofon, taldrik\nKeelpillid: viiul, kitarr, harf"); p.click("#clLiOk"); p.wait_for_timeout(1300)
        cp = [k for k, v in cls(p, u).items() if v["titulo"] == "Pillide"][0]; xp = db(p, f"teachers/{u}/setx/{cp}"); G = xp["grupos"]; G = G if isinstance(G, list) else list(G.values())
        ok("B8 lista pegada «GRUPO: a, b, c» → 3 grupos con 3 tarjetas (los grupos vacíos del principio se van)", [g["fondo"]["t"] for g in G] == ["Puhkpillid", "Löökpillid", "Keelpillid"] and all(len(g["items"]) == 3 for g in G), G)
        grp = {it["t"]: g["fondo"]["t"] for g in G for it in (g["items"] if isinstance(g["items"], list) else g["items"].values())}
        p.click("#clPlay"); p.wait_for_selector("#clpBoard .tb-c:not([hidden])"); p.wait_for_timeout(500)
        one = p.locator("#clpBoard .tb-c:not([hidden])").count()
        ok("C13 «Pillide» tarjeta a tarjeta: sale una sola en la bandeja y 3 franjas con su nombre", one == 1 and p.locator("#clpBoard .tb-fr").count() == 3 and "Löökpillid" in p.inner_text("#clpBoard"), one)
        def franja(name): return p.locator("#clpBoard .tb-fr", has=p.locator(".tb-frl span", has_text=re.compile("^" + name + "$"))).first.bounding_box()
        wrong = True; seen = 0
        for k in range(14):
            vt = p.eval_on_selector_all("#clpBoard .tb-c.bad:not(.gone) .tb-tx", "es => es.map(e => e.textContent)") or p.eval_on_selector_all("#clpBoard .tb-c:not([hidden]):not(.mini) .tb-tx", "es => es.map(e => e.textContent)")
            if seen == 1: badin = p.locator("#clpBoard .tb-c.bad").count()
            if not vt: break
            w = vt[0]; g = grp[w]
            if wrong: g = "Keelpillid" if g != "Keelpillid" else "Puhkpillid"; wrong = False
            r = franja(g); drag_to(p, tile(p, w), r["x"] + r["width"] / 2, r["y"] + r["height"] * .62); p.wait_for_timeout(900); seen += 1
        ok("C14 cada acierto se queda en su franja (ordenada) y sale la siguiente; el fallo se queda en rojo dentro del grupo hasta moverla; final 9/9", badin == 1 and fin(p) and "9/9" in p.inner_text("#clpOver") and "✘ 1" in p.inner_text("#clpOver") and p.locator("#clpBoard .tb-c.mini.ok").count() == 9, (cnt(p), seen))
        close_play(p); p.click("#clBack"); p.wait_for_timeout(300)

        # C15 · Ordena con 20 (en columna, al momento) y libre con ✔
        add_cl(p, u, "o20", "ordena", "Veinte", {"items": [{"t": f"paso {i:02d}"} for i in range(20)], "modo": "vertical"}, 20)
        add_cl(p, u, "ol", "ordena", "Libre", {"items": [{"t": w} for w in ["Yo", "tengo", "dolor de cabeza", "hoy"]], "modo": "libre"}, 4)
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900); p.evaluate("CL.play('o20')"); p.wait_for_selector("#clpBoard .tb-c"); p.wait_for_timeout(500)
        ok0 = p.locator("#clpBoard .tb-c.ok").count()
        slots = p.evaluate("() => [...document.querySelectorAll('#clpBoard .tb-c')].map(e => ({ t: e.textContent.trim(), x: e.offsetLeft + e.offsetWidth / 2, y: e.offsetTop + e.offsetHeight / 2 }))")
        order = sorted(slots, key=lambda s: (round(s["x"] / 50), s["y"]))   # en columna: por columnas, de arriba abajo
        for k in range(20):
            want = f"paso {k:02d}"; cur = p.evaluate("() => [...document.querySelectorAll('#clpBoard .tb-c')].map(e => ({ t: e.querySelector('.tb-tx').textContent, x: e.offsetLeft + e.offsetWidth / 2, y: e.offsetTop + e.offsetHeight / 2 }))")
            at = min(cur, key=lambda s: (s["x"] - order[k]["x"]) ** 2 + (s["y"] - order[k]["y"]) ** 2)
            if at["t"] == want: continue
            box = p.locator("#clpBoard").bounding_box(); drag_to(p, tile(p, want), box["x"] + order[k]["x"], box["y"] + order[k]["y"]); p.wait_for_timeout(350)
        p.wait_for_timeout(900)
        ok("C15 Ordena con 20 en columna: ninguna en su sitio al empezar; al intercambiar, las correctas se fijan en verde; final 20/20", ok0 == 0 and fin(p) and "20/20" in p.inner_text("#clpOver"), (ok0, cnt(p)))
        close_play(p); p.evaluate("CL.play('ol')"); p.wait_for_selector("#clpBoard .tb-c"); p.wait_for_timeout(500)
        nums = p.eval_on_selector_all("#clpBoard .tb-mk", "es => es.map(e => e.textContent)")
        bx = p.locator("#clpBoard").bounding_box()
        for _ in range(4):                                     # v0.46-b3: si una ficha tapa a otra al soltarla, el robot cogía la de encima: se repasa hasta que cada una está en su sitio
            mal = 0
            for i, w in enumerate(["Yo", "tengo", "dolor de cabeza", "hoy"]):
                q_ = tile(p, w).bounding_box(); X_, Y_ = bx["x"] + 250 + i * 330, bx["y"] + 300
                if abs(q_["x"] + q_["width"] / 2 - X_) + abs(q_["y"] + q_["height"] / 2 - Y_) > 60: mal += 1; drag_to(p, tile(p, w), X_, Y_); p.wait_for_timeout(250)
            if not mal: break
        nums2 = {w: tile(p, w).locator(".tb-mk").inner_text() for w in ["Yo", "tengo", "dolor de cabeza", "hoy"]}
        p.click("#clpCheck"); p.wait_for_timeout(900)
        ok("C16 Ordena libre: número de posición en directo (lectura por filas) y ✔ al final → 4/4", sorted(nums) == ["1", "2", "3", "4"] and nums2 == {"Yo": "1", "tengo": "2", "dolor de cabeza": "3", "hoy": "4"} and fin(p), (nums, nums2, cnt(p)))
        close_play(p)
        # C17 · 1280 × 800
        p.set_viewport_size({"width": 1280, "height": 800}); p.evaluate("CL.play('r40')"); p.wait_for_selector("#clpBoard .tb-c"); p.wait_for_timeout(600)
        f2 = p.evaluate("parseFloat(getComputedStyle(document.querySelector('#clpBoard')).getPropertyValue('--tbf'))")
        inside = p.evaluate("() => { const B = document.querySelector('#clpBoard').getBoundingClientRect(); return [...document.querySelectorAll('#clpBoard .tb-c')].every(e => { const r = e.getBoundingClientRect(); return r.left >= B.left - 1 && r.right <= B.right + 1 && r.top >= B.top - 1 && r.bottom <= B.bottom + 1; }); }")
        ok("C17 a 1280 × 800: las 80 dentro y letra ≥ 13 px", inside and f2 >= 13, (inside, f2))
        p.set_viewport_size({"width": 1920, "height": 1080}); p.wait_for_timeout(500)
        inside2 = p.evaluate("() => { const B = document.querySelector('#clpBoard').getBoundingClientRect(); return [...document.querySelectorAll('#clpBoard .tb-c')].every(e => { const r = e.getBoundingClientRect(); return r.right <= B.right + 1 && r.bottom <= B.bottom + 1; }) && B.width > 1800; }")
        ok("C18 al cambiar el tamaño de la ventana, las tarjetas conservan su posición proporcional (siguen dentro)", inside2)
        close_play(p)

        # ---------- D. turnos y equipos ----------
        p.evaluate("CL.play('rf')"); p.wait_for_selector("#clpBoard .tb-c"); p.wait_for_timeout(400)
        p.click("#clpCfg"); p.select_option("#clcG", "g1"); p.locator("#clpOver [data-cf=eq][data-v='2']").click(); p.wait_for_timeout(200)
        p.locator("#clpOver [data-eqn='0']").fill("Rojos"); p.check("#clcPen"); p.click("#clcOk"); p.wait_for_timeout(600)
        who = [p.inner_text(".clwho").replace("👉", "").strip()]
        hud = p.inner_text("#clpTurn")
        ok("D1 «¿quién sale?» con los apodos del grupo 7A y 2 equipos; con equipos, sin ✔ (corrección al momento)", who[0] in ("Ana", "Bea", "Cris") and "Rojos" in hud and "Azules" in hud and not vis(p, "#clpCheck"), (who, hud))
        drag_onto(p, tile(p, "uno"), tile(p, "üks")); p.wait_for_timeout(1300); who.append(p.inner_text(".clwho").replace("👉", "").strip())
        drag_onto(p, tile(p, "dos"), tile(p, "kolm")); p.wait_for_timeout(1700); who.append(p.inner_text(".clwho").replace("👉", "").strip())
        sc = p.eval_on_selector_all("#clpTurn .cleq b", "es => es.map(e => e.textContent)")
        ok("D2 equipos: +1 al acierto (Rojos) y −1 al fallo (Azules); el turno rota", sc == ["1", "-1"], sc)
        ok("D3 los 3 alumnos salen sin repetir", sorted(who) == ["Ana", "Bea", "Cris"], who)
        p.locator("#clpBoard .tb-tape:not([disabled])").first.click(); p.wait_for_timeout(300)
        drag_onto(p, tile(p, "dos"), tile(p, "kaks")); p.wait_for_timeout(1300); drag_onto(p, tile(p, "tres"), tile(p, "kolm")); p.wait_for_timeout(1500)
        ok("D4 final con podio de los equipos", fin(p) and p.locator("#clpOver .clpodi").count() == 2 and "Rojos" in p.inner_text("#clpOver .clpod"), p.inner_text("#clpOver")[:200])
        close_play(p)

        # ---------- E. 👤 Individual en un móvil ----------
        go_cl(p); clcard(p, "Pillide").locator("[data-shw]").click(); p.wait_for_selector("#clIndGo"); p.click("#clIndGo"); p.wait_for_selector("#clIndCode"); code = p.inner_text("#clIndCode").strip()
        pub = db(p, "pub/fc/" + code) or {}
        ok("E1 👤 Individual: copia en pub/fc con kind «cl», la actividad y su tipo; en la cabecera, ind", pub.get("kind") == "cl" and pub.get("tipo") == "clasifica" and pub.get("owner") == u and (db(p, f"teachers/{u}/sets/{cp}/ind") or {}).get("code") == code, pub.keys())
        p.keyboard.press("Escape"); p.wait_for_timeout(200)
        snap = json.dumps(p.evaluate(T.DB), sort_keys=True)
        m = ctx.new_page(); m.set_viewport_size({"width": 390, "height": 800}); m.on("pageerror", lambda e: errs.append("móvil " + str(e)))
        m.add_init_script("sessionStorage.clear()"); m.goto(URL.replace("index.html", "") + "?fc=" + code); m.wait_for_selector("#clIndStart"); st = m.inner_text("#fcBox")
        ok("E2 el enlace abre la actividad en el móvil (390 px): título, «Práctica libre: no se guarda nada»", "Pillide" in st and "no se guarda nada" in st, st[:200])
        m.click("#clIndStart"); m.wait_for_selector("#clpBoard .tb-c:not([hidden])"); m.wait_for_timeout(500)
        cw = m.evaluate("document.querySelector('#clpBoard .tb-c:not([hidden])').getBoundingClientRect().width")
        def mfr(name): return m.locator("#clpBoard .tb-fr", has=m.locator(".tb-frl span", has_text=re.compile("^" + name + "$"))).first.bounding_box()
        for k in range(10):
            vt = m.eval_on_selector_all("#clpBoard .tb-c:not([hidden]):not(.mini) .tb-tx", "es => es.map(e => e.textContent)")
            if not vt: break
            r = mfr(grp[vt[0]]); drag_to(m, m.locator("#clpBoard .tb-c:not([hidden]):not(.mini)").first, r["x"] + r["width"] / 2, r["y"] + r["height"] * .62); m.wait_for_timeout(800)
        ok("E3 se juega en el móvil (tarjetas a la medida, corrección al momento) hasta el final 9/9", cw < 390 and vis(m, "#clpOver .clfin") and "9/9" in m.inner_text("#clpOver"), (cw, m.inner_text("#clpCnt")))
        ok("E4 no se escribe nada en la base (byte a byte igual)", json.dumps(p.evaluate(T.DB), sort_keys=True) == snap)
        p.evaluate(f"() => {{ CL.indModal('{cp}'); }}"); p.wait_for_selector("#clIndDel"); p.click("#clIndDel"); p.wait_for_selector("#mOk"); p.click("#mOk"); p.wait_for_timeout(900)
        m.goto(URL.replace("index.html", "") + "?fc=" + code); m.wait_for_timeout(1200)
        ok("E5 🗑 Retirar: el enlace ya no abre la actividad", db(p, "pub/fc/" + code) is None and not vis(m, "#clIndStart") and db(p, f"teachers/{u}/sets/{cp}/ind") is None)
        m.close(); p.keyboard.press("Escape"); p.wait_for_timeout(200)

        # ---------- F. P1 ----------
        T.nav(p, "banks", "Sets"); p.wait_for_timeout(300); p.fill("#bSearch", "Pillide"); p.wait_for_timeout(400); nP = p.locator("#bList .s14card").count()
        p.fill("#bSearch", "Animales"); p.wait_for_timeout(400)
        ok("A6 la lista de Sets no enseña actividades de clase (ni buscándolas)", nP == 0 and p.locator("#bList .s14card", has=p.locator(".bname", has_text=re.compile("^Animales$"))).count() == 1, (nP, p.eval_on_selector_all("#bList .bname", "es => es.map(e => e.textContent)")))
        n0 = len(cls(p, u)); s0 = len(db(p, f"teachers/{u}/sets") or {})
        p.locator("#bList .s14card", has=p.locator(".bname", has_text="Animales")).first.locator("[data-splay]").click(); p.wait_for_selector("#clRowBox .clrowcards"); p.wait_for_timeout(300)
        ks = p.eval_on_selector_all("#clRowBox [data-clk]", "bs => bs.map(b => b.dataset.clk)"); nos = p.eval_on_selector_all("#clRowBox [data-clno]", "ls => ls.map(l => l.dataset.clno)")
        ok("F1 ▶ de un set → Elegir juego con la fila «🧲 Actividades de clase» (solo las que encajan; las demás plegadas con el motivo)", "relaciona" in ks and "memory" in ks and "clasifica" in nos, (ks, nos))
        p.locator("#clRowBox [data-clk=relaciona]").click(); p.wait_for_selector("#clpBoard .tb-c"); p.wait_for_timeout(300)
        ok("F2 se juega en memoria: no se crea ni se guarda nada", len(db(p, f"teachers/{u}/sets") or {}) == s0 and p.locator("#clpBoard .tb-c").count() >= 6)
        close_play(p); p.evaluate("GM.close && GM.close()"); p.goto(URL); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        T.nav(p, "banks", "Sets"); p.wait_for_timeout(300); p.fill("#bSearch", "Animales"); p.wait_for_timeout(400)
        p.locator("#bList .s14card", has=p.locator(".bname", has_text="Animales")).first.locator("[data-smore]").click(); p.wait_for_timeout(200); menu_item(p, "Crear actividad de clase")
        p.wait_for_selector("[data-clfrom]"); p.locator("[data-clfrom=memory]").click(); p.wait_for_selector("#clEdT"); p.wait_for_timeout(1200)
        nw = {k: v for k, v in cls(p, u).items() if v["tipo"] == "memory" and v["titulo"] == "Animales"}
        ok("F3 ⋯ de un set → «🧲 Crear actividad de clase» → Memory con sus parejas (copia) y se abre el editor", len(nw) == 1 and list(nw.values())[0]["n"] >= 3 and vis(p, "#clEdT"), nw)
        nid = list(nw.keys())[0]; p.click("#clBack"); p.wait_for_timeout(300)
        p.evaluate(f"() => {{ CL.toSet('{nid}'); }}"); p.wait_for_timeout(900); p.keyboard.press("Escape"); p.wait_for_timeout(300)
        qs = [k for k, v in (db(p, f"teachers/{u}/sets") or {}).items() if v.get("motor") == "q" and v.get("titulo") == "Animales" and k != "b1"]
        qq = db(p, f"teachers/{u}/setq/{qs[0]}") if qs else {}
        ok("F4 ⋯ de una actividad → «🎮 Crear set»: set nuevo con 🔗 Relaciona de 3–6 parejas", qs and all(q["tipo"] == "relaciona" and 3 <= len(q["pares"]) <= 6 for q in qq.values()), qq)
        T.nav(p, "vlib", "Flashcards"); p.wait_for_timeout(400)
        p.locator("#vlPane [data-k]", has_text="Colores").first.click(button="right"); p.wait_for_timeout(300); menu_item(p, "Jugar con una plantilla"); p.wait_for_selector("#clFcBox [data-clk]")
        ok("F5 ▶ 🧩 de Flashcards: también la fila «🧲 Actividades de clase»", p.locator("#clFcBox [data-clk=relaciona]").count() == 1)
        p.keyboard.press("Escape"); p.wait_for_timeout(200)
        p.locator("#vlPane [data-k]", has_text="Colores").first.click(button="right"); p.wait_for_timeout(300); menu_item(p, "Crear actividad de clase")
        p.wait_for_selector("[data-clfrom]"); dis = p.locator("[data-clfrom=clasifica][disabled]").count(); p.locator("[data-clfrom=ordena]").click(); p.wait_for_selector("#clEdT"); p.wait_for_timeout(1200)
        no = [v for v in cls(p, u).values() if v["tipo"] == "ordena" and v["titulo"] == "Colores"]
        ok("F6 Flashcards → «🧲 Crear actividad de clase»: Clasifica no se puede (un solo set) y Ordena sí, con sus 4 palabras", dis == 1 and no and no[0]["n"] == 4, no)
        p.click("#clBack"); p.wait_for_timeout(300)

        # ---------- A. carpetas, copiar, favoritos, papelera ----------
        p.click("#clNewF"); p.wait_for_selector("#mName"); p.fill("#mName", "Pizarra 7"); p.click("#mOk"); p.wait_for_timeout(500)
        fid = [k for k, f in {**(db(p, f"teachers/{u}/bankfolders") or {}), **(db(p, f"teachers/{u}/setfolders") or {})}.items() if f and f.get("name") == "Pizarra 7"]
        clcard(p, "Pillide").locator("[data-smore]").click(); p.wait_for_timeout(200); menu_item(p, "Mover"); p.select_option("#mCat", fid[0]); p.click("#mOk"); p.wait_for_timeout(600)
        p.locator("#clFolders [data-clf]", has_text="Pizarra 7").first.click(); p.wait_for_timeout(300); inF = clcard(p, "Pillide").count()
        T.nav(p, "banks", "Sets"); p.wait_for_timeout(300); p.fill("#bSearch", ""); p.evaluate("() => { const c = document.querySelector('[data-bcrumb=\"\"]'); if (c) c.click(); }"); p.wait_for_timeout(400); inSets = p.locator("#bFolders .bfold", has_text="Pizarra 7").count()
        ok("A7 carpetas compartidas con Sets: la carpeta creada en 🧲 sale en Sets y la actividad movida está dentro", fid and inF == 1 and inSets == 1, (fid, inF, inSets))
        go_cl(p); p.locator("[data-clcrumb='']").first.click(); p.wait_for_timeout(300)
        clcard(p, "Colores").locator("[data-smore]").click(); p.wait_for_timeout(200); menu_item(p, "Copiar"); p.wait_for_timeout(800)
        cop = [v for v in cls(p, u).values() if v["titulo"].startswith("Colores ") and v["tipo"] == "ordena"]
        ok("A8 ⧉ Copiar (con su contenido)", cop and cop[0]["n"] == 4, cop)
        clcard(p, "Colores").locator("[data-star]").click(); p.wait_for_timeout(600); T.nav(p, "fav", "Favoritos"); p.wait_for_timeout(400)
        ok("A9 ☆ Favoritos: la actividad sale en ⭐ con su etiqueta", "Colores" in p.inner_text("#pFav") and "Ordena" in p.inner_text("#pFav"))
        go_cl(p); n1 = len(cls(p, u)); clcard(p, "Cuarenta").locator("[data-sdel]").click(); p.wait_for_selector("#mOk"); p.click("#mOk"); p.wait_for_timeout(900)
        tr = [x for x in (db(p, f"teachers/{u}/trash") or {}).values() if x.get("kind") == "set" and x.get("motor") == "cl"]
        ok("A10 🗑 a la papelera (con su contenido)", len(cls(p, u)) == n1 - 1 and tr and db(p, f"teachers/{u}/setx/r40") is None, tr)
        T.nav(p, "settings", "Ajustes"); p.click("[data-vsub=trash]"); p.wait_for_timeout(500); txt = p.inner_text("#tList")
        p.locator("#tList .bitem", has_text="Cuarenta").locator("[data-res]").click(); p.wait_for_timeout(900)
        x40 = db(p, f"teachers/{u}/setx/r40") or {}
        ok("A11 recuperar de la papelera: vuelve con sus 40 parejas", "🧲" in txt and len(x40.get("pares") or []) == 40, txt[:200])

        # ---------- G. Atrás, estonio, axe, errores ----------
        go_cl(p); p.evaluate("CL.play('rf')"); p.wait_for_selector("#clPlayBox"); p.go_back(); p.wait_for_timeout(500)
        ok("G1 «Atrás» del navegador cierra la pantalla de jugar", not vis(p, "#clPlayBox") and vis(p, "#pCl"))
        p.select_option("#langSel", "et") if p.locator("#langSel").count() else None; p.wait_for_timeout(500); go_cl(p) if False else None
        et = p.evaluate("I18N.et.nv_cl + '|' + I18N.et.clT_relaciona + '|' + I18N.et.clFinDef")
        ok("G2 textos en estonio (Klassitegevused · Seosta · Palju õnne!)", et == "Klassitegevused|Seosta|Palju õnne!", et)
        ok("G3 axe: sin fallos graves ni críticos (editor y barra de jugar)", not v_ed and not v_play, (v_ed, v_play))
        ok("G4 sin errores de página", not errs, errs[:5])
        b.close()

try: run()
except Exception as e:
    import traceback; traceback.print_exc(); ok("sin excepciones", False, e)
n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
