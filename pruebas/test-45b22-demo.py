"""Pruebas de la v0.45-b2.2: «← Volver» en todo lo que se abre con un enlace ?fc= (fallo 60), «✕ Terminar» de un profesor con la sesión abierta (fallo 61) y ninguna pregunta de tildes en ningún juego (fallo 62; Alejandro, 27/12).
Uso: python3 test-45b22-demo.py [d|m|all] [enlaces|medias|tildes|all]   (d = 1280 px, m = móvil 390 px)
Los que abren el enlace no tienen window.VDM, como en la web publicada. Necesita la copia DEMO en http://localhost:8765/ (ci.sh la prepara) y /tmp/test40.webm."""
import sys, os, json, time, re
_d = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _d)
exec(compile(open(os.path.join(_d, "test-45-demo.py"), encoding="utf8").read().split('\nif __name__ == "__main__":')[0], os.path.join(_d, "test-45-demo.py"), "exec"))
VIDEO = "/tmp/test40.webm"; ITEMS = [{"a": a, "b": b} for a, b in (("perro", "koer"), ("gato", "kass"), ("casa", "maja"), ("mesa", "laud"), ("sol", "päike"))]
EX = {"name": "PRUEBA plantilla", "tpl": "cuestionario", "items": ITEMS, "opts": {}}
VID = {"vdm": "video", "name": "PRUEBA vídeo", "src": {"type": "file", "file": {"name": "t"}}, "trim": {"a": 0, "b": 0, "skip": []}, "cuts": [], "stops": [], "post": [],
       "pre": [{"id": "q1", "k": "write", "t": "¿Cómo se dice koer?", "a": ["perro"], "pts": 1000}, {"id": "q2", "k": "write", "t": "¿Y kass?", "a": ["gato"], "pts": 1000}], "cfg": {"qtime": 20}}
TAPA = "(()=>{const b=document.querySelector('.volv button'),r=b.getBoundingClientRect();return [2,r.height/2,r.height-3].every(y=>b.contains(document.elementFromPoint(r.left+r.width/2,r.top+y)))})()"      # la barra de arriba no lo tapa
ON = "[...document.querySelectorAll('.screen.on')].map(e=>e.id).join()"

def prepara(p, mob, tag):
    """un profesor publica de verdad el set b1; lo demás se escribe como lo dejan ex.js, clase.js, hw.js y video-live.js"""
    b, ctx = newctx(p, mob); page = newpage(ctx, tag + " profe"); login(page); code = page.evaluate("HW.indPublish('b1')"); page.wait_for_timeout(400); now = int(time.time() * 1000)
    qs = db(page)["pub"]["fc"][code]["qs"]; H = {"title": "PRUEBA deberes", "game": "classic", "goal": 3, "openAt": now - 1000, "dueAt": now + 9e6, "qs": qs, "cta": True}; base = {"owner": "x", "cards": [0], "createdAt": now}
    N = {"PRUSCE": {"kind": "set", "name": "Retirado"}, "PRUCLA": {"kind": "cl", "name": "PRUEBA relaciona", "tipo": "relaciona", "n": 5, "x": {"pares": [{"a": {"t": i["a"]}, "b": {"t": i["b"]}} for i in ITEMS]}}, "PRUCLC": {"kind": "cl", "name": "Vacía", "tipo": "relaciona", "x": {}},
         "PRUDEB": {"kind": "hw", "hid": "h1", "named": True, "name": "PRUEBA deberes", "hw": H}, "PRUDEC": {"kind": "hw", "hid": "h1", "named": False, "name": "PRUEBA deberes", "hw": H},
         "PRUEXN": {"kind": "ex2", "name": "PRUEBA plantilla", "named": True, "ex": EX}, "PRUEXS": {"kind": "ex2", "name": "PRUEBA plantilla", "named": False, "ex": EX}, "PRUEXC": {"kind": "ex2", "name": "PRUEBA plantilla", "named": True, "due": now - 5000, "ex": EX},
         "PRUVDN": {"kind": "vtask", "name": "PRUEBA vídeo", "named": True, "vid": VID}, "PRUVDS": {"kind": "vtask", "name": "PRUEBA vídeo", "named": False, "vid": VID}, "PRUVDC": {"kind": "vtask", "name": "PRUEBA vídeo", "named": True, "due": now - 5000, "vid": VID}}
    page.evaluate("""([N,b])=>{const d=JSON.parse(localStorage.getItem('vdmDemoDB'));for(const k in N)d.pub.fc[k]=Object.assign({},b,N[k]);d.uidmap=d.uidmap||{};d.uidmap.cta1={sid:'sx1',v:1};d.students=d.students||{};d.students.sx1={n:'Leo',u:'leo',v:1,t:JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid,grp:'g1'};localStorage.setItem('vdmDemoDB',JSON.stringify(d))}""", [N, base])
    return b, ctx, page, code, page.evaluate("sessionStorage.getItem('vdmDemoUser')")

def visita(ctx, tag, quien, profe):
    """quien abre el enlace: «profe» con la sesión abierta, «cuenta» (alumno) o «nadie»"""
    pg = newpage(ctx, tag); u = {"profe": profe, "cuenta": json.dumps({"uid": "cta1", "name": "", "anon": True, "stu": True})}.get(quien)
    pg.add_init_script("Object.defineProperty(window,'VDM',{configurable:true,get(){return undefined},set(){}});" + (f"if(location.protocol==='http:'&&!sessionStorage.getItem('vdmDemoUser'))sessionStorage.setItem('vdmDemoUser',{json.dumps(u)})" if u else "")); return pg
def abre_fc(pg, c, sel): pg.goto("about:blank"); pg.goto(URL + "?fc=" + c); pg.wait_for_selector(sel, timeout=12000); pg.wait_for_timeout(250)
CASA = {"profe": "sDash", "cuenta": "sMe", "nadie": "sHome"}
def llega(pg, quien):
    try: pg.wait_for_function(f"({ON})==={json.dumps(CASA[quien])}", timeout=9000)
    except Exception: pass
    pg.wait_for_timeout(300); return pg.evaluate(ON) == CASA[quien] and "fc=" not in pg.url

def e_enlaces(p, mob, tag):
    b, ctx, page, code, profe = prepara(p, mob, tag)
    PANT = [("set", code, "#indStartGo"), ("set retirado", "PRUSCE", "#hwBody h1"), ("🧲", "PRUCLA", "#clIndStart"), ("🧲 vacía", "PRUCLC", "#fcBox h1"), ("deberes", "PRUDEB", "#lnGo"), ("plantilla con nombre", "PRUEXN", "#pnGo"),
            ("plantilla libre", "PRUEXS", "#exPub .explayer"), ("plantilla cerrada", "PRUEXC", "#fcBox .card"), ("vídeo con nombre", "PRUVDN", "#tkGo"), ("vídeo libre", "PRUVDS", ".tkwrap"), ("vídeo cerrado", "PRUVDC", "#fcBox .card")]
    antes = None
    for quien in ("nadie", "cuenta", "profe"):
        pg = visita(ctx, f"{tag} {quien}", quien, profe)
        for n, c, sel in PANT:
            abre_fc(pg, c, sel); v = pg.locator(".volv button:visible"); bien = v.count() == 1 and v.inner_text().strip() == "← Volver"; m = pg.evaluate(MEDIDAS, ".volv") if bien else ["no está"]; r = v.bounding_box() if bien else None
            if quien == "nadie": pg.screenshot(path=f"/tmp/t45b22_{tag[0]}_{c if c.startswith('PRU') else 'PRUSET'}.png"); ok(f"{tag} {n}: «← Volver» arriba, a la medida y sin barra horizontal", bien and m == [] and r["y"] < 130 and pg.evaluate("document.documentElement.scrollWidth<=innerWidth") and pg.evaluate(TAPA), (m, r))
            if bien: v.click()
            ok(f"{tag} {n}: {quien} vuelve a {CASA[quien]} y la dirección queda limpia", bien and llega(pg, quien), (pg.evaluate(ON), pg.url))
        abre_fc(pg, "PRUDEC", "#hwBack2"); pg.click("#hwBack2"); ok(f"{tag} deberes cerrados: su botón también, {quien}", llega(pg, quien) if quien != "cuenta" else pg.evaluate(ON) == "sMe" or llega(pg, quien), (pg.evaluate(ON), pg.url))
        abre_fc(pg, "ZZZZZZ", "#fcHome"); pg.click("#fcHome"); ok(f"{tag} enlace que no existe: «Volver al inicio», {quien}", llega(pg, quien), (pg.evaluate(ON), pg.url))
        # fallo 61: «✕ Terminar», en la práctica y en un juego
        abre_fc(pg, code, "#indStartGo"); pg.click("#indStartGo"); pg.wait_for_selector("#hwBox *"); ok(f"{tag} al empezar queda «✕ Terminar» y no dos botones, {quien}", pg.locator(".volv").count() == 0 and pg.locator("#indX:visible").count() == 1)
        pg.click("#indX"); ok(f"{tag} «✕ Terminar» en la práctica, {quien} (fallo 61)", llega(pg, quien), (pg.evaluate(ON), pg.url))
        if quien == "profe":
            abre_fc(pg, code, "[data-ing=futbol]"); pg.click("[data-ing=futbol]"); pg.wait_for_selector("#hwBox .opt, #hwBox [data-vqo], #hwBox #gIn, #hwBox .vqbox", timeout=12000); pg.click("#indX"); ok(f"{tag} «✕ Terminar» en ⚽ (fallo 61)", llega(pg, quien), (pg.evaluate(ON), pg.url))
            tx = pg.inner_text("body"); ok(f"{tag} el panel del profesor funciona: su cuenta y su material", "Conectado" in tx or pg.locator("[data-nav]:visible").count() > 2, tx[:160]); pg.reload(); ok(f"{tag} al recargar sigue en el panel", llega(pg, quien))
            pg.screenshot(path=f"/tmp/t45b22_{tag[0]}_panel.png")
        pg.close()
    ok(f"{tag} salir no guarda nada: ni resultados ni deberes", not (db(page).get("pub") or {}).get("res"), (db(page).get("pub") or {}).get("res"))
    pg = visita(ctx, tag + " idiomas", "nadie", profe); abre_fc(pg, code, "#indStartGo"); T3 = []
    for l in ("et", "en", "es"): pg.evaluate("(l)=>{const s=document.getElementById('lang');s.value=l;s.onchange({target:s})}", l); pg.wait_for_timeout(200); T3.append(pg.inner_text(".volv button").strip())
    ok(f"{tag} cambia de idioma sin recargar", T3 == ["← Tagasi", "← Back", "← Volver"], T3); b.close()

def e_medias(p, mob, tag):
    """a medias de una plantilla o un vídeo con nombre: se pregunta, porque el resultado solo se manda al acabar"""
    b, ctx, page, code, profe = prepara(p, mob, tag); res_ = lambda: (db(page).get("pub") or {}).get("res") or {}
    pg = visita(ctx, tag, "nadie", profe); V = ".volv button"
    abre_fc(pg, "PRUEXN", "#pnN"); pg.fill("#pnN", "Ana 7B"); pg.click("#pnGo"); pg.wait_for_selector("#exPub .exopt"); pg.locator("#exPub .exopt").first.click(); pg.click(V); pg.wait_for_selector("#modal.on #mOk"); tx = pg.inner_text("#mbox")
    pg.screenshot(path=f"/tmp/t45b22_{tag[0]}_pregunta.png"); ok(f"{tag} plantilla a medias: pregunta antes de salir", "¿Salir?" in tx and "exQuit" not in tx, tx); pg.locator("#mbox [data-close]").first.click(); pg.wait_for_timeout(300); ok(f"{tag} «Cancelar»: sigue jugando", pg.locator("#exPub .explayer").count() == 1 and "fc=" in pg.url)
    pg.click(V); pg.wait_for_selector("#mOk"); pg.click("#mOk"); ok(f"{tag} «Salir»: a la portada", llega(pg, "nadie")); pg.wait_for_timeout(1500); ok(f"{tag} y no manda un resultado a medias", not res_(), res_())
    abre_fc(pg, "PRUEXN", "#pnN"); pg.fill("#pnN", "Ana 7B"); pg.click("#pnGo"); pg.wait_for_selector("#exPub .exopt"); t0 = time.time()
    while not pg.locator("#exPub .exend").count() and time.time() - t0 < 40:
        q = pg.locator("#exPub .exopt:not([disabled])")
        if q.count():
            try: q.first.click(timeout=800)
            except Exception: pass
        pg.wait_for_timeout(300)
    pg.wait_for_timeout(600); r = list((res_().get("PRUEXN") or {}).values()); ok(f"{tag} si la termina, se manda su resultado", len(r) == 1 and r[0]["n"] == "Ana 7B" and r[0]["tot"] == 5, r)
    pg.click(V); ok(f"{tag} terminada: sale sin preguntar", llega(pg, "nadie") and pg.locator("#modal.on").count() == 0)
    abre_fc(pg, "PRUEXS", "#exPub .exopt"); pg.locator("#exPub .exopt").first.click(); pg.click(V); ok(f"{tag} plantilla libre a medias: sale sin preguntar, no se guarda nada", llega(pg, "nadie"))
    # vídeo: la pregunta tiene reloj; al salir se para todo
    def video(c):
        abre_fc(pg, c, "#tkN" if c == "PRUVDN" else ".tkwrap")
        if c == "PRUVDN": pg.fill("#tkN", "Ana 7B"); pg.click("#tkGo")
        pg.wait_for_selector(".vdnofile input", state="attached", timeout=9000); pg.set_input_files(".vdnofile input", VIDEO); pg.wait_for_selector("#tkStart", timeout=9000)
    video("PRUVDN"); pg.click(V); ok(f"{tag} vídeo sin empezar: sale sin preguntar", llega(pg, "nadie")); video("PRUVDN"); pg.click("#tkStart"); pg.wait_for_selector("#tkBox #vqIn"); pg.fill("#vqIn", "perro"); pg.click("#vqGo"); pg.click(V); pg.wait_for_selector("#modal.on #mOk"); ok(f"{tag} vídeo a medias: pregunta antes de salir", "¿Salir?" in pg.inner_text("#mbox"))
    n0 = len(errs); pg.click("#mOk"); ok(f"{tag} vídeo: sale, sin resultado a medias", llega(pg, "nadie") and "PRUVDN" not in res_(), res_()); pg.wait_for_timeout(3500); ok(f"{tag} vídeo: no queda nada en marcha ni errores", pg.locator("video").count() == 0 and len(errs) == n0 and pg.evaluate(ON) == "sHome", errs[n0:]); b.close()

def e_tildes(p, mob, tag):
    """poner la tilde, aguda/llana, clasificar, intrusa y completar letras: fuera de todos los juegos y menús. Lo hecho antes se abre sin ellas; los deberes ya mandados se siguen pudiendo hacer"""
    PAL = [("el", "perro", "koer"), ("el", "árbol", "puu"), ("la", "lámpara", "lamp"), ("el", "lápiz", "pliiats"), ("la", "ventana", "aken"), ("el", "sofá", "diivan"), ("la", "cocina", "köök"), ("el", "jardín", "aed"), ("la", "música", "muusika"), ("el", "reloj", "kell"), ("la", "casa", "maja"), ("el", "avión", "lennuk")]
    b, ctx = newctx(p, mob); page = newpage(ctx, tag); login(page); TI = page.evaluate("FORMAS.TILDES"); con = lambda L: [x for x in L if x in TI]
    page.evaluate("""(W)=>{const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid,d=JSON.parse(localStorage.getItem('vdmDemoDB')),m=d.teachers[u];m.setq.b1={};W.forEach((w,i)=>m.setq.b1['w'+i]={tipo:'auto',texto:w[1],palabra:{es:w[1],art:w[0],et:w[2]},pos:i});m.setq.b1.w0.formas=['tilde','huecos'];m.setq.b1.w1.formas=['tipo','mean'];Object.assign(m.sets.b1,{n:W.length,nw:W.length,nq:0});
      m.prefs=Object.assign(m.prefs||{},{last:{ruleta:{game:'ruleta',mod:'ffa',types:['tilde'],rit:'dir',cats:{aguda:false,llana:true,esdrujula:false,especial:true}},classic:{game:'classic',mod:'ffa',types:['ipick','mean','tilde','clasif']}}});localStorage.setItem('vdmDemoDB',JSON.stringify(d));localStorage.removeItem('vdmGameCfg')}""", PAL); page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(1500)
    BC = lambda ty, g="classic": page.evaluate("async([ty,g])=>(await GM.kit.buildContent({game:g,banks:['b1'],types:ty,cats:{aguda:true,llana:true,esdrujula:true,especial:true},n:60})).qs.map(q=>q.t)", [ty, g])
    ok(f"{tag} el motor no las hace aunque se pidan, ni las 🎲 que las llevaban apuntadas", all(not con(BC(TI + ["mean", "dict"], g)) and BC(TI + ["mean", "dict"], g) for g in ("classic", "tenis", "free")), BC(TI + ["mean"]))
    # ▶ Solo, en cada juego
    page.evaluate("VDM.solo('b1')"); page.wait_for_selector("[data-soj]", timeout=15000); R = {}
    for g in ("classic", "ruleta", "futbol", "tenis", "flota", "mercado"):
        page.click(f"[data-soj={g}]"); page.wait_for_timeout(150); page.click("#soGo"); page.wait_for_selector("#hwBody #hwQ", timeout=15000); page.wait_for_timeout(300); q = page.evaluate("HW._test.play().hw.qs.map(q=>q.t)"); R[g] = (len(q), con(q), len(set(q))); page.click("#hwExit"); page.wait_for_selector("[data-soj]", timeout=9000)
    ok(f"{tag} ▶ Solo: ninguna en seis juegos, y siguen saliendo de varios tipos", all(n > 0 and not x and v >= 3 for n, x, v in R.values()), R); page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(1000)
    # 🔗 práctica: los nuevos y los publicados antes
    code = page.evaluate("HW.indPublish('b1')"); page.wait_for_timeout(500); d = db(page)["pub"]["fc"][code]; q = [x["t"] for x in d["qs"]]; ok(f"{tag} 🔗 práctica nueva: ninguna", len(q) >= 10 and not con(q), q)
    TQ = [{"t": "tilde", "it": {"kind": "word", "syl": ["ár", "bol"], "ton": 0, "word": "árbol", "cat": "llana"}, "lbl": "árbol", "sp": "árbol", "ck": "w:arbol"}, {"t": "huecos", "it": {"kind": "word", "syl": ["ca", "sa"], "ton": 0, "word": "casa", "cat": "llana"}, "lbl": "casa", "g": [0], "ck": "w:casa"}]
    page.evaluate("""([c,T])=>{const d=JSON.parse(localStorage.getItem('vdmDemoDB')),o=JSON.parse(JSON.stringify(d.pub.fc[c]));d.pub.fc.VEXAAA=Object.assign({},o,{qs:[...T,...o.qs]});d.pub.fc.VEXBBB=Object.assign({},o,{qs:T});
      const n=Date.now(),H={title:'PRUEBA de antes',game:'classic',goal:3,openAt:n-1000,dueAt:n+9e6,qs:[T[0],...o.qs],cta:false};d.pub.fc.VEXDDD={owner:'x',cards:[0],createdAt:n,kind:'hw',hid:'h9',named:true,name:H.title,hw:H};localStorage.setItem('vdmDemoDB',JSON.stringify(d))}""", [code, TQ])
    pg = visita(ctx, tag + " alumno", "nadie", ""); L = {}
    for c in ("VEXAAA", "VEXBBB"): abre_fc(pg, c, "#indStartGo"); L[c] = pg.evaluate("HW._ip().d.qs.map(q=>q.t)")
    ok(f"{tag} 🔗 un enlace de antes se limpia solo; si no tenía nada más, se queda como está", not con(L["VEXAAA"]) and len(L["VEXAAA"]) == len(q) and len(L["VEXBBB"]) == 2, L)
    abre_fc(pg, "VEXDDD", "#lnN"); pg.fill("#lnN", "Ana 7B"); pg.click("#lnGo"); pg.wait_for_selector("#hwBox *", timeout=9000); pg.wait_for_timeout(300); X = pg.evaluate("(()=>{const h=HW._test.play();return [h.hw.qs[0].t,h.hw.qs.length]})()"); s0 = pg.evaluate("(T)=>{const d=document.createElement('div');document.body.append(d);GM.kit.renderQ(d,T,{ans:null},{interactive:true,onPick(){}});const n=d.innerText.length+d.querySelectorAll('button').length;d.remove();return n}", TQ[0])
    ok(f"{tag} 📝 unos deberes de antes que las llevan: se abren, y la pregunta se pinta", X[0] == "tilde" and X[1] == len(q) + 1 and s0 > 0, (X, s0)); pg.close()
    # 📝 Asignar
    page.evaluate("()=>{HW.quick({banks:['b1']})}"); page.wait_for_selector("#qhOk"); page.wait_for_timeout(300); page.click("#qhOk"); page.wait_for_selector("#hdLn", timeout=12000); page.wait_for_timeout(300); h = list(db(page)["hw"].values())[-1]; q = [x["t"] for x in (h["qs"] if isinstance(h["qs"], list) else h["qs"].values())]
    ok(f"{tag} 📝 Asignar: ninguna", len(q) > 0 and not con(q), q); page.evaluate("HW.create({banks:['b1'],types:['tilde','mean']})"); page.wait_for_selector("#hfGo"); page.wait_for_timeout(500)
    ok(f"{tag} 📝 formulario: ni el grupo ni sus categorías; de lo de antes queda lo demás", page.locator("[data-fty=tilde],[data-fty=clasif],[data-fcat]").count() == 0 and page.evaluate("[...document.querySelectorAll('[data-fty].on')].map(e=>e.dataset.fty).join()") == "mean" and page.locator("[data-fty]").count() >= 14, page.evaluate("[...document.querySelectorAll('[data-fty].on')].map(e=>e.dataset.fty).join()"))
    # Ajustes de las partidas: los últimos de cada juego, sin tildes
    ON_ = lambda: page.evaluate("[...document.querySelectorAll('[data-am]')].map(e=>[e.dataset.am,e.classList.contains('on')])")
    for g, esp in (("ruleta", {"elegir", "escribir", "ordenar", "escuchar"}), ("classic", {"elegir"})):
        page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(1000); nueva(page); page.wait_for_selector(f".gcard[data-game={g}]"); page.wait_for_timeout(400); page.click(f".gcard[data-game={g}]"); page.wait_for_selector("[data-am]", timeout=9000); page.wait_for_timeout(300); a = ON_()
        ok(f"{tag} {g}: cinco grupos, sin «á Tildes», y marcados los que tocan", [x[0] for x in a] == ["elegir", "escribir", "ordenar", "escuchar", "hablar"] and {x[0] for x in a if x[1]} == esp, a)
    page.click("#suAdv"); page.wait_for_timeout(300); page.screenshot(path=f"/tmp/t45b22_{tag[0]}_ajustes.png", full_page=True); ok(f"{tag} Avanzadas: ni formas ni categorías de tildes", page.locator("[data-ty]").count() >= 14 and page.locator("[data-ty=tilde],[data-ty=intrusa],[data-cat]").count() == 0 and not re.search(r"[Aa]guda|[Ee]sdrújula", page.inner_text("#hBody")), page.inner_text("#hBody")[-400:])
    page.click("#suReset"); page.wait_for_timeout(300); page.click("#suGo") if page.locator("#suGo").count() else None; page.wait_for_timeout(2200); G = [v.get("game") for v in (db(page).get("rooms") or {}).values() if v.get("game")]; q = [x["t"] for x in (G[-1]["qs"] if isinstance(G[-1]["qs"], list) else G[-1]["qs"].values())] if G else []; ok(f"{tag} una partida de verdad: ninguna", len(q) >= 8 and not con(q), q)
    page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(1000)
    # 🖥 Pizarra
    B_ = {}
    for n, cfg in (("de la Ruleta de antes", {"game": "ruleta", "types": ["tilde"], "banks": ["b1"]}), ("sin nada marcado", {"game": "classic", "types": [], "banks": ["b1"]})):
        page.evaluate("(c)=>localStorage.setItem('vdmGameCfg',JSON.stringify(c))", cfg); page.evaluate("GM.openBoard()"); page.wait_for_selector("#bdGo"); page.wait_for_timeout(500); hay = page.locator("[data-ty=tilde],[data-ty=tipo]").count(); page.click("#bdGo"); page.wait_for_timeout(900); B_[n] = (hay, page.evaluate("GM._bd().qs.map(q=>q.t)"))
    ok(f"{tag} 🖥 Pizarra: ninguna", all(not h_ and len(v) > 3 and not con(v) for h_, v in B_.values()), B_); b.close()

if __name__ == "__main__":
    q = sys.argv[1] if len(sys.argv) > 1 else "all"; cual = sys.argv[2] if len(sys.argv) > 2 else "all"
    for mob in ([False, True] if q == "all" else [q == "m"]):
        with sync_playwright() as p:
            for k, f in {"enlaces": e_enlaces, "medias": e_medias, "tildes": e_tildes}.items():
                if cual in ("all", k):
                    t0 = time.time()
                    try: f(p, mob, ("M " if mob else "D ") + k)
                    except Exception as e: ok(("M " if mob else "D ") + k + " sin excepciones", False, str(e)[:900])
                    print(f"   {k}: {time.time() - t0:.0f} s")
    malos = [x for x in errs if "favicon" not in str(x)] if "errs" in globals() else []; ok("sin errores de JavaScript", not malos, malos[:4]); n = sum(1 for r in res if r[1]); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
