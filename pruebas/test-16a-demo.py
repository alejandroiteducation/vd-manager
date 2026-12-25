"""Fase 16A (v0.41-b1) · cuentas de profesor, 🛡 Administración, invitaciones, contraseña y 📦 Copiar todo. Escritorio y móvil, en el modo demo.
   Además graba todo lo que la app lee y escribe fuera de lo normal y lo pasa por las reglas de verdad (test-16a-reglas.js, targaryen).
   python3 test-16a-demo.py [d|m|all]     CAPTURAS=carpeta → guarda capturas"""
import os, sys, json, time, subprocess, tempfile, re
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
URL = os.environ.get("VDM_URL", "http://127.0.0.1:8765/index.html"); RULES = os.environ.get("VDM_RULES", os.path.join(HERE, "..", "vdmanager", "database.rules.json"))
CAP = os.environ.get("CAPTURAS"); res, errs, ops = [], [], []
def ok(tag, name, yes, extra=""): res.append(bool(yes)); print(("PASS " if yes else "FAIL ") + tag + " " + name + (" · " + str(extra)[:500] if not yes else ""), flush=True)
DAY = 86400000; now = lambda: int(time.time() * 1000)
PNG = lambda c: "data:image/png;base64," + {"r": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==", "g": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAEBgIApD5fRAAAAABJRU5ErkJggg=="}[c]
REC = """(() => { let V; Object.defineProperty(window, 'VDSets', { configurable: true, get: () => V, set: v => { const w = v.wrap; v.wrap = raw => {
  const me = () => { let u = null; try { u = JSON.parse(sessionStorage.getItem('vdmDemoUser')); } catch (e) {} return u && u.cand ? u : null; };
  const mira = k => /^(profs|profreq|tinv|admins|copia|cfg|terms)(\\/|$)/.test(k), ajeno = (k, u) => k.startsWith('teachers/') && k.split('/')[1] !== u.uid;
  const rec = (op, p, val, denied, db) => { const u = me(); if (!u) return; const ks = op === 'update' && !p ? Object.keys(val) : [p]; if (ks.some(k => mira(k) || ajeno(k, u)) || (op === 'update' && ks.some(k => /imgdata|imgorig/.test(k)))) window.__rec({ op, p, v: val === undefined ? null : val, denied, u, db: JSON.parse(db || '{}') }); };
  for (const f of ['get', 'set', 'update', 'remove']) { const o = raw[f]; raw[f] = async (p, val) => { const db = localStorage.getItem('vdmDemoDB'); let den = false; try { return await o(p, val); } catch (e) { if (e && e.code === 'PERMISSION_DENIED') den = true; else den = null; throw e; } finally { if (den !== null) rec(f === 'get' ? 'read' : f === 'update' ? 'update' : 'write', p, f === 'remove' ? null : val, den, db); } }; }
  const on = raw.on; raw.on = (p, cb, err) => { rec('read', p, null, false, localStorage.getItem('vdmDemoDB')); return on(p, cb, err); };
  return w(raw); }; V = v; } }); })()"""

def content():
    img = lambda n, **k: dict({"name": n, "key": n, "w": 640, "h": 480, "size": 900, "createdAt": 5, "fr": {"ar": "1:1"}, "osz": 200000}, **k)
    return {"mig14": {"ok": True, "at": 1, "sync": 99, "ids": {"viejo": 1}}, "profile": {"catsSeeded": True, "libSeeded": True},
        "categories": {"c1": {"name": "Vocabulario", "order": 0}, "c2": {"name": "Mía", "order": 1}},
        "library": {"g1": {"type": "folder", "name": "Juegos", "fixed": "generic", "order": 0, "createdAt": 1, "updatedAt": 1}, "k1": {"type": "link", "name": "Escape", "url": "https://example.com/x", "parent": "g1", "order": 1, "createdAt": 1}, "viejo": {"type": "pz", "name": "Antiguo", "cfg": {"kind": "ws"}, "createdAt": 1, "updatedAt": 1}},
        "sets": {"s1": {"motor": "q", "creacion": "manual", "titulo": "Animales", "n": 2, "nq": 2, "cat": "c1", "carpeta": "f1", "share": "ABCDEF", "ind": {"code": "QWERTY", "at": 5}, "vis": "pub", "createdAt": 1, "updatedAt": 9},
                 "s2": {"motor": "ex", "creacion": "sopa", "titulo": "Sopa", "n": 3, "pub": "PUBPUB", "pubAt": 3, "com": "com1", "createdAt": 1, "updatedAt": 9},
                 "s3": {"motor": "cl", "creacion": "clase", "tipo": "relaciona", "titulo": "Une", "n": 1, "createdAt": 1, "updatedAt": 9}},
        "setq": {"s1": {"q1": {"tipo": "elegir", "texto": "perro", "correcta": "koer", "otras": ["kass", "lehm", "hobune"], "media": {"img": "i1", "aud": "a1"}, "pos": 0, "texto_et": "Mis loom?", "texto_en": "What animal?", "texto_ru": "Какое животное?", "expl": "Ladra", "expl_et": "Haugub", "expl_en": "It barks", "expl_ru": "Лает", "tr": ["texto_ru", "expl_ru"]}, "q2": {"tipo": "elegir", "texto": "gato", "correcta": "kass", "otras": ["koer", "lehm", "hobune"], "pos": 1}}},
        "setx": {"s2": {"tpl": "sopa", "items": [{"a": "uno"}, {"a": "dos"}, {"a": "tres"}]}, "s3": {"pares": [{"a": {"t": "sol"}, "b": {"img": "i2"}}]}},
        "setfolders": {"f1": {"name": "Carpeta", "order": 0}},
        "vlib": {"f": {"vf": {"name": "Granja", "order": 0}}, "s": {"v1": {"name": "Granja", "folder": "vf", "cols": [{"id": "img", "type": "img", "label": "Imagen"}, {"id": "es", "type": "text", "lang": "es", "label": "Español"}, {"id": "et", "type": "text", "lang": "et", "label": "Estonio"}], "n": 2, "order": 0, "pub": "FLASHC", "pubAt": 4, "pubAt0": 2, "updatedAt": 5}},
                 "c": {"v1": {"c1": {"v": {"es": "perro", "et": "dog"}, "lg": {"et": "en"}, "img": "i1", "imgM": True, "pos": 0}, "c2": {"v": {"es": "sol", "et": "päike"}, "img": "i2", "imgM": True, "pos": 1}}}},
        "trmem": {"es-et": {"perro": {"y": {"koer": 5}, "n": {"vastik": 6}}}, "et-es": {"koer": {"y": {"perro": 5}}}},
        "images": {"i1": img("perro", folder="if", pal=["es:perro", "et:koer"], v=77), "i2": img("sol", createdAt=6, priv=True, bc="b" * 40, bid="a" * 40), "i3": img("luna", createdAt=7)}, "imgfolders": {"if": {"name": "Animales", "order": 0}},
        "imgdata": {"i1": PNG("r"), "i2": PNG("g"), "i3": PNG("r")}, "imgorig": {"i1": "data:image/webp;base64,GRANDE1", "i2": "data:image/webp;base64,GRANDE2", "i3": "data:image/webp;base64,GRANDE3"},
        "auds": {"a1": {"dur": 1, "size": 10, "mime": "audio/webm", "createdAt": 5}}, "auddata": {"a1": "data:audio/webm;base64,AAAA"},
        "videos": {"f": {"x": {"name": "Clips", "order": 0}}, "v": {"vi": {"name": "Canción", "folder": "x", "src": {"type": "yt", "id": "abc"}, "createdAt": 1, "updatedAt": 2}}, "i": {"vi": {"k": PNG("r")}}},
        "story": {"s": {"h1": {"name": "Isla", "curso": "7", "groups": {"gr": True}, "pub": True, "pubAt": 5, "order": ["w1"], "createdAt": 1, "updatedAt": 2}, "h2": {"name": "Ya convertida", "curso": "8", "fmt": 2, "mig": 9, "order": ["w1", "w2"], "createdAt": 1, "updatedAt": 2}}, "w": {"h1": {"w1": {"name": "Mundo 1", "ico": "🏝", "createdAt": 1, "updatedAt": 1}}, "h2": {"w1": {"name": "Como estaba", "createdAt": 1, "updatedAt": 1}}},
                  "w2": {"h2": {"w1": {"fmt": 2, "name": "Etapa 1", "ico": "🏝", "col": "#4d96ff", "et": [{"id": "e1", "ico": "⭐", "nodes": [{"id": "n1", "k": "lesson", "name": "Hola", "items": [{"t": "tf", "s": "sí", "a": True}]}]}], "createdAt": 1, "updatedAt": 3}, "w2": {"fmt": 2, "name": "Etapa 2", "ico": "🏠", "col": "#4d96ff", "et": [{"id": "e1", "ico": "⭐"}], "createdAt": 2, "updatedAt": 3}}}},      # 18A: una sin convertir y otra ya por etapas
        "groups": {"gr": {"name": "7A", "createdAt": 1}}, "banned": {"b1": {"w": "tonto", "createdAt": 1}}, "avatars": {"u-1": {"n": "Yo", "d": PNG("g"), "createdAt": 1}}, "avoff": {"a05": True}, "prefs": {"last": {"classic": {"timer": 20}}, "rec": {"r1": {"name": "Mía", "scope": "game", "cfg": {}, "at": 1}}},
        "roster": {"sid1": {"name": "Ana Real"}}, "tasks": {"T1": {"name": "x"}}, "stats": {"s1": {"q": 1}}, "hwg": {"h1": {"sid1": {"n": "5"}}}}

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); pages = []
        cx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile, locale="es-ES")
        cx.grant_permissions(["clipboard-read", "clipboard-write"], origin=re.match(r"https?://[^/]+", URL).group(0))
        cx.expose_function("__rec", lambda o: ops.append(o)); cx.add_init_script(REC)
        def page(path=""):
            p = cx.new_page(); p.set_default_timeout(12000); p.on("pageerror", lambda e: errs.append(tag + " " + str(e))); p.on("dialog", lambda d: d.accept()); p.goto(URL + path); p.wait_for_selector("#goTeacher", state="attached"); pages.append(p); return p
        def cap(p, n):
            if CAP: os.makedirs(CAP, exist_ok=True); p.screenshot(path=os.path.join(CAP, tag + "-" + n + ".png"))
        def db(p, path): return p.evaluate("(q) => q.split('/').reduce((o, k) => o == null ? null : (o[k] === undefined ? null : o[k]), JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'))", path)
        def put(p, path, v): p.evaluate("""([q, v]) => { const d = JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'), s = q.split('/'); let o = d; s.slice(0, -1).forEach(k => o = o[k] = o[k] || {}); if (v === null) delete o[s[s.length - 1]]; else o[s[s.length - 1]] = v; localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }""", [path, v])
        def ls(p, k, v): p.evaluate("([k, v]) => v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v))", [k, v])
        def google(p, uid, name, mail): ls(p, "vdmDemoGoogle", {"uid": uid, "name": name, "mail": mail}); p.wait_for_selector("#sHome.on"); p.click("#goTeacher")
        def gate(p, txt): p.wait_for_function("(x) => { const s = document.getElementById('sGate'); return s.classList.contains('on') && s.textContent.includes(x); }", arg=txt)
        def nogate(p): p.wait_for_selector("#sDash.on"); p.wait_for_timeout(500)
        def admin(p, tab=None):
            if mobile: p.click('#bnav [data-nav="more"]'); p.locator("#menu button", has_text="Administración").click()
            else: p.click('#side [data-nav="admin"]')
            p.wait_for_selector("#pAdm [data-adt]")
            if tab: p.click(f'#pAdm [data-adt="{tab}"]')
        yes = lambda p: (p.wait_for_selector("#mOk"), p.click("#mOk"))
        clip = lambda p: p.evaluate("navigator.clipboard.readText()")

        # ---------- profesor nuevo: pedir acceso, retirar, en espera ----------
        ad = page(); put(ad, "admins/AD", True); put(ad, "profs/AD", {"st": "ok"}); put(ad, "teachers/AD", content())
        nu = page(); google(nu, "NU", "Nuria Nueva", "Nuria@gmail.com"); gate(nu, "Pedir acceso"); cap(nu, "pedir")
        ok(tag, "A1 cuenta nueva de Google: «Pedir acceso», sin panel", not nu.locator("#sDash.on").count() and "Nuria@gmail.com" in nu.inner_text("#cuBox") and nu.input_value("#cuName") == "Nuria Nueva")
        ok(tag, "A2 no se ha escrito nada en su cuenta", db(nu, "teachers/NU") is None and db(nu, "profs/NU") is None)
        nu.fill("#cuName", ""); nu.click("#cuAsk"); ok(tag, "A3 sin nombre no se envía", "Escribe tu nombre" in nu.inner_text("#cuMsg") and db(nu, "profreq/NU") is None)
        nu.fill("#cuName", "Nuria N."); nu.fill("#cuCentro", "TK"); nu.fill("#cuTxt", "Hola <b>jefe</b>"); nu.click("#cuAsk"); gate(nu, "En espera"); cap(nu, "espera")
        r = db(nu, "profreq/NU"); ok(tag, "A4 solicitud guardada con su correo", r["name"] == "Nuria N." and r["mail"] == "Nuria@gmail.com" and r["centro"] == "TK", r)
        nu.reload(); gate(nu, "En espera"); ok(tag, "A5 al recargar sigue en espera", True)
        nu.click("#cuUndo"); gate(nu, "Pedir acceso"); ok(tag, "A6 «Retirar solicitud» la borra", db(nu, "profreq/NU") is None)
        nu.fill("#cuName", "Nuria N."); nu.fill("#cuTxt", "Hola <b>jefe</b>"); nu.click("#cuAsk"); gate(nu, "En espera")

        # ---------- administrador ----------
        google(ad, "AD", "Alejandro", "ad@gmail.com"); nogate(ad)
        ad.wait_for_function("[...document.querySelectorAll('.navb .cubadge')].some(x => x.textContent === '1')"); ok(tag, "B1 aviso con 1 pendiente en el menú", True)
        admin(ad); cap(ad, "admin"); txt = ad.inner_text("#pAdm")
        ok(tag, "B2 ve la solicitud (texto escapado) y a sí mismo sin «Retirar»", "Nuria N." in txt and "<b>jefe</b>" in txt and not ad.locator('[data-id="AD"] [data-a]').count(), txt)
        ad.click('[data-id="NU"] [data-a="ok"]'); nogate(nu); ok(tag, "B3 al aceptar, la pantalla de espera se abre sola", nu.evaluate("document.getElementById('tName').textContent") == "Nuria Nueva" and db(nu, "profreq/NU") is None and db(nu, "profs/NU")["by"] == "AD", db(nu, "profs/NU"))
        ok(tag, "B4 el profesor aceptado no tiene 🛡", not nu.locator('[data-nav="admin"]').count() and nu.evaluate("!CU.isAdmin()"))
        ad.wait_for_selector('[data-id="NU"] [data-a="off"]'); ad.click('[data-id="NU"] [data-a="off"]'); yes(ad); gate(nu, "Sin acceso"); cap(nu, "sin-acceso")
        ok(tag, "B5 al retirar se cierra la app al momento y no se borra nada", nu.evaluate("VDM.user.anon === true") and db(nu, "teachers/NU/profile") is not None)
        nu.reload(); gate(nu, "Sin acceso"); ok(tag, "B6 al recargar, tampoco; y no puede volver a pedirlo", not nu.locator("#cuAsk").count())
        ad.click('[data-id="NU"] [data-a="back"]'); nogate(nu); ok(tag, "B7 «Readmitir» la abre sola", True)
        re_ = page(); google(re_, "RE", "Rita", "rita@gmail.com"); gate(re_, "Pedir acceso"); re_.click("#cuAsk"); gate(re_, "En espera")
        ad.wait_for_selector('[data-id="RE"] [data-a="no"]'); ad.click('[data-id="RE"] [data-a="no"]'); yes(ad); gate(re_, "Sin acceso"); ok(tag, "B8 rechazada: sin acceso", db(ad, "profs/RE/st") == "no")

        # ---------- invitaciones ----------
        def inv(nota, mail=""):
            ad.click("#adInv"); ad.fill("#ivN", nota); ad.fill("#ivM", mail); ad.click("#ivGo"); ad.wait_for_selector("#lkU"); u = ad.input_value("#lkU"); ad.click("#lkC"); ad.wait_for_timeout(100); assert clip(ad) == u; ad.click("#mbox .mbtns [data-close]"); return "?" + u.split("?")[1]
        L1 = inv("Mari", "MARI@gmail.com"); c1 = L1.split("=")[1]
        ok(tag, "C1 invitación: 20 caracteres, 7 días, correo en minúsculas", len(c1) == 20 and abs(db(ad, f"tinv/{c1}/exp") - now() - 7 * DAY) < 60000 and db(ad, f"tinv/{c1}/mail") == "mari@gmail.com")
        x = page(L1); ok(tag, "C2 el enlace explica qué hacer", "Te han invitado" in x.inner_text("#homeErr")); google(x, "OT", "Otro", "otro@gmail.com"); gate(x, "ya se ha usado o es para otro correo"); cap(x, "invitacion-no")
        ok(tag, "C3 otro correo no entra (y la invitación no se gasta)", db(x, "profs/OT") is None and db(x, f"tinv/{c1}/used") is None and x.locator("#cuAsk").count() == 1)
        m1 = page(L1); google(m1, "MA", "Mari", "Mari@gmail.com"); nogate(m1); ok(tag, "C4 la suya entra directa y el enlace queda gastado", db(m1, "profs/MA/inv") == c1 and db(m1, f"tinv/{c1}/used") == "MA" and "profe" not in m1.url, m1.url)
        L2 = inv("Quien sea"); c2 = L2.split("=")[1]; m1.goto(URL + L2); nogate(m1); m1.wait_for_timeout(200); ok(tag, "C5 quien ya está aceptado no gasta otra", db(m1, f"tinv/{c2}/used") is None)
        y = page(L2); google(y, "YA", "Yago", "yago@gmail.com"); nogate(y); z = page(L2); google(z, "ZO", "Zoe", "zoe@gmail.com"); gate(z, "ya se ha usado"); ok(tag, "C6 sin correo: entra el primero y nadie más", db(z, "profs/ZO") is None and db(z, "profs/YA/st") == "ok")
        put(ad, "tinv/" + "x" * 20, {"exp": now() - 5, "at": 1}); z.goto(URL + "?profe=" + "x" * 20); gate(z, "ha caducado"); z.goto(URL + "?profe=" + "y" * 20); gate(z, "no existe"); ok(tag, "C7 caducada e inexistente: se dice y se puede pedir acceso", z.locator("#cuAsk").count() == 1)
        re_.goto(URL + inv("Rita")); gate(re_, "Sin acceso"); ok(tag, "C8 una rechazada no vuelve con una invitación", db(re_, "profs/RE/st") == "no")
        n0 = len(db(ad, "tinv")); ad.wait_for_selector('[data-inv] [data-i="del"]'); ad.locator('[data-inv]', has_text="Rita").locator('[data-i="del"]').click(); yes(ad); ad.wait_for_timeout(300); ok(tag, "C9 «Anular» la borra", len(db(ad, "tinv")) == n0 - 1)

        # ---------- errores: nunca «sin acceso» ----------
        ls(nu, "vdmDemoFail", {"on": "profs/"}); nu.reload(); gate(nu, "No se puede comprobar tu cuenta"); cap(nu, "error")
        ok(tag, "D1 fallo al leer la ficha → error con Reintentar, no «sin acceso»", nu.locator("#cuRetry").count() == 1 and "Sin acceso" not in nu.inner_text("#cuBox")); nu.click("#cuRetry"); nu.wait_for_timeout(300); gate(nu, "No se puede comprobar")
        ls(nu, "vdmDemoFail", None); nu.click("#cuRetry"); nogate(nu); ok(tag, "D2 al volver la conexión, Reintentar abre la app", True)
        ls(nu, "vdmDemoFail", {"hang": "profs/"}); nu.add_init_script("window.VDM_GATE_MS = 400"); nu.reload(); gate(nu, "No se puede comprobar"); nu.wait_for_selector('#ofGate [data-of="open"]'); ok(tag, "D3 sin respuesta (sin internet) → lo mismo, y deja abrir la copia (b1.1)", True); ls(nu, "vdmDemoFail", None); nu.click("#cuRetry"); nogate(nu)
        ls(z, "vdmDemoFail", {"on": "profreq/"}); z.goto(URL); gate(z, "No se puede comprobar"); ls(z, "vdmDemoFail", None); z.click("#cuRetry"); gate(z, "Pedir acceso"); ok(tag, "D4 lo mismo si falla la solicitud", True)

        # ---------- correo y contraseña ----------
        q = page(); q.click("#goTeacherPw"); q.click('[data-pf="new"]'); q.fill("#pfMail", "pepa@correo.ee"); q.fill("#pfPw", "corta"); q.click("#pfGo"); ok(tag, "E1 contraseña de menos de 10: no", "10 caracteres" in q.inner_text("#pfMsg"))
        q.fill("#pfMail", "s1.1@alumnos.vd-manager.app"); q.fill("#pfPw", "contraseñalarga"); q.click("#pfGo"); ok(tag, "E2 una cuenta de alumno no entra por aquí", "profesores" in q.inner_text("#pfMsg")); cap(q, "correo")
        q.fill("#pfMail", "pepa@correo.ee"); q.click("#pfGo"); gate(q, "Confirma tu correo"); ok(tag, "E3 primero, confirmar el correo (mensaje enviado, sin pedir acceso)", q.evaluate("JSON.parse(localStorage.getItem('vdmDemoMail')).to") == "pepa@correo.ee" and not q.locator("#cuAsk").count())
        q.click("#cuMailOk"); q.wait_for_timeout(200); ok(tag, "E4 sin confirmar no pasa", "Todavía no" in q.inner_text("#cuMsg"))
        q.evaluate("() => { const A = JSON.parse(localStorage.vdmDemoAuth); A['pepa@correo.ee'].ok = true; localStorage.vdmDemoAuth = JSON.stringify(A); }"); q.click("#cuMailOk"); gate(q, "Pedir acceso"); q.fill("#cuName", "Pepa"); q.click("#cuAsk"); gate(q, "En espera"); ok(tag, "E5 confirmado: pide acceso", True)
        ad.wait_for_selector(".curow [data-a='ok']"); ad.locator(".curow", has_text="Pepa").locator("[data-a='ok']").click(); nogate(q); ok(tag, "E6 aceptada, entra (nombre de su ficha)", True)
        (q.click('#bnav [data-nav="more"]'), q.locator("#menu button", has_text="Salir").click()) if mobile else q.click("#logout"); q.wait_for_selector("#sHome.on"); q.click("#goTeacherPw"); q.fill("#pfMail", "pepa@correo.ee"); q.fill("#pfPw", "otracontraseña"); q.click("#pfGo"); q.wait_for_timeout(200); mal = q.inner_text("#pfMsg"); q.click("#pfForgot"); q.wait_for_timeout(200)
        ok(tag, "E7 contraseña mala: aviso; «la he olvidado»: correo", "no son correctos" in mal and q.evaluate("JSON.parse(localStorage.getItem('vdmDemoMail')).k") == "reset"); q.fill("#pfPw", "contraseñalarga"); q.click("#pfGo"); nogate(q); ok(tag, "E8 vuelve a entrar con su contraseña; el nombre sale de la ficha", q.evaluate("document.getElementById('tName').textContent") == "Pepa", q.evaluate("document.getElementById('tName').textContent"))
        nu.wait_for_selector("#ahAdd"); nu.click("#ahAdd"); nu.fill("#apPw", "corta"); nu.click("#apGo"); m = nu.inner_text("#apMsg"); nu.fill("#apPw", "unalargaymia"); nu.click("#apGo"); nu.wait_for_selector("#apPw", state="detached"); nu.wait_for_timeout(200)
        A = nu.evaluate("JSON.parse(localStorage.vdmDemoAuth)"); ok(tag, "E9 «Añadir contraseña» a la cuenta de Google: la misma cuenta (uid)", "10 caracteres" in m and A["nuria@gmail.com"]["uid"] == "NU"); nu.reload(); nogate(nu); ok(tag, "E10 el recordatorio no vuelve a salir", not nu.locator("#ahAdd").count())
        k = page(); k.evaluate("() => { const A = JSON.parse(localStorage.vdmDemoAuth); A['ad@gmail.com'] = { pw: 'clavedeladmin', uid: 'AD', ok: true, gl: true }; localStorage.vdmDemoAuth = JSON.stringify(A); }"); k.click("#goTeacherPw"); k.fill("#pfMail", "ad@gmail.com"); k.fill("#pfPw", "clavedeladmin"); k.click("#pfGo"); nogate(k); k.wait_for_timeout(300)
        ok(tag, "E11 el administrador con contraseña entra como profesor, sin 🛡", k.evaluate("!CU.isAdmin()") and not k.locator('#side [data-nav="admin"]').count()); k.close()
        ok(tag, "E12 el administrador no recibe el recordatorio", not ad.locator("#ahAdd").count())

        # ---------- 📦 copiar todo ----------
        src0 = db(ad, "teachers/AD"); ad.click('#pAdm [data-adt="copy"]'); ad.wait_for_selector("#cpMk"); ad.click("#cpMk"); ad.wait_for_selector("#cpU"); cap(ad, "copia-enlace"); L = "?" + ad.input_value("#cpU").split("?")[1]
        ad2 = page(L); google(ad2, "AD", "Alejandro", "ad@gmail.com"); ad2.wait_for_selector("#cpErr"); ok(tag, "F1 con la misma cuenta no copia", "misma cuenta" in ad2.inner_text("#cpErr")); ad2.close()
        put(m1, "teachers/MA/sets", {"propio": {"motor": "q", "creacion": "manual", "titulo": "De Mari", "n": 0, "createdAt": 1, "updatedAt": 1}})
        m1.goto(URL + L); m1.wait_for_selector("#cpGo"); ok(tag, "F2 avisa de que la cuenta ya tiene cosas", m1.locator("#cpWarn").count() == 1); m1.click("#cpGo"); m1.wait_for_function("document.getElementById('cpBody').textContent.includes('Falta confirmar')")
        ok(tag, "F3 sin confirmar no se ha copiado nada", db(m1, "teachers/MA/images") is None)
        w = page(L); google(w, "YA", "Yago", "yago@gmail.com"); w.wait_for_selector("#cpGo"); w.click("#cpGo"); w.wait_for_selector("#cpErr"); ok(tag, "F4 otra cuenta con el mismo enlace: no vale", "no vale" in w.inner_text("#cpErr")); w.close()
        ad.wait_for_selector("#cpPet"); cap(ad, "copia-confirmar"); ok(tag, "F5 el administrador ve a qué correo va", "Mari@gmail.com" in ad.inner_text("#cpPet"))
        ls(m1, "vdmDemoFail", {"get": "imgdata/i2"}); ad.click("#cpY"); yes(ad); m1.wait_for_selector("#cpAgain", timeout=20000); T = db(m1, "teachers/MA")
        ok(tag, "F6 se corta a media copia: dice «Seguir» y conserva lo hecho", list(T["images"]) == ["i1"] and db(m1, "copia/AD/ok") is True and "vlib" not in T, list(T))
        ls(m1, "vdmDemoFail", None); m1.goto(URL); nogate(m1); m1.wait_for_selector("#cbGo"); n1 = len(ops); m1.click("#cbGo"); m1.wait_for_selector("#cpTab", timeout=20000); cap(m1, "copia-fin")
        ok(tag, "F7 al volver a entrar, «Seguir» termina sin volver a bajar lo hecho", not any(o["op"] == "read" and o["p"].endswith("imgdata/i1") for o in ops[n1:]) and "Copia completa" in m1.inner_text("#cpBody"), m1.inner_text("#cpBody"))
        rows = m1.evaluate("[...document.querySelectorAll('#cpTab [data-r]')].map(r => [r.dataset.r, ...[...r.children].slice(1).map(x => x.textContent)])"); R = {r[0]: r[1:] for r in rows}
        ok(tag, "F8 recuento de los dos lados", all(r[1] == r[2] and r[3] == "✔" for r in rows) and R["cpR_img"][0] == "3" and R["cpR_qs"][0] == "2" and R["cpR_cards"][0] == "2" and R["cpR_cl"][0] == "1" and R["cpR_sets"][0] == "2" and R["cpR_worlds"][0] == "3" and R["cpR_story"][0] == "2", rows)
        S, T = db(m1, "teachers/AD"), db(m1, "teachers/MA")
        igual = all(S[k] == T[k] for k in ["setq", "setx", "setfolders", "trmem", "imgdata", "imgfolders", "auds", "auddata", "videos", "groups", "banned", "avatars", "avoff", "prefs"]) and S["vlib"]["c"] == T["vlib"]["c"] and S["story"]["w"] == T["story"]["w"] and S["story"]["w2"] == T["story"]["w2"] and T["story"]["s"]["h2"]["fmt"] == 2 and T["story"]["s"]["h2"]["mig"] == 9 and "fmt" not in T["story"]["s"]["h1"]
        ok(tag, "F9 contenido idéntico: trmem, idioma por casilla (lg), imágenes byte a byte", igual, [k for k in ["setq", "setx", "setfolders", "trmem", "imgdata", "imgfolders", "auds", "auddata", "videos", "groups", "banned", "avatars", "avoff", "prefs"] if S.get(k) != T.get(k)])
        q1 = T["setq"]["s1"]["q1"]; ok(tag, "F9b las traducciones de la 15E llegan con la pregunta (et, en, ru, explicación y 🤖)", all(q1.get(x) for x in ["texto_et", "texto_en", "texto_ru", "expl_et", "expl_en", "expl_ru"]) and q1.get("tr") == ["texto_ru", "expl_ru"], q1)
        ok(tag, "F10 palabras de la imagen (pal), carpeta y encuadre; sin peso del original", T["images"]["i1"] == {k: v for k, v in S["images"]["i1"].items() if k != "osz"} and T["images"]["i2"].get("priv") is True and T["images"]["i2"].get("bc") == "b" * 40 and "bid" not in T["images"]["i2"], T["images"])
        s1, s2, v1, h1 = T["sets"]["s1"], T["sets"]["s2"], T["vlib"]["s"]["v1"], T["story"]["s"]["h1"]
        ok(tag, "F11 enlaces publicados y grupos de las Historias, vacíos", not any(k in s1 for k in ["share", "ind"]) and not any(k in s2 for k in ["pub", "pubAt", "com"]) and not any(k in v1 for k in ["pub", "pubAt", "pubAt0"]) and not any(k in h1 for k in ["groups", "pub", "pubAt"]) and s1["titulo"] == "Animales" and s1["vis"] == "pub", [s1, s2, v1, h1])
        ok(tag, "F12 no se copian alumnos, notas, enlaces, estadísticas ni originales", not any(k in T for k in ["roster", "tasks", "stats", "hwg", "imgorig", "trash"]), list(T))
        ok(tag, "F13 sin duplicar carpetas ni categorías de inicio, ni traer el formato antiguo; lo suyo sigue", sum(1 for x in T["library"].values() if x.get("fixed")) == 1 and sum(1 for x in T["categories"].values() if x["name"] == "Vocabulario") == 1 and "viejo" not in T["library"] and "propio" in T["sets"], [T["library"], T["categories"]])
        ok(tag, "F14 permiso cerrado y la cuenta actual, sin cambios", db(m1, "copia/AD") is None and {k: v for k, v in S.items() if k not in ["cpout", "profile"]} == {k: v for k, v in src0.items() if k not in ["cpout", "profile"]})
        m1.click("#cpOut"); nogate(m1); m1.wait_for_timeout(600); g = m1.evaluate("async () => [await VDM.getImg('i1'), Object.keys(VDM.sets()).length]"); ok(tag, "F15 en la cuenta nueva se ven igual y sin aviso pendiente", g[0] == PNG("r") and g[1] == 4 and not m1.locator("#cbGo").count(), g)
        # originales
        ad.wait_for_selector("#cpFin"); cap(ad, "originales"); ok(tag, "G1 originales: solo tras marcar que lo he comprobado", ad.locator("#cpOrig").is_disabled() and len(db(ad, "teachers/AD/imgorig")) == 3)
        put(ad, "teachers/AD/images/nueva", {"name": "nueva", "key": "nueva", "w": 1, "h": 1, "size": 9, "createdAt": now(), "osz": 5, "oat": now()}); put(ad, "teachers/AD/imgorig/nueva", "X"); ad.reload(); nogate(ad); admin(ad, "copy"); ad.wait_for_selector("#cpSeen")
        ad.check("#cpSeen"); ad.click("#cpOrig"); ad.click("#mbox [data-close].btn"); ad.wait_for_timeout(200); ok(tag, "G2 cancelar no borra", len(db(ad, "teachers/AD/imgorig")) == 4)
        ad.click("#cpOrig"); yes(ad); ad.wait_for_function("document.getElementById('cpFin').textContent.includes('Originales borrados')"); D = db(ad, "teachers/AD")
        ok(tag, "G3 confirmado: borra los antiguos, deja los recientes y no toca lo que se ve", list(D["imgorig"]) == ["nueva"] and D["imgdata"] == src0["imgdata"] and "osz" not in D["images"]["i1"] and D["images"]["i1"]["pal"] == ["es:perro", "et:koer"], D["imgorig"])
        put(ad, "teachers/AD/images/nueva/oat", now() - 31 * DAY); put(ad, "teachers/AD/images/i3/oat", now() - 29 * DAY); put(ad, "teachers/AD/imgorig/i3", "Y"); ad.reload(); nogate(ad); ad.wait_for_timeout(500); D = db(ad, "teachers/AD"); ok(tag, "G4 los nuevos se borran solos a los 30 días (no antes)", list(D["imgorig"]) == ["i3"] and "oat" not in D["images"]["nueva"], D["imgorig"])
        # cancelar no cuenta como terminado
        admin(ad, "copy"); ad.click("#cpMk"); ad.wait_for_selector("#cpX"); L = "?" + ad.input_value("#cpU").split("?")[1]; m1.goto(URL + L); m1.click("#cpGo"); ad.wait_for_selector("#cpY"); ls(m1, "vdmDemoFail", {"get": "teachers/AD/images"}); ad.click("#cpY"); yes(ad); m1.wait_for_selector("#cpAgain", timeout=20000); ad.wait_for_selector("#cpX"); ad.click("#cpX"); ad.wait_for_selector("#cpMk"); ad.wait_for_timeout(300)
        ok(tag, "G5 cerrar el permiso yo mismo no cuenta como copia terminada (no ofrece borrar originales)", db(ad, "teachers/AD/cpout/st") == "x" and not ad.locator("#cpFin").count(), db(ad, "teachers/AD/cpout"))
        ls(m1, "vdmDemoFail", None); m1.click("#cpAgain"); m1.wait_for_selector("#cpErr"); m1.wait_for_timeout(300); ok(tag, "G6 y la cuenta nueva ya no puede seguir", "enlace" in m1.inner_text("#cpErr"), m1.inner_text("#cpErr"))

        # ---------- ¿la imagen subida lleva fecha del original? ----------
        up = nu.evaluate("""async () => { const c = document.createElement('canvas'); c.width = c.height = 600; c.getContext('2d').fillRect(0, 0, 600, 600); const bl = await new Promise(r => c.toBlob(r)); VDM.uploadFlow([new File([bl], 'nube.png', { type: 'image/png' })]); }""")
        nu.wait_for_selector("#mbox .mbtns .acc"); nu.click("#mbox .mbtns .acc"); nu.wait_for_timeout(1200); I = [x for x in (db(nu, "teachers/NU/images") or {}).values()]; ok(tag, "G7 al subir una imagen se apunta la fecha del original", len(I) == 1 and I[0].get("oat") and I[0].get("osz"), I)

        # ---------- borrar un alumno: también sus propuestas (hwsug) ----------
        put(nu, "students", {"st1": {"t": "NU", "u": "ana", "nick": "Ana", "grp": "g1", "v": 1}}); put(nu, "hwl/NU/g1/h1", {"title": "x"}); put(nu, "hw/h1", {"owner": "NU", "title": "x", "groups": {"g1": "7A"}, "openAt": 1, "dueAt": 2}); put(nu, "hwsug/h1", {"st1": {"0": {"q": "a", "w": "b", "at": 1}}, "st2": {"0": {"q": "a", "w": "c", "at": 1}}})
        nu.reload(); nogate(nu); P = nu.evaluate("STUD._deletePlan('st1')"); ok(tag, "H1 al borrar un alumno se borra hwsug/{deberes}/{alumno}", "hwsug/h1/st1" in P["upd"] and "hwsug/h1/st2" not in P["upd"], list(P["upd"]))
        # ---------- idiomas ----------
        for l, a, b_ in [("et", "Taotle juurdepääsu", "Haldus"), ("en", "Request access", "Administration")]:
            for p in (z, ad): p.evaluate("(l) => { const s = document.getElementById('lang'); s.value = l; s.dispatchEvent(new Event('change')); }", l); p.wait_for_timeout(250)
            zt, at = z.inner_text("#cuBox"), ad.inner_text("#pAdm"); ok(tag, f"I1 textos en {l}", a in zt and b_ in at and not re.search(r"\b(cu|cp)[A-Z]\w+", zt + at), zt + at)
        for p in (z, ad): p.evaluate("localStorage.removeItem('vdmLang')")
        ov = [p.evaluate("document.documentElement.scrollWidth - innerWidth") for p in (z, ad)]; ok(tag, "I2 nada se sale por los lados", all(v <= 1 for v in ov), ov)
        # ---------- alumnos: igual que antes ----------
        s = page("?pin=123456"); ok(tag, "J1 el enlace de una sala sigue llevando al alumno a su pantalla", s.locator("#sJoin.on").count() == 1)
        google_ = page(); ls(google_, "vdmDemoGoogle", None); google_.click("#goTeacher"); google_.wait_for_selector("#sDash.on"); ok(tag, "J2 modo demo sin configurar: entra como siempre", google_.evaluate("VDM.user.teacher === true && !VDM.user.anon"))
        b.close()

w = sys.argv[1] if len(sys.argv) > 1 else "all"
for m in ([False] if w == "d" else [True] if w == "m" else [False, True]): run(m)
ok("·", "sin errores de JavaScript", not errs, errs[:5])
f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8"); json.dump(ops, f); f.close()
r = subprocess.run(["node", os.path.join(HERE, "test-16a-reglas.js"), RULES, f.name], capture_output=True, text=True, cwd=HERE); print(r.stdout[-2500:].replace("correctas", "operaciones permitidas o denegadas como se esperaba"), r.stderr[-1500:])
ok("·", f"las {len(ops)} operaciones grabadas cuadran con las reglas de verdad", r.returncode == 0 and len(ops) > 50)
print(f"\n{sum(res)}/{len(res)} correctas"); sys.exit(0 if all(res) else 1)
