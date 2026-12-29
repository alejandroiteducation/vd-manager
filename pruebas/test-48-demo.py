"""Pruebas de la v0.46-b4: los siete puntos de Alejandro sobre la v0.46-b3 (28/12/2026) y el final con el formato de Blooket y Formative (sus capturas).
1 piel y pelo a elegir · 2 y 3 Relaciona (tamaño en ⚽ 🏀 y verde en los dos lados) · 4 la máquina de los penaltis aprende (las cuentas, en test-rondas.js) · 5 el balón no se queda en el aro · 6 nitidez del 🏀 · 7 «Has acertado / Has fallado» durante la jugada
Uso: python3 test-48-demo.py [piel|relaciona|penaltis|basket|final|audio|pistas|all]
Necesita las otras pruebas en la misma carpeta y la copia DEMO en http://localhost:8765/ (ci.sh la prepara)."""
import sys, os, json, time, re
_d = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _d)
exec(compile(open(os.path.join(_d, "test-47-demo.py"), encoding="utf8").read().split('\nif __name__ == "__main__":')[0], os.path.join(_d, "test-47-demo.py"), "exec"))
VERDE = "(e)=>{const c=getComputedStyle(e).borderTopColor.match(/\\d+/g).map(Number);return c[1]>c[0]&&c[1]>c[2]}"
def solo_(page, j):
    if not page.locator("[data-soj]").count(): solo_abre(page); page.locator("#menu button", has_text="Solo").first.click(); page.wait_for_selector("[data-soj]", timeout=15000)
    page.click(f"[data-soj={j}]"); page.wait_for_selector(".jtono", timeout=15000); page.wait_for_timeout(500)

# ---------- 1 · piel y pelo
def e_piel(p, tag):
    for w, h in ((1366, 768), (360, 640)):
        b, ctx = newctx(p, w < 700); page = newpage(ctx, tag); page.set_viewport_size({"width": 1366, "height": 768}); login(page); solo_abre(page); page.locator("#menu button", has_text="Solo").first.click(); page.wait_for_selector("[data-soj]", timeout=15000); page.set_viewport_size({"width": w, "height": h}); mal = []
        for j in ("basket", "gol", "futbol", "tenis"):
            solo_(page, j); r = page.evaluate("(()=>{const B=[...document.querySelectorAll('.jtono button')].map(b=>b.getBoundingClientRect());return [B.length,Math.min(...B.map(r=>r.width)),Math.min(...B.map(r=>r.height)),document.documentElement.scrollWidth-innerWidth]})()")
            if r[0] != 12 or r[1] < 34 or r[2] < 44 or r[3] > 1: mal.append((j, r))
        ok(f"{tag} {w} px: seis pieles y seis pelos en 🏀 ⚽ tanda y 🎾, que se tocan bien y no se salen", not mal, mal)
        if w > 700:
            solo_(page, "basket"); f0 = page.evaluate("document.querySelector('.jgsx canvas').toDataURL()"); page.click("[data-jt='piel,0']"); page.wait_for_timeout(500); page.click("[data-jt='pelo,3']"); page.wait_for_timeout(600); f1 = page.evaluate("document.querySelector('.jgsx canvas').toDataURL()"); page.click("[data-jt='piel,5']"); page.wait_for_timeout(600); f2 = page.evaluate("document.querySelector('.jgsx canvas').toDataURL()")
            ok(tag + " al tocar un color cambia el dibujo de la tarjeta", len({f0, f1, f2}) == 3); ok(tag + " es el mismo jugador de «Mi jugador», y el foco se queda en el color", page.evaluate("[JUG.yo().piel,JUG.yo().pelo,document.activeElement.dataset.jt]") == [5, 3, "piel,5"], page.evaluate("[JUG.yo().piel,JUG.yo().pelo,document.activeElement.dataset.jt]"))
            solo_(page, "tenis"); ok(tag + " y vale para los cuatro juegos", page.locator(".jtono button.on").count() == 2 and page.locator("[data-jt='piel,5'].on, [data-jt='pelo,3'].on").count() == 2)
        b.close()
    # en la sala: se ve en la partida, también quien no ha elegido nunca
    for eli in (False, True):
        b, page, pin, S = abre(p, False, tag, "basket", "ffa", 1, 0, (("#suMin", "2"),)); A = S[0]; A.wait_for_selector(".jtono", timeout=15000); on = "[...document.querySelectorAll('.jtono button.on')].map(b=>+b.dataset.jt.split(',')[1])"
        if eli: A.click("[data-jt='piel,1']"); A.wait_for_timeout(400); A.click("[data-jt='pelo,4']"); A.wait_for_timeout(400)
        az = A.evaluate(on); page.click("#hStart"); libre(A, 25000); tira(A, "tiro"); libre(A); page.wait_for_timeout(600); j = marc(page, pin)["Ana"].get("pj") or {}
        ok(tag + (" en clase lleva lo elegido" if eli else " quien no elige nunca lleva el mismo que se le enseñó en la sala"), [j.get("piel"), j.get("pelo")] == az and (not eli or az == [1, 4]), (az, j)); b.close()

# ---------- 2 y 3 · Relaciona
def hasta_relaciona(A, secs=45):      # las preguntas propias de los sets entran también: se contestan hasta que toque Relaciona
    t0 = time.time()
    while time.time() - t0 < secs and not A.locator(".mt .mtl:visible").count(): contesta(A, True, "#qBox"); A.wait_for_timeout(300)
    A.wait_for_selector(".mt .mtl:visible", timeout=5000)
def e_relaciona(p, tag):
    global TYPES
    T0 = TYPES; med = {}
    try:
        TYPES = ["match"]
        for g, mod in (("gol", "ffa"), ("basket", "ffa"), ("classic", "ffa")):
            b, page, pin, S = abre(p, False, tag, g, mod, 1 if g != "classic" else 2, 0, (("#suMin", "2"),) if g != "classic" else ("[data-rit=time]",)); A = S[0]; A.set_viewport_size({"width": 1366, "height": 768}); page.click("#hStart"); A.wait_for_timeout(1000); hasta_relaciona(A); A.wait_for_timeout(500)
            med[g] = A.evaluate("(()=>{const R=[...document.querySelectorAll('.mtl,.mtr')].map(e=>e.getBoundingClientRect());return [Math.round(Math.max(...R.map(r=>r.height))),Math.round(Math.max(...R.map(r=>r.bottom))),innerHeight]})()")
            if g == "gol":
                L, R = A.locator(".mtl:not(.ok)"), A.locator(".mtr:not(.ok)"); L.first.click(); A.wait_for_timeout(150); i1 = [L.first.evaluate("e=>e.classList.contains('sel')"), L.first.evaluate(VERDE)]; L.first.click(); A.wait_for_timeout(150); R.first.click(); A.wait_for_timeout(150); i2 = [R.first.evaluate("e=>e.classList.contains('sel')"), R.first.evaluate(VERDE), R.first.evaluate("e=>getComputedStyle(e,'::after').content")]
                ok(tag + " el cartel elegido se pone verde, en la izquierda y en la derecha", i1 == [True, True] and i2[:2] == [True, True] and "✓" in i2[2], (i1, i2)); n = R.first.get_attribute("data-r"); A.click(f".mtl[data-l='{n}']"); A.wait_for_timeout(500); ok(tag + " y empezando por la derecha también hace pareja", A.locator(f".mtl[data-l='{n}'].ok").count() == 1)
                ok(tag + " el texto dice que se puede empezar por cualquier lado", "lado que quieras" in A.inner_text("#qBox"), A.inner_text("#qBox")[:200])
            b.close()
    finally: TYPES = T0
    ok(tag + " en ⚽ y 🏀 los carteles miden como en los demás juegos y caben sin bajar", all(abs(med[g][0] - med["classic"][0]) <= 12 and med[g][1] <= med[g][2] for g in ("gol", "basket")), med)

# ---------- 4 · la máquina de los penaltis
def e_penaltis(p, tag):
    b, ctx = newctx(p, True); page = newpage(ctx, tag); page.set_viewport_size({"width": 390, "height": 780}); login(page); solo_(page, "futbol"); page.click("[data-sol='3']"); page.wait_for_timeout(400); page.click("[data-jt='piel,5']"); page.wait_for_timeout(500); page.click("#soGo"); av = []; tir = 0; t0 = time.time()
    while time.time() - t0 < 200:
        if ver(page, "[data-z='2']"):
            n0 = ver(page, ".arnota")
            try: page.click("[data-z='2']", timeout=1500); page.wait_for_timeout(260); page.click("[data-go]", timeout=1500); av.append(n0); tir += 1
            except Exception: pass      # la diana se ha ido justo antes de tocarla: se mira otra vez
        elif ver(page, ".arpan [data-l='1']"): page.wait_for_timeout(260); page.click(".arpan [data-l='1']")
        elif ver(page, "[data-jq='2']"): break
        else: contesta(page, True, "#hwBox")
        page.wait_for_timeout(120)
    m = page.evaluate("JSON.parse(localStorage.getItem('vdmPenMem')||'null')"); ok(tag + " recuerda adónde tiras y adónde te lanzas", m and m["z"][1] == tir >= 2 and m["z"][0] == m["z"][2] == 0 and m["p"][1] >= 1, (m, tir)); ok(tag + " y avisa cuando ya te conoce, no antes", av and av[0] == 0 and av[-1] == 1, av)
    page.wait_for_timeout(1500); c = page.evaluate("(()=>{const k=document.querySelector('.tndfin canvas');if(!k)return null;const d=k.getContext('2d').getImageData(0,0,k.width,k.height).data;let o=0,c=0;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];if(r>70&&r<130&&g>35&&g<80&&b>15&&b<55)o++;if(r>225&&g>180&&g<215&&b>140&&b<185)c++}return [o,c]})()"); ok(tag + " en el dibujo final sale tu jugador, no otro", c and c[0] > c[1], c); b.close()

# ---------- 5, 6 y 7 · 🏀
def e_basket(p, tag):
    b, ctx = newctx(p, False); page = newpage(ctx, tag); login(page); page.set_viewport_size({"width": 1366, "height": 768})
    r = page.evaluate("""async()=>{await (window.VDC||window.VDM).jugadas('basket'); await BASK.carga({ruta:'img/bask/'}); const d=document.createElement('div'); d.style.cssText='position:fixed;left:0;top:0;z-index:99999;width:1366px;height:700px'; document.body.append(d);
      const e=BASK.escena(d,{t:k=>'',son(){},quieto:()=>false}), cv=d.querySelector('canvas'), P=CanvasRenderingContext2D.prototype, f0=P.drawImage, out=[]; let Y=null; P.drawImage=function(im,...a){ if(im&&/balon/.test(im.src||'')&&a.length===8) Y=[Math.round(a[4]+a[6]/2),Math.round(a[5]+a[7]/2)]; return f0.call(this,im,...a) };
      const yo={nombre:'ANA',sexo:'chica',c1:'#D92D3A',c2:'#14213D',piel:'#F3C9A0',pelo:'#5A3520',dorsal:7};
      for(const az of [.05,.3,.5,.7,.95]){ const T=[]; let on=true; const iv=setInterval(()=>{ if(Y) T.push(Y.slice()) },100); await e.hace({tipo:'fallo',pts:0,yo,azar:az}); clearInterval(iv); const u=T.slice(-6); out.push([az, Math.max(...u.map(y=>y[1]))-Math.min(...u.map(y=>y[1])), u[u.length-1]]) }
      P.drawImage=f0; const x=[cv.width,cv.height,getComputedStyle(cv).imageRendering]; e.fin&&e.fin(); d.remove(); return {out,x}}""")
    par = [x for x in r["out"] if x[1] <= 6 and 560 < x[2][1] < 720]; ok(tag + " al fallar, el balón nunca se queda parado en el aro (los cinco finales)", len(r["out"]) == 5 and not par, r["out"]); ok(tag + " se dibuja a la resolución de la pantalla, no a trozos", r["x"][0] >= 1360 and r["x"][2] != "pixelated", r["x"]); b.close()
    for g in ("basket", "gol"):
        b, page, pin, S = abre(p, False, tag, g, "ffa", 1, 0, (("#suMin", "3"),)); A = S[0]; page.click("#hStart"); libre(A, 30000); v = {}
        for bien in (True, False):
            if g == "gol": chuta(A, "derecha" if bien else "encontra", bien, .99)
            else: tira(A, "tiro", bien)
            f = ver(A, ".jgveo"); A.wait_for_function(CINE, timeout=15000); A.wait_for_timeout(500); v[bien] = (f, A.inner_text(".jgveo") if ver(A, ".jgveo") else "", color(A, ".jgveo")); libre(A); v[bien] += (ver(A, ".jgveo"),)
        ok(f"{tag} {g}: durante la jugada se lee «Has acertado» en verde o «Has fallado» en rojo, y al volver a preguntar se quita", v[True][0] == 0 and "Has acertado" in v[True][1] and "Has fallado" in v[False][1] and v[True][2] != v[False][2] and v[True][3] == v[False][3] == 0, v)
        b.close()

# ---------- final, como Blooket y Formative
def e_final(p, tag):
    for g, extra in (("classic", ("[data-rit=time]",)), ("basket", (("#suMin", "2"),))):
        b, page, pin, S = abre(p, False, tag, g, "ffa", 3, 0, extra); page.click("#hStart"); [libre(x, 25000) for x in S] if g == "basket" else page.wait_for_timeout(4500); t0 = time.time(); n = [0] * 3; pr = (lambda k: True, lambda k: k % 2 == 0, lambda k: False)
        while time.time() - t0 < 80 and min(n) < 3:
            for i, x in enumerate(S):
                if n[i] < 4 and cur(x) and contesta(x, pr[i](n[i]), "#qBox"): n[i] += 1
            page.wait_for_timeout(80)
        if g == "basket": page.locator("#jgEnd").click()
        else: page.locator("#sHost button", has_text=re.compile("Terminar")).first.click(); page.wait_for_timeout(300)      # se corta con jugadas a medias
        if ver(page, "#mOk"): page.click("#mOk")
        page.wait_for_selector("#rsGo:visible, [data-jq='2']:visible", timeout=30000); page.wait_for_timeout(700); aciertos(page); page.wait_for_timeout(300); F = page.locator("[data-sqa]:visible"); tx = [x.inner_text() for x in F.all()]; big = page.inner_text(".sqani:visible, .jqan:visible").strip()
        ok(f"{tag} {g}: cada alumno con su anillo y su barra con los ✔ y ✘ dentro", F.count() == 3 and page.locator("[data-sqa] .sqar:visible").count() == 3 and any("✔" in x and "✘" in x for x in tx) and page.evaluate("[...document.querySelectorAll('[data-sqa] .sqb i')].every(i=>i.scrollWidth<=i.clientWidth+1)"), tx)
        c100 = page.evaluate("[...document.querySelectorAll('.sqar b,.sqani b,.jqan b')].filter(b=>b.offsetParent).map(b=>[b.textContent,b.getBoundingClientRect().width,b.parentElement.getBoundingClientRect().width*.78])"); ok(f"{tag} {g}: el % cabe dentro del anillo, también el 100 %", all(x[1] <= x[2] for x in c100) and any("100" in x[0] for x in c100), c100)
        F.nth(1).click(); page.wait_for_selector("#rsAl .infbig"); nom = page.inner_text("#rsAl .infbig"); ok(f"{tag} {g}: tocar a un alumno abre su ventana, con su puesto y el mismo %", nom.split("%")[0].strip() in tx[1].replace("\n", " ") and "2.º" in page.inner_text("#rsAl .rsah") and page.locator("#rsAl .infit").count() >= 3, (nom, tx[1])); page.locator("#mbox [data-close]").first.click(); page.wait_for_timeout(200)
        page.click("#rInf"); page.click("#infBox [data-inft=tab]"); page.wait_for_selector("#infBox .infmed"); md = [x.inner_text() for x in page.locator("#infBox .infmed td").all()]; al = page.evaluate("(()=>{const r=document.querySelector('#infBox .infc').getBoundingClientRect();return [r.width,r.height]})()"); ok(f"{tag} {g}: la tabla del informe: primero la fila de la media, casillas grandes", md[0] == "Media" and md[1].replace(" ", "") == big.replace(" ", "") and al[0] >= 60 and al[1] >= 44, (md[:4], big, al))
        page.click("[data-inft=res]"); page.wait_for_timeout(300); ok(f"{tag} {g}: el resumen dice el mismo % que el final, con los avatares", page.inner_text("#infBox .infbig b").replace(" ", "") == big.replace(" ", "") and page.locator("#infBox .infrank img.av").count() == 3, (page.inner_text("#infBox .infbig b"), big)); page.click("#infX")
        F.nth(0).focus(); page.keyboard.press("Enter"); page.wait_for_timeout(300); ok(f"{tag} {g}: también con el teclado", ver(page, "#rsAl .infbig") == 1); b.close()

# ---------- v0.46-b5 · «Repetir» y «Más lento», y pistas que escriben (Alejandro, 29/12/2026)
VOZ = """()=>{window.__V=[];const S=window.SpeechSynthesisUtterance;speechSynthesis.speak=u=>{if(String(u.text).trim())window.__V.push([u.text,+u.rate.toFixed(2)])}}"""
def e_audio(p, tag):
    global TYPES
    T0 = TYPES; mal = []; vis = "(s)=>{const e=document.querySelector(s);if(!e)return 0;const r=e.getBoundingClientRect(),q=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e===q||e.contains(q)?Math.round(Math.min(r.width,r.height)):0}"
    try:
        for ty in ("dict", "escucha", "repetir"):
            TYPES = [ty]
            for g, extra, w in (("classic", ("[data-rit=time]",), 390), ("gol", (("#suMin", "2"),), 360), ("classic", ("[data-rit=time]",), 1366)):
                b, page, pin, S = abre(p, False, tag, g, "ffa", 1, 0, extra); A = S[0]; A.set_viewport_size({"width": w, "height": 768 if w > 700 else 740}); A.evaluate(VOZ); page.click("#hStart"); r, le = ("#gSpk", "#gLento") if ty != "escucha" else ("[data-vqplay]", "[data-vqslow]")
                sale = 0; t0 = time.time()
                while time.time() - t0 < 60:
                    if A.locator(r + ":visible").count(): sale = 1; break
                    if cur(A): contesta(A, True, "#qBox")
                    A.wait_for_timeout(120)
                if not sale: mal.append((ty, g, w, "no sale")); b.close(); continue
                A.wait_for_timeout(700); a0 = A.evaluate("__V.length"); tx = (A.inner_text(r).strip(), A.inner_text(le).strip()); A.click(r); A.click(le); A.wait_for_timeout(200); V = A.evaluate("__V.slice(%d)" % a0)
                if "Repetir" not in tx[0] or "Más lento" not in tx[1] or min(A.evaluate(vis, r), A.evaluate(vis, le)) < 36 or len(V) != 2 or V[0][0] != V[1][0] or V[1][1] >= V[0][1] - .1 or A.evaluate("document.documentElement.scrollWidth-innerWidth") > 1: mal.append((ty, g, w, tx, V, A.evaluate(vis, r), A.evaluate(vis, le)))
                b.close()
    finally: TYPES = T0
    ok(tag + " dictado, oye y elige, y escucha y repite: «Repetir» y «Más lento», a la vista, y el segundo suena más despacio", not mal, mal)

def e_pistas(p, tag):
    global TYPES
    T0 = TYPES; TYPES = ["dict"]
    try:
        for modo in ("falta", "entera"):
            b, page, pin, S = abre(p, True, tag, "classic", "ffa", 1, 0, ("[data-rit=time]",)); A = S[0]; page.click("#hStart"); t0 = time.time()
            while time.time() - t0 < 60 and not A.locator("#gHint:visible").count():
                if cur(A): contesta(A, True, "#qBox")
                A.wait_for_timeout(120)
            pal = A.evaluate("GM._ps().g.qs[GM._ps().k].a") if A.evaluate("!!(GM._ps().g&&GM._ps().g.qs)") else cur(A)["a"]; A.click("#gHint"); A.wait_for_timeout(250); A.click("#gHint"); A.wait_for_timeout(350); v0 = A.input_value("#gIn"); mk = A.inner_text(".mask").replace("\n", ""); car = A.evaluate("[document.activeElement.id,gIn.selectionStart]")
            ok(f"{tag} {modo}: la pista escribe sus letras en la casilla, y el cursor queda detrás", v0 == pal[:2] and mk.startswith(pal[:2]) and car == ["gIn", 2], (pal, v0, mk, car))
            if modo == "falta": A.keyboard.type(pal[2:])
            else: A.fill("#gIn", pal)
            A.keyboard.press("Enter"); A.wait_for_timeout(900); r = page.evaluate(f"(()=>{{const o=Object.values((JSON.parse(localStorage.getItem('vdmDemoDB')||'{{}}')||{{}}))[0];return 1}})()"); st = A.evaluate("GM._ps().st.ans"); ok(f"{tag} {modo}: se manda la palabra entera", st == pal, (st, pal)); b.close()
    finally: TYPES = T0

if __name__ == "__main__":
    cual = sys.argv[1] if len(sys.argv) > 1 else "all"
    with sync_playwright() as p:
        for k, f in {"piel": lambda: e_piel(p, "piel"), "relaciona": lambda: e_relaciona(p, "relaciona"), "penaltis": lambda: e_penaltis(p, "penaltis"), "basket": lambda: e_basket(p, "jugada"), "final": lambda: e_final(p, "final"), "audio": lambda: e_audio(p, "audio"), "pistas": lambda: e_pistas(p, "pistas")}.items():
            if cual in ("all", k):
                t0 = time.time()
                try: f()
                except Exception as e: ok(k + " sin excepciones", False, str(e)[:900])
                print(f"   {k}: {time.time() - t0:.0f} s", flush=True)
    malos = [x for x in errs if "favicon" not in str(x)]; ok("sin errores de JavaScript", not malos, malos[:4]); n = sum(1 for r in res if r[1]); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
