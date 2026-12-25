"""Fase 11E + 11D-2 + 11F · Ejercicios con plantillas (34), Comunidad, matemáticas, enlaces con resultados, HTML, tareas de vídeo e Historia. Modo demo.
   Necesita /tmp/test40.webm (ver test-11d-demo.py). python3 test-11e-demo.py [d|m|all]"""
import sys, json, os, re
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
URL = "http://localhost:8765/index.html"
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
ME = "(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;return (db.teachers||{})[u]||{}})()"
DB = "(()=>JSON.parse(localStorage.getItem('vdmDemoDB')||'{}'))()"
def me(p): return p.evaluate(ME)
def db(p): return p.evaluate(DB)
WORDS = [["perro", "koer", ["gato", "vaca"], 0], ["gato", "kass", [], 0], ["casa", "maja", [], 1], ["mesa", "laud", [], 1], ["sol", "päike", [], 0], ["luna", "kuu", [], 1], ["agua", "vesi", [], 0], ["pan", "leib", [], 1]]
SAMPLE = {"name": "Prueba", "style": "pizarra", "lang": "es", "items": [{"a": a, "b": b, "w": w, "g": g, "img": "im0"} for a, b, w, g in WORDS],
          "groups": ["Animales", "Cosas"], "text": "Mi [perro] come [pan] en la [casa].", "extra": ["luna"], "diag": {"img": "im0", "pins": [{"x": 20, "y": 30, "t": "cabeza"}, {"x": 70, "y": 60, "t": "pie"}]}, "opts": {}, "imgs": {"im0": PNG}}
def seed(p):
    p.evaluate("""([png])=>{ const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');
      const me=(db.teachers=db.teachers||{})[u]=db.teachers[u]||{}; me.images={im0:{name:'perro',key:'perro',w:1,h:1,size:10,createdAt:1}}; me.imgdata={im0:png};
      me.banks={b1:{name:'Vocabulario 7',cat:'',n:3,nw:2,nq:1,createdAt:1,updatedAt:1,folder:''}};
      me.cards={b1:{w0:{type:'word',es:'perro',art:'el',et:'koer',pos:0},w1:{type:'word',es:'gato',art:'el',et:'kass',pos:1},q0:{type:'q',q:'¿Capital?',a:'Madrid',w1:'Roma',w2:'París',pos:2}}};
      me.groups={g1:{name:'7A',createdAt:1}};
      me.videos={v:{v1:{name:'YT prueba',folder:'',src:{type:'yt',id:'dQw4w9WgXcQ',url:'https://youtu.be/dQw4w9WgXcQ'},trim:{a:0,b:0},cuts:[],stops:[{id:'s1',t:5,note:'',qs:[{id:'q1',k:'pick',t:'¿Uno?',o:['a','b'],a:0}]}],pre:[],post:[],cfg:{speed:100,qtime:0,reps:2,repPen:10},createdAt:1,updatedAt:1},
                       v2:{name:'Local',folder:'',src:{type:'file',file:{name:'x.mp4'}},trim:{a:0,b:0},cuts:[],stops:[],pre:[],post:[],cfg:{},createdAt:1,updatedAt:1}}};
      localStorage.setItem('vdmDemoDB',JSON.stringify(db)); }""", [PNG])
OLD_FMT = "async()=>{const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;for(let i=0;i<50;i++){const m=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');if(((m.teachers||{})[u]||{}).mig14)break;await new Promise(r=>setTimeout(r,120));}const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const me=db.teachers[u];me.mig14={ok:false,off:true,undoAt:1};localStorage.setItem('vdmDemoDB',JSON.stringify(db));}"      # las pruebas de la Fase 11 comprueban el formato v0.33 (menú Biblioteca · Actividades · Ejercicios)
def login(p):
    p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on")
    seed(p); p.evaluate(OLD_FMT); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(700)   # 14D·b2 (AUD-020): formato v0.33
def vis(p, sel):
    try: return p.locator(sel).first.is_visible()
    except Exception: return False
def nav(p, k, label):
    if k in ("vlib", "cl", "banks", "vid") and not p.locator(f"[data-nav={k}]:visible").count() and p.locator("[data-nav=mat]:visible").count(): p.locator("[data-nav=mat]:visible").first.click(); p.wait_for_timeout(300)      # v0.44-b1 (R4): en el móvil están dentro de «Material»
    if p.locator(f"[data-nav={k}]:visible").count(): p.locator(f"[data-nav={k}]:visible").first.click()
    else: p.locator("[data-nav=more]:visible").first.click(); p.wait_for_timeout(250); p.locator("#menu button[data-i]", has_text=label).first.click()
    p.wait_for_timeout(450)
def play(p, tpl, extra=None):
    ex = dict(SAMPLE, tpl=tpl); ex.update(extra or {})
    p.evaluate("ex=>EX.tryPlay(ex)", ex); p.wait_for_timeout(450)
def area(p): return p.inner_text("#exRoot .exarea")
def endp(p): p.evaluate("EX._S.play && EX._S.play.end && EX._S.play.end()"); p.wait_for_timeout(250)
def close(p): p.evaluate("document.getElementById('sEx').classList.remove('on')"); p.wait_for_timeout(100)

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        ctx = b.new_context(viewport={"width": 390, "height": 800} if mobile else {"width": 1366, "height": 860}, has_touch=mobile, is_mobile=mobile, accept_downloads=True)
        p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "youtube" not in m.text.lower() else None)
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort()); p.route("**/www.youtube.com/**", lambda r: r.abort())
        login(p)
        # ---------- A. las 34 plantillas arrancan y terminan ----------
        order = p.evaluate("VDExCore.ORDER")
        ok(tag + " A0 34 plantillas en el catálogo", len(order) == 34, len(order))
        bad = []
        for k in order:
            n0 = len(errs); play(p, k)
            txt = area(p); good = len(txt.strip()) > 0 and "No hay contenido" not in txt
            endp(p); fin = "Terminado" in area(p)
            if not (good and fin and len(errs) == n0): bad.append((k, txt[:60], fin))
            close(p)
        ok(tag + " A1 todas arrancan con contenido de ejemplo, terminan y enseñan el resumen", not bad, bad)
        # ---------- B. jugar de verdad algunas ----------
        play(p, "cuestionario")
        q = p.inner_text("#exRoot .exqt"); right = next(x[1] for x in WORDS if x[0] == q)
        p.locator("#exRoot .exopt", has_text=right).first.click(); p.wait_for_timeout(300)
        ok(tag + " B1 cuestionario: acierto suma 1000 y marca en verde", "1000" in p.inner_text("#exRoot [data-hs]") and p.locator("#exRoot .exopt.good").count() == 1)
        close(p)
        play(p, "anagrama", {"items": [{"a": "sol", "b": "päike"}]})
        for l in "SOL": p.locator("#exRoot .extile:not([disabled])", has_text=l).first.click(); p.wait_for_timeout(80)
        p.wait_for_timeout(900)
        ok(tag + " B2 anagrama: formar «SOL» → correcto y fin", "Terminado" in area(p) and "✔ 1" in p.inner_text("#exRoot [data-hk]"), area(p)[:80])
        close(p)
        play(p, "ahorcado", {"items": [{"a": "pan", "b": "leib"}]})
        for l in "PAN": p.locator(f"#exRoot [data-l='{l}']").click(); p.wait_for_timeout(60)
        p.wait_for_timeout(900)
        ok(tag + " B3 ahorcado: P-A-N → acertado", "✔ 1" in p.inner_text("#exRoot [data-hk]"))
        close(p)
        play(p, "escribe", {"items": [{"a": "perro | can", "b": "koer"}]})
        p.fill("#exRoot .exin", "Can"); p.click("#exRoot [data-go]"); p.wait_for_timeout(300)
        ok(tag + " B4 escribe: alternativa «Can» vale", "✔ 1" in p.inner_text("#exRoot [data-hk]"))
        close(p)
        play(p, "grupos", {"items": [{"a": "perro", "g": 0}, {"a": "mesa", "g": 1}]})
        p.locator("#exRoot [data-k]", has_text="perro").click(); p.locator("#exRoot [data-g='0']").click()
        p.locator("#exRoot [data-k]", has_text="mesa").click(); p.locator("#exRoot [data-g='1']").click(); p.click("#exRoot [data-chk]"); p.wait_for_timeout(300)
        ok(tag + " B5 ordenar por grupo: 2/2", "✔ 2" in p.inner_text("#exRoot [data-hk]"))
        close(p)
        play(p, "completar")
        for w in ["perro", "pan", "casa"]:
            p.locator("#exRoot .extile", has_text=w).first.click(); p.locator("#exRoot .exgap", has_text="____").first.click(); p.wait_for_timeout(60)
        p.click("#exRoot [data-chk]"); p.wait_for_timeout(300)
        ok(tag + " B6 completar la frase: 3 huecos bien (con distractor «luna»)", "✔ 3" in p.inner_text("#exRoot [data-hk]"))
        close(p)
        play(p, "une", {"items": [{"a": "perro", "b": "koer"}, {"a": "gato", "b": "kass"}, {"a": "casa", "b": "maja"}]})
        for k in range(3):
            p.locator(f"#exRoot [data-b='{k}']").click(); p.locator(f"#exRoot [data-s='{k}']").click(); p.wait_for_timeout(60)
        p.click("#exRoot [data-chk]"); p.wait_for_timeout(300)
        ok(tag + " B7 une las parejas: 3/3", "✔ 3" in p.inner_text("#exRoot [data-hk]"))
        close(p)
        play(p, "vf", {"items": [{"a": "El sol es frío", "g": 1}]})
        p.locator("#exRoot [data-g='1']").click(); p.wait_for_timeout(700)
        ok(tag + " B8 verdadero o falso: «Falso» correcto", "✔ 1" in p.inner_text("#exRoot [data-hk]"))
        close(p)
        play(p, "sopa", {"items": [{"a": "sol"}, {"a": "pan"}, {"a": "mesa"}]})
        P = p.evaluate("""(()=>{ const n=[...document.querySelectorAll('#exRoot .exwsc')].length; return n })()""")
        ok(tag + " B9 sopa de letras: cuadrícula y lista de palabras", P >= 64 and p.locator("#exRoot .exwl span").count() == 3)
        close(p)
        play(p, "concurso")
        ok(tag + " B10 concurso: barra de tiempo y 3 comodines", p.locator("#exRoot .exqbar").count() == 1 and p.locator("#exRoot [data-ll]").count() == 3)
        p.locator("#exRoot [data-ll=fifty]").click(); p.wait_for_timeout(100)
        ok(tag + " B11 50:50 esconde 2 respuestas", p.evaluate("[...document.querySelectorAll('#exRoot [data-o]')].filter(b=>b.style.visibility==='hidden').length") == 2)
        close(p)
        # ---------- C. crear, editar, convertir (UI) ----------
        nav(p, "pz", "Ejercicios")
        ok(tag + " C1 en 🧩 Ejercicios aparece el bloque nuevo y el antiguo", vis(p, "#exBox") and "Ejercicios con plantillas" in p.inner_text("#exBox") and vis(p, "#lNewPz"))
        p.click("#exNew"); p.wait_for_selector("[data-tpl=cuestionario]")
        ok(tag + " C2 catálogo con 34 plantillas por categorías", p.locator("#mbox [data-tpl]").count() == 34)
        p.locator("#mbox [data-tpl=une]").click(); p.wait_for_selector("#xeName")
        p.fill("#xeName", "Animales")
        rows = [("perro", "koer"), ("gato", "kass"), ("vaca", "lehm")]
        for k, (a, bb) in enumerate(rows):
            p.locator(f".exsheet [data-r='{k}'] [data-f=a]").fill(a); p.locator(f".exsheet [data-r='{k}'] [data-f=b]").fill(bb)
        p.locator(".exsheet [data-r='0'] [data-f=a]").dispatch_event("change"); p.wait_for_timeout(200)
        ok(tag + " C3 editor: «Listo para jugar» con 3 parejas", "Listo" in p.inner_text("#xeMsg"))
        p.click("#xeOk"); p.wait_for_timeout(700)
        ex = me(p).get("ex") or {}; eid = next((k for k, v in ex.items() if v["name"] == "Animales"), None)
        ok(tag + " C4 guardado con plantilla «une» y 3 elementos", eid and ex[eid]["tpl"] == "une" and len(ex[eid]["items"]) == 3)
        p.locator(f"[data-xmenu='{eid}']").click(); p.locator("#menu button[data-i]", has_text="Convertir").click(); p.wait_for_selector("#mbox [data-tpl]")
        conv = p.locator("#mbox [data-tpl]").count()
        p.locator("#mbox [data-tpl=parejas]").click(); p.wait_for_timeout(700)
        ex = me(p).get("ex") or {}
        ok(tag + " C5 «Convertir en…»: ofrece las compatibles y crea la copia en «Parejas»", conv >= 10 and any(v["tpl"] == "parejas" and len(v["items"]) == 3 for v in ex.values()), conv)
        # importar de la Biblioteca/actividad y pegar
        p.click("#exNew"); p.wait_for_selector("[data-tpl=cuestionario]"); p.locator("#mbox [data-tpl=cuestionario]").click(); p.wait_for_selector("#xeName")
        p.click("#xeAct"); p.wait_for_selector("#faOk"); p.click("#faOk"); p.wait_for_timeout(800)
        vals = p.evaluate("[...document.querySelectorAll('.exsheet [data-f=a]')].map(i=>i.value)")
        ok(tag + " C6 importar de una actividad: palabras y pregunta (con incorrectas)", "el perro" in vals and "¿Capital?" in vals and p.evaluate("[...document.querySelectorAll('.exsheet [data-f=w]')].some(i=>i.value.includes('Roma'))"), vals)
        p.click("#xePaste"); p.wait_for_selector("#pmT"); p.fill("#pmT", "sol;päike;kuu|vesi\nluna;kuu"); p.click("#pmOk"); p.wait_for_timeout(500)
        vals = p.evaluate("[...document.querySelectorAll('.exsheet [data-f=a]')].map(i=>i.value)")
        ok(tag + " C7 pegar lista: añade «sol» y «luna»", "sol" in vals and "luna" in vals)
        p.fill("#xeName", "Mezcla"); p.click("#xeOk"); p.wait_for_timeout(700)
        mid = next(k for k, v in (me(p).get("ex") or {}).items() if v["name"] == "Mezcla")
        # ---------- D. enlace con nombre y resultados ----------
        p.locator(f"[data-xlink='{mid}']").click(); p.wait_for_selector("#pdOk"); p.click("#pdOk"); p.wait_for_timeout(800)
        code = re.search(r"\b([A-HJ-NP-Z2-9]{6})\b", p.inner_text("#mbox")).group(1)
        pub = db(p)["pub"]["fc"][code]
        ok(tag + " D1 publicado en pub/fc (kind ex2, con nombre) y apuntado en tareas", pub["kind"] == "ex2" and pub["named"] is True and code in (me(p).get("tasks") or {}))
        p.locator("#mbox [data-close]").last.click()
        s2 = ctx.new_page(); s2.on("pageerror", lambda e: errs.append(tag + " stu " + str(e)))
        s2.goto(URL + "?fc=" + code); s2.wait_for_selector("#pnN", timeout=8000)
        ok(tag + " D2 el alumno abre el enlace y le pide el nombre", vis(s2, "#pnN"))
        s2.fill("#pnN", "7A Ana"); s2.click("#pnGo"); s2.wait_for_timeout(600)
        for _ in range(8):
            if s2.locator("#exPub .exend").count(): break
            q = s2.locator("#exPub .exopt:not([disabled])").first
            if q.count(): q.click(); s2.wait_for_timeout(1900)
        s2.wait_for_timeout(800)
        r = (db(p).get("pub", {}).get("res", {}) or {}).get(code, {})
        ok(tag + " D3 al terminar se guarda su resultado (nombre, puntos, aciertos)", r and list(r.values())[0]["n"] == "7A Ana" and "s" in list(r.values())[0], r)
        s2.close()
        p.click("#exTasks"); p.wait_for_timeout(800)
        ok(tag + " D4 📊 Tareas: «7A Ana» en la tabla del ejercicio", "7A Ana" in p.inner_text("#mbox"))
        p.locator("#mbox [data-close]").last.click(); p.wait_for_timeout(200)
        # práctica libre: sin resultados
        p.locator(f"[data-xlink='{mid}']").click(); p.wait_for_selector("#pdOk"); p.locator("[name=pm][value=free]").check(); p.click("#pdOk"); p.wait_for_timeout(800)
        code2 = re.search(r"\b([A-HJ-NP-Z2-9]{6})\b", p.inner_text("#mbox")).group(1); p.locator("#mbox [data-close]").last.click()
        s3 = ctx.new_page(); s3.goto(URL + "?fc=" + code2); s3.wait_for_timeout(2500)
        ok(tag + " D5 práctica libre: entra directamente, sin pedir nombre", s3.locator("#exPub .explayer").count() == 1 and s3.locator("#pnN").count() == 0)
        s3.close()
        # ---------- E. HTML, Comunidad, matemáticas ----------
        p.locator(f"[data-xmenu='{mid}']").click()
        with p.expect_download() as dl: p.locator("#menu button[data-i]", has_text="HTML").click()
        html = open(dl.value.path(), encoding="utf8").read()
        ok(tag + " E1 HTML suelto: lleva el motor y el contenido", "VDExCore" in html and "Mezcla" in html and "<style>" in html)
        dl.value.save_as(f"/tmp/ex11_{tag}.html"); h = ctx.new_page(); errs_h = []; h.on("pageerror", lambda e: errs_h.append(str(e))); h.goto(f"file:///tmp/ex11_{tag}.html"); h.wait_for_timeout(800)
        ok(tag + " E2 el HTML funciona sin la app (abre el cuestionario)", h.locator(".exopt").count() >= 2 and not errs_h, errs_h)
        h.close()
        p.locator(f"[data-xmenu='{mid}']").click(); p.locator("#menu button[data-i]", has_text="Comunidad").click(); p.wait_for_selector("#cpOk")
        p.fill("#cpT", "animales"); p.click("#cpOk"); p.wait_for_timeout(700)
        com = db(p).get("com") or {}
        ok(tag + " E3 compartido en la Comunidad (com/…) con nivel y tema", len(com) == 1 and list(com.values())[0]["topic"] == "animales")
        p.click("#exCom"); p.wait_for_timeout(600)
        ok(tag + " E4 la Comunidad lista el ejercicio", "Mezcla" in p.inner_text("#cmL"))
        n0 = len(me(p).get("ex") or {}); p.locator("#cmL [data-cc]").first.click(); p.wait_for_timeout(600)
        ok(tag + " E5 «Copiar» lo añade a mis ejercicios", len(me(p).get("ex") or {}) == n0 + 1)
        p.locator("#mbox [data-close]").last.click(); p.wait_for_timeout(200)
        p.click("#exMath"); p.wait_for_selector("#mgOk"); p.select_option("#mgO", "×"); p.fill("#mgN", "12"); p.select_option("#mgT", "fruta"); p.click("#mgOk"); p.wait_for_timeout(700)
        mx = next((v for v in (me(p).get("ex") or {}).values() if v.get("math")), None)
        okm = mx and mx["tpl"] == "fruta" and len(mx["items"]) == 12 and all(eval(i["a"].replace("×", "*").replace("=", "")) == int(i["b"]) for i in mx["items"])
        ok(tag + " E6 generador de matemáticas: 12 multiplicaciones correctas en «Fruta voladora»", okm, mx and mx["items"][:2])
        # ---------- F. vídeo como tarea (11D-2) ----------
        nav(p, "vid", "Vídeos")
        p.locator("[data-vmenu='v2']").click(); p.locator("#menu button[data-i]", has_text="Tarea").click(); p.wait_for_timeout(400)
        ok(tag + " F1 vídeo de archivo local: avisa de que necesita YouTube/Vimeo", p.locator("#pdOk").count() == 0)
        p.locator("[data-vmenu='v1']").click(); p.locator("#menu button[data-i]", has_text="Tarea").click(); p.wait_for_selector("#pdOk"); p.click("#pdOk"); p.wait_for_timeout(800)
        vcode = re.search(r"\b([A-HJ-NP-Z2-9]{6})\b", p.inner_text("#mbox")).group(1); p.locator("#mbox [data-close]").last.click()
        ok(tag + " F2 tarea de vídeo publicada (kind vtask)", db(p)["pub"]["fc"][vcode]["kind"] == "vtask")
        # alumno con un reproductor simulado (YouTube no se carga aquí): se prueba con el archivo de 40 s
        s4 = ctx.new_page(); s4.on("pageerror", lambda e: errs.append(tag + " vstu " + str(e)))
        s4.goto(URL); s4.wait_for_timeout(1200)
        s4.evaluate("""async (vid)=>{ const r=await fetch(vid); const b=await r.blob(); await VDM_IDB_SET(b); }""".replace("VDM_IDB_SET(b)", "(window._blob=b)"), "/test40.webm") if False else None
        d = db(p)["pub"]["fc"][vcode]; d["vid"]["src"] = {"type": "file", "file": {"name": "t"}}
        s4.evaluate("""async ([d])=>{ document.querySelectorAll('.screen').forEach(s=>s.classList.remove('on')); document.getElementById('sFc').classList.add('on');
          const box=document.getElementById('fcBox'); window._tk = VID.runTask(box, d, {onEnd:r=>{window._tkr=r}}); }""", [d])
        s4.wait_for_timeout(800)
        ok(tag + " F3 reproductor del alumno con 🔁 y botón Empezar (o elegir archivo)", s4.locator("#tkRep").count() == 1 and s4.locator("#tkStart").count() + s4.locator(".vdnofile").count() >= 1)
        if s4.locator(".vdnofile input").count(): s4.set_input_files(".vdnofile input", "/tmp/test40.webm"); s4.wait_for_selector("#tkStart", timeout=8000)
        s4.click("#tkStart"); s4.wait_for_timeout(6500)
        ok(tag + " F4 el vídeo se para solo en la parada (5 s) y sale la pregunta", s4.locator("#tkBox .vopt").count() == 2, s4.inner_text("#tkQ")[:100])
        s4.click("#tkRep"); s4.wait_for_timeout(600)
        ok(tag + " F5 🔁 en la pregunta: repite el fragmento 0–5 y la pregunta sigue abierta; quedan 1", s4.evaluate("window._tk.pl.time()") < 5 and s4.locator("#tkBox .vopt:not([disabled])").count() == 2)
        s4.locator("#tkBox .vopt", has_text="a").first.click(); s4.wait_for_timeout(500)
        ok(tag + " F6 acierto con 1 repetición: 1000 − 10 % = 900", "+900" in s4.inner_text("#tkQ") and "−10%" in s4.inner_text("#tkQ"), s4.inner_text("#tkQ")[:120])
        s4.wait_for_timeout(5500)
        s4.evaluate("window._tk.run.cancelRep()"); s4.wait_for_timeout(300)
        s4.evaluate("(()=>{ const k=0; })()")
        s4.evaluate("window._tk.repeat(false)"); s4.wait_for_timeout(300); s4.evaluate("window._tk.run.cancelRep()"); s4.wait_for_timeout(300)
        s4.evaluate("window._tk.repeat(false)"); s4.wait_for_timeout(300)
        ok(tag + " F7 límite de 2 repeticiones por fragmento", s4.evaluate("window._tk.R.reps") <= 3)
        s4.evaluate("window._tk.run.cancelRep()"); s4.wait_for_timeout(800); s4.evaluate("window._tk.run.cancelRep()")   # 14D·b2: que no quede ninguna repetición pendiente
        s4.evaluate("window._tk.pl.seek(39); window._tk.pl.play()"); s4.wait_for_timeout(1500)
        try: s4.wait_for_function("!!window._tkr", timeout=12000)      # 14D·b2: espera al final del vídeo (antes 4,5 s fijos: fallaba a veces, también en la b1)
        except Exception: pass
        r = s4.evaluate("window._tkr")
        ok(tag + " F8 al acabar: resultado con puntos, aciertos y repeticiones", r and r["s"] == 900 and r["ok"] == 1 and r["reps"] >= 2 and r["d"][0]["r"] == 1, r or s4.evaluate("({t: window._tk.pl.time(), reps: window._tk.R.reps})"))
        s4.close()
        p.click("#vdNew") if False else None
        # ---------- G. Historia ----------
        nav(p, "story", "Historia")
        # (12A: el esqueleto de la 11F es ahora el editor de la Historia; aquí solo se comprueba que entra. El detalle, en test-12a-demo.py)
        ok(tag + " G1 🗺 Historia: lista de historias con «Nueva historia»", p.locator("#syNew").count() == 1)
        p.click("#syNew"); p.wait_for_timeout(300); p.click("#nsOk"); p.wait_for_timeout(700)
        ok(tag + " G2 nueva historia con los 6 mundos del currículo", p.locator(".sywrow").count() == 6)
        p.click("#syPv"); p.wait_for_timeout(400); p.locator(".stisle").first.click(); p.wait_for_timeout(300)
        ok(tag + " G3 vista previa: se abre el primer mundo, con sus pruebas finales y el jefe", all(x in p.inner_text("#pStory") for x in ("P1", "P4", "Don Trampas")))      # v0.44: desde la 18A no hay pestañas de submundos (con la v0.43 también fallaba)
        p.screenshot(path=f"/tmp/ex11_{tag}.png")
        b.close()

if __name__ == "__main__":
    w = sys.argv[1] if len(sys.argv) > 1 else "all"
    if w in ("d", "all"): run(False)
    if w in ("m", "all"): run(True)
    print("\n".join(errs[:30]))
    print(f"\n{sum(1 for _, c in res if c)}/{len(res)} OK · {len(errs)} errores de página")
