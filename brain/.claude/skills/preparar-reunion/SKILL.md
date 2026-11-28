---
name: preparar-reunion
description: Use when the user has an upcoming meeting with a client or prospect and wants to arrive prepared — "tengo una reunión con X", "¿qué debería saber antes de reunirme con X?", "prepárame la reunión", "ficha de reunión", "brief para la llamada". Builds a meeting prep sheet from the company card, meeting history and catalog. NOT for a status-only question (use estado-cliente) or a call that already happened (use cierre-de-llamada).
---

# Preparar reunión

Genera una ficha de preparación para que el comercial llegue con todo el contexto en dos minutos de lectura.

## Pasos

1. Encuentra la ficha en `crm/empresas/` (igual que en estado-cliente; si no existe, dilo y ofrece preparar la reunión solo con lo que el usuario cuente).
2. Lee la ficha, todas sus reuniones en `reuniones/` (en orden) y `catalogo.md`.
3. Identifica: quién decide y qué le preocupa a cada contacto, objeciones ya planteadas, pendientes abiertos de ambos lados, y qué soluciones del catálogo encajan con necesidades mencionadas pero aún no ofrecidas.

## Formato de salida (la ficha)

```
# Ficha de reunión — <Empresa>

## Contexto del cliente
<sector, tamaño, estado, valor estimado> (<archivo>)

## Quién es quién
- **<Nombre>** — <rol>. Le importa: <...>

## Historial de interacciones
- <fecha> — <una línea> (<archivo>)

## Necesidades y oportunidades
- <necesidad> → <solución del catálogo>

## Acuerdos y pendientes
- [ ] <quién>: <qué> — <estado>

## Objeciones conocidas y cómo responder
- <objeción> → <respuesta apoyada en datos del catálogo o del historial>

## Preguntas sugeridas
1. ...
2. ...
3. ...

## Objetivo de la reunión
<una frase: qué decisión o compromiso buscar>
```

Las preguntas sugeridas tienen que salir de huecos reales del historial (algo que no sabemos o que quedó abierto), no ser genéricas.
