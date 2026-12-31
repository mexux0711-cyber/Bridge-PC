// Superior Bridge · IMe and Hirxs · GPL-3.0
import assert from 'node:assert/strict';
import {load} from '../v3/ai-library-fixture.mjs';
for(const key of ['bedrock-rules','blocks','block-visual','block-preview'])await load(key);
const {inspectSource,planSource}=await load('placement-source');
const {mergeCard}=await load('custom-guide');
const key='minecraft:block',path='BP/blocks/demo.json',half='minecraft:vertical_half',
 direction='minecraft:placement_direction',position='minecraft:placement_position',face='minecraft:block_face',
 turn='minecraft:sixteen_way_rotation',g='minecraft:geometry',link='n_way_visual_rotation';
const bp={header:{min_engine_version:[1,26,40]}};
const hand={format_version:'1.26.40',[key]:{
 description:{identifier:'sb:hand',traits:{[direction]:{enabled_states:[turn],y_rotation_offset:90},
 [position]:{enabled_states:[face,half]}},states:{'sb:test':[true,false]}},
 components:{[g]:{identifier:'geometry.sb.arrow',[link]:{y:turn},bone_visibility:{cap:true}},
 'minecraft:material_instances':{'*':{texture:'stone',render_method:'opaque'}},'sb:preserve':{x:2}},
 permutations:[
 {condition:" query.block_state( 'minecraft:vertical_half' ) == 'top' ",components:{'minecraft:light_emission':9}},
 {condition:"q.block_state('sb:test')",components:{'sb:hook':{a:[false,1]}}}
 ]}};
const source='\ufeff// Laboratory\r\n'+JSON.stringify(hand,null,2).replaceAll('\n','\r\n').replace('"cap"','/* layer */"cap"')+'\r\n';
const {v,levels}=inspectSource(source);
assert.equal(v.orientation,16);
assert.equal(v.blockFace,true);
assert.equal(v.rotateModel,true);
assert.equal(levels[0].level,9);
const update=(diff,rows=levels,doc=bp,target='1.26.70')=>planSource(path,source,{...v,...diff},rows,doc,target).after;
assert.equal(update({yRotationOffset:180}),source.replace('offset": 90','offset": 180'));
assert.equal(update({},[{...levels[0],level:14}]),source.replace('emission": 9','emission": 14'));
assert.throws(()=>update({verticalHalf:false}),/minecraft:vertical_half/);
assert.throws(()=>update({yRotationOffset:180},levels,{}),/min_engine_version/);
assert.throws(()=>update({yRotationOffset:180},levels,bp,'1.26.30'),/format_version/);
const changed=inspectSource(update({rotateModel:false}));
assert(!changed.v.rotateModel&&changed.v.verticalHalf&&changed.v.blockFace);
assert(!changed.doc[key].components[g][link]);
const off=inspectSource(update({orientation:0,rotateModel:false}));
assert.deepEqual([...off.doc[key].description.traits[position].enabled_states],[face,half]);
assert(!off.doc[key].description.traits[direction]);
const old=JSON.stringify(hand),next=structuredClone(hand);
next[key].permutations[0].components['minecraft:light_emission']=14;
assert.equal(mergeCard(path,source,old,JSON.stringify(next)),source.replace('emission": 9','emission": 14'));
const extended=source.replace('"sb:hook"','/* handwritten */ "sb:hook"');
assert.equal(mergeCard(path,extended,old,JSON.stringify(next)),extended.replace('emission": 9','emission": 14'));
assert.throws(()=>inspectSource(source.replace('"cap"','"cap":false,"cap"')));
console.log('PASS placement-only edits, versions, face coexistence, trait removal, JSONC and nested rules');

// The artifact verifier compares stdout across platforms byte for byte.
function test(name,run){run();console.log('PASS',name)}
const B=BedrockBasics.block,tf='minecraft:transformation',light='minecraft:light_emission',
 mat='minecraft:material_instances',cardinal='minecraft:cardinal_direction',facing='minecraft:facing_direction';
const build=(visual,format_version='1.26.70')=>B.build({id:'sb:probe',name:'Probe',texture:'obsidian',light:5,seconds:1,visual,format_version});
const revise=(doc,changes)=>{
 const text=typeof doc==='string'?doc:JSON.stringify(doc);
 const {v,levels}=inspectSource(text);
 return planSource(path,text,{...v,...changes},levels,bp,'1.26.70').after;
};
const top="q.block_state('minecraft:vertical_half') == 'top'",four="query.block_state('minecraft:sixteen_way_rotation') == 4";
const both={[turn]:4,[half]:'top'};

test('detached previews match material, light, lift, model and box rotation in all 3840 card samples',()=>{
 let samples=0;
 for(const orientation of [4,16])for(const rotateModel of [true,false])for(const slab of [true,false])for(const rotation of B.angles){
  const state=orientation===16?turn:cardinal;
  const visual={orientation,rotateModel,slab,rotation,verticalHalf:true,blockFace:true,permutations:[
   {state:half,value:'top',light:12,texture:'gold_block',rotation:90},
   {state,value:orientation===16?'4':'west',rotation:270},
   {state:face,value:'south',rotation:0,light:6},{state:half,value:'bottom',light:8}]};
  const doc=build(visual),{display,approximate}=inspectSource(JSON.stringify(doc));
  for(const i of B.placementStates(visual)[0].values.split(','))for(const side of ['top','bottom'])for(const dir of B.directions){
   const on={[state]:i,[half]:side,[face]:dir};
   const matches=doc[key].permutations.filter(({condition})=>condition.split(' && ').every(piece=>{
    const [,id,value]=piece.match(/'([^']+)'\) == '?([^']+)/);
    return on[id]===value;
   }));
   const active=Object.assign({},doc[key].components,...matches.map(p=>p.components));
   const result=BlockPreview.state(display,on);
   assert.equal(result.texture||display.texture,active[mat]['*'].texture);
   assert.equal(result.light,active[light]);
   assert.equal(result.lift||0,(active[tf]?.translation?.[1]||0)*16);
   const physical=active[tf]?.rotation?.[1]||0;
   assert.equal(result.boxRotation??result.rotation,physical);
   assert.equal(result.rotation,physical+(active[g]?.[link]?.y?180-22.5*i:0));
   samples++;
  }
  assert.equal(approximate,false);
 }
 assert.equal(samples,3840);
});

test('later transformation replaces rotation and translation together, retaining unrelated components',()=>{
 for(const version of ['1.26.40','1.26.50','1.26.60','1.26.70']){
  const doc=build({verticalHalf:true,orientation:16,slab:true,rotation:180},version);
  const body=doc[key];
  body.permutations=[
   {condition:top,components:{[tf]:{translation:[0,.5,0]},[light]:12,[mat]:{'*':{texture:'gold_block',render_method:'opaque'}}}},
   {condition:four,components:{[tf]:{rotation:[0,90,0]}}}
  ];
  const {display}=inspectSource(JSON.stringify(doc)),result=BlockPreview.state(display,both);
  assert.equal(result.lift||0,0);
  assert.equal(result.rotation,180);
  assert.equal(result.boxRotation,90);
  assert.equal(result.light,12);
  assert.equal(result.texture,'gold_block');
  assert.equal(BlockPreview.state(display,{...both,[turn]:3}).boxRotation,0);
  body.permutations.reverse();
  const reverse=BlockPreview.state(inspectSource(JSON.stringify(doc)).display,both);
  assert.equal(reverse.lift,8);
  assert.equal(reverse.boxRotation,0);
  assert.equal(reverse.rotation,90);
  assert.equal(BlockPreview.boxCorners(display.visual,'selection',reverse)[0][1],8);
  body.components[tf]={translation:[0,.25,0]};
  assert.equal(BlockPreview.state(inspectSource(JSON.stringify(doc)).display,{[turn]:0,[half]:'bottom'}).lift,4);
 }
});

test('unrepresentable rules are flagged, keeping the source intact',()=>{
 const doc=build({orientation:16,verticalHalf:true});
 doc[key].permutations=[{condition:top,components:{[tf]:{rotation:[90,0,0],scale:[1,2,1]}}}];
 assert.equal(inspectSource(JSON.stringify(doc)).approximate,true);
 doc[key].permutations.push({condition:top+' || '+four,components:{[light]:12}});
 const text='// retained\r\n'+JSON.stringify(doc);
 assert.equal(inspectSource(text).approximate,true);
 assert.equal(revise(text,{yRotationOffset:90}),text.replace('offset":180','offset":90'));
});

test('comments, descriptive values, similar names and quoted query text allow removal',()=>{
 const doc=build({verticalHalf:true,blockFace:true});
 const body=doc[key];
 body.components['minecraft:display_name']='Decoration '+half+" q.block_state('"+half+"')";
 body.components['sb:preserve']={hint:half};
 body.permutations=[{condition:"query.block_state('minecraft:vertical_half_extra') == 'minecraft:vertical_half'",components:{[light]:7}}];
 const text='\ufeff// '+half+'\r\n'+JSON.stringify(doc);
 const changed=revise(text,{verticalHalf:false});
 assert(changed.startsWith('\ufeff// '+half+'\r\n'));
 body.description.traits[position].enabled_states=[face];
 assert.equal(JSON.stringify(inspectSource(changed).doc),JSON.stringify(doc));
});

test('live queries and visual bindings locate the exact reference before removal',()=>{
 const doc=build({verticalHalf:true});
 const body=doc[key];
 const guarded=(where)=>assert.throws(()=>revise(doc,{verticalHalf:false}),e=>
  e.message.includes(path)&&e.message.includes(half)&&e.message.includes(where));
 for(const condition of [top,'query.block_state ( "'+half+'" )',"q.has_block_state('"+half+"')",four+' || ('+top+')']){
  body.permutations=[{condition,components:{[light]:7}}];
  guarded('permutations[0].condition');
 }
 delete body.permutations;
 body.components[g]={identifier:'geometry.sb.arrow',bone_visibility:{cap:top}};
 guarded('bone_visibility.cap');
 body.components[g]={identifier:'geometry.sb.arrow',[link]:{x:half}};
 guarded(link+'.x');
});

test('card edits check the merged JSONC, including extra traits and hand-written dependencies',()=>{
 const before=build({verticalHalf:true}),after=build({});
 const hand=structuredClone(before);
 hand[key].components['minecraft:display_name']='Decoration '+half;
 before[key].components['minecraft:display_name']=after[key].components['minecraft:display_name']=hand[key].components['minecraft:display_name'];
 const merge=(doc,from,to)=>mergeCard(path,'// hand\n'+JSON.stringify(doc),JSON.stringify(from),JSON.stringify(to));
 assert.equal(JSON.stringify(inspectSource(merge(hand,before,after)).doc),JSON.stringify(after));
 hand[key].permutations=[{condition:top,components:{[light]:11}}];
 assert.throws(()=>merge(hand,before,after),/permutations\[0\]\.condition/);
 // Adding a half must include the imported six-way direction in the limit.
 const old=build({blockFace:true}),next=build({blockFace:true,verticalHalf:true});
 const extended=structuredClone(old);
 extended[key].description.states={'sb:range':{values:{min:1,max:1366}}};
 extended[key].description.traits[direction]={enabled_states:[facing]};
 assert.throws(()=>merge(extended,old,next),/98352.*65536/);
});

test('an unrepresented facing direction raises the real count from 49152 to 98304',()=>{
 const doc=build({}),d=doc[key].description;
 d.states={'sb:a':{values:{min:0,max:15}},'sb:b':{values:{min:1,max:16}},'sb:c':Array.from({length:16},(_,i)=>i),'sb:flag':[true,false]};
 d.traits={[direction]:{enabled_states:[facing]}};
 assert.throws(()=>revise(doc,{verticalHalf:true}),/98304.*65536/);
 assert.equal(B.combinations(d),49152);
 assert.deepEqual(d.traits,{[direction]:{enabled_states:[facing]}});
});

test('count each native factor once, including compound traits and multi-block parts',()=>{
 const count=(trait,enabled_states,fields={})=>B.combinations({traits:{[trait]:{enabled_states,...fields}}});
 assert.equal(count(direction,[cardinal,'minecraft:corner_and_cardinal_direction']),20);
 assert.equal(count('minecraft:connection',['minecraft:cardinal_connections']),16);
 assert.equal(count('minecraft:multi_block',['minecraft:multi_block_part']),2);
 assert.equal(count('minecraft:multi_block',['minecraft:multi_block_part'],{parts:3}),3);
 assert.equal(count(direction,[cardinal,facing]),24);
 assert.equal(count(position,[face,half]),12);
});

test('the import limit is inclusive and inherited over-limit files still open for recovery',()=>{
 for(const n of [65535,65536,65537]){
  const doc=build({orientation:4,rotateModel:false});
  const d=doc[key].description;
  d.states={'sb:range':{values:{min:1,max:n}}};
  assert.doesNotThrow(()=>inspectSource(JSON.stringify(doc)));
  const reduce=()=>revise(doc,{orientation:0});
  if(n>65536)assert.throws(reduce,/65537.*65536/);
  else assert.equal(B.combinations(inspectSource(reduce()).doc[key].description),n);
 }
});
