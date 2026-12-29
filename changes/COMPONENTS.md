# Bedrock component suggestions

Superior Bridge uses the JSON file's `format_version` to choose component suggestions. The project target controls project setup. Changing the target does not rewrite saved files.

See the [reviewed parser corrections](BEDROCK.md) for block tags, timer ranges, strict entity fields, collision arrays, migration instructions and checks against both compiled applications.

## What changed in Beta 9

Earlier builds listed recent formats in the selector, but the editor only associated a schema with a short list of exact versions. An unknown format left the component list empty. The last explicit mappings were 1.26.10 for items and 1.26.20 for blocks and entities.

[bedrock.py](bedrock.py) now generates the selector data and schema routes together from the pinned editor package and the reviewed [component definitions](components.json). The text and tree editors consume the same tables. Existing version branches remain in place. Each new snapshot copies the affected schema paths alongside the originals to preserve relative references, nested definitions and existing projects.

| File format | Examples |
| --- | --- |
| 1.21.130 and later | Kinetic weapons, creative reach, cooldown type and use sounds for items |
| 1.26.20 and later | Block entities, instrument sounds and block sounds in current game builds |
| 1.26.30 | Item use conditions, lava flammability, air drag, bounciness and knockback rules |
| 1.26.40 | Rotation by axis, sixteen-way placement and targeting from inside an entity |
| 1.26.50 | Horizontal multi-block directions, freezing rules and movement slowdown immunity |
| 1.26.60 | Neighbor changes, vibration properties, enchantment power transmission and trail options |
| 1.26.70 | Jukebox playlist sources, revised trail options, projectile damage settings and standing on brittle ice |

These are editor suggestions. The first supported file format can differ from the game release that introduced a feature. Some features require experiments, including Upcoming Creator Features for the jukebox playlist source. The editor leaves block entities out of permutations. For mining, review any conversion from seconds to ticks yourself. The app never changes existing JSON during a compatibility scan.

The additions include seven block components, one item component, nine entity components and three previously missing AI goals. Versioned field changes include the object and boolean forms of mining speed, item projectile settings and entity preset options. The inventory covers the reviewed additions, not every nested validation rule in Minecraft.

## Later releases

- Between two reviewed 1.26 formats, a patch such as 1.26.45 uses the previous snapshot, 1.26.40.
- A later three-part numeric format uses the last known snapshot. The editor compares major, minor and patch numbers separately, including three-digit patch numbers. Invalid strings do not match. The selector still lists reviewed versions only.
- The workshop warns when a file is newer than the definitions. An unknown version may also display a version warning in the editor. Existing suggestions remain usable offline.
- The ID catalog and [reviewed definition updates](../bedrock/README.md) are separate. New component names, fields and rules require review. Keep structural migrations and legacy format changes in the tested package compiler.

## Updating the package

1. Review the [official Bedrock samples](https://github.com/Mojang/bedrock-samples/tree/v1.26.70.3/metadata/json_schemas/server), [Bedrock schemas](https://github.com/Mojang/bedrock-schemas/tree/v1.26.70.3/schemas/bp) and [creator updates](https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.70). Check the sample file format as well as the release tag.
2. Update the reviewed targets in [bedrock.py](bedrock.py). Review the default target, workshop compatibility notice, translations, scripts, catalog and input hashes separately. For a new upstream editor version, first compare its component maps and remove any duplicate additions.
3. In [components.json](components.json), record the source, inclusive `since`, optional exclusive `until` and a schema for each addition. Use `baseOnly` when the component cannot appear in a permutation. Add positive and negative tests at the relevant boundary.
4. Run the checks below from the repository root. [Build instructions](../BUILD.md) cover dependencies, the Chromium executable and Android testing.

```bash
python3 bootstrap.py
node beta9.cjs
python3 changes/test_routing.py
python3 beta9.py
node checks3.cjs
bash build.sh --unsigned
```

The build runs [the actual bundled JSON worker](../beta9.cjs) before packaging. It tests all listed modern targets, intermediate numbers, later simulated versions, malformed versions, nested fields, groups and permutations. The [tree editor check](../beta9.py) opens real tabs in a temporary mobile Chromium profile and inspects the suggestions. Verify a representative export on Android and in a Minecraft test world before declaring full game compatibility.
