"""v0.43-b1.2 · Madrid y Granada (pruebas/historia-hispano/, el contenido de verdad de 5.º) importadas por el profesor, publicadas y jugadas enteras por un alumno, con respuestas de un toque.
   Escritorio y móvil, modo demo. Lo que la app lee y escribe pasa por las reglas de verdad. Los dos juegos (globos y parejas) se dan por ganados: son de otra parte de la app.
   python3 test-b12-historia-demo.py [d|m|all]     CAPTURAS=carpeta"""
import os, sys, json, subprocess, tempfile, time
HERE = os.path.dirname(os.path.abspath(__file__))
A = open(os.path.join(HERE, "test-18a-demo.py"), encoding="utf-8").read(); ns = {"__file__": os.path.join(HERE, "test-18a-demo.py")}; exec(A.split("\ndef run(mobile):")[0], ns)
REC, URL, RULES, sync_playwright = ns["REC"], ns["URL"], ns["RULES"], ns["sync_playwright"]
B = open(os.path.join(HERE, "test-12b-demo.py"), encoding="utf-8").read(); SOLVE = B.split('SOLVE = r"""')[1].split('"""')[0].replace("const L = VDLesson._last, q = L && L._S && L._S.cur && L._S.cur.q;", "const L = VDLesson._last, S = (L && L._S) || {}, q = S.cur ? S.cur.q : (S.q || [])[S.i];")
CAP = os.environ.get("CAPTURAS"); res, errs, ops = [], [], []
UNO = {"imgword", "tf", "gap", "pick", "expr"}
def ok(tag, name, yes, extra=""): res.append(bool(yes)); print(("PASS " if yes else "FAIL ") + tag + " " + name + (" · " + str(extra)[:700] if not yes else ""), flush=True)
CIU = [json.load(open(os.path.join(HERE, "historia-hispano", f), encoding="utf-8")) for f in ("5-1-madrid.json", "5-2-granada.json")]
FOTOS = ["hotel", "museo", "metro", "hospital", "siete", "doce", "trece", "veinte", "mochila", "silla", "libro"]
PIX = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC"

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); cx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 768}, has_touch=mobile, is_mobile=mobile, locale="es-ES")
        cx.expose_function("__rec", lambda o: ops.append(o)); cx.add_init_script(REC); cx.add_init_script("window.VDM_BIB_MS = 999999; if (window.speechSynthesis) window.speechSynthesis.speak = () => {};"); cx.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        db = lambda p, path: p.evaluate("(q) => q.split('/').reduce((o, k) => o == null ? null : (o[k] === undefined ? null : o[k]), JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'))", path)
        put = lambda p, path, v: p.evaluate("""([q, v]) => { const d = JSON.parse(localStorage.getItem('vdmDemoDB') || '{}'), s = q.split('/'); let o = d; s.slice(0, -1).forEach(k => o = o[k] = o[k] || {}); if (v === null) delete o[s[s.length - 1]]; else o[s[s.length - 1]] = v; localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }""", [path, v])
        def cap(p, n):
            if CAP: os.makedirs(CAP, exist_ok=True); p.wait_for_timeout(200); p.screenshot(path=os.path.join(CAP, tag + "-h-" + n + ".png"))
        def page(quien=None):
            p = cx.new_page(); p.set_default_timeout(12000); p.on("pageerror", lambda e: errs.append(tag + " " + str(e))); p.on("dialog", lambda d: d.accept()); p.goto(URL); p.wait_for_selector("#goTeacher")
            if quien == "P1": p.evaluate("(v) => localStorage.setItem('vdmDemoGoogle', JSON.stringify(v))", {"uid": "P1", "name": "Profe", "mail": "p1@gmail.com"}); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); p.wait_for_function("VDSets.mode() === 'new' && VDM.imgsReady()"); p.wait_for_timeout(500)
            elif quien: p.evaluate("(u) => sessionStorage.setItem('vdmDemoUser', JSON.stringify({ uid: u, name: '', anon: true, stu: true }))", quien); p.reload(); p.wait_for_selector("#meStList"); p.wait_for_timeout(700)
            return p
        txt = lambda p, s: p.inner_text(s) if p.locator(s).count() else ""
        clic = lambda p, s: (p.locator(s).first.evaluate("e => e.click()"), p.wait_for_timeout(200))
        s0 = page(); [put(s0, k, None) for k in ("teachers", "story", "stp", "students", "uidmap", "storyl", "album")]; put(s0, "profs/P1", {"st": "ok", "name": "Profe", "mail": "p1@gmail.com", "at": 1})
        put(s0, "teachers/P1", {"profile": {"catsSeeded": True, "libSeeded": True, "pwHint": True, "bibAsk": "no"}, "mig14": {"ok": True, "at": 1}, "groups": {"g1": {"name": "5A", "createdAt": 1}}, "images": {"i" + str(i): {"name": n, "key": n, "w": 10, "h": 10, "size": 90, "createdAt": 1} for i, n in enumerate(FOTOS)}, "imgdata": {"i" + str(i): PIX for i in range(len(FOTOS))},
            "story": {"s": {"st1": {"name": "España", "curso": "5", "groups": {"g1": True}, "order": [], "createdAt": 1, "updatedAt": 1, "fmt": 2, "mig": 1, "cfg": {"stars": [60, 80, 95], "lives": {"mode": "lesson", "n": 3, "refill": 30}, "streak": {"mode": "none", "n": 3, "skipWe": True}, "tildeFrom": 3, "rank": True, "langB": "et"}}}}})
        put(s0, "students/s1", {"u": "Ana", "v": 1, "t": "P1", "grp": "g1", "gname": "5A", "av": "a01", "at": 1}); put(s0, "uidmap/Ss1", {"sid": "s1", "v": 1})
        # ---------- el profesor importa y publica ----------
        p = page("P1"); p.evaluate("VDM.setMain('story')"); p.wait_for_timeout(500); clic(p, "[data-open='st1']")
        for w in CIU: p.click("#syWImp"); p.fill("#imT", json.dumps(w, ensure_ascii=False)); p.click("#imOk"); p.wait_for_timeout(900); T_ = txt(p, "#mbox"); clic(p, "#mbox [data-close]")
        W = sorted((db(p, "teachers/P1/story/w2/st1") or {}).values(), key=lambda x: x["name"], reverse=True); nq = lambda w: [sum(len(n.get("items") or []) for e in w["et"] for n in e["nodes"] if n["k"] != "game"), sum(len(e["nodes"]) for e in w["et"])]
        ok(tag, "A1 importadas enteras: Madrid 22 bases y 107 preguntas; Granada, 20 y 96", [w["name"] for w in W] == ["Madrid", "Granada"] and nq(W[0]) == [107, 22] and nq(W[1]) == [96, 20], [[w["name"], nq(w)] for w in W]); ok(tag, "A2 las 11 imágenes, enlazadas por su nombre", len({n_["img"] for w in W for e in w["et"] for x in e["nodes"] for n_ in x.get("items") or [] if n_.get("img")}) == 11)
        p.click("#syPub"); p.wait_for_function("() => !!((JSON.parse(localStorage.vdmDemoDB).story || {}).P1 || {}).st1"); p.wait_for_timeout(600); [put(p, f"story/P1/st1/open/g1/{i}", True) for i in db(p, "teachers/P1/story/w2/st1")]; p.close()
        # ---------- el alumno las juega ----------
        a = page("Ss1"); a.evaluate("() => { EX.tryPlay = (x, y, fin) => setTimeout(() => fin({ ok: 5, bad: 0, tot: 5, ms: 1000 }), 50); }"); visto, toques, conBoton, fich = {}, 0, [], []
        def juega(fallo):
            """una base entera; fallo = falla la primera pregunta (para que vuelva a salir)"""
            nonlocal toques
            for _ in range(120):
                a.wait_for_timeout(60)
                if a.locator("#modal.on .sschest").count(): a.locator("#modal.on .sschest").first.click(); a.click("#ssChOk"); a.wait_for_timeout(300); return
                if not a.locator(".slwrap:not(.ssw)").count(): return
                if a.locator(".slpanel.teofs").count() or a.locator(".slpanel.teoav").count(): a.evaluate("document.querySelectorAll('.slpanel').forEach(x => { const b = x.querySelector('[data-ok],[data-fs]'); if (b) b.click(); })"); continue
                if a.locator("#slNx:not([disabled])").count(): a.click("#slNx"); continue
                if a.locator("#teoRel").count(): a.evaluate("VDLesson._last._S.leido = 1e9"); a.wait_for_function("() => { const b = document.querySelector('.teo #slNext'); return b && !b.disabled; }"); a.click("#slNext"); continue
                if a.locator(".slwrap:not(.ssw) .slq").count() and not a.locator(".slwrap:not(.ssw) #slNext").count():
                    teo = a.locator(".slwrap.teo").count(); q = a.locator(".slwrap:not(.ssw) .slq"); t = q.get_attribute("data-t"); uno = t in UNO or (t in ("trans", "color", "tilde") and not q.locator("[data-tiles],.sldraw,input").count())
                    if teo: a.wait_for_timeout(380)
                    if t in ("trans", "build"): fich.extend(q.locator("[data-tiles] [data-p]").all_inner_texts())
                    if uno and a.locator("#slGo").is_visible(): conBoton.append(t)
                    if not uno and t != "pairs" and not a.locator("#slGo").is_visible(): conBoton.append("falta " + t)
                    visto[t] = visto.get(t, 0) + 1; toques += uno; a.evaluate(SOLVE, not fallo); fallo = False
                    if t != "pairs" and not uno: a.wait_for_timeout(30); a.locator("#slGo").evaluate("e => e.click()")
                    a.wait_for_timeout(300 if teo or t == "pairs" else 30); continue
                if a.locator(".slwrap:not(.ssw) #slNext").count(): a.locator(".slwrap:not(.ssw) #slNext").evaluate("e => e.click()"); continue
        clic(a, "[data-sst='st1']"); a.wait_for_selector(".ssw .stisle"); cap(a, "mapa")
        for w in sorted(db(a, "story/P1/st1/m/worlds"), key=lambda x: x["name"], reverse=True):
            nombre = w["name"]; clic(a, f"[data-sw='{w['id']}']"); a.wait_for_selector(".sset"); n = 0
            for i, e in enumerate(w["et"]):
                a.wait_for_selector(f"[data-ss='{e['id']}']"); clic(a, f"[data-ss='{e['id']}']"); a.wait_for_selector("[data-sn]")
                for j, nid in enumerate(a.evaluate("[...document.querySelectorAll('.ssw [data-sn]')].map(x => x.dataset.sn)")):
                    s = f".ssw [data-sn='{nid}']"
                    if not a.locator(s).is_enabled(): ok(tag, f"B {nombre}: la base {nid} se abre a su hora", False, txt(a, ".ssw")[:300]); continue
                    clic(a, s); a.wait_for_timeout(250); juega(j == 2 and i == 0); a.wait_for_timeout(250); n += 1
                if i == 0: cap(a, nombre + "-camino")
                a.wait_for_timeout(150); clic(a, "#ssX")
            P = db(a, "stp/s1/P1_st1/n") or {}; mias = [r for r in P.values() if r.get("w") == w["id"]]; ok(tag, f"B {nombre}, jugada entera: {n} bases, todas con ⭐ y el jefe vencido", len(mias) == n == {"Madrid": 22, "Granada": 20}[nombre] and all(r["s"] >= 1 for r in mias), [n, len(mias), [r for r in mias if r["s"] < 1]])
            a.wait_for_timeout(200); ok(tag, f"B {nombre}: la etapa queda terminada", bool((db(a, "stp/s1/P1_st1/et") or {}).get(w["id"])), db(a, "stp/s1/P1_st1/et")); clic(a, "#ssX") if a.locator(".ssw .sset").count() else None; a.wait_for_selector(".ssw .stisle")
        ok(tag, "C1 «Comprobar» sale solo donde hace falta", not conBoton, conBoton); ok(tag, "C2 han salido los 14 tipos de pregunta de las dos ciudades", len(visto) == 14, visto); ok(tag, "C3 la mayoría se contesta con un toque", toques > sum(visto.values()) * .5, [toques, sum(visto.values())])
        ok(tag, "C4 ninguna ficha lleva una frase", fich and not any(" " in x.strip() for x in fich), [x for x in fich if " " in x.strip()]); r = db(a, "stp/s1/P1_st1/rv") or {}; ok(tag, "C5 el repaso guarda todas con su clave de siempre", len(r) >= 180, len(r)); print("  ", tag, "preguntas contestadas:", sum(visto.values()), visto); b.close()

m = sys.argv[1] if len(sys.argv) > 1 else "all"
if m in ("d", "all"): run(False)
if m in ("m", "all"): run(True)
ok("·", "sin errores de página", not errs, errs[:6])
f = os.path.join(tempfile.mkdtemp(), "ops.json"); json.dump(ops, open(f, "w")); r = subprocess.run(["node", os.path.join(HERE, "test-16a-reglas.js"), RULES, f], capture_output=True, text=True, cwd=HERE); print("\n".join((r.stdout + r.stderr).strip().splitlines()[-8:]).replace("correctas", "operaciones como se esperaba"))
ok("·", f"las {len(ops)} operaciones grabadas cuadran con las reglas de verdad", r.returncode == 0 and len(ops) > 100)
print(f"\n{sum(res)}/{len(res)} correctas"); sys.exit(0 if all(res) else 1)
