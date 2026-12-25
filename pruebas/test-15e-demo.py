"""Fases 15E y 15F (v0.40-b6) · enunciados y explicaciones en et, en y ru (TartuNLP y MyMemory simulados) e interfaz completa en inglés.
   python3 test-15e-demo.py [d|m|all]     CAPTURAS=carpeta → guarda capturas     Necesita la copia DEMO en http://localhost:8765/"""
import os, sys, re, json, types
from urllib.parse import urlparse, parse_qs
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
def load(name, mod):
    src = open(os.path.join(HERE, name), encoding="utf-8").read(); src = src[:src.index("\ndef run(")]
    m = types.ModuleType(mod); m.__file__ = os.path.join(HERE, name); exec(compile(src, m.__file__, "exec"), m.__dict__); return m
M = load("test-14d2-demo.py", "m14d2"); H = M.H; T = H.T
gdb, join, room = H.gdb, H.join, H.room
res, errs, CAP = [], H.errs, os.environ.get("CAPTURAS")
def ok(tag, name, yes, extra=""):
    res.append(bool(yes)); print(("PASS " if yes else "FAIL ") + tag + " " + name + (" · " + str(extra)[:500] if not yes else ""), flush=True)
def cap(p, n):
    if CAP: os.makedirs(CAP, exist_ok=True); p.screenshot(path=os.path.join(CAP, n + ".png"))
QS = {"q1": {"tipo": "elegir", "texto": "¿Dónde vive Ana?", "correcta": ["En Tallin"], "incorrectas": ["En Tartu", "En Narva"], "expl": "Vive viene de vivir.", "barajar": False, "pos": 0},
      "q2": {"tipo": "hueco", "texto": "Yo [tengo] fiebre", "texto_et": "Mul on palavik", "pos": 1},
      "q3": {"tipo": "traduce", "texto": "la casa", "correcta": ["maja"], "idioma": "et", "idioma_o": "es", "pos": 2},
      "q4": {"tipo": "elegir", "texto": "perro", "correcta": ["koer"], "incorrectas": ["kass", "lehm"], "pos": 3}}
TR = {"perro": {"et": "koer", "en": "dog", "ru": "собака"}}
# palabras españolas que no deben verse con la interfaz en inglés (el contenido del profesor queda fuera)
ESP = re.compile(r"[¿¡ñ]|\b(el|la|los|las|una|del|que|para|con|por|sin|todos?|todas?|nuev[oa]s?|guardar|crear|borrar|partidas?|preguntas?|alumnos?|deberes|ajustes|clase|jugar|buscar|carpetas?|imágenes|vídeos?|historia|biblioteca|palabras?|tiempo|puntos|sala|grupos?|idioma|copia|cerrar|abrir|añadir|elegir|elige|todavía|aún|cada|está|más|título|español|inglés|estonio|ruso)\b", re.I)
MULTI = "Language / Idioma / Keel / Язык"
EJEMPLO = re.compile(r"^(el|la|los|las|¿Cuál sobra\?)$|e\.g\. ")      # contenido español a propósito: artículos y ejemplos de lo que se escribe
VISTO = """() => { const o = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const ve = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  while (n = w.nextNode()) { const e = n.parentElement, s = n.textContent.trim(); if (s && ve(e) && !e.closest('script,style,#lang,#sLangSel,[data-nav=vlib] x') && e.tagName !== 'OPTION') o.push(s); }
  document.querySelectorAll('[title],[placeholder],[aria-label]').forEach(e => { if (ve(e)) ['title', 'placeholder', 'aria-label'].forEach(a => { const v = e.getAttribute(a); if (v && v.trim()) o.push(v.trim()); }); });
  document.querySelectorAll('option').forEach(e => { if (ve(e.closest('select')) && !e.closest('#lang,#sLangSel')) o.push(e.textContent.trim()); }); return [...new Set(o)]; }"""

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        cx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile)
        tartu, mm, st = [], [], {"tartu": True}
        def rt(r):
            if r.request.method == "OPTIONS": return r.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"})
            d = json.loads(r.request.post_data); tartu.append(d)
            if not st["tartu"]: return r.fulfill(status=503, body="{}", headers={"Access-Control-Allow-Origin": "*"})
            r.fulfill(status=200, content_type="application/json", headers={"Access-Control-Allow-Origin": "*"}, body=json.dumps({"result": [f"[{d['tgt']}] {x}" for x in d["text"]]}))
        def rm(r):
            q = parse_qs(urlparse(r.request.url).query); s, l = q["q"][0], q["langpair"][0].split("|")[1]; mm.append((s, l))
            r.fulfill(status=200, content_type="application/json", headers={"Access-Control-Allow-Origin": "*"}, body=json.dumps({"responseStatus": 200, "responseData": {"translatedText": TR.get(s, {}).get(l) or f"({l}) {s}"}, "matches": []}))
        cx.route("https://api.tartunlp.ai/**", rt); cx.route("https://api.mymemory.translated.net/**", rm)
        p, u = M.teacher(cx, *((390, 820) if mobile else (1366, 900))); p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        click = (lambda l: l.tap()) if mobile else (lambda l: l.click())
        d = p.evaluate(T.DB); X = d["teachers"][u]; X["sets"]["s1"].update({"titulo": "Set 15E", "n": 4, "nx": 4, "nw": 0, "nq": 0}); X["setq"]["s1"] = QS
        p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        qdb = lambda i: gdb(p, f"teachers/{u}/setq/s1/{i}") or {}
        # ---------- 15E · el set entero
        p.evaluate("SE.open('s1')"); p.wait_for_selector("#seList .serow"); p.wait_for_timeout(300)
        click(p.locator("[data-se=trad]")); p.wait_for_selector("#frRun"); ok(tag, "T1 abrir la ventana no consulta nada", not mm and not tartu)
        ok(tag, "T2 con el español de origen se puede elegir et, en y ru", p.locator("[data-frd]:checked").count() == 3 and p.input_value("#frSrc") == "es")
        click(p.locator("#frRun")); p.wait_for_function("!document.querySelector('#frRun').disabled && document.querySelectorAll('[data-frt]').length > 0", timeout=20000); cap(p, tag + "1-set")
        vals = p.eval_on_selector_all("[data-frt]", "L => L.map(x => x.value)")
        ok(tag, "T3 enunciados y explicaciones desde el español → MyMemory", "(et) ¿Dónde vive Ana?" in vals and "(ru) Vive viene de vivir." in vals and not tartu, vals)
        ok(tag, "T4 el hueco va sin la respuesta y lo que ya tenía no se pide", ("Yo ___ fiebre", "en") in mm and ("Yo ___ fiebre", "et") not in mm and not any("tengo" in x[0] for x in mm), mm)
        ok(tag, "T5 Traduce no se traduce y la que daría la respuesta (perro → koer) no se propone", not any("casa" in x[0] for x in mm) and "koer" not in vals and "dog" in vals, vals)
        r = p.evaluate("() => [document.documentElement.scrollWidth, innerWidth]"); ok(tag, "T6 cabe en la pantalla", r[0] <= r[1] + 1, r)
        i = vals.index("(en) ¿Dónde vive Ana?"); p.locator("[data-frt]").nth(i).fill("Where does Ana live?"); j = vals.index("(ru) ¿Dónde vive Ana?"); p.locator("[data-fru]").nth(j).uncheck()
        click(p.locator("#frSave")); p.wait_for_timeout(900); q1 = qdb("q1")
        ok(tag, "T7 se guarda lo marcado: 🤖 en lo automático, no en lo que has escrito tú", q1.get("texto_et") == "(et) ¿Dónde vive Ana?" and q1.get("texto_en") == "Where does Ana live?" and "texto_ru" not in q1 and "texto_et" in q1.get("tr", []) and "texto_en" not in q1.get("tr", []), q1)
        ok(tag, "T8 la lista lo marca con 🤖", "🤖" in p.inner_text("#seList [data-qid=q1]"))
        # ---------- la ventana de pregunta
        p.evaluate("SE.openWin('q1')"); p.wait_for_selector("#swTet"); ok(tag, "V1 la ventana enseña las seis casillas y sus 🤖", p.input_value("#swTen") == "Where does Ana live?" and p.locator("#seWin [data-w=trok]").count() == len(q1["tr"])); cap(p, tag + "2-ventana")
        p.wait_for_function("document.activeElement && document.activeElement.matches('#seWin input, #seWin textarea')"); p.wait_for_timeout(60)   # la ventana pone el foco sola a los 30 ms
        p.fill("#swTet", "Kus Ana elab?"); click(p.locator("#seWin [data-w=trok][data-k=expl_en]")); p.wait_for_timeout(200)
        st["tartu"] = True; n0 = len(mm); click(p.locator("#swTrad")); p.wait_for_function("document.querySelector('#swTru') && document.querySelector('#swTru').value !== ''", timeout=15000)
        ok(tag, "V2 «Traducir lo que falta» solo rellena lo vacío", [x for x in mm[n0:]] in ([("¿Dónde vive Ana?", "ru")], []) and p.input_value("#swTet") == "Kus Ana elab?" and p.input_value("#swTru") == "(ru) ¿Dónde vive Ana?", mm[n0:])
        p.locator("#seWin [data-w=save]").click(); p.wait_for_timeout(800); q1 = qdb("q1")
        ok(tag, "V3 editar o tocar 🤖 confirma; lo demás sigue marcado", q1["texto_et"] == "Kus Ana elab?" and "texto_et" not in q1["tr"] and "expl_en" not in q1["tr"] and "texto_ru" in q1["tr"], q1)
        p.evaluate("SE.openWin('q1')"); p.wait_for_selector("#swTexto"); p.fill("#swTexto", "¿Dónde vive Ana ahora?"); p.locator("#seWin [data-w=save]").click(); p.wait_for_timeout(500); ok(tag, "V4 cambiar el original avisa de revisar las traducciones", "revisa sus traducciones" in p.inner_text("#toasts"), p.inner_text("#toasts")); p.wait_for_timeout(400)
        # ---------- estonio → ruso por TartuNLP, y MyMemory si falla
        click(p.locator("[data-se=trad]")); p.wait_for_selector("#frRun"); p.select_option("#frSrc", "et"); ok(tag, "T9 el idioma de origen no se ofrece como destino", p.locator("[data-frd=et]").is_disabled())
        p.keyboard.press("Escape"); p.wait_for_timeout(200)
        r = p.evaluate("async () => (await VDFrases.traducir([{id: 'h', campo: 'titulo', text: 'Minu kodu', have: {}}], { source: 'et', targets: ['et', 'en', 'ru'] }))"); ok(tag, "T10 et→en/ru va a TartuNLP; sirve para otros textos (Historia)", [x["text"] for x in r] == ["[eng] Minu kodu", "[rus] Minu kodu"] and all(x["provider"] == "tartunlp" for x in r), r)
        st["tartu"] = False; r = p.evaluate("async () => (await VDFrases.traducir([{id: 'h', campo: 'titulo', text: 'Minu kool', have: {}}], { source: 'et', targets: ['en'] }))"); ok(tag, "T11 si TartuNLP no responde, MyMemory", r[0]["text"] == "(en) Minu kool" and r[0]["provider"] == "mymemory", r); st["tartu"] = True
        # ---------- confirmar todo y deshacer
        if p.locator("#frRun").count(): p.locator("[data-close]").first.click(); p.wait_for_timeout(200)
        click(p.locator("[data-se=trad]")); p.wait_for_selector("#frOk"); click(p.locator("#frOk")); p.wait_for_timeout(800); ok(tag, "T12 «✔ Confirmar todo» quita las 🤖", not any("tr" in qdb(x) for x in QS), [qdb(x).get("tr") for x in QS])
        p.locator(".seundo button").last.click(); p.wait_for_timeout(700); ok(tag, "T13 y se puede deshacer", "texto_ru" in qdb("q1").get("tr", []), qdb("q1"))
        # ---------- el alumno, en su idioma
        p.evaluate("SE.leave()"); M.to_sets(p); p.locator("[data-splay]").first.click(); p.wait_for_timeout(700); p.locator(".gcard[data-game=classic]").click(); p.wait_for_timeout(600)
        p.click("[data-rit=dir]"); p.wait_for_timeout(200); o = p.locator("[data-ord=set], #suOrd"); 
        if o.count(): (o.first.select_option("set") if o.first.evaluate("e => e.tagName") == "SELECT" else o.first.click())
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p); S = {}
        for l, n in (("et", "Ana"), ("ru", "Ivan"), ("es", "Eva")):
            p.evaluate("l => localStorage.setItem('vdmLang', JSON.stringify(l))", l); S[l] = join(cx, pin, n, "S" + l, 390, 800)
        p.evaluate("localStorage.setItem('vdmLang', '\"es\"')")
        g = gdb(p, f"rooms/{pin}/game") or {}; ks = [q["qid"] for q in g["qs"]]; p.click("#hStart"); vistos = {}
        for k in range(min(4, len(ks))):
            for l, s in S.items(): s.wait_for_selector("#qBox .vqbox", timeout=15000); s.wait_for_timeout(250 if l != "et" else 600)
            vistos[ks[k]] = {l: [x.strip() for x in s.eval_on_selector_all("#qBox .vqtq", "L => L.map(x => x.textContent)")] for l, s in S.items()}
            if ks[k] == "q1":
                cap(S["et"], tag + "3-alumno-et"); s = S["et"]; s.locator("#qBox [data-vqo]").first.click(); s.wait_for_timeout(300)
            p.locator('#dBtns button', has_text='Cerrar').click(); p.wait_for_timeout(1100)
            if ks[k] == "q1": ex = S["et"].inner_text("body"); ok(tag, "A2 la explicación sale con su traducción después de contestar", "Vive viene de vivir." in ex and "(et) Vive viene de vivir." in ex, ex[:300]); cap(S["et"], tag + "4-explica")
            if k < len(ks) - 1: p.locator('#dBtns button', has_text='Siguiente').click(); p.wait_for_timeout(1500)
        ok(tag, "A1 cada alumno ve el enunciado en su idioma (et, ru) y en español nada de más", vistos.get("q1") == {"et": ["Kus Ana elab?"], "ru": ["(ru) ¿Dónde vive Ana?"], "es": []}, vistos)
        ok(tag, "A3 en Traduce no sale", all(not x for x in vistos.get("q3", {}).values()), vistos); ok(tag, "A4 el hueco, con el escrito por el profe", vistos.get("q2", {}).get("et") == ["Mul on palavik"], vistos)
        for s in S.values(): s.close()
        p.evaluate("() => { const b = document.querySelector('#hBack'); if (b) b.click(); }"); p.wait_for_timeout(600)
        # ---------- 15F · interfaz en inglés
        p.evaluate("localStorage.setItem('vdmLang', '\"en\"')"); p.goto(H.URL); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1000); malos = {}
        propio = {x for q in QS.values() for x in [q["texto"], *q.get("correcta", []), *q.get("incorrectas", [])]}
        cont = set(p.evaluate("() => { const o = new Set(), v = x => { if (typeof x === 'string') o.add(x.trim()); else if (x && typeof x === 'object') Object.values(x).forEach(v); }; v(JSON.parse(localStorage.getItem('vdmDemoDB'))); return [...o]; }")) | propio
        def mira(n):
            L = [s for s in p.evaluate(VISTO) if s != MULTI and not EJEMPLO.search(s) and ESP.search(re.sub(r"«[^»]*»|“[^”]*”|\"[^\"]*\"", "", s)) and s not in cont and not any(len(c) > 3 and c in s for c in cont)]
            if L: malos[n] = L[:6]
            cap(p, f"{tag}en-{n}")
        ok(tag, "I1 el selector ya no pone «pendiente» en inglés (sí en ruso)", "(" not in p.locator("#lang option[value=en]").inner_text() and "(" in p.locator("#lang option[value=ru]").inner_text() and p.evaluate("document.documentElement.lang") == "en")
        for k in ["vlib", "cl", "banks", "vid", "fav", "games", "hw", "class", "story", "settings", "guide"]:
            if p.locator(f"[data-nav={k}]:visible").count(): p.locator(f"[data-nav={k}]:visible").first.click()
            else: p.locator("[data-nav=more]:visible").first.click(); p.wait_for_timeout(200); p.locator("#menu button[data-i]", has_text=p.evaluate("k => VDM.t('nv_' + k)", k)).first.click()
            p.wait_for_timeout(600); mira(k)
            for i in range(0 if k == "guide" else p.locator("[data-vsub]:visible").count()):
                x = p.locator("[data-vsub]:visible").nth(i); n = x.get_attribute("data-vsub"); x.click(); p.wait_for_timeout(350); mira(k + "-" + n)
            if k == "guide": p.keyboard.press("Escape")
        p.evaluate("SE.open('s1')"); p.wait_for_selector("#seList .serow"); mira("editor")
        for ty in p.evaluate("QM.TIPOS"):
            p.evaluate("t => { SE.openWin(null, t); }", ty); p.wait_for_timeout(120); 
            if p.locator("#seWin [data-w=reglas][aria-expanded=false]").count(): p.locator("#seWin [data-w=reglas]").click()
            mira("tipo-" + ty); p.evaluate("SE.closeWin(true)"); p.wait_for_timeout(60)
        click(p.locator("[data-se=trad]")); p.wait_for_selector("#frRun"); mira("traducir"); p.keyboard.press("Escape"); p.wait_for_timeout(200)
        if p.locator("#frRun").count(): p.locator("[data-close]").first.click()
        p.evaluate("SE.leave()"); p.goto(H.URL); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(700); p.evaluate("document.querySelector('[data-nav=banks]').click()"); p.wait_for_timeout(500)
        p.locator("[data-splay]").first.click(); p.wait_for_timeout(600); mira("elegir-juego"); p.locator(".gcard[data-game=classic]").click(); p.wait_for_timeout(500); mira("ajustes-juego")
        a = b.new_context(viewport={"width": 390, "height": 820}); e = a.new_page(); e.add_init_script("localStorage.setItem('vdmLang', '\"en\"')"); e.goto(H.URL); e.wait_for_selector("#goStudent"); L = [s for s in e.evaluate(VISTO) if s != MULTI and not EJEMPLO.search(s) and ESP.search(s)]; e.click("#goStudent"); e.wait_for_timeout(400); L += [s for s in e.evaluate(VISTO) if s != MULTI and not EJEMPLO.search(s) and ESP.search(s)]
        if L: malos["alumno"] = L
        # v0.41-b1.1 · pantallas de la 16A en inglés: correo y contraseña, pedir acceso, 🛡 Administración (las dos pestañas), Mi cuenta
        k = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}); k.add_init_script("localStorage.setItem('vdmLang', '\"en\"')")
        def entra(uid, nombre):
            x = k.new_page(); x.set_default_timeout(12000); x.on("pageerror", lambda e: errs.append(tag + " " + str(e))); x.goto(H.URL); x.wait_for_selector("#goTeacher")
            x.evaluate("""([uid, n]) => { const d = JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'); d.admins = { AD: true }; d.profs = Object.assign(d.profs || {}, { AD: { st: 'ok', name: 'Alex', mail: 'alex@x.ee', at: 1 }, OF: { st: 'off', name: 'Olga', mail: 'o@x.ee', at: 1 } }); d.profreq = { N2: { name: 'Nora', mail: 'n@x.ee', centro: 'TK', msg: 'Hi', at: 5 } };
              localStorage.setItem('vdmDemoDB', JSON.stringify(d)); localStorage.setItem('vdmDemoGoogle', JSON.stringify({ uid, name: n, mail: n.toLowerCase() + '@x.ee' })); }""", [uid, nombre]); return x
        def en16(x, n):
            L = [s for s in x.evaluate(VISTO) if s != MULTI and not EJEMPLO.search(s) and ESP.search(s)]
            if L: malos["16A-" + n] = L[:6]
            cap(x, tag + "en-16A-" + n)
        x = entra("NU", "Nina"); en16(x, "portada"); x.click("#goTeacherPw"); x.wait_for_selector("#sProf.on"); x.wait_for_timeout(300); en16(x, "correo"); x.goto(H.URL); x.click("#goTeacher"); x.wait_for_selector("#sGate.on #cuAsk"); en16(x, "pedir"); g1 = x.inner_text("#cuBox"); x.fill("#cuName", "Nina"); x.click("#cuAsk"); x.wait_for_timeout(700); en16(x, "espera"); g2 = x.inner_text("#cuBox"); ok(tag, "I4 «pedir acceso» y «en espera» en inglés", "Hello, Nina" in g1 and g2 != g1 and x.evaluate("VDM.t('cuWaitT')") in g2, (g1, g2)); x.close()
        x = entra("AD", "Alex"); x.click("#goTeacher"); x.wait_for_selector("#sDash.on"); x.wait_for_timeout(700)
        if mobile: x.click('#bnav [data-nav="more"]'); x.wait_for_timeout(200); x.locator("#menu button", has_text="Administration").click()
        else: x.click('#side [data-nav="admin"]')
        x.wait_for_selector("#pAdm [data-adt]"); n16 = x.locator("#pAdm [data-adt]").count()
        tx16 = ""
        for i in range(n16): x.locator("#pAdm [data-adt]").nth(i).click(); x.wait_for_timeout(350); en16(x, f"admin{i}"); tx16 += x.inner_text("#pAdm")
        ok(tag, "I5 🛡 Administración en inglés, con la solicitud pendiente", n16 == 5 and all(w in tx16 for w in ("Nora", "Olga", "Accept")), (n16, tx16))
        if x.locator("[data-nav=settings]:visible").count(): x.locator("[data-nav=settings]:visible").first.click()
        else: x.locator("[data-nav=more]:visible").first.click(); x.wait_for_timeout(200); x.locator("#menu button[data-i]", has_text="Settings").first.click()
        x.wait_for_timeout(300); x.locator("[data-vsub=acc]:visible").click(); x.wait_for_timeout(300); en16(x, "cuenta"); ok(tag, "I6 Ajustes → Mi cuenta en inglés", "alex@x.ee" in x.inner_text("#s_acc"), x.inner_text("#s_acc"))
        x.close(); k.close()
        ok(tag, "I2 con la interfaz en inglés no queda español en las pantallas, los tipos de pregunta ni la entrada del alumno", not malos, json.dumps(malos, ensure_ascii=False))
        for l in ("et", "ru", "es"):
            p.evaluate("l => { const s = document.getElementById('lang'); s.value = l; s.onchange({ target: s }); }", l); p.wait_for_timeout(200)
        ok(tag, "I3 cambiar de idioma sigue funcionando", p.evaluate("document.documentElement.lang") == "es")
        ok(tag, "Z sin errores de JavaScript", not errs, errs[:3]); b.close()

w = sys.argv[1] if len(sys.argv) > 1 else "all"
for m in ([False] if w == "d" else [True] if w == "m" else [False, True]): run(m)
print(f"\n{sum(res)}/{len(res)} correctas"); sys.exit(0 if all(res) else 1)
