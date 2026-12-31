'use strict';
// Bridge Mobile / GPL-3.0. Workshop screens rendered in bridge's local WebView.
globalThis.installCreator = ({main,dialog,root,el,button,status,copy,project,show,close,importButton,catalog,getApp})=>{
 const tr=globalThis.BridgeLocale?.text||(s=>s);
const F=CreationFiles;
const types={
 block:[tr('Bloque'),tr('Material, luz y dureza'),tr('Cristal lunar'),'var(--active)'],
 item:[tr('Objeto'),tr('Diseño y brillo'),tr('Gema solar'),'#ff5252'],
 entity:[globalThis.SBEntities?tr('Entidad'):tr('Gólem'),'Entity Designer',tr('Guardián de cobre'),'var(--active)'],
 script:[tr('Evento'),tr('Guiado o por nodos'),tr('Bienvenida'),'#fb8c00'],
 recipe:[tr('Receta'),tr('Elige los ingredientes y el resultado'),tr('Gema de la luna'),'var(--active)']
};
const drawings={
 ui:'<g fill="none" stroke="currentColor" stroke-width="3"><rect x="3" y="6" width="34" height="28" rx="3"/><path d="M4 14h31M14 15v18M20 21h10M20 27h7"/></g>',
 settings:'<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M4 9h6m9 0h17M4 20h17m9 0h6M4 31h10m9 0h13"/><circle cx="14.5" cy="9" r="4"/><circle cx="25.5" cy="20" r="4"/><circle cx="18.5" cy="31" r="4"/></g>',
 templates:'<path fill="currentColor" d="M3 4h9v32H3zM15 4h7v32h-7zM24 7l7-2 7 29-7 2z"/><path d="M5 12h5m7 0h3M5 28h5m7 0h3" stroke="var(--surface)" stroke-width="2"/>',
 block:'<path d="m20 2 17 9v18l-17 9-17-9V11zm0 4-12 6 12 6 12-6zm-14 9v12l12 6V21zm28 0-12 6v12l12-6z" fill="currentColor" />',
 item:'<path d="m3 14 8-9h18l8 9-17 21zm7-1h7l-3-5zm10-4-3 5h6zm4 4h7l-5-5zm-9 4 5 12 5-12z" fill="currentColor" />',
 entity:'<path d="M18 2h4v6h9a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4h9zM11 15v5h5v-5zm13 0v5h5v-5zM12 26v3h16v-3z" fill="currentColor" fill-rule="evenodd"/>',
 script:'<path fill="currentColor" d="M14 3h16L22 16h10L12 38l5-17H8z"/>',
 recipe:'<path d="M5 5h30v30H5zM15 5v30M25 5v30M5 15h30M5 25h30" fill="none" stroke="currentColor" stroke-width="3"/>'
};
let back=null,busy=false,editor;
const book=pr=>FlowDrafts.book(pr);
function uniqueName(pr,label){
 const taken=new Set([...F.records(pr).filter(r=>r.kind==='script').map(r=>r.options.slug),...book(pr).list().map(d=>d.o.slug)]);
 let name=label;
 for(let i=2;taken.has(autoId(name));i++)name=label.slice(0,40)+' '+i;
 return name;
}
function leaveEditor(){editor?.destroy();editor=null}
const projectDrafts=new WeakMap();
function screen(previous){
 leaveEditor();back=previous;main.replaceChildren();main.scrollTop=0;status('');
 if(back)button(main,tr('‹  Volver'),back,'crumb');
}
function symbol(parent,k,color){
 const s=el(parent,'span','','symbol');s.style.color=color;s.setAttribute('aria-hidden','true');
 s.innerHTML='<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">'+drawings[k]+'</svg>';return s;
}
function field(box,label,value,update,len=56){
 const row=el(box,'label','','field');el(row,'span',label);
 const n=el(row,'input','');n.type='text';n.maxLength=len;n.autocomplete='off';n.value=value;
 n.oninput=()=>update(n.value);return n;
}
function check(box,label,value,update){
 const row=el(box,'label','','check'),n=el(row,'input','');n.type='checkbox';n.checked=value;
 el(row,'span',label);n.onchange=()=>update(n.checked);return n;
}
function combo(box,label,options,value,update){
 const row=el(box,'label','','field');el(row,'span',label);const n=el(row,'select','');n.setAttribute('aria-label',label);
 for(const x of options)n.add(new Option(x.label,x.id));
 n.value=String(value);n.onchange=()=>update(n.value);return n;
}
function range(label,o,key,min,max,step,suffix,redraw){
 const row=el(main,'label','','field'), title=el(row,'span',''),n=el(row,'input','');
 n.type='range';n.min=min;n.max=max;n.step=step;n.value=o[key];n.setAttribute('aria-label',label);
 n.oninput=()=>{o[key]=Number(n.value);title.textContent=label+' · '+(globalThis.BridgeLocale?.number(n.value)??n.value.replace('.',','))+suffix;redraw()};n.oninput();
}
function cta(label,fn){return button(el(main,'div','','bottom'),label,fn,'primary block')}
function note(text){el(main,'p',text,'slim')}
function info(text){el(main,'div',text,'hint long')}
function head(text){el(main,'strong',text)}
function extra(title){const box=el(main,'details','');el(box,'summary',title);return box}
function center(text){el(main,'div',text,'steps')}
async function protect(fn){
 if(busy)return;
 busy=true;
 const controls=[...root.querySelectorAll('button,input,select')].filter(x=>!x.disabled);
 controls.forEach(b=>b.disabled=true);
 try{await fn()}finally{busy=false;controls.forEach(b=>b.disabled=false)}
}
function same(pr){if(pr!==project())throw Error(tr('El proyecto cambió. Abre de nuevo Crear.'))}
async function exportAddon(pr){
 same(pr);
 await protect(async()=>{
  status(tr('Compilando los archivos guardados…'));
  try{
   const {mobileDeliver}=await import('/assets/main-eeb31a7b.js');
   status(await mobileDeliver(pr)?tr('Archivo exportado')+SBBlockAssist.notices(pr):tr('Cancelar'));
  }catch{throw Error(tr('No se pudo exportar. Abre Revisar y comprueba los archivos del proyecto.'))}
 });
}
function quick(example=false,ready){
 screen(ready||start);head(tr('Inicio rápido'));
 note(example?tr('Crea una gema y decide cómo fabricarla. Puedes cambiar el nombre del proyecto.'):tr('Elige un nombre. El taller prepara las carpetas y conecta los dos paquetes por ti.'));
 const data={name:'',author:'',namespace:'',scripts:true};
 let touched=false;
 const name=field(main,tr('Nombre del proyecto'),'',v=>{
  data.name=v;if(!touched){data.namespace=autoId(v);ns.value=data.namespace}refresh();
 },50);name.placeholder=tr('Ej. Islas de cristal');
 const more=extra(tr('Ajustes del proyecto (opcional)'));
 const ns=field(more,tr('Prefijo de tus creaciones'),'',v=>{touched=true;data.namespace=v;refresh()},48);
 ns.autocapitalize='none';ns.spellcheck=false;
 const sample=el(more,'div','','meta long');
 function refresh(){sample.textContent=tr('Así se verá un ID en el juego · ')+(data.namespace||'islas_de_cristal')+':gema'}
 refresh();
 field(more,tr('Autor (opcional)'),'',v=>data.author=v,44).placeholder=tr('Tu nombre o el de tu equipo');
 check(more,tr('Permitir eventos con Script API'),true,v=>data.scripts=v);
 el(more,'p',tr('Objetivo 1.26.70. Si no indicas autor, se usará el prefijo.'),'slim');
 if(example){name.value=tr('Mi primer add-on');name.oninput()}
 else if(!ready)button(main,tr('Usar un ejemplo'),()=>quick(true),'flat');
 cta(tr('Crear proyecto'),()=>protect(async()=>{
  status(tr('Preparando tu proyecto…'));
  if(!F.valid(data.namespace))more.open=true;
  await F.quick(getApp(),data);
  if(example){
   const pr=project();
   configure('item',pr,null,{name:tr('Gema lunar'),namespace:data.namespace,slug:'gema_lunar',texture:'amethyst_shard',stack:16,shiny:true});
   status(tr('Personaliza la gema o toca Revisar cambios para continuar.'));
  }else if(ready)ready();
  else{start();status(tr('Proyecto creado. Elige qué quieres añadir.'))}
 }));
}
function autoId(v){
 const text=F.slug(v);
 return !text?'':F.valid(text)?text:('mi_'+text).slice(0,48);
}
function settingsButton(parent,pr){
 const title=tr('Configuración del addon');
 const b=button(parent,'',()=>MobileSettingsEditor.open(pr,{},start),'block pack-link');
 symbol(b,'settings','var(--active)');el(b,'b',title);el(b,'span','›','meta');
 b.setAttribute('aria-label',title);
}
function start(){
 screen(null);
 const pr=project();
 if(!pr){
  head(tr('Tu primer add-on'));
  const steps=el(main,'ol','','mobile-guide');
  for(const [title,hint] of [[tr('Crea un proyecto'),tr('Solo necesitas un nombre.')],[tr('Elige qué añadir'),tr('Dibuja un objeto o diseña un bloque.')],[tr('Pruébalo en Minecraft'),tr('Exporta tu add-on y abre el archivo.')]]){
   const li=el(steps,'li','');el(li,'span',String(steps.children.length));
   const caption=el(li,'div','');el(caption,'b',title);el(caption,'small',hint);
  }
  button(main,tr('Inicio rápido'),quick,'primary block');
  button(main,tr('Seguir un ejemplo · Gema lunar'),()=>quick(true));
  button(main,tr('Plantillas'),()=>templates.open());
  button(main,tr('Biblioteca'),()=>SBLibrary.open({source:'local'}));
  importButton(main);
  if(globalThis.SBEntities)button(main,'Entity Designer',()=>quick(false,()=>{close();return SBEntities.open(project())}),'block');
  button(main,'UI Designer',()=>quick(false,()=>{close();return SBDesigner.open(project())}),'block');
  if(getApp().projects.length)button(main,tr('Abrir mis proyectos'),()=>show('Proyectos'));
  return;
 }
 const row=el(main,'div','','job'), name=el(row,'div','');
 el(name,'small',tr('PROYECTO ACTUAL'));el(name,'b',pr.displayName);
 button(row,tr('Cambiar'),()=>show('Proyectos'),'');
 const design=button(main,'',()=>{close();return SBDesigner.open(pr)},'block pack-link');
 design.setAttribute('aria-label','UI Designer');
 symbol(design,'ui','var(--active)');el(design,'b','UI Designer');el(design,'span','HUD · JSON UI · DDUI  ›','meta');
 const blocksOnly=!F.target(pr)&&F.blockTarget?.(pr)&&globalThis.BlockVisual;
 if(!F.root(pr,'BP')||!F.target(pr)&&!blocksOnly){
  if(F.root(pr,'BP')||F.root(pr,'RP'))settingsButton(main,pr);
  info(tr('Para usar las plantillas necesitas un paquete de comportamiento y un objetivo de 1.21.130 o posterior. Puedes seguir editando tu proyecto en Superior Bridge.'));
  button(main,tr('Inicio rápido'),quick,'primary block');button(main,tr('Plantillas'),()=>templates.open());button(main,tr('Biblioteca'),()=>SBLibrary.open());return
 }
 const unfinished=book(pr).list();
 if(unfinished.length){
  const total=unfinished.length;
  button(main,total===1?tr('Retomar borrador · ')+(unfinished[0].o.name||tr('Evento sin nombre')):tr('Ver borradores de eventos (')+total+')',()=>{
   if(total>1)return show('Nodos');
   resumeEvent(pr,unfinished[0]);
  },'flat block flow-resume');
 }
 head(tr('¿Qué quieres crear?'));
 const grid=el(main,'div','','options');
 for(const [k,[title,sub,,color]] of Object.entries(types)){
  if(blocksOnly&&k!=='block'&&k!=='entity')continue;
  const b=button(grid,'',async()=>{
   if(k==='entity'&&globalThis.SBEntities){close();return SBEntities.open(pr,{catalog})}
   if(k==='entity'&&!F.root(pr,'RP')){status(tr('El gólem necesita un paquete de recursos. Inicio rápido incluye ambos paquetes.'));return}
   if(k==='script')await F.entryPoint(pr);
   if(dialog.open&&grid.isConnected)configure(k,pr);
  },'option');
  const row=el(b,'span','','optionTitle');
  symbol(row,k,color);el(row,'b',title);el(b,'span',sub,'meta');
 }
 const library=button(grid,'',()=>templates.open(),'option');
 library.setAttribute('aria-label',tr('Plantillas'));
 const title=el(library,'span','','optionTitle');
 symbol(title,'templates','var(--active)');el(title,'b',tr('Plantillas'));el(library,'span',tr('Biblioteca y comunidad'),'meta');
 const shelf=button(grid,'',async()=>{if(await SBLibrary.open())start()},'option');
 shelf.setAttribute('aria-label',tr('Biblioteca'));
 const shelfTitle=el(shelf,'span','','optionTitle');
 symbol(shelfTitle,'templates','var(--active)');el(shelfTitle,'b',tr('Biblioteca'));el(shelf,'span',tr('Recursos y plantillas portátiles'),'meta');
 settingsButton(main,pr);
 if(globalThis.BlockVisual&&F.blockTarget(pr))button(main,tr('Bloque')+' · '+BlockVisual.label('On placement'),async()=>{
  const mod=await import('./placement-source.js');
  same(pr);
  if(dialog.open&&grid.isConnected)return mod.browse({main,pr,button,el,combo,check,field,close,screen,start,cta,status,protect,same,configure,attach:value=>editor=value});
 },'block').dataset.placementFiles='';
 const list=F.records(pr);
 if(list.length){
  const line=el(main,'div','','job');el(line,'b',tr('Mis creaciones'));
  el(line,'span',tr('En este dispositivo'),'meta');
  const showEntry=(parent,r)=>{
   if(!Object.prototype.hasOwnProperty.call(types,r.kind))return;
   const b=button(parent,'',()=>{
    if(r.kind==='entity'&&globalThis.SBEntities){close();return SBEntities.open(pr,{card:r.options,catalog})}
    configure(r.kind,pr,r.options);
   },'block rowTitle');
   if(r.options.art)MobileArt.preview(el(b,'span','','thumb'),r.options);
   else symbol(b,r.kind,types[r.kind][3]);
   const tx=el(b,'span','');el(tx,'b',r.options.name);el(tx,'span',types[r.kind][0]+(r.kind==='script'&&book(pr).find(r.options)?tr(' · Retomar borrador'):tr(' · Editar')),'meta');
  };
  list.slice(0,3).forEach(r=>showEntry(main,r));
  if(list.length>3){const box=extra(tr('Ver las demás (')+(list.length-3)+')');list.slice(3).forEach(r=>showEntry(box,r))}
 }
 button(main,tr('Exportar .mcaddon'),()=>exportAddon(pr),'primary block');
 button(main,tr('Inicio rápido'),quick);
 note(tr('La exportación usa los archivos guardados y conserva la versión del paquete.'));
}
function resumeEvent(pr,d){
 const original=book(pr).source(d);
 configure('script',pr,original||null,d.o,d.mode||'canvas');
 if(!original&&d.origin!=='null')status(tr('La ficha original ha cambiado. Guarda este borrador con un nombre nuevo para conservar las dos versiones.'));
}
function nodes(){
 screen(null);
 const pr=project();
 const drafts=pr?book(pr).list():[];
 MobileFlowUI.templates({main,el,button,pr,drafts,
  discard:d=>{book(pr).forget(d);nodes();status(tr('Borrador descartado. Los archivos del proyecto no han cambiado.'))},
  resume:d=>resumeEvent(pr,d),
  create:()=>show('Crear').then(()=>quick()),open:async(key,material,old)=>{
  await F.entryPoint(pr);
  if(!dialog.open||!main.querySelector('.flow-templates'))return;
  if(old)configure('script',pr,old,null,'canvas');
  else fromTemplate(pr,key,material);
 }});
}
function fromTemplate(pr,key,material){
 const draft=FlowModel.template(key,material);
 draft.name=uniqueName(pr,draft.name);
 draft.slug=autoId(draft.name);
 draft.namespace=F.slug(pr.config.get().namespace)||'taller';
 configure('script',pr,null,draft,'canvas');
}
const origins=new WeakMap();
function configure(k,pr,old=null,draft=null,mode=null){
 const origin=origins.get(draft);
 same(pr);screen(origin||start);
 if(!projectDrafts.has(pr))projectDrafts.set(pr,new Map());
 const drafts=projectDrafts.get(pr);
 const key=origin?'template:'+k:JSON.stringify([k,old?.namespace,old?.slug]);
 const isScript=k==='script', isEntity=k==='entity', isRecipe=k==='recipe', title=types[k][0];
 const textures=isScript||isRecipe?[]:isEntity?MobileEntity.textures:BedrockBasics[k].textures;
 const o=draft||(isScript?book(pr).find(old)?.o:drafts.get(key))||(old?JSON.parse(JSON.stringify(old)):{name:'',slug:'',namespace:F.slug(pr.config.get().namespace)||'taller',texture:textures[0]?.id,
  light:7,seconds:1.5,stack:64,shiny:false,health:20,speed:0.2,event:'spawn',action:'message',amount:1,message:tr('¡Bienvenido!'),...(isRecipe?MobileRecipes.defaults(pr):{})});
 if(!isScript)drafts.set(key,o);
 if(k==='block'&&globalThis.BlockVisual){
  if(!old&&!o.format_version)o.format_version=pr.config.get().targetVersion;
  center(tr('1 DE 2   /   ')+(old?tr('Editar').toUpperCase()+' ':'')+title.toUpperCase());
  editor=BlockVisual.open({main,dialog,pr,o,old,el,button,field,combo,check,status,catalog,autoId,
   reopen:next=>configure(k,pr,old,next),
   duplicate:()=>{const name=o.name.slice(0,41)+tr(' copia');configure(k,pr,null,{...JSON.parse(JSON.stringify(o)),name,slug:autoId(name)})}
  });
  cta(tr('Revisar cambios'),()=>protect(async()=>{
   same(pr);editor.validate();status(tr('Comprobando los archivos…'));
   const current=editor;
   try{
    const plan=await F.plan(pr,k,o,old);
    same(pr);
    if(editor===current)confirmPlan(k,pr,o,old,plan,key);
   }catch(error){
    if(editor!==current||!current.slabConflict(error))throw error;
   }
  }));
  return;
 }
 if(isScript){
  const slot=book(pr).begin(o,old);
  const exit=origin||(root.querySelector('nav .active')?.dataset.tab==='Nodos'?nodes:start);
  const duplicate=(label=o.name)=>{
   const name=uniqueName(pr,(label.trim()||tr('Evento')).slice(0,41)+tr(' copia'));
   configure('script',pr,null,{...FlowModel.clone(o),name,slug:autoId(name)},'canvas');
  };
  editor=MobileFlowUI.open({main,dialog,pr,o,old,el,button,field,combo,status,catalog,autoId,duplicate,exit,mode:mode||slot.mode,manual:slot.manual,
   checkpoint:(mode,manual)=>book(pr).save(slot,mode,manual),
   review:()=>protect(async()=>{
    same(pr);status(tr('Comprobando las conexiones y los archivos…'));
    const inventory=await catalog().catch(()=>null);
    const plan=await F.plan(pr,k,o,old,inventory);
    confirmPlan(k,pr,o,old,plan,key,slot);
   })
  });
  back=()=>editor?.back();return;
 }
 center(tr('1 DE 2   /   ')+(old?tr('Editar').toUpperCase()+' ':'')+title.toUpperCase());
 const sample=el(main,'div','','sample');
 const icon=symbol(sample,k,types[k][3]), artPreview=el(sample,'span','','thumb'), txt=el(sample,'div','','long'), label=el(txt,'b',''),hint=el(txt,'span','','meta');
 let manual=!!old||!!o.slug&&o.slug!==F.slug(o.name), idInput;
 let appearance;
 const redraw=()=>{
   const t=textures.find(t=>t.id===o.texture);
   icon.hidden=!!o.art;artPreview.hidden=!o.art;
   if(appearance)appearance.hidden=!!o.art;
   if(o.art)MobileArt.preview(artPreview,o);
   icon.style.color=t?.color||types[k][3];
   icon.style.filter=k==='block'?'drop-shadow(0 0 '+o.light*.65+'px '+t.color+')':k==='item'&&o.shiny?'drop-shadow(0 0 8px #af88e6)':'none';
   label.textContent=o.name.trim()||types[k][2];
   hint.textContent=isRecipe?MobileRecipes.summary(o):(o.art?tr('Tu textura'):t.label)+' · '+(k==='block'?tr('Luz ')+o.light:k==='item'?tr('Pilas de ')+o.stack:o.health+tr(' de vida'));
 };
 const name=field(main,isRecipe?tr('Nombre de la receta'):tr('Nombre en el juego'),o.name,v=>{o.name=v;if(!manual){o.slug=autoId(v);idInput.value=o.slug}redraw()});
 name.placeholder=tr('Ej. ')+types[k][2];
 if(!isRecipe){
  appearance=el(main,'div','');
  combo(appearance,isEntity?tr('Material del gólem'):tr('Apariencia'),textures,o.texture,v=>{o.texture=v;redraw()});
  el(appearance,'p',tr('El color es orientativo. Se usará la textura del juego.'),'slim');
  if(!isEntity&&F.root(pr,'RP'))MobileArt.render({main,el,button,o,k,redraw});
 }
 if(isRecipe){
  MobileRecipes.render({main,el,button,combo,field,check,pr,o,redraw,note});
 }else if(k==='block'){
  range(tr('Luz emitida'),o,'light',0,15,1,' / 15',redraw);
  range(tr('Tiempo de rotura'),o,'seconds',0.1,10,0.1,' s',redraw);
 }else if(k==='item'){
  combo(main,tr('Objetos por pila'),[1,16,64].map(id=>({id,label:String(id)})),o.stack,v=>{o.stack=Number(v);redraw()});
  check(main,tr('Brillo de encantamiento'),o.shiny,v=>{o.shiny=v;redraw()});
 }else if(isEntity){
  range(tr('Vida'),o,'health',1,200,1,tr(' puntos'),redraw);
  combo(main,tr('Movimiento'),[{id:0,label:tr('Quieto')},{id:0.1,label:tr('Paseo lento')},{id:0.2,label:tr('Paseo normal')},{id:0.35,label:tr('Paseo rápido')}],o.speed,v=>o.speed=Number(v));
 }
 redraw();
 const advanced=extra(old?tr('Identificador fijo'):tr('Editar identificador (opcional)'));
 const ns=field(advanced,tr('Prefijo'),o.namespace,v=>o.namespace=v,48);
 idInput=field(advanced,tr('Identificador'),o.slug,v=>{manual=true;o.slug=v},48);
 ns.disabled=idInput.disabled=!!old;ns.autocapitalize=idInput.autocapitalize='none';
 if(old)button(main,tr('Duplicar con otro nombre'),()=>{const name=o.name.slice(0,41)+tr(' copia');configure(k,pr,null,{...JSON.parse(JSON.stringify(o)),name,slug:autoId(name)})});
 cta(tr('Revisar cambios'),()=>protect(async()=>{
  same(pr);o.name=o.name.trim();
  if(!o.name){name.focus();throw Error(tr('Escribe el nombre de tu creación.'))}
  if(!o.slug&&!manual){o.slug=autoId(o.name);idInput.value=o.slug}
  if(!F.valid(o.namespace)||!F.valid(o.slug))advanced.open=true;
  status(tr('Comprobando los archivos…'));
  const plan=await F.plan(pr,k,o,old);
  confirmPlan(k,pr,o,old,plan,key);
 }));
}
function confirmPlan(k,pr,o,old,plan,key,slot){
 const drafts=projectDrafts.get(pr);
 screen(()=>configure(k,pr,old,o));center(tr('2 DE 2   /   REVISIÓN'));
 el(main,'h3',o.name,'long');note(k==='script'?tr('Evento para ')+pr.displayName:plan.id+' · '+pr.displayName);
 if(o.art){const pic=el(main,'div','','sample');MobileArt.preview(el(pic,'span','','thumb'),o);el(pic,'span',tr('Tu textura · 16 × 16 píxeles'))}
 info(k==='recipe'?MobileRecipes.summary(o):k==='script'?FlowModel.summary(o):
   k==='entity'?tr('Gólem de un bloque de altura. Incluye huevo de aparición y ')+(o.speed?tr('animación al caminar.'):tr('posición fija.')):
   k==='block'&&globalThis.BlockVisual?BlockVisual.summary(o):
   k==='block'?tr('Bloque de construcción. Emite ')+o.light+tr(' de luz y tarda ')+o.seconds+tr(' s en romperse como base.'):
   tr('Objeto con pilas de ')+o.stack+(o.shiny?tr(' y brillo.'):tr(' sin brillo.')));
 if(k==='script'){
  MobileFlowUI.outline({main,el,o,pr});
  button(main,tr('Probar recorrido'),()=>{
   const parent=el(main,'div','','card');
   main.querySelector('.preview-steps').replaceWith(parent);
   const names=MobileFlowUI.materialNames(MobileFlowUI.assets(pr));
   MobileFlowPreview.render({parent,pr,flow:o.flow,el,button,describe:n=>FlowModel.describe(o.flow,n,names),close:()=>confirmPlan(k,pr,o,old,plan,key,slot)});
  },'block preview-steps');
  if(plan.unverified?.length){
   const warning=el(main,'div','','hint long');
   el(warning,'b',tr('Revisa estos identificadores'),'warning');
   el(warning,'p',tr('No se encontraron en el catálogo disponible ni en las fichas del proyecto. Si vienen de otro paquete, puedes continuar.'));
   for(const id of plan.unverified)el(warning,'div',id,'id');
   button(warning,tr('Volver a editar'),()=>configure(k,pr,old,o),'flat');
  }
  if(!plan.ops.length)note(tr('Solo se modificará la ficha del evento. El código no cambia.'));
 }
 const changes=extra(tr('Ver archivos (')+plan.ops.length+')');changes.hidden=!plan.ops.length;
 for(const op of plan.ops){
  const line=el(changes,'details','');
  el(line,'summary',(op.before===null?tr('Nuevo'):op.after===null?tr('Eliminar'):tr('Actualizar'))+' · '+op.path);
  const value=op.after??op.before;
  if(typeof value==='string')el(line,'pre',value);
  else MobileArt.preview(el(line,'div','','thumb'),op.after?o:old);
 }
 if(plan.activate)info(tr('El proyecto aún no usa scripts. Se creará scripts/main.js y se añadirá @minecraft/server 2.12.0 al manifiesto, conservando sus UUID.'));
 else if(k==='script'&&!old)note(tr('Se añadirá una línea de importación al script inicial para activar el evento.'));
 cta(plan.activate?tr('Activar y añadir evento'):old?tr('Guardar cambios'):tr('Añadir al proyecto'),()=>protect(async()=>{
   same(pr);status(tr('Guardando…'));const rows=F.records(pr);
   const warning=await F.commit(pr,plan.ops);
   let recorded=true;
   try{F.remember(pr,k,o)}catch{recorded=false}
   let caution='';
   if(slot&&recorded){
    try{book(pr).forget(slot)}catch{caution=tr('El evento se guardó, pero queda una copia en Borradores.')}
   }
   drafts.delete(key);screen(start);center(tr('GUARDADO EN ')+pr.displayName.toUpperCase());
   el(main,'h3',o.name,'signal long');
   if(k==='recipe'){
    info(MobileRecipes.summary(o));
    note(tr('Activa el add-on en un mundo y combina los ingredientes en una mesa de trabajo.'));
   }else if(k==='script'){
    info(FlowModel.summary(o)+tr('. Activa el paquete y prueba el evento en un mundo.'));
    if(FlowModel.root(o.flow).event==='sneak'&&o.flow.nodes.some(n=>n.type==='item'))note(tr('Con el objeto elegido en la mano principal, pulsa Agacharse.'));
   }
   else{
    note(tr('Activa el add-on y prueba este comando en un mundo con trucos.'));
    const cmd=(k==='entity'?'/summon ':'/give @s ')+plan.id+(k==='entity'?'':' 1');
    el(main,'pre',cmd);button(main,tr('Copiar comando'),()=>copy(cmd));
   }
   if(k==='block'||k==='item')button(main,tr('Crear receta para ')+o.name,()=>{
    const text=tr('Fabricar ')+o.name.slice(0,38);
    const recipe={...MobileRecipes.defaults(pr),name:text,slug:autoId(text),namespace:o.namespace,result:plan.id,labels:{[plan.id]:o.name}};
    configure('recipe',pr,null,recipe);
   });
   if(k==='item'||k==='block')button(main,k==='item'?tr('Crear habilidad para ')+o.name:tr('Crear evento al romper ')+o.name,async()=>{
    await F.entryPoint(pr);same(pr);
    fromTemplate(pr,k==='item'?'gem':'gift',{id:plan.id,name:o.name});
   });
   button(main,tr('Exportar .mcaddon'),()=>exportAddon(pr),'primary block');
   button(main,tr('Crear otra cosa'),start);
   button(main,tr('Guardar como plantilla'),()=>templates.capture(k,o));
   button(main,tr('Abrir archivo en Superior Bridge'),async()=>{await pr.openFile(await pr.fileSystem.getFileHandle(plan.mainPath),{isTemporary:false});close()});
   note(tr('Para editarlo de forma visual, vuelve a Crear y toca su nombre en Mis creaciones.'));
   button(main,tr('Deshacer este guardado'),()=>protect(async()=>{
     same(pr);status(tr('Restaurando archivos…'));
     await F.commit(pr,F.undoOps(plan.ops));
     if(recorded)F.restore(pr,rows);
     if(!slot)drafts.set(key,o);
     configure(k,pr,old,o);status(tr('Se deshizo el guardado. Puedes ajustar tu borrador.'));
   }));
   status(recorded?caution||warning:tr('Se guardaron los archivos, pero no se pudo guardar la ficha local.')+(slot?tr(' El borrador sigue disponible en Nodos.'):''));
 }));
}
globalThis.MobileSettingsEditor=installPackSettings({main,dialog,el,button,field,combo,check,screen,start,protect,same,status,copy});
const templates=installTemplates({main,dialog,el,button,field,combo,check,catalog,project,screen,start,quick,autoId,symbol,types,status,
 openEditor(k,pr,o,previous){
  if(k==='entity'&&globalThis.SBEntities){close();return SBEntities.open(pr,{legacy:o,catalog})}
  origins.set(o,previous);configure(k,pr,null,o,k==='script'?'guide':null)}
});
dialog.addEventListener('cancel',e=>{if(e.target!==dialog)return;if(busy||back){e.preventDefault();if(!busy)back()}});
return {start,nodes,quick,protect,exportAddon,locked:()=>busy,onBack:()=>{if(busy)return true;if(!back)return false;back();return true},reset:()=>{leaveEditor();back=null}};
};
