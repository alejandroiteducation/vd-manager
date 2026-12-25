"""Fase 13.0 · ✂ Encuadre de imágenes y banderas nuevas (modo demo). python3 test-13-0-frame.py [d|m|all]
   E. Subir: Original por defecto (no se corta nada) · «Marco para todas» · ✂ Encuadre (marco, ajuste, zoom, arrastrar, fondo, automático) · se guarda el original.
   R. Reencuadrar una imagen guardada (desde el original) · imagen antigua sin original (aviso y pasa a tener original) · 🔁 Sustituir (mismo id y nombre).
   A. 37 banderas (las 7 nuevas cargan) en el selector de avatar."""
import sys, os, json, time, tempfile, traceback
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
from PIL import Image, ImageDraw
URL = os.environ.get("VDM_URL", "http://localhost:8765/index.html")
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
DB = "JSON.parse(localStorage.getItem('vdmDemoDB')||'{}')"
def me(p): return p.evaluate(f"(() => {{ const d = {DB}; const u = JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; return (d.teachers || {{}})[u] || {{}}; }})()")
def img_by(p, name): return next(((k, m) for k, m in (me(p).get("images") or {}).items() if m.get("name") == name), (None, {}))
def vis(p, sel):
    try: return p.locator(sel).first.is_visible()
    except Exception: return False
def nav(p, k, label):
    if k in ("vlib", "cl", "banks", "vid") and not p.locator(f"[data-nav={k}]:visible").count() and p.locator("[data-nav=mat]:visible").count(): p.locator("[data-nav=mat]:visible").first.click(); p.wait_for_timeout(300)      # v0.44-b1 (R4): en el móvil están dentro de «Material»
    if p.locator(f"[data-nav={k}]:visible").count(): p.locator(f"[data-nav={k}]:visible").first.click()
    else: p.locator("[data-nav=more]:visible").first.click(); p.wait_for_timeout(250); p.locator("#menu button[data-i]", has_text=label).first.click()
    p.wait_for_timeout(450)
def mkimg(path, w, h):
    im = Image.new("RGB", (w, h), "white"); d = ImageDraw.Draw(im); d.rectangle((0, 0, w // 4, h), fill=(220, 30, 30)); d.rectangle((w * 3 // 4, 0, w, h), fill=(30, 30, 220)); d.ellipse((w // 2 - 60, h // 2 - 60, w // 2 + 60, h // 2 + 60), fill=(20, 160, 60)); im.save(path)
def drag(p, sel, dx, dy):
    bx = p.locator(sel).bounding_box(); x, y = bx["x"] + bx["width"] / 2, bx["y"] + bx["height"] / 2
    p.mouse.move(x, y); p.mouse.down(); p.mouse.move(x + dx / 2, y + dy / 2, steps=4); p.mouse.move(x + dx, y + dy, steps=4); p.mouse.up()

def run(mobile):
    tag = "M" if mobile else "D"; tmp = tempfile.mkdtemp()
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 880}, has_touch=mobile, is_mobile=mobile)
        p = ctx.new_page(); p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "ERR_" not in m.text and "Failed to load" not in m.text else None)
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(500)
        # imagen antigua (anterior a la 13.0): cuadrada, sin original ni encuadre
        sq = os.path.join(tmp, "viejo.png"); mkimg(sq, 400, 400)
        import base64; data = "data:image/png;base64," + base64.b64encode(open(sq, "rb").read()).decode()
        p.evaluate("""(d) => { const db = JSON.parse(localStorage.getItem('vdmDemoDB')||'{}'); const u = JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const T = db.teachers[u] = db.teachers[u] || {};
          T.images = T.images || {}; T.imgdata = T.imgdata || {}; T.images.old1 = {name: 'viejo', key: 'viejo', w: 400, h: 400, size: 9000, createdAt: 1}; T.imgdata.old1 = d; localStorage.setItem('vdmDemoDB', JSON.stringify(db)); }""", data)
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(500)
        nav(p, "settings", "Ajustes"); p.locator("#pSet [data-vsub=imgs]").first.click(); p.wait_for_timeout(400)
        # ---------- E. subir ----------
        f1 = os.path.join(tmp, "paisaje.png"); mkimg(f1, 900, 450)
        p.set_input_files("#iFile", f1); p.wait_for_selector("#uFr")
        ok(tag + " E1 revisión: «Marco para todas» = Original (sin recorte) y ✂ Encuadre en cada imagen", p.locator("#uFr").input_value() == "orig" and p.locator("[data-crop]").count() == 1 and "no es cuadrada" not in p.inner_text("#mbox"))
        p.click("[data-crop='0']"); p.wait_for_selector(".frov")
        ok(tag + " E2 editor abierto: Original (marco), ajustes apagados", p.locator(".frov [data-k=ar] .on").inner_text() == "Original" and p.locator(".frov .frfit.off").count() == 3)
        p.click(".frov [data-k=ar] [data-v=sq]"); p.wait_for_timeout(200)
        cw = p.evaluate("[document.querySelector('#frCv').width, document.querySelector('#frCv').height]")
        ok(tag + " E3 Cuadrado: lienzo cuadrado y ajustes activos (Encajar por defecto)", cw[0] == cw[1] and p.locator(".frov .frfit.off").count() == 0 and p.locator(".frov [data-k=fit] .on").inner_text() == "Encajar", cw)
        p.click(".frov [data-k=fit] [data-v=cover]"); p.wait_for_timeout(150)
        px0 = p.evaluate("(() => { const c = document.querySelector('#frCv'); return Array.from(c.getContext('2d').getImageData(4, c.height / 2, 1, 1).data); })()")
        drag(p, "#frCv", 140, 0); p.wait_for_timeout(200)
        px1 = p.evaluate("(() => { const c = document.querySelector('#frCv'); return Array.from(c.getContext('2d').getImageData(4, c.height / 2, 1, 1).data); })()")
        ok(tag + " E4 Rellenar + arrastrar a la derecha: aparece la franja roja de la izquierda", px0[0] > 200 and px0[2] > 200 and px1[0] > 180 and px1[2] < 90, (px0, px1))
        p.locator("#frZ").fill("1.5"); p.wait_for_timeout(150)
        ok(tag + " E5 zoom 150 %", "150 %" in p.inner_text("#frZv"))
        p.click(".frov [data-fx=auto]"); p.wait_for_timeout(150)
        ok(tag + " E6 ↺ Automático vuelve a Original", p.locator(".frov [data-k=ar] .on").inner_text() == "Original")
        p.click(".frov [data-k=ar] [data-v=sq]"); p.click(".frov [data-k=fit] [data-v=cover]"); p.click(".frov [data-k=bg] [data-v=edge]"); p.wait_for_timeout(100)
        p.click("#frOk"); p.wait_for_timeout(300)
        ok(tag + " E7 Aceptar cierra el editor y cambia la miniatura", not vis(p, ".frov") and p.locator(".uprow canvas.frthumb").count() == 1)
        p.click("#uOk"); p.wait_for_timeout(1500)
        k1, m1 = img_by(p, "paisaje")
        ok(tag + " E8 guardada encuadrada: cuadrada, con su encuadre y su original", m1.get("w") == m1.get("h") == 640 and (m1.get("fr") or {}).get("ar") == "sq" and (me(p).get("imgorig") or {}).get(k1, "").startswith("data:image"), m1)
        f2 = os.path.join(tmp, "playa.png"); mkimg(f2, 900, 450)
        p.set_input_files("#iFile", f2); p.wait_for_selector("#uOk"); p.click("#uOk"); p.wait_for_timeout(1500)
        k2, m2 = img_by(p, "playa")
        ok(tag + " E9 por defecto NO se corta: 900×450 → 640×320 (Original)", m2.get("w") == 640 and m2.get("h") == 320 and (m2.get("fr") or {}).get("ar") == "orig", m2)
        f3 = os.path.join(tmp, "a.png"); f4 = os.path.join(tmp, "b.png"); mkimg(f3, 600, 300); mkimg(f4, 300, 600)
        p.set_input_files("#iFile", [f3, f4]); p.wait_for_selector("#uFr"); p.select_option("#uFr", "r169"); p.wait_for_timeout(200); p.click("#uOk"); p.wait_for_timeout(1800)
        ma, mb = img_by(p, "a")[1], img_by(p, "b")[1]
        ok(tag + " E10 «Marco para todas» 16:9 se aplica a todas", (ma.get("fr") or {}).get("ar") == "r169" and (mb.get("fr") or {}).get("ar") == "r169" and abs(ma["w"] / ma["h"] - 16 / 9) < .02, (ma, mb))
        # ---------- R. reencuadrar / sustituir ----------
        p.locator(f"[data-imore='{k2}']").click(); p.wait_for_timeout(200); p.locator("#menu.on button[data-i]", has_text="Encuadre").first.click(); p.wait_for_selector(".frov")
        p.click(".frov [data-k=ar] [data-v=r43]"); p.click("#frOk"); p.wait_for_timeout(1000)
        k2b, m2b = img_by(p, "playa")
        ok(tag + " R1 reencuadrar desde el original: 4:3 (640×480), mismo id, con versión v", k2b == k2 and m2b.get("w") == 640 and m2b.get("h") == 480 and m2b.get("v"), m2b)
        p.locator("[data-imore='old1']").click(); p.wait_for_timeout(200); p.locator("#menu.on button[data-i]", has_text="Encuadre").first.click(); p.wait_for_selector(".frov")
        ok(tag + " R2 imagen antigua: avisa de que no hay copia editable (14.0, AUD-016)", "sin copia editable" in p.inner_text(".frov"))
        p.click(".frov [data-k=ar] [data-v=r169]"); p.click("#frOk"); p.wait_for_timeout(1000)
        mo = (me(p).get("images") or {}).get("old1", {})
        ok(tag + " R3 imagen antigua: se encuadra y pasa a tener original", (mo.get("fr") or {}).get("ar") == "r169" and (me(p).get("imgorig") or {}).get("old1", "").startswith("data:image"), mo)
        f5 = os.path.join(tmp, "nueva.png"); mkimg(f5, 500, 500)
        with p.expect_file_chooser() as fc:
            p.locator(f"[data-imore='{k1}']").click(); p.wait_for_timeout(200); p.locator("#menu.on button[data-i]", has_text="Sustituir").first.click()
        fc.value.set_files(f5); p.wait_for_selector(".frov"); p.click("#frOk"); p.wait_for_timeout(1200)
        k1b, m1b = img_by(p, "paisaje")
        ok(tag + " R4 🔁 Sustituir: mismo id y nombre, imagen nueva (500 → 500×500)", k1b == k1 and m1b.get("w") == 500 and m1b.get("ow") == 500 and m1b.get("v"), m1b)
        p.locator(f"[data-view='{k1}']").click(); p.wait_for_timeout(500)
        ok(tag + " R5 visor: botones ✂ Encuadre y 🔁 Sustituir", vis(p, "#mbox [data-a=fr]") and vis(p, "#mbox [data-a=rep]"))
        p.click("#mbox [data-a=fr]"); p.wait_for_selector(".frov"); p.wait_for_timeout(200)
        p.screenshot(path=f"/tmp/t130_frame_{tag}.png")
        p.keyboard.press("Escape"); p.wait_for_timeout(200)
        ok(tag + " R6 Escape cancela sin tocar nada", not vis(p, ".frov") and img_by(p, "paisaje")[1].get("v") == m1b.get("v"))
        # ---------- A. banderas ----------
        n = p.evaluate("AVATARS.flags.length"); new = ["f-ps", "f-pe", "f-dk", "f-in", "f-ir", "f-un", "f-paz"]
        ok(tag + " A1 37 banderas con las 7 nuevas", n == 37 and all(p.evaluate(f"AVATARS.flags.some(a => a.id === '{i}')") for i in new), n)
        sizes = p.evaluate("(ids) => Promise.all(ids.map(i => new Promise(r => { const im = new Image(); im.onload = () => r([im.naturalWidth, im.naturalHeight]); im.onerror = () => r([0, 0]); im.src = 'avatars/' + i + '.webp'; })))", new)
        ok(tag + " A2 las 7 cargan en cuadrado 160×160", all(s == [160, 160] for s in sizes), sizes)
        ok(tag + " A3 nombres en estonio (ÜRO, Maailmarahu)", p.evaluate("AVATARS.flags.find(a => a.id === 'f-un').et") == "ÜRO" and p.evaluate("AVATARS.flags.find(a => a.id === 'f-paz').et") == "Maailmarahu")
        b.close()

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    try:
        if mode in ("d", "all"): run(False)
        if mode in ("m", "all"): run(True)
    except Exception: traceback.print_exc(); res.append(("excepción", False))
    print("\nErrores de página:", "; ".join(errs[:8]) if errs else "ninguno")
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) and not errs else 1)
