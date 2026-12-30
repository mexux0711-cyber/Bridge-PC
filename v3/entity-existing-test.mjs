// Use the actual scanner, parsers, rule reader and planner with read-only file
// handles and nonstandard project roots. No editor or world writes.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const load=k=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',k+'.js')))
for(const k of ['script-files','creation-files','bedrock-rules','entity','entity-resources','entity-rules'])await load(k)
globalThis.SBEntities={text:en=>en}
globalThis.EntityJournal={}
const P=await load('entity-project'),{parse}=await load('quality-core')
const bp='packs/logic',rp='packs/look',id='mei:glider'
const server=bp+'/entities/forest/owl.jsonc',client=rp+'/entity/forest/bird.entity.json'
const serverKey='BP/entities/forest/owl.jsonc',clientKey='RP/entity/forest/bird.entity.json'
const entity='minecraft:entity',resource='minecraft:client_entity'
const bpFile='\uFEFF'+[
 '// An external file with Windows line endings, a BOM and trailing commas.',
 '{',
 '  "format_version": "1.21.90",',
 '  "minecraft:entity": {',
 '    "description": {',
 '      "identifier": "mei:glider", "is_spawnable": true, "is_summonable": true,',
 '      "properties": {"mei:color": {"type":"int","range":[0,7],"default":2,"client_sync":true}}',
 '    },',
 '    "component_groups": {"mei:asleep": { "minecraft:movement": {"value":0.01} }},',
 '    "components": {',
 '      "minecraft:health": { "value" : 19, /* maximum */ "max": 24 },',
 '      "minecraft:type_family": {"family":["glider", "animal","mob"]},',
 '      "minecraft:movement": { "value": 0.22 },',
 '      "minecraft:navigation.walk": {"avoid_water":true, "can_open_doors":true},',
 '      "minecraft:physics": {"has_gravity": true, "has_collision": true},',
 '      "minecraft:behavior.nearest_attackable_target": { "priority":2, "entity_types":[{',
 '        "filters":{"all_of":[{"test":"is_family","subject":"other","value":"insect"},',
 '          {"test":"is_daytime","value":false}]}, "max_dist":12 }]},',
 '      "minecraft:damage_sensor": { "triggers": [{"cause":"fire", "on_damage": {',
 '        "filters": {"test":"is_daytime","value":true}, "event":"mei:sleep"}}]},',
 '      "mei:special_component": { "radius":8 }, // extension data',
 '    },',
 '    "events": { "mei:sleep": { "add": {"component_groups":["mei:asleep"]} } },',
 '  },',
 '}',
 ''
].join('\r\n')
const clientFile='// Third-party renderer and controller\n'+JSON.stringify({
 format_version:'1.10.0',[resource]:{description:{identifier:id,materials:{default:'entity_alphatest'},
  geometry:{default:'geometry.mei.glider'},textures:{default:'textures/entity/owl',sleeping:'textures/entity/owl_sleep'},
  render_controllers:['controller.render.mei.glider_night'],scripts:{animate:['driver'],pre_animation:['variable.light = 1;']},
  animations:{driver:'controller.animation.mei.custom'},spawn_egg:{texture:'mei_egg'}}}},null,2)
const geometry=key=>({format_version:'1.16.0','minecraft:geometry':[SuperiorEntityResources.model(key)]})
const base={
 [bp+'/manifest.json']:JSON.stringify({header:{uuid:'16e3665a-c585-4337-98ae-cdb64603b759'}}),
 [rp+'/manifest.json']:JSON.stringify({header:{uuid:'27e94911-b8d1-455f-abee-abcff49c266b'}}),
 [server]:bpFile,[client]:clientFile,[rp+'/models/entity/owl.geo.json']:JSON.stringify(geometry('geometry.mei.glider')),
 [rp+'/textures/entity/owl.png']:new Uint8Array(0),
 [rp+'/texts/en_US.lang']:'entity.mei:glider.name=Glider\r\nitem.spawn_egg.entity.mei:glider.name=Glider egg\r\n'
}
function project(extra={}){
 const files=new Map(Object.entries({...base,...extra}))
 const fs={
  async directoryExists(root){return [...files.keys()].some(k=>k.startsWith(root+'/'))},
  async readdir(dir,{withFileTypes}){
   assert(withFileTypes)
   const entries=new Map()
   for(const [path,data] of files){
    if(!path.startsWith(dir+'/')||data===null)continue
    const [name,...rest]=path.slice(dir.length+1).split('/')
    entries.set(name,rest.length?{name,kind:'directory'}:{name,kind:'file',getFile:async()=>new File([data],name)})
   }
   return [...entries.values()]
  }
 }
 return {projectPath:'world',name:'forest',fileSystem:fs,config:{
  get:()=>({namespace:'mei',targetVersion:'1.26.70'}),
  getAvailablePacks:()=>({behaviorPack:'world/'+bp,resourcePack:'world/'+rp})
 }}
}
async function open(extra={}){
 const c=await P.scan(project(extra))
 const previous=await P.existing(c,c.entities.find(x=>x.path===serverKey))
 return {c,previous,m:structuredClone(previous.m)}
}
const freshContext=await open()
const {c,previous,m}=freshContext
assert(!previous.known&&!previous.trusted)
assert.equal(previous.client.path,clientKey)
assert.deepEqual([m.name,m.health,m.initial,m.speed,m.geometry,m.eggTexture],['Glider',24,19,0.22,'geometry.mei.glider','mei_egg'])
assert.equal(c.files.get(server),bpFile)
assert.equal(P.prepare(c,m,previous).changes.size,0)
await assert.rejects(P.plan(c,m,previous),/No changes/)

// Require byte equality outside the two changed numeric spans. All unrelated
// properties, values and comments must be identical to the original file.
const health=await P.plan(c,{...m,health:47,initial:30},previous)
assert.equal(health.rows.length,1)
assert.equal(health.rows[0].path,server)
assert.equal(health.rows[0].before,bpFile)
assert.equal(health.rows[0].text,bpFile.replace('"value" : 19','"value" : 30').replace('"max": 24','"max": 47'))
assert.equal(health.log.length,2)
assert.equal(c.files.get(client),clientFile)
assert.equal(c.files.get(server),bpFile)
const moved=await P.plan(c,{...m,speed:0.29,look:true,lookDistance:9,persistent:true},previous)
assert.deepEqual(moved.rows.map(r=>r.path),[server])
const parsed=parse(moved.rows[0].text),old=previous.row.doc[entity]
assert.deepEqual(parsed.errors,[])
const next=parsed.doc[entity],components=next.components
assert.equal(parsed.doc.format_version,'1.21.90')
assert.equal(components['minecraft:movement'].value,0.29)
assert.equal(components['minecraft:behavior.look_at_player'].look_distance,9)
assert(components['minecraft:persistent'])
for(const group of ['component_groups','events','description'])assert.deepEqual(next[group],old[group],group)
for(const [key,value] of Object.entries(old.components))if(key!=='minecraft:movement')assert.deepEqual(components[key],value,key)
assert(moved.rows[0].text.includes('// extension data'))
assert(!/(?<!\r)\n/.test(moved.rows[0].text))
assert.throws(()=>P.prepare(c,{...m,attackPlayer:true},previous),/other edits/)
assert.throws(()=>P.prepare(c,{...m,slug:'renamed'},previous),/other edits/)
assert.throws(()=>P.prepare(c,{...m,initial:33},previous),err=>err.entity===true)
assert.throws(()=>P.patch('{"a":1,"a":2}',{a:2},{a:4},serverKey),/other edits/)
assert.throws(()=>P.patch('{"a":[0,/* preserve */1]}',{a:[0,1]},{a:[2,3]},serverKey),/other edits/)
assert.throws(()=>P.patch('{"a":8}',{a:7},{a:9},serverKey),/other edits/)
assert.throws(()=>P.patch('{"sibling":8}',{a:7},{a:9},serverKey),/other edits/)
assert.throws(()=>P.patch('{"sibling":8}',{a:{value:7}},{a:{value:9}},serverKey),/other edits/)
assert.deepEqual(JSON.parse(P.patch('{"sibling":8}',{}, {fresh:{value:9}},serverKey)),{sibling:8,fresh:{value:9}})
{
 const {c,m,previous}=await open()
 c.files.set(server,bpFile.replace(id,'mei:someone_else'))
 assert.throws(()=>P.prepare(c,{...m,health:42},previous),/identifier/)
}
{
 const groupsOnly=JSON.parse(JSON.stringify(parse(bpFile).doc))
 delete groupsOnly[entity].components
 const {c,m,previous}=await open({[server]:JSON.stringify(groupsOnly)})
 assert.throws(()=>P.prepare(c,{...m,health:42},previous),/components/)
 assert(!c.docs.get(serverKey)[entity].components)
}
{
 const malformed=geometry('geometry.mei.glider')
 malformed['minecraft:geometry'][0].bones=[null]
 const {c,m,previous}=await open({[rp+'/models/entity/owl.geo.json']:JSON.stringify(malformed)})
 assert(P.inspect(c,m,previous).some(row=>row.level==='error'&&row.message[0].includes('bones[0]')))
}

// Duplicate server definitions block edits. With an ambiguous or absent client
// only a behavior-side edit can be planned.
{
 const {c,m,previous}=await open({[bp+'/entities/another.json']:bpFile})
 assert.equal(c.entities.length,2)
 assert.throws(()=>P.prepare(c,{...m,health:40},previous),/already belongs/)
 assert(P.diagnose(c).some(row=>row.severity==='error'&&row.message.includes('Duplicate '+id)))
}
for(const files of [{[client]:null},{[rp+'/entity/twin.entity.json']:clientFile}]){
 const {c,m,previous}=await open(files)
 assert.equal(previous.client,null)
 assert.deepEqual([...P.prepare(c,{...m,health:40},previous).changes.keys()],[serverKey])
 assert.throws(()=>P.prepare(c,{...m,eggBase:'#aa7800'},previous),/client file/)
}
{
 const broken=await P.scan(project({
  [bp+'/entities/truncated.json']:'{"minecraft:entity":',
  [rp+'/entity/unicode.json']:new Uint8Array([255,0,192,255]),
  [rp+'/entity/multiple.json']:'{"format_version":1,"format_version":2}'
 }))
 assert.deepEqual(new Set(broken.blocked),new Set(['BP/entities/truncated.json','RP/entity/unicode.json','RP/entity/multiple.json']))
 assert.throws(()=>P.prepare(broken,{...P.fresh(broken,'peaceful'),name:'Gust',slug:'gust'}),/unreadable entities/)
 await assert.rejects(P.scan(project({[bp+'/manifest.json']:'{}'})),/manifests/)
 await assert.rejects(P.scan(project(),AbortSignal.abort()),err=>err.name==='AbortError')
}

// Imported geometry and animations are staged. Failed batches must not install
// any prefix of the selection or leave editor indexes pointing at rejected data.
const file=(name,value)=>new File([typeof value==='string'||value instanceof Uint8Array?value:JSON.stringify(value)],name)
const geo=file('owl.geo.json',geometry('geometry.mei.gust'))
const motion=file('gust.animation.json',{format_version:'1.8.0',animations:{'animation.gust.walk':SuperiorEntityResources.motions().walk}})
const cyclic=geometry('geometry.mei.bad')
cyclic['minecraft:geometry'][0].bones[0].parent='head'
for(const invalid of [
 file('broken.geo.json','{'),file('bad.geo.json',cyclic),file('same.geo.json',geometry('geometry.mei.glider')),
 file('duplicate.geo.json',geometry('geometry.mei.gust')),file('ghost.geo.json',{}),
 file('bad.animation.json',{format_version:'1.8.0',animations:{'animation.gust.bad':{bones:[]}}}),
 file('copy.animation.json',{format_version:'1.8.0',animations:{'animation.gust.walk':{}}}),
 file('broken.png',new Uint8Array(32)),file('legacy.bbmodel','{}'),file('../escape.geo.json',geometry('geometry.mei.escape'))
]){
 await assert.rejects(P.importFiles(c,[geo,motion,invalid]),err=>err.entity===true,invalid.name)
 assert.equal(c.added.size,0)
 assert(!c.geos.has('geometry.mei.gust')&&!c.clips.has('animation.gust.walk'))
}
await assert.rejects(P.importFiles(c,Array(129).fill(geo)),/128 files/)
const imported=await P.importFiles(c,[geo,motion])
assert.deepEqual(imported,{geos:['geometry.mei.gust'],clips:['animation.gust.walk'],textures:[]})
assert.deepEqual([...c.added.keys()],['RP/models/entity/owl_1.geo.json','RP/animations/gust.animation.json'])
assert.equal(c.added.get('RP/models/entity/owl_1.geo.json'),await geo.text())
assert.equal(c.geos.get('geometry.mei.glider').path,'RP/models/entity/owl.geo.json')
assert.equal(c.geos.get('geometry.mei.gust').path,'RP/models/entity/owl_1.geo.json')
const changed=await P.plan(c,{...m,geometry:imported.geos[0]},previous)
assert.equal(changed.rows.find(row=>row.path===client).text,clientFile.replace('geometry.mei.glider','geometry.mei.gust'))
assert(!changed.rows.some(row=>row.path===server))
assert.equal(changed.rows.find(row=>row.path===rp+'/models/entity/owl_1.geo.json').before,null)
P.setAssets(c,new Map())
assert(!c.geos.has('geometry.mei.gust')&&!c.clips.has('animation.gust.walk'))
assert.equal(c.files.get(client),clientFile)
console.log('Existing JSONC, exact health edits, behavior conflicts, duplicate IDs, malformed files and staged imports passed.')

// Separate pickers, wrong provider MIME types and multi-file drops use the
// same atomic staging path. No selection order may reset an explicit slot.
for(const first of ['clip','geometry','mixed']){
 const {c}=await open()
 const m=P.fresh(c,'blank')
 Object.assign(m,{slug:'gust',name:'Gust'})
 const rig=new File([await geo.text()],'Brísa 雪.geo.json',{type:'text/plain'})
 const clips=new File([await motion.text()],'Brísa 雪.animation.json',{type:'application/octet-stream'})
 async function receive(files,kind){
  const added=await P.importFiles(c,files,{kind,sources:P.bindings(m).sources})
  P.associate(c,m,added)
 }
 if(first==='mixed')await receive([clips,rig],'mixed')
 if(first==='clip'){
  await receive([clips],'animation')
  P.assign(m,'walk','animation.gust.walk')
  P.assign(m,'idle','@idle')
  await receive([rig],'geometry')
  assert.equal(m.animationSlots.idle,'@idle')
 }
 if(first==='geometry'){
  await receive([rig],'geometry')
  await receive([clips],'animation')
 }
 assert.equal(m.animationSlots.walk,'animation.gust.walk')
 assert.equal(m.geometry,'geometry.mei.gust')
 assert.equal(c.geos.get(m.geometry).path,'RP/models/entity/Brísa 雪.geo.json')
 assert.equal(c.clips.get(m.animationSlots.walk).path,'RP/animations/Brísa 雪.animation.json')
 await receive([rig,clips],'mixed')
 assert.equal(c.added.size,2,'Identical imports should reuse staged files.')
 P.assign(m,'walk','')
 await receive([rig,clips],'mixed')
 assert(!Object.hasOwn(m.animationSlots,'walk'),'Explicit None must stay empty.')
 assert.deepEqual(Object.keys(m.imports.choices),[])
 const clone=P.fromTemplate(c,{...m,animationSlots:{walk:'@walk'}})
 P.associate(c,clone,{geos:[m.geometry],clips:['animation.gust.walk']})
 assert.equal(clone.animationSlots.walk,'@walk')
}
{
 const {c}=await open(),m=P.fresh(c,'blank')
 const clips=file('twins.animation.json',{format_version:'1.8.0',animations:{
  'animation.snow.walk':{bones:{head:{}}},'animation.wind.walk':{bones:{head:{}}}
 }})
 const rigs=file('twins.geo.json',{format_version:'1.16.0','minecraft:geometry':[
  SuperiorEntityResources.model('geometry.mei.snow'),SuperiorEntityResources.model('geometry.mei.wind')
 ]})
 P.associate(c,m,await P.importFiles(c,[clips,rigs]))
 assert.deepEqual(m.imports.choices.geometry,['geometry.mei.snow','geometry.mei.wind'])
 assert.deepEqual(m.imports.choices.walk,['animation.snow.walk','animation.wind.walk'])
 assert(P.inspect(c,m).some(v=>v.level==='error'&&v.message[0].includes('matching resources')))
 P.assign(m,'geometry','geometry.mei.snow')
 P.associate(c,m)
 assert.equal(m.animationSlots.walk,'animation.snow.walk')
 assert.deepEqual(Object.keys(m.imports.choices),[])
 P.assign(m,'walk','animation.wind.walk')
 const missing=file('flag.animation.json',{format_version:'1.8.0',animations:{'animation.bird.sit':{bones:{TailFeather:{},wing_r:{}}}}})
 P.associate(c,m,await P.importFiles(c,[missing]))
 P.assign(m,'geometry','geometry.mei.wind')
 P.associate(c,m)
 assert.equal(m.animationSlots.walk,'animation.wind.walk')
 assert.deepEqual(P.missingBones(c,m,m.animationSlots.sit),['TailFeather','wing_r'])
 assert(P.inspect(c,m).some(v=>v.level==='warning'&&v.message[0].includes('TailFeather, wing_r')))
}
{
 const {c}=await open(),sources={}
 const controller=new AbortController()
 await assert.rejects(P.importFiles(c,[geo,motion],{
  sources,signal:controller.signal,progress:n=>{if(n===2)controller.abort()}
 }),err=>err.name==='AbortError')
 assert.equal(c.added.size,0)
 assert.deepEqual(sources,{})
 assert(!c.geos.has('geometry.mei.gust'))
 await assert.rejects(P.importFiles(c,[geo],{kind:'animation'}),/compatible file/)
 await assert.rejects(P.importFiles(c,[motion],{kind:'texture'}),/compatible file/)
 await assert.rejects(P.importFiles(c,[{name:'clip.animation.json',size:3145728}]),/too large/)
 await assert.rejects(P.importFiles(c,[{name:'model.geo.json',size:4,arrayBuffer:()=>new ArrayBuffer(2)}]),/completely/)
 await assert.rejects(P.importFiles(c,[geo,{name:'cloud.png',size:99,arrayBuffer(){throw Error('offline')}}],{sources}),/Check access/)
 assert.equal(c.added.size,0)
 assert.deepEqual(sources,{})
 const MiB=1024*1024
 assert.deepEqual(P.importLimits(2),{count:128,total:24*MiB,json:2*MiB,png:2*MiB,pixels:2*MiB})
 assert.deepEqual(P.importLimits(4),{count:256,total:28*MiB,json:2*MiB,png:8*MiB,pixels:4*MiB})
 assert.equal(P.pickerTypes.animation,'.animation.json')
 assert.equal(P.pickerTypes.geometry,'.geo.json')
 assert.equal(P.pickerTypes.texture,'image/png,.png')
 assert.equal(P.pickerTypes.mixed,'.geo.json,.animation.json,.png')
}
console.log('Selection order, explicit slots, bone warnings, Unicode, duplicate reuse, invalid providers, cancellation and budgets passed.')
