"""Adapt pinned bridge presets while keeping external presets and old projects intact."""
from copy import copy, deepcopy
import json
from pathlib import Path

PACKAGE = 'packages/minecraftBedrock/'
DIRECTORY = 'preset/block/v1.20.80/'
SIMPLE = 'preset/simpleFile/block/'
PREFIX = 'file:///data/' + PACKAGE


def encode(data):
    return json.dumps(data, ensure_ascii=False, indent='\t').encode()


def single(text, anchor, result):
    assert text.count(anchor) == 1, ('Review changed block editor hook', anchor)
    return text.replace(anchor, result)


def manifests(raw):
    docs = json.loads(raw)
    base = PREFIX + DIRECTORY
    assert set(k[len(base):] for k in docs if k.startswith(base)) == {
        k + '/manifest.json' for k in ('blank', 'customGeometry', 'ore')}
    basic = docs[base + 'basic/manifest.json'] = deepcopy(docs[base + 'blank/manifest.json'])
    basic.update(name='Basic Block', description='Choose a category, render method and sound.')
    for label, key, options in [
            ('menu_category', 'SB_CATEGORY', ['construction', 'nature', 'equipment', 'items']),
            ('render_method', 'SB_RENDER', ['opaque', 'alpha_test', 'blend', 'double_sided']),
            ('sound', 'SB_SOUND', ['stone', 'wood', 'glass', 'metal', 'grass'])]:
        basic['fields'].append([label, key, {'type': 'selectInput', 'default': options[0], 'options': options}])
    basic['expandFiles'][0][2]['inject'].append('SB_SOUND')
    for kind in ('blank', 'basic', 'customGeometry', 'ore', 'simple'):
        entry = docs[PREFIX + SIMPLE + 'manifest.json' if kind == 'simple' else base + kind + '/manifest.json']
        block, = [row for row in entry['createFiles'] if isinstance(row, list) and row[0] == 'block.json']
        inject = block[2]['inject']
        inject.append('SB_BLOCK_FORMAT')
        if kind == 'simple':
            inject.append('PROJECT_PREFIX')
        elif kind == 'basic':
            inject.extend(['SB_CATEGORY', 'SB_RENDER'])
    return json.dumps(docs, ensure_ascii=False, separators=(',', ':')).encode()


def patch(name, raw):
    if not name.startswith(PACKAGE):
        return raw
    path = name[len(PACKAGE):]
    if path == 'presets.json':
        return manifests(raw)
    if path == 'presetScript/blockImages.js':
        # Match the final extension only. E.g. ore.png.test.png must keep "ore.png.test".
        return single(raw.decode(), '/.png|.tga|.jpg|.jpeg/gi', r'/\.(?:png|tga|jpe?g)$/i').encode()
    if path == SIMPLE + 'block.json':
        doc = json.loads(raw)
        assert doc['format_version'] == ''
        doc['format_version'] = '{{SB_BLOCK_FORMAT}}'
        doc['minecraft:block']['description']['identifier'] = '{{PROJECT_PREFIX}}:{{FILE_NAME}}'
        return encode(doc)
    if not path.startswith(DIRECTORY) or not path.endswith('.json'):
        return raw
    kind, file = path[len(DIRECTORY):].split('/')
    doc = json.loads(raw)
    if file == 'block.json':
        assert doc['format_version'] == '1.20.80'
        doc['format_version'] = '{{SB_BLOCK_FORMAT}}'
        body = doc['minecraft:block']
        body['description']['menu_category'] = {
            'category': {'ore': 'nature', 'basic': '{{SB_CATEGORY}}'}.get(kind, 'construction')}
        components = body['components']
        if kind != 'customGeometry':
            components['minecraft:geometry'] = 'minecraft:geometry.full_block'
            components['minecraft:material_instances'] = {
                '*': {'texture': '{{PROJECT_PREFIX}}_{{IDENTIFIER}}',
                      'render_method': '{{SB_RENDER}}' if kind == 'basic' else 'opaque'}}
        assert components['minecraft:material_instances']['*']['texture'] == '{{PROJECT_PREFIX}}_{{IDENTIFIER}}'
    elif file == 'clientBlock.json':
        client = doc['{{PROJECT_PREFIX}}:{{IDENTIFIER}}']
        client.pop('textures', None)
        if kind == 'basic':
            client['sound'] = '{{SB_SOUND}}'
    elif file == 'geometry.json':
        # The default PNG is one tile, not a six-face box UV atlas.
        cube = doc['minecraft:geometry'][0]['bones'][0]['cubes'][0]
        assert cube['uv'] == [0, 0] and cube['size'] == [16, 16, 16]
        cube['uv'] = {face: {'uv': [0, 0], 'uv_size': [16, 16]}
                      for face in ('north', 'south', 'east', 'west', 'up', 'down')}
    else:
        # In particular, feature and feature_rule have independent formats.
        return raw
    return encode(doc)


def add_basic(source, target):
    """Reuse Blank's verified texture and translation, preserving ZIP metadata."""
    # bridge's virtual FS creates directories in stream order, without mkdir -p.
    for suffix in ('', 'block.json', 'clientBlock.json', 'texture.png', 'en_US.lang'):
        item = copy(source.getinfo(PACKAGE + DIRECTORY + 'blank/' + suffix))
        raw = source.read(item)
        item.filename = PACKAGE + DIRECTORY + 'basic/' + suffix
        target.writestr(item, patch(item.filename, raw))


def editor(js):
    helper = Path(__file__).with_name('block-editor.js').read_text(encoding='utf8')
    js = single(js, 'function He(s,e,t){', '\n' + helper + '\nfunction He(s,e,t){')
    js = single(js, 'this.addPreset(n,a)', 'this.addPreset(n,sbBlockPreset(n,a))')
    anchor = 'models:{PROJECT_PREFIX:n.projectConfig.get().namespace??"bridge",'
    js = single(js, anchor, anchor + '...sbBlockModels(t,n.projectConfig.get()),')
    anchor = 'async setJSONDefaults(t=!0){const i=Object.assign({},Le,this.localSchemas);'
    js = single(js, anchor, anchor + 'sbBlockSchemas(i,this.project);')
    js = single(js, 'h=await r.writeFile(u,He(f,o,n))',
                'h=await r.writeFile(u,sbBlockFile(s,e,He(f,o,n)))')
    js = single(js, 'getSuggestions(e){const t=e==null?void 0:e.toJSON();return this.getSchemas(e).filter(n=>n!==void 0).map(n=>n.getCompletionItems(t)).flat()}',
                'getSuggestions(e){const t=e==null?void 0:e.toJSON(),items=this.getSchemas(e).filter(n=>n!==void 0).map(n=>n.getCompletionItems(t)).flat();'
                'return sbTreeCompletions(this,e,items)}')
    js = single(js, 'this.propertySuggestions=[],this.valueSuggestions=[],this.parent.updateCache(),',
                'this.propertySuggestions=[],this.valueSuggestions=[],this.schemaRoot?.location?.endsWith("/block/main.json")&&this.updateSuggestions(),this.parent.updateCache(),')
    js = single(js, 'return["object","array"].includes(r.type)&&',
                'return["object","array","snippet"].includes(r.type)&&')
    # Use the same parser as bridge snippets, retaining numeric array indices and key/value context.
    anchor = 'const i=await d.getApp(),n=await Pt(e,t),a=(u=i.project.tabSystem)'
    js = single(js, anchor, 'const i=await d.getApp(),location=(await La()).getLocation(e.getValue(),e.getOffsetAt(t)),'
                'n=location.path.slice(0,Number.isNaN(Number(location.path.at(-1)))?undefined:-1).join("/"),a=(u=i.project.tabSystem)')
    anchor = 'return{suggestions:i.project.snippetLoader.getSnippetsFor(l,r,[n])'
    js = single(js, 'try{o=U.parse(e.getValue())}catch{o={}}const l=o.format_version',
                'try{o=U.parse(e.getValue())}catch{o=sbBlockCursorDoc(e,t,location)}const l=o.format_version')
    js = single(js, anchor, 'return{suggestions:sbMonacoCompletions(s,i.project,o,location,e,t).concat('
                'i.project.snippetLoader.getSnippetsFor(l,r,[n])')
    return single(js,
        'insertTextRules:s.CompletionItemInsertTextRule.InsertAsSnippet}))}}})}async function Hd(',
        'insertTextRules:s.CompletionItemInsertTextRule.InsertAsSnippet})))}}})}async function Hd(')
