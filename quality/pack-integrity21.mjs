// Superior Bridge · IMe and Hirxs · GPL-3.0
// Generate fixtures independently of the application's ZIP writer.
import assert from 'node:assert/strict'
import {deflateRawSync,crc32} from 'node:zlib'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const {verifyArchive}=await import(pathToFileURL(resolve(process.argv[2]||'app/assets','pack-integrity.js')))
function zip(rows,store=false){
 const files=[],central=[]
 let offset=0
 for(const [path,bytes] of rows){
  const name=Buffer.from(path), compressed=store?bytes:deflateRawSync(bytes)
  const local=Buffer.alloc(30),header=Buffer.alloc(46)
  local.writeUInt32LE(0x04034b50)
  local.writeUInt16LE(20,4)
  local.writeUInt16LE(2048,6)
  local.writeUInt16LE(store?0:8,8)
  local.writeUInt32LE(crc32(bytes),14)
  local.writeUInt32LE(compressed.length,18)
  local.writeUInt32LE(bytes.length,22)
  local.writeUInt16LE(name.length,26)
  header.writeUInt32LE(0x02014b50)
  header.writeUInt16LE(20,4)
  local.copy(header,6,4,30)
  header.writeUInt32LE(offset,42)
  files.push(local,name,compressed)
  central.push(header,name)
  offset+=local.length+name.length+compressed.length
 }
 const index=Buffer.concat(central),end=Buffer.alloc(22)
 end.writeUInt32LE(0x06054b50)
 end.writeUInt16LE(central.length/2,8)
 end.writeUInt16LE(central.length/2,10)
 end.writeUInt32LE(index.length,12)
 end.writeUInt32LE(offset,16)
 return Buffer.concat([...files,index,end])
}
const id=n=>'fa45ec2c-4c29-4a12-a475-9de3d2530c2'+n,version=[1,0,0]
const bp={format_version:2,header:{name:'Test',description:'Test',uuid:id(1),version,min_engine_version:[1,21,0]},
 modules:[{type:'script',uuid:id(2),version,language:'javascript',entry:'scripts/start.js'}],dependencies:[{uuid:id(3),version}]}
const rp={format_version:2,header:{...bp.header,uuid:id(3)},modules:[{type:'resources',uuid:id(4),version}]}
const json=o=>Buffer.from(JSON.stringify(o))
const packs={
 BP:[['manifest.json',json(bp)],['scripts/start.js',Buffer.from('const x="//"')]],
 RP:[['manifest.json',json(rp)],['textures/ícono 01.png',Buffer.from([0,33,255,255])],['texts/empty.lang',Buffer.alloc(0)]]
}
const plan=new Map(Object.entries(packs).flatMap(([kind,entries])=>entries.map(([p,v])=>[kind+'/'+p,v])))
const raw=zip(plan),nested=zip(Object.entries(packs).map(([k,v])=>[k+'.mcpack',zip(v)]),true)
for(const [archive,expected,options] of [[raw,Object.fromEntries(plan)], [new Blob([nested]),plan,{nested:true}],
 [zip(packs.BP,true),new Map(packs.BP)], [zip([...plan].reverse()),plan]]){
 assert.equal(await verifyArchive(archive,expected,options),archive)
}
const bad=(bytes,files=plan,options)=>assert.rejects(verifyArchive(bytes,files,options),{message:'integrity'})
await bad(raw.subarray(0,-1))
await bad(zip([...plan].slice(0,-1)))
await bad(zip([...plan,...plan]))
await bad(raw,new Map(plan).set('RP/textures/ícono 01.png',null))
const sameLength=new Map(plan).set('RP/textures/ícono 01.png',Buffer.from([0,33,255,254]))
await bad(zip(sameLength))
await bad(nested,sameLength,{nested:true})
await bad(zip([['BP.mcpack',zip(packs.BP)]],true),plan,{nested:true})
for(const change of [b=>b[30]^=1,b=>b[14]^=1,b=>b[b.length-6]^=1,b=>b[60]^=1]){
 const altered=Buffer.from(raw)
 change(altered)
 await bad(altered)
}
for(const extra of ['BP/../file','bp/manifest.json','BP/scripts/START.js','BP/x:y','/bad','BP/CON','RP/./texture','BP/scripts/start.js/x']){
 const malformed=new Map(plan).set(extra,Buffer.from('x'))
 await bad(zip(malformed),malformed)
}
for(const mutation of [map=>map.delete('BP/scripts/start.js'),
 map=>map.set('BP/manifest.json',Buffer.from('{"format_version":')),
 map=>map.set('RP/manifest.json',json({...rp,header:{...rp.header,uuid:id(2)}})),
 map=>map.set('BP/manifest.json',json({...bp,dependencies:[{uuid:id(3),version:[2,0,1]}]})),
 map=>map.delete('RP/manifest.json')]){
 const malformed=new Map(plan)
 mutation(malformed)
 await bad(zip(malformed),malformed)
}
const controller=new AbortController()
controller.abort()
await assert.rejects(verifyArchive(raw,plan,{signal:controller.signal}),{name:'AbortError'})
console.log('PASS ZIP verification: exact inventory, nested packs, CRC, bytes, paths, manifests, entries, dependencies and cancellation')
