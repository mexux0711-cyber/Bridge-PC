// Superior Bridge · IMe and Hirxs · GPL-3.0
// Exercise the real entity planner, including data-only records, without opening a world.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const load=name=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',name+'.js')))
for(const name of ['script-files','script-detect','creation-files','bedrock-rules','entity','entity-resources','entity-rules'])await load(name)
globalThis.SBEntities={text:en=>en}
globalThis.EntityJournal={}
const P=await load('entity-project')
const bp='packs/logic',rp='packs/look',version='1.26.70'
const pr={projectPath:'Studio',config:{get:()=>({targetVersion:version,namespace:'islands'}),getAvailablePacks:()=>({behaviorPack:'Studio/'+bp,resourcePack:'Studio/'+rp})}}
const manifest='{// user comment\n"format_version":2,"header":{"uuid":"d7ec91ff-bcfa-41be-8647-2194cb05cf7d","min_engine_version":[1,26,70]},"modules":[{"type":"data","uuid":"050f7b35-b3e2-4061-ab8c-cc3d717c9655","version":[1,0,0]}]}'
const files=new Map([[bp+'/manifest.json',manifest],[rp+'/manifest.json',manifest]])
pr.fileSystem={directoryExists:async p=>Array.from(files.keys()).some(key=>key.startsWith(p+'/')),readdir:async dir=>{
 const result=new Map()
 for(const [key,bytes] of files){
  if(!key.startsWith(dir+'/'))continue
  const parts=key.slice(dir.length+1).split('/'),name=parts[0]
  result.set(name,{name,kind:parts.length===1?'file':'directory',getFile:async()=>new Blob([bytes])})
 }
 return [...result.values()]
}}
const c=await P.scan(pr)
const vigia={...P.fresh(c,'blank'),name:'Vigía',slug:'vigia',texture:'textures/blocks/copper_block'}
assert.equal(typeof P.aiPreset,'function','Entity Designer must offer its guardian in the real planner')
const native=await P.aiPreset(c,'guardian','native')
const first=await P.plan(c,{...vigia,ai:native.ai})
const server=JSON.parse(first.changes.get('BP/entities/vigia.json'))['minecraft:entity']
assert.equal(server.components['minecraft:behavior.nearest_attackable_target'].entity_types[0].max_dist,10)
assert.equal(server.components['minecraft:home'].restriction_radius,2)
assert(!first.rows.some(r=>/manifest|scripts/.test(r.path)))
const apply=result=>{for(const row of result.rows)row.text==null?files.delete(row.path):files.set(row.path,row.text)}
apply(first)
const meta='entity-designer/actor2-7-islands_vigia.json'
assert.equal(JSON.parse(files.get(meta)).ai.mode,'native')
const path=bp+'/entities/vigia.json'
files.set(path,files.get(path).replace('"components": {','"events": {"test:custom":{"add":{"component_groups":["test:role"]}}}, "component_groups":{"test:role":{"minecraft:variant":{"value":3}}},\n// external\n"components": {'))
async function open(){
 const ctx=await P.scan(pr)
 const old=await P.existing(ctx,ctx.entities[0])
 return [ctx,old,structuredClone(old.m)]
}
let [ctx,old,m]=await open()
assert.equal(m.ai.preset,'guardian')
m.health=35;m.name='Vigía II';m.scale=15
apply(await P.plan(ctx,m,old))
assert.match(files.get(path),/\/\/ external/)
assert.equal(P.documentOf(files.get(path))['minecraft:entity'].component_groups['test:role']['minecraft:variant'].value,3)
;[ctx,old,m]=await open()
assert.equal(m.scale,15)
assert.equal(m.ai.settings.range,10)
m.ai=(await P.aiPreset(c,'guardian','script')).ai
const upgrade=await P.plan(ctx,m,old)
assert.equal(files.get(bp+'/manifest.json'),manifest)
assert(upgrade.scriptConsent)
apply(upgrade)
const generatedPath=bp+'/scripts/superior_ai/7-islands_vigia.js'
assert.ok(files.get(generatedPath))
assert.match(files.get(bp+'/manifest.json'),/user comment/)
assert.equal(P.documentOf(files.get(bp+'/manifest.json')).modules.filter(x=>x.type==='script').length,1)
;[ctx,old,m]=await open()
m.ai.layout.zoom=1.25
const layout=await P.plan(ctx,m,old)
assert.deepEqual(layout.rows.map(r=>r.path),[meta],'moving the graph must not recompile a pack')
apply(layout)
// A foreign import must prevent replacing or deleting a script. The managed
// import itself, comments, and another module of the same basename are safe.
const entry=bp+'/scripts/main.js',extra=bp+'/scripts/tools/extra.ts'
const link='../superior_ai/7-islands_vigia.js',originalEntry=files.get(entry)
files.set(entry,originalEntry+'import "./tools/extra.js";\n')
files.set(extra,'export * from "'+link+'";')
;[ctx,old,m]=await open()
m.ai.settings.grace=9
await assert.rejects(P.plan(ctx,m,old),/extra\.ts/)
m.ai=null
await assert.rejects(P.plan(ctx,m,old),/extra\.ts/)
files.set(extra,'// import "'+link+'";\nimport "./7-islands_vigia.js";')
;[ctx,old,m]=await open()
m.ai.settings.grace=9
const editScript=await P.plan(ctx,m,old)
const journal=globalThis.EntityJournal
journal.current=async (project,p)=>files.get(p)??null
journal.same=(a,b)=>a===b
journal.commit=()=>assert.fail('stale review reached the write boundary')
files.set(entry,'// disconnected by hand')
await assert.rejects(P.commit(ctx,[...editScript.rows]),/main\.js/)
files.set(entry,originalEntry+'import "./tools/extra.js";\n')
files.set(extra,'import "'+link+'";')
await assert.rejects(P.commit(ctx,[...editScript.rows]),/extra\.ts/)
files.delete(extra)
files.set(entry,originalEntry+'import "./superior_ai/7-islands_vigia.js";\n')
;[ctx,old,m]=await open()
m.ai=null
await assert.rejects(P.plan(ctx,m,old),/main\.js/)
files.set(entry,originalEntry)
;[ctx,old,m]=await open()
m.ai=null
const remove=await P.plan(ctx,m,old)
assert(remove.scriptConsent)
apply(remove)
assert(!files.has(generatedPath))
assert.equal(P.documentOf(files.get(bp+'/manifest.json')).modules.length,1)
assert.equal(P.documentOf(files.get(path))['minecraft:entity'].events['test:custom'].add.component_groups[0],'test:role')
assert.notEqual(P.actorPath('a_b:c'),P.actorPath('a:b_c'))
console.log('PASS · guardian creation, safe JSONC edits, managed scripts, layout independence, removal, unique actor keys')

// H: add a skin to an actor with a separate author's groups and events.
files.set(path,files.get(path).replace('"minecraft:variant"','"minecraft:scale"'))
files.set(rp+'/textures/entity/night.png',new Uint8Array([1]))
;[ctx,old,m]=await open()
m.ai=(await P.aiPreset(ctx,'guardian')).ai
m.variants=['textures/entity/night'];m.height=2.5
apply(await P.plan(ctx,m,old))
;[ctx,old,m]=await open()
assert.deepEqual(m.variants,['textures/entity/night'])
assert.equal(m.height,2.5)
assert.equal(m.ai.settings.family,'zombie')
assert.match(files.get(path),/\/\/ external/)
assert.equal(old.row.doc['minecraft:entity'].component_groups['test:role']['minecraft:scale'].value,3)
assert.ok(old.row.doc['minecraft:entity'].events['minecraft:entity_spawned'])
assert.ok(old.row.doc['minecraft:entity'].events['test:custom'])
m.ai=(await P.aiPreset(ctx,'guardian','script')).ai
m.ai.settings.signal='missing.whistle'
await assert.rejects(P.plan(ctx,m,old),/missing.whistle/)
m.ai=(await P.aiPreset(ctx,'npc')).ai
apply(await P.plan(ctx,m,old))
;[ctx,old,m]=await open()
assert.equal(m.interact,false)
assert.equal(m.ai.preset,'npc')
assert.ok(old.row.doc['minecraft:entity'].description.properties['islands:bridge_interaction'].client_sync)
m.ai.settings.signal='random.pop'
apply(await P.plan(ctx,m,old))
assert.match(files.get(rp+'/entity/vigia.entity.json'),/random.pop/)
console.log('PASS · manual groups + new variant, custom height, missing resource and native NPC interaction')

// A merchant can also share a table through another actor's component group.
;[ctx,old,m]=await open()
m.ai=(await P.aiPreset(ctx,'merchant')).ai
apply(await P.plan(ctx,m,old))
;[ctx,old,m]=await open()
const trade='trading/superior_ai/7-islands_vigia.json'
assert(files.has(bp+'/'+trade))
m.ai=null
const unlink=await P.plan(ctx,m,old)
const buyer=bp+'/entities/customer.json'
files.set(buyer,JSON.stringify({'minecraft:entity':{description:{identifier:'islands:customer'},
 component_groups:{offers:{'minecraft:trade_table':{table:trade}}}}}))
await assert.rejects(P.commit(ctx,unlink.rows),/customer\.json/)
;[ctx,old,m]=await open()
m.ai=null
await assert.rejects(P.plan(ctx,m,old),/customer\.json/)
assert(files.has(bp+'/'+trade))
files.delete(buyer)
;[ctx,old,m]=await open()
m.ai=null
apply(await P.plan(ctx,m,old))
assert(!files.has(bp+'/'+trade))
console.log('PASS · shared scripts, trading groups and new references after review protect the original files')
