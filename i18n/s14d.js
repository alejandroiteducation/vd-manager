/* VD Manager · textos de la Fase 14D (bloque 1): Elegir juego → Ajustes → Sala, motor común (js/motor.js), Ruleta en el móvil,
   ⚙ en partida, 🎭 trolear a mano y ⋯ en cada alumno (js/mando.js), deberes y reglas de respuesta (otras válidas, «Contiene»).
   Se suman a es/et (en/ru siguen pendientes y usan el español). */
(() => {
const es = {
  /* Elegir juego */
  jgSkip: "{n} de {tipo} no se usan", jgSkip1: "1 de {tipo} no se usa", jgSkipN: "{n} preguntas no se usan: {ico}", jgSetsLbl: "Sets", jgUsesAll: "Usa las {n} preguntas", jgUsesAll1: "Usa la pregunta",
  jgRuletaH: "Responder preguntas y, tras cada acierto, girar la ruleta: multiplica los puntos de esa pregunta (×1, ×2, ×3 o ×5)",
  jgNoPhones: "Sin móviles", jgBoardH: "Una sola pantalla para toda la clase: equipos con ruleta, contra el jefe o tenis. Las de escribir y hablar las marcas tú.", jgWholeClass: "toda la clase",
  /* Ajustes */
  jgNQs: "· {n} preguntas", jgEnds: "Cómo termina", jgRaceH: "Hasta dominar: gana quien acierte toda la lista antes (las falladas vuelven)",
  jgOrder: "Orden", jgOrd_rand: "Aleatorio", jgOrd_set: "En orden", jgOrdH_rand: "Las preguntas, mezcladas", jgOrdH_set: "En el orden del set",
  jgShow: "Mostrar si acierta", jgShow_all: "✔/✘ y solución", jgShow_ok: "Solo ✔/✘", jgShow_none: "Nada",
  jgShowH_all: "Después de cada pregunta, el móvil dice si ha acertado y enseña la solución", jgShowH_ok: "Dice si ha acertado, pero no enseña la solución", jgShowH_none: "Solo «respuesta guardada»: los puntos y las soluciones se ven al final",
  jgLate: "Unirse tarde", jgPistas: "Pistas (dictado y huecos)",
  jgWheelH: "Ruleta: tras cada acierto, el alumno gira la ruleta en su móvil y multiplica los puntos de esa pregunta.",
  jgAutoT: "Preguntas automáticas ({n})", jgAutoH: "Las fichas 🎲 se convierten en preguntas al jugar: elige cómo (las demás preguntas ya tienen su tipo).",
  jgAll: "Todas ({n})", jgTmCard: "El de cada pregunta", jgTmH_card: "Cada pregunta usa su tiempo (o el del set); las que no tienen, sin límite.",
  jgReset: "Volver a los predeterminados", jgResetDone: "Ajustes predeterminados de este juego", jgLastOn: "Se recuerdan los últimos ajustes de este juego", jgLastOff: "Ajustes predeterminados (se recordarán los que uses)",
  jgNoQs: "No hay preguntas que se puedan jugar en este juego.", jgNoQsAuto: "Las fichas 🎲 no encajan con los tipos elegidos: elige otros en «Preguntas automáticas».",
  /* móvil del alumno */
  jgSaved: "Respuesta guardada", jgSavedH: "Las soluciones y los puntos, al final", jgPausedT: "Pausa", jgPausedH: "El profesor ha parado la partida. Espera un momento.",
  jgLateWait: "La partida ya ha empezado: espera a que el profesor te deje entrar.", vqSaidOkMe: "Lo he dicho bien", vqSaidBadMe: "No me ha salido", feedWheel: "🎡 {name}: ×{m}",
  /* ⋯ de cada alumno */
  pmOut: "Sacar de la sala", pmKick: "Expulsar (no puede volver)", pmOutConfirm: "¿Sacar a {name} de la sala? Podrá volver a entrar.", pmOutDone: "{name} ya no está en la sala (puede volver a entrar)",
  lbRejoin: "↩ Volver a entrar",
  /* ⚙ y 🎭 */
  mdGearT: "Ajustes de la partida", mdGearLobby: "Sala", mdPause: "Pausar", mdResume: "Reanudar", mdFromNext: "(desde la siguiente pregunta)", mdNow: "(para esta partida)",
  mdTimeSet: "Tiempo por pregunta cambiado", mdSound: "Sonido y pantalla", mdSndOn: "Sonido", mdSndOff: "Silencio", mdVol: "Volumen", mdFs: "Pantalla completa", mdFsNo: "Este navegador no deja poner la pantalla completa",
  mdPlayers: "Alumnos ({n})", mdWaiting: "esperando", mdLetIn: "Dejar entrar",
  mdTrollT: "Trolear", mdTrollH: "Una interferencia en el móvil, quitar puntos o una lluvia de puntos para todos.", mdWho: "¿A quién?", mdLeader: "El líder", mdAll: "Todos",
  mdWhat: "¿Qué?", mdJamRand: "Al azar", mdSteal: "Quitar el 20 %", mdTeacher: "El profesor",
  mdFeedJam: "El profesor trolea a {name}: {j}", mdFeedSteal: "El profesor le quita {n} puntos a {name}",
  /* ventana de pregunta · ⚙ Reglas */
  seOtras: "Otras respuestas válidas", seOtrasPh: "separadas por | (p. ej. coche | carro)", seOtrasPhH: "con un solo hueco (con varios: [a/b] en cada hueco)",
  pfGameLast: "Las partidas recuerdan los últimos ajustes de cada juego (con «Volver a los predeterminados» en sus Ajustes). Las recetas se aplican desde allí.",
  seCmp: "Comparar", seCmp_exacta: "Es exactamente", seCmp_contiene: "Contiene"
};
const et = {
  jgSkip: "{tipo}: {n} ei kasutata", jgSkip1: "{tipo}: 1 ei kasutata", jgSkipN: "{n} küsimust ei kasutata: {ico}", jgSetsLbl: "Setid", jgUsesAll: "Kasutab kõiki {n} küsimust", jgUsesAll1: "Kasutab küsimust",
  jgRuletaH: "Vasta küsimustele ja keeruta pärast iga õiget vastust ratast: see korrutab selle küsimuse punktid (×1, ×2, ×3 või ×5)",
  jgNoPhones: "Ilma telefonideta", jgBoardH: "Üks ekraan kogu klassile: võistkonnad rattaga, boss või tennis. Kirjutamise ja rääkimise küsimused märgid sina.", jgWholeClass: "kogu klass",
  jgNQs: "· {n} küsimust", jgEnds: "Kuidas lõpeb", jgRaceH: "Kuni selgeks: võidab see, kes vastab kogu nimekirjale enne õigesti (valed tulevad tagasi)",
  jgOrder: "Järjekord", jgOrd_rand: "Juhuslik", jgOrd_set: "Järjekorras", jgOrdH_rand: "Küsimused segamini", jgOrdH_set: "Seti järjekorras",
  jgShow: "Näita, kas vastus on õige", jgShow_all: "✔/✘ ja lahendus", jgShow_ok: "Ainult ✔/✘", jgShow_none: "Mitte midagi",
  jgShowH_all: "Pärast iga küsimust näitab telefon, kas vastus oli õige, ja lahendust", jgShowH_ok: "Näitab, kas vastus oli õige, aga mitte lahendust", jgShowH_none: "Ainult «vastus salvestatud»: punktid ja lahendused on näha lõpus",
  jgLate: "Hilinejad võivad liituda", jgPistas: "Vihjed (etteütlus ja lüngad)",
  jgWheelH: "Rulett: pärast iga õiget vastust keerutab õpilane oma telefonis ratast ja korrutab selle küsimuse punktid.",
  jgAutoT: "Automaatsed küsimused ({n})", jgAutoH: "🎲 kaardid muutuvad mängus küsimusteks: vali, kuidas (teistel küsimustel on oma tüüp juba olemas).",
  jgAll: "Kõik ({n})", jgTmCard: "Iga küsimuse oma", jgTmH_card: "Iga küsimus kasutab oma aega (või seti aega); millel seda pole, need on ajapiiranguta.",
  jgReset: "Taasta vaikeseaded", jgResetDone: "Selle mängu vaikeseaded", jgLastOn: "Selle mängu viimased seaded on meeles", jgLastOff: "Vaikeseaded (kasutatud seaded jäetakse meelde)",
  jgNoQs: "Selles mängus ei saa ühtegi küsimust mängida.", jgNoQsAuto: "🎲 kaardid ei sobi valitud tüüpidega: vali «Automaatsetes küsimustes» teised.",
  jgSaved: "Vastus salvestatud", jgSavedH: "Lahendused ja punktid on näha lõpus", jgPausedT: "Paus", jgPausedH: "Õpetaja peatas mängu. Oota hetk.",
  jgLateWait: "Mäng on juba alanud: oota, kuni õpetaja su sisse laseb.", vqSaidOkMe: "Ütlesin õigesti", vqSaidBadMe: "Ei õnnestunud", feedWheel: "🎡 {name}: ×{m}",
  pmOut: "Eemalda toast", pmKick: "Viska välja (ei saa tagasi)", pmOutConfirm: "Kas eemaldada {name} toast? Ta saab uuesti siseneda.", pmOutDone: "{name} ei ole enam toas (võib uuesti siseneda)",
  lbRejoin: "↩ Sisene uuesti",
  mdGearT: "Mängu seaded", mdGearLobby: "Tuba", mdPause: "Peata", mdResume: "Jätka", mdFromNext: "(alates järgmisest küsimusest)", mdNow: "(selles mängus)",
  mdTimeSet: "Küsimuse aeg muudetud", mdSound: "Heli ja ekraan", mdSndOn: "Heli", mdSndOff: "Vaikus", mdVol: "Helitugevus", mdFs: "Täisekraan", mdFsNo: "See brauser ei luba täisekraani",
  mdPlayers: "Õpilased ({n})", mdWaiting: "ootab", mdLetIn: "Lase sisse",
  mdTrollT: "Trolli", mdTrollH: "Segaja telefonis, punktide äravõtmine või punktivihm kõigile.", mdWho: "Kellele?", mdLeader: "Liider", mdAll: "Kõigile",
  mdWhat: "Mida?", mdJamRand: "Juhuslik", mdSteal: "Võta 20 %", mdTeacher: "Õpetaja",
  mdFeedJam: "Õpetaja trollib õpilast {name}: {j}", mdFeedSteal: "Õpetaja võtab õpilaselt {name} {n} punkti",
  seOtras: "Muud õiged vastused", seOtrasPh: "eralda märgiga | (nt coche | carro)", seOtrasPhH: "ainult ühe lüngaga (mitme lüngaga: [a/b] igas lüngas)",
  pfGameLast: "Mängud jätavad meelde iga mängu viimased seaded (nende seadetes on «Taasta vaikeseaded»). Retsepte saab rakendada seal.",
  seCmp: "Võrdlus", seCmp_exacta: "Täpselt sama", seCmp_contiene: "Sisaldab"
};
Object.assign(I18N.es, es); Object.assign(I18N.et, et);
})();
