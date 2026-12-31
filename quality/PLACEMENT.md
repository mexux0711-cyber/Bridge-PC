# Block placement

Android Beta 20.1 and Windows Beta 1 r15 share the same controls. Save a full `.brproject` backup before changing an existing block. It carries the behavior pack (BP), resource pack (RP) and supported workshop cards between platforms.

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

**Placement face** in the placement section's advanced options can also record `minecraft:block_face`. The workshop counts each enabled state's values once. Sixteen directions times two halves gives 32 combinations, or 192 with six placement faces. Custom states multiply that count. The card stops above 65,536 combinations before generating rules. Reading a state in another condition adds no combinations.

## Open an imported or hand-written block

Open **Create → Block · On placement**, search by file name and choose a JSON or JSONC file under the BP's `blocks` folder. A matching workshop card opens in the full editor. Other files open in a smaller placement view.

The smaller view lets you adjust supported traits, the player offset and existing light levels in simple placement rules. **Rotate the model** here uses a root geometry link, including for a compatible cardinal model. This visual-only link leaves the boxes alone. Manual cardinal rotations or a custom rotation binding can lock the orientation controls. Open the file in the code editor to inspect those rules. The preview cannot interpret every condition, transformation or material.

Review the before and after text, then cancel or save. The editor patches supported properties in the source. It keeps unrelated components, comments and custom rules and refuses changes it cannot merge safely. If another rule uses a state you want to remove, cancel, review the uses and edit or reassign those rules first. Reopen the file if the source or BP manifest changed since review.

## Versions and code completion

- Placement traits are stable from [1.20.20](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/traits/placement_position?view=minecraft-bedrock-stable). The workshop opens block projects targeting 1.20.80 or later. Vertical half works independently of sixteen-way support.
- [1.26.30](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.30?view=minecraft-bedrock-stable) introduced experimental sixteen-way rotation. [1.26.40](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.40?view=minecraft-bedrock-stable) stabilized it, aligned orientation with the older direction traits and added offset support. The stable editor requires a compatible block `format_version`, project target and BP `min_engine_version` of at least 1.26.40 for new sixteen-way placement. It keeps the historical experimental route closed and leaves version numbers and experiments unchanged.
- In the code editor, type `q.block_state('minecraft:vertical_half') == ` inside a permutation condition. Use completion to choose `'top'` or `'bottom'`. For `query.block_state('minecraft:sixteen_way_rotation') == `, choose an **unquoted integer** from 0 through 15. Suggestions use the enabled trait and compatible format. The checker handles simple comparisons without executing Molang. Dynamic conditions need manual review.

See Microsoft's [placement direction reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/traits/placement_direction?view=minecraft-bedrock-stable) for offset choices, the [geometry reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_geometry?view=minecraft-bedrock-stable) for visual links and the community [N-way rotation guide](https://wiki.bedrock.dev/blocks/n-way-rotation.html) for the model-front convention.

## Resolve placement findings

Run **Project Diagnostics** and expand the finding to locate the file and property. Review any proposed edit before applying it. When the intent is uncertain, use the code example as a guide and keep your other traits and conditions. Run the check again before export.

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

Run from the Android checkout root after following the [build instructions](../BUILD.md). Use Node.js 22 or later, Python 3.10 or later with assertions enabled, Python Playwright and `CHROME` set to a Chromium executable. Supply trusted packages. Replace the placeholder paths below. The baseline command needs archived Beta 20 and r14 packages. The optional `--addon` output must be a new path.

```sh
node quality/block-visual.cjs
node quality/placement-source.mjs
python check_placement_20_1.py beta20.apk r14-portable.zip
python check_placement_20_1.py candidate.apk r15-portable.zip --strict --addon candidate_placement.mcaddon
python quality/placement-workshop.py candidate.apk r15-portable.zip
python quality/block-visual-browser.py candidate.apk r15-portable.zip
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
