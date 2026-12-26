"""Fase 11D-1 · Vídeos (editor + directo) y Mis predeterminados. Modo demo (FIREBASE_CONFIG = null en http://localhost:8765/).
   Necesita un vídeo WebM de prueba: ffmpeg -f lavfi -i testsrc=duration=40:size=320x180:rate=15 -c:v libvpx -b:v 200k /tmp/test40.webm
   python3 test-11d-demo.py [d|m|all]"""
import sys, json, os, time
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
URL = "http://localhost:8765/index.html"; VIDEO = "/tmp/test40.webm"
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
ME = "(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;return (db.teachers||{})[u]||{}})()"
def me(page): return page.evaluate(ME)
def vids(page): return (me(page).get("videos") or {}).get("v") or {}
def vid_by(page, name): return next((k for k, v in vids(page).items() if v.get("name") == name), None)
def room(page, pin): return page.evaluate(f"(()=>(JSON.parse(localStorage.getItem('vdmDemoDB')||'{{}}').rooms||{{}})['{pin}']||null)()")
def seed(page):
    page.evaluate("""()=>{ const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');
      const me=(db.teachers=db.teachers||{})[u]=db.teachers[u]||{};
      me.banks={b1:{name:'Vocabulario 7',cat:'',n:4,nw:4,nq:0,createdAt:1,updatedAt:1,folder:''}};
      me.cards={b1:{w0:{type:'word',es:'perro',art:'el',et:'koer',pos:0},w1:{type:'word',es:'gato',art:'el',et:'kass',pos:1},w2:{type:'word',es:'casa',art:'la',et:'maja',pos:2},w3:{type:'word',es:'mesa',art:'la',et:'laud',pos:3}}};
      me.groups={g1:{name:'7A',createdAt:1}};
      localStorage.setItem('vdmDemoDB',JSON.stringify(db)); }""")
def login(page):
    page.goto(URL); page.wait_for_selector("#goTeacher"); page.click("#goTeacher"); page.wait_for_selector("#sDash.on")
    seed(page); page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(700)
def vis(page, sel):
    try: return page.locator(sel).first.is_visible()
    except Exception: return False
def nav(page, k, label):
    if k in ("vlib", "cl", "banks", "vid") and not page.locator(f"[data-nav={k}]:visible").count() and page.locator("[data-nav=mat]:visible").count(): page.locator("[data-nav=mat]:visible").first.click(); page.wait_for_timeout(300)      # v0.44-b1 (R4): en el móvil están dentro de «Material»
    if page.locator(f"[data-nav={k}]:visible").count(): page.locator(f"[data-nav={k}]:visible").first.click()
    else:
        page.locator("[data-nav=more]:visible").first.click(); page.wait_for_timeout(250)
        page.locator("#menu button[data-i]", has_text=label).first.click()
    page.wait_for_timeout(450)
def ptime(page): return page.evaluate("VID._.D.pl ? VID._.D.pl.time() : -1")
def seek(page, x): page.evaluate(f"VID._.D.pl.seek({x})"); page.wait_for_timeout(300)
def join(ctx, pin, name, tag):
    p2 = ctx.new_page(); p2.on("pageerror", lambda e: errs.append(tag + " stu " + str(e)))
    p2.goto(URL + "?pin=" + pin); p2.wait_for_selector("#jPin"); p2.fill("#jPin", pin); p2.fill("#jName", name); p2.click("#jGo"); p2.wait_for_timeout(900)
    if p2.locator("#sAvatar.on").count():
        p2.locator("#sAvatar [data-av]").first.click(); p2.wait_for_timeout(200)
        if p2.locator("#avGo").count(): p2.click("#avGo")
        p2.wait_for_timeout(700)
    return p2
def hph(page): return page.evaluate("(()=>{const H=VID._H; return H&&H.ph?JSON.parse(JSON.stringify(H.ph)):null})()")

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        ctxb = b.new_context(viewport={"width": 390, "height": 800} if mobile else {"width": 1366, "height": 860}, has_touch=mobile, is_mobile=mobile, accept_downloads=True)
        page = ctxb.new_page()
        page.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        page.on("console", lambda m: errs.append(tag + " console " + m.text + " @ " + (m.args[0].evaluate("e=>e&&e.stack||''")[:300] if m.args else "")) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text else None)
        page.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        login(page)
        # ---------- A. menú y lista ----------
        nav_txt = page.inner_text("#side") if not mobile else ""
        if not mobile: ok(tag + " A1 «🎬 Vídeos» en el menú lateral", page.locator("#side [data-nav=vid]").count() == 1)
        nav(page, "vid", "Vídeos")
        ok(tag + " A2 sección Vídeos vacía con «A mi burro (ejemplo)»", vis(page, "#pVid") and vis(page, "#vdBurro"), page.inner_text("#pVid")[:200])
        # ---------- B. A mi burro ----------
        page.click("#vdBurro"); page.wait_for_selector("#vdRight", timeout=8000); page.wait_for_timeout(800)
        vb = vid_by(page, "A mi burro"); v = vids(page).get(vb, {})
        stops = v.get("stops") or []
        ok(tag + " B1 A mi burro importado: paradas 22/45/65/88/110 con 2 preguntas cada una", [s["t"] for s in stops] == [22, 45, 65, 88, 110] and all(len(s["qs"]) == 2 for s in stops), [s.get("t") for s in stops])
        post = v.get("post") or []
        ok(tag + " B2 «Después»: 2 emparejar, elegir, memory, emparejar, estrofa al muro", [q["k"] for q in post] == ["match", "match", "pick", "memory", "match", "free"] and post[-1].get("wall"), [q.get("k") for q in post])
        imgs = (me(page).get("videos") or {}).get("i", {}).get(vb, {})
        ok(tag + " B3 imágenes del vídeo guardadas aparte (19)", len(imgs) == 19, len(imgs))
        ok(tag + " B4 archivo local que falta: pide elegir el archivo", vis(page, ".vdnofile"), page.inner_text("#vdPl")[:120])
        ok(tag + " B5 parada 1 seleccionada con sus 2 preguntas en el panel", page.locator("#vdRight .vditem").count() == 2 and "0:22" in page.inner_text("#vdRight"))
        page.click("#vdBack"); page.wait_for_timeout(500)
        ok(tag + " B6 tarjeta en la lista: 5 paradas · 16 preguntas", "5 paradas · 16 preguntas" in page.inner_text("#pVid"), page.inner_text("#pVid")[:300])
        # ---------- C. vídeo nuevo con archivo local ----------
        page.click("#vdNew"); page.wait_for_selector("#vnN")
        page.click("#vnOk"); page.wait_for_timeout(200)
        ok(tag + " C1 sin enlace ni archivo: avisa", "enlace" in page.inner_text("#vnErr").lower())
        page.fill("#vnU", "https://example.com/x"); page.click("#vnOk"); page.wait_for_timeout(200)
        ok(tag + " C2 enlace raro: no lo reconoce", "reconozco" in page.inner_text("#vnErr"))
        page.fill("#vnU", "https://youtu.be/dQw4w9WgXcQ"); page.evaluate("document.querySelector('#vnU').value=''")
        page.set_input_files("#vnFile", VIDEO); page.wait_for_timeout(200)
        ok(tag + " C3 al elegir archivo se propone el nombre", page.input_value("#vnN") == "test40")
        page.fill("#vnN", "Prueba 40"); page.click("#vnOk"); page.wait_for_selector("#vdPl video", timeout=8000); page.wait_for_timeout(800)
        vp = vid_by(page, "Prueba 40")
        ok(tag + " C4 editor abierto con el reproductor del archivo (40 s)", vp and abs(page.evaluate("VID._.D.pl.dur()") - 40) < 1.5, page.evaluate("VID._.D.pl && VID._.D.pl.dur()"))
        # paradas y cortes
        seek(page, 10); page.click("#vdStop"); page.wait_for_timeout(300)
        seek(page, 25); page.click("#vdStop"); page.wait_for_timeout(300)
        seek(page, 18); page.click("#vdCut"); page.wait_for_timeout(300)
        seek(page, 2); page.click("#vdA"); page.wait_for_timeout(200)
        seek(page, 35); page.click("#vdB"); page.wait_for_timeout(200)
        seek(page, 30); page.click("#vdSkip"); seek(page, 32); page.click("#vdSkip"); page.wait_for_timeout(1100)
        v = vids(page)[vp]
        ok(tag + " C5 paradas 10 y 25, corte 18, inicio 2, fin 35, salto 30–32", [s["t"] for s in v["stops"]] == [10, 25] and v["cuts"] == [18] and v["trim"]["a"] == 2 and v["trim"]["b"] == 35 and v["trim"]["skip"] == [[30, 32]], (v.get("stops"), v.get("cuts"), v.get("trim")))
        frs = page.locator("#vdBar .vdfr").count()
        ok(tag + " C6 barra de fragmentos: 2–10, 10–18, 18–25, 25–35 (4)", frs == 4 and "2:00" not in page.inner_text("#vdBar"), page.inner_text("#vdBar"))
        # repetir fragmento 2 (10–18): se para en 18
        page.locator("#vdBar [data-frrep='1']").click(); page.wait_for_timeout(600)
        t0 = ptime(page); page.wait_for_timeout(9500); t1 = ptime(page)
        ok(tag + " C7 🔁 repite solo el fragmento 10–18 y se para al final", 10 <= t0 <= 12.5 and abs(t1 - 18) < 0.6 and page.evaluate("VID._.D.pl.paused()"), (t0, t1))
        # velocidad libre
        page.fill("#vdRate", "73"); page.press("#vdRate", "Enter"); page.dispatch_event("#vdRate", "change"); page.wait_for_timeout(200)
        ok(tag + " C8 velocidad libre 73 %", abs(page.evaluate("VID._.D.pl.realRate()") - 0.73) < 0.001 and page.input_value("#vdRateR") == "73")
        # 🐢 lento en el fragmento 1 y vuelve a 73 %
        page.locator("#vdBar [data-frslow='0']").click(); page.wait_for_timeout(500)
        r_slow = page.evaluate("VID._.D.pl.realRate()")
        page.evaluate("VID._.D.run.cancelRep()"); page.wait_for_timeout(200)
        ok(tag + " C9 🐢 repite a la velocidad lenta (75 %) y luego vuelve a la elegida", abs(r_slow - 0.75) < 0.01 and abs(page.evaluate("VID._.D.pl.realRate()") - 0.73) < 0.01, r_slow)
        # v0.45 (fallo 43): cambiar de idioma con el editor abierto: todo el editor cambia y el vídeo sigue en el mismo segundo
        seek(page, 21); page.select_option("#lang", "et"); page.wait_for_timeout(1500)
        et = page.evaluate("[I18N.et.vdTitle, document.querySelector('#vdBack').textContent, VID._.D.pl ? VID._.D.pl.time() : -1]"); page.select_option("#lang", "es"); page.wait_for_timeout(1500)
        ok(tag + " C10 el editor pasa entero a estonio y el vídeo sigue por el mismo segundo (v0.45)", et[0] in et[1] and abs(et[2] - 21) < 1 and abs(page.evaluate("VID._.D.pl.time()") - 21) < 1 and "Vídeos" in page.inner_text("#vdBack"), et)
        # preguntas en la parada 1
        page.locator("#vdMarks [data-msel='0']").click(); page.wait_for_timeout(300)
        page.locator("#vdRight [data-add=pick]").click(); page.wait_for_timeout(300)
        it = page.locator("#vdRight .vditem").last
        it.locator("[data-f=t]").fill("¿Qué animal es?"); it.locator("[data-o='0']").fill("gato"); it.locator("[data-o='1']").fill("perro")
        it.locator("[data-oadd]").click(); page.wait_for_timeout(200)
        it = page.locator("#vdRight .vditem").last; it.locator("[data-o='2']").fill("vaca"); it.locator("[data-a='1']").check(); page.wait_for_timeout(200)
        page.locator("#vdRight [data-add=write]").click(); page.wait_for_timeout(300)
        it = page.locator("#vdRight .vditem").last; it.locator("[data-f=t]").fill("Escribe: el ___"); it.locator("[data-f=a]").fill("perro | can")
        page.fill("#vdNote", "Fíjate en el animal"); page.wait_for_timeout(1200)
        s0 = vids(page)[vp]["stops"][0]
        ok(tag + " C10 parada 1: nota + elegir (3 opciones, correcta «perro») + escribir con alternativas", s0.get("note") == "Fíjate en el animal" and s0["qs"][0]["o"] == ["gato", "perro", "vaca"] and s0["qs"][0]["a"] == 1 and s0["qs"][1]["a"] == "perro | can", s0)
        # parada 2: V/F con tiempo propio; Después: ordenar y texto libre
        page.locator("#vdMarks [data-msel='1']").click(); page.wait_for_timeout(300)
        page.locator("#vdRight [data-add=tf]").click(); page.wait_for_timeout(300)
        it = page.locator("#vdRight .vditem").last; it.locator("[data-f=t]").fill("El perro es grande"); it.locator("[data-tf='0']").click(); page.wait_for_timeout(300)
        it = page.locator("#vdRight .vditem").last; it.locator("[data-f=tm]").fill("8"); it.locator("[data-f=tm]").dispatch_event("change")
        page.locator("#vdRight [data-rt=post]").click(); page.wait_for_timeout(300)
        page.locator("#vdRight [data-add=order]").click(); page.wait_for_timeout(300)
        page.locator("#vdRight .vditem").last.locator("[data-f=a]").fill("el perro come mucho")
        page.locator("#vdRight [data-add=free]").click(); page.wait_for_timeout(300)
        page.locator("#vdRight .vditem").last.locator("[data-f=tpl]").fill("Mi perro es {grande|pequeño} y come [...].")
        page.wait_for_timeout(1200)
        v = vids(page)[vp]
        ok(tag + " C11 V/F (falso, 8 s) en la parada 2; ordenar + producción libre al muro en «Después»", v["stops"][1]["qs"][0]["a"] is False and v["stops"][1]["qs"][0].get("tm") == 8 and [q["k"] for q in v["post"]] == ["order", "free"] and v["post"][1].get("wall"), v["stops"][1]["qs"])
        # ajustes del vídeo
        page.locator("#vdRight [data-rt=cfg]").click(); page.wait_for_timeout(300)
        page.fill("[data-cne=qtime]", "12"); page.dispatch_event("[data-cne=qtime]", "change")
        page.fill("[data-cne=speed]", "81"); page.dispatch_event("[data-cne=speed]", "change")
        page.click("[data-ce=troll]"); page.wait_for_timeout(1200)
        c = vids(page)[vp]["cfg"]
        ok(tag + " C12 ajustes: 12 s, velocidad 81 %, troleos, sin límite de repeticiones y −10 % por defecto", c["qtime"] == 12 and c["speed"] == 81 and c["troll"] is True and c["reps"] == 0 and c["repPen"] == 10, c)
        # instrucciones ChatGPT y pegar JSON en el vídeo
        page.click("#vdMore"); page.locator("#menu button[data-i]", has_text="Añadir preguntas").click(); page.wait_for_selector("#vpT")
        page.fill("#vpT", json.dumps({"stops": [{"t": 25, "qs": [{"k": "pick", "t": "Pegada", "o": ["a", "b"], "a": 1}]}, {"t": 15, "qs": [{"k": "tf", "t": "Nueva", "a": True}]}]}))
        page.click("#vpOk"); page.wait_for_timeout(1200)
        v = vids(page)[vp]
        ok(tag + " C13 pegar JSON: se suma a la parada de 25 s y crea una nueva en 15 s", [s["t"] for s in v["stops"]] == [10, 15, 25] and len(v["stops"][2]["qs"]) == 2, [(s["t"], len(s["qs"])) for s in v["stops"]])
        page.click("#vdMore"); page.locator("#menu button[data-i]", has_text="ChatGPT").click(); page.wait_for_timeout(300)
        gp = page.locator("#mbox textarea").input_value()
        ok(tag + " C14 instrucciones para ChatGPT con el formato JSON", "\"stops\"" in gp and "pick" in gp, gp[:100])
        page.locator("#mbox [data-close]").last.click(); page.wait_for_timeout(200)
        # ---------- D. prueba (solo el profesor) ----------
        page.click("#vdTest"); page.wait_for_selector("#sVid.on #vhStart", timeout=8000); page.wait_for_timeout(600)
        page.click("#vhStart"); page.wait_for_timeout(500)
        ok(tag + " D1 prueba: empieza el vídeo", hph(page)["p"] == "video", hph(page))
        page.evaluate("VID._H.pl.seek(9)"); page.wait_for_timeout(2600)
        ok(tag + " D2 se para sola en la parada 1 y enseña la nota", hph(page)["p"] == "note" and "Fíjate" in page.inner_text("#vhSide"), hph(page))
        page.click("#vhNext"); page.wait_for_timeout(400)
        ok(tag + " D3 pregunta con reloj de 12 s y opciones para contestar", hph(page)["p"] == "q" and page.locator("#vhQ .vopt").count() == 3 and "12" in page.inner_text("#vhTimer"))
        # 🔁 en la pregunta: el reloj se congela y la pregunta sigue abierta
        page.wait_for_timeout(1200); page.click("#vhRep"); page.wait_for_timeout(1500)
        ph = hph(page); left1 = page.evaluate("(()=>{const p=VID._H.ph;return p.closeAt+(p.pz||0)-(p.pausedAt||Date.now())})()")
        page.wait_for_timeout(1500)
        left2 = page.evaluate("(()=>{const p=VID._H.ph;return p.closeAt+(p.pz||0)-(p.pausedAt||Date.now())})()")
        tpl = page.evaluate("VID._H.pl.time()")
        ok(tag + " D4 🔁 durante la pregunta: reloj congelado (🧊), pregunta abierta y el vídeo repite el tramo 2–10", ph["p"] == "q" and ph.get("pausedAt") and abs(left1 - left2) < 50 and 2 <= tpl <= 10 and "🧊" in page.inner_text("#vhTimer") and page.locator("#vhQ .vopt").count() == 3, (ph, left1, left2, tpl))
        page.locator("#vhQ .vopt", has_text="perro").click(); page.wait_for_timeout(500)
        ok(tag + " D5 contestar durante la repetición: corrige ✔ y enseña la solución", hph(page)["p"] == "rev" and "✔" in page.inner_text("#vhSide") and "perro" in page.inner_text(".vhsol"))
        page.wait_for_timeout(7500)
        ok(tag + " D6 la repetición termina en la parada (10 s) sin volver a saltar", abs(page.evaluate("VID._H.pl.time()") - 10) < 0.6 and hph(page)["p"] == "rev", page.evaluate("VID._H.pl.time()"))
        page.click("#vhNext"); page.wait_for_timeout(400)
        page.fill("#vqIn", "Can"); page.click("#vqGo"); page.wait_for_timeout(400)
        ok(tag + " D7 escribir: «Can» vale (alternativa, sin mayúsculas)", "✔" in page.inner_text("#vhQ .vverd"), page.inner_text("#vhSide")[:200])
        page.click("#vhEnd"); page.wait_for_timeout(500)
        ok(tag + " D8 terminar la prueba vuelve al panel sin guardar historial", page.locator("#sDash.on").count() == 1 and not (me(page).get("games") or {}))
        # ---------- E. directo con un alumno ----------
        ok(tag + " D9 tras la prueba sigue abierto el editor", vis(page, "#vdRight"))
        page.click("#vdBack"); page.wait_for_timeout(500)
        page.locator(f"[data-vlive='{vp}']").click(); page.wait_for_selector("#vhGo", timeout=5000)
        ok(tag + " E1 pantalla previa: ajustes del vídeo + barra de recetas ⭐", vis(page, ".pfbar") and page.input_value("[data-cnl=qtime]") == "12")
        page.select_option(".pfbar [data-pfrec]", "b:comp"); page.wait_for_timeout(300)
        ok(tag + " E2 receta «Competición»: 20 s, bonus, troleos, −10 %", page.input_value("[data-cnl=qtime]") == "20")
        page.fill("[data-cnl=qtime]", "15"); page.dispatch_event("[data-cnl=qtime]", "change")
        page.click(".pfbar [data-pfdef]"); page.wait_for_timeout(600)
        ok(tag + " E3 ⭐ guarda mis ajustes de vídeo (15 s)", (me(page).get("prefs") or {}).get("def", {}).get("video", {}).get("qtime") == 15, me(page).get("prefs"))
        page.click("#vhGo"); page.wait_for_selector("#vhStart", timeout=8000); page.wait_for_timeout(500)
        pin = page.inner_text("#vhSide .rlob .pin").replace(" ", "")          # 14D·b2: sala con el QR integrado (roomLobby)
        ok(tag + " E4b sala del vídeo con el QR integrado junto al PIN (sin botón «QR»)", page.locator("#vhSide .rqrimg svg").count() == 1 and not page.locator("#vhQR").count())
        ok(tag + " E4 sala abierta y partida de vídeo en espera", room(page, pin) and room(page, pin)["game"]["gm"] == "video" and room(page, pin)["game"]["ph"]["p"] == "wait", pin)
        s2 = join(ctxb, pin, "Ana", tag)
        s2.wait_for_timeout(1200)
        ok(tag + " E5 el alumno entra y ve «Esperando…»", s2.locator("#sVidS.on").count() == 1 and "Esperando" in s2.inner_text("#vsBody"), s2.inner_text("body")[:200])
        page.wait_for_timeout(600)
        ok(tag + " E6 el profesor ve a Ana en la sala", "Ana" in page.inner_text("#vhSide"))
        page.click("#vhStart"); page.wait_for_timeout(900)
        ok(tag + " E7 vídeo en marcha: el alumno «¡Mira la pantalla!»", "Mira la pantalla" in s2.inner_text("#vsBody"))
        page.evaluate("VID._H.pl.seek(9)"); page.wait_for_timeout(2600)
        ok(tag + " E8 parada 1: el alumno ve la nota", hph(page)["p"] == "note" and "Fíjate" in s2.inner_text("#vsBody"))
        page.click("#vhNext"); page.wait_for_timeout(1200)
        ok(tag + " E9 la pregunta llega al móvil con reloj", s2.locator("#vsQ .vopt").count() == 3 and s2.locator("#vsTimer .vtbar").count() == 1, s2.inner_text("#vsBody")[:200])
        page.click("#vhRep"); page.wait_for_timeout(1200)
        ok(tag + " E10 🔁 del profe: el móvil enseña el reloj congelado y la pregunta sigue abierta", "🧊" in s2.inner_text("#vsTimer") and s2.locator("#vsQ .vopt:not([disabled])").count() == 3, s2.inner_text("#vsBody")[:200])
        s2.locator("#vsQ .vopt", has_text="perro").click(); s2.wait_for_timeout(1500)
        r = room(page, pin); qid = r["game"]["vid"]["stops"][0]["qs"][0]["id"]
        a = ((r.get("ans") or {}).get(next(iter(r.get("ans") or {"x": 0})), {}) or {}).get(qid, {})
        ok(tag + " E11 respuesta guardada (✔) con puntos y el profesor corrige al contestar todos", a.get("ok") is True and a.get("p", 0) > 500 and hph(page)["p"] == "rev", (a, hph(page)))
        ok(tag + " E12 el alumno ve ✔ y sus puntos", "✔" in s2.inner_text("#vsBody") and "+" in s2.inner_text("#vsBody"))
        ok(tag + " E13 el profesor ve 100 % y la barra por opción", "100%" in page.inner_text("#vhSide") and page.locator(".vhsr.good").count() == 1)
        page.evaluate("VID._H.run.cancelRep()"); page.wait_for_timeout(300)
        page.click("#vhNext"); page.wait_for_timeout(1200)
        s2.fill("#vqIn", "gato"); s2.click("#vqGo"); s2.wait_for_timeout(1500)
        ok(tag + " E14 escribir mal: ✘ y la solución en el móvil", "✘" in s2.inner_text("#vsBody") and "perro" in s2.inner_text("#vsBody"), s2.inner_text("#vsBody")[:200])
        # troleo
        page.click("#vhTroll"); page.wait_for_timeout(200); page.locator("#menu button[data-i]", has_text="Espejo").first.click(); page.wait_for_timeout(1500)
        ok(tag + " E15 troleo del profe: el móvil recibe «Espejo»", s2.evaluate("document.body.classList.contains('fx-espejo')"))
        # clasificación intermedia
        page.click("#vhRank"); page.wait_for_timeout(800)
        ok(tag + " E16 🏆 clasificación en la pizarra y en el móvil «Mira la pantalla»", "Ana" in page.inner_text("#vhSide") and "Mira la pantalla" in s2.inner_text("#vsBody"))
        page.click("#vhBackPh"); page.wait_for_timeout(400)
        page.click("#vhNext"); page.wait_for_timeout(500)        # rev → siguiente: vuelve al vídeo
        ok(tag + " E17 tras la parada el vídeo sigue", hph(page)["p"] == "video", hph(page))
        page.evaluate("VID._H.pl.seek(14)"); page.wait_for_timeout(2500)
        ok(tag + " E18 parada pegada (15 s) con V/F", hph(page)["p"] == "q", hph(page))
        s2.wait_for_timeout(500); s2.locator("#vsQ .vopt").first.click(); s2.wait_for_timeout(1200)
        page.click("#vhNext"); page.wait_for_timeout(400)
        # saltar al final: «Después» al ritmo del profe
        page.click("#vhSkipEnd"); page.wait_for_timeout(1200)
        ok(tag + " E19 «Después»: ordenar llega al móvil", hph(page)["p"] == "q" and s2.locator("#vsQ .vchip").count() == 4, s2.inner_text("#vsBody")[:200])
        for w in ["el", "perro", "come", "mucho"]: s2.locator("#vsQ .vordbank .vchip:not([disabled])", has_text=w).first.click(); s2.wait_for_timeout(120)
        s2.click("#vqGo"); s2.wait_for_timeout(1500)
        ok(tag + " E20 ordenar bien ✔", "✔" in s2.inner_text("#vsBody"))
        page.click("#vhNext"); page.wait_for_timeout(1200)
        s2.select_option("#vsQ select", "pequeño"); s2.fill("#vsQ input[data-p]", "mucho"); s2.click("#vqGo"); s2.wait_for_timeout(1500)
        r = room(page, pin)
        wall = ((r.get("live") or {}).get("wall") or {})
        txt = json.dumps(wall, ensure_ascii=False)
        ok(tag + " E21 producción libre al muro: «Mi perro es pequeño y come mucho.»", "Mi perro es pequeño y come mucho." in txt, txt[:200])
        page.click("#vhNext"); page.wait_for_timeout(800)
        ok(tag + " E22 el muro en la pizarra", hph(page)["p"] == "wall" and "pequeño" in page.inner_text("#vhSide"), hph(page))
        page.click("#vhNext"); page.wait_for_timeout(800)
        ok(tag + " E23 podio final", "Ana" in page.inner_text(".vpod"))
        page.click("#vhFin"); page.wait_for_timeout(1200)
        g = list((me(page).get("games") or {}).values())
        ok(tag + " E24 historial: vídeo con Ana, sus puntos y repeticiones", g and g[0]["mod"] == "video" and g[0]["rank"][0]["n"] == "Ana" and g[0].get("reps", 0) >= 1 and g[0]["rank"][0]["c"] >= 2, g[:1])
        s2.wait_for_timeout(800)
        ok(tag + " E25 el alumno ve su posición final", "1.º" in s2.inner_text("#vsBody"), s2.inner_text("#vsBody")[:200])
        s2.close()
        # ---------- F. predeterminados ----------
        nav(page, "settings", "Ajustes"); page.locator("#pSet [data-vsub=prefs]").click(); page.wait_for_timeout(400)
        ptxt = page.inner_text("#s_prefs")
        ok(tag + " F1 Ajustes › Mis predeterminados: vídeo con mis ajustes (15 s) y recetas de serie", "Mis predeterminados" in ptxt and "15" in ptxt and "Competición" in ptxt and "Repaso tranquilo" in ptxt, ptxt[:300])
        # 14D (§2.35): las partidas ya no usan «⭐ Mis predeterminados»: recuerdan los últimos ajustes de cada juego (y las 🍳 recetas siguen)
        ok(tag + " F2 Preferencias › partidas: explica que cada juego recuerda sus últimos ajustes (sin ⭐ para partidas)", "recuerdan" in ptxt.lower() and not page.locator("#s_prefs [data-pfuse^='game|']").count(), ptxt[:300])
        nav(page, "banks", "Actividades"); page.locator("[data-play=b1], .s14card[data-sid=b1] [data-splay]").first.click(); page.wait_for_timeout(900)
        if page.locator("[data-game=classic]").count(): page.locator("[data-game=classic]").first.click(); page.wait_for_timeout(700)
        ok(tag + " F3 Ajustes de la partida: ↺ Volver a los predeterminados y 🍳 recetas (de serie y propias)", vis(page, "#suReset") and page.locator("#suRec option").count() >= 3, page.inner_text("#hBody")[-200:])
        page.select_option("#suRec", "b:calm"); page.wait_for_timeout(400)
        ok(tag + " F4 receta «Repaso tranquilo» aplicada a la partida (sin límite de tiempo)", page.locator("[data-tmo=none].on").count() == 1)
        page.click("#hBack") if page.locator("#hBack:visible").count() else None; page.wait_for_timeout(500)
        # ⚡ Jugar ya
        if not page.locator("#sDash.on").count() and page.locator("#hBack:visible").count(): page.click("#hBack"); page.wait_for_timeout(400)
        nav(page, "banks", "Actividades")
        qp = page.locator("[data-qplay=b1]").count()
        if not qp and page.locator(".s14card[data-sid=b1] [data-smore]").count():                       # 14B: ⚡ Jugar ya está en el ⋯ de la tarjeta nueva
            page.locator(".s14card[data-sid=b1] [data-smore]").first.click(); page.wait_for_timeout(250); qp = page.locator("#menu button", has_text="Jugar ya").count()
        if qp:
            (page.locator("[data-qplay=b1]") if page.locator("[data-qplay=b1]").count() else page.locator("#menu button", has_text="Jugar ya")).first.click(); page.wait_for_timeout(1500)
            r = room(page, (me(page).get("live") or {}).get("pin", ""))
            ok(tag + " F5 ⚡ Jugar ya: partida creada sin configurar, con mis ajustes", r and r.get("game") and r["game"].get("gm") != "video" and r["game"].get("tmode", "none") in ("none", None) or (r and r.get("game") and not r["game"].get("speed")), (r or {}).get("game", {}).get("mod"))
        else: ok(tag + " F5 ⚡ Jugar ya en la tarjeta", False)
        if page.locator("#hBack:visible").count(): page.click("#hBack"); page.wait_for_timeout(400)
        # deberes: barra ⭐
        page.evaluate("HW.create({})"); page.wait_for_timeout(800)
        ok(tag + " F6 deberes: barra ⭐ de recetas", vis(page, "#pHw .pfbar"))
        page.select_option("#pHw [data-pfrec]", "b:exam"); page.wait_for_timeout(400)
        ok(tag + " F7 receta «Examen» en deberes: objetivo 80 %", page.locator("#hfGp").count() == 1 and page.input_value("#hfGp") == "80")
        # ---------- G. lista: carpetas, exportar, ▶ Jugar ya del vídeo ----------
        nav(page, "vid", "Vídeos")
        page.click("#vdNewF"); page.wait_for_selector("#vfN"); page.fill("#vfN", "Unidad 3"); page.click("#vfOk"); page.wait_for_timeout(500)
        ok(tag + " G0 la carpeta nueva se abre (vacía)", "Ningún vídeo" in page.inner_text("#pVid"))
        page.click("[data-vf=all]"); page.wait_for_timeout(300)
        page.locator(f"[data-vmenu='{vp}']").click(); page.locator("#menu button[data-i]", has_text="Mover").click(); page.wait_for_selector("#vnF")
        fid = next(k for k, f in me(page)["videos"]["f"].items() if f["name"] == "Unidad 3")
        page.select_option("#vnF", fid); page.click("#vmOk"); page.wait_for_timeout(500)
        ok(tag + " G1 carpeta «Unidad 3» con el vídeo", vids(page)[vp].get("folder") == fid and "Unidad 3" in page.inner_text(".vdfol"))
        page.locator(f"[data-vmenu='{vp}']").click()
        with page.expect_download() as dl: page.locator("#menu button[data-i]", has_text="Exportar").click()
        d = json.load(open(dl.value.path()))
        ok(tag + " G2 exportar JSON con paradas y preguntas", d.get("vdm") == "video" and len(d.get("stops", [])) == 3, list(d)[:8])
        page.locator(f"[data-vplay='{vp}']").click(); page.wait_for_timeout(800)
        ok(tag + " G3a había otra partida en la sala: pregunta antes de sustituirla", "otra partida" in page.inner_text("#mbox"))
        page.click("#mOk"); page.wait_for_timeout(1200)
        r = room(page, (me(page).get("live") or {}).get("pin", ""))
        ok(tag + " G3 ▶ Jugar ya del vídeo: directo sin pantalla previa y con mis ajustes (15 s)", r and r["game"].get("gm") == "video" and r["game"]["cfg"]["qtime"] == 15 and vis(page, "#vhStart"), (r or {}).get("game", {}).get("cfg"))
        page.click("#vhEnd"); page.wait_for_timeout(300); page.click("#mOk"); page.wait_for_timeout(800)
        # idioma estonio
        page.select_option("#lang", "et"); page.wait_for_timeout(500); nav(page, "vid", "Videod")
        ok(tag + " G4 en estonio: «Videod»", "Videod" in page.inner_text("#pVid"))
        page.select_option("#lang", "es"); page.wait_for_timeout(300)
        page.screenshot(path=f"/tmp/vd11d_{tag}.png", full_page=False)
        b.close()

if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    if which in ("d", "all"): run(False)
    if which in ("m", "all"): run(True)
    print("\n".join(errs[:30]))
    n_ok = sum(1 for _, c in res if c); print(f"\n{n_ok}/{len(res)} OK · {len(errs)} errores de página")
