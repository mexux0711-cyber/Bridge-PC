// Superior Bridge · IMe and Hirxs · GPL-3.0
// Resolve saved JSON uses against code in one BP at a time. No add-on code runs here.
import {parse,snapshot} from './quality-core.js'
const t=(en,es)=>globalThis.SuperiorBedrock?.translate?.(en,es)??(globalThis.BridgeLocale?.code==='es'?es:en)
const root='minecraft:block',legacy='minecraft:custom_components'
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
const list=v=>Array.isArray(v)?v:[]
const version=v=>Array.isArray(v)?v.join('.'):typeof v==='string'?v:''
const parts=v=>/^\d+\.\d+\.\d+$/.test(v)?v.split('.').map(Number):null
const modern=v=>{const a=parts(v);return a&&(a[0]>1||a[0]===1&&(a[1]>21||a[1]===21&&a[2]>=90))}
const abort=s=>{if(s?.aborted)throw new DOMException('Cancelled','AbortError')}
const pathOK=p=>typeof p==='string'&&/\.js$/.test(p)&&!/[\\:\x00-\x1f]/.test(p)&&p.split('/').every(k=>k&&k!=='.'&&k!=='..')
const plugin=(ctx,name)=>list(ctx.config?.compiler?.plugins).some(v=>v===name||Array.isArray(v)&&v[0]===name)
const isCustom=id=>typeof id==='string'&&/^[a-z0-9_.-]+:[a-z0-9_.\/-]+$/i.test(id)&&!/^(minecraft|tag):/i.test(id)
const editorKey=/^(bridge|dash|bridge-core):/i
const docs='https://learn.microsoft.com/minecraft/creator/documents/scripting/custom-components'
function reasonText(reason){
 switch(reason){
 case 'manifest':return t('The manifest is missing or unreadable.','Falta el manifiesto o no se pudo leer.')
 case 'entry':return t('Check the entry path and letter case.','Comprueba la ruta de entrada y las mayúsculas.')
 case 'import':return t('A local import could not be resolved.','No se encontró una importación local.')
 case 'startup':return t('An entry or imported script may stop before registration. Check its first error.','La entrada o un script importado puede interrumpir el registro. Revisa su primer error.')
 case 'external':return t('An external module may supply the registration.','El registro podría venir de un módulo externo.')
 case 'version':return t('Check the file, target, engine and API versions.','Comprueba las versiones del archivo, destino, motor y API.')
 case 'dynamic':case 'ambiguous':return t('A name or callback is computed at runtime.','Un nombre o una función se calcula durante la ejecución.')
 case 'extension':return t('A build extension may transform this key. Check its output.','Una extensión podría transformar esta clave. Revisa la salida.')
 case 'parse':case 'unreadable':return t('A script could not be read or parsed.','No se pudo leer o analizar un script.')
 case 'worker':case 'limit':return t('The script scan was unavailable or reached a safety limit.','El análisis de scripts no estaba disponible o alcanzó el límite de seguridad.')
 default:return t('Some references require manual review.','Algunas referencias necesitan revisión manual.')
 }
}
function describe(status,id,reason){
 switch(status){
 case 'ok':return t('Block registration found. Check the content log if it does not respond.','Registro de bloque encontrado. Si no responde, revisa el registro de contenido.')
 case 'extension':return t('Build-time component. Check the compiled properties.','Componente de compilación. Revisa las propiedades generadas.')
 case 'no_module':return t('This pack needs a script module to register the block component.','Este paquete necesita un módulo de scripts para registrar el componente de bloque.')
 case 'missing':return t('No block registration found for ','No encontramos un registro de bloque para ')+id+'.'
 case 'item_only':return t('Only registered for items. The block needs its own registration.','Solo está registrado para ítems. El bloque necesita su propio registro.')
 case 'unreachable':return t('The registration is in a file the pack does not load from its entry.','El registro está en un archivo que el paquete no carga desde su entrada.')
 case 'phase':return t('Register the component during the correct startup event.','Registra el componente durante el evento de inicio correcto.')
 case 'callback':return t('This handler is not a compatible block event.','Esta función no corresponde a un evento de bloque compatible.')
 case 'duplicate':return t('More than one block registration uses this name. Keep one.','Hay más de un registro de bloque con este nombre. Conserva uno.')
 case 'version':return t('The component syntax does not match the file, target, engine or Script API version.','La sintaxis del componente no coincide con la versión del archivo, destino, motor o API.')
 case 'dependency':return t('Check the @minecraft/server dependency in this pack.','Revisa la dependencia @minecraft/server en este paquete.')
 case 'entry':return t('Check the JavaScript module, its language and entry file in the manifest.','Revisa el módulo JavaScript, su idioma y su archivo de entrada en el manifiesto.')
 default:return t('Could not verify. ','No se pudo verificar. ')+reasonText(reason)
 }
}
function classify(p,u){
 const id=u.id,rows=p.index.get(id)||[],matches=rows.filter(r=>r.kind==='block'),active=matches.filter(r=>r.reachable)
 const item=rows.find(r=>r.reachable&&r.kind==='item')
 const record=active[0]||matches[0]||item
 let reason=p.reason,status
 const uncertain=why=>{reason=why;return 'unverified'}
 if(p.broken)status=uncertain('manifest')
 else if(!p.compiled&&p.extensions.has(id)&&p.dash)status='extension'
 else if(!p.compiled&&p.dash&&(p.extensionUnknown||p.extensions.has(id)))status=uncertain('extension')
 else if(!p.modules.length)status='no_module'
 else if(p.invalidEntry)status='entry'
 else if(p.incomplete||active.some(r=>r.phase==='unknown'||r.callback==='unknown'))status=uncertain(reason||'dynamic')
 else if(p.dependencies.length!==1||!p.server)status='dependency'
 else if(!parts(p.server)||!parts(u.format)||!parts(p.minimum)||p.target&&!parts(p.target))status=uncertain('version')
 else if(!u.legacy&&(!modern(u.format)||p.target&&!modern(p.target)||!modern(p.minimum)||parts(p.server)[0]<2))status='version'
 else if(active.length>1)status='duplicate'
 else if(!active.length)status=matches.length?'unreachable':item?'item_only':'missing'
 else if(record.phase!==(parts(p.server)[0]===1?'worldInitialize':'startup'))status='phase'
 else if(record.callback==='invalid')status='callback'
 else status='ok'
 const message=describe(status,id,reason)
 const detail=[u.blockId,u.pointer,'JSON '+(u.format||'?'),t('Target','Destino')+' '+(p.target||'?'),'min_engine_version '+(p.minimum||'?'),'@minecraft/server '+(p.server||'—'),p.entries.join(', '),record?.path&&record.path+':'+record.line].filter(Boolean).join(' · ')
 return {...u,status,reason,pack:p.pack,record,entry:p.entry,customId:id,component:id,message,detail,details:detail,
  code:'custom.block.'+status,version:u.format,url:docs,severity:status==='ok'||status==='extension'?'suggestion':'warning',
  partial:status==='unverified',
  cause:status==='unverified'?reasonText(reason):message,
  consequence:t('The block may load without its action or fail to load. Check the first game error.','El bloque podría cargarse sin su acción o fallar al cargarse. Revisa el primer error del juego.'),
  solution:u.legacy?t('Review the original component list and the startup event for this API.','Revisa la lista original y el evento de inicio de esta API.'):
    t('Check the exact name in blockComponentRegistry and the import path from the entry.','Comprueba el nombre exacto en blockComponentRegistry y la ruta de importación desde la entrada.')}
}
export function inspectUse(scan,input){
 const p=scan.packs.find(x=>x.pack===input.pack)
 if(!p)throw Error('pack')
 return classify(p,{...input,format:version(input.format||p.target)})
}
// Compare a reachable handler with each JSON binding separately. A script can
// also choose to handle absent input, so these runtime hints are nonblocking.
function checkBindings(row,parsed,results,budget){
 if(row.status!=='ok'||row.legacy||!row.record?.checks?.length)return
 if(!budget.domains.has(parsed))
  budget.domains.set(parsed,globalThis.SuperiorBedrock?.blockDomains?.(parsed.doc[root]?.description))
 const domains=budget.domains.get(parsed)
 const summary=x=>Array.isArray(x)?'[…]':obj(x)?'{…}':JSON.stringify(x).slice(0,100)
 const seen=new Set()
 for(const check of row.record.checks){
  if(--budget.left<0){
   if(!budget.reported){
    budget.reported=true
    results.push({...row,code:'custom.block.partial',partial:true,severity:'warning',blocked:false,
     message:t('Some component parameters still need review.','Quedan parámetros del componente por comprobar.'),
     cause:reasonText('limit')})
   }
   return
  }
  function report(kind,field,message,solution,details=''){
   const key=JSON.stringify([kind,field,check.path,check.line,check.column])
   if(seen.has(key))return
   seen.add(key)
   const script=check.path+':'+check.line+':'+check.column
   const note=[row.detail,script,details].filter(Boolean).join(' · ')
   results.push({...row,code:'custom.block.'+kind,component:field,status:kind,severity:'warning',blocked:false,phase:'runtime',
    scriptPath:check.path,scriptLine:check.line,scriptColumn:check.column,detail:note,details:note,
    message:message+' · '+field,cause:message,solution:solution+' · '+script,
    consequence:t('This block action may fail when triggered.','La acción del bloque podría fallar al activarse.')})
  }
  function get(item){
   if(!item?.keys)return item?.literal
   let v=row.params
   for(const k of item.keys){
    if(v===null||typeof v!=='object'||!Object.hasOwn(v,k)){
     report('parameter',item.keys.join('.'),
      t('This component does not supply the parameter read by its script.','El componente no proporciona el parámetro que lee el script.'),
      t('Compare the nested fields with the handler. Add a value or a fallback if needed.',
        'Compara los campos anidados con la función. Si hace falta, añade el valor o una alternativa.'))
     return
    }
    v=v[k]
   }
   return v
  }
  if(check.read){get(check.read);continue}
  const name=get(check.key),value=get(check.assigned)
  if(name===undefined||!domains)continue
  const field=typeof name==='string'?name.slice(0,240):summary(name)
  if(!domains.has(name)){
   report('state',field,t('The handler reads or sets a state this block does not declare.',
     'La función usa un estado que el bloque no declara.'),
    t('Check the state name, its namespace and the block traits.',
     'Revisa el nombre del estado, su espacio de nombres y los rasgos del bloque.'))
  }else if(value!==undefined&&domains.get(name)&&!domains.get(name).includes(value)){
   report('state',field,t('The handler sets a value outside this state’s allowed values.',
     'La función asigna un valor no admitido para este estado.'),
    t('Use a declared state value of the same type.','Usa un valor declarado del mismo tipo.'),
    summary(value)+' → '+JSON.stringify(domains.get(name).slice(0,20)).slice(0,280))
  }
 }
}
const usesCache=new WeakMap()
function collect(parsed,path,pack){
 const b=parsed.doc?.[root]
 if(!obj(b)||parsed.errors.length)return []
 if(usesCache.has(parsed))return usesCache.get(parsed).map(u=>({...u,path,pack}))
 const uses=[],format=version(parsed.doc.format_version),blockId=b.description?.identifier
 function add(id,permutation,condition,params,keys,old=false){
  if(!isCustom(id))return
  const at=parsed.spans.get(JSON.stringify(keys))
  const pointer='/'+keys.map(v=>String(v).replaceAll('~','~0').replaceAll('/','~1')).join('/')
  uses.push({id,format,blockId,params,permutation,condition,legacy:old,pointer,line:at?.line||1,column:at?.column||1})
 }
 function read(c,i,condition=''){
  if(!obj(c))return
  const keys=i===-1?[root,'components']:[root,'permutations',i,'components']
  for(const [k,v] of Object.entries(c)){
   if(k===legacy)list(v).forEach((id,j)=>add(id,i,condition,{},[...keys,k,j],true))
   else add(k,i,condition,v,[...keys,k])
  }
 }
 read(b.components,-1)
 list(b.permutations).forEach((v,i)=>read(v?.components,i,v?.condition))
 usesCache.set(parsed,uses)
 return uses.map(u=>({...u,path,pack}))
}
async function readPack(ctx,pack,paths,options){
 const {signal,compiled=false,target,get}=options
 const file=pack+'/manifest.json'
 let parsed
 try{if(typeof ctx.files.get(file)==='string')parsed=get(file)}catch{}
 const manifest=parsed?.doc,broken=!obj(manifest)||!!parsed?.errors.length
 const modules=list(manifest?.modules).filter(m=>m?.type==='script')
 const dependencies=list(manifest?.dependencies).filter(d=>d?.module_name==='@minecraft/server')
 const server=version(dependencies[0]?.version),minimum=version(manifest?.header?.min_engine_version)
 const files=new Map(),raw=[],blocks=[]
 const dash=plugin(ctx,'customBlockComponents')
 let partial=false,uncertain=false
 let tick=performance.now()
 for(const path of paths){
  abort(signal)
  if(performance.now()-tick>12){await new Promise(r=>setTimeout(r,0));tick=performance.now()}
  const local=path.slice(pack.length+1),text=ctx.files.get(path)
  if(/\.[jt]s$/i.test(local)&&!local.endsWith('.d.ts')){
   if(/^(?:components\/(?:entity|item)|commands|node_modules)\//.test(local)&&!compiled)continue
   if(typeof text==='string')files.set(path,text)
   else if(local.startsWith('components/block/'))uncertain=true
   else partial=true
  }
  if(!/^blocks\/.+\.jsonc?$/i.test(local))continue
  const row={path,pack}
  blocks.push(row)
  if(typeof text!=='string')continue
  try{
   const parsed=get(path),b=parsed.doc?.[root]
   if(!parsed.errors.length&&obj(b)){
    row.id=b.description?.identifier
    row.menu=b.description?.menu_category
    row.format=version(parsed.doc.format_version)
    for(const use of collect(parsed,path,pack))raw.push(use)
   }
  }catch{row.invalid=true}
 }
 const entries=modules.filter(m=>pathOK(m.entry)&&m.language==='javascript').map(m=>pack+'/'+m.entry)
 const invalidEntry=modules.length!==entries.length||entries.some(path=>!ctx.files.has(path)&&
  (compiled||!ctx.files.has(path.slice(0,-3)+'.ts')))
 const p={pack,manifest,broken,modules,dependencies,entries,entry:entries[0],invalidEntry,server,minimum,blocks,
  target:version(target||ctx.config?.targetVersion),compiled,dash,records:[],raw,index:new Map(),extensions:new Set(),incomplete:false}
 if(!options.catalog&&!raw.length)return p
 let index={}
 if(files.size){
  try{
   index=await globalThis.ScriptDiagnostics.registrations({files,entries,signal,compiled,server,root:pack,
    context:[ctx.projectKey,pack,ctx.bp,ctx.files.get(file),p.target,dash]})
  }catch(e){abort(signal);index={incomplete:true,reason:'worker'}}
 }
 abort(signal)
 const startup=options.scriptIssues?.some(r=>r.path?.startsWith(pack+'/')&&r.code?.startsWith('script.')&&r.phase==='startup'&&r.blocked)
 p.incomplete=partial||!!index.incomplete||!!startup
 p.reason=partial?'unreadable':index.reason||(startup?'startup':'')
 p.missing=index.missing||[]
 p.paths=index.paths||[]
 p.extensions=new Set(index.extensions||[])
 p.extensionUnknown=uncertain||index.extensionUnknown||p.reason==='worker'&&paths.some(k=>k.startsWith(pack+'/components/block/'))
 for(const item of index.records||[]){
  const record={...item,pack}
  p.records.push(record)
  if(!p.index.has(record.id))p.index.set(record.id,[])
  p.index.get(record.id).push(record)
 }
 for(const record of p.records)record.eligible=record.kind==='block'&&record.reachable&&record.phase==='startup'&&
  classify(p,{id:record.id,format:p.target||p.minimum}).status==='ok'
 return p
}
export async function inspect(ctx,options={}){
 const {signal}=options
 abort(signal)
 const get=options.get||(path=>parse(ctx.files.get(path)))
 const roots=new Set([ctx.bp,...(ctx.roots||[])].filter(x=>x&&x!==ctx.rp))
 for(const name of ctx.files.keys()){
  if(!name.endsWith('/manifest.json')||name===ctx.rp+'/manifest.json')continue
  const prefix=name.slice(0,-14)
  if(roots.has(prefix))continue
  try{if(list(get(name)?.doc?.modules).some(m=>['data','script'].includes(m?.type)))roots.add(prefix)}catch{}
 }
 const groups=new Map([...roots].map(r=>[r,[]]))
 for(const name of ctx.files.keys()){
  for(let i=name.lastIndexOf('/');i>0;i=name.lastIndexOf('/',i-1)){
   const rows=groups.get(name.slice(0,i))
   if(rows){rows.push(name);break}
  }
 }
 const uses=[],results=[],records=[],packs=[],budget={left:12000,domains:new WeakMap()}
 for(const [pack,paths] of groups){
  const p=await readPack(ctx,pack,paths,{...options,get})
  packs.push(p);records.push(...p.records)
  for(const use of p.raw){
   // Editor metadata can share a prefix with a real registration. Explicit
   // script, legacy list and Dash definitions take precedence over the prefix.
   if(!use.legacy&&editorKey.test(use.id)&&!p.index.has(use.id)&&!p.extensions.has(use.id)&&!options.known?.has(use.id))continue
   const row=classify(p,use)
   uses.push(row)
   if(!['ok','extension'].includes(row.status))results.push(row)
   else if(row.record?.checks?.length)checkBindings(row,get(row.path),results,budget)
  }
  delete p.raw
 }
 return {uses,results,packs,records}
}
export async function inspectProject(pr,options={}){
 const ctx=await snapshot(pr,options)
 return {...await inspect(ctx,{...options,catalog:true}),ctx}
}
