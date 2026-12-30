# Entity Designer resource packs

[The resource module](../app/assets/entity-resources.js) generates a client definition and a dedicated render controller. It adds animation controllers for selected motions and effect triggers. Only the project layer prepares writes. The generator uses the client 1.10.0, render controller 1.8.0 and animation controller 1.10.0 file formats independently of the target behavior version. These formats follow the [vanilla fox client](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/entity/fox.entity.json), [render controller](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/render_controllers/fox.render_controllers.json) and [motion controller](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/animation_controllers/fox.animation_controllers.json).

Brisa is an original quadruped with a 64 × 64 pixel atlas. The model, texture, idle cycle and diagonal walk cycle are generated locally. The atlas and model share a table of cuboid dimensions. No game images, models, sound recordings or animation clips are bundled by this module.

## How the links work

- The client uses the same namespaced ID as the behavior entity. Its model is a geometry identifier, its texture is an extensionless path inside the resource pack, and its spawn egg uses either two RGB colors or a key from the item atlas. An atlas key must already resolve to an image.
- Each extra skin adds one entry in the render controller's [texture array](https://learn.microsoft.com/en-us/minecraft/creator/documents/animations/animationrendercontroller). The behavior pack picks an integer with equal weights through [minecraft:entity_spawned](https://learn.microsoft.com/en-us/minecraft/creator/documents/entityevents?view=minecraft-bedrock-stable). Index zero is the original skin. Breeding and explicit spawn events may bypass this choice.
- Motions take priority in this order — death, hurt, attack, sit, swim, fly, run, walk and idle. The custom slot adds a separate pose while alive. Only configured motions compete. The [Molang conditions](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions?view=minecraft-bedrock-stable) count airborne jumps as flight and water contact as swimming. Running matches sprinting or motion above four blocks per second. Combat needs a behavior that reports [swing progress](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions/query_base_swing_duration?view=minecraft-bedrock-stable) or delayed attacks. Short states may cut off a long clip.
- [State entry](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/visualreference/actor_animation_controller.v1.10.0?view=minecraft-bedrock-stable) triggers a sound or particle independently of the chosen motion. Choose a one-shot emitter at spawn. Client reloads can replay it. Movement starts once per transition. The interaction uses a [client-synced property](https://learn.microsoft.com/en-us/minecraft/creator/documents/introductiontoentityproperties?view=minecraft-bedrock-stable) named `<namespace>:bridge_interaction`. Its two-second behavior timer must reset before the next activation.

## Editing existing clients

The project planner updates individual aliases and checks the saved JSONC before writing. Replacing a clip already assigned to a slot preserves the animation driver. Adding slots to the original golem converts its direct walk condition to an animation controller. Selecting extra skins on a client using the stock default renderer connects a dedicated render controller.

Use the code editor for custom render logic, custom animation drivers or existing behavior variants that conflict with the planned changes. The planner refuses to replace a controller definition used by another client or edited outside the generated data. Removing the final generated state machine leaves a reusable controller table in the file. Unrelated entries remain intact.

## Reproducing the static checks

Run the following commands from the repository root with Node.js.

~~~sh
node v3/entity-resources-test.cjs
node v3/entity-client-test.mjs
node v3/entity-test.cjs
~~~

The [geometry checks](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/visualreference/geometry.v1.16.0?view=minecraft-bedrock-stable) cover duplicate names, missing parents, cycles, vectors, cube dimensions, box UVs and individual faces including flipped UVs. The validator also checks the allowed [UV rotation angles](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/visualreference/geometry.v1.21.0?view=minecraft-bedrock-stable) if present. The project scan follows animation and render aliases, state transitions, texture paths, egg keys, sounds and particles. A locally missing resource may be provided by another active pack or by Minecraft.

The export comparison matches definitions by identifier, permits file regrouping and compiler additions, and reports one differing field per definition, giving priority to missing fields. It checks the presence of referenced local images. It cannot verify pixel contents, audio playback, every custom compiler transformation, exact Molang semantics, timing or rendering in the game. Check these in a disposable world with both packs enabled.
