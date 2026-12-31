// Superior Bridge · IMe and Hirxs · GPL-3.0
// Block cards describe only the fields the workshop owns. A registration
// preview is a read-only operation. Only the shared file journal may commit it.
import {parse,plan as patch} from './quality-core.js';
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const kind='minecraft:block';
function compatible(actual,expected){
 if(expected===actual)return true;
 if(Array.isArray(expected))return Array.isArray(actual)&&actual.length>=expected.length&&expected.every((v,i)=>compatible(actual[i],v));
 return object(actual)&&object(expected)&&Object.keys(expected).every(k=>own(actual,k)&&compatible(actual[k],expected[k]));
}
// Check expression and binding sites only. A rotation link removed together
// with its orientation no longer counts as a use in the final document.
function checkRemoval(path,body,id){
 const geometry='minecraft:geometry',link='n_way_visual_rotation';
 const used=where=>{throw Error(BlockVisual.label('Uses this state')+' · '+id+' · '+path+' · '+where)};
 function expression(value,where){
  if(typeof value!=='string')return;
  if(value.length>8192)throw Error(BlockVisual.label('Check settings')+' · '+path+' · '+where+' · MoLang');
  const refs=SuperiorBedrock.blockStateReferences(value.replace(/\b(q|query)\.(?:has_)?block_(?:state|property)\b/gi,'$1.block_state'));
  if(!refs)throw Error(BlockVisual.label('Check settings')+' · '+path+' · '+where+' · MoLang');
  if(refs.includes(id))used(where);
 }
 function components(c,where){
  const g=c?.[geometry],base=where+'.'+geometry;
  for(const axis of ['x','y','z'])if(g?.[link]?.[axis]===id)used(base+'.'+link+'.'+axis);
  for(const [name,sites] of [[base+'.bone_visibility',g?.bone_visibility],
    [where+'.minecraft:bone_visibility',c?.['minecraft:bone_visibility']]]){
   if(object(sites))for(const [bone,value] of Object.entries(sites))expression(value,name+'.'+bone);
  }
  for(const [name,component] of Object.entries(c||{})){
   if(name.startsWith('minecraft:'))expression(component?.condition,where+'.'+name+'.condition');
  }
 }
 components(body.components,'components');
 for(const [i,p] of (body.permutations||[]).entries()){
  const where='permutations['+i+']';
  expression(p?.condition,where+'.condition');
  components(p?.components,where+'.components');
 }
}
// Validate what would actually be written, including hand-authored fields
// omitted from a card. No-op reads remain available for older projects.
export function mergeCard(path,text,before,after,options){
 const merged=mergeText(path,text,before,after,options);
 if(!merged)return null;
 const {result,block,remaining}=merged;
 if(result===text)return text;
 const traits=remaining.description?.traits;
 for(const [name,trait] of Object.entries(block.description?.traits||{})){
  if(!['minecraft:placement_position','minecraft:placement_direction'].includes(name))continue;
  if(!Array.isArray(trait?.enabled_states))return null;
  for(const id of trait.enabled_states){
   if(!traits?.[name]?.enabled_states?.includes(id))checkRemoval(path,remaining,id);
  }
 }
 const count=BedrockBasics.block.combinations(remaining.description);
 if(!(count<=65536))throw Error(BlockVisual.label('Check settings')+' · '+path+' · '+
  BlockVisual.label('States')+' · '+(Number.isFinite(count)?count:'?')+' / 65536');
 return result;
}
// Reopen a workshop block enhanced in code, retaining the original JSONC.
// Only apply edits whose old managed value can still be verified. In particular
// never delete a nonempty hand-written component when the card contains {}.
function mergeText(path,text,before,after,{external=false}={}){
 try{
  const ast=parse(text),block=ast.doc?.[kind],base=JSON.parse(before),next=JSON.parse(after);
  if(ast.errors.length||!block||!compatible(ast.doc,base))return null;
  const scopes=[block.components,...(block.permutations||[]).map(x=>x.components)];
  if(!external&&!block.description?.traits&&!scopes.some(o=>Object.keys(o||{}).some(k=>k==='minecraft:custom_components'||BedrockBasics.block.customId(k))))return null;
  const edits=[],span=keys=>ast.spans.get(JSON.stringify(keys));
  const line=text.includes('\r\n')?'\r\n':'\n',indent=/\n([ \t]+)"/.exec(text)?.[1]||'  ';
  function edit(start,end,after){
   if(ast.comments.some(([a,b])=>a<end&&b>start))throw Error('comment');
   edits.push({path,edit:{start,end,old:text.slice(start,end),after}});
  }
  function change(keys,actual,old,value){
   if(equal(old,value)||equal(actual,value))return;
   const loc=span(keys);
   if(Array.isArray(actual)&&Array.isArray(old)&&Array.isArray(value)&&value.length>=old.length){
    // Edit the known entries in place. Keep hand-authored trailing rules,
    // spacing and comments, even if a new rule must be inserted before them.
    old.forEach((item,i)=>change([...keys,i],actual[i],item,value[i]));
    if(value.length>old.length){
     const at=old.length?span([...keys,old.length-1]).end:loc.start+1;
     const separator=text.includes('\n')?line+indent.repeat(keys.length+1):' ';
     edit(at,at,(old.length?',':'')+separator+value.slice(old.length).map(x=>JSON.stringify(x)).join(','+separator)+(old.length===0&&actual.length?',':''));
    }
   }else if(object(actual)&&object(old)&&object(value)){
    const add=[];
    for(const k of new Set([...Object.keys(old),...Object.keys(value)])){
     if(!own(old,k)){
      if(!own(actual,k))add.push(JSON.stringify(k)+': '+JSON.stringify(value[k]));
      else if(!compatible(actual[k],value[k]))throw Error('collision');
     }else if(!own(value,k)){
      if(!equal(actual[k],old[k]))throw Error('preserve');
      const child=span([...keys,k]),prefix=text.slice(loc.start+1,child.start),name=JSON.stringify(k);
      const key=prefix.lastIndexOf(name);
      if(key<0||!/^\s*:\s*$/.test(prefix.slice(key+name.length)))throw Error('key');
      let start=loc.start+1+key,end=child.end;
      const comma=text.slice(end,loc.end-1).match(/^\s*,/);
      if(comma)end+=comma[0].length;
      else if(Object.keys(actual).length>1){
       const prev=text.slice(0,start).match(/,\s*$/);
       if(!prev)throw Error('separator');
       start-=prev[0].length;
      }
      edit(start,end,'');
     }else change([...keys,k],actual[k],old[k],value[k]);
    }
    if(add.length){
     const keysInFile=Object.keys(actual),last=keysInFile.length?Math.max(...keysInFile.map(k=>span([...keys,k]).end)):loc.start+1;
     const spacing=text.includes('\n')?line+indent.repeat(keys.length+1):' ';
     edit(last,last,(keysInFile.length?',':'')+spacing+add.join(','+spacing));
    }
   }else{
    if(!equal(actual,old))throw Error('changed');
    edit(loc.start,loc.end,JSON.stringify(value));
   }
  }
  change([],ast.doc,base,next);
  if(!edits.length)return {result:text};
  const result=patch(new Map([[path,text]]),edits)[0].text;
  const check=parse(result);
  if(check.errors.length||!compatible(check.doc,next))return null;
  return {result,block,remaining:check.doc[kind]};
 }catch{return null}
}

const t=(en,es)=>globalThis.SuperiorBedrock?.translate?.(en,es)??(globalThis.BridgeLocale?.code==='es'?es:en);
const tr=es=>globalThis.BridgeLocale?.text?.(es)??es;
const manual=()=>t('Review the code first. It is not safe to add a registration automatically.','Revisa el código primero. No es seguro añadir un registro automáticamente.');
const stop=(message=manual(),path='')=>{throw Object.assign(Error(message),{guided:true,path})};
const changed=()=>stop(tr('Los archivos cambiaron. Vuelve a revisar.'));
const api='@minecraft/server';
const events=['onPlace','onPlayerInteract'];
const version=v=>Array.isArray(v)?v.join('.'):v;
const atLeast=(v,low)=>typeof v==='string'&&/^1\.\d+\.\d+$/.test(v)&&SuperiorBedrock.compare(v,low)>=0;
const codePath=p=>/\.[jt]s$/i.test(p);
const identity=(p,pack)=>p.startsWith(pack+'/')&&(codePath(p)||p===pack+'/manifest.json');
const allowed=id=>BedrockBasics.block.customId(id)&&!/^(?:dash|bridge|bridge-core):/.test(id);
function relative(main,file){
 const from=ScriptFiles.parent(main).split('/'),to=file.replace(/\.ts$/,'.js').split('/');
 while(from.length&&from[0]===to[0]){from.shift();to.shift()}
 return (from.length?'../'.repeat(from.length):'./')+to.join('/');
}
function moduleFile(files,path){
 const ts=path.slice(0,-3)+'.ts';
 if(files.has(path)&&files.has(ts))stop(manual(),path);
 return files.has(ts)?ts:path;
}
function request(pr,scan,issue){
 const pack=scan.packs.find(p=>p.pack===issue.pack),id=issue.customId;
 if(!pack||!allowed(id)||!ScriptFiles.valid(pack.pack)||pack.compiled||issue.compiled||issue.legacy||
    pack.broken||pack.incomplete||pack.invalidEntry||pack.dash&&(pack.extensionUnknown||pack.extensions?.has(id)))stop();
 const format=version(issue.format),target=version(pr.config.get().targetVersion),minimum=version(pack.manifest.header?.min_engine_version);
 const limit=SuperiorBedrock.contract.customV2;
 if(![format,target,minimum].every(v=>atLeast(v,limit))||SuperiorBedrock.compare(format,target)>0)
  stop(t('Check the block, target and minimum engine versions. This action requires V2.','Revisa las versiones del bloque, del destino y del motor mínimo. Esta acción requiere V2.')+' · '+limit);
 const rows=pack.records.filter(r=>r.kind==='block'&&r.id===id);
 if(rows.length>1||rows.some(r=>r.phase!=='startup'||r.callback!=='valid'))stop();
 return {pack,id,target,minimum,record:rows[0]};
}
function generate(id,event,message,line){
 if(!events.includes(event)||typeof message!=='string'||!message.trim()||message.length>128||/[\x00-\x1f\u2028\u2029]/.test(message))stop();
 return [
  'import { system, world } from "@minecraft/server";','',
  'system.beforeEvents.startup.subscribe(event => {',
  '  event.blockComponentRegistry.registerCustomComponent('+JSON.stringify(id)+', {',
  '    '+event+'() {',
  '      world.sendMessage('+JSON.stringify(message)+');',
  '    }',
  '  });',
  '});',''
 ].join(line);
}
// Reuse the manifest patcher from Entity Designer. Never convert a V1 pack,
// replace an existing dependency, copy an item callback or invent user logic.
export async function planRegistration(pr,scan,issue,{event,message,signal}={}){
 const {pack:p,id,target,minimum,record}=request(pr,scan,issue);
 const {pack,manifest:m}=p,{files}=scan.ctx,manifest=pack+'/manifest.json';
 let raw=files.get(manifest);
 if(typeof raw!=='string'||![2,3].includes(m.format_version)||!Array.isArray(m.modules)||!m.modules.some(x=>x?.type==='data')||
   m.modules.some(x=>!x?.type||x.type==='javascript')||!Array.isArray(m.dependencies??[]))stop(manual(),manifest);
 const scripts=m.modules.filter(x=>x.type==='script'),deps=(m.dependencies||[]).filter(x=>x?.module_name===api);
 if(scripts.length>1||deps.length>1||deps.length&&!/^2\.\d+\.\d+$/.test(deps[0].version))stop(manual(),manifest);
 const start=scripts[0];
 if(start&&(start.language!=='javascript'||typeof start.entry!=='string'||!start.entry.endsWith('.js')||!ScriptFiles.valid(start.entry)))stop(manual(),manifest);
 // A detached registration can itself be the new entry. Never create a
 // redundant main.js or import an existing main.js from itself.
 const direct=!start&&record?.path?.startsWith(pack+'/scripts/');
 const entryPath=start?.entry||(direct?record.path.slice(pack.length+1).replace(/\.ts$/,'.js'):'scripts/main.js');
 if(!ScriptFiles.valid(entryPath)||!entryPath.endsWith('.js'))stop(manual(),manifest);
 let main=pack+'/'+entryPath;
 if(start||direct)main=moduleFile(files,main);
 if(direct&&main!==record.path)stop(manual(),main);
 const changes=[],seen=new Set([...files.keys(),...scan.ctx.dirs].map(ScriptFiles.key));
 function newFile(path){
  if(!ScriptFiles.valid(path)||!path.startsWith(pack+'/')||['.js','.ts'].some(ext=>seen.has(ScriptFiles.key(path.slice(0,-3)+ext))))stop(manual(),path);
 }
 const {arrayEntry}=await import('./entity-ai-output.js');
 if(!start){
  if(!direct)newFile(main);
  raw=arrayEntry(raw,'modules',{type:'script',language:'javascript',uuid:crypto.randomUUID(),entry:entryPath,version:m.format_version===3?'1.0.0':[1,0,0]});
 }
 if(!deps.length){
  const stable=(v)=>atLeast(target,v)&&atLeast(minimum,v);
  raw=arrayEntry(raw,'dependencies',{module_name:api,version:stable('1.26.70')?'2.12.0':stable('1.26.0')?'2.4.0':'2.0.0'});
 }
 let entry=start?files.get(main):'';
 if(typeof entry!=='string')stop(manual(),main);
 const line=entry.includes('\r\n')?'\r\n':'\n';
 const stem=id.indexOf(':')+'-'+id.replace(':','_');
 const script=record?.path||pack+'/scripts/superior_blocks/'+stem+main.slice(-3);
 if(!record){
  newFile(script);
  changes.push({path:script,text:generate(id,event,message,line)});
 }else if(!script.startsWith(pack+'/')||!ScriptFiles.valid(script)||!codePath(script)||typeof files.get(script)!=='string')stop();
 if(!record?.reachable&&!direct){
  if(main===script||moduleFile(files,script.replace(/\.ts$/,'.js'))!==script&&record)stop(manual(),script);
  const spec=relative(main,script);
  entry+=(entry&&!entry.endsWith('\n')?line:'')+'import '+JSON.stringify(spec)+';'+line;
  changes.push({path:main,text:entry});
 }
 if(raw!==files.get(manifest))changes.push({path:manifest,text:raw});
 // Importing an existing file can activate other scripts. Reject unresolved
 // imports, ambiguous code and collisions before the user sees an Apply action.
 if(changes.length){
  const {inspect,inspectUse}=await import('./custom-block.js');
  const next={...scan.ctx,files:new Map(files)};
  for(const row of changes)next.files.set(row.path,row.text);
  const preview=await inspect(next,{signal,catalog:true});
  const check=inspectUse(preview,{...issue,id,pack});
  if(check.status!=='ok')stop(check.message,check.record?.path||main);
  const activated=new Set();
  for(const r of preview.records)if(r.pack===pack&&r.reachable){
   const k=r.kind+':'+r.id;
   if(activated.has(k))stop(manual(),r.path);
   activated.add(k);
  }
 }
 return {changes,script,main,manifest,pack,target,issue,reuse:!!record,ctx:scan.ctx};
}
export async function applyRegistration(pr,proposal,rescan){
 if(pr.app.project!==pr||pr.app.isNoProjectSelected)changed();
 const {changes,pack,issue,ctx,target}=proposal;
 const next=rescan?await rescan() :await (await import('./custom-block.js')).inspectProject(pr);
 if(!changes.length||pr.app.project!==pr||target!==version(pr.config.get().targetVersion)||!next.packs.some(p=>p.pack===pack))changed();
 const files=next.ctx.files;
 for(const name of new Set([...ctx.files.keys(),...files.keys()]))if(identity(name,pack)||name===issue.path){
  if(files.has(name)!==ctx.files.has(name)||files.get(name)!==ctx.files.get(name))changed();
 }
 // Protect the entry and its reachable scripts from an edit made after preview.
 for(const name of new Set([issue.path,proposal.script,...(next.packs.find(p=>p.pack===pack).paths||[])])){
  if(name&&files.has(name)&&await pr.getFileTabWithPath(pr.absolutePath(name)))stop(tr('No se puede modificar un archivo abierto. Cierra su pestaña.'),name);
 }
 const saved=await CustomJournal.commit(pr,ctx,changes,changes.filter(x=>ctx.files.has(x.path)).map(x=>x.path));
 globalThis.SBBlockAssist?.invalidate(pr);
 return saved;
}

// Both the workshop and diagnostics open the same review. Borrow the active
// workshop palette and native dialog focus handling, including Android Back.
let session;
const add=(p,tag,text='',cls='')=>{
 const node=document.createElement(tag);node.className=cls;node.textContent=text;p.append(node);return node;
};
const problem=e=>e.guided?e.message:({
 open:tr('No se puede modificar un archivo abierto. Cierra su pestaña.'),
 changed:tr('Los archivos cambiaron. Vuelve a revisar.'),
 rollback:tr('La importación se canceló. Se restauraron los archivos.'),
 restore:tr('La copia no se pudo restaurar por completo. Revisa los archivos.'),
 limit:tr('Límite de importación')
})[e.code]||manual();
function button(node,label,fn,cls='flat'){
 const b=add(node,'button',label,cls);b.type='button';
 b.onclick=async()=>{
  const s=session;
  if(!s||s.busy)return;
  b.disabled=true;s.status.textContent='';
  try{await fn()}catch(e){if(active(s))s.status.textContent=problem(e)+(e.path?' · '+e.path:'')}
  finally{b.disabled=false}
 };
 return b;
}
function detail(p,title,text){
 const d=add(p,'details');add(d,'summary',title);add(d,'pre',text);return d;
}
function active(s){return s===session&&!s.ctrl.signal.aborted}
function close(){
 if(!session)return false;
 if(!session.busy){
  const s=session;session=null;
  s.ctrl.abort();s.box.close();s.host.remove();s.finish(s.changed);
 }
 return true;
}
globalThis.CustomBlockGuide={close,busy:()=>!!session?.busy};
export async function openSource(pr,path){
 if(!path||pr.app.project!==pr)return;
 close();
 globalThis.QualityUI?.close?.();globalThis.SBEndWorkshop?.();
 await SBBlockAssist.open(pr,path);
}
function modal(pr,action){
 if(session||pr.app.project!==pr)return Promise.resolve(false);
 return new Promise(resolve=>{
  const host=add(document.body,'div');
  host.dataset.customGuide='';host.toggleAttribute('data-dark',document.body.classList.contains('dark'));
  const root=host.attachShadow({mode:'open'});
  const css=add(root,'link');css.rel='stylesheet';css.href='/workshop.css';
  const box=add(root,'dialog'),head=add(box,'header'),body=add(box,'main'),status=add(box,'footer','','warning');
  const s=session={pr,body,status,box,host,finish:resolve,busy:false,changed:false,ctrl:new AbortController()};
  status.role='status';
  const title=t('Block components','Componentes de bloque');
  add(head,'div',title);box.setAttribute('aria-label',title);
  button(head,'×',close).setAttribute('aria-label',t('Close','Cerrar'));
  box.oncancel=e=>{e.preventDefault();close()};
  box.showModal();
  status.textContent=tr('Analizando')+'…';
  action(s).catch(e=>{if(active(s))status.textContent=problem(e)});
 });
}
async function protect(s,fn){
 if(!active(s)||s.pr.app.project!==s.pr)changed();
 s.busy=true;s.status.textContent=tr('Guardando…');
 try{await fn();s.changed=true;s.status.textContent=''}finally{s.busy=false}
}
async function showUndo(s,history){
 const {pr,body}=s;
 const entry=history||await CustomJournal.history(pr);
 if(!active(s)||!entry)return;
 const box=add(body,'details');
 box.open=entry.pending;
 add(box,'summary',entry.pending?t('Recover an interrupted registration','Recuperar un registro interrumpido'):tr('Deshacer última operación'));
 for(const op of entry.ops){
  detail(box,op.path,op.before===null?t('Remove this new file','Eliminar este archivo nuevo'):ScriptFiles.decode(op.before));
 }
 button(box,tr('Deshacer última operación'),async()=>{
  await protect(s,()=>CustomJournal.undo(pr));
  globalThis.SBBlockAssist?.invalidate(pr);close();
 },'primary');
}
export function recover(pr){return modal(pr,async s=>{
 await showUndo(s);
 if(active(s)){s.status.textContent='';button(s.body,t('Close','Cerrar'),close)}
})}
function openRow(s,path,line){
 if(!path||!s.changed&&!s.scan.ctx.files.has(path))return;
 button(s.body,t('Open','Abrir')+' · '+path+(line?' · '+line:''),()=>openSource(s.pr,path));
}
async function configure(s,issue){
 const {pr,body}=s,signal=s.ctrl.signal;
 const {inspectProject,inspectUse}=await import('./custom-block.js');
 const scan=s.scan=await inspectProject(pr,{signal});
 if(!active(s))return;
 if(pr.app.project!==pr)changed();
 const history=await CustomJournal.history(pr);
 if(!active(s))return;
 s.status.textContent='';
 if(history?.pending)return showUndo(s,history);
 const saved=scan.uses.find(u=>u.id===issue.customId&&u.path===issue.path&&(!issue.pointer||issue.pointer===u.pointer));
 const row=issue.draft?inspectUse(scan,{...issue,id:issue.customId}):saved;
 if(!row){await showUndo(s,history);changed()}
 add(body,'h3',row.customId);
 add(body,'p',row.message,row.status==='ok'?'signal':'warning');
 const context=row.draft?issue.preview:scan.ctx.files.get(row.path);
 if(context)detail(body,(row.draft?t('Block draft','Borrador del bloque'):row.path)+' · '+(row.blockId||''),context);
 if(row.detail)add(body,'small',row.detail);
 openRow(s,row.record?.path,row.record?.line);
 if(row.entry!==row.record?.path)openRow(s,row.entry?.replace(/\.js$/,s.scan.ctx.files.has(row.entry)?'.js':'.ts'));
 openRow(s,row.pack+'/manifest.json');
 if(row.status==='ok'){
  if(row.blockId&&globalThis.SBBlockAssist?.diagnose)button(body,t('Diagnose in Minecraft','Diagnosticar en Minecraft'),()=>{
   close();globalThis.QualityUI?.close?.();globalThis.SBEndWorkshop?.();return SBBlockAssist.diagnose(pr,row.blockId);
  });
  await showUndo(s,history);return;
 }
 await showUndo(s,history);
 let rec;
 try{rec=request(pr,scan,row).record}catch(e){add(body,'p',problem(e),'hint');return}
 const box=add(body,'div','','card');
 let event,message;
 if(rec&&!rec.reachable){
  add(box,'b',t('Link the existing script','Vincular el script existente'));
  add(box,'p',t('Minecraft will load this whole file and its imports. Review them before you continue.','Minecraft cargará todo el archivo y sus importaciones. Revísalos antes de continuar.'));
  detail(box,rec.path,scan.ctx.files.get(rec.path)).open=true;
 }else if(!rec){
  add(box,'b',t('Test with a chat message','Probar con un mensaje de chat'));
  add(box,'p',t('The selected event sends a message to everyone for all blocks using this component. You can replace the example in code.','El evento elegido envía un mensaje a todos para cada bloque que use este componente. Puedes sustituir el ejemplo en el código.'));
  const choice=add(box,'label',tr('Evento'),'field');
  event=add(choice,'select');
  event.add(new Option(t('Place the block','Colocar el bloque'),'onPlace'));
  event.add(new Option(t('Interact with the block','Interactuar con el bloque'),'onPlayerInteract'));
  const content=add(box,'label',t('Message','Mensaje'),'field');
  message=add(content,'input');message.value='[Superior Bridge] OK · '+row.customId.slice(0,96);message.maxLength=128;
 }else add(box,'p',t('Keep the existing registration. Review the missing dependency.','Conserva el registro existente. Revisa la dependencia que falta.'));
 if(row.draft)add(body,'p',t('Only scripts and the manifest are saved here. Save the block draft separately.','Aquí solo se guardan los scripts y el manifiesto. Guarda el borrador del bloque por separado.'),'hint');
 const plan=add(body,'section'),clear=()=>plan.replaceChildren();
 box.oninput=box.onchange=clear;
 const review=button(box,tr('Revisar cambios'),async()=>{
  clear();
  let proposal;
  box.inert=true;
  try{proposal=await planRegistration(pr,scan,row,{event:event?.value,message:message?.value,signal})}
  finally{box.inert=false}
  if(!active(s))return;
  if(!proposal.changes.length)changed();
  add(plan,'b',tr('Revisar cambios'));
  for(const change of proposal.changes){
   const old=scan.ctx.files.get(change.path);
   if(typeof old==='string')detail(plan,t('Before','Antes')+' · '+change.path,old);
   detail(plan,(old===undefined?tr('Nuevo'):t('After','Después'))+' · '+change.path,change.text).open=true;
  }
  button(plan,t('Confirm script changes','Confirmar cambios de scripts'),async()=>{
   box.inert=true;
   try{
    await protect(s,()=>applyRegistration(pr,proposal));
   }finally{box.inert=false}
   body.replaceChildren();
   add(body,'h3',t('Script changes saved','Cambios de scripts guardados'),'signal');
   if(row.draft)add(body,'p',t('Return to the block and save it.','Vuelve al bloque y guárdalo.'));
   openRow(s,proposal.main);
   await showUndo(s);
   button(body,t('Close','Cerrar'),close,'primary');
  },'primary block');
  button(plan,tr('Cancelar'),clear);
  plan.scrollIntoView({block:'start'});
 },'primary block');
 review.dataset.previewRegistration='';
}
export function guide(pr,issue){return modal(pr,s=>configure(s,issue))}
