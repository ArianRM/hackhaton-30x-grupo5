# Mycelium · Ventas — Grupo 5

Segundo cerebro para el equipo comercial. Lee el CRM, las notas de reunión, los correos, las propuestas y el calendario, y responde siempre citando el documento de origen. Si falta un dato, lo dice en lugar de inventarlo.

## Pantallas

- **Onboarding** (`/onboarding`): 6 preguntas (rol, cartera, rutina, herramientas, reglas de confidencialidad y meta a 30 días). Luego conectas cada fuente por separado, se escanean y aparece el mapa: "Encontré N clientes y M documentos. ¿Es correcto?", con las brechas detectadas. Termina con el resumen de tu primer día.
- **Inicio** (`/`): resumen, tu próxima reunión con la pregunta guiada, indicadores, pendientes con su fuente, brechas y los 3 casos de uso.
- **Pregúntale** (`/preguntar`): chat con sugerencias según el caso (`?caso=prospectar|estado|preparar`).
  - Cada cita (`ruta.md`) se convierte en un chip que abre el documento original en un panel lateral.
  - Acciones: copiar, exportar `.md` y enviar por correo.
  - Comparación de tiempo con el trabajo manual, rotulada como estimación.
  - Botones "Esto está bien" y "Esto está mal". Las correcciones se guardan en `brain/memoria/correcciones.md` y el asistente las aplica después.
- **Clientes** (`/clientes`): todas las cuentas con su etapa, responsable, tiempo en el proceso, días sin contacto y pendientes.
  - **Vista de cliente** (`/clientes/<cliente>`): avance por etapas, responsable actual y anteriores, tiempo (en el proceso, sin contacto, con el responsable actual), historial completo, pendientes, acuerdos, contactos, propuestas, objeciones y brechas. Todo sale de los archivos, sin IA, y cada dato abre su fuente.
  - **Resumen de traspaso**: botón que le pide al agente (skill `traspaso`) que cruce todas las fuentes, para que alguien que recibe la cuenta pueda seguir sin preguntarle a nadie.
- **Mapa** (`/mapa`): fuentes con su número de documentos, la tabla Fuente | Entidad | Dato clave y las brechas.

## Principios

- **Trazabilidad**: toda afirmación lleva su fuente, y la fuente se puede abrir.
- **Permisos**: una fuente desconectada se bloquea en el código (hook `PreToolUse` en `app/src/lib/agent.ts`), no solo en el prompt. Las reglas de confidencialidad del onboarding viajan con cada pregunta.
- **Honestidad**: hay una sección de Brechas y se avisa cuando una respuesta no cita fuentes.
- **Sin dependencia de proveedor**: los datos son Markdown plano dentro de `brain/`.

## Estructura

```
app/    Next.js 16 (App Router, Tailwind v4)
  src/app/          páginas (/, /onboarding, /preguntar, /mapa) y API (chat, mapa, fuente, feedback)
  src/components/   Shell, Ask (chat), SourceDrawer, MapTable, iconos
  src/lib/          agent.ts (Agent SDK y control de permisos), brain.ts (escaneo y mapa),
                    sources.ts, profile.ts (perfil en localStorage)
brain/  Los datos y el razonamiento
  CLAUDE.md             reglas del asistente
  catalogo.md           qué vendemos
  crm/empresas/*.md     una ficha por empresa
  reuniones/*.md        notas de reunión (Acuerdos / Pendientes)
  correos/*.md          correos con clientes
  propuestas/*.md       versiones, montos y estado
  calendario.md         próximas reuniones
  memoria/              correcciones del equipo
  .claude/skills/       prospectar, estado-cliente, preparar-reunion,
                        cierre-de-llamada (de ai-brain-starter, MIT)
```

La API usa el [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) con `cwd` en `brain/`. Solo carga la configuración del proyecto, nunca la configuración personal de quien lo ejecuta. Las herramientas son de solo lectura (`Read`, `Glob`, `Grep`, `Skill`) y se bloquea cualquier lectura fuera de `brain/` o dentro de una fuente desconectada.

**Los datos de `brain/` son ficticios** (`ejemplo: true`).

## Ejecutar

```bash
cd app
npm install
cp .env.example .env.local   # pon tu ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

Requiere Node 18.14+. Para compilar sin tocar la carpeta `.next` del servidor de desarrollo: `NEXT_DIST_DIR=.next-check npm run build`. Variables opcionales: `CLAUDE_MODEL` (por defecto `claude-opus-5-5`) y `BRAIN_DIR` (por defecto `../brain`).

## Añadir datos

- Empresa nueva: copia una ficha de `brain/crm/empresas/` y ajusta el frontmatter.
- Correo, propuesta o evento: sigue el formato de los archivos de `brain/correos/`, `brain/propuestas/` y `brain/calendario.md`.
- Reunión nueva: `brain/reuniones/AAAA-MM-DD-empresa.md` con las secciones Acuerdos y Pendientes (`- [ ]` abierto, `- [x]` hecho).
- Capacidad nueva: crea `brain/.claude/skills/<nombre>/SKILL.md`. Se carga sola.
