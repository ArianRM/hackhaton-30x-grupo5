# Mycelium Ventas — Grupo 5

La memoria compartida del equipo comercial. Lo que se sabe de cada cliente hoy vive en una persona (su WhatsApp, su correo, su memoria) y no hay CRM. Mycelium lo junta en un solo lugar, con la fuente de cada dato y con permisos. **Truffle** es el asistente que responde.

> Laura se va de vacaciones. Mañana Sofía negocia con Casa Verde. Lo que Laura ofreció está en un audio. Sofía no lo sabe.

## Quién es quién (datos de ejemplo)

Andina vende café y harina. **Sofía** pregunta y aprueba. **Laura** está de vacaciones y es solo una fuente. **Diego** es Operaciones (Slack). **Martín** es Finanzas (Reishi). **Paula Ríos** compra para Casa Verde.

## Los tres casos

Para distinguirlos: si la pantalla muestra oportunidades, es Rescatar; si muestra acuerdos, Retomar; si muestra una reunión, Preparar.

- **Caso 3 · Preparar ★** (`/preguntar?caso=preparar`, skill `preparar`). "Mañana negocio con Casa Verde. ¿Qué necesito saber?"
  - Cruza tres áreas: Ventas (llamada), Operaciones (muestra, Slack) y Finanzas (Reishi, con candado).
  - Arma la ficha en 7 bloques: encabezado, lo que pidió, precio, estado de la cuenta, historial, preguntas sugeridas y botones.
  - Lo más visible es la brecha de precio: $17.500/kg en la lista contra $16.500/kg dicho en un audio, sin propuesta escrita.
  - Cierra con "¿Esto es correcto?".
- **Caso 2 · Retomar** (`retomar`). "¿Qué le prometió Laura a Café Altura y qué falta?"
  - Muestra los acuerdos con los vencidos primero (Vigente / Cumplido / Vencido).
  - Prepara una respuesta que reconoce el atraso. Al aprobarla, el pendiente pasa a nombre de Sofía con nueva fecha y el traspaso queda a la vista.
- **Caso 1 · Rescatar** (`rescatar`). "¿Qué clientes nos pidieron cotización en los últimos 6 meses y no cerramos?"
  - Muestra tarjetas por prioridad: qué pidió, por qué se paró, último contacto, por qué hoy y a quién escribir.
  - Si no hay contacto, no prepara mensaje. Al aprobar el borrador, la tarjeta pasa a Reactivada.
- **Traspaso** (`traspaso`): resumen completo de una cuenta para quien la recibe.

## Pantallas

- **Onboarding** (`/onboarding`): una experiencia aparte del dashboard, a pantalla completa, que aparece en el primer ingreso y hasta completarse.
  - Recorrido: Bienvenida → "¿Nuevo en la empresa o ya trabajas aquí?" → preguntas de esa ruta → módulos → "Tu espacio está listo".
  - Ruta A (nuevo) pregunta área, puesto, equipo, responsabilidades, funciones, objetivos, herramientas, con quién trabajará y qué quiere automatizar. Ruta B (ya trabaja) es más corta: rol, funciones, tareas frecuentes, qué optimizar, herramientas y qué espera de Mycelium.
  - Las sugerencias cambian según el área y se puede escribir cualquier respuesta. Las dos rutas generan el mismo perfil, que Truffle recibe como contexto.
  - El progreso se guarda en cada paso. Áreas y preguntas viven en `app/src/lib/onboarding.ts`; los módulos, en `app/src/lib/workspace.ts`. Cerebro, Recursos y el Mapa no son módulos: vienen incluidos para todos (`BASE_FEATURES`).
- **Mi espacio** (`/espacio`): el perfil construido, los módulos elegidos (Truffle siempre activo; Cobranza, Operaciones, Personas, Campañas, Atención y Producto se activan o desactivan) y las fuentes que Truffle puede leer.
- **Mi cartera** (`/`): "¿En qué está cada cliente?". Una fila por cliente con etapa, último avance (con chip de fuente), próximo paso y "¿Depende de Laura?". Debajo están los tres casos y lo que no encontré.
- **Cerebro** (`/cerebro`): preguntas sobre toda la organización y de cualquier área (personas, políticas, procesos, objetivos, clientes, operaciones, finanzas). Usa las mismas fuentes y permisos que Truffle, más `brain/organizacion/`, y cita cada dato. Está incluido para todos.
- **Truffle** (`/preguntar`): el chat.
  - Responde con bloques visuales.
  - Cada chip de fuente muestra canal + fecha y abre el original con el fragmento citado resaltado.
- **Clientes** (`/clientes`, `/clientes/<cliente>`): vista Customer 360 por cliente. Incluye avance, responsable actual y anteriores, si depende de Laura, historial con fuentes, acuerdos (con traspasos), estado de la cuenta, mensajes aprobados, y brechas, faltas y candados.
- **Mapa** (`/mapa`): fuentes, grafo interactivo, tabla de documentos (los restringidos aparecen con candado) y brechas.
- **Recursos** (`/recursos`): permite cargar documentos con título, categoría y descripción. Truffle usa esa ficha para localizar archivos y abre los que aportan evidencia a la pregunta; la categoría se filtra según el caso (Rescatar → Prospección, Retomar → Seguimiento, Preparar → Preparación). Las citas de Recursos enlazan al archivo original.

## Componentes que se repiten

- **Chip de fuente**: canal + fecha en cada dato. Al tocarlo se ve el fragmento original.
- **Brecha**: un dato que solo está en un audio o un chat, mostrado como "encontré · falta · recomiendo". Si el dato no está en ninguna parte, es una falta, no una brecha.
- **Candado**: "Al día" + "Detalle visible solo para Finanzas", y "Hay conversación que no puedo leer" para los chats no autorizados.
- **Borrador**: Aprobar y enviar · Editar · Descartar. Nunca hay envío automático.
- **Colores**: verde = Sofía decide, durazno = depende de Laura, rosa = estado alternativo.

## Principios

- **Trazabilidad**: todo dato lleva su fuente, y la fuente se abre con el fragmento resaltado.
- **Permisos en el código**, no solo en el prompt (`app/src/lib/agent.ts`, `brain.ts`, `sources.ts`):
  - Una fuente desconectada se bloquea.
  - Los chats en `whatsapp/no-autorizados/` o con `autorizado: false` no se leen nunca.
  - `reishi/detalle/` solo lo ve Finanzas.
  - El hook `PreToolUse` niega `Read` y cualquier `Grep` que pase por esas carpetas.
  - En este prototipo el área viene del perfil del navegador. En producción vendría de la sesión del usuario.
- **Nunca envío automático**: "Aprobar y enviar" es simulado. No sale nada a WhatsApp ni a Gmail; el envío queda registrado con su fecha en `brain/memoria/estado.json`, junto con las reactivaciones, los traspasos y las fichas confirmadas. Todo el equipo lo ve, y Truffle también.
- **Honestidad**: si falta un dato, lo dice. Si una respuesta no cita fuentes, se avisa.
- **Sin dependencia de proveedor**: los datos de ejemplo son Markdown plano dentro de `brain/`. Los archivos cargados en Recursos y sus fichas se guardan en `app/.recursos/`.

## Estructura

```
app/    Next.js 16 (App Router, Tailwind v4)
  src/app/          páginas (/, /onboarding, /preguntar, /clientes, /mapa) y API
                    (chat, mapa, fuente, clientes, grafo, estado, feedback)
  src/components/   Shell, Ask (chat), Viz y CaseBlocks (bloques visuales), Src (chip de fuente),
                    SourceDrawer, ClientView, KnowledgeGraph, MapTable, StageBar
  src/lib/          agent.ts (Agent SDK y permisos), brain.ts (documentos, acuerdos, mapa),
                    clients.ts (Customer 360), estado.ts (estado compartido), sources.ts,
                    modules.ts (casos), viz.ts, graph.ts, profile.ts
brain/  Los datos y el razonamiento
  CLAUDE.md                 reglas de Truffle
  catalogo.md, calendario.md
  organizacion/             equipo, políticas, procesos y objetivos (los usa el Cerebro)
  whatsapp/                 chats y audios transcritos de Laura (no-autorizados/ no se lee)
  gmail/, drive/, llamadas/, slack/
  reishi/resumen.md         estado de cuenta (todos); reishi/detalle/ solo Finanzas
  memoria/cartera/          una ficha por cliente
  memoria/correcciones.md   correcciones del equipo
  memoria/estado.json       lo que el equipo aprobó en Mycelium (se crea al primer envío)
  .claude/skills/           preparar, retomar, rescatar, traspaso,
                            cierre-de-llamada (de ai-brain-starter, MIT)
```

La API usa el [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) con `cwd` en `brain/`. Solo carga la configuración del proyecto, nunca la configuración personal de quien lo ejecuta. Las herramientas son de solo lectura (`Read`, `Glob`, `Grep`, `Skill`).

**Los datos de `brain/` son ficticios** (`ejemplo: true`).

## Ejecutar

```bash
cd app
npm install
cp .env.example .env.local   # pon tu ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

Requiere Node 20.9 o posterior.

El chat puede consultar Recursos en TXT y Markdown directamente. Para habilitar la lectura de PDF, Word y PowerPoint, usa Java 11 o posterior y ejecuta `npm run setup:resources` desde `app/` (instala el lector local de Apache Tika). Los documentos deben contener texto extraíble. Editar archivos `.doc` desde Recursos requiere Word de escritorio en Windows.

- Para compilar sin tocar la carpeta `.next` del servidor de desarrollo: `NEXT_DIST_DIR=.next-check npm run build`.
- Variables opcionales:
  - `CLAUDE_MODEL`: por defecto `claude-opus-5-5`.
  - `BRAIN_DIR`: por defecto `../brain`.
  - `MYCELIUM_TODAY`: fija la fecha de hoy, por ejemplo `2026-11-28`, para que la historia de ejemplo cuadre en una demo.
- Para reiniciar la demo, borra `brain/memoria/estado.json`.

### Truffle y el Cerebro en Vercel

1. En el proyecto de Vercel, **Settings → Environment Variables**, agrega `ANTHROPIC_API_KEY` en Production y Preview. Opcional: `MYCELIUM_TODAY=2026-11-28` para que la historia de ejemplo cuadre.
2. En **Settings → Build and Deployment**, usa `app` como Root Directory y deja activada la opción **Include files outside the root directory**: el chat lee `brain/`, que está fuera de `app/`.
3. Vuelve a desplegar. Las variables nuevas solo se aplican en un despliegue nuevo.

**Con Amazon Bedrock** en lugar de una clave de Anthropic: activa el modelo de Claude en Bedrock → Model access, y configura `CLAUDE_CODE_USE_BEDROCK=1`, `AWS_REGION`, credenciales de AWS (`AWS_ACCESS_KEY_ID` y `AWS_SECRET_ACCESS_KEY`, o `AWS_BEARER_TOKEN_BEDROCK`) y `CLAUDE_MODEL` con el ID del modelo o perfil de inferencia tal como aparece en Bedrock (por ejemplo `global.anthropic.claude-haiku-5-5`). Configura también `ANTHROPIC_DEFAULT_HAIKU_MODEL` con un perfil habilitado: el agente lo usa para tareas internas cortas. No hace falta `ANTHROPIC_API_KEY`.

`next.config.ts` incluye `brain/` y el binario del Agent SDK en la función del chat. Si falta la clave, el chat lo dice en lugar de fallar sin explicación. En Vercel, lo que el equipo aprueba ("Aprobar y enviar", correcciones) se guarda en `/tmp`: funciona durante la demo, pero se pierde al volver a desplegar o al cambiar de instancia. Para uso real, eso iría a una base de datos.

### Recursos en Vercel y Supabase

1. En Supabase Storage, crea el bucket privado `recursos` con un límite de 25 MB por archivo.
2. Ejecuta `supabase/migrations/202611280001_recursos.sql` en el editor SQL de Supabase. Crea la tabla de fichas y concede acceso al servidor.
3. Configura `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SECRET_KEY` en las variables de entorno de Vercel y vuelve a desplegar.
4. Abre Recursos en el despliegue y sube un archivo. Cualquier persona con acceso a la app puede usar Recursos y consultar los archivos desde el chat.

Los archivos y las fichas se guardan en Supabase. La página sube los archivos directamente a Storage, y usa cargas reanudables para los de más de 6 MB. Las descargas usan enlaces privados de corta duración. El editor web en Vercel guarda cambios de hasta 4 MB de texto.

En desarrollo, si ejecutas la app sin las variables de Supabase, los archivos se guardan en `app/.recursos/`. Los documentos subidos localmente se pueden volver a cargar desde el despliegue para guardarlos en Supabase.

## Añadir datos

- Cliente nuevo: copia una ficha de `brain/memoria/cartera/` y ajusta el frontmatter (`etapa`, `contacto_principal`, `responsable`…).
- Chat, audio, correo, llamada o mensaje: un archivo `AAAA-MM-DD-cliente.md` en su carpeta, con `cliente`, `fecha`, `persona` y `canal` en el frontmatter. Los acuerdos van en una sección `## Acuerdos` con `- [ ] Quién: qué antes del AAAA-MM-DD`.
- Chat no autorizado: va en `brain/whatsapp/no-autorizados/` o lleva `autorizado: false`.
- Capacidad nueva: crea `brain/.claude/skills/<nombre>/SKILL.md`. Se carga sola.
