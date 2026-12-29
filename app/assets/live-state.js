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
async function prepareDeploy(compiled,minimum){
 const {packs}=api.output(compiled),previous={};
 for(const p of packs)previous[p.id]=await transaction((l,j,v)=>v.get(p.id));
 return api.deploy(compiled,previous,minimum);
}
async function send(io,key,link,payload,valid){
 for(const [id,version] of Object.entries(payload.versions)){
  const reserved=await transaction((l,j,v)=>v.get(id));
  if(reserved){
   const i=version.findIndex((n,index)=>n!==reserved[index]);
   if(i<0||version[i]<reserved[i])throw Error('changed');
  }
 }
 const blob=await api.archive(payload.files);
 if(!valid())throw Error('changed');
 const detail=payload.packs.map(p=>p.key+' '+payload.versions[p.id].join('.')).join(' · ');
 // Reserve version numbers before crossing the Android process boundary. A return
 // from the activity cannot tell us whether Minecraft accepted the new packs.
 const state=await update(key,add(link,'prepared',payload.files.size,detail),(j,v)=>{
  for(const [id,version] of Object.entries(payload.versions))v.put(version,id);
 });
 if(!valid())throw Error('changed');
 const name='SuperiorBridge-'+Date.now()+'.mcaddon';
 if(io?.deploy&&await io.deploy(blob,name))return update(key,add(state,'sent',0,detail));
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 return update(key,add(state,'download',0,detail));
}
globalThis.LiveState=Object.freeze({get,update,add,sync,undo,recover,disconnect,prepareDeploy,send});
})();
