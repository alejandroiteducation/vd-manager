# VD Manager · Pruebas pendientes
*29/12/2026 · v0.46-b5 · Aquí solo queda lo que falta. Lo que ya ha pasado Claude está en el §5.*

**[Tú]** lo prueba Alejandro: necesita un móvil de verdad, oído, la clase o sus cuentas. **[Claude]** lo pasa Claude con la app publicada, en los navegadores de Alejandro. Si algo falla, se apunta el número.

## 1. Nada más publicar [Claude, con las cuentas de Alejandro]
La contraseña de `prueba7x` la escribe siempre Alejandro. Todo con «PRUEBA» en el nombre.
1. Pie «v0.46-b5» con su sello en los tres navegadores.
2. Partida dirigida con `prueba7x` y un alumno sin cuenta: «🧩 Respuestas», comentario a los dos, que les llegue, y cerrar la sala: el de `prueba7x` sigue en su perfil.
3. Ventana de un alumno: «⬇ Descargar» (se abre en Excel) y «🗑 Borrar»; en el Historial, lo mismo.
4. Un partido de 🎾: sus respuestas y un comentario.
5. **No se puede:** robar dinero en 📰 entre dos alumnos con cuenta. Solo hay una cuenta de alumno de pruebas.

**Lo nuevo [Tú]:** «Repetir» y «Más lento» con el sonido de verdad, en un móvil y en un Chromebook · pistas en ⚽ y 🏀 · 🧩 Respuestas con la clase entera, en tu ordenador · las seis frases hechas: ¿son las que usarías?

**Tus siete puntos [Tú]:** en la clase o en casa, que estén como los querías. Sobre todo: ¿aprende la máquina de los penaltis demasiado o demasiado poco? Se cambia en un solo número.

## 2. Juegos nuevos [Tú]
**⚽ Fútbol y tanda de penaltis**
- Con la clase o con varios móviles: ¿está bien el reparto de jugadas buenas y malas? Se cambia en un solo sitio.
- En tu móvil y en un Chromebook: que no dé tirones y que la primera jugada no tarde.
- Tanda con dos móviles: los dos ven el mismo penalti a la vez; dianas, dedo hacia arriba y paradas.
- Sonido: gol, silbato, tarjeta, «uuuh» y pitido final.

**🎾 Tenis**
- Partido con dos móviles, sin tirones.
- Sonido: golpe, bote, red, vítores y «uuuh».
- Deberes y ▶ Solo: chica o chico, partido entero y final.

**🏀 Baloncesto**
- En la sala: «¿Con quién juegas?», chica o chico, piel y pelo.
- 3 seguidas: «Mano caliente» en naranja; al fallar se quita.
- «Sobre la bocina»: cronómetro, bocina, +3 y vítores.
- Proyector, desde el fondo de la clase: clasificación, jugada, avisos y tapón a toda pantalla.
- ▶ Solo y deberes: ¿está bien puesto el nivel de los rivales?
- Sonido, también en un iPhone. Fluidez: lo peor son la asistencia y el rebote.

**La secuencia nueva, en todos los juegos**
- Que 4 segundos tras un fallo basten para leer la respuesta.
- 🏃 🛸 🧟 con la escena a pantalla entera después de contestar: que se entienda sin verla durante la pregunta.
- La pregunta y las cuatro opciones caben sin bajar, también con imagen y con el teclado abierto.

## 3. Arreglos [Tú]
| Nº | Qué comprobar |
|---|---|
| 63 | En el móvil, al jugar deberes, la barra no tapa «✕ Terminar» ni «←» |
| 64 | 🎲 → «Elegir la respuesta»: el enunciado es la traducción. **Corregir las tres de «Adverbios de Lugar»**, que salen marcadas |
| 65 | En tu ordenador, las cuatro opciones enteras sin bajar, con imagen |
| 66 | «↩ Volver a mi partida» y «← Volver» |
| 67 | «…o practica jugando» y las carpetas de 🧲, con separación |
| 68 | 📋 Tabla con una lista vieja («es (formal)», «él/ella»): dos filas, y «es» vale |
| 71 | En las cajas, «al azar» en su línea · las flechas ⬆⬇ no tapan «Mandar deberes» |
| 73 | Con la cuenta de alumno abierta, entrar por el QR de la sala: el nombre sale puesto |

## 4. Estonio
Que alguien nativo lea los textos nuevos: `i18n/s46.js` (🏀), `s46g.js` (⚽) y `s46q.js` (secuencia, final, respuestas y comentarios).

## 5. Ya pasado por Claude
**v0.46-b5:** automáticas, en `pruebas/resultados/ci-rapidas-0.46-b5.txt` y `ci-completas-0.46-b5.txt`. Pruebas nuevas: `test-49-demo.py`, `test-pistas.js` y `test-rules-b5.js`. Mirado en modo demo: 24 alumnos por 20 preguntas y 40 respuestas en contrarreloj, claro y oscuro, 390 y 1366 px. Con Firebase real y las reglas de ahora: un comentario de prueba se guardó en la sala y en el perfil de `prueba7x`, y se borró.

**v0.46-b4 publicada, con Firebase real (29/12, 12:07–12:46), con `prueba7x` y el profesor de pruebas:**
- Pie «v0.46-b4 · 4d4c788» en los dos · Historia: prueba P1 (100 %, guardada), «Siguiente» al acabar una subetapa, y Don Trampas (7 de 10: ganado, una estrella) · enlace con el código: el nombre sale puesto (fallo 73) · 📰 con cuenta: periódico tras un acierto, consejo de Don Trampas tras un fallo, comprar, cambio de día, final y clasificación · 🏀: piel elegida en la sala, «Has acertado / Has fallado» en la jugada, final y ficha · cerrar la sala.
- Sin probar en real: penaltis contra la máquina tirando siempre al centro (va dentro del móvil, sin Firebase; pasado en modo demo).

**v0.46-b4, antes de publicarla:** automáticas, en `pruebas/resultados/ci-rapidas-0.46-b4.txt` y `ci-completas-0.46-b4.txt`. Prueba nueva: `test-48-demo.py`. Mirado en Chrome, modo demo: selector de piel y pelo, cartel durante la jugada, final, ficha, tabla e historial, en claro y oscuro, ES, ET y EN, 360, 390 y 1366 px.

**v0.46-b3 publicada, con Firebase real (28/12, 20:45–21:30), en los tres navegadores:**
- Pie «v0.46-b3 · 2eb770d» · ⚽ de 3 minutos, 🏀 de 3 minutos, 🎾 y tanda (con muerte súbita), con dos alumnos: los dos ven la misma jugada, el marcador cambia al acabar, podio o ganador y segunda pantalla · 🔗 deberes de ⚽ y de 🎾 sin cuenta: hechos, 75 % en el móvil y en el panel · sin errores de JavaScript.
- Ligas guardadas: las dos se abren; no tienen participantes, así que no hay puntos que comprobar.
- Salió: una jugada se quedaba parada si la ventana estaba tapada · el final podía contar un acierto menos que el informe si el tiempo se acababa con una jugada a medias · en la tanda, el dibujo del final no era tu jugador · la pizarra no decía en grande quién ganaba la tanda. Todo, arreglado en la b4.

**v0.46-b3, antes de publicarla:**
- **Automáticas:** 80 rápidas y 24 completas (juegos e Historia), en verde la última vez. `pruebas/resultados/ci-rapidas-0.46-b3.txt` y `ci-completas-0.46-b3.txt` dicen con qué sello y qué falló antes.
- **Pruebas nuevas:** ⚽ sin pantalla y en clase, 🎾, secuencia, juegos dirigidos, finales, deberes, y una por arreglo (63 a 73, 75 y 76).
- **Mirado en Chrome, modo demo:** los doce juegos de principio a fin · claro y oscuro · ES, ET y EN · sin animaciones · 360, 390, 1366 y 1920 px · pausa y recarga en ⚽ y 🏀 · sin conexión en ⚽, 🎾 y 🏃 · 👤 con ⚽ y tanda · Equipos, Liga (🏃), 🛸 y 🧟 dirigidos.
- **No existe:** Liga en ⚽ y 🏀; solo van «Todos contra todos». Una liga guardada no apunta el juego, solo puestos y puntos: por eso la vieja con 🏀 no debería cambiar (visto en el código).
- **Sin comprobar aquí:** móvil y Chromebook de verdad, sonido y Firebase real.
