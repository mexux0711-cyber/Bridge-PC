// Bridge Mobile and Bridge PC · IMe and Hirxs · GPL-3.0
// Browser file handles, Android documents and the pack explorer share one plan.
(() => {
'use strict';
const F=ScriptFiles,J=ScriptJournal,D=ScriptDetect;
const tr=value=>BridgeLocale.text(value);
const kinds={script:'Script de Minecraft',command:'Comando de Dash',component:'Componente personalizado',
 molang:'Script Molang',generator:'Script generador',function:'Función de Minecraft',other:'Conservar estructura'};
const reasons={folder:'Carpeta seleccionada',path:'Ubicación original',entry:'Entrada del manifiesto',manifest:'Entrada del manifiesto',
 reference:'Referencia desde otro módulo',linked:'Referencia desde otro módulo',api:'Módulo o API de Minecraft',
 minecraft:'Módulo o API de Minecraft',module:'Módulo o API de Minecraft',relative:'Importación relativa',helper:'Código auxiliar',
 command:'Definición de Dash',component:'Definición de Dash',molang:'Definición de Dash',generator:'Definición de Dash',
 function:'Función de Minecraft',other:'Se conservará la estructura original.'};
const messages={
 project:'Se necesita un proyecto con un paquete de comportamiento.',unsafe:'Ruta no válida',changed:'Los archivos cambiaron. Vuelve a revisar.',
 conflict:'Conflicto de nombres',manifest:'Revisa el manifiesto del paquete de comportamiento.',relative:'La ruta cambia una importación relativa.',
 missing:'Falta el archivo',ambiguous:'Hay referencias ambiguas o dinámicas. Revisa el código antes de moverlo.',
 protected:'Se modificaría un archivo de Dash.',unreadable:'No se pudo leer el archivo o la carpeta.',
 open:'No se puede modificar un archivo abierto. Cierra su pestaña.',empty:'Sin cambios',none:'No hay una copia disponible.',
 limit:'Límite de importación',restore:'La copia no se pudo restaurar por completo. Revisa los archivos.',
 rollback:'La importación se canceló. Se restauraron los archivos.',busy:'Espera a que termine la operación anterior.',
 index:'No se pudo actualizar el índice.',pack:'Usa la importación de proyectos para este paquete.',select:'Elige un archivo o una carpeta de scripts.'
};
messages.dynamic=messages.ambiguous;
let host,root,box,main,footer,title,locked=false;
const core=()=>import('/assets/main-eeb31a7b.js');
const busy=()=>!!box?.open||locked||J.busy;
function el(node,tag,value='',cls=''){
 const item=document.createElement(tag);item.className=cls;item.textContent=value;node.append(item);return item;
}
function btn(node,label,click,primary=false){
 const b=el(node,'button',tr(label),primary?'primary':'');
 b.type='button';b.onclick=()=>run(click);
 return b;
}
function check(node,label,change){
 const line=el(node,'label','','choice');
 const input=el(line,'input');input.type='checkbox';input.onchange=()=>change(input.checked);
 el(line,'span',tr(label));
 return input;
}
function close(){
 if(!busy())return false;
 if(!J.busy&&!locked&&box?.open)box.close();
 return true;
}
function dismiss(){box?.close()}
function screen(label){
 if(!host){
  host=el(document.body,'div');
  root=host.attachShadow({mode:'open'});
  for(const file of ['workshop','script-import']){
   const link=el(root,'link');link.rel='stylesheet';link.href='/'+file+'.css';
  }
  box=el(root,'dialog');box.setAttribute('aria-labelledby','script-title');
  const header=el(box,'header');title=el(header,'div');title.id='script-title';
  const x=el(header,'button','×');x.id='close';x.setAttribute('aria-label',tr('Cerrar'));x.onclick=close;
  main=el(box,'main');footer=el(box,'footer');
  box.oncancel=e=>{if(e.target!==e.currentTarget)return;e.preventDefault();close()};
  box.onclose=()=>{if(!box.open){main.replaceChildren();footer.replaceChildren()}};
 }
 host.toggleAttribute('data-dark',document.body.classList.contains('dark'));
 title.textContent=tr(label);main.replaceChildren();footer.replaceChildren();main.scrollTop=0;
 if(!box.open)box.showModal();
}
function message(problem){
 return [tr(messages[problem?.code]||messages.unreadable),problem?.code==='limit'?'256 · 2 MiB / 8 MiB':'',problem?.path,problem?.detail].filter(Boolean).join(' · ');
}
function report(error){
 screen('Importar scripts');el(main,'p',message(error),'error');btn(footer,'Cerrar',dismiss);
}
async function run(action){
 if(locked||J.busy)return;
 locked=true;
 if(box?.open)main.inert=true;
 try{return await action()}catch(error){report(error)}
 finally{if(main)main.inert=false;locked=false}
}
async function ready(app){
 await app.projectManager.projectReady.fired;
 if(app.isNoProjectSelected||app.project?.isVirtualProject)F.fail('project');
 return app.project;
}
function done(pr,success,undoable){
 screen('Operación completada');
 el(main,'p',success?tr('Operación completada'):tr('No se pudo actualizar el índice.'),success?'signal':'warning');
 if(undoable)btn(main,'Deshacer última operación',()=>undoPanel(pr));
 btn(footer,'Cerrar',dismiss,true);
}
async function undoPanel(pr){
 const entry=await J.history(pr);
 if(!entry)F.fail('none');
 const label=entry.pending?'Reintentar restauración':'Deshacer última operación';
 screen(label);
 el(main,'h3',pr.name);
 el(main,'p',tr('Copia local')+' · '+new Date(entry.date).toLocaleString());
 for(const op of entry.ops)el(main,'div',(op.before===null?'− ':op.after===null?'+ ':'↺ ')+op.path,'card id');
 btn(footer,'Cancelar',dismiss);
 btn(footer,label,async()=>done(pr,await J.undo(pr),false),true);
}
async function snapshot(pr){
 if((await J.history(pr))?.pending){await undoPanel(pr);return null}
 return F.snapshot(pr);
}
function showChanges(ctx,preview,where){
 for(const issue of preview.issues)el(where,'p',message(issue),'error');
 for(const {path,text} of preview.changes){
  const before=ctx.files.get(preview.candidates?.find(c=>c.to===path)?.path??path);
  const card=el(where,'div','','card');
  el(card,'div',(text===null?'− ':before==null?'+ ':'↺ ')+path,'id');
  if(text!==null&&typeof before==='string'&&before!==text){
   const lines=before.split('\n'),next=text.split('\n');
   let count=0;
   for(let i=0;i<Math.max(lines.length,next.length)&&count<12;i++)if(lines[i]!==next[i]){
    const a=lines[i]||'',b=next[i]||'';
    let j=0;while(j<a.length&&a[j]===b[j])j++;
    el(card,'pre','− '+a.slice(Math.max(0,j-50),j+130)+'\n+ '+b.slice(Math.max(0,j-50),j+130));
    count++;
   }
  }
 }
}
function sameSnapshot(a,b){
 if(a.bp!==b.bp||a.files.size!==b.files.size)return false;
 for(const [path,text] of a.files)if(!b.files.has(path)||!F.dataEqual(text,b.files.get(path)))return false;
 return true;
}
async function diagnostic(app){
 const pr=await ready(app),ctx=await snapshot(pr);
 if(!ctx)return;
 const selected=new Set();
 const first=ScriptRepair.plan(ctx);
 screen('Revisar scripts');
 el(main,'h3',tr('Scripts encontrados en commands')+' · '+first.candidates.length);
 if(!first.candidates.length)el(main,'p',tr('No hay scripts que mover.'));
 for(const issue of first.issues)el(main,'p',message(issue),'error');
 for(const file of first.candidates){
  const card=el(main,'div','','card');
  check(card,'Seleccionar',on=>{if(on)selected.add(file.path);else selected.delete(file.path);update()});
  el(card,'div',file.path+' → '+file.to,'id');
  el(card,'p',tr(reasons[file.reason]||'Código auxiliar'));
  for(const [label,refs] of [['Referencias entrantes',file.incoming],['Referencias salientes',file.outgoing]]){
   el(card,'small',tr(label)+' · '+(refs.join(', ')||'—'));
  }
 }
 const details=el(main,'section');
 btn(footer,'Cancelar',dismiss);
 let preview;
 const apply=btn(footer,'Crear copia y aplicar',async()=>{
  if(!preview?.changes.length||preview.issues.length)return;
  const fresh=await F.snapshot(pr);
  if(!sameSnapshot(ctx,fresh))F.fail('changed');
  const result=await J.commit(pr,ctx,preview.changes,preview.changes.map(c=>c.path));
  done(pr,result,true);
 },true);
 function update(){
  details.replaceChildren();apply.disabled=true;
  if(!selected.size)return;
  preview=ScriptRepair.plan({...ctx,selected:[...selected]});
  el(details,'h3',tr('Ver cambios'));
  showChanges(ctx,preview,details);
  el(details,'p',tr('Se guardará una copia local antes de escribir.'));
  apply.disabled=!!preview.issues.length||!preview.changes.length;
 }
 update();
 if(!first.candidates.length)apply.hidden=true;
}
function option(select,value,label){
 const o=el(select,'option',label);o.value=value;
}
function choice(row,ctx,update){
 const card=el(main,'section','','card');
 el(card,'b',row.path);
 el(card,'p',tr('Recomendación')+' · '+tr(kinds[row.kind])+' · '+tr(reasons[row.reason]||'La categoría no está clara. Revisa el destino.'));
 if(row.ambiguous&&reasons[row.reason])el(card,'p',tr('La categoría no está clara. Revisa el destino.'),'warning');
 const select=el(card,'select');select.setAttribute('aria-label',tr('Ruta de destino')+' · '+row.path);
 option(select,'default',tr('Recomendación'));
 if(F.js(row.path)){
  for(const kind of ['script','command','component','molang','generator'])option(select,kind,tr(kinds[kind]));
 }else if(F.supported(row.path))option(select,'function',tr(kinds.function));
 option(select,'manual',tr('Elegir carpeta manualmente'));
 option(select,'skip',tr('Omitir'));
 const category=el(card,'select');
 category.hidden=true;category.setAttribute('aria-label',tr('Componente personalizado'));
 for(const c of ['entity','block','item'])option(category,c,'components/'+c);
 const initial=F.base(F.parent(row.dest));
 if(['entity','block','item'].includes(initial))category.value=initial;
 const field=el(card,'input');field.hidden=true;field.value=F.parent(row.dest);
 field.setAttribute('list','script-dirs');
 field.setAttribute('aria-label',tr('Carpeta del proyecto')+' · '+row.path);
 field.autocapitalize='none';field.spellcheck=false;
 el(card,'small',tr('Ruta de destino'));
 const dest=el(card,'div',row.dest,'id'),notice=el(card,'small');
 function change(){
  const kind=select.value;
  row.skip=kind==='skip';category.hidden=kind!=='component';
  field.hidden=kind!=='manual'&&kind!=='generator';
  row.dest=kind==='default'||row.skip?row.suggested:F.join(!field.hidden?field.value.trim().replace(/\/+$/,''):D.dir(kind,ctx.config,category.value),F.base(row.path));
  dest.textContent=row.skip?'—':row.dest;
  update();
 }
 select.onchange=()=>{
  if(select.value==='generator')field.value=ctx.bp;
  if(select.value==='manual')field.value=F.parent(row.dest);
  change();
 };
 field.oninput=change;category.onchange=change;
 return ()=>{
  notice.className=row.error?'error':row.state==='replace'?'warning':'meta';
  notice.textContent=row.error?tr(messages[row.error]):row.state?tr(row.state==='same'?'Copia idéntica':'Ya existe'):'';
 };
}
async function openOnly(app,item){
 const h=item.handle.getFile?item.handle:await (await core()).detachedScript(item.handle);
 dismiss();
 if(document.querySelector('[data-script-workshop]')?.shadowRoot?.querySelector('dialog[open]'))document.querySelector('[data-script-workshop]').shadowRoot.querySelector('#close').click();
 await app.project.openFile(h,{isTemporary:false});
}
async function preview(app,items,folder,external){
 const pr=await ready(app),ctx=await snapshot(pr);
 if(!ctx)return;
 if(F.isPack(items))F.fail('pack');
 const rows=F.plan(items,ctx,folder);
 // Ordinary scripts need no resource pack scan. A manual switch to the
 // resource pack gets a fresh preview before it can be committed.
 const rp=ctx.roots[1];
 let scannedRP=false;
 async function ensureRP(){
  if(!rp||scannedRP||!rows.some(r=>!r.skip&&r.dest.startsWith(rp+'/')))return false;
  await ctx.scan(rp);scannedRP=true;return true;
 }
 await ensureRP();
 // Preserve arbitrary binary siblings in full folders. Read only colliding files.
 const hydrate=async paths=>{
  for(const path of paths)if(ctx.files.get(path)===null){
   const data=await J.current(pr,path);
   if(data===null)F.fail('changed',path);
   ctx.files.set(path,data);
  }
 };
 await hydrate(rows.map(r=>r.dest));
 let plan=F.evaluate(rows,ctx);
 if(folder&&items.length===1&&!plan.replace.length&&!plan.issues.length&&!plan.warnings.length){
  if(!plan.changes.length)return;
  if(!await J.commit(pr,ctx,plan.changes))F.fail('index');
  return;
 }
 screen('Revisar destinos');
 el(main,'h3',pr.name+' · '+rows.length);
 const dirs=el(main,'datalist');dirs.id='script-dirs';
 for(const name of new Set([...ctx.roots,...ctx.dirs]))option(dirs,name,name);
 const render=rows.map(row=>choice(row,ctx,update));
 const alerts=el(main,'div');
 const approve=check(main,'Confirmar reemplazo',()=>{apply.disabled=!allowed()});
 el(main,'small',tr('Se guardará una copia local antes de escribir.'));
 btn(footer,'Cancelar',dismiss);
 if(external&&items.length===1)btn(footer,'Abrir sin importar',()=>openOnly(app,items[0]));
 const apply=btn(footer,'Importar archivos',async()=>{
  if(!allowed())return;
  if(pr!==app.project)F.fail('changed');
  if(await ensureRP()){
   await hydrate(rows.map(r=>r.dest));
   update();
   return;
  }
  await hydrate(plan.replace);
  const latest=F.evaluate(rows,ctx);
  if(latest.issues.length||latest.replace.some(path=>!plan.replace.includes(path)))F.fail('changed');
  const result=await J.commit(pr,ctx,latest.changes,approve.checked?latest.replace:[]);
  done(pr,result,true);
 },true);
 function allowed(){return plan.changes.length&&!plan.issues.length&&(!plan.replace.length||approve.checked)}
 function update(){
  plan=F.evaluate(rows,ctx);alerts.replaceChildren();
  render.forEach(draw=>draw());
  approve.checked=false;approve.parentNode.hidden=!plan.replace.length;
  if(plan.replace.length)el(alerts,'p',tr('Reemplazar archivos existentes')+' · '+plan.replace.join(', '),'warning');
  if(plan.warnings.length)el(alerts,'p',tr('Revisa los módulos que faltan')+' · '+plan.warnings.map(i=>i.path).join(', '),'warning');
  apply.disabled=!allowed();
 }
 update();
}
async function route(app,handles,options={}){
 const list=Array.from(handles||[]).filter(Boolean);
 const folders=list.some(h=>h.kind==='directory'||h.webkitRelativePath);
 if(!list.length||!folders&&!list.some(h=>F.supported(h.name)))return false;
 if(!options.direct&&list.some(h=>/\.(mcpack|mcaddon|brproject|zip|bbmodel)$/i.test(h.name)))return false;
 if(busy())return true;
 if(!options.direct&&app.isNoProjectSelected)return false;
 // Let bridge open entire projects and packs without scanning their assets or
 // applying the batch size limit. A folder drop inside a pack is never a move.
 for(const h of list)if(h.kind==='directory'&&h.getFileHandle){
  for(const name of ['config.json','manifest.json']){
   const found=await h.getFileHandle(name).catch(()=>null);
   if(found){
    if(!options.direct&&!options.folder)return false;
    report({code:'pack'});return true;
   }
  }
 }
 let handled=true;
 await run(async()=>{
  await app.projectManager.projectReady.fired;
  for(const h of list)await h.setupDone?.fired;
  const items=await F.collect(list);
  if(!items.some(i=>F.supported(i.path))||F.isPack(items)){
   if(!options.direct&&!options.folder){handled=false;return}
   F.fail(F.isPack(items)?'pack':'select');
  }
  if(app.isNoProjectSelected&&items.length===1){
   screen('Archivo externo');
   el(main,'p',items[0].path);
   btn(footer,'Cancelar',dismiss);
   btn(footer,'Abrir sin importar',()=>openOnly(app,items[0]),true);
   return;
  }
  await preview(app,items,options.folder,options.external!==false);
 });
 return handled;
}
async function explorer(app,wrapper,handles){
 const pr=app.project,path=wrapper.path;
 if(!path||!pr||app.isNoProjectSelected||!path.startsWith(pr.projectPath+'/'))return false;
 const folder=pr.relativePath(path).replace(/\/$/,'');
 if(![CreationFiles.root(pr,'BP'),CreationFiles.root(pr,'RP')].some(base=>base&&(folder===base||folder.startsWith(base+'/'))))return false;
 const handled=await route(app,handles,{folder,external:false});
 if(handled)await wrapper.refresh();
 return handled;
}
async function guess(handle,config,pr){
 await handle.setupDone?.fired;
 const file=await handle.getFile();
 const text=file.size<=F.limit.one?await file.text():'';
 const path=file.webkitRelativePath||handle.name;
 let dest;
 if(pr&&!pr.isVirtualProject&&window.CreationFiles?.root(pr,'BP')){
  const ctx=await F.snapshot(pr);
  dest=F.parent(F.plan([{path,text}],ctx)[0].dest);
 }else dest=D.classify({path,text,config:config?.get?.()}).dir;
 return config?.resolvePackPath?.(undefined,dest)??dest;
}
function picker(app,directory){
 if(busy())return;
 const input=document.createElement('input');input.type='file';input.multiple=true;input.hidden=true;
 if(directory)input.webkitdirectory=true;else input.accept='.js,.ts,.mcfunction';
 document.body.append(input);
 input.oncancel=()=>input.remove();
 input.onchange=async()=>{
  const files=Array.from(input.files);input.remove();
  if(files.length&&!await route(app,files,{direct:true,external:false}))report({code:'select'});
 };
 input.click();
}
async function folder(app){
 if(busy())return;
 if(window.AndroidExport?.pickScriptFolder||window.pickScriptFolder){
  if((window.pickScriptFolder||AndroidExport.pickScriptFolder)()===false)report({code:'busy'});return;
 }
 if(!window.BridgeWorkspace?.supported)return picker(app,true);
 try{await route(app,[await showDirectoryPicker({mode:'read'})],{direct:true,external:false})}
 catch(e){if(e.name!=='AbortError')report(e)}
}
async function receive(list,source='view'){
 if(!list){report({code:'unreadable'});return}
 if(!list.length)return;
 try{
  if(busy())F.fail('busy');
  const app=await (await core()).A.getApp();
  const files=list.map(({path,base64})=>{
   const data=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
   const f=new File([data],F.base(path));
   if(path!==f.name)Object.defineProperty(f,'webkitRelativePath',{value:path});
   return f;
  });
  if(!await route(app,files,{direct:true,external:source==='view'}))F.fail('select');
 }catch(error){report(error)}
}
globalThis.ScriptImport=Object.freeze({route,explorer,guess,receive,close,busy,pick:app=>picker(app,false),folder,
 review:app=>run(()=>diagnostic(app)),undo:app=>run(async()=>undoPanel(await ready(app)))});
})();
