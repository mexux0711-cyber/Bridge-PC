// Superior Bridge • IMe and hirxs • GPL-3.0
// Read-only, with separate reviewable edit plans. Use the editor's own pinned JSONC visitor.
import {visit} from './assets/jsoncParser-9d3282e2.js';
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const entries=x=>obj(x)?Object.entries(x):[];
const list=x=>Array.isArray(x)?x:[];
const label=(en,es)=>globalThis.BridgeLocale?.code==='es'?es:en;
const key=p=>JSON.stringify(p), wait=()=>new Promise(r=>setTimeout(r,0));
const limit=2*1024*1024;
const number=v=>String(v).split('.').reduce((n,x)=>n*1000+Number(x),0);
const version=v=>typeof v==='string'&&/^[1-9]\d{0,2}\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})$/.test(v);
export function parse(text){
 const spans=new Map(),stack=[],errors=[],comments=[];
 let doc;
 function start(value,offset,length,line,column){
  if(stack.length>128||spans.size>80000)throw RangeError('depth');
  const parent=stack.at(-1);
  let path=[];
  if(parent){
   const k=Array.isArray(parent.value)?parent.value.length:parent.name;
   path=parent.path.concat(k);
   if(Object.hasOwn(parent.value,k))errors.push({line:line+1,column:column+1,code:'duplicate.key',component:k});
   parent.value[k]=value;
  }else doc=value;
  const loc={start:offset,end:offset+length,line:line+1,column:column+1};
  spans.set(key(path),loc);
  if(typeof value==='object'&&value)stack.push({value,path,loc});
 }
 function end(offset,length){if(stack.length)stack.pop().loc.end=offset+length}
 visit(text.replace(/^\uFEFF/,' '),{
  onArrayBegin:(...args)=>start([],...args),onObjectBegin:(...args)=>start(Object.create(null),...args),
  onObjectProperty:name=>{if(stack.length)stack.at(-1).name=name},
  onLiteralValue:start,onObjectEnd:end,onArrayEnd:end,onComment:(a,b)=>comments.push([a,a+b]),
  onError:(n,offset,size,line,column)=>errors.push({code:'json',line:line+1,column:column+1,component:'JSONC '+n})
 },{allowTrailingComma:true});
 return {doc,spans,errors,comments};
}
// Never reserialize a project. Replace only exact source spans. Reject overlapping
// edits and rerun the parser before returning a candidate to the transaction journal.
function editFor(text,parsed,fix){
 if(!fix||parsed.errors.length)return;
 const loc=parsed.spans.get(key(fix.path));
 if(!loc)return;
 const {start,end}=loc,old=text.slice(start,end);
 let after=JSON.stringify(fix.value);
 const inner=parsed.spans.get(key([...fix.path,'tags']));
 const hit=parsed.comments.filter(([x])=>x>=start&&x<end);
 if(inner&&Array.isArray(fix.value)){
  if(hit.some(([x])=>x<inner.start||x>=inner.end))return;
  after=text.slice(inner.start,inner.end);
 }else if(old.startsWith('[')&&obj(fix.value)&&Object.hasOwn(fix.value,'min')&&Object.hasOwn(fix.value,'max')){
  const [a,b]=[0,1].map(i=>parsed.spans.get(key([...fix.path,i])));
  if(!a||!b)return;
  after='{'+text.slice(start+1,a.start)+'"min": '+text.slice(a.start,b.start)+'"max": '+text.slice(b.start,end-1)+'}';
 }else if(hit.length)return;
 if(!after||old===after)return;
 return {start,end,old,after,path:fix.path};
}
export function plan(files,selected){
 const out=new Map();
 for(const item of selected){
  if(!item.edit)continue;
  if(!out.has(item.path))out.set(item.path,[]);
  out.get(item.path).push(item.edit);
 }
 return [...out].map(([path,edits])=>{
  let text=files.get(path),last=text.length;
  for(const e of edits.sort((a,b)=>b.start-a.start)){
   if(e.end>last||text.slice(e.start,e.end)!==e.old)throw Error('changed');
   text=text.slice(0,e.start)+e.after+text.slice(e.end);last=e.start;
  }
  if(parse(text).errors.length)throw Error('invalid');
  return {path,text};
 });
}
function abort(signal){if(signal?.aborted)throw new DOMException('Cancelled','AbortError')}
export async function snapshot(pr,{signal,progress=()=>{}}={}){
 const fs=pr.fileSystem,files=new Map(),dirs=new Set(),skipped=new Set();
 const bp=CreationFiles.root(pr,'BP'),rp=CreationFiles.root(pr,'RP');
 const roots=[...new Set([bp,rp].filter(Boolean))];
 if(!roots.length)throw Error('project');
 let size=0,count=0,tick=performance.now();
 async function scan(dir){
  abort(signal);
  if(dir.split('/').length>48)throw Error('limit');
  dirs.add(dir);
  for(const h of await fs.readdir(dir,{withFileTypes:true})){
   abort(signal);
   if(++count>50000)throw Error('limit');
   if(count%32===0&&performance.now()-tick>9){progress(count);await wait();tick=performance.now()}
   if(/[\\/]/.test(h.name)||['.','..'].includes(h.name))throw Error('unsafe');
   const p=dir+'/'+h.name;
   if(h.kind==='directory'){await scan(p);continue}
   files.set(p,null);
   if(!/\.(?:jsonc?|lang|js|ts|material)$/i.test(p))continue;
   try{
    const f=await h.getFile();
    if(f.size>limit||size+f.size>64*1024*1024){skipped.add(p);continue}
    size+=f.size;
    files.set(p,ScriptFiles.decode(await f.arrayBuffer()));
   }catch{skipped.add(p)}
  }
 }
 for(const root of roots)await scan(root);
 const config=pr.config.get();
 return {roots,files,dirs,skipped,bp,rp,config};
}
const help='https://learn.microsoft.com/minecraft/creator/';
function advice(type){
 switch(type){
 case 'reference':return [
  label('The reference was not resolved in these packs.','No se encontró la referencia en estos paquetes.'),
  label('A resource could be missing in game.','Podría faltar un recurso en el juego.'),
  label('Check spelling, case and external pack dependencies.','Comprueba el nombre, las mayúsculas y las dependencias externas.')];
 case 'migration':return [
  label('The preview uses a newer file format.','La vista previa usa un formato más reciente.'),
  label('New rules can change behavior.','Las reglas nuevas pueden cambiar el comportamiento.'),
  label('Review all changes and test a copy before export.','Revisa los cambios y prueba una copia antes de exportar.')];
 case 'path':return [
  label('The path may not be portable.','Puede que la ruta no sea portable.'),
  label('Windows and Android may resolve different files.','Windows y Android podrían abrir archivos diferentes.'),
  label('Use unique relative paths with forward slashes.','Usa rutas relativas únicas con barras normales.')];
 default:return [
  label('A saved value does not match the expected structure.','Un valor guardado no tiene la estructura esperada.'),
  label('Bedrock may skip this file or part of it.','Bedrock podría omitir el archivo o una parte.'),
  label('Open the file, check the highlighted value and scan again.','Abre el archivo, comprueba el valor indicado y vuelve a analizar.')];
 }
}
function recipeProblem(kind,r){
 if(!obj(r))return true;
 if(kind==='minecraft:recipe_shaped'){
  const rows=r.pattern;
  if(!Array.isArray(rows)||!rows.length||rows.length>3||!obj(r.key)||!r.result)return true;
  if(rows.some(row=>typeof row!=='string'||!row.length||row.length>3||row.length!==rows[0].length))return true;
  const chars=new Set(rows.join('').replaceAll(' ',''));
  return !chars.size||[...chars].some(c=>!Object.hasOwn(r.key,c));
 }
 if(kind==='minecraft:recipe_shapeless')return !list(r.ingredients).length||!r.result;
 if(kind==='minecraft:recipe_furnace')return !r.input||!r.output;
 return false;
}
function inspectRefs(path,doc,report,queue){
 const b=doc['minecraft:block'],e=doc['minecraft:entity'];
 const client=doc['minecraft:client_entity']||doc['minecraft:attachable'];
 const desc=client?.description;
 for(const [kind,table] of [['texture',desc?.textures],['geometry',desc?.geometry],['animation',desc?.animations]]){
  for(const [,v] of entries(table))if(typeof v==='string'&&/^(textures\/|geometry\.|animation\.|controller\.animation\.)/.test(v))queue(kind,v);
 }
 const checkBlock=c=>{
  const g=c?.['minecraft:geometry'],id=typeof g==='string'?g:g?.identifier;
  if(typeof id==='string'&&id.startsWith('geometry.')&&!['geometry.full_block','geometry.cross','geometry.plane'].includes(id))queue('geometry',id);
  for(const [,m] of entries(c?.['minecraft:material_instances']))if(typeof m?.texture==='string')queue('atlas',m.texture);
 };
 if(b){checkBlock(b.components);for(const x of list(b.permutations))checkBlock(x?.components)}
 if(e){
  const groups=e.component_groups||{},events=e.events||{};
  const event=(id,p)=>{
   if(typeof id==='string'&&!id.startsWith('minecraft:')&&!Object.hasOwn(events,id))
    report('event.missing','warning',p,id,label('Check this entity event.','Comprueba este evento de entidad.'),'reference');
  };
  function action(v,p){
   if(!obj(v))return;
   for(const op of ['add','remove'])for(const [i,id] of list(v[op]?.component_groups).entries()){
    if(typeof id!=='string'||!Object.hasOwn(groups,id))
     report('group.missing','error',[...p,op,'component_groups',i],typeof id==='string'?id:'component_groups',label('This component group is not defined.','Este grupo de componentes no está definido.'),'reference');
   }
   if(typeof v.trigger==='string')event(v.trigger,p.concat('trigger'));
   else if(!v.trigger?.target||v.trigger.target==='self')event(v.trigger?.event,p.concat('trigger','event'));
   for(const k of ['sequence','randomize'])for(const [i,node] of list(v[k]).entries())action(node,p.concat(k,i));
  }
  for(const [id,v] of entries(events))action(v,['minecraft:entity','events',id]);
  for(const [p,group] of [[['components'],e.components],...entries(groups).map(([k,g])=>[['component_groups',k],g])]){
   const timer=group?.['minecraft:timer']?.time_down_event;
   if(!timer?.target||timer.target==='self')event(typeof timer==='string'?timer:timer?.event,['minecraft:entity',...p,'minecraft:timer','time_down_event']);
  }
 }
 for(const [type,r] of entries(doc))if(type.startsWith('minecraft:recipe_')){
  if(recipeProblem(type,r))report('recipe','error',[type],type,label('Check the ingredients, pattern and result.','Comprueba los ingredientes, el patrón y el resultado.'));
  for(const v of [r?.input,r?.output,...list(r?.ingredients),...Object.values(r?.key||{}),...[r?.result].flat()]){
   const id=typeof v==='string'?v:v?.item;
   if(typeof id==='string'&&/^[\w.-]+:[\w./-]+$/.test(id)&&!id.startsWith('minecraft:'))queue('ingredient',id);
  }
 }
}
export async function analyze(ctx,{signal,progress=()=>{},target='',cache=new Map(),scripts=true}={}){
 const {files,roots,bp,rp,config={},skipped=new Set()}=ctx;
 const results=[],ids=new Map(),allPaths=new Map(),resources=new Set(),refs=[],packs=[];
 const high=globalThis.SuperiorDefinitions?.current?.target||'1.26.70';
 let count=0,reused=0,tick=performance.now();
 // Bound retained ASTs by both count and estimated cost. Avoid FIFO thrashing
 // when the current project exceeds the budget.
 let weight=0;
 for(const [p,item] of cache){
  if(files.get(p)!==item.text)cache.delete(p);else weight+=item.weight;
 }
 const get=p=>{
  const text=files.get(p),old=cache.get(p);
  if(old&&old.text===text){reused++;return old.parsed}
  const parsed=parse(text);
  const cost=text.length*2+parsed.spans.size*320+400;
  if(cache.size<4096&&cost<96000&&weight+cost<=12*1024*1024){
   cache.set(p,{text,parsed,weight:cost});weight+=cost;
  }
  return parsed;
 };

 const add=(path,issue,type)=>{
  const [cause,consequence,solution]=advice(type);
  if(typeof issue.version==='object')issue.version='';
  results.push({version:target||config.targetVersion||'-',line:1,column:1,cause,consequence,solution,url:help,...issue,path});
 };
 for(const root of roots){
  const path=root+'/manifest.json',s=files.get(path);
  if(!files.has(path))add(path,{code:'manifest.missing',severity:'error',message:label('Missing pack manifest.','Falta el manifiesto del paquete.')});
  if(typeof s==='string')try{
   const {doc,errors}=get(path);
   if(!errors.length)packs.push({path,data:doc,exists:p=>files.has(root+'/'+p)});
  }catch{}
 }
 const manifest=packs.find(p=>p.path===bp+'/manifest.json')?.data;
 const info={target:config.targetVersion,minEngine:manifest?.header?.min_engine_version,
  experiments:config.experimentalGameplay||{},dependencies:manifest?.dependencies,platform:globalThis.BridgePC?'Windows':'Android'};
 const min=Array.isArray(info.minEngine)&&info.minEngine.every(Number.isSafeInteger)?info.minEngine.join('.'):info.minEngine;
 for(const [path,text] of files){
  abort(signal);
  if(++count%16===0&&performance.now()-tick>9){progress(count);await wait();tick=performance.now()}
  const norm=ScriptFiles.key(path);
  if(allPaths.has(norm))add(path,{code:'path.case',severity:'error',component:allPaths.get(norm),message:label('File names collide.','Hay nombres de archivo que coinciden.')},'path');
  allPaths.set(norm,path);
  if(!ScriptFiles.valid(path)||path.length>220)add(path,{code:'path.portable',severity:'compatibility',message:label('Check this path before transferring.','Revisa esta ruta antes de transferir.')},'path');
  if(skipped.has(path))add(path,{code:'skipped',severity:'warning',message:label('Not scanned. Check size, UTF-8 and access.','Sin analizar. Revisa tamaño, UTF-8 y acceso.')});
  if(rp&&path.startsWith(rp+'/')&&/\.(png|tga|jpg|jpeg)$/i.test(path))resources.add('texture:'+path.slice(rp.length+1).replace(/\.[^.]+$/,''));
  if(typeof text!=='string')continue;
  if(/\.lang$/i.test(path)){
   const keys=new Set();
   text.replace(/^\uFEFF/,'').split(/\r?\n/).forEach((line,i)=>{
    if(!line.trim()||line.trimStart().startsWith('#'))return;
    const k=line.split('=',1)[0].trim();
    if(!k||!line.includes('=')||keys.has(k))add(path,{code:'lang',severity:'warning',line:i+1,component:k,message:label('Use one unique key=value per line.','Usa una clave=valor única por línea.')});
    keys.add(k);
   });continue;
  }
  if(!/\.(jsonc?|material)$/i.test(path))continue;
  let parsed;
  try{parsed=get(path)}catch{add(path,{code:'depth',severity:'warning',message:label('Too complex to analyze safely.','Demasiado complejo para analizarlo con seguridad.')});continue}
  const {doc,errors,spans}=parsed;
  if(errors.length){
   for(const x of errors.slice(0,4))add(path,{...x,severity:'error',message:x.code==='duplicate.key'?label('Duplicate JSON property.','Propiedad JSON repetida.'):label('Check the JSON syntax.','Comprueba la sintaxis JSON.')});
   continue;
  }
  if(!obj(doc))continue;
  const current=['string','number'].includes(typeof doc.format_version)?doc.format_version:'';
  if(!version(current)&&['block','item','entity','biome'].some(k=>obj(doc['minecraft:'+k])))
   add(path,{code:'format',severity:'compatibility',component:'format_version',message:label('Check the file format. The project target is a provisional fallback.','Comprueba el formato. La versión del proyecto es una referencia provisional.')});
  const migration=!!target&&version(current)&&number(target)>number(current)&&['block','entity','item'].some(k=>doc['minecraft:'+k]);
  const v=migration?target:current;
  function report(code,severity,keys,component,message,type,extra={}){
   const loc=spans.get(key(keys))||spans.get('[]');
   add(path,{code,severity,line:loc?.line,column:loc?.column,component,message,version:v||config.targetVersion,...extra},type);
  }
  if(migration){
   const edit=number(target)<=number(high)?editFor(text,parsed,{path:['format_version'],value:target}):null;
   report('migration.format','suggestion',['format_version'],'format_version',current+' → '+target,'migration',{edit});
  }
  if(version(v)&&number(v)>number(high)&&!['block','item','biome','entity'].some(k=>doc['minecraft:'+k]))
   report('provisional','compatibility',['format_version'],'format_version',label('Provisional support. Test in game.','Compatibilidad provisional. Prueba en el juego.'));
  if(version(min)&&version(v)&&number(v)>number(min)&&['block','entity','item'].some(k=>doc['minecraft:'+k]))
   report('engine','compatibility',['format_version'],'min_engine_version',label('This file targets a newer version than the pack minimum.','Este archivo usa una versión posterior al mínimo del paquete.'));
  for(const issue of SuperiorBedrock.inspect(doc,{...info,...(migration?{formatVersion:target}:{})})){
   const {path:keys,fix,...fields}=issue;
   report(issue.code,issue.severity,keys,issue.component,issue.message,null,{...fields,edit:(!migration||number(target)<=number(high))&&editFor(text,parsed,fix),requiresFormat:migration});
  }
  if(globalThis.SuperiorDefinitions?.current)for(const x of SuperiorDefinitions.inspect(doc,v))
   report('data.schema',number(v)>number(high)?'compatibility':'error',x.path,x.component,label('Check this component against the installed definitions.','Comprueba el componente con las definiciones instaladas.'));
  for(const [type,body] of entries(doc)){
   const id=body?.description?.identifier;
   if(typeof id==='string'&&type.startsWith('minecraft:')){
    const key=(type.startsWith('minecraft:recipe_')?'recipe':type)+'/'+id;
    if(ids.has(key))report('duplicate.id','error',[type,'description','identifier'],id,label('Already defined in ','Ya definido en ')+ids.get(key));
    else ids.set(key,path);
    if(['minecraft:block','minecraft:item'].includes(type))resources.add('ingredient:'+id);
   }
   if(['minecraft:block','minecraft:item','minecraft:entity'].includes(type)&&!id)
    report('identifier','error',[type,'description'],'identifier',label('Missing identifier.','Falta el identificador.'));
  }
  for(const item of list(doc['minecraft:geometry']))resources.add('geometry:'+item?.description?.identifier);
  for(const id of Object.keys(doc).filter(k=>k.startsWith('geometry.')))resources.add('geometry:'+id);
  for(const k of ['animations','animation_controllers'])for(const [id] of entries(doc[k]))resources.add('animation:'+id);
  for(const [id,entry] of entries(doc.texture_data)){
   resources.add('atlas:'+id);
   for(const t of [entry?.textures].flat())if(typeof t==='string'&&t.startsWith('textures/'))refs.push({path,kind:'texture',id:t});
  }
  inspectRefs(path,doc,report,(kind,id)=>refs.push({path,kind,id}));
  if(globalThis.MobileChecks)for(const k of ['block','entity','item'])if(doc['minecraft:'+k]){
   for(const m of MobileChecks.inspect({...doc,format_version:v},k))if(m.startsWith('minecraft:'))
    report('legacy','deprecated',['minecraft:'+k,'components'],m.split(' ')[0],m);
  }
 }
 const folded=new Map([...resources].map(x=>[x.toLowerCase(),x]));
 for(const {path,kind,id} of refs){
  const ref=kind+':'+(kind==='texture'?id.replace(/\.(png|tga|jpg|jpeg)$/i,''):id);
  if(resources.has(ref))continue;
  const mismatch=folded.get(ref.toLowerCase());
  add(path,{code:kind+'.missing',component:id,severity:'warning',message:mismatch?label('Check letter case. ','Revisa las mayúsculas. ')+mismatch:
   label('No local match. This may come from another pack or vanilla.','Sin coincidencia local. Puede proceder de otro paquete o del juego base.')},'reference');
 }
 try{
  for(const m of await validatePacks(packs))add(m.path,{severity:m.level==='info'?'compatibility':m.level,code:'manifest',component:'manifest',message:m.message});
 }catch{
  for(const m of packs)add(m.path,{severity:'warning',code:'manifest.partial',component:'manifest',message:label('Could not finish checking malformed manifest values.','No se pudieron comprobar algunos valores del manifiesto.')});
 }
 abort(signal);
 if(scripts&&bp&&globalThis.ScriptDiagnostics){
  try{
   for(const item of await ScriptDiagnostics.scan({files,manifest,root:bp,signal}))add(item.path,item);
  }catch(e){abort(signal);add(bp+'/manifest.json',{code:'scripts.unavailable',severity:'warning',message:label('Script checks could not finish.','El análisis de scripts no pudo terminar.')})}
 }
 abort(signal);
 return {results,count,reused,manifest,info,ids};
}
