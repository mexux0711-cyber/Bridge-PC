# Script import verification · 2026-12-29

These results cover Bridge Mobile 2.7.54 Beta 10 build 11 and [Bridge PC 0.1.0 Beta 1 r2](https://github.com/mexux0711-cyber/Bridge-PC/tree/4cf565b09a299949dcc12a06e5b35a225e21016e). The [detection notes](SCRIPT-DETECTION.md) describe how to extend the classifier and what a static scan can miss. The existing tags still identify the initial builds.

## Reproduce the checks

Use the prepared assets from [BUILD.md](../BUILD.md), Node.js and Python with Playwright. Set CHROME to a Chromium-based browser. Run shared checks from either repository root. For the browser tests, point the importer at an APK or a portable ZIP and the completion test at the corresponding extracted assets directory.

~~~sh
node --test v3/script-*-test.cjs
python script-import-test.py path/to/package
python script-index-test.py path/to/assets
node validator/test.cjs
node checks3.cjs
~~~

In the [Android repository](https://github.com/mexux0711-cyber/Bridge-Movile), use the original Beta 10 APK as the first argument to the upgrade test and the updated one as the second.

~~~sh
python script-android-test.py BridgeMobile-2.7.54-beta10-build11.apk
python upgrade10.py BridgeMobile-2.7.54-beta10.apk BridgeMobile-2.7.54-beta10-build11.apk
python beta10.py
~~~

In the [Windows repository](https://github.com/mexux0711-cyber/Bridge-PC), use cached build inputs for the offline run. Pass the updated APK to the transfer test.

~~~sh
python desktop/build.py --offline --check --package
python desktop/workspace_test.py build/desktop/BridgePC/assets
python desktop/transfer_test.py path/to/BridgeMobile-2.7.54-beta10-build11.apk
~~~

## Results

| Test | Observed result |
| --- | --- |
| Classifier, cases 1–15 | 66 classifications passed. The set includes server JS, server-ui TS, helpers, relative imports, nested modules, runCommand, registered game commands, Dash commands and components, Molang, functions, empty and minified sources, comments and invalid syntax. An inert fixture stayed unexecuted. |
| Planner, case 16 | 37 scenarios passed, including nested imports, duplicates, case collisions and compiled JS/TS paths. Folder reads and failures are covered separately. |
| Repair and recovery | All 27 Node test entries passed across the five shared suites. Tests include cyclic dependencies, protected Dash sources, JSONC, V2/V3 entry edits, interrupted writes, recovery and conflicting changes. Fault injection uses simulated storage adapters. |
| Editor import, both packages | Passed in offline Edge using the APK and portable ZIP assets. Covered Ctrl+O, opening without import, dropping scripts and a nested folder, multiple selection, an explicit explorer destination, manual override, cancellation, replacement authorization and undo. Reviewed the destination and repair screens in Spanish on mobile and desktop layouts. |
| Reopen, case 17 | An existing project with a V3 manifest and a real Dash command retained its settings and command. Repair updated the script entry and relative links. After reload, undo restored the original files, links and manifest. |
| Script API completions | The actual Monaco JS and TS workers passed against both packaged editors. Relative helper exports, edits, removal, undo, project changes and manifest dependency changes refreshed without restarting. The test distinguishes the declarations for server 2.0.0 and 2.12.0. |
| Android document integration | The editor and the WebMessagePort receiver passed simulated startup, external preview, iframe isolation, busy state, picker gesture, cancellation and chunked folder transfer. |
| Existing features | The settings checks, component checks, 39 validator cases and 17 pre-existing v3 suites passed. All 67 new UI strings have Spanish source text and translations for English, Portuguese, German, French, Russian and Chinese. |
| Upgrade and transfer | The original and updated APK assets shared a persistent browser profile. The test retained 17 pack files, four cards and a personal template. A V3 export excluded recovery data, a project backup retained it, and reversal restored V2. An Android → Windows → Android round trip also passed in three isolated profiles, including a second setting and editable nodes. |
| Windows packaging | WebView2 started the offline editor, saved and reopened a project, exported both archive formats and wrote a project to a temporary folder. Workspace reconnect and conflicts passed. Setup, update, rollback and removal ran in isolation with simulated registration. All 228 portable files matched the setup payload, which also contains the uninstaller. The extracted production host opened and closed in an isolated profile. |

## Limits

- Mobile layout, Android picker and profile upgrade tests ran in Chromium. Physical Android permissions, real OS upgrade, native picker interactions and in-game behavior remain unverified. Windows setup was tested in a disposable directory. The Windows binaries are unsigned.
- The importer accepts up to 256 files, 2 MiB per file and 8 MiB per batch. Open full add-ons as projects. Review unresolved or computed imports manually. The editor can block a repair if a reference cannot be rewritten safely.
- Only the latest script operation for each project has a local undo snapshot. Changes to affected files can prevent restoration. Export a project backup before upgrading or repairing important files.
