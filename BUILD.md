# Build and test Superior Bridge for Windows

## Windows Beta 1 r17 · Release checks

Follow the [compiler verification guide](quality/COMPILER-21.md) with Android version code 28 and Windows file version 0.1.0.17. Run the package tests against the exact files intended for distribution. The Windows native file checks require the .NET Framework compiler. The Android file checks require a JDK. The Windows update test runs in a temporary profile. Use your retained copy of the previous installer and check its SHA-256 against the [archived r16 record](desktop/MAINTENANCE-20.2.md#archived-checksums) before running the test. Keep previous releases as comparison inputs. Substitute the current filenames when repeating older procedures.

```powershell
python quality/shared.py --peer ../Bridge-Movile
python quality/pack-integrity21-native.py
.\desktop\installer\test-setup.ps1 -SetupFile .\build\desktop\SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe -PreviousSetup .\build\desktop\SuperiorBridge-0.1.0-beta.1-win-x64-r16-setup.exe
```

### Paired Android and Windows checks

Use Python with assertions enabled, Node.js 22.12 or later, Playwright and a local Chromium executable in `CHROME`. From the Android checkout, pass the signed APK, portable ZIP and setup program. Substitute your own file paths. The optional placement add-on needs a new output path. [Placement tests](quality/PLACEMENT.md) and [animation support](v3/ANIMATION.md) describe expected outcomes.

```sh
python quality/shared.py --peer ../Bridge-PC
node quality/compiler21.mjs
node quality/script-compiler21.mjs
node quality/placement-compiler21.mjs
node quality/pack-integrity21.mjs
python quality/pack-integrity21-native.py
python quality/compiler21-browser.py candidate.apk portable.zip
python quality/pack-integrity21-browser.py candidate.apk portable.zip
python repair.py candidate.apk portable.zip
python repair.py candidate.apk portable.zip --separate
python duplicate.py candidate.apk portable.zip
python slab_reuse.py candidate.apk portable.zip
python check_animation_20_1.py candidate.apk portable.zip
python check_placement_20_1.py candidate.apk portable.zip --strict --addon placement.mcaddon
python quality/placement-workshop.py candidate.apk portable.zip
python v3/animation-maintenance.py candidate.apk portable.zip
python quality/artifacts.py candidate.apk portable.zip setup.exe
```

Run the [packaged library checks](v3/LIBRARY.md#packaged-acceptance) and the [dimension matrix](v3/MEASURE.md#regression-checks) with the [signed Android Beta 21 APK](https://github.com/mexux0711-cyber/Bridge-Movile/releases/download/v2.7.54-beta21/SuperiorBridge-2.7.54-beta21.apk) and the [Windows r17 portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip). The cross-platform commands below expect `SuperiorBridge-2.7.54-beta21.apk` in the Android checkout’s `build/` directory. Substitute local paths as needed.

Run the [import and cancellation checks](quality/IMPORT-RESULTS.md#repeat-the-checks) with the final APK, ZIP and installer. Playwright verifies the packaged editor. The separate Android emulator job checks actual URI grants and the external chooser.

**Windows Beta 1 r17 · Compiler and export reliability** · Windows x64 · File version 0.1.0.17. See [Published r17 checksums](desktop/COMPILER-21.md), [Live Sync notes](quality/LIVE-SYNC.md) and [shared editor verification](#shared-editor-verification).

Run the [stability checks](quality/STABILITY.md) against the final APK, portable ZIP and setup executable after packaging.

[Project home](README.md) · [Spanish quick start](README.es.md) · [Installer details](desktop/installer/README.md)

## Animation editor verification

Use Python 3.10+, Playwright for Python and Node.js 22 or newer. Run from this repository root after preparing the assets. Set `CHROME` to a local Chromium executable. The historical baseline uses the Beta 19.1 APK and a retained r13 portable ZIP. Check that ZIP against its [archived digest](desktop/BLOCK-COMPONENTS-RELEASE.md). Only the `--baseline` command requires these older packages. Adapt the paths to your copies. Run with Python assertions enabled.

```powershell
$env:CHROME = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:PYTHONUTF8 = '1'
$apk = '../Bridge-Movile/build/SuperiorBridge-2.7.54-beta21.apk'
$zip = 'build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip'
$setup = 'build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe'
python -B check_registration_paths.py '../Bridge-Movile/build/SuperiorBridge-2.7.54-beta19.1.apk' 'build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r13-portable.zip' --baseline
node v3/animation-keys-test.mjs
node v3/entity-view-test.cjs
node v3/entity-clip-test.mjs
python -B check_registration_paths.py $apk $zip
python -B check_block_custom_components.py $apk $zip
python -B quality/artifacts.py $apk $zip $setup
python -B v3/animation-viewport.py $apk $zip --out build/qa202/viewport
python -B v3/animation-browser.py $apk $zip --out build/qa202/browser
python -B v3/animation-browser.py $apk $zip --interactions --out build/qa202/browser
```

Only the baseline command allows the four known control-flow gaps per profile. Run both registration suites without `--baseline` on the new pair. Require the original compiled component and registration loss checks to pass.

The [Brisa walkthrough](v3/ANIMATION.md) starts with [the original project](examples/Brisa.brproject). Keep [the editable result](examples/Brisa-Look.brproject) separate. Four browser trips use fresh profiles for each leg. Compare the files inside `.brproject`, `.mcaddon` and the RP `.mcpack` after both directions. The [import fixture](v3/fixtures/brisa_look.animation.json) has 39 keys. Only head Y at 0.80 s changes from 22° to 30°. The separate interaction run covers cancelled edits, key movement, undo, selection, keyboard shortcuts and saving without assignment.

The browser harness serves archived editor files offline. It simulates Android file delivery and reduces the viewport to model a keyboard. A 2 MiB limit applies to each animation JSON file. Inspect unsupported tracks in code. Check idle, walking and the return to idle in a Bedrock client with only the example packs active. The isolated viewer cannot reproduce the full controller blend or game state.

For the Windows host, compare the ZIP digest with the reviewed checksum before running the smoke test on an interactive Windows desktop. The test uses a separate WebView2 profile and workspace.

```powershell
$sha = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
python -B desktop/checks/entity-webview.py --portable $zip --sha256 $sha
```

## Custom block verification

Use the [custom component checks](quality/CUSTOM-BLOCKS.md#reproduce-the-checks) to compare the signed Android APK and Windows portable ZIP. Set `CHROME` and install Playwright for Python as described below. From the Windows repository root, run these checks on the released packages.

```powershell
$apk = '../Bridge-Movile/build/SuperiorBridge-2.7.54-beta21.apk'
$zip = 'build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip'
$setup = 'build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe'
python quality/artifacts.py $apk $zip $setup
python check_block_custom_components.py $apk $zip
python quality/custom-ast-test.py $apk $zip
python quality/custom-guide-browser.py $apk $zip
python quality/custom-dist-browser.py $apk $zip
python quality/custom-support-browser.py $apk $zip
```

The browser tests run extracted assets. Test the actual hosts and try the [two-block example](quality/CUSTOM-BLOCKS.md#reproduce-the-checks) in Minecraft separately.

Use [the release checks](quality/BLOCK-RESULTS.md#reproduce-the-checks) for the packaged editor, portable ZIP, installer and both transfer directions. The [rule guide](changes/BEDROCK.md) explains the version gates. Follow [the update procedure](quality/UPDATES.md) to compare and lock the two checkouts. Check both final archives before updating the public downloads.

## Windows desktop build

Use a Git checkout on Windows 10 or 11 x64. Install Git, Python 3.10+, Node.js 20+ and the [WebView2 Evergreen Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Windows PowerShell 5.1, .NET Framework 4.8 with its built-in x64 C# compiler, `curl.exe` and `tar.exe` are required. Run from the repository root.

```powershell
python desktop/build.py --check --package
```

The first build downloads missing inputs. The builder verifies the editor assets from [dependencies.json](dependencies.json), the [Script API declarations](script-update/sources.json) and the pinned [Microsoft WebView2 SDK](desktop/build.py). It skips Android build tools. It rebuilds the shared editor, applies desktop changes in a staging folder and compiles the x64 shell and setup program. Use `--offline` to require cached inputs. A mismatch stops the build. Do not change pins to work around a failed download.

- `build/desktop/BridgePC/BridgePC.exe` launches the unpacked app. Keep this build folder disposable. Copy your work outside it.
- `build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip` contains the full app folder.
- `build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe` installs per user and includes a separate uninstaller.

Omit `--package` for a development build. The packages are unsigned. The portable and installed copies use the same persistent per-user profile. Distribution files exclude profiles, test fixtures and the test executable.

### Windows identity and updates

The [Windows Beta 1 release](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1) includes the r17 [installer](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe) and [portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip). Both packages use [source revision `959d08a4e42f91e21f477560a865c74293a59091`](https://github.com/mexux0711-cyber/Bridge-PC/commit/959d08a4e42f91e21f477560a865c74293a59091). GitHub generates the automatic source archives from the original Beta 1 tag. Use the linked commit to reproduce r17. Both packages share the Superior Bridge artwork. The Windows host, installer and uninstaller embed one ICO containing the prepared 16, 32, 192 and 256 px PNGs under `app/assets/img/icons`. The toolbar loads the 512 px `img/superior.png` from the local editor.

Keep the executable name `BridgePC.exe`, WebView2 origin `https://bridgepc.example/`, profile directory, installer inventory and registry key stable across revisions. The physical workspace remains `Bridge PC/projects`. The installer migrates unchanged shortcuts and leaves customized files in place. The isolated installer checks cover legacy inventories, conflicts and rollback.

### Verification

See the [visual identity checks](brand/README.md).

`--check` runs a separate build of the same host with an isolated WebView2 profile. The test blocks external HTTP requests, opens the workshop, exports a project and a compiled add-on, validates both archives, reloads the editor and reads the saved file. The second page receives a temporary Windows directory handle from the test host in place of a human selection. It writes a project there and verifies both manifests on disk. Test-only messaging and scripted output paths are compiled out of BridgePC.exe. See `build/desktop/checks/check.log` and the local PNG captures.

`--package` runs the component and manifest tests against the staged editor. Combining it with `--check` also exercises setup, update and removal in a disposable directory under TEMP with simulated registration. The [installer tests](desktop/installer/test-setup.ps1) use real files and shortcut targets.

For the separate compatibility suite, install Playwright for Python, set CHROME to a local Chromium-based executable and pass the local Android Beta 21 APK to the transfer test. Keep a [Beta 10 APK](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta10) for the older migration case. The commands below use Edge in PowerShell.

```powershell
$env:CHROME = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:PYTHONUTF8 = '1'
python desktop/workspace_test.py build/desktop/BridgePC/assets
python desktop/transfer_test.py ..\Bridge-Movile\build\SuperiorBridge-2.7.54-beta21.apk build/desktop/BridgePC/assets
node validator/test.cjs
node checks3.cjs
Get-ChildItem v3 -Filter *.cjs | ForEach-Object { node $_.FullName; if ($LASTEXITCODE) { throw $_.Name } }
```

The workspace suite tests cancellation and conflicts in an isolated browser store. The transfer suite runs the actual APK assets in Chromium with a simulated Android file provider. For manual acceptance, use the Windows pickers to connect a new folder, import a backup and save both export formats. Reopen the app, reconnect and check your files. In Minecraft Bedrock, try the add-on in a separate test world.

### Behavior checks

Use Node.js 22 or newer. Run the decision, generation and Library tests from this checkout. With the browser environment above, run the packaged walkthrough before the Library transfer test so the latter has a saved Vigía project.

```powershell
$apk = '../Bridge-Movile/build/SuperiorBridge-2.7.54-beta21.apk'
$zip = 'build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip'
node v3/ai-model-test.mjs
node v3/ai-output-test.mjs
node v3/ai-library-test.mjs
python v3/ai-browser.py $apk $zip --out build/qa202/walk
python v3/ai-library-browser.py $apk $zip --project build/qa202/walk/pc-script.brproject
python v3/ai-ui-test.py $apk $zip --out build/qa202/ai-final
```

The browser profiles exercise the packaged editors. Run [dedicated server checks](v3/AI-MODEL.md#dedicated-server-checks) separately in a disposable world. See [the example guide](examples/VIGIA.md) for in-game steps and limits.

## Shared editor verification

Use Node.js 22 or newer for the full quality suite. Run these checks after preparing the assets and before distributing a candidate. Each application includes a local copy of the editor and [reviewed definitions](changes/BEDROCK.md). The second checkout is needed only for the peer comparison. Compare the [block review revisions](quality/BLOCK-RESULTS.md).

```powershell
python quality/shared.py
python quality/shared.py --peer ../Bridge-Movile
python changes/test_routing.py
node beta9.cjs
node changes/bedrock-test.cjs
node quality/test.mjs
node quality/definitions-test.cjs
```

With both local builds available, substitute their actual paths in the following command. This checks the code and editor package inside each archive and runs the real JSON worker and diagnostics suites against the extracted resources.

```powershell
python changes/test-packaged.py ../Bridge-Movile/build/SuperiorBridge-2.7.54-beta21.apk build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip
```

See [release results](quality/STABILITY-RESULTS.md), the [schema audit](bedrock/AUDIT.md) and [how to review definition updates](quality/UPDATES.md). Keep signed definition data separate from application signing material. Never commit credentials or private keys.

## Release policy

**Windows.** Update the [existing Windows release](https://github.com/mexux0711-cyber/Bridge-PC/releases) in place. Upload the new installer and portable ZIP with revision-specific filenames. Verify both public downloads against the approved SHA-256 checksums before removing superseded packages. Keep one current installer and one current portable ZIP. Preserve the separate [optional Android diagnostics tool](android-diagnostics/). Update both READMEs and replace the release notes with the current download links, checksums and a link to the exact source commit used for both packages. Keep historical changes in the [changelog](CHANGELOG.md). Create a new Windows beta only when the project owner explicitly requests one.

**Android.** For every Android delivery, build a new beta and publish its APK in a new [Android release](https://github.com/mexux0711-cyber/Bridge-Movile/releases) with its own version and tag.

## Inherited Android build

To reproduce the Android package, use [the Beta 21 source](https://github.com/mexux0711-cyber/Bridge-Movile/tree/f4c6cc1b5526aaab62985a21992ddd3a594ee5c7) and its [build instructions](https://github.com/mexux0711-cyber/Bridge-Movile/blob/f4c6cc1b5526aaab62985a21992ddd3a594ee5c7/BUILD.md). Run the following Android commands in that checkout. The Android files inherited by the Windows repository describe the older Beta 12 build.

[Project home](README.md) · [Creator guide](GUIDE.md) · [Contributing](CONTRIBUTING.md) · [Script API completions](script-update/SCRIPT-API.md)

## Requirements

Run the commands from the repository root on **Linux x86_64**.

- To build the APK, install JDK 21 with `keytool`, Python 3.10 or later, Bash, `curl`, `unzip` and `zip`.
- Install Node.js 20 or later. Every build runs the offline JSON completion test before packaging.
- For browser tests, install Playwright for Python and a Chromium executable. The offline completions test also uses `timeout`.

## Prepare the editor and sign a local APK

```bash
python3 bootstrap.py
bash build.sh
```

[bootstrap.py](bootstrap.py) downloads the tools and editor assets listed in [dependencies.json](dependencies.json). It verifies each input against its SHA-256 digest and reuses verified local files on subsequent runs. It also checks the Script API declarations against [script-update/sources.json](script-update/sources.json) and fetches them from npm if needed. Run Python with assertions enabled. If a download fails verification, check the source before changing a recorded hash.

In the Android checkout, [build.sh](https://github.com/mexux0711-cyber/Bridge-Movile/blob/f4c6cc1b5526aaab62985a21992ddd3a594ee5c7/build.sh) defaults to `--local`. It creates a separate development build (`build/SuperiorBridge-dev.apk`, package `app.ime.bridgemobile.dev`) with a local key under `build/dev/`. Keep that key to update the development installation.

Android releases since Beta 9 use `app.ime.bridgemobile`. The public signing certificate has SHA-256 fingerprint `2260a257037a121715295a7964a1ec986c4c5f9a0858c5d70dbba3b488ba9a4b`. An update needs the same signing identity. Keep the installed release and [back up your projects](GUIDE.md#projects-and-backups) and private templates before updating.

The published Android package is **`SuperiorBridge-2.7.54-beta21.apk`**. The [Android manifest](https://github.com/mexux0711-cyber/Bridge-Movile/blob/f4c6cc1b5526aaab62985a21992ddd3a594ee5c7/app/AndroidManifest.xml) sets `versionName` to `2.7.54-beta21` and `versionCode` to `28`. Run the verifier in the Android checkout.

For unsigned checks run `bash build.sh --unsigned`. This creates `build/aligned.apk`, which Android cannot install until signed. For a public update, use `BRIDGE_KEYSTORE=/private/path/to/release.p12 bash build.sh --release`. The release path requires an existing keystore and compares the APK's signing certificate against the public release fingerprint. Keep an encrypted backup under the maintainer's control and verify restoration before publishing. Never put passwords or private keys in source control, release assets or chat.

## Windows checks

From Git Bash on Windows, set JAVA_HOME to JDK 21 and put Python 3.10+, Node.js 20+, curl.exe and tar.exe on PATH. Use `bash build.sh --unsigned` to prepare and verify the inputs and build the APK. [The Windows helper](https://github.com/mexux0711-cyber/Bridge-Movile/blob/f4c6cc1b5526aaab62985a21992ddd3a594ee5c7/build-windows.py) downloads Google's Windows Build Tools 35.0.0 and checks its pinned digest. The helper accepts `--local`, `--unsigned` and `--release`. The release mode uses the original external keystore with alias mobile and verifies the expected signer, v2 and v3 signatures, alignment, package name and version.

## Source map

| Path | Responsibility |
| --- | --- |
| [app/Main.java](app/Main.java) | Android WebView, native controls, file picker and exports |
| [Language.java](app/Language.java) and [language.js](app/assets/language.js) | Android language preferences, language picker and workshop labels |
| [app/TextEditor.java](app/TextEditor.java) | Standalone text editor, drafts and JSON validation |
| [workshop.js](app/assets/workshop.js) | Project management, checks and the Bedrock catalog |
| [creator-ui.js](app/assets/creator-ui.js) and [workshop.css](app/assets/workshop.css) | Guided creation screens and bridge themes |
| [pixel-art.js](app/assets/pixel-art.js) and [art-files.js](app/assets/art-files.js) | Touch drawing tools and texture registration in resource packs |
| [recipes.js](app/assets/recipes.js) | Crafting grid and recipe generation |
| [creation-files.js](app/assets/creation-files.js) | File change plans, validation and rollback |
| [app/assets](app/assets) | Block, item, entity and event generators |
| [flow-model.js](app/assets/flow-model.js) and [flow-editor.js](app/assets/flow-editor.js) | Shared event model, templates, forms, edit history and node inspectors |
| [template-ui.js](app/assets/template-ui.js) and [template-controls.js](app/assets/template-controls.js) | Template library, quick settings and resource selection |
| [template-model.js](app/assets/template-model.js) and [template-store.js](app/assets/template-store.js) | Template format, validation, private copies and gallery updates |
| [template-starters.js](app/assets/template-starters.js) and [community.json](community.json) | Offline examples and the reviewed public gallery |
| [flow-drafts.js](app/assets/flow-drafts.js) | Local drafts for each project and event |
| [flow-canvas.js](app/assets/flow-canvas.js) | Node canvas, connections, touch panning and zoom |
| [flow-engine.js](app/assets/flow-engine.js) | Validation, loop limits and JavaScript generation for Script API 2.12.0 |
| [flow-preview.js](app/assets/flow-preview.js) | Local event simulation without running project code |
| [Pack settings](app/assets/pack-settings.js) and [workshop UI](app/assets/pack-settings-ui.js) | Migration, reversible writes, translations, preview and control ordering |
| [Manifest rules](changes/MANIFEST.md) | Version gates, validation and generated V3 schema |
| [Component rules](changes/COMPONENTS.md) | Version routing, component definitions and regression tests |
| [changes/prepare.py](changes/prepare.py) | Patches for the pinned bridge. v2.7.54 modules |
| [validator/multi.py](validator/multi.py) | Support for multiple projects and imports |
| [v3](v3) | Editor translations, mobile labels and generator tests |

When moving to another version of bridge, check the internal APIs and modules the workshop imports. Update the patches and tests before changing the pinned versions. Edit the source files and rerun `python3 bootstrap.py` to regenerate the assets. The preparation step overwrites generated files.

## Translation files

[languages.json](v3/languages.json) maps each editor language to a mobile interface. English, Spanish, Brazilian Portuguese, French, German, Russian and Simplified Chinese cover the editor, workshop and Android controls. The original editor also offers Japanese, Korean, Dutch and Traditional Chinese. These four use English for the workshop and Android controls.

Edit [mobile.json](v3/mobile.json) for workshop and Android labels. Each Spanish source phrase is a key. Keep the same number of line breaks in each translation. For editor changes, follow the keys and placeholders in [en.json](v3/en.json). During preparation, [labels.py](v3/labels.py) validates the translations, builds the offline catalogs and registers the editor languages. Rerun `python3 bootstrap.py` before testing a translation.

## Local checks

These tests work before the first download of editor assets.

```bash
node validator/test.cjs
node checks3.cjs
(set -e; for f in v3/*.cjs; do node "$f"; done)
```

## Browser tests

After running `python3 bootstrap.py`, install Playwright in your Python environment. The tests expect a Chromium executable at `./chrome`. If that path already exists, check its target and skip the link command. Otherwise, use the command below or substitute the absolute path to your Chromium installation.

```bash
python3 -m pip install playwright
ln -s "$(command -v chromium)" chrome
```

Run these tests one at a time. The `run-test` helper starts a local server on port 8311. The Script API test uses port 8719.

```bash
bash run-test ui3.py
bash run-test undo3.py
bash run-test suite.py
bash run-test beta4.py
bash run-test beta5.py
bash run-test beta6.py
bash run-test beta7.py
bash run-test beta8.py
node beta9.cjs
python3 changes/test_routing.py
node changes/manifest-worker.cjs
python3 beta9.py --manifest
python3 beta10.py
python3 v3/flow-settings-browser.py
python3 v3/template-settings-ui.py
python3 canvas6.py
CHROME="$PWD/chrome" bash script-update/test-offline.sh
```

The tests use sample projects in Chromium. They inspect exported ZIP files, simulate the Android export interface and check that users can undo changes.

| Test | What it checks |
| --- | --- |
| [Beta 4](beta4.py) | Draw, save and export a creation, then restore the backup in a fresh browser profile. |
| [Beta 5](beta5.py) | Connect and disconnect nodes, simulate branches, create a sequence, export scripts and resume editing in another profile. Check both light and dark themes. |
| [Beta 6](beta6.py) and [canvas](canvas6.py) | Recover after reload, isolate projects, review IDs, use shortcuts, connect distant nodes, cancel gestures and navigate a 40-node canvas. |
| [Beta 7](beta7.py) | Exercise all five editors, replace resources across two projects, export a template and import it into a fresh profile. Check gallery updates with simulated network responses. |
| [Beta 8](beta8.py) | Check all 11 language choices offline, regional variants, fallback, template previews and narrow screens. Cancel a change, persist a manual choice across reloads and return to the system language. |
| [Beta 9](beta9.py) | Open the real block, item and entity tree tabs, check suggestion lists and test future formats and nested options alongside the [JSON worker](beta9.cjs). |

## Upgrade tests

Use `python3 upgrade10.py /path/to/beta9.apk /path/to/beta10.apk` to exercise both sets of editor assets in a single Chromium profile, then import the migrated backup in a fresh profile and reverse it. This simulates the Android picker and WebView origin. It cannot establish Android package upgrade behavior. Set CHROME to your browser executable for these checks.

To test moving between distinct installations, run `python3 transfer9.py BridgeMobile-beta9.apk BridgeMobile-beta8.apk`. It exports a project and a private template from Beta 8, restores both into a fresh browser profile using the new assets, reloads and compares the results. The Android file picker is simulated.

Place the five APKs in the repository root as `BridgeMobile-beta4.apk`, `BridgeMobile-beta5.apk`, `BridgeMobile-beta6.apk`, `BridgeMobile-beta7.apk` and `BridgeMobile-beta8.apk`. Rename downloaded copies to match these filenames.

```bash
python3 migration.py
```

[migration.py](migration.py) loads the assets from each APK in the same Chromium profile. It checks that events created in betas 4 and 5 survive updates, restores a draft for editing in beta 6 and saves it as a private template in beta 7. In beta 8 it switches to Brazilian Portuguese and compares the project files, scripts, workshop entries and private template with their previous values.

## Test on Android

Install the APK on a test phone and create a sample project. Check the keyboard, screen rotation, Back button and draft recovery. Export a backup through the system file picker, reopen it and confirm that your edits survived. Check the gallery update on the device. Export the add-on and try it in a Minecraft Bedrock test world.

Save your edits before switching languages. Tap **Language** in the Android toolbar, choose another language and tap **Apply and restart**. Check the toolbar, standalone text editor, workshop and bridge editor. Reopen the app to verify that the choice persists. Select **Use system language**, apply the change and confirm that the app follows the phone's preferred supported language.

## Script imports

See [how detection works](changes/SCRIPT-DETECTION.md) and [how to repeat the checks](changes/SCRIPT-VERIFICATION.md).

## Cross-platform review checks

Run with locally built artifacts from the corresponding Android and Windows revisions. Supply the APK first and the Windows portable ZIP second. The installer comparison uses the actual Windows setup file.

```sh
python quality/artifacts.py APP.apk PORTABLE.zip SETUP.exe
python quality/browser.py APP.apk PORTABLE.zip
python changes/test_script_api.py APP.apk PORTABLE.zip
python changes/test_portable.py APP.apk PORTABLE.zip
python changes/test_pack_import.py APP.apk PORTABLE.zip
node quality/bench.mjs
```

See [performance and compatibility](quality/LIVE-RESULTS.md) for the comparison method and device checks.

## Live Sync checks

Run `python desktop/build.py --offline --check --package` with cached dependencies. See [Windows host checks](desktop/LIVE.md).

Run these commands in either checkout after preparing both distributions. Supply the archives in Android, Windows ZIP, Windows setup order. Set `CHROME` to a Chromium browser and install Python Playwright before the browser checks.

```sh
node quality/live-test.cjs
python quality/artifacts.py ANDROID.apk WINDOWS.zip SETUP.exe
python quality/compile.py ANDROID.apk WINDOWS.zip
python quality/live-browser.py ANDROID.apk WINDOWS.zip
```

The browser checks use real packaged editor code with isolated fixture storage. Keep credentials, signing material, target paths and test worlds outside version control.

## UI Designer verification

Run the shared [test commands](quality/BLOCK-RESULTS.md#reproduce-the-checks) after preparing editor assets. The [original workshop checks](quality/BLOCK-RESULTS.md) cover Android Beta 17 and Windows Beta 1 r7. See the [stability checks](quality/STABILITY-RESULTS.md) for Android Beta 17.1 and Windows Beta 1 r8. Run the [Entity Designer checks](quality/ENTITY-RESULTS.md#repeat-the-checks) for r9 and the [file selection tests](quality/IMPORT-RESULTS.md#repeat-the-checks) for r10. Repeat both for r17 alongside the [library checks](v3/LIBRARY.md#packaged-acceptance). The two builds are independent. The peer checkout and both final packages are needed for the cross-platform checks only.
