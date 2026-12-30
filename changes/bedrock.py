"""Version routing shared by bridge's JSON worker and tree editor."""
from copy import deepcopy
import json
from pathlib import Path
import posixpath
import re

ROOT = 'file:///data/packages/minecraftBedrock/schema/'
DATA = json.loads(Path(__file__).with_name('components.json').read_text())
TARGETS = [f'1.26.{i}' for i in range(30, 71, 10)]
# Parse only the reviewed data literal. The offline diagnostics and editor compiler
# share inclusive boundaries without evaluating JavaScript during the build.
RULES, _ = json.JSONDecoder().raw_decode(
    (Path(__file__).resolve().parents[1] / 'app/assets/bedrock-rules.js')
    .read_text(encoding='utf8').split('  const contract = ', 1)[1])
assert RULES['stable'] == TARGETS[-1]


def version(text):
    return tuple(map(int, text.split('.')))


def targets(config):
    config['formatVersions'] = sorted(set(config['formatVersions'] + TARGETS), key=version)
    config['currentStable'] = max(config['currentStable'], *TARGETS, key=version)
    return config


def newer_than(text):
    """Anchored decimal tuple comparison without converting 1.26.100 to 1.26.1."""
    def greater(number):
        s = str(number)
        choices = ['[1-9][0-9]{%d,}' % len(s)]
        for i, ch in enumerate(s):
            if ch != '9':
                choices.append(s[:i] + '[%d-9]' % (int(ch) + 1)
                               + '[0-9]{%d}' % (len(s) - i - 1))
        return '(?:' + '|'.join(choices) + ')'

    major, minor, patch = version(text)
    part = r'(?:0|[1-9][0-9]*)'
    return (rf'^(?:{greater(major)}\.{part}\.{part}|{major}\.{greater(minor)}\.{part}'
            rf'|{major}\.{minor}\.{greater(patch)})$')


def tree_support(js, patterns):
    # bridge ignores pattern in its Tree Editor. Implement only our exact
    # comparator here. Leave unrelated user and extension schemas untouched.
    anchor = 'const l=Vs.get(r);if(l===void 0){if(sp.has(r))'
    assert js.count(anchor) == 1
    patch = '''const l=r==="pattern"&&(%s.includes(o)||globalThis.SuperiorDefinitions?.pattern?.(o))?class extends de{
      get types(){return []}
      getSchemasFor(){return []}
      getCompletionItems(){return []}
      validate(value){return typeof value==="string" && new RegExp(this.value).test(value)
        ? [] : [{severity:"warning",message:"Expected a newer Bedrock format"}]}
    }:e.startsWith("file:///data/packages/minecraftBedrock/schema/block/")&&
      ["minimum","maximum","maxProperties","minProperties","minLength"].includes(r)?class extends de{
      get types(){return []}
      getSchemasFor(){return []}
      getCompletionItems(){return []}
      validate(value){
        const check=this.key.endsWith("Properties")
          ? value&&typeof value==="object"&&!Array.isArray(value)?Object.keys(value).length:undefined
          : this.key==="minLength"?typeof value==="string"?value.length:undefined
          : typeof value==="number"?value:undefined;
        const min=this.key.startsWith("min");
        return (min?check<this.value:check>this.value)
          ? [{severity:"warning",message:this.key+" · "+(min?"≥ ":"≤ ")+this.value}]:[]
      }
    }:Vs.get(r);if(l===void 0){if(sp.has(r))''' % json.dumps(sorted(patterns))
    return js.replace(anchor, patch)


def relevant(entry, fmt):
    return version(entry['since']) <= fmt and ('until' not in entry or fmt < version(entry['until']))


def tag_index(caches):
    """Index both locations without disturbing tag: keys on older blocks."""
    entries = caches['file:///data/packages/minecraftBedrock/lightningCache/block.json']
    old, = [e for e in entries if e.get('cacheKey') == 'tag']
    assert old['path'] == 'minecraft:block/components' and 'tag:' in old['script']
    entries.append({'cacheKey': 'tag', 'path': [
        'minecraft:block/components/minecraft:tags',
        'minecraft:block/permutations/*/components/minecraft:tags']})
    return caches


def range_schema(kind='number'):
    return {'type': 'object', 'additionalProperties': False, 'required': ['min', 'max'],
            'properties': {'min': {'type': kind}, 'max': {'type': kind}}}


def modern_box(component, array):
    # 26.70 deprecated origin/size *inside arrays*. Their center-based
    # coordinates are not interchangeable with the new corner coordinates.
    def vector(value):
        return {'type': 'array', 'minItems': 3, 'maxItems': 3, 'items': [
            {'type': 'number', 'minimum': 0, 'maximum': maximum, 'default': value}
            for maximum in RULES['bounds']]}
    legacy = component['definitions']['box']
    assert set(legacy['properties']) == {'origin', 'size'}
    legacy['minProperties'] = 1
    array['items'] = {'anyOf': [
        {'type': 'object', 'additionalProperties': False, 'minProperties': 1,
         'properties': {'min': vector(0), 'max': vector(16)}},
        array['items']]}


def reviewed_shapes(kind, fmt, index, clone):
    """Strict parser corrections, applied before the group/permutation forks."""
    if kind == 'block' and fmt >= version(RULES['blockTags']):
        tags = clone('tags')
        assert tags['type'] == 'object' and set(tags['properties']) == {'tags'}
        # Dynamic enums supply suggestions. A creator's new tag won't be in the index yet.
        item = tags.pop('properties')['tags']['items']
        tags.update(type='array', description='Block tags, one namespace:name per entry.',
                    items={'type': 'string', 'pattern': RULES['tagPattern'],
                           'anyOf': [item, {'type': 'string'}]})
        index.setdefault('patternProperties', {})['^tag:'] = {'not': {}}
    if kind != 'entity' or fmt < version(RULES['timer']):
        return
    timer = clone('timer')
    fields = timer['properties']
    assert fields['time']['anyOf'][1]['type'] == 'array'
    del fields['random_interval']
    fields['time'].update(
        description='Use seconds or a min/max object. Omit when using weighted choices.',
        defaultSnippets=[{'body': {'min': 2, 'max': 5}}],
        anyOf=[range_schema(), {'type': 'number'}])
    fields['random_time_choices']['items']['properties']['weight']['type'] = 'integer'
    event = fields['time_down_event']
    event['anyOf'] = [{'$ref': event.pop('$ref')}, {'type': 'string'}]
    timer['not'] = {'required': ['time', 'random_time_choices']}
    if fmt < version(RULES['strictEntities']):
        return
    attack = clone('attack')['properties']['damage']
    assert attack['anyOf'][-1]['type'] == 'array'
    attack['anyOf'] = [{'type': 'number'}, range_schema()]
    table = clone('economy_trade_table')['properties']
    for key in RULES['discounts']:
        assert table[key]['type'] == 'array'
        table[key] = dict(range_schema('integer'), title=table[key]['title'])
    transform = clone('transformation')['properties']
    for key in RULES['sounds']:
        sound = transform[key]
        assert sound['type'] == 'string'
        transform[key] = {'title': sound['title'], 'type': 'array',
                          'items': {'type': 'string', 'anyOf': [sound, {'type': 'string'}]}}
    delay = transform['delay']
    obj, shorthand = delay.pop('anyOf')
    assert obj['type'] == 'object' and shorthand['type'] == 'number'
    delay.update(obj)
    for key in RULES['nonNegative']:
        delay['properties'][key]['minimum'] = 0
    for key in RULES['probabilities']:
        delay['properties'][key].update(minimum=0, maximum=1)
    buoyant = clone('buoyant')['properties']
    assert set(buoyant['movement_type']['enum']) == set(RULES['movements'])
    buoyant['base_buoyancy']['type'] = 'number'
    buoyant['liquid_blocks']['items'] = {
        'anyOf': [{'$ref': '../../../general/blockDescriptor.json'},
                  {'type': 'string', 'minLength': 1}],
        'minLength': 1}


def block_materials(schemas, fmt, props, path, fork):
    """Fork all material consumers, including both branches of visual components."""
    if fmt < version(RULES['numericAO']):
        return
    material_path, material = fork(path, props['minecraft:material_instances'])
    fields = material['definitions']['material_instance']['properties']
    old = fields['ambient_occlusion']
    assert old['default'] is True and 'anyOf' in old
    bounds = RULES['ao']
    fields['ambient_occlusion'] = {
        'title': old['title'], 'type': 'number', 'default': bounds['default'],
        'minimum': bounds['min'], 'maximum': bounds['max'],
        'description': 'Shadow intensity from 0 to 10. Omit for the default of 1.0.',
        # At top level Monaco treats multiple examples as competing defaults
        # and inserts only a blank tab stop. Keep choices in a child schema.
        'allOf': [{'examples': [0, 0.5, 2, 5, 10]}]}
    fields['face_dimming']['description'] = 'Dim faces based on their direction.'
    material['maxProperties'] = RULES['materialLimit']
    assert fields['face_dimming']['type'] == 'boolean'
    for name in ('minecraft:item_visual', 'minecraft:embedded_visual'):
        ref = props[name]
        if fmt >= version(RULES['cullingShape']):
            ref = props[name] = ref['then']
        for choice in ([ref['then'], ref['else']] if 'then' in ref else [ref]):
            location, visual = fork(path, choice)
            link = visual['properties']['material_instances']
            directory = posixpath.dirname(location)
            assert ROOT + posixpath.normpath(posixpath.join(directory, link['$ref'])) in schemas
            link['$ref'] = posixpath.relpath(material_path, directory)
            if fmt >= version(RULES['cullingShape']):
                geo = props['minecraft:geometry']['$ref']
                visual['properties']['geometry']['$ref'] = posixpath.relpath(
                    posixpath.join(posixpath.dirname(path), geo), directory)


def block_routes(schemas, cases, root):
    """Attach dependencies to base components only. Permutations can inherit them."""
    for key, threshold in [('minecraft:flammable', 'lavaFlammable'),
                           ('minecraft:geometry', 'cullingShape'),
                           ('minecraft:destructible_by_mining', 'miningTicks')]:
        assert next(iter(DATA['block']['fields'][key].values()))['since'] == RULES[threshold]
    for schema in root['allOf']:
        if 'if' in schema:
            schema['if']['required'] = ['format_version']
    fmt = root['allOf'][0]['properties']['format_version']
    # Preserve dynamic project suggestions without rejecting valid hotfix and future triples.
    fmt.update(type='string', anyOf=[{'$ref': fmt.pop('$ref')}, {
        'type': 'string', 'pattern': r'^(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}$'}])
    for suffix in ('1.21.60/components/', '1.21.80/components/',
                   '1.21.130/components/experimental/', '1.26.0/components/'):
        material = schemas[ROOT + 'block/v' + suffix + 'material_instances.json']
        ao = material['definitions']['material_instance']['properties']['ambient_occlusion']
        number, = [x for x in ao['anyOf'] if x['type'] == 'number']
        number.update(minimum=RULES['ao']['min'], maximum=RULES['ao']['max'])
    exp = schemas[ROOT + 'block/v' + RULES['experimentalAO'] + '/components/_main.json']
    fields = exp['allOf'][0]['properties']
    fields['minecraft:material_instances'] = {
        '$ref': '../../../project/experimentalGameplay/upcomingCreatorFeatures.json',
        'then': {'$ref': '../../v' + RULES['mixedAO'] + '/components/material_instances.json'},
        'else': fields['minecraft:material_instances']}
    # The 26.0 down-face orientation change added a separate legacy identifier.
    # Do not add it to the 1.21.100 source still used by older formats.
    geom = 'block/v1.21.100/components/'
    legacy = 'mobile-' + RULES['fullBlockRotation'] + '-geometry.json'
    schemas[ROOT + geom + legacy] = deepcopy(schemas[ROOT + geom + 'geometry.json'])
    for path in (geom + legacy, 'block/v1.26.10/components/experimental/geometry.json',
                 'block/v1.26.20/components/experimental/geometry.json'):
        add_geometry_alias(schemas[ROOT + path])
    for uri, data in schemas.items():
        if not uri.startswith(ROOT + 'block/v1.26.') or '/components/' not in uri:
            continue
        partial = uri.split('/components/')[-1]
        if partial.endswith('_main.json'):
            prop = data['allOf'][0]['properties']['minecraft:geometry']
            if 'then' in prop:
                # The pinned worker cannot enumerate constants inside a branch
                # until there is a value. Both branches accept these identifiers.
                prop['examples'] = list(schemas[ROOT + geom + legacy]['anyOf'][1]['enum'])
            ref = prop.get('else', prop)
        elif partial.endswith(('item_visual.json', 'embedded_visual.json')):
            ref = data['properties']['geometry']
        else:
            continue
        if ref['$ref'] == '../../v1.21.100/components/geometry.json':
            ref['$ref'] = '../../v1.21.100/components/' + legacy
    visited = set()
    for text, route in cases.items():
        link = route['$ref']
        if version(text) < version(RULES['pair']) or link in visited:
            continue
        visited.add(link)
        main = schemas[ROOT + posixpath.normpath(posixpath.join('block', link))]
        components = main['properties']['minecraft:block']['properties']['components']
        a, b = 'minecraft:geometry', 'minecraft:material_instances'
        for first, second in ((a, b), (b, a)):
            components['allOf'].append({'if': {'required': [first]}, 'then': {'required': [second]}})


def add_geometry_alias(component):
    options = component['anyOf']
    for option in (options[1], options[-1]['properties']['identifier']['anyOf'][1]):
        option['enum'].append('minecraft:geometry.full_block_v1')


def edit_object(doc, fields):
    options = doc.get('oneOf', doc.get('anyOf', [doc]))
    obj, = [option for option in options if option.get('type') == 'object']
    props = obj.setdefault('properties', {})
    for name, entry in fields.items():
        head, dot, rest = name.partition('.')
        if dot:
            node = props[head]
            if node.get('type') == 'array':
                node = node['items']
            if 'allOf' in node:
                node, = [x for x in node['allOf'] if rest.split('.')[0] in x.get('properties', {})]
            edit_object(node, {rest: entry})
            continue
        if 'appendItems' in entry or 'appendEnum' in entry:
            node = props[name]
            if 'appendItems' in entry:
                node['description'] = 'Choose at least one placement state.'
                node = node['items']
            for value in entry.get('appendItems', entry.get('appendEnum')):
                if value not in node['enum']:
                    node['enum'].append(value)
            continue
        if 'replaces' in entry:
            old = entry['replaces']
            del props[old]
            if old in obj.get('required', []):
                obj['required'].remove(old)
        props[name] = deepcopy(entry['schema'])
        if entry.get('required') and name not in obj.setdefault('required', []):
            obj['required'].append(name)


def snapshot(schemas, kind, source, text):
    """Clone only modified paths, next to originals so relative refs still work."""
    fmt, additions = version(text), DATA[kind]
    label = 'mobile-' + text + '-'

    def fork(parent, ref, tag=''):
        folder, name = posixpath.split(ref['$ref'])
        path = posixpath.normpath(posixpath.join(posixpath.dirname(parent), folder, name))
        dest = posixpath.join(posixpath.dirname(path), label + tag + name)
        ref['$ref'] = posixpath.join(folder, posixpath.basename(dest))
        if ROOT + dest not in schemas:
            schemas[ROOT + dest] = deepcopy(schemas[ROOT + path])
        return dest, schemas[ROOT + dest]

    link = {'$ref': source}
    main, doc = fork(kind + '/main.json', link)
    body = doc['properties']['minecraft:' + kind]['properties']
    indexes = {}
    for ref in body['components']['allOf']:
        if ref.get('$ref') not in ('./components/_main.json', './behaviors/_main.json'):
            continue
        group = ref['$ref'].split('/')[1]
        location, index = fork(main, ref)
        indexes[group] = location, index
    if kind == 'entity':
        groups = body['component_groups']['allOf'][-1]['additionalProperties']
        groups['allOf'] = deepcopy(body['components']['allOf'])
    if kind == 'block':
        desc_path, desc = fork(main, body['description'])
        indexes['traits'] = fork(desc_path, desc['properties']['traits'])
        if fmt >= version(RULES['strictBlocks']):
            menu = desc['properties']['menu_category']
            menu['required'] = ['category']
            menu['properties']['group']['minLength'] = 1

    for group, (path, index) in indexes.items():
        props = (index['allOf'][0] if 'allOf' in index else index)['properties']
        for name, entry in additions['components'].items():
            target = 'behaviors' if name.startswith('minecraft:behavior.') else 'components'
            if target != group or not relevant(entry, fmt):
                continue
            assert name not in props, (name, 'review upstream implementation')
            props[name] = deepcopy(entry['schema'])
            if entry.get('stableSince') and fmt < version(entry['stableSince']):
                props[name]['description'] += ' Stable in Bedrock ' + entry['stableSince'] + ' and later.'
        table = additions.get('traits', {}) if group == 'traits' else additions['fields']
        for key, changes in table.items():
            if key not in props:
                continue
            fields = {k: v for k, v in changes.items() if relevant(v, fmt)}
            if not fields and not (kind == 'entity' and key == 'minecraft:projectile' and fmt >= (1, 26, 30)):
                continue
            ref = props[key]
            # Both options graduated in 26.30. Keep the project's dynamic
            # voxel identifiers and the full projectile object.
            if (kind, key) in {('entity', 'minecraft:projectile'), ('block', 'minecraft:geometry')}:
                ref = props[key] = ref['then']
                if key == 'minecraft:geometry':
                    fields.pop('culling_shape', None)
            choices = [ref['then'], ref['else']] if 'then' in ref else [ref]
            for item in choices:
                component = fork(path, item)[1] if '$ref' in item else item
                edit_object(component, fields)
                if key == 'minecraft:geometry':
                    add_geometry_alias(component)
                if key == 'minecraft:destructible_by_mining':
                    obj = {k: component.pop(k) for k in ('type', 'properties', 'required')}
                    component['oneOf'] = [obj, {'type': 'boolean'}]
        if group == 'components':
            if kind == 'block':
                block_materials(schemas, fmt, props, path, fork)
            reviewed_shapes(kind, fmt, index,
                            lambda name: fork(path, props['minecraft:' + name])[1])
            for name, entry in additions.get('variants', {}).items():
                if relevant(entry, fmt):
                    _, component = fork(path, props[name])
                    array, = [x for x in component['oneOf'] if x.get('type') == 'array']
                    array.update(entry['arrayConstraints'])
                    if name == 'minecraft:collision_box':
                        assert entry['since'] == RULES['cornerBoxes']
                        modern_box(component, array)
                    component['oneOf'].append(deepcopy(entry['schema']))

    if kind == 'block':
        refs = deepcopy(body['components']['allOf'])
        ref, = [r for r in refs if r['$ref'].startswith('./components/')]
        _, perm = fork(main, ref, 'permutation-')
        if fmt >= version(RULES['strictBlocks']):
            del perm['allOf'][0]['properties']['minecraft:flower_pottable']
            perm['allOf'].append({'not': {'required': ['minecraft:flower_pottable']}})
        for name, entry in additions['components'].items():
            if entry.get('baseOnly'):
                perm['allOf'][0]['properties'].pop(name, None)
                if relevant(entry, fmt):
                    perm['allOf'].append({'not': {'required': [name]}})
        body['permutations']['items']['properties']['components']['allOf'] = refs

    return link['$ref']


def patch(schemas, config):
    # New item and biome tags are declarations. They can be created before
    # the project cache knows them. Keep reference enums for suggestions.
    for kind in ('item', 'biome'):
        uri = ROOT + kind + '/v' + RULES[kind + 'Tags'] + '/components/tags.json'
        field = schemas[uri]['properties']['tags']
        assert field['type'] == 'array' and '$ref' in field['items']
        field['items'] = {'type': 'string', 'anyOf': [field['items'], {'type': 'string'}]}
    # These misspellings and scalar directions affect the upstream routes too.
    for release in ('1.21.130', '1.26.0', '1.26.10', '1.26.20'):
        props = schemas[ROOT + 'entity/v' + release + '/components/_main.json']['properties']
        assert 'minecraft:vertical_movement_action' not in props
        props['minecraft:vertical_movement_action'] = props.pop('mincraft:vertical_movement_action')
    for suffix in ('1.21.130/components/experimental/', '1.26.0/components/'):
        rule = schemas[ROOT + 'block/v' + suffix + 'connection_rule.json']['properties']
        directions = rule['enabled_directions']
        assert directions['type'] == 'string' and set(directions['enum']) == set(RULES['directions'])
        rule['enabled_directions'] = {'title': directions['title'], 'type': 'array',
                                      'items': {'type': 'string', 'enum': RULES['directions']}}
    ids = schemas[ROOT + 'general/reference/identifiers.json']['definitions']
    voxel = ids['voxel_shape_identifiers']['anyOf'][0]
    assert voxel['$ref'] == '../../voxelShape/dynamic/identiferEnum.json'
    assert ROOT + 'voxelShape/dynamic/identifierEnum.json' in schemas
    voxel['$ref'] = '../../voxelShape/dynamic/identifierEnum.json'
    stable = config['currentStable']
    pattern = newer_than(stable)
    patterns = {pattern}
    count = 0
    for uri, root in list(schemas.items()):
        if not uri.startswith(ROOT) or not uri.endswith('/main.json'):
            continue
        cases = {}
        for condition in root.get('allOf', []):
            rule = condition.get('if', {}).get('properties', {}).get('format_version', {})
            for text in rule.get('enum', [rule.get('const')]):
                if isinstance(text, str) and re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', text):
                    cases[text] = condition['then']
        if not cases:
            continue
        kind = uri[len(ROOT):].split('/')[0]
        last = max(cases, key=version)
        assert version(last) <= version(stable), (kind, last, stable)
        previous = cases[last]['$ref']
        # Never replace an older format with the current schema.
        if kind == 'item' and '1.21.130' in cases:
            # 1.21.130 and 1.26.0 share a branch in the pinned package.
            early = cases['1.21.130']
            early['$ref'] = snapshot(schemas, kind, early['$ref'], '1.21.130')
        if kind in DATA:
            cases[last]['$ref'] = snapshot(schemas, kind, previous, last)
        for text in config['formatVersions']:
            if version(text) <= version(last):
                continue
            dest = snapshot(schemas, kind, previous, text) if kind in DATA else previous
            cases[text] = {'$ref': dest}
            root['allOf'].append({'if': {'required': ['format_version'], 'properties': {
                'format_version': {'enum': [text]}}}, 'then': cases[text]})
        if kind == 'block':
            block_routes(schemas, cases, root)
        # Some packs use a hotfix number between two release targets.
        # Route those to the preceding snapshot without listing them as targets.
        ordered = sorted(cases, key=version)
        for left, right in zip(ordered, ordered[1:]):
            a, b = version(left), version(right)
            if a < ((1, 20, 60) if kind == 'block' else (1, 26, 0)):
                continue
            if a[:2] == b[:2] and b[2] - a[2] <= 100:
                if b[2] == a[2] + 1:
                    continue
                gap = {'enum': [f'{a[0]}.{a[1]}.{n}' for n in range(a[2] + 1, b[2])]}
            else:
                # A new minor release must not strand later patches of the old one.
                between = '^(?!' + newer_than(right)[1:] + '|' + re.escape(right) + '$)' + newer_than(left)[1:]
                patterns.add(between)
                gap = {'type': 'string', 'pattern': between}
            root['allOf'].append({'if': {'required': ['format_version'], 'properties': {
                'format_version': gap}}, 'then': deepcopy(cases[left])})
        # A future format still gets completions. The version selector only
        # lists reviewed targets. Never write a replacement into user JSON.
        assert stable in cases
        root['allOf'].append({'if': {'required': ['format_version'], 'properties': {
            'format_version': {'type': 'string', 'pattern': pattern}}},
            'then': deepcopy(cases[stable])})
        count += 1
    assert count >= 34, 'Missing versioned schemas'
    print('Version routing:', count, 'schema families through', stable)
    return patterns
