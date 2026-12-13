/* VD Manager · textos de la Fase 14D (bloque 2): sello de la versión, «unirse tarde» en las reglas (wait/), qué se salta en cada juego,
   QR integrado en la sala, Tenis y Flota con el motor común (ajustes nuevos, ⏸, 🎭 propias), Pizarra y deberes.
   Se suman a es/et (en/ru siguen pendientes y usan el español). */
(() => {
const es = {
  verT: "Versión", verTest: "prueba",
  verHelp: "Versión · sello de los archivos (sirve para comprobar que la web publicada es la del zip). «🧪 prueba» = versión de un bloque, no la definitiva.",
  lbWaitIn: "Estás en la sala de espera",
  jgWhy_duelo: "en un duelo no vale (la marcaría el propio alumno)", jgWhy_incompleta: "incompletas (les falta algo)", jgWhy_varios: "por varios motivos",
  seNoUsa: "No se usa en {g}: {why}",
  seAudInfo: "{n} audios grabados · {kb} KB (cada móvil los descarga una vez por partida o deberes)",
  jgLastFail: "No se han podido guardar estos ajustes para la próxima vez (la partida sigue). Se intentará otra vez en la siguiente.",
  rqrBig: "⤢ Ampliar QR", rqrSmall: "⤡ Reducir QR", rqrBigA: "Ampliar el código QR de la sala {pin}", rqrSmallA: "Reducir el código QR de la sala {pin}",
  rqrAlt: "Código QR para entrar en la sala {pin}", actionsFor: "Acciones: {name}",
  jgDuelTm: "Tiempo de cada golpe o pregunta", jgDuelTm_nivel: "Según el nivel", jgDuelTmH_nivel: "7–20 s según la dificultad (más si la pregunta es larga: parejas, frases, audios)",
  jgDuelTm_q: "El de cada pregunta", jgDuelTmH_q: "el que tiene cada pregunta en el set (nunca menos de lo que necesita)",
  mdTrollDuelH: "A un jugador o a todos. Las del juego valen desde su siguiente golpe o pregunta.",
  tr_viento: "Viento", tr_vientoH: "−3 s en su próximo golpe", tr_efecto: "Efecto", tr_efectoH: "su próximo golpe, un nivel más difícil",
  tr_niebla: "Niebla", tr_nieblaH: "5 s sin ver su tablero", tr_averia: "Avería", tr_averiaH: "pierde el potenciador ganado", tr_marejada: "Marejada", tr_marejadaH: "su próxima pregunta, un nivel más difícil",
  trYou: "El profe te trolea: {j} ({h})", dialogLbl: "Ventana",
  mdLetInFail: "No se ha podido dejar entrar: sigue esperando. Inténtalo otra vez.", joinReload: "Si sigue pasando, recarga la página: puede haber una versión nueva de la app.",
  vdCc: "Subtítulos", vdCcOff: "Sin subtítulos", vdCcAuto: "Los del vídeo", vdCcLang: "Subtítulos: {l}",
  vdCcH: "Subtítulos de YouTube/Vimeo. Apagados salvo que elijas otra cosa (los grabados en la imagen no se pueden quitar)"
};
const et = {
  verT: "Versioon", verTest: "test",
  verHelp: "Versioon · failide pitsat (sellega saab kontrollida, et avaldatud veeb on sama mis zip). «🧪 test» = ploki versioon, mitte lõplik.",
  lbWaitIn: "Oled ooteruumis",
  jgWhy_duelo: "duellis ei sobi (õpilane märgiks selle ise)", jgWhy_incompleta: "poolikud (midagi on puudu)", jgWhy_varios: "mitmel põhjusel",
  seNoUsa: "Ei kasutata: {g}: {why}",
  seAudInfo: "{n} salvestatud heli · {kb} KB (iga telefon laadib need alla üks kord mängu või kodutöö kohta)",
  jgLastFail: "Neid seadeid ei õnnestunud järgmiseks korraks salvestada (mäng jätkub). Proovitakse uuesti järgmises mängus.",
  rqrBig: "⤢ Suurenda QR", rqrSmall: "⤡ Vähenda QR", rqrBigA: "Suurenda ruumi {pin} QR-koodi", rqrSmallA: "Vähenda ruumi {pin} QR-koodi",
  rqrAlt: "QR-kood ruumi {pin} sisenemiseks", actionsFor: "Tegevused: {name}",
  jgDuelTm: "Iga löögi või küsimuse aeg", jgDuelTm_nivel: "Taseme järgi", jgDuelTmH_nivel: "7–20 s raskuse järgi (rohkem, kui küsimus on pikk: paarid, laused, helid)",
  jgDuelTm_q: "Iga küsimuse oma", jgDuelTmH_q: "aeg, mis igal küsimusel setis on (kunagi vähem kui vaja)",
  mdTrollDuelH: "Ühele mängijale või kõigile. Mängu omad kehtivad alates tema järgmisest löögist või küsimusest.",
  tr_viento: "Tuul", tr_vientoH: "järgmine löök −3 s", tr_efecto: "Vindi", tr_efectoH: "järgmine löök ühe taseme raskem",
  tr_niebla: "Udu", tr_nieblaH: "5 s ei näe oma lauda", tr_averia: "Rike", tr_averiaH: "kaotab võidetud lisavõime", tr_marejada: "Tormilaine", tr_marejadaH: "järgmine küsimus ühe taseme raskem",
  trYou: "Õpetaja trollib sind: {j} ({h})", dialogLbl: "Aken",
  mdLetInFail: "Sisse lasta ei õnnestunud: õpilane ootab edasi. Proovi uuesti.", joinReload: "Kui see kordub, laadi leht uuesti: rakendusest võib olla uus versioon.",
  vdCc: "Subtiitrid", vdCcOff: "Subtiitriteta", vdCcAuto: "Video omad", vdCcLang: "Subtiitrid: {l}",
  vdCcH: "YouTube/Vimeo subtiitrid. Vaikimisi väljas (pildile kirjutatud subtiitreid ei saa eemaldada)"
};
Object.assign(I18N.es, es); Object.assign(I18N.et, et);
})();
