# VD Manager · Pruebas pendientes
*28/12/2026, 19:00 · v0.46-b3 (sello 2eb770d) · Aquí solo queda lo que falta. Lo que ya ha pasado Claude está en el §5.*

**[Tú]** lo prueba Alejandro: necesita un móvil de verdad, oído, la clase o sus cuentas. **[Claude]** lo pasa Claude con la app publicada, en los navegadores de Alejandro. Si algo falla, se apunta el número.

## 1. Nada más publicar [Claude, con las cuentas de Alejandro]
La contraseña de `prueba7x` la escribe siempre Alejandro. Todo con «PRUEBA» en el nombre, y se borra al acabar.
1. Pie: «v0.46-b3 · 2eb770d» en los tres navegadores.
2. ⚽ Fútbol, 2 minutos, con dos alumnos: goles, robo, tarjeta con VAR, última pregunta y final en dos pantallas.
3. 🎾 Partido con dos alumnos: los dos ven el mismo golpe y el marcador cambia al acabar.
4. ⚽ Tanda de penaltis con dos alumnos, y 🏀 de 2 minutos.
5. 🔗 Deberes de ⚽ y de 🎾, sin cuenta.
6. Una liga guardada de antes: se abre y conserva los puntos.
7. De antes: robar dinero en 📰 con dos alumnos con cuenta, Don Trampas, y «Siguiente» al acabar una subetapa.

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
- En la sala: «¿Con quién juegas?», chica o chico, con tus colores.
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
Que alguien nativo lea los textos nuevos: `i18n/s46.js` (🏀), `s46g.js` (⚽) y `s46q.js` (secuencia y final).

## 5. Ya pasado por Claude (28/12, v0.46-b3)
- **Automáticas:** 80 rápidas y 24 completas (juegos e Historia), en verde la última vez. `pruebas/resultados/ci-rapidas-0.46-b3.txt` y `ci-completas-0.46-b3.txt` dicen con qué sello y qué falló antes.
- **Pruebas nuevas:** ⚽ sin pantalla y en clase, 🎾, secuencia, juegos dirigidos, finales, deberes, y una por arreglo (63 a 73, 75 y 76).
- **Mirado en Chrome, modo demo:** los doce juegos de principio a fin · claro y oscuro · ES, ET y EN · sin animaciones · 360, 390, 1366 y 1920 px · pausa y recarga en ⚽ y 🏀 · sin conexión en ⚽, 🎾 y 🏃 · 👤 con ⚽ y tanda · Equipos, Liga (🏃), 🛸 y 🧟 dirigidos.
- **No existe:** Liga en ⚽ y 🏀; solo van «Todos contra todos». Una liga guardada no apunta el juego, solo puestos y puntos: por eso la vieja con 🏀 no debería cambiar (visto en el código).
- **Sin comprobar aquí:** móvil y Chromebook de verdad, sonido y Firebase real.
