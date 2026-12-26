/* VD Manager · v0.45-b2 · textos de 📋 Tabla (tablero y editor). A demanda, con js/tabla.js. ES · ET · EN (el ruso cae al español). */
(function () {
  "use strict";
  Object.assign(I18N.es, {
    tbModo: "Cómo se juega", tbArrastra: "👆 Arrastrar", tbEscribe: "⌨ Escribir", tbPalabras: "Tarjetas para colocar", tbVacia: "vacía",
    tbEdH: "La primera fila y la primera columna son los nombres. Una casilla vacía no sale. Con 👁, la casilla ya sale puesta, como modelo. Varias respuestas válidas: soy | yo soy.", tbEsq: "Esquina", tbCol: "Columna {n}", tbFila: "Fila {n}", tbAddCol: "Columna", tbAddFila: "Fila", tbDelCol: "Quitar la columna {n}", tbDelFila: "Quitar la fila {n}", tbDada: "Ya puesta (modelo)", tbPega: "Intro: la casilla de abajo · También puedes pegar una tabla de Excel",
    tbVerbos: "Listas de verbos", tbVerbosH: "Marca una o varias: cada verbo es una columna.", tbOtras: "Otra lista (palabra y pareja)", clListH_tabla: "Pega una tabla de Excel o una fila por línea: «yo ; soy ; estoy». La primera línea son los nombres de las columnas: « ; ser ; estar»."
  });
  Object.assign(I18N.et, {
    tbModo: "Kuidas mängida", tbArrastra: "👆 Lohista", tbEscribe: "⌨ Kirjuta", tbPalabras: "Kaardid", tbVacia: "tühi",
    tbEdH: "Esimene rida ja esimene veerg on nimed. Tühja lahtrit ei näidata. Nupuga 👁 on lahter juba täidetud, eeskujuks. Mitu õiget vastust: soy | yo soy.", tbEsq: "Nurk", tbCol: "Veerg {n}", tbFila: "Rida {n}", tbAddCol: "Veerg", tbAddFila: "Rida", tbDelCol: "Kustuta veerg {n}", tbDelFila: "Kustuta rida {n}", tbDada: "Juba täidetud (eeskuju)", tbPega: "Enter: alumine lahter · Võid kleepida ka Exceli tabeli",
    tbVerbos: "Tegusõnade loendid", tbVerbosH: "Märgi üks või mitu: iga tegusõna on üks veerg.", tbOtras: "Muu loend (sõna ja paariline)", clListH_tabla: "Kleebi Exceli tabel või üks rida korraga: «yo ; soy ; estoy». Esimene rida on veergude nimed: « ; ser ; estar»."
  });
  I18N.en = Object.assign(I18N.en || {}, {
    tbModo: "How to play", tbArrastra: "👆 Drag", tbEscribe: "⌨ Type", tbPalabras: "Cards to place", tbVacia: "empty",
    tbEdH: "The first row and the first column are the names. An empty cell doesn't show. With 👁, the cell is already filled in, as a model. Several valid answers: soy | yo soy.", tbEsq: "Corner", tbCol: "Column {n}", tbFila: "Row {n}", tbAddCol: "Column", tbAddFila: "Row", tbDelCol: "Remove column {n}", tbDelFila: "Remove row {n}", tbDada: "Already filled in (model)", tbPega: "Enter: the cell below · You can also paste an Excel table",
    tbVerbos: "Verb lists", tbVerbosH: "Tick one or more: each verb is a column.", tbOtras: "Another list (word and pair)", clListH_tabla: "Paste an Excel table or one row per line: “yo ; soy ; estoy”. The first line holds the column names: “ ; ser ; estar”."
  });
})();
