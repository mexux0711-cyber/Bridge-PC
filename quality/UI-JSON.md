# JSON UI in Superior Bridge

IMe and hirxs maintain this adapter in the Android and desktop builds. Run `node v3/ui-json-test.cjs` from the repository root. No game files, network or Minecraft account are needed for these tests.

## Try a HUD

1. Open an addon with a Resource Pack. In UI Designer, start from **Custom HUD**. Choose **Preview** and vary **Experience** and **Level**. The preview uses samples.
2. Move the panel or change its anchors. The parent anchor is the origin, the child anchor is the point attached to it and the offset moves the child from that point. A width of `50%` follows half of the parent's width. Test more than one GUI scale and leave room for touch controls.
3. Inspect the generated code and the save comparison. Expect a namespaced file under `RP/ui/`, a registration in `ui/_ui_defs.json`, an insertion into `ui/hud_screen.json` and any missing starter images in `textures/ui/`. These pack paths are relative to the project's Resource Pack root.
4. Apply the changes only after review. Export or deploy the pack, enable it in a test world and reload the pack. Check for UI errors in Minecraft's Content Log. Collect experience in Survival and compare the bar with Minecraft's own XP meter. Check startup animation, visibility, handling of other packs and touch targets on the target client.

### What the examples actually show

| Example | Data and test |
| --- | --- |
| Custom HUD | Fades in a panel with a badge, XP progress and level. The global `#exp_progress` supplies `#clip_ratio`. The level label reads `#level_number`. |
| Energy bar | Uses the same XP source. Arbitrary server energy values require a separate supported data channel. |
| Health bar | Instantiates `hud.heart_renderer`. Verify the native renderer in Survival. Its appearance and visibility depend on the client. |
| Score display | Shows the current XP level. A scoreboard objective has no direct connection to this label. |
| Quest tracker | Pins editable quest text at the upper right. Progress tracking belongs to the addon. |
| Information panel | Shows a static message and a badge. Replace the sample text in the inspector. |
| Notification | Responds to `#hud_title_text_string` and uses a view binding for visibility. Send a title in a test world. Other title displays remain active. |

The starter panels share some anchor positions. Move them apart when combining examples. A HUD insertion leaves vanilla controls in place. JSON UI screens, built-in references and global bindings can change between Minecraft releases. Native replacements for inventory, pause, start or server forms may ignore parts of an existing file. Use an interactive form for supported server actions. The JSON UI adapter never executes a script or connects a button directly to Script API.

## Edit an existing interface

Open a project file, or import a copy, and compare the saved output. The adapter retains the original source, including UTF-8 BOM, comments, line endings, trailing commas and unknown fields. An unchanged document round-trips exactly. A changed scalar uses the original source span. Reordering, deleting or renaming controls may move or remove attached comments, so inspect structural edits. Ambiguous duplicate properties are rejected. The project layer handles backup and file writes.

Top-level definitions can inherit by `name@namespace.control`. Known references in other project UI files and direct variables are resolved for display. A visual change can create a local override. Factories, dynamic control lists, complex expressions, client states and advanced animation chains may need the original Code view. Only explicit controls appear in the tree. Renaming a control or moving an external template does not rewrite every reference in other files. Keep required companion files and textures with a shared design.

## Adapter contract

`app/assets/ui-json.js` exposes `SBJsonUI`. Pass a context with a `files` mapping of pack-relative paths such as `RP/ui/example.json` to UTF-8 strings. The adapter performs no I/O.

- `parse(text, path, context)` returns a version 1 document. The document has a flat list of items linked by `parent` IDs, a namespace and the original source. New JSON UI input is capped at 8 MiB of text units and 4,000 visual controls. Keep the file extension `.json` for Minecraft. The adapter can edit a local `.jsonc` copy.
- `preset(name, id)` returns a new HUD design. A separate studio action can strip the example children to start with an empty panel.
- `validate(doc, context)` reports failures, possible external references and protected controls. Some issues include source lines. A reference to a missing external pack is a warning. Cyclic inheritance, cyclic parent links and cycles between named binding sources require correction.
- `generate(doc, context)` returns `{source, files, issues}`. Check errors before using the output. Malformed auxiliary files or conflicting HUD targets stop the plan and discard all proposed writes. The project layer supplies the original starter PNGs if missing.
- `register` requests registration. `mount: "hud"` registers the file and inserts its first root through a targeted `root_panel.modifications` entry. Repeated generation avoids duplicate insertions. Opening existing JSON defaults to neither action. Review any previous insertion manually when disconnecting or renaming its target.
- `doc.globals` contributes explicitly supplied `$name` values to `_global_variables.json`. Existing unrelated keys survive. An item's `extra` keeps additional native fields and local variables.
- `from`, `to`, `x/y`, `w/h`, `uv`, `uvSize` and `nineSlice` map to anchors, offsets, size, texture origin, region and inline `nineslice_size`. Use PNG paths relative to the pack, usually without the extension. Hidden editor layers and locks stay out of Minecraft files. Change native `visible` for game visibility.
- Animations on alpha, offset and size use chained `next` references with an optional initial wait and finite repetitions. Playback supports up to 128 transition steps. Flipbooks write a UV reference with an initial pixel, frame count, step, FPS and reversibility. Check that the sequence fits the texture. Simple referenced animations import into the model. Editing a shared animation creates a private chain and leaves its original definition intact.

## Evidence and limits

The regression suite checks registration and idempotence, JSONC scalar edits, hierarchy operations, imported references, bindings, animation chains, global variables and failure guards. A local, read-only comparison of 182 installed vanilla UI definition files preserved all 3,127,848 source characters on a parse, serialized document copy and generation pass. No vanilla assets are distributed.

The shared local Bedrock UI tool rendered the original HUD and information examples with `unicode-diagnostic` at 640 × 360 and 480 × 270 logical units. Reproduce with the local `superior-bridge-ui16` fixture and `node cli.mjs render superior-bridge-ui16 --case hud --font unicode-diagnostic`, then repeat with `--case information`. Both cases render isolated components. The HUD uses sample progress 0.35 and level 12. All four PNGs were inspected. The panels measured 184 × 42 at (12, 16), and the meter measured 133 × 6 at (51, 41). Source and image hashes matched their run records. The tool reported aspect ratio changes for stretched solid-color images. Coverage remains **incomplete** and `runtimeVerified` remains **false**. The font is approximate. These checks cannot verify client binding updates, native HUD insertion, animation playback or game input. No baseline changed.

The structural references include [Bedrock Wiki JSON UI documentation](https://wiki.bedrock.dev/json-ui/json-ui-documentation.html), its [introduction and modifications guide](https://wiki.bedrock.dev/json-ui/json-ui-intro.html), and local read-only inspection of the installed HUD and flipbook definitions. Bedrock Wiki is community documentation. Compare changes against the target client, [Mojang samples](https://github.com/Mojang/bedrock-samples) and [Minecraft Creator documentation](https://learn.microsoft.com/en-us/minecraft/creator/).
