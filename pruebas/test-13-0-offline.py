"""Fase 13.0 · sin conexión de verdad. python3 test-13-0-offline.py
   F. La lista SHELL de sw.js tiene TODOS los archivos de la app (si añades uno y no lo pones, falla) y la versión coincide.
   S. Copia REAL (con FIREBASE_CONFIG) en http://localhost:8766/ (gstatic bloqueado = como sin servidor): instalación limpia → caché con toda la app;
      pantalla «Sin conexión»; modo avión → abre igual desde la caché (también con ?pin=…, sin copias por parámetros); al volver la red, se recarga sola.
   N. Copia demo en http://localhost:8765/: barra «Sin conexión» al caerse la red y «Conexión recuperada» al volver."""
import os, re, json, sys, traceback
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.environ.get("VDM_DIR", os.path.join(HERE, "..", "vdmanager"))
URL = os.environ.get("VDM_URL", "http://localhost:8765/index.html"); REAL = os.environ.get("VDM_URL_REAL", "http://localhost:8766/index.html")
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
EXC = {"DESPLIEGUE.md", "database.rules.json", ".nojekyll", ".gitignore", "sw.js", "avatars/LICENCIAS.txt"}
def app_files():
    out = []
    for root, ds, fs in os.walk(APP):
        ds[:] = [d for d in ds if d not in ("pruebas", ".github", ".git")]          # 14.0 (AUD-015): data/ también cuenta
        for f in fs:
            rel = os.path.relpath(os.path.join(root, f), APP).replace(os.sep, "/")
            if rel not in EXC and not rel.endswith(".md"): out.append(rel)
    return sorted(out)
def files():
    sw = open(os.path.join(APP, "sw.js"), encoding="utf-8").read(); ix = open(os.path.join(APP, "index.html"), encoding="utf-8").read()
    shell = json.loads("[" + re.search(r"const SHELL = \[(.*?)\];", sw, re.S).group(1).strip().rstrip(",") + "]")
    have = {s[2:] for s in shell if s != "./"}; need = set(app_files())
    lazy = {s[2:] for s in json.loads("[" + re.search(r"const A_DEMANDA = \[(.*?)\];", sw, re.S).group(1) + "]")}; need -= lazy
    JG46 = ("js/bask-cine.js", "js/bask-son.js", "js/basket.js", "js/jugadas.js", "css/jugadas.css", "i18n/s46.js", "css/sec-jugadas.css", "i18n/s46g.js", "js/sec-jugadas.js", "js/tanda.js", "js/futbol.js", "js/fut-cine.js", "js/fut-son.js", "css/tenis.css", "js/tenis-cine.js", "js/tenis-vista.js")      # v0.46-b3: ⚽, tanda y 🎾
    F19 = {"css/arcade.css", "i18n/s45.js", "js/rondas.js", "js/mercado.js", "js/arcade.js", "js/jugador.js", "js/juegos.js", "css/tabla.css", "i18n/s45t.js", "js/tabla.js", "css/solo.css", "i18n/s45s.js", "js/solo.js"} | {f"avatars/f-{x}.webp" for x in ("kr", "jm", "ke", "gq")}      # v0.45: los juegos nuevos, 📋 Tabla y ▶ Solo, a demanda
    ok("F0 el diccionario existe y no está en SHELL (los alumnos no lo descargan); fuera de SHELL solo van, además, escenarios y letras (v0.44) y los juegos nuevos (v0.45, 🏀 ⚽ 🎾 v0.46)", "data/diccionario.json.gz" in lazy and all(x.startswith(("esc/", "fonts/", "img/bask/", "img/fut/", "img/tenis/")) or x in ("js/trformas.js", "js/verbos-ui.js", "css/verbos-ui.css", "i18n/s44vb.js") or x in F19 or x in JG46 for x in lazy - {"data/diccionario.json.gz"}) and not (lazy & have) and all(os.path.isfile(os.path.join(APP, x)) for x in lazy), lazy)
    ok("F1 SHELL tiene todos los archivos de la app", need <= have, sorted(need - have)[:10])
    ok("F2 SHELL no tiene archivos que no existen", have <= need, sorted(have - need)[:10])
    ok("F3 versión del SW = APP_VERSION", re.search(r'VERSION = "([^"]+)"', sw).group(1) == re.search(r'APP_VERSION = "([^"]+)"', ix).group(1))
    ok("F4 guardado dentro de waitUntil y sin tragarse errores en la instalación", "e.waitUntil(caches.open(CACHE).then(c => c.addAll(" in sw and "e.waitUntil(caches.open(CACHE).then(c => c.put(" in sw and ".catch(() => {})); });" not in sw.split("install")[1][:200])
    return shell
def browser(shell):
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820}, is_mobile=True, has_touch=True); p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(str(e)))
        ctx.route("**/www.gstatic.com/**", lambda r: r.abort()); ctx.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(REAL + "?sw=1"); p.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.ready.then(() => true)", timeout=15000)
        p.wait_for_timeout(1500); p.reload(); p.wait_for_timeout(1500)
        ok("S1 SW controla la página", p.evaluate("!!navigator.serviceWorker.controller"))
        keys = p.evaluate("caches.keys().then(ks => caches.open(ks.find(k => k.startsWith('vdm-')))).then(c => c.keys()).then(ks => ks.map(r => r.url))")
        base = REAL.rsplit("/", 1)[0] + "/"
        missing = [s for s in shell if (base + s[2:]) not in keys]
        ok("S2 instalación limpia: la caché tiene TODA la app", not missing and len(keys) >= len(shell), (len(keys), len(shell), missing[:5]))
        ok("S3 sin servidor → pantalla «Sin conexión» con qué funciona y Reintentar", p.locator("#sOff.on").count() == 1 and "Sin conexión no se puede" in p.inner_text("#sOff") and p.locator("#offRetry").is_visible())
        ctx.set_offline(True); p.reload(); p.wait_for_timeout(1500)
        ok("S4 modo avión: la app abre desde la caché (textos e idiomas cargados)", p.locator("#sOff.on").count() == 1 and p.evaluate("!!(window.I18N && I18N.et && I18N.et.offT)"))
        ok("S5 modo avión: los avatares y los js salen de la caché", p.evaluate("Promise.all(['avatars/a01.webp','js/game.js','css/game.css'].map(f => fetch(f).then(r => r.ok).catch(() => false))).then(a => a.every(Boolean))"))
        p.goto(REAL + "?pin=123456"); p.wait_for_timeout(1200)
        ok("S6 modo avión con un enlace ?pin=…: abre igual", p.locator("#sOff.on").count() == 1)
        keys2 = p.evaluate("caches.keys().then(ks => caches.open(ks.find(k => k.startsWith('vdm-')))).then(c => c.keys()).then(ks => ks.map(r => r.url))")
        ok("S7 sin copias por parámetros en la caché", not any("?" in k for k in keys2), [k for k in keys2 if "?" in k][:3])
        p.evaluate("window.__mark = 1"); ctx.set_offline(False); p.wait_for_timeout(2500)
        ok("S8 al volver la red, se recarga sola", p.evaluate("window.__mark !== 1"))
        ctx.close()
        # N. barra de conexión perdida (demo)
        ctx = b.new_context(viewport={"width": 1280, "height": 800}); p = ctx.new_page(); p.on("pageerror", lambda e: errs.append(str(e)))
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(500)
        ok("N1 con conexión no hay barra", not p.locator("#netBar.on").count())
        ctx.set_offline(True); p.wait_for_timeout(400)
        ok("N2 se cae la red → «Sin conexión… No cierres la app»", p.locator("#netBar.on").count() == 1 and "No cierres la app" in p.inner_text("#netBar"))
        ctx.set_offline(False); p.wait_for_timeout(400)
        ok("N3 vuelve → «Conexión recuperada» y se va sola", "Conexión recuperada" in p.inner_text("#netBar"))
        p.wait_for_timeout(3300); ok("N4 la barra desaparece", not p.locator("#netBar.on").count())
        b.close()
if __name__ == "__main__":
    try: browser(files())
    except Exception: traceback.print_exc(); res.append(("excepción", False))
    print("\nErrores de página:", "; ".join(e for e in errs[:6]) if errs else "ninguno")
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
