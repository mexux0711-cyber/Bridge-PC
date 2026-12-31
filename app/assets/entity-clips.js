// Superior Bridge · IMe and Hirxs · GPL-3.0
// Only the Entity Designer journal may write the results of this module.
import {parse} from './quality-core.js';
const F=ScriptFiles;
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const entries=v=>obj(v)?Object.entries(v):[];
const owned=(v,k)=>obj(v)&&Object.hasOwn(v,k)?v[k]:undefined;
const union=(a,b)=>new Set([...Object.keys(a??{}),...Object.keys(b??{})]);
const compatible=(a,b)=>a===b||!!a&&!!b&&typeof a==='object'&&typeof b==='object'&&
 Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&
 Object.keys(a).every(k=>Object.hasOwn(b,k)&&compatible(a[k],b[k]));
const where=(c,p)=>c.rp+p.slice(2);
const fold=s=>s.normalize('NFC').toUpperCase();
const starts=p=>/^RP\/animations\/.+\.jsonc?$/i.test(p);
const pathOf=(c,p)=>c.added.get(p)??c.files.get(where(c,p));
const names=v=>Array.isArray(v)?v.flatMap(item=>typeof item==='string'?[item]:entries(item).map(([key])=>key)):[];
const owner=m=>m.namespace+':'+m.slug;
const preset=id=>['@idle','@walk','@march'].includes(id);
const error=(en,es,path='')=>{
 throw Object.assign(Error(SBEntities.text(en,es)+(path?' · '+path:'')),{path,entity:true});
};
const conflict=path=>error('This animation or its references changed. Reopen the project before saving.',
 'La animación o sus referencias cambiaron. Vuelve a abrir el proyecto antes de guardar.',path);
const invalid=path=>error('Check the animation name, keyframes and destination in RP/animations.',
 'Revisa el nombre de la animación, sus claves y el destino en RP/animations.',path);
const protectedTrack=path=>error('This track contains custom animation data. Change it in code to preserve its meaning.',
 'Esta pista contiene datos personalizados. Edítala en código para conservar su comportamiento.',path);
function checked(text,path){
 let ast;
 try{ast=parse(text)}catch{invalid(path)}
 if(ast.errors.length||!obj(ast.doc?.animations))invalid(path);
 return ast;
}

// Reserve every project ID and pending import. Also reserve the eventual IDs
// of built-in motions, which only become real files when the entity is saved.
function reserved(c,m){
 const paths=new Set(),ids=new Set([...c.clips.keys()].map(fold)),dirs=new Map();
 for(const p of [...c.docs.keys(),...c.added.keys(),...c.blocked])if(starts(p))paths.add(fold(p));
 for(const p of c.dirs||[])if(p.startsWith(c.rp+'/animations/')){
  const canonical='RP'+p.slice(c.rp.length);
  dirs.set(fold(canonical),canonical);
 }
 for(const [slot,id] of entries(m.animationSlots))if(preset(id)){
  ids.add(fold('animation.'+m.namespace+'.'+m.slug+'.'+slot));
  paths.add(fold('RP/animations/'+m.slug+'.animation.json'));
 }
 return {paths,ids,dirs};
}
export function clipTarget(c,m,suffix='look_around'){
 const ns=m.namespace||'studio',slug=m.slug||CreationFiles.slug(m.name)||'entity';
 const name=CreationFiles.slug(suffix)||'motion',taken=reserved(c,m);
 for(let i=1;;i++){
  const key=name+(i===1?'':'_'+i),id='animation.'+ns+'.'+slug+'.'+key;
  const path='RP/animations/'+slug+'_'+key+'.animation.json';
  if(!taken.ids.has(fold(id))&&!taken.paths.has(fold(path))&&!taken.dirs.has(fold(path)))return {id,path};
 }
}

// Resolve RP aliases in each actor's own namespace. A BP animation with
// the same ID or an unrelated controller using "idle" is a different asset.
export function clipImpact(c,m,id){
 const row=c.clips.get(id),path=row?.path||'',uses=new Set(),links=new Set();
 const builtin=preset(id),actor=owner(m);
 let shared=false,uncertain=!!id&&!builtin&&(!row||c.duplicates.has(id)||
  c.blocked.some(p=>/^(?:RP\/(?:animations|entity|animation_controllers|attachables)|library-resources)\//i.test(p)));
 if(!id)return {path,uses:[],shared:false,uncertain:false,preset:false};
 const controllers=new Map(),clients=[];
 for(const [file,doc] of c.docs){
  if(file.startsWith('RP/animation_controllers/')){
   for(const [name,controller] of entries(doc.animation_controllers)){
    const refs=entries(controller?.states).flatMap(([state,def])=>names(def?.animations).map(alias=>({state,alias})));
    if(controllers.has(name))uncertain=true;
    controllers.set(name,{file,refs});
    for(const {state,alias} of refs)if(alias===id){
     uses.add(file+' · '+name+' / '+state);
     shared=true;
    }
   }
  }else if(file.startsWith('RP/entity/')||file.startsWith('RP/attachables/')){
   const d=(doc['minecraft:client_entity']||doc['minecraft:attachable'])?.description;
   if(d)clients.push({file,d});
   else uncertain=true;
  }else if(file.startsWith('entity-designer/')){
   const slots=doc.model?.animationSlots;
   if(entries(slots).some(([,v])=>v===id)||doc.ai&&JSON.stringify(doc.ai).includes(JSON.stringify(id))){
    uses.add(file);shared=true;
   }
  }
 }
 function link(file,key){
  links.add(file+' / '+key);
  uses.add(file+' · '+key);
 }
 for(const {file,d} of clients){
  const same=d.identifier===actor&&file.startsWith('RP/entity/');
  const aliases=entries(d.animations);
  const matching=aliases.filter(([,value])=>value===id);
  for(const [name] of matching){
   link(file,name);
   if(!same)shared=true;
   if(c.clipCreditActors?.has(d.identifier)){
    uses.add(SBEntities.text('Library','Biblioteca')+' · '+d.identifier);shared=true;
   }
   // A generated bridge_motion state visiting its own alias is the same
   // binding. Flag additional drivers or unresolved external controllers.
   let drivers=names(d.scripts?.animate).filter(k=>k===name).length;
   for(const [,value] of [...aliases,...(Array.isArray(d.animation_controllers)?d.animation_controllers.flatMap(entries):[])]){
    if(typeof value!=='string'||!value.startsWith('controller.animation.'))continue;
    const item=controllers.get(value);
    if(!item){uncertain=true;continue}
    for(const {state,alias} of item.refs)if(alias===name){
     drivers++;uses.add(item.file+' · '+value+' / '+state);
     if(value!=='controller.animation.'+actor.replace(':','.')+'.bridge_motion')shared=true;
    }
   }
   if(drivers>1)shared=true;
  }
 }
 const ownPath=c.clients.find(row=>row.id===actor)?.path||actor;
 for(const [slot,value] of entries(m.animationSlots))if(value===id)link(ownPath,slot);
 if(path&&c.clipCredits?.has(path)){
  uses.add(SBEntities.text('Library','Biblioteca')+' · '+path);shared=true;
 }
 return {path,uses:[...uses],shared:shared||links.size>1,uncertain,preset:builtin};
}

// Preserve unsupported channels, clocks and authored data even if a caller
// provides a partial object. Compare values, never execute a pack expression.
const numeric=value=>Number.isFinite(value)||Array.isArray(value)&&[1,3].includes(value.length)&&value.every(Number.isFinite);
const split=v=>obj(v)&&(Object.hasOwn(v,'pre')||Object.hasOwn(v,'post'));
const keyframe=(v,peer)=>numeric(v)||split(v)&&
  entries(v).every(([k,a])=>(k==='pre'||k==='post')?numeric(a)||compatible(a,owned(peer,k)):
   k==='lerp_mode'?a==='linear':compatible(a,owned(peer,k)));
function track(v,peer){
 if(v===undefined||keyframe(v,split(peer)?peer:owned(peer,'0')))return true;
 if(!obj(v)||!Object.keys(v).length)return false;
 const times=new Set();
 for(const [key,value] of entries(v)){
  const other=+key===0&&split(peer)?peer:owned(peer,key);
  if(!/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(key)||!Number.isFinite(+key)||
   times.has(+key)||!keyframe(value,other)&&!compatible(value,other))return false;
  times.add(+key);
 }
 return true;
}
function validate(original,clip,path){
 if(!obj(clip)||clip.bones!==undefined&&!obj(clip.bones))invalid(path);
 for(const k of union(original,clip)){
  const a=owned(original,k),b=owned(clip,k);
  if(compatible(a,b)||k==='bones')continue;
  if(k==='animation_length'&&Number.isFinite(b)&&b>0&&(a===undefined||Number.isFinite(a)))continue;
  if(k==='loop'&&typeof b==='boolean'&&(a===undefined||typeof a==='boolean'))continue;
  protectedTrack(path+' / '+k);
 }
 for(const name of union(original?.bones,clip.bones)){
  const a=owned(original?.bones,name),b=owned(clip.bones,name);
  if(compatible(a,b))continue;
  if(!name||a!==undefined&&!obj(a)||b!==undefined&&!obj(b))invalid(path);
  for(const key of union(a,b)){
   const old=owned(a,key),next=owned(b,key);
   if(compatible(old,next))continue;
   if(key==='rotation'&&(Object.hasOwn(a||{},'relative_to')||Object.hasOwn(b||{},'relative_to')))protectedTrack(path+' / '+name+' / relative_to');
   if(!['position','rotation','scale'].includes(key)||!track(old,next)||!track(next,old))protectedTrack(path+' / '+name+' / '+key);
  }
 }
}

// Work against one parsed tree and apply non-overlapping replacements once.
// In particular, a one-axis change does not touch its vector's other values,
// comments, indentation, fractional time spelling, or any other animation.
function edit(raw,ast,id,next,path,log){
 const changes=[],keys=['animations',id],original=owned(ast.doc.animations,id);
 const span=parts=>ast.spans.get(JSON.stringify(parts));
 const pretty=raw.includes('\n'),line=raw.includes('\r\n')?'\r\n':'\n',unit=pretty?/\n([ \t]+)"/.exec(raw)?.[1]||'  ':'';
 const format=(value,indent)=>JSON.stringify(value,null,unit).replaceAll('\n',()=>line+indent);
 const edit=(start,end,text)=>changes.push({start,end,text});
 const summary=v=>JSON.stringify(v)?.slice(0,360)??'—';
 function note(keys,before,after){
  if(log&&log.length<100)log.push([keys.join(' / '),summary(before),summary(after)]);
 }
 function replace(parts,a,b){
  if(compatible(a,b))return;
  const loc=span(parts);
  if(!loc)conflict(path);
  if(Array.isArray(a)&&Array.isArray(b)&&a.length===b.length){
   a.forEach((v,i)=>replace(parts.concat(i),v,b[i]));return;
  }
  const parent=pretty?/^[ \t]*/.exec(raw.slice(raw.lastIndexOf('\n',loc.start)+1,loc.start))[0]:'';
  if(obj(a)&&obj(b)){
   const additions=Object.keys(b).filter(k=>!Object.hasOwn(a,k));
   const removals=Object.keys(a).filter(k=>!Object.hasOwn(b,k));
   for(const [k,v] of entries(a))if(Object.hasOwn(b,k))replace(parts.concat(k),v,b[k]);
   // Comments may sit immediately before a name or on either side of
   // a comma. Remove syntax only, even for disjoint batches of keys.
   if(removals.length){
    const members=Object.keys(a).map(k=>({k,...span(parts.concat(k))})).sort((u,v)=>u.start-v.start);
    let left=loc.start+1,alive=false;
    const skip=(from,until)=>{
     let at=from;
     while(at<until){
      if(/\s/.test(raw[at])){at++;continue}
      if(raw[at]!=='/')break;
      const comment=ast.comments.find(([i])=>i===at);
      if(!comment)conflict(path);
      at=comment[1];
     }
     return at;
    };
    for(const [i,{k,start,end}] of members.entries()){
     const comma=skip(left,start),name=i?skip(comma+1,start):comma;
     if(i&&raw[comma]!==',')conflict(path);
     if(!Object.hasOwn(b,k)){
      if(i)edit(comma,comma+1,'');
      const quoted=JSON.stringify(k),colon=skip(name+quoted.length,start);
      if(!raw.startsWith(quoted,name)||raw[colon]!==':'||ast.comments.some(([x])=>x>=start&&x<end))protectedTrack(path);
      edit(name,name+quoted.length,'');edit(colon,colon+1,'');edit(start,end,'');
      note(parts.concat(k),a[k],undefined);
     }else{
      if(!alive&&i)edit(comma,comma+1,'');
      alive=true;
     }
     left=end;
    }
    const trailing=skip(left,loc.end-1);
    if(!alive&&raw[trailing]===',')edit(trailing,trailing+1,'');
   }
   if(additions.length){
    const indent=parent+unit,space=pretty?line+indent:' ';
    const additionsText=additions.map(k=>{
     note(parts.concat(k),undefined,b[k]);
     return JSON.stringify(k)+': '+format(b[k],indent);
    }).join(','+space);
    const tail=Object.keys(a).length>removals.length?',':pretty?line+parent:'';
    edit(loc.start+1,loc.start+1,space+additionsText+tail);
   }
   return;
  }
  if(ast.comments.some(([x])=>x>=loc.start&&x<loc.end))protectedTrack(path);
  edit(loc.start,loc.end,format(b,parent));note(parts,a,b);
 }
 replace(keys,original,next);
 if(!changes.length)return raw;
 const chunks=[];let pos=0;
 for(const {start,end,text} of changes.sort((a,b)=>a.start-b.start||a.end-b.end)){
  if(start<pos)conflict(path);
  chunks.push(raw.slice(pos,start),text);pos=end;
 }
 chunks.push(raw.slice(pos));return chunks.join('');
}

// Inspect only bindings introduced by this actor's final proposal. A reused
// clip on another actor or in two states of one controller is legitimate.
// Never evaluate Molang. A conditional external path may need review in code.
export const motions=[
 ['idle','Idle','Reposo'],['walk','Walk','Caminar'],['run','Run','Correr'],
 ['attack','Attack','Atacar'],['hurt','Hurt','Herido'],['death','Death','Muerte'],
 ['fly','Fly','Volar'],['swim','Swim','Nadar'],['sit','Sit','Sentarse'],
 ['custom','Custom overlay','Animación superpuesta']
];
const routes=list=>Array.isArray(list)?list.flatMap(v=>typeof v==='string'?[[v,true]]:entries(v)):[];
const predicate=test=>typeof test==='string'&&/^(?:q|query)\.\w+$/i.test(test.trim())?
 test.trim().toLowerCase().replace(/^q\./,'query.'):test;
const live='query.is_alive';
const controllerID=v=>typeof v==='string'&&v.startsWith('controller.animation.');
const unverified=['This action has no single verified trigger. Save without assigning and review the client controller in code.',
 'Esta acción no tiene un único activador verificado. Guarda sin asignar y revisa el controlador cliente en código.'];
function duplicate(alias){
 return {level:'error',alias,message:[
  'This clip could play twice. Choose another clip or save without assigning.',
  'Si la superpones, puede reproducirse dos veces. Elige otra animación o guarda sin asignar.'
 ]};
}
// A bounded Boolean subset only. Each clause lists query literals sufficient
// to activate the route. Anything else (including function calls and script
// statements) stays unknown. Never run or rewrite the project's expressions.
function conjunction(left,right){
 if(!left||!right||left.length*right.length>32)return;
 const out=[];
 for(const a of left)for(const b of right){
  const both=[...new Set([...a,...b])];
  if(!both.some(x=>x[0]==='!'&&both.includes(x.slice(1))))out.push(both);
 }
 return out;
}
function clauses(test){
 if(test===true||test===1)return [[]];
 if(typeof test!=='string'||test.length>1024)return;
 const tokens=test.match(/(?:query|q)\.is_\w+|&&|\|\||[^\s]/gi);
 if(!tokens||tokens.length>96)return;
 let pos=0;
 const take=t=>tokens[pos]===t&&++pos;
 function atom(){
  let negate=false;
  while(take('!'))negate=!negate;
  let result;
  if(take('(')){
   result=expression();
   if(!take(')'))return;
  }else{
   const token=tokens[pos++];
   if(!/^(?:query|q)\.is_\w+$/i.test(token))return;
   result={literal:predicate(token)};
  }
  return result&&negate?{not:result}:result;
 }
 function chain(op,read){
  let left=read();
  while(left&&take(op)){
   const right=read();
   if(!right)return;
   left={left,right,op};
  }
  return left;
 }
 function expression(){return chain('||',()=>chain('&&',atom))}
 function expand(node,negate=false){
  if(node.literal)return [[(negate?'!':'')+node.literal]];
  if(node.not)return expand(node.not,!negate);
  const a=expand(node.left,negate),b=expand(node.right,negate);
  if((node.op==='&&')!==negate)return conjunction(a,b);
  if(a&&b&&a.length+b.length<=32)return a.concat(b);
 }
 const tree=expression();
 if(tree&&pos===tokens.length)return expand(tree);
}
function relationship(a,b){
 if(a.group&&a.group===b.group&&a.state!==b.state)return 'exclusive';
 if(!a.terms||!b.terms){
  // Preserve the exact same driver check also for opaque expressions.
  if(a.gate===b.gate&&(a.test===b.test||a.test===true||b.test===true))return 'overlap';
  return 'unknown';
 }
 let result='exclusive';
 for(const left of a.terms)for(const right of b.terms){
  if(left.some(x=>right.includes(x[0]==='!'?x.slice(1):'!'+x)))continue;
  // A common sufficient clause proves overlap without guessing whether
  // unrelated queries can be true together in the engine.
  if(left.every(x=>right.includes(x))||right.every(x=>left.includes(x)))return 'overlap';
  result='unknown';
 }
 return result;
}
export function actionIssue(c,m,slot,id){
 const actor=owner(m),matches=(c?.clients||[]).filter(row=>row.id===actor);
 const d=matches[0]?.doc['minecraft:client_entity']?.description;
 const aliases={...d?.animations},initial={...aliases};
 const proposed={...m.animationSlots,...(slot?{[slot]:id}:{})};
 const changed=new Set();
 for(const [key] of motions){
  const v=proposed[key];
  if(!v){delete aliases[key];continue}
  aliases[key]=preset(v)?'animation.'+actor.replace(':','.')+'.'+key:v;
  if(initial[key]!==aliases[key])changed.add(key);
 }
 if(!changed.size)return;
 const blocked={level:'error',message:unverified};
 if(matches.length>1)return blocked;
 // Only reachable aliases of this client count. Inspect legacy drivers as
 // well as scripts.animate. Keep the identity of each controller invocation.
 const byId=new Map(),used=new Map(),unresolved=new Set();
 const motion='controller.animation.'+actor.replace(':','.')+'.bridge_motion';
 let uncertain=false,invalid=false,group=0,motionGroup;
 const record=(alias,test,g,state,gate=true)=>{
  const clip=owned(aliases,alias);
  if(!clip||controllerID(clip)||[test,gate].some(v=>v===false||v===0||v==='0'))return;
  if(!used.has(alias))used.set(alias,[]);
  const terms=gate===true?clauses(test):conjunction(clauses(gate),clauses(test));
  used.get(alias).push({alias,test:predicate(test),gate,terms,group:g,state});
 };
 const queue=[];
 for(const [alias,test] of routes(d?.scripts?.animate)){
  const value=owned(aliases,alias);
  if(controllerID(value))queue.push([value,test]);
  else record(alias,test);
 }
 for(const [,value] of routes(d?.animation_controllers))if(controllerID(value))queue.push([value,true]);
 if(queue.length)for(const [file,doc] of c.docs){
  if(!file.startsWith('RP/animation_controllers/'))continue;
  for(const [key,controller] of entries(doc.animation_controllers)){
   if(byId.has(key))unresolved.add(key);
   byId.set(key,controller);
  }
 }
 for(const [name,condition] of queue){
  const controller=byId.get(name);
  if(unresolved.has(name)||!obj(controller?.states)){uncertain=true;continue}
  group++;
  if(name===motion)motionGroup=group;
  for(const [state,def] of entries(controller.states)){
   for(const [alias,test] of routes(def?.animations)){
    if(controllerID(owned(aliases,alias))){uncertain=true;continue}
    if(alias==='attack'&&changed.has(alias)&&test===true&&state===(controller.initial_state??'default'))invalid=true;
    const generated=name===motion&&state===alias&&test===true&&condition===true;
    record(alias,generated?(state==='death'?'!'+live:live):test,group,state,condition);
   }
  }
 }
 // A new slot is emitted by the resource generator on the next save. The
 // legacy walk driver is migrated into bridge_motion on a shape change.
 if(!motionGroup)motionGroup=++group;
 if(!initial.bridge_motion&&initial.walk&&aliases.walk&&[...changed].some(key=>!initial[key])&&
    used.get('walk')?.length===1&&used.get('walk')[0].test==='query.is_moving'){
  used.delete('walk');record('walk',live,motionGroup,'walk');
 }
 for(const key of changed){
  if(controllerID(initial[key])||controllerID(aliases[key]))return blocked;
  if(!initial[key]){
   if(key==='custom')record(key,live);
   else record(key,key==='death'?'!'+live:live,motionGroup,key);
  }
  const drivers=used.get(key)||[];
  if(!drivers.length&&!uncertain)return blocked;
  if(key==='attack'&&drivers.some(driver=>!driver.group&&!/(?:attack_time|is_delayed_attacking|is_attacking)\b/.test(driver.test)))invalid=true;
  for(const [i,driver] of drivers.entries()){
   if(drivers.slice(0,i).some(peer=>relationship(driver,peer)!=='exclusive'))invalid=true;
  }
 }
 if(invalid)return blocked;
 for(const key of changed)for(const driver of used.get(key)||[]){
  for(const [other,paths] of used){
   if(other===key||aliases[other]!==aliases[key])continue;
   for(const path of paths){
    const relation=relationship(driver,path);
    if(relation==='exclusive')continue;
    if(relation==='overlap')return duplicate(other);
    uncertain=true;
   }
  }
 }
 if(uncertain)return {level:'warning',message:unverified};
}
export function checkAction(c,m,slot,id){
 const issue=actionIssue(c,m,slot,id);
 if(issue?.level==='error'){
  const message=SBEntities.text(...issue.message);
  const title=motions.find(([key])=>key===issue.alias);
  const text=issue.alias?(SBEntities.text('Already used by','Ya se usa en')+' '+(title?SBEntities.text(...title.slice(1)):issue.alias)+'. '+message):message;
  throw Object.assign(Error(text),{entity:true,assignment:true});
 }
 return issue;
}

export function propose(c,m,{source='',id,path,clip,slot,confirmShared=false,recovery},original){
 const same=source===id&&!!id,impact=clipImpact(c,m,source);
 let saved;
 if(recovery!==undefined){
  if(!source||same||impact.preset||typeof recovery!=='string'||new TextEncoder().encode(recovery).length>F.limit.one)conflict(path);
  saved=checked(recovery,path);
  original=owned(saved.doc.animations,source);
 }
 if(source&&(!obj(original)||!saved&&c.duplicates.has(source)))conflict(source);
 if(!F.valid(path)||!starts(path)||!path.startsWith('RP/animations/')||!F.valid(where(c,path)))invalid(path);
 if(same){
  if(impact.preset||path!==impact.path)invalid(id);
  if((impact.shared||impact.uncertain)&&!confirmShared&&!compatible(clip,original))
   error('This change may affect other actions. Make a copy or confirm editing the original.',
    'El cambio puede afectar a otras acciones. Haz una copia o confirma que quieres editar el original.',path);
 }else{
  if(!/^animation\.[a-z0-9_][a-z0-9_.-]*\.[a-z0-9_][a-z0-9_.-]*\.[a-z0-9_][a-z0-9_.-]*$/.test(id)||id.includes('..')||
      id.length>512||!path.endsWith('.json')||/[\x7f-\x9f\u202a-\u202e\u2066-\u2069]|%(?:2[ef]|5c|25|00)/i.test(path))invalid(id);
  const {paths,ids,dirs}=reserved(c,m);
  if(paths.has(fold(path))||dirs.has(fold(path))||ids.has(fold(id)))error('That name or file already exists. Choose another name.',
   'Ese nombre o archivo ya existe. Elige otro nombre.',path);
  for(let parent=F.parent(path);parent;parent=F.parent(parent)){
   const key=fold(parent);
   if(paths.has(key)||dirs.has(key)&&dirs.get(key)!==parent)invalid(path);
  }
 }
 if(slot)checkAction(c,m,slot,id);
 validate(original,clip,path);
 let text;
 if(source&&!impact.preset){
  const raw=recovery??pathOf(c,impact.path),ast=saved??checked(raw,impact.path);
  if(!compatible(owned(ast.doc.animations,source),original))conflict(impact.path);
  text=edit(raw,ast,source,clip,impact.path);
  if(!same){
   // Copy only the chosen animation. Preserve its original value bytes,
   // including Molang and inline JSONC comments, without duplicating IDs.
   const changed=checked(text,path),loc=changed.spans.get(JSON.stringify(['animations',source]));
   if(!loc||typeof ast.doc.format_version!=='string')invalid(path);
   const line=raw.includes('\r\n')?'\r\n':'\n';
   text=['{','  "format_version": '+JSON.stringify(ast.doc.format_version)+',','  "animations": {',
    '    '+JSON.stringify(id)+': '+text.slice(loc.start,loc.end),'  }','}',''].join(line);
  }
 }else text=JSON.stringify({format_version:'1.8.0',animations:{[id]:clip}},null,2)+'\n';
 const limit=F.limit.one;
 if(new TextEncoder().encode(text).length>limit)error('This animation exceeds the 2 MiB editing limit. Save a smaller copy in another file.',
  'La animación supera el límite de edición de 2 MiB. Guarda una copia más pequeña en otro archivo.',path);
 const doc=checked(text,path).doc;
 if(!compatible(owned(doc.animations,id),clip))invalid(path);
 return {text,doc,same,changed:text!==pathOf(c,path)};
}

// Treat a resumed draft as a proposal against its original resource set.
// The journal will also compare actual bytes at the final write boundary.
export function assertScope(c,m){
 if(m?.imports?.clipScope!==undefined&&m.imports.clipScope!==c.clipScope)conflict('RP/animations');
}
export function reviewClip(c,m,path,text,log){
 assertScope(c,m);
 const original=c.files.get(where(c,path));
 if(typeof original!=='string'||!Array.isArray(m.imports?.clipEdits?.[path]))conflict(path);
 const ast=checked(original,path),before=ast.doc.animations,doc=checked(text,path).doc,after=doc.animations;
 if(!compatible(ast.doc,{...doc,animations:before}))conflict(path);
 for(const id of union(before,after)){
  const a=owned(before,id),b=owned(after,id);
  if(compatible(a,b))continue;
  if(!obj(a)||!obj(b)||!m.imports.clipEdits[path].includes(id))conflict(path);
  validate(a,b,path);
  edit(original,ast,id,b,path,log);
 }
}

const consumer=p=>/^RP\/(?:entity|attachables|animations|animation_controllers)\/.+\.jsonc?$/i.test(p)||
 /^entity-designer\/(?:template|actor2?)-[^/]+\.json$/i.test(p);
// Store only bounded signatures in resumable drafts. Never duplicate a raw
// clip into entity metadata, template files, or localStorage.
export async function snapshotClips(c,hash,signal){
 const fs=c.pr.fileSystem,credits='library-resources';
 c.clipCredits=new Set();c.clipCreditActors=new Set();
 c.clipInputs=new Map();
 for(const [file,text] of c.files){
  const p=file.startsWith(c.rp+'/')?'RP'+file.slice(c.rp.length):file;
  if(consumer(p))c.clipInputs.set(p,text);
 }
 if(await fs.directoryExists(credits)){
  for(const h of await fs.readdir(credits,{withFileTypes:true})){
   if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
   if(h.kind!=='file'||!/^credit-[a-f0-9]{32}\.json$/.test(h.name))continue;
   const p=credits+'/'+h.name;
   if(c.clipInputs.size>=50000)conflict(p);
   const file=await h.getFile();
   if(file.size>65536){c.blocked.push(p);continue}
   try{
    const raw=F.decode(await file.arrayBuffer()),data=JSON.parse(raw);
    if(data?.format==='superior-credit/1'){
     if(starts(data.path))c.clipCredits.add(data.path);
     if(/^BP\/entities\//.test(data.path))c.clipCreditActors.add(data.identifier);
    }
    c.clipInputs.set(p,raw);
   }catch{c.blocked.push(p)}
  }
 }
 const digests=[];
 let chunk='';
 for(const p of [...c.clipInputs.keys()].sort()){
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  const text=c.clipInputs.get(p);
  chunk+=p.length+':'+p+':'+(text?.length??-1)+':'+(text??'');
  if(chunk.length>131072){digests.push(await hash(chunk));chunk=''}
 }
 c.clipScope=await hash(digests.join('')+':'+chunk);
}

// A renamed or newly created consumer may change the meaning of consent.
// Re-check that set before committing. Journal.commit separately checks
// every changed file, including open tabs and conditional rollback.
export async function verifyClips(c){
 if(!c.clipInputs)return;
 const fs=c.pr.fileSystem,unseen=new Set(c.clipInputs.keys());
 let count=0;
 async function read(dir,canonical){
  for(const h of await fs.readdir(dir,{withFileTypes:true})){
   if(++count>50000)conflict(dir);
   if(count%48===0)await new Promise(ok=>setTimeout(ok,0));
   const path=canonical+'/'+h.name;
   if(h.kind==='directory'){
    if(canonical.startsWith('RP/')&&F.valid(path))await read(dir+'/'+h.name,path);
    continue;
   }
   if(!consumer(path)&&!/^library-resources\/credit-[a-f0-9]{32}\.json$/.test(path))continue;
   if(c.blocked.includes(path)&&!c.clipInputs.has(path))continue;
   if(!unseen.delete(path))conflict(path);
   const before=c.clipInputs.get(path);
   if(before===null)continue;
   const file=await h.getFile();
   if(file.size>F.limit.one||F.decode(await file.arrayBuffer())!==before)conflict(path);
  }
 }
 for(const p of ['RP/animations','RP/entity','RP/attachables','RP/animation_controllers','entity-designer','library-resources']){
  const dir=p.startsWith('RP/')?where(c,p):p;
  if(await fs.directoryExists(dir))await read(dir,p);
 }
 if(unseen.size)conflict(unseen.values().next().value);
}
