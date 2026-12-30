// Superior Bridge · IMe and Hirxs · GPL-3.0
// This entire function is shared by the preview and the generated Script API
// adapter. It has no globals, callbacks, external imports or delayed work.
export function step(graph,memory,input,dt){
 const g=graph,m=memory,s=g.settings,self=input.self;
 const point=a=>a?.location||a;
 const position=a=>({x:point(a).x,y:point(a).y||0,z:point(a).z||0,dim:a.dim});
 const distance=(a,b)=>{
  if(!a||!b)return Infinity;
  const p=position(a),q=position(b);
  return Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
 };
 const live=a=>!!a&&!a.disconnected&&a.alive!==false&&a.health!==0;
 const here=a=>live(a)&&a.dim===self.dim;
 const has=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k);
 const clear=()=>{for(const k of Object.keys(m))delete m[k]};
 const empty={state:'',previous:'',transition:'',target:'',actions:[],reason:'invalid',
  failed:'',priority:null,timer:0,losers:[],distance:null,homeDistance:null};
 if(!live(self)){clear();return empty}
 if(m.actor!=null&&(m.actor!==self.id||m.home?.dim!==self.dim))clear();
 const first=!m.state;
 if(first){
  m.actor=self.id;
  if(!m.home||m.home.dim!==self.dim)m.home=position(self);
  m.state=g.initial;m.elapsed=0;m.clock=0;m.lost=0;m.stall=0;m.target='';
  m.nextAttack=0;m.cooldowns={};m.values={};m.seed=(input.seed??1)>>>0;
  for(const v of g.memory)m.values[v.key]=v.value;
 }
 const delta=Number.isFinite(dt)&&dt>0?dt:0;
 m.clock+=delta;
 m.elapsed+=delta;
 const previous=m.state,state=g.states.find(n=>n.id===previous);
 if(!state)return empty;
 const homeDistance=distance(self,m.home),raw=input.target;
 const guardian=g.preset==='guardian';
 const type=a=>a?.type??a?.typeId;
 const family=(a,value)=>!!a&&(a.families?.includes(value)||a.family===value||
  type(a)===value||type(a)==='minecraft:'+value);
 // A second candidate never takes over an existing target's grace period.
 const target=g.preset==='companion'&&input.ownerDamage&&input.attacker?input.attacker:
  m.target&&raw?.id!==m.target?undefined:raw;
 const d=distance(self,target);
 const measuredDistance=Number.isFinite(d)?d:null;
 const validFamily=g.preset==='companion'||family(target,s.family);
 const exceed=guardian&&g.mode==='script'&&target&&distance(m.home,target)>s.leash;
 const invalid=target&&(!live(target)?'dead':!here(target)?'dimension':exceed?'perimeter':
  !validFamily||target.id===self.id?'invalid':'');
 const visible=!!target&&!invalid&&target.visible!==false;
 const seen=visible&&d<=s.range;
 const acquire=seen&&!m.target;
 const obscured=!!m.target&&!visible&&!invalid;
 const recovered=visible&&m.lost>0&&m.lost<s.grace;
 m.lost=obscured?m.lost+delta:0;
 const lost=obscured&&m.lost+1e-8>=s.grace;
 const stalledDistance=state.active.some(a=>a.type==='return')?homeDistance:
  state.active.some(a=>a.type==='chase')&&visible?d:null;
 if(stalledDistance==null||m.progress==null||stalledDistance<m.progress-0.0625){
  m.stall=0;m.progress=stalledDistance;
 }else m.stall+=delta;
 const blocked=!!input.blocked||m.stall+1e-8>=s.stall;
 const actor=key=>({self,target,attacker:input.attacker,owner:input.owner,player:input.player})[key||'self'];
 const value=x=>typeof x==='string'&&x.startsWith('$')?s[x.slice(1)]:x;
 const matches=(x,op,y)=>{
  switch(op){
   case '==':return x===y;
   case '!=':return x!==y;
   case '<':return x<y;
   case '<=':return x<=y;
   case '>':return x>y;
   case '>=':return x>=y;
   default:return false;
  }
 };
 function condition(c){
  const a=actor(c.subject),wanted=value(c.value);
  if(!['memory','time','state','mounted'].includes(c.type)&&!here(a))return false;
  let actual,expected=wanted;
  switch(c.type){
   case 'health':actual=a.health;break;
   case 'percent':if(!(a.maxHealth>0))return false;actual=a.health*100/a.maxHealth;break;
   case 'distance':actual=distance(self,a);break;
   case 'homeDistance':actual=distance(m.home,a);break;
   case 'visible':actual=a.visible!==false;break;
   case 'family':actual=!!family(a,wanted);expected=true;break;
   case 'type':actual=type(a);break;
   case 'tag':actual=!!a.tags?.includes(wanted);expected=true;break;
   case 'item':actual=a.item||'';break;
   case 'property':if(!has(a.properties,c.key))return false;actual=a.properties[c.key];break;
   case 'tamed':actual=!!a.tamed;break;
   case 'owner':actual=!!self.owner&&(a===self?!!self.owner:a.id===self.owner);break;
   case 'time':actual=input.time;break;
   case 'state':actual=previous;break;
   case 'memory':actual=m.values[c.key];break;
   case 'mounted':actual=!!input.mounted;break;
   default:return false;
  }
  if(actual==null||typeof actual!==typeof expected)return false;
  return matches(actual,c.op||'==',expected)!==!!c.not;
 }
 const output=[];
 function perform(list,active,entry){
  for(const a of list){
   const subject=a.subject||(['attack','chase','flee','follow'].includes(a.type)?'target':'self');
   const who=actor(subject);
   if(!here(who)||subject==='target'&&(invalid||!visible||!m.target))continue;
   const out={type:a.type,subject};
   if(a.value!=null)out.value=value(a.value);
   if(a.key)out.key=a.key;
   if(['sound','particle','event','animation','set'].includes(a.type)){
    if(active&&!entry)continue;
    if(a.type==='set'){m.values[a.key]=a.value;continue}
   }else if(a.type==='attack'){
    if(who===self||who.visible===false||distance(self,who)>s.reach||m.nextAttack>m.clock+1e-8)continue;
    m.nextAttack=m.clock+s.cooldown;
    out.damage=s.damage;
   }else if(['wander','follow','chase','return','flee'].includes(a.type)){
    if(a.type==='chase'&&distance(self,who)<=s.reach&&m.state!=='chase')continue;
    out.speed=s.speed*(g.preset==='boss'&&m.state==='second'?1.5:1);
   }
   output.push(out);
  }
 }
 function trigger(e){
  const a=actor(e.subject||'target'),radius=value(e.radius??'$reach');
  switch(e.trigger){
   case 'spawn':return first;
   case 'damage':return !!(e.subject==='owner'?input.ownerDamage:input.damage);
   case 'interact':return !!input.interact;
   case 'detect':return acquire;
   case 'invalid':return !!m.target&&!!invalid;
   case 'lost':return lost;
   case 'home':return homeDistance<=s.home;
   case 'blocked':return blocked;
   case 'mounted':return !!input.mounted;
   case 'dismounted':return !input.mounted;
   case 'enter':return here(a)&&a.visible!==false&&distance(self,a)<=radius-(m.hysteresis?Math.min(.125,radius/8):0);
   case 'leave':return here(a)&&a.visible!==false&&distance(self,a)>radius;
   case 'phase':return !!e.conditions.length||!!input.phase||self.health<=self.maxHealth/2;
   case 'wait':case 'always':return true;
   default:return false;
  }
 }
 if(first)perform(state.enter,false,true);
 let failed='',waiting=Infinity;
 const eligible=[];
 for(const e of g.transitions){
  if(e.from!==previous)continue;
  if(!trigger(e))continue;
  const remaining=Math.max((e.wait||0)-m.elapsed,(m.cooldowns[e.id]||0)-m.clock);
  if(remaining>1e-8){waiting=Math.min(waiting,remaining);continue}
  if(e.conditions.length&&!(e.match==='any'?e.conditions.some(condition):e.conditions.every(condition))){
   if(!failed)failed=e.conditions.find(c=>!condition(c))?.type||'condition';
   continue;
  }
  eligible.push(e);
 }
 eligible.sort((a,b)=>a.priority-b.priority||(a.id<b.id?-1:a.id>b.id?1:0));
 let edge=eligible[0];
 const ties=eligible.filter(e=>e.priority===edge.priority);
 if(ties.length>1&&ties.some(e=>e.weight!==1)){
  m.seed=(Math.imul(1664525,m.seed)+1013904223)>>>0;
  let pick=m.seed/4294967296*ties.reduce((n,e)=>n+e.weight,0);
  for(const e of ties)if((pick-=e.weight)<0){edge=e;break}
 }
 let reason=obscured?'grace':recovered?'recovered':target&&!visible?'hidden':
  !m.target&&d>s.range&&target?'far':Number.isFinite(waiting)?'wait':previous==='watch'?'watch':'action';
 if(!m.target&&g.preset==='boss'&&acquire)m.target=target.id;
 if(edge){
  reason=edge.trigger;
  if(edge.trigger==='invalid')reason=invalid;
  if(edge.trigger==='lost')reason='timeout';
  if(previous==='blocked'&&edge.trigger==='wait')reason='retry';
  if(edge.trigger==='detect')m.target=target.id;
  // Damage and interaction identify independent subjects. Only a companion's
  // native owner-defense goal automatically acquires the attacker.
  if(edge.trigger==='damage'&&g.preset==='companion'&&here(input.attacker))m.target=input.attacker.id;
  perform(state.exit,false,true);
  m.state=edge.to;
  m.elapsed=0;m.progress=null;m.stall=0;
  if(edge.cooldown)m.cooldowns[edge.id]=m.clock+edge.cooldown;
  m.hysteresis=edge.trigger==='leave'&&guardian&&previous==='attack';
  waiting=Infinity;
 }
 const current=g.states.find(n=>n.id===m.state);
 if(!current)return empty;
 if(invalid||lost||edge&&(current.active.some(a=>a.type==='return')||
    ['home','lost','invalid'].includes(edge.trigger)||g.preset==='flee'&&edge.trigger==='leave'||
    ['merchant','npc'].includes(g.preset)&&edge.to==='wait')){
  m.target='';m.lost=0;
 }
 if(edge)perform(current.enter,false,true);
 perform(current.active,true,first||!!edge);
 if(!edge&&invalid)reason=invalid;
 if(!edge&&lost)reason='timeout';
 if(!edge&&previous==='watch'&&!seen&&target)failed=failed||(invalid||(!visible?'visible':'distance'));
 const timer=m.lost?Math.max(0,s.grace-m.lost):Number.isFinite(waiting)?waiting:
  current.active.some(a=>a.type==='attack')?Math.max(0,m.nextAttack-m.clock):0;
 return {state:m.state,previous,transition:edge?.id||'',target:m.target,actions:output,reason,
  failed,priority:edge?.priority??null,timer,losers:eligible.filter(e=>e!==edge).map(e=>e.id),
  distance:measuredDistance,homeDistance};
}
