/* VD Manager · textos de la v0.40-b5 (fase15.md 15B–15D2): menú de traducciones, diccionario e imágenes por palabras. ES · ET · EN · RU. */
(() => {
const es = {
  trLoading: "Cargando el diccionario…", trTitle: "Traducciones de «{w}»", trMore: "Otras traducciones", trNone: "Sin propuestas: escríbela a mano.", trNoDic: "No se pudo cargar el diccionario. Escríbela a mano.",
  trOwn: "tuya", trOwnSet: "La usas en «{s}»", trNo: "No proponer esta", trNoOk: "«{t}» ya no se propondrá para esta palabra", trHidden: "No se proponen:", trBack: "Volver a proponer",
  trMM: "Preguntar a MyMemory", trMMFail: "MyMemory no ha respondido.", trDym: "¿Querías decir…?", trLangQ: "Escribe el idioma…", trCellLang: "Idioma de esta casilla: {l}. Tocar para cambiarlo", trColLang: "Como la columna ({l})", trDict: "diccionario",
  vlTrNote: "Primero tus traducciones, después el diccionario y, si faltan, MyMemory (se le envía la palabra). Revisa las sugerencias antes de guardarlas.",
  vlTrMyMemoryInfo: "MyMemory: 25 consultas por tanda y 5.000 caracteres al día.", vlTrMax: "Faltan fichas: MyMemory consulta {n} por tanda. Guarda y vuelve a pulsar para seguir.",
  imProp: "Propuestas", imOther: "Otras imágenes", imNoProp: "Ninguna imagen de tu banco coincide con esta palabra.", imUrl: "Desde una URL", imUrlPh: "https://… (dirección de la imagen)", imUrlGo: "Traer", imUrlWait: "Trayendo la imagen…",
  imUrlFail: "Esa web no deja copiar la imagen. Descárgala y súbela desde el ordenador.", imUrlBad: "Esa dirección no es una imagen.", imDrop: "También puedes arrastrar aquí la imagen.", imWords: "Palabras de la imagen", imWordsH: "La imagen sale al buscar cualquiera de estas palabras o sus traducciones.",
  imWordAdd: "Añadir palabra", imAnyLang: "cualquier idioma", imZone: "Arrastra aquí las imágenes (o una carpeta)", imZoneH: "Cada imagen se empareja con la tarjeta que tiene el nombre del archivo. Antes de guardar puedes cambiarlo.", imPick: "Elegir imágenes",
  imPairNew: "＋ Tarjeta nueva", imPairNone: "Solo al banco de imágenes", imPairTo: "Va a"
};
const et = {
  trLoading: "Laadin sõnastikku…", trTitle: "Sõna «{w}» tõlked", trMore: "Muud tõlked", trNone: "Soovitusi pole: kirjuta ise.", trNoDic: "Sõnastikku ei saanud laadida. Kirjuta ise.",
  trOwn: "sinu", trOwnSet: "Kasutad seda komplektis «{s}»", trNo: "Ära paku seda", trNoOk: "«{t}» selle sõna juures enam ei pakuta", trHidden: "Ei pakuta:", trBack: "Paku uuesti",
  trMM: "Küsi MyMemoryst", trMMFail: "MyMemory ei vastanud.", trDym: "Kas mõtlesid…?", trLangQ: "Kirjuta keel…", trCellLang: "Selle lahtri keel: {l}. Vajuta muutmiseks", trColLang: "Nagu veerus ({l})", trDict: "sõnastik",
  vlTrNote: "Kõigepealt sinu tõlked, siis sõnastik ja puudumisel MyMemory (sõna saadetakse sinna). Vaata soovitused enne salvestamist üle.",
  vlTrMyMemoryInfo: "MyMemory: 25 päringut korraga ja 5000 tähemärki päevas.", vlTrMax: "Osa kaarte jäi üle: MyMemory teeb {n} päringut korraga. Salvesta ja vajuta jätkamiseks uuesti.",
  imProp: "Soovitused", imOther: "Muud pildid", imNoProp: "Ükski sinu pildikogu pilt ei sobi selle sõnaga.", imUrl: "URL-ilt", imUrlPh: "https://… (pildi aadress)", imUrlGo: "Too", imUrlWait: "Toon pilti…",
  imUrlFail: "See veebileht ei luba pilti kopeerida. Laadi see alla ja lisa arvutist.", imUrlBad: "See aadress ei ole pilt.", imDrop: "Võid pildi ka siia lohistada.", imWords: "Pildi sõnad", imWordsH: "Pilt leitakse nende sõnade ja nende tõlgete järgi.",
  imWordAdd: "Lisa sõna", imAnyLang: "mis tahes keel", imZone: "Lohista pildid (või kaust) siia", imZoneH: "Iga pilt läheb kaardile, millel on faili nimi. Enne salvestamist saad seda muuta.", imPick: "Vali pildid",
  imPairNew: "＋ Uus kaart", imPairNone: "Ainult pildikogusse", imPairTo: "Läheb"
};
const en = {
  trLoading: "Loading the dictionary…", trTitle: "Translations of “{w}”", trMore: "Other translations", trNone: "No suggestions: type it yourself.", trNoDic: "The dictionary could not be loaded. Type it yourself.",
  trOwn: "yours", trOwnSet: "Used in “{s}”", trNo: "Don't suggest this", trNoOk: "“{t}” will no longer be suggested for this word", trHidden: "Not suggested:", trBack: "Suggest again",
  trMM: "Ask MyMemory", trMMFail: "MyMemory did not answer.", trDym: "Did you mean…?", trLangQ: "Type a language…", trCellLang: "Language of this cell: {l}. Tap to change it", trColLang: "Same as the column ({l})", trDict: "dictionary",
  vlTrNote: "Your translations first, then the dictionary and, if any are missing, MyMemory (the word is sent there). Review the suggestions before saving.",
  vlTrMyMemoryInfo: "MyMemory: 25 queries per batch and 5,000 characters a day.", vlTrMax: "Some cards are left: MyMemory runs {n} queries per batch. Save and press again to continue.",
  imProp: "Suggestions", imOther: "Other images", imNoProp: "No image in your library matches this word.", imUrl: "From a URL", imUrlPh: "https://… (image address)", imUrlGo: "Get", imUrlWait: "Getting the image…",
  imUrlFail: "That website does not allow copying the image. Download it and upload it from your computer.", imUrlBad: "That address is not an image.", imDrop: "You can also drag the image here.", imWords: "Words of the image", imWordsH: "The image is found by any of these words or their translations.",
  imWordAdd: "Add word", imAnyLang: "any language", imZone: "Drag the images (or a folder) here", imZoneH: "Each image goes to the card that matches its file name. You can change it before saving.", imPick: "Choose images",
  imPairNew: "＋ New card", imPairNone: "Image library only", imPairTo: "Goes to"
};
const ru = {
  trLoading: "Загрузка словаря…", trTitle: "Переводы слова «{w}»", trMore: "Другие переводы", trNone: "Нет вариантов: введите вручную.", trNoDic: "Не удалось загрузить словарь. Введите вручную.",
  trOwn: "ваш", trOwnSet: "Используется в «{s}»", trNo: "Не предлагать", trNoOk: "«{t}» больше не предлагается для этого слова", trHidden: "Не предлагаются:", trBack: "Предлагать снова",
  trMM: "Спросить MyMemory", trMMFail: "MyMemory не отвечает.", trDym: "Возможно, вы имели в виду…?", trLangQ: "Введите язык…", trCellLang: "Язык этой ячейки: {l}. Нажмите, чтобы изменить", trColLang: "Как в столбце ({l})", trDict: "словарь",
  vlTrNote: "Сначала ваши переводы, затем словарь и, если чего-то нет, MyMemory (слово отправляется туда). Проверьте варианты перед сохранением.",
  vlTrMyMemoryInfo: "MyMemory: 25 запросов за раз и 5000 символов в день.", vlTrMax: "Остались карточки: MyMemory делает {n} запросов за раз. Сохраните и нажмите ещё раз.",
  imProp: "Варианты", imOther: "Другие изображения", imNoProp: "Ни одно изображение не подходит к этому слову.", imUrl: "По ссылке", imUrlPh: "https://… (адрес изображения)", imUrlGo: "Получить", imUrlWait: "Загрузка изображения…",
  imUrlFail: "Сайт не разрешает копировать изображение. Скачайте его и загрузите с компьютера.", imUrlBad: "По этому адресу нет изображения.", imDrop: "Можно также перетащить изображение сюда.", imWords: "Слова изображения", imWordsH: "Изображение находится по этим словам и их переводам.",
  imWordAdd: "Добавить слово", imAnyLang: "любой язык", imZone: "Перетащите сюда изображения (или папку)", imZoneH: "Каждое изображение попадает в карточку с именем файла. Перед сохранением это можно изменить.", imPick: "Выбрать изображения",
  imPairNew: "＋ Новая карточка", imPairNone: "Только в библиотеку", imPairTo: "Куда"
};
window.I18N = window.I18N || {};
for (const [l, o] of Object.entries({ es, et, en, ru })) I18N[l] = Object.assign(I18N[l] || {}, o);
})();
