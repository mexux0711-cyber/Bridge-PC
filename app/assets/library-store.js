// Superior Bridge · IMe and Hirxs · GPL-3.0
// Only small searchable records are read on opening a shelf. Blobs are fetched by key.
const MiB=1048576, maxPackage=34*MiB, maxBackup=480*MiB;
const fail=code=>{throw Object.assign(Error(code),{code})};
const ensure=(condition,code='invalid')=>{if(!condition)fail(code)};
const cancelled=signal=>{if(signal?.aborted)throw new DOMException('','AbortError')};
export async function sha(bytes){
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
let opened;
function database(){
 return opened??=new Promise((resolve,reject)=>{
  const r=indexedDB.open('superior.resources.1',1);
  r.onupgradeneeded=()=>{for(const name of ['heads','revisions','bytes','prefs'])r.result.createObjectStore(name)};
  r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();opened=null};resolve(r.result)};
  r.onerror=()=>reject(r.error);
 }).catch(e=>{opened=null;throw e});
}
async function transaction(names,write,work,signal){
 const db=await database();
 cancelled(signal);
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(names,write?'readwrite':'readonly');
  const abort=()=>{try{tx.abort()}catch{}};
  signal?.addEventListener('abort',abort,{once:true});
  let result,reason;
  const run=req=>new Promise((ok,bad)=>{req.onsuccess=()=>ok(req.result);req.onerror=()=>bad(req.error)});
  const store=key=>tx.objectStore(key);
  const clear=()=>signal?.removeEventListener('abort',abort);
  tx.oncomplete=()=>{clear();resolve(result)};
  tx.onabort=()=>{clear();reject(reason||tx.error||new DOMException('','AbortError'))};
  Promise.resolve(work(store,run)).then(v=>result=v,e=>{reason=e;abort()});
 });
}
const all=name=>transaction([name],false,(get,run)=>run(get(name).getAll()));
const one=(name,key)=>transaction([name],false,(get,run)=>run(get(name).get(key)));
const write=(name,key,value)=>transaction([name],true,(get,run)=>run(get(name).put(value,key)));
export const list=()=>all('heads');
export const preferences=async()=>new Map((await all('prefs')).filter(p=>p?.key).map(p=>[p.key,p]));
export async function mark(key,fields){
 return transaction(['prefs'],true,async(get,run)=>{
  const s=get('prefs'),previous=await run(s.get(key));
  const next={...previous,key,...fields};
  await run(s.put(next,key));return next;
 });
}
export const history=async id=>(await all('revisions')).filter(row=>row.id===id).sort((a,b)=>b.time-a.time);
export const versionKey=m=>m.id+'@'+m.version;
export const compare=(a,b)=>a.localeCompare(b,'en',{numeric:true});
export async function load(row){
 const blob=await one('bytes',row.key);
 ensure(blob&&blob.size===row.size&&await sha(await blob.arrayBuffer())===row.hash,'corrupt');
 return blob;
}
async function record(blob,manifest){
 ensure(blob.size>0&&blob.size<=maxPackage,'limit');
 const {id,name,type,version,identifier,target,origin,author,credits,license,description,thumbnail,root}=manifest;
 return {row:{id,name,type,version,identifier,target,origin,author,credits,license,description,thumbnail,root,
  key:versionKey(manifest),hash:await sha(await blob.arrayBuffer()),time:Date.now(),size:blob.size},blob};
}
async function storeRecords(entries,signal){
 const estimate=await globalThis.navigator?.storage?.estimate?.().catch(()=>null);
 const size=entries.reduce((n,e)=>n+e.blob.size,0);
 if(estimate?.quota&&estimate.quota-estimate.usage<size+2*MiB)fail('space');
 return transaction(['heads','revisions','bytes','prefs'],true,async(get,run)=>{
  for(const {row,blob,pref,active=true} of entries){
   cancelled(signal);
   const old=await run(get('revisions').get(row.key));
   ensure(!old||old.hash===row.hash,'conflict');
   if(!old){
    await run(get('bytes').add(blob,row.key));await run(get('revisions').add(row,row.key));
   }
   if(active)await run(get('heads').put(old||row,row.id));
   if(pref)await run(get('prefs').put(pref,pref.key));
  }
  return entries.length;
 },signal);
}
export async function save(blob,manifest,signal){
 const entry=await record(blob,manifest);
 await storeRecords([entry],signal);return entry.row;
}
export async function activate(row){
 await load(row);
 await transaction(['heads','revisions'],true,async(get,run)=>{
  const saved=await run(get('revisions').get(row.key));
  ensure(saved?.hash===row.hash,'changed');
  await run(get('heads').put(saved,saved.id));
 });
}
export async function remove(row){
 await transaction(['heads','revisions','bytes','prefs'],true,async(get,run)=>{
  const current=await run(get('heads').get(row.id));
  ensure(current?.key===row.key,'changed');
  const keys=await run(get('revisions').getAllKeys(IDBKeyRange.bound(row.id+'@',row.id+'@\uffff')));
  for(const k of keys){get('revisions').delete(k);get('bytes').delete(k)}
  get('heads').delete(row.id);get('prefs').delete(row.id);
 });
}
// Length-framed package blobs avoid concatenating or inflating binary archives.
// Validate the entire set before opening the single restore transaction.
const magic='superior-library-backup/1\n';
export async function backup(signal,progress){
 const rows=await all('revisions'),heads=new Set((await list()).map(r=>r.key)),prefs=await preferences();
 ensure(rows.length,'empty');ensure(rows.length<=4096,'limit');
 const records=[],chunks=[];
 let bytes=0;
 for(const row of rows){
  cancelled(signal);
  ensure((bytes+=row.size)<=maxBackup,'limit');
  chunks.push(await load(row));
  const {favorite=false,tags=[]}=prefs.get(row.id)||{};
  records.push({key:row.key,hash:row.hash,size:row.size,active:heads.has(row.key),favorite,tags});
  progress?.(records.length,rows.length);
 }
 const header=new TextEncoder().encode(JSON.stringify(records));
 ensure(header.byteLength<2*MiB,'limit');
 return new Blob([magic,String(header.length).padStart(8,'0'),header,...chunks],{type:'application/octet-stream'});
}
export async function readBackup(file,decode,signal,progress){
 ensure(file.size<=maxBackup+3*MiB,'limit');
 const start=magic.length+8,head=await file.slice(0,start).text();
 ensure(head.startsWith(magic)&&/^\d{8}$/.test(head.slice(magic.length)));
 const length=Number(head.slice(magic.length));ensure(length<2*MiB);
 let pos=start+length;
 const index=JSON.parse(await file.slice(start,pos).text());
 ensure(Array.isArray(index)&&index.length>0&&index.length<=4096);
 const seen=new Set(),active=new Set(),entries=[];
 for(const r of index){
  cancelled(signal);
  ensure(Number.isSafeInteger(r.size)&&r.size>0&&r.size<=maxPackage&&pos+r.size<=file.size);
  ensure(!seen.has(r.key)&&typeof r.active==='boolean'&&typeof r.favorite==='boolean'&&Array.isArray(r.tags)&&r.tags.length<=12&&r.tags.every(t=>typeof t==='string'&&t.length<=36));
  const blob=file.slice(pos,pos+r.size,'application/json');
  const {manifest}=await decode(blob);
  const entry=await record(blob,manifest);
  ensure(r.key===entry.row.key&&r.hash===entry.row.hash,'corrupt');
  if(r.active){
   ensure(!active.has(manifest.id));active.add(manifest.id);
   entry.pref={key:manifest.id,favorite:r.favorite,tags:r.tags};
  }
  entry.active=r.active;
  entries.push(entry);seen.add(r.key);pos+=r.size;
  progress?.(entries.length,index.length);
 }
 ensure(pos===file.size&&entries.every(e=>active.has(e.row.id)));
 return {entries,restore:signal=>storeRecords(entries,signal)};
}
const endpoint='https://raw.githubusercontent.com/mexux0711-cyber/Bridge-Movile/main/app/assets/';
const types=['model','texture','animation','sound','particle','entity','block','item','json-ui','ddui','script'];
export function validateIndex(index){
 ensure(index?.format==='superior-library-index/1'&&Number.isSafeInteger(index.revision)&&index.revision>0&&
  Array.isArray(index.items)&&index.items.length<=250);
 const keys=new Set();
 for(const r of index.items){
  ensure(/^resource\.[a-f0-9]{32}$/.test(r.id)&&!keys.has(r.id)&&types.includes(r.type)&&
   /^[a-f0-9]{64}$/.test(r.hash)&&Number.isSafeInteger(r.size)&&r.size>0&&r.size<=maxPackage&&
   /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(r.version)&&typeof r.name==='string'&&r.name.length<=80&&
   ['target','identifier','author','license','description'].every(k=>typeof r[k]==='string'&&r[k].length<=500)&&
   r.author.trim()&&r.license.trim()&&r.file==='library-'+r.hash+'.brresource.json');
  keys.add(r.id);
 }
 return index;
}
async function fetchBlob(url,limit,signal,progress){
 const controller=new AbortController(),cancel=()=>controller.abort();
 cancelled(signal);signal?.addEventListener('abort',cancel,{once:true});
 const timer=setTimeout(cancel,60000);
 try{
  const response=await fetch(url,{cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
  ensure(response.ok&&response.body,'offline');
  ensure(Number(response.headers.get('Content-Length'))<=limit,'limit');
  const reader=response.body.getReader(),parts=[];
  let size=0;
  for(;;){
   cancelled(signal);
   const {value,done}=await reader.read();if(done)break;
   if((size+=value.byteLength)>limit){controller.abort();fail('limit')}
   parts.push(value);progress?.(size,limit);
  }
  return new Blob(parts,{type:'application/json'});
 }catch(e){cancelled(signal);if(typeof e.code==='string')throw e;fail('offline')}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
}
export async function community(signal,refresh=false){
 const bundled=validateIndex(JSON.parse(await (await fetchBlob('/library-index.json',512*1024,signal)).text()));
 const cached=await one('prefs','@community');
 const current=cached?.revision>bundled.revision?validateIndex(cached):bundled;
 if(!refresh)return current;
 const next=validateIndex(JSON.parse(await (await fetchBlob(endpoint+'library-index.json',512*1024,signal)).text()));
 if(next.revision<=current.revision)return current;
 for(const r of next.items){
  const prior=current.items.find(old=>old.id===r.id);
  if(prior)ensure(compare(r.version,prior.version)>0||r.version===prior.version&&r.hash===prior.hash,'conflict');
 }
 await write('prefs','@community',next);return next;
}
export async function fetchResource(row,signal,progress){
 validateIndex({format:'superior-library-index/1',revision:1,items:[row]});
 let blob;
 try{blob=await fetchBlob('/'+row.file,row.size,signal,progress)}
 catch(e){cancelled(signal);blob=await fetchBlob(endpoint+row.file,row.size,signal,progress)}
 ensure(blob.size===row.size&&await sha(await blob.arrayBuffer())===row.hash,'corrupt');
 return blob;
}
