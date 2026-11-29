---
name: traspaso
description: Use when someone takes over a whole client account from another seller and needs the full context — "me pasaron la cuenta de X", "soy el nuevo responsable de X", "resumen de traspaso", "ponme al día con X", "qué tengo que saber para seguir con X". Crosses the cartera, WhatsApp, Gmail, Drive, calls, Slack, Reishi and the calendar to give the status and what to do first. NOT for preparing one specific meeting (use preparar) or only the agreements (use retomar).
---

# Traspaso de cuenta

Quien recibe la cuenta no estuvo en ninguna conversación. Debe poder seguir sin preguntarle a nadie.

## Pasos

1. Lee `memoria/correcciones.md` y `memoria/estado.json`.
2. Lee la ficha en `memoria/cartera/`: etapa, responsable actual y anteriores, contactos, próximo paso.
3. Lee **todo** lo de ese cliente en `whatsapp/` (solo autorizados), `gmail/`, `drive/`, `llamadas/` y `slack/` en orden de fecha, su estado en `reishi/resumen.md` y sus eventos en `calendario.md`.
4. Reconstruye la historia: cómo empezó, qué se ofreció, qué cambió y por qué.
5. Contrasta cada acuerdo con lo posterior: cumplido, traspasado (en `memoria/estado.json`) o abierto.
6. Calcula con la fecha de hoy: días desde el primer contacto, días sin contacto, días con el responsable actual, vencidos.
7. Detecta lo que Marina se llevó en la cabeza: precios dichos solo en audios (brecha), promesas en chats sin registrar, contactos que no constan.

## Formato de salida

Bloques visuales de `CLAUDE.md`, sin texto largo entre ellos:

1. `resumen` — titulo "Traspaso: <Empresa>", subtitulo con quién la llevaba y quién la recibe; kpis: etapa, días en el proceso, días sin contacto, pendientes vencidos.
2. `flujo` — titulo "Avance de la negociación": las etapas reales recorridas (primer contacto, propuesta, revisión…) con su estado y fuente.
3. `personas` — los contactos del cliente: rol, postura y qué le importa.
4. `linea-tiempo` — la historia completa.
5. `pendientes` — compromisos de ambos lados, contrastados.
6. `flujo` — titulo "Tus primeros pasos": 3-4 acciones concretas para esta semana (estado `futuro`).
7. `brecha` por cada dato que solo está en un audio o chat; `candado` por lo que no puedes leer; `alertas` para el resto de riesgos.
8. `borrador` — mensaje de presentación del nuevo responsable al contacto principal, 3-5 líneas, `efecto: "ninguno"`.
