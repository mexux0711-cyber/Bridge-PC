// Superior Bridge · IMe and hirxs · GPL-3.0
// One minecraft:geometry entry, one texture and one optional animation.
// No model conversion, network, scripts from the pack or persistent GPU context.
(() => {
'use strict';
const DEG=Math.PI/180, ZERO=[0,0,0], ONE=[1,1,1];
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const positive=(n,other=1)=>Number.isFinite(n)&&n>0?n:other;
const vec=(a,n=3)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
const safe=(a,other=ZERO)=>vec(a)?a:other;
const list=a=>Array.isArray(a)?a:[];
const key=s=>typeof s==='string'?s.toLowerCase():'';
const limits={bones:1536,cubes:4096,keys:16384,texture:2048,work:8000000};

// Row-major affine transforms, expressed directly in Bedrock coordinates.
// Looking at the front (-Z), X increases right and Y increases up.
// X, then Y, then Z about the pivot. Scale precedes rotation.
function matrix(pivot,rotation,position=ZERO,scale=ONE){
 const x=-rotation[0]*DEG,y=rotation[1]*DEG,z=-rotation[2]*DEG;
 const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
 const m=[e*c,e*d*b-f*a,e*d*a+f*b,0, f*c,f*d*b+e*a,f*d*a-e*b,0, -d,c*b,c*a,0];
 for(let i=0;i<3;i++){
  const k=i*4;
  m[k+3]=pivot[i]+position[i];
  for(let j=0;j<3;j++){m[k+j]*=scale[j];m[k+3]-=m[k+j]*pivot[j]}
 }
 return m;
}
function compose(a,b){
 const out=[];
 for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)
  out[i+j]=a[i]*b[j]+a[i+1]*b[j+4]+a[i+2]*b[j+8]+(j===3?a[i+3]:0);
 return out;
}
function point(m,[x,y,z]){
 return [m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];
}
function corners(origin,size,inflate=0){
 return Array.from({length:8},(_,n)=>origin.map((v,i)=>v+((n>>i)&1?size[i]+inflate:-inflate)));
}

// Each face is ordered TL, TR, BR, BL. Corner bits are +x, +y, +z.
// Bedrock's entity skin wraps from the right arm side across the front.
const faces={
 north:[2,3,1,0],south:[7,6,4,5],east:[6,2,0,4],west:[3,7,5,1],up:[6,7,3,2],down:[0,1,5,4]
};
function faceMap(cube,bone,warn){
 const [x,y,z]=cube.size,box=vec(cube.uv,2),mirror=(cube.mirror??bone.mirror)===true;
 const [u,v]=box?cube.uv:[0,0];
 const net={east:[u,v+z,z,y],north:[u+z,v+z,x,y],west:[u+z+x,v+z,z,y],
  south:[u+2*z+x,v+z,x,y],up:[u+z,v,x,z],down:[u+z+x,v+z,x,-z]};
 const result=[];
 for(const [face,ids] of Object.entries(faces)){
  const source=mirror&&face==='west'?'east':mirror&&face==='east'?'west':face;
  let [left,top,width,height]=net[source],turns=0;
  if(!box&&cube.uv!=null){
   const item=cube.uv[source];
   if(!item)continue;
   if(!vec(item.uv,2)){warn('invalid');continue}
   [left,top]=item.uv;
   if(vec(item.uv_size,2))[width,height]=item.uv_size;
   else height=Math.abs(height);
   if(item.material_instance)warn('materials');
   if([90,180,270].includes(item.uv_rotation))turns=item.uv_rotation/90;
   else if(item.uv_rotation)warn('invalid');
  }
  // Rotate the UV rectangle clockwise, then reflect the physical face.
  const order=ids.map((_,i)=>ids[mirror?(5-i-turns)%4:(i+turns)%4]);
  result.push({face,ids:order,reverse:mirror,x:left,y:top,width,height});
 }
 return result;
}
// Absolute texel coordinates in description.texture_width/height space.
// Return normalized rectangles including overlaps, without clipping to the texture.
function uvFaces(geometry){
 const rows=[];
 let n=0;
 for(const bone of list(geometry?.bones).slice(0,limits.bones)){
  for(const cube of list(bone?.cubes)){
   if(++n>limits.cubes)return rows;
   if(!vec(cube?.size))continue;
   for(const {face,x,y,width:w,height:h} of faceMap(cube,bone,()=>{})){
    if(w&&h)rows.push({bone:bone.name,face,x:Math.min(x,x+w),y:Math.min(y,y+h),width:Math.abs(w),height:Math.abs(h)});
   }
  }
 }
 return rows;
}
function prepare(geometry){
 const issues=new Set(),warn=s=>issues.add(s),nodes=[],names=new Map();
 const bones=list(geometry?.bones),desc=geometry?.description;
 let examined=0,count=0;
 if(bones.length>limits.bones)warn('bones');
 for(const bone of bones.slice(0,limits.bones)){
  if(!bone||typeof bone!=='object'){warn('invalid');continue}
  const name=key(bone.name);
  if(!name||names.has(name))warn('hierarchy');
  const node={name,label:name?bone.name:'#'+(nodes.length+1),parentName:key(bone.parent),
   pivot:safe(bone.pivot),rotation:safe(bone.rotation),hidden:!!(bone.neverRender||bone.never_render),cubes:[]};
  nodes.push(node);names.set(name,node);
  if(bone.poly_mesh||bone.texture_meshes||bone.binding||bone.bind_pose_rotation)warn('unsupported');
  if(bone.material||bone.render_group_id)warn('materials');
  for(const cube of list(bone.cubes)){
   if(++examined>limits.cubes){warn('cubes');break}
   if(!vec(cube?.origin)||!vec(cube?.size)||cube.size.some(x=>x<0)){warn('invalid');continue}
   if(cube.rotation&&!vec(cube.rotation)||cube.pivot&&!vec(cube.pivot))warn('invalid');
   const inflate=cube.inflate??bone.inflate;
   const pts=corners(cube.origin,cube.size,Number.isFinite(inflate)?inflate:0);
   const pivot=safe(cube.pivot,cube.origin.map((n,i)=>n+cube.size[i]/2));
   const mat=matrix(pivot,safe(cube.rotation));
   const sides=faceMap(cube,bone,warn);
   if(!sides.length)continue;
   node.cubes.push({pts:pts.map(p=>point(mat,p)),sides});count++;
  }
 }
 // Parent names may be forward references. Break cycles iteratively even
 // for very long chains from an invalid project.
 const ordered=[];
 for(const n of nodes){
  const chain=[];
  let b=n;
  while(b&&!b.done){
   b.pending=true;chain.push(b);
   let parent=b.parentName&&names.get(b.parentName);
   if(b.parentName&&(!parent||parent.pending)){warn('hierarchy');parent=null}
   b.parent=parent||null;b=parent;
  }
  while(chain.length){
   const bone=chain.pop();bone.pending=false;bone.done=true;
   bone.depth=bone.parent?bone.parent.depth+1:0;
   bone.index=ordered.length;
   ordered.push(bone);
  }
 }
 const model={nodes:ordered,count,issues,width:positive(desc?.texture_width,64),height:positive(desc?.texture_height,32)};
 pose(model,null,0);
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 for(const node of ordered)for(const cube of node.cubes)for(const p of cube.pts){
  const v=point(node.world,p);
  for(let i=0;i<3;i++){low[i]=Math.min(low[i],v[i]);high[i]=Math.max(high[i],v[i])}
 }
 if(count&&vec(low)&&vec(high)){model.low=low;model.high=high}
 else if(count)warn('invalid');
 return model;
}
function measure(model,scale=1){
 if(!model?.low)return null;
 const blocks=n=>n*scale/16;
 const min=model.low.map(blocks),max=model.high.map(blocks);
 const [width,height,depth]=max.map((n,i)=>n-min[i]);
 return {min,max,width,height,depth,bones:model.nodes.length,cubes:model.count,partial:!!model.issues.size};
}

// Bounds stay in world blocks. The camera never enters these calculations.
function posedBounds(model,clip,seconds,scale=1,visibleOnly=false,boneIndex=-1){
 if(!model)return null;
 if(!clip&&!visibleOnly&&boneIndex<0)return measure(model,scale);
 pose(model,clip,seconds,scale);
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 let cubes=0;
 for(const node of boneIndex<0?model.nodes:[model.nodes[boneIndex]]){
  if(!node||visibleOnly&&!node.visible)continue;
  for(const cube of node.cubes){
   cubes++;
   for(const p of cube.pts){
    const v=point(node.world,p);
    for(let i=0;i<3;i++){
     const n=v[i]*scale/16;
     min[i]=Math.min(min[i],n);max[i]=Math.max(max[i],n);
    }
   }
  }
 }
 if(!cubes||!vec(min)||!vec(max))return null;
 return box({min,max,cubes,partial:!!(model.issues.size||clip?.issues.size)});
}
function box(b){
 [b.width,b.height,b.depth]=b.max.map((n,i)=>n-b.min[i]);return b;
}
function footprint(b){
 if(!b)return null;
 return {width:2*Math.max(...[0,2].flatMap(i=>[Math.abs(b.min[i]),Math.abs(b.max[i])])),
  height:b.max[1],below:Math.max(0,-b.min[1])};
}
function clearance(b,[w,h,d]){
 if(!b)return null;
 // Signed total margin for a centered opening. The larger side dictates the
 // required width/depth when the model is offset from its origin.
 return [w-2*Math.max(Math.abs(b.min[0]),Math.abs(b.max[0])),h-b.max[1],
  d-2*Math.max(Math.abs(b.min[2]),Math.abs(b.max[2]))];
}
async function sample(model,clip,scale,visibleOnly,boneIndex,cancelled){
 if(!clip)return null;
 const steps=Math.max(8,Math.min(60,Math.floor(65000/(model.count+model.nodes.length+1))));
 let b=null,last=performance.now();
 for(let i=0;i<=steps;i++){
  if(cancelled())return null;
  const next=posedBounds(model,clip,clip.duration*i/steps,scale,visibleOnly,boneIndex);
  if(!b)b=next;
  else if(next)for(let j=0;j<3;j++){
   b.min[j]=Math.min(b.min[j],next.min[j]);b.max[j]=Math.max(b.max[j],next.max[j]);
  }
  if(performance.now()-last>7){await new Promise(r=>setTimeout(r,0));last=performance.now()}
 }
 return b?box({...b,partial:true,samples:steps+1}):null;
}

// Deliberately small, bounded Molang arithmetic grammar. Never execute
// assignments, scripts, callbacks, property access or arbitrary identifiers.
const functions={
 sin:x=>Math.sin(x*DEG),cos:x=>Math.cos(x*DEG),abs:Math.abs,min:Math.min,max:Math.max,
 floor:Math.floor,ceil:Math.ceil,round:Math.round,sqrt:Math.sqrt,pow:Math.pow,mod:(x,y)=>x%y,
 clamp,lerp:(x,y,t)=>x+(y-x)*t
};
const queries=new Map([
 ['query.anim_time',c=>c.time],['query.life_time',c=>c.seconds],['query.time_stamp',c=>c.seconds*20],
 ['query.modified_distance_moved',c=>c.distance],['query.modified_move_speed',()=>.5],
 ['query.ground_speed',()=>4],['query.delta_time',()=>1/30],['query.frame_alpha',c=>c.seconds*20%1],
 ['query.model_scale',c=>c.scale],['variable.gliding_speed_value',()=>1],
 ['variable.attack_animation_tick',c=>10-Math.floor(c.seconds*20)%10],
 ['variable.offer_flower_tick',c=>Math.floor(c.seconds*20)%70],
 // Approximate iron golem pre_animation with a simulated walking speed.
 ['variable.modified_tcos0',c=>12.5*Math.cos(c.distance*13.5*DEG)]
]);
function expression(value,fallback,clip){
 if(Number.isFinite(value))return ()=>value;
 if(typeof value!=='string'||value.length>512||!value.trim()){clip.issues.add('expression');return ()=>fallback}
 const text=value.trim().toLowerCase();
 if(Number.isFinite(Number(text)))return ()=>Number(text);
 const tokens=text.match(/\d+(?:\.\d*)?(?:e[+-]?\d+)?|\.\d+|[a-z_][a-z0-9_.]*|\S/g)||[];
 let i=0;
 function expect(s){if(tokens[i++]!==s)throw Error()}
 function term(){
  const token=tokens[i++];
  if(token==='('){const fn=sum();expect(')');return fn}
  if(token==='-'){const arg=term();return c=>-arg(c)}
  if(token==='+')return term();
  if(Number.isFinite(Number(token)))return ()=>Number(token);
  if(token==='math.pi')return ()=>Math.PI;
  if(token?.startsWith('math.')&&Object.hasOwn(functions,token.slice(5))){
   const fn=functions[token.slice(5)],args=[];
   expect('(');
   do{args.push(sum())}while(tokens[i]===','&&++i);
   expect(')');
   if(args.length!==fn.length)throw Error();
   return c=>fn(...args.map(arg=>arg(c)));
  }
  const name=token?.replace(/^q\./,'query.').replace(/^v\./,'variable.');
  if(!queries.has(name))throw Error();
  if(name!=='query.anim_time'&&name!=='query.model_scale')clip.issues.add('simulated');
  return queries.get(name);
 }
 function product(){
  let fn=term();
  while(tokens[i]==='*'||tokens[i]==='/'){
   const op=tokens[i++],lhs=fn,rhs=term();
   fn=op==='*'?c=>lhs(c)*rhs(c):c=>lhs(c)/rhs(c);
  }
  return fn;
 }
 function sum(){
  let fn=product();
  while(tokens[i]==='+'||tokens[i]==='-'){
   const op=tokens[i++],lhs=fn,rhs=product();
   fn=op==='+'?c=>lhs(c)+rhs(c):c=>lhs(c)-rhs(c);
  }
  return fn;
 }
 try{
  clip.tokens+=tokens.length;
  if(tokens.length>128||clip.tokens>65536)throw Error();
  const fn=sum();
  if(i!==tokens.length)throw Error();
  return c=>{
   const result=fn(c);
   if(Number.isFinite(result))return result;
   clip.issues.add('expression');return fallback;
  };
 }catch{clip.issues.add('expression');return ()=>fallback}
}
function after(keys,time){
 let lo=0,hi=keys.length;
 while(lo<hi){
  const i=(lo+hi)>>1;
  if(keys[i].time<=time)lo=i+1;else hi=i;
 }
 return lo;
}
function channel(data,def,clip){
 if(data==null)return ()=>def;
 function vector(value){
  if(vec(value))return ()=>value;
  if(Array.isArray(value)&&value.length===1)value=value[0];
  if(Number.isFinite(value)){const uniform=[value,value,value];return ()=>uniform}
  if(Array.isArray(value)&&value.length!==3){clip.issues.add('expression');return ()=>def}
  const parts=def.map((v,i)=>expression(Array.isArray(value)?value[i]:value,v,clip));
  return c=>parts.map(fn=>fn(c));
 }
 if(typeof data!=='object'||Array.isArray(data))return vector(data);
 if(Object.hasOwn(data,'pre')||Object.hasOwn(data,'post'))data={0:data};
 const keys=[];
 for(const stamp in data){
  if(!Object.hasOwn(data,stamp))continue;
  if(++clip.keys>limits.keys){clip.issues.add('keys');break}
  const time=Number(stamp),value=data[stamp];
  if(!stamp.trim()||!Number.isFinite(time)||time<0||value==null){clip.issues.add('expression');continue}
  clip.last=Math.max(clip.last,time);
  if(value.lerp_mode&&value.lerp_mode!=='linear')clip.issues.add('linear');
  const post=vector(value.post??value.pre??value);
  const pre=value.pre!=null?vector(value.pre):post;
  keys.push({time,pre,post});
 }
 if(!keys.length)return ()=>def;
 keys.sort((a,b)=>a.time-b.time);
 return c=>{
  const lo=after(keys,c.time);
  if(!lo)return keys[0].pre(c);
  const a=keys[lo-1],b=keys[lo];
  if(a.time===c.time&&c.pre)return a.pre(c);
  if(!b||a.time===c.time)return a.post(c);
  const t=(c.time-a.time)/(b.time-a.time),next=b.pre(c);
  return a.post(c).map((x,i)=>x+(next[i]-x)*t);
 };
}
function animation(data,fallback=1){
 if(!data)return null;
 const clip={issues:new Set(),tracks:new Map(),last:0,keys:0,tokens:0,loop:data.loop===true};
 if(data.anim_time_update)clip.clock=expression(data.anim_time_update,0,clip);
 if(data.blend_weight!=null||data.start_delay||data.loop_delay||data.timeline||data.sound_effects||data.particle_effects)clip.issues.add('events');
 for(const name in data.bones){
  if(!Object.hasOwn(data.bones,name))continue;
  if(clip.tracks.size>=limits.bones){clip.issues.add('bones');break}
  const track=data.bones[name];
  if(!track)continue;
  if(track.relative_to)clip.issues.add('events');
  clip.tracks.set(key(name),{
   rotation:channel(track.rotation,ZERO,clip),position:channel(track.position,ZERO,clip),scale:channel(track.scale,ONE,clip)
  });
 }
 for(const group of [data.timeline,data.sound_effects,data.particle_effects]){
  for(const stamp in group)if(Object.hasOwn(group,stamp)&&Number.isFinite(+stamp))clip.last=Math.max(clip.last,+stamp);
 }
 clip.duration=positive(data.animation_length,clip.last||fallback);
 return clip;
}
// Editor tracks use immutable updates. Keep a weak index and only the current
// pair of compiled keys, including seeks beyond the preview's key budget.
const inspectors=new WeakMap();
function inspector(value,def){
 const compile=raw=>channel(raw,def,{issues:new Set(),last:0,keys:0,tokens:0});
 if(value==null||typeof value!=='object')return compile(value);
 const existing=inspectors.get(value);
 if(existing?.def===def)return existing.read;
 let read;
 if(Array.isArray(value)||Object.hasOwn(value,'pre')||Object.hasOwn(value,'post'))read=compile(value);
 else{
  const keys=[];
  for(const stamp in value)if(Object.hasOwn(value,stamp)&&stamp.trim()){
   const time=Number(stamp);
   if(Number.isFinite(time)&&time>=0)keys.push({stamp,time});
  }
  keys.sort((a,b)=>a.time-b.time);
  let previous=-1,pair;
  read=context=>{
   const i=after(keys,context.time);
   if(previous!==i){
    const adjacent={};
    for(const item of [keys[i-1],keys[i]])if(item)adjacent[item.stamp]=value[item.stamp];
    pair=compile(adjacent);previous=i;
   }
   return pair(context);
  };
 }
 inspectors.set(value,{read,def});
 return read;
}
// The editor's cursor is in clip seconds, independent of the game's clock.
function evaluate(data,bone,property,time,side='post'){
 const def=property==='scale'?ONE:ZERO;
 const bones=data?.bones;
 const name=bones&&(Object.hasOwn(bones,bone)?bone:Object.keys(bones).find(n=>key(n)===key(bone)));
 const track=inspector(name&&bones[name]?.[property],def);
 return track({time,seconds:time,distance:time*4,scale:1,pre:side==='pre'}).slice();
}
function overrides(items){
 const result=new Map();
 for(const item of Array.isArray(items)?items:[items]){
  if(!item||!vec(item.value)||!['rotation','position','scale'].includes(item.channel))continue;
  const name=key(item.bone);
  if(!result.has(name))result.set(name,{});
  result.get(name)[item.channel]=item.value.slice();
 }
 return result.size?result:null;
}
function pose(model,clip,seconds,scale=1,changes=null,edit=null){
 const context={seconds,time:seconds,distance:seconds*4,scale,pre:false};
 if(!edit&&clip?.clock)context.time=clip.clock(context);
 const before=edit?.side==='pre'?key(edit.bone):'',property=before&&edit.channel;
 // Reuse local transforms while dragging. Recompose descendants only when
 // their parent moves, even on rigs with thousands of unanimated bones.
 const last=model.lastPose;
 const same=last&&clip===last.clip&&seconds===last.seconds&&scale===last.scale&&
  context.time===last.time&&before===last.before&&property===last.property;
 for(const bone of model.nodes){
  const track=clip?.tracks.get(bone.name),change=changes?.get(bone.name);
  const dirty=change||last?.changes?.has(bone.name)||!last||(!same&&(track||last.clip?.tracks.has(bone.name)));
  if(dirty){
   context.pre=bone.name===before&&property==='rotation';
   const offset=change?.rotation||track?.rotation(context);
   bone.angles=offset?offset.map((n,i)=>bone.rotation[i]+n):bone.rotation;
   context.pre=bone.name===before&&property==='position';
   const position=change?.position||track?.position(context);
   context.pre=bone.name===before&&property==='scale';
   bone.local=matrix(bone.pivot,bone.angles,position,change?.scale||track?.scale(context));
  }
  bone.changed=!!(dirty||bone.parent?.changed);
  if(bone.changed)bone.world=bone.parent?compose(bone.parent.world,bone.local):bone.local;
  bone.visible=!bone.hidden&&(!bone.parent||bone.parent.visible);
 }
 model.lastPose={clip,seconds,time:context.time,scale,before,property,changes};
}

// Software depth buffer keeps cutout texels, intersecting cubes and projection
// consistent in WebViews without WebGL. Decode the texture only on update.
function pixels(source,issues){
 if(!source)return null;
 const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;
 if(!(w>0&&h>0)){issues.add('texture');return null}
 const ratio=Math.min(1,limits.texture/Math.max(w,h)),temp=document.createElement('canvas');
 if(ratio<1)issues.add('downsample');
 temp.width=Math.max(1,Math.round(w*ratio));temp.height=Math.max(1,Math.round(h*ratio));
 try{
  const ctx=temp.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingEnabled=false;ctx.drawImage(source,0,0,temp.width,temp.height);
  return ctx.getImageData(0,0,temp.width,temp.height);
 }catch{issues.add('texture');return null}
 finally{temp.width=temp.height=1}
}
// Bedrock 26.71 applies minecraft:scale to the collision component too.
// Keep the editor's raw fields intact. Only scene coordinates use this box.
function scaledBox({width,height,scale=1}){
 return {width:width*scale,height:height*scale};
}
function projectScene(bounds,view,w,h,dpr){
 const {yaw,pitch,zoom,dx,dy,perspective,hitbox,player}=view;
 const {width,height}=scaledBox(view);
 const min=[...bounds.min],max=[...bounds.max];
 if(hitbox)for(let i=0;i<3;i++){
  min[i]=Math.min(min[i],i===1?0:-width/2);max[i]=Math.max(max[i],i===1?height:width/2);
 }
 if(view.opening){
  const [w,h,d]=view.opening;
  min[0]=Math.min(min[0],-w/2);min[1]=Math.min(min[1],0);min[2]=Math.min(min[2],-d/2);
  max[0]=Math.max(max[0],w/2);max[1]=Math.max(max[1],h);max[2]=Math.max(max[2],d/2);
 }
 // Offset references along screen right in the ground plane so Side
 // and orbit views do not stack them behind the main model.
 const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch);
 function extent(lo,hi){
  const x=(lo[0]+hi[0])/2,z=(lo[2]+hi[2])/2;
  return {side:a*x-b*z,back:b*x+a*z,half:(Math.abs(a)*(hi[0]-lo[0])+Math.abs(b)*(hi[2]-lo[2]))/2};
 }
 const main=extent(min,max),gap=Math.max(.2,main.half*.18);
 let right=main.side+main.half;
 function place(lo,hi,left=false){
  const e=extent(lo,hi);
  const side=(left?main.side-main.half-gap-e.half:right+gap+e.half)-e.side;
  const back=main.back-e.back;
  const at=[a*side+b*back,0,a*back-b*side];
  if(!left)right=side+e.side+e.half;
  for(let i=0;i<3;i++){
   min[i]=Math.min(min[i],at[i]+lo[i]);max[i]=Math.max(max[i],at[i]+hi[i]);
  }
  return at;
 }
 const other=view.comparison?.bounds;
 const [offset,,offsetZ]=other?place(other.min,other.max):ZERO;
 const [blockX,,blockZ]=view.blocks?place([0,0,0],ONE,true):ZERO;
 const [playerX,,playerZ]=player?place([-.45,0,-.25],[.45,1.8,.25]):ZERO;
 if(view.ruler)min[1]=Math.min(min[1],0);
 const center=max.map((x,i)=>(x+min[i])/2),size=max.map((x,i)=>x-min[i]);
 const radius=Math.max(1e-50,Math.hypot(...size)/2);
 const spanX=Math.abs(a)*size[0]+Math.abs(b)*size[2];
 const spanY= Math.abs(c)*size[1]+Math.abs(d)*(Math.abs(a)*size[2]+Math.abs(b)*size[0]);
 const unit=zoom*.81*Math.min(w/Math.max(radius*.5,spanX),h/Math.max(radius*.5,spanY));
 const k=perspective?.25/radius:0;
 function project([x,y,z]){
  x-=center[0];y-=center[1];z-=center[2];
  const side=x*a-z*b,back=x*b+z*a,up=y*c+back*d,depth=back*c-y*d;
  const iw=1/Math.max(.05,1+k*depth);
  return {x:w/2+dx*dpr+unit*side*iw,y:h/2+dy*dpr-unit*up*iw,z:depth,iw,side,up};
 }
 // On an orthographic camera, invert a screen point on a fixed plane
 // through the configuration origin (XY front, ZY side, XZ top).
 function unproject(px,py){
  const side=(px-w/2-dx*dpr)/unit,up=(h/2+dy*dpr-py)/unit;
  return [center[0]+a*side+b*d*up,center[1]+c*up,center[2]-b*side+a*d*up];
 }
 return {project,playerX,playerZ,blockX,blockZ,offsetZ,unit,dpr,radius,center,offset,unproject};
}
function lighting(a,b,d){
 const x=b.side-a.side,y=b.up-a.up,z=b.z-a.z;
 const s=d.side-a.side,t=d.up-a.up,u=d.z-a.z;
 const nx=y*u-z*t,ny=z*s-x*u,nz=x*t-y*s;
 const inv=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
 return clamp(.68+(.19*nx+.33*ny-.21*nz)*inv,.49,1.08);
}
// A projected quad has affine barycentric coordinates s,t relative to A,B,D.
// Divide by homogeneous W to recover perspective-correct UV and fragment depth.
function raster(face,frame){
 const {a,b,c,d,det,light,uv}=face;
 const {depth,image,texture,rx,ry}=frame;
 const {width,height,data}=image;
 const left=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x,d.x)));
 const right=Math.min(width,Math.ceil(Math.max(a.x,b.x,c.x,d.x)));
 const top=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y,d.y)));
 const bottom=Math.min(height,Math.ceil(Math.max(a.y,b.y,c.y,d.y)));
 if(right<=left||bottom<=top)return;
 frame.work+=(right-left)*(bottom-top);
 if(frame.work>limits.work)return;
 const px=(d.y-a.y)/det,py=(a.x-d.x)/det,qx=(a.y-b.y)/det,qy=(b.x-a.x)/det;
 const tw=texture?.width||1,th=texture?.height||1,tex=texture?.data;
 const u0=uv.x*rx,v0=uv.y*ry,du=uv.width*rx,dv=uv.height*ry;
 const sx=left+.5-a.x;
 for(let row=top;row<bottom;row++){
  const sy=row+.5-a.y;
  let s=px*sx+py*sy,t=qx*sx+qy*sy;
  for(let col=left,index=row*width+left;col<right;col++,index++,s+=px,t+=qx){
   if(s<0||t<0)continue;
   const wa=(1-s-t)*a.iw,wb=s*b.iw,wd=t*d.iw,total=wa+wb+wd;
   if(wb>=total||wd>=total)continue;
   const z=(a.z*wa+b.z*wb+d.z*wd)/total;
   if(Math.fround(z)>=depth[index])continue;
   let r=188,g=196,bv=207,alpha=255;
   if(tex){
    const x=Math.max(0,Math.min(tw-1,Math.floor(u0+du*wb/total)));
    const y=Math.max(0,Math.min(th-1,Math.floor(v0+dv*wd/total)));
    const j=(y*tw+x)*4;
    alpha=tex[j+3];if(!alpha)continue;
    r=tex[j];g=tex[j+1];bv=tex[j+2];
   }
   const i=index*4;
   if(alpha===255||!data[i+3]){
    data[i]=r*light;data[i+1]=g*light;data[i+2]=bv*light;data[i+3]=alpha;
   }else{
    const keep=data[i+3]*(1-alpha/255),sum=keep+alpha;
    data[i]=(r*light*alpha+data[i]*keep)/sum;
    data[i+1]=(g*light*alpha+data[i+1]*keep)/sum;
    data[i+2]=(bv*light*alpha+data[i+2]*keep)/sum;
    data[i+3]=sum;
   }
   depth[index]=z;
   if(frame.owner)frame.owner[index]=face.id;
  }
 }
}
function renderModel(model,scene,scale,frame,append=false){
 const rows=[],unit=scale/16;
 if(!append){frame.work=0;frame.image.data.fill(0);frame.depth.fill(Infinity);frame.owner?.fill(0)}
 frame.rx=(frame.texture?.width||1)/model.width;frame.ry=(frame.texture?.height||1)/model.height;
 for(const bone of model.nodes){
  if(!bone.visible)continue;
  const mat=bone.world.map(n=>n*unit);
  for(const cube of bone.cubes){
   const pts=cube.pts.map(p=>scene.project(point(mat,p)));
   for(const uv of cube.sides){
    const ids=uv.ids,a=pts[ids[0]],b=pts[ids[1]],c=pts[ids[2]],d=pts[ids[3]];
    const det=(b.x-a.x)*(d.y-a.y)-(d.x-a.x)*(b.y-a.y);
    if((uv.reverse?-det:det)<.01||!Number.isFinite(det))continue;
    const light=uv.reverse?lighting(a,d,b):lighting(a,b,d);
    rows.push({a,b,c,d,det,light,uv,z:a.z+b.z+c.z+d.z,id:append?0:bone.index+1});
   }
  }
 }
 // Far-to-near helps translucent layers. Opaque pixels use exact depth.
 rows.sort((a,b)=>b.z-a.z);
 for(const row of rows){
  raster(row,frame);
  if(frame.work>limits.work)return false;
 }
 return true;
}
const edges=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
function wire(ctx,scene,origin,size,color,fill){
 const points=corners(origin,size).map(scene.project);
 ctx.strokeStyle=color;ctx.lineWidth=1.3*scene.dpr;ctx.beginPath();
 for(const [start,end] of edges){
  const a=points[start],b=points[end];
  ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
 }
 ctx.stroke();
 if(fill){
  ctx.fillStyle=fill;
  for(const ids of Object.values(faces)){
   ctx.beginPath();
   for(const i of ids)ctx.lineTo(points[i].x,points[i].y);
   ctx.fill();
  }
 }
}
function environment(ctx,scene,view,w,h,transparent=false){
 const {dpr,project,playerX,center,unit}=scene,light=view.light;
 if(!transparent){
 const gradient=ctx.createLinearGradient(0,0,0,h);
 gradient.addColorStop(0,light?'#f7f7fa':'#272932');
 gradient.addColorStop(1,light?'#cdd2db':'#17181e');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
 }
 if(view.blocks)wire(ctx,scene,[scene.blockX,0,scene.blockZ],[1,1,1],'#75dccc','#75dccc12');
 if(view.grid){
  const step=unit/dpr>90?.25:unit/dpr>10?1:Math.max(1,Math.ceil(14*dpr/unit));
  const extent=step*12,x0=Math.round(center[0]/step)*step,z0=Math.round(center[2]/step)*step;
  ctx.lineWidth=dpr*.85;
  for(let i=-12;i<=12;i++)for(let axis=0;axis<2;axis++){
   const pos=(axis?x0:z0)+i*step;
   const end=sign=>project(axis?[pos,0,z0+sign*extent]:[x0+sign*extent,0,pos]);
   const a=end(-1),b=end(1);
   ctx.strokeStyle=!pos?(axis?'#5788baaa':'#d4515a99'):light?'#4c556124':'#b7bcc723';
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
 }
 if(view.player){
  const stroke=light?'#395474a6':'#b8d4f5a6',fill=light?'#46608219':'#c2dfff15';
  for(const [x,y,z,sx,sy,sz] of [[-.225,1.35,-.225,.45,.45,.45],[-.225,.675,-.115,.45,.675,.23],
   [-.45,.675,-.115,.225,.675,.23],[.225,.675,-.115,.225,.675,.23],
   [-.225,0,-.115,.225,.675,.23],[0,0,-.115,.225,.675,.23]])
   wire(ctx,scene,[x+playerX,y,z+scene.playerZ],[sx,sy,sz],stroke,fill);
  const p=project([playerX,1.8,scene.playerZ]);
  ctx.font='500 '+12*dpr+'px system-ui';ctx.textAlign='center';
  ctx.fillStyle=light?'#32496a':'#cadfff';ctx.fillText('1.8 m',p.x,p.y-8*dpr);
 }
}

function annotations(ctx,scene,view,model,w,h){
 const {dpr,project,unit,center}=scene;
 const mark=(a,b)=>{ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()};
 ctx.save();
 ctx.font='600 '+12*dpr+'px system-ui';ctx.textAlign='left';
 ctx.fillStyle=view.light?'#122035':'#e6eef9';ctx.lineWidth=dpr;
 if(view.ruler){
  // Fixed screen-space elevation ruler at the camera target's depth. In
  // perspective the ticks describe that plane only. Always bound tick count.
  const base=project([0,0,0]);
  const px=unit*Math.abs(Math.cos(view.pitch))/view.units;
  if(px>0&&Math.abs(Math.cos(view.pitch))>1e-5){
   const stepMin=30*dpr/px,power=10**Math.floor(Math.log10(stepMin));
   const step=power*[1,2,5,10].find(v=>v*power>=stepMin);
   const zero=h/2+view.dy*dpr+px*center[1]*view.units;
   const low=Math.floor((zero-h)/px/step);
   ctx.strokeStyle=view.light?'#1e4464a8':'#d3e7ff99';
   mark({x:12*dpr,y:0},{x:12*dpr,y:h});
   for(let i=0;i<Math.min(100,h/(step*px)+3);i++){
    const n=(low+i)*step,y=zero-n*px;
    if(y<0||y>h)continue;
    mark({x:10*dpr,y},{x:22*dpr,y});
    ctx.save();ctx.strokeStyle=view.light?'#f9ffff':'#101319';ctx.lineWidth=3*dpr;
    const value=String(+n.toPrecision(7));
    ctx.strokeText(value,26*dpr,y+4*dpr);ctx.fillText(value,26*dpr,y+4*dpr);ctx.restore();
    for(let j=1;j<5;j++)mark({x:12*dpr,y:y+j*step*px/5},{x:16*dpr,y:y+j*step*px/5});
   }
  }
  ctx.strokeStyle='#69dbbd';ctx.lineWidth=1.4*dpr;
  mark({x:base.x-10*dpr,y:base.y},{x:base.x+10*dpr,y:base.y});
  if(Math.abs(Math.cos(view.pitch))<1e-5)ctx.fillText('0',base.x+14*dpr,base.y+3*dpr);
 }
 if(view.opening){
  const [x,y,z]=view.opening;
  wire(ctx,scene,[-x/2,0,-z/2],view.opening,'#84d7ecba','#84d7ec08');
 }
 if(view.hitbox){
  const {width,height}=scaledBox(view);
  ctx.save();ctx.globalAlpha=view.opacity;
  wire(ctx,scene,[-width/2,0,-width/2],[width,height,width],view.color,view.color+'19');
  ctx.restore();
 }
 if(view.skeleton)skeleton(ctx,model,scene,view.scale);
 const bone=model.nodes[view.bone];
 if(bone){
  ctx.strokeStyle='#8fffb2';ctx.lineWidth=2*dpr;
  const mat=bone.world.map(n=>n*view.scale/16);
  for(const cube of bone.cubes){
   const corners=cube.pts.map(p=>project(point(mat,p)));
   for(const [a,b] of edges)mark(corners[a],corners[b]);
  }
  const pivot=project(point(mat,bone.pivot));ctx.fillStyle='#8fffb2';
  ctx.beginPath();ctx.arc(pivot.x,pivot.y,4*dpr,0,Math.PI*2);ctx.fill();
 }
 if(view.points.length){
  const [a,b]=view.points.map(project);
  ctx.fillStyle=ctx.strokeStyle='#ffd264';ctx.lineWidth=2*dpr;
  for(const p of [a,b].filter(Boolean)){ctx.beginPath();ctx.arc(p.x,p.y,4*dpr,0,Math.PI*2);ctx.fill()}
  if(b)mark(a,b);
 }
 ctx.restore();
}
const paths={
 reset:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5 M8 12h8 M12 8v8',
 add:'M5 12h14 M12 5v14',minus:'M5 12h14',
 play:'M7 4l13 8-13 8Z',pause:'M8 5v14 M16 5v14',
 restart:'M5 12a7 7 0 1 0 2-5 M5 3v6h6',
 loop:'M4 12V9q0-3 3-3h12l-3-3 M20 12v3q0 3-3 3H5l3 3 M19 6l-3 3 M5 18l3-3',
 scene:'M3 6h4m4 0h10 M3 12h11m4 0h3 M3 18h6m4 0h8 M8 4h2v4H8z M15 10h2v4h-2z M10 16h2v4h-2z',
 parts:'M12 2 2 7l10 5 10-5Z M2 12l10 5 10-5 M2 17l10 5 10-5',
 close:'M5 5l14 14 M5 19 19 5',
 pan:'M12 3v18 M3 12h18 M9 6l3-3 3 3 M9 18l3 3 3-3 M6 9l-3 3 3 3 M18 9l3 3-3 3',
 warn:'M12 3 2 21h20Z M12 9v5 M12 17v.3'
};
function icon(el,id,title){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',paths[id]);svg.append(p);
 el.replaceChildren(svg);el.title=title;el.setAttribute('aria-label',title);
}
function add(parent,tag,cls='',text=''){
 const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
}
function select(parent,label,options){
 const el=add(parent,'select');
 el.title=label;el.setAttribute('aria-label',label);
 for(const [id,name] of options)add(el,'option','',name).value=id;
 return el;
}
function button(parent,id,title,action){
 const el=add(parent,'button','sev-btn');el.type='button';el.dataset.action=id;
 icon(el,id,title);el.onclick=action;return el;
}
function check(parent,title,value,action){
 const label=add(parent,'label'),input=add(label,'input');
 input.type='checkbox';input.checked=value;input.onchange=()=>action(input.checked);
 add(label,'span','',title);return input;
}
// The owner buffer is written only by surviving fragments. The outline and
// hit test therefore agree even when the front face has transparent texels.
function highlight({owner,image},node){
 if(!owner||!node?.visible)return;
 const id=node.index+1,{width:w,data}=image;
 for(let i=0;i<owner.length;i++)if(owner[i]===id){
  const k=i*4;
  if(!i||i%w===0||(i+1)%w===0||owner[i-1]!==id||owner[i+1]!==id||owner[i-w]!==id||owner[i+w]!==id){
   data[k]=255;data[k+1]=107;data[k+2]=116;
  }else{
   data[k]=data[k]*.82+46;data[k+1]=data[k+1]*.89+6;data[k+2]=data[k+2]*.89+9;
  }
 }
}
const axisColors=['#ff687a','#76e2a4','#65baff'];
function gizmo(node,scene,scale,edit,span){
 if(!node?.visible||!['rotation','position','scale'].includes(edit.channel))return null;
 const origin=point(node.world,node.pivot).map(x=>x*scale/16);
 const center=scene.project(origin),dpr=scene.dpr;
 if(!Number.isFinite(center.x+center.y))return null;
 const handles=[],rotate=edit.channel==='rotation';
 const size=clamp(span/dpr*.23,34,78)*dpr;
 for(let axis=0;axis<3;axis++){
  if(Number.isInteger(edit.axis)&&axis!==edit.axis)continue;
  // Translation uses the parent's axes. Scale uses the rotated local axes.
  // In XYZ Euler order only the later rotations tilt each rotation axis.
  const angles=rotate?node.angles.map((r,i)=>i>axis?r:0):edit.channel==='position'?ZERO:node.angles;
  const basis=matrix(ZERO,angles);
  const world=node.parent?compose(node.parent.world,basis):basis;
  const column=i=>[world[i],world[i+4],world[i+8]];
  const project=(u,f=1,v=ZERO,g=0)=>scene.project(origin.map((n,i)=>n+u[i]*f+v[i]*g));
  if(rotate){
   const u=column((axis+1)%3),v=column((axis+2)%3);
   const length=Math.max(Math.hypot(...u),Math.hypot(...v));
   const factor=size*(.91+axis*.075)/(scene.unit*center.iw*length);
   if(!Number.isFinite(factor))continue;
   const sign=axis===1?1:-1;
   const path=Array.from({length:65},(_,i)=>{
    const a=i*Math.PI/32;
    return project(u,factor*Math.cos(a),v,factor*sign*Math.sin(a));
   });
   if(path.every(p=>Number.isFinite(p.x+p.y)))handles.push({axis,path,center,rotate});
  }else{
   const u=column(axis);
   // Derive the projected direction from a short step to avoid crossing
   // the near plane even when zoomed far in or nested inside large scales.
   const step=scene.radius*.01/Math.hypot(...u);
   if(!Number.isFinite(step))continue;
   const p=project(u,step),x=p.x-center.x,y=p.y-center.y,d=Math.hypot(x,y);
   if(!(d>scene.unit*center.iw*scene.radius*.0005))continue;
   const path=[center,{x:center.x+size*x/d,y:center.y+size*y/d}];
   const perUnit=d*center.iw/p.iw/step*scale/16;
   handles.push({axis,path,center,rotate,ux:x/d,uy:y/d,
    pixels:edit.channel==='scale'?size:perUnit,depth:edit.channel==='scale'?0:(center.iw/p.iw-1)*scale/(16*step)});
  }
 }
 for(const h of handles){
  const [x,y]=[[-1,-.45],[1,-.4],[0,1]][h.axis];
  const score=p=>x*p.x+y*p.y;
  h.label=h.rotate?h.path.reduce((a,b)=>score(a)>score(b)?a:b):h.path[1];
 }
 return {center,handles,channel:edit.channel,dpr};
}
function paintGizmo(ctx,widget,active){
 if(!widget)return;
 const {center,handles,dpr,channel}=widget;
 ctx.save();ctx.lineJoin=ctx.lineCap='round';
 function dot({x,y},r,color){
  ctx.beginPath();ctx.arc(x,y,r*dpr,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
  ctx.strokeStyle='#11151ee0';ctx.lineWidth=1.6*dpr;ctx.stroke();
 }
 for(const {axis,path,rotate} of handles){
  const color=axisColors[axis],width=(active===axis?3.5:2)*dpr;
  ctx.beginPath();for(const p of path)ctx.lineTo(p.x,p.y);
  ctx.strokeStyle='#13141caa';ctx.lineWidth=width+2*dpr;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  if(rotate)continue;
  const end=path[1];
  if(channel==='position'){
   ctx.save();ctx.translate(end.x,end.y);ctx.rotate(Math.atan2(end.y-center.y,end.x-center.x));
   ctx.beginPath();ctx.moveTo(16*dpr,0);ctx.lineTo(5*dpr,-7*dpr);ctx.lineTo(5*dpr,7*dpr);ctx.closePath();
   ctx.fillStyle=color;ctx.fill();ctx.restore();
  }
 }
 dot(center,4,'#fff');
 ctx.font='bold '+(11*dpr)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const {axis,label} of handles){
  if(channel==='scale'){
   ctx.fillStyle=axisColors[axis];ctx.fillRect(label.x-9*dpr,label.y-9*dpr,18*dpr,18*dpr);
   ctx.strokeRect(label.x-9*dpr,label.y-9*dpr,18*dpr,18*dpr);
  }else dot(label,9,axisColors[axis]);
  ctx.fillStyle='#13141c';ctx.fillText('XYZ'[axis],label.x,label.y);
 }
 ctx.restore();
}
function hitHandle(widget,x,y,touch){
 if(!widget)return null;
 const {handles,dpr,center}=widget;
 if(Math.hypot(x-center.x,y-center.y)<7*dpr)return null;
 let best=(touch?13:7)*dpr,hit=null;
 let badge=null;
 for(const h of handles)if(Math.hypot(h.label.x-x,h.label.y-y)<(widget.channel==='rotation'?10:16)*dpr)badge=h;
 if(badge)best=17*dpr;
 for(const h of handles){
  if(badge&&h!==badge)continue;
  for(let i=1;i<h.path.length;i++){
   const a=h.path[i-1],b=h.path[i],dx=b.x-a.x,dy=b.y-a.y,length=dx*dx+dy*dy;
   if(length<1e-6)continue;
   const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/length,0,1);
   const dist=Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
   const depth=a.z+(b.z-a.z)*t;
   if(dist>=best&&!(hit&&h.rotate&&dist<=best+.01&&depth<hit.depth))continue;
   best=dist;hit={...h,dx,dy,length,dpr,depth:h.rotate?depth:h.depth};
  }
 }
 return hit;
}
// Cursor angle in the projected rotation plane, including perspective.
// Edge-on rings use the local tangent at the grabbed point instead.
function ringAngle({path,center:o},x,y){
 const a=path[0],b=path[16],f=o.iw/a.iw,g=o.iw/b.iw;
 const dx=x-o.x,dy=y-o.y;
 const ux=(a.x-x)*f+dx,uy=(a.y-y)*f+dy;
 const vx=(b.x-x)*g+dx,vy=(b.y-y)*g+dy;
 const det=ux*vy-uy*vx;
 if(Math.abs(det)<.08*Math.max(ux*ux+uy*uy,vx*vx+vy*vy))return null;
 const u=(dx*vy-dy*vx)/det,v=(dy*ux-dx*uy)/det;
 return Math.hypot(u,v)>.08?Math.atan2(v,u):null;
}
function dragValue(handle,x,y){
 const {dx,dy,length,ux,uy,pixels,depth}=handle;
 if(!handle.rotate){
  const travel=(x-handle.x)*ux+(y-handle.y)*uy;
  return travel/Math.max(pixels*.05,pixels-depth*travel);
 }
 if(handle.angle==null){
  // At a ring's edge-on tip the tangent may project to a fraction of a
  // pixel. Bound the gain so a small movement cannot spin the bone.
  const gain=Math.max(length,Math.sqrt(length)*handle.dpr*3);
  return ((x-handle.x)*dx+(y-handle.y)*dy)/gain*(360/64);
 }
 const next=ringAngle(handle,x,y);
 if(next!=null){
  const change=next-handle.angle;
  handle.degrees+=Math.atan2(Math.sin(change),Math.cos(change))/DEG;
  handle.angle=next;
 }
 return handle.degrees;
}
function cameraEvents(canvas,view,reset,rotate,pan,zoom,play,hit,request){
 const pointers=new Map();
 let gesture=null;
 function finish(cancel){
  const current=gesture;gesture=null;
  if(current?.started){
   current.drag(cancel?'cancel':'end',current.axis,current.delta);
   request();
  }
 }
 function cancel(){pointers.clear();finish(true)}
 function outside(e){if(gesture&&!e.composedPath().includes(canvas))cancel()}
 function pinch(){
  const [a,b]=pointers.values();
  return b?Math.hypot(a.x-b.x,a.y-b.y):0;
 }
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{
  if(pointers.size>=2)return;
  canvas.setPointerCapture(e.pointerId);
  const pan=e.button!==0||view.pan,touch=e.pointerType==='touch';
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:pan||e.shiftKey});
  if(pointers.size>1){finish(true);return}
  if(!pan&&view.edit){
   const {x,y,handle,name}=hit(e,touch);
   gesture={...handle,x,y,id:e.pointerId,name,drag:view.edit.onDrag,
    angle:handle?.rotate?ringAngle(handle,x,y):null,degrees:0,delta:0,raw:0,
    startX:e.clientX,startY:e.clientY,threshold:touch?5:3};
  }
 };
 canvas.onpointermove=e=>{
  const p=pointers.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y,distance=pinch();
  p.x=e.clientX;p.y=e.clientY;
  if(gesture){
   const g=gesture;
   if(!g.started&&Math.hypot(p.x-g.startX,p.y-g.startY)<g.threshold)return;
   if(g.drag&&g.axis!=null){
    if(!g.started){
     if(g.drag('start',g.axis,0)===false){cancel();return}
     g.started=true;
    }
    const {x,y}=hit(e,false,true);
    const raw=dragValue(g,x,y);
    if(Number.isFinite(raw)){
     g.delta+=(raw-g.raw)*((e.shiftKey||view.edit?.fine) ? .1 : 1);
     g.raw=raw;g.drag('move',g.axis,g.delta);request();
    }
    return;
   }
   gesture=null;
  }
  if(pointers.size>1){
   pan(dx/2,dy/2);if(distance>1)zoom(pinch()/distance);
  }else if(p.pan||e.shiftKey)pan(dx,dy);
  else rotate(dx/120,dy/120);
 };
 canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>{
  if(!pointers.delete(e.pointerId)||gesture?.id!==e.pointerId)return;
  const {started,name,startX,startY,threshold}=gesture;
  const aborted=e.type!=='pointerup';
  finish(aborted);
  if(!aborted&&!started&&name&&Math.hypot(e.clientX-startX,e.clientY-startY)<threshold)view.edit?.onPick?.(name);
 };
 canvas.onwheel=e=>{
  e.preventDefault();e.stopPropagation();
  if(gesture)return;
  zoom(Math.exp(-e.deltaY*(e.deltaMode?.025:.0015)));
 };
 canvas.onkeydown=e=>{
  if(gesture){
   if(e.key==='Escape')cancel();
   e.preventDefault();e.stopPropagation();return;
  }
  const move=(x,y)=>e.shiftKey?pan(x*14,y*14):rotate(x*.15,y*.15);
  const shortcuts={ArrowLeft:()=>move(-1,0),ArrowRight:()=>move(1,0),ArrowUp:()=>move(0,-1),ArrowDown:()=>move(0,1),
   Home:reset,'0':reset,'+':()=>zoom(1.2),'=':()=>zoom(1.2),'-':()=>zoom(1/1.2),' ':play};
  if(Object.hasOwn(shortcuts,e.key)){e.preventDefault();e.stopPropagation();shortcuts[e.key]()}
 };
 window.addEventListener('blur',cancel);window.addEventListener('pointerdown',outside,true);
 return {cancel,active:()=>gesture?.started?gesture.axis:null,dispose(){
  window.removeEventListener('blur',cancel);window.removeEventListener('pointerdown',outside,true);cancel();
  for(const k of ['contextmenu','pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','wheel','keydown'])canvas['on'+k]=null;
 }};
}
function skeleton(ctx,model,scene,scale){
 const map=node=>scene.project(point(node.world,node.pivot).map(v=>v*scale/16));
 const {dpr}=scene;
 ctx.lineWidth=1.8*dpr;ctx.strokeStyle='#ffba4c';ctx.fillStyle='#51280f';
 for(const bone of model.nodes)if(bone.visible){
  const p=map(bone);
  if(bone.parent){
   const from=map(bone.parent);ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(p.x,p.y);ctx.stroke();
  }
  ctx.beginPath();ctx.arc(p.x,p.y,3*dpr,0,Math.PI*2);ctx.fill();ctx.stroke();
 }
}
// The host owns source objects. Supply a new geometry/animation object when
// edited, or call update({texture: sameCanvas}) after painting. Updates may
// omit unchanged keys. bounds() uses the entire rest pose in scaled blocks.
function mount(container,{t=(en)=>en,onResize,onScene}={}){
 const root=add(container,'div','sev'),bar=add(root,'div','sev-bar');
 const area=add(root,'div','sev-area'),canvas=add(area,'canvas','sev-canvas');
 const frame={texture:null},ctx=canvas.getContext('2d',{alpha:false}),layer=document.createElement('canvas');
 const buffer=layer.getContext('2d'),textureIssues=new Set();
 const view={yaw:.63,pitch:.26,dx:0,dy:0,zoom:1,perspective:true,grid:true,player:false,pan:false,hitbox:false,
  skeleton:false,light:false,scale:1,width:.6,height:1.8,
  rest:false,color:'#ffb249',opacity:.85,handles:false,ruler:false,blocks:false,opening:null,bone:-1,
  comparison:null,probe:'',snap:true,points:[],units:1};
 let model=prepare(null),source=null,clip=null,motion=null,elapsed=0,running=false,tick=null,speed=1,loop=false;
 let widget=null,changes=null,notifiedTime=null,notifiedRunning=null;
 let visible=true,disposed=false,raf=0,dirty=true,limited=false,panel='',lastNote='';
 const hint=t('Drag to orbit. Shift-drag or slide two fingers to pan. Scroll or pinch to zoom. Arrow keys rotate, Home resets. Space plays or pauses.',
  'Arrastra para girar. Usa Mayús y arrastra o desliza dos dedos para mover. Usa la rueda o pellizca para ampliar. Las flechas giran y la tecla Inicio restablece la cámara. Espacio reproduce o pausa.');
 canvas.tabIndex=0;canvas.setAttribute('aria-label',t('3D model. ','Modelo 3D. ')+hint);
 const camera=select(bar,t('Camera','Cámara'),[['perspective',t('3D view','Vista 3D')],['front',t('Front','Frente')],
  ['side',t('Side','Lado')],['top',t('Top','Arriba')],['orbit',t('Orbit','Órbita')]]);
 function setCamera(mode){
  if(view.probe&&mode!==view.probe)probe('');
  const [yaw,pitch]=({perspective:[.63,.26],front:[0,0],side:[Math.PI/2,0],top:[0,Math.PI/2],orbit:[view.yaw,view.pitch]})[mode];
  Object.assign(view,{yaw,pitch,perspective:mode==='perspective',dx:0,dy:0,zoom:1});
  camera.value=mode;request();
 }
 camera.onchange=()=>setCamera(camera.value);
 const reset=()=>setCamera('perspective');
 button(bar,'reset',t('Reset view','Restablecer vista'),reset);
 const panButton=button(bar,'pan',t('Pan','Desplazar'),()=>{
  view.pan=!view.pan;panButton.setAttribute('aria-pressed',String(view.pan));canvas.classList.toggle('sev-pan',view.pan);
 });
 panButton.setAttribute('aria-pressed','false');
 const warn=button(bar,'warn',t('Preview notes','Avisos de la vista'),()=>openPanel('warn'));warn.hidden=true;
 add(bar,'span','sev-spacer');
 const sceneButton=button(bar,'scene',t('Scene settings','Ajustes de escena'),()=>openPanel('scene'));
 const partsButton=button(bar,'parts',t('Bones and parts','Huesos y partes'),()=>openPanel('parts'));
 const controls=add(area,'div','sev-zoom');
 const zoom=f=>{view.zoom=clamp(view.zoom*f,.05,1e6);request()};
 button(controls,'add',t('Zoom in','Acercar'),()=>zoom(1.2));
 button(controls,'minus',t('Zoom out','Alejar'),()=>zoom(1/1.2));
 const message=add(area,'div','sev-message');
 const timeline=add(root,'div','sev-line');timeline.hidden=true;
 const play=button(timeline,'play',t('Play','Reproducir'),togglePlay);
 button(timeline,'restart',t('Restart','Reiniciar'),()=>{elapsed=0;setRunning(true)});
 const seek=add(timeline,'input','sev-seek');seek.type='range';seek.min='0';seek.step='any';
 seek.setAttribute('aria-label',t('Animation time in seconds','Tiempo de animación en segundos'));
 seek.oninput=()=>{elapsed=Number(seek.value);setRunning(false)};
 const timeLabel=add(timeline,'span','sev-time');
 const loopButton=button(timeline,'loop',t('Loop','Bucle'),()=>setLoop(!loop));
 const rate=select(timeline,t('Playback speed','Velocidad de reproducción'),[.25,.5,1,1.5,2].map(n=>[n,n+'×']));
 rate.value='1';rate.onchange=()=>{speed=Number(rate.value)};
 function setLoop(value){loop=value;loopButton.setAttribute('aria-pressed',String(loop))}
 function togglePlay(){
  if(!clip||view.rest)return;
  if(view.edit?.onPlay){view.edit.onPlay();return}
  if(elapsed>=clip.duration)elapsed=0;
  setRunning(!running);
 }
 function setRunning(value){
  running=value&&!!clip;tick=null;
  icon(play,running?'pause':'play',running?t('Pause','Pausar'):t('Play','Reproducir'));
  request();
 }
 function rotate(x,y){
  if(view.probe)probe('');
  view.yaw+=x;view.pitch=clamp(view.pitch+y,-Math.PI/2,Math.PI/2);camera.value='orbit';request();
 }
 function pan(x,y){view.dx+=x;view.dy+=y;request()}
 function pick(x,y){
  if(!frame.owner||!view.edit||!lastScene)return null;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!(x>=0&&x<w&&y>=0&&y<h))return null;
  const id=frame.owner[Math.floor(y*canvas.height/h)*canvas.width+Math.floor(x*canvas.width/w)];
  return model.nodes[id-1]?.label||null;
 }
 function hit(e,touch,coordsOnly){
  const rect=canvas.getBoundingClientRect();
  const cx=(e.clientX-rect.left)/rect.width,cy=(e.clientY-rect.top)/rect.height;
  const x=cx*canvas.width,y=cy*canvas.height;
  if(coordsOnly)return {x,y};
  return {x,y,name:pick(cx*canvas.clientWidth,cy*canvas.clientHeight),handle:hitHandle(widget,x,y,touch)};
 }
 const pointers=cameraEvents(canvas,view,reset,rotate,pan,zoom,togglePlay,hit,request);
 let lastScene,drag=null,selection=0;
 const handles=[];
 for(const [axis,label,arrow] of [['height',t('Height','Altura'),'↕'],['width',t('Width','Anchura'),'↔']]){
  const knob=add(area,'button','sev-resize',arrow);
  knob.type='button';knob.hidden=true;knob.title=label;knob.dataset.resize=axis;
  knob.setAttribute('aria-label',label);
  handles.push({knob,axis});
  knob.onpointerdown=e=>{
   if(!lastScene||drag||!knob.direction||e.button!==0)return;
   e.preventDefault();e.stopPropagation();knob.setPointerCapture(e.pointerId);
   drag={axis,scene:lastScene,x:e.clientX,y:e.clientY,id:e.pointerId,amount:view[axis],...knob.direction};
  };
  knob.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   const {x,y,vx,vy,amount,scene,ratio}=drag;
   const delta=((e.clientX-x)*vx+(e.clientY-y)*vy)*scene.dpr/(vx*vx+vy*vy);
   // Undo perspective along this handle's projected line (ratio=1 for ortho).
   const divisor=1+(1+delta/amount)*(ratio-1);
   if(divisor<=0)return;
   const value=amount+delta/divisor*(e.shiftKey?.1:1);
   if(value>0)onResize?.(axis,+value.toPrecision(9),false);
  };
  knob.onpointerup=knob.onpointercancel=knob.onlostpointercapture=e=>{
   if(drag?.id!==e.pointerId)return;
   drag=null;onResize?.(axis,view[axis],true);request();
  };
  knob.onkeydown=e=>{
   const sign=({ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1})[e.key];
   if(!sign)return;
   e.preventDefault();e.stopPropagation();onResize?.(axis,view[axis]+sign*(e.shiftKey?.001:.01),true);
  };
 }
 function positionHandles(scene,w,h){
  const {width,height}=scaledBox(view);
  for(const {axis,knob} of handles){
   knob.hidden=!(view.handles&&view.hitbox&&onResize&&scene&&!view.probe&&!view.edit);if(knob.hidden)continue;
   const center=scene.project([0,axis==='height'?0:height/2,0]);
   let best=0,pos;
   for(const point of axis==='height'?[[0,height,0]]:
    [[width/2,height/2,0],[0,height/2,width/2]]){
    // Pixels per raw component unit. The projected endpoints already include scale.
    const p=scene.project(point),vx=(p.x-center.x)/view[axis],vy=(p.y-center.y)/view[axis];
    const span=vx*vx+vy*vy;
    if(span>best){best=span;pos=p;knob.direction={vx,vy,ratio:p.iw/center.iw}}
   }
   if(!pos||axis==='height'&&Math.abs(Math.cos(view.pitch))<1e-5){knob.hidden=true;continue}
   const {dpr}=scene;
   knob.style.left=clamp(pos.x/dpr,19,w/dpr-19)+'px';
   knob.style.top=clamp(pos.y/dpr,19,h/dpr-19)+'px';
   knob.style.borderColor=view.color;
  }
 }
 function probe(mode){
  view.points=[];view.probe=mode;canvas.style.cursor=mode?'crosshair':'';
  if(mode)setCamera(mode);
  request();
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!view.probe||!lastScene)return;
  e.preventDefault();e.stopImmediatePropagation();
  const rect=canvas.getBoundingClientRect();
  const xyz=lastScene.unproject((e.clientX-rect.left)*canvas.width/rect.width,(e.clientY-rect.top)*canvas.height/rect.height);
  xyz[({front:2,side:0,top:1})[view.probe]]=0;
  view.points.push(xyz.map(n=>view.snap?Math.round(n*16)/16:n));
  if(view.points.length===2){view.probe='';canvas.style.cursor=''}
  onScene?.('points',view.points);request();
 },true);
 const drawer=add(root,'div','sev-drawer');drawer.hidden=true;
 const drawerBar=add(drawer,'div','sev-bar'),title=add(drawerBar,'b','sev-spacer');
 button(drawerBar,'close',t('Close','Cerrar'),()=>openPanel('')).dataset.action='close-scene';
 const pages={scene:add(drawer,'div','sev-scroll'),parts:add(drawer,'div','sev-scroll'),warn:add(drawer,'div','sev-scroll')};
 const tabs={scene:sceneButton,parts:partsButton,warn};
 function openPanel(name){
  panel=panel===name?'':name;
  drawer.hidden=!panel;
  for(const id of Object.keys(pages)){
   pages[id].hidden=panel!==id;tabs[id].setAttribute('aria-expanded',String(id===panel));
  }
  if(panel){title.textContent=tabs[panel].title;drawer.querySelector('button').focus({preventScroll:true})}
  else canvas.focus({preventScroll:true});
 }
 root.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&panel){e.preventDefault();e.stopPropagation();openPanel('')}
 });
 const switches={};
 for(const [id,name] of [['grid',t('Floor grid','Cuadrícula del suelo')],['light',t('Light background','Fondo claro')],
  ['hitbox',t('Collision box','Caja de colisión')],['player',t('Player height · 1.8 m','Altura del jugador · 1,8 m')],
  ['skeleton',t('Bone pivots','Pivotes de los huesos')]]){
  switches[id]=check(pages.scene,name,view[id],value=>{view[id]=value;onScene?.(id,value);request()});
  switches[id].dataset.scene=id;
 }
 add(pages.scene,'p','',hint);
 add(pages.scene,'p','',t('Local preview. Lighting, transparency and the collision outline are estimates. Materials and controllers do not run here.',
  'Vista local. La iluminación, la transparencia y el contorno de colisión son aproximados. Aquí no se ejecutan materiales ni controladores.'));
 const filter=add(pages.parts,'input','sev-filter');
 filter.type='search';filter.placeholder=t('Find a bone','Buscar un hueso');filter.setAttribute('aria-label',filter.placeholder);
 const tree=add(pages.parts,'div','sev-tree');
 const parts=[];
 filter.oninput=()=>{for(const {node,label} of parts)label.hidden=!node.name.includes(key(filter.value).trim())};
 function partsList(){
  parts.length=0;tree.replaceChildren();filter.value='';partsButton.disabled=!model.nodes.length;
  for(const node of model.nodes){
   const input=check(tree,node.label,!node.hidden,checked=>{
    node.hidden=!checked;refreshParts();onScene?.('visibility');request();
   });
   const label=input.parentNode;
   label.style.paddingInlineStart=Math.min(node.depth,6)*11+'px';parts.push({node,label,input});
  }
  refreshParts();
 }
 function refreshParts(){
  for(const {node,input} of parts){
   node.blocked=!!(node.parent&&(node.parent.hidden||node.parent.blocked));
   input.disabled=node.blocked;
  }
 }

 const notes={
  texture:t('The texture could not be read. Showing solid faces.','No se pudo leer la textura. Se muestran caras lisas.'),
  unpainted:t('No texture selected. Showing solid faces.','No se eligió una textura. Se muestran caras lisas.'),
  downsample:t('The preview reduces textures over 2048 pixels. The source file is unchanged.','La vista reduce texturas de más de 2048 píxeles. El archivo original se conserva.'),
  bones:t('Preview limited to 1,536 bones.','La vista muestra hasta 1536 huesos.'),
  cubes:t('Preview limited to the first 4,096 cubes.','La vista muestra hasta los primeros 4096 cubos.'),
  keys:t('Preview limited to 16,384 keyframes.','La vista admite hasta 16 384 fotogramas clave.'),
  work:t('Too many overlapping faces. Some were skipped. Zoom out or hide parts.','Hay demasiadas caras superpuestas. Se omitieron algunas. Aleja la cámara u oculta partes.'),
  invalid:t('Some cubes or UV coordinates are invalid. The preview may be incomplete.','Hay cubos o coordenadas UV no válidos. La vista puede estar incompleta.'),
  hierarchy:t('Some bones have missing names, duplicate names or unresolved parents.','Hay huesos sin nombre, repetidos o sin un padre válido.'),
  unsupported:t('Only cubes and local bone hierarchies are supported.','Solo se admiten cubos y jerarquías de huesos locales.'),
  materials:t('Uses a single texture without material effects.','Se usa una sola textura sin efectos de materiales.'),
  expression:t('Unsupported Molang or channel values use the rest pose.','Las expresiones Molang o los canales no compatibles usan la pose de reposo.'),
  linear:t('Curved keyframes use linear interpolation here.','Aquí los fotogramas con curvas usan interpolación lineal.'),
  simulated:t('Movement, ticks and game variables are simulated at a walk of 4 blocks per second.','Se simulan el movimiento, los ticks y las variables del juego con una marcha de 4 bloques por segundo.'),
  events:t('This preview omits effects, blending, delays and world-space rotations.','La vista omite efectos, mezclas, retardos y rotaciones en el espacio del mundo.'),
  clock:t('The editor shows key times in seconds. The custom clock runs in Minecraft.','El editor muestra las claves en segundos. El reloj personalizado se aplica en Minecraft.'),
  missing:t('No animation tracks match the model’s bones.','Ningún canal de la animación coincide con los huesos del modelo.')
 };
 function report(){
  const ids=new Set([...model.issues,...textureIssues,...(clip?.issues||[])]);
  if(limited)ids.add('work');
  if(model.count&&!frame.texture&&!ids.has('texture'))ids.add('unpainted');
  if(clip?.tracks.size&&!model.nodes.some(n=>clip.tracks.has(n.name)))ids.add('missing');
  if(clip?.clock&&view.edit)ids.add('clock');
  const label=[...ids].join(',');
  if(lastNote===label)return;
  lastNote=label;warn.hidden=!label;pages.warn.replaceChildren();
  for(const id of ids)add(pages.warn,'p','',notes[id]);
  if(!label&&panel==='warn')openPanel('');
 }
 function request(){dirty=true;schedule()}
 function schedule(){
  if(!disposed&&visible&&!document.hidden&&!raf)raf=requestAnimationFrame(draw);
 }
 function suspend(){
  pointers.cancel();
  cancelAnimationFrame(raf);raf=0;tick=null;
  canvas.width=canvas.height=layer.width=layer.height=1;
  frame.image=frame.depth=frame.owner=widget=null;
 }
 function visibility(){
  if(!visible||document.hidden)suspend();
  else request();
 }
 const observer=new ResizeObserver(()=>{
  if(pointers.active()!=null)pointers.cancel();
  request();
 });
 observer.observe(area);
 const intersection=new IntersectionObserver(entries=>{
  visible=entries[entries.length-1].isIntersecting;
  visibility();
 });
 intersection.observe(root);
 document.addEventListener('visibilitychange',visibility);
 let nextFrame=0;
 function paint(context,scene,w,h,refs,transparent){
  if(refs)environment(context,scene,view,w,h,transparent);
  pose(model,view.rest?null:clip,elapsed,view.scale,changes,view.edit);
  limited=!renderModel(model,scene,view.scale,frame);
  const other=refs&&view.comparison;
  if(other?.model){
   const texture=frame.texture;frame.texture=null;
   try{
    const offset={project:([x,y,z])=>scene.project([x+scene.offset,y,z+scene.offsetZ])};
    if(!renderModel(other.model,offset,other.scale,frame,true))limited=true;
   }finally{frame.texture=texture}
  }
  const target=view.edit&&!transparent?model.nodes.find(n=>n.name===key(view.edit.bone)):null;
  if(target&&!running)highlight(frame,target);
  buffer.putImageData(frame.image,0,0);context.drawImage(layer,0,0);
  if(refs){
   if(other?.box)wire(context,scene,[scene.offset+other.bounds.min[0],0,scene.offsetZ+other.bounds.min[2]],other.box,'#b1deff','#b1deff1e');
   annotations(context,scene,view,model,w,h);
  }
  if(!transparent){
   widget=target&&!running&&view.edit.onDrag?gizmo(target,scene,view.scale,view.edit,Math.min(w,h)):null;
   paintGizmo(context,widget,pointers.active());
  }
 }
 function draw(now){
  raf=0;
  if(disposed||!visible||document.hidden||!root.isConnected)return;
  const cssW=area.clientWidth,cssH=area.clientHeight;
  if(!cssW||!cssH){suspend();return}
  if(!dirty&&now<nextFrame-1){schedule();return}
  dirty=false;
  if(running&&clip&&!view.rest){
   if(tick!=null)elapsed+=Math.min((now-tick)/1000,.2)*speed;
   tick=now;nextFrame=now+1000/30;
   if(elapsed>=clip.duration){
    if(loop)elapsed%=clip.duration;
    else{elapsed=clip.duration;setRunning(false)}
   }
  }
  if(clip){
   seek.value=elapsed;
   const stamp=elapsed.toFixed(2)+' s';
   timeLabel.textContent=stamp;seek.setAttribute('aria-valuetext',stamp+' / '+clip.duration.toFixed(2)+' s');
  }
  if(view.edit&&(notifiedTime!==elapsed||notifiedRunning!==running)){
   notifiedTime=elapsed;notifiedRunning=running;
   view.edit.onTime?.(elapsed,running);
   if(disposed)return;
  }
  // Bound memory per surface; extremely dense rigs trade pixel density for motion.
  const dpr=Math.min(devicePixelRatio||1,1.75,Math.sqrt((model.count>1000?220000:650000)/(cssW*cssH)));
  const w=Math.max(1,Math.round(cssW*dpr)),h=Math.max(1,Math.round(cssH*dpr));
  if(!frame.image||canvas.width!==w||canvas.height!==h){
   layer.width=canvas.width=w;layer.height=canvas.height=h;
   frame.image=ctx.createImageData(w,h);frame.depth=new Float32Array(w*h);
  }
  if(view.edit&&frame.owner?.length!==w*h)frame.owner=new Uint16Array(w*h);
  const bounds=measure(model,view.scale);
  limited=false;
  if(bounds){
   const scene=lastScene=drag?.scene||projectScene(bounds,view,w,h,dpr);
   paint(ctx,scene,w,h,true,false);
   positionHandles(scene,w,h);
   message.hidden=model.nodes.some(n=>n.visible&&n.cubes.length);
   if(!message.hidden)message.textContent=t('All parts hidden','Todas las partes están ocultas');
  }else{
   lastScene=widget=null;positionHandles(null,w,h);
   ctx.fillStyle='#1c1e24';ctx.fillRect(0,0,w,h);
   message.hidden=false;
   message.textContent=source?t('No cubes to preview','No hay cubos para mostrar'):t('Choose a model to preview it','Elige un modelo para verlo');
  }
  report();
  if(running&&(bounds||view.edit)&&!view.rest)schedule();
 }
 function update(data={}){
  if(disposed)return;
  if('geometry' in data&&data.geometry!==source){
   pointers.cancel();frame.owner=widget=null;
   const next=prepare(data.geometry);
   if(source?.description?.identifier===data.geometry?.description?.identifier&&
      next.nodes.length===model.nodes.length&&next.nodes.every((n,i)=>n.name===model.nodes[i].name)){
    next.nodes.forEach((n,i)=>{n.hidden=model.nodes[i].hidden});
   }
   source=data.geometry;model=next;partsList();
  }
  if('texture' in data){textureIssues.clear();frame.texture=pixels(data.texture,textureIssues)}
  for(const k of ['color','opacity','handles','ruler','blocks','opening','bone','snap','units'])
   if(k in data)view[k]=data[k];
  for(const k of Object.keys(switches))if(k in data)switches[k].checked=view[k]=!!data[k];
  if('scale' in data)view.scale=positive(data.scale);
  if('width' in data)view.width=positive(data.width,.6);
  if('height' in data)view.height=positive(data.height,1.8);
  if('rest' in data&&!!data.rest!==view.rest){view.rest=!!data.rest;tick=null}
  if('edit' in data){
   const previous=view.edit,next=data.edit;
   if(previous&&(!next||next.bone!==previous.bone||next.channel!==previous.channel)){
    widget=null;pointers.cancel();
   }
   if(!previous&&next){probe('');notifiedTime=notifiedRunning=null;setRunning(false)}
   view.edit=next&&{...next};
   if(!next)frame.owner=changes=null;
  }
  if('override' in data)changes=overrides(data.override);
  if('animation' in data&&(data.animation!==motion||data.refresh)){
   motion=data.animation;clip=animation(motion,view.edit?1:4);
   if(clip)seek.max=clip.duration;
   if(!view.edit){
    elapsed=0;
    if(clip)setLoop(clip.loop);
    setRunning(!!clip&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
   }else if(!clip){elapsed=0;setRunning(false)}
   else elapsed=Math.min(elapsed,clip.duration);
  }
  timeline.hidden=view.rest||!clip||!!view.edit;
  if(view.edit&&clip&&Number.isFinite(data.duration)&&data.duration>0){
   seek.max=clip.duration=data.duration;elapsed=Math.min(elapsed,clip.duration);
  }
  if(Number.isFinite(data.time)&&clip&&data.time!==elapsed){elapsed=clamp(data.time,0,clip.duration);tick=null}
  if(Number.isFinite(data.speed)&&data.speed>0){speed=data.speed;rate.value=String(speed)}
  if('loop' in data)setLoop(!!data.loop);
  if('running' in data&&!!data.running!==running)setRunning(!!data.running);
  if(data.restart&&clip){elapsed=0;setRunning(true)}
  request();
 }
 function dispose(){
  if(disposed)return;
  disposed=true;selection++;view.comparison=lastScene=drag=null;pointers.dispose();observer.disconnect();intersection.disconnect();
  document.removeEventListener('visibilitychange',visibility);
  suspend();root.remove();tree.replaceChildren();parts.length=0;
  frame.texture=model=source=clip=motion=view.edit=changes=null;
 }
 request();
 function compare(data){
  view.comparison=null;
  if(data){
   const {geometry,box,scale=1}=data,other=geometry&&prepare(geometry);
   const bounds=box?{min:[-box[0]/2,0,-box[2]/2],max:[box[0]/2,box[1],box[2]/2],width:box[0]}:measure(other,scale);
   if(bounds&&Number.isFinite(scale)&&scale>0)view.comparison={model:other,bounds,scale,box};
  }
  request();return view.comparison?.bounds;
 }
 function snapshot(refs){
  if(!lastScene||!frame.image||disposed)return null;
  const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;
  paint(out.getContext('2d'),lastScene,out.width,out.height,refs,true);
  return new Promise(resolve=>out.toBlob(blob=>{out.width=out.height=1;resolve(blob)},'image/png'));
 }
 return {update,bounds:()=>measure(model,view.scale),dispose,compare,snapshot,probe,pick,
  playback:()=>({time:elapsed,running,speed,loop,duration:clip?.duration||0}),
  center:()=>setCamera(camera.value),camera:setCamera,scene:k=>view[k],
  bones:()=>model.nodes.map(n=>n.label),
  read:(current=false,visibleOnly=false,index=-1,scale=view.scale)=>posedBounds(model,current?clip:null,elapsed,scale,visibleOnly,index),
  sample:(visibleOnly=false,index=-1)=>{
   const token=++selection;
   return sample(model,clip,view.scale,visibleOnly,index,()=>token!==selection||disposed);
  },
  cancel:()=>{selection++}
 };
}
globalThis.SuperiorEntityView={mount,uvFaces,footprint,clearance,scaledBox,evaluate};
if(typeof module!=='undefined'&&module.exports)module.exports={prepare,measure,posedBounds,footprint,clearance,scaledBox,sample,pose,point,animation,uvFaces,renderModel,projectScene,evaluate,overrides,gizmo,hitHandle,ringAngle,dragValue};
})();
