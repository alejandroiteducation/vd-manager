"""Fase 14.0 · cimientos (modo demo).   python3 test-14-0-demo.py [d|m|all]
   0. Cuenta «v0.33»: datos antiguos con el formato anterior (menú de la v0.33) → se publican enlaces (parejas, flashcards, plantilla) y unos deberes.
   A. Primera vez con la v0.34: copia de seguridad, migración comprobada, lo antiguo intacto, aviso, menú nuevo (Flashcards · Sets · Favoritos),
      todo en su sitio (Sets, Plantillas, Guardadas, Enlaces, Flashcards, carpetas, editor con las mismas fichas).
   B. Jugar y deberes con un set migrado · los enlaces publicados antes siguen abriendo · volver a publicar / retirar desde el set.
   C. ⭐ Favoritos (sets, plantillas y plantillas clásicas).
   D. Vigilante: después de todo lo anterior, lo antiguo sigue byte a byte como estaba (nada escribe en banks/cards/ex/library).
   E. Imágenes de las fichas: «Quitar imagen» se respeta (Flashcards y Sets) · «↺ Automática» · «🗑 Borrar imagen» (aviso de N fichas, papelera, recuperar).
   F. Ajustes → Datos: estado, copia descargable, ↩ Deshacer (menú y datos de antes con lo cambiado) y 🔁 volver al formato nuevo.
   M. Móvil 390 px: aviso, barra y «Más», Plantillas, ☆ y Favoritos, «Quitar imagen».
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, json, os, re, time, traceback
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
URL = os.environ.get("VDM_URL", "http://localhost:8765/index.html")
BASE = URL.rsplit("/", 1)[0] + "/"
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra)[:400] if (extra and not cond) else ""))
DB = "JSON.parse(localStorage.getItem('vdmDemoDB')||'{}')"
def db(p, path): return p.evaluate(f"(path) => {{ let o = {DB}; for (const k of path.split('/')) {{ if (o == null) return null; o = o[k]; }} return o ?? null; }}", path)
def uid(p): return p.evaluate("JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid")
def vis(p, sel):
    try: return p.locator(sel).first.is_visible()
    except Exception: return False
def nav(p, k, label):
    if k in ("vlib", "cl", "banks", "vid") and not p.locator(f"[data-nav={k}]:visible").count() and p.locator("[data-nav=mat]:visible").count(): p.locator("[data-nav=mat]:visible").first.click(); p.wait_for_timeout(300)      # v0.44-b1 (R4): en el móvil están dentro de «Material»
    if p.locator(f"[data-nav={k}]:visible").count(): p.locator(f"[data-nav={k}]:visible").first.click()
    else: p.locator("[data-nav=more]:visible").first.click(); p.wait_for_timeout(250); p.locator("#menu button[data-i]", has_text=label).first.click()
    p.wait_for_timeout(500)
def tab(p, k):
    """14B: Sets ya no tiene pestañas: «sets»/«tpl» = filtro de la lista · «saved» = 📡 Partidas › 💾 Guardadas · «links» = 🎬 Vídeos › 🔗 Enlaces"""
    if k in ("sets", "tpl"):
        if not vis(p, "#bKind"): nav(p, "banks", "Sets")
        p.locator(f"#bKind [data-skind={'all' if k == 'sets' else 'tpl'}]").click()
    elif k == "saved": nav(p, "games", "Partidas"); p.locator("[data-vsub=saved]:visible").first.click()
    elif k == "links": nav(p, "vid", "Vídeos"); p.locator("[data-vidsub=links]").click()
    p.wait_for_timeout(450)
def navtext(p, mobile):
    if not mobile: return p.inner_text("#side")
    t = p.inner_text("#bnav") + "\n" + p.inner_text("#mtabs"); p.locator("[data-nav=more]:visible").first.click(); p.wait_for_timeout(250); t += "\n" + p.inner_text("#menu"); p.keyboard.press("Escape"); p.wait_for_timeout(150); return t
PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
OLDKEYS = ["banks", "cards", "bankfolders", "ex", "library"]

def old_data():
    img = lambda n: {"name": n, "key": n, "w": 1, "h": 1, "size": 10, "createdAt": 1}
    return {
        "images": {"im_perro": img("perro"), "im_gato": img("gato"), "im_vaca": img("vaca")},
        "imgdata": {"im_perro": PNG, "im_gato": PNG, "im_vaca": PNG},
        "groups": {"g1": {"name": "7A", "createdAt": 1}},
        "bankfolders": {"f1": {"name": "Carpeta 7", "parent": "", "order": 1}},
        "banks": {"b1": {"name": "Animales", "desc": "granja", "folder": "f1", "n": 4, "nw": 3, "nq": 1, "cover": "im_perro", "createdAt": 100, "updatedAt": 200},
                  "b2": {"name": "Capitales", "folder": "", "n": 3, "nw": 0, "nq": 3, "createdAt": 100, "updatedAt": 150}},
        "cards": {"b1": {"w1": {"type": "word", "es": "perro", "art": "el", "syl": "pe-rro", "et": "koer", "img": "im_perro", "pos": 0, "tm": 20},
                         "w2": {"type": "word", "es": "gato", "art": "el", "et": "kass", "img": "im_gato", "pos": 1},
                         "w3": {"type": "word", "es": "vaca", "art": "la", "et": "lehm", "img": "im_vaca", "imgM": True, "pos": 2},
                         "q1": {"type": "q", "q": "¿Qué animal ladra?", "a": "el perro", "alt": "perro", "w1": "el gato", "w2": "la vaca", "qet": "Kes haugub?", "exp": "guau", "pos": 3}},
                  "b2": {"c1": {"type": "q", "q": "¿Capital de España?", "a": "Madrid", "w1": "Roma", "w2": "París", "w3": "Lisboa", "pos": 0},
                         "c2": {"type": "q", "q": "¿Capital de Estonia?", "a": "Tallin", "alt": "Tallinn", "w1": "Riga", "w2": "Vilna", "pos": 1},
                         "c3": {"type": "q", "q": "¿Capital de Francia?", "a": "París", "w1": "Madrid", "pos": 2, "tm": 15}}},
        "stats": {"b1": {"w|perro": {"n": 5, "ok": 4}}},
        "ex": {"e1": {"name": "Sopa de animales", "tpl": "sopa", "style": "aula", "lang": "es", "items": [{"a": "perro"}, {"a": "gato"}, {"a": "vaca"}, {"a": "caballo"}, {"a": "oveja"}], "createdAt": 10, "updatedAt": 20}},
        "library": {"p1": {"type": "pz", "name": "Parejas de animales", "order": 2, "parent": None, "cfg": {"kind": "pairs", "banks": ["b1"], "n": 3, "a": "es", "b": "et"}, "createdAt": 5, "updatedAt": 30},
                    "a1": {"type": "act", "name": "Classic guardado", "cfg": {"banks": ["b1"], "game": "classic", "mod": "ffa"}, "order": 0, "createdAt": 5, "updatedAt": 5},
                    "lk": {"type": "link", "name": "Escape room", "url": "https://example.com/escape", "order": 0, "createdAt": 5}},
        "vlib": {"s": {"v1": {"name": "Granja", "folder": "", "cols": [{"id": "img", "type": "img", "label": "Imagen"}, {"id": "es", "type": "text", "lang": "es", "label": "Español", "art": True, "syl": True}, {"id": "et", "type": "text", "lang": "et", "label": "Estonio"}], "n": 3, "order": 0, "createdAt": 1, "updatedAt": 1}},
                 "c": {"v1": {"c1": {"v": {"es": "perro", "et": "koer"}, "img": "im_perro", "pos": 0}, "c2": {"v": {"es": "gato", "et": "kass"}, "pos": 1}, "c3": {"v": {"es": "vaca", "et": "lehm"}, "img": "im_vaca", "imgM": True, "pos": 2}}}},
    }

def inject(p, extra=None):
    u = uid(p); d = p.evaluate(DB); T = d.setdefault("teachers", {}).setdefault(u, {})
    for k in ["sets", "setq", "setx", "setfolders", "mig14", "bak"]: T.pop(k, None)
    T.update(old_data()); T.update(extra or {})
    p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d); return u
def oldsnap(p, u): return json.dumps({k: db(p, f"teachers/{u}/{k}") for k in OLDKEYS}, sort_keys=True, ensure_ascii=False)
def card_by_name(p, name):
    return p.locator(".bcard", has=p.locator(".bname", has_text=name)).first
def edit_row(p, word):
    """fila del editor de Sets que contiene la palabra (14C: editor nuevo, #pSetEd)"""
    return p.locator("#seList .serow", has=p.locator(".setxt", has_text=word)).first
def open_q(p, word):
    edit_row(p, word).locator("[data-qopen]").click(); p.wait_for_selector("#seWin.on"); p.wait_for_timeout(250)
def save_q(p): p.locator("#seWin [data-w=save]").click(); p.wait_for_timeout(700)
def vl_row(p, word): return p.locator("#vlEd tr[data-id]", has=p.locator(f"input[value='{word}'], textarea:text-is('{word}')")).first

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile, accept_downloads=True)
        p = ctx.new_page(); p.set_default_timeout(10000)
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "ERR_" not in m.text else None)
        p.on("dialog", lambda d: d.accept())
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600)
        if mobile: return run_mobile(p, b, tag)
        # ---------- 0. cuenta con el formato anterior (como la v0.33) ----------
        u = inject(p, {"mig14": {"ok": False, "off": True, "at": 1}})
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        t = navtext(p, False)
        ok(tag + " 0.1 formato anterior → menú de la v0.33 (📚 Biblioteca · 🎮 Actividades · 🧩 Ejercicios, sin Favoritos)", "Biblioteca" in t and "Actividades" in t and "Ejercicios" in t and "Favoritos" not in t, t)
        pz = p.evaluate("PZ.publish('p1', true)"); p.wait_for_timeout(400)
        vlc = p.evaluate("VL.publish('v1', {quiet: true})"); p.wait_for_timeout(400)
        nav(p, "pz", "Ejercicios")
        p.evaluate("() => { EX.publish('e1'); }"); p.wait_for_selector("#pdOk"); p.locator("[name=pm][value=free]").check(); p.click("#pdOk"); p.wait_for_timeout(900)
        exc = [k for k, x in (db(p, f"teachers/{u}/tasks") or {}).items() if x.get("id") == "e1"]
        p.keyboard.press("Escape"); p.wait_for_timeout(200)
        p.evaluate("HW.create({banks:['b2']})"); p.wait_for_selector("#hfGo"); p.wait_for_timeout(300)
        if not p.locator("#pHw .chip.on").count(): p.locator("#pHw .chip").first.click(); p.wait_for_timeout(100)
        p.fill("#hfTitle", "Deberes de capitales"); p.click("#hfGo"); p.wait_for_timeout(1300)
        hw0 = [k for k, h in (db(p, "hw") or {}).items() if h.get("title") == "Deberes de capitales"]
        ok(tag + " 0.2 publicados con el formato anterior: parejas, flashcards, plantilla y deberes", bool(pz) and bool(vlc) and len(exc) == 1 and len(hw0) == 1 and db(p, f"teachers/{u}/library/p1/pub") == pz, (pz, vlc, exc, hw0))
        exc = exc[0] if exc else ""
        OLD = oldsnap(p, u)
        p.evaluate(f"(u) => {{ const d = {DB}; delete d.teachers[u].mig14; localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }}", u)   # primera vez con la v0.34
        # ---------- A. migración ----------
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1500)
        T = db(p, f"teachers/{u}")
        st = T.get("mig14") or {}
        ok(tag + " A1 migración automática y comprobada (2 sets, 1 plantilla, 1 plantilla clásica, 7 preguntas, 1 carpeta)", st.get("ok") and st.get("n") == {"q": 2, "ex": 1, "pz": 1, "preguntas": 7, "carpetas": 1}, st)
        bak = (T.get("bak") or {}).get(st.get("bak") or "-") or {}
        ok(tag + " A2 copia de seguridad con TODO lo antiguo (sets, fichas, carpetas, plantillas, library)", json.dumps({k: bak.get(k) for k in OLDKEYS}, sort_keys=True, ensure_ascii=False) == OLD, list(bak.keys()))
        ok(tag + " A3 mismos ids: estadísticas, deberes y enlaces siguen apuntando bien", set(T["sets"]) == {"b1", "b2", "e1", "p1"} and T["sets"]["p1"].get("pub") == pz and T["stats"]["b1"]["w|perro"]["n"] == 5)
        ok(tag + " A4 preguntas en el modelo único (palabra → «auto», pregunta → «Elegir» con alternativas)", T["setq"]["b1"]["w1"]["tipo"] == "auto" and T["setq"]["b1"]["w1"]["palabra"]["et"] == "koer" and T["setq"]["b2"]["c2"]["correcta"] == ["Tallin", "Tallinn"] and T["setq"]["b2"]["c3"]["tiempo"] == 15)
        nav(p, "banks", "Sets"); tab(p, "sets")
        ok(tag + " A5 aviso de la novedad con «Descargar copia» y «Deshacer»", vis(p, "#s14Note .s14note") and vis(p, "#s14Bak") and vis(p, "#s14Where"), p.inner_text("#s14Note") if p.locator("#s14Note").count() else "")
        t = navtext(p, False)
        ok(tag + " A6 menú nuevo: 🃏 Flashcards · 🎮 Sets · ⭐ Favoritos (sin Biblioteca, Actividades ni Ejercicios)", all(x in t for x in ["Flashcards", "Sets", "Favoritos"]) and not any(re.search(x, t) for x in ["Biblioteca", r"Actividades(?! de clase)", "Ejercicios"]), t)      # 14F: «🧲 Actividades de clase» es otra cosa
        nav(p, "banks", "Sets"); tab(p, "sets")
        ok(tag + " A7 (14B) Sets sin pestañas: una lista con el filtro Todos · Sets · Plantillas", not vis(p, "#aTabsL .tab") and "Plantillas" in p.inner_text("#bKind"), p.inner_text("#bKind"))
        lst = p.inner_text("#bFolders") + "\n" + p.inner_text("#bList")
        ok(tag + " A8 la lista: carpeta «Carpeta 7» y el set «Capitales» (3 preguntas)", "Carpeta 7" in lst and "Capitales" in lst and "3 preguntas" in lst, lst[:500])
        p.locator("[data-fopen]", has_text="Carpeta 7").first.click(); p.wait_for_timeout(500)
        ok(tag + " A9 dentro de la carpeta: «Animales» (4 preguntas: 3 palabras y 1 pregunta)", "Animales" in p.inner_text("#bList") and "4 preguntas" in p.inner_text("#bList"), p.inner_text("#bList")[:300])
        p.locator("[data-bcrumb='']").first.click(); p.wait_for_timeout(300); tab(p, "tpl"); tp = p.inner_text("#bList")
        ok(tag + " A10 🧩 Plantillas (filtro): la plantilla «Sopa de animales» y las parejas clásicas (publicadas 🔗)", "Sopa de animales" in tp and "Parejas de animales" in tp and "🔗" in card_by_name(p, "Parejas de animales").inner_text() and db(p, f"teachers/{u}/sets/p1/pub") == pz, tp[:600])
        tab(p, "saved"); ok(tag + " A11 💾 Guardadas (14B: en 📡 Partidas): la partida guardada", "Classic guardado" in p.inner_text("#pGames"))
        tab(p, "links"); ok(tag + " A12 🔗 Enlaces (14B: en 🎬 Vídeos): el enlace", "Escape room" in p.inner_text("#pVidWrap"))
        nav(p, "vlib", "Flashcards"); ok(tag + " A13 🃏 Flashcards: el set de vocabulario «Granja»", "Granja" in p.inner_text("#pVlib"), p.inner_text("#pVlib")[:200])
        nav(p, "banks", "Sets"); tab(p, "sets"); p.locator("[data-bcrumb='']").first.click(); p.wait_for_timeout(300); p.locator("[data-fopen]", has_text="Carpeta 7").first.click(); p.wait_for_timeout(400)
        p.locator("#bList [data-sopen]").first.click(); p.wait_for_selector("#pSetEd .serow"); p.wait_for_timeout(500)
        ok(tag + " A14 editor (14C: el nuevo): las 3 palabras con su imagen (vaca elegida a mano)", edit_row(p, "perro").locator(".semedia img").count() == 1 and edit_row(p, "gato").locator(".semedia img").count() == 1 and edit_row(p, "vaca").locator(".semedia img[data-img=im_vaca]").count() == 1)
        # ---------- E2 (Sets): Quitar imagen se respeta (14C: desde la ventana de pregunta) ----------
        open_q(p, "gato"); p.locator("#seWin [data-w=img]").click(); p.wait_for_selector("#kNone"); p.click("#kNone"); p.wait_for_timeout(400)
        e2 = p.locator("#seWin .swno").count() == 1; save_q(p)
        q = db(p, f"teachers/{u}/setq/b1/w2")
        ok(tag + " E2a Sets: «Quitar imagen» → 🚫 y se guarda «sin imagen» (imgM sin img)", e2 and edit_row(p, "gato").locator(".semedia img").count() == 0 and (q.get("media") or {}) == {"imgM": True}, q)
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        if not vis(p, "#pSetEd .serow"): nav(p, "banks", "Sets"); p.locator("[data-fopen]", has_text="Carpeta 7").first.click(); p.wait_for_timeout(300); p.locator("#bList [data-sopen]").first.click(); p.wait_for_selector("#pSetEd .serow")
        p.wait_for_timeout(600); open_q(p, "gato")
        ok(tag + " E2b Sets: tras recargar sigue sin imagen (la automática no la vuelve a poner)", p.locator("#seWin .swno").count() == 1 and not (db(p, f"teachers/{u}/setq/b1/w2/media") or {}).get("img"))
        p.locator("#seWin [data-w=img]").click(); p.wait_for_selector("#kAuto"); p.click("#kAuto"); p.wait_for_timeout(400); save_q(p)
        ok(tag + " E2c Sets: «↺ Volver a la automática» la recupera", (db(p, f"teachers/{u}/setq/b1/w2/media") or {}).get("img") == "im_gato")
        # ---------- B. jugar, deberes, enlaces ----------
        p.locator("#pSetEd [data-se=back]").click(); p.wait_for_timeout(500); tab(p, "sets"); p.locator("[data-bcrumb='']").first.click(); p.wait_for_timeout(300)
        card_by_name(p, "Capitales").locator("[data-splay]").click(); p.wait_for_timeout(800)
        ok(tag + " B1 ▶ Jugar con un set migrado: elegir juego con el set ya puesto", p.locator(".gcard[data-game]").count() == 11)       # 14D: + la ficha 🖥 Pizarra («Sin móviles»)
        p.goto(URL); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(800)
        p.evaluate("HW.create({banks:['b1']})"); p.wait_for_selector("#hfGo"); p.wait_for_timeout(300)
        if not p.locator("#pHw .chip.on").count(): p.locator("#pHw .chip").first.click(); p.wait_for_timeout(100)
        p.fill("#hfTitle", "Deberes de animales"); p.click("#hfGo"); p.wait_for_timeout(1500)
        hw1 = [h for h in (db(p, "hw") or {}).values() if h.get("title") == "Deberes de animales"]
        ok(tag + " B2 deberes nuevos desde un set migrado (preguntas generadas de sus fichas)", hw1 and len(hw1[0].get("qs") or []) >= 3 and "Animales" in json.dumps(hw1[0].get("banks"), ensure_ascii=False), hw1[0].get("banks") if hw1 else None)
        ok(tag + " B3 los deberes de antes siguen ahí (mismo id y preguntas)", db(p, f"hw/{hw0[0]}/title") == "Deberes de capitales" and len(db(p, f"hw/{hw0[0]}/qs") or []) >= 3)
        sp = ctx.new_page(); sp.set_default_timeout(10000)                                         # otra pestaña: misma base demo, sin sesión (= alumno)
        sp.on("pageerror", lambda e: errs.append(tag + " alumno " + str(e))); sp.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        sp.goto(BASE + "index.html?fc=" + pz); sp.wait_for_timeout(1800); ok(tag + " B4 enlace de las parejas publicado antes → abre (alumno)", vis(sp, "#sPz.on") and "Parejas de animales" in sp.inner_text("#sPz"))
        sp.goto(BASE + "index.html?fc=" + vlc); sp.wait_for_timeout(1800); ok(tag + " B5 enlace de las flashcards → abre", vis(sp, "#sVfc.on"))
        sp.goto(BASE + "index.html?fc=" + exc); sp.wait_for_timeout(1800); ok(tag + " B6 enlace de la plantilla (sopa) → abre", vis(sp, "#sFc.on") and sp.locator("#exPub").count() == 1)
        sp.goto(BASE + "index.html?hw=" + hw0[0]); sp.wait_for_timeout(1500); ok(tag + " B7 enlace de los deberes de antes → pide entrar con el perfil (como siempre)", vis(sp, "#sAcc.on"))
        sp.close()
        p.evaluate("PZ.publish('p1', true)"); p.wait_for_timeout(500)
        ok(tag + " B8 volver a publicar las parejas desde el set: mismo código", db(p, f"teachers/{u}/sets/p1/pub") == pz and db(p, f"pub/fc/{pz}/name") == "Parejas de animales")
        p.evaluate("() => { PZ.revoke('p1'); }"); p.wait_for_selector("#mOk"); p.click("#mOk"); p.wait_for_timeout(800)
        ok(tag + " B9 retirar desde el set: el enlace deja de existir y el set queda sin publicar", db(p, f"pub/fc/{pz}") is None and not db(p, f"teachers/{u}/sets/p1/pub"))
        ok(tag + " B10 tareas de la plantilla: siguen enlazadas a su set (mismo id)", db(p, f"teachers/{u}/tasks/{exc}/id") == "e1" and db(p, f"teachers/{u}/sets/e1/titulo") == "Sopa de animales")
        # ---------- C. Favoritos ----------
        nav(p, "banks", "Sets"); tab(p, "sets")
        card_by_name(p, "Capitales").locator("[data-star]").click(); p.wait_for_timeout(600)
        ok(tag + " C1 ☆ en un set → ⭐ (guardado en el set)", db(p, f"teachers/{u}/sets/b2/fav") is True and card_by_name(p, "Capitales").locator(".s14star.on").count() == 1)
        tab(p, "tpl"); card_by_name(p, "Sopa de animales").locator("[data-star]").click(); p.wait_for_timeout(500)
        card_by_name(p, "Parejas de animales").locator("[data-star]").click(); p.wait_for_timeout(500)
        nav(p, "fav", "Favoritos"); fv = p.inner_text("#pFav")
        ok(tag + " C2 ⭐ Favoritos: set, plantilla y plantilla clásica, sin carpetas", all(x in fv for x in ["Capitales", "Sopa de animales", "Parejas de animales"]) and p.locator("#pFav .s14card").count() == 3, fv)
        p.locator("#pFav .s14card[data-sid=b2] [data-splay]").click(); p.wait_for_timeout(800)
        ok(tag + " C3 ▶ Jugar desde Favoritos", p.locator(".gcard[data-game]").count() == 11)
        p.goto(URL); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(700); nav(p, "fav", "Favoritos")
        p.locator("#pFav .s14card[data-sid=p1] [data-star]").click(); p.wait_for_timeout(700)
        ok(tag + " C4 quitar de Favoritos", p.locator("#pFav .s14card").count() == 2 and not db(p, f"teachers/{u}/sets/p1/fav"))
        # ---------- E1/E3 (Flashcards y borrar) ----------
        nav(p, "vlib", "Flashcards")
        p.locator("#vlPane [data-k]", has_text="Granja").first.dblclick(); p.wait_for_timeout(900)
        rows = p.locator("#vlEd tr[data-id]")
        r1 = rows.nth(0)
        r1.locator("[data-pick]").click(); p.wait_for_selector("#kNone"); p.click("#kNone"); p.wait_for_timeout(1500)
        c1 = db(p, f"teachers/{u}/vlib/c/v1/c1") or {}
        ok(tag + " E1a Flashcards: «Quitar imagen» → 🚫 y se guarda «sin imagen» (antes la automática la volvía a poner)", r1.locator(".imgbtn.off").count() == 1 and c1.get("imgM") is True and not c1.get("img"), c1)
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1200)
        if not vis(p, "#vlEd table"): p.locator("#vlPane [data-k]", has_text="Granja").first.dblclick(); p.wait_for_timeout(900)
        ok(tag + " E1b Flashcards: tras recargar sigue sin imagen", p.locator("#vlEd tr[data-id]").nth(0).locator(".imgbtn.off").count() == 1 and not (db(p, f"teachers/{u}/vlib/c/v1/c1") or {}).get("img"))
        p.locator("#vlEd tr[data-id]").nth(0).locator("[data-pick]").click(); p.wait_for_selector("#kAuto"); p.click("#kAuto"); p.wait_for_timeout(1500)
        ok(tag + " E1c Flashcards: «↺ Volver a la automática» la recupera", (db(p, f"teachers/{u}/vlib/c/v1/c1") or {}).get("img") == "im_perro")
        # 🗑 Borrar imagen (vaca: en un set y en Flashcards)
        p.locator("#vlEd tr[data-id]").nth(2).locator("[data-pick]").click(); p.wait_for_selector("#kDel")
        hint = p.inner_text("#mbox"); p.click("#kDel"); p.wait_for_timeout(900)
        conf = p.inner_text("#mbox")
        ok(tag + " E3a «🗑 Borrar imagen» explica la diferencia con «Quitar» y avisa: «Se quitará de 2 fichas»", "Quitar imagen" in hint and "todas las fichas" in hint and "Se quitará de 2 fichas" in conf, conf[:300])
        p.click("#mOk"); p.wait_for_timeout(1800)
        T = db(p, f"teachers/{u}")
        tr = [(k, x) for k, x in (T.get("trash") or {}).items() if x.get("kind") == "image" and x.get("name") == "vaca"]
        ok(tag + " E3b la imagen ya no está en la biblioteca ni en ninguna ficha, y está en la papelera", "im_vaca" not in (T.get("images") or {}) and "im_vaca" not in json.dumps([T.get("setq"), T["vlib"]["c"]]) and len(tr) == 1)
        nav(p, "settings", "Ajustes"); p.locator("[data-vsub=trash]:visible").first.click(); p.wait_for_timeout(500)
        p.locator(f"#tList [data-res='{tr[0][0]}']").click(); p.wait_for_timeout(1800)
        T = db(p, f"teachers/{u}")
        ok(tag + " E3c recuperar de la papelera: vuelve a la biblioteca y a las 2 fichas (con «elegida a mano»)", "im_vaca" in (T.get("images") or {}) and (T["setq"]["b1"]["w3"].get("media") or {}) == {"img": "im_vaca", "imgM": True} and T["vlib"]["c"]["v1"]["c3"].get("img") == "im_vaca", (T["setq"]["b1"]["w3"].get("media"), T["vlib"]["c"]["v1"]["c3"]))
        # ---------- D. vigilante ----------
        ok(tag + " D1 vigilante: lo antiguo sigue byte a byte como estaba (nada ha escrito en banks/cards/bankfolders/ex/library)", oldsnap(p, u) == OLD)
        # ---------- F. Ajustes → Datos ----------
        p.locator("[data-vsub=data]:visible").first.click(); p.wait_for_timeout(700)
        stx = p.inner_text("#s14Box")
        ok(tag + " F1 estado: formato nuevo con lo que se pasó y comprobó", "2 sets" in stx and "2 plantillas" in stx and "7 preguntas" in stx, stx)
        with p.expect_download() as dl: p.click("#s14BakGo")
        j = json.load(open(dl.value.path(), encoding="utf-8"))
        ok(tag + " F2 copia de seguridad descargable (JSON con lo antiguo)", j.get("motivo") == "migracion-14" and j["banks"]["b1"]["name"] == "Animales" and j["ex"]["e1"]["tpl"] == "sopa")
        p.click("#s14UndoGo"); p.wait_for_selector("#mOk"); p.click("#mOk"); p.wait_for_timeout(2200)
        T = db(p, f"teachers/{u}"); t = navtext(p, False)
        ok(tag + " F3 ↩ Deshacer: vuelve el menú de antes (Biblioteca · Actividades · Ejercicios)", "Biblioteca" in t and "Ejercicios" in t and "Favoritos" not in t and T["mig14"].get("off"), t)
        ok(tag + " F4 …con lo cambiado después (parejas retiradas, gato con imagen automática) y otra copia antes de deshacer", not T["library"]["p1"].get("pub") and T["cards"]["b1"]["w2"].get("img") == "im_gato" and T["cards"]["b2"]["c2"]["alt"] == "Tallinn" and len(T.get("bak") or {}) == 2)
        nav(p, "banks", "Actividades"); ok(tag + " F5 en el formato anterior se ven las actividades", "Capitales" in p.inner_text("#pList"))
        nav(p, "settings", "Ajustes"); p.locator("[data-vsub=data]:visible").first.click(); p.wait_for_timeout(600)
        p.click("#s14ReGo"); p.wait_for_selector("#mOk"); p.click("#mOk"); p.wait_for_timeout(2500)
        T = db(p, f"teachers/{u}"); t = navtext(p, False)
        ok(tag + " F6 🔁 volver al formato nuevo: migra otra vez (comprobado) y vuelve el menú nuevo", T["mig14"].get("ok") and "Favoritos" in t and set(T["sets"]) == {"b1", "b2", "e1", "p1"}, (T.get("mig14"), t))
        p.screenshot(path="/tmp/t140_D.png")
        b.close()

def run_mobile(p, b, tag):
    u = inject(p); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1500)
    ok(tag + " M1 migración en el móvil", (db(p, f"teachers/{u}/mig14") or {}).get("ok"))
    t = navtext(p, True)
    ok(tag + " M2 barra: Flashcards y Sets · «Más»: Favoritos (sin Ejercicios)", "Flashcards" in t and "Sets" in t and "Favoritos" in t and "Ejercicios" not in t, t)
    nav(p, "banks", "Sets")
    ok(tag + " M3 aviso de la novedad visible; «Aceptar» lo cierra y no vuelve", vis(p, "#s14Note .s14note"))
    p.click("#s14Ok"); p.wait_for_timeout(300); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900); nav(p, "banks", "Sets")
    ok(tag + " M3b …cerrado tras recargar", not vis(p, "#s14Note .s14note"))
    tab(p, "tpl"); ok(tag + " M4 filtro 🧩 Plantillas en el móvil", "Sopa de animales" in p.inner_text("#bList") and "Parejas de animales" in p.inner_text("#bList"))
    tab(p, "sets"); card_by_name(p, "Capitales").locator("[data-star]").click(); p.wait_for_timeout(600)
    nav(p, "fav", "Favoritos"); ok(tag + " M5 ☆ y ⭐ Favoritos en el móvil", "Capitales" in p.inner_text("#pFav"))
    nav(p, "banks", "Sets"); tab(p, "sets"); p.locator("[data-fopen]", has_text="Carpeta 7").first.click(); p.wait_for_timeout(400)
    p.locator("#bList [data-sopen]").first.click(); p.wait_for_selector("#pSetEd .serow"); p.wait_for_timeout(500)
    open_q(p, "perro"); p.locator("#seWin [data-w=img]").click(); p.wait_for_selector("#kNone"); p.click("#kNone"); p.wait_for_timeout(400); m6 = p.locator("#seWin .swno").count() == 1; save_q(p)
    ok(tag + " M6 «Quitar imagen» en el móvil: 🚫 y guardado", m6 and edit_row(p, "perro").locator(".semedia img").count() == 0 and (db(p, f"teachers/{u}/setq/b1/w1/media") or {}) == {"imgM": True})
    p.screenshot(path="/tmp/t140_M.png"); b.close()

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    try:
        if mode in ("d", "all"): run(False)
        if mode in ("m", "all"): run(True)
    except Exception: traceback.print_exc(); res.append(("excepción", False))
    print("\nErrores de página:", "; ".join(errs[:8]) if errs else "ninguno")
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) and not errs else 1)
