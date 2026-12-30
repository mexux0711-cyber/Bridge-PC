# Superior Bridge installer

[Download the Windows x64 r13 installer](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r13-setup.exe) · [Checksums](../BLOCK-COMPONENTS-RELEASE.md) · [Release notes](https://github.com/mexux0711-cyber/Bridge-PC/releases/tag/v0.1.0-beta.1)

Back up your projects and close the editor before updating. Check the SHA-256 of the unsigned installer against the published value. If you prefer the [portable ZIP](https://github.com/mexux0711-cyber/Bridge-PC/releases/download/v0.1.0-beta.1/SuperiorBridge-0.1.0-beta.1-win-x64-r13-portable.zip), extract it into a new folder and open `BridgePC.exe`. Both editions share the same Windows profile.

## Build the installer

Build with `python desktop/build.py --package` from the project root. To package an existing clean distribution directly, run the following in Windows PowerShell 5.1 or PowerShell 7.

```powershell
.\desktop\installer\build-setup.ps1 -SourceDir .\build\desktop\BridgePC -OutputFile .\build\desktop\Setup.exe -Icon .\build\desktop\bridge.ico
.\desktop\installer\test-setup.ps1 -SetupFile .\build\desktop\Setup.exe
```

The builder uses the .NET Framework x64 C# compiler supplied with Windows. It adds `Uninstall.exe` to the distribution and embeds a compressed copy in Setup. Use a staging directory containing only release files. The SHA-256 check detects accidental payload changes. This build does not sign either executable.

## Installation

Setup checks for Windows 10 or 11 on x64, .NET Framework 4.8 and the [Evergreen WebView2 Runtime](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution#detect-if-a-webview2-runtime-is-already-installed). It reads the per-machine and per-user runtime version entries. It never downloads a runtime or asks for elevation.

- Run Setup normally for a confirmation screen in Spanish or English. It installs to `%LOCALAPPDATA%\Programs\BridgePC`, registers Superior Bridge under the current user's Installed apps and creates a Start menu shortcut. The desktop shortcut is optional.
- `--silent` performs a real installation for the current account. It skips the confirmation screen, keeps any existing desktop shortcut, and does not launch the editor. Close Superior Bridge before installing or updating.
- Use Installed apps or the installed `Uninstall.exe` to remove Superior Bridge. Windows locks running executables, so removal runs from a small temporary copy in `%TEMP%`. That copy can remain until normal temporary-file cleanup. It contains no editor assets or user data.

The installer records the SHA-256 digest of each installed file and shortcut, then records the digest of the inventory in the uninstall entry. Updates refuse to overwrite changed files or unrelated files at package paths. Uninstall keeps files that differ from the inventory and removes only empty directories. Both operations leave the separate `%LOCALAPPDATA%\BridgePC\WebView2` profile untouched. On a handled failure, Setup attempts to put original files back before returning an error. Keep regular project backups.

### Updating from Bridge PC

The r13 installer keeps the installation directory and uninstall key. It checks the previous inventory before replacing a matching Bridge PC shortcut with a Superior Bridge shortcut. Customized shortcuts stay untouched. A conflicting Start menu entry causes the update to roll back.

## Isolated checks

The test script runs Setup with `--test-install <absolute-directory-under-TEMP>` and `--test-uninstall <same-directory>`. Both are unattended. The app directory, two real test shortcuts and a registration receipt are confined to a disposable directory. The script tests reinstalling, rejecting a changed inventory, preserving edits and rolling back a shortcut conflict. It does not perform a real installation or edit the Windows uninstall registry.

Exit codes are 0 for success, 1 for an operation error, 2 for invalid arguments, 3 for user cancellation and 4 for a missing prerequisite. On an unsupported architecture, Windows may refuse to start the x64 installer before it can report a code.
