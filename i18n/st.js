/* VD Manager · textos de la Historia (Fase 12, 12A: editor del profesor). Se suman a es/et (después de ex.js). */
(() => {
const GPT = `Eres un profesor de español como lengua extranjera para alumnos de Estonia (12–15 años). Prepara UN mundo del «modo historia» de VD Manager en formato JSON.
Devuelve SOLO el JSON, sin explicaciones. Contenido en español; las traducciones («b» en el tipo trans) en estonio.
Escribe textos y diálogos ORIGINALES (no copies textos de libros de texto). Frases cortas y del nivel indicado.

ESTRUCTURA
{
 "type": "vd-world",
 "name": "Nombre del tema",
 "ico": "🏠",
 "order34": "rand",
 "subs": {
  "voc":    [ nodos ],   // 1 Vocabulario
  "gram":   [ nodos ],   // 2 Gramática
  "read":   [ nodos ],   // 3/4 Comprensión escrita
  "listen": [ nodos ]    // 3/4 Comprensión auditiva
 },
 "final": { "tests": [8, 10, 10, 12], "boss": { "mode": "test", "n": 15, "pass": 70 } }
}

NODOS
{ "k": "lesson", "name": "…", "items": [ preguntas ] }                      lección (8–14 preguntas)
{ "k": "read", "name": "…", "text": "texto de 80–200 palabras", "items": [ preguntas sobre el texto ] }
{ "k": "listen", "name": "…", "text": "lo que dice la voz", "lang": "es", "items": [ preguntas ] }
{ "k": "video", "name": "…", "yt": "https://youtu.be/…" }                   solo si te doy el enlace
{ "k": "game", "name": "…", "tpl": "globos" }                               pausa de juego con las palabras del submundo (globos, fruta, topos, avion, laberinto, concurso, ahorcado, anagrama, sopa, crucigrama, parejas)
{ "k": "chest", "name": "Cofre" }                                           cofre cada 2–3 lecciones

PREGUNTAS (campo "t" = tipo). Las imágenes van por NOMBRE sencillo en español, sin artículo ("img": "perro").
{ "t": "imgword", "a": "el perro", "img": "perro" }                         relacionar imagen y palabra
{ "t": "pairs", "p": [ {"l": "el perro", "r": "koer"}, {"l": "el gato", "r": "kass"}, {"l": "la casa", "r": "maja"} ] }   unir parejas (3–5)
{ "t": "trans", "a": "la casa", "b": "maja" }                               español ↔ estonio (palabra o frase)
{ "t": "color", "a": "rojo" }                                               toca el color · con "obj": "manzana" = colorea el dibujo
{ "t": "tf", "s": "Ana vive en Tallin.", "a": true }                        verdadero o falso
{ "t": "gap", "s": "Mi hermano [es] alto.", "w": ["está", "son"] }          elegir la palabra que falta (correcta entre [ ], incorrectas en w)
{ "t": "tilde", "a": "árbol" }                                              pon la tilde · con "write": true = escribirla
{ "t": "writeimg", "a": "perro", "img": "perro", "help": "letters" }        escribir la palabra de la imagen (help: letters / first / none)
{ "t": "build", "a": "Me gusta el chocolate", "extra": ["gustan"] }         construye la frase (extra = palabras de sobra, opcional)
{ "t": "classify", "g": ["ser", "estar"], "it": [ {"t": "alto", "g": 0}, {"t": "cansado", "g": 1} ] }   clasifica
{ "t": "pick", "q": "¿Dónde vive Ana?", "a": "En Tallin", "w": ["En Tartu", "En Pärnu"] }   pregunta con opciones
{ "t": "expr", "s": "Tu amigo marca un gol.", "a": "¡Olé!", "w": ["¡Qué rico!", "¡Buen provecho!"] }   expresión adecuada (solo mundos avanzados)
{ "t": "audiogap", "s": "Me [duelen] los pies." }                            la voz dice la palabra del hueco y el alumno la escribe
{ "t": "dictado", "a": "el mercado" }                                        escribe lo que oyes (palabra o frase)
{ "t": "label", "img": "cuerpo", "pins": [ {"x": 50, "y": 10, "t": "la cabeza"}, {"x": 30, "y": 60, "t": "la mano"} ] }   etiqueta el dibujo (x, y en %)

NIVELES (los calcula la app; no hace falta ponerlos): N1 imgword, pairs, trans (palabra), color, tf · N2 gap, trans (frase), tilde, writeimg letters, build, classify, label, pick · N3 writeimg first, build con extra, expr, audiogap, dictado (palabra) · N4 writeimg none, tilde write, dictado (frase).
Reparte: Vocabulario sobre todo N1–N2; Gramática N2–N3; Escrita y Auditiva con preguntas de comprensión; incluye algo de N3–N4 en cada submundo para las Pruebas finales.

TEMA, CURSO, VOCABULARIO Y GRAMÁTICA DEL MUNDO:
`;
const es = {
  ssLvl: "Nivel {n}", ssMyAv: "Mi avatar", ssChestPick: "Elige un cofre", ssNewItem: "¡Pieza nueva para tu avatar!", ssLvlUp: "¡Nivel {n}!", ssBadgeNew: "Nueva insignia: {b}",
  ssRankT: "Clasificación del grupo", ssRankH: "XP de esta semana en este mundo (solo apodos).", ssTotal: "en total", ssNoReview: "Hoy no tienes nada que repasar. ¡Bien!",
  syRew: "Monedas, cofres y tienda", syRewH: "Apágalo si en una clase distraen más que motivan: siguen las estrellas, la XP, las insignias y el progreso.", ssChestOff: "Base completada", ssShopOff: "Tu profe ha desactivado la tienda en este mundo.",
  sstRet: "retención", sstRetH: "De las preguntas que han vuelto a salir una semana o más después, qué porcentaje han acertado. Es la mejor señal de que lo recuerdan de verdad.", sstRetN: "{k} de {n} preguntas acertadas al volver a salir (≥ 7 días)", sstRetNone: "aún no hay preguntas repetidas tras una semana",
  stuNickOk: "Apodo revisado", stuNickNewN: "{n} apodo(s) nuevo(s) sin revisar",
  stuRealName: "Nombre real", stuRealNameH: "Solo lo ves tú: se guarda en tu cuenta, no en la ficha del alumno. Son datos de menores: que lo sepa el colegio.", stuNickClear: "Borrar el apodo", stuNickLock: "Fijar el apodo", stuNickUnlock: "Dejar cambiar el apodo",
  stuBlock: "Bloquear", stuUnblock: "Desbloquear", stuBlockQ: "¿Bloquear a {u}? No podrá jugar la Historia ni guardar progreso y verá un aviso en «Mi perfil».",
  meBlocked: "Tu profe ha bloqueado tu cuenta. Habla con él o ella.", meNick: "Apodo", meNickH: "Es el nombre que ven tus compañeros en la Historia (clasificación). Para entrar sigues usando tu usuario.", meNickBad: "De 3 a 16 letras o números.", meNickBan: "Ese apodo no está permitido. Elige otro.",
  sstReal: "Nombre real", sstActs: "Gestión", sstReset: "Reiniciar progreso de este mundo", sstResetQ: "¿Borrar todo el progreso de {u} en este mundo (estrellas, vidas, racha, repaso y clasificación)? No se puede deshacer. Se conservan XP, monedas, avatar, insignias y cromos.", sstResetOk: "Progreso reiniciado",
  sstJoined: "Alta", sstLogin: "Último acceso", sstActivity: "Actividad",
  sstTitle: "Estadísticas", sstReload: "Volver a cargar", sstAllGroups: "Todos los grupos", sstAllWorlds: "Todas las etapas", sstAllSubs: "Todas las subetapas", sstActive: "activos (7 días)", sstAvg: "nota media", sstTime: "tiempo medio", sstStuck: "atascados",
  sstTStu: "Alumnos", sstTHeat: "Mapa de calor", sstTFail: "Más falladas", sstTHw: "Deberes", sstTRep: "Informes", sstNick: "Apodo", sstLvl: "Nivel", sstDone: "Hecho", sstLast: "Última vez", sstNoStu: "Todavía no hay alumnos en los grupos de este mundo.",
  sstHeatH: "cada columna es una base del camino; el número son las estrellas.", sstHeatF: "jugado sin aprobar", sstByType: "Aciertos por tipo de pregunta", sstBySteps: "Bases más difíciles", sstStepTxt: "{f} de {n} sin aprobar · {e} errores en {t} intentos",
  sstByQ: "Preguntas que más se fallan", sstByQH: "Falladas en la última vez que salieron (repaso pendiente).", sstNStu: "{n} alumnos", sstHwDelQ: "¿Borrar este deber?", sstRepDelQ: "¿Borrar este informe?", sstGroup: "Grupo", sstTries: "Intentos", sstMin: "Minutos",
  sstNoBadges: "Sin insignias todavía", sstTotalTime: "Tiempo total", sstRecent: "Últimas bases", sstHwH: "Se marcan solos con el progreso del mundo.", sstHwNew: "Nuevo deber", sstHwGoalS: "{n} ⭐", sstHwGoalA: "Completarlo", sstHwGoalSx: "Conseguir estrellas",
  sstLate: "tarde", sstHwNone: "No hay deberes de este mundo.", sstHwDef: "Deber de la Historia", sstHwDue: "Hasta", sstHwNote: "El alumno lo ve en su mundo y en «Mi perfil». Cuenta lo que haya hecho antes y después de ponerlo.", sstHwBad: "Pon nombre, al menos un grupo y la fecha.", sstHwSaved: "Deber guardado",
  sstMatch: "coincide", sstNoMatch: "no coincide", sstNoData: "sin datos", sstNote: "Comentario", sstImg: "Imagen", sstRepH: "Los informes que mandan los alumnos desde su mundo. «Coincide» = lo del informe cuadra con su progreso guardado.", sstRepNone: "Todavía no hay informes.",
  sstNoPub: "Publica el mundo para ver estadísticas.", sstStuckTries: "3+ intentos sin aprobar: {n}", sstNever: "sin empezar", sstIdle: "{n} días sin jugar",
  ssRepSend: "Enviar informe a mi profe", ssRepH: "Tu profe verá tu progreso de este mundo tal y como está ahora.", ssRepMsg: "Mensaje (opcional)", ssRepGo: "Enviar", ssRepSent: "Informe enviado", ssRepSentH: "Tu profe ya lo tiene. Si quieres, descarga la imagen.", ssHwN: "{n} deber(es)",
  ssT_bg: "Fondo", ssT_fr: "Marco", ssT_acc: "Accesorio", ssT_badges: "Insignias", ssWorn: "Puesto", ssWear: "Ponérmelo", ssNeedBadge: "Se consigue con la insignia «{b}»", ssNoCoins: "No tienes monedas suficientes.", ssBuyQ: "¿Comprarlo por {n} monedas?",
  ssB_first: "Primer paso", ssB_star3: "Tres estrellas", ssB_lessons10: "10 lecciones", ssB_stars30: "30 estrellas", ssB_boss1: "Cazajefes", ssB_world1: "Etapa completa", ssB_streak3: "Racha de 3", ssB_album1: "Álbum completo", ssB_rich: "Ahorrador", ssB_lvl5: "Nivel 5",
  ssBh_first: "Completa tu primera lección", ssBh_star3: "Consigue ★★★ en una lección", ssBh_lessons10: "Completa 10 lecciones", ssBh_stars30: "Reúne 30 estrellas", ssBh_boss1: "Vence a tu primer jefe (marco dorado)", ssBh_world1: "Completa una etapa entera",
  ssBh_streak3: "Llega a una racha de 3", ssBh_album1: "Completa la página de cromos de una etapa", ssBh_rich: "Reúne 100 monedas", ssBh_lvl5: "Llega al nivel 5 (corona)",
  syShopLives: "Tienda: se pueden comprar vidas (solo con vidas que se recargan)",
  ssNone: "Tu profe aún no ha publicado ningún mundo para tu grupo.", ssGone: "Este mundo ya no está publicado.", ssLockedW: "La abre tu profe", ssLockedS: "Termina la anterior",
  ssLockedF: "Se abre al terminar las demás", ssNoLives: "Sin vidas. La próxima llega en {m} min.", ssChestDone: "Este cofre ya está abierto", ssChestT: "¡Cofre abierto!", ssChestH: "Monedas, cromos y piezas para tu avatar.",
  slFlip: "Toca para ver la traducción", slCardsH: "Mira todas las tarjetas para continuar.",
  syPublish: "Publicar", syRepub: "Actualizar publicación", syPubStale: "Hay cambios sin publicar", syPubOk: "Publicado ({d})", syNotPub: "Sin publicar", syPubNoGroups: "Elige antes los grupos que la juegan.",
  syPublishing: "Publicando…", syPublished: "Publicado: {n} etapas, {i} imágenes", syUnpub: "Retirar publicación", syUnpubQ: "¿Retirar «{name}»? Los alumnos dejarán de verlo (su progreso se guarda).", syUnpubOk: "Publicación retirada",
  syOpenT: "Etapas abiertas por grupo", syOpenH: "Una etapa cerrada se ve con candado. Ábrelas al ritmo de la clase.", syOpenAll: "Todas",
  slQuit: "Salir", slQuitQ: "¿Salir? Se pierde lo hecho en esta lección.", slBack: "Volver", slStart: "Empezar", slListen: "Escuchar", slListenH: "Escucha con atención. Puedes volver a oírlo con 🔊 durante las preguntas.",
  slCheck: "Comprobar", slContinue: "Continuar", slOk1: "¡Correcto!", slOk2: "¡Muy bien!", slOk3: "¡Genial!", slOkAcc: "¡Bien! Pero ojo con la tilde", slAccent: "Casi: falta o sobra una tilde", slWrong: "No es correcto", slSol: "Solución",
  slNoHearts: "Te has quedado sin corazones", slNoHeartsH: "Repite la lección: cada intento cuenta.", slBossWin: "¡Has vencido al jefe!", slBossLose: "El jefe ha ganado esta vez", slDone: "¡Lección completada!", slFail: "Casi… inténtalo otra vez",
  slAcc: "aciertos", slRight: "correctas", slTime: "tiempo", slNeed: "Necesitas un {n} % para superarla.", slRetry: "Repetir", slEmpty: "Esta base aún no tiene preguntas.",
  slTypePh: "Escribe aquí…", slTapTiles: "Toca las fichas en orden", slFirst: "Empieza por «{c}»",
  slP_imgword: "¿Qué es?", slP_transA: "Elige la traducción ({l})", slP_transB: "¿Cómo se dice en español?", slP_pairs: "Une las parejas", slPairsMis: "{n} errores al unir",
  slP_color1: "Toca el color:", slP_color2: "Pinta {obj} de color", slColorH: "Elige el color y toca el dibujo.", slP_tf: "¿Verdadero o falso?", slTrue: "Verdadero", slFalse: "Falso",
  slP_gap: "Elige la palabra que falta", slP_pick: "Elige la respuesta", slP_expr: "¿Qué dices?", slP_tilde: "Toca la vocal que lleva tilde", slP_tildeW: "Escucha y escribe la palabra (con tilde)",
  slP_writeimg: "Escribe la palabra", slP_build: "Construye la frase", slP_classify: "Clasifica", slClassH: "Toca una palabra y después su grupo.", slP_label: "Pon cada etiqueta en su número",
  slP_audiogap: "Escucha y escribe la palabra que falta", slP_dictado: "Escribe lo que oyes",
  slYou: "Tú", slServe: "tu saque", slReturn: "tu golpe", slMine: "Tu flota", slBotMiss: "el jefe falla", slSunk: "¡Hundido!", slHit: "¡Tocado!", slWater: "Agua", slAim: "¡Bien! Elige dónde disparar",
  slBossTnH: "Cada golpe tuyo es una pregunta: si aciertas, devuelves la pelota. Gana el juego para vencer al jefe.", slBossFlH: "Cada acierto es un disparo. Hunde la flota del jefe antes de que hunda la tuya.",
  footer: "App instalable (PWA) · GitHub Pages",
  syHelp: "Un mundo por curso. Cada etapa es un tema; dentro, sus subetapas (Vocabulario, Gramática… o las que tú quieras), cada una con su camino de bases.",
  syNewStory: "Nuevo mundo", syEmpty: "Aún no hay mundos. Crea el de un curso (con los 6 temas del currículo) o importa uno en JSON.",
  syCurso: "Curso", syCursoN: "{n}.º", syOther: "Otro", syStoryDef: "Mundo {n}.º", syTemas: "Crear las 6 etapas del currículo (temas oficiales)",
  syNWorlds: "{n} etapas", syNoGroups: "sin grupos", syPreview: "Vista previa", sySettings: "Ajustes", syExport: "Exportar JSON",
  syDelStoryQ: "¿Eliminar el mundo «{name}» con todas sus etapas? No se puede deshacer.", syDelWorldQ: "¿Eliminar la etapa «{name}»?", syDelNodeQ: "¿Eliminar «{name}»?",
  syWorlds: "Etapas", syNewWorld: "Nueva etapa", syNoWorlds: "Este mundo aún no tiene etapas.", syTemasBtn: "Crear las 6 etapas del currículo", syTemasOk: "6 etapas creadas",
  syWEmpty: "Vacía", syWEmptyH: "Con una subetapa; el resto lo pones tú", syFromSets: "Desde la Biblioteca", syFromSetsH: "El Vocabulario se genera solo con las palabras de uno o varios sets",
  syFromJson: "Importar JSON", syFromJsonH: "Una etapa o un mundo entero (también lo que prepare ChatGPT)", syWorldN: "Etapa {n}",
  syLivesNone: "Sin vidas", syLivesLesson: "Corazones por lección", syLivesGlobal: "Vidas con recarga", syLivesLessonTxt: "{n} corazones por lección", syLivesGlobalTxt: "{n} vidas · 1 cada {m} min",
  syLives: "Vidas", syLivesN: "Número", syLivesRefill: "Recarga: 1 cada", syLivesInherit: "Las del mundo",
  syStreak: "Racha", syStreakNone: "Sin racha", syStreakDay: "Diaria", syStreakWeek: "Semanal", syStreakDayTxt: "Racha diaria", syStreakWeekTxt: "Racha: {n} lecciones/semana", syStreakN: "Lecciones por semana", syStreakSkipWe: "sin contar fines de semana",
  syLangB: "Traducciones en", syGroups: "Grupos que la juegan", syNoGroupsYet: "Aún no tienes grupos (Clase → Grupos).",
  syStars: "Estrellas (% de aciertos para ★, ★★ y ★★★)", syStarsBad: "Las estrellas deben ir de menos a más: se han dejado las de la app.",
  syTildeFrom: "Tildes obligatorias desde", syNever: "Nunca", syRank: "Clasificación del grupo", sySetNote: "Lo que cambies aquí llega a los alumnos al pulsar «Actualizar publicación».",
  syIcon: "Icono", syColor: "Color",
 
  syBank: "Preguntas de la etapa por nivel", syS_final: "Pruebas finales",
  syH_voc: "Palabras del tema. Sobre todo N1–N2.", syH_gram: "Estructuras del tema (huecos, construir frases, clasificar…).", syH_read: "Textos breves con preguntas.", syH_listen: "Escuchas con la voz del navegador o tramos de YouTube.",
  syAddNode: "Base", syNoNodes: "Todavía no hay nada en este camino.",
  syK_lesson: "Lección", syK_read: "Lectura", syK_listen: "Escucha", syK_video: "Vídeo", syK_game: "Pausa de juego", syK_cards: "Flashcards", syK_chest: "Cofre",
  syNQ: "{n} preguntas", syNWords: "{n} palabras", syAutoWords: "palabras de la subetapa", syNoVideo: "sin vídeo", syNoSet: "sin set", syWordsW: "palabras", syTTS: "voz",
  syChestH: "El alumno elige un cofre: monedas, un cromo de la etapa y, a veces, una pieza para su avatar.",
 
  syPLv1: "Sobre todo N1", syPLv2: "Hasta N2", syPLv3: "Hasta N3", syPLv4: "Todos los niveles (N4)", syQuestions: "Preguntas",
  syBossH: "Prueba final o partida contra la máquina con preguntas N3–N4", syBossMode: "Tipo", syBoss_test: "Prueba final", syBoss_flota: "Hundir la flota contra el jefe", syBoss_tenis: "Tenis contra el jefe",
  syPass: "Para vencerlo", syBot_easy: "Fácil", syBot_mid: "Normal", syBot_hard: "Difícil",
  syNodeNamePh: "Nombre (opcional)", syReadText: "Texto", syReadTextPh: "Escribe aquí el texto que leerá el alumno.", syListenText: "Lo que dice la voz", syListenTextPh: "Texto que leerá la voz del navegador.",
  syVoice: "Voz", syListenTry: "Escuchar", syListenYt: "…o un tramo de YouTube (opcional)", syFrom: "Desde", syTo: "Hasta",
  syVideoPick: "Vídeo de tu lista de Vídeos", syVideoYt: "…o pega un enlace de YouTube (se crea en Vídeos)", syVideoH: "Las paradas y preguntas del vídeo se editan en 🎬 Vídeos.",
  syGameTpl: "Juego", syGameAuto: "Con las palabras de esta subetapa", syGameOwn: "Palabras (una por línea: español = {l})", syGameFew: "Hacen falta al menos 3 palabras.",
  sySetPick: "Set de la Biblioteca", syQuestionsT: "Preguntas", syAddQ: "Pregunta", syNoQs: "Sin preguntas todavía.",
  syQFromSet: "Desde un set", syQTypes: "Tipos de pregunta", syWriteHelp: "Ayuda al escribir", syNothing: "No ha salido ninguna pregunta.",
  syQPaste: "Pegar", syQPasteH: "Una pregunta por línea, con ; entre los campos:\ngap ; Mi hermano [es] alto ; está | son\ntf ; Ana vive en Tallin ; v\ntrans ; la casa ; maja\npick ; ¿Dónde vive? ; En Tallin ; En Tartu | En Pärnu\ndictado ; el mercado\n(o un JSON con «items»)",
  syLvAuto: "Nivel automático", syLvMan: "Nivel puesto a mano", syLvSel: "Nivel", syLvAutoOpt: "Auto (N{n})",
  syQ_imgword: "Imagen ↔ palabra", syQ_pairs: "Une parejas", syQ_trans: "Español ↔ idioma", syQ_color: "Colorea", syQ_tf: "Verdadero o falso", syQ_gap: "Elige la palabra que falta",
  syQ_tilde: "Pon la tilde", syQ_writeimg: "Escribe la palabra de la imagen", syQ_build: "Construye la frase", syQ_classify: "Clasifica", syQ_label: "Etiqueta el dibujo",
  syQ_pick: "Pregunta con opciones", syQ_expr: "Expresiones típicas", syQ_audiogap: "Hueco por audio", syQ_dictado: "Escribe lo que oyes",
  syF_a: "Palabra", syF_b: "Traducción ({l})", syF_img: "Imagen", syF_p: "Parejas (una por línea: izquierda = derecha)", syF_s: "Frase", syF_w: "Incorrectas", syF_write: "Que la escriba (N4)",
  syF_help: "Ayuda", syF_obj: "Dibujo", syF_extra: "Palabras de sobra (opcional)", syF_g: "Grupos", syF_it: "Elementos (uno por línea: elemento = nº de grupo)", syF_pins: "Etiquetas", syF_q: "Pregunta",
  syF_color_a: "Color", syF_tf_s: "Afirmación", syF_tf_a: "Es verdadera", syF_gap_s: "Frase con la correcta entre [ ]", syF_build_a: "Frase correcta", syF_expr_s: "Situación", syF_expr_a: "Expresión correcta",
  syF_audiogap_s: "Frase con el hueco entre [ ]", syF_dictado_a: "Lo que se oye", syF_pick_a: "Correcta", syF_tilde_a: "Palabra con tilde",
  syPh_gap_s: "Mi hermano [es] alto.", syPh_audiogap_s: "Me [duelen] los pies.", syPh_build_a: "Me gusta el chocolate", syPh_expr_s: "Tu amigo marca un gol.", syPh_tf_s: "Ana vive en Tallin.", syPh_pick_q: "¿Dónde vive Ana?",
  syHelp_letters: "Letras desordenadas (N2)", syHelp_first: "Primera letra (N3)", syHelp_none: "Sin ayuda (N4)", syObjNone: "Ninguno: tocar el color (N1)",
  syQH_imgword: "Elige la palabra de la imagen. Las otras opciones salen de las demás preguntas.", syQH_pairs: "Entre 3 y 5 parejas.", syQH_trans: "Sale en las dos direcciones. Palabra = N1, frase = N2.",
  syQH_color: "Sin dibujo: tocar el color (N1). Con dibujo: pintarlo (N2).", syQH_tf: "", syQH_gap: "Vale para tiempos verbales: Ayer [fui] al cine.", syQH_tilde: "Tocar la vocal (N2) o escribir la palabra (N4).",
  syQH_writeimg: "", syQH_build: "Las palabras salen desordenadas. Con palabras de sobra = N3.", syQH_classify: "", syQH_label: "Toca la imagen para poner cada etiqueta.",
  syQH_pick: "Para lecturas y escuchas.", syQH_expr: "Para etapas avanzadas.", syQH_audiogap: "La voz dice la palabra del hueco; el alumno la escribe.", syQH_dictado: "Palabra = N3, frase = N4.",
  syNeed_a: "falta la palabra o la respuesta", syNeed_b: "falta la traducción", syNeed_img: "falta la imagen", syNeed_p: "pon al menos 3 parejas", syNeed_color: "no es un color conocido (rojo, azul, verde…)",
  syNeed_s: "falta la frase (con la palabra entre [ ] si es de hueco)", syNeed_w: "faltan las incorrectas", syNeed_tilde: "la palabra no lleva tilde", syNeed_g: "pon al menos 2 grupos",
  syNeed_it: "pon al menos 2 elementos", syNeed_pins: "pon al menos 2 etiquetas", syNeed_q: "falta la pregunta", syNeed_type: "tipo desconocido",
  syGenInto: "Las lecciones se añaden a esta subetapa.", syGenNew: "Se crea una etapa nueva con el Vocabulario hecho (lecciones, cofres, pausa de juego y repaso).",
  syPerLesson: "Palabras por lección", syOneWorldPerSet: "Una etapa por set", syGenerate: "Generar", syPickSets: "Elige al menos un set.",
  syGenWords: "Palabras", syGenWrite: "escribe", syGenReview: "Repaso del vocabulario", syGenOk: "{n} bases añadidas", syGenWorldsOk: "{n} etapas creadas",
  syImpT: "Importar mundo o etapa", syImpH: "Pega el JSON de un mundo o de una etapa (por ejemplo, el que prepare ChatGPT con las instrucciones 🤖). Las imágenes se buscan por nombre en tu biblioteca de imágenes.",
  syImpNodes: "Importar a esta etapa", syImpNodesH: "Las bases del JSON se añaden a la subetapa que se llame igual; si no hay ninguna, se crea.",
  syImpDone: "Importado", syRepWorlds: "{n} etapas", syRepNodes: "{n} bases y {q} preguntas", syRepVideos: "{n} vídeos creados en 🎬 Vídeos",
  syRepDropped: "{n} elementos no válidos se han descartado", syRepMiss: "{n} imágenes no están en tu biblioteca:", syRepImgsOk: "Todas las imágenes encontradas", syCopyMiss: "Copiar la lista",
  syGptH: "Copia este texto en ChatGPT, añade al final el tema, el curso y el vocabulario y la gramática de la etapa, y pega aquí el JSON que te devuelva (⬆ Importar).",
  syGptPrompt: GPT,
  syPvBanner: "Vista previa: así verá el alumno el mapa y los caminos, con todo abierto. Toca una base para jugarla (no se guarda nada).",
  syMap: "Mapa", syRepasar: "Repasar",
 
 
};
const et = {
  ssLvl: "Tase {n}", ssMyAv: "Minu avatar", ssChestPick: "Vali kirst", ssNewItem: "Uus ese sinu avatarile!", ssLvlUp: "Tase {n}!", ssBadgeNew: "Uus märk: {b}",
  ssRankT: "Rühma edetabel", ssRankH: "Selle nädala XP selles maailmas (ainult hüüdnimed).", ssTotal: "kokku", ssNoReview: "Täna pole midagi korrata. Tubli!",
  syRew: "Mündid, kirstud ja pood", syRewH: "Lülita välja, kui need klassis segavad: tähed, XP, märgid ja edenemine jäävad.", ssChestOff: "Baas tehtud", ssShopOff: "Õpetaja on selles maailmas poe välja lülitanud.",
  sstRet: "meeldejätmine", sstRetH: "Küsimustest, mis tulid uuesti nädal või rohkem hiljem, mitu protsenti vastati õigesti. Parim märk, et seda päriselt mäletatakse.", sstRetN: "{k}/{n} küsimust õigesti uuel kordamisel (≥ 7 päeva)", sstRetNone: "nädala pärast korratud küsimusi veel pole",
  stuNickOk: "Hüüdnimi üle vaadatud", stuNickNewN: "{n} uut hüüdnime üle vaatamata",
  stuRealName: "Päris nimi", stuRealNameH: "Näed ainult sina: salvestub sinu kontole, mitte õpilase kaardile. Need on alaealiste andmed: kool peaks teadma.", stuNickClear: "Kustuta hüüdnimi", stuNickLock: "Lukusta hüüdnimi", stuNickUnlock: "Luba hüüdnime muuta",
  stuBlock: "Blokeeri", stuUnblock: "Eemalda blokeering", stuBlockQ: "Blokeerida {u}? Ta ei saa Lugu mängida ega edenemist salvestada ja näeb «Minu profiilis» teadet.",
  meBlocked: "Õpetaja on sinu konto blokeerinud. Räägi temaga.", meNick: "Hüüdnimi", meNickH: "Seda nime näevad klassikaaslased Loos (edetabelis). Sisse logid ikka oma kasutajanimega.", meNickBad: "3–16 tähte või numbrit.", meNickBan: "See hüüdnimi pole lubatud. Vali teine.",
  sstReal: "Päris nimi", sstActs: "Haldus", sstReset: "Lähtesta selle maailma edenemine", sstResetQ: "Kustutada kogu {u} edenemine selles maailmas (tähed, elud, seeria, kordamine ja edetabel)? Seda ei saa tagasi võtta. XP, mündid, avatar, märgid ja kaardid jäävad alles.", sstResetOk: "Edenemine lähtestatud",
  sstJoined: "Liitus", sstLogin: "Viimati sees", sstActivity: "Tegevus",
  sstTitle: "Statistika", sstReload: "Laadi uuesti", sstAllGroups: "Kõik rühmad", sstAllWorlds: "Kõik etapid", sstAllSubs: "Kõik alaetapid", sstActive: "aktiivsed (7 päeva)", sstAvg: "keskmine tulemus", sstTime: "keskmine aeg", sstStuck: "kinni jäänud",
  sstTStu: "Õpilased", sstTHeat: "Soojuskaart", sstTFail: "Enim vigu", sstTHw: "Kodused tööd", sstTRep: "Aruanded", sstNick: "Hüüdnimi", sstLvl: "Tase", sstDone: "Tehtud", sstLast: "Viimati", sstNoStu: "Selle maailma rühmades pole veel õpilasi.",
  sstHeatH: "iga veerg on üks baas; number on tähed.", sstHeatF: "mängitud, aga läbimata", sstByType: "Õiged vastused küsimuse tüübi järgi", sstBySteps: "Raskeimad baasid", sstStepTxt: "{f}/{n} läbimata · {e} viga {t} katsega",
  sstByQ: "Enim eksitud küsimused", sstByQH: "Viimati valesti vastatud (kordamine ootel).", sstNStu: "{n} õpilast", sstHwDelQ: "Kustutada see kodune töö?", sstRepDelQ: "Kustutada see aruanne?", sstGroup: "Rühm", sstTries: "Katsed", sstMin: "Minutid",
  sstNoBadges: "Märke veel pole", sstTotalTime: "Kogu aeg", sstRecent: "Viimased baasid", sstHwH: "Märgitakse ise maailma edenemise järgi.", sstHwNew: "Uus kodune töö", sstHwGoalS: "{n} ⭐", sstHwGoalA: "Läbida", sstHwGoalSx: "Koguda tähti",
  sstLate: "hilinenud", sstHwNone: "Selle maailma kodused tööd puuduvad.", sstHwDef: "Loo kodune töö", sstHwDue: "Tähtaeg", sstHwNote: "Õpilane näeb seda oma maailmas ja «Minu profiilis». Arvestatakse ka varem tehtut.", sstHwBad: "Lisa nimi, vähemalt üks rühm ja kuupäev.", sstHwSaved: "Kodune töö salvestatud",
  sstMatch: "ühtib", sstNoMatch: "ei ühti", sstNoData: "andmeid pole", sstNote: "Kommentaar", sstImg: "Pilt", sstRepH: "Õpilaste oma maailmast saadetud aruanded. «Ühtib» = aruanne vastab salvestatud edenemisele.", sstRepNone: "Aruandeid veel pole.",
  sstNoPub: "Statistika nägemiseks avalda maailm.", sstStuckTries: "3+ katset läbimata: {n}", sstNever: "alustamata", sstIdle: "{n} päeva mängimata",
  ssRepSend: "Saada aruanne õpetajale", ssRepH: "Õpetaja näeb sinu edenemist selles maailmas praegusel kujul.", ssRepMsg: "Sõnum (valikuline)", ssRepGo: "Saada", ssRepSent: "Aruanne saadetud", ssRepSentH: "Õpetajal on see olemas. Soovi korral laadi pilt alla.", ssHwN: "{n} kodune töö",
  ssT_bg: "Taust", ssT_fr: "Raam", ssT_acc: "Aksessuaar", ssT_badges: "Märgid", ssWorn: "Kasutusel", ssWear: "Kasuta", ssNeedBadge: "Saad märgiga «{b}»", ssNoCoins: "Sul pole piisavalt münte.", ssBuyQ: "Osta {n} mündi eest?",
  ssB_first: "Esimene samm", ssB_star3: "Kolm tähte", ssB_lessons10: "10 tundi", ssB_stars30: "30 tähte", ssB_boss1: "Bossikütt", ssB_world1: "Etapp tehtud", ssB_streak3: "Seeria 3", ssB_album1: "Album täis", ssB_rich: "Säästja", ssB_lvl5: "Tase 5",
  ssBh_first: "Tee oma esimene tund", ssBh_star3: "Saa tunnis ★★★", ssBh_lessons10: "Tee 10 tundi", ssBh_stars30: "Kogu 30 tähte", ssBh_boss1: "Võida esimene boss (kuldne raam)", ssBh_world1: "Tee terve etapp",
  ssBh_streak3: "Jõua seeriani 3", ssBh_album1: "Täida ühe etapi kaardileht", ssBh_rich: "Kogu 100 münti", ssBh_lvl5: "Jõua tasemele 5 (kroon)",
  syShopLives: "Pood: elusid saab osta (ainult taastuvate eludega)",
  ssNone: "Õpetaja pole sinu rühmale veel ühtegi maailma avaldanud.", ssGone: "See maailm pole enam avaldatud.", ssLockedW: "Avab õpetaja", ssLockedS: "Lõpeta enne eelmine",
  ssLockedF: "Avaneb, kui teised on tehtud", ssNoLives: "Elud otsas. Järgmine tuleb {m} min pärast.", ssChestDone: "See kirst on juba avatud", ssChestT: "Kirst avatud!", ssChestH: "Mündid, kaardid ja esemed avatarile.",
  slFlip: "Puuduta, et näha tõlget", slCardsH: "Vaata kõik kaardid läbi, et jätkata.",
  syPublish: "Avalda", syRepub: "Uuenda avaldust", syPubStale: "On avaldamata muudatusi", syPubOk: "Avaldatud ({d})", syNotPub: "Avaldamata", syPubNoGroups: "Vali enne rühmad, kes mängivad.",
  syPublishing: "Avaldan…", syPublished: "Avaldatud: {n} etappi, {i} pilti", syUnpub: "Võta avaldus tagasi", syUnpubQ: "Võtta «{name}» tagasi? Õpilased ei näe seda enam (nende edenemine jääb alles).", syUnpubOk: "Avaldus tagasi võetud",
  syOpenT: "Avatud etapid rühmade kaupa", syOpenH: "Suletud etapp on lukuga. Ava need klassi tempos.", syOpenAll: "Kõik",
  slQuit: "Välju", slQuitQ: "Väljuda? Selle tunni edenemine kaob.", slBack: "Tagasi", slStart: "Alusta", slListen: "Kuula", slListenH: "Kuula tähelepanelikult. Küsimuste ajal saad 🔊 abil uuesti kuulata.",
  slCheck: "Kontrolli", slContinue: "Jätka", slOk1: "Õige!", slOk2: "Väga hea!", slOk3: "Super!", slOkAcc: "Hea! Aga vaata rõhumärki", slAccent: "Peaaegu: rõhumärk puudub või on üleliigne", slWrong: "Ei ole õige", slSol: "Lahendus",
  slNoHearts: "Südamed said otsa", slNoHeartsH: "Korda tundi: iga katse loeb.", slBossWin: "Sa võitsid bossi!", slBossLose: "Seekord võitis boss", slDone: "Tund tehtud!", slFail: "Peaaegu… proovi uuesti",
  slAcc: "õigeid", slRight: "õiget", slTime: "aeg", slNeed: "Läbimiseks on vaja {n} %.", slRetry: "Korda", slEmpty: "Sellel baasil pole veel küsimusi.",
  slTypePh: "Kirjuta siia…", slTapTiles: "Puuduta kaarte õiges järjekorras", slFirst: "Algab tähega «{c}»",
  slP_imgword: "Mis see on?", slP_transA: "Vali tõlge ({l})", slP_transB: "Kuidas öelda hispaania keeles?", slP_pairs: "Ühenda paarid", slPairsMis: "{n} viga ühendamisel",
  slP_color1: "Puuduta värvi:", slP_color2: "Värvi {obj} värviga", slColorH: "Vali värv ja puuduta joonist.", slP_tf: "Õige või vale?", slTrue: "Õige", slFalse: "Vale",
  slP_gap: "Vali puuduv sõna", slP_pick: "Vali vastus", slP_expr: "Mida sa ütled?", slP_tilde: "Puuduta rõhumärgiga täishäälikut", slP_tildeW: "Kuula ja kirjuta sõna (rõhumärgiga)",
  slP_writeimg: "Kirjuta sõna", slP_build: "Koosta lause", slP_classify: "Rühmita", slClassH: "Puuduta sõna ja siis selle rühma.", slP_label: "Pane iga silt oma numbrile",
  slP_audiogap: "Kuula ja kirjuta puuduv sõna", slP_dictado: "Kirjuta, mida kuuled",
  slYou: "Sina", slServe: "sinu serv", slReturn: "sinu löök", slMine: "Sinu laevastik", slBotMiss: "boss eksib", slSunk: "Põhja!", slHit: "Pihta!", slWater: "Mööda", slAim: "Hästi! Vali, kuhu lasta",
  slBossTnH: "Iga sinu löök on küsimus: õige vastus lööb palli tagasi. Võida geim, et bossi võita.", slBossFlH: "Iga õige vastus on lask. Uputa bossi laevastik enne, kui ta sinu oma uputab.",
  footer: "Paigaldatav rakendus (PWA) · GitHub Pages",
  syHelp: "Üks maailm iga klassi kohta. Iga etapp on teema; selle sees on alaetapid (Sõnavara, Grammatika… või mida ise soovid), igaüks oma baaside rajaga.",
  syNewStory: "Uus maailm", syEmpty: "Maailmu veel pole. Loo ühe klassi maailm (õppekava 6 teemaga) või impordi JSON.",
  syCurso: "Klass", syCursoN: "{n}. klass", syOther: "Muu", syStoryDef: "Maailm {n}. klass", syTemas: "Loo õppekava 6 etappi (ametlikud teemad)",
  syNWorlds: "{n} etappi", syNoGroups: "rühmi pole", syPreview: "Eelvaade", sySettings: "Seaded", syExport: "Ekspordi JSON",
  syDelStoryQ: "Kustutada maailm «{name}» koos kõigi etappidega? Seda ei saa tagasi võtta.", syDelWorldQ: "Kustutada etapp «{name}»?", syDelNodeQ: "Kustutada «{name}»?",
  syWorlds: "Etapid", syNewWorld: "Uus etapp", syNoWorlds: "Selles maailmas pole veel etappe.", syTemasBtn: "Loo õppekava 6 etappi", syTemasOk: "6 etappi loodud",
  syWEmpty: "Tühi", syWEmptyH: "Ühe alaetapiga; ülejäänu lisad ise", syFromSets: "Raamatukogust", syFromSetsH: "Sõnavara tehakse automaatselt ühe või mitme komplekti sõnadest",
  syFromJson: "Impordi JSON", syFromJsonH: "Üks etapp või terve maailm (ka ChatGPT tehtud)", syWorldN: "Etapp {n}",
  syLivesNone: "Eludeta", syLivesLesson: "Südamed tunni kohta", syLivesGlobal: "Elud taastuvad", syLivesLessonTxt: "{n} südant tunni kohta", syLivesGlobalTxt: "{n} elu · 1 iga {m} min",
  syLives: "Elud", syLivesN: "Arv", syLivesRefill: "Taastub: 1 iga", syLivesInherit: "Maailma seaded",
  syStreak: "Seeria", syStreakNone: "Seeriata", syStreakDay: "Päevane", syStreakWeek: "Nädalane", syStreakDayTxt: "Päevaseeria", syStreakWeekTxt: "Seeria: {n} tundi nädalas", syStreakN: "Tunde nädalas", syStreakSkipWe: "nädalavahetused ei loe",
  syLangB: "Tõlked keeles", syGroups: "Rühmad, kes mängivad", syNoGroupsYet: "Sul pole veel rühmi (Klass → Rühmad).",
  syStars: "Tähed (% õigeid ★, ★★ ja ★★★ jaoks)", syStarsBad: "Tähed peavad kasvama: jäeti rakenduse vaikeväärtused.",
  syTildeFrom: "Rõhumärgid kohustuslikud alates", syNever: "Mitte kunagi", syRank: "Rühma edetabel", sySetNote: "Siin tehtud muudatused jõuavad õpilasteni nupuga «Uuenda avaldust».",
  syIcon: "Ikoon", syColor: "Värv",
 
  syBank: "Etapi küsimused taseme järgi", syS_final: "Lõputestid",
  syH_voc: "Teema sõnad. Peamiselt N1–N2.", syH_gram: "Teema struktuurid (lüngad, lausete koostamine, rühmitamine…).", syH_read: "Lühikesed tekstid küsimustega.", syH_listen: "Kuulamised brauseri häälega või YouTube'i lõigud.",
  syAddNode: "Baas", syNoNodes: "Sellel rajal pole veel midagi.",
  syK_lesson: "Tund", syK_read: "Lugemine", syK_listen: "Kuulamine", syK_video: "Video", syK_game: "Mängupaus", syK_cards: "Kaardid", syK_chest: "Kirst",
  syNQ: "{n} küsimust", syNWords: "{n} sõna", syAutoWords: "alaetapi sõnad", syNoVideo: "video puudub", syNoSet: "komplekt puudub", syWordsW: "sõna", syTTS: "hääl",
  syChestH: "Õpilane valib kirstu: mündid, etapi kaart ja mõnikord avatari ese.",
 
  syPLv1: "Peamiselt N1", syPLv2: "Kuni N2", syPLv3: "Kuni N3", syPLv4: "Kõik tasemed (N4)", syQuestions: "Küsimusi",
  syBossH: "Lõputest või mäng masina vastu N3–N4 küsimustega", syBossMode: "Tüüp", syBoss_test: "Lõputest", syBoss_flota: "Laevade pommitamine bossi vastu", syBoss_tenis: "Tennis bossi vastu",
  syPass: "Võiduks", syBot_easy: "Lihtne", syBot_mid: "Tavaline", syBot_hard: "Raske",
  syNodeNamePh: "Nimi (valikuline)", syReadText: "Tekst", syReadTextPh: "Kirjuta siia tekst, mida õpilane loeb.", syListenText: "Mida hääl ütleb", syListenTextPh: "Tekst, mida brauseri hääl loeb.",
  syVoice: "Hääl", syListenTry: "Kuula", syListenYt: "…või YouTube'i lõik (valikuline)", syFrom: "Alates", syTo: "Kuni",
  syVideoPick: "Video sinu videote nimekirjast", syVideoYt: "…või kleebi YouTube'i link (luuakse jaotisse Videod)", syVideoH: "Video peatused ja küsimused muudetakse jaotises 🎬 Videod.",
  syGameTpl: "Mäng", syGameAuto: "Selle alaetapi sõnadega", syGameOwn: "Sõnad (üks real: hispaania = {l})", syGameFew: "Vaja on vähemalt 3 sõna.",
  sySetPick: "Raamatukogu komplekt", syQuestionsT: "Küsimused", syAddQ: "Küsimus", syNoQs: "Küsimusi veel pole.",
  syQFromSet: "Komplektist", syQTypes: "Küsimuste tüübid", syWriteHelp: "Abi kirjutamisel", syNothing: "Ühtegi küsimust ei tulnud.",
  syQPaste: "Kleebi", syQPasteH: "Üks küsimus real, väljad ; märgiga:\ngap ; Mi hermano [es] alto ; está | son\ntf ; Ana vive en Tallin ; v\ntrans ; la casa ; maja\npick ; ¿Dónde vive? ; En Tallin ; En Tartu | En Pärnu\ndictado ; el mercado\n(või JSON «items»)",
  syLvAuto: "Automaatne tase", syLvMan: "Käsitsi määratud tase", syLvSel: "Tase", syLvAutoOpt: "Auto (N{n})",
  syQ_imgword: "Pilt ↔ sõna", syQ_pairs: "Ühenda paarid", syQ_trans: "Hispaania ↔ keel", syQ_color: "Värvi", syQ_tf: "Õige või vale", syQ_gap: "Vali puuduv sõna",
  syQ_tilde: "Pane rõhumärk", syQ_writeimg: "Kirjuta pildi sõna", syQ_build: "Koosta lause", syQ_classify: "Rühmita", syQ_label: "Märgista pilt",
  syQ_pick: "Valikvastustega küsimus", syQ_expr: "Tüüpilised väljendid", syQ_audiogap: "Lünk kuulamise järgi", syQ_dictado: "Kirjuta, mida kuuled",
  syF_a: "Sõna", syF_b: "Tõlge ({l})", syF_img: "Pilt", syF_p: "Paarid (üks real: vasak = parem)", syF_s: "Lause", syF_w: "Valed", syF_write: "Kirjutab ise (N4)",
  syF_help: "Abi", syF_obj: "Joonis", syF_extra: "Liigsed sõnad (valikuline)", syF_g: "Rühmad", syF_it: "Elemendid (üks real: element = rühma nr)", syF_pins: "Sildid", syF_q: "Küsimus",
  syF_color_a: "Värv", syF_tf_s: "Väide", syF_tf_a: "On õige", syF_gap_s: "Lause, õige [ ] sees", syF_build_a: "Õige lause", syF_expr_s: "Olukord", syF_expr_a: "Õige väljend",
  syF_audiogap_s: "Lause, lünk [ ] sees", syF_dictado_a: "Mida kuuleb", syF_pick_a: "Õige", syF_tilde_a: "Rõhumärgiga sõna",
  syPh_gap_s: "Mi hermano [es] alto.", syPh_audiogap_s: "Me [duelen] los pies.", syPh_build_a: "Me gusta el chocolate", syPh_expr_s: "Tu amigo marca un gol.", syPh_tf_s: "Ana vive en Tallin.", syPh_pick_q: "¿Dónde vive Ana?",
  syHelp_letters: "Segatud tähed (N2)", syHelp_first: "Esimene täht (N3)", syHelp_none: "Abita (N4)", syObjNone: "Puudub: puuduta värvi (N1)",
  syQH_imgword: "Vali pildi sõna. Teised valikud tulevad teistest küsimustest.", syQH_pairs: "3 kuni 5 paari.", syQH_trans: "Tuleb mõlemas suunas. Sõna = N1, lause = N2.",
  syQH_color: "Jooniseta: puuduta värvi (N1). Joonisega: värvi see (N2).", syQH_tf: "", syQH_gap: "Sobib ka ajavormidele: Ayer [fui] al cine.", syQH_tilde: "Puuduta täishäälikut (N2) või kirjuta sõna (N4).",
  syQH_writeimg: "", syQH_build: "Sõnad tulevad segamini. Liigsete sõnadega = N3.", syQH_classify: "", syQH_label: "Puuduta pilti, et iga silt panna.",
  syQH_pick: "Lugemiseks ja kuulamiseks.", syQH_expr: "Edasijõudnute etappidele.", syQH_audiogap: "Hääl ütleb lüngas oleva sõna; õpilane kirjutab selle.", syQH_dictado: "Sõna = N3, lause = N4.",
  syNeed_a: "sõna või vastus puudub", syNeed_b: "tõlge puudub", syNeed_img: "pilt puudub", syNeed_p: "pane vähemalt 3 paari", syNeed_color: "tundmatu värv (rojo, azul, verde…)",
  syNeed_s: "lause puudub (lüngaga küsimuses sõna [ ] sees)", syNeed_w: "valed vastused puuduvad", syNeed_tilde: "sõnal pole rõhumärki", syNeed_g: "pane vähemalt 2 rühma",
  syNeed_it: "pane vähemalt 2 elementi", syNeed_pins: "pane vähemalt 2 silti", syNeed_q: "küsimus puudub", syNeed_type: "tundmatu tüüp",
  syGenInto: "Tunnid lisatakse sellesse alaetappi.", syGenNew: "Luuakse uus etapp valmis sõnavaraga (tunnid, kirstud, mängupaus ja kordamine).",
  syPerLesson: "Sõnu tunnis", syOneWorldPerSet: "Üks etapp komplekti kohta", syGenerate: "Loo", syPickSets: "Vali vähemalt üks komplekt.",
  syGenWords: "Sõnad", syGenWrite: "kirjuta", syGenReview: "Sõnavara kordamine", syGenOk: "{n} baasi lisatud", syGenWorldsOk: "{n} etappi loodud",
  syImpT: "Impordi maailm või etapp", syImpH: "Kleebi maailma või etapi JSON (näiteks see, mille ChatGPT 🤖 juhiste järgi teeb). Pilte otsitakse nime järgi sinu pildikogust.",
  syImpNodes: "Impordi sellesse etappi", syImpNodesH: "JSON-i baasid lisatakse samanimelisse alaetappi; kui seda pole, luuakse uus.",
  syImpDone: "Imporditud", syRepWorlds: "{n} etappi", syRepNodes: "{n} baasi ja {q} küsimust", syRepVideos: "{n} videot loodi jaotisse 🎬 Videod",
  syRepDropped: "{n} vigast elementi jäeti välja", syRepMiss: "{n} pilti pole sinu pildikogus:", syRepImgsOk: "Kõik pildid leitud", syCopyMiss: "Kopeeri nimekiri",
  syGptH: "Kopeeri see tekst ChatGPT-sse, lisa lõppu etapi teema, klass, sõnavara ja grammatika ning kleebi vastuseks saadud JSON siia (⬆ Impordi).",
  syGptPrompt: GPT,
  syPvBanner: "Eelvaade: nii näeb õpilane kaarti ja radu, kõik on avatud. Puuduta baasi, et seda mängida (midagi ei salvestata).",
  syMap: "Kaart", syRepasar: "Korda",
 
 
};
Object.assign(I18N.es, es); Object.assign(I18N.et, et);
})();
