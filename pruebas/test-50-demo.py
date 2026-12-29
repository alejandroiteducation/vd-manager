"""Pruebas de la v0.46-b5.1 (Alejandro, 29/12/2026): una palabra bien escrita con pista sale en amarillo oscuro, ni verde ni roja («que salga en amarilla»), y los fallos 92 a 95 de la prueba real de la b5.
clase: franja, reparto en la pizarra, final del alumno, resumen, «Respuestas», panel, ventana del alumno, Excel, comentario e informe · recarga a media pregunta · 92: la ventana del comentario se cierra sola al empezar otra partida
partido: Classic, tanda y 🎾 · jugadas: ⚽ y 🏀, también durante la jugada · cero: 94, si nadie suma puntos no gana nadie, y 95, los singulares · deberes: con cuenta, informe del profesor y 👤 Individual · textos: 93, sin guiones bajos
Uso: python3 test-50-demo.py [clase|partido|jugadas|cero|deberes|textos|all]
Necesita las otras pruebas en la misma carpeta y la copia DEMO en http://localhost:8765/ (ci.sh la prepara)."""
import sys, os, json, time, re
_d = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _d)
exec(compile(open(os.path.join(_d, "test-49-demo.py"), encoding="utf8").read().split('\nif __name__ == "__main__":')[0], os.path.join(_d, "test-49-demo.py"), "exec"))
AMA = "rgb(212, 160, 23)"
def fondo(pg, s): return pg.evaluate("(s)=>{const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent);return e?getComputedStyle(e).backgroundColor:null}", s)
def con_pista(pg, box="#qBox"):
    """si toca dictado: pide una pista y escribe la palabra entera, bien"""
    q = cur(pg)
    if not q or q["t"] != "dict" or not pg.locator(box + " #gHint:visible").count(): return False
    pg.click(box + " #gHint"); pg.wait_for_timeout(200); pg.fill(box + " #gIn", str(q["a"])); pg.press(box + " #gIn", "Enter"); return True

def e_clase(p, tag, w=1366):
    global TYPES
    T0 = TYPES; TYPES = ["dict"]
    try:
        b, page, pin, S = abre(p, True, tag, "classic", "ffa", 3, 0, ("[data-rit=dir]", ("#suN", "6"))); page.set_viewport_size({"width": w, "height": 768}); A, B_, C = S; page.click("#hStart"); page.wait_for_selector("#dBtns button:visible", timeout=15000); fr = []; di = []; nD = 0; t0 = time.time(); rec = None; sug = 0
        while time.time() - t0 < 150:
            g = room_game(page, pin)
            if g["st"] == "end": break
            if g["st"] != "play" or not g.get("cur") or g["cur"]["st"] != "open": page.wait_for_timeout(200); continue
            k = g["cur"]["k"]
            try: A.wait_for_function(f"(()=>{{const x=GM._ps();return x&&x.k==={k}&&x.q&&!x.busy}})()", timeout=9000)
            except Exception: print("   no sale la pregunta", k, A.evaluate("(()=>{const x=GM._ps();return x&&[x.k,!!x.q,x.busy]})()")); break
            dic = cur(A)["t"] == "dict"
            if dic:
                nD += 1; con_pista(A)
                if nD == 2:      # recarga después de contestar: la pista sigue contando como tal
                    A.wait_for_timeout(400); A.reload(); A.wait_for_timeout(1200)
                    if ver(A, "#jBack"): A.click("#jBack")
                    elif A.locator("button:visible", has_text="Volver a mi partida").count(): A.locator("button:visible", has_text="Volver a mi partida").first.click()
                    A.wait_for_timeout(1500); rec = k
                contesta(B_, True, "#qBox"); contesta(C, False, "#qBox")
            else:
                for x in S: contesta(x, True, "#qBox")
            page.wait_for_timeout(700)
            if page.locator("#dBtns button", has_text="Cerrar pregunta").count(): page.locator("#dBtns button", has_text="Cerrar pregunta").first.click()
            page.wait_for_timeout(700)
            if dic:
                f = A.locator(".sqfr.pis"); fr.append((k, f.count(), f.first.inner_text() if f.count() else A.inner_text("#sPlay")[:120], fondo(A, ".sqfr"), B_.locator(".sqfr.ok").count(), C.locator(".sqfr.mal").count())); di.append((page.locator(".dist.pis").count(), fondo(page, ".dist.pis .fillb"))); sug += A.locator("[data-sug]:visible").count(); foto(A, f"{tag}A{nD}"); foto(page, f"{tag}P{nD}")
            bt = page.locator("#dBtns .btn.acc").first; fin_ = "ver resultados" in page.locator("#dBtns").inner_text(); bt.click(); page.wait_for_timeout(500)
            if fin_: break
        ok(f"{tag} han salido al menos dos dictados", nD >= 2, nD); ok(f"{tag} con pista y bien escrita: franja amarilla oscura, con 💡 y «Lo has escrito bien», también tras recargar", nD and all(x[1] == 1 and "💡" in x[2] and "Lo has escrito bien" in x[2] and x[3] == AMA for x in fr), (fr, rec))
        ok(f"{tag} sin pista, verde, y mal escrita, roja", all(x[4] == 1 and x[5] == 1 for x in fr), fr); ok(f"{tag} en la pizarra, el reparto también la enseña en amarillo", all(x == (1, AMA) for x in di), di); ok(f"{tag} a quien la ha escrito bien no se le ofrece «Mi respuesta también vale»", sug == 0, sug)
        # el alumno, al acabar
        A.wait_for_selector("#sqGo:visible", timeout=8000); A.wait_for_timeout(900); A.click("#sqGo"); A.wait_for_selector("#pEnd .sqani"); A.wait_for_timeout(300); foto(A, tag + "Afin"); t1 = A.inner_text("#pEnd .sqdat").replace("\n", " ")
        ok(f"{tag} final del alumno: «con pista», aparte de los fallos", A.locator("#pEnd .sqdat .p").count() == 1 and f"{nD} con pista" in t1 and "0 fallos" in t1, t1); ok(f"{tag} y sus respuestas, con borde amarillo y 💡", A.locator("#pEnd .arow.p").count() == nD and A.locator("#pEnd .arow.n").count() == 0 and "Repasa las que has hecho con pista" in A.inner_text("#prBtn"), A.inner_text("#pEnd")[:300]); ok(f"{tag} final del alumno: medidas y contraste", A.evaluate(MEDIDAS, "#pEnd .sqpct") == [], A.evaluate(MEDIDAS, "#pEnd .sqpct"))
        ok(f"{tag} no cuenta como acierto en el %", A.inner_text("#pEnd .sqani").replace(" ", "").strip() == f"{round(100 * (6 - nD) / 6)}%", A.inner_text("#pEnd .sqani"))
        # el profesor
        final2(page); U = uids(page, pin); foto(page, tag + "R1"); r1 = page.inner_text("#rv_res .sqdat").replace("\n", " "); ok(f"{tag} resumen de la clase: aciertos, con pista y fallos, y suman", f"{nD} con pista" in r1 and f"{nD} fallos" in r1 and "18 respuestas" in r1, r1); ok(f"{tag} la barra de Ana lleva su trozo amarillo", page.locator("#rv_res .sqb .pis").count() == 1 and fondo(page, "#rv_res .sqb .pis") == AMA and page.locator("#rv_res .sqb .ko").count() == 1); ok(f"{tag} «Preguntas más difíciles» la marca aparte de las equivocadas", page.locator("#rt_hard .pisT").count() == nD, page.locator("#rt_hard .pisT").count())
        page.click("[data-rv=rsp]"); page.wait_for_timeout(300); foto(page, tag + "R2"); Z = [page.locator(f"#rv_rsp [data-rz^='{U[n]}|'].{c}").count() for n, c in (("Ana", "p"), ("Berta", "v"), ("Carl", "r"))]; ok(f"{tag} «Respuestas»: Ana amarillo, Berta verde, Carl rojo", Z == [nD, 6, nD] and fondo(page, "#rv_rsp .rsz.p") == AMA, Z); md = [x for x in page.evaluate(MEDIDAS, "#rv_rsp") if "infMf" not in x]; ok(f"{tag} «Respuestas»: medidas y contraste", not md, md[:5])
        page.locator(f"#rv_rsp [data-rz^='{U['Ana']}|'].p").first.click(); page.wait_for_selector("#rsPan .rsr.p"); page.wait_for_timeout(200); foto(page, tag + "R3"); tx = page.inner_text("#rsPan"); ok(f"{tag} panel: «Bien escrita, pero con pista», en amarillo", "Bien escrita, pero con pista" in tx and "💡" in tx and page.evaluate(MEDIDAS, "#rsPan") == [], (tx[:200], page.evaluate(MEDIDAS, "#rsPan")[:4]))
        page.fill("#rsTx", "La próxima, sin pista."); page.click("#rsEn"); A.wait_for_selector("#cmBot", timeout=6000); A.click("#cmBot"); A.wait_for_selector("#mbox .rscv.p"); ok(f"{tag} el comentario le llega con su respuesta en amarillo", fondo(A, "#mbox .rsch.p") == AMA); foto(A, tag + "Acom")
        page.click("#rsPanX"); page.locator(f"#rv_rsp [data-infu='{U['Ana']}']").click(); page.wait_for_selector("#rsAl .inftile.p"); page.wait_for_timeout(300); foto(page, tag + "R4"); ok(f"{tag} ventana del alumno: su casilla «con pista», y el total cuadra", f"💡 {nD}" in page.inner_text("#rsAl .inftile.p") and "📝 6" in page.inner_text("#rsAl .inftiles") and page.evaluate(MEDIDAS, "#rsAl") == [], page.evaluate(MEDIDAS, "#rsAl")[:4])
        if XL:
            page.route("**/npm/xlsx@*/**", lambda r: r.fulfill(path=XL[0], content_type="application/javascript"))
            with page.expect_download(timeout=20000) as d: page.click("#rsBaja")
            f = f"/tmp/t50-{d.value.suggested_filename}"; d.value.save_as(f); import openpyxl; wb = openpyxl.load_workbook(f); R1 = [[c.value for c in r] for r in wb.worksheets[0].iter_rows()]; R2 = [[c.value for c in r] for r in wb["Respuestas"].iter_rows()]; ok(f"{tag} Excel: 💡 en sus respuestas y en el resumen", sum(1 for r in R2 if r[3] == "💡") == nD and any(r[0] == "💡 con pista" and r[1] == nD for r in R1), (R1, R2[:3]))
        page.keyboard.press("Escape"); page.wait_for_timeout(300); T = db(page)["teachers"][page.evaluate("VDM.user.uid")]; rec_ = list(T["games"].values())[0]["sum"]; ok(f"{tag} lo guardado cuadra", rec_["h"] == nD and rec_["w"] == nD and rec_["c"] == 18 - 2 * nD and rec_["na"] == 18, rec_)
        page.click("#rInf"); page.wait_for_selector("#infBox .inftile.p"); foto(page, tag + "R5"); ok(f"{tag} informe: también", page.locator("#infBox .infbar .pis").count() == 1); page.locator("#infBox [data-inft=rsp]").click(); page.wait_for_timeout(200); page.locator("#infBox [data-infq]").nth(0).click(); page.wait_for_timeout(200); page.keyboard.press("Escape"); page.wait_for_timeout(200); page.click("#infX")
        # fallo 92
        ab = ver(A, "#modal.on .rscv"); page.click("#rLobby"); page.wait_for_timeout(1200); ok(f"{tag} 92: la ventana del comentario, abierta, se cierra sola al salir de la partida", ab == 1 and ver(A, "#modal.on") == 0, (ab, ver(A, "#modal.on"))); b.close()
    finally: TYPES = T0

def e_partido50(p, tag):
    global TYPES
    T0 = TYPES; TYPES = ["dict"]
    try:
        for g in ("classic", "futbol", "tenis"):
            b, page, pin, S = abre(p, True, tag, g, "duel", 2, 0); page.set_viewport_size({"width": 1366, "height": 768}); A, B_ = S; page.click("#hStart"); n = 0; fr = set(); t0 = time.time()
            while time.time() - t0 < 100 and room_game(page, pin)["st"] != "end":
                for i, pg in enumerate(S):
                    if elige(pg, 1): continue
                    if sigue(pg): continue
                    if i == 0 and con_pista(pg):
                        n += 1; pg.wait_for_timeout(350); s = ".jqf.pis" if g == "futbol" else ".sqfr.pis"; fr.add((pg.locator(s).count(), fondo(pg, s)))
                        if n == 1: foto(pg, f"{tag}{g}A")
                    else: contesta(pg, True, "#qBox")
                page.wait_for_timeout(100)
                if n >= 3 and g != "classic": break
            if room_game(page, pin)["st"] != "end":
                page.locator("#sHost button", has_text=re.compile("Terminar")).first.click(); page.wait_for_timeout(300)
                if ver(page, "#mOk"): page.click("#mOk")
            final2(page); U = uids(page, pin); ok(f"{tag} {g}: la franja, amarilla", n >= 1 and fr == {(1, AMA)}, (n, fr)); page.wait_for_timeout(400); foto(page, f"{tag}{g}1"); a = page.locator("#rv_res .sqb .pis, #rv_res .sqdat .p, #rv_res .jqcs .p").count(); page.click("[data-rv=rsp]"); page.wait_for_timeout(300); foto(page, f"{tag}{g}2")
            k = page.locator(f"#rv_rsp [data-rz^='{U['Ana']}|'].p").count(); ok(f"{tag} {g}: «con pista» en el resumen y en «Respuestas»", a >= 1 and n - 1 <= k <= n, (a, k, n))      # la última puede quedarse a medias al terminar a mano
            A.wait_for_timeout(500)
            if ver(A, "#sqGo"): A.click("#sqGo"); A.wait_for_timeout(500)
            x = A.locator("#sPlay .sqdat .p, #sPlay .jqcs .p, #sDuel .sqdat .p, #sDuel .jqcs .p, .sqdat .p, .jqcs .p"); ok(f"{tag} {g}: y en el final del alumno", x.count() >= 1, A.inner_text("body")[:300]); foto(A, f"{tag}{g}Af"); b.close()
    finally: TYPES = T0

def e_jugadas(p, tag):
    """⚽ y 🏀: mientras dura la jugada, el aviso de arriba tampoco dice «Has fallado»; y al alumno le cuadra el final"""
    global TYPES
    T0 = TYPES; TYPES = ["dict"]
    try:
        for g in ("basket", "gol"):
            b, page, pin, S = abre(p, True, tag, g, "ffa", 1, 0, (("#suMin", "2"),)); page.set_viewport_size({"width": 1366, "height": 768}); A = S[0]; page.click("#hStart"); n = 0; t0 = time.time(); av = []; fr = set(); A.wait_for_timeout(1500)
            A.evaluate("()=>{window.__J=[];new MutationObserver(()=>{const e=document.querySelector('.jgveo');if(e&&e.innerText&&__J[__J.length-1]!==e.className+'|'+e.innerText)__J.push(e.className+'|'+e.innerText)}).observe(document.body,{childList:true,subtree:true})}")
            while time.time() - t0 < 90 and n < 2:
                if A.locator(".jgal .jgesc button:not([aria-disabled=true]):visible").count():
                    try: A.locator(".jgal .jgesc button:not([aria-disabled=true]):visible").first.click(timeout=700, force=True)
                    except Exception: pass
                elif con_pista(A): n += 1; A.wait_for_timeout(300); fr.add(fondo(A, ".jqf.pis")); A.wait_for_timeout(4600); (n == 1 and foto(A, tag + g))
                elif cur(A): contesta(A, True, "#qBox")
                A.wait_for_timeout(120)
            A.wait_for_timeout(1500); av = A.evaluate("__J"); con = [x for x in av if "pis" in x]; ok(f"{tag} {g}: franja y aviso de la jugada, en amarillo y sin «Has fallado»", n == 2 and fr == {AMA} and len(con) >= 1 and all("Con pista no cuenta" in x for x in con) and not [x for x in av if "mal" in x], (n, fr, av)); page.locator("#sHost button", has_text=re.compile("Terminar")).first.click(); page.wait_for_timeout(300)
            if ver(page, "#mOk"): page.click("#mOk")
            A.wait_for_selector("[data-jq='2']:visible", timeout=30000); A.wait_for_timeout(600); A.locator("[data-jq='2']:visible").first.click(); A.wait_for_timeout(400); foto(A, tag + g + "F"); ok(f"{tag} {g}: en el final, {n} con pista y 0 incorrectas", A.locator(".jqcs .p").count() == 1 and f"💡 {n}" in A.inner_text(".jqcs") and "✘ 0" in A.inner_text(".jqcs"), A.inner_text(".jqcs")); b.close()
    finally: TYPES = T0

def e_cero(p, tag):
    b, page, pin, S = abre(p, True, tag, "classic", "ffa", 2, 0, ("[data-rit=dir]", ("#suN", "3"))); page.click("#hStart"); page.wait_for_timeout(1500)
    for i in range(3):
        page.locator("#dBtns button", has_text="Cerrar pregunta").first.click(); page.wait_for_timeout(700); page.locator("#dBtns .btn.acc").first.click(); page.wait_for_timeout(1500)
    page.wait_for_selector("#rsGo:visible"); foto(page, tag + "1"); t1 = page.inner_text("#rsPod"); S[0].wait_for_timeout(500); t2 = S[0].inner_text("#pEnd"); ok(f"{tag} 94: nadie ha sumado puntos: «¡Fin!», sin ganador ni medallas, en la pizarra y en el móvil", "¡Fin!" in t1 and "¡Gana" not in t1 and "🥇" not in t1 and "¡Fin!" in t2 and "🥇" not in t2, (t1, t2)); b.close()
    b, page, pin, S = abre(p, True, tag, "classic", "ffa", 1, 0, ("[data-rit=dir]", ("#suN", "3"))); page.click("#hStart"); juega(page, pin, S, [lambda k: k == 0], 60, lambda: "ver resultados" in page.locator("#dBtns").inner_text()); page.locator("#dBtns .btn.acc").first.click(); page.wait_for_selector("#rsGo:visible"); t0 = page.inner_text("#rsPod"); final2(page); t1 = page.inner_text("#rv_res .sqdat").replace("\n", " ")
    ok(f"{tag} con algún punto, sigue ganando quien va primero", "¡Gana Ana!" in t0, t0); ok(f"{tag} 95: «1 acierto», «2 fallos», «1 alumno»", re.search(r"\b1 acierto\b", t1) and "2 fallos" in t1 and re.search(r"\b1 alumno\b", t1) and "3 respuestas" in t1, t1); page.locator("[data-sqa]").first.click(); page.wait_for_selector("#rsAl .inftiles"); t2 = page.inner_text("#rsAl .inftiles").replace("\n", " "); ok(f"{tag} 95: en la ventana del alumno, «1 correcta»", re.search(r"\b1 correcta\b", t2) and "2 incorrectas" in t2, t2); b.close()
    b, page, pin, S = abre(p, False, tag, "basket", "ffa", 2, 0, (("#suMin", "2"),)); page.click("#hStart"); page.wait_for_timeout(2500); page.locator("#sHost button", has_text=re.compile("Terminar")).first.click(); page.wait_for_timeout(300)
    if ver(page, "#mOk"): page.click("#mOk")
    page.wait_for_selector("[data-jq='2']:visible", timeout=30000); page.wait_for_timeout(600); ok(f"{tag} 94: en 🏀 tampoco", "¡Gana" not in page.inner_text("#hBody"), page.inner_text("#hBody")[:200]); b.close()

def e_deberes50(p, tag):
    b, ctx = newctx(p, False); page = newpage(ctx, tag); login(page); al = newpage(ctx, tag + "A"); al.set_viewport_size({"width": 390, "height": 780}); login(al); alumno_demo(al)
    for g in ("classic", "tenis", "futbol"):
        page.evaluate("(g)=>HW.create({banks:['b1'], game:g, types:['dict']})", g); page.wait_for_selector("#hfGo"); page.wait_for_timeout(500)
        if not page.locator("#pHw .chip.on").count(): page.locator("#pHw .chip").first.click(); page.wait_for_timeout(100)
        page.fill("#hfGoal", "30"); page.fill("#hfTitle", "D50 " + g); page.click("#hfGo"); page.wait_for_timeout(1300); hid = [k for k, x in db(page)["hw"].items() if x["title"] == "D50 " + g][-1]
        al.evaluate("(id)=>{HW.openPlay(id)}", hid); al.wait_for_timeout(1200); n = 0; col = set(); t0 = time.time(); fin_ = {"classic": "#nada", "tenis": "#sqGo", "futbol": "[data-jq='2']"}[g]; s = ".jqf.pis" if g == "futbol" else ".sqfr.pis"
        while time.time() - t0 < 200 and not (g == "classic" and n >= 3):
            if al.locator("#tnGo:visible").count(): al.click("#tnGo")
            elif al.locator(fin_ + ":visible").count() and al.locator(".sqfin:visible, .jqpa:visible").count(): break
            elif elige(al, 1): pass
            elif al.locator("#hwNext:visible, #hdGo:visible, .sqfr #sqGo:visible").count():
                try: al.locator("#hwNext:visible, #hdGo:visible, .sqfr #sqGo:visible").first.click(timeout=800)
                except Exception: pass
            elif cur(al) and con_pista(al, "#hwBox"): n += 1; al.wait_for_timeout(300); col.add(fondo(al, s)); (n == 1 and foto(al, f"{tag}{g}"))
            elif cur(al): contesta(al, g == "classic", "#hwBox")      # en los partidos, mal: así acaban pronto
            al.wait_for_timeout(120)
        ok(f"{tag} {g}: la franja, amarilla", n >= 1 and col == {AMA}, (n, col))
        if g != "classic":
            al.wait_for_timeout(1000); al.locator(fin_ + ":visible").first.click(); al.wait_for_timeout(700); foto(al, f"{tag}{g}F"); x = al.locator(".sqdat .p, .jqcs .p"); ok(f"{tag} {g}: al acabar, «con pista» aparte de los fallos", x.count() == 1 and x.first.inner_text().replace("💡", "").split()[0] == str(n), (n, al.inner_text("#hwBox")[:200])); al.evaluate("HW.stopPlay()"); continue
        al.wait_for_timeout(500); page.evaluate("(id)=>HW.openDetail(id)", hid); page.wait_for_timeout(1500); r = page.locator("#pHw [data-hstu=s1]"); (r.count() and r.first.click()); page.wait_for_timeout(900)
        foto(page, tag + "P"); ok(f"{tag} el profesor ve esas respuestas en amarillo, no como fallos", page.locator("#mbox .arow.p").count() == n and page.locator("#mbox .arow.n").count() == 0, (r.count(), page.inner_text("#mbox")[:300] if ver(page, "#modal.on") else page.inner_html("#pHw")[-1500:])); page.keyboard.press("Escape"); page.wait_for_timeout(300)
    b.close()

def e_textos(p, tag):
    b, ctx = newctx(p, False); page = newpage(ctx, tag); login(page); r = page.evaluate("""()=>{const T={}; for(const l of ['es','et','en']) T[l]=['sqAcer','sqFall','infAlumnos','infRespuestas','infCorrectas','infIncorrectas','sqPis','sqRepPis','rsPista','hintCost','ssHwN'].filter(k=>!I18N[l][k]); return [T, I18N.es.ssHwN_1, I18N.en.hintCost, SEQ.barra(3,1,'',2), SEQ.anillo({ok:2,mal:1,pis:1,tit:'x'}), SEQ.anillo({ok:2,mal:2,tit:'x'})]}""")
    ok(f"{tag} los textos nuevos, en los tres idiomas", r[0] == {"es": [], "et": [], "en": []} and r[1] == "1 deber" and "count as right" in r[2], r[:3]); ok(f"{tag} barra: ✔ 3, 💡 2, ✘ 1, en ese orden", re.search(r"✔ 3.*💡 2.*✘ 1", r[3]) is not None, r[3]); ok(f"{tag} anillo: 50 % verde y 25 % amarillo; sin pistas, como siempre", "--p:50;--q:25" in r[4] and "--q" not in r[5] and "💡" not in r[5] and "sqPis" not in r[5] and "con pista" not in r[5], r[4:])
    b.close()

if __name__ == "__main__":
    cual = sys.argv[1] if len(sys.argv) > 1 else "all"
    with sync_playwright() as p:
        for k, f in {"clase": lambda: e_clase(p, "clase"), "partido": lambda: e_partido50(p, "partido"), "jugadas": lambda: e_jugadas(p, "jugadas"), "cero": lambda: e_cero(p, "cero"), "deberes": lambda: e_deberes50(p, "deberes"), "textos": lambda: e_textos(p, "textos")}.items():
            if cual in ("all", k):
                t0 = time.time()
                try: f()
                except Exception as e: ok(k + " sin excepciones", False, str(e)[:900])
                print(f"   {k}: {time.time() - t0:.0f} s", flush=True)
    malos = [x for x in errs if not re.search("favicon|lib xlsx", str(x))]; ok("sin errores de JavaScript", not malos, malos[:4]); n = sum(1 for r in res if r[1]); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
