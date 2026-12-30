# UI Designer

[Five projects to try](UI-EXCHANGE.md) · [JSON UI](UI-JSON.md) · [Forms and actions](UI-FORMS.md) · [Canvas and performance](UI-CANVAS.md) · [Release checks](UI-RESULTS.md)

UI Designer in Superior Bridge Android Beta 16 and Windows Beta 1 r6 creates Minecraft Bedrock interfaces inside an existing project. IMe and Hirxs maintain this independent editor based on bridge. v2. Keep a `.brproject` backup before trying the beta.

## Your first design

1. Open **Create → UI Designer**. With no project open, enter a name and choose **Create project**. With a project open you can also press **Ctrl+Alt+U**. For a shop or settings, keep script support enabled.
2. Choose **Custom HUD** to put an icon and experience bar on screen. Select the caption and type a name. On a phone tap **Inspector** to open the properties drawer. Drag the badge, use the corners to change size and tap **Preview**. Open **Simulation** to move the experience slider. Press **Stop** to edit again.
3. Select **Save** and expand each proposed file. Check the panel, screen insertion, registration and textures. Select **Back up and save**. The editor writes only after confirmation. **Interfaces** returns to the gallery. Open the saved design under **Recent interfaces**.
4. Choose **Interactive shop** to try a purchase, or **Settings menu** to connect controls. Use **Preview** before deploying. The gallery, samples and local editing work without internet.
5. Use the **Menu → Live Sync** command or export a compiled add-on. Enable its packs on a separate test world. Inspect the Content Log and test the real game. For a project you want to edit elsewhere, transfer the whole `.brproject`.

The **Tutorials** button opens nine short exercises. Start from the gallery to get the corresponding example. Switching **Simple** and **Advanced** keeps the current design.

## Which starting point fits?

| Goal | Starting point | What to expect |
| --- | --- | --- |
| Persistent overlay or meter | Custom HUD, Energy bar, Score display | The meter uses experience. The number is the player's XP level. |
| Hearts | Health bar | References the game's HUD heart renderer. Verify it on the target client. |
| Text on screen | Quest tracker, Information panel, Notification | The quest example is a pinned label. The notification uses HUD title text. |
| Purchases | Interactive shop | The server checks a scoreboard and an inventory slot. Set up the objective in the test world. |
| Personal options | Settings menu | Linked inputs with per-player storage. |
| Choosing an action | Simple menu, Dialogue, Confirmation dialog, Interactive form | Start with choices, a message or a button. |
| Submit inputs together | Classic form | The player sends the form values on submission. |
| More complex inputs | Category menu, Player selection, Simple calculator | Try visibility rules, player choices and numeric bindings. |
| A new screen component | Custom interface | A blank resource-pack panel. Review where it will be mounted. |
| Inventory, title or pause screen | Edit existing interface | Open the relevant pack file. Native game screens may ignore resource-pack controls. |

## Make the shop your own

Choose **Interactive shop**, select the apple and open **Nodes**. The balance check feeds two branches. Select the condition or the debit to edit **Price**, and select the delivery step to set **Item** and **Amount**. Use an identifier such as `minecraft:apple`. Set the visible product name and price in **Text**. The caption is independent of the configured price. Edit the success and failure messages. Try four coins, then five. The first purchase should fail and the second should leave zero coins and one apple in the simulated inventory.

To add a product, add a **Button** and choose **Buy** under **Events**. Set the same objective as the balance label. The designer supplies the protected checkout sequence. For a condition based on a toggle, value or score choose **Condition** on the event board. A successful preview says nothing about the permissions of a Minecraft world.

On a disposable world, use the commands in the [shop guide](UI-FORMS.md#try-a-shop). Use the exact event ID shown in the inspector. An interface named `shop` opens with `/scriptevent sb:shop open` from the player's chat when commands are permitted. The downloadable Market example uses `sb:market`. **Settings** stores add-on preferences. It does not control Minecraft's own audio or difficulty.

## Edit precisely

- On a phone, drag with one finger, pinch to zoom and use two fingers to pan. Hold an element for its menu. Open **Layers** to select tiny elements. Use **Multiple** to extend selection. Rotate to use a side panel. The toolbar scrolls horizontally.
- On desktop, drag from the library, hold Shift for multiple selection, right-click for actions, wheel to zoom and hold Space to pan. Arrow keys nudge. Shift increases the step. Resize docks using the dividers. **View options** switches panel sides, full screen, grid, snapping, GUI scale and safe margins.
- Use **Ctrl+Z**, **Ctrl+Y**, **Ctrl+C**, **Ctrl+V**, **Ctrl+D**, **Delete** and **Ctrl+S**. Use **Escape** to leave a popup, preview or focused workspace. Text fields use their normal editing commands.
- In JSON UI, the two nine-point selectors connect a point in the parent to a point in the child. Keep position recalculates offsets when possible. Choose **Relative** to follow the parent size. Test more than one resolution. Hiding or locking a layer is editor state. **Visible** is exported.
- Choose an image and open **Textures**. Select an existing PNG, import one or draw a new one. **Crop** edits UV bounds and nine-slice guides. Use the scale preview to check corners. A flipbook needs a compatible image strip, frame region, count and step.
- Use **Bindings** on a HUD control to route a supported native value. On a form, pick a source, target property and operator. A visual slider can drive a live label on a CustomForm. JSON UI cannot directly read arbitrary script variables.
- Choose an animation on a supported JSON control, change its duration or add a step and use **Timeline** to play or scrub. A form uses ordered rows instead of free positioning.
- Select controls and choose **Create component**. Place instances from **My components**. To update defaults, save the revised selection under the same component name and review **Update instances**. Only eligible properties that still match their previous defaults are proposed.
- **Split** shows generated source beside the design. Restore incomplete typing with **Revert**. The main source editor remains available for complex files. **Diagnostics** helps locate a control. Check **Project Diagnostics** and **Content Log Analyzer** through the menu for pack and log context.

## Backups and sharing

**Resume draft** restores a local working copy when available. Every unsaved session has its own draft. If local storage is full, the editor offers Save, Cancel or an explicit discard before leaving. The browser's storage quota limits recovery after a forced shutdown. Save and back up before switching designs or devices. **Restore last save** uses the designer journal for the current project. If an external edit conflicts, reopen the current file and compare it before trying again.

Use **Export template** to create a `.sbui.json` with eligible referenced PNGs. Review scripts, references and the right to redistribute textures before sharing. The file is unencrypted. Keep external dependencies with the complete project. Importing a file creates a separate design. Handwritten script imports have a limited inspector and keep their original source. The community flow opens a proposal on GitHub. Review is manual. No automatic upload or execution occurs.

## Compatibility at a glance

| Feature | JSON UI | DDUI | Traditional form |
| --- | --- | --- | --- |
| Pack output | RP UI files and textures | BP JavaScript or TypeScript source | BP JavaScript or TypeScript source |
| Positioning | Parent anchors, offsets, size expressions | Ordered controls | Ordered controls |
| Dynamic display | Supported native HUD bindings | Observable values and callbacks | Submit or selection response |
| Animation | Selected native transitions and flipbooks | No timeline | No timeline |
| Logic | Native UI definitions | Guarded event actions and conditions | Actions on response |
| Import | JSONC-aware patches and preservation | TypeScript syntax tree and safe literals | Same syntax tree |
| Game versions | Depends on screen and client | server-ui 2.1 through 2.4 | server-ui 2.0 through 2.4 |

See [the version matrix](UI-FORMS.md#choose-a-version) before changing dependencies. The save comparison may propose changing an entry script or manifest. It never silently upgrades the project's target. Existing imported scripts may need a manual entry import.

## Architecture and boundaries

The lazy launcher loads a shared document model, the canvas, inspector and independent adapters. A document has a stable ID, kind, canonical pack path and ordered items with parent references. The authoring metadata is stored at `ui-designer/<id>.json` beside the packs. A SHA-256 digest binds it to its last saved source. A mismatch causes the editor to read the current source. Drafts, favorites and the private component library stay local. Use a project backup for the placed instances and a template file for sharing the design.

The designer saves through the existing write journal. Export and deployment use the Dash pipeline. UI metadata is excluded from the compiled add-on. The event panel reuses FlowModel and MobileFlowCanvas. Supported actions are generated from typed data. The worker parses script structure without invoking imported callbacks. Unknown code, factories, client renderers and complex inherited controls may be preserved or require source editing. Full game navigation and rendering require Minecraft.

[Microsoft's DDUI introduction](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/intro-to-ddui?view=minecraft-bedrock-stable) and the [CustomForm reference](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-ui/customform?view=minecraft-bedrock-stable) describe the form APIs. For JSON UI, compare [Mojang's samples](https://github.com/Mojang/bedrock-samples) with the [community JSON UI reference](https://wiki.bedrock.dev/json-ui/json-ui-documentation.html) and the target client. No third-party add-on framework or vanilla game asset is bundled with these examples.
