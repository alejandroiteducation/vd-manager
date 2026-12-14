/* VD Manager · textos de la 14D · bloque 3A: plantillas que leen sets (fila 🧩), 👤 Individual de los sets manuales y vídeo de la sala.
   Se suman a es/et (en/ru siguen pendientes y usan el español). */
(() => {
const es = {
  tplRow: "Plantillas", tplRowH: "Se juegan con lo que tiene el set, sin copiar ni guardar nada. Solo salen las que encajan; las demás, abajo, con el motivo.",
  tplN: "{n} elementos", tplNone: "Ninguna plantilla encaja con lo que tiene este set.", tplNo: "{n} plantillas no se pueden jugar con este set: por qué",
  tplFalta_grupos: "necesita 2 grupos o más (🗂 Clasifica, o 2 sets de Flashcards)", tplFalta_frases: "necesita frases (🔀 Ordena la frase)",
  tplFalta_huecos: "necesita frases con huecos (🧩 Rellena el hueco)", tplFalta_parejas: "necesita palabras (con su pareja o su imagen)", tplFalta_no: "no toma las palabras de un set",
  tplEmptyFc: "Este set de Flashcards no tiene palabras", tplPlayFc: "Jugar con una plantilla",
  tplFrom: "Palabras de un set", tplFromGo: "Tomar", tplFromOk: "{n} copiadas ({i} con imagen). Puedes cambiarlas en la lista.",
  indT: "👤 Individual (práctica libre)", indH: "Enlace o QR para practicar el set en el móvil, cada uno a su ritmo, con el motor de los juegos. No se guardan resultados.",
  indPub: "Crear el enlace", indUpd: "Actualizar con los cambios del set", indRevoke: "Retirar el enlace", indRevokeQ: "¿Retirar el enlace de práctica de «{name}»? Quien lo abra verá que ya no está.",
  indRevoked: "Enlace retirado", indNone: "No hay preguntas que se puedan practicar solas en este set", indDone: "Enlace de práctica listo", indSkip: "{n} no entran (🗣 de voz marcada a mano o incompletas)",
  indAt: "Publicado el {d} · {n} preguntas", indOld: "El set ha cambiado después: pulsa «Actualizar» para que lo vean.",
  indStart: "Empezar", indAgain: "Otra vez", indEnd: "Terminar", indScore: "✔ {ok} · ✘ {bad}", indFree: "Práctica libre: no se guarda nada.", indDoneT: "¡Ronda terminada!", indClosed: "Este enlace ya no está disponible",
  vlLoopH: "Sala de espera: el vídeo se repite sin subtítulos hasta que empieces."
};
const et = {
  tplRow: "Mallid", tplRowH: "Mängitakse komplekti sisuga, midagi ei kopeerita ega salvestata. Näha on ainult sobivad mallid; teised all koos põhjusega.",
  tplN: "{n} elementi", tplNone: "Ükski mall ei sobi selle komplekti sisuga.", tplNo: "{n} malli ei saa selle komplektiga mängida: miks",
  tplFalta_grupos: "vaja on vähemalt 2 rühma (🗂 Rühmita või 2 kaardikomplekti)", tplFalta_frases: "vaja on lauseid (🔀 Järjesta lause)",
  tplFalta_huecos: "vaja on lünkadega lauseid (🧩 Täida lünk)", tplFalta_parejas: "vaja on sõnu (koos paarilise või pildiga)", tplFalta_no: "ei võta sõnu komplektist",
  tplEmptyFc: "Selles kaardikomplektis pole sõnu", tplPlayFc: "Mängi malliga",
  tplFrom: "Sõnad komplektist", tplFromGo: "Võta", tplFromOk: "{n} kopeeritud ({i} pildiga). Saad neid loendis muuta.",
  indT: "👤 Iseseisev (vaba harjutus)", indH: "Link või QR, et komplekti telefonis omas tempos harjutada mängude mootoriga. Tulemusi ei salvestata.",
  indPub: "Loo link", indUpd: "Uuenda komplekti muudatustega", indRevoke: "Võta link maha", indRevokeQ: "Kas võtta «{name}» harjutuslink maha? Avaja näeb, et seda enam pole.",
  indRevoked: "Link võeti maha", indNone: "Selles komplektis pole küsimusi, mida saaks iseseisvalt harjutada", indDone: "Harjutuslink on valmis", indSkip: "{n} ei lähe (🗣 käsitsi märgitav kõne või poolikud)",
  indAt: "Avaldatud {d} · {n} küsimust", indOld: "Komplekt on hiljem muutunud: vajuta «Uuenda», et nad seda näeksid.",
  indStart: "Alusta", indAgain: "Uuesti", indEnd: "Lõpeta", indScore: "✔ {ok} · ✘ {bad}", indFree: "Vaba harjutus: midagi ei salvestata.", indDoneT: "Voor läbi!", indClosed: "See link pole enam saadaval",
  vlLoopH: "Ooteruum: video kordub subtiitriteta, kuni alustad."
};
Object.assign(I18N.es, es); Object.assign(I18N.et, et);
})();
