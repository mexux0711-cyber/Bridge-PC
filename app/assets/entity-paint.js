// Superior Bridge · IMe and Hirxs · GPL-3.0
// Arbitrary-size entity textures use the workshop canvas without changing 16 px block art.
// The launcher starts the viewer and project index concurrently.
import './entity-resources.js';
const A=SuperiorEntityResources;
export function surface(source=null,material=null){
 const canvas=document.createElement('canvas');
 canvas.width=source?.width||(material?16:A.textureSize);canvas.height=source?.height||canvas.width;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(source)ctx.drawImage(source,0,0);
 else if(material){
  ctx.fillStyle=material.color;ctx.fillRect(0,0,16,16);
  ctx.strokeStyle='#ffffff55';ctx.strokeRect(.5,.5,14,14);ctx.fillStyle='#161725';ctx.fillRect(15,15,1,1);
 }else A.paint(ctx);
 return canvas;
}
export const bytes=async canvas=>{
 const blob=await new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('PNG')),'image/png'));
 return new Uint8Array(await blob.arrayBuffer());
};
export function fill(pixels,width,x,y,color){
 const from=pixels[y*width+x];
 if(from===color)return;
 const queue=new Uint32Array(pixels.length);
 let start=0,end=0;
 function put(i){if(pixels[i]===from){pixels[i]=color;queue[end++]=i}}
 put(y*width+x);
 while(start<end){
  const i=queue[start++];
  if(i%width>0)put(i-1);if(i%width<width-1)put(i+1);
  if(i>=width)put(i-width);if(i+width<pixels.length)put(i+width);
 }
}
export function editor(parent,canvas,geometry,{el,button,t,preview,finish}){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d',{willReadFrequently:true});
 const bar=el(parent,'div','','ed-tools'),ink=el(bar,'input');ink.type='color';ink.value='#ff5566';
 ink.setAttribute('aria-label',t('Color','Color'));
 const tools=[['brush','Brush','Pincel'],['erase','Erase','Borrar'],['fill','Fill','Rellenar'],['pick','Picker','Cuentagotas']];
 let tool='brush',zoom=1,grid=true,uv=true,start,last,pointer;
 const buttons=tools.map(([k,en,es])=>button(bar,t(en,es),()=>choose(k)));
 function choose(k){tool=k;buttons.forEach((b,i)=>b.setAttribute('aria-pressed',tools[i][0]===k))}
 choose(tool);
 const scroller=el(parent,'div','','ed-pixels'),stage=el(scroller,'div','','ed-sheet');
 const overlay=el(stage,'canvas');overlay.className='ed-overlay';
 stage.prepend(canvas);canvas.className='ed-canvas';
 const opts=el(parent,'div','','ed-tools');
 const past=[],future=[];
 const undo=button(opts,t('Undo stroke','Deshacer trazo'),()=>move(past,future));
 const redo=button(opts,t('Redo stroke','Rehacer trazo'),()=>move(future,past));
 function refresh(){
  undo.disabled=!past.length;redo.disabled=!future.length;preview();
 }
 function snapshot(){return ctx.getImageData(0,0,w,h)}
 function move(a,b){
  if(!a.length)return;
  b.push(snapshot());ctx.putImageData(a.pop(),0,0);refresh();finish();
 }
 const g=button(opts,t('Grid','Cuadrícula'),()=>{grid=!grid;draw()});
 const u=button(opts,'UV',()=>{uv=!uv;draw()});
 const z=el(opts,'input');z.type='range';z.min=1;z.max=12;z.step=.5;z.value=1;
 z.setAttribute('aria-label',t('Zoom','Ampliación'));
 z.oninput=()=>{zoom=+z.value;draw()};
 function draw(){
  u.setAttribute('aria-pressed',uv);g.setAttribute('aria-pressed',grid);
  const wide=Math.max(120,scroller.clientWidth-8),s=Math.min(wide/w,380/h)*zoom;
  stage.style.width=w*s+'px';stage.style.height=h*s+'px';
  const scale=Math.min(s*1.5,2048/w,2048/h);
  overlay.width=Math.round(w*scale);overlay.height=Math.round(h*scale);
  const d=overlay.getContext('2d');
  d.scale(overlay.width/w,overlay.height/h);
  d.lineWidth=1/scale;
  if(grid&&s>=4){
   d.strokeStyle='#17202d66';d.beginPath();
   for(let i=1;i<w;i++){d.moveTo(i,0);d.lineTo(i,h)}
   for(let i=1;i<h;i++){d.moveTo(0,i);d.lineTo(w,i)}
   d.stroke();
  }
  if(uv&&geometry){
   const desc=geometry.description;d.strokeStyle='#8cecff';d.lineWidth=1.5/scale;
   const x=w/(desc.texture_width||w),y=h/(desc.texture_height||h);
   for(const r of SuperiorEntityView.uvFaces(geometry))d.strokeRect(r.x*x,r.y*y,r.width*x,r.height*y);
  }
 }
 function mark(e){
  const r=canvas.getBoundingClientRect();
  const x=Math.min(w-1,Math.max(0,Math.floor((e.clientX-r.left)*w/r.width)));
  const y=Math.min(h-1,Math.max(0,Math.floor((e.clientY-r.top)*h/r.height)));
  if(tool==='pick'){
   ink.value='#'+Array.from(ctx.getImageData(x,y,1,1).data.slice(0,3),n=>n.toString(16).padStart(2,'0')).join('');
   return;
  }
  if(tool==='fill'){
   const data=snapshot(),color=Uint8Array.from([...ink.value.slice(1).match(/../g).map(k=>parseInt(k,16)),255]);
   fill(new Uint32Array(data.data.buffer),w,x,y,new Uint32Array(color.buffer)[0]);
   ctx.putImageData(data,0,0);
  }else{
   ctx.fillStyle=ink.value;
   const [a,b]=last||[x,y],n=Math.max(1,Math.abs(a-x),Math.abs(b-y));
   for(let i=1;i<=n;i++){
    const X=Math.round(a+(x-a)*i/n),Y=Math.round(b+(y-b)*i/n);
    if(tool==='erase')ctx.clearRect(X,Y,1,1);else ctx.fillRect(X,Y,1,1);
   }
   last=[x,y];
  }
  preview();
 }
 canvas.onpointerdown=e=>{
  if(pointer!=null||e.button!==0)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;
  last=null;start=tool==='pick'?null:snapshot();mark(e);
 };
 canvas.onpointermove=e=>{if(e.pointerId===pointer&&['brush','erase'].includes(tool))mark(e)};
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
  if(pointer!==e.pointerId)return;
  pointer=null;
  if(!start)return;
  if(e.type==='pointercancel')ctx.putImageData(start,0,0);
  else{
   past.push(start);if(past.length>Math.max(1,Math.min(40,Math.floor(12*1024*1024/(4*w*h)))))past.shift();
   future.length=0;finish();
  }
  start=null;refresh();
 };
 const observer=new ResizeObserver(draw);observer.observe(scroller);draw();refresh();
 return ()=>{observer.disconnect();canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=null;past.length=future.length=0};
}
MobileArt.entity={editor,surface,bytes};
