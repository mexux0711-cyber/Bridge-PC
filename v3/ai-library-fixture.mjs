// Superior Bridge · IMe and Hirxs · GPL-3.0
// Real Brisa and real journal with an isolated directory and an in-memory IDB.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',name+'.js')));
for(const k of ['script-files','script-detect','creation-files','script-journal'])await load(k);
const L=await load('library-core');
const {bytes,hash,allowed}=await load('library-core-graph');
const {parent,base,join,decode}=ScriptFiles;
const files=JSON.parse(execFileSync(process.platform==='win32'?'python':'python3',['-c',[
 'import zipfile,json,base64',
 'z=zipfile.ZipFile("examples/Brisa.brproject")',
 'print(json.dumps({p:base64.b64encode(z.read(p)).decode() for p in z.namelist()}))'
].join('\n')],{encoding:'utf8'}));
const brisa=Object.fromEntries(Object.entries(files).map(([p,d])=>[p,new Uint8Array(Buffer.from(d,'base64'))]));
const root='BP/entities/brisa.json',skin='RP/textures/entity/brisa_skin_1.png',lang='RP/texts/en_US.lang';
const get=(map,p)=>JSON.parse(decode(map.get(p)));
const sample=(initial=brisa,namespace='brisa',bp='BP',rp='RP')=>{
 const data=new Map(Object.entries(initial).map(([p,v])=>[p,bytes(v)]));
 const dirs=new Set(['',bp,rp]);
 for(const p of [...data.keys(),bp,rp])for(let d=parent(p);d;d=parent(d))dirs.add(d);
 const file=p=>({name:base(p),kind:'file',getFile:async()=>new Blob([data.get(p)]),async createWritable(){
  let staged;
  return {async write(content){staged=content.slice()},async close(){data.set(p,staged)}};
 }});
 const dir=p=>({name:base(p),kind:'directory',
  async *values(){for(const h of await fs.readdir(p))yield h},
  async removeEntry(name,options){
   assert.equal(options.recursive,false);
   const path=join(p,name);
   if(data.delete(path))return;
   assert(![...dirs,...data.keys()].some(k=>k.startsWith(path+'/')));
   assert(dirs.delete(path));
  }
 });
 const fs={
  async directoryExists(p){return dirs.has(p)},
  async getDirectoryHandle(p){assert(dirs.has(p));return dir(p)},
  async getFileHandle(p,create){
   if(!data.has(p)){
    assert(create);
    for(let d=parent(p);d;d=parent(d))dirs.add(d);
    data.set(p,new Uint8Array());
   }
   return file(p);
  },
  async readdir(folder){
   assert(dirs.has(folder));
   return [...Array.from(dirs).filter(p=>p&&parent(p)===folder).map(dir),
    ...Array.from(data.keys()).filter(p=>parent(p)===folder).map(file)];
  }
 };
 const pr={data,dirs,projectPath:'~project/'+namespace,name:namespace,bpUuid:'id.'+namespace,fileSystem:fs,
  config:{getAvailablePacks:()=>({behaviorPack:pr.projectPath+'/'+bp,resourcePack:pr.projectPath+'/'+rp}),
   get:()=>({namespace,targetVersion:'1.26.70'})},
  isLocal:true,absolutePath:p=>p,getFileTabWithPath:async()=>null};
 pr.app={project:pr,packExplorer:{async refresh(){}}};
 return pr;
};
const db=new Map();
globalThis.indexedDB={open(){
 const r={};queueMicrotask(()=>r.onsuccess());
 r.result={close(){},transaction(){
  const tx={objectStore:()=>({get:k=>send(db.get(k)),put:(v,k)=>send(db.set(k,structuredClone(v))),delete:k=>send(db.delete(k))})};
  function send(result){queueMicrotask(()=>tx.oncomplete());return {result:structuredClone(result)}}
  return tx;
 }};
 return r;
}};
const cache=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)}});
globalThis.ScriptIndex={async refresh(){}};
async function transfer(pr,path=root,options={}){
 const pkg=await L.collect(await L.scan(pr),path,options);
 return L.decode(await L.encode(pkg));
}
export {load,L,bytes,hash,allowed,decode,brisa,root,skin,lang,get,sample,transfer};
