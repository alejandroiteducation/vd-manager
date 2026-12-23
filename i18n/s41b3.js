/* VD Manager · textos de la 16C «Sugerencias de los alumnos» (v0.41-b4; fase16.md §9). */
(() => {
const es = {
  sgBtn: "Mi respuesta también vale", sgQue: "¿Qué palabra?", sgSend: "Enviar", sgOk: "Gracias, tu profe lo mirará.", sgYa: "Esa palabra ya vale.", sgFea: "Esa palabra no se puede enviar.", sgVacia: "Escribe una palabra (40 letras como mucho).",
  sgTope: "Ya has enviado todas las que podías.", sgFallo: "No se ha podido enviar. Inténtalo otra vez.", sgFails: "Tus fallos",
  sgTab: "Sugerencias", sgN: "{n} alumnos", sgN1: "{n} alumno", sgCard: "la tarjeta dice «{w}»", sgInfH: "Palabras que tus alumnos creen que también valen. Decide si valen en tu set; en la biblioteca común lo decide el administrador.",
  sgSi: "También vale", sgNo: "No vale", sgSiOk: "Desde ahora «{w}» vale en esa tarjeta.", sgNoOk: "«{w}» no vale en esa tarjeta.", sgEleg: "En esta pregunta no se escribe la respuesta: aquí no hay nada que decidir.", sgGone: "La pregunta ya no está en tus sets.",
  sgAdmH: "Lo proponen los alumnos. Al aceptar, entra en la biblioteca común. Los sets de los profesores no cambian.", sgPor: "propuesta por {n}", sgPor1: "propuesta por 1", sgDic: "Está en el diccionario",
  sgAcc: "Aceptar", sgRej: "Rechazar", sgAccOk: "«{w}» está en la biblioteca común.", sgRejOk: "«{w}» rechazada: no volverá a salir.", sgIAb: "Copiar pregunta para una IA",
  sgIA: "¿Es correcto «{wb}» ({lb}) como traducción de «{wa}» ({la})?", sgIAex: "La respuesta prevista era «{ex}».", sgIAq: "Responde breve: 1) sí o no; 2) si es coloquial, formal, anticuada o tiene una falta; 3) en qué se diferencia de la prevista; 4) un ejemplo corto."
};
const et = {
  sgBtn: "Minu vastus sobib ka", sgQue: "Mis sõna?", sgSend: "Saada", sgOk: "Aitäh, õpetaja vaatab selle üle.", sgYa: "See sõna juba sobib.", sgFea: "Seda sõna ei saa saata.", sgVacia: "Kirjuta üks sõna (kuni 40 tähemärki).",
  sgTope: "Oled juba kõik lubatud ettepanekud saatnud.", sgFallo: "Saatmine ebaõnnestus. Proovi uuesti.", sgFails: "Sinu vead",
  sgTab: "Ettepanekud", sgN: "{n} õpilast", sgN1: "{n} õpilane", sgCard: "kaardil on „{w}“", sgInfH: "Sõnad, mis õpilaste arvates samuti sobivad. Otsusta, kas need sobivad sinu komplektis; ühiskogu üle otsustab administraator.",
  sgSi: "Sobib ka", sgNo: "Ei sobi", sgSiOk: "Nüüdsest sobib sellel kaardil ka „{w}“.", sgNoOk: "„{w}“ sellel kaardil ei sobi.", sgEleg: "Selles küsimuses vastust ei kirjutata: siin pole midagi otsustada.", sgGone: "Seda küsimust sinu komplektides enam ei ole.",
  sgAdmH: "Õpilaste ettepanekud. Kui võtad sõna vastu, lisatakse see ühiskogusse. Õpetajate komplektid ei muutu.", sgPor: "ettepaneku tegi {n} õpilast", sgPor1: "ettepaneku tegi 1 õpilane", sgDic: "On sõnastikus",
  sgAcc: "Võta vastu", sgRej: "Lükka tagasi", sgAccOk: "„{w}“ on nüüd ühiskogus.", sgRejOk: "„{w}“ lükati tagasi: seda enam ei näidata.", sgIAb: "Kopeeri küsimus tehisaru jaoks",
  sgIA: "Kas „{wb}“ ({lb}) on õige tõlge sõnale „{wa}“ ({la})?", sgIAex: "Oodatud vastus oli „{ex}“.", sgIAq: "Vasta lühidalt: 1) jah või ei; 2) kas see on kõnekeelne, ametlik, vananenud või kirjaveaga; 3) mille poolest see oodatud vastusest erineb; 4) üks lühike näide."
};
const en = {
  sgBtn: "My answer is right too", sgQue: "Which word?", sgSend: "Send", sgOk: "Thanks, your teacher will look at it.", sgYa: "That word is already accepted.", sgFea: "That word can't be sent.", sgVacia: "Type a word (40 characters at most).",
  sgTope: "You have already sent as many as you can.", sgFallo: "It couldn't be sent. Try again.", sgFails: "Your mistakes",
  sgTab: "Suggestions", sgN: "{n} students", sgN1: "{n} student", sgCard: "the card says “{w}”", sgInfH: "Words your students think are right too. You decide for your set; the administrator decides for the shared library.",
  sgSi: "Accept it too", sgNo: "Not accepted", sgSiOk: "From now on “{w}” is accepted on that card.", sgNoOk: "“{w}” is not accepted on that card.", sgEleg: "The answer isn't typed in this question, so there is nothing to decide here.", sgGone: "The question is no longer in your sets.",
  sgAdmH: "Suggested by students. If you accept a word, it goes into the shared library. Teachers' sets don't change.", sgPor: "suggested by {n}", sgPor1: "suggested by 1", sgDic: "It is in the dictionary",
  sgAcc: "Accept", sgRej: "Reject", sgAccOk: "“{w}” is in the shared library.", sgRejOk: "“{w}” rejected: it won't appear again.", sgIAb: "Copy question for an AI",
  sgIA: "Is “{wb}” ({lb}) a correct translation of “{wa}” ({la})?", sgIAex: "The expected answer was “{ex}”.", sgIAq: "Answer briefly: 1) yes or no; 2) whether it is colloquial, formal, dated or misspelt; 3) how it differs from the expected one; 4) one short example."
};
for (const [l, o] of Object.entries({ es, et, en })) I18N[l] = Object.assign(I18N[l] || {}, o);
})();
