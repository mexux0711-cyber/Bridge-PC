// Superior Bridge · IMe and hirxs · GPL-3.0
// Only the native Windows host can authorize roots. A plain browser has no such adapter.
(() => {
 'use strict';
 const channel=window.chrome?.webview;
 if(!channel?.postMessage || window!==window.top)return;
 let request=0;
 const pending=new Map();
 channel.addEventListener('message',({data})=>{
  if(typeof data!=='string'||!data.startsWith('SB1\t'))return;
  const [,serial,status,value]=data.split('\t');
  const entry=pending.get(serial);
  if(!entry)return;
  pending.delete(serial);
  if(status==='ok')entry.resolve(value);
  else entry.reject(Error(value||'unsafe'));
 });
 function call(op,id='',path='',expected='',body=''){
  const key=String(++request);
  const fields=['SB1',key,op,window.BridgeLocale?.code||'en',id,path,expected,body];
  if(fields.some(x=>typeof x!=='string'||x.includes('\t')))throw Error('unsafe');
  return new Promise((resolve,reject)=>{
   pending.set(key,{resolve,reject});
   try { channel.postMessage(fields.join('\t')); }
   catch(e) { pending.delete(key); reject(e); }
  });
 }
 function encode(bytes){
  if(bytes===null)return '-';
  if(!(bytes instanceof Uint8Array)||bytes.length>32*1024*1024)throw Error('unsafe');
  const parts=[];
  for(let i=0;i<bytes.length;i+=49152)parts.push(btoa(String.fromCharCode(...bytes.subarray(i,i+49152))));
  return parts.join('');
 }
 function decode(s){
  if(s==='-')return null;
  const bytes=new Uint8Array(s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0));
  for(let i=0,pos=0;i<s.length;i+=65536){
   const part=atob(s.slice(i,i+65536));
   for(let j=0;j<part.length;j++)bytes[pos++]=part.charCodeAt(j);
  }
  return bytes;
 }
 window.MinecraftTarget=Object.freeze({
  list:async()=>JSON.parse(await call('list')),
  pick:async()=>JSON.parse(await call('pick')),
  release:async id=>{await call('release',id)},
  open:async id=>{await call('open',id)},
  async scan(id){
   const {parse}=await import('/quality-core.js');
   return JSON.parse(await call('scan',id)).map(({path,raw})=>{
    if(raw)try {
     const {doc,errors}=parse(raw);
     if(!errors.length&&doc&&typeof doc==='object'&&!Array.isArray(doc))return {path,manifest:doc};
    }catch { /* unreadable manifest stays visible */ }
    return {path,manifest:null};
   });
  },
  hashes:async(id,paths)=>{
   if(!paths.length)return [];
   if(paths.length>128||paths.some(x=>/[\r\n]/.test(x)))throw Error('unsafe');
   return JSON.parse(await call('hashes',id,paths.join('\n')));
  },
  read:async(id,path)=>decode(await call('read',id,path)),
  write:async(id,path,expected,data)=>{await call('write',id,path,expected===null?'-':expected,encode(data))}
 });
})();
