/* VD Manager · v0.46 · textos de los juegos con jugadas (js/jugadas.js) y de 🏀 Baloncesto. A demanda: V.jugadas(). ES · ET · EN (el ruso cae al español). El nombre y la frase del menú (eng_basket, engh_basket) están en s44b1.js; las reglas (arReg_basket), en s45.js.
   jd*: comunes a los juegos con jugadas · bk_*: carteles y frases del dibujo ({n} = el otro jugador, {p} = puntos, {a} = quien la hace, solo en el proyector: _p) · bkF_*: avisos de la pizarra · bkTe_*: avisos en el móvil */
(function () {
  "use strict";
  Object.assign(I18N.es, {
    jdBocina: "Sobre la bocina", jdBocinaH: "Tu última pregunta", jdRacha: "Racha", jdSalta: "Toca para saltar", jdEra: "La respuesta correcta es", jdPierdes: "Pierdes la racha", jdFin: "¡Final del partido!",
    jdTodos: "Todos los jugadores", jdJug: "{n} jugadores", jdJug1: "1 jugador", jdFaltan: "Faltan {n} por contestar", jdFaltan1: "Falta 1 por contestar", jdGana: "¡Gana {name}!", jdClase: "de aciertos en clase", jdFalladas: "Las más falladas", jdCon: "¿Con quién juegas?", jd_chica: "Chica", jd_chico: "Chico", jdPuntos: "puntos en el partido", jdHas: "Lo que has contestado",
    bk_tiro: "¡CANASTA!", bk_canasta: "¡CANASTA!", bk_bandeja: "¡BANDEJA!", bk_entrada: "¡ENTRADA!", bk_mate: "¡MATE!", bk_alley: "¡ALLEY-OOP!", bk_triple: "¡TRIPLE!", bk_libre: "¡TIRO LIBRE!", bk_asistencia: "¡ASISTENCIA!", bk_rebote: "¡REBOTE!", bk_robo: "¡ROBO!", bk_tapon: "¡TAPÓN!", bk_falta: "¡FALTA!", bk_bocina: "¡BOCINA!", bk_fallo: "¡FALLO!",
    bk_tu: "TÚ", bk_rival: "un rival", bk_fuego: "Mano caliente", bk_fuegoH: "Más triples y mates",
    bk_robo_a: "{n} te roba el balón", bk_robo_h: "¡Le robas el balón a {n}!", bk_robo_p: "{a} le roba el balón a {n}", bk_tapon_a: "{n} te ha hecho un tapón", bk_tapon_h: "¡Tapón a toda la clase!", bk_tapon_p: "{a} tapona a toda la clase",
    bk_falta_a: "{n} te hace falta: no vale", bk_falta_h: "¡Le haces falta a {n}!", bk_falta_p: "{a} le hace falta a {n}", bk_rebote_a: "{n} te quita {p} puntos", bk_rebote_h: "¡Le quitas {p} puntos a {n}!", bk_rebote_p: "{a} le quita {p} puntos a {n}", bk_asistencia_h: "Para ti y para {n}", bk_asistencia_p: "{a} y {n}: 2 puntos cada uno",
    bk_cofre_asistencia: "¡Asistencia!", bk_nota_asistencia: "Elige un cofre: 2 puntos para ti y 2 para quien salga. Dentro están los tres últimos.", bk_cofre_falta: "¡Falta!", bk_nota_falta: "Elige un cofre: quien salga se queda sin su próxima canasta. Dentro están los tres primeros.", bk_cofre_n: "Cofre {n}",
    bkF_asistencia: "{a} da una asistencia a {b}", bkF_falta: "{a} le hace falta a {b}", bkF_robo: "{a} le roba el balón a {b}", bkF_rebote: "{a} le quita {n} puntos a {b}", bkF_tapon: "¡{a} tapona a toda la clase!",
    bkTe_quita: "{b} caza el rebote: pierdes {n} puntos", bkTe_quita_1: "{b} caza el rebote: pierdes 1 punto", bkTe_da: "{b} te da una asistencia: +{n}", bkTe_cobra: "Tu robo a {b}: +{n}"
  });
  Object.assign(I18N.et, {
    jdBocina: "Sireeni ajal", jdBocinaH: "Sinu viimane küsimus", jdRacha: "Seeria", jdSalta: "Vahelejätmiseks puuduta", jdEra: "Õige vastus on", jdPierdes: "Seeria katkes", jdFin: "Mäng on läbi!",
    jdTodos: "Kõik mängijad", jdJug: "{n} mängijat", jdJug1: "1 mängija", jdFaltan: "Vastamata on veel {n} mängijal", jdFaltan1: "Vastamata on veel 1 mängijal", jdGana: "Võitis {name}!", jdClase: "klassi õigeid vastuseid", jdFalladas: "Kõige rohkem eksiti", jdCon: "Kellega mängid?", jd_chica: "Tüdruk", jd_chico: "Poiss", jdPuntos: "punkti mängus", jdHas: "Sinu vastused",
    bk_tiro: "KORV!", bk_canasta: "KORV!", bk_bandeja: "SAMMUDELT!", bk_entrada: "LÄBIMURRE!", bk_mate: "PEALTPANEK!", bk_alley: "ALLEY-OOP!", bk_triple: "KOLMENE!", bk_libre: "VABAVISE!", bk_asistencia: "SÖÖT!", bk_rebote: "LAUAPALL!", bk_robo: "VAHELTLÕIGE!", bk_tapon: "BLOKK!", bk_falta: "VIGA!", bk_bocina: "SIREEN!", bk_fallo: "MÖÖDA!",
    bk_tu: "SINA", bk_rival: "vastane", bk_fuego: "Kuum käsi", bk_fuegoH: "Rohkem kolmeseid ja pealtpanekuid",
    bk_robo_a: "{n} võtab sinult palli", bk_robo_h: "Võtsid palli mängijalt {n}!", bk_robo_p: "{a} võtab palli mängijalt {n}", bk_tapon_a: "{n} blokeeris sind", bk_tapon_h: "Blokk kogu klassile!", bk_tapon_p: "{a} blokeerib kogu klassi",
    bk_falta_a: "{n} tegi sulle vea: ei loe", bk_falta_h: "Tegid vea: {n}!", bk_falta_p: "{a} teeb vea: {n}", bk_rebote_a: "{n} võtab sinult {p} punkti", bk_rebote_h: "Võtsid {p} punkti: {n}!", bk_rebote_p: "{a} võtab {p} punkti: {n}", bk_asistencia_h: "Sulle ja mängijale {n}", bk_asistencia_p: "{a} ja {n}: kumbki 2 punkti",
    bk_cofre_asistencia: "Sööt!", bk_nota_asistencia: "Vali kirst: 2 punkti sulle ja 2 sellele, kes välja tuleb. Sees on kolm viimast.", bk_cofre_falta: "Viga!", bk_nota_falta: "Vali kirst: kes välja tuleb, jääb järgmisest korvist ilma. Sees on kolm esimest.", bk_cofre_n: "{n}. kirst",
    bkF_asistencia: "{a} söödab: {b}", bkF_falta: "{a} teeb vea: {b}", bkF_robo: "{a} võtab palli: {b}", bkF_rebote: "{a} võtab {n} punkti: {b}", bkF_tapon: "{a} blokeerib kogu klassi!",
    bkTe_quita: "{b} sai lauapalli: kaotad {n} punkti", bkTe_quita_1: "{b} sai lauapalli: kaotad 1 punkti", bkTe_da: "{b} söötis sulle: +{n}", bkTe_cobra: "Võtsid palli ({b}): +{n}"
  });
  Object.assign(I18N.en, {
    jdBocina: "At the buzzer", jdBocinaH: "Your last question", jdRacha: "Streak", jdSalta: "Tap to skip", jdEra: "The right answer is", jdPierdes: "You lose your streak", jdFin: "Full time!",
    jdTodos: "All players", jdJug: "{n} players", jdJug1: "1 player", jdFaltan: "{n} still to answer", jdFaltan1: "1 still to answer", jdGana: "{name} wins!", jdClase: "right answers in class", jdFalladas: "Most missed", jdCon: "Who do you play with?", jd_chica: "Girl", jd_chico: "Boy", jdPuntos: "points in the match", jdHas: "Your answers",
    bk_tiro: "BASKET!", bk_canasta: "BASKET!", bk_bandeja: "LAY-UP!", bk_entrada: "DRIVE!", bk_mate: "DUNK!", bk_alley: "ALLEY-OOP!", bk_triple: "THREE!", bk_libre: "FREE THROW!", bk_asistencia: "ASSIST!", bk_rebote: "REBOUND!", bk_robo: "STEAL!", bk_tapon: "BLOCK!", bk_falta: "FOUL!", bk_bocina: "BUZZER!", bk_fallo: "MISS!",
    bk_tu: "YOU", bk_rival: "a rival", bk_fuego: "Hot hand", bk_fuegoH: "More threes and dunks",
    bk_robo_a: "{n} steals the ball from you", bk_robo_h: "You steal the ball from {n}!", bk_robo_p: "{a} steals the ball from {n}", bk_tapon_a: "{n} blocked your shot", bk_tapon_h: "You block the whole class!", bk_tapon_p: "{a} blocks the whole class",
    bk_falta_a: "{n} fouls you: no basket", bk_falta_h: "You foul {n}!", bk_falta_p: "{a} fouls {n}", bk_rebote_a: "{n} takes {p} points from you", bk_rebote_h: "You take {p} points from {n}!", bk_rebote_p: "{a} takes {p} points from {n}", bk_asistencia_h: "For you and {n}", bk_asistencia_p: "{a} and {n}: 2 points each",
    bk_cofre_asistencia: "Assist!", bk_nota_asistencia: "Pick a chest: 2 points for you and 2 for whoever is inside. The last three are in there.", bk_cofre_falta: "Foul!", bk_nota_falta: "Pick a chest: whoever is inside loses their next basket. The top three are in there.", bk_cofre_n: "Chest {n}",
    bkF_asistencia: "{a} assists {b}", bkF_falta: "{a} fouls {b}", bkF_robo: "{a} steals the ball from {b}", bkF_rebote: "{a} takes {n} points from {b}", bkF_tapon: "{a} blocks the whole class!",
    bkTe_quita: "{b} gets the rebound: you lose {n} points", bkTe_quita_1: "{b} gets the rebound: you lose 1 point", bkTe_da: "{b} assists you: +{n}", bkTe_cobra: "Your steal from {b}: +{n}"
  });
})();
