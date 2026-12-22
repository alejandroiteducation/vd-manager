/* VD Manager · textos de la v0.40-b6 (fase15.md 15E): traducir enunciados y explicaciones. ES · ET · EN · RU. */
(() => {
const es = {
  frSecc: "Enunciado y explicación en otros idiomas", frTitulo: "Traducir enunciados y explicaciones", frEnun: "Enunciado", frEnuns: "Enunciados", frExpls: "Explicaciones", frRellenar: "Traducir lo que falta",
  frAlumno: "El alumno los ve debajo del original, en el idioma de su interfaz.", frNota: "Los textos se envían a MyMemory (español) o a TartuNLP. Revísalos: lo guardado lleva 🤖 hasta que lo confirmes.",
  frNada: "No falta ninguna traducción.", frFallo: "Los traductores no han respondido. Prueba más tarde o escríbelo a mano.", frConfirmadas: "{n} traducciones confirmadas", frRevisa: "Has cambiado el original: revisa sus traducciones."
};
const et = {
  frSecc: "Küsimus ja selgitus teistes keeltes", frTitulo: "Tõlgi küsimused ja selgitused", frEnun: "Küsimus", frEnuns: "Küsimused", frExpls: "Selgitused", frRellenar: "Tõlgi puuduolevad",
  frAlumno: "Õpilane näeb neid originaali all oma kasutajaliidese keeles.", frNota: "Tekstid saadetakse MyMemorysse (hispaania keel) või TartuNLP-sse. Vaata need üle: salvestatul on 🤖, kuni sa selle kinnitad.",
  frNada: "Ükski tõlge ei puudu.", frFallo: "Tõlketeenused ei vastanud. Proovi hiljem või kirjuta ise.", frConfirmadas: "{n} tõlget kinnitatud", frRevisa: "Muutsid originaali: vaata tõlked üle."
};
const en = {
  frSecc: "Question and explanation in other languages", frTitulo: "Translate questions and explanations", frEnun: "Question text", frEnuns: "Question texts", frExpls: "Explanations", frRellenar: "Translate what's missing",
  frAlumno: "Students see them below the original, in the language of their interface.", frNota: "The texts are sent to MyMemory (Spanish) or TartuNLP. Review them: saved ones carry 🤖 until you confirm them.",
  frNada: "No translations are missing.", frFallo: "The translators did not answer. Try again later or type it yourself.", frConfirmadas: "{n} translations confirmed", frRevisa: "You changed the original: check its translations."
};
const ru = {
  frSecc: "Вопрос и объяснение на других языках", frTitulo: "Перевести вопросы и объяснения", frEnun: "Вопрос", frEnuns: "Вопросы", frExpls: "Объяснения", frRellenar: "Перевести недостающее",
  frAlumno: "Ученик видит их под оригиналом на языке своего интерфейса.", frNota: "Тексты отправляются в MyMemory (испанский) или TartuNLP. Проверьте их: сохранённые отмечены 🤖, пока вы их не подтвердите.",
  frNada: "Все переводы уже есть.", frFallo: "Переводчики не ответили. Попробуйте позже или введите вручную.", frConfirmadas: "Подтверждено переводов: {n}", frRevisa: "Вы изменили оригинал: проверьте переводы."
};
for (const [l, o] of Object.entries({ es, et, en, ru })) I18N[l] = Object.assign(I18N[l] || {}, o);
})();
