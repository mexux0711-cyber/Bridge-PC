# Ordered forms in Superior Bridge

IMe and hirxs maintain the same form adapter for Android and Windows. Use a Behavior Pack for forms. Use [JSON UI](UI-JSON.md) for resource-pack layouts and supported HUD changes. A form uses the client's ordered layout. Dragging an item changes the call order. Minecraft chooses spacing, placement and final appearance.

## Try a shop

1. In UI Designer choose **Interactive shop**. Select the apple and open **Nodes**. The event feeds a balance check with success and failure branches. Select a step to edit its price, item, success text or failure text. Both debit and balance use the same price. Update the visible caption too if it contains a price.
2. Preview with 4 coins and try the 5-coin apple. Expect the rejection message and no item. Set the simulated score to 5 and try again. Expect one apple and a zero balance. Simulated inventories and scores stay in the preview.
3. Review the script, entry import, dependencies and any proposed new module before saving. Deploy the Behavior Pack to a disposable test world. For a first test with cheats allowed, use the following commands as the player. Create the objective only if it does not exist. Substitute your actual interface ID shown in the inspector.

```mcfunction
/scoreboard objectives add coins dummy
/scoreboard players set @s coins 20
/scriptevent sb:shop open
```

The spyglass is an optional item-use trigger. Clear **Use item** to keep only the script event. A command issued from a server console without a player source does not select a viewer. The script never grants seed money, creates an objective or changes a pack UUID on its own.

The server reads the current player's score and uses the price and item in the generated Behavior Pack. A checkout requires a valid item count and an empty slot. It rejects rapid repeat deliveries for six ticks in that open form. The synchronous callback checks the balance, debits, then fills the selected slot. On a thrown write error it refunds only when the slot remains empty and the debit still matches. The sequence cannot provide crash-atomic transactions across separate game APIs. Test full inventory, insufficient funds, simultaneous players, rapid clicks, disconnects and a missing objective in Minecraft. Disabling a button is never a substitute for checking purchase requirements on the server.

## Try settings

Choose **Settings menu**. Switch off Music and watch Volume become unavailable. Change Volume and read the updated percentage. The three controls remember each player's choices in dynamic properties named `sb:<interface>.<control>`. Music and difficulty are example preferences for your addon. They do not alter client audio or world difficulty. Back up the world before changing persistent control IDs.

Deploy and use [the script event command](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/scriptevent?view=minecraft-bedrock-stable) `/scriptevent sb:settings open` or the snowball trigger. Change a value, close the screen and reopen it. Verify the value survives. Repeat with another player to check isolation. A copied form gets a new ID and a different settings namespace.

## Choose a version

| Stable server-ui | First target used by the designer | Capabilities exposed |
| --- | --- | --- |
| 2.0.0 | 1.21.90 | ActionFormData, MessageFormData and ModalFormData |
| 2.1.0 | 1.26.30 | CustomForm, MessageBox, live inputs, buttons, header, label, divider, spacer, close button and observables |
| 2.2.0 | 1.26.50 | CustomForm image with texture path and Resource Pack UUID |
| 2.3.0 | 1.26.60 | Input and text tooltips, button images and rich MessageBox buttons |
| 2.4.0 | 1.26.70 | Multi-button rows with up to three buttons and a third MessageBox choice |

The [official module page](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-ui/minecraft-server-ui?view=minecraft-bedrock-stable) distinguishes stable releases from upcoming releases. See the [DDUI introduction](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/intro-to-ddui?view=minecraft-bedrock-stable), [module changelog](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-ui/changelog?view=minecraft-bedrock-stable) and release notes for [26.30](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.30?view=minecraft-bedrock-stable), [26.50](https://www.minecraft.net/en-us/article/minecraft--bedrock-edition-26-50-changelog), [26.60](https://www.minecraft.net/en-us/article/minecraft--bedrock-edition-26-60-changelog) and [26.70](https://www.minecraft.net/en-us/article/minecraft--bedrock-edition-26-70-changelog). The generator checks the pinned [official declarations](../script-update/sources.json) for each supported signature in tests.

When starting a new settings, shop or confirmation template for 1.21.90 through 1.26.20, the designer chooses the corresponding traditional form. A modal applies values on submission. An action menu closes after a selection. Neither fallback provides live updates. Existing designs are never silently converted. Existing beta, prerelease and legacy dependencies require a separate compatibility review. The adapter does not change experiments, the project's target or its engine version.

## Events and data

* Use **Events** for the action and **Nodes** to inspect the path. **Condition** adds a real comparison before an action. Choose a score or current input, a comparison, a value and an optional failure message. A score condition fails closed when that objective or score is missing. Conditions on client-editable inputs are suitable for interactions. Privileged logic must still validate its own requirements.
* **Form events** can send a message, set action-bar text or play a sound. Opening is observed through `isShowing()` immediately after `show()`. Closing uses the resolved reason and excludes `UserBusy`. The preview models successful opens and closes. It does not simulate network timing or client refusal.
* A DDUI input uses a client-writable ObservableBoolean, ObservableNumber or ObservableString. Server-side bindings compute text, visibility or disabled state. A score binding refreshes once every 20 game ticks and after an action. A localized caption uses ObservableUIRawMessage with one substitution argument. Supply the matching translation key in the Resource Pack. The preview displays the argument, while the game resolves the translation.
* Each invocation has its own state. The script guards duplicate opens for the same form and player. Subscription handles and score refresh timers are released in a `finally` block. The exported `open(player)` can also be called by existing code in a writable game context.
* The action board reuses FlowModel and MobileFlowCanvas. Use the inspector for individual actions and the node panel for conditions. Checkout branch order is fixed to protect the balance check. The diagram supports positioning, zoom and navigation. It is not a general-purpose script interpreter. Function and sound previews record intent without issuing a command or playing game audio.

## Review scripts and imports

Generated files use `BP/scripts/<id>.js` by default. A project with only a TypeScript source for its declared entry selects TypeScript. Ensure the pack build transpiles it before deploying. The entry import resolves to emitted JavaScript. If no script module exists, review the proposed module, entry and dependencies. Conflicting paths, ambiguous entry sources and incompatible dependencies block the proposal. The designer never writes from the adapter. The project journal handles review, backups and commit.

A full-line comment or blank line added to a new generated form before its first save retains entry and manifest review when the executable source still matches a fresh generation in that session. Other manual or imported code can require a separate import from the script entry. Read the warning before saving.

The bundled TypeScript parser runs in a dedicated worker. It reads declarations, constructor aliases, chained calls, simple literal options and supported observables. Unchanged generated scripts reopen as editable designs only when regenerated content matches. Other scripts keep the original source. Recognized literal spans can be edited without reprinting unrelated code. Ambiguous constructors, shared literal spans, structural edits and unsupported expressions may require Code view. Imported callbacks are never evaluated in the designer. An external script imported as a copy remains independent of the project's entry. Inspect its contents and dependencies before explicitly linking it. Designer positions, imported source and history do not enter the generated layout.

## Reproduce the checks

* Run `node v3/ui-forms-test.cjs` with Node 22 or later. It covers templates, manifest proposals, fallback versions, localization, AST round trips, invalid inputs, session cleanup and generated checkout and settings code in a local API double.
* Run `node v3/ui-forms-types.cjs` with a local TypeScript 5 or 6 installation. Set `TSC_LIB` to its compiler module path if necessary. The test checks 96 generated JavaScript and TypeScript modules against both server 2.0.0 and 2.12.0. It skips checking declaration internals and implicit-any diagnostics in JavaScript. The 2.0.0 server pairing checks the minimum API surface, independent of when each UI module shipped.
* Run `python v3/ui-forms-browser.py` with Python Playwright and Chromium. Set `CHROME` to a local Chromium executable when needed. The test serves only the relevant modules over loopback, exercises a real worker and checks the action board at widths of 390 and 1280 pixels.

These checks do not certify in-game behavior. On a Bedrock client, verify item-use triggers, score and inventory transactions, player-specific persistence, screen focus, button indexing, translated captions, image loading, cancellation, touch and keyboard input. Review the Content Log after each deployment.
