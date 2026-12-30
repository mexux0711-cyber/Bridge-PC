'use strict'
const assert=require('node:assert/strict')
const path=require('node:path')
require(path.resolve(process.argv[2]||path.join(__dirname,'../app/assets'),'entity-resources.js'))
const R=globalThis.SuperiorEntityResources
const id='studio:brisa',geometry='geometry.studio.brisa',texture='textures/entity/brisa'
const model=R.model(geometry),motions=R.motions(id)
const slots=['idle','walk','run','attack','hurt','death','fly','swim','sit','custom']
const triggers=['spawn','movement','idle','attack','hurt','death','interaction']
const opts={id,geometry,texture,variants:[texture+'_snow',texture+'_rose'],
 animationSlots:Object.fromEntries(slots.map(key=>[key,'animation.studio.brisa.'+key])),
 effects:Object.fromEntries(triggers.map(key=>[key,{sound:'studio.bell',particle:'studio:spark'}])),
 egg:{texture:'brisa_egg'},target:'1.26.70'}
const files=R.build(opts),meta=R.variantMetadata(opts)
const client='RP/entity/brisa.entity.json',server='BP/entities/brisa.json',geo='RP/models/entity/brisa.geo.json'
const ctrl='RP/animation_controllers/brisa.animation_controllers.json',render='RP/render_controllers/brisa.render_controllers.json'
const clips='RP/animations/brisa.animation.json',atlas='RP/textures/item_texture.json',sound='RP/sounds/sound_definitions.json'
const particle='RP/particles/spark.json'
const fixture=new Map(Object.entries({
 ...files,[server]:{format_version:'1.26.70','minecraft:entity':{
  description:{identifier:id,properties:{'studio:bridge_interaction':{type:'bool',client_sync:true,default:false}}},
  components:{'minecraft:health':{value:14}},...meta}},
 [geo]:{format_version:'1.16.0','minecraft:geometry':[model]},
 [clips]:{format_version:'1.8.0',animations:Object.fromEntries(slots.map(k=>[opts.animationSlots[k],motions[k]||{loop:true,bones:{head:{rotation:[0,1,0]}}}]))},
 [sound]:{sound_definitions:{'studio.bell':{sounds:['sounds/bell']}}},
 [particle]:{particle_effect:{description:{identifier:'studio:spark'}}},
 [atlas]:{texture_data:{brisa_egg:{textures:'textures/items/brisa'}}},
 'RP/textures/items/brisa.png':true,'RP/textures/blocks/other.png':null,
 ...Object.fromEntries([texture,...opts.variants].map(x=>['RP/'+x+'.png',null]))
}))
const description=map=>map.get(client)['minecraft:client_entity'].description
const d=description(fixture)
assert.deepEqual(d.spawn_egg,{texture:'brisa_egg'})
const renderer=files[render].render_controllers[d.render_controllers[0]]
assert.deepEqual(renderer.arrays.textures['Array.skins'],['Texture.default','Texture.variant_1','Texture.variant_2'])
assert.deepEqual(renderer.textures,['Array.skins[query.variant]'])
assert.deepEqual(meta.events['minecraft:entity_spawned'].randomize.map(entry=>
 meta.component_groups[entry.add.component_groups[0]]['minecraft:variant'].value),[0,1,2])
const controllers=files[ctrl].animation_controllers
assert.equal(Object.keys(controllers).length,triggers.length+1)
assert.match(JSON.stringify(controllers),/query\.property\('studio:bridge_interaction'\)/)
assert.match(JSON.stringify(controllers),/variable\.attack_time/)
assert.doesNotMatch(JSON.stringify(controllers),/query\.is_(attacking|interacting|flying)/)
for(const k of triggers){
 const states=controllers[d.animations['bridge_fx_'+k]].states
 for(const type of ['sound','particle']){
  const field=type+'_effects',alias=states.active[field][0].effect
  assert.equal(d[field][alias],opts.effects[k][type])
 }
}
for(const key of slots.slice(0,-1)){
 const state=controllers[d.animations.bridge_motion].states[key]
 assert.deepEqual(state.animations,[key])
 assert(!state.transitions.some(t=>t[key]))
}
assert(R.limitations(opts).every(x=>x.message.length===2&&x.level==='suggestion'))
const plain=R.build({id,geometry,texture,egg:{base:'#aabb00',overlay:'#AABB11'}})
assert.equal(plain[client]['minecraft:client_entity'].description.spawn_egg.base_color,'#aabb00')
assert(!plain[ctrl])
assert.deepEqual(R.variantMetadata({id}),{component_groups:{},events:{}})
for(const invalid of [{id:'test:../other'},{texture:'textures/../escape'},{variants:['textures/bad.png']},
 {animationSlots:{idle:'not an animation'}},{egg:{base:'#foobar'}},{effects:{attack:{sound:'../bad'}}}])
 assert.throws(()=>R.build({...opts,...invalid}))

assert.deepEqual(R.validateGeometry(model),[])
assert.equal(model.description.texture_width,R.textureSize)
const painted=new Set()
R.paint({fillRect(x,y,w,h){
 assert(x>=0&&y>=0&&x+w<=64&&y+h<=64)
 painted.add(this.fillStyle)
}})
assert(painted.size>=10)
for(const motion of Object.values(motions)){
 assert(motion.loop)
 for(const [name,bone] of Object.entries(motion.bones)){
  assert(model.bones.some(b=>b.name===name))
  for(const keys of Object.values(bone)){
   const times=Object.keys(keys).map(Number)
   assert.equal(times[0],0);assert.equal(times.at(-1),motion.animation_length)
   assert.deepEqual(Object.values(keys)[0],Object.values(keys).at(-1))
   assert(Object.values(keys).every(v=>v.length===3&&v.every(Number.isFinite)))
  }
 }
}
for(const [mutate,needle] of [
 [g=>g.bones[0].parent='head',/cycle/i],
 [g=>g.bones.push(g.bones[1]),/duplicate/i],
 [g=>g.bones[1].parent='none',/missing parent/i],
 [g=>g.bones[2].pivot=[1,NaN,3],/pivot/],
 [g=>g.bones[1].cubes[0].rotation=[0,0],/rotation/],
 [g=>g.bones[1].cubes[0].size=[1,-1,1],/size/],
 [g=>g.bones[2].cubes[0].uv={north:{uv:[0,0],uv_size:[3]}},/uv_size/],
 [g=>g.bones[2].cubes[0].uv={north:{uv:[0,0],uv_rotation:120}},/uv_rotation/],
 [g=>g.bones[2].cubes[0].uv=[60,50],/outside/],
 [g=>g.bones[2].cubes[0].uv={south:{uv:[0,1],uv_size:[-1,-1]}},/outside/],
 [g=>g.description.texture_width=0,/texture_width/]
]){
 const bad=structuredClone(model);mutate(bad)
 assert(R.validateGeometry(bad).some(row=>needle.test(row.message[0])&&row.message[1]),String(needle))
}
const flipped=structuredClone(model)
flipped.bones[1].cubes[0].uv={down:{uv:[5,8],uv_size:[-5,-8]}}
assert.deepEqual(R.validateGeometry(flipped),[])
const deep={description:model.description,bones:Array.from({length:10000},(_,i)=>({name:'n'+i,parent:'n'+((i+1)%10000)}))}
assert(R.validateGeometry(deep).some(row=>row.message[0].includes('Cycle')))
assert.deepEqual(R.inspect(fixture),[])
assert.deepEqual(R.review(fixture,structuredClone(fixture)),[])
const copy=edit=>{const next=structuredClone(fixture);edit(next);return next}
for(const key of [server,client,geo,ctrl,clips,render,atlas,sound,particle,'RP/'+texture+'.png','RP/textures/items/brisa.png']){
 const changed=copy(map=>map.delete(key))
 assert(R.inspect(changed).length,key)
 assert(R.review(fixture,changed).some(item=>item.path===key&&item.level==='error'),key)
}
const modified=copy(map=>{
 map.get(geo)['minecraft:geometry'][0].bones.reverse()
 map.set('RP/animations/all.animation.json',map.get(clips));map.delete(clips)
 map.delete('RP/textures/blocks/other.png')
 map.get(server)['minecraft:entity'].components['minecraft:physics']={}
 const state=map.get(ctrl).animation_controllers[d.animations.bridge_motion].states
 state.default.transitions[0].death='! q.is_alive'
 state.default.transitions[1].hurt=state.default.transitions[1].hurt.replaceAll(' && ','&&')
 const normalized=map.get(render).render_controllers[d.render_controllers[0]]
 normalized.geometry='geometry.default'
 normalized.materials[0]['*']='material.default'
 normalized.arrays.textures['Array.skins'][0]='texture.default'
})
assert.deepEqual(R.review(fixture,modified),[])
const renamed=structuredClone(modified)
renamed.get(render).render_controllers[d.render_controllers[0]].geometry='geometry.other'
description(renamed).textures.default='textures/entity/BRISA'
assert.deepEqual(R.review(fixture,renamed).map(item=>item.path).sort(),[client,render].sort())
for(const [edit,needle] of [
 [m=>description(m).scripts.animate.push('bad_alias'),/bad_alias/],
 [m=>delete description(m).textures.variant_1,/variant_1/],
 [m=>delete description(m).animations.walk,/walk/],
 [m=>delete description(m).sound_effects.bridge_attack,/bridge_attack/],
 [m=>delete m.get(ctrl).animation_controllers[d.animations.bridge_motion].states.sit,/missing state sit/],
 [m=>delete m.get(server)['minecraft:entity'].component_groups,/minecraft:variant/],
 [m=>m.get(clips).animations[d.animations.idle].animation_length=-1,/seconds/],
 [m=>m.get(clips).animations[d.animations.idle].bones.ghost={},/ghost/],
 [m=>m.set('RP/entity/same.json',m.get(client)),/duplicate/i],
 [m=>m.get(geo)['minecraft:geometry'][0].bones[0].parent='head',/cycle/i]
]){
 const damaged=copy(edit)
 assert(R.inspect(damaged).some(item=>needle.test(item.message[0])),String(needle))
}
for(const [edit,key] of [
 [m=>delete m.get(server)['minecraft:entity'].components['minecraft:health'],server],
 [m=>delete description(m).textures.variant_1,client],
 [m=>delete m.get(clips).animations[d.animations.idle].bones.head,clips],
 [m=>delete m.get(geo)['minecraft:geometry'][0].bones[1].cubes,geo],
 [m=>delete m.get(render).render_controllers[d.render_controllers[0]].arrays,render],
 [m=>delete m.get(ctrl).animation_controllers[d.animations.bridge_motion].states.sit,ctrl]
])assert(R.review(fixture,copy(edit)).some(item=>item.path===key&&item.level==='error'),key)
const vanilla=copy(m=>description(m).textures.default='textures/blocks/gold_block')
assert(!R.inspect(vanilla).some(row=>row.level==='error'))
assert.deepEqual(R.review(vanilla,structuredClone(vanilla)),[])
console.log('Entity RP generation, geometry, dependencies and compile-loss checks passed.')
