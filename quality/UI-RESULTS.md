# UI Designer test results

Android Beta 16 and Windows Beta 1 r6 · December 29, 2026 · IMe and Hirxs

Download [Android Beta 16](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta16) and [Windows Beta 1 r6](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1). Keep a separate project backup. The state of the editor, the installer's result and the behavior of a Minecraft world are three different checks.

[Beginner guide and compatibility](UI-DESIGNER.md) · [Examples](UI-EXCHANGE.md) · [JSON UI](UI-JSON.md) · [Forms and version matrix](UI-FORMS.md) · [Canvas](UI-CANVAS.md) · [Progress and open work](UI-PROGRESS.md)

## What was tested

| Published file | Bytes | SHA-256 |
| --- | ---: | --- |
| [Universal Android APK](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/installation/RELEASE.md) | 16,668,423 | `5b5752274c5081f96c6a7d7f4ac3675bcc3e7943e931b1672460d8d80622683f` |
| [Windows x64 setup](https://github.com/mexux0711-cyber/Bridge-PC/blob/main/desktop/UI-DESIGNER.md) | 16,922,112 | `56e7189e6416dda16c21a7a8639bc2ce8a8d245f5d96acf2247ea095514b37a5` |
| Windows x64 portable ZIP | 16,733,129 | `cf12a0f1f764bf605db792ec71b58961f2304ab3652bf08d67a494b96b3340c6` |
| [Example ZIP inventory](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/evidence/ui16/exchange.json) | 3,866,005 | `80f8bbdb0487ec92589dc1b15639c6c1bfc01ae43aeb113ac024393868cddb58` |

The packaged application sources correspond to [Android bdee2f7](https://github.com/mexux0711-cyber/Bridge-Movile/commit/bdee2f7a5dc418251bf8042ff5578f340619c609) and [Windows 3b349ca](https://github.com/mexux0711-cyber/Bridge-PC/commit/3b349ca040f1a3f4913637f7a97e18b67cf835c3). Later changes cover tests, verification records and documentation. The setup executable is unsigned. Use the complete portable folder with WebView2 or the installer.

## Captures from the running applications

| Platform | Captures | Evidence |
| --- | --- | --- |
| Android API 37, x86_64, WebView 145, offline | [Gallery](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/evidence/ui16/designer-gallery.png) · [Edit](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/evidence/ui16/designer-editor.png) · [Preview](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/evidence/ui16/designer-preview.png) · [Disabled](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/evidence/ui16/designer-disabled.png) · [Updated](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/evidence/ui16/designer-volume.png) | [Recorded interactions](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/evidence/ui16/android.jsonl) · [Workflow](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52642419828) |
| Windows x64, WebView2 159.0.4402.78 | [Gallery](https://github.com/mexux0711-cyber/Bridge-PC/blob/main/evidence/ui16/ui-gallery.png) · [HUD](https://github.com/mexux0711-cyber/Bridge-PC/blob/main/evidence/ui16/ui-hud.png) · [Nodes](https://github.com/mexux0711-cyber/Bridge-PC/blob/main/evidence/ui16/ui-nodes.png) · [Purchase](https://github.com/mexux0711-cyber/Bridge-PC/blob/main/evidence/ui16/ui-shop.png) | [Host checks](https://github.com/mexux0711-cyber/Bridge-PC/blob/main/evidence/ui16/windows-checks.txt) |

The signed APK ran in a disposable virtual device. The test created a project, opened Settings and entered Preview. Tapping the volume slider while Music was off left the label at 50%. The same interaction after enabling Music changed it to 85%. The app returned to editing. A [separate test](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52642419646) installed the published Beta 15, created a project, upgraded to Beta 16 and reinstalled the same APK. The [project name, Spanish preference and 1.26.70 target](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/evidence/ui16/upgrade.jsonl) survived both replacements.

The Windows test used a temporary user-data folder and the native WebView2 test host. It created and reopened a project, saved a HUD and shop, opened Nodes, previewed a purchase and wrote to an isolated folder. The preview deducted five coins from twenty and added an apple. No external request was observed. Setup, update, shortcut, existing-file preservation, rollback and portable package checks ran without installing the editor in the owner's account.

## Editor and file checks

- Both [Android](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52642419532) and [Windows](https://github.com/mexux0711-cyber/Bridge-PC/actions/runs/52642242196) passed shared CI. The package comparison checked 631 matching editor entries, eight existing code assets, fifteen designer assets and three suites. The setup and portable editions had 241 matching application files. Only the setup package adds an uninstaller. The package suites covered JSON completion, BP and RP manifests, diagnostics, generation and templates.
- The model, canvas and browser tests exercised gestures, selection, anchoring, snapping, layers, history, motion, UV edits and nine-slice guides. The integrated workshop checks covered incomplete code, recovery of the previous source, multiple drafts, storage quota errors, a guarded purchase, simulated controller input and the entry import after editing a generated script.
- The JSON UI adapter preserved 182 local vanilla files on a round trip. Four [static component renders](UI-JSON.md) were inspected. Coverage is incomplete. No baseline was changed. The UI translation table was checked for 470 entries in 11 locales. Technical diagnostics and some external text may still appear in English.
- TypeScript 6.0.3 checked 96 generated modules against the five pinned stable server-ui declarations and server 2.0.0 and 2.12.0. Worker parsing, event nodes, conditions and lifecycle tests passed. Simulated player events cannot certify a real server.
- Five [editable backups and their compiled add-ons](UI-EXCHANGE.md) completed both directions of transfer using the packaged editor code in six fresh browser profiles. A deliberate external change rejected a stale commit. Undo restored the affected files. Compiled contents survived a second export. The output archives passed ZIP integrity and UUID reference checks. The two form entry imports resolve. All verification of exchange here uses adapters for host file dialogs.
- The five standalone template files passed the file chooser, Preview, file comparison, save and reopen checks in fresh mobile and desktop browser projects. The test verified entry links and required PNGs.
- The Android checks also covered scoped access, interrupted replacement, Quick Deploy handoff, startup recovery, reduced effects, backup and safe mode. An installer returning success does not prove that an editor or a Minecraft import succeeded.

### Compiler regression

During rapid fixture replacement the earlier build attempted to copy a transient `.crswap` file. A comparison also reproduced the disappearing-file read on the published Beta 15. A persistent fixture then demonstrated that scratch bytes could reach the live output. The shared fix filters the suffix during directory scans, cached Dash copies, hot file updates and Live Sync inspection. It leaves the source file intact.

Another read error appeared when a test replaced files during the initial project build. The harness now waits for both project and compiler readiness before changing fixtures. It still rejects every browser error. The final APK and Windows ZIP completed three consecutive paired runs with 16 output files per build. They excluded the temporary file, retained the normally named control file, preserved the source, matched incremental and full script output, rejected invalid TypeScript and observed the external edit. The isolated Live Sync interface tests also verified preview, automatic save, backup, conflict detection, disconnect, diagnostics and Quick Deploy archive structure. These checks do not establish that arbitrary concurrent writes from other programs are safe.

## Editor performance

Final Windows Edge 159.0.4402.78 browser run. Median of five synchronous draw and keyboard edit samples per row. Heap is a single JavaScript reading after the batch. The test surface mixes text and local images. See [method and earlier measurements](UI-CANVAS.md).

| Controls | Draw and layout, ms | One edit, ms | JS heap, bytes |
| ---: | ---: | ---: | ---: |
| 10 | 4.0 | 1.7 | 4,261,351 |
| 100 | 16.6 | 3.6 | 5,223,829 |
| 500 | 61.0 | 12.9 | 5,254,397 |
| 1,000 | 112.0 | 24.3 | 6,857,075 |

At 1,000 controls the initial draw can visibly pause and a single edit can exceed one 60 Hz frame. These numbers exclude native graphics memory and cannot predict an Android phone's performance. There is no comparable UI Designer surface in Beta 15 or r5.

## Android installation and startup

The signed package keeps `app.ime.bridgemobile`, the distribution certificate and APK signature schemes v2 and v3. Android versionCode 17 targets SDK 35, supports installation from API 26 and contains no ABI-specific native libraries. Eight signed input checks and four release guard tests passed. Two additional regression tests now keep the crash and Android exit record for each failed launch attempt and reject an interrupted start even when the editor eventually appears.

The [Android review workflow](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52642419684) passed the [complete matrix](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/installation/BETA16-MATRIX.md). Each of 16 fresh x86 or x86_64 images passed all eight historical upgrades from Beta 9 through Beta 15, including both builds of Beta 10. All 128 replacements retained the checked installation identity. The tests also covered same-version replacement, fresh installation after removing the disposable older fixture, low storage and retry, development coexistence, and the optional PC diagnostic. Offline operation was confirmed on 15 guests. The route on API 26 was inconclusive.

| Result | Details |
| --- | --- |
| Editor after clean install and latest update | Ten images with API 32 or later, including four with simulated 16 KB pages. The Android 38 beta 2 image reported API 37. |
| Native recovery on both launches | Six images. API 26 had no WebView. API 27 through 31 had providers 69 through 91 without the required features. These are successful installations with recovery only. |
| Startup process exits | Zero in this run. The [Android 15 16 KB log](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/evidence/ui16/current-api35.jsonl) shows both starts reached the editor on the first attempt. An isolated success cannot establish reliability across devices. |

The [release matrix](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/installation/BETA16-RELEASE-MATRIX.md) covers the main branch. A [separate cold-start investigation](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/installation/BETA16-RELEASE-STARTUP.md) used the same APK with simulated 16 KB pages. Six of eight Beta 16 guests reached the editor. Android 15 with WebView 124 recorded a native crash in one run. Android 16 stopped a WebView renderer under memory pressure in another run and the app showed recovery.

The [earlier review build investigation](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/installation/BETA16-STARTUP.md) records intermittent Android 15 API 35 Google APIs ps16k startup failures. A separate controlled upgrade probe captured a native SIGTRAP on the MemoryInfra thread in the system's Trichrome library. No physical ARM, One UI or Galaxy A17 5G device was tested. Do not infer an installer diagnosis from a process exit.

## What still needs a game test

Preview uses local sample state. It does not execute imported callbacks. The shop uses a guarded server-side sequence with configurable inputs and optional conditions. It requires a scoreboard objective and a player score. Checkout order is fixed. Arbitrary graph wiring, arbitrary script parsing, native HUD renderers, complex inheritance, custom factories and existing screen replacements have limits described in [the scope table](UI-PROGRESS.md). The event board can require zoom on smaller desktop screens.

Verify the [five projects in Bedrock](UI-EXCHANGE.md), including actual world import, pack order, native hearts, XP binding, animation timing, event triggers, rejected purchases, inventory delivery, player isolation and settings after a reconnect. Confirm physical touch and gamepad behavior. The example settings store add-on values. The live reload and deploy checks use disposable targets. They cannot confirm a Minecraft import. No vanilla client assets or third-party framework are required by the example archive.

## Reproduce the checks

Run in a prepared checkout with Python, Node 22 or later, TypeScript and Python Playwright. Set `CHROME` to the local browser executable and `TSC_LIB` to a compiler module if needed. Substitute paths to the two final editor packages and setup executable. For the cross-repository check, point `OTHER_CHECKOUT` at the matching review branch.

```sh
python quality/shared.py --peer OTHER_CHECKOUT
node v3/ui-model-test.cjs
node v3/ui-json-test.cjs
node v3/ui-canvas-test.cjs
node v3/ui-forms-test.cjs
node v3/ui-forms-types.cjs
python v3/ui-canvas-browser.py
python v3/ui-forms-browser.py
python v3/ui-studio-browser.py --assets ANDROID.apk --profile mobile
python v3/ui-studio-browser.py --assets WINDOWS.zip --profile pc
python v3/ui-exchange.py ANDROID.apk WINDOWS.zip --bundle
python v3/ui-studio-browser.py --assets ANDROID.apk --profile mobile --examples build/ui16/demos/SuperiorBridge-UI-Designer-examples.zip
python v3/ui-studio-browser.py --assets WINDOWS.zip --profile pc --examples build/ui16/demos/SuperiorBridge-UI-Designer-examples.zip
python changes/test-packaged.py ANDROID.apk WINDOWS.zip
python quality/artifacts.py ANDROID.apk WINDOWS.zip SETUP.exe
python quality/compile.py ANDROID.apk WINDOWS.zip
python quality/live-browser.py ANDROID.apk WINDOWS.zip
```

Use the [repository build guide](../BUILD.md) for the platform-specific steps. The example generation command creates new project IDs. Keep the original exchange inventory when comparing a downloaded sample set. Run installation checks only in the dedicated disposable emulator workflow.
