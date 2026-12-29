# Bridge PC

[English](README.md) · **Español** · [Bridge Mobile para Android](https://github.com/mexux0711-cyber/Bridge-Movile)

Bridge PC es la adaptación para computadora de Bridge Mobile, una herramienta para crear addons de Minecraft Bedrock. Parte de [Bridge Mobile 2.7.54 beta 10](https://github.com/mexux0711-cyber/Bridge-Movile/tree/v2.7.54-beta10). **La versión de escritorio está en desarrollo. Todavía no hay instalador para PC.**

## Trabajo en paralelo

Los dos proyectos comparten el historial inicial. Cada repositorio tiene su propia rama principal, incidencias y publicaciones.

| Área | Dónde se trabaja |
| --- | --- |
| Ventana, menús, teclado, ratón y archivos de PC | [Bridge-PC](https://github.com/mexux0711-cyber/Bridge-PC) |
| WebView, controles táctiles, selector de Android y APK | [Bridge-Movile](https://github.com/mexux0711-cyber/Bridge-Movile) |
| Taller, nodos, configuración del addon, plantillas y validación | [Módulos del editor](app/assets), [esquemas](changes) y [pruebas](v3). Los cambios compartidos se revisan en ambas plataformas. |

Mantendremos la compatibilidad con los proyectos `.brproject`, las plantillas `.brtemplate.json` y los addons `.mcaddon`. Los cambios de cada plataforma se incorporan a la otra tras revisar el código y repetir las pruebas correspondientes.

Consulta la [hoja de ruta](ROADMAP.md) y las [pruebas iniciales](README.md#check-the-starting-point). Las instrucciones de compilación heredadas y `build-windows.py` generan una APK de Android.

## Créditos

- [IMe](https://github.com/mexux0711-cyber) · Creador y desarrollador de Bridge Mobile.
- [Hirxs](https://github.com/Hirxs) · Desarrollador.

El proyecto parte del editor [bridge. v2.7.54](https://github.com/bridge-core/editor/tree/v2.7.54) y es independiente de bridge-core, Mojang y Microsoft. [Licencia GPL v3](LICENSE) · [Créditos y dependencias](NOTICE.md).
