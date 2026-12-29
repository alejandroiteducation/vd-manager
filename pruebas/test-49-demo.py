"""Pruebas de la v0.46-b5: el final como en Blooket y Formative (Alejandro, 29/12/2026, con sus capturas).
A ritmo dirigido: «Respuestas» con la barra partida en una columna por pregunta y la media arriba · panel de una respuesta con comentario · le llega a la pantalla del alumno y, con cuenta, a su perfil
B contrarreloj: cada barra con sus respuestas en orden · ventana del alumno con anillo, totales, respuestas, descargar y borrar · al recargar sigue igual · Historial
C partido de dos: también hay respuestas de cada uno
Uso: python3 test-49-demo.py [dirigido|contrarreloj|partido|movil|all]
Necesita las otras pruebas en la misma carpeta y la copia DEMO en http://localhost:8765/ (ci.sh la prepara)."""
import sys, os, json, time, re
_d = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _d)
exec(compile(open(os.path.join(_d, "test-48-demo.py"), encoding="utf8").read().split('\nif __name__ == "__main__":')[0], os.path.join(_d, "test-48-demo.py"), "exec"))
FOTO = os.environ.get("FOTO")      # carpeta donde dejar capturas
def foto(pg, n):
    if FOTO: pg.screenshot(path=f"{FOTO}/{n}.png")
def trozos(page, uid): return page.evaluate("(u)=>[...document.querySelectorAll(`#rv_rsp [data-rz^=\"${u}|\"]`)].map(b=>[b.classList.contains('v')?'v':b.classList.contains('r')?'r':'g',b.classList.contains('com')])", uid)
def uids(page, pin): return {v["name"]: k for k, v in room(page, pin)["players"].items()}
def ancho(pg): return pg.evaluate("document.documentElement.scrollWidth-innerWidth")
def cuenta(page, uid, sid):      # un alumno de este profesor con cuenta: su cuenta de acceso va en students/{sid}/au
    page.evaluate("([u,s])=>{const d=JSON.parse(localStorage.getItem('vdmDemoDB'));d.students=d.students||{};d.students[s]=Object.assign({u:s,v:1,grp:'g1'},d.students[s],{t:VDM.user.uid,au:{[u]:true}});localStorage.setItem('vdmDemoDB',JSON.stringify(d));}", [uid, sid])
XL = [x for x in (os.path.join(_d, "node_modules/xlsx/dist/xlsx.full.min.js"), "/tmp/xl/package/dist/xlsx.full.min.js") if os.path.exists(x)]      # la librería del Excel, si está en el ordenador (las pruebas no salen a internet)
def sala(page): page.reload(); page.wait_for_timeout(1500); page.evaluate("GM.showHost()"); page.wait_for_timeout(600)      # el profesor recarga y vuelve a la partida
def final2(page):
    page.wait_for_selector("#rsGo:visible, [data-jq='2']:visible", timeout=30000); page.wait_for_timeout(500); aciertos(page); page.wait_for_timeout(300)

def e_dirigido(p, tag, w=1366):
    b, page, pin, S = abre(p, w < 700, tag, "classic", "ffa", 3, 1, ("[data-rit=dir]", ("#suN", "5"))); page.set_viewport_size({"width": w, "height": 768 if w > 700 else 780}); U = uids(page, pin); cuenta(page, U["Ana"], "s0"); sala(page)
    page.click("#hStart"); juega(page, pin, S, [lambda k: True, lambda k: k % 2 == 0, lambda k: k == 1], 90, lambda: "ver resultados" in page.locator("#dBtns").inner_text()); page.locator("#dBtns .btn.acc").first.click(); final2(page); foto(page, tag + "1")
    ok(f"{tag} el final empieza por el resumen (anillo y barras) y al lado está «Respuestas»", ver(page, "#rv_res") == 1 and ver(page, "#rv_rsp") == 0 and page.locator("[data-rv]").count() == 2 and page.locator("#rv_res [data-sqa]").count() == 3)
    page.click("[data-rv=rsp]"); page.wait_for_timeout(300); foto(page, tag + "2"); R = {n: "".join(x[0] for x in trozos(page, u)) for n, u in U.items()}
    ok(f"{tag} la barra de cada alumno está partida: un trozo por pregunta, verde o rojo, en orden", R == {"Ana": "vvvvv", "Berta": "vrvrv", "Carl": "rvrrr"}, R)
    md = [x.inner_text().replace("\n", " ") for x in page.locator("#rv_rsp .rsm").all()]; ok(f"{tag} encima, la media de cada pregunta", md == ["1 67%", "2 67%", "3 67%", "4 33%", "5 67%"], md)
    if w > 900:
        x = page.evaluate("(()=>{const r=(s)=>[...document.querySelectorAll(s)].map(e=>Math.round(e.getBoundingClientRect().left));return [r('#rv_rsp .rsm'),...[...document.querySelectorAll('#rv_rsp .rsf:not(.med) .rsb')].map(f=>[...f.children].map(e=>Math.round(e.getBoundingClientRect().left)))]})()"); ok(f"{tag} las casillas caen debajo de su pregunta", all(f == x[0] for f in x[1:]), x)
    ok(f"{tag} no se sale por los lados", ancho(page) <= 1, ancho(page)); md = [x for x in page.evaluate(MEDIDAS, "#rv_rsp") if "infMf" not in x]; ok(f"{tag} medidas y contraste", not md, md[:5])      # la casilla de marcar se toca por su texto
    z = page.locator(f"#rv_rsp [data-rz^='{U['Berta']}|']"); z.nth(1).click(); page.wait_for_selector("#rsPan"); page.wait_for_timeout(200); g = room_game(page, pin); q = g["qs"][1]; tx = page.inner_text("#rsPan"); foto(page, tag + "3")
    resp = [v for v in room(page, pin)["ans"][U["Berta"]].values() if v.get("k") == 1][0]
    ok(f"{tag} al tocar un trozo: la pregunta, lo que puso, la correcta y el sitio para el comentario", "Pregunta 2" in tx and "Berta" in tx and str(resp["g"]) in tx and "Solución" in tx and page.locator("#rsPan .rsr.r").count() == 1 and page.locator("#rsPan .rsr.v").count() == 1 and page.locator("#rsTx").count() == 1 and "sin cuenta" in tx, (tx, resp))
    ok(f"{tag} panel: medidas y contraste", page.evaluate(MEDIDAS, "#rsPan") == [], page.evaluate(MEDIDAS, "#rsPan")[:5])
    page.click("[data-rsfr='2']"); page.fill("#rsTx", page.input_value("#rsTx") + " Repasa los animales <b>x</b>"); page.click("#rsEn"); page.wait_for_timeout(700)
    ok(f"{tag} se guarda y el trozo queda marcado", trozos(page, U["Berta"])[1] == ["r", True] and "Comentario enviado" in page.inner_text("#rsPan"), trozos(page, U["Berta"])); tid = page.evaluate("VDM.user.uid"); gx = db(page)["teachers"][tid]["gamesx"][g["id"]]
    ok(f"{tag} el comentario está en el informe de la partida", gx["a"][U["Berta"]]["r"][1]["com"]["t"].startswith("¡Casi!"), gx["a"][U["Berta"]]["r"][1])
    S[1].wait_for_selector("#cmBot", timeout=5000); foto(S[1], tag + "4"); ok(f"{tag} al alumno le sale el aviso, y a los demás no", "1" in S[1].inner_text("#cmBot") and not S[0].locator("#cmBot").count() and not S[2].locator("#cmBot").count(), S[1].inner_text("#cmBot"))
    S[1].click("#cmBot"); S[1].wait_for_selector("#mbox .rscv"); t1 = S[1].inner_text("#mbox"); foto(S[1], tag + "5"); ok(f"{tag} lo abre y lee su comentario, con la pregunta, lo suyo y lo correcto", "¡Casi! Repasa los animales <b>x</b>" in t1 and str(resp["g"]) in t1 and "Solución" in t1, t1); S[1].locator("#mbox [data-close]").last.click(); S[1].wait_for_timeout(200); ok(f"{tag} después de leerlo, el botón ya no avisa", "nuevo" not in S[1].locator("#cmBot").get_attribute("class"))
    page.keyboard.press("Escape"); page.wait_for_timeout(200); ok(f"{tag} Esc cierra el panel", not page.locator("#rsPan").count())
    page.locator(f"#rv_rsp [data-rz^='{U['Ana']}|']").nth(0).click(); page.wait_for_timeout(200); t0 = page.inner_text("#rsPan"); ok(f"{tag} con cuenta: se dice que también lo verá en su perfil", "en su perfil" in t0, t0); page.fill("#rsTx", "¡Muy bien!"); page.click("#rsEn"); page.wait_for_timeout(700); gc = db(page)["students"]["s0"].get("gc") or {}
    ok(f"{tag} con cuenta: queda guardado en su ficha", list(gc) == [g["id"] + "_0"] and gc[g["id"] + "_0"]["t"] == "¡Muy bien!" and gc[g["id"] + "_0"]["ok"] is True, gc)
    page.click("[data-pq='1']"); page.wait_for_timeout(150); a1 = page.inner_text("#rsPanT"); page.click("[data-pa='1']"); page.wait_for_timeout(150); a2 = page.inner_text("#rsPan .rsnav.al"); ok(f"{tag} con las flechas se pasa de pregunta y de alumno", a1 == "Pregunta 2" and "Berta" in a2 and page.inner_text("#rsPanT") == "Pregunta 2" and page.input_value("#rsTx").startswith("¡Casi!"), (a1, a2))
    page.click("#rsBo"); page.wait_for_timeout(600); S[1].wait_for_timeout(300); ok(f"{tag} se puede borrar el comentario, y al alumno le desaparece", trozos(page, U["Berta"])[1] == ["r", False] and not S[1].locator("#cmBot").count()); page.click("#rsPanX")
    # el perfil del alumno con cuenta
    al = newpage(page.context, tag + "P"); al.set_viewport_size({"width": 390, "height": 780}); al.goto(URL); al.wait_for_timeout(500); al.evaluate("""(u)=>{const d=JSON.parse(localStorage.getItem('vdmDemoDB'));d.uidmap=d.uidmap||{};d.uidmap['acc-ana']={sid:'s0',v:1,t:u};localStorage.setItem('vdmDemoDB',JSON.stringify(d));sessionStorage.setItem('vdmDemoUser',JSON.stringify({uid:'acc-ana',name:'',anon:true,stu:true}))}""", tid); al.reload(); al.wait_for_timeout(1500)
    if not ver(al, "#sMe"): al.evaluate("STUD.openMe()"); al.wait_for_timeout(600)
    s1 = al.inner_text("#meGc summary") if al.locator("#meGc").count() else ""; ok(f"{tag} perfil del alumno: «Comentarios de tu profe (1)» y avisa de que es nuevo", "Comentarios de tu profe (1)" in s1 and "1 nuevo" in s1, s1)
    if s1: al.click("#meGc summary"); al.wait_for_timeout(300); foto(al, tag + "6"); ok(f"{tag} al abrirlo se lee, y no se sale", "¡Muy bien!" in al.inner_text("#meGc") and ancho(al) <= 1 and al.locator("#meGc .chip").count() == 0)
    b.close()

def e_contrarreloj(p, tag, w=1366):
    b, page, pin, S = abre(p, w < 700, tag, "classic", "ffa", 3, 0, ("[data-rit=time]",)); page.set_viewport_size({"width": w, "height": 768 if w > 700 else 780}); page.click("#hStart"); page.wait_for_timeout(4500); t0 = time.time(); n = [0] * 3; pr = (lambda k: True, lambda k: k % 3 != 1, lambda k: False); tope = (9, 6, 3)
    while time.time() - t0 < 110 and any(n[i] < tope[i] for i in range(3)):
        for i, x in enumerate(S):
            if n[i] < tope[i] and cur(x) and contesta(x, pr[i](n[i]), "#qBox"): n[i] += 1
        page.wait_for_timeout(80)
    page.wait_for_timeout(500); page.locator("#sHost button", has_text=re.compile("Terminar")).first.click(); page.wait_for_timeout(300)
    if ver(page, "#mOk"): page.click("#mOk")
    final2(page); U = uids(page, pin); page.click("[data-rv=rsp]"); page.wait_for_timeout(300); foto(page, tag + "1"); A = room(page, pin)["ans"]
    ok(f"{tag} cada barra lleva las respuestas de ese alumno, en su orden", all([x[0] for x in trozos(page, U[k])] == ["v" if A[U[k]][j]["ok"] else "r" for j in sorted(A[U[k]])] for k in U), {k: trozos(page, U[k]) for k in U}); ok(f"{tag} no se sale por los lados", ancho(page) <= 1, ancho(page))
    page.locator(f"#rv_rsp [data-infu='{U['Berta']}']").click(); page.wait_for_selector("#rsAl .infbig"); page.wait_for_timeout(300); foto(page, tag + "2"); tx = page.inner_text("#rsAl"); c = sum(1 for v in A[U["Berta"]].values() if v["ok"]); m = len(A[U["Berta"]])
    ok(f"{tag} al tocar a un alumno: su nombre, puesto, anillo, ✔, ✘, total y tiempo", "Berta" in tx and "2.º puesto" in tx and f"{round(100 * c / m)} %" in tx and f"✔ {c}" in tx and f"✘ {m - c}" in tx and f"📝 {m}" in tx and page.locator("#rsAl .infit").count() == m, tx[:400])
    ok(f"{tag} ventana: medidas y contraste", page.evaluate(MEDIDAS, "#rsAl") == [], page.evaluate(MEDIDAS, "#rsAl")[:5])
    page.select_option("#rsOrd", "f"); page.wait_for_timeout(200); ok(f"{tag} «Primero los fallos»", page.locator("#rsAl .infit").first.get_attribute("class").split()[-1] == "r")
    page.locator("#rsAl [data-rsco]").first.click(); page.wait_for_selector("#rsPan"); page.fill("#rsTx", "Mira la tilde."); page.click("#rsEn"); page.wait_for_timeout(600); page.keyboard.press("Escape"); page.wait_for_timeout(200); ok(f"{tag} desde la ventana también se comenta, y se ve en su lista (Esc solo cierra el panel)", ver(page, "#rsAl .infbig") == 1 and "Mira la tilde." in page.inner_text("#rsAl") and not page.locator("#rsPan").count())
    if XL: page.route("**/npm/xlsx@*/**", lambda r: r.fulfill(path=XL[0], content_type="application/javascript"))
    with page.expect_download(timeout=20000) as d: page.click("#rsBaja")
    f = d.value.suggested_filename; ruta = f"/tmp/t49-{tag}-{f}"; d.value.save_as(ruta); fil = []
    if f.endswith(".xlsx"):
        import openpyxl; wb = openpyxl.load_workbook(ruta); fil = [[c.value for c in r] for r in wb["Respuestas"].iter_rows()]
    ok(f"{tag} descargar: un Excel solo con sus respuestas y el comentario", "Berta" in f and (not fil or (len(fil) == m + 1 and any(r[-1] == "Mira la tilde." for r in fil))), (f, fil[:3]))
    page.click("#rsDel"); page.wait_for_selector(".slpanel.conf"); foto(page, tag + "3"); page.click(".slpanel.conf [data-n]"); page.wait_for_timeout(200); ok(f"{tag} borrar pregunta antes, y si se cancela no pasa nada", ver(page, "#rsAl .infbig") == 1)
    page.click("#rsDel"); page.click(".slpanel.conf [data-s]"); page.wait_for_timeout(900); foto(page, tag + "4"); g = room_game(page, pin); T = db(page)["teachers"][page.evaluate("VDM.user.uid")]; gx = T["gamesx"][g["id"]]; rec = T["games"][g["id"]]
    ok(f"{tag} borrado: fuera del final, en la misma pantalla, y del informe guardado", ver(page, "#rv_rsp") == 1 and page.locator("#rv_rsp [data-infu]").count() == 2 and U["Berta"] not in gx["a"] and [x["n"] for x in rec["rank"]] == ["Ana", "Carl"] and [x["pos"] for x in rec["rank"]] == [1, 2] and rec["sum"]["np"] == 2, (rec["rank"], rec["sum"]))
    page.click("[data-rv=res]"); page.wait_for_timeout(200); ok(f"{tag} el resumen tampoco lo cuenta", page.locator("#rv_res [data-sqa]").count() == 2 and page.inner_text("#rv_res .sqani, #rv_res .jqan").replace(" ", "").strip() == f"{rec['sum']['pct']}%", page.inner_text("#rv_res")[:80])
    page.click("[data-rv=rsp]"); z = page.locator(f"#rv_rsp [data-rz^='{U['Carl']}|']"); z.nth(2).click(); page.fill("#rsTx", "¡Casi!"); page.click("#rsEn"); page.wait_for_timeout(500); page.click("#rsPanX"); sala(page); final2(page); page.wait_for_timeout(600); page.click("[data-rv=rsp]"); page.wait_for_timeout(300)
    ok(f"{tag} al recargar siguen el comentario y el borrado", page.locator("#rv_rsp [data-infu]").count() == 2 and trozos(page, U["Carl"])[2] == ["r", True], trozos(page, U["Carl"]))
    page.click("#rInf"); page.wait_for_selector("#infBox [data-inft=rsp]"); page.click("#infBox [data-inft=rsp]"); page.wait_for_timeout(200); n1 = page.locator("#infBox [data-rz]").count(); page.click("#infBox [data-inft=tab]"); page.wait_for_timeout(200); ok(f"{tag} en el informe están «Respuestas» y la tabla por preguntas", n1 == len(A[U["Ana"]]) + len(A[U["Carl"]]) and page.locator("#infBox .infqh").count() > 0, n1)
    page.locator("#infBox [data-infc]:not(.g)").first.click(); page.wait_for_selector("#rsPan"); page.keyboard.press("Escape"); page.wait_for_timeout(150); ok(f"{tag} Esc cierra el panel y no el informe", page.locator("#infBox").count() == 1 and not page.locator("#rsPan").count())
    page.click("#infDel"); page.click(".slpanel.conf [data-s]"); page.wait_for_timeout(700); T = db(page)["teachers"][page.evaluate("VDM.user.uid")]; ok(f"{tag} «Borrar la partida» la quita del Historial", g["id"] not in (T.get("games") or {}) and g["id"] not in (T.get("gamesx") or {}) and not page.locator("#infBox").count())
    page.locator("#rv_rsp [data-rz]").first.click(); page.fill("#rsTx", "Hola"); page.click("#rsEn"); page.wait_for_timeout(400); T = db(page)["teachers"][page.evaluate("VDM.user.uid")]; ok(f"{tag} con la partida borrada no se guardan comentarios sueltos", g["id"] not in (T.get("gamesx") or {})); b.close()

def e_partido(p, tag, w=1366):
    for g in ("classic", "futbol"):
        b, page, pin, S = abre(p, True, tag, g, "duel", 2, 0); page.set_viewport_size({"width": w, "height": 768}); page.click("#hStart"); juega(page, pin, S, [lambda k: True, lambda k: k % 2 == 0], 40)
        if room_game(page, pin)["st"] != "end":
            page.locator("#sHost button", has_text=re.compile("Terminar")).first.click(); page.wait_for_timeout(300)
            if ver(page, "#mOk"): page.click("#mOk")
        final2(page); U = uids(page, pin); foto(page, f"{tag}{g}1"); page.click("[data-rv=rsp]"); page.wait_for_timeout(300); foto(page, f"{tag}{g}2"); Z = {k: "".join(x[0] for x in trozos(page, u)) for k, u in U.items()}
        ok(f"{tag} {g}: en los partidos también se ven las respuestas de cada uno", len(Z["Ana"]) >= 2 and set(Z["Ana"]) == {"v"} and "r" in Z["Berta"], Z)
        page.locator(f"#rv_rsp [data-rz^='{U['Berta']}|'].r").first.click(); page.wait_for_selector("#rsPan"); page.fill("#rsTx", "Repasa"); page.click("#rsEn"); page.wait_for_timeout(500); S[1].wait_for_selector("#cmBot", timeout=5000); ok(f"{tag} {g}: y el comentario llega", True)
        T = db(page)["teachers"][page.evaluate("VDM.user.uid")]; rec = list(T["games"].values())[0]; ok(f"{tag} {g}: el resumen guardado cuadra", rec["sum"]["na"] == len(Z["Ana"]) + len(Z["Berta"]) and rec.get("gx") == 1, rec["sum"])
        if g == "classic":      # al cerrar la partida, desde el Historial
            page.click("#rsPanX"); page.click("#rLobby"); page.wait_for_timeout(900); S[1].wait_for_timeout(300); ok(f"{tag} al volver al vestíbulo, el aviso del alumno se va", not S[1].locator("#cmBot").count())
            page.evaluate("()=>{VDM.goEditor();VDM.setMain('games')}"); page.wait_for_timeout(300); page.click("[data-vsub=hist]"); page.locator("[data-hg]").first.click(); page.wait_for_selector("#infBox"); page.click("#infBox [data-inft=rsp]"); page.wait_for_timeout(200); z = page.locator(f"#infBox [data-rz^='{U['Berta']}|'].com"); z.first.click(); page.wait_for_selector("#rsPan"); tx = page.inner_text("#rsPan")
            ok(f"{tag} en el Historial está el comentario, y avisa de que a quien entró sin cuenta ya no le llega", page.input_value("#rsTx") == "Repasa" and "la sala ya está cerrada" in tx, tx)
        b.close()
def e_movil(p, tag): e_dirigido(p, tag + "D", 390); e_contrarreloj(p, tag + "C", 390)

if __name__ == "__main__":
    cual = sys.argv[1] if len(sys.argv) > 1 else "all"
    with sync_playwright() as p:
        for k, f in {"dirigido": lambda: e_dirigido(p, "dirigido"), "contrarreloj": lambda: e_contrarreloj(p, "contrarreloj"), "partido": lambda: e_partido(p, "partido"), "movil": lambda: e_movil(p, "movil")}.items():
            if cual in ("all", k):
                t0 = time.time()
                try: f()
                except Exception as e: ok(k + " sin excepciones", False, str(e)[:900])
                print(f"   {k}: {time.time() - t0:.0f} s", flush=True)
    malos = [x for x in errs if not re.search("favicon|lib xlsx", str(x))]; ok("sin errores de JavaScript", not malos, malos[:4]); n = sum(1 for r in res if r[1]); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
