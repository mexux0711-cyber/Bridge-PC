// Superior Bridge · IMe and Hirxs · GPL-3.0
// One mutable graph in the existing entity draft. Rendering a different
// view never regenerates rules. Native presets opt into custom rules explicitly.
import {template,templates,scriptPresets,nativeSettings,validate,triggers,limits} from './entity-ai-model.js';
import {t,el,btn,field,input,label,title,copy,row,grid,hint,detail,checkContext,resourceLists,resource} from './entity-ai-ui-tools.js';
import {overlaps} from './entity-ai-output.js';
import {board,link} from './entity-ai-ui-canvas.js';
import {inspector,memory} from './entity-ai-ui-inspector.js';
import {testPanel} from './entity-ai-ui-test.js';
const descriptions={
 guardian:['Guard your post, detect visible enemies and fight back.','Vigila un puesto, detecta enemigos visibles y combate.'],
 companion:['Tame with a bone. Follow and defend the owner.','Se domestica con un hueso. Sigue y protege al dueño.'],
 flee:['Run away when a threat gets close.','Huye cuando se acerca una amenaza.'],
 npc:['Greet a player with a sound on interaction.','Saluda al jugador con un sonido al interactuar.'],
 merchant:['Exchange one emerald for one loaf of bread, up to 12 times.','Cambia una esmeralda por un pan hasta 12 veces.'],
 boss:['Move 50% faster at half health. Enter the second phase once.','A media vida va un 50 % más rápido. Cambia de fase una sola vez.'],
 vehicle:['Enable ground controls while a player is riding.','Activa el control en tierra al montar un jugador.']
};
const messages={
 format:['Check the saved behavior format and card positions.','Revisa el formato y las posiciones de las tarjetas.'],
 size:['Too many rules. Remove an unused branch.','Demasiadas reglas. Quita una rama que no uses.'],
 settings:['Correct this setting. Detection and attack must fit inside the patrol boundary.','Revisa el valor. La detección y el ataque no deben superar el perímetro.'],
 version:['This rule needs a newer project target.','Esta regla requiere una versión objetivo más nueva.'],
 script:['Choose a supported Script API template.','Elige una plantilla compatible con Script API.'],
 state:['Choose a unique state ID and enter a name.','Elige un identificador de estado único y escribe un nombre.'],
 initial:['Choose a starting state.','Elige un estado inicial.'],
 transition:['Check both ends, priority and timing.','Revisa los dos extremos, la prioridad y los tiempos.'],
 condition:['Check the value and type of the condition.','Revisa el valor y el tipo de la condición.'],
 action:['Use one movement per phase and check the subject.','Usa un solo movimiento por etapa y revisa el actor.'],
 memory:['Check for duplicate keys or a mismatched value type.','Comprueba las claves duplicadas y los tipos de valor.'],
 missing:['Choose an available resource.','Elige un recurso disponible.'],
 priority:['Same priority. Review weights or use different numbers.','Misma prioridad. Revisa los pesos o elige números distintos.'],
 impossible:['These conditions cannot be true together.','Estas condiciones no pueden cumplirse juntas.'],
 cycle:['Instant loop. Add a wait or a new event.','Bucle instantáneo. Añade una espera u otro evento.'],
 unreachable:['No path from the starting state. Connect this card.','No hay camino desde el inicio. Conecta esta tarjeta.'],
 final:['No way out. Mark an intentional end or add a transition.','Sin salida. Marca un final intencional o añade una transición.'],
 speed:['Speed is zero. Set a positive speed.','La velocidad es cero. Usa una velocidad positiva.'],
 navigation:['Movement requires walking and navigation.','Este movimiento necesita caminar y navegar.'],
 native:['This native preset cannot represent those edits. Use custom rules or restore the preset.','Esta plantilla nativa no admite esos cambios. Usa reglas personalizadas o restaura la plantilla.']
};
const fields={
 family:['Target family','Familia objetivo'],range:['Detection from creature · blocks','Detección desde la criatura · bloques'],
 leash:['Target limit from post · blocks','Límite del objetivo desde el puesto · bloques'],
 home:['Arrival from post · blocks','Llegada desde el puesto · bloques'],
 reach:['Attack from creature · blocks','Ataque desde la criatura · bloques'],grace:['Lost sight · seconds','Sin visión · segundos'],
 cooldown:['Attack cooldown · seconds','Recarga del ataque · segundos'],speed:['Movement multiplier ×','Multiplicador de velocidad ×'],
 signal:['Signal sound','Sonido de señal'],damage:['Attack damage · points','Daño de ataque · puntos'],stall:['Blocked path · seconds','Camino bloqueado · segundos']
};
const ranges={range:[.1,128],leash:[.1,256],reach:[.1,64],speed:[0,10],damage:[.01,2048],stall:[.1,3600],cooldown:[.05,3600],grace:[0,3600],home:[.1,128]};
function presetName(key){
 return key==='guardian'?'Vigía · '+label(key):key==='flee'?t('Fleeing creature','Criatura que huye'):label(key);
}
function issueList(ui,parent){
 const {g,ctx}=ui;
 const items=validate(g,checkContext(ctx,ui.resources));
 const inUse=overlaps(ctx.m);
 if(ctx.m.mode!=='walk'&&!items.some(i=>i.code==='navigation'))items.push({code:'navigation',level:'error'});
 parent.replaceChildren();
 if(!items.length&&!inUse.length)return true;
 const errors=items.filter(r=>r.level==='error');
 const head=t('Review','Revisar')+' · '+(inUse.length+items.length);
 const section=detail(parent,head,!!errors.length||!!inUse.length||ui.s.problems);
 section.ontoggle=()=>{if(section.isConnected)ui.s.problems=section.open};
 if(inUse.length){
  const d=el(section,'div','','ed-alert error');
  el(d,'b',t('Basic behaviors overlap this graph','Hay comportamientos básicos que se solapan con el grafo'));
  const defs=globalThis.SuperiorEntityRules?.fields||[];
  for(const k of inUse){
   const f=defs.find(v=>v.key===k);
   const name=f?t(...f.label):k;
   btn(d,'→ '+name,()=>ctx.go(f?.category||'movement'),'conflict');
  }
  hint(d,t('Keep the graph or remove it in Guided. Review the component changes before saving.','Conserva el grafo o quítalo en Guiado. Revisa los componentes antes de guardar.'));
  btn(d,t('Turn off the listed options','Desactivar las opciones indicadas'),()=>ui.mutate(()=>{for(const k of inUse)ctx.m[k]=false}),'resolve');
 }
 for(const issue of items){
  const d=el(section,'div','','ed-alert '+issue.level);
  d.dataset.aiIssue=issue.code;
  el(d,'b',t(...(messages[issue.code]||messages.format)));
  if(issue.detail)hint(d,issue.detail);
  if(issue.state||issue.transition)btn(d,t('Inspect','Revisar')+' · '+title(g,issue.state),()=>ui.open(issue.state,issue.transition),'inspect');
  if(['navigation','speed'].includes(issue.code))btn(d,t('Use walking speed','Usar velocidad al caminar'),()=>ui.mutate(()=>{
   ctx.m.mode='walk';ctx.m.gravity=true;
   if(!(ctx.m.speed>0))ctx.m.speed=.2;
   if(!(g.settings.speed>0))g.settings.speed=1;
  }),'fix-speed');
 }
 return !items.some(i=>i.level==='error')&&!inUse.length;
}
function templateGallery(ui,parent){
 const {ctx,g}=ui;
 hint(parent,t('Native goals use Bedrock 1.21.130 or newer. Custom rules need Bedrock 1.26.0 and @minecraft/server 2.4.0.','Los objetivos nativos usan Bedrock 1.21.130 o posterior. Las reglas personalizadas requieren Bedrock 1.26.0 y @minecraft/server 2.4.0.'));
 const list=el(parent,'div','','ai-templates');
 for(const key of templates){
  const b=btn(list,'',()=>ui.replace(template(key,'native')),'','ai-entry');
  b.dataset.aiTemplate=key;
  el(b,'b',presetName(key));hint(b,t(...descriptions[key]));
  el(b,'span',scriptPresets.includes(key)?t('Native · Script API optional','Nativo · Script API opcional'):t('Native','Nativo'),'ai-kind');
 }
 const personal=ctx.c.templates.filter(n=>n.doc?.model?.ai);
 if(personal.length){
  el(parent,'b',t('My behaviors','Mis comportamientos'),'ai-title');
  for(const n of personal){
   const graph=n.doc.model.ai;
   const b=btn(parent,n.doc.title+' · '+(graph.mode==='native'?t('Native','Nativo'):'Script API'),()=>{
    if(validate(graph).some(x=>x.level==='error'))return ctx.status(t('Open the original and check the rules first.','Abre el original y revisa las reglas primero.'),true);
    ui.replace(copy(graph));
   },'personal','ai-entry');
   b.title=n.path;
  }
 }
 hint(parent,t('To reuse your own rules, choose Review & save → Save as a project template. Select its name here to copy just the behavior.','Para reutilizar tus reglas, elige Revisar y guardar → Guardar como plantilla del proyecto. Elige su nombre aquí para copiar solo el comportamiento.'));
 if(g)btn(parent,t('Remove behavior','Quitar comportamiento'),()=>ui.replace(null),'clear');
}
function guided(ui,p){
 const {g,s}=ui;
 if(!g){templateGallery(ui,p);return}
 const native=g.mode==='native';
 const pick=detail(p,presetName(g.preset)+' · '+t('Change template','Cambiar plantilla'));
 templateGallery(ui,pick);
 const modes=el(p,'div','','ai-row ai-modes');
 function mode(id,caption){
  const b=btn(modes,caption,()=>ui.mode(id));b.dataset.aiMode=id;
  b.setAttribute('aria-pressed',g.mode===id);
 }
 mode('native',t('Native','Nativo'));
 if(ui.canScript)mode('script',t('Custom · Script API','Personalizado · Script API'));
 if(native){
  hint(p,g.preset==='guardian'?
   t('Bedrock controls pursuit, melee reach and return. No one-time alert or strict post boundary. Choose Script API for these rules.','Bedrock controla la persecución, el alcance y el regreso. Sin señal única ni límite estricto. Elige Script API para esas reglas.'):
   t('Native goals · no scripts. Bedrock controls timing and navigation.','Objetivos nativos sin scripts. Bedrock controla tiempos y navegación.'));
  if(g.preset==='npc')hint(p,t('A greeting plays once on interaction. Wait two seconds before greeting again.','Suena un saludo al interactuar. Espera dos segundos antes del siguiente saludo.'));
 }else hint(p,t('Custom rules need @minecraft/server 2.4.0. Review scripts and dependencies before saving.','Las reglas personalizadas requieren @minecraft/server 2.4.0. Revisa los scripts y las dependencias antes de guardar.'));
 const lead=el(p,'div','','ai-lead');
 const sentence=()=>{
  const v=g.settings;
  if(g.preset!=='guardian'&&g.preset!=='flee'){lead.textContent=t(...descriptions[g.preset]);return}
  const family=v.family==='zombie'?t('a zombie','un zombi'):v.family==='player'?t('a player','un jugador'):v.family;
  const r=String(v.range);
  const verb=g.preset==='flee'?t('move away','alejarse'):native?t('pursue it','perseguirlo'):t('alert once, then pursue','alertar una vez y perseguirlo');
  lead.textContent=t('When I see '+family+' within '+r+' blocks, '+verb+'.','Cuando vea '+family+' a '+r+' bloques o menos, '+verb+'.');
 };
 sentence();
 function setting(parent,k){
  const value=g.settings[k],name=t(...fields[k]);
  const write=v=>{ui.set(g.settings,k,v,k);sentence()};
  if(k==='family'||k==='signal')resource(ui,parent,k,name,k==='signal'?'sound':'family',value,write);
  else{
   const [min,max]=ranges[k];
   const node=input(parent,k,name,value,write,{numeric:true,min,max});
   node.placeholder=min+' – '+max;node.title=node.placeholder;
  }
 }
 const available=native?nativeSettings[g.preset]:Object.keys(fields);
 if(available.includes('family'))setting(p,'family');
 const basics=grid(p);
 for(const k of ['range','speed','damage','cooldown'])if(available.includes(k))setting(basics,k);
 if(!native){
  const more=detail(p,t('Distances & timing','Distancias y tiempos'),g.preset==='guardian');
  const set=grid(more);
  for(const k of ['leash','home','reach','grace','stall'])setting(set,k);
  hint(more,t('The post is the spawn point. At the boundary, leave extra space for the creature to turn around.','El puesto es el punto de aparición. Deja margen en el perímetro para que la criatura pueda girar.'));
 }
 if(available.includes('signal'))setting(p,'signal');
 if(!native)memory(ui,p);
 const routes=g.transitions.filter(e=>e.from===s.selected[0]).sort((a,b)=>a.priority-b.priority);
 el(p,'b',t('Inspect the rules','Inspeccionar las reglas'),'ai-title');
 field(p,'state',t('State','Estado'),g.states.map(n=>[n.id,label(n.name)]),s.selected[0],id=>{s.selected=[id];s.edge='';ui.draw(true)});
 const current=g.states.find(n=>n.id===s.selected[0]);
 if(current){
  const phases=[['enter',t('On entry','Al entrar')],['active',t('While active','Mientras está activo')],['exit',t('On exit','Al salir')]];
  const actions=phases.filter(([k])=>current[k].length);
  if(actions.length){
   const card=btn(p,'',()=>ui.open(current.id),'open-actions','ai-entry');
   el(card,'b',label(current.name));
   for(const [k,when] of actions)hint(card,when+' · '+current[k].map(a=>label(a.type)).join(' + '));
   el(card,'span',native?t('View in Nodes','Ver en Nodos'):t('Edit in Nodes','Editar en Nodos'),'ai-kind');
  }
 }
 for(const r of routes){
  const b=btn(p,'',()=>ui.open(r.from,r.id),'open-rule','ai-entry');
  b.dataset.aiRule=r.id;b.setAttribute('aria-pressed',s.edge===r.id);
  el(b,'b',label(r.trigger)+' → '+title(g,r.to));
  hint(b,(r.conditions.length?r.conditions.map(c=>label(c.type)).join(' · ')+' · ':'')+t('Priority','Prioridad')+' '+r.priority+' · '+(native?t('View in Nodes','Ver en Nodos'):t('Edit in Nodes','Editar en Nodos')));
 }
 btn(p,t('Open state in Nodes','Abrir estado en Nodos'),()=>ui.open(s.selected[0]),'open-state');
 if(!native&&g.states.length>1){
  const d=detail(p,t('Add a rule','Añadir una regla'));
  const paired=grid(d);
  const trigger=field(paired,'when',t('When','Cuando'),triggers,'wait',()=>{});
  const options=g.states.filter(n=>n!==current).map(n=>[n.id,label(n.name)]);
  const to=field(paired,'then',t('Go to','Ir a'),options,options[0][0],()=>{});
  hint(d,t('The new rule opens in Nodes so you can add conditions and adjust timing.','La regla se abre en Nodos para añadir condiciones y ajustar los tiempos.'));
  btn(d,t('Add and edit','Añadir y editar'),()=>{
   if(g.transitions.length>=limits.transitions)return ui.limit();
   ui.mutate(()=>{
    s.edge=link(g,current.id,to.value,trigger.value);s.tab='nodes';s.focus=current.id;
   });
  },'add-rule');
 }
}
function sheets(p){
 const root=p.getRootNode();
 for(const file of ['flow-canvas','entity-ai']){
  if(root.querySelector('link[data-ai-sheet="'+file+'"]'))continue;
  const link=el(root,'link');link.dataset.aiSheet=file;link.rel='stylesheet';
  link.href=new URL(file+'.css',import.meta.url).href;
 }
}
function split(ui,box,body){
 const separator=el(box,'div','','ai-resize');
 separator.tabIndex=0;separator.setAttribute('role','separator');
 separator.setAttribute('aria-label',t('Resize inspector','Cambiar tamaño del inspector'));
 const horizontal=()=>getComputedStyle(box).getPropertyValue('--stack').trim()==='yes';
 function apply(v){
  const k=horizontal()?'inspectorHeight':'inspectorWidth';
  ui.s[k]=Math.max(22,Math.min(73,v));box.style.setProperty('--inspector',ui.s[k]+'%');
  separator.setAttribute('aria-valuenow',Math.round(ui.s[k]));separator.setAttribute('aria-orientation',horizontal()?'horizontal':'vertical');
 }
 function reset(){apply(horizontal()?ui.s.inspectorHeight||46:ui.s.inspectorWidth||39)}
 const obs=new ResizeObserver(reset);obs.observe(box);reset();
 function resize(e){
  const rect=box.getBoundingClientRect();
  apply(100*(horizontal()?1-(e.clientY-rect.y)/rect.height:1-(e.clientX-rect.x)/rect.width));
 }
 separator.onpointerdown=e=>{e.preventDefault();separator.setPointerCapture(e.pointerId)};
 separator.onpointermove=e=>{if(separator.hasPointerCapture(e.pointerId))resize(e)};
 separator.ondblclick=()=>apply(horizontal()?46:39);
 separator.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();apply(+separator.getAttribute('aria-valuenow')+(['ArrowUp','ArrowLeft'].includes(e.key)?4:-4));
 };
 return ()=>obs.disconnect();
}
export function mount(ctx){
 const {p,state:s,m}=ctx;
 const area=p.closest('.ed-edit'),dlg=p.closest('dialog'),outer=p.parentElement;
 const abort=new AbortController();
 let teardown=[],issueParent,inner,body,canvas,stopped=false;
 sheets(p);outer.classList.add('ai-container');area.classList.add('ai-on');dlg.classList.remove('ed-small');
 const ui={ctx,s,resources:resourceLists(ctx),signal:abort.signal,
  get g(){return m.ai},
  get canScript(){return scriptPresets.includes(m.ai?.preset)},
  limit(){ctx.status(t('Limit reached. Remove an unused rule.','Límite alcanzado. Quita una regla que no uses.'),true)},
  mutate(edit,keep=false,position=false){
   if(stopped||!p.isConnected)return;
   ctx.remember();edit();if(!position)s.lab=null;
   draw(keep||position);
  },
  set(record,k,value,id){
   if(stopped||!p.isConnected||record[k]===value)return;
   ctx.remember('ai:'+s.selected?.[0]+':'+s.edge+':'+id);
   record[k]=value;s.lab=null;
   if(issueParent)issueList(ui,issueParent);
  },
  replace(graph){
   if(m.ai&&!confirm(t('Replace the behavior in this draft? You can undo this change.','¿Sustituir el comportamiento del borrador? Puedes deshacer este cambio.')))return;
   ui.mutate(()=>{
    if(graph)m.ai=graph;else delete m.ai;
    s.selected=[];s.edge='';s.tab='guided';s.nodesCamera=s.testCamera=null;
   });
  },
  mode(mode){
   if(m.ai.mode===mode)return;
   const before=m.ai;
   if(mode==='native'&&!confirm(t('Use the native preset? Custom branches will be removed from this draft. You can undo this change.','¿Usar la plantilla nativa? Se quitarán las ramas personalizadas del borrador. Puedes deshacerlo.')))return;
   if(mode==='script'&&!confirm(t('Use custom rules? The export needs Bedrock 1.26.0 and @minecraft/server 2.4.0. Project files change only when you approve the save.','¿Usar reglas personalizadas? La exportación requiere Bedrock 1.26.0 y @minecraft/server 2.4.0. Los archivos cambian solo al aprobar el guardado.')))return;
   const g=template(before.preset,mode);
   for(const key of nativeSettings[g.preset])g.settings[key]=before.settings[key];
   for(const n of g.states){
    const prior=before.states.find(v=>v.id===n.id);if(!prior)continue;
    n.name=prior.name;
    g.layout.nodes[n.id]=copy(before.layout.nodes[n.id]);
   }
   ui.mutate(()=>{m.ai=g;s.edge='';s.nodesCamera=s.testCamera=null});
  },
  open(id,edge=''){
   s.selected=[id];s.edge=edge||'';s.focus=id;s.tab='nodes';draw();
  },
  draw,redraw(){canvas?.canvas.refresh()},
  inspect(){
   if(!inner)return;
   inner.replaceChildren();inner.scrollTop=0;
   issueParent=el(inner,'div','','ai-issues');
   issueList(ui,issueParent);inspector(ui,inner);
  }
 };
 function reset(){for(const f of teardown.splice(0))f();canvas=inner=issueParent=null}
 function draw(keep=false){
  if(stopped||!p.isConnected)return;
  const scroll=keep?(inner||body)?.scrollTop||0:0;
  reset();p.replaceChildren();
  const g=m.ai;
  if(!g||!s.tab)s.tab='guided';
  s.selected=(s.selected||[]).filter(id=>g?.states.some(n=>n.id===id));
  if(!s.selected.length&&g)s.selected=[g.initial];
  if(!g?.transitions.some(r=>r.id===s.edge))s.edge='';
  const active=s.tab;
  area.dataset.aiTab=active;
  const tabs=el(p,'nav','','ai-tabs');tabs.setAttribute('aria-label',t('Behavior','Comportamiento'));
  for(const [key,caption] of [['guided',t('Guided','Guiado')],['nodes',t('Nodes','Nodos')],['test',t('Test','Probar')]]){
   const b=btn(tabs,caption,()=>{if(s.tab!==key){s.tab=key;draw()}});
   b.dataset.aiView=key;b.disabled=!g;b.setAttribute('aria-pressed',key===active);
  }
  body=el(p,'div','','ai-body');
  if(active==='guided'){
   body.classList.add('ai-scroll');
   if(g){issueParent=el(body,'div','','ai-issues');issueList(ui,issueParent)}
   guided(ui,body);body.scrollTop=scroll;return;
  }
  if(!globalThis.MobileFlowCanvas){
   hint(body,t('Loading nodes…','Cargando nodos…'));
   import('./flow-canvas.js').then(()=>{if(globalThis.MobileFlowCanvas)draw()}).catch(()=>ctx.status(t('Could not load nodes. Reopen the editor.','No se cargaron los nodos. Reabre el editor.'),true));return;
  }
  if(active==='test'&&validate(g,checkContext(ctx,ui.resources)).some(e=>e.level==='error')){
   body.classList.add('ai-scroll');issueParent=el(body,'div');issueList(ui,issueParent);return;
  }
  body.classList.add('ai-workspace');
  canvas=board(ui,body,active==='test');
  const disposeSplit=split(ui,body);
  teardown.push(disposeSplit,canvas.destroy);
  inner=el(body,'div','','ai-scroll ai-inspector');
  if(active==='nodes')ui.inspect();
  else teardown.push(testPanel(ui,inner,canvas));
  inner.scrollTop=scroll;
 }
 draw();
 return ()=>{
  stopped=true;abort.abort();reset();
  outer.classList.remove('ai-container');area.classList.remove('ai-on');delete area.dataset.aiTab;
 };
}
