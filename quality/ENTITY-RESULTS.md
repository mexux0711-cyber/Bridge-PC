# Entity Designer verification · Android Beta 18 and Windows Beta 1 r9

[Build Brisa visually](ENTITY-DESIGNER.md) · [Project](../examples/Brisa.brproject) · [Add-on](../examples/Brisa.mcaddon) · [Exchange results](../evidence/entity18/exchange.json) · [Runtime observations](../evidence/entity18/runtime.json)

The release builds use the [Android source](https://github.com/mexux0711-cyber/Bridge-Movile/commit/e177fef4f82e74e17c177d265c1eb54c693bde5b) and [Windows source](https://github.com/mexux0711-cyber/Bridge-PC/commit/c9ea7e49cee716d5f46960e4d89144a5e64e3e60). The shared input lock covers 240 files. No private signing material, game binaries or original vanilla packs are included.

| Artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| SuperiorBridge-2.7.54-beta18.apk | 16,845,653 | `47776d602b4e126728d2557a76c1879ad86ff09f3000c4e437e5c802fb20d679` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r9-setup.exe | 17,097,728 | `c6c32fdf2d3ae708426fd666d0659886a3988d1620806b204953aa534a547424` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r9-portable.zip | 16,910,729 | `d38c8554296d70ec8dcbc0c346ced8ed9f063a122df2866aa982e8e9252aa137` |
| Brisa.brproject | 389,635 | `d74088368189b0ff61abd26c29400852e856c343d3c2307a45be31baf74cf5fd` |
| Brisa.mcaddon | 387,980 | `00b75769c3404ddc06a9c68fe800c3261c4176a729a19fc9d0811a4f8271cb7c` |

The universal Android package retains `app.ime.bridgemobile`, uses version code 20, v2/v3 signing and the distribution certificate pinned from Beta 9. The separate development build uses the .dev ID. The Windows executables have no Authenticode signature. The setup payload matches all 257 files of the portable application and adds the uninstaller. The packaged editor check compared 636 entries across platforms and ran the schema and generation tests on their packaged bytes.

## Brisa without code

Playwright drove the workshop controls using the APK and ZIP in six isolated Microsoft Edge Chromium profiles, alternating the Spanish touch layout and English desktop layout. It generated two separate projects, one per direction. The retained example starts on the phone layout. Each direction followed creation, backup, import, a width change from 0.60 to 0.75 blocks, another backup and a final import. All six sessions reported zero diagnostics across 15 checked files. Each backup contained 19 files, including visual editing metadata. Each exported add-on had 15 game files.

- The generated client and server use `brisa:brisa`. The behavior file sets initial and maximum health to 20. It has no attack goal. The lure contains one item, `minecraft:apple`. The render, idle and walk links resolve. The egg uses the selected colors. The painted PNG survives the exchange byte for byte.
- The width edit changed the behavior file and its editor record only. Reopening preserved all source files and all compiled pack bytes. Archive timestamps can differ.
- The profiles use the same local workspace and automatic version increment. An earlier comparison mixed native directory access with the local workspace fallback, which have different defaults for **Increment Version**. The only differences were in the two exported manifests. The aligned test asserts 1.0.0 in both originals and 1.0.1 in both outputs, modules and pack dependency. Normal export and Quick Deploy also passed 1.0.1 → 1.0.2 → 1.0.3, the reverse order, cancellation, legacy history, manual mode and duplicate-click tests.
- Additional runs covered all nine gallery entries, the explorer menu, personal templates, undo and redo, resuming a draft, selecting from multiple geometries, importing related files, changing a texture variant, the PNG egg atlas, sound and particle assignments and fitting the collision box.

## Native checks

The [Android emulator test](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52683675119) drove the signed app on the API 37 image. It created BrisaTrial, chose the peaceful template, named Brisa and checked the save screen and the suggested summon command. The [Windows WebView2 test](https://github.com/mexux0711-cyber/Bridge-PC/blob/c9ea7e49cee716d5f46960e4d89144a5e64e3e60/desktop/checks/entity-webview.py) used the original ZIP assets with a test host and a temporary NTFS project. It opened the studio through its API, exercised the preview and controls, saved nine files, reloaded WebView2, reopened the project and checked that the 3D image signature matched. A simulated chooser supplied a real directory handle.

These two native checks use a different, shorter project, `brisatrial:brisa`, with the default health. The full tutorial uses `brisa:brisa`. The transfer tests simulate file handoff. No physical phone, USB transfer or personal game session was used.

[Android emulator screenshot](../evidence/entity18/android-emulator.png) · [Windows WebView2 screenshot](../evidence/entity18/windows-webview.png)

A touch-emulated rotation test kept the name, preview and review action across six viewports, opened the expanded preview, returned with Escape and saved. See [740 × 320 landscape](../evidence/entity18/landscape.png) and [1024 × 768 tablet](../evidence/entity18/tablet.png). The project was still at template defaults in these screenshots.

A real WebView2 run exposed two problems. A compact workshop rule constrained the preview to 194 pixels wide. The desktop shell now leaves the designer in charge of sizing. The same 1,320 × 820 window gives the preview 726 × 620 pixels. Importing paint before the resources module also produced an intermittent ReferenceError. The module now declares its dependency directly. Both the independent import test and a fresh native session passed.

## Minecraft Bedrock

A separate, disposable Bedrock Dedicated Server 1.26.71.1 world used the exact files extracted from the supplied add-on. Its pack lists referenced the UUIDs and versions from the two manifests. The server loaded the behavior pack, accepted `summon brisa:brisa 0 111 0`, and found Brisa before and after 19 points of damage. One more point removed her. The final negative selector produced the expected “No targets matched selector” message. This verifies the server actor and health in the exported behavior pack. A headless server cannot display the client model, egg, particles or animation and there was no player present to hold the apple.

In another world, the dedicated server accepted 91 generated actors with no content errors. See [generator findings](ENTITY-RULES.md#server-checks-for-generated-behaviors). The matrix tests seven file formats on one engine version. They are not separate installations of seven Minecraft versions.

To reproduce the matrix, run `node examples/entity-fixtures.cjs` from the repository root. The command creates a new directory under build. Copy its TemplateChecks folder to the behavior_packs folder of an isolated test server and its world_behavior_packs.json to a new throwaway test world. Keep the server allowlist enabled and empty. Turn off LAN visibility. Run commands.txt in order, waiting for the ticking area to load before filling the platform. Count the 91 summon confirmations and check the startup content log for schema errors. The fixtures only test server behavior and must never replace a creator's pack list.

## Regression and load testing

- **Existing work.** Existing health-only edits preserved JSONC, custom components, unrelated groups, events and client references in the tests. The suite rejects stale edits, ambiguous identifiers and missing imports. Changes outside the safe editing subset require using the original code.
- **Creator tools.** The packaged tests covered scripts, JavaScript and TypeScript diagnostics and Monaco completions, block and item rules, the old golem, templates, UI forms and graphs, logs, safe edits, backups, two individual pack exports, the add-on and Quick Deploy. Handoff tests use simulated destinations. Live Sync checks used temporary folders. The installer test used temporary targets and verified update, shortcuts, recovery and preservation of data.
- **Project exchange.** The project transfer test covered both directions, typed and untyped scripts with relative imports, line endings, a personal template, a five-node graph, settings and the V2 backup guard. Five UI designs also completed both round trips and their Dash exports. These tests use the editor's own representations. No client-side Minecraft UI rendering is claimed.
- **Scale.** A local Node 24.21.0 fixture used 6,082 files, 320 actors, 3,200 clips and 4,160 PNGs. [Extracted production assets](../evidence/entity18/load.json) took 2.096 s (APK) and 2.098 s (ZIP) for the first scan. Initial diagnostics took 697 ms and 567 ms and the edit plans took 14.5 ms and 11.9 ms respectively. It preserved 6,080 files, modified two, rejected a stale change and detected a removed texture. The test sampled 9,600 poses. This is an in-memory benchmark. It excludes physical storage, WebView rendering and the game. The archive stress test preserved 2,000 definitions and 512 textures through three exports per platform.
- **Delivery limits.** Complex Molang, unsupported geometry features, rendering and controller logic can differ from the preview. Test sound formats, interactions, animation conditions, apple pursuit and stopping in a client with the resource pack active. A physical phone, OEM storage providers and the on-screen keyboard still require device testing. The catalog test covers 198 entries across 11 languages. Some longer explanations and diagnostics use the English fallback, including in Portuguese.

## Repeat the checks

Use the build instructions in the repository README. Run the following from a prepared checkout with Node 24, Python, Playwright and a Chromium browser. Set CHROME to the browser executable. Use the signed APK, portable ZIP and setup EXE from the same review.

```sh
python quality/shared.py
node v3/entity-loading-test.mjs
node v3/entity-rules-test.cjs
node v3/entity-client-test.mjs
node v3/entity-existing-test.mjs
node v3/entity-view-test.cjs
node v3/entity-resources-test.cjs
node v3/entity-strings-test.cjs
node v3/entity-stress.mjs
python quality/artifacts.py "$APK" "$ZIP" "$SETUP"
python changes/test-packaged.py "$APK" "$ZIP"
python v3/entity-browser.py "$APK" "$ZIP"
python v3/entity-tools.py "$ZIP"
```

In the Windows repository run `python desktop/checks/entity-webview.py --portable PATH --sha256 SHA256` with the portable ZIP and its verified digest. This test compiles a temporary instrumented host with .NET Framework and uses the installed WebView2 runtime. No user profile is reused.

## Android compatibility

[Package Manager matrix](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52683675193) · [Project retention](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52683675204) · [UI Designer](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52683675233) · [Android 16 memory](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52683675113)

All 16 images accepted the signed APK and all 11 public upgrade inputs, for 176 verified replacements. Ten images opened the editor both after a clean installation and after updating. Six images entered native recovery because WebView was missing or too old. These are x86 and x86_64 emulator results. The 16 KB configurations simulate user-space page size. See the [per-image report](https://github.com/mexux0711-cyber/Bridge-Movile/blob/41e8895455160ec5a5d7a4db9311ba697890da84/installation/BETA18-MATRIX.md).

The API 28 guest timed out during ADB installation of the historical version code 14. A separate project-retention run exited during the UI Automator dump of version code 19. Both passed on repetition. One local browser run of the incremental compiler also reported a file-read error after the compiled-output assertions. The repeat against both packages passed, including a bad source, rename, refresh and project switch. The origin of the transient file read is unconfirmed.

The signed APK, its draft asset digest, release inventory and installation checks were verified using the release gate on commit `e177fef4f82e74e17c177d265c1eb54c693bde5b`. Promotion requires the same tests on the reviewed main branch.

The table below compares isolated Android 16 hosts configured for 16 KB memory pages. Values are app process PSS in KiB, excluding the separate WebView renderer. Each is a single sample. The exercise covers startup and a project preview. Do not treat it as a frame rate or as a benchmark for large animated entities.

| Configured RAM | Build | Editor ready | After two background and restore cycles |
| --- | --- | ---: | ---: |
| 2 GB, settled | Beta 17.1 | 97,186 | 97,483 |
| 2 GB, settled | Beta 18 | 96,416 | 96,102 |
| 4 GB, settled | Beta 17.1 | 91,382 | 92,258 |
| 4 GB, settled | Beta 18 | 92,066 | 92,497 |

Memory differences at readiness were below 1 MiB in these settled samples. Starting on a freshly booted 2 GB image is less reliable. The first early launch of this Beta 18 APK lost the renderer and entered recovery. The prior version needed a safe retry in the corresponding test. A passing repeat does not rule out another low-memory failure.

The [second early attempt](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52683675113/attempts/2) also reached recovery. Android recorded low-memory exits for WebView and the app. The [third attempt](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52683675113/attempts/3) completed after the existing safe-start retry. App process PSS was 101,389 KiB at readiness and 97,832 KiB after two restore cycles. Two of three early launches therefore required user intervention. Allow Android to finish booting before opening the editor. Choose **Retry startup** or **Start in safe mode** on the recovery screen. Do not clear application data.
