# UI Designer sample projects and exchange tests

The sample set includes five project backups for editing and the corresponding compiled add-ons for testing. Open a `.brproject` through Projects in Superior Bridge. Open the UI Designer in that project to inspect or edit the design. Use its matching `.mcaddon` for Minecraft. Each backup and its compiled add-on use the same pack UUIDs. For testing, use a separate copy of a world and activate the matching behavior and resource packs together.

[Download the example ZIP](https://github.com/mexux0711-cyber/Bridge-Movile/raw/refs/heads/main/examples/SuperiorBridge-UI-Designer-examples.zip). It also contains five `.sbui.json` templates. In **UI Designer → Import interface**, choose a template to start a copy in a new project. Enable scripts for Market and Settings. The templates include referenced starter PNGs. Use the complete project to retain unrelated files, manifest settings, existing HUD integration and exact pack identities. A world should use only one of the example HUD overlays at a time.

## What to try

| Project | Editor exercise | Check in Minecraft |
| --- | --- | --- |
| Studio A – Experience | Select the label and experience bar. Change screen sizes, sample XP and level, then play the fade. | Check placement, opacity, icon, bar fill and level after gaining XP. |
| Studio B – Market | Open Preview, inspect the two purchase graphs and spend the sample balance. Check that an unaffordable purchase is refused. | Set up a test balance, open the market and verify inventory and scoreboard deltas. |
| Studio C – Settings | Enable music, move the slider and change difficulty. The label follows volume. The toggle controls whether the slider is available. | Open the menu as two players. Change the inputs separately and reconnect to verify persistent values. |
| Studio D – Existing interface | Inspect an existing quest panel after a title and texture edit. Check the other controls, preserved comment and separate script. | Confirm the `Trail guide` title and gem icon on the HUD. |
| Studio E – Handoff | Open the backup returned from desktop. The caption ends in `· PC`. | Activate the returned pack and check for the revised label. |

Use a disposable test world with commands enabled for the following optional checks. Run the commands in player chat. In Studio B, create the `coins` objective only if it does not already exist. The commands below intentionally set a test score for the current player.

```text
/scoreboard objectives add coins dummy
/scoreboard players set @s coins 20
/scriptevent sb:market open
```

An apple costs five coins and bread costs eight. With 20 coins, buying an apple and bread should leave seven. A second bread purchase should be refused. Test with free inventory slots. Studio C can be opened with `/scriptevent sb:settings open`. The example uses `open` as the [script event message](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/scriptevent?view=minecraft-bedrock-stable). The generated templates also bind the market to spyglass use and the settings menu to snowball use. Verify those item events in the target Bedrock client. The settings example stores custom add-on preferences. It leaves Minecraft's built-in audio and difficulty settings alone.

## Reproducing the exchange

Run from a repository root with Python Playwright and Chromium. Set `CHROME` to a local executable if needed. Supply an Android APK and Windows portable ZIP, or two prepared asset directories for development. Keep the output separate from user projects. Each run generates fresh sample UUIDs. Re-running into the same output directory replaces the sample files.

```sh
python v3/ui-exchange.py SuperiorBridge-beta16.apk ../Bridge-PC/build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r6-portable.zip --bundle
```

The harness opens three independent browser contexts offline for each direction. It serves the Android editor at its WebView origin in a touch-enabled phone viewport, then the Windows editor at its desktop test origin in a different language, then Android in a clean profile. The reverse trip starts and ends on Windows. The host save dialog is represented by a test adapter. File generation, project creation, storage, journal writes, backups, opening copies and production Dash compilation use the actual editor code.

The test calls the same scan, generate, plan and commit functions as the UI. It inspects the resulting archive members, checks the source hashes that link the designs to their pack files, and rejects a nonempty repeated save. Project D deliberately attempts a stale commit after an external edit and checks journal undo before the final save. In Project E the desktop editor changes the caption. Exactly the corresponding UI source and design record may change. The other projects must preserve every backup member byte-for-byte. Archive order and ZIP timestamps can differ.

The output folder defaults to `build/ui16/demos`. Use `--bundle` to build `SuperiorBridge-UI-Designer-examples.zip` in that folder. This option extracts the design documents and referenced starter PNGs from the five verified project fixtures. The file `exchange.json` records the tested browser, input package hashes when applicable, and the SHA-256 and size of all ten outputs. The report keeps `deviceVerified` and `runtimeVerified` false. This test does not launch a native WebView, grant storage permissions, invoke a physical Android picker or run a Minecraft server. The in-game checks above remain necessary.

## Verified editor results

On December 29, 2026 the signed Android Beta 16 APK and the Windows r6 portable ZIP completed both trips under Edge 159.0.4402.78. The test created, backed up, reopened and compiled all five projects in six isolated profiles across the two trips. It verified a rejected stale write, a successful journal restore, the intended edit on the middle platform, and identical compiled member bytes after the return. The distributed files come from the Android → Windows → Android trip. See the [input and output hashes](https://github.com/mexux0711-cyber/Bridge-Movile/blob/main/evidence/ui16/exchange.json).

| Project | Planned paths on first save | Backup members | Compiled members |
| --- | ---: | ---: | ---: |
| A | 6 | 16 | 13 |
| B | 3 | 13 | 10 |
| C | 4 | 13 | 10 |
| D | 3 | 17 | 14 |
| E | 6 | 16 | 13 |
