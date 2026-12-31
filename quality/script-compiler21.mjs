// Superior Bridge · IMe and Hirxs · GPL-3.0
// Exercise the bundled compiler and declaration files without evaluating add-on code.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {resolve,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||'app/assets');
const load=name=>import(pathToFileURL(resolve(root,name+'.js')));
const types=JSON.parse(execFileSync(process.platform==='win32'?'python':'python3',['-c',`
import sys,zipfile,json
z=zipfile.ZipFile(sys.argv[1])
p="packages/minecraftBedrock/types/mobile/"
data={k:z.read(p+k).decode() for k in ["sources.json","ecmascript.d.ts"]}
for r in json.loads(data['sources.json']):
 if r["name"] in ("@minecraft/common","@minecraft/vanilla-data") or r["version"] in ("1.19.0","1.3.0","2.0.0"):
  data[r["file"]]=z.read(p+r["file"]).decode()
print(json.dumps(data))
`,resolve(root,'packages.zip')],{maxBuffer:32*1024*1024}));
globalThis.self=globalThis;
for(const n of ['bedrock-rules','script-index','script-diagnostics','script-worker'])await load(n);
const {inspect}=await load('custom-block');
const request=self.onmessage;
const loader={fired:Promise.resolve(),readFile:async path=>new Blob([types[basename(path)]])};
globalThis.Worker=class {
 postMessage(data){
  self.postMessage=data=>this.onmessage({data});
  request({data:structuredClone(data)});
 }
 terminate(){}
};
const entry='BP/scripts/main.js';
const imp='import {system as sys,world as w} from "@minecraft/server";\n';
const startup=body=>imp+'sys.beforeEvents.startup.subscribe(ev=>ev.blockComponentRegistry.registerCustomComponent("demo:gate",{'+body+'}));';
const good=startup('onPlace(){}');
const block=(params,states)=>JSON.stringify({format_version:'1.26.70','minecraft:block':{description:{identifier:'demo:lamp',states},components:{'demo:gate':params}}});
async function check(js,{others=[],server='2.0.0',ui,compiled=false,sample,override=loader}={}){
 const dependencies=[{module_name:'@minecraft/server',version:server}];
 if(ui)dependencies.push({module_name:'@minecraft/server-ui',version:ui});
 const manifest={header:{min_engine_version:[1,26,70]},modules:[{type:'script',language:'javascript',entry:'scripts/main.js'}],dependencies};
 const files=new Map([[entry,js],['BP/manifest.json',JSON.stringify(manifest)],...others]);
 const rows=await ScriptDiagnostics.scan({files,manifest,loader:override,compiled});
 if(sample){
  files.set('BP/blocks/lamp.json',sample);
  rows.push(...(await inspect({files,bp:'BP',roots:['BP'],config:{targetVersion:'1.26.70'}},{compiled,scriptIssues:rows})).results);
 }
 if(override===loader)assert.ok(!rows.some(r=>r.code==='script.partial'),JSON.stringify(rows));
 return rows;
}
function match(rows,code,expected={}){
 const row=rows.find(r=>r.code.startsWith(code)&&Object.entries(expected).every(([k,v])=>r[k]===v));
 assert.ok(row,JSON.stringify({code,expected,rows}));
 assert.ok(row.line&&row.column&&row.path&&row.message&&row.solution);
 return row;
}
const broken='const input=;';
match(await check(broken),'script.syntax',{blocked:true,phase:'startup'});
const files=[['BP/scripts/orphan.js',broken],['BP/scripts/unused.js','export const OTHER=1']];
match(await check(good,{others:files}),'script.syntax',{blocked:false,phase:'unreachable',severity:'warning'});
const casePath='BP/scripts/Pulse.js';
match(await check('import "./pulse.js";',{others:[[casePath,'export {}']]}),'script.relative',{blocked:true});
match(await check('export * from "./missing.js";'),'script.relative',{blocked:true});
match(await check('import {notPresent} from "./other.js";',{others:[['BP/scripts/other.js','export const gate=1']]}),'script.export.',{blocked:true});
match(await check('export {notPresent as renamed} from "./other.js";',{others:[['BP/scripts/other.js','export const gate=1']]}),'script.export.',{blocked:true});
assert.deepEqual(await check('import {gate as light} from "./other.js"; console.log(light)',{others:[['BP/scripts/other.js','export const gate=1']]}),[]);
const helper='BP/lib/pulse.js',linked='export * from "../lib/pulse.js";\n'+good;
assert.deepEqual(await check(linked,{others:[[helper,'import "../scripts/main.js"']]}),[]);
match(await check(linked,{others:[[helper,broken]]}),'script.syntax',{path:helper,blocked:true});
const fail=await check(linked,{others:[[helper,'throw new Error("stop")']],sample:block({}, {})});
match(fail,'script.startup',{path:helper,blocked:true});
match(fail,'custom.block.unverified',{partial:true});
match(await check('import("./x.js");'),'script.dynamic',{partial:true,blocked:false});
assert.deepEqual(await check('import "./editable.js";',{others:[['BP/scripts/editable.ts','export {}']]}),[]);
match(await check('import "./editable.js";',{compiled:true,others:[['BP/scripts/editable.ts','export {}']]}),'script.relative',{blocked:true});
match(await check('import {ModalFormData} from "@minecraft/server-ui";'),'script.dependency',{blocked:true});
const event='w.beforeEvents.worldInitialize.subscribe(()=>{});';
match(await check(imp+event),'script.event.',{blocked:true,phase:'startup'});
match(await check(imp+event.replace('.subscribe','?.subscribe')),'script.event.',{blocked:false});
match(await check(imp+event,{server:'2.0.1'}),'script.provisional',{blocked:false,partial:true});
match(await check(imp+'try{'+event+'}catch{}'),'script.event.',{blocked:false,phase:'conditional'});
match(await check(imp+'if(Math.random()) '+event),'script.event.',{blocked:false,phase:'conditional'});
match(await check(imp+'function onHit(){'+event+'}'),'script.event.',{blocked:false,phase:'runtime'});
match(await check('import "./lost.js";',{override:{fired:Promise.resolve(),readFile(){throw Error('offline')}}}),'script.partial',{partial:true});
match(await check(broken,{override:null}),'script.syntax',{blocked:true});
match(await check('console.log(NAME_X)',{others:[['BP/scripts/other.js','const NAME_X="x";']]}),'script.name.',{blocked:false});
assert.deepEqual(await check('import {key as NAME_X} from "./other.js";console.log(NAME_X)',{others:[['BP/scripts/other.js','export const key="x";']]}),[]);
assert.deepEqual(await check('function f(NAME_X){console.log(NAME_X)}'),[]);
const forms='import {ModalFormData} from "@minecraft/server-ui";\nnew ModalFormData().slider("Amount",0,4,1,2).toggle("Enabled",true);';
assert.match(match(await check(forms,{ui:'2.0.0'}),'script.signature.',{blocked:false}).version,/@minecraft\/server-ui 2\.0\.0/);
assert.deepEqual(await check(forms,{server:'1.19.0',ui:'1.3.0'}),[]);
const formCompare='import {ModalFormData} from "@minecraft/server-ui"; import {world} from "@minecraft/server";'+
 'new ModalFormData().show(world.getAllPlayers()[0]).then(r=>{if(r.formValues===true)console.log(1)})';
match(await check(formCompare,{ui:'2.0.0'}),'script.type.2367',{blocked:false});
assert.deepEqual(await check(formCompare.replace('formValues===','formValues?.[0]==='),{ui:'2.0.0'}),[]);
const param=startup('onPlace({block}, options){block.permutation.withState(options.params.rules.target, true)}');
const opts=(params,states)=>({sample:block(params,states)});
const sample=opts({rules:{target:'demo:lit'}},{'demo:lit':[true,false]});
assert.deepEqual(await check(param,sample),[]);
match(await check(param,opts({target:'demo:lit'},{})),'custom.block.parameter',{blocked:false});
match(await check(param,opts({rules:{target:'demo:light'}},{'demo:lit':[true,false]})),'custom.block.state',{blocked:false});
match(await check(param,opts({rules:{target:'demo:lit'}},{'demo:lit':['x','y']})),'custom.block.state',{blocked:false});
assert.deepEqual(await check(param.replace('options.params.rules.target','options.params?.other?.target ?? "demo:lit"'),sample),[]);
match(await check(startup('onPlayerDestroy(){}'),sample),'custom.block.callback');
assert.deepEqual(await check(good,sample),[]);
const cancel=new AbortController();
const pending=ScriptDiagnostics.scan({files:new Map([[entry,good]]),manifest:{modules:[{type:'script',entry:'scripts/main.js'}]},
 signal:cancel.signal,loader:{fired:new Promise(()=>{})}});
cancel.abort();
await assert.rejects(pending,{name:'AbortError'});
console.log('PASS script compiler paths, isolation, startup, forms, parameter references and block states');

// Exercise the global export gate as well as the lower-level analyzers.
// This is a synthetic pack. Keep the same context, block identity and cache
// through edits so that an earlier result cannot survive a repaired input.
for(const n of ['pack-rules','validate','compat','script-files','definitions'])await load(n);
const {analyze}=await load('quality-core'),{audit}=await load('block-review');
const tools=globalThis.ScriptDiagnostics;
globalThis.ScriptDiagnostics={...tools,scan:params=>tools.scan({...params,loader})};
const base={format_version:2,header:{name:'Gate test',uuid:'51c219da-6617-4909-9c38-969a2d03854f',version:[1,0,0],min_engine_version:[1,26,70]},
 modules:[{type:'data',uuid:'7f4317e3-9064-4398-905c-0e02cddf6f00',version:[1,0,0]},
 {type:'script',uuid:'48662b91-c69b-49d7-b192-026da1057d76',language:'javascript',entry:'scripts/main.js',version:[1,0,0]}],
 dependencies:[{module_name:'@minecraft/server',version:'2.0.0'}]};
const ctx={files:new Map([['BP/manifest.json',JSON.stringify(base)]]),bp:'BP',roots:['BP'],config:{targetVersion:'1.26.70'}};
const cache=new Map(),path='BP/blocks/light.json';
function fixture(id='demo:gate',miss=false){
 const state='minecraft:sixteen_way_rotation';
 return JSON.stringify({format_version:'1.26.70','minecraft:block':{
  description:{identifier:'demo:light',traits:{'minecraft:placement_direction':{enabled_states:[state]}}},
  components:id?{[id]:{}}:{},permutations:[4,9].map(i=>({
   condition:"q.block_state('"+(miss?(i===4?state.replace('craft','craf'):state.replace('rotation','rotateon')):state)+"') == "+i,
   components:{'minecraft:light_emission':i}}))}},null,2);
}
const first=fixture(),plain=fixture(null);
const matrix=[
 ['control',first,good,[]],
 ['states',fixture(undefined,true),good,['block.placement.state','block.placement.state'],true],
 ['near match',fixture('demo:gates'),good,['custom.block.missing']],
 ['event',first,good.replace('sys.beforeEvents.startup','w.beforeEvents.worldInitialize'),['script.event.2339'],true],
 ['syntax',first,good+'\nconst broken=;',['script.syntax.1109'],true],
 ['module',first,'export * from "./gone.js";\n'+good,['script.relative.2307'],true],
 ['scope',first,good+'\nfunction read(){return UNKNOWN_VALUE}', ['script.name.2304']],
 ['declared',first,good+'\nfunction read(){const UNKNOWN_VALUE=1;return UNKNOWN_VALUE}',[]],
 ['dependency',first,'import {ActionFormData} from "@minecraft/server-ui";\n'+good,['script.dependency'],true],
 ['plain',plain,'const count=1;',[]],
 ['plain syntax',plain,'const count=;',['script.syntax.1109'],true],
 ['truncated','{"format_version":',good,['json'],true],
 ['repaired',first,good,[]]
];
for(const [name,json,code,want,blocked=false] of matrix){
 ctx.files.set(entry,code);
 ctx.files.set(path,json);
 const output=new Map([...ctx.files].map(([p,s])=>[p,new TextEncoder().encode(s)]));
 const project=await analyze(ctx,{cache});
 const report=await audit(ctx,output,{cache,source:project});
 const ids=r=>r.findings.map(x=>x.diagnosticId).sort();
 assert.deepEqual(ids(report),ids(project),name);
 for(const r of [project,report]){
  const codes=r.findings.map(x=>x.code);
  for(const code of want)assert.ok(codes.includes(code),JSON.stringify({name,codes,want}));
  assert.equal(r.blocked,blocked,JSON.stringify({name,codes,blocked,rows:r.findings.map(x=>[x.severity,x.partial,x.component])}));
  assert.equal(r.clean,!want.length,JSON.stringify({name,codes,want}));
  if(name==='states')assert.equal(new Set(r.findings.filter(x=>x.code===want[0]).map(x=>x.line)).size,2);
  if(name==='plain syntax')assert.deepEqual(codes,want);
 }
}
console.log('PASS 13 project and export outcomes, blocking, locations and same-project repair');
