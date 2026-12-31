<img src="app/assets/img/superior.png" width="104" height="104" alt="Superior Bridge">

# Superior Bridge

**English** · [Español](README.es.md) · [Superior Bridge for Android](https://github.com/mexux0711-cyber/Bridge-Movile)

Create Minecraft Bedrock add-ons on Windows with Superior Bridge. The editor, workshop and schemas work offline. This desktop edition shares its editor with the [Android project](https://github.com/mexux0711-cyber/Bridge-Movile).

## Windows Beta 1 r17 · Compiler and export reliability

`0.1.0-beta.1` · File version `0.1.0.17`

[Windows installer](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe) · [Portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip) · [Checksums and notes](desktop/COMPILER-21.md) · [Android Beta 21](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta21)

Save open tabs and run **Project Diagnostics** before exporting. The editor checks scripts, component registrations, block placement and the final archive. If a blocking error appears, open the indicated file, fix the problem and check again. You can still save a `.brproject` backup while export is blocked.

An incomplete check shows what still needs verification. Server tests leave rendering and player interaction in the Minecraft client untested. [Export guide](quality/COMPILER-21.md) · [Test results and limits](quality/COMPILER-21-REVIEW.md)

### Blocks and animations

Review placement repairs together before applying them. Reuse an unchanged sample slab after restoring the previous model. If the saved model has changed, keep it and create a separate copy.

When **Duplicate** lands on an occupied frame, compare the two poses before replacing the key. Cancelling keeps your selection and undo history. If two diamonds already overlap, open **Pose** to compare their exact times and values before editing. The editor protects entity-relative rotation and flags assignments that could play a clip twice.

Choose fixed orientation, four directions or sixteen directions. Enable top and bottom placement independently. Preview all 32 combinations without changing the card. Stable sixteen-way rotation requires format 1.26.40 or later.

[Maintenance guide](quality/MAINTENANCE-20.2.md) · [Animation recovery](v3/ANIMATION.md) · [Block placement](quality/PLACEMENT.md)

### Animation editor

Open the [editable Brisa example](examples/Brisa-Look.brproject) using **Create → Projects → Open .brproject backup**. Choose **Entity Designer → Animations → Idle → Edit**. Click the head in the model or bone tree, select a diamond on the timeline and turn the green Y ring. Drag the background to orbit. The wheel zooms the scene. Check the files in **Review & save** before writing.

For your first clip, choose **Make it look around** under **Start with**, then **Create animation**. Follow the [one-second loop guide](v3/ANIMATION.md). Save a clip on its own or assign it to an action. Use a separate Minecraft world to check transitions and effects.

## Custom block components

Find the block script that a component needs. Open **Custom components** in the block editor, check its status and review the proposed files before linking or adding a test message. For a missing block, start with **Project Diagnostics → My block is missing**.

A registration after an early return or a previous `await` may never run during startup. If the result is uncertain, [check the script and its imports](quality/CUSTOM-BLOCKS.md) before testing in Minecraft.

## Visual behavior

Build **Vigía** with **Create → Entity → Behavior**. A native guardian uses built-in Bedrock goals. The optional Script API variant alerts once, pursues a visible zombie and returns to its post. Follow a decision in **Test**, edit the winning rule in **Nodes** and save the complete project to keep editing on the other device.

[First guardian](v3/VIGIA.md) · [Editable examples](examples/VIGIA.md) · [Behavior reference](v3/AI-MODEL.md)

## Library and measurements

Save a complete creation once, reuse it in another namespace and measure the copy in Entity Designer. Open **Create → Library → Community → Brisa** offline and save an independent copy. In **Measure**, set her resting height to 15 blocks. Review the hitbox and compare two openings before exporting.

[Library and Brisa](v3/LIBRARY.md) · [Measurements](v3/MEASURE.md)

## Import resources in any order

Use Explorer or drop multiple files in Entity Designer. Choose geometry, animation or PNG filters when importing individual resources. Load a texture, animation or model first and keep your chosen clips when you change geometry. If the new model lacks a bone, check its name in the warning and keep, change or remove the animation.

[File selection guide](quality/IMPORTS.md) · [Original import checks](quality/IMPORT-RESULTS.md)

## Public downloads · Windows x64 · 0.1.0 Beta 1 · r17

Choose the installer to update Superior Bridge or the ZIP to run the portable edition.

[**Download the installer**](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe) · [**Portable ZIP**](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip) · [Checksums](desktop/COMPILER-21.md) · [Release notes](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1)

Use Windows 10 or 11 x64 with .NET Framework 4.8 and the [Microsoft Edge WebView2 Evergreen Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). These beta executables do not have an Authenticode signature. Windows may show an unknown publisher warning.

- **The installer** adds Superior Bridge to the current user's Start menu. Remove it from Installed apps.
- **Portable ZIP** needs no setup. Extract the entire folder and open **BridgePC.exe**. Keep the support files beside the executable.

Both downloads were built from [the same source commit](https://github.com/mexux0711-cyber/Bridge-PC/commit/959d08a4e42f91e21f477560a865c74293a59091). GitHub generates its automatic source archives from the original Beta 1 tag. Use the linked commit to reproduce r17.

## Entity Designer

[Designer tests and limitations](quality/ENTITY-RESULTS.md) · [Editable example](examples/Brisa.brproject)

Open a project with a behavior pack and a resource pack. Press **Ctrl+Alt+E** or choose **Create → Entity**. Follow the [Brisa walkthrough](quality/ENTITY-DESIGNER.md) to paint her texture, preview her walk and set her to follow a player holding an apple.

Drag to turn the model, use the wheel to zoom and scrub the timeline to inspect one animation at a time. Test movement, collisions and interaction in a separate Bedrock world. Transfer the complete `.brproject` backup to continue editing in [Android Beta 21](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta21).

## Save and export safely

Automatic exports and Quick Deploy share the last issued version for each pack on this device. Check individual faces, states and permutations before exporting. If a text save fails, keep the tab open and use **Save As** to keep a copy of the current edits.

[Recovery and export guide](quality/STABILITY.md) · [Test results](quality/STABILITY-RESULTS.md) · [Downloads and checksums](desktop/COMPILER-21.md) · [Windows measurements](desktop/checks/MEASURE.md) · [Build and test](BUILD.md)

## Custom blocks

Open **Create → Block** to draw a texture, choose a material for each face and rotate the preview. Project Diagnostics can help repair an older block. Review the changes before saving or exporting.

[Create your first block](quality/BLOCKS.md) · [Original r7 notes](desktop/BLOCKS.md) · [Test results and limits](quality/BLOCK-RESULTS.md) · [Screenshots](evidence/blocks17)

## UI Designer

Open a project and press **Ctrl+Alt+U** or choose **Create → UI Designer**. Start with an experience bar, an interactive shop or per-player settings. Try the controls in **Preview** and review the generated files before saving. Preview uses sample data. Check the result in a separate Bedrock world.

[Download five examples (ZIP)](https://github.com/mexux0711-cyber/Bridge-Movile/raw/refs/heads/main/examples/SuperiorBridge-UI-Designer-examples.zip) · [First design](quality/UI-DESIGNER.md) · [Example walkthroughs](quality/UI-EXCHANGE.md) · [Checks and limits](quality/UI-RESULTS.md)

To continue editing on [Android Beta 21 (APK)](https://github.com/mexux0711-cyber/Bridge-Movile/releases/download/v2.7.54-beta21/SuperiorBridge-2.7.54-beta21.apk), save your work and transfer the complete `.brproject` backup. Use the compiled `.mcaddon` to try it in Minecraft.

## Minecraft Live Sync

Save your project, open **Projects → Link to Minecraft** and choose Bedrock or Preview. Check the pack UUIDs and file changes before selecting **Back up and sync**. You can then enable **Synchronize on Save**. Use **Ctrl+Alt+M** to open the panel and **Ctrl+Alt+Y** to preview changes. [Guide](quality/LIVE-SYNC.md) · [Checks and limits](quality/LIVE-RESULTS.md).

## Checking your add-on

Windows r17 and Android Beta 21 share the same Bedrock validation rules.

Save your files, then open **Review → Project Diagnostics**. Check the suggested edits before applying a fix. For example, a block in format 1.26.20 or later needs a tag list such as `["dr:wood"]`. The same component on an item or biome keeps its nested list.

**Content Log Analyzer** can group repeated messages and help find the affected file. **Bedrock definitions** lets you review signed data updates without replacing the app. On Windows, **Ctrl+Shift+M** opens diagnostics and **Ctrl+Shift+L** opens the log analyzer.

[Windows setup](desktop/LIVE.md) · [Diagnostics and logs](quality/GUIDE.md) · [Bedrock validation tests](quality/RESULTS.md) · [Component changes](changes/BEDROCK.md)

## Updating Superior Bridge or Bridge PC

Close the editor and run the r17 installer under the same Windows account. It updates the existing installation in place. Look for **Superior Bridge** in Start. Your projects, settings and personal templates stay in the same profile. If you use the portable edition, extract the ZIP into a new folder and run **BridgePC.exe**.

## Optional Android installation checker

[Download the Windows checker](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-Android-Diagnostics.zip) to look up Android installer codes offline. The [optional device check](android-diagnostics/) requires the owner's permission. The checker compares installed versions with Android Beta 15 (code 16). A higher version is expected for Beta 21 (code 28). The Windows editor works without ADB.

## Import and repair scripts

Choose **Projects → Import scripts** or **Import folder**. The editor recommends `BP/scripts/` for Minecraft JavaScript and TypeScript and reserves `BP/commands/` for Dash commands. Review subfolders and conflicts before you confirm.

To fix a previous import, open **Review → Review scripts**. Check references and the manifest, select moves and choose **Back up and apply**. Use **Review** to undo the last operation in that project while the affected files are unchanged. [Tests and limits](changes/SCRIPT-VERIFICATION.md).

## First project

1. Select **Create** to start a local project. To work in File Explorer, choose **Open folder** first, select a parent directory and confirm access. Superior Bridge creates a dedicated **Bridge PC/projects** folder for new projects. It leaves existing local projects in place.
2. Use **Projects** to manage projects. After restarting, select **Open folder** to reconnect the last folder and allow access if Windows asks. Click again to choose a different location. Select the parent folder when reconnecting manually.
3. Save open tabs before exporting. Use the arrow beside **Open folder** to save or open a **.brproject** backup. Give imported projects a unique name. Transfer personal templates separately as **.brtemplate.json**. Export one portable creation as **.brresource.json** or back up your library as **.brlibrary**. Choose **Projects → Export .mcaddon** for Minecraft.

Both distributions use the same local profile on this Windows account, under `%LOCALAPPDATA%\BridgePC\WebView2`. Local projects, preferences and private templates stay there when you uninstall or move the portable folder. Export your work before changing PCs, removing the profile or testing an update. The editor runs offline. Optional community updates and external links need a connection.

| Shortcut | Action |
| --- | --- |
| Ctrl+Alt+U | Open UI Designer in a project |
| Alt+1, Alt+2, Alt+3, Alt+4 | Create, Projects, Nodes, Review |
| Alt+0, then arrow keys | Focus and navigate the toolbar |
| Ctrl+Alt+O, Ctrl+Alt+I, Ctrl+Alt+S | Connect a folder, open a backup, save a backup |
| Alt+L, F1 | Choose the language or show shortcuts outside the code editor |

See [the desktop build and checks](BUILD.md), the [shared workshop guide](GUIDE.md) and the [roadmap](ROADMAP.md).

## Working on both platforms

The two projects share their original Git history. Each repository has its own main branch, issue tracker and releases.

| Area | Where to work |
| --- | --- |
| PC window, menus, keyboard, mouse and file access | [Bridge-PC](https://github.com/mexux0711-cyber/Bridge-PC) |
| Android WebView, system picker, touch toolbar and APK | [Bridge-Movile](https://github.com/mexux0711-cyber/Bridge-Movile) |
| Workshop, event nodes, pack settings, templates and validation | [Editor modules](app/assets), [schema patches](changes) and [tests](v3). Review shared changes in both projects. |

Both checkouts include the same [reviewed editor snapshot](quality/editor.lock.json). Use the [shared checks](BUILD.md#shared-editor-verification) to compare the snapshots before integration. Keep native host changes in the platform that owns them. Preserve compatibility with `.brproject`, `.brtemplate.json` and `.mcaddon`.

## Shared editor checks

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

Build Windows packages with `python desktop/build.py --check --package`. The inherited `build-windows.py` script targets Android APKs.

## Credits

[IMe](https://github.com/mexux0711-cyber) created and develops Superior Bridge with [hirxs](https://github.com/Hirxs). This independent port builds on [bridge. v2.7.54](https://github.com/bridge-core/editor/tree/v2.7.54). See the [GNU GPL v3 license](LICENSE) and [third-party notices](NOTICE.md).
