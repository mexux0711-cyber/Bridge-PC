# Maintaining Minecraft definitions

[Package audit](AUDIT.md) · [Evidence and conflicts](EVIDENCE.md) · [Latest review](review/REVIEW.md) · [Source pins](review/sources.json)

Superior Bridge shares a versioned offline editor package. The audit reads what the apps actually load. The update job checks Mojang independently of bridge. v2. It can propose metadata changes without publishing app updates or signed definitions.

## Reproduce an audit

Use Python 3.10 or later and Node.js from the repository root. Start with the platform [build instructions](../BUILD.md) so `app/assets/packages.zip` is ready. No Python package installation is required for the audit.

```shell
python bedrock/audit.py scan
python -m unittest discover -s bedrock
node bedrock/check-candidate.cjs
python bedrock/audit.py report
python bedrock/audit.py report --offline
python bedrock/audit.py compare --package path/to/android.apk --peer path/to/windows-portable.zip
```

- `scan` checks the current package's schema references and critical component routes. Supply `--package` to inspect a built APK, portable ZIP or direct `packages.zip`. A missing or ambiguous nested package fails the scan.
- `compare` reads both artifacts and compares every unpacked package member, including schema JSON and declaration bytes. Archive compression and timestamps are immaterial. This comparison does not cover the native shell or code outside the package.
- `report` uses pinned numbered and Preview sources. It rewrites [AUDIT.md](AUDIT.md) and puts deeper path-level findings under the ignored `build/bedrock/findings.json`. Each component review row contains the path, rule, editor-only values and upstream-only values. Lists are capped at 20 examples per side. Each JSON literal is encoded consistently to distinguish numbers, strings and booleans.
- `report --offline` works after the pinned archives are cached in `build/bedrock`. Source archives are optional maintainer inputs. The apps do not need this cache. The scripts read ZIP entries in memory, avoid extraction and do not execute downloaded files. Do not commit the vanilla archives.
- Run `node beta9.cjs`, `python changes/test_routing.py`, `node changes/block-worker.cjs` and `node changes/manifest-worker.cjs` against each prepared editor. Recheck the final packages and relevant UI flows after changes to any editor dependency.

The material audit resolves both the editor wildcard map and Mojang's referenced material union. The normalized key `minecraft:material_instances/*/ambient_occlusion` follows the definition across renamed or versioned files. The scan checks base and permutation type sets, numeric limits, the default and boolean face dimming against the shared [version contract](../app/assets/bedrock-rules.js). The first mixed-format row includes an experimental branch. The worker tests distinguish disabled experiments from stable support.

## Check for official changes

```shell
python bedrock/probe.py
python bedrock/audit.py refresh
```

The probe compares both [Mojang samples](https://github.com/Mojang/bedrock-samples/releases) and [Mojang schemas](https://github.com/Mojang/bedrock-schemas/releases) by numbered release and Preview separately. `refresh` discovers fresh release metadata and compares it with the checked-in pins. The scheduled job uses `probe.py --prepare` to reuse the exact probe result. A changed upstream version must never rewrite a project's `format_version`.

The samples input is the text-only `min.zip` asset with the published SHA-256. The schemas input is a GitHub ZIP pinned to the release commit. Its commit comment and a deterministic digest of JSON schema and form paths and bytes are checked. New observations rely on GitHub HTTPS release metadata. These acquisition checks do not authenticate a runtime update. A maintainer must verify and sign approved app data separately.

The next changed release adds a `formRules` section to each changed channel in `diff.json`. The empty pointer represents the form itself. Nested paths use field IDs, so reordering fields alone produces no change. Inspect required experiments, introduction and deprecation versions, dependencies, restrictions, defaults and bounds. Schema comparisons preserve distinct JSON types, including `true` versus `1` and `false` versus `0`. Object defaults, conditional requirements and runtime constraint descriptions are included. Changes to prose already marked as experimental or restricted also produce a digest for manual review. A matching form with additional restrictions or conflicting version metadata excludes the addition from the automatic candidate. This review does not publish a release or modify any installed data.

1. Inspect [the machine-readable delta](review/diff.json). File listings cover metadata, schemas and forms. Rule differences include paths, field presence, reference changes, alternatives, defaults, numeric and array bounds, enumerations and required fields. Large values are represented by digests. A removed and an added field could be a rename. Review the relevant changelog before migrating values.
2. Compare numbered registries with their own embedded beta variants and the Preview channel. The tool flags possible graduations from beta-only entries and changes in description markers. Descriptive wording can be incomplete. Confirm gates against [Learn](https://learn.microsoft.com/en-us/minecraft/creator/) and the [game updates](https://www.minecraft.net/en-us/updates) for the exact release. Release-specific changelog URLs, when supplied by Mojang, are recorded in `sources.json`. This job tracks release metadata and cannot independently detect prose-only website edits.
3. Review Molang names and signatures, Script API versions, type/member signature changes and vanilla identifier deltas. Use actual versioned declarations for script checks. A changed module file alone cannot justify enabling an experimental API.
4. Inspect [candidate.json](review/candidate.json). It contains only proposed additions for a newer matching stable pair. Unknown constraints, external references, unsupported schema constructs, experiment signals and Preview-only changes are withheld. Numbered records can still be misleading. Verify every addition, version boundary and permutation restriction. The initial candidate is deliberately empty because the editor already targets the reviewed stable version.
5. Add focused positive and negative tests. For code-dependent corrections, update the central build rules and applicable generators instead of blindly replacing the package with upstream schemas. Preserve previous versions. Run the same tests on both generated applications.
6. Review the data in both repositories. A candidate is unsigned and has no runtime effect. Only send a reviewed, nonempty payload through the separate release-signing procedure. Ensure the revision exceeds the last distributed revision. Keep the signing key outside repositories and CI. Layout changes, removals, complex migrations, new Script API declarations and executable logic still require a reviewed editor build.

## CI and permissions

The [upstream workflow](../.github/workflows/bedrock-upstream.yml) runs centrally on the Android repository's `main` branch on Tuesdays and Fridays at 09:17 UTC and supports manual dispatch on that branch. A copy in the PC repository is inert. This prevents duplicate proposals and allows both apps to run and build offline after their inputs have been prepared.

The first job has read access. If metadata changes, it prepares both current editors, runs the worker, manifest and routing checks, compares package entries and checks candidate shape against each app. A separate job receives only review files and opens a draft PR under `automation/bedrock-…`. It cannot sign or automatically publish definitions. The PR never updates `stable.json` or the default branch directly.

The repository must allow the workflow token to create pull requests. See [GitHub's workflow permissions](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository). If PR creation is disabled, inspect the saved workflow artifact and any pushed review branch. Re-run after correcting permissions. The workflow avoids force pushes and duplicate PRs for the same source digest.

A changed upstream format, unavailable source, integrity mismatch, unresolved reference or package divergence requires investigation. Keep the last approved data available. The workflow does not run Minecraft or sign release binaries. A draft PR is the beginning of review.
