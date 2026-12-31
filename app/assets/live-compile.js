// Superior Bridge · IMe and hirxs · GPL-3.0
// This script is loaded in both the editor and its isolated Dash worker.
(() => {
'use strict';
const fail=(reason='compile')=>{throw Error(reason)};
const kinds={behaviorPack:'BP',resourcePack:'RP'};
const blocked=part=>!part||part.startsWith('.')||/[\\:\0]/.test(part)||
 /^(builds|node_modules|extensions|__proto__|prototype|constructor)$/i.test(part);
const uuid=m=>String(m?.header?.uuid||'').toLowerCase();
const ignored=path=>path.split('/').some(blocked);

async function eachBatch(paths,action){
 for(let i=0;i<paths.length;i+=12)await Promise.all(paths.slice(i,i+12).map(action));
}

// Normal export and live deployment share one isolated compile. It cannot read a previous builds/dist
// tree, clear a development directory or mutate the project manifest.
if(typeof document==='undefined'){
 const digest=async file=>{
  const chunks=[];
  for(let i=0;i<file.size;i+=4194304){
   const hash=await crypto.subtle.digest('SHA-256',await file.slice(i,i+4194304).arrayBuffer());
   chunks.push(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join(''));
  }
  return file.size+':'+chunks.join('.');
 };
 async function inputs(fs,project,config,parse){
  const source=new Map(),hashes=new Map(),packs=new Map();
  const configPath=project+'/config.json';
  source.set(configPath,config);
  const settings=parse(await config.text());
  const roots=Object.entries(settings.packs||{});
  let total=0;
  if(!Array.isArray(settings.compiler?.plugins)||!roots.length)fail();
  async function walk(path){
   for(const entry of await fs.readdir(path)){
    if(blocked(entry.name)||(entry.kind==='file'&&entry.name.endsWith('.crswap')))continue;
    const name=path+'/'+entry.name;
    if(entry.kind==='directory')await walk(name);
    else if(entry.kind==='file'){
     if(source.size>=30001)fail('limit');
     source.set(name,null);
    }
   }
  }
  for(const [kind,base] of roots){
   if(!Object.hasOwn(kinds,kind)||typeof base!=='string')fail();
   const rel=base.replace(/^\.\//,'').replace(/\/$/,'');
   if(ignored(rel))fail();
   const root=project+'/'+rel;
   if([...packs].some(([dir])=>root===dir||root.startsWith(dir+'/')||dir.startsWith(root+'/')))fail();
   packs.set(root,kinds[kind]);
   await walk(root);
  }
  await eachBatch([...source.keys()],async path=>{
   const file=source.get(path)||await fs.readFile(path);
   if(file.size>33554432||(total+=file.size)>268435456)fail('limit');
   source.set(path,file);
   hashes.set(path,await digest(file));
  });
  const identities=new Map();
  if([...source.keys()].some(p=>/\.ts$/i.test(p)&&!p.endsWith('.d.ts'))&&
   !settings.compiler.plugins.some(plugin=>['typeScript','esbuildTypeScript'].includes(Array.isArray(plugin)?plugin[0]:plugin)))fail();
  for(const [root,prefix] of packs){
   let id;
   try{id=uuid(parse(await source.get(root+'/manifest.json').text()))}catch{}
   if(!id||identities.has(id))fail('manifest');
   identities.set(id,prefix);
  }
  return {hashes,source,packs,identities,settings};
 }
 function hotScripts(cache,snapshot){
  if(!cache||cache.hashes.size!==snapshot.hashes.size)return null;
  const bp=[...snapshot.packs].find(([,type])=>type==='BP')?.[0];
  const paths=[];
  for(const [path,hash] of snapshot.hashes){
   // Generators and custom commands/components can read scripts without
   // registering dependencies. Rebuild those projects conservatively.
   if(/\.[jt]s$/i.test(path)&&!path.startsWith(bp+'/scripts/'))return null;
   if(hash===cache.hashes.get(path))continue;
   if(!cache.hashes.has(path)||!path.startsWith(bp+'/scripts/')||
    !/\.[jt]s$/.test(path)||/\/(molang|gametests)\/|\.d\.ts$/.test(path))return null;
   paths.push(path);
  }
  // Restrict incremental mode to ordinary scripts and the built-in pipeline.
  // Re-run all generator, configuration, rename and custom plugin changes.
  if(!paths.length||!snapshot.settings.compiler.plugins.every(plugin=>
   /^(generatorScripts|typeScript|entityIdentifierAlias|custom(Entity|Item|Block)Components|customCommands|mo[Ll]ang|formatVersionCorrection|simpleRewrite)$/.test(Array.isArray(plugin)?plugin[0]:plugin)))return null;
  return paths;
 }
 function staging(fs,snap,project,parse,cache){
  const output=project+'/builds/', writes=new Map(),statePath=project+'/.bridge/.dash.production.json';
  const errors=[],warnings=[];
  const report={superior:true,error(...details){errors.push(details[0])},
   log(){},warn(value){if(warnings.length<50)warnings.push(String(value).slice(0,400))},info(){},time(){},timeEnd(){}};
  const deny=()=>{report.error('Invalid compiler destination');fail()};
  const extra=path=>path.startsWith('extensions/')||path.startsWith(project+'/.bridge/extensions/');
  const input={
   async allFiles(path){
    return [...snap.source.keys()].filter(p=>p.startsWith(path.replace(/\/$/,'')+'/'));
   },
   async readdir(path){
    if(extra(path)||path==='extensions'||path===project+'/.bridge/extensions')return fs.readdir(path);
    const found=new Map();
    for(const file of await input.allFiles(path)){
     const [name,sub]=file.slice(path.length+1).split('/');
     found.set(name,{name,kind:sub?'directory':'file'});
    }
    return [...found.values()];
   },
   async readFile(path){
    if(snap.source.has(path))return snap.source.get(path);
    if(writes.has(path))return writes.get(path);
    if(extra(path)&&!path.split('/').includes('..'))return fs.readFile(path);
    fail();
   },
   async readJson(path){
    if(path===statePath&&cache)return cache.state;
    return parse(await (await input.readFile(path)).text());
   },
   async writeFile(path,data){
    if(!path.startsWith(output)||ignored(path.slice(output.length))||writes.has(path))deny();
    writes.set(path,new File([data],path.split('/').pop()));
   },
   async writeJson(path,data){
    if(path===statePath){input.state=structuredClone(data);return}
    return input.writeFile(path,JSON.stringify(data));
   },
   async copyFile(from,to,dest){
    const file=await input.readFile(from);
    return dest.writeFile(to,file);
   },
   async mkdir(path){if(!path.startsWith(output))deny()},
   async unlink(path){
    if(!path.startsWith(output))deny();
    for(const key of writes.keys())if(key===path||key.startsWith(path+'/'))writes.delete(key);
   },
   async directoryHasAnyFile(path){return !!(await input.allFiles(path)).length},
   async lastModified(path){return (await input.readFile(path)).lastModified}
  };
  return {input,report,errors,warnings,writes};
 }
 async function collect(staged,snap,cache,parse,validateScript){
  const folders=cache?new Map(cache.folders):new Map();
  for(const [path,file] of staged.writes){
   if(!path.endsWith('/manifest.json'))continue;
   const folder=path.slice(0,-'manifest.json'.length);
   const pack=snap.identities.get(uuid(parse(await file.text())));
   if(!pack||[...folders.values()].includes(pack))fail('manifest');
   folders.set(folder,pack);
  }
  if(folders.size!==snap.identities.size)fail('manifest');
  const output=new Map();
  const delta=new Set();
  await eachBatch([...staged.writes],async ([path,file])=>{
   const match=[...folders.keys()].filter(folder=>path.startsWith(folder));
   if(match.length!==1)fail();
   const key=folders.get(match[0])+'/'+path.slice(match[0].length);
   if(ignored(key)||delta.has(key))fail();
   if(cache&&!cache.paths.has(key))fail();
   delta.add(key);
   if(/\.json$/i.test(key))parse(await file.text());
   if(/\.ts$/i.test(key))fail();
   if(/^BP\/scripts\/.*\.js$/i.test(key))await validateScript(await file.text(),key);
   output.set(key,new Uint8Array(await file.arrayBuffer()));
  });
  if(cache&&!delta.size)fail();
  return {folders,output};
 }
 globalThis.superiorCompile=async (host,fs,make,options,parse,validateScript)=>{
  const project=options.config.slice(0,-'/config.json'.length);
  const snapshot=await inputs(fs,project,await fs.readFile(options.config),parse);
  const changed=options.full?null:hotScripts(host.snapshot,snapshot);
  const cache=changed?host.snapshot:null;
  host.snapshot=null;
  const staged=staging(fs,snapshot,project,parse,cache);
  const dash=await make(staged.input,staged.report);
  if(!dash.isCompilerActivated||staged.errors.length)fail();
  if(changed)await dash.updateFiles(changed,false);
  else await dash.build();
  if(staged.errors.length)fail();
  await dash.saveDashFile();
  const result=await collect(staged,snapshot,cache,parse,validateScript);
  host.snapshot={folders:result.folders,paths:cache?.paths||new Set(result.output.keys()),
   state:staged.input.state,hashes:snapshot.hashes};
  const names=[...result.folders].map(([folder,type])=>[type,folder.split('/').filter(Boolean).pop()]);
  const sources=[...snapshot.hashes].map(([path,digest])=>[path.slice(project.length+1),digest]);
  return {files:[...result.output],names,sources,warnings:staged.warnings,incremental:!!changed};
 };
 return;
}


let current=null,key=null,session=null,running=false,revision=0,timer,watching=false;
const listeners=new Set();
let baseline,monitoring=false,incremental=false,idle;
const emit=reason=>{
 for(const cb of listeners){
  try{Promise.resolve(cb(reason)).catch(error=>console.warn(error))}catch(error){console.warn(error)}
 }
};
const reset=()=>{
 clearTimeout(idle);revision++;session?.cancel?.();session?.worker.terminate();session=null;incremental=false;
};
const request=req=>new Promise((ok,no)=>{
 req.onsuccess=()=>ok(req.result);
 req.onerror=()=>no(req.error);
});
async function directoryKey(project){
 if(!project.requiresPermissions)return project.projectPath;
 // Native workspaces can contain identically named copies of the same pack.
 // Retain an opaque local ID for each browser handle, never its absolute path.
 const handle=project.baseDirectory;
 const req=indexedDB.open('superior.live.projects',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('directories',{autoIncrement:true});
 const db=await request(req);
 try{
  const store=()=>db.transaction('directories').objectStore('directories');
  const ids=await request(store().getAllKeys());
  for(const id of ids){
   const saved=await request(store().get(id));
   if(saved?.name===handle.name&&await handle.isSameEntry(saved))return id+':'+project.projectPath;
  }
  const id=await request(db.transaction('directories','readwrite').objectStore('directories').add(handle));
  return id+':'+project.projectPath;
 }finally{db.close()}
}
function identify(project,id){
 const packs=project.projectData?.contains||[];
 return JSON.stringify([id,...Object.keys(kinds).map(k=>packs.find(p=>p.id===k)?.uuid?.toLowerCase()||null)]);
}
function select(project){
 reset();watch(false);key=null;
 current=project?.isVirtualProject?null:project;
 globalThis.SBBlockAssist?.use(current);
 if(!current){emit('project');return}
 if(!project.requiresPermissions){key=identify(project,project.projectPath);emit('project');return}
 directoryKey(project).then(id=>{
  if(project===current){key=identify(project,id);emit('project')}
 }).catch(()=>{if(project===current)emit('project')});
}
function notify(project,reason){
 if(!current||project!==current)return;
 globalThis.SBBlockAssist?.invalidate(project);
 if(reason!=='watch')baseline=undefined;
 revision++;emit(reason);
}
function legacy(){
 return !!(current?.app.comMojang.hasComMojang||current?.app.comMojang.hasComMojangHandle);
}
async function build(full=false,exportProject=null){
 if(running)fail('busy');
 const project=current;
 if(!project||(exportProject?exportProject!==project:!key))fail('changed');
 if(!exportProject&&legacy())fail('conflict');
 clearTimeout(idle);
 const rev=revision;
 running=true;
 let timeout;
 try{
  const api=await import('/assets/main-eeb31a7b.js');
  if(current!==project||rev!==revision)fail('changed');
  if(!session)session=api.liveWorker();
  const active=session;
  const compile=async()=>{
   const bridge=await active.service;
   return bridge.live(project.app.fileSystem.baseDirectory,{config:project.projectPath+'/config.json',
    types:project.fileTypeLibrary.getPluginFileTypes(),full});
  };
  const result=await Promise.race([compile(),new Promise((_,reject)=>{
   timeout=setTimeout(()=>reject(Error('compile')),120000);
   active.cancel=()=>reject(Error('changed'));
   active.worker.onerror=()=>reject(Error('compile'));
  })]);
  if(current!==project||revision!==rev||!project.isActiveProject)fail('changed');
  if(!exportProject&&legacy())fail('conflict');
  incremental=result.incremental;
  // Hot deployments keep unchanged bytes on the editor side of the channel.
  // The returned map is a snapshot. The caller treats its byte views as read-only.
  if(!incremental)active.output=new Map();
  for(const [path,bytes] of result.files)active.output.set(path,bytes);
  return Object.assign(new Map(active.output),{folders:new Map(result.names),sources:new Map(result.sources),warnings:result.warnings||[]});
 }catch(e){
  reset();
  if(['manifest','conflict','changed','limit'].includes(e.message))throw e;
  throw Error('compile',{cause:e});
 }finally{
  clearTimeout(timeout);
  if(session){session.cancel=null;idle=setTimeout(reset,document.hidden?1000:60000)}
  running=false;
 }
}
// Watch only the selected native workspace or private OPFS directory by
// metadata, never the deployment target, builds or editor internals.
// Virtual storage has editor notifications rather than persistent timestamps.
async function inspect(){
 const p=current;
 if(!watching||!p||monitoring||running||document.hidden)return;
 const rev=revision;
 monitoring=true;
 try{
  const rows=[];
  async function visit(folder,path){
   const files=[];
   for await(const handle of folder.values()){
    if(blocked(handle.name)||(handle.kind==='file'&&handle.name.endsWith('.crswap')))continue;
    const next=path+'/'+handle.name;
    if(handle.kind==='directory')await visit(handle,next);
    else files.push([handle,next]);
   }
   await eachBatch(files,async ([handle,name])=>{
    const file=await handle.getFile();
    rows.push([name,file.size,file.lastModified]);
   });
  }
  const config=await (await p.baseDirectory.getFileHandle('config.json')).getFile();
  rows.push(['config.json',config.size,config.lastModified]);
  for(const [kind,path] of Object.entries(p.config.getAvailablePacks())){
   if(!Object.hasOwn(kinds,kind)||!path.startsWith(p.projectPath+'/'))continue;
   const rel=path.slice(p.projectPath.length+1);
   if(!ignored(rel))await visit(await p.fileSystem.getDirectoryHandle(rel),rel);
  }
  if(p!==current||!watching||rev!==revision)return;
  const next=JSON.stringify(rows.sort());
  const changed=baseline!==undefined&&baseline!==next;
  baseline=next;
  if(changed)notify(p,'watch');
 }catch{
  if(watching&&p===current&&baseline!==null){baseline=null;notify(p,'watch')}
 }finally{monitoring=false}
}
function watch(enabled){
 clearInterval(timer);baseline=undefined;watching=!!enabled;
 if(watching&&current&&!current.baseDirectory.isVirtual){
  inspect();timer=setInterval(inspect,4000);
 }
}
// The app module loads asynchronously and can restore its project before
// deferred UI scripts run. Reconcile it once without racing a later switch.
async function initialized(){
 const {A}=await import('/assets/main-eeb31a7b.js');
 const app=await A.getApp();
 await app.projectManager.projectReady.fired;
 if(!current&&!app.isNoProjectSelected)select(app.project);
}
if(document.readyState==='complete')initialized();
else window.addEventListener('load',initialized,{once:true});

// The retained worker holds a full input and output snapshot. Release only an
// idle session on backgrounding. An active build must finish without interruption.
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&!running&&session)reset();
});
globalThis.LiveCompiler=Object.freeze({
 project:()=>key,build,watch,legacy,restart:reset,
 identity:async p=>p===current&&key?key:p&&!p.isVirtualProject?identify(p,await directoryKey(p)):null,
 incremental:()=>incremental,
 unlinkLegacy:async()=>{if(legacy())await current.app.comMojang.unlink()},
 onChange(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
 _select:select,_notify:notify
});
})();
