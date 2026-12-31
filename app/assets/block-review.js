// Superior Bridge • IMe and Hirxs • GPL-3.0
// Compare saved project data to the actual bytes about to be zipped or deployed.
import {parse,analyze,snapshot,summarize,fingerprint} from './quality-core.js'
const t=k=>globalThis.SBBlockText?.(k)||k
function abort(signal){if(signal?.aborted)throw new DOMException('Cancelled','AbortError')}
const delay=()=>new Promise(r=>setTimeout(r,0))
const decode=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes)
const read=s=>{try{return parse(s).doc}catch{return null}}
const nameOf=block=>block?.description?.identifier
const keyOf=doc=>nameOf(doc?.['minecraft:block'])
const label=(en,es)=>globalThis.SuperiorBedrock?.translate?.(en,es)??(globalThis.BridgeLocale?.code==='es'?es:en)
function packs(output,ctx){
 const roots=new Map(),published=[]
 for(const [path,data] of output){
  if(!/^(?:[^/]+\/)?manifest\.json$/.test(path))continue
  if(data.byteLength>2*1024*1024)throw Error('limit')
  const doc=read(decode(data))
  const kind=doc?.modules?.some(m=>m?.type==='resources')?'RP':
   doc?.modules?.some(m=>['script','data'].includes(m?.type))?'BP':''
  if(!kind)continue
  published.push({kind,prefix:path.slice(0,-13),doc})
 }
 if(!ctx){
  for(const p of published){
   if(roots.has(p.kind))throw Error('duplicate')
   roots.set(p.kind,p)
  }
  return roots
 }
 // Match renamed output folders by UUID. Do not let a second pack with a
 // matching component name supply a registration for the selected project.
 for(const root of new Set([...ctx.roots,ctx.bp,ctx.rp].filter(Boolean))){
  const src=read(ctx.files.get(root+'/manifest.json'))
  const kind=root===ctx.rp?'RP':root===ctx.bp?'BP':list(src?.modules).some(m=>m?.type==='resources')?'RP':'BP'
  const uuid=lower(src?.header?.uuid),choices=published.filter(p=>p.kind===kind)
  const matches=choices.filter(p=>uuid&&uuid===lower(p.doc.header?.uuid))
  if(matches.length>1)throw Error('duplicate')
  const pack=matches[0]||(choices.length===1&&(root===ctx.bp||root===ctx.rp)?choices[0]:null)
  if(pack){
   if([...roots.values()].includes(pack))throw Error('duplicate')
   roots.set(root,pack)
  }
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
  if(i<1||!value||value==='undefined'||kind==='custom')continue
  if(!groups.has(kind))groups.set(kind,[])
  groups.get(kind).push(value)
 }
 const aliases=read(ctx.files.get(ctx.rp+'/blocks.json'))||{}
 for(const [id,entry] of Object.entries(aliases)){
  const alias=entry?.textures,path=result.textures?.get(alias)
  if(path&&ctx.opacity?.get(path)==='opaque')opaque.set(id,alias)
 }
 // The general resource list also contains JSON uses and item registrations.
 // Completion entries need a reachable, phase-compatible block registration.
 const records=(result.custom?.records||[]).filter(x=>x.pack===ctx.bp&&x.kind==='block'&&x.reachable&&x.id)
 groups.set('custom',[...new Set(records.filter(x=>x.eligible).map(x=>x.id))])
 groups.set('legacy',[...new Set(records.filter(x=>x.phase==='worldInitialize'&&x.callback==='valid').map(x=>x.id))])
 return {groups,opaque,values,target:ctx.config?.targetVersion}
}
export function values(index,doc,path){
 if(!index||!doc?.['minecraft:block']||!Array.isArray(path))return []
 const keys=path.filter(k=>typeof k==='string')
 const leaf=keys.at(-1),has=k=>keys.includes('minecraft:'+k)
 const format=doc.format_version||index.target
 const v2=typeof format==='string'&&/^\d+\.\d+\.\d+$/.test(format)&&
  globalThis.SuperiorBedrock?.compare?.(format,'1.21.90')>=0
 if(leaf==='components'&&(path.length===2||path.length===4&&path[1]==='permutations')){
  const current=path.reduce((v,k)=>v?.[k],doc)
  if(!v2||!obj(current)||!Array.isArray(index.groups.get('custom')))return []
  return index.groups.get('custom').filter(id=>!Object.hasOwn(current,id)).slice(0,500)
 }
 const kind=has('material_instances')&&leaf==='texture'?'atlas':
  has('geometry')&&leaf==='culling'?'culling':
  (leaf==='culling_shape'||leaf==='minecraft:culling_shape')?'culling_shape':
  has('geometry')&&['minecraft:geometry','identifier'].includes(leaf)?'geometry':
  has('tags')?'tag':leaf==='item'?'ingredient':leaf==='event'?'event':
  leaf==='sound'?'sound':leaf==='animation'?'animation':leaf==='material'?'material':
  has('custom_components')&&!v2?'legacy':''
 return (index.groups.get(kind)||[]).slice(0,500)
}
const blockPath=(path,bp)=>!!bp&&path.startsWith(bp+'/blocks/')&&/\.jsonc?$/i.test(path)
function readBlock(doc,map,path){
 const id=keyOf(doc)
 if(id)map.set(id,{path,body:doc['minecraft:block']})
}
const list=v=>Array.isArray(v)?v:[]
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
const geom='minecraft:geometry',mat='minecraft:material_instances'
function paths(v){
 if(Array.isArray(v))return v.flatMap(paths)
 return typeof v==='string'?[v]:typeof v?.path==='string'?[v.path]:list(v?.variations).flatMap(paths)
}
// Match permutation conditions without removing whitespace from quoted state
// names or confusing different state literals. Never evaluate project Molang.
function condition(s){
 if(typeof s!=='string')return ''
 return s.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\s+|\bquery\./g,
  token=>token==='query.'?'q.':/^\s/.test(token)?'':token).replace(/;+$/,'')
}
const lower=s=>typeof s==='string'?s.toLowerCase():''
const version=v=>Array.isArray(v)?v.join('.'):v
const preview=v=>{
 if(v===undefined)return
 const text=JSON.stringify(v)
 return text.length>300?text.slice(0,300)+'…':text
}
function dependencies(original,pack,roots,path,add,selection){
 const exported=list(pack.doc.dependencies)
 for(const dep of list(original?.dependencies)){
  const id=dep?.uuid||dep?.module_name
  if(!id)continue
  const result=exported.find(d=>dep.uuid?lower(d?.uuid)===lower(id):d?.module_name===id)
  if(!result){add('dependency',path,id,'error',dep);continue}
  // Linked BP/RP versions can both advance legitimately on the exported copies.
  const dest=dep.uuid&&[...roots.values()].find(p=>lower(p.doc.header?.uuid)===lower(id))
  // An individual pack can target a previously issued companion. The other
  // staged manifest remains untouched and is not part of this delivery.
  const prior=dest&&selection?.kind&&selection.history?.[lower(id)]
  const expected=dest?(prior?.some?.(Boolean)?ledger.highest(dep.version,prior):dest.doc.header.version):dep.version
  if(expected!==undefined&&version(expected)!==version(result.version))
   add('dependencyVersion',path,id,dest?'error':'warning',expected,result.version)
 }
}
function indexModels(ctx,cache){
 const index=new Map()
 if(!ctx.rp)return index
 for(const [path,text] of ctx.files){
  if(!path.startsWith(ctx.rp+'/')||!text||!(/\.jsonc?$/i.test(path))||
   !(text.includes('geometry.')||text.includes('minecraft:voxel_shape')||text.includes('minecraft:block_culling_rules')))continue
  const doc=cache.get(path)?.parsed?.doc||read(text)
  if(!obj(doc))continue
  for(const g of list(doc[geom]))if(g?.description?.identifier)index.set('geometry:'+g.description.identifier,path)
  for(const id of Object.keys(doc))if(id.startsWith('geometry.'))index.set('geometry:'+id,path)
  for(const [key,kind] of [['minecraft:block_culling_rules','culling'],['minecraft:voxel_shape','culling_shape']]){
   const id=doc[key]?.description?.identifier
   if(id)index.set(kind+':'+id,path)
  }
 }
 return index
}
function visualSets(c){
 return [c,c?.['minecraft:item_visual'],c?.['minecraft:embedded_visual']].filter(obj)
}
// Compare from source to output. Compiler additions, JSON key ordering and
// generated pack filenames carry no evidence that a saved value disappeared.
function compareBlock(body,target,report){
 function visit(a,b,keys){
  if(a===b)return
  const name=keys.at(-1)
  if(name==='minecraft:geometry'||name==='geometry'){
   if(typeof a==='string'&&obj(b))b=b.identifier
   if(obj(a)&&typeof b==='string')b={identifier:b}
   if(a===b)return
  }
  if((name==='condition'||name==='bone_visibility')&&typeof a==='string'&&typeof b==='string'&&condition(a)===condition(b))return
  if(Array.isArray(a)&&Array.isArray(b)){
   if(name==='minecraft:tags'||keys.at(-2)==='states'||name==='enabled_directions'||name==='enabled_states'){
    const all=new Set(b)
    if(a.every(x=>all.has(x)))return
   }else{
    for(let i=0;i<a.length;i++)visit(a[i],b[i],[...keys,i])
    return
   }
  }
  if(obj(a)&&obj(b)){
   for(const key of Object.keys(a)){
    if(key.startsWith('$')||key.startsWith('bridge:'))continue
    visit(a[key],Object.hasOwn(b,key)?b[key]:undefined,[...keys,key])
   }
   return
  }
  const face=keys.findIndex(k=>k===mat||k==='material_instances')
  const id=keys.at(-2)==='components'
  const component=keys[keys.indexOf('components')+1]
  const custom=keys.includes('components')&&typeof component==='string'&&!component.startsWith('minecraft:')
  const code=id?'component':keys.includes('states')?'state':
   face>=0&&(keys.length===face+2||name==='texture')?'face':
   (name==='identifier'&&[geom,'geometry'].includes(keys.at(-2)))||name===geom?'geometry':
   name==='condition'?'condition':'property'
  const severity=custom||b!==undefined&&!['state','face','geometry','condition'].includes(code)?'warning':'error'
  const alias=code==='face'?(name==='texture'?a:a?.texture):undefined
  report(code,keys,a,b,severity,alias)
 }
 for(const k of ['description','components']){
  if(obj(body[k]))visit(body[k],obj(target[k])?target[k]:{},[k])
 }
 // Match duplicate conditions by occurrence and let disjoint conditions move.
 const before=list(body.permutations),after=list(target.permutations)
 const byCondition=new Map()
 for(const p of after){
  const key=condition(p?.condition)
  if(!byCondition.has(key))byCondition.set(key,{next:0,items:[]})
  byCondition.get(key).items.push(p)
 }
 const missing=[]
 for(const [i,p] of before.entries()){
  const group=byCondition.get(condition(p?.condition))
  const found=group?.items[group.next++]
  if(found)visit(p,found,['permutations',i])
  else missing.push([i,p])
 }
 if(missing.length){
  const other=[...byCondition.values()].flatMap(g=>g.items.slice(g.next))
  for(const [i,p] of missing){
   if(other.length===1&&missing.length===1)visit(p,other[0],['permutations',i])
   else report('permutation',['permutations',i],p,undefined,'error')
  }
 }
}
// Match the same occurrence by pack, block and condition. JSON object order,
// harmless Molang spacing, generated filenames and bundled JS are irrelevant.
const slot=u=>JSON.stringify([u.pack,u.blockId,u.permutation<0?null:condition(u.condition),u.id])
const location=u=>JSON.stringify([u.path,u.pointer,u.customId||u.id,u.code||'custom.block.'+u.status,
 u.scriptPath,u.scriptLine,u.scriptColumn,u.scriptPath?u.component:undefined])
function firstChange(a,b,keys=[]){
 if(a===b)return
 if(obj(a)&&obj(b)||Array.isArray(a)&&Array.isArray(b)){
  for(const k of Object.keys(a)){
   const found=firstChange(a[k],Object.hasOwn(b,k)?b[k]:undefined,[...keys,k])
   if(found)return found
  }
  return
 }
 return {keys,before:preview(a),after:preview(b)}
}
function scriptTrace(ctx,u){
 if(!u)return
 const record=u.record
 return [...new Set([u.entry,record?.path].filter(Boolean))].map(path=>{
  const source=ctx.files.get(path)
  const line=path===record?.path?record.line:1
  if(typeof source!=='string')return path+' · '+t('absent')
  const start=line>1?source.split(/\r?\n/,line).at(-1):source
  return path+(line?':'+line:'')+'\n'+start.split(/\r?\n/,1)[0].slice(0,240)
 }).join('\n')
}
async function customReview(ctx,compiled,findings,signal,source,target){
 abort(signal)
 const indexed=new Map(),emitted=new Set(),handled=new Set(),verified=[]
 const status={verified,used:!!(source.uses.length||target.uses.length),handled,records:source.records}
 const targetPacks=new Map(target.packs.map(p=>[p.pack,p]))
 const skipped=new Set(compiled.skipped)
 let tick=performance.now()
 for(const row of source.results){
  findings.push({...row,openable:ctx.files.has(row.path)})
  emitted.add(location(row))
 }
 for(const use of target.uses){
  const key=slot(use)
  if(!indexed.has(key))indexed.set(key,{at:0,items:[]})
  indexed.get(key).items.push(use)
  if(use.status==='ok')verified.push({blockId:use.blockId,id:use.id,pointer:use.pointer,path:use.path,record:use.record})
 }
 for(const u of source.uses){
  if(performance.now()-tick>10){await delay();abort(signal);tick=performance.now()}
  // Known Dash-only keys have no Script API runtime contract.
  if(u.status==='extension'||u.status==='ok')handled.add(JSON.stringify([u.path,u.permutation,u.id]))
  if(u.status!=='ok')continue
  const group=indexed.get(slot(u)),v=group?.items[group.at++]
  const pack=targetPacks.get(u.pack)
  function loss(code,message,before,after,extra='',hard=true){
   findings.push({code:'dist.custom.block.'+code,customId:u.id,blockId:u.blockId,path:u.path,pointer:u.pointer,
    component:[u.id,u.pointer,extra].filter(Boolean).join(' · '),compiled:true,openable:true,severity:hard?'error':'warning',
    blocked:hard,before,after,message,line:u.line,column:u.column,resource:u.record?.path,pack:u.pack})
   if(v)emitted.add(location(v))
  }
  if(!v){
   // A skipped or malformed file could contain the apparently missing use.
   if(skipped.has(u.path)||skipped.has(u.pack+'/manifest.json')){
    loss('unverified',label('The compiled block could not be checked.','No se pudo verificar el bloque compilado.'),undefined,undefined,'',false)
    continue
   }
   loss('lost',label('The package lost this block component. Its behavior may stop working.',
    'Falta este componente del bloque en el paquete. Su acción podría dejar de funcionar.'),preview(u.params??u.id))
   continue
  }
  if(!u.legacy&&!v.legacy){
   const delta=firstChange(u.params,v.params)
   if(delta)loss('parameters',label('The package changed or dropped a saved parameter.',
    'El paquete cambió o perdió un parámetro guardado.'),delta.before,delta.after,delta.keys.join(' → '))
  }
  if(v.status==='ok'||v.status==='extension')continue
  // Verify a broken static edge separately. An opaque registration, optional
  // external dependency or unknown bundle alone never blocks distribution.
  // A source .ts registration resolves to .js in the package. Use only an
  // unresolved static edge to that specific module as evidence of loss.
  const modulePath=u.record?.path?.replace(/\.ts$/,'.js')
  const missing=modulePath&&pack?.missing?.find(m=>!compiled.files.has(m.path)&&
   (m.path===modulePath||!/\.[jt]s$/.test(m.path)&&(m.path+'.js'===modulePath||m.path+'/index.js'===modulePath)))
  const definite=missing||(['no_module','entry','dependency','missing','item_only','unreachable','id_mismatch','phase','callback'].includes(v.status)&&
   !skipped.has(u.pack+'/manifest.json')&&!skipped.has(v.entry)&&!skipped.has(u.record?.path))
  if(definite)loss('lost_registration',label('The package lost the link to the block script. Review the entry and imports.',
   'El paquete perdió el enlace al script de bloque. Revisa la entrada y sus importaciones.'),
   scriptTrace(ctx,u),scriptTrace(compiled,v)||undefined,missing?.path)
 }
 for(const row of target.results)if(!emitted.has(location(row))){
  findings.push({...row,code:'dist.'+row.code,compiled:true,openable:ctx.files.has(row.path),edit:null})
 }
 return status
}
export async function audit(ctx,output,{signal,cache=new Map(),source,selection}={}){
 abort(signal)
 const raw=source||await analyze(ctx,{signal,cache,scripts:selection?.kind!=='RP',enhanced:true})
 const roots=packs(output,ctx),files=new Map(),from=new Map(),to=new Map(),findings=[],skipped=new Set(),scripts=[]
 const rpOnly=selection?.kind==='RP'
 let size=0,tick=performance.now()
 const add=(code,path,component='',severity='error',before,after,resource,loc)=>{
  findings.push({code:'dist.'+code,path,component,severity,message:t(code),resource,openable:ctx.files.has(path),
   before:preview(before),after:preview(after),line:loc?.line,column:loc?.column})
 }
 for(const root of new Set([...ctx.roots,ctx.bp,ctx.rp].filter(Boolean))){
  const path=root+'/manifest.json',pack=roots.get(root),original=read(ctx.files.get(path))
  const kind=pack?.kind||(root===ctx.rp?'RP':'BP')
  if(rpOnly&&kind!=='RP')continue
  if(!pack){if(!selection?.kind||selection.kind===kind)add('pack',path);continue}
  if(original?.header?.uuid&&lower(pack.doc.header?.uuid)!==lower(original.header.uuid))
   add('uuid',path,'header.uuid','error',original.header.uuid,pack.doc.header?.uuid)
  if(!selection?.kind||selection.kind===kind)dependencies(original,pack,roots,path,add,selection)
  for(const [p,data] of output){
   if(!p.startsWith(pack.prefix))continue
   const relative=p.slice(pack.prefix.length),dst=root+'/'+relative
   files.set(dst,null)
   if(kind==='BP'&&/\.[jt]s$/i.test(relative))scripts.push([dst,data])
   if(!/\.(?:jsonc?|lang|material)$/i.test(relative))continue
   if(data.byteLength>2097152||(size+=data.byteLength)>67108864){skipped.add(dst);add('partial',dst,'','warning');continue}
   try{files.set(dst,decode(data))}catch{skipped.add(dst);add('encoding',dst)}
   if(performance.now()-tick>12){abort(signal);await delay();tick=performance.now()}
  }
 }
 // Keep the same per-file and total budgets as the project snapshot. Decode
 // scripts last so large bundles cannot starve block and manifest checks.
 for(const [path,data] of scripts){
  if(data.byteLength>2097152||size+data.byteLength>67108864)skipped.add(path)
  else try{files.set(path,decode(data));size+=data.byteLength}catch{skipped.add(path)}
  if(performance.now()-tick>12){abort(signal);await delay();tick=performance.now()}
 }
 for(const [path,s] of ctx.files)if(blockPath(path,ctx.bp)&&s)readBlock(cache.get(path)?.parsed.doc||read(s),from,path)
 const compiled={...ctx,files,skipped,opacity:new Map()}
 if(globalThis.SBEntities&&!selection?.kind){
  try{findings.push(...await SBEntities.diagnose(ctx,compiled))}
  catch(e){if(e.name==='AbortError')throw e;add('partial',ctx.bp+'/manifest.json','Entity Designer','warning')}
 }
 const compiledCache=new Map(),scriptReuse=new Map()
 for(const [root,rows] of raw.scriptResults||[])if(sameScripts(ctx,compiled,root))scriptReuse.set(root,rows)
 const built=await analyze(compiled,{signal,cache:compiledCache,scripts:!rpOnly,compiled:true,scriptReuse,
   known:new Set((raw.custom?.uses||[]).map(u=>u.id))})
 for(const row of built.results)if(['depth','json','duplicate.key'].includes(row.code))skipped.add(row.path)
 const custom=rpOnly||!ctx.bp||!raw.custom||!built.custom?null:await customReview(ctx,compiled,findings,signal,raw.custom,built.custom)
 for(const [path,s] of files)if(blockPath(path,ctx.bp)&&s)readBlock(compiledCache.get(path)?.parsed.doc||read(s),to,path)
 const atlas=ctx.rp+'/textures/terrain_texture.json'
 const entries=read(ctx.files.get(atlas))?.texture_data||{},final=read(files.get(atlas))?.texture_data||{}
 const models=indexModels(ctx,cache),checked=new Set(),images=new Map()
 function checkTexture(alias,path){
  if(typeof alias!=='string'||images.has(alias)||!Object.hasOwn(entries,alias))return
  images.set(alias,null)
  const local=paths(entries[alias]?.textures),out=paths(final[alias]?.textures)
  const candidates=file=>['','.png','.jpg','.jpeg','.tga'].map(ext=>ctx.rp+'/'+file+ext)
  const source=local.map(f=>candidates(f).find(p=>ctx.files.has(p))).filter(Boolean)
  if(source.length)images.set(alias,source[0])
  if(!Object.hasOwn(final,alias)){
   if(!files.has(atlas)||files.get(atlas)!==null)add('alias',atlas,alias,'error',entries[alias],undefined,source[0])
   return
  }
  const available=new Set(out.flatMap(candidates))
  // An atlas may be rewritten to point to a generated texture. Only a proven
  // local dependency which lost its target counts as a missing file.
  for(const file of source)if(available.has(file)&&!files.has(file))add('image',path,alias,'error',file,undefined,file)
  if(source.some(file=>!available.has(file))&&
     (out.length<local.length||out.some(f=>!candidates(f).some(p=>files.has(p)))))
   add('image',atlas,alias,'error',entries[alias].textures,final[alias]?.textures,source[0])
 }
 for(const [id,{path,body}] of from){
  if(rpOnly)continue
  if(performance.now()-tick>12){await delay();abort(signal);tick=performance.now()}
  const target=to.get(id)
  if(!target){
   if(!files.has(path)||files.get(path)!==null)add('identifier',path,id,'error',id,keyOf(read(files.get(path))))
   continue
  }
  for(const c of [body.components,...list(body.permutations).map(p=>p?.components)]){
   for(const visual of visualSets(c)){
    const g=visual[geom]??visual.geometry
    for(const [kind,name] of [['geometry',typeof g==='string'?g:g?.identifier],['culling',g?.culling],['culling_shape',g?.culling_shape]]){
     if(typeof name!=='string')continue
     const key=kind+':'+name,resource=models.get(key)
     if(!resource||checked.has(key)||built.resources.has(key)||files.has(resource)&&files.get(resource)===null)continue
     checked.add(key)
     add('model',path,name,'error',name,undefined,resource)
    }
    for(const m of Object.values(visual[mat]||visual.material_instances||{}))checkTexture(m?.texture,path)
   }
   const loot=c?.['minecraft:loot']
   if(typeof loot==='string'&&ctx.files.has(ctx.bp+'/'+loot)&&!files.has(ctx.bp+'/'+loot))
    add('missingFile',path,loot,'error',loot,undefined,ctx.bp+'/'+loot)
  }
  const spans=cache.get(path)?.parsed?.spans
  compareBlock(body,target.body,(code,keys,before,after,severity,alias)=>{
   const index=keys.indexOf('components')
   if(index!==-1&&custom?.handled.has(JSON.stringify([path,keys[0]==='permutations'?keys[1]:-1,keys[index+1]])))return
   const loc=spans?.get(JSON.stringify(['minecraft:block',...keys]))
   add(code,path,keys.join(' → '),severity,before,after,images.get(alias),loc)
  })
 }
 for(const [isOutput,rows] of [[false,raw.results],[true,built.results]])for(const row of rows){
  if(rpOnly&&!row.path.startsWith(ctx.rp+'/'))continue
  if(custom&&row.code.startsWith('custom.block.'))continue
  findings.push({...row,compiled:isOutput,openable:ctx.files.has(row.path),edit:isOutput?null:row.edit})
 }
 abort(signal)
 return {...summarize(findings,ctx),blocks:from.size,count:raw.count,
  custom:custom&&{verified:custom.verified,used:custom.used},
  reused:raw.reused,index:inventory(ctx,{...raw,custom:custom||raw.custom})}
}
// Reuse type checking only when every input to the language worker is identical.
// A suffix conversion, omitted file or changed dependency requires a fresh pass.
function sameScripts(source,output,root){
 const path=root+'/manifest.json'
 if(source.files.get(path)!==output.files.get(path)){
  const a=read(source.files.get(path)),b=read(output.files.get(path))
  // An export bump changes header.version and linked pack versions only.
  // Type selection still depends on every declared Script API module.
  const contract=m=>JSON.stringify([m.format_version,m.header?.min_engine_version,m.modules,
   list(m.dependencies).filter(d=>d?.module_name)])
  if(!a||!b||contract(a)!==contract(b))return false
 }
 const match=p=>p.startsWith(root+'/')&&/\.[jt]s$/i.test(p)
 for(const [p,text] of source.files)if(match(p)&&(text===null||/\.ts$/i.test(p)||text!==output.files.get(p)))return false
 for(const p of output.files.keys())if(match(p)&&!source.files.has(p))return false
 return true
}
const caches=new WeakMap(),revisions=new WeakMap()
const current=(pr,tx)=>pr===pr.app.project&&revisions.get(pr)===tx&&tx.ctx.definitions===globalThis.SuperiorDefinitions?.current
const sameMap=(a,b)=>a.size===b.size&&[...a].every(([k,v])=>b.has(k)&&v===b.get(k))
export async function assertCurrent(pr,tx,signal){
 abort(signal)
 if(!current(pr,tx))throw Error('changed')
 const now=await snapshot(pr,{delivery:true,signal}),then=tx.ctx
 if(!current(pr,tx)||now.dirty.size||now.bp!==then.bp||now.rp!==then.rp||
  JSON.stringify(now.config)!==JSON.stringify(then.config)||!sameMap(now.files,then.files)||
  !sameMap(now.fingerprints,then.fingerprints))throw Error('changed')
}
export async function prepare(pr,signal,selection){
 if(pr!==pr.app.project)throw Error('changed')
 const tx={}
 revisions.set(pr,tx)
 const ctx=tx.ctx=await snapshot(pr,{signal,delivery:true})
 if(!current(pr,tx))throw Error('changed')
 if(!caches.has(pr))caches.set(pr,new Map())
 tx.cache=caches.get(pr)
 const full=selection?.kind!=='RP'
 const src=tx.source=await analyze(ctx,{signal,cache:tx.cache,scripts:full,enhanced:true})
 if(!current(pr,tx))throw Error('changed')
 const rows=src.results.filter(row=>full||row.path.startsWith(ctx.rp+'/')).map(row=>({...row,openable:ctx.files.has(row.path)}))
 for(const path of ctx.dirty)rows.push({code:'editor.unsaved',severity:'warning',blocked:true,path,openable:true,message:t('saveFirst')})
 tx.report={...summarize(rows,ctx),count:src.count,blocks:0,index:inventory(ctx,src)}
 return tx
}
// The compiler reports the hashes of the files it actually opened. A rapid
// change and revert between the two editor reads must also invalidate delivery.
export async function comparePlan(ctx,output,selection,job,signal){
 const plan={excluded:[],transformed:[],generated:[],matched:0}
 const findings=[],expected=new Set(),roots=packs(output,ctx)
 for(const [path,digest] of job.sources||[]){
  if(ctx.fingerprints.get(path)!==digest)throw Object.assign(Error('changed'),{path})
 }
 for(const [path] of ctx.files){
  abort(signal)
  const root=ctx.roots.find(r=>path.startsWith(r+'/')),pack=roots.get(root)
  if(!pack||selection?.kind&&selection.kind!==pack.kind)continue
  const relative=path.slice(root.length+1)
  if(relative.split('/').some(p=>p.startsWith('.')||/^(?:builds|node_modules|extensions)$/i.test(p))||
     /(?:\.crswap|\.d\.ts)$/.test(path)){
   plan.excluded.push(path);continue
  }
  if(job.sources&&!job.sources.has(path))throw Object.assign(Error('changed'),{path})
  const key=pack.prefix+relative.replace(/\.ts$/,'.js')
  expected.add(key)
  const data=output.get(key)
  const asset=/\.(?:png|tga|jpg|jpeg|ogg|wav|fsb|mcstructure|dds|ttf|otf|webp)$/i.test(path)
  const transformed=/^(?:components|commands|generators|molang|scripts-src)\//.test(relative)||/\.jsonc$/i.test(path)
  if(!data){
   if(transformed){plan.excluded.push(path);continue}
   const hard=asset||/^scripts\/.*\.[jt]s$/i.test(relative)||/\.(?:mcfunction|lang)$/i.test(path)
   findings.push({path,openable:true,compiled:true,code:'dist.inventory',partial:!hard,severity:hard?'error':'warning',
    message:t('missingFile'),solution:t('incomplete')})
  }else if(ctx.fingerprints?.has(path)&&await fingerprint(new Blob([data]),signal)!==ctx.fingerprints.get(path)){
   plan.transformed.push(path)
   if(asset)findings.push({path,openable:true,compiled:true,code:'dist.assetBytes',severity:'error',message:t('archiveFailed')})
  }else plan.matched++
 }
 for(const key of output.keys())if(!expected.has(key))plan.generated.push(key)
 for(const detail of job.warnings||[])findings.push({path:'config.json',code:'dist.compiler',severity:'warning',
  partial:true,message:t('incomplete'),component:'Dash',detail,rule:detail,compiled:true,openable:true})
 return {plan,findings}
}
export async function check(pr,output,signal,selection,tx){
 tx??=await prepare(pr,signal,selection)
 if(!current(pr,tx))throw Error('changed')
 if(tx.ctx.dirty.size)return tx.report
 const report=await audit(tx.ctx,output,{signal,cache:tx.cache,source:tx.source,selection})
 const extra=await comparePlan(tx.ctx,output,selection,tx,signal)
 await assertCurrent(pr,tx,signal)
 return {...report,plan:extra.plan,...summarize([...report.findings,...extra.findings],tx.ctx)}
}

// Keep the existing "increment on export" preference scoped to the export.
// Decode fresh manifests. Never mutate the editor's map or pack versions.
import * as versionModule from './live-sync.js'
const ledger=globalThis.LiveSync||versionModule.default
function entries(output){
 return Array.from(packs(output),([key,{doc:m,prefix}])=>{
  if(typeof m.header?.uuid!=='string'||!m.header.uuid)throw Error('manifest')
  return {key,m,prefix,id:m.header.uuid.toLowerCase()}
 })
}
export function packIds(output){return entries(output).map(p=>p.id)}
export function increment(output,transaction,history={},kind){
 const result=new Map(output),targets=entries(output),previous=Object.create(null)
 for(const {id} of targets){
  const prior=ledger.highest(history[id],transaction?.storage?.getItem('superior.export.'+id))
  if(prior.some(Boolean))previous[id]=prior
 }
 if(transaction?.manual){
  transaction.versions=Object.create(null)
  for(const {key,id,m} of targets){
   if(kind&&kind!==key)continue
   const v=ledger.highest(m.header.version)
   if(ledger.compare(v,previous[id]||[0,0,0])>0)transaction.versions[id]=v
  }
  return output
 }
 const versions=ledger.planVersions(targets,previous,'',kind)
 for(const {prefix,m,id} of targets){
  if(versions[id])result.set(prefix+'manifest.json',new TextEncoder().encode(JSON.stringify(m,null,2)+'\n'))
 }
 if(transaction){
  transaction.versions=versions
  transaction.commit=()=>{
   for(const [id,v] of Object.entries(versions))transaction.storage?.setItem('superior.export.'+id,v.join('.'))
  }
 }
 return result
}
