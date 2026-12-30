# Stability test record · Android Beta 17.1 and Windows Beta 1 revision 8

Tested on 30 December 2026. The [guide](STABILITY.md) contains the procedure and the recovery limits. No new authoring features are included.

## Package identity

| Review file | Bytes | SHA-256 |
| --- | ---: | --- |
| SuperiorBridge-2.7.54-beta17.1.apk | 16,746,587 | `e68ce7d8dc4c75ca55f1478f6d9b36d14c82c3c8442f5173ea89378def9a89d0` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r8-portable.zip | 16,810,434 | `4ddb5a379b94a336b474523ed1527872784a18738d3f9bbf5f9c315e3b9f6326` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r8-setup.exe | 16,997,888 | `b25dfe834b8acea1b06b882017d1a7c57787c922e62150e663b2be20779448bd` |

The [Android build](https://github.com/mexux0711-cyber/Bridge-Movile/commit/a3912f6b0bf03d701a9c06c5e7abf602d464c4e6) retains app.ime.bridgemobile, versionCode 19, min API 26 and target API 35. v2 and v3 signatures verified against the existing certificate `2260a257037a121715295a7964a1ec986c4c5f9a0858c5d70dbba3b488ba9a4b`. No architecture-specific libraries. The [Windows build](https://github.com/mexux0711-cyber/Bridge-PC/commit/591053a178c72a951480130a4fd07d1aca68ec05) retains its per-user identity. Both executables are unsigned. All 246 application entries agreed between the Windows ZIP and setup payload. The setup adds the uninstaller.

## Before and after

Ran the supplied external checker without modification. Its SHA-256 was `77fd1b4e78a6a30276828920e9bf4672780acd05b3d81c0140b36f9dce8ba5e4`. Baselines were the published Android Beta 17 and Windows r7 packages. Both profiles failed the same three checks. Both final packages passed.

| Check | Beta 17 / r7 | 17.1 / r8 |
| --- | --- | --- |
| Two automatic exports, then Quick Deploy with no minimum | 1.0.1 → 1.0.2 → 1.0.1 | 1.0.1 → 1.0.2 → 1.0.3 |
| Same sequence with an explicit 1.0.2 minimum | 1.0.3 | 1.0.3 |
| Remove top face in compiled material | No new finding | dist.face |
| Remove a state and its permutation | No new finding | dist.state and dist.permutation |
| Unchanged block | Existing client mapping notice | Same notice |

The checker tests proposed versions and compiled-map mutations. The permanent regression suite also covered the reverse order, a higher legacy value in each store, an interrupted receipt, cancellation, a storage exception, disabled increment, recheck, stale requests, a repeated tap, synchronized dependencies and immutable source bytes. It used genuine IndexedDB, ZIP compression and a simulated handoff. Single-pack tests reject rewinding a newer explicit companion dependency.

## Test boundaries

- **Final package comparison** verified 636 matching editor entries, 9 code assets, 15 UI Designer assets and four packaged suites. Separate tests used the app's virtual writer and the actual APK's adapter and DEX. Android port tests covered permission loss, chunking and intent handoff with doubles. JVM tests covered isolated paths and interrupted replacement. Safe-start eligibility tests checked 48 mode and state combinations.
- **Large archives** used 2,000 distinct synthetic block definitions and 512 distinct PNGs. Three Quick Deploy archives per platform retained all 2,512 payload hashes and the expected manifests and UUID links. Live Sync dry targets at 25, 255 and 2,005 files wrote one file for a one-script change. These checks exercise packaging and incremental writes. They do not validate every synthetic file in Minecraft.
- **Project exchange** used four isolated Chromium profiles with packaged editor assets, browser downloads and a simulated Android picker. Both round trips preserved 19 pack files in the edited fixture, V2 backup, two V3 settings, a personal template, UTF-8/CRLF scripts, relative imports and an editable five-node graph. A separate five-project UI Designer exchange exercised .brproject import and Dash exports.
- **Saving** verified retry after open, write, close and abort faults, partial array views, positioned writes and alias ordering. In both browser profiles, Monaco refused an external change, Save As exported the unsaved buffer, a draft could be inspected and restored, and a concurrent edit stayed dirty. The tests inject storage changes and reopen the recovery path. They do not simulate a physical power cut.
- **Editor regressions** covered validated fixture repairs, generated visual blocks, preview interactions, scripts and imports, JS and TS indexing, autocomplete across 14 targets, JSON UI, form models, templates, translations, node graphs, settings, diagnostic fixes, migration preview, offline logging and undo. Real Dash kept both reported block fixtures intact. A preflight browser run initially timed out while loading offline assets under load. Repeating it with the full navigation allowance passed. An incorrect desktop-only test invocation was repeated with both inputs.
- **Native Windows** checked the WebView2 host, cancelled and completed file selection, close guards, recovery callback and real page reload. Setup checks used an isolated staging location. The user profile was left untouched. See [performance measurements](https://github.com/mexux0711-cyber/Bridge-PC/blob/review/stability-r8/desktop/checks/MEASURE.md).
- **Android** has separate [Package Manager results](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52670803858), [project retention](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52670803883), [UI tests](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52670803822) and a [low-memory study](https://github.com/mexux0711-cyber/Bridge-Movile/blob/review/stability-beta17.1/installation/BETA171-MEMORY.md). Android can still terminate a renderer. After an early kill the final native host offers one cancellable safe-start retry before the editor is ready.

The broad authoring and exchange suites ran across stabilization candidates. The last Android rebuild changed native startup recovery. The packaged data ZIP had identical member contents to the previous candidate. The final independent audit, planner, stress, Monaco recovery, native adapter and packaged parity checks used the hashes above.

**Not tested** on a physical ARM phone, the reported Samsung Galaxy A17 5G, every OEM installer or an active Minecraft session with these packages. The Samsung install report is unresolved. No claim about in-game import, extended-session memory retention or universal device support follows from these tests.
