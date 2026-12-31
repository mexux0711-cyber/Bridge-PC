// Regression probes for the shared editor. Run this file from the Android source root.
// The test uses the repository's in-memory fixture. No Minecraft data is accessed.
import assert from 'node:assert/strict'
import {load,brisa,sample,get} from './v3/ai-library-fixture.mjs'
for(const key of ['bedrock-rules','blocks','block-visual','block-preview','entity','entity-resources','entity-rules'])await load(key)
globalThis.SBEntities={text:en=>en}
const {inspectSource,planSource}=await load('placement-source')
const {analyze,plan}=await load('quality-core')
const P=await load('entity-project')
const block='minecraft:block',path='BP/blocks/test.json',half='minecraft:vertical_half',turn='minecraft:sixteen_way_rotation'
const pd='minecraft:placement_direction',pp='minecraft:placement_position',geo='minecraft:geometry',mat='minecraft:material_instances'
const bp={header:{min_engine_version:[1,26,40]}}
const base={id:'lab:probe',name:'Probe',slug:'probe',namespace:'lab',texture:'obsidian',light:5,seconds:2.5,format_version:'1.26.70'}
const build=visual=>BedrockBasics.block.build({...base,visual})
const codes=doc=>SuperiorBedrock.inspect(doc).filter(x=>x.code.includes('placement')).map(x=>x.code)
const issues=[]
function check(name,ok,evidence){
 console.log(ok?'PASS':'REPRODUCED',name,JSON.stringify(evidence))
 if(!ok)issues.push(name)
}
for(const traits of [{[pd]:{enabled_states:[half]}},{[pp]:{enabled_states:[turn]}},{}]){
 const doc={format_version:'1.26.40',[block]:{
  description:{identifier:'lab:probe',traits},
  components:{[geo]:{identifier:'geometry.lab.arrow',n_way_visual_rotation:{y:turn}},[mat]:{'*':{texture:'stone',render_method:'opaque'}}},
  permutations:[{condition:"q.block_state('minecraft:vertical_half') == 'top'",components:{'minecraft:light_emission':9}}]}}
 const files=new Map([[path,JSON.stringify(doc,null,2)]])
 const ctx={files,roots:['BP','RP'],bp:'BP',rp:'RP',config:{targetVersion:'1.26.70'}}
 const result=await analyze(ctx,{scripts:false})
 const rows=result.results.filter(x=>x.code.startsWith('block.placement.'))
 assert(rows.length>=1)
 const proposed=plan(files,rows.filter(x=>x.edit))
 const after=proposed.length?JSON.parse(proposed[0].text):doc
 const errors=codes(after)
 check('combined placement repair',!errors.length,{traits,proposed:after[block].description.traits,errors})
}
for(const condition of ["q.block_state('minecraft:vertical_half') == 'upper'","(q.block_state('minecraft:vertical_half')) == 'upper'","16 == q.block_state('minecraft:sixteen_way_rotation')","q.block_state('minecraft:sixteen_way_rotation') == (16)"]){
 const doc=build({orientation:16,verticalHalf:true})
 doc[block].permutations=[{condition,components:{'minecraft:light_emission':8}}]
 const errors=codes(doc)
 check('comparison diagnostic',errors.some(x=>x.endsWith('.value')),{condition,errors})
}
const source=build({orientation:16,verticalHalf:true,slab:true,permutations:[{state:half,value:'top',light:12,texture:'gold_block'}]})
const detached=inspectSource(JSON.stringify(source))
const view=BlockPreview.state(detached.display,{[turn]:'4',[half]:'top'})
check('imported texture',view.texture==='gold_block',{expected:'gold_block',actual:view.texture||detached.display.texture,light:view.light})
const external=structuredClone(source)
external[block].permutations=[
 {condition:"q.block_state('minecraft:vertical_half') == 'top'",components:{'minecraft:transformation':{translation:[0,0.5,0]}}},
 {condition:"q.block_state('minecraft:sixteen_way_rotation') == 4",components:{'minecraft:transformation':{rotation:[0,90,0]}}}
]
const opened=inspectSource(JSON.stringify(external))
const effective=BlockPreview.state(opened.display,{[turn]:'4',[half]:'top'})
check('overridden translation',!effective.lift,{expected:0,actual:effective.lift||0,approximate:opened.approximate})
function update(doc,delta){
 const json=JSON.stringify(doc)
 const {v,levels}=inspectSource(json)
 return JSON.parse(planSource(path,json,{...v,...delta},levels,bp,'1.26.70').after)
}
for(const name of ['Stone','Decoration minecraft:vertical_half']){
 const item=build({verticalHalf:true})
 item[block].components['minecraft:display_name']=name
 try{
  const changed=update(item,{verticalHalf:false})
  check('unused state removal',!changed[block].description.traits?.[pp],name)
 }catch(e){check('unused state removal',false,{name,message:e.message})}
}
const many=build({states:['a','b','c','d'].map(s=>({id:'lab:'+s,values:s==='d'?'true,false':Array.from({length:16},(_,i)=>i).join(',')}))})
many[block].description.traits={[pd]:{enabled_states:['minecraft:facing_direction']}}
try{
 const final=update(many,{verticalHalf:true})
 check('permutation count',false,{traits:final[block].description.traits,combinations:16**3*2*6*2})
}catch(e){check('permutation count',String(e).includes('65536'),e.message)}
const client='RP/entity/brisa.entity.json',tag='minecraft:client_entity'
for(const [first,second,shouldBlock] of [
 ['query.is_moving','query.is_moving',true],
 ['query.is_moving','!query.is_moving',false],
 ['query.is_sitting || query.is_moving','!query.is_sitting || query.is_moving',true]
]){
 const doc=JSON.parse(new TextDecoder().decode(brisa[client])),d=doc[tag].description
 const id=d.animations.idle
 delete d.animations.bridge_motion
 d.animations.custom=d.animations.walk
 d.scripts.animate=[{idle:first},{custom:second}]
 const pr=sample({...brisa,[client]:JSON.stringify(doc)})
 const c=await P.scan(pr),prev=await P.existing(c,c.entities[0]),m=structuredClone(prev.m)
 try{
  P.assign(m,'custom',id,c)
  const draft=await P.plan(c,m,prev)
  await P.commit(c,draft.rows)
  const aliases=get(pr.data,client)[tag].description.animations
  const duplicated=aliases.idle===id&&aliases.custom===id
  check('animation assignment',duplicated!==shouldBlock,{first,second,duplicated})
 }catch(e){check('animation assignment',shouldBlock&&/twice|verified|trigger|controller/.test(e.message),{first,second,message:e.message})}
}
console.log(issues.length,'reproduced cases')
if(issues.length)process.exitCode=1
