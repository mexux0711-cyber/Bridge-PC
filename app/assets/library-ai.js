// Superior Bridge · IMe and Hirxs · GPL-3.0
// Transport only inert graph data. Generate code locally after review.
import {parse} from './quality-core.js';
const F=globalThis.ScriptFiles;
const key=id=>id.indexOf(':')+'-'+id.replace(':','_');
export const legacyRecord=id=>'entity-designer/actor-'+id.replace(':','_')+'.json';
export const graphRecord=id=>'entity-designer/actor2-'+key(id)+'.json';
export const tradeFile=id=>'BP/trading/superior_ai/'+key(id)+'.json';
export const scriptFile=id=>'BP/scripts/superior_ai/'+key(id)+'.js';
export const soundTable='RP/sounds/sound_definitions.json';
export const api='@minecraft/server 2.4.0';
export const version2=r=>r?.format==='superior-entity/2';
export const isGraphPath=path=>/^entity-designer\/actor2-/.test(path);
export const scriptGraph=r=>version2(r)&&r.ai?.mode==='script';

// Both graph discovery and remapping use this visitor. Deliberately exclude
// memory values, event labels, family tests, comments and arbitrary strings.
export function visitRefs(graph,visit){
 if(!graph)return;
 function field(row,name,kind){
  const value=row?.[name];
  if(typeof value==='string'&&value)visit(kind,value,row,name);
 }
 const rows=v=>Array.isArray(v)?v:[];
 for(const state of rows(graph.states))for(const phase of ['enter','active','exit']){
  for(const a of rows(state?.[phase])){
   if(a?.type==='sound'){
    if(a.value==='$signal')field(graph.settings,'signal',soundTable);
    else field(a,'value',soundTable);
   }else if(a?.type==='animation')field(a,'value','RP-animation');
   else if(a?.type==='particle')field(a,'value','particle');
  }
 }
 for(const edge of rows(graph.transitions))for(const test of rows(edge?.conditions)){
  if(test?.type==='type')field(test,'value','entity');
  else if(test?.type==='item')field(test,'value','item');
 }
}
// Only recognize the interaction wiring created by Entity Designer. Other
// event names and custom Molang expressions are intentionally opaque.
export function interactionScopes(records,src,to){
 const actors=new Map(),controllers=new Map();
 for(const {id,path} of records.values()){
  const before=id.split(':')[0]+':bridge_',after=to('entity',id).split(':')[0]+':bridge_';
  if(before===after)continue;
  const bp=src.docs.get(path)['minecraft:entity'];
  if(!bp.description.properties?.[before+'interaction']?.client_sync||
     bp.events?.[before+'react']?.set_property?.[before+'interaction']!==true||
     bp.events?.[before+'reset']?.set_property?.[before+'interaction']!==false||
     bp.component_groups?.[before+'reacting']?.['minecraft:timer']?.time_down_event?.event!==before+'reset')continue;
  const renamed=new Map();
  for(const [bucket,suffix] of [[bp.description.properties,'interaction'],[bp.events,'react'],[bp.events,'reset'],[bp.component_groups,'reacting']]){
   if(Object.prototype.hasOwnProperty.call(bucket,after+suffix))F.fail('conflict',path);
   renamed.set(before+suffix,after+suffix);
  }
  actors.set(path,renamed);
  const expression=key=>"query.is_alive && query.property('"+key+"interaction')";
  const a=expression(before),b=expression(after);
  controllers.set('controller.animation.'+id.replace(':','.')+'.bridge_fx_interaction',
   new Map([[a,b],['!('+a+')','!('+b+')']]));
 }
 return {actors,controllers};
}
export function remapGraph(graph,to,scope){
 if(!graph)return null;
 const result=JSON.parse(JSON.stringify(graph));
 const edits=[];
 visitRefs(result,(kind,value,row,k)=>edits.push([row,k,to(kind,value)]));
 for(const [row,k,next] of edits)row[k]=next;
 if(scope){
  for(const state of result.states)for(const phase of ['enter','active','exit'])for(const action of state[phase]){
   if(action.type==='event'&&(!action.subject||action.subject==='self')&&scope.has(action.value))action.value=scope.get(action.value);
  }
  for(const edge of result.transitions)for(const c of edge.conditions){
   if(c.subject==='self'&&c.type==='property'&&scope.has(c.key))c.key=scope.get(c.key);
  }
 }
 return result;
}

// Only a typed graph reference can be rebound. Names in a script, a Molang
// expression, a comment or an arbitrary component never become binding keys.
export function choices(ctx,pkg){
 const result=new Map(),available=new Map();
 for(const d of pkg.manifest.dependencies){
  if(!d.role||!isGraphPath(d.from)||!['external','missing','dynamic'].includes(d.kind))continue;
  const {role:kind,ref:value}=d,key=kind+'|'+value;
  if(result.has(key))continue;
  if(!available.has(kind)){
   const names=new Set();
   for(const info of ctx.info.values())for(const [k,id] of info.ids){
    if(k===kind&&ctx.index.get(k+'|'+F.key(id))?.length===1)names.add(id);
   }
   available.set(kind,[...names].sort());
  }
  result.set(key,{key,kind,value,ids:available.get(kind),from:d.from,external:d.kind==='external'});
 }
 return [...result.values()];
}

// Resolve the selected resource *after* planning, since conflict resolution
// may have renamed the object the creator selected.
export function selectable(pkg){
 const {type,identifier,root,dependencies}=pkg.manifest;
 if(type==='sound')return dependencies.filter(d=>d.from===root&&d.path===soundTable).map(d=>d.ref);
 if(type==='animation'){
  if(!root.startsWith('RP/'))return [];
  return Object.keys(parse(F.decode(pkg.files.get(root))).doc?.animations||{});
 }
 return [identifier];
}

export async function validateRecord(r,path){
 if(!version2(r)||r.ai===null)return;
 if(!r.ai||r.ai.format!=='superior-ai/1')F.fail('behavior',path);
 const {validate}=await import('./entity-ai-model.js');
 try{
  if(validate(r.ai).some(i=>i.level==='error'))F.fail('behavior',path);
 }catch{F.fail('behavior',path)}
}

// A hand-edited runtime may have diverged from this saved graph. Never lift
// those edits into a portable file or silently replace them with new code.
export async function verifySource(record,bytes){
 const {scriptSource}=await import('./entity-ai-output.js');
 const path=scriptFile(record.id);
 const normalize=value=>value.replace(/\r\n/g,'\n');
 if(!bytes||normalize(F.decode(bytes))!==normalize(scriptSource(record.ai,record.id)))F.fail('changed',path);
}

// A creation may contain several related actors. Let later actors read
// earlier staged changes so there is only one manifest and entry edit.
export async function scriptChanges(ctx,actors,changes,reused,signal){
 const {scriptPlan}=await import('./entity-ai-output.js');
 const root=ctx.roots.BP,manifest=root+'/manifest.json';
 const input=new Map(),staged=new Map();
 const safe=path=>F.valid(path)&&(path===manifest||path.startsWith(root+'/scripts/')&&/\.[jt]s$/i.test(path));
 const read=async path=>{
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  if(!safe(path))F.fail('unsafe',path);
  if(staged.has(path))return staged.get(path);
  if(!input.has(path))input.set(path,await LibraryJournal.current(ctx.pr,path));
  return input.get(path);
 };
 for(const {ai:graph,id} of actors){
  const proposal=await scriptPlan({pr:ctx.pr,graph,id,read});
  for(const {path,before,after} of proposal.changes){
   if(!safe(path)||!(after instanceof Uint8Array)||after.length>F.limit.one)F.fail('unsafe',path);
   if(!F.dataEqual(await read(path),before))F.fail('changed',path);
   if(changes.some(c=>F.key(c.path)===F.key(path)))F.fail('conflict',path);
   staged.set(path,after);
  }
 }
 for(const [path,before] of input){
  const after=staged.get(path);
  if(!after||F.dataEqual(before,after))reused.set(path,before);
  else changes.push({path,before,after});
 }
}
