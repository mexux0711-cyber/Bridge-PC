# Project backup compatibility

The mobile and Windows editors use the same project archive format and path checks. Open **Projects → Save .brproject backup** and transfer the resulting file to the other device. Export personal templates separately. Keep the original backup until the other editor can reopen the project and its graph after a restart.

## Archive paths

Project entries use relative paths with forward slashes. Choose a single spelling and capitalization for each directory and file. A name such as `BP/scripts/Clock.js` conflicts with `bp/scripts/clock.js`, even if the device creating the archive allows both spellings. Rename one entry and update its references before exporting again. Transfer a copy of the original sources first if another archive tool reports a conflict.

Both project writers check the final member list. During import the streaming reader inspects its member names before writing the first archive entry. The checks reject traversal segments, rooted paths, backslashes, drive letters, reserved device names, invalid Windows path characters, directory/file collisions and duplicate file names after NFC normalization and uppercase comparison. They also check central directory records against local names for ordinary ZIP files. An unsafe backup is rejected without renaming or overwriting the source project. Existing project names remain protected by the editor's separate project name check.

Preserve the root `config.json` or the original legacy `projects/<name>/config.json` layout. Avoid moving linked workspace folders between devices by address. The archive check covers member paths. It cannot automatically relocate device-specific configuration values or resolve references to files outside the archive. ZIP64 archives with at least 65,535 entries use local name checks only. The tests cover ordinary ZIP files. Other containers such as .mcaddon and .mcpack use their existing importers.

## Verification

Use Python Playwright with CHROME set to Chromium. Check the prepared assets and the final packages on the same revision.

```sh
python3 changes/test_portable.py app/assets
python3 changes/test_portable.py path/to/android.apk path/to/windows-portable.zip
```

From the Windows checkout, run the full four-profile exchange against a signed Android APK and the staged Windows assets used to produce the installer and ZIP.

```sh
python3 desktop/transfer_test.py path/to/android.apk build/desktop/BridgePC/assets
```

The exchange exports a backup on Android, opens and edits it on Windows, sends it back to a fresh Android profile, then exports it again to another fresh Windows profile. It compares pack file hashes, checks UTF-8 and CRLF scripts with relative imports, both V3 settings, the V2 recovery guard, a five-node graph, four cards and a separately exported template. These browser tests use simulated Android file selection and Windows browser downloads. They do not cover actual Android storage providers or Minecraft runtime loading.

## Game pack import checks

Run `python changes/test_pack_import.py APP.apk PORTABLE.zip` against both final packages. The fixture opens separate .mcpack files and .mcaddon archives containing folders or nested packs. The first import can reformat manifests and add generator metadata. It should preserve names, UUIDs, dependencies, recipes and language strings. Compare the post-import hashes after closing and reopening each project.
