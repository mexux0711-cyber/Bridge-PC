# Superior Bridge maintenance review

Android 2.7.54-beta20.2 (versionCode 27) · Windows Beta 1 r16 · IMe and Hirxs

This guide describes expected behavior and how to verify the review candidates. Record results separately for each package and test environment.

## For creators

Save a full `.brproject` backup before editing. Keep a separate copy of any private templates.

- **Placement repairs.** In **Project Diagnostics → View changes**, select the intended repairs. Check that sixteen-way rotation goes to `minecraft:placement_direction` and the half goes to `minecraft:placement_position`. Review the combined result before applying. Cancel if another edit conflicts.
- **Slabs and imports.** Reopening a sample slab can reuse its unchanged model. If the path or geometry conflicts, cancel or choose **Create separate model**. For a hand-written block, compare the preview label with the matching permutations. See [Block placement](PLACEMENT.md) for rule order, state references, counts and MoLang completion.
- **Animation keys.** When **Duplicate**, paste or a move reaches an occupied time, compare the old and new poses. Cancel to keep the current keys and selection. Confirm to replace the occupied key. For earlier projects, use **Nearby keys · choose one to edit** to inspect close timestamps individually. See the [Brisa animation guide](../v3/ANIMATION.md).
- **Clip assignments.** Two actions can play the same clip together even when one condition starts with `!`. For example, both `A || B` and `!A || B` are true while B is true. Negating the whole expression requires `!(A || B)`. If the editor cannot verify the triggers, choose **Save unassigned** and review the client entity and animation controller in code.

## Prepare a paired test

Run from the Android checkout root with the [build inputs](../BUILD.md) prepared, including the generated editor assets and [Brisa](../examples/Brisa.brproject). Use Node.js 22 or later, Python 3.10 or later with assertions enabled, Python Playwright and a local Chromium executable in `CHROME`. Replace `candidate.apk`, `portable.zip` and `setup.exe` with the actual candidate paths. Keep the original packages intact and record their SHA-256 hashes, source commits and tool versions.

Use the Beta 20.1 APK and r15 portable ZIP for historical comparison. Identify the Windows comparison package by its revision and digest because the historical tag alone may identify a different checkout.

### Source and packaged modules

Check the shared editor lock against the adjacent Windows checkout. Extract the APK’s `assets/` under `android/` and the ZIP’s `BridgePC/assets/` under `windows/` in separate clean directories. Each module path below must contain `blocks.js` and `entity-clips.js` directly. Adjust paths for your layout.

```powershell
python quality/shared.py --peer ../Bridge-PC
if ($LASTEXITCODE -ne 0) { throw "Shared editor mismatch" }
node quality/block-visual.cjs
if ($LASTEXITCODE -ne 0) { throw "Block generator test failed" }
foreach ($assets in @('android/assets', 'windows/BridgePC/assets')) {
    foreach ($probe in @('diagnostic_20_1.mjs', 'matrix.mjs',
        'quality/placement-repair.mjs', 'quality/placement-source.mjs',
        'quality/slab-reuse.mjs', 'v3/animation-keys-test.mjs',
        'v3/entity-clip-test.mjs')) {
        node $probe $assets
        if ($LASTEXITCODE -ne 0) { throw "$probe failed on $assets" }
    }
}
```

Require zero reproduced cases from `diagnostic_20_1.mjs` and 3,840 configurations with zero differences from `matrix.mjs` per package. The separate imported-block matrix checks another 3,840 previews. Verify that the count allows 65,535 and 65,536 combinations and rejects 65,537. Check both repair orders, comments and unrelated fields, shared model preservation, off-grid keys and overlapping clip triggers. These module checks use isolated data. Verify rendering separately in a Bedrock client.

### Packaged editors in Chromium

These commands exercise the Android and Windows editor assets in isolated profiles with simulated host file delivery.

```sh
python repair.py candidate.apk portable.zip
python repair.py candidate.apk portable.zip --separate
python duplicate.py candidate.apk portable.zip
python slab_reuse.py candidate.apk portable.zip
python check_animation_20_1.py candidate.apk portable.zip
python check_placement_20_1.py candidate.apk portable.zip --strict
python quality/placement-workshop.py candidate.apk portable.zip
python v3/animation-maintenance.py candidate.apk portable.zip
python check_registration_paths.py candidate.apk portable.zip
python check_block_custom_components.py candidate.apk portable.zip
```

| Exercise | Evidence to inspect |
| --- | --- |
| Combined and separate repairs | The preview matches saved text. Check cancellation, undo and redo, a stale tab, editor undo and a clean second placement review before export. |
| Duplicate in Brisa | At 12 FPS, advance two frames from 0.125 s, set head Y to 14° and duplicate. Cancel keeps Y at 30° on 0.375 s. Replace leaves a single 0.375 key at 14° and retains the source. Inspect undo, redo, reopening and exact JSON keys in both the project and RP. |
| Slab reuse | Restore and recreate with the scan complete and in progress. Check the edited-model warning, cancel, separate copy and backup containing both models. |
| Placement and transfer | Check the four compiled lab blocks, 32 angle and half pairs, external JSONC, gold texture and light 12. Compare files after Android → Windows → Android and the reverse trip. Review portrait, landscape and reduced-height captures. |
| Remaining controls | Check 12, 20, 24, 25, 30, 48 and 60 FPS, close keys, relative rotation, registrations and custom components. |

### Package and host checks

Run `python quality/artifacts.py candidate.apk portable.zip setup.exe` with the reviewed source assets present. Compare the installer payload with the portable ZIP, allowing the installer’s additional uninstaller. Keep the printed hashes and module logs. This step reads the installer without running it.

- **Android emulator.** Verify package `app.ime.bridgemobile` and signer continuity before updating Beta 20.1 in place. Check projects, templates, preferences, language, offline launch and recovery. Repeat cold and post-update starts on Android 15 with WebView 124 and simulated 16 KiB pages. Compare a 4 KiB image where available. Save logs for every exit. Keep the intermittent startup issue under observation if it does not recur.
- **Physical Android device.** Record hardware, physical RAM, Android and WebView versions separately. Check the 3 GB editing requirement, recovery access, touch controls, keyboard and native file selection.
- **Native Windows.** Update r15 in a disposable profile. Check the installed and portable builds, workspace retention, offline reopening and recovery from an interrupted update.
- **Bedrock.** Use the [placement lab instructions](PLACEMENT.md#reproduce-the-checks) and review formats 1.26.40, 1.26.50, 1.26.60 and 1.26.70. Separate dedicated-server command and restart evidence from manual client placement, the 15-to-0 seam, lighting, boxes, animation playback and reopening a disposable world.

Mark unrun checks as pending. Keep a community report open when its project or an equivalent reproduction is unavailable.
