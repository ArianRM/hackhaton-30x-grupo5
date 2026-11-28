# Mycelium · Ventas — Grupo 5

Segundo cerebro para el equipo comercial. Lee el CRM, las notas de reunión, los correos, las propuestas, el calendario y los documentos pertinentes de Recursos. Responde citando el documento de origen e indica cuándo falta un dato.

## Pantallas

- **Onboarding** (`/onboarding`): 6 preguntas (rol, cartera, rutina, herramientas, reglas de confidencialidad y meta a 30 días). Luego conectas cada fuente por separado, se escanean y aparece el mapa: "Encontré N clientes y M documentos. ¿Es correcto?", con las brechas detectadas. Termina con el resumen de tu primer día.
- **Inicio** (`/`): resumen, tu próxima reunión con la pregunta guiada, indicadores, pendientes con su fuente, brechas y los 3 casos de uso.
- **Pregúntale** (`/preguntar`): chat con sugerencias según el caso (`?caso=prospectar|estado|preparar`).
  - Las citas de `brain/` abren el documento en un panel lateral. Las citas de Recursos enlazan al archivo original, también dentro de los bloques visuales.
  - Acciones: copiar, exportar `.md` y enviar por correo.
  - Comparación de tiempo con el trabajo manual, rotulada como estimación.
  - Botones "Esto está bien" y "Esto está mal". Las correcciones se guardan en `brain/memoria/correcciones.md` y el asistente las aplica después.
- **Clientes** (`/clientes`): todas las cuentas con su etapa, responsable, tiempo en el proceso, días sin contacto y pendientes.
  - **Vista de cliente** (`/clientes/<cliente>`): avance por etapas, responsable actual y anteriores, tiempo (en el proceso, sin contacto, con el responsable actual), historial completo, pendientes, acuerdos, contactos, propuestas, objeciones y brechas. Todo sale de los archivos, sin IA, y cada dato abre su fuente.
  - **Resumen de traspaso**: botón que le pide al agente (skill `traspaso`) que cruce todas las fuentes, para que alguien que recibe la cuenta pueda seguir sin preguntarle a nadie.
- **Mapa** (`/mapa`): fuentes con su número de documentos, la tabla Fuente | Entidad | Dato clave y las brechas.
- **Recursos** (`/recursos`) permite cargar documentos con título, categoría y descripción. El chat usa esa ficha para localizar archivos y abre los que aporten evidencia a la pregunta.

## Principios

- **Trazabilidad**: toda afirmación lleva su fuente, y la fuente se puede abrir.
- **Permisos**: una fuente desconectada se bloquea en el código (hook `PreToolUse` en `app/src/lib/agent.ts`), no solo en el prompt. Las reglas de confidencialidad del onboarding viajan con cada pregunta.
- **Honestidad**: hay una sección de Brechas y se avisa cuando una respuesta no cita fuentes.
- Los datos comerciales de ejemplo están en Markdown dentro de `brain/`. Los archivos cargados y sus fichas se guardan en `app/.recursos/`.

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

La API usa el [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) con `cwd` en `brain/` y solo carga la configuración del proyecto. `Read`, `Glob` y `Grep` se limitan a `brain/` y respetan las fuentes conectadas. Las herramientas de Recursos buscan fichas y leen fragmentos de archivos por identificador.

**Los datos de `brain/` son ficticios** (`ejemplo: true`).

## Ejecutar

```bash
cd app
npm install
cp .env.example .env.local   # pon tu ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

Requiere Node 20.9 o posterior. Para compilar sin tocar la carpeta `.next` del servidor de desarrollo, usa `NEXT_DIST_DIR=.next-check npm run build`. `CLAUDE_MODEL` es opcional y usa `claude-opus-5-5` por defecto. `BRAIN_DIR` también es opcional y usa `../brain` por defecto.

El chat puede consultar TXT y Markdown directamente. Para habilitar la lectura de PDF, Word y PowerPoint, usa Java 11 o posterior y ejecuta `npm run setup:resources` desde `app/`. El comando instala el lector local de Apache Tika. Los documentos deben contener texto extraíble. Editar archivos `.doc` desde Recursos requiere Word de escritorio en Windows.

### Recursos en Vercel y Supabase

1. En Supabase Storage, crea el bucket privado `recursos` con un límite de 25 MB por archivo.
2. Ejecuta `supabase/migrations/202611280001_recursos.sql` en el editor SQL de Supabase. Crea la tabla de fichas y concede acceso al servidor.
3. Configura `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` y `RECURSOS_ACCESS_PASSWORD` en las variables de entorno de Vercel y vuelve a desplegar. La última variable es una clave larga y aleatoria para compartir con el equipo.
4. Abre Recursos en el despliegue, ingresa la clave del equipo y sube un archivo. Esa sesión también habilita la consulta de Recursos desde el chat.

Los archivos y las fichas se guardan en Supabase. La página sube los archivos directamente a Storage, y usa cargas reanudables para los de más de 6 MB. Las descargas usan enlaces privados de corta duración. El editor web en Vercel guarda cambios de hasta 4 MB de texto.

En desarrollo, si ejecutas la app sin las variables de Supabase, los archivos se guardan en `app/.recursos/`. Los documentos subidos localmente se pueden volver a cargar desde el despliegue para guardarlos en Supabase.

## Añadir datos

- Empresa nueva: copia una ficha de `brain/crm/empresas/` y ajusta el frontmatter.
- Correo, propuesta o evento: sigue el formato de los archivos de `brain/correos/`, `brain/propuestas/` y `brain/calendario.md`.
- Reunión nueva: `brain/reuniones/AAAA-MM-DD-empresa.md` con las secciones Acuerdos y Pendientes (`- [ ]` abierto, `- [x]` hecho).
- Capacidad nueva: crea `brain/.claude/skills/<nombre>/SKILL.md`. Se carga sola.
