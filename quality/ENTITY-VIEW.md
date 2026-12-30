# Entity Designer preview

The 3D view is local to the editor. It displays one Bedrock geometry, one texture and one skeletal animation at a time. Opening or manipulating the view does not write files to the project.

## Camera and scene controls

- Drag with one finger or the primary mouse button to orbit. Choose **3D view**, **Front**, **Side** or **Top** from the camera list. The three axis views use orthographic projection.
- Pinch, use the wheel or press the zoom buttons to change magnification. Slide two fingers together, hold Shift while dragging or enable **Pan** to move the model in the frame.
- Focus the canvas to use the arrow keys for rotation. Hold Shift to pan with the arrows. Use + and − to zoom, Home or 0 to reset and Space to play or pause.
- **Scene settings** controls the floor grid, light background, collision outline, 1.8 m player reference and bone pivots. The player is a height guide. The box is an outline using the base dimensions supplied by the inspector multiplied by the entity scale, as measured on Bedrock 26.71. Neither is a collision simulation.
- **Bones and parts** lists the bone hierarchy. Search by name and uncheck a parent to hide its whole branch. Hidden parts still contribute to the model dimensions.
- Choose an assigned animation to preview. Play, pause, restart, drag the time slider, toggle looping or choose a speed from 0.25× to 2×. Scrubbing pauses playback. Reduced-motion preferences suppress automatic playback.
- Open the amber warning icon when shown to inspect preview limitations for this model.

## What the view computes

The renderer projects model cubes directly into a Canvas 2D depth buffer. It supports parent transforms, cube and bone pivots, inflation, mirrored box UVs, individual face rectangles, negative UV sizes and quarter-turn UV rotations. The texture can be refreshed from a painted canvas without resetting the camera. The bounds calculation uses the full rest pose at 16 model units per block, multiplied by the visual scale.

Only local cube hierarchies are rendered. Meshes, runtime bindings, material effects, layered render controllers and animation controllers are outside the preview. Lighting and translucent overlaps are approximate. An unavailable texture produces solid faces. A model with no supported cubes has no computed bounds.

The animation reader interpolates position, rotation and scale, including separate incoming and outgoing keyframe values. Curved tracks use linear interpolation. If there is no explicit length, it uses the last keyframe or a four-second preview interval. A bounded arithmetic parser handles a subset of Molang, including degree-based trigonometry and selected queries. Walking distance advances at a simulated four blocks per second. Movement variables, ticks and entity state are estimates. Unsupported channel expressions fall back to neutral values. The view does not execute pack scripts, sounds, particles, blending or game events.

| Per-view limit | Behavior |
| --- | --- |
| 1,536 bones and 4,096 cubes | Additional geometry is skipped with a warning. |
| 16,384 keyframes | Further keys are skipped with a warning. |
| 2,048 pixels per texture edge | Larger input is reduced in the preview. Source pixels are unchanged. Import has separate file and image limits. |
| 8 million candidate pixels across face rectangles per draw | Excessive overlap can omit faces. Zoom out or hide parts. |
| 650,000 display pixels, or 220,000 above 1,000 cubes | Rendering resolution adapts to the surface and model complexity. |

Animation targets 30 updates per second. Hidden views release their display buffers, and closing the view disconnects observers and drops texture and model references.

## Verification

Run `node v3/entity-view-test.cjs` from the project root. It passed the hierarchy and cycle cases, pivot and scale checks, mirrored and rotated UVs, cutout pixels, depth ordering, interpolation, unsupported expression handling and geometry limits.

Additional local QA used headless Chromium in Microsoft Edge with no external requests. These checks used isolated surfaces, separate from application packaging.

- At 760 × 570 and a touch-emulated 310 × 245 viewport, Brisa rendered with 18 cubes and 10 bones. Front and perspective views, player and collision overlays, bone hiding, touch zoom and the texture repaint were checked. The test restored the original texture samples and verified that hiding the surface reduced the canvas to one pixel wide.
- Brisa's animation clock changed about 30 times per second during a short desktop run. This measures timeline updates on the test machine. It does not predict Android frame rates.
- A synthetic scene with 1,296 cubes rendered in both viewport sizes. The model limit test separately passed 4,200 input cubes and verified the 4,096-cube cutoff.
- Parsing 130 geometry entries from the local Mojang 1.26.70.3 sample archive yielded bounds for all 119 entries containing cubes, including three with unsupported features flagged. The other 11 entries contained no cubes. This was a geometry count and bounds check.
- The built-in golem walk and six iron-golem clips from the same sample archive changed pose at the sampled times under simulated queries. These tests did not verify Bedrock runtime behavior.
- Isolated inspector tests covered motion assignment and removal, sound and particle selection, the audio callback, egg color and name edits, valid and invalid PNGs, pending icon removal and the spawn egg switch. The three panels were visually reviewed at 360 px width.

No physical Android device or Minecraft runtime was used for these checks.

## Technical references

The [Bedrock geometry schema](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/schemasreference/schemas/minecraftschema_geometry_1.21.0?view=minecraft-bedrock-stable) describes pivots, rotation order, mirroring and face mapping. The [animation overview](https://learn.microsoft.com/en-us/minecraft/creator/documents/animations/animationsoverview) and [animation reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/animationsreference/generated/animationgettingstarted?view=minecraft-bedrock-stable) describe channels and keyframes. The [collision box component](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_collision_box?view=minecraft-bedrock-stable) documents width and height in blocks. The [Mojang animation examples](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/animations/iron_golem.animation.json) and [client entity definition](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/entity/iron_golem.entity.json) illustrate the movement variables used by the golem.
