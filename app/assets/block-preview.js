// Superior Bridge · IMe and hirxs · GPL-3.0
// The bundled model viewer takes glTF, while Bedrock supplies bones, cubes
// and individual UV rectangles. Project those directly, without conversion,
// remote assets or a persistent WebGL context in the workshop.
(() => {
'use strict';
const rad=Math.PI/180;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const vector=(v,n=3)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
const box={origin:[-8,0,-8],size:[16,16,16]};
const faces={
 north:[3,2,0,1],south:[6,7,5,4],west:[2,6,4,0],east:[7,3,1,5],up:[2,3,7,6],down:[4,5,1,0]
};
function rotate([x,y,z],[a,b,c]){
 const sx=Math.sin(a),cx=Math.cos(a),sy=Math.sin(b),cy=Math.cos(b),sz=Math.sin(c),cz=Math.cos(c);
 [y,z]=[y*cx-z*sx,y*sx+z*cx];
 [x,z]=[x*cy+z*sy,-x*sy+z*cy];
 return [x*cz-y*sz,x*sz+y*cz,z];
}
function corners(cube,parents=[]){
 const {origin,size}=cube;
 if(!vector(origin)||!vector(size))return [];
 const inflate=Number.isFinite(cube.inflate)?cube.inflate:0;
 const layers=[cube,...parents].filter(b=>vector(b.rotation)&&vector(b.pivot));
 return Array.from({length:8},(_,k)=>{
  let p=origin.map((x,i)=>x+((k>>i)&1?size[i]+inflate:-inflate));
  for(const {rotation,pivot} of layers){
   p=rotate(p.map((x,i)=>x-pivot[i]),rotation.map(n=>n*rad)).map((x,i)=>x+pivot[i]);
  }
  return p;
 });
}
function uvRect(cube,key,desc){
 const uv=cube.uv,[x,y,z]=cube.size,w=Number(desc?.texture_width)||16,h=Number(desc?.texture_height)||16;
 let coords;
 if(vector(uv,2)){
  const [u,v]=uv;
  coords={
   west:[u,v+z,z,y],north:[u+z,v+z,x,y],east:[u+z+x,v+z,z,y],south:[u+2*z+x,v+z,x,y],
   up:[u+z,v,x,z],down:[u+z+x,v,x,z]
  }[key];
 }else if(vector(uv?.[key]?.uv,2)){
  const dim=key==='up'||key==='down'?[x,z]:[key==='west'||key==='east'?z:x,y];
  coords=[...uv[key].uv,...(vector(uv[key].uv_size,2)?uv[key].uv_size:dim)];
 }
 return coords?coords.map((n,i)=>n/(i%2?h:w)):[0,0,1,1];
}
function mesh(model){
 const bones=Array.isArray(model?.bones)?model.bones.slice(0,512):[];
 const byName=new Map(bones.filter(b=>b?.name).map(b=>[b.name,b]));
 const rows=[];
 for(const bone of bones){
  if(!Array.isArray(bone?.cubes))continue;
  const chain=[];
  for(let b=bone;b&&!chain.includes(b)&&chain.length<32;b=byName.get(b.parent))chain.push(b);
  for(const cube of bone.cubes.slice(0,256)){
   if(!cube||!vector(cube.origin)||!vector(cube.size))continue;
   const p=corners(cube,chain);
   for(const [dir,indices] of Object.entries(faces)){
    if(cube.uv&&!Array.isArray(cube.uv)&&!cube.uv[dir])continue;
    const slot=cube.uv?.[dir]?.material_instance;
    rows.push({dir,key:typeof slot==='string'&&slot?slot:dir,points:indices.map(i=>p[i]),uv:uvRect(cube,dir,model.description)});
   }
   if(rows.length>=1536)return rows;
  }
 }
 return rows;
}
const full=mesh({bones:[{cubes:[box]}]});
function contains(poly,x,y){
 let inside=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
const B=BedrockBasics.block;
const slab=mesh(B.slabGeometry({id:'sb:preview',visual:{slab:true}})['minecraft:geometry'][0]);
function state(o,choices={}){
 const v=o.visual||{},ways=B.orientation(v);
 let turn=ways&&v.rotateModel!==false,light=o.light,rotation=v.rotation||0,texture='',lift=v.lift||0;
 const overrides={};
 const matches=p=>String(choices[p.state])===p.value;
 const cardinal=-90*Math.max(0,B.directions.slice(0,4).indexOf(choices['minecraft:cardinal_direction']));
 if(turn&&ways===4&&!v.visualOnly)rotation+=cardinal;
 for(const p of v.permutations||[])if(p.terms?p.terms.every(matches):matches(p)){
  light=p.light??light;
  rotation=p.rotation??rotation;
  lift=p.lift??lift;
  if(p.faces){
   overrides.faces=p.faces;
   overrides.render_method=p.render_method||'opaque';
   texture=p.texture;
  }else if(p.texture)texture=p.texture;
  if(p.geometry){
   // A replacement geometry does not inherit a root-only visual link.
   overrides.geometry=p.geometry;
   turn=false;
  }
 }
 const result={light,rotation,texture,...overrides};
 if(lift)result.lift=lift;
 if(turn&&ways===4&&v.visualOnly){
  result.boxRotation=rotation;
  result.rotation+=cardinal;
 }
 if(turn&&ways===16){
  // A north-facing model points south at state 0. Positive state steps
  // move clockwise. The player offset was already applied by placement.
  const value=Number(choices['minecraft:sixteen_way_rotation']??0);
  result.boxRotation=rotation;
  if(Number.isInteger(value)&&value>=0&&value<16)result.rotation+=180-22.5*value;
 }
 if((v.slab||v.raiseTop)&&choices['minecraft:vertical_half']==='top')result.lift=8;
 return result;
}
function boxCorners(v,key,variant){
 const data=v.slab?B.slabBox():v[key];
 if(data===false)return [];
 const rotation=(variant.boxRotation??variant.rotation)*rad;
 return corners(data&&data!==true?data:box).map(([x,y,z])=>rotate([x,y+(variant.lift||0),z],[0,rotation,0]));
}
function open({canvas,o,select,assets,notice}){
 const ctx=canvas.getContext('2d'),points=new Map(),images=new Map();
 let yaw=-.63,pitch=.47,scale=1,bg=false,lighting=1,collision=false,selection=false,chosen='*',choices={};
 let destroyed=false,frame=0,hits=[],moved=false,art,artCanvas,model,geometry=full;
 const request=()=>{if(!frame&&!destroyed)frame=requestAnimationFrame(draw)};
 function image(id){
  if(!assets.textures.has(id))return;
  if(!images.has(id)){
   images.set(id,null);
   assets.load(id).then(bitmap=>{
    if(destroyed||!images.has(id)){bitmap?.close();return}
    images.set(id,bitmap);request();
   }).catch(()=>{});
  }
  return images.get(id);
 }
 const zoom=n=>{scale=clamp(n,.35,5);request()};
 const reset=()=>{yaw=-.63;pitch=.47;zoom(1)};
 const spin=(x,y)=>{yaw+=x;pitch=clamp(pitch+y,-1.56,1.56);request()};
 const span=()=>{const [a,b]=points.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0};
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  moved=points.size>1;
 };
 canvas.onpointermove=e=>{
  const prev=points.get(e.pointerId);if(!prev)return;
  const dx=e.clientX-prev.x,dy=e.clientY-prev.y,d=span();
  if(!moved&&Math.hypot(dx,dy)<4)return;
  moved=true;points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(points.size===1)spin(dx/95,dy/95);
  else if(d>0)zoom(scale*span()/d);
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>points.delete(e.pointerId);
 canvas.onpointerup=e=>{
  if(!points.delete(e.pointerId)||moved)return;
  const rect=canvas.getBoundingClientRect();
  const hit=hits.findLast(h=>contains(h.p,e.clientX-rect.left,e.clientY-rect.top));
  if(hit)select(hit.key);
 };
 canvas.onwheel=e=>{e.preventDefault();zoom(scale*Math.exp(-e.deltaY*.0015))};
 canvas.onkeydown=e=>{
  const fn={ArrowLeft:()=>spin(-.18,0),ArrowRight:()=>spin(.18,0),ArrowUp:()=>spin(0,-.15),
   ArrowDown:()=>spin(0,.15),Home:reset,'0':reset,'+':()=>zoom(scale*1.2),'=':()=>zoom(scale*1.2),'-':()=>zoom(scale/1.2)};
  if(Object.hasOwn(fn,e.key)){e.preventDefault();e.stopPropagation();fn[e.key]()}
 };
 function draw(){
  frame=0;
  if(destroyed||!canvas.isConnected)return;
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false;
  ctx.fillStyle=bg?'#e5e5e5':'#202125';ctx.fillRect(0,0,w,h);
  ctx.fillStyle=bg?'#c1c1c1':'#414246';
  for(let x=w/2%20;x<w;x+=20)for(let y=h/2%20;y<h;y+=20)ctx.fillRect(x,y,1.5,1.5);
  const v=o.visual||{},variant=state(o,choices),method=variant.render_method||v.render_method||'opaque';
  const transparent=method==='blend'||method==='alpha_test';
  if(o.art!==art){art=o.art;artCanvas=art?MobileArt.canvasFor(art):null}
  const id=variant.geometry||v.geometry,custom=v.slab||id&&id!==B.full;
  const next=v.slab?slab:custom?assets.geometry.get(id):null;
  if(next!==model){model=next;geometry=next===slab?slab:next?mesh(next):full}
  const missing=custom&&(!next||!geometry.length);
  const unit=Math.min(w,h)*scale/34;
  function project([x,y,z],world=false){
   const [a,b,c]=rotate([x,y-8+(world?0:variant.lift||0),z],[0,yaw+(world?0:variant.rotation*rad),0]);
   return [w*.5+a*unit,h*.5-(b*Math.cos(pitch)-c*Math.sin(pitch))*unit,b*Math.sin(pitch)+c*Math.cos(pitch)];
  }
  function path(p){
   ctx.beginPath();ctx.moveTo(...p[0].slice(0,2));
   for(const [x,y] of p.slice(1))ctx.lineTo(x,y);
   ctx.closePath();
  }
  hits=[];
  for(const f of missing?[]:geometry){
   const p=f.points.map(point=>project(point)),[a,b,,d]=p;
   const det=(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]);
   if(!Number.isFinite(det)||Math.abs(det)<.01||det<0&&!transparent)continue;
   hits.push({...f,p,z:p.reduce((n,q)=>n+q[2],0)/4});
  }
  hits.sort((a,b)=>a.z-b.z);
  let swatches=false;
  const needed=new Set();
  for(const {dir,key,p,uv} of hits){
   const slots=variant.faces||(variant.texture?null:v.faces);
   const row=slots?.[key]||slots?.['*']||{};
   const id=row.texture||variant.texture||v.texture||o.texture;
   const base=!variant.texture&&(!row.texture||key==='*')&&o.art;
   if(!base)needed.add(id);
   const bitmap=base?artCanvas:image(id),color=BedrockBasics.block.textures.find(t=>t.id===id)?.color||'#8b94a1';
   const shade=row.face_dimming===false?1:dir==='up'?1:dir==='down'?.5:['west','east'].includes(dir)?.68:.85;
   const ao=Number(row.ambient_occlusion??1);
   const brightness=clamp((shade*lighting+variant.light/42)*(1-Math.min(ao,10)*.035),.1,1.4);
   const [a,b,,d]=p;
   ctx.save();
   if(bitmap){
    let [u,v0,du,dv]=uv;
    if(du&&dv){
     ctx.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);
     if(du<0){ctx.translate(1,0);ctx.scale(-1,1);u+=du;du=-du}
     if(dv<0){ctx.translate(0,1);ctx.scale(1,-1);v0+=dv;dv=-dv}
     if(!custom&&dir==='down'&&SuperiorBedrock.blockRules(o.format_version||BedrockBasics.block.legacy).fullBlockRotation){
      ctx.translate(1,1);ctx.scale(-1,-1);
     }
     ctx.filter='brightness('+brightness+')';
     ctx.drawImage(bitmap,u*bitmap.width,v0*bitmap.height,du*bitmap.width,dv*bitmap.height,0,0,1,1);
    }
   }else{
    swatches=true;path(p);
    ctx.fillStyle=color;ctx.filter='brightness('+brightness+')';ctx.fill();
   }
   ctx.restore();
   if(key===chosen){
    path(p);ctx.lineWidth=2.5;ctx.strokeStyle='#ff4054';ctx.stroke();
   }
  }
  for(const [id,bitmap] of images)if(!needed.has(id)&&bitmap){bitmap.close();images.delete(id)}
  for(const [active,key,color] of [[collision,'collision','#f79b23'],[selection,'selection','#19bdec']]){
   if(!active)continue;
   const p=boxCorners(v,key,variant).map(point=>project(point,true));
   if(!p.length)continue;
   ctx.lineWidth=1.7;ctx.strokeStyle=color;
   ctx.setLineDash(color==='#19bdec'?[5,4]:[]);
   for(const ids of Object.values(faces)){path(ids.map(i=>p[i]));ctx.stroke()}
   ctx.setLineDash([]);
  }
  // A fixed top-down compass stays legible even at a grazing camera angle.
  if(B.orientation(v)&&v.rotateModel!==false){
   ctx.save();ctx.translate(w-30,30);
   ctx.fillStyle='#16171de6';ctx.beginPath();ctx.arc(0,0,24,0,Math.PI*2);ctx.fill();
   ctx.lineWidth=1.5;ctx.strokeStyle='#b2b3ba';ctx.beginPath();ctx.moveTo(0,-24);ctx.lineTo(0,-19);ctx.stroke();
   ctx.rotate(-variant.rotation*rad);
   path([[0,-17],[9,0],[3,-2],[3,13],[-3,13],[-3,-2],[-9,0]]);
   ctx.fillStyle='#ff4455';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke();
   ctx.restore();
  }
  notice(!!missing,swatches,!!model&&geometry.length>=1536,variant);
 }
 const resize=new ResizeObserver(request);resize.observe(canvas);request();
 return {
  request,reset,zoom:factor=>zoom(scale*factor),background:()=>{bg=!bg;request();return bg},
  lighting:value=>{lighting=value;request()},boxes:(a,b)=>{collision=a;selection=b;request()},
  choose:key=>{chosen=key;request()},state:data=>{choices=data;request()},
  destroy(){
   destroyed=true;resize.disconnect();cancelAnimationFrame(frame);points.clear();
   for(const bitmap of images.values())bitmap?.close();
   images.clear();canvas.width=canvas.height=1;artCanvas=model=null;geometry=hits=[];
   for(const event of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','wheel','keydown'])canvas['on'+event]=null;
  }
 };
}
globalThis.BlockPreview={open,state,mesh,boxCorners};
})();
