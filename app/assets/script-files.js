// Bridge Mobile and Bridge PC · IMe and Hirxs · GPL-3.0
// Planning operates on inert file data. No imports, evaluation or compilation of user code.
(() => {
'use strict';
const limit={count:256,total:8*1024*1024,one:2*1024*1024,depth:24};
const js=p=>/\.[jt]s$/i.test(p), supported=p=>/\.(?:js|ts|mcfunction)$/i.test(p);
const base=p=>p.slice(p.lastIndexOf('/')+1);
const parent=p=>p.slice(0,Math.max(0,p.lastIndexOf('/')));
const join=(...parts)=>parts.filter(Boolean).join('/');
const key=p=>p.normalize('NFC').toLowerCase();
function valid(p){
 return typeof p==='string'&&p.length<=768&&p.split('/').length<=limit.depth&&
  !/[\\:*?"<>|\x00-\x1f~]/.test(p)&&p.split('/').every(s=>s&&s.length<=255&&s.trim()===s&&
    !s.endsWith('.')&&!s.startsWith('.')&&!/^(?:aux|con|prn|nul|com\d|lpt\d)(?:\.|$)/i.test(s)&&
    !['__proto__','constructor','prototype'].includes(s.toLowerCase()));
}
function fail(code,path=''){throw Object.assign(Error(code),{code,path})}
function check(p){if(!valid(p))fail('unsafe',p)}
function safeRoot(p){return valid(p)&&!/^(?:extensions|builds|data|import|projects|node_modules)(\/|$)/i.test(p)}
const dataEqual=(a,b)=>a===b||a instanceof Uint8Array&&b instanceof Uint8Array&&a.length===b.length&&a.every((v,i)=>b[i]===v);
function decode(data){
 if(typeof data==='string')return data;
 return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(data);
}
function resolve(path,spec){
 if(!/^\.{1,2}\//.test(spec)||/[\\?#]/.test(spec))return null;
 const parts=path.split('/');parts.pop();
 for(const part of spec.split('/')){
  if(part==='..'){if(!parts.length)return null;parts.pop()}
  else if(part&&part!=='.')parts.push(part);
 }
 const result=parts.join('/');
 return valid(result)?result:null;
}
function variants(p){
 if(!p)return [];
 return /\.js$/i.test(p)?[p,p.slice(0,-3)+'.ts']:/\.\w+$/i.test(p)?[p]:[p,p+'.js',p+'.ts',p+'/index.js',p+'/index.ts'];
}
function anchors(files,bp,manifest){
 const refs=new Map();
 const add=p=>{
  for(const item of variants(p)){
   if(!item.startsWith(bp+'/')||files.has(item))continue;
   const name=base(item);
   if(!refs.has(name))refs.set(name,new Set());
   refs.get(name).add(item);
  }
 };
 for(const m of Array.isArray(manifest?.modules)?manifest.modules:[]){
  if(m?.type==='script'&&typeof m.entry==='string')add(resolve(bp+'/manifest.json','./'+m.entry));
 }
 for(const [path,text] of files){
  if(!js(path)||typeof text!=='string'||!path.startsWith(bp+'/scripts/')||path.startsWith(bp+'/scripts/molang/'))continue;
  for(const ref of ScriptDetect.refs(text)){
   const target=resolve(path,ref.specifier);
   if(target&&!variants(target).some(p=>files.has(p)))add(target);
  }
 }
 return refs;
}
// A folder with its own pack/project metadata belongs to the existing project importers.
const isPack=items=>items.some(f=>/(?:^|\/)(manifest|config)\.json$/i.test(f.path));
function plan(items,ctx,folder){
 const {bp,files,manifest}=ctx;
 const config={...ctx.config,packs:{...ctx.config?.packs,behaviorPack:bp}};
 const runtimePath=p=>p.startsWith(bp+'/scripts/')&&!p.startsWith(bp+'/scripts/molang/');
 const refs=anchors(files,bp,manifest);
 const rows=[],byName=new Map();
 for(const item of items){
  check(item.path);
  const name=base(item.path);
  if(!byName.has(name))byName.set(name,[]);
  byName.get(name).push(item);
 }
 const roots=ctx.roots||[bp];
 // Imported paths may start at a project root, a pack, or a loose file.
 // Map the conventional BP/RP prefixes to the selected project's own roots.
 const aliases=new Map(roots.map(r=>[r,r]));
 if(!aliases.has('BP'))aliases.set('BP',bp);
 if(!aliases.has('RP')&&roots[1])aliases.set('RP',roots[1]);
 for(const item of items){
  const {path,text}=item,name=base(path);
  const ref=refs.get(name),unique=ref?.size===1&&byName.get(name).length===1;
  const detected=ScriptDetect.classify({path,text:typeof text==='string'?text:'',folder,manifest,config,refs:unique});
  const source=[...aliases.keys()].find(root=>path.startsWith(root+'/'));
  const inner=source?path.slice(source.length+1):path;
  const pack=source?aliases.get(source):bp;
  const located=!!source||/^(?:scripts|commands|functions|components|preprocessor_scripts)\//i.test(inner);
  let {kind,reason,ambiguous}=detected;
  let dest=join(detected.dir||bp+'/scripts',path);
  if(folder){
   const relative=join(pack,inner);
   dest=relative.startsWith(folder+'/')?relative:join(folder,inner);
  }else if(located){
   dest=join(pack,inner);
   const mixed=kind==='command'&&reason==='conflict'&&detected.refs.some(r=>r.specifier.startsWith('@minecraft/'));
   if(pack===bp && /^commands\//i.test(inner) && (kind==='script'||mixed)){
    // The source may itself be the result of the old extension-only guess.
    kind='script';
    dest=join(bp,'scripts',inner.slice(inner.indexOf('/')+1));
    ambiguous=true;
   }else reason='path';
  }else if(unique&&!parent(path)&&kind==='script'){
   const [candidate]=ref;
   if(reason!=='manifest')reason='reference';
   // Stale entry points and references into commands must not perpetuate a
   // misplaced script. A reference is a hint, never explicit folder consent.
   if(runtimePath(candidate))dest=candidate;
   else ambiguous=true;
  }
  rows.push({...item,kind,reason,ambiguous:!!(ambiguous||!folder&&ref?.size>1),
   dest,refs:detected.refs||[],anchored:!!(folder||located||unique||parent(path)||reason==='manifest'||kind!=='script')});
 }
 // Build links first. Flattened picker results may arrive in any order.
 const index=new Map(rows.map(row=>[row.path,row]));
 const children=new Set();
 for(const row of rows){
  row.edges=[];
  for(const {specifier} of row.refs){
   if(!/^\.{1,2}\//.test(specifier))continue;
   const options=variants(resolve(row.path,specifier));
   let target=options.map(p=>index.get(p)).find(Boolean);
   if(!target&&!parent(row.path)){
    const candidates=options.flatMap(p=>byName.get(base(p))||[]);
    if(candidates.length===1)target=index.get(candidates[0].path);
   }
   row.edges.push({specifier,target});
   if(target&&target!==row&&row.kind==='script')children.add(target);
  }
 }
 // Propagate paths from roots to leaves once per row, including cycles.
 // evaluate() rejects any incompatible assignment before writing anything.
 const queue=rows.filter(row=>row.anchored||!children.has(row));
 const seen=new Set(queue);
 for(let i=0;i<rows.length;i++){
  if(!queue[i]){
   const next=rows.find(row=>!seen.has(row));
   seen.add(next);queue.push(next);
  }
  const row=queue[i];
  if(row.kind!=='script')continue;
  for(const {specifier,target} of row.edges){
   if(!target||seen.has(target))continue;
   const dest=variants(resolve(row.dest,specifier)).find(p=>base(p)===base(target.path));
   if(!dest||!runtimePath(dest))continue;
   seen.add(target);queue.push(target);
   target.dest=dest;target.reason='reference';
  }
 }
 for(const row of rows)row.suggested=row.dest;
 return rows;
}
function evaluate(rows,ctx){
 const {files,roots,dirs=new Set()}=ctx;
 const occupied=new Map(),parents=new Map(),names=new Map(),issues=[],warnings=[],changes=[],replace=[];
 const active=rows.filter(row=>!row.skip);
 const targets=new Set(active.map(r=>r.dest));
 for(const path of files.keys())occupied.set(key(path),path);
 for(const path of dirs)parents.set(key(path),path);
 for(const row of rows){row.state='';row.error=''}
 const error=(row,code)=>{issues.push({code,path:row.dest});row.error=code};
 // A TypeScript source and its JavaScript counterpart share a build path.
 const twin=id=>id.replace(/\.(js|ts)$/,(_,ext)=>ext==='js'?'.ts':'.js');
 for(const row of active){
  const path=row.dest;
  if(!valid(path)||!roots.some(root=>path.startsWith(root+'/'))||base(path)!==base(row.path)){
   error(row,'unsafe');continue;
  }
  const id=key(path),previous=names.get(id)||names.get(twin(id));
  if(previous){
   if(previous.dest===path&&dataEqual(previous.text,row.text))row.state='same';
   else{error(row,'conflict');error(previous,'conflict')}
   continue;
  }
  names.set(id,row);
  if(parents.has(id)||occupied.has(id)&&occupied.get(id)!==path||
     js(id)&&occupied.has(twin(id))){error(row,'conflict');continue}
  for(let dir=parent(path);dir;dir=parent(dir)){
   if(occupied.has(key(dir))||names.has(key(dir))||parents.has(key(dir))&&parents.get(key(dir))!==dir){error(row,'conflict');break}
   parents.set(key(dir),dir);
  }
  if(row.error)continue;
  if(files.has(path)){
   if(dataEqual(files.get(path),row.text)){row.state='same';continue}
   row.state='replace';replace.push(path);
  }
  changes.push({path,text:row.text});
 }
 for(const row of active){
  for(const {specifier,target} of row.edges){
   const options=variants(resolve(row.dest,specifier));
   if(target&&!target.skip&&!options.includes(target.dest))error(row,'relative');
   else if(!options.some(p=>targets.has(p)||files.has(p)))warnings.push({code:'missing',path:row.dest+' → '+specifier});
  }
 }
 return {changes:issues.length?[]:changes,issues,warnings,replace};
}
async function collect(handles){
 let bytes=0,nodes=0;
 const items=[];
 async function visit(handle,prefix=''){
  if(++nodes>1024)fail('limit');
  const path=join(prefix,handle.webkitRelativePath||handle.name);
  check(path);
  if(handle.kind==='directory'){
   for await(const child of handle.values())await visit(child,path);
   return;
  }
  const file=handle.getFile?await handle.getFile():handle;
  if(file.size>limit.one||items.length>=limit.count||(bytes+=file.size)>limit.total)fail('limit',path);
  const data=new Uint8Array(await file.arrayBuffer());
  if(data.length!==file.size)fail('changed',path);
  let text=data;
  if(supported(path)){
   try{text=decode(data)}catch{fail('unreadable',path)}
   if(text.includes('\0'))fail('unreadable',path);
  }
  items.push({path,text,handle});
 }
 for(const h of handles)await visit(h);
 return items;
}
async function snapshot(pr){
 const bp=CreationFiles.root(pr,'BP');
 if(!bp||!safeRoot(bp))fail('project');
 const roots=[...new Set([bp,CreationFiles.root(pr,'RP')].filter(safeRoot))];
 const fs=pr.fileSystem,files=new Map(),dirs=new Set();
 let total=0,count=0;
 async function scan(dir){
  if(dir.split('/').length>limit.depth||!safeRoot(dir))fail('unsafe',dir);
  dirs.add(dir);
  const list=await fs.readdir(dir,{withFileTypes:true});
  for(const h of list){
   if(++count>25000)fail('limit');
   const path=join(dir,h.name);
   if(h.kind==='directory'){
    if(h.name.startsWith('.')){dirs.add(path);continue}
    await scan(path);
   }else{
    let text=null;
    if(js(path)||/\.mcfunction$/i.test(path)||path===bp+'/manifest.json'){
     const f=await h.getFile();
     if(f.size>limit.one||(total+=f.size)>limit.total*2)fail('limit',path);
     try{text=decode(await f.arrayBuffer())}catch{fail('unreadable',path)}
    }
    files.set(path,text);
   }
  }
 }
 await scan(bp);
 let manifest=null;
 if(files.has(bp+'/manifest.json'))try{manifest=await fs.readJSON(bp+'/manifest.json')}catch{}
 const config=pr.config.get();
 return {bp,roots,dirs,files,config,manifest,scan};
}
const api={plan,evaluate,collect,snapshot,limit,js,supported,valid,base,parent,key,decode,dataEqual,fail,isPack,join};
globalThis.ScriptFiles=api;
if(typeof module!=='undefined')module.exports=api;
})();
