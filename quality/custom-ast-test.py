"""Verify isolated, cancellable, offline custom-component indexing in the real worker.

Run in the repository with Playwright and CHROME. Supply a final APK and
portable ZIP or leave both off to test the prepared app/assets directory.
"""
import json
import os
from pathlib import Path
import sys
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://bridgepc.example/'
CHECK = r"""async (guardian)=>{
 const V=ScriptDiagnostics.registrations;
 const src='import {system} from "@minecraft/server"; system.beforeEvents.startup.subscribe(e=>{e.blockComponentRegistry.registerCustomComponent("dr:ns",{onPlace(){}})})';
 const main='Pack Root/code/start.js';
 const next='Pack Root/code/next.js';
 const files=new Map([[main,src],[next,'export {};']]);
 const count={};
 const run=async (entries=[main],options={})=>V({files,entries,...options});
 const t=performance.now(),empty=await run([next]),active=await run(),first=performance.now()-t;
 const c=performance.now();
 const cached=await run(),elapsed=performance.now()-c;
 const aborted=new AbortController();
 const started=run([main],{context:{target:'1.26.20'},signal:aborted.signal});
 aborted.abort();
 let cancel=false;
 try{await started}catch(e){cancel=e.name==='AbortError'}
 const other=await run([main],{context:{target:'1.26.20'}});
 files.set(main,'import "./next.js"');
 const noBody=await run();
 files.set(next,src);
 const imported=await run();
 const pack=new Map([...guardian,[main,src]]);
 const vg=await V({files:pack,entries:[main,'Vigia BP/scripts/main.js']});
 files.set(next,null);
 const unreadable=await run();
 files.set(next,'x'.repeat(2097153));
 const large=await run();
 const many=new Map([...guardian]);
 for(let i=0;i<500;i++)many.set('Vigia BP/scripts/copy'+i+'.js','export const n='+i+';');
 many.set('Vigia BP/scripts/registration.js',src);
 many.set('Vigia BP/scripts/main.js',many.get('Vigia BP/scripts/main.js')+'\nimport "./registration.js"');
 let turns=0;
 const timer=setInterval(()=>turns++,10),start=performance.now();
 const stress=await V({files:many,entries:['Vigia BP/scripts/main.js']});
 clearInterval(timer);
 return {empty,active,cached,other,cancel,noBody,imported,vg,unreadable,large,stress,turns,
         startMs:Math.round(first),cacheMs:Math.round(elapsed),stressMs:Math.round(performance.now()-start)};
}"""


def run(browser, read):
    files = ['script-diagnostics.js', 'script-worker.js', 'custom-ast.js',
             'assets/ts.worker-84318135.js']
    page = browser.new_page(service_workers='block')
    def route(r):
        path = r.request.url.removeprefix(ORIGIN)
        if not path:
            return r.fulfill(body='<script src="script-diagnostics.js"></script>',content_type='text/html')
        if path in files:
            return r.fulfill(body=read(path),content_type='application/javascript')
        return r.abort()
    page.context.route('**/*', route)
    page.goto(ORIGIN)
    with ZipFile(ROOT/'examples/VigiaScript.mcaddon') as z:
        guardian = [[n,z.read(n).decode()] for n in z.namelist() if n.endswith('.js')]
    result = page.evaluate(CHECK, guardian)
    page.close()
    for key in ('active', 'cached', 'other', 'imported', 'vg', 'stress'):
        item = result[key]
        assert not item['incomplete'] and len(item['records']) == 1, (key,item)
        rec, = item['records']
        assert rec['id'] == 'dr:ns' and rec['reachable'] and rec['phase'] == 'startup', rec
    assert not result['empty']['records'][0]['reachable']
    assert not result['noBody']['records']
    assert result['unreadable']['reason'] == 'unreadable'
    assert result['large']['reason'] == 'limit'
    assert result['cancel'] and result['turns'] > 0, result
    print(json.dumps({k:v for k,v in result.items() if k.endswith('Ms') or k=='turns'}))


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Assertions must be enabled')
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROME'))
        for path in [Path(p) for p in sys.argv[1:]] or [ROOT/'app/assets']:
            print(path.name,flush=True)
            if path.is_dir():
                run(browser, lambda n:(path/n).read_bytes())
            else:
                with ZipFile(path) as z:
                    name, = (n for n in z.namelist() if n.endswith('assets/script-worker.js'))
                    prefix = name.removesuffix('script-worker.js')
                    run(browser, lambda n:z.read(prefix+n))
        browser.close()
