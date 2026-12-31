// Superior Bridge • IMe and hirxs • GPL-3.0
// Read-only, with separate reviewable edit plans. Use the editor's own pinned JSONC visitor.
import {visit} from './assets/jsoncParser-9d3282e2.js';
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const entries=x=>obj(x)?Object.entries(x):[];
const list=x=>Array.isArray(x)?x:[];
const block='minecraft:block',geom='minecraft:geometry',mat='minecraft:material_instances',cube='minecraft:geometry.full_block';
const docs='https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/';
const blocksURL=docs+'blocksjsonfilestructure',geometryURL=docs+'blockcomponents/minecraftblock_geometry';
const imageExt=/\.(png|tga|jpg|jpeg)$/i;
const faces=['north','south','east','west','up','down'];
const label=(en,es)=>globalThis.SuperiorBedrock?.translate?.(en,es)??(globalThis.BridgeLocale?.code==='es'?es:en);
const key=p=>JSON.stringify(p), wait=()=>new Promise(r=>setTimeout(r,0));
const limit=2*1024*1024;
const number=v=>String(v).split('.').reduce((n,x)=>n*1000+Number(x),0);
const version=v=>typeof v==='string'&&/^[1-9]\d{0,2}\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})$/.test(v);
// Retain only bounded, document-local work for the lifetime of the cached AST.
// References, duplicate IDs and proposed edits are resolved against each fresh scan.
const localChecks=new WeakMap();
export function parse(text){
 const spans=new Map(),stack=[],errors=[],comments=[];
 let doc;
 function start(value,offset,length,line,column){
  if(stack.length>128||spans.size>80000)throw RangeError('depth');
  const parent=stack.at(-1);
  let path=[];
  if(parent){
   const k=Array.isArray(parent.value)?parent.value.length:parent.name;
   path=parent.path.concat(k);
   if(Object.hasOwn(parent.value,k))errors.push({line:line+1,column:column+1,code:'duplicate.key',component:k});
   parent.value[k]=value;
  }else doc=value;
  const loc={start:offset,end:offset+length,line:line+1,column:column+1};
  if(parent?.property!==undefined)loc.property=parent.property;
  spans.set(key(path),loc);
  if(typeof value==='object'&&value)stack.push({value,path,loc});
 }
 function end(offset,length){if(stack.length)stack.pop().loc.end=offset+length}
 visit(text.replace(/^\uFEFF/,' '),{
  onArrayBegin:(...args)=>start([],...args),onObjectBegin:(...args)=>start(Object.create(null),...args),
  onObjectProperty:(name,property)=>{if(stack.length)Object.assign(stack.at(-1),{name,property})},
  onLiteralValue:start,onObjectEnd:end,onArrayEnd:end,onComment:(a,b)=>comments.push([a,a+b]),
  onError:(n,offset,size,line,column)=>errors.push({code:'json',line:line+1,column:column+1,component:'JSONC '+n})
 },{allowTrailingComma:true});
 return {doc,spans,errors,comments};
}
// Never reserialize a project. Replace only exact source spans. Reject overlapping
// edits and rerun the parser before returning a candidate to the transaction journal.
// Project Diagnostics proposes a local change. It never rewrites an imported
// block or enables an experiment. Keep sibling fields and JSONC comments.
// A Molang offset counts decoded characters. Translate it back into the
// original JSON string, including escaped quotes and Unicode escapes.
function stringOffset(text,loc,index){
 let i=loc.start+1;
 for(let n=0;n<index;n++){
  if(i>=loc.end-1)throw Error('changed');
  i+=text[i]!=='\\'?1:text[i+1]==='u'?6:2;
 }
 return i;
}
// Only a comma token separates JSONC members. Never let a pattern backtrack
// into a line comment or read past the containing object.
function separator(text,parsed,at,until){
 for(const [start,end] of parsed.comments){
  if(end<=at)continue;
  if(start>=until||/\S/.test(text.slice(at,start)))break;
  at=end;
 }
 while(at<until&&/\s/.test(text[at]))at++;
 return at<until&&text[at]===','?at:-1;
}
function removeProperty(text,parsed,path,keepComments=false){
 const loc=parsed.spans.get(key(path));
 if(loc?.property===undefined)return;
 let start=loc.property,end=loc.end;
 const parent=path.slice(0,-1);
 const comma=separator(text,parsed,end,parsed.spans.get(key(parent)).end-1);
 if(comma>=0)end=comma+1;
 else {
  // The preceding sibling may have a trailing comment before the comma.
  const container=parent.reduce((v,k)=>v?.[k],parsed.doc);
  const prev=Object.keys(container).map(k=>parsed.spans.get(key(parent.concat(k))).end)
   .filter(n=>n<start).sort((a,b)=>b-a)[0];
  if(prev===undefined)return;
  start=separator(text,parsed,prev,start);
  if(start<0)return;
 }
 const comments=parsed.comments.filter(([x,y])=>x<end&&y>start);
 if(comments.length&&!keepComments)return;
 const line=text.includes('\r\n')?'\r\n':'\n';
 const after=comments.map(([a,b])=>text.slice(a,b)+(text[a+1]==='/'?line:' ')).join('');
 return {start,end,old:text.slice(start,end),after,path,source:text};
}
function editFor(text,parsed,fix){
 if(!fix||parsed.errors.length)return;
 if(fix.enable)return {placement:fix,source:text};
 if(fix.remove)return removeProperty(text,parsed,fix.path);
 const loc=parsed.spans.get(key(fix.path));
 if(!loc)return;
 if(fix.replacement){
  const start=stringOffset(text,loc,fix.start),end=stringOffset(text,loc,fix.start+fix.raw.length);
  return {start,end,old:text.slice(start,end),after:fix.replacement,path:fix.path,source:text};
 }
 const {start,end}=loc,old=text.slice(start,end);
 let after=fix.path.at(-1)==='ambient_occlusion'&&fix.value===1?'1.0':JSON.stringify(fix.value);
 const inner=parsed.spans.get(key([...fix.path,'tags']));
 const hit=parsed.comments.filter(([x])=>x>=start&&x<end);
 if(inner&&Array.isArray(fix.value)){
  if(hit.some(([x])=>x<inner.start||x>=inner.end))return;
  after=text.slice(inner.start,inner.end);
 }else if(old.startsWith('[')&&obj(fix.value)&&Object.hasOwn(fix.value,'min')&&Object.hasOwn(fix.value,'max')){
  const [a,b]=[0,1].map(i=>parsed.spans.get(key([...fix.path,i])));
  if(!a||!b)return;
  after='{'+text.slice(start+1,a.start)+'"min": '+text.slice(a.start,b.start)+'"max": '+text.slice(b.start,end-1)+'}';
 }else if(hit.length)return;
 if(!after||old===after)return;
 return {start,end,old,after,path:fix.path,source:text};
}
// Insert at the opening brace so trailing commas and comments on the existing
// members can remain byte-for-byte intact. Refuse to shadow existing fields.
function insert(text,parsed,path,fields){
 const value=path.reduce((v,k)=>v?.[k],parsed.doc),loc=parsed.spans.get(key(path));
 if(!obj(value)||!loc||parsed.errors.length||!Object.keys(fields).length||
    Object.keys(fields).some(k=>Object.hasOwn(value,k)))return;
 const start=loc.start+1,nonempty=Object.keys(value).length>0;
 const line=text.includes('\r\n')?'\r\n':'\n';
 const pretty=text.includes('\n'),indent=/\n([ \t]+)"/.exec(text)?.[1]||'  ';
 const parent=/^[ \t]*/.exec(text.slice(text.lastIndexOf('\n',loc.start)+1,loc.start))[0];
 const prefix=pretty?line+parent+indent:'';
 const additions=Object.entries(fields).map(([k,v])=>JSON.stringify(k)+': '+
  JSON.stringify(v,null,pretty?indent:0).replaceAll('\n',()=>line+parent+indent));
 const after=prefix+additions.join(','+prefix)+(nonempty?',':pretty&&!text.slice(start,loc.end-1).includes('\n')?line+parent:'');
 return {start,end:start,old:'',after,path,source:text};
}
function replaceSpans(text,edits,start=0,end=text.length){
 let last=end;
 const parts=[];
 for(const e of edits.sort((a,b)=>b.start-a.start)){
  if(e.start<start||e.end>last||e.start===last||text.slice(e.start,e.end)!==e.old)throw Error('changed');
  parts.push(text.slice(e.end,last),e.after);
  last=e.start;
 }
 parts.push(text.slice(start,last));
 return parts.reverse().join('');
}
// Resolve selected moves and additions by destination before touching offsets.
// Keep every other property, comment and unaffected source token verbatim.
function placementEdit(text,parsed,fixes){
 const path=fixes[0].path,traits=path.reduce((v,k)=>v?.[k],parsed.doc);
 if(traits!==undefined&&!obj(traits))throw Error('conflict');
 const groups=new Map(),edits=[],fields={};
 function group(name){
  if(!groups.has(name)){
   const value=traits?.[name],states=value?.enabled_states;
   if(value!==undefined&&!obj(value)||states!==undefined&&
      (!Array.isArray(states)||states.some(s=>typeof s!=='string')))throw Error('conflict');
   groups.set(name,{value,states,drop:new Set(),add:new Set()});
  }
  return groups.get(name);
 }
 for(const {enable,trait,from} of fixes){
  const {add}=group(trait);
  if(add.has(enable))throw Error('changed');
  add.add(enable);
  if(from)group(from).drop.add(enable);
 }
 const span=(start,end,after)=>edits.push({start,end,old:text.slice(start,end),after});
 for(const group of groups.values()){
  group.next=(group.states||[]).filter(s=>!group.drop.has(s));
  for(const state of [...group.add].sort())if(!group.next.includes(state))group.next.push(state);
 }
 for(const [name,group] of groups){
  if(group.next.length)continue;
  // Removing an offset or an unknown field would discard user data.
  if(!group.value||Object.keys(group.value).length!==1)throw Error('conflict');
  const target=fixes.find(f=>f.from===name).trait,traitPath=path.concat(name);
  if(!traits[target]){
   // Reuse this object's spans for the new trait, including its final states.
   const loc=parsed.spans.get(key(traitPath));
   const token=/^"(?:[^"\\]|\\.)*"/.exec(text.slice(loc.property))?.[0];
   if(!token)throw Error('conflict');
   span(loc.property,loc.property+token.length,JSON.stringify(target));
   group.next=groups.get(target).next;
   groups.delete(target);
  }else{
   const remove=removeProperty(text,parsed,traitPath,true);
   if(!remove)throw Error('conflict');
   edits.push(remove);
   groups.delete(name);
  }
 }
 for(const name of [...groups.keys()].sort()){
  const {value,states,next}=groups.get(name);
  const traitPath=path.concat(name),arrayPath=traitPath.concat('enabled_states');
  if(!value){
   fields[name]={enabled_states:next};
  }else if(!states){
   edits.push(insert(text,parsed,traitPath,{enabled_states:next}));
  }else{
   // Keep comments and separators in place, even when a state is moved.
   const loc=parsed.spans.get(key(arrayPath));
   for(let i=0;i<states.length;i++){
    const slot=parsed.spans.get(key(arrayPath.concat(i)));
    if(i<next.length){
     if(states[i]!==next[i])span(slot.start,slot.end,JSON.stringify(next[i]));
    }else{
     const previous=parsed.spans.get(key(arrayPath.concat(i-1)));
     const comma=text.slice(previous.end,slot.start).replace(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,s=>' '.repeat(s.length)).indexOf(',');
     if(comma<0)throw Error('conflict');
     span(previous.end+comma,previous.end+comma+1,'');
     span(slot.start,slot.end,'');
    }
   }
   if(next.length>states.length){
    const at=states.length?parsed.spans.get(key(arrayPath.concat(states.length-1))).end:loc.start+1;
    span(at,at,(states.length?', ':'')+next.slice(states.length).map(v=>JSON.stringify(v)).join(', '));
   }
  }
 }
 if(!traits)return insert(text,parsed,path.slice(0,-1),{traits:fields});
 if(Object.keys(fields).length)edits.push(insert(text,parsed,path,fields));
 const {start,end}=parsed.spans.get(key(path));
 return {start,end,path,old:text.slice(start,end),after:replaceSpans(text,edits,start,end)};
}
// Subtract selected repairs from the pre-existing error multiset. A repeated
// or new error fails the entire proposal. Unrelated prior findings may remain.
function validate(before,after,items){
 const id=x=>key([x.code,x.component,x.code==='block.placement.trait'?null:x.keys||x.path,
  x.code==='block.placement.value'?x.message:null]);
 const counts=new Map();
 for(const issue of SuperiorBedrock.inspect(before)){
  if(issue.severity==='error')counts.set(id(issue),(counts.get(id(issue))||0)+1);
 }
 for(const row of items)if(row.severity==='error')counts.set(id(row),(counts.get(id(row))||0)-1);
 for(const row of SuperiorBedrock.inspect(after)){
  if(row.severity!=='error')continue;
  const k=id(row),left=counts.get(k)||0;
  if(left<=0)throw Error('conflict');
  counts.set(k,left-1);
 }
}
export function plan(files,selected,preview){
 const out=new Map();
 for(const item of selected){
  if(!item.edit)continue;
  if(!out.has(item.path))out.set(item.path,[]);
  out.get(item.path).push(item);
 }
 return [...out].map(([path,items])=>{
  try{
   const source=files.get(path),fixes=[],edits=[];
   for(const {edit} of items){
    if(typeof source!=='string'||edit.source!==undefined&&edit.source!==source)throw Error('changed');
    if(edit.placement)fixes.push(edit.placement);
    else edits.push(edit);
   }
   // Card editors also use the byte-span writer. They validate their own
   // final documents, including state references and combination limits.
   const before=fixes.length||items.some(row=>row.code)?parse(source):null;
   if(before?.errors.length)throw Error('invalid');
   if(fixes.length)edits.push(placementEdit(source,before,fixes));
   const text=replaceSpans(source,edits),after=parse(text);
   if(after.errors.length)throw Error('invalid');
   if(before)validate(before.doc,after.doc,items);
   // Match the placement workshop. A relocation can legitimately preserve
   // a legacy count, and imported traits can have an unknown cardinality.
   const combinations=globalThis.BedrockBasics?.block?.combinations;
   if(fixes.length&&combinations){
    const prior=combinations(before.doc[block].description);
    const count=combinations(after.doc[block].description);
    if(Number.isFinite(prior)&&Number.isFinite(count)&&count>65536&&count>prior)
     throw Object.assign(Error('combinations'),{count});
   }
   preview?.(path,edits.reverse());
   return {path,text};
  }catch(error){
   error.path=path;
   throw error;
  }
 });
}
function abort(signal){if(signal?.aborted)throw new DOMException('Cancelled','AbortError')}
// Diagnostics read editor text. Delivery requires a saved, unchanged revision,
// because production plugins read files from the project filesystem.
function openChanges(pr){
 const changed=new Map(),base=pr.absolutePath?.('')?.replace(/\/?$/,'/')
 for(const system of pr.tabSystems||[])for(const tab of system.tabs?.value||[]){
  if(!tab?.isUnsaved||tab.isForeignFile)continue
  const path=tab.getPath?.()
  if(typeof path!=='string'||!base||!path.startsWith(base))continue
  const rel=path.slice(base.length)
  if(changed.has(rel))throw Error('changed')
  changed.set(rel,tab)
 }
 return changed
}
export async function fingerprint(file,signal){
 const parts=[]
 for(let offset=0;offset<file.size;offset+=4194304){
  abort(signal)
  const data=await file.slice(offset,offset+4194304).arrayBuffer()
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',data))
  parts.push(Array.from(hash,x=>x.toString(16).padStart(2,'0')).join(''))
 }
 return file.size+':'+parts.join('.')
}
export async function snapshot(pr,{signal,progress=()=>{},delivery=false}={}){
 const fs=pr.fileSystem,files=new Map(),dirs=new Set(),skipped=new Set();
 const bp=CreationFiles.root(pr,'BP'),rp=CreationFiles.root(pr,'RP');
 const roots=[...new Set([bp,rp].filter(Boolean))];
 const config=JSON.parse(JSON.stringify(pr.config.get()));
 const fingerprints=new Map(),dirty=new Set(),buffers=openChanges(pr);
 const definitions=globalThis.SuperiorDefinitions?.current;
 if(delivery&&fs.readFile){
  const file=await fs.readFile('config.json')
  fingerprints.set('config.json',await fingerprint(file,signal))
 }
 // Additional explicitly configured packs are independent scopes. Never
 // enumerate unrelated project folders or infer packs from a device path.
 for(const candidate of [...list(config.packs?.behaviorPack),...list(config.packs?.behaviorPacks)]){
  if(typeof candidate!=='string')continue;
  const name=candidate.replace(/^\.\//,'').replace(/\/$/,'');
  if(ScriptFiles.valid(name)&&!roots.includes(name)&&!name.startsWith('builds/')&&await fs.fileExists(name+'/manifest.json'))roots.push(name);
 }
 if(!roots.length)throw Error('project');
 let size=0,count=0,tick=performance.now();
 async function scan(dir){
  abort(signal);
  if(dir.split('/').length>48)throw Error('limit');
  dirs.add(dir);
  for(const h of await fs.readdir(dir,{withFileTypes:true})){
   abort(signal);
   if(++count>50000)throw Error('limit');
   if(count%32===0&&performance.now()-tick>9){progress(count);await wait();tick=performance.now()}
   if(/[\\/]/.test(h.name)||['.','..'].includes(h.name))throw Error('unsafe');
   const p=dir+'/'+h.name;
   if(h.kind==='directory'){await scan(p);continue}
   files.set(p,null);
   const text=/\.(?:jsonc?|lang|js|ts|material)$/i.test(p)
   if(!text&&!delivery)continue;
   try{
    const f=await h.getFile();
    if(!text){fingerprints.set(p,await fingerprint(f,signal));continue}
    if(f.size>limit||size+f.size>64*1024*1024){
     skipped.add(p)
     if(delivery)fingerprints.set(p,await fingerprint(f,signal))
     continue
    }
    size+=f.size;
    const bytes=await f.arrayBuffer()
    files.set(p,ScriptFiles.decode(bytes));
    if(delivery)fingerprints.set(p,await fingerprint(new Blob([bytes]),signal))
   }catch(e){abort(signal);if(delivery)throw Object.assign(Error("changed"),{path:p});skipped.add(p)}
  }
 }
 for(const root of roots)await scan(root);
 for(const [p,tab] of buffers){
  if(!files.has(p)&&p!=='config.json'&&!roots.some(r=>p.startsWith(r+'/')))continue
  dirty.add(p)
  if(p==='config.json')continue
  try{
   const model=tab.editorModel
   const text=model&&!model.isDisposed?.()?model.getValue():await (await tab.getFile()).text()
   if(typeof text!=='string'||text.length>limit||size+text.length>64*1024*1024)throw Error('limit')
   size+=text.length
   files.set(p,text);skipped.delete(p)
  }catch{skipped.add(p);files.set(p,null)}
 }
 abort(signal)
 return {roots,files,dirs,skipped,bp,rp,config,dirty,definitions,fingerprints,projectKey:identity(pr),opacity:new Map(),readImage:path=>fs.readFile(path)};
}
const projects=new WeakMap();
let serial=0;
function identity(pr){if(!projects.has(pr))projects.set(pr,++serial);return projects.get(pr)}
// Only decode candidates for a pending repair. A filename alone is insufficient
// evidence that an image is opaque. Never infer opacity from an unsupported file.
async function readOpacity(ctx,path,signal){
 abort(signal);
 if(!path||!ctx.files.has(path))return;
 const cached=ctx.opacity?.get(path);
 if(['opaque','alpha_test','blend'].includes(cached))return cached;
 if(!ctx.readImage||!path.endsWith('.png')||!globalThis.document)return;
 let bitmap,url,canvas;
 try{
  const file=await ctx.readImage(path);
  if(!file?.size||file.size>limit*2)return;
  const header=new DataView(await file.slice(0,24).arrayBuffer());
  if(header.byteLength!==24||header.getUint32(0)!==0x89504e47||header.getUint32(4)!==0x0d0a1a0a||
     header.getUint32(12)!==0x49484452)return;
  const w=header.getUint32(16),h=header.getUint32(20);
  if(!w||!h||w>4096||h>4096||w*h>4194304)return;
  abort(signal);
  if(globalThis.createImageBitmap)bitmap=await createImageBitmap(file);
  else{
   url=URL.createObjectURL(file);bitmap=new Image();bitmap.src=url;await bitmap.decode();
  }
  abort(signal);
  if(bitmap.width!==w||bitmap.height!==h)return;
  canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const painter=canvas.getContext('2d',{willReadFrequently:true});
  painter.drawImage(bitmap,0,0);
  const bytes=painter.getImageData(0,0,w,h).data;
  let mode='opaque';
  for(let i=3;i<bytes.length;i+=4)if(bytes[i]!==255){
   if(bytes[i]!==0){mode='blend';break}
   mode='alpha_test';
  }
  ctx.opacity?.set(path,mode);return mode;
 }catch{abort(signal)}
 finally{
  bitmap?.close?.();
  if(url)URL.revokeObjectURL(url);
  if(canvas)canvas.width=canvas.height=0;
 }
}
function texturePath(path){
 return typeof path==='string'&&path.startsWith('textures/')&&ScriptFiles.valid(path);
}
function localImages(ctx){
 const images=new Map(),seen=new Map();
 for(const path of ctx.files.keys())if(ctx.rp&&path.startsWith(ctx.rp+'/textures/')&&imageExt.test(path)){
  const id=path.slice(ctx.rp.length+1).replace(imageExt,''),folded=ScriptFiles.key(id);
  if(seen.has(folded)){images.delete(seen.get(folded));continue}
  seen.set(folded,id);
  if(texturePath(id)&&path.endsWith('.png'))images.set(id,path);
 }
 return images;
}
function faceTextures(textures){
 if(typeof textures==='string'&&textures)return {'*':textures};
 if(!obj(textures)||Object.keys(textures).some(k=>!['*','side',...faces].includes(k)||typeof textures[k]!=='string'||!textures[k]))return;
 const out={};
 if(textures['*'])out['*']=textures['*'];
 for(const face of faces){
  const id=textures[face]||(!['up','down'].includes(face)&&textures.side);
  if(id)out[face]=id;
  else if(!out['*'])return;
 }
 return out;
}
async function materialEdit(ctx,result,item,aliases,signal,parsed){
 if(!item.chooseTexture||!aliases)return;
 const source=ctx.files.get(item.path);
 parsed??=parse(source);
 const group=item.container.reduce((v,k)=>v?.[k],parsed.doc);
 if(!obj(group)||parsed.errors.length||Object.hasOwn(group,mat))return;
 const fields={},instances={},ids=new Set();
 if(item.code==='migration.materials'){
  if(Object.hasOwn(group,geom))return;
  fields[geom]=cube;
 }else if(item.code!=='block.pair'||!Object.hasOwn(group,geom))return;
 for(const [face,id] of Object.entries(aliases)){
  const method=await readOpacity(ctx,result.textures.get(id),signal);
  if(!method)return;
  instances[face]={texture:id,render_method:method};
  if(item.isotropic!==undefined)instances[face].isotropic=item.isotropic;
  ids.add(id);
 }
 fields[mat]=instances;
 const edit=insert(source,parsed,item.container,fields);
 if(edit)return {...item,edit,solution:label('Use the verified terrain texture','Usar la textura de terreno verificada')+' · '+[...ids].join(', ')};
}
export async function chooseTexture(ctx,result,item,alias,signal){
 if(!result.textures.has(alias))return;
 return materialEdit(ctx,result,item,{'*':alias},signal);
}
export async function registerTexture(ctx,alias,texture,signal){
 const path=ctx.rp+'/textures/terrain_texture.json',source=ctx.files.get(path);
 if(typeof source!=='string'||typeof alias!=='string'||!/^[\w.-]+(?::[\w.-]+)?$/.test(alias)||
    ['__proto__','prototype','constructor'].includes(alias)||!texturePath(texture))return;
 const parsed=parse(source);
 if(parsed.errors.length||!obj(parsed.doc?.texture_data)||
    Object.keys(parsed.doc.texture_data).some(k=>ScriptFiles.key(k)===ScriptFiles.key(alias)))return;
 if(!await readOpacity(ctx,localImages(ctx).get(texture),signal))return;
 const edit=insert(source,parsed,['texture_data'],{[alias]:{textures:texture}});
 if(edit)return {code:'atlas.register',path,line:parsed.spans.get(key(['texture_data'])).line,column:1,edit,component:alias,
  severity:'suggestion',solution:label('Register the local image','Registrar la imagen local')+' · '+alias+' → '+texture};
}
const help='https://learn.microsoft.com/minecraft/creator/';
function advice(type){
 switch(type){
 case 'reference':return [
  label('The reference was not resolved in these packs.','No se encontró la referencia en estos paquetes.'),
  label('A resource could be missing in game.','Podría faltar un recurso en el juego.'),
  label('Check spelling, case and external pack dependencies.','Comprueba el nombre, las mayúsculas y las dependencias externas.')];
 case 'migration':return [
  label('The preview uses a newer file format.','La vista previa usa un formato más reciente.'),
  label('New rules can change behavior.','Las reglas nuevas pueden cambiar el comportamiento.'),
  label('Review all changes and test a copy before export.','Revisa los cambios y prueba una copia antes de exportar.')];
 case 'path':return [
  label('The path may not be portable.','Puede que la ruta no sea portable.'),
  label('Windows and Android may resolve different files.','Windows y Android podrían abrir archivos diferentes.'),
  label('Use unique relative paths with forward slashes.','Usa rutas relativas únicas con barras normales.')];
 default:return [
  label('A saved value does not match the expected structure.','Un valor guardado no tiene la estructura esperada.'),
  label('Bedrock may skip this file or part of it.','Bedrock podría omitir el archivo o una parte.'),
  label('Open the file, check the highlighted value and scan again.','Abre el archivo, comprueba el valor indicado y vuelve a analizar.')];
 }
}
function recipeProblem(kind,r){
 if(!obj(r))return true;
 if(kind==='minecraft:recipe_shaped'){
  const rows=r.pattern;
  if(!Array.isArray(rows)||!rows.length||rows.length>3||!obj(r.key)||!r.result)return true;
  if(rows.some(row=>typeof row!=='string'||!row.length||row.length>3||row.length!==rows[0].length))return true;
  const chars=new Set(rows.join('').replaceAll(' ',''));
  return !chars.size||[...chars].some(c=>!Object.hasOwn(r.key,c));
 }
 if(kind==='minecraft:recipe_shapeless')return !list(r.ingredients).length||!r.result;
 if(kind==='minecraft:recipe_furnace')return !r.input||!r.output;
 return false;
}
function inspectRefs(path,doc,report,queue){
 const b=doc['minecraft:block'],e=doc['minecraft:entity'];
 const client=doc['minecraft:client_entity']||doc['minecraft:attachable'];
 const desc=client?.description;
 for(const [kind,table] of [['texture',desc?.textures],['geometry',desc?.geometry],['animation',desc?.animations]]){
  for(const [,v] of entries(table))if(typeof v==='string'&&/^(textures\/|geometry\.|animation\.|controller\.animation\.)/.test(v))queue(kind,v);
 }
 const checkBlock=(c,prefix)=>{
  const g=c?.['minecraft:geometry'],id=typeof g==='string'?g:g?.identifier;
  if(typeof id==='string'&&!['minecraft:geometry.full_block','minecraft:geometry.full_block_v1','minecraft:geometry.cross',
   'geometry.full_block','geometry.cross','geometry.plane'].includes(id))
   queue('geometry',id,prefix.concat(geom,...(obj(g)?['identifier']:[])));
  if(typeof g?.culling==='string')queue('culling',g.culling,prefix.concat(geom,'culling'));
  if(typeof g?.culling_shape==='string'&&!['minecraft:empty','minecraft:unit_cube'].includes(g.culling_shape))
   queue('culling_shape',g.culling_shape,prefix.concat(geom,'culling_shape'));
  for(const [face,m] of entries(c?.[mat]))if(typeof m?.texture==='string')queue('atlas',m.texture,prefix.concat(mat,face,'texture'));
 };
 if(b){
  checkBlock(b.components,[block,'components']);
  for(const [i,x] of list(b.permutations).entries())checkBlock(x?.components,[block,'permutations',i,'components']);
 }
 if(e){
  const groups=e.component_groups||{},events=e.events||{};
  const event=(id,p)=>{
   if(typeof id==='string'&&!id.startsWith('minecraft:')&&!Object.hasOwn(events,id))
    report('event.missing','warning',p,id,label('Check this entity event.','Comprueba este evento de entidad.'),'reference');
  };
  function action(v,p){
   if(!obj(v))return;
   for(const op of ['add','remove'])for(const [i,id] of list(v[op]?.component_groups).entries()){
    if(typeof id!=='string'||!Object.hasOwn(groups,id))
     report('group.missing','error',[...p,op,'component_groups',i],typeof id==='string'?id:'component_groups',label('This component group is not defined.','Este grupo de componentes no está definido.'),'reference');
   }
   if(typeof v.trigger==='string')event(v.trigger,p.concat('trigger'));
   else if(!v.trigger?.target||v.trigger.target==='self')event(v.trigger?.event,p.concat('trigger','event'));
   for(const k of ['sequence','randomize'])for(const [i,node] of list(v[k]).entries())action(node,p.concat(k,i));
  }
  for(const [id,v] of entries(events))action(v,['minecraft:entity','events',id]);
  for(const [p,group] of [[['components'],e.components],...entries(groups).map(([k,g])=>[['component_groups',k],g])]){
   const timer=group?.['minecraft:timer']?.time_down_event;
   if(!timer?.target||timer.target==='self')event(typeof timer==='string'?timer:timer?.event,['minecraft:entity',...p,'minecraft:timer','time_down_event']);
  }
 }
 for(const [type,r] of entries(doc))if(type.startsWith('minecraft:recipe_')){
  if(recipeProblem(type,r))report('recipe','error',[type],type,label('Check the ingredients, pattern and result.','Comprueba los ingredientes, el patrón y el resultado.'));
  for(const v of [r?.input,r?.output,...list(r?.ingredients),...Object.values(r?.key||{}),...[r?.result].flat()]){
   const id=typeof v==='string'?v:v?.item;
   if(typeof id==='string'&&/^[\w.-]+:[\w./-]+$/.test(id)&&!id.startsWith('minecraft:'))queue('ingredient',id);
  }
 }
}
function atlasPaths(value,path,visit){
 if(typeof value==='string')visit(value,path);
 else if(Array.isArray(value))value.forEach((item,i)=>atlasPaths(item,path.concat(i),visit));
 else if(obj(value))for(const k of ['path','variations'])if(Object.hasOwn(value,k))atlasPaths(value[k],path.concat(k),visit);
}
function indexBlockResources(doc,resources){
 const b=doc[block];
 for(const c of [b?.components,...list(b?.permutations).map(p=>p?.components)]){
  for(const id of list(c?.['minecraft:tags']))if(typeof id==='string')resources.add('tag:'+id);
  for(const [id] of entries(c)){
   if(id.startsWith('tag:'))resources.add(id);
  }
 }
 for(const k of [block,'minecraft:entity','minecraft:item'])for(const [id] of entries(doc[k]?.events))resources.add('event:'+id);
 for(const [id] of entries(doc.sound_definitions))resources.add('sound:'+id);
}
// All views use the same rule identity. A JSON pointer survives reformatting.
// Plain text diagnostics must keep distinct columns, including on a single line.
export function diagnostic(row,ctx,compiled=false){
 const {path='',code='',line=1,column=1,keys,component='',literalOffset}=row
 const pack=ctx.roots?.find(root=>path.startsWith(root+'/'))||path.split('/')[0]
 const pointer=row.pointer??(keys?'/'+keys.map(v=>String(v).replaceAll('~','~0').replaceAll('/','~1')).join('/'):undefined)
 const at=pointer??[line,column]
 const id=JSON.stringify([pack,path,code,at,literalOffset,component,row.scriptPath,row.scriptLine,row.scriptColumn,row.rule||row.field])
 const partial=!!(row.partial||row.incomplete||/(?:^|\.)(?:partial|unavailable|skipped|depth|unverified|provisional|dynamic)$/.test(code))
 const blocked=row.blocked??(row.severity==='error'&&!partial)
 const origin=compiled||row.compiled||code.startsWith('dist.')?'output':'source'
 return {...row,diagnosticId:id,path,pack,pointer,line,column,partial,blocked,origin,compiled:origin==='output'}
}
export function summarize(rows,ctx){
 const unique=new Map()
 for(const item of rows){
  const row=diagnostic(item,ctx)
  const prior=unique.get(row.diagnosticId)
  if(!prior)unique.set(row.diagnosticId,row)
  else{
   prior.partial||=row.partial
   prior.blocked||=row.blocked
   if(row.severity==='error')prior.severity='error'
   if(row.compiled&&!prior.compiled)prior.alsoInOutput=true
  }
 }
 const findings=[...unique.values()]
 const errors=findings.filter(x=>x.severity==='error').length
 const complete=!findings.some(x=>x.partial)
 const blocked=findings.some(x=>x.blocked)
 return {findings,errors,warnings:findings.length-errors,fixes:findings.filter(x=>x.edit).length,complete,blocked,
  clean:complete&&!blocked&&!findings.length}
}
export async function analyze(ctx,{signal,progress=()=>{},target='',cache=new Map(),scripts=true,custom=scripts,
 compiled=false,known,scriptReuse,enhanced=false}={}){
 const {files,roots,bp,rp,config={},skipped=new Set()}=ctx;
 const results=[],ids=new Map(),allPaths=new Map(),resources=new Set(ctx.resources),refs=[],packs=[];
 const textures=new Map(),images=localImages(ctx),clientPath=rp+'/blocks.json',atlasPath=rp+'/textures/terrain_texture.json';
 const vanilla=new Set(['stone','dirt','grass_top','grass_side','sand','gravel','glass','oak_planks','oak_log_side',
   'oak_log_top','bedrock','water_still','lava_still','bookshelf','stonebrick','netherrack','soul_sand','ice','clay','sandstone_normal',
   ...(globalThis.BedrockBasics?.block?.textures||[]).map(t=>t.id)]);
 const high=globalThis.SuperiorDefinitions?.current?.target||'1.26.70';
 let count=0,reused=0,reusedChecks=0,tick=performance.now();
 // Bound retained ASTs by both count and estimated cost. Avoid FIFO thrashing
 // when the current project exceeds the budget.
 let weight=0;
 for(const [p,item] of cache){
  if(files.get(p)!==item.text)cache.delete(p);else weight+=item.weight;
 }
 const get=p=>{
  const text=files.get(p),old=cache.get(p);
  if(old&&old.text===text){reused++;return old.parsed}
  const parsed=parse(text);
  const cost=text.length*2+parsed.spans.size*320+400;
  if(cache.size<4096&&cost<96000&&weight+cost<=12*1024*1024){
   cache.set(p,{text,parsed,weight:cost});weight+=cost;
  }
  return parsed;
 };

 const add=(path,issue,type)=>{
  const [cause,consequence,solution]=advice(type);
  if(typeof issue.version==='object')issue.version='';
  results.push({version:target||config.targetVersion||'-',line:1,column:1,cause,consequence,solution,url:help,...issue,path});
  return results.at(-1);
 };
 // Resolve client metadata before scanning BP files. The file map is unordered
 // and item_texture.json must never satisfy a terrain alias.
 function clientFile(path){
  if(rp&&typeof files.get(path)==='string')try{
   const {doc,errors}=get(path);
   if(obj(doc)&&!errors.length)return doc;
  }catch{} // A normal diagnostic is emitted in the file pass.
 }
 const clients=clientFile(clientPath),terrain=clientFile(atlasPath)?.texture_data;
 const aliases=new Map();
 for(const [id,entry] of entries(terrain)){
  const name=ScriptFiles.key(id),texture=entry?.textures;
  resources.add('atlas:'+id);
  if(aliases.has(name)){textures.delete(aliases.get(name));continue}
  aliases.set(name,id);
  if(!texturePath(texture))continue;
  const file=images.get(texture.replace(imageExt,''));
  if(file&&(!imageExt.test(texture)||file===rp+'/'+texture))textures.set(id,file);
 }
 for(const root of roots){
  const path=root+'/manifest.json',s=files.get(path);
  if(!files.has(path))add(path,{code:'manifest.missing',severity:'error',message:label('Missing pack manifest.','Falta el manifiesto del paquete.')});
  if(typeof s==='string')try{
   const {doc,errors}=get(path);
   if(!errors.length){
    packs.push({path,data:doc,exists:p=>files.has(root+'/'+p)||(!compiled&&p.endsWith('.js')&&files.has(root+'/'+p.slice(0,-3)+'.ts'))})
    if(compiled)for(const mod of list(doc?.modules)){
     if(mod?.type==='script'&&typeof mod.entry==='string'&&!files.has(root+'/'+mod.entry.replace(/^(?:\.\/)+/,'')))
      add(path,{code:'manifest.entry',severity:'error',component:mod.entry,message:globalThis.SBBlockText?.('missingFile')||'Missing script entry.'})
    }
   }
  }catch{}
 }
 const manifest=packs.find(p=>p.path===bp+'/manifest.json')?.data;
 const info={target:config.targetVersion,minEngine:manifest?.header?.min_engine_version,
  experiments:config.experimentalGameplay||{},dependencies:manifest?.dependencies,platform:globalThis.BridgePC?'Windows':'Android'};
 const min=Array.isArray(info.minEngine)&&info.minEngine.every(Number.isSafeInteger)?info.minEngine.join('.'):info.minEngine;
 const generation=JSON.stringify([target,high,info,globalThis.BridgeLocale?.code]);
 const definitions=globalThis.SuperiorDefinitions?.current,checks=globalThis.MobileChecks;
 const versions=new Map();
 function visualRules(v){
  if(!versions.has(v))versions.set(v,SuperiorBedrock.blockRules(v,info.experiments));
  return versions.get(v);
 }
 for(const [path,text] of files){
  abort(signal);
  if(++count%16===0&&performance.now()-tick>9){progress(count);await wait();tick=performance.now()}
  const norm=ScriptFiles.key(path);
  if(allPaths.has(norm))add(path,{code:'path.case',severity:'error',component:allPaths.get(norm),message:label('File names collide.','Hay nombres de archivo que coinciden.')},'path');
  allPaths.set(norm,path);
  if(!ScriptFiles.valid(path)||path.length>220)add(path,{code:'path.portable',severity:'compatibility',message:label('Check this path before transferring.','Revisa esta ruta antes de transferir.')},'path');
  if(skipped.has(path))add(path,{code:'skipped',severity:'warning',message:label('Not scanned. Check size, UTF-8 and access.','Sin analizar. Revisa tamaño, UTF-8 y acceso.')});
  if(rp&&path.startsWith(rp+'/')&&/\.(png|tga|jpg|jpeg)$/i.test(path))resources.add('texture:'+path.slice(rp.length+1).replace(/\.[^.]+$/,''));
  if(typeof text!=='string')continue;
  if(/\.lang$/i.test(path)){
   const keys=new Set();
   text.replace(/^\uFEFF/,'').split(/\r?\n/).forEach((line,i)=>{
    if(!line.trim()||line.trimStart().startsWith('#'))return;
    const k=line.split('=',1)[0].trim();
    if(!k||!line.includes('=')||keys.has(k))add(path,{code:'lang',severity:'warning',line:i+1,component:k,message:label('Use one unique key=value per line.','Usa una clave=valor única por línea.')});
    keys.add(k);
   });continue;
  }
  if(!/\.(jsonc?|material)$/i.test(path))continue;
  let parsed;
  try{parsed=get(path)}catch{add(path,{code:'depth',severity:'warning',message:label('Too complex to analyze safely.','Demasiado complejo para analizarlo con seguridad.')});continue}
  const {doc,errors,spans}=parsed;
  if(errors.length){
   for(const x of errors.slice(0,4))add(path,{...x,severity:'error',message:x.code==='duplicate.key'?label('Duplicate JSON property.','Propiedad JSON repetida.'):label('Check the JSON syntax.','Comprueba la sintaxis JSON.')});
   continue;
  }
  if(!obj(doc))continue;
  const current=['string','number'].includes(typeof doc.format_version)?doc.format_version:'';
  if(!version(current)&&['block','item','entity','biome'].some(k=>obj(doc['minecraft:'+k])))
   add(path,{code:'format',severity:'compatibility',component:'format_version',message:label('Check the file format. The project target is a provisional fallback.','Comprueba el formato. La versión del proyecto es una referencia provisional.')});
  const migration=!!target&&version(current)&&number(target)>number(current)&&['block','entity','item'].some(k=>doc['minecraft:'+k]);
  const v=migration?target:current;
  function report(code,severity,keys,component,message,type,extra={}){
   const loc=spans.get(key(keys))||spans.get(key(keys.slice(0,-1)))||spans.get('[]');
   return add(path,{code,severity,keys,line:loc?.line,column:loc?.column,component,message,version:v||config.targetVersion,...extra},type);
  }
  function queue(kind,id,keys=[]){
   const loc=spans.get(key(keys))||spans.get('[]');
   refs.push({path,kind,id,keys,line:loc?.line||1,column:loc?.column||1,version:v||config.targetVersion});
  }
  const body=doc[block],blockId=body?.description?.identifier;
  const client=typeof blockId==='string'&&obj(clients)&&Object.hasOwn(clients,blockId)?clients[blockId]:null;
  const visual=body&&visualRules(v);
  const safe=visual?.pair&&!visual.provisional&&version(current)&&(!target||version(target)&&number(target)<=number(high));
  async function complete(item,container){
   const group=container.reduce((val,k)=>val?.[k],doc);
   if(!safe||!obj(group)||Object.hasOwn(group,'minecraft:unit_cube'))return;
   item.container=container;
   if(item.component===geom){
    const values=group[mat];
    if(obj(values)&&(Object.hasOwn(values,'*')||faces.every(k=>Object.hasOwn(values,k)))){
     item.edit=insert(text,parsed,container,{[geom]:cube});
     item.solution=label('Review the full cube geometry. Choose a custom model manually if needed.',
       'Revisa la geometría de cubo completo. Elige un modelo personalizado a mano si lo necesitas.');
    }
    return;
   }
   const g=group[geom];
   if(item.code==='block.pair'&&!(typeof g==='string'?g.trim():typeof g?.identifier==='string'&&g.identifier.trim()))return;
   item.chooseTexture=true;
   if(typeof client?.isotropic==='boolean')item.isotropic=client.isotropic;
   if(client?.carried_textures!==undefined||client?.isotropic!==undefined&&item.isotropic===undefined)return;
   const mapping=faceTextures(client?.textures);
   if(!mapping)return;
   const proposal=await materialEdit(ctx,{textures},item,mapping,signal,parsed);
   if(proposal)Object.assign(item,proposal);
   else item.details=label('Check terrain_texture.json and the local PNG for ','Comprueba terrain_texture.json y el PNG local de ')+[...new Set(Object.values(mapping))].join(', ');
  }
  if(migration){
   const edit=number(target)<=number(high)?editFor(text,parsed,{path:['format_version'],value:target}):null;
   report('migration.format','suggestion',['format_version'],'format_version',current+' → '+target,'migration',{edit});
  }
  if(version(v)&&number(v)>number(high)&&!['block','item','biome','entity'].some(k=>doc['minecraft:'+k]))
   report('provisional','compatibility',['format_version'],'format_version',label('Provisional support. Test in game.','Compatibilidad provisional. Prueba en el juego.'));
  if(version(min)&&version(v)&&number(v)>number(min)&&['block','entity','item'].some(k=>doc['minecraft:'+k]))
   report('engine','compatibility',['format_version'],'min_engine_version',label('This file targets a newer version than the pack minimum.','Este archivo usa una versión posterior al mínimo del paquete.'));
  let local=localChecks.get(parsed);
  if(local&&local.generation===generation&&local.definitions===definitions&&local.checks===checks){
   reusedChecks++;
  }else{
   const issues=SuperiorBedrock.inspect(doc,migration?{...info,formatVersion:target}:info);
   const schema=definitions?SuperiorDefinitions.inspect(doc,v):[];
   const notes=[],tokens=new Set(),links=[],reports=[];
   if(checks)for(const k of ['block','entity','item'])if(doc['minecraft:'+k]){
    for(const m of checks.inspect(v===doc.format_version?doc:{...doc,format_version:v},k))if(m.startsWith('minecraft:'))
     notes.push([k,m]);
   }
   indexBlockResources(doc,tokens);
   inspectRefs(path,doc,(...args)=>reports.push(args),(...args)=>links.push(args));
   local={generation,definitions,checks,issues,schema,notes,tokens,links,reports};
   if(cache.has(path)&&generation.length<65536&&issues.length+schema.length+notes.length+tokens.size+links.length+reports.length<=16)
    localChecks.set(parsed,local);
  }
  for(const issue of local.issues){
   const {path:keys,fix,...fields}=issue;
   const item=report(issue.code,issue.severity,keys,issue.component,issue.message,null,{...fields,edit:(!target||version(target)&&number(target)<=number(high))&&editFor(text,parsed,fix),requiresFormat:migration});
   if(issue.literalOffset!==undefined){
    const loc=spans.get(key(keys));
    item.column+=stringOffset(text,loc,issue.literalOffset)-loc.start;
   }
   if(issue.code==='block.pair')await complete(item,keys.slice(0,-1));
  }
  if(body&&migration&&!visualRules(current).fullBlockRotation&&visual.fullBlockRotation){
   for(const [keys,c] of [[[block,'components'],body.components],...list(body.permutations).map((p,i)=>[[block,'permutations',i,'components'],p?.components])]){
    if((c?.[geom]?.identifier||c?.[geom])===cube)report('migration.rotation','compatibility',keys.concat(geom),geom,
     label('The lower face rotates by 180° from 1.26.0. Review full_block_v1 to preserve the original orientation.',
       'Desde 1.26.0 la cara inferior gira 180°. Revisa full_block_v1 para conservar la orientación original.'),'migration',{url:geometryURL});
   }
  }
  if(obj(body?.components)&&client?.textures!==undefined){
   const c=body.components;
   if(c[geom]&&c[mat])report('block.client.override','suggestion',[block,'components',mat],mat,
    label('These materials override the textures in blocks.json. Sound settings still apply.',
      'Estos materiales sustituyen las texturas de blocks.json. Los sonidos se conservan.'),'migration',{url:blocksURL});
   else if(!Object.hasOwn(c,geom)&&!Object.hasOwn(c,mat)&&visual.pair){
    const row=report('migration.materials','suggestion',[block,'components'],mat,
     label('This block uses legacy textures from blocks.json. Review a copy with materials and geometry.',
      'Este bloque usa texturas antiguas de blocks.json. Revisa una copia con materiales y geometría.'),'migration',
     {requiresFormat:migration,url:blocksURL});
    if(target)await complete(row,[block,'components']);
   }
  }
  for(const x of local.schema)
   report('data.schema',number(v)>number(high)?'compatibility':'error',x.path,x.component,label('Check this component against the installed definitions.','Comprueba el componente con las definiciones instaladas.'));
  for(const [type,body] of entries(doc)){
   const id=body?.description?.identifier;
   if(typeof id==='string'&&type.startsWith('minecraft:')){
    const key=(type.startsWith('minecraft:recipe_')?'recipe':type)+'/'+id;
    if(ids.has(key))report('duplicate.id','error',[type,'description','identifier'],id,label('Already defined in ','Ya definido en ')+ids.get(key));
    else ids.set(key,path);
    if(['minecraft:block','minecraft:item'].includes(type))resources.add('ingredient:'+id);
   }
   if(['minecraft:block','minecraft:item','minecraft:entity'].includes(type)&&!id)
    report('identifier','error',[type,'description'],'identifier',label('Missing identifier.','Falta el identificador.'));
  }
  for(const token of local.tokens)resources.add(token);
  if(rp&&path.startsWith(rp+'/')){
   const register=(kind,id,keys)=>{
    if(typeof id!=='string')return;
    const k=kind+':'+id;
    if(resources.has(k)&&kind==='geometry'&&!ctx.resources?.has?.(k))
     report('duplicate.geometry','warning',keys,id,label('Geometry is defined more than once.', 'La geometría está definida varias veces.'),'reference');
    resources.add(k);
   };
   for(const [i,item] of list(doc[geom]).entries())register('geometry',item?.description?.identifier,[geom,i,'description','identifier']);
   for(const id of Object.keys(doc).filter(k=>k.startsWith('geometry.')))register('geometry',id,[id]);
   for(const [type,kind] of [['minecraft:block_culling_rules','culling'],['minecraft:voxel_shape','culling_shape']])
    register(kind,doc[type]?.description?.identifier,[type,'description','identifier']);
  }
  for(const k of ['animations','animation_controllers'])for(const [id] of entries(doc[k]))resources.add('animation:'+id);
  for(const [id,entry] of entries(doc.texture_data)){
   const keys=['texture_data',id,'textures'];
   atlasPaths(entry?.textures,keys,(t,k)=>{
    if(texturePath(t))queue('texture',t,k);
    else if(path===atlasPath)report('texture.path','warning',k,t,label('Use a relative path inside textures/.','Usa una ruta relativa dentro de textures/.'),'path');
   });
   if(path===atlasPath&&entry?.textures===undefined)report('texture.entry','warning',keys,id,
    label('Set the image path under textures.', 'Indica la ruta de la imagen en textures.'),'reference');
  }
  if(path===clientPath)for(const [id,entry] of entries(doc))for(const name of ['textures','carried_textures']){
   const value=entry?.[name];
   if(typeof value==='string')queue('atlas',value,[id,name]);
   else for(const [k,alias] of entries(value))if(typeof alias==='string')queue('atlas',alias,[id,name,k]);
  }
  for(const args of local.reports)report(...args);
  for(const args of local.links)queue(...args);
  for(const [k,m] of local.notes)report('legacy','deprecated',['minecraft:'+k,'components'],m.split(' ')[0],m);
 }
 const folded=new Map([...resources].map(x=>[x.toLowerCase(),x]));
 for(const {path,kind,id,keys,line,column,version} of refs){
  const ref=kind+':'+(kind==='texture'?id.replace(/\.(png|tga|jpg|jpeg)$/i,''):id);
  if(resources.has(ref)||kind==='atlas'&&vanilla.has(id))continue;
  const mismatch=folded.get(ref.toLowerCase());
  const reference=kind==='atlas'||kind==='texture'?blocksURL:['geometry','culling','culling_shape'].includes(kind)?geometryURL:help;
  add(path,{code:kind+'.missing',component:id,keys,line,column,version,url:reference,severity:mismatch?'warning':'reference',
   message:mismatch?label('Check letter case. ','Revisa las mayúsculas. ')+mismatch:
   label('No local match. This may come from another pack or vanilla.','Sin coincidencia local. Puede proceder de otro paquete o del juego base.')},'reference');
 }
 try{
  for(const m of await validatePacks(packs))add(m.path,{severity:m.level==='info'?'compatibility':m.level,code:'manifest',component:'manifest',rule:m.field||m.message,message:m.message,partial:m.partial});
 }catch{
  for(const m of packs)add(m.path,{severity:'warning',code:'manifest.partial',component:'manifest',message:label('Could not finish checking malformed manifest values.','No se pudieron comprobar algunos valores del manifiesto.')});
 }
 abort(signal);
 const scriptResults=new Map()
 if(scripts)for(const root of roots){
  if(root===rp)continue
  const path=root+'/manifest.json',pack=packs.find(p=>p.path===path)?.data
  if(!list(pack?.modules).some(m=>m?.type==='script')&&![...files.keys()].some(p=>p.startsWith(root+'/scripts/')&&/\.[jt]s$/i.test(p)))continue
  try{
   const rows=scriptReuse?.get(root)??await ScriptDiagnostics.scan({files,manifest:pack,root,signal,target:target||config.targetVersion,compiled})
   if(!Array.isArray(rows))throw Error('analysis')
   scriptResults.set(root,rows)
   for(const item of rows)add(item.path,item)
  }catch(e){
   abort(signal)
   if(e.name==='AbortError')throw e
   add(path,{code:'scripts.unavailable',severity:'warning',partial:true,message:label('Script checks could not finish.','El análisis de scripts no pudo terminar.')})
  }
 }
 abort(signal)
 let customIndex
 if(custom&&bp){
  try{
   const {inspect}=await import('./custom-block.js')
   customIndex=await inspect(ctx,{signal,target,get,catalog:true,compiled,known,scriptIssues:results})
   for(const row of customIndex.results)add(row.path,row)
   for(const r of customIndex.records)if(r.eligible&&r.pack===bp)resources.add('custom:'+r.id)
   for(const p of customIndex.packs)if(p.incomplete&&customIndex.uses.some(u=>u.pack===p.pack&&!u.legacy)&&!customIndex.results.some(x=>x.pack===p.pack&&x.status==='unverified')){
    add(p.pack+'/manifest.json',{code:'registration.partial',severity:'warning',partial:true,message:globalThis.SBBlockText?.('incomplete')||'Some files could not be checked.'})
   }
  }catch(e){
   abort(signal)
   if(e.name==='AbortError')throw e
   add(bp+'/manifest.json',{code:'registration.unavailable',severity:'warning',partial:true,message:globalThis.SBBlockText?.('incomplete')||'Some files could not be checked.'})
  }
 }
 if(enhanced&&!target){
  for(const [name,service] of [['entities',globalThis.SBEntities],['ui',globalThis.SBDesigner]]){
   if(!service?.diagnose)continue
   abort(signal)
   try{results.push(...await service.diagnose(ctx))}
   catch(e){
    abort(signal)
    if(e.name==='AbortError')throw e
    add(roots[0]+'/manifest.json',{code:name+'.unavailable',severity:'warning',partial:true,component:name,message:globalThis.SBBlockText?.('incomplete')||'Some files could not be checked.'})
   }
  }
 }
 abort(signal)
 const summary=summarize(results,ctx)
 return {...summary,results:summary.findings,count,reused,reusedChecks,manifest,info,ids,resources,textures,custom:customIndex,scriptResults}
}
