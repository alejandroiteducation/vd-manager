"""Fase 14C · Editor del set y 14 tipos (modo demo).   python3 test-14c-demo.py [d|m|all]
   A. Editor del set como el de Blooket: columna izquierda (portada, título, Info, ⏱ tiempo para todas, ➕ Añadir pregunta, Importar de…, ▶ 📝 ⋯) y lista.
   B. ACEPTACIÓN: los 14 tipos (+ 🎲) se crean desde la ventana de pregunta, se previsualizan y se corrigen con la clave
      (en la vista previa: la respuesta correcta → ✔ y otra → ✘), y se guardan en setq en el modelo único (validan).
   C. Ventana: cambiar de tipo conserva lo que encaja · incorrectas automáticas · Sugerir · falta algo → no guarda · reglas (puntos, tildes) ·
      tiempo propio · imagen (ventana normal encima) · audio grabado · 🃏 desde Flashcards · Esc pregunta antes de perder cambios.
   D. Lista: duplicar · borrar con ↩ Deshacer · reordenar (Alt+↓) · ⏱ tiempo para todas · Info · seleccionar y cambiar en bloque ·
      importar de Flashcards, de una lista y de otro set.
   E. Límites del adaptador cerrados: compartir con código, exportar/importar JSON y CSV sin perder los tipos nuevos · Pizarra con tipos nuevos.
   M. Móvil 390 px: editor, ventana a pantalla completa, vista previa y guardar.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, json, os, traceback, tempfile, importlib.util
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("t140", os.path.join(HERE, "test-14-0-demo.py")); T = importlib.util.module_from_spec(_s); _s.loader.exec_module(T)
URL = T.URL; db = T.db; vis = T.vis; nav = T.nav
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra)[:500] if (extra and not cond) else ""))
def sets(p, u): return db(p, f"teachers/{u}/sets") or {}
def set_by(p, u, title): return next(((k, h) for k, h in sets(p, u).items() if h.get("titulo") == title), (None, None))
def qs_of(p, u, sid): return sorted((db(p, f"teachers/{u}/setq/{sid}") or {}).items(), key=lambda kv: kv[1].get("pos", 0))
def card(p, name): return p.locator("#bList .s14card", has=p.locator(".bname", has_text=name)).first
def to_sets(p):
    if vis(p, "#seWin.on"): p.locator("[data-w=cancel]").click(); p.wait_for_timeout(200); vis(p, "#modal.on") and p.click("#mOk")
    if vis(p, "#pSetEd [data-se=back]"): p.locator("#pSetEd [data-se=back]").click(); p.wait_for_timeout(400)
    nav(p, "banks", "Sets")
    if vis(p, "#nsBack"): p.click("#nsBack"); p.wait_for_timeout(300)
    if p.locator("[data-bcrumb='']").count() and vis(p, "[data-bcrumb='']"): p.locator("[data-bcrumb='']").first.click(); p.wait_for_timeout(300)
    if vis(p, "#bKind [data-skind=all]"): p.locator("#bKind [data-skind=all]").click(); p.wait_for_timeout(250)
    if vis(p, "#bSearch") and p.input_value("#bSearch"): p.fill("#bSearch", ""); p.wait_for_timeout(250)
def nrows(p): return p.locator("#seList .serow").count()
def add(p, tipo):
    p.locator("#pSetEd .seadd").first.click(); p.wait_for_selector("#seWin.on"); p.select_option("#swTipo", tipo); p.wait_for_timeout(250)
def prev_on(p):
    if not vis(p, "#seWin .sewprev"): p.locator("#seWin [data-w=prev]").click(); p.wait_for_timeout(300)
    p.wait_for_timeout(450)
def verdict(p): return "ok" if vis(p, "#swPrev .vqverdict.ok") else "bad" if vis(p, "#swPrev .vqverdict.bad") else None
def again(p): p.locator("#seWin [data-w=again]").click(); p.wait_for_timeout(300)
def save(p):
    p.locator("#seWin [data-w=save]").click(); p.wait_for_timeout(500)
    return not vis(p, "#seWin.on")
def pv(p, sel, text=None):
    loc = p.locator("#swPrev " + sel)
    return loc.filter(has_text=text).first if text is not None else loc.first
def tile(p, text): return p.locator("#swPrev .vqbank [data-vqin]").filter(has_text=text).first
def typein(p, v): p.fill("#swPrev [data-vqin2]", v); p.locator("#swPrev [data-vqok]").click(); p.wait_for_timeout(250)
def okidx(p): return p.evaluate("SE._st().W.I.opts.findIndex(o => o.ok)")

# ---------- los 14 tipos: cómo se rellenan y cómo se contestan en la vista previa ----------
def f_elegir(p):
    p.fill("#swTexto", "¿Qué animal ladra?")
    for i, v in enumerate(["el perro", "el gato", "la vaca", "el caballo"]): p.fill(f"[data-opt='{i}']", v)
def r_elegir(p, good): pv(p, "[data-vqo]", "el perro" if good else "el gato").click()
def f_vf(p): p.fill("#swTexto", "El perro ladra"); p.locator("[data-w=vf][data-v=true]").click(); p.wait_for_timeout(200)
def r_vf(p, good): pv(p, f"[data-vqvf={'true' if good else 'false'}]").click()
def f_intrusa(p):
    p.fill("#swIntr", "el lunes")
    for i, v in enumerate(["el perro", "el gato", "la vaca"]): p.fill(f"[data-oth='{i}']", v)
def r_intrusa(p, good): pv(p, "[data-vqo]", "el lunes" if good else "la vaca").click()
def f_hueco(p):
    p.fill("#swTexto", "Yo tengo fiebre")
    p.evaluate("() => { const ta = document.getElementById('swTexto'); ta.focus(); ta.setSelectionRange(3, 8); }")
    p.locator("[data-w=mark]").click(); p.wait_for_timeout(250)
    marked = p.input_value("#swTexto")
    p.fill("#swTexto", "Yo [tengo/tenía] fiebre"); p.wait_for_timeout(300)
    return marked
def r_hueco(p, good): p.fill("#swPrev .vqgapin", "tenía" if good else "estoy"); p.locator("#swPrev [data-vqok]").click()
def f_ordena(p): p.fill("#swTexto", "Yo tengo dolor_de_cabeza")
def r_ordena(p, good):
    for w in (["Yo", "tengo", "dolor de cabeza"] if good else ["tengo", "Yo", "dolor de cabeza"]): tile(p, w).click(); p.wait_for_timeout(120)
    p.locator("#swPrev [data-vqok]").click()
def f_letras(p): p.fill("#swTexto", "perro")
def r_letras(p, good):
    S = p.evaluate("SE._st().W.I.serp")
    if S:                                                                   # b5 (H5): 🐍 serpiente: el camino (bien) u otro camino de casillas contiguas (mal)
        n, cells, path = S["n"], S["cells"], S["path"]; L = len(path); word = "".join(cells[c] for c in path)
        def dfs(pth):
            if len(pth) == L: return pth if "".join(cells[c] for c in pth) != word else None
            cur = pth[-1]
            for x in (cur + 1, cur - 1, cur + n, cur - n):
                if 0 <= x < n * n and x not in pth and (abs(x - cur) == n or x // n == cur // n):
                    r = dfs(pth + [x])
                    if r: return r
            return None
        for c in (path if good else (dfs([path[0]]) or path)): p.locator(f"#swPrev [data-vqsn='{c}']").click(); p.wait_for_timeout(60)
        return
    for c in ("perro" if good else "orrep"): tile(p, c).click(); p.wait_for_timeout(100)
def f_anagrama(p): p.fill("#swTexto", "fiebre"); p.fill("#swPista", "palavik")
def r_anagrama(p, good): typein(p, "fiebre" if good else "fibre")
def f_traduce(p): p.fill("#swTexto", "estoy cansado"); p.select_option("#swLo", "es"); p.select_option("#swLd", "et"); p.fill("[data-tr='0']", "olen väsinud")
def r_traduce(p, good): typein(p, "olen väsinud" if good else "olen haige")
def f_dictado(p): p.fill("#swTexto", "estoy resfriado")
def r_dictado(p, good): typein(p, "Estoy resfriado." if good else "estoy resfriada")
def f_ahorcado(p): p.fill("#swTexto", "garganta"); p.fill("#swPista", "kurk")
def r_ahorcado(p, good):
    for c in ("gartn" if good else "bcdefh"): p.locator(f"#swPrev [data-vqlt='{c}']").click(); p.wait_for_timeout(80)
def f_clasifica(p):
    p.fill("#swTexto", "fiebre")
    for g in ["ESTAR", "TENER"]: p.fill("#swNewG", g); p.locator("[data-w=addgrp]").click(); p.wait_for_timeout(200)
def r_clasifica(p, good): pv(p, "[data-vqgr]", "TENER" if good else "ESTAR").click()
PARES = [("la cabeza", "pea"), ("la mano", "käsi"), ("el pie", "jalg")]
def f_relaciona(p):
    for i, (a, b) in enumerate(PARES): p.fill(f"[data-pa='{i}']", a); p.fill(f"[data-pb='{i}']", b)
def r_relaciona(p, good):
    if not good: pv(p, "[data-vql]", "la cabeza").click(); pv(p, "[data-vqr]", "käsi").click(); p.wait_for_timeout(450)
    for a, b in PARES: pv(p, "[data-vql]", a).click(); p.wait_for_timeout(60); p.locator("#swPrev [data-vqr]").filter(has_text=b).first.click(); p.wait_for_timeout(150)
def f_voz(p): p.fill("#swTexto", "Me duele la cabeza")
def r_voz(p, good): p.locator(f"#swPrev [data-vqman='{1 if good else 0}']").click()
def f_elegir_audio(p):
    for i, v in enumerate(["el perro", "el gato", "la vaca"]): p.fill(f"[data-opt='{i}']", v)
    p.locator("[data-w=opc][data-v=audio]").click(); p.wait_for_timeout(250)
def r_elegir_audio(p, good):
    i = okidx(p); n = p.locator("#swPrev [data-vqo]").count(); j = i if good else (i + 1) % n
    p.locator(f"#swPrev [data-vqo='{j}']").click()
TIPOS14 = ["elegir", "vf", "intrusa", "hueco", "ordena", "letras", "anagrama", "traduce", "dictado", "ahorcado", "clasifica", "relaciona", "voz", "elegir_audio"]

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile, accept_downloads=True,
                            permissions=["clipboard-read", "clipboard-write", "microphone"])
        p = ctx.new_page(); p.set_default_timeout(10000)
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e) + " " + str(getattr(e, "stack", ""))[:300]))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "ERR_" not in m.text else None)
        p.on("dialog", lambda d: d.accept())
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        u = T.inject(p); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1500)
        to_sets(p)
        if vis(p, "#s14Ok"): p.click("#s14Ok"); p.wait_for_timeout(200)
        if mobile: return run_mobile(p, b, tag, u)
        # ---------- A. editor del set ----------
        card(p, "Capitales").locator("[data-sedit]").click(); p.wait_for_selector("#pSetEd .serow"); p.wait_for_timeout(400)
        side = p.inner_text("#seSide")
        ok(tag + " A1 ✏ abre el editor nuevo (no el antiguo): columna izquierda con portada, título, Info, Tiempo para todas, Añadir pregunta, Importar de (Flashcards · Lista · Otro set), Jugar, Asignar, ⋯",
           vis(p, "#pSetEd") and not vis(p, "#pEdit") and all(x in side for x in ["Capitales", "Info", "Tiempo para todas", "Añadir pregunta", "Importar de", "Flashcards", "Lista/CSV/JSON", "Otro set", "Jugar", "Asignar"])
           and p.locator("#seSide [data-se=more]").count() == 1 and p.locator("#seSide .secover").count() == 1, side)
        rowt = p.inner_text("#seList")
        ok(tag + " A2 lista: nº · tipo · contenido · tiempo (15 s propio en negrita) · ⧉ · 🗑 · ⋮⋮", nrows(p) == 3 and "¿Capital de España?" in rowt and "Madrid" in rowt and p.locator("#seList .setime.own").count() == 1 and "15 s" in p.inner_text("#seList .setime.own")
           and p.locator("#seList [data-qdup]").count() == 3 and p.locator("#seList [data-qdel]").count() == 3 and p.locator("#seList [data-qdrag]").count() == 3, rowt)
        p.go_back(); p.wait_for_timeout(600)
        ok(tag + " A3 «Atrás» del navegador vuelve a la lista de Sets", vis(p, "#bList .s14card") and not vis(p, "#pSetEd"))
        # set nuevo para los 14 tipos
        to_sets(p); p.click("#bNew"); p.wait_for_selector("#nsTitle"); p.fill("#nsTitle", "Prueba 14C"); p.click("#nsGo"); p.wait_for_timeout(1200)
        sid, h = set_by(p, u, "Prueba 14C")
        ok(tag + " A4 «Crear set» manual → se abre el editor nuevo, vacío", sid and vis(p, "#pSetEd") and nrows(p) == 0 and "Todavía no hay preguntas" in p.inner_text("#seList"))
        # ---------- B. ACEPTACIÓN: los 14 tipos ----------
        passed = []
        for tp in TIPOS14:
            try:
                n0 = nrows(p); add(p, tp)
                extra = globals()["f_" + tp](p); prev_on(p)
                globals()["r_" + tp](p, True); p.wait_for_timeout(350); v1 = verdict(p)
                again(p); globals()["r_" + tp](p, False); p.wait_for_timeout(500); v2 = verdict(p)
                saved = save(p); n1 = nrows(p)
                good = v1 == "ok" and v2 == "bad" and saved and n1 == n0 + 1
                if tp == "hueco": good = good and extra == "Yo [tengo] fiebre"
                if good: passed.append(tp)
                ok(tag + f" B-{tp} se crea en la ventana, la vista previa corrige con la clave (correcta ✔, otra ✘) y se guarda" + (" · «Marcar hueco» pone los corchetes" if tp == "hueco" else ""),
                   good, f"v1={v1} v2={v2} saved={saved} n={n0}->{n1} {extra or ''} err={p.inner_text('#swErr') if vis(p, '#swErr') else ''}")
            except Exception as e:
                ok(tag + f" B-{tp} se crea, se previsualiza y se corrige", False, repr(e)[:300]); traceback.print_exc()
                if vis(p, "#seWin.on"): p.keyboard.press("Escape"); p.wait_for_timeout(200); vis(p, "#modal.on") and p.click("#mOk")
        # 🎲 automático
        add(p, "auto"); p.select_option("#swArt", "el"); p.fill("#swEs", "perro"); p.fill("#swEt", "koer"); p.locator("#swEs").dispatch_event("change"); p.wait_for_timeout(300); prev_on(p)
        a1 = vis(p, "#swPrev .vqbox"); again(p); a2 = vis(p, "#swPrev .vqbox"); img = p.locator("#seWin .swimgbtn img[data-img=im_perro]").count()
        ok(tag + " B15 🎲 automático: ficha de palabra con imagen automática; la vista previa enseña un ejemplo y 🔄 otro", a1 and a2 and img == 1 and save(p))
        L = qs_of(p, u, sid); tipos = [q.get("tipo") for _, q in L]
        aq = next((q for _, q in L if q.get("tipo") == "auto"), {})
        ok(tag + " B15b 🎲: se guardan artículo, palabra y traducción (escribir la palabra no hace perder lo que se escribe después)", (aq.get("palabra") or {}).get("es") == "perro" and aq["palabra"].get("art") == "el" and aq["palabra"].get("et") == "koer", aq)
        valid = p.evaluate("(qs) => qs.map(q => QM.validar(q))", [q for _, q in L])
        ok(tag + " B16 ACEPTACIÓN: 14/14 tipos creados, previsualizados y corregidos con la clave · en setq los 15 tipos en el modelo único y todos validan",
           len(passed) == 14 and sorted(set(tipos)) == sorted(TIPOS14 + ["auto"]) and all(len(v) == 0 for v in valid), f"passed={passed} tipos={tipos} valid={valid}")
        hd = sets(p, u)[sid]
        ok(tag + " B17 cabecera al día: n = 3 (🎲 y Elegir) + nx = 12 (tipos nuevos) · grupos ESTAR y TENER", hd.get("n") == 3 and hd.get("nx") == 12 and sorted(hd.get("grupos") or []) == ["ESTAR", "TENER"], hd)
        byt = {q["tipo"]: (k, q) for k, q in L}
        ok(tag + " B18 se guarda lo de cada tipo: hueco [tengo/tenía], ordena con _, relaciona 3 parejas, traduce es → et, elegir con audio (opciones audio, voz automática), dictado con voz automática",
           byt["hueco"][1]["texto"] == "Yo [tengo/tenía] fiebre" and byt["ordena"][1]["texto"] == "Yo tengo dolor_de_cabeza" and len(byt["relaciona"][1]["pares"]) == 3
           and byt["traduce"][1].get("idioma") == "et" and byt["traduce"][1].get("idioma_o") == "es" and byt["elegir_audio"][1].get("opciones") == "audio" and (byt["elegir_audio"][1].get("media") or {}).get("aud") == "tts"
           and (byt["dictado"][1].get("media") or {}).get("aud") == "tts", byt)
        # volver a abrir: todo sigue en su sitio
        p.locator(f"#seList [data-qid='{byt['relaciona'][0]}'] [data-qopen]").click(); p.wait_for_selector("#seWin.on")
        ok(tag + " B19 al reabrir una pregunta, la ventana trae lo guardado (Relaciona: las 3 parejas)", [p.input_value(f"[data-pa='{i}']") for i in range(3)] == [a for a, _ in PARES] and p.input_value("#swTipo") == "relaciona")
        p.locator("[data-w=cancel]").click(); p.wait_for_timeout(250)
        # ---------- C. ventana ----------
        p.locator(f"#seList [data-qid='{byt['elegir'][0]}'] [data-qopen]").click(); p.wait_for_selector("#seWin.on")
        p.select_option("#swTipo", "traduce"); p.wait_for_timeout(250); c1 = (p.input_value("#swTexto"), p.input_value("[data-tr='0']"))
        p.select_option("#swTipo", "intrusa"); p.wait_for_timeout(250); c2 = p.input_value("#swIntr")
        p.select_option("#swTipo", "elegir"); p.wait_for_timeout(250)
        ok(tag + " C1 cambiar de tipo conserva lo que encaja: Elegir → Traduce (enunciado y la correcta como traducción) → Intrusa (la correcta como intrusa)", c1 == ("¿Qué animal ladra?", "el perro") and c2 == "el perro", (c1, c2))
        p.keyboard.press("Escape"); p.wait_for_timeout(300); c3 = vis(p, "#modal.on"); p.click("#mOk"); p.wait_for_timeout(250)
        ok(tag + " C2 Esc con cambios: pregunta antes de salir sin guardar y no cambia nada", c3 and not vis(p, "#seWin.on") and qs_of(p, u, sid)[0][1]["tipo"] == "elegir")
        add(p, "elegir"); p.fill("#swTexto", "¿Qué es?"); p.fill("[data-opt='0']", "el perro"); p.check("#swAuto"); prev_on(p)
        opts = p.locator("#swPrev [data-vqo]").all_inner_texts()
        ok(tag + " C3 incorrectas automáticas: 4 opciones, la correcta + 3 del set, sin repetir", len(opts) == 4 and "el perro" in opts and len(set(opts)) == 4, opts)
        p.locator("[data-w=suggest]").click(); p.wait_for_timeout(250); sug = [p.input_value(f"[data-opt='{i}']") for i in range(1, 4)]
        ok(tag + " C4 🎲 Sugerir rellena las incorrectas con respuestas del set (se pueden retocar)", all(sug) and "el perro" not in sug, sug)
        p.fill("[data-opt='0']", ""); p.fill("[data-opt='1']", ""); p.fill("[data-opt='2']", ""); p.fill("[data-opt='3']", ""); p.uncheck("#swAuto")
        p.locator("#seWin [data-w=save]").click(); p.wait_for_timeout(300); er = p.inner_text("#swErr")
        ok(tag + " C5 si falta algo no se guarda y dice qué falta", vis(p, "#seWin.on") and "Falta" in er and "respuesta" in er.lower(), er)
        p.fill("[data-opt='0']", "el perro"); p.check("#swAuto")
        p.locator("[data-w=reglas]").click(); p.wait_for_timeout(200); p.select_option("#swPts", "2"); p.fill("#swExpl", "guau"); p.fill("#swTime", "30")
        p.locator("[data-w=img]").click(); p.wait_for_selector("#modal.on"); c6 = p.evaluate("getComputedStyle(document.getElementById('modal')).zIndex > getComputedStyle(document.getElementById('seWin')).zIndex")
        p.fill("#kQ", "perro"); p.wait_for_timeout(200); p.locator("#kAll [data-id=im_perro]").click(); p.wait_for_timeout(400)
        c6b = p.locator("#seWin .swimgbtn img[data-img=im_perro]").count() == 1 and vis(p, "#seWin.on")
        ok(tag + " C6 imagen: la ventana de imágenes sale encima de la de la pregunta y la imagen elegida queda puesta", c6 and c6b)
        p.locator("[data-w=aud][data-v=rec]").click(); p.wait_for_timeout(200); p.locator("[data-w=rec]").click(); p.wait_for_timeout(1600)
        if vis(p, "[data-w=recstop]"): p.locator("[data-w=recstop]").click()
        p.wait_for_timeout(900); c7 = vis(p, "[data-w=recplay]")
        sv = save(p); L2 = qs_of(p, u, sid); q2 = L2[-1][1]; aid = (q2.get("media") or {}).get("aud", "")
        ok(tag + " C7 audio grabado (micrófono de prueba): se graba, se guarda en auddata y la pregunta lo usa", c7 and sv and aid.startswith("a") and bool(db(p, f"teachers/{u}/auddata/{aid}")) and bool(db(p, f"teachers/{u}/auds/{aid}")), q2)
        ok(tag + " C8 reglas y tiempo propio guardados (puntos ×2, explicación, 30 s; b5: sin tildes por pregunta) y la fila lo enseña (×2, 30 s en negrita, 🖼)",
           q2.get("puntos") == 2 and not q2.get("tildes") and q2.get("expl") == "guau" and q2.get("tiempo") == 30 and (q2.get("media") or {}).get("img") == "im_perro"
           and "×2" in p.inner_text("#seList .serow:last-child") and "30 s" in p.inner_text("#seList .serow:last-child .setime.own"), q2)
        add(p, "elegir_audio"); p.locator("[data-w=fc]").click(); p.wait_for_selector("#modal.on"); p.wait_for_timeout(400)
        p.locator("#fpL [data-fw]").filter(has_text="perro").first.click(); p.wait_for_timeout(300)
        c9 = p.input_value("[data-opt='0']"); fcimg = p.locator("#seWin .swimgbtn img[data-img=im_perro]").count()
        p.check("#swAuto"); sv9 = save(p); q9 = qs_of(p, u, sid)[-1][1]
        ok(tag + " C9 🃏 desde Flashcards: copia la palabra (la correcta) y su imagen; se guarda con la ficha de origen", c9.endswith("perro") and fcimg == 1 and sv9 and ((q9.get("media") or {}).get("fc") or {}).get("set") == "v1", q9)
        # ---------- D. lista ----------
        n0 = nrows(p); first = qs_of(p, u, sid)[0][0]
        p.locator("#seList .serow").first.locator("[data-qdup]").click(); p.wait_for_timeout(500); d1 = nrows(p) == n0 + 1 and len(qs_of(p, u, sid)) == n0 + 1
        p.locator("#seList .serow").nth(1).locator("[data-qdel]").click(); p.click("#mOk"); p.wait_for_timeout(500); d2a = nrows(p) == n0
        p.locator(".seundo button").click(); p.wait_for_timeout(600); d2b = nrows(p) == n0 + 1
        ok(tag + " D1 ⧉ duplicar y 🗑 borrar con ↩ Deshacer (vuelve en su sitio)", d1 and d2a and d2b and qs_of(p, u, sid)[1][1]["tipo"] == "elegir")
        p.locator("#seList .serow").nth(1).locator("[data-qdel]").click(); p.click("#mOk"); p.wait_for_timeout(500)
        p.locator("#seList .serow").first.locator("[data-qopen]").focus(); p.keyboard.press("Alt+ArrowDown"); p.wait_for_timeout(600)
        order = [k for k, _ in qs_of(p, u, sid)]
        ok(tag + " D2 Alt+↓ cambia el orden (se guarda pos)", order[1] == first and order[0] != first, order[:3])
        p.locator("#seSide [data-se=timeall]").click(); p.wait_for_selector("#taT"); p.fill("#taT", "45"); p.click("#taOk"); p.wait_for_timeout(600)
        hd = sets(p, u)[sid]; owns = [q for _, q in qs_of(p, u, sid) if "tiempo" in q]
        ok(tag + " D3 ⏱ tiempo para todas: el set pasa a 45 s y ninguna pregunta se queda con tiempo propio", hd.get("tiempo") == 45 and not owns and p.locator("#seList .setime.own").count() == 0 and "45 s" in p.inner_text("#seList"))
        p.locator("#seSide [data-se=info]").first.click(); p.wait_for_selector("#siT"); p.fill("#siT", "Prueba 14C bis"); p.fill("#siG", "TENER, ESTAR, SER"); p.click("#siOk"); p.wait_for_timeout(600)
        hd = sets(p, u)[sid]
        ok(tag + " D4 ✏ Info: título y grupos del set (y la columna izquierda se actualiza)", hd.get("titulo") == "Prueba 14C bis" and hd.get("grupos") == ["TENER", "ESTAR", "SER"] and "Prueba 14C bis" in p.inner_text("#seSide"), hd)
        p.locator("#pSetEd [data-se=selmode]").first.click(); p.wait_for_timeout(250)
        ids = [k for k, q in qs_of(p, u, sid) if q["tipo"] in ("vf", "intrusa")]
        for k in ids: p.locator(f"#seList [data-qid='{k}'] [data-qsel]").check()
        p.locator("#seSelBar [data-se=bulk]").click(); p.wait_for_timeout(200); p.locator("#menu button", has_text="Puntos").click(); p.wait_for_selector("#bfV"); p.select_option("#bfV", "jefe"); p.click("#bfOk"); p.wait_for_timeout(500)
        pts = [db(p, f"teachers/{u}/setq/{sid}/{k}/puntos") for k in ids]
        ok(tag + " D5 seleccionar y cambiar en bloque (2 preguntas → puntos 👑 jefe)", pts == ["jefe", "jefe"] and p.locator("#seList .serow.sel").count() == 2, pts)
        p.locator("#seSelBar [data-se=selmode]").click(); p.wait_for_timeout(200)
        n0 = nrows(p); p.locator("#seSide [data-se=imppaste]").click(); p.wait_for_selector("#seImpText"); p.select_option("#seImpTipo", "traduce")
        p.fill("#seImpText", "casa ; maja\nmesa ; laud"); p.wait_for_timeout(500); lbl = p.inner_text("#seImpGo"); p.click("#seImpGo"); p.wait_for_timeout(700)
        ok(tag + " D6 Importar de una lista (panel dentro del editor, con el tipo): «Añadir 2 preguntas» → +2 Traduce", "2" in lbl and nrows(p) == n0 + 2 and [q["tipo"] for _, q in qs_of(p, u, sid)][-2:] == ["traduce", "traduce"], lbl)
        n0 = nrows(p); p.locator("#seSide [data-se=impfc]").click(); p.wait_for_selector("#ifT"); p.locator("[data-vp=v1]").check(); p.select_option("#ifT", "letras"); p.click("#ifOk"); p.wait_for_timeout(800)
        ok(tag + " D7 Importar de Flashcards con el tipo elegido (Ordena las letras): las palabras se copian", nrows(p) >= n0 + 2 and [q["tipo"] for _, q in qs_of(p, u, sid)][-1] == "letras")
        n0 = nrows(p); p.locator("#seSide [data-se=impset]").click(); p.wait_for_selector("#isS")
        p.select_option("#isS", label=p.locator("#isS option", has_text="Capitales").first.inner_text()); p.click("#isOk"); p.wait_for_selector("#isGo"); p.click("#isGo"); p.wait_for_timeout(800)
        ok(tag + " D8 Importar de otro set (Capitales: sus 3 preguntas)", nrows(p) == n0 + 3)
        # ---------- E. adaptador: compartir, exportar/importar, Pizarra ----------
        full = [q for _, q in qs_of(p, u, sid)]; tset = sorted(q["tipo"] for q in full)
        p.locator("#seSide [data-se=more]").click(); p.wait_for_timeout(200); p.locator("#menu button", has_text="Compartir").click(); p.wait_for_selector("#shNew"); p.click("#shNew"); p.wait_for_timeout(800)
        code = sets(p, u)[sid].get("share"); sh = db(p, f"shares/{code}") or {}
        pk = ((sh.get("pkg") or {}).get("banks") or [{}])[0]
        ok(tag + " E1 compartir con código: el paquete (v2) lleva todas las preguntas con sus tipos y el audio grabado (y las fichas antiguas para las versiones anteriores)",
           code and (sh.get("pkg") or {}).get("version") == 2 and sorted(q["tipo"] for q in pk.get("preguntas", [])) == tset and len(pk.get("cards", [])) == len([q for q in full if q["tipo"] in ("auto", "elegir", "elegir_audio")]) and len((sh.get("pkg") or {}).get("audios") or {}) == 1, (code, len(pk.get("preguntas", [])), len(pk.get("cards", []))))
        p.keyboard.press("Escape"); p.wait_for_timeout(200)
        to_sets(p); p.click("#bMore"); p.wait_for_timeout(200); p.locator("#menu button", has_text="Importar").first.click(); p.wait_for_selector("#iuCode"); p.fill("#iuCode", code); p.click("#iuGo"); p.wait_for_selector("#ipOk")
        p.fill("#ipName", "Recibido 14C"); p.click("#ipOk"); p.wait_for_timeout(1500)
        rid_, rh = set_by(p, u, "Recibido 14C"); rq = [q for _, q in qs_of(p, u, rid_)] if rid_ else []
        raud = [(q.get("media") or {}).get("aud") for q in rq if (q.get("media") or {}).get("aud", "tts") != "tts"]
        ok(tag + " E2 recibir con el código: set nuevo con las mismas preguntas y tipos (también los nuevos), audio copiado, y se abre en el editor",
           rid_ and sorted(q["tipo"] for q in rq) == tset and rh.get("nx") == sets(p, u)[sid].get("nx") and len(raud) == 1 and raud[0] != (full[[i for i, q in enumerate(full) if (q.get("media") or {}).get("aud", "tts") != "tts"][0]].get("media") or {}).get("aud") and bool(db(p, f"teachers/{u}/auddata/{raud[0]}")) and vis(p, "#pSetEd"),
           (rid_, len(rq), raud))
        to_sets(p); card(p, "Prueba 14C bis").locator("[data-smore]").click(); p.wait_for_timeout(200); p.locator("#menu button", has_text="Exportar").click(); p.wait_for_selector("#xF")
        p.locator("#xF [data-f=json]").click()
        with p.expect_download() as dl: p.click("#xOk")
        jpath = os.path.join(tempfile.mkdtemp(), dl.value.suggested_filename); dl.value.save_as(jpath); pkg = json.load(open(jpath, encoding="utf-8"))
        ok(tag + " E3 exportar JSON: paquete v2 con todas las preguntas", pkg.get("version") == 2 and sorted(q["tipo"] for q in pkg["banks"][0]["preguntas"]) == tset)
        p.click("#bMore"); p.wait_for_timeout(200); p.locator("#menu button", has_text="Importar").first.click(); p.wait_for_selector("#iuIn", state="attached")
        p.set_input_files("#iuIn", jpath); p.wait_for_selector("#ipOk"); p.fill("#ipName", "Importado JSON"); p.click("#ipOk"); p.wait_for_timeout(1500)
        jid, _ = set_by(p, u, "Importado JSON"); jq = [q for _, q in qs_of(p, u, jid)] if jid else []
        ok(tag + " E4 importar ese JSON: el set vuelve con todos sus tipos", jid and sorted(q["tipo"] for q in jq) == tset, len(jq))
        to_sets(p); card(p, "Prueba 14C bis").locator("[data-smore]").click(); p.wait_for_timeout(200); p.locator("#menu button", has_text="Exportar").click(); p.wait_for_selector("#xF")
        p.locator("#xF [data-f=csv]").click(); hlp = p.inner_text("#xHelp")
        with p.expect_download() as dl: p.click("#xOk")
        cpath = os.path.join(tempfile.mkdtemp(), dl.value.suggested_filename); dl.value.save_as(cpath); csv = open(cpath, encoding="utf-8-sig").read()
        ok(tag + " E5 exportar CSV: una fila por pregunta con las columnas del importador (tipo, texto, correcta…)", csv.splitlines()[0].startswith("tipo;texto") and len([l for l in csv.splitlines() if l.strip()]) == len(full) + 1 and "importador" in hlp, csv[:200])
        p.click("#bMore"); p.wait_for_timeout(200); p.locator("#menu button", has_text="Importar").first.click(); p.wait_for_selector("#iuIn", state="attached")
        p.set_input_files("#iuIn", cpath); p.wait_for_selector("#ipOk"); p.fill("#ipName", "Importado CSV"); p.click("#ipOk"); p.wait_for_timeout(1500)
        cid, _ = set_by(p, u, "Importado CSV"); cq = [q for _, q in qs_of(p, u, cid)] if cid else []
        strip = lambda q: {k: v for k, v in q.items() if k not in ("pos", "media")}
        same = cid and len(cq) == len(full) and all(strip(a) == strip(b) for a, b in zip(full, cq))
        ok(tag + " E6 importar ese CSV: las mismas preguntas, campo a campo (tipos, huecos, parejas, reglas…)", same, [(strip(a), strip(b)) for a, b in zip(full, cq) if strip(a) != strip(b)][:3])
        pc = p.evaluate("([qs, g]) => SE._print(qs, g)", [full, sets(p, u)[sid].get("grupos") or []])
        newc = [c for c, q in zip(pc, full) if q["tipo"] not in ("auto", "elegir", "elegir_audio")]
        ok(tag + " E8 imprimir (Word/PDF/PowerPoint): 🎲 y Elegir como siempre y cada tipo nuevo como «enunciado → solución»",
           len(pc) == len(full) and all(c.get("type") == "q" and c.get("q") and c.get("a") for c in newc) and any("______" in c["q"] for c in newc) and any("TENER" in c["q"] for c in newc), newc[:3])
        # Pizarra con los tipos nuevos
        to_sets(p); card(p, "Prueba 14C bis").locator("[data-smore]").click(); p.wait_for_timeout(200); p.locator("#menu button", has_text="Pizarra").click(); p.wait_for_selector("#bdGo"); p.wait_for_timeout(400)
        stxt = p.inner_text("#sBoard"); has_chip = "Usa las" in stxt or "no se usa" in stxt          # 14D·b2: la Pizarra usa el motor común para todo (ya no hay chip 🆕: dice qué usa del set)
        p.locator("[data-bm=boss]").click(); p.wait_for_timeout(250); p.fill("#bdQ", "20"); p.click("#bdGo"); p.wait_for_timeout(700)
        seen, answered, manual = set(), 0, 0
        for _ in range(20):
            if not vis(p, "#bdQ"): break
            tv = p.get_attribute("#bdQ .vqbox", "data-vqtipo") if p.locator("#bdQ .vqbox").count() else None
            if tv: seen.add(tv)
            if p.locator("#bdQ [data-vqo]:not([disabled])").count(): p.locator("#bdQ [data-vqo]").first.click(); p.wait_for_timeout(300); answered += vis(p, ".bdres")
            elif p.locator("#bdQ [data-vqvf]:not([disabled])").count(): p.locator("#bdQ [data-vqvf]").first.click(); p.wait_for_timeout(300); answered += vis(p, ".bdres")
            elif p.locator("#bdQ [data-vqg]:not([disabled])").count(): p.locator("#bdQ [data-vqg]").first.click(); p.wait_for_timeout(300); answered += vis(p, ".bdres")   # 14D: también Clasifica (antes dependía de que salieran V/F o Intrusa: prueba inestable)
            elif vis(p, "#bdRev"): p.click("#bdRev"); p.wait_for_timeout(200); manual += 1; p.click("#bdOk"); p.wait_for_timeout(300); continue
            if vis(p, "#bdNext"): p.click("#bdNext"); p.wait_for_timeout(300)
            elif vis(p, "#bdSkip"): p.click("#bdSkip"); p.wait_for_timeout(300)
            if vis(p, "#bdAgain") or not vis(p, "#bdQ"): break
        ok(tag + " E7 Pizarra (sin conexión) con los tipos nuevos: la configuración dice qué usa del set (motor común, bloque 2), se dibujan con la pieza común, las de tocar se puntúan solas y las de escribir/hablar las marca el profesor",
           has_chip and len(seen) >= 3 and answered >= 1 and manual >= 1, (has_chip, seen, answered, manual))
        p.locator("#bdBack").click(); p.wait_for_timeout(500)
        b.close()

def run_mobile(p, b, tag, u):
    card(p, "Capitales").locator("[data-sedit]").click(); p.wait_for_selector("#pSetEd .serow"); p.wait_for_timeout(400)
    w = p.evaluate("document.documentElement.scrollWidth")
    ok(tag + " M1 editor en el móvil: columna izquierda arriba, lista debajo, sin barra horizontal", vis(p, "#seSide") and nrows(p) == 3 and w <= 392, w)
    add(p, "vf"); box = p.locator("#seWin .sewbox").bounding_box()
    ok(tag + " M2 la ventana de pregunta ocupa toda la pantalla", box and box["width"] >= 385 and box["x"] <= 2, box)
    f_vf(p); prev_on(p); r_vf(p, True); p.wait_for_timeout(300); v = verdict(p); sv = save(p)
    ok(tag + " M3 V/F: vista previa ✔ y se guarda", v == "ok" and sv and nrows(p) == 4)
    add(p, "dictado"); p.fill("#swTexto", "hola"); p.go_back(); p.wait_for_timeout(500); asked = vis(p, "#modal.on")
    if asked: p.click("#mOk"); p.wait_for_timeout(300)
    ok(tag + " M4 «Atrás» del móvil cierra la ventana de pregunta (avisa si hay cambios) y se queda en el editor", asked and not vis(p, "#seWin.on") and vis(p, "#pSetEd") and nrows(p) == 4)
    b.close()

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    for m in ([False, True] if mode == "all" else [mode == "m"]):
        try: run(m)
        except Exception as e: traceback.print_exc(); ok(("M" if m else "D") + " sin errores inesperados", False, repr(e))
    bad = [e for e in errs]
    ok("sin errores de página", not bad, bad[:5])
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); print("errores de página: " + ("ninguno" if not bad else str(len(bad))))
    sys.exit(0 if n == len(res) else 1)
