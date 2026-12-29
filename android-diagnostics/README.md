# Superior Bridge • Android installation diagnostics

This optional Windows tool explains 58 Android installer codes in English and Spanish. With the owner's permission it can also read a limited device report. The Windows editor works independently and has no ADB requirement. The compatibility reference is Android Beta 15, package `app.ime.bridgemobile`, version code 16, minimum API 26.

**Start with the exact message.** “App not installed” alone cannot establish the cause. Preserve projects, settings and security protections. If you only have a phone, use the [Superior Bridge Android support documentation](https://github.com/mexux0711-cyber/Bridge-Movile#readme).

## Use the portable tool

1. Extract the ZIP from a trusted Superior Bridge build. Open **SuperiorBridge-Android-Diagnostics.exe** on Windows 10 or 11 with .NET Framework 4.8. Use **Español** to switch languages.
2. Paste an installer code such as `INSTALL_FAILED_UPDATE_INCOMPATIBLE`, or select one in the list. Choose **Explain code**. This works offline without a device. Paste only the code to protect personal information. If Android displays `Requested internal only, but not enough space` without a code, paste just that phrase.
3. For an optional device check, obtain the owner's authorization. Use a trusted computer and Google's [Android SDK Platform Tools](https://developer.android.com/tools/releases/platform-tools). Connect just that phone. The owner must allow [USB debugging and the computer's RSA prompt](https://developer.android.com/tools/adb#Enabling) on the device. Stop if device policy blocks debugging or the key is unfamiliar.
4. Confirm permission in the tool. By default it skips system logs. Right after a failed installation, the owner can also authorize a short installer log check. Select **Choose adb.exe and check**, then choose the official `platform-tools\adb.exe`. Run only a trusted copy.
5. Read the report. **Copy report** puts the filtered result on the clipboard. Review it before sharing. Disconnect the phone and review USB debugging authorization when finished.

## Understand the results

| Field | How to use it |
| --- | --- |
| Android API | Beta 15 requires 26 or higher. Meeting this minimum cannot guarantee installation. |
| ABI and page size | Compare the phone's capabilities with the APK. Superior Bridge uses one universal APK. Check the file and checksum before attributing an ABI error to this build. |
| Free space | Estimated free space on the data volume. Android may reserve space and require additional room during installation. |
| Version and profiles | A higher installed code makes Beta 15 a downgrade. An inactive profile or archived copy may retain the package after it disappears from the current profile. Ask the owner or administrator to inspect it. |
| `app.ime.bridgemobile.deploy` | The same package owning this authority is expected during an update. A different owner is a possible conflict. Verify the exact authority in the installer failure before taking action. |
| WebView | The system may list a provider even if the editor cannot start. Check for official updates separately. |
| Recent code | A matching log line can come from an earlier attempt. Confirm the timing and APK. No match leaves the cause open. |

The tool cannot verify a signing certificate, diagnose every policy decision, inspect a hidden profile reliably or prove a Samsung Galaxy A17 5G installation succeeded. Unknown values are intentional where an OEM format or permission limits visibility. If the cause remains unclear, record the exact installer message, APK filename, checksum and system version for support. Avoid sharing raw logs, serials or account details.

## Command line

In PowerShell, an offline explanation and an authorized report look like this. Replace the example path and serial. Only the second command contacts ADB.

```powershell
.\AndroidCheck.exe --es --code INSTALL_FAILED_CONFLICTING_PROVIDER
.\AndroidCheck.exe --adb 'C:\Android\platform-tools\adb.exe' --serial 'emulator-5554' --owner-approved
```

Use `--recent` only with explicit permission to check recent system logs. Use `--es` for Spanish. The command line requires an exact device serial and the consent flag for queries. Use `adb devices -l` locally to identify the correct target. Protect terminal history containing a real serial. The GUI requires exactly one listed device. Both interfaces require a current transport ID and a device in the authorized online state.

Exit 0 means the explanation completed or the report obtained the Android API level. Exit 2 indicates missing or invalid arguments, path or consent. Exit 3 indicates a target or transport problem. Partial reports are possible. **No result asserts that installation succeeded.**

## Privacy and limits

The checker uses a local ADB client, which can start its server on the computer. It never installs packages, removes apps, changes settings, clears logs or reads project files. It queries supported ABIs, Android API level, page size, free space, active user number, package details, provider registrations and WebView status. Provider listings can contain unrelated identifiers. The tool processes command output in memory, discards raw text and only reports selected fields, aggregate counts and recognized codes. It omits serials, profile IDs, account names, package paths and unrelated package names. No report is uploaded or automatically saved.

The optional [logcat](https://developer.android.com/tools/logcat) check reads up to 300 recent system entries filtered to PackageManager, PackageInstaller and PackageInstallerSession. Each accepted line must include both the exact app package ID and a recognized installer code. Other lines, including those about the development flavor, are ignored. A missing code does not rule out any particular cause.

## Build and test

From the Bridge-PC repository root on Windows run `.\android-diagnostics\Build.ps1` with PowerShell. The script uses the Windows .NET Framework compiler, builds the GUI and CLI, runs simulated ADB and WinForms checks, smoke-tests the CLI and packages only the two executables and this guide. The ZIP and SHA-256 appear under `build\android-diagnostics` and in the build log respectively. The fake executable remains isolated in the test subdirectory. These checks need neither a phone nor Google's binaries.

The optional cross-platform command line can also be built with the .NET 8 SDK.

```sh
dotnet build android-diagnostics/AndroidCheck.csproj -c Release -o /tmp/check
dotnet /tmp/check/AndroidCheck.dll --code INSTALL_FAILED_OLDER_SDK
```

Before changing the release reference, verify the package, authority, minimum SDK and version code against the signed release and update fixtures. The [Android package manager source](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/android/content/pm/PackageManager.java) defines installer codes. The [ADB manual](https://android.googlesource.com/platform/packages/modules/adb/+/refs/heads/main/docs/user/adb.1.md) describes transport targeting.

Superior Bridge by IMe and Hirxs. The separate checker uses the existing Superior Bridge branding.
