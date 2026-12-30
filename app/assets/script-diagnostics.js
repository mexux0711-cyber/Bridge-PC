// Superior Bridge · IMe and hirxs · GPL-3.0
// Read-only Project Diagnostics adapter. Declarations and user source remain
// local. The editor and this scan share the manifest selector in ScriptIndex.
(() => {
'use strict';
const folder='data/packages/minecraftBedrock/types/mobile/';
const docs='https://learn.microsoft.com/en-us/minecraft/creator/';
const api=docs+'scriptapi/minecraft/server/minecraft-server';
const versions=docs+'documents/scripting/versioning';
const startup=docs+'documents/scripting/v2-overview';
const cache=new WeakMap();
const pairs={
 event:[
  ['Event missing from the selected API','El evento no figura en la API elegida'],
  ['The event name, phase or version may differ.','Puede variar el nombre, la fase o la versión del evento.'],
  ['Calling subscribe on an undefined event can stop the script.','Llamar a subscribe en un evento indefinido puede detener el script.'],
  ['Check the event and its beforeEvents or afterEvents group.','Revisa el evento y su grupo beforeEvents o afterEvents.']],
 dependency:[
  ['Missing script dependency','Falta una dependencia del script'],
  ['The behavior manifest does not declare this imported module.','El manifiesto de comportamiento no declara el módulo importado.'],
  ['Minecraft may refuse to load the script.','Minecraft podría rechazar el script.'],
  ['Add a supported module version to dependencies or remove the import.','Añade una versión compatible del módulo a dependencies o quita la importación.']],
 entry:[
  ['Missing or invalid script entry','Entrada del script ausente o incorrecta'],
  ['The entry path does not match a project script.','La ruta de entrada no coincide con ningún script del proyecto.'],
  ['Minecraft cannot start this module.','Minecraft no podrá iniciar el módulo.'],
  ['Check the file name and capitalization. Use a relative path such as scripts/main.js.','Revisa el nombre y las mayúsculas. Usa una ruta relativa como scripts/main.js.']],
 module:[
  ['Check the behavior manifest','Revisa el manifiesto de comportamiento'],
  ['Scripts need a script module with a JavaScript entry point.','Los scripts necesitan un módulo script con entrada de JavaScript.'],
  ['The scripts might not run in Minecraft.','Los scripts podrían no ejecutarse en Minecraft.'],
  ['Check modules, language and entry before export.','Revisa modules, language y entry antes de exportar.']],
 duplicate:[
  ['Duplicate script dependency','Dependencia de script repetida'],
  ['The manifest selects the same module more than once.','El manifiesto selecciona el mismo módulo más de una vez.'],
  ['The editor is using only the first version.','El editor usa solo la primera versión.'],
  ['Keep a single compatible version of each module.','Conserva una sola versión compatible de cada módulo.']],
 incompatible:[
  ['Check the module versions','Revisa las versiones de los módulos'],
  ['The selected Server version is outside this package’s published dependency range.','La versión elegida de Server está fuera del intervalo publicado para este paquete.'],
  ['Some methods or argument types may differ.','Algunos métodos o tipos de argumentos pueden variar.'],
  ['Compare the packages with the target Minecraft version.','Compara los paquetes con la versión de Minecraft de destino.']],
 experimental:[
  ['Experimental Script API','Script API experimental'],
  ['A dependency selects a beta version.','Una dependencia elige una versión beta.'],
  ['The available features may differ by game build.','Las funciones disponibles pueden variar entre compilaciones del juego.'],
  ['Check the Beta APIs experiment and the exact game build.','Comprueba el experimento Beta APIs y la versión exacta del juego.']],
 provisional:[
  ['Provisional Script API types','Tipos provisionales de Script API'],
  ['This exact version is not in the offline catalog.','Esta versión exacta no está en el catálogo local.'],
  ['Hints use an earlier stable version and may miss features.','Las sugerencias usan una versión estable anterior y pueden omitir funciones.'],
  ['Verify the exact declarations before changing the code.','Comprueba las declaraciones exactas antes de cambiar el código.']],
 unavailable:[
  ['Module types unavailable','Tipos de módulo no disponibles'],
  ['No matching local declarations were found.','No se encontraron declaraciones locales coincidentes.'],
  ['Some script checks are incomplete.','Algunas comprobaciones de scripts están incompletas.'],
  ['Check the import path, dependency and supported versions.','Revisa la ruta de importación, la dependencia y las versiones compatibles.']],
 partial:[
  ['Partial script analysis','Análisis parcial de scripts'],
  ['A resource limit or offline type loading error interrupted the check.','Un límite de recursos o un error de carga de tipos interrumpió la comprobación.'],
  ['Other issues may remain.','Puede haber más problemas.'],
  ['Check the technical details and review the remaining files separately.','Consulta los detalles técnicos y revisa los demás archivos por separado.']],
 deprecated:[
  ['Deprecated API member','Elemento de API obsoleto'],
  ['The selected declarations mark this member as deprecated.','Las declaraciones elegidas marcan este elemento como obsoleto.'],
  ['A future API may remove it.','Una API futura podría eliminarlo.'],
  ['Review the replacement before updating the manifest.','Revisa la alternativa antes de actualizar el manifiesto.']],
 relative:[
  ['Import target not found','No se encontró el destino de la importación'],
  ['The relative path cannot be resolved in the script sources.','La ruta relativa no se encuentra entre los scripts.'],
  ['The module may fail to load.','El módulo podría no cargarse.'],
  ['Review spelling, capitalization, extension and output paths.','Revisa ortografía, mayúsculas, extensión y rutas de salida.']],
 syntax:[
  ['Script syntax error','Error de sintaxis del script'],
  ['The bundled parser cannot read this expression.','El analizador integrado no reconoce esta expresión.'],
  ['The script may stop before it starts.','El script podría no iniciarse.'],
  ['Check punctuation, matching brackets and supported language features.','Revisa la puntuación, los delimitadores y las funciones admitidas del lenguaje.']],
 signature:[
  ['Check the function call or assigned value','Revisa la llamada o el valor asignado'],
  ['The arguments or types do not match the expected signature.','Los argumentos o tipos no coinciden con la firma esperada.'],
  ['The operation may fail or return an unexpected value.','La operación podría fallar o devolver un valor inesperado.'],
  ['Check the argument count, order and types in the technical details.','Comprueba el número, orden y tipo de argumentos en los detalles técnicos.']],
 export:[
  ['Unknown module export','Exportación desconocida'],
  ['The selected module does not expose this import.','El módulo elegido no expone esta importación.'],
  ['Minecraft may not load the module.','Minecraft podría no cargar el módulo.'],
  ['Check the exported name and dependency version.','Comprueba el nombre exportado y la versión de la dependencia.']],
 member:[
  ['Unknown property or method','Propiedad o método desconocido'],
  ['The receiver type does not declare this member.','El tipo del objeto no declara este elemento.'],
  ['Using an undefined value can stop the script.','Usar un valor indefinido puede detener el script.'],
  ['Check the object, spelling and selected API version.','Revisa el objeto, la ortografía y la versión de API elegida.']],
 name:[
  ['Unknown script name','Nombre de script desconocido'],
  ['The checker could not find this declaration.','El analizador no encontró esta declaración.'],
  ['This value may be unavailable at runtime.','Este valor podría no estar disponible en ejecución.'],
  ['Check the spelling, import and target environment.','Revisa la ortografía, la importación y el entorno de destino.']],
 type:[
  ['Review this script expression','Revisa esta expresión del script'],
  ['The expression conflicts with a type declaration.','La expresión no coincide con una declaración de tipos.'],
  ['The script might behave unexpectedly.','El script podría dar un resultado inesperado.'],
  ['Compare the value with the expected type in the technical details.','Compara el valor con el tipo esperado en los detalles técnicos.']]
};
function text([en,es]){
 const locale=globalThis.BridgeLocale;
 const tr=locale?.text?.(es);
 return locale?.code==='es'?es:tr&&tr!==es?tr:en;
}
function describe(item,version){
 const {path,kind,severity,component,details='',alternate,line,column,tsCode}=item;
 const [message,cause,consequence,hint]=pairs[kind].map(text);
 const migration=alternate?.endsWith('startup')||alternate?.endsWith('worldLoad');
 let solution=hint;
 if(alternate)solution=text(['Check','Comprueba'])+' '+alternate+'. '+(alternate.endsWith('startup')?
  text(['Defer access to world state until worldLoad.','Pospón el acceso al estado del mundo hasta worldLoad.']):hint);
 return {path,code:'script.'+kind+(tsCode?'.'+tsCode:''),severity,line:line||1,column:column||1,component,
  ...(version?{version:'@minecraft/server '+(Array.isArray(version)?version.join('.'):version)}:{}),
  message:message+(component?' · '+component:''),cause,consequence,solution,details,
  url:migration?startup:['event','member','deprecated','signature','type','export'].includes(kind)?api:versions};
}
function cancel(signal){
 if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
}
async function digest(s){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
 return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
function run(payload,signal){
 cancel(signal);
 return new Promise((resolve,reject)=>{
  const worker=new Worker('/script-worker.js',{type:'module',name:'Superior Bridge · Script API'});
  const abort=()=>finish(reject,new DOMException('Cancelled','AbortError'));
  const timer=setTimeout(()=>finish(reject,Error('TypeScript worker timeout')),45000);
  function finish(done,result){
   clearTimeout(timer);worker.terminate();signal?.removeEventListener('abort',abort);done(result);
  }
  signal?.addEventListener('abort',abort,{once:true});
  worker.onerror=e=>finish(reject,Error(e.message||'Script worker failed'));
  worker.onmessage=({data})=>data.failure?finish(reject,Error(data.failure)):finish(resolve,data);
  try{worker.postMessage(payload)}catch(e){finish(reject,e)}
 });
}
function peerWarning(selected,name){
 const server=selected.get('@minecraft/server')?.requested;
 const peer=selected.get(name)?.requested;
 if(!/^\d+\.\d+\.\d+$/.test(server)||!/^\d+\.\d+\.\d+$/.test(peer))return false;
 const [major,minor]=server.split('.').map(Number);
 if(name==='@minecraft/server-graphics'&&peer==='1.0.0')return major!==2||minor<3;
 if(name!=='@minecraft/server-ui')return false;
 if(/^2\.[0-4]\.0$/.test(peer))return major!==2;
 if(/^1\.[0-3]\.0$/.test(peer))return major!==1||minor<(peer==='1.3.0'?3:2);
 return false;
}
const maxFiles=2000,maxFile=2*1024*1024,maxTotal=8*1024*1024;
const indexes=new Map();
function unavailable(reason){
 return {records:[],paths:[],missing:[],extensions:[],extensionUnknown:true,incomplete:true,reason};
}
// Lightweight worker query shared by the designer, project review and compiled
// output checks. Never mix a source snapshot with a compiled snapshot. Keep
// only two digests and compact results, never add-on text or ASTs on the UI.
async function registrations({files,entries=[],signal,compiled=false,context='',server=''}){
 cancel(signal);
 const sources=new Map(),names=[],inputs=[];
 let bytes=0,partial='';
 for(const [path,text] of files){
  if(typeof path!=='string'||!/\.[jt]s$/i.test(path)||path.endsWith('.d.ts'))continue;
  if(typeof text!=='string'||path.includes('\\')||path.split('/').some(p=>!p||p==='..'||p==='.')){
   partial='unreadable';continue;
  }
  if(text.length>maxFile||bytes+text.length>maxTotal||sources.size>=maxFiles){
   partial='limit';continue;
  }
  bytes+=text.length;
  sources.set(path,text);
  names.push(path);inputs.push(text);
 }
 if(!sources.size&&!entries.length)return {...unavailable(partial),incomplete:!!partial,extensionUnknown:!!partial};
 try{
  let key;
  if(globalThis.crypto?.subtle&&!partial){
   const hashes=[];
   for(let i=0;i<inputs.length;i+=12){
    cancel(signal);
    hashes.push(...await Promise.all(inputs.slice(i,i+12).map(digest)));
   }
   key=JSON.stringify([compiled,server,context,entries,names,hashes]);
   cancel(signal);
   if(indexes.has(key))return indexes.get(key);
  }
  const result=await run({task:'registrations',files:sources,entries,compiled,server},signal);
  cancel(signal);
  if(partial)return {...result,incomplete:true,reason:partial,extensionUnknown:true};
  if(key){
   if(indexes.size>=2)indexes.delete(indexes.keys().next().value);
   indexes.set(key,result);
  }
  return result;
 }catch(error){
  if(signal?.aborted||error.name==='AbortError')throw error;
  return unavailable('worker');
 }
}
async function scan({files,manifest,root='BP',signal,target='',loader=ScriptIndex.data()}){
 cancel(signal);
 const output=[],path=root+'/manifest.json',sources=new Map();
 const modules=Array.isArray(manifest?.modules)?manifest.modules.filter(m=>m?.type==='script'):[];
 const dependencies=Array.isArray(manifest?.dependencies)?manifest.dependencies:[];
 const version=dependencies.find(d=>d?.module_name==='@minecraft/server')?.version;
 const emit=(kind,severity,component,details)=>{
  const source=files.get(path);
  const target=component.startsWith('@minecraft/')?component.split(' ')[0]:component;
  const token=JSON.stringify(target);
  const offset=typeof source==='string'?source.indexOf(token):-1;
  const prefix=offset<0?[]:source.slice(0,offset).split(/\r\n?|\n/);
  output.push(describe({path,kind,severity,component,details,
   line:prefix.length||1,column:prefix.length?prefix[prefix.length-1].length+1:1},version));
 };
 const entries=new Set();
 for(const mod of modules){
  if(mod.language!==undefined&&mod.language!=='javascript')emit('module','error','language');
  const entry=typeof mod.entry==='string'?mod.entry:'';
  const key=root+'/'+entry,ts=key.slice(0,-3)+'.ts';
  if(!/\.js$/.test(entry)||entry.split('/').some(p=>!p||p==='..'||p==='.')||/[\\:\x00]/.test(entry)||
    (!files.has(key)&&!files.has(ts)))emit('entry','error',entry||'entry');
  else entries.add(files.has(key)?key:ts);
 }
 let bytes=0,incomplete=false;
 for(const [name,source] of files){
  if(typeof name!=='string'||!/\.[jt]s$/i.test(name))continue;
  if(!entries.has(name)&&(!name.startsWith(root+'/scripts/')||name.startsWith(root+'/scripts/molang/')))continue;
  if(typeof source!=='string'||source.length>maxFile||bytes+source.length>maxTotal||
     sources.size>=maxFiles||name.split('/').some(p=>p==='..'||p==='.')||name.includes('\\')){
   incomplete=true;continue;
  }
  bytes+=source.length;
  sources.set(name,source);
 }
 if(incomplete)emit('partial','warning','Script API','Limit: 2,000 files, 2 Mi UTF-16 units per file, 8 Mi total');
 if(!sources.size&&!modules.length&&!dependencies.some(d=>d?.module_name?.startsWith?.('@minecraft/')))return output;
 if(!modules.length&&sources.size)emit('module','warning','modules');
 try{
  if(!loader)throw Error('Script API data loader unavailable');
  await loader.fired;
  const read=async name=>(await loader.readFile(folder+name)).text();
  const refs=JSON.parse(await read('sources.json'));
  const selection=ScriptIndex.select(dependencies,refs);
  const selected=new Map(refs.filter(r=>['@minecraft/common','@minecraft/vanilla-data'].includes(r.name)).map(r=>[r.name,r]));
  let provisional=false;
  for(const [name,{ref,requested,duplicate}] of selection){
   const id=name+' '+requested;
   if(duplicate){emit('duplicate','error',name);provisional=true}
   if(peerWarning(selection,name))emit('incompatible','compatibility',id,'@minecraft/server '+selection.get('@minecraft/server').requested);
   if(requested.includes('-beta'))emit('experimental','compatibility',id,ref?.npm_version);
   if(ref)selected.set(name,ref);
   if(!ref){emit('unavailable','compatibility',id);provisional=true}
   else if(ref.version!==requested){emit('provisional','compatibility',id+' → '+ref.version);provisional=true}
  }
  if(!sources.size)return output;
  const canHash=!!globalThis.crypto?.subtle;
  let key;
  if(canHash){
   const hashes=[];
   for(const [name,src] of sources){cancel(signal);hashes.push([name,await digest(src)])}
   key=JSON.stringify([root,target,manifest,hashes,[...selection.keys()],[...selected.values()].map(r=>r.dts_sha256),provisional,incomplete]);
  }
  let result=key&&cache.get(loader)?.key===key?cache.get(loader).result:null;
  if(!result){
   cancel(signal);
   const types=[['ecmascript.d.ts',await read('ecmascript.d.ts')+
    '\ndeclare const console: { log(...v:any[]):void; warn(...v:any[]):void; error(...v:any[]):void; info(...v:any[]):void; debug(...v:any[]):void; };\n']];
   for(const [name,ref] of selected){
    cancel(signal);
    if(!/^@minecraft\/[a-z-]+$/.test(name)||!/^[\w.-]+\.d\.ts$/.test(ref.file))throw Error('Invalid catalogue entry');
    const content=await read(ref.file);
    if(canHash&&await digest(content)!==ref.dts_sha256)throw Error('Declaration checksum mismatch: '+name);
    types.push([ref.file,"declare module '"+name+"' {\n"+content+"\n}"]);
   }
   result=await run({files:sources,types,modules:new Set(selection.keys()),selected:new Set(selected.keys()),
    provisional,incomplete},signal);
   if(key)cache.set(loader,{key,result});
  }
  cancel(signal);
  for(const issue of result.result)output.push(describe(issue,version));
  if(result.limited)emit('partial','warning','Script API','800 results');
 }catch(error){
  if(signal?.aborted||error.name==='AbortError')throw error;
  emit('partial','warning','Script API',String(error.message||error).slice(0,220));
 }
 return output;
}
globalThis.ScriptDiagnostics=Object.freeze({scan,registrations});
})();
