// Superior Bridge · IMe and Hirxs · GPL-3.0
// Generate disposable packs via the same planner used in Entity Designer.
import assert from 'node:assert/strict';
import {resolve,relative,dirname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
const [destination,namespace,assets='app/assets']=process.argv.slice(2);
assert.match(namespace,/^sb19[a-f0-9]{8}$/);
const out=resolve(destination);
assert.ok(out.startsWith(resolve('build/qa19/server')+sep));
const load=name=>import(pathToFileURL(resolve(assets,name+'.js')));
for(const name of ['script-files','creation-files','bedrock-rules','entity','entity-resources','entity-rules'])await load(name);
globalThis.SBEntities={text:en=>en};
globalThis.EntityJournal={};
const P=await load('entity-project'),AI=await load('entity-ai-model');
const pr={projectPath:'UITest',config:{get:()=>({targetVersion:'1.26.70',namespace}),
 getAvailablePacks:()=>({behaviorPack:'UITest/BP',resourcePack:'UITest/RP'})}};
const files=new Map();
function pack(name,type){
 const v=[1,0,0];
 return {format_version:2,header:{name,description:'Superior Bridge disposable AI probe',
  min_engine_version:[1,26,70],uuid:crypto.randomUUID(),version:v},
  modules:[{type,uuid:crypto.randomUUID(),version:v}]};
}
const rp=pack(namespace+' RP','resources'),bp=pack(namespace+' BP','data');
bp.dependencies=[{uuid:rp.header.uuid,version:rp.header.version}];
files.set('BP/manifest.json',JSON.stringify(bp));files.set('RP/manifest.json',JSON.stringify(rp));
pr.fileSystem={directoryExists:async path=>[...files.keys()].some(k=>k.startsWith(path+'/')),readdir:async dir=>{
 const result=new Map();
 for(const [key,bytes] of files){
  if(!key.startsWith(dir+'/'))continue;
  const parts=key.slice(dir.length+1).split('/'),name=parts[0];
  result.set(name,{name,kind:parts.length===1?'file':'directory',getFile:async()=>new Blob([bytes])});
 }
 return [...result.values()];
}};
const ids={};
for(const key of [...AI.templates,'script']){
 const c=await P.scan(pr);
 const m=key==='script'?await P.aiPreset(c,'guardian','script'):await P.aiPreset(c,key,'native');
 // Exercise the built-in block texture option without a DOM paint canvas.
 m.texture='textures/blocks/copper_block';
 if(key==='script'){m.slug='sentry';m.name='Sentry'}
 const plan=await P.plan(c,m);
 for(const row of plan.rows){
  if(row.text==null)files.delete(row.path);
  else files.set(row.path,row.text);
 }
 ids[key]=plan.id;
}
assert.equal(new Set(Object.values(ids)).size,8);
for(const [path,content] of files){
 if(!/^(BP|RP)\//.test(path))continue;
 const dest=resolve(out,path);
 assert.ok(!relative(out,dest).startsWith('..'));
 await mkdir(dirname(dest),{recursive:true});
 await writeFile(dest,content,{flag:'wx'});
}
await writeFile(resolve(out,'ids.json'),JSON.stringify(ids,null,2),{flag:'wx'});
console.log('Planner built',Object.keys(ids).length,'entities for',namespace);
