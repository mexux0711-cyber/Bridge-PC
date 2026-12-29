# Android checker verification

The standalone checker is optional. Neither the Windows installer nor the editor starts ADB, installs APKs or depends on the checker. Windows packages here are unsigned. Use a verified source and keep Windows security controls enabled.

- The local .NET Framework build passed 197 checks covering 58 installer codes, translation, privacy, authorization, simulated ADB responses and both WinForms layouts. The [Windows and Linux workflow](https://github.com/mexux0711-cyber/Bridge-PC/actions/runs/52618473124) built the portable tool and checked the CLI. Test fixtures stay out of the ZIP.
- The [.NET CLI on an isolated API 37 AVD](https://github.com/mexux0711-cyber/Bridge-Movile/actions/runs/52621245331/job/162836187600) reported a matching version, installation in the active profile and the expected deployment authority owner with the production and development packages installed concurrently. This used the same CLI source as the Windows checker, built for .NET 8 on Linux. No retail handset was queried.
- A generic “App not installed” message does not identify the failure. The Samsung Galaxy A17 5G report is unresolved. [English phone guide](https://github.com/mexux0711-cyber/Bridge-Movile/blob/4f70b25591025670d3d58170ba5144912f2a071e/installation/PHONE.md) · [Guía para teléfono](https://github.com/mexux0711-cyber/Bridge-Movile/blob/4f70b25591025670d3d58170ba5144912f2a071e/installation/PHONE.es.md)

The review workflow retains an independently built ZIP as a temporary Actions artifact. Match its checksum to the same job's build log. Local and CI builds can differ in PE and ZIP metadata. There is no change to the installed Windows editor or its published download.
