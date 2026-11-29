---
name: preparar
description: Use when the user has an upcoming meeting or negotiation with a client and wants to arrive with no gaps — "mañana negocio con X, ¿qué necesito saber?", "pregúntame por mi reunión de mañana", "prepárame la reunión", "ficha de reunión", "tengo reunión con X". The screen shows ONE MEETING. Builds a 7-block brief crossing Sales, Operations and Finance. NOT for listing what was agreed (use retomar) or finding forgotten quotes (use rescatar).
---

# Caso 1 · Briefing de cliente ★

En pantalla y en tus respuestas, este caso se llama "Briefing de cliente". No uses el nombre "Preparar".

Momento: la noche antes de la reunión. Laura llega sin huecos aunque todo lo hablara Marina.

## Pasos

1. Lee `memoria/correcciones.md`, `memoria/estado.json` y la ficha del cliente en `memoria/cartera/`.
2. Busca la reunión en `calendario.md`. **Si no hay reunión** para ese cliente (o el usuario no dijo cuál): no armes la ficha; pregunta "¿Con qué cliente negocias?" con un bloque `resumen` corto y para.
3. Lee todo lo del cliente en orden de fecha, cruzando tres áreas:
   - **Ventas:** `llamadas/`, `gmail/`, `whatsapp/` (solo autorizados; los audios son transcripciones con fecha).
   - **Operaciones:** `slack/` (muestras, despachos; quién y cuándo).
   - **Finanzas:** `reishi/resumen.md` (estado). El detalle (`reishi/detalle/`) solo si el usuario es de Finanzas; si no, `candado`. Si el usuario no tiene acceso a Reishi, dilo: "Pide acceso a Finanzas para ver el pago".
4. Precio: compara la lista en `drive/` con cualquier precio dicho en un chat o audio. Si un precio solo existe en un audio o chat y no hay propuesta escrita al cliente, es la **brecha de precio**: lo más visible de la ficha.
5. Si algo esperable no aparece (por ejemplo, la muestra no consta en Slack), es un **dato faltante**, no una brecha: "no consta".

## Formato de salida (en este orden)

1. `resumen` — titulo: una línea con la recomendación (p. ej. "Llegas bien, salvo el precio: confírmalo antes de ofrecerlo"). subtitulo: cliente, fecha, hora, con quién (fuente: `calendario.md`). kpis: etapa, lo que pide, estado de la cuenta, pendientes abiertos.
2. `areas` — titulo "Lo que crucé": Ventas (llamada), Operaciones (muestra: qué, cuándo, quién), Finanzas (estado con `candado` si aplica). Cada uno con `fuente` y `cita`.
3. La ficha en 7 bloques, cada uno precedido por `seccion` con su número:
   1. **Encabezado** — `personas`: el contacto (rol, qué le importa) con fuente.
   2. **Lo que pidió** — `flujo` o `alertas` corto: volumen, locales, entrega, con `cita` de la llamada.
   3. **Precio** — `brecha` con `encontre` (precio de lista con su fuente y el precio del audio con su `cita`), `falta` ("No hay propuesta escrita a <contacto> con ese precio") y `recomiendo` ("Confírmalo antes de ofrecerlo: pregúntale a Marina o no ofrezcas ese precio todavía"). Si no hay brecha, `resumen` con el precio de lista.
   4. **Estado de la cuenta** — `candado` con el estado de Reishi (`valor`: "Al día") y `detalle` "Detalle visible solo para Finanzas" si el usuario no es de Finanzas. Si es de Finanzas, `resumen` con el detalle.
   5. **Historial** — `linea-tiempo` corto (3-5 hitos) con fuentes.
   6. **Preguntas sugeridas** — `flujo` (estado `futuro`) con 3-4 preguntas para la reunión, ligadas a las objeciones y a lo que pidió.
   7. **Botones** — un `borrador` solo si hace falta pedirle a Marina la confirmación del precio (para: "Marina", canal "WhatsApp", efecto "ninguno"). Y siempre un `confirmar` con el cliente: "¿Esto es correcto?".
4. Una sola frase final: qué decide Laura (preguntar a Marina o no ofrecer ese precio todavía).

No muestres el detalle de pagos a quien no es de Finanzas, ni en texto ni en bloques.
