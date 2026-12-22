# VD Manager · Fase 15: Idiomas (resumen de lo que lleva este zip)
*22/12/2026 · v0.40-b5 · El plan completo y al día está en el proyecto: `claude/vd-manager/fase15.md`.*

| Etapa | Estado |
| --- | --- |
| 15A · Base (🤖 guardada, confirmar, Google oculto) | ✔ v0.40-b4 |
| 15B · Banco propio | ✔ v0.40-b5 |
| 15C · Diccionario es · en · et · ru | ✔ v0.40-b5 (falta cruzarlo con Ekilex) |
| 15D · Menú de traducciones | ✔ v0.40-b5 |
| 15D2 · Imágenes por palabras | ✔ v0.40-b5 |
| 15E · Frases · 15F · Interfaz en inglés | ✔ v0.40-b6 |

**Datos nuevos** (dentro de `teachers/{uid}`, sin reglas nuevas): `trmem/{origen-destino}/{palabra}` = `{y, n}` (lo que eliges y lo que no quieres que se proponga) · `vlib/c/{set}/{ficha}/lg` (idioma propio de una casilla) · `images/{id}/pal` (palabras de la imagen).

**Cambiar el diccionario:** `python3 pruebas/preparar-diccionario.py nuevo.json.gz carpeta-frecuencias` y después `python3 pruebas/sello.py --escribir`. El formato no cambia. No añadirlo a `SHELL` en `sw.js`: lo descargarían los alumnos.

**v0.40-b6 (15E y 15F):** cada pregunta (`setq/{set}/{id}`, sin reglas nuevas) puede llevar `texto_et`, `texto_en`, `texto_ru`, `expl_et`, `expl_en`, `expl_ru` y `tr` (cuáles son automáticas sin confirmar, 🤖). El alumno las lee con `QM.enIdioma(objeto, "campo", idioma)`; `js/frases.js` (`VDFrases`) sirve también para Historia. Servicio: `VDTranslate.frases` en `js/traduccion.js`. Inglés: `i18n/en-ui.js`, siempre el último de `i18n/`; `comprobar.py` T2 comprueba que no falta ningún texto.

**Unión (v0.41-b1.1):** la v0.40-b6 y la v0.41-b1 (16A · Cuentas) salieron las dos de la b5; esta versión las une. Las traducciones van dentro de `setq/{set}/{id}`, así que «📦 Copiar todo» se las lleva sin tocar `js/copia.js` ni las reglas (prueba F9b).
