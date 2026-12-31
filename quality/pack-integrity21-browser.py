"""Run against actual fflate in the shipped APK and portable ZIP. Never read user projects."""
from pathlib import Path
import os,sys
from contextlib import nullcontext
from urllib.parse import urlsplit,unquote
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

CHECK=r"""async()=>{
 const {aq:liveZip}=await import('/assets/vendor-c4bd9d6f.js');
 const {verifyArchive}=await import('/pack-integrity.js');
 const zip=(data,level=6)=>new Promise((ok,no)=>liveZip(data,{level},(e,r)=>e?no(e):ok(r)));
 const id=n=>'9acfa1c3-75f2-441f-9800-00110213000'+n, v=[1,0,1];
 const text=s=>new TextEncoder().encode(s);
 const manifest=n=>text(JSON.stringify({format_version:2,
  header:{name:'Sample',description:'Test',uuid:id(n),version:v,min_engine_version:[1,26,70]},
  modules:[{uuid:id(n+1),version:v,type:n===1?'data':'resources'}],
  dependencies:[{uuid:id(n===1?3:1),version:v}]}));
 const pixel=new Uint8Array(1048576);pixel[3456]=244;
 const one={'manifest.json':manifest(1),'functions/test.mcfunction':text('say Hello')};
 const two={'manifest.json':manifest(3),'textures/example.png':pixel,'texts/test 01.lang':text('header=x')};
 const folders={},files=new Map();
 for(const [kind,pack] of Object.entries({BP:one,RP:two}))for(const [name,data] of Object.entries(pack)){
  files.set(kind+'/'+name,data);
  folders['Édition '+kind+'/'+name]=data;
 }
 const flat=await zip(folders),single=await zip(one),nested=await zip({'BP.mcpack':await zip(one,4),'RP.mcpack':await zip(two,4)},0);
 for(const mode of [false,true]){
  if(mode)globalThis.DecompressionStream=undefined;
  await verifyArchive(flat,folders);
  await verifyArchive(single,one);
  await verifyArchive(nested,files,{nested:true});
 }
 const damaged=flat.slice();
 damaged[50]^=32;
 try{await verifyArchive(damaged,folders);throw Error('Corrupt data accepted')}
 catch(e){if(e.message!=='integrity')throw e}
 return [flat.length,single.length,nested.length];
}"""
def exercise(engine,source,pc):
    site='https://bridgepc.example/' if pc else 'https://appassets.androidplatform.net/'
    prefix='BridgePC/assets/' if pc else 'assets/'
    with ZipFile(source) if source.is_file() else nullcontext() as package:
        def intercept(req):
            if not req.request.url.startswith(site):return req.abort()
            path=unquote(urlsplit(req.request.url).path).lstrip('/')
            if not path:return req.fulfill(body='<!doctype html><title>Archive checks</title>',content_type='text/html')
            if '..' in Path(path).parts or not path.endswith('.js'):return req.abort()
            script=package.read(prefix+path) if package else (source/path).read_bytes()
            return req.fulfill(body=script,content_type='application/javascript')
        page=engine.new_page(service_workers='block')
        page.route('**/*',intercept)
        page.goto(site)
        sizes=page.evaluate(CHECK)
        page.close()
        assert all(s>0 for s in sizes)
        print('PASS',source.name,'real ZIP implementation, single, folders, nested, older engine fallback, corruption',sizes)

if __name__=='__main__':
    with sync_playwright() as pw:
        engine=pw.chromium.launch(executable_path=os.environ['CHROME'])
        exercise(engine,Path(sys.argv[1] if len(sys.argv)>1 else 'app/assets'),False)
        if len(sys.argv)>2:exercise(engine,Path(sys.argv[2]),True)
        engine.close()
