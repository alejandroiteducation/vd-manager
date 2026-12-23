"""Fase 16D (v0.41-b4) · copia para usar sin conexión: 📤 exportar (carpeta recordada o Descargas), 📂 abrir sin sesión, trabajar con ella (ver, duplicar, crear, 🖥 Pizarra, 🧲, traducciones),
   ⬆ subir lo nuevo, ♻ restaurar (también la «copia completa» de antes) y archivos dañados. Y con la red cortada de verdad, en la copia sin modo demo (:8766).
   python3 test-16d-demo.py [d|m|all]     CAPTURAS=carpeta"""
import os, sys, json, time, tempfile, re
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); URL = os.environ.get("VDM_URL", "http://127.0.0.1:8765/index.html"); REAL = os.environ.get("VDM_REAL", "http://localhost:8766/index.html")
CAP = os.environ.get("CAPTURAS"); res, errs = [], []; DIR = tempfile.mkdtemp()
PIZ = "() => document.querySelectorAll('#sBoard .opt, #sBoard .vqbox').length > 0 || !!((GM._bd().qs[0] || {}).it && document.querySelector('#sBoard').innerText.trim().length > 30)"      # la 1.ª pregunta sale al azar: si toca «Escribir» no hay opciones que contar
def ok(tag, name, yes, extra=""): res.append(bool(yes)); print(("PASS " if yes else "FAIL ") + tag + " " + name + (" · " + str(extra)[:700] if not yes else ""), flush=True)
COLS = [{"id": "img", "type": "img", "label": "Imagen"}, {"id": "es", "type": "text", "lang": "es", "label": "Español"}, {"id": "et", "type": "text", "lang": "et", "label": "Estonio"}]
AUD = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA="
def cuenta(img):
    im = lambda n, **k: dict({"name": n, "key": n, "w": 64, "h": 64, "size": 300, "createdAt": 5, "bid": "-"}, **k)
    return {"mig14": {"ok": True, "at": 1, "sync": 1}, "profile": {"catsSeeded": True, "libSeeded": True, "pwHint": True, "bibAsk": "no"},
      "vlib": {"f": {"f1": {"name": "Unidad 1", "parent": "", "order": 0}}, "s": {"v1": {"name": "Animales", "folder": "f1", "cols": COLS, "n": 2, "order": 0, "updatedAt": 5, "createdAt": 5, "pub": "ABC123"}, "v2": {"name": "Casa", "folder": "", "cols": COLS, "n": 1, "order": 1, "updatedAt": 5, "createdAt": 5}},
               "c": {"v1": {"r0": {"v": {"es": "perro", "et": "koer"}, "pos": 0, "img": "i1", "imgM": True}, "r1": {"v": {"es": "gato", "et": "kass"}, "pos": 1}}, "v2": {"r0": {"v": {"es": "mesa", "et": "laud"}, "pos": 0}}}},
      "sets": {"s1": {"motor": "q", "creacion": "manual", "titulo": "Preguntas", "tipo": "elegir", "tiempo": 0, "n": 2, "nx": 1, "nw": 1, "nq": 1, "createdAt": 1, "updatedAt": 1, "ind": {"code": "ZZZ999", "at": 1}},
               "c1": {"motor": "cl", "creacion": "clase", "tipo": "relaciona", "titulo": "Relaciona", "n": 3, "createdAt": 1, "updatedAt": 1}},
      "setq": {"s1": {"e1": {"tipo": "elegir", "texto": "koer", "correcta": ["el perro"], "incorrectas": ["el gato", "la vaca"], "pos": 0, "media": {"img": "i1"}}, "a1": {"tipo": "auto", "palabra": {"es": "gato", "et": "kass"}, "pos": 1}, "d1": {"tipo": "dictado", "texto": "hola", "media": {"aud": "a1"}, "pos": 2}}},
      "setx": {"c1": {"lados": ["es", "et"], "pares": {"0": {"a": {"t": "perro"}, "b": {"t": "koer"}}, "1": {"a": {"t": "gato"}, "b": {"t": "kass"}}, "2": {"a": {"t": "vaca"}, "b": {"t": "lehm"}}}}},
      "images": {"i1": im("perro"), "i2": im("suelta")}, "imgdata": {"i1": img, "i2": img}, "auds": {"a1": {"dur": 1, "size": 60, "mime": "audio/wav", "createdAt": 1}}, "auddata": {"a1": AUD},
      "groups": {"g1": {"name": "7A-SECRETO", "createdAt": 1}}, "roster": {"x1": {"name": "Alumna Secreta"}}, "games": {"old": {"at": 5, "end": 6, "title": "P", "mod": "ffa", "rit": "dir", "rank": [{"n": "ApodoSecreto", "pos": 1}]}}}

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"]); opt = dict(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 900}, has_touch=mobile, is_mobile=mobile, locale="es-ES", accept_downloads=True)
        def contexto():
            cx = b.new_context(**opt); cx.add_init_script("window.VDM_BIB_MS = 250; window.VDM_SUG_MS = 300"); cx.add_init_script("delete Window.prototype.showDirectoryPicker; delete window.showDirectoryPicker;" if mobile else "window.showDirectoryPicker = async () => { window.__pick = (window.__pick || 0) + 1; return navigator.storage.getDirectory(); }"); return cx
        def db(p, path): return p.evaluate("(q) => q.split('\\u0001').reduce((o, k) => o == null ? null : (o[k] === undefined ? null : o[k]), JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'))", path.replace("/", "\u0001"))
        def put(p, path, v): p.evaluate("""([q, v]) => { const d = JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'), s = q.split('/'); let o = d; s.slice(0, -1).forEach(k => o = o[k] = o[k] || {}); if (v === null) delete o[s[s.length - 1]]; else o[s[s.length - 1]] = v; localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }""", [path, v])
        def cap(p, n):
            if CAP: os.makedirs(CAP, exist_ok=True); p.screenshot(path=os.path.join(CAP, tag + "-" + n + ".png"))
        def nueva(cx, url=URL):
            p = cx.new_page(); p.set_default_timeout(12000); p.on("pageerror", lambda e: errs.append(tag + " " + str(e))); p.on("dialog", lambda d: d.accept()); p.goto(url); return p
        def entra(p, uid="P1", name="Uno"): p.evaluate("(v) => localStorage.setItem('vdmDemoGoogle', JSON.stringify(v))", {"uid": uid, "name": name, "mail": name.lower() + "@gmail.com"}); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(700)
        def until(p, js, arg=None, n=80):
            for _ in range(n):
                try:
                    if p.evaluate(js, arg): return True
                except Exception: pass
                p.wait_for_timeout(150)
            return False
        nav = lambda p, k: p.evaluate("(k) => { const b = document.querySelector(`#side [data-nav=\"${k}\"]`); b.click(); }", k)
        def datos(p): nav(p, "settings"); p.click('[data-vsub="data"]'); p.wait_for_selector("#ofSet button")
        def escoge(p, sel, f):
            with p.expect_file_chooser() as fc: p.click(sel)
            fc.value.set_files(f)
        dato = lambda p: p.evaluate("() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#963'; x.fillRect(8, 8, 40, 40); return c.toDataURL('image/webp', .8); }")
        # ---------- A. exportar ----------
        cx = contexto(); p = nueva(cx); p.wait_for_selector("#goTeacher"); IMG = dato(p); C0 = cuenta(IMG); put(p, "admins/P1", True); put(p, "profs/P1", {"st": "ok", "name": "Uno", "mail": "uno@gmail.com", "at": 1}); put(p, "teachers/P1", C0)
        for pid, st in (("es:perro:et:krants", "ok"), ("es:perro:et:peni", "col"), ("es:perro:et:mutt", "new")): w = pid.split(":")[3]; put(p, "bib/pal/" + pid, {"l1": "es", "w1": "perro", "l2": "et", "w2": w, "st": st, "n": 2, "at": 1})
        # las claves de la biblioteca van con l1 < l2: aquí es < et
        entra(p); datos(p); p.click("#ofS3"); p.wait_for_selector("#ofGo"); cap(p, "exportar"); x = p.inner_text("#mbox"); ok(tag, "A1 antes de guardar dice qué lleva, cuánto ocupa y que no tiene contraseña", "🃏 2" in x and "🎮 1" in x and "🧲 1" in x and "🖼 2" in x and "MB" in x and "contraseña" in x, x)
        F = os.path.join(DIR, tag + "-copia.vdm")
        if mobile:
            with p.expect_download() as dl: p.click("#ofGo")
            dl.value.save_as(F); ok(tag, "A2 en el móvil va a Descargas, en un solo archivo", dl.value.suggested_filename.endswith(".vdm")); p.wait_for_selector("text=Copia guardada")
        else:
            p.click("#ofGo"); p.wait_for_selector("text=Copia guardada"); s = p.evaluate("async () => { const d = await navigator.storage.getDirectory(); for await (const [n, h] of d.entries()) if (n.endsWith('.vdm')) return [n, await (await h.getFile()).text()]; }"); open(F, "w", encoding="utf-8").write(s[1]); ok(tag, "A2 en el ordenador se elige la carpeta y se guarda ahí", s[0].startswith("vd-manager-copia-") and p.evaluate("window.__pick") == 1)
            p.click("#mbox .mbtns [data-close]"); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600); datos(p); p.click("#ofS3"); p.wait_for_selector("#ofGo"); ok(tag, "A3 la próxima vez recuerda la carpeta", "Carpeta" in p.inner_text("#ofDir")); p.click("#ofGo"); p.wait_for_selector("text=Copia guardada"); ok(tag, "A3b y no la vuelve a pedir", p.evaluate("window.__pick || 0") == 0)
        p.click("#mbox .mbtns [data-close]"); T = open(F, encoding="utf-8").read(); LN = [json.loads(l) for l in T.splitlines()]; por = lambda k: [l for l in LN if l.get("k") == k]
        ok(tag, "A4 lleva Flashcards, Sets, 🧲, imágenes, audios, el diccionario y las palabras revisadas", {l["id"] for l in por("i")} == {"i1", "i2"} and [l["id"] for l in por("a")] == ["a1"] and len(por("d")[0]["v"]) > 3e6 and sorted(x[3] for x in por("b")[0]["v"]) == ["krants", "peni"], [por("b"), len(por("d"))])
        ok(tag, "A5 no lleva alumnos, grupos, partidas ni enlaces publicados", not re.search(r"SECRETO|Secret|ABC123|ZZZ999|uno@gmail", T))
        FULL = os.path.join(DIR, tag + "-full.json"); json.dump({"format": "vdmanager-full", "version": 1, "uid": "P1", "at": "2026-12-20T10:00:00.000Z", "data": C0}, open(FULL, "w", encoding="utf-8"), ensure_ascii=False)

        # ---------- B. abrir en otro dispositivo, sin sesión ----------
        cy = contexto(); q = nueva(cy); q.wait_for_selector('#ofHome [data-of="open"]'); cap(q, "portada"); MAL = os.path.join(DIR, "mal.vdm"); open(MAL, "w", encoding="utf-8").write("\n".join(T.splitlines()[:9])); escoge(q, '#ofHome [data-of="open"]', MAL); q.wait_for_selector(".toast.bad"); ok(tag, "B1 un archivo cortado no se abre y lo dice", "incompleto" in q.inner_text("#toasts"))
        OTRO = os.path.join(DIR, "otro.txt"); open(OTRO, "w").write("hola"); q.wait_for_timeout(3300); q.wait_for_selector('#ofHome [data-of="open"]'); escoge(q, '#ofHome [data-of="open"]', OTRO); q.wait_for_selector(".toast.bad"); ok(tag, "B2 otro archivo, tampoco", "no es una copia" in q.inner_text("#toasts"))
        x = q.evaluate("""async () => { const L = [{ format: 'vdmanager-copia', version: 1, at: 1, uid: 'x' }, { k: 'n', id: 'images', v: { 'a"><img src=x onerror=alert(1)>': { name: 'm' }, bien: { name: 'b' } } }, { k: 'i', id: 'bien', v: 'javascript:alert(1)' }, { k: 'fin', n: 4 }].map(JSON.stringify); const C = await OFF._.leer(new File([L.join('\\n')], 'x.vdm')); return [Object.keys(C.N.images), await C.img('bien')]; }"""); ok(tag, "B2b un archivo manipulado no cuela código", x == [["bien"], None], x)
        q.route("**/diccionario.json.gz", lambda r: r.abort()); escoge(q, '#ofHome [data-of="open"]', F); q.wait_for_selector("#sDash.on"); q.wait_for_selector('#vlPane [data-k="s:v2"]'); cap(q, "dentro")
        ok(tag, "B3 se abre sin iniciar sesión y lo avisa siempre", "Sin conexión · copia del" in q.inner_text("#ofBar") and q.locator("#hdrOf").is_visible()); m = q.locator("#side [data-nav]").evaluate_all("L => L.map(x => x.dataset.nav)"); ok(tag, "B4 en el menú, solo lo que funciona sin internet", m == ["create", "vlib", "cl", "banks", "fav", "settings", "guide"], m)
        q.evaluate("VL.leave()"); abre = lambda i: (q.locator(f'#vlPane [data-k="{i}"]').tap() if mobile else q.locator(f'#vlPane [data-k="{i}"]').dblclick())
        abre("f:f1"); q.wait_for_selector('#vlPane [data-k="s:v1"]'); abre("s:v1"); q.wait_for_selector("#vlRo"); q.wait_for_timeout(500); cap(q, "solo-ver"); c = lambda r, k="et": q.locator(f"#vlEd tr[data-id='{r}'] input[data-v='{k}']")
        ok(tag, "B5 las Flashcards de la copia se ven y se oyen, pero no se cambian", c("r0").is_disabled() and c("r0").input_value() == "koer" and q.locator("#vlEdFc").is_enabled() and q.locator("#vlEd tr[data-id='r0'] [data-say]").first.is_enabled() and q.evaluate("(document.querySelector(\"#vlEd tr[data-id='r0'] td.c-img img\") || {}).naturalWidth") == 64)
        q.click("#vlRoD"); until(q, "() => !document.querySelector('#vlRo') && document.querySelector('#vlEd input[data-v]')"); q.wait_for_timeout(300); fila = q.locator("#vlEd tr.vlr").nth(0); fila.locator('input[data-v="et"]').fill(""); q.evaluate("document.activeElement.blur()"); q.wait_for_timeout(150); fila = q.locator("#vlEd tr.vlr").nth(0); fila.locator('input[data-v="et"]').focus(); q.wait_for_function("document.querySelectorAll('#trMenu.on .tropt').length > 0"); q.wait_for_timeout(300); M = q.eval_on_selector_all("#trMenu.on .tropt", "L => L.map(x => x.textContent)"); cap(q, "traducciones")
        ok(tag, "B6 el duplicado sí se cambia, y salen las traducciones: las de la biblioteca revisada y las del diccionario de la copia", any("krants" in x for x in M) and any("koer" in x for x in M), M); q.keyboard.press("Escape")
        fila.locator('input[data-v="et"]').fill("koerake"); q.keyboard.press("Escape"); q.evaluate("document.activeElement.blur()"); q.wait_for_timeout(1200); ok(tag, "B7 lo nuevo se cuenta en el aviso", "1 cosa nueva sin subir" in q.inner_text("#ofBar"), q.inner_text("#ofBar"))
        # sets
        nav(q, "banks"); q.wait_for_selector('[data-sid="s1"]'); ok(tag, "B8 en Sets no sale «Asignar»", not q.locator('[data-sid="s1"] [data-shw]').is_visible()); q.click('[data-sid="s1"] [data-splay]'); q.wait_for_selector("#bdGo"); cap(q, "pizarra"); q.uncheck("#bdWheel"); q.click("#bdGo"); until(q, "() => GM._bd() && GM._bd().qs.length"); q.wait_for_timeout(500); cap(q, "pizarra2"); ok(tag, "B9 ▶ Jugar abre la 🖥 Pizarra y funciona", q.evaluate(PIZ) and q.evaluate("GM._bd().qs.length") > 0)
        q.evaluate("GM._bd() && document.querySelector('#sBoard .gtop button').click()"); q.wait_for_timeout(300)
        if q.locator("#modal.on #mOk").count(): q.click("#mOk")
        until(q, "() => document.querySelector('#sDash').classList.contains('on')"); nav(q, "banks"); q.click('[data-sid="s1"] [data-sedit]'); q.wait_for_selector("#mOk"); ok(tag, "B10 editar uno de la copia: propone duplicarlo", "duplicas" in q.inner_text("#mbox")); q.click("#mOk"); q.wait_for_selector('#pSetEd [data-se="play"]'); q.wait_for_timeout(400); sid = q.evaluate("SE.cur()"); ok(tag, "B11 y edita el duplicado", sid and sid != "s1" and not q.evaluate("(i) => OFF.orig('sets', i)", sid))
        nav(q, "banks"); q.evaluate("SE.close && SE.close()"); q.wait_for_timeout(400)
        # 🧲 nueva y jugar
        nav(q, "cl"); q.wait_for_selector('[data-sid="c1"]'); q.click('[data-sid="c1"] [data-splay]'); q.wait_for_selector("#clPlayBox #clpBoard > *"); ok(tag, "B12 las 🧲 actividades se juegan", True); q.evaluate("CL.cerrar()")
        x = q.evaluate("async () => { const R = VDSets._raw(), u = 'P1', o = {}; for (const [k, f] of [['orig', () => R.set(`teachers/${u}/sets/s1/titulo`, 'X')], ['borrar', () => R.remove(`teachers/${u}/vlib/c/v1`)], ['sala', () => R.set('rooms/123456', { owner: u })], ['otro', () => R.update('', { 'bib/pal/x': 1 })]]) { try { await f(); o[k] = 'ok'; } catch (e) { o[k] = e.code; } } o.t = await R.get(`teachers/${u}/sets/s1/titulo`); return o; }"); ok(tag, "B13 aunque algo lo intente, lo de la copia no se toca y no se crean salas", x["orig"] == x["borrar"] == "local/original" and x["sala"] == x["otro"] == "PERMISSION_DENIED" and x["t"] == "Preguntas", x)
        q.evaluate("GM.quickPlay && VDM.toast('')"); datos(q); cap(q, "ajustes"); ok(tag, "B14 Ajustes: solo la copia (ni cuenta ni copias de seguridad)", not q.locator("#bBackupFull").is_visible() and not q.locator('[data-vsub="acc"]').is_visible() and q.locator("#ofS2").is_visible())
        q.reload(); q.wait_for_selector("#sDash.on"); q.wait_for_timeout(600); n = q.evaluate("Number(document.getElementById('ofBar').dataset.n)"); ok(tag, "B15 al recargar, sigue con la copia y con lo nuevo", n == 2, n)
        ov = [q.evaluate("Math.max(document.documentElement.scrollWidth, document.getElementById('lang').getBoundingClientRect().right) - innerWidth")]
        for l in ("et", "en"): q.evaluate("(l) => { const s = document.getElementById('lang'); s.value = l; s.dispatchEvent(new Event('change')); }", l); q.wait_for_timeout(250); x = q.inner_text("#ofBar") + q.inner_text("#pSet") + q.inner_text("#pVlib"); ok(tag, "B16 textos en " + l, not re.search(r"\bof[A-Z]\w+", x), x)
        q.evaluate("(l) => { const s = document.getElementById('lang'); s.value = l; s.dispatchEvent(new Event('change')); }", "es"); q.wait_for_timeout(200)
        q.click("#ofX"); q.wait_for_selector('#ofHome [data-of="go"]'); cap(q, "seguir"); ok(tag, "B17 al salir, en la portada queda «Seguir con la copia del…»", "Seguir con la copia del" in q.inner_text("#ofHome")); q.click('#ofHome [data-of="open"]') if False else None
        q.click('#ofHome [data-of="del"]'); q.wait_for_selector("#mOk"); ok(tag, "B18 antes de borrarla avisa de lo que no se ha subido", "2 cosas" in q.inner_text("#mbox")); q.click("#mbox .mbtns [data-close]")

        # ---------- C. subir ----------
        put(q, "profs/P1", {"st": "ok", "name": "Uno", "mail": "uno@gmail.com", "at": 1}); C1 = json.loads(json.dumps(C0)); C1["sets"]["s1"]["titulo"] = "Cambiado en casa"; del C1["images"]["i1"]; del C1["imgdata"]["i1"]; put(q, "teachers/P1", C1)
        q.click('#ofHome [data-of="go"]'); q.wait_for_selector("#ofUpG"); q.click("#ofUpG"); q.wait_for_selector("#goTeacher"); q.wait_for_timeout(500); entra(q); q.wait_for_selector("#ofUpOk"); cap(q, "subir"); x = q.inner_text("#mbox"); ok(tag, "C1 al entrar en la cuenta, propone subir lo nuevo y dice a qué cuenta", "uno@gmail.com" in x and "Animales" in x and "Preguntas" in x, x); q.click("#ofUpOk"); until(q, "() => { const T = JSON.parse(localStorage.vdmDemoDB).teachers.P1; return Object.keys(T.sets).length === 3 && Object.keys(T.vlib.s).length === 3; }"); q.wait_for_timeout(1500)
        S = db(q, "teachers/P1"); nv = [k for k in S["vlib"]["s"] if k not in ("v1", "v2")]; ns = [k for k in S["sets"] if k not in ("s1", "c1")]
        ok(tag, "C2 se añaden como nuevos, con sus tarjetas y preguntas", len(nv) == 1 and "koerake" in json.dumps(S["vlib"]["c"][nv[0]]) and S["vlib"]["s"][nv[0]]["folder"] == "f1" and len(ns) == 1 and len(S["setq"][ns[0]]) == 3, [nv, ns]); ok(tag, "C3 lo que ya había no se toca, aunque haya cambiado", S["sets"]["s1"]["titulo"] == "Cambiado en casa" and S["vlib"]["c"]["v1"] == C0["vlib"]["c"]["v1"]); ok(tag, "C4 si a lo nuevo le falta una imagen en la cuenta, la sube también", "i1" in S["images"] and S["imgdata"]["i1"] == IMG)
        until(q, "() => !!((JSON.parse(localStorage.vdmDemoDB).bib || {}).pal || {})['es:perro:et:koerake']"); ok(tag, "C5 las palabras nuevas entran entonces en la biblioteca común", db(q, "bib/pal/es:perro:et:koerake")); q.reload(); q.wait_for_selector("#sDash.on"); q.wait_for_timeout(1200); ok(tag, "C6 no lo vuelve a proponer", not q.locator("#ofUp").is_visible())

        # ---------- D. restaurar ----------
        put(q, "teachers/P1/vlib/s/v2", None); put(q, "teachers/P1/vlib/c/v2", None); put(q, "teachers/P1/images/i2", None); put(q, "teachers/P1/imgdata/i2", None); q.reload(); q.wait_for_selector("#sDash.on"); q.wait_for_timeout(700); datos(q); escoge(q, "#ofS4", F); q.wait_for_selector("#rxOk"); x = q.evaluate("[...document.querySelectorAll('.cprow')].map(l => [l.textContent.trim(), l.querySelector('input').checked])"); cap(q, "restaurar")
        ok(tag, "D1 lista de lo que hay: marcado solo lo que falta", dict((a.split(" · ")[0].strip(), b_) for a, b_ in x) == {"Animales": False, "Casa": True, "Preguntas": False, "Relaciona": False}, x); q.evaluate("document.querySelectorAll('details.cudet').forEach(d => { d.open = true; })"); q.locator(".cprow", has_text="Preguntas").locator("input").check(); q.locator(".cprow", has_text="Relaciona").locator("input").check(); q.check("#rxS"); q.click("#rxOk"); q.wait_for_selector("text=Restaurado"); cap(q, "restaurado"); r = q.inner_text("#mbox"); S = db(q, "teachers/P1"); ex = [v for k, v in S["sets"].items() if k not in ("s1", "c1", ns[0])]
        ok(tag, "D2 lo borrado vuelve; lo distinto entra aparte, con la fecha; lo igual no se repite", S["vlib"]["s"].get("v2", {}).get("name") == "Casa" and S["vlib"]["c"]["v2"] and S["sets"]["s1"]["titulo"] == "Cambiado en casa" and len(ex) == 1 and ex[0]["titulo"].startswith("Preguntas (copia del") and "iguales: 1" in r, [r, ex]); ok(tag, "D3 las imágenes sueltas, también", "i2" in S["images"] and S["imgdata"]["i2"] == IMG)
        q.click("#mbox .mbtns [data-close]"); put(q, "teachers/P1/sets/c1", None); put(q, "teachers/P1/setx/c1", None); q.reload(); q.wait_for_selector("#sDash.on"); q.wait_for_timeout(700); datos(q); escoge(q, "#ofS4", FULL); q.wait_for_selector("#rxOk"); q.click("#rxOk"); q.wait_for_selector("text=Restaurado"); S = db(q, "teachers/P1"); ok(tag, "D4 vale también la «copia de seguridad completa» de siempre", S["sets"].get("c1", {}).get("titulo") == "Relaciona" and S["setx"]["c1"] and S["groups"] == C0["groups"])
        ov.append(q.evaluate("document.documentElement.scrollWidth - innerWidth")); ok(tag, "D5 nada se sale por los lados", all(v <= 1 for v in ov), ov); cy.close(); cx.close()

        # ---------- E. la red cortada de verdad, sin modo demo ----------
        cz = contexto(); cz.route("**/www.gstatic.com/**", lambda x: x.abort()); r = nueva(cz, REAL + "?sw=1"); r.evaluate("navigator.serviceWorker.ready.then(() => true)"); r.wait_for_timeout(1500); cz.set_offline(True); r.close(); r = cz.new_page(); r.set_default_timeout(15000); r.on("pageerror", lambda e: errs.append(tag + " " + str(e))); r.goto(REAL); r.wait_for_selector("#sOff.on"); r.wait_for_selector('#ofOff [data-of="open"]'); cap(r, "sin-red"); ok(tag, "E1 sin internet y sin sesión, la pantalla «Sin conexión» deja abrir una copia", True)
        escoge(r, '#ofOff [data-of="open"]', F); r.wait_for_selector("#sDash.on", timeout=25000); r.wait_for_selector('#vlPane [data-k="s:v2"]'); ok(tag, "E2 se abre con la red cortada", "Sin conexión" in r.inner_text("#ofBar")); ok(tag, "E3 el diccionario funciona con la red cortada", r.evaluate("async () => { await VDTr.dic(); return VDDic.buscar('mesa', 'es', 'et').includes('laud'); }"))
        nav(r, "banks"); r.click('[data-sid="s1"] [data-splay]'); r.wait_for_selector("#bdGo"); r.uncheck("#bdWheel"); r.click("#bdGo"); until(r, "() => GM._bd() && GM._bd().qs.length"); until(r, PIZ, n=60); cap(r, "sin-red-pizarra"); ok(tag, "E4 y la 🖥 Pizarra", r.evaluate(PIZ)); r.close(); r = cz.new_page(); r.set_default_timeout(15000); r.goto(REAL); r.wait_for_selector('#ofOff [data-of="go"]'); r.click('#ofOff [data-of="go"]'); r.wait_for_selector("#sDash.on"); ok(tag, "E5 al volver a abrirla, «Seguir con la copia»", True); b.close()

w = sys.argv[1] if len(sys.argv) > 1 else "all"
for m in ([False] if w == "d" else [True] if w == "m" else [False, True]): run(m)
ok("·", "sin errores de JavaScript", not errs, errs[:5])
print(f"\n{sum(res)}/{len(res)} correctas"); sys.exit(0 if all(res) else 1)
