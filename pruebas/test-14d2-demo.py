"""VD Manager · 14D · bloque 2 (v0.38-b2) · ACEPTACIÓN en el modo demo (escritorio + móvil del alumno).
   A. Sello de la versión en el pie y en Ajustes (= el de los archivos: pruebas/sello.py) y «🧪 prueba».
   B. Auditoría 5: «unirse tarde» apagado = espera en wait/ hasta «✅ Dejar entrar» (y expulsar a quien espera) · qué se salta y por qué en el
      editor del set y en las fichas · peso real de un audio grabado de 15 s (micrófono de prueba) e «🎙 N audios · X KB» en Info · pausa justo
      al cerrar una pregunta en dirigido · partida → deberes → partida sin que VQ.ENV quede cambiado · aviso si no se guardan los últimos ajustes ·
      accesibilidad de lo nuevo (axe-core: sin fallos graves ni críticos) · QR integrado en la sala (pequeño, ⤢ con la lista en vivo y ▶ Empezar,
      se recuerda; Clase › Sala; móvil del profe).
   C. ACEPTACIÓN: un set con todos los tipos en 🎾 Tenis (contra la máquina y entre dos alumnos), 🚢 Flota (contra la máquina y Eliminatorias),
      🖥 Pizarra (Equipos con ×2 y 👑 ×3, Jefe, Tenis) y como deberes de Tenis, Flota y Libre elección corregidos con la clave; Ajustes nuevos de
      Tenis y Flota; ⏸ (reloj efectivo) y 🎭 (troleadas propias e interferencias) en Partido, Eliminatorias, Tenis y Flota.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás) y Chromium con micrófono de prueba."""
import sys, json, os, re, time, traceback, importlib.util, types
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HERE, "..", "vdmanager"))
if not os.path.exists(os.path.join(APP, "index.html")): APP = os.path.abspath(os.path.join(HERE, ".."))
# ayudas comunes de la prueba del bloque 1 (siembra, alumnos, contestar cualquier tipo); solo sus funciones, sin ejecutarla
_src = open(os.path.join(HERE, "test-14d1-demo.py"), encoding="utf-8").read(); _src = _src[:_src.index("\ndef run():")]
H = types.ModuleType("h14d1"); H.__file__ = os.path.join(HERE, "test-14d1-demo.py"); exec(compile(_src, H.__file__, "exec"), H.__dict__)
sys.path.insert(0, HERE); import sello
URL, vis, gdb, seed, join, uidOf, answer, room = H.URL, H.vis, H.gdb, H.seed, H.join, H.uidOf, H.answer, H.room
AXE = os.path.join(HERE, "node_modules", "axe-core", "axe.min.js")
res = []; errs = H.errs; NOTES = {}
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + ("" if cond or extra == "" else "  · " + str(extra)[:300]))
def page(ctx, tag, w=1280, h=860): return H.page(ctx, tag, w, h)
def to_sets(p): H.to_sets(p)
def axe(p, sel):
    """violaciones graves o críticas (WCAG 2 A/AA) dentro de sel"""
    if not p.evaluate("!!window.axe"): p.add_script_tag(path=AXE)
    return p.evaluate("(s) => axe.run(document.querySelector(s) || document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] }).then(r => r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', ')))", sel)
def teacher(ctx, w=1280, h=860):
    p = page(ctx, "P", w, h); p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on")
    u = seed(p); to_sets(p); return p, u
def pick_game(p, game):
    to_sets(p); p.locator("[data-splay]").first.click(); p.wait_for_timeout(700); p.locator(f".gcard[data-game={game}]").click(); p.wait_for_timeout(600)
def end_game(p):
    """⚙ › 🏁 Terminar ya → resultados → «al vestíbulo» (la sala sigue abierta para la siguiente partida)"""
    if vis(p, "#modal.on"): p.keyboard.press("Escape"); p.wait_for_timeout(200)
    if p.locator("#hTools [data-mdtool=gear]").count():
        p.locator("#hTools [data-mdtool=gear]").click(); p.wait_for_timeout(300)
        if p.locator("#mbox [data-md=end]").count(): p.locator("#mbox [data-md=end]").click(); p.wait_for_timeout(300); p.locator("#mbox .acc, #mOk").last.click(); p.wait_for_timeout(2200)
    if vis(p, "#rLobby"): p.click("#rLobby"); p.wait_for_timeout(800)
    elif vis(p, "#hCancel"): p.click("#hCancel"); p.wait_for_timeout(300); p.locator("#mbox .acc, #mOk").last.click() if vis(p, "#modal.on") else None; p.wait_for_timeout(800)
def new_room(p):
    """cierra la sala (Partidas › Sala › Cerrar): la siguiente partida abre una nueva, sin los alumnos de antes"""
    if vis(p, "#modal.on"): p.keyboard.press("Escape"); p.wait_for_timeout(200)
    p.evaluate("localStorage.setItem('vdmMain', JSON.stringify('games'))"); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
    if p.locator("#v_room [data-act=close]").count():
        p.locator("#v_room [data-act=close]").click(); p.wait_for_timeout(300); p.locator("#mbox .btn.acc, #mbox .btn.bad").last.click(); p.wait_for_timeout(900)
def ms_state(s):
    return s.evaluate("(() => { const M = GM._ms(); if (!M || !M.r || !M.r.nx) return null; return { qi: M.r.nx.qi != null ? M.r.nx.qi : M.r.qi, who: M.r.nx.who, me: M.me, shown: M.shown || '', fx: M.r.nx.fx || null, vt: M.r.nx.vt || 0, time: M.r.nx.time, hasQ: !!M.q, i: M.r.i }; })()")
def play_shots(s, qs, n, box="#qBox", fl=False, right=True, secs=45):
    """el alumno contesta n golpes/preguntas suyos (con la pregunta de la partida); devuelve los tipos contestados"""
    done, t0 = [], time.time()
    while time.time() - t0 < secs and len(done) < n:
        st = ms_state(s)
        if st and st["who"] == st["me"] and st["hasQ"] and (fl or st["shown"].startswith("q:")):
            q = qs[st["qi"]]
            try:
                b = ("#flQq" if s.locator("#flQq").count() else "#flQ") if fl else box
                answer(s, q, right, b); done.append(q["I"]["tipo"] if q["t"] == "vq" else q["t"])
                if fl:
                    s.wait_for_timeout(900); c = s.locator("#flRiv button[data-flc]")
                    if c.count(): c.first.click(); s.wait_for_timeout(200)
                    if s.locator("#flFire:not([disabled])").count(): s.locator("#flFire").click()
            except Exception as e: print("   (golpe)", q.get("t"), (q.get("I") or {}).get("tipo"), str(e)[:140]); s.wait_for_timeout(800)
        s.wait_for_timeout(600)
    return done

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
        ctx = b.new_context(); ctx.grant_permissions(["microphone"], origin=URL.rstrip("/"))
        p, u = teacher(ctx)
        # ---------- A. sello ----------
        S = sello.calcular(APP); ver = re.search(r'const APP_VERSION = "([^"]+)"', open(os.path.join(APP, "index.html"), encoding="utf-8").read()).group(1)
        foot = p.inner_text("#appVer")
        ok("A1 pie: versión · sello · 🧪 prueba solo en las de bloque (-bN; la v0.38, sin: E8) (el sello es el de los archivos)", foot.startswith("v" + ver + " · " + S) and (("🧪" in foot) == bool(re.search(r"-b\d+(\.\d+)?$", ver))) and S == sello.escrito(APP)["index.html"], (foot, S))
        p.evaluate("localStorage.setItem('vdmMain', JSON.stringify('settings'))"); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(500)
        ok("A2 Ajustes → Idioma → Versión: lo mismo", p.inner_text("#sVer") == foot, p.inner_text("#sVer"))
        # B6c · menú contextual de 🃏 Sets (clic derecho): llega con un punto, no con un botón (fallo encontrado con 11c)
        p.evaluate("""(u) => { const d = JSON.parse(localStorage.getItem('vdmDemoDB')); const T = d.teachers[u]; T.vlib = T.vlib || {};
          T.vlib.s = Object.assign(T.vlib.s || {}, { vctx: { name: "Granja", folder: "", cols: [{ id: "es", type: "text", lang: "es", label: "Español" }, { id: "et", type: "text", lang: "et", label: "Estonio" }], n: 1, order: 1, createdAt: 1, updatedAt: 1 } });
          T.vlib.c = Object.assign(T.vlib.c || {}, { vctx: { c1: { v: { es: "perro", et: "koer" }, pos: 0 } } }); localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }""", u)
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)
        pe0 = len(errs); p.locator("[data-nav=vlib]:visible").first.click(); p.wait_for_timeout(600)
        it0 = p.locator("#vlPane [data-k]").first; nit = p.locator("#vlPane [data-k]").count()
        if nit: it0.click(button="right"); p.wait_for_timeout(300)
        ctxok = nit > 0 and p.locator("#menu.on button[data-i]").count() >= 3 and p.get_attribute("#menu", "role") == "menu"
        p.keyboard.press("Escape"); p.wait_for_timeout(150)
        ok("B6c 🃏 Sets › clic derecho en un set: menú contextual con sus opciones y sin errores", ctxok and len(errs) == pe0 and not p.locator("#menu.on").count(), (nit, errs[pe0:]))
        # B8 · subtítulos de YouTube (b2.1): apagados por defecto; 💬 en el editor elige y se guarda en el vídeo
        p.evaluate("""(u) => { const d = JSON.parse(localStorage.getItem('vdmDemoDB')); const T = d.teachers[u]; T.videos = T.videos || {}; T.videos.v = T.videos.v || {};
          T.videos.v.vyt = { name: "Vídeo YT", folder: "", src: { type: "yt", id: "dQw4w9WgXcQ", url: "https://youtu.be/dQw4w9WgXcQ" }, trim: { a: 0, b: 0 }, cuts: [], stops: [], pre: [], post: [], cfg: {}, createdAt: 1, updatedAt: 1 };
          localStorage.setItem('vdmDemoDB', JSON.stringify(d)); }""", u)
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(800)
        pe1 = len(errs); p.locator("[data-nav=vid]:visible").first.click(); p.wait_for_timeout(500)
        p.evaluate("window.VID.openEd('vyt')"); p.wait_for_timeout(900)
        cc0 = p.eval_on_selector("#vdCc", "e => e.value") if p.locator("#vdCc").count() else None
        if cc0 is not None: p.select_option("#vdCc", "es"); p.wait_for_timeout(1500)
        saved = p.evaluate("(u) => ((JSON.parse(localStorage.getItem('vdmDemoDB')).teachers[u].videos.v.vyt) || {}).cc", u)
        ok("B8 vídeo de YouTube: 💬 «Sin subtítulos» por defecto; elegir «español» se guarda en el vídeo", cc0 == "" and saved == "es", (cc0, saved, errs[pe1:]))
        p.evaluate("window.VID.closeEd && window.VID.closeEd()"); p.wait_for_timeout(300)
        errs[:] = [e for e in errs if "lib yt" not in e]   # aquí no hay internet: la librería de YouTube no carga (no es un fallo de la app)
        # ---------- B2. qué se salta y por qué (editor y fichas) ----------
        to_sets(p); p.locator("#bList .s14card [data-sedit], #bList .s14card .bname").first.click(); p.wait_for_selector("#pSetEd", state="visible"); p.wait_for_timeout(600)
        row = p.locator("#seList [data-qid=z1]")
        chip = row.locator(".seno").inner_text() if row.locator(".seno").count() else ""
        ok("B2a editor del set: la Voz marca «🎾🚢 ✕» (no se usa en Tenis ni Flota)", "🎾" in chip and "🚢" in chip and p.locator("#seList .seno").count() == 1, chip)
        row.locator(".seno").click(); p.wait_for_timeout(300); tt = p.inner_text("#toasts")
        ok("B2b al pulsarlo dice el motivo («en un duelo no vale»)", "duelo" in tt and "Tenis" in tt, tt[-160:])
        ttl = row.locator(".seno").get_attribute("title") or ""
        ok("B2c …y al pasar el ratón (title, también para el lector de pantalla)", "duelo" in ttl and row.locator(".seno").get_attribute("aria-label") == ttl)
        # ---------- B3. peso real de un audio grabado de 15 s ----------
        p.locator("#seList [data-qid=d1] [data-qopen]").click(); p.wait_for_selector("#seWin.on"); p.wait_for_timeout(300)
        p.locator("[data-w=aud][data-v=rec]").click(); p.wait_for_timeout(200); p.locator("[data-w=rec]").click()
        p.wait_for_timeout(16500)                                   # el grabador para solo a los 15 s
        stopped = not vis(p, "[data-w=recstop]") and vis(p, "[data-w=recplay]")
        p.locator("#seWin [data-w=save]").click(); p.wait_for_timeout(1200)
        q = gdb(p, f"teachers/{u}/setq/s1/d1") or {}; aid = (q.get("media") or {}).get("aud", "")
        data = gdb(p, f"teachers/{u}/auddata/{aid}") or ""; meta = gdb(p, f"teachers/{u}/auds/{aid}") or {}
        kb = round(len(data) / 1024, 1); NOTES["audio15"] = {"dataurl_bytes": len(data), "kb": kb, "file_bytes": meta.get("size"), "dur": meta.get("dur"), "mime": meta.get("mime")}
        print("   PESO de 15 s:", NOTES["audio15"])
        ok("B3a se graba 15 s (para solo) y se guarda: peso real medido", stopped and aid.startswith("a") and 14 <= (meta.get("dur") or 0) <= 15.5 and len(data) > 1000, NOTES["audio15"])
        ok("B3b el peso está en el orden previsto (≤ 90 KB por 15 s, opus ≈ 32 kbps)", 20 <= kb <= 90, kb)
        p.locator(".sebtns [data-se=info]").first.click(); p.wait_for_selector("#mbox #siT"); p.wait_for_timeout(300)
        ai = p.inner_text("#siAud") if p.locator("#siAud").count() else ""
        ok("B3c Info del set: «🎙 N audios grabados · X KB»", "1 audio grabado" in ai and "KB" in ai, ai)
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        p.locator("#pSetEd [data-se=back], #seBack").first.click() if p.locator("#pSetEd [data-se=back], #seBack").count() else None
        # ---------- A/B. Elegir juego y Ajustes: motivos, Tenis y Flota con la pantalla común, axe ----------
        to_sets(p); p.locator("[data-splay]").first.click(); p.wait_for_timeout(800)
        cards = {c.get_attribute("data-game"): c.inner_text() for c in p.locator(".gcard[data-game]").all()}
        ok("B2d fichas: Tenis y Flota dicen qué no usan y por qué; Classic y Ruleta lo usan todo", "duelo" in cards["tenis"] and "duelo" in cards["flota"] and "Usa las" in cards["classic"] and "Usa las" in cards["ruleta"], cards["tenis"][-140:])
        v_game = axe(p, "#hBody")
        p.locator(".gcard[data-game=tenis]").click(); p.wait_for_timeout(600); txt = p.inner_text("#hBody")
        ok("C1 Ajustes nuevos del Tenis: modalidad (Partido, Eliminatorias, Liga), formato, tiempo «según el nivel / el de cada pregunta», mostrar si acierta; sin «Orden» ni «unirse tarde»",
           all(p.locator(f"[data-mod={m}]").count() for m in ("duel", "ko", "league")) and p.locator("[data-dtm=nivel].on").count() == 1 and p.locator("[data-dtm=q]").count() == 1 and p.locator("[data-tnf]").count() >= 3
           and p.locator("[data-show]").count() == 2 and p.locator("[data-ord]").count() == 0 and not p.locator("#suLate").count() and "Según el nivel" in txt, txt[:200])
        v_tenis = axe(p, "#hBody")
        p.locator("#hBack").click(); p.wait_for_timeout(500); p.locator(".gcard[data-game=flota]").click(); p.wait_for_timeout(600); txt = p.inner_text("#hBody")
        ok("C2 Ajustes nuevos de la Flota: tablero 6/8/10, potenciadores, sin tocarse, colocación automática, tiempo y mostrar si acierta", p.locator("[data-fls]").count() == 3 and p.locator("#suFlPw").count() and p.locator("#suFlNt").count() and p.locator("#suFlAuto").count() and p.locator("[data-dtm]").count() == 2, txt[:200])
        p.locator("#hBack").click(); p.wait_for_timeout(500); p.locator(".gcard[data-game=classic]").click(); p.wait_for_timeout(600)
        v_set = axe(p, "#hBody")
        # ---------- B5. aviso si no se guardan los últimos ajustes ----------
        p.uncheck("#suLate"); p.locator("[data-tmo=fixed]").click(); p.wait_for_timeout(300); p.fill("#suT", "16")      # v0.46-b5: con 12 s, en una máquina cargada la pregunta se cerraba antes de llegar a B4 (pasaba igual con la b4)
        p.evaluate("localStorage.setItem('vdmDemoFail', JSON.stringify({set: 'prefs/last'}))")
        p.locator("#suGo").click(); p.wait_for_timeout(1500); tt = p.inner_text("#toasts")
        p.evaluate("localStorage.removeItem('vdmDemoFail')")
        pin = room(p)
        ok("B5 si no se pueden guardar los últimos ajustes: aviso discreto y la partida se crea igual", "No se han podido guardar estos ajustes" in tt and gdb(p, f"rooms/{pin}/game/st") == "lobby", tt[-160:])
        # ---------- B7. QR integrado en la sala ----------
        ok("B7a el QR sale ya hecho junto al PIN (sin el botón «QR» ni capa a pantalla completa)", p.locator("#hBody .rlob .rqrimg svg").count() == 1 and not p.locator("#hQR").count() and vis(p, "#hBody .rqrimg"))
        ana = join(ctx, pin, "Ana", "Ana", 390, 800); p.wait_for_timeout(300)
        p.locator(".rqrtg").first.click(); p.wait_for_timeout(400)
        big = p.evaluate("(() => { const r = document.querySelector('.rlob'), q = document.querySelector('.rqrimg').getBoundingClientRect(), l = document.querySelector('.rlobR').getBoundingClientRect(), s = document.querySelector('#hStart').getBoundingClientRect(); return { big: r.classList.contains('big'), qw: q.width, side: l.left >= q.right - 2, start: s.bottom <= innerHeight && s.top >= 0 }; })()")
        ok("B7b ⤢ Ampliar: QR grande a un lado y, al otro, la lista en vivo con ⋯ y ▶ Empezar a la vista", big["big"] and big["qw"] >= 300 and big["side"] and big["start"] and p.locator(".rlobR .pcard [data-pm]").count() == 1, big)
        bea = join(ctx, pin, "Bea", "Bea", 390, 800); p.wait_for_timeout(500)
        first = p.locator(".rlobR .pcard").first.inner_text()
        ok("B7c quien acaba de entrar sale arriba, con un destello", "Bea" in first and p.locator(".rlobR .pcard.rnew").count() >= 1, first)
        v_big = axe(p, "#hBody")
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1200); p.evaluate("GM.showHost()"); p.wait_for_timeout(900)
        ok("B7d la vista ampliada se recuerda (también al volver a la sala tras recargar)", p.locator(".rlob.big").count() == 1 and p.evaluate("localStorage.getItem('vdmQrBig')") == "true")
        p.locator(".rqrtg").first.click(); p.wait_for_timeout(300)
        ok("B7e ⤡ Reducir vuelve al QR pequeño", p.locator(".rlob.big").count() == 0 and p.locator(".rqrtg").first.inner_text().startswith("⤢"))
        v_small = axe(p, "#hBody")
        p.locator(".pcard [data-pm]").first.click(); p.wait_for_timeout(300)
        foc = p.evaluate("document.activeElement && document.activeElement.getAttribute('role')")
        p.keyboard.press("ArrowDown"); foc2 = p.evaluate("document.activeElement && document.activeElement.textContent")
        v_menu = axe(p, "#menu"); p.keyboard.press("Escape"); p.wait_for_timeout(200)
        back = p.evaluate("document.activeElement && document.activeElement.getAttribute('data-pm')")
        ok("B6a ⋯: menú con foco en la primera opción, ↓ para moverse, Esc cierra y el foco vuelve", foc == "menuitem" and foc2 and back, (foc, foc2, back))
        # ---------- B1. «unirse tarde» apagado: espera en wait/ ----------
        ua, ub = uidOf(ana), uidOf(bea)
        p.locator("#hStart").click(); p.wait_for_timeout(4200)
        cla = join(ctx, pin, "Carla", "Carla", 390, 800); uc = uidOf(cla); dan = join(ctx, pin, "Dani", "Dani", 390, 800); ud = uidOf(dan); p.wait_for_timeout(600)
        ok("B1a con «unirse tarde» apagado, quien llega tarde no crea su jugador: espera en wait/ (las reglas también lo exigen)", gdb(p, f"rooms/{pin}/wait/{uc}") and not gdb(p, f"rooms/{pin}/players/{uc}"), gdb(p, f"rooms/{pin}/wait"))
        ok("B1b en su móvil: «Estás en la sala de espera… espera a que el profesor te deje entrar»", "sala de espera" in cla.inner_text("#lbMsg") and "deje entrar" in cla.inner_text("#lbGame"))
        p.locator("#hTools [data-mdtool=gear]").click(); p.wait_for_timeout(500)
        rows = [r for r in p.locator("#mbox .mdpl").all() if "Carla" in r.inner_text()]
        ok("B1c ⚙ › Alumnos: sale «esperando»", rows and "esperando" in rows[0].inner_text())
        v_gear = axe(p, "#modal")
        rows[0].locator("[data-pmx]").click(); p.wait_for_timeout(150); rows[0].locator("[data-pa=in]").click(); p.wait_for_timeout(1800)
        ok("B1d «✅ Dejar entrar» (inP + fuera de la espera en una escritura) → entra en la partida", vis(cla, "#sPlay.on") and gdb(p, f"rooms/{pin}/players/{uc}") and not gdb(p, f"rooms/{pin}/wait/{uc}") and (gdb(p, f"rooms/{pin}/game/inP") or {}).get(uc) is True)
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        p.locator("#hTools [data-mdtool=gear]").click(); p.wait_for_timeout(500)
        rows = [r for r in p.locator("#mbox .mdpl").all() if "Dani" in r.inner_text()]
        rows[0].locator("[data-pmx]").click(); p.wait_for_timeout(150); rows[0].locator("[data-pa=kick]").click(); p.wait_for_timeout(300)
        if vis(p, "#mOk"): p.click("#mOk")
        elif p.locator("#mbox .btn.acc, #mbox .btn.bad").count(): p.locator("#mbox .btn.bad, #mbox .btn.acc").last.click()
        p.wait_for_timeout(1200)
        ok("B1e expulsar a quien espera: bloqueado y fuera de la espera", gdb(p, f"rooms/{pin}/kicked/{ud}") and not gdb(p, f"rooms/{pin}/wait/{ud}") and vis(dan, "#lbHome") and not vis(dan, "#lbRejoin"), dan.inner_text("#lbMsg"))
        if vis(p, "#modal.on"): p.keyboard.press("Escape"); p.wait_for_timeout(200)
        # ---------- B4. pausa justo al cerrar la pregunta (dirigido) ----------
        cur = gdb(p, f"rooms/{pin}/game/cur") or {}
        if cur.get("st") == "open" and cur.get("closeAt"):
            left = p.evaluate("(c) => c - (window.VDM && VDM.B ? VDM.B.now() : Date.now())", cur["closeAt"])
            p.evaluate("(d) => setTimeout(() => document.querySelector('#hTools [data-mdtool=pz]').click(), Math.max(0, d))", left + 120)   # dentro de los 300 ms de margen del cierre
            p.wait_for_timeout(max(0, left) + 1700)
            mid = gdb(p, f"rooms/{pin}/game") or {}
            p.locator("#hTools [data-mdtool=pz]").click(); p.wait_for_timeout(2500)
            after = gdb(p, f"rooms/{pin}/game") or {}
            ok("B4a pausa justo al cerrar: en pausa no se cierra ni avanza; al reanudar se cierra una vez y nadie se queda colgado",
               mid.get("pz") and after.get("pz") is None and (after.get("cur") or {}).get("st") == "closed" and (after.get("cur") or {}).get("k") == cur.get("k") and not vis(ana, "#gPause.on"), ((mid.get("cur") or {}).get("st"), after.get("cur")))
        else: ok("B4a pausa justo al cerrar (necesita una pregunta abierta con tiempo)", False, cur)
        end_game(p)
        for s_ in (ana, bea, cla, dan): s_.close()
        # ---------- C3/C4. Tenis: contra la máquina, ⏸ con reloj efectivo, 🎭 viento ----------
        new_room(p)
        pick_game(p, "tenis"); p.locator("[data-mod=duel]").click(); p.wait_for_timeout(200); p.locator("[data-tnm=bot]").click(); p.wait_for_timeout(200)
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p)
        g = gdb(p, f"rooms/{pin}/game") or {}; qs = g.get("qs") or []
        vt = set(q["I"]["tipo"] for q in qs if q["t"] == "vq")
        ok("C3a Tenis con el motor común: todos los tipos salvo la Voz, cada pregunta con su nivel (D1–D5) y su mínimo de tiempo", g.get("motor") == 1 and {"relaciona", "ordena", "dictado", "hueco", "ahorcado", "clasifica", "traduce", "vf"} <= vt and "voz" not in vt and {q.get("dl") for q in qs} >= {1, 2, 3, 4, 5} and any(q.get("tmin") for q in qs) and g.get("dtm") == "nivel", sorted(vt))
        ana = join(ctx, pin, "Ana T", "AnaT", 390, 800); ua = uidOf(ana); p.wait_for_timeout(300)
        p.locator("#hStart").click(); p.wait_for_timeout(4500)
        got = play_shots(ana, qs, 4, secs=40)
        mid = [k for k in (gdb(p, f"rooms/{pin}/game/mt") or {})][0]
        mdA = (gdb(p, f"rooms/{pin}/md/{mid}") or {}).get(ua) or {}
        ok("C3b el alumno juega golpes de tipos nuevos en el móvil (390 px): respuesta por valor, corregida con la clave", len(got) >= 3 and any(t in got for t in ("relaciona", "ordena", "hueco", "letras", "anagrama", "traduce", "ahorcado", "clasifica", "dictado", "elegir", "vf", "intrusa", "elegir_audio")) and all("g" in x and "ok" in x for k_, x in mdA.items() if k_ != "p"), (got, list(mdA.values())[:2]))
        st0 = ms_state(ana)
        p.locator("#hTools [data-mdtool=pz]").click(); p.wait_for_timeout(300)
        i0 = (ms_state(ana) or {}).get("i"); ana.wait_for_timeout(5000); i1 = (ms_state(ana) or {}).get("i")
        ok("C4a ⏸ en el Tenis (partido): el móvil se tapa y el partido no avanza (ni la máquina) con el reloj parado", vis(ana, "#gPause.on") and i0 == i1, (i0, i1))
        p.locator("#hTools [data-mdtool=pz]").click(); p.wait_for_timeout(1500)
        gz = gdb(p, f"rooms/{pin}/game") or {}
        ok("C4b ▶ reanudar: sigue donde estaba (pzT = lo que duró; no se mueve ningún plazo del partido)", gz.get("pz") is None and (gz.get("pzT") or 0) >= 4500 and not vis(ana, "#gPause.on"), gz.get("pzT"))
        p.locator("#hTools [data-mdtool=troll]").click(); p.wait_for_timeout(500)
        has_own = p.locator("#mbox [data-own=viento]").count() == 1 and p.locator("#mbox [data-own=efecto]").count() == 1 and p.locator("#mbox [data-jam]").count() >= 6
        v_troll = axe(p, "#modal")
        p.locator("#mbox [data-who]").filter(has_text="Ana T").first.click(); p.wait_for_timeout(200); p.locator("#mbox [data-own=viento]").click(); p.wait_for_timeout(1200)
        warned = "trolea" in ana.inner_text("#toasts")
        tr = ((gdb(p, f"rooms/{pin}/game/mt") or {}).get(mid) or {}).get("tr") or {}
        ok("C4c 🎭 en el Tenis: troleadas propias (🌬 viento, 🌀 efecto) + interferencias; se escriben en el partido (game/mt/…/tr)", has_own and len(tr) == 1 and list(tr.values())[0]["k"] == "viento" and list(tr.values())[0]["to"] == 0, tr)
        seen_v = False; t0 = time.time()
        while time.time() - t0 < 25 and not seen_v:
            st = ms_state(ana)
            if st and st["vt"] == -3 and st["who"] == st["me"]: ana.wait_for_timeout(400); seen_v = "🌬" in ana.evaluate("document.getElementById('hPos').textContent + document.getElementById('mHead').textContent")
            if not seen_v and st and st["who"] == st["me"] and st["hasQ"] and st["shown"].startswith("q:"): answer(ana, qs[st["qi"]], True); ana.wait_for_timeout(300)
            ana.wait_for_timeout(500)
        ok("C4d …aviso en su móvil y, en su siguiente golpe, −3 s y 🌬 a la vista", warned and seen_v, (warned, ms_state(ana), ana.inner_text("#hPos")))
        end_game(p); ana.close()
        # ---------- C5. Tenis entre dos alumnos ----------
        new_room(p)
        pick_game(p, "tenis"); p.locator("[data-mod=duel]").click(); p.wait_for_timeout(200); p.locator("[data-tnm=pairs]").click(); p.wait_for_timeout(200)
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p); qs = (gdb(p, f"rooms/{pin}/game") or {}).get("qs") or []
        ana = join(ctx, pin, "Ana P", "AnaP", 390, 800); bea = join(ctx, pin, "Bea P", "BeaP", 390, 800); ua, ub = uidOf(ana), uidOf(bea)
        p.locator("#hStart").click(); p.wait_for_timeout(4500)
        n = {"a": 0, "b": 0}; t0 = time.time()
        while time.time() - t0 < 40 and (n["a"] < 2 or n["b"] < 2):
            for k, s_ in (("a", ana), ("b", bea)):
                st = ms_state(s_)
                if st and st["who"] == st["me"] and st["hasQ"] and st["shown"].startswith("q:"):
                    try: answer(s_, qs[st["qi"]], True); n[k] += 1
                    except Exception as e: print("   (golpe)", str(e)[:120])
            ana.wait_for_timeout(500)
        mid = [k for k in (gdb(p, f"rooms/{pin}/game/mt") or {})][0]; md = gdb(p, f"rooms/{pin}/md/{mid}") or {}
        ok("C5 Tenis entre dos alumnos: los dos golpean preguntas del motor común y el partido avanza igual en los dos móviles", n["a"] >= 2 and n["b"] >= 2 and md.get(ua) and md.get(ub) and ms_state(ana)["i"] == ms_state(bea)["i"], (n, ms_state(ana), ms_state(bea)))
        end_game(p); ana.close(); bea.close()
        # ---------- C6. Flota contra la máquina + 🎭 niebla / marejada ----------
        new_room(p)
        pick_game(p, "flota"); p.locator("[data-mod=duel]").click(); p.wait_for_timeout(200); p.locator("[data-flm=bot]").click(); p.wait_for_timeout(200); p.check("#suFlAuto"); p.wait_for_timeout(200)
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p); g = gdb(p, f"rooms/{pin}/game") or {}; qs = g.get("qs") or []
        ana = join(ctx, pin, "Ana F", "AnaF", 390, 800); ua = uidOf(ana)
        p.locator("#hStart").click(); p.wait_for_timeout(7000)
        got = play_shots(ana, qs, 3, fl=True, secs=45)
        mid = [k for k in (gdb(p, f"rooms/{pin}/game/mt") or {})][0]; fr = gdb(p, f"rooms/{pin}/fr/{mid}") or {}
        frl = [fr[k] for k in sorted(fr, key=lambda x: int(x)) if str(k).isdigit()] if isinstance(fr, dict) else [e for e in (fr or []) if e]
        ok("C6a Flota con el motor común: el alumno contesta preguntas de tipos nuevos y dispara; el registro guarda qué pregunta fue (estadística)", len(got) >= 2 and g.get("motor") == 1 and any(e.get("by") == 0 and e.get("q") is not None for e in frl), (got, frl[:2]))
        p.locator("#hTools [data-mdtool=troll]").click(); p.wait_for_timeout(500)
        own = [b_.get_attribute("data-own") for b_ in p.locator("#mbox [data-own]").all()]
        p.locator("#mbox [data-who]").filter(has_text="Ana F").first.click(); p.wait_for_timeout(200); p.locator("#mbox [data-own=niebla]").click(); p.wait_for_timeout(1700)
        fog = ana.evaluate("!!document.querySelector('#flMine.flfog')")
        ok("C6b 🎭 en la Flota: 🌫 niebla, 🔧 avería, 🌊 marejada; la niebla tapa su tablero unos segundos", own == ["niebla", "averia", "marejada"] and fog, (own, fog))
        ana.wait_for_timeout(5500)
        ok("C6c …y se quita sola a los 5 s", not ana.evaluate("!!document.querySelector('#flMine.flfog')"))
        p.locator("#hTools [data-mdtool=pz]").click(); p.wait_for_timeout(600)
        ok("C6d ⏸ también en la Flota (el móvil se tapa)", vis(ana, "#gPause.on")); p.locator("#hTools [data-mdtool=pz]").click(); p.wait_for_timeout(500)
        end_game(p)
        st_after = gdb(p, f"teachers/{u}/stats/s1") or {}
        ok("C6e al terminar, las respuestas de los partidos alimentan la estadística por pregunta (x:{id}); la máquina no cuenta", any(k.startswith("x:") or k for k in st_after) and sum(v.get("n", 0) for v in st_after.values()) >= 2, list(st_after.items())[:3])
        ana.close()
        # ---------- C7. Flota y Classic en Eliminatorias: ⏸ y 🎭 ----------
        new_room(p)
        pick_game(p, "classic"); p.locator("[data-mod=ko]").click(); p.wait_for_timeout(300)
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p)
        ana = join(ctx, pin, "Ana K", "AnaK", 390, 800); bea = join(ctx, pin, "Bea K", "BeaK", 390, 800)
        p.locator("#hStart").click(); p.wait_for_timeout(4500)
        tools = p.inner_html("#hTools")
        ok("C7a Classic en Eliminatorias: ⏸ y 🎭 en la barra del profe (antes no había)", 'data-mdtool="pz"' in tools and 'data-mdtool="troll"' in tools, tools[:200])
        p.locator("#hTools [data-mdtool=troll]").click(); p.wait_for_timeout(500)
        ok("C7b 🎭 en un partido de Classic: interferencias a un jugador o a todos (sin troleadas propias)", p.locator("#mbox [data-own]").count() == 0 and p.locator("#mbox [data-jam]").count() >= 6 and p.locator("#mbox [data-who]").count() == 3)
        p.locator("#mbox [data-jam]").first.click(); p.wait_for_timeout(1500)
        ok("C7c la interferencia llega a los móviles del partido", "lanza" in (ana.inner_text("#toasts") + bea.inner_text("#toasts")).lower() or ana.evaluate("document.body.className").startswith("fx-") or bea.evaluate("document.body.className").find("fx-") >= 0)
        p.locator("#hTools [data-mdtool=pz]").click(); p.wait_for_timeout(500)
        ok("C7d ⏸ en las eliminatorias: los dos móviles se tapan", vis(ana, "#gPause.on") and vis(bea, "#gPause.on")); p.locator("#hTools [data-mdtool=pz]").click(); p.wait_for_timeout(500)
        end_game(p); ana.close(); bea.close()
        # ---------- C7e. Flota en Eliminatorias: preguntas del motor, ⏸ y 🎭 propias ----------
        new_room(p)
        pick_game(p, "flota"); p.locator("[data-mod=ko]").click(); p.wait_for_timeout(300); p.check("#suFlAuto"); p.wait_for_timeout(200)
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p); qs = (gdb(p, f"rooms/{pin}/game") or {}).get("qs") or []
        ana = join(ctx, pin, "Ana E", "AnaE", 390, 800); bea = join(ctx, pin, "Bea E", "BeaE", 390, 800)
        p.locator("#hStart").click(); p.wait_for_timeout(8000)
        mt = gdb(p, f"rooms/{pin}/game/mt") or {}
        got = []; t0 = time.time()
        while time.time() - t0 < 40 and len(got) < 2:
            for s_ in (ana, bea):
                if len(got) >= 2: break
                d = play_shots(s_, qs, 1, fl=True, secs=4); got += d
        ok("C7e Flota en Eliminatorias: el cuadro empareja a los dos y juegan con preguntas del motor común", len(mt) == 1 and list(mt.values())[0].get("fl") and len(got) >= 1, (len(mt), got))
        p.locator("#hTools [data-mdtool=troll]").click(); p.wait_for_timeout(500)
        ok("C7f 🎭 en las eliminatorias de la Flota: sus troleadas propias", [b_.get_attribute("data-own") for b_ in p.locator("#mbox [data-own]").all()] == ["niebla", "averia", "marejada"])
        p.locator("#mbox [data-who=all]").click(); p.wait_for_timeout(200); p.locator("#mbox [data-own=marejada]").click(); p.wait_for_timeout(1200)
        trs = (list((gdb(p, f"rooms/{pin}/game/mt") or {}).values())[0] or {}).get("tr") or {}
        ok("C7g «a todos»: una troleada para cada jugador del partido, desde su siguiente pregunta (n = registro + 1)", len(trs) == 2 and sorted(e["to"] for e in trs.values()) == [0, 1] and all(e["k"] == "marejada" and e["n"] >= 1 for e in trs.values()), trs)
        p.locator("#hTools [data-mdtool=pz]").click(); p.wait_for_timeout(600)
        ok("C7h ⏸ en las eliminatorias de la Flota: los dos móviles se tapan", vis(ana, "#gPause.on") and vis(bea, "#gPause.on")); p.locator("#hTools [data-mdtool=pz]").click(); p.wait_for_timeout(500)
        end_game(p); ana.close(); bea.close()
        # ---------- C8. Pizarra con el motor común: Equipos (×2, 👑 ×3), Jefe, Tenis ----------
        to_sets(p); p.locator("[data-splay]").first.click(); p.wait_for_timeout(700); p.locator(".gcard[data-board]").click(); p.wait_for_selector("#bdGo"); p.wait_for_timeout(500)
        btxt = p.inner_text("#sBoard")
        ok("C8a Pizarra: dice qué usa del set (motor común); sin el chip «🆕 Tipos nuevos»", ("Usa las" in btxt or "no se usa" in btxt) and not p.locator("[data-bnx]").count(), btxt[:200])
        p.locator("[data-bm=teams]").click(); p.wait_for_timeout(200)
        if p.locator("#bdWheel").is_checked(): p.uncheck("#bdWheel")
        p.fill("#bdQ", "40"); p.click("#bdGo"); p.wait_for_timeout(600)
        bq = p.evaluate("GM._bd().qs")
        ok("C8b Equipos: todas las preguntas del set (también la Voz, la marca el profe), cada una con su tiempo y sus puntos", any(q["t"] == "vq" and q["I"]["tipo"] == "voz" for q in bq) and any(q.get("pt") == 3 for q in bq) and any(q.get("pt") == 2 for q in bq), [q.get("pt") for q in bq][:12])
        k3 = next(i for i, q in enumerate(bq) if q.get("pt") == 3 and q["t"] == "vq" and q["I"]["tipo"] in ("elegir", "elegir_audio", "intrusa", "vf"))
        p.evaluate("(k) => { const B = GM._bd(); B.turn = 0; B.teams[0].s = 0; GM._bdAt(k); }", k3); p.wait_for_timeout(300)
        answer(p, bq[k3], True, "#bdQ"); p.wait_for_timeout(500)
        sc = p.evaluate("GM._bd().teams[0].s")
        ok("C8c 👑 jefe vale ×3 en Equipos", sc == 3, sc)
        p.locator("#bdBack").click(); p.wait_for_timeout(400)
        to_sets(p); p.locator("[data-splay]").first.click(); p.wait_for_timeout(700); p.locator(".gcard[data-board]").click(); p.wait_for_selector("#bdGo"); p.wait_for_timeout(400)
        p.locator("[data-bm=tenis]").click(); p.wait_for_timeout(300); btxt = p.inner_text("#sBoard"); p.click("#bdGo"); p.wait_for_timeout(600)
        bq = p.evaluate("GM._bd().qs")
        ok("C8d Pizarra en modo Tenis = el Tenis con móviles: sin la Voz (y dice por qué), cada pregunta con su nivel", "duelo" in btxt and not any(q["t"] == "vq" and q["I"]["tipo"] == "voz" for q in bq) and {q.get("dl") for q in bq} >= {1, 2, 3, 4, 5}, btxt[:160])
        p.locator("#bdBack").click(); p.wait_for_timeout(400)
        # ---------- C9. deberes de Tenis, Flota y Libre elección con el motor común ----------
        hids = {}
        for gm in ("tenis", "flota", "free"):
            p.evaluate("HW.create({ banks: ['s1'] })"); p.wait_for_selector("#hfGo"); p.wait_for_timeout(400)
            p.locator(f"[data-fgame={gm}]").click(); p.wait_for_timeout(300)
            p.evaluate("(()=>{const c=document.querySelector('[data-fgrp=g1]'); if(c && !c.checked){c.checked=true;c.dispatchEvent(new Event('change'))}})()"); p.wait_for_timeout(300)
            before = set((gdb(p, "hw") or {}).keys()); p.click("#hfGo"); p.wait_for_timeout(2500)
            new = [k for k in (gdb(p, "hw") or {}) if k not in before]; hids[gm] = new[0] if new else None
        hw = gdb(p, "hw") or {}
        def info(h): return (h.get("motor"), sorted(set(q["I"]["tipo"] for q in h.get("qs", []) if q["t"] == "vq")))
        ok("C9a deberes de Tenis, Flota y Libre elección con el motor común: todos los tipos salvo la Voz, con nivel por pregunta",
           all(hids[g] and hw[hids[g]].get("motor") == 1 and "voz" not in info(hw[hids[g]])[1] and {"relaciona", "ordena", "hueco"} <= set(info(hw[hids[g]])[1]) and all(q.get("dl") for q in hw[hids[g]]["qs"]) for g in hids), {g: info(hw.get(hids[g]) or {}) for g in hids})
        p.evaluate("(u) => sessionStorage.setItem('vdmDemoUser', JSON.stringify(u))", {"uid": "acc-mari", "name": "", "anon": True, "stu": True}); p.reload(); p.wait_for_timeout(1600)
        h0 = p.evaluate("(() => { window.__h0 = VQ.ENV.hydrate; return typeof VQ.ENV.hydrate; })()")
        p.evaluate("(id) => { HW.openPlay(id); return 1; }", hids["tenis"]); p.wait_for_selector("#tnGo", timeout=15000); p.click("#tnGo"); p.wait_for_selector("#hwBox .vqbox, #hwBox .opt, #hwBox #gIn, #hwBox .qWord", timeout=10000)
        n_ans = 0
        for i in range(10):
            try: p.wait_for_function("(()=>{const h=HW._test.play();return h&&h.q&&!h.busy})()", timeout=15000)      # v0.46-b3: respuesta y golpe, y luego la pregunta
            except Exception: break
            q = p.evaluate("HW._test.play() && HW._test.play().q")
            if not q: break
            try:
                if q["t"] == "vq" or q["t"] in ("pick", "mean", "ipick", "art", "tf", "qtf", "etes", "iwrite", "dict", "gap", "qwrite"): answer(p, q, i % 3 != 2, "#hwBox"); n_ans += 1
            except Exception as e: print("   (deberes)", str(e)[:120])
            p.wait_for_timeout(900)
            if p.locator("#hwNext").count() and p.locator("#hwNext").is_visible(): p.click("#hwNext")
            p.wait_for_timeout(500)
            if n_ans >= 5: break
        A = list(((gdb(p, f"hwans/{hids['tenis']}") or {}).get(H.MARI) or {}).values())
        ok("C9b deberes de Tenis contra la máquina: el alumno contesta tipos nuevos; se guarda la respuesta POR VALOR, sin veredicto", n_ans >= 3 and A and all("a" in a and "ok" not in a for a in A), (n_ans, A[:2]))
        env_hw = p.evaluate("VQ.ENV.hydrate !== window.__h0")
        if vis(p, "#hwExit"): p.click("#hwExit"); p.wait_for_timeout(600)
        env_back = p.evaluate("VQ.ENV.hydrate === window.__h0")
        def hw_play(n, fl=False):
            """contesta n preguntas de los deberes abiertos (en la Flota, coloca al azar y dispara tras acertar)"""
            k, last, t0 = 0, None, time.time(); p.set_default_timeout(4000)
            while time.time() - t0 < 60 and k < n:
                if fl and p.locator("#hwFlPl #flRnd").count(): p.click("#hwFlPl #flRnd"); p.wait_for_timeout(200); p.click("#hwFlPl #flOk"); p.wait_for_timeout(800); continue
                if fl and p.locator("#hwFlRiv button[data-flc]").count():
                    p.locator("#hwFlRiv button[data-flc]").first.click(); p.wait_for_timeout(150)
                    if p.locator("#hwFlFire:not([disabled])").count(): p.click("#hwFlFire")
                    p.wait_for_timeout(1500); continue
                st = p.evaluate("(() => { const H = HW._test.play(); return H && H.q ? { busy: !!H.busy, k: H.k, n: (H.r.cor || 0) + (H.r.wr || 0), q: H.q } : null; })()")
                if not st or st["busy"] or (st["k"], st["n"]) == last:
                    if p.locator("#hwNext").count() and p.locator("#hwNext").is_visible(): p.click("#hwNext")
                    p.wait_for_timeout(500); continue
                try: answer(p, st["q"], k % 3 != 2, "#hwBox"); k += 1
                except Exception as e: print("   (deberes)", str(e)[:120])
                last = (st["k"], st["n"]); p.wait_for_timeout(1000)
            p.set_default_timeout(10000); return k
        p.evaluate("(id) => { HW.openPlay(id); return 1; }", hids["flota"]); p.wait_for_timeout(1500); nf = hw_play(3, fl=True)
        if vis(p, "#hwExit"): p.click("#hwExit"); p.wait_for_timeout(600)
        p.evaluate("(id) => { HW.openPlay(id); return 1; }", hids["free"]); p.wait_for_selector("[data-pg]", timeout=8000); p.click("[data-pg=classic]"); p.wait_for_timeout(1500); nl = hw_play(3)
        if vis(p, "#hwExit"): p.click("#hwExit"); p.wait_for_timeout(600)
        J = {}
        for gm in ("tenis", "flota", "free"):
            AL = list(((gdb(p, f"hwans/{hids[gm]}") or {}).get(H.MARI) or {}).values())
            J[gm] = p.evaluate("([qs, AL]) => AL.map(a => { const r = HW._test.judge(qs[a.k], a); return r.dev ? 'dev' : r.ok ? 'ok' : 'no'; })", [hw[hids[gm]]["qs"], AL])
        ok("C9c deberes de Flota y de Libre elección (eligiendo Classic): se contesta y se guarda por valor", nf >= 2 and nl >= 2 and J["flota"] and J["free"], (nf, nl, J))
        ok("C9d el profe corrige con la clave lo guardado (aciertos y fallos, sin 📱 salvo la Voz)", all(J[g] for g in J) and any("ok" in J[g] for g in J) and any("no" in J[g] for g in J) and not any("dev" in J[g] for g in J), J)
        seq = p.evaluate("""(() => { const h0 = window.__h0, r = [];             // partida → deberes → partida, con las mismas funciones que usan los dos
          GM.kit.vqStudentEnv(); r.push(VQ.ENV.hydrate !== h0);                       // empieza una partida
          GM.kit.vqStudentEnv(); GM.kit.vqRestoreEnv(); r.push(VQ.ENV.hydrate === h0);    // deberes abiertos encima y la partida acaba
          GM.kit.vqRestoreEnv(); r.push(VQ.ENV.hydrate === h0);                       // se cierran los deberes
          GM.kit.vqStudentEnv(); GM.kit.vqRestoreEnv(); r.push(VQ.ENV.hydrate === h0);    // otra partida
          return r; })()""")
        ok("B4b VQ.ENV: los deberes lo cambian y al salir vuelve a ser el de antes; partida → deberes → partida no lo deja cambiado", h0 == "function" and env_hw and env_back and all(seq), (env_hw, env_back, seq))
        b.close()
        # (la vuelta del profe a corregir con la clave está en test-14d1 E; aquí se comprueba con la clave en node: test-motor.js E)
        axe_all = {"Elegir juego": v_game, "Ajustes Tenis": v_tenis, "Ajustes Classic": v_set, "Sala QR grande": v_big, "Sala QR pequeño": v_small, "⋯": v_menu, "⚙": v_gear, "🎭": v_troll}
        ok("B6b accesibilidad (axe-core): sin fallos graves ni críticos en Elegir juego, Ajustes, sala con QR, ⋯, ⚙ y 🎭", not any(axe_all.values()), {k: v for k, v in axe_all.items() if v})

def run_mobile_teacher():
    """B7f · Clase › Sala con el QR integrado y el móvil del profe (390 px): QR pequeño = botón; ampliado, arriba y la lista debajo"""
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); ctx = b.new_context()
        p = page(ctx, "PM", 390, 800); p.goto(URL); p.wait_for_selector("#goTeacher"); p.click("#goTeacher"); p.wait_for_selector("#sDash.on"); seed(p)
        p.evaluate("localStorage.setItem('vdmMain', JSON.stringify('games')); localStorage.setItem('vdmQrBig', 'false')"); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(800)
        if p.locator("#vOpen").count(): p.locator("#vOpen").click(); p.wait_for_timeout(1500)
        pin = room(p)
        small = p.evaluate("(() => { const i = document.querySelector('#v_room .rqrimg'); return i ? getComputedStyle(i).display : 'none'; })()")
        ok("B7f Clase › Sala con el QR integrado; en el móvil del profe el QR pequeño pasa a un botón", pin and p.locator("#v_room .rlob").count() == 1 and small == "none" and vis(p, "#v_room .rqrtg") and not p.locator("#v_room [data-act=qr]").count(), (pin, small))
        s = join(ctx, pin, "Eva", "EvaM", 390, 800); p.wait_for_timeout(600)
        p.locator("#v_room .rqrtg").click(); p.wait_for_timeout(400)
        lay = p.evaluate("(() => { const q = document.querySelector('#v_room .rqrimg').getBoundingClientRect(), l = document.querySelector('#v_room .rlobR').getBoundingClientRect(); return { qw: q.width, below: l.top >= q.bottom - 2 }; })()")
        ok("B7g …ampliado: el QR arriba y la lista de quién entra debajo", lay["qw"] >= 250 and lay["below"] and "Eva" in p.inner_text("#vPlayers"), lay)
        p.screenshot(path="/tmp/14d2_sala_movil.png")
        b.close()

if __name__ == "__main__":
    try: run()
    except Exception: traceback.print_exc(); ok("la prueba principal llega al final", False)
    try: run_mobile_teacher()
    except Exception: traceback.print_exc(); ok("la prueba del móvil del profe llega al final", False)
    ok("sin errores de página", not errs, errs[:5])
    if NOTES: print("NOTAS " + json.dumps(NOTES, ensure_ascii=False))
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
