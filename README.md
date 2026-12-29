# Bridge PC

**English** · [Español](README.es.md) · [Bridge Mobile for Android](https://github.com/mexux0711-cyber/Bridge-Movile)

Bridge PC is the desktop port of Bridge Mobile for creators of Minecraft Bedrock add-ons. Development starts from [Bridge Mobile 2.7.54 Beta 10](https://github.com/mexux0711-cyber/Bridge-Movile/tree/v2.7.54-beta10). **The desktop version is in development. There is no PC installer yet.**

## Working on both platforms

The two projects share their original Git history. Each repository has its own main branch, issue tracker and releases.

| Area | Where to work |
| --- | --- |
| PC window, menus, keyboard, mouse and file access | [Bridge-PC](https://github.com/mexux0711-cyber/Bridge-PC) |
| Android WebView, system picker, touch toolbar and APK | [Bridge-Movile](https://github.com/mexux0711-cyber/Bridge-Movile) |
| Workshop, event nodes, pack settings, templates and validation | [Editor modules](app/assets), [schema patches](changes) and [tests](v3). Review shared changes in both projects. |

Keep platform changes separate from shared fixes. To bring a shared fix to this checkout, fetch the mobile branch without its release tags, inspect the relevant commit, then cherry-pick it and run the affected tests. Use the same review process in the other direction. Preserve compatibility with `.brproject`, `.brtemplate.json` and `.mcaddon`.

## Check the starting point

The following tests run with Node.js 20 or newer and need no Android SDK or downloaded editor assets.

```sh
git clone https://github.com/mexux0711-cyber/Bridge-PC.git
cd Bridge-PC
node validator/test.cjs
node checks3.cjs
node v3/pack-settings-test.cjs
node v3/flow-settings-test.cjs
node v3/template-settings-test.cjs
```

See the [desktop roadmap](ROADMAP.md). The inherited [build instructions](BUILD.md) and `build-windows.py` package Android APKs. Desktop packaging is still pending.

## Credits

[IMe](https://github.com/mexux0711-cyber) created and develops Bridge Mobile with [Hirxs](https://github.com/Hirxs). This independent port builds on [bridge. v2.7.54](https://github.com/bridge-core/editor/tree/v2.7.54). See the [GNU GPL v3 license](LICENSE) and [third-party notices](NOTICE.md).
