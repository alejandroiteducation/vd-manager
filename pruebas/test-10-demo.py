import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH","/opt/pw-browsers")
import importlib.util
spec=importlib.util.spec_from_file_location("t6","test-6b-demo.py"); t6=importlib.util.module_from_spec(spec)
sys.argv=[sys.argv[0]]; src=open("test-6b-demo.py",encoding="utf-8").read().split("\nif __name__")[0]
exec(compile(src,"t6","exec"),t6.__dict__)
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
ok=t6.ok; vis=t6.vis; errs=t6.errs
def run(mobile):
    tag="M" if mobile else "D"
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--no-sandbox"])
        ctx=b.new_context(viewport={"width":390,"height":780} if mobile else {"width":1280,"height":800}, has_touch=mobile, is_mobile=mobile)
        page=ctx.new_page(); page.on("pageerror",lambda e:errs.append(tag+" "+str(e)))
        page.route("**/cdn.jsdelivr.net/**",lambda r:r.abort())
        t6.login(page)
        # --- guía
        (page.locator("[data-nav=more]:visible").first.click() if mobile else page.locator("[data-nav=guide]:visible").first.click()); page.wait_for_timeout(300)
        if mobile: page.locator("text=Guía rápida >> visible=true").first.click(); page.wait_for_timeout(300)
        ok(tag+" guía abre con 7 bloques", vis(page,"#mbox") and page.locator("#mbox h3").count()==7)
        page.click("#mbox [data-close]"); page.wait_for_timeout(200)
        # --- estadística por ficha en el editor + ajuste
        page.evaluate("""()=>{const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB'));
          db.teachers[u].stats={b1:{'w:camion':{n:20,ok:5},'w:arbol':{n:4,ok:1}}}; localStorage.setItem('vdmDemoDB',JSON.stringify(db));}""")
        page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(800)
        page.evaluate("""()=>{const b=[...document.querySelectorAll('[data-nav=banks]')].find(x=>x.offsetParent);if(b)return b.click();document.querySelector('#bnav [data-nav=more]').click();setTimeout(()=>[...document.querySelectorAll('#menu button[data-i]')].find(x=>x.textContent.includes('Sets')).click(),60)}"""); page.wait_for_timeout(300)
        page.locator(".bcard .bname[data-open], .bcard .bname[data-sopen]").first.click()   # 13.0: el centro de la tarjeta ya no abre el editor; page.wait_for_timeout(600)
        page.wait_for_timeout(900)   # 14C: el editor nuevo (#seList) enseña el % en cada pregunta
        txt=page.inner_text("#eTable") if vis(page,"#eTable") else page.inner_text("#seList") if vis(page,"#seList") else ""
        ok(tag+" editor: % de aciertos de la ficha con ≥ 10 intentos (25 %)", "25 %" in txt)
        ok(tag+" editor: sin % con < 10 intentos (árbol)", txt.count(" %")==1, txt.count(" %"))
        # --- ajustes: dificultad real
        page.locator("[data-nav=settings]:visible").first.click() if not mobile else (page.locator("[data-nav=more]:visible").first.click(), page.locator("text=Ajustes >> visible=true").first.click())
        page.wait_for_timeout(300)
        ok(tag+" Ajustes: casilla dificultad real", vis(page,"#sRd")); page.check("#sRd")
        ok(tag+" Ajustes: se recuerda", page.evaluate("JSON.parse(localStorage.getItem('vdmRealDiff'))")==True)
        # --- picker con dw
        r=page.evaluate("""()=>{const qs=[];for(let i=0;i<12;i++)qs.push({ck:'w:p'+i,t:'x',dw:i==0?1.5:i==1?0.8:undefined});
          const cnt={};const P=window.QG.picker(qs,0);for(let n=0;n<6000;n++){const i=P.next();cnt[i]=(cnt[i]||0)+1;P.result(i,true);}return [cnt[0],cnt[1],cnt[2]];}""") if page.evaluate("!!window.QG") else None
        ok(tag+" picker: b4.1 «bolsa»: todos los ítems salen lo mismo (el peso solo ordena dentro de cada ronda)", r and r[0]==r[1]==r[2]==500, r)
        # --- pizarra
        page.locator("[data-nav=games]:visible").first.click(); page.wait_for_timeout(300)
        page.locator("button:has-text(\"Pizarra\"):visible").first.click(); page.wait_for_selector("#sBoard.on"); page.wait_for_timeout(400)
        ok(tag+" pizarra: ajuste de tiempo por pregunta", page.locator("[data-btm]").count()==3)
        page.locator(".bp").first.click(); page.wait_for_timeout(200)
        page.click("[data-btm=fixed]"); page.wait_for_timeout(200)
        page.fill("#bdT","5"); 
        page.evaluate("""()=>{[...document.querySelectorAll('[data-ty]')].forEach(b=>{if(!b.classList.contains('on')&&b.dataset.ty==='ipick')b.click()})}""")
        # v0.39-b6: las de escribir y hablar las marca el profe y no llevan cuenta atrás (bdManual): fuera, para que la 1.ª la lleve siempre
        page.evaluate("""()=>{[...document.querySelectorAll('[data-ty].on')].forEach(b=>{const T=window.QG&&QG.TYPES[b.dataset.ty];if(T&&(['wr','hu','vo'].includes(T.k)||b.dataset.ty==='anagrama'))b.click()})}""")
        page.click("[data-bf]") if False else None
        page.click("#bdGo"); page.wait_for_timeout(600)
        if page.locator("#bdSpin").count(): page.click("#bdSpin"); page.wait_for_timeout(6800)
        import os as _o
        if _o.environ.get("DBG"): print("BD", page.evaluate("(()=>{const B=GM._bd();const q=B.qs[B.i];return JSON.stringify({i:B.i,n:B.qs.length,t:q&&q.t,tipo:q&&q.I&&q.I.tipo,tm:q&&q.tm,spun:B.spun,res:B.res,cfg:B.cfg.tmode,timer:B.cfg.timer})})()"))
        ok(tag+" pizarra: cuenta atrás visible", vis(page,"#bdClk"))
        page.wait_for_timeout(5800)
        ok(tag+" pizarra: al agotarse puntúa fallo y enseña solución", page.locator(".bdres").count()==1 and "rbad" in (page.get_attribute("#bdQ","class") or ""))
        b.close()
for m in (False,True): run(m)
print(sum(1 for _,c in t6.res if c),"correctas,",sum(1 for _,c in t6.res if not c),"fallos"); print("ERRORES:",errs[:5])
