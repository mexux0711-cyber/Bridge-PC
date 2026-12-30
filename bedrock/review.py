"""Generate a review-only delta. This module has no publishing or signing path."""
from pathlib import Path
import json
import math
import re

from inventory import KINDS, canonical, delta, digest, resolve, snapshots, version
from upstream import CHANNELS, META, Sources, discover, facets, form_facets, markers, named_metadata, status

REVIEW = Path(__file__).parent / 'review'
APPROVED_TYPES = {'string', 'number', 'integer', 'boolean', 'array', 'object'}
SAFE_KEY = re.compile(r'[A-Za-z][A-Za-z0-9_.-]{0,90}')
SAFE_ID = re.compile(r'minecraft:[a-z][a-z0-9_.]{0,95}')
DANGEROUS = {'prototype', '__proto__', 'constructor'}
TRACKED = {'type', 'properties', 'items', 'enum', 'required', 'default', 'minimum', 'maximum',
           'additionalProperties'}
STRIP = {'$id', '$schema', 'description', 'title', 'x-format-version', 'x-ordinal-index',
         'x-underlying-type'}

def simple_schema(node, level=0):
    """Never silently discard a constraint, extension, condition, or remote reference."""
    if not isinstance(node, dict) or level > 4 or node.keys() - TRACKED - STRIP:
        return None
    if not isinstance(node.get('type'), str) or node.get('type') not in APPROVED_TYPES:
        return None
    if markers(node):
        return None
    out = {key: value for key, value in node.items() if key in TRACKED}
    def numeric(value):
        return type(value) in (int, float) and -2**53 < value < 2**53 and math.isfinite(value)
    def accepts(value):
        kind = out['type']
        if kind in ('number', 'integer'):
            return (numeric(value) and (kind != 'integer' or value == int(value))
                    and out.get('minimum', value) <= value <= out.get('maximum', value))
        return type(value) is {'boolean': bool, 'string': str}.get(kind)
    if any(key in out and (out['type'] not in ('number', 'integer') or not numeric(out[key]))
           for key in ('minimum', 'maximum')):
        return None
    if out.get('minimum', -math.inf) > out.get('maximum', math.inf):
        return None
    if 'additionalProperties' in out and type(out['additionalProperties']) is not bool:
        return None
    for key in ('enum', 'required'):
        if key in out and (not isinstance(out[key], list) or len(out[key]) > 80 or
                           any(not isinstance(v, (str, float, int)) for v in out[key])):
            return None
    if 'enum' in out and (not out['enum'] or not all(map(accepts, out['enum']))):
        return None
    if 'default' in out and (not accepts(out['default']) or
                             'enum' in out and out['default'] not in out['enum']):
        return None
    if 'properties' in out:
        if out['type'] != 'object' or not isinstance(out['properties'], dict) or len(out['properties']) > 40:
            return None
        attrs = {}
        for key, child in out['properties'].items():
            if not SAFE_KEY.fullmatch(key) or key in DANGEROUS:
                return None
            attrs[key] = simple_schema(child, level + 1)
            if attrs[key] is None:
                return None
        out['properties'] = attrs
    if not all(isinstance(n, str) and n in out.get('properties', {}) for n in out.get('required', [])):
        return None
    if out['type'] == 'array':
        out['items'] = simple_schema(out.get('items'), level + 1)
        if out['items'] is None:
            return None
    elif 'items' in out:
        return None
    return out if len(canonical(out)) <= 6000 else None


def proposal(docs, pairs, name, kind, target):
    if kind not in ('block', 'entity', 'item') or not SAFE_ID.fullmatch(name):
        return None
    if len(pairs) != 1 or status(docs, pairs):
        return None
    path, node = pairs[0]
    if '$ref' in node:
        if node.keys() - STRIP - {'$ref'}:
            return None
        try:
            path, node = resolve(docs, path, node['$ref'])
        except (KeyError, ValueError, IndexError, TypeError):
            return None
    if '/beta/' in path or node.get('x-format-version') != target:
        return None
    schema = simple_schema(node)
    if schema is None:
        return None
    return {'kind': kind, 'id': name, 'since': target, 'schema': schema}


def summary(value):
    payload = canonical(value).encode()
    return value if len(payload) <= 120 else {'bytes': len(payload), 'sha256': digest(payload)}


def diff_keys(before, after):
    return {'added': sorted(set(after) - set(before)), 'removed': sorted(set(before) - set(after))}


def changes(before, after):
    out = diff_keys(before, after)
    out['changed'] = sorted(k for k in before.keys() & after.keys()
                            if canonical(before[k]) != canonical(after[k]))
    return out


def compare_rules(a, b, extract=facets):
    previous, current = extract(a), extract(b)
    for pointer in sorted(previous.keys() | current.keys()):
        left, right = previous.get(pointer, {}), current.get(pointer, {})
        for term in sorted(left.keys() | right.keys()):
            # Python equates True with 1 and False with 0. JSON does not.
            if term not in left or term not in right or canonical(left[term]) != canonical(right[term]):
                old = summary(left[term]) if term in left else {'absent': True}
                new = summary(right[term]) if term in right else {'absent': True}
                yield [pointer, term, old, new]


def diff_channel(old, new):
    """Keep unknown and conditional definitions distinct from stable additions."""
    changeset = {'files': changes(old.hashes, new.hashes), 'registries': {}, 'constraints': {},
                 'scriptVersions': diff_keys(old.versions, new.versions),
                 'molang': changes(named_metadata(old.molang), named_metadata(new.molang)),
                 'scriptMembers': {}, 'identifiers': {}, 'formRules': {}}
    previous_modules, next_modules = dict(old.modules()), dict(new.modules())
    for name in sorted(previous_modules.keys() | next_modules.keys()):
        change = changes(previous_modules.get(name, {}), next_modules.get(name, {}))
        if any(change.values()):
            changeset['scriptMembers'][name] = change
    for name in sorted(old.catalog.keys() | new.catalog.keys()):
        change = diff_keys(old.catalog.get(name, []), new.catalog.get(name, []))
        if any(change.values()):
            changeset['identifiers'][name] = change
    for name in changeset['files']['changed']:
        if name.startswith(META):
            path = name[len(META):]
            review = list(compare_rules(old.docs[path], new.docs[path]))
        elif name.startswith('schemas/'):
            review = list(compare_rules(old.metadata[name], new.metadata[name]))
        elif name.startswith('forms/'):
            a, b = old.metadata[name], new.metadata[name]
            review = changes(form_facets(a), form_facets(b))
            if not any(review.values()):
                continue
            changeset['formRules'][name] = list(compare_rules(a, b, form_facets))
        else:
            continue
        if review:
            changeset['constraints'][name] = review
    for kind in KINDS:
        a, b = old.stable[kind][1], new.stable[kind][1]
        beta, next_beta = old.beta[kind][1], new.beta[kind][1]
        staged = set(beta) - set(a)
        graduated = set(staged) & set(b)
        flags, branch_changes = {}, {}
        for name, pairs in b.items():
            before = sorted(status(old.docs, a.get(name, [])))
            after = sorted(status(new.docs, pairs))
            if before != after:
                flags[name] = [before, after]
            if 'experiment' in before and 'experiment' not in after:
                graduated.add(name)
            if name in a:
                def direct(bundle, entries):
                    path, node = entries[0]
                    if '$ref' in node:
                        try:
                            return resolve(bundle.docs, path, node['$ref'])[1]
                        except (KeyError, ValueError, IndexError, TypeError):
                            pass
                    return node
                diff = list(compare_rules(direct(old, a[name]), direct(new, pairs)))
                if diff:
                    branch_changes[name] = diff
        changeset['registries'][kind] = {
            **diff_keys(a, b),
            'possibleGraduations': sorted(graduated),
            'previewOnly': sorted(set(next_beta) - set(b)),
            'descriptionSignals': flags,
            'constraints': branch_changes,
            'normalized': delta(snapshots(old.docs, a), snapshots(new.docs, b))}
    return changeset


def target_of(record):
    return '.'.join(map(str, version(record['samples']['tag'])[:3]))


def restricted_forms(bundle, target):
    """Withhold additions whose separate form declares an unrepresented restriction."""
    restricted = set()
    for path, doc in getattr(bundle, 'metadata', {}).items():
        if not path.startswith('forms/') or not isinstance(doc, dict):
            continue
        kind = path.split('/')[1].removesuffix('_components')
        if kind not in KINDS or not isinstance(doc.get('id'), str):
            continue
        for row in form_facets(doc).values():
            if any(row.get(k) for k in ('requiredExperiment', 'isExperimental', 'isDeprecated',
                                        'versionDeprecated', 'versionRemoved', 'requires', 'restrictions')):
                restricted.add((kind, doc['id']))
            if 'versionIntroduced' in row and row['versionIntroduced'] != target:
                restricted.add((kind, doc['id']))
    return restricted


def candidate(package, old, new, revision):
    target = target_of(new.records)
    result = {'format': 1, 'revision': revision, 'target': target, 'components': []}
    tag = new.records['samples']['tag']
    if (tag != new.records['schemas']['tag'] or tag.endswith('-preview') or
            version(target) <= version(package.stable) or max(version(target)) > 999):
        return result
    withheld = restricted_forms(new, target)
    for kind in KINDS:
        existing = old.stable[kind][1].keys() | package.components(kind).keys()
        registry = new.stable[kind][1]
        for name in sorted(registry.keys() - existing):
            if (kind, name) in withheld:
                continue
            entry = proposal(new.docs, registry[name], name, kind, target)
            if entry:
                result['components'].append(entry)
    if len(result['components']) > 256 or len(canonical(result)) > 170000:
        raise ValueError('Review candidate exceeds portable update limits')
    return result


def make_notes(records, diffs, proposal_data):
    lines = ['# Bedrock update review', '',
             'This is a data-only proposal. Review each difference against the changelog and a world using the relevant file format before approving any runtime update.', '']
    for channel in CHANNELS:
        record = records[channel]
        a, b = record['samples']['tag'], record['schemas']['tag']
        lines += ['## ' + channel.title(), '',
                  f'[Mojang samples {a}](https://github.com/Mojang/bedrock-samples/releases/tag/{a}) · '
                  f'[Mojang schemas {b}](https://github.com/Mojang/bedrock-schemas/releases/tag/{b})', '']
        if a != b:
            lines += ['Upstream builds differ. Keep channels and sources separate.', '']
        if channel not in diffs:
            lines += ['No new upstream tag or content digest.', '']
            continue
        diff = diffs[channel]
        rows = diff['files']
        lines += [f"{len(rows['added'])} added, {len(rows['removed'])} removed and {len(rows['changed'])} changed source documents. "
                  f"{len(diff['constraints'])} changed documents contain rule or form differences. "
                  f"{len(diff['formRules'])} forms have field or restriction changes. "
                  f"Script API module versions have {len(diff['scriptVersions']['added'])} additions and {len(diff['scriptVersions']['removed'])} removals.", '',
                  '| Registry | Added | Removed | Changed schemas | Possible graduations |',
                  '| --- | ---: | ---: | ---: | ---: |']
        for name, row in diff['registries'].items():
            lines.append('| ' + name + ' | ' + ' | '.join(str(len(row[k])) for k in
                         ('added', 'removed', 'constraints', 'possibleGraduations')) + ' |')
        lines += ['']
    lines += ['## Review gates', '',
              f"{len(proposal_data['components'])} simple numbered additions passed the candidate filter. Empty proposals must not be signed. Revision numbers are suggestions. Check the last signed revision before signing.", '',
              '- [ ] Inspect [the machine-readable delta](diff.json), including removed properties, type changes, new constraints and module signatures. Check for renames before removing anything.',
              '- [ ] Check experiment flags, individual file versions and dependency compatibility. Beta-only and possible graduation entries require explicit verification.',
              '- [ ] Review [the proposed additions](candidate.json) separately. Reconcile cross-source contradictions and reject any unsupported rules.',
              '- [ ] Test the reviewed definitions against both final apps and a test world. Keep signing and distribution separate.', '']
    return '\n'.join(lines)


def refresh(package, records=None, review=REVIEW, offline=False):
    previous = json.loads((review / 'sources.json').read_text(encoding='utf-8'))
    latest = records or discover()
    entries, updates, payload = {}, {}, None
    last_revision = json.loads((review / 'candidate.json').read_text(encoding='utf-8'))['revision']
    for channel in CHANNELS:
        old, new = previous[channel], latest[channel]
        if old['schemas']['commit'] == new['schemas']['commit']:
            new['schemas']['content'] = old['schemas']['content']
        for key in ('samples', 'schemas'):
            if version(new[key]['tag']) < version(old[key]['tag']):
                raise ValueError('Upstream version moved backwards')
        entries[channel] = new
        if old == new:
            continue
        before, after = Sources(old, offline), Sources(new, offline)
        updates[channel] = {'before': old, 'after': new, **diff_channel(before, after)}
        if channel == 'stable':
            payload = candidate(package, before, after, last_revision + 1)
    if not updates:
        print('No new Mojang release data')
        return False
    if not payload:
        payload = {'format': 1, 'revision': last_revision, 'components': [],
                   'target': target_of(entries['stable'])}
    output = {'sources.json': entries, 'candidate.json': payload, 'diff.json': updates}
    text = {k: json.dumps(v, sort_keys=True, indent=2 if k != 'diff.json' else None, allow_nan=False) + '\n'
            for k, v in output.items()}
    text['REVIEW.md'] = make_notes(entries, updates, payload)
    if any(len(body.encode()) > 8 << 20 for body in text.values()):
        raise ValueError('Unexpectedly large delta, review upstream metadata manually')
    for name, body in text.items():
        (review / name).write_text(body, encoding='utf-8', newline='\n')
    print('Prepared review only:', ', '.join(updates))
    return True
