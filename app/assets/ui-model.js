// Superior Bridge · IMe and hirxs · GPL-3.0
// Plain documents, no DOM or filesystem. Never evaluate imported text.
(() => {
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x)), fail=m=>{throw Error(m)};
const idRE=/^[a-z][a-z0-9_]{0,53}$/;
function slug(label) {
 const raw=String(label).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,43);
 return idRE.test(raw)?raw:'ui_'+(raw||'design');
}
function unique(value,used) {
 let id=slug(value);
 for(let i=2;used.has(id);i++)id=slug(value)+'_'+i;
 return id;
}
const forbidden=new Set(['__proto__','prototype','constructor']);
function safe(v,depth=0) {
 if(depth>80)fail('Too deep');
 if(v&&typeof v==='object')for(const k of Object.keys(v)){
  if(forbidden.has(k))fail('Invalid document');
  safe(v[k],depth+1);
 }
 if(typeof v==='number'&&!Number.isFinite(v))fail('Invalid number');
}
function tree(doc) {
 const nodes=new Map(),children=new Map();
 for(const n of doc.items){
  if(!n||typeof n.id!=='string'||!n.id||n.id.length>512||nodes.has(n.id)||forbidden.has(n.id)||typeof n.type!=='string')fail('Duplicate or invalid control');
  nodes.set(n.id,n);
  const parent=n.parent||null;
  if(!children.has(parent))children.set(parent,[]);
  children.get(parent).push(n);
 }
 const order=[];
 function branch(id,depth){
  if(depth>64)fail('Too deep');
  for(const n of children.get(id)||[]){order.push({n,depth});branch(n.id,depth+1)}
 }
 branch(null,0);
 if(order.length!==doc.items.length)fail('Missing or circular parent');
 return {nodes,children,order};
}
function check(doc){
 if(!doc||doc.version!==1||!['json','form','ddui'].includes(doc.kind)||!Array.isArray(doc.items)||doc.items.length>4000||
  typeof doc.id!=='string'||!idRE.test(doc.id)||forbidden.has(doc.id)||typeof doc.path!=='string')fail('Invalid document');
 safe(doc);
 tree(doc);
 return doc;
}
function selection(doc,ids){
 const chosen=new Set(ids),all=new Set(),top=[];
 for(const {n} of tree(doc).order){
  if(all.has(n.parent))all.add(n.id);
  else if(chosen.has(n.id)){top.push(n);all.add(n.id)}
 }
 return {top,all};
}
function mutable(n){return n&&!n.locked&&!n.readOnly}
function canContain(n){return n&&['panel','stack_panel','input_panel','grid','scroll_view','collection_panel'].includes(n.type)}
function snippet(doc,ids){
 const {all}=selection(doc,ids),items=doc.items.filter(n=>all.has(n.id));
 if(!items.length||items.some(n=>n.readOnly))fail('Protected control');
 return {kind:doc.kind,items:copy(items).map(n=>({...n,parent:all.has(n.parent)?n.parent:null}))};
}
function paste(doc,clip,parent=null,offset=8){
 if(doc.kind!==clip.kind)fail('Different interface type');
 const used=new Set(doc.items.flatMap(n=>[n.id,n.name])), ids=new Map(),result=[];
 const rows=copy(clip.items);
 for(const n of rows){
  const id=unique(n.name||n.id,used);
  used.add(id);ids.set(n.id,id);
 }
 for(const n of rows){
  const old=n.id;n.id=ids.get(old);
  if(doc.kind==='json')n.name=n.id;
  if(!n.parent){
   n.parent=parent;result.push(n.id);
   if(doc.kind==='json'){
    if(typeof n.x==='number')n.x+=offset;
    if(typeof n.y==='number')n.y+=offset;
   }
  }else n.parent=ids.get(n.parent);
  if(n.bind&&ids.has(n.bind.source))n.bind.source=ids.get(n.bind.source);
  for(const b of n.bindings||[])if(ids.has(b.source_control_name))b.source_control_name=ids.get(b.source_control_name);
  if(n.bind&&ids.has(n.bind.other))n.bind.other=ids.get(n.bind.other);
  if(n.condition&&ids.has(n.condition.source))n.condition.source=ids.get(n.condition.source);
  for(const a of [n,...(n.buttons||[])])if(a.action!=='open'&&ids.has(a.target))a.target=ids.get(a.target);
  n.locked=false;delete n.hidden;
  doc.items.push(n);
 }
 return result;
}
function move(doc,ids,parent,before,rect){
 const {top,all}=selection(doc,ids);
 const target=doc.items.find(n=>n.id===parent);
 if(parent&&(!canContain(target)||!mutable(target)||all.has(parent)))fail('Missing or circular parent');
 if(top.some(n=>!mutable(n))||all.has(before))fail('Protected control');
 const origin=parent?rect?.(parent):{x:0,y:0};
 for(const n of top){
  const pos=rect?.(n.id);
  if(n.parent!==parent&&pos&&origin&&doc.kind==='json'){
   n.from=n.to='top_left';n.x=Math.round(pos.x-origin.x);n.y=Math.round(pos.y-origin.y);
  }
  n.parent=parent;
 }
 const rows=doc.items.filter(n=>!all.has(n.id)),group=doc.items.filter(n=>all.has(n.id));
 const index=rows.findIndex(n=>n.id===before);
 rows.splice(index<0?rows.length:index,0,...group);doc.items=rows;
 tree(doc);
}
function group(doc,ids,rect){
 const {top}=selection(doc,ids),parent=top[0]?.parent||null;
 if(!top.length||top.some(n=>(n.parent||null)!==parent||!mutable(n)))fail('Choose siblings');
 const points=top.map(n=>rect(n.id));
 const x=Math.min(...points.map(p=>p.x)),y=Math.min(...points.map(p=>p.y));
 const w=Math.max(...points.map(p=>p.x+p.w))-x,h=Math.max(...points.map(p=>p.y+p.h))-y;
 const id=unique('group',new Set(doc.items.map(n=>n.id))),p=parent?rect(parent):{x:0,y:0};
 doc.items.splice(doc.items.indexOf(top[0]),0,{id,parent,name:id,type:'panel',from:'top_left',to:'top_left',x:x-p.x,y:y-p.y,w,h});
 for(const n of top){const pos=rect(n.id);Object.assign(n,{parent:id,from:'top_left',to:'top_left',x:pos.x-x,y:pos.y-y,w:pos.w,h:pos.h})}
 return id;
}
function history(doc){
 // Retain at most 48 states or 12 MiB of serialized UTF-16. All snapshots are immutable.
 let back=[],ahead=[],now=check(doc),used=0;
 const bytes=x=>JSON.stringify(x).length*2;
 function commit(next){
  check(next);
  if(JSON.stringify(next)===JSON.stringify(now))return false;
  const size=bytes(now);
  back.push({doc:now,size});used+=size;
  while(back.length>48||used>12582912&&back.length>1)used-=back.shift().size;
  now=next;ahead=[];return true;
 }
 return {get doc(){return now},get undoable(){return !!back.length},get redoable(){return !!ahead.length},
  commit,change(fn){const next=copy(now);fn(next);return commit(next)},
  undo(){if(!back.length)return;const past=back.pop();used-=past.size;ahead.push(now);now=past.doc},
  redo(){if(!ahead.length)return;const size=bytes(now);back.push({doc:now,size});used+=size;now=ahead.pop()}};
}
function issues(doc,ctx,rect){
 const adapter=doc.kind==='json'?SBJsonUI:SBForms;
 const rows=[...adapter.validate(doc,ctx)], {nodes}=tree(doc);
 const report=(id,message,severity='warning')=>rows.push({id,message,severity});
 const sources=new Map(), names=new Map();
 for(const n of doc.items)if(n.name)names.set(n.name,n.id);
 for(const n of doc.items){
  const deps=[];
  if(n.bind?.source&&!n.bind.source.startsWith('$'))deps.push(n.bind.source);
  for(const b of n.bindings||[])if(b.source_control_name){
   const id=names.get(b.source_control_name);
   if(id)deps.push(id);else report(n.id,'Check external reference');
  }
  for(const id of deps)if(!nodes.has(id))report(n.id,'Unknown reference','error');
  sources.set(n.id,deps);
  if(rect&&doc.kind==='json'&&!n.hidden){
   const r=rect(n.id);
   if(r&&(r.x+r.w<=0||r.y+r.h<=0||r.x>=ctx.width||r.y>=ctx.height))report(n.id,'Outside preview','info');
  }
 }
 const done=new Set(),path=new Set();
 function visit(id){
  if(done.has(id))return;
  if(path.has(id)){report(id,'Binding loop','error');return}
  path.add(id);for(const x of sources.get(id)||[])visit(x);path.delete(id);done.add(id);
 }
 for(const id of sources.keys())visit(id);
 return rows;
}
globalThis.SBUIModel={copy,check,tree,selection,mutable,canContain,snippet,paste,move,group,history,slug,unique,issues};
})();
