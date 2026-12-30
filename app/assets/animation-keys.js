// Superior Bridge · IMe and Hirxs · GPL-3.0
// Numeric Bedrock tracks. Keep raw property names, untouched objects and
// unknown channels. No serialisation, resampling or expression execution here.
export const channels=['rotation','position','scale'];
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const finite=Number.isFinite;
export const number=s=>typeof s==='number'?s:/^[+-]?(?:\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(String(s).trim())?Number(s.trim().replace(',','.')):NaN;
export const base=channel=>Array(3).fill(channel==='scale'?1:0);
export const instant=t=>Number(t.toPrecision(14));
export const same=(a,b)=>a===b||Math.abs(a-b)<=Number.EPSILON*8*Math.max(1,Math.abs(a),Math.abs(b));
const numeric=v=>finite(v)||Array.isArray(v)&&[1,3].includes(v.length)&&v.every(finite);
const split=v=>object(v)&&(own(v,'pre')||own(v,'post'));
const linear=v=>!object(v)||!v.lerp_mode||v.lerp_mode==='linear';
const editable=(v,side)=>linear(v)&&(numeric(v)||split(v)&&numeric(v[side]??v.post??v.pre));
const cache=new WeakMap();
export function track(clip,bone,channel){
 const b=own(clip.bones,bone)?clip.bones[bone]:null;
 const raw=own(b,channel)?b[channel]:undefined;
 if(raw===undefined)return {keys:[],safe:true};
 if(object(raw)&&cache.has(raw))return cache.get(raw);
 const constant=!object(raw)||split(raw),keys=[];
 let reason=b?.relative_to&&channel==='rotation'?'relative':'';
 for(const [label,value] of constant?[['0',raw]]:Object.entries(raw)){
  const time=Number(label);
  if(!label.trim()||!finite(time)||time<0){reason='format';continue}
  keys.push({time,label,value});
 }
 keys.sort((a,b)=>a.time-b.time);
 let mixed=false;
 for(let i=0;i<keys.length;i++){
  const k=keys[i];
  if(i&&same(k.time,keys[i-1].time))reason='duplicate';
  if(!linear(k.value))reason='curve';
  if(!editable(k.value,'pre')||!editable(k.value,'post'))mixed=true;
 }
 const data={raw,constant,keys,reason,mixed,safe:!reason&&!mixed};
 if(object(raw)&&!b?.relative_to)cache.set(raw,data);
 return data;
}
export const at=(tr,t)=>tr.keys.find(k=>same(k.time,t));
export const canWrite=(tr,time,side='post')=>!tr.reason&&(!tr.mixed||editable(at(tr,time)?.value,side));
export function key(clip,bone,channel,time,value,side='post'){
 const tr=track(clip,bone,channel);
 if(!canWrite(tr,time,side)||!numeric(value)||!finite(time)||time<0)throw Error('locked');
 const k=at(tr,time),old=k?.value;
 const next=split(old)?{...old,[own(old,side)?side:own(old,'post')?'post':'pre']:value}:value;
 const keys=toKeys(tr);
 keys[k?.label??String(time)]=next;
 return write(clip,bone,channel,keys);
}
const toKeys=tr=>tr.constant?{'0':tr.raw}:{...tr.raw};
function write(clip,bone,channel,values){
 const bones={...clip.bones},b={...(own(bones,bone)?bones[bone]:{})};
 if(Object.keys(values).length)b[channel]=values;else delete b[channel];
 if(!Object.keys(b).length)delete bones[bone];
 else Object.defineProperty(bones,bone,{value:b,enumerable:true,configurable:true,writable:true});
 return {...clip,bones};
}
export function lengthOf(clip){
 let end=0;
 for(const name of Object.keys(clip.bones||{}))for(const field of channels){
  const keys=track(clip,name,field).keys;
  if(keys.length)end=Math.max(end,keys[keys.length-1].time);
 }
 for(const k of ['timeline','sound_effects','particle_effects'])for(const stamp of Object.keys(clip[k]||{}))
  if(finite(+stamp))end=Math.max(end,+stamp);
 return {end,length:finite(clip.animation_length)&&clip.animation_length>0?clip.animation_length:end||1};
}
export const tag=({bone,channel,time})=>JSON.stringify([bone,channel,time]);
export function read(clip,points){
 return points.map(({bone,channel,time})=>{
  const tr=track(clip,bone,channel),k=at(tr,time);
  if(!k||!tr.safe)throw Error('locked');
  return {bone,channel,time:k.time,value:k.value};
 });
}
// Remove every origin before checking destinations. Adjacent keys may be
// shifted as a group. A rejected move cannot partially modify the source.
export function transfer(clip,remove,insert,limit,replace=false){
 let result=clip;
 const collisions=[],changed=new Map();
 const obtain=({bone,channel})=>{
  const id=JSON.stringify([bone,channel]);
  if(!changed.has(id)){
   const tr=track(clip,bone,channel);
   if(!tr.safe)throw Error('locked');
   changed.set(id,{bone,channel,keys:toKeys(tr),times:new Map(tr.keys.map(k=>[k.time,k.label]))});
  }
  return changed.get(id);
 };
 for(const item of remove){
  const {keys,times}=obtain(item),label=times.get(item.time);
  if(label===undefined)throw Error('missing');
  delete keys[label];times.delete(item.time);
 }
 for(const item of insert){
  const {keys,times}=obtain(item),{time,value}=item;
  if(!finite(time)||time<0||time>limit&&!same(time,limit))throw Error('outside');
  const stamp=times.has(time)?time:[...times.keys()].find(t=>same(t,time));
  const label=times.get(stamp)??String(time);
  if(stamp!==undefined)collisions.push({item,prior:keys[label]});
  keys[label]=value;times.set(Number(label),label);
 }
 if(collisions.length&&!replace)return {collisions};
 for(const {bone,channel,keys} of changed.values())result=write(result,bone,channel,keys);
 return {clip:result,collisions};
}
export function pose(clip,time,evaluate,side='post'){
 const list=[],skipped=[];
 for(const bone of Object.keys(clip.bones||{}))for(const channel of channels){
  const tr=track(clip,bone,channel);
  if(!tr.keys.length)continue;
  if(!tr.safe){skipped.push(bone+' · '+channel);continue}
  const value=evaluate(clip,bone,channel,time,side);
  list.push({bone,channel,time,value});
 }
 return {list,skipped};
}
