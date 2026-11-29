# Mycelium: entrega del rediseño al equipo

Esta carpeta contiene el proyecto completo de la rama `codex/leo-diseno-onboarding`, con la interfaz, módulos y demo que se publicaron en https://mycelium-ventas-ui.vercel.app. No es una exportación estática: incluye el código para seguir desarrollando y ejecutar sus rutas de servidor.

## Ejecutar esta versión

1. Instalar Node.js y npm. Esta entrega se verificó con Node.js 26.13.1; la versión de Next es 16.4.6.
2. Abrir una terminal en la carpeta `Mycelium` que se extrajo del ZIP.
3. Entrar a la aplicación e instalar las dependencias exactas del lockfile:

```powershell
cd .\app
npm.cmd ci
```

4. Crear el archivo `app/.env.local` con esta línea para activar la misma demo y datos del despliegue visual:

```dotenv
NEXT_PUBLIC_PITCH_DEMO=1
```

5. Desde `app`, ejecutar:

```powershell
npm.cmd run dev
```

Abrir http://localhost:3000/demo y pulsar **Entrar como Laura y reiniciar recorrido**. Para probar la bienvenida y el wizard, entrar a http://localhost:3000/onboarding. Ejecutar npm desde `app`, donde está `package.json`, no desde la carpeta del usuario.

Para compilar y ejecutar en modo producción, conservar la variable del paso anterior:

```powershell
npm.cmd run build
npm.cmd run start
```

## Qué incluye

- Identidad de Mycelium, fuentes y avatares locales, modos claro/oscuro y superficies glass/neumórficas.
- Bienvenida con isotipo de partículas, onboarding por rutas y áreas, módulos y tablero de perfil.
- Cartera y detalle de clientes, fuentes consultables y estados comerciales.
- Briefing, Seguimiento y Reactivación con conversaciones independientes. Cada uno conserva historial y borrador durante la navegación; cambiar de módulo cancela la petición y detiene la voz anterior. Recargar borra esa memoria de chats.
- Truffle sin contraseña para la demo: texto progresivo, dictado en vivo con envío por pausa y voz únicamente cuando se pregunta por voz.
- Respuestas separadas en «Lo que dicen los datos» y «Mi sugerencia», con reglas comerciales, canal/fecha y reconocimiento de información faltante.
- Briefing completo de Casa Verde precargado, solicitud de descuento, borradores y aprobaciones simuladas, pendientes de Café Altura y ranking de reactivación.
- Tour guiado ajustado a móvil, menú compacto y animación de Pregúntale hacia el input.
- PWA instalable, pantalla de reconexión y favicon/isotipo verde sobre negro.
- Mapa 3D y Recursos conservados en `/mapa` y `/recursos`. Se retiraron sus accesos del menú por decisión de diseño.

## Archivos que deben permanecer juntos

- `app/`: Next.js, componentes, estilos, activos y rutas API.
- `brain-pitch/`: fuentes ficticias del recorrido de Laura y Marina, con escenario del 30 nov 2026 y reunión de Casa Verde el 1 dic.
- `brain/`: datos y reglas originales del equipo; no se sustituyeron por los de la demo.
- `supabase/`: configuración/esquemas originales del repositorio.
- `REDISENO_UI.md`, `DEMO_PITCH.md` y `TRUFFLE_VOZ.md`: decisiones visuales, recorrido y funcionamiento del asistente.

No copiar únicamente `app`: las rutas del servidor leen las carpetas de datos que están un nivel arriba.

## Voz e IA: configuración separada del código

El ZIP no contiene las claves personales de Leo. La interfaz, el onboarding y los casos preparados funcionan sin ellas. El dictado/voz y las preguntas adicionales necesitan `SOL_API_KEY` y `GEMINI_API_KEY` en el servidor que ejecute esta copia.

Quien despliegue debe configurar sus propias variables de entorno privadas, o acordar el uso de un backend autorizado. No copiar credenciales al repositorio. Los nombres y opciones están en `app/.env.example`; el comportamiento actual se explica en `TRUFFLE_VOZ.md`. Ya no se utiliza `ASSISTANT_ACCESS_CODE` para pedir contraseña.

Si se desea usar el backend compartido para Recursos, añadir opcionalmente:

```dotenv
TEAM_API_ORIGIN=https://hackhaton-30x-grupo5.vercel.app
```

Con `NEXT_PUBLIC_PITCH_DEMO=1`, solo Recursos usa ese proxy; los datos del recorrido comercial provienen de `brain-pitch/`. Las aprobaciones y envíos del pitch son simulados y no envían mensajes externos.

## Desplegar esta copia en Vercel

- Crear o seleccionar el proyecto del equipo, vinculado a su repositorio.
- Elegir `app` como Root Directory y habilitar archivos fuera de esa carpeta (Include source files outside of the Root Directory).
- Usar `npm run build` como build y Next.js como framework.
- Configurar `NEXT_PUBLIC_PITCH_DEMO=1` durante el build y en el entorno de ejecución para conservar este recorrido.
- Configurar las claves del servidor si se habilitará voz/Gemini. Para Recursos compartidos, configurar la variable opcional anterior.
- Desplegar y probar `/demo`, onboarding y los tres casos.

La carpeta `.vercel` del proyecto personal no se incluye: esta entrega no vincula a los colegas con la cuenta o el proyecto de Leo.

## Trabajar con Git en lugar del ZIP

El ZIP facilita entregar una copia completa, pero para colaborar y conservar historial es preferible clonar la rama publicada:

```powershell
git clone --branch codex/leo-diseno-onboarding https://github.com/ArianRM/hackhaton-30x-grupo5.git
cd hackhaton-30x-grupo5
git switch -c equipo/continuacion-ui
```

Después seguir los pasos de instalación desde `app`. Para llevar los cambios a la liga oficial del equipo, revisar e integrar la rama mediante Pull Request a `main` y desplegar en su proyecto. El ZIP no incluye `.git`; no conserva historial ni sustituye ese proceso de integración.

## Contenido excluido de la entrega

Se exportan los archivos versionados por Git. Quedan fuera `.git`, `.vercel`, `.env.local`, claves, `node_modules`, compilaciones `.next*`, estados locales, capturas y pruebas temporales. Las dependencias se reconstruyen con `npm ci`.
