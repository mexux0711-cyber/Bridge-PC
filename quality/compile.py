"""Exercise the actual packaged Dash worker and Live Compiler in offline Chromium."""
from pathlib import Path
import sys, mimetypes
from zipfile import ZipFile
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import transfer9

EXERCISE=r"""async ()=>{
 const {A,liveZip}=await import('/assets/main-eeb31a7b.js');
 const app=await A.getApp();
 await app.projectManager.projectReady.fired;
 const events=[];
 const listen=LiveCompiler.onChange(reason=>events.push(reason));
 await CreationFiles.quick(app,{name:'Compiler Proof',namespace:'sync',author:'IMe',scripts:true});
 // Project creation can resolve before the background start-up build has
 // finished reading source files. Wait for its real readiness events before
 // deliberately overwriting, renaming and deleting the fixtures.
 const ready=async()=>{
  await app.projectManager.projectReady.fired;
  const service=app.project.compilerService;
  if(!app.project.isVirtualProject)await (await service.completedStartUp).fired;
 };
 await ready();
 const project=app.project,fs=project.fileSystem;
 const ensure=(test,why)=>{if(!test)throw Error('Failed '+why)};
 const text=(files,key)=>new TextDecoder().decode(files.get(key));
 const compile=async (full=false)=>{
  try{return await LiveCompiler.build(full)}catch(e){
   throw Error(JSON.stringify({e:e.message,stack:e.cause?.stack,events,key:LiveCompiler.project()}))
  }
 };
 const key=LiveCompiler.project();
 ensure(key&&key.includes(project.projectPath)&&events.includes('project'),'project identity');
 const ts='BP/scripts/speed.ts',js='BP/scripts/speed.js';
 const source='export const speed: number = 1;';
 await fs.writeFile(ts,source);
 await fs.mkdir('builds/dist',{recursive:true});
 await fs.writeFile('builds/dist/keep.txt','previous production build');
 for(const dir of ['BP/entities','RP/models/entity','RP/textures/blocks','BP/functions','BP/node_modules'])await fs.mkdir(dir,{recursive:true});
 await fs.writeJSON('BP/entities/owl.json',{format_version:'1.26.50','minecraft:entity':{description:{identifier:'sync:owl'},components:{'minecraft:timer':{time:{min:2,max:4}}}}});
 await fs.writeJSON('RP/models/entity/owl.geo.json',{format_version:'1.12.0','minecraft:geometry':[]});
 await fs.writeFile('RP/textures/blocks/red.png',new Uint8Array([137,80,78,71,13,10,26,10]));
 await fs.writeFile('BP/functions/activity.mcfunction','say Active');
 // Simulate a writer holding a Chromium swap file open across a full scan.
 const temp='BP/functions/activity.mcfunction.crswap';
 await fs.writeFile(temp,'temporary data');
 await fs.writeFile('BP/functions/crswap-safe.mcfunction','say Keep');
 ensure(!(await fs.readdir('BP/functions')).some(entry=>(entry.name??entry).endsWith('.crswap')),'swap file in directory scan');
 const card={...FlowModel.template('welcome'),slug:'hello',namespace:'sync'};
 const change=await CreationFiles.plan(project,'script',card);
 await CreationFiles.commit(project,change.ops);
 ensure(events.includes('save'),'node workshop save hook');
 await fs.writeFile('BP/node_modules/secret.js','broken!!!');
 const before=await fs.readFile('BP/manifest.json').then(f=>f.text());
 await project.updateFile(project.absolutePath(ts));
 ensure(events.filter(e=>e==='save').length>=2,'editor save hook');
 let output=await compile(true);
 ensure(![...output.keys()].some(k=>k.endsWith('.crswap')),'swap file in live output');
 ensure(text(output,'BP/functions/crswap-safe.mcfunction')==='say Keep','normal file omitted');
 ensure((await (await fs.readFile(temp)).text())==='temporary data','source swap file changed');
 // Keep the fixture in place for the incremental build and refresh below.
 ensure(output.has(js)&&!output.has(ts)&&!text(output,js).includes(': number'),'transpiled TS');
 ensure(output.has('RP/manifest.json')&&output.has('BP/manifest.json'),'both manifests');
 ensure(text(output,'BP/entities/owl.json').includes('sync:owl')&&output.has('RP/models/entity/owl.geo.json'),'entity and model');
 ensure(output.get('RP/textures/blocks/red.png')?.length===8&&text(output,'BP/functions/activity.mcfunction').includes('Active'),'binary and function');
 ensure(![...output.keys()].some(k=>k.includes('node_modules')),'no development dependencies');
 ensure(text(output,'BP/scripts/taller_hello.js').includes('playerSpawn')&&text(output,'BP/scripts/main.js').includes('taller_hello.js'),'generated graph');
 ensure(![...output.keys()].some(k=>k.includes('keep.txt')),'no stale build');
 ensure((await fs.readFile('builds/dist/keep.txt').then(f=>f.text()))==='previous production build','isolated output');
 ensure((await fs.readFile('BP/manifest.json').then(f=>f.text()))===before,'manifest source unchanged');
 await fs.writeFile(ts,'export const speed: number = 6;');
 const hot=await compile();
 ensure(LiveCompiler.incremental()&&text(hot,js).includes('6'),'incremental');
 ensure(hot.size===output.size&&hot.get('RP/textures/blocks/red.png')===output.get('RP/textures/blocks/red.png'),'unchanged bytes reused');
 const cold=await compile(true);
 ensure(!LiveCompiler.incremental()&&text(hot,js)===text(cold,js),'hot and cold results');
 const zip=await new Promise((ok,no)=>liveZip(Object.fromEntries(cold),{level:6},(e,v)=>e?no(e):ok(v)));
 ensure(zip[0]===80&&zip[1]===75,'zip');
 await fs.writeFile(ts,'export const = ;');
 let failure=false;
 try{await LiveCompiler.build()}catch(e){failure=e.message==='compile'}
 ensure(failure,'invalid source refused');
 await fs.unlink(ts);
 await fs.writeFile('BP/scripts/other.js','export const valid = true;');
 const renamed=await compile();
 ensure(renamed.has('BP/scripts/other.js')&&!renamed.has(js),'no stale script');
 await fs.unlink('BP/node_modules/secret.js');
 await project.refresh();
 ensure(events.includes('refresh'),'in-editor refresh hook');
 ensure((await (await fs.readFile(temp)).text())==='temporary data','refresh changed the source swap file');
 await fs.unlink(temp);
 const service=app.comMojang,manager=app.projectManager,original=manager.recompileAll;
 let guard=false;
 try{
  manager.recompileAll=async()=>{guard=!service.hasComMojang&&!service.hasComMojangHandle};
  service._hasComMojang=true;service._hasComMojangHandle=true;
  try{await LiveCompiler.build();ensure(false,'legacy')}catch(e){ensure(e.message==='conflict','legacy conflict')}
  await LiveCompiler.unlinkLegacy();
  ensure(guard,'old destination detached before recompile');
 }finally{manager.recompileAll=original}
 const oldKey=LiveCompiler.project();
 const watch=async()=>{
  LiveCompiler.watch(true);
  try{
   await new Promise(resolve=>setTimeout(resolve,600));
   await fs.writeFile('BP/functions/activity.mcfunction','say New external change');
   for(let n=0;n<60&&!events.includes('watch');n++)await new Promise(resolve=>setTimeout(resolve,200));
   ensure(events.includes('watch'),'watch metadata');
  }finally{LiveCompiler.watch(false)}
 };
 if(!project.baseDirectory.isVirtual)await watch();
 await CreationFiles.quick(app,{name:'Other Project',namespace:'other',author:'IMe',scripts:false});
 await ready();
 ensure(LiveCompiler.project()!==oldKey,'separate key');
 await app.projectManager.selectProject(project.name);
 await ready();
 ensure(LiveCompiler.project()===oldKey,'same key');
 listen();
 return {files:output.size,events,hot:true,rename:true,isolated:true,blockedInvalid:true,legacy:true};
}"""

def run(pw,source,pc):
    site='https://bridgepc.example/' if pc else transfer9.SITE
    name='BridgePC/assets/' if pc else 'assets/'
    archive=ZipFile(source) if source.is_file() else None
    def route(req):
        if not req.request.url.startswith(site):return req.abort()
        path=unquote(urlsplit(req.request.url).path).lstrip('/') or 'index.html'
        if '..' in Path(path).parts:return req.abort()
        try:data=archive.read(name+path) if archive else (source/path).read_bytes()
        except (KeyError,FileNotFoundError):return req.fulfill(status=404)
        return req.fulfill(body=data,content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')
    browser=pw.chromium.launch(executable_path=str(transfer9.CHROME))
    p=browser.new_page(locale='en-US',has_touch=not pc,is_mobile=not pc,service_workers='block')
    p.set_default_timeout(30000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack or str(e)))
    p.route('**/*',route)
    if not pc:p.add_init_script(transfer9.ANDROID)
    try:
        p.goto(site+'index.html',timeout=60000)
        p.wait_for_function('!!globalThis.LiveCompiler && !!globalThis.openWorkshop')
        result=p.evaluate(EXERCISE)
        print(source.name,result,flush=True)
        assert not errors,errors
        return result
    finally:
        if errors:print('Runtime errors',errors[:4])
        browser.close()
        if archive:archive.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        a=run(pw,Path(sys.argv[1] if len(sys.argv)>1 else 'app/assets'),False)
        if len(sys.argv)>2:
            b=run(pw,Path(sys.argv[2]),True)
            assert a==b,(a,b)
