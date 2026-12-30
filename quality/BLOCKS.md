# Create and repair custom blocks

Android Beta 17 and Windows Beta 1 r7 share the same block rules. You can create a block in the workshop, use a file preset or work directly in JSON. A project backup is always available, even when a block has errors.

## Build your first block

1. Start a project with a Behavior Pack (BP) and Resource Pack (RP). Quick Start creates both. Choose the Bedrock version you want to support.
2. Open **Create → Block**. In **Simple**, enter a name. Check the generated identifier and namespace. Other files will use this permanent ID. Pick a creative category, sound and geometry. A full cube is a good starting point.
3. Choose an existing texture, import a PNG or draw in the pixel editor. Use **opaque** for a solid block. Use **alpha_test** for cutout holes or **blend** for partial transparency. A transparent rendering method needs transparent pixels.
4. Drag the preview to rotate. Use two fingers on a touch screen or the wheel on a computer to zoom. With the preview focused, use the arrow keys to turn it and Home to reset. Pick a face directly or use the face selector. **Base texture** resets just the image on that face. **Reset** in the material section clears its overrides.
5. Try different lighting and backgrounds. Check the collision and selection outlines if you change the shape. **Advanced** adds per-face shadows, dimming, redstone, rotation, traits, mining controls, states and conditional changes. Available controls depend on the file format. A custom component ID still needs a registered script implementation.
6. Inspect the generated BP code and choose **Review changes**. Check the paths before saving. Reopen a workshop creation from its card to edit it. If you changed the file by hand, preserve those edits in the code editor or duplicate the card under a different name.
7. Run **Project Diagnostics**, then export both packs as an `.mcaddon`. Activate them together in a separate test world. Search the creative inventory by name or use `/give @s your_namespace:your_block` with commands enabled.

The preview uses project textures when available. A colored placeholder means the texture is unavailable locally. The renderer approximates static cube geometry, UVs, material shading and transparency. It cannot reproduce every Bedrock shader, arbitrary animation, scripted state or pack override. Test the result in the game.

## Choose a preset or template

Blank, Basic, Ore, Custom Geometry and the simple block file use the project target when creating a new file. Basic exposes category, rendering and sound. The version in an existing file controls its schema. Edit `format_version` to see suggestions for that format. Recent formats use numeric shadow intensity. Geometry and material completions can offer the missing partner. Resource suggestions depend on the active pack index. Open Diagnostics again after changing files outside the editor.

Inspect a private, imported or community template before applying it. Use the target preview and adapt a copy if appropriate. The original template stays available. A template can depend on resources or scripts from a different pack. Check those dependencies even if its JSON passes. Transfer personal templates separately as `.brtemplate.json`.

## Repair a report

In **Project Diagnostics**, open the details for a finding. Follow the file link to inspect the code. In a supported block tab, the context menu or **Ctrl+Alt+B** opens the block check. Unsaved edits use the editor's undo history. A project scan uses saved files.

| What you see | What to check |
| --- | --- |
| Geometry needs a material | From 1.21.80, including either visual component requires the pair. A texture in RP `blocks.json` alone cannot supply the material. A permutation may inherit a component from the base. |
| A texture is available | Compare the alias in `textures/terrain_texture.json` with the actual image. Review its thumbnail and the proposed rendering method. You can choose another image or register a local PNG in an existing readable atlas. |
| Three shadow errors | From 1.26.20 use a number in [0, 10]. Review the three changes from `true` to the default `1.0` individually or together. Choose the intended intensity manually for `false`. Leave `face_dimming` boolean. |
| Unverified resource | Check spelling and letter case. Consider vanilla assets, another installed pack or a script before creating a duplicate. A missing culling rule is independent of a missing texture. |

Use the migration preview to compare a chosen target, then select the edits you want. Keep a separate `.brproject` copy before migrating. Review the diff, close affected tabs and apply the selection with a backup. The saved-file repair journal stores the latest undo point. Undo and redo check that the files still match. If the files have changed externally, rescan and compare them before trying again. A provisional format or an ambiguous conversion requires manual review. Opening a project never commits a migration.

## Export and test

The block review compares the saved source with the compiled pack files. Check missing identifiers, components, images, aliases, UUIDs and dependencies before continuing. Automatic Live Sync stops on blocking issues. Use a manual override only after understanding the risk. The workshop also offers separate BP or RP `.mcpack` files. A missing companion pack may prevent the block from loading.

Quick Deploy adjusts versions on exported copies. A successful handoff still requires confirmation in Minecraft. Import or paste the Content Log, select the relevant project entry and inspect its source. Repeated messages are grouped. Another add-on can have a similar path or a different namespace.

Transfer projects with a `.brproject` file. Select the Minecraft destination separately on each device. The native pack exporter's optional version counter is local to that profile and pack UUID. When switching computers, check the installed version. Keep the original UUIDs and update linked dependencies together.

See [block rules and sources](../changes/BEDROCK.md), [test coverage and limitations](BLOCK-RESULTS.md), [Live Sync](LIVE-SYNC.md) and [definition updates](UPDATES.md).
