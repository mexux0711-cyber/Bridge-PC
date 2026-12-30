// Superior Bridge · IMe and Hirxs · GPL-3.0
// Real Brisa and real journal with an isolated directory and an in-memory IDB.
import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',name+'.js')));
for(const k of ['script-files','script-detect','creation-files','script-journal'])await load(k);
const L=await load('library-core');
const {bytes,hash,allowed}=await load('library-core-graph');
const {parent,base,join,decode}=ScriptFiles;
const files=JSON.parse(execFileSync(process.platform==='win32'?'python':'python3',['-c',[
 'import zipfile,json,base64',
 'z=zipfile.ZipFile("examples/Brisa.brproject")',
 'print(json.dumps({p:base64.b64encode(z.read(p)).decode() for p in z.namelist()}))'
].join('\n')],{encoding:'utf8'}));
const brisa=Object.fromEntries(Object.entries(files).map(([p,d])=>[p,new Uint8Array(Buffer.from(d,'base64'))]));
const root='BP/entities/brisa.json',skin='RP/textures/entity/brisa_skin_1.png',lang='RP/texts/en_US.lang';
const get=(map,p)=>JSON.parse(decode(map.get(p)));
const sample=(initial=brisa,namespace='brisa',bp='BP',rp='RP')=>{
 const data=new Map(Object.entries(initial).map(([p,v])=>[p,bytes(v)]));
 const dirs=new Set(['',bp,rp]);
 for(const p of [...data.keys(),bp,rp])for(let d=parent(p);d;d=parent(d))dirs.add(d);
 const file=p=>({name:base(p),kind:'file',getFile:async()=>new Blob([data.get(p)]),async createWritable(){
  let staged;
  return {async write(content){staged=content.slice()},async close(){data.set(p,staged)}};
 }});
 const dir=p=>({name:base(p),kind:'directory',
  async *values(){for(const h of await fs.readdir(p))yield h},
  async removeEntry(name,options){
   assert.equal(options.recursive,false);
   const path=join(p,name);
   if(data.delete(path))return;
   assert(![...dirs,...data.keys()].some(k=>k.startsWith(path+'/')));
   assert(dirs.delete(path));
  }
 });
 const fs={
  async directoryExists(p){return dirs.has(p)},
  async getDirectoryHandle(p){assert(dirs.has(p));return dir(p)},
  async getFileHandle(p,create){
   if(!data.has(p)){
    assert(create);
    for(let d=parent(p);d;d=parent(d))dirs.add(d);
    data.set(p,new Uint8Array());
   }
   return file(p);
  },
  async readdir(folder){
   assert(dirs.has(folder));
   return [...Array.from(dirs).filter(p=>p&&parent(p)===folder).map(dir),
    ...Array.from(data.keys()).filter(p=>parent(p)===folder).map(file)];
  }
 };
 const pr={data,dirs,projectPath:'~project/'+namespace,name:namespace,bpUuid:'id.'+namespace,fileSystem:fs,
  config:{getAvailablePacks:()=>({behaviorPack:pr.projectPath+'/'+bp,resourcePack:pr.projectPath+'/'+rp}),
   get:()=>({namespace,targetVersion:'1.26.70'})},
  isLocal:true,absolutePath:p=>p,getFileTabWithPath:async()=>null};
 pr.app={project:pr,packExplorer:{async refresh(){}}};
 return pr;
};
const db=new Map();
globalThis.indexedDB={open(){
 const r={};queueMicrotask(()=>r.onsuccess());
 r.result={close(){},transaction(){
  const tx={objectStore:()=>({get:k=>send(db.get(k)),put:(v,k)=>send(db.set(k,structuredClone(v))),delete:k=>send(db.delete(k))})};
  function send(result){queueMicrotask(()=>tx.oncomplete());return {result:structuredClone(result)}}
  return tx;
 }};
 return r;
}};
const cache=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)}});
globalThis.ScriptIndex={async refresh(){}};
async function transfer(pr,path=root,options={}){
 const pkg=await L.collect(await L.scan(pr),path,options);
 return L.decode(await L.encode(pkg));
}
test('the bundled Brisa entry reproduces the reviewed .brproject and uses its original art',async()=>{
 const pr=sample();
 pr.bpUuid=get(pr.data,'BP/manifest.json').header.uuid;
 const pkg=await transfer(pr);
 const m=pkg.manifest;
 Object.assign(m,{author:'IMe and Hirxs',credits:'IMe and Hirxs · Superior Bridge Entity Designer',license:'GPL-3.0',
  name:'Brisa',origin:'',description:'A peaceful creature with a painted texture, idle and walk animations, and a spawn egg. Hold an apple to attract her.'});
 const blob=await L.encode(pkg);
 const raw=new Uint8Array(await blob.arrayBuffer()),digest=await hash(raw);
 const file='library-'+digest+'.brresource.json';
 const {id,name,type,version,target,identifier,author,license,description}=m;
 const row={id,name,type,version,target,identifier,author,license,description,file,hash:digest,size:blob.size};
 const {validateIndex}=await load('library-store');
 const index=validateIndex({format:'superior-library-index/1',revision:1,items:[row]});
 const dir=process.argv[2]||'app/assets';
 if(process.argv.includes('--write-brisa')){
  writeFileSync(resolve(dir,file),raw);
  writeFileSync(resolve(dir,'library-index.json'),JSON.stringify(index,null,2)+'\n');
 }
 const bundled=validateIndex(JSON.parse(readFileSync(resolve(dir,'library-index.json'),'utf8')));
 assert.deepEqual(bundled.items.find(r=>r.id===id),row);
 const saved=readFileSync(resolve(dir,file));
 assert.equal(await hash(saved),digest);
 const copy=await L.decode(saved);
 for(const p of copy.files.keys())if(p!==lang)assert.deepEqual(copy.files.get(p),pr.data.get(p),p);
});
test('Brisa transfers offline between custom project roots, can be reopened and copied twice, with exact undo',async()=>{
 const original=sample(),before=structuredClone(original.data);
 const pkg=await transfer(original);
 assert.deepEqual(original.data,before);
 const {manifest:m}=pkg;
 assert.equal(m.files.length,9);
 assert.equal(m.thumbnail,skin);
 assert(m.dependencies.some(d=>d.kind==='vanilla'&&d.ref==='minecraft:apple'));
 assert(!m.files.some(f=>/manifest|config|cards|pack_icon/.test(f.path)));
 assert(!decode(pkg.files.get(lang)).includes('pack.name'));
 original.data.clear();
 const rp='packs/look',bp='packs/logic';
 const dst=sample({[rp+'/texts/en_US.lang']:'## keep me\r\npack.name=Own pack\r\n',[bp+'/manifest.json']:'{"header":{"uuid":"keep"}}',
  [rp+'/manifest.json']:'{"header":{"uuid":"keep-rp"}}'},'other',bp,rp);
 const pristine=structuredClone(dst.data);
 const ctx=await L.scan(dst),plan=await L.plan(ctx,pkg,{name:'Wind'});
 assert.deepEqual(plan.conflicts,[]);
 assert.deepEqual(plan.issues,[]);
 assert.equal(plan.id,'other:brisa');
 assert(await L.apply(ctx,plan));
 const result=dst.data;
 assert.equal(get(result,bp+'/entities/brisa.json')['minecraft:entity'].description.identifier,'other:brisa');
 const client=get(result,rp+'/entity/brisa.entity.json')['minecraft:client_entity'].description;
 assert.equal(client.geometry.default,'geometry.other.brisa');
 assert.equal(client.animations.walk,'animation.other.brisa.walk');
 assert.equal(client.animations.idle,'animation.other.brisa.idle');
 assert.equal(client.animations.bridge_motion,'controller.animation.other.brisa.bridge_motion');
 assert.equal(client.render_controllers[0],'controller.render.other.brisa');
 assert.equal(client.spawn_egg.base_color,'#56acb3');
 assert.deepEqual(result.get(rp+'/'+client.textures.default+'.png'),brisa[skin]);
 assert(get(result,rp+'/animation_controllers/brisa.animation_controllers.json').animation_controllers[client.animations.bridge_motion]);
 assert(get(result,rp+'/animations/brisa.animation.json').animations[client.animations.idle]);
 assert(get(result,rp+'/render_controllers/brisa.render_controllers.json').render_controllers[client.render_controllers[0]]);
 const actor=get(result,'entity-designer/actor-other_brisa.json');
 assert.equal(actor.hash,await hash(result.get(bp+'/entities/brisa.json')));
 assert.equal(actor.fields.temptItem,'minecraft:apple');
 assert.equal(CreationFiles.records(dst)[0].options.path,'BP/entities/brisa.json');
 assert.match(decode(result.get(rp+'/texts/en_US.lang')),/^## keep me\r\npack.name=Own pack\r\nentity.other:brisa.name=Wind\r\n/);
 assert.deepEqual(result.get(bp+'/manifest.json'),pristine.get(bp+'/manifest.json'));
 const first=structuredClone(result);
 for(const k of ['bedrock-rules','entity','entity-resources','entity-rules'])await load(k);
 globalThis.SBEntities={text:en=>en};
 const P=await load('entity-project'),project=await P.scan(dst),previous=await P.existing(project,project.entities[0]);
 assert(previous.trusted);
 assert.equal(previous.m.geometry,'geometry.other.brisa');
 assert.equal(previous.m.health,20);
 assert.equal(previous.m.temptItem,'minecraft:apple');
 assert.equal(previous.m.animationSlots.walk,client.animations.walk);
 assert.equal(previous.m.animationSlots.idle,client.animations.idle);
 assert.equal(previous.m.name,'Wind');
 const reopened=await transfer(dst);
 assert.equal(reopened.manifest.identifier,'other:brisa');
 assert.equal(reopened.manifest.name,'Wind');
 const ctx2=await L.scan(dst);
 assert((await L.plan(ctx2,pkg,{rename:false})).conflicts.length);
 const second=await L.plan(ctx2,pkg,{rename:true});
 assert.equal(second.id,'other:brisa_2');
 assert.deepEqual(second.conflicts,[]);
 assert(second.reuse.includes(rp+'/'+client.textures.default+'.png'));
 assert(await L.apply(ctx2,second));
 assert.equal(get(result,bp+'/entities/brisa_2.json')['minecraft:entity'].description.identifier,second.id);
 assert.equal(CreationFiles.records(dst).length,2);
 assert.equal((await L.history(dst)).pending,false);
 await L.undo(dst);
 assert.deepEqual(dst.data,first);
 assert.equal(CreationFiles.records(dst).length,1);
});
test('a missing reference is visible. Cancelling between writes removes the copy and leaves the source untouched',async()=>{
 const src=sample();
 src.data.delete(skin);
 const original=structuredClone(src.data),pkg=await transfer(src);
 const dest=sample({[lang]:'pack.name=Keep'},'target'),before=structuredClone(dest.data);
 const ctx=await L.scan(dest),plan=await L.plan(ctx,pkg);
 assert(plan.issues.some(i=>i.code==='missing'&&i.ref==='textures/entity/brisa_skin_1'));
 const signal=new AbortController();
 let written=0;
 await assert.rejects(L.apply(ctx,plan,{signal:signal.signal,progress(n){written=n;if(n===3)signal.abort()}}),{name:'AbortError'});
 assert.equal(written,3);
 assert.deepEqual(dest.data,before);
 assert.deepEqual(src.data,original);
 assert.equal(CreationFiles.records(dest).length,0);
 assert.equal(await L.history(dest),undefined);
});
test('wire validation rejects corrupt, ambiguous, unsafe and forged resources and mutated plans',async()=>{
 const pkg=await transfer(sample()),blob=await L.encode(pkg);
 for(const path of ['C:/secret.txt','RP/../bad.js','BP/scripts/../bad.js','BP/scripts/CON.js','BP/scripts/.env.js','BP/scripts/private/a.js',
  'BP/manifest.json','RP/texts/manifest.lang','BP/config.json','BP/scripts/x.lnk','RP/textures/a.png:zone','RP/textures/..\\evil.png','BP/scripts/node_modules/index.js'])assert(!allowed(path),path);
 for(const mutation of [
  w=>w.files[0].data='A'+w.files[0].data.slice(1),
  w=>w.manifest.files[0].path=w.files[0].path='../app.js',
  w=>w.manifest.files[1].path=w.files[1].path=w.files[0].path,
  w=>w.manifest.files[1].size=1000000000,
  w=>w.manifest.files[0].link='BP/config.json',
  w=>w.manifest.requirements.push('fake'),
  w=>w.manifest.author='C:\\Users\\someone\\name',
  w=>w.manifest.id='evil'
 ]){
  const w=JSON.parse(await blob.text());mutation(w);
  await assert.rejects(L.decode(bytes(JSON.stringify(w))));
 }
 await assert.rejects(L.decode(bytes('{"manifest":1,"manifest":2}')));
 const ctx=await L.scan(sample({},'safe'));
 const plan=await L.plan(ctx,pkg);
 plan.changes[0].after[0]^=1;
 await assert.rejects(L.apply(ctx,plan),{code:'changed'});
 assert.equal(ctx.pr.data.size,0);
});
test('script references stay inert, transitive and require explicit opt-in',async()=>{
 const file='BP/scripts/a.js',part='BP/scripts/sub/b.js';
 const data={[file]:'import "./sub/b.js"; throw Error("NEVER EXECUTE")',[part]:'import {world} from "@minecraft/server"; import "../a.js";'};
 const pkg=await transfer(sample(data),file);
 assert(pkg.manifest.requirements.includes('@minecraft/server'));
 assert.equal(pkg.files.size,2);
 const ctx=await L.scan(sample({[part]:'// unchanged'},'scripts'));
 const plan=await L.plan(ctx,pkg);
 assert(plan.changes.every(c=>c.path.startsWith('BP/scripts/library_2/')));
 await assert.rejects(L.apply(ctx,plan),{code:'script'});
 await L.apply(ctx,plan,{allowScripts:true});
 assert.equal(decode(ctx.pr.data.get(part)),'// unchanged');
 assert.equal(decode(ctx.pr.data.get('BP/scripts/library_2/a.js')),data[file]);
 await L.undo(ctx.pr);
 await assert.rejects(transfer(sample({[file]:'const token="secret-token-12345";'}),file),{code:'unsafe'});
});
test('block transfer projects just the selected atlas, model, texture and loot keys. Manual JSONC and Molang survive',async()=>{
 const path='BP/blocks/oak.jsonc',atlas='RP/textures/terrain_texture.json',tex='RP/textures/blocks/oak.png';
 const loot='BP/loot_tables/blocks/oak.json',geo='RP/models/blocks/oak.geo.json';
 const project=sample({
  [path]:'\ufeff{\r\n // story:oak\r\n "minecraft:block": {"description":{"identifier":"story:oak"},'+
   '"components":{"custom:thing":{"description":{"identifier":"story:oak"},"name":"story:oak","filter":"q.name == \'story:oak\'"},'+
   '"minecraft:geometry":{"identifier":"geometry.story.oak"},"minecraft:loot":{"table":"loot_tables/blocks/oak.json"},'+
   '"minecraft:material_instances":{"*":{"texture":"oak","render_method":"opaque"}}}}}',
  [loot]:'{"pools":[{"entries":[{"type":"item","name":"story:oak"}]}]}',
  [atlas]:'{"texture_name":"atlas.terrain","texture_data":{"oak":{"textures":"textures/blocks/oak"},"private":{"textures":"elsewhere"}}}',
  [tex]:brisa[skin],
  [geo]:'{"minecraft:geometry":[{"description":{"identifier":"geometry.story.oak"}}]}',
  [lang]:'tile.story:oak.name=Oak\ntile.story:another.name=Other\n'
 });
 const pkg=await transfer(project,path);
 assert.equal(pkg.files.size,6);
 assert(!decode(pkg.files.get(atlas)).includes('private'));
 assert(!decode(pkg.files.get(lang)).includes('Other'));
 const dest=sample({
  [atlas]:'{\n// mine\n"texture_data": { "oak": {"textures":"textures/blocks/old"} }, "untouched":true}',
  [lang]:'pack.name=My existing language file\n'
 },'destination');
 const ctx=await L.scan(dest),plan=await L.plan(ctx,pkg);
 assert.deepEqual(plan.conflicts,[]);
 await L.apply(ctx,plan);
 const text=decode(dest.data.get(path));
 assert(text.startsWith('\ufeff{\r\n // story:oak\r\n'));
 assert(text.includes('"description":{"identifier":"destination:oak"}'));
 assert(text.includes('"custom:thing":{"description":{"identifier":"story:oak"},"name":"story:oak","filter":"q.name == \'story:oak\'"'));
 assert(text.includes('"texture":"oak_2"'));
 assert(text.includes('"identifier":"geometry.destination.oak"'));
 const target=decode(dest.data.get(atlas));
 assert(target.includes('// mine')&&target.includes('"oak_2"')&&target.includes('"untouched":true'));
 assert.equal(get(dest.data,loot).pools[0].entries[0].name,'destination:oak');
 assert(decode(dest.data.get(lang)).includes('tile.destination:oak.name=Oak'));
});
test('inventory classifies all portable types and binds JSON UI and DDUI without loading user code',async()=>{
 const ui='RP/ui/panel.json',defs='RP/ui/_ui_defs.json',dd='BP/scripts/form.ts';
 const p=sample({...brisa,
  [ui]:'{"namespace":"panel","contents":{"type":"image","texture":"textures/entity/brisa_skin_1"}}',
  [defs]:'{"ui_defs":["ui/panel.json","ui/unrelated.json"]}',
  [dd]:'import {CustomForm} from "@minecraft/server-ui"; new CustomForm().show(player);',
  'BP/scripts/more.js':'world.afterEvents.entityHurt;',
  'RP/sounds/hello.ogg':'OggS',
  'RP/particles/glow.particle.json':'{"particle_effect":{"description":{"identifier":"test:glow"}}}',
  'BP/items/key.json':'{"minecraft:item":{"description":{"identifier":"test:key"}}}',
  'BP/blocks/blue.json':'{"minecraft:block":{"description":{"identifier":"test:blue"}}}'
 });
 const ctx=await L.scan(p);
 assert.deepEqual(new Set(ctx.items.map(r=>r.type)),new Set(['model','texture','sound','entity','animation','particle','json-ui','ddui','script','item','block']));
 const pkg=await transfer(p,ui,{extra:[dd]});
 assert(pkg.manifest.requirements.includes('scripts'));
 assert(pkg.files.has(skin));
 assert.deepEqual(get(pkg.files,defs).ui_defs,['ui/panel.json']);
 const dst=sample({[defs]:'{"ui_defs":["ui/own.json"]}'},'panel');
 const plan=await L.plan(await L.scan(dst),pkg);
 assert.deepEqual(plan.conflicts,[]);
 const out=JSON.parse(decode(plan.changes.find(c=>c.path===defs).after));
 assert.deepEqual(out.ui_defs,['ui/panel.json','ui/own.json']);
});
test('named resource conflicts reject stale plans and changed reuse targets before any writes',async()=>{
 const pkg=await transfer(sample());
 const dst=sample({[skin]:brisa[skin]},'earlier'),ctx=await L.scan(dst),plan=await L.plan(ctx,pkg);
 dst.data.set(skin,bytes('a different texture'));
 const before=structuredClone(dst.data);
 await assert.rejects(L.apply(ctx,plan),{code:'changed'});
 assert.deepEqual(dst.data,before);
});
test('community variant retains attribution across reopen and new revisions with no external paths or origin identifiers in the portable data',async()=>{
 const dir=process.argv[2]||'app/assets';
 const catalog=JSON.parse(readFileSync(resolve(dir,'library-index.json'),'utf8'));
 const file=catalog.items.find(r=>r.identifier==='brisa:brisa').file;
 const original=await L.decode(readFileSync(resolve(dir,file)));
 const pr=sample({},'derivative'),ctx=await L.scan(pr);
 const plan=await L.plan(ctx,original,{name:'Breeze',slug:'breeze'});
 assert.deepEqual(plan.conflicts,[]);
 assert(plan.changes.some(c=>c.path.startsWith('library-resources/credit-')));
 await L.apply(ctx,plan);
 const path='BP/entities/breeze.json';
 const first=await transfer(pr,path);
 assert.notEqual(first.manifest.id,original.manifest.id);
 assert.equal(first.manifest.name,'Breeze');
 for(const key of ['author','credits','license'])assert.equal(first.manifest[key],original.manifest[key]);
 assert(!Array.from(first.files.keys()).some(p=>p.startsWith('library-resources/')));
 pr.data.set(path,bytes('// variant v2\n'+decode(pr.data.get(path))));
 const next=await transfer(pr,path);
 next.manifest.version='2.0.1';
 assert.equal((await L.decode(await L.encode(next))).manifest.id,first.manifest.id);
 assert.equal(next.manifest.author,first.manifest.author);
 next.manifest.version='2.00.1';
 await assert.rejects(L.encode(next),{code:'invalid'});
 await assert.rejects(L.undo(pr),{code:'changed'});
 assert(decode(pr.data.get(path)).startsWith('// variant v2\n'));
});
test('new duplicate IDs that appear at a different path after preview abort confirmation',async()=>{
 const pkg=await transfer(sample()),dst=sample({},'racing'),ctx=await L.scan(dst);
 const plan=await L.plan(ctx,pkg);
 dst.dirs.add('BP/entities');
 dst.data.set('BP/entities/external.json',bytes('{"minecraft:entity":{"description":{"identifier":"racing:brisa"}}}'));
 await assert.rejects(L.apply(ctx,plan),{code:'changed'});
 assert.equal(dst.data.size,1);
});
test('script root rename only changes its safe destination path, and does not rewrite code',async()=>{
 const path='BP/scripts/name.js',body='// name.js\nimport "./sub.js";';
 const pkg=await transfer(sample({[path]:body,'BP/scripts/sub.js':'export const x=3;'}),path);
 assert.equal(pkg.manifest.parameters.slug,'name');
 const ctx=await L.scan(sample({},'code'));
 const plan=await L.plan(ctx,pkg,{slug:'other'});
 const changed=plan.changes.find(c=>c.path==='BP/scripts/other.js');
 assert.deepEqual(changed.after,bytes(body));
 assert.equal(plan.id,'scripts/other.js');
});
