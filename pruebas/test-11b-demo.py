"""Fase 11B · Biblioteca. Pruebas en modo demo (FIREBASE_CONFIG = null servido en http://localhost:8765/).
   python3 test-11b-demo.py [d|m|all]   (d = escritorio 1280 px, m = móvil 390 px táctil)   3A (E7): reescrita sobre las pantallas nuevas (🃏 Flashcards: editor sin ventana previa, ⋯ del editor, ▸ en la fila); lo exclusivo de la v0.33 (menú Biblioteca · Actividades · Ejercicios), al final con OLD_FMT (O).
"""
import sys, json, os, io, csv, tempfile, time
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
def seed(page):
    page.evaluate("""([png])=>{
      const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');
      const T=db.teachers=db.teachers||{}; const me=T[u]=T[u]||{};
      const words=[['camión','el','veoauto','truck'],['árbol','el','puu','tree'],['lápiz','el','pliiats',''],['canción','la','laul',''],['mesa','la','laud','table'],['perro','el','koer','dog']];
      me.images={}; me.imgdata={};
      me.bankfolders={bf1:{name:'Unidad 1',parent:'',order:0},bf2:{name:'Cuerpo',parent:'bf1',order:0}};
      me.banks={b1:{name:'Vocabulario 7',cat:'',n:9,nw:6,nq:3,createdAt:1,updatedAt:1,folder:'bf2'}, b2:{name:'Capitales',cat:'',n:2,nw:0,nq:2,createdAt:2,updatedAt:2,folder:''}};
      me.cards={b1:{},b2:{}};
      words.forEach((w,i)=>{ const id='im'+i; me.images[id]={name:w[0],key:w[0].normalize('NFD').replace(/[\\u0300-\\u036f]/g,''),w:1,h:1,size:10,createdAt:1}; me.imgdata[id]=png;
        me.cards.b1['w'+i]={type:'word',es:w[0],art:w[1],et:w[2],en:w[3],img:id,pos:i,hint:i===0?'pista':''}; });
      me.cards.b1.w2.syl='lá-[piz]'; me.cards.b1.w2.sylM=true;
      [['¿Capital de España?','Madrid','Lisboa','Roma','París'],['¿2+2?','4','3','5','6'],['¿Idioma de Brasil?','Portugués','Español','Francés','Inglés']].forEach((q,i)=>{ me.cards.b1['q'+i]={type:'q',q:q[0],a:q[1],w1:q[2],w2:q[3],w3:q[4],pos:20+i}; });
      me.cards.b2={q0:{type:'q',q:'Francia',a:'París',pos:0},q1:{type:'q',q:'Italia',a:'Roma',pos:1}};
      me.library={fc1:{type:'fc',name:'Flash Vocabulario',cfg:{banks:['b1'],a:['img'],b:['es','et','say'],shuf:false},pub:'ABCDEF',pubAt:5,parent:null,order:0}};
      db.pub=db.pub||{}; db.pub.fc=db.pub.fc||{}; db.pub.fc.ABCDEF={owner:u,name:'Flash Vocabulario',cfg:{a:['img'],b:['es']},cards:[{es:'perro',art:'el'}],imgs:{}};
      me.groups={g1:{name:'7A',createdAt:1}};
      localStorage.setItem('vdmDemoDB',JSON.stringify(db)); }""", [PNG])
OLD_FMT = "async()=>{const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;for(let i=0;i<50;i++){const m=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');if(((m.teachers||{})[u]||{}).mig14)break;await new Promise(r=>setTimeout(r,120));}const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const me=db.teachers[u];me.mig14={ok:false,off:true,undoAt:1};localStorage.setItem('vdmDemoDB',JSON.stringify(db));}"      # las pruebas de la Fase 11 comprueban el formato v0.33 (menú Biblioteca · Actividades · Ejercicios)
def login(page, fresh=True):
    page.goto(URL); page.wait_for_selector("#goTeacher"); page.click("#goTeacher"); page.wait_for_selector("#sDash.on")
    if fresh: seed(page)          # 3A (E7): pantallas nuevas (menú Flashcards · Sets · Favoritos); lo exclusivo de la v0.33, al final con OLD_FMT
    page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(700)
def vis(page, sel):
    try: return page.locator(sel).first.is_visible()
    except Exception: return False
def nav(page, k):
    if k in ("vlib", "cl", "banks", "vid") and not page.locator(f"[data-nav={k}]:visible").count() and page.locator("[data-nav=mat]:visible").count(): page.locator("[data-nav=mat]:visible").first.click(); page.wait_for_timeout(300)      # v0.44-b1 (R4): en el móvil están dentro de «Material»
    if page.locator(f"[data-nav={k}]:visible").count(): page.locator(f"[data-nav={k}]:visible").first.click()
    else:
        page.locator("[data-nav=more]:visible").first.click(); page.wait_for_timeout(250)
        page.locator("#menu button[data-i]", has_text={"banks": "Sets", "lib": "Mis juegos", "settings": "Ajustes"}[k]).first.click()
    page.wait_for_timeout(400)
def item(page, name): return page.locator("#vlPane [data-k]", has_text=name).first
def sets(page): return vl(page).get("s") or {}
def folders(page): return vl(page).get("f") or {}
def sid_by(page, name): return next((k for k, s in sets(page).items() if s["name"] == name), None)
def fid_by(page, name): return next((k for k, f in folders(page).items() if f["name"] == name), None)
def ed_more(page, label):
    """14A: lo que estaba en la barra del editor antiguo (columnas, seleccionar…) está en ⋯"""
    page.click("#vlEdMore"); page.wait_for_timeout(200); page.locator("#menu button[data-i]", has_text=label).first.click(); page.wait_for_timeout(300)
def new_set(page, name, en=False):
    """3A (E7): «＋ Nuevas flashcards» abre el editor sin ventana (14A): título en el editor; ＋ Idioma añade el inglés"""
    page.click("#vlNewS"); page.wait_for_selector("#vlEdTitle"); page.fill("#vlEdTitle", name); page.wait_for_timeout(1000)
    if en: page.click("#vlEdLAdd"); page.wait_for_timeout(1000)
def modal_name(page, name):
    page.wait_for_selector("#vlNm"); page.fill("#vlNm", name); page.click("#vlNmOk"); page.wait_for_timeout(500)

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 780} if mobile else {"width": 1280, "height": 800}, has_touch=mobile, is_mobile=mobile, accept_downloads=True)
        page = ctx.new_page()
        page.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        page.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text else None)
        page.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        login(page)
        # ---------- A. menú ----------
        ok(tag + " A1 🃏 Flashcards (la Biblioteca) es la sección inicial", vis(page, "#pVlib") and "on" in (page.locator("[data-nav=vlib]:visible").first.get_attribute("class") or ""))
        if not mobile:
            ok(tag + " A2 menú lateral: Flashcards, Sets, Favoritos (14.0)", all(page.locator(f"#side [data-nav={k}]").count() for k in ("vlib", "banks", "fav")) and "Flashcards" in page.inner_text("#side") and "Sets" in page.inner_text("#side"), page.inner_text("#side")[:200])
        else:
            ok(tag + " A2 barra del móvil con Flashcards", "Flashcards" in page.inner_text("body"))
        # ---------- B. migración ----------
        ok(tag + " B1 aviso de migración (1 actividad con palabras; 11C)", vis(page, "#vlMigB") and "1 actividades con palabras" in page.inner_text("#vlBanner"), page.inner_text("#vlBanner"))
        page.click("#vlMigB"); page.wait_for_selector("#vlMigGo")
        ok(tag + " B2 «Migrar» bloqueado hasta descargar la copia", page.locator("#vlMigGo").is_disabled())
        with page.expect_download() as dl: page.click("#vlMigBk")
        d = dl.value; path = d.path(); full = json.load(open(path))
        ok(tag + " B3 copia completa descargada (JSON con banks, cards e imgdata)", full.get("format") == "vdmanager-full" and "banks" in full["data"] and "imgdata" in full["data"], list(full.get("data", {}).keys())[:6])
        page.wait_for_timeout(300)
        ok(tag + " B4 tras la copia, «Migrar» se activa", not page.locator("#vlMigGo").is_disabled())
        page.click("#vlMigGo"); page.wait_for_timeout(1500)
        rep = page.inner_text("#mbox")
        ok(tag + " B5 informe: 2 sets y 6 fichas, preguntas para la 11C, flashcard con código", "1 sets y 6 palabras" in rep and "Capitales (2)" in rep and "Vocabulario 7 (3)" in rep and "Flash Vocabulario" in rep, rep[:300])
        page.locator("#mbox [data-close]").last.click(); page.wait_for_timeout(400)
        S = sets(page); F = folders(page); s1 = sid_by(page, "Vocabulario 7")
        ok(tag + " B6 carpetas copiadas con su jerarquía", fid_by(page, "Cuerpo") and F[fid_by(page, "Cuerpo")]["parent"] == fid_by(page, "Unidad 1"))
        st = S.get(s1, {})
        ok(tag + " B7 set en su carpeta, columnas Imagen·Español·Estonio·Inglés (sin Ruso)", st.get("folder") == fid_by(page, "Cuerpo") and [c["id"] for c in st.get("cols", [])] == ["img", "es", "et", "en"], st.get("cols"))
        cards = vl(page).get("c", {}).get(s1, {})
        ok(tag + " B8 6 fichas de palabra, claves conservadas, artículo, sílabas manuales, imagen y extra", sorted(cards) == ["w0", "w1", "w2", "w3", "w4", "w5"] and cards["w0"]["a"]["es"] == "el" and cards["w2"]["sy"]["es"] == "lá-[piz]" and cards["w0"]["img"] == "im0" and cards["w0"].get("ex", {}).get("hint") == "pista", cards.get("w0"))
        ok(tag + " B9 la flashcard antigua pasa al set con su código ABCDEF", st.get("pub") == "ABCDEF" and st.get("fc", {}).get("front") == ["img"], st.get("fc"))
        m0 = me(page)
        ok(tag + " B10 los datos antiguos siguen intactos (sets, fichas, biblioteca)", "b1" in m0["banks"] and "q0" in m0["cards"]["b1"] and "fc1" in m0["library"])
        ok(tag + " B11 actividad sin palabras: no crea set (11C)", sid_by(page, "Capitales") is None)
        new_set(page, "Capitales"); page.click("#vlEdBack"); page.wait_for_timeout(400)
        ok(tag + " B12 el aviso desaparece", not vis(page, "#vlMigB"))
        page.click("#vlMore"); page.wait_for_timeout(200); page.locator("#menu button[data-i]", has_text="Copiar palabras").first.click(); page.wait_for_timeout(400)
        ok(tag + " B13 volver a migrar: «ya está todo»", "ya están" in page.inner_text("#mbox")); page.locator("#mbox [data-close]").last.click(); page.wait_for_timeout(200)
        # ---------- C. navegación tipo explorador ----------
        if mobile:
            page.click("#vlTreeBtn"); page.wait_for_timeout(200)
            ok(tag + " C0 cajón del árbol en móvil", vis(page, "#vlTree"))
            page.locator("#vlTree [data-go]", has_text="Unidad 1").first.click(); page.wait_for_timeout(400)
            ok(tag + " C1 tocar una carpeta del árbol la abre y cierra el cajón", "Unidad 1" in page.inner_text("#vlPath") and not vis(page, "#vlTree"))
            item(page, "Cuerpo").tap(); page.wait_for_timeout(400)
            ok(tag + " C2 tocar una carpeta la abre (un toque)", "Cuerpo" in page.inner_text("#vlPath"))
        else:
            ok(tag + " C0 árbol con Unidad 1", page.locator("#vlTree [data-go]", has_text="Unidad 1").count() == 1)
            item(page, "Unidad 1").dblclick(); page.wait_for_timeout(400)
            ok(tag + " C1 doble clic abre la carpeta y la ruta la muestra", "Unidad 1" in page.inner_text("#vlPath"))
            item(page, "Cuerpo").click(); page.wait_for_timeout(150); page.keyboard.press("Enter"); page.wait_for_timeout(400)
            ok(tag + " C2 clic + Intro abre la carpeta", "Cuerpo" in page.inner_text("#vlPath") and page.locator("#vlPane [data-k]", has_text="Vocabulario 7").count() == 1)
        page.go_back(); page.wait_for_timeout(400)                       # v0.42-b1.2: ← → pasan a la carpeta de al lado; el historial es el del navegador
        ok(tag + " C3 «Atrás» del navegador vuelve a Unidad 1", page.locator("#vlPath .crumb.on").inner_text().strip() == "Unidad 1")
        page.go_forward(); page.wait_for_timeout(400)
        ok(tag + " C4 «Adelante» vuelve a Cuerpo", page.locator("#vlPath .crumb.on").inner_text().strip() == "Cuerpo")
        page.click("#vlUp"); page.wait_for_timeout(300)
        ok(tag + " C5 ↑ sube a Unidad 1", page.locator("#vlPath .crumb.on").inner_text().strip() == "Unidad 1")
        page.locator("#vlPath [data-go='']").click(); page.wait_for_timeout(300)
        ok(tag + " C6 la ruta clicable vuelve a la raíz", page.locator("#vlPane [data-k]", has_text="Unidad 1").count() == 1 and page.locator("#vlPane [data-k]", has_text="Capitales").count() == 1)
        if not mobile:
            page.keyboard.press("Alt+ArrowLeft"); page.wait_for_timeout(300)
            ok(tag + " C7 Alt+← en la raíz no lleva a ningún sitio (v0.42-b1.2: pasa a la carpeta de al lado)", page.locator("#vlPath .crumb.on").inner_text().strip().endswith("Flashcards")); item(page, "Unidad 1").dblclick(); page.wait_for_timeout(400)
            page.locator("#vlPane").click(position={"x": 5, "y": 300}); page.keyboard.press("Backspace"); page.wait_for_timeout(300)
            ok(tag + " C8 Retroceso sube a la raíz", page.locator("#vlPath .crumb.on").inner_text().strip().endswith("Flashcards"), page.locator("#vlPath .crumb.on").inner_text())
        # ---------- D. crear carpeta y set, editor ----------
        page.click("#vlNewF"); modal_name(page, "Unidad 2")
        ok(tag + " D1 nueva carpeta", fid_by(page, "Unidad 2") is not None)
        u2 = fid_by(page, "Unidad 2")
        if mobile: item(page, "Unidad 2").tap()
        else: item(page, "Unidad 2").dblclick()
        page.wait_for_timeout(400)
        new_set(page, "Animales", en=True)
        sa = sid_by(page, "Animales")
        ok(tag + " D2 nuevo set con Imagen·Español·Estonio·Inglés en Unidad 2, abre el editor", sa and sets(page)[sa]["folder"] == u2 and [c["id"] for c in sets(page)[sa]["cols"]] == ["img", "es", "et", "en"] and vis(page, "#vlEd table"))
        ok(tag + " D3 la ruta muestra el set", "Animales" in page.inner_text("#vlPath"))
        def cell(row, col): return page.locator(f"#vlEd tbody tr").nth(row).locator(f"[data-v={col}]")
        cell(0, "es").fill("perro"); cell(0, "et").fill("koer"); page.wait_for_timeout(150)
        cell(1, "es").fill("gato"); cell(1, "et").fill("kass"); page.wait_for_timeout(150)
        cell(2, "es").fill("casa"); page.wait_for_timeout(150)
        page.locator("#vlEd tbody tr").nth(0).locator("[data-a=es]").select_option("el")
        page.wait_for_timeout(1400)
        cs = vl(page).get("c", {}).get(sa, {})
        ok(tag + " D4 se guarda solo: 3 fichas, artículo e imagen automática", len(cs) == 3 and sets(page)[sa]["n"] == 3 and any(c.get("a", {}).get("es") == "el" and c.get("img") == "im5" for c in cs.values()), cs)
        ok(tag + " D5 siempre hay una fila vacía al final", page.locator("#vlEd tbody tr").count() == 4 and "blank" in (page.locator("#vlEd tbody tr").last.get_attribute("class") or ""))
        page.locator("#vlEd tbody tr[data-id]").nth(2).locator("[data-more]").click(); page.wait_for_timeout(300)          # 14A: las sílabas, en ▸ (fila desplegada)
        ok(tag + " D6 sílabas automáticas como ayuda", "ca" in (page.locator("#vlEd tr.vldet [data-sy=es]").first.get_attribute("placeholder") or ""))
        page.locator("#vlEd tbody tr[data-id]").nth(2).locator("[data-more]").click(); page.wait_for_timeout(200)
        page.click("#vlEdUndo"); page.wait_for_timeout(300)
        ok(tag + " D7 ↶ deshace la última edición", page.locator("#vlEd tbody tr").nth(2).locator("[data-v=es]").input_value() != "casa" or page.locator("#vlEd tbody tr").count() == 3)
        page.click("#vlEdRedo"); page.wait_for_timeout(300)
        ok(tag + " D8 ↷ rehace", page.locator("#vlEd tbody tr").nth(2).locator("[data-v=es]").input_value() == "casa")
        page.click("#vlEdPaste"); page.wait_for_selector("#vlPPt"); page.fill("#vlPPt", "la vaca;lehm;cow\nperro;koer;dog\nel pato;part;duck"); page.wait_for_timeout(200)
        ok(tag + " D9 pegado: 2 nuevas, 1 repetida", "2 fichas nuevas · 1 repetidas" in page.inner_text("#vlPPsum"), page.inner_text("#vlPPsum"))
        page.click("#vlPPok"); page.wait_for_timeout(1200)
        cs = vl(page).get("c", {}).get(sa, {})
        ok(tag + " D10 pegado añadido con artículo separado", len(cs) == 5 and any(c["v"].get("es") == "vaca" and c.get("a", {}).get("es") == "la" and c["v"].get("en") == "cow" for c in cs.values()))
        # columnas
        ed_more(page, "Columnas"); page.wait_for_selector("#vlCL")
        page.click("#vlCAdd"); page.wait_for_timeout(150)
        ok(tag + " D11 añadir columna (Ruso por defecto)", page.locator("#vlCL .vlcolrow").count() == 5 and page.locator("#vlCL [data-lg]").last.input_value() == "ru")
        for _ in range(3): page.click("#vlCAdd"); page.wait_for_timeout(80)
        ok(tag + " D12 máximo 8 columnas", page.locator("#vlCL .vlcolrow").count() == 8 and page.locator("#vlCAdd").is_disabled())
        for _ in range(3): page.locator("#vlCL [data-rm]").last.click(); page.wait_for_timeout(80)
        page.locator("#vlCL [data-lb]").last.fill("Русский")
        page.locator("#vlCL [data-dn='1']").click(); page.wait_for_timeout(100)
        page.click("#vlCOk"); page.wait_for_timeout(900)
        cols = sets(page)[sa]["cols"]
        ok(tag + " D13 columnas guardadas: Ruso añadido y Español bajado un puesto", [c["id"] for c in cols][:3] == ["img", "et", "es"] and cols[-1]["label"] == "Русский" and cols[-1]["lang"] == "ru", [c["id"] for c in cols])
        ok(tag + " D14 el editor muestra la columna nueva (14A: 3.º idioma y siguientes, como desplegables pequeños)", "ru" in page.eval_on_selector_all("#vlEdLx select", "ss => ss.map(s => s.value)"))
        ed_more(page, "Columnas"); page.wait_for_selector("#vlCL"); page.locator("#vlCL [data-rm]").last.click(); page.click("#vlCOk"); page.wait_for_timeout(400)
        ok(tag + " D15 quitar una columna pide confirmación", "Русский" in page.inner_text("#mbox")); page.click("#mOk"); page.wait_for_timeout(900)
        ok(tag + " D16 columna quitada", [c["id"] for c in sets(page)[sa]["cols"]] == ["img", "et", "es", "en"])
        # selección de fichas y copiar a otro set
        ed_more(page, "Seleccionar"); page.locator("#vlEd tbody tr").nth(0).locator("[data-sel]").check(); page.locator("#vlEd tbody tr").nth(1).locator("[data-sel]").check(); page.wait_for_timeout(200)
        ok(tag + " D17 barra de selección con 2 fichas", vis(page, "#vlEdSel.on") and "2 fichas" in page.inner_text("#vlEdSelN"))
        page.click("#vlEdSelCp"); page.wait_for_selector("#vlTo"); page.select_option("#vlTo", sid_by(page, "Capitales")); page.click("#vlToOk"); page.wait_for_timeout(900)
        sc = sid_by(page, "Capitales"); cc = vl(page).get("c", {}).get(sc, {})
        ok(tag + " D18 copiar fichas a otro set (columnas emparejadas por idioma)", len(cc) == 2 and sets(page)[sc]["n"] == 2 and all("es" in c["v"] for c in cc.values()), cc)
        page.click("#vlEdBack"); page.wait_for_timeout(400)
        ok(tag + " D19 ← vuelve a la carpeta del set", vis(page, "#vlPane") and page.locator("#vlPath .crumb.on").inner_text().strip() == "Unidad 2")
        # ---------- E. flashcards a pantalla completa ----------
        s1 = sid_by(page, "Vocabulario 7")
        page.evaluate("(id)=>VL.openFc(id)", sa); page.wait_for_timeout(800)
        ok(tag + " E1 visor a pantalla completa", vis(page, "#sVfc.on #vfCard"))
        front = page.inner_text(".vffront")
        ok(tag + " E2 la ficha enseña imagen y nombre a la vez", page.locator("#vfCard .vfimg img").count() == 1 and "el perro" in front, front)
        ok(tag + " E3 la respuesta está oculta hasta tocar", "Toca para ver" in page.inner_text("#vfCard"))
        if mobile: page.locator("#vfCard").tap()
        else: page.keyboard.press(" ")
        page.wait_for_timeout(300)
        ok(tag + " E4 al tocar aparecen las otras columnas (estonio)", "koer" in page.inner_text("#vfCard") and "el perro" in page.inner_text("#vfCard"))
        ok(tag + " E5 botón 🔊 por columna", page.locator("#vfCard [data-vsay]").count() >= 2)
        if mobile:
            bx = page.locator("#vfCard").bounding_box(); y = bx["y"] + bx["height"] / 2
            page.mouse.move(bx["x"] + bx["width"] - 20, y); page.mouse.down(); page.mouse.move(bx["x"] + 20, y, steps=5); page.mouse.up()
        else: page.keyboard.press("ArrowRight")
        page.wait_for_timeout(300)
        ok(tag + " E6 siguiente (flecha / deslizar)", page.inner_text(".vfcount").startswith("2 /"), page.inner_text(".vfcount"))
        page.click("#vfRevw"); page.wait_for_timeout(200)
        ok(tag + " E7 «repasar» marca y avanza", page.inner_text(".vfcount").startswith("3 /"))
        page.check("#vfOnly"); page.wait_for_timeout(200)
        ok(tag + " E8 «solo las que repaso»", page.inner_text(".vfcount").strip() == "1 / 1")
        page.uncheck("#vfOnly"); page.click("#vfShuf"); page.wait_for_timeout(200)
        ok(tag + " E9 barajar", "on" in (page.get_attribute("#vfShuf", "class") or ""))
        page.click("#vfCols"); page.wait_for_selector("#vfOk"); page.locator("#mbox [data-side=f][value=img]").uncheck(); page.click("#vfOk"); page.wait_for_timeout(300)
        ok(tag + " E10 elegir columnas en el visor (sin imagen)", page.locator("#vfCard .vfimg").count() == 0)
        page.click("#vfX"); page.wait_for_timeout(400)
        ok(tag + " E11 ← vuelve a la Biblioteca", vis(page, "#pVlib"))
        # ajustes del set
        page.evaluate("(id)=>{ VL.render(); }", sa)
        # ---------- F. publicar y abrir como alumno ----------
        code = page.evaluate("(id)=>VL.publish(id)", sa); page.wait_for_timeout(500)
        pub = page.evaluate(DBJ).get("pub", {}).get("fc", {}).get(code, {})
        ok(tag + " F1 publicar: pub/fc/{código} con ver 2, columnas e imágenes", code and pub.get("ver") == 2 and len(pub.get("cards", [])) == 5 and pub.get("imgs") and pub["cfg"]["front"], code)
        m1 = page.evaluate(DBJ)
        p2 = ctx.new_page(); p2.on("pageerror", lambda e: errs.append(tag + " alumno " + str(e)))
        p2.goto(URL + "?fc=" + code); p2.wait_for_timeout(1500)
        ok(tag + " F2 el enlace ?fc= abre el visor nuevo para el alumno", vis(p2, "#sVfc.on #vfCard") and "perro" in p2.inner_text("#vfCard"))
        p2.close()
        p3 = ctx.new_page(); p3.goto(URL + "?fc=ABCDEF"); p3.wait_for_timeout(1500)
        ok(tag + " F3 el código antiguo sigue funcionando", vis(p3, "#sFc.on") and "perro" in p3.inner_text("#fcBox")); p3.close()
        page.bring_to_front()
        # ---------- G. selección, portapapeles, deshacer, papelera ----------
        page.locator("#vlPath [data-go='']").click(); page.wait_for_timeout(300)
        if not mobile:
            item(page, "Unidad 1").click(); item(page, "Capitales").click(modifiers=["Control"]); page.wait_for_timeout(150)
            ok(tag + " G1 Ctrl+clic: 2 seleccionados", "2 seleccionados" in page.inner_text("#vlStatus"))
            item(page, "Unidad 1").click(); item(page, "Capitales").click(modifiers=["Shift"]); page.wait_for_timeout(150)
            n_all = page.locator("#vlPane [data-k]").count()
            ok(tag + " G2 Mayús+clic: rango", f"{n_all} seleccionados" in page.inner_text("#vlStatus"), page.inner_text("#vlStatus"))
            page.keyboard.press("Control+a"); page.wait_for_timeout(150)
            ok(tag + " G3 Ctrl+A", f"{n_all} seleccionados" in page.inner_text("#vlStatus"))
            item(page, "Capitales").click(); page.keyboard.press("Control+c"); page.wait_for_timeout(150)
            item(page, "Unidad 2").dblclick(); page.wait_for_timeout(300); page.keyboard.press("Control+v"); page.wait_for_timeout(900)
            ok(tag + " G4 Ctrl+C / Ctrl+V copia el set con sus fichas", sum(1 for s in sets(page).values() if s["name"] == "Capitales") == 2 and page.locator("#vlPane [data-k]", has_text="Capitales").count() == 1)
            cp = next(k for k, s in sets(page).items() if s["name"] == "Capitales" and s["folder"] == u2)
            ok(tag + " G5 la copia lleva las fichas", len(vl(page).get("c", {}).get(cp, {})) == 2)
            page.keyboard.press("Control+z"); page.wait_for_timeout(700)
            ok(tag + " G6 Ctrl+Z deshace la copia", sum(1 for s in sets(page).values() if s["name"] == "Capitales") == 1 and cp not in vl(page).get("c", {}))
            item(page, "Animales").click(); page.keyboard.press("Control+x"); page.wait_for_timeout(150)
            ok(tag + " G7 cortar marca el elemento", "cut" in (item(page, "Animales").get_attribute("class") or ""))
            page.click("#vlUp"); page.wait_for_timeout(300); page.keyboard.press("Control+v"); page.wait_for_timeout(700)
            ok(tag + " G8 Ctrl+X / Ctrl+V mueve", sets(page)[sa]["folder"] == "")
            page.keyboard.press("Control+z"); page.wait_for_timeout(600)
            ok(tag + " G9 Ctrl+Z deshace el movimiento", sets(page)[sa]["folder"] == u2)
            item(page, "Capitales").click(); page.keyboard.press("F2"); modal_name(page, "Capitales del mundo")
            ok(tag + " G10 F2 renombra", sid_by(page, "Capitales del mundo") == sc)
            page.keyboard.press("Delete"); page.wait_for_selector("#mOk"); page.click("#mOk"); page.wait_for_timeout(800)
            tr = me(page).get("trash", {})
            ok(tag + " G11 Supr → papelera (kind vlib) con las fichas", sc not in sets(page) and any(x.get("kind") == "vlib" and x["name"] == "Capitales del mundo" for x in tr.values()))
            page.click("#vlUndo"); page.wait_for_timeout(800)
            ok(tag + " G12 ↶ restaura el set con sus fichas y vacía la papelera", sc in sets(page) and len(vl(page).get("c", {}).get(sc, {})) == 2 and not any(x.get("kind") == "vlib" for x in me(page).get("trash", {}).values()))
            # arrastrar y soltar
            u1 = fid_by(page, "Unidad 1")
            item(page, "Capitales del mundo").drag_to(page.locator(f"#vlTree [data-drop='{u1}']"))
            page.wait_for_timeout(700)
            ok(tag + " G13 arrastrar a una carpeta del árbol = mover", sets(page)[sc]["folder"] == u1)
            page.click(f"#vlTree [data-go='{u1}']"); page.wait_for_timeout(300)
            page.keyboard.down("Control"); item(page, "Capitales del mundo").drag_to(item(page, "Cuerpo")); page.keyboard.up("Control"); page.wait_for_timeout(800)
            cuerpo = fid_by(page, "Cuerpo")
            ok(tag + " G14 Ctrl + arrastrar = copiar", any(s["name"] == "Capitales del mundo" and s["folder"] == cuerpo for s in sets(page).values()) and sets(page)[sc]["folder"] == u1)
            page.keyboard.press("Control+z"); page.wait_for_timeout(600)
            # carpeta dentro de sí misma
            page.locator("#vlPath [data-go='']").click(); page.wait_for_timeout(300)
            item(page, "Unidad 1").drag_to(page.locator(f"#vlTree [data-drop='{cuerpo}']")); page.wait_for_timeout(500)
            ok(tag + " G15 una carpeta no se suelta dentro de sí misma", folders(page)[u1]["parent"] == "")
            # menú contextual
            item(page, "Unidad 2").click(button="right"); page.wait_for_timeout(250)
            mt = page.inner_text("#menu")
            ok(tag + " G16 clic derecho: menú con Abrir, Renombrar · F2, Color, Copiar, Cortar, Mover, Borrar", all(x in mt for x in ("Abrir", "Renombrar · F2", "Color", "Copiar · Ctrl+C", "Cortar", "Mover", "Borrar · Supr")), mt)
            page.locator("#menu button[data-i]", has_text="Color").click(); page.wait_for_selector(".vlcolors")
            page.locator(".vlcol").nth(4).click(); page.wait_for_timeout(500)
            ok(tag + " G17 color de carpeta", folders(page)[u2]["color"] == "#4caf50" and "4caf50" in (page.locator(f"#vlPane [data-k='f:{u2}'] .vlfold").get_attribute("style") or ""))
            page.locator("#vlPane").click(button="right", position={"x": 20, "y": 330}); page.wait_for_timeout(250)
            mt = page.inner_text("#menu")
            ok(tag + " G18 clic derecho en vacío: nueva carpeta, nuevo set, importar", "Nueva carpeta" in mt and "Nuevas flashcards" in mt and "Importar" in mt, mt)
            page.keyboard.press("Escape")
            # teclado: flechas
            page.locator("#vlPane").click(position={"x": 20, "y": 330}); item(page, "Unidad 1").click(); page.keyboard.press("ArrowDown"); page.wait_for_timeout(150)
            ok(tag + " G19 flechas mueven la selección", "sel" in (item(page, "Unidad 2").get_attribute("class") or ""))
            # orden manual
            page.select_option("#vlSort", "man"); page.wait_for_timeout(200)
            names0 = [x.strip() for x in page.locator("#vlPane [data-k] .vlnm").all_inner_texts()]
            ok(tag + " G20 orden manual disponible", names0[:2] == ["Unidad 1", "Unidad 2"], names0)
            page.select_option("#vlSort", "n")
            item(page, "Unidad 1").click(); item(page, "Unidad 2").click(modifiers=["Control"]); page.wait_for_timeout(150)
            ok(tag + " G21 barra de selección (varios) con Copiar, Cortar, Mover, Borrar", vis(page, "#vlBulk.on") and "2 seleccionados" in page.inner_text("#vlBulk") and page.locator("#vlBulk [data-bk]").count() == 4)
            page.click("#vlSelEnd"); page.wait_for_timeout(150)
        else:
            # móvil: pulsación larga → menú; modo selección
            item(page, "Unidad 2").dispatch_event("contextmenu")
            page.wait_for_timeout(250)
            mt = page.inner_text("#menu")
            ok(tag + " G1 menú contextual con «Seleccionar varios»", "Seleccionar varios" in mt and "Renombrar" in mt)
            page.locator("#menu button[data-i]", has_text="Seleccionar varios").click(); page.wait_for_timeout(200)
            item(page, "Capitales").tap(); page.wait_for_timeout(200)
            ok(tag + " G2 modo selección: tocar marca (2 seleccionados)", "2 seleccionados" in page.inner_text("#vlStatus"))
            page.click("#vlSelEnd"); page.wait_for_timeout(200)
            item(page, "Capitales").dispatch_event("contextmenu"); page.wait_for_timeout(200)
            page.locator("#menu button[data-i]", has_text="Mover").click(); page.wait_for_selector("#vlMv")
            page.select_option("#vlMv", u2); page.click("#vlMvOk"); page.wait_for_timeout(700)
            ok(tag + " G3 «Mover a…» con selector de carpetas", sets(page)[sc]["folder"] == u2)
            page.click("#vlUndo"); page.wait_for_timeout(600)
            ok(tag + " G4 ↶ deshace", sets(page)[sc]["folder"] == "")
        # ---------- H. vistas y búsqueda ----------
        page.click("#vlView"); page.wait_for_timeout(250)
        ok(tag + " H1 vista de iconos", page.locator("#vlPane .vltile").count() >= 2)
        page.click("#vlView"); page.wait_for_timeout(250)
        ok(tag + " H2 vista de lista", page.locator("#vlPane .vlrow.vlhd").count() == 1)
        page.fill("#vlQ", "vocab"); page.wait_for_timeout(300)
        ok(tag + " H3 la búsqueda encuentra sets de cualquier carpeta, con su ubicación", page.locator("#vlPane [data-k]", has_text="Vocabulario 7").count() == 1 and ("Cuerpo" in page.inner_text("#vlPane") or mobile))
        page.fill("#vlQ", ""); page.wait_for_timeout(200)
        # ---------- I. importar / exportar ----------
        tmp = tempfile.mkdtemp(); f1 = os.path.join(tmp, "Colores.csv")
        open(f1, "w", encoding="utf8").write("Español;Estonio;Inglés;Imagen\nel rojo;punane;red;\nazul;sinine;blue;perro\n")
        page.set_input_files("#vlFile", f1); page.wait_for_selector("#vlIOk")
        ok(tag + " I1 vista previa de la importación", "Colores" in page.inner_text("#mbox") and "Español · Estonio · Inglés" in page.inner_text("#mbox"))
        page.click("#vlIOk"); page.wait_for_timeout(900)
        sco = sid_by(page, "Colores"); cco = vl(page).get("c", {}).get(sco, {})
        ok(tag + " I2 CSV importado: columnas por cabecera, artículo separado, imagen por nombre", sco and [c.get("lang", "img") for c in sets(page)[sco]["cols"]] == ["img", "es", "et", "en"] and any(c["v"].get("es") == "rojo" and c.get("a", {}).get("es") == "el" for c in cco.values()) and any(c.get("img") == "im5" for c in cco.values()), cco)
        page.evaluate("(id)=>{}", sco)
        if mobile: item(page, "Colores").tap()
        else: item(page, "Colores").dblclick()
        page.wait_for_timeout(800)
        f2 = os.path.join(tmp, "mas.csv"); open(f2, "w", encoding="utf8").write("Inglés;Español\ngreen;verde\nred;rojo\n")
        page.set_input_files("#vlEdFile", f2); page.wait_for_timeout(1500)
        cco = vl(page).get("c", {}).get(sco, {})
        ok(tag + " I3 importar dentro de un set: empareja columnas y omite repetidas", len(cco) == 3 and any(c["v"].get("es") == "verde" and c["v"].get("en") == "green" for c in cco.values()), len(cco))
        with page.expect_download() as dl:
            ed_more(page, "Exportar"); page.wait_for_selector("[data-f=csv]"); page.click("[data-f=csv]")
        txt = open(dl.value.path(), encoding="utf-8-sig").read()
        ok(tag + " I4 exportar CSV: cabeceras = columnas, artículo delante, nombre de imagen", txt.splitlines()[0] == "Imagen;Español;Estonio;Inglés" and "el rojo" in txt and "perro;azul" in txt, txt[:120])
        with page.expect_download() as dl:
            ed_more(page, "Exportar"); page.wait_for_selector("[data-f=json]"); page.click("[data-f=json]")
        j = json.load(open(dl.value.path()))
        ok(tag + " I5 exportar JSON (vdm-set) con columnas y fichas", j.get("format") == "vdm-set" and len(j["cards"]) == 3 and j["cols"][0]["type"] == "img")
        jp = dl.value.path(); jf = os.path.join(tmp, "copia.json"); open(jf, "w").write(open(jp).read())
        page.click("#vlEdBack"); page.wait_for_timeout(400)
        page.set_input_files("#vlFile", jf); page.wait_for_selector("#vlIOk"); page.click("#vlIOk"); page.wait_for_timeout(900)
        ok(tag + " I6 reimportar el JSON crea «Colores (2)» igual", sid_by(page, "Colores (2)") and len(vl(page).get("c", {}).get(sid_by(page, "Colores (2)"), {})) == 3)
        # ---------- J. papelera desde Ajustes ----------
        sco2 = sid_by(page, "Colores (2)")
        page.evaluate("(k)=>{}", 0)
        item(page, "Colores (2)").dispatch_event("contextmenu") if mobile else item(page, "Colores (2)").click(button="right")
        page.wait_for_timeout(200); page.locator("#menu button[data-i]", has_text="Borrar").click(); page.wait_for_selector("#mOk"); page.click("#mOk"); page.wait_for_timeout(800)
        nav(page, "settings"); page.locator("#pSet [data-vsub=trash]").click(); page.wait_for_timeout(400)
        ok(tag + " J1 la papelera de Ajustes muestra el set borrado", "Colores (2)" in page.inner_text("#tList") and "📚" in page.inner_text("#tList"))
        page.locator("#tList [data-res]").first.click(); page.wait_for_timeout(900)
        ok(tag + " J2 restaurar desde Ajustes", sco2 in sets(page) and len(vl(page).get("c", {}).get(sco2, {})) == 3)
        # ---------- K. imágenes: tamaño elegible ----------
        page.locator("#pSet [data-vsub=imgs]").click(); page.wait_for_timeout(300)
        from PIL import Image
        ip = os.path.join(tmp, "elefante.png"); Image.new("RGB", (900, 900), "white").save(ip)
        page.set_input_files("#iFile", ip); page.wait_for_selector("#uSize")
        ok(tag + " K1 subir imagen: tamaño elegible, 640 por defecto", page.locator("#uSize").input_value() == "640" and page.locator("#uSize option").count() == 3)
        page.select_option("#uSize", "320"); page.click("#uOk"); page.wait_for_timeout(1200)
        im = next((m for m in me(page).get("images", {}).values() if m["name"] == "elefante"), {})
        ok(tag + " K2 la imagen se guarda a 320 px y lo recuerda", im.get("w") == 320 and page.evaluate("localStorage.getItem('vdmImgSize')") == "320", im)
        ok(tag + " K3 la ficha de la imagen muestra ancho×alto y KB", "320×320" in page.inner_text("#iGrid"))
        # ---------- L. sets antiguos siguen funcionando ----------
        nav(page, "banks")
        ok(tag + " L1 🎮 Sets sigue mostrando los sets de siempre", vis(page, "#pList") and "Capitales" in page.inner_text("#pList") and "Unidad 1" in page.inner_text("#pList"))
        nav(page, "vlib") if page.locator("[data-nav=vlib]:visible").count() else None
        page.wait_for_timeout(300)
        ok(tag + " L2 volver a la Biblioteca", vis(page, "#pVlib"))
        # ---------- M. estonio ----------
        page.select_option("#lang", "et"); page.wait_for_timeout(400)
        ok(tag + " M1 interfaz en estonio", "Flashcards" in page.text_content("#pVlib") and "Uus kaust" in page.text_content("#pVlib"), page.inner_text("#pVlib")[:200])
        page.select_option("#lang", "es"); page.wait_for_timeout(300)
        # ---------- N. persistencia ----------
        page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(900)
        ok(tag + " N1 al recargar, la Biblioteca conserva todo", vis(page, "#pVlib") and page.locator("#vlPane [data-k]", has_text="Unidad 1").count() == 1)
        sw = page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2")
        ok(tag + " N2 sin desbordamiento horizontal", sw)
        # ---------- O. lo exclusivo de la v0.33 (formato antiguo, tras ↩ Deshacer): menú Biblioteca · Actividades · Ejercicios ----------
        page.evaluate(OLD_FMT); page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(900)
        if not mobile:
            ok(tag + " O1 v0.33: menú lateral Biblioteca, Actividades, Ejercicios", all(page.locator(f"#side [data-nav={k}]").count() for k in ("vlib", "banks", "pz")) and "Actividades" in page.inner_text("#side") and "Biblioteca" in page.inner_text("#side"), page.inner_text("#side")[:200])
        else:
            page.locator("[data-nav=more]:visible").first.click(); page.wait_for_timeout(250)
            ok(tag + " O1 v0.33: «Más» incluye Ejercicios", "Ejercicios" in page.inner_text("#menu"))
            page.keyboard.press("Escape"); page.wait_for_timeout(200)
        ok(tag + " O2 v0.33: la Biblioteca conserva todo (mismas carpetas)", vis(page, "#pVlib") and page.locator("#vlPane [data-k]", has_text="Unidad 1").count() == 1)
        page.select_option("#lang", "et"); page.wait_for_timeout(400)
        ok(tag + " O3 v0.33 en estonio: «Raamatukogu»", "Raamatukogu" in page.text_content("#pVlib") and "Uus kaust" in page.text_content("#pVlib"))
        page.select_option("#lang", "es"); page.wait_for_timeout(300)
        b.close()

if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    if which in ("d", "all"): run(False)
    if which in ("m", "all"): run(True)
    print(sum(1 for _, c in res if c), "correctas,", sum(1 for _, c in res if not c), "fallos"); print("ERRORES:", errs[:8])
