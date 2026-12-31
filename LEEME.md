# Superior Bridge · Guía para creadores

[**Superior Bridge para Windows · 0.1.0-beta.1 r17**](README.es.md) · [Minecraft Live Sync (EN)](quality/LIVE-SYNC.md) · [Project Diagnostics & Content Log Analyzer (EN)](quality/GUIDE.md)

[Instalador para Windows](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe) · [ZIP portátil](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip) · [Sumas de verificación (EN)](desktop/COMPILER-21.md) · [Cinco ejemplos (ZIP)](https://github.com/mexux0711-cyber/Bridge-Movile/raw/refs/heads/main/examples/SuperiorBridge-UI-Designer-examples.zip)

## Antes de exportar

1. Guarda las pestañas abiertas y pulsa **Ctrl+Mayús+M**. Revisa el total del proyecto aunque hayas filtrado los resultados.
2. Abre el primer error que bloquee la exportación. Comprueba la ruta y la línea indicadas. Si un script falla al iniciar, puede impedir que se registren varios componentes.
3. Guarda la corrección y vuelve a comprobar el proyecto. Si cambias un archivo durante la revisión, empieza una exportación nueva. Puedes guardar una copia `.brproject` en cualquier momento.
4. Si el análisis está incompleto, revisa los avisos antes de compartir el paquete. Prueba el aspecto y las interacciones en un mundo aparte de Minecraft.

[Guía de compilación (EN)](quality/COMPILER-21.md) · [Pruebas y limitaciones (EN)](quality/COMPILER-21-REVIEW.md)

## Gira la cabeza de Brisa

Abre [Brisa](examples/Brisa.brproject) con **Crear → Proyectos → Abrir copia .brproject**. Abre **Crear → Entidad → Brisa → Animaciones**. Elige **Haz que mire a los lados** y pulsa **Crear animación**. Selecciona la cabeza, pulsa **Siguiente** y fija la primera clave en 0 s. Gira el aro verde hasta 20° en 0,50 s y pulsa **Fijar 20° → Bucle**. Las orejas deben acompañar el giro. Elige **Usar en reposo → Revisar y guardar → Guardar archivos**. Exporta el `.mcaddon` para Minecraft y conserva el `.brproject` para seguir editando. [Guía ilustrada (EN)](v3/ANIMATION.md) · [Ejemplo terminado](examples/Brisa-Look.brproject).

Al duplicar una clave sobre otra, compara las poses y elige si quieres reemplazar la clave de destino o cancelar. Si se superponen dos rombos, guarda una copia del proyecto y pausa la reproducción. En **Pose → Claves cercanas** compara los tiempos exactos y los valores antes de elegir una clave. El editor conserva ambas hasta que decidas qué cambiar. [Cómo revisar las claves cercanas (EN)](v3/ANIMATION.md#recover-closely-spaced-keys-in-android-beta-201-and-windows-r15)

En **Crear → Bloque → Al colocar** elige orientación fija, cuatro direcciones o dieciséis direcciones. Activa **Mitad superior o inferior** por separado. Prueba las dos alturas en la vista previa. El giro en dieciséis direcciones es estable desde 1.26.40. [Guía de colocación (EN)](quality/PLACEMENT.md)

En [Diagnóstico](quality/MAINTENANCE-20.2.md), revisa juntas las correcciones de colocación antes de aplicarlas. Si al recrear una losa aparece un modelo modificado, cancela o crea una copia independiente para conservar los cambios.

Para probar una acción al colocar un bloque, guarda una copia `.brproject` y abre **Componentes personalizados** en el editor de bloques. Busca el registro del componente. Si falta, revisa el script y los cambios del manifiesto antes de confirmar un mensaje de prueba. Si Minecraft no muestra el bloque, abre **Diagnóstico → Mi bloque no aparece**. Prueba los comandos con el identificador del bloque. [Guía y pruebas (EN)](quality/CUSTOM-BLOCKS.md).

Abre **Crear → Entidad** y elige **Vigía**. La variante nativa funciona sin scripts. Para configurar una alarma y el regreso al puesto, elige la variante con Script API y revisa los cambios antes de guardar. En **Comportamiento → Probar**, coloca un zombi a ocho bloques y alterna su visibilidad. Sigue la decisión hasta **Nodos**. Conserva el `.brproject` para editar y prueba el `.mcaddon` en un mundo nuevo. Usa una variante por mundo porque ambas comparten `vigia:vigia`. [Guía ilustrada (EN)](v3/VIGIA.md) · [Ejemplos (EN)](examples/VIGIA.md).

Abre **Crear → Biblioteca → Comunidad → Brisa** y guarda una copia en **Mi biblioteca**. En un proyecto con ambos paquetes, añade una copia independiente y revisa los cambios antes de confirmar. Abre la copia en Entity Designer, elige **Medir** y ajusta la altura a 15 bloques. Comprueba la colisión por separado. [Guía de la biblioteca (EN)](v3/LIBRARY.md) · [Guía de medidas (EN)](v3/MEASURE.md).

Elige **Crear → Entidad** o pulsa **Ctrl+Alt+E**. Sigue la [guía visual de Brisa (EN)](quality/ENTITY-DESIGNER.md) para pintar su textura, probar la animación y configurar el seguimiento con una manzana.

En Windows, empieza en [Tu primer proyecto](README.es.md#tu-primer-proyecto). Con el proyecto abierto, pulsa **Ctrl+Alt+U** o elige **Crear → UI Designer**. Selecciona **HUD personalizado** o **Menú de ajustes**. Cambia un control en **Inspector**, usa **Vista previa** con datos de ejemplo y pulsa **Guardar** para revisar los archivos. Transfiere la copia completa `.brproject` para seguir editando en Android. [Guía de los ejemplos (EN)](quality/UI-EXCHANGE.md).

Consulta la [guía de exportación y recuperación (EN)](quality/STABILITY.md) si tienes dudas sobre las versiones de los paquetes, los avisos de exportación o los cambios pendientes de guardar. Confirma la importación en Minecraft. Cada dispositivo conserva su propio historial de exportaciones y sus borradores.

Para importar recursos, usa los botones de **Modelo**, **Texturas** o **Animaciones**. Elige **Todos los archivos** si el selector oculta el archivo que buscas. Cancela y vuelve a intentarlo sin cerrar el editor. [Guía de importación (EN)](quality/IMPORTS.md).

Las instrucciones de instalación que siguen corresponden a la beta 21 para Android.

[English guide](GUIDE.md) · **Español** · [Inicio del proyecto](README.es.md) · [Configuración del addon](#configuración-del-addon) · [Importar y reparar scripts](#importar-y-reparar-scripts)

Guía para crear add-ons de Minecraft Bedrock en Android. **IMe** creó esta adaptación comunitaria de [bridge. v2.7.54](https://github.com/bridge-core/editor/tree/v2.7.54). **IMe** y **hirxs** forman el equipo de desarrollo. [GPL v3](LICENSE) · [Créditos y licencias](NOTICE.md)

## Instalar o actualizar

Necesitas Android 8 o posterior, Android System WebView actualizado y al menos **3 GB de RAM física**. Recomendamos 4 GB. La ampliación virtual no cuenta. La beta 18.1 fue la última versión para 2 GB. En estos dispositivos, usa la recuperación de proyectos para guardar una copia y compruébala en un dispositivo compatible antes de cambiar la instalación.

Descarga [`SuperiorBridge-2.7.54-beta21.apk`](https://github.com/mexux0711-cyber/Bridge-Movile/releases/download/v2.7.54-beta21/SuperiorBridge-2.7.54-beta21.apk) desde la [beta 21 para Android](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta21) · [SHA-256 de Android (EN)](https://github.com/mexux0711-cyber/Bridge-Movile/blob/v2.7.54-beta21/installation/RELEASE.md).

**Si ya tienes una versión de la beta 9 a la 20.1, mantenla instalada.** Guarda los archivos y eventos. Para cada proyecto, pulsa **Crear → Proyectos → Guardar copia .brproject** y elige una carpeta fuera de la app. [Exporta las plantillas privadas](#compartir-e-importar) por separado. Abre la APK oficial y elige **Actualizar**. Android exige el mismo identificador (`app.ime.bridgemobile`) y certificado. Si rechaza la actualización, conserva la instalación actual y sus datos. Al terminar, abre un proyecto y comprueba los eventos, las plantillas y el idioma.

**Si vienes de la beta 8**, su identificador y su certificado son distintos. Mantén las dos instalaciones durante la transferencia. Guarda los eventos en la beta 8, crea las copias como se indica arriba y exporta cada plantilla privada en un archivo `.brtemplate.json`. En la beta 21 pulsa **Crear → Proyectos → Abrir copia .brproject** e importa las plantillas desde **Mis plantillas**. Los borradores sin guardar y las preferencias quedan en la instalación anterior.

Abre Superior Bridge y toca **Crear** en la barra superior. El taller sigue el tema claro u oscuro de bridge. **Inicio rápido** prepara los dos paquetes vinculados y permite crear eventos de forma predeterminada. Para elegir opciones avanzadas usa **Proyectos → Nuevo proyecto**. Los proyectos nuevos usan el objetivo 1.26.70 y los existentes conservan su versión.

## Cómo cambiar el idioma

La primera vez, la app sigue el orden de idiomas de Android. Si ninguno está disponible, usa inglés. La selección funciona sin conexión.

1. Guarda tus archivos y confirma los cambios del taller que quieras conservar.
2. Pulsa **Idioma** en la barra superior o **Crear → Datos → Cambiar idioma**. Si la pantalla es estrecha, desliza la barra hacia un lado.
3. Elige **Español**, **English**, **Português (Brasil)**, **Français**, **Deutsch**, **Русский** o **简体中文** para usar el mismo idioma en el editor, el taller y la barra. Para japonés, coreano, neerlandés y chino tradicional se usa el idioma elegido en el editor y el inglés en el taller y la barra.
4. Pulsa **Aplicar y reiniciar**. Se conservarán los proyectos guardados, sus identificadores y los textos que hayas escrito. La elección se mantiene hasta que selecciones otro idioma o **Usar idioma del sistema**.

## Configuración del addon

Crea un interruptor para que el propietario del mundo decida si los jugadores reciben visión nocturna al usar un objeto. En **Crear → Inicio rápido**, deja los eventos activados. Abre **Crear → Configuración del addon**. Si ya tienes un proyecto, guarda y cierra las pestañas de manifiestos y traducciones antes de editar esos archivos desde el taller.

### Una habilidad con interruptor

1. Pulsa **Comportamiento → Añadir control → Interruptor**. En **Nombre visible**, escribe `Activar habilidades`. El taller propone un **Identificador interno** con el prefijo del proyecto. Conserva ese ID cuando cambies el texto visible.
2. Activa **Valor inicial** y pulsa **Aplicar al borrador**. En **Vista previa**, prueba ambas posiciones. **Restaurar valores iniciales** reinicia la simulación local sin modificar el borrador.
3. Vuelve a la lista y [guarda los controles](#revisar-guardar-y-restaurar) antes de abrir los nodos. El borrador de esta pantalla dura solo durante la sesión actual.
4. Abre **Crear → Nodos → Habilidad con interruptor**. El ejemplo aparece cuando hay un interruptor guardado en el paquete de comportamiento. Toca **Comprobar configuración**, selecciona **Activar habilidades**, elige **Sí** en **¿Está activado?** y pulsa **Listo**. La salida **Sí** lleva a **Aplicar efecto**. Deja **No** sin conectar para terminar sin efecto.
5. Pulsa **Probar**. En **Configuración simulada**, apaga y enciende el interruptor. El recorrido debe mostrar cero acciones al apagarlo y una al encenderlo. Vuelve al editor y pulsa **Revisar cambios → Añadir al proyecto**.
6. Pulsa **Exportar .mcaddon**, activa los dos paquetes en un mundo de prueba y busca el engranaje del paquete de comportamiento en las versiones compatibles. Lanza una bola de nieve para activar **Al usar un objeto**. Prueba primero con el interruptor apagado para que no quede un efecto activo de la prueba anterior.

### Elegir y ordenar controles

Cada manifiesto admite hasta 50 controles, incluidos los textos informativos. La [referencia de manifiestos](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/addonsreference/packmanifest?view=minecraft-bedrock-stable) aún señala el formato 3 como preliminar. Usa los [avisos de versión](changes/MANIFEST.md#reference-versions) del taller y comprueba el menú y su comportamiento en la versión de Bedrock que vayas a utilizar.

| Control | Qué configurar |
| --- | --- |
| **Texto informativo** | Título, separación o explicación. Carece de valor para los nodos. |
| **Interruptor** | Activado o desactivado al empezar. |
| **Deslizador** | Mínimo, máximo, incremento positivo y valor inicial dentro del intervalo. Admite decimales. |
| **Lista desplegable** | De 2 a 20 opciones con nombres internos distintos. Elige una como predeterminada. |
| **Selección múltiple** | De 2 a 20 opciones. Puedes marcar varias o dejar todas sin marcar. El taller indica 1.26.50 o posterior para este control y 1.26.60 para el **Texto de selección** opcional. |

Arrastra el asa de puntos o tócala para **Subir** o **Bajar** un control. Toca una fila para editarla, duplicarla o eliminarla. Dentro de una lista, usa las flechas para ordenar las opciones. Confirma las eliminaciones y usa **Deshacer** o **Rehacer** en la lista del borrador.

El editor lee automáticamente las configuraciones guardadas en el paquete elegido. Para copiar controles de otro archivo, abre **Importar y restaurar → Importar manifest.json**. Elige un manifiesto JSON o una lista de controles de hasta 1 MiB, revisa el contenido y pulsa **Añadir controles**. Se añaden al borrador y se ajustan los identificadores que ya estaban en uso. Revisa las referencias antes de guardar.

### Revisar, guardar y restaurar

- **Manifiesto 2**. Guarda primero una copia `.brproject`. Pulsa **Revisar migración**. Añade un autor si hace falta, ya que algunas versiones preliminares requieren `metadata.authors`. Pulsa **Ver cambios** y compara **Antes** y **Después**. Solo **Migrar y guardar** convierte el paquete elegido. Las versiones en listas pasan a texto, por ejemplo `"1.0.0"`. El taller conserva los UUID, las dependencias y las propiedades ajenas a la migración. Los experimentos quedan como estaban.
- **Manifiesto 3**. Pulsa **Revisar cambios**, inspecciona los archivos y confirma con **Guardar cambios**. Si aparece **Actualizar versión mínima**, comprueba qué versiones de Minecraft quedarían fuera antes de marcar la casilla. Cada paquete se guarda por separado.
- **Edición manual**. Abre `manifest.json` en el árbol o el editor JSON. Las sugerencias siguen `format_version`. En el formato 3, prueba `settings` y elige el tipo de control antes de editar sus opciones. El editor visual admite los formatos 2 y 3 en paquetes de comportamiento y recursos. Sigue editando los archivos de versión 1 en el editor habitual. Si hay comentarios o claves duplicadas que impiden guardar el JSON sin pérdidas, el taller pide revisarlo a mano.
- **Recuperación**. En la pantalla de confirmación puedes pulsar **Deshacer este guardado**. Al migrar desde la versión 2 se guarda además `bridge-mobile-BP-v2-backup.json` o `bridge-mobile-RP-v2-backup.json` en la raíz del proyecto. **Importar y restaurar → Revertir migración** permite revisar cómo se recuperarán el manifiesto y las traducciones afectadas. Si un archivo migrado cambió después, el taller bloquea la restauración para proteger esas ediciones. Conserva la copia y compara los archivos manualmente.

### Conectar el paquete de comportamiento a los eventos

El propietario del mundo o servidor elige los valores del paquete de comportamiento (BP) para todo el mundo. En **Guiado** o **Nodos**, inserta **Comprobar configuración** antes de una acción. Selecciona un control guardado para comprobar un interruptor, comparar un número, verificar una opción o comprobar si una selección múltiple incluye una opción concreta. **Obtener configuración** copia el valor de un deslizador o de un interruptor (1 o 0) a una variable del jugador. Puedes usarla en **Comparar variable** y en otros eventos.

El código generado lee [`world.getPackSettings()`](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/world?view=minecraft-bedrock-stable#getpacksettings) al activarse y conserva esos valores durante las esperas. Usa `@minecraft/server` 2.12.0 por defecto. No necesita consultar los ajustes en cada tick.

**Al cambiar una configuración · API beta** usa el evento experimental [`packSettingChange`](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/packsettingchangeafterevent?view=minecraft-bedrock-experimental). El evento indica el nombre y el valor del ajuste, sin identificar a ningún jugador. Por ello, las acciones se ejecutan **una vez por cada jugador conectado**. Para guardar este inicio hace falta una dependencia de servidor `2.13.0-beta` o `2.14.0-beta` compatible con tu versión de Minecraft. Activa las API beta manualmente en un mundo de prueba. En la versión estable 2.12.0, elige un inicio del jugador como **Al usar un objeto**.

Si cambiar un ID o eliminar un control rompe referencias de eventos o borradores del taller, la revisión indica qué pasos se ven afectados. Deshaz el cambio, añade el nuevo control junto al anterior y guarda. En **Nodos**, cambia cada paso para que use el nuevo control, guarda los eventos y elimina el antiguo. Si editaste el manifiesto a mano, usa **Revisar cambios → Editar paso** para reparar una referencia. Comprueba también tus scripts manuales.

### Usar el paquete de recursos con Molang

Cada jugador elige sus valores del paquete de recursos (RP). En el editor de configuraciones, abre **Recursos → Molang** y pulsa **Copiar** junto a la expresión del control. Úsala en una animación, modelo, partícula o controlador de renderizado compatible. Sustituye los nombres de ejemplo por los tuyos.

| Objetivo | [Expresión Molang](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions?view=minecraft-bedrock-stable) |
| --- | --- |
| Comprobar un interruptor | `query.is_pack_setting_enabled('isla:animaciones')` |
| Leer un deslizador | `query.get_pack_setting('isla:volumen')` |
| Comprobar una opción | `query.is_pack_setting_selected('isla:calidad', 'alta')` |
| Comprobar si una selección múltiple incluye una opción | `query.is_pack_setting_selected('isla:efectos', 'chispas')` |

### Traducir y reutilizar configuraciones

En **Traducciones del addon → Idioma del juego**, escribe una línea por texto u opción. Pulsa **Aplicar al borrador** para cada idioma y cambia de idioma en **Vista previa** para comprobarlo. Antes de guardar, revisa las claves propuestas en `texts/<idioma>.lang` y la lista de idiomas en `texts/languages.json`. Cambiar el idioma de Superior Bridge deja esos archivos intactos.

La sección **Plantillas** del editor de configuraciones ofrece nueve ejemplos sin conexión para gráficos, animaciones, dificultad, aparición de entidades, habilidades, sonidos, accesibilidad, efectos visuales y mecánicas individuales. **Usar plantilla** añade controles al borrador. Conecta su comportamiento con nodos o Molang. **Guardar como plantilla** conserva los controles y sus textos en **Mis plantillas**. Los archivos de traducción quedan en el proyecto. Al reutilizar una plantilla de evento, selecciona controles compatibles en el paquete de destino.

## Biblioteca de plantillas

Abre **Crear → Plantillas**. Puedes explorar la biblioteca antes de crear un proyecto. Las fichas indican la versión mínima de Bedrock y los archivos que necesitarás. **Filtros** permite elegir categoría, dificultad, versión mínima o compatibilidad con el proyecto abierto. La revisión final también comprueba el contenido real de los archivos.

### Incluidas

Hay 14 ejemplos de creación y una colección aparte con nueve más en [**Configuración del addon**](#configuración-del-addon). Todos funcionan sin conexión. Prueba **Anillo solar** para dibujar sobre una textura, **Farol nocturno** para elegir la luz, **Cofre de viaje** para cambiar ingredientes o **Vigía de cobre** para ajustar la vida de un gólem. En eventos, **Probar** permite simular el recorrido sin generar archivos. Elige **Usar plantilla** para abrir una copia en el editor. Si el nombre ya existe, el taller propone otro.

### Mis plantillas

1. Guarda un objeto en el primer proyecto. Abre **Plantillas → Habilidad con recarga**. Elige el objeto y cambia la recarga a 12 segundos.
2. Pulsa **Probar → Simular jugador → Sí → Activar de nuevo**. Comprueba el aviso de espera y pulsa **Esperar 12 s y activar**.
3. Vuelve al editor. Pulsa **Usar plantilla → Revisar cambios → Añadir al proyecto**. Toca **Guardar como plantilla**, ponle un nombre y elige qué ajustes quieres ver al reutilizarla. Para partir de una creación ya guardada, entra en **Mis plantillas → Guardar como plantilla**.
4. En otro proyecto, añade **Anillo solar**. Abre tu habilidad en **Mis plantillas** y elige el anillo en **Objeto en la mano**. Puedes sustituir recursos por su nombre. El taller conserva las conexiones y las secuencias.
5. Abre la copia con **Usar plantilla** y revisa los cambios antes de añadirla. Editar un proyecto conserva tanto la plantilla como la creación de origen.

Se pueden guardar hasta 100 plantillas privadas en el dispositivo, aparte de los proyectos y sus copias `.brproject`. Si vas a borrar los datos de la aplicación o a cambiar de teléfono, exporta las que quieras conservar. **Eliminar** pide confirmación y solo borra la copia elegida.

### Compartir e importar

Abre una ficha de **Mis plantillas → Compartir plantilla**. Indica el autor y la licencia cuando corresponda. Pulsa **Revisar contenido** y despliega el contenido completo. Se incluyen los ajustes, los textos, los créditos, las conexiones y, si existe, el dibujo de 16 × 16. Las referencias propias se sustituyen por nombres genéricos. Comprueba que los textos que escribiste no contengan información privada. El archivo excluye los demás recursos del proyecto y los borradores.

**Exportar archivo** guarda una plantilla `.brtemplate.json` en la carpeta que elijas. Puedes enviarla por tu cuenta. Quien la reciba debe abrir **Mis plantillas → Importar plantilla**, revisar la ficha y tocar **Guardar en Mis plantillas**. Se admiten archivos de datos del taller de hasta 96 KiB. Si falta un recurso, selecciona un sustituto. La app rechaza scripts externos, rutas y conexiones inválidas.

### Comunidad

La primera galería contiene **Racha minera**, **Pluma celeste**, **Salto de luna** y **Mosaico de girasoles**, creadas por IMe. Toca **Guardar copia** para conservar el original en Mis plantillas. Para guardar tus ajustes como variante, aplica la plantilla a una creación y usa **Guardar como plantilla**. Se conservan los créditos de origen.

**Actualizar galería** consulta [el catálogo público](community.json) de GitHub. Si falla la conexión o la validación se mantiene la última galería disponible. Al actualizar una plantilla guardada, compara ambas versiones en **Revisar cambios**. La versión nueva se guarda por separado.

Para contribuir, abre **Compartir plantilla → Revisar contenido → Proponer a la comunidad**. Copia la plantilla, abre la propuesta en GitHub y pega el contenido. El envío se hace público cuando lo confirmas en GitHub. Un responsable revisará la propuesta antes de incorporarla. También puedes **Reportar o solicitar retirada** desde la ficha. Evita incluir información personal en el reporte público.

## Tu primera habilidad

Vas a darle visión nocturna al jugador cuando pulse **Agacharse** con la Gema lunar en la mano. Si sostiene otro objeto, el evento termina sin aplicar el efecto.

1. Toca **Crear → Seguir un ejemplo · Gema lunar → Crear proyecto**. Si tienes otro proyecto abierto, usa **Crear → Inicio rápido → Usar un ejemplo**, elige un nombre nuevo y pulsa **Crear proyecto**.
2. Personaliza la gema si quieres. Toca **Revisar cambios → Añadir al proyecto**. Pulsa **Copiar comando** para conseguirla después en el juego.
3. Toca **Crear habilidad para Gema lunar**. Verás tres pasos conectados. **Cuando** detecta la pulsación, **Objeto en la mano** comprueba la gema y **Aplicar efecto** concede visión nocturna durante 30 segundos. Toca el efecto para cambiar su duración y confirma con **Listo**.
4. Pulsa **Probar**. Elige **Sí** para seguir el camino que activa el efecto. Toca **Sí · Cambiar** y elige **No** para probar la otra salida. Pulsa **Volver al editor**.
5. Pulsa **Revisar cambios → Añadir al proyecto**. Si el proyecto necesita activar los scripts, revisa los cambios propuestos y usa **Activar y añadir evento**.
6. Pulsa **Exportar .mcaddon**. Cuando aparezca el aviso de descarga, elige dónde guardarlo. Abre el archivo en Minecraft y activa ambos paquetes en un mundo de prueba con trucos. Pega el comando en el chat, selecciona la gema en la barra y pulsa **Agacharse**.

Para probar la habilidad con un objeto ya creado, entra en **Crear → Nodos → Visión nocturna**. La plantilla propone el último objeto guardado en el taller o un fragmento de amatista. Toca **Objeto en la mano**, busca otro por su nombre y confirma con **Listo**.

## Cómo editar los eventos

**Crear → Evento** abre un formulario con una bienvenida de ejemplo. **Crear → Nodos → Nuevo evento** empieza con un solo nodo. Alterna entre **Guiado** y **Nodos** mientras trabajas. Ambas vistas editan el mismo evento. Abre **Nodos → Mis eventos** para retomar un evento guardado. Para continuar una edición pendiente, abre **Nodos → Borradores**.

### Conserva tu trabajo

- **Borrador local** indica que la app conserva los pasos y conexiones en este dispositivo, incluso si cierras la aplicación. Los borradores se separan por proyecto. El historial de deshacer se limita a la sesión.
- En los paneles toca **Listo** para aplicar los cambios al borrador. Si pulsas Atrás con cambios pendientes, **Seguir editando** te devuelve al panel. Si la app se cierra antes de que confirmes, puedes perder lo escrito en ese panel.
- Para pasar del borrador al proyecto pulsa **Revisar cambios**, lee **Cómo funciona el evento** y elige **Añadir al proyecto** o **Guardar cambios**. La copia y el add-on solo incluyen lo que hayas guardado en el proyecto.
- Para quitar un borrador pulsa la **×** junto a su nombre y elige **Descartar**. La ficha guardada y los archivos del proyecto se conservan. Si el dispositivo se queda sin espacio, verás **Sin guardar**. No cierres la app hasta guardar los cambios.
- Antes de desinstalar o borrar los datos de la aplicación, guarda cada evento, crea una copia y comprueba que el archivo esté fuera de la carpeta de la app.

### Trabaja con el lienzo

| Quiero… | Cómo hacerlo |
| --- | --- |
| Cambiar cuándo se activa | Toca **Cuando** o elige **Cuando ocurra…** en la vista guiada. |
| Añadir un paso | Pulsa **+** en una salida libre. Busca una acción, condición o espera y confirma con **Listo**. |
| Insertar entre dos pasos | Abre el nodo anterior y pulsa **Insertar** en la salida correspondiente. |
| Conectar dos nodos | Toca la salida del primero y la entrada del segundo, o arrastra el cable. Cada salida admite un destino. Varias ramas pueden llegar al mismo paso. |
| Buscar un paso | Toca la lupa y escribe su número, su nombre o un detalle, como «visión nocturna». El lienzo lo centra y lo resalta. |
| Conectar pasos lejanos | Toca una salida y después la lupa. Elige el destino en la lista. Puedes empezar también desde la entrada y elegir una salida disponible. |
| Duplicar una acción | Toca el paso y elige **Duplicar paso**. Se inserta una copia a continuación. Si duplicas una llamada a una secuencia, ambas usan la misma secuencia. |
| Quitar un enlace | Toca la salida ocupada y selecciona **Desconectar** o **Quitar**. También puedes elegir **Terminar aquí** en **Conexiones**. |
| Moverme por el lienzo | Arrastra el fondo para desplazarte. Usa dos dedos para cambiar el zoom. Arrastra un nodo para moverlo y pulsa **Ordenar** para distribuirlos de arriba abajo. |
| Corregir un cambio | Usa **Deshacer** o **Rehacer**. Si falta una conexión, pulsa **Revisar cambios** y usa el botón junto al aviso para elegir una salida o añadir el paso que falta. |
| Ver el código | Pulsa **Revisar cambios → Ver archivos**. Si solo cambiaste la posición de los nodos, el taller puede guardar la ficha sin modificar el código. |

El botón **Buscar** de la barra de atajos o **Ctrl+F** abre la búsqueda. **Ctrl+Z** deshace y **Ctrl+Y** rehace. **Ctrl+S** confirma los datos del panel activo o te lleva a la revisión. Aún tendrás que confirmar el guardado.

### Prueba el evento antes de exportar

**Probar** recorre el evento paso a paso y suma las esperas al instante. Puedes elegir las ramas a mano. En eventos con recargas, variables o etiquetas, **Simular jugador** permite comprobar varias activaciones seguidas.

1. Abre **Nodos → Habilidad con recarga → Probar → Simular jugador**.
2. Elige **Sí** para indicar que el jugador lleva el objeto en la mano. La primera activación aplica el efecto.
3. Pulsa **Activar de nuevo**. En el recorrido verás por qué se toma la rama **No** y aparece el aviso de recarga.
4. Pulsa **Esperar 30 s y activar**. El tiempo avanza y la habilidad vuelve a estar disponible. **Reiniciar** comienza una prueba nueva.

El jugador simulado empieza sin etiquetas ni recargas, con variables en cero. Los cambios duran mientras haces esa prueba. La simulación no ejecuta Minecraft ni lee el inventario real. Para comprobar sonidos, partículas, efectos y comportamiento en un mundo, exporta el add-on y pruébalo en el juego.

Si usas un ID manual que el taller desconoce, verás un aviso antes de guardar. Puedes **Volver a editar** o continuar si viene de otro paquete o de una versión más reciente del juego.

### Elige una plantilla

En **Crear → Nodos** encontrarás estos seis ejemplos. Si guardas un interruptor en el paquete de comportamiento, aparece también [**Habilidad con interruptor**](#una-habilidad-con-interruptor).

| Plantilla | Qué hace |
| --- | --- |
| Visión nocturna | Al pulsar **Agacharse** con el objeto elegido, aplica el efecto. |
| Habilidad con recarga | Comprueba el objeto y permite activar la habilidad cada 30 segundos por jugador. Mientras se recarga, muestra un aviso. |
| Rescate | Al recibir daño con seis puntos de vida o menos, da regeneración durante cinco segundos. Si queda más vida, muestra un aviso. |
| Premio al minar | Da cinco puntos de experiencia al romper piedra. También puedes guardar un bloque propio y tocar **Crear evento al romper** para usarlo en lugar de la piedra. |
| Corazones | Al pulsar **Agacharse**, crea una partícula de corazón tres veces con pausas de un segundo. |
| Bienvenida | Al entrar al mundo, envía un saludo y reproduce un sonido. No se repite al reaparecer. |

### Cómo elegir el inicio y las condiciones

Puedes empezar al entrar al mundo, romper un bloque, pulsar **Agacharse**, interactuar con un bloque, golpear a una criatura o jugador, recibir daño o usar un objeto. **Al usar un objeto** requiere una acción de uso efectiva, como lanzar una bola de nieve. Para una gema decorativa, elige **Al pulsar Agacharse** y comprueba **Objeto en la mano**.

Una condición abre dos caminos. **Sí** se sigue cuando se cumple y **No** cuando falla. Puedes dejar una salida libre para terminar en ese punto. **Tipo de bloque** solo está disponible al romper un bloque o interactuar con él. Para una interacción, cuenta la primera activación válida, como abrir un cofre.

También puedes comprobar la vida, la hora nocturna, una etiqueta, si el jugador está agachado, el tiempo de recarga o una variable. **Cambiar variable** permite fijar, sumar, restar o multiplicar un valor. Cada jugador empieza en cero. Para compartir ese valor entre dos eventos del proyecto, usa el mismo prefijo y nombre de variable en ambos.

### Reutilizar y repetir acciones

En **Añadir un paso**, toca **Crear secuencia**. Escribe un nombre, por ejemplo `Premio`, y añade **Dar experiencia** y **Reproducir sonido**. Confirma con **Listo**. Ahora puedes añadir **Premio** desde **Mis secuencias** en otras ramas de ese evento. Editar la secuencia actualiza todos sus usos dentro del mismo evento. Si quitas su último uso, puedes recuperarla en **Mis secuencias** o eliminarla en **Añadir un paso → Secuencias sin usar**.

Usa **Esperar** para hacer una pausa y **Tiempo de recarga** para limitar la frecuencia de una habilidad. El tiempo de recarga empieza al seguir la salida **Sí**. Al salir el jugador del mundo se cancelan sus esperas y se reinician sus recargas.

Para hacer varias vueltas, añade **Repetir**. Conecta los pasos que quieras repetir a la salida **Repetir** y deja que esa rama termine por sí sola. Conecta lo que debe ocurrir al final a la salida **Luego**. El editor rechaza los cables que vuelven a un paso anterior y las repeticiones dentro de otra repetición.

### Límites del editor de eventos

| Elemento | Límite |
| --- | --- |
| Evento | Un inicio y hasta 40 nodos conectados, con al menos una acción |
| Secuencias | Hasta 8 por evento, cada una con 1 a 8 acciones sin esperas ni llamadas a otras secuencias |
| Repetición | De 2 a 10 vueltas |
| Espera y recarga | De 1 a 60 segundos por espera y de 1 a 3600 por recarga |
| Efecto | De 1 a 600 segundos, niveles 1 a 5 |
| Mensajes y experiencia | Hasta 130 caracteres por mensaje y de 1 a 20 puntos por recompensa |
| Entrega de objetos | De 1 a 64 por acción y hasta 256 por activación |
| Recorrido completo | Hasta 400 pasos y 10 minutos de espera acumulada por activación |

Los eventos generan JavaScript para **`@minecraft/server` 2.12.0 estable** de forma predeterminada. El taller también reconoce [dos versiones beta](#conectar-el-paquete-de-comportamiento-a-los-eventos). Un proyecto importado con scripts necesita una dependencia compatible y un archivo de inicio `.js` directamente en la carpeta `scripts` del paquete de comportamiento. En proyectos sencillos con objetivo 1.26.70 el taller puede activar los scripts al guardar el primer evento. Conserva una copia antes de modificar los archivos a mano. El taller protege los cambios manuales cuando intentas guardar la ficha otra vez.

## Dibuja una gema y prepara su receta

Si ya te gusta la textura de tu gema, abre **Crear → Receta**, ponle nombre a la receta, selecciona **Cambiar resultado → Gema lunar** y pasa al punto 4.

1. Si ya guardaste la gema, ábrela en **Crear → Mis creaciones**. Para empezar de cero, pulsa **Crear → Seguir un ejemplo · Gema lunar → Crear proyecto**.
2. Activa **Dibujar textura** y elige un diseño. Toca un color y desliza el dedo sobre el dibujo. **Rellenar** cambia toda una zona del mismo color. **Tomar color** copia el color de un píxel. Usa **Deshacer** o **Rehacer** para corregir el dibujo.
3. Pulsa **Revisar cambios** y elige **Añadir al proyecto** o **Guardar cambios**. Toca **Crear receta para Gema lunar**. La receta de ejemplo lleva un fragmento de amatista en el centro y cuatro lingotes de hierro, uno arriba, otro abajo y uno a cada lado.
4. En **Cambiar ingrediente**, busca un material por su nombre. Toca una casilla para colocarlo. Toca otra vez el mismo material para quitarlo. Elige **Con patrón** para exigir esa forma o **Sin patrón** si solo importan los ingredientes y las cantidades.
5. Elige cuántas gemas obtienes. Pulsa **Revisar cambios → Añadir al proyecto → Exportar .mcaddon**. Abre el archivo en Minecraft, activa los dos paquetes en un mundo nuevo y coloca los ingredientes en una mesa de trabajo.

El editor usa dibujos de 16 × 16. **Importar PNG** admite imágenes cuadradas de hasta 1024 × 1024 y 4 MB, y ajusta la resolución a 16 × 16. Los objetos admiten píxeles transparentes. En los bloques puedes elegir una textura base y cambiar cada cara. El modo opaco rellena los píxeles transparentes. Usa `alpha_test` para recortes o `blend` para transparencias parciales. Para dibujar, el proyecto debe incluir un paquete de recursos.

## Crea un bloque desde cero

1. Toca **Crear → Inicio rápido**. Escribe un nombre, por ejemplo Valle lunar. El asistente propone un prefijo para que Minecraft distinga tus archivos. Puedes cambiarlo en **Ajustes del proyecto (opcional)**. Deja la opción de eventos activa si quieres crear reglas de juego.
2. Toca **Crear proyecto**. Se crean un paquete de comportamiento y otro de recursos vinculados. Selecciona **Bloque**.
3. Ponle nombre y personaliza sus controles. Prueba con un bloque llamado Farol nocturno y sube la luz a 12. Los dibujos muestran colores aproximados de los materiales de Minecraft.
4. Toca **Revisar cambios**. Puedes desplegar **Ver archivos** para comprobar el contenido, volver para corregirlo o pulsar **Añadir al proyecto**. En la pantalla siguiente se puede deshacer ese guardado antes de salir de la ficha.
5. Guarda tus ediciones de bridge. Toca **Exportar .mcaddon**, elige la carpeta y abre el archivo en Minecraft. Activa ambos paquetes en un mundo de prueba. Con los trucos habilitados, usa el comando que aparece al guardar la creación. Para Farol nocturno sería `/give @s valle_lunar:farol_nocturno 1`.

Revisa los archivos compilados antes de exportar. Para actualizar un paquete instalado, conserva los UUID y avanza las versiones de ambos paquetes y sus dependencias. El contador opcional se guarda en este dispositivo y ajusta las copias exportadas. Exportar un .mcaddon para jugar y guardar una copia editable .brproject son operaciones distintas.

## Qué puedes hacer

- **Bloque** adapta los materiales, las caras, la minería, la luz, los estados y las permutaciones a la versión elegida. Gira la vista 3D para revisar tu textura.
- **Objeto** ofrece 12 apariencias, brillo, tamaño de pila y dibujo de texturas en formato 1.21.90.
- **Receta** permite elegir entre 42 materiales de Minecraft y los objetos y bloques disponibles en **Mis creaciones**. La cantidad del resultado respeta el límite de la pila.
- **Entidad** abre nueve plantillas y permite editar entidades existentes. La plantilla **Gólem** crea una criatura pequeña con seis materiales, vida, velocidad, huevo de aparición y animación si camina. Usa un modelo propio, texturas vanilla y el idioma de respaldo en_US. Aparece por huevo o comando.
- **Evento** permite enviar mensajes, mostrar avisos sobre la barra de objetos, dar experiencia, aplicar efectos, entregar objetos, reproducir sonidos, crear partículas, modificar variables y añadir o quitar etiquetas.
- Las plantillas se ofrecen para objetivos 1.21.130 en adelante. **Mis creaciones** permite editar o duplicar las últimas 100 fichas por proyecto. Guarda y cierra las pestañas que quieras actualizar.
- **Revisar → Comprobar compatibilidad** revisa formatos nuevos, identificadores repetidos dentro de cada categoría y errores de lectura en bloques, objetos y entidades. También detecta algunos componentes antiguos de bloques y objetos. Una advertencia requiere valorar el formato del archivo. Nunca migra esos archivos automáticamente.
- **Idioma** permite elegir el idioma de la aplicación o seguir el de Android. Algunas extensiones, diagnósticos y contribuciones externas pueden quedar en su idioma original.

## Copias y proyectos

La app guarda los proyectos en almacenamiento privado, separado del navegador. Guarda y cierra las pestañas antes de cambiar de proyecto. Abre **Proyectos** para pasar de uno a otro. Usa nombres diferentes si quieres conservar dos versiones.

- **Guardar copia .brproject** conserva los archivos guardados y excluye la carpeta `builds`. Desde la beta 4, las copias del taller incluyen hasta 100 fichas con sus dibujos. La beta 5 guarda también los nodos, sus posiciones y las secuencias. Las copias de la beta 3 solo incluían los archivos.
- **Abrir copia .brproject** recupera las fichas compatibles cuyo archivo principal sigue coincidiendo con el generado. Al importar proyectos antiguos se omiten los ajustes y extensiones globales.
- **Exportar .mcaddon** prepara los paquetes para jugar. Incluye los scripts generados y deja fuera las fichas editables. Conserva también tu copia `.brproject` si quieres seguir trabajando en los nodos.

## Importar y reparar scripts

En Windows puedes abrir **Proyectos** y **Revisar** directamente en la barra superior. Las instrucciones de instalación y apertura desde Android solo se aplican al móvil.

Superior Bridge analiza la ruta, el contenido y las referencias del proyecto sin ejecutar el código importado. Los archivos JavaScript y TypeScript de Minecraft van en `BP/scripts/`, incluidos los módulos auxiliares, las llamadas a `runCommand()` y los comandos registrados mediante la Script API de Minecraft. Reserva `BP/commands/` para los comandos de Dash. Al instalar la actualización, los archivos existentes se quedan donde están.

### Importar archivos o una carpeta

1. Abre un proyecto con un paquete de comportamiento. Guarda y cierra las pestañas de los archivos que podrías reemplazar. En **Crear → Proyectos**, pulsa **Importar scripts** para elegir uno o varios archivos `.js`, `.ts` o `.mcfunction`. Usa **Importar carpeta** para conservar las subcarpetas de los módulos. Para un paquete o proyecto completo, usa la importación de proyectos.
2. En **Revisar destinos**, comprueba cada ruta propuesta. Por ejemplo, si `main.js` importa `./lib/math.js`, conserva `math.js` en la subcarpeta `lib` junto a `main.js`. Revisa los módulos que falten antes de continuar. Puedes cambiar la categoría, **Elegir carpeta manualmente**, **Omitir** un archivo o **Cancelar** el lote. Si abriste un solo archivo desde Android, **Abrir sin importar** permite consultarlo por separado.
3. Resuelve los conflictos de nombres, incluidos los archivos `.ts` y `.js` que producirían el mismo archivo. Las copias idénticas se omiten. Revisa la lista de archivos existentes antes de marcar **Confirmar reemplazo**. Pulsa **Importar archivos** para aplicar el plan. Si ya elegiste una carpeta en el explorador del paquete, un archivo sin avisos, conflictos ni reemplazos va directamente a esa carpeta.

Puedes importar **hasta 256 archivos**, con un máximo de **2 MiB por archivo y 8 MiB por lote**. También cuentan los demás archivos de la carpeta elegida. Guarda el código en UTF-8. Las rutas admiten hasta 24 partes, incluido el nombre del archivo.

### Reparar una importación anterior

1. Guarda una [copia del proyecto](#copias-y-proyectos). Cierra las pestañas afectadas, incluida la de `manifest.json` si la reparación puede modificarlo. Pulsa **Crear → Revisar → Revisar scripts**.
2. Selecciona solo los movimientos que reconozcas. Compara las rutas originales y propuestas, las referencias entrantes y salientes y los posibles cambios en el archivo de inicio indicado en `manifest.json`. Una referencia sin resolver o dinámica puede impedir el traslado. Revisa el código antes de intentarlo de nuevo.
3. Pulsa **Crear copia y aplicar** para confirmar o **Cancelar** para dejar el proyecto como está. La app guarda una copia local de los archivos afectados antes de escribir.

Encontrarás **Deshacer última operación** en la pantalla de confirmación y en **Crear → Revisar**. Comprueba la lista de archivos y confirma. Cada proyecto permite deshacer solo la última importación o reparación de scripts en este dispositivo. Si editas después un archivo afectado, la app bloquea la restauración. Si falla la escritura, intenta recuperar los originales. Si aparece **Reintentar restauración**, revisa los archivos y vuelve a intentarlo antes de iniciar otra importación.

## Herramientas de Android

**Atajos** envía Ctrl+S, Ctrl+Z, Ctrl+Y, Ctrl+F y Esc al control activo. **Ampliar** oculta la barra y **Atrás** la recupera. Usa el selector de Android para importar y guardar archivos. La transferencia de archivos desde el editor admite hasta 512 MiB y depende de la memoria libre.

**Archivo** abre un editor independiente para un archivo UTF-8 de hasta 2 MiB. **Guardar** sobrescribe el archivo elegido y **Guardar como** crea una copia. El borrador privado se guarda tras una pausa al escribir y al salir a segundo plano. Al recuperarlo, elige **Guardar como**. **JSON** comprueba la sintaxis y admite comentarios, sin verificar los esquemas de Minecraft.

## Taller

- **Revisar** examina los manifiestos guardados del proyecto, los UUID, las versiones, las referencias entre paquetes y la ruta del script inicial. Toca un archivo para abrirlo. El análisis es orientativo y no comprueba todas las reglas de Minecraft.
- **IDs** busca por nombre en 3.448 entradas distribuidas en siete categorías. Un mismo identificador puede figurar en varias categorías. Toca una entrada para copiarla. Los resultados dependen del catálogo y no de la versión objetivo del proyecto.
- **Datos** consulta la publicación estable más reciente de Mojang/bedrock-samples cuando pulsas Buscar actualización. Solo actualiza los datos del buscador. Descarga siete archivos JSON, valida las categorías y guarda la nueva versión localmente. Se puede restaurar la copia incluida. No descarga código ejecutable. El editor incluye los esquemas base y las plantillas. En [Definiciones de Bedrock](quality/UPDATES.md) puedes revisar paquetes firmados con componentes adicionales. La galería de la comunidad tiene su propio botón de actualización.
- Para crear un proyecto con scripts activa Behavior Pack, usa 1.26.70 y deja desactivada la opción experimental de GameTest. Activa Script API estable para generar un módulo JavaScript, un archivo inicial BP/scripts/main.js y dependencias de @minecraft/server 2.12.0 y @minecraft/server-ui 2.4.0. El flujo experimental antiguo es independiente. Revisa script-update/SCRIPT-API.md para las versiones incluidas.

## Datos y límites

La interfaz usa Android System WebView y una copia local de los recursos de [bridge.](https://editor.bridge-core.app). La capa de Android está en Java. El taller usa JavaScript y las API internas de bridge. Algunas extensiones y servicios remotos requieren Internet. Las pruebas automatizadas de esta beta cubren el editor en Chromium y la generación de scripts. Quedan pendientes las pruebas en un teléfono físico y en Minecraft.

### Sugerencias de componentes en la beta 9

1. Abre el JSON de un bloque, objeto o entidad del paquete de comportamiento. Comprueba el campo `format_version` al principio del archivo. Las sugerencias siguen ese formato aunque el objetivo del proyecto sea otro.
2. Selecciona **components** en el árbol o pide sugerencias dentro de las llaves de `components` en el editor JSON. Prueba `minecraft:neighbor_change` en un bloque de 1.26.60, `minecraft:kinetic_weapon` en un objeto o `minecraft:can_stand_on_brittle_ice` en una entidad de 1.26.70.
3. Abre un componente para ver sus opciones. Por ejemplo, la forma de objeto de `minecraft:destructible_by_mining` usa `seconds_to_destroy` antes de 1.26.70 y `base_time_to_destroy` en ticks a partir de 1.26.70. Un segundo equivale a 20 ticks. Revisa los valores antes de cambiar el formato.

Si el formato es posterior, se mantienen las últimas sugerencias conocidas. Una versión fuera del selector puede mostrar un aviso. El editor conserva tu JSON. Las propiedades nuevas y los experimentos pueden variar en Minecraft. Haz una prueba en un mundo aparte. La actualización de IDs no modifica los esquemas de componentes ni el compilador.

Las comprobaciones se basan en las referencias oficiales de [bloques](https://learn.microsoft.com/minecraft/creator/reference/content/blockreference/examples/blockcomponents/blockcomponentslist), [objetos](https://learn.microsoft.com/minecraft/creator/reference/content/itemreference/examples/itemcomponentlist), [entidades](https://learn.microsoft.com/minecraft/creator/documents/introductiontoaddentity) y [eventos](https://learn.microsoft.com/minecraft/creator/scriptapi/minecraft/server/worldafterevents).

Para compilar la aplicación y ejecutar las pruebas, consulta la [guía de desarrollo](BUILD.md).
