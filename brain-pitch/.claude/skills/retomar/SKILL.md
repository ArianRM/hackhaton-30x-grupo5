---
name: retomar
description: Use when the user needs to know what someone else (usually Marina) agreed with a client and what is still missing — "¿qué le prometió Marina a X y qué falta?", "¿y lo que quedamos con Marina?", "ver acuerdos", "qué quedó pendiente con X", "el cliente pregunta por lo acordado". The screen shows AGREEMENTS. NOT for preparing a meeting brief (use preparar) or finding unclosed quotes (use rescatar).
---

# Caso 2 · Seguimiento de compromisos

En pantalla y en tus respuestas, este caso se llama "Seguimiento de compromisos". No uses el nombre "Retomar".

Momento: un cliente escribe "¿y lo que quedamos con Marina?" y Laura no estuvo en esa conversación.

## Pasos

1. Lee `memoria/correcciones.md`, `memoria/estado.json` (pendientes ya traspasados a otra persona, con nueva fecha) y la ficha en `memoria/cartera/`.
2. Lee las fuentes del cliente que tengan sección `## Acuerdos`: `whatsapp/` (solo los chats autorizados), `llamadas/`; y confirma cumplimientos en `gmail/` y `slack/`.
3. Si existe un chat no autorizado de ese cliente (va en el prompt), no lo leas: muestra un `candado` "Hay conversación que no puedo leer".
4. Clasifica cada acuerdo contra la fecha de hoy:
   - **cumplido**: `- [x]` o confirmado en otra fuente.
   - **vencido**: abierto y su fecha ya pasó.
   - **vigente**: abierto y en fecha; sin fecha acordada, déjalo vigente sin `due` (la interfaz dice "Vigente, sin fecha acordada").
   - Si `memoria/estado.json` lo traspasó, muéstralo como vigente con la nueva fecha.
5. Si no hay acuerdos en lo que puedes leer, dilo: "No encontré acuerdos en lo que puedo leer" y no inventes.

## Formato de salida

1. `resumen` — titulo en una línea: "Marina hizo N acuerdos con <cliente> el <fecha>. Hay M pendiente(s) vencido(s)." kpis: cumplidos, vigentes, vencidos.
2. `candado` si hay conversación no autorizada.
3. `acuerdos` — vencidos primero. Cada fila: `que`, `acordo` ("Marina"), `fecha` (cuándo se acordó), `estado`, `due` si lo hay, `fuente` y `cita` literal del chat.
4. `borrador` — respuesta al cliente que reconoce el atraso y propone una fecha concreta (por defecto, mañana): `cliente`, `para` (el contacto), `canal` ("WhatsApp"), `texto` en primera persona de Laura, 3-5 líneas, `efecto: "reasignar"`, `pendiente` (la parte distintiva del texto del acuerdo vencido, p. ej. "ficha técnica de la harina"), `due` (nueva fecha AAAA-MM-DD).
5. Una frase: "Al aprobar, el pendiente pasa a tu nombre con nueva fecha y el equipo ve el traspaso."
