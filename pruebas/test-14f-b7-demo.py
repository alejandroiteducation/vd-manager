"""VD Manager · v0.39-b7 «🎁 Pick a Box y arreglos» (fase14.md §4t) · ACEPTACIÓN en el modo demo.   python3 test-14f-b7-demo.py
   A 🎁 Pick a Box: ficha (Individual, Equipos, Liga), solo dirigido/contrarreloj, cajas F3, robo a quien elige el alumno, −5 % al fallar, sin fichas.
   B Classic: «🌀 Interferencias» marcada por defecto, sin cajas, con la barra de energía.
   C R1 la pareja nº 0 de la 🎲 Relaciona se marca · R2 relacionar empezando por cualquier lado (🎲 y pieza común) y deseleccionar.
   D Imágenes con artículo («el_perro.png» es la imagen de «perro»).
   E Flashcards: pegar en una columna rellena hacia abajo · «🔗 Completar las que ya hay» (y las que no están, nuevas).
   F ‹ › en la ventana de pregunta (guarda y pasa; Alt+→; «＋» al final).
   G Elegir tarjetas de Flashcards al crear un set (rango 1–21) y «Crear set con estas» (preselección).
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, os, time, types
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
def load(name, mod):
    src = open(os.path.join(HERE, name), encoding="utf-8").read(); src = src[:src.index("\ndef run(")]
    m = types.ModuleType(mod); m.__file__ = os.path.join(HERE, name); exec(compile(src, m.__file__, "exec"), m.__dict__); return m
M = load("test-14d2-demo.py", "m14d2"); A = load("test-14a-demo.py", "m14a")
H = M.H; T = H.T
URL, vis, gdb, join, room, answer = H.URL, H.vis, H.gdb, H.join, H.room, H.answer
res = []; errs = H.errs
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + ("" if cond or extra == "" else "  · " + str(extra)[:300]))
def write_db(p, fn):
    d = p.evaluate(T.DB); fn(d); p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d)
WORDS = [("perro", "koer"), ("gato", "kass"), ("vaca", "lehm"), ("caballo", "hobune"), ("cerdo", "siga"), ("oveja", "lammas"), ("pato", "part"),
         ("gallina", "kana"), ("ratón", "hiir"), ("conejo", "jänes"), ("pez", "kala"), ("pájaro", "lind")]
QS12 = {f"e{i:02d}": {"tipo": "elegir", "texto": f"¿Cómo se dice «{es}»?", "correcta": [et], "incorrectas": [x[1] for x in WORDS if x[1] != et][:3], "pos": i} for i, (es, et) in enumerate(WORDS)}
NUM = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis",
       "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"]
PNG1 = A.PNG1
def ready(s): s.wait_for_selector("#qBox .vqbox, #qBox .opt", timeout=10000)
def sc(p, pin, uid): return (gdb(p, f"rooms/{pin}/sc/{uid}") or {}).get("score", 0)
def uidOf(s): return s.evaluate("JSON.parse(sessionStorage.getItem('vdmDemoUser')).uid")

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context()
        p, u = M.teacher(ctx)
        def seedx(d):
            Tt = d["teachers"][u]; Tt["sets"]["s1"].update({"titulo": "Animales", "n": 12, "nx": 12, "nw": 0, "nq": 0}); Tt["setq"]["s1"] = dict(QS12)
            img = lambda n: {"name": n, "key": n.replace("_", " ").lower(), "w": 1, "h": 1, "size": 10, "createdAt": 1}
            Tt.setdefault("images", {})["im_elperro"] = img("el_perro"); Tt.setdefault("imgdata", {})["im_elperro"] = PNG1
            Tt.setdefault("images", {})["im_lavaca"] = img("La vaca"); Tt["imgdata"]["im_lavaca"] = PNG1
            V = Tt.setdefault("vlib", {}); V.setdefault("s", {})["vn"] = {"name": "Números", "folder": "", "cols": [{"id": "img", "type": "img", "label": "Imagen"}, {"id": "es", "type": "text", "lang": "es", "label": "Español", "art": True, "syl": True}, {"id": "et", "type": "text", "lang": "et", "label": "Eesti"}], "n": 30, "createdAt": 1, "updatedAt": 1}
            V.setdefault("c", {})["vn"] = {f"n{i:02d}": {"v": {"es": w, **({"et": "x" + w} if i >= 5 else {})}, "pos": i} for i, w in enumerate(NUM)}
        write_db(p, seedx); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)

        # ---------- A · Pick a Box ----------
        M.to_sets(p); p.locator("[data-splay]").first.click(); p.wait_for_timeout(700)
        card = p.locator(".gcard[data-game=pick]")
        ok("A1 ficha 🎁 Pick a Box en Elegir juego con Individual, Equipos y Liga", card.count() == 1 and "Pick a Box" in card.inner_text() and card.locator(".chip2").count() == 3, card.inner_text() if card.count() else "")
        ch = dict((k, w) for k, w in p.evaluate("GM._chest()"))
        F3 = {"vacia": 5, "r10": 24, "r25": 22, "r50": 12, "r75": 5, "swap": 11, "bk": 4, "x2": 10, "half": 5, "bkSelf": 2}
        ok("A2 cajas de §2.49 F3 (suman 100; doble 10; vacía 5)", ch == F3, ch)
        card.click(); p.wait_for_timeout(600)
        rits = p.evaluate("[...document.querySelectorAll('[data-rit]')].map(b=>b.dataset.rit)")
        ok("A3 Ajustes: solo dirigido y contrarreloj; «🌀 Interferencias» marcada por defecto", sorted(rits) == ["dir", "time"] and p.locator("#suTroll").is_checked() and "Interferencias" in p.inner_text("label:has(#suTroll)"), (rits,))
        p.click("[data-rit=time]"); p.wait_for_timeout(200); p.fill("#suMin", "5"); p.locator("#suTroll").uncheck()
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p); g = gdb(p, f"rooms/{pin}/game") or {}; qs = g.get("qs") or []
        ok("A4 la partida es Pick a Box (gm pick, pick: 1) con las 12 preguntas", g.get("gm") == "pick" and g.get("pick") == 1 and len(qs) >= 12, (g.get("gm"), g.get("pick"), len(qs)))
        s1 = join(ctx, pin, "Ana", "S1", 390, 800); s2 = join(ctx, pin, "Bea", "S2", 390, 800); u1, u2 = uidOf(s1), uidOf(s2)
        p.click("#hStart"); s1.wait_for_timeout(4500)
        cur = lambda s: qs[s.evaluate("GM._ps().k")]
        # Bea acierta y le sale la caja vacía (Math.random = 0.01)
        s2.evaluate("Math.random = () => 0.01"); ready(s2); answer(s2, cur(s2), True); s2.wait_for_selector("#gChest.on .ch", timeout=8000)
        ok("A5 al acertar: 3 cajas", s2.locator("#gChest .ch").count() == 3)
        s2.evaluate("document.querySelector('#gChest .ch').click()"); s2.wait_for_timeout(2200); b0 = sc(p, pin, u2)
        ok("A6 caja vacía: no pasa nada (Bea conserva sus puntos)", b0 > 0, b0)
        # Ana acierta: robar el 10 % (Math.random = 0.06) y «elige el alumno» → elige a Bea
        s1.evaluate("Math.random = () => 0.06"); ready(s1); answer(s1, cur(s1), True); s1.wait_for_selector("#gChest.on .ch", timeout=8000)
        s1.evaluate("document.querySelector('#gChest .ch').click()"); s1.wait_for_selector("#gChest [data-u]", timeout=5000)
        txt = s1.inner_text("#gChest")
        ok("A7 «Roba el 10 %» y ¿a quién? con la lista (sin ella misma)", "10 %" in txt and s1.locator("#gChest [data-u]").count() == 1 and "Bea" in txt, txt)
        a_before = sc(p, pin, u1); s1.locator(f"#gChest [data-u='{u2}']").click(); s1.wait_for_timeout(2500)
        b1, a1 = sc(p, pin, u2), sc(p, pin, u1); steal = round(b0 * .1)
        ok("A8 Bea pierde el 10 % y Ana lo gana", b1 == b0 - steal and a1 == a_before + steal, (b0, b1, a_before, a1, steal))
        # Ana falla: −5 %
        s1.wait_for_timeout(1500); ready(s1); a2 = sc(p, pin, u1); answer(s1, cur(s1), False); s1.wait_for_timeout(1800)
        a3 = sc(p, pin, u1)
        ok("A9 al fallar pierde el 5 % de sus puntos", a3 == a2 - max(1, round(a2 * .05)), (a2, a3))
        ok("A10 sin fichas de racha ni de venganza (no hay botón ⚡)", s1.locator("#gEvBtn").count() == 0 and s2.locator("#gEvBtn").count() == 0)
        s1.close(); s2.close(); M.end_game(p); M.new_room(p)

        # ---------- B · Classic con 🌀 Interferencias ----------
        M.pick_game(p, "classic")
        ok("B1 Classic: «🌀 Interferencias» marcada por defecto", p.locator("#suTroll").is_checked() and "Interferencias" in p.inner_text("label:has(#suTroll)"))
        p.click("[data-rit=time]"); p.wait_for_timeout(200); p.fill("#suMin", "5"); p.locator("#suGo").click(); p.wait_for_timeout(1500)
        pin = room(p); g = gdb(p, f"rooms/{pin}/game") or {}; qs = g.get("qs") or []
        s1 = join(ctx, pin, "Cris", "S3", 390, 800); p.click("#hStart"); s1.wait_for_timeout(4500)
        ok("B2 con interferencias: barra de energía (antes se apagaba con el troleo)", g.get("troll") is True and s1.evaluate("!!GM._ps().dp"), g.get("troll"))
        ready(s1); answer(s1, qs[s1.evaluate("GM._ps().k")], True); s1.wait_for_timeout(2500)
        ok("B3 Classic no abre cajas al acertar", not vis(s1, "#gChest.on"))
        s1.close(); M.end_game(p); M.new_room(p)

        # ---------- C · R1 / R2 ----------
        p.evaluate("""() => { const el = document.createElement('div'); el.id = 'tR'; document.body.append(el);
          window.__pick = null; window.__st = {}; const q = { t: 'match', pr: [{ l: { tx: 'cero' }, r: '0' }, { l: { tx: 'uno' }, r: '1' }, { l: { tx: 'dos' }, r: '2' }], ro: [2, 0, 1] };
          window.__q = q; GM.kit.renderQ(el, q, window.__st, { interactive: true, onPick: v => { window.__pick = v; } }); }""")
        p.click("#tR [data-l='0']"); p.click("#tR [data-r='0']"); p.wait_for_timeout(200)
        ok("C1 (R1) la pareja nº 0 queda marcada (verde y bloqueada)", "ok" in (p.get_attribute("#tR [data-l='0']", "class") or "") and p.locator("#tR [data-l='0']").is_disabled())
        p.click("#tR [data-r='2']"); p.click("#tR [data-r='2']"); p.wait_for_timeout(100)
        ok("C2 (R2) tocar dos veces la misma la deselecciona", p.locator("#tR .sel").count() == 0)
        p.click("#tR [data-r='1']"); p.click("#tR [data-l='1']"); p.wait_for_timeout(500)
        ok("C3 (R2) empezar por la derecha también une la pareja", "ok" in (p.get_attribute("#tR [data-l='1']", "class") or ""))
        p.click("#tR [data-l='2']"); p.click("#tR [data-r='2']"); p.wait_for_timeout(300)
        pk = p.evaluate("window.__pick")
        ok("C4 terminada: sin fallos y las parejas probadas en orden [izq, der]", pk and pk.get("miss") == 0 and pk.get("p") == [[0, 0], [1, 1], [2, 2]], pk)
        r = p.evaluate("""() => { const el = document.getElementById('tR'); let out = null;
          const I = VQ.preparar({ tipo: 'relaciona', pares: [{ a: 'uno', b: 'üks' }, { a: 'dos', b: 'kaks' }, { a: 'tres', b: 'kolm' }] }, { seed: 's' }); const st = {};
          VQ.render(el, I, st, { interactive: true, onAnswer: v => { out = v; } });
          const R = i => el.querySelector(`[data-vqr="${i}"]`), L = i => el.querySelector(`[data-vql="${i}"]`);
          R(0).click(); const selR = R(0).classList.contains('sel'); L(0).click(); R(1).click(); L(2).click(); const cleared = !el.querySelector('.sel'); R(1).click(); L(1).click(); L(2).click(); R(2).click();
          return { selR, cleared, out, miss: st.miss || 0 }; }""")
        ok("C5 (R2) pieza común: la derecha se marca y se une empezando por ella; un fallo cuenta y desmarca las dos", r["selR"] and r["cleared"] and r["out"] and r["out"].get("miss") == 1, r)
        p.evaluate("document.getElementById('tR').remove()")

        # ---------- D · imágenes con artículo ----------
        d = p.evaluate("[VDM.imgsByKey('perro'), VDM.imgsByKey('el perro'), VDM.imgsByKey('vaca'), VDM.imgsByKey('la vaca')]")
        ok("D1 «el_perro» y «La vaca» son las imágenes de «perro» y «vaca» (con y sin artículo)", "im_elperro" in d[0] and "im_elperro" in d[1] and "im_lavaca" in d[2] and "im_lavaca" in d[3], d)

        # ---------- E · Flashcards: pegar hacia abajo y completar ----------
        A.open_set(p, "Números"); A.paste_into(p, "#vlEd tbody tr[data-id]:not(.blank) [data-v=et]", "null\nüks\nkaks"); p.wait_for_timeout(1500)
        C = A.cards(p, u, "vn")
        ok("E1 pegar 3 líneas en la casilla de estonio de la fila 1 rellena las filas 1–3 (sin filas nuevas)", len(C) == 30 and [c["v"].get("et") for c in C[:4]] == ["null", "üks", "kaks", None], [c["v"].get("et") for c in C[:4]] + [len(C)])
        p.click("#vlEdPaste"); p.wait_for_timeout(300); p.select_option("#vlPPmode", "fill"); p.fill("#vlPPt", "tres ; kolm\ncuatro ; neli\ncien ; sada"); p.wait_for_timeout(500)
        sm = p.inner_text("#vlPPsum")
        ok("E2 «Completar las que ya hay»: 2 se completan y 1 no está (aviso con la palabra)", "2" in sm and "cien" in sm, sm)
        p.click("#vlPPok"); p.wait_for_timeout(1600); C = A.cards(p, u, "vn"); byes = {c["v"]["es"]: c["v"].get("et") for c in C}
        ok("E3 tres → kolm y cuatro → neli en su tarjeta; «cien» se añade nueva", byes.get("tres") == "kolm" and byes.get("cuatro") == "neli" and byes.get("cien") == "sada" and len(C) == 31, (byes.get("tres"), byes.get("cuatro"), byes.get("cien"), len(C)))
        ok("E4 la barra de selección tiene «🎮 Crear set con estas»", p.locator("#vlEdSelSet").count() == 1)
        p.click("#vlEdBack"); p.wait_for_timeout(500)

        # ---------- G · elegir tarjetas ----------
        M.to_sets(p); n0 = len(gdb(p, f"teachers/{u}/sets") or {})
        p.evaluate("VDM.newSetFrom(['vn'], null)"); p.wait_for_selector("#nsFcCards .fcpkh", timeout=8000)
        ok("G1 «Desde Flashcards»: «Todas las tarjetas (31)» por defecto", "31" in p.inner_text("#nsFcCards"), p.inner_text("#nsFcCards"))
        p.click("#nsFcCards [data-fcp=tog]"); p.fill("#fcpA", "1"); p.fill("#fcpB", "21"); p.click("#nsFcCards [data-fcp=range]"); p.wait_for_timeout(300)
        ok("G2 rango 1–21 → «21 de 31 tarjetas»", "21 de 31" in p.inner_text("#nsFcCards .fcpkh"), p.inner_text("#nsFcCards .fcpkh"))
        p.fill("#nsTitle", "Del 0 al 20"); p.click("#nsGo"); p.wait_for_timeout(2000)
        S = gdb(p, f"teachers/{u}/sets") or {}; new = [k for k, h in S.items() if h.get("titulo") == "Del 0 al 20"]
        qn = len(gdb(p, f"teachers/{u}/setq/{new[0]}") or {}) if new else 0
        ok("G3 el set nuevo tiene solo las 21 tarjetas elegidas", len(S) == n0 + 1 and qn == 21, (len(S), n0, qn))
        if vis(p, "#seWin.on"): p.keyboard.press("Escape")
        M.to_sets(p); p.evaluate("VDM.newSetFrom(['vn'], new Set(['uno', 'dos', 'tres']))"); p.wait_for_selector("#nsFcCards .fcpkh", timeout=8000); p.wait_for_timeout(400)
        ok("G4 «Crear set con estas» llega con las marcadas (3 de 31)", "3 de 31" in p.inner_text("#nsFcCards .fcpkh"), p.inner_text("#nsFcCards .fcpkh"))

        # ---------- F · ‹ › en la ventana de pregunta ----------
        M.to_sets(p); p.locator("#bList .s14card", has=p.locator(".bname", has_text="Animales")).first.locator("[data-sedit]").click(); p.wait_for_selector("#pSetEd #seList .serow"); p.wait_for_timeout(400)
        p.locator("#seList .serow").first.locator("[data-qopen]").click(); p.wait_for_selector("#seWin.on")
        ok("F1 ‹ 1 / 12 › en la barra; ‹ desactivado en la primera", "1 / 12" in p.inner_text("#seWin .sewnav") and p.locator("#seWin [data-w=navp]").is_disabled())
        p.click("#seWin [data-w=navn]"); p.wait_for_timeout(400)
        ok("F2 › pasa a la pregunta 2 sin cerrar (sin cambios, sin guardar)", "2 / 12" in p.inner_text("#seWin .sewnav") and vis(p, "#seWin.on") and p.locator("#seList .serow.secur").count() == 1)
        p.fill("#swTime", "33"); p.keyboard.press("Alt+ArrowRight"); p.wait_for_timeout(1200)
        qs2 = gdb(p, f"teachers/{u}/setq/s1") or {}; o = sorted(qs2.items(), key=lambda kv: kv[1].get("pos", 0))
        ok("F3 con cambios, Alt+→ guarda y pasa a la 3", o[1][1].get("tiempo") == 33 and "3 / 12" in p.inner_text("#seWin .sewnav"), (o[1][1].get("tiempo"), p.inner_text("#seWin .sewnav")))
        p.click("#seWin [data-w=navp]"); p.wait_for_timeout(400)
        ok("F4 ‹ vuelve a la 2 (con su tiempo guardado)", "2 / 12" in p.inner_text("#seWin .sewnav") and p.input_value("#swTime") == "33")
        for _ in range(10): p.click("#seWin [data-w=navn]"); p.wait_for_timeout(150)
        ok("F5 en la última, › se apaga (v0.42-b1.2: antes creaba una nueva)", "12 / 12" in p.inner_text("#seWin .sewnav") and p.locator("#seWin [data-w=navn]").is_disabled())
        p.keyboard.press("Escape"); p.wait_for_timeout(300)
        b.close()

if __name__ == "__main__":
    try: run()
    except Exception as e:
        import traceback; traceback.print_exc(); res.append(("excepción: " + str(e)[:200], False))
    bad = [n for n, c in res if not c]; real = [e for e in errs if "favicon" not in e]
    if real: print("Errores de página:", real[:10])
    res.append(("sin errores de página", not real))
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
