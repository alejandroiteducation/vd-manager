"""v0.44 · En el móvil, algunos botones de las listas se han movido por los cambios aprobados (R4 y §3 de fase18r-interfaz.md: lo que deja de estar a la vista va en ➕ o en ⋯).
   Las pruebas de antes los siguen pidiendo por su nombre: si el botón no se ve, aquí se llega a él por su sitio nuevo, con los mismos toques que daría una persona. Si se ve, no cambia nada. Basta con «import movil44»."""
from playwright.sync_api import Page, Locator
P0, L0, C0, U0 = Page.click, Locator.click, Locator.check, Locator.uncheck
CREAR = {"#bNew": "Crear set", "#vlNewS": "flashcards", "#clNew": "actividad", "#vdNew": "vídeo"}; MAS = {"#bNewF": ("#bMore", "📁"), "#bImport": ("#bMore", "Importar"), "#vlNewF": ("#vlMore", "📁"), "#vlImp": ("#vlMore", "Importar"), "#vlTreeBtn": ("#vlMore", "🗂")}
FICHA = {"data-sedit": "✏", "data-sdel": "🗑", "data-splay": "▶", "data-shw": "📝"}
def menu(p, txt):
    p.wait_for_selector("#menu.on button"); B = p.locator("#menu.on button"); n = next((i for i in range(B.count()) if txt.lower() in B.nth(i).inner_text().lower() or txt in (B.nth(i).text_content() or "")), None)
    if n is None: raise AssertionError(f"«{txt}» no está en el menú: {B.all_inner_texts()}")
    L0(B.nth(n))
def aciertos(p):
    """v0.46-b3: el final va en dos pantallas. Pasa de la primera (el podio o quién ha ganado) a la segunda (los aciertos y los botones), como una persona. Si ya se está en ella, no hace nada"""
    b = p.locator("#rsGo:visible, [data-jq='2']:visible, .sqfin #sqGo:visible")
    for _ in range(4):                                                                 # en el móvil, el primer medio segundo no hace caso (toques sin querer)
        if not b.count(): return
        try: L0(b.first, timeout=1500)
        except Exception: pass
        p.wait_for_timeout(350)
def toca(p, ms=8000):
    """v0.46-b3: «Toca para seguir» tras la respuesta: espera a que se pueda (2 s tras un fallo) y toca. Si la partida ya ha seguido sola, nada"""
    p.wait_for_function("(()=>{const b=document.querySelector('.sqfr .sqgo');return !b||!b.disabled})()", timeout=ms); p.wait_for_timeout(60)      # nadie toca en el mismo milisegundo en que se activa
    p.evaluate("(()=>{const b=document.querySelector('.sqfr .sqgo');if(b&&!b.disabled)b.click()})()")
def movido(p, loc):
    """True si el botón estaba escondido y se ha pulsado por su sitio nuevo"""
    try:
        if loc.count() == 1 and not loc.is_visible() and loc.evaluate("e => !!e.closest('#rsStat, .jqp2')"): aciertos(p)      # v0.46-b3: 📊 Ver informe, 🔁 Repetir… están en la segunda pantalla del final
    except Exception: pass
    if p.viewport_size and p.viewport_size["width"] >= 900 and "bcrumb" not in str(loc): return False
    try:
        if loc.count() < 1 or loc.first.is_visible(): return False
    except Exception: return False
    h = loc.first.evaluate("e => ({ id: '#' + e.id, at: [...e.attributes].map(a => a.name), solo: e.matches('.crumbs > .crumb:only-child') })")
    if h["solo"]: return True                                                          # ya se está en la carpeta de arriba del todo: no hay adónde subir
    if any(a in h["at"] for a in ("data-wup", "data-wdn")):                                # ordenar etapas: en el móvil, ⋯ › ↑ Subir / ↓ Bajar
        L0(p.locator(f"#pStory [data-wrow]:has([{'data-wup' if 'data-wup' in h['at'] else 'data-wdn'}='{loc.first.evaluate('e => e.dataset.wup ?? e.dataset.wdn')}']) [data-wmenu]").first); menu(p, "↑" if "data-wup" in h["at"] else "↓"); return True
    for a, ico in (("data-pv", "▶"), ("data-open", "✏")):                                      # historias: en el móvil, dentro de ⋯
        if a in h["at"]: L0(p.locator(f"[data-smenu='{loc.first.get_attribute(a)}']").first); menu(p, ico); return True
    for a, ico in (("data-vlive", "📡"), ("data-vedit", "✏")):                                # vídeos: en el móvil, dentro de ⋯
        if a in h["at"]: L0(p.locator(f"[data-vmenu='{loc.first.get_attribute(a)}']")); menu(p, ico); return True
    if h["id"] in CREAR: L0(p.locator("[data-nav=create]:visible").first); menu(p, CREAR[h["id"]]); return True
    if h["id"] in MAS: L0(p.locator(MAS[h["id"]][0])); menu(p, MAS[h["id"]][1]); return True
    for a, ico in FICHA.items():
        if a in h["at"]:
            loc.first.evaluate("e => e.closest('[data-sid]').querySelector('[data-smore]').scrollIntoView({ block: 'center' })"); m = loc.first.evaluate_handle("e => e.closest('[data-sid]').querySelector('[data-smore]')"); m.as_element().click(); menu(p, ico); return True
    return False
def sale(p, q):
    """v0.45 (fallo 49): al salir de una lección a medias pregunta la app, no el navegador; las pruebas de antes aceptaban la del navegador"""
    if "#slX" in str(q):
        c = p.locator(".slpanel.conf [data-s]"); p.wait_for_timeout(60)
        if c.count(): L0(c.first)
def pclick(self, selector, **k):
    if selector in ("#qNext", "#hwNext", "#indNx"): return toca(self)
    r = None if movido(self, self.locator(selector)) else P0(self, selector, **k); sale(self, selector); return r
def lclick(self, **k):
    r = None if movido(self.page, self) else L0(self, **k); sale(self.page, self); return r
def marca(self, si, f, k):
    p = self.page
    try: h = self.first.evaluate("e => e.hasAttribute('data-ssel') && getComputedStyle(e).pointerEvents === 'none' ? e.checked : null") if self.count() else None
    except Exception: h = None
    if h is None: return f(self, **k)
    if h != si: self.first.evaluate_handle("e => e.closest('[data-sid]').querySelector('[data-smore]')").as_element().click(); menu(p, "Seleccionar")
W0 = Page.wait_for_selector
def espera(self, sel, **k):
    """«está en pantalla» para un botón que ahora está en ➕: basta con que la sección esté pintada"""
    return W0(self, sel, **dict(k, state="attached")) if sel in CREAR and "state" not in k and self.viewport_size["width"] < 900 else W0(self, sel, **k)
Page.wait_for_selector = espera; Page.click, Locator.click = pclick, lclick; Locator.check = lambda self, **k: marca(self, True, C0, k); Locator.uncheck = lambda self, **k: marca(self, False, U0, k)
