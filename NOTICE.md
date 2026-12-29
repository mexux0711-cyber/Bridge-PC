# Credits and third-party components

[IMe](https://github.com/mexux0711-cyber) created Superior Bridge as an independent Android adaptation of bridge. The earlier editions were called Bridge Mobile and Bridge PC. The development team consists of IMe and [hirxs](https://github.com/Hirxs).

Superior Bridge is distributed under the [GNU General Public License v3.0](LICENSE). Third-party tools and resources retain their own license terms.

Superior Bridge for Windows shares the Android editor. IMe is the creator and developer, and hirxs is a developer. See [desktop notices](desktop/NOTICE.md) for the Windows dependencies. The Windows distribution includes the Microsoft WebView2 SDK license and notices alongside the executable.

## Upstream projects and dependencies

- [bridge-core/editor v2.7.54](https://github.com/bridge-core/editor/tree/d60e0227c65a15678e186193fb68bba38181ffa7) is the upstream editor. The setup process downloads compiled assets from [bridge.](https://editor.bridge-core.app/) and applies the changes in this repository.
- [bridge-core/editor-packages](https://github.com/bridge-core/editor-packages/tree/2cc275867db40df68905b96ebf401848a7e6b683) provides definitions and templates. Superior Bridge uses the package distributed with [this editor revision](https://github.com/bridge-core/editor/tree/e701d172cd292d0e87364ea48b2d96d76ce15620). See the [MIT notice](app/assets/LICENSE-packages.txt).
- Microsoft publishes the `@minecraft` type declarations on npm. See the [MIT license](script-update/LICENSE-Minecraft.txt) and [pinned versions](script-update/sources.json).
- The build generates identifier lists from [Mojang/bedrock-samples v1.26.70.3](https://github.com/Mojang/bedrock-samples/tree/v1.26.70.3/metadata/vanilladata_modules). Setup downloads the source files under the terms in [Mojang's notice](modern/license.md).
- [Component notes](changes/COMPONENTS.md) link to the Mojang sample data, Bedrock schemas and creator documentation used to check the new completion rules. [components.json](changes/components.json) records sources for each change.
- The build uses Android, Eclipse, and Java tools. [dependencies.json](dependencies.json) lists their sources and checksums.

Minecraft is a trademark of its respective owners. Superior Bridge is a community project independent of bridge-core, Mojang, and Microsoft. It has no official sponsorship or endorsement from Mojang or Microsoft.
