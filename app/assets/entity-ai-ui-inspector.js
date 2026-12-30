// Superior Bridge · IMe and Hirxs · GPL-3.0
import {t,el,btn,field,input,label,title,copy,row,grid,hint,detail,check,resource} from './entity-ai-ui-tools.js';
import {triggers,conditions,actions,operators,subjects,limits} from './entity-ai-model.js';
import {location,remove} from './entity-ai-ui-canvas.js';
const types=['number','string','boolean'];
const numeric=['health','percent','time','distance','homeDistance'];
const flags=['visible','tamed','owner','mounted'];
const refs=['sound','animation','particle','event'];
const effect=['attack','follow','chase','flee'];
const values={health:10,percent:50,time:12000,distance:2,homeDistance:14,visible:true,tamed:true,owner:true,mounted:true,
 family:'zombie',tag:'guard',type:'minecraft:zombie',item:'minecraft:apple',property:true,sound:'$signal',particle:'minecraft:heart_particle'};
const initial=kind=>kind==='number'?0:kind==='boolean'?false:'';
function scalar(ui,parent,record,key,kind,d){
 const name=t('Value','Valor');
 if(kind==='boolean')check(parent,key,name,record.value,v=>ui.mutate(()=>record.value=v,true));
 else input(parent,key,name,record.value,v=>ui.set(record,'value',v,key),{numeric:kind==='number',done:d});
}
function memoryField(ui,p,r,key){
 const {g}=ui;
 if(!g.memory.length){hint(p,t('Define a memory value in Guided first.','Define una memoria en Guiado primero.'));return}
 const local=g.memory.find(v=>v.key===r.key);
 field(p,key+'-memory',label('memory'),g.memory.map(v=>[v.key,v.key]),r.key||'',v=>ui.mutate(()=>{
  r.key=v;r.value=g.memory.find(x=>x.key===v)?.value;
 },true));
 if(local)scalar(ui,p,r,key,local.type);
}
export function memory(ui,p){
 const {g}=ui;
 const d=detail(p,t('Local memory','Memoria local')+' · '+g.memory.length,ui.s.memoryOpen);
 d.ontoggle=()=>{if(d.isConnected)ui.s.memoryOpen=d.open};
 hint(d,t('Each creature has its own values. New keys start with a letter.','Cada criatura tiene sus propios valores. Empieza las claves con una letra.'));
 for(const [i,v] of g.memory.entries()){
  const card=el(d,'div','','ed-control'),k='memory-'+i;
  const uses=()=>[...g.transitions.flatMap(r=>r.conditions),...g.states.flatMap(n=>[...n.enter,...n.active,...n.exit])].filter(x=>['memory','set'].includes(x.type)&&x.key===v.key);
  input(card,k+'-key',t('Name','Nombre'),v.key,value=>{
   const linked=uses();ui.set(v,'key',value,k+'-key');
   for(const r of linked)r.key=value;
  },{limit:32});
  field(card,k+'-type',t('Data type','Tipo de dato'),types,v.type,value=>ui.mutate(()=>{
   v.type=value;v.value=initial(value);
  },true));
  scalar(ui,card,v,k+'-value',v.type);
  const used=uses().length;
  if(used)hint(card,t('Linked actions and conditions','Acciones y condiciones vinculadas')+' · '+used);
  btn(card,t('Remove','Quitar'),()=>ui.mutate(()=>g.memory.splice(i,1),true),'remove-memory').disabled=!!used;
 }
 btn(d,t('+ Value','+ Valor'),()=>{
  if(g.memory.length>=limits.memory)return ui.limit();
  let i=1;while(g.memory.some(v=>v.key==='value'+i))i++;
  ui.mutate(()=>g.memory.push({key:'value'+i,type:'number',value:0}),true);
 },'add-memory');
}
function actionEditor(ui,p,n,list,key){
 const {g}=ui;
 for(const [i,a] of list.entries()){
  const card=el(p,'div','','ed-control'),k=key+'-'+i;
  const build=type=>{
   const next={type,subject:effect.includes(type)?'target':'self'};
   if(refs.includes(type))next.value=values[type]??ui.resources[type]?.[0]??'';
   if(type==='set'){next.key=g.memory[0]?.key||'';next.value=g.memory[0]?.value??0}
   return next;
  };
  field(card,k+'-action',t('Action','Acción'),actions,a.type,v=>ui.mutate(()=>list[i]=build(v),true));
  if(effect.includes(a.type)||refs.includes(a.type))field(card,k+'-subject',t('Who','Quién'),effect.includes(a.type)?subjects.slice(1):subjects,a.subject||'self',v=>ui.mutate(()=>a.subject=v,true));
  if(refs.includes(a.type)){
   if(a.type==='sound')check(card,k+'-signal',t('Use the alert sound','Usar sonido de alerta'),a.value==='$signal',v=>ui.mutate(()=>a.value=v?'$signal':'random.orb',true));
   if(a.value!=='$signal')resource(ui,card,k+'-resource',label(a.type),a.type,a.value,v=>ui.set(a,'value',v,k+'-resource'));
  }
  if(a.type==='set')memoryField(ui,card,a,k+'-value');
  if(key==='active'&&(a.type==='set'||refs.includes(a.type)))hint(card,t('This action fires once on entry.','Esta acción ocurre una vez al entrar.'));
  const line=row(card);
  if(i)btn(line,t('Move up','Subir'),()=>ui.mutate(()=>[list[i-1],list[i]]=[a,list[i-1]],true),'move-up');
  btn(line,t('Remove','Quitar'),()=>ui.mutate(()=>list.splice(i,1),true),'remove-action');
 }
 btn(p,t('+ Action','+ Acción'),()=>{
  if(list.length>=limits.actions)return ui.limit();
  ui.mutate(()=>list.push(key==='active'?{type:'watch',subject:'self'}:{type:'sound',subject:'self',value:'$signal'}),true);
 },'add-'+key);
}
function conditionEditor(ui,p,rule){
 const {g}=ui;
 function build(type){
  const subject=['time','state','mounted','memory','health','percent','tamed','owner','property'].includes(type)?'self':'target';
  const r={type,subject,op:numeric.includes(type)?'<=':'==',value:values[type]??''};
  if(type==='property')r.key='';
  if(type==='state')r.value=rule.from;
  if(type==='memory'){r.key=g.memory[0]?.key||'';r.value=g.memory[0]?.value??0}
  return r;
 }
 const list=rule.conditions;
 if(list.length)field(p,'match',t('Require','Requerir'),['all','any'],rule.match||'all',v=>ui.mutate(()=>rule.match=v,true));
 for(const [i,c] of list.entries()){
  const card=el(p,'div','','ed-control'),k='condition-'+i;
  const captions={owner:t('Has an owner / is the owner','Tiene dueño o es el dueño'),mounted:t('Has a rider','Tiene jinete')};
  field(card,k+'-type',t('Condition','Condición'),conditions.map(k=>[k,captions[k]||label(k)]),c.type,v=>ui.mutate(()=>list[i]=build(v),true));
  if(!['time','state','mounted','memory'].includes(c.type))field(card,k+'-subject',t('Check','Comprobar'),subjects,c.subject||'self',v=>ui.mutate(()=>c.subject=v,true));
  if(c.type==='property'){
   input(card,k+'-key',label('property'),c.key,v=>ui.set(c,'key',v,k+'-key'));
   field(card,k+'-kind',t('Data type','Tipo de dato'),types,typeof c.value,v=>ui.mutate(()=>c.value=initial(v),true));
  }
  const isNumber=numeric.includes(c.type)||(c.type==='memory'&&g.memory.some(v=>v.key===c.key&&v.type==='number'))||(c.type==='property'&&typeof c.value==='number');
  field(card,k+'-op',t('Comparison','Comparación'),(isNumber?operators:['==','!=']).map(k=>[k,k]),c.op||'==',v=>ui.mutate(()=>c.op=v,true));
  if(c.type==='memory')memoryField(ui,card,c,k+'-value');
  else if(c.type==='state')field(card,k+'-value',label('state'),g.states.map(n=>[n.id,label(n.name)]),c.value,v=>ui.mutate(()=>c.value=v,true));
  else if(['family','type','item'].includes(c.type))resource(ui,card,k+'-value',label(c.type),c.type,c.value,v=>ui.set(c,'value',v,k+'-value'));
  else if(numeric.includes(c.type)&&String(c.value).startsWith('$')){
   field(card,k+'-value',t('Use setting','Usar valor'),['$range','$leash','$reach','$home',''].map(v=>[v,v||t('Fixed value','Valor fijo')]),c.value,v=>ui.mutate(()=>c.value=v||g.settings[c.value.slice(1)]||1,true));
  }
  else scalar(ui,card,c,k+'-value',flags.includes(c.type)?'boolean':isNumber?'number':typeof c.value);
  check(card,k+'-not',t('Invert condition','Invertir condición'),c.not,v=>ui.mutate(()=>c.not=v,true));
  btn(card,t('Remove','Quitar'),()=>ui.mutate(()=>list.splice(i,1),true),'remove-condition');
 }
 btn(p,t('+ Condition','+ Condición'),()=>{
  if(list.length>=limits.conditions)return ui.limit();
  ui.mutate(()=>list.push(build('visible')),true);
 },'add-condition');
}
function readonly(ui,p){
 const {g}=ui;
 hint(p,t('Native goals have fixed connections. Change the settings in Guided.','Las conexiones nativas son fijas. Cambia sus ajustes en Guiado.'));
 if(ui.canScript)btn(p,t('Use Script API for custom rules','Usar Script API para personalizar'),()=>ui.mode('script'),'unlock');
}
function transition(ui,p,r){
 const {g,s}=ui;
 el(p,'b',t('Transition','Transición')+' · '+title(g,r.from)+' → '+title(g,r.to),'ai-title');
 if(g.mode==='native'){
  hint(p,label(r.trigger)+' · '+t('Priority','Prioridad')+' '+r.priority);
  readonly(ui,p);
  btn(p,t('Source state','Estado de origen'),()=>ui.open(r.from),'source');
  return;
 }
 const fields=grid(p);
 for(const [key,text] of [['from',t('From','Desde')],['to',t('Go to','Ir a')]]){
  field(fields,key,text,g.states.map(n=>[n.id,label(n.name)]),r[key],v=>ui.mutate(()=>{
   r[key]=v;s.selected=[r.from];
  },true));
 }
 field(fields,'trigger',t('When','Cuando'),triggers,r.trigger,v=>ui.mutate(()=>{
  r.trigger=v;delete r.radius;delete r.subject;
  if(['enter','leave'].includes(v)){r.radius='$reach';r.subject='target'}
  if(v==='wait'&&!r.wait)r.wait=1;
 },true));
 input(fields,'priority',t('Priority','Prioridad'),r.priority,v=>ui.set(r,'priority',v,'priority'),{numeric:true,min:0});
 if(['enter','leave'].includes(r.trigger)){
  field(p,'subject',t('Check distance to','Comprobar distancia a'),subjects.slice(1),r.subject||'target',v=>ui.mutate(()=>r.subject=v,true));
  const options=[['$reach',t('Attack reach','Alcance de ataque')],['$range',t('Detection range','Radio de detección')],['',t('Fixed radius','Radio fijo')]];
  field(p,'radius-mode',t('Radius from creature','Radio desde la criatura'),options,typeof r.radius==='number'?'':r.radius||'$reach',v=>ui.mutate(()=>r.radius=v||g.settings.reach,true));
  if(typeof r.radius==='number'||!String(r.radius??'$reach').startsWith('$'))input(p,'radius',t('Blocks','Bloques'),r.radius,v=>ui.set(r,'radius',v,'radius'),{numeric:true,min:0});
 }
 if(r.trigger==='damage')field(p,'subject',t('Who took damage?','¿Quién recibió daño?'),['self','owner'],r.subject||'self',v=>ui.mutate(()=>r.subject=v,true));
 hint(p,t('Lower priority numbers go first. Wait starts when this state begins.','Los números menores tienen preferencia. La espera empieza al entrar en el estado.'));
 const timing=grid(p);
 for(const [key,caption] of [['wait',t('Wait (s)','Espera (s)')],['cooldown',t('Cooldown (s)','Recarga (s)')],['weight',t('Weight','Peso')]]){
  input(timing,key,caption,r[key],v=>ui.set(r,key,v,key),{numeric:true,min:key==='weight'?1:0});
 }
 hint(p,t('For equal priorities, set a weight above 1 for a weighted draw. Otherwise the first rule ID wins.','Para prioridades iguales, usa un peso mayor de 1 para sortear. Si no, gana el primer ID de regla.'));
 el(p,'b',t('Conditions','Condiciones'),'ai-title');conditionEditor(ui,p,r);
 const bar=row(p);
 btn(bar,t('Source state','Estado de origen'),()=>ui.open(r.from),'source');
 btn(bar,t('Remove transition','Quitar transición'),()=>remove(ui),'remove-rule');
}
export function inspector(ui,p){
 const {s,g}=ui;
 const rule=g.transitions.find(r=>r.id===s.edge);
 if(rule)return transition(ui,p,rule);
 const n=g.states.find(v=>v.id===s.selected[0]);
 if(!n)return;
 const locked=g.mode==='native';
 if(s.selected.length>1)hint(p,s.selected.length+' · '+t('Selected. Drag a selected card to move the set.','Seleccionados. Arrastra una tarjeta seleccionada para mover el conjunto.'));
 const pos=location(g,n);
 el(p,'b',t('State','Estado')+' · '+n.id,'ai-title');
 input(p,'name',t('Name','Nombre'),label(n.name),v=>ui.set(n,'name',v,'name'),{limit:48,done:()=>ui.redraw()});
 const group=grid(p);
 input(group,'group',t('Group','Grupo'),pos.group,v=>ui.set(pos,'group',v,'group'),{limit:42,done:()=>ui.redraw()});
 input(group,'comment',t('Comment','Comentario'),pos.comment,v=>ui.set(pos,'comment',v,'comment'),{limit:140,done:()=>ui.redraw()});
 if(!locked){
  if(g.initial!==n.id)btn(p,t('Set as initial','Iniciar aquí'),()=>ui.mutate(()=>g.initial=n.id,true),'make-initial');
  else hint(p,t('Starts here','Empieza aquí'));
  check(p,'final',t('Intentional end','Final intencional'),n.final,v=>ui.mutate(()=>n.final=v,true));
 }
 const list=g.transitions.filter(r=>r.from===n.id).sort((a,b)=>a.priority-b.priority);
 if(list.length)el(p,'b',t('Next states','Siguientes estados'),'ai-title');
 for(const r of list){
  const b=btn(p,label(r.trigger)+' → '+title(g,r.to)+' · '+r.priority,()=>ui.open(n.id,r.id),'inspect-rule','ai-entry');
  b.dataset.aiRule=r.id;
 }
 if(locked)readonly(ui,p);
 else{
  hint(p,t('Tap Connect, then the destination. Use + on a card to add a new state.','Pulsa Conectar y luego el destino. Usa + en la tarjeta para añadir un estado.'));
  for(const [key,caption] of [['enter',t('On entry','Al entrar')],['active',t('While active','Mientras está activo')],['exit',t('On exit','Al salir')]]){
   const k=n.id+'-'+key;
   const d=detail(p,caption+' · '+n[key].length,ui.s[k]??key==='active');
   d.ontoggle=()=>{if(d.isConnected)ui.s[k]=d.open};
   actionEditor(ui,d,n,n[key],key);
  }
  if(g.states.length>s.selected.length)btn(p,t('Remove selected states','Quitar estados seleccionados'),()=>remove(ui),'remove-state');
 }
}
