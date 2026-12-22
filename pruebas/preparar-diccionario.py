"""Fase 15C · prepara data/diccionario.json.gz (el diccionario que lee js/diccionario.js). No hace falta para usar la app ni para las pruebas.
   python3 pruebas/preparar-diccionario.py diccionario-es-en-et-ru.json.gz carpeta-frecuencias
   Entrada: {palabra_es: {en:[…], et:[…], ru:[…], g:"m"}} (Wiktionary cruzado) · carpeta con es.txt, en.txt, et.txt, ru.txt («palabra número»,
   de más a menos frecuente: FrequencyWords 2018, OpenSubtitles). Salida: lo mismo + la clave "" = {v, fr:{es:"palabra palabra…", …}} con las
   palabras más usadas de cada idioma (ordenan las opciones y evitan avisos falsos de ortografía). Cuando llegue ekilex-resultado.json.gz se
   cruza antes, con los filtros de fase15.md §3, y se vuelve a pasar por aquí: el formato no cambia."""
import datetime, gzip, json, os, re, sys, unicodedata

N = 15000
fold = lambda s: "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c))
sin = lambda s: s.replace("\u0301", "").lower()
TILDE_OK = set("tu el mas si se de te mi aun solo este esta ese esa que cual quien como cuando donde cuanto cuantos porque esto".split())
NOTA = re.compile(r"^(female equivalent|feminine|masculine|diminutive|augmentative|plural|alternative|obsolete|misspelling|forms? (words|adjectives|nouns)|abbreviation|initialism)\b.*", re.I)


def main(src, frec):
    d = json.load(gzip.open(src, "rt", encoding="utf-8")); d.pop("", None)
    for v in d.values():                                                      # notas gramaticales que no son traducciones
        en = [x for x in v.get("en", []) if not NOTA.match(x) and len(x.split()) < 6]
        if en: v["en"] = en
    have = {"es": {sin(k) for k in d}}
    for l in ("en", "et", "ru"): have[l] = {sin(x) for v in d.values() for x in v.get(l, [])}
    fr = {}
    for l in ("es", "en", "et", "ru"):
        rows = [x.split(" ")[0].lower() for x in open(os.path.join(frec, l + ".txt"), encoding="utf-8")]
        con = {}                                                              # escritas con sus tildes, por su forma sin ellas
        for w in [*have[l], *rows]:
            if fold(w) != w: con.setdefault(fold(w), w)
        out, seen = [], set()
        for w in rows:
            if w in seen or not re.fullmatch(r"[^\W\d_]{2,}", w): continue
            if l != "ru" and re.search("[а-я]", w) or l == "ru" and not re.search("[а-яё]", w): continue
            if w not in have[l] and w in con and not (l == "es" and w in TILDE_OK): continue      # «camion», «opetaja»: faltas, no palabras
            seen.add(w); out.append(w)
            if len(out) >= N: break
        fr[l] = " ".join(out)
    out = {"": {"v": datetime.date.today().isoformat(), "fr": fr}, **d}
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "diccionario.json.gz")
    raw = json.dumps(out, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    with open(dst, "wb") as f, gzip.GzipFile(filename="", fileobj=f, mode="wb", compresslevel=9, mtime=0) as z: z.write(raw)
    print(len(d), "palabras ·", len(raw) // 1024, "KB ·", os.path.getsize(dst) // 1024, "KB comprimido")


main(sys.argv[1], sys.argv[2])
