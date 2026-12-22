"""14D · bloque 2 (AUD-025): sello de la versión = hash corto (SHA-256, 7 caracteres) de los archivos de la app.
   python3 pruebas/sello.py [carpeta]              → dice el sello de los archivos y si es el que llevan index.html y sw.js (código 0 = sí)
   python3 pruebas/sello.py [carpeta] --escribir   → lo calcula y lo escribe en index.html (APP_BUILD) y sw.js (BUILD)
   Entran los archivos que sirve la app: la lista SHELL de sw.js (test-13-0-offline exige que tenga todos) + sw.js + database.rules.json.
   No entran pruebas/, .github/ ni DESPLIEGUE.md (el registro se rellena después de publicar), ni archivos sueltos que hayan quedado en el
   repositorio de versiones antiguas. El propio sello se deja en blanco al calcularlo (si no, cambiaría al escribirlo).
   Los textos se leen con saltos de línea normalizados (\\r\\n → \\n): Windows/GitHub Desktop no cambian el sello.
   Así se coteja: pie de la web publicada («v0.38-b2 · a1b2c3d») = sello del zip = sello en el resumen de GitHub Actions."""
import hashlib, json, os, re, sys

TEXTO = {".html", ".js", ".css", ".json", ".md", ".webmanifest", ".txt", ".svg"}
PAT = {"index.html": re.compile(r'(const APP_BUILD = ")([0-9a-f]*)(";)'), "sw.js": re.compile(r'(const BUILD = ")([0-9a-f]*)(";)')}


def archivos(app):
    sw = open(os.path.join(app, "sw.js"), encoding="utf-8").read()
    m = re.search(r"const SHELL = \[(.*?)\];", sw, re.S)
    if not m: sys.exit("❌ No encuentro la lista SHELL en sw.js")
    shell = [x[2:] for x in json.loads("[" + m.group(1).strip().rstrip(",") + "]") if x not in ("./", "")]
    d = re.search(r"const A_DEMANDA = \[(.*?)\];", sw, re.S)                    # 15C: el diccionario va fuera de SHELL, pero cuenta en el sello
    if d: shell += [x[2:] for x in json.loads("[" + d.group(1) + "]")]
    out = sorted(set(shell) | {"sw.js", "database.rules.json"})
    falta = [r for r in out if not os.path.isfile(os.path.join(app, r))]
    if falta: sys.exit("❌ Faltan archivos de SHELL: " + ", ".join(falta[:5]))
    return out


def contenido(app, r):
    b = open(os.path.join(app, r), "rb").read()
    nombre = r.rsplit("/", 1)[-1]
    if os.path.splitext(nombre)[1] in TEXTO or nombre.startswith("."):
        b = b.replace(b"\r\n", b"\n")
        if r in PAT: b = PAT[r].sub(lambda m: m.group(1) + m.group(3), b.decode("utf-8")).encode("utf-8")
    return b


def calcular(app):
    h = hashlib.sha256()
    for r in archivos(app):
        h.update(r.encode("utf-8") + b"\0" + hashlib.sha256(contenido(app, r)).hexdigest().encode() + b"\n")
    return h.hexdigest()[:7]


def escrito(app):
    """Sello que llevan index.html y sw.js ({archivo: sello o None})."""
    o = {}
    for f, p in PAT.items():
        m = p.search(open(os.path.join(app, f), encoding="utf-8").read())
        o[f] = m.group(2) if m else None
    return o


def escribir(app, s):
    for f, p in PAT.items():
        path = os.path.join(app, f); txt = open(path, encoding="utf-8", newline="").read()
        nuevo, n = p.subn(lambda m: m.group(1) + s + m.group(3), txt)
        if n != 1: sys.exit(f"❌ No encuentro el sello en {f}")
        open(path, "w", encoding="utf-8", newline="").write(nuevo)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    here = os.path.dirname(os.path.abspath(__file__))
    app = os.path.abspath(args[0] if args else os.path.join(here, ".."))
    s = calcular(app)
    if "--escribir" in sys.argv:
        escribir(app, s); print(f"✔ Sello {s} escrito en index.html y sw.js ({len(archivos(app))} archivos)"); sys.exit(0)
    e = escrito(app); bien = all(v == s for v in e.values())
    print(("✔" if bien else "❌") + f" Sello de los archivos: {s} · index.html: {e['index.html']} · sw.js: {e['sw.js']}")
    sys.exit(0 if bien else 1)
