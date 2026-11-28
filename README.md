# Asistente comercial — Grupo 5

Chat web para el equipo comercial que responde con el CRM y las reuniones del equipo, siempre citando el archivo de origen:

- **Prospectar** — encuentra oportunidades en el historial (venta cruzada, recuperación, reactivación).
- **Estado del cliente** — qué acordamos con un cliente y qué quedó pendiente.
- **Preparar reunión** — ficha con contexto, historial, objeciones y preguntas sugeridas.
- **Cierre de llamada** — pega la transcripción de una llamada y saca el resumen, las tareas y el email de seguimiento.

## Cómo funciona

```
app/    Next.js: el chat (src/components/Chat.tsx) y la API (src/app/api/chat/route.ts)
brain/  Los datos y el razonamiento
  CLAUDE.md                 reglas del asistente
  catalogo.md               qué vendemos
  crm/empresas/*.md         una ficha por empresa (frontmatter: estado, sector, interes…)
  reuniones/*.md            una nota por reunión (Acuerdos / Pendientes)
  .claude/skills/           prospectar, estado-cliente, preparar-reunion,
                            cierre-de-llamada (de ai-brain-starter, MIT)
```

La API usa el [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) con `cwd` en `brain/`. Carga solo la configuración del proyecto (`brain/CLAUDE.md` y `brain/.claude/skills`), nunca la configuración personal de quien lo ejecuta. Tiene herramientas de solo lectura (`Read`, `Glob`, `Grep`, `Skill`) y un control que bloquea cualquier lectura fuera de `brain/` (`app/src/lib/agent.ts`).

**Los datos de `brain/` son ficticios** (`ejemplo: true`). Reemplázalos con fichas y reuniones reales.

## Ejecutar

```bash
cd app
npm install
cp .env.example .env.local   # pon tu ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

Requiere Node 18.14+. Variables opcionales: `CLAUDE_MODEL` (por defecto `claude-opus-5-5`) y `BRAIN_DIR` (por defecto `../brain`).

## Añadir datos

- Empresa nueva: copia una ficha de `brain/crm/empresas/` y ajusta el frontmatter.
- Reunión nueva: `brain/reuniones/AAAA-MM-DD-empresa.md` con las secciones Acuerdos y Pendientes (`- [ ]` abierto, `- [x]` hecho).
- Capacidad nueva: crea `brain/.claude/skills/<nombre>/SKILL.md`. Se carga sola.
