# Animate Brisa’s first head turn

Three keys make Brisa turn and look back in one second. Her ears follow because they’re attached to her head.

## Try the guided loop

1. Load [Brisa.brproject](../examples/Brisa.brproject) through **Create → Projects → Open .brproject backup**. Open **Create → Entity → Brisa → Animations**.
2. In **Start with**, choose **Make it look around**, then **Create animation**. Tap Brisa’s head in the preview or select `head` in **Bones**. Choose **Next**.
3. At **0 s**, choose **Set first key** to record the resting angle.
4. At **0.50 s**, drag the green **Y** ring or type **20** under **Rotate → Y**. Choose **Set 20°**. At **1 s**, choose **Loop** to copy the starting pose and play.
5. Choose **Use for idle → Review & save**. Check the new animation and the client entity’s idle reference. Choose **Save files**.

![Desktop editor with the head selected, Y at 10 degrees and the playhead at a quarter second](../examples/animation-desktop.png)

Pause at **0.25 s**. Y should read **10°**. Bedrock [interpolates between keys](https://learn.microsoft.com/en-us/minecraft/creator/documents/animations/animationsoverview?view=minecraft-bedrock-stable#key-frames). Drag the middle diamond to change when Brisa turns.

## Edit on a phone

![Phone layout with Brisa above the pose controls and timeline](../examples/animation-phone.png)

Tap **Bones** to find a part and **Pose** to edit it. Drag the timeline divider to resize it. Orbit by dragging the background, pinch to zoom and slide two fingers to pan.

| Goal | Control |
| --- | --- |
| Try a pose | Turn off **Auto key**. Choose **Save pose** or **Discard** before moving the cursor. |
| Adjust a bone | **Rotate** uses degrees, **Move** uses model units and **Scale** uses factors. Use **Fine** for small changes. |
| Retime several keys | Enable **Select multiple**, tap diamonds and drag a selected one. The frame grid snaps edits without resampling the clip. |
| Check a loop | **Loop** and playback speed affect the preview. **Loop in Minecraft** changes the saved clip. |

## Save, share and test

Try **Animations → Idle → Edit** in [the finished example](../examples/Brisa-Look.brproject). Keep **Independent copy** selected for shared clips. **Save unassigned** leaves actions unchanged. The entity gallery offers **Undo last save** or, after an interruption, **Recover save**.

Keep a separate `.brproject` backup. Choose **Export .mcaddon**, open it in Minecraft and enable both packs in a spare world. With cheats enabled, run `/summon brisa:brisa`. Watch the idle turn, walk away holding an apple, then put it away and watch Brisa settle.

The preview plays one clip. Minecraft evaluates [controller transitions](https://learn.microsoft.com/en-us/minecraft/creator/documents/animations/animationcontroller?view=minecraft-bedrock-stable), blending, custom clocks and effects. Edit numeric keys visually. For custom expressions or unsupported curves, use **Open code** when available. The preview supports up to 16,384 keys. Saving stops if the animation file exceeds 2 MiB.

## Recover closely spaced keys in Android Beta 20.1 and Windows r15

In Beta 20 and Windows r14, stepping to 1 second could leave the cursor at `0.99999999999991`. Editing there could add a second key beside `1`. The update preserves both values so you can decide which keys to keep.

1. Save a **.brproject backup**. Open the affected animation and pause playback. Select the bone and channel, for example **head → Rotate**. Enter **1** in the seconds field or tap the overlapping diamonds.
2. Open **Pose → Nearby keys · choose one to edit** when the diamonds share a screen position. Inspect each timestamp and value. Use **Previous key** and **Next key** to step between distinct times. If a diamond has separate **Before** and **After** values, check both sides before editing.
3. To keep both, select the exact entry and edit only the desired axis. To keep just one, copy the desired pose to the intended time if necessary, then select the unwanted key alone and choose **Delete**. For example, if Y is 30° just before 1 s and 20° at 1 s, set Y to 30° on the exact 1 s key before deleting the earlier one. Check that the other axes should stay as they are.
4. When moving or pasting onto occupied times, compare the old and proposed values. Cancel to leave the tracks unchanged or confirm replacement. **Undo** reverses a confirmed group move in one step. Check the file differences in **Review & save**, then reopen the saved clip and inspect the result.

If two labels such as `0.5` and `0.50` resolve to exactly the same number on the same track, that track stays protected. Keep your backup and use **Open code** on the project file to review those entries. Editing a supported key keeps its original time label, including `0.80` or `1.00`.

### Step through frames without changing imported timing

Choose a frame rate. **+1f** and **−1f** or the right and left arrow keys step from the current time, preserving an off-grid start. At 30 fps, 30 steps from 0 s reach exactly 1 s. Changing the grid leaves the file untouched. A jump, selection, playback, grid change, completed move, clip change or undo starts a fresh sequence. At either end you can reverse immediately.

### When rotation or assignment is unavailable

- For a bone with `relative_to.rotation` set to `entity`, **Rotate** is protected even before the first key. Edit rotation in code. Compatible **Move** and **Scale** tracks remain editable. An isolated preview can only approximate the relative rotation.
- If **Idle** already uses a clip, assigning it to **Custom overlay** can activate it twice while the entity is alive and resting. The selector keeps the previous choice. Select another clip or choose **Save unassigned** in the animation editor. A clip can still serve different entities or mutually exclusive controller states.
- For an uncertain external trigger, review the client entity’s `animations`, `scripts.animate` and the referenced resource pack controller in code before assigning. Existing backups remain intact. The editor checks references. Test the final motion in a Bedrock client.

<details>
<summary>Run the regression checks</summary>

Run from the repository root with Node.js, Python and Playwright. Set `CHROME` to Chromium or Edge and substitute your APK and ZIP paths. Browser profiles simulate Android file selection and delivery.

```sh
node v3/entity-view-test.cjs
node v3/animation-keys-test.mjs
node v3/entity-clip-test.mjs
python v3/animation-viewport.py mobile.apk portable.zip
python v3/animation-browser.py mobile.apk portable.zip --interactions
python v3/animation-browser.py mobile.apk portable.zip
python -B -X utf8 v3/animation-maintenance.py mobile.apk portable.zip
python -B -X utf8 check_animation_20_1.py mobile.apk portable.zip
```

To reproduce the original issues, run `python -B -X utf8 check_animation_20_1.py beta20.apk r14-portable.zip --baseline` with the original packages. Omit `--baseline` when checking candidates so any remaining gap fails the run. The maintenance checks also exercise close-key selection, cancellation, unassigned saves, JSONC preservation and compiled client/controller references. These Chromium checks do not verify native pickers, hardware or in-game rendering.

</details>
