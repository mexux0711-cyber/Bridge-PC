// Superior Bridge · IMe and Hirxs · GPL-3.0
// Use the offline Monaco parser. Only the worker is loaded, never an add-on.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
globalThis.self=globalThis;
const load=name=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',name)));
await load('assets/ts.worker-84318135.js');
const {registrationIndex}=await load('custom-ast.js');
const entry='North/logic/start.js';
const helper='North/logic/components/glow.js';
function index(source,extra=[],options={}){
 const files=new Map([[entry,source],...extra]);
 return registrationIndex(ts,{files,entries:[entry],...options});
}
const imports='import {system as s} from "@minecraft/server";\n';
const startup=body=>imports+'s.beforeEvents.startup.subscribe(e => {'+body+'})';
const reg=(id='"dr:music_producer"',cb='{onPlace(){}}')=>'e.blockComponentRegistry.registerCustomComponent('+id+','+cb+');';
const valid=startup(reg());
const take=x=>x.records.map(v=>[v.id,v.kind,v.reachable,v.phase,v.callback]);
const block=[['dr:music_producer','block',true,'startup','valid']];
assert.deepEqual(take(index(valid)),block);
assert.equal(index(valid).records[0].line,2);
assert.equal(index('/*'+valid+'*/\nconst note = '+JSON.stringify(valid)).records.length,0);
assert.equal(index(imports+'function never(){'+valid.slice(imports.length)+'}').records.length,0);
const linked='import "./components/glow.js";';
const table=[[helper,valid]];
assert.deepEqual(take(index(linked,table)),block);
assert.equal(index('export {};',table).records[0].reachable,false);
assert.equal(index('import type { X } from "./components/glow.js"',table).records[0].reachable,false);
assert.equal(index('export type { X } from "./components/glow.js"',table).records[0].reachable,false);
assert.deepEqual(take(index('export * from "./components/glow.js"',[[helper,'import "../start.js";'+valid]])),block);
assert.deepEqual(take(index('',table,{entries:[entry,helper]})),block);
assert.deepEqual(take(index(linked,[[helper.replace('.js','.ts'),valid]])),block);
assert.equal(index(linked,[[helper.replace('.js','.ts'),valid]],{compiled:true}).reason,'import');
assert.equal(index(linked).missing[0].path,helper);
assert.equal(index(valid,[],{entries:['North/missing.js']}).reason,'entry');
assert.equal(index(valid,[],{entries:[]}).records[0].reachable,false);
assert.equal(index('import "missing";').reason,'external');
assert.equal(index('import("./components/glow.js")',table).reason,'dynamic');
assert.equal(index('export ???').reason,'parse');
assert.equal(index(startup(reg('getKey()'))).reason,'dynamic');
assert.equal(index(startup(reg('"dr:ns"','createHandlers()'))).records[0].callback,'unknown');
assert.equal(index(startup(reg('"dr:ns"','{ onUse(){} }'))).records[0].callback,'invalid');
assert.equal(index(startup(reg('"dr:ns"','{ onPlace: null }'))).records[0].callback,'invalid');
assert.equal(index(startup(reg('"dr:ns"','{ onFuture(){} }'))).records[0].callback,'unknown');
assert.equal(index(startup(reg()+reg())).records.length,2);
assert.equal(index(startup('if(isReady()){'+reg()+'}')).records[0].phase,'unknown');
assert.equal(index(startup('s.run(()=>{'+reg()+'})')).records[0].phase,'invalid');
assert.equal(index(startup('return;'+reg())).records.length,0);
// Only the paths that reach the call synchronously can prove a registration.
const pathPhase=(before='',after='')=>index(startup(before+reg()+after)
 .replace('subscribe(e =>','subscribe(async e =>')).records.map(r=>r.phase);
for(const guard of ['if(true)return;', 'const enabled=false; if(!enabled)return;',
 'if(unknown()){return;}else{throw Error();}', '{if(true){throw Error();}}',
 'function abort(){throw Error();} abort();','try{return;}finally{work();}'])
 assert.deepEqual(pathPhase(guard),[],guard);
for(const guard of ['if(unknown())return;', 'if(unknown()){throw Error();}',
 'if(unknown())await ready();', 'const r=unknown() && await ready();',
 'try{work();}catch(e){return;}', 'function maybe(){if(unknown())throw Error();} maybe();'])
 assert.deepEqual(pathPhase(guard),['unknown'],guard);
for(const prefix of ['await ready();', 'const x=await ready();', 'if(true){const x=await ready();}',
 'const o={value:await ready()};','prepare(await ready());','(await ready(), work());'])
 assert.deepEqual(pathPhase(prefix),['invalid'],prefix);
for(const prefix of ['if(false)return;', 'const enabled=true; if(!enabled)return;',
 'if(unknown())work();', 'false && await ready();','async function noop(){await ready();}',
 'const noop=async()=>await ready(); noop();', 'function finish(){return;} finish();',
 'try{throw Error();}catch(e){}'])
 assert.deepEqual(pathPhase(prefix,'return;'),['startup'],prefix);
assert.deepEqual(pathPhase('await '),['startup']);
assert.equal(index(startup(reg('"dr:x"','(await ready(), {onPlace(){}})'))
 .replace('subscribe(e =>','subscribe(async e =>')).records[0].phase,'invalid');
assert.equal(index(valid.replace('.beforeEvents.startup','.afterEvents.scriptEventReceive')).records[0].phase,'invalid');
assert.equal(index(valid.replace('system as s','world as s').replace('startup','worldInitialize')).records[0].phase,'worldInitialize');
const item=valid.replace('blockComponentRegistry','itemComponentRegistry').replace('onPlace','onUse');
assert.deepEqual(take(index(item)),[['dr:music_producer','item',true,'startup','valid']]);
const destructured='import * as api from "@minecraft/server";const {system: engine}=api;'+
 'const begin=engine.beforeEvents.startup; const id="example:ns";'+
 'class Behavior {onPlace(){}} function setup({blockComponentRegistry: registry}) {'+
 ' const alias=registry; alias.registerCustomComponent(id,new Behavior()); } begin.subscribe(setup);';
assert.deepEqual(take(index(destructured)),[['example:ns','block',true,'startup','valid']]);
const shared=imports+'import {wire} from "./components/glow.js"; s.beforeEvents.startup.subscribe(ev=>wire(ev))';
assert.deepEqual(take(index(shared,[[helper,'export function wire(e){'+reg()+'}'] ])),block);
assert.deepEqual(take(index(imports+'const x=s; x.beforeEvents.startup.subscribe(({blockComponentRegistry:r})=>r.registerCustomComponent("dr:music_producer",{onTick:()=>{}}));')),block);
assert.equal(index(imports+'function dormant(){'+reg()+'}').records.length,0);
assert.equal(index(imports+'s.beforeEvents.startup.subscribe(e=>{ function noop(e){'+reg()+'} })').records.length,0);
assert.equal(index(imports+'s.beforeEvents.startup.subscribe(()=>{const e={};'+reg()+'})').records[0]?.phase!=='startup',true);
assert.equal(index('throw Error("Do not execute user input")').records.length,0);
const eventAt=(name,server)=>index(valid.replace('onPlace',name),[],{server}).records[0].callback;
assert.equal(eventAt('onPlayerDestroy','1.19.0'),'valid');
assert.equal(eventAt('onPlayerDestroy','2.0.0'),'invalid');
assert.equal(eventAt('onPlayerBreak','1.19.0'),'invalid');
assert.equal(eventAt('onBreak','2.0.0'),'invalid');
assert.equal(eventAt('onBreak','2.4.0'),'valid');
assert.equal(eventAt('onEntity','2.5.0'),'invalid');
assert.equal(eventAt('onEntity','2.6.0'),'valid');
assert.equal(eventAt('onNamedTick','2.12.0'),'valid');
const dash='North/components/block/glow.ts';
const definition='export default defineComponent(({name: setName,template,schema})=>{setName("dr:light");template(()=>({}))})';
assert.deepEqual(index(valid,[[dash,definition]]).extensions,['dr:light']);
assert.equal(index(valid,[[dash,definition.replace('"dr:light"','resolveId()')]]).extensionUnknown,true);
assert.equal(index(valid,[[dash,'unparseable < =']]).incomplete,false);
assert.equal(index(valid,[[dash,'unparseable < =']]).extensionUnknown,true);
assert.equal(index(valid,[[helper,definition]]).extensions.length,0);
console.log('Block and item registration AST checks passed.');
