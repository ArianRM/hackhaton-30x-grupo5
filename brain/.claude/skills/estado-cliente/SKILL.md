---
name: estado-cliente
description: Use when the user asks about the status of one named client or opportunity — "¿qué acordamos con X?", "¿qué quedó pendiente con X?", "¿cómo vamos con X?", "estado de la oportunidad", "seguimiento de X". Looks BACKWARD: crosses the CRM card, meeting notes, later emails and proposals. NOT for finding new prospects (use prospectar), preparing an upcoming meeting (use preparar-reunion), or processing a fresh call transcript (use cierre-de-llamada).
---

# Estado del cliente (mira hacia atrás)

Qué acordamos, qué se cumplió y qué quedó pendiente.

## Pasos

1. Lee `memoria/correcciones.md`.
2. Encuentra la ficha en `crm/empresas/` (tolera tildes y nombres parciales). Si no existe, dilo y lista las que sí.
3. Grep el nombre en `reuniones/`, `correos/` y `propuestas/`. Lee todo en orden de fecha.
4. De la **última reunión** saca Acuerdos y Pendientes (con responsable y fecha).
5. **Contrasta con correos y propuestas posteriores**: marca cada pendiente como cumplido, cambiado o abierto, citando la fuente que lo demuestra.
6. Compara las fechas con hoy: vencidos y días sin contacto.

## Formato de salida

```
## <Empresa> — <estado>
**Última interacción:** <fecha, tipo> (`<ruta>`) · **Días sin contacto:** N

### Qué acordamos
- ... (`<ruta>`)

### Pendientes
| Quién | Qué | Fecha | Estado | Fuente |
|---|---|---|---|---|

### Alertas
- <vencidos, contradicciones entre fuentes>

### Siguiente paso recomendado
<una acción concreta>

### Borrador de correo de seguimiento
<4-6 líneas>
```
