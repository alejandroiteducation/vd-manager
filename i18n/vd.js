/* VD Manager · textos de Vídeos y Mis predeterminados (Fase 11D-1). Se suman a es/et (después de ac.js). */
(() => {
const GPT_ES = `Eres un ayudante que prepara vídeos interactivos para mis clases de español. Devuélveme SOLO un JSON válido (sin explicaciones) con este formato:

{
  "name": "Título del vídeo",
  "url": "https://www.youtube.com/watch?v=XXXXXXXXXXX",
  "stops": [
    { "t": 22, "note": "Nota opcional que se ve antes de las preguntas", "qs": [
      { "k": "pick", "t": "¿Qué le duele?", "o": ["la cabeza", "el pie", "la mano"], "a": 0 },
      { "k": "write", "t": "Mi burro está ______.", "a": "enfermo | malo" },
      { "k": "tf", "t": "El burro está contento.", "a": false }
    ] }
  ],
  "pre": [ { "k": "pick", "t": "Pregunta antes de ver el vídeo", "o": ["sí", "no"], "a": 0 } ],
  "post": [
    { "k": "match", "t": "Une cada palabra con su traducción", "pairs": [ { "l": "la cabeza", "r": "pea" }, { "l": "el pie", "r": "jalg" } ] },
    { "k": "order", "t": "Ordena la frase", "a": "a mi burro le duele la cabeza" },
    { "k": "memory", "t": "Encuentra las parejas", "items": [ { "t": "🐴" }, { "t": "🐄" }, { "t": "🐑" } ] },
    { "k": "free", "t": "Inventa tu estrofa", "tpl": "A mi burro le {duele|duelen} [...]", "wall": true }
  ]
}

Reglas:
- "t" de una parada = segundo exacto del vídeo en el que se para (número).
- Tipos ("k"): pick (elegir; "a" = posición de la correcta empezando en 0), write (escribir; alternativas válidas separadas por |), tf (verdadero/falso; "a": true o false), match (emparejar), order (ordenar palabras; "a" = la frase correcta; usa / para agrupar varias palabras en una ficha), memory (parejas iguales), free (producción libre: {a|b} = desplegable, [...] = hueco; "wall": true la manda al muro de la pizarra).
- Opcional en cualquier pregunta: "tip" (pista), "exp" (explicación tras corregir), "tm" (segundos propios).
- Nivel A1–A2, frases cortas y claras.

Ahora prepara el vídeo sobre: `;
const GPT_ET = GPT_ES.replace("Eres un ayudante que prepara vídeos interactivos para mis clases de español. Devuélveme SOLO un JSON válido (sin explicaciones) con este formato:", "Oled abiline, kes valmistab minu hispaania keele tundideks interaktiivseid videoid. Vasta AINULT kehtiva JSON-iga (ilma selgitusteta) selles vormingus:")
  .replace("Ahora prepara el vídeo sobre: ", "Nüüd valmista video teemal: ");
Object.assign(I18N.es, {
  nv_vid: "Vídeos", footer: "Fase 11 (11B + 11C + 11D-1)", mod_video: "Vídeo",
  copyOf: "copia", or: "o", folder: "Carpeta", true: "Verdadero", false: "Falso", send: "Enviar",
  vdTitle: "Vídeos", vdHelp: "Vídeos con paradas y preguntas. Se juegan en directo: el vídeo en tu pantalla y las preguntas en los móviles.",
  vdNew: "Nuevo vídeo", vdNewFolder: "Nueva carpeta", vdFolderPh: "p. ej. Unidad 3", vdAll: "Todos", vdNoFolder: "Sin carpeta", vdImport: "Importar",
  vdImpFile: "Archivo JSON", vdImpPaste: "Pegar JSON", vdImpPasteH: "Pega el JSON (por ejemplo, el que te prepare ChatGPT con las instrucciones del botón 🤖).",
  vdImpQs: "Añadir preguntas (pegar JSON)", vdImpQsOk: "{n} preguntas añadidas", vdImported: "Importado: {name}", vdBadJson: "Ese JSON no es válido",
  vdGptBtn: "Instrucciones para ChatGPT", vdGptT: "Instrucciones para ChatGPT", vdGptH: "Copia este texto en ChatGPT, añade al final el tema o la transcripción del vídeo y pega aquí el JSON que te devuelva (⬆ Importar › Pegar JSON).", vdGptPrompt: GPT_ES,
  vdBurro: "A mi burro (ejemplo)", vdEmpty: "Aún no tienes vídeos. Crea uno con «+ Nuevo vídeo» o carga el ejemplo.", vdNoMatch: "Ningún vídeo coincide.",
  vdMeta: "{s} paradas · {q} preguntas", vdLive: "En directo", vdExport: "Exportar JSON", vdDelQ: "¿Borrar el vídeo «{name}»? Se pierden sus paradas y preguntas.", vdDelFolderQ: "¿Borrar la carpeta? Sus {n} vídeos pasan a «Sin carpeta».",
  vdName: "Nombre", vdNamePh: "p. ej. A mi burro", vdSrc: "Enlace de YouTube o Vimeo", vdPickFile: "Elegir archivo de vídeo", vdBadUrl: "No reconozco ese enlace (YouTube o Vimeo)", vdNeedSrc: "Pon un enlace o elige un archivo", vdUntitled: "Vídeo sin nombre",
  vdNoFile: "Este vídeo usa un archivo de este ordenador («{name}») y aquí no está guardado.", vdFileHelp: "Los archivos de vídeo no se suben a internet: se guardan solo en este navegador.", vdLocalNote: "archivo local: tiene que estar en este ordenador",
  vdYtErr: "YouTube no deja reproducir este vídeo aquí", vdVimErr: "Vimeo no ha podido cargar el vídeo", vdVimRate: "Este vídeo de Vimeo no permite cambiar la velocidad", vdPlErr: "No se ha podido cargar el vídeo",
  vdSavedOk: "guardado", vdTest: "Probar", vdChangeSrc: "Cambiar vídeo (enlace o archivo)", vdChangeSrcH: "Las paradas y preguntas se mantienen.", vdFromLib: "Preguntas desde la Biblioteca",
  vdStopHere: "Parada aquí", vdCutHere: "Corte aquí", vdStartHere: "Inicio aquí", vdEndHere: "Fin aquí", vdSkip: "Saltar tramo", vdSkipA: "Inicio del salto en {t}: pulsa otra vez donde termina",
  vdBarHelp: "Reproduce el vídeo y pulsa «📍 Parada aquí» donde quieras preguntar. Los cortes (✂) crean fragmentos sin pregunta.",
  vdRepeat: "Repetir fragmento", vdRepSlow: "Repetir lento", vdRepStop: "Parar", vdNoRepHere: "Aquí no hay fragmento de vídeo que repetir",
  vdPre: "Antes", vdPost: "Después", vdStops: "Paradas", vdStop: "Parada", vdGoThere: "Ver desde aquí", vdNoStopSel: "Elige o crea una parada (📍) para ponerle preguntas.",
  vdPreH: "Preguntas antes de ver el vídeo (vocabulario, predicciones…).", vdPostH: "Actividades después del vídeo (emparejar, memory, producción libre…).",
  vdNote: "Nota (se ve antes de las preguntas)", vdNotePh: "Opcional: una explicación, una pista, una instrucción…", vdNoQs: "Sin preguntas todavía.", vdDelStopQ: "Esta parada tiene {n} preguntas. ¿Borrarla?", vdDelQQ: "¿Borrar esta pregunta?",
  vdK_pick: "Elegir", vdK_write: "Escribir", vdK_tf: "Verdadero/Falso", vdK_match: "Emparejar", vdK_memory: "Memory", vdK_order: "Ordenar", vdK_free: "Producción libre",
  vdPromptPh: "Enunciado", vdFreePh: "Instrucción (p. ej. Inventa tu estrofa)", vdOpt: "Opción", vdAddOpt: "opción", vdAddPair: "pareja", vdAddCard: "carta", vdCorrect: "Correcta",
  vdWriteAPh: "Respuesta · alternativas separadas por |", vdStrictTilde: "Exigir tildes", vdMemPh: "Texto o emoji", vdOrderPh: "La frase en el orden correcto", vdOrderH: "Se reparte palabra a palabra; usa / para juntar varias palabras en una ficha.",
  vdTplPh: "Plantilla: A mi burro le {duele|duelen} [...]", vdTplH: "{a|b|c} = desplegable · [...] = hueco libre · vacío = texto libre", vdWall: "Enviar al muro de la pizarra", vdSendWall: "Enviar a la pizarra",
  vdMoreOpts: "Pista y explicación", vdTipPh: "Pista (se ve con la pregunta)", vdExpPh: "Explicación (se ve al corregir)", vdOwnTimeH: "Segundos para esta pregunta (vacío = los del vídeo)", vdDef: "def.",
  vdImg: "Imagen", vdImgRemove: "Quitar", vdNoImgs: "No tienes imágenes en «Mis imágenes». Sube una nueva.", vdNoSets: "No hay palabras en la Biblioteca",
  vdFlWhere: "Añadir en", vdFlCur: "la pestaña abierta", vdLibWhat: "¿Qué es?", vdPairs: "parejas", vdWriteBoard: "Escribid la respuesta en el móvil",
  vdSpeed: "Velocidad", vdSpeedH: "cualquier valor: 73 %, 81 %… (YouTube la redondea a sus pasos)", vdSlow: "Velocidad de 🐢 repetir lento", vdQtime: "Tiempo por pregunta", vdQtimeH: "0 = sin límite · emparejar, memory, ordenar y libre no llevan reloj salvo que les pongas uno",
  vdSpeedBonus: "Bonus de rapidez", vdTroll: "Troleos del profe", vdPace: "Ritmo de Antes y Después", vdPace_profe: "El profe", vdPace_libre: "Libre", vdPaceH: "el vídeo siempre lo lleva el profe",
  vdRepT: "Repeticiones del alumno (deberes y enlace)", vdReps: "Máximo por fragmento", vdRepsH: "0 = sin límite", vdRepPen: "Resta por repetición", vdRepPenH: "% de la pregunta en modos de competición", vdRepFreeze: "La repetición congela también el bonus de rapidez",
  vdLiveT: "Jugar en directo", vdRoomOpen: "Sala abierta · código {pin}", vdGroup: "Grupo", vdOpenRoom: "Abrir sala", vdReplaceGame: "En la sala hay otra partida en marcha. ¿Sustituirla por este vídeo?",
  vdTestH: "Modo prueba: nadie más lo ve y puedes contestar tú.", vdJoinAt: "Entrad con este código", vdNoPlayers: "Aún no hay nadie", vdStart: "Empezar",
  vdWatching: "Mirad el vídeo", vdWatchingH: "Se parará solo en cada parada.", vdToPost: "Ir a «Después»", vdToQs: "A las preguntas", vdContinue: "Seguir", vdCloseQ: "Cerrar pregunta",
  vdToVideo: "Al vídeo", vdFinish: "Terminar", vdWallT: "El muro", vdWallEmpty: "Aún no hay nada en el muro.", vdToRank: "Clasificación", vdPodium: "Podio", vdRanking: "Clasificación",
  vdEnd: "Terminar", vdEndQ: "¿Terminar el vídeo? Se guarda en el historial.", vdTrollRandom: "Troleo sorpresa a alguien al azar", vdTrolled: "¡El profe te ha lanzado {j}!",
  vdWaitStart: "Esperando a que empiece…", vdLookBoard: "¡Mira la pantalla!", vdSent: "¡Respuesta enviada!", vdWaitOthers: "Esperando al resto…", vdFreeDone: "¡Terminado!", vdFillGaps: "Rellena los huecos",
  vdOrderTap: "Toca las palabras en orden", nv_vidH: "",
  /* Mis predeterminados */
  pfTab: "⭐ Mis predeterminados", pfTitle: "Mis predeterminados", pfHelp: "Lo que se pone solo al preparar una partida, un vídeo o unos deberes. Se guarda con ⭐ en cada pantalla de configuración; las recetas se aplican con un toque.",
  pfS_game: "📡 Partidas en directo", pfS_video: "🎬 Vídeos", pfS_hw: "📝 Deberes", pfMine: "Mis ajustes:", pfAppDef: "los de la aplicación", pfReset: "Volver a los de la aplicación", pfResetQ: "¿Olvidar tus ajustes por defecto?",
  pfMakeDef: "Usar por defecto", pfDelQ: "¿Borrar esta receta?", pfNone: "sin cambios", pfHow: "▶ «Jugar ya» (en actividades y vídeos) empieza directamente con tus ajustes por defecto.",
  pfDef: "Guardar como mis ajustes", pfDefH: "Estos ajustes saldrán solos la próxima vez", pfSaved: "Guardado como tus ajustes por defecto", pfUsing: "con tus ajustes", pfRecPick: "Receta…", pfRecSave: "Guardar receta",
  pfRecNew: "Nueva receta", pfRecPh: "p. ej. Viernes tranquilo", pfRecSaved: "Receta «{name}» guardada", pfR_calm: "Repaso tranquilo", pfR_comp: "Competición", pfR_exam: "Examen",
  pfPlayNow: "Jugar ya", pfPlayNowH: "Empieza ya con tus ajustes por defecto, sin configurar",
  pfK_rit: "ritmo", pfK_n: "preguntas", pfK_timer: "segundos", pfK_tmode: "reloj", pfK_speed: "rapidez", pfK_combo: "racha", pfK_troll: "troleos", pfK_sfx: "sonido", pfK_voice: "voz", pfK_mod: "modo", pfK_game: "juego", pfK_types: "tipos", pfK_goal: "objetivo", pfK_gp: "% objetivo"
});
Object.assign(I18N.et, {
  nv_vid: "Videod", footer: "Faas 11 (11B + 11C + 11D-1)", mod_video: "Video",
  copyOf: "koopia", or: "või", folder: "Kaust", true: "Õige", false: "Vale", send: "Saada",
  vdTitle: "Videod", vdHelp: "Peatuste ja küsimustega videod. Mängitakse otse: video sinu ekraanil, küsimused telefonides.",
  vdNew: "Uus video", vdNewFolder: "Uus kaust", vdFolderPh: "nt 3. peatükk", vdAll: "Kõik", vdNoFolder: "Kaustata", vdImport: "Impordi",
  vdImpFile: "JSON-fail", vdImpPaste: "Kleebi JSON", vdImpPasteH: "Kleebi JSON (näiteks see, mille ChatGPT 🤖 juhiste järgi teeb).",
  vdImpQs: "Lisa küsimusi (kleebi JSON)", vdImpQsOk: "Lisatud {n} küsimust", vdImported: "Imporditud: {name}", vdBadJson: "See JSON ei kehti",
  vdGptBtn: "Juhised ChatGPT-le", vdGptT: "Juhised ChatGPT-le", vdGptH: "Kopeeri see tekst ChatGPT-sse, lisa lõppu video teema või tekst ja kleebi siia vastuseks saadud JSON (⬆ Impordi › Kleebi JSON).", vdGptPrompt: GPT_ET,
  vdBurro: "A mi burro (näide)", vdEmpty: "Sul pole veel videoid. Loo uus («+ Uus video») või laadi näide.", vdNoMatch: "Ükski video ei sobi.",
  vdMeta: "{s} peatust · {q} küsimust", vdLive: "Otse", vdExport: "Ekspordi JSON", vdDelQ: "Kustutada video «{name}»? Peatused ja küsimused kaovad.", vdDelFolderQ: "Kustutada kaust? Selle {n} videot lähevad «Kaustata».",
  vdName: "Nimi", vdNamePh: "nt A mi burro", vdSrc: "YouTube'i või Vimeo link", vdPickFile: "Vali videofail", vdBadUrl: "Ei tunne seda linki ära (YouTube või Vimeo)", vdNeedSrc: "Lisa link või vali fail", vdUntitled: "Nimetu video",
  vdNoFile: "See video kasutab selle arvuti faili («{name}») ja siin seda pole.", vdFileHelp: "Videofaile ei laadita internetti: need jäävad ainult sellesse brauserisse.", vdLocalNote: "kohalik fail: peab olema selles arvutis",
  vdYtErr: "YouTube ei luba seda videot siin esitada", vdVimErr: "Vimeo ei saanud videot laadida", vdVimRate: "Selle Vimeo video kiirust ei saa muuta", vdPlErr: "Videot ei saanud laadida",
  vdSavedOk: "salvestatud", vdTest: "Proovi", vdChangeSrc: "Vaheta video (link või fail)", vdChangeSrcH: "Peatused ja küsimused jäävad alles.", vdFromLib: "Küsimused raamatukogust",
  vdStopHere: "Peatus siia", vdCutHere: "Lõige siia", vdStartHere: "Algus siia", vdEndHere: "Lõpp siia", vdSkip: "Jäta lõik vahele", vdSkipA: "Vahelejätmise algus {t}: vajuta uuesti seal, kus see lõpeb",
  vdBarHelp: "Mängi videot ja vajuta «📍 Peatus siia» seal, kus tahad küsida. Lõiked (✂) loovad küsimuseta lõike.",
  vdRepeat: "Korda lõiku", vdRepSlow: "Korda aeglaselt", vdRepStop: "Peata", vdNoRepHere: "Siin pole videolõiku, mida korrata",
  vdPre: "Enne", vdPost: "Pärast", vdStops: "Peatused", vdStop: "Peatus", vdGoThere: "Vaata siit", vdNoStopSel: "Vali või loo peatus (📍), et lisada küsimusi.",
  vdPreH: "Küsimused enne video vaatamist (sõnavara, ennustused…).", vdPostH: "Tegevused pärast videot (paarid, memory, vaba tekst…).",
  vdNote: "Märkus (näidatakse enne küsimusi)", vdNotePh: "Valikuline: selgitus, vihje, juhend…", vdNoQs: "Küsimusi veel pole.", vdDelStopQ: "Selles peatuses on {n} küsimust. Kustutada?", vdDelQQ: "Kustutada see küsimus?",
  vdK_pick: "Vali", vdK_write: "Kirjuta", vdK_tf: "Õige/Vale", vdK_match: "Paarid", vdK_memory: "Memory", vdK_order: "Järjesta", vdK_free: "Vaba tekst",
  vdPromptPh: "Küsimus", vdFreePh: "Juhend (nt Mõtle oma salm välja)", vdOpt: "Valik", vdAddOpt: "valik", vdAddPair: "paar", vdAddCard: "kaart", vdCorrect: "Õige",
  vdWriteAPh: "Vastus · alternatiivid eraldatud märgiga |", vdStrictTilde: "Nõua rõhumärke", vdMemPh: "Tekst või emoji", vdOrderPh: "Lause õiges järjekorras", vdOrderH: "Jagatakse sõnade kaupa; mitme sõna ühendamiseks kasuta /.",
  vdTplPh: "Mall: A mi burro le {duele|duelen} [...]", vdTplH: "{a|b|c} = rippmenüü · [...] = vaba lünk · tühi = vaba tekst", vdWall: "Saada tahvli seinale", vdSendWall: "Saada tahvlile",
  vdMoreOpts: "Vihje ja selgitus", vdTipPh: "Vihje (näidatakse küsimusega)", vdExpPh: "Selgitus (näidatakse parandamisel)", vdOwnTimeH: "Sekundid selle küsimuse jaoks (tühi = video oma)", vdDef: "vaik.",
  vdImg: "Pilt", vdImgRemove: "Eemalda", vdNoImgs: "Sul pole «Minu pildid» all pilte. Laadi uus.", vdNoSets: "Raamatukogus pole sõnu",
  vdFlWhere: "Lisa", vdFlCur: "avatud vahelehele", vdLibWhat: "Mis see on?", vdPairs: "paari", vdWriteBoard: "Kirjutage vastus telefoni",
  vdSpeed: "Kiirus", vdSpeedH: "mis tahes väärtus: 73 %, 81 %… (YouTube ümardab omade sammudeni)", vdSlow: "🐢 aeglase kordamise kiirus", vdQtime: "Aeg küsimuse kohta", vdQtimeH: "0 = piiranguta · paaridel, memoryl, järjestamisel ja vabal tekstil pole kella, kui sa seda ei pane",
  vdSpeedBonus: "Kiiruse boonus", vdTroll: "Õpetaja vembud", vdPace: "«Enne» ja «Pärast» tempo", vdPace_profe: "Õpetaja", vdPace_libre: "Vaba", vdPaceH: "videot juhib alati õpetaja",
  vdRepT: "Õpilase kordused (kodutöö ja link)", vdReps: "Max lõigu kohta", vdRepsH: "0 = piiranguta", vdRepPen: "Miinus korduse eest", vdRepPenH: "% küsimuse punktidest võistlusrežiimis", vdRepFreeze: "Kordus külmutab ka kiiruse boonuse",
  vdLiveT: "Mängi otse", vdRoomOpen: "Ruum avatud · kood {pin}", vdGroup: "Rühm", vdOpenRoom: "Ava ruum", vdReplaceGame: "Ruumis käib teine mäng. Asendada see videoga?",
  vdTestH: "Proovirežiim: keegi teine ei näe ja saad ise vastata.", vdJoinAt: "Sisenege selle koodiga", vdNoPlayers: "Veel pole kedagi", vdStart: "Alusta",
  vdWatching: "Vaadake videot", vdWatchingH: "See peatub igas peatuses ise.", vdToPost: "Mine «Pärast» juurde", vdToQs: "Küsimuste juurde", vdContinue: "Jätka", vdCloseQ: "Sulge küsimus",
  vdToVideo: "Video juurde", vdFinish: "Lõpeta", vdWallT: "Sein", vdWallEmpty: "Seinal pole veel midagi.", vdToRank: "Edetabel", vdPodium: "Poodium", vdRanking: "Edetabel",
  vdEnd: "Lõpeta", vdEndQ: "Lõpetada video? See salvestatakse ajalukku.", vdTrollRandom: "Üllatusvemp juhuslikule", vdTrolled: "Õpetaja saatis sulle: {j}!",
  vdWaitStart: "Ootame algust…", vdLookBoard: "Vaata ekraani!", vdSent: "Vastus saadetud!", vdWaitOthers: "Ootame teisi…", vdFreeDone: "Valmis!", vdFillGaps: "Täida lüngad",
  vdOrderTap: "Puuduta sõnu õiges järjekorras", nv_vidH: "",
  pfTab: "⭐ Minu vaikeseaded", pfTitle: "Minu vaikeseaded", pfHelp: "Mis pannakse ise, kui valmistad ette mängu, video või kodutöö. Salvesta ⭐ abil igas seadete aknas; retseptid rakenduvad ühe puudutusega.",
  pfS_game: "📡 Otsemängud", pfS_video: "🎬 Videod", pfS_hw: "📝 Kodutööd", pfMine: "Minu seaded:", pfAppDef: "rakenduse omad", pfReset: "Taasta rakenduse omad", pfResetQ: "Unustada sinu vaikeseaded?",
  pfMakeDef: "Kasuta vaikimisi", pfDelQ: "Kustutada see retsept?", pfNone: "muutusteta", pfHow: "▶ «Mängi kohe» (tegevustes ja videotes) alustab kohe sinu vaikeseadetega.",
  pfDef: "Salvesta minu seadeteks", pfDefH: "Need seaded tulevad järgmisel korral ise", pfSaved: "Salvestatud sinu vaikeseadeteks", pfUsing: "sinu seadetega", pfRecPick: "Retsept…", pfRecSave: "Salvesta retsept",
  pfRecNew: "Uus retsept", pfRecPh: "nt Rahulik reede", pfRecSaved: "Retsept «{name}» salvestatud", pfR_calm: "Rahulik kordamine", pfR_comp: "Võistlus", pfR_exam: "Eksam",
  pfPlayNow: "Mängi kohe", pfPlayNowH: "Alusta kohe oma vaikeseadetega, ilma seadistamata",
  pfK_rit: "tempo", pfK_n: "küsimused", pfK_timer: "sekundid", pfK_tmode: "kell", pfK_speed: "kiirus", pfK_combo: "seeria", pfK_troll: "vembud", pfK_sfx: "heli", pfK_voice: "hääl", pfK_mod: "režiim", pfK_game: "mäng", pfK_types: "tüübid", pfK_goal: "eesmärk", pfK_gp: "% eesmärk"
});
})();
