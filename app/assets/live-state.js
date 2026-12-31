// Superior Bridge • IMe and hirxs • GPL-3.0
// Keep project state and the recovery journal on this device, outside .brproject.
(() => {
'use strict';
const api=LiveSync;
let db;
const database=()=>db??=new Promise((ok,bad)=>{
 const r=indexedDB.open('superior.live.v1',1);
 r.onupgradeneeded=()=>{for(const name of ['links','journal','versions'])r.result.createObjectStore(name)};
 r.onsuccess=()=>ok(r.result);
 r.onerror=()=>bad(Error('storage'));
});
async function transaction(fn,write=false){
 const conn=await database();
 return new Promise((ok,bad)=>{
  const tx=conn.transaction(['links','journal','versions'],write?'readwrite':'readonly',{durability:'strict'});
  let result;
  try{result=fn(...['links','journal','versions'].map(n=>tx.objectStore(n)))}
  catch{tx.abort();bad(Error('storage'));return}
  tx.oncomplete=()=>ok(result?.result);
  tx.onabort=tx.onerror=()=>bad(Error('storage'));
 });
}
const journalKey=(key,slot)=>[key,slot];
const get=async key=>(await transaction(l=>l.get(key)))||{mode:'manual',backups:[],history:[],rev:0};
function update(key,link,fn=()=>{}){
 const next={...link,rev:link.rev+1};
 return transaction((l,j,v)=>{l.put(next,key);fn(j,v)},true).then(()=>next);
}
const add=(link,status,n=0,detail='')=>({...link,history:[{status,n,detail,when:Date.now()},...link.history.slice(0,39)]});
async function recover(io,key,link){
 const row=await transaction((l,j)=>j.get(journalKey(key,'pending')));
 if(!row)throw Error('restore');
 await api.restore(io,row);
 const next=row.undo?{...link,prior:row.prior,backups:link.backups.slice(1)}:link;
 return update(key,add({...next,pending:false,mode:'manual',advice:null},'restored',row.changes.length),j=>{
  j.delete(journalKey(key,'pending'));
  if(row.undo)j.delete(journalKey(key,row.undo));
 });
}
async function undo(io,key,link){
 const slot=link.backups[0]?.slot;
 const row=await transaction((l,j)=>j.get(journalKey(key,slot)));
 if(!row||link.pending||row.id!==link.root.id)throw Error('restore');
 // Refuse a revert if an installed manifest was swapped, even if it was unchanged
 // during the original update. Validate every old hash before opening the journal.
 const scan=await io.scan(row.id);
 for(const {path,id} of Object.values(link.prior.destinations)){
  if(!scan.some(p=>p.path===path&&p.manifest?.header?.uuid?.toLowerCase()===id))throw Error('conflict');
 }
 for(const c of row.changes){
  if(await api.sha(await io.read(row.id,c.path))!==c.afterHash)throw Object.assign(Error('conflict'),{path:c.path});
 }
 const next=await update(key,{...link,pending:true,mode:'manual'},j=>j.put({...row,undo:slot},journalKey(key,'pending')));
 return recover(io,key,next);
}
async function sync(io,key,link,plan,valid,game){
 let next=link;
 const advice=api.reload(plan.changes.map(c=>c.path),game);
 if(!plan.changes.length&&link.prior)return update(key,add({...link,dirty:false},'same'));
 await api.apply(io,plan,{
  async begin(row){
   next=await update(key,{...link,pending:true},j=>j.put(row,journalKey(key,'pending')));
  },
  async abort(){
   next=await update(key,add({...next,pending:false,mode:'manual'},'cancelled'),j=>j.delete(journalKey(key,'pending')));
  },
  async commit(row,prior){
   const slot=next.rev;
   const all=row.changes.length?[{slot,when:row.when,n:row.changes.length},...link.backups]:link.backups;
   const state={...next,dirty:false,pending:false,prior,advice,backups:all.slice(0,3)};
   next=await update(key,add(state,'synced',row.changes.length),j=>{
    j.delete(journalKey(key,'pending'));
    if(row.changes.length)j.put(row,journalKey(key,slot));
    for(const old of all.slice(3))j.delete(journalKey(key,old.slot));
   });
  }
 },valid);
 return next;
}
async function disconnect(io,key,link){
 if(link.pending)throw Error('restore');
 const all=await transaction(l=>l.getAll());
 const id=link.root.id;
 const next=await update(key,add({rev:link.rev,history:link.history,mode:'manual',backups:[]},'disconnected'),j=>{
  for(const row of link.backups)j.delete(journalKey(key,row.slot));
 });
 if(all.filter(x=>x.root?.id===id).length===1)await io.release?.(id);
 return next;
}
// Merge legacy export strings and deployment arrays lazily, per UUID. A pending
// receipt survives process death between the external handoff and local commit.
const legacy=id=>localStorage.getItem('superior.export.'+id);
async function known(ids){
 const values=Object.create(null);
 await transaction((l,j,v)=>{
  for(const id of ids){
   const prior=v.get(id),pending=v.get('pending:'+id);
   pending.onsuccess=()=>{values[id]=api.highest(prior.result,pending.result,legacy(id))};
  }
 });
 return values;
}
async function reserve(versions){
 let stale=false;
 try{
  await transaction((l,j,v)=>{
   for(const [id,value] of Object.entries(versions)){
    const prior=v.get(id),pending=v.get('pending:'+id);
    pending.onsuccess=()=>{
     if(api.compare(value,api.highest(prior.result,pending.result,legacy(id)))<=0){
      stale=true;v.transaction.abort();return;
     }
     v.put(value,'pending:'+id);
    };
   }
  },true);
 }catch(err){throw stale?Error('changed'):err}
}
async function settle(versions,saved){
 await transaction((l,j,v)=>{
  for(const [id,value] of Object.entries(versions)){
   const pending=v.get('pending:'+id);
   pending.onsuccess=()=>{
    if(pending.result&&api.compare(value,pending.result)===0){
     if(saved)v.put(value,id);
     v.delete('pending:'+id);
    }
   };
  }
 },true);
 if(saved)for(const [id,value] of Object.entries(versions)){
  try{localStorage.setItem('superior.export.'+id,api.highest(value,legacy(id)).join('.'))}catch{}
 }
}
let delivering=false;
async function deliver(versions,write){
 if(delivering)throw Error('busy');
 delivering=true;
 try{
  if(versions)await reserve(versions);
  let saved=false;
  try{saved=await write();return saved}
  finally{if(versions)await settle(versions,!!saved)}
 }finally{delivering=false}
}
function bind(tx){
 const versions=tx.versions;
 tx.commit=()=>deliver(versions,()=>true);
}
let exporting=false;
async function exclusive(action){
 if(exporting)throw Error('busy');
 exporting=true;
 try{
  if(!navigator.locks)return await action();
  return await navigator.locks.request('superior-live-sync',{ifAvailable:true},lock=>{
   if(!lock)throw Error('busy');
   return action();
  });
 }finally{exporting=false}
}
async function exportPack(project,enabled,compile,write){
 return exclusive(async()=>{
  const tx={storage:localStorage,manual:!enabled};
  while(project.app.project===project){
   let bytes;
   try{bytes=await compile(tx)}
   catch(err){if(err.message==='recheck')continue;throw err}
   if(!bytes)return false;
   if(bytes.length<25||project.app.project!==project)throw Error('changed');
   return deliver(tx?.versions,async()=>{
    await tx.verify?.();
    if(project.app.project!==project)throw Error('changed');
    return write(bytes);
   });
  }
  throw Error('changed');
 });
}
async function download(blob,name){
 if(globalThis.BridgePC?.saveDownload)return BridgePC.saveDownload(blob,name);
 if(globalThis.AndroidSaveDownload)return AndroidSaveDownload(blob,name);
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 return true; // Browser-only preview. The hosts use completion callbacks above.
}
async function prepareDeploy(compiled,minimum){
 const {packs}=api.output(compiled);
 return api.deploy(compiled,await known(packs.map(p=>p.id)),minimum);
}
async function send(io,key,link,payload,valid){
 const blob=await api.archive(payload.files);
 if(!valid())throw Error('changed');
 const detail=payload.packs.map(p=>p.key+' '+payload.versions[p.id].join('.')).join(' · ');
 const name='SuperiorBridge-'+Date.now()+'.mcaddon';
 let state;
 const status=await deliver(payload.versions,async()=>{
  if(!valid())throw Error('changed');
  await payload.verify?.();
  state=await update(key,add(link,'prepared',payload.files.size,detail));
  if(!valid())throw Error('changed');
  if(io?.deploy&&await io.deploy(blob,name))return 'sent';
  return await download(blob,name)?'download':false;
 });
 return update(key,add(state,status||'cancelled',0,detail));
}
globalThis.LiveState=Object.freeze({busy:()=>delivering||exporting,get,update,add,sync,undo,recover,disconnect,known,bind,download,exportPack,exclusive,prepareDeploy,send});
})();
