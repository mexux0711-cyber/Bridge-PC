// Superior Bridge · IMe and Hirxs · GPL-3.0
import assert from 'node:assert/strict';
import {load} from '../v3/ai-library-fixture.mjs';
for(const key of ['bedrock-rules','blocks','block-visual'])await load(key);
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
