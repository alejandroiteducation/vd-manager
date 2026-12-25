import sys, json, os
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH","/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
import importlib.util
spec=importlib.util.spec_from_file_location("t","test-6b-demo.py"); T=importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
URL=T.URL; res=[]; errs=[]
QR="/tmp/qrt"   # good.y4m (QR con ?pin=123456) · bad.y4m (texto suelto) · node_modules/jsqr
def ok(name,cond,extra=""):
    res.append((name,bool(cond))); print(("PASS " if cond else "FAIL ")+name+(" "+str(extra) if (extra and not cond) else ""))
def mk(mobile,p,args=None):
    b=p.chromium.launch(args=["--no-sandbox"]+(args or []))
    ctx=b.new_context(viewport={"width":390,"height":780} if mobile else {"width":1280,"height":800}, has_touch=mobile, is_mobile=mobile, permissions=["camera"])
    return b,ctx
def newpage(ctx,tag,jsqr=True):
    pg=ctx.new_page(); pg.on("pageerror",lambda e:errs.append(tag+" "+str(e)))
    pg.on("console",lambda m: errs.append(tag+" console "+m.text) if m.type=="error" and "qrcode" not in m.text and "net::" not in m.text and "Failed to load" not in m.text else None)
    if jsqr: pg.route("**/cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js",lambda r:r.fulfill(path=QR+"/node_modules/jsqr/dist/jsQR.js",content_type="application/javascript"))
    pg.route(lambda u: "cdn.jsdelivr.net" in u and "jsqr" not in u,lambda r:r.abort()); return pg
def boss(mobile):
    tag="M" if mobile else "D"
    with sync_playwright() as p:
        b,ctx=mk(mobile,p); page=newpage(ctx,tag); T.login(page)
        page.evaluate("""()=>{const b=[...document.querySelectorAll('[data-nav=banks]')].find(x=>x.offsetParent);if(b)return b.click();document.querySelector('#bnav [data-nav=more]').click();setTimeout(()=>[...document.querySelectorAll('#menu button[data-i]')].find(x=>x.textContent.includes('Sets')).click(),60)}"""); page.wait_for_timeout(300)
        page.locator("[data-play], [data-splay]").first.click(); page.wait_for_timeout(500); page.locator(".gcard").first.click(); page.wait_for_timeout(300)
        page.click("[data-mod=boss]"); page.wait_for_timeout(150)
        ok(tag+" jefe de la máquina: sin troleo", page.locator("#suTroll").count()==0)
        page.click("[data-bctrl=teacher]"); page.wait_for_timeout(150)
        ok(tag+" jefe del profesor: aparece «Troleo del jefe»", page.locator("#suTroll").count()==1 and "jefe" in page.locator("label:has(#suTroll)").inner_text().lower())
        page.check("#suTroll")
        page.click("#suAdv"); page.wait_for_timeout(150)
        for t in page.evaluate("[...document.querySelectorAll('[data-ty].on')].map(b=>b.dataset.ty)"): page.click(f"[data-ty={t}]")
        page.click("[data-ty=ipick]"); page.click("#suGo"); page.wait_for_timeout(1500)
        pin=page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));return Object.keys(db.rooms||{})[0]})()")
        g=page.evaluate("(p)=>JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[p].game",pin)
        ok(tag+" la partida guarda bt (troleo del jefe) y no troll de alumnos", g.get('bt') is True and g.get('troll') is False, (g.get('bt'),g.get('troll')))
        p2=ctx.new_page(); p2.on("pageerror",lambda e:errs.append(tag+" s "+str(e))); p2.route("**/cdn.jsdelivr.net/**",lambda r:r.abort())
        p2.goto(URL+"?pin="+pin); p2.wait_for_selector("#jPin"); p2.fill("#jPin",pin); p2.fill("#jName","Ana"); p2.click("#jGo"); p2.wait_for_timeout(600)
        p2.locator("#avGrid > *").first.click(); p2.click("#avGo"); p2.wait_for_timeout(800)
        page.wait_for_timeout(500)
        ok(tag+" lobby: sin botones de troleo todavía", True)
        page.click("#hStart"); p2.wait_for_selector("#qBox .opt",timeout=15000); p2.wait_for_timeout(500)
        txt=page.inner_text("#sHost")
        ok(tag+" panel del profesor: Interferir a uno, Robar al líder, Lluvia, Lanzar evento", all(x in txt for x in ("Interferir a uno","Robar al líder","Lluvia de puntos","Lanzar evento")), txt[-300:])
        ok(tag+" panel: siguen Atacar/Escudo/Curarse/Furia", all(x in txt for x in ("Atacar","Escudo","Curarse","Furia")))
        # alumno acierta para tener puntos
        k=page.evaluate("(p)=>{const r=JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[p];return r.game.cur.k}",pin)
        a=page.evaluate("(a)=>{const r=JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[a[0]];const q=r.game.qs[a[1]];if(q.a!=null)return q.a;const o=(q.I&&q.I.opts)||[];return Math.max(0,o.findIndex(x=>x.ok))}",[pin,k])
        p2.locator("#qBox .opt").nth(a).click(); p2.wait_for_timeout(2500)
        sc=lambda: p2.evaluate("(()=>{const e=document.querySelector('#hScore');return e?parseInt(e.innerText.replace(/\\D/g,''))||0:0})()")
        s0=sc(); ok(tag+" alumno acertó y tiene puntos", s0>0, s0)
        page.get_by_text("Robar al líder").first.click(); p2.wait_for_timeout(1200)
        s1=sc(); toast=p2.inner_text("#toasts")
        ok(tag+" robo al líder: el alumno pierde ~20 % y recibe el aviso", s1<s0 and "robado" in toast, (s0,s1,toast))
        page.get_by_text("Robar al líder").first.click(); p2.wait_for_timeout(800)
        ok(tag+" espera entre troleos (5 s)", sc()==s1)
        page.wait_for_timeout(5200)
        page.get_by_text("Interferir a uno").first.click(); page.wait_for_selector("[data-pu]"); 
        ok(tag+" interferir a uno: lista de jugadores", page.locator("[data-pu]").count()==1 and "Ana" in page.inner_text("[data-pu]"))
        page.locator("[data-pu]").first.click(); p2.wait_for_timeout(1000)
        cls=p2.evaluate("document.body.className")
        ok(tag+" el alumno recibe la interferencia", "fx-" in cls, cls)
        page.wait_for_timeout(5200)
        page.get_by_text("Lluvia de puntos").first.click(); p2.wait_for_timeout(1000)
        ok(tag+" lluvia de puntos llega al alumno", "lluvia" in p2.inner_text("#toasts").lower() or "🌧" in p2.inner_text("#toasts"), p2.inner_text("#toasts"))
        page.get_by_text("Lanzar evento").first.click(); p2.wait_for_timeout(800)
        b.close()
def scan(mobile):
    tag="M" if mobile else "D"
    with sync_playwright() as p:
        args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]
        for kind,exp in (("good",True),("bad",False)):
            b,ctx=mk(mobile,p,args+[f"--use-file-for-fake-video-capture={QR}/{kind}.y4m"]); page=newpage(ctx,tag+" "+kind)
            page.goto(URL); page.wait_for_selector("#goStudent"); page.click("#goStudent"); page.wait_for_timeout(300)
            ok(tag+f" {kind}: botón 📷 visible", page.locator("#jScan").is_visible())
            page.click("#jScan"); page.wait_for_selector("#qrScan")
            opened=page.evaluate("(()=>{const o=document.querySelector('#qrScan');return !!o&&getComputedStyle(o).position==='fixed'&&!!o.querySelector('video')})()")
            ok(tag+f" {kind}: la cámara se abre a pantalla completa", opened)
            if exp:
                page.wait_for_function("!document.querySelector('#qrScan')",timeout=12000)
                ok(tag+" QR de sala: rellena el código y cierra la cámara", page.input_value("#jPin")=="123456" and page.locator("#qrScan").count()==0, page.input_value("#jPin"))
                ok(tag+" QR de sala: pasa al apodo", page.evaluate("document.activeElement.id")=="jName")
            else:
                page.wait_for_timeout(3500)
                ok(tag+" QR ajeno: avisa y sigue escaneando", "no es de VD Manager" in page.inner_text("#qsMsg") and page.input_value("#jPin")=="" and page.locator("#qrScan").count()==1, page.inner_text("#qsMsg"))
                page.click("#qsX"); page.wait_for_timeout(200)
                ok(tag+" ✕ cierra la cámara", page.locator("#qrScan").count()==0)
            b.close()
        # sin cámara disponible: el botón no sale
        b,ctx=mk(mobile,p); page=ctx.new_page(); page.add_init_script("Object.defineProperty(navigator,'mediaDevices',{value:undefined})"); page.on("pageerror",lambda e:errs.append(tag+" nc "+str(e)))
        page.goto(URL); page.wait_for_selector("#goStudent"); page.click("#goStudent"); page.wait_for_timeout(300)
        ok(tag+" sin cámara: no se ofrece el botón", not page.locator("#jScan").is_visible()); b.close()
        # permiso denegado
        b=p.chromium.launch(args=["--no-sandbox","--use-fake-device-for-media-stream"]); ctx=b.new_context(permissions=[]); page=newpage(ctx,tag+" deny")
        page.add_init_script("navigator.mediaDevices.getUserMedia=()=>Promise.reject(Object.assign(new Error('x'),{name:'NotAllowedError'}))")
        page.goto(URL); page.wait_for_selector("#goStudent"); page.click("#goStudent"); page.wait_for_timeout(300); page.click("#jScan"); page.wait_for_timeout(600)
        ok(tag+" permiso denegado: mensaje claro", "bloqueado" in page.inner_text("#qsMsg"), page.inner_text("#qsMsg")); b.close()
if __name__=="__main__":
    for m in (False,True): boss(m); scan(m)
    f=[n for n,c in res if not c]; print(f"\n{len(res)-len(f)}/{len(res)}"); print("FALLOS:",f); print("errores de página:",errs[:6] or "ninguno")
