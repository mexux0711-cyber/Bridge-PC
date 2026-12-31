// Superior Bridge · IMe and Hirxs · GPL-3.0
import * as P from './entity-project.js';
import * as K from './animation-keys.js';
import {timeline} from './animation-timeline.js';

// The live scene stays mounted. Work on immutable channel revisions here,
// then hand one change to the entity history and the normal file review.
export function mount(ctx){
 const {mode,source,slot,resume,c,m,geometry,texture,dlg,root,area,rail,props,top,foot,viewer,slots,t,el,exit,stage,schedule}=ctx;
 const stale=!!resume&&resume.scope!==c.clipScope;
 const original=source&&(stale&&resume.baseText?P.documentOf(resume.baseText)?.animations?.[source]:P.animationFor(c,source));
 if(source&&!original)throw Object.assign(Error(t('Clip unavailable','Animación no disponible')),{entity:true});
 const impact=P.clipImpact(c,m,source),guide=mode==='guide';
 const recommend=mode!=='edit'||impact.preset||impact.uncertain||impact.shared;
 const suggested=P.clipTarget(c,m,source?source.split('.').pop().replace('@','')+'_copy':'look_around');
 const bones=geometry.bones,actual=new Map(bones.map(b=>[b.name.toLowerCase(),b.name]));
 const children=new Map(),tree=[],seen=new Set();
 for(const b of bones){
  const group=b.parent?.toLowerCase();
  if(!children.has(group))children.set(group,[]);
  children.get(group).push(b);
 }
 function branch(b,depth){
  if(seen.has(b.name))return;
  seen.add(b.name);tree.push({name:b.name,depth});
  for(const child of children.get(b.name.toLowerCase())||[])branch(child,depth+1);
 }
 for(const b of bones)if(!actual.has(b.parent?.toLowerCase()))branch(b,0);
 for(const b of bones)branch(b,0);
 const first=original||{loop:true,animation_length:1,bones:{}};
 const preferred=Object.keys(first.bones||{}).find(n=>n.toLowerCase()==='head')||actual.get('head')||tree[0].name;
 const baseText=resume?.baseText??(source&&!impact.preset?(c.added.get(impact.path)??c.files.get(P.projectPath(c,impact.path))):undefined);
 const s={clip:first,bone:preferred,channel:'rotation',auto:true,fine:false,axis:null,side:'post',time:0,
  running:false,speed:1,loop:first.loop===true,zoom:1,fps:0,all:false,advanced:false,temporary:[],selected:new Map(),
  guide:guide?0:-1,picked:false,slot:slot||'',copy:recommend,id:suggested.id,path:suggested.path,
  ...resume?.state};
 const sideOfPose=s.temporary.find(p=>p.bone===s.bone&&p.channel===s.channel);
 if(sideOfPose)s.side=sideOfPose.side;
 if(stale){s.copy=true;s.slot='';s.id=suggested.id;s.path=suggested.path}
 const undo=[],redo=[];
 let disposed=false,busy=false,drag=null,clipboard=[],line,failed=false;
 const evaluate=SuperiorEntityView.evaluate;
 const channelName=ch=>ch==='rotation'?t('Rotate','Girar'):ch==='position'?t('Move','Mover'):t('Scale','Escalar');
 const unit=()=>s.channel==='rotation'?'°':s.channel==='scale'?'×':t('model units','unidades del modelo');
 const nameFor=name=>Object.keys(s.clip.bones||{}).find(n=>n.toLowerCase()===name.toLowerCase())||name;
 s.bone=nameFor(s.bone);
 const stateTrack=()=>K.track(s.clip,s.bone,s.channel);
 const current=()=>K.at(stateTrack(),s.time);
 const findTemp=()=>s.temporary.find(p=>p.channel===s.channel&&p.bone===s.bone);
 const value=()=>findTemp()?.value.slice()||evaluate(s.clip,s.bone,s.channel,s.time,s.side);
 const previousNodes=[top,foot].map(p=>{const f=document.createDocumentFragment();f.append(...p.childNodes);return f});
 rail.replaceChildren();props.replaceChildren();
 const oldClass=dlg.className;dlg.classList.remove('ed-small','ed-full');dlg.classList.add('ak-open');
 const css=ctx.css;
 const left=el(area,'div','','ak-left'),right=el(area,'div','','ak-right'),bottom=el(area,'div','','ak-bottom');
 const info=el(foot,'div','','ed-note');info.setAttribute('role','status');
 const actionbar=el(foot,'div','','ed-tools');
 const status=(msg='',error=false)=>{info.textContent=msg;info.classList.toggle('warning',error)};
 function problem(e){
  const message={locked:t('A selected key uses custom data. Open the file in code.','Una clave seleccionada usa datos personalizados. Abre el archivo en código.'),
   overlap:t('Two keys would land at the same time. Move them separately.','Dos claves coincidirían en el mismo instante. Muévelas por separado.'),
   outside:t('The selection falls outside the clip. Increase the duration first.','La selección queda fuera de la animación. Aumenta primero la duración.')}[e.message];
  status(message||(e.entity?e.message:t('Check the selection and destination.','Revisa la selección y el destino.')),true);
  if(!message&&!e.entity)console.error(e);
 }
 function attempt(fn){
  if(disposed||busy)return;
  try{const result=fn();if(result?.catch)result.catch(problem);return result}catch(e){problem(e)}
 }
 function btn(p,label,id,fn,help=label){
  const b=el(p,'button',label);b.type='button';b.dataset.motion=id;b.title=help;b.setAttribute('aria-label',help);
  b.onclick=e=>attempt(()=>fn(e));return b;
 }
 function field(p,id,label,fn,numeric=false){
  const wrap=el(p,'label','','ak-field');el(wrap,'span',label);
  const input=el(wrap,'input');input.dataset.motion=id;input.autocomplete='off';input.spellcheck=false;
  if(numeric)input.inputMode='decimal';
  input.onchange=()=>attempt(()=>fn(input.value));return input;
 }
 function toggle(p,label,id,fn){
  const n=el(p,'label','','ak-switch'),input=el(n,'input');input.type='checkbox';input.dataset.motion=id;
  el(n,'span',label);input.onchange=()=>attempt(()=>fn(input.checked));return input;
 }
 function select(p,id,label,items,fn){
  const node=el(p,'select');node.dataset.motion=id;node.title=label;node.setAttribute('aria-label',label);
  for(const [key,name] of items)node.add(new Option(name,key));
  node.onchange=()=>attempt(()=>fn(node.value));return node;
 }
 function resize(n,dir){
  let origin;
  n.onpointerdown=e=>{
   if(origin||e.button!==0)return;
   n.setPointerCapture(e.pointerId);
   origin={x:e.clientX,y:e.clientY,w:(dir==='left'?rail:props).offsetWidth,h:bottom.offsetHeight,id:e.pointerId};
  };
  n.onpointermove=e=>{
   if(!origin||e.pointerId!==origin.id)return;
   const v=dir==='height'?Math.min(area.clientHeight*.62,Math.max(82,origin.h+origin.y-e.clientY)):
    Math.min(area.clientWidth*.39,Math.max(130,origin.w+(e.clientX-origin.x)*(dir==='left'?1:-1)));
   area.style.setProperty('--ak-'+dir,v+'px');
  };
  n.onlostpointercapture=n.onpointercancel=()=>{origin=null};
 }
 resize(left,'left');resize(right,'right');
 const group=p=>el(p,'div','','ak-group'),hint=(p,msg)=>el(p,'p',msg,'ed-hint');
 const backBtn=btn(top,'‹', 'back',back,t('Back to animations','Volver a animaciones'));
 const name=el(top,'strong','','ak-name');
 const prev=btn(top,'↶','undo',()=>history(undo,redo),t('Undo','Deshacer'));
 const next=btn(top,'↷','redo',()=>history(redo,undo),t('Redo','Rehacer'));
 const basic=btn(top,'','advanced',()=>{s.advanced=!s.advanced;refresh()});
 btn(top,'⛶','expand',()=>dlg.classList.toggle('ak-max'),t('Expand preview','Ampliar vista'));
 const treeBtn=btn(top,t('Bones','Huesos'),'bones',()=>{dlg.classList.toggle('ak-tree');dlg.classList.remove('ak-fold')});
 const sheetBtn=btn(top,t('Pose','Pose'),'sheet',()=>{if(!dlg.classList.contains('ak-tree'))dlg.classList.toggle('ak-fold');dlg.classList.remove('ak-tree')});
 const search=field(rail,'search',t('Bones','Huesos'),()=>{});search.type='search';
 search.placeholder=t('Search','Buscar');search.oninput=treeView;
 const animated=toggle(rail,t('Animated bones','Huesos animados'),'filter',treeView);
 const nodes=el(rail,'div','','ak-nodes');
 function treeView(){
  nodes.replaceChildren();
  const list=[...tree,...Object.keys(s.clip.bones||{}).filter(n=>!actual.has(n.toLowerCase())).map(name=>({name,depth:0,missing:true}))];
  for(const {name,depth,missing} of list){
   const bone=nameFor(name);
   if(!bone.toLowerCase().includes(search.value.trim().toLowerCase())||s.advanced&&animated.checked&&!Object.hasOwn(s.clip.bones||{},bone))continue;
   const b=btn(nodes,(missing?'⚠ ':depth?'└ ':'')+name,'bone',()=>choose(bone,s.channel));
   b.dataset.bone=bone;b.style.paddingLeft=8+Math.min(depth,8)*11+'px';
   b.setAttribute('aria-pressed',String(s.bone===bone));
  }
 }
 const tutorial=el(props,'section','','ak-guide');
 const boneLabel=el(props,'strong','','ak-bone'),channels=group(props);
 const tools=K.channels.map(ch=>btn(channels,channelName(ch),ch,()=>choose(s.bone,ch)));
 const fields=group(props);
 const axes=['X','Y','Z'].map((axis,i)=>field(fields,'axis-'+i,axis,v=>setAxis(i,v),true));
 const options=group(props);
 const axis=select(options,'axis',t('Limit to axis','Limitar al eje'),[['',t('All axes','Todos los ejes')],['0','X'],['1','Y'],['2','Z']],v=>{s.axis=v===''?null:Number(v);refresh()});
 const fine=toggle(options,t('Fine','Precisión'),'fine',v=>{s.fine=v;scene()});
 const side=select(options,'side',t('Key side','Lado de clave'),[['pre',t('Before','Antes')],['post',t('After','Después')]],v=>{s.side=findTemp()?.side??v;refresh()});
 const locked=hint(props,'');
 const inspect=el(props,'div','','ak-inspect');
 const inspectTitle=t('Nearby keys · choose one to edit','Claves cercanas · elige una para editar');
 hint(inspect,inspectTitle);
 const nearby=select(inspect,'nearby',inspectTitle,[],v=>{
  if(v)choose(s.bone,s.channel,{bone:s.bone,channel:s.channel,time:Number(v)});
  showNearby();
 });
 const exact=el(inspect,'code','','ed-code');
 function showNearby(){
  const keys=stateTrack().keys;
  const matches=keys.length>1&&!s.running?keys.filter(k=>line.coincident(k.time,s.time)):[];
  inspect.hidden=matches.length<2;
  nearby.replaceChildren();
  if(inspect.hidden)return;
  const now=current();
  if(!now)nearby.add(new Option('—',''));
  for(const k of matches)nearby.add(new Option(k.label+' s · '+JSON.stringify(k.value),k.label));
  nearby.value=now?.label??'';
  exact.textContent=now?nearby.selectedOptions[0].textContent:'';
 }
 const buttons=group(props);
 const add=btn(buttons,'','add',()=>writeOne(value()));add.classList.add('primary');
 const auto=toggle(buttons,t('Auto key','Crear claves al mover'),'auto',v=>{s.auto=v;schedule()});
 const pending=group(props);
 btn(pending,t('Save pose','Guardar pose'),'save-pose',savePose);
 btn(pending,t('Discard','Descartar'),'discard',()=>{s.temporary=[];schedule();refresh()});
 const reset=group(props);
 const resetKey=btn(reset,t('Reset channel','Restaurar canal'),'reset',()=>changeValue(K.base(s.channel)));
 const resetPose=btn(reset,t('Reset pose','Restaurar pose'),'reset-pose',()=>{
  let data=s.clip;
  for(const ch of K.channels)if(K.canWrite(K.track(data,s.bone,ch),s.time,s.side))data=K.key(data,s.bone,ch,s.time,K.base(ch),s.side,line.phase());
  if(leaveTemp())apply(data);
 });
 const settings=el(props,'section','','ak-settings');
 const duration=field(settings,'duration',t('Duration (s)','Duración (s)'),changeDuration,true);
 const repeat=toggle(settings,t('Loop in Minecraft','Repetir en Minecraft'),'repeat',v=>{
  if(leaveTemp()){s.loop=v;apply({...s.clip,loop:v})}else refresh();
 });
 const all=toggle(settings,t('Show all tracks','Mostrar todas las pistas'),'all',v=>{s.all=v;line.refresh()});
 const file=el(props,'details','','ak-file');el(file,'summary',t('Name & destination','Nombre y destino'));
 const copy=toggle(file,t('Independent copy','Copia independiente'),'copy',v=>{
  s.copy=v;refresh();schedule();
 });
 const id=field(file,'id',t('Identifier','Identificador'),v=>{s.id=v.trim();refresh();schedule()});
 const path=field(file,'path',t('File','Archivo'),v=>{s.path=v.trim();refresh();schedule()});
 const refs=hint(file,impact.uses.join(' · '));refs.hidden=!refs.textContent;
 const warning=hint(props,'');
 if(source&&mode==='edit'&&!impact.preset&&!c.added.has(impact.path))
  btn(props,t('Open code','Abrir código'),'code',()=>ctx.openFile(impact.path));
 const restore=btn(props,t('Reset layout','Restaurar vista'),'layout',()=>{
  for(const key of ['left','right','height'])area.style.removeProperty('--ak-'+key);
  dlg.classList.remove('ak-tree','ak-max','ak-fold');s.zoom=1;line.refresh();
 });
 hint(props,t('Isolated preview. Minecraft controls blending, timing and effects.','Vista aislada. Minecraft controla la mezcla, el reloj y los efectos.'));
 const use=select(actionbar,'use',t('Use for','Usar en'),[['',t('Save unassigned','Guardar sin asignar')],...slots.map(([v,en,es])=>[v,t(en,es)])],v=>{s.slot=v;schedule()});
 const save=btn(actionbar,t('Review & save','Revisar y guardar'),'review',review);save.className='primary';
 line=timeline(bottom,{el,t,btn,field,toggle,select,seek,choose,move,channelName,command,state:s,resize,showNearby});

 function scene(extra={}){
  const edit={bone:s.bone,channel:s.channel,axis:s.axis,fine:s.fine,side:s.side,
   onPick:bone=>{s.picked=true;choose(nameFor(bone),s.channel);search.value='';animated.checked=false;treeView();
    nodes.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})},
   onDrag:canEdit()?onDrag:null,onTime,onPlay:()=>command('play')};
  viewer.update({edit,animation:s.clip,duration:s.length,override:s.temporary,time:s.time,loop:s.loop,speed:s.speed,running:s.running,rest:false,...extra});
 }
 function canEdit(){return K.canWrite(stateTrack(),s.time,s.side)&&actual.has(s.bone.toLowerCase())&&!s.running}
 function display(v){
  for(let i=0;i<3;i++)if(root.activeElement!==axes[i]||drag)axes[i].value=String(+v[i].toFixed(7));
 }
 function updateValues(){
  const tr=stateTrack(),k=current(),enabled=canEdit(),sides=k&&k.value!=null&&typeof k.value==='object'&&'pre'in k.value&&'post'in k.value;
  side.hidden=!sides;side.value=s.side;side.disabled=!!findTemp();
  display(value());
  for(let i=0;i<3;i++)axes[i].disabled=!enabled||s.axis!==null&&s.axis!==i;
  add.textContent=add.title=k?t('Replace key','Reemplazar clave'):t('Add key','Añadir clave');
  add.setAttribute('aria-label',add.title);add.disabled=resetKey.disabled=resetPose.disabled=!enabled;
  locked.textContent=!actual.has(s.bone.toLowerCase())?t('Missing bone in this model.','Falta el hueso en este modelo.'):
   tr.reason==='relative'?t('This bone rotates relative to the entity. Edit its rotation in code. Position and scale are separate.','Este hueso gira respecto a la entidad. Edita la rotación en código. La posición y la escala son independientes.'):
   tr.reason||tr.mixed?t('Custom track. Only supported numeric keys can change. Preview is approximate.','Pista personalizada. Solo se editan claves numéricas compatibles. La vista es aproximada.'):'';
  showNearby();
  locked.hidden=!locked.textContent;pending.hidden=!s.temporary.length;
  prev.disabled=!undo.length;next.disabled=!redo.length;
 }
 function onTime(time,running){
  if(disposed||drag)return;
  if(running||s.running!==running||s.time!==time)line.resetFrames();
  const changed=s.running!==running;s.time=time;s.running=running;
  line.positionCursor(true);
  if(changed&&!running)scene();
  if(changed||!running)updateValues();
  else if(!stateTrack().mixed&&!stateTrack().reason)display(value());
 }
 function refresh(){
  if(disposed)return;
  s.length=K.lengthOf(s.clip).length;
  s.time=Math.min(s.length,s.time);
  name.textContent=(s.copy?s.id:source).split('.').pop();
  basic.textContent=basic.title=s.advanced?t('Advanced','Avanzado'):t('Basic','Básico');
  basic.setAttribute('aria-label',basic.title);
  boneLabel.textContent=s.bone+' · '+unit();
  tools.forEach((b,i)=>b.setAttribute('aria-pressed',String(K.channels[i]===s.channel)));
  fine.checked=s.fine;axis.value=s.axis??'';auto.checked=s.auto;
  animated.parentElement.hidden=all.parentElement.hidden=!s.advanced;
  if(!s.advanced)s.all=animated.checked=false;
  all.checked=s.all;duration.value=s.length;
  repeat.checked=s.clip.loop===true;repeat.disabled='loop'in s.clip&&typeof s.clip.loop!=='boolean';
  copy.checked=s.copy;copy.disabled=mode!=='edit'||impact.preset||stale;
  id.value=s.copy?s.id:source;path.value=s.copy?s.path:impact.path;
  id.readOnly=path.readOnly=!s.copy;
  if(!s.copy&&mode==='edit')id.title=path.title=t('Choose a copy to change the name or destination.','Elige una copia para cambiar el nombre o el destino.');
  use.value=s.slot;
  warning.textContent=[!texture&&t('Choose a PNG in Model to see the texture.','Elige un PNG en Modelo para ver la textura.'),
   stale&&t('Files changed. Save a new copy.','Los archivos cambiaron. Guarda una copia nueva.'),
   impact.preset&&t('Preset. A new file will be created.','Preajuste. Se creará un archivo nuevo.'),
   (impact.shared||impact.uncertain)&&t('Shared or uncertain usage. A copy protects other actions.','Uso compartido o incierto. Una copia protege las demás acciones.'),
   Object.keys(s.clip).some(k=>!['bones','animation_length','loop'].includes(k))&&t('Extra clip data is preserved. Preview uses clip seconds.','Los datos adicionales se conservan. La vista usa segundos de la animación.')
  ].filter(Boolean).join(' ');
  warning.hidden=!warning.textContent;
  treeView();guideView();line.refresh();updateValues();scene();
  if(!failed)status(s.temporary.length?t('Temporary pose','Pose temporal'):s.bone+'  ·  '+channelName(s.channel));
 }
 function selectPoint(point,multi=false){
  const id=K.tag(point);
  if(!multi)s.selected.clear();
  if(multi&&s.selected.has(id))s.selected.delete(id);else s.selected.set(id,point);
 }
 function choose(bone,channel,point,multi=false){
  if(point&&!K.same(point.time,s.time)&&!leaveTemp())return;
  s.picked=true;s.running=false;s.bone=nameFor(bone);s.channel=channel;s.side=findTemp()?.side??'post';
  if(point){s.time=point.time;selectPoint(point,multi)}else s.selected.clear();
  line.resetFrames(point&&K.frameFor(stateTrack(),point.time));
  dlg.classList.remove('ak-tree','ak-fold');failed=false;refresh();
 }
 function seek(time,follow=true,frame=false){
  if(!Number.isFinite(time)||!leaveTemp()){line.positionCursor();return}
  s.time=Math.max(0,Math.min(s.length,time));s.running=false;s.side='post';s.selected.clear();
  const k=current();
  if(!frame)line.resetFrames(K.frameFor(stateTrack(),s.time));
  if(k)selectPoint({bone:s.bone,channel:s.channel,time:k.time});
  scene();line.positionCursor(follow);line.highlight();updateValues();failed=false;
  return true;
 }
 function leaveTemp(){
  if(!s.temporary.length)return true;
  status(t('Save or discard the temporary pose first.','Guarda o descarta la pose temporal primero.'),true);
  dlg.classList.remove('ak-tree','ak-fold','ak-max');pending.scrollIntoView({block:'nearest'});return false;
 }
 function revision(){return {clip:s.clip,bone:s.bone,channel:s.channel,time:s.time,side:s.side,loop:s.loop,
  frame:line.phase(),selected:s.selected}}
 function apply(data,selection=[],time=s.time,frame){
  if(data===s.clip)return;
  undo.push(revision());if(undo.length>48)undo.shift();redo.length=0;
  if(frame||time!==s.time||data.animation_length!==s.clip.animation_length)line.resetFrames(frame);
  s.clip=data;s.running=false;s.time=time;s.selected=new Map(selection.map(p=>[K.tag(p),p]));
  failed=false;schedule();refresh();
 }
 function history(from,to){
  if(!from.length||!leaveTemp())return;
  to.push(revision());
  const {frame,...state}=from.pop();
  Object.assign(s,state);line.resetFrames(frame);s.running=false;
  failed=false;schedule();refresh();
 }
 function writeOne(v){
  const pending=findTemp();
  const data=K.key(s.clip,s.bone,s.channel,s.time,v,pending?.side??s.side,line.phase());
  s.temporary=s.temporary.filter(p=>p!==pending);
  const stamp=K.at(K.track(data,s.bone,s.channel),s.time).time;
  apply(data,[{bone:s.bone,channel:s.channel,time:stamp}]);
 }
 function changeValue(v){
  if(!canEdit())return;
  if(s.auto&&!s.temporary.length)writeOne(v);
  else{
   const prior=findTemp();
   s.temporary=s.temporary.filter(p=>p!==prior).concat({bone:s.bone,channel:s.channel,value:v,side:s.side});
   schedule();refresh();
  }
 }
 function savePose(){
  let data=s.clip;
  for(const p of s.temporary)data=K.key(data,p.bone,p.channel,s.time,p.value,p.side,line.phase());
  s.temporary=[];apply(data);
 }
 function setAxis(i,text){
  const n=K.number(text),v=value();
  if(!Number.isFinite(n)||!canEdit()){
   axes[i].value=v[i];status(t('Enter a valid number.','Escribe un número válido.'),true);return;
  }
  if(v[i]!==n){v[i]=n;changeValue(v)}
 }
 function onDrag(phase,i,delta){
  if(phase==='start'){
   if(drag||!canEdit()||busy)return false;
   drag={start:value(),i};return true;
  }
  if(!drag)return;
  const v=drag.start.slice();
  if(phase==='move'&&Number.isFinite(delta)){
   v[i]=Number((v[i]+delta).toFixed(5));drag.last=v;
   const other=s.temporary.filter(p=>p!==findTemp());
   viewer.update({override:other.concat({bone:s.bone,channel:s.channel,value:v})});
   display(v);return;
  }
  const last=drag.last;drag=null;
  if(phase==='end'&&last&&last[i]!==v[i])attempt(()=>changeValue(last));
  else{viewer.update({override:s.temporary});display(v)}
 }
 function changeDuration(text){
  const n=K.number(text),{end}=K.lengthOf(s.clip);
  duration.value=s.length;
  if(!leaveTemp()||n===s.length)return;
  if(!Number.isFinite(n)||n<=0||n>86400){status(t('Choose a positive duration up to 24 hours.','Elige una duración positiva de hasta 24 horas.'),true);return}
  if(n<end){
   const out=[];
   for(const bone of Object.keys(s.clip.bones||{}))for(const channel of K.channels)for(const k of K.track(s.clip,bone,channel).keys)
    if(k.time>n)out.push({bone,channel,time:k.time});
   if(['sound_effects','particle_effects','timeline'].some(k=>Object.keys(s.clip[k]||{}).some(x=>Number(x)>n))){
    status(t('Events extend beyond this time. Keep at least','Hay eventos posteriores. Conserva al menos')+' '+end+' s',true);return;
   }
   const summary=out.slice(0,8).map(k=>k.bone+' · '+channelName(k.channel)+' · '+k.time+' s').join('\n');
   if(!confirm(t('Shorten and remove these keys? Cancel to keep the current duration.','¿Acortar y eliminar estas claves? Cancela para conservar la duración.')+' ('+out.length+')\n'+summary))return;
   apply({...K.transfer(s.clip,out,[],s.length).clip,animation_length:n});
  }else apply({...s.clip,animation_length:n});
 }
 function paste(remove,items,anchor){
  let result=K.transfer(s.clip,remove,items,s.length);
  if(result.collisions.length){
   const changes=result.collisions.map(({item,label,prior})=>item.bone+' · '+channelName(item.channel)+' · '+label+' s\n'+JSON.stringify(prior)+' → '+JSON.stringify(item.value)).join('\n');
   if(!confirm(t('Replace occupied keys?','¿Reemplazar las claves ocupadas?')+' ('+result.collisions.length+')\n'+changes))return;
   result=K.transfer(s.clip,remove,items,s.length,true);
  }
  const time=anchor??items[0]?.time??s.time;
  apply(result.clip,items,time,items.find(p=>p.time===time)?.frame);
 }
 function selectedKeys(points){
  const source=K.read(s.clip,points),frame=line.phase();
  if(frame)for(const p of source)if(p.time===s.time)p.frame=frame;
  return source;
 }
 function move(point,destination,frames){
  attempt(()=>{
   if(!leaveTemp())return;
   const selected=s.selected.get(K.tag(point));
   const pts=selected?[...s.selected.values()]:[point];
   const source=selectedKeys(pts),anchor=selected?pts.indexOf(selected):0;
   const items=frames===undefined?K.relocate(source,source[anchor],{time:destination},s.fps):
    source.map(p=>K.shiftFrame(p,frames,s.fps));
   paste(pts,items,items[anchor].time);
  });
 }
 function command(id,v){
  attempt(()=>{
   if(id==='speed'){s.speed=v;viewer.update({speed:v});return}
   if(id==='loop'){s.loop=v;viewer.update({loop:v});return}
   if(!leaveTemp())return;
   if(id==='restart'||id==='play'){
    line.resetFrames();s.selected.clear();line.highlight();
    if(id==='restart'||s.time>=s.length)s.time=0;
    s.running=id==='restart'||!s.running;s.side='post';scene();line.positionCursor(true);updateValues();return;
   }
   s.running=false;scene();
   const points=[...s.selected.values()];
   if(id==='pose'||id==='close-loop'){
    const {list,skipped}=K.pose(s.clip,id==='pose'?s.time:0,evaluate,s.side);
    if(skipped.length&&!confirm(t('Skip custom tracks?','¿Omitir pistas personalizadas?')+'\n'+skipped.slice(0,10).join('\n')))return;
    if(!list.length)return status(t('Add a key first.','Añade una clave primero.'),true);
    if(id==='pose'){clipboard=list;status(t('Pose copied','Pose copiada'))}
    else paste([],list.map(p=>({...p,time:s.length})));
    return;
   }
   if(id==='paste'){
    if(!clipboard.length)return status(t('Copy keys first.','Primero copia claves.'),true);
    const anchor=clipboard.reduce((a,p)=>p.time<a.time?p:a);
    const frame=line.phase();
    paste([],K.relocate(clipboard,anchor,{time:s.time,frame},s.fps||frame?.fps),s.time);return;
   }
   if(!points.length)return status(t('Select a diamond first.','Selecciona primero un rombo.'),true);
   const source=selectedKeys(points);
   if(id==='copy'){clipboard=source;status(t('Copied','Copiadas')+' · '+points.length)}
   if(id==='duplicate')paste([],source.map(p=>K.shiftFrame(p,1,s.fps||20)));
   if(id==='delete')paste(points,[]);
  });
 }

 function guideView(){
  tutorial.hidden=s.guide<0;tutorial.replaceChildren();if(s.guide<0)return;
  const steps=[
   t('Touch the head or choose a similar bone in Bones.','Toca la cabeza o elige un hueso equivalente en Huesos.'),
   t('Set the resting rotation at 0 s.','Fija la rotación de reposo en 0 s.'),
   t('At 0.50 s, turn Y to 20° using the ring or field.','En 0,50 s gira Y a 20° con el aro o el campo.'),
   t('Copy the first pose to 1 s and preview the loop.','Copia la pose inicial en 1 s y reproduce el bucle.'),
   t('Choose Idle and review the files below.','Elige Reposo y revisa los archivos abajo.')];
  el(tutorial,'div',(s.guide+1)+' / 5 · '+steps[s.guide]);
  const nav=group(tutorial);
  if(s.guide)btn(nav,t('Back','Volver'),'guide-back',()=>{
   if(!leaveTemp())return;
   s.guide--;seek(s.guide<2?0:s.guide===2?.5:1);guideView();
  });
  const labels=[t('Next','Siguiente'),t('Set first key','Fijar primera clave'),t('Set 20°','Fijar 20°'),t('Loop','Bucle'),t('Use for idle','Usar en reposo')];
  btn(nav,labels[s.guide],'guide-next',()=>{
   if(!leaveTemp())return;
   if(!s.guide&&!s.picked){status(steps[0],true);return}
   if(s.guide===4){s.slot='idle';s.guide=-1;s.running=false;schedule();refresh();return}
   choose(s.bone,'rotation');
   if(s.guide===0)seek(0);
   else if(s.guide===1){seek(0);if(!current())writeOne(value());seek(.5)}
   else if(s.guide===2){
    seek(.5);const v=value();
    if(!current()||v[1]!==20){v[1]=20;writeOne(v)}
    seek(1);
   }else{
    if(s.length!==1){status(t('Set duration to 1 s first.','Primero ajusta la duración a 1 s.'),true);return}
    seek(1);
    const v=evaluate(s.clip,s.bone,'rotation',0);
    if(current()&&!confirm(t('Replace occupied keys?','¿Reemplazar las claves ocupadas?')))return;
    writeOne(v);s.loop=true;if(s.clip.loop!==true)apply({...s.clip,loop:true});command('restart');
   }
   s.guide++;guideView();schedule();
  }).classList.add('primary');
  btn(nav,t('Exit guide','Salir de la guía'),'guide-exit',()=>{s.guide=-1;guideView();schedule()});
 }
 function snapshot(){
  return {mode,source,slot,scope:resume?.scope??c.clipScope,baseText,state:{...s,selected:new Map(s.selected),running:false}};
 }
 async function review(){
  if(!leaveTemp()||drag||busy)return;
  s.running=false;scene();
  if(!Object.keys(s.clip.bones||{}).length&&!original){
   status(t('Add a key first.','Añade una clave primero.'),true);return;
  }
  if(!s.copy&&recommend&&!confirm(t('Edit the original for every user of this clip?','¿Editar el original para todos los que usan esta animación?')+'\n'+impact.path+'\n'+impact.uses.slice(0,12).join('\n')))return;
  busy=true;save.disabled=true;
  try{
   await stage({source,recovery:stale?baseText:undefined,id:s.copy?s.id:source,path:s.copy?s.path:impact.path,clip:s.clip,slot:s.slot,confirmShared:!s.copy});
  }catch(e){failed=true;file.open=true;if(disposed)ctx.warn(e);else problem(e)}
  finally{busy=false;save.disabled=false}
 }
 function back(){
  if(!leaveTemp()||busy)return;
  if((resume||s.clip!==first||s.slot!==slot||s.copy!==recommend||s.id!==suggested.id||s.path!==suggested.path)&&
     !confirm(t('Discard these clip edits and go back? Review & save keeps them.','¿Descartar estos cambios y volver? Revisar y guardar los conserva.')))return;
  exit(false);
 }
 function keyboard(e){
  if(e.defaultPrevented)return;
  if(e.key==='Escape'){
   e.preventDefault();
   if(line.cancel()||drag)return;
   if(dlg.classList.contains('ak-max')||dlg.classList.contains('ak-tree'))dlg.classList.remove('ak-max','ak-tree');
   else back();
   return;
  }
  if(drag||line.dragging())return;
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable||e.altKey)return;
  const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(k===' '&&e.target.tagName==='BUTTON')return;
  const fn=mod?{s:review,z:()=>history(e.shiftKey?redo:undo,e.shiftKey?undo:redo),y:()=>history(redo,undo),c:()=>command('copy'),v:()=>command('paste'),d:()=>command('duplicate')}[k]:
   {' ':()=>command('play'),arrowleft:()=>e.shiftKey?line.jump(-1):line.step(-1),arrowright:()=>e.shiftKey?line.jump(1):line.step(1),delete:()=>command('delete'),i:()=>{if(canEdit())writeOne(value())}}[k];
  if(fn){e.preventDefault();e.stopPropagation();attempt(fn)}
 }
 function dispose(){
  if(disposed)return;
  disposed=true;line.dispose();
  viewer.update({edit:null,override:null,running:false,speed:1});
  [top,foot].forEach((p,i)=>p.replaceChildren(previousNodes[i]));
  for(const n of [left,right,bottom,css])n.remove();
  for(const key of ['left','right','height'])area.style.removeProperty('--ak-'+key);
  dlg.className=oldClass;rail.replaceChildren();props.replaceChildren();
  undo.length=redo.length=clipboard.length=0;
 }
 try{
  if(impact.shared||impact.uncertain||stale)file.open=true;
  refresh();backBtn.focus({preventScroll:true});
 }catch(e){dispose();throw e}
 return {dispose,back,keyboard,snapshot};
}
