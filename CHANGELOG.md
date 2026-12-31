# Superior Bridge for Windows changelog

## Windows Beta 1 r17 · File version 0.1.0.17 · 31 December 2026

- Keep script and manifest diagnostics in the export summary, including projects without custom components. Show incomplete coverage and separate source findings from output changes.
- Check static entry paths, imports, registration callbacks and placement conditions. Keep dynamic and version-dependent results distinct from confirmed failures.
- Compile into an isolated staging area. Require saved inputs and invalidate a review on changes to files, dependencies or project configuration.
- Verify ZIP structure, checksums, file contents, manifests and pack links before writing. Keep project backups independent of the export gate.
- Protect existing destinations and report unsuccessful handoffs without advancing the export version.

[Release notes and checksums](desktop/COMPILER-21.md) · [Download Windows r17](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1) · [Android Beta 21](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta21)

[Compiler guide](quality/COMPILER-21.md) · [Verification results](quality/COMPILER-21-REVIEW.md)

## Windows Beta 1 r16 · File version 0.1.0.16 · 31 December 2026

- Combine selected placement repairs per file. Keep direction and position states in their respective traits and check the proposed file before applying changes.
- Reuse an unchanged sample slab at its original path. If a model conflicts, show its path and offer **Create separate model**.
- Preview supported texture and light overrides on imported blocks. A later matching transformation replaces the whole earlier transformation, including its translation.
- Check references before removing a placement state. Count imported traits toward the workshop limit of 65,536 combinations.
- Check and complete supported Molang state comparisons with parentheses, reversed operands or several conditions in one expression.
- Preserve the starting time and frame count when duplicating, moving or pasting keys. Ask before replacing occupied keys and preserve closely spaced timestamps in older clips.
- Detect overlapping playback conditions on the same entity. Keep clips available across entities and in mutually exclusive controller states.

Superseded by r17. [Original release notes and checksums](desktop/MAINTENANCE-20.2.md) · [Android Beta 20.2](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta20.2)

[Maintenance guide](quality/MAINTENANCE-20.2.md) · [Block placement](quality/PLACEMENT.md) · [Animation editing](v3/ANIMATION.md)

## Windows Beta 1 r15 · File version 0.1.0.15 · 30 December 2026

- Keep key identities when stepping at 12, 20, 24, 25, 30, 48 and 60 FPS. Inspect close keys before editing. Preserve imported timing and pre/post values.
- Protect entity-relative rotations before writing. Check the final assignment graph for duplicate playback paths and retain manual controllers.
- Configure native placement traits, model rotation, height variants and a sample slab. Preserve hand-edited block files with reviewed, reversible source edits.
- Complete simple placement comparisons in Monaco and report invalid traits, conditions and geometry links during diagnostics and export review.

Superseded by r16. [Original release notes and checksums](desktop/MAINTENANCE-RELEASE.md) · [Android Beta 20.1](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta20.1)

## Windows Beta 1 r14 · Animation editor · File version 0.1.0.14 · 30 December 2026

- Create a [one-second head turn](v3/ANIMATION.md) in Entity Designer or edit a project clip. Select a bone in the model or tree and adjust local rotation, translation and scale at the cursor.
- Resize the timeline, drag keys, step through frames and copy a selection. Turn off **Auto key** to test a pose before committing it. Shortcuts stay out of text fields.
- Save clips in the resource pack's `animations` folder and assign them separately. Review file differences, use an independent copy when references are shared and preserve unsupported channels. Preset edits create project copies.
- Keep the [Brisa project](examples/Brisa-Look.brproject) editable across Windows and Android Beta 20. The isolated preview cannot reproduce all Molang, controller and game conditions.
- Follow early exits and nested `await` expressions in block registration checks. An uncertain path now requests review and stays out of the verified list without blocking export.

Superseded by r15. [Original release notes and checksums](desktop/ANIMATION-RELEASE.md) · [Android Beta 20](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta20)

## Windows Beta 1 r13 · Custom block components · 30 December 2026

- Resolve block and item registrations separately, starting at the behavior pack manifest. Trace JavaScript and TypeScript imports in the offline worker. Keep uncertain results available for manual review.
- Preserve nested parameters and manually added permutations when reopening a supported block in the workshop. Review a link or test action before writing. Recover or undo the transaction.
- Inspect the compiled behavior pack entry and script bytes during export and deployment. Stop delivery on confirmed loss and preserve the last delivered version.
- Diagnose a missing block by stage. Use its identifier for commands and copy a limited support summary. [Guide and reproducible checks](quality/CUSTOM-BLOCKS.md).

Superseded by r14. [Original release notes and checksums](desktop/BLOCK-COMPONENTS-RELEASE.md) · [Android Beta 19.1](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta19.1)

## Windows Beta 1 r12 · Visual behavior · 30 December 2026

- Open the on-demand Behavior workspace in Entity Designer. Use Guided, Nodes and Test together with shared undo, per-actor drafts, motion preview and a decision trace.
- Create a guardian, protector, fleeing creature, NPC, merchant, two-phase boss or mount. Confirm optional stable Script API changes separately. Native AI remains available without a script module.
- Store editable behavior as versioned actor metadata. Preview selective JSONC edits and keep display coordinates out of compiled packs. Transfer referenced files through the Library and regenerate reviewed script modules under the new namespace.
- Keep author and license fields editable while saving tags. Test the pending write, exported attribution and restored copy.
- Preserve v1 event rules, existing actors, the 18.2 measurement tools and offline operation.

Superseded by r13. [First guardian](v3/VIGIA.md) · [Tests and limits](v3/AI-MODEL.md) · [Original release notes and checksums](desktop/BEHAVIOR-RELEASE.md) · [Android Beta 19](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta19)

## Windows Beta 1 r11 · Library and measurements · 30 December 2026

- Select **Create → Library** to save resources with related files. Review dependencies, suggested names and changes before adding a copy. Keep scripts under review. Back up the library separately as a .brlibrary file.
- Open **Community → Brisa** offline. Copy her to a new project, open the copy in Entity Designer and choose **Measure**. Set the resting height to 15 blocks, compare openings and review the hitbox separately.
- Enter decimal dimensions or drag the collision handles. The fields and sliders now agree beyond four blocks, and a 65-block column no longer shrinks to 64. Fit uses base dimensions because Bedrock 26.71 applies entity scale to the physical box. Compare both sizes before saving.
- Compare at a common scale, inspect bones and export transparent PNGs. Clearance is a geometric check. Confirm actual collisions, navigation and sampled animation bounds in your target Bedrock version.

Superseded by r12. [Library and Brisa](v3/LIBRARY.md) · [Measurements](v3/MEASURE.md) · [Original release notes and checksums](desktop/LIBRARY-RELEASE.md) · [Android Beta 18.2](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta18.2)

## Windows Beta 1 r10 · File selection and import reliability · 30 December 2026

- Use Explorer or drop multiple files in Entity Designer. Choose geometry, animation or PNG filters when importing individual resources.
- Keep manually assigned animations and empty slots when switching geometry. Check the list of missing bones and resolve competing matches before saving.
- Stage imports before changing the pending resources. Preserve compound filenames and keep portable texture paths. Reuse identical resources and check for conflicting identifiers.
- Keep the editor open when you cancel a file selection. On devices reporting enough memory, accept larger PNGs without raising the JSON editing ceiling.

Superseded by r11. [Guide](quality/IMPORTS.md) · [Checksums](desktop/IMPORT-RELEASE.md) · [Verification](quality/IMPORT-RESULTS.md) · [Android Beta 18.1](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta18.1)

## Windows Beta 1 r9 · Entity Designer · 30 December 2026

- Open **Create → Entity** or press **Ctrl+Alt+E** in a project with both packs. Choose one of nine presets or reopen a project entity.
- Import Bedrock models, PNGs and animation clips. Paint a texture copy, inspect the bone hierarchy and scrub the timeline to compare poses against the hitbox.
- Configure movement, combat, interactions and spawn eggs. Review file changes before saving. The editor preserves unrelated JSONC comments and fields, and stops conflicting edits to shared or customized controllers.
- Check resource links in Project Diagnostics and compare saved definitions with compiled output before export.

[Create Brisa and transfer the project](quality/ENTITY-DESIGNER.md). The preview shows one clip at a time. Test behavior and animation transitions in Minecraft.

Superseded by r10. [Original release notes and checksums](desktop/ENTITY-RELEASE.md) · [Test results and limits](quality/ENTITY-RESULTS.md)

## 0.1.0-beta.1 r8 · Windows x64 · 30 December 2026

- Merge local automatic export and Quick Deploy history by pack UUID. Keep source versions intact, prevent overlapping handoffs and release cancelled reservations.
- Compare partial block output, including face textures, states, conditions, permutations and resource links. Inspect differences, open the source and rebuild for a new review.
- Preserve typed array ranges and positioned writes. Release queued writers on failure. Protect edits made during an outstanding save, guard against external changes and offer private recovery drafts in the text editor.
- Wait for WebView2 download completion, guard closure during writes and let the user retry after renderer failure.
- [Scope, recovery steps and reproducible checks](quality/STABILITY.md).

Superseded by r9. [Original release notes and checksums](desktop/STABILITY-RELEASE.md) · [Test results and limits](quality/STABILITY-RESULTS.md)

## 0.1.0-beta.1 r7 · Windows x64 · 29 December 2026

- Route Blank, Basic, Custom Geometry, Ore and simple block files through version-aware presets. Pair geometry with materials and use the correct type for shadow intensity.
- Draw or import a texture, preview static geometry, edit face materials and review generated files in the existing workshop.
- Resolve terrain images, offer selective repairs, protect shared drawings and diagnose known Content Log entries. Check compiled content before deployment.
- Keep automatic migration disabled. The opt-in native BP/RP version counter records a successful export in the local profile. The source manifests keep their original versions.

Superseded by r8. [Original release notes and checksums](desktop/BLOCKS.md) · [Compatibility and results](quality/BLOCK-RESULTS.md)

## 0.1.0-beta.1 r6 · Windows x64 · 29 December 2026

Superseded by r7. · [Build source](https://github.com/mexux0711-cyber/Bridge-PC/commit/3b349ca040f1a3f4913637f7a97e18b67cf835c3) · [UI Designer](desktop/UI-DESIGNER.md) · [Verification results](quality/UI-RESULTS.md)

- Add an offline designer for JSON UI, DDUI and traditional forms. Include template selection, responsive layouts, property editing, generated code and local simulations.
- Add reviewed pack changes, per-design recovery drafts, project backups and a guided checkout graph. Preserve unsupported scripts and original JSONC when unchanged.
- Keep temporary Chromium `.crswap` files out of Dash and Live Sync. Preserve the original file while its writer is active.
- Share editable `.brproject` backups with [Android Beta 16](https://github.com/mexux0711-cyber/Bridge-Movile/releases/download/v2.7.54-beta16/SuperiorBridge-2.7.54-beta16.apk). The [five examples](https://github.com/mexux0711-cyber/Bridge-Movile/raw/refs/heads/main/examples/SuperiorBridge-UI-Designer-examples.zip) include project backups, templates and compiled add-ons.

## 0.1.0-beta.1 r5 · Windows x64 · 29 December 2026

Superseded by r6. [Build source](https://github.com/mexux0711-cyber/Bridge-PC/commit/cd2d504f29d51d6c52bad5559505f21a862a4af7) · [Windows setup](desktop/LIVE.md) · [Verification results](quality/LIVE-RESULTS.md)

- Add [Minecraft Live Sync](quality/LIVE-SYNC.md) with explicit UUID matching, first-sync previews, incremental writes, recovery and a local history.
- Compile saved project content in an isolated Dash worker. Support manual, on-save, project-refresh and watch triggers.
- Discover GDK and UWP folders for Bedrock and Preview. Guard custom roots, locked files, reparse points and world directories.
- Connect reload guidance, Project Diagnostics and Content Log Analyzer. See [test coverage and limits](quality/LIVE-RESULTS.md).

## 0.1.0-beta.1 r4 · Windows x64 · 29 December 2026

Superseded by r5. [Build source](https://github.com/mexux0711-cyber/Bridge-PC/commit/89a75915f7bd50085905c104eca035c302353303) · [Release notes](quality/RELEASE.md) and [verification results](quality/RESULTS.md).

- Correct block tag arrays from format 1.26.20 and entity timer ranges from 1.26.50 in the text and tree editors. Preserve older formats, item and biome tag objects, and fixed timer values. See [component changes](changes/BEDROCK.md).
- Add Project Diagnostics with saved-file checks, upgrade previews, selected fixes, a backup and undo. Keep Script API checks tied to the declared dependencies.
- Add local Content Log Analyzer filters and repeated-message counts. Match project files where possible and label uncertain matches.
- Support reviewed definition packages with signature verification, local history and restoration of the bundled data. See [definition updates](quality/UPDATES.md).
- Check packaged Android and Windows editor data together. Keep the portable project format separate from each device's storage and signing configuration.

## 0.1.0 Beta 1 · Windows x64

- **[r3](https://github.com/mexux0711-cyber/Bridge-PC/commit/ef8267f7e81a02bdef7985e44ac15cab151a3bf9)** introduces Superior Bridge with new artwork and red highlights across the editor, Windows toolbar and installer. The update preserves the WebView2 profile, project directories and backup formats. Setup migrates the original shortcuts and keeps customized links.
- **r2** adds offline classification of JS and TS, batch review, reference repair and undo. Monaco refreshes script completions as files and manifest dependencies change. See [checks and limitations](changes/SCRIPT-VERIFICATION.md).
- The first build introduced the desktop toolbar, folder connections, backup transfer, setup and portable ZIP.

# Inherited Bridge Mobile changelog

## 2.7.54-beta10 · Add-on settings and Manifest V3

**IMe** · Creator and developer
**hirxs** · Developer

- Design behavior or resource pack settings in **Create → Add-on settings**. Add a label, toggle, slider, dropdown or multiselect. Drag to reorder, duplicate choices, undo edits and try values without running project code.
- Review an optional V2 to V3 migration with the actual file contents. Keep UUIDs, custom fields and dependencies. Reverse the migration from a project backup while the affected files still match.
- Edit game translations independently of the app language. Copy Molang expressions for resource packs. Choose a setting by name in a guided event or node graph and test either branch locally.
- Try nine settings templates, save a private copy, move a template to another project and review community updates.
- Get contextual completion and validation for manifest settings in tree and JSON editors while keeping existing V1/V2 projects editable.
- Detect broken setting references in saved workshop events and drafts. The editor guards against changed files during review and rolls back failed writes.

### Compatibility and installation

Install the signed APK over Beta 9. Save open files and export a .brproject backup first. The new APK keeps the original application ID and signing identity. Beta 8 and older installations use another identity. Transfer their projects with .brproject and export personal templates separately.

The reviewed editor target is 1.26.70. Multiselect needs 1.26.50 or later, and selection_text needs 1.26.60 or later. The guided event generator targets Server 2.12.0 for stable reads. The optional change signal requires a supported beta dependency and Beta APIs. It runs for each online player. No experiment is turned on by the editor. See [manifest rules](changes/MANIFEST.md) for preview caveats.

Tests use simulated touch, picker and app storage in Chromium. Physical Android upgrade, keyboard, live gallery and Minecraft world behavior still require device checks.

## 2.7.54-beta9

Restored version-specific component suggestions for blocks, items and entities. Added fallback for newer numeric formats and preserved file versions during compatibility checks. Established the current Android application ID and signing identity. [Previous release](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta9).
