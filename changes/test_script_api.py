"""Run the shared Script API checks on prepared assets, APK or portable ZIP.

Run with Python Playwright and CHROME set to a Chromium-based executable.
User scripts are compiler inputs only. No operation starts a Minecraft server.
"""
import hashlib
import io
import json
import mimetypes
import os
from pathlib import Path
import sys
from zipfile import ZipFile
from urllib.parse import unquote, urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
MAIN = 'assets/main-eeb31a7b.js'
ORIGIN = 'https://bridgepc.example/'
TYPES = 'packages/minecraftBedrock/types/mobile/'


def verify(read):
    with ZipFile(io.BytesIO(read('packages.zip'))) as archive:
        refs = json.loads(archive.read(TYPES+'sources.json'))
        assert refs == json.loads((ROOT/'script-update/sources.json').read_text())
        defs = json.loads(archive.read('packages/minecraftBedrock/fileDefinitions.json'))
        rules = next(d['types'] for d in defs if d['id'] == 'gameTest')
        assert len(rules) == len(refs) >= 66
        for ref in refs:
            data = archive.read(TYPES+ref['file'])
            assert hashlib.sha256(data).hexdigest() == ref['dts_sha256'], ref['file']
            rule, = (r for r in rules if r['definition'] == 'types/mobile/'+ref['file'])
            assert rule['moduleName'] == ref['name']
            if ref['name'] not in ('@minecraft/common', '@minecraft/vanilla-data'):
                assert rule['requires'] == {'dependencies': [
                    {'module_name': ref['name'], 'version': ref['version']}]}
        assert b'interface Array<T>' in archive.read(TYPES+'ecmascript.d.ts')
        print('Verified', len(refs), 'type hashes, mappings and bundled ECMAScript types.')


def open_page(browser, read):
    page = browser.new_page(viewport={'width': 840, 'height': 800}, locale='en-US',
                            service_workers='block')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept() if d.type == 'beforeunload' else d.dismiss())

    def route(r):
        url = r.request.url
        if not url.startswith(ORIGIN):
            return r.abort()
        path = unquote(urlparse(url).path).lstrip('/') or 'index.html'
        if '..' in path.split('/') or '\\' in path or ':' in path:
            return r.abort()
        try:
            content = read(path)
        except (KeyError, FileNotFoundError, IsADirectoryError):
            return r.fulfill(status=404)
        if path == MAIN:
            content += b'\n;globalThis.apiTest={app:d,monaco:M};'
        return r.fulfill(body=content, content_type=('application/javascript' if path.endswith('.js')
                         else mimetypes.guess_type(path)[0] or 'application/octet-stream'))

    page.context.route('**/*', route)
    page.goto(ORIGIN)
    page.wait_for_function('()=>window.apiTest?.app.instance?.projectManager && window.ScriptDiagnostics')
    return page, errors


def run(browser, read):
    verify(read)
    page, errors = open_page(browser, read)
    page.evaluate("""async()=>{
      const app=await apiTest.app.getApp();
      await app.projectManager.projectReady.fired;
      await CreationFiles.quick(app,{name:'Script check',namespace:'probe',author:'Tests',scripts:true});
      window.pr=app.project;
      window.main='BP/scripts/main.js';
      window.init=await pr.fileSystem.readJSON('BP/manifest.json');
      window.scan=async({version='2.12.0',extra=[],source,others=[],entry='scripts/main.js',none=false})=>{
       const manifest={...init,dependencies:[...extra]};
       if(!none)manifest.dependencies.push({module_name:'@minecraft/server',version});
       manifest.modules=init.modules.map(m=>m.type==='script'?{...m,entry}:m);
       const files=new Map([[main,source],...others]);
       const prior=JSON.stringify([manifest,[...files]]);
       const t=performance.now();
       const found=await ScriptDiagnostics.scan({files,manifest});
       if(prior!==JSON.stringify([manifest,[...files]]))throw Error('Unexpected edit');
       if(found.some(f=>f.code==='script.partial'))throw Error(JSON.stringify(found));
       return {ms:Math.round(performance.now()-t),found};
      };
    }""")

    def scan(source, **kwargs):
        print('Checking', kwargs.get('version','2.12.0'), source[:22], flush=True)
        return page.evaluate("""request=>Promise.race([scan(request),new Promise((_,reject)=>
          setTimeout(()=>reject(Error('No response from Script API worker')),50000))])""",
            dict(source=source, **kwargs))

    base = 'import { world as w } from "@minecraft/server";\r\n'
    js = base+'// Unicode 🌉\r\nw.beforeEvents.worldInitialize.subscribe(()=>{});\r\n'
    js += 'w.afterEvents.worldInitialize.subscribe(()=>{});\r\nw.beforeEvents.playerSpawn.subscribe(()=>{});\r\n'
    js += 'w.sendMessage(42);\r\nw.noSuchMethod();\r\n'
    first = scan(js)
    again = scan(js)
    assert first['found'] == again['found']
    print('First pass and repeated pass (ms)', first['ms'], again['ms'])
    events = [f for f in first['found'] if f['code'].startswith('script.event.')]
    assert len(events) == 3, first
    for event, replacement in zip(events, ['system.beforeEvents.startup', 'world.afterEvents.worldLoad',
                                           'world.afterEvents.playerSpawn']):
        assert replacement in event['solution'] and event['path'] == 'BP/scripts/main.js', event
    assert events[0]['line'] == 3 and events[0]['column'] == 16, events[0]
    assert any(f['code'].startswith('script.signature.') for f in first['found'])
    assert any(f['code'].startswith('script.member.') for f in first['found'])
    legacy = scan(base+'w.beforeEvents.worldInitialize.subscribe(()=>{});', version='1.19.0')
    assert legacy['found'] and all(f['severity'] == 'deprecated' for f in legacy['found']), legacy
    ok = base+'import {msg} from "./helpers/message.js";\r\nw.sendMessage(msg);\r\n'
    ok += 'w.afterEvents.playerSpawn.subscribe(event=>event.player.sendMessage(msg));\r\n'
    helper = ['BP/scripts/helpers/message.ts', 'export const msg:string="Olá, ¡mundo! 🌉";\r\n']
    skip = ['BP/commands/dash.js', 'invalid {{{'], ['BP/scripts/molang/ignored.js', 'invalid ) )']
    assert not scan(ok, others=[helper, *skip])['found']
    assert not scan(ok, others=[helper], none=True, extra=[{
        'uuid': 'b26a4d4c-afdf-4690-88f8-931846312678', 'version': [2, 12, 0]}])['found']
    assert scan(ok, others=[helper], version='2.99.0')['found'][0]['code'] == 'script.provisional'
    assert scan(ok, others=[helper], version='2.13.0-beta')['found'][0]['code'] == 'script.experimental'
    invalid = scan('import { nope } from "@minecraft/server";\nimport "./missing.js";\n',
                   others=[['BP/scripts/bad.ts', 'const num:number="invalid";']])['found']
    assert any(f['code'] == 'script.relative' and f['line'] == 2 for f in invalid), invalid
    assert any(f['code'].startswith('script.export.') for f in invalid), invalid
    assert any(f['path'].endswith('bad.ts') and f['code'].startswith('script.signature.')
               for f in invalid), invalid
    bad = scan(ok, none=True, entry='scripts/Missing.js')['found']
    for code in ('script.dependency', 'script.entry', 'script.relative.2307'):
        assert any(f['code'] == code for f in bad), bad
    dup = scan(base, extra=[{'module_name': '@minecraft/server', 'version': '1.19.0'},
                            {'module_name': '@minecraft/server-ui', 'version': '2.4.0'}])['found']
    assert {'script.duplicate', 'script.incompatible'} <= {f['code'] for f in dup}, dup
    assert scan('function(', version='2.0.0')['found'][0]['code'].startswith('script.syntax.')
    assert page.evaluate("""async()=>{
     const controller=new AbortController();
     controller.abort();
     try{await ScriptDiagnostics.scan({files:new Map(),signal:controller.signal})}
     catch(e){return e.name==='AbortError'}
     return false;
    }""")
    # Verify real Monaco selection on a script tab after scanning without a tab.
    print('Verifying Monaco types', flush=True)
    page.evaluate("""async()=>await pr.openFile(await pr.fileSystem.getFileHandle(main),{isTemporary:false}).then(()=>true)""")
    page.wait_for_function('()=>pr.typeLoader.currentTypeEnv===pr.absolutePath(main)')
    actual = page.evaluate("""async()=>{
     const ts=(await apiTest.monaco()).languages.typescript;
     const path='BP/manifest.json',result=[];
     for(const version of ['1.19.0','2.0.0','2.13.0-beta','2.99.0']){
      const updated={...init,dependencies:[{module_name:'@minecraft/server',version}]};
      const snapshot=await ScriptFiles.snapshot(pr);
      await ScriptJournal.commit(pr,snapshot,[{path,text:JSON.stringify(updated)}],[path]);
      await pr.typeLoader.setTypeEnv(pr.absolutePath(main),true);
      result.push(Object.keys(ts.javascriptDefaults.getExtraLibs())
       .filter(n=>n.includes('/mobile/server-')).map(s=>s.split('/').pop()));
     }
     return result;
    }""")
    assert actual == [[f'server-{v}.d.ts'] for v in ('1.19.0', '2.0.0', '2.13.0-beta', '2.12.0')], actual
    assert not errors, errors
    page.close()
    print('OK: offline script diagnostics, version-aware Monaco, beta, provisional, aliases, TS and JS.')


def main(check=run):
    if not __debug__:
        raise SystemExit('Enable Python assertions')
    paths = [Path(p).resolve() for p in sys.argv[1:]] or [ROOT/'app/assets']
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
        try:
            for path in paths:
                print(path.name)
                if path.is_dir():
                    check(browser, lambda name: (path/name).read_bytes())
                else:
                    with ZipFile(path) as z:
                        index, = (k for k in z.namelist() if k.endswith('assets/index.html'))
                        prefix = index[:-len('index.html')]
                        check(browser, lambda name: z.read(prefix+name))
        finally:
            browser.close()


if __name__ == '__main__':
    main()
