"""Project archive regression tests on the prepared or packaged web editor."""
from base64 import b64encode, b64decode
from io import BytesIO
from zipfile import ZIP_DEFLATED, ZipFile
import warnings

from test_script_api import main, open_page


def archive(entries):
    data = BytesIO()
    with ZipFile(data, 'w', compression=ZIP_DEFLATED) as z, warnings.catch_warnings():
        warnings.filterwarnings('ignore', message='Duplicate name:')
        for filename, content in entries:
            z.writestr(filename, content)
    return data.getvalue()


def check(browser, read):
    page, errors = open_page(browser, read)
    backup = page.evaluate("""async()=>{
      const app=window.app=await apiTest.app.getApp();
      await app.projectManager.projectReady.fired;
      const mod=window.bridge=await import('/assets/main-eeb31a7b.js');
      await CreationFiles.quick(app,{name:'Seed',namespace:'sample',author:'Tests',scripts:true});
      const bytes=await mod.mobileBackup(app.project);
      let binary='';
      for(const b of bytes)binary+=String.fromCharCode(b);
      return btoa(binary);
    }""")
    with ZipFile(BytesIO(b64decode(backup))) as z:
        assert z.testzip() is None
        assert 'config.json' in z.namelist() and 'BP/scripts/main.js' in z.namelist()
        files = [(name, z.read(name).replace(b'Seed', b'Arrival') if name == 'config.json' else z.read(name))
                 for name in z.namelist()]

    def restore(data, name='Arrival'):
        return page.evaluate("""async ([encoded,name])=>{
          const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
          const file=new File([bytes],name+'.brproject');
          let error='';
          const before=app.project;
          try{await bridge.mobileOpenCopy(file)}catch(e){error=String(e.message)}
          return {error,count:app.projects.length,same:before===app.project,
            imported:await app.fileSystem.fileExists('import/config.json')};
        }""", [b64encode(data).decode('ascii'), name])

    cases = [
        ['../outside.txt'], ['/absolute.txt'], ['C:/root/example'], ['dir\\windows.js'],
        ['nested/./file'], ['nested/../file'], ['BP//example.txt'], ['BP/aUX.json'],
        ['duplicate', 'duplicate'], ['case/child', 'Case/other'], ['case', 'Case'],
        ['café', 'cafe\u0301'], ['dir', 'dir/child'], ['trailing.'], ['trailing '],
        ['__proto__'], ['nested/constructor'], ['a'*256],
    ]
    for names in cases:
        data = archive([*files, *((name, b'x') for name in names)])
        # ZipInfo on Windows normalizes the separator at creation time.
        if names == ['dir\\windows.js']:
            data = data.replace(b'dir/windows.js', b'dir\\windows.js')
        result = restore(data)
        assert '.brproject' in result['error'] and result['same'] and result['count'] == 1, (names, result)
        assert not result['imported'], (names, 'must validate before the first write')
    inconsistent = archive(files+[('safe.txt', b'ok')])
    end = inconsistent.rfind(b'safe.txt')
    assert end >= 0
    result = restore(inconsistent[:end]+b'../a.txt'+inconsistent[end+8:])
    assert '.brproject' in result['error'] and result['same'] and not result['imported'], result
    # Backup path collisions are caught before serialization too.
    assert page.evaluate("""async()=>{
      const folder={async *values(){
       for(const name of ['config.json','Note.txt','NOTE.txt'])
        yield {name,kind:'file',getFile:async()=>new File(['data'],name)};
      }};
      try{await bridge.mobileBackup({baseDirectory:folder})}catch(e){return e.message.includes('.brproject')}
      return false;
    }""")
    print('Rejected unsafe members, conflicting directory and file names, and unsafe backup.')
    source = 'export const handoff = "🌉 ¡Hola!";\r\n'.encode()
    files.append(('BP/scripts/transfer/greeting.js', source))
    for prefix, name, count in [('', 'Arrival', 2), ('projects/Legacy/', 'Legacy', 3)]:
        valid = archive([(prefix+k, v.replace(b'Arrival', name.encode()) if k == 'config.json' else v)
                         for k, v in files])
        result = restore(valid, name)
        assert not result['error'] and result['count'] == count and not result['same'], result
        assert page.evaluate("""async()=>await (await app.project.fileSystem.readFile(
            'BP/scripts/transfer/greeting.js')).text()""") == source.decode()
    print('Restored regular and legacy project backups without changing UTF-8 or CRLF.')
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    main(check)
