// Superior Bridge · IMe and Hirxs · GPL-3.0
// Inject deterministic worker responses to isolate package comparison from
// TypeScript. The package browser tests exercise the real worker.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const load=name=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',name+'.js')))
for(const name of ['pack-rules','validate','compat','script-files','bedrock-rules','definitions'])await load(name)
const {audit,inventory,values}=await load('block-review')
const bp='content/custom',root='output BP/',id='garden:chime',blockId='garden:door',key='minecraft:block'
const script='runtime/boot.js',helper='runtime/events.js',component='blocks/gate.json'
const manifest={format_version:2,header:{name:'Gate',description:'Custom block',version:[1,0,0],min_engine_version:[1,26,50],
 uuid:'40682022-f2ae-426e-847c-015167f5c355'},modules:[
 {type:'data',uuid:'f5773014-946d-4914-a1fb-fb041ffd0aa2',version:[1,0,0]},
 {type:'script',entry:script,language:'javascript',uuid:'f5773014-946d-4914-a1fb-fb041ffd0aa3',version:[1,0,0]}
],dependencies:[{module_name:'@minecraft/server',version:'2.0.0'}]}
const block={format_version:'1.26.50',[key]:{description:{identifier:blockId,states:{'garden:bell':[true,false]}},
 components:{[id]:{sound:{level:.5,repeat:false}}},permutations:[
 {condition:"q.block_state('garden:bell') == true",components:{[id]:{bell:2}}},
 {condition:"q.block_state('garden:bell') == false",components:{[id]:{bell:3}}}
]}}
const entry='import "./events.js";',registered='// stub registration',opaque='// stub opaque'
const src={bp,roots:[bp],config:{targetVersion:'1.26.70'},files:new Map([
 [bp+'/manifest.json',JSON.stringify(manifest)],
 [bp+'/'+component,'// header\n'+JSON.stringify(block,null,2)],
 [bp+'/'+script,entry],[bp+'/'+helper,registered]
])}
const encode=s=>new TextEncoder().encode(s)
const pack=new Map([...src.files].map(([name,s])=>[root+name.slice(bp.length+1),encode(s)]))
const file=bp+'/'+helper,boot=bp+'/'+script
const record={kind:'block',id,path:file,line:1,column:1,phase:'startup',callback:'valid',reachable:true,eligible:true}
let scans=0
globalThis.ScriptDiagnostics={async registrations({files,entries}){
 scans++
 const imported=entries.includes(boot)&&files.get(boot)===entry
 const incomplete=files.get(boot)===opaque
 return {records:files.get(file)===registered?[{...record,reachable:imported}]:[],
   paths:[boot,...(imported?[file]:[])],incomplete,reason:incomplete?'opaque':'',
   missing:imported&&!files.has(file)?[{path:file,source:boot}]:[]}
}}
async function probe(change=()=>{},options={}){
 const out=new Map(pack),doc=structuredClone(block)
 const value=change(doc[key],out)
 if(value!==false)out.set(root+component,encode(JSON.stringify(doc)))
 const report=await audit(src,out,options)
 const custom=report.findings.filter(x=>x.code.includes('custom.block.'))
 return {report,custom}
}
const initial=await probe()
assert.equal(initial.report.custom?.verified?.length,3)
assert.deepEqual(initial.custom,[])
assert.equal(initial.report.blocked,false)
for(const mutate of [
 (body,out)=>out.set(root+script,encode('export {};')),
 (body,out)=>out.delete(root+helper),
 (body,out)=>out.delete(root+script),
 (body,out)=>out.set(root+'manifest.json',encode(JSON.stringify({...manifest,modules:[manifest.modules[0]]})))
]){
 const {custom,report}=await probe(mutate)
 assert.equal(report.blocked,true,JSON.stringify(custom))
 const loss=custom.find(x=>x.code==='dist.custom.block.lost_registration')
 assert.equal(loss?.customId,id)
 assert.equal(loss?.severity,'error')
 assert.ok(loss.before.includes('events.js'))
}
for(const [remove,code] of [
 [body=>delete body.components[id],'lost'],
 [body=>delete body.permutations[0].components[id],'lost'],
 [body=>delete body.components[id].sound.repeat,'parameters'],
 [body=>body.permutations[1].components[id].bell=7,'parameters']
]){
 const {custom,report}=await probe(remove)
 assert.equal(report.blocked,true)
 assert.equal(custom.length,1)
 const [loss]=custom
 assert.equal(loss.code,'dist.custom.block.'+code)
 assert.equal(loss.path,bp+'/'+component)
 assert.equal(loss.blockId,blockId)
 assert.equal(loss.customId,id)
 assert.ok(loss.pointer.includes(id)&&loss.line>0)
}
const same=await probe(body=>{
 body.components[id]={sound:{repeat:false,level:.5}}
 body.permutations[0].condition="query.block_state( 'garden:bell')==true"
 body.permutations.reverse()
})
assert.deepEqual(same.custom,[])
assert.equal(same.report.blocked,false)
for(const bytes of [encode(opaque),new Uint8Array([255]),new Uint8Array(2097153)]){
 const {report,custom}=await probe((body,out)=>out.set(root+script,bytes))
 assert.equal(report.blocked,false)
 assert.ok(custom.some(x=>x.code.endsWith('.unverified')&&x.severity!=='error'),JSON.stringify(custom))
}
const before=scans
const rp=await probe((body,out)=>out.delete(root+helper),{selection:{kind:'RP'}})
assert.equal(scans,before)
assert.deepEqual(rp.custom,[])
assert.equal(rp.report.blocked,false)
const ix=inventory(src,{resources:new Set(['custom:garden:fake']),custom:{records:[
 {...record,pack:bp},{...record,kind:'item',id:'garden:item',pack:bp},
 {...record,id:'garden:unused',reachable:false,pack:bp},
 {...record,id:'garden:other',pack:'other'}
]}})
const route=[key,'components']
assert.deepEqual(values(ix,{format_version:'1.26.50',[key]:{components:{}}},route),[id])
assert.deepEqual(values(ix,block,route),[])
assert.deepEqual(values(ix,{format_version:'1.21.80',[key]:{components:{}}},route),[])
assert.equal(src.files.get(boot),entry)
await load('block-assist')
let markers,clear,unsubscribed=false
const model={isDisposed:()=>false,getLineCount:()=>8,getLineMaxColumn:()=>35,
 onDidChangeContent:handler=>{clear=handler;return {dispose(){unsubscribed=true}}}}
SBBlockAssist.editor({editor:{addEditorAction(){},setModelMarkers(doc,owner,list){
 assert.equal(doc,model)
 assert.equal(owner,'superior.block.components')
 markers=list
}},MarkerSeverity:{Warning:4},KeyMod:{},KeyCode:{}},()=>{})
SBBlockAssist.markers(model,[{code:'custom.block.unreachable',customId:id,line:3,column:12,message:'Review import'}])
assert.equal(markers.length,1)
assert.equal(markers[0].startLineNumber,3)
assert.equal(markers[0].severity,4)
assert.ok(markers[0].message.includes(id))
clear()
assert.equal(markers.length,0)
assert.ok(unsubscribed)
console.log('Block registration loss, parameter diffs, uncertainty, hints and resource-only checks passed')
