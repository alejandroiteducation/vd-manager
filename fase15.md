# VD Manager · Fase 15: Idiomas (plan)

*21/12/2026 · Alejandro López · Plan aprobado. Sustituye al `fase15.md` de ChatGPT (v0.40-b1/b2), que queda como base de código (§4).*

## 1. Objetivo

Ahorrar tiempo con el vocabulario en otros idiomas y llegar a todos los alumnos (español, estonio, ruso, inglés). **Uso en el cole primero**; mercado, «más adelante». Tres problemas, tres herramientas:

| Problema | Ejemplo | Herramienta |
| --- | --- | --- |
| **Vocabulario** (palabras) | set en español → et/ru/en solo | Banco propio → Sõnaveeb (Ekilex) con puentes → MyMemory 🤖 |
| **Frases** (enunciados, explicaciones, Historia) | «Elige la respuesta correcta» | Traducción automática: TartuNLP (et↔en/ru), MyMemory (es) |
| **Interfaz** (botones, menús) | Ajustes, Guardar… | Catálogos es/et/en/ru (ya existen) |

Idiomas de trabajo: **es · et · ru · en**. Fr/de/fi de Sõnaveeb solo como puentes internos.

## 2. Principios

- **Nada se guarda como bueno sin ti:** todo lo automático lleva 🤖 hasta confirmarlo; nunca se sobrescribe una celda con texto.
- **Orden fijo de consulta:** tu banco → diccionario → traducción automática.
- **Tus correcciones mandan:** se guardan en tu banco y salen primero la próxima vez.
- **Los alumnos no descargan ni consultan nada:** reciben las fichas ya traducidas.
- **Claves solo en tu navegador** (nunca en los archivos públicos ni en Firebase).

## 3. Datos comprobados de Ekilex (21/12)

- API `https://ekilex.ee/api/…`, cabecera `ekilex-api-key`, **CORS abierto**, licencia **CC BY 4.0** (citar a EKI).
- `/api/meaning/search/{palabra}` → significados con sus palabras por idioma (`est`, `eng`, `rus`, `fra`, `deu`, `fin`, `ukr`). Funciona también buscando en inglés/francés.
- **Sin español** en `koer`, `maja`, `tere`, `kool` → el español llega **por puente** (fr + en).
- Reglas de filtrado: solo dataset `eki` · `matchingWord: true` · homónimo correcto (`homonymNr` 1 salvo indicación) · **sentido con más idiomas** = el principal · primera palabra de cada idioma = la principal · quitar `<eki-stress>` del ruso (o usarlo para marcar la tónica).
- Nivel MCER por palabra en `/api/word/details/{wordId}` (`lexemeProficiencyLevelCode`).

## 4. Qué se aprovecha de ChatGPT (v0.40-b2)

**Se queda:** `js/traduccion.js` (adaptador MyMemory con límite detectado en 200 y 429, corte del lote, cancelación al cerrar) · diálogo 🌐 Traducir (origen/destino, alternativas, editar, desmarcar, deshacer, máx. 25) · banco propio por coincidencia exacta · marca 🤖 en la celda · textos ES/ET/EN/RU · `test-traduccion.js`.

**Se arregla (comprobado en navegador):**

- **🤖 no se guarda:** `saveNow()` no escribe `tr`; al reabrir el set la marca desaparece.
- **Editar a mano una celda 🤖 no quita la marca.**
- **El banco propio lee todas las fichas de todos los sets en cada traducción:** pasar a un índice que se construye una vez por sesión.

**Se decide (D1):** Google Cloud Translation (no aprobado, de pago).

**Fuera:** `fase16-comunidad.md` de ChatGPT es un borrador no aprobado (incluye Openverse, que no estaba en la hoja de ruta); se revisa al empezar Comunidad.

## 5. Etapas

| Etapa | Contenido |
| --- | --- |
| **15A · Base — ✔ HECHA (v0.40-b3; cerrada y probada en navegador en v0.40-b4)** | `tr` guardado con la ficha (y reglas, si hace falta) · editar = confirmar · «✔ Confirmar todo» con deshacer · D1 aplicada · índice del banco propio por par de idiomas y actualización al guardar |
| **15B · Banco propio** | Índice por idioma de todos tus sets · tus correcciones como capa con prioridad · «🚫 no proponer esta» |
| **15C · Sõnaveeb** | Clave Ekilex en tu navegador (⚙ en el diálogo) · consulta por palabra con los filtros de §3 · et↔ru/en directos · **es por puente** fr+en (coinciden → normal; solo uno → ⚠) · caché en tu banco · cita EKI en `THIRD_PARTY_LICENSES.md` |
| **15D · Traducción automática del set** | Interruptor por set «🌐 Traducir automáticamente» · al escribir o pegar en una columna se rellenan las demás vacías · artículos separados · ambiguas con ⚠ y desplegable |
| **15E · Frases** | TartuNLP (et↔en/ru) + MyMemory (es) en enunciados y explicaciones de las preguntas de los Sets · se traducen una vez, se revisan y se guardan · preparado para reutilizarlo en Historia |
| **15F · Cierre** | Textos nuevos en ES/ET/EN/RU · pruebas del adaptador y en navegador (escritorio y móvil) · documentación · zip |

**Más adelante (no en esta fase):** diccionario completo sin conexión (D5) · sugerencias de corrección de los alumnos (→ Comunidad) · más idiomas de interfaz · servidor intermedio y licencias si hay mercado.

## 6. Decisiones (21/12)

- **D1 · Google:** ✔ **oculto** (código dormido, sin opción en la interfaz).
- **D2 · Puente al español:** ✔ **las dos cosas**: Wiktionary descargado una vez y filtrado en el navegador (`filtrar-wiktionary.html`, sin instalar nada), más MyMemory como último recurso. El archivo descargado (814 137 entradas) es el **diccionario español del Wiktionary inglés**: sin secciones de traducciones, pero con la definición en inglés de cada palabra (→ **es→en** directo) y el **género** (m/f) de los sustantivos; se descartan formas flexionadas. fr/ru/et llegan por Sõnaveeb buscando el inglés. Licencia de Wiktionary: CC BY-SA (atribución en `THIRD_PARTY_LICENSES.md`; el archivo de datos derivado, con la misma licencia).
- **D3 · Clave Ekilex:** ✔ se usa la de Alejandro, **guardada en su navegador**, no en los archivos del repositorio público.
- **D4 · TartuNLP:** comprobado: API pública con clave `public`, sin condiciones ni límites publicados; proyecto público y gratuito (MTEE). Se usa con volumen bajo, identificando la app (`application: "vd-manager"`); sin garantía de disponibilidad → MyMemory de respaldo. Español no confirmado en TartuNLP: para es, MyMemory.
- **D5 · Diccionario sin conexión:** ✔ **de momento no**. Consulta en línea y el banco se va formando solo con el uso.
- **D6 · Numeración:** ✔ Idiomas = 15, Comunidad = 16, Historia = 17. El plan de Comunidad se revisa al empezarla (hay un borrador de ChatGPT sin aprobar).

## 7. Registro

- **22/12/2026 · 15A cerrada, v0.40-b4 (Claude), sello 299dc08:** el aviso de límite de MyMemory ya no menciona Google (ES/ET/EN/RU) · `test-15a-demo.py` arreglada: comillas de la línea 41, abrir el set con doble clic (ordenador) o un toque (móvil), leer las propuestas de sus casillas y no contar la lectura de portadas como lectura del banco → 22/22. El código de la 15A no ha cambiado. Rápidas enteras: 46 ✔ · 2 ❌ (tildes B3, intermitente; Excel, CDN bloqueado en el entorno de Claude); repetidas aparte, las dos en verde (43/43 y 31/31, esta con la librería servida en local). Resultados en `pruebas/resultados/ci-rapidas-0.40-b4*.txt`. Sin reglas nuevas.
- **21/12/2026 · 15A, v0.40-b3:** `tr` se guarda por columna junto a cada ficha y se filtra por columnas existentes; editar manualmente confirma la celda; «✔ Confirmar todo» quita todas las marcas con deshacer; Google queda oculto pero se conserva el adaptador; el banco propio se indexa una vez por sesión y par de idiomas y se actualiza al guardar o borrar sets. Las reglas Firebase existentes permiten la escritura del profesor en `teachers/{uid}/vlib` y no contienen una validación de campos para esa ruta, así que no se modificaron. Se añadió `pruebas/test-15a-demo.py` para escritorio y móvil con MyMemory simulado, pero no se pudo ejecutar: faltan los binarios de Chromium de Playwright en este entorno.
- **21/12/2026:** revisión de v0.40-b1 y b2 de ChatGPT; pruebas con Ekilex (datasets, idiomas, `koer`, `maja`, `tere`, `kool`); plan reescrito con el enfoque vocabulario / frases / interfaz.
