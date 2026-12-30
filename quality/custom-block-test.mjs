// Superior Bridge • IMe and Hirxs • GPL-3.0
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const {inspect,inspectUse}=await import(pathToFileURL(resolve(process.argv[2]||'app/assets','custom-block.js')))
const bp='packs/primary', second='more/Pack', blockId='demo:bell'
let id='rain-field:bell'
const blocks=pack=>pack+'/blocks/chimes/block.json'
const manifest=(entry='other/init.js',v='2.0.0')=>JSON.stringify({
 header:{min_engine_version:[1,21,90]}, modules:[{type:'data'},{type:'script',language:'javascript',entry}],
 dependencies:[{module_name:'@minecraft/server',version:v}]
})
const doc=(c,version='1.21.90')=>'// keep\n'+JSON.stringify({format_version:version,'minecraft:block':{description:{identifier:blockId},components:c,permutations:[{condition:'true',components:c}]}},null,2)
const files=new Map([[bp+'/manifest.json',manifest()],[second+'/manifest.json',manifest()],[blocks(bp),doc({[id]:{v:[3,false],on:true},'tag:rain':{},'minecraft:flammable':true})],[blocks(second),doc({[id]:{}})],[bp+'/other/init.ts','foo'],[second+'/other/init.js','bar']])
const ctx={bp,files,roots:[bp,second],config:{targetVersion:'1.26.70'}}
let incomplete=false,phase='startup',kind='block',duplicate=false,callback='valid'
globalThis.ScriptDiagnostics={async registrations({files,entries,compiled}){
 assert.ok(entries.every(s=>s.startsWith(entries[0].startsWith(bp+'/')?bp+'/':second+'/')))
 const row={id,kind,reachable:true,phase,callback,line:4,column:8,path:bp+'/other/init.ts'}
 const records=files.has(row.path)&&!compiled?[row]:[]
 return {records:duplicate?records.concat(records):records,incomplete,paths:entries,reason:incomplete?'dynamic':'',extensions:['tools:shape']}
}}
let s=await inspect(ctx)
assert.equal(s.uses.length,4)
assert.deepEqual(s.results.map(x=>x.path),[blocks(second),blocks(second)])
assert.equal(s.uses[0].record.line,4)
assert(s.results[1].line>2&&s.results[1].pointer.includes('permutations/0/components/'))
assert.equal(s.records[0].eligible,true)
assert.equal(inspectUse(s,{id,pack:bp,format:'1.21.90',blockId}).status,'ok')
const status=async(options)=> (await inspect(ctx,options)).uses.find(x=>x.pack===bp).status
assert.equal(await status({compiled:true}),'entry')
assert.equal(await status({target:'1.21.80'}),'version')
duplicate=true;assert.equal(await status(),'duplicate');duplicate=false
kind='item';assert.equal(await status(),'item_only');kind='block'
callback='invalid';assert.equal(await status(),'callback');callback='valid'
phase='invalid';assert.equal(await status(),'phase')
phase='startup';incomplete=true;assert.equal(await status(),'unverified');incomplete=false
files.set(bp+'/manifest.json',manifest('elsewhere/index.js'))
assert.equal(await status(),'entry')
files.set(bp+'/manifest.json',manifest('other/init.js','1.18.0'))
assert.equal(await status(),'version')
files.set(blocks(bp),doc({'minecraft:custom_components':[id]},'1.21.80'))
phase='worldInitialize';assert.equal(await status(),'ok')
ctx.config.compiler={plugins:['customBlockComponents']}
files.set(blocks(bp),doc({'tools:shape':{}}))
assert.equal(await status(),'extension')
id='bridge:real_registration'
phase='startup'
files.set(bp+'/manifest.json',manifest())
files.set(blocks(bp),doc({[id]:{},'tag:snow':{},'$schema':'meta'}))
assert.equal(await status(),'ok')
assert.equal((await inspect(ctx)).uses.filter(row=>row.pack===bp).length,2)
files.set(blocks(bp),doc({'bridge:editor_metadata':{}}))
assert.equal((await inspect(ctx)).uses.filter(row=>row.pack===bp).length,0)
files.set(blocks(bp),doc({[id]:{}}))
files.set(bp+'/manifest.json','{')
assert.equal(await status(),'unverified')
const ctrl=new AbortController();ctrl.abort()
await assert.rejects(inspect(ctx,{signal:ctrl.signal}),{name:'AbortError'})
console.log('PASS • block registration scope, V1/V2, per-use locations, versions, TS, callbacks and cancellation')
