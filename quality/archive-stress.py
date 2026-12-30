"""Round-trip synthetic compiled data through the packaged Quick Deploy ZIP writer."""
from base64 import b64decode
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile

import browser


def exercise(page, pc, out, locale):
    page.evaluate("""async()=>{
      const enc=data=>new TextEncoder().encode(JSON.stringify(data))
      const input=new Map(),bp='643befbb-289e-48d1-9d61-c5456c9bc8ef',rp='903042cc-86a8-49af-a186-8ab6571503b8'
      for(const [key,id,mod,type] of [['BP',bp,'e070d77a-bceb-465b-bbb1-5ef11eb83d03','data'],
          ['RP',rp,'80ce3367-4b21-49a9-9257-5606c40bf01a','resources']]){
        input.set(key+'/manifest.json',enc({format_version:2,header:{uuid:id,version:[1,0,0]},
          modules:[{type,uuid:mod,version:[1,0,0]}],dependencies:key==='BP'?[{uuid:rp,version:[1,0,0]}]:[]}))
      }
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=64
      const ctx=canvas.getContext('2d')
      for(let i=0;i<512;i++){
        ctx.fillStyle='#'+(0x100000+i*251).toString(16)
        ctx.fillRect(0,0,64,64)
        input.set('RP/textures/blocks/a'+i+'.png',Uint8Array.from(atob(canvas.toDataURL().split(',')[1]),c=>c.charCodeAt(0)))
      }
      for(let i=0;i<2000;i++)input.set('BP/blocks/a'+i+'.json',enc({format_version:'1.26.50',
        'minecraft:block':{description:{identifier:'qa:a'+i},components:{'minecraft:tags':['qa:a'+i]}}}))
      let previous={}
      window.stressCycle=async()=>{
        const payload=LiveSync.deploy(input,previous)
        const bytes=new Uint8Array(await (await LiveSync.archive(payload.files)).arrayBuffer())
        previous=payload.versions
        const chunks=[]
        for(let i=0;i<bytes.length;i+=49152)chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+49152))))
        return chunks.join('')
      }
    }""")
    first = None
    for index in range(1, 4):
        buf = b64decode(page.evaluate('stressCycle()'), validate=True)
        hashes = {}
        with ZipFile(BytesIO(buf)) as archive:
            assert sorted(archive.namelist()) == ['BP.mcpack', 'RP.mcpack']
            for kind, count in [('BP', 2001), ('RP', 513)]:
                with ZipFile(BytesIO(archive.read(kind+'.mcpack'))) as pack:
                    assert pack.testzip() is None and len(set(pack.namelist())) == count == len(pack.namelist())
                    manifest = json.loads(pack.read('manifest.json'))
                    assert manifest['header']['version'] == [1, 0, index]
                    if kind == 'BP':
                        assert manifest['dependencies'][0]['version'] == [1, 0, index]
                    for path in pack.namelist():
                        if path != 'manifest.json':
                            hashes[kind+'/'+path] = sha256(pack.read(path)).digest()
        assert len(set(hashes.values())) == 2512
        assert first is None or first == hashes
        first = hashes
        print(locale, index, 'checked', len(hashes), 'distinct compiled files', len(buf), 'bytes')
    return first


if __name__ == '__main__':
    browser.exercise = exercise
    with browser.sync_playwright() as engine:
        phone = browser.run(engine, Path(sys.argv[1]), False, None)
        pc = browser.run(engine, Path(sys.argv[2]), True, None)
        assert phone == pc
        print('Both platforms preserved the same 2,000 definitions and 512 textures through three archives.')
