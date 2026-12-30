"""Read-only Mojang release mining. Nothing fetched is installed, imported or executed."""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
from urllib.request import HTTPRedirectHandler, Request, build_opener, urlopen
from zipfile import ZipFile
import json
import os
import re
import time
from urllib.error import URLError

from inventory import KINDS, RULES, canonical, digest, fields, variants, version, walk

CACHE = Path('build/bedrock')
TAG = re.compile(r'v1\.\d{1,4}\.\d{1,4}\.\d{1,4}(-preview)?')
CHANNELS = ('stable', 'preview')
KINDFILES = {
    'entity': 'entity/Entity component definitions',
    'block': 'block_components/Block Components',
    'item': 'item/Item Components',
    'biome': 'biome/Biome Components',
}
META = 'metadata/json_schemas/'
CATALOG = 'metadata/vanilladata_modules/'
SCRIPTS = 'metadata/script_modules/'
MOLANG = 'metadata/molang_modules/mojang-molang-queries.json'
SCHEMA_TERMS = RULES | {'$ref', 'format', 'readOnly', 'x-underlying-type', 'x-version',
                        'x-experimental', 'x-format-version', 'x-deprecated', 'x-removal-version',
                        'dependentSchemas', 'minContains', 'maxContains', 'unevaluatedProperties',
                        'unevaluatedItems', 'x-runtime-constraint-description', 'x-unique-values',
                        'x-regex-flags', 'x-control-value-type'}
FORM_TERMS = {'dataType', 'defaultValue', 'required', 'alternates', 'subFormId', 'minValue',
              'maxValue', 'choices', 'isExperimental', 'requiredExperiment', 'isDeprecated',
              'versionIntroduced', 'versionDeprecated', 'versionRemoved', 'requires', 'restrictions'}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(url, limit=4 << 20):
    for attempt in range(3):
        try:
            request = Request(url, headers={'User-Agent': 'SuperiorBridge-UpstreamAudit'})
            open_url = urlopen
            if url.startswith('https://api.github.com/repos/Mojang/') and os.getenv('BEDROCK_READ_TOKEN'):
                request.add_unredirected_header('Authorization', 'Bearer ' + os.environ['BEDROCK_READ_TOKEN'])
                open_url = build_opener(NoRedirect).open
            with open_url(request, timeout=60) as response:
                if not response.url.startswith('https://'):
                    raise ValueError('Non-HTTPS redirect')
                payload = response.read(limit + 1)
                if len(payload) > limit:
                    raise ValueError('Oversized source')
                return payload
        except (TimeoutError, URLError):
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def discover():
    channels = {key: {} for key in CHANNELS}
    for kind in ('samples', 'schemas'):
        url = 'https://api.github.com/repos/Mojang/bedrock-' + kind
        releases = json.loads(fetch(url + '/releases?per_page=100'))
        for channel in CHANNELS:
            options = [item for item in releases if TAG.fullmatch(item['tag_name'])
                       and not item['draft']
                       and item['prerelease'] == (channel == 'preview')
                       and item['tag_name'].endswith('-preview') == item['prerelease']]
            if not options:
                raise ValueError('Missing ' + kind + ' release for ' + channel)
            chosen = max(options, key=lambda item: version(item['tag_name']))
            tag = chosen['tag_name']
            record = {'tag': tag}
            if kind == 'samples':
                asset, = [a for a in chosen['assets'] if a['name'] == 'bedrock-samples-' + tag + '-min.zip']
                checksum = asset['digest']
                if not isinstance(checksum, str) or not re.fullmatch('sha256:[0-9a-f]{64}', checksum):
                    raise ValueError('Missing min archive checksum')
                record['sha256'] = checksum[7:]
                link = re.search(r'https://(?:feedback\.minecraft\.net|www\.minecraft\.net)/[a-zA-Z0-9/_-]+',
                                 chosen.get('body', '') or '')
                if link:
                    record['changelog'] = link[0]
            else:
                commit = json.loads(fetch(url + '/commits/' + tag))['sha']
                if not re.fullmatch('[a-f0-9]{40}', commit):
                    raise ValueError('Invalid commit')
                record['commit'] = commit
            channels[channel][kind] = record
    return channels


def checked_zip(filename, kind, record):
    # Reject unbounded or duplicate data even on the local cache path.
    if filename.stat().st_size > 32 << 20:
        raise ValueError('Oversized ZIP')
    if kind == 'samples' and digest(filename.read_bytes()) != record['sha256']:
        raise ValueError('Mojang sample checksum mismatch')
    with ZipFile(filename) as archive:
        entries = archive.infolist()
        if len(entries) > 30000 or sum(e.file_size for e in entries) > 210 << 20:
            raise ValueError('Oversized archive contents')
        if len({e.filename for e in entries}) != len(entries) or any(e.file_size > 10 << 20 for e in entries):
            raise ValueError('Ambiguous or oversized entry')
        if kind == 'schemas':
            # GitHub embeds the commit SHA in its archive comment. The ZIP bytes
            # may be recompressed, so pin the names and content independently.
            if archive.comment.decode('ascii') != record['commit']:
                raise ValueError('Schema archive commit mismatch')
            h = sha256()
            for name in sorted(archive.namelist()):
                rel = name.partition('/')[2]
                if rel.startswith(('schemas/', 'forms/')) and rel.endswith('.json'):
                    h.update(rel.encode() + b'\0' + sha256(archive.read(name)).digest())
            if 'content' in record and h.hexdigest() != record['content']:
                raise ValueError('Schema contents changed for the pinned commit')
            record['content'] = h.hexdigest()


def archive_for(kind, record, offline=False):
    tag = record['tag']
    if not TAG.fullmatch(tag):
        raise ValueError('Invalid release tag')
    if kind == 'schemas':
        source = record['commit']
        if not re.fullmatch('[a-f0-9]{40}', source):
            raise ValueError('Invalid schema commit')
        url = 'https://codeload.github.com/Mojang/bedrock-schemas/zip/' + source
    else:
        source = record['sha256']
        if not re.fullmatch('[a-f0-9]{64}', source):
            raise ValueError('Invalid samples hash')
        url = 'https://github.com/Mojang/bedrock-samples/releases/download/' + tag + '/bedrock-samples-' + tag + '-min.zip'
    path = CACHE / (kind + '-' + source + '.zip')
    if not path.is_file():
        if offline:
            raise FileNotFoundError('Missing cached archive for ' + tag)
        path.parent.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix('.part')
        try:
            part.write_bytes(fetch(url, 32 << 20))
            checked_zip(part, kind, record)
            part.replace(path)
        finally:
            part.unlink(missing_ok=True)
    else:
        checked_zip(path, kind, record)
    return path


def markers(node):
    text = str(node.get('description', '')).lower()
    return sorted({name for name in ('experiment', 'deprecated', 'removed', 'incompatible',
                                     'requires', 'mutually exclusive', 'preview') if name in text})


def facets(obj):
    """Separate property presence, type, defaults, bounds and branch structure."""
    result = {}
    for pointer, node in walk(obj):
        if any(k in pointer for k in ('/examples/', '/samples/', '/default/', '/enum/')):
            continue
        # A property *named* "default" or "minimum" is not a constraint on the parent.
        if pointer.endswith(('/properties', '/patternProperties', '/definitions', '/$defs')):
            continue
        rules = {k: node[k] for k in SCHEMA_TERMS.intersection(node)}
        if 'properties' in node and isinstance(node['properties'], dict):
            rules['properties'] = sorted(node['properties'])
        for k in ('oneOf', 'anyOf', 'allOf'):
            if isinstance(node.get(k), list):
                rules[k] = len(node[k])
        for k in ('not', 'if', 'else', 'then', 'items', 'patternProperties', 'contains', 'propertyNames'):
            if isinstance(node.get(k), dict):
                rules[k] = True
            elif type(node.get(k)) is bool:
                rules[k] = {'enabled': node[k]}
        flag = markers(node)
        if flag:
            rules['notes'] = flag
            # The experiment or version named in prose can change even if
            # the same marker still appears. Keep only a fingerprint.
            rules['noteDigest'] = digest(canonical(node['description']).encode())
        if rules:
            result[pointer] = rules
    return result


def form_facets(obj):
    """Use field IDs so reordering a form cannot hide or manufacture changed defaults."""
    result = {}
    def visit(node, pointer):
        if not isinstance(node, dict):
            return
        result[pointer] = {key: node[key] for key in FORM_TERMS.intersection(node)}
        for index, sub in enumerate(node.get('fields') or []):
            if not isinstance(sub, dict):
                continue
            key = str(sub.get('id', index)).replace('~', '~0').replace('/', '~1')
            path = pointer + '/fields/' + key
            if path in result:
                path += '/' + str(index)
            visit(sub, path)
    visit(obj, '')
    return result


def named_metadata(data):
    """Hash signatures by type/member. Never copy implementations or sample bodies."""
    result = {}
    for group, values in data.items():
        if isinstance(values, list):
            for entry in values:
                if not isinstance(entry, dict) or not isinstance(entry.get('name'), str):
                    continue
                base = group + '/' + entry['name']
                value = {k: v for k, v in entry.items() if k != 'description'}
                for member in ('functions', 'properties', 'constants'):
                    children = value.pop(member, [])
                    for i, sub in enumerate(children):
                        key = base + '/' + member + '/' + sub.get('name', str(i))
                        result.setdefault(key, []).append(digest(canonical(sub).encode()))
                result[base] = digest(canonical(value).encode())
    return result


def read_registry(docs, kind, beta=False):
    folder, title = KINDFILES[kind].split('/')
    candidates = []
    for path in docs:
        prefix = 'server/' + folder + '/'
        if not path.startswith(prefix):
            continue
        ver, _, name = path[len(prefix):].partition('/')
        if name not in (title + '.json', title + ' (Beta).json'):
            continue
        if beta and ver == 'beta':
            candidates.append(((0,), path))
        elif not beta and re.fullmatch(r'\d+\.\d+\.\d+', ver):
            candidates.append((version(ver), path))
    if not candidates:
        if beta:
            # Older releases (e.g. 1.26.60.5 for blocks) have no separate beta registry.
            return None, {}
        raise ValueError('Missing ' + kind + ' registry, review changed upstream layout')
    path = max(candidates)[1]
    return path, fields(docs, path, docs[path])


class Sources:
    def __init__(self, records, offline=False):
        self.records = records
        self.docs, self.metadata, self.hashes = {}, {}, {}
        self.versions, self.catalog, self.molang = [], {}, {}
        self.examples, self.unreadable = Counter(), Counter()
        self.examples_fields = defaultdict(Counter)
        self.signatures = {}
        self.stable, self.beta = {}, {}
        self.sample_path = archive_for('samples', records['samples'], offline)
        with ZipFile(self.sample_path) as archive:
            for name in sorted(archive.namelist()):
                if not name.endswith('.json'):
                    continue
                if name.startswith(META):
                    self.docs[name[len(META):]] = json.loads(archive.read(name))
                elif name.startswith(SCRIPTS):
                    self.versions.append(name[len(SCRIPTS):-5])
                elif name.startswith(CATALOG):
                    self.catalog[name[len(CATALOG):-5]] = sorted({
                        entry['name'] for entry in json.loads(archive.read(name)).get('data_items', [])
                        if isinstance(entry, dict) and isinstance(entry.get('name'), str)})
                elif name == MOLANG:
                    self.molang = json.loads(archive.read(name))
                elif not name.startswith('metadata/'):
                    continue
                self.hashes[name] = digest(archive.read(name))
            for kind in KINDS:
                self.stable[kind] = read_registry(self.docs, kind)
                self.beta[kind] = read_registry(self.docs, kind, True)
        with ZipFile(archive_for('schemas', records['schemas'], offline)) as archive:
            for name in sorted(archive.namelist()):
                rel = name.partition('/')[2]
                if rel.startswith(('schemas/', 'forms/')) and rel.endswith('.json'):
                    blob = archive.read(name)
                    self.metadata[rel] = json.loads(blob)
                    self.hashes[rel] = digest(blob)
        if len(self.docs) < 500 or len(self.metadata) < 1000 or not self.molang or not self.versions:
            raise ValueError('Incomplete release, check the channel or the upstream layout')

    def sample(self):
        """Observe JSON files only. JSONC and malformed files cannot prove absence."""
        with ZipFile(self.sample_path) as archive:
            for name in sorted(archive.namelist()):
                if not name.startswith(('behavior_pack/', 'resource_pack/')) or not name.endswith('.json'):
                    continue
                bucket = '/'.join(name.split('/')[:2])
                try:
                    document = json.loads(archive.read(name).decode('utf-8-sig'))
                except (UnicodeDecodeError, ValueError):
                    self.unreadable[bucket] += 1
                    continue
                self.examples[bucket] += 1
                if not isinstance(document, dict):
                    continue
                for kind in KINDS:
                    root = document.get('minecraft:' + kind)
                    if not isinstance(root, dict) or not name.startswith('behavior_pack/'):
                        continue
                    fmt = str(document.get('format_version', 'unknown'))
                    sections = [root.get('components', {})]
                    sections.extend(root.get('component_groups', {}).values())
                    sections.extend(p.get('components', {}) for p in root.get('permutations', []))
                    for section in sections:
                        if isinstance(section, dict):
                            for key, value in section.items():
                                self.examples_fields[kind + '/' + key][(fmt, shape(value))] += 1
                                if key == 'minecraft:timer' and isinstance(value, dict) and 'time' in value:
                                    self.examples_fields['entity/minecraft:timer/time'][(fmt, shape(value['time']))] += 1

    def modules(self):
        """Compare latest numbered and beta Script API independently."""
        latest = {}
        for path in self.versions:
            module, _, ver = path.partition('_')
            if not re.fullmatch(r'\d+\.\d+\.\d+(-beta)?', ver):
                continue
            k = module + ('/beta' if ver.endswith('-beta') else '/stable')
            if k not in latest or version(ver) > version(latest[k].split('_')[-1]):
                latest[k] = path
        with ZipFile(self.sample_path) as archive:
            for k, name in latest.items():
                yield k, named_metadata(json.loads(archive.read(SCRIPTS + name + '.json')))


def shape(value):
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return 'number'
    return {dict: 'object', list: 'array', bool: 'boolean', str: 'string', type(None): 'null'}[type(value)]


def status(docs, pairs):
    flags = set()
    for path, obj in pairs:
        for _, node in variants(docs, path, obj):
            flags.update(markers(node))
    return flags
