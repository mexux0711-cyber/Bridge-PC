// Superior Bridge · IMe and Hirxs · GPL-3.0
// Persist inert data. Only this module supplies executable decisions.
export {step} from './entity-ai-machine.js';
export const templates=['guardian','companion','flee','npc','merchant','boss','vehicle'];
export const scriptPresets=['guardian','flee','npc','boss'];
export const triggers=['spawn','damage','interact','detect','lost','invalid','enter','leave','wait','phase','home','always','mounted','dismounted','blocked'];
export const actions=['wander','watch','follow','chase','attack','flee','stop','return','event','particle','sound','animation','set'];
export const conditions=['health','percent','distance','homeDistance','visible','family','type','tag','item','property','tamed','owner','time','state','memory','mounted'];
export const subjects=['self','target','attacker','owner','player'];
export const operators=['==','!=','<','<=','>','>='];
export const nativeSettings={
 guardian:['family','range','speed','damage','cooldown'],companion:['speed','damage'],
 flee:['family','speed','range'],npc:['signal'],merchant:[],boss:['speed','damage','cooldown'],vehicle:[]
};
export const capabilities={
 native:{version:'1.21.130',templates,settings:nativeSettings},
 script:{version:'1.26.0',module:'@minecraft/server',api:'2.4.0',templates:scriptPresets,triggers,actions,conditions}
};
export const limits={states:96,transitions:384,actions:16,conditions:16,memory:32};
const defaults={family:'zombie',range:10,leash:14,home:2,reach:2,grace:3,cooldown:1,speed:1,signal:'random.orb',damage:4,stall:6};
const action=(type,subject='self',value)=>({type,subject,...(value===undefined?{}:{value})});
const signal=()=>action('sound','self','$signal');

export function template(key='guardian',mode='native'){
 if(!templates.includes(key)||!['native','script'].includes(mode))throw new RangeError('preset');
 const script=mode==='script';
 const graph={format:'superior-ai/1',preset:key,mode,initial:'',settings:{...defaults},
  states:[],transitions:[],memory:[],layout:{nodes:{},zoom:1,x:0,y:0}};
 const state=(id,name,x,y,active=[],enter=[],final=false)=>{
  if(!graph.initial)graph.initial=id;
  graph.states.push({id,name,enter,active,exit:[],final});
  graph.layout.nodes[id]={x:40+310*x,y:40+210*y,group:'',comment:''};
 };
 const link=(from,to,trigger,priority=10,extra={})=>{
  graph.transitions.push({id:from+'_'+to+'_'+trigger,from,to,trigger,priority,conditions:[],
   match:'all',weight:1,wait:0,cooldown:0,...extra});
 };
 const watch=()=>action('watch');
 const chase=()=>action('chase','target');
 const attack=()=>action('attack','target');
 if(key==='guardian'){
  state('watch','Watch',0,0,[watch()]);
  if(script)state('alert','Alert',1,0,[],[signal()]);
  state('chase','Chase',2,0,[chase()]);
  state('attack','Attack',2,1,[attack()]);
  state('return','Return',1,1,[action('return')]);
  if(script)state('blocked','Blocked',0,1,[action('stop')]);
  link('watch',script?'alert':'chase','detect');
  if(script)link('alert','chase','always');
  link('chase','attack','enter',10,{radius:'$reach',subject:'target'});
  link('attack','chase','leave',10,{radius:'$reach',subject:'target'});
  for(const id of script?['alert','chase','attack']:['chase','attack']){
   link(id,'return','invalid',0);
   link(id,'return','lost',1);
  }
  link('return','watch','home',0);
  if(script){
   link('chase','return','blocked',2);
   link('return','blocked','blocked',1);
   link('blocked','return','wait',10,{wait:2});
   link('blocked','watch','home',0);
  }
 }else if(key==='companion'){
  state('follow','Follow',0,0,[action('follow','owner')]);
  state('defend','Defend',1,0,[chase(),attack()]);
  link('follow','defend','damage',0,{subject:'owner'});
  link('defend','follow','invalid',0);
  link('defend','follow','lost',1);
 }else if(key==='flee'){
  graph.settings.family='player';
  state('watch','Watch',0,0,[watch()]);
  state('flee','Flee',1,0,[action('flee','target')]);
  link('watch','flee','detect');
  link('flee','watch','leave',1,{radius:'$range',subject:'target'});
  link('flee','watch','invalid',0);
  link('flee','watch','lost',2);
 }else if(key==='npc'||key==='merchant'){
  const merchant=key==='merchant',id=merchant?'trade':'greet';
  state('wait','Wait',0,0,[watch()]);
  state(id,merchant?'Trade':'Greet',1,0,[],merchant?[]:[signal()]);
  link('wait',id,'interact');
  link(id,'wait','wait',10,{wait:key==='npc'&&!script?2:1});
 }else if(key==='boss'){
  graph.settings.family='player';
  state('first','Phase 1',0,0,[chase(),attack()]);
  state('second','Phase 2',1,0,[chase(),attack()],script?[signal()]:[],true);
  link('first','second','phase',0,{conditions:[{type:'percent',subject:'self',op:'<=',value:50}]});
 }else if(key==='vehicle'){
  state('ready','Ready',0,0);
  state('mounted','Mounted',1,0);
  link('ready','mounted','mounted');
  link('mounted','ready','dismounted');
 }
 return graph;
}

// Keep names, notes, positions, grouping and viewport out of distributed code.
// Sort on stable ids so arranging cards cannot affect the winner of a tie.
const order=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
export function logic(g){
 const {layout,states,transitions,...other}=g;
 return JSON.parse(JSON.stringify({...other,states:states.map(({name,...s})=>s).sort(order),
  transitions:[...transitions].sort(order)}));
}

const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&
 (Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const fields=(x,s)=>record(x)&&Object.keys(x).every(k=>s.split(' ').includes(k));
const inside=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const list=(x,n)=>Array.isArray(x)&&x.length<=n;
const text=(x,n)=>typeof x==='string'&&x.length<=n&&!/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(x);
const safeKey=x=>typeof x==='string'&&/^[a-zA-Z0-9_][\w.-]{0,79}$/.test(x)&&!own(Object.prototype,x)&&x!=='prototype';
const resource=x=>text(x,200)&&/^[\w.-]+(?::[\w.-]+)?(?:\/[\w.-]+)*$/.test(x)&&!x.includes('..')&&!x.includes(':/');
const scalar=x=>typeof x==='boolean'||inside(x,-1e9,1e9)||text(x,160);
const moves=['wander','follow','flee','chase','return'];
const refs=['event','animation','particle','sound'];
const versionNumber=v=>{
 const parts=Array.isArray(v)?v:String(v).split('.');
 return parts.length===3&&parts.every(p=>/^\d{1,3}$/.test(p))?
  Number(parts[0])*1e6+Number(parts[1])*1e3+Number(parts[2]):0;
};
// Compare graph structure independent of object-key order after a JSONC round trip.
const canonical=o=>JSON.stringify(o,(_,v)=>record(v)?
 Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const variables=Object.keys(defaults).filter(k=>typeof defaults[k]==='number').map(k=>'$'+k);
const numeric=(x,min,max)=>inside(x,min,max)||variables.includes(x);

// Instant links do not consume a fresh event. A repeated, identical guard also
// cannot end a loop. Distinct guards (e.g. enter vs leave) may form long cycles.
function cycleOf(edges){
 const buckets=new Map([['',[]]]);
 for(const e of edges){
  if(e.wait||e.cooldown||!['always','wait','phase'].includes(e.trigger))continue;
  const sig=e.conditions.length?canonical([e.match,e.conditions]):e.trigger==='phase'?'phase':'';
  if(!buckets.has(sig))buckets.set(sig,[]);
  buckets.get(sig).push(e);
 }
 for(const [sig,bucket] of buckets){
  const adj=new Map(),done=new Set(),path=[];
  for(const e of sig?bucket.concat(buckets.get('')):bucket){
   if(!adj.has(e.from))adj.set(e.from,[]);
   adj.get(e.from).push(e);
  }
  const visit=id=>{
   const loop=path.indexOf(id);
   if(loop>=0)return [...path.slice(loop),id];
   if(done.has(id))return;
   path.push(id);
   for(const edge of adj.get(id)||[]){
    const found=visit(edge.to);
    if(found)return found;
   }
   path.pop();done.add(id);
  };
  for(const start of adj.keys()){
   const found=visit(start);
   if(found)return found;
  }
 }
}

function contradictory(edge,resolve){
 if(edge.match==='any'&&edge.conditions.length>1)return false;
 const constraints=new Map();
 for(const condition of edge.conditions){
  const {type,subject='self',key='',value}=condition;
  if(condition.not||['tag','family'].includes(type))continue;
  const k=[subject,type,key].join(':'),v=resolve(value);
  const b=constraints.get(k)??{min:['percent','health','distance','homeDistance','time'].includes(type)?0:-Infinity,
   max:type==='percent'?100:type==='time'?23999:Infinity,excluded:[]};
  constraints.set(k,b);
  switch(condition.op||'=='){
   case '==':
    if(own(b,'equal')&&b.equal!==v||type==='state'&&v!==edge.from)return true;
    b.equal=v;break;
   case '!=':b.excluded.push(v);break;
   case '<':case '<=':
    if(v<b.max){b.max=v;b.openMax=false}
    if(v===b.max&&condition.op==='<')b.openMax=true;
    break;
   case '>':case '>=':
    if(v>b.min){b.min=v;b.openMin=false}
    if(v===b.min&&condition.op==='>')b.openMin=true;
    break;
  }
  if(b.min>b.max||b.min===b.max&&(b.openMin||b.openMax||b.excluded.includes(b.min)))return true;
  if(own(b,'equal')&&(b.excluded.includes(b.equal)||typeof b.equal==='number'&&
    (b.equal<b.min||b.equal>b.max||b.equal===b.min&&b.openMin||b.equal===b.max&&b.openMax)))return true;
 }
 return false;
}

// Validate before persisting, importing, previewing or generating script source.
// Incomplete data may stay in a local draft, never in the working add-on.
export function validate(g,context={}){
 const issues=[];
 function issue(code,detail='',where={},level='error'){
  if(issues.length<128)issues.push({code,level,detail:String(detail).slice(0,512),...where});
  else if(!issues.some(e=>e.code==='size'))issues.push({level:'error',code:'size',detail:'diagnostics'});
 }
 if(!fields(g,'format preset mode initial settings states transitions memory layout')||g.format!=='superior-ai/1'||
  !templates.includes(g.preset)||!['native','script'].includes(g.mode)||!record(g.settings)||
  !fields(g.layout,'nodes x y zoom')||!record(g.layout.nodes)){
  issue('format');return issues;
 }
 if(!list(g.states,limits.states)||!list(g.transitions,limits.transitions)||!list(g.memory,limits.memory)||
   Object.keys(g.layout.nodes).length>limits.states){
  issue('size');return issues;
 }
 const {settings:s,preset:key,layout}=g,script=g.mode==='script';
 if(script&&!scriptPresets.includes(key))issue('script',key);
 const min=capabilities[g.mode].version;
 if(context.version!=null&&versionNumber(context.version)<versionNumber(min))issue('version',min);
 if(!fields(s,Object.keys(defaults).join(' ')))issue('settings');
 if(!text(s.family,80)||!/^[-a-zA-Z0-9_.]+$/.test(s.family))issue('settings','family');
 if(!resource(s.signal))issue('settings','signal');
 for(const [k,low,high] of [['range',.1,128],['leash',.1,256],['home',.1,128],['reach',.1,64],
  ['speed',0,10],['grace',0,3600],['stall',.1,3600],['cooldown',.05,3600],['damage',.01,2048]]){
  if(!inside(s[k],low,high))issue('settings',k);
 }
 if(script&&key==='guardian'&&(s.home>=s.leash||s.range>s.leash))issue('settings','leash');
 if(script&&key==='guardian'&&s.reach>s.leash)issue('settings','reach');
 for(const k of ['x','y','zoom'])if(own(layout,k)&&!inside(layout[k],k==='zoom'?.01:-1e7,k==='zoom'?8:1e7))issue('format',k);
 const vars=new Map(),states=new Map(),edges=new Set(),adj=new Map(),validEdges=[];
 const resolve=v=>typeof v==='string'&&v[0]==='$'&&own(s,v.slice(1))?s[v.slice(1)]:v;
 for(const v of g.memory){
  if(!fields(v,'key type value')||!safeKey(v.key)||vars.has(v.key)||!scalar(v.value)||v.type!==typeof v.value){
   issue('memory',safeKey(v?.key)?v.key:'');continue;
  }
  vars.set(v.key,v.type);
 }
 for(const n of g.states){
  if(!fields(n,'id name enter active exit final')||!safeKey(n.id)||states.has(n.id)||
    !text(n.name,96)||!n.name.trim()||own(n,'final')&&typeof n.final!=='boolean'){
   issue('state',safeKey(n?.id)?n.id:'');continue;
  }
  states.set(n.id,n);adj.set(n.id,[]);
 }
 if(!states.has(g.initial))issue('initial');
 for(const [id,pos] of Object.entries(layout.nodes)){
  if(!states.has(id)||!fields(pos,'x y group comment')||!inside(pos.x,-1e7,1e7)||!inside(pos.y,-1e7,1e7)||
   own(pos,'group')&&!text(pos.group,96)||own(pos,'comment')&&!text(pos.comment,1024))issue('format','layout',{state:id});
 }
 let mobile=false;
 function reference(kind,id,where){
  const available=context.resources?.[kind];
  if(!resource(id)||available&&!(available.has?.(id)??available.includes?.(id)))issue('missing',resource(id)?id:kind,where);
 }
 for(const [id,n] of states){
  const where={state:id};
  if(!own(layout.nodes,id))issue('format','position',where);
  for(const phase of ['enter','active','exit']){
   if(!list(n[phase],limits.actions)){issue('size',phase,where);continue}
   const movement=[];
   for(const a of n[phase]){
    if(!fields(a,'type subject value key')||!actions.includes(a.type)||own(a,'subject')&&!subjects.includes(a.subject)){
     issue('action',phase,where);continue;
    }
    if(moves.includes(a.type))mobile=true;
    if(moves.includes(a.type)||a.type==='stop')movement.push(a.type);
    if(['attack','chase','flee','follow'].includes(a.type)&&a.subject==='self')issue('action',a.type,where);
    if(refs.includes(a.type)){
     if(own(a,'key'))issue('action',a.type,where);
     reference(a.type,a.type==='sound'&&a.value==='$signal'?s.signal:a.value,where);
    }else if(a.type==='set'){
     if(!vars.has(a.key)||!scalar(a.value)||vars.get(a.key)!==typeof a.value)issue('memory','set',where);
    }else if(own(a,'key')||own(a,'value'))issue('action',a.type,where);
   }
   if(movement.length>1)issue('action',movement.join(' + '),where);
  }
 }
 if(mobile){
  if(context.speed===0||s.speed===0)issue('speed');
  if(context.mode==='still'||context.navigation===false)issue('navigation');
 }
 for(const e of g.transitions){
  if(!fields(e,'id from to trigger priority conditions match weight wait cooldown subject radius')||
   !safeKey(e.id)||edges.has(e.id)){issue('transition');continue}
  edges.add(e.id);
  const where={transition:e.id,...(states.has(e.from)?{state:e.from}:{})};
  if(!states.has(e.from)||!states.has(e.to)||!triggers.includes(e.trigger)||
    !Number.isInteger(e.priority)||!inside(e.priority,0,9999)||!inside(e.weight,.0001,1e6)||
    !inside(e.wait,0,86400)||!inside(e.cooldown,0,86400)||!list(e.conditions,limits.conditions)||
    !['all','any'].includes(e.match)||own(e,'subject')&&!subjects.includes(e.subject)||
    own(e,'radius')&&!numeric(e.radius,.01,1e5)){
   issue('transition',e.id,where);continue;
  }
  let valid=true;
  for(const c of e.conditions){
   const ok=fields(c,'type subject op value not key')&&conditions.includes(c.type)&&
    (!own(c,'subject')||subjects.includes(c.subject))&&(!own(c,'op')||operators.includes(c.op))&&
    (!own(c,'not')||typeof c.not==='boolean')&&scalar(c.value);
   if(!ok){issue('condition',e.id,where);valid=false;continue}
   const v=resolve(c.value),op=c.op||'==';
   if((typeof v!=='number'&&!['==','!='].includes(op))||
     ['percent','health','distance','homeDistance','time'].includes(c.type)&&typeof v!=='number'||
     ['tamed','owner','mounted','visible'].includes(c.type)&&typeof v!=='boolean'||
     ['type','item','family','tag','state'].includes(c.type)&&(!text(v,160)||!v.trim())||
     c.type==='state'&&!states.has(v)||c.type==='memory'&&(!vars.has(c.key)||vars.get(c.key)!==typeof v)||
     c.type==='property'&&!resource(c.key)||!['property','memory'].includes(c.type)&&own(c,'key')){
    issue('condition',c.type,where);valid=false;
   }
   if(c.type==='item'||c.type==='type')reference(c.type,v,where);
  }
  if(valid&&contradictory(e,resolve))issue('impossible',e.id,where);
  if(adj.get(e.from).some(k=>k.priority===e.priority&&k.weight===1&&e.weight===1))
   issue('priority',e.priority,where,'warning');
  adj.get(e.from).push(e);
  if(valid)validEdges.push(e);
 }
 const seen=new Set(),queue=[g.initial];
 while(queue.length){
  const id=queue.pop();if(seen.has(id))continue;
  seen.add(id);for(const e of adj.get(id)||[])queue.push(e.to);
 }
 for(const [id,n] of states){
  if(!seen.has(id))issue('unreachable',id,{state:id},'warning');
  if(!adj.get(id).length&&!n.final)issue('final',id,{state:id},'warning');
 }
 const cycle=cycleOf(validEdges);
 if(cycle)issue('cycle',cycle.join(' → '),{state:cycle[0],transition:adj.get(cycle[0]).find(e=>e.to===cycle[1])?.id});
 if(!script&&!issues.some(x=>x.level==='error')){
  const expected=template(key,'native');
  for(const field of nativeSettings[key])expected.settings[field]=s[field];
  if(canonical(logic(expected))!==canonical(logic(g)))issue('native',key);
 }
 return issues;
}
