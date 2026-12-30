# Make your first guardian with Vigía

Start with an empty test project named **Vigia**. To experiment on an existing project, first choose **Save .brproject backup** so you can return to a known working copy.

## 1. Pick a guardian

Open **Create → Entity**. In **Behavior templates**, choose one of these cards.

| Card | When to use it | Project target |
| --- | --- | --- |
| **Vigía · Guardian** | A creature that targets zombies, fights and goes home. Minecraft handles movement and timing. Uses built-in goals without scripts. | Bedrock 1.21.130 or later |
| **Vigía · Script API** | A guard that sounds one alert, remembers a hidden target for three seconds and returns when the target leaves the post perimeter. You can customize its rules. | Bedrock 1.26.0 or later and stable `@minecraft/server` 2.4.0 or a compatible 2.x version |

Open **General** to check the name, identifier and summoning option. Return to **Behavior → Guided**.

![Guided settings for Vigía](../examples/vigia-guided.png)

Keep **Target family** at `zombie` and detection at 10 blocks. For a stronger guard, set **Attack damage** to 6. Use the undo arrow to restore the original 4. On the script card, open **Distances & timing**. Detection is measured from the guard. The 14-block perimeter is measured from the post where it started.

## 2. See how a decision works

Open **Nodes**. Each card is a state. An arrow tells you when the guard can switch states. Select an arrow to inspect the rule.

![Vigía states, labeled arrows and the selected rule](../examples/vigia-nodes.png)

The native guardian lets you inspect connections and adjust settings in Guided. With the script guardian, select the arrow from **Watch** to **Alert**. Try changing **Priority** from 10 to 7. Lower numbers win when two rules match. Open Guided and return to Nodes to check the edit.

On a phone, pinch to zoom and drag the divider to give the inspector more room. Tap **Connect** and then a destination to add a rule. Use **Fit** to bring the graph back into view.

![Behavior on a phone with the lower inspector](../examples/vigia-phone.png)

## 3. Try the script guardian

![Test with the creature, target and selected transition](../examples/vigia-test.png)

1. Open **Test**. Press **Step**. The guard watches while the zombie is hidden.
2. Turn on **Target visible**. Press **Step** to see Alert and one signal. Step again to see Chase.
3. Turn visibility off. Press **+1 s** twice, restore visibility and step again. The guard should resume pursuit with the signal count still at one.
4. Move the target slider past 14 blocks from the post. Step forward to see the return. Open **Decision history** and tap a decision to inspect its rule.

Test estimates movement on a line. Real walls, routes, timing and attacks depend on Minecraft. The native guardian has its own Bedrock goals and does not promise the script guardian’s alert or exact perimeter.

## 4. Save and play

Choose **Review & save**. Check each listed change. Use **Back** to revise the draft. If the script version proposes files or manifest changes, read them and tick the permission box only if you agree. Choose **Save files**, note the command shown, then **Done**. The gallery offers **Undo last save** for the most recent save. A later save replaces that recovery point.

Export the `.mcaddon` from Create or use Minecraft Live Sync. Activate both packs in a disposable world that allows commands and hostile mobs. Start with clear ground and use the exact identifier shown by the editor. For a fresh project with the identifier `vigia:vigia`, run these commands separately.

```text
/summon vigia:vigia ~ ~ ~
/summon minecraft:zombie ~8 ~ ~
```

Try the encounter again with a solid wall between them. Remove the wall, watch the response, then repeat with two guards in separate places. If your creature never appears, check the identifier, both active packs and Minecraft's content log. For more controls and test limits, see the [Behavior guide](AI-UI.md).

Superior Bridge · IMe, Hirxs and contributors
