// Run the real JSONC patcher against in-memory project files. No writes to a world.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const load=k=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',k+'.js')))
for(const k of ['script-files','creation-files','entity','entity-resources','entity-rules'])await load(k)
globalThis.SBEntities={text:en=>en}
globalThis.EntityJournal={}
const P=await load('entity-project'),{parse}=await load('quality-core')
const bp='minecraft:entity',rp='minecraft:client_entity',id='demo:fawn'
const server='BP/entities/fawn.json',client='RP/entity/fawn.entity.json'
const motion='RP/animation_controllers/fawn.animation_controllers.json'
const render='RP/render_controllers/fawn.render_controllers.json'
const skin='textures/entity/snow',rose='textures/entity/rose',idle='animation.demo.fawn.extra'
const extra='RP/animations/other.animation.json'
const source=()=>({...MobileEntity.build({id,speed:0.2,health:20,texture:'copper_block'}),
 [extra]:{format_version:'1.8.0',animations:{[idle]:{loop:true,bones:{head:{rotation:[0,10,0]}}}}}})
const description=files=>files[client][rp].description
function context(files={}){
 const c={pr:{config:{get:()=>({namespace:'demo'})}},bp:'BP',rp:'RP',target:'1.26.70',files:new Map(),docs:new Map(),
  handles:new Map([skin,rose].map(k=>['RP/'+k+'.png',{}])),entities:[],clients:[],duplicates:new Set(),
  added:new Map(),clips:new Map(),geos:new Map(),blocked:[]}
 for(const [path,doc] of Object.entries(files)){
  if(typeof doc==='string'){c.files.set(path,doc);continue}
  c.files.set(path,'// keep this file comment\n'+JSON.stringify(doc,null,2)+'\n')
  c.docs.set(path,doc)
  for(const [key,rows] of [[bp,c.entities],[rp,c.clients]])if(doc[key])rows.push({id:doc[key].description.identifier,path,doc})
  for(const value of doc['minecraft:geometry']||[])c.geos.set(value.description.identifier,{path,value})
  for(const [name,value] of Object.entries(doc.animations||{}))c.clips.set(name,{path,value})
 }
 return c
}
function apply(files,result){
 const out={...files}
 for(const [path,text] of result.changes){
  if(!path.endsWith('.json')){out[path]=text;continue}
  const parsed=parse(text)
  assert.deepEqual(parsed.errors,[],path)
  if(files[path])assert.match(text,/keep this file comment/,path)
  out[path]=parsed.doc
 }
 return out
}
async function edit(files,change){
 const c=context(files),previous=await P.existing(c,c.entities[0])
 const m=structuredClone(previous.m)
 change(m,c)
 const result=P.prepare(c,m,previous)
 return {result,out:apply(files,result)}
}
const denied=async (files,change)=>assert.rejects(edit(files,change),err=>err.entity&&/other edits/.test(err.message))

// The legacy golem uses a stock renderer and drives the walk alias directly.
const legacy=source()
const d=description(legacy)
d.scripts.pre_animation=['variable.authored = 5;']
d.textures.armor='textures/blocks/iron_block'
const first=await edit(legacy,m=>{m.variants=[skin,rose];m.animationSlots.idle=idle})
const upgraded=first.out,clientData=description(upgraded)
assert.deepEqual(clientData.render_controllers,['controller.render.demo.fawn'])
assert.deepEqual(clientData.scripts.animate,['bridge_motion'])
assert.deepEqual(clientData.scripts.pre_animation,d.scripts.pre_animation)
assert.equal(clientData.textures.armor,d.textures.armor)
assert.equal(clientData.animations.idle,idle)
assert.equal(clientData.animations.walk,d.animations.walk)
assert(upgraded[render].render_controllers[clientData.render_controllers[0]])
assert(upgraded[motion].animation_controllers[clientData.animations.bridge_motion])
assert.equal(upgraded[server][bp].events['minecraft:entity_spawned'].randomize.length,3)
assert.equal(first.result.changes.size,4)
assert.deepEqual((await edit(upgraded,m=>assert.deepEqual(m.variants,[skin,rose]))).result.changes.size,0)
const effects=await edit(upgraded,m=>{m.effects={hurt:{sound:'demo.bell'}}})
assert.deepEqual(description(effects.out).scripts.animate,['bridge_motion','bridge_fx_hurt'])
assert(effects.out[motion].animation_controllers[clientData.animations.bridge_motion])
const cleared=await edit(effects.out,m=>{m.effects={};m.animationSlots={};m.variants=[]})
assert.deepEqual(Object.keys(cleared.out[motion].animation_controllers),[])
assert.deepEqual({...description(cleared.out).scripts},{pre_animation:d.scripts.pre_animation})
assert(!description(cleared.out).animations)
const rebound=await edit(cleared.out,m=>{m.animationSlots={idle};m.variants=[rose]})
assert.deepEqual(description(rebound.out).scripts.animate,['bridge_motion'])
assert(rebound.out[motion].animation_controllers[clientData.animations.bridge_motion])
const fxFirst=await edit(legacy,m=>{m.effects={idle:{sound:'demo.bell'}}})
const plusClip=await edit(fxFirst.out,m=>{m.animationSlots.idle=idle})
assert.deepEqual(description(plusClip.out).scripts.animate,['bridge_motion','bridge_fx_idle'])
assert.deepEqual((await edit(plusClip.out,m=>{m.animationSlots.sit=idle})).out[client][rp].description.scripts.animate,
 ['bridge_motion','bridge_fx_idle'])
const commentSource=context(legacy)
commentSource.files.set(client,commentSource.files.get(client).replace('"armor":','/* hand-tuned */ "armor":'))
const current=await P.existing(commentSource,commentSource.entities[0])
assert.match(P.prepare(commentSource,{...current.m,texture:skin},current).changes.get(client),/\/\* hand-tuned \*\/ "armor":/)

// Changing an existing assignment preserves a third-party state machine.
const imported=source(),external=description(imported)
external.animations.custom_driver='controller.animation.third_party'
external.scripts.animate=['custom_driver']
external.render_controllers=['controller.render.third_party']
const replaced=await edit(imported,m=>{m.animationSlots.walk=idle;m.texture=skin})
assert.deepEqual([...replaced.result.changes.keys()],[client])
assert.equal(description(replaced.out).animations.walk,idle)
assert.deepEqual({...description(replaced.out).scripts},external.scripts)
assert.deepEqual(description(replaced.out).render_controllers,external.render_controllers)
await denied(imported,m=>{m.animationSlots.idle=idle})
await denied(imported,m=>{m.variants=[skin]})
const fxOnly=await edit(imported,m=>{m.effects={movement:{particle:'demo:dust'}}})
assert.deepEqual(description(fxOnly.out).scripts.animate,['custom_driver','bridge_fx_movement'])
assert(!fxOnly.result.changes.has(render))
const custom=structuredClone(upgraded)
custom[motion].animation_controllers[clientData.animations.bridge_motion].states.walk.on_entry=['variable.custom = 1;']
await denied(custom,m=>{delete m.animationSlots.walk})
custom[render].render_controllers[clientData.render_controllers[0]].geometry='Geometry.special'
await denied(custom,m=>{m.variants=[skin]})
const shared=structuredClone(upgraded)
shared['RP/entity/neighbor.entity.json']={[rp]:{description:{identifier:'demo:other',
 render_controllers:clientData.render_controllers,animations:clientData.animations}}}
await denied(shared,m=>{delete m.animationSlots.idle})
await denied(shared,m=>{m.variants=[rose]})
const conflict=source()
conflict['RP/render_controllers/custom.json']=upgraded[render]
await denied(conflict,m=>{m.variants=[skin]})
const collision=source()
collision[motion]={format_version:'1.10.0',animation_controllers:{'controller.animation.private':{states:{default:{}}}}}
await denied(collision,m=>{m.animationSlots.idle=idle})
const alias=structuredClone(upgraded)
description(alias).animations.shared_move=clientData.animations.bridge_motion
await denied(alias,m=>{delete m.animationSlots.walk})
const reserved=source()
reserved[server][bp].components['minecraft:variant']={value:3}
await denied(reserved,m=>{m.variants=[skin]})

// New assets use normal project paths. Reopening them resolves numeric variants.
const empty=context(),m={...P.fresh(empty,'peaceful'),slug:'fawn',name:'Fawn',variants:[rose,skin]}
const built=apply({},P.prepare(empty,m))
assert(built[render]&&built[motion])
assert.deepEqual((await edit(built,m=>assert.deepEqual(m.variants,[rose,skin]))).result.changes.size,0)
const ten=source()
for(const i of [10,1,2])description(ten).textures['variant_'+i]=skin+i
const record=context(ten)
assert.deepEqual((await P.existing(record,record.entities[0])).m.variants,[skin+1,skin+2,skin+10])
console.log('Entity client creation, JSONC edits, golem migration, alias, sharing and collision checks passed.')
