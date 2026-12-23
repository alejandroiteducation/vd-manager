/* Fase 15C · diccionario (js/diccionario.js con data/diccionario.json.gz de verdad).   node test-diccionario.js [carpeta de la app] */
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const APP = path.resolve(process.argv[2] || path.join(__dirname, "../vdmanager"));
const gz = fs.readFileSync(path.join(APP, "data", "diccionario.json.gz"));
let pedidos = 0, falla = false; const win = { DecompressionStream };
global.window = win; global.fetch = async () => { pedidos++; if (falla) throw new Error("red"); return { ok: true, arrayBuffer: async () => gz.buffer.slice(gz.byteOffset, gz.byteOffset + gz.length) }; };
new Function("window", fs.readFileSync(path.join(APP, "js", "diccionario.js"), "utf8"))(win);
const D = win.VDDic; let pass = 0, fail = 0; const ok = (id, c, m, x) => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + id + " " + m + (c ? "" : " · " + JSON.stringify(x))); };
(async () => {
  ok("A1", D.buscar("perro", "es", "et").length === 0 && !D.listo(), "sin cargar no responde ni falla");
  falla = true; let e = ""; try { await D.cargar(); } catch (x) { e = x.message; } falla = false;
  await Promise.all([D.cargar(), D.cargar()]); ok("A2", e === "red" && D.listo() && pedidos === 2, "si falla la red se puede reintentar; cargado, no se vuelve a pedir", [e, pedidos]);
  const r = (w, a, b) => D.buscar(w, a, b).map(x => D.limpio(x, b));
  ok("B1", r("calvo", "es", "et").join() === "kiilas,kiilaspea,kiilakas,paljas", "calvo → kiilas, kiilaspea, kiilakas, paljas (ejemplo del plan)", r("calvo", "es", "et"));
  const P = [["perro", "es", "et", "koer"], ["mochila", "es", "ru", "рюкзак"], ["perro", "es", "en", "dog"], ["koer", "et", "es", "perro"], ["teacher", "en", "es", "profesor"], ["дождь", "ru", "es", "lluvia"], ["koer", "et", "en", "dog"], ["koer", "et", "ru", "собака"], ["rain", "en", "et", "vihm"], ["house", "en", "ru", "дом"], ["школа", "ru", "et", "kool"], ["школа", "ru", "en", "school"]];
  P.forEach(([w, a, b, t], i) => ok("B" + (i + 2), r(w, a, b)[0] === t, `${a}→${b}: ${w} → ${t}`, r(w, a, b).slice(0, 4)));
  ok("B14", r("el perro", "es", "et")[0] === "koer" && r("PERRO", "es", "et")[0] === "koer" && r("to eat", "en", "es")[0] === "comer", "con artículo, en mayúsculas y «to eat»");
  ok("B15", !r("tu", "es", "et").length && r("tú", "es", "et").length > 0 && r("mas", "es", "en")[0] === "but" && r("más", "es", "en")[0] === "more" && r("él", "es", "en")[0] === "he" && r("el", "es", "en")[0] === "the", "tú/tu, más/mas, él/el: palabras distintas");
  ok("B16", D.limpio("соба́ка", "ru") === "собака" && D.limpio("мой ёж", "ru") === "мой ёж", "el ruso se escribe sin la tónica y conserva й y ё");
  const si = { es: { camion: "camión", elefnate: "elefante", mochia: "mochila", eskuela: "escuela", perrro: "perro", "el camion": "el camión" }, et: { oun: "õun", opetaja: "õpetaja" }, en: { freind: "friend" } };
  for (const l in si) for (const w in si[l]) ok("C1", D.parecida(w, l) === si[l][w], `${l}: ${w} → ¿${si[l][w]}?`, D.parecida(w, l));
  const no = { es: "tu tú mas más el él si sí culo profesora perros lápices comemos tengo niñas gatas aviones hermanitos simpáticas Andrea perro", et: "koerad raamatud majades laua mehed sõbrad", en: "dogs running houses", ru: "собаки книги еще машинка" };
  for (const l in no) { const x = no[l].split(" ").filter(w => D.parecida(w, l)); ok("C2", !x.length, `${l}: sin avisos falsos (${no[l].split(" ").length} palabras)`, x.map(w => [w, D.parecida(w, l)])); }
  const f = D.filtrar(["ubin", "suur õun", "õun", "oun"], "oun"); ok("D1", f.map(x => x.t).join() === "oun,õun,suur õun" && f[2].a === 5 && f[2].b === 8, "«oun» encuentra «õun»; las exactas primero; marca las letras", f);
  const g = D.filtrar(["соба́ка"], "соба")[0], h = D.filtrar(["ребёнок"], "ребе")[0]; ok("D2", g.t.slice(g.a, g.b) === "соба́" && h.t.slice(h.a, h.b) === "ребё", "en ruso, con tónica y con ё", [g, h]);
  console.log(`${pass}/${pass + fail} correctas`); process.exitCode = fail ? 1 : 0;
})();
