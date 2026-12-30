# Import verification · Android Beta 18.1 and Windows Beta 1 r10

[Selection guide](IMPORTS.md) · [Android build source](https://github.com/mexux0711-cyber/Bridge-Movile/commit/ec430d46a724c46d7f6aac6d28b6460ed4a85456) · [Windows build source](https://github.com/mexux0711-cyber/Bridge-PC/commit/d8196a5f3a757b2da43f8b45aceedd57b502e8b1)

| Reviewed file | Exact bytes | SHA-256 |
| --- | ---: | --- |
| SuperiorBridge-2.7.54-beta18.1.apk | 16,878,421 | `ca3b9257f3e2f6d8bb22f00338e137ecdee824c4ac89cf920da8ffea9065bace` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r10-setup.exe | 17,109,504 | `87fedb732243edda6edd2a1a98292b3a3af4d593941b86b61546e376c8eef160` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r10-portable.zip | 16,922,792 | `21e8b1c00dfe052cc3db4e1c01c93609db03ab089c96873715c64ce32dc9fccb` |

The universal Android update keeps `app.ime.bridgemobile`, versionCode 21 and the existing v2/v3 signer. Certificate SHA-256 `2260a257037a121715295a7964a1ec986c4c5f9a0858c5d70dbba3b488ba9a4b`. No native libraries. The separate development package uses distinct provider authorities. The Windows files have no Authenticode signature.

## What failed and what changed

The [independent Brisa test](../check_entity_import_order.py) used the same [sample](../examples/Brisa.brproject) and Playwright against both pairs of packages. A fresh actor used to discard all slots on geometry import. The new association logic distinguishes untouched starter examples from explicit choices. It preserves assignments, including an intentional empty slot. An incompatible clip remains selectable with a list of missing bones.

| Selection order | Beta 18 APK | r9 ZIP | Beta 18.1 APK | r10 ZIP |
| --- | --- | --- | --- | --- |
| Together | Pass | Pass | Pass | Pass |
| Animation, assign Walk, then geometry | Walk cleared | Walk cleared | Pass | Pass |
| Model first | Pass | Pass | Pass | Pass |

Total **4/6 → 6/6**. The reviewed packages retained `animation.brisa.brisa.walk` in all six cases.

The [first native run](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52700064700) also exposed a second bug. Cancelling a file input bubbled up to the surrounding editor and prompted to close the draft. This was reproduced with a bubbling cancel on the Windows assets. Dialog handlers now check the origin of the event. An empty FileList alone had missed the issue.

## Android integration

The [signed APK and independent provider test](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52701256930) passed on a hosted API 37.0 x86_64 emulator, WebView 145.0.7632.218, 4 KiB pages. This used the system document UI and a separately installed test application. Brisa Lab received a multi-file GET_CONTENT request. The following operations passed.

- Cancel from the external application, return, reopen the chooser, cancel an unknown-length stream after the provider began serving it and return to the same draft.
- Receive three temporary read-only content URIs with unknown sizes. One URI occurred in both the data field and ClipData. The provider labeled the model as octet-stream, the animation as plain text and the PNG as ZIP.
- Open the PNG panel with the gallery option and dismiss it without closing the editor. Review `Brísa azul.geo.json`, `Brísa azul.animation.json` and `textures/entity/brisa_azul.png`. Save the entity and verify the editor displayed `/summon pickertrial:luna`.

[Native screenshots](https://github.com/mexux0711-cyber/Bridge-Movile/tree/9e951829cdd1adf4d15f04d191284bdb20db4157/evidence/import181) · [Test fixture](https://github.com/mexux0711-cyber/Bridge-Movile/tree/ec430d46a724c46d7f6aac6d28b6460ed4a85456/installation/picker-fixture)

The local Java suite passed 72 checks for file selection policy, limits, metadata, format handling, stream errors and cancellation. The [project retention](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52701256882), [Entity Designer](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52701256828) and [UI Designer](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52701256821) emulator jobs passed.

[Installation and update matrix](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52701256786) · [Recorded device results](https://github.com/mexux0711-cyber/Bridge-Movile/blob/9e951829cdd1adf4d15f04d191284bdb20db4157/installation/BETA181-MATRIX.md)

The matrix verified 192 Package Manager upgrades across 16 disposable SDK images with all 12 previous APKs. The editor opened offline on ten images after a fresh install and after updating Beta 18, including four images with simulated 16 KiB pages. The other six images started the native recovery UI with old or unavailable WebView versions. The API 26 guest had no active WebView and its network state was unconfirmed. A recovery screen does not count as a working editor. On the first attempt, an API 36 system dialog reported “System UI isn't responding” after installation, blocking the foreground check. The same signed candidate was rerun on a fresh AVD with the same image. This was separate from the controlled early-boot comparison below.

### Startup observations

The [Android 16 memory comparison](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52701256818) finished with two failures out of six runs. Both builds entered native recovery with `RENDERER_KILLED` during early boot on the 2 GiB emulator. After boot settled, the four runs completed the editor, project, block preview and both background/restore cycles. On a low-memory phone, let the OS finish starting and retry from recovery. Keep app data.

| API 36 simulated 16 KiB guest | Ready PSS (KiB) | After second restore (KiB) |
| --- | ---: | ---: |
| Beta 18 · 2 GiB | 97,144 | 96,140 |
| Beta 18.1 · 2 GiB | 96,032 | 96,407 |
| Beta 18 · 4 GiB | 92,840 | 92,957 |
| Beta 18.1 · 4 GiB | 95,092 | 95,797 |

These are single samples for the application process. Separate renderer processes are excluded. There is insufficient evidence for a general performance claim.

## Windows and shared behavior

- The isolated Windows installer checks covered install, update, preservation and removal. The setup payload matched all 257 portable application files plus its uninstaller. WebView2 159.0.4402.78 saved and reopened Brisa using an isolated NTFS workspace and the packaged assets.
- The shared lock covers 244 inputs. The [Android](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52701256820) and [Windows](https://github.com/mexux0711-cyber/Bridge-PC/actions/runs/52701264282) quality suites passed. The final APK and ZIP matched on 636 editor entries. Packaged tests covered diagnostics, templates, blocks, scripts, Live Sync, Quick Deploy, rollback and 16 version targets.
- Playwright in Edge 159.0.4402.78 tested repeated multi-file drop with real local files and simulated DataTransfer, Unicode paths, rejected content, texture-first imports and missing bones. Both packaged profiles preserved a 4,211,532-byte PNG across backup, add-on export and restore with an injected 4 GiB browser memory hint.
- Both Brisa round trips passed across isolated browser profiles. Additional transfers retained the editable node graph, templates, settings, relative imports, UTF-8 and CRLF scripts. Each package reopened four direct or nested pack imports with identical post-import hashes. Script import, cancellation, rollback, version-aware Script API and Monaco checks passed.

An extra Windows workspace test attempted to reconnect while the editor was still indexing. The desktop guard correctly blocked it. The test now waits for schema readiness as well as the task manager and explicitly rejects a busy alert. It passed twice against the built assets and once against the source overlay, including the conflict case, IndexedDB reconnection and local fallback. Only the directory picker was simulated. The Android Beta 18 to 18.1 browser upgrade also preserved projects, templates and cards, exported the V3 pack and restored the original V2 files.

## Repeat the checks

Run in the checkout root with Python, Node, Python Playwright with `Locator.drop` support and `CHROME` set to a Chromium-based browser executable. Use the three files in the first table. Set the shell variables below to their paths. Keep Python assertions enabled.

```sh
python check_entity_import_order.py "$APK" "$ZIP"
python v3/entity-picker-test.py "$APK" --mobile
python v3/entity-picker-test.py "$ZIP"
python v3/entity-drop-test.py "$ZIP"
python v3/entity-browser.py "$APK" "$ZIP" --out build/qa181/brisa
python v3/entity-tools.py "$ZIP" --sample build/qa181/brisa/android-Brisa.brproject --out build/qa181/tools
python changes/test-packaged.py "$APK" "$ZIP"
python changes/test_pack_import.py "$APK" "$ZIP"
python changes/test_script_api.py "$APK" "$ZIP"
python script-import-test.py "$APK"
python script-import-test.py "$ZIP"
python quality/artifacts.py "$APK" "$ZIP" "$SETUP"
```

In the Android repository run `python installation/import-unit/run.py`, `python android-sync/check.py "$APK"` and `python quality/shared.py --peer ../Bridge-PC`. Use the trusted Android picker workflow for the native test. It is restricted to disposable emulators. On Windows run `python desktop/checks/entity-webview.py --sha256 ZIP_SHA256 --portable ZIP_PATH` from the desktop checkout.

In the Windows checkout run `python desktop/workspace_test.py build/desktop/BridgePC/assets` and `python desktop/transfer_test.py "$APK" build/desktop/BridgePC/assets`. For the browser upgrade test in the Android checkout use `python upgrade10.py "$BETA18_APK" "$APK"`.

## Remaining coverage

No physical Android device, OEM file manager, production cloud account, Gallery or Photos media handoff, SD card, USB OTG drive, online-only OneDrive placeholder or removable Windows volume was exercised. No Minecraft session was used. The generated summon command is an editor result. Availability, connectivity, permission lifetime and multi-select behavior depend on the chosen provider. The browser exercises cannot verify OS pickers or in-game behavior.
