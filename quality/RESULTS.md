# Verification record · 29 December 2026

[View nine screenshots from the packaged editors](https://github.com/mexux0711-cyber/Bridge-Movile/tree/review/bedrock-beta13/evidence/bedrock)

## Candidate identity

| Artifact | SHA-256 |
| --- | --- |
| SuperiorBridge-2.7.54-beta13.apk | `c3e7ca483ce44be93ea60d62b011c564d0941cbb97aa72847953cec0b889d06b` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r4-setup.exe | `57df4ecd30543c4e5ab45fc239adbf60a7905cc13cc9fa11d6b3eb4c77893257` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r4-portable.zip | `c0de71a3b4c33f693f42b7f160092fa1dc5d10cd204a8175378140dc822fcd6a` |

The application sources are captured in [Android 5653aec](https://github.com/mexux0711-cyber/Bridge-Movile/commit/5653aece4e21a38ffaec4c7347d2693ec42b898e) and [Windows 89a7591](https://github.com/mexux0711-cyber/Bridge-PC/commit/89a75915f7bd50085905c104eca035c302353303). Subsequent test, workflow and documentation changes do not alter the candidate applications. [Android CI](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52600975209) and [Windows CI](https://github.com/mexux0711-cyber/Bridge-PC/actions/runs/52600984730) passed on the review branches.

Android package `app.ime.bridgemobile` has version code 14. Zip alignment and APK signatures v2 and v3 passed. The release certificate SHA-256 is `2260a257037a121715295a7964a1ec986c4c5f9a0858c5d70dbba3b488ba9a4b`, matching Beta 9. No signing key belongs in either repository. The Windows installer payload checksum was verified. All 220 files in common matched the ZIP byte for byte. Setup additionally includes Uninstall.exe. Authenticode signing is absent.

## Results

| Check | Result |
| --- | --- |
| Packaged definition inventory | Identical 631 decompressed entries. 2,455 schema documents in 68 families, 26,100 reference occurrences, zero unresolved or external, 73 declaration files in the package. The [full inventory](../bedrock/AUDIT.md) distinguishes inventory coverage from source comparison. |
| Actual worker, manifest and generation | 14 completion targets including six simulated targets. 42 block, 44 item and 391 entity keys at 1.26.70. BP/RP manifest modes, V3 controls and future suggestions passed on both archives. The shared generation and diagnostics matrix passed 16 formats. |
| Editor integration | Real tree editor checks in Chromium. Offline JS and TS worker checks with 66 pinned declarations, aliases, side-effect imports, selected versions, missing entry points, wrong event phases, argument types, Preview fallbacks and Monaco completion changes. |
| Project Diagnostics | Both packaged UIs produced block.tags.shape, timer.time and script.event.2339 for the same invalid fixture. File navigation, patch selection, save and exact undo passed. A filtered migration could not apply a version change without its required repair. BOM, CRLF, UTF-8, comments in timer ranges and unaffected files survived. |
| Logs and data | File selection, paste, Windows drop, namespace and category parsing, repeated counts and possible related causes. Incremental reads and separate stack locations checked with synthetic handles. Test-key signatures, invalid envelopes, schema overlays, version routing, rollback, corrupt-cache recovery and refusal of replays passed. A forged file was rejected in both UIs. |
| Standalone regressions | 27 Node test files passed, including graphs, cards, templates, pack settings, pixel art, import history and diagnostics. Eleven Python upstream audit tests passed. The routing suite also ran with simulated future defaults. |
| Windows | Real WebView2 159.0.4402.78 host in an isolated profile opened the editor, created and reopened projects, exported .brproject and .mcaddon and connected to a test directory. Isolated installer checks passed for setup, update, shortcut handling, rollback, inventory and data preservation. No installation in the user's profile. |
| Android adaptation | Chromium with APK assets and a simulated Android channel verified file gestures, chunking, cancellation, iframe isolation and inert import. The same isolated profile retained a local theme extension with its palette and the manual Spanish preference from Beta 12 to Beta 13. |
| Import and portability | Both applications rejected unsafe or conflicting project entries and inconsistent ZIP headers. Existing regular and legacy backups reopened. File selection, drop, repair, undo after reload, V3 settings and Windows directory conflict tests passed. |

The tested formats were 1.21.90, 1.21.130, 1.26.0, 1.26.10, 1.26.19, 1.26.20, 1.26.30, 1.26.40, 1.26.49, 1.26.50, 1.26.59, 1.26.60, 1.26.70, 1.26.71, 1.27.0 and 2.0.0. Some are synthetic boundaries. The [26.71 game hotfix](https://feedback.minecraft.net/hc/en-us/articles/51139845580557-Minecraft-Bedrock-Edition-26-71-Hotfix-Changelog) and the [latest stable source snapshot](https://github.com/Mojang/bedrock-samples/releases/tag/v1.26.70.3) have different version numbers. The verified selector ends at 1.26.70. Newer formats keep previous suggestions with provisional diagnostics. Preview data stays separate.

## Exchange in both directions

The [four-profile test](https://github.com/mexux0711-cyber/Bridge-PC/blob/review/bedrock-r4/desktop/transfer_test.py) passed **Android → Windows → Android → Windows**. This exercises both round trips. The fixture grew from 17 to 19 pack files as the test added a UTF-8 JavaScript module and a TypeScript file importing it through a relative path. The test compared file hashes, CRLF, four creation cards, an editable five-node graph, two V3 settings and the V2 recovery guard. It exported and imported one private template separately. These were fresh offline browser profiles using real app archives and simulated selection.

A separate [pack test](../changes/test_pack_import.py) imported .mcpack by chooser and drop, plus a folder-style .mcaddon and an .mcaddon with nested packs. Four projects per application reopened with identical post-import hashes. On initial pack import bridge reformats the manifest and adds generator metadata for bridge 2.7.54 and Dash 0.11.7. The fixture retained UUIDs, names, versions, dependencies, recipes and translation content. Existing personal paths, filesystem permissions, local journals and native editor tabs do not travel between devices.

## Performance

Windows, Node.js 24.21.0, synthetic in-memory block files. Each timing in milliseconds is a median of five measured passes after one warm-up. [Benchmark source](bench.mjs). The previous scanner matched the Beta 12 APK byte for byte. It used the old compatibility loop and yielded every 16 files. The new analysis uses JSONC spans and cross-file indexes, yields according to elapsed time and keeps a bounded parse cache. The two scanners have different responsibilities. These figures include scheduler delays and exclude disk access, rendering and Script API startup.

| Files | Beta 12 compatibility scan | New cold diagnostics | Repeat | One file changed | Reused parses on repeat | Log lines | Log grouping |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 15.55 | 1.42 | 0.54 | 0.65 | 20 | 200 | 0.30 |
| 250 | 217.92 | 26.94 | 4.98 | 4.80 | 250 | 2,500 | 3.03 |
| 2,000 | 1,899.23 | 142.31 | 63.21 | 50.71 | 2,000 | 20,000 | 30.31 |

Before the cache change the new repeat pass at 2,000 files took 943.39 ms and reused zero parses. Identical log lines test repetition rather than worst-case unique messages. In a separate offline browser check the first and cached Script API analyses took 1,824/9 ms for APK assets and 1,992/13 ms for Windows assets. These single samples share one host and concurrent test load. They do not measure device performance. File enumeration, reading and reference indexing still run on a new scan.

## Reproduce

From the prepared Android checkout, pass the actual candidate files as arguments. Set CHROME to Chromium or Edge. Install Python Playwright for browser tests. Run the [build guide](../BUILD.md) and the following checks.

```sh
python changes/test-packaged.py APP.apk PORTABLE.zip
python quality/artifacts.py APP.apk PORTABLE.zip SETUP.exe
python bedrock/audit.py compare --package APP.apk --peer PORTABLE.zip
python quality/browser.py APP.apk PORTABLE.zip
python changes/test_script_api.py APP.apk PORTABLE.zip
python changes/test_portable.py APP.apk PORTABLE.zip
python changes/test_pack_import.py APP.apk PORTABLE.zip
python brand/upgrade.py PREVIOUS.apk APP.apk
python ../Bridge-PC/desktop/transfer_test.py APP.apk ../Bridge-PC/build/desktop/BridgePC/assets
node quality/bench.mjs
```

An early desktop test raced the asynchronous undo and attempted to switch panels before the transaction finished. The test now waits for the journal and the undo control to clear. Both final profiles passed. A previous transfer test timed out during desktop reload under concurrent load. The final round trip passed without relaxing test timeouts.

## Scope and remaining checks

- No physical Android device or configured Android emulator was available. Verify a real update over Beta 12, WebView memory, touch, keyboard, Android storage permissions and the device file picker. Screenshots show the actual packaged web editor in isolated Chromium viewports.
- The Windows Minecraft client was detected. No Minecraft world was opened or modified. Validate actual component loading, timed events, pack activation, experimental toggles and live log rotation in a disposable world. The complete DOORS Refurbished project and log were not supplied. Samples reproduce the described structures and stack frame. The exact cause of clock.js remains unconfirmed.
- The inventory covers every bundled schema document and available static references. Detailed registry comparisons focus on block, item, entity and biome components. Differences in defaults, conditions, enums and required properties are review findings. Dynamic Molang, JSON UI runtime bindings, generated assets, arbitrary script behavior and every possible extension cannot be inferred from the inventory. See [conflicts](../bedrock/EVIDENCE.md).
- Diagnostics indexes saved BP/RP files. Only well-understood structures have automatic edits. The migration preview targets block, item and entity file formats. Dependencies, arbitrary custom components, old script execution models and experimental preferences need manual review. There is one diagnostics undo point per project per device.
- Controls follow the existing locale selection and translated catalog. Some detailed diagnostic and compiler text falls back to English outside Spanish. Verify all locales, high-contrast themes, native focus and keyboard shortcuts on real devices.
- The [update channel](UPDATES.md) supports signed component additions. A default-branch scheduled run, real bot-created draft and live signed distribution have not occurred on these review branches. Neither app release nor a definition update has been published.
