// Local-only Content Log reader. No log retention outside the open panel.
const marker=/\[(?:error|warning|info|[^\]\r\n]{1,42}:\s*(?:error|warning|info))\]/i;
const identifier=/\b([a-z][a-z0-9_.-]{0,50}):([a-z0-9_.\/-]{1,128})\b/ig;
const frame=/(?:^|[^a-z0-9._/-])([a-z0-9._/-]+\.(?:js|ts|jsonc?|lang|mcfunction|material|png|tga|jpeg|jpg))\b(?::(\d+)(?::(\d+))?)?/i;
function categoryFor(line){
 const heading=line.match(/^\[([^\]:]+)(?::|\]\s*\[(?:error|warning|info)\])/i)?.[1];
 if(heading)return heading.slice(0,40);
 for(const [name,re] of [
  ['Scripting',/\.js\b|\.ts\b|TypeError|ReferenceError|Script API/i],
  ['Manifest',/manifest\.json/i],['Animation Controllers',/animation_controllers?[/ .]|controller\.animation\./i],
  ['Animation',/animations?[/ .]/i],['JSON UI',/\bui\/|json ui/i],
  ['Blocks',/\bblocks?[/ .]|minecraft:block\b|material_instances/i],['Items',/\bitems?[/ .]|minecraft:item\b/i],
  ['Entities',/\bentit(?:y|ies)[/ .]|minecraft:entity\b/i],['Geometry',/geometry\.|\bmodels\//i],
  ['Textures',/textures?[/ .]|\.png\b/i],['Materials',/materials?[/ .]/i],
  ['Recipes',/recipes?[/ .]/i],['Resource Packs',/resource[_ ]packs?/i],['Behavior Packs',/behavior[_ ]packs?/i]
 ])if(re.test(line))return name;
 return 'General';
}
const canon=s=>s.replaceAll('\\','/').toLowerCase();
export function analyzer(ctx,ids=new Map()){
 const indexed=new Map(),groups=new Map(),primary=new Map(),own=new Map(),namespaces=new Set();
 let previous=null,partial='',limited=false,frameSeen=false;
 function unique(table,key,value){
  if(!table.has(key))table.set(key,value);
  else if(table.get(key)!==value)table.set(key,null);
 }
 for(const path of ctx.files.keys()){
  const parts=canon(path).split('/');
  for(let i=0;i<parts.length;i++)unique(indexed,parts.slice(i).join('/'),path);
 }
 for(const [key,path] of ids){
  const id=key.slice(key.indexOf('/')+1);
  unique(own,id,path);namespaces.add(id.split(':')[0]);
 }
 function locate(row,line){
  if(!line.includes('.'))return;
  const m=line.match(frame);if(!m)return;
  const [,name,l,c]=m,parts=canon(name).split('/');
  let file;
  // A foreign pack can contain the same basename. Do not progressively strip
  // directories from a reported path looking for a more convenient local hit.
  file=indexed.get(parts.join('/').replace(/^\.\//,''));
  if(file&&row.origin!=='external'&&(!row.path||row.path===file)){
   row.path=file;row.line=Number(l)||1;row.column=Number(c)||1;
   row.origin='local';
  }
  row.location=name+(l?':'+l+(c?':'+c:''):'');
 }
 function add(input){
  let line=input.trim().replaceAll('\\','/');
  if(!line)return;
  if(previous&&!marker.test(line)&&/^(at\s+|(?:file\s*:\s*)?[\w./-]+\.(?:[jt]s|jsonc?|material|lang|mcfunction)(?::\d+(?::\d+)?)?$)/i.test(line)){
   if(!frameSeen){
    const temp={path:previous.id?own.get(previous.id)||'':'',origin:previous.origin==='external'?'external':'unknown'};locate(temp,line);
    if(temp.location){
     frameSeen=true;
     if(previous.count>1&&previous.location!==temp.location){
      const separate=previous.message+'\n'+temp.location;
      if(groups.has(separate)){previous.count--;previous=groups.get(separate);previous.count++}
      else if(groups.size<2500){
       previous.count--;previous={...previous,...temp,count:1};groups.set(separate,previous);
      }else limited=true;
     }else if(!previous.location)locate(previous,line);
    }
   }
   return;
  }
  frameSeen=false;
  const m=marker.exec(line);
  if(m){
   const prefix=line.slice(0,m.index).match(/\[([^\]\r\n]{1,42})\]\s*$/)?.[0];
   line=(prefix&&!m[0].includes(':')&&!/^\[\d/.test(prefix)?prefix:'')+line.slice(m.index);
  }
  else line=line.replace(/^\[?\d\d:\d\d:\d\d(?:\.\d+)?\]?\s*/,'');
  const level=/error|exception|failed/i.test(m?.[0]||line)?'error':/warning/i.test(m?.[0]||line)?'warning':'info';
  const category=categoryFor(line);
  if(groups.has(line)){previous=groups.get(line);previous.count++;return}
  if(groups.size>=2500){limited=true;previous=null;return}
  const identifiers=[...line.replace(/^(?:\[[^\]]+\]\s*)+/,'').matchAll(identifier)].map(x=>x[0])
   .filter(x=>!x.startsWith('minecraft:')&&!/^(?:https?|file|[a-z]):\//i.test(x)&&!/\.(?:[jt]s|jsonc?|material|lang):/i.test(x));
  const id=identifiers[0]||'';
  const ns=id.split(':')[0],path=own.get(id)||'';
  const hint=/\bambient_occlusion\b/i.test(line)?'ao':
   /\bgeometry\b/i.test(line)&&/\bmaterial_instances\b/i.test(line)&&/needs?|both|required|missing/i.test(line)?'pair':
   /minecraft:timer\b/i.test(line)?'timer':/minecraft:tags\b/.test(line)?'tags':/subscribe.*undefined|undefined.*subscribe/i.test(line)?'subscribe':'';
  const origin=path?'local':ns&&!namespaces.has(ns)?'external':
   /format.version|engine.version|unsupported version/i.test(line)?'version':/\b(?:dash compiler|superior bridge)\b/i.test(line)?'editor':'unknown';
  const row={line:1,column:1,category,level,origin,hint,ns,id,path,count:1,message:line};
  locate(row,line);
  if(id&&level==='error'){
   if(primary.has(id)&&/unknown|not found|not registered|cannot find|missing|unresolved/i.test(line))row.related=primary.get(id);
   if(!primary.has(id)&&/component|register|invalid|parse/i.test(line))primary.set(id,row.message);
  }
  groups.set(line,row);previous=row;
 }
 async function feed(raw,final=true,signal){
  const lines=(partial+raw).split(/\r?\n/);partial=final?'':lines.pop();
  if(partial.length>8192){partial=partial.slice(0,8192);limited=true}
  let tick=performance.now();
  for(let i=0;i<lines.length;i++){
   if(i&&i%256===0&&performance.now()-tick>8){await new Promise(r=>setTimeout(r,0));tick=performance.now()}
   if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
   if(lines[i].length>8192)limited=true;
   add(lines[i].slice(0,8192));
  }
 }
 return {feed,get limited(){return limited},get rows(){return [...groups.values()]}};
}
export async function readFile(file,log,signal,from=0,stream=false,decoder=new TextDecoder()){
 if(file.size>128*1024*1024&&from===0)throw Error('limit');
 for(let i=from;i<file.size;i+=262144){
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  const bytes=await file.slice(i,i+262144).arrayBuffer();
  await log.feed(decoder.decode(bytes,{stream:true}),false,signal);
 }
 if(!stream)await log.feed(decoder.decode(),true,signal);
 return file.size;
}
// The directory capability is held in memory only. Never traverse subfolders.
export async function latest(folder){
 let newest;
 for await(const entry of folder.values()){
  if(entry.kind!=='file'||!/^content[_ -]?log[^\\/]*\.txt$/i.test(entry.name))continue;
  const file=await entry.getFile();
  if(!newest||file.lastModified>newest.lastModified)newest=file;
 }
 return newest;
}
export function tail(folder,create,onRows,onError,signal,period=3000){
 let name='',offset=0,stamp=0,log,decoder,timer,stopped=false;
 const stop=()=>{clearTimeout(timer);stopped=true};
 async function check(){
  if(stopped||signal.aborted)return;
  try{
   if(!globalThis.document?.hidden){
    const file=await latest(folder);
    if(file&&(file.name!==name||file.size!==offset||file.lastModified!==stamp)){
     if(name!==file.name||file.size<=offset){
      offset=0;decoder=new TextDecoder();log=create();
     }
     offset=await readFile(file,log,signal,offset,true,decoder);
     name=file.name;stamp=file.lastModified;
     if(!stopped&&!signal.aborted)onRows(log,name);
    }
   }
   if(!stopped&&!signal.aborted)timer=setTimeout(check,period);
  }catch(e){stop();if(!signal.aborted)onError(e)}
 }
 signal.addEventListener('abort',stop,{once:true});check();return stop;
}
