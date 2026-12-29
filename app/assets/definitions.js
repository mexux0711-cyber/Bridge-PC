// Superior Bridge • IMe and hirxs • GPL-3.0
// Data-only component additions. Recheck the signature on every cold start.
(() => {
'use strict';
const publicKey='MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEpUMyDTucxV46z4548xBlDhFo5Zh8wPiIUoFUTnZVhka1e525rb6TD5Z42Z92SC5GcGx3tVn+yyZI0+hw+rmgmA==';
const channel='https://raw.githubusercontent.com/mexux0711-cyber/Bridge-Movile/main/bedrock/stable.json';
const cache='superior.bedrock.1', baseline='1.26.70', limit=240000;
const valid=v=>typeof v==='string'&&/^[1-9]\d{0,2}\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})$/.test(v);
const number=v=>v.split('.').reduce((n,x)=>n*1000+Number(x),0);
const assert=x=>{if(!x)throw Error('definitions.invalid')};
function fields(o,allowed){
 assert(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>allowed.includes(k)));
}
function schema(o,depth=0){
 assert(depth<8);
 fields(o,['type','properties','items','enum','required','additionalProperties','minimum','maximum','description','default']);
 assert(['string','boolean','integer','number','object','array'].includes(o.type));
 if(o.description!==undefined)assert(typeof o.description==='string'&&o.description.length<=800&&!/[<>]/.test(o.description));
 const scalar=x=>x!=null&&['number','string','boolean'].includes(typeof x)&&(typeof x!=='number'||Number.isFinite(x));
 if('default' in o)assert(scalar(o.default));
 if('enum' in o)assert(Array.isArray(o.enum)&&o.enum.length&&o.enum.every(scalar));
 for(const k of ['minimum','maximum'])if(k in o)assert(Number.isFinite(o[k]));
 if('additionalProperties' in o)assert(typeof o.additionalProperties==='boolean');
 if('properties' in o){
  assert(o.type==='object'&&o.properties&&typeof o.properties==='object'&&!Array.isArray(o.properties));
  for(const [k,v] of Object.entries(o.properties)){
   assert(/^[a-zA-Z][\w:.-]{0,99}$/.test(k)&&!['prototype','constructor'].includes(k));
   schema(v,depth+1);
  }
 }
 if('required' in o)assert(Array.isArray(o.required)&&o.required.every(k=>typeof k==='string'&&Object.hasOwn(o.properties||{},k)));
 if('items' in o){assert(o.type==='array');schema(o.items,depth+1)}
}
function check(data){
 fields(data,['format','revision','target','components']);
 assert(data.format===1&&Number.isSafeInteger(data.revision)&&data.revision>0&&valid(data.target)&&number(data.target)>=number(baseline));
 assert(Array.isArray(data.components)&&data.components.length>0&&data.components.length<=256);
 const ids=new Set();
 for(const c of data.components){
  fields(c,['kind','id','since','until','schema','baseOnly']);
  assert(['item','entity','block'].includes(c.kind)&&typeof c.id==='string'&&/^minecraft:[a-z][\w.]{0,100}$/.test(c.id));
  const id=c.kind+'/'+c.id;assert(!ids.has(id));ids.add(id);
  assert(valid(c.since)&&number(c.since)>=number(baseline)&&number(c.since)<=number(data.target));
  if('until' in c)assert(valid(c.until)&&number(c.until)>number(c.since));
  if('baseOnly' in c)assert(typeof c.baseOnly==='boolean'&&(!c.baseOnly||c.kind==='block'));
  schema(c.schema);
 }
 return data;
}
const decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function verify(envelope){
 fields(envelope,['payload','signature']);
 assert(typeof envelope.payload==='string'&&envelope.payload.length<=limit&&typeof envelope.signature==='string'&&envelope.signature.length<=100);
 const key=await crypto.subtle.importKey('spki',decode(publicKey),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 const bytes=decode(envelope.payload);
 assert(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,decode(envelope.signature),bytes));
 return check(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
function read(){
 try{
  const s=JSON.parse(localStorage.getItem(cache));
  if(s&&Array.isArray(s.list)&&s.list.length<=4&&Number.isSafeInteger(s.active))return s;
 }catch{}
 return {active:0,list:[]};
}
async function history(){
 const state=read(),rows=[];
 for(const item of state.list){
  try{const {revision,target}=await verify(item);rows.push({revision,target,item})}catch{}
 }
 return {active:state.active,rows};
}
async function install(envelope){
 const data=await verify(envelope),s=await history();
 assert(s.rows.every(x=>x.revision<data.revision));
 localStorage.setItem(cache,JSON.stringify({active:data.revision,list:[envelope,...s.rows.slice(0,3).map(x=>x.item)]}));
 return data.target;
}
async function restore(revision){
 const s=await history();
 assert(revision===0||s.rows.some(x=>x.revision===revision));
 localStorage.setItem(cache,JSON.stringify({active:revision,list:s.rows.map(x=>x.item)}));
}
async function fetchUpdate(signal){
 const response=await fetch(channel,{signal,credentials:'omit',cache:'no-store',redirect:'error'});
 if(response.status===404)return null;
 assert(response.ok&&Number(response.headers.get('content-length')||0)<=limit+500);
 const reader=response.body.getReader(),decode=new TextDecoder();let size=0,text='';
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   size+=value.length;assert(size<=limit+500);text+=decode.decode(value,{stream:true});
  }
 }finally{await reader.cancel()}
 const item=JSON.parse(text+decode.decode()),data=await verify(item);
 return (await history()).rows.some(x=>x.revision>=data.revision)?null:{item,data};
}
// Make new schema documents beside the old ones. Relative refs keep resolving.
// Split the numeric future fallback at every data boundary, never at a string sort.
const patterns=new Set();
function newer(v){
 function greater(n){
  const a=['[1-9][0-9]{'+n.length+',}'];
  for(let j=0;j<n.length;j++)if(n[j]!=='9')a.push(n.slice(0,j)+'['+(Number(n[j])+1)+'-9][0-9]{'+(n.length-j-1)+'}');
  return '(?:'+a.join('|')+')';
 }
 const [a,b,c]=v.split('.'),d='(?:0|[1-9][0-9]*)';
 return '^(?:'+greater(a)+'\\.'+d+'\\.'+d+'|'+a+'\\.'+greater(b)+'\\.'+d+'|'+a+'\\.'+b+'\\.'+greater(c)+')$';
}
function overlay(d,data){
 check(data);
 const pending=Object.create(null),extra=[];
 const copy=x=>JSON.parse(JSON.stringify(x));
 for(const kind of ['block','item','entity']){
  const additions=data.components.filter(c=>c.kind===kind);
  if(!additions.length)continue;
  const uri='file:///data/packages/minecraftBedrock/schema/'+kind+'/main.json';
  const main=pending[uri]=copy(d[uri]),fallback=main.allOf.pop();
  assert(fallback.if.properties.format_version.pattern===newer(baseline));
  const breaks=[...new Set([baseline,...additions.flatMap(c=>[c.since,c.until].filter(Boolean))])].sort((a,b)=>number(a)-number(b));
  for(const [idx,start] of breaks.entries()){
   const next=breaks[idx+1],tag='sb-'+data.revision+'-'+idx+'-';
   const link=copy(fallback.then);
   function fork(ref,parent){
    const url=new URL(ref.$ref,parent).href;
    ref.$ref=ref.$ref.replace(/[^/]+$/,name=>tag+name);
    const dest=new URL(ref.$ref,parent).href;
    assert(d[url]&&url.startsWith(uri.slice(0,-9))&&!d[dest]);
    return [dest,pending[dest]??=copy(d[url])];
   }
   const [file,doc]=fork(link,uri),body=doc.properties['minecraft:'+kind].properties;
   const groups=[body.components];
   if(kind==='entity')groups.push(body.component_groups.allOf.at(-1).additionalProperties);
   if(kind==='block')groups.push(body.permutations.items.properties.components);
   const seen=new Set();
   for(const [i,group] of groups.entries()){
    const ref=group.allOf.find(r=>r.$ref?.includes('/components/mobile-'));
    const [dest,index]=fork(ref,file);
    if(seen.has(dest))continue;
    seen.add(dest);
    const props=(index.allOf?.[0]||index).properties;
    for(const c of additions){
     if((i&&c.baseOnly)||number(start)<number(c.since)||(c.until&&number(start)>=number(c.until)))continue;
     assert(!Object.hasOwn(props,c.id));
     props[c.id]=copy(c.schema);
    }
   }
   if(idx===0){
    const prev=main.allOf.find(x=>x.if?.properties?.format_version?.enum?.includes(baseline));
    assert(prev&&prev.if.properties.format_version.enum.length===1);
    prev.then=copy(link);
   }
   const inclusive=idx?'(?:'+start.replaceAll('.','\\.')+'|'+newer(start).slice(1,-1)+')':newer(start).slice(1,-1);
   const stop=next?'(?!'+newer(next).slice(1)+'|'+next.replaceAll('.','\\.')+'$)':'';
   const pattern='^'+stop+inclusive+'$';
   extra.push(pattern);
   main.allOf.push({if:{required:['format_version'],properties:{format_version:{type:'string',pattern}}},then:link});
  }
 }
 Object.assign(d,pending);extra.forEach(p=>patterns.add(p));
}
// Validate the same constrained data passed to Monaco and the tree editor.
function inspect(doc,format){
 const findings=[];
 if(!active||!valid(format))return findings;
 const test=(v,s)=>{
  if(s.enum&&!s.enum.includes(v))return false;
  if(s.type==='array')return Array.isArray(v)&&(!s.items||v.every(x=>test(x,s.items)));
  if(s.type==='object'){
   if(!v||Array.isArray(v)||typeof v!=='object')return false;
   if(s.required?.some(k=>!Object.hasOwn(v,k)))return false;
   return Object.keys(v).every(k=>Object.hasOwn(s.properties||{},k)?test(v[k],s.properties[k]):s.additionalProperties!==false);
  }
  if(s.type==='integer'?!Number.isInteger(v):typeof v!==s.type)return false;
  return !(v<s.minimum||v>s.maximum);
 };
 for(const c of active.components){
  const root='minecraft:'+c.kind,body=doc[root];
  if(!body)continue;
  const check=(map,path,base=false)=>{
   if(!map||!Object.hasOwn(map,c.id))return;
   if(number(format)<number(c.since)||c.until&&number(format)>=number(c.until)||c.baseOnly&&!base||!test(map[c.id],c.schema))
    findings.push({path:[root,...path,c.id],component:c.id});
  };
  check(body.components,['components'],true);
  if(c.kind==='block'&&Array.isArray(body.permutations))body.permutations.forEach((p,i)=>check(p?.components,['permutations',i,'components']));
  if(c.kind==='entity'&&body.component_groups)for(const [k,v] of Object.entries(body.component_groups))check(v,['component_groups',k]);
 }
 return findings;
}
let active=null,failure=false;
async function apply(d){
 const state=read();active=null;failure=false;
 if(!state.active)return;
 for(const item of state.list){
  try{
   const data=await verify(item);
   if(data.revision>state.active)continue;
   overlay(d,data);active=data;failure=data.revision!==state.active;return;
  }catch{}
 }
 failure=true;
}
globalThis.SuperiorDefinitions=Object.freeze({apply,verify,check,inspect,history,restore,fetchUpdate,install,baseline,valid,number,
 get failed(){return failure},get current(){return active},pattern:p=>patterns.has(p)});
})();
