// Bridge Mobile and Bridge PC · GPL-3.0. Journal only the affected files.
// The journal lives outside packs and backups. A failed write never discards
// the last recoverable state and an undo never replaces a subsequent edit.
(() => {
'use strict';
const {fail,parent,base,valid,key,dataEqual,limit}=ScriptFiles;
let locked=false;
function journal(channel){
// A previously stored PNG must remain readable for rollback even when the
// current device reports less memory. Other tools retain their original cap.
const library=channel[0]==='library';
const maxBytes=path=>(library&&/\.(?:png|jpg|jpeg|tga|ogg|wav|mp3)$/i.test(path)||
 channel[0]==='entity-designer'&&/\/textures\/(entity|items)\/[^/]+\.png$/i.test(path))?8*1024*1024:limit.one;
const id=pr=>JSON.stringify([pr.projectPath,pr.bpUuid||pr.name,...channel]);
const bytes=v=>typeof v==='string'?new TextEncoder().encode(v):v;
function same(a,b){return dataEqual(bytes(a),bytes(b))}
async function store(pr,value){
 const db=await new Promise((resolve,reject)=>{
  const request=indexedDB.open('bridge.script-imports.1',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('operations');
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
 });
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('operations',value===undefined?'readonly':'readwrite');
   const s=tx.objectStore('operations');
   const q=value===undefined?s.get(id(pr)):value===null?s.delete(id(pr)):s.put(value,id(pr));
   tx.oncomplete=()=>resolve(q.result);
   tx.onabort=()=>reject(tx.error||Error('IDB'));
  });
 }finally{db.close()}
}
async function current(pr,path){
 // fileExists() in the upstream adapter also returns false for access errors.
 // Resolve each parent explicitly and reject colliding names on Windows.
 let folder=await pr.fileSystem.getDirectoryHandle('');
 const parts=path.split('/');
 for(let i=0;i<parts.length;i++){
  const name=parts[i];
  let found;
  // Native directories have constant-time point lookups. The in-memory
  // adapter reports missing children with plain errors, so fall back to
  // enumerating on ambiguous failures and never assume access was granted.
  if(folder.getFileHandle&&folder.getDirectoryHandle){
   try{
    found=await (i===parts.length-1?folder.getFileHandle(name):folder.getDirectoryHandle(name));
   }catch(error){
    if(error?.name==='NotFoundError')return null;
    if(error?.name==='NotAllowedError')fail('unreadable',path);
   }
   if(found&&found.name!==name)fail('conflict',path);
  }
  if(!found)for await(const h of folder.values()){
   if(key(h.name)!==key(name))continue;
   if(found||h.name!==name)fail('conflict',path);
   found=h;
  }
  if(!found)return null;
  if(i===parts.length-1){
   if(found.kind!=='file')fail('conflict',path);
   const f=await found.getFile();
   if(f.size>maxBytes(path))fail('limit',path);
   return new Uint8Array(await f.arrayBuffer());
  }
  if(found.kind!=='directory')fail('conflict',path);
  folder=found;
 }
 fail('unsafe',path);
}
async function assertAvailable(pr,path){
 if(pr.app.project!==pr||pr.app.isNoProjectSelected)fail('changed',path);
 if(await pr.getFileTabWithPath(pr.absolutePath(path)))fail('open',path);
}
async function write(pr,path,value,isNew=false){
 const fs=pr.fileSystem;
 if(value===null){
  // Never use recursive deletion for an imported file.
  const dir=await fs.getDirectoryHandle(parent(path));
  await dir.removeEntry(base(path),{recursive:false});
 }else{
  const h=await fs.getFileHandle(path,true);
  let w;
  try{w=await h.createWritable();await w.write(value);await w.close()}
  catch(error){
   try{await w?.abort()}catch{}
   // Creating a FileSystemHandle can leave an empty placeholder on disk.
   // Remove only that same, still empty file within this failed attempt.
   if(isNew)try{
    const now=await fs.getFileHandle(path);
    if((now===h||await h.isSameEntry(now))&&(await now.getFile()).size===0){
     const dir=await fs.getDirectoryHandle(parent(path));
     await dir.removeEntry(base(path),{recursive:false});
    }
   }catch{}
   throw error;
  }
 }
 if(!same(await current(pr,path),value))fail('changed',path);
}
async function refresh(pr,ops){
 try{
  await ScriptIndex.refresh(pr,ops.map(o=>o.path));
  await pr.app.packExplorer.refresh();
  return true;
 }catch{
  try{await pr.app.packExplorer.refresh()}catch{}
  return false;
 }
}
async function verifyIdentity(pr,entry){
 if(entry.directory&&!await entry.directory.isSameEntry(pr.baseDirectory))fail('changed');
}
async function history(pr){
 const entry=await store(pr);
 if(entry)await verifyIdentity(pr,entry);
 return entry;
}
// A library transfer can append an entity shortcut. Only this exact shortcut
// belongs to the operation. Never restore a stale snapshot of the whole list.
function cardState(pr,card){
 const rows=CreationFiles.records(pr);
 const item=rows.find(r=>r.kind==='entity'&&r.options.slug===card.slug&&r.options.namespace===card.namespace);
 if(item&&JSON.stringify(item.options)!==JSON.stringify(card))fail('changed',card.path);
 return {rows,item};
}
async function revert(pr,entry,touched=entry.ops,reverse=false){
 await verifyIdentity(pr,entry);
 if(library&&entry.card)cardState(pr,entry.card);
 const todo=[];
 for(const op of [...touched].reverse()){
  await assertAvailable(pr,op.path);
  const now=await current(pr,op.path);
  if(entry.pending&&same(now,op.before))continue;
  if(!same(now,op.after))fail('changed',op.path);
  todo.push(op);
 }
 if(!entry.pending){entry.pending=true;await store(pr,entry)}
 for(const op of todo){
  await assertAvailable(pr,op.path);
  if(!same(await current(pr,op.path),op.after))fail('changed',op.path);
  await write(pr,op.path,op.before,op.after===null);
 }
 if(library&&entry.card){
  const {rows,item}=cardState(pr,entry.card);
  if(item)CreationFiles.restore(pr,rows.filter(r=>r!==item));
 }
 for(const dir of entry.created||[]){
  try{
   const h=await pr.fileSystem.getDirectoryHandle(parent(dir));
   await h.removeEntry(base(dir),{recursive:false});
  }catch{} // A new sibling or a missing directory must never be removed.
 }
 // Only diagnostics edits to existing files can be reversed in both directions.
 // Persist the inverse after all writes. The same identity/byte guards protect redo.
 const inverse=reverse&&channel[0]==='quality'&&entry.ops.every(op=>op.before!=null&&op.after!=null)
  ?{...entry,pending:false,redo:!entry.redo,ops:entry.ops.map(op=>({path:op.path,before:op.after,after:op.before}))}:null;
 await store(pr,inverse);
 return refresh(pr,touched);
}
async function commit(pr,ctx,changes,authorized=[],options={}){
 const {signal,progress,card}=library?options:{};
 function check(){if(signal?.aborted)throw new DOMException('Cancelled','AbortError')}
 check();
 if(!changes.length)fail('empty');
 const existing=await history(pr);
 if(existing?.pending)fail('restore');
 const ops=[],paths=new Set(),created=new Set();
 let size=0;
 for(const {path,text} of changes){
  check();
  if(!valid(path)||!ctx.roots.some(root=>path.startsWith(root+'/'))||paths.has(key(path)))fail('unsafe',path);
  paths.add(key(path));
  await assertAvailable(pr,path);
  const before=await current(pr,path);
  if(before!==null&&!authorized.includes(path))fail('conflict',path);
  if(!same(before,ctx.files.has(path)?ctx.files.get(path):null))fail('changed',path);
  const after=bytes(text);
  if(after?.length>maxBytes(path))fail('limit',path);
  if(same(before,after))continue;
  size+=(before?.length||0)+(after?.length||0);
  if(size>limit.total*4||ops.length>=1024)fail('limit');
  for(let dir=parent(path);dir&&!ctx.dirs.has(dir);dir=parent(dir))created.add(dir);
  ops.push({path,before,after});
 }
 if(!ops.length)fail('empty');
 // New targets first. Source removal is always last.
 ops.sort((a,b)=>Number(a.after===null)-Number(b.after===null));
 const entry={ops,pending:true,created:[...created].sort((a,b)=>b.length-a.length),date:Date.now()};
 if(card){
  const {item,rows}=cardState(pr,card);
  if(item||rows.length>=100)fail('conflict',card.path);
  entry.card=card;
 }
 if(!pr.isLocal&&pr.baseDirectory?.isSameEntry)entry.directory=pr.baseDirectory;
 check();
 await store(pr,entry);
 const touched=[];
 try{
  for(const op of ops){
   check();
   await assertAvailable(pr,op.path);
   if(!same(await current(pr,op.path),op.before))fail('changed',op.path);
   touched.push(op);
   await write(pr,op.path,op.after,op.before===null);
   progress?.(touched.length,ops.length);
  }
  check();
  if(card){
   const {item,rows}=cardState(pr,card);
   if(item||rows.length>=100)fail('conflict',card.path);
   CreationFiles.remember(pr,'entity',card);
  }
  await store(pr,{...entry,pending:false});
 }catch(error){
  try{
   await revert(pr,entry,touched);
   if(existing)await store(pr,existing);
  }catch{fail('restore')}
  if(error?.name==='AbortError')throw error;
  fail('rollback',error.path);
 }
 return refresh(pr,ops);
}
async function exclusive(task){
 if(locked)fail('busy');
 locked=true;
 try{return await task()}finally{locked=false}
}
const api={
 history,current,same,get busy(){return locked},
 commit:(...args)=>exclusive(()=>commit(...args)),
 redo:pr=>exclusive(async()=>{const entry=await history(pr);if(!entry?.redo||entry.pending)fail('none');return revert(pr,entry,entry.ops,true)}),
 undo:pr=>exclusive(async()=>{const entry=await history(pr);if(!entry||entry.redo&&!entry.pending)fail('none');return revert(pr,entry,entry.ops,true)})
};
return api;
}
globalThis.EntityJournal=journal(['entity-designer']);
globalThis.LibraryJournal=journal(['library']);
globalThis.DesignerJournal=journal(['ui-designer']);
globalThis.DiagnosticsJournal=journal(['quality']);
globalThis.CustomJournal=journal(['block-components']);
const api=journal([]);
globalThis.ScriptJournal=api;
if(typeof module!=='undefined')module.exports=api;
})();
