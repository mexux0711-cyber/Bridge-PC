// Superior Bridge · IMe and Hirxs · GPL-3.0
// Read back OUR temporary ZIP, before a file picker or deploy handoff. This is
// deliberately narrower than a ZIP importer: the editor writes ZIP32, no data
// descriptors, extras, comments, spanning, directory records or encryption.
import {parse} from './quality-core.js'
const fail=(reason,path='')=>{throw Object.assign(Error('integrity'),{reason,path})}
function check(signal){
 if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
}
const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
const lower=p=>p.normalize('NFC').toLowerCase()
const crcTable=Uint32Array.from({length:256},(_,n)=>{
 for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0)
 return n
})
function checkPlan(paths){
 const files=new Set(),dirs=new Set()
 for(const path of paths){
  if(typeof path!=='string')fail('path')
  const parts=path.split('/')
  if(parts.some(p=>!p||p==='.'||p==='..'||p.endsWith('.')||p.endsWith(' ')||
     /[\\:*?"<>|\x00-\x1f]/.test(p)||/^(?:aux|con|prn|nul|com\d|lpt\d)(?:\.|$)/i.test(p)))fail('path',path)
  const id=lower(path)
  if(files.has(id)||dirs.has(id))fail('duplicate',path)
  files.add(id)
  for(let s=id.indexOf('/');s>=0;s=id.indexOf('/',s+1)){
   const dir=id.slice(0,s)
   if(files.has(dir))fail('path',path)
   dirs.add(dir)
  }
 }
}
// Check offsets in both records. Extraction by name alone can hide a second
// path with the same spelling or a local header naming a different file.
function* directory(input,count){
 const view=new DataView(input.buffer,input.byteOffset,input.byteLength)
 const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true)
 const end=input.length-22
 if(!count||end<0||u32(end)!==0x06054b50||u32(end+4)||u16(end+20)||
    u16(end+8)!==count||u16(end+10)!==count)fail('inventory')
 const start=u32(end+16)
 if(start+u32(end+12)!==end)fail('directory')
 let central=start,local=0
 for(let i=0;i<count;i++){
  if(central+46>end||u32(central)!==0x02014b50||u32(central+42)!==local||
     u16(central+30)||u16(central+32)||u16(central+34)||local+30>start||
     u32(local)!==0x04034b50||u16(local+28))fail('directory')
  const length=u16(central+28),flags=u16(central+8),method=u16(central+10)
  const offset=local+30+length,size=u32(central+24),bytes=u32(central+20)
  if(!length||central+46+length>end||offset+bytes>start||flags&~0x806||
     ![0,8].includes(method)||method===0&&size!==bytes)fail('directory')
  const name=decoder.decode(input.subarray(central+46,central+46+length))
  // Compare version, flags, method, CRC, sizes, filename and its length. DOS
  // timestamps can tick over between the two records.
  for(let n=0;n<24;n++)if((n<6||n>=10)&&input[central+6+n]!==input[local+4+n])fail('header',name)
  if(decoder.decode(input.subarray(local+30,offset))!==name)fail('path',name)
  yield {name,size,method,crc:u32(central+16),body:input.subarray(offset,offset+bytes)}
  local=offset+bytes
  central+=46+length
 }
 if(local!==start||central!==end)fail('directory')
}

let codec
async function compare(entry,expected,path,tick){
 const {body,size,method}=entry
 if(expected&&(!(expected instanceof Uint8Array)||expected.length!==size))fail('size',path)
 let cursor=0,crc=-1
 async function consume(chunk){
  if(cursor+chunk.length>size)fail('size',path)
  for(let i=0;i<chunk.length;){
   const to=Math.min(i+131072,chunk.length)
   for(;i<to;i++,cursor++){
    const b=chunk[i]
    if(expected&&expected[cursor]!==b)fail('changed',path)
    crc=crcTable[(crc^b)&255]^(crc>>>8)
   }
   await tick()
  }
 }
 if(method===0)await consume(body)
 else{
  let stream
  if(body.length>=65536||size>=262144||typeof document==='undefined'){
   try{stream=new DecompressionStream('deflate-raw')}catch{}
  }
  if(stream){
   const reader=new Blob([body]).stream().pipeThrough(stream).getReader()
   try{
    for(;;){
     const part=await reader.read()
     if(part.done)break
     await consume(part.value)
    }
   }finally{await reader.cancel().catch(()=>{})}
  }else{
   // Reuse the editor's own fflate for small files and older WebViews.
   // Limit output by the reviewed entry size, never an untrusted header.
   codec??=(await import('./assets/vendor-c4bd9d6f.js')).c7
   // Keep one sentinel byte so truncation by a bounded decoder cannot
   // turn an overlong stream into an apparently exact match.
   await consume(codec.inflateSync(body,new Uint8Array(size+1)))
  }
 }
 if(cursor!==size||(~crc>>>0)!==entry.crc)fail('crc',path)
}

async function manifests(plan){
 const docs=[],versions=new Map(),roots=new Set()
 const version=v=>Array.isArray(v)?v.join('.'):v
 for(const [path,bytes] of plan){
  if(!/^(?:[^/]+\/)?manifest\.json$/.test(path))continue
  const root=path.slice(0,-13)
  if(bytes.length>2097152)fail('limit',path)
  const {doc,errors}=parse(decoder.decode(bytes))
  if(!doc||errors.length||!Array.isArray(doc.modules)||!doc.header?.uuid)fail('manifest',path)
  docs.push({data:doc,path})
  roots.add(root)
  versions.set(lower(doc.header.uuid),version(doc.header.version))
  for(const m of doc.modules)if(m?.type==='script'){
   const name=String(m.entry||'').replace(/^(?:\.\/)+/,'')
   if(!name||!plan.has(root+name))fail('entry',root+name)
  }
 }
 if(!docs.length||roots.has('')&&roots.size!==1)fail('manifest')
 if(!roots.has(''))for(const path of plan.keys()){
  if(!roots.has(path.slice(0,path.indexOf('/')+1)))fail('manifest',path)
 }
 if(!globalThis.PackRules)await import('./pack-rules.js')
 if(!globalThis.validatePacks)await import('./validate.js')
 const error=(await globalThis.validatePacks(docs)).find(e=>e.level==='error')
 if(error)fail('manifest',error.path)
 // External dependencies are allowed for standalone packs. Only compare
 // versions for linked manifests that actually ship together.
 for(const {data,path} of docs)for(const d of data.dependencies||[]){
  if(d?.uuid&&versions.has(lower(d.uuid))){
   const target=versions.get(lower(d.uuid))
   if(version(d.version)!==target)fail('dependency',path)
  }
 }
}

export async function verifyArchive(bytes,table,{signal,nested=false}={}){
 check(signal)
 const plan=new Map(table instanceof Map?table:Object.entries(table))
 let then=performance.now()
 async function tick(){
  if(performance.now()-then>12){
   await new Promise(done=>setTimeout(done,0))
   then=performance.now()
  }
  check(signal)
 }
 const visited=new Set()
 async function verify(input,prefix,count){
  for(const entry of directory(input,count)){
   const path=prefix+entry.name
   if(!plan.has(path)||visited.has(path))fail('inventory',path)
   if(!(plan.get(path) instanceof Uint8Array))fail('size',path)
   visited.add(path)
   await compare(entry,plan.get(path),path,tick)
   await tick()
  }
 }
 try{
  const input=bytes instanceof Blob?new Uint8Array(await bytes.arrayBuffer()):bytes
  if(!(input instanceof Uint8Array))fail('archive')
  checkPlan(plan.keys())
  if(nested){
   // Quick Deploy deliberately stores each inner .mcpack without compressing
   // it again. Validate both levels without copying either inner archive.
   const groups=new Map()
   for(const path of plan.keys()){
    const prefix=path.slice(0,path.indexOf('/'))
    if(!['BP','RP'].includes(prefix))fail('path',path)
    groups.set(prefix,(groups.get(prefix)||0)+1)
   }
   for(const entry of directory(input,groups.size)){
    const key=entry.name.replace(/\.mcpack$/,'')
    if(entry.name!==key+'.mcpack'||!groups.has(key)||entry.method!==0)fail('pack',entry.name)
    await compare(entry,null,entry.name,tick)
    await verify(entry.body,key+'/',groups.get(key))
    groups.delete(key)
   }
  }else await verify(input,'',plan.size)
  if(visited.size!==plan.size)fail('inventory')
  await manifests(plan)
  check(signal)
  return bytes
 }catch(error){
  check(signal)
  if(error?.message==='integrity')throw error
  fail('archive')
 }
}
