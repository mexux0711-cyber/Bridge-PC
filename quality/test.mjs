// Node 22+; can also run against an extracted APK or portable ZIP.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
const root=resolve(process.argv[2]||'app/assets');
const load=name=>import(pathToFileURL(resolve(root,name+'.js')));
for(const file of ['pack-rules','validate','compat','script-files','bedrock-rules','definitions'])await load(file);
const {parse,analyze,plan}=await load('quality-core');
const {analyzer,readFile,latest,tail}=await load('content-log');
const block='BP/blocks/oak.json',mob='BP/entities/mob.json';
const text='\uFEFF{\r\n // author\r\n "format_version": "1.26.20",\r\n "minecraft:block":{"description":{"identifier":"dr:wood"},"components":{"minecraft:tags":{"tags":["dr:wood"]}}, "permutations":[{"components":{"minecraft:tags":{"tags":["dr:oak"]}}}]}\r\n}\r\n';
const timer='{"format_version":"1.26.50","minecraft:entity":{"description":{"identifier":"dr:mob"},"component_groups":{"idle":{"minecraft:timer":{"time":[2, /* units */ 5],"time_down_event":{"event":"none"}}}},"events":{"start":{"add":{"component_groups":["unknown"]}}}}}';
const files=new Map([[block,text],[mob,timer],['BP/entities/duplicate.json',timer],['RP/texts/es.lang','a=b\nbroken'],['RP/texts/ES.lang','a=c'],['BP/aux.json','{}'],['BP/bad.json','{a:}'],['BP/recipes/invalid.json','{"minecraft:recipe_shaped":{"pattern":["X"],"key":{}}}'],['RP/entity/a.json','{"minecraft:client_entity":{"description":{"textures":{"x":"textures/no"},"geometry":{"x":"geometry.no"},"animations":{"x":"animation.no"}}}}']]);
const ctx={bp:'BP',rp:'RP',roots:['BP','RP'],files,config:{targetVersion:'1.26.70'}};
const cache=new Map();
const r=await analyze(ctx,{cache});
for(const id of ['duplicate.id','json','lang','path.case','path.portable','manifest.missing','block.tags.shape','timer.time','recipe','group.missing','event.missing','texture.missing','geometry.missing','animation.missing']){
 assert(r.results.some(x=>x.code===id),id+' '+r.results.map(x=>x.code));
}
assert.equal(r.results.filter(x=>x.code==='block.tags.shape').length,2);
assert.equal(r.results.find(x=>x.code==='block.tags.shape').line,4);
assert((await analyze(ctx,{cache})).reused>=6);
const fixes=r.results.filter(x=>x.edit);
const edited=plan(files,fixes);
const patched=edited.find(x=>x.path===block).text;
assert.equal(patched,text.replace('{"tags":["dr:wood"]}','["dr:wood"]').replace('{"tags":["dr:oak"]}','["dr:oak"]'));
assert.equal(edited.find(x=>x.path===mob).text,timer.replace('[2, /* units */ 5]','{"min": 2, /* units */ "max": 5}'));
assert.throws(()=>plan(files,[fixes[0],fixes[0]]));
assert.throws(()=>plan(new Map([[block,text.toUpperCase()]]),[fixes.find(x=>x.path===block)]));
assert.equal(parse('{"key":1,"key":2}').errors[0].code,'duplicate.key');
assert.equal(parse('{"__proto__":{"bad":true}}').doc.bad,undefined);
const old=timer.replace('1.26.50','1.26.20');
const legacy={...ctx,files:new Map([[mob,old]])};
assert(!(await analyze(legacy)).results.some(x=>x.code==='timer.time'));
const preview=await analyze(legacy,{target:'1.26.70'});
assert(preview.results.find(x=>x.code==='timer.time').requiresFormat);
assert.equal(legacy.files.get(mob),old);
assert((await analyze(legacy,{target:'1.27.99'})).results.every(x=>!x.edit));
const ctrl=new AbortController();ctrl.abort();
await assert.rejects(analyze(ctx,{signal:ctrl.signal}),{name:'AbortError'});
const logctx={files:new Map([...files,['BP/scripts/blocks/clock.js','']])};
const log=analyzer(logctx,r.ids);
const input='[Blocks][Blocks:error] dr:wood component minecraft:tags invalid\n[Recipe:error] dr:wood not found\n[Recipe:error] dr:wood not found\n[Scripting:error] TypeError: cannot read property subscribe of undefined\n    at blocks/clock.js:3:35\n[Script:error] other:thing\n';
await readFile(new Blob([input]),log);
assert.equal(log.rows[0].hint,'tags');assert.equal(log.rows[0].path,block);
assert.equal(log.rows[1].count,2);assert.equal(log.rows[1].related,log.rows[0].message);
assert.equal(log.rows[2].hint,'subscribe');assert.equal(log.rows[2].path,'BP/scripts/blocks/clock.js');
assert.equal(log.rows[2].column,35);assert.equal(log.rows[3].origin,'external');
let source=input,reads=[];
const folder={async *values(){yield {kind:'file',name:'ContentLog.txt',getFile:async()=>{
 const blob=new Blob([source]);return {size:blob.size,lastModified:1,name:'ContentLog.txt',slice:(i,j)=>{reads.push(i);return blob.slice(i,j)}}
}}}};
assert.equal((await latest(folder)).name,'ContentLog.txt');
await new Promise((resolve,reject)=>{
 const sig=new AbortController(),timeout=setTimeout(()=>reject(Error('tail timeout')),1500);
 tail(folder,()=>analyzer(logctx,r.ids),log=>{
  if(reads.length===1)source+='[Recipe:error] dr:wood not found\n';
  else {assert.equal(log.rows[1].count,3);sig.abort();clearTimeout(timeout);resolve()}
 },reject,sig.signal,10);
});
assert.deepEqual(reads,[0,input.length]);
console.log('Diagnostics, safe edits, JSONC, migration, cancellation, cascade hints and incremental tail passed.');
console.log(JSON.stringify(r.results.map(x=>[x.code,x.path,x.line,x.column,x.edit?.after])));

const badData=new Map([[mob,'{"format_version":{},"minecraft:entity":{"events":{"start":{"add":{"component_groups":[{}]}}}}}'],[block,text]]);
const malformed=await analyze({...ctx,files:badData});
assert(malformed.results.some(x=>x.code==='format')&&malformed.results.some(x=>x.code==='block.tags.shape'));
const two=analyzer(logctx,r.ids);
await two.feed('[Script:error] TypeError: cannot read subscribe of undefined\n at a.js:3:45\n[Script:error] TypeError: cannot read subscribe of undefined\n at b.js:7:80\n');
assert.deepEqual(two.rows.map(x=>x.location),['a.js:3:45','b.js:7:80']);
