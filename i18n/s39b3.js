/* VD Manager · textos de la v0.39-b3 «Arreglos» (§2.48 de fase14.md): carpetas de 🧲, portadas, NOMBRE, ver la respuesta correcta,
   «➕ Unirse» en la partida y el nombre «Fleet Hunter» (igual en todos los idiomas). Mandan sobre los textos anteriores. */
(() => {
const FH = "Fleet Hunter";
const es = {
  bfConfirmDelCl: "¿Borrar la carpeta «{name}»? Sus {b} sets, {c} actividades de clase y {f} carpetas pasan a la carpeta superior (no se borran).",
  vlCover: "Portada", vlCoverH: "Imagen de la tarjeta del set. Sin portada se ve la primera imagen de las tarjetas.", vlCoverOk: "Portada guardada", vlCoverOff: "Sin portada: se verá la primera imagen",
  joinName: "NOMBRE",
  b3Next: "Continuar ▶", b3YourAns: "Tu respuesta", b3Right: "Respuesta correcta", b3NextH: "Toca para seguir (o pulsa Intro)",
  b3Join: "➕ Unirse", b3JoinT: "Entrar en la partida", b3JoinH: "Escanead el QR o entrad en la página con el código.", b3JoinLate: "«Unirse tarde» está apagado: quien entre esperará hasta que pulses «✅ Dejar entrar».",
  b3Back: "Vuelvo a jugar yo", b3BackWait: "Volviendo…",
  b3JoinWait: "Esperando para entrar", b3JoinIn: "En la partida", b3JoinBack: "✕ Volver a la partida", b3JoinLink: "Enlace",
  eng_flota: FH,
  flHelpKo: "Eliminatoria de " + FH + ": cada cuadro avanza solo. Primero se colocan los barcos (60 s); cada acierto es un disparo.",
  flHelpLg: "Jornada de liga: partidos 1 contra 1 de " + FH + " (3 puntos por victoria, 1 por derrota, 0 si no se presenta).",
  flExtras: "Rapidez, combos y troleo no valen en " + FH + " (tiene sus propios potenciadores).",
  hwFl: FH + " contra la máquina", hwFlNote: "El alumno juega partidos de " + FH + " contra la máquina; cada respuesta suya cuenta para el objetivo.",
  hwFreeFl: "En «Libre elección», Tenis y " + FH + " usan estas opciones.",
  guide2B: "🎮 Partidas → Sala: elige el grupo y proyecta el código o el QR. Los alumnos entran desde el móvil con el código y un apodo. Después elige set, juego (Classic, Ruleta, Tenis, " + FH + ") y modalidad, y pulsa Empezar.",
  guide6B: "No cierres la pestaña del profesor durante una partida de Tenis, " + FH + ", eliminatorias o jefe: es el árbitro. Si un alumno se queda atascado, que recargue la página (vuelve a su sitio). Si una partida no acaba, usa «Terminar ya».",
  syBoss_flota: FH + " contra el jefe"
};
const et = {
  bfConfirmDelCl: "Kas kustutada kaust „{name}“? Selle {b} komplekti, {c} klassitegevust ja {f} kausta liiguvad ülemisse kausta (neid ei kustutata).",
  vlCover: "Kaanepilt", vlCoverH: "Komplekti kaardi pilt. Kaanepildita näidatakse kaartide esimest pilti.", vlCoverOk: "Kaanepilt salvestatud", vlCoverOff: "Kaanepildita: näidatakse esimest pilti",
  joinName: "NIMI",
  b3Next: "Edasi ▶", b3YourAns: "Sinu vastus", b3Right: "Õige vastus", b3NextH: "Puuduta, et jätkata (või vajuta Enter)",
  b3Join: "➕ Liitu", b3JoinT: "Mänguga liitumine", b3JoinH: "Skanni QR-kood või sisesta lehel kood.", b3JoinLate: "«Hiline liitumine» on välja lülitatud: liituja ootab, kuni vajutad «✅ Lase sisse».",
  b3Back: "Mängin ise edasi", b3BackWait: "Tagasi…",
  b3JoinWait: "Ootavad sisenemist", b3JoinIn: "Mängus", b3JoinBack: "✕ Tagasi mängu", b3JoinLink: "Link",
  eng_flota: FH,
  flHelpKo: FH + " väljalangemisturniir: iga tabel liigub ise edasi. Kõigepealt paigutatakse laevad (60 s); iga õige vastus on lask.",
  flHelpLg: "Liigavoor: " + FH + " mängud 1 vs 1 (võit 3 punkti, kaotus 1, mitteilmumine 0).",
  flExtras: "Kiirus, kombod ja trollimine ei kehti mängus " + FH + " (sellel on oma boonused).",
  hwFl: FH + " masina vastu", hwFlNote: "Õpilane mängib masina vastu; iga tema vastus läheb eesmärgi hulka.",
  hwFreeFl: "„Vabas valikus” kasutavad tennis ja " + FH + " neid seadeid.",
  guide2B: "🎮 Mängud → Tuba: vali rühm ja näita koodi või QR-koodi. Õpilased liituvad telefonist koodi ja hüüdnimega. Seejärel vali set, mäng (Classic, Rulett, Tennis, " + FH + ") ja režiim ning vajuta Alusta.",
  guide6B: "Ära sulge õpetaja vahelehte Tennise, " + FH + ", väljalangemismängu või bossi ajal: see on kohtunik. Kui õpilane kinni jääb, laadigu leht uuesti (ta naaseb oma kohale). Kui mäng ei lõpe, kasuta «Lõpeta kohe».",
  syBoss_flota: FH + " bossi vastu"
};
Object.assign(I18N.es, es);
Object.assign(I18N.et, et);
["en", "ru"].forEach(l => { if (I18N[l]) { I18N[l].eng_flota = FH; I18N[l].joinName = l === "en" ? "NAME" : "ИМЯ"; } });
})();
