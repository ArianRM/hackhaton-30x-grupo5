---
name: prospectar
description: Use when the user wants to find commercial opportunities or prospects from the team's history — "¿qué empresas han mostrado interés en X?", "busca oportunidades", "a quién le podemos vender", "prospección", cross-sell or win-back candidates. Reads the catalog, company cards and meeting notes. NOT for the status of one named client (use estado-cliente) or preparing a specific meeting (use preparar-reunion).
---

# Prospectar

Encuentra oportunidades en el historial. Nada inventado: cada oportunidad sale de un archivo.

## Pasos

1. Lee `catalogo.md` para saber qué soluciones existen y en qué sectores funcionan.
2. Recorre `crm/empresas/*.md` (usa Glob y lee el frontmatter de cada ficha). Si la pregunta nombra una solución o un sector, filtra por `interes` y `sector`.
3. Para cada candidata, busca en `reuniones/` (Grep por el nombre de la empresa) señales de interés: necesidades mencionadas, "el próximo dolor", promesas de volver a llamar.
4. Clasifica cada oportunidad en uno de estos tipos:
   - **Venta cruzada** — cliente actual con una necesidad que cubre otra solución del catálogo.
   - **Recuperación** — `estado: perdido` con una señal de que podría volver.
   - **Reactivar** — `prospecto` sin contacto hace más de 60 días.
   - **Similar** — empresa del mismo sector que un cliente donde la solución ya funcionó.
5. Ordena por valor estimado y por qué tan fuerte es la señal.

## Formato de salida

```
## Oportunidades (N)

### 1. <Empresa> — <tipo>
- **Solución:** <id del catálogo>
- **Señal:** <cita corta> (<archivo>)
- **Valor estimado:** <de la ficha o del ticket típico del catálogo, diciendo cuál>
- **Siguiente paso sugerido:** <una acción concreta>
```

Cierra con una línea: qué datos faltan en el CRM para prospectar mejor (por ejemplo, fichas sin `sector`).
