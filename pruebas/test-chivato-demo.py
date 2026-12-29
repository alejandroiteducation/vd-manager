"""VD Manager · v0.39-b6 · §2.50 G4 «Imagen sin palabra» · prueba ANTI-CHIVATO en el modo demo.   python3 test-chivato-demo.py
   Recorre las pantallas donde una imagen es (o lleva a) la respuesta y falla si junto a la imagen aparece su palabra, en el texto visible del
   botón o tarjeta, o en el alt de la imagen. Excepciones (§2.50): el texto va con la imagen cuando es el ENUNCIADO (Elección múltiple con
   enunciado, V/F con su palabra o frase) y en todo lo que se ve después de contestar (aquí se mira antes de contestar).
   A · pieza común (js/vq.js): Elección múltiple con imágenes en las respuestas (a mano y «Opciones: Imagen»), Intrusa, Relaciona en los dos lados,
       🗂 tablero con fichas imagen, 🎲 imagen → palabra · B · 🧲 Actividades de clase (js/tablero.js): Memory y Relaciona imagen ↔ palabra
   C · plantillas (js/ex-core.js): 🧠 Parejas y 🔗 Une con imagen · D · partida de verdad: Classic en el móvil con esas preguntas.
   Necesita la copia con FIREBASE_CONFIG = null en http://localhost:8765/ (como las demás)."""
import sys, os, time, types, traceback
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
W = ["perro", "gato", "vaca"]
CHK = """([sel, words]) => { const root = document.querySelector(sel); if (!root) return ['sin ' + sel]; const bad = [];
  root.querySelectorAll('img').forEach(im => { if (!im.offsetParent && getComputedStyle(im).position !== 'fixed') return;
    const alt = (im.getAttribute('alt') || '').toLowerCase(); if (words.some(w => alt.includes(w))) bad.push('alt «' + alt + '»');
    const ctl = im.closest('button, [data-vqo], [data-vql], [data-vqr], .tb-c, .tb-mc, .exmc, .extile, .exslotb, .opt, [data-o]'); if (!ctl) return;
    const tx = (ctl.innerText || '').toLowerCase(); words.forEach(w => { if (tx.includes(w)) bad.push(w + ' junto a su imagen: «' + tx.trim().replace(/\\s+/g, ' ').slice(0, 50) + '»'); }); });
  return bad; }"""
QS = {
  "e1": {"tipo": "elegir", "texto": "¿Cuál es el animal que ladra?", "correcta": ["el perro"], "incorrectas": ["el gato", "la vaca"], "imgc": ["im_perro"], "imgi": ["im_gato", "im_vaca"], "pos": 1},
  "e2": {"tipo": "elegir", "texto": "", "correcta": ["el gato"], "incorrectas": ["el perro", "la vaca"], "opciones": "imagen", "pos": 2},
  "i1": {"tipo": "intrusa", "correcta": ["la vaca"], "incorrectas": ["el perro", "el gato"], "imgc": ["im_vaca"], "imgi": ["im_perro", "im_gato"], "pos": 3},
  "r1": {"tipo": "relaciona", "pares": [{"a": "perro", "ia": "im_perro", "b": "koer"}, {"a": "gato", "ia": "im_gato", "b": "kass"}, {"a": "vaca", "ia": "im_vaca", "b": "lehm"}], "pos": 4},
  "a1": {"tipo": "auto", "palabra": {"es": "perro", "art": "el", "et": "koer"}, "media": {"img": "im_perro"}, "pos": 5},
  "a2": {"tipo": "auto", "palabra": {"es": "gato", "art": "el", "et": "kass"}, "media": {"img": "im_gato"}, "pos": 6},
  "a3": {"tipo": "auto", "palabra": {"es": "vaca", "art": "la", "et": "lehm"}, "media": {"img": "im_vaca"}, "pos": 7}}
def write_db(p, fn):
    d = p.evaluate(T.DB); fn(d); p.evaluate("(d) => localStorage.setItem('vdmDemoDB', JSON.stringify(d))", d)

def run():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); ctx = b.new_context()
        p, u = M.teacher(ctx)
        def seedx(d):
            Tt = d["teachers"][u]; Tt["sets"]["s1"].update({"titulo": "Animales", "n": len(QS), "nx": len(QS), "nw": 3, "nq": 0}); Tt["setq"]["s1"] = dict(QS)
        write_db(p, seedx); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(1200)
        # ---------- A · pieza común ----------
        p.evaluate("""() => { const d = document.createElement('div'); d.id = 'chkA'; d.style.cssText = 'position:fixed;inset:0;z-index:999;background:#fff;overflow:auto'; document.body.append(d); }""")
        def vq(q, label, extra=None):
            p.evaluate("""([q, ex]) => { const el = document.getElementById('chkA'); el.innerHTML = '<div id=chkQ></div>';
              const I = VQ.preparar(q, Object.assign({ pool: ['el perro', 'el gato', 'la vaca'], grupos: ['ANIMALES', 'COSAS'], imgOf: w => ({ 'el perro': 'im_perro', 'el gato': 'im_gato', 'la vaca': 'im_vaca', perro: 'im_perro', gato: 'im_gato', vaca: 'im_vaca' })[w] || '', seed: 's' }, ex || {}));
              VQ.render(document.getElementById('chkQ'), I, { ans: null }, { interactive: true }); }""", [q, extra])
            p.wait_for_timeout(250); bad = p.evaluate(CHK, ["#chkA", W]); n = p.evaluate("document.querySelectorAll('#chkA img').length")
            ok("A " + label, n > 0 and not bad, (n, bad))
        vq(QS["e1"], "Elección múltiple con enunciado e imagen en cada respuesta: las respuestas, solo la imagen")
        vq(QS["e2"], "Elección múltiple con «Opciones: Imagen»: solo las imágenes")
        vq(QS["i1"], "🕵 Intrusa con imágenes: solo las imágenes")
        vq(QS["r1"], "🔗 Relaciona imagen ↔ palabra: el lado de la imagen sin la palabra")
        vq({"tipo": "clasifica", "grupos_q": [{"g": "ANIMALES", "items": [{"t": "perro", "img": "im_perro"}, {"t": "gato", "img": "im_gato"}]}, {"g": "COSAS", "items": [{"t": "mesa"}, {"t": "silla"}]}]}, "🗂 tablero: la ficha con imagen, sin su palabra")
        vq({"tipo": "auto", "palabra": {"es": "perro", "art": "el", "et": "koer"}, "media": {"img": "im_perro"}, "formas": ["ipick"]}, "🎲 imagen → elige la palabra (vista previa): la imagen sin la palabra", {"auto": "elegir"})
        vq({"tipo": "vf", "vf_modo": "palabra", "correcta": ["el perro"], "media": {"img": "im_perro"}}, "V/F con la palabra: la imagen no es un botón (la palabra es el enunciado: excepción)")
        # ---------- B · 🧲 actividades de clase ----------
        for tipo in ("memory", "relaciona"):
            r = p.evaluate("""(tipo) => { const el = document.getElementById('chkA'); el.innerHTML = '<div id=chkT style="width:1200px;height:700px;position:relative"></div>';
              const src = [{ es: 'perro', art: 'el', et: 'koer', img: 'im_perro' }, { es: 'gato', art: 'el', et: 'kass', img: 'im_gato' }, { es: 'vaca', art: 'la', et: 'lehm', img: 'im_vaca' }];
              const A = LEERSET.aActividad(src, tipo, { pal: 'es', par: 'img' }); if (!A || !A.x) return 'sin actividad ' + JSON.stringify(A && A.falta);
              window._tb = TABLERO.montar(document.getElementById('chkT'), { tipo, x: A.x }, {}); return 'ok'; }""", tipo)
            p.wait_for_timeout(900)
            if tipo == "memory":            # Memory: dar la vuelta a todas las tarjetas sin emparejar (cara visible) antes de mirar
                p.evaluate("() => document.querySelectorAll('#chkT .tb-mc').forEach(x => x.classList.add('up', 'on', 'open'))"); p.wait_for_timeout(200)
            bad = p.evaluate(CHK, ["#chkA", W]); n = p.evaluate("document.querySelectorAll('#chkA img').length")
            ok(f"B 🧲 {tipo} imagen ↔ palabra: la tarjeta de imagen sin la palabra (ni en alt)", r == "ok" and n > 0 and not bad, (r, n, bad))
            p.evaluate("() => { try { window._tb && window._tb.destruir(); } catch (e) {} }")
        # ---------- C · plantillas ----------
        PNG = H.PNG
        for tpl in ("parejas", "une"):
            p.evaluate("""([tpl, png]) => { const el = document.getElementById('chkA'); el.innerHTML = '<div id=chkX></div>';
              VDExCore.play(document.getElementById('chkX'), { name: 'x', tpl, items: [{ a: 'perro', b: '', img: 'k1' }, { a: 'gato', b: '', img: 'k2' }, { a: 'vaca', b: '', img: 'k3' }] }, { imgs: { k1: png, k2: png, k3: png } }); }""", [tpl, PNG])
            p.wait_for_timeout(700)
            if tpl == "parejas": p.evaluate("() => document.querySelectorAll('#chkX .exmc').forEach(x => x.classList.add('open', 'on', 'up'))")
            bad = p.evaluate(CHK, ["#chkA", W]); n = p.evaluate("document.querySelectorAll('#chkA img').length")
            ok(f"C plantilla {tpl} palabra ↔ imagen: la tarjeta de imagen sin la palabra", n > 0 and not bad, (n, bad))
        p.evaluate("() => document.getElementById('chkA').remove()")
        # ---------- D · partida de verdad (Classic, móvil) ----------
        M.pick_game(p, "classic"); p.wait_for_timeout(300); p.click("[data-rit=time]"); p.wait_for_timeout(200); p.fill("#suMin", "5")
        for c in ("#suSpeed", "#suCombo", "#suTroll"):
            if p.locator(c).count() and p.locator(c).is_checked(): p.locator(c).uncheck()
        p.locator("#suGo").click(); p.wait_for_timeout(1500); pin = room(p)
        s = H.page(ctx, "S", 390, 800); s.goto(URL + "?pin=" + pin); s.wait_for_selector("#jPin"); s.fill("#jPin", pin); s.fill("#jName", "Ana"); s.click("#jGo"); s.wait_for_timeout(700)
        s.locator("#avGrid > *").first.click(); s.click("#avGo"); s.wait_for_timeout(900)
        p.click("#hStart"); s.wait_for_timeout(4000)
        seen, badD, kinds = 0, [], set()
        for _ in range(24):
            if seen >= 14: break
            try:
                s.wait_for_selector("#qBox .vqbox, #qBox .opt, #qBox #gIn, #qBox .mt", timeout=8000); s.wait_for_function("!document.querySelector('.sqfr')", timeout=8000); s.wait_for_timeout(250)      # con la franja de la respuesta puesta todavía se ve la de antes, ya contestada
                k = s.evaluate("GM._ps().k"); q = s.evaluate("(k) => GM._ps().g.qs[k]", k)
                kinds.add(q["I"]["tipo"] if q["t"] == "vq" else q["t"])
                bd, ya = s.evaluate("([c, a]) => [eval(c)(a), !!document.querySelector('.sqfr') || ![...document.querySelectorAll('#qBox button, #qBox input')].some(x => !x.disabled)]", [CHK, ["#qBox", W]])
                if ya: s.wait_for_timeout(300); continue      # v0.46-b5.1: ya contestada (Relaciona enseña entonces los nombres, a propósito): se mira solo sin contestar
                seen += 1
                if bd: badD.append((q["I"]["tipo"] if q["t"] == "vq" else q["t"], bd))
                answer(s, q, True); s.wait_for_timeout(500)
                if vis(s, "#qNext"): s.click("#qNext")
                for _ in range(40):
                    if s.evaluate("GM._ps().k") != k and not vis(s, "#qNext"): break
                    s.wait_for_timeout(150)
            except Exception as e: print("   (partida)", str(e)[:140]); s.wait_for_timeout(400)
        ok("D Classic en el móvil (14 preguntas: Elección múltiple, Intrusa, Relaciona y 🎲 con imagen): ninguna imagen con su palabra al lado", seen >= 10 and not badD, (seen, sorted(kinds), badD[:3]))
        bad = [e for e in errs if "favicon" not in e]
        ok("Z sin errores de página", not bad, bad[:5])
        b.close()
    n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); return n == len(res)

if __name__ == "__main__":
    try: sys.exit(0 if run() else 1)
    except Exception: traceback.print_exc(); print(f"\n{sum(1 for _, c in res if c)}/{len(res) + 1} correctas"); sys.exit(1)
