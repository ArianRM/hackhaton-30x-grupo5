# Truffle: voz y asistente comercial de la demo

La demo permite hablar y escribir sin contraseña. Al tocar el micrófono comienza la transcripción en vivo; una pausa de aproximadamente 1,3 segundos finaliza y envía la pregunta una sola vez. Las preguntas escritas reciben solo texto; las dictadas reciben texto y voz. Se conservan el audio móvil activado desde el gesto, la cancelación, el seguimiento progresivo de respuestas y la lectura del contenido visible.

## Configuración del servidor

SOL_API_KEY y GEMINI_API_KEY permanecen en el Vercel personal, como variables Secret de Production; nunca usar NEXT_PUBLIC_ ni valores dentro del repositorio. SOL_VOICE_ID es opcional y GEMINI_MODEL usa gemini-3.5-flash-lite por defecto. ASSISTANT_SESSION_SECRET es opcional para derivar un identificador privado de visitante; si falta se deriva de la credencial del servidor. ASSISTANT_ACCESS_CODE ya no se consulta ni es requisito: no existe diálogo de activación ni cookie de autenticación de voz.

/truffle-api/* sigue siendo el backend propio y no envía credenciales al servidor del equipo. La demo ahora admite visitantes públicos. Mantiene validación de origen, entradas, formato y límites por visitante y por instancia: 9.000 caracteres TTS, seis sesiones STT y 24 preguntas adicionales por hora, más el límite global por minuto. El identificador de cuota se deriva de la IP mediante HMAC y no se publica. Recargar o borrar cookies no cambia ese identificador. Visitantes que comparten conexión pueden compartir cuota. Los contadores no son distribuidos; no equivalen a un límite de gasto del proveedor. No se reintentan automáticamente las operaciones facturables.

## Instrucciones comerciales

Cada respuesta separa exactamente dos secciones:

- **Lo que dicen los datos:** hechos documentados con fuente, canal y fecha. Los hechos generados llevan referencias estructuradas que el servidor valida contra las fuentes autorizadas. Canal y fecha los añade el servidor desde los documentos, no el modelo.
- **Mi sugerencia:** recomendaciones comerciales, claramente propuestas como tales. Si falta información, se identifica y se pide; no se inventan escenarios, motivos de rechazo, contactos, fechas ni aprobaciones.

Briefing de cliente incluye resumen, objetivo de reunión, objeciones probables respaldadas por historial y cómo abordarlas. Seguimiento identifica acuerdos, pendientes y responsables, y ofrece un borrador del siguiente mensaje sin enviarlo. Reactivación presenta ranking con criterio explícito, razones documentadas de pausa/rechazo y acción sugerida (qué decir, cuándo y canal); si esos datos faltan, propone verificarlos primero.

Gemini solo recibe las fuentes autorizadas de Casa Verde, Café Altura, Hostal La Ceiba y Panadería Trigal. Finanzas restringidas quedan excluidas. No usa herramientas para enviar, aprobar o modificar datos. Las decisiones del pitch conservan sus botones explícitos de aprobación y sus simulaciones locales.

El briefing de Casa Verde está precargado y funciona sin Gemini. Muestra los 120 kg/mes y sus fuentes, el audio del precio, la muestra, la política comercial y ambas secciones. La recomendación plantea confirmar condiciones, consultar la consistencia de la muestra y pedir aprobación del descuento de 5,71%, sin prometer capacidad de entrega no comprobada.

## Verificación

Los contratos con proveedores simulados cubren uso sin código, origen, claves no expuestas, cuotas, estructura de dos bloques, canal/fecha, streaming, referencias rechazadas, falta de datos y recomendaciones por caso. La prueba de navegador comprueba que un visitante nuevo pulsa el micrófono sin diálogo, dicta y recibe voz, mientras una continuación escrita permanece silenciosa. El recorrido del pitch comprueba aprobación previa, rechazo, edición, persistencia y consulta de fuentes.

Sol STT usa un token efímero de WebSocket y audio PCM16LE mono a 16 kHz; la captura se limita a 45 segundos. Ocho segundos sin voz cancelan sin enviar. Interrupciones sin resultado final tampoco envían un fragmento incompleto. TTS conserva MP3 y empieza con un fragmento breve para reducir la espera. La PWA no guarda audio ni conversaciones en Cache Storage.
