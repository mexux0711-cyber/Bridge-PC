// Superior Bridge · IMe and Hirxs · GPL-3.0
// Canonical paths are relative to the two packs. Only the journal sees actual paths.
import {parse} from './quality-core.js';
const F=ScriptFiles,J=EntityJournal,R=SuperiorEntityRules,A=SuperiorEntityResources,t=SBEntities.text;
const bp='minecraft:entity',rp='minecraft:client_entity',meta='entity-designer';
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const list=x=>Array.isArray(x)?x:[];
const entries=x=>obj(x)?Object.entries(x):[];
const json=x=>JSON.stringify(x,null,2)+'\n';
const equal=(a,b)=>a===b||(obj(a)&&obj(b)?Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k])):Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>equal(x,b[i])));
const fail=(en,es,path='')=>{throw Object.assign(Error(t(en,es)+(path?' · '+path:'')),{path,entity:true})};
const conflict=p=>fail('This file contains other edits. Review it in code or choose another name.','Este archivo contiene otros cambios. Revísalo en código o elige otro nombre.',p);
export const ident=m=>m.namespace+':'+m.slug;
export const idFor=(id,slot)=>'animation.'+id.replace(':','.')+'.'+slot;
const bt=p=>/^BP\/entities\/.+\.jsonc?$/i.test(p);
const ct=p=>/^RP\/entity\/.+\.jsonc?$/i.test(p);
const isPng=p=>/^RP\/textures\/.+\.png$/i.test(p);
const canonical=(ctx,p)=>ctx.bp&&p.startsWith(ctx.bp+'/')?'BP'+p.slice(ctx.bp.length):ctx.rp&&p.startsWith(ctx.rp+'/')?'RP'+p.slice(ctx.rp.length):'';
const actual=(ctx,p)=>p.replace(/^(BP|RP)\//,(_,k)=>ctx[k.toLowerCase()]+'/');
const relevant=p=>bt(p)||ct(p)||/^(BP\/items|RP\/(?:animations|animation_controllers|render_controllers|models\/entity|particles|sounds))\/.+\.jsonc?$/i.test(p)||p==='RP/textures/item_texture.json';
const summary=x=>JSON.stringify(x)?.slice(0,360)??'—';
const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('');

// Apply a three-way delta, never a wholesale rewrite. Unknown siblings stay byte-identical.
// A leaf is editable only if the actual value agrees with the inferred original.
export function patch(source,old,next,path,log=[]){
 let text=source;
 function change(keys,a,b){
  if(equal(a,b))return;
  const ast=parse(text),loc=ast.spans.get(JSON.stringify(keys));
  if(ast.errors.length)conflict(path);
  if(!keys.length){
   // Keep a stale edit from landing on a different actor with the same stats.
   for(const kind of [bp,rp]){
    const id=a?.[kind]?.description?.identifier;
    if(id!==undefined&&ast.doc?.[kind]?.description?.identifier!==id)conflict(path+' · identifier');
   }
  }
  // A missing inferred object is not an insertion. In particular, do not
  // synthesize all defaults for an actor that only has component groups.
  if(!loc&&a!==undefined)conflict(path+' · '+keys.join('/'));
  const value=keys.reduce((v,k)=>v?.[k],ast.doc);
  if(equal(value,b))return;
  if(obj(a)&&obj(b)&&obj(value)){
   for(const k of new Set([...Object.keys(a),...Object.keys(b)]))
    change([...keys,k],Object.hasOwn(a,k)?a[k]:undefined,Object.hasOwn(b,k)?b[k]:undefined);
   return;
  }
  const prefix=keys.slice(0,-1),name=keys.at(-1),parent=prefix.reduce((v,k)=>v?.[k],ast.doc);
  const box=ast.spans.get(JSON.stringify(prefix)),line=text.includes('\r\n')?'\r\n':'\n';
  if(!box||!obj(parent)||!name)conflict(path);
  const indent=/\n([ \t]+)"/.exec(text)?.[1]||'  ';
  const space=text.includes('\n')?line+indent.repeat(keys.length):' ';
  const stringify=v=>JSON.stringify(v,null,text.includes('\n')?indent:0).replaceAll('\n',space);
  let start,end,after;
  if(!loc&&b!==undefined){
   start=end=box.start+1;
   after=space+JSON.stringify(name)+': '+stringify(b)+(Object.keys(parent).length?',':'');
  }else{
   if(!loc||!equal(value,a))conflict(path+' · '+keys.join('/'));
   start=loc.start;end=loc.end;
   if(b!==undefined)after=stringify(b);
   else{
    // Delete only a simple property whose whole value is still ours.
    const pre=text.slice(box.start+1,start),key=JSON.stringify(name);
    const pos=pre.lastIndexOf(key);
    if(pos<0||!/^\s*:\s*$/.test(pre.slice(pos+key.length)))conflict(path);
    start=box.start+1+pos;
    const trailing=text.slice(end,box.end-1).match(/^\s*,/);
    if(trailing)end+=trailing[0].length;
    else if(Object.keys(parent).length>1){
     const comma=text.slice(0,start).match(/,\s*$/);
     if(!comma)conflict(path);
     start-=comma[0].length;
    }
    after='';
   }
   if(ast.comments.some(([x,y])=>y>start&&x<end))conflict(path);
  }
  text=text.slice(0,start)+after+text.slice(end);
  const result=parse(text);
  if(result.errors.length||!equal(keys.reduce((v,k)=>v?.[k],result.doc),b))conflict(path);
  log.push([keys.join(' / '),summary(value),summary(b)]);
 }
 change([],old,next);
 return text;
}

function decode(value){
 try{const x=parse(value);return x.errors.length?null:x.doc}catch{return null}
}
export const documentOf=decode;
function index(ctx){
 const all=new Map();
 for(const [path,raw] of ctx.files){
  const p=canonical(ctx,path);
  if(relevant(p)&&typeof raw==='string'){
   const doc=decode(raw);if(doc)all.set(p,doc);
  }else if(/^RP\/textures\/.+\.(png|tga|jpg)$/i.test(p))all.set(p,null);
 }
 return all;
}
export function diagnose(ctx,compiled){
 const source=index(ctx),rows=[],has=new Set();
 function add(path,level,message,code='entity.resource'){
  if(!F.valid(path))return;
  const file=actual(ctx,path),key=file+message[0];
  if(has.has(key))return;has.add(key);
  rows.push({component:'Entity Designer',code,path:file,entity:path,openable:ctx.files.has(file),line:1,column:1,
   message:t(...message),severity:level,compiled:!!compiled});
 }
 const checks=compiled?A.review(source,index(compiled)):A.inspect(source);
 for(const issue of checks)add(issue.path,issue.level,issue.message,compiled?'dist.entity':'entity.resource');
 if(!compiled)for(const [p,data] of source){
  if(!bt(p)||!obj(data?.[bp]?.components))continue;
  const target=ctx.config?.targetVersion;
  if(target&&typeof data.format_version==='string'&&SuperiorBedrock.compare(data.format_version,target)>0)
   add(p,'warning',['The entity uses a newer format than the project target.','La entidad usa un formato posterior al objetivo del proyecto.'],'entity.version');
  try{
   const model=R.read(data);
   for(const issue of R.issues(model,data.format_version,{preserveVersion:true})){
    if(issue.level==='suggestion')continue;
    add(p,issue.level,issue.message,'entity.behavior');
   }
  }catch{add(p,'warning',['Review the entity components in code.','Revisa los componentes de la entidad en código.'])}
 }
 return rows;
}
export async function scan(pr,signal,progress=()=>{}){
 const fs=pr.fileSystem,b=CreationFiles.root(pr,'BP'),r=CreationFiles.root(pr,'RP');
 if(!b||!r||[b,r].some(x=>!F.valid(x)||x.split('/')[0]===meta)||b===r)
  fail('Open a project with both a behavior and a resource pack.','Abre un proyecto con un paquete de comportamiento y otro de recursos.');
 const c={pr,bp:b,rp:r,target:pr.config.get().targetVersion,files:new Map(),dirs:new Set(),handles:new Map(),docs:new Map(),entities:[],clients:[],templates:[],geos:new Map(),clips:new Map(),sounds:new Map(),particles:[],items:[],added:new Map(),duplicates:new Set(),blocked:[],shared:new Map()};
 let count=0,total=0;
 async function walk(dir,label){
  c.dirs.add(dir);
  for(const h of await fs.readdir(dir,{withFileTypes:true})){
   if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
   if(++count>50000)fail('Too many files to open safely.','Demasiados archivos para abrirlos de forma segura.');
   if(count%55===0){progress(count);await new Promise(ok=>setTimeout(ok,0))}
   const path=dir+'/'+h.name,p=label+'/'+h.name;
   if(!F.valid(path)||!F.valid(p))continue;
   if(h.kind==='directory'){
    if(label===meta||label==='BP'&&!['entities','items'].includes(h.name)||label==='RP'&&!['entity','models','textures','animations','animation_controllers','render_controllers','particles','sounds','texts'].includes(h.name))continue;
    await walk(path,p);continue;
   }
   if(isPng(p)||/\.(ogg|wav|mp3)$/i.test(p)){c.handles.set(p,h);continue}
   if(!relevant(p)&&!p.startsWith(meta+'/')&&!/^RP\/texts\/[\w-]+\.lang$/.test(p)&&!p.endsWith('/manifest.json'))continue;
   const file=await h.getFile();
   c.files.set(path,null);
   if(file.size>F.limit.one||total+file.size>32*1024*1024){c.blocked.push(p);continue}
   total+=file.size;
   let text;
   try{text=F.decode(await file.arrayBuffer())}catch{c.blocked.push(p);continue}
   c.files.set(path,text);
   if(p.endsWith('.lang'))continue;
   const doc=decode(text);
   if(!obj(doc)){c.blocked.push(p);continue}
   c.docs.set(p,doc);
   if(bt(p)||ct(p)){
    const id=doc[bt(p)?bp:rp]?.description?.identifier;
    if(typeof id==='string'&&id.includes(':'))(bt(p)?c.entities:c.clients).push({id,path:p,doc});
    if(ct(p))for(const [,name] of entries(doc[rp]?.description?.textures))if(typeof name==='string')c.shared.set(name,(c.shared.get(name)||0)+1);
   }else if(p.startsWith('BP/items/')){
    const id=doc['minecraft:item']?.description?.identifier;if(typeof id==='string')c.items.push(id);
   }else if(p.startsWith(meta+'/template-')&&doc.format==='superior-entity-template/1'&&obj(doc.model))c.templates.push({path:p,doc});
   else if(p.startsWith('RP/models/')||p.startsWith('RP/animations/'))register(c,p,doc);
   else if(p.startsWith('RP/particles/')){
    const id=doc.particle_effect?.description?.identifier;if(typeof id==='string')c.particles.push(id);
   }else if(p.startsWith('RP/sounds/'))for(const [id,def] of entries(doc.sound_definitions))c.sounds.set(id,def);
  }
 }
 await walk(b,'BP');await walk(r,'RP');
 if(await fs.directoryExists(meta))await walk(meta,meta);
 for(const k of ['BP','RP'])if(!c.docs.get(k+'/manifest.json')?.header?.uuid)fail('Check both pack manifests before continuing.','Revisa ambos manifiestos antes de continuar.');
 return c;
}
function register(c,path,doc){
 function put(map,key,value){
  if(typeof key!=='string'||!key)return;
  if(map.has(key)){c.duplicates.add(key);return}
  map.set(key,{path,value});
 }
 for(const geo of list(doc['minecraft:geometry']))put(c.geos,geo?.description?.identifier,geo);
 for(const [id,clip] of entries(doc.animations))put(c.clips,id,clip);
}
export const pngPaths=c=>[...c.handles.keys(),...c.added.keys()].filter(isPng).map(p=>p.slice(3,-4));
export async function readBytes(c,p){
 if(!F.valid(p))conflict(p);
 if(c.added.has(p))return c.added.get(p);
 const h=c.handles.get(p);
 if(!h)return null;
 const file=await h.getFile();
 if(file.size>(isPng(p)?F.limit.one:8*1024*1024))fail('Choose a smaller file.','Elige un archivo más pequeño.',p);
 return new Uint8Array(await file.arrayBuffer());
}
export function safePNG(bytes){
 if(bytes?.length<33||!bytes||![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return false;
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const w=d.getUint32(16),h=d.getUint32(20);
 return w>0&&h>0&&w<=2048&&h<=2048&&w*h<=2097152;
}
export async function image(bytes){
 if(!safePNG(bytes))fail('Choose a valid PNG up to 2048 pixels and 2 megapixels.','Elige un PNG válido de hasta 2048 píxeles y 2 megapíxeles.');
 const img=new Image(),url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
 try{img.src=url;await img.decode();return img}
 catch{fail('Cannot decode this PNG.','No se puede leer este PNG.')}
 finally{URL.revokeObjectURL(url)}
}
export async function importFiles(c,files){
 const additions=new Map(),copy={...c,geos:new Map(c.geos),clips:new Map(c.clips),duplicates:new Set(c.duplicates)};
 const result={geos:[],clips:[],textures:[]};
 const batch=[...files];
 if(!batch.length||batch.length>128||batch.reduce((n,f)=>n+f.size,0)>24*1024*1024)fail('Select up to 128 files and 24 MB.','Selecciona hasta 128 archivos y 24 MB.');
 for(const f of batch){
  if(!F.valid(f.name)||f.name.includes('/')||f.size>F.limit.one)fail('Check the filename and 2 MB size limit.','Revisa el nombre y el límite de 2 MB.',f.name);
  const png=/\.png$/i.test(f.name),geo=/\.geo\.json$/i.test(f.name);
  if(!png&&!geo&&!/\.animation\.json$/i.test(f.name))fail('Select .geo.json, .animation.json or PNG files.','Elige archivos .geo.json, .animation.json o PNG.',f.name);
  const folder=png?'textures/entity':geo?'models/entity':'animations';
  const stem=CreationFiles.slug(f.name.replace(/(?:\.geo|\.animation)?\.\w+$/i,''))||'model';
  const suffix=png?'.png':geo?'.geo.json':'.animation.json';
  let i=0,p;
  do{p='RP/'+folder+'/'+stem+(i?'_'+i:'')+suffix;i++}while(c.handles.has(p)||c.docs.has(p)||c.added.has(p)||additions.has(p));
  const data=new Uint8Array(await f.arrayBuffer());
  if(png){await image(data);result.textures.push(p.slice(3,-4));additions.set(p,data);continue}
  const text=F.decode(data),doc=decode(text);
  if(!doc||!doc.format_version||!(geo?list(doc['minecraft:geometry']).length:entries(doc.animations).length))
   fail('Expected a Bedrock model or animation file with a format version.','Se esperaba un modelo o una animación de Bedrock con versión.',f.name);
  if(geo){
   for(const g of doc['minecraft:geometry']){
    const err=A.validateGeometry(g).find(v=>v.level==='error');
    if(err)fail(...err.message,f.name);
    result.geos.push(g.description.identifier);
   }
  }else{
   for(const [id,clip] of entries(doc.animations)){
    if(!/^animation\.[a-z0-9_.-]+$/i.test(id)||!obj(clip)||clip.bones!==undefined&&!obj(clip.bones))
     fail('Invalid animation.','Animación no válida.',id);
    result.clips.push(id);
   }
  }
  register(copy,p,doc);
  if(copy.duplicates.size>c.duplicates.size||[...result.geos,...result.clips].some(id=>copy.duplicates.has(id)))
   fail('An identifier already exists. Select the project resource instead.','Ya existe un identificador. Selecciona el recurso del proyecto.',f.name);
  additions.set(p,text);
 }
 c.geos=copy.geos;c.clips=copy.clips;
 for(const [p,v] of additions)c.added.set(p,v);
 return result;
}

const slots=['idle','walk','run','attack','hurt','death','fly','swim','sit','custom'];
export function fresh(c,template){
 const namespace=CreationFiles.slug(c.pr.config.get().namespace)||'studio';
 const golem=template==='golem';
 return {...R.defaults(template),template,name:'',namespace,slug:'',eggName:'',eggBase:golem?'#c87351':'#74e1cc',eggOverlay:'#283350',eggTexture:'',
  geometry:golem?'@golem':'@brisa',texture:golem?'textures/blocks/copper_block':'@paint',variants:[],effects:{},
  animationSlots:golem?{walk:'@march'}:{idle:'@idle',walk:'@walk'}};
}
function legacy(){
 return MobileEntity.build({id:'studio:original',texture:'copper_block',health:20,speed:0.2});
}
export function modelFor(c,m){
 if(m.geometry==='@brisa')return A.model('geometry.'+m.namespace+'.'+m.slug);
 if(m.geometry==='@golem'){
  const g=legacy()['RP/models/entity/original.geo.json']['minecraft:geometry'][0];
  g.description.identifier='geometry.'+m.namespace+'.'+m.slug;return g;
 }
 return c.geos.get(m.geometry)?.value;
}
export function animationFor(c,id){
 if(id==='@march')return legacy()['RP/animations/original.animation.json'].animations['animation.studio.original.walk'];
 if(id==='@walk'||id==='@idle')return A.motions()[id.slice(1)];
 return c.clips.get(id)?.value;
}
export function options(m,target){
 const id=ident(m),name=m.namespace+'.'+m.slug;
 const slots=Object.fromEntries(entries(m.animationSlots).filter(([,v])=>v).map(([k,v])=>[k,v.startsWith('@')?idFor(id,k):v]));
 return {id,target,geometry:m.geometry.startsWith('@')?'geometry.'+name:m.geometry,
  texture:m.texture==='@paint'?'textures/entity/'+m.slug:m.texture,variants:m.variants,animationSlots:slots,effects:m.effects,
  egg:m.spawnable?{base:m.eggBase,overlay:m.eggOverlay,texture:m.eggTexture}:null};
}
function sidecar(id){return meta+'/actor-'+id.replace(':','_')+'.json'}
function lang(c,key){
 const text=c.files.get(c.rp+'/texts/en_US.lang');
 return text?.split(/\r?\n/).find(line=>line.trimStart().startsWith(key+'='))?.split('=').slice(1).join('=').split('##')[0].trim()||'';
}
export async function existing(c,row){
 const id=row.id,[namespace,slug]=id.split(':'),clients=c.clients.filter(x=>x.id===id);
 const client=clients.length===1?clients[0]:null,d=client?.doc[rp].description;
 const record=c.docs.get(sidecar(id));
 const file=c.files.get(actual(c,row.path));
 const known=record?.format==='superior-entity/1'&&record.id===id&&record.path===row.path;
 const trusted=known&&record.hash===await hash(file);
 const template=trusted&&R.templates.some(x=>x.id===record.template)?record.template:'blank';
 const m=fresh(c,template);
 Object.assign(m,R.read(row.doc),{template,slug,namespace,name:lang(c,'entity.'+id+'.name')||slug,
  eggName:lang(c,'item.spawn_egg.entity.'+id+'.name'),geometry:d?.geometry?.default||'',texture:d?.textures?.default||'',
  variants:Object.keys(d?.textures||{}).filter(k=>/^variant_\d+$/.test(k))
   .sort((a,b)=>Number(a.slice(8))-Number(b.slice(8))).map(k=>d.textures[k]),
  animationSlots:{},eggTexture:d?.spawn_egg?.texture||'',eggBase:d?.spawn_egg?.base_color||'#74e1cc',eggOverlay:d?.spawn_egg?.overlay_color||'#283350'});
 for(const k of slots)if(typeof d?.animations?.[k]==='string')m.animationSlots[k]=d.animations[k];
 for(const k of ['spawn','movement','idle','attack','hurt','death','interaction'])for(const type of ['sound','particle']){
  const name=d?.[type+'_effects']?.['bridge_'+k];if(typeof name==='string')(m.effects[k]??={})[type]=name;
 }
 // Keep dormant UI preferences only for the exact saved BP. Files remain authoritative.
 if(trusted&&obj(record.fields))for(const f of R.fields){
  const v=record.fields[f.key];if(['boolean','number','string'].includes(typeof v)&&typeof v===typeof m[f.key])m[f.key]=v;
 }
 return {m,row,client,known,trusted,sourceHash:await hash(file)};
}
function behavior(m,target,old){
 const opts=options(m,target);
 const doc=R.build(m,opts.id,target,{preserveVersion:!!old});
 if(m.variants.length){
  const extra=A.variantMetadata(opts);
  for(const k of ['component_groups','events']){
   const base=doc[bp][k]??={};
   for(const [key,value] of entries(extra[k])){
    if(base[key]&&key==='minecraft:entity_spawned')base[key]={sequence:[base[key],value]};
    else if(base[key])conflict(key);
    else base[key]=value;
   }
  }
 }
 return doc;
}
export function inspect(c,m,previous){
 const target=previous?previous.row.doc.format_version:c.target;
 const issues=R.issues(m,target,{preserveVersion:!!previous}).slice();
 const warn=(en,es)=>issues.push({level:'warning',message:[en,es]});
 const error=(en,es)=>issues.push({level:'error',message:[en,es]});
 if(m.effects.interaction&&(m.effects.interaction.sound||m.effects.interaction.particle)&&!m.interact)
  error('Enable item interaction before adding its effect.','Activa la interacción con objetos antes de añadir su efecto.');
 const geo=modelFor(c,m);
 if(geo)issues.push(...A.validateGeometry(geo));
 else if(!previous||previous.m.geometry!==m.geometry)error('Choose an available model.','Elige un modelo disponible.');
 else warn('The geometry may come from another pack.','La geometría puede proceder de otro paquete.');
 if(geo){
  const bones=new Set(list(geo.bones).flatMap(x=>typeof x?.name==='string'?[x.name.toLowerCase()]:[]));
  for(const [slot,key] of entries(m.animationSlots)){
   if(!key)continue;
   const clip=animationFor(c,key);
   if(!clip&&previous?.m.animationSlots[slot]!==key)error('Missing animation · '+key,'Falta la animación · '+key);
   const missing=entries(clip?.bones).map(([key])=>key).filter(x=>!bones.has(x.toLowerCase()));
   if(missing.length)warn(slot+' · Missing bones · '+missing.join(', '),slot+' · Faltan huesos · '+missing.join(', '));
  }
 }
 for(const k of [m.geometry,...Object.values(m.animationSlots)])if(c.duplicates.has(k))error('Duplicate resource · '+k,'Recurso duplicado · '+k);
 if(!previous&&!m.texture)error('Choose a texture.','Elige una textura.');
 issues.push(...A.limitations(options(m,target)));
 return issues;
}
export function prepare(c,m,previous){
 const path=previous?.row.path||'BP/entities/'+m.slug+'.json',id=ident(m);
 if(previous&&previous.row.id!==id)conflict(path);
 if(!previous&&(!CreationFiles.valid(m.namespace)||!CreationFiles.valid(m.slug)))
  fail('Use lowercase letters, digits and underscores. Start with a letter.','Usa minúsculas, números y guiones bajos. Empieza por una letra.');
 if(!m.name?.trim()||m.name.length>70||/[\x00-\x1f=#]/.test(m.name+m.eggName))fail('Choose a short name without # or =.','Elige un nombre corto sin # ni =.');
 if(c.entities.some(x=>x.id===id&&x.path!==previous?.row.path)||!previous&&c.clients.some(x=>x.id===id))
  fail('This identifier already belongs to an entity.','Este identificador ya pertenece a otra entidad.',id);
 if(!previous&&c.blocked.some(p=>bt(p)||ct(p)))fail('Review unreadable entities before creating a new identifier.','Revisa las entidades no legibles antes de crear otro identificador.',c.blocked.find(p=>bt(p)||ct(p)));
 const target=previous?previous.row.doc.format_version:c.target;
 const issues=inspect(c,m,previous);
 const prior=previous&&inspect(c,previous.m,previous);
 const error=issues.find(x=>x.level==='error'&&!prior?.some(y=>equal(x.message,y.message)));
 if(error)fail(...error.message);
 const old=previous?.m;
 const doc=behavior(m,target,old);
 const changes=new Map(),log=[];
 function write(p,value){
  if(!F.valid(p)||changes.has(p)||c.files.has(actual(c,p))||c.handles.has(p))conflict(p);
  changes.set(p,value);
 }
 function update(p,before,after){
  const text=c.files.get(actual(c,p));
  if(typeof text!=='string')conflict(p);
  const next=patch(text,before,after,p,log);
  if(next!==text)changes.set(p,next);
 }
 if(old)update(path,behavior(old,target,true),doc);
 else write(path,json(doc));
 const opts=options(m,target),prev=old&&options(old,target);
 // Scope volume changes to a fresh sound definition instead of editing shared audio.
 const soundPath='RP/sounds/sound_definitions.json',defs=c.docs.get(soundPath)?.sound_definitions;
 const adjusted={};
 for(const [slot,value] of entries(m.effects))if(value.volume!=null){
  const source=defs?.[value.sound];
  if(!obj(source)||!list(source.sounds).length||!Number.isFinite(value.volume)||value.volume<0.01||value.volume>1)conflict(soundPath);
  const base='entity.'+m.namespace+'.'+m.slug+'.'+slot;
  let key=base,i=0;while(Object.hasOwn(defs,key))key=base+'.'+(++i);
  adjusted[key]={...source,sounds:source.sounds.map(x=>({...typeof x==='string'?{name:x}:x,volume:value.volume}))};
  opts.effects={...opts.effects,[slot]:{...value,sound:key}};
 }
 if(Object.keys(adjusted).length)update(soundPath,{sound_definitions:{}},{sound_definitions:adjusted});
 if(!equal(opts,prev)){
  if(old&&!previous.client)fail('Open the client file in code. It is missing or has more than one match.','Abre el archivo cliente en código. Falta o hay más de una coincidencia.',id);
  const client='RP/entity/'+m.slug+'.entity.json';
  const render='RP/render_controllers/'+m.slug+'.render_controllers.json';
  const motion='RP/animation_controllers/'+m.slug+'.animation_controllers.json';
  // Only change the definitions we actually own. Names survive file renames,
  // and another client may share even a conventionally named controller.
  function controllers(p,prior,next){
   const field=p===render?'render_controllers':'animation_controllers';
   const a=prior?.[field]||{},b=next?.[field]||{},existing=c.docs.get(p);
   if(equal(a,b))return;
   const touched=new Set([...Object.keys(a),...Object.keys(b)].filter(k=>!equal(a[k],b[k])));
   for(const [file,source] of c.docs){
    if(file!==p&&file.startsWith('RP/'+field+'/')&&entries(source[field]).some(([k])=>touched.has(k)))conflict(file);
   }
   for(const row of c.clients){
    const other=row.doc[rp].description;
    if(row.path===previous?.client?.path){
     if(field==='animation_controllers'&&(
      entries(other.animations).some(([key,v])=>touched.has(v)&&v!=='controller.animation.'+id.replace(':','.')+'.'+key)||
      list(other.animation_controllers).flatMap(entries).some(([,v])=>touched.has(v))))conflict(row.path);
     continue;
    }
    const refs=field==='render_controllers'?list(other.render_controllers).flatMap(v=>typeof v==='string'?[v]:Object.keys(v||{})):
     [...entries(other.animations),...list(other.animation_controllers).flatMap(entries)].map(([,v])=>v);
    if(refs.some(v=>touched.has(v)))conflict(row.path);
   }
   if(!existing){
    if(Object.keys(a).length)conflict(p);
    write(p,json(next));return;
   }
   if(!old||!obj(existing[field]))conflict(p);
   if(!Object.keys(a).length&&Object.keys(existing[field]).length){
    // An unrelated file with our filename is still user content. A generated
    // motion file may already hold controllers for other, unchanged triggers.
    const linked=entries(previous.client.doc[rp].description.animations).some(([alias,key])=>
     alias.startsWith('bridge_')&&key==='controller.animation.'+id.replace(':','.')+'.'+alias&&Object.hasOwn(existing[field],key));
    if(field!=='animation_controllers'||!linked)conflict(p);
   }
   for(const key of touched)if(!equal(existing[field][key],a[key]))conflict(p+' · '+key);
   // Leave an empty, reusable table when detaching the last generated state
   // machine. The journal never deletes an existing file during an edit.
   update(p,{[field]:a},{[field]:b});
  }
  if(!old){
   const files=A.build(opts);
   write(client,json(files[client]));
   controllers(render,null,files[render]);
   controllers(motion,null,files[motion]);
  }else{
   const {path:p,doc:source}=previous.client,d=source[rp].description,next={...d};
   const reject=key=>conflict(p+' · '+key);
   const variants=!equal(prev.variants,opts.variants);
   const shape=!equal(Object.keys(prev.animationSlots).sort(),Object.keys(opts.animationSlots).sort());
   const effects=!equal(prev.effects,opts.effects);
   const clips=!equal(prev.animationSlots,opts.animationSlots);
   const egg=!equal(prev.egg,opts.egg);
   // Generate just the portions being edited. External controllers, formats,
   // non-default skin names and pre-animation scripts remain in the source.
   function generate(o){
    return A.build({...o,geometry:o.geometry||'geometry.default',texture:o.texture||'textures/default',
     variants:variants?o.variants:[],animationSlots:shape?o.animationSlots:{},effects:effects?o.effects:{},egg:egg?o.egg:null});
   }
   const before=generate(prev),after=generate(opts);
   const a=before[client][rp].description,b=after[client][rp].description;
   function alias(group,key,was,value){
    if(was===value)return;
    if(d[group]!==undefined&&!obj(d[group])||d[group]?.[key]!==was)reject(group+'.'+key);
    const table={...next[group]};
    if(value===undefined)delete table[key];else table[key]=value;
    if(Object.keys(table).length)next[group]=table;else delete next[group];
   }
   if(prev.geometry!==opts.geometry)alias('geometry','default',prev.geometry,opts.geometry);
   if(prev.texture!==opts.texture)alias('textures','default',prev.texture,opts.texture);
   if(egg){
    if(d.spawn_egg!==undefined&&(!obj(d.spawn_egg)||Object.keys(d.spawn_egg).some(key=>!['texture','base_color','overlay_color'].includes(key))))reject('spawn_egg');
    if(b.spawn_egg)next.spawn_egg=b.spawn_egg;else delete next.spawn_egg;
   }
   if(variants){
    const simple=!prev.variants.length&&equal(d.render_controllers,['controller.render.default']);
    if(!simple&&!equal(d.render_controllers,a.render_controllers))reject('render_controllers');
    if(!d.materials?.default||!d.textures?.default||!d.geometry?.default)reject('default');
    if(!prev.variants.length){
     const bpData=previous.row.doc[bp];
     if([bpData.components,...entries(bpData.component_groups).map(([,v])=>v)].some(v=>v?.['minecraft:variant']))conflict(path+' · minecraft:variant');
    }
    for(const key of new Set([...Object.keys(a.textures),...Object.keys(b.textures)]))
     if(key!=='default')alias('textures',key,a.textures[key],b.textures[key]);
    next.render_controllers=b.render_controllers;
    controllers(render,simple?null:before[render],after[render]);
   }
   // Replacing an existing clip ID does not migrate the user's state machine.
   if(clips)for(const key of slots)alias('animations',key,prev.animationSlots[key],opts.animationSlots[key]);
   if(shape||effects){
    if(d.scripts!==undefined&&!obj(d.scripts)||d.scripts?.animate!==undefined&&!Array.isArray(d.scripts.animate))reject('scripts.animate');
    const animate=[...list(d.scripts?.animate)];
    const walk=animate.findIndex(v=>equal(v,{walk:'query.is_moving'}));
    const legacy=shape&&equal(Object.keys(prev.animationSlots),['walk'])&&walk>=0&&!d.animations?.bridge_motion;
    if(legacy)animate.splice(walk,1);
    if(shape&&!d.animations?.bridge_motion&&(list(d.animation_controllers).length||
       entries(d.animations).some(([k,v])=>!k.startsWith('bridge_fx_')&&String(v).startsWith('controller.animation.'))))reject('animations');
    const keep=v=>!(legacy&&v==='bridge_motion');
    let insert=legacy?walk:animate.length;
    for(const ref of list(a.scripts?.animate).filter(keep)){
     const index=animate.findIndex(v=>equal(v,ref));
     if(index<0)reject('scripts.animate');
     insert=Math.min(insert,index);
     animate.splice(index,1);
    }
    for(const group of ['animations','sound_effects','particle_effects']){
     for(const key of new Set([...Object.keys(a[group]||{}),...Object.keys(b[group]||{})])){
      if(group==='animations'&&!key.startsWith('bridge_'))continue;
      const was=group==='animations'&&!keep(key)?undefined:a[group]?.[key];
      if(d[group]?.[key]!==was)reject(group+'.'+key);
      alias(group,key,was,b[group]?.[key]);
     }
    }
    const names=new Set([...Object.keys(a.animations||{}),...Object.keys(b.animations||{})]);
    if(animate.some(v=>(typeof v==='string'?[v]:Object.keys(v||{})).some(k=>names.has(k))))reject('scripts.animate');
    animate.splice(insert,0,...list(b.scripts?.animate));
    next.scripts={...d.scripts};
    if(animate.length)next.scripts.animate=animate;else delete next.scripts.animate;
    if(!Object.keys(next.scripts).length)delete next.scripts;
    let prior=before[motion];
    if(legacy&&prior)prior={animation_controllers:Object.fromEntries(entries(prior.animation_controllers)
     .filter(([k])=>k!==a.animations.bridge_motion))};
    controllers(motion,prior,after[motion]);
   }
   update(p,{[rp]:{description:d}},{[rp]:{description:next}});
  }
 }
 if(m.geometry.startsWith('@')){
  if(c.geos.has(opts.geometry))conflict(opts.geometry);
  write('RP/models/entity/'+m.slug+'.geo.json',json({format_version:'1.16.0','minecraft:geometry':[modelFor(c,m)]}));
 }
 const animations={};
 for(const [slot,key] of entries(m.animationSlots)){
  if(!key?.startsWith('@'))continue;
  const name=opts.animationSlots[slot];
  if(c.clips.has(name))conflict(name);
  animations[name]=animationFor(c,key);
 }
 if(Object.keys(animations).length)write('RP/animations/'+m.slug+'.animation.json',json({format_version:'1.8.0',animations}));
 if(m.texture!=='@paint'&&!m.texture.startsWith('textures/blocks/')&&m.texture!==old?.texture&&!pngPaths(c).includes(m.texture))
  fail('This texture is missing. Select a PNG.','Falta esta textura. Selecciona un PNG.',m.texture);
 for(const v of m.variants)if(!pngPaths(c).includes(v)&&!old?.variants.includes(v))conflict(v);
 for(const [p,data] of c.added){
  if(!isPng(p)&&!/^RP\/(?:models\/entity|animations)\/[\w-]+\.(?:geo|animation)\.json$/.test(p))conflict(p);
  write(p,data);
 }
 if(m.spawnable&&m.eggImage){
  const atlas='RP/textures/item_texture.json',key=m.eggTexture;
  if(!/^[a-z0-9_]+$/.test(key)||m.eggImage!=='textures/items/'+key||!c.added.has('RP/'+m.eggImage+'.png'))conflict(atlas);
  const entry={texture_data:{[key]:{textures:m.eggImage}}};
  const file=c.docs.get(atlas);
  if(!file)write(atlas,json({resource_pack_name:m.namespace,texture_name:'atlas.items',...entry}));
  else{
   if(!obj(file.texture_data)||Object.keys(file.texture_data).some(k=>F.key(k)===F.key(key)))conflict(atlas);
   update(atlas,{texture_data:{}},entry);
  }
 }
 const langPath='RP/texts/en_US.lang';
 const raw=c.files.get(actual(c,langPath))??'';
 let lines=raw.split('\n');
 for(const [key,value,was] of [['entity.'+id+'.name',m.name,old?.name],['item.spawn_egg.entity.'+id+'.name',m.eggName||'Spawn '+m.name,old?.eggName]]){
  if(value===was||!m.spawnable&&key.startsWith('item.')||old&&key.startsWith('item.')&&!m.eggName&&!old.eggName&&m.spawnable===old.spawnable)continue;
  const matches=lines.map((s,i)=>s.trimStart().startsWith(key+'=')?i:-1).filter(i=>i>=0);
  if(matches.length){
   if(!old||matches.length!==1)conflict(langPath);
   const i=matches[0],line=lines[i],tail=line.match(/(?:\s*##[^\r]*)?\r?$/)[0];
   lines[i]=line.slice(0,line.indexOf('=')+1)+value+tail;
  }else{
   const eol=raw.includes('\r\n')?'\r':'';
   if(lines.at(-1)==='')lines.pop();else if(lines.length&&eol&&!lines.at(-1).endsWith('\r'))lines[lines.length-1]+=eol;
   lines.push(key+'='+value+eol,'');
  }
 }
 if(raw!==lines.join('\n')){
  if(c.blocked.includes(langPath))conflict(langPath);
  changes.set(langPath,lines.join('\n'));
 }
 return {changes,issues,log,id,path};
}
export async function plan(c,m,previous,paintBytes){
 const result=prepare(c,m,previous),{changes,id,path}=result;
 if(m.texture==='@paint'){
  const dest='RP/'+options(m).texture+'.png';
  if(!safePNG(paintBytes)||changes.has(dest)||c.handles.has(dest))conflict(dest);
  changes.set(dest,paintBytes);
 }
 const metaFile=sidecar(id),fields=Object.fromEntries(R.fields.map(f=>[f.key,m[f.key]]));
 const source=changes.get(path)??c.files.get(actual(c,path));
 if(!previous||previous.known){
  if(c.files.has(metaFile)&&!previous?.known)conflict(metaFile);
  const record=json({format:'superior-entity/1',id,path,template:m.template,fields,hash:await hash(source)});
  if(record!==c.files.get(metaFile))changes.set(metaFile,record);
 }
 const rows=[];
 for(const [label,text] of changes){
  const p=actual(c,label);
  if(!F.valid(p)||text===undefined||c.files.get(p)===null)conflict(p);
  rows.push({path:p,label,text,before:c.files.get(p)??null});
 }
 if(!rows.length)fail('No changes to save.','No hay cambios para guardar.');
 return {...result,rows};
}
export async function commit(c,rows){
 // Only roots from the active project and approved sidecar directory are eligible.
 if(c.target!==c.pr.config.get().targetVersion||c.bp!==CreationFiles.root(c.pr,'BP')||c.rp!==CreationFiles.root(c.pr,'RP'))conflict(c.pr.name);
 return J.commit(c.pr,{files:c.files,dirs:c.dirs,roots:[c.bp,c.rp,meta]},rows,rows.map(r=>r.path));
}
export function templateRow(c,m,title){
 const slug=CreationFiles.slug(title),path=meta+'/template-'+slug+'.json';
 if(!slug||!title.trim()||title.length>60||c.files.has(path))conflict(path);
 const value={format:'superior-entity-template/1',title,model:{...m,name:'',slug:''}};
 return {path,label:path,before:null,text:json(value)};
}
export const projectPath=actual;
export function allowedPath(c,p){return F.valid(p)&&c.files.has(actual(c,p))&&relevant(p)}

export function setAssets(c,added){
 for(const map of [c.geos,c.clips])for(const [id,row] of map)if(c.added.has(row.path))map.delete(id);
 c.added=added;
 for(const [path,data] of added)if(typeof data==='string')register(c,path,decode(data));
}
export function fromTemplate(c,input){
 const m=fresh(c,input.template);
 for(const f of R.fields)if(typeof input[f.key]===typeof m[f.key])m[f.key]=input[f.key];
 for(const k of ['geometry','texture','eggName','eggBase','eggOverlay','eggTexture'])if(typeof input[k]==='string')m[k]=input[k];
 m.variants=list(input.variants).filter(x=>typeof x==='string');
 for(const [k,v] of entries(input.effects))if(['spawn','movement','attack','death','idle','hurt','interaction'].includes(k)&&obj(v))m.effects[k]=v;
 m.animationSlots=Object.fromEntries(entries(input.animationSlots).filter(([k,v])=>slots.includes(k)&&typeof v==='string'));
 return m;
}
// Drafts, including uncommitted imports, never enter web storage or pack output.
export async function draft(pr,value){
 const db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('superior.entity.drafts',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('session');
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 });
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('session',value===undefined?'readonly':'readwrite');
   const store=tx.objectStore('session'),key=JSON.stringify([pr.projectPath,pr.bpUuid||pr.name]);
   const req=value===undefined?store.get(key):value===null?store.delete(key):store.put(value,key);
   tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);
  });
 }finally{db.close()}
}
