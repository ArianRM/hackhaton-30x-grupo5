---
name: traspaso
description: Use when someone takes over a client account from another seller and needs the full context — "me pasaron la cuenta de X", "soy el nuevo responsable de X", "resumen de traspaso", "ponme al día con X", "qué tengo que saber para seguir con X". Crosses CRM, every meeting, email, proposal and the calendar to give the status and what to do first. NOT for preparing one specific meeting (use preparar-reunion) or a quick pending-items check (use estado-cliente).
---

# Traspaso de cuenta

Quien recibe la cuenta no estuvo en ninguna conversación. Debe poder seguir sin preguntarle a nadie.

## Pasos

1. Lee `memoria/correcciones.md`.
2. Lee la ficha en `crm/empresas/`: estado, responsable actual y anteriores, contactos, valor.
3. Lee **todo** lo de esa empresa en `reuniones/`, `correos/` y `propuestas/` en orden de fecha, y sus eventos en `calendario.md`.
4. Reconstruye la historia: cómo empezó, qué se ofreció, qué cambió y por qué.
5. Contrasta cada pendiente de las reuniones con los correos y propuestas posteriores: hecho, cambiado o abierto.
6. Calcula con la fecha de hoy: días desde el primer contacto, días sin contacto, días con el responsable actual, vencidos.
7. Detecta lo que el responsable anterior se llevó en la cabeza: compromisos sin registrar, la ficha del CRM desactualizada, promesas en correos.

## Formato de salida

Bloques visuales de `CLAUDE.md`, sin texto largo entre ellos:

1. `resumen` — titulo "Traspaso: <Empresa>", subtitulo con quién la llevaba y quién la recibe; kpis: etapa, días en el proceso, días sin contacto, pendientes vencidos.
2. `flujo` — titulo "Avance de la negociación": las etapas reales recorridas (primer contacto, propuesta, revisión…) con su estado y fuente.
3. `personas` — los contactos del cliente: rol, postura y qué le importa.
4. `linea-tiempo` — la historia completa.
5. `pendientes` — compromisos de ambos lados, contrastados.
6. `flujo` — titulo "Tus primeros pasos": 3-4 acciones concretas para esta semana (estado `futuro`).
7. `alertas` — riesgos, contradicciones y lo que no consta.
8. `correo` — correo de presentación del nuevo responsable al contacto principal, 4-6 líneas.
