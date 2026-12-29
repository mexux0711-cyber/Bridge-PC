# Minecraft Live Sync verification · 29 December 2026

[Usage and recovery](LIVE-SYNC.md) · [Compiler checks](compile.md) · [Seven screenshots](https://github.com/mexux0711-cyber/Bridge-Movile/tree/v2.7.54-beta14/evidence/live-sync)

## Release files

Android source [65e53fb](https://github.com/mexux0711-cyber/Bridge-Movile/commit/65e53fb2defa555f70e8143b0fa04c53a73548ff) · Windows source [cd2d504](https://github.com/mexux0711-cyber/Bridge-PC/commit/cd2d504f29d51d6c52bad5559505f21a862a4af7). Both use editor snapshot `2026.12.29.2` with 166 shared inputs. [Android Beta 14](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta14) and [Windows Beta 1 r5](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1) are available as pre-releases.

| Artifact | SHA-256 |
| --- | --- |
| SuperiorBridge-2.7.54-beta14.apk | `d4f6cbce7ec0165041a396d55509b82ecbc2aa108a00df336e8deec6e60abc81` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r5-setup.exe | `6f09b60a8c2e7cb7e76b3bf22aed0d052d8fbe7fbbcd888456de53c06ba591e0` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r5-portable.zip | `c8ef2146d02244d19ea33b32956796f13288e553a3d2a2d16aab092e291e1355` |

Android retains `app.ime.bridgemobile`, version code 15, alignment and v2/v3 signatures with the original certificate. Windows retains its application identifiers and per-user storage. The Windows files have no Authenticode signature. Both delivery methods contain the same 226 application files. Setup adds its uninstaller.

## Verified scenarios

| Test | Evidence |
| --- | --- |
| Build and CI | [Android](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52611800324) and [Windows](https://github.com/mexux0711-cyber/Bridge-PC/actions/runs/52611800417) passed on the application source commits. The first Android run stopped during four upstream downloads. Repeating the job passed without changing any dependency or digest. |
| Pinned Bedrock behavior | Packaged workers passed 14 completion formats, both pack manifests and 16 diagnostics and generation formats. The archives have 631 identical editor entries. The prior diagnostics, repair, log and signed data tests passed against both compiled distributions. |
| Real compiler | [Dash test](compile.py) loaded both packages in offline Chromium profiles. Each produced 15 output files. Results matched for ordinary save events, project refresh, external watch, project switching, hot rebuilds, TypeScript, workshop graph output, texture and model bytes, rename, failed compilation and legacy output disconnection. |
| Saved edits | [Editor scenarios](live-browser.py) passed for each package. A preview of two packs and nine files caused zero writes. Saving a script wrote one file. Refresh-only mode waited for refresh. Each profile exercised history, undo, external edit refusal, permission loss, disconnect and navigation to Project Diagnostics. |
| Quick Deploy | The Android browser fixture received the actual archive through a simulated handoff. Both nested packs passed ZIP integrity checks, retained UUIDs and raised the version from 1.0.0 to 1.0.1. Both source manifests stayed byte-identical. The shared suite covered V2 and V3 version representation, cross-pack dependency updates and unchanged Script API dependencies. |
| Conflict and recovery | [Shared tests](live-test.cjs) passed against both extracted runtimes. They cover new and previously imported global packs, duplicate IDs, newer installations, world-only inventory, path collisions, deletion of owned files, unrelated file retention, interrupted updates, target identity changes and safe restore. |
| Upgrade simulation | The same Chromium profile ran the Beta 13 and Beta 14 packaged editors. Project file hashes, cards and a personal template survived. V3 export separated game files from recovery data. A fresh import and V2 reversal restored the original files and editable cards. |
| Project exchange | Four fresh browser profiles completed Android → Windows → Android → Windows. They verified the 19-file edited fixture, four creation cards, V2 recovery guard, two V3 settings, a separate personal template, relative JS and TS imports, UTF-8/CRLF content and a five-node graph. |
| Windows native storage | WebView2 159.0.4402.78 with temporary GDK, Preview, UWP and custom folders passed consent, inventory, folder guards, read-back, interrupt, rollback and retry. The test executable checked the toolbar, project and game archive export, persistence and disk workspace. NTFS checks covered junctions and exclusive locks. Setup, simulated update, shortcut, rollback, inventory and data retention checks ran in a disposable profile. |
| Android host | APK inspection verified DEX, manifest and the actual JS adapter. JVM tests passed path validation, expected-digest writes, interrupted replacement recovery and conflicting edits. The simulated WebView port passed frame isolation, permission loss, chunking and archive handoff. |

## Incremental work

In the [packaged test](artifacts.py), the same Node.js runner read each editor’s deployment code. The in-memory fixture included blocks, pack manifests, script and texture bytes. A change to one existing script generated exactly one target write in each case. These are single samples under concurrent load on Windows, excluding Dash and physical storage.

| Files | Initial / repeat, APK code (ms) | Initial / repeat, ZIP code (ms) | Writes before / after edit |
| ---: | ---: | ---: | ---: |
| 25 | 3.59 / 7.17 | 3.81 / 5.27 | 25 / 1 |
| 255 | 161.27 / 22.94 | 29.32 / 29.24 | 255 / 1 |
| 2,005 | 450.20 / 345.30 | 184.96 / 267.95 | 2,005 / 1 |

The native Windows check of 2,000 one-KiB files in 16 batches took 1,288.19 ms before caching repeated directory marker checks within a batch and 707.80 ms afterward. Input hashing, the installed manifest scan and target verification still scale with project size. There is no Android device timing or end-to-end game benchmark.

## Boundaries

- The real Windows system exposed a retail GDK root. Only its presence was checked. All writes targeted isolated fixtures. There was no game launch, world edit, automatic command execution or installation in the user profile.
- A physical Android upgrade, SAF provider behavior, vendor restrictions, in-game handoff, Minecraft import acceptance, active world copies, locked packs during play, retail and Preview reloads remain device checks. Use a disposable add-on and a backup world. Check that an interrupted provider operation can be recovered after restarting the app.
- The game may keep private copies or ignore a deployment to an inactive folder. The editor reports verified file writes separately from handoffs. It cannot prove activation. The prompt for the installed version matters when Minecraft storage is private.
- The browser tests use the editor served from the APK and portable ZIP. Folder adapters and Android intents there are simulated. Only the Windows native test uses WebView2 and the Windows host. The compiler consumes trusted project plugins. See [compiler limits](compile.md) for details.
