# Superior Bridge · Bedrock reliability release notes

[View nine screenshots from the packaged editors](https://github.com/mexux0711-cyber/Bridge-Movile/tree/v2.7.54-beta13/evidence/bedrock)

**Android 2.7.54 Beta 13** (version code 14) · **Windows x64 0.1.0 Beta 1 r4**

Pre-releases · 29 December 2026 · IMe and hirxs

[Android APK](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta13) · [Current Windows downloads](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1) · [Windows r4 source](https://github.com/mexux0711-cyber/Bridge-PC/commit/89a75915f7bd50085905c104eca035c302353303) · [Android Beta 13 source](https://github.com/mexux0711-cyber/Bridge-Movile/commit/5653aece4e21a38ffaec4c7347d2693ec42b898e)

Windows r4 has been superseded by [Windows r5 with Minecraft Live Sync](LIVE-SYNC.md). The changes below describe the earlier release.

## What changed

- Block suggestions and validation use namespaced tag arrays for file format 1.26.20 and later, including permutations. Items and biomes keep their own rules.
- Entity timer ranges use min/max objects from 1.26.50. Checks cover component groups, choices, interval switches and event references. Earlier files retain their earlier routes.
- The editor also corrects a movement action identifier, connection directions, voxel shape routing, collision box forms and a set of entity fields. The [component report](../changes/BEDROCK.md) lists the supported boundaries and evidence.
- **Project Diagnostics** checks saved project files before export. You can open a finding, preview a repair, choose changes, back up, apply and undo. Simulating a higher format is read-only until changes are explicitly selected and applied.
- **Content Log Analyzer** reads pasted text and local log files. Filter results, count repeats, check possible cascades and open matched files. Windows supports dropping files and optional folder watching when the native picker is available.
- Script diagnostics use the project manifest, versioned official declarations and a separate TypeScript worker. The editor keeps the existing script import and repair workflow.
- The apps share one verified editor snapshot and work offline. A separately signed data channel supports small additions between app releases. Scheduled checks prepare review data. They cannot silently alter installed definitions.
- Both platforms check project archive paths for collisions and unsafe names before transfer. The built-in artwork for newly generated packs now uses the red Superior Bridge icon. User artwork stays intact.

## Before updating

Save your work. Export a **.brproject** backup and any private templates you need. Review a copy in a separate Minecraft world before updating a production pack. A game pack is not a substitute for an editable project backup.

Android keeps `app.ime.bridgemobile` and the original release certificate. Windows keeps the existing per-user profile, workspace and WebView2 origin. Close the editor before running setup. Extract the full portable folder if using the ZIP. Windows files are unsigned and may trigger an unknown publisher warning.

[User guide](GUIDE.md) · [Checksums, tests and known limits](RESULTS.md) · [Definition updates](UPDATES.md) · [Transfer and compatibility](../changes/PORTABLE.md) · [Credits and licensing](../NOTICE.md)

Based on bridge. v2.7.54. Original contributor credits and third-party notices remain included.
