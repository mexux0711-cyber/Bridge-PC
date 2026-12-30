// Reproducible CPU comparison on deterministic, in-memory saved files.
// This deliberately excludes device I/O, so the results are not frame rates.
import {performance} from 'node:perf_hooks';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const load=name=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',name+'.js')));
for(const f of ['script-files','bedrock-rules','compat','validate','pack-rules'])await load(f);
const {analyze}=await load('quality-core');
const {analyzer}=await load('content-log');
async function measure(f){
 const runs=[];
 for(let i=0;i<6;i++){
  const t=performance.now();await f();if(i)runs.push(performance.now()-t);
 }
 return +runs.sort((a,b)=>a-b)[2].toFixed(2);
}
for(const count of [20,250,2000]){
 const files=new Map();
 for(let i=0;i<count;i++){
  const components={'minecraft:tags':['demo:wood','demo:oak'],'minecraft:geometry':'minecraft:geometry.full_block','minecraft:material_instances':{'*':{texture:'stone',render_method:'opaque'}},'minecraft:destructible_by_mining':{base_time_to_destroy:30}};
  files.set('BP/blocks/'+i+'.json',JSON.stringify({format_version:'1.26.70','minecraft:block':{description:{identifier:'demo:block_'+i},components}}));
 }
 // Resolve the same alias in older builds that lack the vanilla allowlist.
 const resources=[['RP/textures/terrain_texture.json','{"texture_data":{"stone":{"textures":"textures/blocks/stone"}}}'],['RP/textures/blocks/stone.png',null]]
 const ctx={files,rp:'RP',bp:'BP',roots:[],config:{targetVersion:'1.26.70'}};
 const cache=new Map();
 const baseline=await measure(()=>{
  for(const source of files.values())MobileChecks.inspect(JSON.parse(source),'block');
 });
 async function scan(cache){
  const r=await analyze(ctx,{cache});assert.equal(r.results.length,0);return r.reused;
 }
 // Beta 12's saved-file scan, with the same in-memory documents and no disk latency.
 globalThis.CreationFiles={root:()=> 'BP'};
 const fs={directoryExists:async dir=>dir==='BP/blocks',readFilesFromDir:async()=>[...files.keys()].map(path=>({path,name:path.slice(10)})),readJSON:async p=>JSON.parse(files.get(p))};
 const legacy=await measure(async()=>{
  const prior=await MobileChecks.scan({fileSystem:fs},()=>true,()=>{});
  assert.equal(prior.total,count);assert.equal(prior.findings.length,0);
 });
 for(const [path,s] of resources)files.set(path,s);
 const cold=await measure(()=>scan(new Map()));
 const repeat=await measure(()=>scan(cache));
 const reuse=await scan(cache);
 let index=0;
 const incremental=await measure(()=>{
  const p='BP/blocks/'+(index++)+'.json';
  files.set(p,files.get(p)+' ');return scan(cache);
 });
 const log=await measure(async()=>{
  const a=analyzer(ctx);await a.feed('[Block:error] demo:wood invalid minecraft:tags\n'.repeat(count*10));assert.equal(a.rows[0].count,count*10);
 });
 console.log(JSON.stringify({count,baseline,legacy,cold,repeat,incremental,reuse,log}));
}
