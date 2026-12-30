// Superior Bridge · IMe and Hirxs · GPL-3.0
// Bedrock output is a delta. The editor merges only keys owned by this graph.
import * as AI from './entity-ai-model.js';
import {runActor} from './entity-ai-runtime.js';
import {parse} from './quality-core.js';
const key=id=>id.indexOf(':')+'-'+id.replace(':','_');
const tr=(a,b)=>globalThis.SBEntities?.text?.(a,b)??globalThis.SuperiorBedrock?.translate?.(a,b)??a;
function stop(en,es,path=''){
 throw Object.assign(Error(tr(en,es)+(path?' · '+path:'')),{entity:true,path});
}
const conflict=p=>stop('This file has other changes. Review it in code before updating the behavior.','Este archivo contiene otros cambios. Revísalo en código antes de actualizar el comportamiento.',p);
const checkId=id=>{if(!/^[a-z0-9_][a-z0-9_.-]*:[a-z0-9_][a-z0-9_.-]*$/.test(id)||id.includes('..'))conflict('identifier')};
const trade=id=>'trading/superior_ai/'+key(id)+'.json';
const event=name=>({event:'sb_ai:'+name,target:'self'});
const group=name=>({component_groups:['sb_ai:'+name]});
const family=value=>({test:'is_family',subject:'other',value});
export const conflicts=['stroll','attackPlayer','attackMobs','retaliate','flee','followOwner','defendOwner','tempt','followMob','breed','interact','sit','tameable'];
export function overlaps(m){
 return conflicts.filter(k=>m[k]&&!(k==='tameable'&&m.ai?.mode==='script'));
}
export function nativeParts(graph,id,model){
 const c={},groups={},events={};
 if(!graph||graph.mode!=='native')return {};
 const s=graph.settings;
 const melee=(where,speed)=>Object.assign(where,{
  'minecraft:attack':{damage:s.damage},
  'minecraft:behavior.melee_attack':{priority:3,speed_multiplier:speed,track_target:true,cooldown_time:s.cooldown}
 });
 const target=(name,radius)=>{
  c['minecraft:follow_range']={value:radius,max:radius};
  c['minecraft:behavior.nearest_attackable_target']={priority:1,must_see:true,must_see_forget_duration:3,
   reselect_targets:false,persist_time:0,entity_types:[{filters:family(name),max_dist:radius}]};
 };
 switch(graph.preset){
  case 'guardian':
   target(s.family,s.range);melee(c,s.speed);
   c['minecraft:home']={restriction_radius:2,restriction_type:'random_movement'};
   c['minecraft:behavior.move_towards_home_restriction']={priority:5,speed_multiplier:s.speed};
   break;
  case 'companion':
   c['minecraft:tameable']={probability:1,tame_items:['minecraft:bone'],tame_event:event('befriend')};
   groups['sb_ai:friend']={'minecraft:is_tamed':{},
    'minecraft:behavior.follow_owner':{priority:5,start_distance:6,stop_distance:2,speed_multiplier:s.speed},
    'minecraft:behavior.owner_hurt_by_target':{priority:1}};
   melee(groups['sb_ai:friend'],s.speed);
   events['sb_ai:befriend']={add:group('friend')};
   break;
  case 'flee':
   c['minecraft:behavior.avoid_mob_type']={priority:2,entity_types:[{filters:family(s.family),max_dist:s.range,walk_speed_multiplier:s.speed,sprint_speed_multiplier:s.speed}]};
   break;
  case 'merchant':
   c['minecraft:trade_table']={display_name:model.name,table:trade(id),new_screen:true};
   c['minecraft:behavior.trade_with_player']={priority:1};
   c['minecraft:behavior.look_at_trading_player']={priority:2};
   break;
  case 'npc': // Managed by the existing client-synced interaction generator.
   break;
  case 'vehicle':
   c['minecraft:rideable']={seat_count:1,family_types:['player'],interact_text:'action.interact.mount',
    seats:[{position:[0,model.height,0]}],on_rider_enter_event:'sb_ai:mount',on_rider_exit_event:'sb_ai:dismount'};
   groups['sb_ai:occupied']={'minecraft:input_ground_controlled':{}};
   events['sb_ai:mount']={add:group('occupied')};
   events['sb_ai:dismount']={remove:group('occupied')};
   break;
  case 'boss':
   target('player',s.range);melee(c,s.speed);
   c['minecraft:environment_sensor']={triggers:[{filters:{test:'actor_health',subject:'self',operator:'<=',value:Math.floor(model.health/2)},event:'sb_ai:phase'}]};
   groups['sb_ai:enraged']={'minecraft:environment_sensor':{triggers:[]},
    'minecraft:behavior.melee_attack':{...c['minecraft:behavior.melee_attack'],speed_multiplier:s.speed*1.5}};
   events['sb_ai:phase']={add:group('enraged')};
   break;
  default:conflict('preset');
 }
 return {components:c,...Object.keys(groups).length?{component_groups:groups}:{},...Object.keys(events).length?{events}:{}};
}
export function tradePlan(graph,id){
 if(graph?.preset!=='merchant'||graph.mode!=='native')return null;
 const data={tiers:[{trades:[{wants:[{item:'minecraft:emerald',quantity:1}],gives:[{item:'minecraft:bread',quantity:1}],max_uses:12}]}]};
 return {path:'BP/'+trade(id),text:JSON.stringify(data,null,2)+'\n'};
}
export function scriptSource(graph,id){
 checkId(id);
 if(graph?.mode!=='script'||AI.validate(graph).some(x=>x.level==='error'))conflict('graph');
 // JSON.parse is deliberate. Values are never raw template or expression source.
 const raw=JSON.stringify(JSON.stringify(AI.logic(graph))).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 return '// Generated with Superior Bridge · '+id+'\nimport {world,system} from "@minecraft/server";\n'+
  AI.step.toString().replaceAll('\r\n','\n')+'\n'+runActor.toString().replaceAll('\r\n','\n')+'\nrunActor(world,system,'+JSON.stringify(id)+',JSON.parse('+raw+'),step);\n';
}
const encode=s=>s===null?null:new TextEncoder().encode(s);
const decode=b=>b==null?null:ScriptFiles.decode(b);
const compare=(a,b)=>{for(let i=0;i<3;i++){const v=(+a[i]||0)-(+b[i]||0);if(v)return v}return 0};
const version=v=>Array.isArray(v)?v:String(v||'').split('.');
// Insert into JSONC arrays without reserializing other modules or their comments.
export function arrayEntry(raw,field,value,remove=false){
 const {doc,errors,spans,comments}=parse(raw);
 if(errors.length)conflict(field);
 const rows=doc[field];
 let begin,end,insert='';
 if(!rows&&!remove&&!Object.hasOwn(doc,field)){
  begin=end=spans.get('[]').start+1;
  insert=JSON.stringify(field)+':['+JSON.stringify(value)+'],';
 }else{
  if(!Array.isArray(rows))conflict(field);
  const loc=spans.get(JSON.stringify([field]));
  if(!remove){
   begin=end=loc.start+1;
   insert=JSON.stringify(value)+(rows.length?',':'');
  }else{
   const i=rows.findIndex(v=>JSON.stringify(v)===JSON.stringify(value));
   const entry=spans.get(JSON.stringify([field,i]));
   if(!entry||comments.some(([lo,hi])=>hi>entry.start&&lo<entry.end))conflict(field);
   begin=entry.start;end=entry.end;
   const comma=raw.slice(end,loc.end-1).match(/^\s*,/);
   if(comma)end+=comma[0].length;
   else if(i>0){
    const prev=raw.slice(loc.start,begin).match(/,\s*$/);
    if(!prev)conflict(field);
    begin-=prev[0].length;
   }
  }
 }
 const result=raw.slice(0,begin)+insert+raw.slice(end);
 if(parse(result).errors.length)conflict(field);
 return result;
}
const api='@minecraft/server';
const dependency={module_name:api,version:'2.4.0'};
const moduleFor=uuid=>({type:'script',language:'javascript',uuid,version:[1,0,0],entry:'scripts/main.js'});
// Shared byte-level plan for Entity Designer and Library. No writes on preview.
export async function scriptPlan({graph,previous,id,pr,read}){
 const enable=graph?.mode==='script',prior=previous?.mode==='script',changes=[];
 if(!enable&&!prior)return {changes};
 checkId(id);
 const bp=CreationFiles.root(pr,'BP'),manifest=bp+'/manifest.json';
 if(!bp||!ScriptFiles.valid(manifest))conflict(manifest);
 const cache=new Map();
 async function text(p){
  if(!cache.has(p))cache.set(p,await read(p));
  return decode(cache.get(p));
 }
 function put(path,after){
  if(decode(cache.get(path))!==after)changes.push({path,before:cache.get(path)??null,after:encode(after)});
 }
 let raw=await text(manifest);
 if(raw==null)conflict(manifest);
 const {doc,errors}=parse(raw);
 if(errors.length||!Array.isArray(doc?.modules)||!Array.isArray(doc.dependencies??[]))conflict(manifest);
 const modules=doc.modules.filter(m=>m.type==='script'),deps=(doc.dependencies||[]).filter(d=>d.module_name===api);
 if(modules.length>1||deps.length>1)conflict(manifest);
 if(enable&&(compare(version(pr.config.get().targetVersion),[1,26,0])<0||compare(version(doc.header?.min_engine_version),[1,26,0])<0||
  deps.length&&(!/^2\.\d+\.\d+$/.test(deps[0].version)||compare(version(deps[0].version),[2,4,0])<0)))
  stop('Advanced behavior requires Bedrock 1.26.0 or later and stable @minecraft/server 2.4.0 or later in 2.x. Choose Native or review the manifest.','El comportamiento avanzado necesita Bedrock 1.26.0 o posterior y @minecraft/server 2.4.0 estable o posterior de la serie 2.x. Elige Nativo o revisa el manifiesto.',manifest);
 const entry=modules.length?modules[0].entry:'scripts/main.js';
 if(typeof entry!=='string'||!/^scripts\/.+\.js$/.test(entry)||!ScriptFiles.valid(entry)||modules[0]?.language&&modules[0].language!=='javascript')conflict(manifest);
 const main=bp+'/'+entry,dir=bp+'/scripts/superior_ai/',name=key(id)+'.js',path=dir+name;
 let start=await text(main);
 const existing=await text(path),source=enable?scriptSource(graph,id):null;
 if(main===path||prior&&existing!==scriptSource(previous,id)||!prior&&existing!==null)conflict(path);
 if(!modules.length&&(start!==null||!enable))conflict(main);
 if(modules.length&&start===null)conflict(main);
 if(await text(main.slice(0,-3)+'.ts')!==null||await text(path.slice(0,-3)+'.ts')!==null)conflict(main);
 if(!modules.length){
  const mod=moduleFor(crypto.randomUUID());
  raw=arrayEntry(raw,'modules',mod);
  start='// Superior Bridge · '+mod.uuid+' · '+(deps.length?'existing':'added')+'\n';
 }
 if(enable&&!deps.length)raw=arrayEntry(raw,'dependencies',dependency);
 const relative=entry.split('/').length===2?'./':'../'.repeat(entry.split('/').length-2);
 const link=relative+'superior_ai/'+name;
 const statement='import '+JSON.stringify(link)+'; // Superior Bridge';
 const eol=start.includes('\r\n')?'\r\n':'\n';
 const lines=start.split(eol),matches=lines.filter(l=>l===statement);
 if(prior&&matches.length!==1||!prior&&start.includes(link))conflict(main);
 if(enable&&!prior)start+=(start&&!start.endsWith('\n')?eol:'')+statement+eol;
 if(!enable){
  start=lines.filter(l=>l!==statement).join(eol);
  const mark=/^\/\/ Superior Bridge · ([\da-f-]{36}) · (existing|added)\r?\n$/.exec(start);
  if(mark&&modules.length&&JSON.stringify(modules[0])===JSON.stringify(moduleFor(mark[1]))){
   raw=arrayEntry(raw,'modules',modules[0],true);
   if(mark[2]==='added'&&JSON.stringify(deps[0])===JSON.stringify(dependency))raw=arrayEntry(raw,'dependencies',deps[0],true);
   start=null;
  }
 }
 put(path,source);put(main,start);put(manifest,raw);
 return {changes};
}
