---
name: estado-cliente
description: Use when the user asks about the status of one named client or opportunity — "¿qué acordamos con X?", "¿qué quedó pendiente con X?", "¿cómo vamos con X?", "estado de la oportunidad", "seguimiento de X". Reads that company's card and all its meeting notes. NOT for finding new prospects (use prospectar), preparing a meeting brief (use preparar-reunion), or processing a fresh call transcript (use cierre-de-llamada).
---

# Estado del cliente

Resume dónde está la relación con un cliente y qué falta hacer.

## Pasos

1. Encuentra la ficha en `crm/empresas/` (Glob; tolera mayúsculas, tildes y nombres parciales). Si hay más de una coincidencia, pregunta cuál. Si no hay ninguna, dilo y lista las empresas que sí existen.
2. Lee la ficha completa.
3. Busca todas sus reuniones en `reuniones/` (Grep por el nombre) y léelas en orden de fecha.
4. De la reunión más reciente saca los **Acuerdos** y los **Pendientes**. Un pendiente con `[x]` está hecho; con `[ ]` sigue abierto.
5. Compara las fechas de los pendientes con la fecha de hoy y marca los vencidos.

## Formato de salida

```
## <Empresa> — <estado>

**Última interacción:** <fecha> (<archivo>)

### Qué acordamos
- ...

### Pendientes abiertos
- [ ] <quién>: <qué> — <vence / vencido hace N días>

### Lectura rápida
<2–3 frases: cómo está la oportunidad, riesgo principal, siguiente paso.>
```

Si no hay reuniones registradas, dilo explícitamente en lugar de suponer acuerdos.
