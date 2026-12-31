// Superior Bridge • IMe and hirxs • GPL-3.0
(() => {
'use strict';
const words={
 "link": "Vincular con Minecraft",
 "off": "Sin vincular",
 "connected": "Conectado",
 "syncing": "Sincronizando",
 "synced": "Sincronizado",
 "dirty": "Cambios pendientes",
 "compile": "Error de compilación",
 "permission": "Se requiere permiso",
 "reload": "Recarga necesaria",
 "sync": "Sincronizar ahora",
 "auto": "Sincronización automática",
 "open": "Abrir carpeta de destino",
 "restart": "Reiniciar modo de vigilancia",
 "full": "Recompilación completa",
 "history": "Historial de sincronización",
 "disconnect": "Desvincular",
 "manual": "Sincronización manual",
 "save": "Sincronizar al guardar",
 "refresh": "Sincronizar al actualizar el proyecto",
 "watch": "Modo de vigilancia",
 "target": "Carpeta de destino",
 "choose": "Elegir carpeta com.mojang",
 "first": "Verifica los paquetes por UUID antes de escribir.",
 "android": "Si Android bloquea el acceso, usa Quick Deploy.",
 "preview": "Vista previa de sincronización",
 "apply": "Respaldar y sincronizar",
 "same": "Sin cambios",
 "add": "Nuevos",
 "update": "Reemplazar",
 "remove": "Retirar",
 "restore": "Recuperar copia",
 "restored": "Copia restaurada",
 "pending": "Operación interrumpida. Recupera la copia antes de continuar.",
 "undo": "Restaurar versión anterior",
 "forget": "Se borrarán las copias de sincronización de este dispositivo. Los paquetes se conservarán.",
 "conflict": "Cambió el destino. Revisa los archivos antes de volver a vincular.",
 "duplicate": "UUID duplicado. Revisa las copias instaladas.",
 "version": "Versión no válida o paquete instalado más reciente.",
 "manifest": "Comprueba el manifest y los UUID.",
 "dependency": "Revisa las versiones de las dependencias.",
 "unsafe": "Ruta no admitida",
 "changed": "El proyecto cambió. Vuelve a revisar.",
 "busy": "Otra operación en curso",
 "storage": "No se pudo guardar la copia local.",
 "verify": "Error al verificar la escritura",
 "limit": "Se superó el límite de tamaño.",
 "cancelled": "Sincronización cancelada",
 "disconnected": "Proyecto desvinculado",
 "copy": "Copiar comando",
 "scripts": "Scripts o funciones. Usa /reload o vuelve a abrir el mundo.",
 "world": "Vuelve a abrir el mundo. Si persiste la caché, reinicia el juego.",
 "activate": "Comprueba los paquetes activos y vuelve a abrir el mundo.",
 "all": "/reload all vuelve a conectar a todos los jugadores.",
 "cheats": "Requiere permisos y trucos.",
 "done": "Ya recargué el mundo",
 "worlds": "Copia del mundo intacta. Haz una copia de seguridad y vuelve a activar los paquetes desde Minecraft.",
 "quick": "La versión solo aumenta en la copia .mcaddon. Se conservan los UUID.",
 "minimum": "Versión instalada, si la conoces",
 "prepared": "Copia preparada",
 "send": "Enviar a Minecraft",
 "sent": "Enviado a Minecraft. Comprueba la importación en el juego.",
 "download": "Abre el .mcaddon guardado con Minecraft y comprueba la importación.",
 "legacy": "Desvincular la salida anterior de Dash",
 "retry": "Volver a autorizar la carpeta",
 "noGame": "Minecraft no detectado. Puedes guardar el archivo.",
 "game": "Versión del juego",
 "review": "Revisar cambios",
 "back": "Volver",
 "linked": "Paquetes vinculados",
 "watchHelp": "Al guardar y al detectar cambios en la carpeta abierta.",
 "backup": "Últimas tres copias en este dispositivo",
 "unrecognized": "No se pudo completar la acción."
};
const t=k=>BridgeLocale.text(words[k]||k);
const service=LiveCompiler,store=LiveState,io=()=>globalThis.MinecraftTarget;
const pc=!!globalThis.BridgePC;
let key,link,project,session,icon,mode,preview,problem,notice,roots=[],timer,epoch=0,serial=0,running=false,queued=false,installed;
const create=(parent,tag,value='',cls='')=>{
 const node=document.createElement(tag);node.className=cls;node.textContent=value;parent.append(node);return node;
};
function status(){
 return running?'syncing':link?.pending?'pending':problem?.code||(link?.root?
  (link.dirty?'dirty':link.advice?.kind&&link.advice.kind!=='same'?'reload':link.prior?'synced':'connected'):'off');
}
function indicate(){
 const code=status(),label=!key?'':t(code);
 if(io()?.indicate){io().indicate(label);return}
 if(!icon){
  const bar=document.querySelector('#pc-toolbar');
  if(pc&&!bar)return;
  icon=create(bar||document.body,'button','','live-button');
  icon.id='live-status';icon.type='button';icon.onclick=()=>open();
  if(bar)bar.insertBefore(icon,bar.querySelector('.pc-utility'));
  icon.oncontextmenu=e=>{e.preventDefault();open()};
  const style=create(document.head,'style');
  style.textContent=`
   #live-status { display:inline-flex;align-items:center;gap:6px;white-space:nowrap;min-height:32px;font:500 13px Roboto,system-ui,sans-serif;color:inherit }
   #live-status[hidden]{display:none}
   #live-status b{font-size:20px;color:var(--v-accent-base,#e50914)}
   #live-status[data-state=synced] b{color:#21ae77}
   #live-status[data-state=off] b{color:inherit;opacity:.7}
   #live-status span{max-width:140px;overflow:hidden;text-overflow:ellipsis}
   body>#live-status{position:fixed;bottom:6px;right:6px;z-index:4;padding:0 8px;background:var(--v-toolbar-base,#252525);color:var(--v-text-base,white);border-radius:6px}
   @media(max-width:1160px){#live-status span{display:none}#pc-toolbar #live-status{padding:0 4px}}
  `;
  create(icon,'b','⇄').setAttribute('aria-hidden','true');
  create(icon,'span');
 }
 icon.hidden=!key;icon.dataset.state=code;icon.lastChild.textContent=label;
 icon.title='Minecraft Live Sync · '+label+(pc?'  Ctrl+Alt+M':'');
 icon.setAttribute('aria-label',icon.title);
}
function close(){
 if(!session)return false;
 if(running)return true;
 session.dialog.close();session.host.remove();session=null;preview=null;mode='home';
 if(queued)schedule();
 return true;
}
function button(parent,id,action,primary=false,label=t(id)){
 const b=create(parent,'button',label,primary?'primary':'');b.type='button';
 b.dataset.action=id;b.disabled=running;
 b.onclick=()=>{if(!running)run(action)};
 return b;
}
function alertRow(parent,msg){return create(parent,'p',msg,'warning')}
function advice(parent,a){
 if(!a?.kind||a.kind==='same')return;
 const el=create(parent,'article','','advice');
 create(el,'strong',t('reload'));create(el,'p',t(a.kind));
 if(a.command){
  const bar=create(el,'div','','row');
  create(bar,'code',a.command);
  button(bar,'copy',()=>navigator.clipboard.writeText(a.command));
  create(el,'small',(a.command==='/reload all'?t('all')+' ':'')+t('cheats'));
 }
 button(el,'done',()=>save({advice:null}));
}
function packList(parent,plan){
 for(const {key,id,v} of plan.packs){
  const row=create(parent,'article','','pack');
  const before=plan.installed?.[key],after=plan.versions?.[id]||v;
  create(row,'strong',key+'  ·  '+(before?before.join('.')+'  →  ':plan.versions?v.join('.')+'  →  ':'')+after.join('.'));
  create(row,'code',id);
  if(plan.destinations)create(row,'small',plan.destinations[key].path);
 }
 if(plan.worlds?.length)alertRow(parent,t('worlds')+' × '+plan.worlds.length);
 if(plan.external?.length)alertRow(parent,t('dependency')+' '+plan.external.join(', '));
}
function renderPreview(parent){
 const {plan,payload,report}=preview;
 if(report){
  const box=create(parent,'section','','block-check')
  SBBlockAssist.display(box,report,(path,action,row)=>{
   const pr=project
   if(!running&&close()&&pr)SBBlockAssist.follow(pr,path,action,row).catch(()=>{if(pr===project)QualityUI.open(pr)})
  },()=>run(()=>preview.quick?planQuick(preview.minimum):planSync(true)))
  if(report.findings.length)button(box,'reviewBlocks',()=>{setTimeout(()=>{if(close())QualityUI.open(project)},0)},false,SBBlockText('run'))
 }
 if(preview.failed){button(parent,'back',back);return}
 create(parent,'h3',payload?'Quick Deploy':t('preview'));
 packList(parent,plan||payload);
 if(plan){
  const groups={add:[],update:[],remove:[]};
  for(const c of plan.changes)groups[c.before===null?'add':c.data===null?'remove':'update'].push(c.path);
  if(!plan.changes.length)create(parent,'p',t('same'));
  for(const [action,list] of Object.entries(groups))if(list.length){
   const group=create(parent,'details');group.open=list.length<=10;
   create(group,'summary',t(action)+' · '+list.length);
   // Long lists are paged to keep the phone responsive.
   let start=0;
   const more=()=>{
    for(const path of list.slice(start,start+100))create(group,'code',path);
    start+=100;
    if(start<list.length){const b=create(group,'button','+ '+Math.min(100,list.length-start));b.onclick=()=>{b.remove();more()}}
   };
   more();
  }
  create(parent,'small',t('backup'));
 }else{
  create(parent,'p',t('quick'));
  create(parent,'small',payload.files.size+'  ·  .mcaddon');
 }
 const bar=create(parent,'div','','footer');
 button(bar,'back',back);
 if(!report?.blocked)button(bar,payload?'send':'apply',()=>confirmPlan(),true,report?.errors?SBBlockText('skip'):payload&&!installed?'↓ .mcaddon':undefined);
}
function renderHome(parent){
 if(service.legacy()){
  button(parent,'legacy',async()=>{if(confirm(t('legacy')+'?'))await service.unlinkLegacy()});return;
 }
 if(link.pending){
  alertRow(parent,t('pending'));
  button(parent,'restore',async()=>{link=await store.recover(io(),key,link);back();notice='restored'},true);
  button(parent,'retry',authorize);return;
 }
 if(link.root){
  const info=create(parent,'article','','target');
  create(info,'strong',link.root.label);create(info,'small',t(link.mode));
  if(link.prior)for(const [name,d] of Object.entries(link.prior.destinations))create(info,'code',name+' · '+d.path);
  const tools=create(parent,'div','','row');
  button(tools,'sync',()=>planSync(false),true);
  button(tools,'full',()=>planSync(true));
  if(problem?.code==='permission')button(tools,'retry',authorize);
  if(link.prior){
   const group=create(parent,'div','','row');
   const label=create(group,'label',t('auto'));
   const select=create(label,'select');
   select.dataset.action='auto';
   for(const action of ['manual','save','refresh','watch'])create(select,'option',t(action)).value=action;
   select.value=link.mode;
   select.disabled=running;
   select.onchange=()=>run(async()=>{await save({mode:select.value});service.watch(select.value==='watch')});
   if(link.mode==='watch'){
    button(group,'restart',async()=>{service.restart();service.watch(true);await planSync(true)});
    create(parent,'small',t('watchHelp'));
   }
   if(link.worlds)alertRow(parent,t('worlds'));
  }
  const version=create(parent,'label',t('game'));
  const input=create(version,'input');input.value=link.game||game();input.placeholder='1.26.70';input.size=12;input.disabled=running;
  input.onchange=()=>run(async()=>{const v=input.value.trim();if(v)LiveSync.version(v);await save({game:v})});
  advice(parent,link.advice);
  const row=create(parent,'div','','row');
  button(row,'open',()=>io().open(link.root.id));
  button(row,'disconnect',async()=>{
   if(!confirm(t('forget')))return;
   service.watch(false);queued=false;
   link=await store.disconnect(io(),key,link);back();await detect();
  });
 }else{
  create(parent,'h3',t('link'));
  create(parent,'p',t('first'));
  for(const root of roots)button(parent,'link',()=>connect(root),true,root.label);
  if(io()?.pick)button(parent,'choose',async()=>{const r=await io().pick();if(r)await connect(r)},!roots.length);
  if(!pc)create(parent,'p',t('android'));
 }
 if(!link.root||(!pc&&(!link.prior||problem?.code==='permission'))){
  const section=create(parent,'section');
  create(section,'h3','Quick Deploy');
  create(section,'p',t('quick'));
  if(!pc&&!installed)create(section,'small',t('noGame'));
  const row=create(section,'div','','row');
  const label=create(row,'label',t('minimum'));
  const input=create(label,'input');input.placeholder='1.0.0';input.size=10;input.autocomplete='off';
  button(row,'quick',()=>planQuick(input.value.trim()),false,'Quick Deploy');
 }
 const actions=create(parent,'div','','row bottom');
 button(actions,'history',()=>{mode='history'});
 for(const [i,title] of ['Diagnóstico del proyecto','Analizador de registros'].entries()){
  button(actions,'quality'+i,()=>{setTimeout(()=>{if(close())QualityUI.open(project,i)},0)},false,t(title));
 }
}
function renderHistory(parent){
 create(parent,'h3',t('history'));
 if(link.backups.length&&link.prior){
  const last=link.backups[0];
  create(parent,'p',t('backup')+' · '+link.backups.length);
  button(parent,'undo',async()=>{
   if(!confirm(t('undo')+'?'))return;
   link=await store.undo(io(),key,link);service.watch(false);back();notice='restored';
  },false,t('undo')+' · '+new Date(last.when).toLocaleString());
 }
 for(const row of link.history){
  const el=create(parent,'article');
  create(el,'strong',t(row.status)+(row.n?' · '+row.n:''));
  create(el,'small',new Date(row.when).toLocaleString()+(row.detail?' · '+row.detail:''));
 }
 button(parent,'back',back);
}
function render(){
 indicate();
 if(!session||!link)return;
 const {body,label}=session;
 label.textContent=project.displayName+'  ·  '+t(status());
 body.replaceChildren();
 body.setAttribute('aria-busy',String(running));
 if(problem)alertRow(body,t(problem.code)+' '+problem.path);
 if(notice)create(body,'p',t(notice)+(project?SBBlockAssist.notices(project):''),'notice');
 if(running)return void create(body,'progress');
 if(mode==='history')renderHistory(body);
 else if(preview)renderPreview(body);
 else renderHome(body);
}
function back(){mode='home';preview=null}
async function detect(){
 roots=await io()?.list?.()||[];
 installed=!!await io()?.game?.();
}
async function save(change){link=await store.update(key,{...link,...change})}
function game(){return project?.config.get()?.targetVersion||''}
async function authorize(){
 const id=link.root.id;
 const root=await io().pick();
 if(!root)return;
 if(root.id!==id)throw Error('conflict');
 await io().scan(id);
}
async function connect(root){
 await io().scan(root.id);
 await save({root,mode:'manual',dirty:false,prior:null,game:game()});
 await planSync(true);
}
function check(ticket){
 if(key!==service.project()||ticket!==serial||!key)throw Error('changed');
}
async function reviewBuild(ticket,full,auto,quick,minimum){
 const tx=await SBBlockAssist.prepare(project)
 check(ticket)
 if(tx.report.blocked){
  if(auto)throw Object.assign(Error('compile'),{path:SBBlockAssist.summary(tx.report)})
  preview={ticket,report:tx.report,failed:true,quick,minimum}
  return null
 }
 const compiled=await service.build(full)
 check(ticket)
 tx.sources=compiled.sources
 tx.warnings=compiled.warnings
 return {tx,compiled}
}
async function planQuick(minimum){
 const ticket=serial;
 const stage=await reviewBuild(ticket,true,false,true,minimum)
 if(!stage)return
 const {tx,compiled}=stage
 const payload=await store.prepareDeploy(compiled,minimum);
 check(ticket);
 const report=await SBBlockAssist.check(project,payload.files,null,tx)
 check(ticket)
 payload.verify=()=>SBBlockAssist.assertCurrent(project,tx)
 preview={ticket,tx,quick:true,payload,minimum,report,rev:link.rev};
}
async function planSync(full,auto=false){
 if(!link.root||link.pending)return;
 const ticket=serial;
 const stage=await reviewBuild(ticket,full,auto,false)
 if(!stage)return
 const {tx,compiled}=stage
 const report=await SBBlockAssist.check(project,LiveSync.output(compiled).files,null,tx)
 check(ticket)
 if(auto&&(report.errors||report.blocked||!report.complete))throw Object.assign(Error('compile'),{path:SBBlockAssist.summary(report)})
 const plan=await LiveSync.preview(io(),link.root.id,compiled,link.prior);
 check(ticket);
 const candidate={ticket,tx,plan,report,rev:link.rev};
 if(auto){
  if(!link.prior||plan.worlds.length!==(link.worlds||0))throw Error('changed');
  if(plan.external.length)throw Error('dependency');
  return confirmPlan(candidate);
 }
 preview=candidate;
}
async function confirmPlan(candidate=preview){
 const {ticket,payload,plan,rev}=candidate;
 check(ticket);
 if(candidate.report?.blocked)throw Object.assign(Error('compile'),{path:SBBlockAssist.summary(candidate.report)})
 if(candidate.report?.errors&&!confirm(SBBlockText('risk')+' '+SBBlockText('skip')+'?'))return
 await SBBlockAssist.assertCurrent(project,candidate.tx)
 check(ticket)
 if(link.rev!==rev)throw Error('changed');
 const valid=()=>key===service.project()&&ticket===serial;
 if(payload){
  link=await store.send(io(),key,link,payload,valid);
  notice=link.history[0].status;
 }else{
  link=await store.sync(io(),key,{...link,worlds:plan.worlds.length},plan,valid,link.game||game());
  notice=plan.changes.length?'synced':'same';
 }
 queued=false;back();
}
async function select(){
 const stamp=++epoch;
 clearTimeout(timer);queued=false;
 service.watch(false);
 if(session){session.dialog.close();session.host.remove();session=null}
 back();notice=null;problem=null;
 key=service.project();link=null;project=null;indicate();
 if(!key)return;
 const {A}=await import('/assets/main-eeb31a7b.js');
 const app=await A.getApp();
 const state=await store.get(key);
 if(epoch!==stamp||key!==service.project())return;
 project=app.project;link=state;
 if(link.pending)problem={code:'pending',path:''};
 else service.watch(link.mode==='watch');
 render();
}
const exclusive=action=>store.exclusive(action);
async function run(action){
 if(running||!key||!link)return;
 running=true;problem=null;notice=null;
 const current=key;
 render();
 try{
  await exclusive(async()=>{
   if(current!==service.project()||globalThis.QualityUI?.busy()||globalThis.ScriptImport?.busy?.())throw Error('busy');
   const latest=await store.get(current);
   if(latest.rev!==link.rev){link=latest;throw Error('changed')}
   await action();
  });
 }catch(err){
  back();
  if(err?.name!=='AbortError'){
   const code=err.message==='integrity'?'compile':Object.hasOwn(words,err.message)?err.message:'unrecognized';
   problem={code,path:err.message==='integrity'?SBBlockAssist.failure(err):String(err.path||'')};
   try{
    link=await store.get(current);
    if(link.mode!=='watch')service.watch(false);
    if(link.pending)problem={code:'pending',path:problem.path};
    else if(link.root)await exclusive(async()=>{
     const state=await store.get(current);
     if(state.rev===link.rev)link=await store.update(current,store.add({...state,dirty:true},code,0,problem.path));
    });
   }catch{}
  }
 }finally{
  running=false;
  if(current!==service.project())await select();else render();
  if(queued)schedule();
 }
}
function schedule(){
 clearTimeout(timer);
 if(!queued||running||preview||!link?.prior||link.pending||link.mode==='manual')return;
 timer=setTimeout(()=>{
  if(!queued||running||preview)return;
  if(window.workshopBusy?.()||document.hidden)return schedule();
  queued=false;run(()=>planSync(false,true));
 },850);
}
service.onChange(reason=>{
 serial++;
 if(reason==='project'){if(!running)select().catch(()=>{});return}
 if(!link?.root||key!==service.project())return;
 if(!running){
  link.dirty=true;problem=null;notice=null;indicate();
  if(preview){back();problem={code:'changed',path:''};render()}
 }
 if(link.mode===reason||link.mode==='watch'){queued=true;schedule()}
});
async function open(){
 if(running)return;
 if(key!==service.project()||!link)await select();
 if(!key||!project)return;
 if(session){session.dialog.focus();return}
 const host=create(document.body,'div');host.dataset.livePanel='';
 host.toggleAttribute('data-desktop',pc);
 host.toggleAttribute('data-dark',document.body.classList.contains('dark')||!!document.querySelector('#app.theme--dark'));
 const root=host.attachShadow({mode:'open'});
 for(const href of ['/quality.css','/live.css']){
  const style=create(root,'link');style.rel='stylesheet';style.href=href;
 }
 const dialog=create(root,'dialog');dialog.setAttribute('aria-label','Minecraft Live Sync');
 const header=create(dialog,'header');
 create(header,'strong','Minecraft Live Sync');
 const exit=create(header,'button','×','close');exit.setAttribute('aria-label',t('Cerrar'));exit.onclick=close;
 const label=create(dialog,'div','','status');label.setAttribute('role','status');
 const body=create(dialog,'main');
 session={dialog,host,label,body};
 dialog.oncancel=e=>{if(e.target!==e.currentTarget)return;e.preventDefault();close()};
 dialog.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close()}};
 if(pc)dialog.show();else dialog.showModal();
 render();
 try{
  await detect();
  if(!running&&session?.host===host){
   if(link.root&&!link.pending&&!roots.some(r=>r.id===link.root.id))problem={code:'permission',path:''};
   render();
  }
 }catch{problem={code:'permission',path:''};render()}
}
if(pc)window.addEventListener('keydown',e=>{
 if(!e.ctrlKey||!e.altKey||e.isComposing||!['KeyM','KeyY'].includes(e.code)||document.querySelector(':modal'))return;
 e.preventDefault();
 open().then(()=>{if(e.code==='KeyY'&&link?.root&&!link.pending&&!preview)run(()=>planSync(false))});
},true);
globalThis.LiveSyncUI=Object.freeze({open,close,busy:()=>running});
window.addEventListener('load',()=>{if(!link)select().catch(()=>{});else indicate()});
})();
