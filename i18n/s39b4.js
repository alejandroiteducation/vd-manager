/* VD Manager · textos de la v0.39-b4 «📊 Informe y revisión de partidas» (fase14.md §2.48, parte B): resumen (modelo Blooket),
   tabla alumnos × preguntas (modelo Formative), ficha del alumno y ⬇ Excel. Mandan sobre los textos anteriores. */
(() => {
const es = {
  infVer: "Ver informe", infTitle: "Informe de la partida", infResumen: "Resumen", infTabla: "Tabla", infExcel: "Descargar (Excel)",
  infPctClase: "aciertos de la clase", infCorrectas: "correctas", infIncorrectas: "incorrectas", infAlumnos: "alumnos", infRespuestas: "respuestas", infTiempoMedio: "tiempo medio",
  infTotal: "total", infClasif: "Clasificación", infClase: "clase", infVerFicha: "Ver su ficha", infTocaAlumno: "Toca un alumno para ver su ficha.",
  infMasFalladas: "Las más falladas primero", infSinResp: "sin responder", infPrimerIntento: "Contrarreloj y carrera: cuenta el primer intento de cada pregunta; «×N» = la contestó N veces.",
  infTablaH: "Toca una casilla para ver la respuesta, la solución y el tiempo; toca el número de una pregunta para ver las respuestas de la clase.",
  infRespuesta: "Respuesta", infSolucion: "Solución", infIntento: "Intento", infTiempoS: "Tiempo (s)", infTilde: "Tilde",
  infMostrar: "Mostrar", infTodas: "Todas las preguntas", infSoloFalladas: "Solo las falladas", infOrden: "Orden", infPorNum: "Por número", infPorFallos: "Por % de fallos de la clase",
  infLuegoBien: "luego bien", infNada: "No hay preguntas que enseñar.", infVarios: "{n} con varios intentos",
  infAntigua: "Partida anterior a la v0.39-b4: solo hay el resumen (sin tabla ni fichas).",
  infSinTablaJ: "Partido, Eliminatorias, Tenis y Fleet Hunter: solo el resumen (sin tabla alumnos × preguntas).",
  infLoadFail: "No se ha podido cargar el detalle de la partida: se ve solo el resumen.", infXlsFail: "No se ha podido crear el Excel (¿sin conexión?): se ha descargado en CSV.",
  infHoja_Resumen: "Resumen", infHoja_Tabla: "Tabla", infHoja_Respuestas: "Respuestas",
  /* b4.1 (§2.49) */
  amh_touch: "Elegir, verdadero/falso, relacionar…", amh_write: "Escribir la respuesta", amNone: "Marca al menos una (Tocar, Escribir, Oral o Tildes) que tenga preguntas en los sets elegidos.",
  rqrPrev: "Jugar yo también", rqrPrevH: "Abre la pantalla del alumno en otra pestaña para probar la partida tú mismo (cuentas como un jugador más).",
  prevName: "Profe", prevBanner: "Vista previa del profesor: entras como un alumno más. Cierra esta pestaña al terminar."
};
const et = {
  infVer: "Vaata aruannet", infTitle: "Mängu aruanne", infResumen: "Kokkuvõte", infTabla: "Tabel", infExcel: "Laadi alla (Excel)",
  infPctClase: "klassi õiged vastused", infCorrectas: "õiged", infIncorrectas: "valed", infAlumnos: "õpilast", infRespuestas: "vastust", infTiempoMedio: "keskmine aeg",
  infTotal: "kokku", infClasif: "Paremusjärjestus", infClase: "klass", infVerFicha: "Vaata tema kaarti", infTocaAlumno: "Puuduta õpilast, et näha tema kaarti.",
  infMasFalladas: "Enim eksitud ees", infSinResp: "vastamata", infPrimerIntento: "Ajapiirang ja võidujooks: arvestatakse iga küsimuse esimest katset; «×N» = vastas N korda.",
  infTablaH: "Puuduta lahtrit, et näha vastust, lahendust ja aega; puuduta küsimuse numbrit, et näha klassi vastuseid.",
  infRespuesta: "Vastus", infSolucion: "Lahendus", infIntento: "Katse", infTiempoS: "Aeg (s)", infTilde: "Rõhumärk",
  infMostrar: "Näita", infTodas: "Kõik küsimused", infSoloFalladas: "Ainult valed", infOrden: "Järjestus", infPorNum: "Numbri järgi", infPorFallos: "Klassi vigade % järgi",
  infLuegoBien: "hiljem õigesti", infNada: "Pole midagi näidata.", infVarios: "{n} mitme katsega",
  infAntigua: "Mäng enne versiooni v0.39-b4: ainult kokkuvõte (tabelit ega kaarte pole).",
  infSinTablaJ: "Matš, väljalangemine, tennis ja Fleet Hunter: ainult kokkuvõte (tabelit õpilased × küsimused pole).",
  infLoadFail: "Mängu üksikasju ei õnnestunud laadida: näha on ainult kokkuvõte.", infXlsFail: "Exceli faili ei õnnestunud luua (võrguühendus puudub?): laaditi alla CSV.",
  infHoja_Resumen: "Kokkuvõte", infHoja_Tabla: "Tabel", infHoja_Respuestas: "Vastused",
  amh_touch: "Valik, õige/vale, ühendamine…", amh_write: "Kirjuta vastus", amNone: "Märgi vähemalt üks (Puuduta, Kirjuta, Suuline või Rõhumärgid), millele valitud setides on küsimusi.",
  rqrPrev: "Mängin ka ise", rqrPrevH: "Avab õpilase vaate uuel vahelehel, et saaksid mängu ise proovida (oled üks mängija rohkem).",
  prevName: "Õpetaja", prevBanner: "Õpetaja eelvaade: sisened nagu õpilane. Sulge see vaheleht, kui oled lõpetanud."
};
Object.assign(I18N.es, es);
Object.assign(I18N.et, et);
})();
