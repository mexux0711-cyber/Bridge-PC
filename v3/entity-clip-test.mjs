// Superior Bridge · IMe and Hirxs · GPL-3.0
// Real scanner, JSONC editing, animation library and transaction journal.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {load,L,bytes,decode,brisa,skin,root,get,sample,transfer} from './ai-library-fixture.mjs';
for(const key of ['bedrock-rules','entity','entity-resources','entity-rules'])await load(key);
globalThis.SBEntities={text:en=>en};
const P=await load('entity-project'),A=await load('animation-keys');
const client='RP/entity/brisa.entity.json',rp='minecraft:client_entity';
const motion='RP/animation_controllers/brisa.animation_controllers.json';
const fixture=readFileSync('v3/fixtures/brisa_look.animation.json','utf8');
const look='animation.brisa.brisa.look_around',imported='RP/animations/brisa_look.animation.json';
const raw=p=>decode(brisa[p]);
const key='0.80';
const clone=structuredClone;
const pose={animation_length:1,loop:true,bones:{head:{rotation:{0:[0,0,0],0.5:[0,20,0],1:[0,0,0]}}}};
const target=name=>sample({'BP/manifest.json':brisa['BP/manifest.json'],'RP/manifest.json':brisa['RP/manifest.json']},name);
async function open(pr){
 const c=await P.scan(pr),prev=await P.existing(c,c.entities[0]);
 return {c,prev,m:clone(prev.m)};
}
const edited=(clip,y)=>A.key(clip,'head','rotation',.8,[-5,y,-6]);
const put=(pr,path,text)=>pr.data.set(path,bytes(text));
const changed=(before,after)=>[...new Set([...before.keys(),...after.keys()])].filter(p=>!ScriptFiles.dataEqual(before.get(p),after.get(p))).sort();

test('39-key import, assignment, staging undo/redo, commit, fresh reopen, zero-change save and journal restore',async()=>{
 const pr=sample(),before=clone(pr.data),{c,m,prev}=await open(pr);
 const result=await P.importFiles(c,[new File([fixture],'brisa_look.animation.json')],{kind:'animation'});
 assert.deepEqual(result.clips,[look]);
 const impact=P.clipImpact(c,m,look);
 assert.equal(impact.path,imported);assert(!impact.shared&&!impact.uncertain);
 const snapshot=clone({m,added:c.added});
 const original=P.animationFor(c,look),clip=edited(original,30);
 assert.equal(Object.values(clip.bones).flatMap(Object.values).reduce((n,v)=>n+Object.keys(v).length,0),39);
 const args={source:look,id:look,path:imported,slot:'idle',clip};
 assert(P.stageClip(c,m,args).changed);
 assert.equal(m.animationSlots.idle,look);
 const expected=fixture.replace('[-5, 22, -6]','[-5, 30, -6]');
 assert.equal(c.added.get(imported),expected);
 const redo=clone({m,added:c.added});
 P.setAssets(c,snapshot.added,snapshot.m);
 assert.equal(P.animationFor(c,look).bones.head.rotation[key][1],22);
 P.setAssets(c,redo.added,redo.m);
 assert.equal(P.animationFor(c,look).bones.head.rotation[key][1],30);
 assert(!P.stageClip(c,m,args).changed);
 assert.deepEqual(pr.data,before);
 const plan=await P.plan(c,m,prev);
 assert.deepEqual(plan.rows.map(r=>r.label).sort(),[imported,client]);
 await P.commit(c,plan.rows);
 assert.equal(decode(pr.data.get(imported)),expected);
 assert.equal(decode(pr.data.get(client)),raw(client).replace('animation.brisa.brisa.idle',look));
 assert.deepEqual(pr.data.get(motion),before.get(motion));
 const next=await open(pr);
 assert.equal(next.m.animationSlots.idle,look);
 assert.deepEqual(clone(P.animationFor(next.c,look)),JSON.parse(expected).animations[look]);
 await assert.rejects(P.plan(next.c,next.m,next.prev),/No changes/);
 await EntityJournal.undo(pr);
 assert.deepEqual(pr.data,before);
});

const entry='RP/animations/shared/old.animation.json';
const complex='\uFEFF'+[
 '// preserve header and BOM',
 '{"format_version":"1.8.0","animations":{',
 '  "animation.brisa.brisa.look_around":{',
 '   "animation_length": 3, "loop":true, "anim_time_update":"query.anim_time + query.delta_time",',
 '   "bones":{"head":{',
 '    "rotation":{"0.00":["math.sin(query.anim_time)",1,2],',
 '     "0.80": [-5, /* Y */ 22, -6], // head',
 '     "1.85":{"pre":[-2,-16,4],"post":[0,1,2]},},',
 '    "scale":{"0.0":[1,1,1],"1.0":{"post":[2,1,1],"lerp_mode":"catmullrom"}}',
 '   }},',
 '   "timeline":{"0.2":"variable.notice = 1;"},',
 '   "sound_effects":{"1.0":{"effect":"bell"}},"particle_effects":{"1.2":{"effect":"stars"}},',
 '   "third_party":{"tangent":42},',
 '  },',
 '  "animation.brisa.brisa.other":{"loop":true,"bones":{}},',
 '}}',''].join('\r\n');
const relevantClient=raw(client).replace('animation.brisa.brisa.idle',look);
const multi=(extra={})=>sample({...brisa,[client]:relevantClient,[entry]:complex,...extra});
test('a single numeric leaf in a mixed JSONC channel is the only changed span',async()=>{
 const pr=multi(),before=clone(pr.data),{c,m,prev}=await open(pr);
 assert(!P.clipImpact(c,m,look).shared);
 const clip=edited(P.animationFor(c,look),30);
 const modified=complex.replace('/* Y */ 22','/* Y */ 30');
 const args={source:look,id:look,path:entry,clip};
 const bad=clone(clip);delete bad.timeline;
 assert.throws(()=>P.stageClip(c,m,{...args,clip:bad}),/preserve/);
 assert.equal(c.added.size,0);
 P.stageClip(c,m,args);
 assert.equal(c.added.get(entry),modified);
 const earlier=clone(c.added);
 P.setAssets(c,new Map(),prev.m);
 assert.equal(P.animationFor(c,look).bones.head.rotation[key][1],22);
 P.setAssets(c,earlier,m);
 const plan=await P.plan(c,m,prev);
 assert.deepEqual(plan.rows.map(r=>r.path),[entry]);
 assert.deepEqual(plan.log,[['animations / '+look+' / bones / head / rotation / 0.80 / 1','22','30']]);
 await P.commit(c,plan.rows);
 assert.deepEqual(changed(before,pr.data),[entry]);
 assert.equal(decode(pr.data.get(entry)),modified);
 const after=await open(pr);
 const v=clone(P.animationFor(after.c,look));v.bones.head.rotation['1.85'].post[0]=3;
 P.stageClip(after.c,after.m,{...args,clip:v});
 assert.equal(after.c.added.get(entry),modified.replace('"post":[0,1,2]','"post":[3,1,2]'));
});

test('sharing, opt-in original, copy-on-write and unrelated aliases or controller scripts',async()=>{
 const other='RP/entity/neighbor.entity.json';
 const pr=multi({[other]:relevantClient.replace('brisa:brisa','demo:other')});
 const before=clone(pr.data),{c,m,prev}=await open(pr);
 const uses=P.clipImpact(c,m,look);
 assert(uses.shared&&uses.uses.some(k=>k.includes(other))&&uses.uses.some(k=>k.includes(motion)));
 const clip=edited(P.animationFor(c,look),30);
 const args={source:look,id:look,path:entry,clip,slot:'idle'};
 assert.throws(()=>P.stageClip(c,m,args),/confirm/);
 assert.equal(c.added.size,0);
 const fresh=P.clipTarget(c,m);
 assert.equal(fresh.id,look+'_2');
 P.stageClip(c,m,{...args,...fresh});
 await P.commit(c,(await P.plan(c,m,prev)).rows);
 assert.deepEqual(changed(before,pr.data),[fresh.path,client]);
 assert.equal(get(pr.data,client)[rp].description.animations.idle,fresh.id);
 const rawCopy=decode(pr.data.get(fresh.path));
 assert.match(rawCopy,/\/\* Y \*\/ 30/);
 assert.deepEqual(Object.keys(P.documentOf(rawCopy).animations),[fresh.id]);
 await EntityJournal.undo(pr);
 const original=await open(pr);
 P.stageClip(original.c,original.m,{...args,confirmShared:true});
 await P.commit(original.c,(await P.plan(original.c,original.m,original.prev)).rows);
 assert.deepEqual(changed(before,pr.data),[entry]);
 assert.equal(get(pr.data,other)[rp].description.animations.idle,look);
});

test('standalone clip, custom path, collisions, live changes and stale draft guards',async()=>{
 const pr=sample(),{c,m,prev}=await open(pr);
 const path='RP/animations/forest/look.animation.json';
 const args={...P.clipTarget(c,m),path,clip:pose};
 for(const wrong of ['BP/animations/look.json','RP/animations/../look.json','RP/animations/BRISA.animation.json','RP/entity/look.json']){
  assert.throws(()=>P.stageClip(c,m,{...args,path:wrong}));
  assert(!c.added.size);
 }
 P.stageClip(c,m,args);
 assert.throws(()=>P.stageClip(c,m,{...args,path:'RP/animations/other.json'}),/exists/);
 assert.equal(m.animationSlots.idle,prev.m.animationSlots.idle);
 const proposal=await P.plan(c,m,prev);
 assert.deepEqual(proposal.rows.map(r=>r.label),[path]);
 const file='RP/entity/new.entity.json';
 put(pr,file,relevantClient.replace('brisa:brisa','demo:new'));
 await assert.rejects(P.commit(c,proposal.rows),/references changed/);
 assert(!pr.data.has(path));
 const reloaded=await P.scan(pr);
 assert.throws(()=>P.setAssets(reloaded,c.added,m),/references changed/);
 pr.data.delete(file);
 await P.commit(c,proposal.rows);
 const saved=await open(pr);
 assert.deepEqual(clone(P.animationFor(saved.c,args.id)),pose);
 assert.equal(P.clipImpact(saved.c,saved.m,args.id).path,path);
 assert.equal(saved.m.animationSlots.idle,prev.m.animationSlots.idle);
});

test('preset creates a local document while preserving defaults, partial deletions and trailing commas',async()=>{
 const pr=sample(),{c,m,prev}=await open(pr);
 const original=clone(P.animationFor(c,'@idle')),clip=clone(original);
 clip.bones.head={rotation:{0:[0,0,0],0.5:[0,20,0],1:[0,0,0]}};
 const args={...P.clipTarget(c,m,'idle'),source:'@idle',slot:'idle',clip};
 P.stageClip(c,m,args);
 assert.deepEqual(P.animationFor(c,'@idle'),original);
 assert.equal(m.animationSlots.idle,args.id);
 await P.commit(c,(await P.plan(c,m,prev)).rows);
 const rawClip=decode(pr.data.get(args.path));
 put(pr,args.path,rawClip.replace('"0": [','/* preserve */ "0": ['));
 const again=await open(pr),data=clone(P.animationFor(again.c,args.id));
 data.bones.head.rotation={'0.125':[3,4,5]};
 P.stageClip(again.c,again.m,{...args,source:args.id,clip:data});
 const modified=again.c.added.get(args.path);
 assert.match(modified,/\/\* preserve \*\//);
 assert.deepEqual(clone(P.documentOf(modified).animations[args.id]),data);
});

test('scripted Vigía keeps hand-written script, AI, geometry, collision and private settings byte-identical',async()=>{
 const pr=target('forest'),ctx=await P.scan(pr),actor=await P.aiPreset(ctx,'guardian','script');
 const plans=await P.plan(ctx,actor,null,brisa[skin]);
 await P.commit(ctx,plans.rows);
 const script=[...pr.data.keys()].find(p=>p.startsWith('BP/scripts/superior_ai/'));
 assert(script);
 put(pr,script,decode(pr.data.get(script))+'\n// Creator code\n');
 const before=clone(pr.data),{c,m,prev}=await open(pr);
 const args={...P.clipTarget(c,m),clip:pose,slot:'idle'};
 P.stageClip(c,m,args);
 const plan=await P.plan(c,m,prev);
 assert(!plan.scriptConsent);
 await P.commit(c,plan.rows);
 assert.deepEqual(changed(before,pr.data),[args.path,'RP/entity/vigia.entity.json']);
});

test('typed RP Library transfer with custom roots remaps clip and controller, never a BP animation',async()=>{
 const pr=sample({...brisa,'BP/animations/other.json':fixture}),{c,m,prev}=await open(pr);
 const args={...P.clipTarget(c,m),path:'RP/animations/my_folder/clip.animation.json',slot:'idle',clip:pose};
 P.stageClip(c,m,args);
 await P.commit(c,(await P.plan(c,m,prev)).rows);
 const pkg=await transfer(pr);
 assert(pkg.files.has(args.path));assert(!pkg.files.has('BP/animations/other.json'));
 const bp='packs/logic',rpRoot='packs/visual';
 const dest=sample({[bp+'/manifest.json']:brisa['BP/manifest.json'],[rpRoot+'/manifest.json']:brisa['RP/manifest.json']},'other',bp,rpRoot);
 const project=await L.scan(dest),plan=await L.plan(project,pkg);
 assert.deepEqual(plan.conflicts,[]);
 await L.apply(project,plan);
 const reopened=await open(dest),id='animation.other.brisa.look_around';
 assert.equal(reopened.m.animationSlots.idle,id);
 assert.deepEqual(clone(P.animationFor(reopened.c,id)),pose);
 const rebuilt=await transfer(dest,root);
 assert.deepEqual(get(rebuilt.files,args.path).animations[id],pose);
 assert.equal(get(rebuilt.files,client)[rp].description.animations.idle,id);
 assert(get(rebuilt.files,motion).animation_controllers['controller.animation.other.brisa.bridge_motion'].states.idle);
});

test('interrupted write rolls back all touched files before accepting another save',async()=>{
 const pr=sample(),before=clone(pr.data),{c,m,prev}=await open(pr);
 const args={...P.clipTarget(c,m),clip:pose,slot:'idle'};
 P.stageClip(c,m,args);
 const plan=await P.plan(c,m,prev);
 const handle=pr.fileSystem.getFileHandle;
 let fail=true;
 const paths=new WeakMap();
 pr.fileSystem.getFileHandle=async(...input)=>{
  const h=await handle(...input);
  // Match FileSystemHandle identity for the empty placeholder created by
  // this write. The journal must never remove an unrelated replacement.
  paths.set(h,input[0]);
  h.isSameEntry=async other=>paths.get(other)===paths.get(h);
  if(fail&&input[0]===args.path){
   fail=false;h.createWritable=async()=>({async write(){throw Error('Interrupted')},async abort(){}});
  }
  return h;
 };
 await assert.rejects(P.commit(c,plan.rows),{code:'rollback'});
 const history=await EntityJournal.history(pr);
 if(history?.pending)await EntityJournal.undo(pr);
 assert.deepEqual(pr.data,before);
 await P.commit(c,plan.rows);
 assert.equal(get(pr.data,client)[rp].description.animations.idle,args.id);
});

test('unassigned animation survives two standalone Library transfers; entity transfer includes only active dependencies',async()=>{
 const pr=sample(),{c,m,prev}=await open(pr);
 const args={...P.clipTarget(c,m),clip:pose};
 P.stageClip(c,m,args);
 await P.commit(c,(await P.plan(c,m,prev)).rows);
 const actor=await transfer(pr);
 assert(!actor.files.has(args.path));
 const pkg=await transfer(pr,args.path);
 Object.assign(pkg.manifest,{author:'Test Creator',license:'Test attribution'});
 assert.equal(pkg.manifest.type,'animation');
 const dst=target('independent'),ctx=await L.scan(dst);
 const plan=await L.plan(ctx,pkg,{pickId:args.id});
 assert.deepEqual(plan.conflicts,[]);assert.equal(plan.pickId,args.id);
 await L.apply(ctx,plan);
 const opened=await P.scan(dst),model=P.fresh(opened,'peaceful');
 assert.deepEqual(clone(P.animationFor(opened,args.id)),pose);
 const impact=P.clipImpact(opened,model,args.id);
 assert(impact.shared&&impact.uses.some(s=>s.includes('Library')));
 const again=await transfer(dst,args.path);
 assert.deepEqual(again.files.get(args.path),pkg.files.get(args.path));
});

test('recover a draft to a new file after its original was removed',async()=>{
 const pr=multi(),{c,m,prev}=await open(pr);
 const prior=edited(P.animationFor(c,look),30);
 pr.data.delete(entry);
 const reopened=await open(pr),latest=reopened.c;
 const args={...P.clipTarget(latest,reopened.m,'rescued'),source:look,clip:prior,recovery:complex};
 assert.throws(()=>P.stageClip(latest,reopened.m,{...args,id:look,path:entry}));
 assert.throws(()=>P.stageClip(latest,reopened.m,{...args,recovery:undefined}));
 assert(P.stageClip(latest,reopened.m,args).changed);
 const plan=await P.plan(latest,reopened.m,reopened.prev);
 assert.deepEqual(plan.rows.map(r=>r.path),[args.path]);
 await P.commit(latest,plan.rows);
 assert(!pr.data.has(entry));
 assert.equal(reopened.m.animationSlots.idle,prev.m.animationSlots.idle);
 assert.match(decode(pr.data.get(args.path)),/\/\* Y \*\/ 30/);
});

test('a reused alias is replaced only once; multiple drivers and unconditional attacks require a decision in code',async()=>{
 const desc=get(new Map(Object.entries(brisa)),client);
 const d=desc[rp].description;
 d.animations.walk=d.animations.idle;d.animations.other_alias=d.animations.idle;
 d.scripts.pre_animation=['variable.keep_me = 1;'];
 const make=()=>sample({...brisa,[client]:JSON.stringify(desc)});
 const pr=make(),{c,m,prev}=await open(pr);
 const original=m.animationSlots.idle;
 assert(P.clipImpact(c,m,original).shared);
 const args={...P.clipTarget(c,m),clip:pose,slot:'idle'};
 P.stageClip(c,m,args);
 await P.commit(c,(await P.plan(c,m,prev)).rows);
 const after=get(pr.data,client)[rp].description;
 assert.equal(after.animations.idle,args.id);
 assert.equal(after.animations.walk,original);assert.equal(after.animations.other_alias,original);
 assert.deepEqual(after.scripts,d.scripts);
 assert.equal(decode(pr.data.get(motion)),raw(motion));
 d.scripts.animate.push('idle','attack');
 d.animations.attack=original;
 const dup=await open(make());
 for(const slot of ['attack','idle'])assert.throws(()=>P.stageClip(dup.c,dup.m,{...args,slot}),/trigger/);
 assert(!dup.c.added.size);
 P.stageClip(dup.c,dup.m,{...args,slot:''});
 assert.equal(dup.m.animationSlots.idle,original);
});

test('legacy controller bindings remain typed and local through Library remapping',async()=>{
 const desc=get(new Map(Object.entries(brisa)),client);
 const d=desc[rp].description;
 d.animation_controllers=[{legacy:d.animations.bridge_motion}];
 delete d.animations.bridge_motion;delete d.scripts;
 const pr=sample({...brisa,[client]:JSON.stringify(desc)});
 const pkg=await transfer(pr);
 assert(pkg.files.has(motion));
 const dst=target('legacy'),ctx=await L.scan(dst),plan=await L.plan(ctx,pkg);
 assert.deepEqual(plan.conflicts,[]);
 await L.apply(ctx,plan);
 const alias=get(dst.data,client)[rp].description.animation_controllers[0].legacy;
 assert.equal(alias,'controller.animation.legacy.brisa.bridge_motion');
 assert(get(dst.data,motion).animation_controllers[alias]);
});

test('relative rotation is protected before the first write and again when validating a staged file',async()=>{
 for(const extra of [{},{rotation:{'1.00':[0,42,0]}}]){
  const head={relative_to:{rotation:'entity'},position:[1,2,3],...extra};
  const data=JSON.stringify({format_version:'1.8.0',animations:{[look]:{bones:{head}}}});
  const pr=sample({...brisa,[entry]:data}),{c,m,prev}=await open(pr);
  const original=P.animationFor(c,look),bad=clone(original);
  bad.bones.head.rotation={'0.5':[0,10,0]};
  const args={source:look,id:look,path:entry};
  assert.throws(()=>P.stageClip(c,m,{...args,clip:bad}),/relative_to/);
  assert(!c.added.size);
  const good=A.key(original,'head','position',0,[1,2,4]);
  P.stageClip(c,m,{...args,clip:good});
  const staged=c.added.get(entry);
  c.added.set(entry,JSON.stringify({format_version:'1.8.0',animations:{[look]:bad}}));
  await assert.rejects(P.plan(c,m,prev),/relative_to/);
  c.added.set(entry,staged);
  await P.commit(c,(await P.plan(c,m,prev)).rows);
  assert.deepEqual(get(pr.data,entry).animations[look].bones.head,{...head,position:{0:[1,2,4]}});
  assert.equal(decode(pr.data.get(client)),raw(client));
 }
});

test('panel, unchanged staged selection, templates and review reject new double activation atomically',async()=>{
 const pr=sample(),{c,m,prev}=await open(pr);
 const before=clone(m),id=m.animationSlots.idle;
 assert.throws(()=>P.assign(m,'custom',id,c,()=>assert.fail('no undo snapshot for a rejected assignment')),/Idle.*twice/);
 assert.deepEqual(m,before);
 m.animationSlots.custom=id;
 assert.throws(()=>P.stageClip(c,m,{id,path:c.clips.get(id).path,clip:P.animationFor(c,id),source:id,slot:'custom'}),/Idle.*twice/);
 assert(!c.added.size);
 await assert.rejects(P.plan(c,m,prev),/twice/);
 assert.throws(()=>P.templateRow(c,m,'Duplicate'),/twice/);
 const restored=P.fromTemplate(c,m);
 assert(P.inspect(c,restored,null).some(x=>x.level==='error'&&x.message[0].includes('twice')));
 delete m.animationSlots.custom;
 P.assign(m,'walk',id,c);
 const plan=await P.plan(c,m,prev);
 const row=plan.rows.find(r=>r.label===client),ok=row.text;
 row.text=ok.replace('"idle"', '"custom"');
 await assert.rejects(P.commit(c,plan.rows),/other edits/);
 row.text=ok;
 await P.commit(c,plan.rows);
 const d=get(pr.data,client)[rp].description;
 assert.equal(d.animations.walk,id);
 assert.equal(d.animations.idle,id);
 assert.equal(decode(pr.data.get(motion)),raw(motion));
 const reopened=await open(pr);
 assert.throws(()=>P.assign(reopened.m,'custom',id,reopened.c),/twice/);
});

test('external aliases, co-active routes, exclusive states, dead-only animation, legacy backups and imports',async()=>{
 const clientDoc=JSON.parse(raw(client)),d=clientDoc[rp].description;
 const id=d.animations.idle,walk=d.animations.walk;
 const model=JSON.parse(raw(motion));
 const controller=model.animation_controllers[d.animations.bridge_motion];
 const openFiles=()=>open(sample({...brisa,[client]:JSON.stringify(clientDoc),[motion]:JSON.stringify(model)}));
 d.animations.custom=walk;
 d.scripts.animate.push({custom:'query.is_alive'});
 const active=await openFiles();
 assert.throws(()=>P.assign(active.m,'custom',id,active.c),/twice/);
 d.animations.custom=id;
 const legacy=await openFiles();
 legacy.m.health+=2;
 assert(!(await P.plan(legacy.c,legacy.m,legacy.prev)).changes.has(client));
 d.scripts.animate.pop();
 controller.states.walk.animations.push('custom');
 d.animations.custom=walk;
 const isolated=await openFiles();
 P.assign(isolated.m,'custom',id,isolated.c);
 assert(!(await P.plan(isolated.c,isolated.m,isolated.prev)).changes.has(motion));
 controller.states.idle.animations.push('custom');
 const simultaneous=await openFiles();
 assert.throws(()=>P.assign(simultaneous.m,'custom',id,simultaneous.c),/twice/);
 const c=active.c,m=P.fresh(c,'peaceful');
 Object.assign(m,{slug:'friend',name:'Friend',animationSlots:{custom:id,death:id}});
 assert(!P.inspect(c,m,null).some(x=>x.message[0].includes('twice')));
 P.associate(c,m,{clips:[id]});
 assert(!m.animationSlots.idle);
 assert.deepEqual(m.imports.choices.idle,[id]);
});

test('compound route negation covers the whole condition, with no Molang execution',async()=>{
 const a='query.is_sitting',b='query.is_moving',or=a+' || '+b;
 for(const [idle,custom,result] of [
  [or,'!'+or,'error'],
  ['!'+or,or,'error'],
  ['q.is_sitting || (query.is_moving)','(!q.is_sitting) || q.is_moving','error'],
  [or,'!(q.is_sitting || q.is_moving)',null],
  ['( '+or+' )','!(('+or+'))',null],
  [a+' && '+b,'!'+a+' && '+b,null],
  [a,'!(q.is_sitting)',null],
  [a,'!'+a+' || '+b,'warning'],
  ['q.property(\'demo:flag\')','q.property(\'demo:flag\')','error'],
  ['q.property(\'demo:flag\')','variable.unknown','warning'],
  ['globalThis.__animationSideEffect = 1; return 1;',b,'warning'],
  ['('.repeat(4096)+a+')'.repeat(4096),b,'warning']
 ]){
  const doc=JSON.parse(raw(client)),d=doc[rp].description,id=d.animations.idle;
  delete d.animations.bridge_motion;
  d.animations.custom=d.animations.walk;
  d.scripts.animate=[{idle},{custom}];
  const pr=sample({...brisa,[client]:JSON.stringify(doc)}),{c,m,prev}=await open(pr);
  const before=clone(m);
  if(result==='error'){
   assert.throws(()=>P.assign(m,'custom',id,c),/twice/,JSON.stringify({idle,custom}));
   assert.deepEqual(m,before);
   m.animationSlots.custom=id;
   await assert.rejects(P.plan(c,m,prev),/twice/);
  }else{
   P.assign(m,'custom',id,c);
   const issues=P.inspect(c,m,prev).filter(x=>/twice|verified trigger/.test(x.message[0]));
   assert.deepEqual(issues.map(x=>x.level),result?[result]:[],JSON.stringify({idle,custom}));
   if(result==='warning'){
    assert.match(issues[0].message[0],/Save without assigning/);
    P.stageClip(c,before,{...P.clipTarget(c,before),clip:pose,slot:''});
    assert.equal(before.animationSlots.custom,d.animations.custom);
   }else{
    await P.commit(c,(await P.plan(c,m,prev)).rows);
    const saved=get(pr.data,client)[rp].description;
    assert.equal(saved.animations.custom,id);
    assert.deepEqual(saved.scripts,d.scripts);
   }
  }
  assert.equal(globalThis.__animationSideEffect,undefined);
 }
});
