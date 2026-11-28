---
name: prospectar
description: Use when the user wants to find commercial opportunities or prospects from the team's history — "¿qué empresas han mostrado interés en X?", "busca oportunidades", "a quién le podemos vender", "prospección", cross-sell or win-back candidates. Reads the catalog, CRM, proposals, emails and meeting notes. NOT for the status of one named client (use estado-cliente) or preparing a specific meeting (use preparar-reunion).
---

# Prospectar

Encuentra oportunidades en el historial. Nada inventado: cada oportunidad sale de un archivo.

## Pasos

1. Lee `memoria/correcciones.md` y `catalogo.md`.
2. Recorre `crm/empresas/*.md` (Glob + frontmatter). Si la pregunta nombra una solución o sector, filtra por `interes` y `sector`.
3. Busca señales en las otras fuentes (Grep por nombre de empresa):
   - `propuestas/`: propuestas perdidas o en revisión (y su `motivo`).
   - `correos/`: frases de "retomamos", "volvemos a llamar", necesidades nuevas.
   - `reuniones/`: "el próximo dolor", necesidades mencionadas.
4. Clasifica cada oportunidad: **Venta cruzada** (cliente con otra necesidad), **Recuperación** (perdido con señal de volver), **Reactivar** (prospecto sin contacto > 60 días), **Similar** (mismo sector que un cliente donde funcionó).
5. Prioriza por fuerza de la señal y valor. Explica **por qué hoy es buen momento** (una fecha o hecho concreto).

## Formato de salida

Bloques visuales de `CLAUDE.md`, sin texto largo entre ellos:

1. `resumen` — titulo "N oportunidades", kpis: cuántas por tipo (venta cruzada, recuperación, reactivar, similar).
2. `oportunidades` — ordenadas por prioridad, con motivo (cita corta), solución, contacto, por qué hoy y fuente.
3. `barras` — solo si hay cifras reales para comparar (por ejemplo días sin contacto por empresa o valor estimado), con el titulo diciendo qué se mide.
4. `correo` — borrador de reactivación para la #1, 4-6 líneas, sin datos inventados.
5. `alertas` — datos que faltan para prospectar mejor.
