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
 dynamic:[
  ['Dynamic import needs review','Revisa la importación dinámica'],
  ['The imported file is chosen while the add-on runs.','El archivo se elige durante la ejecución.'],
  ['Checking the entry alone cannot confirm this path.','La entrada por sí sola no confirma esta ruta.'],
  ['Check each possible destination and the exact file names in the pack.','Revisa cada destino y el nombre exacto del archivo en el paquete.']],
 startup:[
  ['Script stops during startup','El script se detiene al iniciar'],
  ['A module loaded by the entry throws an error.','Un módulo cargado desde la entrada lanza un error.'],
  ['Other modules and component registrations may not start.','Otros módulos y registros de componentes podrían no iniciarse.'],
  ['Open this file and check why it stops before the pack loads.','Abre este archivo y revisa por qué se detiene antes de cargar el paquete.']],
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
const languages=['pt','fr','de','ru','zh','zh-TW','ja','ko','nl'];
const hints=new Map([
 [pairs.dynamic[0][0],['Verifique a importação dinâmica','Vérifier l’import dynamique','Dynamischen Import prüfen','Проверьте динамический импорт','检查动态导入','檢查動態匯入','動的インポートを確認','동적 가져오기 확인','Dynamische import controleren']],
 [pairs.dynamic[1][0],['A escolha do arquivo ocorre em execução.','Le fichier est choisi à l’exécution.','Die Datei wird zur Laufzeit ausgewählt.','Файл выбирается во время работы.','文件在运行时选择。','檔案在執行時選取。','実行時にファイルが選択されます。','실행 중에 파일이 선택됩니다.','Het bestand wordt tijdens de uitvoering gekozen.']],
 [pairs.dynamic[2][0],['A entrada não confirma esse caminho.','L’entrée ne confirme pas ce chemin.','Der Einstieg bestätigt diesen Pfad nicht.','По точке входа нельзя проверить этот путь.','无法仅通过入口验证路径。','無法僅從進入點確認路徑。','入口だけではパスを確認できません。','진입점만으로 경로를 확인할 수 없습니다.','Het startpunt bevestigt dit pad niet.']],
 [pairs.dynamic[3][0],['Confira os caminhos e nomes no pacote.','Vérifiez les chemins et les noms dans le pack.','Pfade und Namen im Paket prüfen.','Сверьте пути и имена в пакете.','请核对包中的路径和名称。','請核對套件內的路徑和名稱。','パック内のパスと名前を確認してください。','팩의 경로와 이름을 확인하세요.','Controleer paden en namen in het pakket.']],
 [pairs.startup[0][0],['O script para ao iniciar','Le script s’arrête au démarrage','Skript stoppt beim Start','Скрипт прерывается при запуске','脚本启动时停止','腳本啟動時中止','起動時にスクリプトが停止','시작 시 스크립트 중지','Script stopt bij opstarten']],
 [pairs.startup[1][0],['Um módulo carregado gera um erro.','Un module chargé lève une erreur.','Ein geladenes Modul löst einen Fehler aus.','Загруженный модуль выдаёт ошибку.','已加载的模块抛出错误。','載入的模組發生錯誤。','読み込んだモジュールでエラーが発生します。','로드한 모듈에서 오류가 발생합니다.','Een geladen module geeft een fout.']],
 [pairs.startup[2][0],['Outros módulos e registros podem falhar.','D’autres modules et enregistrements peuvent échouer.','Weitere Module und Registrierungen können ausfallen.','Другие модули и регистрация могут не сработать.','后续模块和注册可能失败。','後續模組和註冊可能失敗。','後続のモジュールや登録が失敗する可能性があります。','다른 모듈과 등록이 실패할 수 있습니다.','Andere modules en registraties kunnen mislukken.']],
 [pairs.startup[3][0],['Abra o arquivo e verifique por que ele para.','Ouvrez le fichier et vérifiez la cause de l’arrêt.','Datei öffnen und Abbruchursache prüfen.','Откройте файл и проверьте причину остановки.','打开文件并检查停止的原因。','開啟檔案並檢查中止的原因。','ファイルを開いて停止の原因を確認してください。','파일을 열어 중지 원인을 확인하세요.','Open het bestand en controleer waarom het stopt.']],
 ['Outside the entry path',['Fora da entrada','Hors du chemin de démarrage','Nicht vom Einstieg erreichbar','Вне пути запуска','入口无法访问','進入點無法到達','入口から未参照','진입점에서 참조 안 함','Buiten het startpad']],
 ['Conditional path',['Caminho condicional','Chemin conditionnel','Bedingter Pfad','Условная ветвь','条件路径','條件路徑','条件分岐','조건부 경로','Voorwaardelijk pad']],
 ['Check when called',['Verifique ao chamar','Vérifier à l’appel','Beim Aufruf prüfen','Проверить при вызове','调用时检查','呼叫時檢查','呼び出し時に確認','호출 시 확인','Controleer bij aanroep']],
 ['Startup',['Inicialização','Démarrage','Start','Запуск','启动','啟動','起動','시작','Opstarten']]
]);
function text([en,es]){
 const locale=globalThis.BridgeLocale;
 const tr=locale?.text?.(es);
 return locale?.code==='es'?es:tr&&tr!==es?tr:hints.get(en)?.[languages.indexOf(locale?.code)]||en;
}
function describe(item,version){
 const {path,kind,severity,component,details='',alternate,line,column,tsCode}=item;
 const [message,cause,consequence,hint]=pairs[kind].map(text);
 const migration=alternate?.endsWith('startup')||alternate?.endsWith('worldLoad');
 let solution=hint;
 if(alternate)solution=text(['Check','Comprueba'])+' '+alternate+'. '+(alternate.endsWith('startup')?
  text(['Defer access to world state until worldLoad.','Pospón el acceso al estado del mundo hasta worldLoad.']):hint);
 const phase=item.phase||'manifest',partial=['dynamic','partial','unavailable','provisional'].includes(kind);
 const scope=phase==='unreachable'?text(['Outside the entry path','Fuera de la ruta de entrada']):
  phase==='conditional'?text(['Conditional path','Ruta condicional']):
  phase==='runtime'?text(['Check when called','Revisa al llamar']):
  phase==='startup'&&item.blocked?text(['Startup','Inicio']):'';
 return {path,code:'script.'+kind+(tsCode?'.'+tsCode:''),severity,line:line||1,column:column||1,component,
  phase,blocked:item.blocked??severity==='error',partial,
  ...(version?{version:'@minecraft/server '+(Array.isArray(version)?version.join('.'):version)}:{}),
  message:message+(component?' · '+component:'')+(scope?' · '+scope:''),cause,consequence,solution,details,
  url:migration?startup:['event','member','deprecated','signature','type','export'].includes(kind)?api:versions};
}
function cancel(signal){
 if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
}
async function digest(s){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
 return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
function bounded(task,signal){
 cancel(signal);
 return new Promise((resolve,reject)=>{
  const abort=()=>end(reject,new DOMException('Cancelled','AbortError'));
  const timer=setTimeout(()=>end(reject,Error('Script types unavailable')),20000);
  function end(done,v){
   clearTimeout(timer);
   signal?.removeEventListener('abort',abort);
   done(v);
  }
  signal?.addEventListener('abort',abort,{once:true});
  Promise.resolve(task).then(v=>end(resolve,v),e=>end(reject,e));
 });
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
async function registrations({files,entries=[],signal,compiled=false,context='',server='',root=''}){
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
   key=JSON.stringify([compiled,root,server,context,entries,names,hashes]);
   cancel(signal);
   if(indexes.has(key))return indexes.get(key);
  }
  const result=await run({task:'registrations',files:sources,entries,compiled,server,root},signal);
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
async function scan({files,manifest,root='BP',signal,target='',compiled=false,loader=ScriptIndex.data()}){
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
    (!files.has(key)&&(compiled||!files.has(ts))))emit('entry','error',entry||'entry');
  else entries.add(files.has(key)?key:ts);
 }
 let bytes=0,incomplete=false;
 for(const [name,source] of files){
  if(typeof name!=='string'||!name.startsWith(root+'/')||!/\.[jt]s$/i.test(name)||name.endsWith('.d.ts'))continue;
  const relative=name.slice(root.length+1);
  if(!entries.has(name)&&(/^(?:commands|components|scripts\/molang|node_modules)\//.test(relative)||
     !entries.size&&!relative.startsWith('scripts/')))continue;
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
 let sent=false;
 const input={files:sources,root,entries:[...entries],compiled,incomplete};
 try{
  if(loader===undefined&&ScriptIndex.catalog)loader=await bounded(ScriptIndex.catalog(),signal);
  if(!loader)throw Error('Script API data loader unavailable');
  await bounded(loader.fired,signal);
  const read=name=>bounded(Promise.resolve(loader.readFile(folder+name)).then(blob=>blob.text()),signal);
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
   key=JSON.stringify([root,target,compiled,manifest,hashes,[...selection.keys()],[...selected.values()].map(r=>r.dts_sha256),provisional,incomplete]);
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
   sent=true;
   result=await run({...input,types,modules:new Set(selection.keys()),selected:new Set(selected.keys()),
    provisional},signal);
   if(key)cache.set(loader,{key,result});
  }
  cancel(signal);
  const versions=[...selection.values()].map(({name,requested})=>name+' '+requested).join(' · ');
  for(const issue of result.result){
   const row=describe(issue,version);
   if(versions)row.version=versions;
   output.push(row);
  }
  if(result.limited)emit('partial','warning','Script API','800 results');
 }catch(error){
  if(signal?.aborted||error.name==='AbortError')throw error;
  emit('partial','warning','Script API',String(error.message||error).slice(0,220));
  // A bad catalog must not suppress definite syntax and path failures.
  if(!sent&&sources.size){
   try{
    const modules=new Set(ScriptIndex.select(dependencies,[]).keys());
    const result=await run({...input,types:[],modules,selected:modules,provisional:true,syntaxOnly:true},signal);
    cancel(signal);
    for(const issue of result.result)output.push(describe(issue,version));
   }catch(failure){if(signal?.aborted||failure.name==='AbortError')throw failure}
  }
 }
 return output;
}
globalThis.ScriptDiagnostics=Object.freeze({scan,registrations});
})();
