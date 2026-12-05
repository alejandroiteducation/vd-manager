# VD Manager · Despliegue (v0.32-PWA · GitHub Pages + app instalable)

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
8. Abrir `https://USUARIO.github.io/vd-manager/` → abajo a la izquierda **«v0.32-PWA»** → «Soy profesor» → entrar con Google.

## 2. Actualizar con cada zip nuevo (≈ 2 min)
1. (Si el zip trae reglas nuevas: paso 0.)
2. Descomprimir el zip → copiar **el contenido** de `vdmanager` encima de la carpeta del repositorio (reemplazar todo).
3. GitHub Desktop: verás la lista de archivos cambiados → Summary: `v0.xx` → **Commit to main** → **Push origin**.
4. Esperar 1–2 minutos → abrir la web → F5 → comprobar la versión. Si un móvil con la app instalada aún enseña la anterior, sale el aviso «🔄 Hay una versión nueva → Actualizar» (o cerrar y abrir la app).
- Ventaja frente a Netlify: **sin créditos ni límites de despliegues**, y GitHub guarda cada versión (si algo falla, se puede volver atrás: GitHub Desktop → History → botón derecho → *Revert changes in commit*).

## 3. La app en el móvil y en el ordenador (PWA)
- **Android / Chrome / Edge:** en la portada sale **«📲 Instalar la app»** (o menú ⋮ → *Instalar aplicación*). En el ordenador, icono 📲 en la barra de direcciones.
- **iPhone / iPad:** abrir la web en **Safari** → Compartir (□↑) → **Añadir a pantalla de inicio**.
- También en: profesor → ⚙ Ajustes → Preferencias · alumno → «Mi perfil».
- Es la misma web: mismos datos, mismos enlaces, se actualiza sola. Sin conexión abre la última versión guardada, pero para jugar y guardar hace falta internet (Firebase).
- **Instalarla desde la dirección de GitHub.** Una app instalada desde Netlify es otra app distinta.

## 4. Netlify y los enlaces antiguos
- Los enlaces y QR ya repartidos (`…netlify.app/?pin=…`, `?hw=…`, `?fc=…`, `?alta=…`) siguen funcionando **mientras Netlify siga publicado**; los nuevos que generes desde GitHub llevarán la dirección de GitHub.
- Recomendación: dejar Netlify con la v0.31 sin tocarlo (no gasta créditos si no despliegas) hasta que caduquen los enlaces antiguos; después, borrarlo.

## Comprobación tras desplegar (10 minutos, con un móvil de alumno)
1. **Profesor:** entrar; ver 📚 Biblioteca, 🎮 Actividades, 🎬 Vídeos, 🧩 Ejercicios, 🗺 Historia y el pie «v0.32-PWA».
2. **Sala de juego:** abrir sala → en el móvil, entrar con el PIN y un apodo → partida corta → que el móvil vea preguntas y puntos → terminar. Expulsar a un alumno de prueba: debe ver «expulsado».
3. **Historia:** publicar una historia, abrir un mundo para un grupo → alumno con perfil: jugar una lección (⭐, XP) → 📤 informe → profesor: 📊 Estadísticas → 📥 Informes («coincide»).
4. **Gestión:** Clase → Alumnos → ⋯ → ⛔ Bloquear a un alumno de prueba → en su móvil: aviso y sin deberes → desbloquear.
5. **App:** en el móvil, «📲 Instalar la app» → abrirla desde el icono → entrar.

Si algo falla, anotar qué paso, en qué dispositivo y el mensaje (si lo hay).
