# Measure a creature in Entity Designer

Superior Bridge · IMe and Hirxs · Android Beta 18.2 and Windows Beta 1 r11

## Make Brisa 15 blocks tall

1. Open **Create → Entity** and select a project entity or the peaceful template. For a library creation, first import a copy into the destination project, then open that copy. The editor changes only the destination after review.
2. Select **Measure** in the category list or inside **Hitbox**. On a narrow phone, swipe along the category row. The first visit starts in Front view. Compare width, total height, depth and the highest point above the feet with the estimated collision box after scaling.
3. Enter **15** in **I want a height of … blocks**. Check the before and after values. **Apply height** adjusts uniform scale relative to the full rest model. A 3.75-block model grows by a factor of four. Applying 15 a second time leaves the same scale. Changing scale also changes the estimated movement box while keeping the saved base width and height intact.
4. In **References**, turn on the player, block, ruler or box as needed. **Compare side by side** offers a local project entity, a library model and vanilla collision references. All models share a camera, floor and block size. The second model uses solid shading at rest. Switch to an orthographic view for direct comparisons.
5. Expand **Clearance**. Set an opening to 32 × 12 × 32 blocks, then 32 × 18 × 32. A creature standing from Y = 0 to Y = 15 extends 3 blocks above the first ceiling and has 3 blocks to spare under the second. A smaller movement box may still fit both. Margins are signed by axis. A negative margin means more room is needed. Minecraft movement, step height, AI and pathfinding need a separate in-game test.
6. Choose **Review hitbox**. Read the proposed base width and height before pressing **Fit to model**. The fields and sliders show the values saved in the behavior pack, before scaling. For the bundled Brisa at 15 blocks, the fitted values are **1.9375 × 1.3125**. At scale 11.428571… this gives an estimated **22.143 × 15 × 22.143** box in the world. The square base stays centered on the feet. An offset tail or ear may require a wide box. Parts below Y = 0 cannot fit underneath that base. Fitting leaves the geometry and its origin intact.
7. Drag a handle, use the keyboard arrows or enter precise numbers. Hold Shift for finer steps. Decimal points and commas are accepted. Use the opacity and outline controls for contrast. Undo restores the state before a drag. Restoring category defaults also resets scale.
8. Use **Review & save** to inspect the JSON changes. Export a project backup and a compiled add-on. Test the exported copy in the target game before distributing it.

## Inspect the model

- One block spans 16 model units. Texture resolution is independent. The target height, opening and configured box input fields always use blocks. The units selector changes the readouts and ruler.
- The graduation spacing adapts to zoom. The perspective ruler describes the camera target plane. In Top view the vertical ruler collapses, so use Front or Side for elevation. **Center camera** restores framing.
- **Pose and bones** distinguishes the complete rest model, the current preview pose and a sampled animation envelope. Select one bone to highlight its pivot and cubes. **Visible parts only** respects hidden ancestors. Above-ground and below-ground messages refer to the selected bounds. A raised limb is not necessarily a modelling error.
- **Point ruler** takes two taps in front XY, side ZY or top XZ on a plane through the origin. Optional snapping uses 1/16 of a block. This measures positions on that plane, without guessing depth from screen pixels.
- **Transparent PNG** renders the current view without controls, filenames, identifiers or interface text. Enable the references option for a scale diagram. Hidden geometry remains hidden. PNG capture does not edit the model.
- Unsupported meshes, missing bones, unsupported expressions, controller effects and sampling can make measurements approximate. Consult the viewer warning icon. Motion sampling covers 9–61 equally spaced poses of one clip including both endpoints. A peak between samples can escape detection. Timing, interpolation and movement variables use the existing local animation preview. Collision never follows the current limb pose.

## Values and version evidence

The [stable collision component](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_collision_box?view=minecraft-bedrock-stable) and [Preview reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_collision_box?view=minecraft-bedrock-experimental) document decimal width and height, each in the range −100,000,000 through 100,000,000. Bedrock treats negatives as zero. The visual editor requires positive extents for an editable box. Inspect unusual or intentionally degenerate values in code. Opening an entity does not rewrite its file.

The [scale component](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_scale?view=minecraft-bedrock-stable) describes a visual multiplier. The page provides no tested maximum and no guaranteed relationship to runtime collision. The editor checks that a positive value fits in a finite single-precision number, while retaining the input precision for serialization. Sizes below 0.01 and above 64 trigger a caution. These thresholds are advisory. Slider travel expands with the input. An empty or invalid edit blocks saving until corrected. Extremely large or tiny numbers can exceed practical rendering precision or game limits.

The rule set covers project targets starting at 1.20.80, with explicit entity formats through 1.26.70. A [1.20.80 zombie sample](https://github.com/Mojang/bedrock-samples/blob/v1.20.80.5/behavior_pack/entities/zombie.json) uses the same base box as the [1.26.70 zombie](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/behavior_pack/entities/zombie.json), 0.6 × 1.9. The [1.26.70 player](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/behavior_pack/entities/player.json) uses 0.6 × 1.8. The comparator displays these base references. Variants, poses, component groups and game states can change effective size. The public references do not establish individual runtime limits for every historical release.

### Calculations

The viewer transforms inflated cube corners through cube pivots and rotations, the bone hierarchy, pose and one visual scale factor. Bounds are measured independently of the camera. A model from −0.5 to 2 has height 2.5 and top elevation 2. Fit uses the **unscaled rest model**, taking twice the largest absolute X or Z coordinate for width and the highest Y for height. The wireframe and clearance check apply the entity scale once to those base dimensions. If an older project already contains oversized dimensions, review the proposed fit before saving. Opening the project leaves existing values intact.

### Bedrock movement box check

In a local flat world in Minecraft for Windows 26.71, a test copy of Brisa used the exported entity and resources with separate pack IDs and a measurement script for `@minecraft/server` 2.4.0. The probe doubled each [half-extent](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/aabb?view=minecraft-bedrock-stable#extent) from [Entity.getAABB()](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entity?view=minecraft-bedrock-stable#getaabb) to measure the full movement box.

At scale 11.428571…, the earlier fit saved 22.142857… × 15 as the base dimensions. Bedrock reported **253.061 × 171.429 × 253.061** blocks. This matches multiplying the base dimensions by scale again. The corrected fit above keeps the scale out of the saved dimensions. In a second run with the corrected export, Bedrock reported **22.143 × 15.000 × 22.143** blocks for a newly spawned Brisa. The probe measures movement bounds for this entity and client version. Check other game versions, component changes, projectile hits and navigation separately.

### Regression checks

From the checkout root, after preparing the assets and Playwright browser as described in the build instructions, run

```sh
node v3/entity-rules-test.cjs
node v3/entity-view-test.cjs
python v3/entity-measure-test.py app/assets app/assets --matrix
```

Replace the two asset directories with the Android APK and Windows portable ZIP to test packaged resources. The matrix creates, saves, reopens and exports six entities per profile using 0.125, 3.75, 4, 15, 64 and 65 for width, height and scale. The Brisa test checks repeated target height, two openings, undo, animation measurement, transparent export in the desktop profile, compiled values and project exchange. The independent `check_entity_dimensions.py` additionally imports a 16 × 1040 × 16 column and checks 1 × 65 × 1 at scale 1.

Playwright exercises the editor and compiler in fresh browser profiles. It does not install an APK, run WebView2, load a game world or certify live Bedrock collision. Record device and in-game observations separately.
