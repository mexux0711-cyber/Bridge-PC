"""Verify packaged Bedrock import dispatch without a native file picker.

Run with CHROME and Python Playwright. Pass prepared asset directories,
an APK or a portable Windows ZIP. Each input gets its own temporary profile.
"""
from base64 import b64encode
from hashlib import sha256
from io import BytesIO
import json
from uuid import NAMESPACE_URL, uuid5
from zipfile import ZIP_DEFLATED, ZipFile

from test_script_api import MAIN, main, open_page


def archive(files):
    output = BytesIO()
    with ZipFile(output, 'w', compression=ZIP_DEFLATED) as writer:
        for path, data in files.items():
            writer.writestr(path, data)
    return output.getvalue()


def encoded(data):
    return (json.dumps(data, indent=2, ensure_ascii=False) + '\n').replace('\n', '\r\n').encode()


def fixture(name, resource, nested):
    def identifier(key):
        return str(uuid5(NAMESPACE_URL, 'urn:superior-bridge:test:'+name+'/'+key))

    def manifest(kind):
        data = {
            'format_version': 2,
            'header': {'name': name + ' ' + kind, 'description': 'Prueba de creación · 🌉',
                       'uuid': identifier(kind), 'version': [1, 0, 0],
                       'min_engine_version': [1, 21, 130]},
            'modules': [{'type': kind, 'uuid': identifier(kind+'/module'), 'version': [1, 0, 0]}],
            'metadata': {'authors': ['Example Creator']},
        }
        if kind == 'data' and resource:
            data['dependencies'] = [{'uuid': identifier('resources'), 'version': [1, 0, 0]}]
        return encoded(data)

    bp = {'manifest.json': manifest('data'),
          'recipes/demo.json': encoded({'format_version': '1.20.10',
              'minecraft:recipe_shapeless': {'description': {'identifier': 'sample:demo'},
                                             'tags': ['crafting_table'],
                                             'ingredients': [{'item': 'minecraft:dirt'}],
                                             'result': {'item': 'minecraft:stick', 'count': 1}}})}
    expected = {'BP/'+k: v for k, v in bp.items()}
    if not resource:
        return archive(bp), expected
    rp = {'manifest.json': manifest('resources'), 'texts/languages.json': encoded(['en_US']),
          'texts/en_US.lang': 'pack.name=Bridge test 🌉\r\npack.description=Español\r\n'.encode()}
    expected.update({'RP/'+k: v for k, v in rp.items()})
    if nested:
        return archive({'behavior.mcpack': archive(bp), 'resources.mcpack': archive(rp)}), expected
    folders = {'Behavior/'+k: v for k, v in bp.items()}
    folders.update({'Resources/'+k: v for k, v in rp.items()})
    return archive(folders), expected


def check(browser, read):
    # Expose only the private chooser callback. The production extension
    # dispatch, archive reader, file storage and project manager stay intact.
    def assets(path):
        data = read(path)
        if path == MAIN:
            assert b'async function ws(){' in data
            data += b'\n;globalThis.packTestOpen=ws;'
        return data

    page, errors = open_page(browser, assets)
    page.evaluate("""async()=>{
      window.app=await apiTest.app.getApp();
      await app.projectManager.projectReady.fired;
      if(app.projects.length)throw Error('Profile must be empty');
      window.checkHashes=async paths=>{
       const result={};
       for(const path of paths){
        const file=await app.project.fileSystem.readFile(path);
        const bytes=await file.arrayBuffer();
        const hash=await crypto.subtle.digest('SHA-256',bytes);
        result[path]=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
       }
       return result;
      };
    }""")
    records = {}
    for via, suffix, nested in [('chooser', 'mcpack', False), ('drop', 'mcaddon', False),
                                ('drop', 'mcpack', False), ('chooser', 'mcaddon', True)]:
        name = via+'-'+suffix
        payload, expected = fixture(name, suffix == 'mcaddon', nested)
        actual = page.evaluate("""async ([via,name,encoded,paths])=>{
         const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
         const file=new File([bytes],name,{type:'application/octet-stream'});
         const handle={kind:'file',name,getFile:async()=>file};
         if(via==='chooser'){
          const previous=window.showOpenFilePicker;
          try{
           window.showOpenFilePicker=async()=>[handle];
           await packTestOpen();
          }finally{window.showOpenFilePicker=previous}
         }else{
          await app.fileDropper.onDrop([{getAsFileSystemHandle:async()=>handle}]);
         }
         await app.projectManager.projectReady.fired;
         return {name:app.project?.name,count:app.projects.length,
          files:await checkHashes(paths),packs:app.project.config.get().packs};
        }""", [via, name+'.'+suffix, b64encode(payload).decode('ascii'), list(expected)])
        records[name] = actual['files']
        assert actual['name'] == name and actual['count'] == len(records), actual
        for path, data in expected.items():
            if path.endswith('/manifest.json'):
                manifest = page.evaluate('path=>app.project.fileSystem.readJSON(path)', path)
                # In a fresh profile bridge records its generator versions on
                # first import. Only these two provenance fields may differ.
                generated = manifest['metadata'].pop('generated_with')
                assert generated == {'bridge': ['2.7.54'], 'dash': ['0.11.7']}, generated
                assert manifest == json.loads(data), manifest
            else:
                assert actual['files'][path] == sha256(data).hexdigest(), path
        assert actual['packs']['behaviorPack'] == './BP'
        assert actual['packs'].get('resourcePack') == ('./RP' if suffix == 'mcaddon' else None)
        print('OK', via, suffix, 'nested packs' if nested else 'direct files', len(expected), 'files')
    for name, hashes in records.items():
        actual = page.evaluate("""async ([name,paths])=>{
          await app.projectManager.selectProject(name);
          await app.projectManager.projectReady.fired;
          return await checkHashes(paths);
        }""", [name, list(hashes)])
        assert actual == hashes, name
    assert not errors, errors
    print('All four projects reopened with identical post-import hashes. Only generator metadata added on import.')
    page.close()


if __name__ == '__main__':
    main(check)
