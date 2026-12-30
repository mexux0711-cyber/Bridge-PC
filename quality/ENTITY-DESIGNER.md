# Create Brisa in Entity Designer

Brisa is a peaceful creature with turquoise fur, a coral spot on her forehead and a weakness for apples. In this walkthrough you’ll give her 20 health points, paint the spot, preview her walk and make her follow a player holding an apple. You can do it all in the editor without scripts.

| Start here | What to do |
| --- | --- |
| Build Brisa yourself | [Create a project](#1-create-a-project) and follow the steps below. |
| Edit the finished example | Download [Brisa.brproject](../examples/Brisa.brproject). In Superior Bridge, choose **Create → Projects → Open .brproject backup**. Open **Entity Designer → Project entities → brisa:brisa**. |
| Try her in Minecraft Bedrock | Download [Brisa.mcaddon](../examples/Brisa.mcaddon), open it in Minecraft and [test both packs](#test-brisa-in-minecraft). |

Use a fresh project name if you already have a project called Brisa. The example and the walkthrough use the same name. The screenshots show the desktop layout in English and the phone layout in Spanish. On a phone, swipe the row below the preview to reach more panels.

## 1. Create a project

1. Open **Create → Projects → Quick start**. Enter `Brisa` as the project name.
2. Expand **Project settings (optional)**. Leave **Prefix for your creations** at `brisa`. You can turn off **Allow events with Script API** for this example.
3. Select **Create project**. The workshop links a behavior pack for the creature’s actions and a resource pack for her appearance.
4. In **Create**, choose the **Entity** card labeled **Entity Designer**, then **Peaceful creature**.

In **General**, enter `Brisa` as the display name. Set **Maximum health** to `20` and check that **Starting health** also reads `20`. Leave **Families** at `animal, mob`. These tags let other creatures recognize her. Leave **Allow /summon** on.

The ID should read `brisa:brisa`. The first half comes from the project prefix and the second from the creature’s name. Copy the actual ID shown if you used another prefix.

![Brisa in the 3D view with both health fields set to 20 in General](../evidence/entity18/windows-create-general.png)

## 2. Give her an apple to follow

In **Movement**, keep **Walk** and **Roam randomly**. Turn on **Follow a held item** and set **Lure item** to `minecraft:apple`. Leave **Attack players** off in **Combat**.

Holding the apple should draw Brisa toward you. The apple stays in your hand. Feeding, healing and taming are separate choices under **Interaction**.

![Movement panel with Follow a held item selected and minecraft:apple in Lure item](../evidence/entity18/windows-create-apple.png)

## 3. Choose the egg colors and paint a spot

1. In **Spawn egg**, keep **Enable spawn egg** on. Choose turquoise for **Base color** and dark blue for **Spot color**. The example uses `#56ACB3` and `#283350`. Leave the name empty for the default **Spawn Brisa**.
2. In **Textures**, choose **Edit a copy**. The 64 × 64 grid is a flat map of the model. Find the pair of eyes near the upper left.
3. With **Brush** selected, paint one coral pixel between and just above the eyes. Watch the forehead in the 3D preview. Drag to turn the model. If the spot lands elsewhere, select **Undo stroke** and try again.

![Phone texture editor showing the coral pixel above the eyes and its placement on Brisa’s forehead](../evidence/entity18/android-create-paint.png)

## 4. Preview the animations

In **Animations**, check that **Idle** uses **Brisa · Idle** and **Walk** uses **Brisa · Walk**. Select **Preview** below each clip. Pause and drag the timeline to compare the front and back legs at different points in the walk.

The preview plays one clip at a time. Minecraft chooses when to switch clips and how Brisa moves through the world. You’ll test the apple there.

![Idle and walk clips assigned in the Animations panel, each with its own Preview button](../evidence/entity18/windows-create-animation.png)

## 5. Review and save

Choose **Review & save**. Expand a filename to inspect the proposed change. For this first save, look for the behavior file in `BP/entities/`, the matching client file in `RP/entity/`, the model, painted PNG, animation files, render controller and language file. The `entity-designer/` record keeps editing preferences with the project.

If you want a second creature with these settings, expand **Save as a project template** and enter a unique template name before saving. Later, open **My templates** in the entity gallery and give the new creature its own name. The template can refer to resources in this project.

Select **Save files**, then **Done**. A new save replaces the previous Entity Designer undo point. The gallery offers **Undo last save** or **Recover save** after an interrupted write.

![Phone review listing the behavior file, resource files and editor record before saving](../evidence/entity18/android-create-review.png)

## 6. Reopen Brisa and adjust the hitbox

Open **Create → Entity → Project entities** and choose `brisa:brisa`. In **Hitbox**, change **Width** from `0.6` to `0.75`. Keep **Height** and **Scale** at `1`. The downloadable example already has this change.

The orange box shows the space used for collisions. Its base is square, so changing the width also changes its depth. The tail and ears can extend beyond the box. Use **Review & save** again. For this edit, expect a width change in the behavior file and an updated editor record. Select **Save files → Done**.

![Phone hitbox controls showing width 0.75 and an orange box centered on Brisa’s feet](../evidence/entity18/windows-edit-hitbox.png)

## Check and transfer your work

- **Check the saved files.** Open **Create → Review → Project Diagnostics**. Select any reported file to investigate it. If a file is open in the code editor, save and close it before trying to change it in Entity Designer.
- **Continue on another device.** Choose **Create → Projects → Save .brproject backup**. Transfer the whole file. On the other device, choose **Create → Projects → Open .brproject backup**. Open Brisa under **Project entities** and check her forehead, apple and hitbox. Save a fresh backup after editing. Local drafts and undo history stay on the original device.
- **Build the add-on.** Choose **Create → Projects → Export .mcaddon**. Review any warnings before continuing. Keep the editable backup alongside the exported add-on.

## Test Brisa in Minecraft

Open the `.mcaddon` in Minecraft Bedrock and enable both Brisa packs in a separate test world. In Creative mode, look for **Spawn Brisa** in the inventory. With commands enabled, you can also run `/summon brisa:brisa` using the ID from your save screen.

Stand a few blocks away on open ground. Hold an apple, walk slowly and then switch to an empty slot. Check whether Brisa approaches, walks and returns to wandering. If she stays still, check **Movement** and the lure ID. If she is invisible, check that the resource pack is active and review the geometry and texture links. **Create → Review → Content Log Analyzer** can help locate errors reported by Minecraft.

## Other starting points and compatibility

**Blank** lets you pick every goal. **Small golem** starts with the original golem model. **Hostile creature** seeks players. **Pet** follows its owner after taming and **Companion** also defends its owner. **Decoration** stays in place. **Flying creature** moves through the air and **Aquatic creature** needs water. Use **Restore category defaults** to reset the current panel to the selected template’s values.

Quick start targets Bedrock 1.26.70. Entity Designer needs both packs. In an open project you can also press **Ctrl+Alt+E**. New behavior files support targets from 1.20.80 and use a reviewed format at or below the target. Selecting a preferred mob type or family to follow requires 1.21.80 or later. Existing behavior files keep their declared format.

For your own artwork, open **Model → Import model, PNG or animations** and select related Bedrock `.geo.json`, PNG and `.animation.json` files together. Match animation bone names to the model. The viewer supports cube models and approximates some expressions and lighting. Use the code editor for custom controllers and complex event logic.

The example passed transfer checks in isolated phone and desktop browser profiles. Bedrock Dedicated Server 1.26.71.1 also confirmed spawning and the 20-point health setting. Appearance and apple following still need a player test. See the [test report](ENTITY-RESULTS.md). See the [preview controls](ENTITY-VIEW.md), [behavior rules](ENTITY-RULES.md) and [resource checks](ENTITY-RESOURCES.md) for details.
