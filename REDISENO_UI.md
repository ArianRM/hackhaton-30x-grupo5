# Rediseño UI de Leo · Forest Floor

Rama actual de trabajo: `codex/leo-diseno-onboarding`, creada desde `codex/leo-ui-forest-floor`. Incluye el `main` del equipo en `e9f3d64`. La rama anterior conserva la versión de diseño previa.

## Actualización del repositorio y onboarding

Se integraron los avances del equipo hasta `e9f3d64`, incluyendo Recursos en Supabase, Cerebro, Mi espacio, selección de módulos, recomendaciones, el tour guiado y los flujos Rescatar, Retomar y Preparar. Primero se incorporó el onboarding original y después el usuario pidió rediseñar su bienvenida. Las preguntas, rutas, módulos, permisos y recomendaciones siguen siendo las del equipo; `lib/onboarding.ts`, `lib/recommendations.ts` y `lib/workspace.ts` no se modificaron respecto de ese commit.

### Wizard compacto y tablero de perfil

El fondo es un degradado crema/musgo de movimiento lento, con desplazamiento suave según el puntero desde la bienvenida. El recorrido 3D se retiró; únicamente el logo inicial conserva sus partículas. Los pasos usan iconos SVG, tarjetas de selección con marca de estado y una burbuja de doble check para las respuestas múltiples. En áreas se muestran en círculos las imágenes oficiales del press kit: Truffle, Reishi, Spore, Shiitake, Bolete, Myko, Cordy y Enoki, siempre junto al nombre escrito del área.

El avance se presenta en un panel verde translúcido con iconos y pasos seleccionables. En móvil se convierte en una fila de puntos accesibles con las mismas acciones. Los formularios, módulos y resumen se ajustan a la altura disponible; las pantallas pequeñas o bajas paginan las opciones dentro del paso en lugar de requerir desplazamiento de página. El nombre usa un único botón Continuar y admite Enter. Se conservan las rutas, borradores, validaciones y respuestas del equipo.

El resumen final es un tablero con pestañas de tablero, perfil y fuentes/permisos. El anillo indica la proporción real de preguntas respondidas, no una puntuación de rendimiento. Las métricas muestran módulos seleccionados y fuentes autorizadas. Las recomendaciones y sus bloqueos provienen de la lógica existente. Los degradados de pendientes indican fuentes que aún no se autorizaron; pueden ajustarse desde la pestaña correspondiente. Este tablero se muestra solo al final del onboarding; no se trasladó al inicio ni se añadió un botón externo de perfil.

Verificación: controles sin recortes en 1366×768, 390×844, 360×720 y 320×667; personajes cargados, selección múltiple, regreso a preguntas, pestañas del tablero y cambios de fuentes. También se recorrieron las dos rutas completas con persistencia del perfil, borrador, módulos y tour. Las pruebas no escribieron en los datos compartidos del equipo.

### Bienvenida de partículas

La entrada muestra únicamente el logo oficial, el selector de tema y Comenzar. `ParticleWelcome.tsx` muestrea el SVG real en canvas y convierte su silueta en puntos con conexiones cercanas. Los puntos se reúnen al entrar, reaccionan al puntero y regresan a su posición; Comenzar los dispersa durante 900 ms antes de continuar al flujo existente y enfocar el encabezado de la siguiente pantalla. Los borradores existentes se conservan.

El tema está compartido entre el onboarding y la aplicación con `ThemeProvider`; cambia la variante oficial del logo y los colores del canvas y del botón. La navegación de fondo queda inerte durante el onboarding. El canvas limita la densidad en móvil, el factor de píxeles y el dibujo a 30 cuadros por segundo; pausa el dibujo con la pestaña oculta y libera sus eventos al salir. Movimiento reducido presenta la figura sin movimiento y avanza sin esperar la dispersión. Se comprobaron ambos temas, interacción, transición, foco y pantallas de 320 y 390 px.

Se conservaron la identidad, la pastilla y menú móvil, los SVG del usuario, Truffle en el chat, el campo fijo y la conexión al backend compartido. Se adaptaron las rutas, los contadores, el contexto de visualizaciones y las referencias del tour a las nuevas funciones. La lectura de datos usa ahora el hook y los permisos actuales del equipo, incluidos los cambios tras aprobar una acción.

Validación: compilación de producción correcta; recorrido de las dos rutas del onboarding (escritorio y móvil), reanudación del borrador, siete fuentes, persistencia de nombre y módulos, arranque/cierre del tour, Mi espacio, Cerebro y Rescatar. La conversación de comprobación usó una respuesta simulada, sin aprobar acciones ni cargar archivos en el backend compartido.

GitHub ya concede permiso de escritura a `LeonardoRuptline`. La rama está publicada en `origin/codex/leo-diseno-onboarding` y tiene seguimiento remoto. No se hizo push a main ni se abrió un PR.

Los cambios futuros se hacen en esta rama y se publican con `git push`. Para incorporar avances, usar `git fetch origin` y `git merge origin/main`, resolver conflictos y comprobar el build antes de publicar. Integrar en main se hace después mediante un pull request revisado por el equipo.

## Alcance de esta propuesta

Identidad oficial de https://mycelium-ai.co/press: crema `#FBF9F6`, superficies `#F6F2EB`, tinta `#15140F`, musgo `#556746` y acento decorativo `#A8B59A`. Logotipo y Truffle se incluyen desde el kit oficial, sin alterar el símbolo. Tipografía abierta de respaldo: Inter Tight, Inter y JetBrains Mono; las licencias OFL se incluyen junto a los archivos locales.

La iteración actual conserva la estructura original del equipo: Inicio, Pregúntale, Mapa de información, Onboarding, los tres accesos de Tu equipo, la próxima reunión, cuatro indicadores, los tres casos de uso, Pendientes y Brechas. Se acortaron únicamente textos de apoyo. Las cifras y registros siguen saliendo del mapa existente.

El menú lateral usa iconos con etiquetas visibles al pasar el mouse o enfocar con teclado. El buscador sigue en la cabecera; Pregúntale, campana y selector de tema quedan agrupados a la derecha. Los módulos tienen superficies translúcidas, blur y bordes iluminados. Los controles usan relieve sutil con estado presionado.

El selector claro/oscuro utiliza la animación `LightDark mode.lottie` aportada por el usuario, extraída a `theme-toggle.json`, y el reproductor local Lottie Web 5.13.0 con su licencia MIT. No reproduce en bucle ni guarda la preferencia. Respeta movimiento reducido y tiene un icono de respaldo. Cada tema carga su variante oficial del logo, sin recolorearlo con filtros.

### Detalles de interacción actuales

- Pregúntale usa un degradado verde de la paleta. Al activarlo, el texto se oculta, el icono gira y el control se comprime a una esfera; después navega al chat y aterriza **a la derecha, dentro de la pastilla de entrada**. El acceso de la cabecera se oculta durante la vista de chat.
- El campo tiene un resplandor difuminado que gira lentamente mientras está inactivo. Al enfocarlo o empezar a escribir, el resplandor se detiene y se desvanece. El botón permanece a la derecha; nunca ocupa el centro del campo.
- El selector de tema queda sin caja cuadrada, con área circular de 44 px y un dibujo de menor tamaño. El sol es `#A8B59A` y la luna `#F6F2EB`, con transición de color. Solo se recolorea la animación; los logos oficiales no se alteran.
- El fondo usa capas difuminadas con recorridos de 42 y 53 segundos, de muy poca amplitud. El tema nocturno usa una base cálida `#171510`.
- Movimiento reducido elimina el vuelo y la respiración del fondo y presenta el control directamente en el campo. La navegación sigue funcionando si la animación se interrumpe o no encuentra destino.

La presentación del campo se cambió en `Ask.tsx`; la consulta, el formato de solicitud, los permisos y la lectura de fuentes siguen con la lógica del equipo. `askMotion.ts` y `kinetic-details.css` contienen únicamente interacción visual. El envío se comprobó interceptando la API con una respuesta simulada, sin consumir un modelo real.

Cambios: `app/src/app/layout.tsx`, `app/src/app/page.tsx`, `app/src/components/Shell.tsx`, `app/src/components/ThemeToggle.tsx`, capa `app/src/app/glass-interface.css` y recursos en `app/public/brand/`. La capa anterior `forest-floor.css` se sustituyó por la nueva.

Se conservan las API, el Agent SDK, los permisos, el perfil existente y los documentos de `brain/`. La demo estática de `mycelium.ruptline.com` es un entregable visual separado: su login y sus cambios son temporales; no representa un despliegue de las API de este repositorio.

## Integración del 28 de noviembre de 2026

Se integró `origin/main` en `7633ce4` en esta rama local de diseño. Se incorporaron clientes y fichas comerciales, traspaso, visualizaciones de respuestas, recursos y el mapa interactivo de conexiones con vista de tabla. Se conserva el diseño actual. El onboarding original crea un perfil en el navegador y habilita las fuentes de ejemplo; no crea una cuenta de servidor ni conexiones OAuth reales.

El chat ahora ocupa el alto disponible y solo desplaza la conversación: el campo permanece visible. Se redujeron los filtros de fondo y se comparten las lecturas simultáneas del mapa por conjunto de fuentes, sin mantener una caché que mezcle permisos.

La compilación de producción ya pasó con `.next-verify`. Sobre esa compilación pasaron las pruebas de onboarding completo y reinicio, grafo con 30 nodos, tabla, ficha de Andina Retail, apertura de Recursos, animación del botón y tema. El campo fijo se verificó en 1440, 768 y 390 px sin desplazamiento del documento. Las respuestas de chat se simularon durante estas pruebas; no se llamó a un modelo real.

Vercel CLI 68.0.0 está instalada y autenticada como `dgleonardogomez-8578`. Se instaló el plugin oficial en el ámbito del usuario de Codex y se autenticó el MCP global `https://mcp.vercel.com`. El acceso a Ruptline ya funciona después de la autorización.

## Publicación y backend compartido

### Iconos y conversación con Truffle

La navegación se refinó después: cada acceso comercial tiene una superficie circular propia y mayor separación vertical. En móvil, los seis módulos generales están en el desplegable «Menú» de la cabecera; la barra inferior contiene únicamente los cuatro accesos comerciales con sus nombres visibles. El desplegable indica la ruta actual, cierra al navegar, al pulsar Escape y al tocar fuera. La barra respeta el área segura inferior y el campo de chat queda por encima. Comprobado en 320, 360 y 390 px y escritorio de altura reducida, en ambos temas.

Se incorporaron los SVG proporcionados por el usuario sin modificar sus trazos ni colores: `opportunity-radar.svg` para Prospección, `customer-360.svg` para Seguimiento y `meeting-intelligence.svg` para Preparación. Los tres accesos y Truffle · Ventas comparten una pastilla vertical en escritorio y horizontal en móvil. La pastilla usa el negro de la identidad en modo claro y blanco cálido en modo oscuro; conserva destinos, contadores y etiquetas al pasar el cursor.

El chat vacío presenta a Truffle centrado, con bienvenida y sugerencias basadas en las fuentes conectadas. Al comenzar una conversación, la bienvenida deja lugar a los mensajes del usuario a la derecha y a las respuestas de Truffle con avatar y nombre a la izquierda. Reiniciar devuelve la bienvenida. Se conservan el envío, las visualizaciones, las citas, exportación, feedback y el campo fijo.

Validación: compilación de producción correcta y pruebas en navegador a 1440, 768, 390 y 360 px. Verificados ambos temas, SVG cargados, bienvenida, posición de los mensajes, citas/acciones, reinicio y estado de error. Las respuestas se simularon para estas pruebas visuales; no se modificaron datos del backend del equipo.

Publicado en **https://mycelium-ventas-ui.vercel.app**, proyecto separado `mycelium-ventas-ui` de Ruptline, raíz `app/`. El usuario confirmó reutilizar **https://hackhaton-30x-grupo5.vercel.app** como backend. La variable de servidor `TEAM_API_ORIGIN` activa una reescritura de `/api/:path*` antes de las rutas locales, conservando consultas, métodos y cuerpos. Sin esa variable el repositorio mantiene sus API locales originales. No se copiaron claves de Anthropic ni se creó otro almacenamiento.

Los cambios de interfaz viven en esta rama; las API y los datos se comparten con el equipo. Subir recursos o enviar correcciones desde esta publicación actúa sobre ese backend compartido. Las pruebas realizadas no cargaron archivos ni enviaron correcciones al servidor del equipo.

Verificación sobre la publicación real: onboarding de seis preguntas, cinco fuentes, validación, perfil persistente y reinicio; grafo de 30 nodos, vista de tabla, expediente de Andina Retail y apertura de Recursos. Las API de mapa, grafo, clientes y recursos devolvieron datos idénticos a los del backend original. También pasaron tema claro/oscuro, vuelo del botón al extremo derecho de la pastilla, detención del brillo al enfocar y campo fijo en 1440, 768 y 390 px, sin errores de JavaScript.

**Bloqueo del asistente:** una petición real mínima a `/api/chat` devolvió HTTP 500 tanto en el backend original como a través de la interfaz nueva. Una petición vacía al backend devolvió correctamente 400; el fallo aparece al intentar iniciar una consulta válida. No se conoce la causa sin los logs del proyecto del equipo. No se debe afirmar que el asistente real funciona ni atribuir el fallo a una clave ausente sin evidencia. Las pruebas de envío de UI usan respuestas simuladas y no sustituyen esta comprobación real.

La edición de `.doc` sigue dependiendo del servicio Windows/Word descrito por el equipo; no se implementó una alternativa. La carga y edición real de archivos no se comprobaron contra el servidor compartido para evitar alterar sus datos.

El subdominio `mycelium.ruptline.com` sigue en el hosting. Vincularlo a Vercel fue rechazado por la revisión automática porque la autorización de publicación separada no cubría reemplazar esa demo. Se solicitó autorización explícita antes de cambiar dominio o DNS. No se deshabilitó la protección de despliegues ni se creó un enlace que la omita.

## Verificación anterior a la integración

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit`, sin errores.
- Next en modo desarrollo, puerto 3001, con respuestas HTTP 200.
- Navegación por `/`, `/mapa`, `/onboarding` y `/preguntar`, en 390, 768 y 1440 px, sin desbordamiento de página.
- Apertura de fuente en panel lateral y bloqueo de una fuente desconectada por la API existente.
- Sin errores de JavaScript ni aviso de hidratación en el navegador limpio de la prueba.
- Temas claro y oscuro, animación completa, movimiento reducido, etiquetas con hover y alineación derecha de los controles: comprobados en navegador.
- Se verificó la carga efectiva de las imágenes visibles, no solo la ausencia de errores de JavaScript. La demo del hosting devolvía `403` porque su carpeta `assets/` tenía permisos `700`; se corrigió a directorios `755` y archivos `644`.
- Se comparó la estructura con la base `31adfe2`: cuatro indicadores y tres casos de uso conservados. API, librerías de datos y `brain/` siguen sin diferencias respecto de esa base.
- En una verificación anterior, Turbopack falló al crear un proceso auxiliar de CSS. La compilación de producción posterior a la integración sí pasó, como se indica arriba.

No se probó una consulta real a Claude ni se enviaron correcciones a la API de feedback.

## Revisar sin afectar a otra persona

Esta rama vive en una copia independiente. La carpeta original `C:/Users/Leo/hackhaton-30x-grupo5` se revisó limpia en `main` y no se modificó.

Para ver la propuesta, desde PowerShell:

```powershell
cd 'C:\Users\Leo\Documents\ChatGPT\Mycelium\equipo-mycelium\app'
npm.cmd install
npm.cmd run dev -- --port 3001
```

Abrir http://localhost:3001. El puerto 3000 de la copia original queda disponible para comparar. No copiar `.env` ni claves al repositorio. Si se desea probar el asistente real, configurar las variables locales siguiendo el README del equipo.

Para compartir, publicar una rama de trabajo y abrir un pull request contra `main`. Revisar primero `git status`, verificar el build y no subir `.env`, `node_modules`, `.next` ni secretos. Si la cuenta no tiene permisos de escritura, compartir esta rama mediante un fork o un bundle local. La propuesta se publica en la rama `codex/leo-diseno-onboarding` y en el proyecto separado `mycelium-ventas-ui` de Vercel. No se modifica `main`.


## Tablero de contexto y avatares

El resumen del onboarding reúne perfil, módulos, fuentes, permisos y recomendaciones dentro de un solo tablero, sin pestañas. El encabezado destaca el agente del área, su nombre y el nombre y puesto del empleado. Los degradados utilizan musgo #556746, salvia #A8B59A, niebla #C8D0BD, crema #F6F2EB y arena #D9D1C2. El indicador circular representa respuestas compartidas; las fuentes se autorizan o revocan directamente en el tablero. En móvil y tableta el contenido interior se puede recorrer, manteniendo visibles el encabezado y el acceso final al espacio. Se conservan el guardado del borrador, la edición de respuestas y módulos, las restricciones y recomendaciones del equipo.

Cada módulo y etapa tiene un SVG semántico propio. El comienzo del onboarding presenta «Tu perfil» sin imagen ni firma de un asesor. Los personajes aparecen al elegir área; Truffle sigue siendo el nombre del módulo comercial.

Los ocho avatares locales se sirven en WebP de 160 × 160: 30,506 bytes en conjunto, frente a 1,336,994 bytes de los JPEG originales (reducción aproximada del 97.7%). Se precargan tras el primer segundo del onboarding; se mantienen los originales para otros usos. El chat y la navegación también usan la miniatura ligera de Truffle.


## Sincronización con el equipo · 28 de noviembre de 2026

La rama de diseño integra `origin/main` hasta `18911f0` mediante un merge, conservando la relación de historial para próximas actualizaciones. La lógica en `app/src/lib`, las API y `brain/` coincide con esa versión del equipo.

Se incorporan la eliminación de «Trabaja con» del onboarding y su limpieza en perfiles anteriores; los nombres Briefing de cliente, Seguimiento de compromisos y Reactivación de cuentas; la nueva página Mis clientes con filtros y redirección desde /clientes; Mi espacio simplificado; el tour actualizado; las etiquetas libres y los mensajes de respuestas vacías en Recursos; y el briefing precargado de Casa Verde. Las miniaturas, los temas, la cápsula de ventas, las animaciones y el tablero final unificado se conservan. La página Mis clientes usa la estructura funcional del equipo con las superficies Forest Floor.

Validación: compilación de producción y ESLint; ambas rutas completas del onboarding, reanudación del borrador, tour, chat simulado y tablero en cinco tamaños. La prueba de Recursos intercepta la carga y las respuestas para no escribir archivos en el backend compartido. La demo precargada se comprueba sin llamar a un modelo de IA.


## Cápsula de ventas y claridad del tour

La cápsula se ancla abajo, con margen y separación respecto de los accesos superiores. Conserva en ambos temas un degradado muy leve: musgo #556746 hacia una mezcla con solo 12% de salvia #A8B59A. En pantallas de poca altura se compactan los espacios para mantener visibles todos los accesos. Los tres accesos usan círculos crema permanentes e iconos semánticos nuevos: calendario para Briefing (#8847ED), lista de compromisos para Seguimiento (#4073E9) y cuenta con flecha de retorno para Reactivación (#68AD70). Los SVG originales entregados se conservan en los archivos de marca.

El tour excluye el desenfoque global de los diálogos: muestra una sombra suave alrededor de un marco verde, manteniendo nítida el área seleccionada. La tarjeta tiene fondo legible, adapta su posición a la altura del contenido y permite recorrer su interior cuando el espacio es reducido. La detección ignora copias ocultas del prerenderizado; en móvil, un destino que está dentro del menú señala el botón visible del desplegable.


## Mi espacio sobre el fondo de trabajo

`/espacio` reutiliza `OnboardingSummary` en su variante `workspace`: no renderiza el contenedor exterior del onboarding ni el botón de finalizar su configuración. El encabezado, indicadores, perfil, módulos, círculo de contexto y fuentes se distribuyen directamente en el espacio de trabajo. Las superficies neumórficas se limitan a indicadores y controles individuales; Fuentes y permisos no tiene una tarjeta adicional detrás.

Las fuentes se guardan directamente en el perfil y la edición de respuestas o módulos abre el onboarding con un borrador del perfil actual. El contexto detallado se conserva en un desplegable sin tarjeta exterior. Se mantienen el tour y el reinicio con confirmación. Los perfiles antiguos sin respuestas originales conservan nombre, rol, área y contexto al preparar la vista y su edición.


## Clientes: filas y ficha de trabajo

Mis clientes conserva filtros, fuentes, reuniones y enlaces del equipo; la lista se presenta sin tarjeta exterior, con columnas, separadores, iniciales y hover. La próxima reunión usa un degradado musgo con todos los textos en crema.

La ficha distribuye historial, acuerdos, cuenta, contactos y cotizaciones mediante secciones con líneas, iconos y accesos internos. Los estados de alerta tienen fondos cálidos; las reuniones agendadas, fondo verde y texto claro. El avance conserva las cuatro etapas del equipo, con una línea continua: prospecto/perdido en naranja, cotización y negociación en ámbar, cliente en verde. La longitud corresponde a etapas alcanzadas, no a probabilidades de venta. Las citas y restricciones de Finanzas se conservan.

Se verifican los cuatro clientes del ejemplo, filtros, hover, fuentes, enlaces a casos, temas y ausencia de desbordamiento en escritorio, tableta y móvil. Las cuatro etapas se comprueban con respuestas locales interceptadas; no se escriben datos en el backend compartido.


## Mapa de conexiones en 3D

El mapa ocupa el espacio de trabajo sin tarjeta exterior ni scroll de página. El título y los filtros quedan arriba a la izquierda; las siete fuentes se muestran en una pastilla glass vertical a la derecha con información al hover o foco. Los módulos compactos de guía y brechas abren el contenido completo sin perder datos; la tabla y los paneles de detalle tienen su propio desplazamiento cuando hace falta.

La geometría es una red orgánica tridimensional determinada por las relaciones reales del backend, con grupos de clientes, documentos, contactos, responsables y fuentes compartidas. No se inventan conexiones para completar una esfera. El arrastre gira todo el volumen en profundidad, incluyendo al iniciar sobre un punto; un clic abre su detalle. Flechas del teclado, rueda y botones permiten girar, acercar y centrar. La simulación se calcula una vez por cambio de datos; no hay una animación continua en reposo.

Los puntos conservan jerarquía por tamaño y los tonos de la marca, sin contornos. La proyección, escala y opacidad distinguen profundidad; las etiquetas evitan superposiciones priorizando clientes y el elemento seleccionado. Se conservan filtros, búsqueda, alertas, fuentes originales y permisos. En móvil la guía y brechas se compactan en dos botones y el encuadre reserva espacio para la navegación inferior.

La bienvenida del agente se adapta mediante consultas de altura del contenedor del historial. En vistas compactas el avatar se alinea con el título y los accesos conservan sus nombres accesibles. El compositor sigue fijo y el historial comienza arriba cuando todavía no hay mensajes, evitando el recorte inicial del personaje. El chat con respuestas conserva el seguimiento del final de la conversación.


## Pitch comercial coherente

`/demo` prepara explícitamente el perfil de Laura y reinicia el recorrido. La copia `brain-pitch/` alinea personajes, cantidades, fechas y política comercial sin alterar `brain/`. La activación `NEXT_PUBLIC_PITCH_DEMO=1` conserva las lecturas de Recursos en el backend del equipo y usa los datos locales para el recorrido.

La solicitud a Martín usa superficies glass y tonos de la marca. Exige autorización del empleado antes de habilitar una decisión simulada de Finanzas, muestra sus fuentes y conserva el resultado en la cartera y en el navegador. Incluye rechazo, edición, recarga y reinicio. La ficha técnica de Café Altura es un documento ficticio consultable, adjunto al envío simulado; al autorizarlo se completa el pendiente local. Ver `DEMO_PITCH.md`.


## Voz de Truffle y preguntas adicionales

El compositor despliega un micrófono circular a la izquierda del botón que llega desde Pregúntale. Transcribe en vivo y envía una vez tras la pausa de voz, sin selector ni panel adicional. Las preguntas escritas reciben solo texto; las dictadas reciben texto y voz. Las respuestas avanzan progresivamente conservando el contexto y el seguimiento del historial. La sesión privada se recuerda durante 30 días, con superficies glass y controles neumórficos. La sesión privada conserva las claves fuera del navegador y del repositorio. Gemini responde seguimientos del caso ficticio con fuentes autorizadas, sin ejecutar acciones. Ver `TRUFFLE_VOZ.md`.

## Ajustes de experiencia móvil

El encabezado móvil conserva Pregúntale y su transferencia al compositor. La pastilla inferior se compacta a 63 px de alto (más el margen seguro del dispositivo), conservando etiquetas y los tres casos. Inputs de 16 px evitan el zoom automático al enfocar. El viewport mantiene escala uno y los gestos de página se limitan a desplazamiento; las preferencias de accesibilidad del sistema pueden prevalecer. La altura del chat sigue visualViewport al abrir el teclado.

El mapa recupera espacio al compactar título, búsqueda y filtros en una fila desplazable. Las fuentes se despliegan desde un control arriba a la derecha, manteniendo su menú vertical en escritorio. Un dedo gira la red; dos dedos cambian su escala sin ampliar la página. Se mantienen botones de zoom y centrar, tabla, selección y documentos.

El tour utiliza coordenadas numéricas y limita cada tarjeta al alto visible, incluso durante el desplazamiento al objetivo. Se elimina la animación que reemplazaba el transform de centrado del primer paso. Verificados sus once pasos en 320×667, 390×844 y 430×932, con navegación táctil y sin desbordamiento horizontal.

## Instalación PWA

La plataforma publica manifest.webmanifest con nombre, identidad, iconos PNG de 192/512 px y un icono maskable. El icono Apple de 180 px y los metadatos appleWebApp permiten abrir desde la pantalla de inicio en modo standalone, sin la barra de direcciones ni controles de pestañas. Las barras del navegador siguen existiendo al abrir un enlace normal en una pestaña; se debe entrar desde el icono instalado. La interfaz respeta las áreas seguras del dispositivo.

En iPhone: Compartir → Añadir a pantalla de inicio, con Abrir como app activado cuando se ofrezca. En Android/Chrome: menú → Instalar aplicación o Añadir a pantalla de inicio. No requiere una tienda de aplicaciones.

El service worker se registra en HTTPS y solo guarda una pantalla de sin conexión y su icono. Clientes, conversaciones, documentos, API y audio continúan por red y no se guardan en Cache Storage. Sin conexión se muestra una pantalla de reconexión; no se simula que la IA o los datos estén disponibles. El service worker se actualiza sin caché HTTP y elimina únicamente versiones antiguas de su propio caché.

Comenzar utiliza un SVG de trazo con currentColor en ambos temas y tamaños, eliminando el glifo que algunos móviles mostraban como emoji.

## Asistente comercial sin contraseña

La voz de la demo es pública, sin código ni diálogo de activación; las claves siguen en el servidor personal. Truffle estructura cada respuesta en «Lo que dicen los datos» y «Mi sugerencia». El modelo devuelve hechos y referencias separados de la recomendación; el servidor valida las fuentes y añade su canal y fecha. No se permiten escenarios inventados para cubrir información ausente. El briefing precargado incorpora objetivo, objeciones según historial y respuestas sugeridas; seguimiento conserva borrador y aprobación; reactivación explicita ranking, motivos conocidos y datos faltantes. Ver TRUFFLE_VOZ.md.

## Conversaciones independientes por caso

Briefing, Seguimiento, Reactivación, Traspaso, el chat general y Cerebro tienen historial, borrador y sesión separados en memoria del navegador. Cambiar de módulo desmonta el chat anterior, cancela su petición y detiene grabación y reproducción; una respuesta pendiente no puede bloquear ni aparecer en el módulo nuevo. La pregunta interrumpida vuelve al borrador al regresar, mientras las respuestas completas se conservan durante la navegación. Volver a una respuesta de voz guardada no inicia otro TTS ni reproducción automática. «Nueva» vacía únicamente el chat activo; reiniciar la demo limpia todos. Recargar la página borra esta memoria, sin guardar conversaciones en el servidor o en almacenamiento persistente.

El contexto enviado a Gemini incluye el caso activo y solo su historial. Cambiar de empleado o permisos de fuentes separa también la conversación. La pastilla marca el módulo activo y el compositor indica su nombre. Recursos y Mapa de información se retiraron del menú de escritorio y móvil a petición del usuario; sus rutas y funcionalidades siguen disponibles por enlace directo.
