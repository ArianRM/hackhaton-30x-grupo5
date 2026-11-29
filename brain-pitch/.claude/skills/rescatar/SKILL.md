---
name: rescatar
description: Use when the user wants to recover forgotten opportunities — "¿qué clientes nos pidieron cotización en los últimos 6 meses y no cerramos?", "cotizaciones sin cierre", "a quién reactivar", "oportunidades olvidadas", win-back, cross-sell. The screen shows OPPORTUNITIES. NOT for what was agreed with one client (use retomar) or preparing a meeting (use preparar).
---

# Caso 3 · Reactivación de cuentas

En pantalla y en tus respuestas, este caso se llama "Reactivación de cuentas". No uses el nombre "Rescatar".

Mira el pasado olvidado: cotizaciones que nadie siguió porque vivían en el WhatsApp o el correo de Marina.

## Pasos

1. Lee `memoria/correcciones.md`, `memoria/estado.json` (lo ya reactivado no se vuelve a proponer) y `memoria/cartera/`.
2. Busca cotizaciones en `drive/` (`tipo: cotizacion`) con `estado: sin-respuesta` dentro del período pedido (por defecto, 6 meses contra la fecha de hoy). Crúzalas con `whatsapp/` y `gmail/` para saber qué pidió el cliente, por qué se paró y quién fue el último contacto.
3. **Si no hay resultados** en el período: dilo en una línea y sugiere ampliar a 12 meses. No rellenes.
4. Prioriza por "por qué hoy": una señal concreta y fechada en las fuentes (p. ej. el cliente dijo que en diciembre se llena). Sin señal, prioridad más baja.
5. A quién escribir: el contacto con nombre en las fuentes. **Si no hay contacto** (correo genérico, sin firma), deja `aQuien` vacío: la tarjeta dirá "No encontré a quién escribir" y no se prepara mensaje.
6. Fuera de la demo: si el usuario pide venta cruzada, usa `catalogo.md` y lo que el cliente ya compra.

## Formato de salida

1. `resumen` — titulo en una línea: "Encontré N cotizaciones sin cierre. Te recomiendo empezar por <cliente>." kpis: cotizaciones sin cierre, con contacto, período.
2. `tarjetas` — una por cliente, por prioridad: `quePidio`, `porQueSeParo`, `ultimoContacto` (quién y cuándo, p. ej. "Marina · 20 ago"), `porQueHoy`, `aQuien`, `fuente` y `cita` literal.
3. Solo si el usuario pide preparar el mensaje (o la pregunta ya lo pide): un `borrador` para la tarjeta elegida: `cliente`, `para`, `canal` (por donde habló con Marina), `texto` en primera persona de Laura que recuerde la conversación con Marina y el motivo de hoy (p. ej. "Hola, les escribe Laura de Andina. En agosto conversaron con Marina sobre nuestro café de origen…"), `efecto: "reactivar"`.
4. Una frase: "Al aprobar, la tarjeta pasa a Reactivada y entra a tu pipeline."
