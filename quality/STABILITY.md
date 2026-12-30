# Export and recovery guide · Android Beta 17.1 and Windows Beta 1 r8

This update keeps the block tools, UI Designer, node editor, identity and existing project format. The two editors use the same reviewed source snapshot. A .brproject backup remains portable. Device histories, drafts and Minecraft permissions stay local.

## Which version will Minecraft see?

1. Check **Settings → Projects → Increment Version**. With this setting on, a normal pack export uses the next number after the highest valid version of that UUID in the manifest and this device's history. With it off the output keeps the declared version. A successful manual export can still raise the known minimum.
2. **Quick Deploy** prepares an update. If you imported the add-on elsewhere, enter its installed version as a minimum. Quick Deploy takes this into account even if you disabled automatic bumps on ordinary exports.
3. Review the output. Cancelling the review or the system save dialog frees the proposal. If the host reports a failed write, try again. A completed save or an accepted handoff to Minecraft advances the issued version. Verify the actual import in Minecraft. The operating system cannot confirm that Minecraft accepted the add-on.

Starting from 1.0.0, two confirmed automatic exports followed by Quick Deploy give **1.0.1, 1.0.2, 1.0.3**. A first Quick Deploy followed by an automatic export gives **1.0.1, 1.0.2**. Each UUID has its own history. An exported BP references the corresponding RP revision. A single .mcpack never reserves a version for its companion. The source manifests and Script API module dependencies stay intact.

The shared planner reads the old `superior.export.<uuid>` strings and the `superior.live.v1` versions store, ignores malformed historical entries, and validates the proposed numbers again inside one IndexedDB transaction. An outstanding receipt is written immediately before handoff. The lock and busy state reject overlapping operations. If the host dies after handoff, a version can be skipped on the next attempt because delivery is uncertain. Do not clear site data to reset the count. Histories on two devices cannot see each other offline.

## When a block looks wrong

Review compares the original project and compiled bytes before compression. Expand a finding to see the source and compiled values. Open the source or the referenced local resource where available. Review safe fixes in Diagnostics, then **Check again** to compile fresh bytes. Rebuild from the original project if an asset is missing. The comparison does not invent a texture or reconstruct custom components.

- A controlled removal of the upper material produced `dist.face`. Removing a state and the corresponding permutation produced `dist.state` and `dist.permutation`. Previously both cases returned only the existing client mapping notice.
- The same check covers nested properties, geometry, conditions, component pairs, missing files and manifest links. Object key order and supported equivalent representations are normalized. Custom transformations can still warrant a manual review. Molang comparison does not prove arbitrary expressions equivalent.
- Real Dash compilation retained the tested data for **dr:tdtd** and **dr:hotel_wooden_floor_planks**. Their 1.26.50 fixtures cover the geometry/material pair and numeric ambient occlusion on individual faces. The controlled losses test detection. They did not reproduce a compiler defect.

## Protecting work

Reopen the affected project text file in the same profile. A locally stored draft can be read before restoring, copied with **Save As**, dismissed or deliberately discarded. Restore puts text into the editor. Review it before saving. Save As on an unsaved buffer copies the current text and leaves the source open. When an external change is detected, save a separate copy and compare the two files. A failed save must leave the tab available for retry.

Draft snapshots are debounced by 350 ms and flushed on hiding the page where possible. They require working local storage and a project-backed, editable text tab. Detached files, an abrupt power loss before the snapshot, simultaneous writes from another process during the final OS write, and edits in other tools cannot be guaranteed by this check. Keep a separate .brproject backup and export personal templates separately. Do not uninstall to troubleshoot a failed update.

## Reproduce

Run the native build steps in each checkout first. Set CHROME to an installed Chromium executable and install the Python Playwright library for browser tests. From the Android checkout, pass actual paths for APK, ZIP and SETUP. The same shared tests run under Windows. Use disposable browser profiles only.

```text
python quality/shared.py --peer ../Bridge-PC
node quality/live-test.cjs
node quality/block-review.mjs
node quality/write-queue.cjs
python quality/artifacts.py APK ZIP SETUP
python changes/test-packaged.py APK ZIP
python quality/version-browser.py APK ZIP
python quality/block-loss-browser.py APK ZIP
python quality/block-deploy.py APK ZIP
python quality/archive-stress.py APK ZIP
python quality/code-rescue-browser.py APK ZIP
python quality/compile.py APK ZIP
python quality/live-browser.py APK ZIP
python v3/ui-exchange.py APK ZIP --out build/review-exchange
python ../Bridge-PC/desktop/transfer_test.py APK ../Bridge-PC/build/desktop/BridgePC/assets
```

The packaged tests compare archive entries and exercise the actual JavaScript, ZIP writer and IndexedDB. Browser tests use simulated native boundaries. The host suites, Android emulator results and physical-device testing are separate evidence. No new gameplay or on-device Minecraft import is claimed.

[Android checks](https://github.com/mexux0711-cyber/Bridge-Movile/tree/review/stability-beta17.1/installation) · [Windows measurements](https://github.com/mexux0711-cyber/Bridge-PC/blob/review/stability-r8/desktop/checks/MEASURE.md)
