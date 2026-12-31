// Superior Bridge · IMe and Hirxs · GPL-3.0
// Numeric Bedrock tracks. Keep raw property names, untouched objects and
// unknown channels. No serialisation, resampling or expression execution here.
export const channels=['rotation','position','scale'];
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const finite=Number.isFinite;
export const number=s=>typeof s==='number'?s:/^[+-]?(?:\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(String(s).trim())?Number(s.trim().replace(',','.')):NaN;
export const base=channel=>Array(3).fill(channel==='scale'?1:0);
// The renderer samples numeric timestamps exactly. Only the ruler rounds for
// display. Do not use an epsilon here: neighbouring instants may be authored.
export const same=(a,b)=>a===b;
// A translation is a single operation on decimal timestamps. Subtracting the
// source and adding the target in binary can miss an occupied key by one ULP.
function decimal(t){
 const [mantissa,e=0]=String(t).split('e'),[whole,fraction='']=mantissa.split('.');
 return {coefficient:BigInt(whole+fraction),power:Number(e)-fraction.length};
}
function offset(seconds,frames=0,fps=1){
 const parts=seconds.map(decimal),power=Math.min(0,...parts.map(p=>p.power));
 const ten=n=>10n**BigInt(n);
 const sum=parts.reduce((v,p)=>v+p.coefficient*ten(p.power-power),0n);
 // Only the frame denominator can repeat. Keep guard digits beyond the
 // input precision, then let Number round once for the Bedrock clock.
 const value=frames?(sum*BigInt(fps)+BigInt(frames)*ten(-power))*ten(24)/BigInt(fps):sum;
 return Number(value+'e'+(frames?power-24:power));
}
const onGrid=(time,fps)=>Math.round(time*fps)/fps===time;
export function frameTime(origin,index,fps){
 if(!index)return origin;
 if(onGrid(origin,fps))return (Math.round(origin*fps)+index)/fps;
 return offset([origin],index,fps);
}
export function translate(time,anchor,destination,fps){
 if(time===anchor)return destination;
 if(anchor===destination)return time;
 return relocate([{time}],{time:anchor},{time:destination},fps)[0].time;
}
// A frame coordinate belongs to an operation, never to a nearby timestamp.
// Keep it off the saved clip, including when a group is copied or undone.
const phases=new WeakMap();
const active=(frame,time,fps)=>frame&&frame.time===time&&frame.fps===fps?frame:undefined;
export const frameFor=(tr,time)=>phases.get(tr.raw)?.get(time);
export function shiftFrame(point,delta,fps){
 const prior=active(point.frame,point.time,fps);
 const origin=prior?.origin??point.time,index=(prior?.index??0)+delta;
 const time=frameTime(origin,index,fps);
 return {...point,time,frame:{time,origin,index,fps}};
}
// Compose grid origins as integer ticks before adding any off-grid offsets.
// For instance, 4/12 plus two frames is 6/12 even when the source group
// started between ticks. Only an exact grid match qualifies after import.
function coordinate(point,fps){
 if(!fps)return;
 const frame=active(point.frame,point.time,fps),origin=frame?.origin??point.time;
 if(!onGrid(origin,fps))return frame;
 return {origin:0,index:Math.round(origin*fps)+(frame?.index??0),time:point.time,fps};
}
export function relocate(items,anchor,destination,fps){
 const a=coordinate(anchor,fps),b=coordinate(destination,fps);
 let frames;
 if(b?.origin===anchor.time)frames=b.index;
 else if(a?.origin===destination.time)frames=-a.index;
 else if(fps&&(a?.origin??anchor.time)===(b?.origin??destination.time))
  frames=(b?.index??0)-(a?.index??0);
 else if(fps&&onGrid(anchor.time,fps)&&onGrid(destination.time,fps))
  frames=Math.round(destination.time*fps)-Math.round(anchor.time*fps);
 return items.map(p=>{
  if(p.time===anchor.time)return {...p,time:destination.time,frame:b};
  if(frames!==undefined)return shiftFrame(p,frames,fps);
  const source=coordinate(p,fps);
  if(!source&&!a&&!b)return {...p,time:offset([p.time,-anchor.time,destination.time]),frame:undefined};
  const seconds=[source?.origin??p.time,-(a?.origin??anchor.time),b?.origin??destination.time];
  const index=(source?.index??0)-(a?.index??0)+(b?.index??0);
  const time=offset(seconds,index,fps);
  return {...p,time,frame:{origin:offset(seconds),index,fps,time}};
 });
}
export function frameCursor(){
 let sequence;
 return {
  reset(frame){sequence=frame},
  phase(time,fps){return active(sequence,time,fps)},
  step(time,direction,fps,end){
   sequence=shiftFrame({time,frame:sequence},direction,fps).frame;
   const next=sequence.time;
   if(next<=0||next>=end){sequence=null;return Math.max(0,Math.min(end,next))}
   return next;
  }
 };
}
const numeric=v=>finite(v)||Array.isArray(v)&&[1,3].includes(v.length)&&v.every(finite);
const split=v=>object(v)&&(own(v,'pre')||own(v,'post'));
const linear=v=>!object(v)||!v.lerp_mode||v.lerp_mode==='linear';
const editable=(v,side)=>linear(v)&&(numeric(v)||split(v)&&numeric(v[side]??v.post??v.pre));
const cache=new WeakMap();
export function track(clip,bone,channel){
 const b=own(clip.bones,bone)?clip.bones[bone]:null;
 const raw=own(b,channel)?b[channel]:undefined;
 const relative=channel==='rotation'&&own(b,'relative_to');
 if(raw===undefined)return {keys:[],safe:!relative,reason:relative?'relative':''};
 if(object(raw)&&!relative&&cache.has(raw))return cache.get(raw);
 const constant=!object(raw)||split(raw),keys=[];
 let reason='';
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
 if(relative)reason='relative';
 const data={raw,constant,keys,reason,mixed,safe:!reason&&!mixed};
 if(object(raw)&&!relative)cache.set(raw,data);
 return data;
}
export const at=(tr,t)=>tr.keys.find(k=>same(k.time,t));
export const canWrite=(tr,time,side='post')=>!tr.reason&&(!tr.mixed||editable(at(tr,time)?.value,side));
export function key(clip,bone,channel,time,value,side='post',frame){
 const tr=track(clip,bone,channel);
 if(!canWrite(tr,time,side)||!numeric(value)||!finite(time)||time<0)throw Error('locked');
 const k=at(tr,time),old=k?.value;
 const next=split(old)?{...old,[own(old,side)?side:own(old,'post')?'post':'pre']:value}:value;
 const keys=toKeys(tr);
 keys[k?.label??String(time)]=next;
 if(frame||phases.has(tr.raw)){
  const times=new Map(phases.get(tr.raw));
  if(frame)times.set(time,frame);
  phases.set(keys,times);
 }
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
  const frame=frameFor(tr,k.time);
  return {bone,channel,time:k.time,value:k.value,...(frame&&{frame})};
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
   changed.set(id,{bone,channel,keys:toKeys(tr),times:new Map(tr.keys.map(k=>[k.time,k.label])),inserted:new Set(),
    frames:new Map(phases.get(tr.raw))});
  }
  return changed.get(id);
 };
 for(const item of remove){
  const {keys,times,frames}=obtain(item),label=times.get(item.time);
  if(label===undefined)throw Error('missing');
  delete keys[label];
  frames.delete(item.time);
 }
 for(const item of insert){
  const {keys,times,inserted,frames}=obtain(item),{time,value}=item;
  if(!finite(time)||time<0||time>limit)throw Error('outside');
  // Moving two distinct source keys onto the very same representable
  // instant must never silently drop either one during replacement.
  if(inserted.has(time))throw Error('overlap');
  inserted.add(time);
  const label=times.get(time)??String(time);
  if(own(keys,label))collisions.push({item,label,prior:keys[label]});
  keys[label]=value;
  if(item.frame)frames.set(time,item.frame);else frames.delete(time);
 }
 if(collisions.length&&!replace)return {collisions};
 for(const {bone,channel,keys,frames} of changed.values()){
  if(frames.size)phases.set(keys,frames);
  result=write(result,bone,channel,keys);
 }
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
