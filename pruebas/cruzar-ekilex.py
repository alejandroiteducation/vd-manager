"""Cruce del diccionario de la app (Wiktionary) con Ekilex/Sõnaveeb (EKI).
   python3 cruzar-ekilex.py diccionario.json.gz ekilex-resultado.json.gz salida.json.gz nucleo-clase.txt"""
import gzip, json, re, sys, math, collections, datetime
src, eki, dst = sys.argv[1:4]
D = json.load(gzip.open(src, "rt", encoding="utf-8")); M = D.pop(""); R = json.load(gzip.open(eki, "rt", encoding="utf-8"))
sin = lambda s: s.replace("\u0301", "").strip().lower()
RK = {l: {w: i for i, w in enumerate(M["fr"][l].split())} for l in M["fr"]}
frec = lambda l, w: max(0, 1 - math.log10(RK[l].get(sin(w), 10**9) + 10) / 4.7)

# --- limpieza de las glosas en inglés: definiciones y notas que no son traducciones ---
NOTA = re.compile(r"^(female equivalent|feminine|masculine|diminutive|augmentative|plural of|alternative|obsolete|misspelling|forms? (words|adjectives|nouns)|abbreviation|initialism|synonym of|equivalent to|translated as|from or relating to|or |and |formerly|especially |generally |in turn from|expresses |apocopic form|second person|prefixed|first names?$|given names?$|surname|used (to|in|as|with)|indicates?|denot|pertaining to|relating to|of or relating|a (male|female) given|Romanian |Latin |inhabitant of|person from|native of)", re.I)
SUELTAS = {"surname", "feminine", "masculine", "diminutive", "alternative", "obsolete", "misspelling", "abbreviation", "initialism", "first name", "given name"}
def en_ok(x): return x.lower() in SUELTAS or not (NOTA.match(x) or re.search(r"[\[\]²³%=\"“”<>]|\d", x) or (x.count("(") != x.count(")")) or len(x.split()) > 5)

# --- significados de Ekilex: palabras por idioma y clase de palabra (por el ucraniano y el ruso) ---
def clase(rus, ukr, est):
    u = [w.split()[0] for w in ukr if w]; r = [w.split()[0] for w in rus if w]
    vb = lambda L, p: L and sum(bool(re.search(p, x)) for x in L) * 2 > len(L)
    if vb(u, r"(ти|тися|тись)$") and (not est or est[0].endswith(("ma", "da")) or not vb(r, r"(ый|ий|ой)$")) and not vb(r, r"(ый|ий|ой)$"): return "v"
    if not u and vb(r, r"(ть|ти|чь|ться|тись|чься)$") and any(e.split()[-1].endswith("ma") for e in est): return "v"
    if vb(u or r, r"(ий|ій|ый|ой|а́я|ая|ое|их|ых)$") and not vb(r, r"(ция|ние)$"): return "a"
    return "n" if (u or r) else ""
S = {}; inv = collections.defaultdict(set); cl_et = collections.defaultdict(collections.Counter)
for e, L in R.items():
    out = []
    for m in L:
        g = collections.defaultdict(list)
        for l, w in m:
            if w and w not in g[l]: g[l].append(w)
        if not g["est"]: continue
        if not any(x == e for x in g["eng"]) and e[:1].islower(): continue                    # «Dog» no es «dog»
        c = clase(g["rus"], g["ukr"], g["est"]); s = dict(est=g["est"], eng=g["eng"], rus=g["rus"], fra=g["fra"], ukr=g["ukr"], c=c); out.append(s)
        for w in g["est"]: inv[w.lower()] |= {x.lower() for x in g["eng"]}; cl_et[w.lower()][c] += 1
    if out: S[e] = out
INF = re.compile(r"(ar|er|ir|ír|arse|erse|irse|írse)$")
def clase_es(w, v):
    inf = bool(INF.search(w)) and len(w) > 2
    if v.get("g"): return "nv" if inf else "n"
    return "v" if inf else ""

stat = collections.Counter(); inf = {}
MANO = {}
for l in open(sys.argv[4], encoding="utf-8"):
    if "|" in l: a = l.rstrip("\n").split("|"); MANO[a[0]] = [[x for x in c.split(";") if x] for c in a[1:4]]
# malsonantes: nunca como segunda opción (el menú se ve en la pantalla de clase)
FEAS = set("kürb kulli suguelund suguti peenis suguliige munn till türa vitt tuss pede lits hoor sitt pask junn kusi neeger munand munandid häbememokk tiss tissid masturbeerimine kondoom preservatiiv ekskrement roe perse persse nussima кепа член хуй пенис половой сука сучка шлюха дерьмо говно жопа негр презерватив мастурбация сиська титька penis dick prick pussy cunt tit tits boob boobs fuck shit whore slut faggot queer nigger turd wank condom arse ass bitch".split())
fea = lambda x: any(t in FEAS for t in re.split(r"[^\w]+", sin(x)))
def pule(L, w, l, prim):                                                                      # abreviaturas, nombres propios colados y malsonantes, fuera si no son la primera
    out = []
    for i, x in enumerate(L):
        if i and fea(x): continue
        if l == "et" and i and L[0] != x:
            if len(x) == 1 or not re.search(r"[aeiouõäöüyAEIOUÕÄÖÜY]", x): continue
            if len(x) <= 5 and len(L[0]) >= len(x) + 2 and L[0].lower().startswith(x.lower()) and x.lower() not in prim: continue
            if x[0].isupper() and not w[0].isupper() and " " not in x and not L[0][0].isupper(): continue
        if x.startswith("-") and i: continue
        out.append(x)
    return out
PAIS = set("Argentina Spain Mexico Chile Peru Colombia Bolivia Venezuela Ecuador Uruguay Paraguay Cuba Guatemala Honduras Nicaragua Panama Philippines Italy France Portugal Germany".split()) | {"El Salvador", "Costa Rica", "Puerto Rico", "Dominican Republic", "United States"}
PAIS_ES = set("Argentina España México Méjico Chile Perú Colombia Bolivia Venezuela Ecuador Uruguay Paraguay Cuba Guatemala Honduras Nicaragua Panamá Filipinas Italia Francia Portugal Alemania Germania Galia Hispania".split()) | {"El Salvador", "Costa Rica", "Puerto Rico", "República Dominicana", "Estados Unidos", "Reino de España"}
PAISX = {sin(x) for x in "Argentina Argentiina Hispaania Mehhiko Tšiili Peruu Colombia Kolumbia Boliivia Venezuela Ecuador Uruguay Paraguay Kuuba Guatemala Honduras Nicaragua Panama Filipiinid Itaalia Prantsusmaa Portugal Saksamaa Аргентина Испания Мексика Чили Перу Колумбия Боливия Венесуэла Эквадор Уругвай Парагвай Куба Гватемала Гондурас Никарагуа Панама Филиппины Италия Франция Португалия Германия".split()}
def pon_mano(w, n):
    for l, L in zip(("en", "et", "ru"), MANO[w]):
        if l == "en": L = [re.sub(r"^to |\s*\([^)]*\)", "", x) for x in L]                      # en los datos, «hear», no «to hear»
        if L and L[-1].endswith("."): n[l] = [x.rstrip(".") for x in L]                       # punto final: solo estas
        elif L: n[l] = (L + [x for x in n.get(l, []) if sin(re.sub(r"^to ", "", x)) not in {sin(re.sub(r"^to ", "", y)) for y in L}])[:6]
    n["q"] = 3; stat["a mano"] += 1
SAL = {}
for w, v in D.items():
    en0 = [re.sub(r'^.*translated as "(?:to )?([^"]+)".*$', r"\1", x) for y in v.get("en", []) for x in (y.split(" / ") if " / " in y else [y])]; en = [x for x in dict.fromkeys(en0) if en_ok(x)]; stat["glosas quitadas"] += len(en0) - len(en)
    pos = clase_es(w, v); et0 = list(dict.fromkeys(z.strip() for x in v.get("et", []) for z in re.sub(r"\s*\([^)]*\)", "", x).split(",") if z.strip())); ru0 = v.get("ru", []); ENS = {x.lower() for x in en}; E = collections.defaultdict(float); Q = {}; RU = collections.defaultdict(float)
    ru0s = {sin(x): i for i, x in enumerate(ru0)}; et0s = {x.lower(): i for i, x in enumerate(et0)}; sens = []
    for p, e in enumerate(en):
        for s in S.get(e, []):
            sc = (1, .5, .3, .2, .15)[min(p, 4)]; flojo = p and not any(S.get(y) for y in en[:p])      # la glosa principal no está en EKI: una secundaria no manda
            sc += .12 * bool(s["fra"]) + .08 * bool(s["ukr"]) + .25 * (len(ENS & {x.lower() for x in s["eng"]}) - 1)
            ag = min((et0s[x.lower()] for x in s["est"] if x.lower() in et0s), default=None); sc += 0 if ag is None else .5 / (1 + .5 * ag)
            ar = min((ru0s[sin(x)] for x in s["rus"] if sin(x) in ru0s), default=None); sc += 0 if ar is None else .3 / (1 + .5 * ar)
            if pos == "v" and s["c"]: sc += .5 if s["c"] == "v" else -1
            if pos == "n" and s["c"]: sc += -.9 if s["c"] == "v" else -.35 if s["c"] == "a" else .3
            if not s["rus"] and not s["fra"]: sc -= .15
            if flojo and ag is None: sc *= .5
            sens.append((sc, p, e, s, ag is not None, ar is not None))
    sens.sort(key=lambda x: -x[0]); best = sens[0][0] if sens else 0
    for sc, p, e, s, ag, ar in sens:
        if sc < .25: continue
        for k, x in enumerate(s["est"]):
            val = sc / (1 + .3 * k) + .35 * frec("et", x); E[x] = max(E[x], val) + (.05 if E[x] else 0); Q[x] = max(Q.get(x, 0), 1 if p < 2 or ag or ar else .5)
        for k, x in enumerate(s["rus"]):
            RU[sin(x)] = max(RU[sin(x)], sc / (1 + .25 * k) + .25 * frec("ru", x))
    fuerte = any(q >= 1 and x.lower() in et0s for x, q in Q.items()) or (sens and best >= 1)
    fuera = []
    for i, x in enumerate(et0):
        k = x.lower(); eq = next((y for y in E if y.lower() == k), None); b = (.55 if any(S.get(y) for y in en[:1]) else .9) / (1 + .35 * i) + .2 * frec("et", x)
        if eq: E[eq] += b; Q[eq] = 2; continue
        if k in inv:                                                                         # EKI conoce la palabra…
            otra = not (inv[k] & ENS or {t for z in inv[k] for t in z.split() if len(t) > 2} & {t for z in ENS for t in z.split()}); c = cl_et[k].most_common(1)[0][0]
            mal = (pos == "n" and c == "v") or (pos == "v" and c in "na" and c)
            if (otra or mal) and fuerte and i: fuera.append(x); continue                           # …y no significa esto
            if mal or (otra and i): b *= .45
            elif otra and S.get(en[0] if en else ""): b *= .85
        E[x] = b; Q[x] = 0
    for i, x in enumerate(ru0):
        k = sin(x); b = .5 / (1 + .35 * i)
        RU[k] = RU[k] + b if k in RU else b * (.5 if RU else 1)
    # la primera de Wiktionary solo cede su sitio con motivo: otra clase de palabra, o el ruso señala a otra del significado principal
    orden = sorted(E, key=lambda x: -E[x])
    if et0 and orden:
        f = next((x for x in orden if x.lower() == et0[0].lower()), None); c = orden[0]
        if f and f != c:
            k = f.lower(); cf = cl_et[k].most_common(1)[0][0] if k in cl_et else ""
            mal = (pos == "n" and cf == "v") or (pos == "v" and cf in ("n", "a"))
            idx = lambda x: min((ru0s[sin(y)] for sc, p, e, s, ag, ar in sens if p == 0 and x in s["est"] for y in s["rus"] if sin(y) in ru0s), default=99)
            otra = k in inv and not (inv[k] & ENS)
            if not mal and not (idx(c) <= 1 and idx(c) < idx(f)) and not (otra and not ru0 and c.lower() in et0s): orden.remove(f); orden.insert(0, f); stat["se queda la de Wiktionary"] += 1
    E = {x: 100 - i for i, x in enumerate(orden)}
    n = {}
    if en: n["en"] = en
    if v.get("g"): n["g"] = v["g"]
    acc = {sin(x): x for x in ru0}
    et = pule(sorted(E, key=lambda x: -E[x]), w, "et", et0s)[:6]; ru = pule([acc.get(x, x) for x in sorted(RU, key=lambda x: -RU[x])], w, "ru", ru0s)[:6]
    if en: n["en"] = [x for i, x in enumerate(en) if not i or not fea(x)]
    if et and not et0 and not (best >= 1.15 and sens[0][1] == 0): et = []; stat["et nuevo descartado"] += 1                   # sin estonio antes: solo si el sentido es claro
    if et: n["et"] = et; n["q"] = 2 if Q[et[0]] == 2 else 1 if Q[et[0]] >= 1 else 0
    if ru: n["ru"] = ru
    SAL[w] = n
    if w in MANO: pon_mano(w, n)
    if w[0].isupper():                                                                       # «Azul: ciudad de Argentina» no se traduce «Argentina»
        for l in ("en", "et", "ru"):
            if n.get(l) and w not in PAIS_ES: n[l] = [x for x in n[l] if sin(x) not in PAISX and x not in PAIS]; n[l] or n.pop(l)
    if et and not et0: stat["et nuevo"] += 1
    if et0 and et: stat["primera cambia" if sin(et[0]) != sin(et0[0]) else "primera igual"] += 1; stat[f"q{n['q']}"] += 1
    stat["et contradichas fuera"] += len(fuera)
    if not n: stat["entradas vacías"] += 1
    if ru and not ru0: stat["ru nuevo"] += 1
GEN = dict(amiga="f", novia="f", padres="m", prima="f", sobrina="f", pecas="f", enfermera="f", resfriado="m", vacaciones="f", tijeras="f", profesora="f", sacapuntas="m", deberes="m", vaqueros="m", electricista="mf")
for w in MANO:
    if w not in SAL: SAL[w] = {}; stat["palabras nuevas"] += 1; pon_mano(w, SAL[w]); 
    if w in GEN and not SAL[w].get("g"): SAL[w]["g"] = GEN[w]
print(dict(stat)); print(len(SAL), {l: sum(1 for v in SAL.values() if v.get(l)) for l in ("en", "et", "ru")}, collections.Counter(v.get("q") for v in SAL.values()))
raw = json.dumps({"": {**M, "v": datetime.date.today().isoformat(), "eki": 1}, **SAL}, ensure_ascii=False, separators=(",", ":")).encode()
with open(dst, "wb") as f, gzip.GzipFile(filename="", fileobj=f, mode="wb", compresslevel=9, mtime=0) as z: z.write(raw)
import os; print(os.path.getsize(dst) // 1024, "KB")
