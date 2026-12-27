"""Comprobaciones estáticas de VD Manager (sin navegador). python3 comprobar.py [carpeta de la app]   (por defecto ../vdmanager)
   Sintaxis de todos los .js y del script de index.html (node --check) · JSON válidos · versión igual en index.html, sw.js y DESPLIEGUE.md ·
   archivos enlazados en index.html que existen · avatares con su imagen · textos ES y ET con las mismas claves."""
import os, re, sys, json, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "vdmanager"))
res = []
def ok(name, cond, extra=""):
    res.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
rd = lambda p: open(os.path.join(APP, p), encoding="utf-8").read()
def node_check(path):
    r = subprocess.run(["node", "--check", path], capture_output=True, text=True); return r.returncode == 0, (r.stderr or "").strip().splitlines()[:3]
# 1. sintaxis
bad = []
for d in ("js", "i18n"):
    for f in sorted(os.listdir(os.path.join(APP, d))):
        if f.endswith(".js"):
            good, err = node_check(os.path.join(APP, d, f))
            if not good: bad.append((d + "/" + f, err))
ok("S1 sintaxis de todos los js/ e i18n/", not bad, bad[:3])
ix = rd("index.html")
blocks = [b for b in re.findall(r"<script(?:\s[^>]*)?>(.*?)</script>", ix, re.S) if b.strip()]
with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False, encoding="utf-8") as t: t.write("\n;\n".join(blocks)); tmp = t.name
good, err = node_check(tmp); os.unlink(tmp)
ok("S2 sintaxis del script de index.html", good and len(blocks) >= 1, err)
good, err = node_check(os.path.join(APP, "sw.js")); ok("S3 sintaxis de sw.js", good, err)
# 2. JSON
for f in ["database.rules.json", "manifest.webmanifest"] + ["data/" + x for x in sorted(os.listdir(os.path.join(APP, "data"))) if x.endswith(".json")] if os.path.isdir(os.path.join(APP, "data")) else ["database.rules.json", "manifest.webmanifest"]:
    try: json.loads(rd(f)); ok(f"J {f} es JSON válido", True)
    except Exception as e: ok(f"J {f} es JSON válido", False, e)
try: A = json.loads(rd("js/avatars.js").split("window.AVATARS = ", 1)[1].strip().rstrip(";")); ok("J js/avatars.js se lee", True)
except Exception as e: A = {"normal": [], "flags": []}; ok("J js/avatars.js se lee", False, e)
# 3. versión
v = re.search(r'const APP_VERSION = "([^"]+)"', ix).group(1); sw = re.search(r'const VERSION = "([^"]+)"', rd("sw.js")).group(1)
ok("V1 versión de sw.js = APP_VERSION", sw == v, (sw, v))
ok("V2 DESPLIEGUE.md habla de esta versión", f"v{v}" in rd("DESPLIEGUE.md").splitlines()[0], rd("DESPLIEGUE.md").splitlines()[0])
ok("V3 el pie de página sale de APP_VERSION (+ sello y «🧪 prueba»)", 'id="appVer"' in ix and 'return "v" + APP_VERSION + (APP_BUILD' in ix and '$("appVer").textContent = verTxt()' in ix)
# 3b. sello (14D · bloque 2, AUD-025): el que llevan index.html y sw.js = el de los archivos
sys.path.insert(0, HERE); import sello
S, E = sello.calcular(APP), sello.escrito(APP)
ok(f"V4 sello de los archivos ({S}) = el de index.html y sw.js", E["index.html"] == S and E["sw.js"] == S, E)
ok("V5 «🧪 prueba» en el pie solo en las versiones de bloque (-bN y sus parches -bN.N)", "const APP_TEST = /-b\\d+(\\.\\d+)?$/.test(APP_VERSION)" in ix and re.search(r'const CACHE = "vdm-" \+ VERSION \+ \(BUILD', rd("sw.js")))
# 4. enlaces
refs = re.findall(r'<(?:script|link)[^>]+(?:src|href)="([^"#?]+)"', ix); refs = [r for r in refs if not r.startswith("http")]
miss = [r for r in refs if not os.path.exists(os.path.join(APP, r))]
ok(f"L1 los {len(refs)} archivos enlazados en index.html existen", not miss, miss)
avs = [a["id"] for a in A.get("normal", []) + A.get("flags", [])]; amiss = [a for a in avs if not os.path.exists(os.path.join(APP, "avatars", a + ".webp"))]
ok(f"L2 los {len(avs)} avatares tienen su imagen", not amiss and len(avs) >= 60, amiss)
ok("L3 ids de avatar únicos y ≤ 12 caracteres (regla de Firebase)", len(set(avs)) == len(avs) and all(len(a) <= 12 for a in avs))
# 5. textos ES/ET
# v0.45-b2 (fallos 55 y 57): código que se ha quedado dentro de un comentario al final de la línea: «// texto … S.t += dt; S.x *= .88;»
tap = []
for f in sorted(os.listdir(os.path.join(APP, "js"))):
    if not f.endswith(".js"): continue
    for n, l in enumerate(rd("js/" + f).splitlines(), 1):
        m = re.search(r"[;})]\s+//\s(.*)$", l)
        if m and re.search(r"(?:^|[\s;])[\w$.\[\]]+\s*(?:[+\-*/]?=)\s*[^=>;]+;\s*(?:[\w$.\[\]]+\s*(?:[+\-*/]?=)[^=].*|[\w$.]+\(.*\)\s*);?\s*\}?\s*$", m.group(1)): tap.append(f"{f}:{n} {m.group(1)[-60:]}")
ok("C1 ningún código tapado por un comentario al final de la línea", not tap, tap[:4])
# v0.45-b2.1 (fallo 59): window.VDM solo existe en el modo demo (index.html: «if (!FIREBASE_CONFIG) window.VDM = VDM»). Un archivo que lo use funciona en las pruebas y falla en la web: va window.VDC, V (lo que recibe el módulo) o VDM a secas
sinc = lambda s: re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), s, flags=re.S)
dem = [f"{f}:{n} {l.strip()[:60]}" for d in ("js", "i18n") for f in sorted(os.listdir(os.path.join(APP, d))) if f.endswith(".js") for n, l in enumerate(sinc(rd(d + "/" + f)).splitlines(), 1) if re.search(r"""\b(?:window|self|globalThis|root)\s*(?:\?\.|\.)\s*VDM\b|\[\s*["']VDM["']\s*\]""", l)]
dem += [f"index.html:{n}" for n, l in enumerate(rd("index.html").splitlines(), 1) if re.search(r"\bwindow\s*\??\.\s*VDM\b", l) and "if (!FIREBASE_CONFIG) window.VDM = VDM;" not in l]
ok("C2 ningún archivo usa window.VDM, que solo existe en el modo demo", not dem, dem[:4])

js = r"""global.window=global; global.I18N={}; const fs=require('fs'), p=require('path'), d=process.argv[1];
for (const f of fs.readdirSync(p.join(d,'i18n')).sort((a,b)=>(a==='es.js'?-2:a==='et.js'?-1:0)-(b==='es.js'?-2:b==='et.js'?-1:0))) eval(fs.readFileSync(p.join(d,'i18n',f),'utf8'));
const es=Object.keys(I18N.es||{}), et=new Set(Object.keys(I18N.et||{})); console.log(JSON.stringify({n:es.length, miss:es.filter(k=>!et.has(k))}));"""
r = subprocess.run(["node", "-e", js, APP], capture_output=True, text=True)
try: o = json.loads(r.stdout.strip().splitlines()[-1]); ok(f"T1 textos: las {o['n']} claves en español también en estonio", not o["miss"] and o["n"] > 1000, o["miss"][:10])
except Exception as e: ok("T1 textos ES/ET", False, (e, r.stderr[:300]))
js2 = r"""global.window=global; const fs=require('fs'), p=require('path'), d=process.argv[1], h=fs.readFileSync(p.join(d,'index.html'),'utf8');
for (const m of [...h.matchAll(/<script src="(i18n\/[^"]+)"/g), ...fs.readFileSync(p.join(d,'sw.js'),'utf8').matchAll(/"\.\/(i18n\/[^"]+)"(?=[^\]]*esc\/)/g)]) eval(fs.readFileSync(p.join(d,m[1]),'utf8'));
const V=s=>(String(s).match(/\{\w+\}/g)||[]).filter(x=>!/^\{[ab]\}$/.test(x)).sort().join(), es=I18N.es, en=I18N.en;
console.log(JSON.stringify({n:Object.keys(es).length, miss:Object.keys(es).filter(k=>en[k]==null), vars:Object.keys(es).filter(k=>en[k]!=null&&V(es[k])!==V(en[k])), ready:!!en._ready}));"""
r = subprocess.run(["node", "-e", js2, APP], capture_output=True, text=True)
try: o = json.loads(r.stdout.strip().splitlines()[-1]); ok(f"T2 textos: las {o['n']} claves en español también en inglés, con las mismas variables", not o["miss"] and not o["vars"] and o["ready"], (o["miss"][:10], o["vars"][:10]))
except Exception as e: ok("T2 textos EN", False, (e, r.stderr[:300]))
n = sum(1 for _, c in res if c); print(f"\n{n}/{len(res)} correctas"); sys.exit(0 if n == len(res) else 1)
