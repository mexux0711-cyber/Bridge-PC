// Superior Bridge · IMe and Hirxs · GPL-3.0
// Only inert UTF-8/JSONC and pack-relative names cross the graph boundary.
// Keep project, pack and compiler configuration outside transferable data.
import {parse} from './quality-core.js';
import {legacyRecord,graphRecord,visitRefs,version2,api,scriptGraph} from './library-ai.js';
const F=globalThis.ScriptFiles;
export const MiB=1024*1024;
export const limit={count:256,total:24*MiB,wire:34*MiB,one:2*MiB,binary:8*MiB};
export const binary=p=>/\.(png|jpg|jpeg|tga|ogg|wav|mp3)$/i.test(p);
export const bytes=x=>typeof x==='string'?new TextEncoder().encode(x):x;
export const hash=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(raw))),x=>x.toString(16).padStart(2,'0')).join('');
export const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
export function check(signal){if(signal?.aborted)throw new DOMException('Cancelled','AbortError')}
export function require(ok,code='invalid',path=''){if(!ok)F.fail(code,path)}
export const own=(obj,key)=>obj!=null&&Object.hasOwn(obj,key);
export const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
export const list=v=>Array.isArray(v)?v:[];
export const pairs=v=>obj(v)?Object.entries(v):[];
export const lines=v=>v.replace(/^\uFEFF/,'').split(/\r?\n/);
export const namedKinds=['entity','item','block','particle'];
export const isScript=p=>/^BP\/scripts\/.+\.[jt]s$/i.test(p);
export const isRecord=p=>/^entity-designer\/actor2?-[\w.-]+\.json$/.test(p);
export const isLang=p=>/^(BP|RP)\/texts\/[\w-]+\.lang$/.test(p);
export const recordName=(id,v2=false)=>v2?graphRecord(id):legacyRecord(id);
// Local attribution is outside both packs and not an allowed archive path.
export const creditPath=async path=>'library-resources/credit-'+(await hash(path)).slice(0,32)+'.json';
export const sections={
 'RP/textures/item_texture.json':'texture_data','RP/textures/terrain_texture.json':'texture_data',
 'RP/sounds/sound_definitions.json':'sound_definitions','RP/blocks.json':'','RP/ui/_ui_defs.json':'ui_defs'
};
export const isShared=p=>own(sections,p)||isLang(p);
export const stem=p=>F.base(p).replace(/(?:\.(?:geo|entity|animation|animation_controllers|render_controllers|particle))?\.\w+$/i,'');
export const noExt=p=>p.slice(3).replace(/\.[a-z0-9]+$/i,'');
export const address=(type,id)=>type+'|'+F.key(id);
export const modelRows=d=>list(d?.['minecraft:geometry']);
export const rootKind=path=>path.startsWith('BP/')?'BP':path.startsWith('RP/')?'RP':'entity-designer';
export const actual=(ctx,path)=>ctx.roots[rootKind(path)]+path.slice(rootKind(path).length);
const image=/^RP\/textures\/.+\.(png|jpg|jpeg|tga)$/i;
const audio=/^RP\/sounds\/.+\.(ogg|wav|mp3)$/i;
const jsonPack=/^(?:BP\/(?:entities|items|blocks|animations|animation_controllers|loot_tables|trading|spawn_rules|recipes)|RP\/(?:models|entity|animations|animation_controllers|render_controllers|particles|ui|attachables))\/.+\.jsonc?$/i;
export function allowed(path){
 if(!F.valid(path)||!/^(?:BP|RP|entity-designer)\//.test(path)||new TextEncoder().encode(path).length>768||
   /[\x7f-\x9f\u202a-\u202e\u2066-\u2069]|%(?:2[ef]|5c|25|00)/i.test(path))return false;
 if(path.split('/').some(s=>s.normalize('NFKC').split(/[\\/]/).length!==1||s.normalize('NFKC')==='..'||/^(?:node_modules|builds|dist|history|drafts|secrets?|cache|private|extensions|backup|credentials|permissions|settings|config|manifest|package(?:-lock)?|deno|tsconfig|(?:com|lpt)[¹²³])(?:\.|$)/i.test(s)))return false;
 return isShared(path)||image.test(path)||audio.test(path)||jsonPack.test(path)||isScript(path)&&!/^BP\/scripts\/molang\//i.test(path)||isRecord(path);
}
export function docOf(text,path){
 let ast;
 try{ast=parse(text)}catch{F.fail('invalid',path)}
 require(!ast.errors.length&&obj(ast.doc),'invalid',path);
 return ast;
}
export function inspect(path,doc,text=''){
 const ids=[];
 let type='',id='';
 function add(k,value){
  if(typeof value==='string'&&value.length&&value.length<=512)ids.push([k,value]);
 }
 if(image.test(path)){type='texture';add(type,noExt(path))}
 else if(audio.test(path)){type='sound';add(type,noExt(path))}
 else if(isScript(path)){
  type=/\b(?:CustomForm|MessageBox|Observable)\b/.test(text)&&text.includes('@minecraft/server-ui')?'ddui':'script';
  add(type,path.slice(3));
 }else if(/^BP\/(items|entities|blocks)\//i.test(path)){
  type=path.startsWith('BP/entities/')?'entity':path.startsWith('BP/items/')?'item':'block';
  add(type,doc?.['minecraft:'+type]?.description?.identifier);
 }else if(path.startsWith('RP/entity/'))add('client',doc?.['minecraft:client_entity']?.description?.identifier);
 else if(path.startsWith('RP/particles/')){type='particle';add(type,doc?.particle_effect?.description?.identifier)}
 else if(path.startsWith('RP/models/')){
  type='model';
  for(const row of modelRows(doc))add(type,row?.description?.identifier);
  for(const k of Object.keys(doc||{}))if(k.startsWith('geometry.'))add(type,k);
 }else if(path.startsWith('RP/ui/')&&!isShared(path)&&!F.base(path).startsWith('_')){
  type='json-ui';add(type,doc?.namespace||stem(path));
 }else if(/^(RP|BP)\/animations\//.test(path)){
  type='animation';for(const k of Object.keys(doc?.animations||{}))add(path.slice(0,2)+'-animation',k);
 }else if(/^(RP|BP)\/(?:animation_controllers|render_controllers)\//.test(path)){
  for(const key of ['animation_controllers','render_controllers'])for(const k of Object.keys(doc?.[key]||{}))add(path.slice(0,2)+'-'+key,k);
 }else if(own(sections,path)){
  const key=sections[path];
  if(key!=='ui_defs')for(const k of Object.keys((key?doc?.[key]:doc)||{})){
   if(k!=='format_version')add(path,k);
  }
 }
 if(ids.length)id=ids[0][1];
 return {type,id,ids};
}
export function register(ctx,path,raw){
 const text=raw&&!binary(path)?F.decode(raw):'';
 const doc=path.endsWith('.json')||path.endsWith('.jsonc')?docOf(text,path).doc:null;
 const info=inspect(path,doc,text);
 for(const [kind,id] of info.ids){
  const key=address(kind,id);
  if(!ctx.index.has(key))ctx.index.set(key,[]);
  ctx.index.get(key).push(path);
 }
 ctx.info.set(path,info);
 if(doc)ctx.docs.set(path,doc);
 if(text)ctx.text.set(path,text);
}
export async function read(ctx,path){
 require(ctx.entries.has(path)&&allowed(path),'missing',path);
 const entry=ctx.entries.get(path);
 if(entry instanceof Uint8Array)return entry;
 const file=await entry.getFile();
 require(file.size>0&&file.size<=(binary(path)?limit.binary:limit.one),'limit',path);
 const data=new Uint8Array(await file.arrayBuffer());
 require(data.length===file.size,'corrupt',path);
 if(ctx.text.has(path))require(F.dataEqual(data,bytes(ctx.text.get(path))),'changed',path);
 return data;
}
export function blank(){
 return {entries:new Map(),dirs:new Set(),index:new Map(),names:new Map(),docs:new Map(),text:new Map(),info:new Map(),items:[],blocked:[]};
}
export async function scan(pr,{signal,progress=()=>{}}={}){
 const config=pr.config.get(),roots={BP:CreationFiles.root(pr,'BP'),RP:CreationFiles.root(pr,'RP'),'entity-designer':'entity-designer',credits:'library-resources'};
 const ctx={...blank(),pr,roots,credits:new Map(),target:config.targetVersion||'',namespace:config.namespace||'',origin:pr.displayName||pr.name||''};
 const fs=pr.fileSystem;
 let count=0,size=0;
 const available=Object.values(roots).filter(Boolean);
 require(roots.BP||roots.RP,'missing');
 for(const r of available)require(F.valid(r)&&available.every(v=>r===v||!F.key(r).startsWith(F.key(v)+'/')),'unsafe',r);
 require(new Set(available.map(F.key)).size===available.length,'conflict');
 async function walk(dir,relative){
  check(signal);
  ctx.dirs.add(dir);
  for(const h of await fs.readdir(dir,{withFileTypes:true})){
   check(signal);
   require(++count<=50000,'limit');
   if(count%64===0){progress(count,0);await pause()}
   const p=relative+'/'+h.name,full=dir+'/'+h.name;
   if(!F.valid(p)||!F.valid(full)||h.name.includes('/'))continue;
   const lower=F.key(p);
   if(ctx.names.has(lower))F.fail('conflict',p);
   ctx.names.set(lower,p);
   if(h.kind==='directory'){
    if(relative==='entity-designer'||/^(?:extensions|node_modules|builds|cache|drafts|history|backup|secrets?|private)$/i.test(h.name))continue;
    await walk(full,p);
   }else if(h.kind==='file'&&allowed(p)){
    ctx.entries.set(p,h);
    let raw;
    if(!binary(p)){
     const f=await h.getFile();
     if(f.size>limit.one||size+f.size>32*MiB){ctx.blocked.push(p);continue}
     size+=f.size;
     raw=new Uint8Array(await f.arrayBuffer());
    }
    try{register(ctx,p,raw)}catch{ctx.blocked.push(p);continue}
   }
  }
 }
 for(const [k,r] of Object.entries(roots))if(r&&k!=='credits'&&(k!=='entity-designer'||await fs.directoryExists(r)))await walk(r,k);
 if(await fs.directoryExists(roots.credits)){
  ctx.dirs.add(roots.credits);
  for(const h of await fs.readdir(roots.credits,{withFileTypes:true})){
   check(signal);
   if(h.kind==='file'&&/^credit-[a-f0-9]{32}\.json$/.test(h.name))ctx.credits.set(roots.credits+'/'+h.name,h);
  }
 }
 for(const [path,{type,id}] of ctx.info){
  if(!type||!id)continue;
  const doc=ctx.docs.get(path),name=display(ctx,type,id)||stem(path);
  ctx.items.push({path,type,id,identifier:id,name,origin:ctx.origin,target:ctx.target,
   version:typeof doc?.format_version==='string'?doc.format_version:ctx.target});
 }
 progress(count,count);
 return ctx;
}
function display(ctx,type,id){
 if(!namedKinds.includes(type))return '';
 const k=(type==='block'?'tile':type)+'.'+id+'.name=';
 for(const path of ['RP/texts/en_US.lang','BP/texts/en_US.lang']){
  const line=ctx.text.get(path)?.split(/\r?\n/).find(s=>s.trimStart().startsWith(k));
  if(line)return line.slice(line.indexOf('=')+1).split('##')[0].trim();
 }
 return '';
}

const atlasItem='RP/textures/item_texture.json',atlasBlock='RP/textures/terrain_texture.json',sounds='RP/sounds/sound_definitions.json';
const idPattern=/^[a-z0-9_.-]+:[a-z0-9_.-]+$/i;
function relative(path,name){
 const parts=path.split('/');parts.pop();
 for(const k of name.split('/')){
  if(k==='.')continue;
  if(k==='..'){if(parts.length<=2)return '';parts.pop()}
  else parts.push(k);
 }
 return parts.join('/');
}
export function langKeys(type,id){
 if(type==='entity')return ['entity.'+id+'.name','item.spawn_egg.entity.'+id+'.name'];
 if(type==='block')return ['tile.'+id+'.name','tile.'+id];
 if(type==='item')return ['item.'+id+'.name','item.'+id];
 return [];
}
// Split a reference supplier from the graph walker to reuse the same logic
// when inspecting a package received from a third party.
function outgoing(ctx,path,filter,send,root){
 const {id,type}=ctx.info.get(path)||{},doc=ctx.docs.get(path),text=ctx.text.get(path);
 const side=path.slice(0,2);
 const link=(kind,value,missing='missing')=>{
  if(typeof value!=='string'||!value)return;
  const matches=ctx.index.get(address(kind,value))||[];
  if(matches.length===1)send('local',value,matches[0],value);
  else send(matches.length?'dynamic':value.startsWith('minecraft:')?'vanilla':missing,value);
 };
 const file=(p,ref=p,missing='missing')=>ctx.entries.has(p)?send('local',ref,p):send(missing,ref);
 const texture=v=>{
  if(typeof v!=='string')return;
  const key=v.replace(/\.(?:png|tga|jpg|jpeg)$/i,'');
  if(!key.startsWith('textures/'))return;
  link('texture',key,/^textures\/(?:blocks|items|ui|environment|entity\/(?:alex|steve))\//.test(key)?'external':'missing');
 };
 if(isScript(path)){
  for(const ref of globalThis.ScriptDetect?.refs(text)||[]){
   const name=ref.specifier;
   if(!name.startsWith('.')){send('external',name);continue}
   const p=relative(path,name);
   const v=p&&[p,p+'.js',p+'.ts',p.replace(/\.js$/,'.ts'),p+'/index.js',p+'/index.ts'].find(v=>ctx.entries.has(v));
   if(v)send('local',name,v);else send('missing',name);
  }
  if(/\b(?:import|require)\s*\(\s*[^"'\s]/.test(text))send('dynamic','import()');
  for(const [,v] of text.matchAll(/['"](textures\/[\w./-]+)['"]/g))texture(v);
  return;
 }
 if(namedKinds.includes(type)){
  for(const [p,src] of ctx.text)if(isLang(p)){
   for(const key of langKeys(type,id))if(lines(src).some(s=>s.trimStart().startsWith(key+'=')))send('local',key,p,key);
  }
 }
 if(type==='entity'){
  link('client',id);
  // An old a_b:c sidecar and an old a:b_c sidecar share a filename. Compare
  // the owner and prefer the new unambiguous key whenever it exists.
  const v2=graphRecord(id),v1=legacyRecord(id);
  if(ctx.entries.has(v2)){
   require(ctx.info.has(v2)&&ctx.docs.get(v2)?.id===id,'behavior',v2);
   send('local',id,v2);
  }else if(ctx.docs.get(v1)?.id===id)send('local',id,v1);
 }
 if(isRecord(path)&&version2(doc)){
  if(scriptGraph(doc))send('external',api);
  visitRefs(doc.ai,(kind,value)=>{
   const missing=kind===sounds?(value==='random.orb'?'vanilla':'external'):'missing';
   // An item and an entity can both be called e.g. example:coin. Keep
   // separate dependency rows even when neither definition is installed.
   const matches=ctx.index.get(address(kind,value))||[];
   if(matches.length===1)send('local',value,matches[0],value,kind);
   else send(matches.length?'dynamic':value.startsWith('minecraft:')?'vanilla':missing,value,null,null,kind);
  });
 }
 if(type==='sound'&&root===path){
  for(const [event,def] of pairs(ctx.docs.get(sounds)?.sound_definitions)){
   if(list(def?.sounds).some(v=>(typeof v==='string'?v:v?.name)?.replace?.(/\.(ogg|wav|mp3)$/i,'')===id))link(sounds,event);
  }
 }
 if(type==='block'&&own(ctx.docs.get('RP/blocks.json'),id))link('RP/blocks.json',id);
 if(type==='json-ui'){
  const defs='RP/ui/_ui_defs.json';
  if(list(ctx.docs.get(defs)?.ui_defs).includes(path.slice(3)))send('local',path.slice(3),defs,path.slice(3));
  else send('optional',defs);
 }
 if(isLang(path)||!doc||isRecord(path))return;
 const key=sections[path];
 if(key==='ui_defs')return;
 if(key==='texture_data'||key==='sound_definitions'){
  for(const name of filter||[]){
   const row=doc[key]?.[name];
   const texts=key==='texture_data'?row?.textures:row?.sounds;
   for(const v of Array.isArray(texts)?texts:[texts]){
    if(key==='texture_data')texture(typeof v==='string'?v:v?.path);
    else{
     const src=typeof v==='string'?v:v?.name;
     if(src)link('sound',src.replace(/\.(ogg|wav|mp3)$/i,''),'external');
    }
   }
  }
  return;
 }
 function descend(v,keys){
  const prop=keys.at(-1),parent=keys.at(-2);
  if(Array.isArray(v)){for(const child of v)descend(child,keys);return}
  if(obj(v)){
   for(const [k,val] of pairs(v)){
    if(prop==='render_controllers')link('RP-render_controllers',k);
    if(type==='json-ui'&&k.includes('@'))ui(k.split('@')[1]);
    descend(val,[...keys,k]);
   }
   return;
  }
  if(typeof v!=='string'||v.length>1024)return;
  if(prop==='identifier'&&parent==='description')return;
  if(prop==='minecraft:geometry'||prop==='identifier'&&parent==='minecraft:geometry'||parent==='geometry'){
   if(v!=='minecraft:geometry.full_block')link('model',v);
  }else if(parent==='animations'||parent==='animation_controllers'||prop==='animation_controllers'||prop==='animations'){
   if(v.startsWith('controller.animation.'))link(side+'-animation_controllers',v);
   else if(v.startsWith('animation.'))link(side+'-animation',v);
  }else if(prop==='render_controllers')link('RP-render_controllers',v);
  else if(parent==='sound_effects'||prop==='sound'&&type==='block')link(sounds,v,'external');
  else if(parent==='particle_effects'||prop==='particle_type')link('particle',v);
  else if(prop==='texture'&&parent==='spawn_egg'||prop==='minecraft:icon'||keys.includes('minecraft:icon'))link(atlasItem,v,'external');
  else if(v.startsWith('textures/'))texture(v);
  else if(prop==='texture'&&keys.includes('minecraft:material_instances')||path==='RP/blocks.json'&&keys.includes('textures'))link(atlasBlock,v,'external');
  else if(['table','loot_table','trade_table'].includes(prop)&&/^(?:loot_tables|trading)\/.+\.json$/.test(v))file('BP/'+v);
  else if(idPattern.test(v)&&(['items','item','breed_items','feed_items','tame_items','repair_items','transform_to_item','entity_type','spawn_entity','entity','block','result'].some(k=>keys.includes(k))||
    prop==='name'&&path.startsWith('BP/loot_tables/'))){
   const which=['item','block','entity'].find(k=>ctx.index.has(address(k,v)));
   link(which||'item',v,'missing');
  }else if(type==='json-ui'&&prop==='$screen_content')ui(v);
  else if(/^(?:q|v|query|variable)\.|^[$#]/.test(v)&&['texture','geometry','animation','entity_type','item','name'].includes(prop))send('dynamic',v);
 }
 function ui(value){
  const other=value.split('.')[0];
  if(other!==id)link('json-ui',other,'external');
 }
 for(const [k,v] of pairs(doc)){
  if(path==='RP/blocks.json'&&!filter?.has(k))continue;
  descend(v,[k]);
 }
}
export function graph(ctx,root,extra=[]){
 const paths=new Set(),required=new Map(),dependencies=[],seen=new Set(),queue=[];
 function add(p,k){
  require(ctx.entries.has(p)&&ctx.info.has(p),'missing',p);
  if(!paths.has(p)){paths.add(p);queue.push(p)}
  if(k&&isShared(p)){
   if(!required.has(p))required.set(p,new Set());
   const set=required.get(p);
   if(!set.has(k)){set.add(k);if(!queue.includes(p))queue.push(p)}
  }
  require(paths.size<=limit.count,'limit');
 }
 add(root);
 for(const p of extra){
  if(!paths.has(p)){
   require(ctx.info.get(p)?.type,'unsupported',p);
   add(p);dependencies.push({kind:'local',from:root,ref:p,path:p});
  }
 }
 while(queue.length){
  const p=queue.shift();
  outgoing(ctx,p,required.get(p),(kind,ref,path,selection,role)=>{
   const k=JSON.stringify([p,ref,path,role]);
   if(seen.has(k))return;
   seen.add(k);
   require(seen.size<=2048,'limit');
   if(path){
    if(paths.has(path))kind='shared';
    if(ctx.info.has(path))add(path,selection);
    else {kind='missing';path=undefined}
   }
   dependencies.push({kind,from:p,ref,...(path?{path}:{}),...(role?{role}:{})});
  },root);
 }
 return {paths,dependencies,required};
}
// Shared tables are projected onto the used keys. Other creations and their
// translations never travel with a single exported resource.
export function subset(ctx,path,required){
 const text=ctx.text.get(path),doc=ctx.docs.get(path);
 if(isLang(path)){
  const chosen=lines(text).filter(s=>required.has(s.split('=')[0].trim()));
  return bytes(chosen.join(text.includes('\r\n')?'\r\n':'\n')+'\n');
 }
 const key=sections[path],out=Object.create(null);
 if(key==='ui_defs')out.ui_defs=[...required];
 else{
  for(const k of ['format_version','texture_name','resource_pack_name'])if(own(doc,k))out[k]=doc[k];
  const table=key?doc[key]:doc;
  const entries=key?(out[key]=Object.create(null)):out;
  for(const k of required)if(own(table,k))entries[k]=table[k];
 }
 return bytes(JSON.stringify(out,null,2)+'\n');
}
