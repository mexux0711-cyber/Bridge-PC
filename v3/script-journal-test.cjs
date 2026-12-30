// In-memory File System Access and IDB adapters with deterministic faults.
// Run with node --test v3/script-journal-test.cjs.
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {parent,base,join}=require('../app/assets/script-files.js');
const source='BP/commands/main.js',target='BP/scripts/new/main.js',entry='BP/manifest.json';
const original='\ufeffimport { world } from "@minecraft/server";\r\n';
const move=[{path:source,text:null},{path:target,text:original},{path:entry,text:'updated'}];
const allowed=[source,entry];
const encode=text=>new TextEncoder().encode(text);
function restart(){
 const path=require.resolve('../app/assets/script-journal.js');
 delete require.cache[path];
 return require(path);
}

function fixture(){
 const data=new Map([[source,encode(original)],[entry,encode('original')]]);
 const ids=new Map([[source,Symbol()],[entry,Symbol()]]);
 const dirs=new Set(['','BP','BP/commands']);
 const db=new Map(),events=[],tabs=new Set(),updates=[];
 let once=null;
 function fault(operation,path){
  events.push([operation,path]);
  if(once&&once(operation,path)){
   once=null;
   throw Error('simulated failure: '+operation);
  }
 }
 // A writable stream stages bytes until close(). Creating a new handle does
 // materialize an empty file even if the stream never opens or is aborted.
 function file(path){
  if(!ids.has(path))ids.set(path,Symbol());
  return {kind:'file',name:base(path),id:ids.get(path),
   async isSameEntry(other){return this.id===other.id},
   async getFile(){fault('read',path);return new Blob([data.get(path)])},
   async createWritable(){
    fault('stream',path);
    let staged;
    return {
     async write(bytes){fault('write',path);staged=bytes.slice()},
     async close(){fault('close',path);data.set(path,staged);fault('after',path)},
     async abort(){staged=null}
    };
   }
  };
 }
 function directory(path){
  if(!dirs.has(path))throw Error('missing directory: '+path);
  return {kind:'directory',name:base(path),
   async *values(){
    for(const dir of dirs)if(dir&&parent(dir)===path)yield directory(dir);
    for(const name of data.keys())if(parent(name)===path)yield file(name);
   },
   async removeEntry(name,{recursive}){
    assert.equal(recursive,false);
    const item=join(path,name);
    fault('remove',item);
    if(data.delete(item)){ids.delete(item);return}
    if([...dirs,...data.keys()].some(p=>p.startsWith(item+'/')))throw Error('not empty');
    if(!dirs.delete(item))throw Error('missing entry');
   }
  };
 }
 const fs={
  async getDirectoryHandle(path){return directory(path)},
  async getFileHandle(path,create){
   if(!data.has(path)){
    assert.equal(create,true);
    fault('create',path);
    for(let dir=parent(path);dir;dir=parent(dir))dirs.add(dir);
    data.set(path,new Uint8Array());
   }
   return file(path);
  }
 };
 // Transaction boundaries deliberately copy values, matching IndexedDB's
 // structured cloning and making persisted pending flags independent.
 globalThis.indexedDB={
  open(){
   const request={result:{
    close(){},
    transaction(){
     const tx={objectStore(){return {
      put(value,key){return schedule(()=>{fault(value.pending?'backup':'confirm',key);db.set(key,structuredClone(value))})},
      get(key){return schedule(()=>structuredClone(db.get(key)))},
      delete(key){return schedule(()=>{fault('clear',key);db.delete(key)})}
     }}};
     function schedule(task){
      const result={};
      queueMicrotask(()=>{
       try{result.result=task();tx.oncomplete()}
       catch(e){tx.error=e;tx.onabort()}
      });
      return result;
     }
     return tx;
    }
   }};
   queueMicrotask(()=>request.onsuccess());
   return request;
  }
 };
 globalThis.ScriptIndex={async refresh(project,paths){fault('index');updates.push(paths)}};
 const pr={projectPath:'~local/projects/Test',name:'Test',bpUuid:'id',isLocal:true,
  fileSystem:fs,absolutePath:p=>'~local/projects/Test/'+p,
  async getFileTabWithPath(p){return tabs.has(p)?{}:null},
  app:{packExplorer:{async refresh(){events.push(['explorer'])}}}
 };
 pr.app.project=pr;
 const snapshot=()=>({roots:['BP'],files:structuredClone(data),dirs:new Set(dirs)});
 const initial=snapshot();
 function restored(){
  assert.deepEqual(data,initial.files);
  assert.deepEqual(dirs,initial.dirs);
 }
 function fail(op,path){once=(event,p)=>event===op&&(!path||p===path)}
 return {pr,j:restart(),data,dirs,tabs,events,updates,initial,snapshot,restored,fail};
}

test('repair saves original bytes, copies before removal, refreshes and undoes after restart',async()=>{
 const {j,pr,initial,events,updates,data,restored}=fixture();
 assert.equal(await j.commit(pr,initial,move,allowed),true);
 assert.deepEqual(data.get(target),encode(original));
 assert.equal(data.has(source),false);
 assert.deepEqual(updates,[[target,entry,source]]);
 const order=events.map(([op])=>op);
 assert.ok(order.indexOf('backup')<order.indexOf('create'));
 assert.ok(order.lastIndexOf('close')<order.indexOf('remove'));
 assert.equal((await j.history(pr)).pending,false);
 const reopened=restart();
 assert.equal(await reopened.undo(pr),true);
 restored();
 assert.equal(await reopened.history(pr),undefined);
 assert.equal(updates.length,2);
 await assert.rejects(reopened.undo(pr),{code:'none'});
});

test('preflight rejects unsafe paths, collisions and stale approval before writing',async()=>{
 const {j,pr,initial,data,dirs,events}=fixture();
 await assert.rejects(j.commit(pr,initial,[{path:'BP/../bad.js',text:''}]),{code:'unsafe'});
 await assert.rejects(j.commit(pr,initial,[{path:'RP/scripts/main.js',text:''}]),{code:'unsafe'});
 await assert.rejects(j.commit(pr,initial,[{path:target,text:''},{path:target.toUpperCase(),text:'x'}]),{code:'unsafe'});
 await assert.rejects(j.commit(pr,initial,move),{code:'conflict'});
 data.set(source,encode('new checkout'));
 await assert.rejects(j.commit(pr,initial,move,allowed),{code:'changed'});
 data.set(source,encode(original));
 dirs.add('BP/scripts');
 dirs.add(parent(target));
 data.set(target,encode('arrived after preview'));
 await assert.rejects(j.commit(pr,initial,move,allowed),{code:'conflict'});
 assert.deepEqual(data.get(target),encode('arrived after preview'));
 pr.app.project={};
 await assert.rejects(j.commit(pr,initial,move,allowed),{code:'changed'});
 assert.ok(events.every(([event])=>event==='read'));
});

test('open tabs including saved tabs block overwrite, source removal and undo',async()=>{
 const {j,pr,tabs,initial,restored}=fixture();
 tabs.add(pr.absolutePath(entry));
 await assert.rejects(j.commit(pr,initial,move,allowed),{code:'open'});
 tabs.clear();
 tabs.add(pr.absolutePath(source));
 await assert.rejects(j.commit(pr,initial,move,allowed),{code:'open'});
 restored();
 tabs.clear();
 await j.commit(pr,initial,move,allowed);
 tabs.add(pr.absolutePath(target));
 await assert.rejects(j.undo(pr),{code:'open'});
 tabs.clear();
 await j.undo(pr);
 restored();
});

for(const [phase,path] of [
 ['read',entry],['backup'],['create',target],['stream',target],['write',target],['close',target],
 ['write',entry],['after',entry],['remove',source],['confirm']
]){
 test('failure during '+phase+' '+(path||'')+' leaves original files intact',async()=>{
  const {j,pr,initial,restored,fail}=fixture();
  fail(phase,path);
  const pattern=phase==='read'||phase==='backup'?/simulated failure/:{code:'rollback'};
  await assert.rejects(j.commit(pr,initial,move,allowed),pattern);
  restored();
  assert.equal(await j.history(pr),undefined);
  assert.equal(j.busy,false);
 });
}

test('new file without replacement permission, no recursive removal of new siblings',async()=>{
 const {j,pr,initial,data,dirs}=fixture();
 await j.commit(pr,initial,[{path:target,text:''}]);
 assert.deepEqual(data.get(target),new Uint8Array());
 data.set('BP/scripts/new/later.js',encode('another file'));
 await j.undo(pr);
 assert.ok(!data.has(target));
 assert.ok(dirs.has(parent(target)));
 assert.deepEqual(data.get('BP/scripts/new/later.js'),encode('another file'));
});

test('a failed second import preserves the earlier undo',async()=>{
 const {j,pr,initial,snapshot,fail,restored}=fixture();
 await j.commit(pr,initial,[{path:target,text:'one'}]);
 fail('write',target);
 await assert.rejects(j.commit(pr,snapshot(),[{path:target,text:'two'}],[target]),{code:'rollback'});
 await j.undo(pr);
 restored();
});

test('undo preflights all paths and refuses to overwrite a later edit',async()=>{
 const {j,pr,initial,snapshot,data,restored}=fixture();
 await j.commit(pr,initial,move,allowed);
 for(const edit of ['external edit','']){
  data.set(target,encode(edit));
  const edited=snapshot();
  await assert.rejects(j.undo(pr),{code:'changed'});
  assert.deepEqual(data,edited.files);
  assert.equal((await j.history(pr)).pending,false);
 }
 data.set(target,encode(original));
 await j.undo(pr);
 restored();
});

test('a backup left pending by an interrupted rollback is recoverable after restart',async()=>{
 const {j,pr,initial,fail,restored}=fixture();
 const getFileHandle=pr.fileSystem.getFileHandle;
 pr.fileSystem.getFileHandle=async(path,create)=>{
  if(path===entry){
   fail('remove',target);
   throw Error('could not write the new manifest');
  }
  return getFileHandle(path,create);
 };
 await assert.rejects(j.commit(pr,initial,move,allowed),{code:'restore'});
 pr.fileSystem.getFileHandle=getFileHandle;
 const reopened=restart();
 assert.equal((await reopened.history(pr)).pending,true);
 await reopened.undo(pr);
 restored();
});

test('interrupted undo survives restart, blocks other commits and resumes only remaining files',async()=>{
 const {j,pr,initial,data,fail,restored}=fixture();
 await j.commit(pr,initial,move,allowed);
 fail('write',source);
 await assert.rejects(j.undo(pr),/simulated failure/);
 assert.equal(data.has(source),false,'a failed stream left an empty source file');
 fail('write',entry);
 await assert.rejects(restart().undo(pr),/simulated failure/);
 assert.deepEqual(data.get(source),encode(original));
 assert.deepEqual(data.get(entry),encode('updated'));
 const reopened=restart();
 assert.equal((await reopened.history(pr)).pending,true);
 await assert.rejects(reopened.commit(pr,initial,move,allowed),{code:'restore'});
 await reopened.undo(pr);
 restored();
});

test('failed index refresh reports a committed, undoable batch',async()=>{
 const {j,pr,initial,fail,events,restored}=fixture();
 fail('index');
 assert.equal(await j.commit(pr,initial,move,allowed),false);
 assert.ok(events.some(([e])=>e==='explorer'));
 assert.equal((await j.history(pr)).pending,false);
 await j.undo(pr);
 restored();
});

test('only one batch at a time',async()=>{
 const {j,pr,initial,restored}=fixture();
 const pending=j.commit(pr,initial,move,allowed);
 await assert.rejects(j.commit(pr,initial,move,allowed),{code:'busy'});
 await assert.rejects(j.undo(pr),{code:'busy'});
 await pending;
 await j.undo(pr);
 restored();
});

test('diagnostics can redo a reviewed repair after restart but cannot overwrite a later save',async()=>{
 const {pr,initial,data}=fixture();
 const j=globalThis.DiagnosticsJournal;
 await j.commit(pr,initial,[{path:entry,text:'edited'}],[entry]);
 await j.undo(pr);
 assert.deepEqual(data.get(entry),encode('original'));
 restart();
 const restored=globalThis.DiagnosticsJournal;
 assert.equal((await restored.history(pr))?.redo,true);
 await restored.redo(pr);
 assert.deepEqual(data.get(entry),encode('edited'));
 await restored.undo(pr);
 data.set(entry,encode('external'));
 await assert.rejects(restored.redo(pr),{code:'changed'});
 assert.deepEqual(data.get(entry),encode('external'));
});

test('library cancellation after a write rolls back the entire batch and leaves no shortcut',async()=>{
 const {pr,initial,restored}=fixture();
 const j=globalThis.LibraryJournal,ctrl=new AbortController();
 let rows=[];
 globalThis.CreationFiles={records:()=>rows,remember:()=>assert.fail(),restore:()=>assert.fail()};
 const card={designer:1,namespace:'wind',slug:'brisa',name:'Brisa',path:'BP/entities/brisa.json'};
 await assert.rejects(j.commit(pr,initial,move,allowed,{
  card,signal:ctrl.signal,progress:(count,total)=>{assert.equal(count,1);assert(total>1);ctrl.abort()}
 }),{name:'AbortError'});
 restored();
 assert.equal(await j.history(pr),undefined);
 assert.deepEqual(rows,[]);
});

test('library undo removes only the imported shortcut and guards edits after a restart',async()=>{
 const {pr,initial,restored}=fixture();
 const j=globalThis.LibraryJournal;
 let rows=[];
 globalThis.CreationFiles={records:()=>rows,remember:(_p,kind,options)=>rows.unshift({kind,options}),restore:(_p,data)=>{rows=data}};
 const path='BP/entities/brisa.json',card={designer:1,namespace:'wind',slug:'brisa',name:'Brisa',path};
 await j.commit(pr,initial,[{path,text:'{}'}],[],{card});
 assert.equal(rows[0].options.slug,'brisa');
 const other={kind:'script',options:{name:'Outside'}};
 rows.push(other);
 restart();
 rows[0].options.name='Edited';
 await assert.rejects(globalThis.LibraryJournal.undo(pr),{code:'changed'});
 rows[0].options.name='Brisa';
 await globalThis.LibraryJournal.undo(pr);
 assert.deepEqual(rows,[other]);
 restored();
});
