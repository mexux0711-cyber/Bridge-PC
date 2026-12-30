"""Offline audit of the actual package, independent of the app build scripts."""
from collections import Counter, defaultdict
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import posixpath
import re
from urllib.parse import unquote
from zipfile import ZipFile

ROOT = 'packages/minecraftBedrock/'
URI = 'file:///data/' + ROOT + 'schema/'
DEFAULT_PACKAGE = Path('app/assets/packages.zip')
RULES = set('type enum const default pattern required minItems maxItems minLength maxLength '
            'minimum maximum exclusiveMinimum exclusiveMaximum multipleOf uniqueItems '
            'dependentRequired dependencies additionalProperties exclusiveMinimum '
            'minProperties maxProperties additionalItems deprecated x-experimental '
            'x-format-version x-deprecated'.split())
BRANCHES = ('allOf', 'anyOf', 'oneOf', 'then', 'else')
KEYS = ('type', 'enum', 'default', 'required', 'minimum', 'maximum', 'minItems', 'maxItems')
KINDS = ('block', 'entity', 'item', 'biome')


def canonical(obj):
    return json.dumps(obj, ensure_ascii=True, sort_keys=True, separators=(',', ':'), allow_nan=False)


def digest(data):
    return sha256(data).hexdigest()


def version(value):
    return tuple(map(int, value.lstrip('v').split('-')[0].split('.')))


def read_entry(archive, name):
    if archive.getinfo(name).file_size > 32 * 1024 * 1024:
        raise ValueError('Entry too large for offline review')
    return archive.read(name)


class Package:
    """Ignore archive order/timestamps, never ignore file bytes or duplicate paths."""
    def __init__(self, filename=DEFAULT_PACKAGE):
        with ZipFile(filename) as outer:
            names = outer.namelist()
            if ROOT + 'schemas.json' in names:
                self.load(outer)
            else:
                nested = [s for s in names if s == 'packages.zip' or s.endswith('/packages.zip')]
                if len(nested) != 1:
                    raise ValueError('Expected exactly one nested packages.zip')
                with ZipFile(BytesIO(read_entry(outer, nested[0]))) as archive:
                    self.load(archive)

    def load(self, archive):
        names = archive.namelist()
        if len(names) != len(set(names)) or sum(x.file_size for x in archive.infolist()) > 128 << 20:
            raise ValueError('Unsafe or ambiguous package')
        self.hashes = {n: digest(read_entry(archive, n)) for n in names}
        self.content_id = digest(canonical(self.hashes).encode())
        config = json.loads(archive.read(ROOT + 'formatVersions.json'))
        self.stable = config['currentStable']
        self.versions = config['formatVersions']
        schema = json.loads(archive.read(ROOT + 'schemas.json'))
        if not all(k.startswith(URI) for k in schema):
            raise ValueError('Unknown schema URI, inspect the source package')
        self.documents = {k[len(URI):]: v for k, v in schema.items()}
        self.types = [p[len(ROOT + 'types/'):] for p in names
                      if p.startswith(ROOT + 'types/') and p.endswith('.d.ts')]

    def compare(self, other):
        paths = self.hashes.keys() | other.hashes.keys()
        return sorted(k for k in paths if self.hashes.get(k) != other.hashes.get(k))

    def components(self, kind, format_version=None, permutation=False):
        """Resolve an exact advertised route for a package audit."""
        path = kind + '/main.json'
        target = format_version or self.stable
        choices = []
        for branch in self.documents[path]['allOf']:
            cond = branch.get('if', {}).get('properties', {}).get('format_version', {})
            if target in cond.get('enum', []) or cond.get('const') == target:
                choices.append(branch['then'])
        if len(choices) != 1:
            raise ValueError('Review missing or ambiguous format branch for ' + kind + ' ' + target)
        main, doc = resolve(self.documents, path, choices[0]['$ref'])
        body = doc['properties']['minecraft:' + kind]['properties']
        if permutation:
            body = body['permutations']['items']['properties']
        return fields(self.documents, main, body['components'])

    def inventory(self):
        counts, issues = defaultdict(Counter), []
        for path, doc in sorted(self.documents.items()):
            count = counts[path.split('/')[0]]
            count['documents'] += 1
            for pointer, obj in walk(doc):
                if isinstance(obj.get('properties'), dict):
                    count['properties'] += len(obj['properties'])
                for rule in RULES.intersection(obj):
                    count[rule] += 1
                ref = obj.get('$ref')
                if isinstance(ref, str):
                    count['references'] += 1
                    if '://' in ref and not ref.startswith(URI):
                        count['external'] += 1
                    else:
                        try:
                            resolve(self.documents, path, ref)
                        except (KeyError, TypeError, ValueError, IndexError):
                            count['unresolved'] += 1
                            issues.append([path, pointer, ref])
        return dict(counts), issues


def walk(obj, pointer=''):
    if isinstance(obj, dict):
        yield pointer, obj
        for name, child in obj.items():
            yield from walk(child, pointer + '/' + name.replace('~', '~0').replace('/', '~1'))
    elif isinstance(obj, list):
        for i, child in enumerate(obj):
            yield from walk(child, pointer + '/' + str(i))


def resolve(docs, path, reference):
    location, _, fragment = unquote(reference).partition('#')
    if location.startswith(URI):
        path = location[len(URI):]
    elif location.startswith('/'):
        path = location[1:]
    elif location:
        path = posixpath.normpath(posixpath.join(posixpath.dirname(path), location))
    obj = docs[path]
    if fragment:
        if not fragment.startswith('/'):
            raise ValueError('Unsupported anchor')
        for segment in fragment[1:].split('/'):
            name = segment.replace('~1', '/').replace('~0', '~')
            obj = obj[int(name) if isinstance(obj, list) else name]
    return path, obj


def variants(docs, path, obj, trail=()):
    """Union of possible branches for review only. A union is not runtime validation."""
    if not isinstance(obj, dict) or id(obj) in trail or len(trail) > 15:
        return
    trail = (*trail, id(obj))
    yield path, obj
    if isinstance(obj.get('$ref'), str):
        try:
            dest, value = resolve(docs, path, obj['$ref'])
        except (KeyError, TypeError, ValueError, IndexError):
            pass
        else:
            yield from variants(docs, dest, value, trail)
    for key in BRANCHES:
        children = obj.get(key, [])
        for child in children if isinstance(children, list) else [children]:
            yield from variants(docs, path, child, trail)


def fields(docs, path, obj):
    out = defaultdict(list)
    for source, node in variants(docs, path, obj):
        for key, sub in node.get('properties', {}).items():
            out[key].append((source, sub))
    return dict(out)


def summarize(docs, pairs):
    rules, children = defaultdict(set), defaultdict(list)
    for path, obj in pairs:
        for _, node in variants(docs, path, obj):
            for key in KEYS:
                if key not in node:
                    continue
                values = node[key] if key in ('enum', 'type', 'required') and isinstance(node[key], list) else [node[key]]
                for value in values:
                    rules[key].add(canonical(value))
        for name, subs in fields(docs, path, obj).items():
            children[name].extend(subs)
    return rules, children


def material_fields(docs, pairs):
    """Normalize the editor's wildcard map and Mojang's additionalProperties union."""
    detail = defaultdict(list)
    for source, obj in pairs:
        for path, node in variants(docs, source, obj):
            children = [node.get('additionalProperties'), node.get('properties', {}).get('*')]
            children.extend(node.get('patternProperties', {}).values())
            for child in children:
                if isinstance(child, dict):
                    for name, entries in fields(docs, path, child).items():
                        detail[name].extend(entries)
    return {key: summarize(docs, sub)[0] for key, sub in detail.items()}


def snapshots(docs, mapping):
    """Normalize first-level fields and nested block materials for review rows."""
    result = {}
    for name, pairs in sorted(mapping.items()):
        rules, children = summarize(docs, pairs)
        result[name] = rules
        for key, sub in children.items():
            result[name + '/' + key] = summarize(docs, sub)[0]
        if name == 'minecraft:material_instances':
            for key, values in material_fields(docs, pairs).items():
                result[name + '/*/' + key] = values
    return result


def delta(editor, official):
    findings = []
    def push(name, key, ours, upstream):
        findings.append([name, key, sorted(ours)[:20], sorted(upstream)[:20]])
    for item in sorted(editor.keys() | official.keys()):
        a, b = editor.get(item), official.get(item)
        if a is None or b is None:
            if '/' in item and item.split('/')[0] not in editor.keys() & official.keys():
                continue
            push(item, 'presence', ['editor'] if a is not None else [], ['Mojang'] if b is not None else [])
            continue
        for key in KEYS:
            left, right = a.get(key), b.get(key)
            if left and right and left != right:
                push(item, key, left - right, right - left)
            elif key in ('required', 'minimum', 'maximum', 'minItems', 'maxItems', 'default', 'enum') and bool(left) != bool(right):
                push(item, key, left or set(), right or set())
    return findings
