// Superior Bridge · IMe and Hirxs · GPL-3.0
// Portable, inert resources. No archive paths, executable hooks, network access,
// dynamic imports or project metadata. The only write boundary is LibraryJournal.
import {limit,hash,check,pause,bytes,binary,list,obj,own,require,allowed,stem,namedKinds,
 isRecord,isScript,isShared,blank,register,graph,subset,read,recordName,docOf,creditPath} from './library-core-graph.js';
import {prepare,apply,history,undo} from './library-core-plan.js';
import {version2,isGraphPath,validateRecord,verifySource,scriptFile,scriptGraph,api} from './library-ai.js';
export {scan,read} from './library-core-graph.js';
export {apply,history,undo};
const F=globalThis.ScriptFiles,C=globalThis.CreationFiles;
const format='superior-library/1';
const unsafe=/(?:file|content):\/\/|(?:^|[ "'=])(?:[a-z]:[\\/]|\/(?:Users|home|sdcard|storage|data\/user)\/)|-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----|(?:gh[pousr]_|\bgithub_pat_)[\w-]{18,}|AKIA[A-Z0-9]{16}|["']?\b(?:password|passwd|private[_-]?key|api[_-]?key|access[_-]?token|client[_-]?secret|authorization|token)\b["']?\s*[:=]\s*["']?[\w+/.-]{5,}/im;
function plain(v,n=512){
 return typeof v==='string'&&v.length<=n&&!/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(v)&&!unsafe.test(v);
}
function keys(row,names){
 const set=names.split(' ');
 require(obj(row)&&Object.keys(row).length===set.length&&set.every(k=>own(row,k)));
}
function parameters(type,id,name,path){
 const [namespace,slug]=namedKinds.includes(type)?id.split(':'):['',C.slug(stem(path))];
 return {namespace:namespace||'',slug:slug||'',name};
}
function validateManifest(m){
 keys(m,'format id type identifier root name version description author credits license target origin thumbnail requirements parameters files dependencies');
 require(m.format===format,'unsupported');
 require(typeof m.id==='string'&&/^resource\.[a-f0-9]{32}$/.test(m.id));
 require(typeof m.version==='string'&&/^(?:0|[1-9]\d{0,3})(?:\.(?:0|[1-9]\d{0,3})){2}$/.test(m.version));
 for(const [k,n] of Object.entries({name:80,author:90,description:500,credits:500,license:120,origin:90,target:32,type:24,identifier:512,root:768,thumbnail:768}))require(plain(m[k],n),'unsafe',k);
 require(m.name.trim()&&m.identifier&&allowed(m.root)&&(!m.target||/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(m.target)));
 keys(m.parameters,'namespace slug name');
 require(plain(m.parameters.name,80)&&plain(m.parameters.slug)&&plain(m.parameters.namespace));
 require(Array.isArray(m.requirements)&&m.requirements.length<512&&m.requirements.every(r=>plain(r)));
 require(Array.isArray(m.dependencies)&&m.dependencies.length<=2048);
 for(const d of m.dependencies){
  keys(d,(d?.path?'kind from ref path':'kind from ref')+(d?.role?' role':''));
  if(d.role)require(isGraphPath(d.from)&&plain(d.role,48));
  require(['local','shared','missing','vanilla','external','optional','dynamic'].includes(d.kind));
  require(allowed(d.from)&&plain(d.ref,1024)&&(!d.path||allowed(d.path)),'unsafe');
 }
 require(Array.isArray(m.files)&&m.files.length&&m.files.length<=limit.count,'limit');
 const paths=new Set();
 let total=0;
 for(const file of m.files){
  keys(file,'path size sha256');
  const {path,size,sha256}=file;
  require(allowed(path)&&!paths.has(F.key(path)),'unsafe',path);
  paths.add(F.key(path));
  require(Number.isSafeInteger(size)&&size>0&&size<=(binary(path)?limit.binary:limit.one)&&(total+=size)<=limit.total,'limit',path);
  require(typeof sha256==='string'&&/^[a-f0-9]{64}$/.test(sha256),'corrupt',path);
 }
 require(!m.thumbnail||m.thumbnail.endsWith('.png')&&m.files.some(f=>f.path===m.thumbnail));
}
function validateMedia(path,data){
 const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
 const dim=(x,y)=>require(x&&y&&x<=8192&&y<=8192&&x*y<=16777216,'limit',path);
 const match=(offset,s)=>[...s].every((c,i)=>data[offset+i]===c.charCodeAt(0));
 const ok=v=>require(v,'corrupt',path);
 if(/\.png$/i.test(path)){
  ok(data.length>=45&&match(0,'\x89PNG\r\n\x1a\n')&&match(12,'IHDR')&&match(data.length-8,'IEND'));
  dim(view.getUint32(16),view.getUint32(20));
 }else if(/\.jpe?g$/i.test(path))ok(match(0,'\xff\xd8')&&match(data.length-2,'\xff\xd9'));
 else if(/\.tga$/i.test(path)){
  ok(data.length>=18&&[1,2,3,9,10,11].includes(data[2]));
  dim(view.getUint16(12,true),view.getUint16(14,true));
 }else if(/\.ogg$/i.test(path))ok(match(0,'OggS'));
 else if(/\.wav$/i.test(path))ok(match(0,'RIFF')&&match(8,'WAVE'));
 else ok(match(0,'ID3')||data[0]===255&&(data[1]&224)===224);
}
function requirements(files,deps){
 const out=new Set();
 for(const path of files.keys())if(isScript(path))out.add('scripts');
 for(const d of deps)if(d.kind==='external'){
  if(isScript(d.from))out.add(d.ref);
  if(isGraphPath(d.from)&&d.ref===api){out.add('scripts');out.add(api)}
 }
 return [...out];
}
function validRecord(ctx,path){
 const record=ctx.docs.get(path);
 return (record?.format==='superior-entity/1'||version2(record))&&typeof record.id==='string'&&path===recordName(record.id,version2(record))&&
  ctx.info.get(record.path)?.type==='entity'&&ctx.info.get(record.path).id===record.id&&
  obj(record.fields)&&Object.values(record.fields).every(v=>['string','boolean','number'].includes(typeof v))&&
  typeof record.template==='string'&&/^[a-f0-9]{64}$/.test(record.hash);
}
export async function collect(ctx,path,{extra=[],signal,progress=()=>{}}={}){
 check(signal);
 const root=ctx.items.find(v=>v.path===path);
 require(root,'missing',path);
 let {paths,dependencies,required}=graph(ctx,path,extra);
 const files=new Map(),index=[];
 let total=0;
 for(const p of paths){
  check(signal);
  const data=await read(ctx,p);
  // Legacy sidecars are optional editing hints. A graph, in contrast,
  // describes actual gameplay and must never disappear on stale input.
  if(isRecord(p)){
   const r=ctx.docs.get(p);
   if(!validRecord(ctx,p)||!paths.has(r.path)||r.hash!==await hash(ctx.text.get(r.path))){
    if(isGraphPath(p))F.fail('changed',p);
    dependencies=dependencies.filter(d=>d.path!==p);continue;
   }
   if(scriptGraph(r)){
    await validateRecord(r,p);
    await verifySource(r,await read(ctx,scriptFile(r.id)));
   }
  }
  const selected=isShared(p)?subset(ctx,p,required.get(p)):data;
  require((total+=selected.length)<=limit.total,'limit',p);
  files.set(p,selected);
  index.push({path:p,size:selected.length,sha256:await hash(selected)});
  progress(files.size,paths.size);
  if(files.size%8===0)await pause();
 }
 const name=root.name.slice(0,80);
 const id='resource.'+(await hash(JSON.stringify([ctx.pr.bpUuid||ctx.origin,path,root.id]))).slice(0,32);
 const manifest={format,id,type:root.type,identifier:root.id,root:path,name,version:'1.0.0',description:'',author:'',credits:'',license:'',
  target:ctx.target||'',origin:plain(ctx.origin,90)?ctx.origin:'',thumbnail:[...files.keys()].find(p=>p.endsWith('.png'))||'',
  requirements:requirements(files,dependencies),parameters:parameters(root.type,root.id,name,path),files:index,dependencies};
 const provenance=ctx.credits.get(await creditPath(path));
 if(provenance){
  const file=await provenance.getFile();
  require(file.size<=16384,'limit',path);
  const r=docOf(F.decode(await file.arrayBuffer()),path).doc;
  require(r.format==='superior-credit/1'&&r.path===path&&r.identifier===root.id,'changed',path);
  manifest.author=r.author;manifest.license=r.license;manifest.credits=r.credits;
 }
 const pkg={manifest,files};
 await verify(pkg,signal);
 return pkg;
}
// Recompute all associations and hashes. A supplied "safe" flag or an omitted
// script warning must never bypass the same review as a locally authored copy.
async function verify(pkg,signal){
 const {manifest:m,files}=pkg||{};
 validateManifest(m);
 require(files instanceof Map&&files.size===m.files.length,'corrupt');
 const ctx=blank();
 for(const {path,size,sha256} of m.files){
  check(signal);
  const data=files.get(path);
  require(data instanceof Uint8Array&&size===data.length&&sha256===await hash(data),'corrupt',path);
  if(binary(path))validateMedia(path,data);
  else{
   let text;
   try{text=F.decode(data)}catch{F.fail('corrupt',path)}
   require(!text.includes('\0')&&!unsafe.test(text),'unsafe',path);
  }
  ctx.entries.set(path,data);
  register(ctx,path,data);
  if(ctx.docs.has(path))require(!unsafe.test(JSON.stringify(ctx.docs.get(path))),'unsafe',path);
 }
 const root=ctx.info.get(m.root);
 require(root?.type&&m.type===root.type&&m.identifier===root.id,'corrupt',m.root);
 const extra=m.dependencies.filter(d=>d.from===m.root&&d.ref===d.path&&d.kind==='local'&&ctx.info.get(d.path)?.type).map(d=>d.path);
 const g=graph(ctx,m.root,extra);
 require(g.paths.size===ctx.entries.size,'unsafe');
 for(const path of g.paths){
  if(isShared(path))require(F.dataEqual(subset(ctx,path,g.required.get(path)),files.get(path)),'unsafe',path);
  if(isRecord(path)){
   const r=ctx.docs.get(path);
   require(validRecord(ctx,path)&&r.hash===await hash(files.get(r.path)),'corrupt',path);
   keys(r,version2(r)?'format id path template fields hash ai':'format id path template fields hash');
   await validateRecord(r,path);
  }
 }
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 // Duplicate definitions in a source project cannot be reconstructed inside
 // an archive which intentionally omits both. Preserve the decision prompt
 // only for unresolved, typed references. Never accept a hidden local edge.
 for(const [i,d] of g.dependencies.entries())if(d.role&&d.kind==='missing'&&m.dependencies[i]?.kind==='dynamic')d.kind='dynamic';
 require(same(g.dependencies,m.dependencies)&&same(requirements(files,g.dependencies),m.requirements),'corrupt');
 return ctx;
}
function to64(data){
 let out='';
 for(let i=0;i<data.length;i+=24576)out+=btoa(String.fromCharCode(...data.subarray(i,i+24576)));
 return out;
}
function from64(text,n){
 require(typeof text==='string'&&text.length===Math.ceil(n/3)*4,'corrupt');
 const result=new Uint8Array(n);
 let i=0;
 try{
  for(let j=0;j<text.length;j+=32768){
   const s=atob(text.slice(j,j+32768));
   require(btoa(s)===text.slice(j,j+32768),'corrupt');
   for(let k=0;k<s.length;k++)result[i++]=s.charCodeAt(k);
  }
 }catch{F.fail('corrupt')}
 require(i===n,'corrupt');
 return result;
}
export async function encode(pkg,{signal}={}){
 await verify(pkg,signal);
 const chunks=['{"manifest":',JSON.stringify(pkg.manifest),',"files":['];
 for(const {path} of pkg.manifest.files){
  check(signal);
  if(chunks.length>3)chunks.push(',');
  chunks.push(JSON.stringify({path,data:to64(pkg.files.get(path))}));
  if(chunks.length%16===0)await pause();
 }
 chunks.push(']}');
 const blob=new Blob(chunks,{type:'application/json'});
 require(blob.size<=limit.wire,'limit');
 return blob;
}
export async function decode(input,{signal}={}){
 check(signal);
 require(input instanceof Blob||input instanceof Uint8Array);
 require((input.size??input.length)<=limit.wire,'limit');
 let wire;
 try{
  const text=F.decode(input instanceof Blob?new Uint8Array(await input.arrayBuffer()):input);
  // The bounded JSONC visitor also catches duplicate keys and excessive nesting.
  docOf(text,'manifest');
  wire=JSON.parse(text);
 }catch{F.fail('corrupt')}
 keys(wire,'manifest files');
 const {manifest}=wire;
 validateManifest(manifest);
 require(Array.isArray(wire.files)&&wire.files.length===manifest.files.length,'corrupt');
 const files=new Map();
 for(const [i,{path,size}] of manifest.files.entries()){
  check(signal);
  const row=wire.files[i];
  keys(row,'path data');
  require(row.path===path,'corrupt',path);
  files.set(path,from64(row.data,size));
  if(i%8===7)await pause();
 }
 const pkg={manifest,files};
 await verify(pkg,signal);
 return pkg;
}
export async function plan(ctx,pkg,options={}){
 return prepare(ctx,pkg.manifest,await verify(pkg,options.signal),options);
}
