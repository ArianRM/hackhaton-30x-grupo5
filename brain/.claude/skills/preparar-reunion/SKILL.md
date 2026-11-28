---
name: preparar-reunion
description: Use when the user has an upcoming meeting with a client or prospect and wants to arrive prepared — "tengo una reunión con X", "mi reunión de mañana", "¿qué debería saber antes de reunirme con X?", "prepárame la reunión", "ficha de reunión". Looks FORWARD: builds a meeting prep sheet from the calendar, CRM, meetings, emails, proposals and catalog. NOT for a status-only question (use estado-cliente) or a call that already happened (use cierre-de-llamada).
---

# Preparar reunión (mira hacia adelante)

Una ficha que se lee en dos minutos y deja claro qué lograr en la reunión.

## Pasos

1. Lee `memoria/correcciones.md`.
2. Si no nombran al cliente ("mi reunión de mañana", "mi próxima reunión"), búscalo en `calendario.md` comparando con la fecha de hoy.
3. Lee la ficha del CRM y, en orden de fecha, todo lo de esa empresa en `reuniones/`, `correos/` y `propuestas/`. Lee `catalogo.md`.
4. Identifica asistentes (del calendario) y qué le importa a cada uno, necesidades, objeciones, pendientes de ambos lados (contrastados con correos), y soluciones que encajan pero no se han ofrecido.

## Formato de salida (la ficha)

Bloques visuales de `CLAUDE.md`, en este orden y sin texto largo entre ellos:

1. `resumen` — titulo "Reunión con <Empresa>", subtitulo con fecha, hora y objetivo en una frase; kpis: estado, días sin contacto, pendientes abiertos, próxima decisión (con fuente).
2. `personas` — asistentes y qué le importa a cada uno.
3. `linea-tiempo` — historial de reuniones, correos y propuestas.
4. `pendientes` — acuerdos de ambos lados, contrastados con correos.
5. `flujo` — titulo "Plan de la reunión": 3-5 pasos para llevar la conversación al objetivo (estado `futuro`).
6. Objeciones: lista corta en Markdown, una línea por objeción con "→ respuesta" y fuente.
7. Preguntas sugeridas: lista numerada de 3-5, una línea cada una.
8. `alertas` — brechas y contradicciones.
