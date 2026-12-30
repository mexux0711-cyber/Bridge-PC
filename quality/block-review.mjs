// Exercise the same map given to the ZIP writer and to Live Sync.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const load=name=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',name+'.js')))
for(const x of ['pack-rules','validate','compat','script-files','bedrock-rules','definitions'])await load(x)
const {audit,selectPack,inventory,values}=await load('block-review')
const bp='packs/source',rp='assets/resource',ns='dr:tdtd'
const block={'format_version':'1.26.50','minecraft:block':{description:{identifier:ns},components:{
 'minecraft:geometry':'minecraft:geometry.full_block','minecraft:material_instances':{'*':{texture:'dr_tdtd',render_method:'opaque'}}}}}
const manifest=(type,uuid)=>JSON.stringify({format_version:2,header:{name:type,description:type,version:[1,0,0],min_engine_version:[1,26,50],uuid},modules:[{type,version:[1,0,0],uuid:'f5773014-946d-4914-a1fb-fb041ffd0aa2'}]})
const source={bp,rp,roots:[bp,rp],config:{targetVersion:'1.26.50'},files:new Map([
 [bp+'/manifest.json',manifest('data','40682022-f2ae-426e-847c-015167f5c355')],
 [rp+'/manifest.json',manifest('resources','0ae60e49-d2cb-42af-b1e1-245d7883e849')],
 [bp+'/blocks/refurbished/testa/tdtd.json',JSON.stringify(block)],
 [rp+'/textures/terrain_texture.json','{"texture_data":{"dr_tdtd":{"textures":"textures/blocks/a"}}}'],
 [rp+'/textures/blocks/a.png',null],
 [rp+'/blocks.json','{"format_version":[1,1,0],"dr:tdtd":{"textures":"dr_tdtd","sound":"stone"}}']
])}
const bytes=text=>new TextEncoder().encode(text)
const output=new Map([...source.files].map(([p,s])=>[p.replace(bp,'X BP').replace(rp,'Y RP'),bytes(s??'pixels')]))
const good=await audit(source,output)
assert.equal(good.blocks,1)
assert.equal(good.findings.filter(x=>x.code.startsWith('dist.')).length,0)
assert.deepEqual(Object.keys(selectPack(output,'BP')),['manifest.json','blocks/refurbished/testa/tdtd.json'])
assert.throws(()=>selectPack(new Map([...output,['X BP/../x.json',bytes('')]]),'BP'))
const bad=new Map(output)
const path='X BP/blocks/refurbished/testa/tdtd.json'
bad.delete('Y RP/textures/blocks/a.png')
const edited=structuredClone(block)
delete edited['minecraft:block'].components['minecraft:material_instances']
bad.set(path,bytes(JSON.stringify(edited)))
const lost=await audit(source,bad)
for(const issue of ['dist.component','dist.image'])assert(lost.findings.some(x=>x.code===issue),issue)
assert(lost.errors>=2)
edited['minecraft:block'].description.identifier='dr:changed'
bad.set(path,bytes(JSON.stringify(edited)))
assert((await audit(source,bad)).findings.some(x=>x.code==='dist.identifier'))
const cached=new Map()
await audit(source,output,{cache:cached})
assert((await audit(source,output,{cache:cached})).reused>0)
const ix=inventory(source, {resources:new Set(['atlas:dr_tdtd','culling:dr:model','geometry:geometry.custom'])})
assert.deepEqual(values(ix,block,['minecraft:block','components','minecraft:material_instances','*','texture']),['dr_tdtd'])
assert.deepEqual(values(ix,block,['minecraft:block','components','minecraft:geometry','culling']),['dr:model'])
assert.deepEqual(values(ix,{},['texture']),[])
// Opening Diagnostics first seeds the index before Monaco requests any values.
await load('block-assist')
const pr={fileSystem:{}}
SBBlockAssist.remember(pr,ix)
assert.deepEqual(SBBlockAssist.suggest(pr,block,['minecraft:block','components','minecraft:material_instances','*','texture']),['dr_tdtd'])
const ctrl=new AbortController()
ctrl.abort()
await assert.rejects(audit(source,output,{signal:ctrl.signal}),{name:'AbortError'})
console.log('Block output, identifier, pack isolation, cancellation and suggestion checks passed')

const {increment}=await load('block-review')
const newer=increment(output)
assert.deepEqual(JSON.parse(new TextDecoder().decode(newer.get('X BP/manifest.json'))).header.version,[1,0,1])
assert.deepEqual(JSON.parse(new TextDecoder().decode(output.get('X BP/manifest.json'))).header.version,[1,0,0])
assert.equal(newer.get(path),output.get(path))
const history=new Map(),transaction={storage:{getItem:k=>history.get(k),setItem:(k,v)=>history.set(k,v)}}
const exported=()=>JSON.parse(new TextDecoder().decode(increment(output,transaction).get('X BP/manifest.json'))).header.version
assert.deepEqual(exported(),[1,0,1])
assert.deepEqual(exported(),[1,0,1]) // canceled handoff
assert.equal(history.size,0)
transaction.commit()
assert.deepEqual(exported(),[1,0,2])
assert.equal(history.size,2)
