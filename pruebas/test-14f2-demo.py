"""14F-2 · «Imagen» (modo demo).   python3 test-14f2-demo.py [a|b|all]
   A. Arreglo previo (v0.39-b2): 🎬 Vídeos en el móvil — la fila de las preguntas de escribir (casilla + ✔) cabe entera en la pantalla
      (390 px y 320 px), en directo (pantalla del alumno #sVidS, mismo marcado que video-live.js) y en tarea (VID.runTask real con un vídeo de
      archivo de 40 s), con los enunciados q3 y q10 de «A mi burro». En el ordenador, el ✔ va pegado a la casilla y a su altura.
   B. Imagen de fondo: subir sin recortar (2400 × 1350 → 1600 × 900, ≤ 350 KB, fondo: 1) · foto con mucho detalle (3000 × 2000) ≤ 350 KB ·
      no es «la imagen de una palabra» (la automática no la elige).
   C. 📍 Marcas · editor: lista pegada (sin colocar, ▶ desactivado con el motivo) · 10 toques = 10 marcas en su sitio sin mover la página ·
      arrastrar una marca · color · añadir y borrar.
   D. 📍 Etiqueta en la pizarra (1920 × 1080 y 1280 × 800). ACEPTACIÓN (fase14.md §2.46): el «mapa» de 10 ciudades se ajusta a la pantalla ·
      tocar la marca → zona ampliada con la marca en el centro + 10 tarjetas · mal = roja y «✘ 1» · bien = verde con su nombre · 10/10 y fallos por marca ·
      «✔ al final» (9 bien, 1 roja, se corrige) · «solo las de su color».
   E. 📍 ¿Dónde está? (con voz): tarjeta buscada arriba, círculos de ayuda · tocar lejos = ✘ y sigue la misma · en su sitio = verde con su nombre ·
      la voz lee el «texto para leer» · «✔ al final»: las mal vuelven a salir.
   F. 🖼 Puzle de preguntas: 12 preguntas pegadas, rejilla automática, «¿Qué es?» · en la pizarra con 2 equipos: acertar destapa y suma, fallar no
      (la casilla vuelve a salir), ✕ no cuenta · ⌨ en la pizarra la marca el profesor · «💡 ¿Qué es?» = +3, imagen entera y podio · «se queda tapada ✘» ·
      Historia: TABLERO.montar con «destapadas».
   G. 👤 Individual en un móvil de 390 px (📍 y 🖼): la copia lleva el fondo y las imágenes; se juega en el móvil; no se escribe nada.
   H. P1: fila 🧲 en ▶ Jugar de un set con portada (🖼 sí, 📍 no y por qué) · ⋯ «🧲 Crear actividad de clase» → 📍 con las marcas sin colocar ·
      «📍 Diagrama» importa la imagen y las chinchetas · ⋯ «🎮 Crear set» de un Puzle.
   I. Textos en estonio · axe sin fallos graves · sin errores de página.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/, Pillow y /tmp/test40.webm (A):
   ffmpeg -f lavfi -i testsrc=duration=40:size=320x180:rate=15 -c:v libvpx -b:v 200k /tmp/test40.webm"""
import sys, os, re, json, time, importlib.util
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
URL = "http://localhost:8765/index.html"; VIDEO = "/tmp/test40.webm"
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("t140", os.path.join(HERE, "test-14-0-demo.py")); T = importlib.util.module_from_spec(_s); _s.loader.exec_module(T)
db = T.db; vis = T.vis
AXE = os.path.join(HERE, "node_modules", "axe-core", "axe.min.js")
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra)[:500] if (extra and not cond) else ""))
def axe(p, sel):
    if not os.path.exists(AXE): return ["(sin axe-core)"]
    if not p.evaluate("!!window.axe"): p.add_script_tag(path=AXE)
    return p.evaluate("(s) => axe.run(document.querySelector(s) || document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] }).then(r => r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', ')))", sel)

# =============================== A. arreglo previo: fila de escribir de 🎬 Vídeos ===============================
_BP = next(f for f in (os.path.join(HERE, "..", "data", "a-mi-burro.json"), os.path.join(HERE, "..", "vdmanager", "data", "a-mi-burro.json")) if os.path.exists(f))      # repositorio o ci.sh
BURRO = json.load(open(_BP, encoding="utf-8"))
WQ = {q["id"]: q for s in BURRO["stops"] for q in s["qs"] if q["k"] == "write"}      # q3 y q10
FIT = """(sel) => { const W = document.documentElement.clientWidth, row = document.querySelector(sel + ' .vwrite'); if (!row) return { err: 'sin .vwrite' };
  const r = e => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left * 10) / 10, r: Math.round(b.right * 10) / 10, w: Math.round(b.width), t: Math.round(b.top), b: Math.round(b.bottom) }; };
  const f = r(row.querySelector('#vqIn')), g = r(row.querySelector('#vqGo'));
  return { W, f, g, row: r(row), sx: document.documentElement.scrollWidth, ok: f.l >= 0 && g.l >= 0 && f.r <= W && g.r <= W && f.r <= g.l && f.w >= 80 && document.documentElement.scrollWidth <= W }; }"""
def live(p, q):
    """pantalla del alumno en directo (video-live.js: #vsBody → .vstimer + .vqbox#vsQ → mountItem)"""
    p.evaluate("""([q, imgs]) => { document.querySelectorAll('.screen').forEach(s => s.classList.remove('on')); document.getElementById('sVidS').classList.add('on');
      document.getElementById('vsBody').innerHTML = '<div class="vstimer" id="vsTimer"></div><div class="vqbox" id="vsQ"></div>';
      window._m = VID._.mountItem(document.getElementById('vsQ'), VID._.normVid({ stops: [{ t: 5, qs: [q] }] }).stops[0].qs[0], imgs, {}); }""", [q, {}])
    p.wait_for_timeout(300)
def task(p, q):
    """tarea de vídeo real (VID.runTask) con un vídeo de archivo: parada a los 2 s con la pregunta de escribir"""
    d = {"kind": "vtask", "name": "A mi burro", "vid": {"vdm": "video", "name": "A mi burro", "src": {"type": "file", "file": {"name": "t"}}, "trim": {"a": 0, "b": 0, "skip": []},
         "cuts": [], "stops": [{"id": "s1", "t": 2, "qs": [q]}], "pre": [], "post": [], "cfg": dict(BURRO["cfg"], qtime=0)}, "imgs": {}}
    p.evaluate("""([d]) => { document.querySelectorAll('.screen').forEach(s => s.classList.remove('on')); document.getElementById('sFc').classList.add('on');
      window._tk = VID.runTask(document.getElementById('fcBox'), d, {}); }""", [d])
    p.wait_for_timeout(800)
    if p.locator(".vdnofile input").count(): p.set_input_files(".vdnofile input", VIDEO)
    p.wait_for_selector("#tkStart", timeout=8000); p.click("#tkStart")
    p.wait_for_selector("#tkBox #vqIn", timeout=12000); p.wait_for_timeout(300)
def run_a():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        for W in (390, 320, 1366):
            mob = W < 500; ctx = b.new_context(viewport={"width": W, "height": 740 if mob else 800}, has_touch=mob, is_mobile=mob)
            p = ctx.new_page(); tag = f"A{W}"
            p.on("pageerror", lambda e, t=tag: errs.append(t + " " + str(e)))
            p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
            p.goto(URL); p.wait_for_function("!!(window.VID && VID._ && VID._.mountItem)", timeout=15000)
            for qid in ("q3", "q10"):
                q = WQ[qid]
                live(p, q); m = p.evaluate(FIT, "#vsQ")
                if mob: ok(f"{tag} directo {qid}: casilla y ✔ enteros en {W} px", m.get("ok"), m)
                else: ok(f"{tag} ordenador {qid}: el ✔ va pegado a la casilla (≤ 10 px) y a su altura", m.get("ok") and 0 <= m["g"]["l"] - m["f"]["r"] <= 10 and abs((m["g"]["t"] + m["g"]["b"]) / 2 - (m["f"]["t"] + m["f"]["b"]) / 2) <= 4, m)
                p.fill("#vsQ #vqIn", q["a"]); p.click("#vsQ #vqGo"); p.wait_for_timeout(200)
                ok(f"{tag} directo {qid}: el ✔ se puede tocar (responde)", p.evaluate("document.querySelector('#vsQ #vqIn').disabled"))
                if not mob: continue
                task(p, q); m = p.evaluate(FIT, "#tkBox")
                ok(f"{tag} tarea {qid}: casilla y ✔ enteros en {W} px", m.get("ok"), m)
                p.fill("#tkBox #vqIn", q["a"]); p.click("#tkBox #vqGo"); p.wait_for_timeout(400)
                ok(f"{tag} tarea {qid}: contestar corrige ✔", "✔" in p.inner_text("#tkQ .vverd"), p.inner_text("#tkQ")[:120])
                p.evaluate("window._tk && window._tk.stop && window._tk.stop()")
            ctx.close()
        b.close()

# =============================== B–I. 14F-2 «Imagen» ===============================
CIUDADES = [("Madrid", 700, 400), ("Barcelona", 1200, 350), ("Valencia", 1700, 450), ("Sevilla", 600, 800), ("Bilbao", 1150, 700),
            ("Zaragoza", 1650, 850), ("Málaga", 900, 1000), ("Murcia", 1400, 1050), ("Vigo", 450, 550), ("Palma", 1900, 650)]
PREG = [("¿Capital de España?", "Madrid", ["Roma", "París"]), ("¿Capital de Francia?", "París", ["Lisboa", "Berlín"]), ("¿Capital de Italia?", "Roma", ["Atenas", "Viena"]),
        ("¿Capital de Portugal?", "Lisboa", ["Madrid", "Dublín"]), ("¿Capital de Alemania?", "Berlín", ["Praga", "Viena"]), ("¿Capital de Grecia?", "Atenas", ["Roma", "Sofía"]),
        ("¿Capital de Austria?", "Viena", ["Berna", "Praga"]), ("¿Capital de Irlanda?", "Dublín", ["Londres", "Oslo"]), ("¿Capital de Estonia?", "Tallin", ["Riga", "Vilna"]),
        ("¿Capital de Noruega?", "Oslo", ["Estocolmo", "Helsinki"])]
VF = [("El Teide está en Canarias", True), ("Madrid tiene mar", False)]
def mk_images():
    from PIL import Image, ImageDraw
    im = Image.new("RGB", (2400, 1350), (200, 225, 245)); d = ImageDraw.Draw(im)
    d.polygon([(300, 250), (2000, 200), (2150, 700), (1800, 1200), (500, 1150), (250, 700)], fill=(240, 215, 160), outline=(120, 90, 40))
    for _, x, y in CIUDADES: d.ellipse((x - 25, y - 25, x + 25, y + 25), fill=(200, 40, 40))
    im.save("/tmp/vdm-mapa.png")
    im2 = Image.new("RGB", (1600, 1000), (250, 240, 220)); d2 = ImageDraw.Draw(im2); d2.rectangle((100, 100, 1500, 900), outline=(0, 0, 0), width=8); d2.ellipse((600, 300, 1000, 700), fill=(30, 120, 200)); im2.save("/tmp/vdm-lamina.png")
    import random; rnd = random.Random(1); im3 = Image.new("RGB", (3000, 2000)); px = im3.load()
    for y in range(0, 2000, 2):
        for x in range(0, 3000, 2): c = (rnd.randrange(256), rnd.randrange(256), rnd.randrange(256)); px[x, y] = c; px[x + 1, y] = c; px[x, y + 1] = c; px[x + 1, y + 1] = c
    im3.save("/tmp/vdm-ruido.jpg", quality=92)
def cls(p, u): return {k: v for k, v in (db(p, f"teachers/{u}/sets") or {}).items() if v.get("motor") == "cl"}
def cl_by(p, u, name): return next((k for k, v in cls(p, u).items() if v.get("titulo") == name), None)
def go_cl(p): T.nav(p, "cl", "Actividades de clase"); p.wait_for_timeout(400)
def cnt(p): return p.inner_text("#clpCnt")
def fin(p): return vis(p, "#clpOver .clfin")
def close_play(p): p.evaluate("CL.cerrar()"); p.wait_for_timeout(250)
def pic_xy(p, sel, px, py):
    bb = p.locator(sel).bounding_box(); return bb["x"] + px / 100 * bb["width"], bb["y"] + py / 100 * bb["height"]
def fondo_upload(p, path):
    n0 = p.evaluate("Object.values(JSON.parse(localStorage.getItem('vdmDemoDB') || '{}').teachers || {}).reduce((a, t) => a + Object.values(t.images || {}).filter(m => m.fondo).length, 0)")
    p.click("#clFondoB" if vis(p, "#clFondoB") else "#clFondo"); p.wait_for_selector("#clFU", state="attached"); p.set_input_files("#clFU", path)
    p.wait_for_function("(n0) => Object.values(JSON.parse(localStorage.getItem('vdmDemoDB') || '{}').teachers || {}).reduce((a, t) => a + Object.values(t.images || {}).filter(m => m.fondo).length, 0) > n0", arg=n0, timeout=40000)
    p.wait_for_selector("#clPic img", timeout=20000); p.wait_for_timeout(1200)
def pegar(p, txt):
    p.click("#clImpL"); p.wait_for_selector("#clLi"); p.fill("#clLi", txt); p.click("#clLiOk"); p.wait_for_timeout(600)
def cfg(p, **kv):
    p.click("#clpCfg"); p.wait_for_selector("#clcOk")
    for k, v in kv.items(): p.locator(f"#clpOver [data-cf={k}][data-v='{v}']").click(); p.wait_for_timeout(200)
    p.click("#clcOk"); p.wait_for_timeout(700)
def etiqueta(p, i, name):
    p.locator(f"#clpBoard .tb-mp[data-m='{i}']").click(); p.wait_for_selector("#clpBoard .tb-mpanel"); p.wait_for_timeout(150)
    p.locator("#clpBoard .tb-mob", has_text=re.compile("^" + re.escape(name) + "$")).click(); p.wait_for_timeout(250)
def write_db(p, fn):
    d = p.evaluate(T.DB); fn(d); p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d)

def run_b():
    mk_images()
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        ctx = b.new_context(viewport={"width": 1920, "height": 1080})
        p = ctx.new_page(); p.set_default_timeout(12000)
        p.on("pageerror", lambda e: errs.append(str(e) + " " + str(getattr(e, "stack", ""))[:400]))
        p.on("console", lambda m: errs.append("console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "ERR_" not in m.text else None)
        p.on("dialog", lambda d: d.accept())
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort()); p.route("**/img.youtube.com/**", lambda r: r.abort())
        p.add_init_script("window.__fs = 0; Element.prototype.requestFullscreen = function () { window.__fs++; return Promise.resolve(); };")
        p.add_init_script("window.__spk = []; try { speechSynthesis.speak = u => { window.__spk.push({ t: u.text, l: u.lang }); }; } catch (e) {}")
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        u = T.inject(p, {}); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1500)
        if vis(p, "#s14Ok"): p.click("#s14Ok"); p.wait_for_timeout(200)

        # ---------- B. imagen de fondo ----------
        go_cl(p); p.click("#clNew"); p.wait_for_selector("[data-clt]")
        ts = p.eval_on_selector_all("[data-clt]", "bs => bs.map(b => b.dataset.clt)")
        ok("B1 «Nueva actividad»: los 7 tipos (📍 Marcas en imagen, 🖼 Puzle de preguntas y 📋 Tabla al final)", ts == ["relaciona", "clasifica", "ordena", "memory", "marcas", "puzle", "tabla"] and "Marcas en imagen" in p.inner_text("#mbox") and "Puzle de preguntas" in p.inner_text("#mbox"), ts)
        p.locator("[data-clt=marcas]").click(); p.wait_for_selector("#clEdT"); p.fill("#clEdT", "Ciudades de España"); p.wait_for_timeout(900)
        ok("B2 editor de 📍: sin imagen todavía, botón grande «Elegir la imagen de fondo» y ▶ desactivado", vis(p, "#clFondoB") and p.locator("#clPlay[disabled]").count() == 1 and "falta la imagen" in p.inner_text("#clMiss"))
        fondo_upload(p, "/tmp/vdm-mapa.png")
        I = db(p, f"teachers/{u}/images") or {}; F = {k: v for k, v in I.items() if v.get("fondo")}; fid = next(iter(F), None); fm = F.get(fid, {})
        ok("B3 subir sin recortar: 2400 × 1350 → 1600 × 900 (la forma de la imagen), ≤ 350 KB, marcada como fondo y en imgdata", fid and fm.get("w") == 1600 and fm.get("h") == 900 and fm.get("size", 9e9) <= 350000 and db(p, f"teachers/{u}/imgdata/{fid}"), fm)
        cid = cl_by(p, u, "Ciudades de España")
        ok("B4 la actividad guarda el fondo (setx.fondo = id de la imagen)", cid and (db(p, f"teachers/{u}/setx/{cid}") or {}).get("fondo") == fid)
        ok("B5 el fondo no es «la imagen de una palabra» (la automática no lo elige)", p.evaluate("(n) => VQ.ENV.imgOf(n)", fm.get("name", "")) == "" and p.evaluate("VQ.ENV.imgOf('Ciudades de España fondo')") == "")
        n0 = len(F); fondo_upload(p, "/tmp/vdm-ruido.jpg")
        F2 = {k: v for k, v in (db(p, f"teachers/{u}/images") or {}).items() if v.get("fondo") and k not in F}; m2 = next(iter(F2.values()), {})
        ok("B6 foto con mucho detalle (3000 × 2000): sigue ≤ 350 KB y como mucho 1600 px", m2 and m2.get("size", 9e9) <= 350000 and max(m2.get("w", 0), m2.get("h", 0)) <= 1600 and abs(m2["w"] / m2["h"] - 1.5) < .02, m2)
        fondo_upload(p, "/tmp/vdm-mapa.png"); fid = (db(p, f"teachers/{u}/setx/{cid}") or {}).get("fondo")

        # ---------- C. 📍 editor ----------
        pegar(p, "\n".join(c for c, _, _ in CIUDADES))
        ok("C1 lista pegada: 10 marcas «sin colocar» y ▶ desactivado con el motivo", p.locator("[data-mrow].unpl").count() == 10 and p.locator("#clPlay[disabled]").count() == 1 and "sin colocar" in p.inner_text("#clMiss"), p.inner_text("#clMiss"))
        sy = p.evaluate("scrollY")
        for _, x, y in CIUDADES:
            X, Y = pic_xy(p, "#clPic img", x / 24, y / 13.5); p.mouse.click(X, Y); p.wait_for_timeout(260)
        p.wait_for_timeout(900); x = db(p, f"teachers/{u}/setx/{cid}") or {}; M = x.get("marcas") or []
        near = all(m and abs(m["x"] - cx / 24) < 1 and abs(m["y"] - cy / 13.5) < 1 for m, (_, cx, cy) in zip(M, CIUDADES))
        ok("C2 10 toques en la imagen = las 10 marcas en su sitio (± 1 %), en orden, sin mover la página", len(M) == 10 and near and p.evaluate("scrollY") == sy and p.locator("#clPic .clpin").count() == 10, (len(M), sy, p.evaluate("scrollY")))
        ok("C3 con las 10 colocadas: «Lista para jugar: 10»", "Lista para jugar: 10" in p.inner_text("#clMiss"), p.inner_text("#clMiss"))
        pin = p.locator("#clPic .clpin[data-pin='9']"); bb = pin.bounding_box(); X2, Y2 = pic_xy(p, "#clPic img", 80, 48)
        p.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); p.mouse.down(); p.mouse.move(X2 - 20, Y2, steps=4); p.mouse.move(X2, Y2, steps=4); p.mouse.up(); p.wait_for_timeout(900)
        m9 = (db(p, f"teachers/{u}/setx/{cid}") or {})["marcas"][9]
        ok("C4 arrastrar una marca la mueve (Palma → 80 %, 48 %)", abs(m9["x"] - 80) < 1.2 and abs(m9["y"] - 48) < 1.2, m9)
        p.locator("[data-mcol='9']").click(); p.wait_for_timeout(300); p.locator("[data-mcol='8']").click(); p.wait_for_timeout(900)
        M = (db(p, f"teachers/{u}/setx/{cid}") or {})["marcas"]
        ok("C5 tocar el número de la fila cambia el color de la marca", M[9]["col"] == 1 and M[8]["col"] == 1 and p.locator("#clPic .clpin.c1").count() == 2)
        p.click("#clAddM"); p.wait_for_timeout(300); X3, Y3 = pic_xy(p, "#clPic img", 50, 92); p.mouse.click(X3, Y3); p.wait_for_timeout(300)
        ok("C6 «＋ Añadir marca» deja una sin colocar; el siguiente toque la coloca", p.locator("[data-mrow]").count() == 11 and not p.locator("[data-mrow].unpl").count())
        p.locator("[data-mdel='10']").click(); p.wait_for_timeout(200); p.locator("#modal.on #mOk").count() and p.click("#mOk"); p.wait_for_timeout(1000)
        ok("C7 🗑 borra la marca", len((db(p, f"teachers/{u}/setx/{cid}") or {})["marcas"]) == 10)
        v_ed = axe(p, "#pCl")

        # ---------- D. 📍 Etiqueta en la pizarra ----------
        p.click("#clPlay"); p.wait_for_selector("#clpBoard .tb-mp"); p.wait_for_timeout(700)
        box = p.locator("#clpBoard").bounding_box(); pb = p.locator("#clpBoard .tb-pic").bounding_box()
        inside = pb["x"] >= box["x"] - 1 and pb["y"] >= box["y"] - 1 and pb["x"] + pb["width"] <= box["x"] + box["width"] + 1 and pb["y"] + pb["height"] <= box["y"] + box["height"] + 1
        fits = abs(pb["width"] - box["width"]) < 2 or abs(pb["height"] - box["height"]) < 2
        pins_ok = p.evaluate("() => { const r = document.querySelector('#clpBoard .tb-pic').getBoundingClientRect(); return [...document.querySelectorAll('#clpBoard .tb-mp')].every(e => { const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }); }")
        font = p.evaluate("parseFloat(getComputedStyle(document.querySelector('#clpBoard')).getPropertyValue('--tbf'))")
        ok("D1 ACEPTACIÓN 1920 × 1080: el mapa entero se ajusta a la pantalla (16:9, sin barras ni recorte), 10 marcas sobre él, letra ≥ 16 px", inside and fits and abs(pb["width"] / pb["height"] - 16 / 9) < .02 and p.locator("#clpBoard .tb-mp").count() == 10 and pins_ok and font >= 16, (pb, box, font))
        p1 = p.locator("#clpBoard .tb-mp[data-m='0']").bounding_box()
        ok("D2 cada marca en su sitio de la imagen (Madrid en 29,2 %, 29,6 %)", abs((p1["x"] + p1["width"] / 2 - pb["x"]) / pb["width"] * 100 - 29.2) < 1 and abs((p1["y"] + p1["height"] / 2 - pb["y"]) / pb["height"] * 100 - 29.6) < 1)
        v_play = axe(p, ".clhud")
        p.locator("#clpBoard .tb-mp[data-m='0']").click(); p.wait_for_selector("#clpBoard .tb-mpanel")
        zc = p.evaluate("""() => { const z = document.querySelector('.tb-mzoom'), cs = getComputedStyle(z), r = z.getBoundingClientRect(), pic = document.querySelector('#clpBoard .tb-pic').getBoundingClientRect();
          const [bx] = cs.backgroundSize.split(' ').map(parseFloat), [px, py] = cs.backgroundPosition.split(' ').map(parseFloat); return { cx: (r.width / 2 - px) / bx * 100, cy: (r.height / 2 - py) / (bx * pic.height / pic.width) * 100 }; }""")
        pisa = p.evaluate("(() => { const x = document.querySelector('#clpBoard .tb-mpanel [data-x]').getBoundingClientRect(); return [...document.querySelectorAll('#clpBoard .tb-mob')].filter(b => { const r = b.getBoundingClientRect(); return r.left < x.right && r.right > x.left && r.top < x.bottom && r.bottom > x.top; }).map(b => b.innerText); })()")
        ok("M · la ✕ no tapa ningún nombre (v0.42-b1.2)", not pisa, pisa)
        ops = p.eval_on_selector_all("#clpBoard .tb-mob", "b => b.map(x => x.innerText.trim())")
        ok("D3 tocar la marca → zona ampliada con la marca en el centro + las 10 tarjetas en botones grandes", abs(zc["cx"] - 29.2) < 1 and abs(zc["cy"] - 29.6) < 1 and sorted(ops) == sorted(c for c, _, _ in CIUDADES), (zc, ops))
        p.locator("#clpBoard .tb-mob", has_text="Sevilla").click(); p.wait_for_timeout(400)
        ok("D4 elegir mal: la marca se pone roja y cuenta «✘ 1»", p.locator("#clpBoard .tb-mp.bad[data-m='0']").count() == 1 and "✘ 1" in cnt(p) and "0/10" in cnt(p), cnt(p))
        etiqueta(p, 0, "Madrid")
        ok("D5 elegir bien: verde con su nombre y «1/10»", p.locator("#clpBoard .tb-mp.ok.lab[data-m='0']").count() == 1 and "Madrid" in p.inner_text("#clpBoard .tb-mp[data-m='0']") and "1/10" in cnt(p), cnt(p))
        p.locator("#clpBoard .tb-mp[data-m='1']").click(); p.wait_for_selector("#clpBoard .tb-mpanel")
        ops2 = p.eval_on_selector_all("#clpBoard .tb-mob", "b => b.map(x => x.innerText.trim())"); p.locator("#clpBoard .tb-mpanel [data-x]").click(); p.wait_for_timeout(200)
        ok("D6 al momento, las ya resueltas no salen como opción (9 tarjetas)", len(ops2) == 9 and "Madrid" not in ops2, ops2)
        for i, (c, _, _) in enumerate(CIUDADES[1:], 1): etiqueta(p, i, c)
        p.wait_for_timeout(1200)
        ok("D7 las 10 bien → final: 10/10, ✘ 1 y «fallos por marca» con «📍 1 · Madrid»", fin(p) and "10/10" in p.inner_text("#clpOver") and "📍 1 · Madrid" in p.inner_text("#clpOver"), p.inner_text("#clpOver")[:200])
        p.click("#clfRe"); p.wait_for_timeout(500); cfg(p, corr="final")
        ok("D8 «✔ al final» (⚙): aparece ✔ y las marcas vuelven a estar sin resolver", vis(p, "#clpCheck") and "0/10" in cnt(p) and not p.locator("#clpBoard .tb-mp.ok").count())
        for i, (c, _, _) in enumerate(CIUDADES): etiqueta(p, i, "Bilbao" if i == 3 else "Sevilla" if i == 4 else c)
        ok("D9 al final, elegir solo pone la etiqueta (sin verde ni rojo)", p.locator("#clpBoard .tb-mp.lab").count() == 10 and not p.locator("#clpBoard .tb-mp.ok, #clpBoard .tb-mp.bad").count())
        p.click("#clpCheck"); p.wait_for_timeout(400)
        ok("D10 ✔: 8 verdes y 2 rojas (Sevilla ↔ Bilbao cambiadas), sin terminar", p.locator("#clpBoard .tb-mp.ok").count() == 8 and p.locator("#clpBoard .tb-mp.bad").count() == 2 and not fin(p) and "8/10" in cnt(p), cnt(p))
        etiqueta(p, 3, "Sevilla"); etiqueta(p, 4, "Bilbao"); p.click("#clpCheck"); p.wait_for_timeout(1300)
        ok("D11 se corrigen y ✔ → final 10/10", fin(p) and "10/10" in p.inner_text("#clpOver"))
        close_play(p)
        p.select_option("[data-opts=opciones]", "color"); p.wait_for_timeout(900); p.click("#clPlay"); p.wait_for_selector("#clpBoard .tb-mp"); p.wait_for_timeout(500)
        p.locator("#clpBoard .tb-mp[data-m='9']").click(); p.wait_for_selector("#clpBoard .tb-mpanel"); o9 = sorted(p.eval_on_selector_all("#clpBoard .tb-mob", "b => b.map(x => x.innerText.trim())"))
        ok("D12 «opciones: solo las de su color»: la marca naranja ofrece solo las 2 naranjas (Vigo, Palma)", o9 == ["Palma", "Vigo"], o9)
        close_play(p)
        p.set_viewport_size({"width": 1280, "height": 800}); p.click("#clPlay"); p.wait_for_selector("#clpBoard .tb-mp"); p.wait_for_timeout(600)
        box = p.locator("#clpBoard").bounding_box(); pb = p.locator("#clpBoard .tb-pic").bounding_box()
        ok("D13 a 1280 × 800: el mapa entero cabe (ajustado al ancho) y las marcas siguen en su sitio", pb["x"] >= box["x"] - 1 and pb["x"] + pb["width"] <= box["x"] + box["width"] + 1 and pb["y"] + pb["height"] <= box["y"] + box["height"] + 1 and abs(pb["width"] - box["width"]) < 2 and p.locator("#clpBoard .tb-mp").count() == 10, (pb, box))
        close_play(p); p.set_viewport_size({"width": 1920, "height": 1080}); p.wait_for_timeout(300)

        # ---------- E. 📍 ¿Dónde está? ----------
        p.select_option("[data-opts=modo]", "donde"); p.wait_for_timeout(600); p.locator("[data-opt=ayuda]").check(); p.select_option("[data-opts=orden]", "fijo"); p.wait_for_timeout(300)
        p.locator("[data-mrow='0'] [data-casx]").click(); p.wait_for_timeout(200); p.locator("[data-mrow='0'] [data-casm=tts]").click(); p.wait_for_timeout(200)
        p.locator("[data-mrow='0'] [data-castx]").fill("Madrid"); p.wait_for_timeout(1000)
        p.click("#clPlay"); p.wait_for_selector("#clpBoard .tb-busca"); p.wait_for_timeout(900)
        ok("E1 ¿Dónde está?: la tarjeta buscada arriba (1/10) y los 10 círculos de ayuda", p.locator("#clpBoard .tb-mc.help").count() == 10 and "1/10" in p.inner_text("#clpBoard .tb-busca"), p.inner_text("#clpBoard .tb-busca"))
        spk = p.evaluate("window.__spk.map(s => s.t)")
        ok("E2 el «texto para leer» (Madrid) lo lee la voz al salir", "Madrid" in spk, spk)
        X, Y = pic_xy(p, "#clpBoard .tb-pic", 70, 85); p.mouse.click(X, Y); p.wait_for_timeout(400)
        ok("E3 tocar lejos: ✘ en el sitio tocado, «✘ 1» y sigue la misma tarjeta", p.locator("#clpBoard .tb-mg.bad").count() == 1 and "✘ 1" in cnt(p) and "1/10" in p.inner_text("#clpBoard .tb-busca"), cnt(p))
        X, Y = pic_xy(p, "#clpBoard .tb-pic", 700 / 24 + 2, 400 / 13.5 + 1.5); p.mouse.click(X, Y); p.wait_for_timeout(500)
        ok("E4 tocar cerca de su sitio (dentro de la zona): verde con su nombre, «1/10» y sale la siguiente (Barcelona)", p.locator("#clpBoard .tb-mc.ok").count() == 1 and "1/10" in cnt(p) and "Barcelona" in p.inner_text("#clpBoard .tb-busca"), (cnt(p), p.inner_text("#clpBoard .tb-busca")))
        M = (db(p, f"teachers/{u}/setx/{cid}") or {})["marcas"]
        for m in M[1:]: X, Y = pic_xy(p, "#clpBoard .tb-pic", m["x"], m["y"]); p.mouse.click(X, Y); p.wait_for_timeout(300)
        p.wait_for_timeout(1000)
        ok("E5 las 10 encontradas → final 10/10", fin(p) and "10/10" in p.inner_text("#clpOver"))
        p.click("#clfRe"); p.wait_for_timeout(500); cfg(p, corr="final")
        for i, m in enumerate(M): X, Y = pic_xy(p, "#clpBoard .tb-pic", (8 if i in (2, 5) else m["x"]), (8 if i in (2, 5) else m["y"])); p.mouse.click(X, Y); p.wait_for_timeout(200)
        ok("E6 «✔ al final»: cada toque se apunta (10 puntos azules) sin decir si está bien", p.locator("#clpBoard .tb-mg").count() == 10 and not p.locator("#clpBoard .tb-mc.ok").count())
        p.click("#clpCheck"); p.wait_for_timeout(400)
        ok("E7 ✔: 8 bien (verdes), 2 mal (✘) y sin terminar", p.locator("#clpBoard .tb-mc.ok").count() == 8 and p.locator("#clpBoard .tb-mg.bad").count() == 2 and not fin(p) and "8/10" in cnt(p), cnt(p))
        p.wait_for_timeout(1800); busca = p.inner_text("#clpBoard .tb-busca")
        ok("E8 las 2 mal vuelven a salir (Valencia)", "Valencia" in busca, busca)
        for i in (2, 5): X, Y = pic_xy(p, "#clpBoard .tb-pic", M[i]["x"], M[i]["y"]); p.mouse.click(X, Y); p.wait_for_timeout(200)
        p.click("#clpCheck"); p.wait_for_timeout(1300)
        ok("E9 se buscan otra vez y ✔ → final 10/10", fin(p) and "10/10" in p.inner_text("#clpOver"))
        close_play(p)

        # ---------- F. 🖼 Puzle de preguntas ----------
        p.click("#clBack"); p.wait_for_timeout(400); p.click("#clNew"); p.locator("[data-clt=puzle]").click(); p.wait_for_selector("#clEdT"); p.fill("#clEdT", "Capitales"); p.wait_for_timeout(800)
        fondo_upload(p, "/tmp/vdm-lamina.png"); pid = cl_by(p, u, "Capitales")
        pegar(p, "\n".join(f"{q} ; {a} ; {' ; '.join(w)}" for q, a, w in PREG) + "\n" + "\n".join(("V: " if v else "F: ") + f for f, v in VF))
        p.fill("#clGuessA", "un círculo azul | círculo"); p.wait_for_timeout(1100)
        x = db(p, f"teachers/{u}/setx/{pid}") or {}; Q = x.get("preguntas") or []
        grid = p.locator("#clPic .clpzgrid span").count()
        ok("F1 editor: 12 preguntas pegadas (10 de elegir con sus incorrectas, 2 V/F), rejilla automática de 12 casillas sobre la imagen y «¿Qué es?»", len(Q) == 12 and sum(1 for q in Q if q["tipo"] == "elegir" and len(q.get("incorrectas", [])) == 2) == 10 and sum(1 for q in Q if q["tipo"] == "vf") == 2 and grid == 12 and x.get("adivina", "").startswith("un círculo") and "Lista para jugar: 12" in p.inner_text("#clMiss"), (len(Q), grid, p.inner_text("#clMiss")))
        p.locator("[data-q='11'] [data-qt]").select_option("escribe"); p.wait_for_timeout(300); p.locator("[data-q='11'] [data-qf=texto]").fill("¿Cómo se dice «koer»?"); p.locator("[data-q='11'] [data-qf=val]").fill("perro | el perro"); p.wait_for_timeout(1000)
        q11 = (db(p, f"teachers/{u}/setx/{pid}") or {})["preguntas"][11]
        ok("F2 cambiar una pregunta a ⌨ Respuesta y escribir sus válidas", q11["tipo"] == "escribe" and q11.get("correcta") == ["perro", "el perro"], q11)
        p.click("#clAddQ"); p.wait_for_timeout(400)
        ok("F3 una pregunta a medias se avisa («no saldrá») y no bloquea ▶", "incompleta" in p.inner_text("#pCl") and not p.locator("#clPlay[disabled]").count())
        p.locator("[data-qdel='12']").click(); p.wait_for_timeout(200); p.locator("#modal.on #mOk").count() and p.click("#mOk"); p.wait_for_timeout(900)
        p.click("#clPlay"); p.wait_for_selector("#clpBoard .tb-pz"); p.wait_for_timeout(600); cfg(p, eq="2")
        tiles = p.locator("#clpBoard .tb-pz").count(); pb = p.locator("#clpBoard .tb-pic").bounding_box()
        cover = p.evaluate("() => { const r = document.querySelector('#clpBoard .tb-pic').getBoundingClientRect(); let a = 0; document.querySelectorAll('#clpBoard .tb-pz').forEach(e => { const b = e.getBoundingClientRect(); a += b.width * b.height; }); return a / (r.width * r.height); }")
        ok("F4 en la pizarra: 12 casillas numeradas tapan toda la imagen; botón «💡 ¿Qué es?»; sin ✔ ni 🔀", tiles == 12 and abs(cover - 1) < .02 and vis(p, "#clpBoard .tb-guess") and not vis(p, "#clpCheck") and not vis(p, "#clpMix"), (tiles, cover))
        ans = {q: a for q, a, _ in PREG}; SZ = []; MAN = []
        def answer(k, right=True, only=None):
            p.locator(f"#clpBoard .tb-pz[data-k='{k}']").click(); p.wait_for_selector(".clq .clqbody .vqbox, .clq .clqbody .vqopts, .clq .clqbody button", timeout=6000); p.wait_for_timeout(250)
            txt = p.inner_text(".clq .clqbody"); SZ.append(p.evaluate("() => parseFloat(getComputedStyle(document.querySelector('.clq .clqbody')).fontSize)"))
            kind = "escribe" if "koer" in txt else "vf" if p.locator(".clq [data-vqvf]").count() else "elegir"
            if only is not None and kind not in only: p.locator(".clq [data-qx]").click(); p.wait_for_timeout(250); return None          # ✕: no cuenta
            if "koer" in txt: MAN.append(p.locator(".clq [data-qok]").count() == 2 and not p.locator(".clq .clqbody input").count())
            if "koer" in txt: p.locator(".clq [data-qok='%s']" % ("1" if right else "0")).click(); return "escribe"
            if p.locator(".clq [data-vqvf]").count():
                v = next((vv for f, vv in VF if f in txt), True); want = v if right else (not v)
                p.locator(".clq [data-vqvf='%s']" % ("true" if want else "false")).click(); return "vf"
            a = next((aa for q, aa in ans.items() if q in txt), None)
            btn = p.locator(".clq button[data-vqo]", has_text=re.compile(("^" + re.escape(a) + "$") if right else ("^(?!" + re.escape(a or "") + "$).+")))
            btn.first.click(); return "elegir"
        k0 = 0; r0 = answer(k0, True); p.wait_for_timeout(1300)
        ok("F6 la pregunta sale en grande, encima de la imagen (letra ≥ 18 px en 1920)", SZ and SZ[0] >= 18, SZ)
        eq = p.inner_text("#clpTurn")
        ok("F5 acertar: la casilla se destapa (11 tapadas), +1 para los Rojos y el turno pasa a los Azules", p.locator("#clpBoard .tb-pz").count() == 11 and "Rojos 1" in eq.replace("\n", " ") and p.locator("#clpTurn .cleq.on").inner_text().startswith("Azules") and "1/12" in cnt(p), (eq, cnt(p)))

        r1 = answer(1, False); p.wait_for_timeout(2600)
        ok("F7 fallar («la casilla vuelve a salir»): sigue tapada, Azules 0, «✘ 1»", p.locator("#clpBoard .tb-pz[data-k='1']:not(.lost)").count() == 1 and "Azules 0" in p.inner_text("#clpTurn").replace("\n", " ") and "✘ 1" in cnt(p), (p.inner_text("#clpTurn"), cnt(p)))
        p.locator("#clpBoard .tb-pz[data-k='2']").click(); p.wait_for_selector(".clq"); p.locator(".clq [data-qx]").click(); p.wait_for_timeout(400)
        ok("F8 ✕ sin contestar: no cuenta (1/12, ✘ 1) y el turno no pasa", "1/12" in cnt(p) and "✘ 1" in cnt(p) and p.locator("#clpTurn .cleq.on").inner_text().startswith("Rojos"), (cnt(p), p.inner_text("#clpTurn")))
        kinds = [r0, r1]; seen = {r0, r1}      # v0.41-b1: las dos primeras salen al azar (si una era la V/F o la ⌨, antes no se contaba y fallaba sin motivo)
        for k in range(1, 12):
            if p.locator(f"#clpBoard .tb-pz[data-k='{k}']").count() == 0: continue
            r = answer(k, True, only={"elegir", "escribe", "vf"} - seen); p.wait_for_selector(".clq", state="detached"); p.wait_for_timeout(500)
            if r: kinds.append(r); seen.add(r)
            if {"elegir", "escribe", "vf"} <= seen: break
        ok("F9 en la pizarra, ⌨ Respuesta la marca el profesor (✔ Bien / ✘ Mal, sin casilla); elegir y V/F se tocan", "elegir" in kinds and "vf" in kinds and MAN and all(MAN), (kinds, MAN))
        p.wait_for_selector(".clq", state="detached"); p.wait_for_timeout(300)
        p.locator("#clpBoard .tb-guess").click(); p.wait_for_selector("#clgI"); p.fill("#clgI", "un cuadrado"); p.click("#clgOk"); p.wait_for_timeout(1700)
        ok("F10 «💡 ¿Qué es?» mal: «No es eso», sigue el juego", not fin(p) and p.locator("#clpBoard .tb-pz").count() > 0)
        pts = lambda: {e.split(" ")[0]: int(e.split(" ")[-1]) for e in p.eval_on_selector_all("#clpTurn .cleq", "L => L.map(e => e.innerText.replace(/\\s+/g, ' ').trim())")}
        cur = p.locator("#clpTurn .cleq.on").inner_text().split()[0]; before = pts()
        p.locator("#clpBoard .tb-guess").click(); p.wait_for_selector("#clgYes"); p.click("#clgYes"); p.wait_for_timeout(1900)
        after = {e.split()[0]: int(e.split()[-1]) for e in p.eval_on_selector_all("#clpOver .clpodi", "L => L.map(e => e.querySelector('b').innerText + ' ' + e.querySelector('em').innerText)")}
        ok("F11 «✔ Lo han adivinado»: +3 al equipo que tenía el turno, la imagen entera y final con podio y «¡Adivinado! +3»", fin(p) and not p.locator("#clpBoard .tb-pz:not(.open)").count() and "Adivinado" in p.inner_text("#clpOver") and after.get(cur) == before.get(cur, 0) + 3, (cur, before, after))
        close_play(p)
        p.select_option("[data-opts=fallo]", "tapada"); p.wait_for_timeout(900); p.click("#clPlay"); p.wait_for_selector("#clpBoard .tb-pz"); p.wait_for_timeout(500)
        answer(0, False); p.wait_for_timeout(2600)
        ok("F12 «la casilla se queda tapada ✘»: la fallada queda ✘ y ya no se puede tocar", p.locator("#clpBoard .tb-pz.lost[data-k='0']").count() == 1 and "✘" in p.inner_text("#clpBoard .tb-pz[data-k='0']"))
        for k in range(1, 12): answer(k, True); p.wait_for_timeout(1200)
        p.wait_for_timeout(1200)
        ok("F13 con todas resueltas (11 destapadas + 1 ✘) termina: 11/12 y la imagen entera", fin(p) and "11/12" in p.inner_text("#clpOver") and not p.locator("#clpBoard .tb-pz:not(.open)").count(), p.inner_text("#clpOver")[:120])
        close_play(p)
        hist = p.evaluate("""async (x) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:500px'; document.body.append(d);
          const api = TABLERO.montar(d, { tipo: 'puzle', x }, { destapadas: [0, 1, 2], semilla: 7 }); await new Promise(r => setTimeout(r, 700)); const st = api.estado(); const n = d.querySelectorAll('.tb-pz').length; api.destruir(); d.remove(); return { st, n }; }""", x)
        ok("F14 Historia: TABLERO.montar con «destapadas» [0, 1, 2] = 3 casillas ya abiertas y el estado las devuelve", hist["n"] == 9 and hist["st"]["destapadas"] == [0, 1, 2] and hist["st"]["total"] == 12, hist)

        # ---------- G. 👤 Individual en un móvil ----------
        if vis(p, "#clBack"): p.click("#clBack"); p.wait_for_timeout(500)
        for name, aid in (("Capitales", pid), ("Ciudades de España", cid)):
            go_cl(p) if not vis(p, "#clList") else None
            card = p.locator("#clList .s14card", has=p.locator(".bname", has_text=re.compile("^" + name + "$"))).first
            card.locator("[data-shw]").click(); p.wait_for_selector("#clIndGo"); p.click("#clIndGo"); p.wait_for_selector("#clIndCode"); code = p.inner_text("#clIndCode").strip()
            p.locator("#mbox [data-close]").last.click(); p.wait_for_timeout(300)
            pub = db(p, f"pub/fc/{code}") or {}
            if aid == pid: pcode, ppub = code, pub
            else: mcode, mpub = code, pub
        ok("G1 👤 copia en pub/fc (kind «cl») con la imagen de fondo dentro (y las preguntas del Puzle)", ppub.get("kind") == "cl" and ppub["x"].get("fondo") in (ppub.get("imgs") or {}) and len(ppub["x"].get("preguntas") or []) == 12 and mpub["x"].get("fondo") in (mpub.get("imgs") or {}), (list((ppub.get("imgs") or {}).keys()), ppub.get("kind")))
        snap = json.dumps(p.evaluate(T.DB), sort_keys=True)
        mctx = b.new_context(viewport={"width": 390, "height": 800}, has_touch=True, is_mobile=True); s = mctx.new_page(); s.set_default_timeout(12000)
        s.on("pageerror", lambda e: errs.append("móvil " + str(e))); s.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        s.goto(URL); s.evaluate("(d) => localStorage.setItem('vdmDemoDB', d)", snap); s.goto(URL + "?fc=" + pcode); s.wait_for_selector("#clIndStart"); s.click("#clIndStart"); s.wait_for_selector("#clpBoard .tb-pz"); s.wait_for_timeout(600)
        pbm = s.locator("#clpBoard .tb-pic").bounding_box()
        ok("G2 móvil 390 px: el Puzle cabe en la pantalla con sus 12 casillas", pbm["x"] >= -1 and pbm["x"] + pbm["width"] <= 391 and s.locator("#clpBoard .tb-pz").count() == 12, pbm)
        s.locator("#clpBoard .tb-pz[data-k='0']").tap(); s.wait_for_selector(".clq .clqbody"); s.wait_for_timeout(300); txt = s.inner_text(".clq .clqbody")
        if s.locator(".clq #vqIn, .clq input").count() and "koer" in txt: s.locator(".clq input").first.fill("perro"); s.keyboard.press("Enter")
        elif s.locator(".clq [data-vqvf]").count(): s.locator(".clq [data-vqvf='%s']" % ("true" if next((v for f, v in VF if f in txt), True) else "false")).tap()
        else: s.locator(".clq button[data-vqo]", has_text=re.compile("^" + re.escape(next(a for q, a in ans.items() if q in txt)) + "$")).first.tap()
        s.wait_for_timeout(1500)
        ok("G3 en el móvil la pregunta se contesta (también ⌨) y acertar destapa la casilla", s.locator("#clpBoard .tb-pz").count() == 11 and "1/12" in s.inner_text("#clpCnt"), (txt[:80], s.inner_text("#clpCnt")))
        s.evaluate("CL.cerrar()"); s.goto(URL + "?fc=" + mcode); s.wait_for_selector("#clIndStart"); s.click("#clIndStart"); s.wait_for_selector("#clpBoard .tb-busca"); s.wait_for_timeout(800)
        M = mpub["x"]["marcas"]; bbm = s.locator("#clpBoard .tb-pic").bounding_box(); s.mouse.click(bbm["x"] + M[0]["x"] / 100 * bbm["width"], bbm["y"] + M[0]["y"] / 100 * bbm["height"]); s.wait_for_timeout(500)
        ok("G4 📍 ¿Dónde está? en el móvil: tocar el sitio acierta", "1/10" in s.inner_text("#clpCnt"), s.inner_text("#clpCnt"))
        ok("G5 jugar en el móvil no escribe nada en la base (byte a byte)", json.dumps(s.evaluate(T.DB), sort_keys=True) == snap)
        mctx.close()

        # ---------- H. P1 ----------
        def add_set(d):
            t = d["teachers"][u]; t.setdefault("sets", {})["sP"] = {"motor": "q", "creacion": "manual", "titulo": "Capitales de Europa", "tipo": "elegir", "tiempo": 20, "n": 6, "nx": 6, "portada": fid, "carpeta": "", "createdAt": 1, "updatedAt": 1}
            t.setdefault("setq", {})["sP"] = {f"q{i}": {"tipo": "elegir", "texto": q, "correcta": [a], "incorrectas": w, "pos": i} for i, (q, a, w) in enumerate(PREG[:6])}
            t["sets"]["sD"] = {"motor": "ex", "creacion": "diagrama", "titulo": "Diagrama del mapa", "n": 3, "carpeta": "", "createdAt": 1, "updatedAt": 1}
            t.setdefault("setx", {})["sD"] = {"tpl": "diagrama", "name": "Diagrama del mapa", "diag": {"img": fid, "pins": [{"x": 20, "y": 30, "t": "norte"}, {"x": 60, "y": 70, "t": "sur"}, {"x": 80, "y": 40, "t": "este"}]}}
        write_db(p, add_set); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1200)
        n_sets = len(db(p, f"teachers/{u}/sets") or {})
        T.nav(p, "banks", "Sets"); p.locator(".s14card", has=p.locator(".bname", has_text="Capitales de Europa")).first.locator("[data-splay]").click(); p.wait_for_selector("[data-clk]", timeout=10000); p.wait_for_timeout(400)
        row = p.inner_text("#mbox") if vis(p, "#mbox") else p.inner_text("body")
        ok("H1 ▶ Jugar de un set con portada: en la fila 🧲 sale «🖼 Puzle de preguntas» (6) y 📍 Marcas no, con el motivo", p.locator("[data-clk=puzle]").count() == 1 and p.locator("[data-clk=marcas]").count() == 0 and p.locator("[data-clno=marcas]").count() == 1 and "marcas en una imagen" in (p.text_content("[data-clno=marcas]") or ""), row[:300])
        p.locator("[data-clk=puzle]").click(); p.wait_for_selector("#clpBoard .tb-pz"); p.wait_for_timeout(600)
        ok("H2 se juega en memoria con la portada de imagen (6 casillas) y no se crea nada", p.locator("#clpBoard .tb-pz").count() == 6 and len(db(p, f"teachers/{u}/sets") or {}) == n_sets)
        close_play(p); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1200); T.nav(p, "banks", "Sets")          # ⋯ del set, en la lista de Sets
        p.evaluate("() => { CL.fromSet('sP'); }"); p.wait_for_selector("[data-clfrom=marcas]")
        ok("H3 ⋯ «🧲 Crear actividad de clase»: 📍 Marcas y 🖼 Puzle se pueden crear (el editor pide luego el sitio)", p.locator("[data-clfrom=marcas]:not([disabled])").count() == 1 and p.locator("[data-clfrom=puzle]:not([disabled])").count() == 1)
        p.locator("[data-clfrom=marcas]").click(); p.wait_for_selector("#clEdT"); p.wait_for_timeout(1200)
        ok("H4 → editor de 📍 con 6 marcas sin colocar (las respuestas del set)", p.locator("[data-mrow].unpl").count() == 6, p.locator("[data-mrow]").count())
        p.click("#clBack"); p.wait_for_timeout(400); p.click("#clNew"); p.locator("[data-clt=marcas]").click(); p.wait_for_selector("#clEdT"); p.fill("#clEdT", "Puntos"); p.wait_for_timeout(800)
        p.click("#clImpD"); p.wait_for_selector("#clPkS"); p.select_option("#clPkS", "sD"); p.click("#clPkOk"); p.wait_for_timeout(1200)
        did = cl_by(p, u, "Puntos"); xd = db(p, f"teachers/{u}/setx/{did}") or {}; MD = xd.get("marcas") or []
        ok("H5 «📍 Diagrama» importa la imagen y las 3 chinchetas en el mismo sitio, con su texto", xd.get("fondo") == fid and [(m["x"], m["y"], m["c"]["t"]) for m in MD] == [(20, 30, "norte"), (60, 70, "sur"), (80, 40, "este")] and p.locator("#clPic .clpin").count() == 3, MD)
        p.click("#clBack"); p.wait_for_timeout(400)
        p.evaluate(f"() => {{ CL.toSet('{pid}'); }}"); p.wait_for_timeout(1000)
        ns = [v for k, v in (db(p, f"teachers/{u}/sets") or {}).items() if v.get("motor") == "q" and v.get("titulo") == "Capitales" and v.get("createdAt", 0) > 1e12]
        if vis(p, "#mbox"): p.keyboard.press("Escape"); p.wait_for_timeout(200)
        ok("H6 ⋯ «🎮 Crear set» de un Puzle: set con sus 12 preguntas", len(ns) == 1 and ns[0].get("n", 0) + ns[0].get("nx", 0) >= 12, ns)

        # ---------- I. estonio, axe, errores ----------
        p.select_option("#lang", "et"); p.wait_for_timeout(500); go_cl(p); p.click("#clNew"); p.wait_for_selector("[data-clt]"); txt = p.inner_text("#mbox")
        ok("I1 textos en estonio: «Märgid pildil», «Küsimuste pusle»", "Märgid pildil" in txt and "Küsimuste pusle" in txt, txt[:200])
        p.keyboard.press("Escape")
        ok("I2 axe sin fallos graves (editor de 📍 y barra de la pizarra)", not v_ed and not v_play, (v_ed, v_play))
        b.close()

if __name__ == "__main__":
    w = sys.argv[1] if len(sys.argv) > 1 else "all"
    if w in ("a", "all"): run_a()
    if w in ("b", "all"): run_b()
    ok("sin errores de página", not errs, errs[:5])
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas")
    sys.exit(0 if n == len(res) else 1)
