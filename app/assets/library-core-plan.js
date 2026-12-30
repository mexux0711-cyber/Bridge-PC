// Superior Bridge · IMe and Hirxs · GPL-3.0
// Paths in a resource are always canonical, even with custom project pack roots.
// Write plans never target a pack manifest, a project config or a foreign shortcut.
import {MiB,bytes,hash,check,require,own,obj,pairs,lines,binary,namedKinds,isShared,isRecord,isScript,isLang,recordName,
 stem,noExt,langKeys,actual,rootKind,address,sections,read,allowed,docOf,limit,scan,creditPath} from './library-core-graph.js';
const F=globalThis.ScriptFiles,C=globalThis.CreationFiles;
const tickets=new WeakMap();
const bump=(s,i)=>s.slice(0,47-String(i).length)+'_'+i;
const aliases=['RP/textures/item_texture.json','RP/textures/terrain_texture.json','RP/sounds/sound_definitions.json'];
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const join=(path,base)=>F.parent(path)+'/'+base+F.base(path).slice(stem(path).length);
function newer(src,dest){
 const a=src.split('.').map(Number),b=dest.split('.').map(Number);
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]>b[i];
 return false;
}
// JSONC edits touch only typed, exact identifiers. Never rewrite variable names,
// arbitrary strings, expressions, comments, script bodies or unknown fields.
function remap(path,text,map){
 const ast=docOf(text,path),edits=[];
 const table=(kind,v)=>map.get(address(kind,v))?.value;
 const side=path.slice(0,2);
 const ref=(v,keys,isKey)=>{
  const props=keys.filter(k=>typeof k==='string'),k=props.at(-1),parent=props.at(-2);
  const is=(...list)=>props.some(s=>list.includes(s));
  if(isKey){
   if(parent==='animations')return table(side+'-animation',v);
   if(parent==='render_controllers'||k==='render_controllers')return table('RP-render_controllers',v);
   if(parent==='animation_controllers')return table(side+'-animation_controllers',v);
   if(parent==='texture_data'||parent==='sound_definitions')return table(path,v);
   if(path==='RP/blocks.json')return table('block',v);
   if(path.startsWith('RP/models/')&&v.startsWith('geometry.'))return table('model',v);
   return;
  }
  if(k==='identifier'&&parent==='description'&&props.length===3){
   const kind={'minecraft:entity':'entity','minecraft:client_entity':'entity','minecraft:item':'item','minecraft:block':'block','particle_effect':'particle','minecraft:geometry':'model'}[props[0]];
   if(kind)return table(kind,v);
  }
  if(k==='minecraft:geometry'||k==='identifier'&&parent==='minecraft:geometry'||parent==='geometry')return table('model',v);
  if(parent==='animations'||parent==='animation_controllers'||k==='animation_controllers')return table(side+'-animation',v)||table(side+'-animation_controllers',v);
  if(k==='render_controllers')return table('RP-render_controllers',v);
  if(parent==='sound_effects'||k==='sound')return table(aliases[2],v);
  if(parent==='particle_effects'||k==='particle_type')return table('particle',v);
  if(k==='texture'&&parent==='spawn_egg'||is('minecraft:icon'))return table(aliases[0],v);
  if(is('textures','texture','texture_data')&&v.startsWith('textures/'))return table('texture',v);
  if(k==='texture'&&is('minecraft:material_instances')||path==='RP/blocks.json'&&is('textures'))return table(aliases[1],v);
  if(path===aliases[2]&&is('sounds'))return table('sound',v);
  if(k==='ui_defs')return table('file','RP/'+v)?.slice(3);
  if(['table','loot_table','trade_table'].includes(k))return table('file','BP/'+v)?.slice(3);
  if(is('entity_type','spawn_entity','entity'))return table('entity',v);
  if(is('block'))return table('block',v);
  if(is('items','item','breed_items','feed_items','tame_items','repair_items','transform_to_item','result')||k==='name'&&path.startsWith('BP/loot_tables/'))return table('item',v)||table('block',v);
 };
 for(const [p,loc] of ast.spans){
  const keys=JSON.parse(p),key=keys.at(-1);
  if(typeof key==='string'){
   const value=ref(key,keys,true);
   if(value&&value!==key){
    const quoted=JSON.stringify(key),start=text.lastIndexOf(quoted,loc.start-1);
    // Exotic escaped keys or comments mimicking keys are unsafe to edit.
    require(start>=0&&/^\s*:\s*$/.test(text.slice(start+quoted.length,loc.start))&&!ast.comments.some(([a,b])=>a<=start&&start<b),'unsupported',path);
    edits.push([start,start+quoted.length,JSON.stringify(value)]);
   }
  }
  if(text[loc.start]!=='"')continue;
  const raw=JSON.parse(text.slice(loc.start,loc.end)),value=ref(raw,keys,false);
  if(value&&value!==raw)edits.push([loc.start,loc.end,JSON.stringify(value)]);
 }
 for(const [start,end,t] of edits.sort((a,b)=>b[0]-a[0]))text=text.slice(0,start)+t+text.slice(end);
 if(edits.length)docOf(text,path);
 return text;
}
function mergeJson(path,target,incoming,conflict){
 const src=docOf(incoming,path).doc;
 if(target==null)return incoming;
 const {doc,spans}=docOf(target,path),key=sections[path];
 const existing=key?doc[key]:doc,add=key?src[key]:src;
 const array=key==='ui_defs';
 if(existing===undefined&&key)return insert([],doc,[JSON.stringify(key)+': '+JSON.stringify(add,null,2)]);
 require(array?Array.isArray(existing):obj(existing),'conflict',path);
 if(array)return insert([key],existing,add.filter(p=>!existing.includes(p)).map(p=>JSON.stringify(p)));
 const rows=[];
 for(const [k,v] of pairs(add)){
  if(!key&&k==='format_version')continue;
  if(own(existing,k)){
   if(!eq(existing[k],v))conflict('conflict',path,k);
  }else rows.push(JSON.stringify(k)+': '+JSON.stringify(v,null,2));
 }
 return insert(key?[key]:[],existing,rows);
 function insert(keys,before,entries){
  if(!entries.length)return target;
  const n=spans.get(JSON.stringify(keys)).start+1,nl=target.includes('\r\n')?'\r\n':'\n';
  const indent='  '.repeat(keys.length+1);
  const body=(entries.join(',\n')+(Object.keys(before).length?',':'')).replace(/\n/g,nl+indent);
  const next=target.slice(0,n)+nl+indent+body+nl+target.slice(n);
  docOf(next,path);
  return next;
 }
}
function mergeLang(path,target,incoming,renames,conflict){
 const old=new Map(),add=[];
 const scan=(s,existing)=>{
  for(const row of lines(s)){
   const i=row.indexOf('=');
   if(i<1||row.trimStart().startsWith('#'))continue;
   const key=row.slice(0,i).trim(),value=row.slice(i+1);
   if(existing){old.set(key,value);continue}
   const mapped=renames.get(key);
   require(mapped,'unsafe',path);
   const k=mapped.key,v=mapped.name&&path.endsWith('/en_US.lang')?mapped.name:value;
   if(old.has(k)){
    if(old.get(k)!==v)conflict('conflict',path,k);
   }else{old.set(k,v);add.push(k+'='+v)}
  }
 };
 scan(target,true);scan(incoming,false);
 if(!add.length)return target;
 const nl=target.includes('\r\n')?'\r\n':'\n';
 return target+(target&&!target.endsWith('\n')?nl:'')+add.join(nl)+nl;
}
export async function prepare(ctx,m,src,options){
 const {signal,rename=true}=options;
 const key=m.root,kind=m.type,old=m.identifier,named=namedKinds.includes(kind);
 const changes=[],reuse=[],issues=[],conflicts=[],mapped=new Map(),dest=new Map(),langs=new Map(),prior=new Map(),reused=new Map();
 const ns=named?options.namespace??(ctx.namespace||m.parameters.namespace):'';
 let slug=options.slug??m.parameters.slug;
 const name=options.name??m.parameters.name;
 const conflict=(code,path,ref='')=>conflicts.push({code,path,ref});
 const issue=(code,path,ref='')=>issues.push({code,path,ref});
 require(typeof name==='string'&&name.trim()&&name.length<=80&&!/[\x00-\x1f#=]/.test(name),'identifier');
 if(named)require(C.valid(ns)&&C.valid(slug),'identifier',key);
 const scripts=[...src.entries.keys()].filter(isScript);
 for(const p of scripts)issue('script',p);
 if(m.target&&ctx.target&&newer(m.target,ctx.target))issue('version',key,m.target);
 for(const {kind,from,ref} of m.dependencies)if(!['local','shared','vanilla'].includes(kind))issue(kind,from,ref);
 for(const p of src.entries.keys())if(!ctx.roots[rootKind(p)])conflict('unsupported',p);
 function set(k,from,value){
  const id=address(k,from);
  if(mapped.has(id)&&mapped.get(id).value!==value)conflict('identifier',key,from);
  mapped.set(id,{value});
 }
 const to=(k,v)=>mapped.get(address(k,v))?.value??v;
 const taken=(k,id)=>ctx.index.has(address(k,id));
 async function existing(p){
  if(!prior.has(p))prior.set(p,ctx.entries.has(p)?await read(ctx,p):null);
  return prior.get(p);
 }
 // Reserve named resources first. The main copy receives the chosen id, and
 // related definitions originally in that namespace follow it.
 const reserved=new Set(),identical=new Map();
 const rows=Array.from(src.info).sort(([a],[b])=>a===key?-1:b===key?1:0);
 for(const [p,info] of rows){
  if(!namedKinds.includes(info.type))continue;
  const [prefix,base]=info.id.split(':');
  const pre=named&&prefix===old.split(':')[0]?ns:prefix;
  let local=p===key?slug:base;
  require(pre&&local&&/^[a-z][\w.-]*:[a-z0-9_][\w.-]*$/.test(pre+':'+local)&&pre!=='minecraft','identifier',p);
  const target=()=>pre+':'+local;
  function occupied(){
   const id=target();
   return taken(info.type,id)||reserved.has(address(info.type,id))||info.type==='entity'&&(taken('client',id)||ctx.names.has(F.key(recordName(id)))||
    C.records(ctx.pr).some(r=>r.kind==='entity'&&r.options.namespace===pre&&r.options.slug===local));
  }
  const start=local;
  if(rename){for(let i=2;occupied()&&i<10000;i++)local=bump(start,i)}
  if(occupied())conflict('identifier',p,target());
  reserved.add(address(info.type,target()));
  set(info.type,info.id,target());
  if(p===key)slug=local;
  const labels=langKeys(info.type,target());
  langKeys(info.type,info.id).forEach((k,i)=>langs.set(k,{key:labels[i],name:p===key&&i===0&&name!==m.parameters.name?name:''}));
 }
 const id=named?to(kind,old):old;
 function conventional(v){
  if(!named||old===id)return v;
  for(const prefix of ['geometry.','animation.','controller.render.','controller.animation.']){
   const before=prefix+old.replace(':','.');
   if(v===before||v.startsWith(before+'.'))return prefix+id.replace(':','.')+v.slice(before.length);
  }
  for(const sep of ['_',':','.'])if(v===old.replace(':',sep))return id.replace(':',sep);
  return v;
 }
 // Allocate alias names in shared atlases and controllers separately. Only
 // identical standalone resources are eligible for byte-for-byte reuse.
 for(const [p,info] of rows){
  for(const [k,v] of info.ids){
   if(namedKinds.includes(k)||['client','sound','texture','script','ddui','RP/blocks.json'].includes(k))continue;
   if(src.index.get(address(k,v)).length>1)conflict('identifier',p,v);
   const candidate=conventional(v);
   let next=candidate;
   const collisions=ctx.index.get(address(k,next));
   const table=sections[p];
   let same=collisions?.length===1&&next===v&&(table?
    eq(src.docs.get(p)?.[table]?.[v],ctx.docs.get(p)?.[table]?.[v]):
    F.dataEqual(src.entries.get(p),await existing(collisions[0])));
   if(same&&table){
    // A matching atlas key is not reusable if its pixel/audio file must move.
    for(const ref of m.dependencies)if(ref.from===p&&ref.path&&binary(ref.path)&&ctx.entries.has(ref.path)&&
     !F.dataEqual(src.entries.get(ref.path),await existing(ref.path))){same=false;break}
   }
   if(same&&!table)identical.set(p,collisions[0]);
   if(!same&&(collisions||reserved.has(address(k,next)))){
    if(rename&&k!=='json-ui'){
     for(let i=2;(taken(k,next)||reserved.has(address(k,next)))&&i<10000;i++)next=candidate+'_'+i;
    }
    if(taken(k,next)||reserved.has(address(k,next)))conflict('identifier',p,next);
   }
   reserved.add(address(k,next));set(k,v,next);
  }
 }
 const filenames=new Set();
 const collides=p=>filenames.has(F.key(p))||ctx.names.has(F.key(p));
 let scriptDir='';
 if(rename&&scripts.length){
  for(const p of scripts)if(collides(p)&&!F.dataEqual(src.entries.get(p),await existing(p))){
   let n=1;do{scriptDir='BP/scripts/library_'+(++n)}while(collides(scriptDir)&&n<10000);
   break;
  }
 }
 for(const [p,info] of rows){
  check(signal);
  let path=identical.get(p)||p;
  if(isRecord(p))path=recordName(to('entity',src.docs.get(p).id));
  else if(isScript(p)){
   if(scriptDir)path=scriptDir+p.slice('BP/scripts'.length);
   if(p===key&&options.slug!==undefined&&slug!==m.parameters.slug){
    require(C.valid(slug),'identifier',p);
    // A relative import of this same entry point cannot be rewritten safely.
    if(m.dependencies.some(d=>d.path===p&&isScript(d.from)))conflict('unsupported',p);
    else path=join(path,slug);
   }
  }else if(!isShared(p)){
   if(named&&stem(p)===m.parameters.slug&&slug!==m.parameters.slug)path=join(p,slug);
   else if(!named&&p===key&&options.slug&&options.slug!==m.parameters.slug){
    require(C.valid(slug),'identifier',p);path=join(p,slug);
   }
   const rekey=info.ids.some(([k,v])=>to(k==='client'?'entity':k,v)!==v);
   if(collides(path)&&(rekey||filenames.has(F.key(path))||!F.dataEqual(src.entries.get(p),await existing(path)))){
    const base=stem(path);
    if(rename)for(let i=2;collides(path)&&i<10000;i++)path=join(path,bump(base,i));
    if(collides(path))conflict('conflict',p,path);
   }
  }
  const lower=F.key(path);
  if(filenames.has(lower)||ctx.names.has(lower)&&ctx.names.get(lower)!==path)conflict('conflict',p,path);
  for(let dir=F.parent(path);dir;dir=F.parent(dir)){
   const other=ctx.names.get(F.key(dir));
   if(other&&(other!==dir||ctx.entries.has(other)))conflict('conflict',p,other);
  }
  require(allowed(path),'unsafe',path);
  filenames.add(lower);dest.set(p,path);set('file',p,path);
  if(binary(p)){
   set(info.type,noExt(p),noExt(path));set(info.type,p.slice(3),path.slice(3));
   if(taken(info.type,noExt(path))&&!ctx.entries.has(path))conflict('identifier',p,noExt(path));
  }
 }
 const after=new Map();
 let budget=0;
 for(const [p] of rows.sort(([a],[b])=>Number(isRecord(a))-Number(isRecord(b)))){
  check(signal);
  const path=dest.get(p);
  if(!ctx.roots[rootKind(path)])continue;
  const file=actual(ctx,path);
  const before=await existing(path),raw=src.entries.get(p);
  let data=raw;
  if(isLang(p))data=bytes(mergeLang(p,before?F.decode(before):'',src.text.get(p),langs,conflict));
  else if(isRecord(p)){
   const r=src.docs.get(p),fields={...r.fields};
   for(const k of ['followType','temptItem','tameItem','feedItem','breedItem','interactItem'])if(typeof fields[k]==='string')fields[k]=to(k==='followType'?'entity':'item',fields[k]);
   if(!after.has(r.path)){conflict('unsupported',p,r.path);continue}
   data=bytes(JSON.stringify({...r,fields,id:to('entity',r.id),path:dest.get(r.path),hash:await hash(after.get(r.path))},null,2)+'\n');
  }else if(src.docs.has(p)){
   const text=remap(p,src.text.get(p),mapped);
   data=bytes(isShared(p)?mergeJson(p,before?F.decode(before):null,text,conflict):text);
  }
  after.set(p,data);
  if(F.dataEqual(data,before)){reuse.push(file);reused.set(file,before);continue}
  if(before&&!isShared(path))conflict('conflict',file);
  if(data.length>(binary(path)?limit.binary:limit.one))conflict('limit',file);
  budget+=data.length+(before?.length||0);
  changes.push({path:file,before,after:data});
 }
 let card;
 if(kind==='entity'&&changes.length){
  if(C.records(ctx.pr).length>=100)issue('limit',key,'100');
  else card={designer:1,name,slug,namespace:ns,path:dest.get(key)};
 }
 const identifier=named?id:binary(key)?noExt(dest.get(key)):isScript(key)?dest.get(key).slice(3):to(src.info.get(key).ids[0][0],old);
 if(changes.some(c=>c.path===actual(ctx,dest.get(key)))&&(m.author||m.credits||m.license)){
  const path=await creditPath(dest.get(key));
  if(ctx.credits.has(path))conflict('conflict',path);
  else{
   const value={format:'superior-credit/1',path:dest.get(key),identifier,original:m.id,version:m.version,
    author:m.author,license:m.license,credits:m.credits};
   const after=bytes(JSON.stringify(value,null,2)+'\n');
   changes.push({path,before:null,after});budget+=after.length;
  }
 }
 if(budget>32*MiB)conflict('limit',key);
 const result={changes,reuse,issues,conflicts,id:identifier,parameters:{namespace:ns,slug,name}};
 if(!conflicts.length){
  // A rendering component can hold a plan while the user edits parameters.
  // Bind the confirmation to these exact bytes; never accept a user-made plan.
  const signature=await digest(changes);
  tickets.set(result,{ctx,signature,reused,card,scripts:scripts.length,budget,reserved});
 }
 return result;
}
async function digest(changes){
 const index=[];
 for(const change of changes){
  require(change.after instanceof Uint8Array&&(!change.before||change.before instanceof Uint8Array),'changed');
  index.push([change.path,change.before?await hash(change.before):null,await hash(change.after)]);
 }
 return JSON.stringify(index);
}
export const history=pr=>globalThis.LibraryJournal.history(pr);
export const undo=pr=>globalThis.LibraryJournal.undo(pr);
export async function apply(ctx,result,{signal,progress,allowScripts=false}={}){
 check(signal);
 const ticket=tickets.get(result);
 require(ticket?.ctx===ctx&&!result.conflicts.length,'conflict');
 require(!ticket.scripts||allowScripts===true,'script');
 const {pr,roots,dirs}=ctx,changes=result.changes.map(({path,before,after})=>({path,before:before?.slice()??null,after:after.slice()}));
 require(await digest(changes)===ticket.signature,'changed');
 for(const key of ['BP','RP'])require(C.root(pr,key)===roots[key],'changed');
 // A second editor may add the same identifier under a completely different
 // filename while a preview is open. Per-file journal guards cannot see that.
 if(ticket.reserved.size){
  const current=await scan(pr,{signal});
  for(const id of ticket.reserved)require(eq(current.index.get(id),ctx.index.get(id)),'changed',id);
 }
 for(const [path,before] of ticket.reused){
  check(signal);
  require(F.dataEqual(await LibraryJournal.current(pr,path),before),'changed',path);
 }
 const free=await globalThis.navigator?.storage?.estimate?.().catch(()=>null);
 require(!free?.quota||free.quota-free.usage>=ticket.budget*2+MiB,'space');
 const files=new Map(changes.map(c=>[c.path,c.before]));
 const rows=changes.map(c=>({path:c.path,text:c.after}));
 const allowed=changes.filter(c=>c.before).map(c=>c.path);
 return LibraryJournal.commit(pr,{roots:Object.values(roots).filter(Boolean),dirs,files},rows,allowed,{signal,progress,card:ticket.card});
}
