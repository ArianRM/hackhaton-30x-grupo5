# Voz e IA privadas de Truffle

## Configuración

Las claves se guardan en el proyecto personal de Vercel, Settings → Environment Variables → tipo Secret → Production. Nunca se incluyen en Git, en NEXT_PUBLIC_ ni en el backend compartido.

- SOL_API_KEY: clave privada de Sol.
- GEMINI_API_KEY: clave privada de Google AI Studio.
- ASSISTANT_ACCESS_CODE: contraseña privada de al menos 16 caracteres. Se introduce únicamente en el diálogo de la plataforma.
- SOL_VOICE_ID opcional: voz fija del personaje. Se conserva una selección previa del navegador sin mostrar un selector.
- GEMINI_MODEL opcional: gemini-3.5-flash-lite por defecto, sin cambio automático de modelo. Disponibilidad y cuotas dependen del proyecto de Google.
- ASSISTANT_SESSION_SECRET opcional: firma independiente de sesiones; si se omite deriva de las credenciales del servidor.

Después de cambiar variables hace falta desplegar. Para desarrollo usar app/.env.local, ignorado por Git, y los nombres vacíos de .env.example. Quien pueda modificar el código desplegado también podría utilizar sus variables: conservar el control administrativo del proyecto personal.

## Conversación

Pregúntale mantiene su transición al compositor; el micrófono aparece a la izquierda del botón dentro de la pastilla, sin panel de configuración ni catálogo de voces.

1. Una pregunta escrita recibe solo texto, incluso después de una pregunta por voz.
2. Al pulsar el micrófono empieza la transcripción en vivo. Si falta activar la sesión privada, se pide el código una vez y continúa la escucha al activarla.
3. La transcripción va reemplazando la hipótesis anterior en el campo. Tras aproximadamente 1,3 segundos de silencio se finaliza y envía una sola pregunta. No requiere pulsar Transcribir ni Enviar.
4. Una pregunta dictada recibe texto y voz. La voz lee el contenido visible normalizado; no recibe instrucciones habladas ni lee el JSON de las visualizaciones. Se puede detener y volver a escuchar. Si el navegador bloquea autoplay, Reproducir usa el audio ya generado.
5. Los casos preparados aparecen progresivamente por bloques. Los seguimientos de Gemini llegan mediante un stream NDJSON y el historial sigue el final de la respuesta. El historial incluye preguntas y respuestas previas para continuar sin repetir el briefing.

Sol STT usa una sesión WebSocket efímera de un solo uso. AudioWorklet convierte el audio a PCM16LE mono de 16 kHz, en tramas de 100 ms. El navegador recibe solo el token efímero, nunca SOL_API_KEY. La captura se detiene al cancelar, ocultar la página, salir o llegar a 45 segundos. Ocho segundos sin detectar voz cancelan sin enviar; una interrupción sin transcripción final tampoco envía texto parcial. Permisos denegados y fallos dejan disponible la escritura.

La salida TTS conserva el MP3 binario y sus cabeceras. MediaSource permite reproducción incremental donde admite audio/mpeg; los demás navegadores esperan el audio completo. Las respuestas largas se dividen por frases. La voz comienza cuando la respuesta de texto está completa.

## Sesión y límites

/truffle-api/* pertenece al despliegue personal, fuera del proxy /api del equipo. La cookie firmada es HttpOnly, SameSite=Strict y Secure en producción, con 30 días de vigencia renovados al consultar el estado. Conserva el mismo ID al renovar para no reiniciar sus contadores. No se guarda el código privado ni claves en localStorage; borrar cookies o cambiar el secreto exige activar de nuevo. El perfil ficticio del onboarding no concede acceso a estas API.

Los límites por sesión y por instancia activa son 9.000 caracteres TTS, seis sesiones de transcripción y 24 preguntas adicionales por hora. También se limitan intentos del código por IP y peticiones globales por minuto. No son cuotas distribuidas entre instancias; para límites duros usar los controles del proveedor. No hay reintentos automáticos de operaciones facturables. Cancelar una operación ya iniciada puede conservar su cobro. Sol cobra voz y transcripción con saldos distintos.

Gemini recibe solo los documentos autorizados de Casa Verde, Café Altura, Hostal La Ceiba y Panadería Trigal. No recibe información restringida de Finanzas. Puede proponer ideas hipotéticas del caso, identificándolas como supuestos. No ejecuta acciones, envía mensajes ni aprueba descuentos. Las fuentes y el formato final se validan, y un fallo elimina la respuesta provisional. Las acciones del pitch mantienen sus botones explícitos de simulación.

## Verificación

Las pruebas de contratos cubren autorización, cookie renovable, token efímero, MP3, errores redactados, cuotas, salida estructurada progresiva y fuentes. El audio worklet se verifica a 16/44,1/48/96 kHz. Las pruebas de navegador usan micrófono de prueba y servicios interceptados: transcripción parcial, envío único por silencio, voz solo tras voz, escritura silenciosa, historial, scroll, cancelación, ausencia de voz, permiso denegado y tamaños móviles de 390 y 320 px.

scripts/check-private-providers.mjs no realiza llamadas en builds normales. RUN_PRIVATE_PROVIDER_CHECKS=1 habilita la comprobación original de TTS, transcripción de archivo y Gemini. RUN_CONVERSATION_CHECKS=1 habilita en su lugar una comprobación breve de TTS sin instrucciones, WebSocket STT y salida estructurada streaming de Gemini. Son pruebas explícitas del servidor con las claves ya configuradas, sin reintentos: pueden consumir saldo y solo imprimen estados, tamaños y cantidades, nunca credenciales, tokens ni transcripciones.

Comprobación real de esta actualización en Vercel: Sol completó una sesión con 15 actualizaciones de transcripción de 89.600 bytes PCM, sin instrucciones habladas detectadas; Gemini entregó cuatro fragmentos y una respuesta estructurada válida. No se evaluó subjetivamente el timbre. Esta comprobación se activó solo para ese build; no se repite en los builds normales.

Fuentes oficiales: [Sol](https://www.buildsol.ai/sol-api.md), [SDK Sol](https://github.com/hectordiazgomez/sol-sdks/tree/main/javascript), [Gemini](https://aistudio.google.com/docs/text-generation), [salida estructurada](https://aistudio.google.com/docs/structured-output), [Secrets de Vercel](https://vercel.com/docs/environment-variables/sensitive-environment-variables).

### Reproducción móvil

El toque del micrófono activa una sesión AudioContext reutilizable antes de esperar permisos o red. En dispositivos táctiles se decodifica y reproduce el audio en esa sesión, evitando crear un reproductor sin activación después de la respuesta. El primer fragmento de voz tiene hasta 300 caracteres y los siguientes hasta 900, para reducir la espera inicial sin alterar el texto ni sus reglas de voz. Si el navegador suspende el audio, Reproducir reanuda el fragmento preparado sin volver a solicitar TTS. Cancelar detiene la fuente y salir libera el contexto.

Verificación: AudioContext real en Chromium con emulación táctil, audio de prueba decodificado, reproducción tras gesto y recuperación desde suspensión sin petición duplicada. La integración de conversación mantiene transcripción parcial, envío único y silencio para texto. Esto no sustituye una escucha en un iPhone o Android físico; permisos, volumen y restricciones del sistema dependen del dispositivo.
