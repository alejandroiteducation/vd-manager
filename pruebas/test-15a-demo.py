"""Fase 15A · marcas, banco propio e interfaz sin Google. Se ejecuta en escritorio y móvil con MyMemory simulado."""
import os, importlib.util, urllib.parse
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("test140", os.path.join(HERE, "test-14-0-demo.py"))
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
URL, nav, vis, db = T.URL, T.nav, T.vis, T.db
res, errs = [], []
def ok(tag, name, yes, extra=""):
    res.append(bool(yes)); print(("PASS " if yes else "FAIL ") + tag + " " + name + (" " + str(extra)[:300] if extra and not yes else ""))

def fixture():   # «pa» puesto: así la búsqueda de portadas no lee las fichas y solo se cuentan las lecturas del índice
    cols = [{"id": "es", "type": "text", "lang": "es", "label": "Español"},
            {"id": "et", "type": "text", "lang": "et", "label": "Estonio"}]
    return {"s": {
        "bank": {"name": "Banco propio", "folder": "", "cols": cols, "pa": "", "n": 1, "order": 0},
        "query": {"name": "Prueba 15A", "folder": "", "cols": cols, "pa": "", "n": 2, "order": 1},
        "verify": {"name": "Control índice", "folder": "", "cols": cols, "pa": "", "n": 1, "order": 2}},
        "c": {
            "bank": {"dog": {"v": {"es": "perro", "et": "koer"}, "pos": 0}},
            "query": {"dog": {"v": {"es": "perro"}, "pos": 0}, "house": {"v": {"es": "casa"}, "pos": 1}},
            "verify": {"house": {"v": {"es": "casa"}, "pos": 0}}}}

def open_set(page, mobile):
    it = page.locator('#vlPane [data-k="s:query"]')          # ordenador: doble clic · móvil: un toque
    it.tap() if mobile else it.dblclick()

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--no-sandbox"])
        context = browser.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile)
        page = context.new_page(); page.set_default_timeout(10000)
        page.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        calls = []
        def mymemory(route):
            calls.append(urllib.parse.parse_qs(urllib.parse.urlparse(route.request.url).query).get("q", [""])[0])
            route.fulfill(status=200, content_type="application/json", body='{"responseStatus":200,"responseData":{"translatedText":"maja"},"matches":[]}')
        page.route("https://api.mymemory.translated.net/**", mymemory)
        page.route("**/data/diccionario.json.gz", lambda r: r.abort())      # b5: sin diccionario, la lista larga sigue con el banco propio y MyMemory
        page.goto(URL); page.wait_for_selector("#goTeacher"); page.click("#goTeacher"); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(600)
        user = T.inject(page, {"vlib": fixture()}); page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(1200)
        nav(page, "vlib", "Flashcards"); page.wait_for_selector("#pVlib")
        open_set(page, mobile); page.wait_for_selector("#vlEd tr[data-id='dog']")
        page.evaluate("() => { const b=window.VDM.B, g=b.get.bind(b); window.__vlibGets=[]; b.get=async p=>{ if(String(p).includes('/vlib/c/')) window.__vlibGets.push(String(p)); return g(p); }; }")
        ok(tag, "15A.1 editor ofrece Confirmar todo inicialmente desactivado", page.locator("#vlEdTrConfirmAll").is_disabled())
        page.click("#vlEdTranslate"); page.wait_for_selector("#vltRun")
        modal_text = page.inner_text("#mbox")
        ok(tag, "15A.2 Google y Configurar Google no aparecen", "Google" not in modal_text and page.locator("#vltProvider, #vltGoogleSetup").count() == 0)
        page.click("#vltRun"); page.wait_for_function("document.querySelectorAll('#vltResults input[data-vlt-text]').length === 2")
        preview = page.inner_text("#vltResults") + " " + " ".join(page.eval_on_selector_all("#vltResults input[data-vlt-text]", "L => L.map(x => x.value)"))   # las propuestas van en casillas
        ok(tag, "15A.3 banco propio propone koer y solo casa consulta MyMemory", "koer" in preview and "Banco propio" in preview and calls == ["casa"], calls)
        page.click("#vltApply"); page.wait_for_timeout(1000)
        ok(tag, "15A.4 sugerencias aplicadas muestran dos marcas 🤖", page.locator("#vlEd [data-tr-confirm]").count() == 2)
        bank_reads = page.evaluate("() => window.__vlibGets.filter(p=>p.endsWith('/bank')).length")
        ok(tag, "15A.5 el banco se lee una sola vez al construir el índice", bank_reads == 1, bank_reads)
        page.click("#vlEdBack"); page.wait_for_timeout(900)
        stored = db(page, f"teachers/{user}/vlib/c/query/dog/tr/et")
        ok(tag, "15A.6 saveNow persiste tr en la ficha", stored and stored.get("provider") == "own-bank", stored)
        open_set(page, mobile); page.wait_for_selector("#vlEd tr[data-id='dog']")
        ok(tag, "15A.7 cerrar y reabrir mantiene las dos marcas", page.locator("#vlEd [data-tr-confirm]").count() == 2)
        page.click("#vlEdAdd"); newrow = page.locator("#vlEd tbody tr[data-id]").last; newrow.locator("input[data-v='es']").fill("perro")
        page.click("#vlEdTranslate"); page.click("#vltRun"); page.wait_for_function("document.querySelectorAll('#vltResults input[data-vlt-text]').length === 1")
        page.click("#vltApply"); page.wait_for_timeout(900)
        bank_reads_after = page.evaluate("() => window.__vlibGets.filter(p=>p.endsWith('/bank')).length")
        ok(tag, "15A.8 segunda consulta reutiliza el índice y no consulta la red", bank_reads_after == 1 and calls == ["casa"], (bank_reads_after, calls))
        page.locator("#vlEd tr[data-id='house'] input[data-v='et']").fill("kodu")
        ok(tag, "15A.9 editar una celda a mano quita su marca", page.locator("#vlEd tr[data-id='house'] [data-tr-confirm]").count() == 0)
        page.wait_for_timeout(900)
        page.click("#vlEdTrConfirmAll"); page.wait_for_timeout(800)
        ok(tag, "15A.10 Confirmar todo quita las marcas que quedan", page.locator("#vlEd [data-tr-confirm]").count() == 0)
        page.keyboard.press("Control+z"); page.wait_for_timeout(500)
        ok(tag, "15A.11 deshacer restaura las marcas", page.locator("#vlEd [data-tr-confirm]").count() == 2)
        context.close(); browser.close()

for mobile in (False, True):
    try: run(mobile)
    except Exception as e:
        errs.append(str(e)); print("FAIL " + ("M" if mobile else "D") + " excepción de prueba: " + str(e)[:300])
print(f"{sum(res)}/{len(res)} correctas · {len(errs)} errores")
if errs: print("\n".join(errs))
raise SystemExit(0 if res and all(res) and not errs else 1)
