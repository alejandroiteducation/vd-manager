"""VD Manager · v0.39-b3 «Arreglos» (parte A de §2.48 de fase14.md) · ACEPTACIÓN en el modo demo.   python3 test-14f-b3-demo.py
   A. 🧲 carpetas: ⋯ en la carpeta (editar, mover, borrar) y el aviso de borrar cuenta los sets Y las actividades de clase (que suben a la carpeta de arriba).
   B. Portadas: sin portada elegida, la tarjeta enseña la primera imagen (sets: la de la primera pregunta; 🧲: el fondo; Flashcards: la primera tarjeta),
      guardada en la cabecera (pa, paAt) y recalculada al cambiar el set · «🖼 Portada» en el editor de Flashcards (se elige, se ve, se quita).
   C. Casilla de entrar: «NOMBRE» (ET «NIMI»).
   D. Ver la respuesta correcta: en Classic (contrarreloj), al fallar se ven la suya tachada y la correcta, y espera a «Continuar ▶» (Intro también);
      sigue sola a los 12 s.
   E. «➕ Unirse» en la pantalla de la partida: QR, PIN y quién entra; un alumno entra a mitad de partida; con «unirse tarde» apagado, avisa y deja entrar.
   F. Fleet Hunter: el nombre nuevo en la ficha · en el móvil (390 px) la casilla de escribir no pierde el foco mientras se escribe · si la máquina
      juega por el alumno (relevo), «✋ Vuelvo a jugar yo» le devuelve el turno.
   (El Tenis variado, la pausa larga tras un fallo y los tramos del relevo se prueban en test-tenis.js y test-flota.js.)
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, json, os, re, time, types, traceback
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
def live_set(writer, path, val, others=()):
    """escribe en la base demo «en vivo» desde una página (las demás se enteran por el canal) y avisa también a las otras"""
    writer.evaluate("([path, val]) => { const K = 'vdmDemoDB', d = JSON.parse(localStorage.getItem(K) || '{}'), s = path.split('/'); let o = d; for (let i = 0; i < s.length - 1; i++) { if (typeof o[s[i]] !== 'object' || o[s[i]] === null) o[s[i]] = {}; o = o[s[i]]; } if (val === null) delete o[s[s.length - 1]]; else o[s[s.length - 1]] = val; localStorage.setItem(K, JSON.stringify(d)); new BroadcastChannel('vdmDemo').postMessage(1); }", [path, val])
    for o in others: o.evaluate("new BroadcastChannel('vdmDemo').postMessage(1)")
def menu_click(p, label):
    p.locator("#menu button[data-i]", has_text=label).first.click(); p.wait_for_timeout(300)
PNG = H.PNG

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        ctx = b.new_context()
        p, u = M.teacher(ctx)
        now = int(time.time() * 1000)
        def seedx(d):
            Tt = d["teachers"][u]
            Tt.setdefault("setfolders", {})["f1"] = {"name": "7.º Cuerpo", "parent": "", "img": "", "order": 1}
            Tt["sets"]["s1"]["carpeta"] = "f1"
            Tt["sets"]["cl1"] = {"motor": "cl", "creacion": "clase", "tipo": "relaciona", "titulo": "Animales 🧲", "carpeta": "f1", "n": 3, "createdAt": 1, "updatedAt": 5}
            Tt["sets"]["cl2"] = {"motor": "cl", "creacion": "clase", "tipo": "marcas", "titulo": "Mapa 🧲", "carpeta": "f1", "n": 3, "createdAt": 1, "updatedAt": 5}
            Tt.setdefault("setx", {})["cl1"] = {"pares": [{"a": {"t": "perro"}, "b": {"t": "koer"}}, {"a": {"t": "gato"}, "b": {"t": "kass"}}, {"a": {"t": "vaca"}, "b": {"t": "lehm"}}]}
            Tt["setx"]["cl2"] = {"fondo": "im_vaca", "marcas": [{"x": 10, "y": 10, "c": {"t": "a"}}, {"x": 50, "y": 50, "c": {"t": "b"}}, {"x": 80, "y": 20, "c": {"t": "c"}}], "modo": "etiqueta"}
            Tt.setdefault("vlib", {}).setdefault("s", {})["v1"] = {"name": "Animales FC", "folder": "", "cols": [{"id": "c1", "type": "text", "label": "Español", "lang": "es"}, {"id": "c2", "type": "text", "label": "Eesti", "lang": "et"}], "n": 2, "order": 1, "createdAt": 1, "updatedAt": 1}
            Tt["vlib"].setdefault("c", {})["v1"] = {"k0": {"v": {"c1": "casa", "c2": "maja"}, "pos": 0}, "k1": {"v": {"c1": "gato", "c2": "kass"}, "img": "im_gato", "pos": 1}}
        write_db(p, seedx); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1200)

        # ---------- B (sets). portada automática = la primera imagen ----------
        M.to_sets(p); p.wait_for_timeout(1500)
        p.locator("#bFolders [data-fopen=f1]").first.click(); p.wait_for_timeout(1500)
        h = gdb(p, f"teachers/{u}/sets/s1") or {}
        ok("B1 set sin portada: la tarjeta enseña la imagen de su primera pregunta con imagen (pa guardada en la cabecera con paAt)", h.get("pa") == "im_perro" and h.get("paAt") == h.get("updatedAt", 0) and p.locator("[data-sid=s1] .bcov img[data-img=im_perro]").count() == 1, h)
        write_db(p, lambda d: (d["teachers"][u]["setq"]["s1"]["a1"]["media"].update({"img": "im_gato"}), d["teachers"][u]["sets"]["s1"].update({"updatedAt": 99})))
        p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1000); M.to_sets(p); p.locator("#bFolders [data-fopen=f1]").first.click(); p.wait_for_timeout(1800)
        h = gdb(p, f"teachers/{u}/sets/s1") or {}
        ok("B2 si el set cambia (updatedAt), la portada automática se recalcula una vez", h.get("pa") == "im_gato" and h.get("paAt") == 99 and p.locator("[data-sid=s1] .bcov img[data-img=im_gato]").count() == 1, h)

        # ---------- A. 🧲 carpetas ----------
        T.nav(p, "cl", "Actividades de clase"); p.wait_for_timeout(500)
        ok("A1 la carpeta de 🧲 tiene ⋯", p.locator("#clFolders [data-clfmore=f1]").count() == 1)
        p.locator("#clFolders [data-clf=f1]").first.click(); p.wait_for_timeout(1500)
        h2 = gdb(p, f"teachers/{u}/sets/cl2") or {}
        ok("B3 🧲 sin portada: la tarjeta enseña el fondo de la actividad", h2.get("pa") == "im_vaca" and p.locator("[data-sid=cl2] .bcov img[data-img=im_vaca]").count() == 1, h2)
        p.locator("[data-clcrumb='']").first.click(); p.wait_for_timeout(400)
        p.locator("#clFolders [data-clfmore=f1]").click(); p.wait_for_timeout(300)
        items = [x.inner_text() for x in p.locator("#menu button[data-i]").all()]
        ok("A2 ⋯ de la carpeta: editar, mover y borrar (como en Sets)", len(items) == 3, items)
        menu_click(p, items[2]); txt = p.inner_text("#mbox")
        ok("A3 el aviso de borrar cuenta también las actividades de clase («1 set, 2 actividades de clase»)", "2 actividades de clase" in txt and "1 set" in txt, txt)
        p.locator("#mbox .btn.bad, #mbox .btn.acc").last.click(); p.wait_for_timeout(1200)
        S = gdb(p, f"teachers/{u}/sets") or {}
        ok("A4 al borrar, las actividades y el set pasan a la carpeta de arriba y la lista de 🧲 las enseña", all((S.get(k) or {}).get("carpeta", "") == "" for k in ("s1", "cl1", "cl2")) and not (gdb(p, f"teachers/{u}/setfolders/f1")) and p.locator("#clList .s14card").count() == 2, ({k: (S.get(k) or {}).get("carpeta") for k in ("s1", "cl1", "cl2")}, gdb(p, f"teachers/{u}/setfolders"), [x.get_attribute("data-sid") for x in p.locator("#clList [data-sid]").all()], p.inner_text("#pCl")[:200]))

        # ---------- B (Flashcards) ----------
        T.nav(p, "vlib", "Flashcards"); p.wait_for_timeout(1800)
        v1 = gdb(p, f"teachers/{u}/vlib/s/v1") or {}
        ok("B4 Flashcards sin portada: se ve la imagen de la primera tarjeta que tiene (pa)", v1.get("pa") == "im_gato" and p.locator("#vlPane img[data-img=im_gato]").count() >= 1, v1)
        p.locator("#vlPane [data-k]", has_text="Animales FC").first.dblclick(); p.wait_for_selector("#vlEdTitle"); p.wait_for_timeout(500)
        ok("B5 editor de Flashcards: botón «🖼 Portada»", vis(p, "#vlEdCover") and "Portada" in p.inner_text("#vlEdCover"))
        p.click("#vlEdCover"); p.wait_for_selector("#cvL"); p.locator("#cvL [data-id=im_vaca]").click(); p.wait_for_timeout(800)
        v1 = gdb(p, f"teachers/{u}/vlib/s/v1") or {}
        ok("B6 se elige la portada (cover) y se ve en la cabecera del editor", v1.get("cover") == "im_vaca" and p.locator("#vlEdCovI img[data-img=im_vaca]").count() == 1, v1)
        p.click("#vlEdBack"); p.wait_for_timeout(700)
        ok("B7 en la lista manda la portada elegida", p.locator("#vlPane img[data-img=im_vaca]").count() >= 1)

        # ---------- C. NOMBRE ----------
        s0 = H.page(ctx, "S0", 390, 800); s0.goto(URL + "?pin=123456"); s0.wait_for_selector("#jName")
        ph = s0.get_attribute("#jName", "placeholder")
        s0.evaluate("V => 0") if False else None
        ok("C1 la casilla para entrar dice «NOMBRE»", ph == "NOMBRE", ph); s0.close()

        # ---------- D. ver la respuesta correcta + E. ➕ Unirse ----------
        M.pick_game(p, "classic"); p.wait_for_timeout(300)
        p.click("[data-rit=time]"); p.wait_for_timeout(200); p.fill("#suMin", "5")
        for c in ("#suSpeed", "#suCombo"):
            if p.locator(c).count(): p.locator(c).uncheck()
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p); g = gdb(p, f"rooms/{pin}/game") or {}; qs = g.get("qs") or []
        ana = join(ctx, pin, "Ana B", "AnaB", 390, 800); ua = uidOf(ana)
        p.click("#hStart"); ana.wait_for_timeout(4500)
        ana.wait_for_selector("#qBox .vqbox, #qBox .opt, #qBox #gIn"); k0 = ana.evaluate("GM._ps().k"); q0 = qs[k0]
        answer(ana, q0, False); ana.wait_for_timeout(700)
        # v0.46-b3 (Alejandro, 28/12): la respuesta en una franja; 2 s sin poder tocar y, si nadie toca, sigue sola a los 4 s (12 s si hay una explicación que leer)
        nx = vis(ana, "#qNext"); bien_ = ana.locator("#qBox .good, #qFeedback .sol").count(); ana.wait_for_timeout(2300)
        ok("D1 al fallar: franja roja, la correcta a la vista y el botón para seguir; a los 3 s sigue ahí", nx and vis(ana, ".sqfr.mal") and bien_ >= 1 and ana.evaluate("GM._ps().k") == k0 and vis(ana, "#qNext"), (nx, bien_, k0, q0.get("t")))
        ana.click("#qNext"); ana.wait_for_timeout(1500)
        k1 = ana.evaluate("GM._ps().k"); moved = not vis(ana, "#qNext")
        ok("D2 «Toca para seguir» pasa a la siguiente pregunta", moved, (k0, k1))
        ana.wait_for_selector("#qBox .vqbox, #qBox .opt, #qBox #gIn"); answer(ana, qs[ana.evaluate("GM._ps().k")], False); ana.wait_for_timeout(2500)
        if vis(ana, "#qNext"): ana.keyboard.press("Enter"); ana.wait_for_timeout(900)
        ok("D3 también con Intro", not vis(ana, "#qNext"))
        ana.wait_for_selector("#qBox .vqbox, #qBox .opt, #qBox #gIn"); answer(ana, qs[ana.evaluate("GM._ps().k")], False); kz = qs[ana.evaluate("GM._ps().k")]; ana.wait_for_timeout(13500 if (kz.get("I") or {}).get("expl") or kz.get("x") else 5600)
        ok("D4 si no toca nada, sigue sola a los 4 s (12 si hay explicación)", not vis(ana, ".sqfr"))
        # E
        ok("E1 en la partida, la barra del profesor tiene «➕ Unirse»", p.locator("#hTools [data-mdtool=join]").count() == 1)
        p.locator("#hTools [data-mdtool=join]").click(); p.wait_for_timeout(800)
        txt = p.inner_text("#mbox")
        ok("E2 la ventana enseña el QR, el PIN y quién está jugando, sin parar la partida", p.locator("#mbox .rqrsvg").count() == 1 and pin[:3] in txt.replace(" ", "") and "Ana B" in txt and (gdb(p, f"rooms/{pin}/game/st")) == "play", txt[:200])
        bea = join(ctx, pin, "Bea B", "BeaB", 390, 800); p.wait_for_timeout(2200)
        ok("E3 un alumno entra a mitad de partida y aparece en la ventana", "Bea B" in p.inner_text("#mbox") and vis(bea, "#sPlay.on"))
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        live_set(p, f"rooms/{pin}/game/late", False, others=(ana,)); live_set(p, f"rooms/{pin}/game/inP", {ua: True, uidOf(bea): True}, others=(ana,)); p.wait_for_timeout(800)
        cai = join(ctx, pin, "Cai B", "CaiB", 390, 800); p.wait_for_timeout(1500)
        p.locator("#hTools [data-mdtool=join]").click(); p.wait_for_timeout(1200); txt = p.inner_text("#mbox")
        ok("E4 con «unirse tarde» apagado: avisa y quien llega sale «esperando» con «✅ Dejar entrar»", "Dejar entrar" in txt and "Cai B" in txt and p.locator("#mbox [data-jin]").count() == 1, txt[:300])
        p.locator("#mbox [data-jin]").click(); p.wait_for_timeout(2500)
        ok("E5 «✅ Dejar entrar» desde la ventana: entra en la partida", vis(cai, "#sPlay.on") and "Cai B" in p.inner_text("#mbox"))
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        M.end_game(p); ana.close(); bea.close(); cai.close()

        # ---------- F. Fleet Hunter ----------
        M.new_room(p); M.to_sets(p); p.locator("[data-splay]").first.click(); p.wait_for_timeout(700)
        card = p.inner_text(".gcard[data-game=flota]")
        ok("F1 la ficha se llama «Fleet Hunter»", "Fleet Hunter" in card and "flota" not in card.lower().split("\n")[0], card[:80])
        p.locator(".gcard[data-game=flota]").click(); p.wait_for_timeout(600)
        p.locator("[data-mod=duel]").click(); p.wait_for_timeout(200); p.locator("[data-flm=bot]").click(); p.wait_for_timeout(200); p.check("#suFlAuto"); p.wait_for_timeout(200)
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p); g = gdb(p, f"rooms/{pin}/game") or {}; qs = g.get("qs") or []
        ana = join(ctx, pin, "Ana F", "AnaF", 390, 800); ua = uidOf(ana)
        p.click("#hStart"); p.wait_for_timeout(7000)
        # F2: casilla de escribir: el foco no se pierde mientras se escribe (390 px)
        t0, typed, kept = time.time(), 0, None
        while time.time() - t0 < 150 and kept is None:
            st = M.ms_state(ana)
            if st and st["who"] == st["me"] and st["hasQ"]:
                if ana.locator("#flQ input:not([type=checkbox])").count():
                    ana.evaluate("() => { const i = document.querySelector('#flQ input:not([type=checkbox])'); i.dataset.probe = '1'; i.focus(); }")
                    good = True
                    for _ in range(8):
                        ana.keyboard.type("a"); ana.wait_for_timeout(250); typed += 1
                        good = good and ana.evaluate("() => { const a = document.activeElement; return !!(a && a.dataset && a.dataset.probe); }")
                    kept = good; break
                else:
                    try: answer(ana, qs[st["qi"]], True, "#flQq" if ana.locator("#flQq").count() else "#flQ")
                    except Exception: pass
                    ana.wait_for_timeout(900)
            # v0.46-b3: el tablero sale después de la respuesta (1,5 s), no a la vez
            if ana.locator("#flRiv button[data-flc]:visible").count():
                ana.locator("#flRiv button[data-flc]:visible").first.click(); ana.wait_for_timeout(200)
                if ana.locator("#flFire:not([disabled])").count(): ana.locator("#flFire").click()
            ana.wait_for_timeout(300)
        ok("F2 Fleet Hunter en el móvil (390 px): mientras escribe, la casilla no pierde el foco (8 letras seguidas)", kept is True, (kept, typed))
        # F3–F5: relevo de la máquina y «✋ Vuelvo a jugar yo»
        mid = [k for k in (gdb(p, f"rooms/{pin}/game/mt") or {})][0]
        n = len([x for x in (gdb(p, f"rooms/{pin}/fr/{mid}") or {}) if str(x).isdigit()]) if isinstance(gdb(p, f"rooms/{pin}/fr/{mid}"), dict) else len([x for x in (gdb(p, f"rooms/{pin}/fr/{mid}") or []) if x])
        bot = p.evaluate("FL.mkBot('med')"); bot.update({"from": n, "at": int(time.time() * 1000)})
        live_set(p, f"rooms/{pin}/game/mt/{mid}/tk/{ua}", bot, others=(ana,))
        t0, saw = time.time(), False
        while time.time() - t0 < 90 and not saw:
            saw = vis(ana, "#tkBack") and "máquina juega por ti" in ana.inner_text("#flTkB"); ana.wait_for_timeout(500)
        ok("F3 si la máquina juega por el alumno: «La máquina juega por ti» y «✋ Vuelvo a jugar yo» (todo el rato)", saw)
        ana.click("#tkBack"); t0, back = time.time(), False
        while time.time() - t0 < 45 and not back:
            tk = gdb(p, f"rooms/{pin}/game/mt/{mid}/tk/{ua}") or {}; st = M.ms_state(ana)
            back = tk.get("to") is not None and st and st["who"] == st["me"] and (st["hasQ"] or ana.locator("#flQ .vqbox, #flQ .opt, #flQ input").count() > 0)
            ana.wait_for_timeout(600)
        tk = gdb(p, f"rooms/{pin}/game/mt/{mid}/tk/{ua}") or {}
        ok("F4 al pulsarlo, el árbitro cierra el tramo de la máquina (tk.to) y le vuelve a salir su pregunta", back, tk)
        ok("F5 …y la máquina ya no juega por él (sin el botón)", not vis(ana, "#tkBack"))
        M.end_game(p); ana.close()

        bad = [e for e in errs if "favicon" not in e]
        ok("Z sin errores de página", not bad, bad[:4])
        b.close()
    n_ok = sum(1 for _, c in res if c)
    print(f"\n{n_ok}/{len(res)} correctas")
    sys.exit(0 if n_ok == len(res) else 1)

if __name__ == "__main__":
    try: run()
    except Exception:
        traceback.print_exc(); print(f"\n{sum(1 for _, c in res if c)}/{len(res) + 1} correctas"); sys.exit(1)
