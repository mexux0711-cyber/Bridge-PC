"""CLI for compiled package parity, offline audits, and review-only data updates."""
from argparse import ArgumentParser
from collections import Counter
import json
from pathlib import Path
import re

from inventory import (DEFAULT_PACKAGE, KINDS, Package, canonical, delta, fields, material_fields,
                       snapshots, summarize, version)
from upstream import CACHE, Sources
from review import REVIEW, diff_keys, refresh

REPORT = Path(__file__).parent / 'AUDIT.md'
ROOTS = {
    'block': 'bp/blocks', 'entity': 'bp/entities', 'item': 'bp/items', 'biome': 'bp/biomes',
    'feature': 'bp/features', 'featureRule': 'bp/feature_rules', 'recipe': 'bp/recipes',
    'spawnRule': 'bp/spawn_rules', 'lootTable': 'bp/loot_tables', 'voxelShape': 'bp/voxel_shapes',
    'animation': 'bp/animations', 'animationController': 'bp/animation_controllers',
    'manifest': 'rp/manifest', 'attachable': 'rp/attachables', 'geometry': 'rp/models',
    'clientEntity': 'rp/entity', 'renderController': 'rp/render_controllers',
    'particle': 'rp/particles', 'soundDefinition': 'rp/sounds', 'ui': 'rp/ui',
    'biomesClient': 'rp/biomes_client', 'blockCulling': 'rp/block_culling', 'fog': 'rp/fogs',
    'tradeTable': 'bp/trading', 'dialogue': 'bp/dialogue',
}


def material_routes(package):
    """Verify archived schema defaults and types independently of the patch code."""
    path = Path(__file__).resolve().parents[1] / 'app/assets/bedrock-rules.js'
    policy, _ = json.JSONDecoder().raw_decode(
        path.read_text(encoding='utf-8').split('  const contract = ', 1)[1])
    result = {}
    targets = {'1.20.80', policy['experimentalAO'], policy['mixedAO'], policy['pair'], '1.26.10',
               policy['numericAO'], '1.26.50', package.stable}
    for target in sorted(targets, key=version):
        numeric = version(target) >= version(policy['numericAO'])
        numbers = version(target) >= version(policy['experimentalAO'])
        expected = {'type': {'"number"'} if numeric else {'"boolean"'},
                    'default': {canonical(policy['ao']['default'] if numeric else True)}}
        if numbers:
            expected['type'].add('"number"')
            expected['minimum'] = {canonical(policy['ao']['min'])}
            expected['maximum'] = {canonical(policy['ao']['max'])}
        for permutation in (False, True):
            pairs = package.components('block', target, permutation)['minecraft:material_instances']
            props = material_fields(package.documents, pairs)
            found = props.get('ambient_occlusion')
            if found != expected or props.get('face_dimming', {}).get('type') != {'"boolean"'}:
                location = 'permutation' if permutation else 'base'
                raise ValueError(f'Review material rules for {target} {location}. Found {found}')
        result[target] = {key: sorted(values) for key, values in found.items()}
    return result


def checks(package):
    counts, issues = package.inventory()
    if issues:
        raise ValueError(f'{len(issues)} unresolved references. First: {issues[0]}')
    material_routes(package)
    for kind, expected in (('block', 'array'), ('item', 'object'), ('biome', 'object')):
        rules = summarize(package.documents, package.components(kind)['minecraft:tags'])[0]
        if rules['type'] != {json.dumps(expected)}:
            raise ValueError('Review ' + kind + ' tag routing')
    entities = package.components('entity')
    if 'minecraft:vertical_movement_action' not in entities or any(k.startswith('mincraft:') for k in entities):
        raise ValueError('Invalid entity namespace')
    timer = summarize(package.documents, entities['minecraft:timer'])[1]
    types = summarize(package.documents, timer['time'])[0]['type']
    if '"object"' not in types or '"array"' in types or 'random_time_choices' not in timer:
        raise ValueError('Review current entity timer routing')
    print(f'{package.stable}, {len(package.documents)} schemas in {len(counts)} families, '
          f'{sum(c["references"] for c in counts.values())} refs, {len(package.types)} declarations')
    print('Unpacked content SHA-256', package.content_id)
    return counts


def root_analysis(package, source):
    records = {}
    for kind, target in ROOTS.items():
        path, filename = kind + '/main.json', 'schemas/' + target + '/index.schema.json'
        if path not in package.documents or filename not in source.metadata:
            raise ValueError('Review upstream layout for ' + kind)
        obj = package.documents[path]
        branches = obj.get('allOf', [])
        for branch in branches:
            rule = branch.get('if', {}).get('properties', {}).get('format_version', {})
            if package.stable in rule.get('enum', []) or package.stable == rule.get('const'):
                obj = {**obj, 'allOf': [x for x in branches if 'if' not in x] + [branch['then']]}
                break
        editor = fields(package.documents, path, obj)
        official = fields(source.metadata, filename, source.metadata[filename])
        records[kind] = {
            'source': filename, 'editorKeys': sorted(editor), 'officialKeys': sorted(official),
            'differences': delta(snapshots(package.documents, editor), snapshots(source.metadata, official))}
    return records


def code_list(names):
    return ', '.join('`' + n.replace('`', '') + '`' for n in names) or 'None'


def report(package, records, counts, offline):
    official = Sources(records['stable'], offline)
    preview = Sources(records['preview'], offline)
    official.sample()
    rows = {
        'stable': records['stable'], 'preview': records['preview'],
        'package': package.content_id, 'counts': counts, 'componentReview': {},
        'materialRoutes': material_routes(package),
        'rootReview': root_analysis(package, official), 'sampleFiles': official.examples,
        'skippedExamples': official.unreadable, 'declarations': sorted(package.types),
        'vanillaShapes': {k: [[fmt, shape, count] for (fmt, shape), count in sorted(v.items())]
                          for k, v in sorted(official.examples_fields.items())}}
    tags = [row[k]['tag'] for row in (official.records, preview.records) for k in ('samples', 'schemas')]
    lines = ['# Bedrock definition audit', '',
             'Generated with `python bedrock/audit.py report`. Run `scan` separately on each final APK and portable ZIP, then use `compare` to verify identical package entries. See [the update guide](README.md) for commands and [source conflicts](EVIDENCE.md) for evidence and limits.', '',
             f'Editor target **{package.stable}**. Package content SHA-256 `{package.content_id}`. '
             f'{len(package.documents):,} schema documents across {len(counts)} families, '
             f'{sum(x["references"] for x in counts.values()):,} reference occurrences, '
             f'{sum(x["unresolved"] for x in counts.values())} unresolved, '
             f'{sum(x["external"] for x in counts.values())} external. '
             f'{len(package.types)} declaration files, including custom components.', '',
             f'[Stable samples](https://github.com/Mojang/bedrock-samples/tree/{tags[0]}) {tags[0]} and '
             f'[stable schemas](https://github.com/Mojang/bedrock-schemas/tree/{tags[1]}) {tags[1]} contain '
             f'{len(official.docs):,} metadata schema documents, {len(official.metadata):,} JSON schemas and forms combined and {len(official.versions)} script module metadata files. '
             f'Preview samples {tags[2]} and Preview schemas {tags[3]} remain separate. Different build numbers cannot establish feature parity.', '',
             '## Registry differences', '',
             'Counts identify review candidates. An editor-only property may be a compatibility alias. A Mojang-only name can be an internal, legacy, dynamic, experimental or removed feature. Unions collapse conditional branches. Never remove or add keys from counts alone.', '',
             '| Kind | Editor | Numbered metadata | Only editor | Only Mojang | Types | Presence¹ | Defaults | Required | Bounds | Enums |',
             '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |']
    detail = []
    for kind in KINDS:
        editor = package.components(kind)
        name, metadata = official.stable[kind]
        diff = delta(snapshots(package.documents, editor), snapshots(official.docs, metadata))
        by_rule = Counter(row[1] for row in diff)
        base = diff_keys(editor, metadata)
        stable_beta = sorted(official.beta[kind][1].keys() - metadata.keys())
        preview_only = sorted(preview.stable[kind][1].keys() - metadata.keys())
        rows['componentReview'][kind] = {
            'numberedRegistry': name, 'editorOnly': base['removed'], 'metadataOnly': base['added'],
            'embeddedBetaOnly': stable_beta, 'previewNumberedAdditions': preview_only, 'differences': diff}
        bounds = sum(by_rule[x] for x in ('minimum', 'maximum', 'minItems', 'maxItems'))
        counts_row = [len(editor), len(metadata), len(base['removed']), len(base['added']),
                      by_rule['type'], by_rule['presence'], by_rule['default'], by_rule['required'], bounds, by_rule['enum']]
        lines.append('| ' + kind + ' | ' + ' | '.join(map(str, counts_row)) + ' |')
        detail.extend(['### ' + kind.title(), '', 'Numbered registry ' + code_list([name]) + '.', '',
                       '- Editor only — ' + code_list(base['removed']),
                       '- Numbered metadata only — ' + code_list(base['added']),
                       '- Extra names in the stable archive’s beta registry — ' + code_list(stable_beta),
                       '- Extra names in the Preview archive’s numbered registry — ' + code_list(preview_only), ''])
    lines += ['', '¹ Presence includes component names, first-level fields and nested material properties. A missing type annotation is inconclusive. '
              'Bounds combine numeric minimum/maximum and array minItems/maxItems. Defaults and bounds can be implicit. '
              'Full paths and value-set differences are in the local `build/bedrock/findings.json` output.', '', *detail]
    lines += ['## Block material routes', '',
              'The base and permutation routes match at each checked file format. '
              'The 1.21.50 row includes the Upcoming Creator Features branch. '
              'Numeric bounds apply only to numbers. The JSON worker test checks completion values with experiments disabled.', '',
              '| Format | Ambient occlusion types | Default | Minimum | Maximum |',
              '| --- | --- | --- | --- | --- |']
    for fmt, values in rows['materialRoutes'].items():
        lines.append('| ' + fmt + ' | ' + ' | '.join(', '.join(values.get(key, ['—'])).replace('"', '')
                     for key in ('type', 'default', 'minimum', 'maximum')) + ' |')
    lines += ['', '## Root schema comparisons', '',
              'These comparisons cover root keys and one further level of fields where Mojang publishes a corresponding index. Partial indexes can describe only one variant, such as a single recipe. Alternate versions, wildcard properties and non-JSON semantics require review.', '',
              '| Editor family | Mojang index | Explicit editor keys | Explicit upstream keys | Rule deltas |',
              '| --- | --- | ---: | ---: | ---: |']
    for kind, row in rows['rootReview'].items():
        lines.append(f'| {kind} | {ROOTS[kind]} | {len(row["editorKeys"])} | {len(row["officialKeys"])} | {len(row["differences"])} |')
    lines += ['', '## Vanilla observations', '',
              f'{sum(official.examples.values()):,} strict UTF-8 JSON pack files parsed in memory, '
              f'{sum(official.unreadable.values()):,} skipped, including JSONC. No vanilla files are packaged by this audit. '
              'The tables count component occurrences in base components, permutations and component groups. Sample format versions take precedence over the repository release tag.', '',
              '| Component | File version | Shape | Occurrences |', '| --- | --- | --- | ---: |']
    for name in ('block/minecraft:tags', 'item/minecraft:tags', 'biome/minecraft:tags', 'entity/minecraft:timer/time'):
        for fmt, shape, count in rows['vanillaShapes'].get(name, []):
            lines.append(f'| {name} | {fmt} | {shape} | {count} |')
    lines += ['', '## Molang and Script API', '']
    for key, prefix in (('queries', 'query.'), ('math_functions', 'math.')):
        names = {x['name'] for x in official.molang[key]}
        local = {item for path, node in package.documents.items() if path.startswith('molang/')
                 for item in node.get('enum', []) if isinstance(item, str) and item.startswith(prefix)}
        rows[key] = diff_keys(local, names)
        lines += [f'- {key} — {len(names)} official, {len(local)} unique packaged enum names across formats. '
                  'Missing by exact spelling — ' + code_list(rows[key]['added'])]
    modules = [n for n in sorted(official.versions)
               if re.match(r'@minecraft/server(-ui)?_2\.', n)]
    local = {'@minecraft/' + name[7:-5].replace('-2.', '_2.') for name in package.types
             if re.match(r'mobile/server(-ui)?-2\.', name)}
    rows['moduleReview'] = diff_keys(local, modules)
    lines += ['- Numbered and beta `server` / `server-ui` 2.x metadata without a matching mobile declaration filename — ' +
              code_list(rows['moduleReview']['added']), '',
              'An enum match cannot validate Molang language context, target version, argument count or return type. File names do not establish Script API availability. Check dependency-aware script diagnostics and declaration content.', '',
              '## Complete local inventory', '',
              'All schema documents are walked, including shared references, version branches and experimental data. Counts include repeated declarations and version snapshots. The inventory covers nested declarations even where no equivalent Mojang schema exists. It does not prove full runtime support.', '',
              '| Family | Documents | Property declarations | Refs | Enum nodes | Required lists | Default nodes |',
              '| --- | ---: | ---: | ---: | ---: | ---: | ---: |']
    for kind, metrics in sorted(counts.items()):
        lines.append('| ' + kind + ' | ' + ' | '.join(str(metrics[n]) for n in
                     ('documents', 'properties', 'references', 'enum', 'required', 'default')) + ' |')
    CACHE.mkdir(parents=True, exist_ok=True)
    (CACHE / 'findings.json').write_text(json.dumps(rows, indent=2, sort_keys=True), encoding='utf-8')
    REPORT.write_text('\n'.join(lines) + '\n', encoding='utf-8', newline='\n')
    print('Audit written to', REPORT)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['scan', 'compare', 'report', 'refresh'])
    parser.add_argument('--package', type=Path, default=DEFAULT_PACKAGE)
    parser.add_argument('--peer', type=Path)
    parser.add_argument('--offline', action='store_true', help='Use cached sources for report')
    args = parser.parse_args()
    package = Package(args.package)
    counts = checks(package)
    if args.action == 'compare':
        if args.peer is None:
            parser.error('compare requires --peer')
        peer = Package(args.peer)
        checks(peer)
        differences = package.compare(peer)
        if differences:
            raise SystemExit('Package entries differ: ' + ', '.join(differences[:15]))
        print('Identical package members:', len(package.hashes))
    elif args.action == 'report':
        report(package, json.loads((REVIEW / 'sources.json').read_text(encoding='utf-8')), counts, args.offline)
    elif args.action == 'refresh':
        if args.offline:
            parser.error('refresh needs network access. Use report --offline to repeat a pinned review.')
        refresh(package)


if __name__ == '__main__':
    main()
