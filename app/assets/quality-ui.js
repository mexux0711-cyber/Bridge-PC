// Superior Bridge • IMe and hirxs • GPL-3.0
// Reuse the editor's language selection, theme variables, file tabs and journals.
(() => {
'use strict';
const lang=(en,es)=>BridgeLocale.code==='es'?es:en;
const t=k=>BridgeLocale.text(k);
const bt=k=>SBBlockText(k);
const tabs=['Diagnóstico del proyecto','Analizador de registros','Definiciones de Bedrock'];
const labels={reference:bt('reference'),error:'Errores',warning:'Avisos',suggestion:'Sugerencias',compatibility:'Compatibilidad',deprecated:'Funciones obsoletas'};
const picker=globalThis.showDirectoryPicker?.bind(window);
const pc=!!globalThis.BridgePC;
const cache=new WeakMap(),ignored=new WeakMap();
let session;
const core=()=>import('./quality-core.js');
function add(p,tag,value='',cls=''){
 const n=document.createElement(tag);n.textContent=value;n.className=cls;p.append(n);return n;
}
function warning(s,error){
 if(s!==session||error?.name==='AbortError')return;
 const names={open:'No se puede modificar un archivo abierto. Cierra su pestaña.',changed:'Los archivos cambiaron. Vuelve a revisar.',rollback:'La importación se canceló. Se restauraron los archivos.',restore:'La copia no se pudo restaurar por completo. Revisa los archivos.',limit:'Límite de importación',none:'No hay una copia disponible.'};
 s.status.textContent=(names[error.code||error.message]?t(names[error.code||error.message]):lang('Could not finish. Check the file, access or signature.','No se pudo completar. Comprueba el archivo, el acceso o la firma.'))+' '+(error.path||'');
}
function button(p,title,fn,cls='',hint=''){
 const b=add(p,'button',title,cls);b.type='button';b.title=hint||title;
 b.onclick=async()=>{
  const s=session;b.disabled=true;
  try{await fn(b)}catch(e){if(s)warning(s,e);else throw e}
  finally{b.disabled=false}
 };
 return b;
}
function field(p,placeholder,tag='input'){
 const input=add(p,tag);input.placeholder=placeholder;input.setAttribute('aria-label',placeholder);return input;
}
function select(p,items,label){
 const el=field(p,label,'select');
 for(const [k,v] of Object.entries(items))add(el,'option',v).value=k;
 return el;
}
const actions=(parent,pr,close)=>{
 for(const [i,label] of tabs.entries()){
  const b=button(parent,t(label),()=>{close();return open(pr,i)},'block');
  b.dataset.quality=i;
 }
};
function close(){
 if(!session)return false;
 if(session.saving)return true;
 const s=session;session=null;s.ctrl.abort();s.stop?.();s.box.close();s.host.remove();return true;
}
async function jump(s,item){
 const {pr}=s;
 if(pr.app.project!==pr)throw Error('changed');
 const handle=await pr.fileSystem.getFileHandle(item.path);
 await pr.openFile(handle,{isTemporary:false});
 if(!pc)close();
 const tab=await pr.getFileTabWithPath(pr.absolutePath(item.path));
 const editor=tab?.editor?.editor||tab?.editor;
 const pos={lineNumber:item.line||1,column:item.column||1};
 editor?.setPosition?.(pos);editor?.revealLineInCenter?.(pos.lineNumber);
}
function status(s,value){if(session===s)s.status.textContent=value}
async function open(pr,tab=0,buffer=null,help=null){
 if(!pr||pr.app?.isNoProjectSelected||session?.saving||pr.app?.project!==pr)return;
 close();
 const host=add(document.body,'div');host.dataset.qualityPanel='';
 host.toggleAttribute('data-dark',document.body.classList.contains('dark'));
 host.toggleAttribute('data-desktop',pc);
 const root=host.attachShadow({mode:'open'}),link=add(root,'link');link.rel='stylesheet';link.href='/quality.css';
 const box=add(root,'dialog');box.setAttribute('aria-label',t(tabs[tab]));
 const header=add(box,'header'),nav=add(header,'nav');
 for(const [i,title] of tabs.entries()){
  const caption=innerWidth<=540?[t('Diagnóstico'),t('Registros'),t('Datos')][i]:t(title);
  const b=button(nav,caption,()=>open(pr,i),'',t(title));b.setAttribute('aria-label',t(title));b.setAttribute('aria-current',String(tab===i));b.dataset.tab=i;
 }
 const s=session={pr,host,box,ctrl:new AbortController(),tab,buffer,help};
 button(header,'×',close,'close',t('Cerrar')).setAttribute('aria-label',t('Cerrar'));
 s.status=add(box,'div',pr.displayName,'status');s.status.setAttribute('role','status');
 s.body=add(box,'main');
 box.oncancel=e=>{if(e.target!==e.currentTarget)return;e.preventDefault();close()};
 box.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close()}};
 if(pc){box.show();nav.children[tab].focus()}else box.showModal();
 nav.children[tab].scrollIntoView({block:'nearest',inline:'nearest'});
 try{
  if(tab===2)return await definitions(s);
  const api=await core();if(s!==session)return;
  s.api=api;
  const signal=s.ctrl.signal,progress=n=>status(s,t('Analizando')+' · '+n);
  status(s,t('Analizando')+'…');
  s.ctx=await api.snapshot(pr,{signal,progress});
  if(buffer){
   if(!s.ctx.files.has(buffer.path)||buffer.model.isDisposed())throw Error('changed')
   s.ctx.files.set(buffer.path,buffer.model.getValue())
   s.bufferVersion=buffer.model.getVersionId?.()
  }
  if(!cache.has(pr))cache.set(pr,new Map());
  if(!ignored.has(pr))ignored.set(pr,new Set());
  s.cache=cache.get(pr);s.ignored=ignored.get(pr);
  if(tab===1){
   const result=await api.analyze(s.ctx,{signal,progress,cache:s.cache,scripts:false});
   if(session===s)await logs(s,result);
  }else await scan(s);
 }catch(e){warning(s,e)}
}
function rowKey(x){return x.diagnosticId||[x.path,x.line,x.column,x.code,x.message,x.version].join('|')}
const missingBlock=()=>lang('My block is missing','Mi bloque no aparece');
async function assist(s,report,id,rows=[]){
 const view=await import('./custom-block-ui.js');
 if(!report.custom)report.custom=await (await import('./custom-block.js')).inspect(s.ctx,{signal:s.ctrl.signal});
 if(s!==session||s.pr.app.project!==s.pr)return;
 s.stop?.();
 view.render(s,report,id,{add,button,select,jump,open,logs:rows,refresh:()=>open(s.pr,0,s.buffer)});
}
async function scan(s,target=''){
 const ticket=s.scanTicket=Symbol()
 const current=()=>session===s&&ticket===s.scanTicket
 s.body.replaceChildren();s.target=target;
 const signal=s.ctrl.signal;
 status(s,t('Analizando')+'…');
 const result=await s.api.analyze(s.ctx,{signal,target,cache:s.cache,enhanced:!target,progress:n=>current()&&status(s,t('Analizando')+' · '+n)});
 if(!current())return;
 const report=s.api.summarize(result.results,s.ctx)
 result.results=report.findings
 if(!target&&s.buffer&&!s.buffer.model.isDisposed()&&s.bufferVersion===s.buffer.model.getVersionId?.()){
  globalThis.SBBlockAssist?.markers?.(s.buffer.model,result.custom?.results.filter(x=>x.path===s.buffer.path)||[]);
 }
 if(!target){
  const {inventory}=await import('./block-review.js')
  if(!current())return
  SBBlockAssist.remember(s.pr,inventory(s.ctx,result))
 }
 const journal=await DiagnosticsJournal.history(s.pr);
 if(!current())return
 if(!target&&s.help){
  status(s,s.pr.displayName);
  return assist(s,result,s.help.block);
 }
 const bar=add(s.body,'div','','tools');
 const search=field(bar,t('Buscar archivo o mensaje'));search.type='search';
 if(s.buffer)search.value=s.buffer.path;
 const filter=select(bar,{'':t('Todos'),...Object.fromEntries(Object.entries(labels).map(([k,v])=>[k,t(v)]))},t('Categoría'));
 if(!target&&s.ctx.bp)button(bar,missingBlock(),()=>assist(s,result,s.buffer?.path));
 if(result.results.some(x=>x.entity))button(bar,'Entity Designer',()=>{search.value=search.value==='Entity Designer'?'':'Entity Designer';draw()});
 const version=field(bar,t('Versión objetivo'));version.value=target;version.placeholder='1.26.70';version.className='version';
 button(bar,t('Simular migración'),()=>{
  const v=version.value||'1.26.70';
  if(!SuperiorDefinitions.valid(v)){status(s,t('Versión no reconocida.'));return}
  return scan(s,v);
 });
 button(bar,t('Volver a revisar'),()=>open(s.pr,0,s.buffer));
 if(journal?.redo&&!journal.pending)button(bar,bt('redo'),async()=>{
  if(!confirm(bt('redo')+'?'))return
  s.saving=true;try{await DiagnosticsJournal.redo(s.pr)}finally{s.saving=false}
  return open(s.pr)
 })
 else if(journal)button(bar,t('Deshacer última operación'),async()=>{
  if(!confirm(lang('Restore the last diagnostics backup?','¿Restaurar la última copia de diagnóstico?')))return;
  s.saving=true;try{await DiagnosticsJournal.undo(s.pr)}finally{s.saving=false}return open(s.pr);
 });
 const reset=button(bar,t('Mostrar ignorados'),()=>{s.ignored.clear();draw()});
 if(target)add(s.body,'div',lang('Simulation only. Select a file format change together with its repairs. Manifests and the project target stay unchanged.','Solo simulación. Selecciona el cambio de formato de cada archivo junto con sus reparaciones. El manifiesto y la versión del proyecto se conservan.'),'note');
 const list=add(s.body,'section','','results');
 const order=['error','warning','compatibility','deprecated','reference','suggestion'];
 result.results.sort((a,b)=>order.indexOf(a.severity)-order.indexOf(b.severity)||a.path.localeCompare(b.path)||a.line-b.line);
 let shown=24;
 function draw(){
  reset.hidden=!s.ignored.size;list.replaceChildren();
  const rows=result.results.filter(x=>!s.ignored.has(rowKey(x))&&(!filter.value||x.severity===filter.value)&&
   [x.message,x.path,x.component,x.code].join(' ').toLowerCase().includes(search.value.toLowerCase()));
  status(s,s.pr.displayName+' · '+result.count+' '+t('archivos revisados')+' · '+rows.length+' / '+result.results.length+' '+t('resultados')+(report.complete?'':' · '+bt('incomplete'))+(target?' · '+target:''));
  const fixes=rows.filter(x=>x.edit);
  if(fixes.length)button(list,t('Ver cambios')+' · '+fixes.length,()=>preview(s,fixes,result.results),'primary');
  if(!rows.length)add(list,'p',lang('No matching issues in the saved files checked.','Sin incidencias coincidentes en los archivos guardados analizados.'));
  for(const item of rows.slice(0,shown)){
   const card=add(list,'article','',item.severity);card.dataset.code=item.code;
   const path=add(card,'div','','path');
   add(path,'strong',t(labels[item.severity]||'Avisos'));
   if(s.ctx.files.has(item.path))button(path,item.path+':'+item.line+':'+item.column,()=>jump(s,item),'link',t('Abrir archivo'));
   else add(path,'span',item.path);
   if(item.component)add(path,'code',String(item.component));
   if(item.entity)button(path,'Entity Designer',()=>{close();return SBEntities.open(s.pr,{path:item.entity})});
   if(item.ui)button(path,'UI Designer',()=>{close();return SBDesigner.open(s.pr,{path:item.ui,id:item.id})});
   add(card,'p',item.message);
   const more=add(card,'details');
   add(more,'summary',t('Detalles')+' · '+(item.version||'')+' · '+item.code);
   for(const msg of [item.cause,item.consequence,item.solution,item.details])if(msg)add(more,'p',String(msg));
   if(item.placementExample&&!item.edit){
    const example=add(more,'details');
    add(example,'summary',lang('Example to review in code','Ejemplo para revisar en el código'));
    add(example,'pre',JSON.stringify(item.placementExample,null,2)).style.whiteSpace='pre-wrap';
   }
   if(/^https:\/\/(learn\.microsoft\.com|www\.minecraft\.net|github\.com)\//.test(item.url)){
    const a=add(more,'a',t('Más información'));a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';
   }
   const buttons=add(card,'div','','commands');
   if(item.customId&&!target){
    const reg=item.record;
    if(reg&&s.ctx.files.has(reg.path))button(buttons,lang('View registration','Ver registro'),()=>jump(s,reg));
    if(item.entry&&s.ctx.files.has(item.entry))button(buttons,lang('Open script','Abrir script'),()=>jump(s,{path:item.entry}));
    if(!s.buffer&&['no_module','missing','item_only','unreachable','id_mismatch'].includes(item.status)){
     button(buttons,item.status==='unreachable'?lang('Review import','Revisar importación'):lang('Link to a block','Vincular a un bloque'),async()=>{
      const guide=await import('./custom-guide.js');
      if(s===session&&s.pr.app.project===s.pr&&close())await guide.guide(s.pr,item);
     },'primary');
    }
    button(buttons,lang('Diagnose in Minecraft','Diagnosticar en Minecraft'),()=>assist(s,result,item.path));
   }
   if(item.edit){
    button(buttons,t('Corregir automáticamente'),()=>preview(s,[item],result.results),'primary');
    const file=fixes.filter(r=>r.path===item.path);
    if(file.length>1)button(buttons,t('Revisar archivo')+' · '+file.length,()=>preview(s,file,result.results));
   }
   if(item.chooseTexture&&result.textures.size)button(buttons,bt('choose'),()=>choose(s,result,item,false))
   if(item.code==='atlas.missing')button(buttons,bt('register'),()=>choose(s,result,item,true))
   button(buttons,t('Ignorar'),()=>{s.ignored.add(rowKey(item));draw()});
  }
  if(rows.length>shown)button(list,t('Mostrar más'),()=>{shown+=24;draw()});
 }
 search.oninput=filter.onchange=()=>{shown=24;draw()};
 draw();
}
function rememberLog(s){
 if(s.tab===1&&!s.logNodes)s.logNodes={nodes:[...s.body.childNodes],message:s.status.textContent}
}
function cancelReview(s){
 if(!s.logNodes)return scan(s,s.target)
 s.body.replaceChildren(...s.logNodes.nodes)
 status(s,s.logNodes.message)
 s.logNodes=null
}
function choose(s,result,item,register){
 rememberLog(s)
 const {body,ctx}=s
 body.replaceChildren()
 const bar=add(body,'div','','tools')
 button(bar,t('Cancelar'),()=>cancelReview(s))
 const title=bt(register?'register':'choose')
 const filter=field(bar,title)
 if(register)add(body,'strong',title+' · '+item.component,'note')
 const rows=register?[...result.resources].filter(k=>k.startsWith('texture:')).map(k=>[k.slice(8),ctx.rp+'/'+k.slice(8)+'.png']).filter(([,path])=>ctx.files.has(path)):[...result.textures]
 const list=add(body,'section','','results')
 let page=0
 const draw=()=>{
  list.replaceChildren()
  const visible=rows.filter(([id])=>id.toLowerCase().includes(filter.value.toLowerCase()))
  status(s,title+' · '+visible.length)
  if(!visible.length)add(list,'p',bt('manual')+' · terrain_texture.json')
  for(const [id,path] of visible.slice(page,page+24)){
   const card=add(list,'article')
   const b=button(card,id,async()=>{
    const next=register?await s.api.registerTexture(ctx,item.component,id,s.ctrl.signal):await s.api.chooseTexture(ctx,result,item,id,s.ctrl.signal)
    if(!next?.edit){status(s,bt('manual')+' · '+path);return}
    if(s===session)preview(s,[next],result.results.map(x=>x===item?next:x))
   })
   add(card,'small',path)
   if(ctx.readImage)Promise.resolve().then(()=>ctx.readImage(path)).then(async blob=>{
    if(!b.isConnected||!(blob instanceof Blob)||blob.size>1048576||!path.endsWith('.png'))return
    const head=new DataView(await blob.slice(0,24).arrayBuffer())
    if(head.byteLength<24||head.getUint32(0)!==0x89504e47||head.getUint32(16)>1024||head.getUint32(20)>1024)return
    const img=document.createElement('img')
    img.width=img.height=40;img.alt='';img.style.imageRendering='pixelated'
    img.onload=img.onerror=()=>URL.revokeObjectURL(img.src)
    img.src=URL.createObjectURL(blob);b.prepend(img)
   }).catch(()=>{})
  }
  if(page)button(list,'‹',()=>{page-=24;draw()})
  if(page+24<visible.length)button(list,'›',()=>{page+=24;draw()})
 }
 filter.oninput=()=>{page=0;draw()}
 draw()
}
function preview(s,edits,all){
 rememberLog(s)
 const chosen=new Set(edits),rows=[...edits];
 for(const x of edits)if(x.requiresFormat){
  const f=all.find(v=>v.path===x.path&&v.code==='migration.format');
  if(f?.edit&&!chosen.has(f)){rows.unshift(f);chosen.add(f)}
 }
 for(const f of [...rows])if(f.code==='migration.format'){
  for(const x of all)if(x.path===f.path&&x.severity==='error'&&x.edit&&!chosen.has(x)){rows.push(x);chosen.add(x)}
 }
 const {body,api,ctx}=s;body.replaceChildren();
 const controls=add(body,'div','','tools');
 button(controls,t('Cancelar'),()=>cancelReview(s));
 const editing=s.buffer&&edits.every(x=>x.path===s.buffer.path)
 let reviewed;
 const apply=button(controls,editing?bt('buffer'):t('Crear copia y aplicar'),async()=>{
  if(!valid()||!reviewed?.length||s!==session||s.pr.app.project!==s.pr)throw Error('changed');
  const planned=api.plan(ctx.files,[...chosen]);
  if(planned.length!==reviewed.length||planned.some((p,i)=>p.path!==reviewed[i].path||p.text!==reviewed[i].text))
   throw Error('changed');
  if(editing){
   const {model,path,tab}=s.buffer
   if(planned.length!==1||planned[0].path!==path||model.isDisposed()||tab.isReadOnly||
    s.pr.tabSystem.selectedTab!==tab||s.bufferVersion!==model.getVersionId?.()||ctx.files.get(path)!==model.getValue())throw Error('changed')
   // Monaco keeps a single undo stop. The saved project remains the on-disk backup.
   model.pushStackElement()
   model.pushEditOperations([],[{range:model.getFullModelRange(),text:planned[0].text}],()=>null)
   model.pushStackElement()
   close()
   return
  }
  s.saving=true;
  for(const input of view.querySelectorAll('input'))input.disabled=true;
  try{await DiagnosticsJournal.commit(s.pr,ctx,planned,planned.map(f=>f.path))}
  finally{
   s.saving=false;
   for(const input of view.querySelectorAll('input'))input.disabled=false;
  }
  await open(s.pr);
 },'primary');
 add(body,'p',editing?bt('buffer'):lang('Review the selected edits. A local backup replaces the previous diagnostics undo point. Close affected file tabs before applying.','Revisa la selección. La copia local sustituye el último punto de deshacer del diagnóstico. Cierra las pestañas afectadas antes de aplicar.'),'note');
 const view=add(body,'section','','results');
 function valid(){
  for(const x of chosen){
   if(x.requiresFormat&&!rows.some(y=>chosen.has(y)&&y.path===x.path&&y.code==='migration.format'))return false;
   if(x.code==='migration.format'&&all.some(y=>y.path===x.path&&y.severity==='error'&&(!y.edit||!chosen.has(y))))return false;
  }
  return chosen.size>0;
 }
 function update(){
  apply.disabled=true;
  reviewed=null;
  changes.replaceChildren();
  if(!valid())return status(s,chosen.size?lang('Select the format and all required repairs for each file.','Selecciona el formato y todas las reparaciones necesarias de cada archivo.'):t('Ver cambios')+' · 0');
  try{
   const fragment=document.createDocumentFragment();
   reviewed=api.plan(ctx.files,[...chosen],(path,spans)=>{
    add(fragment,'strong',path,'path');
    for(const change of spans){
     const diff=add(fragment,'div','','diff');
     add(diff,'pre','− '+change.old,'minus');add(diff,'pre','+ '+change.after,'plus');
    }
   });
   changes.append(fragment);
   apply.disabled=!reviewed.length;
   status(s,t('Ver cambios')+' · '+chosen.size);
  }catch(error){
   const reason=error.message==='combinations'?bt('stateLimit')+' '+error.count+' / 65536':bt('conflict');
   status(s,reason+' '+(error.path||''));
  }
 }
 for(const item of rows){
  const row=add(view,'article'),check=add(row,'label'),input=add(check,'input');input.type='checkbox';input.checked=true;
  add(check,'b',item.path+' · '+item.line+':'+item.column);
  if(item.code.startsWith('block.placement.'))add(row,'code',item.component);
  add(row,'p',item.solution||item.message);
  input.onchange=()=>{if(input.checked)chosen.add(item);else chosen.delete(item);update()};
 }
 const changes=add(view,'div');
 update();
}

async function logs(s,report){
 const ids=report.ids;
 const api=await import('./content-log.js');if(s!==session)return;
 const panel=s.body,signal=s.ctrl.signal;
 let rows=[],limit=32,watchButton;
 const create=()=>api.analyzer(s.ctx,ids);
 const controls=add(panel,'div','','tools');
 const input=field(panel,t('Pega el registro aquí'),'textarea');input.rows=3;
 const file=field(controls,'ContentLog.txt');file.type='file';file.accept='.txt,text/plain';file.hidden=true;
 const bar=add(panel,'div','','tools');
 const search=field(bar,t('Buscar archivo o mensaje'));search.type='search';
 if(s.buffer)search.value=s.buffer.path;
 const ns=select(bar,{'':t('Todos')},'Namespace'),cat=select(bar,{'':t('Todos')},t('Categoría'));
 const results=add(panel,'section','','results');
 const origins={local:lang('Project match','Coincidencia en el proyecto'),external:lang('Possibly another add-on','Posible origen en otro addon'),editor:lang('Possible editor issue','Posible problema del editor'),version:lang('Possible version issue','Posible incompatibilidad de versión'),unknown:lang('Unknown origin','Origen desconocido')};
 const fixes={
  pair:bt('pair'),ao:bt('ao')+' · 0.0 – 10.0',
  tags:lang('Check the block format. From 1.26.20 use a namespaced tag array.','Comprueba el formato del bloque. Desde 1.26.20 usa una lista de etiquetas con espacio de nombres.'),
  timer:lang('From 1.26.50 use a min/max object for entity timer ranges.','Desde 1.26.50 usa un objeto min/max en los intervalos del temporizador de entidades.'),
  subscribe:lang('The value before .subscribe may be undefined. Check the imported module, event, beforeEvents or afterEvents and manifest version. The stack alone does not identify the cause.','El valor antes de .subscribe podría ser undefined. Revisa el módulo, evento, beforeEvents o afterEvents y la versión del manifiesto. La traza sola no confirma la causa.')
 };
 function draw(){
  results.replaceChildren();const q=search.value.toLowerCase();
  const found=rows.filter(x=>(!ns.value||x.ns===ns.value)&&(!cat.value||cat.value===x.category)&&
   [x.message,x.location,x.path].join(' ').toLowerCase().includes(q));
  for(const x of found.slice(0,limit)){
   const card=add(results,'article','',x.level);
   add(card,'strong',x.category+' · '+origins[x.origin]+' · ×'+x.count);
   add(card,'p',x.message);
   if(x.location)add(card,'code',x.location);
   if(x.related)add(card,'p',lang('Possible earlier cause · ','Posible causa anterior · ')+x.related,'note');
   if(x.hint)add(card,'p',fixes[x.hint]||x.hint);
   if(x.path&&x.origin==='local'&&['pair','ao'].includes(x.hint)){
    const issues=report.results.filter(r=>r.path===x.path&&r.code===(x.hint==='pair'?'block.pair':'block.material.ao'))
    if(issues.length){
     const edits=issues.filter(r=>r.edit)
     if(edits.length)button(card,t('Ver cambios')+' · '+edits.length,()=>preview(s,edits,report.results),'primary')
     else if(issues[0].chooseTexture&&report.textures.size)button(card,bt('choose'),()=>choose(s,report,issues[0],false))
     else button(card,bt('run'),()=>open(s.pr))
    }
   }
   if(x.path)button(card,x.path+':'+x.line+':'+x.column,()=>jump(s,x),'link',t('Abrir archivo'));
   if(x.path&&s.ctx.rp&&x.path.startsWith(s.ctx.rp+'/ui/'))button(card,'UI Designer',()=>{close();return SBDesigner.open(s.pr,{path:'RP'+x.path.slice(s.ctx.rp.length)})});
  }
  if(found.length>limit)button(results,t('Mostrar más'),()=>{limit+=32;draw()});
 }
 function show(log,name){
  if(s!==session)return;
  rows=log.rows;
  for(const [filter,key] of [[cat,'category'],[ns,'ns']]){
   const value=filter.value;
   filter.length=1;
   for(const k of new Set(rows.map(x=>x[key]).filter(Boolean)))add(filter,'option',k).value=k;
   filter.value=value;filter.selectedIndex=Math.max(0,filter.selectedIndex);
  }
  status(s,name+' · '+rows.length+' '+t('resultados')+(log.limited?' · '+lang('Partial','Parcial'):''));draw();
 }
 const stop=()=>{s.stop?.();s.stop=null;if(watchButton)watchButton.textContent=t('Supervisar carpeta')};
 async function read(f){
  if(!f||!/\.txt$/i.test(f.name))return;
  stop();const log=create();status(s,t('Analizando'));await api.readFile(f,log,signal);show(log,f.name);
 }
 status(s,lang('Local only. Open a .txt file, drag it here or paste a log.','Análisis local. Abre un archivo .txt, arrástralo aquí o pega un registro.'));
 button(controls,t('Abrir archivo'),()=>file.click(),'primary');
 file.onchange=()=>{read(file.files[0]).catch(e=>warning(s,e));file.value=''};
 button(controls,t('Analizar texto'),async()=>{stop();const log=create();await log.feed(input.value,true,signal);show(log,'Content Log')});
 if(s.ctx.bp)button(controls,missingBlock(),()=>assist(s,report,rows.find(x=>x.level==='error'&&x.path)?.path,rows));
 if(pc&&picker){
  watchButton=button(controls,t('Supervisar carpeta'),async b=>{
   if(s.stop){stop();b.textContent=t('Supervisar carpeta');return}
   const folder=await picker({mode:'read'});
   if(s!==session)return;
   b.textContent=t('Detener');status(s,lang('Waiting for ContentLog*.txt','Esperando ContentLog*.txt'));
   s.stop=api.tail(folder,create,show,e=>{stop();b.textContent=t('Supervisar carpeta');warning(s,e)},signal);
  });
 }
 const drop=e=>{e.stopPropagation();e.preventDefault();if(e.type==='drop')read(e.dataTransfer.files[0]).catch(err=>warning(s,err))};
 s.box.ondragover=drop;s.box.ondrop=drop;
 search.oninput=ns.onchange=cat.onchange=()=>{limit=32;draw()};
}
async function definitions(s){
 const d=SuperiorDefinitions,history=await d.history();
 const area=add(s.body,'section','','results');
 const active=d.current;
 status(s,(active?.target||d.baseline)+' · '+(active?'#'+active.revision:t('Incluidas')));
 add(area,'p',lang('Check for reviewed data or import a signed JSON package. Your project files and format versions stay unchanged. Save your work and reopen the editor to use a new selection.','Busca datos revisados o importa un paquete JSON firmado. Tus proyectos y sus formatos se conservan. Guarda tu trabajo y vuelve a abrir el editor para usar la selección.'),'note');
 if(d.failed)add(area,'p',lang('Could not use the selected data. Restored compatible definitions.','Falló la selección. Se recuperaron las definiciones compatibles.'),'error');
 const bar=add(area,'div','','tools'),file=field(area,'JSON');file.type='file';file.accept='.json,application/json';file.hidden=true;
 const changed=()=>{status(s,t('Reabre el editor para aplicar los cambios.'));area.querySelectorAll('button').forEach(b=>b.disabled=true)};
 async function review(item){
  const data=await d.verify(item);if(s!==session)return;
  const card=add(area,'article');add(card,'strong',data.target+' · #'+data.revision);
  add(card,'p',data.components.map(x=>x.kind+' · '+x.id+' ≥ '+x.since).join('\n'));
  button(card,t('Usar definiciones'),async()=>{await d.install(item);changed()},'primary');
 }
 button(bar,t('Buscar actualizaciones'),async()=>{
  const next=await d.fetchUpdate(s.ctrl.signal);
  if(next)await review(next.item);else status(s,t('No hay actualizaciones disponibles.'));
 },'primary');
 button(bar,t('Importar paquete'),()=>file.click());
 file.onchange=async()=>{
  try{const f=file.files[0];if(!f||f.size>241000)throw Error('limit');await review(JSON.parse(await f.text()))}catch(e){warning(s,e)}finally{file.value=''}
 };
 for(const row of [...history.rows,{revision:0,target:d.baseline}]){
  const card=add(area,'article');
  add(card,'strong',row.target+' · '+(row.revision?'#'+row.revision:t('Incluidas')));
  if(history.active!==row.revision)button(card,t('Restaurar'),async()=>{await d.restore(row.revision);changed()});
 }
}
const api={open,actions,close,busy:()=>!!session?.saving};
globalThis.QualityUI=Object.freeze(api);
if(pc)window.addEventListener('keydown',async e=>{
 if(!e.ctrlKey||!e.shiftKey||e.altKey||e.isComposing||!['KeyM','KeyL'].includes(e.code))return;
 if(document.querySelector(':modal')||window.workshopBusy?.())return;
 e.preventDefault();
 const {A}=await import('/assets/main-eeb31a7b.js');const app=await A.getApp();
 if(!app.isNoProjectSelected)await open(app.project,e.code==='KeyM'?0:1);
},true);
})();
