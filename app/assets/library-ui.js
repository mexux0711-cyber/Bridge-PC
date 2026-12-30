// Superior Bridge · IMe and Hirxs · GPL-3.0
// Shared by the workshop, file menu, texture editor and Entity Designer.
// All untrusted fields are displayed as text. There is no HTML or script preview.
import * as Core from './library-core.js';
import * as Store from './library-store.js';
import {parse} from './quality-core.js';
import {modelRows,binary,namedKinds} from './library-core-graph.js';
import {choices,selectable,soundTable} from './library-ai.js';
function t(en,es){
 const code=globalThis.BridgeLocale?.code;
 if(code==='es')return es;
 if(!code||code==='en')return en;
 return globalThis.MobileLanguages?.strings?.[code]?.[es]??globalThis.SuperiorBedrock?.translate?.(en,es)??en;
}
const tr=k=>BridgeLocale.text(k);
const types={
 model:['Model','Modelo'],texture:['Texture','Textura'],animation:['Animation','Animación'],sound:['Sound','Sonido'],
 particle:['Particle','Partícula'],entity:['Entity','Entidad'],block:['Block','Bloque'],item:['Item','Objeto'],
 'json-ui':['JSON UI','JSON UI'],ddui:['DDUI','DDUI'],script:['Script','Script']
};
const kind=type=>types[type]?t(...types[type]):type;
const explanations={
 invalid:['Check the fields and file format.','Revisa los campos y el formato del archivo.'],
 corrupt:['The files or their checksums do not match. Get another copy.','Los archivos o sus huellas no coinciden. Consigue otra copia.'],
 unsafe:['Check for private data, invalid names or unsafe paths.','Revisa si hay datos privados, nombres no válidos o rutas inseguras.'],
 limit:['This selection is too large. Try fewer or smaller files.','La selección es demasiado grande. Prueba con menos archivos o con archivos más pequeños.'],
 unsupported:['This format is not supported.','Este formato no es compatible.'],
 script:['Review the scripts first.','Revisa los scripts antes.'],
 behavior:['This behavior is incomplete or incompatible. Review its nodes in Entity Designer before copying.','Este comportamiento está incompleto o no es compatible. Revisa sus nodos en Entity Designer antes de copiarlo.'],
 changed:['A file changed. Reopen this view to compare again.','Un archivo cambió. Abre esta vista de nuevo para comparar.'],
 restore:['Complete the previous recovery first.','Primero completa la recuperación anterior.'],
 rollback:['Recovery is pending. Reopen Library to restore the files.','Hay una recuperación pendiente. Vuelve a abrir Biblioteca para restaurar los archivos.'],
 conflict:['A name or version is in use. Keep the original and choose another.','Este nombre o versión ya está en uso. Conserva el original y elige otro.'],
 open:['Save and close the affected editors first.','Guarda y cierra primero los editores afectados.'],
 busy:['Wait for the current operation to finish.','Espera a que termine la operación en curso.'],
 empty:['Nothing to copy yet.','Todavía no hay nada para copiar.'],
 missing:['Check the referenced files and project packs.','Revisa los archivos vinculados y los paquetes del proyecto.'],
 identifier:['Use a valid namespace and identifier.','Usa un namespace y un identificador válidos.'],
 space:['Make room for the copy and undo history.','Libera espacio para la copia y el historial de deshacer.'],
 offline:['Could not download this version. Your saved resources are still available.','No se pudo descargar esta versión. Tus recursos guardados siguen disponibles.']
};
function error(e){
 if(e.entity)return e.message;
 const code=e.name==='QuotaExceededError'?'space':e.code;
 if(e.name==='AbortError')return t('Cancelled','Cancelado');
 return t(...(explanations[code]||explanations.invalid))+(e.path?' · '+e.path:'');
}
function element(p,tag,label='',cls=''){
 const node=document.createElement(tag);
 node.className=cls;node.textContent=label;p.append(node);return node;
}
const line=p=>element(p,'div','','tools');
function fold(p,title){
 const section=element(p,'details');element(section,'summary',title);return section;
}
function field(p,title,value='',key='',max=80){
 const l=element(p,'label',title),input=element(l,'input');
 input.value=value;input.maxLength=max;input.name=key;input.autocomplete='off';return input;
}
function select(p,title,options,value){
 const l=element(p,'label',title),input=element(l,'select');
 for(const [id,name] of options)element(input,'option',name).value=id;
 input.value=value??options[0]?.[0];return input;
}
function check(p,text,checked=false){
 const l=element(p,'label','','check'),box=element(l,'input');
 box.type='checkbox';box.checked=checked;element(l,'span',text);return box;
}
function assertion(ok,code){if(!ok)throw Object.assign(Error(code),{code})}
const size=n=>n<1024?n+' B':(n/1024).toFixed(1)+' KiB';
const textOf=bytes=>new TextDecoder().decode(bytes);
const nextVersion=v=>v?.replace(/\d+$/,n=>String(+n+1));
const dots=rows=>rows.map(r=>[r,r]);
async function download(blob,name){
 if(globalThis.BridgePC?.saveDownload)return BridgePC.saveDownload(blob,name);
 if(globalThis.AndroidSaveDownload)return AndroidSaveDownload(blob,name);
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000);return true;
}
function diff(p,path,a,b){
 const panel=fold(p,(a?'↔ ':'+ ')+path+' · '+size(b?.length||0));
 panel.ontoggle=()=>{
  panel.querySelector('.diff')?.remove();
  if(!panel.open)return;
  const grid=element(panel,'div','','diff');
  for(const [i,raw] of [a,b].entries()){
   const side=element(grid,'div');
   element(side,'b',i?t('After','Después'):t('Before','Antes'));
   if(!raw||binary(path)){element(side,'p',raw?size(raw.length):'—');continue}
   const pre=element(side,'pre',textOf(raw.subarray(0,32768)));
   if(raw.length>32768)element(side,'small',t('First 32 KiB only','Solo los primeros 32 KiB'));
   if(a&&b){
    let first=0;while(first<a.length&&first<b.length&&a[first]===b[first])first++;
    if(first>32768)pre.textContent='…\n'+textOf(raw.subarray(Math.max(0,first-512),first+16384));
   }
  }
 };
}
export async function open(pr,{source=pr?'project':'local',path,file,pick}={}){
 const host=element(document.body,'div');host.dataset.sbLibrary='';host.toggleAttribute('data-dark',document.body.classList.contains('dark'));
 const root=host.attachShadow({mode:'open'});
 for(const href of ['/workshop.css','/entity-view.css','/library.css']){
  const link=element(root,'link');link.rel='stylesheet';link.href=href;
 }
 const dialog=element(root,'dialog'),header=element(dialog,'header'),title=element(header,'div',tr('Biblioteca'));
 dialog.setAttribute('aria-label',title.textContent);
 const close=element(header,'button','×');close.id='close';close.setAttribute('aria-label',tr('Cerrar'));
 const nav=element(dialog,'nav'),main=element(dialog,'main'),footer=element(dialog,'footer');
 footer.setAttribute('role','status');
 let finished;
 const promise=new Promise(resolve=>finished=resolve);
 let back,job,ctx,prefs,history,pendingTags,changed=false,closed=false,scope=source,filters={},page=0;
 let cleanup=[],view,thumbQueue;
 const target=String(pr?.config.get()?.targetVersion||'');
 const aiPick=/^ai-(?:entity|item|sound|particle|animation)$/.test(pick)?pick.slice(3):'';
 const release=()=>{
  view?.abort();view=new AbortController();
  for(const f of cleanup.splice(0))f();
 };
 function finish(value){
  if(closed)return;
  release();closed=true;dialog.close();host.remove();delete globalThis.SBLibraryDialog;
  finished(pick?value:changed);
 }
 function exit(backwards){
  if(job)job.abort();
  else if(backwards&&back)run(back);
  else finish();
 }
 close.onclick=()=>exit(false);
 dialog.oncancel=e=>{e.preventDefault();exit(true)};
 globalThis.SBLibraryDialog={close(){exit(true);return true}};
 function status(msg,err=false){footer.textContent=msg;footer.className=err?'warning':''}
 const progress=(a,b)=>status(t('Processing','Procesando')+' · '+a+(b?' / '+b:''));
 async function run(fn){
  if(job||closed)return;
  job=new AbortController();
  main.inert=nav.inert=true;close.textContent=t('Cancel','Cancelar');close.className='cancel';
  status(t('Working…','Procesando…'));
  try{
   if(pendingTags)await pendingTags;
   if(job.signal.aborted)throw new DOMException('','AbortError');
   const result=await fn(job.signal);
   if(typeof result==='string')status(result);
   else status('');
  }catch(e){status(error(e),true);if(!main.childElementCount)button(main,tr('Biblioteca'),browse)}
  finally{job=null;main.inert=nav.inert=false;close.textContent='×';close.className=''}
 }
 function button(p,label,fn,cls='',id){
  const b=element(p,'button',label,cls);if(id)b.dataset.action=id;
  b.onclick=()=>run(fn);return b;
 }
 function clear(previous){
  release();back=previous;nav.hidden=!!previous;main.replaceChildren();main.scrollTop=0;
  if(previous)button(main,'‹ '+t('Back','Volver'),previous,'crumb','back');
 }
 async function scan(signal,fresh=false){
  if(pr&&(!ctx||fresh))ctx=await Core.scan(pr,{signal,progress});
  return ctx;
 }
 async function readPackage(row,signal,extra=[]){
  if(row.path)return Core.collect(await scan(signal),row.path,{signal,extra,progress});
  let blob;
  if(row.file){
   const existing=(await Store.history(row.id)).find(r=>r.hash===row.hash);
   blob=existing?await Store.load(existing):await Store.fetchResource(row,signal,progress);
  }else blob=await Store.load(row);
  const pkg=await Core.decode(blob,{signal});
  for(const k of ['id','name','type','identifier','version','target','author','license','description'])assertion(row[k]===pkg.manifest[k],'corrupt');
  return pkg;
 }
 const key=row=>row.path?'project:'+ctx.origin+':'+row.path:row.id;
 async function browse(signal){
  if(!pr&&scope==='project')scope='local';
  if(pr&&!pick)history=await Core.history(pr);
  prefs=await Store.preferences();
  const rows=scope==='project'?(await scan(signal)).items:scope==='local'?await Store.list():(await Store.community(signal)).items;
  clear();nav.replaceChildren();
  for(const [value,label] of [['project',tr('Este proyecto')],['local',tr('Mi biblioteca')],['community',tr('Comunidad')]]){
   if(!pr&&value==='project')continue;
   button(nav,label,s=>{scope=value;filters={};page=0;return browse(s)},scope===value?'active':'',value);
  }
  if(history){
   const restore=history.pending?t('Recover interrupted copy','Recuperar copia interrumpida'):t('Undo last copy','Deshacer la última copia');
   button(main,'↶ '+restore,()=>reviewUndo(restore),'flat','undo');
   if(history.pending)element(main,'p',t('Recover before adding anything else.','Recupera antes de añadir otra copia.'),'warning');
  }
  const allowed=aiPick?[aiPick]:pick==='model'?['entity','model']:pick==='entity'?['model','texture','animation','entity']:pick==='texture'?['texture','entity','block','item']:pick==='animation'?['animation','entity']:pick==='geometry'?['model','entity','block']:Object.keys(types);
  const bar=line(main),search=field(bar,t('Name, identifier or tag','Nombre, identificador o etiqueta'),filters.query||'','search');
  const type=select(bar,t('Type','Tipo'),[['',t('All','Todos')],...allowed.map(k=>[k,kind(k)])],filters.type);
  const refinement=fold(main,t('Filters and sorting','Filtros y orden'));
  const more=line(refinement),unique=k=>[['',t('All','Todos')],...dots([...new Set(rows.map(r=>r[k]).filter(Boolean))].sort(Store.compare))];
  const origin=select(more,t('Original project','Proyecto original'),unique('origin'),filters.origin);
  const version=select(more,t('Version','Versión'),unique('version'),filters.version);
  const order=select(more,t('Order','Orden'),[['',t('Name','Nombre')],['recent',t('Recently opened','Abiertos recientemente')],['favorite',t('Favorites','Favoritos')]],filters.order);
  const compatible=target&&check(refinement,t('Declared target ≤ ','Objetivo declarado ≤ ')+target,filters.compatible);
  const grid=element(main,'div','','shelf'),pager=line(main);
  let generation=0;
  const thumbs=[];
  function draw(reset){
   if(reset)page=0;
   filters={query:search.value,type:type.value,origin:origin.value,version:version.value,order:order.value,compatible:!!compatible?.checked};
   const q=search.value.toLowerCase().trim();
   const pref=r=>prefs.get(key(r))||{};
   const result=rows.filter(r=>allowed.includes(r.type)&&(!type.value||r.type===type.value)&&(!origin.value||origin.value===r.origin)&&
    (!version.value||version.value===r.version)&&(!compatible?.checked||r.target&&Store.compare(r.target,target)<=0)&&
    (!q||[r.name,r.identifier,r.id,r.path,r.author,...(pref(r).tags||[])].join(' ').toLowerCase().includes(q))&&
    (order.value!=='favorite'||pref(r).favorite)&&(order.value!=='recent'||pref(r).recent));
   result.sort((a,b)=>order.value==='recent'?pref(b).recent-pref(a).recent:Store.compare(a.name,b.name));
   grid.replaceChildren();pager.replaceChildren();
   const token=++generation;
   thumbs.splice(0).forEach(url=>URL.revokeObjectURL(url));
   const pages=Math.ceil(result.length/12);
   page=Math.min(page,Math.max(0,pages-1));
   if(!result.length)element(grid,'p',t('No matches. Try another filter or save a project resource here.','Sin resultados. Prueba otro filtro o guarda aquí un recurso del proyecto.'));
   for(const r of result.slice(page*12,page*12+12)){
    const card=button(grid,'',s=>details(r,s),'entry');
    card.dataset.path=r.path||r.identifier;
    const badge=element(card,'span',({entity:'♙',model:'◈',animation:'▷',sound:'♫',texture:'▦',block:'◇',particle:'✧',item:'◆'})[r.type]||'{ }','badge');
    const info=element(card,'span');element(info,'small',kind(r.type)+' · '+(r.version||'—'));
    element(info,'b',(pref(r).favorite?'★ ':'')+r.name);element(info,'small',r.identifier||r.id);
    if(pref(r).tags?.length)element(info,'small',pref(r).tags.join(' · '),'info');
    if(!r.file&&((r.path&&/\.png$/i.test(r.path))||r.thumbnail&&r.size<3*1048576)){
     const signal=view.signal;
     thumbQueue=Promise.resolve(thumbQueue).then(async()=>{
      if(signal.aborted||generation!==token)return;
      const data=r.path?await Core.read(ctx,r.path):(await readPackage(r,signal)).files.get(r.thumbnail);
      if(signal.aborted||generation!==token||!data||!pngSafe(data,1024))return;
      const url=URL.createObjectURL(new Blob([data],{type:'image/png'}));
      thumbs.push(url);badge.replaceChildren();element(badge,'img').src=url;
     }).catch(()=>{});
    }
   }
   if(page)button(pager,'‹',()=>{page--;draw();main.scrollTop=0});
   element(pager,'small',result.length+(pages>1?' · '+(page+1)+' / '+pages:''));
   if(page+1<pages)button(pager,'›',()=>{page++;draw();main.scrollTop=0});
  }
  cleanup.push(()=>thumbs.forEach(url=>URL.revokeObjectURL(url)));
  for(const input of [search,type,origin,version,order,compatible])if(input)input.oninput=()=>draw(true);
  draw();
  const tools=line(main);
  if(scope==='project'){
   if(ctx.blocked.length)element(main,'p',t('Skipped unreadable or oversized files','Archivos ilegibles o demasiado grandes omitidos')+' · '+ctx.blocked.length,'warning');
   button(tools,t('Rescan','Volver a buscar'),s=>{ctx=null;return browse(s)},'flat');
  }
  if(scope==='community'){
   element(main,'p',t('Open a reviewed entry to load it. Save it for offline use.','Abre una propuesta revisada para cargarla. Guárdala para usarla sin conexión.'));
   button(tools,t('Update index','Actualizar índice'),async s=>{await Store.community(s,true);await browse(s)},'flat');
  }
  if(scope==='local'){
   const input=element(tools,'input');input.type='file';input.hidden=true;input.accept='.brresource.json,.brlibrary,.json,application/json,application/octet-stream';
   input.onchange=()=>{const f=input.files[0];input.value='';if(f)run(s=>importFile(f,s))};
   element(tools,'button',t('Import or restore','Importar o restaurar')).onclick=()=>input.click();
   button(tools,t('Back up library','Respaldar biblioteca'),async s=>{await download(await Store.backup(s,progress),'Superior-Bridge.brlibrary')},'flat','backup');
  }
 }

 function pngSafe(data,max=2048){
  if(!data||data.length<33)return false;
  const v=new DataView(data.buffer,data.byteOffset,data.byteLength);
  return v.getUint32(0)===0x89504e47&&v.getUint32(16)<=max&&v.getUint32(20)<=max;
 }
 function objectUrl(data,type){
  const u=URL.createObjectURL(new Blob([data],{type}));
  cleanup.push(()=>URL.revokeObjectURL(u));return u;
 }
 function preview(pkg){
  const {manifest:m,files}=pkg,area=element(main,'section','','preview');
  const geometry=[],clips=[];
  const doc=p=>parse(textOf(files.get(p))).doc;
  let scale=1;
  for(const path of files.keys()){
   if(path===m.root&&m.type==='entity'){
    const component=doc(path)?.['minecraft:entity']?.components?.['minecraft:scale'];
    const value=Number(component?.value??component);if(value>0&&Number.isFinite(value))scale=value;
   }
   if(path.startsWith('RP/models/'))geometry.push(...modelRows(doc(path)).filter(g=>g?.description?.identifier&&Array.isArray(g.bones)));
   if(path.startsWith('RP/animations/'))clips.push(...Object.entries(doc(path)?.animations||{}));
  }
  const choices=line(area);
  const model=geometry.length>1?select(choices,kind('model'),geometry.map((g,i)=>[i,g.description.identifier])):null;
  const selected=()=>({geometry:geometry[Number(model?.value||0)],scale,name:m.name});
  const path=m.thumbnail||m.root;
  let image;
  if(/\.png$/i.test(path)&&pngSafe(files.get(path))){
   image=element(area,'img');image.alt=m.name;image.src=objectUrl(files.get(path),'image/png');
  }
  if(m.type==='sound'){
   const audio=element(area,'audio');
   audio.controls=true;audio.preload='none';
   audio.src=objectUrl(files.get(m.root),/ogg$/i.test(m.root)?'audio/ogg':/wav$/i.test(m.root)?'audio/wav':'audio/mpeg');
   cleanup.push(()=>{audio.pause();audio.removeAttribute('src');audio.load()});
  }
  if(geometry.length){
   const load=button(area,t('Preview in 3D','Vista previa en 3D'),async()=>{
    await import('./entity-view.js');
    if(image)await image.decode();
    load.remove();if(image)image.hidden=true;
    const clip=clips.length?select(choices,kind('animation'),[['',t('Rest pose','En reposo')],...clips.map(([k],i)=>[i,k])]):null;
    const v=SuperiorEntityView.mount(element(area,'div','','viewer'),{t});
    cleanup.push(()=>v.dispose());
    const update=()=>v.update({...selected(),texture:image||null,animation:clip?.value?clips[+clip.value][1]:null});
    if(model)model.onchange=update;
    if(clip)clip.onchange=update;
    update();
   },'','preview');
  }
  if(!binary(m.root)){
   const data=files.get(m.root);
   if(m.type==='animation'){
    const motions=doc(m.root)?.animations||{};
    for(const [key,clip] of Object.entries(motions).slice(0,24))element(area,'small',key+' · '+Object.keys(clip?.bones||{}).length+' '+t('bones','huesos'));
   }
   if(m.type==='particle')element(area,'small',Object.keys(doc(m.root)?.particle_effect?.components||{}).join(' · '));
   if(m.type==='json-ui')element(area,'small',Object.keys(doc(m.root)||{}).slice(0,20).join(' · '));
   diff(area,m.root,null,data);
  }
  if(pick==='model'){
   if(geometry.length)button(area,t('Compare at this scale','Comparar a esta escala'),()=>finish(selected()),'primary','select');
   else element(area,'p',t('A local cube model is needed to compare.','Para comparar se necesita un modelo local de cubos.'),'warning');
  }else if(pick&&!aiPick){
   const paths=[...files.keys()].filter(p=>{
    if(pick==='geometry')return /^RP\/models\/.*\.json$/i.test(p);
    if(pick==='animation')return /^RP\/animations\/.*\.json$/i.test(p);
    return /\.png$/i.test(p)||pick==='entity'&&/^RP\/(?:animations|models)\/.*\.json$/i.test(p);
   });
   const selects=paths.map(p=>check(area,p,pick==='entity'||p===paths[0]));
   if(paths.length)button(area,t('Use selection','Usar selección'),()=>{
    const data=paths.filter((p,i)=>selects[i].checked).map(p=>new File([files.get(p)],p.split('/').pop(),{type:p.endsWith('.png')?'image/png':'application/json'}));
    assertion(data.length&&(pick!=='texture'||data.length===1),'invalid');finish(data);
   },'primary','select');
   else element(area,'p',t('No compatible files here.','Aquí no hay archivos compatibles.'));
  }
 }
 function inventory(pkg,parent){
  const m=pkg.manifest;
  if(m.requirements.length)element(parent,'p',t('Review required','Requiere revisión')+' · '+m.requirements.join(' · '),'warning');
  const files=fold(parent,t('Included files','Archivos incluidos')+' · '+m.files.length+' · '+size(m.files.reduce((n,f)=>n+f.size,0)));
  for(const f of m.files){
   const panel=fold(files,f.path+' · '+size(f.size));element(panel,'small','SHA-256 · '+f.sha256);
   if(!binary(f.path)){
    panel.ontoggle=()=>{
     panel.querySelector('pre')?.remove();
     if(panel.open)element(panel,'pre',textOf(pkg.files.get(f.path)));
    };
   }
  }
  const label={
   local:t('Included','Incluido'),shared:t('Shared','Compartido'),vanilla:'Minecraft',external:t('External','Externo'),
   missing:t('Missing','Falta'),optional:t('Optional','Opcional'),dynamic:t('Dynamic','Dinámico')
  };
  const warnings=m.dependencies.filter(d=>!['local','shared','vanilla'].includes(d.kind));
  if(warnings.length)element(parent,'p',t('Some links need review. Copies may need additional resources.','Revisa los vínculos. La copia podría necesitar otros recursos.')+' · '+warnings.length,'warning');
  if(m.dependencies.length){
   const links=fold(parent,t('Dependencies','Dependencias')+' · '+m.dependencies.length);
   links.ontoggle=()=>{
    if(!links.open||links.childElementCount>1)return;
    for(const d of m.dependencies)element(links,'small',label[d.kind]+' · '+d.from+' → '+(d.path||d.ref),warnings.includes(d)?'warning':'');
   };
  }
 }
 async function details(row,signal,pkg,extra=[],metadata){
  pkg??=await readPackage(row,signal,extra);
  const m=pkg.manifest;
  const globalKey=row.path?key(row):m.id;
  let pref=await Store.mark(globalKey,{recent:Date.now()});
  const versions=await Store.history(m.id),latest=versions[0];
  const local=!!row.key,own=!!row.path;
  clear(browse);
  element(main,'h3',m.name);element(main,'small',kind(m.type)+' · '+m.identifier+' · '+m.version+(m.target?' · Bedrock '+m.target:''));
  for(const label of [m.description,[m.credits?.startsWith(m.author+' · ')?'':m.author,m.credits,m.license].filter(Boolean).join(' · ')])if(label)element(main,'p',label);
  preview(pkg);inventory(pkg,main);
  const actions=line(main);
  if(pr&&aiPick){
   const ids=selectable(pkg);
   if(!ids.length)element(main,'p',aiPick==='sound'?
    t('This audio file has no sound event. Define it in sound_definitions.json first.','Este archivo de audio no tiene evento. Defínelo primero en sound_definitions.json.'):
    t('Choose a resource pack animation.','Elige una animación del paquete de recursos.'),'warning');
   else{
    const id=select(actions,kind(aiPick),dots(ids));
    if(own)button(actions,t('Use selection','Usar selección'),()=>finish({type:aiPick,id:id.value,copied:false}),'primary','select');
    else{
     element(main,'p',t('First add the resource to the project. It will stay there even if you cancel editing the behavior.','Añade primero el recurso al proyecto. Permanecerá allí aunque canceles la edición del comportamiento.'));
     button(actions,t('Use an independent copy','Usar una copia independiente'),s=>customize(pkg,row,s,{pickId:id.value}),'primary','use');
    }
   }
  }
  if(pr&&!pick&&!own)button(actions,t('Use an independent copy','Usar una copia independiente'),s=>customize(pkg,row,s),'primary','use');
  if(!pr&&!pick)element(main,'p',t('Open a destination project to use this resource.','Abre el proyecto de destino para usar este recurso.'));
  const tags=fold(main,t('Tags and favorites','Etiquetas y favoritos'));
  const favorite=check(tags,t('Favorite','Favorito'),pref.favorite);
  const tag=field(tags,t('Comma-separated tags','Etiquetas separadas por comas'),pref.tags?.join(', ')||'','tags',440);
  // A preference transaction must not make the adjacent credit fields inert.
  // Keep those inputs editable while saving tags and serialize later operations
  // so the first resource version inherits only the committed preferences.
  const saveTags=element(tags,'button',tr('Guardar'));
  saveTags.onclick=async()=>{
   if(pendingTags||job||closed)return;
   try{
    const values=[...new Set(tag.value.split(',').map(v=>v.trim()).filter(Boolean))];
    assertion(values.length<=12&&values.every(v=>v.length<=36),'limit');
    tags.inert=true;status(t('Working…','Procesando…'));
    pendingTags=Store.mark(globalKey,{favorite:favorite.checked,tags:values});
    pref=await pendingTags;
    if(!closed&&!job)status(t('Saved','Guardado'));
   }catch(e){if(!closed)status(error(e),true)}
   finally{pendingTags=null;tags.inert=false}
  };
  let get=()=>pkg;
  if(own){
   const form=fold(main,t('Name, version and credits','Nombre, versión y créditos'));
   form.open=true;
   const inputs={},fields=element(form,'div','','fields');
   const past=latest&&!metadata?latest:null;
   const defaults=metadata||{...m,version:nextVersion(latest?.version)||m.version};
   if(past)for(const key of ['author','license','credits','description'])defaults[key]||=past[key]||'';
   for(const [k,title,max] of [
    ['name',t('Name','Nombre'),80],['version',t('Library version','Versión de biblioteca'),32],
    ['author',t('Author','Autor'),90],['license',t('License','Licencia'),120],
    ['credits',t('Credits','Créditos'),500],['description',t('Description','Descripción'),500]
   ])inputs[k]=field(fields,title,defaults[k],k,max);
   for(const key of ['author','credits','license'])if(m[key])inputs[key].readOnly=true;
   const thumb=select(form,t('Thumbnail','Miniatura'),[['',t('None','Ninguna')],...dots([...pkg.files.keys()].filter(p=>/\.png$/i.test(p)))],defaults.thumbnail||'');
   const values=()=>Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.readOnly?m[k]:v.value.trim()]));
   get=()=>({files:pkg.files,manifest:{...m,...values(),thumbnail:thumb.value}});
   const associate=fold(main,t('Attach other project files','Vincular otros archivos del proyecto'));
   element(associate,'p',t('Choose only files needed by this resource. Dynamic references still require a manual check.','Elige solo archivos necesarios. Las referencias dinámicas requieren revisión manual.'));
   const filter=field(associate,t('Find a file','Buscar un archivo')),list=element(associate,'div');
   const selection=new Set(extra);
   const update=()=>{
    list.replaceChildren();
    for(const f of ctx.items.filter(r=>(!pkg.files.has(r.path)||extra.includes(r.path))&&r.path.toLowerCase().includes(filter.value.toLowerCase())).slice(0,40)){
     const box=check(list,f.path,selection.has(f.path));box.onchange=()=>box.checked?selection.add(f.path):selection.delete(f.path);
    }
   };
   filter.oninput=update;associate.ontoggle=update;
   button(associate,t('Review included files','Revisar archivos incluidos'),s=>details(row,s,null,[...selection],{...values(),thumbnail:thumb.value}));
  }
  const tools=line(main);
  if(!local)button(own?tools:actions,tr('Guardar en mi biblioteca'),async s=>{
   const data=get(),blob=await Core.encode(data,{signal:s});
   const saved=await Store.save(blob,data.manifest,s);
   if(own&&!versions.length)await Store.mark(saved.id,{tags:pref.tags||[],favorite:!!pref.favorite,recent:pref.recent});
   scope='local';page=0;filters={};await browse(s);return t('Saved for offline use','Guardado para usar sin conexión');
  },own?'primary':'','save');
  button(tools,t('Share or download','Compartir o descargar'),s=>share(get(),row,s),'','share');
  if(local){
   button(tools,t('Remove from library','Quitar de la biblioteca'),async s=>{
    if(!confirm(t('Remove all saved versions? Project copies will stay intact.','¿Quitar todas las versiones guardadas? Las copias del proyecto se conservarán.')))return;
    await Store.remove(row);return browse(s);
   },'flat','remove');
  }
  if(versions.length){
   const previous=fold(main,t('Saved versions','Versiones guardadas')+' · '+versions.length);
   for(const older of versions){
    const group=line(previous);element(group,'span',older.version+' · '+size(older.size));
    button(group,t('Compare','Comparar'),async s=>{
     const other=await readPackage(older,s),now=get();
     clear(sig=>details(row,sig,pkg,extra,now.manifest));
     element(main,'h3',older.version+' → '+now.manifest.version);
     const bytes=o=>new TextEncoder().encode(JSON.stringify(o,null,2));
     diff(main,'manifest',bytes(other.manifest),bytes(now.manifest));
     for(const p of new Set([...other.files.keys(),...now.files.keys()])){
      if(other.manifest.files.find(f=>f.path===p)?.sha256!==now.manifest.files.find(f=>f.path===p)?.sha256)diff(main,p,other.files.get(p),now.files.get(p));
     }
    },'flat');
    if(local&&older.key!==row.key)button(group,t('Restore','Restaurar'),async s=>{await readPackage(older,s);await Store.activate(older);await browse(s)},'','restore-version');
   }
  }
 }
 async function share(pkg,row,signal){
  const data={manifest:{...pkg.manifest,origin:''},files:pkg.files};
  const blob=await Core.encode(data,{signal});
  clear(s=>details(row,s,pkg,[],pkg.manifest));
  const m=data.manifest;
  element(main,'h3',m.name+' · '+m.version);
  element(main,'p',t('Check every file and credit. Only share work you have permission to distribute. The original project name, history and preferences are excluded. Nothing is posted automatically.','Revisa los archivos y créditos. Comparte solo lo que puedas distribuir. Se excluyen el nombre del proyecto, el historial y las preferencias. Nada se publica automáticamente.'));
  element(main,'small',size(blob.size)+' · SHA-256 '+await Store.sha(await blob.arrayBuffer()));
  inventory(data,main);
  element(fold(main,'manifest'),'pre',JSON.stringify(m,null,2));
  const reviewed=check(main,t('I checked the files and permissions.','Revisé los archivos y permisos.'));
  const b=button(main,t('Download','Descargar')+' .brresource.json',async()=>{
   await download(blob,(CreationFiles.slug(m.name)||'resource')+'-'+m.version+'.brresource.json');
  },'primary','download');
  b.disabled=true;reviewed.onchange=()=>b.disabled=!reviewed.checked;
  if(!m.author.trim()||!m.license.trim())element(main,'p',t('Community review requires author and license.','La revisión de la comunidad requiere autor y licencia.'));
  else{
   const a=element(main,'a',t('Propose for review on GitHub','Proponer para revisión en GitHub'));
   a.href=MobileTemplateStore.repo+'/issues/new?title=Portable%20resource%20proposal';a.rel='noreferrer noopener';
  }
 }

 async function customize(pkg,row,signal,defaults={}){
  await scan(signal,true);
  const m=pkg.manifest;
  clear(s=>details(row,s,pkg));
  element(main,'h3',m.name+' → '+ctx.origin);
  const named=namedKinds.includes(m.type);
  const name=named&&m.type!=='particle'?field(main,t('Display name','Nombre visible'),defaults.name??m.parameters.name,'name'):null;
  const ns=named?field(main,'Namespace',defaults.namespace??(ctx.namespace||m.parameters.namespace),'namespace',48):null;
  const slug=field(main,named?t('Identifier','Identificador'):t('File name without extension','Nombre sin extensión'),defaults.slug??m.parameters.slug,'slug',48);
  const rename=check(main,t('Suggest new names for conflicts','Sugerir nombres para los conflictos'),defaults.rename??true);
  const refs=choices(ctx,pkg),bindings=new Map();
  if(refs.length){
   element(main,'p',t('Resolve each behavior reference. Keep an external identifier only if another pack provides it.','Resuelve cada referencia del comportamiento. Conserva un identificador externo solo si lo proporciona otro paquete.'),'warning');
   for(const {key,kind:k,value,ids,external} of refs){
    const field=kind(k===soundTable?'sound':k==='RP-animation'?'animation':k);
    bindings.set(key,select(main,field+' · '+value,[
     ['',t('Select a replacement','Elige un reemplazo')],...dots(ids),
     ['@external',t('Keep as an external link','Mantener como vínculo externo')]
    ],defaults.bindings?.[key]??(ids.includes(value)?value:external?'@external':'')));
   }
  }
  element(main,'p',t('Identical files can be reused. Existing files are never replaced wholesale.','Los archivos idénticos se pueden reutilizar. Nunca se reemplazan archivos existentes completos.'));
  button(main,t('Show changes','Ver cambios'),async s=>{
   const params={name:name?.value.trim()??m.parameters.name,namespace:ns?.value.trim(),slug:slug.value.trim(),rename:rename.checked,
    pickId:defaults.pickId,bindings:Object.fromEntries([...bindings].map(([k,b])=>[k,b.value]))};
   const plan=await Core.plan(ctx,pkg,{...params,signal:s});
   clear(next=>customize(pkg,row,next,params));
   element(main,'h3',plan.id);
   element(main,'p',t('Files to write','Archivos para guardar')+' · '+plan.changes.length);
   if(plan.scriptApi)element(main,'p',t('This behavior requires Script API. Superior Bridge generates the script locally. Check the manifest, script entry and behavior code before allowing these changes.','Este comportamiento requiere Script API. Superior Bridge genera el script en tu dispositivo. Revisa el manifiesto, el archivo de inicio y el código de comportamiento antes de permitir estos cambios.'),'warning');
   for(const problem of [...plan.conflicts,...plan.issues]){
    const {code,path,ref}=problem;
    const hint={
     optional:t('Optional link','Vínculo opcional'),dynamic:t('Check the dynamic reference manually','Comprueba la referencia dinámica manualmente'),
     binding:t('Use the selected project resource','Usar el recurso elegido del proyecto'),
     external:t('Check the external dependency','Comprueba la dependencia externa'),version:t('Requires a newer Minecraft target','Requiere una versión de Minecraft más reciente'),
     identifier:t('This identifier already exists. Try a new name.','Este identificador ya existe. Prueba con otro nombre.')
    }[code]||error({code});
    element(main,'p',[hint,path,ref].filter(Boolean).join(' · '),plan.conflicts.includes(problem)?'error':'warning');
   }
   if(plan.reuse.length)element(fold(main,t('Reusing identical files','Reutilizando archivos idénticos')+' · '+plan.reuse.length),'pre',plan.reuse.join('\n'));
   for(const c of plan.changes)diff(main,c.path,c.before,c.after);
   if(!plan.changes.length||plan.conflicts.length)return;
   if(history)element(main,'p',t('This replaces the last library undo point.','Esto reemplaza el último punto de deshacer de la biblioteca.'));
   const scripts=plan.issues.some(p=>p.code==='script');
   const consent=plan.issues.length&&check(main,scripts?t('I reviewed the scripts and trust their source. They can run in the game.','He revisado los scripts y confío en su origen. Pueden ejecutarse en el juego.'):t('I reviewed the references and requirements.','Revisé las referencias y requisitos.'));
   const apply=button(main,t('Add to project','Añadir al proyecto'),async token=>{
    const refreshed=await Core.apply(ctx,plan,{signal:token,progress,allowScripts:!!consent?.checked});
    changed=true;ctx=null;
    clear(browse);element(main,'h3',t('Copy saved','Copia guardada'));
    element(main,'p',plan.id+' · '+plan.changes.length);
    if(!refreshed)element(main,'p',t('Refresh the project to see all files.','Actualiza el proyecto para ver todos los archivos.'));
    button(main,t('Done','Listo'),()=>finish(aiPick?{type:aiPick,id:plan.pickId,copied:true}:undefined),'primary','done');
    button(main,t('Undo','Deshacer'),async()=>{history=await Core.history(pr);reviewUndo(t('Undo','Deshacer'))},'flat','undo');
   },'primary','apply');
   if(consent){apply.disabled=true;consent.onchange=()=>apply.disabled=!consent.checked}
  },'primary','plan');
 }
 function reviewUndo(label){
  assertion(history,'empty');
  clear(browse);element(main,'h3',label);
  element(main,'p',new Date(history.date).toLocaleString());
  for(const op of history.ops)diff(main,op.path,op.after,op.before);
  button(main,label,async s=>{await Core.undo(pr);changed=true;ctx=null;await browse(s);return t('Restored','Restaurado')},'primary','confirm-undo');
 }
 async function importFile(file,signal){
  if(!/\.brlibrary$/i.test(file.name)){
   const pkg=await Core.decode(file,{signal});
   return details({},signal,pkg);
  }
  const backup=await Store.readBackup(file,Core.decode,signal,progress);
  clear(browse);element(main,'h3',t('Merge backup','Combinar respaldo')+' · '+backup.entries.length);
  element(main,'p',t('This restores the selected revisions, tags and favorites. Different content with the same version stops the entire restore.','Se restaurarán las versiones seleccionadas, etiquetas y favoritos. Si una versión tiene contenido diferente, se cancela toda la restauración.'));
  element(fold(main,t('Versions','Versiones')),'pre',backup.entries.map(e=>(e.active?'✓ ':'')+e.row.name+' · '+e.row.version).join('\n'));
  button(main,t('Restore','Restaurar'),async s=>{await backup.restore(s);scope='local';await browse(s);return t('Restored','Restaurado')},'primary','restore');
 }
 dialog.showModal();
 await run(async signal=>{
  if(file)return importFile(file,signal);
  await browse(signal);
  if(path&&ctx){
   const entry=ctx.items.find(r=>path===r.path||path.endsWith('/'+r.path)||path.endsWith(ctx.roots[r.path.split('/')[0]]+r.path.slice(2)));
   if(entry)return details(entry,signal);
   return t('Select a supported resource in this project.','Selecciona un recurso compatible de este proyecto.');
  }
 });
 return promise;
}
