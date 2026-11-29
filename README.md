<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="app/public/brand/mycelium-logo-dark.svg">
  <img src="app/public/brand/mycelium-logo.svg" alt="Mycelium" width="320">
</picture>

# La memoria compartida del equipo comercial

**Lo que se sabe de cada cliente vive en el WhatsApp, el correo y la cabeza de una persona.<br>Cuando esa persona se va, el cliente se queda sin historia.<br>Mycelium la junta en un solo lugar, con la fuente de cada dato y con permisos.**

### [▶ Probar la demo en vivo](https://hackhaton-30x-grupo5.vercel.app/)

<img src="docs/mycelium-promo.gif" alt="Mycelium en 15 segundos: las fuentes del equipo se conectan y Truffle encuentra un precio prometido en un audio" width="760">

`Hackatón 30x · Grupo 5`

</div>

---

## 💥 El problema, en una escena

> Laura acaba de entrar como ejecutiva comercial. Marina, quien llevaba sus clientes, salió de la empresa el viernes.
> El martes a las 10:00 Laura negocia con **Casa Verde**.
> Marina le ofreció a la clienta **$16.500/kg** en un audio de WhatsApp, por debajo de la lista ($17.500/kg) y sin propuesta escrita.
> **Laura no lo sabe.** Nadie se lo va a contar.

No hay CRM. El contexto está repartido en chats, correos, llamadas, Slack y el sistema de Finanzas. Reconstruirlo a mano toma horas, y lo que no se encuentra se pierde: un precio prometido, un acuerdo vencido, una cotización que nadie siguió.

## ✨ La solución: Truffle

**Truffle** es el asistente de Mycelium. Lee todas las fuentes del equipo, cruza Ventas, Operaciones y Finanzas, y responde con **la fuente de cada dato: canal y fecha**. Si algo no está, lo dice en lugar de inventarlo. Y nunca envía nada sin tu aprobación.

## 🎯 Los 3 casos de uso

| | Caso | Pregunta | Qué te entrega |
|:-:|---|---|---|
| <img src="app/public/brand/case-briefing.svg" width="36"> | **1 · Briefing de cliente ★**<br><sub>Antes de la reunión</sub> | *«¿Qué debo saber antes de reunirme con Casa Verde?»* | Ficha de la reunión: lo que pidió el cliente, el precio, el estado de la cuenta, el historial y preguntas sugeridas. Lo más visible es la **brecha**: un dato que solo existe en un audio o un chat. |
| <img src="app/public/brand/case-followup.svg" width="36"> | **2 · Seguimiento de compromisos**<br><sub>Acuerdos y pendientes</sub> | *«¿Qué se le prometió a Café Altura y qué falta?»* | Los acuerdos con su estado (vencido, vigente, cumplido), los vencidos primero, y la respuesta lista para aprobar. |
| <img src="app/public/brand/case-reactivation.svg" width="36"> | **3 · Reactivación de cuentas**<br><sub>Oportunidades sin cierre</sub> | *«¿Qué cotizaciones no cerramos en los últimos 6 meses?»* | Tarjetas por prioridad: qué pidió, por qué se paró, por qué escribir hoy y a quién. Si no hay contacto, no inventa uno. |

## 🛡️ Por qué confiar en lo que responde

| Principio | Cómo se cumple |
|---|---|
| 🔎 **Trazabilidad** | Cada dato lleva un chip con canal y fecha. Al tocarlo se abre el documento original con el fragmento resaltado. |
| 🔒 **Permisos en el código, no solo en el prompt** | Una fuente desconectada no se lee. Los chats no autorizados no se leen nunca. El detalle de pagos solo lo ve Finanzas; el resto ve un candado con «Al día». |
| ✋ **Nunca envía solo** | Todo mensaje es un borrador: *Aprobar · Editar · Descartar*. Los descuentos fuera de política piden autorización a Finanzas. |
| 🙅 **Honestidad** | Si falta un dato, lo dice («no consta»). Separa siempre **lo que dicen los datos** de **lo que sugiere**. |

## 🧭 Lo que vas a ver

- **Onboarding** que arma tu perfil y tu espacio de trabajo según tu área y si eres nuevo o ya trabajas ahí.
- **Tour guiado** por los 3 casos en las pantallas reales.
- **Mis clientes**: tu próxima reunión y una fila por cliente, con los que requieren atención primero.
- **Truffle por chat o por voz**: hablas, transcribe en vivo y responde en texto y audio.
- **Cerebro**: preguntas sobre toda la organización (políticas, procesos, equipo, objetivos), con las mismas fuentes y permisos.
- **Mapa de información**: qué fuentes alimentan a Truffle, qué está restringido y qué falta.
- **Recursos**: documentos del equipo que Truffle consulta y cita.
- Funciona en el celular y se puede **instalar como app** (PWA).

## 🧱 Cómo está hecho

<table>
<tr><td><b>Frontend</b></td><td>Next.js 16 (App Router) · React 19 · Tailwind CSS v4 · PWA</td></tr>
<tr><td><b>IA</b></td><td>Claude (Anthropic) para el agente con herramientas de solo lectura y skills por caso · Gemini para el asistente de la demo · Sol para la voz</td></tr>
<tr><td><b>Datos</b></td><td>Markdown plano en <code>brain/</code> (chats, correos, llamadas, Slack, Drive, Finanzas), sin dependencia de proveedor · Supabase para Recursos</td></tr>
<tr><td><b>Despliegue</b></td><td>Vercel</td></tr>
</table>

> Todos los datos son **ficticios** y existen solo para la demo. No hay envíos reales por WhatsApp ni por correo.

<details>
<summary><b>📁 Estructura del repositorio</b></summary>

```
app/            Aplicación Next.js
  src/app/        Pantallas y rutas de servidor
  src/components/ Chat, bloques visuales, fichas de cliente, mapa, tour
  src/lib/        Agente y permisos, lectura de fuentes, casos, onboarding
brain/          Fuentes del equipo y reglas de Truffle
  organizacion/   Equipo, políticas, procesos y objetivos (los usa el Cerebro)
  whatsapp/ gmail/ drive/ llamadas/ slack/ reishi/   Una carpeta por fuente
  memoria/        Una ficha por cliente, correcciones y estado compartido
  .claude/skills/ Un skill por caso de uso
brain-pitch/    Historia de la demo en vivo
supabase/       Migración para Recursos
```

</details>

<details>
<summary><b>💻 Ejecutar en local</b></summary>

Requiere Node.js 20.9 o posterior.

```bash
cd app
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

Para el recorrido de la demo, agrega `NEXT_PUBLIC_PITCH_DEMO=1` a `app/.env.local` y abre `http://localhost:3000/demo`. Las variables de IA, voz y Recursos están explicadas en [`app/.env.example`](app/.env.example).

Más detalle: [guía de entrega y desarrollo](ENTREGA_EQUIPO.md) · [recorrido del pitch](DEMO_PITCH.md) · [voz de Truffle](TRUFFLE_VOZ.md) · [rediseño de la interfaz](REDISENO_UI.md).

</details>

<div align="center">

**Mycelium** · Como el micelio conecta un bosque bajo tierra, conectamos lo que tu equipo ya sabe.

</div>
