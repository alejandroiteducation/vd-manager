"""Fase 12D · Historia: recompensas. XP/monedas/nivel, insignias, racha (día y semana), cofre con cromo para el álbum,
   tienda del avatar por capas (comprar, ponerse, bloqueado por insignia), comprar vida, 🔁 Repasar (Leitner) y ranking del grupo.
   Modo demo. python3 test-12d-demo.py [d|m|all]"""
import sys, json, os, time, datetime, traceback
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/pw-browsers")
from playwright.sync_api import sync_playwright
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(globals().get("__file__", _s.argv[0])))); import movil44      # v0.44: en el móvil, lo que ha pasado a ➕ y ⋯
HERE = os.path.dirname(os.path.abspath(__file__))
ns = {"__file__": os.path.join(HERE, "test-12c-demo.py")}; exec(open(os.path.join(HERE, "test-12c-demo.py")).read().split("\ndef run(mobile):")[0], ns)
login, nav, step, nxt, db, dbset, uid, as_student, reopen, nodebtn, play_all, W1, W2 = [ns[k] for k in "login nav step nxt db dbset uid as_student reopen nodebtn play_all W1 W2".split()]
res = []; errs = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
CFG = {"stars": [60, 80, 95], "lives": {"mode": "global", "n": 3, "refill": 30, "ya": 1}, "streak": {"mode": "day", "n": 3, "skipWe": True}, "tildeFrom": 3, "rank": True, "langB": "et", "shop": {"lives": True, "price": 5}}
def prev_school_day():
    d = datetime.date.today() - datetime.timedelta(days=1)
    while d.weekday() >= 5: d -= datetime.timedelta(days=1)
    return d.isoformat()
def top(p): return p.inner_text(".ssw .sstop")

def setup(p):
    u = uid(p)
    dbset(p, f"teachers/{u}/story", {"s": {"st1": {"name": "Historia 7", "curso": "7", "groups": {"g1": True}, "cfg": CFG, "order": ["w1", "w2"], "createdAt": 1, "updatedAt": 1}}, "w": {"st1": {"w1": W1, "w2": W2}}})
    p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(600); nav(p, "story", "Historia")
    p.locator("[data-open='st1']").first.click(); p.wait_for_timeout(400); p.click("#syPub"); p.wait_for_timeout(1500)
    p.locator(".sylock[data-ow='w1']").click(); p.wait_for_timeout(500)
    # otro alumno del grupo en el ranking
    dbset(p, f"storyrk/{u}/st1/g1/s9", {"u": "Kati", "av": "", "xp": 500, "wk": "2000-W1", "wxp": 99, "at": 1})
    return u

def run(mobile):
    tag = "M" if mobile else "D"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 820} if mobile else {"width": 1366, "height": 880}, has_touch=mobile, is_mobile=mobile)
        p = ctx.new_page()
        p.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
        p.on("console", lambda m: errs.append(tag + " console " + m.text) if m.type == "error" and "net::" not in m.text and "Failed to load" not in m.text and "youtube" not in m.text.lower() and "ERR_" not in m.text and "lib yt" not in m.text else None)
        p.route("**/cdn.jsdelivr.net/**", lambda r: r.abort()); p.route("**/*youtube*/**", lambda r: r.abort())
        p.add_init_script("window.speechSynthesis && (window.speechSynthesis.speak = u => {});")
        p.on("dialog", lambda d: d.accept())
        login(p); u = setup(p); K = f"stp/s1/{u}_st1"
        as_student(p); p.locator("[data-sst='st1']").click(); p.wait_for_timeout(900)
        # ---------- A. barra superior ----------
        t0 = top(p)
        ok(tag + " A1 barra: avatar, apodo, Nivel 1, 🪙 0, 🔥 0 (racha diaria), ❤ 3, 🔁 Repasar (desactivado) y 🏆", p.locator(".ssw #ssAv .avx").count() == 1 and "Mari" in t0 and "Nivel 1" in t0 and "🪙 0" in t0 and "🔥 0" in t0 and "❤ 3" in t0 and p.locator(".ssw #ssRep").is_disabled() and p.locator(".ssw #ssRank").count() == 1, t0)
        # ---------- B. XP, monedas, insignias, racha ----------
        p.locator(".ssw .stisle:not(.locked)").click(); p.wait_for_timeout(700)
        nodebtn(p, 0); play_all(p, True); p.wait_for_timeout(500)
        me = db(p, "stp/s1/me") or {}
        ok(tag + " B1 lección ★★★: +33 XP (3★ × 10 + 3 de práctica) y +15 🪙 en el perfil común", me.get("xp") == 33 and me.get("coins") == 15, me)
        ok(tag + " B2 insignias «Primer paso» y «Tres estrellas»", {"first", "star3"} <= set((me.get("badges") or {}).keys()), me.get("badges"))
        pm = db(p, K + "/me") or {}
        ok(tag + " B3 XP de esta historia y de la semana guardadas", pm.get("xp") == 33 and (pm.get("wx") or {}).get("xp") == 33, pm)
        ok(tag + " B4 racha diaria: 1 (🔥 1 arriba)", (pm.get("streak") or {}).get("c") == 1 and "🔥 1" in top(p), pm.get("streak"))
        ok(tag + " B5 barra: 🪙 15", "🪙 15" in top(p))
        rk = db(p, f"storyrk/{u}/st1/g1/s1") or {}
        ok(tag + " B6 fila del ranking: apodo, XP total y semanal", rk.get("u") == "Mari" and rk.get("xp") == 33 and rk.get("wxp") == 33, rk)
        nodebtn(p, 0); play_all(p, True); p.wait_for_timeout(400)
        ok(tag + " B7 repetir con las mismas estrellas: solo +3 XP de práctica, sin monedas", (db(p, "stp/s1/me") or {}).get("xp") == 36 and (db(p, "stp/s1/me") or {}).get("coins") == 15, db(p, "stp/s1/me"))
        # ---------- C. Repasar (Leitner) ----------
        nodebtn(p, 0); step(p, False); nxt(p); play_all(p, True); p.wait_for_timeout(400)
        rv = db(p, K + "/rv") or {}
        ok(tag + " C1 la pregunta fallada vuelve a la caja 1 y toca repasarla ya", any(v.get("b") == 1 and v.get("due", 0) <= time.time() * 1000 + 5000 for v in rv.values()) if rv else False, rv)
        ok(tag + " C2 🔁 Repasar se activa con el número de preguntas pendientes", p.locator(".ssw #ssRep").is_enabled() and p.locator(".ssw #ssRep b").count() == 1)
        xp0 = (db(p, "stp/s1/me") or {}).get("xp", 0)
        p.locator(".ssw #ssRep").evaluate("e => e.click()"); p.wait_for_timeout(600)
        ok(tag + " C3 se abre la lección de repaso", p.locator(".slwrap:not(.ssw) .slq").count() == 1)
        play_all(p, True); p.wait_for_timeout(500)
        rv2 = db(p, K + "/rv") or {}
        ok(tag + " C4 acertada en el repaso: sube de caja y suma XP", not any(v.get("due", 0) <= time.time() * 1000 for v in rv2.values()) and (db(p, "stp/s1/me") or {}).get("xp", 0) > xp0, rv2)
        ok(tag + " C5 sin pendientes: 🔁 desactivado", p.locator(".ssw #ssRep").is_disabled())
        # ---------- D. cofre y álbum ----------
        nodebtn(p, 1)
        for _ in range(12):
            nb = p.locator(".slwrap:not(.ssw) #slNx")
            if nb.count() and nb.is_enabled(): nb.click(); p.wait_for_timeout(60)
            else: break
        p.locator(".slwrap:not(.ssw) #slNext").click(); p.wait_for_timeout(500)
        c0 = (db(p, "stp/s1/me") or {}).get("coins", 0)
        nodebtn(p, 2)
        ok(tag + " D1 cofre: 3 cofres para elegir y «Continuar» oculto", p.locator("#modal.on .sschest").count() == 3 and not p.locator("#modal.on #ssChOk").is_visible())
        p.locator("#modal.on .sschest").nth(1).click(); p.wait_for_timeout(300)
        ok(tag + " D2 al elegir: monedas y cromo de una palabra del mundo", "🪙 +" in p.inner_text("#ssPrize") and p.locator("#ssCromo").count() == 1 and p.locator("#modal.on .sschest:disabled").count() == 3)
        p.locator("#modal.on #ssChOk").click(); p.wait_for_timeout(600)
        alb = db(p, "album/s1/st_st1_w1") or {}
        ok(tag + " D3 cromo guardado en el álbum (página del mundo con su total de palabras)", alb.get("m", {}).get("n", 0) >= 3 and len(alb.get("c") or {}) == 1, alb)
        ok(tag + " D4 monedas del cofre sumadas", (db(p, "stp/s1/me") or {}).get("coins", 0) > c0)
        # ---------- E. tienda del avatar ----------
        dbset(p, "stp/s1/me/coins", 100); reopen(p, False)
        p.locator(".ssw #ssAv").click(); p.wait_for_timeout(400)
        ok(tag + " E1 tienda: pestañas Fondo/Marco/Accesorio/Insignias y 🪙 100", p.locator("#ssShop [data-tb]").count() == 4 and "100" in p.inner_text("#ssShop"))
        p.locator("#ssShop [data-it='b1']").click(); p.wait_for_timeout(200)
        ok(tag + " E2 tocar un fondo de pago pide confirmación dentro de la tienda", p.locator("#ssShop #ssBuyOk").count() == 1)
        p.locator("#ssShop #ssBuyOk").click(); p.wait_for_timeout(500)
        me = db(p, "stp/s1/me") or {}
        ok(tag + " E3 comprado y puesto: −30 🪙, en el inventario y en el avatar", me.get("coins") == 70 and (me.get("inv") or {}).get("b1") and (me.get("avx") or {}).get("bg") == "b1", me)
        ok(tag + " E4 la tienda sigue abierta y marca «Puesto»", p.locator("#ssShop [data-it='b1'].on").count() == 1)
        p.locator("#ssShop [data-tb='acc']").click(); p.wait_for_timeout(150); p.locator("#ssShop [data-it='a1']").click(); p.wait_for_timeout(150); p.locator("#ssShop #ssBuyOk").click(); p.wait_for_timeout(500)
        ok(tag + " E5 accesorio 🧢 comprado: capa de accesorio en el avatar", (db(p, "stp/s1/me/avx") or {}).get("acc") == "a1" and "🧢" in p.inner_text("#ssShop .avx"))
        p.locator("#ssShop [data-it='a8']").click(); p.wait_for_timeout(200)
        ok(tag + " E6 👑 bloqueada por insignia: no se compra", not (db(p, "stp/s1/me/inv") or {}).get("a8") and p.locator("#ssShop #ssBuyOk").count() == 0)
        p.locator("#ssShop [data-tb='badges']").click(); p.wait_for_timeout(150)
        ok(tag + " E7 insignias: conseguidas encendidas (≥2) y el resto apagadas", p.locator("#ssShop .ssbadge.on").count() >= 2 and p.locator("#ssShop .ssbadge:not(.on)").count() >= 5)
        p.locator("#ssShop [data-tb='bg']").click(); p.wait_for_timeout(150)
        # comprar vida (vidas globales)
        dbset(p, K + "/me/lives", {"n": 1, "at": int(time.time() * 1000)}); p.locator("#modal.on [data-close]").first.click(); p.wait_for_timeout(200); reopen(p, False)
        p.locator(".ssw #ssAv").click(); p.wait_for_timeout(400)
        ok(tag + " E8 con vidas por debajo del máximo aparece «❤ +1 · 🪙 5»", p.locator("#ssShop #ssBuyLife").count() == 1)
        p.locator("#ssShop #ssBuyLife").click(); p.wait_for_timeout(500)
        ok(tag + " E9 vida comprada: ❤ 2 y −5 🪙 (100 − 30 − 40 − 5)", (db(p, K + "/me/lives") or {}).get("n") == 2 and (db(p, "stp/s1/me") or {}).get("coins") == 25, db(p, "stp/s1/me"))
        p.locator("#modal.on [data-close]").first.click(); p.wait_for_timeout(300)
        ok(tag + " E10 el avatar de la barra lleva las capas nuevas", "🧢" in p.inner_text(".ssw #ssAv"))
        # ---------- F. ranking ----------
        p.locator(".ssw #ssRank").click(); p.wait_for_timeout(500)
        txt = p.inner_text("#modal.on")
        ok(tag + " F1 ranking: el alumno resaltado, primero en la semana; Kati (semana pasada) con 0 XP semanales", p.locator("#modal.on .ssrank li.me").count() == 1 and txt.index("Mari") < txt.index("Kati"), txt[:200])
        p.locator("#modal.on [data-close]").first.click(); p.wait_for_timeout(200)
        # ---------- G. racha ----------
        dbset(p, K + "/me/streak", {"d": prev_school_day(), "c": 2}); reopen(p)
        ok(tag + " G1 racha de ayer (día lectivo) sigue viva: 🔥 2", "🔥 2" in top(p))
        nodebtn(p, 0); play_all(p, True); p.wait_for_timeout(500)
        ok(tag + " G2 jugar hoy: 🔥 3 e insignia de racha", (db(p, K + "/me/streak") or {}).get("c") == 3 and (db(p, "stp/s1/me/badges") or {}).get("streak3"), db(p, K + "/me/streak"))
        dbset(p, K + "/me/streak", {"d": "2000-01-03", "c": 9}); reopen(p, False)
        ok(tag + " G3 racha rota (hace días): 🔥 0", "🔥 0" in top(p))
        # racha semanal
        p.locator(".ssw #ssX").click(); p.wait_for_timeout(200); as_student(p, False); nav(p, "story", "Historia")
        dbset(p, f"teachers/{u}/story/s/st1/cfg/streak", {"mode": "week", "n": 2, "skipWe": True}); p.reload(); p.wait_for_selector("#sDash.on"); p.wait_for_timeout(500); nav(p, "story", "Historia")
        p.locator("[data-open='st1']").first.click(); p.wait_for_timeout(400); p.click("#syPub"); p.wait_for_timeout(1500)
        as_student(p, True); dbset(p, K + "/me/streak", None); p.locator("[data-sst='st1']").click(); p.wait_for_timeout(800); p.locator(".ssw .stisle:not(.locked)").click(); p.wait_for_timeout(600)
        ok(tag + " G4 racha semanal: 🔥 0 con contador 0/2", "0/2" in top(p))
        nodebtn(p, 0); play_all(p, True); p.wait_for_timeout(400)
        ok(tag + " G5 una sesión: 1/2", "1/2" in top(p))
        nodebtn(p, 0); play_all(p, True); p.wait_for_timeout(400)
        ok(tag + " G6 dos sesiones: objetivo cumplido → 🔥 1 · 2/2", "🔥 1" in top(p) and "2/2" in top(p), top(p))
        # ---------- H. perfil ----------
        [(p.locator(".ssw #ssX").click(), p.wait_for_timeout(200)) for _ in range(4) if p.locator(".ssw #ssX").count()]; p.wait_for_timeout(300)
        ok(tag + " H1 «Mi perfil» enseña nivel, XP y monedas", "Nivel" in p.inner_text("#meStList") and "🪙" in p.inner_text("#meStList"), p.inner_text("#meStList")[:200])
        b.close()

def safe(m):
    try: run(m)
    except Exception as e: traceback.print_exc(limit=2); res.append(("EXC " + str(e)[:160], False))
modes = sys.argv[1] if len(sys.argv) > 1 else "all"
if modes in ("d", "all"): safe(False)
if modes in ("m", "all"): safe(True)
print("\nErrores de página:", errs if errs else "ninguno")
print(f"\n{sum(1 for _, r in res if r)}/{len(res)} correctas")
sys.exit(0 if all(r for _, r in res) and not errs else 1)
