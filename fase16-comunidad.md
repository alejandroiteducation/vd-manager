# VD Manager · Fase 16: Comunidad

**Estado:** alcance de trabajo actualizado tras adelantar Idiomas a la Fase 15. Comunidad se trabaja aquí; Historia queda fuera de esta fase.  
**Base de referencia:** v0.40-b1; Fase 15 se actualiza ahora en v0.40-b2.  
**Objetivo:** que docentes puedan descubrir y reutilizar recursos compartidos sin exponer datos del alumnado.

## Estado actual comprobado

- **Ejercicios:** existe `com/{id}`. El profesor puede publicar, buscar, filtrar por tipo, probar, copiar y retirar sus propias publicaciones.
- **Sets y Flashcards:** ya tienen un campo público/privado (`vis`) en sus metadatos. Todavía no aparecen en el catálogo de Comunidad ni tienen un flujo común de copia desde allí.
- **Favoritos:** cada profesor puede marcar sus propios recursos. No existe todavía una vista de publicaciones de compañeros guardadas como favoritas.
- **Imágenes:** no existe una biblioteca común con autoría/licencia y retirada.
- **Historia:** sus publicaciones actuales son para alumnado del profesor; no se incorporan a Comunidad en esta fase.

## Etapas de trabajo

### 16A · Catálogo docente — pendiente

Integrar en Comunidad los ejercicios ya compartidos y los Sets/Flashcards que el autor decida compartir. Permitir buscar y filtrar, consultar autor y metadatos, previsualizar, copiar a la biblioteca propia y guardar publicaciones de compañeros en Favoritos. Las copias serán independientes; editar o retirar el original no modificará una copia ya importada. Publicar, actualizar y retirar quedará limitado al propietario.

### 16B · Biblioteca compartida de imágenes — pendiente

Crear una colección docente con autor, licencia/procedencia y acción de retirada del propietario. Definir límites de tamaño y validación antes de guardar imágenes.

### 16C · Búsqueda e incorporación de imágenes — pendiente

Explorar imágenes libres mediante Openverse y facilitar añadirlas desde los resultados, pegado o arrastre. Mostrar la atribución y licencia requerida antes de incorporarlas.

### 16D · Seguridad y cierre — pendiente

Revisar reglas Firebase y comprobar que la Comunidad no publica datos de alumnado, resultados, cuentas ni información privada. Ejecutar las comprobaciones del catálogo y de permisos; preparar ZIP al cerrar el alcance.

## Criterios de aceptación

- Solo se comparte material de enseñanza elegido expresamente por su autor.
- El catálogo muestra metadatos suficientes para encontrar y atribuir el recurso.
- Copiar crea un recurso editable independiente en la cuenta del docente.
- Solo el propietario puede actualizar o retirar una publicación.
- Los datos y resultados de estudiantes nunca se incluyen en Comunidad.
- La visibilidad privada impide que un recurso aparezca en el catálogo.
- Las imágenes compartidas conservan atribución y licencia, y pueden retirarse por su propietario.

## Registro

- **21/12/2026:** alcance de Comunidad separado de Historia y reordenado después de adelantar la etapa Idiomas a la Fase 15. Revisión inicial del código: la Comunidad existente cubre ejercicios; Sets/Flashcards tienen metadatos de visibilidad, pero aún no se integran en el catálogo.
