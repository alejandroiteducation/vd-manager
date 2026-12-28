# VD Manager · Pruebas pendientes
*28/12/2026 · Lo que prueba Claude está pasado (v0.46-b2). Queda lo marcado **[Tú]**, que necesita un móvil de verdad, oído o tus cuentas. Lo del 🎾 tenis y el ⚽ fútbol se añade en el §4.*

> **✔ = pasado por Claude en la v0.46-b1.1 o en la b2**, en modo demo, con hasta cuatro alumnos y tamaños de móvil y ordenador. No sustituye a un móvil de verdad.

Lo marcado **[Tú]** lo prueba Alejandro con su ordenador y su móvil. Lo marcado **[Claude]** lo pasa Claude. Al fallar algo, se apunta el número.

## 0. Antes de empezar
- **✔** 0.1 Abrir la app en modo demo y jugar un 🏀 entero con tres alumnos: ni un error en la consola.
- **✔** 0.2 Rápidas enteras, en dos tandas (`pruebas/resultados/`).
- **✔** 0.3 Poner al día las pruebas que hablan del 🏀 viejo (§5).

## 1. 🏀 Baloncesto
### Crear el partido
1. **[Tú]** ▶ Jugar → 🏀 Baloncesto: solo «Todos contra todos», 4 minutos y las reglas escritas. Sin robos, sin «Todos iguales», sin rapidez ni combos.
2. **✔** 🏀 guardado de antes (💾 Guardadas, «Repetir» y últimos ajustes, en partido, eliminatorias y liga): se abre con el juego nuevo.
3. **✔** ES, ET y EN: ninguna clave sin traducir en ajustes, móvil, proyector y final.

### En el móvil
4. **[Tú]** En la sala: «¿Con quién juegas?», chica o chico, con tus colores. La elección se recuerda.
5. **[Tú]** La pregunta y las cuatro opciones caben sin bajar, también con imagen. Al escribir, con el teclado abierto, se ve la casilla.
6. **[Tú]** Aciertas: jugada a pantalla completa. Se salta con un toque; los puntos no cambian antes de la canasta.
7. **[Tú]** Fallas: la respuesta 1,5 s y el fallo 3,5 s, que no se salta. La respuesta va en una franja **debajo** de la cancha y sigue ahí durante el fallo. Se pierde la racha.
8. **[Tú]** 3 seguidas: «Mano caliente» en naranja; al fallar se quita.
9. **✔** Las 14 jugadas, forzándolas una a una: puntos de cada una (2, 3, 1) y asistencia 2 + 2.
10. **✔** Cofres: asistencia con los tres últimos y falta con los tres primeros; si no eliges, a los 7 s se abre uno. Con 1, 2 y 3 alumnos.
11. **✔** Rebote: quita 2 o 3 al que más tiene, nunca por debajo de 0. Si el primero eres tú, al segundo.
12. **✔** Robo, falta y tapón: esperan al próximo acierto del otro y ese acierto no suma; con robo, 2 puntos para quien robó. Varios pendientes: de uno en uno. Fallar no los gasta.
13. **✔** Tapones en 4 minutos: 2 o 3 en toda la clase, separados al menos 25 s (antes podían caer casi seguidos).
14. **✔** Recargar en mitad del partido: siguen puntos, racha y ataques pendientes. Recargar después de la última pregunta: «¡Final del partido!».
15. **✔** Partido con un solo alumno: sin ataques ni errores.
16. **✔** Pausa del profesor durante una pregunta, una jugada y la bocina.
17. **✔** 🎤 «Saltar» en la última pregunta: termina.
18. **✔** Sin las imágenes (red cortada): la jugada sale escrita y el partido sigue.

### Bocina
19. **[Tú]** A cero suena la bocina y sale «Sobre la bocina». Vale la pregunta que tienes delante; si estás viendo una jugada, la siguiente. Si aciertas: cronómetro, bocina, +3 y vítores.
20. **✔** Pregunta sin límite de tiempo: la última tiene 20 s.
21. **✔** El partido acaba cuando han contestado todos; a quien ha cerrado el móvil o lleva un minuto sin contestar se le esperan 10 s.

### Proyector
22. **[Tú]** Clasificación a la izquierda (nueve primeros), jugada a la derecha y avisos abajo, legible desde el fondo de la clase. Todo cabe sin bajar.
23. **[Tú]** El tapón ocupa toda la pantalla. Al final: «Faltan 3 por contestar».
24. **[Tú]** Podio con los tres primeros, el % de la clase y las tres más falladas.
25. **✔** ⋯ de cada alumno, 🏁 Terminar ya, 🔁 Repetir, «Nueva partida» y recargar la pantalla del profesor en mitad del partido y en los resultados.

### Final e informe
26. **[Tú]** En tu móvil, tu jugador (lo celebra si quedas entre los tres primeros), los puntos por un lado y lo contestado por otro.
27. **✔** El informe cuenta aciertos y fallos, no puntos: un acierto taponado es un acierto.
28. **✔** Monedas al acabar y tope de la semana, como en los demás juegos.

### Sonido y fluidez
29. **[Tú]** Vítores al anotar, «uuuh» al fallar, en la falta y en el tapón, y bocina. Que no molesten. En un iPhone, además, que suenen.
30. **[Tú]** En tu móvil, que no dé tirones: lo peor son la asistencia y el rebote.
31. **✔** «Sin animaciones» y sonido apagado. Lo que se baja: 2,5 MB la primera vez y nada en el arranque.
32. **✔** Pantallas de 360, 390, 768, 1366×768 y 1920×1080, en claro y oscuro.
33. **Estonio:** que alguien nativo lea los textos nuevos (`i18n/s46.js`).

### ▶ Solo (nuevo en la v0.46-b1.1)
33a. **[Tú]** ⋯ de un set → ▶ Solo → 🏀 Baloncesto: 2, 4 o 6 minutos, tres niveles, chica o chico y casilla «Efectos de luz». En el ordenador y en el móvil.
33b. **[Tú]** ¿Está bien puesto el nivel? Los rivales tardan según lo que tardas tú: en Medio aciertan 3 de cada 4.
33c. **✔** Dura lo elegido, última pregunta sobre la bocina, podio y clasificación, «Otra vez», «Atrás» y no escribe nada en la base. También sin `window.VDM`, como en la web.

### Deberes y 👤 Individual (nuevo en la v0.46-b2)
33d. **[Tú]** 📝 Deberes → 🏀, objetivo 5, 2 minutos, con 🔗: en tu móvil, elegir jugador, llegar al objetivo y seguir hasta el podio.
33e. **[Tú]** 👤 Individual de un set → 🏀.
33f. **✔** El reloj no empieza hasta «Empezar» · al llegar al objetivo, el partido espera · la nota cuenta aciertos, no puntos · monedas · otro partido, de cero · los deberes viejos de 🏀 se abren con el nuevo · «Libre elección» con «Sin límite», sin reloj y a 20 preguntas.

## 2. El 🏀 viejo ya no está
34. *(Ya no vale: desde la b2 está en deberes y en 👤.)*
35. **✔** Jefe 🏀 de un Mundo: se abre con ⚽. **Sin comprobar:** una liga guardada con partidos de 🏀 del viejo.
36. **✔ en partido, eliminatorias, deberes, ▶ Solo y jefe; falta la liga** · ⚽ Tanda de penaltis en partido, contra la máquina, eliminatorias, liga, deberes, ▶ Solo y jefe: igual que antes. Comparte código con el 🏀 quitado.

## 3. Arreglos 63 a 73
| Nº | Qué comprobar | Quién |
|---|---|---|
| 63 | En el móvil, al jugar deberes, la barra no tapa «✕ Terminar» ni «←» (360 y 390 de ancho) | Tú |
| 64 | 🎲 → «Elegir la respuesta»: el enunciado es la traducción; sin traducción, vacío y «incompleta». Las tres de «Adverbios de Lugar» salen ahora marcadas: corregirlas | Tú |
| 65 | En ordenador, las cuatro opciones enteras sin bajar, con imagen, en ⚽ 🏀 🎾 🏃 🛸 🧟 📰 (1366×768, 1512×786, 1600×789) | Tú, en el tuyo · ✔ las tres medidas |
| 66 | «↩ Volver a mi partida» y «← Volver» | Tú |
| 67 | «…o practica jugando» y las carpetas de 🧲, con separación | Tú |
| 68 | 📋 Tabla con una lista vieja («es (formal)», «él/ella»): dos filas, y «es» vale. También en una tabla ya guardada | Tú |
| 69 | 🔗 Deberes, «Libre elección» y «Sin límite»: ningún juego tiene reloj (tampoco 🎾 ni 🚢). Con tiempo puesto, sigue el reloj | ✔ los diez juegos |
| 70 | «Mostrar QR» en los ocho colores: título y dirección se leen | ✔ en la b2 (en la b1 no hacía efecto) |
| 71 | a) En las cajas, «al azar» en su línea · b) en el proyector de ⚽, cada uno con su ropa desde el principio · c) las flechas ⬆⬇ no tapan «Mandar deberes» | Tú, a y c · ✔ b |
| 72 | Tienda: comprarlo todo cuesta 950, se repartan como se repartan los puntos. Lo ya comprado sigue. «Te queda 1» | ✔ |
| 73 | Con tu cuenta de alumno abierta, entrar por el QR de la sala: el nombre sale puesto y se puede cambiar | Tú |

## 4. Otros juegos
**🎾 Tenis:** *(lo añade su conversación)*

**⚽ Fútbol:** *(lo añade su conversación)*

## 5. Pruebas automáticas (para Claude)
**✔ Hecho. Cambiaron porque el 🏀 viejo ya no existe:** `test-45-demo.py` (líneas 8, 75, 76, 86, 208–213, 233 y 235), `test-45b2-demo.py` (166 y 192), `test-motor.js` (D5: 🗣 Voz ya vale en 🏀), `test-8c-demo.py` (74 y 127), `test-9-demo.py` (315). Los que cuentan 11 juegos en «Elige el juego» siguen igual.

**Cambian por los arreglos:** `test-menores-demo.py` (40: «Rejoin my game»), y las que miren el texto de «Libre elección» o el precio de la tienda.

**✔ `test-46-demo.py`**, con el 🏀 en clase, sin imágenes, en ▶ Solo, en deberes y en 👤. **Faltan**, una por arreglo (63 a 73), que fallen con la v0.45-b2.2.

**Por limpiar cuando esté el fútbol nuevo:** la rama `bas` de `js/rondas.js` (ya no la usa nadie).
