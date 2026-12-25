/* VD Manager · textos de la pantalla de verbos (js/verbos-ui.js). Se cargan con ella, solo en la cuenta del profesor (v0.44-b6.1) */
(() => {
const es = {
  vbQue: "¿Qué vas a crear?", vbK_n: "Palabras", vbK_nh: "con artículo", vbK_v: "Verbos", vbK_vh: "con pronombre", vbK_o: "Frases y otras", vbK_oh: "sin nada delante", vbVerbo: "Verbo", vbRellena: "Rellenar",
  vbComo: "¿Cómo es?", vbT_n: "Normal", vbT_s: "Con se", vbT_g: "Como gustar", vbTiempo: "Tiempo", vbPres: "Presente", vbCosas: "¿Cuántas cosas?", vbN1: "Una", vbN2: "Varias", vbFormas: "Formas",
  vbF_2: "Las dos", vbF_s: "Afirmativo", vbF_n: "Negativo", vbReg: "Español de", vbR_es: "España", vbR_am: "América", vbTarj: "La tarjeta", vbQ_quien: "¿Quién?", vbQ_forma: "Escribe la forma", vbQ_une: "Une",
  vbQ_uneH: "pronombre y forma", vbQ_neg: "Dilo en negativo", vbTapa: "Tapar", vbVer: "Ver todo", vbTapF: "Tapar formas", vbTapP: "Tapar pronombres", vbTrad: "Con traducción",
  vbSinTr: "Esta lista no tiene traducción. Escríbela en la tabla.", vbPers: "Pronombres (toca para poner o quitar)", vbDest: "Destapar", vbVerL: "Ver como lista", vbVerT: "Ver como tabla",
  vbVacia: "Escribe un verbo y pulsa «Rellenar».", vbNoEs: "«{v}» no parece un verbo en infinitivo.", vbRegla: "«{v}»: rellenado con la regla de los verbos regulares. Repásalo.",
  vbHecho: "Set creado con {n} preguntas", vbMira: "Mira el pronombre", vbTr: "Traducir", vbTrOk: "Traducciones puestas: {n}.", vbTrMira: "Traducciones puestas: {n}. Repásalas: las ha hecho un traductor.",
  vbTrNo: "Todas las formas tienen ya su traducción.", vbTrMal: "El traductor no responde. Prueba más tarde o escríbelas a mano."
};
const et = {
  vbQue: "Mida soovid luua?", vbK_n: "Sõnad", vbK_nh: "artikliga", vbK_v: "Tegusõnad", vbK_vh: "asesõnaga", vbK_o: "Laused ja muu", vbK_oh: "ilma millegita ees", vbVerbo: "Tegusõna", vbRellena: "Täida",
  vbComo: "Milline?", vbT_n: "Tavaline", vbT_s: "Koos se-ga", vbT_g: "Nagu gustar", vbTiempo: "Aeg", vbPres: "Olevik", vbCosas: "Mitu asja?", vbN1: "Üks", vbN2: "Mitu", vbFormas: "Vormid", vbF_2: "Mõlemad",
  vbF_s: "Jaatav", vbF_n: "Eitav", vbReg: "Hispaania keel", vbR_es: "Hispaania", vbR_am: "Ameerika", vbTarj: "Kaart", vbQ_quien: "Kes?", vbQ_forma: "Kirjuta vorm", vbQ_une: "Ühenda",
  vbQ_uneH: "asesõna ja vorm", vbQ_neg: "Ütle eitavalt", vbTapa: "Kata", vbVer: "Näita kõike", vbTapF: "Kata vormid", vbTapP: "Kata asesõnad", vbTrad: "Koos tõlkega",
  vbSinTr: "Sellel loendil pole tõlget. Kirjuta see tabelisse.", vbPers: "Asesõnad (puuduta, et lisada või eemaldada)", vbDest: "Ava", vbVerL: "Näita loendina", vbVerT: "Näita tabelina",
  vbVacia: "Kirjuta tegusõna ja vajuta „Täida“.", vbNoEs: "„{v}“ ei tundu olevat tegusõna infinitiivis.", vbRegla: "„{v}“: täidetud reeglipäraste tegusõnade järgi. Vaata üle.",
  vbHecho: "Set loodud, {n} küsimust", vbMira: "Vaata asesõna", vbTr: "Tõlgi", vbTrOk: "Tõlkeid lisatud: {n}.", vbTrMira: "Tõlkeid lisatud: {n}. Vaata need üle: need tegi tõlkeprogramm.",
  vbTrNo: "Kõigil vormidel on juba tõlge.", vbTrMal: "Tõlkeprogramm ei vasta. Proovi hiljem uuesti või kirjuta ise."
};
const en = {
  vbQue: "What are you going to create?", vbK_n: "Words", vbK_nh: "with an article", vbK_v: "Verbs", vbK_vh: "with a pronoun", vbK_o: "Phrases and others", vbK_oh: "with nothing in front", vbVerbo: "Verb",
  vbRellena: "Fill in", vbComo: "What kind?", vbT_n: "Normal", vbT_s: "With se", vbT_g: "Like gustar", vbTiempo: "Tense", vbPres: "Present", vbCosas: "How many things?", vbN1: "One", vbN2: "Several",
  vbFormas: "Forms", vbF_2: "Both", vbF_s: "Affirmative", vbF_n: "Negative", vbReg: "Spanish from", vbR_es: "Spain", vbR_am: "Latin America", vbTarj: "The card", vbQ_quien: "Who?", vbQ_forma: "Write the form",
  vbQ_une: "Match", vbQ_uneH: "pronoun and form", vbQ_neg: "Say it in the negative", vbTapa: "Cover", vbVer: "Show all", vbTapF: "Cover forms", vbTapP: "Cover pronouns", vbTrad: "With translation",
  vbSinTr: "This list has no translation. Type it in the table.", vbPers: "Pronouns (tap to add or remove)", vbDest: "Uncover", vbVerL: "View as list", vbVerT: "View as table",
  vbVacia: "Type a verb and press “Fill in”.", vbNoEs: "“{v}” does not look like an infinitive.", vbRegla: "“{v}”: filled in with the rule for regular verbs. Please check it.",
  vbHecho: "Set created with {n} questions", vbMira: "Check the pronoun", vbTr: "Translate", vbTrOk: "Translations added: {n}.",
  vbTrMira: "Translations added: {n}. Check them: they come from a machine translator.", vbTrNo: "Every form already has a translation.",
  vbTrMal: "The translator is not responding. Try again later or type them yourself."
};
const ru = {
  vbQue: "Что вы хотите создать?", vbK_n: "Слова", vbK_nh: "с артиклем", vbK_v: "Глаголы", vbK_vh: "с местоимением", vbK_o: "Фразы и другое", vbK_oh: "ничего впереди", vbVerbo: "Глагол",
  vbRellena: "Заполнить", vbComo: "Какой?", vbT_n: "Обычный", vbT_s: "С se", vbT_g: "Как gustar", vbTiempo: "Время", vbPres: "Настоящее", vbCosas: "Сколько предметов?", vbN1: "Один", vbN2: "Несколько",
  vbFormas: "Формы", vbF_2: "Обе", vbF_s: "Утверждение", vbF_n: "Отрицание", vbReg: "Испанский", vbR_es: "Испания", vbR_am: "Америка", vbTarj: "Карточка", vbQ_quien: "Кто?", vbQ_forma: "Напиши форму",
  vbQ_une: "Соедини", vbQ_uneH: "местоимение и форму", vbQ_neg: "Скажи с отрицанием", vbTapa: "Закрыть", vbVer: "Показать всё", vbTapF: "Закрыть формы", vbTapP: "Закрыть местоимения", vbTrad: "С переводом",
  vbSinTr: "В этом списке нет перевода. Впишите его в таблицу.", vbPers: "Местоимения (нажмите, чтобы добавить или убрать)", vbDest: "Открыть", vbVerL: "Списком", vbVerT: "Таблицей",
  vbVacia: "Введите глагол и нажмите «Заполнить».", vbNoEs: "«{v}» не похоже на инфинитив.", vbRegla: "«{v}»: заполнено по правилу правильных глаголов. Проверьте.", vbHecho: "Набор создан, вопросов: {n}",
  vbMira: "Посмотри на местоимение", vbTr: "Перевести", vbTrOk: "Добавлено переводов: {n}.", vbTrMira: "Добавлено переводов: {n}. Проверьте их: это машинный перевод.", vbTrNo: "У всех форм уже есть перевод.",
  vbTrMal: "Переводчик не отвечает. Попробуйте позже или впишите сами."
};
Object.assign(I18N.es, es); Object.assign(I18N.et, et); I18N.en = Object.assign(I18N.en || {}, en); I18N.ru = Object.assign(I18N.ru || {}, ru);
})();
