// Superior Bridge · IMe and Hirxs · GPL-3.0
import {channels,track,tag,frameCursor,frameFor,shiftFrame,same,number} from './animation-keys.js';

// Window the key buttons in both dimensions. The ruler and play head are
// independent of playback so repainting a pose never rebuilds the tracks.
export function timeline(host,ctx){
 const {el,t,btn,field,toggle,select,seek,choose,move,channelName,command,state,resize}=ctx;
 const handle=el(host,'div','','ak-grip');resize(handle,'height');
 const bar=el(host,'div','','ak-bar');
 const play=btn(bar,'▶','play',()=>command('play'),t('Play','Reproducir'));
 btn(bar,'↤','restart',()=>command('restart'),t('Restart','Reiniciar'));
 btn(bar,'‹◆','prev',()=>jump(-1),t('Previous key','Clave anterior'));
 btn(bar,'◆›','next',()=>jump(1),t('Next key','Clave siguiente'));
 const input=field(bar,'time','s',value=>seek(number(value)),true);
 input.inputMode='decimal';
 const duration=el(bar,'span','','ak-end');
 const loop=toggle(bar,t('Loop','Bucle'),'loop',value=>command('loop',value));
 const speed=select(bar,'speed',t('Preview speed','Velocidad de vista'),[.25,.5,1,1.5,2].map(x=>[x,x+'×']),v=>command('speed',Number(v)));
 const multi=toggle(bar,t('Select multiple','Selección múltiple'),'multi',()=>{});
 btn(bar,'−','zoom-out',()=>zoom(.65),t('Zoom out','Alejar'));
 btn(bar,'+','zoom-in',()=>zoom(1.5),t('Zoom in','Acercar'));
 const frames=frameCursor();
 const fps=select(bar,'grid',t('Frame grid','Cuadrícula de fotogramas'),[[0,t('Free','Libre')],...[12,20,24,25,30,48,60].map(x=>[x,x+' fps'])],v=>{frames.reset();state.fps=Number(v);draw()});
 btn(bar,'−1f','frame-back',()=>step(-1),t('Previous frame','Fotograma anterior'));
 btn(bar,'+1f','frame-next',()=>step(1),t('Next frame','Fotograma siguiente'));
 for(const [id,label] of [['copy',t('Copy','Copiar')],['paste',t('Paste','Pegar')],['duplicate',t('Duplicate','Duplicar')],['delete',t('Delete','Eliminar')],['pose',t('Copy pose','Copiar pose')],['close-loop',t('First pose → end','Pose inicial → final')]])
  btn(bar,label,id,()=>command(id));
 const scroll=el(host,'div','','ak-scroll'),board=el(scroll,'div','','ak-board');
 const rows=el(board,'div'),ruler=el(board,'div','','ak-ruler'),cursor=el(board,'div','','ak-cursor');
 const W=120,H=30;
 let tracks=[],px=100,raf=0,drag,markers=new Map(),pointer=null;
 function position(e){return Math.max(0,Math.min(state.length,(e.clientX-board.getBoundingClientRect().left-W)/px))}
 const snap=n=>state.fps?Math.round(n*state.fps)/state.fps:n;
 function step(d){
  if(!seek(frames.step(state.time,d,state.fps||20,state.length),true,true))frames.reset();
 }
 function jump(d){
  let best=d===1?Infinity:-Infinity;
  for(const row of tracks)if(row.bone===state.bone)for(const k of row.keys){
   if(!same(k.time,state.time)&&(k.time-state.time)*d>0&&(k.time-best)*d<0)best=k.time;
  }
  if(Number.isFinite(best))seek(best);
 }
 function zoom(factor){
  const anchor=state.time*px-scroll.scrollLeft;
  state.zoom=Math.max(1,Math.min(256,state.zoom*factor));
  draw();ctx.showNearby();scroll.scrollLeft=state.time*px-Math.max(0,Math.min(anchor,scroll.clientWidth-W-25));
 }
 function positionCursor(follow=false){
  if(input.getRootNode().activeElement!==input)input.value=String(state.running?+state.time.toFixed(7):state.time);
  cursor.style.left=W+state.time*px+'px';
  play.textContent=state.running?'Ⅱ':'▶';
  play.title=state.running?t('Pause','Pausar'):t('Play','Reproducir');play.setAttribute('aria-label',play.title);
  if(follow){
   const left=state.time*px-scroll.scrollLeft;
   if(left<0||left>scroll.clientWidth-W-10)scroll.scrollLeft=Math.max(0,state.time*px-(scroll.clientWidth-W)*.36);
  }
 }
 function highlight(){
  for(const [id,node] of markers)node.setAttribute('aria-pressed',String(state.selected.has(id)));
 }
 function draw(){
  if(drag||!host.isConnected)return;
  px=Math.min(8e6/state.length,Math.max(55,scroll.clientWidth-W-18)/state.length*state.zoom);
  const width=Math.ceil(px*state.length);
  board.style.width=(W+width+16)+'px';board.style.height=H*(tracks.length+1)+'px';
  const left=scroll.scrollLeft/px,right=left+scroll.clientWidth/px;
  const stepBase=10**Math.floor(Math.log10(55/px));
  const major=stepBase*[1,2,5,10].find(x=>x*stepBase*px>=55-1e-8);
  let gap=state.fps?1/state.fps:major/5;
  if(gap*px<6)gap*=Math.ceil(6/(gap*px));
  board.style.setProperty('--ak-grid',gap*px+'px');
  ruler.replaceChildren();
  el(ruler,'b',t('Seconds','Segundos'),'ak-label');
  for(let i=Math.floor(left/major);i<=Math.ceil(right/major)&&i*major<=state.length;i++){
   const stamp=el(ruler,'span',String(+(i*major).toPrecision(14)));stamp.style.left=(W+i*major*px)+'px';
  }
  rows.replaceChildren();markers.clear();
  const start=Math.max(0,Math.floor(scroll.scrollTop/H)-2),end=Math.min(tracks.length,start+Math.ceil(scroll.clientHeight/H)+5);
  for(let j=start;j<end;j++){
   const {bone,channel,keys,locked}=tracks[j],row=el(rows,'div','','ak-track');
   row.style.top=(j+1)*H+'px';
   const title=(state.all?bone+' · ':'')+channelName(channel);
   const label=btn(row,(locked?'! ':'')+title,'track',()=>choose(bone,channel),title);
   label.className='ak-label';
   label.setAttribute('aria-pressed',String(bone===state.bone&&channel===state.channel));
   let lo=0,hi=keys.length;
   while(lo<hi){const mid=(lo+hi)>>1;if(keys[mid].time<left-14/px)lo=mid+1;else hi=mid}
   for(let i=lo;i<keys.length&&keys[i].time<=right+14/px;i++){
    const {time}=keys[i],point={bone,channel,time},id=tag(point);
    const marker=btn(row,'◆','key',e=>{if(e.detail===0)choose(bone,channel,point,multi.checked||e.shiftKey)},bone+' · '+channelName(channel)+' · '+keys[i].label+' s');
    marker.className='ak-key';marker.style.left=(W+time*px)+'px';marker.dataset.time=time;
    markers.set(id,marker);
    marker.onpointerdown=e=>{
     if(e.button!==0||drag||pointer!==null)return;
     e.stopPropagation();marker.setPointerCapture(e.pointerId);
     point.frame=frames.phase(time,state.fps)??frameFor(track(state.clip,bone,channel),time);
     drag={point,id,marker,x:e.clientX,dx:0,pid:e.pointerId,multi:multi.checked||e.ctrlKey||e.metaKey||e.shiftKey};
    };
    marker.onpointermove=e=>{
     if(!drag||drag.pid!==e.pointerId)return;
     const dx=e.clientX-drag.x;
     // Snap the displacement, not the imported key's absolute time.
     const delta=Math.abs(dx)<4?0:dx/px;
     drag.frames=state.fps?Math.round(delta*state.fps):undefined;
     drag.target=state.fps?shiftFrame(point,drag.frames,state.fps).time:time+delta;
     if(drag.target<0){drag.target=0;drag.frames=undefined}
     drag.dx=drag.target-time;
     for(const [key,node] of markers)if(key===id||state.selected.has(id)&&state.selected.has(key))
      node.style.transform='translateX('+(drag.dx*px)+'px)';
    };
    marker.onpointerup=e=>{
     if(!drag||e.pointerId!==drag.pid)return;
     const {dx,target,frames,multi:extend}=drag;drag=null;
     if(dx)move(point,target,frames);else choose(bone,channel,point,extend);
     draw();
    };
    marker.onlostpointercapture=marker.onpointercancel=cancel;
   }
  }
  highlight();positionCursor();
 }
 function cancel(){
  const active=!!drag||pointer!==null;
  if(drag){drag=null;draw()}
  pointer=null;return active;
 }
 const stop=new AbortController();
 window.addEventListener('blur',cancel,{signal:stop.signal});
 host.ownerDocument.addEventListener('pointerdown',e=>{
  if(drag&&e.pointerId!==drag.pid||pointer!==null&&pointer!==e.pointerId)cancel();
 },{signal:stop.signal,capture:true});
 ruler.onpointerdown=e=>{
  if(e.button!==0||pointer!==null||e.target.tagName==='B')return;
  ruler.setPointerCapture(e.pointerId);pointer=e.pointerId;seek(snap(position(e)),false);
 };
 ruler.onpointermove=e=>{if(pointer===e.pointerId)seek(snap(position(e)),false)};
 ruler.onpointercancel=ruler.onlostpointercapture=ruler.onpointerup=()=>{pointer=null};
 scroll.onscroll=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})};
 let oldWidth=0;
 const ro=new ResizeObserver(()=>{
  if(oldWidth!==scroll.clientWidth){oldWidth=scroll.clientWidth;bar.scrollLeft=0}
  draw();ctx.showNearby();
 });ro.observe(scroll);
 function refresh(){
  tracks=[];
  const names=state.all?[state.bone,...Object.keys(state.clip.bones||{}).filter(n=>n!==state.bone)]:[state.bone];
  for(const bone of names)for(const channel of channels){
   const tr=track(state.clip,bone,channel);
   if(bone===state.bone||tr.keys.length)tracks.push({bone,channel,keys:tr.keys,locked:!tr.safe});
  }
  loop.checked=state.loop;speed.value=state.speed;fps.value=state.fps;
  duration.textContent='/ '+state.length+' s';
  draw();
 }
 return {refresh,positionCursor,highlight,jump,step,cancel,resetFrames:frames.reset,
  phase:()=>frames.phase(state.time,state.fps||20),
  coincident:(a,b)=>Math.abs(a-b)*px<1,dragging:()=>!!drag,dispose(){stop.abort();ro.disconnect();cancelAnimationFrame(raf)}};
}
