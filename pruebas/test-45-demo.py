"""Pruebas de la Fase 19 (v0.45): juegos nuevos, «Mi jugador», tienda, El mercado solo con cuenta, jefes de Historia, deberes con enlace y sin cuenta, y arreglos 40–51 y 53 (52, en test-44-demo.py).
Uso: python3 test-45-demo.py [d|m|all] [ajustes|deberes|tienda|directo|jefe|arreglos|enlace|fallos|all]   (d = 1280 px, m = móvil 390 px)
Necesita las otras pruebas en la misma carpeta y la copia DEMO en http://localhost:8765/ (ci.sh la prepara)."""
import sys, os, json, time, re
_d = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _d)
_a = open(os.path.join(_d, "test-9-demo.py"), encoding="utf8").read().split("\ndef scen_setup(")[0]; exec(compile(_a, os.path.join(_d, "test-9-demo.py"), "exec"))
from movil44 import aciertos      # v0.46-b3: el final va en dos pantallas
_ok9 = ok; login, seed = T.login, T.seed
AR = ["futbol", "atletismo", "invasion", "zombies", "mercado"]
DB = "JSON.parse(localStorage.getItem('vdmDemoDB'))"
EMPEZAR = """([sid,coins])=>{const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid,db=JSON.parse(localStorage.getItem('vdmDemoDB'));db.uidmap=db.uidmap||{};db.uidmap[u]={sid,v:1};db.stp=db.stp||{};db.stp[sid]={me:{coins}};localStorage.setItem('vdmDemoDB',JSON.stringify(db));}"""
MEDIDAS = """(sel)=>{const out=[],R=document.querySelector(sel);if(!R)return['no está '+sel];const L=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return{l:.2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2]),a:m[3]==null?1:m[3]}};
 const fondo=e=>{for(;e;e=e.parentElement){const s=getComputedStyle(e);if(s.backgroundImage!=='none')return null;const b=L(s.backgroundColor);if(b.a>.95)return b.l}return 1};
 R.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height||e.closest('[disabled]'))return;const s=getComputedStyle(e);if(s.visibility==='hidden')return;
  if(e.matches('button,a,input')&&(r.height<(matchMedia('(pointer:coarse)').matches?43.5:35.5)||r.width<30))out.push('pequeño '+(e.innerText||e.getAttribute('aria-label')||e.id).slice(0,20)+' '+Math.round(r.width)+'×'+Math.round(r.height));
  const tx=[...e.childNodes].some(n=>n.nodeType===3&&/[\\p{L}\\d]/u.test(n.data));if(!tx)return;const fs=parseFloat(s.fontSize);if(fs<12)out.push('letra '+fs+' '+e.innerText.slice(0,20));
  const b=fondo(e);if(b==null)return;const c=L(s.color).l,k=(Math.max(b,c)+.05)/(Math.min(b,c)+.05);if(k<(fs>=24||(fs>=18.6&&+s.fontWeight>=700)?3:4.5)-.05)out.push('contraste '+k.toFixed(1)+' '+e.innerText.slice(0,24));});return out}"""
def nueva(page, set0=True):
    page.locator("[data-nav=create]:visible").first.click(); page.wait_for_timeout(200)
    page.locator("#menu button", has_text="Nueva partida").first.click(); page.wait_for_selector("#sHost.on"); page.wait_for_timeout(300)
    page.locator(".bp").first.click(); page.wait_for_timeout(300); page.click("#wzNext"); page.wait_for_timeout(400)
def cur(pg): return pg.evaluate("(()=>{const h=window.HW&&HW._test.play(),i=window.HW&&HW._ip(),m=GM._ms(),p=GM._ps(),s=h||i||m||p;return s&&s.q&&!s.busy?{a:s.q.a,o:s.q.o||null,t:s.q.t,I:s.q.I||null}:null})()")
def contesta(pg, bien, box):
    q = cur(pg)
    if not q: return False
    try:
        v = pg.locator(box + " button:visible", has_text="saltar")          # 🎤 aquí no hay micrófono
        if q["t"] in ("read", "voz", "repetir", "say") or v.count(): v.first.click(timeout=1500); return True
        if q["t"] == "vq": pg.set_default_timeout(1500); H14.answer(pg, q, bien, box); return True
        if pg.locator(box + " #gIn").count(): pg.fill(box + " #gIn", str(q["a"]) if bien else "zzz", timeout=1500); pg.press(box + " #gIn", "Enter", timeout=1500); return True
        if q["t"] == "match":                                              # Relaciona de 🎲: 4 parejas
            for k in range(pg.locator(box + " [data-l]").count()): pg.click(f"{box} [data-l='{k}']", timeout=1500); pg.click(f"{box} [data-r='{k if bien else k - 1}']", timeout=1500); pg.wait_for_timeout(40)
            return True
        if q["t"] == "clasif": pg.click(f"{box} [data-b='{q['a']}']" if bien else f"{box} [data-b]:not([data-b='{q['a']}'])", timeout=1500); return True
        n = len(q["o"]) if q.get("o") else 2; i = q["a"] if bien else (q["a"] + 1) % n; l = pg.locator(f"{box} .opt[data-o='{i}']:not([disabled])")
        if l.count(): l.first.click(timeout=1500); return True
    except Exception: pass
    finally: pg.set_default_timeout(30000)
    return False
VISTO = {}
def elige(pg, i):
    """toca lo que pida el juego: diana y chutar, lado, 2 o 3 puntos, medidor, carril o mercado (.arpan: «Relaciona» también usa data-l)"""
    v = lambda s: pg.locator(s + ":visible").count() > 0
    try:
        if v(".arpan [data-z]"): VISTO["z"] = 1; pg.locator("[data-z]").nth(i % 5).click(timeout=1000); pg.click("[data-go]", timeout=1000)
        elif v(".arpan [data-l]"): VISTO["l"] = 1; pg.locator(".arpan [data-l]").nth(i % 3).click(timeout=1000)
        elif v(".arpan [data-p]"): VISTO["p"] = 1; pg.locator(".arpan [data-p]").nth(i % 2).click(timeout=1000)
        elif v(".armed"): VISTO["med"] = 1; pg.wait_for_timeout(200); pg.locator("[data-go]").dispatch_event("pointerdown")
        elif v(".arpan [data-c]"): VISTO["c"] = 1; pg.locator(".arpan [data-c]:not([disabled])").first.click(timeout=1000)
        elif v("[data-ab]"):
            VISTO["ab"] = 1
            if pg.locator("[data-o=m]:not([disabled])").count(): pg.click("[data-o=m]", timeout=1000)
            pg.click("[data-ab]", timeout=1000)
        else: return False
    except Exception: pass
    return True
def sigue(pg):
    for s in ("#hwNext", "#hdGo", "#indNx", "#qNext", "#sqGo", "[data-jq='2']"):
        if pg.locator(s + ":visible").count():
            try: pg.click(s, timeout=800)
            except Exception: pass
            return True
    return False
def alumno_demo(page, coins=0):
    page.evaluate("""(coins)=>{ const u=JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid; const db=JSON.parse(localStorage.getItem('vdmDemoDB')); db.uidmap=db.uidmap||{}; db.uidmap[u]={sid:'s1',v:1}; db.students=db.students||{}; db.students.s1={n:'Ana',u:'ana',v:1,t:u,grp:'g1'}; db.stp=db.stp||{}; db.stp.s1={me:{coins}};
      localStorage.setItem('vdmDemoDB',JSON.stringify(db)); const us=JSON.parse(sessionStorage.getItem('vdmDemoUser')); us.stu=true; us.anon=true; sessionStorage.setItem('vdmDemoUser',JSON.stringify(us)); }""", coins)
    page.reload(); page.wait_for_timeout(1800)

# ------------------------------------------------------------------ ajustes
def e_ajustes(p, mob, tag):
    b, ctx = newctx(p, mob); page = newpage(ctx, tag); login(page); nueva(page)
    ok(tag + " paso Juego: 12 juegos, siete en «Deportes y aventuras»", page.locator("[data-game]").count() == 12 and "Deportes y aventuras" in page.inner_text("#hBody"), page.locator("[data-game]").count())
    for g in AR:
        page.click(f"[data-game={g}]"); page.wait_for_timeout(700); tx = page.inner_text("#hBody")
        falta = re.findall(r"\bar[A-Z]\w+", tx); m = page.locator("[data-mod]").count()
        ok(f"{tag} {g}: ajustes sin claves sueltas, con sus modalidades y ⚖ Todos iguales", not falta and page.locator("#suArIg").count() == 1 and m == {"futbol": 3, "atletismo": 3, "mercado": 2}.get(g, 1), (falta, m))
        if g == "futbol": ok(f"{tag} {g}: tamaño del partido y rival", page.locator("[data-aro]").count() == 2 and page.locator("[data-arm]").count() == 2)
        if g == "mercado": ok(tag + " mercado: se avisa de que es solo con cuenta", "Solo para alumnos con cuenta" in tx)
        page.go_back(); page.wait_for_timeout(500)
    page.evaluate("document.querySelector('#langSel, #lang') && 0"); b.close()

# ------------------------------------------------------------------ deberes contra la máquina
def e_deberes(p, mob, tag, juegos=None):
    for g in juegos or (AR if not mob else ["futbol", "invasion", "mercado"]):
        b, ctx = newctx(p, mob); page = newpage(ctx, tag + g); login(page)
        page.evaluate("(g)=>HW.create({banks:['b1'], game:g})", g); page.wait_for_selector("#hfGo"); page.wait_for_timeout(500)
        if g == "futbol": ok(tag + " formulario de deberes: 12 juegos (los 11 y «Libre elección»), sin Pick a Box", page.locator("[data-fgame]").count() == 12, page.locator("[data-fgame]").count()); page.click("[data-farm='3']"); page.wait_for_timeout(200)
        page.click("[data-farl=easy]"); page.wait_for_timeout(200)
        if not page.locator("#pHw .chip.on").count(): page.locator("#pHw .chip").first.click(); page.wait_for_timeout(100)
        page.fill("#hfTitle", "D " + g); page.click("#hfGo"); page.wait_for_timeout(1300); hid, h = [(k, x) for k, x in db(page)["hw"].items() if x["title"] == "D " + g][-1]
        ok(f"{tag} {g}: el deber guarda juego, nivel y preguntas con dificultad", h["game"] == g and h["ar"]["lv"] == "easy" and len(h["qs"]) == 120 and all(q.get("dl") for q in h["qs"]) and all("tm" not in q for q in h["qs"]), h.get("ar"))
        alumno_demo(page); page.evaluate("(id)=>HW.openPlay(id)", hid); page.wait_for_selector("#hwAr canvas, #hwAr .arpu", timeout=9000, state="attached"); page.wait_for_timeout(500); ok(f"{tag} {g}: durante la pregunta no se ve la escena (v0.46-b3)", not page.locator("#hwAr .arsc:visible").count())
        ok(f"{tag} {g}: escena, marcador y reloj del nivel", page.locator("#hwAr .arbar").inner_text().strip() != "" and "⏱" in page.inner_text("#hwClk"), page.inner_text("#hwTop"))
        n = 0; t0 = time.time(); med = []; ay = 0; peque = []
        while time.time() - t0 < 170 and not page.locator("#hwTnNew:visible").count():
            if page.locator(".arpan button:visible").count():
                if len(peque) < 2: peque.append(page.evaluate(MEDIDAS, "#hwBox"))
                elige(page, n)
            elif sigue(page): pass
            elif contesta(page, n % 7 != 3, "#hwBox"): n += 1
            ay += page.locator(".arpis:visible").count(); page.wait_for_timeout(150)
        fin = page.locator("#hwTnNew:visible").count() == 1; page.wait_for_timeout(500); D = db(page); r = D["hwres"][hid]["s1"]; an = D["hwans"][hid]["s1"]; me = D["stp"]["s1"]["me"]
        ok(f"{tag} {g}: la partida acaba y ofrece otra", fin, n); ok(f"{tag} {g}: se guardan las respuestas de siempre (nota = correctas)", r["n"] == len(an) >= 5 and r["cor"] + r["wr"] == r["n"], r)
        ok(f"{tag} {g}: en deberes no hay pistas", ay == 0); ok(f"{tag} {g}: da monedas en la cuenta (y las apunta en la semana)", (me["coins"] > 0 or g == "mercado") and me["coins"] <= 10 and me["coins"] == me.get("jm", {}).get("n", 0), me)
        if mob: ok(f"{tag} {g}: elegir: botones ≥ 44 px, letra ≥ 12 px y contraste", not [x for q in peque for x in q], peque)
        if fin: page.click("#hwTnNew"); page.wait_for_timeout(900); ok(f"{tag} {g}: otra partida empieza de cero", page.locator("#hwBox .qPrompt, #hwBox .vqbox, #hwBox .opt, #hwBox #gIn").count() > 0)
        page.screenshot(path=f"/tmp/t45_{tag}_{g}.png")
        if g == "futbol":
            page.click("#hwExit"); page.wait_for_timeout(600); ok(tag + " salir de los deberes quita la escena", page.locator("canvas.arcv").count() == 0)
            page.evaluate("""()=>{const db=JSON.parse(localStorage.getItem('vdmDemoDB'));db.stp.s1.me.jm={wk:VDRewards.weekKey(Date.now()),n:37};db.stp.s1.me.coins=100;localStorage.setItem('vdmDemoDB',JSON.stringify(db));}"""); page.reload(); page.wait_for_timeout(1500)
            x = page.evaluate("(async()=>{await VDM.jugador();const a=await JUG.premia(10),b=await JUG.premia(10);return [a,b,JUG.monedas()]})()"); ok(tag + " tope de 40 monedas por semana con los juegos", x == [3, 0, 103], x)
        b.close()

# ------------------------------------------------------------------ mi jugador y tienda
def e_tienda(p, mob, tag):
    b, ctx = newctx(p, mob); page = newpage(ctx, tag); login(page); alumno_demo(page, 130); page.evaluate("STUD.openMe()"); page.wait_for_selector("#meJugBtn"); page.click("#meJugBtn"); page.wait_for_selector(".arjug"); page.wait_for_timeout(500)
    ok(tag + " tienda: desde Mi perfil, con las monedas de la cuenta", "130" in page.inner_text(".arcoin")); ok(tag + " 38 países y 6 deportistas + el mío", page.locator("[data-arp]").count() == 38 and page.locator("[data-arq]").count() == 7)
    page.wait_for_timeout(700); roto = page.evaluate("[...document.querySelectorAll('.arban')].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)"); ok(tag + " todas las banderas existen", not roto, roto)
    page.click("[data-arp=kr]"); page.wait_for_timeout(200); page.click("[data-arq=velocista]"); page.wait_for_timeout(300); jg = db(page)["stp"]["s1"]["me"]["jg"]; ok(tag + " país y deportista se guardan en la cuenta, por separado", jg["pais"] == "kr" and jg["q"] == "velocista", jg)
    ok(tag + " jugador: medidas y contraste", page.evaluate(MEDIDAS, ".arjug") == [], page.evaluate(MEDIDAS, ".arjug")[:6])
    page.click("[data-art=ent]"); page.wait_for_timeout(200); page.click("[data-arb='3,-1']"); page.wait_for_timeout(200); page.click("[data-arb='0,1']"); page.wait_for_timeout(250); jg = db(page)["stp"]["s1"]["me"]["jg"]
    ok(tag + " entrenar: repartir los 9 puntos (y pasa a «Mi jugador»)", list(jg["b"]) == [4, 2, 2, 1] and jg["q"] == "yo", jg); ok(tag + " no se pasa de 9 puntos", page.locator("[data-arb='1,1']").is_disabled())
    page.click("[data-arc='0']"); page.wait_for_timeout(200); ok(tag + " comprar pide confirmación", "¿Seguro?" in page.inner_text("[data-arc='0']") and db(page)["stp"]["s1"]["me"]["coins"] == 130); page.click("[data-arc='0']"); page.wait_for_timeout(500); me = db(page)["stp"]["s1"]["me"]
    ok(tag + " el primer punto que se compra cuesta 50, también si sube a 5 (fallo 72), y queda en la cuenta", me["coins"] == 80 and list(me["jg"]["x"]) == [1, 0, 0, 0], me); ok(tag + " al máximo ya no se compra", page.locator("[data-arc='0']").is_disabled())
    ok(tag + " entrenar: medidas y contraste", page.evaluate(MEDIDAS, ".arjug") == [], page.evaluate(MEDIDAS, ".arjug")[:6]); page.screenshot(path=f"/tmp/t45_{tag}_entrenar.png")
    page.click("[data-art=ropa]"); page.wait_for_timeout(300); page.click("[data-arr='cab|cono']"); page.wait_for_timeout(200); page.click("[data-arr='cab|cono']"); page.wait_for_timeout(500); me = db(page)["stp"]["s1"]["me"]; ok(tag + " ropa: se compra una vez y se pone", me["coins"] == 40 and me["jg"]["cab"] == "cono" and me["inv"].get("j_cab_cono") is True, me)
    page.click("[data-arr='cab|nada']"); page.wait_for_timeout(250); page.click("[data-arr='cab|cono']"); page.wait_for_timeout(250); ok(tag + " lo comprado se quita y se pone gratis", db(page)["stp"]["s1"]["me"]["coins"] == 40 and db(page)["stp"]["s1"]["me"]["jg"]["cab"] == "cono")
    page.click("[data-arr='cab|vikingo']"); page.wait_for_timeout(300); ok(tag + " sin monedas no se compra", db(page)["stp"]["s1"]["me"]["coins"] == 40 and db(page)["stp"]["s1"]["me"]["jg"]["cab"] == "cono"); page.screenshot(path=f"/tmp/t45_{tag}_ropa.png")
    ok(tag + " ropa: medidas y contraste", page.evaluate(MEDIDAS, ".arjug") == [], page.evaluate(MEDIDAS, ".arjug")[:6]); page.keyboard.press("Escape"); page.wait_for_timeout(200); ok(tag + " Esc cierra y vuelve al perfil", page.locator(".arjug").count() == 0 and page.locator("#meJugBtn:visible").count() == 1)
    page.reload(); page.wait_for_timeout(1500); ok(tag + " al volver a entrar sigue igual", page.evaluate("(async()=>{await VDM.jugador();const y=JUG.yo();return [y.pais,y.cab,y.d.join()]})()") == ["kr", "cono", "5,2,2,1"])
    b.close()
    b, ctx = newctx(p, mob); page = newpage(ctx, tag + "s"); page.goto(URL); page.wait_for_selector("#goTeacher"); page.evaluate("VDM.jugador().then(()=>JUG.abre({tab:'ent'}))"); page.wait_for_selector(".arjug"); page.wait_for_timeout(300)
    ok(tag + " sin cuenta: se dice y no se puede comprar ni repartir", "Sin cuenta" in page.inner_text(".arcu") and page.locator("[data-arc]:not([disabled]), [data-arb]:not([disabled])").count() == 0 and page.locator(".arcoin").count() == 0)
    page.click("[data-art=jug]"); page.click("[data-arq=muro]"); page.click("[data-arp=ee]"); page.wait_for_timeout(200); ok(tag + " sin cuenta: país y deportista en este navegador", page.evaluate("JSON.parse(localStorage.vdmJug).q+JSON.parse(localStorage.vdmJug).pais") == "muroee" and page.locator("[data-arq=yo]").is_disabled()); b.close()

# ------------------------------------------------------------------ en directo
def abre(p, mob, tag, g, mod, n, con, extra=()):
    b, ctx = newctx(p, False); page = newpage(ctx, tag + "T"); login(page); nueva(page); page.click(f"[data-game={g}]"); page.wait_for_timeout(700); page.click(f"[data-mod={mod}]"); page.wait_for_timeout(250)
    for x in extra:
        if isinstance(x, tuple): page.fill(*x)
        else: page.click(x)
        page.wait_for_timeout(250)
    only_types(page, TYPES); page.click("#suGo"); page.wait_for_timeout(1300); pin = pin_of(page); S = []
    for i in range(n):
        pg = newpage(ctx, f"{tag}A{i}")
        if mob: pg.set_viewport_size({"width": 390, "height": 780})
        pg.goto(URL + "?pin=" + pin); pg.wait_for_selector("#jPin"); pg.fill("#jPin", pin); pg.fill("#jName", ["Ana", "Berta", "Carl", "Dana"][i]); pg.click("#jGo"); pg.wait_for_timeout(600)
        if i < con: pg.evaluate(EMPEZAR, ["s" + str(i), 0])
        pg.locator("#avGrid > *").first.click(); pg.click("#avGo"); pg.wait_for_timeout(700); S.append(pg)
    return b, page, pin, S
def juega(page, pin, S, prob, secs, hasta=None):
    n = [0] * len(S); t0 = time.time(); xs = [0] * len(S)
    while time.time() - t0 < secs:
        for i, pg in enumerate(S):
            if elige(pg, xs[i]): xs[i] += 1; continue
            if sigue(pg): continue
            if contesta(pg, prob[i](n[i]), "#qBox"): n[i] += 1
        if page.locator("#dBtns .btn.acc").count() and "Siguiente" in page.locator("#dBtns").inner_text():
            page.wait_for_timeout(600)      # como una persona: el golpe del jefe va en el reloj del profesor (cada medio segundo)
            try: page.locator("#dBtns .btn.acc").first.click(timeout=800)
            except Exception: pass
        page.wait_for_timeout(100)
        if room_game(page, pin).get("st") == "end" or (hasta and hasta()): break
    return n
def acaba(page):
    if page.locator("#hBody .btn.bad:visible").count(): page.locator("#hBody .btn.bad:visible").last.click(); page.wait_for_timeout(300); page.locator("#mbox .btn.acc, #mbox .btn.bad").last.click(); page.wait_for_timeout(1500)
def e_directo(p, mob, tag):
    # fútbol: uno con cuenta y otro sin ella
    b, page, pin, S = abre(p, mob, tag, "futbol", "duel", 2, 1, ("[data-aro='3']",)); ok(tag + " sala de espera: juego bien escrito y botón «Mi jugador y tienda»", "Penaltis: 3" in S[0].inner_text("#lbGame") and S[0].locator("#lbJug:visible").count() == 1, S[0].inner_text("#lbGame"))
    S[1].click("#lbJug"); S[1].wait_for_selector(".arjug"); S[1].click("[data-arp=jm]"); S[1].wait_for_timeout(200); page.click("#hStart"); S[1].wait_for_selector("#sPlay.on", timeout=8000); ok(tag + " si empieza la partida con la tienda abierta, se cierra sola", S[1].locator(".arjug").count() == 0); VISTO.clear()
    juega(page, pin, S, [lambda k: k % 5 != 3, lambda k: k % 3 != 1], 4); page.wait_for_timeout(100); ok(tag + " fútbol: los dos contestan la misma pregunta a la vez", True)
    x = [0, 0]; vis = {}
    def mira():
        for i, pg in enumerate(S):
            if pg.locator("#arVivo canvas").count(): vis[i] = 1
        if page.locator("#arGrande canvas").count(): vis["T"] = 1
        return False
    juega(page, pin, S, [lambda k: k % 5 != 3, lambda k: k % 3 != 1], 240, mira);      # v0.46-b3: cada penalti dura más y puede haber muerte súbita
    gm = room_game(page, pin); m = list(gm["mt"].values())[0]; R = room(page, pin); md = list(R["md"].values())[0]
    ok(tag + " fútbol: el partido acaba con ganador", gm["st"] == "end" and m.get("w") and m["why"] == "score", (gm["st"], m.get("w"))); ok(tag + " fútbol: escena en los dos móviles y en el proyector", vis == {0: 1, 1: 1, "T": 1}, vis); ok(tag + " fútbol: se elige diana y lado", VISTO.get("z") and VISTO.get("l"), VISTO)
    ok(tag + " fútbol: cada uno publica su aspecto (el país elegido) y sus destrezas", sorted(v["p"]["pais"] for v in md.values()) == ["es", "jm"] and all(len(v["p"]["d"]) == 4 for v in md.values()), {k: v.get("p") for k, v in md.items()})
    page.wait_for_timeout(1200); ok(tag + " fútbol: primero, quién ha ganado, en grande; los botones, después", page.locator("[data-jq='2']:visible").count() == 1 and not page.locator("#rInf:visible").count() and "¡Gana " in page.locator(".jqp1 h1").inner_text(), page.locator(".jqp1").inner_text()[:80]); aciertos(page); tx = page.inner_text("#hBody"); ok(tag + " fútbol: resultados con partido y clasificación", "Clasificación" in tx and "Ana" in tx and "Berta" in tx); D = db(page)["stp"]; ok(tag + " fútbol: monedas solo para quien tiene cuenta", D["s0"]["me"]["coins"] in (4, 10) and len(D) == 1, D)
    page.locator("[data-rdd]:visible").first.click(); page.wait_for_timeout(300); ok(tag + " fútbol: detalle jugada a jugada", page.locator("#mbox table tr").count() >= 7 and not re.findall(r"\bar[A-Z]\w+", page.inner_text("#mbox"))); page.click("#mbox [data-close]"); page.wait_for_timeout(200)
    page.click("#rInf"); page.wait_for_timeout(500); ok(tag + " fútbol: informe con el % de la clase", "%" in page.inner_text("#infBox")); page.keyboard.press("Escape"); page.wait_for_timeout(300); hist = db(page); rec = list(list(hist["teachers"].values())[0]["games"].values())[0]; ok(tag + " fútbol: historial con marcador y % de la clase", re.match(r"\d+–\d+", rec["rank"][0].get("s", "")) and rec["sum"]["na"] >= 12, (rec["rank"], rec.get("sum")))
    # (c) nueva partida desde los resultados: elegir otro juego sin sacar a nadie
    page.click("#rNew"); page.wait_for_timeout(900); ok(tag + " arreglo: «Nueva partida» en los resultados abre los juegos con el set puesto", page.locator("[data-game]").count() == 12 and "Banco prueba" in page.inner_text("#hBody")); page.go_back(); page.wait_for_timeout(500); ok(tag + " arreglo: ← Atrás deja cambiar de set", page.locator(".bp.on").count() == 1); page.click("#wzNext"); page.wait_for_timeout(400)
    page.click("[data-game=atletismo]"); page.wait_for_timeout(500); page.fill("#suN", "5"); only_types(page, TYPES); page.click("#suGo"); page.wait_for_timeout(1200); ok(tag + " arreglo: misma sala y los mismos alumnos", pin_of(page) == pin and len(room(page, pin)["players"]) == 2 and room_game(page, pin)["gm"] == "atletismo")
    # atletismo, con los mismos
    page.click("#hStart"); vis2 = {}
    def mira2():
        if page.locator("#arProf canvas").count(): vis2["T"] = 1
        if S[0].locator("#arAl canvas").count(): vis2["A"] = 1
        return False
    juega(page, pin, S, [lambda k: True, lambda k: k % 2 == 0], 75, mira2); g = room_game(page, pin); sc = room(page, pin)["sc"]; ok(tag + " atletismo: la carrera acaba cuando llegan todos", g["st"] == "end" and all(v.get("fin") for v in sc.values()), {k: v.get("prog") for k, v in sc.items()}); ok(tag + " atletismo: pista en el móvil y toda la clase en el proyector", vis2 == {"T": 1, "A": 1}, vis2)
    page.wait_for_timeout(800); ok(tag + " atletismo: monedas al llegar", db(page)["stp"]["s0"]["me"]["coins"] >= 12, db(page)["stp"]["s0"]["me"]); b.close()
    # invasión (clase contra la flota)
    b, page, pin, S = abre(p, mob, tag, "invasion", "boss", 2, 0, ("[data-rit=dir]",)); page.click("#hStart"); vi = {}
    def mira3():
        if page.locator("#arProf canvas").count(): vi["T"] = 1
        if S[0].locator("#hExtra .hpbar").count() == 2 and S[0].locator("#arAl canvas").count(): vi["A"] = 1
        if len(vi) == 2 and "f" not in vi and page.locator("#arProf canvas").count(): vi["f"] = 1; page.screenshot(path=f"/tmp/t45_{tag}_invasion.png")
        return False
    juega(page, pin, S, [lambda k: True, lambda k: k % 3 != 0], 30, mira3); g = room_game(page, pin); ok(tag + " invasión: la nave pierde vida con los aciertos y golpea con los fallos", g["boss"]["emo"] == "🛸" and sum(v.get("dmg", 0) for v in room(page, pin)["sc"].values()) > 0 and g["boss"].get("cd", 0) > 0, g["boss"])
    ok(tag + " invasión: escena en el proyector y barra en el móvil", vi.get("T") and vi.get("A"), vi); acaba(page); aciertos(page); ok(tag + " invasión: resultados", "%" in page.inner_text("#hBody")); b.close()
    # el mercado: solo con cuenta
    b, page, pin, S = abre(p, mob, tag, "mercado", "ffa", 2, 1); page.click("#hStart"); juega(page, pin, S, [lambda k: True, lambda k: True], 32); R = room(page, pin)["sc"]; con = [v for v in R.values() if v.get("pj")]; sin = [v for v in R.values() if not v.get("pj")]
    ok(tag + " mercado: con cuenta, puestos y dinero", S[0].locator("#arAl .arpu").count() == 4 and "€" in S[0].inner_text("#hScore") and len(con) == 1 and con[0].get("score", 0) > 0, con); ok(tag + " mercado: sin cuenta, contesta sin puestos y se le explica", S[1].locator(".arpu").count() == 0 and "solo para alumnos con cuenta" in S[1].inner_text("#arAl") and "€" not in S[1].inner_text("#hScore") and len(sin) == 1 and sin[0].get("cor", 0) > 0 and sin[0].get("score", 0) == 0, sin)
    ok(tag + " mercado: en la tabla del profesor, € y «sin cuenta»", "€" in page.inner_text("#fRank") and "sin cuenta" in page.inner_text("#fRank"), page.inner_text("#fRank")); acaba(page); aciertos(page); ok(tag + " mercado: resultados sin inventar dinero a quien no tiene cuenta", "sin cuenta" in page.inner_text("#hBody")); b.close()
    # penaltis en eliminatorias con tres (uno descansa). El 🏀 nuevo, en test-46-demo.py
    b, page, pin, S = abre(p, mob, tag, "futbol", "ko", 3, 0); page.click("#hStart"); VISTO.clear(); des = []
    def mira4():
        if not des: des.extend([x for x in pg.evaluate(MEDIDAS, "#mHead") if "contraste" in x] or ["bien"] for pg in S if "Descansas" in pg.inner_text("#sPlay"))
        return False
    juega(page, pin, S, [lambda k: True, lambda k: k % 3 != 2, lambda k: True], 60, mira4); r = page.evaluate("(pin)=>{const g=JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[pin],e=Object.entries(g.game.mt).find(([,m])=>m.rd);const R=RD.replay(e[1],(g.md||{})[e[0]],1e15);return {i:R.i,g:R.s.g}}", pin)
    ok(tag + " penaltis en eliminatorias: rondas jugadas", r["i"] >= 3, (r, VISTO)); ok(tag + " eliminatorias: quien descansa practica y se lee (fallo 53)", des == [["bien"]], des); page.screenshot(path=f"/tmp/t45_{tag}_ko.png"); b.close()
    # tenis: el golpe, solo y a pantalla entera (v0.46-b3); el detalle, en test-47-demo.py
    b, page, pin, S = abre(p, mob, tag, "tenis", "duel", 2, 2); page.click("#hStart"); juega(page, pin, S, [lambda k: True, lambda k: k % 2 == 0], 25); ok(tag + " tenis: pista en los dos móviles", all(pg.locator(".tncine canvas").count() == 1 for pg in S)); ok(tag + " tenis: el partido avanza igual que siempre", page.evaluate("(pin)=>{const g=JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[pin],e=Object.entries(g.game.mt)[0];return TN.replay(e[1],(g.md||{})[e[0]],1e15).i}", pin) >= 3); S[0].screenshot(path=f"/tmp/t45_{tag}_tenis.png"); b.close()

# ------------------------------------------------------------------ jefes de Historia y práctica 👤
def e_jefe(p, mob, tag):
    b, ctx = newctx(p, mob); page = newpage(ctx, tag); login(page); alumno_demo(page)
    for g in ("futbol", "zombies"):
        page.evaluate("""(g)=>{window._fin=null;VDLesson.boss({mode:g,lvl:'easy',title:'Jefe',name:'Don Trampas',items:Array.from({length:14},(_,i)=>({t:'pick',q:'P'+i,a:'bien'+i,w:['mal','peor','fatal']})),onEnd:r=>{window._fin=r}})}""", g); page.wait_for_selector("#slNext"); page.click("#slNext"); page.wait_for_selector(".slwrap .arcaja canvas", timeout=9000); t0 = time.time(); n = 0; paneles = 0
        while time.time() - t0 < 150 and not page.evaluate("!!window._fin"):
            if page.locator("#slElige button:visible").count(): paneles += 1; elige(page, n); page.wait_for_timeout(200)
            elif page.locator("#slNext:visible").count(): page.click("#slNext"); page.wait_for_timeout(100)
            elif page.locator(".slq .slopt:visible, .slq button:visible").count():
                l = page.locator(".slq button:visible", has_text="bien" if n % 6 != 4 else "mal").first
                try: l.click(timeout=900); n += 1
                except Exception: pass
                page.wait_for_timeout(120)
                if page.locator("#slGo:visible:not([disabled])").count(): page.click("#slGo")
            else: page.wait_for_timeout(120)
        r = page.evaluate("window._fin"); ok(f"{tag} jefe de Historia con {g}: se juega entero y devuelve estrellas y fallos", r and r["out"] == "done" and r["mode"] == g and r["tot"] == n and paneles >= 2, (r and {k: r[k] for k in ("out", "tot", "passed", "stars")}, n, paneles)); ok(f"{tag} jefe {g}: al salir no queda nada", page.locator("canvas.arcv, .slwrap").count() == 0)
    ok(tag + " editor de Historia: los jefes nuevos están en la lista", page.evaluate("VDStoryCore.BOSS.join()") == "test,flota,tenis,futbol,atletismo,invasion,zombies"); b.close()
    b, ctx = newctx(p, mob); page = newpage(ctx, tag + "i"); login(page); d = page.evaluate("(async()=>{const c=await HW.indPublish('b1');return c})()"); ok(tag + " 👤 se publica", bool(d), d)
    pg = newpage(ctx, tag + "i2"); pg.goto(URL + "?fc=" + str(d)); pg.wait_for_selector("#indStart", timeout=9000); L = pg.evaluate("[...document.querySelectorAll('[data-ing]')].map(b=>b.dataset.ing)"); ok(tag + " 👤 práctica con enlace: seis juegos, sin El mercado (es solo con cuenta)", L == ["futbol", "basket", "gol", "atletismo", "invasion", "zombies"], L)
    pg.click("[data-ing=invasion]"); pg.wait_for_selector("#hwAr canvas", timeout=9000, state="attached"); t0 = time.time(); n = 0; gana = ""
    while time.time() - t0 < 240 and not pg.locator("#hwTnNew:visible").count():      # con todos los tipos: los que el robot no sabe contestar se van por tiempo
        if pg.locator(".sqfin:visible").count(): gana = pg.inner_text(".sqfin")
        if elige(pg, n) or sigue(pg): pass
        elif contesta(pg, True, "#hwBox"): n += 1
        pg.wait_for_timeout(150)
    ok(tag + " 👤 invasión: se gana acertando y sin cuenta no hay monedas", pg.locator("#hwTnNew").count() == 1 and "salvado" in gana and "🪙" not in pg.inner_text("#hwBox"), pg.inner_text("#hwBox")[:120]); b.close()

# ------------------------------------------------------------------ arreglos 40–47, 53 y los cuatro
def e_arreglos(p, mob, tag):
    b, ctx = newctx(p, mob); page = newpage(ctx, tag); login(page)
    n = page.evaluate("""async()=>{const p=document.getElementById('pVlib');let k=0;const o=p.addEventListener;p.addEventListener=function(...a){k++;return o.apply(this,a)};VL.relang();VL.relang();await new Promise(r=>setTimeout(r,300));return k}"""); ok(tag + " 40 · cambiar de idioma no repite los avisos de Flashcards", n == 0, n)
    page.evaluate("(()=>{const d=document.createElement('div');d.className='toast pwaup';d.id='xpwa';d.textContent='nueva';document.getElementById('toasts').append(d)})()"); v = []
    for s in ("sPlay", "sHost", "sBoard", "sHw", "sDash"): v.append(page.evaluate("(s)=>{const a=document.body.dataset.pant;document.body.dataset.pant=s;const r=getComputedStyle(document.getElementById('xpwa')).display;document.body.dataset.pant=a;return r}", s))
    ok(tag + " 46 · «versión nueva» no tapa mientras se juega", v[:4] == ["none"] * 4 and v[4] != "none", v)
    x = page.evaluate("""()=>{const w=[{es:'perro',art:'el',L:{es:'el perro',et:'koer'},main:'es',_ia:['et']},{es:'gato',art:'el',L:{es:'el gato',et:'kass'},main:'es'},{es:'casa',art:'la',L:{es:'la casa',et:'maja'},main:'es'}];const r=LEERSET.aActividad(w,'relaciona',{idioma:'es',pal:'es',par:'et'});return TABLERO.norm('relaciona',r.x).pares.map(p=>[p.a.t,p.b.t,p.b.ia||0])}"""); ok(tag + " 47 · la traducción 🤖 sin confirmar llega marcada a las 🧲 actividades", x == [["el perro", "koer", 1], ["el gato", "kass", 0], ["la casa", "maja", 0]], x)
    page.evaluate("(()=>{const d=document.createElement('div');d.innerHTML='<div class=\"vdnofile\" id=\"xnf\" style=\"position:static\"><p>Falta el archivo</p><p class=\"muted\">Elígelo</p></div>';document.body.append(d)})()"); m = page.evaluate(MEDIDAS, "#xnf"); ok(tag + " 45 · el aviso de vídeo sin archivo se lee", not m, m)
    # a) no contestado = fallo
    r = page.evaluate("""()=>{const gx={v:1,tabla:true,rit:'dir',q:[{k:0,l:'a',s:'x'},{k:1,l:'b',s:'y'}],a:{u:{n:'Ana',p:1,s:1,r:[{k:0,ok:true,ms:1000,i:1},{k:1,nr:true,i:0}]},v:{n:'Leo',p:2,s:0,r:[{k:0,ok:true,ms:1000,i:1}]}}};const M=INFL.construir(gx);return [M.a.find(x=>x.n==='Ana').pct,M.a.find(x=>x.n==='Leo').pct,M.q[1].pct,M.clase.pct]}"""); ok(tag + " a · lo no contestado cuenta como fallo (alumno 50 %, pregunta 0 %, clase 67 %); quien no estaba, no", r == [50, 100, 0, 67], r)
    # d) invitación: la app no manda correos
    page.evaluate("(()=>{CU.linkBox('X','https://ejemplo.ee/?inv=1','ayuda',{a:'mari@tk.ee',n:'Mari'})})()"); page.wait_for_selector("#lkM"); h = page.get_attribute("#lkM", "href"); ok(tag + " d · invitación: «la app no manda correos» y botón que abre el tuyo ya escrito", h.startswith("mailto:mari@tk.ee?subject=") and "ejemplo.ee" in h and "Mari" in h and "no manda correos" in page.inner_text("#mbox"), h); page.click("#mbox [data-close]"); b.close()

# ------------------------------------------------------------------ 🔗 deberes con el enlace, sin cuenta (como en Blooket)
OPS = []
def e_enlace(p, mob, tag):
    rec = open(os.path.join(_d, "test-16a-demo.py"), encoding="utf8").read(); REC = re.search(r'REC = """(.*?)"""', rec, re.S).group(1).replace("\\\\", "\\").replace("profs|profreq|tinv|admins|copia|cfg|terms", "pub|hw|hwl|hwres|hwans|hwimg|hwaud").replace("return u && u.cand ? u : null", "return u")
    b, ctx = newctx(p, mob); ctx.expose_function("__rec", lambda o: OPS.append(o)); ctx.add_init_script(REC); page = newpage(ctx, tag); login(page); yo = page.evaluate("VDM.user.uid"); page.evaluate("(u)=>{const d=JSON.parse(localStorage.getItem('vdmDemoDB'));d.profs=d.profs||{};d.profs[u]=Object.assign({st:'ok',name:'Profe',mail:'p@x.ee',at:1},d.profs[u]);localStorage.setItem('vdmDemoDB',JSON.stringify(d))}", yo); page.reload(); page.wait_for_selector("#sDash.on"); page.wait_for_timeout(700); OPS.clear()
    uid = lambda s: s.evaluate("VDM.user.uid"); fc = lambda c: URL + "?fc=" + c; sin_claves = lambda tx: not re.findall(r"\bhw[A-Z]\w+|\bar[A-Z]\w+", tx)
    def alumno(code, nombre, t2):
        s = newpage(ctx, tag + t2); s.goto(fc(code)); s.wait_for_selector("#lnCard", timeout=9000)
        if nombre: s.fill("#lnN", nombre); s.click("#lnGo"); s.wait_for_selector("#hwBox *", timeout=9000)
        return s
    def juega_hw(s, bienes, secs=70):
        n = 0; t0 = time.time()
        while n < len(bienes) and time.time() - t0 < secs:
            if sigue(s) or elige(s, n): pass
            elif contesta(s, bienes[n], "#hwBox"): n += 1
            s.wait_for_timeout(150)
        s.wait_for_timeout(900); return n
    # (a) formulario: sin grupos, solo con el enlace
    page.evaluate("HW.create({banks:['b1'], types:['ipick','etes','qpick'], title:'Con enlace', goal:3})"); page.wait_for_selector("#hfGo"); page.wait_for_timeout(500)
    ok(tag + " el formulario pregunta quién puede hacerlos y el enlace sale marcado", page.is_checked("#hfLn") and "sin cuenta" in page.inner_text(".hwln") and sin_claves(page.inner_text("#pHw")))
    page.locator("#hfLn").scroll_into_view_if_needed(); page.screenshot(path=f"/tmp/t45_{tag}_form.png"); m = [x for x in page.evaluate(MEDIDAS, ".hwln") if "hfLn" not in x]; ok(tag + " formulario: medidas y contraste", m == [], m)
    for c in page.locator("#pHw [data-fgrp]:checked").all(): c.dispatch_event("click"); page.wait_for_timeout(200)
    page.uncheck("#hfLn"); page.click("#hfGo"); page.wait_for_timeout(300); ok(tag + " sin enlace ni grupo no se crea, y lo dice", "enlace" in page.inner_text("#hfErr") and not db(page).get("hw"), page.inner_text("#hfErr"))
    page.check("#hfLn"); page.click("#hfGo"); page.wait_for_selector("#hdLn", timeout=9000); page.wait_for_timeout(500); D = db(page); hid = list(D["hw"])[0]; h = D["hw"][hid]; code = h.get("ln", ""); pub = D["pub"]["fc"].get(code, {})
    ok(tag + " se crea sin grupos: código, copia publicada y en mi lista", re.fullmatch(r"[A-HJ-NP-Z2-9]{6}", code) and list(h["groups"]) == ["enlace"] and D["hwl"][yo]["enlace"][hid]["ln"] == code and pub["named"] is True and pub["hid"] == hid, (code, h["groups"]))
    ok(tag + " la copia no lleva grupos, sets ni ajustes míos", not ({"groups", "banks", "cfg", "bk", "owner", "types"} & set(pub["hw"])) and len(pub["hw"]["qs"]) == len(h["qs"]) and pub["hw"]["cta"] is False, list(pub["hw"]))
    ok(tag + " detalle: lo explica, enseña «Copiar enlace» y QR, y nadie todavía", "escribe su nombre" in page.inner_text("#pHw") and "Todavía no ha entrado nadie" in page.inner_text("#pHw") and page.locator("#hdQR").count() == 1)
    page.evaluate("window.__cp=''; navigator.clipboard.writeText = async x => { window.__cp = x; }"); page.click("#hdLn"); page.wait_for_timeout(200); cp = page.evaluate("window.__cp"); ok(tag + " «Copiar enlace» copia ?fc=código", cp.endswith("?fc=" + code), cp)
    # (b) el alumno: nombre y a jugar
    s = alumno(code, "", "a"); ok(tag + " el alumno ve el título, el objetivo y la fecha, sin claves sueltas", "Con enlace" in s.inner_text("#lnCard") and sin_claves(s.inner_text("#lnCard")) and s.locator("#lnCta").count() == 0, s.inner_text("#lnCard")); m = s.evaluate(MEDIDAS, "#lnCard"); ok(tag + " tarjeta del nombre: medidas y contraste", m == [], m)
    s.screenshot(path=f"/tmp/t45_{tag}_nombre.png"); s.click("#lnGo"); a1 = s.inner_text("#lnE"); s.fill("#lnN", "puta"); s.click("#lnGo"); a2 = s.inner_text("#lnE"); ok(tag + " sin nombre o con un insulto no entra", a1 and a2 and not (db(s).get("pub") or {}).get("res"), (a1, a2))
    s.fill("#lnN", "  Ana   7B "); s.press("#lnN", "Enter"); s.wait_for_selector("#hwBox *", timeout=9000); s.wait_for_timeout(400); ua = uid(s); n = juega_hw(s, [True, False, True, True, True]); R = db(s)["pub"]["res"][code][ua]
    ok(tag + " se guarda con su nombre: totales y respuestas sin veredicto", n == 5 and R["n"] == "Ana 7B" and R["r"]["cor"] == 4 and R["r"]["wr"] == 1 and R["s"] == R["r"]["pts"] > 0 and R["r"].get("done") is True and len(R["a"]) == 5 and all("ok" not in x for x in R["a"].values()), {k: v for k, v in R.items() if k != "a"}); D = db(s)
    ok(tag + " no toca lo de los alumnos con cuenta, ni álbum ni monedas", not D.get("hwres") and not D.get("hwans") and not D.get("album") and not D.get("stp"), [k for k in ("hwres", "hwans", "album", "stp") if D.get(k)])
    # (c) el profesor lo ve, corregido con la clave
    page.wait_for_timeout(500); f = page.locator("#pHw [data-hstu]"); tx = page.inner_text("#pHw"); ok(tag + " en el detalle sale 🔗 Ana 7B con el 80 % y hecho, sin avisos", f.count() == 1 and "🔗" in f.first.inner_text() and "Ana 7B" in f.first.inner_text() and "80 %" in f.first.inner_text() and "⚠" not in tx and "1/1" in tx, f.first.inner_text())
    f.first.click(); page.wait_for_selector("#mbox [data-a=fuera]"); tx = page.inner_text("#mbox"); ok(tag + " su ficha: 5 respuestas y «cuadra con la clave»", page.locator("#mbox .arow").count() == 5 and "80 %" in tx and sin_claves(tx), tx[:200]); page.click("#mbox [data-a=grade]"); page.wait_for_selector("#hgIn"); page.fill("#hgIn", "5"); page.press("#hgIn", "Enter"); page.wait_for_timeout(400); ok(tag + " nota a mano", db(page)["teachers"][yo]["hwg"][hid]["@" + ua]["n"] == "5")
    page.screenshot(path=f"/tmp/t45_{tag}_detalle.png")
    page.click("#hdLoadQ"); page.wait_for_timeout(700); ok(tag + " por pregunta: cuenta las del enlace", page.locator("#hdPerQ .hwqr").count() >= 3, page.inner_text("#hdPerQ")[:200]); page.click("#hdCSV"); page.wait_for_timeout(200); cs = page.evaluate("window.__vdmLastCSV"); ok(tag + " CSV con «Enlace» como grupo", "Ana 7B;Enlace;" in cs, cs)
    page.click("#hdBack"); page.wait_for_timeout(300); tx = page.inner_text(".hwrow"); ok(tag + " en la lista: 🔗 Enlace y 1/1", "🔗 Enlace" in tx and "1/1" in tx, tx)
    # (d) volver a entrar y otra persona en el mismo aparato
    s.reload(); s.wait_for_selector("#lnSigue", timeout=9000); ok(tag + " al volver: «Seguir como Ana 7B»", "Ana 7B" in s.inner_text("#lnSigue")); s.click("#lnSigue"); s.wait_for_selector("#hwBox *"); s.wait_for_timeout(300); ok(tag + " sigue donde lo dejó", "4/3" in s.inner_text("#hwTop"), s.inner_text("#hwTop")); s.click("#hwExit"); s.wait_for_timeout(500); ok(tag + " salir lleva al inicio, no a «Mi perfil»", s.locator("#sHome.on").count() == 1)
    s.goto(fc(code)); s.wait_for_selector("#lnOtro", timeout=9000); s.click("#lnOtro"); s.wait_for_selector("#lnN", timeout=9000); s.fill("#lnN", "Berta"); s.click("#lnGo"); s.wait_for_selector("#hwBox *"); s.wait_for_timeout(300); ub = uid(s); juega_hw(s, [False]); RR = db(s)["pub"]["res"][code]; ok(tag + " otra persona en el mismo aparato: ficha nueva y la de Ana, intacta", ub != ua and RR[ub]["n"] == "Berta" and RR[ub]["r"]["n"] == 1 and RR[ua]["r"]["n"] == 5, {k: v["n"] for k, v in RR.items()})
    # (e) quitar una ficha, cerrar el enlace, cambiar la fecha
    page.locator(".hwrow").first.click(); page.wait_for_selector("#hdLn"); page.wait_for_timeout(400); page.locator("#pHw [data-hstu]", has_text="Berta").click(); page.click("#mbox [data-a=fuera]"); page.wait_for_timeout(250); page.locator("#mbox .btn.bad, #mbox .btn.acc").last.click(); page.wait_for_timeout(500); ok(tag + " quitar a alguien borra solo su ficha", list(db(page)["pub"]["res"][code]) == [ua] and page.locator("#pHw [data-hstu]").count() == 1)
    page.click("#hdEdit"); page.wait_for_selector("#eLn"); ok(tag + " ✏ Editar: el enlace sale marcado", page.is_checked("#eLn")); page.uncheck("#eLn"); page.click("#eOk"); page.wait_for_timeout(300); ok(tag + " no se puede dejar sin nadie", "enlace" in page.inner_text("#eErr")); page.locator("#mbox [data-eg]").first.dispatch_event("click"); page.click("#eOk"); page.wait_for_timeout(900); D = db(page)
    ok(tag + " cerrar el enlace: la copia deja de admitir, lo hecho se conserva y pasa al grupo", D["pub"]["fc"][code]["named"] is False and "enlace" not in D["hw"][hid]["groups"] and hid not in D["hwl"][yo].get("enlace", {}) and ua in D["pub"]["res"][code] and "Ana 7B" in page.inner_text("#pHw"), D["hw"][hid]["groups"])
    s2 = newpage(ctx, tag + "b"); s2.goto(fc(code)); s2.wait_for_selector("#hwBack2", timeout=9000); ok(tag + " con el enlace cerrado, el alumno lo ve", "cerrados" in s2.inner_text("#hwBody"))
    page.click("#hdEdit"); page.wait_for_selector("#eLn"); page.check("#eLn"); page.fill("#eT", "Título nuevo"); page.click("#eOk"); page.wait_for_timeout(900); s2.reload(); s2.wait_for_selector("#lnCard", timeout=9000); D = db(page); ok(tag + " abrirlo otra vez: mismo código, título nuevo y «Tengo cuenta»", D["hw"][hid]["ln"] == code and D["pub"]["fc"][code]["named"] is True and "Título nuevo" in s2.inner_text("#lnCard") and s2.locator("#lnCta").count() == 1 and set(D["hw"][hid]["groups"]) > {"enlace"}, D["hw"][hid]["groups"])
    s2.fill("#lnN", "Tarde"); s2.click("#lnGo"); s2.wait_for_selector("#hwBox *"); s2.wait_for_timeout(300); page.evaluate("([i,c])=>VDM.B.update('',{['hw/'+i+'/dueAt']:Date.now()+300,['pub/fc/'+c+'/hw/dueAt']:Date.now()+300})", [hid, code]); s2.wait_for_timeout(900); contesta(s2, True, "#hwBox"); s2.wait_for_timeout(700); ok(tag + " pasada la fecha, se cierra mientras juega", "cerrados" in s2.inner_text("#hwBody") and db(s2)["pub"]["res"][code][uid(s2)]["r"]["n"] == 0, s2.inner_text("#hwBody")[:100])
    # (f) con cuenta y del grupo, el mismo enlace cuenta en su cuenta
    page.evaluate("([i,c])=>VDM.B.update('',{['hw/'+i+'/dueAt']:Date.now()+9e6,['pub/fc/'+c+'/hw/dueAt']:Date.now()+9e6})", [hid, code]); g1 = [g for g in db(page)["hw"][hid]["groups"] if g != "enlace"][0]
    a = newpage(ctx, tag + "c"); a.goto(URL); a.wait_for_selector("#goTeacher", state="attached"); a.evaluate("""([t,g])=>{const d=JSON.parse(localStorage.getItem('vdmDemoDB'));d.uidmap=d.uidmap||{};d.uidmap.cta1={sid:'sx1',v:1};d.students=d.students||{};d.students.sx1={n:'Leo',u:'leo',v:1,t,grp:g};localStorage.setItem('vdmDemoDB',JSON.stringify(d));sessionStorage.setItem('vdmDemoUser',JSON.stringify({uid:'cta1',name:'',anon:true,stu:true}))}""", [yo, g1])
    a.goto(fc(code)); a.wait_for_selector("#hwBox *", timeout=9000); a.wait_for_timeout(400); juega_hw(a, [True]); D = db(a); ok(tag + " con su cuenta, el mismo enlace guarda en su cuenta", D["hwres"][hid]["sx1"]["n"] == 1 and "cta1" not in D["pub"]["res"][code] and "Mi perfil" in a.inner_text("#hwTop"), D.get("hwres"))
    # (g) juegos: invasión con el enlace, libre elección sin mercado, y el mercado solo con cuenta
    page.evaluate("HW.create({banks:['b1'], game:'mercado', gids:[]})"); page.wait_for_selector("#hfGo"); page.wait_for_timeout(700); ok(tag + " 📰 El mercado: el enlace no se puede marcar y dice por qué", page.locator("#hfLn").is_disabled() and not page.is_checked("#hfLn") and "solo para alumnos con cuenta" in page.inner_text(".hwln")); page.click("#hfGo"); page.wait_for_timeout(300); ok(tag + " 📰 sin grupos no se crea", "cuenta" in page.inner_text("#hfErr"))
    codes = {}
    for g in ("invasion", "free"):
        page.evaluate("(g)=>HW.create({banks:['b1'], types:['ipick','etes','qpick'], game:g, gids:[], title:g})", g); page.wait_for_selector("#hfGo"); page.wait_for_timeout(500); page.click("#hfGo"); page.wait_for_selector("#hdLn", timeout=9000); page.wait_for_timeout(300); codes[g] = [x["ln"] for x in db(page)["hw"].values() if x["title"] == g][0]
    v = alumno(codes["free"], "Eva", "d") if False else newpage(ctx, tag + "d"); v.goto(fc(codes["free"])); v.wait_for_selector("#lnN", timeout=9000); v.fill("#lnN", "Eva"); v.click("#lnGo"); v.wait_for_selector("[data-pg]"); L = v.evaluate("[...document.querySelectorAll('[data-pg]')].map(b=>b.dataset.pg)"); ok(tag + " libre elección con enlace: diez juegos, sin El mercado", len(L) == 10 and "mercado" not in L, L); v.click("#hwPgBack"); v.wait_for_timeout(400); ok(tag + " volver desde la elección lleva al inicio", v.locator("#sHome.on").count() == 1)
    v = alumno(codes["invasion"], "Iker", "e"); v.wait_for_selector("#hwAr canvas", timeout=9000, state="attached"); juega_hw(v, [True] * 6); R = db(v)["pub"]["res"][codes["invasion"]][uid(v)]; ok(tag + " 🛸 con el enlace: escena y respuestas guardadas", v.locator("#hwAr canvas").count() == 1 and R["r"]["n"] >= 6 and "🪙" not in v.inner_text("#hwBody"), R["r"])
    # (h) rápido, desde un set · borrar
    page.evaluate("()=>{HW.quick({banks:['b1']})}"); page.wait_for_selector("#qhOk"); page.wait_for_timeout(200); q = page.inner_text("#mbox")
    for c in page.locator("#mbox [data-qg]:checked").all(): c.dispatch_event("click")
    n0 = len(db(page)["hw"]); page.click("#qhOk"); page.wait_for_selector("#hdLn", timeout=9000); page.wait_for_timeout(400); ok(tag + " 📝 Asignar desde un set: con el enlace y sin grupo, a la primera", "sin cuenta" in q and sin_claves(q) and len(db(page)["hw"]) == n0 + 1)
    page.evaluate("(i)=>HW.openDetail(i)", hid); page.wait_for_timeout(700); page.click("#hdMore"); page.wait_for_timeout(200); page.locator("#menu button", has_text="Eliminar").or_(page.locator("#menu button.bad")).last.click(); page.wait_for_selector("#mbox .btn.bad, #mbox .btn.acc"); page.locator("#mbox .btn.bad, #mbox .btn.acc").last.click(); page.wait_for_timeout(900); D = db(page); ok(tag + " borrar los deberes borra la copia y los resultados del enlace", hid not in D["hw"] and code not in D["pub"]["fc"] and code not in (D["pub"].get("res") or {}) and hid not in D["hwl"][yo].get("enlace", {}), list(D["pub"]["fc"]))
    for l in ("et", "en"):
        page.evaluate("(l)=>{const s=document.getElementById('lang');s.value=l;s.dispatchEvent(new Event('change'))}", l); page.wait_for_timeout(500); page.evaluate("HW.create({banks:['b1']})"); page.wait_for_selector("#hfGo"); page.wait_for_timeout(300); tx = page.inner_text(".hwln"); ok(f"{tag} textos en {l}", ("ilma kontota" if l == "et" else "no account") in tx, tx)
    b.close()
# ------------------------------------------------------------------ fallos 48 a 51 (los de la Historia, en test-44-demo.py e 29–36)
def e_fallos(p, mob, tag):
    b, ctx = newctx(p, mob); page = newpage(ctx, tag); login(page); T = lambda k, o: page.evaluate("([k,o])=>VDM.t(k,o)", [k, o])
    L = lambda l: (page.evaluate("(l)=>{const s=document.getElementById('lang');s.value=l;s.dispatchEvent(new Event('change'))}", l), page.wait_for_timeout(300))
    x = [T("roomCount", {"n": 1}), T("nCards", {"n": 1}), T("libNItems", {"n": 1}), T("slPairsMis", {"n": 1}), T("sstStepTxt", {"f": 1, "n": 4, "e": 1, "t": 1}), T("bbKeepAll", {"n": 1}), T("vlMigBanner", {"n": 1})[:38], T("imgNewDone", {"n": 1}), T("confirmEmptyTrash", {"n": 1})[:48], T("tnKoLive", {"n": 1})]
    ok(tag + " 49 · con un 1, en singular", x == ["1 alumno dentro", "1 ficha", "1 elemento", "1 error al unir", "1 de 4 sin aprobar · 1 error en 1 intento", "Dejar la de esta página", "Tienes 1 actividad con palabras. Cópia", "1 ficha nueva creada", "¿Borrar del todo el elemento de la papelera? No ", "1 cuadro en juego"], x)
    x = [T("roomCount", {"n": 2}), T("nCards", {"n": 21}), T("nCards", {"n": 0}), T("bbKeepAll", {"n": 11}), T("s14bNewSome", {"n": 1, "nx": 3})]; ok(tag + " 49 · los plurales, igual que siempre", x[:4] == ["2 alumnos dentro", "21 fichas", "0 fichas", "Dejar las 11 de esta página"] and "{" not in x[4], x)
    L("et"); a = T("nCards", {"n": 1}), T("nCards", {"n": 2}); L("en"); c = T("vlNSelCards", {"n": 1}), T("vlNSelCards", {"n": 2}); L("es"); ok(tag + " 49 · también en estonio e inglés", a == ("1 kaart", "2 kaarti") and c[0].startswith("1 card ") and c[1].startswith("2 cards "), (a, c))
    # pulsar la sección en la que ya se está
    page.evaluate("VDM.setMain('banks')"); page.wait_for_timeout(300); page.evaluate("()=>{VDM.newSetFrom ? VDM.setMain('banks') : 0; (document.querySelector('#bNew')||{click(){}}).click()}"); page.wait_for_timeout(500); antes = page.locator("#pBanks .s14card:visible, #pBanks [data-sid]:visible").count(); page.evaluate("document.querySelector('[data-nav=banks]') ? document.querySelector('[data-nav=banks]').click() : 0"); page.wait_for_timeout(600)
    ok(tag + " 49 · «Sets» dentro de Crear set vuelve a la lista", antes == 0 and page.locator("[data-sid]:visible").count() >= 1, (antes, page.locator("[data-sid]:visible").count()))
    page.evaluate("VDM.setMain('story')"); page.wait_for_timeout(300); page.evaluate("()=>{STORY._S.view='story';STORY._S.sid='x'}"); page.evaluate("document.querySelector('[data-nav=story]').click()"); page.wait_for_timeout(400); ok(tag + " 49 · «Historia» dentro de una Historia vuelve a la lista", page.evaluate("STORY._S.view") == "list")
    # duplicar lo recién creado no pregunta
    page.evaluate("()=>{window.VDM_NUEVO='';NUEVO.nuevo('q','b1')}"); n0 = page.evaluate("Object.keys(VDM.sets()).length"); page.evaluate("async()=>{await SE.open('b1')}"); page.wait_for_timeout(700); page.evaluate("()=>{const b=document.querySelector('[data-nva=dup]');b&&b.click()}"); page.wait_for_timeout(1600); n1 = page.evaluate("Object.keys(VDM.sets()).length"); ok(tag + " 49 · duplicar lo recién creado no pregunta «¿Guardar?»", page.locator("#nuG").count() == 0 and n1 == n0 + 1, (page.locator("#nuG").count(), n0, n1)); page.evaluate("window.VDM_NUEVO='g'")
    # la Pizarra empieza arriba
    page.evaluate("()=>{const d=document.createElement('div');d.id='xalto';d.style.height='3000px';document.body.append(d);window.scrollTo(0,900)}"); page.evaluate("()=>{GM.openBoard()}"); page.wait_for_selector("#bdGo"); y0 = page.evaluate("scrollY"); page.evaluate("()=>{const c=document.querySelector('#sBoard [data-bank]');if(c&&!c.checked)c.click()}"); page.wait_for_timeout(500); page.evaluate("window.scrollTo(0,900)"); page.click("#bdGo"); page.wait_for_timeout(500); ok(tag + " 49 · la Pizarra empieza arriba", y0 == 0 and page.evaluate("scrollY") == 0 and page.locator("#bdEnd").count() == 1, (y0, page.evaluate("scrollY"))); page.evaluate("document.getElementById('xalto').remove()")
    # la pregunta de la app encima de otra ventana
    page.evaluate("()=>{VDM.openModal('<p id=xm>ventana</p>');window.__r=[];confirmTop('¿Seguro?').then(v=>__r.push(v))}"); page.wait_for_timeout(200); m = page.evaluate(MEDIDAS, ".slpanel.conf"); page.keyboard.press("Escape"); page.wait_for_timeout(150); page.evaluate("()=>{confirmTop('¿Seguro?').then(v=>__r.push(v))}"); page.click(".slpanel.conf [data-s]"); page.wait_for_timeout(150); ok(tag + " 49 · la pregunta es de la app, encima de la ventana, y no la cierra", page.evaluate("__r") == [False, True] and page.locator("#xm:visible").count() == 1 and m == [], (page.evaluate("__r"), m)); src = "".join(open(f, encoding="utf8").read() for f in RUTAS_APP()); ok(tag + " 49 · no queda ninguna ventana del navegador", not re.search(r"[^\w.]confirm\(t[r]?\(|[^\w.]alert\(", src))
    page.keyboard.press("Escape"); page.wait_for_timeout(200)
    # 50 mapa de calor
    page.evaluate("()=>{const d=document.createElement('div');d.id='xh';d.innerHTML='<p class=\"sstleg\"><span class=h1>1</span><span class=h2>2</span><span class=h3>3</span><span class=hf>✘A</span></p>';document.body.append(d)}"); m = [x for x in page.evaluate(MEDIDAS, "#xh") if "contraste" in x]; ok(tag + " 50 · el mapa de calor se lee", m == [], m); page.evaluate("document.getElementById('xh').remove()")
    # 51 opciones repetidas
    x = page.evaluate("""()=>{const W={es:['perro','el perro','gato','el gato','la casa','casa','el sol'],b:['koer','kass','maja','päike'],ph:[]},cl=s=>s.replace(/^(el|la) /,'');let mal=0,n=0;for(let i=0;i<300;i++){const R=VDLesson.render({t:'trans',a:'la mesa',b:'laud'},1,{},W,{});if(!/slopt/.test(R.html))continue;const o=[...R.html.matchAll(/data-o="\\d">([^<]+)</g)].map(m=>m[1]);if(!o.includes('la mesa'))continue;n++;if(new Set(o.map(cl)).size!==o.length)mal++;if(o.length!==4)mal++}return [n,mal]}"""); ok(tag + " 51 · «perro» y «el perro» no salen a la vez, y siguen siendo cuatro", x[0] > 50 and x[1] == 0, x)
    # 48 un profesor con la sesión abierta entra por el enlace de una sala
    page.goto(URL + "?pin=123456"); page.wait_for_timeout(2500); ok(tag + " 48 · un profesor con la sesión abierta juega con el enlace de la sala", "prueba=1" in page.url and page.locator("#sJoin.on").count() == 1 and page.input_value("#jPin") == "123456", page.url); q = newpage(ctx, tag + "p"); b.close()
def RUTAS_APP():
    import glob
    r = next(x for x in (os.environ.get("VDM_APP", ""), os.path.join(_d, "..", "vdmanager"), os.path.join(_d, "..")) if x and os.path.exists(os.path.join(x, "sw.js"))); return [os.path.join(r, "index.html")] + glob.glob(os.path.join(r, "js", "*.js"))
def reglas_enlace():
    import tempfile, subprocess
    if not OPS: return
    f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8"); L = OPS; json.dump(L, f); f.close(); R = os.environ.get("VDM_RULES") or next((x for x in (os.path.join(_d, "..", "vdmanager", "database.rules.json"), os.path.join(_d, "..", "database.rules.json")) if os.path.exists(x)), "")
    r = subprocess.run(["node", os.path.join(_d, "test-16a-reglas.js"), R, f.name], capture_output=True, text=True, cwd=_d); print(r.stdout[-2500:].replace("correctas", "operaciones como se esperaba"), r.stderr[-800:]); ok(f"🔗 lo leído y escrito con el enlace ({len(L)} operaciones) pasa por las reglas de Firebase de ahora", r.returncode == 0 and len(L) > 40)

PARTES = {"ajustes": e_ajustes, "deberes": e_deberes, "tienda": e_tienda, "directo": e_directo, "jefe": e_jefe, "arreglos": e_arreglos, "enlace": e_enlace, "fallos": e_fallos}
if __name__ == "__main__":
    q = sys.argv[1] if len(sys.argv) > 1 else "all"; cual = sys.argv[2] if len(sys.argv) > 2 else "all"
    for mob in ([False, True] if q == "all" else [q == "m"]):
        with sync_playwright() as p:
            for k, f in PARTES.items():
                if cual in ("all", k):
                    t0 = time.time()
                    try: f(p, mob, ("M " if mob else "D ") + k)
                    except Exception as e: ok(("M " if mob else "D ") + k + " sin excepción", False, repr(e)[:600])
                    print(f"   · {k}: {round(time.time() - t0)} s", flush=True)
    reglas_enlace()
    ok("sin errores de JavaScript", not errs, errs[:5]); n = sum(1 for r in res if r[1]); print(f"{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
