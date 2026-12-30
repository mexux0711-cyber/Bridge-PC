# Superior Bridge for Windows · Beta 1 r12

**[Download the installer](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r12-setup.exe)** · **[Portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r12-portable.zip)**

**Pre-release** · Windows x64 · File version 0.1.0.12 · IMe and Hirxs

Use this revision with [Android Beta 19](https://github.com/mexux0711-cyber/Bridge-Movile/releases/tag/v2.7.54-beta19). Both Windows packages use [the r12 source](https://github.com/mexux0711-cyber/Bridge-PC/commit/58390a9e239d63ba823efdc81f998a46f92694fd). GitHub generates its automatic source archives from the original Beta 1 tag.

## Create a guardian

- Choose **Create → Entity → Vigía**. Choose the native guardian for a script-free example or the Script API version for one alert per acquisition, three seconds out of sight and a 14-block perimeter.
- Switch between Guided, Nodes and Test. Change sight, step through a decision and follow the winning rule. Simulation estimates movement. Test navigation, collisions and client effects in a disposable world.
- Try a protector, fleeing creature, interactive NPC, merchant, phased boss or mount. Read the version and script requirements before saving. Native templates target Bedrock 1.21.130 or later. Custom rules require Bedrock 1.26.0 or later and a stable compatible @minecraft/server 2.x dependency starting at 2.4.0.
- Take the editable project to Android Beta 19. Use the Library for portable copies, review dependencies and confirm any script changes. Use the game add-on for play.
- If another file still references a generated script or trade table, the editor stops and identifies the conflict. It checks for new references again before writing.
- Keep editing the author and license while a Library tag is being saved. The next save waits for the tag change.

[First guardian](https://github.com/mexux0711-cyber/Bridge-PC/blob/58390a9e239d63ba823efdc81f998a46f92694fd/v3/VIGIA.md) · [Editable examples and game packs](https://github.com/mexux0711-cyber/Bridge-PC/blob/58390a9e239d63ba823efdc81f998a46f92694fd/examples/VIGIA.md) · [Model and tests](https://github.com/mexux0711-cyber/Bridge-PC/blob/58390a9e239d63ba823efdc81f998a46f92694fd/v3/AI-MODEL.md)

## Testing and limits

The scripted guardian waited behind a wall, attacked once per second after the zombie came into view and returned within two blocks of its post on Bedrock Dedicated Server 1.26.71.1. Its model and texture appeared in Minecraft for Windows 26.71. The script steers on walkable ground and retries when blocked. Check complex routes, client effects, multiplayer, owner interactions, trading and rider controls in a separate test world.

## Install or update

Use Windows 10 or 11 x64 with .NET Framework 4.8 and the [Microsoft Edge WebView2 Evergreen Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). The installer and application have no Authenticode signature. Compare your download with its checksum below.

Back up your projects and Library separately, then close Superior Bridge. Run the installer under the same Windows account to update in place. For the portable edition, extract the complete ZIP into a new folder and launch `BridgePC.exe`.

## Downloads and checksums

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r12-setup.exe](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r12-setup.exe) | 17,249,280 | `e7410fc1ee31d878be7dd9040f5de40a93b1ca08673a8fa28eb0059a11d65dde` |
| [SuperiorBridge-0.1.0-beta.1-win-x64-r12-portable.zip](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r12-portable.zip) | 17,062,946 | `e49864ff9d7493237d1837838b5cd041194d2b83dd5f546e2d7d31507bc1df27` |

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath ".\SuperiorBridge-0.1.0-beta.1-win-x64-r12-setup.exe"
Get-FileHash -Algorithm SHA256 -LiteralPath ".\SuperiorBridge-0.1.0-beta.1-win-x64-r12-portable.zip"
```

## Optional Android diagnostics

[Download the checker (ZIP)](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-Android-Diagnostics.zip) · [Source and instructions](https://github.com/mexux0711-cyber/Bridge-PC/tree/bd8e6184788945dfe31ea5184812d67e999c571e/android-diagnostics)

`SuperiorBridge-Android-Diagnostics.zip` · 224,941 bytes

SHA-256 `46cede31af0ac7f3c943b7a1cf2d9e1521711720058dd0ca2ac32c6b965039e8`

The unchanged checker explains installation messages offline in English and Spanish. Its optional read-only device check requires ADB and the device owner's permission. It compares the installed app with Android Beta 15 (code 16). An installed Beta 19 (code 23) will correctly appear as a newer version.
