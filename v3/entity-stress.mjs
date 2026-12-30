// Standalone Node test. All project handles and image bytes live in memory.
// Times are observations on this machine, not frame-rate targets for Bedrock.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {deflateSync} from 'node:zlib'
import {performance} from 'node:perf_hooks'

const root = resolve(process.argv[2] || 'app/assets')
const load = file => import(pathToFileURL(resolve(root,file+'.js')))
for (const file of ['script-files','creation-files','bedrock-rules','entity','entity-resources','entity-rules']) await load(file)
globalThis.SBEntities = {text: en=>en}
globalThis.EntityJournal = {}
const P = await load('entity-project')
const V = createRequire(import.meta.url)(resolve(root,'entity-view.js'))
const R = SuperiorEntityRules, A = SuperiorEntityResources
const count = 320, skins = 13, ticks = 30, size = 64
const slots = ['idle','walk','run','attack','hurt','death','fly','swim','sit','custom']
const config = {namespace:'stress',targetVersion:'1.26.70'}
const times = {}
async function measure(label,fn) {
  const start = performance.now()
  const result = await fn()
  times[label] = +(performance.now()-start).toFixed(1)
  return result
}

// Indexed PNGs share a compressed zero-filled plane. Every file has its own
// palette entry. The viewport receives the same color as an expanded RGBA atlas.
function u32(value) {
  const bytes = Buffer.alloc(4)
  bytes.writeUInt32BE(value>>>0)
  return bytes
}
function chunk(kind,bytes) {
  const payload = Buffer.concat([Buffer.from(kind),bytes])
  let crc = -1
  for (const b of payload) {
    crc ^= b
    for (let i=0;i<8;i++) crc = (crc>>>1) ^ (crc&1 ? 0xedb88320 : 0)
  }
  return Buffer.concat([u32(bytes.length),payload,u32(~crc)])
}
const pngHeader = Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([u32(size),u32(size),Buffer.from([8,3,0,0,0])]))
])
const pngBody = Buffer.concat([chunk('IDAT',deflateSync(Buffer.alloc((size+1)*size))),chunk('IEND',Buffer.alloc(0))])
const palette = n => Buffer.from([64+(n%128),64+(n>>7),80+n%153])
const png = n => Buffer.concat([pngHeader,chunk('PLTE',palette(n)),pngBody])
const key = n => 'mob_'+n
const serverPath = n => 'BP/entities/'+key(n)+'.json'
const clientPath = n => 'RP/entity/'+key(n)+'.entity.json'
const texture = (n,i) => 'textures/entity/'+key(n)+'_'+i
const fixture = await measure('generate',()=>{
  const files = new Map()
  const put = (path,doc) => {
    assert.ok(!files.has(path))
    const source = JSON.stringify(doc)
    files.set(path,/^((BP\/entities)|(RP\/entity))\//.test(path) ? '// Keep this line\r\n'+source+'\r\n' : source)
  }
  for (const pack of ['BP','RP']) put(pack+'/manifest.json',{header:{uuid:crypto.randomUUID()}})
  for (let n=0;n<count;n++) {
    const id = 'stress:'+key(n), geometry = 'geometry.stress.'+key(n)
    const paths = Array.from({length:skins},(_,i)=>texture(n,i))
    paths.forEach((path,i)=>files.set('RP/'+path+'.png',png(n*skins+i)))
    const animations = {}, animationSlots = {}
    for (const [i,slot] of slots.entries()) {
      const alias = P.idFor(id,slot), angle = 5+i+n%5
      animationSlots[slot] = alias
      animations[alias] = {loop:true,animation_length:1,bones:{
        body:{rotation:{0:[0,0,0],0.5:[0,angle,0],1:[0,0,0]}},
        head:{rotation:{0:[0,0,0],0.5:[-angle,0,0],1:[0,0,0]}}
      }}
    }
    const opts = {id,geometry,texture:paths[0],variants:paths.slice(1),animationSlots}
    const bp = R.build(R.defaults('peaceful'),id,config.targetVersion)
    Object.assign(bp['minecraft:entity'],A.variantMetadata(opts))
    put(serverPath(n),bp)
    for (const [path,doc] of Object.entries(A.build(opts))) put(path,doc)
    put('RP/models/entity/'+key(n)+'.geo.json',{format_version:'1.16.0','minecraft:geometry':[A.model(geometry)]})
    put('RP/animations/'+key(n)+'.animation.json',{format_version:'1.8.0',animations})
  }
  return files
})

// Only expose the read APIs used by the production scanner. The editable
// snapshot is separate from these handles and from the original fixture.
let pngReads = 0
function project(files) {
  const folders = new Map()
  for (const [path,bytes] of files) {
    const parts = path.split('/')
    for (let i=1;i<parts.length;i++) {
      const folder = parts.slice(0,i).join('/'), name = parts[i]
      if (!folders.has(folder)) folders.set(folder,new Map())
      folders.get(folder).set(name,i+1===parts.length ? {kind:'file',name,getFile:async()=>{
        if (path.endsWith('.png')) pngReads++
        return new File([bytes],name)
      }} : {kind:'directory',name})
    }
  }
  return {name:'stress',projectPath:'world',config:{
    get:()=>config,getAvailablePacks:()=>({behaviorPack:'world/BP',resourcePack:'world/RP'})
  },fileSystem:{
    directoryExists:async path=>folders.has(path),
    readdir:async path=>Array.from(folders.get(path).values())
  }}
}
const pr = project(fixture)
const canceled = new AbortController()
await assert.rejects(P.scan(pr,canceled.signal,()=>canceled.abort()),e=>e.name==='AbortError')
const c = await measure('scan',()=>P.scan(pr))
assert.deepEqual([c.entities.length,c.clients.length,c.geos.size,c.clips.size,c.handles.size],
  [count,count,count,count*slots.length,count*skins])
assert.equal(c.duplicates.size,0)
assert.deepEqual(c.blocked,[])
assert.equal(pngReads,0,'Scanning should leave images unopened')
const check = files => P.diagnose({files,bp:'BP',rp:'RP',config})
assert.deepEqual(await measure('diagnostics',()=>check(fixture)),[])

// Hold 320 independent rigs on the same virtual clock. Rotate each through
// every clip and every skin. Only a single draw buffer is needed for sampling.
const rigs = await measure('prepareRigsAndClips',()=>c.clients.map((row,n)=>{
  const d = row.doc['minecraft:client_entity'].description
  assert.equal(d.identifier,'stress:'+key(n))
  assert.equal(Object.keys(d.textures).length,skins)
  const model = V.prepare(c.geos.get(d.geometry.default).value)
  const clips = slots.map(slot=>V.animation(c.clips.get(d.animations[slot]).value))
  assert.ok(clips.every(clip=>clip.issues.size===0 && clip.tracks.size===2))
  assert.equal(model.issues.size,0)
  const scene = V.projectScene(V.measure(model),{yaw:0.45,pitch:-0.2,dx:0,dy:0,zoom:1,perspective:true},size,size,1)
  return {model,scene,clips,body:model.nodes.find(b=>b.name==='body'),textures:Object.values(d.textures)}
}))
let poses = 0, draws = 0
await measure('samplePoses',()=>{
  for (let tick=0;tick<ticks;tick++) for (const rig of rigs) {
    V.pose(rig.model,rig.clips[Math.floor(tick/3)],(tick%3)/4)
    assert.ok(rig.body.world.every(Number.isFinite))
    if (tick%3===0) rig.base = rig.body.world[0]
    else assert.notEqual(rig.base,rig.body.world[0])
    poses++
  }
})
const image = () => ({width:size,height:size,data:new Uint8ClampedArray(size*size*4)})
const frame = {image:image(),depth:new Float32Array(size*size),texture:image()}
await measure('readAndDrawSkins',async()=>{
  for (let i=0;i<skins;i++) for (const [n,rig] of rigs.entries()) {
    const bytes = await P.readBytes(c,'RP/'+rig.textures[i]+'.png')
    assert.ok(P.safePNG(bytes))
    const rgb = bytes.slice(pngHeader.length+8,pngHeader.length+11)
    assert.deepEqual([...rgb],[...palette(n*skins+i)])
    const pixel = new Uint32Array(Uint8Array.of(...rgb,255).buffer)[0]
    new Uint32Array(frame.texture.data.buffer).fill(pixel)
    V.pose(rig.model,rig.clips[i%slots.length],i/skins)
    assert.equal(V.renderModel(rig.model,rig.scene,1,frame),true)
    assert.ok(frame.depth.some(Number.isFinite))
    draws++
  }
})
assert.equal(poses,count*ticks)
assert.equal(draws,count*skins)
assert.equal(pngReads,draws)

const n = count-1, server = serverPath(n), client = clientPath(n)
const open = context => P.existing(context,context.entities.find(r=>r.path===server))
const previous = await open(c)
const edited = structuredClone(previous.m)
assert.equal(edited.variants.length,12)
assert.equal(edited.variants[9],texture(n,10))
assert.equal(P.prepare(c,edited,previous).changes.size,0)
edited.width = 0.75
edited.animationSlots.walk = edited.animationSlots.run
;[edited.variants[1],edited.variants[9]] = [edited.variants[9],edited.variants[1]]
const plan = await measure('planEdit',()=>P.plan(c,edited,previous))
assert.deepEqual(plan.rows.map(r=>r.path).sort(),[server,client])
const next = new Map(fixture)
for (const row of plan.rows) {
  assert.equal(row.before,fixture.get(row.path))
  assert.equal(c.files.get(row.path),row.before)
  assert.ok(row.text.startsWith('// Keep this line\r\n'))
  next.set(row.path,row.text)
}
assert.equal(next.get(server),fixture.get(server).replace('"width":0.6','"width":0.75'))
const before = fixture.get(client)
const expected = before.replace('"walk":"'+previous.m.animationSlots.walk+'"','"walk":"'+edited.animationSlots.walk+'"')
  .replace('"variant_2":"'+texture(n,2)+'"','"variant_2":"'+texture(n,10)+'"')
  .replace('"variant_10":"'+texture(n,10)+'"','"variant_10":"'+texture(n,2)+'"')
assert.equal(next.get(client),expected)
for (const [path,data] of fixture) if (path!==server && path!==client) assert.equal(next.get(path),data)
const reopened = await measure('rescan',async()=>open(await P.scan(project(next))))
assert.equal(reopened.m.width,0.75)
assert.deepEqual(reopened.m.animationSlots,edited.animationSlots)
assert.deepEqual(reopened.m.variants,edited.variants)
assert.deepEqual(await measure('diagnosticsAfterEdit',()=>check(next)),[])
// Force a stale edit in the snapshot and check that the planner refuses it.
c.files.set(server,fixture.get(server).replace('"width":0.6','"width":0.8'))
await assert.rejects(P.plan(c,edited,previous),e=>e.entity && e.path.includes(server))
const damaged = new Map(next)
damaged.delete('RP/'+texture(n,12)+'.png')
assert.ok(check(damaged).some(x=>x.path===client && x.message.includes(texture(n,12))))
console.log(JSON.stringify({
  node:process.version,files:fixture.size,bytes:[...fixture.values()].reduce((sum,data)=>sum+Buffer.byteLength(data),0),
  entities:count,clips:c.clips.size,skinsPerEntity:skins,pngFiles:c.handles.size,
  ticks,poses,draws,drawSize:[size,size],editedFiles:plan.rows.length,
  unchangedFiles:fixture.size-plan.rows.length,diagnosticFindings:0,
  rejectedStaleEdit:true,canceledScan:true,detectedMissingTexture:true,elapsedMs:times
},null,2))
