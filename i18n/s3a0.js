/* VD Manager · textos de la 14D · bloque 3A-0: ⌨ Escribe (respuesta libre, como el «Typing Answer» de Blooket), imágenes elegidas a mano
   en las respuestas y las parejas, idiomas al importar desde Flashcards e idioma del set y de la pregunta, tiempo libre.
   Se suman a es/et (en/ru siguen pendientes y usan el español). */
(() => {
const es = {
  qt_escribe: "Respuesta", vqp_escribe: "", qt_elegir: "Elección múltiple", qt_elegir_audio: "Elección múltiple con audio",      // 3A-0: nombres como Blooket (Alejandro, 14/12)
  seTx_esc: "Pregunta (opcional)", seTx_escPh: "Escribe la pregunta… (puede ir vacía)",
  seValidAns: "Respuestas válidas (mayúsculas y signos no cuentan)", seValidAnsPh: "Escribe una respuesta válida…", seAddValidAns: "Añadir otra respuesta",
  seCmpH: "Pulsa para cambiar: «Es exactamente» o «Contiene» (vale si la respuesta la lleva dentro)",
  seEscH: "El alumno escribe la respuesta. Con «Contiene», «es un perro» vale para «perro».",
  seOptImg: "Imagen", seImgName: "Nombre (opcional)", sePairImgH: "Cada lado puede ser texto, imagen o las dos cosas (🖼).",
  qm_contiene: "una respuesta válida",
  seIdiomaQ: "Idioma de la respuesta", seIdiomaSet: "Idioma del set", fcPalEn: "Palabra en", fcParEn: "Pareja / enunciado en",
  fcSalta: "{n} palabras sin ese idioma (o sin imagen): no se han añadido", fcAResp: "🎲 solo funciona en español: en otro idioma se crean como ⌨ Respuesta",
  tmHelp: "Segundos (de 3 a 600) · 0 = sin límite", tmHelpQ: "Segundos (de 3 a 600) · vacío = el del set · 0 = sin límite"
};
const et = {
  qt_escribe: "Vastus", vqp_escribe: "", qt_elegir: "Valikvastus", qt_elegir_audio: "Valikvastus heliga",
  seTx_esc: "Küsimus (valikuline)", seTx_escPh: "Kirjuta küsimus… (võib jääda tühjaks)",
  seValidAns: "Õiged vastused (suur- ja väiketäht ning märgid ei loe)", seValidAnsPh: "Kirjuta õige vastus…", seAddValidAns: "Lisa veel üks vastus",
  seCmpH: "Vajuta, et muuta: «Täpselt sama» või «Sisaldab» (õige, kui vastus sisaldab seda)",
  seEscH: "Õpilane kirjutab vastuse. «Sisaldab» puhul sobib «es un perro» vastuseks «perro».",
  seOptImg: "Pilt", seImgName: "Nimi (valikuline)", sePairImgH: "Kumbki pool võib olla tekst, pilt või mõlemad (🖼).",
  qm_contiene: "õige vastus",
  seIdiomaQ: "Vastuse keel", seIdiomaSet: "Komplekti keel", fcPalEn: "Sõna keeles", fcParEn: "Paariline / küsimus keeles",
  fcSalta: "{n} sõnal pole seda keelt (või pilti): neid ei lisatud", fcAResp: "🎲 töötab ainult hispaania keeles: teises keeles luuakse ⌨ Vastus",
  tmHelp: "Sekundid (3 kuni 600) · 0 = piiranguta", tmHelpQ: "Sekundid (3 kuni 600) · tühi = komplekti oma · 0 = piiranguta"
};
Object.assign(I18N.es, es); Object.assign(I18N.et, et);
})();
