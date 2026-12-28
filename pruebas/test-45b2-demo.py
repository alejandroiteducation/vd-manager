"""Pruebas de la v0.45-b2: robos entre alumnos en El mercado, Atletismo, Invasión y Zombis, 🎭 «Robar 20 %» (fallo 54), 📋 Tabla ampliar una imagen (fallo 55), ▶ Solo (sin escribir nada) y preguntas que no se repiten (fallo 56).
Uso: python3 test-45b2-demo.py [d|m|all] [robos|tabla|solo|all]   (d = 1280 px, m = móvil 390 px)
Necesita las otras pruebas en la misma carpeta y la copia DEMO en http://localhost:8765/ (ci.sh la prepara)."""
import sys, os, json, time, re
_d = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _d)
exec(compile(open(os.path.join(_d, "test-45-demo.py"), encoding="utf8").read().split('\nif __name__ == "__main__":')[0], os.path.join(_d, "test-45-demo.py"), "exec"))
FX = "[...document.body.classList].filter(c=>c.startsWith('fx-')).join()"
# v0.45-b2.1 (fallo 59): en la web publicada no hay window.VDM. Con él a la vista, ▶ Solo iba bien en las pruebas y no se abría en la web: por eso en «solo» se esconde. En lo demás no, porque estas pruebas lo usan para ir de un menú a otro
def comoweb(ctx): ctx.add_init_script("Object.defineProperty(window,'VDM',{configurable:true,get(){return undefined},set(){}})")
def scs(page, pin): return {v["name"]: v for v in room(page, pin)["sc"].values()}
def avisos(page, pin): return [x["txt"] for x in (room(page, pin).get("feed") or {}).values()]
def caja(pg, quien=None):
    """caja abierta: elige la primera; si hay que elegir a quién, a «quien» o al primero"""
    try:
        if pg.locator("#gChest.on .ch").count(): pg.locator("#gChest .ch").first.click(timeout=800); pg.wait_for_timeout(250); return True
        L = pg.locator("#gChest.on [data-u]")
        if L.count(): (pg.locator("#gChest.on [data-u]", has_text=quien) if quien and pg.locator("#gChest.on [data-u]", has_text=quien).count() else L).first.click(timeout=800); pg.wait_for_timeout(200); return True
    except Exception: pass
    return pg.locator("#gChest.on").count() > 0
def rueda(page, pin, S, prob, secs, hasta=None, quien=None):
    n = [0] * len(S); t0 = time.time(); xs = [0] * len(S); vis = [set() for _ in S]
    while time.time() - t0 < secs:
        for i, pg in enumerate(S):
            if caja(pg, quien): vis[i].add(re.sub(r"\s+", " ", pg.inner_text("#gChest"))[:90]); continue
            if elige(pg, xs[i]): xs[i] += 1; continue
            if sigue(pg): continue
            if contesta(pg, prob[i](n[i]), "#qBox"): n[i] += 1
        if page.locator("#dBtns .btn.acc").count() and "Siguiente" in page.locator("#dBtns").inner_text() and not any(pg.locator("#gChest.on").count() for pg in S):
            page.wait_for_timeout(3300)      # v0.46-b3: primero la respuesta (1,5 s), luego la jugada y luego la caja
            if any(pg.locator("#gChest.on").count() for pg in S): continue
            try: page.locator("#dBtns .btn.acc").first.click(timeout=800)
            except Exception: pass
        page.wait_for_timeout(100)
        if room_game(page, pin).get("st") == "end" or (hasta and hasta()): break
    return n, vis
def listo(S):
    """que no quede ninguna jugada ni caja a medias: los puntos y la munición cambian al acabar la jugada (v0.46-b3)"""
    t0 = time.time()
    while time.time() - t0 < 15 and any(pg.evaluate("(()=>{const p=GM._ps();return !!p&&!p.over&&(!p.q||p.busy)})()") for pg in S): [caja(pg) for pg in S]; S[0].wait_for_timeout(150)
def sorteo(S, tabla, quien="elige"):
    """en la prueba, la caja que toca: la tabla de ese navegador solo tiene esa"""
    for pg in S: pg.evaluate("(T)=>{const p=GM._ps();if(p&&p.ar&&p.ar.robos)p.ar.robos.tabla=T}", tabla)
def troll(page, quien, que):
    page.locator("[data-mdtool=troll]:visible").first.click(); page.wait_for_timeout(300); page.locator("#mbox [data-who]", has_text=quien).first.click(); page.wait_for_timeout(200); page.locator("#mbox " + que).click(); page.wait_for_timeout(700)

# ------------------------------------------------------------------ robos
def e_robos(p, mob, tag):
    # los ajustes: la casilla sale en los cuatro juegos de toda la clase y en ninguno más
    b, ctx = newctx(p, mob); page = newpage(ctx, tag); login(page); nueva(page); hay = {}
    for g in AR + ["tenis", "classic", "pick"]:
        page.click(f"[data-game={g}]"); page.wait_for_timeout(700); hay[g] = page.locator("#suArRob").count()
        if g == "mercado": ok(tag + " viene marcada", page.locator("#suArRob").is_checked())
        if g == "invasion": ok(tag + " en Invasión explica la munición", "munición" in page.inner_text("#hBody"))
        page.go_back(); page.wait_for_timeout(400)
    ok(tag + " casilla «Cajas y robos» solo en los juegos de toda la clase", [g for g, n in hay.items() if n] == ["atletismo", "invasion", "zombies", "mercado"], hay); b.close()

    # 🏃 atletismo: robar una zancada (al que elige) y plátano
    b, page, pin, S = abre(p, mob, tag, "atletismo", "ffa", 3, 0, (("#suN", "9"),)); page.click("#hStart"); S[0].wait_for_selector("#sPlay.on", timeout=8000); S[0].wait_for_function("GM._ps()&&GM._ps().ar", timeout=15000); S[1].wait_for_function("GM._ps()&&GM._ps().ar", timeout=15000); S[2].wait_for_function("GM._ps()&&GM._ps().ar", timeout=15000)
    sorteo(S[:1], [["z1", 100]]); sorteo(S[1:], [["vacia", 100]]); ok(tag + " 🏃 la partida lleva los robos", room_game(page, pin).get("rob") == 1)
    antes = {}
    def robado(): return any("le roba" in x for x in avisos(page, pin))
    n, vis = rueda(page, pin, S, [lambda k: True, lambda k: True, lambda k: False], 60, robado, "Berta"); S[1].wait_for_timeout(500); sc = scs(page, pin)
    ok(tag + " 🏃 a los 3 aciertos sale la caja y se roba una zancada", robado() and any("Elige una caja" in x for x in vis[0]), (vis, avisos(page, pin))); ok(tag + " 🏃 quien roba gana una y a la víctima se le resta", sc["Ana"]["prog"] == sc["Ana"]["cor"] + 1 and sc["Berta"]["prog"] == sc["Berta"]["cor"] - 1, {k: (v["cor"], v["prog"]) for k, v in sc.items()})
    ok(tag + " 🏃 la pizarra lo cuenta", re.search(r"Ana le roba \d 👟 a Berta", " ".join(avisos(page, pin))) and "le roba" in page.inner_text("#hBody"), avisos(page, pin))
    a = scs(page, pin)["Ana"]["prog"]; S[0].reload(); S[0].wait_for_function("window.GM&&GM._ps()&&GM._ps().ar", timeout=20000); S[0].wait_for_timeout(500); ok(tag + " 🏃 al recargar conserva la zancada robada", S[0].evaluate("GM._ps().solved.size") == a, (a, S[0].evaluate("GM._ps().solved.size")))
    # fallo 54: 🎭 «Quitar el 20 %» quita zancadas
    b0 = scs(page, pin)["Berta"]["prog"]; troll(page, "Berta", "[data-ta=steal]"); b1 = scs(page, pin)["Berta"]["prog"]; ok(tag + " 54 · 🎭 en la carrera quita zancadas de verdad", b1 == b0 - max(1, round(b0 * .2)), (b0, b1))
    # nadie cruza la meta con una zancada robada
    S[0].evaluate("()=>{const p=GM._ps();for(let i=p.solved.size;i<8;i++)p.solved.add('+x'+i)}"); r = S[0].evaluate("()=>{const p=GM._ps();p.ar.robos.da('z2',{uid:'nadie',name:'X',prog:5});return [p.solved.size,p.fin]}"); ok(tag + " 🏃 con lo robado no se cruza la meta", r[0] == 8 and not r[1], r); b.close()

    # 📰 el mercado: robar, rata, periódico; quien no tiene cuenta queda fuera
    b, page, pin, S = abre(p, mob, tag, "mercado", "ffa", 3, 2); page.click("#hStart"); [S[i].wait_for_function("GM._ps()&&GM._ps().ar", timeout=20000) for i in (0, 1)]; sorteo(S[:1], [["r25", 100]]); sorteo(S[1:2], [["vacia", 100]])
    n, vis = rueda(page, pin, S, [lambda k: True] * 3, 90, robado, "Berta"); S[1].wait_for_timeout(600); f = [x for x in avisos(page, pin) if "le roba" in x]; ok(tag + " 📰 a los 2 aciertos, robar un 25 %", f and re.search(r"Ana le roba \d+ € a Berta", f[0]), (vis, avisos(page, pin)))
    ok(tag + " 📰 quien no tiene cuenta ni roba ni le roban", not any("Carl" in x for x in vis[0]) and not vis[2], vis)
    tot = "()=>{const x=JSON.parse(localStorage.vdmMk||'null'),p=GM._ps();return [p.score,x&&MK.total(x.s)]}"
    # el que manda es lo que tiene el alumno: se mira el puesto, no solo los puntos
    v0 = S[1].evaluate("GM._ps().score"); S[0].evaluate("()=>{const p=GM._ps(),u=Object.entries(p.players).find(([k,x])=>x.name==='Berta')[0];p.ar.robos.da('rata',{uid:u,name:'Berta',score:1000});}"); S[1].wait_for_timeout(700); v1 = S[1].evaluate(tot); ok(tag + " 📰 la rata se come género o dinero, y queda guardado", v1[0] < v0 and v1[0] == v1[1], (v0, v1))
    S[0].evaluate("()=>{const p=GM._ps(),u=Object.entries(p.players).find(([k,x])=>x.name==='Berta')[0];p.ar.robos.da('prensa',{uid:u,name:'Berta',score:1000});}"); S[1].wait_for_timeout(400); t0 = time.time(); tr = ""
    while time.time() - t0 < 60 and "Don Trampas" not in tr:
        if S[1].locator(".artra").count(): tr = S[1].inner_text(".artra"); break
        if caja(S[1]) or sigue(S[1]) or elige(S[1], 0): continue
        if contesta(S[1], True, "#qBox"):
            try: S[1].wait_for_selector(".artra, .arper", timeout=3000)      # si no, a veces el robot cerraba el consejo antes de leerlo
            except Exception: pass
    ok(tag + " 📰 periódico cambiado: acierta y le aconseja Don Trampas, con el nombre de quien ha sido", "Ana te ha cambiado el periódico" in tr, tr[:160])
    # fallo 54: 🎭 quita dinero que no vuelve al cerrar el día
    d0 = S[0].evaluate("GM._ps().score"); troll(page, "Ana", "[data-ta=steal]"); S[0].wait_for_timeout(500); d1 = S[0].evaluate("GM._ps().score"); s1 = S[0].evaluate(tot); ok(tag + " 54 · 🎭 en El mercado quita dinero de verdad", abs((d0 - d1) - round(d0 * .2)) <= 1 and s1[1] == d1, (d0, d1, s1))
    page.wait_for_timeout(300); ok(tag + " 📰 medidas y contraste con las cajas en juego", S[0].evaluate(MEDIDAS, "#arAl") == [], S[0].evaluate(MEDIDAS, "#arAl")[:5]); b.close()

    # 🧟 zombis: munición, robar la mitad y lanzarla
    b, page, pin, S = abre(p, mob, tag, "zombies", "boss", 3, 0); page.click("#hStart"); [x.wait_for_function("GM._ps()&&GM._ps().ar", timeout=20000) for x in S]; sorteo(S[:1], [["mh", 100]]); sorteo(S[1:], [["vacia", 100]]); ok(tag + " 🧟 empieza sin munición y sin poder lanzar", "0 🍅" in S[0].inner_text("#arAl .arbar") and S[0].locator("[data-lanza]").is_disabled())
    n, vis = rueda(page, pin, S, [lambda k: True, lambda k: True, lambda k: k % 2 == 0], 60, robado, "Berta"); listo(S); S[1].wait_for_timeout(500); sc = scs(page, pin); f = [x for x in avisos(page, pin) if "le roba" in x]; m = re.search(r"roba (\d+) 🍅", f[0]) if f else None
    ok(tag + " 🧟 una por acierto, y robar la mitad", m and sc["Ana"]["mu"] == sc["Ana"]["cor"] + int(m.group(1)) and sc["Berta"]["mu"] == sc["Berta"]["cor"] - int(m.group(1)), (f, {k: (v["cor"], v.get("mu")) for k, v in sc.items()}))
    t0 = time.time()
    while time.time() - t0 < 20 and caja(S[0]): S[0].wait_for_timeout(200)
    listo(S); mu, dm, pt = S[0].evaluate("()=>{const p=GM._ps();return [p.mu,p.dmg,p.score]}")
    S[0].evaluate("()=>{const p=GM._ps();}"); S[0].locator("[data-lanza]").click(); S[0].wait_for_timeout(500); mu2, dm2, pt2 = S[0].evaluate("()=>{const p=GM._ps();return [p.mu,p.dmg,p.score]}"); esp = round(mu * 40 * (2 if mu >= 10 else 1.5 if mu >= 5 else 1)); ok(tag + " 🧟 lanzar: gasta todo y es daño y puntos", mu >= 3 and mu2 == 0 and dm2 - dm in (esp, round(esp / 2)) and pt2 - pt == dm2 - dm, (mu, mu2, dm, dm2, esp)); ok(tag + " 🧟 la pizarra lo cuenta", any("lanza" in x for x in avisos(page, pin)), avisos(page, pin)[-4:])
    S[0].wait_for_timeout(1500); x = S[0].evaluate(MEDIDAS, "#arAl .arbar"); ok(tag + " 🧟 medidas y contraste de la munición", x == [], x[:5]); ok(tag + " 🧟 la barra de munición cabe", S[0].evaluate("(()=>{const b=document.querySelector('.armun');return b.scrollWidth<=b.clientWidth+1})()"))
    S[0].screenshot(path=f"/tmp/t45b2_{tag}_zombis.png"); b.close()

    # 🛸 invasión, dirigida: la caja sale al cerrar la pregunta y no tapa la siguiente
    b, page, pin, S = abre(p, mob, tag, "invasion", "boss", 2, 0, ("[data-rit=dir]",)); page.click("#hStart"); [x.wait_for_function("GM._ps()&&GM._ps().ar", timeout=20000) for x in S]; sorteo(S, [["m1", 100]]); n, vis = rueda(page, pin, S, [lambda k: True] * 2, 110, robado); ok(tag + " 🛸 dirigida: a los 3 aciertos sale la caja y se roba", robado() and any("🔋" in x for x in avisos(page, pin)), (n, vis, avisos(page, pin)))
    t0 = time.time()
    while time.time() - t0 < 15 and any(caja(pg) for pg in S): page.wait_for_timeout(200)
    ok(tag + " 🛸 y la partida sigue", page.locator("#dBtns .btn.acc").count() == 1 or room_game(page, pin)["st"] == "end"); b.close()

    # sin la casilla no hay cajas
    b, page, pin, S = abre(p, mob, tag, "atletismo", "ffa", 2, 0, (("#suN", "5"), "#suArRob")); page.click("#hStart"); S[0].wait_for_function("GM._ps()&&GM._ps().ar", timeout=20000); n, vis = rueda(page, pin, S, [lambda k: True] * 2, 60); ok(tag + " sin la casilla: ni una caja, y se llega a la meta", not vis[0] and not vis[1] and room_game(page, pin)["st"] == "end" and not room_game(page, pin).get("rob"), (vis, room_game(page, pin)["st"])); b.close()

# ------------------------------------------------------------------ 📋 tabla
def verbo(page, inf, per):
    page.evaluate("()=>{VDM.setMain('vlib')}"); page.wait_for_timeout(200); page.evaluate("()=>{window.VDM_LISTA='';VL.newSet()}"); page.click("[data-vk0=v]"); page.wait_for_selector("#vbInf"); page.fill("#vbInf", inf); page.keyboard.press("Enter"); page.wait_for_selector(".vbtab"); page.wait_for_timeout(300)
    if page.locator("[data-vb='f:s']").get_attribute("aria-pressed") != "true": page.click("[data-vb='f:s']"); page.wait_for_timeout(300)
    for x in page.evaluate("()=>[...document.querySelectorAll('[data-vb^=\"per:\"][aria-pressed=true]')].map(b=>b.dataset.vb.slice(4))"):
        if int(x) not in per: page.click(f"[data-vb='per:{x}']"); page.wait_for_timeout(60)
    page.wait_for_timeout(900)
def tarj(pg, tx): return pg.locator(".tbt-p [data-f]", has_text=re.compile("^" + re.escape(tx) + "$")).first
def arrastra(pg, a, c):
    x, y = a.bounding_box(), c.bounding_box(); pg.mouse.move(x["x"] + x["width"] / 2, x["y"] + x["height"] / 2); pg.mouse.down(); pg.mouse.move(x["x"] + x["width"] / 2 + 12, x["y"] + 5, steps=3); pg.mouse.move(y["x"] + y["width"] / 2, y["y"] + y["height"] / 2, steps=6); pg.mouse.up(); pg.wait_for_timeout(120)
CAS = "()=>[...document.querySelectorAll('.tbt-c')].map(c=>[c.dataset.k,c.className.replace('tbt-c','').trim(),(c.innerText||(c.querySelector('input')||{}).value||'').trim()])"
def e_tabla(p, mob, tag):
    b, ctx = newctx(p, mob); page = newpage(ctx, tag); login(page); ok(tag + " la Tabla no se baja al arrancar", page.evaluate("!window.TABLA")); [verbo(page, v, (1, 2, 9, 5)) for v in ("ser", "estar", "tener")]; u = page.evaluate("VDM.user.uid"); vl = db(page)["teachers"][u]["vlib"]["s"]; ok(tag + " tres listas de verbos", sorted((v.get("vb") or {}).get("inf", "") for v in vl.values() if v.get("vb")) == ["estar", "ser", "tener"], list(vl))
    page.evaluate("()=>{VDM.setMain('cl')}"); page.wait_for_selector("#clNew"); page.click("#clNew"); ok(tag + " Tabla está entre los tipos", "Tabla" in page.inner_text("[data-clt=tabla]")); page.click("[data-clt=tabla]"); page.wait_for_selector(".tbted"); ok(tag + " editor: dos columnas y tres filas, y dice qué falta", page.locator(".tbted tbody tr").count() == 3 and "mínimo 4" in page.inner_text("#clMiss"), page.inner_text("#clMiss"))
    page.click("#clImpF"); page.wait_for_selector(".tbtvs"); [c.check() for c in page.locator(".tbtvs input").all()]; page.click("#tbElOk"); page.wait_for_timeout(500); H = [i.input_value() for i in page.locator(".tbted thead input").all()]; F = [[i.input_value() for i in r.locator("input").all()] for r in page.locator(".tbted tbody tr").all()]
    ok(tag + " importar: una columna por verbo y una fila por persona", sorted(H[1:]) == ["estar", "ser", "tener"] and [r[0] for r in F] == ["yo", "tú", "él", "nosotros"] and F[0][1 + H[1:].index("ser")] == "soy", (H, F)); ok(tag + " lista para jugar: 12 casillas", "12" in page.inner_text("#clMiss"), page.inner_text("#clMiss"))
    x = page.evaluate(MEDIDAS, ".tbted"); ok(tag + " editor: medidas y contraste", x == [], x[:6]); ok(tag + " editor: la página no se sale de la pantalla", page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")); page.screenshot(path=f"/tmp/t45b2_{tag}_editor.png")
    page.fill("#clEdT", "Tres verbos"); ie = H.index("estar"); page.locator(".tbted tbody tr").nth(0).locator("td").nth(ie - 1).locator("[data-tdd]").click(); page.wait_for_timeout(1000); sets = db(page)["teachers"][u]["sets"]; sid = next(k for k, v in sets.items() if v.get("tipo") == "tabla"); ok(tag + " se guarda, con una casilla ya puesta", sets[sid]["n"] == 11 and any(z.get("d") for z in db(page)["teachers"][u]["setx"][sid]["filas"][0]["c"]), sets[sid])
    # jugar: arrastrar, tocar, fallar y acabar
    page.click("#clPlay"); page.wait_for_selector(".tbt-g"); page.wait_for_timeout(400); K = {c[0]: c for c in page.evaluate(CAS)}; ok(tag + " jugar: 11 casillas, 11 tarjetas y «estoy» puesto", len(K) == 11 and page.locator(".tbt-p [data-f]").count() == 11 and page.inner_text(".tbt-d") == "estoy", (len(K), page.locator(".tbt-d").count())); col = {v: H.index(v) - 1 for v in ("ser", "estar", "tener")}; cel = lambda r, v: page.locator(f"[data-k='c{r}.{col[v]}']")
    arrastra(page, tarj(page, "soy"), cel(0, "ser")); ok(tag + " arrastrar bien: verde y fija", "ok" in cel(0, "ser").get_attribute("class") and "soy" in cel(0, "ser").inner_text(), cel(0, "ser").get_attribute("class"))
    tarj(page, "eres").click(); page.wait_for_timeout(100); cel(1, "tener").click(); page.wait_for_timeout(200); ok(tag + " tocar y tocar, mal: se queda en rojo", "bad" in cel(1, "tener").get_attribute("class")); cel(1, "tener").locator("[data-f]").click(); page.wait_for_timeout(100); cel(1, "ser").click(); page.wait_for_timeout(200); ok(tag + " se corrige tocándola y poniéndola bien", "ok" in cel(1, "ser").get_attribute("class") and "bad" not in cel(1, "tener").get_attribute("class")); ok(tag + " cuenta aciertos y fallos", "2/11" in page.inner_text("#clpCnt") and "✘ 1" in page.inner_text("#clpCnt"), page.inner_text("#clpCnt"))
    x = page.evaluate(MEDIDAS, ".tbt"); ok(tag + " tablero: medidas y contraste", x == [], x[:6]); cabe = page.evaluate("()=>{const w=document.querySelector('.tbt-w');return [w.scrollWidth<=w.clientWidth+1,w.scrollHeight<=w.clientHeight+1]}"); ok(tag + " la tabla cabe entera", cabe == [True, True], cabe); page.screenshot(path=f"/tmp/t45b2_{tag}_jugar.png")
    SOL = {"ser": ["soy", "eres", "es", "somos"], "estar": ["estoy", "estás", "está", "estamos"], "tener": ["tengo", "tienes", "tiene", "tenemos"]}
    for v, L in SOL.items():
        for r, w in enumerate(L):
            if tarj(page, w).count(): tarj(page, w).click(); cel(r, v).click(); page.wait_for_timeout(60)
    page.wait_for_selector("#clpOver:not([hidden]) .clfin", timeout=5000); fx = page.inner_text(".clfin"); ok(tag + " final: 11/11, un fallo y cuál", "11/11" in fx and re.search(r"tú · tener → tienes", fx), fx[:200]); page.click("#clfX"); page.wait_for_timeout(400)
    # escribir: primera letra al 2.º fallo, respuesta al 3.º, tilde avisada
    page.select_option("[data-opts=modo]", "escribe"); page.wait_for_timeout(900); ok(tag + " escribir: sale «Las tildes cuentan»", page.locator("[data-opt=tildes]").count() == 1); page.click("#clPlay"); page.wait_for_selector(".tbt-c input"); page.wait_for_timeout(300); ok(tag + " escribir: sin tarjetas ni 🔀", page.locator(".tbt-p").count() == 0 and not page.locator("#clpMix").is_visible()); I = lambda r, v: page.locator(f"[data-in='c{r}.{col[v]}']")
    I(0, "ser").click(); page.keyboard.type("yo soy"); page.keyboard.press("Enter"); page.wait_for_timeout(100); ok(tag + " «yo soy» vale e Intro baja a la siguiente", "ok" in cel(0, "ser").get_attribute("class") and page.evaluate("document.activeElement.dataset.in") == f"c1.{col['ser']}", page.evaluate("document.activeElement.dataset.in"))
    I(1, "estar").click(); page.keyboard.type("estas"); page.keyboard.press("Enter"); page.wait_for_timeout(150); ok(tag + " «estas»: vale y avisa de la tilde, con la forma bien escrita", "ok" in cel(1, "estar").get_attribute("class") and "estás" in cel(1, "estar").inner_text() and "⚠" in cel(1, "estar").inner_text(), cel(1, "estar").inner_text())
    I(2, "tener").click()
    for k, w in enumerate(("tenes", "teno", "tine")):
        page.keyboard.press("Control+A"); page.keyboard.type(w); page.keyboard.press("Enter"); page.wait_for_timeout(200)
        if k == 1: ok(tag + " al 2.º fallo, la primera letra", I(2, "tener").get_attribute("placeholder") == "t…", I(2, "tener").get_attribute("placeholder"))
    ok(tag + " al 3.º, la respuesta (y no cuenta como acierto)", "vis" in cel(2, "tener").get_attribute("class") and "bad" not in cel(2, "tener").get_attribute("class") and "tiene" in cel(2, "tener").inner_text() and "2/11" in page.inner_text("#clpCnt") and "✘ 3" in page.inner_text("#clpCnt"), page.inner_text("#clpCnt")); x = page.evaluate(MEDIDAS, ".tbt"); ok(tag + " escribir: medidas y contraste", x == [], x[:6]); page.screenshot(path=f"/tmp/t45b2_{tag}_escribir.png")
    for v, L in SOL.items():
        for r, w in enumerate(L):
            if I(r, v).count(): I(r, v).fill(w); I(r, v).press("Enter"); page.wait_for_timeout(50)
    page.wait_for_selector("#clpOver:not([hidden]) .clfin", timeout=5000); ok(tag + " escribir: acaba con 10 de 11", "10/11" in page.inner_text(".clfin"), page.inner_text(".clfin")[:80]); page.click("#clfX"); page.wait_for_timeout(300)
    # corrección al final
    page.select_option("[data-opts=corr]", "final"); page.wait_for_timeout(900); page.click("#clPlay"); page.wait_for_selector(".tbt-c input"); page.wait_for_timeout(200); I(0, "ser").fill("soy"); I(1, "ser").fill("es"); page.click("#clpCheck"); page.wait_for_timeout(200); ok(tag + " ✔ al final: marca lo escrito y deja seguir", "ok" in cel(0, "ser").get_attribute("class") and "bad" in cel(1, "ser").get_attribute("class") and "1/11" in page.inner_text("#clpCnt"), page.inner_text("#clpCnt")); page.click("#clpX"); page.wait_for_timeout(300)
    # deshacer lo de la casilla puesta, pegar de Excel, quitar columna
    page.locator(".tbted [data-te='z.0.0']").evaluate("(i)=>{const d=new DataTransfer();d.setData('text','a\\tb\\nc\\td');i.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}"); page.wait_for_timeout(300); ok(tag + " pegar de Excel desde una casilla", [page.locator(f"[data-te='z.{r}.{c}']").input_value() for r in (0, 1) for c in (0, 1)] == ["a", "b", "c", "d"]); page.click("[data-tcd='0']"); page.wait_for_timeout(200); page.locator("#mbox .btn.bad, #mbox .btn.acc").last.click(); page.wait_for_timeout(400); ok(tag + " quitar una columna pregunta y la quita", page.locator(".tbted thead [data-tcd]").count() == 2)
    page.evaluate("()=>{CL._ST.ed.x=TABLERO.norm('tabla',{cols:['ser','estar'],filas:[{t:'yo',c:[{t:'soy'},{t:'estoy'}]},{t:'tú',c:[{t:'eres'},{t:'estás'}]}],modo:'arrastra'});CL._ST.ed.dirty=true;}"); page.locator("#clEdT").fill("Dos verbos"); page.wait_for_timeout(1100)
    # 👤 en un móvil, sin cuenta: no escribe nada
    code = page.evaluate(f"(async()=>await CL.indPublish('{sid}'))()"); al = newpage(ctx, tag + "al"); al.set_viewport_size({"width": 390, "height": 780}); al.add_init_script("sessionStorage.clear()"); al.goto(URL.split("index.html")[0] + "?fc=" + str(code)); al.wait_for_selector("#clIndStart", timeout=9000); a0 = json.dumps(db(page)["teachers"][u], sort_keys=True); al.click("#clIndStart"); al.wait_for_selector(".tbt-g", timeout=9000); al.wait_for_timeout(300)
    for r, c, w in ((0, 0, "soy"), (0, 1, "estoy"), (1, 0, "eres"), (1, 1, "estás")): tarj(al, w).click(); al.locator(f"[data-k='c{r}.{c}']").click(); al.wait_for_timeout(80)
    al.wait_for_selector("#clpOver:not([hidden]) .clfin", timeout=5000); ok(tag + " 👤 el alumno la acaba en el móvil y no se escribe nada", "4/4" in al.inner_text(".clfin") and json.dumps(db(page)["teachers"][u], sort_keys=True) == a0); al.close()
    # a un set, y jugar desde Flashcards
    n0 = len(db(page)["teachers"][u]["sets"]); page.evaluate(f"()=>{{CL.toSet('{sid}')}}"); page.wait_for_timeout(900); d = db(page)["teachers"][u]; nu = [k for k, v in d["sets"].items() if v.get("motor") == "q" and v.get("titulo") == "Dos verbos"]; ok(tag + " 🎮 Crear set: una pregunta por casilla", len(nu) == 1 and len(d["setq"][nu[0]]) == 4 and any(q["texto"] == "yo ___ (ser)" and q["correcta"] == ["soy"] for q in d["setq"][nu[0]].values()), (n0, nu)); page.keyboard.press("Escape"); page.wait_for_timeout(300)
    ids = [k for k, v in d["vlib"]["s"].items() if v.get("vb")]; page.evaluate("(ids)=>{PLTS.openFlash(ids)}", ids); page.wait_for_selector("#clFcBox [data-clk]"); ok(tag + " ▶ en Flashcards: la Tabla se juega directamente con las listas de verbos", page.locator("#clFcBox [data-clk=tabla]").count() == 1 and "12" in page.inner_text("#clFcBox [data-clk=tabla]")); page.click("#clFcBox [data-clk=tabla]"); page.wait_for_selector(".tbt-g"); ok(tag + " ▶ y sale entera", page.locator(".tbt-c").count() == 12); page.click("#clpX"); page.wait_for_timeout(300)
    # ⧉ Copiar como… Relaciona
    page.evaluate(f"()=>{{CL.copyAs('{sid}')}}"); page.wait_for_selector("[data-cla=relaciona]"); ok(tag + " ⧉ Copiar como…: a Relaciona se puede", page.locator("[data-cla=relaciona]").is_enabled()); page.keyboard.press("Escape"); page.wait_for_timeout(300)
    # estonio e inglés: ninguna clave suelta
    for l in ("et", "en"): page.evaluate("(l)=>{const s=document.getElementById('lang');s.value=l;s.onchange({target:s})}", l); page.evaluate(f"()=>{{CL.edit('{sid}')}}"); page.wait_for_selector(".tbted"); page.wait_for_timeout(200); tx = page.inner_text("#pCl"); ok(f"{tag} textos en {l}, sin claves sueltas", not re.findall(r"\b(?:tb|cl)[A-Z]\w+", tx), re.findall(r"\b(?:tb|cl)[A-Z]\w+", tx))
    page.evaluate("()=>{const s=document.getElementById('lang');s.value='es';s.onchange({target:s})}")
    # fallo 55: tocar una imagen la amplía
    r = page.evaluate("""async()=>{const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:99999;background:#fff';document.body.append(d);const P='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',a=TABLERO.montar(d,{tipo:'relaciona',x:{pares:[1,2,3].map(i=>({a:{t:'a'+i},b:{m:'img',img:'i'+i,t:'x'+i}}))}},{img:async()=>P,semilla:5,sonido:false});await new Promise(r=>setTimeout(r,300));
      const c=d.querySelector('.tb-c.m-img'),q=c.getBoundingClientRect(),e=k=>c.dispatchEvent(new PointerEvent(k,{pointerId:1,bubbles:true,clientX:q.left+9,clientY:q.top+9}));e('pointerdown');e('pointerup');const z=d.querySelector('.tb-zoom'),v=[!z.hidden,!!z.querySelector('img'),z.innerText.trim()];z.click();v.push(z.hidden);a.destruir();d.remove();return v}"""); ok(tag + " 55 · tocar una imagen la amplía, sin decir la palabra, y se cierra", r == [True, True, "", True], r); b.close()

# ------------------------------------------------------------------ ▶ Solo
SOLOS = ["classic", "ruleta", "gol", "basket", "futbol", "tenis", "atletismo", "flota", "invasion", "zombies", "mercado"]
def solo_abre(page, i=0):
    page.locator("[data-nav=banks]:visible").first.click(); page.wait_for_timeout(400); page.locator("[data-smore]:visible").nth(i).click(); page.wait_for_timeout(300)
def flota(pg):
    """colocar los barcos y disparar"""
    try:
        for x in ("#flRnd", "[data-flrnd]"):
            if pg.locator("#hwFlPl " + x + ":visible").count(): pg.locator("#hwFlPl " + x).first.click(timeout=800); pg.wait_for_timeout(150)
        L = pg.locator("#hwFlPl .btn.acc:visible:not([disabled])")
        if L.count(): L.first.click(timeout=800); return True
        if pg.locator("[data-flp]:visible").count(): pg.locator("[data-flp]").first.click(timeout=800); return True
        if pg.locator("#hwFlFire:visible").count():
            if not pg.locator("#hwFlFire").is_enabled(): pg.locator("#hwFlRiv button[data-flc]:visible, #hwFlRiv [data-flc]:not(.hit):not(.water)").first.click(timeout=800)
            pg.locator("#hwFlFire").click(timeout=800); return True
    except Exception: pass
    return False
def e_solo(p, mob, tag):
    b, ctx = newctx(p, mob); comoweb(ctx); page = newpage(ctx, tag); login(page); solo_abre(page); me = page.inner_text("#menu")
    ok(tag + " ⋯ del set: «▶ Solo» en el sitio de «👤 Individual»", "Solo" in me and "Individual" not in me, me); page.locator("#menu button", has_text="Solo").first.click(); page.wait_for_selector("[data-soj]", timeout=15000); page.wait_for_timeout(500)
    ok(tag + " 59 · como en la web publicada, sin window.VDM", page.evaluate("typeof window.VDM") == "undefined"); ok(tag + " los once juegos con máquina, sin Pick a Box", page.eval_on_selector_all("[data-soj]", "e=>e.map(x=>x.dataset.soj)") == SOLOS); malas = []
    antes = json.dumps(db(page), sort_keys=True)
    for g in SOLOS:
        page.click(f"[data-soj={g}]"); page.wait_for_timeout(250); tx = page.inner_text("#soFicha"); malas += re.findall(r"\b(?:so[A-Z]\w*|ar[A-Z]\w+|gm_\w+)", tx)
        if page.locator(f"[data-soj={g}]").get_attribute("aria-pressed") != "true" or not page.locator("#soGo").count(): malas.append(g)
    ok(tag + " la ficha de cada juego, sin claves sueltas", not malas, malas); d = page.evaluate(MEDIDAS, ".solo"); ok(tag + " parrilla: tamaños, letra y contraste", not d, d[:6]); ok(tag + " sin barra horizontal", page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    page.screenshot(path=f"/tmp/solo-{tag[0]}-parrilla.png"); finales = []
    for g, largo in (("classic", 10), ("futbol", 3), ("basket", 2), ("gol", 2), ("atletismo", 0), ("invasion", 0), ("mercado", 0), ("tenis", "g1"), ("flota", 6)) if not mob else (("ruleta", 10), ("futbol", 3), ("zombies", 0)):
        page.click(f"[data-soj={g}]"); page.wait_for_timeout(150)
        if largo: page.click(f"[data-sol='{largo}']"); page.wait_for_timeout(100)
        if page.locator("[data-solv=easy]").count(): page.click("[data-solv=easy]")
        page.click("#soGo"); page.wait_for_selector("#hwBody #hwQ", timeout=15000); t0 = time.time(); x = 0; viejo = None; desde = t0
        while time.time() - t0 < (75 if g in ("tenis", "flota") else 200) and not page.locator("#soOtra").count():
            q = page.evaluate("(()=>{const h=HW._test.play();return h&&h.q&&!h.busy&&h.k!=null?[h.k,h.q.ik||h.q.ck||'#'+h.k]:null})()")
            if page.locator("#gSpin:visible").count():
                try: page.click("#gSpin", timeout=800)
                except Exception: pass
                page.wait_for_timeout(300); continue
            if page.locator("#gChest.on button:visible").count():                 # ⚡ energía a tope: un potenciador
                try: page.locator("#gChest.on button:visible").first.click(timeout=800)
                except Exception: pass
                page.wait_for_timeout(150); continue
            if elige(page, x): x += 1; continue
            if g == "flota" and flota(page): page.wait_for_timeout(120); continue
            if sigue(page): continue
            if q:                                                              # un tipo que esta prueba no sabe contestar (huecos, tilde…): a los 2,5 s se da por fallado
                if q != viejo: viejo, desde = q, time.time()
                elif time.time() - desde > 2.5: page.evaluate("HW._test.pon(null)"); page.wait_for_timeout(150); continue
                if contesta(page, page.evaluate("HW._test.play().r.n") % 5 != 3, "#hwBox"): page.wait_for_timeout(60); continue
            page.wait_for_timeout(120)
        if not page.locator("#soOtra").count(): page.evaluate("document.getElementById('soFin').click()"); page.wait_for_selector("#soOtra, #sqGo", timeout=4000, state="attached")
        aciertos(page); page.wait_for_selector("#soOtra:visible", timeout=8000)      # v0.46-b3: primero el resultado y luego el %
        S_ = page.evaluate("(()=>{const p=SOLO._s(),q=p.con[p.k]||[];return new Set(q.map((x,i)=>x.ik||x.ck||'#'+i)).size})()"); W = page.evaluate("(()=>{const h=SOLO._s().hp;return h.rq.map(k=>h.hw.qs[k].ik||h.hw.qs[k].ck||'#'+k)})()"); bien = page.evaluate("SOLO._s().hp.log.map(x=>!!x.ok)"); n = len(W); dist = min([j - i for i in range(len(W)) for j in range(i + 1, len(W)) if W[i] == W[j] and (g not in ('classic', 'ruleta', 'basket', 'gol') or bien[i])] or [99]); tx = page.locator(".solfin:visible").inner_text(); finales.append((g, n, dist, S_))
        ok(f"{tag} {g}: se juega y acaba con el % y el repaso ({n} preguntas)", n >= 3 and "%" in tx and re.search(r"\d+ de \d+ aciertos", tx) and page.locator(".solrep .arow").count() == n and not re.findall(r"\bso[A-Z]\w*|\bar[A-Z]\w+", tx), (n, tx[:200]))
        ok(f"{tag} {g}: ninguna palabra vuelve hasta que han salido casi todas (fallo 56)", dist >= min(S_, 13) - 2, (dist, S_, W[:20]))
        if g == "flota": f = page.evaluate("(()=>{const h=SOLO._s().hp;return [h.fl.fr.filter(e=>e.by===0&&e.ok).length,h.r.cor]})()"); ok(tag + " 58 · 🚢 un acierto, un solo disparo, aunque se toque el tablero mientras vuela", f[0] <= f[1], f)
        if g in ("classic", "ruleta"):
            f = page.locator(".solrep .arow").first; ok(tag + " el repaso empieza por las falladas, con la correcta", not page.locator(".solrep .arow.n").count() or f.get_attribute("class").split()[-1] == "n" and "Correcto:" in f.inner_text(), f.inner_text()); page.screenshot(path=f"/tmp/solo-{tag[0]}-final.png")
            page.click("#soOtra"); page.wait_for_function("(()=>{const h=HW._test.play();return h&&h.q&&!h.busy})()", timeout=8000); ok(tag + " «Otra vez»: empieza otra partida igual, de cero", "0/10" in page.inner_text("#hwTop") and page.evaluate("HW._test.play().r.n") == 0); page.click("#hwExit"); page.wait_for_selector("[data-soj]")
        else: page.click("#soCambia"); page.wait_for_selector("[data-soj]")
    ok(tag + " no ha escrito nada en la base", json.dumps(db(page), sort_keys=True) == antes)
    # «Atrás» del navegador: de la partida a los juegos y de los juegos al panel
    page.click("[data-soj=classic]"); page.click("#soGo"); page.wait_for_selector("#hwQ"); page.wait_for_timeout(400); page.go_back(); page.wait_for_timeout(500); a = page.locator("[data-soj]").count(); page.go_back(); page.wait_for_timeout(600); ok(tag + " «Atrás»: partida → juegos → panel", a == 11 and page.locator("#sDash.on").count() == 1 and not page.evaluate("SOLO.on()"), a)
    # el enlace para los alumnos está dentro; estonio e inglés sin claves sueltas
    solo_abre(page); page.locator("#menu button", has_text="Solo").first.click(); page.wait_for_selector("#soLink"); page.click("#soLink"); page.wait_for_selector("#indBox"); ok(tag + " 🔗 el enlace de práctica, dentro de Solo", "enlace" in page.inner_text("#modal.on").lower()); page.keyboard.press("Escape"); page.wait_for_timeout(300)
    for l in ("et", "en"): page.evaluate("(l)=>{const s=document.getElementById('lang');s.value=l;s.onchange({target:s})}", l); page.wait_for_timeout(300); tx = page.inner_text(".solo"); ok(f"{tag} en {l}, sin claves sueltas ni español", not re.findall(r"\bso[A-Z]\w*", tx) and "Elige" not in tx and "No se guarda" not in tx, tx[:300])
    print("   ", finales); b.close()

if __name__ == "__main__":
    q = sys.argv[1] if len(sys.argv) > 1 else "all"; cual = sys.argv[2] if len(sys.argv) > 2 else "all"
    for mob in ([False, True] if q == "all" else [q == "m"]):
        with sync_playwright() as p:
            for k, f in {"robos": e_robos, "tabla": e_tabla, "solo": e_solo}.items():
                if cual in ("all", k):
                    t0 = time.time()
                    try: f(p, mob, ("M " if mob else "D ") + k)
                    except Exception as e: ok(("M " if mob else "D ") + k + " sin excepciones", False, str(e)[:900])
                    print(f"   {k}: {time.time() - t0:.0f} s")
    malos = [x for x in errs if "favicon" not in str(x)] if "errs" in globals() else []; ok("sin errores de JavaScript", not malos, malos[:4]); n = sum(1 for r in res if r[1]); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
