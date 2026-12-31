<img src="app/assets/img/superior.png" width="104" height="104" alt="Superior Bridge">

# Superior Bridge

[English](README.md) · **Español** · [Superior Bridge para Android](https://github.com/mexux0711-cyber/Bridge-Movile)

Crea addons de Minecraft Bedrock en Windows con Superior Bridge. El editor, el taller y los esquemas funcionan sin conexión. Esta edición de escritorio comparte el editor con el [proyecto de Android](https://github.com/mexux0711-cyber/Bridge-Movile).

## Windows beta 1 r17 · Compilación y exportación

`0.1.0-beta.1` · Versión de archivo `0.1.0.17`

[Instalador para Windows](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe) · [ZIP portátil](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip) · [Sumas de verificación y notas (EN)](desktop/COMPILER-21.md) · [Android beta 21](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta21)

Guarda las pestañas abiertas y ejecuta **Diagnóstico del proyecto** antes de exportar. El editor revisa los scripts, el registro de componentes, la colocación de bloques y el archivo final. Si detecta un error que impide la carga, abre el archivo indicado, corrige el problema y vuelve a comprobarlo. Puedes guardar una copia `.brproject` aunque la exportación esté bloqueada.

Una revisión incompleta indica qué queda por comprobar. Las pruebas de servidor no cubren el aspecto ni la interacción en el cliente de Minecraft. [Guía de exportación (EN)](quality/COMPILER-21.md) · [Pruebas y limitaciones (EN)](quality/COMPILER-21-REVIEW.md)

### Bloques y animaciones

Revisa juntas las correcciones de colocación antes de aplicarlas. Si restauras el modelo anterior y vuelves a crear la losa, el editor reutiliza el modelo de ejemplo intacto. Si lo modificaste, podrás conservarlo y crear una copia independiente.

Si pulsas **Duplicar** y ya hay una clave en el destino, compara las dos poses antes de reemplazarla. Al cancelar se conservan la selección y el historial. Si ya tienes dos rombos juntos, abre **Pose** para comparar sus tiempos y valores antes de editar. El editor protege la rotación relativa a la entidad y avisa si una animación puede activarse dos veces.

Elige una orientación fija, cuatro o dieciséis direcciones y activa la mitad superior o inferior por separado. Prueba las 32 combinaciones de giro y altura en la vista previa sin modificar la ficha. El giro de 16 direcciones es estable desde el formato 1.26.40.

[Guía de mantenimiento (EN)](quality/MAINTENANCE-20.2.md) · [Revisar claves cercanas (EN)](v3/ANIMATION.md) · [Colocación de bloques (EN)](quality/PLACEMENT.md)

### Editor de animaciones

Abre el [proyecto editable de Brisa](examples/Brisa-Look.brproject) con **Crear → Proyectos → Abrir copia .brproject**. En **Entity Designer → Animaciones → Reposo → Editar**, selecciona la cabeza en el modelo o en la lista de huesos. Pulsa un rombo de la línea de tiempo y arrastra el aro verde para girar la cabeza.

Para crear tu primera animación, elige **Haz que mire a los lados** en **Empezar con** y pulsa **Crear animación**. Sigue la [guía visual de un segundo (EN)](v3/ANIMATION.md). Puedes guardar sin asignar o elegir una acción. Comprueba las transiciones y los efectos en un mundo de prueba.

## Componentes personalizados de bloques

Abre **Componentes personalizados** en el editor de bloques. Busca el registro del componente y revisa los cambios antes de vincular un script o añadir un mensaje de prueba. Si falta un bloque, abre **Diagnóstico → Mi bloque no aparece** y elige dónde falla.

Un retorno anticipado o un `await` anterior pueden impedir que el componente se registre durante el inicio. Si el resultado es incierto, [revisa el script y sus importaciones (EN)](quality/CUSTOM-BLOCKS.md) antes de probarlo en Minecraft.

## Comportamiento de entidades

Abre **Crear → Entidad** y elige **Vigía**. La variante nativa usa los comportamientos de Bedrock sin scripts. La variante con Script API emite una alerta, persigue al zombi y vuelve al puesto cuando lo pierde de vista durante tres segundos. En **Comportamiento**, prueba la regla paso a paso y abre la conexión en **Nodos** para cambiarla.

[Tu primer guardián (EN)](v3/VIGIA.md) · [Ejemplos editables (EN)](examples/VIGIA.md)

## Biblioteca y medidas

Abre **Crear → Biblioteca → Comunidad → Brisa** sin conexión y guarda una copia independiente en un proyecto con otro namespace. En Entity Designer, elige **Medir** y fija la altura en reposo en 15 bloques. Revisa la colisión y compara dos huecos antes de exportar.

Comparte una creación con sus recursos en un archivo `.brresource.json`. Para trasladar toda tu biblioteca, guarda una copia `.brlibrary` por separado.

[Primeros pasos con Brisa (EN)](v3/LIBRARY.md) · [Guía de medidas (EN)](v3/MEASURE.md)

## Importa los recursos en cualquier orden

Elige los archivos en el Explorador de Windows o arrastra varios a Entity Designer. Puedes empezar por una textura, una animación o un modelo. Si cambias la geometría, se conservan las animaciones asignadas. Si faltan huesos, revisa sus nombres y decide si quieres conservar, cambiar o quitar la animación.

[Guía de importación (EN)](quality/IMPORTS.md) · [Pruebas originales de importación (EN)](quality/IMPORT-RESULTS.md) · [Android beta 21](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta21)

## Descargas públicas · Windows x64 · 0.1.0 beta 1 · r17

Elige el instalador para actualizar Superior Bridge o el ZIP para usar la edición portátil.

[**Descargar el instalador**](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe) · [**ZIP portátil**](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip) · [Sumas de verificación (EN)](desktop/COMPILER-21.md) · [Notas de la versión](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1)

Necesitas Windows 10 u 11 x64, .NET Framework 4.8 y [Microsoft Edge WebView2 Evergreen Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Los ejecutables de esta beta carecen de firma Authenticode. Windows puede mostrar un aviso de editor desconocido.

- **El instalador** agrega Superior Bridge al menú Inicio de tu cuenta. Puedes quitarlo desde Aplicaciones instaladas.
- **Para usar el ZIP portátil**, extrae la carpeta completa y abre **BridgePC.exe**. Conserva los demás archivos junto al ejecutable.

Ambas descargas se compilaron a partir del [mismo código fuente](https://github.com/mexux0711-cyber/Bridge-PC/commit/959d08a4e42f91e21f477560a865c74293a59091). Los archivos de código fuente que GitHub genera automáticamente corresponden a la etiqueta original de la beta 1. Para reproducir r17, utiliza la revisión enlazada.

## Entity Designer

Abre un proyecto con ambos paquetes y elige **Crear → Entidad** o pulsa **Ctrl+Alt+E**. Puedes partir de una de nueve plantillas o abrir una entidad existente. Pinta la textura, revisa las animaciones y ajusta los comportamientos antes de guardar. Transfiere la copia completa `.brproject` para continuar en Android.

[Guía visual de Brisa (EN)](quality/ENTITY-DESIGNER.md) · [Proyecto editable](examples/Brisa.brproject) · [Pruebas y limitaciones (EN)](quality/ENTITY-RESULTS.md)

## Guardado y exportación

Las exportaciones automáticas y Quick Deploy comparten el historial de versiones de cada paquete en este dispositivo. Revisa las texturas de cada cara, los estados y las permutaciones antes de exportar. Si falla el guardado de un archivo de texto, mantén abierta la pestaña y usa **Guardar como** para conservar una copia con tus cambios.

[Guía de recuperación y exportación (EN)](quality/STABILITY.md) · [Resultados de las pruebas (EN)](quality/STABILITY-RESULTS.md) · [Mediciones de Windows (EN)](desktop/checks/MEASURE.md)

## Bloques personalizados

En **Crear → Bloque**, dibuja una textura, personaliza cada cara y gira la vista previa. Revisa las correcciones antes de guardar y exportar. [Guía (EN)](quality/BLOCKS.md) · [Resultados (EN)](quality/BLOCK-RESULTS.md) · [Capturas](evidence/blocks17)

## UI Designer

Abre un proyecto y pulsa **Ctrl+Alt+U** o elige **Crear → UI Designer**. Empieza con una barra de experiencia, una tienda interactiva o un menú de ajustes por jugador. Prueba los controles en **Vista previa** y revisa los archivos antes de guardarlos. La vista previa usa datos de ejemplo. Comprueba el resultado en un mundo de prueba de Bedrock.

[Descargar cinco ejemplos (ZIP)](https://github.com/mexux0711-cyber/Bridge-Movile/raw/refs/heads/main/examples/SuperiorBridge-UI-Designer-examples.zip) · [Primer diseño (EN)](quality/UI-DESIGNER.md) · [Guía de los ejemplos (EN)](quality/UI-EXCHANGE.md) · [Pruebas y límites (EN)](quality/UI-RESULTS.md)

Para seguir editando en [Android beta 21 (APK)](https://github.com/mexux0711-cyber/Bridge-Movile/releases/download/v2.7.54-beta21/SuperiorBridge-2.7.54-beta21.apk), guarda el proyecto y transfiere la copia completa `.brproject`. Usa el archivo compilado `.mcaddon` para probarlo en Minecraft.

## Minecraft Live Sync

Guarda el proyecto, abre **Proyectos → Vincular con Minecraft** y elige Bedrock o Preview. Comprueba los UUID y los archivos antes de pulsar **Respaldar y sincronizar**. Después puedes activar **Sincronizar al guardar**. Usa **Ctrl+Alt+M** para abrir el panel y **Ctrl+Alt+Y** para revisar los cambios. [Guía de sincronización (EN)](quality/LIVE-SYNC.md) · [Pruebas y límites (EN)](quality/LIVE-RESULTS.md).

## Revisión del addon

Windows r17 y Android beta 21 comparten las mismas reglas de validación de Bedrock.

Guarda los archivos y abre **Revisar → Diagnóstico del proyecto**. Revisa cada cambio antes de aplicarlo. Por ejemplo, los bloques con formato 1.26.20 o posterior usan una lista como `["dr:wood"]`. Los objetos y biomas conservan la lista dentro de un objeto.

El **Analizador de registros** agrupa mensajes repetidos y ayuda a localizar el archivo afectado. En **Definiciones de Bedrock** puedes revisar actualizaciones de datos firmadas sin reinstalar la aplicación. En Windows, **Ctrl+Mayús+M** abre el diagnóstico y **Ctrl+Mayús+L** abre el analizador.

En inglés · [Configuración de Windows](desktop/LIVE.md) · [Guía de herramientas](quality/GUIDE.md) · [Pruebas de validación](quality/RESULTS.md) · [Cambios en componentes](changes/BEDROCK.md)

## Actualizar Superior Bridge o Bridge PC

Cierra el editor y ejecuta el instalador r17 con la misma cuenta de Windows. El instalador actualizará la aplicación en su ubicación actual. Busca **Superior Bridge** en Inicio. Tus proyectos, preferencias y plantillas personales se conservan en el mismo perfil. Si usas la edición portátil, extrae el ZIP en una carpeta nueva y abre **BridgePC.exe**.

## Diagnóstico opcional de instalación de Android

[Descarga la herramienta para Windows](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-Android-Diagnostics.zip) para consultar los códigos de instalación en español sin conexión. La [consulta opcional del teléfono](android-diagnostics/) requiere permiso de su propietario. La herramienta compara la versión instalada con la beta 15 (código 16). Es normal que la beta 21 (código 28) aparezca como una versión superior. El editor de Windows funciona sin ADB.

## Importar y reparar scripts

Abre **Proyectos → Importar scripts** o **Importar carpeta**. El editor recomienda `BP/scripts/` para JavaScript y TypeScript de Minecraft y reserva `BP/commands/` para comandos de Dash. Comprueba las subcarpetas y los conflictos antes de confirmar.

Para corregir una importación anterior, abre **Revisar → Revisar scripts**. Comprueba las referencias y el manifiesto, selecciona los movimientos y pulsa **Crear copia y aplicar**. En **Revisar** puedes deshacer la última operación del proyecto si los archivos afectados siguen intactos. [Pruebas y límites](changes/SCRIPT-VERIFICATION.md).

## Tu primer proyecto

1. Pulsa **Crear** para empezar con un proyecto local. Si quieres ver los archivos en el Explorador, pulsa primero **Abrir carpeta**, elige la carpeta principal y confirma el permiso. Los proyectos nuevos se guardarán en **Bridge PC/projects** dentro de la carpeta elegida. Los proyectos locales anteriores permanecen en su ubicación.
2. En **Proyectos** puedes cambiar de proyecto. Al reiniciar, pulsa **Abrir carpeta** para reconectar la ubicación anterior y concede acceso si Windows lo solicita. Pulsa otra vez para elegir otra ubicación. Si vuelves a conectarla manualmente, selecciona la carpeta principal.
3. Guarda las pestañas abiertas antes de exportar. La flecha junto a **Abrir carpeta** permite guardar o abrir copias **.brproject**. Usa un nombre diferente para cada proyecto importado. Las plantillas personales se transfieren por separado como **.brtemplate.json**. Para jugar, elige **Proyectos → Exportar .mcaddon**.

Ambas versiones comparten el perfil `%LOCALAPPDATA%\BridgePC\WebView2` de tu cuenta de Windows. Los proyectos locales, las preferencias y las plantillas personales permanecen allí al desinstalar el programa o mover la carpeta portátil. Exporta tus proyectos y plantillas antes de cambiar de PC, borrar el perfil o probar una actualización. La galería en línea y los enlaces externos requieren conexión.

| Atajo | Acción |
| --- | --- |
| Ctrl+Alt+U | Abrir UI Designer en un proyecto |
| Alt+1, Alt+2, Alt+3, Alt+4 | Crear, Proyectos, Nodos y Revisar |
| Alt+0 y flechas | Ir a la barra y recorrerla |
| Ctrl+Alt+O, Ctrl+Alt+I, Ctrl+Alt+S | Conectar una carpeta, abrir una copia y guardar una copia |
| Alt+L, F1 | Elegir el idioma o ver los atajos fuera del editor de código |

Consulta la [guía del taller](LEEME.md) para crear tu primer addon.

## Trabajo en paralelo

Los dos proyectos comparten el historial inicial. Cada repositorio tiene su propia rama principal, incidencias y publicaciones.

| Área | Dónde se trabaja |
| --- | --- |
| Ventana, menús, teclado, ratón y archivos de PC | [Bridge-PC](https://github.com/mexux0711-cyber/Bridge-PC) |
| WebView, controles táctiles, selector de Android y APK | [Bridge-Movile](https://github.com/mexux0711-cyber/Bridge-Movile) |
| Taller, nodos, configuración del addon, plantillas y validación | [Módulos del editor](app/assets), [esquemas](changes) y [pruebas](v3). Los cambios compartidos se revisan en ambas plataformas. |

Mantendremos la compatibilidad con los proyectos `.brproject`, las plantillas `.brtemplate.json` y los addons `.mcaddon`. Ambos repositorios incluyen una [copia verificada del editor](quality/editor.lock.json). Compara las dos copias con las [pruebas compartidas](BUILD.md#shared-editor-verification) y conserva los cambios nativos en su propia plataforma.

Consulta la [hoja de ruta](ROADMAP.md) y las [instrucciones de compilación para Windows](BUILD.md). El script heredado `build-windows.py` genera una APK de Android.

## Créditos

- [IMe](https://github.com/mexux0711-cyber) · Creador y desarrollador de Superior Bridge.
- [hirxs](https://github.com/Hirxs) · Desarrollador.

El proyecto parte del editor [bridge. v2.7.54](https://github.com/bridge-core/editor/tree/v2.7.54) y es independiente de bridge-core, Mojang y Microsoft. [Licencia GPL v3](LICENSE) · [Créditos y dependencias](NOTICE.md).
