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
// Partial failures must remain distinguishable from the working package.
{
 const variant=structuredClone(block),b=variant['minecraft:block']
 const floorPath=bp+'/blocks/refurbished/testa/tdtd.json',atlas=rp+'/textures/terrain_texture.json'
 b.components['minecraft:material_instances'].up={texture:'dr_top',render_method:'opaque',ambient_occlusion:0.5}
 b.components['minecraft:geometry']={identifier:'geometry.slab',culling:'dr:cull'}
 b.components['minecraft:tags']=['dr:wood','dr:floor']
 b.description.states={'dr:special':[false,true]}
 b.permutations=[{condition:"q.block_state('dr:special') == true",components:{'minecraft:light_emission':14}},
  {condition:"q.block_state('dr:special') == false",components:{'minecraft:light_emission':2}}]
 const src={...source,files:new Map(source.files)}
 src.files.set(floorPath,JSON.stringify(variant))
 src.files.set(atlas,JSON.stringify({texture_data:{dr_tdtd:{textures:'textures/blocks/a'},dr_top:{textures:{variations:[{path:'textures/top'}]}}}}))
 src.files.set(rp+'/textures/top.png',null)
 src.files.set(rp+'/models/blocks/slab.geo.json',JSON.stringify({'minecraft:geometry':[{description:{identifier:'geometry.slab'}}]}))
 src.files.set(rp+'/block_culling/cull.json',JSON.stringify({'minecraft:block_culling_rules':{description:{identifier:'dr:cull'}}}))
 const out=new Map([...src.files].map(([p,s])=>[p.replace(bp,'X BP').replace(rp,'Y RP'),bytes(s??'pixels')]))
 const probe=async (change,mutate=()=>{})=>{
  const doc=structuredClone(variant),next=new Map(out)
  change(doc['minecraft:block'])
  next.set(path,bytes(JSON.stringify(doc,null,2)))
  mutate(next)
  return (await audit(src,next)).findings.filter(x=>x.code.startsWith('dist.'))
 }
 assert.deepEqual(await probe(v=>{
  v.components=Object.fromEntries(Object.entries(v.components).reverse())
  v.components['minecraft:tags'].reverse()
  v.permutations[0].condition="query.block_state( 'dr:special' )==true"
  v.permutations.reverse()
 }),[])
 const face=await probe(v=>delete v.components['minecraft:material_instances'].up)
 assert.equal(face[0]?.code,'dist.face')
 assert.equal(face[0].path,floorPath)
 assert.equal(face[0].resource,rp+'/textures/top.png')
 assert.match(face[0].before,/dr_top/)
 assert.equal(face[0].after,undefined)
 assert.equal(face[0].edit,undefined)
 const gone=await probe(v=>{delete v.description.states;delete v.permutations})
 for(const code of ['dist.state','dist.permutation'])assert(gone.some(x=>x.code===code),code)
 for(const [change,code] of [
  [v=>delete v.components['minecraft:material_instances'].up.texture,'face'],
  [v=>delete v.components['minecraft:material_instances'].up.ambient_occlusion,'property'],
  [v=>v.permutations[1].condition="q.block_state('dr:other')==false",'condition'],
  [v=>delete v.permutations[0].components['minecraft:light_emission'],'component'],
  [v=>v.components['minecraft:geometry'].identifier='geometry.changed','geometry'],
  [v=>v.description.states['dr:special'].pop(),'state'],
  [v=>delete v.components['minecraft:geometry'].culling,'property']
 ])assert((await probe(change)).some(r=>r.code==='dist.'+code),code)
 for(const [lost,code] of [['textures/top.png','image'],['models/blocks/slab.geo.json','model'],['block_culling/cull.json','model']]){
  const rows=await probe(()=>{},next=>next.delete('Y RP/'+lost))
  assert(rows.some(r=>r.code==='dist.'+code&&r.resource===rp+'/'+lost),lost)
 }
 const manifestBP=JSON.parse(src.files.get(bp+'/manifest.json')),manifestRP=JSON.parse(src.files.get(rp+'/manifest.json'))
 manifestBP.dependencies=[{uuid:manifestRP.header.uuid,version:[1,0,0]},{module_name:'@minecraft/server',version:'2.0.0'}]
 src.files.set(bp+'/manifest.json',JSON.stringify(manifestBP))
 const dep=await probe(()=>{},next=>{
  manifestBP.dependencies.pop()
  manifestBP.dependencies[0].version=[1,0,3]
  next.set('X BP/manifest.json',bytes(JSON.stringify(manifestBP)))
 })
 assert(dep.some(r=>r.code==='dist.dependency'&&r.component==='@minecraft/server'))
 assert(dep.some(r=>r.code==='dist.dependencyVersion'))
 const selection={kind:'BP',history:{[manifestRP.header.uuid]:[1,0,3]}}
 const staged=new Map(out)
 staged.set('X BP/manifest.json',bytes(src.files.get(bp+'/manifest.json')))
 const individual=(await load('block-review')).increment(staged,{},selection.history,'BP')
 const mismatches=async options=>(await audit(src,individual,options)).findings.filter(r=>r.code==='dist.dependencyVersion')
 assert.equal((await mismatches({selection})).length,0)
 assert.equal((await mismatches({})).length,1)
 selection.history[manifestRP.header.uuid]=[1,0,4]
 assert.equal((await mismatches({selection})).length,1)
 // A project may have been advanced on another device. A local single-pack
 // export must never roll its companion dependency back to an older receipt.
 for(const kind of ['BP','RP'])for(const prior of [[1,0,1],[2,0,4]]){
  const [pack,other]=kind==='BP'?[manifestBP,manifestRP]:[manifestRP,manifestBP]
  const [root,otherRoot]=kind==='BP'?[bp,rp]:[rp,bp]
  const [file,otherFile]=kind==='BP'?['X BP/manifest.json','Y RP/manifest.json']:['Y RP/manifest.json','X BP/manifest.json']
  const typed=v=>kind==='BP'?v:v.join('.')
  pack.header.version=other.header.version=[2,0,0]
  pack.dependencies=[{uuid:other.header.uuid.toUpperCase(),version:typed([2,0,0])}]
  other.dependencies=[]
  const model={...src,files:new Map(src.files)},input=new Map(staged)
  for(const [p,f,m] of [[root,file,pack],[otherRoot,otherFile,other]]){
   model.files.set(p+'/manifest.json',JSON.stringify(m))
   input.set(f,bytes(JSON.stringify(m)))
  }
  const history={[other.header.uuid]:prior}
  const result=(await load('block-review')).increment(input,{},history,kind)
  const issued=JSON.parse(new TextDecoder().decode(result.get(file)))
  assert.deepEqual(issued.header.version,[2,0,1])
  assert.deepEqual(issued.dependencies[0].version,typed(prior[0]===1?[2,0,0]:prior))
  assert.equal(result.get(otherFile),input.get(otherFile))
  const conflicts=async()=> (await audit(model,result,{selection:{kind,history}})).findings.filter(r=>r.code==='dist.dependencyVersion')
  assert.equal((await conflicts()).length,0)
  issued.dependencies[0].version=typed([1,0,1])
  result.set(file,bytes(JSON.stringify(issued)))
  assert.equal((await conflicts()).length,1)
 }
}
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
