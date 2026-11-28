# Rediseño UI de Leo · Forest Floor

Rama local: `codex/leo-ui-forest-floor`. Base: `31adfe2` de `main`.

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

## Verificación realizada

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit`, sin errores.
- Next en modo desarrollo, puerto 3001, con respuestas HTTP 200.
- Navegación por `/`, `/mapa`, `/onboarding` y `/preguntar`, en 390, 768 y 1440 px, sin desbordamiento de página.
- Apertura de fuente en panel lateral y bloqueo de una fuente desconectada por la API existente.
- Sin errores de JavaScript ni aviso de hidratación en el navegador limpio de la prueba.
- Temas claro y oscuro, animación completa, movimiento reducido, etiquetas con hover y alineación derecha de los controles: comprobados en navegador.
- Se verificó la carga efectiva de las imágenes visibles, no solo la ausencia de errores de JavaScript. La demo del hosting devolvía `403` porque su carpeta `assets/` tenía permisos `700`; se corrigió a directorios `755` y archivos `644`.
- Se comparó la estructura con la base `31adfe2`: cuatro indicadores y tres casos de uso conservados. API, librerías de datos y `brain/` siguen sin diferencias respecto de esa base.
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
