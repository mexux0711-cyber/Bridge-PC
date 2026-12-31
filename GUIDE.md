# Superior Bridge · Creator guide

## Before exporting

1. Save open tabs and press **Ctrl+Shift+M**. Check the project total even if you have filtered the list.
2. Open the first blocking error and inspect the indicated file and line. One script that fails during startup can prevent several components from registering.
3. Save your fix and check again. If you edit a file during review, start a fresh export. You can still save a `.brproject` backup while export is blocked.
4. If the review is incomplete, check the warnings before sharing. Test appearance and interaction in a separate Minecraft world.

[Compiler guide](quality/COMPILER-21.md) · [Test results and limits](quality/COMPILER-21-REVIEW.md)

## Give Brisa a head turn

1. Open [Brisa](examples/Brisa.brproject) from **Create → Projects → Open .brproject backup**. Choose **Create → Entity → Brisa → Animations**.
2. Under **Start with**, choose **Make it look around** and then **Create animation**. Pick the head, click **Next** and set the first key at 0 seconds.
3. Turn the green Y ring to 20° at half a second. Choose **Set 20°** and **Loop**. Check that the ears turn with the head and that Brisa returns to her resting pose.
4. Choose **Use for idle → Review & save → Save files**. Export a `.mcaddon` for Minecraft and a `.brproject` backup to continue editing in Android Beta 21.

[Illustrated walkthrough](v3/ANIMATION.md) · [Finished example](examples/Brisa-Look.brproject)

When duplicating onto an occupied key, compare both poses and choose whether to replace the destination key or cancel. If two diamonds overlap, back up the project and pause playback. In **Pose → Nearby keys**, compare the exact times and values before choosing a key. The editor keeps both until you decide what to change. [Review nearby keys](v3/ANIMATION.md#recover-closely-spaced-keys-in-android-beta-201-and-windows-r15)

In **Create → Block → On placement**, choose a fixed orientation, four directions or sixteen directions. Enable **Top or bottom half** separately. Try both heights in the preview. Sixteen directions require 1.26.40 or later for stable support. [Block placement guide](quality/PLACEMENT.md)

In [Project Diagnostics](quality/MAINTENANCE-20.2.md), review related placement repairs together before applying them. If you recreate a slab and the saved model has changed, cancel or create a separate copy to preserve your edits.

## Check a custom block action

1. Save a `.brproject` backup, then open **Custom components** in the block editor. Search for the exact component ID. A registration for items alone cannot handle block events.
2. If a block registration already exists, review the import that loads it. Otherwise, choose a placement or interaction event and enter a test message. Review the proposed script, imports and manifest before confirming changes.
3. Review the compiled behavior pack before delivery. If the block is missing, open **Project Diagnostics → My block is missing** and select the first affected stage. Test `/give` and `/setblock` separately using the block ID. Check the first relevant Content Log error.

[Custom block guide and examples](quality/CUSTOM-BLOCKS.md)

## Create a guardian

Choose **Create → Entity → Vigía**. The native version uses Bedrock goals. Choose the Script API version for a single alert, a three-second grace period after losing sight and an explicit return to the guard post. Review any script changes before saving.

In **Behavior → Guided**, set detection to 10 blocks from the guard. Open **Test**, place a zombie eight blocks away and switch visibility off and on. Step through each decision and follow the winning rule to **Nodes**. Save the `.brproject` for editing and try the `.mcaddon` in a new world. Use one variant per world because both use `vigia:vigia`.

[Illustrated walkthrough](v3/VIGIA.md) · [Examples](examples/VIGIA.md) · [Behavior controls](v3/AI-UI.md) · [Transfer a guardian](v3/AI-LIBRARY.md)

## Reuse and measure a creation

Open **Create → Library → Community → Brisa** offline and save her to **My library**. In a project with both packs and a different namespace, choose **Use an independent copy**. Review the proposed files and add the copy. Open the new entity in Entity Designer and choose **Measure**. Set a resting height of 15 blocks. Review the hitbox separately and compare the model and its box against two openings. Confirm actual movement in a separate Minecraft world.

Use `.brproject` for the editable project, `.brresource.json` for a single creation and `.brlibrary` for a separate library backup. [Library walkthrough](v3/LIBRARY.md) · [Measuring guide](v3/MEASURE.md).

## Import models, textures and animations

Use Explorer or drop multiple files in Entity Designer. Choose geometry, animation or PNG filters when importing individual resources. Try [importing a walking animation before its model](quality/IMPORTS.md#import-an-entity-in-any-order). You can switch sources, correct a selection and keep pending changes. Review the files before saving.

For version numbers, export checks and interrupted saves, see the [export and recovery guide](quality/STABILITY.md). Confirm imports in Minecraft. Export history and recovery drafts stay on each device.

## Create an entity

Open a project with both packs. Use **Create → Entity** or **Ctrl+Alt+E**. Follow [the Brisa guide](quality/ENTITY-DESIGNER.md) to choose a model, paint her texture, preview her walk and set an apple lure. Move the entire `.brproject` to Android to keep the editing data.

## Create a custom block

Start with [the block workshop](quality/BLOCKS.md). The walkthrough covers the first texture, a 3D preview, migration, shadow intensity, missing materials and the export review.

## UI Designer · Windows Beta 1 r17

[Windows installer](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-setup.exe) · [Portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r17-portable.zip) · [Five examples (ZIP)](https://github.com/mexux0711-cyber/Bridge-Movile/raw/refs/heads/main/examples/SuperiorBridge-UI-Designer-examples.zip) · [Windows checksums](desktop/COMPILER-21.md)

In **Create → UI Designer** choose **Custom HUD** or **Settings menu**. Select a control, open **Inspector**, make one change and choose **Preview**. Use **Save** to compare the files. Preview uses sample data. To keep the design editable across platforms, transfer a complete `.brproject` backup. [Step-by-step guide](quality/UI-DESIGNER.md) · [Test a shop](quality/UI-FORMS.md#try-a-shop).

## Testing a saved change in Minecraft

Choose **Projects → Link to Minecraft**. Start with a spare world and a backup. Confirm each UUID, review the compiled files, then enable an automatic mode if desired. [Read the Live Sync guide](quality/LIVE-SYNC.md) before updating an existing pack.

## Checking a project before export

Windows r17 and Android Beta 21 include the [same inspection tools](quality/GUIDE.md).

1. Save all open files and keep a separate `.brproject` backup. Export personal templates separately if you plan to move to another device.
2. Choose **Review → Project Diagnostics**. Open a result to review its file, location and suggested change. A compatibility warning means you should check the project against the target Minecraft version.
3. For a timer range in a 1.26.50 entity, compare `[2,5]` with `{"min":2,"max":5}`. A fixed number of seconds can stay as it is. Close affected tabs and approve only the changes you want. The next repair replaces the previous diagnostics undo point.
4. Check the saved project again. After testing the add-on in Minecraft, paste or import the log in **Content Log Analyzer**. A possible match needs confirmation. On Windows, **Ctrl+Shift+M** opens diagnostics and **Ctrl+Shift+L** opens the log analyzer.

See the [step-by-step guide](quality/GUIDE.md), [component migration notes](changes/BEDROCK.md) and [definition update guide](quality/UPDATES.md).

On Windows, see the [desktop quick start](README.md#first-project). You can open Create, Projects, Nodes and Review from the toolbar. The mobile instructions below cover Android Beta 21.

## Workshop guide

[Project home](README.md) · [Español](LEEME.md) · [Beta 21 release](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta21)

Build a Minecraft Bedrock add-on on Android. Start with a [gem that grants night vision](#your-first-ability), [draw its texture and craft it](#draw-a-gem-and-create-its-recipe), or [make a glowing block](#create-a-block-from-scratch). You can try all three without writing code.

[IMe](https://github.com/mexux0711-cyber) created this community adaptation of [bridge. v2.7.54](https://github.com/bridge-core/editor/tree/v2.7.54). The development team includes IMe and [hirxs](https://github.com/Hirxs). See the [GPL v3 license](LICENSE) and [third-party credits](NOTICE.md).

## Using this guide on your phone

These instructions use the English interface. Follow the arrows to tap controls in order.

| I want to… | Where to go |
| --- | --- |
| Follow Android’s language preferences or pick a language | [**Language** on the toolbar](#change-the-app-language) |
| Create an item, block, recipe or event | **Create** |
| Give players a choice, such as enabling an ability | [**Create → Add-on settings**](#add-on-settings) |
| Start from an example or share a creation | [**Create → Templates**](#template-library) |
| Connect steps or resume a draft | [**Create → Nodes**](#edit-events) |
| Switch projects or save a backup | [**Create → Projects**](#projects-and-backups) |
| Import scripts or fix files placed in `commands` | [**Projects** or **Review**](#import-and-repair-scripts) |
| Check a pack, look up an ID or update the catalog | [**Review**, **IDs** or **Data** in the workshop](#workshop-tools) |

## Install or update

You need Android 8 or later, an up-to-date Android System WebView and at least **3 GB of physical RAM**. We recommend 4 GB. Virtual memory does not count. Beta 18.1 was the last version targeting 2 GB. On a 2 GB device, export saved projects from recovery and check the backup on a supported device before changing the installation.

Download [`SuperiorBridge-2.7.54-beta21.apk`](https://github.com/mexux0711-cyber/Bridge-Movile/releases/download/v2.7.54-beta21/SuperiorBridge-2.7.54-beta21.apk) from the [Beta 21 release page](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta21) · [Android SHA-256](https://github.com/mexux0711-cyber/Bridge-Movile/blob/v2.7.54-beta21/installation/RELEASE.md).

**Already using Beta 9 through Beta 20.1?** Keep it installed. Save your files and events, then use **Create → Projects → Save .brproject backup** for each project. Choose a folder outside the app and [export private templates](#share-or-import-one-template) separately. Open the official APK and choose **Update**. Android requires the same app ID (`app.ime.bridgemobile`) and signing certificate. If Android refuses the update, keep the existing app and its data. After updating, reopen a project and check your events, templates and language preference.

**Coming from Beta 8?** That release has a different app ID and certificate. Keep both installations while you transfer your projects. Save each event in Beta 8, back up each project as above and export each private template as a separate `.brtemplate.json`. In Beta 21 use **Create → Projects → Open .brproject backup**, then import templates under **My templates**. Unsaved drafts and app preferences stay in the older installation.

Open Superior Bridge and tap **Create** in the top bar. The workshop uses the same light or dark theme as bridge. **Quick start** links a behavior pack and a resource pack, with events enabled by default. For advanced options, open **Projects → + New project**. New projects target Bedrock 1.26.70. Existing projects keep their target version.

<a id="editor-language"></a>

## Change the app language

On first launch, Superior Bridge reads Android’s language list in order. It selects the first supported language or English if none match. All language files ship with the APK, so you can switch offline.

1. **Save open files and finish any exports.** Restarting discards unsaved edits.
2. Tap **Language** in the top toolbar. On narrow screens, scroll the toolbar sideways. The same picker is available under **Create → Data → Change language**.
3. Select a language to keep using it even if your phone’s language changes. To follow Android again, select **Use system language**. The name beside it shows the detected language.
4. Tap **Apply and restart** to save your choice on this device, or **Cancel** to keep working without restarting.

| Languages | Where they appear |
| --- | --- |
| English, Spanish, Brazilian Portuguese, French, German, Russian, Simplified Chinese | Editor, Android toolbar, workshop and standalone text editor |
| Japanese, Korean, Traditional Chinese, Dutch | The bridge editor uses the selected language. The mobile tools and workshop use English. |

Your saved files, names, IDs, scripts and messages stay as written. For example, if you created a gem in another language, look for it under its original name in **My creations**. Extensions, community submissions and some compiler messages may also keep their original wording.

## Add-on settings

Give the world owner a switch that enables night vision when someone uses an item. Start with **Create → Quick start**, leave events enabled and open **Create → Add-on settings**. Existing projects can use the same steps. Save and close open manifest and language files before editing them in the workshop.

### Make an ability optional

1. Select **Behavior → Add control → Toggle**. Enter `Enable abilities` under **Display name**. The workshop suggests an **Internal ID** based on the project prefix. Keep that ID when changing the visible wording.
2. Turn on **Default value** and tap **Apply to draft**. Open **Preview** and try both positions. **Restore defaults** resets the simulation. The preview runs locally and leaves the draft unchanged.
3. Return to the list and [save the settings](#review-save-and-restore) before opening the node editor. A draft in this screen lasts for the current session only.
4. Open **Create → Nodes → Toggleable ability**. This example appears when the behavior pack has a saved toggle. Tap **Check setting**, select **Enable abilities**, choose **Yes** under **Is it enabled?** and tap **Done**. The **Yes** output leads to **Apply effect**. Leaving **No** empty ends the event with no effect.
5. Tap **Test**. In **Simulated settings**, turn the switch off and on. The trace should show zero actions when off and one when on. Return to the editor and tap **Review changes → Add to project**.
6. **Export .mcaddon**, activate both packs in a test world and use the gear beside the behavior pack to change the setting where supported. Throw a snowball to trigger **On using an item**. Try the disabled case first so an earlier effect does not mask the result.

### Choose and arrange controls

Each manifest can contain up to 50 controls, including labels. The [manifest reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/addonsreference/packmanifest?view=minecraft-bedrock-stable) still flags format 3 as Preview. Use the editor’s [version hints](changes/MANIFEST.md#reference-versions) to choose controls. Check the menu and gameplay in your target Bedrock build.

| Control | What to set |
| --- | --- |
| **Label** | A heading, divider or explanation. It has no value to read in nodes. |
| **Toggle** | An on or off default. |
| **Slider** | Minimum, maximum, positive step and a starting value in range. Decimal values are allowed. |
| **Dropdown** | Two to 20 options with distinct internal names. Pick one default. |
| **Multiple selection** | Two to 20 options. Check any number of defaults, including none. The editor targets 1.26.50+ for this control and 1.26.60+ for optional **Selection text**. |

Drag the dotted handle or tap it to **Move up** or **Move down**. Tap a row to edit, duplicate or delete it. Inside a list, use the arrows to reorder options. Confirm deletions and use **Undo** or **Redo** on the draft list.

The editor reads saved settings from the selected pack automatically. To copy controls from elsewhere, use **Import and restore → Import manifest.json**. Pick a JSON manifest or settings array up to 1 MiB, review the list and tap **Add controls**. This appends entries to the draft and gives conflicting IDs new names. Check references before saving.

### Review, save and restore

- **Manifest 2**. Make a `.brproject` backup first. Tap **Review migration**. Add an author if needed, as some Preview builds require `metadata.authors`. Tap **View changes** and compare **Before** with **After**. Only **Migrate and save** converts the selected pack. Version arrays become strings such as `"1.0.0"`. The workshop keeps UUIDs, dependencies and unrelated properties. It does not turn on experiments.
- **Manifest 3**. Choose **Review changes**, inspect the proposed files and confirm **Save changes**. If **Update minimum version** appears, review which Minecraft versions would be excluded before checking it. Changes to the behavior and resource packs need separate saves.
- **Manual editing**. Open `manifest.json` in the tree or JSON editor. Suggestions follow `format_version`. In V3, try `settings` and select a control type before editing its options. The visual editor works with behavior and resource packs in versions 2 and 3. Keep V1 files in the regular editor. If the workshop cannot safely rewrite JSON with comments or duplicate keys, it stops for manual review.
- **Recovery**. Use **Undo this save** on the confirmation screen. A V2 migration also stores `bridge-mobile-BP-v2-backup.json` or `bridge-mobile-RP-v2-backup.json` at the project root. **Import and restore → Undo migration** previews restoration of the original manifest and affected language files. If a migrated file changed later, the workshop blocks restoration to protect those edits. Keep the backup and compare the files manually.

### Connect behavior pack settings to events

The world or server owner sets behavior pack values for the whole world. In **Guided** or **Nodes**, insert **Check setting** before an action. Pick a saved control to test a toggle, compare a number, match a dropdown option or check whether a multiple selection includes one option. **Get setting** copies a slider value or toggle (1 or 0) to a player variable for **Compare variable** and other events.

Generated events read [`world.getPackSettings()`](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/world?view=minecraft-bedrock-stable#getpacksettings) at activation and reuse that snapshot across waits. The normal workshop dependency is `@minecraft/server` 2.12.0. No per-tick polling is needed.

**When a setting changes · Beta APIs** uses the experimental [`packSettingChange` event](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/packsettingchangeafterevent?view=minecraft-bedrock-experimental). It provides a setting name and value without a player, so the generated actions run **once per connected player**. Saving this trigger requires a matching `2.13.0-beta` or `2.14.0-beta` server dependency and a game build supporting it. Enable Beta APIs yourself in a test world. On stable 2.12.0, choose a player trigger such as **On using an item**.

If a rename or deletion would break a saved workshop event or local draft, the review identifies the affected steps. Undo the change, add the replacement alongside the old control and save. Reassign each step in **Nodes**, save the events, then remove the old control. If you edited the manifest by hand, use **Review changes → Edit step** to repair a missing reference. Check hand-written scripts separately.

### Use resource pack settings with Molang

Each player can choose resource pack values independently. Open **Resources → Molang** in the settings editor and tap **Copy** beside the expression for your control. Use it in a compatible animation, model, particle or render controller. Replace the sample names with your own.

| Purpose | [Molang expression](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions?view=minecraft-bedrock-stable) |
| --- | --- |
| Test a toggle | `query.is_pack_setting_enabled('island:animations')` |
| Read a slider | `query.get_pack_setting('island:volume')` |
| Check a choice | `query.is_pack_setting_selected('island:quality', 'high')` |
| Check membership in a multiple selection | `query.is_pack_setting_selected('island:effects', 'sparks')` |

### Translate and reuse settings

**Add-on translations → Game language** edits the pack’s own text. Enter one line per translated label or option, tap **Apply to draft** for each language and choose **Preview** to switch languages. Review the proposed keys in `texts/<locale>.lang` and the locale list in `texts/languages.json` before saving. Changing Superior Bridge’s interface language leaves these files untouched.

**Templates** in the settings editor offers nine offline starting points covering graphics, animations, difficulty, spawn rate, abilities, sounds, accessibility, visual effects and individual mechanics. **Use template** adds controls to the draft. Connect their behavior separately using nodes or Molang. **Save as template** keeps controls and their text in **My templates**. Translation files stay with the project. When reusing an event template, select matching controls in its destination pack.

## Your first ability

Make a **Moon Gem** that grants 30 seconds of night vision when the player presses Sneak while holding it. Holding a different item ends the event without granting the effect.

1. Open **Create → Follow an example · Moon Gem** and tap **Create project**. If you already have a project open, use **Create → Quick start → Use an example**, choose a new name and tap **Create project**.
2. Customize the gem if you like. Tap **Review changes** and then **Add to project**. Tap **Copy command** to get the gem later in Minecraft.
3. Tap **Create ability for Moon Gem**. You will see three connected steps. **When** detects the button press, **Item in hand** checks for the gem and **Apply effect** gives the player night vision. To change the duration, tap the effect and confirm with **Done**.
4. Tap **Test**. Choose **Yes** to try the path that applies the effect. Tap **Yes · Change** and choose **No** to check the other path. Tap **Back to editor**.
5. Tap **Review changes → Add to project**. If scripts need to be enabled, check the proposed changes and tap **Enable and add event**.
6. Tap **Export .mcaddon** and choose where to save the download. Open it in Minecraft and activate both packs in a test world with cheats enabled. Paste the copied command into chat, select the gem in your hotbar and press Sneak.

**Already have an item?** Open **Create → Nodes → Night Vision**. The example uses the last item you saved in the workshop, or an amethyst shard if you have none. Tap **Item in hand**, find your item by name and tap **Done**.

## Template library

Open **Create → Templates**. You can browse before creating a project. Each card shows the minimum Bedrock version and required files. Open **Filters** to narrow the list by category, difficulty, minimum version or compatibility with your open project. The final review also checks the contents of your project files.

### Included templates

**Built-in** contains 14 creation examples and a separate [**Add-on settings**](#add-on-settings) collection with nine more. Try **Solar Ring** to paint a texture, **Night Lantern** to adjust light, **Travel Chest** to change ingredients or **Copper Watcher** to set a golem’s health.

For events, **Test** lets you simulate the steps before generating any files. Tap **Use template** to open a copy in the editor. If the name is taken, the workshop suggests a new one.

### Reuse an ability in another project

1. Save an item in your first project. Open **Templates → Ability with cooldown**, select the item and set **Cooldown in seconds** to `12`.
2. Tap **Test → Simulate player**, choose **Yes** and tap **Activate again**. Check the cooldown message. Tap **Wait 12 s and activate** to skip ahead 12 seconds and activate the ability.
3. Tap **Back to editor → Use template → Review changes → Add to project**. Choose **Save as template**, name the template, pick the settings you want to see when reusing it and tap **Save template**. You can also start from an existing creation under **My templates → Save as template**.
4. In a second project, add **Solar Ring** from the included templates. Open your saved ability under **My templates**. In **Item in hand**, select the ring by name. The workshop keeps the connections and action sequences.
5. Tap **Use template** and review your changes before adding the copy. The saved template and the original creation each stay intact.

You can save up to **100 private templates per device**. They are separate from projects and `.brproject` backups. Export them individually before clearing app data or switching phones. **Delete** asks for confirmation and removes only the selected copy.

### Share or import one template

Open a card in **My templates** and tap **Share template**. Supply the author and license when prompted. Tap **Review contents** and expand the full preview.

The file includes settings, text, credits, connections and any 16 × 16 artwork. The workshop replaces references to custom resources with generic names and leaves out drafts and other project resources. **Check your own text for private information before sharing.**

- To send a file yourself, tap **Export file**, choose a folder and share the resulting `.brtemplate.json`.
- To receive a file, open **My templates → Import template**, review the card and tap **Save to My templates**. Choose replacements for any missing resources when using the template.

The importer accepts workshop data files up to **96 KiB**. It rejects external scripts, file paths and invalid connections.

### Community gallery

**Community** starts with four examples by IMe. Try **Mining Streak**, **Sky Feather**, **Moon Jump** or **Sunflower Mosaic**.

- **Save copy** keeps the original in **My templates**. To save your own variation, apply the template to a creation, save it and choose **Save as template**. Original credits carry over.
- **Update gallery** checks the [public catalog](community.json) on GitHub. If the download or validation fails, the last available gallery stays usable. For an updated template you already saved, compare versions under **Review changes**. Saving the new version keeps your earlier copy.
- To propose a template, open **Share template → Review contents → Submit to the community**. Tap **Copy template**, then **Open submission on GitHub**. Paste the content and review it. Your proposal becomes public when you submit it on GitHub. A maintainer reviews submissions before adding them to the gallery.
- Use **Report or request removal** on a gallery card to flag a problem. Leave personal information out of public reports.

## Edit events

An event is a set of steps that runs when something happens in the game. Each step appears as a node on the canvas. **Guided** and **Nodes** edit the same event, so you can switch between the form and the canvas as you work.

- **Create → Event** opens a form with a sample welcome message.
- **Create → Nodes → New event** starts with a single node.
- Under **Nodes**, look in **My events** for saved events and **Drafts** for unfinished edits.

### Save your work

**Local draft** means the steps and connections are saved on this device, even after you close the app. Each project has its own drafts. Undo history lasts for the current session.

- Tap **Done** in each panel to apply your changes to the draft. If you press Back with pending edits, **Keep editing** takes you back to that panel. Closing the app before confirming can lose the text you just entered.
- To save to the project, tap **Review changes**, read **How the event works** and choose **Add to project** or **Save changes**. Only saved project changes appear in backups and exported add-ons.
- To remove a draft, tap **×** next to its name, then **Discard**. The saved card and project files remain intact.
- If you see **Unsaved**, the device may be out of space. Save the event to your project before closing. Before uninstalling or clearing app data, save every event, make a backup and check that the backup is outside the app’s folder.

### Use the node canvas

| Task | What to tap or drag |
| --- | --- |
| Change the trigger | Tap **When**, or use **When…** in Guided view. |
| Add a step | Tap **+** on a free output, find an action, condition or wait, then tap **Done**. |
| Insert a step | Open the previous node and tap **Insert** on the relevant output. |
| Connect nodes | Tap the first node’s output and the second node’s input, or drag the wire. Each output can connect to one destination. Multiple branches can lead to the same step. |
| Find a step | Tap the magnifying glass and enter a number, name or detail such as `night vision`. The canvas centers and highlights the step. |
| Connect distant steps | Tap an output, tap the magnifying glass and choose the destination from the list. You can also start from an input and pick an available output. |
| Duplicate an action | Tap the step and choose **Duplicate step**. The copy goes right after it. Duplicating a sequence call makes both steps use the same sequence. |
| Remove a connection | Tap a connected output and choose **Disconnect** or **Remove**. Another option is **Connections → End here**. |
| Move around | Drag the background to pan. Pinch to zoom. Drag a node to move it or tap **Arrange** to lay out the steps from top to bottom. |
| Fix a mistake | Use **Undo** or **Redo**. For a missing connection, tap **Review changes** and use the button by the warning to pick an output or add the missing step. |
| Inspect generated code | Tap **Review changes → View files**. If only node positions changed, the workshop can save the card without changing the code. |

Tap **Find** on the shortcut bar or press **Ctrl+F** to search. **Ctrl+Z** undoes and **Ctrl+Y** redoes. **Ctrl+S** confirms the current panel or opens the review screen. You still need to confirm the save.

### Test an event before exporting

**Test** walks through each step and adds up wait times instantly. Choose branches manually or use **Simulate player** to test repeated activations with cooldowns, variables or tags.

1. Open **Nodes → Ability with cooldown → Test → Simulate player**.
2. Choose **Yes** to indicate the player is holding the item. The first activation applies the effect.
3. Tap **Activate again**. The trace shows why the cooldown takes the **No** branch and displays a message.
4. Tap **Wait 30 s and activate**. Time advances instantly and the ability works again. Tap **Reset** for a fresh test.

The simulated player starts with zeroed variables, no tags and no active cooldowns. Changes last for that test only. The simulator runs locally without launching Minecraft or reading the player’s inventory. Export the add-on and try it in a world to check sounds, particles, effects and gameplay.

If you enter an unfamiliar ID manually, the workshop warns you before saving. Tap **Back to editing** or continue if the ID comes from another pack or a newer game version.

### Choose a template

Open **Create → Nodes** to find these six examples. A saved toggle in the behavior pack also unlocks [**Toggleable ability**](#make-an-ability-optional).

| Template | Default behavior |
| --- | --- |
| **Night Vision** | Press Sneak while holding the chosen item to gain night vision. |
| **Ability with cooldown** | Checks the held item and allows one activation per player every 30 seconds. Shows a message during the cooldown. |
| **Rescue** | Taking damage with six health points or fewer grants five seconds of regeneration. At higher health, the player sees a message. |
| **Mining reward** | Breaking stone grants five experience points. Save a custom block and tap **Create event when breaking** to use it instead. |
| **Hearts** | Press Sneak to spawn a heart particle three times, one second apart. |
| **Welcome** | Greets the player with a message and sound when joining the world. Respawning skips the greeting. |

### Choose triggers and conditions

An event can start when a player joins the world, breaks a block, presses Sneak, interacts with a block, hits a mob or player, takes damage or uses an item.

**On using an item** requires an actual use action, such as throwing a snowball. For a decorative gem, choose **On pressing Sneak** and check **Item in hand**.

A condition splits the path. **Yes** runs when the condition is true and **No** runs when it is false. Leave an output empty to end that path. **Block type** is available when breaking or interacting with a block. Interactions count the first valid activation, such as opening a chest.

You can also check health, nighttime, tags, whether the player is sneaking, a cooldown or a variable. **Change variable** lets you set, add, subtract or multiply a value. Each player starts at zero. To share a value between events in the same project, give both events the same prefix and variable name.

### Reuse and repeat actions

To give players a reward on more than one branch, open **Add a step** and tap **+ Create sequence**. Name it `Reward`, add **Give experience** and **Play sound**, then tap **Done**.

Choose `Reward` under **My sequences** on another branch of that event. Editing the sequence updates every use in the event. If you remove the last use, you can still retrieve the sequence from **My sequences** or delete it under **Add a step → Unused sequences**.

- **Wait** pauses the current path.
- **Cooldown** limits how often an ability can run. The timer starts on the **Yes** branch. Leaving the world cancels the player’s waits and resets their cooldowns.
- **Repeat** runs a group of steps several times. Connect those steps to the **Repeat** output and let that branch end on its own. Connect the step that should run afterward to **Then**. The editor rejects cycles and nested repeats.

### Event editor limits

| Feature | Limit |
| --- | --- |
| Event | One trigger, up to 40 connected nodes in total and at least one action |
| Sequences | Up to 8 per event, each with 1–8 actions and no waits or other sequence calls |
| Repeat | 2–10 iterations |
| Wait and cooldown | 1–60 seconds per wait, 1–3,600 seconds per cooldown |
| Effect | 1–600 seconds, levels 1–5 |
| Messages and experience | Up to 130 characters per message, 1–20 points per reward |
| Items | 1–64 items per action, up to 256 per activation |
| Complete path | Up to 400 steps and 10 minutes of accumulated waits per activation |

The workshop defaults to stable `@minecraft/server` 2.12.0 and also recognizes the [two beta versions listed above](#connect-behavior-pack-settings-to-events). Imported script projects need a supported dependency and a `.js` entry point directly inside the behavior pack’s `scripts` folder. For simple projects targeting 1.26.70, the workshop can enable scripts when saving the first event. Back up your project before editing generated files by hand. The workshop checks for manual changes before saving a card again.

## Draw a gem and create its recipe

If you like your gem’s current texture, open **Create → Recipe**, name your recipe, choose **Change result → Moon Gem** and skip to step 4.

1. Open your saved gem under **Create → My creations**. To start from scratch, use **Create → Follow an example · Moon Gem → Create project**.
2. Enable **Draw texture** and choose a design. Tap a color and drag your finger across the picture. **Fill** recolors a connected area of the same color. **Pick color** samples a pixel. Use **Undo** or **Redo** to correct a stroke.
3. Tap **Review changes**, then **Add to project** or **Save changes**. Choose **Create recipe for Moon Gem**. The example places an amethyst shard in the center and an iron ingot directly above, below, to the left and to the right.
4. Tap **Change ingredient** and search for a material by name. Tap a square to place it. Tap the same square again with the same material selected to remove it. Choose **Shaped** to require that arrangement, or **Shapeless** if only the ingredients and quantities matter.
5. Choose how many gems the recipe produces. Tap **Review changes → Add to project → Export .mcaddon**. Open the file in Minecraft, enable both packs in a new world and arrange the ingredients on a crafting table.

The drawing editor needs a resource pack and uses a **16 × 16** grid. **Import PNG** accepts square images up to 1,024 × 1,024 pixels and 4 MiB (shown as 4 MB), then resizes them to 16 × 16. Items can have transparent pixels. For blocks, start with a base texture, then select a face to override it. Opaque mode fills transparent pixels with the selected color. Choose alpha test for cutouts or blend for partial opacity. See [custom block materials](quality/BLOCKS.md).

## Create a block from scratch

1. Tap **Create → Quick start**. Name the project `Moon Valley`. The workshop suggests a prefix so Minecraft can distinguish your files. You can change it under **Project settings (optional)**. Leave events enabled if you want to add gameplay rules.
2. Tap **Create project** to create a linked behavior pack and resource pack. Choose **Block**.
3. Name it `Night Lantern` and set the light level to 12. Material previews approximate the colors you will see in Minecraft.
4. Tap **Review changes**. Expand **View files** to inspect the files, go back to adjust the block or tap **Add to project**. You can undo the save on the next screen before leaving the card.
5. Save any edits in bridge. Tap **Export .mcaddon**, choose a folder and open the resulting file in Minecraft. Enable both packs in a test world with cheats. Use the command shown when you saved the block. With the names and suggested prefix above, enter `/give @s moon_valley:night_lantern 1` in chat.

If you followed the [Spanish guide](LEEME.md#crea-un-bloque-desde-cero) and used `Valle lunar` and `Farol nocturno`, the command is `/give @s valle_lunar:farol_nocturno 1`.

Review the compiled files before exporting. For a previously installed pack, keep the UUIDs and advance pack and dependency versions together. The optional export counter applies to exported copies and stays on this device. Keep an editable `.brproject` backup alongside the playable `.mcaddon`.

## What you can create

| Workshop choice | Options |
| --- | --- |
| **Block** | Version-aware materials, individual faces, mining, light, states, permutations and a 3D preview. |
| **Item** | 12 appearances, enchantment glint, stack size and a custom texture. Uses format 1.21.90. |
| **Recipe** | 42 Minecraft materials plus workshop items and blocks in **My creations**. The output quantity respects the item’s stack limit. |
| **[Entity](quality/ENTITY-DESIGNER.md)** | Choose one of nine templates or edit an existing entity. |
| **Golem template** | A small creature with six material choices, adjustable health and speed, a spawn egg and a walking animation. It uses a custom model, vanilla textures and the `en_US` fallback language. Spawn it with the egg or a command. |
| **Event** | Send chat or action bar messages, grant experience or items, apply effects, play sounds, spawn particles, change variables and add or remove tags. |

Workshop templates require a target version of 1.21.130 or later. **My creations** lets you edit or duplicate the latest 100 saved cards per project. Save and close any open tabs for files you plan to update.

## Projects and backups

Superior Bridge saves projects in private app storage, separate from your browser. Save and close open tabs before switching projects under **Projects**. Choose distinct project names to keep two versions.

| Goal | What to use |
| --- | --- |
| Keep an editable project | **Save .brproject backup** includes saved files and skips the `builds` folder. Beta 3 backups contained files only. Beta 4 added up to 100 workshop cards with artwork. Beta 5 added nodes, their positions and sequences. |
| Restore a project | **Open .brproject backup** restores compatible cards when their main file still matches the generated version. Importing older projects skips global settings and extensions. |
| Play in Minecraft | **Export .mcaddon** bundles both packs and the generated scripts for the game. Keep the `.brproject` backup for editable cards and nodes. |
| Move a reusable template | Use [**Share template**](#share-or-import-one-template) to export a separate `.brtemplate.json` file. |

## Import and repair scripts

On Windows use **Projects** and **Review** directly from the toolbar. Android installation and file provider details below only apply to the mobile app.

Superior Bridge checks the path, source and project references without running the imported code. Ordinary JavaScript and TypeScript files belong in `BP/scripts/`, including helpers, calls to `runCommand()` and commands registered through the Minecraft Script API. Reserve `BP/commands/` for Dash commands. Installing the update leaves existing files in place.

### Import files or a folder

1. Open a project with a behavior pack. Save and close the tabs for files you might replace. Under **Create → Projects**, tap **Import scripts** for one or more `.js`, `.ts` or `.mcfunction` files. Use **Import folder** to keep nested modules together. Use project import for a complete pack or project.
2. In **Review destinations**, check each suggested path. For example, if `main.js` imports `./lib/math.js`, keep `lib/math.js` beside it in the same folder tree. Check missing modules before continuing. Change the category, **Choose a folder manually**, **Skip** an entry or **Cancel** the batch. For a single file opened from Android, **Open without importing** lets you inspect it separately.
3. Resolve name conflicts, including a `.ts` and a `.js` that would produce the same file. Identical copies are skipped. Review the list of existing files before checking **Confirm replacement**. Tap **Import files** to apply the plan. If you already chose a destination in the pack explorer, one file with no warnings, conflicts or replacements goes straight there.

**Script import limits** are 256 files, 2 MiB per file and 8 MiB per batch, including other files in a selected folder. Use UTF-8 for source files. Paths can contain up to 24 parts, including the file name.

### Repair a previous import

1. Save a [project backup](#projects-and-backups). Close the affected tabs, including the manifest if it might change. Tap **Create → Review → Review scripts**.
2. Select only the suggested moves you recognize. Compare the original and proposed paths, incoming and outgoing references, and any changes to the script entry in `manifest.json`. An unresolved or dynamic reference can block the move. Check the code before trying again.
3. Tap **Back up and apply** to confirm, or **Cancel** to leave the project unchanged. The app saves a local copy of the affected files before writing.

**Undo last operation** is available from the completion screen and **Create → Review**. Check the listed files and confirm. Each project keeps only its latest script import or repair for undo on this device. Later edits to affected files block restoration. If a write fails, the app tries to restore the originals. If **Retry restore** appears, check the files and retry before starting another import.

## Android tools

**Shortcuts** sends **Ctrl+S**, **Ctrl+Z**, **Ctrl+Y**, **Ctrl+F** and **Esc** to the active control. **Expand** hides the toolbar. Press Android’s Back button to bring it back. Use the Android file picker to open and save files. Transfers from the editor support up to 512 MiB, subject to available memory.

**File** opens a separate editor for one UTF-8 file up to 2 MiB. **Save** overwrites the selected file. **Save as** creates a copy. The editor saves a private draft when you pause typing and when the app moves to the background. Choose **Save as** after recovering a draft. **JSON** checks syntax and allows comments. Minecraft schema validation is outside this check.

## Workshop tools

- **Review** inspects saved project manifests, UUIDs, versions, references between packs and the script entry point. Tap a file to open it. This check covers a subset of Minecraft’s rules.
- **Review → Check compatibility** checks blocks, items and entities for newer formats, duplicate IDs within each category and unreadable files. It also flags some older block and item components. Check the file’s format version before acting on a warning. The check leaves your files unchanged.
- **IDs** searches by name across 3,448 entries in seven categories in the bundled catalog. An ID can appear in multiple categories. Tap an entry to copy it. Results reflect the installed catalog, regardless of your project’s target version.
- **Data → Check for updates** checks the latest stable release of `Mojang/bedrock-samples`. When available, the app downloads seven JSON files, validates their categories and stores the new ID catalog locally. Use **Restore built-in catalog** to switch back. This update downloads only lookup data. The base schemas and templates ship with the editor. Use [Bedrock definitions](quality/UPDATES.md) for signed component additions. The [community gallery](#community-gallery) has a separate update button.

### Advanced project setup for scripts

When creating a project in the advanced editor, enable **Behavior Pack**, choose 1.26.70 and leave experimental **GameTest** disabled. Enable **Stable Script API** to generate a JavaScript module, the `BP/scripts/main.js` entry point and dependencies on `@minecraft/server` 2.12.0 and `@minecraft/server-ui` 2.4.0. The older experimental workflow is separate. See [Script API autocomplete](script-update/SCRIPT-API.md) for the bundled versions.

## Compatibility and testing

Superior Bridge runs a local copy of the [bridge. editor](https://editor.bridge-core.app) in Android System WebView. The Android layer uses Java. The workshop uses JavaScript and the internal APIs of bridge. Some extensions and remote services require internet access. Browser tests exercise the editors and simulate the Android picker. Installing the update on a physical phone and running the exported packs in Minecraft still need device testing.

### Component suggestions in Beta 9

1. Open a block, item or entity JSON file from the behavior pack. Check `format_version` at the top. The editor uses the file's format even if the project targets another version.
2. In the tree, select **components**. In the JSON editor, request suggestions inside the braces of `components`. Try `minecraft:neighbor_change` on a 1.26.60 block, `minecraft:kinetic_weapon` on an item or `minecraft:can_stand_on_brittle_ice` on a 1.26.70 entity.
3. Open the component to see its fields. For example, the object form of `minecraft:destructible_by_mining` uses `seconds_to_destroy` before 1.26.70 and `base_time_to_destroy` in ticks starting with 1.26.70. One second is 20 ticks. Review values before changing formats.

On newer numeric formats, suggestions fall back to the most recent definitions. A version outside the selector may still trigger a format warning. The editor leaves your JSON unchanged. New properties and experiment requirements can differ in Minecraft. Check them in a test world. The ID catalog update does not change component schemas or the compiler.

Automated tests cover editing in Chromium and script generation. Gallery update tests use simulated network responses. Testing on a physical Android phone and in Minecraft is still pending.

The workshop uses the official references for [blocks](https://learn.microsoft.com/minecraft/creator/reference/content/blockreference/examples/blockcomponents/blockcomponentslist), [items](https://learn.microsoft.com/minecraft/creator/reference/content/itemreference/examples/itemcomponentlist), [entities](https://learn.microsoft.com/minecraft/creator/documents/introductiontoaddentity) and [events](https://learn.microsoft.com/minecraft/creator/scriptapi/minecraft/server/worldafterevents).

For instructions on building the app and running tests, see the [build guide](BUILD.md).
