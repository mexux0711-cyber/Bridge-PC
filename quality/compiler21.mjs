// Superior Bridge • IMe and Hirxs • GPL-3.0
// Source/destination routing. The separate package test exercises the real language worker.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const load=n=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',n+'.js')))
for(const n of ['pack-rules','validate','compat','script-files','bedrock-rules','definitions'])await load(n)
const {audit,prepare,assertCurrent,comparePlan}=await load('block-review')
const {analyze,snapshot,fingerprint}=await load('quality-core')
const root='BP',boot='BP/scripts/main.js',mh='BP/manifest.json'
const manifest={format_version:2,header:{uuid:'e71aa05e-be8d-4f96-9d2c-a42a20272abc',name:'Sample',version:[1,0,0],min_engine_version:[1,26,70]},
 modules:[{type:'data',uuid:'284e1f39-f859-4f04-aea2-213196d0d86a',version:[1,0,0]},
 {type:'script',language:'javascript',entry:'scripts/main.js',version:[1,0,0],uuid:'56e5f87f-7e87-4ce4-a118-ba23acbcabc2'}]}
const files=new Map([[mh,JSON.stringify(manifest)],[boot,'export const x=1'],['BP/recipes/demo.json','// creator note\n{"url":"https://host/"}']])
const ctx={bp:root,roots:[root],config:{targetVersion:'1.26.70'},files}
const enc=s=>new TextEncoder().encode(s)
function output(){return new Map([...files].map(([path,s])=>[path.replace('BP/','Sample/'),enc(s)]))}
let calls=0
globalThis.ScriptDiagnostics={async registrations(){return {records:[],paths:[boot]}},async scan({files}){
 calls++
 if(files.get(boot)==='fail')throw Error('offline service failed')
 if(files.get(boot)==='broken')return [4,18].map(column=>({code:'script.syntax.1109',blocked:true,severity:'error',message:'Syntax',path:boot,line:1,column}))
 return []
}}
files.set(boot,'broken')
let report=await audit(ctx,output())
assert.equal(report.errors,2,'two distinct locations in source, not four and not zero')
assert.equal(report.blocked,true)
assert.deepEqual(report.findings.map(x=>x.code),['script.syntax.1109','script.syntax.1109'])
assert.equal(new Set(report.findings.map(x=>x.diagnosticId)).size,2)
assert.equal(calls,1,'unchanged script graph only needs one type check')
const ids=report.findings.map(x=>x.diagnosticId)
assert.deepEqual((await audit(ctx,output())).findings.map(x=>x.diagnosticId),ids)
files.set(boot,'export const x=1')
const changed=output()
changed.set('Sample/scripts/main.js',enc('broken'))
report=await audit(ctx,changed)
assert.equal(report.errors,2)
assert.ok(report.findings.every(x=>x.compiled&&x.origin==='output'))
assert.equal(report.blocked,true)
files.set(boot,'fail')
report=await audit(ctx,output())
assert.equal(report.complete,false)
assert.equal(report.clean,false)
assert.ok(report.findings.some(x=>x.code==='scripts.unavailable'))
files.set(boot,'export const x=1')
assert.equal((await audit(ctx,output())).clean,true)
const bad=output()
bad.set('Sample/recipes/demo.json',enc('{"url":'))
report=await audit(ctx,bad)
assert.ok(report.findings.some(x=>x.code==='json'&&x.compiled&&x.blocked))
const lost=output()
lost.delete('Sample/scripts/main.js')
assert.ok((await audit(ctx,lost)).blocked)
const controller=new AbortController()
controller.abort()
await assert.rejects(audit(ctx,output(),{signal:controller.signal}),{name:'AbortError'})
console.log('PASS global source, final script and JSON errors, identity, partial checks and cancellation')
const fakeFS={
 async readdir(dir){
  const seen=new Map()
  for(const p of files.keys())if(p.startsWith(dir+'/')){
   const [name,child]=p.slice(dir.length+1).split('/')
   seen.set(name,{name,kind:child?'directory':'file',getFile:async()=>new Blob([files.get(p)])})
  }
  return [...seen.values()]
 }}
globalThis.CreationFiles={root:(_,kind)=>kind==='BP'?root:null}
const config=structuredClone(ctx.config)
const tabs=[]
const pr={app:{},absolutePath:p=>'lab/'+p,config:{get:()=>config},fileSystem:fakeFS,tabSystems:[{tabs:{value:tabs}}]}
pr.app.project=pr
let draft='broken'
tabs.push({isUnsaved:true,getPath:()=>pr.absolutePath(boot),editorModel:{getValue:()=>draft}})
let snap=await snapshot(pr)
assert.equal(snap.files.get(boot),'broken')
assert.equal((await analyze(snap)).results.filter(r=>r.code==='script.syntax.1109').length,2)
const dirty=await prepare(pr)
assert.ok(dirty.report.blocked)
tabs.pop()
const tx=await prepare(pr)
assert.ok(!tx.report.blocked)
config.targetVersion='1.26.50'
await assert.rejects(assertCurrent(pr,tx),/changed/)
config.targetVersion='1.26.70'
const tx2=await prepare(pr)
files.set(boot,'export const x=2')
await assert.rejects(assertCurrent(pr,tx2),/changed/)
let resume
const scan=ScriptDiagnostics.scan
ScriptDiagnostics.scan=async args=>{
 ScriptDiagnostics.scan=scan
 await new Promise(r=>resume=r)
 return scan(args)
}
const previous=prepare(pr)
while(!resume)await new Promise(r=>setTimeout(r,1))
files.set(boot,'export const x=3')
const latest=await prepare(pr)
resume()
await assert.rejects(previous,e=>e.name==='AbortError'||e.message==='changed')
await assertCurrent(pr,latest)
const image='BP/textures/test.png'
files.set(image,null)
const pic=new Uint8Array([0,255,1])
const fingerprints=new Map([[image,await fingerprint(new Blob([pic]))]])
const sample={...ctx,fingerprints}, plan=output()
plan.set('Sample/textures/test.png',pic)
assert.deepEqual((await comparePlan(sample,plan,null,{})).findings,[])
plan.set('Sample/textures/test.png',new Uint8Array([1,255,1]))
assert.equal((await comparePlan(sample,plan,null,{})).findings[0].code,'dist.assetBytes')
plan.delete('Sample/textures/test.png')
assert.equal((await comparePlan(sample,plan,null,{})).findings[0].code,'dist.inventory')
await assert.rejects(comparePlan(sample,plan,null,{sources:new Map([[image,'stale']])}),/changed/)
files.delete(image)
console.log('PASS compiled asset inventory and stale input digests')
console.log('PASS unsaved buffers, new file versions, target changes and competing analyses')
