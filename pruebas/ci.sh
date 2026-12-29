#!/usr/bin/env bash
# VD Manager · pruebas automáticas (GitHub Actions o en local).   bash pruebas/ci.sh [rapidas|completas]
# Se lanza desde la raíz del repositorio (donde está index.html). Prepara en una carpeta temporal lo que esperan las pruebas:
#   $CI/vdmanager = la app · $CI/pruebas = estas pruebas · $CI/site = copia DEMO (FIREBASE_CONFIG = null) en :8765 · $CI/real = copia tal cual en :8766
# Necesita: python3 (playwright, pillow), node, npm; ffmpeg para las de vídeo (completas). Resumen al final (y en la página de GitHub Actions).
# 14.0 (AUD-017): todo con versiones fijas → «bash pruebas/preparar.sh» lo instala (Chromium incluido). Si falta Chromium, se dice claro y
# las pruebas en navegador salen como ⏭ sin ejecutar (no se dan por buenas: ci.sh termina con error; ver abajo).
# v0.37.1 (AUD-024): el resumen separa ✔ (pasa) / ❌ (falla) / ⏭ (sin ejecutar: falta Chromium) y termina con «N ✔ · M ❌ · K ⏭».
#   Las ⏭ siguen haciendo que ci.sh termine con error (no se dan por buenas), pero ya no se cuentan como fallos de la app.
set -u
MODE="${1:-rapidas}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CI="${CI_DIR:-${RUNNER_TEMP:-/tmp}/vdm-ci}"
PY="${PYTHON:-python3}"
# 14D · bloque 2 (AUD-025): cabecera con versión, sello y commit; con RESULTADOS=1 la salida completa se guarda en pruebas/resultados/
VER="$(sed -n 's/^const APP_VERSION = "\([^"]*\)";.*/\1/p' "$ROOT/index.html" | head -n 1)"
SELLO_MSG="$("$PY" "$ROOT/pruebas/sello.py" "$ROOT" 2>&1)"; SELLO="$("$PY" -c 'import sys; sys.path.insert(0, sys.argv[1]); import sello; print(sello.calcular(sys.argv[2]))' "$ROOT/pruebas" "$ROOT" 2>/dev/null)"
COMMIT="${GITHUB_SHA:-$(git -C "$ROOT" rev-parse HEAD 2>/dev/null || echo "sin git")}"
if [ "${RESULTADOS:-}" = "1" ]; then mkdir -p "$ROOT/pruebas/resultados"; OUT="$ROOT/pruebas/resultados/ci-$MODE-$VER.txt"; exec > >(tee "$OUT") 2>&1; fi
echo "VD Manager · pruebas ($MODE) · versión $VER · sello $SELLO · commit ${COMMIT:0:7} · $(date -u '+%Y-%m-%d %H:%M UTC')"
echo "$SELLO_MSG"
rm -rf "$CI" && mkdir -p "$CI"
"$PY" - "$ROOT" "$CI" <<'PYEOF'
import os, re, shutil, sys
root, ci = sys.argv[1], sys.argv[2]
ign = shutil.ignore_patterns("pruebas", ".github", ".git", "node_modules", "__pycache__")
shutil.copytree(root, os.path.join(ci, "vdmanager"), ignore=ign)
shutil.copytree(os.path.join(root, "pruebas"), os.path.join(ci, "pruebas"), ignore=shutil.ignore_patterns("node_modules", "__pycache__"))
shutil.copytree(os.path.join(ci, "vdmanager"), os.path.join(ci, "real"))
shutil.copytree(os.path.join(ci, "vdmanager"), os.path.join(ci, "site"))
p = os.path.join(ci, "site", "index.html"); s = open(p, encoding="utf-8").read()
s2 = re.sub(r"const FIREBASE_CONFIG = \{.*?\n\};", "const FIREBASE_CONFIG = null;", s, count=1, flags=re.S)
if s2 == s: sys.exit("No encuentro FIREBASE_CONFIG en index.html")
s2 = s2.replace("<head>", "<head><script>window.VDM_NUEVO = \"g\"; window.VDM_LISTA = \"n\"; window.VDM_ESC = \"no\"</script>", 1)      # v0.41-b2: al salir de algo recién creado, «Guardar» sin preguntar (js/nuevo.js)
open(p, "w", encoding="utf-8").write(s2)
PYEOF
[ $? -eq 0 ] || exit 1
cd "$CI/pruebas"
if [ -d "$ROOT/pruebas/node_modules" ]; then cp -r "$ROOT/pruebas/node_modules" .; elif [ -f package-lock.json ]; then npm ci --no-audit --no-fund --silent >/dev/null 2>&1 || npm ci --no-audit --no-fund; else npm install --no-audit --no-fund --silent >/dev/null 2>&1 || npm install --no-audit --no-fund; fi
CHROME_MSG="$("$PY" chromium.py 2>&1)"; HAVE_CHROME=$?; echo "$CHROME_MSG"      # 14.0 (AUD-017)
for P in 8765 8766; do   # 14D·b2: si otro servidor ocupa el puerto, las pruebas mirarían otra copia de la app sin avisar
  "$PY" -c "import socket,sys; s=socket.socket(); sys.exit(0 if s.connect_ex(('127.0.0.1',$P)) else 1)" || { echo "❌ El puerto $P ya está en uso (otro servidor): ciérralo antes de pasar las pruebas"; exit 2; }
done
"$PY" -m http.server 8765 --directory "$CI/site" >/dev/null 2>&1 & S1=$!
"$PY" -m http.server 8766 --directory "$CI/real" >/dev/null 2>&1 & S2=$!
trap 'kill $S1 $S2 2>/dev/null' EXIT
sleep 1
if command -v ffmpeg >/dev/null && [ ! -f /tmp/test40.webm ]; then ffmpeg -loglevel error -f lavfi -i testsrc=duration=40:size=320x180:rate=15 -c:v libvpx -b:v 200k /tmp/test40.webm; fi
SUM="$CI/resumen.txt"; : > "$SUM"; FAILS=0; PASSES=0; SKIPS=0
run() {   # run "nombre" comando...   (SOLO="patrón" = solo las pruebas cuyo nombre lo contiene: para ir más rápido mientras se programa)
  local name="$1"; shift; local t0=$(date +%s)
  if [ -n "${SOLO:-}" ] && ! echo "$name" | grep -qE "$SOLO"; then return; fi
  echo; echo "════════ $name ════════"
  "$@" > "$CI/log.txt" 2>&1; local rc=$?
  # algunas pruebas antiguas no devuelven error: se mira también lo que escriben (FAIL, FALLO, Traceback, «n/m correctas» con n ≠ m)
  if [ $rc -eq 0 ]; then
    if grep -qE "^FAIL |^FALLO |^FALLA|Traceback \(most recent|^FALLOS: \[[^]]" "$CI/log.txt"; then rc=97; fi      # 14.0: «FALLOS: []» (7C sin fallos) ya no cuenta como fallo
    local nm=$(grep -oE "[0-9]+/[0-9]+ correctas" "$CI/log.txt" | tail -n 1)
    if [ -n "$nm" ]; then local n=${nm%%/*}; local m=${nm#*/}; m=${m%% *}; [ "$n" = "$m" ] || rc=98; fi
  fi
  tail -n 60 "$CI/log.txt"
  local last=$(grep -E "correctas|fallos" "$CI/log.txt" | tail -n 1); local dt=$(( $(date +%s) - t0 ))
  if [ $rc -eq 0 ]; then echo "✔ | $name | ${last:-ok} | ${dt} s" >> "$SUM"; PASSES=$((PASSES+1)); else echo "❌ | $name | ${last:-código $rc} | ${dt} s" >> "$SUM"; FAILS=$((FAILS+1)); grep -E "^FAIL|FALLO|Error|Traceback" "$CI/log.txt" | head -n 15 | sed 's/^/      /' >> "$SUM"; fi
}
runb() {  # prueba en navegador: sin Chromium no se ejecuta y cuenta como fallo, con el motivo
  if [ -n "${SOLO:-}" ] && ! echo "$1" | grep -qE "$SOLO"; then return; fi
  if [ $HAVE_CHROME -ne 0 ]; then echo "⏭ | $1 | sin ejecutar: falta Chromium → bash pruebas/preparar.sh | 0 s" >> "$SUM"; SKIPS=$((SKIPS+1)); echo "════════ $1: SIN CHROMIUM (⏭ sin ejecutar) ════════"; return; fi
  run "$@"
}
APP="../vdmanager"; RULES="$APP/database.rules.json"
# ---------- rápidas (en cada push) ----------
run "Estático: sintaxis, JSON, versión, enlaces, textos" "$PY" comprobar.py "$APP"
run "Reglas · base (perfiles, deberes, álbum, flota)" node con-profs.js test-rules.js "$RULES"
run "Reglas · Fase 11 (enlaces, comunidad)" node con-profs.js test-rules-11.js "$RULES"
run "Reglas · Fase 12 (Historia, salas, bloqueo)" node con-profs.js test-rules-12.js "$RULES"
run "Reglas · 13.0 (borrado completo, respuestas sin veredicto)" node con-profs.js test-rules-13.js "$RULES"
run "Reglas · 14D (audios para los alumnos; bloque 2: unirse tarde en las reglas, wait/)" node con-profs.js test-rules-14.js "$RULES"
run "Reglas · v0.39-b6 (↩ volver desde otro móvil, apodos en el servidor, avatares propios y ocultos)" node con-profs.js test-rules-b6.js "$RULES"
run "Reglas · Fase 17 (Comunidad: publicar, ver, denunciar, retirar)" node test-rules-17.js "$RULES"
run "Reglas · Fase 16 (cuentas, invitaciones, copia, biblioteca común, sugerencias)" node test-rules-16.js "$RULES"
run "Reglas · v0.46-b5 (comentarios del profesor, sin tocar las reglas)" node test-rules-b5.js "$RULES"
run "v0.46-b5 · pistas: vale la palabra entera o solo las letras que faltan" node test-pistas.js "$APP"
run "Filtro de apodos (app y reglas)" node test-apodos.js "$APP"
run "Motor del Tenis (bloque 2: preguntas del motor, troleadas, reloj efectivo)" node test-tenis.js
run "Motor de la Flota (bloque 2: troleadas en el registro)" node test-flota.js
run "14.0 · modelo único de pregunta" node test-preguntas.js "$APP"
run "14.0 · migración y adaptador de sets" node test-sets.js "$APP"
run "14A/14B · importador (JSON con líneas, pegado por tipo)" node test-importar.js "$APP"
run "14C · pieza común de preguntas (los 14 tipos + 🎲, corrección con la clave)" node test-vq.js "$APP"
run "v0.37.1/14D · respuestas con género (coherente con varias barras)" node test-genero.js "$APP"
run "14D · motor común (tipo, tiempo y puntos por pregunta; deberes con la clave)" node test-motor.js "$APP"
run "14D · 3A: pieza «leer de un set» (palabras, parejas, grupos, frases; plantillas)" node test-leerset.js "$APP"
run "14F-1/14F-2 · motor de las actividades de clase (reparto, escala, unión, corrección, turnos, equipos; 📍 zona y repetidos, 🖼 rejilla y «¿Qué es?»)" node test-tablero.js "$APP"
run "v0.39-b4 · informe de la partida (resumen, % por pregunta y colores, casillas, primer intento y ×N, ficha, Excel)" node test-informe.js "$APP"
run "v0.39-b4.1 · bolsa de preguntas (sin repetir ítem hasta acabar los demás; fallado tras otros 10)" node test-bolsa.js "$APP"
run "v0.39-b5 · catálogo de tipos y formas (grupos) y «Las tildes cuentan» en los dos motores" node test-formas.js "$APP"
run "v0.39-b6 · Escucha y elige (todas o ninguna en imagen, 90 % palabras) y repeticiones (ítem = palabra, distancias por tamaño, lista común)" node test-b6.js "$APP"
run "Fase 15 · proveedor MyMemory, caché y clave local" node test-traduccion.js "$APP"
run "v0.40-b5 · diccionario es·en·et·ru: dos sentidos, tildes, ¿Querías decir…?, filtro" node test-diccionario.js "$APP"
run "v0.40-b6 · frases: TartuNLP y MyMemory con respaldo, qué se traduce, chivatos, et/en/ru en la pregunta y el importador" node test-frases.js "$APP"
run "v0.43-b1 · 18A Historia, núcleo: conversión comparada con el código de la v0.42, claves del repaso, qué se abre, sellos, deberes, banco «hasta aquí», duplicados, JSON y teoría" node test-18a-core.js
run "Fase 19 · motores: penaltis, baloncesto, atletismo, defensa y El mercado (equilibrio de las destrezas, mismo partido en todas partes, titulares)" node test-rondas.js
run "v0.46-b3 · ⚽ Fútbol sin pantalla: sorteo 80/20, puntos, robos, tarjetas, VAR, protesta y remontada" node test-futbol.js "$APP"
run "v0.45-b2 · 📋 Tabla sin pantalla (datos, corrección, listas de verbos, Excel) y robos de El mercado" node test-tabla.js "$APP"
run "v0.44 · núcleo: verbos (12 pronombres, traducir números y formas, regulares conocidos, pronombre omitible, con se, como gustar), escenarios, objetos por nombre, JSON con esc/obj/frases, textos en los cuatro idiomas y contraste de los ocho temas" node test-44-core.js "$APP"
run "v0.43-b2 · Historia, núcleo: campos nuevos (esc, help, alt, no, pt), clave del repaso, tildes, jefes por tramos (2000 partidas simuladas por modo y acierto), recuadros, 📖 Ver la regla y 🔁 Actualizar desde un JSON" node test-43b2-core.js
runb "v0.44 · interfaz: medidas de cada pantalla (360 a 1920 px), temas y animaciones, verbos, finales y escenarios (escritorio + móvil)" "$PY" test-44-demo.py todo
runb "Fase 19 · juegos nuevos: ajustes, deberes, Mi jugador y tienda, en directo con y sin cuenta, jefes de Historia, práctica con enlace, 🔗 deberes sin cuenta y arreglos 40–51 y 53 (escritorio + móvil)" "$PY" test-45-demo.py all
runb "v0.45-b2 · cajas y robos en El mercado, Atletismo, Invasión y Zombis, 📋 Tabla, ▶ Solo y fallos 54 a 58 (escritorio + móvil)" "$PY" test-45b2-demo.py all
runb "v0.45-b2.2 · «← Volver» y «✕ Terminar» en todo lo que se abre con un enlace (profesor, alumno con cuenta y sin cuenta), y ninguna pregunta de tildes en los juegos (escritorio + móvil)" "$PY" test-45b22-demo.py all
runb "v0.46 · 🏀 Baloncesto: jugadas, ataques, bocina, recarga, sin imágenes, podio, ▶ Solo, deberes, «Libre elección» y 👤 contra la máquina (escritorio + móvil)" "$PY" test-46-demo.py all
runb "v0.46-b3 · ⚽ Fútbol en clase, 🎾 a pantalla entera, secuencia pregunta → respuesta → jugada en todos los juegos, dirigidos, finales en dos pantallas y deberes (escritorio + móvil)" "$PY" test-47-demo.py all
runb "v0.46-b5 · final con «Respuestas» (la barra de cada alumno partida), comentario del profesor que llega al alumno, ventana del alumno con descargar y borrar, partidos (escritorio + móvil)" "$PY" test-49-demo.py all
runb "v0.46-b5.1 · con pista, en amarillo (clase, partidos y deberes), y fallos 92 a 95: la ventana del comentario se cierra sola, nadie gana con 0 puntos, singulares" "$PY" test-50-demo.py all
runb "v0.46-b4 · piel y pelo a elegir, Relaciona, penaltis que aprenden, 🏀 nítido y sin balones parados, ✔/✘ en la jugada y final como Blooket y Formative (escritorio + móvil)" "$PY" test-48-demo.py all
runb "v0.46 · arreglos 63 a 73, 75 y 76, uno a uno" "$PY" test-arreglos46-demo.py
runb "v0.43-b2 · Historia: motor con las etapas de verdad, escribir, «También se dice», arrastrar, dos voces, sonido, globos, jefes jugados, datos por pregunta y 🔁 Actualizar con un alumno a medias; lo grabado, con las reglas de verdad (1366×768, 390×844 y 360×640)" "$PY" test-43b2-demo.py
runb "v0.43-b1.2 · un toque en la Historia, «Ordenar por» en las nueve secciones, ✎ Corregir (n) en 🛡 y fallos 20–24; lo grabado, con las reglas de verdad (escritorio + móvil)" "$PY" test-b12-demo.py
runb "v0.43-b1.2 · importar Madrid y Granada y jugarlas enteras; lo grabado, con las reglas de verdad (escritorio + móvil)" "$PY" test-b12-historia-demo.py
runb "v0.43-b1 · 18A Historia por etapas: conversión y progreso, editor, ⧉ duplicar, 📜 teoría (profesor y alumno), lo superado, deberes, estadísticas, vidas al repetir, ‹ ›, copias y avatares; lo grabado, con las reglas de verdad (escritorio + móvil)" "$PY" test-18a-demo.py
runb "v0.42-b1.2 · ‹ › entre sets, Flashcards, actividades, vídeos, plantillas, deberes, informes, ligas y Comunidad; pregunta (para al final, duplicar), borrar con S/N y Enter, mover y duplicar fichas (escritorio + móvil)" "$PY" test-nav-demo.py
runb "v0.42-b1.2 · fallos menores: avisos, eventos, 🎭 y verdadero o falso en el idioma de cada pantalla; contadores; Traducir; textos; Tenis en la Pizarra" "$PY" test-menores-demo.py
runb "v0.42-b1 · 17 Comunidad: pregunta única, publicar, actualizar, catálogo, ver antes, copiar, ⭐ de compañeros, retirar, ⚑, 🛡 → 🌍; lo grabado, con las reglas de verdad (escritorio + móvil)" "$PY" test-17-demo.py
runb "v0.41-b4 · 16D copia sin conexión: exportar, abrir sin sesión, duplicar y crear, 🖥 Pizarra y 🧲, subir lo nuevo, restaurar, archivos dañados y la red cortada de verdad (escritorio + móvil)" "$PY" test-16d-demo.py
runb "v0.41-b4 · 16C sugerencias de los alumnos: partida, contrarreloj, partido y deberes, límite de 5, palabrotas, envío sin nombres, informe, 🛡 → 💡; lo grabado, con las reglas de verdad (escritorio + móvil)" "$PY" test-16c-demo.py
runb "v0.41-b2 · arreglos de la b1.1: imágenes sin cabecera, lo recién creado (Guardar · Descartar · Seguir), 🔊 por casilla, columnas de idiomas, búsquedas sin tildes (escritorio + móvil)" "$PY" test-16b2-demo.py
runb "v0.43-b1.1 · 🛡 revisar palabras: 📍 ir a la palabra y volver, 💡 propuesta, 👤 quién, 🕓 para luego, corregir también en lo propio, español en los dos lados, imágenes y sugerencias; lo grabado, con las reglas de verdad (escritorio + móvil)" "$PY" test-revisa-demo.py
runb "v0.41-b2 · 16B biblioteca común: palabras (diccionario, nuevas, faltas, coloquial), imágenes (repetidas, parecidas, 🔒, copiar, ⚑, retiradas), lo que ya había, sin conexión, 🛡 → 📚; lo grabado, con las reglas de verdad (escritorio + móvil)" "$PY" test-16b-demo.py
runb "v0.41-b1 · 16A cuentas: pedir acceso, en espera, sin acceso, error, invitaciones, contraseña, 🛡, 📦 Copiar todo, originales; lo grabado, con las reglas de verdad (escritorio + móvil)" "$PY" test-16a-demo.py
runb "Fase 15A · persistencia 🤖, confirmar todo, Google oculto y banco propio (escritorio + móvil)" "$PY" test-15a-demo.py
runb "v0.40-b5 · 15B banco propio, 15C diccionario, 15D menú de traducciones, 15D2 imágenes por palabras (escritorio + móvil)" "$PY" test-15b-demo.py
runb "v0.40-b6 · 15E enunciados y explicaciones en et, en y ru (set, ventana, alumno en su idioma) y 15F interfaz en inglés (escritorio + móvil)" "$PY" test-15e-demo.py
runb "14.0 · menú nuevo, migración, Favoritos, imágenes (escritorio + móvil)" "$PY" test-14-0-demo.py all
runb "14A · editor de Flashcards tipo Quizlet (escritorio + móvil)" "$PY" test-14a-demo.py all
runb "14B · Sets: lista única y Crear set (escritorio + móvil)" "$PY" test-14b-demo.py all
runb "14C · editor del set y 14 tipos (escritorio + móvil)" "$PY" test-14c-demo.py all
runb "v0.37.1 · AUD-023: fallo al guardar en el editor del set" "$PY" test-14c1-demo.py
runb "14D · bloque 1: Jugar, Classic, Ruleta, deberes, ⚙ 🎭 ⋯ (escritorio + móvil)" "$PY" test-14d1-demo.py
runb "14D · bloque 2: sello, AUD-026, QR en la sala, Tenis, Flota, Pizarra y deberes con el motor común, ⏸ 🎭, axe (escritorio + móvil)" "$PY" test-14d2-demo.py
runb "14D · bloque 3A-0: ⌨ Respuesta, imágenes a mano, idiomas y tiempo libre" "$PY" test-14d3a0-demo.py
runb "14D · bloque 3A: plantillas que leen sets (🧩), 👤 Individual de los sets manuales, vídeo de la sala" "$PY" test-14d3a-demo.py
runb "14F-1 · 🧲 Actividades de clase: pestaña, editor, jugar (Relaciona, Clasifica, Ordena, Memory), turnos, equipos, 👤 Individual, P1" "$PY" test-14f1-demo.py
runb "14F-2 · Imagen: 📍 Marcas (Etiqueta y ¿Dónde está?), 🖼 Puzle de preguntas, fondo, 👤 Individual, P1 (+ arreglo de la fila de escribir de 🎬 Vídeos)" "$PY" test-14f2-demo.py
runb "v0.39-b3 · Arreglos: 🧲 carpetas, portadas (primera imagen), NOMBRE, ver la respuesta correcta, ➕ Unirse, Fleet Hunter (foco y «Vuelvo a jugar yo»)" "$PY" test-14f-b3-demo.py
runb "v0.39-b4 · 📊 Informe y revisión de partidas: resumen, tabla alumnos × preguntas, ficha, Excel, gamesx/, Historial (escritorio + móviles)" "$PY" test-14f-b4-demo.py
runb "v0.39-b4.1 · feedback del 18/12: 🎲 casillas combinables (b5: los 6 grupos), sin repetir ítems, cofres con más robos, 👁 Jugar yo también" "$PY" test-14f-b41-demo.py
runb "v0.39-b5 · Tipos de pregunta: grupos, «Las tildes cuentan», artículo y [ ], Elección múltiple única, V/F con la palabra, 🐍 serpiente, 🗂 tablero, 👂 escucha y repite, formas del 🎲 (escritorio + móvil)" "$PY" test-14f-b5-demo.py
runb "v0.39-b6 · Partidas a prueba de clase: Escucha y elige, repeticiones (carrera, aviso), ↩ Volver (mismo y otro móvil), apodos (trozos, palabra entera / contiene), avatares propios y ocultos (escritorio + móvil)" "$PY" test-14f-b6-demo.py
runb "v0.39-b6 · anti-chivato: ninguna imagen con su palabra al lado (pieza común, 🧲, plantillas, partida)" "$PY" test-chivato-demo.py
runb "v0.39-b7 · 🎁 Pick a Box (cajas, a quién, −5 %), 🌀 Interferencias, R1–R2 relacionar, imágenes con artículo, pegar hacia abajo y completar, ‹ › en la ventana de pregunta, elegir tarjetas de Flashcards" "$PY" test-14f-b7-demo.py
runb "PWA" "$PY" test-pwa-demo.py
runb "13.0 · sin conexión" "$PY" test-13-0-offline.py
runb "13.0 · borrado del alumno y deberes" "$PY" test-13-0-demo.py all
runb "13.0 · encuadre y banderas" "$PY" test-13-0-frame.py all
runb "12.1 · consolidación" "$PY" test-12-1-demo.py all
runb "6B · partida y menús (humo)" "$PY" test-6b-demo.py
# ---------- completas (botón «Run workflow» y los domingos) ----------
if [ "$MODE" = "completas" ]; then
  for t in 7a 7b 7d 8c 10 10b 10c; do runb "Demo $t" "$PY" "test-$t-demo.py"; done
  for t in 11b 11c 11d 11e 12a 12b 12c 12d 12e 12f; do runb "Demo $t (escritorio + móvil)" "$PY" "test-$t-demo.py" all; done
  for w in setup bot pairs ref; do runb "Tenis 8A · $w" "$PY" test-8a-demo.py d "$w"; done
  runb "Tenis 8B" "$PY" test-8b-demo.py d all
  runb "Flota 9" "$PY" test-9-demo.py d all
  if "$PY" -c "import cv2" 2>/dev/null; then "$PY" qr-camara-falsa.py >/dev/null 2>&1; mkdir -p /tmp/qrt/node_modules && cp -r node_modules/jsqr /tmp/qrt/node_modules/; runb "7C · jefe y escáner QR" "$PY" test-7c-demo.py; fi
fi
TOTAL_LINE="$PASSES ✔ · $FAILS ❌ · $SKIPS ⏭"
echo; echo "════════ RESUMEN ($MODE) · versión $VER · sello $SELLO ════════"; cat "$SUM"; echo; echo "$TOTAL_LINE"
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  { echo "## VD Manager · pruebas ($MODE)"; echo; echo "**Versión** $VER · **sello** \`$SELLO\` · **commit** \`${COMMIT:0:7}\` · $CHROME_MSG"; echo; echo "| | Prueba | Resultado | Tiempo |"; echo "|---|---|---|---|";
    grep -E "^(✔|❌|⏭)" "$SUM" | sed 's/^/| /; s/$/ |/'; echo; echo "**$TOTAL_LINE**"; echo; [ $FAILS -gt 0 ] && { echo '```'; grep -vE "^(✔|❌|⏭)" "$SUM"; echo '```'; }; } >> "$GITHUB_STEP_SUMMARY"
fi
if [ $FAILS -eq 0 ] && [ $SKIPS -eq 0 ]; then echo "TODO BIEN"; elif [ $FAILS -eq 0 ]; then echo "SIN FALLOS, PERO $SKIPS SIN EJECUTAR (falta Chromium → bash pruebas/preparar.sh)"; else echo "$FAILS PRUEBAS CON FALLOS"; fi
exit $((FAILS + SKIPS))
