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
```

</details>
