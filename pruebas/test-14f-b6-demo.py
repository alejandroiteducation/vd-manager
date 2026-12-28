"""VD Manager · v0.39-b6 «Partidas a prueba de clase» (fase14-b6-partidas.md) · ACEPTACIÓN en el modo demo.   python3 test-14f-b6-demo.py
   F0 Escucha y elige: nunca imágenes y palabras mezcladas; ~90 % en palabras (con la imagen automática de verdad de la app).
   G1 Repeticiones: partida con 15 palabras; aviso en Ajustes; en contrarreloj y carrera, dos móviles con su propio orden, la acertada no vuelve
      antes de otras 10, la fallada no antes de 4, al repetirse cambia de forma; carrera = meta de N aciertos.
   G2 ▶ Entrar / ↩ Volver: mismo móvil en un toque con sus puntos; otro móvil → elige su nombre → el profe aprueba → sus puntos y respuestas;
      el móvil viejo ve «Has entrado desde otro móvil»; el profe puede no dejarle.
   G3 Apodos: prohibir desde la sala en trozos, palabra entera / contiene, lista sin duplicados, lista del servidor (bs).
   G6 Avatares: Ajustes → Avatares con 🖼 Todos · ➕ Añadir · 🚫 Ocultos; uno propio y uno oculto llegan al móvil.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, json, os, re, time, types, traceback, base64, io
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(HERE, "test-14d2-demo.py"), encoding="utf-8").read(); _src = _src[:_src.index("\ndef run():")]
M = types.ModuleType("m14d2"); M.__file__ = os.path.join(HERE, "test-14d2-demo.py"); exec(compile(_src, M.__file__, "exec"), M.__dict__)
H = M.H; T = H.T
URL, vis, gdb, answer, room = H.URL, H.vis, H.gdb, H.answer, H.room
res = []; errs = H.errs
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + ("" if cond or extra == "" else "  · " + str(extra)[:300]))
WORDS = [("perro", "koer", "el"), ("gato", "kass", "el"), ("vaca", "lehm", "la"), ("caballo", "hobune", "el"), ("oveja", "lammas", "la"), ("cerdo", "siga", "el"),
         ("pato", "part", "el"), ("gallina", "kana", "la"), ("conejo", "jänes", "el"), ("ratón", "hiir", "el"), ("oso", "karu", "el"), ("lobo", "hunt", "el"),
         ("zorro", "rebane", "el"), ("pez", "kala", "el"), ("pájaro", "lind", "el")]
QS = {f"a{i}": {"tipo": "auto", "palabra": {"es": es, "art": art, "et": et}, "pos": i} for i, (es, et, art) in enumerate(WORDS)}
def write_db(p, fn):
    d = p.evaluate(T.DB); fn(d); p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d)
def png(color):
    from PIL import Image
    b = io.BytesIO(); Image.new("RGB", (300, 200), color).save(b, "PNG"); return b.getvalue()
def ready(s): s.wait_for_selector("#qBox .vqbox, #qBox .opt, #qBox #gIn, #qBox .mt", timeout=8000)
def play(s, n, wrong_at=(), maxsec=150):
    """contesta n preguntas en el móvil (bien salvo las posiciones de wrong_at) y devuelve el registro [(ítem, ok, forma)]"""
    t0 = time.time(); done = 0
    while done < n and time.time() - t0 < maxsec:
        try:
            if s.evaluate("!!(GM._ps() && GM._ps().over)"): break
            ready(s); k = s.evaluate("GM._ps().k"); q = s.evaluate("(k) => GM._ps().g.qs[k]", k)
            answer(s, q, done not in wrong_at); done += 1; s.wait_for_timeout(450)
            if vis(s, "#qNext"): s.wait_for_timeout(1600); s.click("#qNext")
            for _ in range(40):
                if s.evaluate("GM._ps() && GM._ps().k") != k and not vis(s, "#qNext"): break
                if s.evaluate("!!(GM._ps() && GM._ps().over)"): break
                s.wait_for_timeout(150)
            s.wait_for_timeout(150)
        except Exception as e: print("   (jugar)", str(e)[:160]); s.wait_for_timeout(500)
    return s.evaluate("GM._ps().log.map(x => [x.q.ik || x.q.ck, x.ok, x.q.t === 'vq' ? (x.q.auto || x.q.I.tipo) : x.q.t])")
def rules_of(log, gp):
    okb, fb, same = [], [], 0
    for i, (k, good, ty) in enumerate(log):
        j = max([x for x in range(i) if log[x][0] == k], default=-1)
        if j >= 0:
            (okb if log[j][1] else fb).append(i - j - 1)
            if log[j][2] == ty: same += 1
    return okb, fb, same
def stu(ctx, pin, name, tag, w=390, h=800):
    s = H.page(ctx, tag, w, h); s.goto(URL + "?pin=" + pin); s.wait_for_selector("#jPin"); s.fill("#jPin", pin); s.fill("#jName", name); s.click("#jGo"); s.wait_for_timeout(700)
    return s
def pick_av(s, sel="#avGrid > *"):
    s.locator(sel).first.click(); s.click("#avGo"); s.wait_for_timeout(900)
def uidOf(s): return s.evaluate("JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid")
def go_settings(p, main, sub):
    p.evaluate(f"localStorage.setItem('vdmMain', JSON.stringify('{main}'))"); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(800)
    p.locator(f"[data-vsub={sub}]").first.click(); p.wait_for_timeout(500)
def setup(p, rit, n=None, late=True):
    M.pick_game(p, "classic"); p.wait_for_timeout(300); p.click(f"[data-rit={rit}]"); p.wait_for_timeout(250)
    if n is not None and p.locator("#suN").count():
        if p.locator("#suAll").count() and p.locator("#suAll").is_checked(): p.locator("#suAll").uncheck(); p.wait_for_timeout(150)
        p.fill("#suN", str(n)); p.locator("#suN").dispatch_event("input"); p.wait_for_timeout(250)
    if rit == "time" and p.locator("#suMin").count(): p.fill("#suMin", "5")
    for c in ("#suSpeed", "#suCombo", "#suTroll"):
        if p.locator(c).count() and p.locator(c).is_checked(): p.locator(c).uncheck()
    if p.locator("#suLate").count() and p.locator("#suLate").is_checked() != late: p.locator("#suLate").click()
    if p.locator("#suAdv").count():                                   # solo el grupo «Elegir» (la prueba contesta tocando; Escuchar trae «Escucha y repite»)
        if not p.locator("[data-am=elegir]").count(): p.click("#suAdv"); p.wait_for_timeout(250)
        for g in ("escribir", "ordenar", "escuchar", "hablar", "tildes"):
            x = p.locator(f"[data-am={g}]")
            if x.count() and "on" in (x.first.get_attribute("class") or "").split(): x.first.click(); p.wait_for_timeout(120)

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context()
        p, u = M.teacher(ctx)
        def seedx(d):
            Tt = d["teachers"][u]; Tt["sets"]["s1"].update({"titulo": "Animales", "n": len(QS), "nx": len(QS), "nw": len(QS), "nq": 0}); Tt["setq"]["s1"] = dict(QS)
            Tt["banned"] = {"b1": {"w": "pede", "createdAt": 1}, "b2": {"w": "Pede ", "createdAt": 2}, "b3": {"w": "zorrito", "createdAt": 3}}
        write_db(p, seedx); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1200)

        # ---------- F0 · Escucha y elige con la imagen automática de la app ----------
        r = p.evaluate("""() => { const pool = ['los pulmones','el corazón','la mano','el pie','la cabeza','el brazo','la pierna','el ojo'], im = {'los pulmones':'im_perro','el corazón':'im_gato','la mano':'im_vaca'};
            let mix = 0, img = 0; for (let i = 0; i < 300; i++) { const I = VQ.preparar({ tipo: 'elegir_audio', texto: 'los pulmones', correcta: ['los pulmones'], auto_incorrectas: true, imgc: ['im_perro'], media: { aud: 'tts' }, _autoImg: 1 }, { pool, imgOf: v => im[v] || '', seed: 'x' + i });
              const n = I.opts.filter(o => o.img).length; if (n && n < I.opts.length) mix++; if (n) img++; } return { mix, img }; }""")
        ok("F0a Escucha y elige (pulmones con imagen, solo 3 palabras con imagen): nunca mezcladas y siempre en palabras", r["mix"] == 0 and r["img"] == 0, r)
        # ---------- G3 · lista sin duplicados (limpieza al abrir) ----------
        p.wait_for_timeout(800); bn = gdb(p, f"teachers/{u}/banned") or {}
        ok("G3a la lista de apodos prohibidos se limpia de duplicados una vez («pede» y «Pede »): se queda el más antiguo", sorted(bn.keys()) == ["b1", "b3"], bn)

        # ---------- G1 · aviso en Ajustes y carrera ----------
        setup(p, "race", 20)
        txt = p.inner_text("#suRepBox") if p.locator("#suRepBox").count() else ""
        ok("G1a Ajustes: aviso «15 palabras y 20 preguntas: cada palabra sale unas 1.3 veces; al repetirse cambia de tipo»", "15 palabras y 20 preguntas" in txt and "1.3" in txt and "cambia de tipo" in txt, txt)
        p.fill("#suN", "12"); p.locator("#suN").dispatch_event("input"); p.wait_for_timeout(300)
        ok("G1b con menos preguntas que palabras no hay aviso (se actualiza al escribir)", p.inner_text("#suRepBox").strip() == "", p.inner_text("#suRepBox"))
        p.fill("#suN", "20"); p.locator("#suN").dispatch_event("input"); p.wait_for_timeout(200)
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p); g = gdb(p, f"rooms/{pin}/game") or {}
        ok("G1c carrera: el set entero entra (las 15 palabras) y la meta son 20 aciertos", len({q.get("ik") for q in g.get("qs", [])}) == 15 and g.get("goal") == 20 and len(g.get("qs", [])) >= 30, (g.get("goal"), len(g.get("qs", []))))
        s1 = stu(ctx, pin, "Ana", "S1"); pick_av(s1); s2 = stu(ctx, pin, "Luis", "S2"); pick_av(s2)
        p.click("#hStart"); s1.wait_for_timeout(4000)
        L1 = play(s1, 32, wrong_at=(3,)); L2 = play(s2, 6)
        okb, fb, same = rules_of(L1, {"ok": 10, "bad": 4})
        ok("G1d carrera: Ana termina con 20 aciertos (con repeticiones) y lo ve: «✔ 20/20»", s1.evaluate("GM._ps().solved.size") == 20 and s1.evaluate("!!GM._ps().fin"), (s1.evaluate("GM._ps().solved.size"), len(L1)))
        nf = sum(1 for _, g0, _ in L1[:11] if not g0)
        ok("G1e las 15 primeras son las 15 palabras (salvo una fallada que vuelve); una acertada no vuelve antes de otras 10; la fallada, no antes de 4", len({k for k, _, _ in L1[:15]}) >= 15 - nf and all(d >= 10 for d in okb) and all(d >= 4 for d in fb), (nf, okb, fb, L1[:16]))
        ok("G1f al repetirse, la palabra sale con otra forma (si le queda alguna sin acertar: js/qgen.js)", same <= 1, (same, [x for x in L1 if [y[0] for y in L1].count(x[0]) > 1]))
        ok("G1g cada alumno con su propio orden", [k for k, _, _ in L1[:6]] != [k for k, _, _ in L2[:6]], ([k for k, _, _ in L1[:6]], [k for k, _, _ in L2[:6]]))
        M.end_game(p); p.wait_for_timeout(600)

        # ---------- G2 · ↩ Volver (contrarreloj, «unirse tarde» apagado) ----------
        setup(p, "time", late=False); p.locator("#suGo").click(); p.wait_for_timeout(1500)
        p.click("#hStart"); s1.wait_for_timeout(3500); s2.wait_for_timeout(500)
        ua, ub = uidOf(s1), uidOf(s2)
        play(s1, 4); sc0 = (gdb(p, f"rooms/{pin}/sc/{ua}") or {}).get("score", 0); n0 = len(gdb(p, f"rooms/{pin}/ans/{ua}") or {})
        ok("G2a Ana tiene puntos y respuestas antes de irse", sc0 > 0 and n0 >= 4, (sc0, n0))
        # mismo móvil: sale a la portada y vuelve con un toque
        s1.evaluate("sessionStorage.removeItem('vdmRoom')"); s1.goto(URL + "?pin=" + pin); s1.wait_for_selector("#jPin"); s1.fill("#jPin", pin); s1.locator("#jPin").dispatch_event("input"); s1.wait_for_timeout(300)
        ok("G2b mismo móvil: «↩ Volver como Ana» en la pantalla de entrada", "Volver como Ana" in s1.inner_text("#jRet"), s1.inner_text("#jRet"))
        s1.click("#jRet"); s1.wait_for_timeout(2500)
        ok("G2c en un toque está otra vez en la partida, con sus puntos (mismo jugador)", s1.evaluate("!!GM._ps() && GM._ps().score") == sc0 and vis(s1, "#sPlay") and uidOf(s1) == ua, (s1.evaluate("GM._ps() && GM._ps().score"), sc0))
        # otro móvil
        s3 = H.page(ctx, "S3", 390, 800); s3.goto(URL + "?pin=" + pin); s3.wait_for_selector("#jPin"); s3.fill("#jPin", pin); s3.locator("#jPin").dispatch_event("input"); s3.wait_for_timeout(300)
        s3.evaluate("sessionStorage.removeItem('vdmDemoUser')")
        ok("G2d otro móvil: botón «↩ Volver» (sin nombre: no es su móvil)", s3.inner_text("#jRet").strip() in ("↩ Volver a mi partida",), s3.inner_text("#jRet"))
        s3.click("#jRet"); s3.wait_for_timeout(1200)
        names = s3.locator("#jRetBox [data-ret]").all_inner_texts()
        ok("G2e elige su nombre entre los de la sala (Ana, Luis)", any("Ana" in x for x in names) and any("Luis" in x for x in names), names)
        s3.locator("#jRetBox [data-ret]", has_text="Ana").click(); s3.wait_for_timeout(1200)
        u3 = uidOf(s3); rq = gdb(p, f"rooms/{pin}/ret/{u3}") or {}
        ok("G2f espera a que el profe le deje volver (ret/{uid} = {from: Ana})", rq.get("from") == ua and "Esperando" in s3.inner_text("#jRetBox"), (rq, s3.inner_text("#jRetBox")))
        p.wait_for_timeout(800)
        ok("G2g el profe ve «Ana quiere volver desde otro móvil» en su pantalla, con ✅ y ✕", vis(p, "#retBox") and "Ana" in p.inner_text("#retBox") and p.locator("#retBox [data-reta]").count() == 1)
        p.locator("#retBox [data-reta]").click(); p.wait_for_timeout(2500)
        sc3 = (gdb(p, f"rooms/{pin}/sc/{u3}") or {}).get("score", 0); n3 = len(gdb(p, f"rooms/{pin}/ans/{u3}") or {}); pl = gdb(p, f"rooms/{pin}/players") or {}
        ok("G2h al aprobar: el móvil nuevo es Ana, con sus puntos y sus respuestas (el informe los junta)", sc3 >= sc0 and n3 >= n0 and (pl.get(u3) or {}).get("name") == "Ana" and ua not in pl, (sc3, sc0, n3, n0, list(pl)))
        s3.wait_for_timeout(1500)
        ok("G2i el móvil nuevo entra en la partida y sigue con sus puntos", vis(s3, "#sPlay") and s3.evaluate("GM._ps() && GM._ps().score") == sc3, s3.evaluate("GM._ps() && GM._ps().score"))
        s1.wait_for_timeout(1500)
        ok("G2j el móvil viejo: «Has entrado desde otro móvil» (sin «Volver a entrar»)", "otro móvil" in s1.inner_text("#lbMsg") and not vis(s1, "#lbRejoin"), s1.inner_text("#lbMsg") if s1.locator("#lbMsg").count() else "")
        ok("G2k el aviso del profe desaparece", not vis(p, "#retBox"))
        # el profe no le deja
        s4 = H.page(ctx, "S4", 390, 800); s4.goto(URL + "?pin=" + pin); s4.wait_for_selector("#jPin"); s4.evaluate("sessionStorage.removeItem('vdmDemoUser')"); s4.fill("#jPin", pin)
        s4.click("#jRet"); s4.wait_for_timeout(1200); s4.locator("#jRetBox [data-ret]", has_text="Luis").click(); s4.wait_for_timeout(1500)
        p.locator("#retBox [data-retn]").click(); s4.wait_for_timeout(2500)
        ok("G2l si el profe no le deja: «El profe no te ha dejado volver» y Luis sigue en su móvil", "no te ha dejado" in s4.inner_text("#jMsg") and ub in (gdb(p, f"rooms/{pin}/players") or {}), s4.inner_text("#jMsg"))
        s4.close(); s3.close(); s1.close(); s2.close()
        M.end_game(p); p.wait_for_timeout(600)

        # ---------- G3 · prohibir desde la sala ----------
        M.new_room(p); setup(p, "dir", 5); p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p)
        s5 = stu(ctx, pin, "Max Lobo", "S5"); pick_av(s5); s6 = stu(ctx, pin, "MaxLobo", "S6"); pick_av(s6); p.wait_for_timeout(900)
        row = p.locator("#hBody .pcard", has_text="Max Lobo").first; row.locator("[data-pm]").click(); p.wait_for_timeout(300)
        p.locator("#menu button", has_text="Prohibir").click(); p.wait_for_timeout(500)
        chips = p.locator("#bnChips [data-bnc]").all_inner_texts()
        ok("G3b prohibir desde la sala: el apodo en trozos (Max · Lobo · Max Lobo) y casilla editable", chips == ["Max", "Lobo", "Max Lobo"] and p.input_value("#bnW") == "Max Lobo", chips)
        p.locator("#bnChips [data-bnc]", has_text="Lobo").first.click(); p.wait_for_timeout(200)
        ok("G3c por defecto «Palabra entera» y la ayuda lo explica", "on" in (p.get_attribute("[data-bm=p]", "class") or "") and "MaxPede" in p.inner_text("#bnHelp"))
        p.click("#bnGo"); p.wait_for_timeout(1500); pl = gdb(p, f"rooms/{pin}/players") or {}; u5, u6 = uidOf(s5), uidOf(s6)
        ok("G3d «Max Lobo» queda rechazado (tiene que cambiar el apodo); «MaxLobo» (una palabra) no", (pl.get(u5) or {}).get("rej") and not (pl.get(u6) or {}).get("rej"), pl)
        rm = gdb(p, f"rooms/{pin}") or {}
        ok("G3e la sala lleva la lista con su modo (banw) y la del servidor (bs = «|lobo|pede|zorrito|»)", {"w": "Lobo"} in (rm.get("banw") or []) and rm.get("bs") == "|lobo|pede|zorrito|", (rm.get("banw"), rm.get("bs")))
        s7 = stu(ctx, pin, "lobo", "S7")
        ok("G3f en el móvil, «lobo» ya no entra (lo dice antes de entrar)", "otro" in s7.inner_text("#jMsg").lower() or "no" in s7.inner_text("#jMsg").lower(), s7.inner_text("#jMsg"))
        s7.close()
        go_settings(p, "class", "ban")
        rows = p.locator("#v_ban [data-bmode]")
        ok("G3g Ajustes → Apodos prohibidos: cada uno con «Palabra entera / ↔ Contiene»", rows.count() == 3 and "Palabra entera" in rows.first.inner_text())
        p.locator("#v_ban .catrow", has=p.locator("input[value='Lobo']")).locator("[data-bmode]").click(); p.wait_for_timeout(1500)
        bl = [x for x in (gdb(p, f"teachers/{u}/banned") or {}).values() if x.get("w") == "Lobo"]
        ok("G3h «↔ Contiene» se guarda (m: c) y ahora «MaxLobo» también queda rechazado", bl and bl[0].get("m") == "c" and ((gdb(p, f"rooms/{pin}/players/{u6}") or {}).get("rej")), bl)
        p.locator("#v_ban [data-new]").fill("LOBO"); p.locator("#v_ban [data-add]").click(); p.wait_for_timeout(600)
        ok("G3i no deja añadir un duplicado («LOBO»)", len([x for x in (gdb(p, f"teachers/{u}/banned") or {}).values() if x.get("w", "").lower() == "lobo"]) == 1)
        s5.close(); s6.close()
        M.end_game(p); p.wait_for_timeout(500)

        # ---------- G6 · avatares ----------
        go_settings(p, "settings", "avs")
        tabs = p.locator("#v_avs [data-avt]").all_inner_texts()
        ok("G6a Ajustes → Avatares: pestañas 🖼 Todos · ➕ Añadir · 🚫 Ocultos", len(tabs) == 3 and "Todos" in tabs[0] and "Añadir" in tabs[1] and "Ocultos" in tabs[2], tabs)
        p.locator("#v_avs [data-avh=a01]").click(); p.wait_for_timeout(800)
        ok("G6b ocultar el perro (a01): sale de «Todos» y aparece en «Ocultos»", (gdb(p, f"teachers/{u}/avoff") or {}).get("a01") is True and p.locator("#v_avs [data-avh=a01]").count() == 0)
        p.locator("#v_avs [data-avt=off]").click(); p.wait_for_timeout(300)
        ok("G6c en «Ocultos» está con 👁 para volver a mostrarlo", p.locator("#v_avs [data-avh=a01]").count() == 1)
        p.locator("#v_avs [data-avt=add]").click(); p.wait_for_timeout(300)
        f = "/tmp/b6-av.png"; open(f, "wb").write(png((200, 40, 40)))
        p.fill("#avNewN", "Robot"); p.set_input_files("#avNewF", f); p.wait_for_timeout(900)
        ok("G6d ➕ Añadir: se abre ✂ Encuadre en cuadrado", vis(p, ".frbox"))
        p.locator(".frbox [data-fx=ok]").click(); p.wait_for_timeout(1500)
        av = gdb(p, f"teachers/{u}/avatars") or {}; aid = next(iter(av), ""); d = (av.get(aid) or {}).get("d", "")
        ok("G6e se guarda pequeño (WebP ≤ 30 KB, 256 px) con su nombre", aid.startswith("u-") and av[aid].get("n") == "Robot" and d.startswith("data:image/webp") and len(d) * .75 <= 30 * 1024, (aid, len(d)))
        p.locator("#v_avs [data-avt=all]").click(); p.wait_for_timeout(300)
        ok("G6f aparece en «Todos» (Míos) con 🚫 y 🗑", p.locator(f"#v_avs [data-avdel='{aid}']").count() == 1)
        setup(p, "dir", 5); p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p)
        rm = gdb(p, f"rooms/{pin}") or {}
        ok("G6g la sala lleva la copia (avs) y los ocultos (avoff)", aid in (rm.get("avs") or {}) and (rm.get("avoff") or {}).get("a01") is True, (list(rm.get("avs") or {}), rm.get("avoff")))
        s8 = stu(ctx, pin, "Teo", "S8")
        ok("G6h en el móvil: el perro no se ofrece y hay pestaña «Clase» con el propio", s8.locator("#avGrid [data-av=a01]").count() == 0 and vis(s8, "#avTabU"))
        s8.click("#avTabU"); s8.wait_for_timeout(300); pick_av(s8, f"#avGrid [data-av='{aid}']")
        ok("G6i Teo entra con el avatar propio (se ve la imagen de la sala)", (gdb(p, f"rooms/{pin}/players/{uidOf(s8)}") or {}).get("av") == aid and (s8.get_attribute("#lbAv", "src") or "").startswith("data:image/webp"))
        p.evaluate(f"localStorage.setItem('vdmMain', JSON.stringify('settings'))"); go_settings(p, "settings", "avs"); p.locator("#v_avs [data-avt=all]").click(); p.wait_for_timeout(300)
        p.locator(f"#v_avs [data-avh='{aid}']").click(); p.wait_for_timeout(1500)
        ok("G6j si el profe lo oculta, quien ya lo tenía ve uno neutro", (s8.get_attribute("#lbAv", "src") or "").startswith("data:image/svg"), (s8.get_attribute("#lbAv", "src") or "")[:30])
        s8.close()
        bad = [e for e in errs if "favicon" not in e]
        ok("Z sin errores de página", not bad, bad[:5])
        b.close()
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); return n == len(res)

if __name__ == "__main__":
    try: sys.exit(0 if run() else 1)
    except Exception: traceback.print_exc(); print(f"\n{sum(1 for _, c in res if c)}/{len(res) + 1} correctas"); sys.exit(1)
