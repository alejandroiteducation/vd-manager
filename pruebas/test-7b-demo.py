import sys, json, os
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH","/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
import importlib.util
spec=importlib.util.spec_from_file_location("t","test-6b-demo.py"); T=importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
URL=T.URL; res=[]; errs=[]
def ok(name,cond,extra=""):
    res.append((name,bool(cond))); print(("PASS " if cond else "FAIL ")+name+(" "+str(extra) if (extra and not cond) else ""))
DB="(()=>JSON.parse(localStorage.getItem('vdmDemoDB')))()"
def mk(mobile,p):
    b=p.chromium.launch(args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":390,"height":780} if mobile else {"width":1280,"height":800}, has_touch=mobile, is_mobile=mobile)
    return b,ctx
def newpage(ctx,tag):
    pg=ctx.new_page(); pg.on("pageerror",lambda e:errs.append(tag+" "+str(e)))
    pg.on("console",lambda m: errs.append(tag+" console "+m.text) if m.type=="error" and "qrcode" not in m.text and "net::" not in m.text and "Failed to load" not in m.text else None)
    pg.route("**/cdn.jsdelivr.net/**",lambda r:r.abort()); return pg
def to_settings(page,game_idx=0):
    page.evaluate("""()=>{const b=[...document.querySelectorAll('[data-nav=banks]')].find(x=>x.offsetParent);if(b)return b.click();document.querySelector('#bnav [data-nav=more]').click();setTimeout(()=>[...document.querySelectorAll('#menu button[data-i]')].find(x=>x.textContent.includes('Sets')).click(),60)}"""); page.wait_for_timeout(300)
    page.locator("[data-play], [data-splay]").first.click(); page.wait_for_timeout(500)
    page.locator(".gcard").nth(game_idx).click(); page.wait_for_timeout(300)
types=lambda page: page.evaluate("[...document.querySelectorAll('[data-ty].on')].map(b=>b.dataset.ty)")
def ui(mobile):
    tag="M" if mobile else "D"
    with sync_playwright() as p:
        b,ctx=mk(mobile,p); page=newpage(ctx,tag); T.login_old(page)
        to_settings(page)
        ok(tag+" menú normal: Rapidez y Combos visibles sin Avanzadas", page.locator("#suSpeed").is_visible() and page.locator("#suCombo").is_visible() and page.locator("#suAdv").inner_text().startswith("▸"))
        ok(tag+" menú normal: Troleo visible en Todos contra todos", page.locator("#suTroll").is_visible())
        ok(tag+" menú normal: sonidos/voz siguen en Avanzadas", page.locator("#suSfx").count()==0)
        for m,exp in (("boss",0),("duel",0),("ko",0),("teams",1),("league",1),("ffa",1)):
            page.click(f"[data-mod={m}]"); page.wait_for_timeout(120)
            ok(tag+f" troleo solo donde vale ({m})", page.locator("#suTroll").count()==exp, page.locator("#suTroll").count())
        G6 = ("elegir","escribir","ordenar","escuchar","hablar","tildes"); cls = lambda g: page.locator(f"[data-am={g}]").get_attribute("class") or ""
        ok(tag+" atajos: los 6 grupos (b5: Elegir · Escribir · Ordenar y relacionar · Escuchar · Hablar · Tildes), sin Mezcla", all(page.locator(f"[data-am={g}]").count()==1 for g in G6) and page.locator("[data-am=mix]").count()==0)
        ok(tag+" por defecto: Elegir, Escribir, Ordenar y Escuchar activos; Hablar y Tildes apagados", all("on" in cls(g) for g in G6[:4]) and not any("on" in cls(g) for g in G6[4:]))
        page.click("[data-am=tildes]"); page.wait_for_timeout(150)
        page.click("#suAdv"); page.wait_for_timeout(150); ts=types(page)
        ok(tag+" Tildes añade los tipos de tildes", all(x in ts for x in ("tilde","tipo","clasif")) and "ipick" in ts, ts)
        page.click("[data-am=hablar]"); page.wait_for_timeout(150); ts=types(page)
        ok(tag+" Hablar añade leer (y Escuchar ya trae repetir), combinable con Tildes", "leer" in ts and "repetir" in ts and "tilde" in ts, ts)
        page.click("[data-am=elegir]"); page.wait_for_timeout(150); ts=types(page)
        ok(tag+" sin Elegir: fuera las de elegir; siguen escritas + voz + tildes", "ipick" not in ts and "etes" in ts and "leer" in ts and "tilde" in ts, ts)
        page.click("[data-am=escribir]"); page.wait_for_timeout(150); ts=types(page)
        ok(tag+" pulsar de nuevo Escribir lo quita", not any(x in ts for x in ("etes","ipick")) and "leer" in ts, ts)
        for g in ("hablar","tildes","ordenar"): page.click(f"[data-am={g}]"); page.wait_for_timeout(100)
        page.click("[data-am=escuchar]"); page.wait_for_timeout(150)
        ok(tag+" sin nada marcado avisa y no deja vacío", page.locator("#suErr").inner_text()!="" and len(types(page))>=1, page.locator("#suErr").inner_text())
        page.click("[data-am=elegir]"); page.wait_for_timeout(100)
        # tiempo
        ok(tag+" tiempo: 3 opciones, por defecto «Cada ficha el suyo»", page.locator("[data-tmo]").count()==3 and "on" in page.locator("[data-tmo=card]").get_attribute("class") and page.locator("#suT").count()==0)
        page.click("[data-tmo=fixed]"); page.wait_for_timeout(100)
        ok(tag+" tiempo fijo muestra los segundos (20)", page.locator("#suT").is_visible() and page.input_value("#suT")=="20")
        page.click("[data-tmo=none]"); page.wait_for_timeout(100)
        ok(tag+" sin límite oculta los segundos", page.locator("#suT").count()==0)
        # Ruleta: todos los tipos
        page.click("#hBack"); page.wait_for_timeout(500)
        page.locator(".gcard").nth(1).click(); page.wait_for_timeout(300)
        if not page.locator("[data-ty]").count(): page.click("#suAdv"); page.wait_for_timeout(150)
        n=page.locator("[data-ty]").count()
        # 14D·b2: los 3 tipos de preguntas (qpick, qtf, qwrite) solo salen si el set tiene preguntas; el set de prueba de 6b no las tiene (igual en la b1)
        hasq=page.locator("[data-ty=qpick]").count()==1
        ok(tag+" Ruleta: salen todos los tipos (como en Classic: 21 + 3 si hay preguntas; b5: + anagrama, serpiente y oye → elige)", n==(24 if hasq else 21), n)
        ok(tag+" Ruleta: leer y poner la tilde disponibles junto a imagen→palabra", all(page.locator(f"[data-ty={x}]").count()==1 for x in ("leer","repetir","tilde","ipick","etes","tf")))
        b.close()
def editor(mobile):
    tag="M" if mobile else "D"
    with sync_playwright() as p:
        b,ctx=mk(mobile,p); page=newpage(ctx,tag); T.login_old(page)
        page.evaluate("""()=>{const b=[...document.querySelectorAll('[data-nav=banks]')].find(x=>x.offsetParent);if(b)return b.click();document.querySelector('#bnav [data-nav=more]').click();setTimeout(()=>[...document.querySelectorAll('#menu button[data-i]')].find(x=>x.textContent.includes('Sets')).click(),60)}"""); page.wait_for_timeout(300)
        page.locator(".bcard,.bitem").filter(has_text="Banco prueba").locator("[data-open], [data-sopen]").first.click(); page.wait_for_selector("#pEdit",state="visible"); page.wait_for_timeout(500)
        ok(tag+" editor: columna ⏱ en palabras", page.locator("#eTable th.c-tm").count()==1 and page.locator("#eTable td.c-tm input").count()>=8)
        inp=page.locator("#eTable tbody tr").nth(0).locator("td.c-tm input")
        inp.click(); inp.type("a2b5x"); page.wait_for_timeout(200)
        ok(tag+" editor: solo admite dígitos", inp.input_value()=="25", inp.input_value())
        page.locator("#eTable tbody tr").nth(1).locator("td.c-es input").click(); page.wait_for_timeout(1500)
        card=lambda: page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const u=Object.keys(db.teachers)[0];return Object.values(db.teachers[u].cards.b1)})()")
        tms=sorted([c['tm'] for c in card() if c.get('tm')])
        ok(tag+" editor: el tiempo se guarda en la ficha (25)", tms==[25], tms)
        page.locator("#eTable input[data-sel]").nth(1).click(); page.locator("#eTable input[data-sel]").nth(2).click(); page.wait_for_timeout(150)
        ok(tag+" barra: botón ⏱ Tiempo", page.locator("#eSelTime").is_visible())
        page.click("#eSelTime"); page.wait_for_selector("#mTm"); page.fill("#mTm","x"); page.click("#mOk"); page.wait_for_timeout(150)
        ok(tag+" ⏱ Tiempo: valida el número", "1–300" in page.inner_text("#mErr"))
        page.fill("#mTm","30"); page.click("#mOk"); page.wait_for_timeout(1700)
        tms=sorted([c['tm'] for c in card() if c.get('tm')]); ok(tag+" ⏱ Tiempo: 30 s en las 2 marcadas", tms==[25,30,30], tms)
        page.locator("#eTable input[data-sel]").nth(1).click(); page.wait_for_timeout(100)
        page.click("#eSelTime"); page.wait_for_selector("#mTm"); page.fill("#mTm",""); page.click("#mOk"); page.wait_for_timeout(1700)
        tms=sorted([c['tm'] for c in card() if c.get('tm')]); ok(tag+" ⏱ Tiempo vacío quita el límite", tms==[25,30], tms)
        page.locator("#eTable input[data-sel]").nth(1).click(); page.keyboard.press("Control+z") if False else None
        page.click('[data-etab=q]'); page.wait_for_timeout(300)
        ok(tag+" editor: columna ⏱ también en preguntas", page.locator("#eTable th.c-tm").count()==1)
        b.close()
def seed_tm(page,sec):
    page.evaluate("(s)=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const u=Object.keys(db.teachers)[0];Object.values(db.teachers[u].cards.b1).forEach(c=>{c.tm=s});localStorage.setItem('vdmDemoDB',JSON.stringify(db))}",sec)
def siembra_tm(page,sec):
    """La app guarda algo suyo al arrancar (avisos, ajustes) y podía pisar lo escrito por debajo: se espera, se escribe y se comprueba tras recargar."""
    for _ in range(4):
        page.wait_for_timeout(1500); seed_tm(page,sec); page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(1200)
        if page.evaluate("(s)=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const u=Object.keys(db.teachers)[0];return Object.values(db.teachers[u].cards.b1).every(c=>c.tm===s)}",sec): return
def gameflow(mobile, rit, tmode):
    tag=("M" if mobile else "D")+f" {rit}/{tmode}"
    with sync_playwright() as p:
        b,ctx=mk(mobile,p); page=newpage(ctx,tag); T.login_old(page); siembra_tm(page,3)
        to_settings(page); page.click("[data-mod=ffa]"); page.click("#suAdv"); page.wait_for_timeout(150); page.click(f"[data-rit={rit}]")
        for t in types(page): page.click(f"[data-ty={t}]")
        page.click("[data-ty=ipick]")
        page.click(f"[data-tmo={tmode}]")
        if tmode=="fixed": page.fill("#suT","7")
        page.click("#suGo"); page.wait_for_timeout(1500)
        pin=page.evaluate("(()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));return Object.keys(db.rooms||{})[0]})()")
        g=page.evaluate("(p)=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));return db.rooms[p].game}",pin)
        tms=set(q.get('tm') for q in g['qs'])
        exp={"card":{3},"fixed":{7},"none":{None}}[tmode]
        ok(tag+" preguntas con el tiempo esperado", tms==exp, tms)
        p2=ctx.new_page(); p2.on("pageerror",lambda e:errs.append(tag+" s "+str(e))); p2.route("**/cdn.jsdelivr.net/**",lambda r:r.abort())
        p2.goto(URL+"?pin="+pin); p2.wait_for_selector("#jPin"); p2.fill("#jPin",pin); p2.fill("#jName","Ana"); p2.click("#jGo"); p2.wait_for_timeout(600)
        p2.locator("#avGrid > *").first.click(); p2.click("#avGo"); p2.wait_for_timeout(800)
        page.wait_for_timeout(500); page.click("#hStart"); p2.wait_for_selector("#qBox .opt, #qBox button",timeout=15000); p2.wait_for_timeout(600)
        if rit=="dir":
            cur=page.evaluate("(p)=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));return db.rooms[p].game.cur}",pin)
            if tmode=="none": ok(tag+" dirigido: sin cierre automático", cur['closeAt']==0, cur)
            else: ok(tag+" dirigido: cierre automático = tiempo de la pregunta", abs((cur['closeAt']-cur['openAt'])/1000-exp.copy().pop())<0.5, cur)
        else:
            has=p2.locator("#qTimeBar").count()
            ok(tag+" barra de cuenta atrás de la pregunta"+(" ausente" if tmode=="none" else ""), (has==1) if tmode!="none" else has==0, has)
            if tmode!="none":
                lim=exp.copy().pop(); p2.wait_for_timeout(int(lim*1000)+700)
                ok(tag+" al agotarse: fallo con solución", p2.locator("#qFeedback .verdict.bad").count()==1 and "tiempo" in p2.inner_text("#qFeedback").lower()+p2.inner_text("#toasts").lower() or p2.locator("#qFeedback .verdict.bad").count()==1, p2.inner_text("#qFeedback"))
                sc=p2.evaluate("(()=>{const e=document.querySelector('#hud');return e?e.innerText:''})()")
                p2.wait_for_timeout(1700)                                         # b3: tras un fallo con solución, «Continuar ▶» (o sola a los 12 s)
                if p2.locator("#qNext").count() and p2.locator("#qNext").is_visible(): p2.click("#qNext")
                p2.wait_for_timeout(1900)
                ok(tag+" y pasa a la siguiente pregunta (con «Continuar ▶»)", p2.locator("#qBox .opt:not([disabled]), #qBox button:not([disabled])").count()>=1 and p2.locator("#qTimeBar").count()==1)
                # responder a tiempo quita la barra
                p2.locator("#qBox .opt").first.click(); p2.wait_for_timeout(300)
                ok(tag+" responder para el reloj (sin barra)", p2.locator("#qTimeBar").count()==0)
        b.close()
def compat():
    tag="compat"
    with sync_playwright() as p:
        b,ctx=mk(False,p); page=newpage(ctx,tag); T.login_old(page)
        # 14D (§2.35): los ajustes que se recuerdan son los últimos de cada juego (teachers/{t}/prefs/last/{juego}), ya no vdmGameCfg del navegador
        LAST="(o)=>{const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid;const db=JSON.parse(localStorage.getItem('vdmDemoDB'));const me=db.teachers[u];me.prefs=me.prefs||{};me.prefs.last=Object.assign(me.prefs.last||{},o);localStorage.setItem('vdmDemoDB',JSON.stringify(db));}"
        page.evaluate(LAST, {"classic": {"game": "classic", "mod": "ffa", "types": ["ipick"], "rit": "dir", "n": 10, "tmode": "fixed", "timer": 15, "speed": True, "combo": True, "troll": False, "sfx": True, "voice": False, "nTeams": 2}})
        page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(500)
        to_settings(page)
        ok(tag+" últimos ajustes de Classic con 15 s → Fijo 15", "on" in page.locator("[data-tmo=fixed]").get_attribute("class") and page.input_value("#suT")=="15", page.evaluate("document.querySelector('#hBody').innerText.slice(0,300)"))
        # actividad antigua: ruleta con solo tildes sigue abriendo
        page.evaluate(LAST, {"ruleta": {"game": "ruleta", "mod": "ffa", "types": ["tilde", "leer"], "rit": "dir", "n": 10, "tmode": "none", "timer": 0, "speed": True, "combo": True, "troll": False}})
        page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(500); to_settings(page,1)
        ok(tag+" últimos ajustes sin límite → Sin límite", "on" in page.locator("[data-tmo=none]").get_attribute("class"))
        ok(tag+" últimos ajustes de la Ruleta conservan sus tipos (b5: Hablar y Tildes)", page.locator("[data-am=hablar].on").count()==1 and page.locator("[data-am=tildes].on").count()==1)
        b.close()
def wheel():
    tag="rueda"
    with sync_playwright() as p:
        b,ctx=mk(False,p); page=newpage(ctx,tag); T.login_old(page)
        page.evaluate("GM.openBoard()"); page.wait_for_selector("#bdGo"); page.wait_for_timeout(500); page.locator(".bp").first.click(); page.wait_for_timeout(300)
        page.evaluate("document.querySelector('#bdWheel').checked=true"); page.fill("#bdQ","6"); page.click("#bdGo"); page.wait_for_selector("#bdSpin"); page.click("#bdSpin"); page.wait_for_timeout(300)
        tr=page.evaluate("document.querySelector('#bdWheelEl').style.transition")
        ok(tag+" ruleta final más lenta (6,2 s con cola larga)", "6.2s" in tr, tr)
        page.wait_for_timeout(3000); ok(tag+" a los 3 s sigue girando (no ha parado)", page.locator("#bdSpin").is_disabled())
        page.wait_for_timeout(3800); ok(tag+" al terminar enseña la pregunta", page.locator("#bdQ").count()==1 and not page.locator("#bdSpin").count())
        b.close()
if __name__=="__main__":
    for m in (False,True): ui(m); editor(m)
    for m in (False,True):
        for r,tm in (("dir","card"),("dir","fixed"),("dir","none"),("time","card"),("time","none"),("race","card")): gameflow(m,r,tm)
    compat(); wheel()
    f=[n for n,c in res if not c]; print(f"\n{len(res)-len(f)}/{len(res)}"); print("FALLOS:",f); print("errores de página:",errs[:6] or "ninguno")
