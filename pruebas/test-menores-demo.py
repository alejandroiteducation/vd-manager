"""v0.42-b1.2 · Fallos menores de pruebas-reales.md §4 (1–5, 7, 8 y 11–15), en el modo demo.   python3 test-menores-demo.py
   Partida de verdad con el profesor en español y un alumno en inglés: avisos, eventos, 🎭, verdadero o falso."""
import os, sys, types
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__)); CAP = os.environ.get("CAPTURAS")
def load(name, mod):
    src = open(os.path.join(HERE, name), encoding="utf-8").read(); src = src[:src.index("\ndef run(")]
    m = types.ModuleType(mod); m.__file__ = os.path.join(HERE, name); exec(compile(src, m.__file__, "exec"), m.__dict__); return m
M = load("test-14d2-demo.py", "m14d2"); H = M.H; T = H.T
URL, gdb, join, room, answer = H.URL, H.gdb, H.join, H.room, H.answer; res, errs = [], H.errs
def ok(name, cond, extra=""): res.append(bool(cond)); print(("PASS " if cond else "FAIL ") + name + ("" if cond or extra == "" else "  · " + str(extra)[:500]), flush=True)
def write_db(p, fn): d = p.evaluate(T.DB); fn(d); p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d)
QS = {f"v{i}": {"tipo": "vf", "texto": f"Frase {i}", "vf": i % 2 == 0, "pos": i} for i in range(12)}

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); ctx = b.new_context(locale="es-ES"); p, u = M.teacher(ctx)
        def sem(d):
            t = d["teachers"][u]; t["sets"]["s1"].update({"titulo": "Verdades", "n": 12, "nx": 0, "nw": 0, "nq": 0}); t["setq"]["s1"] = dict(QS)
            t["games"] = {"d1": {"at": 5, "end": 9, "title": "Duelo", "mod": "duel", "gm": "tenis", "rank": [{"n": "Ana – Bea", "pos": "Ana"}]}, "d2": {"at": 4, "end": 9, "title": "Sola", "mod": "ffa", "rank": [{"n": "Ana", "pos": 1, "s": 3}]}}
        write_db(p, sem); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(900)

        # ---------- 1 · tecla sin nombre (autorrelleno de Chrome) ----------
        p.evaluate("VDM.setMain('vlib')"); p.wait_for_timeout(500); n0 = len(errs)
        p.evaluate("document.dispatchEvent(new Event('keydown', { bubbles: true }))"); p.wait_for_timeout(150); ok("1 una pulsación sin tecla no da error en Flashcards", len(errs) == n0, errs[n0:])

        # ---------- 5 · preguntas de cada set al elegir ----------
        M.to_sets(p); p.locator("[data-splay]").first.click(); p.wait_for_timeout(700); p.locator(".gcard[data-game=classic]").click(); p.wait_for_timeout(500)
        ok("5a contador de un set con 12 V/F: «12 preg.» (antes, 0)", p.evaluate("VDM.cuentaSet(Object.assign({ id: 's1' }, VDM.banks().s1))").startswith("12 "), p.evaluate("VDM.cuentaSet(Object.assign({ id: 's1' }, VDM.banks().s1))"))
        p.click("[data-rit=time]"); p.wait_for_timeout(200); p.fill("#suMin", "5"); p.locator("#suTroll").check(); p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p)

        # ---------- 14 · mínimo de alumnos ----------
        x = p.inner_text("#sHost"); ok("14 en Individual, sin nadie: «Hace falta al menos 1 alumno»", "al menos 1 alumno" in x and "al menos 2" not in x)

        # ---------- 2 · pantalla de entrar ----------
        s = H.page(ctx, "S1", 390, 800); s.goto(URL + "?pin=" + pin + "&prueba=1"); s.wait_for_selector("#jPin"); s.wait_for_timeout(1400); a = (s.inner_text("#jRet"), s.inner_text("#jPrev"))
        s.select_option("#lang", "en"); s.wait_for_timeout(300); c = (s.inner_text("#jRet"), s.inner_text("#jPrev"))
        ok("2 «↩ Volver» y el aviso de la vista previa cambian con el idioma; en inglés, «Rejoin»", "Volver" in a[0] and "Rejoin" in c[0] and "Vista previa" in a[1] and "Vista" not in c[1], (a, c))
        s.fill("#jName", "Ana"); s.click("#jGo"); s.wait_for_timeout(700); s.locator("#avGrid > *").first.click(); s.click("#avGo"); s.wait_for_timeout(900)
        p.evaluate("localStorage.setItem('vdmLang', JSON.stringify('es'))"); p.click("#hStart"); s.wait_for_timeout(4500); qs = gdb(p, f"rooms/{pin}/game")["qs"]; uid = H.uidOf(s)
        cur = lambda: qs[s.evaluate("GM._ps().k")]
        def sigue():
            for _ in range(60):
                if s.locator("#gChest.on").count(): s.evaluate("(document.querySelector('#gChest .ch, #gChest [data-u], #gChest button') || {click(){}}).click()")
                if s.locator("#qNext:visible").count(): s.locator("#qNext").click()
                if s.evaluate("(() => { const x = GM._ps(); return !!x && !x.busy && document.querySelectorAll('#qBox [data-vqvf]:not([disabled])').length === 2; })()"): return
                s.wait_for_timeout(200)

        # ---------- 3 · mezcla de idiomas ----------
        for _ in range(3): sigue(); answer(s, cur(), True); s.wait_for_timeout(500)
        p.wait_for_timeout(600); f = [x for x in (gdb(p, f"rooms/{pin}/feed") or {}).values() if x.get("k") == "feedStreak"]; txt = p.inner_text("#dFeed")
        ok("3a «📣 En directo»: el alumno en inglés manda clave y datos; el profesor lo lee en español", f and f[0]["v"]["name"] == "Ana" and p.evaluate("(v) => VDM.t('feedStreak', v)", f[0]["v"]) in txt and f[0]["txt"] not in txt, (f[:1], txt))
        p.evaluate("(pin) => VDM.B.push(`rooms/${pin}/feed`, { t: VDM.B.now(), txt: '<b>viejo</b>', big: false })", pin); p.wait_for_timeout(500); ok("3b un aviso de una web anterior (solo texto) se sigue viendo, sin interpretar", "<b>viejo</b>" in p.inner_text("#dFeed"))
        s.evaluate("(() => { window.__t = []; new MutationObserver(L => L.forEach(m => m.addedNodes.forEach(n => __t.push(n.textContent || '')))).observe(document.body, { childList: true, subtree: true }); })()")
        p.evaluate("(pin) => VDM.B.update(`rooms/${pin}/game`, { ev: { id: 'zz1', type: 'nieve', at: VDM.B.now(), until: VDM.B.now() + 3000, label: 'Racha de Bea', lk: 'ev10', lv: { name: 'Bea' }, by: 'prof', byName: 'El profesor' } })", pin); s.wait_for_timeout(900)
        t1 = " ".join(s.evaluate("__t")); en = s.evaluate("[VDM.t('ev10', { name: 'Bea' }), VDM.t('mdTeacher')]"); ok("3c un evento sale en el idioma del móvil, y «El profesor» también", en[0] in t1 and en[1] in t1 and "El profesor" not in t1, (en, t1[-300:]))
        s.wait_for_timeout(2600); s.evaluate("__t.length = 0"); p.evaluate("([pin, u]) => VDM.B.push(`rooms/${pin}/fx/${u}`, { t: 'jam', kind: 'nieve', from: 'El profesor', prof: true, at: VDM.B.now() })", [pin, uid]); s.wait_for_timeout(900)
        t2 = " ".join(s.evaluate("__t")); ok("3d 🎭 al alumno: «The teacher…»", en[1] in t2 and "El profesor" not in t2, t2[-300:])
        s.wait_for_timeout(8200)
        for _ in range(6):                                                                    # hasta fallar una falsa: la solución se escribe en el móvil
            sigue(); q = cur(); falsa = q["I"]["clave"] is False; answer(s, q, not falsa); s.wait_for_timeout(500)
            if falsa: break
        fb = s.inner_text(".sqfr") + " / " + " ".join(s.locator("#qBox .good").all_inner_texts()) + " / " + s.inner_text("#qFeedback"); ok("3e la solución de un V/F, en verde y en el idioma del alumno («False»)", "False" in fb and "Falso" not in fb, fb)
        if CAP: s.screenshot(path=os.path.join(CAP, "menores-vf-en.png")); p.screenshot(path=os.path.join(CAP, "menores-feed.png"))
        p.locator("#sHost button", has_text=p.evaluate("VDM.t('endNow')")).first.click(); p.wait_for_timeout(500)
        if p.locator("#mOk:visible").count(): p.click("#mOk")
        p.wait_for_timeout(2500); gx = gdb(p, f"teachers/{u}/gamesx") or {}; g = [r["g"] for x in gx.values() for a in (x.get("a") or {}).values() for r in ((a.get("r") or {}).values() if isinstance(a.get("r"), dict) else a.get("r") or []) if r and not r.get("nr")]
        ok("3f en el informe, verdadero o falso en el idioma del profesor", g and set(g) <= {"Verdadero", "Falso"}, g or list(gx.values())[:1])
        s.close()

        # ---------- 12 · historial ----------
        h = p.evaluate("(() => { const d = document.createElement('div'); GM.renderHistory && GM.renderHistory(d); return d.innerText || ''; })()")
        if not h: p.evaluate("VDM.setMain('games')"); p.wait_for_timeout(700); h = p.inner_text("#sDash")
        L = [x for x in h.split("\n") if "jugador" in x]; ok("12 historial: un Partido de dos dice «2 jugadores» y una partida de uno, «1 jugador»", any("2 jugadores" in x for x in L) and any("1 jugador" in x and "1 jugadores" not in x for x in L) and not any("1 jugadores" in x for x in L), L or h[:300])

        # ---------- 4 · traducir: nada igual que el original ----------
        r = p.evaluate("""async () => { const o = VDTranslate.frases; VDTranslate.frases = async ({ texts }) => texts.map(x => ({ text: { koer: 'Koer.', 'el perro': 'koer' }[x], src: 'x' }));
            try { return await VDFrases.traducir([{ id: 'a', campo: 'texto', text: 'koer' }, { id: 'b', campo: 'texto', text: 'el perro' }], { source: 'es', targets: ['et'] }); } finally { VDTranslate.frases = o; } }""") if p.evaluate("!!(window.VDFrases && VDFrases.traducir && window.VDTranslate)") else None
        ok("4 🌐 Traducir no propone «koer → koer» y sí lo demás", r is not None and [x["id"] for x in r] == ["b"], r)

        # ---------- 13 · copiar ----------
        ctx.grant_permissions(["clipboard-read", "clipboard-write"]); p.evaluate("VDM.copyText('Una pregunta para la IA')"); p.wait_for_timeout(200); a = p.inner_text("#toasts"); p.wait_for_timeout(4200); p.evaluate("VDM.copyText('https://x.example/?pin=1')"); p.wait_for_timeout(200); c = p.inner_text("#toasts")
        ok("13 al copiar un texto, «Copiado.»; al copiar un enlace, «Enlace copiado.»", "Copiado." in a and "Enlace" not in a and "Enlace copiado." in c, (a, c))

        # ---------- 7 y 8 · textos ----------
        tx = p.evaluate("['chestPick','chEmpty','roomHelp','groupsHelp','shareHelp'].map(k => VDM.t(k)).join(' | ')"); ok("7 y 8 «caja» en Pick a Box; sin «siguiente fase», «más adelante» ni «la actividad»", "caja" in tx and not any(x in tx for x in ("cofre", "siguiente fase", "Más adelante", "la actividad")), tx)

        # ---------- 15 · Tenis en la Pizarra ----------
        p.evaluate("GM.openBoard()"); p.wait_for_selector("#bdGo"); p.wait_for_timeout(500); (None if p.locator("[data-bank]:checked").count() else p.locator(".bp").first.click()); p.wait_for_timeout(300); ok("5b en la Pizarra, el mismo contador", "12 preg" in p.inner_text(".bpick"), p.inner_text(".bpick")[:200])
        p.locator("[data-bm=tenis]").first.click(); p.wait_for_timeout(300); p.click("#bdGo"); p.wait_for_timeout(900); x = p.inner_text("#sBoard"); ok("15 Tenis en la Pizarra: «Pregunta 1», sin «/ 120»", "Pregunta 1" in x and "Pregunta 1 /" not in x, x[:300])
        b.close()
if __name__ == "__main__":
    try: run()
    except Exception as e:
        import traceback; traceback.print_exc(); ok("excepción", False, str(e)[:300])
    real = [e for e in errs if "favicon" not in e]; ok("sin errores de página", not real, real[:6]); n = sum(res); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
