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

```
## Oportunidades (N)

### 1. <Empresa> — <tipo>
- **Motivo de interés:** <cita corta> (`<ruta>`)
- **Solución:** <id del catálogo> · **Valor:** <de ficha/propuesta, diciendo cuál>
- **Último contacto:** <fecha> (`<ruta>`)
- **Contacto sugerido:** <nombre y cargo> (`<ruta>`)
- **Por qué hoy:** <hecho concreto>

## Borrador de correo para la #1
<correo breve de reactivación, 4-6 líneas, sin datos inventados>

## Brechas
- <dato que falta para prospectar mejor>
```
