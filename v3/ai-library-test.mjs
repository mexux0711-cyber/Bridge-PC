// Superior Bridge · IMe and Hirxs · GPL-3.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {load,L,bytes,hash,decode,get,sample,transfer,root,brisa} from './ai-library-fixture.mjs';
for(const key of ['bedrock-rules','entity','entity-resources','entity-rules'])await load(key);
globalThis.SBEntities={text:en=>en};
const P=await load('entity-project');
const {template}=await load('entity-ai-model');
const {scriptSource,nativeParts,tradePlan}=await load('entity-ai-output');
const {graphRecord,legacyRecord,tradeFile,scriptFile,choices,selectable,soundTable}=await load('library-ai');
const id='brisa:brisa',record=graphRecord(id),manifest='BP/manifest.json';
const json=d=>JSON.stringify(d,null,2)+'\n';
function set(p,path,d){
 for(let dir=ScriptFiles.parent(path);dir;dir=ScriptFiles.parent(dir))p.dirs.add(dir);
 p.data.set(path,bytes(typeof d==='string'?d:json(d)));
}
const target=(name,files={})=>sample({[manifest]:brisa[manifest],'RP/manifest.json':brisa['RP/manifest.json'],...files},name);
function advanced(){
 const graph=template('guardian','script');
 graph.layout.nodes.watch.comment='brisa:brisa animation.brisa.brisa.walk';
 graph.layout.nodes.watch.group='Group';graph.layout.zoom=1.5;
 graph.states[0].enter.push({type:'animation',value:'animation.brisa.brisa.walk'});
 graph.transitions[0].conditions.push({type:'type',subject:'target',value:'minecraft:zombie'},
  {type:'type',subject:'self',value:id},{type:'item',subject:'target',value:'minecraft:apple'});
 return graph;
}
async function actor(graph=advanced()){
 const source=sample();
 const sidecar=get(source.data,legacyRecord(id));
 source.data.delete(legacyRecord(id));
 const doc=get(source.data,root),bp=doc['minecraft:entity'];
 const native=nativeParts(graph,id,{name:'Brisa',height:15});
 Object.assign(bp.components,native.components);
 for(const key of ['events','component_groups'])if(native[key])bp[key]={...bp[key],...native[key]};
 bp.events={...bp.events,'foreign:event':{sequence:[]}};
 bp.components['minecraft:collision_box'].height=15;
 sidecar.fields.height=15;
 set(source,root,doc);
 if(graph.mode==='script')set(source,scriptFile(id),scriptSource(graph,id));
 const table=tradePlan(graph,id);
 if(table)set(source,table.path,table.text);
 set(source,record,{...sidecar,format:'superior-entity/2',ai:graph,hash:await hash(source.data.get(root))});
 return source;
}
test('scripted graph transfers as data with consent, verified output, credits, isolated duplicates and undo',async()=>{
 const src=await actor(),before=structuredClone(src.data);
 const path=scriptFile(id),text=decode(src.data.get(path));
 const code=ScriptDetect.classify({path,text});
 assert.deepEqual([code.kind,code.ambiguous,!!code.unsafe],['script',false,false]);
 const standalone=await transfer(src,path);
 assert(standalone.manifest.requirements.includes('@minecraft/server'));
 const pkg=await transfer(src);
 assert.deepEqual(src.data,before);
 src.data.clear();
 assert(!pkg.files.has(scriptFile(id)));
 assert(!pkg.files.has(manifest));
 assert(pkg.manifest.requirements.includes('scripts'));
 Object.assign(pkg.manifest,{author:'IMe',credits:'IMe and Hirxs',license:'GPL-3.0'});
 const dst=target('islands'),original=structuredClone(dst.data);
 const ctx=await L.scan(dst),p=await L.plan(ctx,pkg);
 assert.deepEqual(p.conflicts,[]);
 assert(p.issues.some(i=>i.code==='script'));
 assert(p.changes.some(c=>c.path===manifest));
 await assert.rejects(L.apply(ctx,p),{code:'script'});
 assert.deepEqual(dst.data,original);
 assert(await L.apply(ctx,p,{allowScripts:true}));
 const a=get(dst.data,graphRecord('islands:brisa'));
 assert.equal(a.hash,await hash(dst.data.get(a.path)));
 assert.equal(a.fields.height,15);
 assert.deepEqual(a.ai.layout,advanced().layout);
 assert.equal(a.ai.transitions[0].conditions[0].value,'minecraft:zombie');
 assert.equal(a.ai.transitions[0].conditions[1].value,'islands:brisa');
 assert.equal(a.ai.states[0].enter[0].value,'animation.islands.brisa.walk');
 assert.equal(decode(dst.data.get(scriptFile(a.id))),scriptSource(a.ai,a.id));
 assert.equal(ScriptDetect.classify({path:'BP/scripts/main.js',text:decode(dst.data.get('BP/scripts/main.js')),manifest:get(dst.data,manifest)}).kind,'script');
 assert(get(dst.data,a.path)['minecraft:entity'].events['foreign:event']);
 const back=await transfer(dst,a.path);
 for(const field of ['author','credits','license'])assert.equal(back.manifest[field],pkg.manifest[field]);
 const first=structuredClone(dst.data);
 const edited=advanced();edited.settings.grace=9;
 const second=await transfer(await actor(edited));
 const c2=await L.scan(dst),other=await L.plan(c2,second);
 assert.deepEqual(other.conflicts,[]);
 assert.equal(other.id,'islands:brisa_2');
 assert(await L.apply(c2,other,{allowScripts:true}));
 const b=get(dst.data,graphRecord(other.id));
 assert.equal(b.ai.settings.grace,9);
 assert.equal(get(dst.data,graphRecord(a.id)).ai.settings.grace,3);
 assert.equal(decode(dst.data.get(scriptFile(b.id))),scriptSource(b.ai,b.id));
 assert.equal(get(dst.data,manifest).modules.filter(m=>m.type==='script').length,1);
 assert.equal(get(dst.data,manifest).dependencies.filter(m=>m.module_name==='@minecraft/server').length,1);
 assert.equal(decode(dst.data.get('BP/scripts/main.js')).match(/superior_ai\//g).length,2);
 await L.undo(dst);
 assert.deepEqual(dst.data,first);
});

test('the merchant table follows the new actor id and remains a native, reversible trade',async()=>{
 const pkg=await transfer(await actor(template('merchant','native')));
 assert(pkg.files.has(tradeFile(id)));
 assert(!pkg.manifest.requirements.includes('scripts'));
 const dst=target('market'),before=structuredClone(dst.data);
 const ctx=await L.scan(dst),plan=await L.plan(ctx,pkg);
 assert.deepEqual(plan.conflicts,[]);
 assert(await L.apply(ctx,plan));
 const table=get(dst.data,root)['minecraft:entity'].components['minecraft:trade_table'].table;
 assert.equal('BP/'+table,tradeFile('market:brisa'));
 const trade=get(dst.data,'BP/'+table).tiers[0].trades[0];
 assert.equal(trade.wants[0].item,'minecraft:emerald');
 assert.equal(trade.gives[0].item,'minecraft:bread');
 assert.deepEqual(dst.data.get(manifest),before.get(manifest));
 await L.undo(dst);assert.deepEqual(dst.data,before);
});

test('a_b:c and a:b_c are separate even with a legacy sidecar in the destination',async()=>{
 assert.notEqual(graphRecord('a_b:c'),graphRecord('a:b_c'));
 const old=legacyRecord('a_b:c');
 const dst=target('a',{[old]:json({id:'a_b:c',format:'superior-entity/1'})});
 const ctx=await L.scan(dst);
 const pkg=await transfer(sample());
 const plan=await L.plan(ctx,pkg,{slug:'b_c'});
 assert.equal(plan.id,'a:b_c');
 assert.deepEqual(plan.conflicts,[]);
 await L.apply(ctx,plan);
 assert.equal(get(dst.data,old).id,'a_b:c');
 const side=get(dst.data,graphRecord(plan.id));
 assert.equal(side.id,'a:b_c');assert.equal(side.ai,null);
 assert((await transfer(dst,side.path)).files.has(graphRecord(plan.id)));
});

test('forged graphs, source divergence and edited entry files are not silently accepted',async()=>{
 const src=await actor(),pkg=await transfer(src);
 set(src,scriptFile(id),'// manual update');
 await assert.rejects(transfer(src),{code:'changed'});
 set(src,root,decode(src.data.get(root))+'\n');
 await assert.rejects(transfer(src),{code:'changed'});
 const dst=target('safety'),ctx=await L.scan(dst),plan=await L.plan(ctx,pkg);
 set(dst,manifest,decode(dst.data.get(manifest))+'\n');
 const before=structuredClone(dst.data);
 await assert.rejects(L.apply(ctx,plan,{allowScripts:true}),{code:'changed'});
 assert.deepEqual(dst.data,before);
 const r=get(pkg.files,record);
 r.ai.states[0].enter=[{type:'execute',value:'invalid'}];
 pkg.files.set(record,bytes(json(r)));
 const info=pkg.manifest.files.find(f=>f.path===record);
 info.size=pkg.files.get(record).length;info.sha256=await hash(pkg.files.get(record));
 await assert.rejects(L.encode(pkg));
});

test('missing typed references need an explicit local replacement or external decision',async()=>{
 const g=advanced();g.transitions[0].conditions.at(-1).value='brisa:gem';
 const pkg=await transfer(await actor(g));
 const dst=target('items',{'BP/items/blue.json':json({'minecraft:item':{description:{identifier:'items:blue'}}})});
 const ctx=await L.scan(dst);
 const [choice]=choices(ctx,pkg);
 assert.equal(choice.kind,'item');assert.deepEqual(choice.ids,['items:blue']);
 assert((await L.plan(ctx,pkg)).conflicts.some(e=>e.code==='missing'));
 const plan=await L.plan(ctx,pkg,{bindings:{[choice.key]:'items:blue'}});
 assert.deepEqual(plan.conflicts,[]);
 await L.apply(ctx,plan,{allowScripts:true});
 assert.equal(get(dst.data,graphRecord(plan.id)).ai.transitions[0].conditions.at(-1).value,'items:blue');
});

test('an ambiguous item can be rebound without renaming the actor of the same name',async()=>{
 const g=advanced();g.transitions[0].conditions.at(-1).value=id;
 const src=await actor(g);
 for(const name of ['azure','cobalt'])set(src,'BP/items/'+name+'.json',{'minecraft:item':{description:{identifier:id}}});
 const pkg=await transfer(src);
 assert(pkg.manifest.dependencies.some(d=>d.kind==='dynamic'&&d.role==='item'&&d.ref===id));
 const dst=target('colors',{'BP/items/blue.json':json({'minecraft:item':{description:{identifier:'colors:blue'}}})});
 const ctx=await L.scan(dst);
 assert.deepEqual(choices(ctx,pkg).map(c=>c.kind),['item']);
 const plan=await L.plan(ctx,pkg,{bindings:{['item|'+id]:'colors:blue'}});
 assert.deepEqual(plan.conflicts,[]);
 await L.apply(ctx,plan,{allowScripts:true});
 const cond=get(dst.data,graphRecord(plan.id)).ai.transitions[0].conditions;
 assert.equal(cond[1].value,'colors:brisa');assert.equal(cond[2].value,'colors:blue');
});

test('sound events travel with an audio clip and their graph references',async()=>{
 const src=target('brisa'),clip='RP/sounds/hello.ogg';
 set(src,clip,'OggS12345');
 set(src,soundTable,{sound_definitions:{'brisa.greeting':{sounds:['sounds/hello']},'other':{sounds:['sounds/other']}}});
 const actor=await design(src,'npc','native','brisa.greeting');
 const pkg=await transfer(src,actor.path),sound=await transfer(src,clip);
 assert.deepEqual(selectable(sound),['brisa.greeting']);
 assert(pkg.files.has(clip));
 const dst=target('sound',{[soundTable]:json({sound_definitions:{'brisa.greeting':{sounds:['sounds/existing']}}})});
 const ctx=await L.scan(dst),plan=await L.plan(ctx,pkg);
 assert.deepEqual(plan.conflicts,[]);
 await L.apply(ctx,plan);
 assert.equal(get(dst.data,graphRecord(plan.id)).ai.settings.signal,'brisa.greeting_2');
 const bp=get(dst.data,actor.path)['minecraft:entity'];
 const greeting=bp.components['minecraft:interact'].interactions[0].on_interact.event;
 assert.equal(greeting,'sound:bridge_react');
 assert.equal(bp.description.properties['sound:bridge_interaction'].client_sync,true);
 assert.equal(bp.events[greeting].set_property['sound:bridge_interaction'],true);
 const client=get(dst.data,'RP/entity/greeter.entity.json')['minecraft:client_entity'].description;
 assert.equal(client.sound_effects.bridge_interaction,'brisa.greeting_2');
 const effects=get(dst.data,'RP/animation_controllers/greeter.animation_controllers.json').animation_controllers;
 const states=effects[client.animations.bridge_fx_interaction].states;
 assert.equal(states.default.transitions[0].active,"query.is_alive && query.property('sound:bridge_interaction')");
 assert.equal(states.active.transitions[0].default,'!('+states.default.transitions[0].active+')');
 assert.deepEqual(get(dst.data,soundTable).sound_definitions['brisa.greeting'].sounds,['sounds/existing']);
});

async function design(pr,preset,mode,signal){
 const c=await P.scan(pr),m=await P.aiPreset(c,preset,mode);
 if(signal)m.ai.settings.signal=signal;
 const proposal=await P.plan(c,m,undefined,brisa['RP/textures/entity/brisa_skin_1.png']);
 await P.commit(c,proposal.rows);
 return proposal;
}
for(const [preset,mode] of [
 ...['guardian','merchant','companion','boss','vehicle','flee','npc'].map(k=>[k,'native']),
 ['guardian','script']
]){
 test('real planner, Library and subsequent non-destructive edit · '+preset+' '+mode,async()=>{
  const src=target('village');
  const actor=await design(src,preset,mode);
  const pkg=await transfer(src,actor.path);
  src.data.clear();
  const dst=target('bay'+preset+mode),ctx=await L.scan(dst);
  const plan=await L.plan(ctx,pkg,{name:'New '+preset});
  assert.deepEqual(plan.conflicts,[]);
  assert(await L.apply(ctx,plan,{allowScripts:mode==='script'}));
  const project=await P.scan(dst),prev=await P.existing(project,project.entities[0]);
  assert(prev.trusted);
  assert.equal(prev.m.ai.preset,preset);
  assert.equal(prev.m.ai.mode,mode);
  assert.equal(prev.m.name,'New '+preset);
  const update=await P.plan(project,{...structuredClone(prev.m),height:15},prev);
  await P.commit(project,update.rows);
  const reopened=await P.scan(dst),final=await P.existing(reopened,reopened.entities[0]);
  assert.equal(final.m.height,15);
  assert.deepEqual(final.m.ai,prev.m.ai);
  assert((await transfer(dst,final.row.path)).files.has(graphRecord(plan.id)));
 });
}
test('two linked scripts in one package install once and leave no traces after undo',async()=>{
 const src=target('linked'),first=await design(src,'guardian','script'),second=await design(src,'boss','script');
 const project=await P.scan(src),old=await P.existing(project,project.entities.find(e=>e.id===first.id));
 const m=structuredClone(old.m);
 m.ai.transitions[0].conditions.push({type:'type',subject:'target',value:second.id});
 await P.commit(project,(await P.plan(project,m,old)).rows);
 const pkg=await transfer(src,first.path);
 assert(pkg.files.has(graphRecord(second.id)));
 const dst=target('pairs'),before=structuredClone(dst.data),ctx=await L.scan(dst);
 const result=await L.plan(ctx,pkg);
 assert.deepEqual(result.conflicts,[]);
 assert.equal(result.changes.filter(c=>c.path===manifest).length,1);
 assert.equal(result.changes.filter(c=>c.path==='BP/scripts/main.js').length,1);
 await L.apply(ctx,result,{allowScripts:true});
 assert.equal(get(dst.data,graphRecord(result.id)).ai.transitions[0].conditions.at(-1).value,'pairs:ember');
 assert(dst.data.has(scriptFile('pairs:ember')));
 assert.equal(decode(dst.data.get('BP/scripts/main.js')).match(/superior_ai\//g).length,2);
 await L.undo(dst);assert.deepEqual(dst.data,before);
});
