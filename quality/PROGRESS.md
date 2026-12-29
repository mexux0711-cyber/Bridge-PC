# Superior Bridge reliability review

IMe and hirxs maintain [Android Beta 14](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta14) and [Windows Beta 1 r5](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1). Keep the Android package, certificate, Windows profile, installation and workspace identifiers unchanged.

## Minecraft Live Sync · Windows Beta 1 r5 released

Implementation and test procedures are tracked in [Live Sync](LIVE-SYNC.md), [Dash](compile.md) and [the verification record](LIVE-RESULTS.md). Windows r5 replaces r4 on the existing release. Android Beta 14 has its own pre-release. Signed definition updates remain separate.

## Baseline and scope

- Starting points: Bridge-Movile 29a124b and Bridge-PC 8be05bd. Of 190 common tracked paths, 178 match byte for byte. Differences are documentation and the platform-specific type downloader. Both prepared package archives contain the same 584 entries, including 2,438 schema documents. Archive timestamps differ.
- Both use the pinned bridge. 2.7.54 web editor. changes/prepare.py patches the version selector, JSON worker data, tree editor, script import and project templates before packaging. The catalog updater handles IDs only. Format selection is independent from the project target. Existing format branches end at 1.26.70 and use a numeric future fallback. Existing versions of the block tags and timer resources are incorrect.
- Workshop, generators, templates, language preferences, pixel art, recipes, settings, editable event graphs, journal, packs, .brproject and Dash export are shared. Review previously checked manifests, scripts and selected components separately. Language selection uses BridgeLocale. Private templates are exported separately. Recovery data and graph cards belong outside game packs.
- Android uses Java WebView, document picker, native editor, share/export bridge and an app-local profile. Windows stages the same assets with a .NET Framework WebView2 host, desktop shortcuts, disk and directory adapters, portable ZIP and per-user installer. The native text editor, file providers, Windows workspace permissions and shortcuts are platform-specific. Use the common editor for project-wide checks.
- Sources and tests are independently runnable from either checkout. Treat the Android shared input lock as the authoring snapshot. Verify both checkouts and compiled files before approving delivery. Never copy native shells, user profiles or signing material.

## Review gates

1. Compare schema families, upstream sources, declarations, generated forms and boundary tests.
2. Run project checks, migration previews, undo, log import and offline updates in isolated profiles.
3. Verify built packages, interop both ways, performance, screenshots and documented limits. Mark pending hardware checks separately.

## Implementation record

- Merged the versioned block and entity changes into the shared preparation chain. Patched the pack icon used when creating new packs. Original projects keep their artwork.
- Added diagnostics, selected JSONC repairs with a separate journal, forward format simulation, local logs, signed data and a declaration-aware worker. All new interfaces use the existing editor and saved project directory.
- Early packaging matched across 631 decompressed entries. The first UI check caught narrow navigation overlap. Short captions now use the same locale preferences. A repeat benchmark exposed cache eviction on every large-project pass. The final policy bounds both count and estimated bytes and yields according to elapsed work.
- Review uncovered an unsafe filtered migration selection, a possible oversized write beyond the journal read limit, malformed-value scan failures and ambiguous repeated stack frames. Checks now include the complete unfiltered issue set, size before writing, malformed inputs and independent source locations.
- See [results](RESULTS.md) for final artifact fingerprints, tests and outstanding verification. The [approved releases](RELEASE.md) share the same editor snapshot. Definition updates require separate review.
