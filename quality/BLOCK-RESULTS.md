# Custom block review · Android Beta 17 and Windows Beta 1 r7

## What changed

The old Blank Block preset had a minimum version, no upper boundary and a literal 1.20.80 file. It emitted empty components and relied on the client texture mapping. Editing the format and adding geometry exposed the missing material. The workshop already generated a complete pair. The preset patch now looks up the target, keeps the sound separate and supplies both visual components. The file explorer's simple block uses the target and a namespaced identifier. Basic is a new preset alongside Blank, Custom Geometry and Ore.

The inherited 1.26.0 material schema was still serving the mixed type and boolean default for newer formats. The previous diagnostic pass also lacked a per-material intensity check. The patched worker, tree and inspector now use the [reviewed boundaries](../changes/BEDROCK.md). The existing source ZIP remains pinned. Re-run preparation to recreate the patched package. Reject anchor mismatches rather than shipping an unpatched fallback.

| Regression at file format 1.26.50 | Observed result |
| --- | --- |
| [Geometry without materials](block-rules-geometry.json), [client entry](block-rules-client.json) | A single component-pair issue in the block inspector. A verified opaque PNG and terrain alias produce [the expected repair](block-rules-repaired.json). A missing atlas, missing image or uncertain image prevents that automatic choice. |
| [Wood floor](block-rules-floor.json) | Three intensity errors, at `*`, `up` and `down`. The repair replaces only three literal `true` values with `1.0`. The file test preserves comments, BOM, CRLF, other booleans, tool speeds, tags, geometry, redstone and culling. The inspector finds zero remaining intensity issues. |
| External resources | The floor's culling ID and terrain alias are checked independently. A local rule and an external declaration are separate test cases. The validator cannot infer the active order of external packs. |

The original Minecraft log identifies the block file, so the definition reached the game. The export regression reproduced the source defect, cancelled the defective export and verified the repaired files in the compiled package. There is no evidence that Quick Deploy dropped a component.

## Real Minecraft test

Minecraft for Windows **26.71** imported a separate local creative world called **Superior Blocks 17 QA**. The project used the packaged Android editor assets in a disposable Chromium profile. Dash compiled two corrected 1.26.50 definitions, original identifiers, distinct synthetic opaque PNGs, a terrain atlas, the original client entry and a stand-in culling rule. The review showed 15 files, zero errors and one notice about the redundant client texture. The world included the compiled pack contents plus test-only functions.

The client accepted `give` for both blocks. A test function ran `setblock` with `keep`, then checked the two block IDs with `execute if block` and the player's inventory with `hasitem`. The test ran again three blocks ahead of the player for the visual check. Both blocks rendered and appeared in a creative inventory search. The input fixtures lack localized names, so the game displayed the untranslated `tile.dr:…name` keys. No existing world was used.

[In-game placement](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/evidence/blocks17/bedrock17-placed.jpg) · [Creative search](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/evidence/blocks17/bedrock17-inventory.jpg)

A second world **Luna Prism - SB17 QA** used the Windows build's workshop export. The [browser test](block-visual-browser.py) opens a fresh project, uses the workshop controls to name a block, selects the Prism pattern and paints six gold pixels. It runs Dash, accepts the clean export review and checks the resulting `.mcaddon`. Both packaged editors produced the same 1.26.70 block JSON and the same 446-byte PNG as the drawing canvas. The name is stored in `minecraft:display_name`. The game received both packs unchanged with test functions added separately to the world's copy. Minecraft showed [the name and item](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/evidence/blocks17/bedrock17-prism-give.jpg), rendered the [two placed cubes](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/evidence/blocks17/bedrock17-prism.jpg) and confirmed the inventory and placement checks. The message on the action bar comes from the test function.

This covers three isolated blocks on a newer Windows client. It does not cover the original third-party pack, real culling behavior, mining balance, every block combination, Android Minecraft, or transfer through the Android file picker. Both worlds are separate local imports. The harness did not modify any pre-existing world database.

## Package and platform checks

- [Android build](https://github.com/mexux0711-cyber/Bridge-Movile/commit/d7ba2ebd0ea7c868b1fbb2e9860348af52bbe553) and [Windows build](https://github.com/mexux0711-cyber/Bridge-PC/commit/61b9be2fda2c595cfab1bf181162a51a648d8d75) use the same runtime inputs. Snapshot 2026.12.29.7 adds only harness and CI changes after the builds. 212 tracked inputs matched. [Android notes](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/installation/RELEASE.md) and [Windows notes](../desktop/BLOCKS.md) list exact sizes and digests.
- Both packages passed the worker and artifact comparisons. All 636 unpacked package members matched. The audit read 2,476 schemas in 68 families, 26,136 references and 73 declarations. Package content SHA-256 `83f29665143083f3693bbee6eb5fd03fe81a1f57872c2681a00424359cfca2d0`. See [audit scope](../bedrock/AUDIT.md) for limitations.
- The real JSON worker handled 14 target cases including six simulated targets. Additional tests exercised preset scripts, tree routing, dependency snippets, resource escaping and 16 generation and diagnostic formats. Block tests cover 1.20.80, 1.21.49/50/60/70/79/80/130, 1.26.0/10/19/20/30/40/50/60/70 and simulated 1.26.100. Each format tests omitted intensity, both booleans, 0, 0.5, 1, 1.0, 10, -0.1, 10.1, null and the string "1". Nested item and embedded visuals use the same intensity check.
- Visual generation covered six textures, states, permutations, mining, tags, custom geometry, sound, alpha and version gates. The packaged browser profiles created a drawn block, overrode the south face, kept shading when resetting the texture, saved and reopened the card and changed its sound. Browser checks covered 320×668, 390×808, 844×390 and 1366×850 layouts. These captures are from real packaged editor code with simulated device integrations.
- The diagnostic browser tests compared saved block JSON and atlas edits from both hosts. They covered selective changes, thumbnail choice, registration, logs, backup, undo and redo. The PNG reader also exercised opacity, cutout, partial transparency, corrupt input and fallback decoding. 21 journal tests and 15 Bedrock tooling tests passed.
- Real Dash and ZIP paths produced an add-on and both individual packs. Tests inspected block contents, images, UUIDs, cancellation, backup availability and the Quick Deploy payload. Live Sync exercised incremental writes, conflict refusal, restore and disconnect against disposable destinations. A changed file required one write in the 2,005-file sync fixture.
- Android → Windows → Android and Windows → Android → Windows passed in four disposable browser profiles. Pack bytes, cards, a personal template, V2 recovery guard, V3 settings, UTF-8/CRLF JavaScript and TypeScript, a relative import and the editable five-node graph survived. The Beta 16 → 17 profile check also restored the project and reversed a V3 migration. Its older test driver initially waited at the new export review. It now rejects critical issues and explicitly continues a clean review.
- Native Windows WebView2 159.0.4402.78 passed the host, workshop, UI Designer and Live Sync checks in isolation. The native workshop created LunaTest. On disk, the identifier, file format and geometry/material pair matched the expected values. The installer passed isolated setup, upgrade, shortcut, inventory, rollback and data-preservation checks. The ZIP and installer matched on 245 Windows files. Setup adds an uninstaller. No user installation was performed.
- The signed universal Android package uses `app.ime.bridgemobile`, versionCode 18 and the original distribution certificate with v2/v3 signatures. A stale local development fixture initially lacked the new module. Rebuilding the isolated `.dev` APK resolved the fixture failure. Eight verifier checks and four release-gate tests passed. [Project retention](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52655209458) and [UI Designer](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52655209444) passed on Android emulators.

[Packaged phone layout](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/evidence/blocks17/phone-custom.png) · [Desktop layout](../evidence/blocks17/pc-custom.png) · [Windows WebView2](../evidence/blocks17/webview2-preview.png) · [Block diagnostics](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/evidence/blocks17/phone-blocks-issues.png) · [Texture choice](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/evidence/blocks17/phone-blocks-material.png) · [Intensity changes](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/evidence/blocks17/phone-blocks-shadows.png)

The [extended Android retention test](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52657613028) installed Beta 16 on an offline API 37 x86_64 emulator with WebView 145, selected Spanish and created a sample project. The update to Beta 17 and a same-version reinstall preserved the selected language, active project and 1.26.70 target. In the installed APK, UI Automator opened the [3D preview](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/evidence/blocks17/android-preview.png), typed LunaTest, reviewed the changes and reached the [saved block](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/evidence/blocks17/android-saved.png) with the expected `/give` command. The test used a virtual device.

### Android installation matrix

The [final matrix](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/installation/BETA17-MATRIX.md) passed after retries on one image. All 16 x86 and x86_64 images completed the nine historical install-and-update paths from [Beta 9 through 16](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/installation/public.json), including both Beta 10 packages. Package Manager verified 144 replacements and retained the checked installation metadata. Ten images opened the editor after a clean install and after the latest update. Six had an absent or outdated WebView and reached native recovery only. The 38.0-beta2 image reports API 37. The four 16 KB images simulate the user space page size. The low-storage retry, development coexistence and PC diagnostic checks passed.

On the Android 15 Google APIs x86_64 image with simulated 16 KB pages, the editor opened on clean installation but three attempts failed during the replacement series. The [first](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/installation/BETA17-FIRST.md) stopped at 0/9 with a credentials service exception in the system process. The [second](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/installation/BETA17-SECOND.md) stopped at 2/9 with a system service death while installing a historical APK. The [third](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/installation/BETA17-THIRD.md) stopped at 3/9 with a broken pipe to Package Manager. These interruptions do not identify a defect in a specific pack or signing key. See the [original run and retries](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52655209497) and [previous startup evidence](https://github.com/mexux0711-cyber/Bridge-Movile/blob/d64824a0705eb1989a29e2fe9ddb0565e73632a2/installation/BETA16-RELEASE-STARTUP.md). The fourth attempt used the same APK and workflow on a fresh virtual device and completed 9/9. That result does not resolve the guest instability.

## Performance

Median milliseconds in Node.js 24.21.0 on Windows after a warm-up, five measured runs per row, using the same in-memory fixture and the earlier editor from Windows r6. The final run followed the game test with Minecraft closed. Two shared texture entries accompany the listed blocks.

| Blocks | First pass r6 → r7 | Unchanged r6 → r7 | One edit r6 → r7 |
| ---: | ---: | ---: | ---: |
| 20 | 2.01 → 2.82 | 0.77 → 0.28 | 0.64 → 0.35 |
| 250 | 25.22 → 40.16 | 5.43 → 2.58 | 4.76 → 2.91 |
| 2,000 | 153.61 → 233.04 | 80.01 → 30.35 | 61.92 → 29.76 |

Initial validation costs more because it checks additional properties and references. Repeat scans reuse the index. Concurrent activity matters. A second 2,000-block sample with Minecraft running measured 299.33 / 39.80 / 64.42 ms. These timings exclude filesystem and device latency and do not measure startup, frame rate or physical phone memory.

## Limits and follow-up

- The visual workflow edits workshop cards. Preserve arbitrary hand-authored JSON and custom scripts in the code editor. The preview is an approximation limited to static cube models and up to 256 cubes. Complex UVs, scripting, lighting, material overlap and external packs need game review.
- Safe repair requires specific evidence. Ambiguous transparency, weighted textures, large images, conditional external resources, unsupported types and future formats may need manual choices. A missing translation does not imply a missing block. The principal workshop controls and reported fixes have 11 language variants. Some secondary details fall back to English or Spanish. Native speaker review, physical gestures and virtual keyboards remain open.
- Test on physical ARM phones, tablets, OEM WebViews and the actual Minecraft versions used by the creator. Profile-based tests simulate platform bridges. No physical Android deployment or comprehensive community-template certification was performed. The data channel accepts compatible signed additions. New behavior and schema-routing logic still require a reviewed editor update.

## Reproduce the checks

Prepare both editors using [BUILD.md](../BUILD.md). Set `CHROME` to Chromium or Edge and install Playwright for Python. Run from the Android checkout with the real paths for both packages and the installer.

```sh
python quality/shared.py --peer ../Bridge-PC
node beta9.cjs
node changes/bedrock-test.cjs
node changes/block-worker.cjs
node quality/block-review.mjs
node quality/block-rules.mjs
node quality/block-visual.cjs
node quality/test.mjs
node quality/definitions-test.cjs
node quality/live-test.cjs
node --test v3/script-journal-test.cjs
python -m unittest discover -s bedrock
python changes/test_routing.py
python changes/test-packaged.py "$APK" "$ZIP"
python quality/artifacts.py "$APK" "$ZIP" "$SETUP"
python bedrock/audit.py scan --package "$APK"
python bedrock/audit.py scan --package "$ZIP"
python bedrock/audit.py compare --package "$APK" --peer "$ZIP"
python quality/block-rules-browser.py
python quality/block-workflow.py "$APK" "$ZIP"
python quality/block-visual-browser.py "$APK" "$ZIP"
python quality/block-deploy.py "$APK" "$ZIP"
python quality/live-browser.py "$APK" "$ZIP"
python quality/browser.py "$APK" "$ZIP"
python ../Bridge-PC/desktop/transfer_test.py "$APK" ../Bridge-PC/build/desktop/BridgePC/assets
python upgrade10.py "$OLD_APK" "$APK"
node quality/bench.mjs
```

See [rule maintenance](UPDATES.md) and [upstream comparisons](../bedrock/README.md). Review changes to the original package, version rules, workers, generators, templates, translations and regressions together. Regenerate the shared lock, compare the second checkout and repeat the checks on the final archives before shipping.
