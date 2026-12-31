// Superior Bridge • IMe and hirxs • GPL-3.0
// Live Sync operates on immutable compiler output. No target path comes from a project.
(() => {
'use strict';
const fail=(code,path='')=>{throw Object.assign(Error(code),{path})};
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const roots={BP:'behavior_packs',RP:'resource_packs'};
const lower=s=>s.normalize('NFC').toLowerCase();
const enc=new TextEncoder();
const sha=async data=>data==null?null:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
const text=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes);
const validPart=x=>x&&x.length<=255&&!/[<>:"\\|?*\x00-\x1f]|[ .]$/.test(x)&&!x.startsWith('.')&&!/^(?:aux|con|prn|nul|com\d|lpt\d)(?:\.|$)/i.test(x);
const allowed=/\.(?:json|js|mcfunction|lang|material|png|tga|jpg|jpeg|ogg|wav|fsb|mcstructure|texture_set|glsl|hlsl|vertex|fragment|bin|dds|txt|particle|ttf|otf|font|webp|html|css)$/i;
function gameFile(path){
 const [key,...parts]=path.split('/');
 if(!Object.hasOwn(roots,key)||!parts.length||parts.some(x=>!x||x==='..'||x==='.'))fail('unsafe',path);
 if(parts.some(x=>x.startsWith('.')||/^(?:node_modules|dev_dependencies|builds?|cache|compiler|extensions|bridge|plugins|tests?|src|dist|scripts-src|__macosx)$/i.test(x)))return false;
 if(!parts.every(validPart))fail('unsafe',path);
 if(!allowed.test(path)||/^(?:BP|RP)\/(?:config|settings|local|private|tsconfig[^/]*)\.json$/i.test(path)||/\/(?:package(?:-lock)?|tsconfig|jsconfig|deno|bridge-mobile-cards|eslint|credentials|secrets?|local\.settings|config\.dev)\.json$/i.test(path))return false;
 if(/\.js$/i.test(path)&&!/^BP\/scripts\//i.test(path))return false;
 if(/\.txt$/i.test(path)&&!/^RP\/(?:splashes|texts\/[^/]+|font\/[^/]+)\.txt$/i.test(path))return false;
 return true;
}
function version(v){
 const a=typeof v==='string'&&/^\d+\.\d+\.\d+$/.test(v)?v.split('.').map(Number):v;
 if(!Array.isArray(a)||a.length!==3||!a.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=65535))fail('version');
 return a;
}
const compare=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2];
const formatted=(a,v)=>typeof v==='string'?a.join('.'):a.slice();
const max=(a,b)=>compare(a,b)>=0?a:b;
function next(v){
 const n=[...v];
 for(let i=2;i>=0;i--){if(n[i]<65535){n[i]++;return n}n[i]=0}
 fail('version');
}
function info(key,m){
 const id=m?.header?.uuid;
 if(typeof id!=='string'||!uuid.test(id)||!Array.isArray(m?.modules)||!m.modules.length||
    !m.modules.every(mod=>mod&&uuid.test(mod.uuid)&&(key==='BP'?['script','data']:['resources']).includes(mod.type))||
    !Array.isArray(m.dependencies??[]))fail('manifest',key);
 return {key,id:lower(id),v:version(m.header.version),m};
}
function output(compiled){
 const files=new Map(),seen=new Set(),packs=[],ids=new Set();
 let size=0;
 for(const [path,bytes] of compiled){
  if(!gameFile(path))continue;
  if(!(bytes instanceof Uint8Array)||seen.has(lower(path)))fail('unsafe',path);
  if(bytes.length>33554432||(size+=bytes.length)>268435456||files.size>=30000)fail('limit',path);
  files.set(path,bytes);seen.add(lower(path));
 }
 for(const key of Object.keys(roots)){
  if(!Array.from(compiled.keys()).some(path=>path.startsWith(key+'/')))continue;
  let m;
  try{m=JSON.parse(text(files.get(key+'/manifest.json')))}catch{fail('manifest',key)}
  const p=info(key,m);
  for(const k of [p.id,...m.modules.map(x=>lower(x.uuid))]){
   if(ids.has(k))fail('duplicate',key);
   ids.add(k);
  }
  for(const mod of m.modules)if(mod.type==='script'&&(!mod.entry||!files.has(key+'/'+mod.entry)))fail('compile',mod.entry);
  packs.push(p);
 }
 if(!packs.length)fail('compile');
 for(const p of packs)for(const dep of p.m.dependencies||[]){
  if(dep.module_name)continue;
  if(!uuid.test(dep.uuid)||lower(dep.uuid)===p.id)fail('manifest',p.key);
  version(dep.version);
 }
 return {files,packs};
}
// One planner for export copies and Quick Deploy. Keep the input manifests untouched.
function highest(...values){
 let best=[0,0,0];
 for(const value of values){
  try{best=max(best,version(value))}catch{} // A corrupt historical record is not a valid floor.
 }
 return best;
}
function planVersions(packs,previous={},minimum='',kind){
 const versions=Object.create(null),pairs=new Map();
 for(const {id,key,m} of packs){
  if(!id||pairs.has(id))fail('duplicate',key);
  pairs.set(id,m);
  const current=version(m.header.version);
  if(!kind||kind===key)versions[id]=next(highest(current,previous[id],minimum?version(minimum):null));
 }
 for(const {m,id} of packs){
  if(!versions[id])continue;
  m.header.version=formatted(versions[id],m.header.version);
  for(const mod of m.modules)mod.version=formatted(versions[id],mod.version??m.header.version);
  for(const dep of m.dependencies||[]){
   if(!dep.uuid||dep.module_name)continue;
   const target=lower(dep.uuid);
   // A single .mcpack can advance to an issued companion. An older receipt
   // on this device must not undo a dependency advanced on another device.
   const v=versions[target]||(pairs.has(target)&&previous[target]&&highest(dep.version,previous[target]));
   if(v)dep.version=formatted(version(v),dep.version);
  }
 }
 return versions;
}
function deploy(compiled,previous={},minimum=''){
 const {files,packs}=output(compiled),versions=planVersions(packs,previous,minimum);
 for(const {m,key} of packs)files.set(key+'/manifest.json',enc.encode(JSON.stringify(m,null,2)+'\n'));
 return {files,packs,versions};
}
async function archive(files){
 const {liveZip}=await import('/assets/main-eeb31a7b.js');
 // The documented .mcaddon container holds one .mcpack per manifest.
 // Each inner archive starts directly at manifest.json. Avoid recompressing it.
 const zip=(data,level)=>new Promise((resolve,reject)=>liveZip(data,{level},(err,bytes)=>err?reject(err):resolve(bytes)));
 const packs={};
 for(const key of Object.keys(roots)){
  if(!files.has(key+'/manifest.json'))continue;
  const entries=Object.fromEntries([...files].filter(([path])=>path.startsWith(key+'/')).map(([path,data])=>[path.slice(3),data]));
  packs[key+'.mcpack']=await zip(entries,4);
 }
 return new Blob([await (await import('./pack-integrity.js')).verifyArchive(await zip(packs,0),files,{nested:true})],{type:'application/octet-stream'});
}
function reload(paths,game=''){
 if(!paths.length)return {kind:'same'};
 if(paths.every(p=>/\/(?:scripts\/.*\.js|functions\/.*\.mcfunction)$/i.test(p)))return {kind:'scripts',command:'/reload'};
 let supported=false;
 try{supported=compare(version(game),[1,26,10])>=0}catch{}
 const kind=paths.some(p=>p.endsWith('/manifest.json'))?'activate':'world';
 return {kind,command:supported?'/reload all':null};
}

function resolve(packs,scan,prior){
 const destinations={},worlds=[],external=[],installed={},signature=[];
 for(const {key,id,v,m} of packs){
  const matches=scan.filter(o=>typeof o.manifest?.header?.uuid==='string'&&lower(o.manifest.header.uuid)===id);
  const global=matches.filter(o=>!o.path.startsWith('minecraftWorlds/'));
  worlds.push(...matches.filter(o=>o.path.startsWith('minecraftWorlds/')).map(o=>o.path));
  if(global.length>1)fail('duplicate',global.map(x=>x.path).join(' · '));
  const hit=global[0];
  let path='development_'+roots[key]+'/SuperiorBridge-'+id;
  if(hit){
   const parts=hit.path.split('/');
   if(parts.length!==2||!validPart(parts[1])||![roots[key],'development_'+roots[key]].includes(parts[0]))fail('unsafe',hit.path);
   path=hit.path;
   const existing=info(key,hit.manifest);
   if(compare(existing.v,v)>0)fail('version',path+' · '+existing.v.join('.')+' > '+v.join('.'));
   installed[key]=existing.v;
   signature.push([path,existing.id,existing.v]);
  }
  if(scan.some(o=>o!==hit&&lower(o.path)===lower(path)))fail('conflict',path);
  // Never adopt a moved, replaced or newly split pack as part of an existing link.
  if(prior&&(!hit||prior[key]?.id!==id||prior[key]?.path!==path))fail('conflict',path);
  destinations[key]={path,id};
  for(const dep of m.dependencies||[]){
   if(!dep.uuid)continue;
   const pair=packs.find(p=>p.id===lower(dep.uuid));
   if(pair){
    if(compare(pair.v,version(dep.version))!==0)fail('dependency',key+' → '+pair.key);
   }else{
    const hits=scan.filter(x=>!x.path.startsWith('minecraftWorlds/')&&x.manifest?.header?.uuid?.toLowerCase?.()===lower(dep.uuid));
    if(hits.length!==1||compare(version(hits[0].manifest.header.version),version(dep.version))!==0)external.push(dep.uuid);
   }
  }
 }
 if(prior&&Object.keys(prior).length!==packs.length)fail('conflict');
 return {destinations,installed,worlds,external,signature:JSON.stringify([signature,worlds,external])};
}
async function hashes(io,id,paths){
 const found=[];
 for(let i=0;i<paths.length;i+=128){
  const group=paths.slice(i,i+128);
  if(io.hashes){
   const part=await io.hashes(id,group);
   if(!Array.isArray(part)||part.length!==group.length||part.some(v=>v!==null&&!/^[0-9a-f]{64}$/.test(v)))fail('permission');
   found.push(...part);
  }else for(const path of group)found.push(await sha(await io.read(id,path)));
 }
 return found;
}
async function preview(io,id,compiled,prior=null){
 const {files,packs}=output(compiled);
 const match=resolve(packs,await io.scan(id),prior?.destinations);
 const changes=[],managed={},wanted=new Map(),old=prior?.managed||{};
 for(const [path,data] of files){
  const dest=match.destinations[path.slice(0,2)].path+path.slice(2);
  wanted.set(dest,data);
 }
 const paths=[...new Set([...wanted.keys(),...Object.keys(old)])];
 const lowerNames=new Set();
 for(const path of paths){
  if(lowerNames.has(lower(path)))fail('conflict',path);
  lowerNames.add(lower(path));
  const entry=Object.entries(match.destinations).find(([,d])=>path.startsWith(d.path+'/'));
  if(!entry||!gameFile(entry[0]+path.slice(entry[1].path.length)))fail('unsafe',path);
 }
 const actual=await hashes(io,id,paths);
 let backupSize=0;
 for(let i=0;i<paths.length;i++){
  const path=paths[i],beforeHash=actual[i],prev=old[path];
  if(prev&&prev.hash!==beforeHash)fail('conflict',path);
  if(!wanted.has(path)&&!prev?.owned)continue; // Pre-existing files always belong to the user.
  const data=wanted.get(path)??null,afterHash=await sha(data);
  if(data)managed[path]={hash:afterHash,owned:prev?prev.owned:beforeHash===null};
  if(beforeHash===afterHash)continue;
  if(prior&&!prev&&beforeHash!==null)fail('conflict',path);
  const before=beforeHash===null?null:await io.read(id,path);
  if(await sha(before)!==beforeHash)fail('conflict',path);
  if((backupSize+=before?.length||0)>134217728)fail('limit',path);
  changes.push({path,before,beforeHash,data,afterHash});
 }
 // Data first and manifests last. A new pack is visible only when its files exist.
 changes.sort((a,b)=>Number(a.path.endsWith('/manifest.json'))-Number(b.path.endsWith('/manifest.json')));
 return {...match,id,packs,managed,changes,paths,actual,prior};
}
function backup(plan){
 const identities=Object.values(plan.destinations).map(({id,path})=>{
  const file=path+'/manifest.json';
  return {id,path,file,hash:plan.managed[file].hash};
 });
 return {id:plan.id,when:Date.now(),prior:plan.prior,identities,changes:plan.changes.map(({path,before,beforeHash,afterHash})=>({path,before,beforeHash,afterHash}))};
}
async function restore(io,record){
 // A pending journal can describe a prefix of completed writes. Verify the entire
 // set before touching anything and reverse only files which still match our output.
 const changes=record.changes.slice().reverse();
 const scan=await io.scan(record.id);
 for(const {id,path,file,hash} of record.identities){
  const item=scan.find(p=>p.path===path);
  const manifest=changes.find(c=>c.path===file);
  const digest=await sha(await io.read(record.id,file));
  if(manifest?.beforeHash===null&&digest===null)continue;
  if((digest!==hash&&digest!==manifest?.beforeHash)||item?.manifest?.header?.uuid?.toLowerCase()!==id)
   fail('conflict',path);
 }
 const current=await hashes(io,record.id,changes.map(c=>c.path));
 for(const [i,c] of changes.entries()){
  if(current[i]!==c.beforeHash&&current[i]!==c.afterHash)fail('conflict',c.path);
  if(await sha(c.before)!==c.beforeHash)fail('restore',c.path);
 }
 for(const [i,c] of changes.entries()){
  if(current[i]===c.beforeHash)continue;
  await io.write(record.id,c.path,c.afterHash,c.before);
  if(await sha(await io.read(record.id,c.path))!==c.beforeHash)fail('restore',c.path);
 }
}
async function apply(io,plan,journal,valid=()=>true){
 const fresh=resolve(plan.packs,await io.scan(plan.id),plan.prior?.destinations);
 if(fresh.signature!==plan.signature||!valid())fail('changed');
 const now=await hashes(io,plan.id,plan.paths);
 const stale=now.findIndex((v,i)=>v!==plan.actual[i]);
 if(stale!==-1)fail('conflict',plan.paths[stale]);
 const record=backup(plan);
 if(!valid())fail('changed');
 await journal.begin(record);
 let touched=0;
 try{
  for(const c of plan.changes){
   if(!valid())fail('changed');
   await io.write(plan.id,c.path,c.beforeHash,c.data);
   touched++;
   if(await sha(await io.read(plan.id,c.path))!==c.afterHash)fail('verify',c.path);
  }
  if(!valid())fail('changed');
  await journal.commit(record,{destinations:plan.destinations,managed:plan.managed});
 }catch(err){
  try{
   await restore(io,record);
   await journal.abort();
  }catch(e){fail('restore',e.path)}
  if(touched)err.rolledBack=true;
  throw err;
 }
}
const api={output,deploy,planVersions,highest,compare,archive,preview,apply,restore,reload,sha,version,gameFile,resolve};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else globalThis.LiveSync=Object.freeze(api);
})();
