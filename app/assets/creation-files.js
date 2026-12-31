// Bridge Mobile. GPL-3.0. Validate and preview all writes before committing them.
(() => {
'use strict';
const tr=globalThis.BridgeLocale?.text||(s=>s);
const fail=m=>{throw Error(m)};
function slug(value){
 const text=String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,48);
 // A name written entirely in another script still needs a stable Bedrock ID.
 // Leave all previously valid IDs alone, including names that mix scripts.
 if(text||!/[\p{L}\p{N}]/u.test(value||''))return text;
 return ('id_'+Array.from(value.normalize('NFC')).filter(c=>/[\p{L}\p{N}]/u.test(c))
  .map(c=>c.codePointAt(0).toString(36)).join('_')).slice(0,48);
}
function valid(s){
 return /^[a-z][a-z0-9_]{0,47}$/.test(s)&&!(/^(?:aux|con|nul|prn|com\d|lpt\d|minecraft|__proto__|constructor|prototype)$/.test(s));
}
function root(pr,kind){
 const folder=pr.config.getAvailablePacks()[kind==='BP'?'behaviorPack':'resourcePack'];
 if(typeof folder!=='string'||!folder.startsWith(pr.projectPath+'/'))return null;
 const rel=folder.slice(pr.projectPath.length+1).replace(/\/$/,'');
 if(/[~\\:]/.test(rel)||rel.split('/').some(x=>!x||x.startsWith('.')||['extensions','builds'].includes(x)))return null;
 return rel;
}
function target(pr){const v=String(pr.config.get().targetVersion||'').split('.').map(Number);return v[0]===1&&(v[1]>21||v[1]===21&&v[2]>=130)}
function blockTarget(pr){
 const version=String(pr.config.get().targetVersion||'');
 return !!globalThis.SuperiorBedrock?.blockRules?.(version).visuals&&SuperiorBedrock.compare(version,'1.20.80')>=0;
}
async function read(fs,path,binary=false){
 if(!await fs.fileExists(path))return null;
 const file=await fs.readFile(path);
 if(file.size>(path===cardsName?6:1)*1024*1024)fail(tr('El archivo ')+path+tr(' es demasiado grande para editarlo aquí.'));
 if(binary)return new Uint8Array(await file.arrayBuffer());
 return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await file.arrayBuffer());
}
function sameFile(a,b){
 if(a===b)return true;
 return a instanceof Uint8Array&&b instanceof Uint8Array&&a.length===b.length&&a.every((x,i)=>x===b[i]);
}
const readOp=(fs,op)=>read(fs,op.path,op.before instanceof Uint8Array||op.after instanceof Uint8Array);
async function quick(app,{name,namespace,author,scripts}){
 name=name.trim();author=author.trim();
 if(!name||name.length>50||/[\/\\:*?"<>|~\x00-\x1f#=]/.test(name)||name.endsWith('.')||name.startsWith('.'))fail(tr('Escribe un nombre sencillo, sin símbolos de archivo.'));
 if(!valid(namespace))fail(tr('El prefijo debe comenzar por una letra. Usa letras minúsculas, números o guion bajo.'));
 const win=app.windows.createProject;
 if(win.isVisible||win.state?.isVisible)fail(tr('Cierra primero el formulario de proyecto de Superior Bridge.'));
 const orig=win.state.createOptions;
 const flags=[];
 try{
  win.state.createOptions={...win.getDefaultOptions(),name,namespace,author:author||namespace,
   description:name,targetVersion:'1.26.70',mobileScript:!!scripts,rpAsBpDependency:true};
  for(const f of win.packCreateFiles){flags.push([f,f.isActive]);f.isActive=false}
  if(await win.createProject()===false)fail(tr('Elige otro nombre para el proyecto.'));
  if(app.project.name!==name)fail(tr('Selecciona el proyecto recién creado en Proyectos.'));
 }finally{
  for(const [f,val] of flags)f.isActive=val;
  win.state.createOptions=orig;
 }
}
function output(kind,o){
 if(!valid(o.slug)||!valid(o.namespace))fail(tr('Usa un identificador de hasta 48 caracteres que comience por una letra minúscula. Se admiten números y guion bajo.'));
 if(!o.name.trim()||o.name.length>56||/[\r\n\x00-\x1f#=]/.test(o.name))fail(tr('Escribe un nombre sin saltos de línea, # o =.'));
 const options={...o,id:o.namespace+':'+o.slug};
 if(kind==='script'){
  let code;
  if(!o.flow)code=MobileEvents.build(options);
  else{
   MobileFlowEngine.validate(o.flow);
   const trigger=FlowModel.root(o.flow),first=FlowModel.get(o.flow,trigger.next);
   // Retain byte-for-byte compatibility when reopening a simple beta 4 event.
   if(o.flow.nodes.length===2&&MobileEvents.events.some(x=>x.id===trigger.event)&&MobileEvents.actions.some(x=>x.id===first.type)){
    code=MobileEvents.build({event:trigger.event,action:first.type,amount:first.amount,message:first.message});
   }else code=MobileFlowEngine.build(options);
  }
  return {['BP/scripts/taller_'+o.slug+'.js']:code};
 }
 let raw;
 if(kind==='entity')raw=MobileEntity.build(options);
 else if(kind==='recipe')raw={['BP/recipes/'+o.slug+'.json']:MobileRecipes.build(options)};
 else {
  if(kind!=='item'&&kind!=='block')fail(tr('Elige una plantilla del taller.'));
  const data=BedrockBasics[kind].build(options);
  if(o.art){MobileArt.validate(o,kind);ArtFiles.apply(kind,options,data)}
  raw={['BP/'+kind+'s/'+o.slug+'.json']:data};
  if(kind==='block'&&o.visual?.slab)
   raw['RP/models/blocks/sb_'+o.namespace+'_'+o.slug+'_slab'+(o.visual.slabCopy?'_'+o.visual.slabCopy:'')+'.geo.json']=BedrockBasics.block.slabGeometry(options);
 }
 // Validate the generated document at its declared format before any preview
 // or write. Older cards must still reproduce their original file bytes.
 return Object.fromEntries(Object.entries(raw).map(([key,data])=>{
  if(key.startsWith('BP/')&&globalThis.SuperiorBedrock){
   const issue=SuperiorBedrock.inspect(data).find(x=>x.severity==='error');
   if(issue)fail([key,issue.component,issue.message,issue.solution].join(' · '));
  }
  return [key,JSON.stringify(data,null,2)+'\n'];
 }));
}
function matchesGenerated(kind,options,actual,expected){
 if(actual===expected)return true;
 if(kind!=='script'||!options?.flow||typeof expected!=='string')return false;
 // Beta 11 emitted this exact warning with the former name. Reconstruct
 // that version from generated text without normalizing user-authored JS.
 const warning='\n      console.warn("[Superior Bridge] Nodo " + node + " · " + error);\n';
 return actual===expected.replace(warning,warning.replace('[Superior Bridge]','[Bridge Mobile]'));
}
async function getManifest(pr,key){
 const path=root(pr,key);if(!path)fail(tr('Falta el paquete de ')+(key==='BP'?tr('comportamiento'):tr('recursos'))+tr('. Puedes empezar con un proyecto rápido.'));
 try{return await pr.fileSystem.readJSON(path+'/manifest.json')}catch{fail(tr('Revisa el manifiesto de ')+path+tr(' antes de continuar.'))}
}
function requireStableRotation(bp){
 const min=bp?.header?.min_engine_version;
 const version=Array.isArray(min)?min.join('.'):min;
 if(!/^1\.\d+\.\d+$/.test(version)||SuperiorBedrock.compare(version,'1.26.40')<0)
  fail((globalThis.BlockVisual?.label('16 directions')||'16')+' · '+(globalThis.BlockVisual?.label('Requires')||'≥')+' min_engine_version ≥ 1.26.40');
}
function packControls(m){
 if(m?.format_version!==3||!Array.isArray(m.settings))return [];
 return m.settings.filter(s=>s&&typeof s.name==='string'&&s.type!=='label'&&
   (globalThis.PackRules?.types||['toggle','slider','dropdown','multiselect']).includes(s.type));
}
async function settings(pr){
 return packControls(await getManifest(pr,'BP'));
}
function settingIssues(pr,settings){
 const issues=[];
 function review(o,draft){
  for(const n of MobileFlowEngine.settingNodes(o?.flow)){
   const message=MobileFlowEngine.settingError(n,settings);
   if(message)issues.push({id:n.setting,name:o.name,nodeId:n.id,draft,message});
  }
 }
 for(const row of records(pr))if(row.kind==='script')review(row.options,false);
 for(const row of FlowDrafts.book(pr).list())review(row.o,true);
 return issues;
}
const settingGuards=new WeakMap();
// A card's generated model can be shared by other blocks. It is append-only:
// restoration and undo can change the binding, never delete the shared file.
const slabGuards=new WeakMap();
function undoOps(ops){
 const retained=slabGuards.get(ops)?.path;
 return [...ops].reverse().filter(x=>x.path!==retained).map(x=>({path:x.path,before:x.after,after:x.before}));
}
function slabConflict(path){
 const msg=globalThis.BlockVisual?.label('Model already in use. Keep the original or create a separate copy.')||'Model already in use.';
 throw Object.assign(Error(msg+' · '+path),{slabConflict:path});
}
async function verifySlab(pr,guard){
 const {path,id,prior,dir}=guard,fs=pr.fileSystem;
 if(await read(fs,path)!==prior)fail(tr('Cambió ')+path+tr('. Vuelve a revisar los archivos.'));
 if(prior!==null&&await pr.getFileTab(await fs.getFileHandle(path)))
  fail(tr('Guarda y cierra la pestaña ')+path+tr(' antes de seguir.'));
 // The display inventory is progressive and coalesces repeated identifiers.
 // Recheck the actual destination and aliases on both review and commit.
 if(!await fs.directoryExists(dir))return;
 let count=0;
 async function walk(folder){
  for(const h of await fs.readdir(folder,{withFileTypes:true})){
   const other=folder+'/'+h.name;
   if(++count%48===0)await new Promise(resolve=>setTimeout(resolve,0));
   if(h.kind==='directory'){await walk(other);continue}
   if(other===path||!/\.jsonc?$/i.test(h.name))continue;
   if(other.toLowerCase()===path.toLowerCase())slabConflict(other);
   const file=await h.getFile();
   if(file.size>16*1024*1024)fail(tr('El archivo ')+other+tr(' es demasiado grande para editarlo aquí.'));
   const text=await file.text();
   if(!text.includes(id)&&!text.includes('\\u'))continue;
   let data;
   try{data=JSON.parse(text)}catch{
    const parsed=(await import('./quality-core.js')).parse(text);
    if(parsed.errors.length)slabConflict(other);
    data=parsed.doc;
   }
   const models=data?.['minecraft:geometry'];
   if(Object.prototype.hasOwnProperty.call(data||{},id)||Array.isArray(models)&&models.some(g=>g?.description?.identifier===id))
    slabConflict(other);
  }
 }
 await walk(dir);
}

function validateBindings(pr,m,flow){
 const rules=globalThis.PackRules;
 const settings=packControls(m);
 MobileFlowEngine.validateSettings(flow,settings);
 const error=rules.validate(m.settings,{pack:'BP',format:m.format_version,version:pr.config.get().targetVersion})
  .find(issue=>issue.level==='error');
 if(error)fail(error.field+' · '+error.message);
 const server=m.dependencies?.find(d=>d?.module_name==='@minecraft/server')?.version;
 if(FlowModel.root(flow).event==='packSettingChange'&&!rules.script.change.includes(server))
  fail(tr('Para detectar cambios necesitas las API beta y @minecraft/server ')+rules.script.change.join(' / ')+tr('. Cambia el inicio o configura el manifiesto manualmente.'));
}
async function entryPoint(pr,m=undefined){
 m??=await getManifest(pr,'BP');
 if(!Array.isArray(m?.modules)||!m.modules.every(x=>x?.type)||m.dependencies!==undefined&&!Array.isArray(m.dependencies))fail(tr('Comprueba los módulos y dependencias en Revisar.'));
 const module=m.modules.find(x=>x.type==='script');
 if(!module&&[2,3].includes(m.format_version)&&m.modules.some(x=>x.type==='data')&&!m.modules.some(x=>x.type==='javascript')&&
    pr.config.get().targetVersion==='1.26.70'&&!m.dependencies?.some(x=>x?.module_name)){
  if(await pr.fileSystem.fileExists(root(pr,'BP')+'/scripts/main.js'))fail(tr('Ya hay un archivo principal. Vincúlalo en el manifiesto antes de crear eventos.'));
  return null;
 }
 const supported=globalThis.PackRules?.script?.read||['2.12.0'];
 if(!module||!m.dependencies?.some(d=>d?.module_name==='@minecraft/server'&&supported.includes(d.version)))fail(tr('Elige un proyecto con Script API estable 2.12.0. Puedes crear uno en Inicio rápido.'));
 if(!/^scripts\/[a-z0-9_-]+\.js$/i.test(module.entry))fail(tr('El archivo inicial debe estar directamente en scripts y terminar en .js.'));
 return root(pr,'BP')+'/'+module.entry;
}
// Only project materials registered with the workshop have predictable paths.
// External packs can supply other IDs. Flag these for review without rewriting them.
async function references(pr,flow,inventory){
 const used=new Set(flow.nodes.filter(n=>n.type==='call').map(n=>n.key));
 const nodes=[...flow.nodes,...(flow.functions||[]).filter(f=>used.has(f.id)).flatMap(f=>f.steps)];
 const needed=nodes.filter(n=>['item','block','give'].includes(n.type));
 const custom=new Map(records(pr).filter(r=>['item','block'].includes(r.kind))
  .map(r=>[r.options.namespace+':'+r.options.slug,r]));
 const unknown=new Set(),checked=new Set();
 for(const n of needed){
  const id=n.value;
  if(id.startsWith('minecraft:')){
   const group=n.type==='block'?'blocks':'items';
   if(inventory?.groups?.[group]&&!inventory.groups[group].includes(id))unknown.add(id);
   continue;
  }
  const saved=custom.get(id);
  if(!saved){unknown.add(id);continue}
  if(n.type==='block'&&saved.kind!=='block')fail('«'+saved.options.name+tr('» es un objeto. Elige un bloque para esa condición.'));
  if(checked.has(id))continue;
  const file=root(pr,'BP')+'/'+saved.kind+'s/'+saved.options.slug+'.json';
  let doc;
  try{doc=await pr.fileSystem.readJSON(file)}catch{}
  if(doc?.['minecraft:'+saved.kind]?.description?.identifier!==id)fail(tr('No encuentro «')+saved.options.name+tr('» en el proyecto. Cambia la selección en el evento o restaura su archivo.'));
  checked.add(id);
 }
 return [...unknown];
}
async function plan(pr,kind,o,old,inventory){
 if(!target(pr)&&!(kind==='block'&&blockTarget(pr)))fail(tr('Se necesita un proyecto con objetivo 1.21.130 o posterior. Elige Inicio rápido para crear uno compatible.'));
 const fs=pr.fileSystem, paths={BP:root(pr,'BP'),RP:root(pr,'RP')};
 const bp=await getManifest(pr,'BP');
 const sound=kind==='block'&&(o.visual?.sound||old?.visual?.sound);
 if(kind==='entity'||o.art||old?.art||sound||kind==='block'&&o.visual?.slab)await getManifest(pr,'RP');
 if(kind==='block'&&o.visual?.orientation===16&&old?.visual?.orientation!==16)
  requireStableRotation(bp);
 if(kind==='block'&&o.format_version&&globalThis.SuperiorBedrock?.compare&&SuperiorBedrock.compare(o.format_version,pr.config.get().targetVersion)>0)
  fail(tr('Objetivo ')+pr.config.get().targetVersion+' · format_version '+o.format_version);
 if(kind==='recipe')await MobileRecipes.validateProject(pr,o);
 if(old&&(old.slug!==o.slug||old.namespace!==o.namespace))fail(tr('El ID se conserva al editar una creación.'));
 const next=output(kind,o), prior=old?output(kind,old):{};
 const unverified=kind==='script'&&o.flow?await references(pr,o.flow,inventory):[];
 const ops=[];
 const resolve=path=>path.replace(/^(BP|RP)\//,(_,k)=>paths[k]+'/');
 const id=o.namespace+':'+o.slug;
 const mainPath=resolve(Object.keys(next)[0]);
 if(kind==='block'&&o.visual?.orientation===16&&old?.visual?.orientation!==16)
  settingGuards.set(ops,JSON.stringify(bp));
 if(!old&&kind!=='script'){
  for(const group of kind==='entity'?['entities']:kind==='recipe'?['recipes']:['items','blocks']){
   const dir=paths.BP+'/'+group;
   if(!await fs.directoryExists(dir))continue;
   for(const f of await fs.readFilesFromDir(dir)){
    if(!/\.json$/i.test(f.name))continue;
    let obj;
    try{obj=await fs.readJSON(f.path)}catch{continue}
    for(const key of kind==='recipe'?Object.keys(obj||{}).filter(k=>k.startsWith('minecraft:recipe_')):['minecraft:block','minecraft:item','minecraft:entity']){
     if(obj?.[key]?.description?.identifier===id)fail(tr('El ID ')+id+tr(' ya aparece en ')+f.path+tr('. Cambia el nombre o el ID.'));
    }
   }
  }
 }
 for(const key of new Set([...Object.keys(next),...Object.keys(prior)])){
  const path=resolve(key), before=await read(fs,path);
  let after=next[key]??null;
  const expected=prior[key]??null;
  if(kind==='block'&&key.startsWith('RP/')){
   // An exported model may be referenced by another block. Never remove or
   // replace its bytes on a card edit. A previous identical copy can be reused.
   if(after===null)continue;
   if(before!==null&&before!==after)slabConflict(path);
   slabGuards.set(ops,{path,id:BedrockBasics.block.slabId(id,o.visual.slabCopy),prior:before,dir:paths.RP+'/models/blocks'});
   if(before===after)continue;
  }
  if(kind==='block'&&old&&before!==expected&&before&&expected&&after){
   // Custom parameters and permutation components live in the source file.
   // Read only the card's own delta and keep the actual bytes for undo.
   const merged=(await import('./custom-guide.js')).mergeCard(path,before,expected,after);
   if(merged===null)fail(tr('El archivo ')+path+tr(' cambió fuera del asistente. Se conserva intacto. Crea una copia con otro nombre.'));
   if(merged!==before)ops.push({path,before,after:merged});
   continue;
  }
  if(!matchesGenerated(kind,old,before,expected)){
   if(!old)fail(tr('Ya existe ')+path+tr('. Cambia el nombre o el ID para conservarlo.'));
   fail(tr('El archivo ')+path+tr(' cambió fuera del asistente. Se conserva intacto. Crea una copia con otro nombre.'));
  }
  // Leave legacy bytes alone on layout-only edits. Keep the exact file
  // contents as the precondition for writes and as the rollback value.
  if(expected!==after)ops.push({path,before,after});
 }
 if((kind==='block'||kind==='item')&&(o.art||old?.art))await ArtFiles.plan({pr,kind,o,old,ops,paths,read});
 if(sound)await ArtFiles.sound({pr,o,old,ops,paths,read});
 if(kind==='entity'){
  const path=paths.RP+'/texts/en_US.lang';
  const before=await read(fs,path);
  let after=before||'';
  for(const [key,prefix] of [['entity.'+id+'.name=',''],['item.spawn_egg.entity.'+id+'.name=','Generar ']]){
   const lines=after.split('\n');
   const i=lines.findIndex(line=>line.trimStart().startsWith(key));
   if(i>=0){
    if(!old||lines[i].replace(/\r$/,'')!==key+prefix+old.name)fail(tr('Ya hay una traducción personalizada en ')+path+tr('. Se conserva intacta.'));
    lines[i]=key+prefix+o.name+(lines[i].endsWith('\r')?'\r':'');after=lines.join('\n');
   }else after+=(after&&!after.endsWith('\n')?'\n':'')+key+prefix+o.name+'\n';
  }
  if(before!==after)ops.push({path,before,after});
 }
 if(kind==='script'){
  const entry=await entryPoint(pr,bp);
  if(o.flow&&MobileFlowEngine.settingNodes(o.flow).length){
   validateBindings(pr,bp,o.flow);
   // Settings may be edited manually while the review screen is open.
   settingGuards.set(ops,JSON.stringify(bp));
  }
  const path=entry||paths.BP+'/scripts/main.js';
  if(path===mainPath)fail(tr('Elige otro nombre. Ese archivo ya inicia el proyecto.'));
  const before=await read(fs,path);
  if(before===null&&entry)fail(tr('No se encontró ')+path+tr('. Comprueba la ruta en Revisar.'));
  const line='import "./taller_'+o.slug+'.js";';
  if(!entry){
   const manifest=paths.BP+'/manifest.json',raw=await read(fs,manifest);
   let m;
   const bom=raw.startsWith('\uFEFF')?'\uFEFF':'';
   try{
    const parse=globalThis.PackSettings?.parse||JSON.parse;
    m=parse(raw.slice(bom.length));
   }catch{fail(tr('El manifiesto incluye comentarios o sintaxis especial. Configura el módulo de script manualmente para conservarlos.'))}
   m.modules.push({type:'script',language:'javascript',uuid:crypto.randomUUID(),entry:'scripts/main.js',version:m.format_version===3?'1.0.0':[1,0,0]});
   m.dependencies??=[];m.dependencies.push({module_name:'@minecraft/server',version:'2.12.0'});
   ops.push({path,before:null,after:line+'\n'},{path:manifest,before:raw,after:bom+JSON.stringify(m,null,2)+'\n'});
  }else if(!before.split(/\r?\n/).some(s=>s.trim()===line))ops.push({path,before,after:before+(before&&!before.endsWith('\n')?'\n':'')+line+'\n'});
 }
 if(!ops.length&&!(kind==='script'&&o.flow&&old&&JSON.stringify(old)!==JSON.stringify(o)))fail(tr('No hay cambios pendientes.'));
 await verify(pr,ops);
 return {ops,mainPath,id,unverified,activate:ops.some(x=>x.path.endsWith('/manifest.json'))};
}
async function verify(pr,ops){
 if(slabGuards.has(ops))await verifySlab(pr,slabGuards.get(ops));
 if(settingGuards.has(ops)){
  const path=root(pr,'BP')+'/manifest.json';
  if(await pr.getFileTab(await pr.fileSystem.getFileHandle(path)))fail(tr('Guarda y cierra la pestaña ')+path+tr(' antes de seguir.'));
  if(JSON.stringify(await getManifest(pr,'BP'))!==settingGuards.get(ops))fail(tr('Cambió ')+path+tr('. Vuelve a revisar los archivos.'));
 }
 for(const op of ops){
  if(op.before!==null&&await pr.getFileTab(await pr.fileSystem.getFileHandle(op.path)))fail(tr('Guarda y cierra la pestaña ')+op.path+tr(' antes de seguir.'));
  if(!sameFile(await readOp(pr.fileSystem,op),op.before))fail(tr('Cambió ')+op.path+tr('. Vuelve a revisar los archivos.'));
 }
}
async function commit(pr,ops){
 const fs=pr.fileSystem;
 await verify(pr,ops);
 if(!ops.length)return '';
 const touched=[];
 try{
  for(const op of ops){
   if(!sameFile(await readOp(fs,op),op.before))fail(tr('El archivo cambió durante el guardado.'));
   touched.push(op);
   if(op.after===null)await fs.unlink(op.path);else await fs.writeFile(op.path,op.after);
   if(!sameFile(await readOp(fs,op),op.after))fail(tr('No se pudo comprobar ')+op.path);
  }
 }catch(e){
  let failed=[];
  for(const op of touched.reverse()){
   try{if(op.before===null)await fs.unlink(op.path);else await fs.writeFile(op.path,op.before);
    if(!sameFile(await readOp(fs,op),op.before))failed.push(op.path)
   }catch{failed.push(op.path)}
  }
  if(failed.length)fail(tr('Revisa estos archivos, no se pudieron restaurar todos. ')+failed.join(', '));
  fail(tr('No se guardó la creación. Comprueba el espacio disponible.'));
 }
 try{
  await pr.updateFiles(ops.filter(o=>o.after!==null).map(o=>pr.absolutePath(o.path)));
  pr.app.packExplorer.refresh();
 }catch{return tr('Se guardó. Si no aparece, vuelve a abrir el proyecto.')}
 return '';
}
const key=pr=>'workshop.v3.'+pr.name+'.'+(pr.bpUuid||'local');
function records(pr){
 try{
  const a=JSON.parse(localStorage.getItem(key(pr)));
  return Array.isArray(a)?a.filter(r=>r?.options&&typeof r.options.name==='string'&&valid(r.options.slug)&&valid(r.options.namespace)).slice(0,100):[];
 }catch{return []}
}
function remember(pr,kind,options){
 const rows=records(pr).filter(x=>x.kind!==kind||x.options.slug!==options.slug||x.options.namespace!==options.namespace);
 localStorage.setItem(key(pr),JSON.stringify([{kind,options},...rows].slice(0,100)));
}
function restore(pr,rows){localStorage.setItem(key(pr),JSON.stringify(rows))}
// The mobile backup stores only editable cards. Never run code from a card or
// let an imported card change a pack file. Existing projects keep their local edits.
const cardsName='bridge-mobile-cards.json';
function backupCards(pr){
 const rows=records(pr);
 if(!rows.length&&localStorage.getItem(key(pr))===null)return null;
 return {format:'bridge-mobile/1',rows};
}
async function recover(pr,freshImport=false){
 if(!root(pr,'BP'))return 0;
 // The importer rejects duplicate names. A key left after deleting a previous
 // installation of this project must not hide cards in a newly opened backup.
 if(!freshImport&&localStorage.getItem(key(pr))!==null)return 0;
 const data=await read(pr.fileSystem,cardsName);
 if(!data)return 0;
 const saved=JSON.parse(data);
 if(saved?.format!=='bridge-mobile/1'||!Array.isArray(saved.rows))return 0;
 const rows=[];
 for(const r of saved.rows.slice(0,100)){
  try{
   const {kind,options:o}=r;
   if(!['entity','block','item','script','recipe'].includes(kind)||typeof o?.name!=='string'||
     typeof o.slug!=='string'||typeof o.namespace!=='string'||!valid(o.slug)||!valid(o.namespace))continue;
   if(o.art&&(typeof o.art!=='string'||!['item','block'].includes(kind)))continue;
   if(kind==='recipe'&&(!Array.isArray(o.grid)||o.grid.length!==9))continue;
   if(kind==='entity'&&o.designer===1){
    // Rebuild this lightweight link from actual pack files. Card data is never a write target.
    const id=o.namespace+':'+o.slug;
    if(!ScriptFiles.valid(o.path)||!/^BP\/entities\/.+\.jsonc?$/i.test(o.path))continue;
    const file=await pr.fileSystem.readJSON(root(pr,'BP')+o.path.slice(2));
    if(file?.['minecraft:entity']?.description?.identifier===id)rows.push({kind,options:{designer:1,name:o.name.slice(0,80),slug:o.slug,namespace:o.namespace,path:o.path}});
    continue;
   }
   if(JSON.stringify(o).length>(kind==='script'||kind==='block'?60000:8000))continue;
   const [path,expected]=Object.entries(output(kind,o))[0];
   const actual=await read(pr.fileSystem,path.replace(/^BP\//,root(pr,'BP')+'/'));
   if(!matchesGenerated(kind,o,actual,expected)){
    if(kind!=='block'||!actual||(await import('./custom-guide.js')).mergeCard(path,actual,expected,expected)===null)continue;
   }
   rows.push({kind,options:o});
  }catch{/* One incompatible card must not prevent the rest from reopening. */}
 }
 restore(pr,rows);
 return rows.length;
}
async function matchesCard(path,text,o){
 try{
  const expected=Object.values(output('block',o))[0];
  return expected===text||(await import('./custom-guide.js')).mergeCard(path,text,expected,expected)!==null;
 }catch{return false}
}
function guardManifest(ops,bp){settingGuards.set(ops,JSON.stringify(bp))}
globalThis.CreationFiles={read,undoOps,guardManifest,matchesCard,requireStableRotation,backupCards,cardsName,recover,target,blockTarget,root,slug,valid,quick,restore,entryPoint,settings,settingIssues,plan,commit,records,remember};
})();
