// Bridge Mobile · GPL-3.0. Real generated programs, simulated @minecraft/server.
'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
for(const f of ['pack-rules','events','flow-engine','flow-drafts','flow-model','flow-preview','creation-files','pack-settings','template-model','template-store'])
 require('../app/assets/'+f+'.js');
const E=MobileFlowEngine,M=FlowModel,F=CreationFiles,T=MobileTemplateModel;
const options=[{name:'one',text:'1'},{name:'two',text:'2'}];
const toggle={name:'test:power',type:'toggle',text:'Abilities',default:true};
const slider={name:'test:cost',type:'slider',text:'Cost',min:0,max:5,step:.25,default:2.5};
const dropdown={name:'test:mode',type:'dropdown',text:'Mode',options,default:'two'};
const multiselect={name:'test:fx',type:'multiselect',text:'FX',options,defaults:['one','two']};
const list=[toggle,slider,dropdown,multiselect];
const settings=new Map(list.map(s=>[s.name,s.defaults??s.default]));
const check=(s,value='on')=>({...M.newStep('setting'),setting:s.name,kind:s.type,value});
const read=s=>({...M.newStep('readSetting'),setting:s.name,kind:s.type,key:'score'});
const start={type:'event',event:'use'};
const changed={type:'event',event:'packSettingChange',setting:toggle.name,kind:'toggle'};
const msg=message=>({type:'message',message});
function graph(...steps){
 return {v:1,nodes:steps.map((s,i)=>({id:'n'+(i+1),x:0,y:i*174,...(i<steps.length-1?{next:'n'+(i+2)}:{}),...s}))};
}
const choose=(step,trigger=start)=>graph(trigger,{...step,otherwise:'n4'},{...msg('yes'),next:null},msg('no'));
const card=flow=>({flow,namespace:'test',slug:'switch',name:'Switch'});
function fire(flow,values=settings,event={}){
 const calls=[],listeners=new Map();
 let reads=0;
 const player=()=>({
  isValid:true, values:new Map(),sendMessage:s=>calls.push(s),
  setDynamicProperty(k,v){this.values.set(k,v)},getDynamicProperty(k){return this.values.get(k)}
 });
 const players=[player(),player()];
 const world={
  afterEvents:Object.fromEntries(['itemUse','packSettingChange'].map(name=>[name,{subscribe:fn=>listeners.set(name,fn)}])),
  getPackSettings(){reads++;return Object.fromEntries(values)},
  getAllPlayers:()=>players
 };
 const code=E.build(card(flow));
 assert.doesNotMatch(code,/runInterval|setInterval|setTimeout/);
 assert.equal(code,E.build(card(structuredClone(flow))));
 vm.runInNewContext(code.replace(/^import \{ world \} from "@minecraft\/server";/,''),
  {world,console:{warn:message=>assert.fail(message)}},{timeout:1000});
 assert.equal(reads,0);
 assert.equal(listeners.size,1);
 if(M.root(flow).event==='use')listeners.get('itemUse')({source:players[0]});
 else listeners.get('packSettingChange')(event);
 assert.ok(reads<=1);
 return {calls,reads,players};
}
function trace(flow,values=settings){
 return MobileFlowPreview.trace(flow,[],{settings:values});
}
for(const [n,yes,no] of [
 [check(toggle),true,false],[check(toggle,'off'),false,true],
 [{...check(slider,''),amount:2.5,op:'gte'},2.5,2.25],
 [{...check(slider,''),amount:2.5,op:'lte'},2.5,2.75],
 [{...check(slider,''),amount:2.5,op:'eq'},2.5,3],
 [check(dropdown,'two'),'two','one'],[check(multiselect,'two'),['one','two'],['one']]
]){
 const flow=choose(n);
 E.validate(flow);E.validateSettings(flow,list);
 assert.deepEqual(E.ports(n),['next','otherwise']);
 for(const [value,result] of [[yes,'yes'],[no,'no']]){
  const selected=new Map([[n.setting,value]]);
  assert.deepEqual(fire(flow,selected).calls,[result]);
  assert.equal(trace(flow,selected).steps.at(-1).node.message,result);
 }
 assert.deepEqual(fire(flow,new Map()).calls,[]);
 assert.deepEqual(fire(flow,new Map([[n.setting,{}]])).calls,[]);
 assert.throws(()=>E.validateSettings(flow,[]),{nodeId:'n2'});
}
for(const [source,expected] of [[slider,2.5],[toggle,1]]){
 const flow=graph(start,read(source),{type:'compare',key:'score',op:'gte',amount:1},msg('ok'));
 const actual=fire(flow);
 assert.equal(actual.players[0].values.get('test:flow.score'),expected);
 assert.equal(trace(flow).player.values.get('score'),expected);
 assert.deepEqual(actual.calls,['ok']);
}
const ability=M.template('ability',{setting:toggle.name}).flow;
E.validate(ability);E.validateSettings(ability,list);
const multiple=graph(start,check(toggle),check(dropdown,'two'),check(multiselect,'one'),msg('ok'));
assert.equal(fire(multiple).reads,1);
assert.deepEqual(fire(multiple).calls,['ok']);
assert.equal(fire(graph(start,msg('ok'))).reads,0);
const onChange=choose(check(toggle),changed);
assert.deepEqual(fire(onChange,settings,{settingName:'test:other',settingValue:true}).calls,[]);
assert.deepEqual(fire(onChange,settings,{settingName:toggle.name,settingValue:false}).calls,['no','no']);
assert.equal(fire(graph(changed,msg('ok')),settings,{settingName:toggle.name,settingValue:true}).reads,0);
assert.throws(()=>E.validateSettings(choose(check(dropdown,'stale')),list),{nodeId:'n2'});
assert.throws(()=>E.validateSettings(choose({...check(slider),amount:20}),list),{nodeId:'n2'});
assert.throws(()=>E.validateSettings(choose(check(toggle)),[toggle,toggle]),{nodeId:'n2'});
for(const n of [read(dropdown),{...read(slider),key:''},check(toggle,'other'),{...check(slider),amount:Infinity},
 {...check(slider),op:'abc'},check(dropdown,''),{...changed,setting:'invalid'},{...check(toggle),kind:'other'}])
 assert.throws(()=>E.checkFields(n));
const t=T.create('script',card(onChange));
const shared=T.parse(MobileTemplateStore.share(t,'Tester','CC0'));
assert.ok(!JSON.stringify(shared).includes('test:power'));
const refs=T.settingRefs(shared);
assert.equal(refs.length,1);assert.equal(refs[0].nodes.length,2);
const bound=T.materialize(shared,{namespace:'dest',packBindings:{[refs[0].id]:'dest:active'}});
assert.deepEqual(E.settingNodes(bound.flow).map(n=>n.setting),['dest:active','dest:active']);

const memory=new Map();
globalThis.localStorage={
 get length(){return memory.size},key:i=>[...memory.keys()][i],getItem:k=>memory.get(k)??null,
 setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)
};
const manifest='BP/manifest.json';
const docs=new Map();
const put=m=>docs.set(manifest,JSON.stringify(m));
const pr={
 name:'Island',projectPath:'world/Island',bpUuid:'unique',
 config:{get:()=>({targetVersion:'1.26.70'}),getAvailablePacks:()=>({behaviorPack:'world/Island/BP'})},
 getFileTab:async()=>null,absolutePath:p=>p,updateFiles:async()=>{},app:{packExplorer:{refresh(){}}},
 fileSystem:{
  readJSON:async p=>JSON.parse(docs.get(p)),fileExists:async p=>docs.has(p),readFile:async p=>new Blob([docs.get(p)]),
  getFileHandle:async p=>p,writeFile:async(p,s)=>docs.set(p,s),unlink:async p=>docs.delete(p)
 }
};
const base={format_version:3,modules:[{type:'data',version:'1.0.0'}],settings:list,custom:{keep:true}};
const plan=flow=>F.plan(pr,'script',card(flow),null);
(async()=>{
 put(base);
 assert.deepEqual(await F.settings(pr),list);
 const book=FlowDrafts.book(pr),draft=book.begin(card(multiple),null);
 assert.equal(book.save(draft,'canvas',false),'saved');
 assert.deepEqual(FlowDrafts.book({...pr}).list()[0].o.flow,multiple);
 F.remember(pr,'script',card(ability));
 assert.deepEqual(F.settingIssues(pr,list),[]);
 assert.deepEqual(F.settingIssues(pr,list.slice(1)).map(i=>[i.id,i.draft]),[[toggle.name,false],[toggle.name,true]]);
 assert.equal(F.settingIssues(pr,[...list.slice(0,3),{...multiselect,options:options.slice(1)}]).length,1);
 await assert.rejects(plan(onChange),/beta/);
 const proposal=await plan(multiple);
 assert.ok(proposal.activate);
 assert.equal(docs.size,1);
 const proposed=JSON.parse(proposal.ops.find(o=>o.path===manifest).after);
 assert.deepEqual(proposed.settings,list);assert.deepEqual(proposed.custom,base.custom);
 assert.equal(proposed.modules.at(-1).version,'1.0.0');
 assert.equal(proposed.dependencies[0].version,'2.12.0');
 put({...base,settings:list.slice(1)});
 await assert.rejects(F.commit(pr,proposal.ops),/manifest/);
 assert.equal(docs.size,1);
 await assert.rejects(plan(multiple),{nodeId:'n2'});
 put(base);
 await F.commit(pr,proposal.ops);
 assert.deepEqual(JSON.parse(docs.get(manifest)),proposed);
 const inverse=[...proposal.ops].reverse().map(op=>({path:op.path,before:op.after,after:op.before}));
 await F.commit(pr,inverse);
 assert.equal(docs.size,1);assert.deepEqual(JSON.parse(docs.get(manifest)),base);
 put(proposed);docs.set('BP/scripts/main.js','');
 await assert.rejects(plan(onChange),/beta/);
 for(const api of PackRules.script.change){
  proposed.dependencies[0].version=api;put(proposed);
  const changePlan=await plan(onChange);
  assert.ok(changePlan.ops.every(op=>op.path!==manifest));
  assert.match(changePlan.ops[0].after,/world\.afterEvents\.packSettingChange/);
 }
 // Beta 11 (43adc7b) used a different diagnostic prefix. Both names in
 // player-authored messages must stay literal, even when recovering a backup.
 memory.clear();
 const saved=card(structuredClone(multiple)),file='BP/scripts/taller_switch.js';
 saved.flow.nodes.at(-1).message='[Superior Bridge] [Bridge Mobile]';
 const current=E.build(saved);
 const previous=current.replace('console.warn("[Superior Bridge] Nodo "','console.warn("[Bridge Mobile] Nodo "');
 assert.equal(require('node:crypto').createHash('sha256').update(previous).digest('hex'),
  '01cd731b2bd8ac092016656cbf110c04e01be50e4fb00e9f081ee4e18429d9cb');
 assert.notEqual(previous,current);
 docs.set(file,previous);docs.set('BP/scripts/main.js','import "./taller_switch.js";\n');
 const cards={format:'bridge-mobile/1',rows:[{kind:'script',options:saved}]};
 docs.set(F.cardsName,JSON.stringify(cards));
 assert.equal(await F.recover(pr,true),1);
 assert.deepEqual(F.backupCards(pr),cards);
 assert.equal(docs.get(file),previous);
 assert.equal(F.settingIssues(pr,list.slice(1))[0].id,toggle.name);
 const recovered=F.records(pr)[0].options;
 const template=T.parse(MobileTemplateStore.share(T.create('script',recovered),'Tester','CC0'));
 assert.equal(T.settingRefs(template).length,3);
 assert.equal(template.options.flow.nodes.at(-1).message,saved.flow.nodes.at(-1).message);
 const layout=structuredClone(recovered);layout.flow.nodes[0].x+=20;
 assert.deepEqual((await F.plan(pr,'script',layout,recovered)).ops,[]);
 await assert.rejects(F.plan(pr,'script',recovered,recovered),/No hay cambios/);
 const edited=structuredClone(saved);edited.flow.nodes.at(-1).message='edited';
 const edit=await F.plan(pr,'script',edited,recovered);
 assert.deepEqual(edit.ops,[{path:file,before:previous,after:E.build(edited)}]);
 for(const altered of [previous+'\n',previous.replace('player.sendMessage("[Superior Bridge]','player.sendMessage("[Bridge Mobile]'),
                       previous.replace('[Bridge Mobile] Nodo','[Other] Nodo')]){
  docs.set(file,altered);
  assert.equal(await F.recover(pr,true),0);
  await assert.rejects(F.plan(pr,'script',edited,recovered),/cambió fuera/);
  await assert.rejects(F.commit(pr,edit.ops),/Cambió/);
  assert.equal(docs.get(file),altered);
 }
 docs.set(file,previous);
 await F.commit(pr,edit.ops);
 assert.equal(docs.get(file),E.build(edited));
 docs.set(F.cardsName,JSON.stringify({...cards,rows:[{kind:'script',options:edited}]}));
 assert.equal(await F.recover(pr,true),1);
 console.log('Beta 11 script recovery, backup, templates, settings, layout edits and manual file guards passed.');
 console.log('Pack setting nodes passed. Typed branches, player variables, beta change signal, templates, draft restore and manifest guards.');
})().catch(e=>{console.error(e);process.exitCode=1});
