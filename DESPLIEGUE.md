# VD Manager · Despliegue (v0.39-b1.1 · GitHub Pages + app instalable + pruebas en GitHub)

> **v0.39-b1.1 = parche de la b1 tras probarla en la pizarra** (§2.45): pareja mal unida **se queda unida en rojo** (se separa con la cinta) · «Corrección: al momento / ✔ al final» y aparte «☐ Ocultar parejas correctas» · editor como LearningApps: cada tarjeta es **Texto · Imagen · Texto para leer · Audio · Vídeo** (+ 💡 Sugerencia) · vídeo de YouTube, Vimeo o .mp4 con corte desde–hasta · importar de Flashcards: palabra en **español** y pareja = **su imagen** si el set tiene. Sin reglas nuevas. Pie «v0.39-b1.1». Prueba en el aula: paso 18 (con lo nuevo).
>
> **v0.39-b1 = zip de seguridad de la 14F-1** (🧲 Actividades de clase: pestaña, motor del tablero, Relaciona, Clasifica, Ordena y Memory, editor, jugar a pantalla completa con turnos y equipos, 👤 Individual, actividad ↔ set). **Publicada el 14/12 por Alejandro** (como zip de seguridad no estaba previsto; se queda, como la b1); el siguiente despliegue es la **v0.39** al terminar la 14F (14F-1 + 14F-2 + 14F-3). **Sin reglas nuevas.** El pie diría «v0.39-b1» con su sello y «🧪 prueba». Prueba en el aula: paso 18.
>
> **v0.38 = cierre de la 14D (bloques 1–3: 3A-0 + 3A), publicada el 14/12/2026** (sello `ad74be9`; ver el registro al final). **Sin reglas nuevas** respecto a la v0.38-b2.1 publicada (si ya están las de la b2.1, solo la web; si no, reglas primero). El pie debe decir «v0.38 · {sello}» **sin «🧪 prueba»** (el sello: primera línea de `pruebas/resultados/ci-rapidas-0.38.txt`). Lo nuevo del 3A: **🧩 plantillas que leen sets** (fila «🧩 Plantillas» en ▶ Jugar de un set y ▶ 🧩 en Flashcards; se juegan en memoria, sin copiar nada; «Palabras de un set» al crear una plantilla), **👤 Individual de los sets manuales** (enlace/QR de práctica libre, retirable; copia en `pub/fc`, ruta que ya existía), **vídeo de la sala** (espera en bucle sin subtítulos; actividad con pausa en cada pregunta, sin subtítulos ni 💬) y la pieza común `js/leerset.js`. Completas en verde.
>
> **v0.38-b3 = zip de seguridad del bloque 3A-0** (14D · bloque 3; **no se publica**: lo publicado sigue siendo la v0.38-b2.1; el siguiente despliegue es la **v0.38**, al terminar el 3A, con las completas en verde): ⌨ Respuesta (escribir libre, como el «Typing Answer» de Blooket), 🔘 «Elección múltiple», imágenes elegidas a mano en las respuestas (Elección múltiple, Intrusa), en los dos lados de Relaciona y en Clasifica, idiomas al importar desde Flashcards («Palabra en / Pareja en») e idioma del set y de cada pregunta, tiempo libre (3–600 s). **Sin reglas nuevas.** El pie diría «v0.38-b3 · {sello} · 🧪 prueba».
>
> **v0.38-b2.1 = parche de la b2** (sello **a9b152e**: el pie debe decir «v0.38-b2.1 · a9b152e · 🧪 prueba»): subtítulos de YouTube/Vimeo apagados con 💬 para elegir, y la auditoría de la b2 (AUD-027 registro, AUD-028 aviso de recargar, AUD-030 licencia del QR, **AUD-031 reglas: el jugador solo lleva sus campos**, AUD-032 el viento respeta el mínimo, AUD-033 «Dejar entrar» avisa si falla). **Cambia las reglas → reglas primero y web en la misma sesión.** La web publicada es la **v0.38-b2** (con sus reglas; ver el registro al final). La v0.38 definitiva no se publica sin las pruebas completas en verde.

La web es estática y Firebase (datos, salas, deberes, Historia) no cambia de sitio. Desde la v0.32 el sitio principal es **GitHub Pages**; Netlify se queda mientras haya enlaces y QR repartidos con su dirección.
**Regla de siempre:** con cada zip nuevo, primero las reglas y después la web. La versión que debe salir abajo a la izquierda está en el título de este archivo.

## 0. Reglas de Firebase (con cada versión que las cambie)
1. Firebase Console → proyecto **vd-manager** → Realtime Database → **Reglas**.
2. Borrar todo, pegar el contenido de `database.rules.json` → **Publicar**.

| Versión | Rutas nuevas o cambiadas | Si no se publican… |
|---|---|---|
| 0.27 (12C) | `story`, `storyimg`, `storyl`, `stp` | los alumnos no ven la Historia ni guardan progreso |
| 0.28 (12D) | `storyrk`; XP, monedas y racha validadas | la clasificación no se guarda |
| 0.29 (12E) | `strep` | los informes de progreso no llegan |
| 0.30 (12F) | `students/…/nick`, `nickLock`, `blk`; `nban`; reinicio por historia | el apodo y el reinicio fallan |
| 0.31 (12.1) | bloqueo en deberes, avatar y álbum · palabrotas en el apodo · salas privadas | bloqueados con deberes; salas abiertas |
| 0.32 (PWA) | — (sin cambios) | — |
| 0.33 (13.0) | borrar alumno entero (`hwres`/`hwans` de un alumno, `uidmap`, `pub/res`, `students/…/au`) · respuestas de deberes sin veredicto (`hwans` exige `a`, no admite `ok`) · apodos: palabras en ruso | el borrado del alumno falla entero («no se ha borrado nada») y los deberes no guardan respuestas |
| 0.34 (14.0) | apodos: regla afinada (AUD-008: computadora, disputa, diputado, Shitake o Nazir ya valen; hijoputa, nazis… siguen bloqueados). Los sets nuevos (`teachers/{t}/sets`, `setq`, `setx`, `setfolders`, `mig14`, `bak`) van dentro de la cuenta del profesor: no necesitan reglas nuevas | esos apodos los sigue rechazando el servidor (la app ya los acepta: el alumno vería un error al guardar) |
| 0.35 (14A) | — (sin cambios: las flashcards siguen en `teachers/{t}/vlib`; `desc` y `vis` son campos nuevos del set) | — |
| 0.36 (14B) | — (sin cambios: los sets nuevos y la papelera siguen dentro de `teachers/{t}`) | — |
| 0.37 (14C) | — (sin cambios: las preguntas siguen en `teachers/{t}/setq`; los audios grabados, en `teachers/{t}/auds` y `auddata`) | — |
| 0.37.1 (parche) | — (sin cambios: arreglos del editor del set y respuestas con género) | — |
| 0.38 (14D) | los alumnos oyen los audios grabados: `rooms/{pin}/gaud` (copia en la sala, como `gimg`) · `hwaud/{id}` (copia en los deberes, como `hwimg`) · `teachers/{t}/auddata` (lectura para sus alumnos con cuenta, como `imgdata`). *(Bloque 1, publicadas el 10/12 con la web b1)* · **bloque 2:** «unirse tarde» apagado también en el servidor (AUD-026): con la partida empezada, `rooms/{pin}/players/{uid}` solo se crea si el profe ha dejado entrar (`game/inP/{uid}`); quien llega tarde escribe en `rooms/{pin}/wait/{uid}` y puede leer `game/st`, `game/late`, `game/mod` y su `game/inP/{uid}` | sin las del bloque 1: los alumnos no oyen los audios grabados (sale la voz automática) · **las del bloque 2 y la web b1 no casan:** con «unirse tarde» apagado, quien llega tarde vería un error → reglas y web de la b2 en la misma sesión (reglas primero) · **b2.1 (AUD-031):** `players/{uid}` solo admite `name`, `av`, `joinedAt`, `lc` (código de liga) y `rej` (lo pone el profe); cualquier otra clave se rechaza · **bloque 3 (b3 y v0.38): sin reglas nuevas** (👤 Individual usa `pub/fc`, que ya admitía copias del profesor) |

## 1. GitHub Pages: la primera vez (≈ 20 min)
**a. Cuenta y programa**
1. Crear cuenta en **github.com** (correo personal o del colegio). Elegir bien el **nombre de usuario**: forma parte de la dirección (`https://USUARIO.github.io/vd-manager/`).
2. Instalar **GitHub Desktop** (desktop.github.com) y entrar con esa cuenta.

**b. Repositorio**
3. GitHub Desktop → **File → New repository** → Name: `vd-manager` → Local path: una carpeta tuya (p. ej. `Documentos\GitHub`) → **Create repository**.
4. Abrir esa carpeta (**Repository → Show in Explorer/Finder**) y copiar dentro **el contenido** de la carpeta `vdmanager` del zip (que `index.html` quede suelto, no dentro de otra carpeta). Incluir el archivo oculto `.nojekyll`.
5. En GitHub Desktop: abajo a la izquierda, Summary: `v0.32` → **Commit to main** → arriba **Publish repository** → **quitar** la marca «Keep this code private» → Publish.
   - Tiene que ser **público**: GitHub Pages gratis solo funciona con repositorios públicos. Se verá el código, no los datos (los datos están en Firebase, protegidos por las reglas). La clave de Firebase que va en `index.html` es pública por diseño.

**c. Activar la web**
6. github.com → tu repositorio `vd-manager` → **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main` / `/ (root)` → **Save**. En 1–2 minutos aparece arriba: «Your site is live at `https://USUARIO.github.io/vd-manager/`».

**d. Autorizar el dominio en Firebase (si no, «Soy profesor» no funciona)**
7. Firebase Console → **Authentication → Settings → Authorized domains → Add domain** → `USUARIO.github.io` → Add.

**e. Comprobar**
8. Abrir `https://USUARIO.github.io/vd-manager/` → abajo a la izquierda **la versión publicada** (hoy **«v0.38-b2.1»** con «🧪 prueba»; tras publicar la **v0.38**: **«v0.38»** con su sello, ya sin «🧪 prueba») → «Soy profesor» → entrar con Google.

## 2. Actualizar con cada zip nuevo (≈ 2 min)
1. (Si el zip trae reglas nuevas: paso 0.)
2. Descomprimir el zip → copiar **el contenido** de `vdmanager` encima de la carpeta del repositorio (reemplazar todo).
3. GitHub Desktop: verás la lista de archivos cambiados → Summary: `v0.xx` → **Commit to main** → **Push origin**.
4. Esperar 1–2 minutos → abrir la web → F5 → comprobar la versión **y el sello** del pie («v0.38-b2 · a1b2c3d»): debe ser el que pone el zip (`pruebas/resultados/ci-rapidas-….txt`, primera línea) y el del resumen de GitHub Actions.
5. **Anotar la publicación** en el registro (final de este archivo): fecha, versión, sello, ✔ de GitHub Actions y si se publicaron reglas. Después, el mismo estado en `fase14.md` y `auditoria-estado.md`. Si un móvil con la app instalada aún enseña la anterior, sale el aviso «🔄 Hay una versión nueva → Actualizar» (o cerrar y abrir la app).
- Ventaja frente a Netlify: **sin créditos ni límites de despliegues**, y GitHub guarda cada versión (si algo falla, se puede volver atrás: GitHub Desktop → History → botón derecho → *Revert changes in commit*).

## 2b. Pruebas automáticas en GitHub (desde la v0.33)
- Vienen dentro de `vdmanager`: la carpeta **`pruebas/`** y la carpeta **`.github/workflows/`** (archivo `pruebas.yml`). Con la rutina de siempre (copiar **todo** el contenido de `vdmanager`, también las carpetas que empiezan por punto) se suben solas. No hay que activar nada: en repositorios públicos GitHub Actions es gratis.
- **En cada push** se lanzan las rápidas (unos minutos): sintaxis, JSON, versión, reglas de Firebase, filtro de apodos, motores de Tenis y Flota, y pruebas de navegador en modo demo de lo último.
- **Dónde se ve:** github.com → tu repositorio → junto al último commit sale 🟡 (en marcha), ✔ verde o ❌ rojo. Pestaña **Actions** → «Pruebas» → la ejecución → resumen con cada prueba. Si falla, GitHub te manda un correo.
- **Completas** (todas las fases, con partidas de verdad; tardan bastante): pestaña **Actions** → «Pruebas» → **Run workflow** → «completas». También se lanzan solas cada domingo.
- La web publicada no cambia: `pruebas/` también queda en el sitio, pero no la usa nadie (el repositorio ya es público).
- **Sello (desde la v0.38-b2, AUD-025):** cada zip lleva un sello de 7 caracteres calculado con los archivos que sirve la app (la lista de `sw.js` + las reglas; sin `pruebas/`, `.github/` ni este archivo). Sale en el pie de la web, en Ajustes → Idioma → Versión, en la primera línea de `pruebas/resultados/ci-*.txt` y en el resumen de cada ejecución de GitHub Actions (junto con el commit). Si los tres coinciden, la web publicada es exactamente la del zip y la que pasó las pruebas. Si alguien cambia un archivo sin volver a preparar el zip, la prueba «Estático» falla (V4). Las versiones de bloque (`-b1`, `-b2`…) llevan además «🧪 prueba» en el pie.
- **Resultados dentro del zip:** `pruebas/resultados/ci-rapidas-{versión}.txt` = la salida completa de `RESULTADOS=1 bash pruebas/ci.sh rapidas` antes de entregar (con la versión de Chromium y el sello), para que se pueda revisar sin ejecutar nada.
- En Windows, si no ves `.github` al copiar: Explorador → Vista → Mostrar → Elementos ocultos.
- **Desde la v0.34 (AUD-017)** todo va con versiones fijas: `pruebas/requirements.txt`, `pruebas/package-lock.json` y `pruebas/preparar.sh` (instala Python, Chromium y npm; GitHub Actions lo usa). En tu ordenador: `bash pruebas/preparar.sh` una vez y luego `bash pruebas/ci.sh rapidas`. Si falta Chromium, `ci.sh` lo dice claro y las pruebas en navegador cuentan como ❌ (no se dan por buenas).

## 3. La app en el móvil y en el ordenador (PWA)
- **Android / Chrome / Edge:** en la portada sale **«📲 Instalar la app»** (o menú ⋮ → *Instalar aplicación*). En el ordenador, icono 📲 en la barra de direcciones.
- **iPhone / iPad:** abrir la web en **Safari** → Compartir (□↑) → **Añadir a pantalla de inicio**.
- También en: profesor → ⚙ Ajustes → Preferencias · alumno → «Mi perfil».
- Es la misma web: mismos datos, mismos enlaces, se actualiza sola. Desde la v0.33 se guarda **entera** al instalarla: sin conexión abre al momento y enseña «📴 Sin conexión» (qué funciona y qué no); en cuanto vuelve internet se abre sola. Para jugar y guardar hace falta internet (Firebase). Si se cae la conexión mientras se usa, sale un aviso arriba: lo hecho se guarda al volver, si no se cierra la app.
- **Instalarla desde la dirección de GitHub.** Una app instalada desde Netlify es otra app distinta.

## 4. Netlify y los enlaces antiguos
- Los enlaces y QR ya repartidos (`…netlify.app/?pin=…`, `?hw=…`, `?fc=…`, `?alta=…`) siguen funcionando **mientras Netlify siga publicado**; los nuevos que generes desde GitHub llevarán la dirección de GitHub.
- Recomendación: dejar Netlify con la v0.31 sin tocarlo (no gasta créditos si no despliegas) hasta que caduquen los enlaces antiguos; después, borrarlo.

## 2c. La primera vez con la v0.34 (Fase 14.0: Flashcards · Sets · Favoritos)
- Al entrar como profesor, la app pasa **sola** tus Actividades y Ejercicios al formato nuevo de sets: primero guarda una **copia de seguridad** (solo texto) en tu cuenta, copia todo con los **mismos ids** y lo **comprueba ficha a ficha**. Si algo no cuadra, no se queda a medias: sigues con el formato anterior y se reintenta al volver a abrir. Lo antiguo **no se borra**.
- Sale un aviso en 🎮 Sets con «💾 Descargar copia» y «↩ Deshacer». En **Ajustes → Copia de seguridad → Sets (formato nuevo)**: estado, copias descargables, ↩ Deshacer (vuelve el menú de la v0.33 con lo que hayas cambiado) y 🔁 volver al formato nuevo.
- **Hazlo primero en el ordenador**, con la v0.34 ya publicada. Si un móvil todavía tiene la v0.33 en caché y cambia algo, al abrir la v0.34 se detecta y se pasa (lo creado o cambiado después).
- Enlaces y QR ya repartidos (`?fc=`, `?hw=`, `?pin=`) siguen funcionando: abren copias publicadas que no dependen de esto.

## Comprobación tras desplegar (10 minutos, con un móvil de alumno)
1. **Profesor:** entrar; ver 🃏 Flashcards, 🎮 Sets (una sola lista con el filtro Todos · Sets · Plantillas), 🎬 Vídeos (con la pestaña 🔗 Enlaces), 📡 Partidas (con 💾 Guardadas), ⭐ Favoritos, 🗺 Historia y el pie de la versión. Que estén todas tus actividades (🎮 Sets), ejercicios (🧩 Plantillas) y sets de vocabulario (🃏 Flashcards).
2. **Sala de juego:** abrir sala → en el móvil, entrar con el PIN y un apodo → partida corta → que el móvil vea preguntas y puntos → terminar. Expulsar a un alumno de prueba: debe ver «expulsado».
3. **Historia:** publicar una historia, abrir un mundo para un grupo → alumno con perfil: jugar una lección (⭐, XP) → 📤 informe → profesor: 📊 Estadísticas → 📥 Informes («coincide»).
4. **Gestión:** Clase → Alumnos → ⋯ → ⛔ Bloquear a un alumno de prueba → en su móvil: aviso y sin deberes → desbloquear.
5. **App:** en el móvil, «📲 Instalar la app» → abrirla desde el icono → entrar. Después, **modo avión** → cerrar y abrir la app → debe salir «📴 Sin conexión» (no una página de error).
6. **13.0 · deberes:** abrir unos deberes con resultados → columnas «% aciertos», «Tiempo», «Nota»; ✏ poner una nota a mano.
7. **13.0 · imágenes:** Ajustes → Imágenes → subir una foto apaisada → «Original» (no se corta) → ✂ Encuadre → probar «Cuadrado» + «Rellenar» y arrastrar.
8. **13.0 · borrar alumno (cuenta de prueba):** Clase → Alumnos → ⋯ → Borrar → leer «qué se borra» (la cuenta de acceso queda «pendiente») → Borrar todo. En GitHub: ✔ verde en el commit.
9. **14.0 · sets:** ▶ Jugar con un set migrado · 📝 unos deberes desde él · ☆ en un set → aparece en ⭐ Favoritos · un enlace o QR antiguo sigue abriendo en el móvil.
10. **14.0 · imágenes:** en una ficha, «Quitar imagen» → sale 🚫 → recargar: sigue sin imagen; «↺ Volver a la automática» la recupera. «🗑 Borrar imagen» (con una de prueba): avisa de en cuántas fichas está → Ajustes → Papelera → recuperar → vuelve a esas fichas.

11. **14A · flashcards:** 🃏 Flashcards → «＋ Nuevas flashcards» → se abre el editor sin ventana → título, idiomas, 5 palabras con Tab y Ctrl+Enter → «Guardado» → volver y abrirlo: está igual. «📋 Pegar lista» con unas líneas de Excel. «🖼 Imágenes → palabras» con 2 fotos llamadas como la palabra.

12. **14B · sets:** 🎮 Sets → «+ Nuevo set» → «📋 Pegar o importar», tipo «🗂 Clasifica», pegar «TENER: fiebre, frío…» y «ESTAR: cansado…» → «Crear con N preguntas» → la tarjeta dice «N preguntas». En otra, pegar un JSON con una coma de menos → aviso con la línea. ⋯ de un set: Copiar, Fusionar, Mover; 🗑 → Ajustes → Papelera → recuperar. «Atrás» del móvil vuelve a la pantalla anterior.

13. **14C · editor del set:** ✏ en un set → se abre el editor nuevo (columna izquierda + lista). «➕ Añadir pregunta» → probar varios tipos (Elegir, Rellena el hueco, Ordena la frase, Relaciona, Ahorcado…) con **👁 Vista previa**: contestar bien → ✔ y mal → ✘ → Guardar. 🎙 **Grabado**: grabar 3 segundos (el navegador pide el micrófono) → ▶ Escuchar → Guardar. 🃏 «Desde Flashcards» en una pregunta. ⏱ «Tiempo para todas». Importar de Flashcards, de una lista y de otro set. En el móvil: la ventana ocupa la pantalla y «Atrás» la cierra.
14. **14C · compartir y exportar:** ⋯ → 🔗 Compartir → con otra cuenta de profesor (o la tuya), ⋯ de la lista → «Importar» con el código → el set llega con todos sus tipos. ⬇ Exportar → CSV → importarlo: mismas preguntas. ⋯ → 🖥 Pizarra → «🆕 Tipos nuevos del set» → una partida corta en la pizarra.

15. **14D · jugar (bloque 1):** ▶ Jugar en un set con varios tipos → «Elige el juego»: cada ficha dice qué tipos usa (Tenis y Flota avisan) y abajo «Sin móviles» con 🖥 Pizarra → 🎯 Classic → Ajustes (modalidad, cómo termina, orden, tiempo, mostrar si acierta, unirse tarde) → ▶ → en dos móviles: preguntas de tipos nuevos, el audio grabado se oye, ×2 y 👑 dan más puntos. En la pantalla del profesor: ⏸ (los móviles se tapan), ⚙ (tiempo, troleo, mostrar si acierta, alumnos con ⋯), 🎭 (interferencia al líder). ⋯ → «Sacar de la sala» (el alumno vuelve con «↩ Volver a entrar») y «Expulsar» (no puede volver). Repetir con 🎡 Ruleta: tras un acierto gira la ruleta. 📝 Asignar el set como deberes → el alumno con perfil los hace (oye el audio) → el profesor ve el % corregido con la clave (📱 solo en la voz marcada a mano).

16. **14D · jugar (bloque 2):** pie con versión, sello y «🧪 prueba» (el mismo sello en Ajustes → Idioma → Versión) · sala de un juego: el QR ya está junto al PIN → ⤢ Ampliar (QR grande y la lista de quién entra con ▶ Empezar a la vista) → ⤡ · Classic con «unirse tarde» apagado: un móvil que entra con la partida empezada se queda en la sala de espera → ⚙ › Alumnos → ✅ Dejar entrar · ✏ de un set con una pregunta 🗣 Voz: la fila dice «🎾🚢 ✕» · 🎾 Tenis Partido contra la máquina en un móvil: golpes de tipos nuevos (Relaciona, Ordena, Hueco…), ⏸ (se tapa y la máquina espera) y 🎭 🌬 Viento · 🚢 Flota contra la máquina: 🎭 🌫 Niebla · 🖥 Pizarra en Equipos con una pregunta ×2 o 👑 · 📝 deberes de Tenis en un móvil de alumno con cuenta.

17. **14D · bloque 3 (v0.38):** pie «v0.38 · sello» **sin «🧪 prueba»** · ✏ en un set → «➕ Añadir pregunta» → **⌨ Respuesta** con una imagen y el enunciado vacío, dos respuestas («= Es exactamente» y «↔ Contiene») → 👁 vista previa ✔/✘ · 🔘 Elección múltiple con 🖼 en las respuestas · 🔗 Relaciona con imágenes en los dos lados · ✏ Info → idioma del set · ⏱ casilla libre (7 s) · **▶ Jugar → abajo «🧩 Plantillas»**: cambiar «Pareja en» a 🖼 → 🔗 Une las parejas se juega con las imágenes del set; abrir «N plantillas no se pueden jugar… por qué» · **🃏 Flashcards** → clic derecho en un set → «▶ 🧩 Jugar con una plantilla» → 🧠 Parejas (no se crea nada en Sets) · ➕ Crear set → 🧩 Plantilla → 🔗 Une → «📥 Palabras de un set» → Tomar → Crear · **⋯ de un set manual → 👤 Individual** → Crear el enlace → abrirlo en un móvil (QR) → Empezar → contestar unas preguntas (no se guarda nada) → ↻ Actualizar · 🗑 Retirar → el enlace ya no abre · **🎬 Vídeos en directo con un vídeo de YouTube y otro de Vimeo** (no hay prueba automática con ellos): en la sala de espera el vídeo se repite solo, sin subtítulos y sin parar en las preguntas; no hay botón 💬; ▶ Empezar → vuelve al principio y para en cada pregunta, sin subtítulos.

Si algo falla, anotar qué paso, en qué dispositivo y el mensaje (si lo hay).
18. **14F-1 · 🧲 Actividades de clase (v0.39-b1, en el ordenador del aula y la pizarra digital):** pie «v0.39-b1» · menú 🃏 Flashcards · **🧲 Actividades de clase** · 🎮 Sets · ➕ Nueva actividad → 🔗 Relaciona → título → «Importar de 🃏 Flashcards» (Pareja en 🖼) → ▶ Jugar: pantalla completa; **en la pizarra, arrastrar con el dedo** una palabra sobre su imagen (se va en verde con sonido; una mal se queda unida en rojo: se separa tocando la cinta ✂) · **b1.1:** editor con Texto · Imagen · Texto para leer · Audio (grabar o subir) · Vídeo (pegar un enlace de YouTube y poner «Tiempo» desde–hasta; en la pizarra, tocar la tarjeta lo reproduce en grande) · «☐ Ocultar parejas correctas» desmarcada: las parejas bien quedan en verde · 🔀 · ↺ · ⚙ tamaño S/M/L, «¿quién sale?» con un grupo de Clase y 2 equipos (+1 / −1) · 🗂 Clasifica de una en una con 3 grupos · 🔢 Ordena · 🃏 Memory con voz estonia en un lado (comprobar que la pizarra suena) · **legible a 3–4 m** · 👤 Individual: QR en un móvil, se juega y no se guarda nada · ⋯ de un set → «🧲 Crear actividad de clase» · ▶ Jugar de un set → fila 🧲.

## Registro de publicaciones (desde el 10/12/2026, AUD-025)
Una línea por cada vez que se sube algo a GitHub Pages (AUD-027: fecha, versión, sello, **commit completo**, **SHA-256 del zip** —`sha256sum` o `certutil -hashfile zip SHA256`—, enlace a la ejecución de Actions y reglas). **Sello:** el del pie de la web (desde la v0.38-b2; antes, calculado después con `python3 pruebas/sello.py` sobre el zip). **Commit y ✔:** en github.com → Actions → la ejecución de ese push (el resumen dice versión, sello y commit). Tras cada línea nueva, el mismo estado en `fase14.md` y `auditoria-estado.md`.

| Fecha | Versión | Sello | Commit (completo) | SHA-256 del zip | ✔ GitHub Actions (enlace) | Reglas publicadas | Notas |
|---|---|---|---|---|---|---|---|
| 10/12/2026 | 0.38-b1 | 605d2aa *(calculado después sobre el zip b1)* | — | — | pendiente de comprobar | **sí** (las de la v0.38-b1: `auddata`, `gaud`, `hwaud`) | Se subió antes de lo previsto (se había documentado «sin desplegar»); se queda (D7, 10/12). Sin sello en el pie (llega con la b2) |
| ≤ 13/12/2026 | 0.38-b2 | 0af4adb | *pendiente de anotar (GitHub Desktop → History)* | 32a28196bba4e77a36d28affff7d10dbf593853a6f141ceeaf0ae8592fbbc717 | pendiente de anotar | **sí** (las de la b2: `wait/`, condición de `players`) | Comprobado por la auditoría del 13/12 en la portada («v0.38-b2 · 0af4adb · 🧪 prueba»). Las pruebas del zip dicen «commit sin git» porque se pasan en desarrollo antes de subir: el enlace zip ↔ commit es el sello |
| 13–14/12/2026 | 0.38-b2.1 | a9b152e | *pendiente de anotar* | *pendiente de anotar* | pendiente de anotar | **sí** (AUD-031: campos del jugador) | Base del bloque 3. Fila añadida el 14/12 (faltaba en el registro) |
| 14/12/2026 | 0.38 | ad74be9 | *pendiente de anotar* | 4f54870d86af6e06a5afa1639e22f45f5acacda8a2b07c97014975c82ee08048 | pendiente de anotar | **no hace falta** (sin reglas nuevas desde la b2.1) | Cierre de la 14D (bloque 3: 3A-0 + 3A). Pie: «v0.38 · ad74be9», sin «🧪 prueba». Rápidas y completas en `pruebas/resultados/`. SHA-256 comprobado sobre el zip publicado. Prueba real (paso 17, con YouTube y Vimeo): pendiente |
| 15/12/2026 | 0.39-b1.1 | bc6edc2 | *pendiente de anotar* | *el del zip, en `fase14.md` §4n2* | pendiente de anotar | **no hace falta** (sin reglas nuevas) | Parche de la b1 tras la prueba en la pizarra (§2.45): rojo que no se suelta, «Ocultar parejas correctas» aparte, editor LearningApps (5 tipos de tarjeta + 💡), vídeo con corte, importar ES + imagen. Rápidas en `pruebas/resultados/`; completas sin pasar (antes de la v0.39) |
| 14/12/2026 | 0.39-b1 | 623e976 | *pendiente de anotar* | 7fd3f5ea9bf5f69810929f3e7e32ab178742c6d6b3b6cbe2e1c464711ee14b65 | pendiente de anotar | **no hace falta** (sin reglas nuevas desde la b2.1) | Zip de seguridad del 14F-1 (🧲 Actividades de clase), **publicado por Alejandro** aunque no estaba previsto (como la b1). Pie: «v0.39-b1 · 623e976 · 🧪 prueba». Rápidas 33 ✔ en `pruebas/resultados/`; **completas sin pasar** (se pasan antes de la v0.39). Prueba en el aula: paso 18 |
