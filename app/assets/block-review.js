// Superior Bridge • IMe and Hirxs • GPL-3.0
// Compare saved project data to the actual bytes about to be zipped or deployed.
import {parse,analyze,snapshot} from './quality-core.js'
const t=k=>globalThis.SBBlockText?.(k)||k
const delay=()=>new Promise(r=>setTimeout(r,0))
const decode=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes)
const read=s=>{try{return parse(s).doc}catch{return null}}
const nameOf=block=>block?.description?.identifier
const keyOf=doc=>nameOf(doc?.['minecraft:block'])
function packs(output){
 const roots=new Map()
 for(const [path,data] of output){
  if(!/^(?:[^/]+\/)?manifest\.json$/.test(path))continue
  if(data.byteLength>2*1024*1024)throw Error('limit')
  const doc=read(decode(data))
  const kind=doc?.modules?.some(m=>m?.type==='resources')?'RP':
   doc?.modules?.some(m=>['script','data'].includes(m?.type))?'BP':''
  if(!kind)continue
  if(roots.has(kind))throw Error('duplicate')
  roots.set(kind,{prefix:path.slice(0,-13),doc})
 }
 return roots
}
export function selectPack(output,kind){
 const pack=packs(output).get(kind)
 if(!pack)throw Error('manifest')
 const files=Object.create(null),seen=new Set()
 for(const [path,data] of output){
  if(!path.startsWith(pack.prefix))continue
  const local=path.slice(pack.prefix.length),id=local.normalize('NFC').toLowerCase()
  if(!ScriptFiles.valid(local)||seen.has(id)||local.split('/').some(x=>x.startsWith('.')||x==='__proto__'))throw Error('unsafe')
  files[local]=data
  seen.add(id)
 }
 return files
}
export function inventory(ctx,result){
 const groups=new Map(),opaque=new Map()
 for(const key of result.resources||[]){
  const i=key.indexOf(':'),kind=key.slice(0,i),value=key.slice(i+1)
  if(i<1||!value||value==='undefined')continue
  if(!groups.has(kind))groups.set(kind,[])
  groups.get(kind).push(value)
 }
 const aliases=read(ctx.files.get(ctx.rp+'/blocks.json'))||{}
 for(const [id,entry] of Object.entries(aliases)){
  const alias=entry?.textures,path=result.textures?.get(alias)
  if(path&&ctx.opacity?.get(path)==='opaque')opaque.set(id,alias)
 }
 return {groups,opaque,values}
}
export function values(index,doc,path){
 if(!index||!doc?.['minecraft:block']||!Array.isArray(path))return []
 const keys=path.filter(k=>typeof k==='string')
 const leaf=keys.at(-1),has=k=>keys.includes('minecraft:'+k)
 const kind=has('material_instances')&&leaf==='texture'?'atlas':
  has('geometry')&&leaf==='culling'?'culling':
  (leaf==='culling_shape'||leaf==='minecraft:culling_shape')?'culling_shape':
  has('geometry')&&['minecraft:geometry','identifier'].includes(leaf)?'geometry':
  has('tags')?'tag':leaf==='item'?'ingredient':leaf==='event'?'event':
  leaf==='sound'?'sound':leaf==='animation'?'animation':leaf==='material'?'material':
  has('custom_components')?'custom':''
 return (index.groups.get(kind)||[]).slice(0,500)
}
const blockPath=(path,bp)=>!!bp&&path.startsWith(bp+'/blocks/')&&/\.jsonc?$/i.test(path)
function readBlock(doc,map,path){
 const id=keyOf(doc)
 if(id)map.set(id,{path,body:doc['minecraft:block']})
}
function aliases(block){
 const out=new Set()
 for(const c of [block.components,...(Array.isArray(block.permutations)?block.permutations.map(p=>p?.components):[])]){
  for(const m of Object.values(c?.['minecraft:material_instances']||{}))if(typeof m?.texture==='string')out.add(m.texture)
 }
 return out
}
function paths(v){
 if(Array.isArray(v))return v.flatMap(paths)
 return typeof v==='string'?[v]:typeof v?.path==='string'?[v.path]:[]
}
export async function audit(ctx,output,{signal,cache=new Map(),source}={}){
 signal?.throwIfAborted()
 const raw=source||await analyze(ctx,{signal,cache,scripts:false})
 const roots=packs(output), files=new Map(),from=new Map(),to=new Map(),findings=[]
 let size=0,tick=performance.now()
 const add=(code,path,component='',severity='error')=>findings.push({code:'dist.'+code,path,component,severity,message:t(code)})
 for(const [kind,root] of [['BP',ctx.bp],['RP',ctx.rp]]){
  if(!root)continue
  const path=root+'/manifest.json',pack=roots.get(kind),original=read(ctx.files.get(path))
  if(!pack){add('pack',path);continue}
  if(original?.header?.uuid&&pack.doc.header?.uuid!==original.header.uuid)add('uuid',path)
  for(const dep of original?.dependencies instanceof Array?original.dependencies:[]){
   if(dep?.uuid&&!pack.doc.dependencies?.some?.(d=>d?.uuid===dep.uuid))add('dependency',path,dep.uuid)
  }
  for(const [p,data] of output){
   if(!p.startsWith(pack.prefix))continue
   const relative=p.slice(pack.prefix.length),dst=root+'/'+relative
   files.set(dst,null)
   if(!/\.jsonc?$/i.test(relative))continue
   if(data.byteLength>2097152||(size+=data.byteLength)>67108864){add('partial',dst,'','warning');continue}
   try{files.set(dst,decode(data))}catch{add('encoding',dst)}
   if(performance.now()-tick>12){signal?.throwIfAborted();await delay();tick=performance.now()}
  }
 }
 for(const [path,s] of ctx.files)if(blockPath(path,ctx.bp)&&s)readBlock(cache.get(path)?.parsed.doc||read(s),from,path)
 const compiled={...ctx,files,skipped:new Set(),opacity:new Map()}
 const compiledCache=new Map()
 const built=await analyze(compiled,{signal,cache:compiledCache,scripts:false})
 for(const [path,s] of files)if(blockPath(path,ctx.bp)&&s)readBlock(compiledCache.get(path)?.parsed.doc||read(s),to,path)
 const atlas=ctx.rp+'/textures/terrain_texture.json'
 const entries=read(ctx.files.get(atlas))?.texture_data||{},final=read(files.get(atlas))?.texture_data||{}
 for(const [id,{path,body}] of from){
  const target=to.get(id)
  if(!target){add('identifier',path,id);continue}
  for(const key of Object.keys(body.components||{})){
   if(!Object.hasOwn(target.body.components||{},key))add('component',path,key,key.startsWith('minecraft:')?'error':'warning')
  }
  for(const alias of aliases(body)){
   if(!Object.hasOwn(entries,alias))continue
   if(!Object.hasOwn(final,alias)){add('alias',atlas,alias);continue}
   for(const file of paths(final[alias]?.textures)){
    const candidates=['','.png','.jpg','.jpeg','.tga'].map(ext=>ctx.rp+'/'+file+ext)
    if(candidates.some(p=>ctx.files.has(p))&&!candidates.some(p=>files.has(p)))add('image',path,file)
   }
  }
 }
 const seen=new Set()
 for(const [compiled,list] of [[false,raw.results],[true,built.results]])for(const row of list){
  if(!blockPath(row.path,ctx.bp)&&!row.path.endsWith('/manifest.json')&&!row.path.endsWith('/blocks.json')&&row.path!==atlas)continue
  const key=JSON.stringify([row.path,row.code,row.keys||row.component,row.message])
  if(seen.has(key))continue
  seen.add(key)
  findings.push({...row,compiled,edit:compiled?null:row.edit})
 }
 signal?.throwIfAborted()
 return {blocks:from.size,count:raw.count,findings,errors:findings.filter(x=>x.severity==='error').length,
  warnings:findings.filter(x=>x.severity!=='error').length,fixes:findings.filter(x=>x.edit).length,
  reused:raw.reused,index:inventory(ctx,raw)}
}
const caches=new WeakMap()
export async function check(pr,output,signal){
 if(pr!==pr.app.project)throw Error('changed')
 const ctx=await snapshot(pr,{signal})
 if(!caches.has(pr))caches.set(pr,new Map())
 const report=await audit(ctx,output,{signal,cache:caches.get(pr)})
 if(pr!==pr.app.project)throw Error('changed')
 return report
}

// Keep the existing "increment on export" preference scoped to the export.
// Decode fresh manifests. Never mutate the editor's map or pack versions.
export function increment(output,transaction){
 const targets=packs(output),versions=new Map(),result=new Map(output)
 for(const {doc} of targets.values()){
  const h=doc.header,v=h?.version
  const next=Array.isArray(v)?v.slice():/^\d+\.\d+\.\d+$/.test(v)?v.split('.').map(Number):null
  if(!h?.uuid||!next||next.length!==3||next.some(n=>!Number.isSafeInteger(n)||n<0||n>65535))throw Error('manifest')
  const stored=transaction?.storage?.getItem('superior.export.'+h.uuid.toLowerCase())
  if(stored&&/^\d+\.\d+\.\d+$/.test(stored)){
   const prior=stored.split('.').map(Number)
   if(prior.every(n=>n<=65535)&&(prior[0]-next[0]||prior[1]-next[1]||prior[2]-next[2])>0)
    next.splice(0,3,...prior)
  }
  let i=2
  while(i>=0&&next[i]===65535)next[i--]=0
  if(i<0)throw Error('version')
  next[i]++
  h.version=Array.isArray(v)?next:next.join('.')
  versions.set(h.uuid.toLowerCase(),next)
 }
 if(transaction?.storage)transaction.commit=()=>{
  for(const [id,v] of versions)transaction.storage.setItem('superior.export.'+id,v.join('.'))
 }
 for(const {prefix,doc} of targets.values()){
  for(const d of doc.dependencies||[]){
   const v=versions.get(d?.uuid?.toLowerCase())
   if(v)d.version=typeof d.version==='string'?v.join('.'):v
  }
  result.set(prefix+'manifest.json',new TextEncoder().encode(JSON.stringify(doc,null,2)+'\n'))
 }
 return result
}
