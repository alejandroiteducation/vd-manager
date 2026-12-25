"""Fase 11C · Actividades (+ «solo audio» en flashcards y opciones de deberes). Modo demo (FIREBASE_CONFIG = null en http://localhost:8765/).
   python3 test-11c-demo.py [d|m|all]   3A (E7): reescrita sobre las pantallas nuevas (Crear set desde Flashcards, editor del set, Sets · Partidas › Guardadas · Vídeos › Enlaces, plantillas en Sets); lo exclusivo de la v0.33, al final con OLD_FMT (O).
"""
import sys, json, os, time
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
URL = "http://localhost:8765/index.html"
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
ME = "(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;return (db.teachers||{})[u]||{}})()"
DBJ = "(()=>JSON.parse(localStorage.getItem('vdmDemoDB')||'{}'))()"
def me(page): return page.evaluate(ME)
def vl(page): return me(page).get("vlib") or {}
def sets(page): return vl(page).get("s") or {}
def sid_by(page, name): return next((k for k, s in sets(page).items() if s["name"] == name), None)
def bank_by(page, name): return next((k for k, b in (me(page).get("banks") or {}).items() if b["name"] == name), None)
def seed(page):
    page.evaluate("""([png])=>{
      const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');
      const T=db.teachers=db.teachers||{}; const me=T[u]=T[u]||{};
      const words=[['camión','el','veoauto','truck'],['árbol','el','puu','tree'],['lápiz','el','pliiats',''],['canción','la','laul',''],['mesa','la','laud','table'],['perro','el','koer','dog']];
      me.images={}; me.imgdata={};
      me.bankfolders={bf1:{name:'Unidad 1',parent:'',order:0}};
      me.banks={b1:{name:'Vocabulario 7',cat:'',n:9,nw:6,nq:3,createdAt:1,updatedAt:1,folder:'bf1'}, b2:{name:'Capitales',cat:'',n:2,nw:0,nq:2,createdAt:2,updatedAt:2,folder:''}, b3:{name:'Colores',cat:'',n:3,nw:3,nq:0,createdAt:3,updatedAt:3,folder:''}};
      me.cards={b1:{},b2:{},b3:{}};
      words.forEach((w,i)=>{ const id='im'+i; me.images[id]={name:w[0],key:w[0].normalize('NFD').replace(/[\\u0300-\\u036f]/g,''),w:1,h:1,size:10,createdAt:1}; me.imgdata[id]=png;
        me.cards.b1['w'+i]={type:'word',es:w[0],art:w[1],et:w[2],en:w[3],img:id,pos:i,hint:i===0?'pista':'',tm:i===0?12:''}; });
      me.cards.b1.w2.syl='lá-[piz]'; me.cards.b1.w2.sylM=true;
      [['¿Capital de España?','Madrid','Lisboa','Roma','París','Madrid está en el centro.'],['¿2+2?','4','3','5','6','Dos y dos son cuatro.'],['¿Idioma de Brasil?','Portugués','Español','Francés','Inglés','En Brasil se habla portugués.']].forEach((q,i)=>{ me.cards.b1['q'+i]={type:'q',q:q[0],a:q[1],w1:q[2],w2:q[3],w3:q[4],exp:q[5],pos:20+i}; });
      me.cards.b2={q0:{type:'q',q:'Francia',a:'París',w1:'Roma',pos:0},q1:{type:'q',q:'Italia',a:'Roma',w1:'París',pos:1}};
      me.cards.b3={c0:{type:'word',es:'rojo',et:'punane',pos:0},c1:{type:'word',es:'azul',et:'sinine',pos:1},c2:{type:'word',es:'perro',art:'el',et:'koer',pos:2}};
      me.library={
        ger:{type:'folder',name:'Escape Rooms',parent:null,order:1},
        jg:{type:'folder',name:'Juegos',fixed:'generic',parent:null,order:0},
        lk1:{type:'link',name:'El recreo robado',url:'https://example.com/recreo',parent:'ger',order:0},
        lk2:{type:'link',name:'Wordwall colores',url:'https://wordwall.net/x',parent:null,order:2},
        act1:{type:'act',name:'Classic 7.º',parent:'ger',order:1,cfg:{game:'classic',mod:'ffa',banks:['b1'],types:['qpick']}},
        act2:{type:'act',name:'Ruleta tildes',parent:'jg',order:0,cfg:{game:'ruleta',mod:'ffa',banks:['b1'],types:['qpick']}},
        pz1:{type:'pz',name:'Sopa de colores',parent:null,order:3,cfg:{kind:'ws',banks:['b3'],n:3}},
        fc1:{type:'fc',name:'Flash mezcla',cfg:{banks:['b1','b3'],a:['img'],b:['es','et'],shuf:false},pub:'MULTI2',pubAt:5,parent:null,order:4}};
      db.pub=db.pub||{}; db.pub.fc=db.pub.fc||{}; db.pub.fc.MULTI2={owner:u,name:'Flash mezcla',cfg:{a:['img'],b:['es']},cards:[{es:'rojo'}],imgs:{}};
      me.groups={g1:{name:'7A',createdAt:1}};
      localStorage.setItem('vdmDemoDB',JSON.stringify(db)); }""", [PNG])
OLD_FMT = "async()=>{const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;for(let i=0;i<50;i++){const m=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');if(((m.teachers||{})[u]||{}).mig14)break;await new Promise(r=>setTimeout(r,120));}const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const me=db.teachers[u];me.mig14={ok:false,off:true,undoAt:1};localStorage.setItem('vdmDemoDB',JSON.stringify(db));}"      # las pruebas de la Fase 11 comprueban el formato v0.33 (menú Biblioteca · Actividades · Ejercicios)
def login(page):
    page.goto(URL); page.wait_for_selector("#goTeacher"); page.click("#goTeacher"); page.wait_for_selector("#sDash.on")
    seed(page); page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(700)   # 3A (E7): pantallas nuevas; lo exclusivo de la v0.33, al final con OLD_FMT
def vis(page, sel):
    try: return page.locator(sel).first.is_visible()
    except Exception: return False
def nav(page, k):
    if k in ("vlib", "cl", "banks", "vid") and not page.locator(f"[data-nav={k}]:visible").count() and page.locator("[data-nav=mat]:visible").count(): page.locator("[data-nav=mat]:visible").first.click(); page.wait_for_timeout(300)      # v0.44-b1 (R4): en el móvil están dentro de «Material»
    if page.locator(f"[data-nav={k}]:visible").count(): page.locator(f"[data-nav={k}]:visible").first.click()
    else:
        page.locator("[data-nav=more]:visible").first.click(); page.wait_for_timeout(250)
        page.locator("#menu button[data-i]", has_text={"pz": "Ejercicios", "settings": "Ajustes", "class": "Clase", "vid": "Vídeos", "games": "Partidas", "banks": "Sets"}[k]).first.click()
    page.wait_for_timeout(450)
def hsets(page): return me(page).get("sets") or {}
def set14(page, name): return next((k for k, h in hsets(page).items() if (h.get("titulo") or h.get("name")) == name), None)
def qs14(page, sid): return sorted((me(page).get("setq") or {}).get(sid, {}).values(), key=lambda q: q.get("pos", 0))
def item(page, name): return page.locator("#vlPane [data-k]", has_text=name).first
def tree(page, fid, mobile):
    if mobile: page.click("#vlTreeBtn"); page.wait_for_timeout(200)
    page.locator(f"#vlTree [data-go='{fid}']").click(); page.wait_for_timeout(300)
def ctx(page, loc, mobile):
    if mobile: loc.dispatch_event("contextmenu")
    else: loc.click(button="right")
    page.wait_for_timeout(250)

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        ctxb = b.new_context(viewport={"width": 390, "height": 780} if mobile else {"width": 1280, "height": 800}, has_touch=mobile, is_mobile=mobile, accept_downloads=True)
        page = ctxb.new_page()
        page.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        page.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text else None)
        page.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        login(page)
        # ---------- A. menú (14.0: Flashcards · Sets · Favoritos) ----------
        nav_txt = page.inner_text("#side") if not mobile else page.inner_text("#bnav") + "\n" + page.inner_text("#mtabs")
        ok(tag + " A1 menú: Flashcards y Sets (sin «Mis juegos» ni «Sets (antiguo)»)", "Flashcards" in nav_txt and "Sets" in nav_txt and "Mis juegos" not in nav_txt and "antiguo" not in nav_txt, nav_txt)
        if not mobile: ok(tag + " A2 Favoritos en el menú lateral (Ejercicios ya no: sus plantillas están en Sets)", page.locator("#side [data-nav=fav]").count() == 1 and page.locator("#side [data-nav=pz]:visible").count() == 0)
        else:
            page.locator("[data-nav=more]:visible").first.click(); page.wait_for_timeout(250)
            ok(tag + " A2 Clase y Ajustes en «Más»", all(x in page.inner_text("#menu") for x in ("Clase", "Ajustes")), page.inner_text("#menu")); page.keyboard.press("Escape"); page.wait_for_timeout(150)
        # ---------- B. migración: actividades sin palabras y flashcards de varias actividades ----------
        ok(tag + " B1 aviso: 2 actividades con palabras", vis(page, "#vlMigB") and "2 actividades" in page.inner_text("#vlBanner"), page.inner_text("#vlBanner"))
        page.click("#vlMigB"); page.wait_for_selector("#vlMigGo")
        with page.expect_download(): page.click("#vlMigBk")
        page.wait_for_timeout(300); page.click("#vlMigGo"); page.wait_for_timeout(1500)
        rep = page.inner_text("#mbox")
        ok(tag + " B2 informe: «Capitales» sin palabras no crea set; flashcard de varias actividades → set nuevo", "Capitales" in rep and "Flash mezcla" in rep and "2 sets" in rep, rep[:400])
        page.locator("#mbox [data-close]").last.click(); page.wait_for_timeout(400)
        ok(tag + " B3 no hay set «Capitales»", sid_by(page, "Capitales") is None)
        sfm = sid_by(page, "Flash mezcla"); smx = sets(page).get(sfm, {})
        cfm = vl(page).get("c", {}).get(sfm, {})
        ok(tag + " B4 set «Flash mezcla»: palabras de las dos actividades sin repetir (perro una vez), código MULTI2, caras", sfm and len(cfm) == 8 and smx.get("pub") == "MULTI2" and smx.get("fc", {}).get("front") == ["img"], (len(cfm), smx.get("pub")))
        ok(tag + " B5 la flashcard antigua queda marcada (vl)", me(page)["library"]["fc1"].get("vl") == sfm)
        ok(tag + " B6 sin aviso pendiente", not vis(page, "#vlMigB"))
        # ---------- C. crear un set desde Flashcards (antes «actividad desde la Biblioteca») ----------
        s1 = sid_by(page, "Vocabulario 7"); u1 = next(k for k, f in vl(page)["f"].items() if f["name"] == "Unidad 1")
        tree(page, u1, mobile)
        ctx(page, item(page, "Vocabulario 7"), mobile)
        ok(tag + " C1 menú contextual del set: «Crear set con estas palabras»", "Crear set" in page.inner_text("#menu"), page.inner_text("#menu"))
        page.locator("#menu button[data-i]", has_text="Crear set").click(); page.wait_for_selector("#naName")
        ok(tag + " C2 ventana con el set marcado y el nombre puesto", page.input_value("#naName") == "Vocabulario 7" and page.locator(f"[data-vp='{s1}']").is_checked())
        page.fill("#naName", "Juego vocabulario"); page.click("#naOk"); page.wait_for_timeout(1500)
        bj = set14(page, "Juego vocabulario"); Q = qs14(page, bj) if bj else []
        ok(tag + " C3 set creado y abierto en el editor del set", bj and vis(page, "#pSetEd") and "Juego vocabulario" in page.inner_text("#pSetEd"))
        w0 = next((q for q in Q if (q.get("palabra") or {}).get("es") == "camión"), {}); w2 = next((q for q in Q if (q.get("palabra") or {}).get("es") == "lápiz"), {})
        P0, P2 = w0.get("palabra") or {}, w2.get("palabra") or {}
        ok(tag + " C4 palabras copiadas (🎲): artículo, estonio, inglés, imagen, pista y tiempo; sílabas manuales", len(Q) == 6 and P0.get("art") == "el" and P0.get("et") == "veoauto" and P0.get("en") == "truck" and (w0.get("media") or {}).get("img") == "im0" and P0.get("hint") == "pista" and w0.get("tiempo") == 12 and P2.get("syl") == "lá-[piz]", (w0, w2))
        h = hsets(page).get(bj, {})
        ok(tag + " C5 el set nuevo tiene 6 palabras y 0 preguntas", h.get("nw") == 6 and h.get("nq") == 0, h)
        ok(tag + " C6 el editor lista las 6 palabras", page.locator("#seList .serow").count() == 6)
        page.locator("#seSide [data-se=impfc]").click(); page.wait_for_selector("#ifT")
        sc = sid_by(page, "Colores"); page.locator(f"[data-vp='{sc}']").check(); page.wait_for_timeout(200); page.click("#ifOk"); page.wait_for_timeout(1500)
        Q = qs14(page, bj)
        ok(tag + " C7 «Importar de 🃏 Flashcards» añade las nuevas (rojo, azul) y omite la repetida (perro)", len(Q) == 8 and sum(1 for q in Q if (q.get("palabra") or {}).get("es") == "perro") == 1, len(Q))
        page.locator("#seSide [data-se=assign]").click(); page.wait_for_timeout(900); os.environ.get("SHOT") and page.screenshot(path="/tmp/c8.png")
        mt = page.locator("#modal.on").inner_text() if vis(page, "#modal.on") else ""
        ok(tag + " C8 📝 Asignar: deberes rápidos con el set ya puesto", "Mandar como deberes" in mt and "Juego vocabulario" in mt, mt[:200])
        page.locator("#mbox [data-close]").last.click(); page.wait_for_timeout(200)
        page.locator("#pSetEd [data-se=back]").click(); page.wait_for_timeout(500)
        # ---------- D. Sets, Partidas › Guardadas y Vídeos › Enlaces (antes las tres pestañas de Actividades) ----------
        ok(tag + " D1 Sets en una sola lista con filtro Todos · Sets · Plantillas", vis(page, "#bKind") and page.locator("#bKind [data-skind]").count() == 3)
        ok(tag + " D2 títulos: «Sets», «+ Nuevo set»", "Sets" in page.inner_text("#pList") and "Nuevo set" in page.inner_text("#bNew"), page.inner_text("#bNew"))
        page.click("#bNew"); page.wait_for_selector("#nsTitle"); page.locator("[data-nsf=flash]").click(); page.wait_for_timeout(250)
        page.locator(f"[data-vp='{s1}']").check(); page.locator(f"[data-vp='{sc}']").check(); page.wait_for_timeout(250)
        page.fill("#nsTitle", "Mezcla"); bf1 = "bf1"; page.select_option("#nsFold", bf1); page.click("#nsGo"); page.wait_for_timeout(1500)
        bm = set14(page, "Mezcla")
        ok(tag + " D3 «Crear set» desde dos sets de Flashcards y en una carpeta", bm and hsets(page)[bm].get("carpeta") == bf1 and len(qs14(page, bm)) == 8, (bm, len(qs14(page, bm)) if bm else 0))
        if vis(page, "#pSetEd [data-se=back]"): page.locator("#pSetEd [data-se=back]").click(); page.wait_for_timeout(400)
        nav(page, "games"); page.locator("[data-vsub=saved]:visible").first.click(); page.wait_for_timeout(500)
        txt = page.inner_text("#lList")
        ok(tag + " D4 📡 Partidas › Guardadas: las dos guardadas (también la de la carpeta «Juegos»), sin enlaces ni plantillas", "Classic 7.º" in txt and "Ruleta tildes" in txt and "recreo" not in txt and "Sopa" not in txt, txt[:200])
        ok(tag + " D5 Guardadas: botones ▶ y 📝", page.locator("#lList [data-lact]").count() == 2 and page.locator("#lList [data-lacthw]").count() == 2)
        page.locator("#lList [data-lmore]").first.click(); page.wait_for_timeout(200)
        ok(tag + " D6 menú de una guardada sin «Mover»", "Mover" not in page.inner_text("#menu") and "deberes" in page.inner_text("#menu").lower()); page.keyboard.press("Escape")
        page.locator("#lList [data-lacthw]").first.click(); page.wait_for_timeout(800)
        ok(tag + " D7 📝 abre el formulario de deberes con su set", vis(page, "#hfGo") and page.locator("[data-fbank=b1]").is_checked())
        page.click("#hfCancel"); page.wait_for_timeout(300)
        nav(page, "vid"); page.locator("[data-vidsub=links]").click(); page.wait_for_timeout(500)
        txt = page.inner_text("#lList")
        ok(tag + " D8 🎬 Vídeos › Enlaces: carpeta Escape Rooms y el enlace suelto; sin «Juegos», guardadas, plantillas ni flashcards", "Escape Rooms" in txt and "Wordwall" in txt and "Juegos" not in txt and "Classic" not in txt and "Sopa" not in txt and "Flash" not in txt, txt[:200])
        page.locator("#lList [data-lopen=ger]").first.click(); page.wait_for_timeout(300)
        ok(tag + " D9 dentro de la carpeta: solo el enlace (la guardada no sale)", "recreo" in page.inner_text("#lList") and "Classic" not in page.inner_text("#lList") and "Escape Rooms" in page.inner_text("#lCrumbs"))
        page.locator("#lCrumbs [data-crumb='']").click(); page.wait_for_timeout(300)
        page.locator("#lList [data-lmore=ger]").click(); page.wait_for_timeout(200); page.locator("#menu button[data-i]", has_text="Borrar").click(); page.wait_for_selector("#mOk"); page.click("#mOk"); page.wait_for_timeout(900)
        L = me(page)["library"]
        ok(tag + " D10 borrar la carpeta: el enlace va a la papelera y la guardada pasa a la raíz", "ger" not in L and "lk1" not in L and "act1" in L and L["act1"].get("parent") is None)
        page.locator("[data-vidsub=vid]").click(); page.wait_for_timeout(300)
        # ---------- E. plantillas (antes Ejercicios): en Sets, filtro «Plantillas» ----------
        nav(page, "banks"); page.wait_for_timeout(300)
        if page.locator("[data-bcrumb='']").count() and vis(page, "[data-bcrumb='']"): page.locator("[data-bcrumb='']").first.click(); page.wait_for_timeout(300)
        page.locator("#bKind [data-skind=tpl]").click(); page.wait_for_timeout(300)
        ok(tag + " E1 Sets › Plantillas: la sopa de letras, y ➕ Crear set ofrece 🧩 Plantilla", "Sopa de colores" in page.inner_text("#bList") and (vis(page, "#bNew") or vis(page, "[data-nav=create]:visible")), page.inner_text("#bList")[:200])
        page.locator("#bKind [data-skind=all]").click(); page.wait_for_timeout(200)
        # ---------- F. flashcards «solo audio» ----------
        nav(page, "vlib"); page.locator("#vlPath [data-go='']").click(); page.wait_for_timeout(300)
        page.evaluate("(id)=>VL._state()", s1)
        tree(page, u1, mobile)
        if mobile: item(page, "Vocabulario 7").tap()
        else: item(page, "Vocabulario 7").dblclick()
        page.wait_for_timeout(800)
        page.click("#vlEdMore"); page.wait_for_timeout(200); page.locator("#menu button[data-i]").first.click(); page.wait_for_selector("#vlFOk")      # 14A: ⚙ caras de las flashcards, en ⋯
        ok(tag + " F1 ajustes de flashcards con columna «🔊 Solo audio»", "Solo audio" in page.inner_text("#mbox") and page.locator("[data-side=a]").count() == 3)
        page.locator("[data-side=a][value=es]").check(); page.wait_for_timeout(100)
        ok(tag + " F2 marcar «solo audio» desmarca la misma columna en las otras", not page.locator("[data-side=f][value=es]").is_checked())
        page.click("#vlFOk"); page.wait_for_timeout(600)
        fc = sets(page)[s1]["fc"]
        ok(tag + " F3 guardado: audio = español, fuera de «se ve siempre»", fc.get("audio") == ["es"] and "es" not in fc.get("front", []), fc)
        page.evaluate("window.__said=[]; speechSynthesis.speak=u=>window.__said.push(u.text); speechSynthesis.cancel=()=>{}")
        page.click("#vlEdFc"); page.wait_for_timeout(900)
        front = page.inner_text(".vffront")
        ok(tag + " F4 visor: altavoz grande sin el texto", page.locator(".vffront .vfsay.big").count() == 1 and "camión" not in front, front)
        ok(tag + " F5 suena solo al llegar a la ficha", "el camión" in page.evaluate("window.__said"), page.evaluate("window.__said"))
        if mobile: page.locator("#vfCard").tap()
        else: page.keyboard.press(" ")
        page.wait_for_timeout(300)
        ok(tag + " F6 al tocar aparece el texto", "el camión" in page.inner_text("#vfCard"))
        page.click("#vfNext"); page.wait_for_timeout(300)
        ok(tag + " F7 la siguiente suena sola", "el árbol" in page.evaluate("window.__said"))
        page.click("#vfX"); page.wait_for_timeout(500)
        code = page.evaluate("(id)=>VL.publish(id)", s1); page.wait_for_timeout(500)
        pub = page.evaluate(DBJ)["pub"]["fc"].get(code, {})
        ok(tag + " F8 publicado con «solo audio»", pub.get("cfg", {}).get("audio") == ["es"])
        page.evaluate("()=>{ const e=document.getElementById('vlEdBack'); if(e) e.click(); }"); page.wait_for_timeout(300)
        # ---------- G. deberes: atajos de cierre, objetivo en %, explicación al acertar ----------
        page.evaluate("HW.create({banks:['b1'], types:['qpick']})"); page.wait_for_selector("#hfGo"); page.wait_for_timeout(300)
        ok(tag + " G1 atajos de cierre +1 día / +1 semana / +2 semanas", page.locator("[data-fdue]").count() == 3)
        page.click("[data-fdue='7']"); page.wait_for_timeout(200)
        due = page.evaluate("(()=>{const d=new Date(document.getElementById('hfDue').value);return [d.getHours(),d.getMinutes(),Math.round((d-Date.now())/864e5)]})()")
        ok(tag + " G2 +1 semana = dentro de 7 días a las 23:59", due[0] == 23 and due[1] == 59 and 6 <= due[2] <= 8, due)
        page.click("[data-fgm=p]"); page.wait_for_timeout(200)
        ok(tag + " G3 objetivo en %: campos de porcentaje y de nº de respuestas", vis(page, "#hfGp") and vis(page, "#hfGoal"))
        page.fill("#hfGp", "80"); page.fill("#hfGoal", "5")
        if not page.locator("#pHw .chip.on").count(): page.locator("#pHw .chip").first.click(); page.wait_for_timeout(100)
        page.fill("#hfTitle", "HP80"); page.click("#hfGo"); page.wait_for_timeout(1600)
        db = page.evaluate(DBJ); hid, hw = [(k, h) for k, h in (db.get("hw") or {}).items() if h["title"] == "HP80"][-1]
        hl = [x for g in (db.get("hwl") or {}).values() for gg in g.values() for k, x in gg.items() if k == hid]
        ok(tag + " G4 deberes con gp=80 y goal=5 (también en la lista ligera)", hw.get("gp") == 80 and hw.get("goal") == 5 and hl and hl[0].get("gp") == 80, (hw.get("gp"), hw.get("goal")))
        ok(tag + " G5 el detalle dice «80 % en las últimas 5»", "80 % en las últimas 5" in page.inner_text("#pHw"))
        # alumno
        page.evaluate("""()=>{ const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB'));
          db.uidmap=db.uidmap||{}; db.uidmap[u]={sid:'s1',v:1}; db.students=db.students||{}; db.students.s1={n:'Ana',u:'ana',v:1,t:u,grp:'g1'};
          localStorage.setItem('vdmDemoDB',JSON.stringify(db)); const us=JSON.parse(sessionStorage.getItem('vdmDemoUser')); us.stu=true; us.anon=true; sessionStorage.setItem('vdmDemoUser',JSON.stringify(us)); }""")
        page.reload(); page.wait_for_timeout(2000)
        page.evaluate("(id)=>HW.openPlay(id)", hid); page.wait_for_selector("#hwBox .opt, #hwBox [data-vqo]", timeout=8000); page.wait_for_timeout(300)
        ok(tag + " G6 el alumno ve el objetivo en %", "/ 80 %" in page.inner_text("#hwTop"), page.inner_text("#hwTop"))
        def answer(right):
            page.wait_for_function("(()=>{const h=HW._test.play(); return h && h.q && !h.busy && !document.querySelector('#gChest.on')})()", timeout=10000); page.wait_for_timeout(150)
            q = page.evaluate("(()=>{const h=HW._test.play(); return h&&h.q?JSON.parse(JSON.stringify(h.q)):null})()")
            if q.get("t") == "vq":                    # 14D: las preguntas propias van con la pieza común (js/vq.js)
                opts = q["I"]["opts"]; good = [i for i, o in enumerate(opts) if o.get("ok")]; idx = good[0] if right else next(i for i in range(len(opts)) if i not in good)
                page.locator(f"#hwBox [data-vqo='{idx}']").first.click(); page.wait_for_timeout(500); return q
            idx = q["a"] if right else (q["a"] + 1) % max(2, len(q.get("o") or []))
            page.locator(f"#hwBox .opt[data-o='{idx}']:not([disabled])").first.click(); page.wait_for_timeout(500)
            return q
        q = answer(False)
        ok(tag + " G7 fallo: solución con la explicación 💡", vis(page, "#hwNext") and "💡" in page.inner_text("#hwFb"))
        page.click("#hwNext"); page.wait_for_timeout(400)
        q = answer(True)
        ok(tag + " G8 acierto con explicación: también se enseña (y «Siguiente»)", vis(page, "#hwNext") and "💡" in page.inner_text("#hwFb") and "Correcto" in page.inner_text("#hwFb"), page.inner_text("#hwFb")[:120])
        page.click("#hwNext"); page.wait_for_timeout(400)
        for i in range(2): answer(True); page.click("#hwNext") if vis(page, "#hwNext") else None; page.wait_for_timeout(400)
        r = page.evaluate(DBJ)["hwres"][hid]["s1"]
        ok(tag + " G9 4 respuestas (1 fallo): aún no hecho", not r.get("done"), r)
        answer(True); page.wait_for_timeout(600)
        r = page.evaluate(DBJ)["hwres"][hid]["s1"]
        ok(tag + " G10 5.ª respuesta: 4/5 = 80 % → hecho", r.get("done") is True, r)
        page.click("#hwNext") if vis(page, "#hwNext") else None; page.wait_for_timeout(500)
        ok(tag + " G11 aviso de «hechos» con el %", "80 %" in page.inner_text("#gChest"), page.inner_text("#gChest")[:150])
        page.click("#hdOut") if vis(page, "#hdOut") else None; page.wait_for_timeout(600)
        ok(tag + " G12 Mis deberes: «✔ … % / 80 %»", "/ 80 %" in page.inner_text("body"))
        # ---------- O. lo exclusivo de la v0.33 (formato antiguo, tras ↩ Deshacer): menú y pestañas de Actividades, Ejercicios ----------
        page2 = ctxb.new_page(); page2.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        page2.goto(URL); page2.wait_for_selector("#goTeacher"); page2.click("#goTeacher"); page2.wait_for_selector("#sDash.on")
        seed(page2); page2.evaluate(OLD_FMT); page2.reload(); page2.wait_for_selector("#sDash.on"); page2.wait_for_timeout(1200)
        try: page2.wait_for_function("(()=>{const e=document.querySelector(%s);return e&&/Actividades/.test(e.innerText)})()" % ("'#side'" if not mobile else "'#bnav'"), timeout=8000)
        except Exception: pass
        nt = page2.inner_text("#side") if not mobile else page2.inner_text("#bnav")
        ok(tag + " O1 v0.33: menú Biblioteca y Actividades", "Biblioteca" in nt and "Actividades" in nt, nt)
        nav(page2, "banks"); page2.wait_for_timeout(300)
        ok(tag + " O2 v0.33: Actividades con tres pestañas y «+ Nueva actividad»", vis(page2, "#aTabsL") and page2.locator("#aTabsL [data-asub]").count() == 3 and "Nueva actividad" in page2.inner_text("#bNew"))
        nav(page2, "pz")
        ok(tag + " O3 v0.33: Ejercicios con la sopa de letras", "Sopa de colores" in page2.inner_text("#lList") and vis(page2, "#lNewPz"))
        page2.close()
        b.close()

if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    if which in ("d", "all"): run(False)
    if which in ("m", "all"): run(True)
    print(sum(1 for _, c in res if c), "correctas,", sum(1 for _, c in res if not c), "fallos"); print("ERRORES:", errs[:8])
