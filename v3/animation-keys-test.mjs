// Superior Bridge · IMe and Hirxs · GPL-3.0
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const dir=resolve(process.argv[2]||'app/assets');
const raw=readFileSync(resolve(dir,'animation-keys.js'),'utf8');
const K=await import('data:text/javascript;base64,'+Buffer.from(raw).toString('base64'));
const {evaluate}=createRequire(import.meta.url)(resolve(dir,'entity-view.js'));
const clip=JSON.parse(readFileSync('v3/fixtures/brisa_look.animation.json')).animations['animation.brisa.brisa.look_around'];
const rotation=(data,t,side)=>evaluate(data,'head','rotation',t,side);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);
const point=(time,channel='rotation')=>({bone:'head',channel,time});
let a={animation_length:1,loop:true};
for(const [t,v] of [[0,0],[.5,20],[1,0]])a=K.key(a,'head','rotation',t,[0,v,0]);
assert.deepEqual([0,.25,.5,.75,1].map(t=>rotation(a,t)[1]),[0,10,20,10,0]);
assert.equal(K.number(' 0,725 '),.725);
assert.ok(Number.isNaN(K.number('0.5x')));
const total=d=>Object.values(d.bones).flatMap(b=>Object.values(b).flatMap(ch=>Object.keys(ch))).length;
assert.equal(total(clip),39);
const edited=K.key(clip,'head','rotation',.8,[-5,30,-6]);
const expected=structuredClone(clip);expected.bones.head.rotation['0.80'][1]=30;
assert.deepEqual(edited,expected);
assert.equal(clip.bones.tail,edited.bones.tail);
near(rotation(edited,.725)[1],24);near(rotation(clip,.725)[1],20);
near(rotation(edited,.5)[1],10.5);assert.deepEqual(rotation(edited,1.85),[-2,-16,4]);
const frozen={bones:{head:{position:2,scale:[2],rotation:{'0.50':{pre:[1,2,3],post:[4,5,6]}}}}};
const pre=K.key(frozen,'head','rotation',.5,[0,6,1],'pre');
assert.deepEqual(rotation(pre,.5,'pre'),[0,6,1]);assert.deepEqual(rotation(pre,.5),[4,5,6]);
assert.deepEqual(K.key(frozen,'head','position',.25,[2,2,4]).bones.head.position,{'0':2,'0.25':[2,2,4]});
assert.deepEqual(K.key(frozen,'head','scale',.3,[2,3,2]).bones.head.scale[0],[2]);
const mixed={bones:{head:{position:['query.anim_time',0,0],rotation:{0:[0,0,0],1:['variable.a',1,0]},
 scale:{'0.5':1,'0.50':2}}}};
for(const [ch,t] of [['rotation',.25],['rotation',1],['position',0],['scale',.5]])assert.throws(()=>K.key(mixed,'head',ch,t,[0,0,0]),/locked/);
assert.deepEqual(K.key(mixed,'head','rotation',0,[5,0,0]).bones.head.rotation[1],['variable.a',1,0]);
const group=[point(.5),point(0)],copied=K.read(a,group);
const shift=copied.map(k=>({...k,time:k.time+.5}));
assert.equal(K.transfer(a,group,shift,1).collisions.length,1);
assert.deepEqual(K.transfer(a,group,shift,1,true).clip.bones.head.rotation,{'0.5':[0,0,0],1:[0,20,0]});
assert.throws(()=>K.transfer(a,group,[{...shift[0],time:2}],1),/outside/);
assert.deepEqual(K.transfer(a,[point(.5)],[],1).clip.bones.head.rotation,{0:[0,0,0],1:[0,0,0]});
assert.equal(K.pose(clip,.8,evaluate).list.length,5);
assert.equal(K.lengthOf({...a,timeline:{'2.4':['event']}}).end,2.4);
assert.equal(K.track({bones:{head:{rotation:{'0.5':1,'0.50':2}}}},'head','rotation').reason,'duplicate');
const model={bones:{}};
for(let b=0;b<400;b++)model.bones['part_'+b]={rotation:Object.fromEntries(Array.from({length:50},(_,i)=>[String(i/10),[0,i,0]]))};
const next=K.key(model,'part_399','rotation',4.9,[12,90,6]);
assert.equal(total(next),20000);assert.equal(model.bones.part_0,next.bones.part_0);
assert.equal(next.bones.part_399.rotation['4.9'][0],12);
console.log('Animation tracks passed · Brisa, pre/post, constants, mixed data, conflicts and 20,000-key preservation');

// Keep a fixed phase through thousands of forward/backward steps, even
// when the origin isn't a grid point. Explicit jumps establish new origins.
for(const fps of [12,20,24,25,30,48,60]){
 const cursor=K.frameCursor();
 for(const start of [0,.125,.0000000000000001,.3333333333333333]){
  let t=start;
  for(let i=0;i<fps*100;i++)t=cursor.step(t,1,fps,110);
  assert.equal(t,start+100);
  for(let i=0;i<fps*100;i++)t=cursor.step(t,-1,fps,110);
  assert.equal(t,start);
 }
 assert.equal(cursor.step(.999,1,fps,1),1);
 assert.equal(cursor.step(1,-1,fps,1),(fps-1)/fps);
 assert.equal(cursor.step(.001,-1,fps,1),0);
 assert.equal(cursor.step(0,1,fps,1),1/fps);
 cursor.reset();
 assert.equal(cursor.step(.25,1,20,1),.30);
 assert.equal(cursor.step(.30,1,25,1),.34);
}
assert.equal(K.frameTime(.8,6,30),1);
assert.equal(K.translate(.2,.1,.7,0),.8);
const precise={bones:{head:{rotation:{
 '0.80':[1,0,0],'0.7999999999999999':[2,0,0],'0.99999999999991':[3,0,0],'1.00':[4,0,0]
}}}};
const patched=K.key(precise,'head','rotation',K.frameTime(0,30,30),[5,0,0]);
assert.deepEqual(patched.bones.head.rotation,{...precise.bones.head.rotation,'1.00':[5,0,0]});
assert.equal(K.at(K.track(patched,'head','rotation'),.7999999999999999).label,'0.7999999999999999');
assert.equal(rotation(patched,.7999999999999999)[0],2);
assert.equal(rotation(patched,.8)[0],1);
const batch={bones:{head:{position:{'0.1':1,'0.20':2,'0.30':3},scale:9}}};
const points=[point(.1,'position'),point(.2,'position')];
const moved=K.read(batch,points).map(p=>({...p,time:K.translate(p.time,.1,.2,0)}));
const denied=K.transfer(batch,points,moved,1);
assert(!denied.clip);
assert.deepEqual(denied.collisions,[{item:moved[1],label:'0.30',prior:3}]);
assert.deepEqual(K.transfer(batch,points,moved,1,true).clip.bones.head,{position:{'0.20':1,'0.30':2},scale:9});
assert.throws(()=>K.transfer(batch,points,[moved[0],moved[0]],1,true),/overlap/);
assert.deepEqual(batch.bones.head.position,{'0.1':1,'0.20':2,'0.30':3});
for(const extra of [{},{rotation:precise.bones.head.rotation}]){
 const relative={bones:{head:{relative_to:{rotation:'entity'},position:[1,2,3],...extra}}};
 const tr=K.track(relative,'head','rotation');
 assert.equal(tr.reason,'relative');
 assert(!tr.safe&&!K.canWrite(tr,.5));
 assert.throws(()=>K.key(relative,'head','rotation',.5,[0,10,0]),/locked/);
 assert.throws(()=>K.transfer(relative,[],[{...point(.5),value:[0,10,0]}],1),/locked/);
 assert.deepEqual(K.pose(relative,.5,evaluate).list.map(p=>p.channel),['position']);
 for(const ch of ['position','scale'])assert(K.canWrite(K.track(relative,'head',ch),.5));
}
console.log('Frame phase, adjacent timestamps, atomic group collisions and protected rotations passed');

// The third offset from 0.125 is exactly 0.375. The second offset is a
// repeating decimal, so starting a fresh clock there would miss the key.
const clock=K.frameCursor(),start=.125;
const t=clock.step(clock.step(start,1,12,2),1,12,2);
const head={rotation:{'0.125':[0,0,0],'0.375':[0,30,0],'0.37500000000000006':[0,27,0],
 '0.80':{pre:[1,2,3],post:[4,5,6]}},position:['query.anim_time',0,0]};
const frame=clock.phase(t,12);
const keyed=K.key({bones:{head}},'head','rotation',t,[0,14,0],'post',frame);
const [atTwo]=K.read(keyed,[point(t)]);
const atThree=K.shiftFrame(atTwo,1,12);
assert.equal(atThree.time,.375);
const cancelled=K.transfer(keyed,[],[atThree],2);
assert(!cancelled.clip);
assert.deepEqual(cancelled.collisions,[{item:atThree,label:'0.375',prior:[0,30,0]}]);
assert.deepEqual(clock.phase(t,12),frame);
const replaced=K.transfer(keyed,[],[atThree],2,true).clip;
assert.deepEqual(replaced.bones.head,{...head,rotation:{...head.rotation,[t]:[0,14,0],'0.375':[0,14,0]}});
assert.deepEqual(keyed.bones.head.rotation['0.375'],[0,30,0]);
assert.equal(K.shiftFrame(atTwo,1,20).time,K.frameTime(t,1,20));
assert.equal(clock.phase(t,20),undefined);
assert.equal(clock.phase(.125,12),undefined);
clock.reset();
assert.equal(clock.phase(t,12),undefined);

// A selection can contain keys from different frame origins and raw imported
// offsets. Moving and pasting apply a single displacement to every channel.
const groupKeys=K.read(keyed,[point(.125),point(t),point(.8)]);
const stamp=K.shiftFrame(groupKeys[0],1,12);
const pasted=K.relocate(groupKeys,groupKeys[0],stamp,12);
const shifted=groupKeys.map(p=>K.shiftFrame(p,1,12));
assert.deepEqual(pasted.map(p=>p.time),[stamp.time,.375,K.frameTime(.8,1,12)]);
assert.deepEqual(shifted.map(p=>p.time),pasted.map(p=>p.time));
for(const [remove,items] of [[[],pasted],[groupKeys,shifted]]){
 const denied=K.transfer(keyed,remove,items,2);
 assert.deepEqual(denied.collisions.map(k=>k.label),['0.375']);
 const changed=K.transfer(keyed,remove,items,2,true).clip;
 assert.deepEqual(changed.bones.head.rotation[shifted[2].time],head.rotation['0.80']);
 const again=K.read(changed,items);
 assert.deepEqual(again.map(p=>K.shiftFrame(p,-1,12).time),groupKeys.map(p=>p.time));
}
for(const fps of [12,20,24,25,30,48,60]){
 let sample=point(.125);
 for(let i=1;i<=fps;i++){
  sample=K.shiftFrame(sample,1,fps);
  assert.equal(sample.time,K.frameTime(.125,i,fps));
 }
 assert.equal(sample.time,1.125);
}
console.log('Frame-based duplicate, move and group paste retain exact offsets and occupied labels');

// Copy an off-grid pair onto a stepped destination whose grid origin has a
// repeating decimal. Its second key must land on the occupied grid tick.
for(const [fps,origin,gap,label] of [[12,4,1,'0.50'],[30,1,1,'0.10'],[60,2,3,'0.10']]){
 const source=point(.125),second=K.shiftFrame(source,gap,fps);
 const before={bones:{head:{rotation:{'0.125':[0,1,0],[label]:[0,30,0],
  '0.5000000000000001':{pre:[1,2,3],post:[4,5,6]}},position:['query.anim_time',0,0]}}};
 const original=K.key(before,'head','rotation',second.time,[0,14,0],'post',second.frame);
 const copied=K.read(original,[source,second]);
 const destination=K.shiftFrame(point(origin/fps),1,fps);
 const proposed=K.relocate(copied,copied[0],destination,fps);
 assert.equal(proposed[1].time,Number(label));
 assert.equal(K.shiftFrame(proposed[1],-gap,fps).time,destination.time);
 const denied=K.transfer(original,[],proposed,2);
 assert.equal(denied.clip,undefined);
 assert.deepEqual(denied.collisions,[{item:proposed[1],label,prior:[0,30,0]}]);
 const saved=K.transfer(original,[],proposed,2,true).clip;
 assert.deepEqual(saved.bones.head,{...original.bones.head,rotation:{...original.bones.head.rotation,
  [destination.time]:[0,1,0],[label]:[0,14,0]}});
 assert.deepEqual(original.bones.head.rotation[label],[0,30,0]);
}

// On a fresh import an exact grid key still has an integer frame number.
// Adjacent authored timestamps must never be mistaken for that grid key.
for(const fps of [12,20,24,25,30,48,60]){
 for(let i=1;i<fps;i++){
  const dest=point(.125),anchor=point(0),grid=point(i/fps);
  const pasted=K.relocate([anchor,grid],anchor,dest,fps);
  assert.equal(pasted[1].time,K.shiftFrame(dest,i,fps).time);
  assert.equal(K.translate(grid.time,anchor.time,dest.time,fps),pasted[1].time);
 }
}
const adjacent=K.relocate([point(.5),point(.5000000000000001)],point(0),point(.125),12);
assert.deepEqual(adjacent.map(p=>p.time),[.625,.6250000000000001]);
console.log('Group paste exact grid destinations, imported offsets and collision cancellation passed');
