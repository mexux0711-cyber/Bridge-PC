// Superior Bridge · IMe and Hirxs · GPL-3.0
// Exercise the actual plan, compare-and-write and undo paths, without a DOM scan.
import assert from 'node:assert/strict'
import {load,bytes,decode,brisa,sample} from '../v3/ai-library-fixture.mjs'
for (const key of ['bedrock-rules','blocks','block-visual']) await load(key)
const F=CreationFiles,B=BedrockBasics.block
const bp='BP/blocks/both.json',path='RP/models/blocks/sb_sbrot_both_slab.geo.json'
const card={name:'Both',namespace:'sbrot',slug:'both',format_version:'1.26.70',
 texture:'obsidian',light:7,seconds:1.5,visual:{orientation:16,verticalHalf:true,slab:true}}
const base={...card,visual:{...card.visual,slab:false}}
const id='geometry.sb.sbrot.both.slab'
const geometry=JSON.stringify(B.slabGeometry(card),null,2)+'\n'
const doc=o=>JSON.stringify(B.build({...o,id:'sbrot:both'}),null,2)+'\n'
const pr=sample({...brisa,[bp]:doc(base),[path]:geometry})
const fs=pr.fileSystem
Object.assign(fs,{
 async fileExists(p){return pr.data.has(p)},
 async readFile(p){return (await fs.getFileHandle(p)).getFile()},
 async readJSON(p){return JSON.parse(decode(pr.data.get(p)))},
 async writeFile(p,v){await fs.getFileHandle(p,true);pr.data.set(p,bytes(v))},
 async unlink(p){assert(pr.data.delete(p))}
})
pr.getFileTab=async()=>null
pr.updateFiles=async()=>{}
const prepare=(o=card,old=base)=>F.plan(pr,'block',o,old)
const sibling='BP/blocks/shared.json'
await fs.writeFile(sibling,doc(card).replace('sbrot:both','sbrot:shared'))
for(let i=0;i<3;i++){
 const plan=await prepare()
 assert.deepEqual(plan.ops.map(o=>o.path),[bp])
 await F.commit(pr,plan.ops)
 await F.commit(pr,(await prepare(base,card)).ops)
 assert.equal(decode(pr.data.get(path)),geometry)
}
const tab=pr.getFileTab
pr.getFileTab=async h=>h.name.endsWith('.geo.json')
await assert.rejects(prepare(),e=>e.message.includes(path))
pr.getFileTab=tab
const reused=await prepare()
await fs.writeFile(path,geometry+' ')
await assert.rejects(F.commit(pr,reused.ops))
assert.equal(decode(pr.data.get(bp)),doc(base))
await assert.rejects(prepare(),e=>e.slabConflict===path&&e.message.includes(path))
const copy={...card,visual:{...card.visual,slabCopy:2}}
const second=path.replace('.geo.json','_2.geo.json')
const plan=await prepare(copy)
assert.deepEqual(plan.ops.map(x=>x.path),[bp,second])
await F.commit(pr,plan.ops)
assert.equal(decode(pr.data.get(path)),geometry+' ')
assert.equal((await fs.readJSON(bp))['minecraft:block'].components['minecraft:geometry'].identifier,id+'_2')
assert.equal((await fs.readJSON(second))['minecraft:geometry'][0].description.identifier,id+'_2')
await fs.writeFile(sibling,doc(copy).replace('sbrot:both','sbrot:shared'))
await F.commit(pr,F.undoOps(plan.ops))
assert.equal(decode(pr.data.get(bp)),doc(base))
assert(pr.data.has(second))
assert.equal((await prepare(copy)).ops.length,1)
await fs.writeFile(path,geometry)
const nested='RP/models/blocks/nested/other.geo.json'
const clean=await prepare()
await fs.writeFile(nested,geometry)
await assert.rejects(prepare(),e=>e.slabConflict===nested)
await assert.rejects(F.commit(pr,clean.ops))
await fs.unlink(path)
await assert.rejects(prepare(),e=>e.slabConflict===nested)
await fs.unlink(nested)
const fresh=await prepare()
assert.deepEqual(fresh.ops.map(x=>x.path),[bp,path])
await fs.writeFile(path,geometry+' ')
await assert.rejects(F.commit(pr,fresh.ops))
assert.equal(decode(pr.data.get(bp)),doc(base))
assert.throws(()=>B.build({...card,id:'sbrot:both',visual:{...card.visual,slabCopy:'../other'}}))
console.log('Slab identity, independent copies, repeated edits, sharing, concurrent changes, open tabs and undo passed.')
