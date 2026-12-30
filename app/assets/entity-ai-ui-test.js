// Superior Bridge · IMe and Hirxs · GPL-3.0
// Only the built-in transition evaluator runs here. Movement is a 1D estimate,
// never a game path, and imported actions are displayed rather than executed.
import {step,logic} from './entity-ai-model.js';
import {t,el,btn,label,title,input,field,row,grid,hint,detail,check} from './entity-ai-ui-tools.js';
const names={
 watch:['Watching the area','Vigilando la zona'],hidden:['A wall blocks sight','Una pared bloquea la visión'],
 far:['Outside detection range','Fuera del radio de detección'],detect:['Visible target detected','Objetivo visible detectado'],
 grace:['Waiting to see the target again','Esperando a recuperar la visión'],
 recovered:['Target in sight again. Return cancelled.','Objetivo a la vista. Regreso cancelado.'],
 timeout:['Sight lost for too long','Se agotó el tiempo sin verlo'],dead:['Target lost or defeated','Objetivo perdido o derrotado'],
 dimension:['Target changed dimension','El objetivo cambió de dimensión'],perimeter:['Outside the post boundary','Fuera del perímetro del puesto'],
 home:['Back at the post','De vuelta en el puesto'],blocked:['Cannot reach the destination','No hay camino al destino'],
 retry:['Trying the return path again','Reintentando el regreso'],action:['Continuing this state','Continúa el estado'],
 wait:['Waiting','Esperando'],invalid:['Target unavailable','Objetivo no disponible'],always:['Next state','Siguiente estado']
};
const fmt=n=>Number.isFinite(n)?String(+n.toFixed(2)):'–';
const letter=k=>k===0?'A':'B';
function fresh(g,m,k){
 const x=k*64,id=letter(k),family=g.settings.family;
 const actor=(name,family,offset)=>({id:name+' '+id,x:x+offset,y:0,z:0,type:'minecraft:'+family,families:[family],dim:'overworld',
  visible:true,alive:true,health:20,maxHealth:20,tamed:false,owner:'',tags:[],item:'',properties:{}});
 const self=actor('◆','mob',0);
 self.health=m.initial||m.health||20;self.maxHealth=m.health||20;
 const owner=actor('◎','player',5),player=actor('◇','player',1),target=actor(family,family,8);
 if(g.preset==='companion'){self.owner=owner.id;self.tamed=true}
 if(g.preset==='guardian')target.visible=false;
 return {x,self,owner,player,target,k,blocked:false,mounted:false,time:6000,elapsed:0,alerts:0,attacks:0,events:[],mem:{},last:null};
}
function stepActor(g,w,dt,seed,move){
 const {self,target,owner,player}=w;
 const active=w.mem.target===player.id?player:target;
 const next=step(g,w.mem,{self,target:active,owner,player,attacker:target,damage:w.damage||0,ownerDamage:!!w.ownerDamage,
  interact:!!w.interact,mounted:w.mounted,blocked:w.blocked,time:w.time,seed},dt);
 w.damage=0;w.interact=w.ownerDamage=false;
 w.elapsed+=dt;
 const signals=[];
 let motion=false;
 for(const a of next.actions){
  const dest=({self,owner,player,target:active,attacker:target})[a.subject];
  if(a.type==='sound')w.alerts++;
  if(a.type==='attack'&&dest){
   w.attacks++;dest.health=Math.max(0,dest.health-(a.damage||0));
  }
  if(['attack','animation','sound','particle','set','event'].includes(a.type))signals.push(label(a.type)+' '+(a.value??a.damage??''));
  if(['follow','chase','return','flee','wander'].includes(a.type)&&move&&!w.blocked){
   const goal=a.type==='return'?w.x:a.type==='wander'?w.x+Math.sin(w.elapsed+seed)*4:dest?.x;
   if(!Number.isFinite(goal))continue;
   const dx=goal-self.x,slack=a.type==='follow'?g.settings.reach:0;
   const stride=Math.min(Math.max(0,Math.abs(dx)-slack),dt*(a.speed||1)*3);
   self.x+=Math.sign(dx)*stride*(a.type==='flee'?-1:1);motion=stride>0;
  }
 }
 const detail=Object.hasOwn(names,next.reason)?t(...names[next.reason]):label(next.reason);
 if(next.transition||next.reason!==w.last?.reason||next.failed!==w.last?.failed||signals.length){
  const text=title(g,next.state)+' · '+detail+(next.distance!=null?' · '+fmt(next.distance)+' '+t('blocks','bloques'):'');
  w.events.unshift({...next,seconds:w.elapsed,text,signals});
  if(w.events.length>60)w.events.pop();
 }
 if(next.transition)w.chosen=next;
 w.last=next;w.motion=motion;
}
export function testPanel(ui,p,canvas){
 const {g,s,ctx}=ui;
 const key=JSON.stringify([logic(g),ctx.m.health,ctx.m.initial]);
 if(!s.lab||s.lab.key!==key)s.lab={key,players:[fresh(g,ctx.m,0)],which:0,seed:1,rate:1,move:true};
 const lab=s.lab;
 const chosen=()=>lab.players[lab.which];
 let timer=0,closed=false,clip='',lastEntry,lit='';
 const prior=ctx.viewer.scene('ruler');
 ctx.viewer.update({ruler:true});
 const head=el(p,'div','','ai-console');
 const status=el(head,'b','','ai-title');status.dataset.aiCurrent='';
 const bar=row(head);
 const play=btn(bar,t('Start','Iniciar'),()=>{timer?pause():run()},'play','primary');
 btn(bar,t('Step','Paso'),()=>advance(1),'step');
 btn(bar,'+1 s',()=>advance(10),'second');
 btn(bar,t('Reset','Reiniciar'),()=>{
  pause();
  lab.players=lab.players.map((_,i)=>fresh(g,ctx.m,i));show();
 },'reset');
 const body=el(p,'div');
 let readout,history,map,targetLabel,targetRange,summary;
 function run(){
  if(closed||document.hidden||timer)return;
  play.textContent=t('Pause','Pausar');
  timer=setInterval(()=>{
   if(!p.isConnected||document.hidden||p.closest('[inert]')||ctx.c.pr&&ctx.c.pr.app.project!==ctx.c.pr){pause();return}
   tick(1);
  },100/lab.rate);
 }
 function pause(){clearInterval(timer);timer=0;play.textContent=t('Start','Iniciar')}
 function advance(count=1){pause();tick(count)}
 function tick(count){
  for(let n=0;n<count;n++)for(const w of lab.players)stepActor(g,w,.1,lab.seed,lab.move);
  update();
 }
 function update(){
  const w=chosen(),r=w.last,active=r?.state||g.initial;
  const k=active+'|'+(w.chosen?.transition||'')+'|'+(r?.target||'');
  if(k!==lit){canvas.highlight(active,w.chosen?.transition,r?.target);lit=k}
  const wanted=r?.actions.some(a=>a.type==='attack')?'attack':w.motion?'walk':'idle';
  if(clip!==wanted&&ctx.m.animationSlots?.[wanted]){clip=wanted;ctx.play(wanted,false)}
  const d=r?.target===w.player.id?Math.abs(w.self.x-w.player.x):Math.abs(w.self.x-w.target.x);
  targetLabel.textContent=t('Target from post','Objetivo desde el puesto')+' · '+fmt(w.target.x-w.x)+' '+t('blocks','bloques');
  targetRange.value=String(w.target.x-w.x);
  const x=v=>Math.max(0,Math.min(100,50+49*(v-w.x)/map.limit))+'%';
  map.self.style.left=x(w.self.x);map.target.style.left=x(w.target.x);map.target.classList.toggle('ai-obscured',!w.target.visible);
  status.textContent=letter(lab.which)+' · '+title(g,active)+' · '+fmt(w.elapsed)+' s';
  status.dataset.aiCurrent=active;
  const lead=w.chosen;
  readout.textContent=[
   t('Target','Objetivo')+' · '+(r?.target||'–')+'   '+t('Distance','Distancia')+' '+fmt(d),
   t('Post','Puesto')+' '+fmt(w.x)+'   '+t('Creature','Criatura')+' '+fmt(w.self.x)+'   '+t('Blocks','Bloques'),
   t('Timer','Temporizador')+' '+fmt(r?.timer??0)+' s   '+t('Priority','Prioridad')+' '+(lead?.priority??'–'),
   t('Signals','Señales')+' '+w.alerts+'   '+t('Hits','Golpes')+' '+w.attacks+'   '+t('HP','Vida')+' '+fmt(w.self.health)+' / '+fmt(w.target.health),
   ...(r?.failed?[t('Failed condition','Condición no cumplida')+' · '+label(r.failed)]:[]),
   ...(w.mem.values&&Object.keys(w.mem.values).length?[Object.entries(w.mem.values).map(([k,v])=>k+' = '+v).join(' · ')]:[])
  ].join('\n');
  readout.dataset.aiSignals=w.alerts;
  summary.textContent=w.events[0]?.text||t('Press Step to inspect one tenth of a second.','Pulsa Paso para avanzar una décima de segundo.');
  if(w.events[0]!==lastEntry){
   lastEntry=w.events[0];history.replaceChildren();
   for(const item of w.events){
    const b=btn(history,'',()=>ui.open(item.previous||item.state,item.transition),'trace','ai-entry');
    el(b,'b',fmt(item.seconds)+' s · '+item.text);
    if(item.signals.length)hint(b,item.signals.join(' · '));
    if(item.failed)hint(b,t('Condition not met','Condición no cumplida')+' · '+label(item.failed));
    if(item.transition)hint(b,title(g,item.previous)+' → '+title(g,item.state)+' · '+t('Priority','Prioridad')+' '+item.priority);
    if(item.losers?.length)hint(b,t('Other matches','Otras coincidencias')+' · '+item.losers.join(', '));
   }
  }
 }
 function show(){
  const w=chosen();body.replaceChildren();lastEntry=null;lit='';
  hint(body,t('Simulation · one step is 0.1 s. Movement is approximate.','Simulación · un paso son 0,1 s. Movimiento aproximado.'));
  const creatures=row(body);
  lab.players.forEach((_,i)=>{
   const b=btn(creatures,t('Creature ','Criatura ')+letter(i),()=>{lab.which=i;show()},'actor-'+i);
   b.setAttribute('aria-pressed',i===lab.which);
  });
  if(lab.players.length===1)btn(creatures,t('+ Second creature','+ Segunda criatura'),()=>{lab.players.push(fresh(g,ctx.m,1));lab.which=1;show()},'second-actor');
  summary=el(body,'div','','ai-reason');summary.dataset.aiReason='';
  const track=el(body,'div','','ai-track');
  el(track,'span','⚑','ai-post').title=t('Post','Puesto');
  map={limit:Math.max(20,Math.ceil(Math.max(g.settings.leash,g.settings.range)*1.35)),
   self:el(track,'b','◆','ai-self'),target:el(track,'b','●','ai-target')};
  map.self.title=t('Creature','Criatura');map.target.title=label('target');
  const slider=el(body,'label','','ed-input');targetLabel=el(slider,'span');
  targetRange=el(slider,'input');targetRange.type='range';targetRange.step='.25';
  targetRange.min=-map.limit;targetRange.max=map.limit;targetRange.dataset.aiField='target-x';
  targetRange.oninput=()=>{w.target.x=w.x+Number(targetRange.value);update()};
  const flags=grid(body);
  check(flags,'visible',t('Target visible','Objetivo visible'),w.target.visible,v=>{w.target.visible=v;update()});
  check(flags,'blocked',t('Path blocked','Sin camino'),w.blocked,v=>w.blocked=v);
  check(flags,'alive',t('Target alive','Objetivo vivo'),w.target.alive&&w.target.health>0,v=>{w.target.alive=v;w.target.health=v?w.target.maxHealth:0;update()});
  check(flags,'dimension',t('Same dimension','Misma dimensión'),w.target.dim==='overworld',v=>w.target.dim=v?'overworld':'nether');
  readout=el(body,'div','','ed-metrics ai-telemetry');readout.dataset.aiTelemetry='';
  const ops=row(body);
  btn(ops,t('Apply damage','Aplicar daño'),()=>{w.self.health=Math.max(1,w.self.health-4);w.damage=4;advance()},'damage');
  btn(ops,t('Interact','Interactuar'),()=>{w.interact=true;advance()},'interact');
  if(g.preset==='companion')btn(ops,t('Hurt owner','Herir al dueño'),()=>{w.ownerDamage=true;advance()},'owner-damage');
  if(g.mode==='script'||g.preset==='vehicle')check(ops,'mounted',t('Mounted','Montado'),w.mounted,v=>{w.mounted=v;advance()});
  const advanced=detail(body,t('Clock, seed & actors','Tiempo, semilla y actores'));
  const values=grid(advanced);
  field(values,'rate',t('Playback','Velocidad'),[.5,1,2,4].map(v=>[String(v),v+'×']),String(lab.rate),v=>{
   lab.rate=Number(v);if(timer){pause();run()}
  });
  input(values,'seed',t('Seed after reset','Semilla al reiniciar'),lab.seed,v=>{if(Number.isFinite(v))lab.seed=v>>>0},{numeric:true,min:0});
  input(values,'time',t('Time of day (ticks)','Hora del día (ticks)'),w.time,v=>{if(Number.isInteger(v)&&v>=0&&v<24000)w.time=v},{numeric:true,min:0,max:23999});
  check(advanced,'move',t('Estimate movement','Estimar movimiento'),lab.move,v=>lab.move=v);
  input(advanced,'self-x',t('Set distance from post · blocks','Fijar distancia al puesto · bloques'),fmt(w.self.x-w.x),v=>{if(Number.isFinite(v)){w.self.x=w.x+v;update()}},{numeric:true});
  input(advanced,'family',t('Target family','Familia objetivo'),w.target.families[0],v=>{w.target.families=[v];w.target.type='minecraft:'+v},{choices:ui.resources.family});
  for(const [subject,actor] of [['self',w.self],['target',w.target],['player',w.player]]){
   const group=detail(advanced,label(subject));
   input(group,subject+'-type',label('type'),actor.type,v=>actor.type=v,{choices:ui.resources.type});
   input(group,subject+'-item',label('item'),actor.item,v=>actor.item=v,{choices:ui.resources.item});
   input(group,subject+'-tag',t('Tags · comma separated','Etiquetas · separadas por comas'),actor.tags.join(', '),v=>actor.tags=v.split(',').map(x=>x.trim()).filter(Boolean));
   input(group,subject+'-health',label('health'),actor.health,v=>{if(Number.isFinite(v)&&v>0){actor.health=v;actor.alive=true;update()}},{numeric:true,min:1});
   check(group,subject+'-tamed',label('tamed'),actor.tamed,v=>actor.tamed=v);
   if(subject==='self')check(group,'owner',t('Has owner','Tiene dueño'),!!actor.owner,v=>actor.owner=v?w.owner.id:'');
   const seen=new Set();
   for(const rule of g.transitions)for(const c of rule.conditions){
    if(c.type!=='property'||!c.key||c.subject!==subject||seen.has(c.key))continue;
    seen.add(c.key);
    if(typeof c.value==='boolean')check(group,'property',c.key,!!actor.properties[c.key],v=>actor.properties[c.key]=v);
    else input(group,'property',c.key,actor.properties[c.key],v=>actor.properties[c.key]=v,{numeric:typeof c.value==='number'});
   }
  }
  hint(advanced,t('The post stays fixed. Damage affects the selected creature. Each target and timer is independent.','El puesto permanece fijo. El daño afecta a la criatura elegida. Cada objetivo y temporizador es independiente.'));
  el(body,'b',t('Decision history','Historial de decisiones'),'ai-title');
  history=el(body,'div','','ai-history');
  const help=detail(body,t('Try in Minecraft','Probar en Minecraft'));
  hint(help,t('Save the entity, export the add-on and activate both packs in a test world.','Guarda la entidad, exporta el complemento y activa los dos paquetes en un mundo de prueba.'));
  if(ctx.m.summonable&&ctx.m.slug&&ctx.m.namespace){
   const cmd='/summon '+ctx.m.namespace+':'+ctx.m.slug;
   el(help,'code',cmd,'ed-code');
   btn(help,t('Copy command','Copiar comando'),async()=>{
    try{await navigator.clipboard.writeText(cmd);ctx.status(t('Command copied','Comando copiado'))}
    catch{ctx.status(t('Select the command and copy it manually.','Selecciona el comando y cópialo manualmente.'))}
   },'copy-command');
  }else hint(help,t('Choose a name and allow summoning in General to get the command.','Elige un nombre y permite la invocación en General para ver el comando.'));
  hint(help,t('Test with and without a wall. Native behavior, navigation and collisions depend on Minecraft. This simulation never runs imported code.','Prueba con y sin pared. El comportamiento nativo, la navegación y la colisión dependen de Minecraft. Esta simulación nunca ejecuta código importado.'));
  update();
 }
 show();
 function hide(){if(document.hidden)pause()}
 document.addEventListener('visibilitychange',hide);
 return ()=>{closed=true;pause();document.removeEventListener('visibilitychange',hide);ctx.viewer.update({ruler:prior})};
}
