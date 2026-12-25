"""Fase 12A · Historia: editor del profesor (historias por curso, mundos, submundos en orden, nodos y 15 tipos de pregunta con nivel,
   ⚡ generar desde la Biblioteca, JSON + ChatGPT, vista previa del alumno). Modo demo. python3 test-12a-demo.py [d|m|all]"""
import sys, json, os
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
URL = "http://localhost:8765/index.html"
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
ME = "(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;return (db.teachers||{})[u]||{}})()"
def me(p): return p.evaluate(ME)
def story(p): return me(p).get("story", {})
def seed(p):
    p.evaluate("""([png])=>{ const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');
      const me=(db.teachers=db.teachers||{})[u]=db.teachers[u]||{};
      me.images={im0:{name:'perro',key:'perro',w:1,h:1,size:10,createdAt:1},im1:{name:'gato',key:'gato',w:1,h:1,size:10,createdAt:1},im2:{name:'árbol',key:'arbol',w:1,h:1,size:10,createdAt:1},im3:{name:'cuerpo',key:'cuerpo',w:1,h:1,size:10,createdAt:1}};
      me.imgdata={im0:png,im1:png,im2:png,im3:png};
      me.groups={g1:{name:'7A',createdAt:1},g2:{name:'7B',createdAt:1}};
      const cols=[{id:'img',type:'img',label:'Imagen'},{id:'es',type:'text',label:'Español',lang:'es',art:true},{id:'et',type:'text',label:'Estonio',lang:'et'}];
      me.vlib={s:{s1:{name:'Animales y casa',folder:'',cols,fc:{front:['img'],back:['es','et']},n:8,order:0,createdAt:1,updatedAt:1},
                  s2:{name:'Colores',folder:'',cols,fc:{front:['es'],back:['et']},n:3,order:1,createdAt:1,updatedAt:1}},
        c:{s1:{c0:{v:{es:'perro',et:'koer'},a:{es:'el'},img:'im0',pos:0},c1:{v:{es:'gato',et:'kass'},a:{es:'el'},img:'im1',pos:1},c2:{v:{es:'árbol',et:'puu'},a:{es:'el'},img:'im2',pos:2},
               c3:{v:{es:'casa',et:'maja'},a:{es:'la'},pos:3},c4:{v:{es:'mesa',et:'laud'},a:{es:'la'},pos:4},c5:{v:{es:'lápiz',et:'pliiats'},a:{es:'el'},pos:5},
               c6:{v:{es:'ventana',et:'aken'},a:{es:'la'},pos:6},c7:{v:{es:'sofá',et:'diivan'},a:{es:'el'},pos:7}},
           s2:{d0:{v:{es:'rojo',et:'punane'},pos:0},d1:{v:{es:'azul',et:'sinine'},pos:1},d2:{v:{es:'verde',et:'roheline'},pos:2}}}};
      localStorage.setItem('vdmDemoDB',JSON.stringify(db)); }""", [PNG])
def login(p):
    p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on")
    seed(p); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(700)
def nav(p, k, label):
    if k in ("vlib", "cl", "banks", "vid") and not p.locator(f"[data-nav={k}]:visible").count() and p.locator("[data-nav=mat]:visible").count(): p.locator("[data-nav=mat]:visible").first.click(); p.wait_for_timeout(300)      # v0.44-b1 (R4): en el móvil están dentro de «Material»
    if p.locator(f"[data-nav={k}]:visible").count(): p.locator(f"[data-nav={k}]:visible").first.click()
    else: p.locator("[data-nav=more]:visible").first.click(); p.wait_for_timeout(250); p.locator("#menu button[data-i]", has_text=label).first.click()
    p.wait_for_timeout(450)
def menu(p, text): p.locator("#menu.on button[data-i]", has_text=text).first.click(); p.wait_for_timeout(250)
def modal_ok(p, sel): p.locator(sel).click(); p.wait_for_timeout(350)
def sid_of(p, name):
    for k, v in story(p).get("s", {}).items():
        if v.get("name") == name: return k
def worlds(p, sid):
    st = story(p); ids = st.get("s", {}).get(sid, {}).get("order", []); W = st.get("w2", {}).get(sid, {})      # 18A: mundos por etapas
    return [(i, W[i]) for i in ids if i in W]
def nodes(w, sub): return next((e.get("nodes") or [] for e in (w.get("et") or []) if e["id"] == sub), [])
def etapa(p, k):
    """despliega una etapa del mundo (si no lo está ya)"""
    if "on" not in (p.locator(f"[data-et='{k}']").get_attribute("class") or "").split(): p.locator(f"[data-eop='{k}']").first.click(); p.wait_for_timeout(250)
def addq(p, label, fields, lv=None):
    p.locator(".syshe #neAdd").click(); p.wait_for_timeout(200); menu(p, label)
    row = p.locator(".syshe [data-q]").last
    for f, v in fields.items():
        el = row.locator(f'[data-f="{f}"]').first
        if isinstance(v, bool):
            if el.is_checked() != v: el.click()
        elif el.evaluate("e=>e.tagName") == "SELECT": el.select_option(v)
        else: el.fill(v); el.dispatch_event("change")
    if lv is not None: row.locator('[data-k="lv"]').select_option(str(lv)); row.locator('[data-k="lv"]').dispatch_event("change")
    p.wait_for_timeout(120)

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 880}, has_touch=mobile, is_mobile=mobile, accept_downloads=True)
        p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "youtube" not in m.text.lower() else None)
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort()); p.route("**/www.youtube.com/**", lambda r: r.abort())
        p.add_init_script("window.speechSynthesis && (window.speechSynthesis.speak = u => { window.__said = (window.__said||[]).concat([u.text + '|' + u.lang]); });")
        login(p)
        # ---------- A. lista y nueva historia con los 6 temas ----------
        nav(p, "story", "Historia")
        ok(tag + " A1 Historia: lista vacía con ayuda y botones (nueva, importar, ChatGPT)", "Aún no hay mundos" in p.inner_text("#pStory") and p.locator("#syNew").count() and p.locator("#syImp").count() and p.locator("#syGpt").count())
        p.click("#syNew"); p.wait_for_timeout(300)
        ok(tag + " A2 nueva historia: curso 7.º por defecto y nombre «Mundo 7.º»", p.input_value("#nsN") == "Mundo 7.º" and p.locator("#nsC .tgl.on").inner_text() == "7.º")
        p.locator("#nsC [data-c='8']").click(); ok(tag + " A3 cambiar a 8.º cambia el nombre propuesto", p.input_value("#nsN") == "Mundo 8.º")
        p.locator("#nsC [data-c='7']").click(); modal_ok(p, "#nsOk"); p.wait_for_timeout(600)
        sid = sid_of(p, "Mundo 7.º"); W = worlds(p, sid)
        ok(tag + " A4 se crea la historia con los 6 mundos del currículo en orden", sid and len(W) == 6 and W[0][1]["name"] == "Yo y los demás" and W[5][1]["name"] == "Tiempo libre y medios", [w[1].get("name") for w in W])
        ok(tag + " A5 cada mundo trae Pruebas finales por defecto (8/10/10/12, jefe prueba 15 preguntas, 70 %)", W and [n.get("n") for n in nodes(W[0][1], "final")] == [8, 10, 10, 12, 15] and nodes(W[0][1], "final")[4]["pass"] == 70)
        ok(tag + " A6 la vista de la historia enseña 6 filas de mundos y los chips de ajustes", p.locator(".sywrow").count() == 6 and "corazones por lección" in p.inner_text(".sychips"))
        # ---------- B. ajustes ----------
        p.click("#sySet"); p.wait_for_timeout(300)
        p.locator("[data-g='g1']").check(); p.select_option("#ssLm", "global"); p.fill("#ssLn", "4"); p.fill("#ssLr", "20")
        ok(tag + " B1 «recarga» solo se ve con vidas globales; racha semanal pide nº de lecciones", p.locator("#ssLrW").is_visible() and p.locator("#ssKnW").is_visible() and not p.locator("#ssKwW").is_visible())
        p.select_option("#ssKm", "day"); p.locator("#ssKw").check()
        p.locator("[data-st='0']").fill("50"); p.locator("[data-st='1']").fill("75"); p.locator("[data-st='2']").fill("90"); p.select_option("#ssT", "4"); p.locator("#ssR").check()
        modal_ok(p, "#ssOk"); p.wait_for_timeout(400)
        cfg = story(p)["s"][sid]["cfg"]
        ok(tag + " B2 ajustes guardados: grupo 7A, 4 vidas que se recargan cada 20 min, racha diaria sin fines de semana, ★ 50/75/90, tildes desde N4, clasificación",
           story(p)["s"][sid].get("groups") == {"g1": True} and cfg["lives"] == {"mode": "global", "n": 4, "refill": 20, "ya": 1} and cfg["streak"]["mode"] == "day" and cfg["streak"]["skipWe"] is True
           and cfg["stars"] == [50, 75, 90] and cfg["tildeFrom"] == 4 and cfg["rank"] is True, cfg)
        ok(tag + " B3 los chips de la historia muestran grupo, vidas y racha", "7A" in p.inner_text(".sychips") and "4 vidas" in p.inner_text(".sychips") and "Racha diaria" in p.inner_text(".sychips"))
        # ---------- C. reordenar mundos ----------
        p.locator("[data-wdn='0']").click(); p.wait_for_timeout(400)
        W = worlds(p, sid); ok(tag + " C1 ↓ cambia el orden de los mundos (se guarda en order)", W[0][1]["name"] == "Mi casa y mi entorno" and W[1][1]["name"] == "Yo y los demás")
        p.locator("[data-wup='1']").click(); p.wait_for_timeout(400); W = worlds(p, sid)
        # ---------- D. abrir un mundo: submundos en orden ----------
        wid = W[1][0]; p.locator(f"[data-wed='{wid}']").first.click(); p.wait_for_timeout(400)
        filas = lambda: [t.inner_text() for t in p.locator(".syetn b").all()]
        ok(tag + " D1 mundo abierto: 5 etapas, 1 Vocabulario, 2 Gramática, 5 Pruebas finales", len(filas()) == 5 and filas()[0] == "Vocabulario" and filas()[1] == "Gramática" and filas()[4] == "Pruebas finales", filas())
        p.locator("[data-emv='listen'][data-mv='-1']").click(); p.wait_for_timeout(300)
        ok(tag + " D2 ↑ pone Comprensión auditiva en el 3.º y escrita en el 4.º", "auditiva" in filas()[2].lower() and "escrita" in filas()[3].lower(), filas())
        p.fill("#swName", "Mi casa"); p.locator("#swIco").click(); p.wait_for_timeout(200); menu(p, "🏰"); p.wait_for_timeout(700)
        w = story(p)["w2"][sid][wid]
        ok(tag + " D3 nombre e icono se guardan solos", w["name"] == "Mi casa" and w["ico"] == "🏰" and [e["id"] for e in w["et"]] == ["voc", "gram", "listen", "read", "final"])
        # ---------- E. ⚡ generar el Vocabulario desde sets ----------
        p.click("#snGen"); p.wait_for_timeout(300)
        p.locator("[data-s='s1']").check(); p.locator("[data-s='s2']").check(); p.select_option("#fsP", "5"); modal_ok(p, "#fsOk"); p.wait_for_timeout(900)
        w = story(p)["w2"][sid][wid]; V = nodes(w, "voc"); ks = [n["k"] for n in V]
        ok(tag + " E1 ⚡ desde 2 sets: lecciones, cofre, pausa de juego y repaso en el Vocabulario", ks.count("lesson") >= 4 and "chest" in ks and "game" in ks and V[-2]["name"].startswith("Repaso"), ks)
        allq = [q for n in V for q in n.get("items", []) if "t" in q]; types = {q["t"] for q in allq}
        ok(tag + " E2 tipos generados: imagen↔palabra, traducción, parejas, escribir de imagen, dictado y colorea; de tilde, solo con las seis de la lista (v0.43-b2)", {"imgword", "trans", "pairs", "writeimg", "dictado", "color"} <= types and "tilde" not in types, types)
        ok(tag + " E3 «el perro» con imagen im0 y traducción «koer»", any(q["t"] == "imgword" and q["a"] == "el perro" and q["img"] == "im0" for q in allq) and any(q["t"] == "trans" and q["a"] == "el perro" and q["b"] == "koer" for q in allq))
        ok(tag + " E4 el repaso pide escribir sin ayuda (N4), sin tildes de fuera de la lista (v0.43-b2)", any(q["t"] == "writeimg" and q.get("help") == "none" for q in V[-2]["items"]) and not any(q["t"] == "tilde" for q in V[-2]["items"]))
        bar = p.inner_text(".sylvbar"); ok(tag + " E5 barra de preguntas por nivel con N1–N4", all(f"N{i}" in bar for i in range(1, 5)), bar)
        ok(tag + " E6 la lista del camino enseña los pasos con sus niveles", p.locator(".synrow").count() == len(V) and p.locator(".synrow .sylv").count() > 0)
        # ---------- F. lección de Gramática a mano ----------
        etapa(p, "gram")
        p.click("#snAdd"); p.wait_for_timeout(200); menu(p, "Lección"); p.wait_for_timeout(400)
        ok(tag + " F1 añadir lección abre su editor", p.locator(".syshe #neName").count() == 1)
        p.fill(".syshe #neName", "Ser y estar")
        addq(p, "Elige la palabra que falta", {"s": "Mi hermano [es] alto.", "w": "está | son"})
        addq(p, "Verdadero o falso", {"s": "Madrid está en España."})
        addq(p, "Construye la frase", {"a": "Me gusta el chocolate", "extra": "gustan"})
        addq(p, "Clasifica", {"g": "ser | estar", "it": "alto = 1\ncansado = 2\nsimpático = 1"})
        addq(p, "Escribe lo que oyes", {"a": "Estoy en casa"})
        addq(p, "Pon la tilde", {"a": "arbol"})
        lv = [p.locator(f".syshe [data-q='{i}'] .syqlv").inner_text() for i in range(6)]
        ok(tag + " F2 nivel automático: hueco N2, V/F N1, frase con sobrantes N3, clasifica N2, dictado de frase N4", lv[:5] == ["N2", "N1", "N3", "N2", "N4"], lv)
        ok(tag + " F3 aviso en la pregunta incompleta («arbol» no lleva tilde)", "no lleva tilde" in p.inner_text(".syshe [data-q='5'] .syqmsg"))
        r5 = p.locator(".syshe [data-q='5']"); r5.locator('[data-f="a"]').fill("árbol"); r5.locator('[data-f="a"]').dispatch_event("change"); p.wait_for_timeout(100)
        ok(tag + " F4 al corregirla desaparece el aviso", p.inner_text(".syshe [data-q='5'] .syqmsg").strip() == "")
        p.locator(".syshe [data-q='1'] [data-k='lv']").select_option("4"); p.locator(".syshe [data-q='1'] [data-k='lv']").dispatch_event("change"); p.wait_for_timeout(100)
        ok(tag + " F5 nivel a mano: V/F pasa a N4✎", "N4" in p.inner_text(".syshe [data-q='1'] .syqlv") and "✎" in p.inner_text(".syshe [data-q='1'] .syqlv"))
        p.locator(".syshe [data-qdup='0']").click(); p.wait_for_timeout(150); p.locator(".syshe [data-qdel='1']").click(); p.wait_for_timeout(150)
        ok(tag + " F6 duplicar y borrar preguntas", p.locator(".syshe [data-q]").count() == 6)
        p.click(".syshe #neOk"); p.wait_for_timeout(800)
        g = nodes(story(p)["w2"][sid][wid], "gram")
        qs = g[0]["items"] if g else []
        ok(tag + " F7 lección guardada con 6 preguntas limpias (hueco con incorrectas, clasifica con grupos 0/1, V/F con lv 4)", g and g[0]["name"] == "Ser y estar" and len(qs) == 6
           and qs[0]["w"] == ["está", "son"] and any(q["t"] == "classify" and q["it"][1] == {"t": "cansado", "g": 1} for q in qs) and any(q["t"] == "tf" and q.get("lv") == 4 for q in qs), qs)
        # pegar preguntas
        p.locator("[data-ned='0']").first.click(); p.wait_for_timeout(400)
        p.click(".syshe #nePaste"); p.wait_for_timeout(250)
        p.fill("#qpT", "gap ; Yo [soy] de Tallin ; estoy | es\ntf ; Tallin está en Finlandia ; f\npick ; ¿Qué tal? ; Bien ; Mesa | Rojo\nperro ; koer"); modal_ok(p, "#qpOk")
        ok(tag + " F8 📋 pegar: 4 líneas → 4 preguntas (una línea simple se toma como traducción)", p.locator(".syshe [data-q]").count() == 10)
        p.click(".syshe #neOk"); p.wait_for_timeout(700)
        qs = nodes(story(p)["w2"][sid][wid], "gram")[0]["items"]
        ok(tag + " F9 la V/F pegada con «f» es falsa y la de opciones tiene sus incorrectas", any(q["t"] == "tf" and q["s"].startswith("Tallin") and q["a"] is False for q in qs) and any(q["t"] == "pick" and q["w"] == ["Mesa", "Rojo"] for q in qs))
        # ---------- G. lectura, escucha, vídeo, juego, flashcards ----------
        etapa(p, "read")
        p.click("#snAdd"); p.wait_for_timeout(200); menu(p, "Lectura"); p.wait_for_timeout(400)
        p.fill(".syshe #neName", "La casa de Ana"); p.fill(".syshe #neText", "Ana vive en una casa pequeña en Tallin. Tiene un perro y un gato.")
        addq(p, "Pregunta con opciones", {"q": "¿Dónde vive Ana?", "a": "En Tallin", "w": "En Tartu | En Pärnu"})
        p.click(".syshe #neOk"); p.wait_for_timeout(600)
        rd = nodes(story(p)["w2"][sid][wid], "read")
        ok(tag + " G1 lectura con texto y pregunta de opciones", rd and rd[0]["k"] == "read" and "Tallin" in rd[0]["text"] and rd[0]["items"][0]["t"] == "pick")
        etapa(p, "listen")
        p.click("#snAdd"); p.wait_for_timeout(200); menu(p, "Escucha"); p.wait_for_timeout(400)
        p.fill(".syshe #neText", "Hola, me llamo Pablo y vivo en Madrid."); p.select_option(".syshe #neLang", "es"); p.click(".syshe #neSay"); p.wait_for_timeout(200)
        addq(p, "Hueco por audio", {"s": "Me llamo [Pablo]."})
        p.click(".syshe #neOk"); p.wait_for_timeout(600)
        said = p.evaluate("window.__said || []")
        ok(tag + " G2 escucha: 🔊 lee el texto con la voz del navegador", any("Pablo" in s for s in said), said)
        p.click("#snAdd"); p.wait_for_timeout(200); menu(p, "Vídeo"); p.wait_for_timeout(400)
        p.fill(".syshe #neYt", "https://youtu.be/dQw4w9WgXcQ"); p.fill(".syshe #neName", "Vídeo de la unidad"); p.click(".syshe #neOk"); p.wait_for_timeout(800)
        ls = nodes(story(p)["w2"][sid][wid], "listen"); vids = me(p).get("videos", {}).get("v", {})
        vn = next((n for n in ls if n["k"] == "video"), None)
        ok(tag + " G3 vídeo con enlace de YouTube: se crea en 🎬 Vídeos y el nodo lo enlaza", vn and vn.get("vid") in vids and vids[vn["vid"]]["src"]["type"] == "yt" and vids[vn["vid"]]["name"] == "Vídeo de la unidad", vn)
        etapa(p, "voc")
        p.locator(".synrow.k-game [data-nplay]").first.click(); p.wait_for_timeout(700)
        ok(tag + " G4 ▶ de la pausa de juego abre Explotaglobos con las palabras de la etapa", p.locator("#sEx.on .explayer").count() == 1 and "Explotaglobos" in p.inner_text("#exRoot"))
        p.evaluate("EX._S.play && EX._S.play.end && EX._S.play.end()"); p.evaluate("document.getElementById('sEx').classList.remove('on'); document.body.classList.remove('exopen')"); p.wait_for_timeout(200)
        p.click("#snAdd"); p.wait_for_timeout(200); menu(p, "Flashcards"); p.wait_for_timeout(400)
        p.select_option(".syshe #neSet", "s1"); p.click(".syshe #neOk"); p.wait_for_timeout(600)
        vv = nodes(story(p)["w2"][sid][wid], "voc")
        ok(tag + " G5 flashcards enlazadas a un set de la Biblioteca", vv[-1]["k"] == "cards" and vv[-1]["set"] == "s1" and "Animales y casa" in p.locator(".synrow").last.inner_text())
        n0 = len(vv); p.locator(".synrow").last.locator("[data-nmenu]").click(); p.wait_for_timeout(200); menu(p, "Mover a otra subetapa"); p.locator("#mbox [data-to='gram']").click(); p.wait_for_timeout(700)
        w = story(p)["w2"][sid][wid]
        ok(tag + " G6 ⋯ mover un paso a otra etapa", len(nodes(w, "voc")) == n0 - 1 and nodes(w, "gram")[-1]["k"] == "cards")
        # ---------- H. Pruebas finales ----------
        etapa(p, "final")
        ok(tag + " H1 Pruebas finales: P1–P4 y jefe, como pasos", p.locator(".synrow.k-test").count() == 4 and p.locator(".synrow.k-boss").count() == 1 and "Jefe" in p.inner_text(".synrow.k-boss"))
        p.locator(".synrow.k-test [data-ned]").first.click(); p.wait_for_timeout(300); p.fill(".syshe #neN", "5"); p.click(".syshe #neOk"); p.wait_for_timeout(700)
        p.locator(".synrow.k-boss [data-ned]").first.click(); p.wait_for_timeout(300); p.select_option(".syshe #neMode", "flota"); p.wait_for_timeout(200); p.select_option(".syshe #neLvl", "hard"); p.fill(".syshe #nePass", "80"); p.click(".syshe #neOk"); p.wait_for_timeout(800)
        f = nodes(story(p)["w2"][sid][wid], "final")
        ok(tag + " H2 P1 con 5 preguntas y jefe «Hundir la flota» difícil al 80 %", f[0]["n"] == 5 and {k: f[4][k] for k in ("mode", "pass", "lvl")} == {"mode": "flota", "pass": 80, "lvl": "hard"}, f)
        # ---------- I. exportar el mundo ----------
        with p.expect_download() as dl: p.click("#swMore"); p.wait_for_timeout(200); menu(p, "Exportar JSON")
        j = json.loads(open(dl.value.path()).read())
        J = {e["id"]: e["nodes"] for e in j["et"]}; jq = [q for n in J["voc"] for q in n.get("items", []) if q.get("img")]
        ok(tag + " I1 JSON del mundo: tipo vd-world (formato 2), imágenes por nombre (no por id) y el vídeo con su enlace", j["type"] == "vd-world" and j["fmt"] == 2 and jq and all(q["img"] in ("perro", "gato", "árbol") for q in jq)
           and any(n.get("yt") == "https://youtu.be/dQw4w9WgXcQ" for n in J["listen"]), [q["img"] for q in jq][:4])
        # ---------- J. vista previa ----------
        p.click("#swPv"); p.wait_for_timeout(500)
        ok(tag + " J1 ▶ vista previa del mundo: aviso y sus 5 etapas", "Vista previa" in p.inner_text("#pStory") and p.locator(".sset").count() == 5)
        p.locator("[data-ss='voc']").click(); p.wait_for_timeout(300); ok(tag + " J1b y el camino de una etapa", p.locator(".stnode").count() == len(nodes(story(p)["w2"][sid][wid], "voc")))
        p.on("dialog", lambda d: d.accept())
        p.locator(".stnode button").first.evaluate("e => e.click()"); p.wait_for_timeout(500)
        ok(tag + " J2 tocar una lección la juega (motor de la 12B)", p.locator(".slwrap .slq").count() == 1)
        p.locator(".slwrap #slX").click(); p.wait_for_timeout(300)
        p.click("#pvBack"); p.wait_for_timeout(200); p.locator("[data-ss='final']").click(); p.wait_for_timeout(300)
        ok(tag + " J3 Pruebas finales en la vista previa: P1–P4 + jefe (🚢 por ser Flota)", p.locator(".stnode").count() == 5 and "🚢" in p.inner_text(".stroad"))
        p.locator(".stnode button").nth(4).evaluate("e => e.click()"); p.wait_for_timeout(500)
        ok(tag + " J4 el jefe Flota abre su partida", p.locator(".slwrap").count() == 1 and "disparo" in p.inner_text(".slwrap"))
        p.locator(".slwrap #slX").click(); p.wait_for_timeout(300); p.click("#pvBack"); p.wait_for_timeout(200); p.click("#pvBack"); p.wait_for_timeout(300)
        ok(tag + " J5 mapa de la historia con 6 islas", p.locator(".stisle").count() == 6)
        p.click("#pvBack"); p.wait_for_timeout(300)
        # ---------- K. importar una historia en JSON ----------
        p.click("#syBack"); p.wait_for_timeout(300)
        imp = {"type": "vd-story", "name": "Historia importada", "curso": "8", "worlds": [
            {"type": "vd-world", "name": "El tiempo", "ico": "🌦", "subs": {"voc": [{"k": "lesson", "name": "Tiempo 1", "items": [
                {"t": "imgword", "a": "el perro", "img": "perro"}, {"t": "imgword", "a": "el sol", "img": "sol"}, {"t": "trans", "a": "llueve", "b": "sajab"}, {"t": "raro", "a": "x"}]}],
                "gram": [{"k": "lesson", "items": [{"t": "gap", "s": "Mañana [va] a llover.", "w": ["vas"]}]}], "listen": [{"k": "video", "name": "Vídeo SGEL", "yt": "https://youtu.be/abcdefghijk"}]},
             "final": {"tests": [6, 8, 8, 10], "boss": {"mode": "tenis", "n": 12, "pass": 75}}},
            {"type": "vd-world", "name": "Vacaciones", "subs": {"read": [{"k": "read", "text": "Texto", "items": [{"t": "tf", "s": "Hace sol.", "a": True}]}]}}]}
        p.click("#syImp"); p.wait_for_timeout(300); p.fill("#imT", "Aquí tienes:\n```json\n" + json.dumps(imp, ensure_ascii=False) + "\n```"); modal_ok(p, "#imOk"); p.wait_for_timeout(1200)
        rep = p.inner_text("#modal.on")
        ok(tag + " K1 informe: 2 mundos, 1 vídeo creado, 1 elemento descartado y la imagen «sol» que falta", "2 etapas" in rep and "1 vídeos" in rep and "1 elementos" in rep and "sol" in rep, rep)
        p.locator("#modal.on [data-close]").last.click(); p.wait_for_timeout(300)
        sid2 = sid_of(p, "Historia importada"); W2 = worlds(p, sid2)
        ok(tag + " K2 historia importada (8.º) con 2 mundos; «perro» enlazada a im0; jefe Tenis al 75 %", sid2 and story(p)["s"][sid2]["curso"] == "8" and len(W2) == 2
           and nodes(W2[0][1], "voc")[0]["items"][0]["img"] == "im0" and nodes(W2[0][1], "final")[4]["mode"] == "tenis" and [n["n"] for n in nodes(W2[0][1], "final")] == [6, 8, 8, 10, 12])
        ok(tag + " K3 la imagen que falta queda vacía y avisa en el editor", "img" not in nodes(W2[0][1], "voc")[0]["items"][1])
        ok(tag + " K1b tras importar se abre la historia nueva", "Historia importada" in p.inner_text("#pStory h2"))
        p.click("#syBack"); p.wait_for_timeout(300)
        p.click("#syGpt"); p.wait_for_timeout(250)
        g = p.input_value("#modal.on textarea")
        ok(tag + " K4 🤖 instrucciones para ChatGPT: formato vd-world, los 15 tipos y aviso de textos originales", "vd-world" in g and all(f'"t": "{k}"' in g for k in ["imgword", "pairs", "trans", "color", "tf", "gap", "tilde", "writeimg", "build", "classify", "pick", "expr", "audiogap", "dictado", "label"]) and "ORIGINALES" in g)
        p.locator("#modal.on [data-close]").first.click(); p.wait_for_timeout(200)
        # ---------- L. nuevo mundo desde sets (uno por set) y plantilla ----------
        p.locator(f"[data-open='{sid2}']").first.click(); p.wait_for_timeout(400)
        p.click("#syWLib"); p.wait_for_timeout(300); p.locator("[data-s='s1']").check(); p.locator("[data-s='s2']").check(); p.locator("#fsSep").check(); modal_ok(p, "#fsOk"); p.wait_for_timeout(1200)
        W2 = worlds(p, sid2)
        ok(tag + " L1 «un mundo por set» crea 2 mundos nuevos con su Vocabulario", len(W2) == 4 and W2[2][1]["name"] == "Animales y casa" and W2[3][1]["name"] == "Colores" and nodes(W2[3][1], "voc"), [w[1]["name"] for w in W2])
        cq = [q for n in nodes(W2[3][1], "voc") for q in n.get("items", []) if q.get("t") == "color"]
        ok(tag + " L2 el set de colores genera «Colorea» (tocar el color y pintar un dibujo)", any("obj" not in q for q in cq) and any(q.get("obj") for q in cq))
        p.locator(".sywrow").last.locator("[data-wmenu]").click(); p.wait_for_timeout(200); menu(p, "Borrar"); modal_ok(p, "#mOk"); p.wait_for_timeout(500)
        ok(tag + " L3 borrar un mundo (con confirmación) lo quita de la historia", len(worlds(p, sid2)) == 3)
        # ---------- M. estonio y recarga ----------
        p.select_option("#lang", "et"); p.wait_for_timeout(400)
        ok(tag + " M1 en estonio: «Etapid» y «Uus etapp»", "Etapid" in p.inner_text("#pStory") and "Uus etapp" in p.inner_text("#pStory"))
        p.select_option("#lang", "es"); p.wait_for_timeout(300)
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(800)
        if not p.locator("#pStory .sycard, #pStory .sywrow").count(): nav(p, "story", "Historia")
        ok(tag + " M2 tras recargar siguen las 2 historias", p.locator(".sycard").count() == 2 or p.locator(".sywrow").count() >= 3)
        # ---------- N. duplicar y borrar historia ----------
        if p.locator("#syBack").count(): p.click("#syBack"); p.wait_for_timeout(300)
        p.locator(f"[data-smenu='{sid2}']").click(); p.wait_for_timeout(200); menu(p, "Duplicar"); p.wait_for_timeout(700)
        ok(tag + " N1 duplicar historia (con sus mundos)", len(story(p)["s"]) == 3 and any(v["name"].startswith("Historia importada (") for v in story(p)["s"].values()))
        dup = next(k for k, v in story(p)["s"].items() if v["name"].startswith("Historia importada ("))
        ok(tag + " N2 la copia tiene sus propios mundos", len(story(p)["w2"].get(dup, {})) == 3)
        p.locator(f"[data-smenu='{dup}']").click(); p.wait_for_timeout(200); menu(p, "Borrar"); modal_ok(p, "#mOk"); p.wait_for_timeout(600)
        ok(tag + " N3 borrar historia (con confirmación) borra también sus mundos", dup not in story(p)["s"] and dup not in story(p).get("w2", {}))
        b.close()

modes = sys.argv[1] if len(sys.argv) > 1 else "all"
if modes in ("d", "all"): run(False)
if modes in ("m", "all"): run(True)
print("\nErrores de página:", errs if errs else "ninguno")
print(f"\n{sum(1 for _, r in res if r)}/{len(res)} correctas")
sys.exit(0 if all(r for _, r in res) and not errs else 1)
