# Recorrido del pitch

Este escenario pertenece al despliegue visual de Leo. No modifica `brain/`, los datos del backend del equipo ni `main`.

## Activación

Compilar y ejecutar con `NEXT_PUBLIC_PITCH_DEMO=1`. La variable debe estar presente durante el build y en el entorno del despliegue. Sin ella se conserva la conexión completa a `TEAM_API_ORIGIN` y el escenario original del equipo.

En modo pitch, las lecturas de cartera, mapa, grafo y fuentes usan `brain-pitch/`. Recursos sigue conectado al backend del equipo. Las respuestas del recorrido son preparadas, sin llamadas al modelo. Los POST de chat, estado y feedback del servidor se rechazan en este modo; las decisiones de demo viven solo en el almacenamiento del navegador.

## Historia única

- Lunes 30 de noviembre de 2026: Laura es la nueva ejecutiva. Marina, su antecesora, salió de la empresa el 27.
- Martes 1 de diciembre a las 10:00: reunión con Paula Ríos de Casa Verde.
- Casa Verde solicita 120 kg al mes. La muestra está recibida según Slack del 25 de noviembre.
- Precio de lista: $17.500/kg. Oferta de Marina en la transcripción del audio del 24: $16.500/kg. Descuento: 5,71%.
- La política del escenario exige autorización de Martín Lagos (Finanzas) entre 5% y 10%. Un precio especial necesita propuesta escrita.
- Café Altura espera la ficha técnica. Drive incluye un documento ficticio de ejemplo para revisar y adjuntar al envío simulado.
- Hostal La Ceiba y Panadería Trigal son dos cotizaciones existentes por recuperar, no ventas cerradas ni oportunidades creadas automáticamente.

## Presentación

1. Abrir `/demo` y pulsar **Entrar como Laura y reiniciar recorrido**. Solo este botón cambia el perfil del navegador; conserva una copia del anterior. Hay accesos al onboarding y para restaurar el perfil.
2. Desde la cartera, abrir el briefing o preguntar: **¿Qué debo saber antes de reunirme con Casa Verde?**
3. Mostrar los chips de llamada, WhatsApp, Drive y políticas. El audio se representa mediante una transcripción de ejemplo: no existe un archivo de audio real adjunto.
4. Revisar o editar la solicitud y pulsar **Autorizar solicitud a Martín**. El estado pasa a pendiente: no equivale a una aprobación de Finanzas.
5. Pulsar **Simular aprobación de Martín**. Aparece **Aprobado por Martín (Finanzas) · 30 nov**. También puede demostrarse el rechazo. La decisión se conserva al volver a la cartera o recargar.
6. Abrir Café Altura, revisar su ficha técnica de ejemplo y autorizar el envío simulado. El pendiente se completa en el navegador y se conserva la referencia adjunta.
7. Mostrar las dos oportunidades en Reactivación de cuentas.

La etiqueta de demo, las fechas fijadas y los botones de simulación son parte del recorrido. No hay login real de Martín, envío por correo/WhatsApp, integración real de cuentas externas ni persistencia compartida. Desconectar una fuente retira sus datos y bloquea las acciones que dependen de ella. Reiniciar el recorrido borra las decisiones locales de la demo.
