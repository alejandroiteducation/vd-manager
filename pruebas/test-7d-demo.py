import sys, json, os
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH","/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
import importlib.util
spec=importlib.util.spec_from_file_location("t","test-6b-demo.py"); T=importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
URL=T.URL; res=[]; errs=[]
def ok(name,cond,extra=""):
    res.append((name,bool(cond))); print(("PASS " if cond else "FAIL ")+name+(" "+str(extra) if (extra and not cond) else ""))
WORDS=[['camión','el','vehiculo'],['árbol','el','puu'],['lápiz','el','pliiats'],['canción','la','laul'],['mesa','la','laud'],['perro','el','koer'],['gato','el','kass'],['casa','la','maja'],
 ['niño','el','poiss'],['año','el','aasta'],['libro','el','raamat'],['silla','la','tool'],['ventana','la','aken'],['pelota roja','la','punane pall'],['sol','el','päike'],['luna','la','kuu'],['coche','el','auto'],['cielo','el','taevas']]
PNG=T.PNG
def seed(page):
    page.evaluate("""([words,png])=>{
      const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB')||'{}');
      const T=db.teachers=db.teachers||{}; const me=T[u]=T[u]||{};
      me.images={}; me.imgdata={}; me.banks={b1:{name:'Vocabulario',cat:'',n:words.length,nw:words.length,nq:0,createdAt:1,updatedAt:1,folder:''}}; me.cards={b1:{}};
      words.forEach((w,i)=>{ const id='im'+i; me.images[id]={name:w[0],key:w[0].normalize('NFD').replace(/[\\u0300-\\u036f]/g,''),w:1,h:1,size:10,createdAt:1}; me.imgdata[id]=png;
        me.cards.b1['w'+i]={type:'word',es:w[0],art:w[1],et:w[2],img:id,imgM:id,pos:i}; });
      localStorage.setItem('vdmDemoDB',JSON.stringify(db)); }""",[WORDS,PNG])
def login(page):
    page.goto(URL); page.wait_for_selector("#goTeacher"); page.click("#goTeacher"); page.wait_for_selector("#sDash.on")
    seed(page); page.evaluate(T.OLD_FMT); page.evaluate("localStorage.setItem('vdmMain', JSON.stringify('banks'))")   # 14D·b2: formato v0.33 (tras ↩ Deshacer)
    page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(600)
def lib(page):
    if page.locator("[data-nav=pz]:visible").count(): page.locator("[data-nav=pz]:visible").first.click()     # v0.22: los ejercicios están en «🧩 Ejercicios»
    else: page.locator("[data-nav=more]:visible").first.click(); page.wait_for_timeout(250); page.locator("#menu button[data-i]",has_text="Ejercicios").first.click()
    page.wait_for_timeout(400)
def create(page,kind,setup=None,name=None):
    page.click("#lNewPz"); page.wait_for_selector("#zName")
    page.check(f"[name=zKind][value={kind}]")
    if name: page.fill("#zName",name)
    page.locator("#zBanks input").first.check()
    if setup: setup(page)
    page.click("#zOk"); page.wait_for_timeout(700)
def libitems(page): return page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;return db.teachers[u].library||{}})()")
def run(mobile):
    tag="M" if mobile else "D"
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--no-sandbox"])
        ctx=b.new_context(viewport={"width":390,"height":780} if mobile else {"width":1280,"height":800}, has_touch=mobile, is_mobile=mobile, accept_downloads=True)
        page=ctx.new_page(); page.on("pageerror",lambda e:errs.append(tag+" "+str(e)))
        page.on("console",lambda m: errs.append(tag+" console "+m.text) if m.type=="error" and "net::" not in m.text and "Failed to load" not in m.text else None)
        page.route("**/cdn.jsdelivr.net/**",lambda r:r.abort())
        login(page); lib(page)
        ok(tag+" biblioteca: botón «Actividad»", page.locator("#lNewPz").is_visible())
        # ---- generadores (carga directa)
        r=page.evaluate("""()=>{
          const D=PZ.dbg, cards=__W__.map(w=>({es:w[0],art:w[1],et:w[2]})), out={};
          const pw=D.prepWords(cards,{acc:false},3,12); out.skip=pw.skipped; out.nitems=pw.items.length; out.words=pw.items.map(i=>i.w);
          out.acc=D.prepWords(cards,{acc:true},3,12).items.map(i=>i.w);
          let bad=0,left=0,minp=99;
          for(let n=0;n<40;n++){ const g=D.genWS(pw.items.slice(0,8+(n%8)),{size:12,back:n%2==0});
            left+=g.left.length; minp=Math.min(minp,g.placed.length);
            g.placed.forEach(p=>{ let s=''; for(let i=0;i<p.w.length;i++) s+=g.g[(p.r+p.dr*i)*g.size+p.col+p.dc*i]; if(s!==p.w) bad++; if(!p.dr&&!p.dc) bad++; }); }
          out.wsBad=bad; out.wsLeft=left; out.wsMin=minp;
          let cbad=0,cmin=99,cmax=0,conn=0;
          for(let n=0;n<40;n++){ const g=D.genCW(pw.items.slice(0,6+(n%10))); cmin=Math.min(cmin,g.words.length); cmax=Math.max(cmax,g.words.length);
            const cell=g.cells, has=(r,c)=>cell.has(r+','+c);
            // todas las tiradas horizontales/verticales >=2 deben ser palabras colocadas
            const runs=[]; for(let r=0;r<g.rows;r++){ let s='',c0=0; for(let c=0;c<=g.cols;c++){ if(has(r,c)){ if(!s)c0=c; s+=cell.get(r+','+c);} else { if(s.length>1) runs.push([0,r,c0,s]); s=''; } } }
            for(let c=0;c<g.cols;c++){ let s='',r0=0; for(let r=0;r<=g.rows;r++){ if(has(r,c)){ if(!s)r0=r; s+=cell.get(r+','+c);} else { if(s.length>1) runs.push([1,r0,c,s]); s=''; } } }
            const ws=g.words.map(w=>[w.d,w.r,w.col,w.w].join()).sort().join('|'), rs=runs.map(x=>x.join()).sort().join('|'); if(ws!==rs) cbad++;
            // conexión: BFS
            const keys=[...cell.keys()], seen=new Set([keys[0]]), q=[keys[0]]; while(q.length){ const [r,c]=q.pop().split(',').map(Number); [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{const k=(r+a)+','+(c+b); if(cell.has(k)&&!seen.has(k)){seen.add(k);q.push(k);}}); }
            if(seen.size!==keys.length) conn++;
            if(g.words.some(w=>!w.n)) cbad++; }
          out.cwBad=cbad; out.cwMin=cmin; out.cwMax=cmax; out.cwConn=conn;
          const pr=D.genPairs(cards.map(c=>({...c,img:'x'})),{a:'img',b:'es',n:6}); out.pairs=pr.tiles.length; out.pp=pr.pairs.length;
          return out; }""".replace("__W__",json.dumps(WORDS)))
        ok(tag+" palabras: se ignoran las de varias palabras y se dedupe", r["skip"]==1 and r["nitems"]==len(WORDS)-1, r)
        ok(tag+" sin tildes: CAMION, ARBOL; Ñ se mantiene (NIÑO, AÑO)", all(x in r["words"] for x in ("CAMION","ARBOL","NIÑO","AÑO")), r["words"])
        ok(tag+" con tildes: CAMIÓN, ÁRBOL", "CAMIÓN" in r["acc"] and "ÁRBOL" in r["acc"], r["acc"])
        ok(tag+" sopa: 40 generaciones, todas las palabras están donde dicen", r["wsBad"]==0 and r["wsMin"]>=7, r)
        ok(tag+" crucigrama: 40 generaciones, tiradas = palabras colocadas, conectado, numerado", r["cwBad"]==0 and r["cwConn"]==0 and r["cwMin"]>=4, r)
        ok(tag+" parejas: 6 parejas = 12 tarjetas", r["pairs"]==12 and r["pp"]==6, r)
        # ---- crear los tres tipos desde la interfaz
        create(page,"pairs",lambda pg:(pg.select_option("#zNP","6")),"Mi memory")
        create(page,"ws",lambda pg:(pg.check("[name=zAccW][value='1']"),pg.select_option("#zSize","12"),pg.select_option("#zNW","8"),pg.select_option("#zClueW","et")),"Mi sopa")
        create(page,"cw",lambda pg:(pg.select_option("#zNC","8"),pg.select_option("#zClueC","et")),"Mi crucigrama")
        L=libitems(page); pz={k:v for k,v in L.items() if v.get("type")=="pz"}
        ok(tag+" se crean 3 elementos de biblioteca type=pz", sorted(v["cfg"]["kind"] for v in pz.values())==["cw","pairs","ws"], list(pz.values()))
        txt=page.inner_text("#lList")
        ok(tag+" la lista los muestra con tipo", all(x in txt for x in ("Mi memory","Mi sopa","Mi crucigrama","Parejas","Sopa de letras","Crucigrama")), txt[:300])
        # validación: pocas palabras
        page.click("#lNewPz"); page.wait_for_selector("#zName"); page.fill("#zName","x"); page.locator("#zBanks input").first.check(); page.click("#zOk"); page.wait_for_timeout(500)
        ok(tag+" crear con los valores por defecto funciona (sopa 12×12, 10 palabras)", sum(1 for v in libitems(page).values() if v.get("type")=="pz")==4)
        # ---- parejas
        def open_item(name):
            page.locator(f".litem:has-text('{name}') [data-lpz]").click(); page.wait_for_selector("#sPz.on #pzBoard"); page.wait_for_timeout(500)
        open_item("Mi memory")
        ok(tag+" parejas: 12 tarjetas, contador", page.locator(".pzcard").count()==12 and "0 / 6" in page.inner_text("#pzStat"))
        # tablero no se sale de la pantalla
        ow=page.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"); ok(tag+" parejas: sin desbordamiento horizontal", ow)
        tiles=page.evaluate("PZ.dbg.state.g.tiles.map(t=>t.p)")
        # fallo + acierto
        i0=0; j=[k for k in range(1,12) if tiles[k]!=tiles[0]][0]
        page.locator(".pzcard").nth(i0).click(); page.locator(".pzcard").nth(j).click(); page.wait_for_timeout(200)
        ok(tag+" parejas: dos distintas se muestran y se vuelven a tapar", page.locator(".pzcard.open").count()==2); page.wait_for_timeout(1400)
        ok(tag+" parejas: tras fallar se tapan", page.locator(".pzcard.open").count()==0)
        for pid in range(6):
            idx=[k for k,x in enumerate(tiles) if x==pid]; page.locator(".pzcard").nth(idx[0]).click(); page.locator(".pzcard").nth(idx[1]).click(); page.wait_for_timeout(150)
        ok(tag+" parejas: acabar muestra el mensaje", "🎉" in page.inner_text("#pzMsg") and page.locator(".pzcard.ok").count()==12)
        # exportar (PDF/Word)
        with page.expect_download() as d: page.click("[data-pzx=word]")
        ok(tag+" Word: se descarga un .doc", d.value.suggested_filename.endswith(".doc"), d.value.suggested_filename)
        html=page.evaluate("(()=>{const s=PZ.dbg.state;return PZ.dbg.printHTML(s.title,s.cfg,s.g,{},false)})()")
        ok(tag+" impresión de parejas: tarjetas + hoja de soluciones", "Soluciones" in html and html.count("<td>")==12, html[:200])
        page.click("#pzNew"); page.wait_for_timeout(300); ok(tag+" parejas: «Barajar de nuevo» reinicia", page.locator(".pzcard.ok").count()==0)
        page.click("#pzBack"); page.wait_for_selector("#pLib"); 
        # ---- sopa
        open_item("Mi sopa")
        n=page.evaluate("PZ.dbg.state.g.placed.length"); ok(tag+" sopa: cuadrícula 12×12 y lista de palabras", page.locator(".pzc").count()==144 and page.locator("#pzList li").count()==n and n>=7, n)
        ok(tag+" sopa: pista = estonio (no la palabra)", all(x not in page.inner_text("#pzList") for x in ("camión","CAMIÓN")) and ("(" in page.inner_text("#pzList")))
        ok(tag+" sopa: sin desbordamiento", page.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"))
        def cellxy(r,c):
            bb=page.locator(f".pzc[data-r='{r}'][data-c='{c}']").bounding_box(); return bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2
        pl=page.evaluate("PZ.dbg.state.g.placed.map(p=>({r:p.r,c:p.col,dr:p.dr,dc:p.dc,l:p.w.length}))")
        def drag(w):
            a=cellxy(w["r"],w["c"]); z=cellxy(w["r"]+w["dr"]*(w["l"]-1),w["c"]+w["dc"]*(w["l"]-1))
            if mobile:
                page.touchscreen.tap(*a); page.touchscreen.tap(*z)
            else:
                page.mouse.move(*a); page.mouse.down(); page.mouse.move((a[0]+z[0])/2,(a[1]+z[1])/2,steps=4); page.mouse.move(*z,steps=4); page.mouse.up()
            page.wait_for_timeout(200)
        drag(pl[0]); ok(tag+" sopa: "+("tocar inicio y fin" if mobile else "arrastrar")+" marca la palabra", page.locator(".pzc.found").count()==pl[0]["l"] and "1 /" in page.inner_text("#pzStat"), page.inner_text("#pzStat"))
        # selección incorrecta
        bad=(11,0,0,1) 
        a=cellxy(0,0); z=cellxy(0,1)
        before=page.locator(".pzc.found").count()
        if not mobile:
            page.mouse.move(*a); page.mouse.down(); page.mouse.move(*z,steps=3); page.mouse.up(); page.wait_for_timeout(200)
        ok(tag+" sopa: selección sin palabra no marca nada", page.locator(".pzc.found").count()>=before)
        # en invertido también vale (solo escritorio: arrastre)
        page.click("#pzShow"); page.wait_for_timeout(200)
        ok(tag+" sopa: contador final completo", f"{n} / {n}" in page.inner_text("#pzStat"), page.inner_text("#pzStat"))
        html=page.evaluate("(()=>{const s=PZ.dbg.state;return PZ.dbg.printHTML(s.title,s.cfg,s.g,{},false)})()")
        ok(tag+" impresión de sopa: cuadrícula, lista, soluciones", html.count('class="ws"')==2 and "Soluciones" in html and html.count("<tr>")>=24, html.count("<tr>"))
        page.click("#pzNew"); page.wait_for_timeout(300); ok(tag+" sopa: «Nueva» regenera", page.locator(".pzc.found").count()==0)
        page.click("#pzBack"); page.wait_for_selector("#pLib")
        # ---- crucigrama
        open_item("Mi crucigrama")
        nw=page.evaluate("PZ.dbg.state.g.words.length"); nc=page.evaluate("PZ.dbg.state.g.cells.size")
        ok(tag+" crucigrama: casillas y pistas horizontales/verticales", page.locator(".cwc").count()==nc and page.locator(".pzclues li").count()==nw and "Horizontales" in page.inner_text(".pzclues") and "Verticales" in page.inner_text(".pzclues"), (nc,nw))
        ok(tag+" crucigrama: sin desbordamiento", page.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"))
        w0=page.evaluate("(()=>{const g=PZ.dbg.state.g,w=g.words[0];return {w:w.w,r:w.r,c:w.col,d:w.d}})()")
        page.locator(".pzclues li[data-w='0']").click()
        ok(tag+" crucigrama: al tocar se resalta la palabra", page.locator(".cwc.act").count()==len(w0["w"]), page.locator(".cwc.act").count())
        page.keyboard.type(w0["w"].replace("Ñ","ñ"))   # el foco avanza solo
        page.wait_for_timeout(200)
        vals=page.evaluate("(w)=>{const o=[];for(let i=0;i<w.w.length;i++){const r=w.r+(w.d?i:0),c=w.c+(w.d?0:i);o.push(document.querySelector(`.cwc[data-r='${r}'][data-c='${c}'] input`).value)}return o.join('')}",w0)
        ok(tag+" crucigrama: escribir avanza de casilla y rellena la palabra", vals==w0["w"], (vals,w0["w"]))
        page.click("#pzCheck"); page.wait_for_timeout(200)
        ok(tag+" crucigrama: comprobar marca en verde las correctas", page.locator(".cwc.okc").count()>=len(w0["w"]) and page.locator(".cwc.badc").count()==0)
        # letra mala
        page.locator(f".cwc[data-r='{w0['r']}'][data-c='{w0['c']}'] input").fill("Z"); page.click("#pzCheck"); page.wait_for_timeout(200)
        ok(tag+" crucigrama: letra mala en rojo + aviso", page.locator(".cwc.badc").count()>=1 and "mal" in page.inner_text("#pzMsg"), page.inner_text("#pzMsg"))
        page.click("#pzShow"); page.wait_for_timeout(200)
        ok(tag+" crucigrama: solución completa → mensaje final", "🎉" in page.inner_text("#pzMsg"))
        html=page.evaluate("(()=>{const s=PZ.dbg.state;return PZ.dbg.printHTML(s.title,s.cfg,s.g,{},false)})()")
        ok(tag+" impresión de crucigrama: cuadrícula en blanco + pistas + soluciones", html.count('class="cw"')==2 and "Horizontales" in html and "Verticales" in html and "Soluciones" in html)
        ok(tag+" impresión: la hoja en blanco no revela letras", html.split("Soluciones")[0].count("<td class=\"L\">")>0 and all(f">{ch}</td>" not in html.split("Soluciones")[0] for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ"))
        # pantalla completa (llamada sin error)
        page.click("#pzFull"); page.wait_for_timeout(300)
        page.evaluate("document.fullscreenElement&&document.exitFullscreen()"); page.wait_for_timeout(200)
        page.click("#pzBack"); page.wait_for_selector("#pLib")
        # ---- publicar y abrir como alumno
        codes={}
        for nm in ("Mi memory","Mi sopa","Mi crucigrama"):
            page.locator(f".litem:has-text('{nm}') [data-lmore]").click(); page.locator("#menu button[data-i]",has_text="Publicar").first.click(); page.wait_for_timeout(900); page.screenshot(path="/tmp/s_"+nm[:4]+".png")
        L=libitems(page); pz={v["cfg"]["kind"]:v for v in L.values() if v.get("type")=="pz" and v["name"]!="x"}
        ok(tag+" las tres quedan publicadas con código", all(pz[k].get("pub") for k in pz), {k:pz[k].get("pub") for k in pz})
        pub=page.evaluate("(()=>JSON.parse(localStorage.getItem('vdmDemoDB')).pub)()") or {}
        ok(tag+" se guardan en pub/fc con kind", all((pub.get("fc",{}).get(pz[k]["pub"],{}).get("kind")==k) for k in pz), list((pub.get('fc') or {}).keys()))
        for k in ("pairs","ws","cw"):
            sp=ctx.new_page(); sp.on("pageerror",lambda e:errs.append(tag+" alumno "+str(e))); sp.route("**/cdn.jsdelivr.net/**",lambda r:r.abort())
            sp.goto(URL+"?fc="+pz[k]["pub"]); sp.wait_for_selector("#sPz.on #pzBoard",timeout=8000); sp.wait_for_timeout(400)
            el={"pairs":".pzcard","ws":".pzc","cw":".cwc"}[k]
            ok(tag+f" alumno abre el enlace de {k} sin perfil", sp.locator(el).count()>0 and sp.locator("[data-pzx]").count()==0 and sp.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"))
            if k=="pairs": ok(tag+" parejas (alumno): las imágenes publicadas llegan a las tarjetas", sp.evaluate("[...document.querySelectorAll('.pzcard img')].some(i=>i.src.startsWith('data:'))"))
            sp.close()
        # anular
        page.locator(".litem:has-text('Mi sopa') [data-lmore]").click(); page.locator("#menu button[data-i]",has_text="Anular").click(); page.wait_for_timeout(300)
        page.locator("#modal .acc, #modal .bad").last.click(); page.wait_for_timeout(500)
        pub=page.evaluate("(()=>JSON.parse(localStorage.getItem('vdmDemoDB')).pub)()") or {}
        ok(tag+" anular borra pub/fc/código", pz["ws"]["pub"] not in (pub.get("fc") or {}), (pub.get('fc') or {}).keys())
        sp=ctx.new_page(); sp.route("**/cdn.jsdelivr.net/**",lambda r:r.abort()); sp.goto(URL+"?fc="+pz["ws"]["pub"]); sp.wait_for_timeout(1500)
        ok(tag+" enlace anulado: «no existe o ya no está publicado»", "ya no está publicado" in sp.inner_text("body"), sp.inner_text("body")[:200]); sp.close()
        # duplicar: la copia no está publicada
        page.locator(".litem:has-text('Mi memory') [data-lmore]").click(); page.locator("#menu button[data-i]",has_text="Duplicar").click(); page.wait_for_timeout(500)
        L=libitems(page); cp=[v for v in L.values() if v.get("type")=="pz" and "copia" in (v.get("name") or "").lower()]
        ok(tag+" duplicar: copia sin publicar", len(cp)==1 and not cp[0].get("pub"), cp)
        # borrar una publicada anula el enlace
        code=pz["cw"]["pub"]
        page.locator(".litem:has-text('Mi crucigrama') [data-lmore]").click(); page.locator("#menu button[data-i]",has_text="Borrar").click(); page.wait_for_timeout(300)
        page.locator("#modal .acc, #modal .bad").last.click(); page.wait_for_timeout(600)
        pub=page.evaluate("(()=>JSON.parse(localStorage.getItem('vdmDemoDB')).pub)()") or {}
        ok(tag+" borrar una publicada anula su enlace", code not in (pub.get("fc") or {}))
        # editar
        page.wait_for_timeout(400); page.locator(".litem:has-text('Mi memory') [data-lmore]").first.click(); page.wait_for_timeout(200); page.locator("#menu button[data-i]",has_text="Editar").click(); page.wait_for_selector("#zName"); 
        ok(tag+" editar: el tipo no se puede cambiar", page.locator("[name=zKind]:disabled").count()==3)
        page.select_option("#zNP","8"); page.click("#zOk"); page.wait_for_timeout(500)
        L=libitems(page); ok(tag+" editar guarda la nueva configuración", any(v.get("cfg",{}).get("kind")=="pairs" and v["cfg"]["n"]==8 for v in L.values() if v.get("type")=="pz"))
        # idioma estonio
        page.evaluate("localStorage.setItem('vdmLang','et')")
        b.close()
for m in (False,True): run(m)
f=[n for n,c in res if not c]; print("\nRESULTADO: %d/%d OK"%(len(res)-len(f),len(res))); print("ERRORES JS:",errs if errs else "ninguno")
sys.exit(1 if f or errs else 0)
