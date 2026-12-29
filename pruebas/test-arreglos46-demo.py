"""Pruebas de los arreglos 63 a 73 (aprobados por Alejandro el 27/12/2026; futbol.md §5), uno a uno, y del 75 y el 76. Con la v0.45-b2.2 fallan todos.
Uso: python3 test-arreglos46-demo.py
Necesita las otras pruebas en la misma carpeta y la copia DEMO en http://localhost:8765/ (ci.sh la prepara)."""
import sys, os, json, time, re
_d = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _d)
exec(compile(open(os.path.join(_d, "test-45b2-demo.py"), encoding="utf8").read().split('\nif __name__ == "__main__":')[0], os.path.join(_d, "test-45b2-demo.py"), "exec"))
def deber(page, g, tipos=None, extra=()):
    page.evaluate("([g,t])=>HW.create(Object.assign({banks:['b1'], game:g}, t?{types:t}:{}))", [g, tipos]); page.wait_for_selector("#hfGo"); page.wait_for_timeout(400)
    for s in extra: page.click(s); page.wait_for_timeout(150)
    if not page.locator("#pHw .chip.on").count(): page.locator("#pHw .chip").first.click(); page.wait_for_timeout(100)
    tit = f"A46 {g}"; page.fill("#hfTitle", tit); page.click("#hfGo"); page.wait_for_timeout(1200); return [k for k, x in db(page)["hw"].items() if x["title"] == tit][-1]
def entra_hw(page, hid, pide=None):
    """abre el deber y llega hasta la primera pregunta, pasando por «elige el juego» y «chica o chico»"""
    page.evaluate("(id)=>{HW.openPlay(id)}", hid); t0 = time.time()
    while time.time() - t0 < 30:
        for s in ((f"[data-pg={pide}]",) if pide else ()) + ("#jgGo", "#tnGo", "#flRnd", "#flOk"):
            if page.locator(s + ":visible:not([disabled])").count():
                try: page.locator(s + ":visible").first.click(timeout=1500); page.wait_for_timeout(300)
                except Exception: pass
        if page.evaluate("(()=>{const h=HW._test.play();return !!(h&&h.q&&!h.busy)})()"): page.wait_for_timeout(350); return True
        page.wait_for_timeout(150)
    return False

def todo(p):
    # 63 · en el móvil, la barra no tapa «✕ Terminar» ni «←»
    for w in (360, 390):
        b, ctx = newctx(p, True); page = newpage(ctx, f"63.{w}"); page.set_viewport_size({"width": w, "height": 780}); login(page); hid = deber(page, "classic"); alumno_demo(page); entra_hw(page, hid)
        r = page.evaluate("""()=>{const B=[...document.querySelectorAll('#hwTop button')].filter(b=>b.offsetWidth);return B.map(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+1.5);return [b.id||b.textContent.trim().slice(0,12),b.contains(e),Math.round(r.top)]})}"""); ok(f"63 · a {w} px, la barra no tapa ningún botón de arriba al jugar", r and all(x[1] for x in r), r); b.close()

    b, ctx = newctx(p, False); page = newpage(ctx, "A"); login(page)
    # 64 · 🎲 → «Elegir la respuesta»
    q = page.evaluate("""()=>{const M=window.PREG||window.QM||{},Q={tipo:'auto',palabra:{es:'delante de',et:'ees'},texto:'',correcta:[]},S={tipo:'auto',palabra:{es:'detrás de'},texto:'',correcta:[]},f=Object.values(window).find(x=>x&&typeof x==='object'&&typeof x.cambiarTipo==='function'),a=f.cambiarTipo(Q,'elegir'),b=f.cambiarTipo(S,'elegir'),v=f.validar({tipo:'elegir',texto:'al lado de',correcta:['al lado de'],incorrectas:['x','y','z']});return {a:a.texto,ac:a.correcta,b:b.texto,v:JSON.stringify(v)}}"""); ok("64 · la solución no va en el enunciado: es la traducción", q["a"] == "ees" and "delante de" in q["ac"], q); ok("64 · sin traducción, el enunciado queda vacío", not q["b"], q); ok("64 · y si enunciado y correcta son iguales, avisa", "igual" in q["v"], q["v"])
    # 66 · dos botones «Volver» distintos; 69 · el texto de «Libre elección»
    tx = page.evaluate("['es','et','en'].map(l=>[I18N[l].b6Ret,I18N[l].hwFreeH])"); ok("66 · «Volver a mi partida» en los tres idiomas", [x[0] for x in tx] == ["Volver a mi partida", "Tagasi mängu", "Rejoin my game"], tx); ok("69 · «Libre elección» no nombra unos juegos sí y otros no", not any(w in x[1] for x in tx for w in ("Classic", "Ruleta", "Wheel", "Ten")), tx)
    # 67 · separación
    page.evaluate("VDM.jugador()"); page.wait_for_timeout(700)
    s = page.evaluate("""()=>{const d=document.createElement('div');d.innerHTML='<p id="x1" style="margin:0">a</p><div class="arind"><button class="btn">x</button></div><button class="btn" id="x2" style="display:block">b</button>';document.body.append(d);const a=d.querySelector('.arind').getBoundingClientRect(),r=[Math.round(a.top-d.querySelector('#x1').getBoundingClientRect().bottom),Math.round(d.querySelector('#x2').getBoundingClientRect().top-a.bottom)];d.remove();return r}"""); ok("67 · «…o practica jugando», separado de lo de al lado", min(s) >= 12, s)
    s = page.evaluate("""()=>{let e=document.getElementById('clFolders'),mio=!e;if(mio){e=document.createElement('div');e.id='clFolders';document.body.append(e)}const h=e.innerHTML,c=e.className;e.className='blist grid fol';e.innerHTML='<i>x</i>';const r=getComputedStyle(e).marginBottom;e.innerHTML=h;e.className=c;if(mio)e.remove();return r}"""); ok("67 · las carpetas de 🧲, separadas de las actividades", float(s.replace("px", "") or 0) >= 14, s)
    # 68 · 📋 Tabla: lo que va entre paréntesis es opcional
    r = page.evaluate("""async()=>{await VDM.carga('css/tabla.css','i18n/s45t.js','js/tabla.js').catch(()=>0);const T=window.TABLA||window.TB||{};const f=T.ok||T.corrige||T.vale;return {k:Object.keys(T),r:f?['es','es (formal)','es formal','está'].map(v=>f(v,'es (formal)','usted')):null}}"""); ok("68 · «es» vale donde la lista dice «es (formal)»", r["r"] and all(x is not None for x in r["r"][:3]) and r["r"][3] is None, r)      # corrige: null = mal
    # 70 · el QR se lee en los ocho colores
    malos = []
    for t_ in ("mediodia", "pulida", "azulejo", "bosque"):
        for m in "co":
            page.evaluate("([t,m])=>{TEMA.set('t',t);TEMA.set('m',m)}", [t_, m]); page.evaluate("VDM.showQR('https://ejemplo.ee/?fc=ABC123','Deberes de prueba')"); page.wait_for_selector(".qrbox"); page.wait_for_timeout(250); x = [y for y in page.evaluate(MEDIDAS, ".qrov") if "contraste" in y] + page.evaluate("(()=>{const m=getComputedStyle(document.querySelector('.qrov')).backgroundColor.match(/[\\d.]+/g).map(Number);return m[3]!=null&&m[3]<1?['fondo transparente']:[]})()"); malos += [(t_, m, x)] if x else []; page.locator(".qrbox .xbtn").click(); page.wait_for_timeout(150)
    page.evaluate("()=>{TEMA.set('t','mediodia');TEMA.set('m','c')}"); ok("70 · «Mostrar QR»: título y dirección se leen en los ocho colores", not malos, malos[:3])
    # 71a · en las cajas, a quién le ha tocado, en su línea
    s = page.evaluate("""()=>{const c=document.getElementById('gChest');if(!c)return null;const h=c.innerHTML;c.innerHTML='<div class="cbox"><h2><span>Le quitas 1 a Ana</span><small>al azar</small></h2></div>';c.classList.add('on');const a=c.querySelector('span').getBoundingClientRect(),b=c.querySelector('small').getBoundingClientRect();c.classList.remove('on');c.innerHTML=h;return [Math.round(a.bottom),Math.round(b.top)]}"""); ok("71a · en las cajas, «al azar» va en su línea", s and s[1] >= s[0] - 2, s)
    # 71c · las flechas no tapan «Mandar deberes»
    page.set_viewport_size({"width": 1280, "height": 800}); page.evaluate("HW.create({banks:['b1'], game:'classic'})"); page.wait_for_selector("#hfGo"); page.wait_for_timeout(300); page.evaluate("scrollTo(0,document.documentElement.scrollHeight)"); page.wait_for_timeout(500)
    s = page.evaluate("""()=>{document.getElementById('fab').classList.add('on');const a=document.getElementById('hfGo').getBoundingClientRect(),b=document.getElementById('fab').getBoundingClientRect();return [a.right,b.left,a.bottom,b.top].map(Math.round)}"""); ok("71c · las flechas ⬆⬇ no tapan «Mandar deberes»", s[0] <= s[1] or s[2] <= s[3], s)
    # 72 · tienda: todo cuesta 950, se reparta como se reparta
    s = page.evaluate("""async()=>{await VDM.jugador();if(!JUG.precio)return null;const paga=o=>{const x=[0,0,0,0];let t=0;for(const i of o){t+=JUG.precio({x});x[i]++}return t};return [[0,0,0,1,1,1,2,2,2,3,3],[3,2,1,0,3,2,1,0,3,2,1],[2,2,2,2,1,1,1,1,0,0,0]].map(paga)}"""); ok("72 · tenerlo todo cuesta 950, en el orden que sea", s == [950] * 3, s); s = page.evaluate("[VDM.t('arLibres',{n:1}),VDM.t('arLibres',{n:2})]"); ok("72 · «Te queda 1» y «Te quedan 2»", "queda 1" in s[0] and "quedan 2" in s[1], s); b.close()

    # 65 · en el ordenador, la pregunta con imagen y las cuatro opciones caben sin bajar en todos los juegos
    b, ctx = newctx(p, False); page = newpage(ctx, "65"); login(page); H_ = {g: deber(page, g, ["ipick"]) for g in ("futbol", "gol", "basket", "tenis", "atletismo", "invasion", "zombies", "mercado")}; ni = page.evaluate("()=>{const d=JSON.parse(localStorage.vdmDemoDB);const n=Object.values(d.hw).map(h=>{const q=h.qs.filter(x=>x.t==='ipick');if(q.length)h.qs=q;return q.length});localStorage.vdmDemoDB=JSON.stringify(d);return n}"); alumno_demo(page); malos = []; vistos = 0
    for g, hid in H_.items():
        for w, h in ((1366, 768), (1512, 786), (1600, 789)):
            page.set_viewport_size({"width": w, "height": h}); x = entra_hw(page, hid)
            r = page.evaluate("""()=>{const O=[...document.querySelectorAll('#hwBox .opt')].filter(e=>e.offsetWidth),i=document.querySelector('#hwBox img.qimg, #hwBox .qimg');return {n:O.length,img:!!i,y:scrollY,ab:Math.max(0,...O.map(e=>Math.round(e.getBoundingClientRect().bottom))),h:innerHeight}}"""); vistos += r["n"] == 4 and r["img"]; os.environ.get("DBG") and print(g, w, r)
            if not x or r["n"] < 3 or r["ab"] > r["h"] or r["y"] > 0: malos.append((g, w, r))
            page.evaluate("HW.stopPlay()"); page.wait_for_timeout(150)
    ok("65 · en ordenador, las opciones enteras sin bajar, con imagen, en los ocho juegos y tres pantallas", not malos and vistos >= 22, (vistos, ni, malos[:4])); b.close()
    # 69 · «Sin límite» en «Libre elección»: ningún juego lleva reloj
    b, ctx = newctx(p, False); page = newpage(ctx, "69"); login(page); hid = deber(page, "free"); alumno_demo(page); malos = []
    for g in ("classic", "ruleta", "gol", "basket", "futbol", "tenis", "flota", "atletismo", "invasion", "zombies"):
        x = entra_hw(page, hid, g); page.wait_for_timeout(500); tx = page.inner_text("#sHw"); rj = page.evaluate("(()=>{const h=HW._test.play();return [!!h,document.querySelectorAll('#hwQT').length]})()")
        if not x or "⏱" in tx or rj[1]: malos.append((g, x, rj, re.sub(r"\s+", " ", tx)[:80]))
        page.evaluate("HW.stopPlay()"); page.wait_for_timeout(150)
    ok("69 · «Libre elección» y «Sin límite»: ninguno de los diez juegos tiene reloj", not malos, malos[:4]); b.close()
    # 75 (encontrado al juntar la v0.46-b3) · 🎾 y 🚢 en deberes, sin preguntas de voz, como en directo: «saltar» daba siempre la misma
    b, ctx = newctx(p, False); page = newpage(ctx, "75"); login(page); H_ = {g: deber(page, g) for g in ("tenis", "flota")}; alumno_demo(page); R_ = {}
    for g, hid in H_.items():
        entra_hw(page, hid); R_[g] = page.evaluate("""(g)=>{const h=HW._test.play(),q=h.hw.qs,f=o=>{if(!o||typeof o!=='object')return null;if(o.pool&&o.pool.d1)return o.pool;for(const k of ['fl','m','tn'])if(o[k]){const r=f(o[k]);if(r)return r}return null},P=f(h[g==='tenis'?'tn':'fl']),vo=q.map((x,i)=>GM.kit.KIND(x)==='vo'?i:-1).filter(i=>i>=0),L=P?['d1','d2','d3','d4','d5','dx'].flatMap(k=>P[k]):null;return {voz:vo.length,saco:L&&L.length,mal:L&&L.filter(i=>vo.includes(i)).length}}""", g); page.evaluate("HW.stopPlay()"); page.wait_for_timeout(200)
    ok("75 · en los deberes de 🎾 y 🚢 no salen preguntas de voz", all(x["voz"] > 0 and x["saco"] and x["mal"] == 0 for x in R_.values()), R_); b.close()
    # 76 (encontrado al juntar la v0.46-b3) · 🎾 en la Pizarra: «⏭ Saltar» no vuelve a dar la misma pregunta
    b, ctx = newctx(p, False); page = newpage(ctx, "76"); login(page); nueva(page); page.evaluate("GM.openBoard()"); page.wait_for_selector("#bdGo"); page.wait_for_timeout(500)
    if not page.locator(".bp.on").count(): page.locator(".bp").first.click(); page.wait_for_timeout(200)
    page.click("[data-bm=tenis]"); page.wait_for_timeout(200); page.click("[data-bf=g1]"); page.click("#bdGo"); page.wait_for_timeout(600); V_ = []
    for _ in range(12): V_.append(page.evaluate("(()=>{const q=document.querySelector('#bdQ');return q.innerText.slice(0,80)+[...q.querySelectorAll('img')].map(i=>i.src.slice(-60)).join('|')})()")); page.click("#bdSkip"); page.wait_for_timeout(120)
    ok("76 · 🎾 en la Pizarra: «Saltar» da siempre otra pregunta", len(V_) == 12 and all(x != y for x, y in zip(V_, V_[1:])) and len(set(V_)) >= 5, V_); b.close()
    # 71b · en la pizarra, cada uno con su aspecto desde el principio (⚽ tanda) · 73 · el nombre, puesto
    b, page, pin, S = abre(p, True, "71", "futbol", "duel", 2, 1, ("[data-aro='3']",)); S[1].evaluate("VDM.jugador().then(()=>JUG.abre({}))"); S[1].wait_for_selector(".arjug"); S[1].click("[data-arp=jm]"); S[1].wait_for_timeout(300); S[1].keyboard.press("Escape")
    page.evaluate("""async()=>{await VDM.jugador();const e=ARC.escena;window.__p=[];ARC.escena=(a,k,o)=>{if(o&&o.yo)__p.push([o.yo.pais,o.rival&&o.rival.pais]);const s=e(a,k,o),q=s.pon;s.pon=x=>{if(x&&x.yo)__p.push([x.yo.pais,x.rival&&x.rival.pais]);return q.call(s,x)};return s}}"""); page.click("#hStart"); t0 = time.time(); u = None
    while time.time() - t0 < 14 and not (u and "jm" in u and "paz" not in u): page.wait_for_timeout(200); u = page.evaluate("__p[__p.length-1]||null"); md = list((room(page, pin).get("md") or {"": {}}).values())[0]
    tiros = max([len([k for k in v if k.isdigit()]) for v in md.values()] or [0]); ok("71b · en la pizarra, cada uno con su aspecto antes del primer penalti", bool(u) and "jm" in u and "paz" not in u and tiros <= 1, (u, tiros)); b.close()
    b, ctx = newctx(p, False); page = newpage(ctx, "73T"); login(page); nueva(page); page.click("[data-game=classic]"); page.wait_for_timeout(500); page.click("#suGo"); page.wait_for_timeout(1200); pin = pin_of(page); al = newpage(ctx, "73"); al.goto(URL); al.wait_for_selector("#goTeacher"); al.wait_for_timeout(500)
    al.evaluate("""()=>{let us=JSON.parse(sessionStorage.getItem('vdmDemoUser')||'null')||{uid:'an73',name:'',anon:true};us.stu=true;us.anon=true;sessionStorage.setItem('vdmDemoUser',JSON.stringify(us));const d=JSON.parse(localStorage.getItem('vdmDemoDB'));d.uidmap=d.uidmap||{};d.uidmap[us.uid]={sid:'s73',v:1};d.students=d.students||{};d.students.s73={n:'Ana Pérez',u:'anap',v:1,t:'x',grp:'g1'};localStorage.setItem('vdmDemoDB',JSON.stringify(d))}""")
    al.goto(URL + "?pin=" + pin); al.wait_for_selector("#jName"); al.wait_for_timeout(2500); n = al.input_value("#jName"); ok("73 · con la sesión abierta, al entrar por el QR el nombre sale puesto", n == "anap", n); al.fill("#jName", "Otra"); al.wait_for_timeout(600); ok("73 · y se puede cambiar", al.input_value("#jName") == "Otra"); b.close()

if __name__ == "__main__":
    with sync_playwright() as p:
        try: todo(p)
        except Exception as e: ok("sin excepciones", False, str(e)[:900])
    malos = [x for x in errs if "favicon" not in str(x)]; ok("sin errores de JavaScript", not malos, malos[:4]); n = sum(1 for r in res if r[1]); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
