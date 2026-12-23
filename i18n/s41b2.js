/* VD Manager · textos de la v0.41-b2 «Biblioteca común» (fase16.md §8). */
(() => {
const es = {
  bbTab: "Biblioteca", bbSinRev: "sin revisar", bbN: "{n} profesores", bbN1: "{n} profesor", bbCol: "Coloquial", bbLang: "Idioma",
  bbPriv: "No compartir", bbPrivAll: "No compartir ninguna", bbPub: "Compartir", bbPrivH: "Sin marcar, las imágenes unidas a una palabra pasan a la biblioteca común de los profesores. No subas fotos de alumnos.",
  bbPrivOk: "Ya no se comparte. Quien la hubiera copiado la conserva.", bbPrivStay: "Ya no la compartes tú. Sigue en la biblioteca porque otro profesor también la subió.", bbPrivDen: "Marcada como no compartida. Está denunciada: la decide el administrador.", bbPubOk: "Se compartirá si está unida a una palabra.",
  bbIn: "En la biblioteca común", bbFrom: "Copiada de la biblioteca común", bbOthers: "De otros profesores", bbUse: "Usar esta imagen", bbUseFail: "Esa imagen ya no está disponible.",
  bbDen: "Denunciar", bbDenT: "Denunciar esta imagen", bbDenH: "Se oculta al momento para todos hasta que el administrador decida.", bbW_der: "Tiene derechos de autor", bbW_per: "Sale una persona", bbW_ina: "Es inadecuada", bbW_pal: "No corresponde a la palabra", bbDenOk: "Denunciada. Ya no la ve nadie.", bbDenYa: "Esa imagen ya estaba denunciada o ya la has denunciado antes.",
  bbRet: "Imágenes que copiaste y se han retirado de la biblioteca: {n}. Cámbialas.", bbRetV: "Ver cuáles", bbRetT: "Imágenes retiradas", bbRetH: "Se retiraron por derechos de autor o porque sale una persona. Sustitúyelas o bórralas: el aviso desaparece solo.",
  bbAsk: "Biblioteca común: ¿añades las palabras y las imágenes que ya tenías? Puedes repasarlas antes.", bbAskY: "Repasar", bbAskN: "No añadir", bbAskLater: "Puedes hacerlo más tarde en Ajustes → Imágenes.", bbOldB: "Compartir lo que ya tenía", bbNada: "No hay nada nuevo que compartir.",
  bbRevT: "Compartir lo que ya tenías", bbRevH: "Lo verán los demás profesores, sin tu nombre. Desmarca lo que no quieras.", bbRevP: "Parejas de palabras: {n}", bbRevL: "Ver la lista", bbRevI: "Imágenes con palabra: {n}", bbRevI2: "Las que desmarques quedan como 🔒 No compartir.", bbRevSin: "Imágenes sin ninguna palabra, que no se comparten: {n}", bbRevOk: "Compartir {n}",
  bbDoing: "Añadiendo a la biblioteca común: {k} de {n}", bbAllOk: "Biblioteca común al día",
  bbT_den: "Denuncias", bbT_sus: "¿Faltas?", bbT_nue: "Palabras nuevas", bbT_img: "Imágenes nuevas",
  bbH_den: "Están ocultas para todos. Tócalas para dejarlas o retirarlas.", bbH_sus: "No están en el diccionario y se parecen a otra palabra. Nadie más las ve hasta que decidas.", bbH_nue: "No están en el diccionario, pero eso no significa que estén mal. Ya se proponen a los demás como «sin revisar».", bbH_img: "Ya se proponen a los demás. Tócalas para verlas grandes, cambiar sus palabras o retirarlas.",
  bbVacio: "Nada pendiente", bbKeep: "Dejar", bbKeepAll: "Dejar las {n} de esta página", bbFix: "Corregir", bbFixH: "La palabra corregida entra revisada y la otra no vuelve a salir. Los sets de los profesores no cambian.", bbFixBad: "Escribe una palabra o una expresión corta en cada idioma.", bbFixed: "Corregida", bbEra: "Estaba escrita: {w}",
  bbDelQ: "¿Borrar las parejas marcadas ({n})? No volverán a proponerse. Los sets de los profesores no cambian.", bbDone: "{n} hechas",
  bbFicha: "Imagen de la biblioteca", bbSubio: "Subida por {name} el {d}", bbOut: "Retirar", bbOutA: "Por derechos o porque sale una persona: se avisa a quien la copió", bbOutB: "Por otro motivo: sin aviso", bbOutQ: "¿Retirar esta imagen? No podrá volver a entrar. Las copias que ya tengan los profesores no se borran.", bbKept: "Imagen revisada", bbOuted: "Imagen retirada"
};
const et = {
  bbTab: "Ühiskogu", bbSinRev: "üle vaatamata", bbN: "{n} õpetajat", bbN1: "{n} õpetaja", bbCol: "Kõnekeelne", bbLang: "Keel",
  bbPriv: "Ära jaga", bbPrivAll: "Ära jaga ühtegi", bbPub: "Jaga", bbPrivH: "Kui märkimata, lisatakse sõnaga seotud pildid õpetajate ühiskogusse. Ära laadi üles õpilaste fotosid.",
  bbPrivOk: "Pilti enam ei jagata. Kes selle juba kopeeris, sellele jääb see alles.", bbPrivStay: "Sina seda enam ei jaga. Pilt jääb kogusse, sest ka teine õpetaja laadis selle üles.", bbPrivDen: "Märgitud mittejagatavaks. Pildist on teatatud: otsustab administraator.", bbPubOk: "Pilti jagatakse, kui see on seotud sõnaga.",
  bbIn: "Ühiskogus", bbFrom: "Kopeeritud ühiskogust", bbOthers: "Teistelt õpetajatelt", bbUse: "Kasuta seda pilti", bbUseFail: "See pilt ei ole enam saadaval.",
  bbDen: "Teata", bbDenT: "Teata sellest pildist", bbDenH: "Pilt peidetakse kohe kõigi eest, kuni administraator on otsustanud.", bbW_der: "Pilt on autoriõigusega kaitstud", bbW_per: "Pildil on inimene", bbW_ina: "Pilt ei ole sobiv", bbW_pal: "Pilt ei vasta sõnale", bbDenOk: "Teatatud. Keegi seda enam ei näe.", bbDenYa: "Sellest pildist on juba teatatud.",
  bbRet: "Sinu kopeeritud pildid, mis on ühiskogust eemaldatud: {n}. Vaheta need välja.", bbRetV: "Vaata, millised", bbRetT: "Eemaldatud pildid", bbRetH: "Need eemaldati autoriõiguse tõttu või sellepärast, et pildil on inimene. Asenda või kustuta need: teade kaob ise.",
  bbAsk: "Ühiskogu: kas lisada sõnad ja pildid, mis sul juba olid? Saad need enne üle vaadata.", bbAskY: "Vaata üle", bbAskN: "Ära lisa", bbAskLater: "Saad seda teha hiljem: Seaded → Pildid.", bbOldB: "Jaga seda, mis juba oli", bbNada: "Midagi uut jagada ei ole.",
  bbRevT: "Jaga seda, mis sul juba oli", bbRevH: "Teised õpetajad näevad seda ilma sinu nimeta. Eemalda märge sellelt, mida sa jagada ei soovi.", bbRevP: "Sõnapaare: {n}", bbRevL: "Vaata nimekirja", bbRevI: "Sõnaga pilte: {n}", bbRevI2: "Märkimata pildid jäävad olekusse 🔒 Ära jaga.", bbRevSin: "Pilte ilma sõnata, mida ei jagata: {n}", bbRevOk: "Jaga {n}",
  bbDoing: "Lisan ühiskogusse: {k} / {n}", bbAllOk: "Ühiskogu on ajakohane",
  bbT_den: "Teated", bbT_sus: "Kirjavead?", bbT_nue: "Uued sõnad", bbT_img: "Uued pildid",
  bbH_den: "Need on kõigi eest peidetud. Puuduta, et pilt alles jätta või eemaldada.", bbH_sus: "Neid ei ole sõnastikus ja need sarnanevad mõne teise sõnaga. Keegi teine neid ei näe, kuni oled otsustanud.", bbH_nue: "Neid ei ole sõnastikus, aga see ei tähenda, et need oleksid valed. Teistele pakutakse neid juba märkega „üle vaatamata“.", bbH_img: "Neid pakutakse juba teistele. Puuduta, et pilti suurelt näha, sõnu muuta või pilt eemaldada.",
  bbVacio: "Midagi ei ole ootel", bbKeep: "Jäta alles", bbKeepAll: "Jäta selle lehe {n} alles", bbFix: "Paranda", bbFixH: "Parandatud sõna läheb kogusse ülevaadatuna ja vana enam ei pakuta. Õpetajate komplektid ei muutu.", bbFixBad: "Kirjuta kummaski keeles sõna või lühike väljend.", bbFixed: "Parandatud", bbEra: "Oli kirjutatud: {w}",
  bbDelQ: "Kas kustutada märgitud paarid ({n})? Neid enam ei pakuta. Õpetajate komplektid ei muutu.", bbDone: "{n} tehtud",
  bbFicha: "Ühiskogu pilt", bbSubio: "Üles laadinud {name}, {d}", bbOut: "Eemalda", bbOutA: "Autoriõiguse tõttu või kuna pildil on inimene: kopeerijad saavad teate", bbOutB: "Muul põhjusel: teadet ei saadeta", bbOutQ: "Kas eemaldada see pilt? Seda ei saa enam lisada. Õpetajate juba tehtud koopiaid ei kustutata.", bbKept: "Pilt üle vaadatud", bbOuted: "Pilt eemaldatud"
};
const en = {
  bbTab: "Library", bbSinRev: "not reviewed", bbN: "{n} teachers", bbN1: "{n} teacher", bbCol: "Colloquial", bbLang: "Language",
  bbPriv: "Don't share", bbPrivAll: "Don't share any of them", bbPub: "Share", bbPrivH: "If left unticked, images linked to a word go to the teachers' shared library. Don't upload photos of students.",
  bbPrivOk: "No longer shared. Anyone who had copied it keeps their copy.", bbPrivStay: "You no longer share it. It stays in the library because another teacher uploaded it too.", bbPrivDen: "Marked as not shared. It has been reported: the administrator will decide.", bbPubOk: "It will be shared if it is linked to a word.",
  bbIn: "In the shared library", bbFrom: "Copied from the shared library", bbOthers: "From other teachers", bbUse: "Use this image", bbUseFail: "That image is no longer available.",
  bbDen: "Report", bbDenT: "Report this image", bbDenH: "It is hidden for everyone at once until the administrator decides.", bbW_der: "It is under copyright", bbW_per: "It shows a person", bbW_ina: "It is unsuitable", bbW_pal: "It doesn't match the word", bbDenOk: "Reported. Nobody can see it now.", bbDenYa: "That image has already been reported.",
  bbRet: "Images you copied that have been withdrawn from the library: {n}. Please change them.", bbRetV: "See which ones", bbRetT: "Withdrawn images", bbRetH: "They were withdrawn because of copyright or because they show a person. Replace or delete them: this notice goes away by itself.",
  bbAsk: "Shared library: do you want to add the words and images you already had? You can go through them first.", bbAskY: "Go through them", bbAskN: "Don't add", bbAskLater: "You can do it later in Settings → Images.", bbOldB: "Share what I already had", bbNada: "There is nothing new to share.",
  bbRevT: "Share what you already had", bbRevH: "Other teachers will see it, without your name. Untick anything you don't want to share.", bbRevP: "Word pairs: {n}", bbRevL: "See the list", bbRevI: "Images with a word: {n}", bbRevI2: "The ones you untick are marked 🔒 Don't share.", bbRevSin: "Images without a word, which are not shared: {n}", bbRevOk: "Share {n}",
  bbDoing: "Adding to the shared library: {k} of {n}", bbAllOk: "Shared library up to date",
  bbT_den: "Reports", bbT_sus: "Typos?", bbT_nue: "New words", bbT_img: "New images",
  bbH_den: "They are hidden for everyone. Tap one to keep it or withdraw it.", bbH_sus: "They aren't in the dictionary and look like another word. Nobody else sees them until you decide.", bbH_nue: "They aren't in the dictionary, but that doesn't mean they are wrong. Others already see them as “not reviewed”.", bbH_img: "Others can already use them. Tap one to see it large, change its words or withdraw it.",
  bbVacio: "Nothing pending", bbKeep: "Keep", bbKeepAll: "Keep the {n} on this page", bbFix: "Correct", bbFixH: "The corrected word goes in as reviewed and the other one won't appear again. Teachers' sets don't change.", bbFixBad: "Type a word or a short expression in each language.", bbFixed: "Corrected", bbEra: "It was written: {w}",
  bbDelQ: "Delete the selected pairs ({n})? They won't be suggested again. Teachers' sets don't change.", bbDone: "{n} done",
  bbFicha: "Library image", bbSubio: "Uploaded by {name} on {d}", bbOut: "Withdraw", bbOutA: "Because of copyright or a person in it: anyone who copied it is told", bbOutB: "For another reason: nobody is told", bbOutQ: "Withdraw this image? It can't be added again. Copies teachers already have are not deleted.", bbKept: "Image reviewed", bbOuted: "Image withdrawn"
};
window.I18N = window.I18N || {};
for (const [l, o] of Object.entries({ es, et, en })) I18N[l] = Object.assign(I18N[l] || {}, o);
})();
/* arreglos vistos en la v0.41-b1.1: lo recién creado, voz, columnas de idiomas */
Object.assign(I18N.es, {
  nuT: "¿Guardar «{name}»?", nuH: "Es nuevo. Si lo descartas, se borra del todo: no pasa por la papelera.", nuDel: "Descartar", nuStay: "Seguir editando", nuGone: "Descartado.", nuTip: "Es nuevo: al salir se preguntará si lo guardas",
  vzNo: "Este navegador no tiene voz en {l}: suena con otra voz. Microsoft Edge sí suele tenerla.", vzSay: "Escuchar en {l}",
  vlLangAddedD: "Idioma añadido: {l}. Tiene su propia columna."
});
Object.assign(I18N.et, {
  nuT: "Kas salvestada «{name}»?", nuH: "See on uus. Kui loobud, kustutatakse see lõplikult: prügikasti see ei lähe.", nuDel: "Loobu", nuStay: "Jätka muutmist", nuGone: "Kustutatud.", nuTip: "See on uus: lahkudes küsitakse, kas salvestada",
  vzNo: "Selles brauseris ei ole häält keeles: {l}. Kasutatakse teist häält. Microsoft Edge'is on see hääl tavaliselt olemas.", vzSay: "Kuula: {l}",
  vlLangAddedD: "Keel lisatud: {l}. Sellel on oma veerg."
});
Object.assign(I18N.en, {
  nuT: "Save “{name}”?", nuH: "It's new. If you discard it, it is deleted for good: it doesn't go to the trash.", nuDel: "Discard", nuStay: "Keep editing", nuGone: "Discarded.", nuTip: "It's new: when you leave, you'll be asked whether to save it",
  vzNo: "This browser has no voice for {l}: another voice is used. Microsoft Edge usually has it.", vzSay: "Listen in {l}",
  vlLangAddedD: "Language added: {l}. It has its own column."
});
