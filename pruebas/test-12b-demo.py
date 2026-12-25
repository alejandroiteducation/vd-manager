"""Fase 12B · Historia: motor de lección (15 tipos, niveles, corazones, repetir falladas, tildes según nivel, lectura/escucha, estrellas),
   Pruebas finales P1–P4 y jefe (prueba, Tenis y Hundir la flota), jugar desde la vista previa y el editor. Modo demo. python3 test-12b-demo.py [d|m|all]"""
import sys, json, os
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "test-12a-demo.py")).read().split("def run(mobile):")[0]
ns = {}; exec(src, ns)
login, nav, menu, story, me = ns["login"], ns["nav"], ns["menu"], ns["story"], ns["me"]
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))

L1 = [  # una lección con los 15 tipos
    {"t": "imgword", "a": "el perro", "img": "im0"}, {"t": "pairs", "p": [{"l": "el perro", "r": "koer"}, {"l": "el gato", "r": "kass"}, {"l": "la casa", "r": "maja"}]},
    {"t": "trans", "a": "el gato", "b": "kass"}, {"t": "color", "a": "rojo"}, {"t": "tf", "s": "Tallin está en Estonia.", "a": True},
    {"t": "gap", "s": "Mi hermano [es] alto.", "w": ["está", "son"]}, {"t": "tilde", "a": "lápiz"}, {"t": "writeimg", "a": "gato", "img": "im1", "help": "letters"},
    {"t": "build", "a": "Me gusta el chocolate", "extra": ["gustan"]}, {"t": "classify", "g": ["ser", "estar"], "it": [{"t": "alto", "g": 0}, {"t": "cansado", "g": 1}, {"t": "simpático", "g": 0}]},
    {"t": "label", "img": "im3", "pins": [{"x": 50, "y": 10, "t": "la cabeza"}, {"x": 30, "y": 60, "t": "la mano"}]}, {"t": "pick", "q": "¿Dónde vive Ana?", "a": "En Tallin", "w": ["En Tartu", "En Pärnu"]},
    {"t": "expr", "s": "Tu amigo marca un gol.", "a": "¡Olé!", "w": ["¡Qué rico!", "¡Buen provecho!"]}, {"t": "audiogap", "s": "Me [duelen] los pies."}, {"t": "dictado", "a": "Estoy en casa"}]
L2 = [{"t": "color", "a": "azul", "obj": "manzana"}, {"t": "trans", "a": "Me gusta el fútbol", "b": "Mulle meeldib jalgpall"}, {"t": "writeimg", "a": "árbol", "img": "im2", "help": "none"},
      {"t": "writeimg", "a": "perro", "img": "im0", "help": "first"}, {"t": "tilde", "a": "sofá", "write": True}]
WORLD = {"name": "Mundo de prueba", "ico": "🏝", "col": "#4d96ff", "order34": "read", "createdAt": 1, "updatedAt": 1,
         "subs": {"voc": {"nodes": [{"id": "n1", "k": "lesson", "name": "Todos los tipos", "items": L1}, {"id": "n2", "k": "lesson", "name": "Ayudas y tildes", "items": L2},
                                     {"id": "n3", "k": "lesson", "name": "Corta", "items": [{"t": "tf", "s": "A", "a": True}, {"t": "tf", "s": "B", "a": False}, {"t": "tf", "s": "C", "a": True}, {"t": "tf", "s": "D", "a": True}]},
                                     {"id": "n4", "k": "video", "name": "Vídeo", "vid": "v1"}]},
                  "gram": {"nodes": [{"id": "g1", "k": "lesson", "name": "Gram", "items": [{"t": "gap", "s": "Ayer [fui] al cine.", "w": ["voy"]}, {"t": "build", "a": "Yo soy de Tallin"}]}]},
                  "read": {"nodes": [{"id": "r1", "k": "read", "name": "La casa de Ana", "text": "Ana vive en Tallin. Tiene un perro.", "items": [{"t": "pick", "q": "¿Dónde vive Ana?", "a": "En Tallin", "w": ["En Tartu"]}]}]},
                  "listen": {"nodes": [{"id": "l1", "k": "listen", "name": "Pablo", "text": "Hola, me llamo Pablo.", "lang": "es", "items": [{"t": "audiogap", "s": "Me llamo [Pablo]."}]}]}},
         "final": {"tests": [5, 6, 6, 6], "boss": {"mode": "test", "n": 8, "pass": 70, "lvl": "easy"}}}

SOLVE = r"""(good) => {
  const L = VDLesson._last, q = L && L._S && L._S.cur && L._S.cur.q; if (!q) return "noq";
  const box = document.querySelector('.slwrap .slq'); const C = VDStoryCore;
  const clickTxt = (sel, txt) => { const b = [...box.querySelectorAll(sel)].find(x => !x.disabled && x.textContent.trim().replace(/^[✔✘]\s*/, '') === txt); if (b) b.click(); return !!b; };
  const opts = () => [...box.querySelectorAll('[data-o]')].map(b => b.textContent.trim());
  const typeIn = v => { const f = box.querySelector('input'); f.value = v; f.dispatchEvent(new Event('input')); };
  const tilesSeq = toks => toks.forEach(tk => { const b = [...box.querySelectorAll('[data-tiles] [data-p]')].find(x => !x.disabled && x.textContent === tk); if (b) b.click(); });
  const wrongOpt = right => { const b = [...box.querySelectorAll('[data-o]')].find(x => x.textContent.trim().replace(/^[✔✘]\s*/, '') !== right); b && b.click(); };
  switch (q.t) {
    case 'imgword': case 'gap': case 'pick': case 'expr': {
      const right = q.t === 'gap' ? C.gapsOf(q.s)[0] : q.a; if (good) clickTxt('[data-o]', right); else wrongOpt(right); break; }
    case 'tf': { const b = box.querySelector(`[data-o="${(q.a ? 0 : 1) ^ (good ? 0 : 1)}"]`); b.click(); break; }
    case 'trans': {
      if (box.querySelector('[data-tiles]')) { const toks = q.a.replace(/[¡!¿?.,]/g, '').split(/\s+/); if (good) tilesSeq(toks); else tilesSeq(toks.slice().reverse()); break; }
      const o = opts(), right = o.includes(q.b) ? q.b : q.a; if (good) clickTxt('[data-o]', right); else wrongOpt(right); break; }
    case 'pairs': { const P = q.p; const order = good ? P : P.slice().reverse();
      P.forEach((p, i) => { const l = [...box.querySelectorAll('[data-l]')].find(x => x.textContent === p.l), r = [...box.querySelectorAll('[data-r]')].find(x => x.textContent === order[i].r); l.click(); r.click(); });
      if (!good) P.forEach(p => { const l = [...box.querySelectorAll('[data-l]:not([disabled])')].find(x => x.textContent === p.l), r = [...box.querySelectorAll('[data-r]:not([disabled])')].find(x => x.textContent === p.r); if (l && r) { l.click(); r.click(); } });
      return 'auto'; }
    case 'color': { const k = C.colorKey(q.a), want = good ? k : [...box.querySelectorAll('[data-c]')].map(b => b.dataset.c).find(c => c !== k);
      box.querySelector(`[data-c="${want}"]`).click(); if (q.obj) box.querySelector('.sldraw').dispatchEvent(new MouseEvent('click', { bubbles: true })); break; }
    case 'tilde': {
      if (q.write) { typeIn(good ? q.a : q.a.normalize('NFD').replace(/[̀-ͯ]/g, '')); break; }
      const i = [...q.a].findIndex(c => /[áéíóú]/i.test(c)); const vs = [...box.querySelectorAll('[data-v]')]; const b = good ? box.querySelector(`[data-v="${i}"]`) : vs.find(x => +x.dataset.v !== i); b.click(); break; }
    case 'writeimg': {
      if (q.help === 'letters') { const ls = q.a.split(''); tilesSeq(good ? ls : ls.slice().reverse()); break; }
      typeIn(good ? q.a : 'zzz'); break; }
    case 'build': { const toks = q.a.replace(/[¡!¿?.,]/g, '').split(/\s+/); tilesSeq(good ? toks : toks.slice().reverse()); break; }
    case 'classify': { q.it.forEach(x => { const b = [...box.querySelectorAll('[data-free] [data-i]')].find(e => e.textContent === x.t); b.click(); const g = good ? x.g : (x.g ? 0 : 1); box.querySelector(`[data-g="${g}"]`).click(); }); break; }
    case 'label': { q.pins.forEach((p, i) => { box.querySelector(`[data-pin="${i}"]`).click(); const t = good ? p.t : q.pins[(i + 1) % q.pins.length].t; [...box.querySelectorAll('[data-lb]')].find(e => e.textContent === t).click(); }); break; }
    case 'audiogap': typeIn(good ? C.gapsOf(q.s)[0] : 'zzz'); break;
    case 'dictado': typeIn(good ? q.a : 'zzz'); break;
  }
  return q.t;
}"""
def step(p, good=True):
    t = p.evaluate(SOLVE, good); p.wait_for_timeout(120)
    if t == "noq": return t
    if t != "auto" and not p.locator(".slwrap #slNext").count():                      # b1.2: con un toque ya está contestada
        g = p.locator(".slwrap #slGo")
        if g.is_visible() and g.is_enabled(): g.click()
        else: return "nogo:" + t
    p.wait_for_selector(".slwrap #slNext", timeout=3000); p.wait_for_timeout(80)
    return t
def nxt(p):
    p.locator(".slwrap #slNext").click(); p.wait_for_timeout(150)
    p.evaluate("() => { const e = document.querySelector('.slwrap .slend'); if (e) e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }"); p.wait_for_timeout(60)      # v0.44: el final se anima; un toque lo deja puesto
def cur(p): return p.evaluate("VDLesson._last && VDLesson._last._S.cur ? VDLesson._last._S.cur.q.t : null")

def setup(p, cfg=None):
    sid, wid = "st1", "w1"
    p.evaluate("""([w, cfg]) => { const u = JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db = JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'); const me = db.teachers[u];
      me.story = { s: { st1: { name: 'Historia prueba', curso: '7', groups: {}, cfg, order: ['w1'], createdAt: 1, updatedAt: 1 } }, w: { st1: { w1: w } } };
      me.videos = { v: { v1: { name: 'Vídeo local', folder: '', src: { type: 'yt', id: 'dQw4w9WgXcQ', url: 'https://youtu.be/dQw4w9WgXcQ' }, trim: { a: 0, b: 0 }, cuts: [], stops: [], pre: [], post: [], cfg: {}, createdAt: 1, updatedAt: 1 } } };
      localStorage.setItem('vdmDemoDB', JSON.stringify(db)); }""", [WORLD, cfg or {"stars": [60, 80, 95], "lives": {"mode": "lesson", "n": 3, "refill": 30, "ya": 1}, "streak": {"mode": "none", "n": 3, "skipWe": True}, "tildeFrom": 3, "rank": False, "langB": "et"}])
    p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600); nav(p, "story", "Historia")
def open_pv(p, sub="voc"):
    if p.locator("#pvBack").count() == 0:
        p.locator("[data-pv='st1']").first.click(); p.wait_for_timeout(300)
    if p.locator(".stisle").count(): p.locator(".stisle").first.click(); p.wait_for_timeout(300)
    if not p.locator("#pStory .ssets").count(): p.click("#pvBack"); p.wait_for_timeout(200)            # 18A: camino → etapas
    p.locator(f".ssets [data-ss='{sub}']").click(); p.wait_for_timeout(250)
def node(p, i): p.locator(".stnode button").nth(i).evaluate("e => e.click()"); p.wait_for_timeout(500)   # la barra inferior del móvil puede tapar el botón

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 880}, has_touch=mobile, is_mobile=mobile)
        p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "youtube" not in m.text.lower() and "ERR_" not in m.text and "lib yt" not in m.text else None)
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort()); p.route("**/*youtube*/**", lambda r: r.abort())
        p.add_init_script("window.speechSynthesis && (window.speechSynthesis.speak = u => { window.__said = (window.__said||[]).concat([u.text + '|' + u.lang + '|' + u.rate]); });")
        p.on("dialog", lambda d: d.accept())
        login(p); setup(p); open_pv(p)
        ok(tag + " A1 vista previa: el aviso dice que los pasos se juegan", "Toca una base para jugarla" in p.inner_text("#pStory"))
        # ---------- B. la lección con los 15 tipos, todo bien ----------
        node(p, 0)
        ok(tag + " B1 se abre el motor: barra, corazones (❤ 3) y «Comprobar»", p.locator(".slwrap .slbar").count() == 1 and "❤ 3" in p.inner_text(".slhearts") and p.locator(".slwrap #slGo").count() == 1)
        lv = p.evaluate("VDLesson._last._S.q.map(q => VDStoryCore.lvOf(q))")
        ok(tag + " B2 las preguntas van de menos a más nivel", lv == sorted(lv) and len(lv) == 15, lv)
        seen, bad = [], []
        for _ in range(15):
            t = step(p, True); seen.append(t)
            if not p.locator(".slwrap .slfoot.ok").count(): bad.append(t)
            nxt(p)
        ok(tag + " B3 los 15 tipos se contestan bien y salen en verde", len(set(seen)) == 15 and not bad, (seen, bad))
        endtxt = p.inner_text(".slwrap")
        ok(tag + " B4 final: 3 estrellas, 100 % y 15/15", p.locator(".slstars span.on").count() == 3 and "100 %" in endtxt and "15/15" in endtxt and "Lección completada" in endtxt)
        nxt(p); ok(tag + " B5 «Continuar» cierra el motor", p.locator(".slwrap").count() == 0)
        # ---------- C. fallos: repetir falladas y corazones ----------
        node(p, 2)   # 4 preguntas V/F
        step(p, False); ok(tag + " C1 fallo: aviso rojo con la solución y ❤ 2", p.locator(".slwrap .slfoot.bad").count() == 1 and "❤ 2" in p.inner_text(".slhearts"))
        nxt(p); step(p, True); nxt(p); step(p, True); nxt(p); step(p, True); nxt(p)
        ok(tag + " C2 la fallada vuelve al final (5.ª pregunta)", p.locator(".slwrap .slq").count() == 1 and p.evaluate("VDLesson._last._S.q.length") == 5)
        step(p, True); nxt(p)
        txt = p.inner_text(".slwrap")
        ok(tag + " C3 resultado: 3/4 = 75 % → ★ (umbrales 60/80/95)", "75 %" in txt and "3/4" in txt and p.locator(".slstars span.on").count() == 1, txt[:200])
        nxt(p); node(p, 2)
        for _ in range(3):
            step(p, False); nxt(p)
        ok(tag + " C4 sin corazones tras 3 fallos: pantalla 💔 y «Repetir»", "sin corazones" in p.inner_text(".slwrap").lower() and p.locator(".slwrap #slRe").count() == 1)
        p.locator(".slwrap #slRe").click(); p.wait_for_timeout(400)
        ok(tag + " C5 «Repetir» empieza de nuevo con ❤ 3", "❤ 3" in p.inner_text(".slhearts") and p.locator(".slwrap").count() == 1)
        p.locator(".slwrap #slX").click(); p.wait_for_timeout(300)
        ok(tag + " C6 ✕ (con confirmación) sale sin resultado", p.locator(".slwrap").count() == 0)
        # ---------- D. ayudas y tildes ----------
        node(p, 1); qs = p.evaluate("VDLesson._last._S.q.map(q => q.t + ':' + (q.help || q.obj || (q.write ? 'w' : '')))")
        found = {}
        for _ in range(5):
            q = p.evaluate("VDLesson._last._S.cur.q")
            if q["t"] == "writeimg" and q.get("help") == "none":
                p.locator(".slwrap .slin").fill("arbol"); p.locator(".slwrap .slin").dispatch_event("input"); p.click(".slwrap #slGo"); p.wait_for_timeout(150)
                found["acc"] = p.locator(".slwrap .slfoot.ok").count() == 1 and "tilde" in p.inner_text(".slwrap .slfoot") and "árbol" in p.inner_text(".slwrap .slfoot")
            elif q["t"] == "writeimg" and q.get("help") == "first":
                found["first"] = "Empieza por «p»" in p.inner_text(".slwrap .slprompt"); step(p, True)
            elif q["t"] == "color":
                found["draw"] = p.locator(".slwrap .sldraw").count() == 1; step(p, True)
                found["painted"] = p.evaluate("getComputedStyle(document.querySelector('.slwrap .sldraw .z')).fill") != "rgb(255, 255, 255)"
            elif q["t"] == "trans":
                found["tiles"] = p.locator(".slwrap [data-tiles]").count() == 1; step(p, True)
            elif q["t"] == "tilde":
                found["tw"] = p.locator(".slwrap .slin").count() == 1; step(p, True)
            nxt(p)
        ok(tag + " D1 N4 sin ayuda: «arbol» sin tilde vale y se enseña bien escrito (v0.43-b2: solo cuentan él, tú, té, está, estás y están)", found.get("acc"), found)
        ok(tag + " D2 N3 con primera letra: «Empieza por «p»»", found.get("first"))
        ok(tag + " D3 colorea con dibujo: se pinta la zona", found.get("draw") and found.get("painted"))
        ok(tag + " D4 traducción de frase: fichas para construir en español", found.get("tiles"))
        ok(tag + " D5 tilde escrita (N4): campo de texto", found.get("tw"))
        if p.locator(".slwrap").count(): p.locator(".slwrap #slX").click(); p.wait_for_timeout(300)
        p.locator("#pvBack").click(); p.wait_for_timeout(200)
        setup(p, {"stars": [60, 80, 95], "lives": {"mode": "none", "n": 3, "refill": 30}, "streak": {"mode": "none", "n": 3, "skipWe": True}, "tildeFrom": 5, "rank": False, "langB": "et"})
        open_pv(p); node(p, 1)
        ok(tag + " D6 sin vidas: el marcador dice ∞", "∞" in p.inner_text(".slhearts"))
        for _ in range(5):
            q = p.evaluate("VDLesson._last._S.cur.q")
            if q["t"] == "writeimg" and q.get("help") == "none":
                p.locator(".slwrap .slin").fill("arbol"); p.locator(".slwrap .slin").dispatch_event("input"); p.click(".slwrap #slGo"); p.wait_for_timeout(150)
                ok(tag + " D7 tildes «nunca»: «arbol» es acierto con aviso", p.locator(".slwrap .slfoot.ok").count() == 1 and "tilde" in p.inner_text(".slwrap .slfoot")); nxt(p); break
            step(p, True); nxt(p)
        p.locator(".slwrap #slX").click(); p.wait_for_timeout(300)
        # ---------- E. lectura y escucha ----------
        open_pv(p, "read"); node(p, 0)
        ok(tag + " E1 lectura: primero el texto y «Empezar»", "Ana vive en Tallin" in p.inner_text(".slwrap") and p.locator(".slwrap #slNext").count() == 1)
        nxt(p); p.locator(".slwrap #slTxt").click(); p.wait_for_timeout(200)
        ok(tag + " E2 📄 vuelve a enseñar el texto durante las preguntas", p.locator(".slpanel .slread").count() == 1)
        p.locator("#slPOk").click(); step(p, True); nxt(p); nxt(p)
        p.evaluate("window.__said = []"); open_pv(p, "listen"); node(p, 0); p.wait_for_timeout(600)
        said = p.evaluate("window.__said || []")
        ok(tag + " E3 escucha: suena sola al empezar (voz es-ES) y 🐢 la repite despacio", any("Pablo" in s and "es-ES" in s for s in said))
        p.locator(".slwrap #slSlow").click(); p.wait_for_timeout(100)
        ok(tag + " E4 🐢 = velocidad lenta", any(float(s.split("|")[-1]) < 0.8 for s in p.evaluate("window.__said")))
        nxt(p); step(p, True)
        ok(tag + " E5 hueco por audio contestado bien", p.locator(".slwrap .slfoot.ok").count() == 1); nxt(p); nxt(p)
        # ---------- F. Pruebas finales ----------
        open_pv(p, "final")
        ok(tag + " F1 Pruebas finales en la vista previa: P1–P4 + jefe", p.locator(".stnode").count() == 5)
        lvls = []
        for k in range(4):
            node(p, k); q = p.evaluate("VDLesson._last._S.q.map(q => VDStoryCore.lvOf(q))"); lvls.append(q)
            p.locator(".slwrap #slX").click(); p.wait_for_timeout(250)
        ok(tag + " F2 P1 = 5 preguntas solo N1; P2–P4 = 6 preguntas, ordenadas y con su nivel tope", len(lvls[0]) == 5 and set(lvls[0]) == {1} and all(len(x) == 6 and x == sorted(x) for x in lvls[1:]) and max(lvls[1]) <= 2 and max(lvls[2]) <= 3 and 4 in lvls[3], lvls)
        node(p, 4)
        for _ in range(20):
            if not p.locator(".slwrap .slq").count(): break
            step(p, False); nxt(p)
        ok(tag + " F3 jefe (prueba): todo mal → «El jefe ha ganado» y sin repetir falladas", "jefe ha ganado" in p.inner_text(".slwrap").lower() and "70 %" in p.inner_text(".slwrap") and "aciertos más" in p.inner_text(".slwrap"))      # v0.44: la meta va en la barra y se dice cuántos aciertos faltan
        nxt(p)
        # ---------- G. jefe Tenis y Flota ----------
        for mode, name in (("tenis", "Tenis"), ("flota", "Flota")):
            p.evaluate("""(m) => { const u = JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db = JSON.parse(localStorage.getItem('vdmDemoDB')); db.teachers[u].story.w2.st1.w1.et.find(e => e.id === 'final').nodes[4].mode = m; localStorage.setItem('vdmDemoDB', JSON.stringify(db)); }""", mode)
            p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(500); nav(p, "story", "Historia"); open_pv(p, "final")
            node(p, 4)
            ok(tag + f" G1 jefe {name}: pantalla de inicio con instrucciones", ("golpe" in p.inner_text(".slwrap")) if mode == "tenis" else ("disparo" in p.inner_text(".slwrap")))
            nxt(p); aims = 0; asked = 0; ended = False
            for _ in range(80):
                p.wait_for_timeout(150)
                if p.locator(".slwrap .slend").count(): ended = True; break
                if p.locator(".slwrap .slfl .aim [data-flc]").count():
                    p.locator(".slwrap .slfl .aim [data-flc]").first.click(); p.locator(".slwrap .slfl .aim [data-flc]").last.click(); aims += 1; p.wait_for_timeout(1300); continue      # v0.43-b2: dos disparos por acierto
                if p.locator(".slwrap .slq").count():
                    step(p, True); asked += 1; nxt(p); continue
            ok(tag + f" G2 {name}: se juega con preguntas" + (" y disparos" if mode == "flota" else "") + " hasta el final", asked >= 2 and ended and (aims >= 1 if mode == "flota" else True), (asked, aims, ended))
            ok(tag + f" G3 {name}: marcador del partido visible al acabar", ("–" in p.inner_text(".slwrap")) and p.locator(".slwrap .slstats").count() == 1)
            nxt(p)
        # ---------- H. editor: ▶ en la lista y en el editor del paso; vídeo ----------
        p.locator("#pvEd").click(); p.wait_for_timeout(400); ok(tag + " H0 ✏ desde la vista previa abre la etapa que se estaba viendo", p.locator("[data-et='final'].on").count() == 1); p.locator("[data-eop='voc']").first.click(); p.wait_for_timeout(300)
        p.locator(".synrow").nth(2).locator("[data-nplay]").click(); p.wait_for_timeout(500)
        ok(tag + " H1 ▶ en la lista de pasos juega la lección", p.locator(".slwrap .slq").count() == 1)
        p.locator(".slwrap #slX").click(); p.wait_for_timeout(300)
        p.locator("[data-ned='0']").first.click(); p.wait_for_timeout(400); p.locator(".syshe #neTryL").click(); p.wait_for_timeout(500)
        ok(tag + " H2 ▶ Probar dentro del editor del paso (con lo que hay sin guardar)", p.locator(".slwrap .slq").count() == 1 and p.evaluate("VDLesson._last._S.q.length") == 15)
        p.locator(".slwrap #slX").click(); p.wait_for_timeout(300); p.locator(".syshe [data-close]").first.click(); p.wait_for_timeout(300)
        p.locator(".synrow").nth(3).locator("[data-nplay]").click(); p.wait_for_timeout(900)
        ok(tag + " H3 ▶ de un vídeo abre la tarea del vídeo a pantalla completa", p.locator(".slwrap .tkwrap").count() == 1)
        p.locator(".slwrap #svX").click(); p.wait_for_timeout(300)
        ok(tag + " H4 ✕ cierra el vídeo", p.locator(".slwrap").count() == 0)
        p.select_option("#lang", "et"); p.wait_for_timeout(300); p.locator(".synrow").nth(2).locator("[data-nplay]").click(); p.wait_for_timeout(500)
        ok(tag + " H5 en estonio: «Kontrolli»", "Kontrolli" in p.locator(".slwrap #slGo").text_content())
        p.locator(".slwrap #slX").click(); p.select_option("#lang", "es"); p.wait_for_timeout(200)
        b.close()

modes = sys.argv[1] if len(sys.argv) > 1 else "all"
import traceback
def safe(m):
    try: run(m)
    except Exception as e: traceback.print_exc(limit=1); res.append(("EXC " + str(e)[:120], False))
if modes in ("d", "all"): safe(False)
if modes in ("m", "all"): safe(True)
print("\nErrores de página:", errs if errs else "ninguno")
print(f"\n{sum(1 for _, r in res if r)}/{len(res)} correctas")
sys.exit(0 if all(r for _, r in res) and not errs else 1)
