# Block placement

This guide covers the Android Beta 20.2 and Windows Beta 1 r16 review candidates. Save a full `.brproject` backup before changing an existing block. It carries the behavior pack (BP), resource pack (RP) and supported workshop cards between platforms.

## Make a block turn

1. Open **Create → Block**, enter a name and find **On placement**. For an existing card, open its name under **My creations**.
2. Choose an orientation. Turn **Rotate the model** off if only a script or variant needs the direction.
3. Choose **Player offset**. It changes how Minecraft records the direction when someone places the block. The workshop starts at 180° for a new directional block. The choices are 0°, 90°, 180° and 270°. An existing file without an offset uses 0°.
4. Under **Preview only**, change the direction. The arrow shows the model front from above. Drag the model to turn the camera, pinch or scroll to zoom, or focus the canvas and use the arrow keys and Home. Changing the camera or the test state leaves the saved block alone.
5. Select **Review changes** and check the files before adding the block or saving changes. **Undo placement** steps back through placement edits while the card is open. **Undo this save** is available on the save confirmation screen.

| Orientation | State Minecraft records | Effect with model rotation on |
| --- | --- | --- |
| Fixed orientation | No placement direction | The model keeps its base angle. |
| 4 directions | `minecraft:cardinal_direction` | A workshop card writes four right-angle transformations. These affect the shape and its boxes. Existing cards with orientation enabled keep this behavior. |
| 16 directions | `minecraft:sixteen_way_rotation`, an integer from 0 to 15 | The base geometry reads the state on its Y axis. Each step turns the model 22.5°. This visual rotation leaves the collision and selection boxes aligned to the grid. |

Use a model with a distinct front to check intermediate steps. An unmarked cube can hide a turn. For a model authored facing north, the preview maps stored values 0, 4, 8 and 12 to south, west, north and east. The step from 15 to 0 is the same size as the other steps. The selector uses the **stored state**. Minecraft applies the player offset once when it records that state. Keep the offset out of the visual rule. The separate **On placement → Advanced → Rotation · Y** setting changes the base angle.

## Choose a half and test a slab

**Top or bottom half** works with each orientation. Minecraft records `'top'` when you click the underside of a support or the upper half of a side. Clicking the floor or the lower half of a side records `'bottom'`. The state alone leaves the model where it is.

- **Change just the light.** Open the **Advanced** tab, expand **States · Variants** and choose **+ Variants**. Select **Top or bottom half** and **Top**. Set the appearance override to the dash to keep the base texture, then set the emitted light to 15. Leave the bottom at its base values or add a separate bottom variant. Native states work without custom states.
- **Make a sample slab.** Choose **Create sample slab**, read the proposed change and select **Apply**. The workshop uses a new RP model and two boxes, each eight units high. The bottom occupies Y 0–8. The top uses one translation of `[0, 0.5, 0]` in block units, moving all three to Y 8–16. The sample does not merge two slabs into a double block. **Restore previous model** returns to your earlier shape settings.
- **Use an imported model.** Pick the model from the project. Fit the geometry and both enabled boxes within the bottom eight units first. Select **Raise the top variant by 8 units** only if the model needs this movement. Avoid adding a second translation in code.
- **Test both halves.** Use **Preview only** and turn on **Collision** and **Selection** under **View settings**. With four directions, the workshop combines the last applicable rotation with the upper translation because a later transformation replaces the whole component. With sixteen directions, test all 32 direction and height pairs. The preview approximates cube models, materials and lighting. Verify final appearance, interaction and persistence in a separate Minecraft world.

### Reuse a sample model

After **Restore previous model**, you can save, reopen the card and choose **Create sample slab** again. The workshop checks the model path, geometry ID and generated file contents even while the resource list loads. An identical model stays in place. Restoring the previous shape leaves the RP file available to other blocks.

If a file has changed or another model declares the same ID, check the path in the warning. Choose **Cancel** to keep the files as they are, or **Create separate model** to propose a new model name. Check the new path and ID under **Review changes** before saving. The block keeps its original ID. If the model file is open in another tab, finish your edits and close it before reviewing again.

### Check the combination count

**Placement face** can also record `minecraft:block_face`. Sixteen directions times two halves gives 32 combinations, or 192 with six placement faces. Each state contributes its number of values once, however many rules read it. The workshop accepts 65,536 combinations and stops a save above that limit.

The final count includes traits without their own controls. For example, three 16-value states, a Boolean and `minecraft:facing_direction` give 16 × 16 × 16 × 2 × 6 = 49,152. Adding **Top or bottom half** doubles this to 98,304. Cancel the change or reduce the number of independent states in a copy. You can still open the source and back up an older project.

## Open an imported or hand-written block

Open **Create → Block · On placement**, search by file name and choose a JSON or JSONC file under the BP's `blocks` folder. A matching workshop card opens in the full editor. Other files open in a smaller placement view.

The smaller view lets you adjust supported traits, the player offset and existing light levels in simple placement rules. **Rotate the model** here uses a root geometry link, including for a compatible cardinal model. This visual-only link leaves the boxes alone. Manual cardinal rotations or a custom rotation binding can lock the orientation controls.

Use **Preview only** to switch halves and directions. Check the texture, emitted light and model angle below the canvas. A top variant can change obsidian to `gold_block` and set the light to 12. Matching rules apply in file order. A later `minecraft:transformation` with only a 90° Y rotation replaces an earlier half-block translation, so the shape and boxes return to their original height. The visual turn of the model still adds to its physical angle.

**Preview incomplete** identifies a rule or component the view cannot fully represent. Use **Open file in Superior Bridge** to inspect the original JSONC. The preview recognizes simple placement equalities and their conjunctions. It never runs project MoLang. A colored surface may stand in for a texture that has no local image.

Review the before and after text, then cancel or save. The editor patches supported properties in the source. It keeps unrelated components, comments and custom rules and refuses changes it cannot merge safely. A display name such as `Decoration minecraft:vertical_half` does not require a placement state. If **Uses this state** lists a location such as `permutations[0].condition`, choose **Cancel** and review that query or visual binding before removing the state. Reopen the file if the source or BP manifest changed since review.

## Versions and code completion

- Placement traits are stable from [1.20.20](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/traits/placement_position?view=minecraft-bedrock-stable). The workshop opens block projects targeting 1.20.80 or later. Vertical half works independently of sixteen-way support.
- [1.26.30](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.30?view=minecraft-bedrock-stable) introduced experimental sixteen-way rotation. [1.26.40](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.40?view=minecraft-bedrock-stable) stabilized it, aligned orientation with the older direction traits and added offset support. The stable editor requires a compatible block `format_version`, project target and BP `min_engine_version` of at least 1.26.40 for new sixteen-way placement. It keeps the historical experimental route closed and leaves version numbers and experiments unchanged.
- In the code editor, type `q.block_state('minecraft:vertical_half') == ` inside a permutation condition. Use completion to choose `'top'` or `'bottom'`. For `query.block_state('minecraft:sixteen_way_rotation') == `, choose an **unquoted integer** from 0 through 15. When editing a quoted value, place the cursor inside it and choose a suggestion to replace the value and its quotes. Suggestions depend on the enabled trait and compatible format.
- The checker reads literal comparisons on either side of the operator. In `(q.block_state('minecraft:vertical_half')) == 'upper' || 16 == query.block_state('minecraft:sixteen_way_rotation')`, review both `'upper'` and `16`. Use `'top'` and choose the intended angle. Dynamic values need manual review.

See Microsoft's [placement direction reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/traits/placement_direction?view=minecraft-bedrock-stable) for offset choices, the [geometry reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_geometry?view=minecraft-bedrock-stable) for visual links and the community [N-way rotation guide](https://wiki.bedrock.dev/blocks/n-way-rotation.html) for the model-front convention.

## Resolve placement findings

1. Run **Project Diagnostics** and expand the finding to locate the file and property. Choose **View changes**. Select the repairs you want and inspect the combined changes for each file.
2. If both states are misplaced or missing, check the two destinations below. Keep any existing `y_rotation_offset`, placement face and unrelated traits. If the selection conflicts, change it or choose **Cancel**. A file changed since review needs a fresh check.
3. Choose **Back up and apply** for saved files. For a tab with unsaved changes, choose **Apply to editor and undo there** and use the editor’s undo history. Review the resulting text before saving. Run **Check again** and review before export.

| Finding | What to review |
| --- | --- |
| Geometry reads an undeclared rotation | Enable `minecraft:sixteen_way_rotation` in `minecraft:placement_direction.enabled_states` if the visual link is intentional. |
| A condition reads an undeclared half | Enable `minecraft:vertical_half` in `minecraft:placement_position.enabled_states`. Keep any existing placement face. |
| Invalid value | Use `'top'` for an upper half and `'bottom'` for a lower half. Check that rotation numbers have no quotes. |
| A state is in the wrong trait | Move the half to placement position. Keep direction states in placement direction. Native states belong under `description.traits`. |
| Incompatible multi-block | Under the 1.26.40 rules, a multi-block cannot use placement position, a non-cardinal placement direction or a visual rotation link. Review each conflict separately before removing dependent rules. |
| A permutation contains `n_way_visual_rotation` | Put the binding on the base `components.minecraft:geometry` once. A texture-only variant can inherit that geometry. |

A logic-only direction and a block with just a bottom variant can both be valid. Export review separately compares compiled traits, geometry links and conditions with the source. Simulated export losses exercise that comparison. They do not establish the cause of a particular player's report.

## Reproduce the checks

Follow the [maintenance test procedure](MAINTENANCE-20.2.md) for the packaged modules, repair selections, slab conflicts, animation checks and native updates. From the Android checkout root, these focused checks use the current candidate APK and Windows r16 portable ZIP. Replace the placeholder paths. The optional `--addon` output must be a new path.

```sh
node quality/block-visual.cjs
node quality/placement-source.mjs
python check_placement_20_1.py candidate.apk portable.zip --strict --addon candidate_placement.mcaddon
python quality/placement-workshop.py candidate.apk portable.zip
python quality/block-visual-browser.py candidate.apk portable.zip
```

The strict check inspects the four compiled blocks, injected losses, diagnostic cases and Monaco suggestions. The workshop check exercises placement controls, all 32 preview combinations, external JSONC edits, undo, reopening and complete project transfers in both directions. These are offline Chromium profiles with simulated file delivery. Native host and game behavior require separate checks.

For a client test, import the generated lab in a compatible Bedrock client and activate only the **SB Placement Lab** BP and RP in a disposable world. With commands enabled, use the following items.

```text
/give @s sbrot:four
/give @s sbrot:sixteen
/give @s sbrot:half
/give @s sbrot:both
```

Compare the blue cardinal control with the orange sixteen-way arrow from above. Use the green half block and purple combined block on a floor, under a ceiling and on both halves of a support face. Place a fresh block after each change of player direction. Check the seam from 15 to 0, emitted light in darkness, collision, selection, the content log and the same blocks after reopening the world. Repeat with your workshop export in a separate world to avoid mixing packs.
