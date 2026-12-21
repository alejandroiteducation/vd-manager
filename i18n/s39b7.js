/* VD Manager · textos de la v0.39-b7 «🎁 Pick a Box y arreglos» (fase14.md §4t): Pick a Box, 🌀 Interferencias, ‹ › en la ventana de pregunta,
   elegir tarjetas de Flashcards, pegar hacia abajo y «Completar las que ya hay», 🎤 en la pizarra. Mandan sobre los textos anteriores. */
(() => {
const es = {
  eng_pick: "Pick a Box", engh_pick: "Al acertar, eliges 1 de 3 cajas: robar puntos (casi siempre a quien tú eliges), cambiar el puesto, doble… Al fallar pierdes el 5 %",
  engh_classic: "Responder preguntas para sumar puntos, con 🌀 interferencias o sin ellas, con cualquier modalidad",
  optTroll: "Interferencias (eventos que molestan a todos de vez en cuando)",
  b7Fail5: "Fallo: −{n} pts (5 %)", b7Half: "Pierdes la mitad: −{n} pts", b7BkSelf: "¡Bancarrota! Te quedas a 0", b7FeedBkSelf: "😱 ¡{name} se queda en bancarrota!",
  b7What_r: "Roba el {p} %", b7What_swap: "Cambia tus puntos con…", b7What_bk: "Bancarrota para…",
  b7WhoPick: "¿A quién?", b7Who_azar: "Al azar: {name}", b7Who_lider: "Al líder: {name}",
  b7How_azar: "al azar", b7How_lider: "al líder", b7How_elige: "elegido por ti", b7How_tarde: "no elegiste a tiempo: al líder",
  b7Bk: "¡{name} se queda a 0!", b7FeedBk: "💥 {a} deja en bancarrota a {b}", b7FxBk: "{name} te ha dejado en bancarrota",
  b7NavP: "Pregunta anterior", b7NavN: "Pregunta siguiente", b7NavNew: "Nueva pregunta",
  b7NavMissing: "A esta pregunta le falta: {f}. ¿Pasas sin guardar los cambios?", b7NavSkip: "Pasar sin guardar",
  b7FcAll: "Todas las tarjetas ({n})", b7FcN: "{n} de {m} tarjetas", b7FcPick: "Elegir tarjetas", b7FcAllBtn: "Todas", b7FcNone: "Ninguna", b7FcInv: "Invertir",
  b7FcFrom: "Desde", b7FcTo: "hasta", b7FcRange: "Marcar solo esas", b7FcSearch: "Buscar…", b7FcShift: "Mayús + clic marca un tramo.", b7FcNoneSel: "No has elegido ninguna tarjeta.",
  b7SelSet: "Crear set con estas", b7SelSetH: "Un set nuevo solo con las tarjetas marcadas",
  b7Filled: "{fill} filas rellenadas · {add} nuevas",
  b7PPmode: "Cómo se añade:", b7PPadd: "Tarjetas nuevas", b7PPfill: "Completar las que ya hay", b7PPrep: "Sustituir lo que ya hay",
  b7PPsum: "{f} tarjetas se completan · {n} no están y se añaden como nuevas", b7PPnewW: "No están en la lista (se añaden nuevas): {w}",
  b7PPgo: "Completar {f} · añadir {n}", b7PPdone: "{f} tarjetas completadas · {n} nuevas",
  b7Heard: "He oído: «{w}». No cuenta: podéis repetir o el profe decide.",
};
const et = {
  eng_pick: "Pick a Box", engh_pick: "Õige vastuse järel valid 1 kastist 3-st: varasta punkte (enamasti sellelt, kelle ise valid), vaheta kohta, topelt… Vale vastus: −5 %",
  engh_classic: "Vasta küsimustele ja kogu punkte, 🌀 segajatega või ilma, iga mänguviisiga",
  optTroll: "Segajad (sündmused, mis aeg-ajalt kõiki segavad)",
  b7Fail5: "Vale: −{n} p (5 %)", b7Half: "Kaotad poole: −{n} p", b7BkSelf: "Pankrot! Sul on 0", b7FeedBkSelf: "😱 {name} läks pankrotti!",
  b7What_r: "Varasta {p} %", b7What_swap: "Vaheta oma punktid…", b7What_bk: "Pankrot…",
  b7WhoPick: "Kellele?", b7Who_azar: "Juhuslikult: {name}", b7Who_lider: "Liidrile: {name}",
  b7How_azar: "juhuslikult", b7How_lider: "liidrile", b7How_elige: "sinu valik", b7How_tarde: "ei valinud õigel ajal: liidrile",
  b7Bk: "{name} jääb 0 punktiga!", b7FeedBk: "💥 {a} viis {b} pankrotti", b7FxBk: "{name} viis sind pankrotti",
  b7NavP: "Eelmine küsimus", b7NavN: "Järgmine küsimus", b7NavNew: "Uus küsimus",
  b7NavMissing: "Sellest küsimusest puudub: {f}. Kas lähed edasi muudatusi salvestamata?", b7NavSkip: "Edasi salvestamata",
  b7FcAll: "Kõik kaardid ({n})", b7FcN: "{n} / {m} kaardist", b7FcPick: "Vali kaardid", b7FcAllBtn: "Kõik", b7FcNone: "Mitte ühtegi", b7FcInv: "Pööra ümber",
  b7FcFrom: "Alates", b7FcTo: "kuni", b7FcRange: "Märgi ainult need", b7FcSearch: "Otsi…", b7FcShift: "Shift + klõps märgib vahemiku.", b7FcNoneSel: "Sa ei valinud ühtegi kaarti.",
  b7SelSet: "Loo set nendega", b7SelSetH: "Uus set ainult märgitud kaartidega",
  b7Filled: "{fill} rida täidetud · {add} uut",
  b7PPmode: "Kuidas lisada:", b7PPadd: "Uued kaardid", b7PPfill: "Täienda olemasolevaid", b7PPrep: "Asenda olemasolev",
  b7PPsum: "{f} kaarti täiendatakse · {n} puuduvad ja lisatakse uutena", b7PPnewW: "Pole nimekirjas (lisatakse uutena): {w}",
  b7PPgo: "Täienda {f} · lisa {n}", b7PPdone: "{f} kaarti täiendatud · {n} uut",
  b7Heard: "Kuulsin: „{w}“. Ei loe: proovige uuesti või õpetaja otsustab.",
};
Object.assign(I18N.es, es);
Object.assign(I18N.et, et);
})();
