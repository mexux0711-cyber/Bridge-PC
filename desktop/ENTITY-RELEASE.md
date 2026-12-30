# Superior Bridge for Windows · Beta 1 r9

Windows x64 · IMe and Hirxs · Revision prepared for the existing Beta 1 pre-release

## Entity Designer

Start with **Create → Entity** or open a saved behavior or client entity from its file menu. Keyboard users can use **Ctrl+Alt+E** in a project. Pick from nine templates including the original golem. The center shows the model and its animation timeline. Use the left side for categories and the right side to inspect the selected properties.

- Import Bedrock geometry, PNG textures and animation files together. Check the selected geometry, texture dimensions, UVs, bones and hitbox. Paint on a separate skin and preview it.
- Configure native behaviors, item following, animation assignments, sounds, particles and a spawn egg. Review proposed file changes before saving. Keep your scripts, comments and advanced components in the project.
- Move a saved **.brproject** between Windows r9 and Android Beta 18. A **.mcaddon** contains the game files. Keep a project backup for visual editing.
- A dedicated viewport avoids inheriting the smaller workshop window. The desktop host checks for an active designer before workspace changes or imports.

[Visual guide to Brisa](../quality/ENTITY-DESIGNER.md) · [Preview features and limits](../quality/ENTITY-VIEW.md) · [Behavior compatibility](../quality/ENTITY-RULES.md)

New visual behaviors start at target 1.20.80. Complex expressions, external resources and custom controllers can require the code editor and a test in Minecraft. Check the **Increment Version** setting when switching devices. The export history stays on each device.

## Downloads for review

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| SuperiorBridge-0.1.0-beta.1-win-x64-r9-setup.exe | 17,097,728 | `c6c32fdf2d3ae708426fd666d0659886a3988d1620806b204953aa534a547424` |
| SuperiorBridge-0.1.0-beta.1-win-x64-r9-portable.zip | 16,910,729 | `d38c8554296d70ec8dcbc0c346ced8ed9f063a122df2866aa982e8e9252aa137` |

Both packages use the existing Windows identity. The setup and editor executables are unsigned. Verify the file digest before running. The setup updates an existing installation. Extract the entire portable ZIP to a separate folder for a portable copy. Microsoft Edge WebView2 is required.
