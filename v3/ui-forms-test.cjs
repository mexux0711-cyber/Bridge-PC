// Superior Bridge · IMe and hirxs · GPL-3.0
// Only this repository's generator output is loaded into a local Bedrock API double.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
require('../app/assets/flow-engine.js');
require('../app/assets/flow-model.js');
require('../app/assets/ui-strings.js');
require('../app/assets/ui-forms.js');
const F = SBForms;
const manifest = {format_version:2,header:{uuid:'67ba72dd-99ac-4bd8-bc06-e1197489e2eb',min_engine_version:[1,26,70]},
 modules:[{type:'data',uuid:'83ba72dd-99ac-4bd8-8a0f-04148cbd1127',version:[1,0,0]}]};
const files = {'BP/manifest.json': JSON.stringify(manifest,null,2)};
const ctx={files,targetVersion:'1.26.70'};
const err = p=>p.issues.filter(x=>x.severity==='error');
const shop=F.template('shop'), settings=F.template('settings');
const languages=['en','es','pt','fr','de','ru','zh','zh-TW','ja','ko','nl'];
for(const lang of languages){
 const localized=F.template('shop','market',lang);
 assert.ok(localized.title);
 if(lang!=='en')assert.notEqual(localized.title,'Market',lang);
 assert.deepEqual(err(F.generate(localized)),[]);
 assert.ok(F.template('players','players',lang).items[0].message.includes('{player}'));
}
const localForm=F.template('settings','cfg','pt');
localForm.items.find(i=>i.id==='summary').translate='sb.volume';
const localSource=F.generate(localForm).source;
assert.match(localSource,/new ObservableUIRawMessage/);
assert.match(localSource,/translate: "sb.volume"/);
assert.equal(localForm.title,'Minhas configurações');
for (const key of ['shop','settings','menu','dialogue','confirm','category','players','calculator','notification','score','form','ddui']) {
 const doc=F.template(key);
 const plan=F.generate(doc,ctx);
 assert.deepEqual(err(plan),[],key+' '+JSON.stringify(plan.issues));
 assert.equal(plan.source,plan.files[doc.path]);
 assert.ok(plan.files['BP/scripts/main.js'].includes(doc.id));
 const bp=JSON.parse(plan.files['BP/manifest.json']);
 assert.equal(bp.modules.length,2);
 assert.equal(bp.header.uuid,manifest.header.uuid);
 assert.equal(bp.dependencies.find(x=>x.module_name==='@minecraft/server-ui').version,doc.uiVersion);
 assert.ok(plan.source.includes('/scriptevent sb:'+doc.id+' open'));
}
assert.equal(F.types(settings).includes('image'),false);
assert.ok(F.types({...settings,uiVersion:'2.2.0'}).includes('image'));
assert.ok(F.types({...settings,uiVersion:'2.4.0'}).includes('multiButtonRow'));
assert.ok(err(F.generate({...settings,uiVersion:'2.0.0'},ctx)).length);
assert.ok(err(F.generate(settings,{...ctx,targetVersion:'1.26.20'})).length);
const buy=shop.items.find(i=>i.action==='buy');
const graph=F.flow(buy);
assert.equal(FlowModel.reachable(graph).size,graph.nodes.length);
assert.ok(graph.nodes.some(n=>n.type==='give'));
let state=F.simulate(shop,{scores:{coins:buy.price-1}},buy.id);
assert.equal(state.scores.coins,buy.price-1);
assert.equal(state.inventory[buy.item]||0,0);
state=F.simulate(shop,{scores:{coins:buy.price}},buy.id);
assert.equal(state.scores.coins,0);
assert.equal(state.inventory[buy.item],buy.amount);
assert.ok(F.preview(shop,state).items.some(i=>i.type==='label'&&i.text.includes('0')));
assert.ok(err(F.generate({...shop,items:[{...buy,price:-1}]},ctx)).length);
assert.ok(err(F.generate({...shop,path:'BP/scripts/../secrets.js'},ctx)).length);
assert.ok(err(F.generate({...shop,path:'BP/scripts/main.js'},ctx)).length);
assert.ok(err(F.generate({...shop,items:[{...buy,item:'bad;give @a x'}]},ctx)).length);
assert.ok(err(F.generate(shop,{...ctx,files:{...files,[shop.path]:'doSomething()'}})).length);
assert.equal(files['BP/manifest.json'],JSON.stringify(manifest,null,2));
const scriptManifest={...manifest,modules:[...manifest.modules,{type:'script',language:'javascript',entry:'scripts/main.js',
 uuid:'41e12a1b-859d-4a75-a152-48daf519ac1a',version:[1,0,0]}],dependencies:[
 {module_name:'@minecraft/server',version:'2.12.0'},{uuid:'9610b873-5484-4057-a17b-64397a038503',version:[1,0,0]}
]};
const working={'BP/manifest.json':JSON.stringify(scriptManifest),'BP/scripts/main.js':'// existing\r\n'};
const firstPlan=F.generate(shop,{...ctx,files:working});
assert.deepEqual(err(firstPlan),[]);
assert.equal(firstPlan.files['BP/scripts/main.js'],working['BP/scripts/main.js']+'import "./shop.js";\r\n');
const linked={...working,...firstPlan.files};
const frozen=Object.freeze({...ctx});
assert.equal(F.generate(settings,frozen).files['BP/manifest.json'],F.generate(settings,frozen).files['BP/manifest.json']);
assert.equal(F.template('shop','store','en',{files:{'BP/manifest.json':working['BP/manifest.json'],'BP/scripts/main.ts':'// TS'}}).path,'BP/scripts/store.ts');
for(const key of ['shop','settings','confirm']){
 const c={...ctx,targetVersion:'1.26.20'},legacy=F.template(key,key,'en',c),plan=F.generate(legacy,c);
 assert.equal(legacy.kind,'form');assert.equal(legacy.uiVersion,'2.0.0');
 assert.deepEqual(err(plan),[]);assert.doesNotMatch(plan.source,/Observable|CustomForm/);
}
const ambiguous={...working,'BP/scripts/main.ts':'// TS'};
assert.ok(err(F.generate(settings,{...ctx,files:ambiguous})).length);
const hidden={'BP/manifest.json':files['BP/manifest.json'],'BP/scripts/Main.ts':'// TS'};
assert.ok(err(F.generate(settings,{...ctx,files:hidden})).length);
const secondPlan=F.generate(settings,{...ctx,files:linked});
assert.deepEqual(err(secondPlan),[]);
assert.equal(secondPlan.files['BP/manifest.json'],undefined);
assert.equal(secondPlan.files['BP/scripts/main.js'],linked['BP/scripts/main.js']+'import "./settings.js";\r\n');
assert.ok(err(F.generate({...shop,items:[{...buy,condition:{source:'$score',op:'gte',value:'text'}}]})).length);


function fakeGame(doc){
 const source=F.generate(doc).source;
 const listeners={},instances=[],intervals=new Set(),logs=[];
 const objective={
  getScore:p=>p.money,
  setScore(p,n){p.money=n},
  addScore(p,n){p.money+=n;return p.money}
 };
 class Player{
  constructor(id){
   this.id=id;this.name=id;this.money=25;this.mail=[];this.store=new Map();this.slots=[];
   this.bag={size:2,getItem:i=>this.slots[i],setItem:(i,v)=>{this.slots[i]=v}};
  }
  sendMessage(m){this.mail.push(m)}
  getComponent(key){assert.equal(key,'minecraft:inventory');return {container:this.bag}}
  getDynamicProperty(k){return this.store.get(k)}
  setDynamicProperty(k,v){this.store.set(k,v)}
 }
 class ItemStack{
  constructor(item,n){this.typeId=item;this.amount=n;this.maxAmount=64}
 }
 class Observable{
  constructor(v,options){this.data=v;this.options=options;this.subs=new Set()}
  subscribe(f){this.subs.add(f);return f}
  unsubscribe(f){return this.subs.delete(f)}
  setData(v){if(this.data!==v){this.data=v;for(const f of this.subs)f(v)}}
  getData(){return this.data}
 }
 class CustomForm{
  constructor(p,t){this.player=p;this.title=t;this.parts=[];instances.push(this)}
  show(){return new Promise(ok=>{this.done=ok})}
  close(){this.done('ClientClosed')}
  isShowing(){return true}
 }
 for(const k of F.types(doc))CustomForm.prototype[k]=function(...xs){this.parts.push([k,...xs]);return this};
 const sub=k=>({subscribe:f=>{listeners[k]=f}});
 const world={scoreboard:{getObjective:o=>o==='coins'?objective:undefined},afterEvents:{itemUse:sub('use')}};
 const system={afterEvents:{scriptEventReceive:sub('script')},run:f=>f(),currentTick:30,
  runInterval(f){intervals.add(f);return f},clearRun(f){intervals.delete(f)}};
 const realm={world,system,ItemStack,Player,CustomForm,DataDrivenScreenClosedReason:{UserBusy:'UserBusy'},console:{warn:text=>logs.push(text)},
  ObservableString:Observable,ObservableNumber:Observable,ObservableBoolean:Observable};
 vm.runInNewContext(source.replace(/^import .+;$/gm,'').replace('export async function','async function'),realm,{timeout:1000});
 return {Player,instances,intervals,system,open:realm.open,listeners,logs};
}

async function tests(){
 const controlled=F.template('settings');
 controlled.onOpen={action:'message',message:'Opened'};
 controlled.onClose={action:'message',message:'Closed'};
 controlled.items.push({...F.control('button','test'),message:'Yes',
   condition:{source:'music',op:'eq',value:true,failure:'No'}});
 const cond=F.flow(controlled.items.at(-1));
 assert.equal(FlowModel.reachable(cond).size,4);
 let sim=F.simulate(controlled,{});
 sim=F.simulate(controlled,sim,'test');sim=F.simulate(controlled,sim,'music',false);
 sim=F.simulate(controlled,sim,'test');sim=F.simulate(controlled,sim,'close');
 assert.deepEqual(sim.messages,['Opened','Yes','No','Closed']);
 const reactive=fakeGame(controlled),player=new reactive.Player('P'),show=reactive.open(player);
 const screen=reactive.instances[0],handle=screen.parts.at(-1)[2];
 handle();screen.parts[1][2].setData(false);handle();screen.close();await show;
 assert.deepEqual(player.mail,sim.messages);
 const gated=F.template('shop');
 gated.items.find(i=>i.action==='buy').condition={source:'$score',op:'gt',value:30,failure:'Low'};
 const gatedGame=fakeGame(gated),p1=new gatedGame.Player('Q'),showGated=gatedGame.open(p1);
 gatedGame.instances[0].parts.find(([kind])=>kind==='button')[2]();
 assert.deepEqual(p1.mail,['Low']);assert.equal(p1.money,25);assert.equal(p1.slots.length,0);
 gatedGame.instances[0].close();await showGated;
 const game=fakeGame(shop);
 const p=new game.Player('A');
 const opened=game.open(p);
 await game.open(p);
 assert.equal(game.instances.length,1,'one session per player');
 const form=game.instances[0];
 const click=form.parts.find(([kind])=>kind==='button')[2];
 click();click();
 assert.equal(p.money,20);
 assert.equal(p.slots.length,1);
 assert.equal(p.slots[0].typeId,'minecraft:apple');
 assert.equal(form.parts[1][1].data,'Coins · 20');
 game.system.currentTick+=8;p.money=4;click();
 assert.equal(p.money,4);assert.equal(p.slots.length,1);
 assert.match(p.mail.at(-1),/Not enough/);
 game.system.currentTick+=8;p.money=9;p.bag.setItem=()=>{throw Error('failure')};click();
 assert.equal(p.money,9);assert.equal(p.slots.length,1);assert.equal(game.logs.length,1);
 game.system.currentTick+=8;p.bag.size=1;click();assert.equal(p.money,9);
 form.close();await opened;
 assert.equal(game.intervals.size,0);game.system.currentTick+=8;click();assert.equal(p.money,9);
 const cfg=fakeGame(settings);
 const a=new cfg.Player('A'),b=new cfg.Player('B');
 const first=cfg.open(a),second=cfg.open(b);
 const [fa,fb]=cfg.instances;
 const slide=fa.parts[2][2],toggle=fa.parts[1][2],level=fa.parts[4][2];
 assert.equal(toggle.options.clientWritable,true);assert.equal(slide.options.clientWritable,true);
 slide.setData(75);level.setData(2);
 assert.equal(fa.parts[3][1].data,'Volume 75%');
 toggle.setData(false);
 assert.equal(fa.parts[2][5].disabled.data,true);
 assert.equal(fb.parts[2][5].disabled.data,false);
 assert.equal(fb.parts[2][2].data,50);
 fa.close();fb.close();await Promise.all([first,second]);
 assert.equal(slide.subs.size+level.subs.size+toggle.subs.size,0);
 const again=cfg.open(a),restored=cfg.instances[2];
 assert.equal(restored.parts[1][2].data,false);
 assert.equal(restored.parts[2][2].data,75);
 assert.equal(restored.parts[4][2].data,2);
 restored.close();await again;
 cfg.listeners.script({id:'sb:settings',sourceEntity:a});assert.equal(cfg.instances.length,4);cfg.instances[3].close();
 globalThis.self=globalThis;
 await import('../app/assets/ui-forms-worker.js');
 const inspectSource=(source,path)=>{
  let result;globalThis.postMessage=v=>{result=v};
  globalThis.onmessage({data:{source,path}});
  return result;
 };
 const fresh={...ctx,inspectSource,linkGenerated:shop.path};
 const plan=F.generate(shop,fresh);
 const note=plan.source+'// Keep this note.\r\n';
 const edited=await F.parse(note,shop.path,fresh);
 assert.ok(edited._import);
 assert.deepEqual(Object.keys(F.generate(edited,fresh).files),[shop.path]);
 edited.manual=true;
 const authorized=F.generate(edited,fresh);
 assert.deepEqual(err(authorized),[]);
 assert.equal(authorized.files[shop.path],note);
 assert.equal(authorized.files['BP/manifest.json'],plan.files['BP/manifest.json']);
 assert.equal(authorized.files['BP/scripts/main.js'],plan.files['BP/scripts/main.js']);
 assert.deepEqual(Object.keys(F.generate(edited,{...fresh,linkGenerated:undefined}).files),[shop.path]);
 const existing={...fresh,files:{...files,[shop.path]:note}};
 assert.deepEqual(Object.keys(F.generate(edited,existing).files),[shop.path]);
 for(const extra of ['world.sendMessage("extra");','// note\u2028world.sendMessage("extra");']){
  const manual=await F.parse(plan.source+extra,shop.path,fresh);
  manual.manual=true;
  const detached=F.generate(manual,fresh);
  assert.deepEqual(Object.keys(detached.files),[shop.path]);
  assert.ok(detached.issues.some(i=>i.code==='ui.forms.unlinked'));
 }
 const collision={...fresh,files:{...files,'BP/scripts/Shop.ts':'// Keep'}};
 assert.ok(err(F.generate(edited,collision)).length);
 const foreign=await F.parse('import { CustomForm } from "@minecraft/server-ui"; new CustomForm(p,"Custom").show();',shop.path,fresh);
 foreign.manual=true;
 assert.deepEqual(Object.keys(F.generate(foreign,fresh).files),[shop.path]);
 for(const key of ['shop','settings','menu','dialogue','confirm','category','players','calculator','notification','score','form','ddui']){
  const doc=F.template(key);
  const generated=F.generate(doc,ctx);
  const again=await F.parse(generated.source,doc.path,{inspectSource});
  assert.equal(again._import,undefined,key);
  assert.equal(F.generate(again).source,generated.source);
 }
 const imported='\ufeffimport {CustomForm as Box, ObservableBoolean} from "@minecraft/server-ui";\r\n'+
  'const enabled = new ObservableBoolean(true,{clientWritable:true});\r\n'+
  'const panel=new Box(player,"Settings");\r\npanel.label("Label").toggle("Enabled", enabled);\r\n'+
  'panel.button("Apply",()=>{ throw Error("must never run") }); // keep\r\npanel.show();\r\n';
 const scriptPath='BP/scripts/foreign.ts';
 const hand=await F.parse(imported,scriptPath,{inspectSource});
 assert.equal(hand.form,'CustomForm');assert.equal(hand.items.length,3);
 assert.equal(F.generate(hand).source,imported);
 hand.items[0].text='Caption';hand.items[1].value=false;
 assert.equal(F.generate(hand).source,imported.replace('"Label"','"Caption"').replace('(true,','(false,'));
 hand.items.reverse();
 assert.ok(err(F.generate(hand)).length,'cannot reorder unrecognized source');
 const locked='globalThis.bad = true; /* not a form */';
 const safe=await F.parse(locked,scriptPath,{inspectSource});
 assert.equal(globalThis.bad,undefined);
 assert.equal(safe.readOnly,true);assert.equal(F.generate(safe).source,locked);
 await assert.rejects(F.parse('const foo = (',scriptPath,{inspectSource}));
 console.log('Ordered form generator · templates, validation, purchase, persistence, compiler AST and round trips passed');
}
tests().catch(error=>{console.error(error);process.exitCode=1});
