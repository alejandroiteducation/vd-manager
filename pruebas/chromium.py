"""14.0 (AUD-017): ¿hay un Chromium que Playwright pueda abrir? Lo usan ci.sh (al principio) y preparar.sh (al final). Código 0 = sí."""
import sys, os
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print("❌ Falta Playwright para Python. Ejecuta: bash pruebas/preparar.sh"); sys.exit(3)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); v = b.version; b.close()
    print("✔ Chromium " + v)
except Exception as e:
    print("❌ Falta Chromium para las pruebas en navegador (" + str(e).splitlines()[0][:120] + "). Ejecuta: bash pruebas/preparar.sh"); sys.exit(3)
