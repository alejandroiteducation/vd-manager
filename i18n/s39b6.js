/* VD Manager · textos de la v0.39-b6 «Partidas a prueba de clase» (fase14-b6-partidas.md): repeticiones (G1), ▶ Entrar / ↩ Volver (G2),
   apodos por palabra entera (G3), avatares propios y ocultos (G6). Mandan sobre los textos anteriores. */
(() => {
const es = {
  b6Rep: "{s} palabras y {n} preguntas: cada palabra sale unas {r} veces; al repetirse cambia de tipo.",
  b6Rep1: "{s} palabras: si se acaban, vuelven a salir con otro tipo.",
  joinGo: "▶ Entrar",
  b6Ret: "Volver a mi partida", b6RetAs: "Volver como {name}", b6RetWho: "¿Quién eres?", b6RetWait: "Esperando a que el profe te deje volver como {name}…",
  b6RetNo: "El profe no te ha dejado volver. Entra con ▶ Entrar.", b6RetNone: "Todavía no hay nadie en esta sala: entra con ▶ Entrar.",
  b6RetDuel: "En este juego solo se puede volver desde el mismo móvil.", b6Moved: "Has entrado desde otro móvil: sigue allí.",
  b6RetT: "Quieren volver desde otro móvil", b6RetAsk: "«{name}» quiere volver desde otro móvil", b6RetOk: "Dejar volver", b6RetNoT: "No dejar volver",
  b6RetKicked: "expulsado", b6RetKickedQ: "«{name}» estaba expulsado. ¿Le dejas volver?", b6RetDone: "{name} ha vuelto con sus puntos", b6RetFail: "No se ha podido: inténtalo otra vez",
  b6BanT: "Prohibir el apodo «{name}»", b6BanH: "Toca la parte que quieres prohibir o escríbela.", b6BanW: "Lo que se prohíbe", b6BanMode: "Cómo se compara",
  b6Pal: "Palabra entera", b6Con: "Contiene", b6PalH: "Palabra entera: «pede» prohíbe «Max Pede», pero no «MaxPede».", b6ConH: "Contiene: «pede» prohíbe también «MaxPede».",
  b6BanGo: "Prohibir", b6BanShort: "Escribe al menos 2 letras.", b6BanListH: "Cada prohibición compara por palabra entera (separada por espacios o signos) o, con ↔, si el apodo la contiene. Sin mayúsculas ni tildes.",
  b6AvAll: "Todos", b6AvAdd: "Añadir", b6AvOff: "Ocultos", b6AvOwn: "Míos", b6AvOwnTab: "Clase", b6AvHide: "Ocultar", b6AvShow: "Volver a mostrar",
  b6AvAddH: "Elige una imagen: se recorta en cuadrado (✂) y se guarda pequeña (256 px). Los alumnos la ven en las salas.", b6AvName: "Nombre del avatar", b6AvPick: "Elegir imagen",
  b6AvOffH: "Los alumnos no los ven en las salas; quien ya tenía uno ve uno gris. No se borran: 👁 los vuelve a mostrar.", b6AvOffNone: "No has ocultado ningún avatar.",
  b6AvMax: "Ya tienes {n} avatares propios (el máximo).", b6AvBig: "La imagen sigue pesando demasiado: prueba con otra.", b6AvFail: "No se ha podido añadir la imagen.",
  b6AvAdded: "Avatar «{name}» añadido", b6AvDelQ: "¿Borrar el avatar «{name}»? Quien lo tenga verá uno gris.",
};
const et = {
  b6Rep: "{s} sõna ja {n} küsimust: iga sõna tuleb umbes {r} korda; kordamisel muutub küsimuse tüüp.",
  b6Rep1: "{s} sõna: kui need saavad otsa, tulevad nad uuesti teist tüüpi küsimusena.",
  joinGo: "▶ Sisene",
  b6Ret: "Tagasi mängu", b6RetAs: "Tagasi kui {name}", b6RetWho: "Kes sa oled?", b6RetWait: "Ootan, et õpetaja lubaks sul tagasi tulla kui {name}…",
  b6RetNo: "Õpetaja ei lubanud sul tagasi tulla. Sisene nupuga ▶ Sisene.", b6RetNone: "Selles toas pole veel kedagi: sisene nupuga ▶ Sisene.",
  b6RetDuel: "Selles mängus saab tagasi tulla ainult samast telefonist.", b6Moved: "Sisenesid teisest telefonist: jätka seal.",
  b6RetT: "Tahavad tagasi tulla teisest telefonist", b6RetAsk: "„{name}“ tahab tagasi tulla teisest telefonist", b6RetOk: "Luba tagasi", b6RetNoT: "Ära luba",
  b6RetKicked: "välja visatud", b6RetKickedQ: "„{name}“ oli välja visatud. Kas lubad tal tagasi tulla?", b6RetDone: "{name} tuli tagasi oma punktidega", b6RetFail: "Ei õnnestunud: proovi uuesti",
  b6BanT: "Keela hüüdnimi „{name}“", b6BanH: "Puuduta osa, mida tahad keelata, või kirjuta see.", b6BanW: "Mida keelatakse", b6BanMode: "Kuidas võrreldakse",
  b6Pal: "Terve sõna", b6Con: "Sisaldab", b6PalH: "Terve sõna: „pede“ keelab „Max Pede“, aga mitte „MaxPede“.", b6ConH: "Sisaldab: „pede“ keelab ka „MaxPede“.",
  b6BanGo: "Keela", b6BanShort: "Kirjuta vähemalt 2 tähte.", b6BanListH: "Iga keeld võrdleb tervet sõna (tühikute või märkidega eraldatud) või, märgiga ↔, kas hüüdnimi seda sisaldab. Suur- ja väiketähed ning rõhumärgid ei loe.",
  b6AvAll: "Kõik", b6AvAdd: "Lisa", b6AvOff: "Peidetud", b6AvOwn: "Minu omad", b6AvOwnTab: "Klass", b6AvHide: "Peida", b6AvShow: "Näita uuesti",
  b6AvAddH: "Vali pilt: see lõigatakse ruuduks (✂) ja salvestatakse väikesena (256 px). Õpilased näevad seda tubades.", b6AvName: "Avatari nimi", b6AvPick: "Vali pilt",
  b6AvOffH: "Õpilased ei näe neid tubades; kellel see juba oli, näeb halli. Neid ei kustutata: 👁 näitab uuesti.", b6AvOffNone: "Sa pole ühtegi avatari peitnud.",
  b6AvMax: "Sul on juba {n} oma avatari (maksimum).", b6AvBig: "Pilt on ikka liiga suur: proovi teist.", b6AvFail: "Pilti ei õnnestunud lisada.",
  b6AvAdded: "Avatar „{name}“ lisatud", b6AvDelQ: "Kas kustutada avatar „{name}“? Kellel see on, näeb halli.",
};
Object.assign(I18N.es, es);
Object.assign(I18N.et, et);
})();
