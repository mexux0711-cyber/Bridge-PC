// Superior Bridge · IMe and Hirxs · GPL-3.0
// A-F are observations of the decision engine, not observations of a live world.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import vm from 'node:vm';
const A=await import(pathToFileURL(resolve(process.argv[2]||'app/assets','entity-ai-model.js')));
const {template,logic,validate,step}=A;
const copies=x=>JSON.parse(JSON.stringify(x));
const errors=(g,ctx)=>validate(g,ctx).filter(i=>i.level==='error');
const check=(g,ctx)=>assert.deepEqual(errors(g,ctx),[]);
const bad=(g,code,ctx)=>assert.ok(errors(g,ctx).some(i=>i.code===code),JSON.stringify(validate(g,ctx)));
const guardian=()=>template('guardian','script');
const actor=(id,x,type='minecraft:zombie')=>({id,x,y:70,z:0,dim:'overworld',type,families:[type.split(':')[1]],
 visible:true,alive:true,health:20,maxHealth:20});
function trial(i=0,x=0,g=guardian(),memory={}){
 const self=actor('guardian'+i,x,'test:vigia'),target=actor('zombie'+i,x+8);
 const frames=[];
 return {g,self,target,memory,frames,run(dt=.1,extra={}){
  const result=step(g,memory,{self,target,...extra},dt);
  frames.push(result);
  return result;
 },count:type=>frames.flatMap(f=>f.actions).filter(a=>a.type===type).length};
}
const effect=(frame,type)=>frame.actions.find(a=>a.type===type);
const eq=(x,y)=>assert.equal(x,y);
const log=(name,detail)=>console.log('PASS',name,detail);
function drive(t){
 eq(t.run().state,'alert');
 eq(t.run().state,'chase');
}

for(const key of A.templates){
 for(const mode of ['native','script']){
  const t=template(key,mode);
  if(mode==='script'&&!A.scriptPresets.includes(key)){bad(t,'script');continue}
  check(t,{version:'1.26.70'});
  const moved=copies(t);
  moved.layout.nodes[moved.initial]={x:666,y:-321,group:'demo',comment:'Keep the trade table'};
  moved.layout.zoom=.51;moved.layout.x=45;moved.layout.y=2;
  moved.states[0].name='Vigía de prueba';moved.states.reverse();moved.transitions.reverse();
  check(moved);
  assert.deepEqual(logic(t),logic(moved));
  assert.doesNotMatch(JSON.stringify(logic(moved)),/Vigía de prueba|Keep the trade table|layout/);
  if(mode==='native'){
   moved.transitions[0].priority++;
   bad(moved,'native');
  }
 }
}
check(template(),{version:[1,21,130]});
bad(template(),'version',{version:'1.21.129'});
check(guardian(),{version:'1.26.0'});
bad(guardian(),'version',{version:'1.21.130'});
log('Catalog','7 native and 4 script presets. Layout, names and list order are private.');

{
 const t=trial();
 t.target.visible=false;
 const behind=t.run();
 eq(behind.state,'watch');eq(behind.reason,'hidden');eq(behind.failed,'visible');
 eq(behind.target,'');eq(t.count('sound'),0);
 t.target.visible=true;
 const event=t.run();
 eq(event.state,'alert');eq(event.target,t.target.id);eq(event.reason,'detect');
 eq(effect(event,'sound').value,'random.orb');eq(event.distance,8);
 eq(effect(t.run(),'chase').subject,'target');
 eq(t.count('sound'),1);
 t.self.x=6;
 eq(effect(t.run(),'attack').damage,4);
 for(let j=0;j<9;j++)eq(effect(t.run(),'attack'),undefined);
 eq(effect(t.run(),'attack').damage,4);
 t.target.x=8.02;
 eq(t.run().state,'chase');
 t.target.x=7.99;
 eq(t.run().state,'chase');
 t.target.x=7.8;
 eq(t.run().state,'attack');eq(t.count('attack'),2);
 eq(t.count('sound'),1);
 log('A','Wall at 8, acquire once, attack cooldown and reach hysteresis.');
}
{
 const t=trial();drive(t);t.self.x=3;
 t.target.visible=false;
 for(let i=0;i<20;i++)eq(t.run().state,'chase');
 assert.ok(Math.abs(t.frames.at(-1).timer-1)<1e-7);
 t.target.visible=true;
 const recovered=t.run();
 eq(recovered.reason,'recovered');eq(recovered.target,t.target.id);
 for(let i=0;i<20;i++)eq(t.run().state,'chase');
 eq(t.count('sound'),1);eq(t.count('return'),0);eq(t.memory.lost,0);
 log('B','Two seconds hidden, same target reacquired and no stale timeout.');
}
{
 const t=trial();drive(t);t.self.x=7;eq(t.run().state,'attack');
 t.target.visible=false;
 for(let i=0;i<29;i++)eq(t.run().state,'attack');
 eq(t.count('attack'),1);
 const returning=t.run();
 eq(returning.state,'return');eq(returning.reason,'timeout');eq(returning.target,'');
 eq(t.run(.1,{blocked:true}).state,'blocked');
 eq(t.run(1.9).state,'blocked');eq(t.run(.1).reason,'retry');
 t.self.x=2.01;eq(t.run().state,'return');
 t.self.x=2;eq(t.run().state,'watch');eq(t.count('attack'),1);
 const stuck=trial(2);drive(stuck);
 stuck.self.x=4;stuck.target.alive=false;
 eq(stuck.run().state,'return');stuck.run();
 eq(stuck.run(6).state,'blocked');
 log('C','Timeout at three seconds, blocked path, retry, arrival at exactly two.');
}
for(const [reason,delta] of [
 ['perimeter',{x:14.01}],['dead',{alive:false}],['dead',{disconnected:true}],['dimension',{dim:'nether'}]
]){
 const t=trial();drive(t);t.self.x=13;t.target.x=14;
 eq(t.run().state,'attack');
 Object.assign(t.target,delta);
 const exit=t.run(1);
 eq(exit.state,'return');eq(exit.reason,reason);eq(exit.target,'');eq(t.memory.target,'');
 eq(t.count('attack'),1);eq(t.run(2).state,'return');eq(t.count('attack'),1);
 log('D',reason+' clears target before attacking.');
}
{
 const t=trial();drive(t);
 const unrelated=actor('another',3);
 eq(t.run(2,{target:unrelated}).target,t.target.id);
 eq(t.run(1,{target:undefined}).state,'return');
 eq(t.count('sound'),1);
 const nonZombie=trial();
 eq(nonZombie.run(.1,{target:actor('wolf',2,'minecraft:wolf')}).state,'watch');
 nonZombie.target.x=10.01;eq(nonZombie.run().state,'watch');
 nonZombie.target.x=10;eq(nonZombie.run().state,'alert');
}
for(const family of ['zombie','player']){
 const g=guardian();g.settings.family=family;
 g.memory=[{key:'engaged',type:'boolean',value:false}];
 g.states[0].exit.push({type:'set',key:'engaged',value:true});
 check(g);
 const a=trial(1,-12,g),b=trial(2,23,g);
 for(const t of [a,b])Object.assign(t.target,{type:'minecraft:'+family,families:[family]});
 drive(a);eq(a.memory.values.engaged,true);
 b.target.visible=false;b.run();eq(b.memory.values.engaged,false);
 b.target.visible=true;drive(b);
 eq(a.memory.home.x,-12);eq(b.memory.home.x,23);
 a.self.x+=4;b.self.x+=7;
 a.target.visible=false;
 for(let j=0;j<31;j++){a.run();b.run()}
 eq(a.memory.state,'return');eq(b.memory.state,'attack');eq(a.memory.target,'');eq(b.memory.target,b.target.id);
 eq(a.count('sound'),1);eq(b.count('sound'),1);eq(a.count('attack'),0);eq(b.count('attack'),4);
 const reload=trial(2,30,g,{home:copies(b.memory.home)});
 reload.run(.1,{target:null});
 eq(reload.memory.home.x,23);eq(reload.memory.state,'watch');eq(reload.memory.values.engaged,false);
 eq(reload.memory.target,'');eq(reload.memory.lost,0);eq(reload.memory.nextAttack,0);
 reload.self.dim='nether';reload.run(.1,{target:null});eq(reload.memory.home.dim,'nether');eq(reload.memory.home.x,30);
 reload.self.alive=false;eq(reload.run().actions.length,0);eq(Object.keys(reload.memory).length,0);
 log('E',family+' targets, isolated memory, simulated chunk reload and dimension reset.');
}
{
 const g=guardian(),edge=g.transitions[0],second={...edge,id:'second',to:'chase',priority:3};
 g.transitions.push(second);check(g);
 const r=trial(0,0,g).run();
 eq(r.transition,'second');eq(r.priority,3);assert.deepEqual(r.losers,[edge.id]);
 second.priority=edge.priority;
 assert.ok(validate(g).some(i=>i.code==='priority'&&i.level==='warning'));
 eq(trial(0,0,g).run().transition,'second');
 second.weight=4;
 const outcomes=[1,400,4000,43210,1234567,98765].map(seed=>{
  const result=()=>trial(0,0,g).run(.1,{seed}).transition;
  const winner=result();eq(result(),winner);return winner;
 });
 eq(new Set(outcomes).size,2);
 const loop=guardian(),back=loop.transitions.find(t=>t.from==='chase'&&t.to==='attack');
 back.to='alert';back.trigger='always';
 bad(loop,'cycle');
 assert.match(validate(loop).find(i=>i.code==='cycle').detail,/alert.*chase.*alert/);
 back.wait=.1;check(loop);
 back.wait=0;back.trigger='damage';check(loop);
 log('F','Priorities, repeatable weighted choice, instant cycles and valid returns.');
}
{
 const o=trial(0,0,template('npc','script'));
 const r=o.run(.1,{interact:true,player:actor('p',1,'minecraft:player')});
 eq(r.state,'greet');eq(o.count('sound'),1);
 for(let j=0;j<10;j++)o.run();
 eq(o.memory.state,'wait');eq(o.count('sound'),1);
 const npc=trial(0,0,template('npc','native'));
 eq(npc.run(.1,{interact:true}).state,'greet');
 for(let j=0;j<19;j++)eq(npc.run(.1,{interact:true}).state,'greet');
 eq(npc.run().state,'wait');eq(npc.count('sound'),1);
 const flee=trial(0,0,template('flee','script'));
 const p=actor('player',5,'minecraft:player');
 eq(flee.run(.1,{target:p}).state,'flee');p.x=12;eq(flee.run(.1,{target:p}).state,'watch');
 const boss=trial(0,0,template('boss','script'));
 eq(effect(boss.run(.1,{target:p}),'chase'),undefined);
 p.x=3;boss.self.health=10;
 eq(effect(boss.run(.1,{target:p}),'chase').speed,1.5);eq(boss.memory.state,'second');
 boss.self.health=20;boss.run(.1,{target:p});boss.self.health=1;boss.run(.1,{target:p});
 eq(boss.count('sound'),1);
 const ride=trial(0,0,template('vehicle'));
 eq(ride.run(.1,{mounted:true}).state,'mounted');eq(ride.run(.1,{mounted:false}).state,'ready');
 eq(trial(0,0,template('merchant')).run(.1,{interact:true}).state,'trade');
 const pet=trial(0,0,template('companion'));
 eq(pet.run(.1,{owner:p}).state,'follow');
 eq(pet.run(.1,{owner:p,ownerDamage:true,attacker:pet.target}).state,'defend');
 log('Templates','NPC, flee, boss, merchant, ride and companion decisions.');
}
{
 const g=guardian();
 const victim=actor('victim',1),attacker=actor('attacker',2),owner=actor('owner',3),player=actor('player',4);
 const event={target:victim,attacker,owner,player,damage:3,time:12000};
 g.memory=[{key:'code',type:'string',value:'start'}];
 g.states[0].enter.push({type:'set',key:'code',value:'ready'});
 const tests=[
  ['health','self',20],['percent','self',100],['distance','target',1],['homeDistance','attacker',2],
  ['family','target','zombie'],['type','target','minecraft:zombie'],['visible','target',true],
  ['item','player','minecraft:apple'],['tag','attacker','infected'],['property','self',3,'test:rank'],
  ['tamed','self',true],['owner','owner',true],['time','self',12000],['state','self','watch'],
  ['memory','self','ready','code'],['mounted','self',false]
 ];
 function run(){
  const t=trial(0,0,g);
  Object.assign(t.self,{owner:owner.id,tamed:true,properties:{'test:rank':3}});
  player.item='minecraft:apple';attacker.tags=['infected'];
  return t.run(.1,event);
 }
 const conditions=tests.map(([type,subject,value,key])=>({type,subject,value,op:'==',...key?{key}:{}}));
 g.transitions[0].conditions=conditions;check(g);
 eq(run().state,'alert');
 for(const c of conditions){
  c.not=true;const r=run();eq(r.state,'watch');eq(r.failed,c.type);c.not=false;
 }
 g.transitions[0].match='any';conditions[0].not=true;eq(run().state,'alert');
 g.transitions[0].match='all';conditions[0].not=false;
 g.transitions[0].trigger='damage';
 g.states[1].enter=[{type:'event',subject:'attacker',value:'example:flash'},{type:'animation',subject:'player',value:'animation.guard'},
  {type:'particle',subject:'owner',value:'minecraft:heart_particle'}];
 check(g);assert.deepEqual(run().actions.map(a=>a.subject),['attacker','player','owner']);
 log('Selectors','All condition kinds, inversion, alternate conditions and resource action subjects.');
}
{
 const o=guardian();bad(o,'navigation',{navigation:false});bad(o,'speed',{speed:0});
 bad(o,'missing',{resources:{sound:['wrong.id']}});
 const corrupt=[
  ['format',g=>g.extra='unexpected'],['format',g=>g.layout.nodes.watch.file='unsafe'],
  ['format',g=>g.format='superior-ai/2'],['settings',g=>g.settings.range=Infinity],
  ['settings',g=>g.settings.home=15],['settings',g=>g.settings.signal='../bad'],
  ['state',g=>g.states[1].id='watch'],['state',g=>g.states[1].id='__proto__'],
  ['initial',g=>g.initial='elsewhere'],['action',g=>g.states[0].active.push({type:'eval'})],
  ['transition',g=>g.transitions[0].to='missing'],['transition',g=>g.transitions[0].wait=-1],
  ['memory',g=>g.memory.push({key:'constructor',value:1,type:'number'})],
  ['condition',g=>g.transitions[0].conditions.push({type:'memory',value:1,key:'missing'})],
  ['impossible',g=>g.transitions[0].conditions.push({type:'percent',op:'>',value:100})],
  ['impossible',g=>g.transitions[0].conditions.push({type:'health',op:'<',value:20},{type:'health',op:'>=',value:20})],
  ['size',g=>g.states=Array(97).fill(null)]
 ];
 for(const [code,edit] of corrupt){const v=guardian();edit(v);bad(v,code)}
 for(const value of [null,{},[],1,'',false])bad(value,'format');
 const last=guardian();
 last.transitions=last.transitions.filter(t=>t.from!=='alert');
 assert.ok(validate(last).some(i=>i.code==='unreachable'));
 assert.ok(validate(last).some(i=>i.code==='final'&&i.state==='alert'));
 last.states[1].final=true;assert.ok(!validate(last).some(i=>i.code==='final'&&i.state==='alert'));
 log('Validation','Broken references, invalid metadata, impossible rules and intentional terminal states.');
}
{
 // Only evaluate this repository's function, never project-provided code.
 const embedded=vm.runInNewContext('('+step.toString()+')',Object.create(null));
 const full=guardian(),runtime=logic(full),stateA={},stateB={};
 const self=actor('guard',0,'test:vigia'),target=actor('zombie',7);
 for(let i=0;i<160;i++){
  target.visible=i%60<28;self.x=i%40<20?i%10:0;
  const inputs={self,target};
  assert.deepEqual(copies(step(full,stateA,inputs,.1)),copies(embedded(runtime,stateB,inputs,.1)));
 }
 log('Parity','160 simulator decisions identical to the embedded function with exported logic.');
}
