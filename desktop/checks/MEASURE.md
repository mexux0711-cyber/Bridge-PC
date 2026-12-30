# Windows stability measurements

This test uses the packaged assets of each Windows x64 portable ZIP and compiles a measurement harness with the matching desktop host source. The harness runs the real editor in WebView2 with offline resource interception, disposable profiles, simulated Minecraft paths and an off-screen 1320 × 820 client area. No existing editor profile is opened. The harness does not install either build.

## Three-run comparison of r7 and the first r8 candidate

The three r8 samples in this table used the candidate at `ced661968f08bbba807b3fafd2bc38c4b22b3d0f`, before the final Save As and dependency version fixes. The final package has a separate check below. To reproduce the comparison, use trusted archives from the corresponding revisions on the same Windows machine with Python 3.10+, Git, the .NET Framework x64 compiler and WebView2. The second command assumes a local copy of the first candidate ZIP in a dedicated folder.

```powershell
python desktop/checks/profile.py build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r7-portable.zip --revision 61b9be2fda2c595cfab1bf181162a51a648d8d75 --runs 3
python desktop/checks/profile.py archived/ced6619/SuperiorBridge-0.1.0-beta.1-win-x64-r8-portable.zip --revision ced661968f08bbba807b3fafd2bc38c4b22b3d0f --runs 3
```

Both sets used Windows 10 build 19045, an Intel Core i3-10100F, 8 GB RAM and Evergreen WebView2 159.0.4402.78. Each run used a new local project with 400 block definitions and 64 PNG textures. The test refreshes the project, snapshots files, runs diagnostics without Script API, compiles an export in memory, opens the interactive block preview, sends 20 rotations, reloads the document and verifies the last saved block. It samples once more after 1.5 seconds before closing.

All figures below are medians of three profiles per revision. Times measure each interval independently. Startup includes window creation through project manager readiness. The probe polls at 50 ms intervals. Memory is the sum of private bytes of the host and WebView2 processes observed at each checkpoint. CPU time sums process times sampled through the checkpoint and can exceed elapsed time. A process that exits between samples can be missed. System load, disk cache and antivirus scans are uncontrolled. These measurements do not isolate a single change or establish sustained-session memory usage.

| Stage | r7 ms | r8 ms | r7 KiB | r8 KiB | r7 CPU ms | r8 CPU ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Editor ready | 3,670 | 4,157 | 441,484 | 437,540 | 5,890 | 6,281 |
| One-second idle | 1,016 | 1,035 | 471,276 | 465,352 | 6,296 | 6,843 |
| Generate 400 blocks and 64 textures | 10,483 | 6,070 | 571,596 | 486,260 | 11,859 | 13,046 |
| Refresh | 6,002 | 12,692 | 577,000 | 578,216 | 23,140 | 25,046 |
| Index and diagnose | 862 | 943 | 583,520 | 582,168 | 24,156 | 26,031 |
| Compile | 10,613 | 8,531 | 613,188 | 573,304 | 36,437 | 38,578 |
| Open preview and send rotations | 357 | 414 | 679,968 | 641,408 | 36,968 | 39,328 |
| Reload to readiness | 1,191 | 1,105 | 598,208 | 602,936 | 40,750 | 42,843 |
| Select project and read last block | 170 | 136 | 636,764 | 639,912 | 40,953 | 43,062 |
| Settle after reload | 1,539 | 1,531 | 640,968 | 641,304 | 41,031 | 43,218 |

The median total wall time through the final checkpoint went from 35,371 to 37,807 ms. No tracked WebView2 process remained after closing in any of the six profiles. The probe waits up to five seconds.

Refresh had substantial variability. Individual times were 5,159 / 6,002 / 10,182 ms on r7 and 25,683 / 12,692 / 6,840 ms on r8. Median CPU consumed during this interval went from 11,437 to 12,000 ms. The refresh result needs follow-up under controlled system load before attributing a cause.

Portable archive SHA-256 values

- r7 `3a34bc259dd2f696a53544cba9fc855408a188563700c54043c9c7bafc23d7e4`
- First r8 candidate `de00e786da273ccbb89b61e171eff69b05382e487e4db385a88fe7c381f4d158`

## Final r8 verification

The final build at `591053a178c72a951480130a4fd07d1aca68ec05` includes the later Save As and dependency fixes. It passed a separate single-profile smoke run on the same machine. This run is excluded from the three-run comparison above. System load varied, so a single run cannot establish a performance trend.

```powershell
python desktop/checks/profile.py build/desktop/final-591053a/SuperiorBridge-0.1.0-beta.1-win-x64-r8-portable.zip --revision 591053a178c72a951480130a4fd07d1aca68ec05 --runs 1
```

| Final r8 checkpoint | Interval, ms | Private memory, KiB |
| --- | ---: | ---: |
| Editor ready | 4,983 | 415,928 |
| Generate 400 blocks and 64 textures | 14,006 | 459,008 |
| Refresh | 10,189 | 575,732 |
| Index and diagnose | 1,615 | 581,968 |
| Compile | 10,915 | 577,004 |
| Open preview and send rotations | 772 | 638,992 |
| Reload to readiness | 1,949 | 609,048 |
| Select project and read last block | 215 | 631,436 |
| Settle after reload | 1,650 | 635,236 |

Total elapsed time including the initial 1,065 ms idle interval was 47,359 ms. Sampled CPU time was 60,328 ms. No tracked WebView2 process remained after closing. All 246 ZIP entries passed the archive check and matched the unpacked build byte for byte. The setup test passed isolated installation, update, rollback and data preservation. Windows reported both executables as unsigned.

| Final artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| Portable ZIP | 16,810,434 | `4ddb5a379b94a336b474523ed1527872784a18738d3f9bbf5f9c315e3b9f6326` |
| Setup EXE | 16,997,888 | `b25dfe834b8acea1b06b882017d1a7c57787c922e62150e663b2be20779448bd` |

## Local binary writer

Run `node quality/write-queue.cjs path/to/main-eeb31a7b.js --measure` in separate processes against the extracted bundles. Omit `--measure` for the regression suite. Node v24.21.0 assembled and checked a 2 MiB virtual file in 16 sequential 128 KiB writes. Three alternating runs compared the original Windows r7 bundle with the corrected shared writer in the prepared Android editor.

| Measurement | Original | Corrected |
| --- | ---: | ---: |
| Median assembly time, ms | 1,781.98 | 2.51 |
| Median whole-process peak RSS, KiB | 266,644 | 38,356 |

The original converted byte arrays into lists of JavaScript numbers on every chunk and copied data outside typed-array views. The corrected writer uses the view's byte offset and length and grows a typed buffer as needed. This microbenchmark excludes IndexedDB, disk I/O, UI rendering and native runtime startup. Its speedup applies only to this loop.

The functional suite also exercises positioned writes, 65 chunks, retries after open, write and close failures, a failed abort, serial writes through file aliases and concurrent writes to separate BP and RP manifests. The WebView2 checks inject a cancelled chooser and an approved file path in a temporary folder. They exercise renderer recovery by invoking the retry handler and verifying the reloaded document. A real renderer crash, a power failure during a write and Minecraft import remain separate checks.

## Final ZIP comparison, 30 December

This additional series uses the source inputs for the review ZIPs. The executables themselves remain unsigned. Match the published r7 ZIP to `443d9db` and the final r8 ZIP to `591053a`. Run one disposable profile at a time in the order r7, r8, r8, r7, r7, r8. Browser tests and other work on this PC could overlap. These numbers describe this machine under load.

One r7 measurement process exited during post-close monitoring. The Windows event recorded an InvalidOperationException while looking up ProcessName on an already exited process in the test harness. The probe now handles this race. We repeated the incomplete profile after that change and retained the six complete profiles. All six reported zero tracked WebView2 processes after close. The monitor change is absent from production code.

| Stage | r7 ms | r8 ms | r7 private KiB | r8 private KiB | r7 cumulative CPU ms | r8 cumulative CPU ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| ready | 8,724 | 11,462 | 425,348 | 428,636 | 7,515 | 5,781 |
| idle | 1,042 | 1,027 | 472,880 | 405,036 | 8,296 | 6,484 |
| created | 7,129 | 7,282 | 571,644 | 488,436 | 15,781 | 11,796 |
| refreshed | 7,320 | 14,591 | 589,032 | 537,624 | 28,921 | 22,859 |
| indexed | 625 | 594 | 598,952 | 544,776 | 29,656 | 23,437 |
| compiled | 9,494 | 8,155 | 608,428 | 664,488 | 41,734 | 34,671 |
| preview | 363 | 357 | 674,716 | 730,352 | 42,265 | 35,296 |
| reloaded | 1,105 | 1,088 | 623,616 | 621,724 | 45,250 | 38,359 |
| reopen | 125 | 130 | 654,148 | 662,752 | 45,609 | 38,671 |
| settled | 1,573 | 1,527 | 654,416 | 653,140 | 45,875 | 38,968 |

Values are medians. The median overall elapsed time changed from 38,971 to 44,655 ms. Ready times were 9,842 / 7,086 / 8,724 ms for r7 and 12,028 / 11,462 / 4,904 ms for r8. Refresh took 5,561 / 7,823 / 7,320 ms for r7 and 12,119 / 30,520 / 14,591 ms for r8. The delay warrants follow-up. In this series r8 took longer at launch and refresh, compiled sooner and used more private memory during preview. It did not show an overall wall-time improvement.

These measurements use the final distribution and supersede the single r8 smoke run for comparisons. The earlier figures above preserve the first candidate's results.
