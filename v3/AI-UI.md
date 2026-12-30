# Behavior in Entity Designer

Superior Bridge Beta 19 · IMe, Hirxs and contributors · GPL-3.0

## A first guardian

1. Open **Create → Entity**. Choose **Vigía** to start with Bedrock goals or the **Script API** guardian for the exact alert and return rules. In an existing creature, open **Behavior** and choose a template. Review overlapping basic behaviors before changing them.
2. In **Guided**, keep the family `zombie` and the range at 10 blocks. For the custom guardian, choose the sound to play on alert. Expand **Distances & timing** to adjust sight loss, attack reach, arrival tolerance and the perimeter. Detection uses distance to the creature. The perimeter uses distance to the post.
3. Open **Nodes** and tap the arrow from **Watch** to **Alert**. Smaller priority numbers run first. The initial card has a flag. A check marks your selection. Choose **Source state** to inspect actions when a state starts, while active and on exit.
4. Open **Test**. Press **Step** and turn on **Target visible**. Press **Step** to see Alert and a single sound in the decision history. The next step begins Chase. Hide the target for two seconds and show it again before the three-second timeout. The sound count should stay at one. Move the target past the perimeter or turn off **Target alive** and follow the return to the post.
5. Open a history entry or tap a transition to return to the responsible rule. An arrow and a target label identify the active card. **Reset** starts all simulated creatures from their own posts. Changing a rule resets the experiment.
6. Choose **Review & save**. Read the file changes. Custom rules require Bedrock 1.26.0 or later and stable `@minecraft/server` 2.4.0. Approve the script changes only after checking them. To reuse your creature, save a project template. **Guided → Change template** can copy its behavior into a different entity.
7. Test the exported add-on with both packs active in a disposable world. **Try in Minecraft** provides a summon command for a named, summonable entity. Use a second guardian and test a wall, target death, a blocked return, world reload and separate players.

## Editing without losing work

Guided, Nodes and Test share the same entity draft. Switching views leaves custom branches intact. Open the selected state's action or transition card in Nodes to edit it. Native templates have fixed topology. Switching to a native preset replaces custom rules after confirmation. Use **Undo** to restore the previous graph.

* On touch screens, tap **Connect** and then the destination. Use **+** on a card to make a connected state. Pinch to zoom and drag the background to pan. Drag the divider to resize the lower inspector. Tap a small card to inspect it up close.
* On desktop, drag a card, use the wheel to zoom and Shift-click for multiple selection. The canvas supports arrow keys, `+`, `-`, `0` to fit, `/` to search, Ctrl+D to duplicate and Delete to remove the selection. Use **Multi-select** on either platform. The divider also accepts arrow keys.
* **Group** moves related cards together. **Align** lines up selected cards. **Arrange** lays out the graph from the initial state. **Save view** remembers the current canvas position and zoom in the draft. Use **Fit** followed by **Save view** to restore automatic framing. These layout fields stay out of generated behavior.
* Use **Local memory** to add a number, text or yes/no value. **Write memory** changes it for the current creature. You can test it in a condition. A sound, particle, animation, event or memory write under **While active** runs once on entry.
* Conditions can require all or any matches. At the same priority, weights above one enable a weighted choice. With unit weights the first stable rule ID wins. Avoid immediate loops. Give recurring actions a wait or a new event.

## What Test can tell you

The graph uses the shared transition evaluator. Each step advances 0.1 seconds. The inspector shows the target, distances, timer, selected priority, condition failures, competing rules and recent decisions. Use **Second creature** to check independent targets, positions and clocks. Selecting another creature leaves the first one running. The ruler and existing model preview provide scale. Positions are estimates on one axis. The simulation never executes imported scripts, plays project events in Minecraft or computes pathfinding, block collisions, trading or vehicle controls. Bedrock determines the timing of its built-in goals. Validate those in game.

The highlighted decision preserves the distance at that event. The live readout tracks movement afterwards. The simulator supplies a sample owner and interacting player on every step. It also uses the test target as the attacker. **Apply damage** and **Interact** fire only when requested. Conditions or actions that reference those sample actors directly can therefore succeed earlier than in a world.

In the generated Script API behavior, an owner needs a valid tameable relationship. The attacker comes from a damage event with a damaging entity. The interacting player comes from a player interaction with this creature. An absent, disconnected or unloaded actor can make that lookup fail. Test the rule in Minecraft before and after its event, then again after one player disconnects.

## Regression and measurements

Install Python Playwright and set `CHROME` to a Chromium executable. Run the commands from the repository root.

```sh
python v3/ai-ui-test.py app/assets app/assets
python v3/ai-ui-test.py mobile.apk portable.zip --out build/qa19/ai-final
```

The test serves local assets in fresh browser profiles. It uses an English 1366×850 desktop viewport and a Spanish 390×808 touch viewport with rotation. It compares a Quick start project with a generated archive containing 500 additional BP entities. The fixture checks discovery of its last entity. The test exercises real controls, priority and condition edits, state duplication, undo and redo, camera framing, two actors, sight recovery and repeated panel teardown. **timings.json** records both measurements and the browser version. Gallery time includes creation or importing the archive. Opening time includes Playwright input and UI readiness. Inspector timings measure synchronous rule selection and forced layout. Heap figures are JavaScript bytes after garbage collection. Browser results exclude native WebView costs, device memory and game performance.

### Development measurements

One run with Chromium 159.0.4402.78 using Android source assets in both browser profiles produced these observations. Host load and automation scheduling affect each sample. Use the package run for release-specific measurements.

| Profile | Extra BP entities | Guided ms | Nodes ms | Median inspector ms | Nodes JS heap MiB | JS listeners after each of three exits |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Desktop | 0 | 192 | 86 | 4.4 | 30.1 | 591, 591, 591 |
| Touch | 0 | 194 | 85 | 4.0 | 29.8 | 560, 560, 560 |
| Desktop | 500 | 715 | 128 | 4.4 | 32.9 | 614, 614, 614 |
| Touch | 500 | 486 | 361 | 8.0 | 32.6 | 583, 583, 583 |

Each inspector sample includes all 15 transitions of the custom guardian. Extra actors increase the size of the project catalog. They do not increase the number of states in the selected graph. Listener counts are browser counters after leaving Test for General. These short checks cannot rule out leaks over a long session.
