"""Compile the two-block fixture in isolated Superior Bridge browser profiles.

From the checkout root on Windows with Playwright and CHROME set:
  python quality/custom-world.py mobile.apk portable.zip --bds build/qa18/bds

Use only trusted local builds. Skip --bds for an export-only check. This test
never opens a client world. The local BDS 1.26.71.1 sandbox does not exercise
the player's inventory, manual placement, textures or chat visibility.
"""
import argparse
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import threading
import time
from zipfile import ZipFile

import browser

MESSAGE = '[SB19] OK - B / dr:music_producer'
SCRIPT = '''import { system, world } from "@minecraft/server";
system.beforeEvents.startup.subscribe(event => {
  event.blockComponentRegistry.registerCustomComponent("dr:music_producer", {
    onPlace() {
      system.run(() => {
        const message = "[SB19] OK - B / dr:music_producer";
        world.sendMessage(message);
        console.warn(message);
      });
    }
  });
});
'''
SETUP = r"""async script=>{
 const api=await import('/assets/main-eeb31a7b.js');
 const app=await api.A.getApp();
 await app.projectManager.projectReady.fired;
 await CreationFiles.quick(app,{name:'SB19',namespace:'sb19',author:'IMe',scripts:true});
 const pr=app.project,fs=pr.fileSystem;
 const write=async (path,data)=>{
  await fs.getDirectoryHandle(path.slice(0,path.lastIndexOf('/')),{create:true});
  await fs.writeFile(path,typeof data==='string'||path.endsWith('.png')?data:JSON.stringify(data,null,2));
 };
 for(const pack of ['BP','RP']){
  const path=pack+'/manifest.json';
  const m=await fs.readJSON(path);
  m.header.min_engine_version=[1,21,100];
  // This isolated example only needs the server module. A fresh Quick Start
  // project may also opt in to server-ui from a newer target.
  if(pack==='BP')m.dependencies=m.dependencies.filter(d=>d.module_name!=='@minecraft/server-ui');
  for(const d of m.dependencies||[])if(d.module_name==='@minecraft/server')d.version='2.0.0';
  await write(path,m);
  if(pack==='BP')await write(pack+'/'+m.modules.find(x=>x.type==='script').entry,script);
 }
 const atlas={resource_pack_name:'sb19',texture_name:'atlas.terrain',texture_data:{}};
 const client={format_version:[1,1,0]};
 for(const [key,color] of [['control','164ef4ff'],['prueba','19ca57ff']]){
  const id='sb19:'+key,texture='sb19_'+key;
  const components={'minecraft:geometry':'minecraft:geometry.full_block',
    'minecraft:material_instances':{'*':{texture,render_method:'opaque'}}};
  if(key==='prueba')components['dr:music_producer']={};
  await write('BP/blocks/'+key+'.json',{format_version:'1.21.100','minecraft:block':{
    description:{identifier:id,menu_category:{category:'construction'}},components}});
  atlas.texture_data[texture]={textures:'textures/blocks/'+texture};
  await write('RP/textures/blocks/'+texture+'.png',MobileArt.png({art:color.repeat(256)},'block'));
  client[id]={sound:'stone'};
 }
 await write('RP/textures/terrain_texture.json',atlas);
 await write('RP/blocks.json',client);
 await pr.refresh();
 window.probe={};
 probe.result=api.mobileCompile(pr,true);
 probe.result.then(()=>{probe.ended=true},e=>{probe.error=String(e)});
}"""


def compile_pack(page, pc, out, locale):
    page.set_default_timeout(60000)
    page.evaluate(SETUP, SCRIPT)
    page.wait_for_function("probe.error || probe.ended || document.querySelector('[data-block-review]')?.shadowRoot.querySelector('dialog[open]')")
    assert not page.evaluate('probe.error||probe.ended'), page.evaluate('probe.error||probe.ended')
    review = page.locator('[data-block-review]')
    print('Review', review.locator('dialog').inner_text()[:680])
    assert not review.locator('.warning').count()
    review.locator('dialog button').last.click()
    encoded = page.evaluate('async()=>btoa(Array.from(await probe.result,b=>String.fromCharCode(b)).join(""))')
    return base64.b64decode(encoded)


def verify(data):
    packs = {'BP':{},'RP':{}}
    with ZipFile(io.BytesIO(data)) as z:
        assert len(z.namelist()) < 80 and sum(f.file_size for f in z.infolist()) < 2*1024**2
        assert z.testzip() is None
        for name in z.namelist():
            if name.endswith('/'):
                continue
            m = re.fullmatch(r'SB19 (BP|RP)/([a-zA-Z0-9_./-]+)',name)
            assert m and not any(p in ('', '.', '..') for p in m[2].split('/')),name
            assert m[2] not in packs[m[1]]
            packs[m[1]][m[2]] = z.read(name)
    bp,rp = packs['BP'],packs['RP']
    manifest = json.loads(bp['manifest.json'])
    assert manifest['header']['min_engine_version']==[1,21,100]
    assert [m['entry'] for m in manifest['modules'] if m['type']=='script']==['scripts/main.js']
    assert [d['version'] for d in manifest['dependencies'] if d.get('module_name')=='@minecraft/server']==['2.0.0']
    assert all(d.get('module_name') in (None,'@minecraft/server') for d in manifest['dependencies'])
    assert bp['scripts/main.js']==SCRIPT.encode()
    assert [n for pack in (bp,rp) for n in pack if n.lower().endswith(('.js','.mjs','.ts'))]==['scripts/main.js']
    atlas=json.loads(rp['textures/terrain_texture.json'])['texture_data']
    for name in ('control','prueba'):
        b=json.loads(bp['blocks/'+name+'.json'])['minecraft:block']
        assert b['description']['identifier']=='sb19:'+name
        assert b['description']['menu_category']['category']=='construction'
        assert b['components'].get('dr:music_producer')==({} if name=='prueba' else None)
        key=b['components']['minecraft:material_instances']['*']['texture']
        assert rp[atlas[key]['textures']+'.png'].startswith(b'\x89PNG')
    return packs


def stage(path, qa, packs):
    # Same pinned binary and private server settings as v3/ai-server.py.
    # Hard-link immutable server data only. Never stage an existing world.
    server = path.resolve(strict=True)
    binary = server / 'bedrock_server.exe'
    digest=hashlib.sha256()
    with binary.open('rb') as f:
        for chunk in iter(lambda:f.read(262144),b''):
            digest.update(chunk)
    if os.name!='nt' or digest.hexdigest()!=(
            'b291c6ad67f821e3fedef46a0b6f11a18c9168de7b4f321c7db8d69ad3680cd0'):
        raise RuntimeError('Expected the pinned Windows Bedrock Dedicated Server 1.26.71.1')
    os.link(binary,qa/binary.name)
    for folder in ('data','definitions','behavior_packs','resource_packs'):
        for child in (server/folder).iterdir():
            if folder.endswith('_packs') and not child.name.startswith('vanilla') and child.name not in (
                    'server_library','server_ui_library','server_editor_library'):
                continue
            dest=qa/folder/child.name
            dest.parent.mkdir(parents=True,exist_ok=True)
            if child.is_dir():
                shutil.copytree(child,dest,copy_function=os.link)
            else:
                os.link(child,dest)
    for name in ('profanity_filter.wlist','packetlimitconfig.json'):
        shutil.copyfile(server/name,qa/name)
    world=qa/'worlds'/qa.name
    world.mkdir(parents=True)
    for kind,key in [('behavior','BP'),('resource','RP')]:
        folder=qa/(kind+'_packs')/qa.name
        for rel,data in packs[key].items():
            dest=(folder/rel).resolve()
            assert dest.is_relative_to(folder) and not dest.exists()
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(data)
        header=json.loads(packs[key]['manifest.json'])['header']
        active=[{'pack_id':header['uuid'],'version':header['version']}]
        (world/f'world_{kind}_packs.json').write_text(json.dumps(active),encoding='utf8')
    config=qa/'config'/'default'
    config.mkdir(parents=True)
    (config/'permissions.json').write_text('{"allowed_modules":["@minecraft/server","@minecraft/common"]}')
    (qa/'allowlist.json').write_text('[]')
    (qa/'permissions.json').write_text('[]')
    port=54000+2*secrets.randbelow(4500)
    props={'server-name':qa.name,'level-name':qa.name,'enable-lan-visibility':'false','gamemode':'creative',
           'online-mode':'true','allow-list':'true','allow-cheats':'true','max-players':'1',
           'server-port':str(port),'server-portv6':str(port+1),'pause-when-empty-seconds':'-1',
           'content-log-file-enabled':'false','content-log-console-output-enabled':'true',
           'emit-server-telemetry':'false','allow-inbound-script-debugging':'false',
           'allow-outbound-script-debugging':'false','script-debugger-auto-attach':'disabled'}
    (qa/'server.properties').write_text(''.join(f'{k}={v}\n' for k,v in props.items()),encoding='utf8')


def exercise(qa):
    conf=(qa/'server.properties').read_text('utf8').splitlines()
    assert all(v in conf for v in ('allow-list=true','online-mode=true','enable-lan-visibility=false'))
    assert json.loads((qa/'allowlist.json').read_text('utf8'))==[]
    lines=[]
    proc=subprocess.Popen([str(qa/'bedrock_server.exe')],cwd=qa,stdin=subprocess.PIPE,stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT,encoding='utf8',errors='replace',creationflags=subprocess.CREATE_NO_WINDOW)
    def collect():
        for line in proc.stdout:
            lines.append(line.rstrip())
    reader=threading.Thread(target=collect,daemon=True)
    reader.start()
    def waitfor(needle,start=0,timeout=10):
        deadline=time.monotonic()+timeout
        while time.monotonic()<deadline and proc.poll() is None:
            if any(needle in line for line in lines[start:]):
                return True
            time.sleep(.1)
        return False
    def send(command):
        lines.append('>> '+command)
        proc.stdin.write(command+'\n')
        proc.stdin.flush()
        time.sleep(.5)
    try:
        assert waitfor('Server started',timeout=120),lines[-10:]
        assert not any(' ERROR]' in line for line in lines),[l for l in lines if ' ERROR]' in l][:3]
        send('tickingarea add circle 0 270 0 1 sb191 true')
        for _ in range(60):
            start=len(lines)
            send('testforblock 0 270 0 air')
            if waitfor('Successfully found the block at 0,270,0.',start,.5):
                break
        else:
            raise AssertionError(lines[-12:])
        for x,name in enumerate(('control','prueba')):
            start=len(lines)
            send(f'setblock {x} 270 0 sb19:{name}')
            send(f'testforblock {x} 270 0 sb19:{name}')
            assert waitfor(f'Successfully found the block at {x},270,0.',start,3),lines[-14:]
            if x:
                assert waitfor(MESSAGE,start,4),lines[-14:]
            else:
                assert not any(MESSAGE in l for l in lines)
    finally:
        if proc.poll() is None:
            send('stop')
            try:
                proc.wait(timeout=25)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()
        reader.join(3)
        (qa/'evidence.log').write_text('\n'.join(lines)+'\n',encoding='utf8')
    assert not proc.returncode and sum(MESSAGE in l for l in lines)==1
    # Air probes may precede chunk readiness. No other errors are accepted.
    errors=[s for s in lines if ' ERROR]' in s and not s.endswith('Cannot test for block outside of the world')]
    assert not errors,errors[:3]
    print('BDS verified both block IDs and one server-side onPlace message for B.')


def main():
    if not __debug__:
        raise RuntimeError('Assertions must be enabled')
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mobile',type=Path,nargs='?',default=Path('app/assets'))
    parser.add_argument('portable',type=Path,nargs='?')
    parser.add_argument('--bds',type=Path)
    args=parser.parse_args()
    base=Path('build/qa191/world').resolve()
    browser.exercise=compile_pack
    with browser.sync_playwright() as pw:
        for pc,path in enumerate((args.mobile,args.portable)):
            if not path:
                continue
            qa=base/(('pc' if pc else 'mobile')+'-'+secrets.token_hex(4))
            qa.mkdir(parents=True,exist_ok=False)
            print(path.name,qa.name,flush=True)
            data=browser.run(pw,path,bool(pc),qa)
            packs=verify(data)
            addon=qa/'SB19_Prueba_Bloques.mcaddon'
            addon.write_bytes(data)
            print(addon,hashlib.sha256(data).hexdigest(),flush=True)
            if args.bds:
                stage(args.bds,qa,packs)
                exercise(qa)


if __name__=='__main__':
    main()
