"""VD Manager · v0.39-b4 «📊 Informe y revisión de partidas» (parte B de §2.48 de fase14.md) · ACEPTACIÓN en el modo demo.   python3 test-14f-b4-demo.py
   A. Classic en ritmo dirigido con 3 móviles (390 px) y 4 preguntas (Ana todo bien · Bea casi todo mal, con «ingles» sin tilde · Cris no contesta una):
      pantalla final «📊 Ver informe» → RESUMEN (% de la clase, ✔, ✘, alumnos, respuestas, tiempo medio; clasificación con % y barra ✔/✘)
      → TABLA alumnos × preguntas (% por pregunta con color verde ≥ 80 · amarillo 60–79 · rojo < 60; casillas verde/rojo/gris; «las más falladas primero»;
      tocar casilla = respuesta, solución, tiempo y tilde; tocar pregunta = respuestas de la clase con las incorrectas agrupadas)
      → FICHA del alumno (su %, ✔, ✘, total, tiempo medio; todas / solo las falladas; por nº o por % de fallos) → ⬇ Excel (3 hojas, se abre con openpyxl).
   B. Datos: teachers/{t}/gamesx/{id} (preguntas + cada respuesta: pregunta, respuesta, ✔/✘, tiempo, intento, tilde) aparte de games/{id} (resumen: sum, gx);
      el Historial abre el mismo informe leyendo gamesx al abrir; borrar la partida borra también su detalle; una partida anterior (sin gamesx) enseña solo el resumen.
   C. Contrarreloj: varias respuestas a la misma pregunta → la casilla es el PRIMER intento y marca «×N».
   D. estonio, axe sin fallos graves, sin errores de página.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, json, os, re, time, types, traceback, glob
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(HERE, "test-14d2-demo.py"), encoding="utf-8").read(); _src = _src[:_src.index("\ndef run():")]
M = types.ModuleType("m14d2"); M.__file__ = os.path.join(HERE, "test-14d2-demo.py"); exec(compile(_src, M.__file__, "exec"), M.__dict__)
H = M.H; T = H.T
URL, vis, gdb, join, uidOf, answer, room = H.URL, H.vis, H.gdb, H.join, H.uidOf, H.answer, H.room
res = []; errs = H.errs
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + ("" if cond or extra == "" else "  · " + str(extra)[:300]))
def write_db(p, fn):
    d = p.evaluate(T.DB); fn(d); p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d)
QS4 = {
  "e1": {"tipo": "elegir", "texto": "¿Qué animal ladra?", "correcta": ["el perro"], "incorrectas": ["el gato", "la vaca"], "pos": 0},
  "v1": {"tipo": "vf", "texto": "El gato ladra", "vf": False, "pos": 1},
  "t1": {"tipo": "traduce", "texto": "inglise keel", "correcta": ["inglés"], "idioma": "es", "idioma_o": "et", "pos": 2},
  "h1": {"tipo": "hueco", "texto": "Yo [tengo] fiebre", "pos": 3}
}
XLSX_LOCAL = [x for x in [os.path.join(HERE, "node_modules/xlsx/dist/xlsx.full.min.js"), "/tmp/xl/package/dist/xlsx.full.min.js"] if os.path.exists(x)]
def xlsx_route(p):
    """⬇ Excel usa SheetJS del CDN (como el resto de la app); las pruebas cortan el CDN: aquí se sirve una copia local si la hay o se deja pasar"""
    def h(r):
        if XLSX_LOCAL: r.fulfill(path=XLSX_LOCAL[0], content_type="application/javascript")
        else: r.continue_()
    p.route("**/npm/xlsx@*/**", h)
def wait_cur(p, pin, st, secs=8):
    for _ in range(int(secs * 5)):
        if (gdb(p, f"rooms/{pin}/game/cur") or {}).get("st") == st: return True
        p.wait_for_timeout(200)
    return False
def ready(s): s.wait_for_selector("#qBox .vqbox, #qBox .opt, #qBox #gIn", timeout=8000)
def mbox(p): return p.inner_text("#mbox") if vis(p, "#modal.on") else ""
def close_modal(p):
    if vis(p, "#modal.on"): p.keyboard.press("Escape"); p.wait_for_timeout(250)

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        ctx = b.new_context(accept_downloads=True)
        p, u = M.teacher(ctx)
        xlsx_route(p)
        def seedx(d):
            Tt = d["teachers"][u]
            Tt["sets"]["s1"].update({"titulo": "Informe", "n": 4, "nx": 4, "nw": 0, "nq": 0})
            Tt["setq"]["s1"] = QS4
            Tt.setdefault("games", {})["old1"] = {"at": 1700000000000, "end": 1700000600000, "title": "Partida antigua", "mod": "ffa", "rit": "time", "group": "7A", "banks": ["Animales"], "nq": 10,
                                                   "rank": [{"n": "Lola", "pos": 1, "s": 900, "c": 9, "w": 1}, {"n": "Pepe", "pos": 2, "s": 500, "c": 5, "w": 5}], "hard": [{"w": "perro", "f": 3, "t": 5}]}
        write_db(p, seedx); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)

        # ---------- A. Classic dirigido ----------
        M.pick_game(p, "classic"); p.wait_for_timeout(300)
        p.click("[data-rit=dir]"); p.wait_for_timeout(200)
        if p.locator("#suAll").count(): p.locator("#suAll").check()
        p.click("[data-ord=set]"); p.wait_for_timeout(150)
        for c in ("#suSpeed", "#suCombo", "#suTroll"):
            if p.locator(c).count() and p.locator(c).is_checked(): p.locator(c).uncheck()
        if p.locator("#suTc").count(): p.check("#suTc")                               # b5: «ingles» sin tilde cuenta como fallo (las tildes cuentan)
        p.locator("#suGo").click(); p.wait_for_timeout(1600)
        pin = room(p); g = gdb(p, f"rooms/{pin}/game") or {}; qs = g.get("qs") or []; gid = g.get("id")
        ok("A0 la partida lleva las 4 preguntas del set en orden", [q.get("qid") for q in qs] == ["e1", "v1", "t1", "h1"], [q.get("qid") for q in qs])
        ana = join(ctx, pin, "Ana", "Ana", 390, 800); bea = join(ctx, pin, "Bea", "Bea", 390, 800); cri = join(ctx, pin, "Cris", "Cris", 390, 800)
        ua, ub, uc = uidOf(ana), uidOf(bea), uidOf(cri)
        p.wait_for_timeout(500); p.click("#hStart"); ana.wait_for_timeout(4200)
        plan = {0: (True, False, True), 1: (True, True, True), 2: (True, "ingles", None), 3: (True, False, False)}
        errA = []
        for k, q in enumerate(qs):
            try:
                for s, how in zip((ana, bea, cri), plan[k]):
                    if how is None: continue
                    ready(s)
                    if isinstance(how, str): s.locator("#qBox [data-vqin2]").fill(how); s.locator("#qBox [data-vqok]").click()
                    else: answer(s, q, how)
                    s.wait_for_timeout(250)
            except Exception as e: errA.append((k, str(e)[:160]))
            if not wait_cur(p, pin, "closed", 3):
                p.locator("#dBtns button", has_text="⏹").first.click(); wait_cur(p, pin, "closed", 5)
            ana.wait_for_timeout(900)
            if k < len(qs) - 1: p.locator("#dBtns button.acc").first.click(); ana.wait_for_timeout(800)
        ok("A1 los tres móviles contestan las 4 preguntas (Cris deja la 3.ª sin contestar)", not errA, errA)
        p.locator("#dBtns button.acc").first.click(); p.wait_for_timeout(2500); solo = vis(p, "#rsPod") and not vis(p, "#rInf"); movil44.aciertos(p)      # v0.46-b3: primero, solo el podio
        ok("A2 pantalla final: primero el podio y, en la segunda, «📊 Ver informe»", solo and vis(p, "#rInf") and "Ver informe" in p.inner_text("#rInf"))
        gx = gdb(p, f"teachers/{u}/gamesx/{gid}") or {}; rec = gdb(p, f"teachers/{u}/games/{gid}") or {}
        # ---------- B. datos ----------
        rr = {uid: (gx.get("a") or {}).get(uid, {}) for uid in (ua, ub, uc)}
        def rlist(uid): x = rr[uid].get("r") or []; return x if isinstance(x, list) else [x[k] for k in sorted(x, key=int)]
        bt = [r for r in rlist(ub) if r.get("k") == 2]
        ok("B1 gamesx/{id}: las 4 preguntas (texto y solución) y las respuestas de cada alumno, aparte de games/", len(gx.get("q") or []) == 4 and (gx.get("q") or [{}])[2].get("s") == "inglés" and all(len(rlist(x)) == 4 for x in (ua, ub, uc)) and "a" not in rec and "q" not in rec, (len(gx.get("q") or []), [len(rlist(x)) for x in (ua, ub, uc)], list(rec.keys())))
        ok("B2 cada respuesta: pregunta, lo que puso, ✔/✘, tiempo e intento; «ingles» con aviso de tilde", bt and bt[0].get("g") == "ingles" and bt[0].get("ok") is False and bt[0].get("tl") is True and bt[0].get("i") == 1 and isinstance(bt[0].get("ms"), (int, float)) and bt[0]["ms"] > 0, bt)
        cn = [r for r in rlist(uc) if r.get("k") == 2]
        ok("B3 la que Cris no contestó queda como «sin responder» (nr)", cn and cn[0].get("nr") is True, cn)
        sm = rec.get("sum") or {}
        ok("B4 games/{id}: resumen de la clase (58 %: 7 de 12, la no contestada cuenta; 7 ✔, 4 ✘, 3 alumnos, 11 respuestas) y gx = 1", sm.get("pct") == 58 and sm.get("c") == 7 and sm.get("w") == 4 and sm.get("np") == 3 and sm.get("na") == 11 and rec.get("gx") == 1, (sm, rec.get("gx")))
        # ---------- A. el informe ----------
        p.click("#rInf"); p.wait_for_selector("#infBox"); p.wait_for_timeout(400)
        tx = p.inner_text("#infBox")
        ok("A3 RESUMEN: % de la clase, ✔ 7, ✘ 4, 3 alumnos, 11 respuestas y tiempo medio", "58 %" in tx and re.search(r"✔ 7\b", tx) and re.search(r"✘ 4\b", tx) and re.search(r"👥 3\b", tx) and re.search(r"📝 11\b", tx) and re.search(r"⏱ \d+,\d s", tx), tx[:500])
        rows = p.locator("#infBox .infrank tr.infrow")
        ok("A4 clasificación: Ana 100 % · Cris 50 % (una sin contestar) · Bea 25 %, con barra ✔/✘", rows.count() == 3 and "100%" in rows.nth(0).inner_text() and "Ana" in rows.nth(0).inner_text() and p.locator("#infBox .infrank .infbar").count() == 3
           and any("Bea" in rows.nth(i).inner_text() and "25%" in rows.nth(i).inner_text() for i in range(3)) and any("Cris" in rows.nth(i).inner_text() and "50%" in rows.nth(i).inner_text() for i in range(3)), [rows.nth(i).inner_text() for i in range(rows.count())])
        p.locator("#infBox [data-inft=tab]").click(); p.wait_for_timeout(300)
        hd = [(n.inner_text() + " " + x.inner_text(), x.get_attribute("class")) for n, x in zip(p.locator("#infBox .infqn").all(), p.locator("#infBox .infmed .infqh").all())]      # v0.46-b4: el número arriba y la media en su fila
        ok("A5 TABLA: % por pregunta con color (67 amarillo · 100 verde · 33 rojo · 33 rojo)", [h[0] for h in hd] == ["1 67 %", "2 100 %", "3 33 %", "4 33 %"] and [h[1].split()[-1] for h in hd] == ["a", "v", "r", "r"], hd)
        cell = lambda uid, k: p.locator(f"#infBox [data-infc='{uid}|{k}']").get_attribute("class").split()[-1]
        ok("A6 casillas verde / rojo / gris (Cris en la 3.ª: gris)", [cell(ua, k) for k in range(4)] == ["v"] * 4 and [cell(ub, k) for k in range(4)] == ["r", "v", "r", "r"] and [cell(uc, k) for k in range(4)] == ["v", "v", "g", "r"],
           ([cell(ua, k) for k in range(4)], [cell(ub, k) for k in range(4)], [cell(uc, k) for k in range(4)]))
        p.locator("#infMf").check(); p.wait_for_timeout(300)
        order = [x.inner_text() for x in p.locator("#infBox .infqn").all()]
        ok("A7 «las más falladas primero»: 4 · 3 · 1 · 2", order == ["4", "3", "1", "2"], order)
        p.locator(f"#infBox [data-infc='{ub}|2']").click(); p.wait_for_timeout(400); m1 = mbox(p)
        ok("A8 tocar una casilla: su respuesta, la solución, el tiempo y el aviso de tilde", "ingles" in m1 and "inglés" in m1 and re.search(r"⏱ \d+,\d s", m1) and "tilde" in m1, m1)
        close_modal(p)
        p.locator("#infBox .infqh[data-infq='0']").click(); p.wait_for_timeout(400); m2 = mbox(p)
        ok("A9 tocar una pregunta: respuestas de la clase con las incorrectas agrupadas (el gato/la vaca · Bea) y quién acertó", "el perro" in m2 and "Bea" in m2 and "Ana" in m2 and "Cris" in m2 and p.locator("#mbox .rtab tr").count() == 2, m2)
        close_modal(p)
        p.locator("#infBox .infqh[data-infq='2']").click(); p.wait_for_timeout(400); m3 = mbox(p)
        ok("A10 pregunta 3: «ingles» entre las incorrectas y Cris «sin responder»", "ingles" in m3 and "sin responder" in m3 and "Cris" in m3.split("sin responder")[-1], m3)
        close_modal(p)
        # ---------- ficha ----------
        p.locator(f"#infBox td.infrow[data-infu='{ub}']").click(); p.wait_for_timeout(400); tf = p.inner_text("#infBody")
        ok("A11 FICHA de Bea: 25 %, ✔ 1, ✘ 3, total 4 y tiempo medio", "25 %" in tf and re.search(r"✔ 1\b", tf) and re.search(r"✘ 3\b", tf) and re.search(r"📝 4\b", tf) and re.search(r"⏱ \d+,\d s", tf) and p.locator("#infBody .infit").count() == 4, tf[:400])
        p.locator("#infSolo").select_option("f"); p.wait_for_timeout(300)
        ok("A12 ficha: solo las falladas (3)", p.locator("#infBody .infit").count() == 3 and p.locator("#infBody .infit.v").count() == 0)
        p.locator("#infSolo").select_option("t"); p.locator("#infOrd").select_option("f"); p.wait_for_timeout(300)
        nums = [x.inner_text() for x in p.locator("#infBody .infitn").all()]
        ok("A13 ficha: por % de fallos de la clase (4 · 3 · 1 · 2)", nums == ["4", "3", "1", "2"], nums)
        ok("A14 ficha: sus respuestas falladas con la solución («Solución: inglés»)", "Solución: inglés" in p.inner_text("#infBody"))
        # ---------- Excel ----------
        with p.expect_download(timeout=15000) as dl: p.click("#infXls")
        d = dl.value; fn = d.suggested_filename; pth = "/tmp/vdm-informe-b4.xlsx"; d.save_as(pth)
        xok = False; sheets = []; info = ""
        try:
            import openpyxl
            wb = openpyxl.load_workbook(pth); sheets = wb.sheetnames
            r = [[c.value for c in row] for row in wb["Respuestas"].iter_rows()] if "Respuestas" in sheets else []
            ta = [[c.value for c in row] for row in wb["Tabla"].iter_rows()] if "Tabla" in sheets else []
            hit = [x for x in r if x[0] == "Bea" and x[1] == 3]
            xok = fn.endswith(".xlsx") and sheets == ["Resumen", "Tabla", "Respuestas"] and hit and hit[0][3] == "ingles" and hit[0][4] == "✘" and hit[0][5] == "inglés" and hit[0][8] == "⚠" and ta[1][2:6] == [67, 100, 33, 33]
            info = (fn, sheets, hit, ta[:2])
        except Exception as e: info = (fn, str(e)[:200])
        ok("A15 ⬇ Excel: .xlsx con Resumen, Tabla (% por pregunta) y Respuestas (respuesta, ✔/✘, solución, tilde)", xok, info)
        ok("A16 axe: sin fallos graves en el informe (tabla y ficha)", not M.axe(p, "#infBox"), M.axe(p, "#infBox"))
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        ok("A17 Esc cierra el informe y vuelve a la pantalla final", not p.locator("#infBox").count() and vis(p, "#rInf"))
        for s in (ana, bea, cri): s.close()
        p.click("#rLobby"); p.wait_for_timeout(800)

        # ---------- C. contrarreloj: primer intento y ×N ----------
        M.pick_game(p, "classic"); p.wait_for_timeout(300)
        p.click("[data-rit=time]"); p.wait_for_timeout(200); p.fill("#suMin", "3")
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin2 = room(p); g2 = gdb(p, f"rooms/{pin2}/game") or {}; qs2 = g2.get("qs") or []; gid2 = g2.get("id")
        dan = join(ctx, pin2, "Dani", "Dani", 390, 800); ud = uidOf(dan)
        p.click("#hStart"); dan.wait_for_timeout(4500)
        seen = set(); n_ans = 0; t0 = time.time()
        while n_ans < 9 and time.time() - t0 < 70:
            try:
                ready(dan); k = dan.evaluate("GM._ps().k"); qid = qs2[k].get("qid") or k; first = qid not in seen; seen.add(qid)
                answer(dan, qs2[k], not first); n_ans += 1; dan.wait_for_timeout(800)
                if vis(dan, "#qNext"): dan.click("#qNext")
                dan.wait_for_timeout(700)
            except Exception as e: print("   (contrarreloj)", str(e)[:140]); dan.wait_for_timeout(600)
        p.locator("#hTools [data-mdtool=gear]").click(); p.wait_for_timeout(300); p.locator("#mbox [data-md=end]").click(); p.wait_for_timeout(300); p.locator("#mbox .acc, #mOk").last.click(); p.wait_for_timeout(2500)
        gx2 = gdb(p, f"teachers/{u}/gamesx/{gid2}") or {}; r2 = ((gx2.get("a") or {}).get(ud) or {}).get("r") or []
        r2 = r2 if isinstance(r2, list) else [r2[k] for k in sorted(r2, key=int)]
        multi = {}; [multi.setdefault(x["k"], []).append(x) for x in r2]
        rep = [k for k, v in multi.items() if len(v) > 1]
        ok("C1 contrarreloj: varias respuestas a la misma pregunta, numeradas (intento 1, 2…)", rep and all([x["i"] for x in multi[k]] == list(range(1, len(multi[k]) + 1)) for k in rep), {k: [(x["i"], x["ok"]) for x in v] for k, v in multi.items()})
        p.click("#rInf"); p.wait_for_selector("#infBox"); p.locator("#infBox [data-inft=tab]").click(); p.wait_for_timeout(300)
        kk = rep[0] if rep else 0; c2 = p.locator(f"#infBox [data-infc='{ud}|{kk}']")
        ok("C1b contrarreloj: una columna por pregunta del set (4), aunque la partida las repita", len(gx2.get("q") or []) == 4 and p.locator("#infBox .infqh").count() == 4, (len(gx2.get("q") or []), p.locator("#infBox .infqh").count()))
        ok("C2 la casilla es el PRIMER intento (rojo, aunque luego acertara) y marca «×N»", c2.count() and "r" in c2.get_attribute("class").split() and f"×{len(multi.get(kk, []))}" in c2.inner_text() and "primer intento" in p.inner_text("#infBody"), (c2.inner_text() if c2.count() else "", c2.get_attribute("class") if c2.count() else ""))
        p.keyboard.press("Escape"); p.wait_for_timeout(300); dan.close(); p.click("#rLobby"); p.wait_for_timeout(800)

        # ---------- B. Historial ----------
        p.evaluate("localStorage.setItem('vdmMain', JSON.stringify('games'))"); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        p.locator("[data-vsub=hist]").first.click(); p.wait_for_timeout(700)
        p.locator(f"[data-hg='{gid}']").click(); p.wait_for_selector("#infBox"); p.wait_for_timeout(500)
        th = p.inner_text("#infBox")
        p.locator("#infBox [data-inft=tab]").click(); p.wait_for_timeout(300)
        ok("B5 Historial: abre el mismo informe (resumen 58 % y la tabla con las 3 filas, leída de gamesx al abrir)", "58 %" in th and p.locator("#infBox [data-infc]").count() == 12, th[:200])
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        p.locator("[data-hg='old1']").click(); p.wait_for_selector("#infBox"); p.wait_for_timeout(400); to = p.inner_text("#infBox")
        ok("B6 partida anterior (sin gamesx): solo el resumen (70 %, 14 ✔, 6 ✘, 2 alumnos) con el aviso, sin pestaña Tabla", "70 %" in to and re.search(r"✔ 14\b", to) and "anterior" in to and not p.locator("#infBox [data-inft=tab]").count() and "Lola" in to and "90%" in to, to[:400])
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        p.locator(f"[data-hdel='{gid}']").click(); p.wait_for_timeout(300); p.locator("#mbox .btn.bad, #mbox .btn.acc").last.click(); p.wait_for_timeout(1000)
        ok("B7 borrar la partida del Historial borra también su detalle (games/ y gamesx/)", not gdb(p, f"teachers/{u}/games/{gid}") and not gdb(p, f"teachers/{u}/gamesx/{gid}") and gdb(p, f"teachers/{u}/gamesx/{gid2}"))
        b_t = time.time(); L = gdb(p, f"teachers/{u}/games") or {}
        ok("B8 el Historial (games/) no lleva el detalle: cada partida pesa poco", all("a" not in r and "q" not in r for r in L.values()) and len(json.dumps(L)) < 4000, len(json.dumps(L)))

        # ---------- D. estonio ----------
        p.evaluate("localStorage.setItem('vdmLang', JSON.stringify('et'))"); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        p.locator("[data-vsub=hist]").first.click(); p.wait_for_timeout(600)
        if p.locator(f"[data-hg='{gid2}']").count():
            p.locator(f"[data-hg='{gid2}']").click(); p.wait_for_selector("#infBox"); p.wait_for_timeout(300)
            ok("D1 estonio: «Kokkuvõte», «Tabel», «Laadi alla (Excel)»", all(w in p.inner_text("#infBox") for w in ("Kokkuvõte", "Tabel", "Laadi alla (Excel)")), p.inner_text("#infBox")[:200])
            p.keyboard.press("Escape")
        else: ok("D1 estonio: «Kokkuvõte», «Tabel», «Laadi alla (Excel)»", False, "no encuentro el Historial en estonio")
        bad = [e for e in errs if "favicon" not in e]
        ok("D2 sin errores de página", not bad, bad[:5])
        b.close()

try: run()
except Exception: traceback.print_exc(); res.append(("excepción", False))
n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
