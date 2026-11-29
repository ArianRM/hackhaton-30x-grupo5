# Voz e IA privadas de Truffle

## Dónde configurar las claves

En el proyecto de Vercel personal, no en el repositorio del equipo: Settings → Environment Variables → Type **Secret** → Production.

- `SOL_API_KEY`: clave de Sol.
- `GEMINI_API_KEY`: clave de Google AI Studio.
- `ASSISTANT_ACCESS_CODE`: contraseña privada de al menos 16 caracteres para activar una sesión de voz e IA. No es una API key. Solo se comparte con las personas autorizadas a usar tus créditos.
- Opcional `SOL_VOICE_ID`: ID real del catálogo para fijar la voz del personaje. También se puede elegir una voz del catálogo en la interfaz.
- Opcional `GEMINI_MODEL`: predeterminado `gemini-3.5-flash-lite`. No hay cambio automático a otro modelo. Su disponibilidad y cuota gratuita dependen de Google y del proyecto.
- Opcional `ASSISTANT_SESSION_SECRET`: secreto independiente para firmar sesiones. Si se omite, la firma deriva de las credenciales privadas del servidor.

Después de guardar cambios hace falta desplegar de nuevo. Nunca uses `NEXT_PUBLIC_` para estas claves ni las pegues en el chat. El código de acceso se escribe únicamente en el diálogo privado de la plataforma. Mantén el acceso administrativo de Vercel bajo tu control: una persona capaz de cambiar el código desplegado podría utilizar sus variables, aunque el panel no revele su valor.

Para desarrollo, usar `app/.env.local` (ignorado por Git), tomando los nombres vacíos de `.env.example`. No copiar valores al archivo de ejemplo.

## Flujo

El botón Pregúntale mantiene la transición al compositor. Una vez colocado, aparece un botón circular de micrófono a su izquierda, dentro de la pastilla. Las animaciones respetan movimiento reducido.

1. Abrir las opciones de voz y activar la sesión con el código privado.
2. Grabar una pregunta de hasta 45 segundos. Al terminar se transcribe con Sol y el texto queda editable: nada se envía al chat automáticamente.
3. Enviar la pregunta. Los tres casos preparados del pitch se conservan; los seguimientos adicionales pasan al asistente privado con Gemini.
4. Activar o desactivar Escuchar respuestas, elegir una voz real del catálogo y detener la reproducción cuando se desee. Si el navegador bloquea autoplay, el audio preparado muestra Reproducir sin generar otra petición de voz.

TTS conserva el stream binario MP3 y sus cabeceras. El navegador reproduce incrementalmente mediante MediaSource si admite `audio/mpeg`; en otros navegadores descarga la respuesta completa antes de reproducir. Los textos largos se separan por frases, sin leer el JSON de las visualizaciones. La grabación usa MediaRecorder y se transcribe después de detenerla: no es STT en vivo. Los recursos del micrófono, audio y peticiones se cierran al cancelar, salir de la pantalla u ocultar la página.

## Protección y límites de la demo

`/truffle-api/*` es un backend del propio despliegue, fuera de `/api/*`, cuyo proxy pertenece al equipo. No manda las claves al navegador, al backend compartido ni al repositorio. Los SDK oficiales son `buildsol` y `@google/genai`.

Las operaciones privadas exigen cookie firmada HttpOnly, SameSite=Strict, de una hora, y origen de la propia plataforma. No hay claves en localStorage; allí solo se guarda la selección de voz. La preferencia de escucha vive en sessionStorage. El perfil ficticio del onboarding no concede acceso a estas API.

Límites por sesión y por instancia activa del servidor: 9.000 caracteres TTS por hora, seis transcripciones y 24 preguntas adicionales por hora; desbloqueo limitado por IP y límite global por minuto. No son cuotas distribuidas: nuevas instancias o sesiones pueden tener contadores independientes. Para límites duros de gasto usa también los controles del proveedor; un despliegue multiusuario real necesitará autenticación individual y contadores compartidos.

La grabación se limita a 3 MB y formatos verificados. No se reintentan automáticamente peticiones facturables. Una cancelación posterior al comienzo del procesamiento puede conservar el cobro del proveedor. Sol usa créditos por caracteres para voz y saldo USD separado para transcripción; un saldo de voz no garantiza STT disponible.

Gemini recibe solo documentos autorizados del escenario ficticio de Casa Verde, Café Altura, Hostal La Ceiba y Panadería Trigal. No recibe las claves ni detalles de Finanzas. Las respuestas se validan como JSON, se rechazan fuentes no incluidas y bloques de acciones, y los supuestos se identifican como hipotéticos. El modelo no envía mensajes, aprueba descuentos ni modifica el estado. Las acciones del pitch siguen pasando por sus botones explícitos de simulación.

## Verificación

Los contratos binarios, errores, validación, cookie, origen, cuotas, fuentes y respuestas estructuradas se prueban con mocks; no requieren claves. El navegador comprueba la animación, grabación real de prueba del navegador, revisión antes de enviar, cierre de pistas, permisos denegados, selección de voz y móvil, con respuestas de servicios interceptadas.

`node scripts/check-private-providers.mjs` es una prueba **opcional y explícita del servidor**, inactiva salvo `RUN_PRIVATE_PROVIDER_CHECKS=1`. Con esa variable usa las claves ya presentes en el servidor y realiza como máximo un TTS breve, una transcripción de ese audio y una respuesta estructurada corta de Gemini. Puede consumir créditos/saldo; no reintenta. Solo imprime estados, tamaño y request ID, nunca credenciales, transcripciones ni respuestas crudas. El informe temporal `.voice-check/` queda ignorado por Git y por el despliegue de archivos locales. No se ejecuta en builds normales.

Fuentes oficiales consultadas: [Sol API](https://www.buildsol.ai/sol-api.md), [SDK Sol](https://github.com/hectordiazgomez/sol-sdks/tree/main/javascript), [Gemini](https://aistudio.google.com/docs/text-generation), [salida estructurada](https://aistudio.google.com/docs/structured-output), [precios](https://aistudio.google.com/docs/pricing), [Secrets de Vercel](https://vercel.com/docs/environment-variables/sensitive-environment-variables).

### Comprobación realizada en Vercel

Una prueba explícita del servidor devolvió MP3 de Sol (27.264 bytes), texto no vacío al transcribir ese audio y salida JSON válida de Gemini 3.5 Flash-Lite. La transcripción reconoció texto pero no coincidió con el nombre propio Truffle; por eso se mantiene la revisión manual antes de enviar preguntas. No se evaluó subjetivamente el timbre de la voz. Los despliegues posteriores usan `RUN_PRIVATE_PROVIDER_CHECKS=0` y no repiten esas llamadas.
