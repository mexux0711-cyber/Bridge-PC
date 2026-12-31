# Superior Bridge for Windows roadmap

## Windows Beta 1 r17 · Compiler and export reliability

- [x] Check scripts, block registrations and placement states in the project and final export. Stop confirmed errors and flag incomplete checks.
- [x] Isolate compilation and check the archive before replacing the destination. Test invalidation after edits, cancellation and interrupted writes.
- [x] Verify r16 updates in an isolated Windows profile. Compare 288 application files and test project exchange with Android.
- [ ] Check rendering and player interactions in a Bedrock client. Repeat storage checks with third-party document providers on physical devices.

[Windows r17 notes and checksums](desktop/COMPILER-21.md) · [Android Beta 21](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta21) · [Compiler guide](quality/COMPILER-21.md) · [Verification results](quality/COMPILER-21-REVIEW.md)

## Windows Beta 1 r16 · Maintenance release

- [x] Review placement repairs together, reuse an unchanged sample slab and preview imported block overrides in order.
- [x] Check occupied times before duplicating, pasting or moving animation keys. Warn about overlapping clip assignments.
- [x] Verify r15 upgrades and rollback in an isolated Windows profile. Compare all 287 portable files with the installer payload and check Brisa transfers in both directions.

[Windows r16 notes and checksums](desktop/MAINTENANCE-20.2.md) · [Android Beta 20.2](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta20.2) · [Maintenance guide](quality/MAINTENANCE-20.2.md) · [Block placement](quality/PLACEMENT.md) · [Animation editing](v3/ANIMATION.md)

## Windows Beta 1 r15 · Maintenance release

This release covers key timing, protected tracks, action conflicts and native block placement. Keep explicit review for high-precision keys and manual rules. The experimental 1.26.30 rotation path remains outside the supported generator until the matching client and schema can be verified.

[Windows r15 notes and checksums](desktop/MAINTENANCE-RELEASE.md) · [Android Beta 20.1](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta20.1) · [Animation editing](v3/ANIMATION.md) · [Placement checks](quality/PLACEMENT.md)

## Windows Beta 1 r14 · Animation editor released

- [x] Edit the [Brisa example](examples/Brisa-Look.brproject) using a searchable bone tree, a shared 3D view, numeric controls and a resizable timeline.
- [x] Support numeric keys, group selection, copy and paste, undo and reviewed changes to resource pack clips. Keep [clip assignment](v3/ANIMATION.md) optional.
- [x] Exercise the guided and imported animations in fresh Windows and Android browser profiles. Compare the project, add-on and resource pack payloads in both directions.
- [x] Check early returns and suspension before custom block registrations in source and deployment diagnostics.
- [x] Confirm idle, walking toward an apple and the return to idle in Minecraft for Windows 26.71 with only Brisa's packs in the test world.
- [x] Complete the [release checks](BUILD.md#animation-editor-verification) and update the [Windows r14 packages](desktop/ANIMATION-RELEASE.md) alongside [Android Beta 20](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta20).
- [ ] Check multi-touch gestures, pause and resume on a physical Android device and replay the exported animation in Minecraft for Android.

## Windows Beta 1 r13 · Custom block components

- [x] Distinguish source registration issues from compiled losses and preserve editable backups.
- [x] Share the [block registration checks](quality/CUSTOM-BLOCKS.md), guided edits and diagnostic stages between platforms.
- [x] Verify Creative search, /give, textures and the green block's placement message in Minecraft for Windows 26.71 with the two exported test packs in separate worlds.
- [x] Publish [Windows r13](desktop/BLOCK-COMPONENTS-RELEASE.md) alongside [Android Beta 19.1](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta19.1).
- [ ] Reproduce the original symptom using the creator's first relevant error or a minimal project. Repeat the in-game checks on a physical Android device.

## Windows Beta 1 r12 · Visual behavior

- [x] Share one behavior graph between guided controls, nodes, preview and reviewed Bedrock output.
- [x] Provide [Vigía](v3/VIGIA.md), Library transfer, graph validation, simulation scenarios and an isolated dedicated-server test.
- [ ] Expand field tests on physical devices, multiplayer sessions, pathfinding obstacles and client effects.
- [x] Release [Windows r12](desktop/BEHAVIOR-RELEASE.md) alongside [Android Beta 19](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta19).

## Windows Beta 1 r11 · Library and measurements

- [x] Release [Windows r11](desktop/LIBRARY-RELEASE.md) alongside [Android Beta 18.2](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta18.2).
- [x] Portable library, dependency review, rollback, version history and a reviewed offline Brisa example.
- [x] Adaptive collision dimensions, a target height, common-scale comparisons and clearance checks.
- [x] Check the effect of scale on Brisa’s physical size using the Bedrock 26.71 movement box on Windows.
- [ ] Test other game versions, navigation and more physical devices before claiming device-specific results.

## Windows Beta 1 r10 · File selection and import reliability

- [x] Release [Windows r10](desktop/IMPORT-RELEASE.md) alongside Android Beta 18.1.
- [x] Use Explorer or drop multiple files in Entity Designer. Choose geometry, animation or PNG filters when importing individual resources.
- [x] Keep animation choices across import orders, report bone mismatches and handle cancelled file inputs.
- [x] Exercise the packaged Brisa scenarios and compare both editor builds with [repeatable tests](quality/IMPORT-RESULTS.md).
- [ ] Expand field coverage to more file providers, cloud-only files and removable media.

## Windows Beta 1 r9 · Entity Designer released

- [x] Connect the entity gallery and project files to the model preview, texture editor and behavior controls.
- [x] Check selective JSONC edits, malformed files, conflicting controllers and missing resources in compiled packs.
- [x] Create, transfer, edit and reopen [Brisa](quality/ENTITY-DESIGNER.md) in both directions using isolated browser sessions with desktop and phone layouts.
- [ ] Check keyboard controls, project folder access and interrupted saves in the installed and portable Windows editions.
- [ ] Import the add-on in Minecraft Bedrock and check the spawn egg, apple lure, hitbox and animation transitions in a separate world.

## Windows Beta 1 r8 · Stability update released

- [x] Cover both directions of automatic exports and Quick Deploy, cancellation and history migration.
- [x] Check material faces and variants against real compiled output and controlled losses.
- [x] Guard text saves, retry interrupted writes and measure resource use.
- [ ] Verify import into a running Minecraft client with the signed-off packages.
- [ ] Repeat long editing sessions and abrupt interruption tests on physical target devices.

The [r8 release](desktop/STABILITY-RELEASE.md) keeps the existing creation tools and visual identity. See the [test results and remaining limits](quality/STABILITY-RESULTS.md).

## Windows Beta 1 r7 · Custom blocks released

- [x] Reproduce both reported 1.26.50 blocks, pin the format boundaries and test shipped workers, presets and previews.
- [x] Check both repairs in Minecraft for Windows 26.71 using local test assets.
- [ ] Repeat on physical Android devices, including low-memory WebView and a two-finger preview test.
- [ ] Extend coverage for complex model UVs, scripted states, external packs, translations and very large cold scans.
- [x] Review [evidence and release limits](quality/BLOCK-RESULTS.md) before distribution.

## UI Designer · Windows Beta 1 r6 released

[Windows Beta 1 downloads](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1) · [Checks and limits](quality/UI-RESULTS.md)

- [x] Connect the responsive canvas and safe importers to the workshop, journal and existing event board.
- [x] Build five reusable examples and check source and compiled content after both platform handoffs.
- [ ] Verify stacked HUD changes, live bindings, animation timing, multiplayer purchases and per-player persistence in a separate Bedrock world.
- [ ] Check physical touch, low-memory recovery and gamepad focus. Extend safe source mappings for complex dynamic code and native controls based on observed examples.

## Minecraft Live Sync · Windows Beta 1 r5 released

- [x] Add isolated Dash compilation, guarded writes and project-specific controls on both platforms.
- [ ] Verify the device and in-game checks in [the test record](quality/LIVE-RESULTS.md) with a disposable world before relying on hot reload.

## Windows r4 · Released and follow-up checks

- [x] Correct the [versioned component rules](changes/BEDROCK.md) and test the packaged JSON worker and shared generation logic.
- [x] Compare the Android and Windows editor packages and record [definition differences](bedrock/AUDIT.md).
- [ ] Review the [diagnostics, migration and log workflow](quality/GUIDE.md) against the [test results and limits](quality/RESULTS.md).
- [ ] Check an in-place update from r3 and the portable edition on a separate Windows account. Verify file dialogs and folder permissions.
- [ ] Try a migrated project and its restored backup in a disposable Bedrock world. Confirm timer events and block tags in game.
- [ ] Review upstream differences before approving any [definition update](quality/UPDATES.md).
- [x] Publish the [r4 build](quality/RELEASE.md) under Windows Beta 1.

## Windows x64 · 0.1.0 Beta 1

- [x] Open the local editor on a desktop and expose the workshop through a visible menu or toolbar.
- [x] Connect file selection, project storage, backups and exports to desktop file dialogs.
- [x] Check keyboard navigation, mouse input, window resizing and offline operation.
- [x] Round-trip a Beta 10 project and personal template in three isolated Chromium profiles. Check saved files, editable cards, settings and generated scripts.
- [x] Define a separate desktop build and test its installer before publishing a PC release.
- [x] Bring script detection, batch review, reference repair and undo to the desktop editor. Check the installer and portable files in the [r2 verification record](changes/SCRIPT-VERIFICATION.md).
- [x] Give the Windows host, editor, installer and shortcuts the Superior Bridge name and artwork while keeping the existing profile and workspace paths.

## Windows device checks carried forward from r3

- [ ] Test the native folder picker, Save As cancellation and a normal per-user setup on a second Windows PC.
- [ ] Open a generated add-on in Minecraft Bedrock and check settings in a disposable world.
- [ ] Test the same transfer with a physical Android phone.

See the [desktop test guide](BUILD.md#verification) for the automated checks, including what is simulated.

## Inherited Android roadmap

The entries below describe the [mobile baseline](https://github.com/mexux0711-cyber/Bridge-Movile/tree/v2.7.54-beta10). They record Android work and its outstanding checks.

## Custom pack settings · Beta 10

- [x] Route Manifest V1, V2, V3 and later integer formats in both editors. Keep V2 migration optional and show all file writes.
- [x] Add five control types, a local interactive preview, per-pack translations and nine example templates.
- [x] Connect behavior settings to guided events and nodes. Offer Molang expressions for resource settings.
- [x] Test restoration, compatibility guards, mobile layouts and settings references offline.
- [ ] Update a physical Beta 9 installation, check keyboard and rotation, and verify custom pack settings after reopening the same world.
- [ ] Check BP and RP localization on a device, the optional preview signal with Beta APIs, and the in-game Molang results.

See the [implementation record](BETA10.md), [settings guide](GUIDE.md#add-on-settings) and [version references](changes/MANIFEST.md).

## Component suggestions · Beta 9

- [x] Restore block, item and entity completions for 1.26.30 through 1.26.70 in the tree and text editors, including 1.26.20 items.
- [x] Use the latest available schema for later numeric formats and explain the fallback in the workshop.
- [x] Add version-specific suggestions and verify the bundled JSON worker before packaging.
- [ ] Verify the Android keyboard, tree selection and exported packs in a Minecraft test world on a physical device.

See [the version update checklist](changes/COMPONENTS.md) before adding new Bedrock targets.

## App languages · Beta 8

- [x] Follow Android's language preferences in order. Use English if none are supported.
- [x] Let creators choose a language from the toolbar or workshop, keep their choice across restarts and switch back to **Use system language**. Warn about unsaved edits before restarting.
- [x] Bundle English, Spanish, Brazilian Portuguese, French, German, Russian and Simplified Chinese for the editor, workshop and Android controls.
- [x] Keep the original editor's Japanese, Korean, Dutch and Traditional Chinese options. Explain in the picker that these use English for the toolbar and workshop.

**Acceptance test** · Open a project offline, save a private template, switch to Brazilian Portuguese and reopen the project. The saved files, event scripts and template should be unchanged. Switch back to the system language and verify the controls after restarting. See the [language and upgrade tests](BUILD.md#browser-tests).

## Creating and sharing templates

**Beta 7** includes a [template library](GUIDE.md#template-library) under **Create → Templates** (**Crear → Plantillas**). The [six event examples](GUIDE.md#choose-a-template) are also available under **Nodes** (**Nodos**).

| Tab | What you can do |
| --- | --- |
| **Built-in** (**Incluidas**) | Start offline with 14 templates for items, blocks, recipes, entities, and events. |
| **My templates** (**Mis plantillas**) | Save a creation as a private template and reuse it in another project. |
| **Community** (**Comunidad**) | Try and adapt the four initial examples by IMe. Submit your own templates for review on GitHub. |

### 1. Included templates

- [x] Keep the six event examples in the node editor and add them to the library. Support filters for category, difficulty, and Bedrock version.
- [x] Preview each template and show what it does, what it needs, and which files it will create. Let creators simulate events with **Test** (**Probar**).
- [x] Offer simple controls. In **Ability with cooldown** (**Habilidad con recarga**), creators can choose a project item, effect, duration, and cooldown without writing code.
- [x] Open the result in the appropriate editor. Warn about missing resources and duplicate identifiers before saving. Let creators choose a replacement resource or make a copy.

**Acceptance test** · While offline, a first-time creator can select a custom item, give it an ability, test both branches, and export the add-on without editing files by hand.

### 2. My templates

- [x] Add **Save as template** (**Guardar como plantilla**) to workshop creations. Let creators set a name, description, and category and choose which settings appear when they reuse the template.
- [x] Include required resources or prompt creators to choose replacements in the destination project. Show item and block names so creators can select them without knowing their identifiers.
- [x] Import and export one template at a time. Preview the shared content, replace custom resource IDs with generic references, and exclude other project files and drafts. Remind creators to check their own text for private information.

**Acceptance test** · Save an ability from the Moon Gem (**Gema lunar**) in one project and apply it to a ring in another. The ability uses the ring's own identifier and retains its connections, sequences, and timing. The original project stays intact.

### 3. Community templates

- [x] Support searches by name, category, and author and filtering by project compatibility. Show each template's author, license, version, requirements, and preview.
- [x] Let creators test before saving, replace missing resources, and keep an editable copy offline. When a gallery refresh finds an update, show the changes and save the new version separately to preserve local edits.
- [x] Make **Share template** (**Compartir plantilla**) optional. Let creators review the contents, specify the author and license, keep the original credits for adaptations, and confirm publication on GitHub. Saving a private template never publishes it.
- [x] Validate the format, resources, size, and connections before import. This first release of the library accepts workshop data and supported assets, generates code locally, and rejects external scripts and file paths outside the template.
- [x] Establish [manual review for gallery submissions](CONTRIBUTING.md#gallery-review-for-maintainers). Let users report content or request removal on GitHub.

**Acceptance test** · One creator shares a template while keeping their project private. Another can see the credits, test the template before saving it, adapt it offline, and keep their copy when the author releases an update. If an import fails, the app explains the problem and leaves the project untouched.

## Pending checks

- [ ] On a phone, check system language changes, persistent manual selection and the standalone text editor. The browser tests simulate the Android interface.
- [ ] Test the APK upgrade on a physical Android phone and try the generated add-on in Minecraft Bedrock.
- [ ] Verify the Android document picker and download an update from the live public gallery on a phone. Automated gallery tests use simulated network responses.
- [ ] Review the first external submission when it arrives. The initial gallery contains only examples by IMe.

[Project home](README.md) · [Creator guide](GUIDE.md) · [Guía en español](LEEME.md) · [Contributing](CONTRIBUTING.md)
