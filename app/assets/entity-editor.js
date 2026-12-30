// Superior Bridge · IMe and Hirxs · GPL-3.0
import * as P from './entity-project.js';
import * as Paint from './entity-paint.js';
import * as Measure from './entity-measure.js';
import * as Panels from './entity-panels.js';
const R=SuperiorEntityRules,A=SuperiorEntityResources,F=CreationFiles,t=SBEntities.text;
const clone=x=>JSON.parse(JSON.stringify(x));
const last=p=>p.split('/').at(-1);
const L={general:['General','General'],appearance:['Model','Modelo'],texture:['Textures','Texturas'],hitbox:['Hitbox','Colisión'],measure:['Measure','Medir'],
 animation:['Animations','Animaciones'],movement:['Movement','Movimiento'],combat:['Combat','Combate'],interaction:['Interaction','Interacción'],
 effects:['Sounds & particles','Sonidos y partículas'],egg:['Spawn egg','Huevo'],ai:['Behavior','Comportamiento'],advanced:['Files & components','Archivos y componentes']};
const words={walk:['Walk','Caminar'],fly:['Fly','Volar'],swim:['Swim','Nadar'],still:['Still','Inmóvil']};
const symbols=['M4 6h16M4 12h16M4 18h16M9 4v4m6 2v4m-6 2v4','M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10','M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18','M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M8 8h8v8H8z','M3 15L15 3l6 6L9 21zM7 11l3 3m0-6 2 2m1-5 3 3','M4 4h16v16H4zM10 8l6 4-6 4z','M3 12h17l-6-6m6 6-6 6','M3 3l4 1 12 12-3 3L4 7zm11 17 6-6m-2 4 3 3','M12 20L3 11C-2 4 8 1 12 7c4-6 14-3 9 4z','M9 17V5l11-2v12M9 17a3 3 0 1 1-3-3h3m11 1a3 3 0 1 1-3-3h3','M20 15c0-5-4-13-8-13S4 10 4 15a8 7 0 0 0 16 0M8 11h2m4 4h2','M2 3h6v6H2zM16 15h6v6h-6zM16 3h6v6h-6zM8 6h8M11 6v12h5','M7 6l-5 6 5 6m10-12 5 6-5 6m-3-15-4 18'];
function el(parent,tag,text='',cls=''){
 const item=document.createElement(tag);item.className=cls;if(text)item.textContent=text;parent.append(item);return item;
}
function icon(parent,d){
 const n='http://www.w3.org/2000/svg',s=document.createElementNS(n,'svg'),p=document.createElementNS(n,'path');
 s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');p.setAttribute('d',d);s.append(p);parent.prepend(s);
}
function portrait(parent,key){
 const color=['#b4bec9','#ce8350','#52d1bd','#ae5665','#d59b59','#8198d8','#b292cd','#75bceb','#259dad'][R.templates.findIndex(x=>x.id===key)]||'#52d1bd';
 const c=el(parent,'canvas','','ed-portrait');c.width=c.height=32;
 const ctx=c.getContext('2d'),rect=(x,y,w,h,tone=color)=>{ctx.fillStyle=tone;ctx.fillRect(x,y,w,h)};
 rect(9,23,14,3,'#0004');rect(7,9,18,13);rect(7,21,18,2,'#0004');rect(7,9,18,2,'#fff4');
 if(key==='golem'){rect(5,8,22,16);rect(4,13,3,6,'#ffc590');rect(25,13,3,6,'#ffc590');rect(14,4,4,4)}
 else for(const x of [8,21]){
  rect(x,key==='pet'?7:4,4,7);rect(x,6,3,4,'#ffccb9');
  if(key==='flying'||key==='aquatic'){rect(x===8?2:25,12,5,6);rect(x===8?0:29,10,3,5)}
 }
 rect(9,17,14,4,'#fce6c9');rect(14,16,4,3,'#392d38');
 for(const x of [10,19]){rect(x,12,3,4,key==='hostile'?'#f62431':'#1b2637');rect(x,12,1,1,'white')}
 if(key==='companion')rect(9,21,14,2,'#ffd153');
 if(key==='decoration')rect(5,24,22,3,'#c3adc9');
 if(key==='blank'){ctx.clearRect(0,0,32,32);rect(15,7,2,18);rect(7,15,18,2)}
}
let active=null;
function explain(e){
 const errors={
  changed:['A file changed. Reopen the project before trying again.','Un archivo cambió. Vuelve a abrir el proyecto.'],
  open:['Save and close this file in the editor first.','Guarda y cierra este archivo en el editor primero.'],
  conflict:['This name is already in use.','Este nombre ya está en uso.'],
  restore:['Restore the interrupted save from the entity gallery.','Restaura el guardado interrumpido desde la galería.'],
  limit:['The file is too large for a safe edit.','El archivo es demasiado grande para una edición segura.'],
  rollback:['The save failed. The original files were restored.','Falló el guardado. Se restauraron los archivos originales.']
 };
 if(e.entity)return e.message;
 return (errors[e.code]?t(...errors[e.code]):t('Check the selected files and storage.','Revisa los archivos y el almacenamiento.'))+(e.path?' · '+e.path:'');
}
async function open(pr,options={}){
 if(active)return;
 const host=el(document.body,'div');host.dataset.entityDesigner='';
 host.toggleAttribute('data-dark',document.body.classList.contains('dark'));
 const root=host.attachShadow({mode:'open'}),ctrl=new AbortController(),signal=ctrl.signal;
 const sheets=['workshop','entity-editor','entity-view'].map(s=>new Promise((ok,err)=>{
  const link=el(root,'link');link.rel='stylesheet';link.onload=ok;link.onerror=err;link.href='/'+s+'.css';
 }));
 const dlg=el(root,'dialog','','ed'),top=el(dlg,'div','','ed-top'),area=el(dlg,'div','','ed-body'),foot=el(dlg,'div','','ed-foot');
 dlg.setAttribute('aria-label','Entity Designer');
 const note=el(foot,'div','','ed-note');note.setAttribute('role','status');
 const actions=el(foot,'div','','ed-tools');
 let motion,draftSession;
 let c,m,previous,viewer,canvas,geometry,cleanPaint,advanced=false,auto=true,panel='general',editing=false,playing='idle',variant=-1;
 let dirty=false,saving=false,working=false,revision=0,queued=Promise.resolve(),timer,audio,controller,clip,openedDraft;
 const undo=[],redo=[],invalidDims=new Map();
 let collision,measurement,measureState={},aiState={},cleanAI,aiDraft;
 function closeAI(){
  cleanAI?.();cleanAI=null;
 }
 function go(key){
  panel=key;recent='';nav();render();
  rail.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 const lifecycle=setInterval(()=>{
  if(pr.app&&(pr.app.project!==pr||pr.app.isNoProjectSelected)&&!saving){
   if(dirty&&m)queue(capture());
   end();
  }
 },600);
 function closeMeasurement(){
  measurement?.dispose();measurement=null;collision=null;
 }
 function measureContext(p){
  return {p,c,m,previous,viewer,el,button,select,textInput,row,hint,title,t,status,change,remember,
   invalid:invalidDims,state:measureState,end:()=>{recent=''},render,
   go:key=>{panel=key;recent='';nav();render();rail.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})}};
 }
 const status=(msg='',error=false)=>{note.textContent=msg;note.classList.toggle('warning',error)};
 const warn=e=>{if(!signal.aborted){status(explain(e),true);if(!e.entity&&!e.code)console.error(e)}};
 const on=(n,ev,fn)=>n.addEventListener(ev,fn,{signal});
 const title=(p,s)=>el(p,'h2',s),hint=(p,s)=>el(p,'p',s,'ed-hint'),row=p=>el(p,'div','','ed-tools');
 function button(p,label,fn,action='',cls=''){
  const n=el(p,'button',label,cls);n.type='button';if(action)n.dataset.action=action;
  n.onclick=async()=>{
   if(saving||n.disabled||signal.aborted||working&&!['cancel-import','close'].includes(action))return;
   n.disabled=true;
   try{await fn(n)}catch(e){warn(e)}finally{n.disabled=false;updateHistory()}
  };
  return n;
 }
 function textInput(p,key,label,value,change,type='text'){
  const wrap=el(p,'label','','ed-input');el(wrap,'span',label);
  const n=el(wrap,'input');n.type=type;n.value=value??'';n.dataset.field=key;n.maxLength=120;
  n.oninput=()=>change(n.value,n);return n;
 }
 function select(p,key,label,items,value,change){
  const wrap=el(p,'label','','ed-input');el(wrap,'span',label);
  const n=el(wrap,'select');n.dataset.field=key;
  const seen=new Set();
  for(const item of items){
   const [id,name]=Array.isArray(item)?item:[item,item];if(seen.has(id))continue;
   n.add(new Option(name,id));seen.add(id);
  }
  if(value&&!seen.has(value))n.add(new Option(value,value));
  n.value=value||'';n.onchange=async()=>{try{await change(n.value)}catch(e){warn(e)}};
  return n;
 }
 function dropAudio(){if(audio){audio.pause();URL.revokeObjectURL(audio.src);audio=null}}
 function clear(){
  motion?.dispose();motion=null;
  revision++;closeAI();controller?.abort();cleanPaint?.();cleanPaint=null;
  closeMeasurement();dropAudio();viewer?.dispose();viewer=null;top.replaceChildren();area.replaceChildren();actions.replaceChildren();
  dlg.classList.remove('ed-full','ed-small','ed-keyboard');status('');
 }
 function titlebar(sub){
  const brand=el(top,'strong','Entity Designer');icon(brand,symbols[1]);el(top,'span',sub,'ed-sub');
 }
 function end(){
  if(signal.aborted||saving)return;
  clearInterval(lifecycle);clearTimeout(timer);clear();ctrl.abort();dlg.close();host.remove();active=null;
  canvas=geometry=clip=c=null;undo.length=redo.length=0;
 }
 function queue(value){
  clearTimeout(timer);
  if(value?.m?.ai&&!aiDraft)aiDraft=previous?.row.id||P.ident(value.m)+'@'+crypto.randomUUID();
  const subject=aiDraft,session=draftSession;
  queued=queued.catch(()=>{}).then(()=>P.draft(pr,value,subject,session));
  queued.catch(()=>status(t('Draft not stored. Save the project before closing.','No se guardó el borrador. Guarda el proyecto antes de cerrar.'),true));
  return queued;
 }
 function capture(){return {session:draftSession,motion:motion?.snapshot(),m:clone(m),added:new Map(c.added),actor:previous?.row.id,hash:previous?.sourceHash}}
 const saveDraft=async()=>{await pixels;return queue(capture())};
 function schedule(){
  dirty=true;clearTimeout(timer);timer=setTimeout(()=>saveDraft().catch(()=>{}),480);
 }
 async function leave(){
  if(saving)return;
  if(motion){motion.back();return}
  if(working){controller?.abort();if(!m)end();return}
  await pixels;
  if(dirty){
   if(!confirm(t('Keep a local draft and close Entity Designer?','¿Conservar un borrador local y cerrar Entity Designer?')))return;
   await saveDraft();
  }
  end();
 }
 function closeButton(){const b=button(top,'×',leave,'close','ed-close');b.setAttribute('aria-label',t('Close','Cerrar'))}
 active={exit:()=>{leave().catch(warn)},busy:()=>saving};
 // File inputs also bubble cancel. Only a request on the dialog should close the editor.
 dlg.oncancel=e=>{if(e.target!==e.currentTarget)return;e.preventDefault();active?.exit()};
 on(document,'visibilitychange',()=>{if(document.hidden&&dirty&&!saving)saveDraft().catch(()=>{})});
 on(dlg,'keydown',e=>{
  if(motion){motion.keyboard(e);return}
  if(e.key==='Escape'){e.preventDefault();if(dlg.classList.contains('ed-full'))dlg.classList.remove('ed-full');else active?.exit();return}
  if(!e.ctrlKey||!m||saving||working||!editing)return;
  if(e.key.toLowerCase()==='s'){e.preventDefault();review().catch(warn)}
  if(e.key.toLowerCase()==='z'&&!/INPUT|TEXTAREA/.test(e.target.tagName)){
   e.preventDefault();travel(e.shiftKey?redo:undo,e.shiftKey?undo:redo).catch(warn);
  }
 });
 function size(){
  if(!window.visualViewport)return;
  const v=visualViewport;dlg.style.setProperty('--ed-h',v.height+'px');dlg.style.setProperty('--ed-y',v.offsetTop+'px');
  dlg.classList.toggle('ed-keyboard',v.height<460&&/INPUT|TEXTAREA/.test(root.activeElement?.tagName||''));
 }
 if(window.visualViewport){on(visualViewport,'resize',size);on(visualViewport,'scroll',size)}
 on(dlg,'focusin',size);on(dlg,'focusout',()=>requestAnimationFrame(size));

 async function home(opts={}){
  clear();aiState={};aiDraft=null;m=previous=canvas=geometry=clip=null;dirty=editing=false;undo.length=redo.length=0;
  area.className='ed-body ed-gallery';titlebar(pr.displayName);closeButton();
  const page=el(area,'div','','ed-page');
  controller=new AbortController();working=true;status(t('Reading project…','Leyendo el proyecto…'));
  try{
   await queued.catch(()=>{});
   c=await P.scan(pr,controller.signal,n=>status(t('Reading files','Leyendo archivos')+' · '+n));
   const history=await EntityJournal.history(pr);
   openedDraft=await P.draft(pr).catch(()=>null);
   if(signal.aborted)return;
   working=false;
   if(history){
    const restore=async()=>{
     if(!confirm(t('Restore files from the last Entity Designer backup?','¿Restaurar los archivos de la última copia de Entity Designer?')))return;
     saving=true;try{await EntityJournal.undo(pr)}finally{saving=false}
     return home();
    };
    button(actions,history.pending?t('Recover save','Recuperar guardado'):t('Undo last save','Deshacer guardado'),restore,'restore');
    if(history.pending){status(t('Recover the interrupted save before editing.','Recupera el guardado interrumpido antes de editar.'),true);return}
   }
   const drafts=await P.draft(pr,undefined,'*').catch(()=>[]);
   async function resumeAI(key){
    const item=await P.draft(pr,undefined,key);
    if(!item||signal.aborted)return;
    const ref=item.actor&&c.entities.find(x=>x.id===item.actor);
    const data=ref&&await P.existing(c,ref);
    if(item.actor&&(!data||data.sourceHash!==item.hash)){
     status(t('The source changed. Review the original in code before resuming.','El origen cambió. Revisa el original en código antes de retomar.'),true);return;
    }
    aiDraft=key;P.setAssets(c,item.added,item.m);
    return start(item.m,data,true,false,item.motion,item.session);
   }
   for(const key of drafts){
    const banner=el(page,'div','','ed-banner');
    el(banner,'strong',t('Behavior draft','Borrador de comportamiento')+' · '+key.split('@')[0]);
    button(banner,t('Resume','Retomar'),()=>resumeAI(key),'ai-resume','primary');
    button(banner,t('Discard','Descartar'),async()=>{
     if(!confirm(t('Discard this behavior draft?','¿Descartar este borrador de comportamiento?')))return;
     await P.draft(pr,null,key);return home();
    },'ai-discard');
   }
   const existing=async row=>{
    if(drafts.includes(row.id))return resumeAI(row.id);
    const data=await P.existing(c,row);return start(data.m,data);
   };
   async function available(){
    if(!openedDraft)return true;
    if(!confirm(t('Discard the earlier draft to begin a new edit?','¿Descartar el borrador anterior para comenzar otra edición?')))return false;
    await queue(null);openedDraft=null;return true;
   }
   if(openedDraft){
    const banner=el(page,'div','','ed-banner');
    el(banner,'strong',t('Local draft','Borrador local')+' · '+(openedDraft.m.name||P.ident(openedDraft.m)));
    button(banner,t('Resume','Retomar'),async()=>{
     const ref=openedDraft.actor&&c.entities.find(x=>x.id===openedDraft.actor);
     const data=ref&&await P.existing(c,ref);
     if(openedDraft.actor&&(!data||data.sourceHash!==openedDraft.hash)){
      status(t('The source changed. Save a copy before resuming.','El origen cambió. Guarda una copia antes de retomar.'),true);return;
     }
     P.setAssets(c,openedDraft.added,openedDraft.m);
     return start(openedDraft.m,data,true,false,openedDraft.motion,openedDraft.session);
    },'resume','primary');
    button(banner,t('Discard','Descartar'),async()=>{if(await available())return home()},'discard');
   }
   const personal=()=>{
    if(!c.templates.length)return;
    title(page,t('My templates','Mis plantillas'));
    const cards=el(page,'div','','ed-cards');
    for(const {doc} of c.templates)button(cards,doc.title,async()=>{if(await available())return start(P.fromTemplate(c,doc.model))},'','ed-card');
   };
   if(opts.templates)personal();
   title(page,t('Create an entity','Crear una entidad'));
   hint(page,t('Choose a starting point. You can change the settings later.','Elige un punto de partida. Después puedes cambiar los ajustes.'));
   const cards=el(page,'div','','ed-cards');
   for(const tpl of R.templates){
    const n=button(cards,'',async()=>{if(await available())return start(P.fresh(c,tpl.id))},'','ed-card');
    n.dataset.template=tpl.id;portrait(n,tpl.id);const text=el(n,'span');el(text,'b',t(...tpl.label));el(text,'small',t(...tpl.description));
   }
   title(page,t('Behavior templates','Plantillas de comportamiento'));
   hint(page,t('Native templates use Bedrock 1.21.130 or later. Advanced Vigía requires 1.26.0 and stable Script API 2.4.0. Review the changes before saving.',
    'Las plantillas nativas requieren Bedrock 1.21.130 o posterior. Vigía avanzado requiere 1.26.0 y Script API 2.4.0 estable. Revisa los cambios antes de guardar.'));
   const aiCards=el(page,'div','','ed-cards');
   for(const [key,en,es,desc,descripcion] of [
    ['guardian','Vigía · Guardian','Vigía · Guardián','Guard against zombies. Bedrock controls pursuit and return.','Vigila a los zombis. Bedrock controla la persecución y el regreso.'],
    ['advanced','Vigía · Script API','Vigía · Script API','Signal once, allow three seconds out of sight and guard a 14-block perimeter.','Alerta una vez, espera tres segundos sin visión y vigila un perímetro de 14 bloques.'],
    ['companion','Protector','Protector','Tame with a bone. Defends its owner.','Domestícalo con un hueso. Defiende a su dueño.'],
    ['flee','Sprinter','Corredor','Runs away from nearby players.','Huye de los jugadores cercanos.'],
    ['npc','Interactive NPC','NPC interactivo','Greets a player with a sound.','Saluda al jugador con un sonido.'],
    ['merchant','Baker','Panadero','Trades one emerald for bread.','Cambia una esmeralda por pan.'],
    ['boss','Two-phase boss','Jefe de dos fases','Speeds up at half health.','Acelera al perder la mitad de su vida.'],
    ['vehicle','Mount','Montura','Player steering while mounted.','Control del jugador mientras está montado.']
   ]){
    const n=button(aiCards,'',async()=>{
     if(!await available())return;
     const advanced=key==='advanced',model=await P.aiPreset(c,advanced?'guardian':key,advanced?'script':'native');
     if(signal.aborted)return;
     let i=1;const stem=model.slug;
     while(c.entities.some(x=>x.id===P.ident(model)))model.slug=stem+'_'+(++i);
     await start(model,null,false,true);
    },'','ed-card');
    n.dataset.aiPreset=key;portrait(n,key==='guardian'||key==='advanced'?'golem':key==='flee'?'peaceful':key==='boss'?'hostile':'companion');
    const text=el(n,'span');el(text,'b',t(en,es));el(text,'small',t(desc,descripcion));
   }
   if(!opts.templates)personal();
   if(c.entities.length){
    title(page,t('Project entities','Entidades del proyecto'));
    const list=el(page,'div','','ed-list');
    const draw=q=>{
     list.replaceChildren();
     for(const actor of c.entities.filter(x=>(x.id+' '+x.path).toLowerCase().includes(q)).slice(0,150)){
      const b=button(list,actor.id,async()=>{if(await available())return existing(actor)},'','ed-row');
      b.dataset.actor=actor.id;el(b,'small',actor.path);
     }
    };
    const search=textInput(page,'search',t('Find by name or path','Buscar nombre o ruta'),'',q=>draw(q.toLowerCase()),'search');
    page.append(list);draw('');
    if(c.entities.length<6)search.parentElement.hidden=true;
   }
   if(c.blocked.length)hint(page,t('Unreadable or oversized files','Archivos ilegibles o demasiado grandes')+' · '+c.blocked.slice(0,5).join(', '));
   status(c.target+' · '+c.entities.length+' '+t('entities','entidades'));
   const id=opts.card?P.ident(opts.card):null;
   const match=x=>opts.path&&(opts.path===x.path||opts.path.endsWith('/'+P.projectPath(c,x.path))||opts.path===P.projectPath(c,x.path));
   const found=c.entities.find(x=>x.id===id||match(x))||c.entities.find(x=>x.id===c.clients.find(match)?.id);
   if(opts.legacy&&!openedDraft){
    const {name,slug,namespace,texture,health,speed}=opts.legacy;
    return start({...P.fresh(c,'golem'),name,slug,namespace,health,initial:health,speed,texture:'textures/blocks/'+texture,mode:speed?'walk':'still',stroll:speed>0,float:speed>0,pushable:speed>0,animationSlots:speed?{walk:'@march'}:{}});
   }
   if(found&&!openedDraft)return existing(found);
   if(opts.card&&!found)status(t('The original file is missing. The old card was kept.','Falta el archivo original. Se conservó la ficha anterior.'),true);
  }catch(e){warn(e)}finally{working=false}
 }
 async function start(state,data=null,resumed=false,behavior=false,resume=null,session=null){
  draftSession=session||crypto.randomUUID();
  aiState={};
  invalidDims.clear();measureState={};m=clone(state);previous=data;auto=!m.slug;dirty=resumed;advanced=false;
  variant=-1;playing=m.animationSlots.idle?'idle':'walk';panel=behavior?'ai':'general';
  await layout();
  if(resume){go('animation');await animate(resume.mode,resume.source,resume.slot,resume)}
 }
 function updateHistory(){
  const prev=root.querySelector('[data-action=undo]'),next=root.querySelector('[data-action=redo]');
  if(prev)prev.disabled=!undo.length;if(next)next.disabled=!redo.length;
 }
 let recent='';
 function trimHistory(){
  while(undo.length>36)undo.shift();
  // Several high-resolution paint strokes can otherwise pin many encoded
  // PNGs in undo. Count shared snapshots only once and retain one undo.
  const seen=new Set();let total=0;
  for(let i=undo.length-1;i>=0;i--)for(const bytes of undo[i].added.values()){
   if(seen.has(bytes))continue;
   seen.add(bytes);total+=typeof bytes==='string'?bytes.length*2:bytes.byteLength;
   if(total>32*1024*1024&&i<undo.length-1){undo.splice(0,i+1);return}
  }
 }
 function remember(key=''){
  if(!key||key!==recent){
   undo.push(capture());trimHistory();
   redo.length=0;
  }
  recent=key;schedule();updateHistory();
 }
 async function travel(a,b){
  if(!a.length||working)return;
  await pixels;b.push(capture());const snap=a.pop();m=snap.m;P.setAssets(c,snap.added,m);
  recent='';invalidDims.clear();variant=-1;auto=!m.slug||m.slug===F.slug(m.name);schedule();await layout();
 }
 async function back(){
  if(working)return;
  if(dirty)await saveDraft();
  return home();
 }
 let props,stage,rail,identifier;
 async function layout(){
  clear();editing=true;working=false;
  titlebar(m.name||pr.displayName);button(top,'↶',()=>travel(undo,redo),'undo').title=t('Undo','Deshacer');
  button(top,'↷',()=>travel(redo,undo),'redo').title=t('Redo','Rehacer');
  button(top,advanced?t('Advanced','Avanzado'):t('Basic','Básico'),n=>{
   advanced=!advanced;n.textContent=advanced?t('Advanced','Avanzado'):t('Basic','Básico');
   if(panel==='advanced'&&!advanced)panel='general';nav();render();
  },'mode');
  button(top,'⛶',()=>dlg.classList.toggle('ed-full'),'expand').title=t('Expand preview','Ampliar vista');
  closeButton();
  area.className='ed-body ed-edit';
  rail=el(area,'div','','ed-tabs');stage=el(area,'div','','ed-stage');props=el(area,'div','','ed-props');
  viewer=SuperiorEntityView.mount(stage,{t,onResize:(...args)=>collision?.resize(...args),
   onScene:(key,value)=>measurement?.refresh(key,value)});
  identifier=el(rail,'div','','ed-id');
  button(actions,t('Gallery','Galería'),back,'back');
  button(actions,t('Review & save','Revisar y guardar'),review,'review','primary');
  nav();updateHistory();try{await loadPreview()}catch(e){warn(e)}render();
 }
 function nav(){
  rail.replaceChildren(identifier);identifier.textContent=P.ident(m);
  for(const [key,labels] of Object.entries({general:L.general,ai:L.ai,...L})){
   if(key==='advanced'&&!advanced)continue;
   const btn=button(rail,t(...labels),()=>{
    if(working)return;
    dlg.classList.toggle('ed-small',key===panel&&!dlg.classList.contains('ed-small'));
    panel=key;recent='';nav();render();rail.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
   });
   btn.dataset.panel=key;icon(btn,symbols[Object.keys(L).indexOf(key)]);
   btn.setAttribute('aria-pressed',key===panel);
  }
 }
 function dimensions(){
  viewer?.update({width:m.width,height:m.height,scale:m.scale});collision?.refresh();
  if(!invalidDims.size&&note.textContent===t('Review the collision size and scale.','Revisa la colisión y la escala.'))status();
 }
 function play(slot,restart=true){playing=slot;clip=P.animationFor(c,m.animationSlots[slot]);viewer.update({animation:clip,restart})}
 function basePaint(){
  const surface=Paint.surface();
  if(m.geometry==='@vigia'){
   const ctx=surface.getContext('2d'),pixels=ctx.getImageData(0,0,surface.width,surface.height);
   for(let i=0;i<pixels.data.length;i+=4){
    const [r,g,b]=pixels.data.subarray(i,i+3);
    if(b>r&&g>r){pixels.data[i]=Math.round(b*.36);pixels.data[i+1]=Math.round(g*.32);pixels.data[i+2]=Math.round(b*.53)}
   }
   ctx.putImageData(pixels,0,0);ctx.fillStyle='#e53538';ctx.fillRect(0,27,38,2);ctx.fillRect(40,25,10,5);
   ctx.fillStyle='#ffce69';ctx.fillRect(25,48,8,12);ctx.fillRect(9,10,2,2);ctx.fillRect(15,10,2,2);
  }
  return surface;
 }
 async function loadPreview(){
  const token=++revision;
  geometry=P.modelFor(c,m);viewer.update({geometry});play(playing,false);dimensions();
  const texture=variant<0?m.texture:m.variants[variant];
  canvas=null;
  let source,mat;
  if(texture==='@paint')source=basePaint();
  else{
   const data=texture&&await P.readBytes(c,'RP/'+texture+'.png');
   if(data)source=Paint.surface(await P.image(data));
   else if(texture?.startsWith('textures/blocks/')){
    mat=MobileEntity.textures.find(x=>texture==='textures/blocks/'+x.id);
    if(mat)source=Paint.surface(null,mat);
   }
  }
  if(signal.aborted||token!==revision)return;
  canvas=source;viewer.update({texture:canvas||null});
  status(mat?t('Vanilla material · approximate colors','Material vanilla · colores aproximados'):
   !canvas?t('Texture unavailable. Select a project PNG.','Textura no disponible. Elige un PNG del proyecto.'):P.ident(m),!canvas);
 }

 function notes(p,issues){
  for(const issue of issues){
   const entry=el(p,'div',t(...issue.message),'ed-alert '+issue.level);
   if(issue.fix)button(entry,t('Apply suggestion','Aplicar sugerencia'),async()=>{
    remember();Object.assign(m,issue.fix);await layout();
   },'fix');
  }
 }
 function change(key,value,rebuild=false){
  remember(rebuild?'':key);
  if(key==='health'&&(m.initial===m.health||m.initial>value)){
   m.initial=value;const n=props.querySelector('[data-field="initial"]');if(n)n.value=value;
  }
  if(key==='mode'&&value!=='still')m.gravity=value==='walk';
  if(key==='slug')auto=false;
  if(key==='name'&&!previous&&auto){
   m.slug=F.slug(value);const n=props.querySelector('[data-field="slug"]');if(n)n.value=m.slug;
  }
  m[key]=value;
  identifier.textContent=P.ident(m);
  if(['namespace','name','slug'].includes(key)&&!note.classList.contains('warning'))status(P.ident(m));
  const tag=props.querySelector('[data-identifier]');if(tag)tag.textContent=P.ident(m);
  if(['scale','width','height'].includes(key))dimensions();
  if(rebuild)render(true);
 }
 let catalog;
 async function suggestions(node,f){
  const k=f.type==='item'?'items':'entities';
  catalog??=(options.catalog?options.catalog():fetch('/catalog.json').then(r=>r.json()));
  const local=k==='items'?c.items:c.entities.map(x=>x.id);
  const ids=[...new Set([...local,...(await catalog).groups[k]])];
  if(!node.isConnected)return;
  const choices=el(node.parentElement,'div','','ed-suggestions');
  function filter(query){
   choices.replaceChildren();
   const found=ids.filter(x=>x.toLowerCase().includes(query.toLowerCase()));
   for(const id of found.slice(0,12)){
    const b=button(choices,id,()=>{node.value=id;change(f.key,id);choices.replaceChildren()});
    b.onpointerdown=e=>e.preventDefault();
   }
  }
  node.onfocus=()=>filter('');node.addEventListener('input',()=>filter(node.value));
  node.onblur=()=>setTimeout(()=>choices.replaceChildren(),200);
 }
 function field(p,f){
  if(f.when&&!f.when(m))return;
  const card=el(p,'div','','ed-control'),label=t(...f.label),k=f.key;
  if(f.dimension){collision.control(card,f);return}
  if(f.type==='boolean'){
   const line=el(card,'label','','ed-toggle');el(line,'span',label);
   const n=el(line,'input');n.type='checkbox';n.dataset.field=k;n.checked=!!m[k];
   n.onchange=()=>change(k,n.checked,true);
  }else if(f.type==='select')select(card,k,label,f.options.map(k=>[k,t(...words[k])]),m[k],v=>change(k,v,true));
  else{
   const numeric=f.type==='number',n=textInput(card,k,label,m[k],v=>change(k,numeric?Number(v):v),numeric?'number':'text');
   if(numeric){
    Object.assign(n,{min:f.min,max:f.max,step:f.step});
    if(['speed','resistance','tameChance'].includes(k)){
     const range=el(card,'input');range.type='range';range.min=f.min;range.max=Math.min(f.max,Math.max(4,m[k]));range.step=f.step;range.value=m[k];
     range.setAttribute('aria-label',label);
     range.oninput=()=>{n.value=range.value;change(k,+n.value)};
     n.addEventListener('input',()=>{range.value=n.value});
    }
   }
   if(f.type==='item'||f.type==='entity')suggestions(n,f).catch(warn);
  }
  hint(card,t(...f.help));
 }
 function fields(p){
  if(['general','movement','combat','interaction'].includes(panel)){
   const jump=button(p,t('Behavior','Comportamiento')+(m.ai?' · '+m.ai.states.length+' '+t('states','estados'):'  ›'),()=>go('ai'),'behavior','primary');
   if(panel==='general')button(p,t('Animations','Animaciones')+'  ›',()=>go('animation'),'motions');
   if(m.ai)hint(p,t('Check shared movement and attack rules here before changing a basic goal.','Revisa aquí las reglas de movimiento y ataque antes de cambiar una tarea básica.'));
   if(previous?.m?.ai&&!previous.trusted)el(p,'div',t('The behavior file changed outside the designer. Review the differences before saving.','El archivo cambió fuera del diseñador. Revisa las diferencias antes de guardar.'),'ed-alert');
  }
  const dims=['width','height','scale'];
  if(panel==='general'){
   textInput(p,'name',t('Display name','Nombre visible'),m.name,v=>change('name',v)).placeholder='Brisa';
   const id=el(p,'code',P.ident(m),'ed-code');id.dataset.identifier='';
   if(advanced||!F.valid(m.namespace)){
    for(const [k,label] of [['namespace',t('Namespace','Prefijo')],['slug',t('Identifier','Identificador')]]){
     const n=textInput(p,k,label,m[k],v=>change(k,v));n.readOnly=!!previous;
    }
   }
   if(previous)hint(p,t('Renaming keeps the existing identifier.','Cambiar el nombre conserva el identificador actual.'));
  }
  if(panel==='hitbox'){
   collision=Measure.collision(measureContext(p));
  }
  const group=R.fields.filter(f=>dims.includes(f.key)?panel==='hitbox':f.category===panel);
  for(const f of group)field(p,f);
  button(p,t('Restore category defaults','Restaurar valores de la categoría'),()=>{
   const defaults=R.defaults(m.template);remember();
   for(const f of group){m[f.key]=defaults[f.key];invalidDims.delete(f.key)}dimensions();render();
  },'reset-fields');
  const checks=el(p,'div');
  const update=()=>{
   checks.replaceChildren();notes(checks,R.issues(m,previous?.row.doc.format_version||c.target,{preserveVersion:!!previous}).filter(x=>x.level!=='suggestion'));
  };
  p.onchange=update;update();
 }
 function openFile(path){
  return async()=>{
   if(dirty)await saveDraft();
   if(!P.allowedPath(c,path))return;
   const handle=await pr.fileSystem.getFileHandle(P.projectPath(c,path));
   await pr.openFile(handle,{isTemporary:false});end();
  };
 }
 function advancedPanel(p){
  const rows=new Set([previous?.row.path,previous?.client?.path,c.geos.get(m.geometry)?.path,...Object.values(m.animationSlots).map(v=>c.clips.get(v)?.path)]);
  const target=previous?.row.doc.format_version||c.target;
  el(p,'code',target+' · '+P.ident(m),'ed-code');
  for(const path of rows)if(path&&P.allowedPath(c,path))button(p,path,openFile(path),'source','ed-row');
  hint(p,t('Review components below. Open a file in code to edit custom filters, events and groups. Save and close that file before returning.',
   'Revisa los componentes. Abre el archivo en código para editar filtros, eventos y grupos personalizados. Guarda y cierra ese archivo antes de volver.'));
  let doc=previous?.row.doc;
  try{
   const result=P.prepare(c,m,previous);
   const raw=result.changes.get(result.path);
   if(raw)doc=P.documentOf(raw);
  }catch(e){hint(p,explain(e))}
  if(doc)for(const [key,v] of Object.entries(doc['minecraft:entity']||{})){
   const details=el(p,'details');el(details,'summary',key);el(details,'pre',JSON.stringify(v,null,2));
  }
 }
 function importFiles(kind='mixed',all=false){
  if(working)return;
  props.querySelector('input[data-field=import]')?.remove();
  const n=el(props,'input');n.type='file';n.multiple=true;n.hidden=true;n.dataset.field='import';
  if(!all)n.accept=P.pickerTypes[kind];
  n.oncancel=()=>{n.remove();status(t('Selection cancelled.','Selección cancelada.'))};
  n.onchange=()=>{
   const files=Array.from(n.files||[]);n.remove();
   if(files.length)receive(files,kind).catch(warn);
   else status(t('Selection cancelled.','Selección cancelada.'));
  };
  n.click();
 }
 function picker(p,kind,label,action){
  const tools=row(p);
  button(tools,label,()=>importFiles(kind),action);
  if(globalThis.SBLibrary?.pickFiles)button(tools,t('Library','Biblioteca'),async()=>{
   const files=await SBLibrary.pickFiles(kind);
   if(files.length&&p.isConnected&&!signal.aborted)await receive(files,kind);
  },action+'-library');
  button(tools,t('All files','Todos los archivos'),()=>importFiles(kind,true),action+'-all');
 }
 async function receive(files,kind='mixed'){
  if(working||saving||!editing)return;
  working=true;area.inert=true;
  const current=c,task=controller=new AbortController();
  const cancel=button(actions,t('Cancel','Cancelar'),()=>task.abort(),'cancel-import');
  try{
   await pixels;
   const snap=capture(),next=clone(m);
   const sources=P.bindings(next).sources;
   const result=await P.importFiles(c,files,{kind,signal:task.signal,sources,progress:(i,count,name)=>{
    status(t('Checking imported files…','Revisando archivos…')+' '+i+' / '+count+' · '+name);
   }});
   if(signal.aborted||current!==c)return;
   cancel.remove();
   P.associate(c,next,result,previous);m=next;
   undo.push(snap);trimHistory();redo.length=0;schedule();recent='';
   variant=-1;await loadPreview();render();updateHistory();
   const ambiguous=Object.keys(m.imports.choices).length;
   const missing=Object.values(m.animationSlots).flatMap(id=>P.missingBones(c,m,id));
   if(ambiguous)status(t('Choose the matching resources before saving.','Elige los recursos correspondientes antes de guardar.'),true);
   else if(missing.length)status(t('Missing bones','Faltan huesos')+' · '+[...new Set(missing)].join(', '),true);
   else status(t('Check the selected resources before saving.','Revisa los recursos seleccionados antes de guardar.'));
  }catch(e){
   if(e.name==='AbortError')status(t('Selection cancelled.','Selección cancelada.'));
   else throw e;
  }finally{cancel.remove();area.inert=false;working=false}
 }
 async function chooseTexture(k,v){
  remember();if(k===-1)P.assign(m,'texture',v);else m.variants[k]=v;variant=k;
  await loadPreview();render();
 }
 function appearance(p){
  const mixed=row(p);
  button(mixed,t('Import model, PNG or animations','Importar modelo, PNG o animaciones'),()=>importFiles(),'import','primary');
  button(mixed,t('All files','Todos los archivos'),()=>importFiles('mixed',true),'import-all');
  if(globalThis.SBLibrary?.pickFiles)button(mixed,t('Library','Biblioteca'),async()=>{
   const files=await globalThis.SBLibrary.pickFiles('entity');
   if(files?.length&&!signal.aborted)await receive(files);
  },'library-import');
  picker(p,'geometry',t('Import geometry','Importar geometría'),'geometry-import');
  hint(p,t('Select related files together. The original files stay unchanged.','Elige los archivos relacionados juntos. Se conservan los originales.'));
  const presets=previous?[]:[['@brisa','Brisa'],['@vigia','Vigía'],['@golem',t('Golem','Gólem')]];
  const pending=m.imports?.choices;
  const choice=['?',t('Choose a match','Elige una opción')];
  const candidates=pending?.geometry?[choice,...pending.geometry]:[];
  const model=select(p,'geometry',t('Geometry','Geometría'),[...candidates,...presets,...c.geos.keys()],pending?.geometry?'?':m.geometry,async v=>{
   if(v==='?')return;
   remember();P.assign(m,'geometry',v);
   if(!previous&&v.startsWith('@')&&!m.imports.manual.texture&&!m.imports.textures.length){
    m.texture=v==='@golem'?'textures/blocks/copper_block':'@paint';
   }
   P.associate(c,m,{},previous);
   await loadPreview();render();
  });
  if(pending?.geometry)model.options[0].disabled=true;
  if(pending?.texture){
   const skin=select(p,'texture-match',t('Main texture','Textura principal'),[choice,...pending.texture,m.texture].filter(Boolean),'?',v=>chooseTexture(-1,v));
   skin.options[0].disabled=true;
  }
  if(geometry){
   const b=viewer.bounds();
   hint(p,[geometry.description.identifier,b?.bones+' '+t('bones','huesos'),b?.cubes+' '+t('cubes','cubos')].join(' · '));
   notes(p,A.validateGeometry(geometry));
   for(const id of new Set(Object.values(m.animationSlots))){
    const missing=P.missingBones(c,m,id);
    if(missing.length)el(p,'div',id+' · '+t('Missing bones','Faltan huesos')+' · '+missing.join(', '),'ed-alert');
   }
  }
  if(c.added.size){
   title(p,t('Pending resources','Recursos pendientes'));
   for(const path of c.added.keys()){
    const name=m.imports?.sources?.[path];
    el(p,'small',(name&&name!==last(path)?name+' → ':'')+path,'ed-code');
   }
  }
  if(c.geos.size>1)hint(p,t('Choose a geometry above to inspect each model.','Selecciona una geometría para inspeccionar cada modelo.'));
 }
 let pixels=Promise.resolve(),paintGen=0;
 function texturePanel(p){
  const paths=P.pngPaths(c);
  picker(p,'texture',t('Import PNG','Importar PNG'),'import');
  const materials=MobileEntity.textures.map(x=>['textures/blocks/'+x.id,x.label]);
  select(p,'texture',t('Main texture','Textura principal'),[...(!previous?[['@paint',m.geometry==='@vigia'?'Vigía':'Brisa']]:[]),...paths,...materials],m.texture,v=>chooseTexture(-1,v));
  if(m.variants.length){
   const line=row(p);
   [m.texture,...m.variants].forEach((v,i)=>{
    const b=button(line,i===0?t('Main','Principal'):'#'+i,async()=>{variant=i-1;await loadPreview();render()});
    b.setAttribute('aria-pressed',variant===i-1);b.title=v;
   });
  }
  if(variant>=0){
   select(p,'skin',t('Variant','Variante'),paths,m.variants[variant],v=>chooseTexture(variant,v));
   button(p,t('Remove variant','Quitar variante'),async()=>{
    remember();m.variants.splice(variant,1);variant=-1;await loadPreview();render();
   });
  }
  const name=variant<0?m.texture:m.variants[variant];
  if((c.shared.get(name)||0)>1)el(p,'div',t('Other entities use this texture. Edits will be saved to a private copy.',
   'Otras entidades usan esta textura. Se guardará una copia independiente.'),'ed-alert');
  if(!canvas)return;
  const desc=geometry?.description;
  hint(p,canvas.width+' × '+canvas.height+' px · '+t('Editing always creates a copy.','Cada edición crea una copia.'));
  if(desc&&desc.texture_width*canvas.height!==desc.texture_height*canvas.width)
   el(p,'div',t('This PNG has different proportions from the model UV map.','Las proporciones del PNG difieren del mapa UV.'),'ed-alert');
  const tools=row(p);
  const freshName=()=>{
   const slug=F.slug(m.slug||m.name)||'skin';
   let path,i=1;
   do{path='textures/entity/'+slug+'_skin_'+i++}while(c.added.has('RP/'+path+'.png')||c.handles.has('RP/'+path+'.png'));
   return path;
  };
  button(tools,t('Edit a copy','Editar copia'),b=>{
   b.hidden=true;
   const index=variant,target=freshName(),image=canvas;
   const editor=el(p,'div');
   let changed=false;
   cleanPaint=MobileArt.entity.editor(editor,image,geometry,{el,button,t,preview:()=>viewer?.update({texture:image}),finish:()=>{
    if(!changed){
     remember();changed=true;
     if(index<0)P.assign(m,'texture',target);else m.variants[index]=target;
    }
    const token=++paintGen;
    pixels=Paint.bytes(image).then(bytes=>{
     if(token!==paintGen||signal.aborted)return;
     c.added.set('RP/'+target+'.png',bytes);schedule();
    });
    pixels.catch(warn);
   }});
   editor.scrollIntoView({block:'nearest'});
  },'edit-texture');
  if(m.variants.length<12)button(tools,t('Add variant','Añadir variante'),async()=>{
   await pixels;
   const v=freshName(),bytes=await Paint.bytes(canvas);
   remember();c.added.set('RP/'+v+'.png',bytes);m.variants.push(v);variant=m.variants.length-1;
   await loadPreview();render();
  },'add-variant');
  if(m.variants.length)hint(p,t('One skin is chosen at random on spawn.','Se elige una textura al azar al aparecer.'));
 }
 async function previewAudio(id,volume){
  dropAudio();
  const sounds=c.sounds.get(id)?.sounds||[];
  for(const item of sounds){
   const name=typeof item==='string'?item:item?.name;
   const path=['ogg','wav','mp3'].map(ext=>'RP/'+name+'.'+ext).find(p=>c.handles.has(p));
   if(!path)continue;
   const data=await P.readBytes(c,path);
   if(signal.aborted||panel!=='effects')return;
   audio=new Audio(URL.createObjectURL(new Blob([data])));
   audio.volume=Math.max(0,Math.min(1,volume??(Number(item.volume)||1)));
   audio.onended=dropAudio;
   try{await audio.play();return}catch{dropAudio()}
  }
  status(t('No playable local sound was found.','No se encontró un sonido local compatible.'),true);
 }
 async function animate(mode,source='',slot='',resume=null){
  if(working||motion||!editing)return;
  if(!geometry?.bones?.length){status(t('Choose a model with bones in Model first.','Primero elige un modelo con huesos en Modelo.'),true);return}
  const token=revision;
  working=true;
  try{
   const style=el(root,'link');style.rel='stylesheet';
   const ready=new Promise((resolve,reject)=>{style.onload=resolve;style.onerror=reject});
   style.href='/animation-editor.css';
   const [editor]=await Promise.all([import('./animation-editor.js'),ready]).catch(e=>{style.remove();throw e});
   if(signal.aborted||revision!==token||panel!=='animation'){style.remove();return}
   const before=dirty;
   function exit(staged){
    motion?.dispose();motion=null;recent='';clearTimeout(timer);dirty=before||staged;
    nav();render();play(playing,false);updateHistory();
    if(dirty)schedule();else queue(null).catch(warn);
   }
   async function stage(request){
    const snap=capture();delete snap.motion;
    const result=P.stageClip(c,m,request);
    if(result.changed){undo.push(snap);trimHistory();redo.length=0}
    if(request.slot)playing=request.slot;
    exit(result.changed);
    if(result.changed||dirty){await saveDraft();await review()}
    else status(t('No changes','Sin cambios'));
   }
   motion=editor.mount({css:style,mode,source,slot,resume,c,m,geometry,texture:!!canvas,dlg,top,foot,area,rail,props,viewer,root,el,t,
    slots:Panels.motions,exit,stage,schedule,warn,openFile:path=>openFile(path)()});
  }finally{working=false}
 }
 function render(keep=false){
  if(!editing||signal.aborted)return;
  const scroll=keep?props.scrollTop:0;cleanPaint?.();cleanPaint=null;dropAudio();
  closeAI();closeMeasurement();viewer.update({handles:panel==='hitbox'});
  props.replaceChildren();props.onchange=null;title(props,t(...L[panel]));
  const ctx={c,m,previous,p:props,el,button,select,textInput,row,hint,title,t,render,remember,status,play,previewAudio,picker,advanced,animate};
  const unresolved=Object.keys(m.imports?.choices||{});
  if(unresolved.length){
   const box=el(props,'div',t('Choose the matching resources before saving.','Elige los recursos correspondientes antes de guardar.'),'ed-alert');
   for(const dest of new Set(unresolved.map(k=>['texture','geometry'].includes(k)?'appearance':'animation')))
    if(panel!==dest)button(box,t(...L[dest]),()=>{panel=dest;nav();render()});
  }
  if(panel==='ai'){
   const token=el(props,'div','','ai-root');
   token.textContent=t('Opening behavior…','Abriendo comportamiento…');
   import('./entity-ai-ui.js').then(AI=>{
    if(signal.aborted||panel!=='ai'||!token.isConnected||!editing)return;
    token.replaceChildren();cleanAI=AI.mount({...ctx,p:token,viewer,state:aiState,go});
   }).catch(e=>{if(token.isConnected){token.textContent=t('Reopen this tab to try again.','Vuelve a abrir esta pestaña para reintentar.');warn(e)}});
  }else if(panel==='measure')measurement=Measure.panel(measureContext(props));
  else if(panel==='appearance')appearance(props);
  else if(panel==='texture')texturePanel(props);
  else if(panel==='advanced')advancedPanel(props);
  else if(['animation','effects','egg'].includes(panel))Panels[panel](ctx);
  else fields(props);
  props.scrollTop=scroll;
 }
 function previewChange(parent,r){
  const d=el(parent,'details','','ed-review');
  el(d,'summary',(r.text===null?'− ':r.before===null?'+ ':'↔ ')+r.label);
  d.ontoggle=()=>{
   if(!d.open||d.childElementCount>1)return;
   if(r.text===null){
    hint(d,t('Remove this managed file. Undo keeps the previous contents.','Quitar este archivo administrado. Deshacer conserva el contenido anterior.'));
    el(d,'pre',String(r.before).slice(0,80000));
   }else if(typeof r.text==='string'){
    const pair=el(d,'div','','ed-pair');
    if(r.before!==null)el(pair,'pre',r.before.slice(0,80000));
    el(pair,'pre',r.text.slice(0,80000));
    if(r.text.length>80000||r.before?.length>80000)hint(d,t('First 80,000 characters shown.','Se muestran los primeros 80.000 caracteres.'));
   }else hint(d,'PNG · '+r.text.byteLength+' bytes');
  };
 }
 async function review(){
  if(working||saving||!editing)return;
  if(invalidDims.size){
   panel='hitbox';nav();render();props.querySelector('[aria-invalid=true]')?.focus();
   status(t('Review the collision size and scale.','Revisa la colisión y la escala.'),true);return;
  }
  if(Object.keys(m.imports?.choices||{}).length){
   props.scrollTop=0;status(t('Choose the matching resources before saving.','Elige los recursos correspondientes antes de guardar.'),true);return;
  }
  working=true;area.inert=true;
  let plan;
  try{
   await pixels;
   if(!m.name.trim()){panel='general';nav();render();props.querySelector('[data-field=name]').focus()}
   const bytes=m.texture==='@paint'?await Paint.bytes(basePaint()):null;
   plan=await P.plan(c,m,previous,bytes);
  }catch(e){
   if(e.path&&previous){advanced=true;panel='advanced';nav();render()}
   const problems=P.inspect(c,m,previous).filter(x=>x.level==='error');
   if(problems.length){const line=el(props,'div');props.prepend(line);notes(line,problems);props.scrollTop=0}
   throw e;
  }finally{working=false;area.inert=false}
  clear();editing=false;area.className='ed-body ed-gallery';
  titlebar(P.ident(m));closeButton();
  const page=el(area,'div','','ed-page');
  title(page,t('Review changes','Revisar cambios'));
  hint(page,t('Only these files will be written. Saving replaces the last Entity Designer undo point.',
   'Solo se escribirán estos archivos. Guardar reemplaza la última copia de Entity Designer.'));
  notes(page,plan.issues.filter(x=>!x.fix));
  for(const [k,a,b] of plan.log)el(page,'code',k+' · '+a+' → '+b,'ed-code');
  for(const r of plan.rows)previewChange(page,r);
  let consent;
  if(plan.scriptConsent){
   const wrap=el(page,'label','','ed-control');
   consent=el(wrap,'input');consent.type='checkbox';consent.dataset.action='script-consent';
   el(wrap,'span',m.ai?.mode==='script'?t('Allow the listed script files and manifest changes. Advanced rules use stable @minecraft/server 2.4.0 or compatible 2.x. Choose Native in Behavior to avoid scripts.',
    'Autorizo los archivos de script y los cambios de manifiesto indicados. Las reglas avanzadas usan @minecraft/server 2.4.0 estable o 2.x compatible. Elige Nativo en Comportamiento para evitar scripts.'):
    t('Remove this managed behavior script and review changes to its entry point.','Quitar el script de comportamiento administrado y revisar los cambios de su punto de entrada.'));
  }
  const saveTemplate=el(page,'details');el(saveTemplate,'summary',t('Save as a project template','Guardar como plantilla del proyecto'));
  const template=textInput(saveTemplate,'templateName',t('Template name (optional)','Nombre de plantilla (opcional)'),'',()=>{});
  const where=hint(saveTemplate,'');
  template.oninput=()=>{where.textContent=template.value?'entity-designer/template-'+F.slug(template.value)+'.json':''};
  button(actions,t('Back','Volver'),layout,'return');
  const apply=button(actions,t('Save files','Guardar archivos'),async()=>{
   if(consent&&!consent.checked||pr.app&&(pr.app.project!==pr||pr.app.isNoProjectSelected))return;
   const rows=[...plan.rows];
   if(template.value.trim())rows.push(P.templateRow(c,m,template.value.trim()));
   saving=true;area.inert=true;status(t('Saving…','Guardando…'));
   try{
    await P.commit(c,rows);
    dirty=false;clearTimeout(timer);
    let notice='';
    try{
     // Keep the old golem link if it can still be read. The project index also lists every actor.
     if(F.valid(m.slug)&&F.valid(m.namespace)&&F.records(pr).length<100&&!F.records(pr).some(x=>x.kind==='entity'&&P.ident(x.options)===plan.id))
      F.remember(pr,'entity',{designer:1,name:m.name,slug:m.slug,namespace:m.namespace,path:plan.path});
    }catch{notice=t('Find this entity in the project gallery.','Busca la entidad en la galería del proyecto.')}
    try{await queue(null)}catch{notice=t('A previous draft may still be visible.','Puede quedar un borrador anterior.')}
    clear();titlebar(m.name);closeButton();
    const done=el(area,'div','','ed-page');
    title(done,t('Entity saved','Entidad guardada'));hint(done,plan.id+' · '+rows.length+' '+t('files','archivos'));
    if(m.summonable)el(done,'code','/summon '+plan.id,'ed-code');
    hint(done,t('Export the add-on from Create, or use Minecraft Live Sync to test it.','Exporta el complemento desde Crear o utiliza Minecraft Live Sync para probarlo.'));
    if(notice)hint(done,notice);
    button(actions,t('Edit again','Seguir editando'),()=>home({path:plan.path}),'again');
    button(actions,t('Done','Listo'),end,'done','primary');
   }finally{saving=false;area.inert=false}
  },'apply','primary');
  if(consent){apply.disabled=true;consent.onchange=()=>{apply.disabled=!consent.checked}}
 }
 on(dlg,'dragover',e=>{if(editing)e.preventDefault()});
 on(dlg,'drop',e=>{if(!editing)return;e.preventDefault();e.stopPropagation();if(motion)return;if(e.dataTransfer.files.length)receive(e.dataTransfer.files).catch(warn)});
 try{await Promise.all(sheets);dlg.showModal();size();await home(options)}catch(e){end();throw e}
}
globalThis.SBEntityStudio={open,active:()=>!!active,busy:()=>!!active?.busy(),close:()=>{if(!active)return false;active.exit();return true}};
