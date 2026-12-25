import sys, json, os
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH","/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
import importlib.util
spec=importlib.util.spec_from_file_location("t","test-6b-demo.py"); T=importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
URL=T.URL; res=[]; errs=[]
def ok(name,cond,extra=""):
    res.append((name,bool(cond))); print(("PASS " if cond else "FAIL ")+name+(" "+str(extra) if (extra and not cond) else ""))
MK_FILES="""async (names)=>{ const out=[]; for(const n of names){ const c=document.createElement('canvas'); c.width=c.height=200; const x=c.getContext('2d'); x.fillStyle='#'+Math.floor(Math.random()*0xffffff).toString(16).padStart(6,'0'); x.fillRect(0,0,200,200); x.fillStyle='#fff'; x.fillRect(50,50,100,100); const b=await new Promise(r=>c.toBlob(r,'image/png')); out.push(new File([b],n,{type:'image/png'})); } window.__files=out; return out.length }"""
def seed2(page):
    page.evaluate("""()=>{ const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB')); const me=db.teachers[u];
      me.banks.b2={name:'Set sin fotos',cat:'',n:3,nw:3,nq:0,createdAt:2,updatedAt:2,folder:''}; me.cards.b2={}; ['silla','libro','puerta'].forEach((w,i)=>me.cards.b2['x'+i]={type:'word',es:w,et:w+'_et',pos:i});
      localStorage.setItem('vdmDemoDB',JSON.stringify(db)); }""")
def open_set(page,name):
    page.evaluate("""()=>{const b=[...document.querySelectorAll('[data-nav=banks]')].find(x=>x.offsetParent);if(b)return b.click();document.querySelector('#bnav [data-nav=more]').click();setTimeout(()=>[...document.querySelectorAll('#menu button[data-i]')].find(x=>x.textContent.includes('Sets')).click(),60)}"""); page.wait_for_timeout(300)
    page.locator(".bcard,.bitem").filter(has_text=name).locator("[data-open], [data-sopen]").first.click(); page.wait_for_selector("#pEdit", state="visible"); page.wait_for_timeout(500)
def run(mobile):
    tag="M" if mobile else "D"
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--no-sandbox"])
        ctx=b.new_context(viewport={"width":390,"height":780} if mobile else {"width":1280,"height":800}, has_touch=mobile, is_mobile=mobile)
        page=ctx.new_page(); page.on("pageerror",lambda e:errs.append(tag+" "+str(e))); page.on("console",lambda m: errs.append(tag+" console "+m.text) if m.type=="error" and "qrcode" not in m.text and "net::" not in m.text and "Failed to load" not in m.text else None)
        page.route("**/cdn.jsdelivr.net/**",lambda r:r.abort())
        # ---- beta
        page.goto(URL); page.wait_for_selector("#goTeacher")
        ok(tag+" fin de la beta (v0.19): «Crear mi cuenta» visible en inicio", page.locator("#goAlta").is_visible())
        ok(tag+" beta: entrar con mi cuenta sigue", page.locator("#goAcc").is_visible())
        page.goto(URL+"?alta=ABC123"); page.wait_for_timeout(800)
        ok(tag+" fin de la beta (v0.19): ?alta= ya no avisa de la beta", "beta" not in (page.inner_text("#homeErr") if page.locator("#homeErr").count() else "").lower())
        page.goto(URL); page.wait_for_selector("#goAcc"); page.click("#goAcc"); page.wait_for_timeout(300)
        ok(tag+" fin de la beta (v0.19): «crear cuenta» en la pantalla de acceso", page.locator("#aAlta").is_visible())
        T.login_old(page); seed2(page); page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(600)
        # ---- sets (ES)
        ok(tag+" sets: navegación dice Actividades (v0.22)", "actividades" in page.locator("[data-nav=banks]").first.text_content().lower(), page.locator("[data-nav=banks]").first.text_content())
        page.evaluate("""()=>{const b=[...document.querySelectorAll('[data-nav=banks]')].find(x=>x.offsetParent);if(b)return b.click();document.querySelector('#bnav [data-nav=more]').click();setTimeout(()=>[...document.querySelectorAll('#menu button[data-i]')].find(x=>x.textContent.includes('Sets')).click(),60)}"""); page.wait_for_timeout(300)
        txt=page.inner_text("#sDash")
        ok(tag+" sets: ya no sale «banco» en Mis sets", "banco" not in txt.lower().replace("banco prueba",""), [l for l in txt.split("\n") if "anco" in l][:3])
        # ---- selección múltiple
        open_set(page,"Banco prueba")
        ok(tag+" editor: casilla por ficha y «seleccionar todas»", page.locator("#eTable input[data-sel]:not([disabled])").count()==8 and page.locator("#eSelAll").count()==1)
        ok(tag+" editor: ▶ Jugar y 📝 Deberes siguen como botones grandes", page.locator("#eaPlay").is_visible() and page.locator("#eaHw").is_visible())
        ok(tag+" editor: barra oculta sin selección", not page.locator("#eSelBar.on").count())
        page.locator("#eTable input[data-sel]").nth(1).click(); page.locator("#eTable input[data-sel]").nth(3).click(modifiers=["Shift"]); page.wait_for_timeout(150)
        n=page.locator("#eTable input[data-sel]:checked").count()
        ok(tag+" selección: Mayús+clic marca el rango (3)", n==3, n)
        ok(tag+" barra con contador y acciones", page.locator("#eSelBar.on").count()==1 and "3" in page.inner_text("#eSelN") and all(page.locator(i).is_visible() for i in ("#eSelMove","#eSelCopy","#eSelDel","#eSelX")))
        page.click("#eSelAll"); page.wait_for_timeout(100)
        ok(tag+" seleccionar todas marca las 8", page.locator("#eTable input[data-sel]:checked").count()==8)
        page.click("#eSelAll"); page.wait_for_timeout(100)
        ok(tag+" quitar todas desmarca y oculta la barra", page.locator("#eTable input[data-sel]:checked").count()==0 and page.locator("#eSelBar.on").count()==0)
        cards=lambda bid: page.evaluate("(b)=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const u=Object.keys(db.teachers)[0];return Object.values(db.teachers[u].cards[b]||{}).map(c=>c.es||c.q)}",bid)
        # copiar 2 a «Set sin fotos»
        page.locator("#eTable input[data-sel]").nth(0).click(); page.locator("#eTable input[data-sel]").nth(1).click()
        page.click("#eSelCopy"); page.wait_for_selector("#cDest"); page.wait_for_timeout(200)
        ok(tag+" copiar: la ventana llega con las 2 marcadas", page.locator("#cList input:checked").count()==2 and "2" in page.inner_text("#cOk"))
        page.select_option("#cDest",label=page.locator("#cDest option").filter(has_text="Set sin fotos").inner_text()); page.click("#cOk"); page.wait_for_timeout(700)
        c2=cards("b2"); ok(tag+" copiar: llegan a «Set sin fotos» y siguen en el origen", len(c2)==5 and len(cards("b1"))==11 and 'camión' in c2, (c2,))
        # mover 2 (las mismas marcadas siguen?) -> marcar 2 nuevas
        page.locator("#eSelX").click()
        page.locator("#eTable input[data-sel]").nth(4).click(); page.locator("#eTable input[data-sel]").nth(5).click()
        page.click("#eSelMove"); page.wait_for_selector("#cDest"); page.wait_for_timeout(200)
        ok(tag+" mover: aviso y botón «Mover 2 fichas»", "Mover 2" in page.inner_text("#cOk") and "se quitan de esta actividad" in page.inner_text("#mbox"))
        page.select_option("#cDest",label=page.locator("#cDest option").filter(has_text="Set sin fotos").inner_text()); page.click("#cOk"); page.wait_for_timeout(900)
        ok(tag+" mover: quitadas del origen y añadidas al destino", len(cards("b1"))==9 and len(cards("b2"))==7, (len(cards("b1")),len(cards("b2"))))
        ok(tag+" mover: selección vacía tras mover", page.locator("#eSelBar.on").count()==0)
        # borrar 2 con confirmación y deshacer
        page.locator("#eTable input[data-sel]").nth(0).click(); page.locator("#eTable input[data-sel]").nth(1).click()
        page.click("#eSelDel"); page.wait_for_selector("#mOk"); page.click("#mOk"); page.wait_for_timeout(900)
        ok(tag+" borrar: 2 fichas fuera", len(cards("b1"))==7, len(cards("b1")))
        page.click("#eUndo"); page.wait_for_timeout(900)
        ok(tag+" borrar: ↶ las recupera", len(cards("b1"))==9, len(cards("b1")))
        # ---- pegado masivo de imágenes
        page.click("#eBack"); page.wait_for_timeout(300)
        open_set(page,"Set sin fotos")
        page.evaluate(MK_FILES,["silla.png","libro.png","tortuga.png","rana.png"])
        ok(tag+" imágenes: botón visible", page.locator("#eImgs").is_visible())
        page.evaluate("()=>{const dt=new DataTransfer(); window.__files.forEach(f=>dt.items.add(f)); document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}))}")
        page.wait_for_selector("#uOk"); page.wait_for_timeout(400)
        ok(tag+" imágenes: Ctrl+V abre la revisión con 4", page.locator(".uprow").count()==4)
        page.click("#uOk"); page.wait_for_selector("#nOk",timeout=8000); page.wait_for_timeout(300)
        ok(tag+" imágenes: ofrece 2 fichas nuevas (tortuga, rana)", page.locator("[data-nc]").count()==2 and "2" in page.inner_text("#nOk"), page.locator("[data-nc]").count())
        page.click("#nOk"); page.wait_for_timeout(1000)
        info=page.evaluate("()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const u=Object.keys(db.teachers)[0];return Object.values(db.teachers[u].cards.b2).map(c=>[c.es,!!c.img]) }")
        d=dict(info)
        ok(tag+" imágenes: silla y libro asignadas por nombre", d.get('silla') and d.get('libro'), info)
        ok(tag+" imágenes: tortuga y rana creadas con imagen", d.get('tortuga') and d.get('rana'), info)
        ok(tag+" imágenes: puerta sigue sin imagen (sin pareja)", d.get('puerta') is False, info)
        # arrastrar
        page.evaluate(MK_FILES,["puerta.png"])
        page.evaluate("()=>{const dt=new DataTransfer(); window.__files.forEach(f=>dt.items.add(f)); const el=document.querySelector('#pEdit'); el.dispatchEvent(new DragEvent('dragover',{dataTransfer:dt,bubbles:true,cancelable:true})); el.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}))}")
        page.wait_for_selector("#uOk"); page.click("#uOk"); page.wait_for_timeout(1000)
        info=dict(page.evaluate("()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const u=Object.keys(db.teachers)[0];return Object.values(db.teachers[u].cards.b2).map(c=>[c.es,!!c.img]) }"))
        ok(tag+" imágenes: arrastrar asigna puerta y no ofrece fichas nuevas", info.get('puerta') and page.locator("#nOk").count()==0, info)
        page.screenshot(path=f"/tmp/7a_edit_{tag}.png")
        # ---- ET
        page.evaluate("localStorage.setItem('vdmLang','et')")
        page.select_option("#langSel","et") if page.locator("#langSel").count() else None
        b.close()

def relflow(mobile, rit):
    tag=("M" if mobile else "D")+" "+rit
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--no-sandbox"])
        ctx=b.new_context(viewport={"width":390,"height":780} if mobile else {"width":1280,"height":800}, has_touch=mobile, is_mobile=mobile)
        page=ctx.new_page(); page.on("pageerror",lambda e:errs.append(tag+" "+str(e))); page.route("**/cdn.jsdelivr.net/**",lambda r:r.abort())
        T.login_old(page)
        # 14D: el motor juega todas las preguntas del set (los tipos solo eligen las formas de 🎲); para probar Relaciona se quitan las 3 preguntas propias
        page.evaluate("()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const u=Object.keys(db.teachers)[0];const c=db.teachers[u].cards.b1;for(const k of Object.keys(c))if((c[k].t||c[k].type)==='q')delete c[k];localStorage.setItem('vdmDemoDB',JSON.stringify(db))}")
        page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(500)
        page.evaluate("""()=>{const b=[...document.querySelectorAll('[data-nav=banks]')].find(x=>x.offsetParent);if(b)return b.click();document.querySelector('#bnav [data-nav=more]').click();setTimeout(()=>[...document.querySelectorAll('#menu button[data-i]')].find(x=>x.textContent.includes('Sets')).click(),60)}"""); page.wait_for_timeout(300)
        page.locator("[data-play], [data-splay]").first.click(); page.wait_for_timeout(500)
        page.locator(".gcard").first.click(); page.wait_for_timeout(300)
        page.click("[data-mod=ffa]"); page.click("#suAdv"); page.wait_for_timeout(200)
        page.click(f"[data-rit={rit}]")
        for t in page.evaluate("[...document.querySelectorAll('[data-ty].on')].map(b=>b.dataset.ty)"): page.click(f"[data-ty={t}]")
        page.click("[data-ty=match]"); page.click("#suGo"); page.wait_for_timeout(1500)
        pin=page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));return Object.keys(db.rooms||{})[0]})()")
        p2=ctx.new_page(); p2.on("pageerror",lambda e:errs.append(tag+" s "+str(e))); p2.route("**/cdn.jsdelivr.net/**",lambda r:r.abort())
        p2.goto(URL+"?pin="+pin); p2.wait_for_selector("#jPin"); p2.fill("#jPin",pin); p2.fill("#jName","Ana"); p2.click("#jGo"); p2.wait_for_timeout(600)
        p2.locator("#avGrid > *").first.click(); p2.click("#avGo"); p2.wait_for_timeout(800)
        page.wait_for_timeout(500); page.click("#hStart"); p2.wait_for_selector(".mtl",timeout=15000); p2.wait_for_timeout(500)
        css=lambda: p2.evaluate("(()=>{const e=document.querySelector('.mtl.sel');if(!e)return null;const cs=getComputedStyle(e),a=getComputedStyle(e,'::after');const r=e.getBoundingClientRect();const q=document.querySelector('#qBox').getBoundingClientRect();return {bc:cs.borderTopColor,bg:cs.backgroundColor,chk:a.content,inside:r.top>=q.top&&r.right<=q.right+8}})()")
        n=p2.locator(".mtl").count()
        for i in range(n):
            if p2.locator(".mtl.ok").count()>i: continue
            p2.locator(".mtl:not(.ok)").nth(0).click(); p2.wait_for_timeout(150)
            c=css()
            ok(f"{tag}: casilla {i+1} elegida en verde con ✓", c and c["bc"]=="rgb(11, 115, 85)" and '✓' in c['chk'], c)
            if i==0:
                ok(f"{tag}: la de arriba, ✓ dentro de la tarjeta", c and c['inside'], c); p2.screenshot(path=f"/tmp/rel_{tag.replace(' ','_')}.png")
                # fallo: probar derechas hasta ver rojo
                for j in range(p2.locator(".mtr").count()):
                    if p2.locator(".mtr.ok").count()>=1 and False: break
                    p2.locator(".mtr:not(.ok)").nth(j).click(); p2.wait_for_timeout(60)
                    if p2.locator(".mtl.wrong").count(): break
                    p2.wait_for_timeout(120)
                    if not p2.locator(".mtl.sel").count(): break
                if p2.locator(".mtl.wrong").count():
                    ok(f"{tag}: fallo en rojo y se mueve", p2.locator(".mtl.shake").count()>=1 and p2.locator(".mtr.wrong").count()==1)
                    p2.wait_for_timeout(700); ok(f"{tag}: tras el fallo se desmarcan las dos (v0.39-b7, R2)", css() is None)
                break
        b.close()
if __name__=="__main__":
    run(False); run(True)
    for m in (False,True):
        for r in ('dir','time'): relflow(m,r)
    f=[n for n,c in res if not c]; print(f"\n{len(res)-len(f)}/{len(res)}"); print("errores de página:",errs[:6] or "ninguno")
