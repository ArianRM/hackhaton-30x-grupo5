# Rediseño UI de Leo · Forest Floor

Rama local: `codex/leo-ui-forest-floor`. Base: `31adfe2` de `main`.

## Alcance de esta propuesta

Identidad oficial de https://mycelium-ai.co/press: crema `#FBF9F6`, superficies `#F6F2EB`, tinta `#15140F`, musgo `#556746` y acento decorativo `#A8B59A`. Logotipo y Truffle se incluyen desde el kit oficial, sin alterar el símbolo. Tipografía abierta de respaldo: Inter Tight, Inter y JetBrains Mono; las licencias OFL se incluyen junto a los archivos locales.

La interfaz usa navegación superior, un lateral estrecho, listas con separadores y degradados reservados al resumen comercial y a la reunión. El inicio deriva cifras, pendientes, eventos y brechas del mapa existente. Los pendientes se identifican como registros de las fuentes, que deben contrastarse con los correos posteriores.

Cambios: `app/src/app/layout.tsx`, `app/src/app/page.tsx`, `app/src/components/Shell.tsx`, nueva capa `app/src/app/forest-floor.css` y recursos en `app/public/brand/`.

Se conservan las API, el Agent SDK, los permisos, el perfil existente y los documentos de `brain/`. La demo estática de `mycelium.ruptline.com` es un entregable visual separado: su login y sus cambios son temporales; no representa un despliegue de las API de este repositorio.

## Verificación realizada

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit`, sin errores.
- Next en modo desarrollo, puerto 3001, con respuestas HTTP 200.
- Navegación por `/`, `/mapa`, `/onboarding` y `/preguntar`, en 390, 768 y 1440 px, sin desbordamiento de página.
- Apertura de fuente en panel lateral y bloqueo de una fuente desconectada por la API existente.
- Sin errores de JavaScript ni aviso de hidratación en el navegador limpio de la prueba.
- La compilación de producción con Turbopack falló al crear un proceso auxiliar de CSS: `node process exited before we could connect to it with exit code: 0`. El origen no se determinó. No se considera validada para despliegue de producción hasta repetir `npm run build` satisfactoriamente en el entorno del equipo.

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

Para compartir, publicar una rama de trabajo y abrir un pull request contra `main`. Revisar primero `git status`, verificar el build y no subir `.env`, `node_modules`, `.next` ni secretos. Si la cuenta no tiene permisos de escritura, compartir esta rama mediante un fork o un bundle local. No se ha hecho push, merge ni cambio remoto desde esta propuesta.
