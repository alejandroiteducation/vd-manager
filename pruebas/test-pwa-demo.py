"""PWA (v0.32): manifiesto e iconos, service worker (red primero, funciona sin conexión), botón «Instalar» (Android/Chrome con el evento
   del navegador simulado; iPhone con instrucciones), fila en Ajustes → Preferencias y versión del SW = versión de la app. Modo demo.
   python3 test-pwa-demo.py"""
import os, json, re, traceback
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HERE, "..", "vdmanager"); URL = "http://localhost:8765/index.html"
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))

def files():
    m = json.load(open(os.path.join(APP, "manifest.webmanifest"), encoding="utf-8"))
    ok("F1 manifiesto: nombre, standalone, inicio relativo (sirve en github.io/vd-manager/)", m["name"] == "VD Manager" and m["display"] == "standalone" and m["start_url"] == "./" and m["scope"] == "./")
    sizes = {(i["sizes"], i["purpose"]) for i in m["icons"]}
    ok("F2 iconos 192 y 512 (normal y maskable) y que existan con su tamaño", {("192x192", "any"), ("512x512", "any"), ("512x512", "maskable")} <= sizes and all(Image.open(os.path.join(APP, i["src"])).size == tuple(map(int, i["sizes"].split("x"))) for i in m["icons"]))
    ok("F3 icono de iPhone 180×180", Image.open(os.path.join(APP, "icons/apple-touch-icon.png")).size == (180, 180))
    sw = open(os.path.join(APP, "sw.js"), encoding="utf-8").read(); ix = open(os.path.join(APP, "index.html"), encoding="utf-8").read()
    ok("F4 versión del service worker = versión de la app", re.search(r'VERSION = "([^"]+)"', sw).group(1) == re.search(r'APP_VERSION = "([^"]+)"', ix).group(1))
    ok("F5 el SW no toca Firebase, Google ni YouTube (solo el mismo origen)", "u.origin !== self.location.origin" in sw)
    d = open(os.path.join(APP, "DESPLIEGUE.md"), encoding="utf-8").read(); v = re.search(r'APP_VERSION = "([^"]+)"', ix).group(1)
    ok("F6 DESPLIEGUE.md al día con la versión y con GitHub Desktop", f"«v{v}»" in d and "GitHub Desktop" in d)

def browser():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820}, is_mobile=True, has_touch=True); p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL + "?sw=1"); p.wait_for_selector("#sHome.on")
        p.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.ready.then(() => true)", timeout=10000)
        p.reload(); p.wait_for_selector("#sHome.on"); p.wait_for_timeout(800)
        ok("B1 service worker registrado y controlando la página", p.evaluate("!!navigator.serviceWorker.controller"))
        ok("B2 caché con la página principal", p.evaluate("caches.keys().then(ks => Promise.all(ks.map(k => caches.open(k).then(c => c.match('./index.html'))))).then(a => a.some(Boolean))"))
        ok("B3 manifiesto enlazado en la página", p.evaluate("!!document.querySelector('link[rel=manifest]')") and p.evaluate("fetch('manifest.webmanifest').then(r => r.ok)"))
        ctx.set_offline(True); p.reload(); p.wait_for_timeout(1500)
        ok("B4 sin conexión: la app abre igual (lo último guardado)", p.locator("#sHome").count() == 1 and "VD Manager" in p.inner_text("body"))
        ctx.set_offline(False)
        ok("B5 sin el evento del navegador (Android) el botón «Instalar» no sale", not p.locator("#pwaInstall").is_visible())
        p.evaluate("() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); }"); p.wait_for_timeout(200)
        ok("B6 con el evento: aparece «📲 Instalar la app» en la portada", p.locator("#pwaInstall").is_visible() and "Instalar" in p.inner_text("#pwaInstall"))
        p.click("#pwaInstall"); p.wait_for_timeout(300)
        ok("B7 tocarlo abre el diálogo de instalación del navegador", p.evaluate("!!window.__prompted"))
        b.close()
        # iPhone: no hay evento; instrucciones de Safari
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820}, is_mobile=True, has_touch=True, user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"); p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(str(e))); p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#sHome.on"); p.wait_for_timeout(300)
        ok("B8 iPhone: el botón sale y explica «Compartir → Añadir a pantalla de inicio»", p.locator("#pwaInstall").is_visible() and (p.click("#pwaInstall") or True) and "pantalla de inicio" in p.inner_text("#modal.on"))
        b.close()
        # profesor: Ajustes → Preferencias
        b = pw.chromium.launch(args=["--no-sandbox"]); ctx = b.new_context(viewport={"width": 1366, "height": 880}); p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(str(e))); p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(500)
        p.locator("[data-nav=settings]:visible").first.click(); p.wait_for_timeout(300); p.locator("[data-vsub='prefs']:visible").first.click(); p.wait_for_timeout(400)
        ok("B9 Ajustes → Preferencias: «App en el móvil o el ordenador» con el botón", "App en el móvil" in p.inner_text("#s_prefs") and p.locator("#pwaInstall2").count() == 1)
        b.close()

for f in (files, browser):
    try: f()
    except Exception as e: traceback.print_exc(limit=2); res.append(("EXC " + str(e)[:160], False))
print("\nErrores de página:", errs if errs else "ninguno")
print(f"\n{sum(1 for _, r in res if r)}/{len(res)} correctas")
import sys; sys.exit(0 if res and all(r for _, r in res) else 1)   # 13.0: código de salida para GitHub Actions
