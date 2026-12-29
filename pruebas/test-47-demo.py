"""Pruebas de la v0.46-b3: ⚽ Fútbol en clase (js/futbol.js), 🎾 con el golpe a pantalla entera (js/tenis-vista.js) y la secuencia de pantallas común (js/secuencia.js, js/sec-jugadas.js; norma de Alejandro, 28/12/2026):
pregunta → la respuesta en la misma pantalla, en su franja → la jugada, sola → pregunta siguiente; al final, primero quién gana y luego los aciertos.
Las reglas del ⚽, sin pantalla, en test-futbol.js. El 🏀, en test-46-demo.py; la tanda, en test-45-demo.py; ▶ Solo, en test-45b2-demo.py.
Uso: python3 test-47-demo.py [futbol|tenis|secuencia|dirigida|finales|deberes|all]
Necesita las otras pruebas en la misma carpeta y la copia DEMO en http://localhost:8765/ (ci.sh la prepara)."""
import sys, os, json, time, re
_d = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _d)
exec(compile(open(os.path.join(_d, "test-46-demo.py"), encoding="utf8").read().split('\nif __name__ == "__main__":')[0], os.path.join(_d, "test-46-demo.py"), "exec"))
SIN = lambda tx: re.findall(r"\b(?:jq|sq|tc|gl|gl_|gl[BF]_|jd|ar|so)[A-Z_]\w+", tx)      # claves sin traducir
def ver(pg, sel): return pg.locator(", ".join(x.strip() + ":visible" for x in sel.split(","))).count()
def caja_(pg, sel): return pg.evaluate("(s)=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,innerWidth,innerHeight].map(Math.round)}", sel)
def color(pg, sel): return pg.evaluate("(s)=>{const e=document.querySelector(s);return e?getComputedStyle(e).backgroundColor:null}", sel)
def abre_caja(pg): pg.evaluate("(()=>{const b=document.querySelector('#gChest.on .ch, #gChest.on button');if(b)b.click()})()")      # los cofres se mueven: Playwright espera a que se paren

# ------------------------------------------------------------------ ⚽ en clase
def sala47(p, g, n, minu="4", viewports=((390, 780), (1366, 768), (360, 640))):
    b, ctx = newctx(p, False); page = newpage(ctx, "T"); login(page); nueva(page); page.click(f"[data-game={g}]"); page.wait_for_selector("#suMin"); page.wait_for_timeout(500); aj = page.inner_text("#hBody"); page.fill("#suMin", minu); only_types(page, TYPES); page.click("#suGo"); page.wait_for_timeout(1200); pin = pin_of(page); S = []
    for i in range(n):
        pg = newpage(ctx, NOM[i]); pg.set_viewport_size(dict(zip(("width", "height"), viewports[i % 3]))); pg.goto(URL + "?pin=" + pin); pg.wait_for_selector("#jPin"); pg.fill("#jPin", pin); pg.fill("#jName", NOM[i]); pg.click("#jGo"); pg.wait_for_timeout(500); pg.locator("#avGrid > *").first.click(); pg.click("#avGo"); pg.wait_for_timeout(600); S.append(pg)
    return b, ctx, page, pin, S, aj
GOL = """(o)=>{const F=FUTBOL,W=window;W.__pl=W.__pl||F.plan;W.__ap=W.__ap||F.aplica;
  F.plan=o.k?c=>{let p;for(let i=0;i<20000;i++){p=W.__pl(c);if(p.k===o.k||p.g===o.k)return p}W.__no=o.k;return p}:W.__pl;
  F.aplica=o.az==null?W.__ap:(...x)=>{const r=Math.random;Math.random=()=>o.az;try{return W.__ap(...x)}finally{Math.random=r}}}"""
def chuta(pg, k, bien=True, az=None):
    """contesta con la jugada k ya decidida; az: lo que sale en el sorteo del VAR (0, siempre; .99, nunca)"""
    pg.evaluate(GOL, {"k": k, "az": az}); t0 = time.time(); cu = "cor" if bien else "wr"
    while time.time() - t0 < 60:
        libre(pg); a = pg.evaluate("c=>GM._ps()[c]", cu)
        if contesta(pg, bien, "#qBox"):
            pg.wait_for_timeout(150)
            if pg.evaluate("c=>GM._ps()[c]", cu) > a: return
        elif pg.evaluate("GM._ps().q&&!GM._ps().busy"): pg.wait_for_timeout(250)
JG_ = "(()=>{const p=GM._ps();return {s:p.score,v:p.ve,k:p.k,am:p.jg.am||0,vr:p.jg.vr?p.jg.vr.c:null,cor:p.cor,wr:p.wr}})()"
def e_futbol(p, tag):
    b, ctx, page, pin, S, aj = sala47(p, "gol", 3); A, B_, C = S; N = lambda: {k: (v.get("score") or 0) for k, v in marc(page, pin).items()}
    ok(tag + " ajustes: reglas escritas, sin claves sueltas", "VAR" in aj and not SIN(aj), SIN(aj)); ok(tag + " en la sala se elige chica o chico, y no hay nada en juego todavía", A.locator("[data-jgsx]").count() == 2); A.click("[data-jgsx=chico]"); A.wait_for_timeout(200); ok(tag + " la elección se recuerda en ese navegador, la misma para ⚽ 🏀 🎾 y la tanda", A.evaluate("localStorage.getItem('vdmJgSx')").strip('"') == "chico")
    page.click("#hStart"); [libre(x, 30000) for x in S]
    # 1 · pregunta: sola; 2 · respuesta: franja, y los puntos quietos; 3 · jugada: sola y entera; los puntos, al acabar
    ok(tag + " la pregunta va sola: sin campo al lado", not A.evaluate(CINE) and A.evaluate("getComputedStyle(document.querySelector('.jgal .jgesc')).visibility") == "hidden" or not ver(A, ".jgal .jgesc canvas"), caja_(A, ".jgal .jgesc"))
    chuta(A, "derecha"); v = [ver(A, ".jqf.ok"), A.inner_text("#hScore"), A.evaluate(CINE), A.evaluate("GM._ps().score")]; ok(tag + " al acertar: franja verde, sin jugada todavía, y el marcador no se adelanta", v[0] == 1 and v[1].startswith("0") and not v[2], v); t0 = time.time(); A.wait_for_function(CINE, timeout=9000); seg = time.time() - t0; ok(tag + " a los 1,5 s empieza la jugada sola", seg < 2.6, round(seg, 1)); A.wait_for_timeout(500)
    r = caja_(A, ".jgal .jgesc"); ok(tag + " la jugada ocupa toda la pantalla bajo el marcador, sin pregunta ni respuesta", r[0] <= 0 and r[2] >= r[4] and r[3] >= r[5] - 1 and r[1] < 160 and not ver(A, ".jqf") and A.evaluate(TAPA) == 0, r); m1 = A.inner_text("#hScore"); libre(A); m2 = A.inner_text("#hScore"); ok(tag + " los puntos cambian al acabar: gol, +100", m1.startswith("0") and m2.startswith("100") and N()["Ana"] == 100, (m1, m2))
    chuta(A, "izquierda"); libre(A); chuta(A, "volea"); libre(A); ok(tag + " tres goles: 300 y racha de tres", N()["Ana"] == 300 and "Racha buena" in A.inner_text(".jgband"), A.inner_text(".jgband"))
    # robos
    chuta(B_, "derecha"); libre(B_)
    for x_ in (A, B_): x_.evaluate("""()=>{window.__B=[];window.__T=0;const b=document.querySelector('.jgband'),v=()=>{const t=b.innerText.trim();if(t&&__B[__B.length-1]!==t)__B.push(t);if([...document.querySelectorAll('.toast')].some(e=>e.offsetParent))__T=1};new MutationObserver(v).observe(b,{childList:true,subtree:true,characterData:true});setInterval(v,100)}""")      # el aviso dura 3,2 s: con la máquina cargada ya se había quitado al mirar
    chuta(C, "paradon"); cofre_(C); libre(C); page.wait_for_timeout(500); x = N(); ok(tag + " paradón: cofres con los primeros, y le quita 50 a quien salga", x["Carl"] == 50 and x["Ana"] + x["Berta"] == 350, x)
    y = x; quien = "Ana" if x["Ana"] < 300 else "Berta"; Q = S[NOM.index(quien)]; Q.wait_for_timeout(200); tx = Q.evaluate("__B"); ok(tag + " y a él se le avisa en la franja, no encima de la pregunta", any("Carl" in t and "50" in t for t in tx) and not Q.evaluate("__T"), tx)
    chuta(B_, "asis"); libre(B_); page.wait_for_timeout(500); x = N(); ok(tag + " asistencia: 50 para quien la da y 50 para el último", x["Berta"] == y["Berta"] + 50 and x["Carl"] == y["Carl"] + 50, (y, x))
    chuta(C, "intercepta"); libre(C); page.wait_for_timeout(500); y = N(); ok(tag + " interceptas: +20, y los pierde otro", y["Carl"] == x["Carl"] + 20 and sum(y.values()) == sum(x.values()), (x, y))
    # al fallar: la correcta en verde, la tuya en rojo; 2 s sin poder tocar; el fallo no se salta; resta
    s0 = N()["Berta"]; chuta(B_, "encontra", False, .99); e = B_.evaluate("(()=>{const f=document.querySelector('.jqf.ko');return f?[f.innerText,document.querySelectorAll('#qBox .good').length,document.querySelectorAll('#qBox .wrong').length]:null})()"); B_.mouse.click(600, 600); B_.wait_for_timeout(900); q1 = ver(B_, ".jqf.ko"); ok(tag + " al fallar: franja roja, con la correcta", e and "Espera" in e[0], e); ok(tag + " y los dos primeros segundos no se puede saltar", q1 == 1 and not B_.evaluate(CINE)); B_.wait_for_timeout(1300); B_.mouse.click(600, 600); B_.wait_for_function(CINE, timeout=1500); ok(tag + " después, tocar la salta", True); libre(B_); ok(tag + " falta en contra: −50", N()["Berta"] == s0 - 50, (s0, N()["Berta"]))
    # tarjeta y VAR: la misma pregunta otra vez
    s0 = N()["Ana"]; k0 = A.evaluate("GM._ps().k"); chuta(A, "amarilla", False, 0); k0 = A.evaluate("GM._ps().k"); libre(A, 25000); z = A.evaluate(JG_); ok(tag + " amarilla con VAR: −100, vuelve la misma pregunta y se avisa encima", z["k"] == k0 and z["vr"] == "amarilla" and z["am"] == 1 and N()["Ana"] == s0 - 100 and "VAR" in A.inner_text(".jgband"), (z, s0, A.inner_text(".jgband")))
    A.screenshot(path="/tmp/t47_var.png"); A.reload(); A.wait_for_function("GM._ps()&&GM._ps().ar&&GM._ps().q", timeout=30000); z2 = A.evaluate(JG_); ok(tag + " al recargar siguen los puntos, la tarjeta y el VAR a medias", z2["s"] == z["s"] and z2["vr"] == "amarilla" and z2["am"] == 1, (z, z2))
    chuta(A, None); libre(A, 25000); z = A.evaluate(JG_); ok(tag + " VAR ganado: vuelven los puntos y se borra la tarjeta", z["s"] == s0 and z["am"] == 0 and z["vr"] is None, (z, s0))
    n0 = A.evaluate(JG_); ok(tag + " el informe cuenta el fallo aunque el VAR lo perdone", n0["wr"] >= 1, n0)
    s0 = N()["Carl"]; chuta(C, "roja", False, .99); libre(C); ok(tag + " nadie baja de 0", N()["Carl"] == 0 and s0 < 300, (s0, N()["Carl"]))
    # la pizarra: no señala a quien falla
    av = [v.get("txt", "") + str(v.get("k")) for v in (room(page, pin).get("feed") or {}).values()]; ok(tag + " la pizarra no cuenta tarjetas ni faltas de nadie", not any(w in " ".join(av).lower() for w in ("tarjeta", "roja", "amarilla", "encontra")), av[-6:]); ok(tag + " la pizarra: clasificación, reloj y campo", ver(page, "#hBody canvas") >= 1 and all(x in page.inner_text("#hBody") for x in ("Ana", "Berta", "Carl")))
    # final
    page.locator("#jgEnd").click(); page.click("#mOk"); page.wait_for_selector("#jgPod canvas", timeout=9000); page.wait_for_timeout(900); ok(tag + " final en la pizarra, pantalla 1: solo el podio", ver(page, "#jgPod canvas") == 1 and not ver(page, ".jqan") and not ver(page, "#rInf")); [x.wait_for_selector("[data-jq='2']:visible", timeout=9000) for x in S]; ok(tag + " final en el móvil, pantalla 1: su jugador y sus puntos", ver(A, "#jgFin canvas") == 1 and not ver(A, ".jqan"))
    aciertos(page); c = [marc(page, pin)[k] for k in ("Ana", "Berta", "Carl")]; tot = (sum(v.get("cor", 0) for v in c), sum(v.get("wr", 0) for v in c)); tx = page.inner_text(".jqan"); ok(tag + " pantalla 2: el % de aciertos de verdad, no los puntos", tx.strip() == f"{round(100 * tot[0] / sum(tot))} %", (tx, tot)); aciertos(A); A.wait_for_timeout(300); a = c[0]; ok(tag + " y en el móvil, los suyos", A.locator(".jqan:visible").inner_text().strip() == f"{round(100 * a['cor'] / (a['cor'] + a['wr']))} %", A.locator(".jqan:visible").inner_text())
    page.click("#rInf"); page.wait_for_timeout(500); tx = page.inner_text("#infBox"); ok(tag + " informe: aciertos y fallos", f"{round(100 * tot[0] / sum(tot))} %" in tx, tx[:200]); page.keyboard.press("Escape"); page.wait_for_timeout(200); page.click("[data-jq='1']"); page.wait_for_timeout(200); ok(tag + " se puede volver al podio", ver(page, "#jgPod canvas") == 1); b.close()
    # última pregunta, un alumno solo y en inglés
    b, ctx, page, pin, S, aj = sala47(p, "gol", 1, "1"); page.click("#hStart"); A = S[0]; A.evaluate("(()=>{const s=document.getElementById('lang');s.value='en';s.onchange({target:s})})()"); libre(A, 30000); chuta(A, "derecha"); libre(A); t = A.inner_text("#sPlay"); ok(tag + " en inglés, sin claves sueltas ni español", not SIN(t) and "Racha" not in t, t[:160]); fin = room_game(page, pin)["endAt"]; page.wait_for_function("t=>VDM.B.now()>t+400", arg=fin, timeout=90000)
    libre(A); bn = A.inner_text(".jgband"); s0 = A.evaluate("GM._ps().score"); chuta(A, "gol"); A.wait_for_selector("#pEnd:visible, #pWait:visible", timeout=20000); page.wait_for_function("p=>JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[p].game.st==='end'", arg=pin, timeout=30000); ok(tag + " última pregunta al acabar el tiempo: vale, y el partido acaba", marc(page, pin)["Ana"]["score"] == s0 + 100 and bn.strip(), (bn, s0, marc(page, pin)["Ana"]["score"])); b.close()
    # sin imágenes
    b, ctx = newctx(p, False); ctx.route("**/img/fut/**", lambda r: r.abort()); page = newpage(ctx, "T"); login(page); solo_abre(page); page.locator("#menu button", has_text="Solo").first.click(); page.wait_for_selector("[data-soj]", timeout=15000); page.click("[data-soj=gol]"); page.wait_for_timeout(400); page.click("[data-sol='2']"); page.click("#soGo"); page.wait_for_selector(".jgcl li", timeout=20000); page.evaluate(GOL, {"k": "derecha", "az": None}); t0 = time.time()
    while time.time() - t0 < 40 and not page.evaluate(CINE):
        if contesta(page, True, "#hwBox"): page.wait_for_timeout(300)
        elif page.evaluate("(()=>{const h=HW._test.play();return h&&h.q&&!h.busy})()"): page.evaluate("HW._test.pon(null)")
        page.wait_for_timeout(120)
    page.wait_for_timeout(500); tx = page.inner_text(".jgal"); ok(tag + " sin imágenes, la jugada sale escrita y el partido sigue", "GOL" in tx.upper() and "+100" in tx, tx[:120]); errs[:] = [e for e in errs if "ERR_FAILED" not in str(e)]; b.close()

# ------------------------------------------------------------------ 🎾 partido
TR = "(pin)=>{const g=JSON.parse(localStorage.getItem('vdmDemoDB')).rooms[pin],e=Object.entries(g.game.mt)[0],r=TN.replay(e[1],(g.md||{})[e[0]],VDM.B.now());return {i:r.i,win:r.s.win,av:r.avail,a:e[1].a}}"
def e_tenis(p, tag):
    b, page, pin, S = abre(p, True, tag, "tenis", "duel", 2, 1); A, B_ = S; B_.set_viewport_size({"width": 1366, "height": 768}); ok(tag + " en la sala, chica o chico", ver(A, "#tnElige [data-jgsx], #tnElige button") >= 2); page.click("#hStart")
    quien = lambda: next((x for x in S if cur(x)), None); marca = lambda pg: pg.evaluate("[...document.querySelectorAll('#mHead .tng,#mHead .tnp')].map(e=>e.textContent).join()")
    vis = {"preg": [], "resp": [], "golpe": [], "marc": [], "dur": []}; t0 = time.time(); golpes = 0
    while golpes < 6 and time.time() - t0 < 120:
        q = quien()
        if not q: page.wait_for_timeout(60); continue
        o = S[1 - S.index(q)]; bien = golpes not in (2,); vis["preg"].append((ver(q, ".tncine.on"), ver(o, ".tncine.on"))); i0 = page.evaluate(TR, pin)["i"]; m0 = marca(q)
        if not contesta(q, bien, "#qBox"): q.wait_for_timeout(300); continue
        t1 = time.time(); golpes += 1
        try: q.wait_for_selector(".sqfr", timeout=3000); o.wait_for_selector(".sqfr", timeout=3000)
        except Exception: pass
        vis["resp"].append((ver(q, ".sqfr.ok" if bien else ".sqfr.mal"), ver(o, ".sqfr"), ver(q, ".tncine.on"))); vis["marc"].append(marca(q) == m0)
        q.wait_for_selector(".tncine.on", timeout=9000); vis["dur"].append((bien, round(time.time() - t1, 1))); o.wait_for_selector(".tncine.on", timeout=1500); r = caja_(q, ".tncine"); vis["golpe"].append((ver(q, ".sqfr"), r[0] <= 0 and r[2] >= r[4] and r[3] >= r[5] - 1 and r[1] < 220))
        if golpes == 1: q.wait_for_timeout(350); q.screenshot(path="/tmp/t47_tenis.png")
        q.wait_for_function("!document.querySelector('.tncine.on')", timeout=9000); q.wait_for_timeout(150); vis["tras"] = vis.get("tras", []) + [marca(q) != m0]
    ok(tag + " la pregunta, sin pista en ninguno de los dos móviles", all(x == (0, 0) for x in vis["preg"]), vis["preg"]); ok(tag + " la respuesta la ven los dos en su franja, sin pista", len(vis["resp"]) >= 5 and all(x == (1, 1, 0) for x in vis["resp"]), vis["resp"]); ok(tag + " el marcador no se adelanta al golpe", all(vis["marc"]) and any(vis["tras"]), (vis["marc"], vis["tras"]))
    ok(tag + " el golpe, solo y a pantalla entera, en los dos a la vez", all(x == (0, True) for x in vis["golpe"]), vis["golpe"]); ok(tag + " 1,5 s de respuesta tras un acierto y 4 s tras un fallo", all(1 <= d <= 2.6 if ok_ else 3.4 <= d <= 5.2 for ok_, d in vis["dur"]), vis["dur"])
    t0 = time.time()
    while time.time() - t0 < 170 and room_game(page, pin).get("st") != "end" and page.evaluate(TR, pin)["win"] is None:
        for i, x in enumerate(S):
            if cur(x): contesta(x, i == 0, "#qBox")
        page.wait_for_timeout(100)
    A.wait_for_selector(".sqfin #sqGo:visible", timeout=15000); ok(tag + " final en el móvil, pantalla 1: quién ha ganado, sin %", "ganado" in A.inner_text(".sqfin") and not ver(A, ".sqani"), A.inner_text(".sqfin")); A.screenshot(path="/tmp/t47_tenis_fin.png"); B_.wait_for_selector(".sqfin:visible, .sqani:visible", timeout=6000); aciertos(A); A.wait_for_timeout(300); ok(tag + " pantalla 2: tu % y la tabla de los dos", ver(A, ".sqani") == 1 and ver(A, "table.tnpair, .tnpair") >= 1, A.inner_text("#qBox")[:160]); A.wait_for_timeout(1500); ok(tag + " y se queda en ella", ver(A, ".sqani") == 1 and not ver(A, "#sqGo"))
    page.wait_for_selector("#rsPod:visible", timeout=20000); page.wait_for_timeout(400); ok(tag + " la pizarra: primero quién gana; los botones, después", "Gana Ana" in page.inner_text("#rsPod") and not ver(page, "#rInf"), page.inner_text("#rsPod")); aciertos(page); ok(tag + " y luego el % de la clase, el partido y la clasificación", ver(page, ".sqani") == 1 and ver(page, "#rInf") == 1 and "Clasificación" in page.inner_text("#hBody"), page.inner_text("#hBody")[:200]); page.click("#rsVuelve"); page.wait_for_timeout(150); ok(tag + " 🏆 vuelve a la primera", ver(page, "#rsPod") == 1); b.close()
    b, ctx = newctx(p, False); page = newpage(ctx, tag); login(page); nueva(page); page.click("[data-game=tenis]"); page.wait_for_timeout(500); page.click("[data-mod=ko]"); page.wait_for_timeout(400); lm = page.input_value("#suTl"); ok(tag + " Eliminatorias: 5 minutos de serie", lm == "5", lm); b.close()

# ------------------------------------------------------------------ la secuencia en los juegos a ritmo propio
def e_secuencia(p, tag):
    for g, mod, extra in (("classic", "ffa", ("[data-rit=time]",)), ("ruleta", "ffa", ("[data-rit=time]",)), ("pick", "ffa", ("[data-rit=time]",)), ("atletismo", "ffa", ()), ("zombies", "boss", ()), ("mercado", "ffa", ())):
        b, page, pin, S = abre(p, True, tag + g, g, mod, 1, 1, extra); A = S[0]; page.click("#hStart"); T = f"{tag} {g}:"; R = {}
        for bien in (True, False):
            t0 = time.time()
            while time.time() - t0 < 40:
                if ver(A, "#gChest.on button"): abre_caja(A); A.wait_for_timeout(300); continue
                if elige(A, 0): A.wait_for_timeout(200); continue
                q = cur(A)
                if q and (q["o"] or (q["I"] or {}).get("opts")): break
                if q: contesta(A, True, "#qBox")
                A.wait_for_timeout(150)
            if g in ("atletismo", "zombies"): R["esc" + str(bien)] = ver(A, "#arAl .arsc")
            if not contesta(A, bien, "#qBox"): R[bien] = "no contesta"; continue
            A.wait_for_timeout(250); fr = ".sqfr.ok" if bien else ".sqfr.mal"; R[bien] = [ver(A, fr), ver(A, "#arAl.grande"), ver(A, "#gWheel.on"), ver(A, "#gChest.on")]; c = caja_(A, fr); q = caja_(A, "#qBox"); R["pos" + str(bien)] = bool(c and c[1] >= 50 and c[3] <= q[1] + 2)
            if not bien:
                R["verde"] = A.locator("#qBox .good").count() == 1 and A.locator("#qBox .wrong").count() == 1; R["gris"] = A.evaluate("[...document.querySelectorAll('#qBox .opt:not(.good):not(.wrong)')].every(e=>+getComputedStyle(e).opacity<1)"); R["espera"] = A.locator(".sqgo").is_disabled() and "Espera" in A.inner_text(".sqgo"); k = A.evaluate("GM._ps().k"); A.locator("#sPlay").click(position={"x": 5, "y": 5}, force=True); A.wait_for_timeout(700); R["no salta"] = ver(A, fr) == 1; A.wait_for_function("(()=>{const b=document.querySelector('.sqgo');return !b||!b.disabled})()", timeout=4000); R["toca"] = "Toca" in (A.inner_text(".sqgo") if ver(A, ".sqgo") else "Toca")
                t1 = time.time(); A.wait_for_function("!document.querySelector('.sqfr')", timeout=14000); R["sola"] = round(time.time() - t1 + 2.2, 1)
            else:
                t1 = time.time(); A.wait_for_function("!document.querySelector('.sqfr')", timeout=9000); R["solaBien"] = round(time.time() - t1 + .25, 1); A.wait_for_timeout(250); R["luego"] = [ver(A, "#arAl.grande"), ver(A, "#gWheel.on"), ver(A, "#gChest.on"), ver(A, ".sqfr")]
        ok(T + " al acertar, franja verde encima de la pregunta y nada más", R.get(True) == [1, 0, 0, 0] and R.get("posTrue"), R); ok(T + " sigue sola a los 1,5 s", 1 <= R.get("solaBien", 0) <= 2.4, R.get("solaBien")); esp = {"classic": [0, 0, 0, 0], "ruleta": [0, 1, 0, 0], "pick": [0, 0, 1, 0], "atletismo": [1, 0, 0, 0], "zombies": [1, 0, 0, 0]}.get(g)
        if esp: ok(T + " y luego la animación, sola", R.get("luego") == esp, R.get("luego"))
        if g in ("atletismo", "zombies"): ok(T + " durante la pregunta no se ve la escena", R.get("escTrue") == 0 and R.get("escFalse") == 0, R)
        ok(T + " al fallar, franja roja; la correcta en verde, la tuya en rojo y las demás apagadas", R.get(False) == [1, 0, 0, 0] and R.get("posFalse") and R.get("verde") and R.get("gris"), R); ok(T + " dos segundos sin poder tocar, y sola a los 4", R.get("espera") and R.get("no salta") and R.get("toca") and 3.3 <= R.get("sola", 0) <= 5.2, R); b.close()

# ------------------------------------------------------------------ dirigida: la caja no se pierde aunque el profesor pase rápido
def e_dirigida(p, tag):
    b, page, pin, S = abre(p, True, tag, "pick", "ffa", 1, 0, ("[data-rit=dir]",)); A = S[0]; page.click("#hStart"); cierra = lambda: page.locator("#dBtns .btn.acc").first
    def preg():
        t0 = time.time()
        while not cur(A) and time.time() - t0 < 15: A.wait_for_timeout(100)
        contesta(A, True, "#qBox"); A.wait_for_function("GM._ps().g.cur.st==='closed'", timeout=9000)
    preg(); A.wait_for_timeout(300); ok(tag + " la respuesta, en su franja y sin «Toca para seguir»: manda el profesor", ver(A, ".sqfr.ok") == 1 and not ver(A, ".sqgo")); A.wait_for_timeout(1700); ok(tag + " la caja sale después de la respuesta", ver(A, "#gChest.on") == 1); abre_caja(A); A.wait_for_timeout(300)
    t0 = time.time()
    while ver(A, "#gChest.on") and time.time() - t0 < 25: caja(A); A.wait_for_timeout(250)
    cierra().click(); preg(); A.wait_for_timeout(200); cierra().click(); A.wait_for_timeout(500); n0 = A.evaluate("GM._ps().debe||0"); preg(); A.wait_for_timeout(2300); v = []; t0 = time.time()
    while time.time() - t0 < 30 and len(v) < 2:
        if ver(A, "#gChest .ch"): v.append(1); abre_caja(A); A.wait_for_timeout(300)
        elif caja(A): A.wait_for_timeout(200)
        A.wait_for_timeout(150)
    ok(tag + " si el profesor pasa antes de que salga la caja, se abre con la siguiente", n0 == 1 and len(v) == 2 and A.evaluate("GM._ps().debe||0") == 0, (n0, v)); b.close()

# ------------------------------------------------------------------ finales en dos pantallas: Equipos, clase contra el jefe y Partido
def e_finales(p, tag):
    for g, mod, n, extra in (("classic", "teams", 2, ("[data-rit=time]",)), ("invasion", "boss", 1, ()), ("classic", "duel", 2, ()), ("futbol", "duel", 2, ("[data-aro='3']",)), ("flota", "duel", 2, ())):
        b, page, pin, S = abre(p, True, tag + g + mod, g, mod, n, 0, extra); T = f"{tag} {g} · {mod}:"; page.click("#hStart"); juega(page, pin, S, [lambda k: True, lambda k: k % 2 == 0], 14 if g != "futbol" else 100)
        if room_game(page, pin).get("st") != "end":
            page.locator("#sHost button", has_text=re.compile("Terminar")).first.click(); page.wait_for_timeout(300)
            if ver(page, "#mOk"): page.click("#mOk")
        page.wait_for_selector("#rsPod:visible, .jqpa[data-p='1']:visible", timeout=12000); page.wait_for_timeout(300); uno = [ver(page, "#rInf"), ver(page, ".sqani, .jqan"), ver(page, "#rsGo, [data-jq='2']")]; tx = page.inner_text("#hBody"); aciertos(page); dos = [ver(page, "#rInf"), ver(page, ".sqani") + ver(page, ".jqan"), ver(page, "#rsGo, [data-jq='2']")]
        ok(T + " la pizarra, primero quién gana y luego el % (una vez cada uno)", uno == [0, 0, 1] and dos == [1, 1, 0], (uno, dos)); ok(T + " sin claves sueltas", not SIN(tx + page.inner_text("#hBody")), SIN(tx + page.inner_text("#hBody")))
        if mod in ("teams", "boss"):
            A = S[0]; A.wait_for_selector("#pEnd:visible", timeout=9000); a1 = ver(A, "#sqGo"), ver(A, ".sqani"); aciertos(A) if a1[0] else None; A.wait_for_timeout(300); a2 = ver(A, "#sqGo"), ver(A, ".sqani"); ok(T + " el móvil, igual", a1 in ((1, 0), (0, 1)) and a2 == (0, 1), (a1, a2))
        b.close()

    # el profesor lo termina antes de que haya ganador, y sin ninguna respuesta
    b, page, pin, S = abre(p, True, tag + "nada", "flota", "duel", 2, 0); page.click("#hStart"); page.wait_for_timeout(1500); page.locator("#sHost button", has_text=re.compile("Terminar")).first.click(); page.wait_for_timeout(300)
    if ver(page, "#mOk"): page.click("#mOk")
    page.wait_for_selector("#rsGo:visible", timeout=12000); uno = page.inner_text("#rsPod h1"); aciertos(page); dos = page.inner_text(".sqani"); ok(tag + " sin ganador: «¡Fin!», no «Ganadores»; sin respuestas: «—», no «0 %» en rojo", "Fin" in uno and dos.strip() == "—", (uno, dos))
    A = S[0]; A.set_viewport_size({"width": 360, "height": 640}); d = A.evaluate("()=>{const c=document.querySelector('#gChest');const o=c.innerHTML;c.innerHTML='<div class=\"cbox\"><div class=\"chests\">'+'<button class=\"ch\">🎁</button>'.repeat(3)+'</div></div>';c.classList.add('on');c.style.animation='none';const r=c.querySelector('.cbox').getBoundingClientRect(),q=[...c.querySelectorAll('.ch')].map(e=>{e.style.animation='none';return e.getBoundingClientRect()});const v=[q[0].left-r.left,r.right-q[2].right];c.innerHTML=o;c.classList.remove('on');return v.map(Math.round)}")
    ok(tag + " las tres cajas caben en su ventana en un móvil de 360", min(d) >= 0, d); b.close()

# ------------------------------------------------------------------ deberes: ⚽ y 🎾
def e_deberes47(p, tag, mob):
    b, ctx = newctx(p, mob); page = newpage(ctx, tag); login(page); hid, h = crea_hw(page, "gol", 3, ("[data-farn='2']", "[data-farl=easy]")); ok(tag + " ⚽ el deber guarda juego, minutos y nivel", h["game"] == "gol" and h["ar"]["min"] == 2 and h["ar"]["lv"] == "easy", h.get("ar")); alumno_demo(page); page.evaluate("(id)=>{HW.openPlay(id)}", hid); page.wait_for_selector("#jgGo", timeout=20000); page.wait_for_timeout(600); ok(tag + " ⚽ antes de empezar: chica o chico", page.locator("[data-jgsx]").count() == 2); page.click("#jgGo"); page.wait_for_selector(".jgcl li", timeout=15000); page.wait_for_timeout(700)
    n, s1, tp = partido(page, lambda i: i != 1, "#hwTnNew", 90); hecho = page.locator("#hdGo:visible").count(); ok(tag + " ⚽ a los 3 aciertos, «objetivo conseguido»", hecho == 1 and db(page)["hwres"][hid]["s1"].get("done") is True, (n, hecho)); page.click("#hdGo"); page.wait_for_timeout(500); n2, s2, tp2 = partido(page, lambda i: i % 4 != 2, "#hwTnNew", 200); page.wait_for_timeout(900); uno = ver(page, "#jgSoPod canvas"), ver(page, "#hwTnNew"); aciertos(page); r = db(page)["hwres"][hid]["s1"]
    ok(tag + " ⚽ el partido acaba solo, con el final en dos pantallas", uno == (1, 0) and ver(page, "#hwTnNew") == 1 and ver(page, ".jqan") == 1, (uno, n2, round(s1 + s2))); ok(tag + " ⚽ la nota cuenta aciertos y fallos, no puntos", r["n"] == r["cor"] + r["wr"] and r["n"] == len(db(page)["hwans"][hid]["s1"]) >= 6, r); ok(tag + " ⚽ nada encima de las jugadas", tp + tp2 and max(tp + tp2) == 0, tp + tp2); page.screenshot(path=f"/tmp/t47_{tag[0]}_hwfin.png"); b.close()
    b, ctx = newctx(p, mob); page = newpage(ctx, tag + "t"); login(page); hid, h = crea_hw(page, "tenis", 200, ("[data-ftnf=g1]",)); alumno_demo(page); page.evaluate("(id)=>{HW.openPlay(id)}", hid); page.wait_for_selector(".tnprev button.acc, #tnGo", timeout=20000); page.wait_for_timeout(500); page.locator(".tnprev button.acc, #tnGo").first.click(); t0 = time.time(); n = 0; mez = 0; vis = 0; nota = None
    while time.time() - t0 < 230 and not ver(page, "#hwTnNew"):
        if ver(page, ".sqfin"): nota = page.inner_text(".sqfin"); aciertos(page); continue
        if ver(page, ".tncine.on"): vis += 1; mez += ver(page, ".sqfr"); page.wait_for_timeout(150); continue
        if contesta(page, n % 6 != 5, "#hwBox"): n += 1
        page.wait_for_timeout(120)
    r = db(page)["hwres"][hid]["s1"]; ok(tag + " 🎾 el partido se juega entero contra la máquina", ver(page, "#hwTnNew") == 1 and r["n"] >= 4, (n, r)); ok(tag + " 🎾 los golpes, solos: nunca con la respuesta delante", vis >= 4 and mez == 0, (vis, mez)); ok(tag + " 🎾 final: primero quién gana, y luego tu %", bool(nota) and ver(page, ".sqani") == 1, (nota, page.inner_text("#hwBox")[:120])); b.close()

if __name__ == "__main__":
    cual = sys.argv[1] if len(sys.argv) > 1 else "all"
    with sync_playwright() as p:
        for k, f in {"futbol": lambda: e_futbol(p, "⚽"), "tenis": lambda: e_tenis(p, "🎾"), "secuencia": lambda: e_secuencia(p, "sec"), "dirigida": lambda: e_dirigida(p, "dir"), "finales": lambda: e_finales(p, "fin"), "deberes": lambda: (e_deberes47(p, "D deb", False), e_deberes47(p, "M deb", True))}.items():
            if cual in ("all", k):
                t0 = time.time()
                try: f()
                except Exception as e: ok(k + " sin excepciones", False, str(e)[:900])
                print(f"   {k}: {time.time() - t0:.0f} s", flush=True)
    malos = [x for x in errs if "favicon" not in str(x)]; ok("sin errores de JavaScript", not malos, malos[:4]); n = sum(1 for r in res if r[1]); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
