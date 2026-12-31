// Superior Bridge · IMe and Hirxs · GPL-3.0
// Canonical paths are relative to the two packs. Only the journal sees actual paths.
import {parse} from './quality-core.js';
import {propose,assertScope,reviewClip,snapshotClips,verifyClips,checkAction,actionIssue,motions} from './entity-clips.js';
export {clipImpact,clipTarget} from './entity-clips.js';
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
  // A hand-written entity can already have unrelated groups, properties and events.
  // Treat managed children as a delta, never as ownership of their parent.
  if(obj(value)&&['events','component_groups','properties'].includes(keys.at(-1))){
   if(a===undefined&&obj(b))a={};
   if(b===undefined&&obj(a)&&!equal(value,a))b={};
  }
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
    if(label===meta||label==='BP'&&!['entities','items','trading','scripts'].includes(h.name)||label==='RP'&&!['entity','models','textures','animations','animation_controllers','render_controllers','particles','sounds','texts','attachables'].includes(h.name))continue;
    await walk(path,p);continue;
   }
   if(isPng(p)||/\.(ogg|wav|mp3)$/i.test(p)){c.handles.set(p,h);continue}
   // A pack can contain thousands of scripts. Only load the selected actor
   // and entry point when the user actually requests a Script API plan.
   if(/^BP\/scripts\/.+\.[jt]s$/i.test(p)){(c.scriptHandles??=new Map()).set(path,h);continue}
   const managed=/^BP\/trading\/superior_ai\/[^/]+\.json$/i.test(p);
   if(!relevant(p)&&!managed&&!/^RP\/attachables\/.+\.jsonc?$/i.test(p)&&!p.startsWith(meta+'/')&&!/^RP\/texts\/[\w-]+\.lang$/.test(p)&&!p.endsWith('/manifest.json'))continue;
   const file=await h.getFile();
   c.files.set(path,null);
   if(file.size>F.limit.one||total+file.size>32*1024*1024){c.blocked.push(p);continue}
   total+=file.size;
   let text;
   try{text=F.decode(await file.arrayBuffer())}catch{c.blocked.push(p);continue}
   c.files.set(path,text);
   if(p.endsWith('.lang')||/\.[jt]s$/i.test(p))continue;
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
 await snapshotClips(c,hash,signal);
 return c;
}
function register(c,path,doc){
 function put(map,key,value){
  if(typeof key!=='string'||!key)return;
  if(map.has(key)){c.duplicates.add(key);return}
  map.set(key,{path,value});
 }
 if(path.startsWith('RP/models/'))for(const geo of list(doc['minecraft:geometry']))put(c.geos,geo?.description?.identifier,geo);
 if(path.startsWith('RP/animations/'))for(const [id,clip] of entries(doc.animations))put(c.clips,id,clip);
}
export const pngPaths=c=>[...c.handles.keys(),...c.added.keys()].filter(isPng).map(p=>p.slice(3,-4));
const MiB=1024*1024;
export const pickerTypes={mixed:'.geo.json,.animation.json,.png',geometry:'.geo.json',animation:'.animation.json',texture:'image/png,.png'};
// The project scanner and the JSONC edit planner are bounded at 2 MiB. Keep
// that limit for JSON. The journal has 32 MiB for new resources AND old files.
export function importLimits(memory=globalThis.navigator?.deviceMemory){
 const roomy=Number.isFinite(memory)&&memory>=4;
 return {count:roomy?256:128,total:(roomy?28:24)*MiB,json:F.limit.one,png:(roomy?8:2)*MiB,pixels:(roomy?4:2)*MiB};
}
export async function readBytes(c,p){
 if(!F.valid(p))conflict(p);
 if(c.added.has(p))return c.added.get(p);
 const h=c.handles.get(p);
 if(!h)return null;
 const file=await h.getFile();
 if(file.size>8*MiB)fail('Choose a smaller file.','Elige un archivo más pequeño.',p);
 return new Uint8Array(await file.arrayBuffer());
}
export function safePNG(bytes){
 if(bytes?.length<33||!bytes||![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return false;
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(d.getUint32(8)!==13||d.getUint32(12)!==0x49484452)return false;
 const w=d.getUint32(16),h=d.getUint32(20);
 return w>0&&h>0&&w<=2048&&h<=2048&&w*h<=importLimits().pixels;
}
export async function image(bytes){
 if(!safePNG(bytes))fail('Check the PNG file and its dimensions.','Revisa el PNG y sus dimensiones.','2048 px · '+importLimits().pixels/MiB+' Mpx');
 const img=new Image(),url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
 try{
  img.src=url;await img.decode();
  const dimensions=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(img.naturalWidth!==dimensions.getUint32(16)||img.naturalHeight!==dimensions.getUint32(20))throw Error('PNG');
  return img;
 }
 catch{fail('Cannot decode this PNG.','No se puede leer este PNG.')}
 finally{URL.revokeObjectURL(url)}
}
function checkAbort(signal){
 if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
}
function sourceType(name){
 return /\.geo\.json$/i.test(name)?'geometry':/\.animation\.json$/i.test(name)?'animation':/\.png$/i.test(name)?'texture':'';
}
function requireBatch(count,size,limits){
 if(count>limits.count||size>limits.total){
  const msg=t('Import limit','Límite de importación')+' · '+limits.count+' '+t('files','archivos')+' · '+limits.total/MiB+' MiB';
  throw Object.assign(Error(msg),{entity:true});
 }
}
function resourceName(name,type){
 const folder={geometry:'models/entity',animation:'animations',texture:'textures/entity'}[type];
 // JSON resources keep their complete original names. Bedrock texture
 // references have a smaller alphabet. Preserve the source label in the draft.
 if(type==='texture'){
  let base=name.slice(0,-4);
  if(!/^[\w][\w.-]*$/.test(base)||base.includes('..'))base=CreationFiles.slug(base)||'skin';
  name=(F.valid(base+'.png')?base:'skin_'+base)+'.png';
 }
 return 'RP/'+folder+'/'+name;
}
const portableKey=p=>p.normalize('NFC').toUpperCase();
function nextPath(initial,used){
 const suffix=initial.match(/(?:\.geo|\.animation)?\.\w+$/i)[0];
 let p=initial;
 for(let i=1;used.has(portableKey(p));i++){
  p=initial.slice(0,-suffix.length)+'_'+i+suffix;
  if(!F.valid(p))fail('Choose a shorter filename.','Elige un nombre más corto.',initial);
 }
 return p;
}
const byteLength=data=>typeof data==='string'?new TextEncoder().encode(data).length:data.byteLength;
export async function importFiles(c,files,{kind='mixed',signal,progress=()=>{},sources={}}={}){
 const labels={...sources};
 const additions=new Map(),copy={...c,geos:new Map(c.geos),clips:new Map(c.clips),duplicates:new Set(c.duplicates)};
 const result={geos:[],clips:[],textures:[]},limits=importLimits();
 const batch=[...files];
 if(!batch.length)fail('No files selected.','No se seleccionaron archivos.');
 requireBatch(batch.length,batch.reduce((n,f)=>n+f.size,0),limits);
 const used=new Map();
 for(const p of [...c.handles.keys(),...c.docs.keys(),...c.blocked,...c.added.keys()])used.set(portableKey(p),p);
 let size=0;
 for(const value of c.added.values())size+=byteLength(value);
 const unique=(group,id)=>{if(!group.includes(id))group.push(id)};
 for(const [index,f] of batch.entries()){
  checkAbort(signal);
  if(!F.valid(f.name)||f.name.includes('/')||/^(?:com|lpt)[¹²³](?:\.|$)/i.test(f.name))
   fail('Check the filename.','Revisa el nombre del archivo.',f.name);
  const type=sourceType(f.name);
  if(!type||kind!=='mixed'&&kind!==type)
   fail('Choose a compatible file.','Elige un archivo compatible.',f.name+' · '+pickerTypes[kind]);
  const png=type==='texture',geo=type==='geometry',max=png?limits.png:limits.json;
  if(!Number.isSafeInteger(f.size)||f.size<=0)fail('The file is empty or unavailable.','El archivo está vacío o no está disponible.',f.name);
  if(f.size>max)fail('File too large.','Archivo demasiado grande.',f.name+' · '+max/MiB+' MiB');
  progress(index+1,batch.length,f.name);
  if(index%8===0)await new Promise(ok=>setTimeout(ok,0));
  checkAbort(signal);
  let data;
  try{data=new Uint8Array(await f.arrayBuffer())}
  catch{fail('Could not read the file. Check access and try again.','No se pudo leer el archivo. Revisa el acceso e inténtalo de nuevo.',f.name)}
  checkAbort(signal);
  if(data.length!==f.size)fail('The file was not read completely.','No se leyó el archivo completo.',f.name);
  let text,doc;
  if(!png){
   try{text=F.decode(data);doc=decode(text)}catch{}
   if(typeof doc?.format_version!=='string'||!/^\d+\.\d+\.\d+$/.test(doc.format_version)||
      (geo?!list(doc['minecraft:geometry']).length||doc.animations!==undefined:
       !entries(doc.animations).length||doc['minecraft:geometry']!==undefined))
    fail('Expected a Bedrock model or animation file with a format version.','Se esperaba un modelo o una animación de Bedrock con versión.',f.name);
  }
  const initial=resourceName(f.name,type);
  const candidates=new Set([used.get(portableKey(initial)),...Object.keys(labels).filter(p=>labels[p]===f.name)]);
  let existing;
  for(const path of candidates){
   if(!path||sourceType(path)!==type)continue;
   const pending=additions.get(path)??c.added.get(path);
   if(png){
    if(!path.endsWith('.png'))continue;
    const bytes=pending??await readBytes(c,path);
    if(bytes&&F.dataEqual(bytes,data)){existing=path;break}
   }else if((pending??c.files.get(actual(c,path)))===text){existing=path;break}
  }
  const p=existing||nextPath(initial,used);
  if(!existing)requireBatch(c.added.size+additions.size+1,size+=data.length,limits);
  if(png){
   await image(data);unique(result.textures,p.slice(3,-4));
  }else if(geo){
   for(const g of doc['minecraft:geometry']){
    const err=A.validateGeometry(g).find(v=>v.level==='error');
    if(err)fail(...err.message,f.name);
    const id=g.description.identifier;
    if(!/^geometry\.[\w.:/-]+$/.test(id)||id.includes('..'))fail('Invalid geometry identifier.','Identificador de geometría no válido.',f.name);
    unique(result.geos,id);
   }
  }else{
   for(const [id,clip] of entries(doc.animations)){
    if(!/^animation\.[a-z0-9_.-]+$/i.test(id)||id.includes('..')||!obj(clip)||clip.bones!==undefined&&!obj(clip.bones))
     fail('Invalid animation.','Animación no válida.',id);
    unique(result.clips,id);
   }
  }
  if(!existing){
   if(!png)register(copy,p,doc);
   additions.set(p,png?data:text);used.set(portableKey(p),p);labels[p]=f.name;
  }
  if(copy.duplicates.size>c.duplicates.size||[...result.geos,...result.clips].some(id=>copy.duplicates.has(id)))
   fail('An identifier already exists. Select the project resource instead.','Ya existe un identificador. Selecciona el recurso del proyecto.',f.name);
 }
 checkAbort(signal);
 Object.assign(sources,labels);
 c.geos=copy.geos;c.clips=copy.clips;
 for(const [p,v] of additions)c.added.set(p,v);
 return result;
}

const slots=motions.map(([key])=>key);

export function missingBones(c,m,key){
 const geo=modelFor(c,m);
 if(!geo)return [];
 const names=new Set(list(geo.bones).flatMap(b=>typeof b?.name==='string'?[b.name.toLowerCase()]:[]));
 return entries(animationFor(c,key)?.bones).map(([id])=>id).filter(id=>!names.has(id.toLowerCase()));
}
// This small record travels with undo and the unsaved draft only. In particular,
// "None" is an intentional assignment, not an empty slot to fill on the next pick.
export function bindings(m){
 return m.imports??={sources:{},manual:{},choices:{},textures:[],clips:[]};
}
export function assign(m,slot,value,c,before){
 if(slots.includes(slot)&&value)checkAction(c,m,slot,value);
 before?.();
 const state=bindings(m);
 state.manual[slot]=true;
 delete state.choices[slot];
 if(slot==='texture'||slot==='geometry')m[slot]=value;
 else if(value)m.animationSlots[slot]=value;
 else delete m.animationSlots[slot];
}
function choose(ids,rank){
 let best=-1,choice;
 for(const id of ids){
  const weight=rank(id);
  if(weight>best){best=weight;choice=id}
  else if(weight===best)choice=undefined;
 }
 return choice;
}
const stem=name=>CreationFiles.slug(F.base(name||'').replace(/(?:\.geo|\.animation)?\.(png|json)$/i,''));
function links(c,model){
 return c.clients.filter(row=>row.doc[rp]?.description?.geometry?.default===model).map(row=>row.doc[rp].description);
}
export function associate(c,m,result={},previous=null){
 const state=bindings(m),{manual,choices,sources}=state;
 const unique=(a,b)=>[...new Set([...a,...(b||[])])];
 state.textures=unique(state.textures,result.textures);
 state.clips=unique(state.clips,result.clips);
 const file=path=>stem(sources[path]||path);
 const modelKey=id=>CreationFiles.slug(id.split('.').at(-1));
 const textureKey=id=>file('RP/'+id+'.png');
 const modelFile=id=>file(c.geos.get(id)?.path);
 const hasInput=(result.geos?.length||result.textures?.length||result.clips?.length);
 if(result.geos?.length)choices.geometry=result.geos;
 if(choices.geometry&&hasInput){
  const key=textureKey(m.texture),matches=new Set(state.textures.map(textureKey));
  const model=choose(choices.geometry,id=>{
   const name=modelKey(id);
   return (name===m.slug&&m.slug?8:0)+(key===name?4:0)+(matches.has(name)?2:0)+(name===modelFile(id)?1:0);
  });
  if(model){m.geometry=model;delete choices.geometry}
 }
 const model=m.geometry,builtIn=model.startsWith('@');
 const keys=new Set([modelKey(model),modelFile(model)].filter(Boolean));
 const clients=links(c,model);
 if(result.textures?.length)choices.texture=result.textures;
 if(choices.texture){
  const selected=choose(choices.texture,id=>
   (clients.some(d=>d.textures?.default===id)?8:0)+(!builtIn&&keys.has(textureKey(id))?4:0)+(textureKey(id)===m.slug?2:0));
  if(selected){m.texture=selected;delete choices.texture}
 }
 // New geometry may arrive after the texture or animation. Never replace a
 // selected clip, an existing actor's bindings or an explicitly removed clip.
 const choicesBySlot=new Map();
 for(const id of state.clips){
  const words=id.toLowerCase().split(/[._-]/);
  const slot=words.reverse().find(k=>k!=='custom'&&slots.includes(k));
  if(!slot)continue;
  if(!choicesBySlot.has(slot))choicesBySlot.set(slot,[]);
  choicesBySlot.get(slot).push(id);
 }
 for(const slot of slots){
  const current=m.animationSlots[slot];
  if(manual[slot]||previous||current&&!current.startsWith('@'))continue;
  // Only drop the starter rig's own untouched examples. An explicit selection
  // of a starter clip has the same protection as a clip from an external file.
  if(!builtIn&&current?.startsWith('@'))delete m.animationSlots[slot];
  const opts=choicesBySlot.get(slot);
  if(!opts){
   if(!previous&&builtIn&&!hasInput&&slot!=='custom'){
    const base=model==='@golem'?{walk:'@march'}:{idle:'@idle',walk:'@walk'};
    if(base[slot])m.animationSlots[slot]=base[slot];
    else if(current?.startsWith('@'))delete m.animationSlots[slot];
   }
   continue;
  }
  const clip=choose(opts,id=>{
   const name=id.split('.').at(-2),path=c.clips.get(id)?.path;
   return (clients.some(d=>d.animations?.[slot]===id)?16:0)+(!builtIn&&!missingBones(c,m,id).length?8:0)+
    (!builtIn&&keys.has(CreationFiles.slug(name))?4:0)+(!builtIn&&keys.has(file(path))?2:0)+(name===m.slug?1:0);
  });
  if(clip&&actionIssue(c,m,slot,clip)?.level!=='error'){m.animationSlots[slot]=clip;delete choices[slot]}
  else choices[slot]=opts;
 }
}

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
 if(m.geometry==='@vigia'){
  const g=A.model('geometry.'+m.namespace+'.'+m.slug);
  const head=g.bones.find(b=>b.name==='head');
  head.cubes.push({origin:[-5.5,14,-11.5],size:[11,2,9],uv:[0,16]});
  for(const x of [-4.5,2.5])head.cubes.push({origin:[x,16,-9],size:[2,8,2],uv:[40,25]});
  head.cubes.push({origin:[-1,16,-11],size:[2,10,2],uv:[25,48]});
  return g;
 }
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
// A reviewed clip joins ordinary imports in the in-memory draft. The original
// document remains immutable in c.docs/c.files until the entire plan succeeds.
export function stageClip(c,m,input){
 const {source,id,path,slot}=input;
 assertScope(c,m);
 if(slot&&!slots.includes(slot))conflict(slot);
 const {text,doc,changed}=propose(c,m,input,source?animationFor(c,source):undefined);
 const bind=!!slot&&m.animationSlots[slot]!==id;
 if(changed){
  let bytes=byteLength(text);
  for(const [other,data] of c.added)if(other!==path)bytes+=byteLength(data);
  requireBatch(c.added.size+Number(!c.added.has(path)),bytes,importLimits());
 }
 if(changed||bind){
  const imports=bindings(m);
  imports.clipScope=c.clipScope;
  if(changed){
   const before=c.files.get(actual(c,path));
   if(before===text){
    c.added.delete(path);
    if(imports.clipEdits)delete imports.clipEdits[path];
   }else{
    c.added.set(path,text);
    if(before!==undefined){
     const ids=(imports.clipEdits??={})[path]??=[];
     if(!ids.includes(id))ids.push(id);
    }
   }
   c.clips.set(id,{path,value:doc.animations[id]});
  }
  if(bind)assign(m,slot,id,c);
 }
 return {id,path,changed:changed||bind};
}
const greeter=m=>m.ai?.mode==='native'&&m.ai.preset==='npc';
export function options(m,target){
 const id=ident(m),name=m.namespace+'.'+m.slug;
 const slots=Object.fromEntries(entries(m.animationSlots).filter(([,v])=>v).map(([k,v])=>[k,v.startsWith('@')?idFor(id,k):v]));
 return {id,target,geometry:m.geometry.startsWith('@')?'geometry.'+name:m.geometry,
  texture:m.texture==='@paint'?'textures/entity/'+m.slug:m.texture,variants:m.variants,animationSlots:slots,
  effects:greeter(m)?{...m.effects,interaction:{sound:m.ai.settings.signal}}:m.effects,
  egg:m.spawnable?{base:m.eggBase,overlay:m.eggOverlay,texture:m.eggTexture}:null};
}
export const actorPath=id=>meta+'/actor2-'+id.indexOf(':')+'-'+id.replace(':','_')+'.json';
export async function aiPreset(c,preset,mode='native'){
 const {template}=await import('./entity-ai-model.js');
 const [name,slug]=({
  guardian:['Vigía','vigia'],companion:[t('Protector','Protector'),'protector'],
  flee:[t('Sprinter','Corredor'),'sprinter'],npc:[t('Greeter','Anfitrión'),'greeter'],
  merchant:[t('Baker','Panadero'),'baker'],boss:[t('Ember','Ascua'),'ember'],vehicle:[t('Rover','Explorador'),'rover']
 })[preset];
 const m={...fresh(c,'blank'),name,slug,ai:template(preset,mode),persistent:true,
  family:'mob, sb_'+preset,eggBase:'#23314d',eggOverlay:'#f3253e',float:true};
 if(preset==='guardian'){m.geometry='@vigia';m.width=1.15;m.height=1.625;m.speed=.24}
 if(preset==='boss'){m.initial=m.health=60;m.scale=1.4}
 return m;
}
function actorRecord(c,id,path){
 for(const file of [actorPath(id),sidecar(id)]){
  const value=c.docs.get(file);
  if(value?.id===id&&value.path===path&&value.format===(file===actorPath(id)?'superior-entity/2':'superior-entity/1'))
   return {file,value};
 }
 return {};
}
function applyOverlay(raw,before,after,path,log){
 const a={},b={},doc=decode(raw)?.[bp];
 if(!doc)conflict(path);
 for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
  const incoming=after[key]||{},managed=before[key]||{},current=doc[key];
  if(current!=null&&!obj(current))conflict(path+' · '+key);
  // Treat additions as insertions only, even if a hand-authored goal looks identical.
  for(const prop of Object.keys(incoming))
   if(!Object.hasOwn(managed,prop)&&Object.hasOwn(current||{},prop))conflict(path+' · '+prop);
  for(const [prop,value] of Object.entries(managed)){
   if(!equal(current?.[prop],value))conflict(path+' · '+prop);
  }
  if(current)a[key]=managed;
  b[key]=incoming;
 }
 return patch(raw,{[bp]:a},{[bp]:b},path,log);
}
export function aiResources(c,m,version,events={}){
 return {
   sound:new Set(['random.orb','random.levelup','random.pop','note.pling','mob.wolf.bark','mob.villager.yes','mob.villager.no','random.click','mob.zombie.say',...c.sounds.keys()]),
   particle:new Set(['minecraft:basic_flame_particle','minecraft:heart_particle','minecraft:basic_smoke_particle','minecraft:villager_happy','minecraft:totem_particle',...c.particles]),
   animation:new Set([...c.clips.keys(),...Object.values(options(m,version).animationSlots)]),
   event:new Set(Object.keys(events||{}))
  };
}
// The journal protects the bytes it writes. Also protect files read by the
// behavior planner and consumers which could be added while reviewing a plan.
const behaviorGuards=new WeakMap();
async function checkConsumers(c,guard){
 const {runtime,entry,table,actor,changes}=guard;
 if(!runtime&&!table)return;
 const fs=c.pr.fileSystem;
 const shared=p=>fail('Another file uses this behavior resource. Check its references before changing it.',
  'Otro archivo usa este recurso del comportamiento. Revisa sus referencias antes de cambiarlo.',p);
 const scripts=new Set();
 if(runtime){
  scripts.add(F.key(runtime));
  if(changes.get(entry)===null)scripts.add(F.key(entry));
 }
 function checkScript(p,raw){
  if(!scripts.size||p===runtime||!raw)return;
  if(p===entry){
   // Allow only the exact import already verified by scriptPlan. A second
   // import, including one through another module, keeps the runtime shared.
   const depth=p.split('/').length-3;
   const link=(depth?'../'.repeat(depth):'./')+runtime.slice('BP/scripts/'.length);
   raw=raw.split(/\r?\n/).filter(line=>line!=='import '+JSON.stringify(link)+'; // Superior Bridge').join('\n');
  }
  if(![...scripts].some(path=>F.key(raw).includes(F.base(path).slice(0,-3))))return;
  const refs=globalThis.ScriptDetect?.refs(raw);
  if(!refs||refs.unsafe)conflict(p);
  for(const {specifier} of refs){
   const path=F.parent(p).split('/');
   for(const part of specifier.replaceAll('\\','/').split(/[?#]/)[0].split('/')){
    if(part==='..')path.pop();
    else if(part&&part!=='.')path.push(part);
   }
   const target=F.key(path.join('/'));
   if(scripts.has(target)||scripts.has(target+'.js')||scripts.has(target.replace(/\.ts$/,'.js')))shared(p);
  }
 }
 function usesTable(value){
  if(!value||typeof value!=='object')return false;
  return Object.entries(value).some(([k,v])=>(k==='table'||k==='trade_table')&&typeof v==='string'&&
   F.key(v.replaceAll('\\','/').replace(/^\.\//,''))===F.key(table.slice(3))||usesTable(v));
 }
 let count=0;
 async function walk(label){
  for(const h of await fs.readdir(actual(c,label),{withFileTypes:true})){
   const p=label+'/'+h.name;
   if(++count>50000||!F.valid(p))conflict(p);
   if(count%48===0)await new Promise(ok=>setTimeout(ok,0));
   if(h.kind==='directory'){await walk(p);continue}
   const script=p.startsWith('BP/scripts/');
   if(script?!/\.[cm]?[jt]s$/i.test(p):!bt(p))continue;
   const file=await h.getFile();
   if(file.size>F.limit.one)conflict(p);
   const raw=F.decode(await file.arrayBuffer());
   if(script)checkScript(p,raw);
   else{
    // Include any hand-authored component groups on the edited actor.
    const doc=decode(p===actor&&changes.has(p)?changes.get(p):raw);
    if(!doc)conflict(p);
    if(usesTable(doc))shared(p);
   }
  }
 }
 if(runtime)await walk('BP/scripts');
 if(table)await walk('BP/entities');
}
async function stageAI(c,m,previous,result){
 const {id,path,changes,log}=result,old=previous?.m?.ai,g=m.ai;
 if(!g&&!old)return;
 const guard={actor:path,changes,inputs:new Map()};
 const watch=p=>guard.inputs.set(p,c.files.get(p)??null);
 watch(actual(c,path));
 if(previous?.recordPath)watch(previous.recordPath);
 const [{validate},{nativeParts,scriptPlan,tradePlan,overlaps}]=await Promise.all([import('./entity-ai-model.js'),import('./entity-ai-output.js')]);
 const doc=decode(changes.get(path)??c.files.get(actual(c,path)));
 if(g){
  const clash=overlaps(m);
  if(clash.length)fail('Open Behavior and resolve the overlapping goals.','Abre Comportamiento y resuelve las tareas que se superponen.',clash.join(', '));
  const version=doc.format_version;
  const resources=aiResources(c,m,version,doc[bp].events);
  const error=validate(g,{version,speed:m.speed,mode:m.mode,navigation:!!doc[bp].components?.['minecraft:navigation.walk'],resources}).find(x=>x.level==='error');
  if(error){
   if(error.code==='missing')fail('Choose another resource in Behavior. Missing','Elige otro recurso en Comportamiento. Falta',error.detail);
   if(error.code==='version')fail('Choose a compatible behavior or a project at least this recent','Elige un comportamiento compatible o un proyecto desde esta versión',error.detail);
   fail('Check the highlighted rules in Behavior before saving.','Revisa las reglas marcadas en Comportamiento antes de guardar.',error.detail);
  }
 }
 const raw=changes.get(path)??c.files.get(actual(c,path));
 const next=applyOverlay(raw,nativeParts(old,id,previous?.m),nativeParts(g,id,m),path,log);
 if(next!==raw)changes.set(path,next);
 const was=tradePlan(old,id),now=tradePlan(g,id);
 if(was||now){
  const loc=(was||now).path,found=c.files.get(actual(c,loc));
  if(was?found!==was.text:found!==undefined)conflict(loc);
  watch(actual(c,loc));
  if(was?.text!==now?.text){
   changes.set(loc,now?.text??null);
   if(was)guard.table=loc;
  }
 }
 if(g?.mode==='script'||old?.mode==='script'){
  const read=async p=>{
   if(!c.files.has(p)){
    const handle=c.scriptHandles?.get(p);
    if(!handle){watch(p);return null}
    const file=await handle.getFile();
    if(file.size>F.limit.one)conflict(p);
    c.files.set(p,F.decode(await file.arrayBuffer()));
   }
   const raw=c.files.get(p);
   if(typeof raw!=='string')conflict(p);
   watch(p);
   return new TextEncoder().encode(raw);
  };
  const planned=await scriptPlan({graph:g,previous:old,id,pr:c.pr,read});
  for(const op of planned.changes){
   const label=canonical(c,op.path);
   if(!label.startsWith('BP/')||changes.has(label))conflict(op.path);
   changes.set(label,op.after===null?null:F.decode(op.after));
  }
  result.scriptConsent=!!planned.changes.length;
  if(old?.mode==='script'){
   const runtime='BP/scripts/superior_ai/'+id.indexOf(':')+'-'+id.replace(':','_')+'.js';
   if(changes.has(runtime)){
    guard.runtime=runtime;
    guard.entry='BP/'+c.docs.get('BP/manifest.json').modules.find(v=>v.type==='script').entry;
   }
  }
 }
 await checkConsumers(c,guard);
 return guard;
}
function sidecar(id){return meta+'/actor-'+id.replace(':','_')+'.json'}
function lang(c,key){
 const text=c.files.get(c.rp+'/texts/en_US.lang');
 return text?.split(/\r?\n/).find(line=>line.trimStart().startsWith(key+'='))?.split('=').slice(1).join('=').split('##')[0].trim()||'';
}
export async function existing(c,row){
 const id=row.id,[namespace,slug]=id.split(':'),clients=c.clients.filter(x=>x.id===id);
 const client=clients.length===1?clients[0]:null,d=client?.doc[rp].description;
 const {value:record,file:recordPath}=actorRecord(c,id,row.path);
 const file=c.files.get(actual(c,row.path));
 const known=!!record;
 const trusted=known&&record.hash===await hash(file);
 const template=(trusted||record?.ai)&&R.templates.some(x=>x.id===record.template)?record.template:'blank';
 const m=fresh(c,template);
 let base=row.doc;
 if(record?.ai){
  const {nativeParts}=await import('./entity-ai-output.js');
  const {validate}=await import('./entity-ai-model.js');
  if(validate(record.ai).some(x=>x.level==='error'))conflict(recordPath);
  base=JSON.parse(JSON.stringify(row.doc));
  const parts=nativeParts(record.ai,id,{...record.fields,name:lang(c,'entity.'+id+'.name')||slug});
  for(const [part,keys] of entries(parts))for(const k of Object.keys(keys))
   if(base[bp]?.[part])delete base[bp][part][k];
  m.ai=JSON.parse(JSON.stringify(record.ai));
 }
 Object.assign(m,R.read(base),{template,slug,namespace,name:lang(c,'entity.'+id+'.name')||slug,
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
  if(f.dimension)continue; // Keep the precise committed pack values, even with an older sidecar.
  const v=record.fields[f.key];if(['boolean','number','string'].includes(typeof v)&&typeof v===typeof m[f.key])m[f.key]=v;
 }
 if(greeter(m)){
  m.interact=false;
  if(m.effects.interaction?.sound===m.ai.settings.signal&&!m.effects.interaction.particle)delete m.effects.interaction;
 }
 return {m,row,client,known,trusted,recordPath,sourceHash:await hash(file)};
}
function behavior(m,target,old){
 const opts=options(m,target);
 // Reuse the synchronized interaction property and its two-second reset.
 // Bedrock play_sound requires an actor event name, not a sound definition ID.
 const doc=R.build(greeter(m)?{...m,interact:true}:m,opts.id,target,{preserveVersion:!!old});
 if(greeter(m)){
  const greeting=doc[bp].components['minecraft:interact'].interactions[0];
  const filters=greeting.on_interact.filters;
  filters.all_of=filters.all_of.filter(f=>f.test!=='has_equipment');
  greeting.interact_text='action.interact.talk';
 }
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
 const binding=actionIssue(c,m);
 if(binding)issues.push(binding);
 if(m.effects.interaction&&(m.effects.interaction.sound||m.effects.interaction.particle)&&!m.interact)
  error('Enable item interaction before adding its effect.','Activa la interacción con objetos antes de añadir su efecto.');
 if(Object.keys(m.imports?.choices||{}).length)error('Choose the matching resources before saving.','Elige los recursos correspondientes antes de guardar.');
 const geo=modelFor(c,m);
 if(geo)issues.push(...A.validateGeometry(geo));
 else if(!previous||previous.m.geometry!==m.geometry)error('Choose an available model.','Elige un modelo disponible.');
 else warn('The geometry may come from another pack.','La geometría puede proceder de otro paquete.');
 if(geo){
  for(const [slot,key] of entries(m.animationSlots)){
   if(!key)continue;
   const clip=animationFor(c,key);
   if(!clip&&previous?.m.animationSlots[slot]!==key)error('Missing animation · '+key,'Falta la animación · '+key);
   const missing=missingBones(c,m,key);
   if(missing.length)warn(slot+' · Missing bones · '+missing.join(', '),slot+' · Faltan huesos · '+missing.join(', '));
  }
 }
 for(const k of [m.geometry,...Object.values(m.animationSlots)])if(c.duplicates.has(k))error('Duplicate resource · '+k,'Recurso duplicado · '+k);
 if(!previous&&!m.texture)error('Choose a texture.','Elige una textura.');
 issues.push(...A.limitations(options(m,target)));
 return issues;
}
export function prepare(c,m,previous){
 assertScope(c,m);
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
  if(/^RP\/animations\/.+\.jsonc?$/i.test(p)&&c.files.has(actual(c,p))){
   if(!F.valid(p)||changes.has(p))conflict(p);
   reviewClip(c,m,p,data,log);
   if(data!==c.files.get(actual(c,p)))changes.set(p,data);
   continue;
  }
  if(!isPng(p)&&!/^RP\/(?:models\/entity\/[^/]+\.geo|animations\/.+)\.json$/i.test(p))conflict(p);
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
// Retain immutable text references to the actual reviewed outputs. A caller
// may append a template row, but may not replace the reviewed RP bindings.
const clipGuards=new WeakMap();
const motionRows=rows=>rows.filter(r=>/^RP\/(?:entity|animations|animation_controllers)\//.test(r.label));
export async function plan(c,m,previous,paintBytes){
 const result=prepare(c,m,previous),{changes,id,path}=result;
 if(m.texture==='@paint'){
  const dest='RP/'+options(m).texture+'.png';
  if(!safePNG(paintBytes)||changes.has(dest)||c.handles.has(dest))conflict(dest);
  changes.set(dest,paintBytes);
 }
 // Pure RP clip edits must never rewrite a sidecar or regenerate behavior
 // scripts (including a manually extended Vigía). Keep all previous guards
 // for edits that actually involve behavior, textures or actor settings.
 const settings=({imports,animationSlots,...rest})=>rest;
 const motion=!!previous&&([...changes.keys()].some(p=>p.startsWith('RP/animations/'))||
   !equal(m.animationSlots,previous.m.animationSlots));
 const onlyMotion=motion&&equal(settings(m),settings(previous.m))&&[...changes.keys()].every(p=>p.startsWith('RP/'));
 const guard=onlyMotion?null:await stageAI(c,m,previous,result);
 const v2=!!m.ai||previous?.recordPath===actorPath(id)||(!previous&&c.files.has(sidecar(id)));
 const metaFile=v2?actorPath(id):sidecar(id),fields=Object.fromEntries(R.fields.map(f=>[f.key,m[f.key]]));
 const source=changes.get(path)??c.files.get(actual(c,path));
 if(!onlyMotion&&(!previous||previous.known||m.ai)){
  if(c.files.has(metaFile)&&previous?.recordPath!==metaFile)conflict(metaFile);
  if(previous?.recordPath&&previous.recordPath!==metaFile)changes.set(previous.recordPath,null);
  const record=json({format:v2?'superior-entity/2':'superior-entity/1',id,path,template:m.template,fields,hash:await hash(source),...(v2?{ai:m.ai??null}:{})});
  if(record!==c.files.get(metaFile))changes.set(metaFile,record);
 }
 const rows=[];
 for(const [label,text] of changes){
  const p=actual(c,label);
  if(!F.valid(p)||text===undefined||c.files.get(p)===null)conflict(p);
  rows.push({path:p,label,text,before:c.files.get(p)??null});
 }
 if(!rows.length)fail('No changes to save.','No hay cambios para guardar.');
 if(guard)behaviorGuards.set(rows[0],guard);
 const outputs=motionRows(rows);
 if(outputs.length)clipGuards.set(rows[0],outputs.map(({path,label,text})=>({path,label,text})));
 return {...result,rows};
}
export async function commit(c,rows){
 // Only roots from the active project and approved sidecar directory are eligible.
 if(c.pr.app&&(c.pr.app.project!==c.pr||c.pr.app.isNoProjectSelected))conflict(c.pr.name);
 if(c.target!==c.pr.config.get().targetVersion||c.bp!==CreationFiles.root(c.pr,'BP')||c.rp!==CreationFiles.root(c.pr,'RP'))conflict(c.pr.name);
 const guard=behaviorGuards.get(rows[0]);
 if(guard){
  await checkConsumers(c,guard);
  for(const [p,raw] of guard.inputs)if(!J.same(await J.current(c.pr,p),raw))conflict(p);
  if(c.pr.app&&(c.pr.app.project!==c.pr||c.pr.app.isNoProjectSelected))conflict(c.pr.name);
 }
 const clips=clipGuards.get(rows[0]);
 if(clips||motionRows(rows).length){
  await verifyClips(c);
  const next=motionRows(rows);
  if(!clips||next.length!==clips.length||clips.some(({path,label,text},i)=>
    next[i].path!==path||next[i].label!==label||next[i].text!==text))conflict(c.rp);
 }
 return J.commit(c.pr,{files:c.files,dirs:c.dirs,roots:[c.bp,c.rp,meta]},rows,rows.map(r=>r.path));
}
export function templateRow(c,m,title){
 checkAction(null,m);
 for(const f of R.fields)if(f.dimension&&!R.dimension(f.key,m[f.key]).valid)
  fail('Review the collision size and scale.','Revisa la colisión y la escala.',f.key);
 const slug=CreationFiles.slug(title),path=meta+'/template-'+slug+'.json';
 if(!slug||!title.trim()||title.length>60||c.files.has(path))conflict(path);
 const {imports,...model}=m;
 const value={format:'superior-entity-template/1',title,model:{...model,name:'',slug:''}};
 return {path,label:path,before:null,text:json(value)};
}
export const projectPath=actual;
export function allowedPath(c,p){return F.valid(p)&&c.files.has(actual(c,p))&&relevant(p)}

export function setAssets(c,added,m){
 assertScope(c,m);
 // Rebuild the overlay on an isolated index. Undo of an edit to a disk
 // clip must restore its old entry, not remove it as if it were an import.
 const next={geos:new Map(),clips:new Map(),duplicates:new Set()};
 for(const [path,doc] of c.docs)if(!added.has(path))register(next,path,doc);
 for(const [path,data] of added)if(typeof data==='string'){
  const doc=decode(data);if(!doc)conflict(path);
  if(c.files.has(actual(c,path))&&m)reviewClip(c,m,path,data);
  register(next,path,doc);
 }
 for(const id of next.duplicates)if(!c.duplicates.has(id))conflict(id);
 Object.assign(c,next,{added});
}
export function fromTemplate(c,input){
 const m=fresh(c,input.template);
 if(obj(input.ai))m.ai=JSON.parse(JSON.stringify(input.ai));
 for(const f of R.fields)if(typeof input[f.key]===typeof m[f.key])m[f.key]=input[f.key];
 for(const k of ['geometry','texture','eggName','eggBase','eggOverlay','eggTexture'])if(typeof input[k]==='string')m[k]=input[k];
 m.variants=list(input.variants).filter(x=>typeof x==='string');
 for(const [k,v] of entries(input.effects))if(['spawn','movement','attack','death','idle','hurt','interaction'].includes(k)&&obj(v))m.effects[k]=v;
 m.animationSlots=Object.fromEntries(entries(input.animationSlots).filter(([k,v])=>slots.includes(k)&&typeof v==='string'));
 // A template carries both positive choices and intentional empty slots.
 for(const k of slots)bindings(m).manual[k]=true;
 bindings(m).manual.texture=true;
 return m;
}
// Drafts, including uncommitted imports, never enter web storage or pack output.
export async function draft(pr,value,actor,session){
 const db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('superior.entity.drafts',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('session');
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 });
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('session',value===undefined?'readonly':'readwrite');
   const store=tx.objectStore('session'),scope=[pr.projectPath,pr.bpUuid||pr.name];
   if(actor==='*'){
    const list=store.getAllKeys();
    tx.oncomplete=()=>resolve(list.result.map(k=>JSON.parse(k)).filter(k=>k[0]===scope[0]&&k[1]===scope[1]&&k[2]==='behavior').map(k=>k[3]));
    tx.onabort=()=>reject(tx.error);return;
   }
   const key=JSON.stringify(actor?[...scope,'behavior',actor]:scope);
   // Switching to a behavior draft may leave the same editing session
   // under its original key. Retire only that session, in this transaction.
   if(actor&&session&&value!==undefined){
    const previousKey=JSON.stringify(scope),old=store.get(previousKey);
    old.onsuccess=()=>{if(old.result?.session===session)store.delete(previousKey)};
   }
   const req=value===undefined?store.get(key):value===null?store.delete(key):store.put(value,key);
   tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);
  });
 }finally{db.close()}
}
