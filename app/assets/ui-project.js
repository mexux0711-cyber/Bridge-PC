// Superior Bridge · IMe and hirxs · GPL-3.0
// Only canonical BP/RP paths cross the adapter boundary. Designer state remains
// alongside the source packs, outside the Dash input and Minecraft output.
(() => {
'use strict';
const F=ScriptFiles,M=SBUIModel,J=DesignerJournal,metadata='ui-designer',format='superior-ui/1';
const bytes=x=>typeof x==='string'?new TextEncoder().encode(x):x;
const fail=(message,path='')=>{throw Object.assign(Error(message),{path})};
const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(text))),b=>b.toString(16).padStart(2,'0')).join('');
const isUI=path=>/^RP\/ui\/(?!_ui_defs\.|_global_variables\.).+\.jsonc?$/i.test(path);
const isScript=path=>/^BP\/scripts\/.+\.[jt]s$/i.test(path);
const png=p=>/^RP\/textures\/.+\.png$/i.test(p);
const supported=path=>isUI(path)||isScript(path);
function fromContext(files,bp,rp,targetVersion){
 const data=Object.create(null);
 for(const [path,text] of files)for(const [label,root] of [['BP',bp],['RP',rp]]){
  if(root&&path.startsWith(root+'/'))data[label+path.slice(root.length)]=text;
 }
 return {files:data,targetVersion,roots:{BP:bp,RP:rp}};
}
function actual(c,path){
 const [kind,...rest]=path.split('/');
 const root=c.roots[kind];
 if(!F.valid(path)||!root||!['BP','RP'].includes(kind))fail('Missing pack',kind);
 return root+'/'+rest.join('/');
}
function unpack(text) {
 if(typeof text!=='string'||text.length>F.limit.one)fail('Invalid document');
 const obj=JSON.parse(text);
 if(obj.format!==format||!supported(obj.doc?.path)||!F.valid(obj.doc.path))fail('Invalid document');
 M.check(obj.doc);
 if((obj.doc.kind==='json')!==isUI(obj.doc.path))fail('Invalid document');
 return obj;
}
async function scan(pr,signal){
 const fs=pr.fileSystem,raw=new Map(),dirs=new Set(),library=[],images=new Map();
 const bp=CreationFiles.root(pr,'BP'),rp=CreationFiles.root(pr,'RP');
 let count=0,size=0;
 async function walk(path,filter,optional=false){
  if(!path)return;
  if(optional){
   const parent=F.parent(path),folder=await fs.getDirectoryHandle(parent);
   let exists=false;
   for await(const f of folder.values())if(f.name===F.base(path)&&f.kind==='directory'){exists=true;break}
   if(!exists)return;
  }
  dirs.add(path);
  for(const h of await fs.readdir(path,{withFileTypes:true})){
   if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
   if(++count>50000||path.split('/').length>=24)fail('Too many files');
   if(count%100===0)await new Promise(r=>setTimeout(r,0));
   const p=path+'/'+h.name;
   if(!F.valid(p))continue;
   if(h.kind==='directory'){if(path!==metadata)await walk(p,filter);continue}
   if(!filter.test(p))continue;
   if(/\.png$/i.test(p)){images.set('RP'+p.slice(rp.length),h);raw.set(p,null);continue}
   const f=await h.getFile();
   if(f.size>F.limit.one||size+f.size>32*1024*1024){raw.set(p,null);continue}
   size+=f.size;
   try{raw.set(p,F.decode(await f.arrayBuffer()))}catch{raw.set(p,null)}
  }
 }
 for(const root of [bp,rp].filter(Boolean)){
  if(root===metadata||root.startsWith(metadata+'/'))fail('Unsafe path',root);
  dirs.add(root);
  const path=root+'/manifest.json',data=await J.current(pr,path);
  if(data)raw.set(path,F.decode(data));
 }
 if(rp){await walk(rp+'/ui',/\.jsonc?$/i,true);await walk(rp+'/textures',/\.png$/i,true)}
 if(bp)await walk(bp+'/scripts',/\.[jt]s$/i,true);
 await walk(metadata,/\.json$/,true);
 const c=fromContext(raw,bp,rp,pr.config.get().targetVersion);
 for(const [p,s] of raw)if(p.startsWith(metadata+'/')&&s){
  try{
   const obj=unpack(s),doc=obj.doc;
   if(p!==metadata+'/'+doc.id+'.json')continue;
   const source=c.files[doc.path];
   if(typeof source==='string'&&obj.sha256===await hash(source))library.push(obj);
  }catch{/* Never overwrite an unreadable sidecar. Open its source separately. */}
 }
 return Object.assign(c,{pr,raw,dirs,images,library,assets:new Map(),urls:new Map()});
}
async function parse(c,path,source=c.files[path]){
 if(!supported(path)||!F.valid(path)||typeof source!=='string')fail('Unsupported file',path);
 const doc=await (isUI(path)?SBJsonUI:SBForms).parse(source,path,c);
 doc.version=1;doc.id=M.slug(doc.id||F.base(path).split('.')[0]);doc.path=path;
 return M.check(doc);
}
function generate(doc,c){
 M.check(doc);
 const result=(doc.kind==='json'?SBJsonUI:SBForms).generate(doc,c);
 if(typeof result?.source!=='string')fail('Invalid document');
 return result;
}
function imagePath(path){return 'RP/'+String(path).replace(/\.png$/i,'')+'.png'}
async function texture(c,path){
 const p=imagePath(path);
 if(c.urls.has(p))return c.urls.get(p);
 if(!png(p)||!F.valid(p))return '';
 let b=c.assets.get(p);
 if(!b&&c.images.has(p)){
  const f=await c.images.get(p).getFile();if(f.size>F.limit.one)return '';
  b=new Uint8Array(await f.arrayBuffer());
 }
 if(!b&&/^RP\/textures\/ui\/sb_(pixel|gem)\.png$/.test(p)){
  const r=await fetch('/img/'+F.base(p));if(!r.ok)return '';
  b=new Uint8Array(await r.arrayBuffer());
 }
 if(!b||!isPNG(b))return '';
 const url=URL.createObjectURL(new Blob([b],{type:'image/png'}));
 if(c.closed){URL.revokeObjectURL(url);return ''}
 c.urls.set(p,url);return url;
}
function isPNG(b){
 if(!(b instanceof Uint8Array)||b.length<33||b.length>F.limit.one||![137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return false;
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 return [16,20].every(i=>v.getUint32(i)>0&&v.getUint32(i)<=4096);
}
function dispose(c){
 if(!c)return;c.closed=true;
 for(const url of c.urls.values())URL.revokeObjectURL(url);c.urls.clear();
}
async function plan(c,doc){
 const next=generate(doc,c),errors=(next.issues||[]).filter(i=>i.severity==='error');
 if(errors.length)fail(errors[0].message||'Invalid document',errors[0].id);
 if(!supported(doc.path)||!F.valid(doc.path))fail('Unsafe path',doc.path);
 const changes=new Map(Object.entries(next.files||{}));
 changes.set(doc.path,next.source);
 for(const n of doc.items){
  if(!n.texture)continue;
  const p=imagePath(n.texture);
  if(!F.valid(p)||!png(p))continue;
  if(c.assets.has(p))changes.set(p,c.assets.get(p));
  else if(!c.images.has(p)&&/^RP\/textures\/ui\/sb_(pixel|gem)\.png$/.test(p)){
   const response=await fetch('/img/'+F.base(p));
   if(!response.ok)fail('Image unavailable');
   changes.set(p,new Uint8Array(await response.arrayBuffer()));
  }
 }
 const rows=[],seen=new Set();
 function row(path,text,label){
  if(!F.valid(path)||seen.has(F.key(path)))fail('Unsafe path',path);
  seen.add(F.key(path));
  if(c.raw.has(path)&&c.raw.get(path)===null)fail('Protected file',path);
  const before=c.raw.get(path)??null;
  if(before!==null&&J.same(before,text))return;
  if(bytes(text).length>F.limit.one)fail('File too large',path);
  rows.push({path,text,before,label});
 }
 for(const [path,text] of changes){
  const allowed=doc.kind==='json'?/^RP\/ui\/.+\.jsonc?$/i.test(path):isScript(path)||path==='BP/manifest.json';
  if(!(allowed&&typeof text==='string'||png(path)&&isPNG(text)))fail('Unsafe path',path);
  row(actual(c,path),text,path);
 }
 const meta=metadata+'/'+doc.id+'.json';
 const prior=c.library.find(p=>p.doc.id===doc.id&&p.doc.path===doc.path);
 if(c.raw.has(meta)&&!prior){
  // Permit explicitly reopening externally edited source while protecting unrelated metadata.
  let previous;
  try{previous=unpack(c.raw.get(meta)).doc}catch{}
  if(previous?.id!==doc.id||previous.path!==doc.path||!doc.source||doc.source!==c.files[doc.path])fail('Use a different name',meta);
 }
 const record={format,doc,sha256:await hash(next.source)};
 // Saving an untouched source opened for inspection must not create extra files.
 if(rows.length||prior||!doc.source)row(meta,JSON.stringify(record),meta);
 return {rows,warnings:(next.issues||[]).filter(x=>x.severity!=='error'),record};
}
async function commit(c,plan){
 if(!plan.rows.length)return;
 const roots=[...Object.values(c.roots).filter(Boolean),metadata];
 await J.commit(c.pr,{files:c.raw,dirs:c.dirs,roots},plan.rows,plan.rows.map(r=>r.path));
}
function archive(doc,resources){
 return JSON.stringify({format,doc,resources},null,2);
}
function issueList(ctx){
 const c=fromContext(ctx.files,ctx.bp,ctx.rp,ctx.config?.targetVersion);
 const rows=[];
 for(const [path,raw] of Object.entries(c.files)){
  if(!isUI(path)||typeof raw!=='string')continue;
  try{
   const doc=SBJsonUI.parse(raw,path,c);
   for(const q of SBJsonUI.validate(doc,c))if(q.severity!=='info')rows.push({path:actual(c,path),code:q.code||'ui',id:q.id,
    severity:q.severity==='error'?'error':'warning',component:'UI Designer',line:q.line||1,column:1,message:q.message,ui:path});
  }catch{/* Syntax diagnostics already come from Project Diagnostics. */}
 }
 return rows;
}
globalThis.SBUIProject={fromContext,scan,parse,generate,dispose,texture,imagePath,isPNG,plan,commit,archive,unpack,issueList,actual,isUI,isScript,supported};
})();
