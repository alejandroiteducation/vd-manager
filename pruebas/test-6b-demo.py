import sys, json, time, os, subprocess
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH","/opt/pw-browsers")
URL="http://localhost:8765/index.html"
res=[]; errs=[]
def ok(name,cond,extra=""):
    res.append((name,bool(cond))); print(("PASS " if cond else "FAIL ")+name+(" "+str(extra) if (extra and not cond) else ""))
PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
def seed(page):
    page.evaluate("""([png])=>{
      const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');
      const T=db.teachers=db.teachers||{}; const me=T[u]=T[u]||{};
      const words=[['camión','el','vehiculo','veh'],['árbol','el','puu'],['lápiz','el','pliiats'],['canción','la','laul'],['mesa','la','laud'],['perro','el','koer'],['gato','el','kass'],['casa','la','maja']];
      me.images={}; me.imgdata={}; me.banks={b1:{name:'Banco prueba',cat:'',n:8,nw:8,nq:3,createdAt:1,updatedAt:1,folder:''}}; me.cards={b1:{}};
      words.forEach((w,i)=>{ const id='im'+i; me.images[id]={name:w[0],key:w[0].normalize('NFD').replace(/[\\u0300-\\u036f]/g,''),w:1,h:1,size:10,createdAt:1}; me.imgdata[id]=png;
        me.cards.b1['w'+i]={type:'word',es:w[0],art:w[1],et:w[2],img:id,imgM:id,pos:i}; });
      [['¿Capital de España?','Madrid','Lisboa','Roma','París'],['¿2+2?','4','3','5','6'],['¿Idioma de Brasil?','Portugués','Español','Francés','Inglés']].forEach((q,i)=>{ me.cards.b1['q'+i]={type:'q',q:q[0],a:q[1],w1:q[2],w2:q[3],w3:q[4],pos:20+i}; });
      me.groups={g1:{name:'7A',createdAt:1}};
      localStorage.setItem('vdmDemoDB',JSON.stringify(db)); }""",[PNG])
def login(page):
    page.goto(URL); page.wait_for_selector("#goTeacher"); page.click("#goTeacher"); page.wait_for_selector("#sDash.on")
    seed(page); page.evaluate("localStorage.setItem('vdmMain', JSON.stringify('banks'))")   # v0.21: la sección inicial es la Biblioteca; estas pruebas son de «Sets (antiguo)»
    page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(600)
# 14D·b2 (AUD-020): las pruebas antiguas (7a, 7b, 7d, 8c, 11b, 11c, 11e) comprueban el formato v0.33 — menú Biblioteca · Actividades · Ejercicios y el editor
# de fichas —, que sigue en la app tras «↩ Deshacer» (mig14.off). Lo nuevo (Flashcards · Sets · Favoritos, editor del set, juegos) lo cubren 14.0–14D.
# v0.42-b1.2: antes de poner el formato antiguo se espera a que la conversión del arranque acabe; si no, la pisaba (fallo suelto en 7A y 11C)
OLD_FMT = "async()=>{const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;for(let i=0;i<50;i++){const m=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');if(((m.teachers||{})[u]||{}).mig14)break;await new Promise(r=>setTimeout(r,120));}const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const me=db.teachers[u];me.mig14={ok:false,off:true,undoAt:1};localStorage.setItem('vdmDemoDB',JSON.stringify(db));}"
def login_old(page):
    page.goto(URL); page.wait_for_selector("#goTeacher"); page.click("#goTeacher"); page.wait_for_selector("#sDash.on")
    seed(page); page.evaluate(OLD_FMT); page.evaluate("localStorage.setItem('vdmMain', JSON.stringify('banks'))")
    page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(600)
def vis(page,sel): 
    try: return page.locator(sel).first.is_visible()
    except: return False
def run(mobile):
    tag="M" if mobile else "D"
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--no-sandbox"])
        ctx=b.new_context(viewport={"width":390,"height":780} if mobile else {"width":1280,"height":800}, has_touch=mobile, is_mobile=mobile)
        page=ctx.new_page(); page.on("pageerror",lambda e:errs.append(tag+" "+str(e))); page.on("console",lambda m: errs.append(tag+" console "+m.text) if m.type=="error" and "qrcode" not in m.text and "net::" not in m.text and "Failed to load" not in m.text else None)
        page.route("**/cdn.jsdelivr.net/**",lambda r:r.abort())
        login(page)
        # --- A. wizard desde ➕
        page.locator("[data-nav=create]:visible").first.click(); page.wait_for_timeout(200)
        page.locator("#menu button", has_text="Nueva partida").first.click(); page.wait_for_selector("#sHost.on")
        page.wait_for_timeout(300)
        ok(tag+" paso 1 = bancos", vis(page,".bpick") and vis(page,"#wzNext"))
        ok(tag+" Continuar desactivado sin banco", page.locator("#wzNext").is_disabled())
        page.locator(".bp").first.click(); page.wait_for_timeout(300)
        ok(tag+" Continuar activo con banco", not page.locator("#wzNext").is_disabled())
        page.click("#wzNext"); page.wait_for_timeout(300)
        ok(tag+" paso 2 = juego (12 fichas: Classic, Ruleta, Pick a Box, Tenis, Flota y las siete de «Deportes y aventuras»)", page.locator(".gcard[data-game]").count()==12)
        ok(tag+" ficha con dificultad/tiempo/jugadores", "⏱" in page.locator(".gmeta").first.inner_text() and "👥" in page.locator(".gmeta").first.inner_text())
        ok(tag+" botón Atrás con rótulo", "Atrás" in page.inner_text("#hBack"))
        page.click("#hBack"); page.wait_for_timeout(400)
        ok(tag+" ← Atrás vuelve a bancos con el banco marcado", vis(page,".bpick") and page.locator(".bp.on").count()==1)
        page.click("#wzNext"); page.wait_for_timeout(200); page.locator(".gcard").first.click(); page.wait_for_timeout(300)
        ok(tag+" paso 3 = ajustes", vis(page,"[data-am]") and vis(page,"[data-mod]") and vis(page,"#suGo"))
        ok(tag+" Avanzadas plegado", page.locator("#suTitle").count()==0)
        page.click("#suAdv"); page.wait_for_timeout(200)
        ok(tag+" Avanzadas desplegado", page.locator("#suTitle").count()==1 and page.locator("[data-rit]").count()==3 and page.locator("#suSave").count()==1)
        page.click("[data-am=escribir]"); page.click("[data-am=escuchar]"); page.wait_for_timeout(200)          # b5: casillas = grupos (por defecto Elegir, Escribir, Ordenar y Escuchar)
        on=page.evaluate("[...document.querySelectorAll('[data-ty].on')].map(b=>b.dataset.ty)")
        ok(tag+" Elegir + Ordenar (sin Escribir ni Escuchar) = sin tipos de escribir", on and all(t not in ('etes','iwrite','gap','dict','qwrite') for t in on), on)
        page.click("[data-am=escribir]"); page.click("[data-am=elegir]"); page.click("[data-am=ordenar]"); page.wait_for_timeout(200)
        on=page.evaluate("[...document.querySelectorAll('[data-ty].on')].map(b=>b.dataset.ty)")
        ok(tag+" Escribir = solo tipos de escribir", on and all(t in ('etes','iwrite','gap','qwrite') for t in on), on)
        page.click("[data-am=elegir]"); page.wait_for_timeout(200)
        ok(tag+" Elegir + Escribir a la vez: los dos resaltados (b5: grupos combinables)", "on" in (page.get_attribute("[data-am=elegir]","class") or "") and "on" in (page.get_attribute("[data-am=escribir]","class") or ""))
        # atrás del navegador
        page.go_back(); page.wait_for_timeout(400); ok(tag+" navegador atrás: ajustes → juego", page.locator(".gcard[data-game]").count()==12)
        page.go_back(); page.wait_for_timeout(400); ok(tag+" navegador atrás: juego → bancos", vis(page,".bpick"))
        page.go_forward(); page.wait_for_timeout(400); ok(tag+" navegador adelante: bancos → juego", page.locator(".gcard[data-game]").count()==12)
        page.go_back(); page.wait_for_timeout(300); page.go_back(); page.wait_for_timeout(500)
        ok(tag+" navegador atrás desde el primer paso → panel", vis(page,"#sDash.on"))
        # --- C. desde la tarjeta del banco: Juego → Ajustes
        page.evaluate("""()=>{const b=[...document.querySelectorAll('[data-nav=banks]')].find(x=>x.offsetParent);if(b)return b.click();document.querySelector('#bnav [data-nav=more]').click();setTimeout(()=>[...document.querySelectorAll('#menu button[data-i]')].find(x=>x.textContent.includes('Sets')).click(),60)}"""); page.wait_for_timeout(300)
        page.locator("[data-splay]").first.click(); page.wait_for_timeout(500)                     # 14B: tarjeta nueva del set
        ok(tag+" ▶ de la tarjeta empieza en Juego (banco elegido)", page.locator(".gcard[data-game]").count()==12)
        page.locator(".gcard").first.click(); page.wait_for_timeout(300)
        page.click("[data-mod=ffa]"); page.click("[data-am=escribir]"); page.click("[data-am=escuchar]"); page.wait_for_timeout(200)
        page.click("#suGo"); page.wait_for_timeout(1500)
        game=page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));return Object.values(db.rooms||{}).map(r=>r.game)[0]})()")
        ok(tag+" sala creada en el vestíbulo", game and game.get('st')=='lobby' and game.get('gm')=='classic')
        ok(tag+" tipos de la partida solo de tocar", game and all(t not in ('etes','iwrite','gap','dict','qwrite') for t in game['types']), game and game['types'])
        cfg=page.evaluate("JSON.parse(localStorage.getItem('vdmGameCfg'))")
        ok(tag+" cfg guardado sin campos de pantalla (_)", cfg and not [k for k in cfg if k.startswith('_')], list(cfg or {}))
        ok(tag+" cfg conserva sus claves", set(['game','mod','banks','types','cats','rit','n','timer','min','speed','combo','troll','sfx','voice','nTeams','boss','duel','ko','league','title']).issubset(set(cfg)), list(cfg))
        # cerrar sala
        page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));db.rooms={};Object.values(db.teachers).forEach(t=>delete t.live);localStorage.setItem('vdmDemoDB',JSON.stringify(db));})()")
        page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(500)
        # --- D. deberes rápidos
        page.evaluate("""()=>{const b=[...document.querySelectorAll('[data-nav=banks]')].find(x=>x.offsetParent);if(b)return b.click();document.querySelector('#bnav [data-nav=more]').click();setTimeout(()=>[...document.querySelectorAll('#menu button[data-i]')].find(x=>x.textContent.includes('Sets')).click(),60)}"""); page.wait_for_timeout(300)
        page.locator("[data-shw]").first.click(); page.wait_for_selector("#qhT"); page.wait_for_timeout(200)
        ok(tag+" ventana de deberes simple", vis(page,"#qhT") and vis(page,"#qhD") and vis(page,"#qhG") and vis(page,"[data-qg]") or page.locator("[data-qg]").count()==1)
        ok(tag+" objetivo por defecto 20", page.input_value("#qhG")=="20")
        page.screenshot(path=f"/tmp/hwquick_{tag}.png")
        page.locator("#mbox .chip").first.click(); page.wait_for_timeout(100)                         # 14B: la lista tiene ahora chips de filtro detrás
        page.click("#qhOk"); page.wait_for_timeout(1500)
        hw=page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));return Object.values(db.hw||{})[0]})()")
        ok(tag+" deberes creados", hw is not None)
        if hw:
            ok(tag+" deberes: Classic, objetivo 20, grupo 7A, cierre +7 días", hw['game']=='classic' and hw['goal']==20 and '7A' in hw['groups'].values() and 6.5*86400000 < hw['dueAt']-hw['openAt'] < 8*86400000)
            ok(tag+" deberes: tipos Mezcla (tocar + escribir)", any(t in ('etes','iwrite') for t in hw['types']) and any(t in ('ipick','tf') for t in hw['types']), hw['types'])
            ok(tag+" deberes: 120 preguntas", len(hw['qs'])==120)
        ok(tag+" abre el detalle de los deberes", vis(page,"#pHw"))
        b.close()
def boardtest(mobile):
    tag="M" if mobile else "D"
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--no-sandbox"])
        ctx=b.new_context(viewport={"width":390,"height":780} if mobile else {"width":1280,"height":800}, has_touch=mobile, is_mobile=mobile)
        page=ctx.new_page(); page.on("pageerror",lambda e:errs.append(tag+" board "+str(e)))
        page.route("**/cdn.jsdelivr.net/**",lambda r:r.abort()); login(page)
        page.evaluate("GM.openBoard()"); page.wait_for_selector("#bdGo"); page.wait_for_timeout(500); page.locator(".bp").first.click(); page.wait_for_timeout(500)
        ok(tag+" pizarra: sin tipos de escribir", page.locator("[data-ty=etes],[data-ty=iwrite],[data-ty=dict],[data-ty=huecos],[data-ty=qwrite],[data-ty=gap]").count()==0)
        ok(tag+" pizarra: incluye Relacionar", page.locator("[data-ty=match]").count()==1)
        # solo elegir + V/F
        for t in page.evaluate("[...document.querySelectorAll('[data-ty].on')].map(b=>b.dataset.ty)"): page.click(f"[data-ty={t}]")
        page.click("[data-ty=ipick]"); page.wait_for_timeout(100)
        page.evaluate("document.querySelector('#bdWheel').checked=false"); 
        page.fill("#bdQ","6"); page.click("#bdGo"); page.wait_for_timeout(500)
        ok(tag+" pizarra: pregunta con opciones tocables", page.locator("#bdQ .opt:not([disabled])").count()>=2)
        ok(tag+" pizarra: sin botón de mostrar respuesta en tocar", page.locator("#bdRev").count()==0)
        # acertar
        q=page.evaluate("0")
        # buscar la opción correcta probando: clic en la primera y mirar el resultado
        page.locator("#bdQ .opt").first.click(); page.wait_for_timeout(400)
        ok(tag+" pizarra: veredicto visible", vis(page,".bdres"))
        right=page.locator(".bdres.ok").count()==1
        goods=page.locator("#bdQ .opt.good").count(); wrongs=page.locator("#bdQ .opt.wrong").count()
        ok(tag+" pizarra: acierto/error marcado en opciones", goods==1 and (right or wrongs==1), (goods,wrongs,right))
        ok(tag+" pizarra: marco verde/rojo del tablero", page.locator("#bdQ.rok,#bdQ.rbad").count()==1)
        def scores(): return page.evaluate("[...document.querySelectorAll('.bdteam b')].map(b=>+b.textContent)")
        s1=scores(); ok(tag+" pizarra: puntúa sola", (sum(s1)==1) if right else (sum(s1)==0), s1)
        page.click("#bdFix"); page.wait_for_timeout(300); s2=scores()
        ok(tag+" pizarra: ✔/✘ corrige la puntuación", (sum(s2)==0) if right else (sum(s2)==1), (s1,s2))
        page.click("#bdFix"); page.wait_for_timeout(300); ok(tag+" pizarra: corregir dos veces no duplica", scores()==s1, (s1,scores()))
        page.screenshot(path=f"/tmp/board_{tag}.png")
        page.click("#bdNext"); page.wait_for_timeout(300)
        ok(tag+" pizarra: Siguiente avanza y limpia", page.locator(".bdres").count()==0 and page.locator("#bdQ .opt:not([disabled])").count()>=2)
        page.screenshot(path=f"/tmp/board_next_{tag}.png")
        # Relacionar en la pizarra
        page.evaluate("BD=null"); 
        b.close()
def matchtest(mobile):
    tag="M" if mobile else "D"
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--no-sandbox"])
        ctx=b.new_context(viewport={"width":390,"height":780} if mobile else {"width":1280,"height":800}, has_touch=mobile, is_mobile=mobile)
        page=ctx.new_page(); page.on("pageerror",lambda e:errs.append(tag+" match "+str(e)))
        page.route("**/cdn.jsdelivr.net/**",lambda r:r.abort()); login(page)
        page.evaluate("GM.openBoard()"); page.wait_for_selector("#bdGo"); page.wait_for_timeout(500); page.locator(".bp").first.click(); page.wait_for_timeout(500)
        for t in page.evaluate("[...document.querySelectorAll('[data-ty].on')].map(b=>b.dataset.ty)"): page.click(f"[data-ty={t}]")
        page.click("[data-ty=match]"); page.evaluate("document.querySelector('#bdWheel').checked=false"); page.click("#bdGo"); page.wait_for_timeout(600)
        for _ in range(40):                     # 14D·b2: la Pizarra juega todas las preguntas del set (motor común); las formas elegidas son las de las 🎲: se busca un Relaciona
            if page.locator(".mtl").count() or not page.locator("#bdSkip").count(): break
            page.click("#bdSkip"); page.wait_for_timeout(150)
        ok(tag+" relacionar en la pizarra se dibuja y es tocable", page.locator(".mtl:not([disabled])").count()>=3)
        page.locator(".mtl").first.click(); page.wait_for_timeout(200)
        ok(tag+" relacionar: la primera queda seleccionada", page.locator(".mtl.sel").count()==1)
        box=page.locator(".mtl.sel").first.evaluate("e=>({b:getComputedStyle(e).borderTopWidth,t:getComputedStyle(e,'::after').content})")
        ok(tag+" relacionar: borde grueso y ✓", box['b']=="6px" and '✓' in box['t'], box)
        page.screenshot(path=f"/tmp/match_sel_{tag}.png")
        # pareja equivocada: buscar la derecha incorrecta (probar cada una hasta ver .wrong)
        page.evaluate("window.__vib=0; navigator.vibrate=()=>{window.__vib++;return true}")
        n=page.locator(".mtr").count(); seen=False
        for i in range(n):
            page.locator(".mtr").nth(i).click()
            page.wait_for_timeout(60)
            if page.locator(".mtr.wrong").count()==1:
                seen=True; break
            page.wait_for_timeout(150)
            if page.locator(".mtl.sel").count()==0:
                if not page.locator(".mtl:not(.ok)").count(): break      # por azar, todas bien a la primera: no hay pareja equivocada que mirar
                page.locator(".mtl:not(.ok)").first.click(); page.wait_for_timeout(100)
        if not seen and not page.locator(".mtl:not(.ok)").count(): print("     (todas las parejas salieron bien por azar)"); b.close(); return
        ok(tag+" relacionar: pareja equivocada en rojo (derecha)", seen)
        ok(tag+" relacionar: pareja equivocada en rojo (izquierda) y vibra", page.locator(".mtl.wrong").count()==1 and page.evaluate("window.__vib")>=1, (page.locator('.mtl.wrong').count(), page.evaluate("window.__vib")))
        ok(tag+" relacionar: temblor", page.locator(".mtl.shake, .mtr.shake").count()>=1)
        page.screenshot(path=f"/tmp/match_wrong_{tag}.png")
        b.close()
if __name__=="__main__":
    for m in (False,True):
        run(m); boardtest(m); matchtest(m)
    f=[n for n,c in res if not c]
    print(f"\n{len(res)-len(f)}/{len(res)} correctas"); print("errores de página:",errs[:6] or "ninguno")
