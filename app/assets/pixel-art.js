// Bridge Mobile · IMe · GPL-3.0. A small, offline 16 × 16 texture editor.
(() => {
'use strict';
const tr=globalThis.BridgeLocale?.text||(s=>s);
const SIZE=16, CLEAR='00000000';
const colors=[
 [tr('Noche'),'14213d'],[tr('Pizarra'),'405275'],[tr('Hielo'),'e0f7ff'],[tr('Blanco'),'ffffff'],
 [tr('Coral'),'ff7174'],[tr('Miel'),'ffb447'],[tr('Limón'),'ffea86'],[tr('Menta'),'69eba8'],
 [tr('Bosque'),'168873'],[tr('Turquesa'),'45e1e1'],[tr('Azul'),'437aff'],[tr('Violeta'),'b58bff']
];
const solid=c=>c+'ff';

// Hand-drawn patterns. Half-width rows are reflected around the vertical axis.
function stamp(label,palette,rows){
 const ink=[CLEAR,...palette.split(' ').map(solid)];
 const art=rows.map(row=>row.length===8?row+[...row].reverse().join(''):row)
   .join('').split('').map(n=>ink[Number(n)]).join('');
 return {label,art};
}
const templates={
 item:[
  stamp(tr('Gema'),'14213d 2631a1 437aff 45e1e1 8ffff5 e0f7ff',[
   '00000000','00000111','00001456','00014556',
   '00145655','00156444','00154543','01244433',
   '01243333','00133333','00123333','00012233',
   '00001223','00000122','00000011','00000000'
  ]),
  stamp(tr('Brote'),'103d42 168873 48c383 8cf39d ffea86',[
   '0000000000000000','0000000000011110','0000000001134410','0000000013444310',
   '0111110124432310','0134431122322100','0123443123211000','0122234121100000',
   '0012222310000000','0001111210000000','0000001210011100','0000000121134100',
   '0000000122331000','0000000121110000','0000000110000000','0000000000000000'
  ]),
  stamp(tr('Elixir'),'14213d 405275 93c1e4 e0f7ff 8835ba d553ea ffbae9 ffb447',[
   '00000111','00000188','00001344','00000134',
   '00000124','00001324','00013432','00134322',
   '01343226','01342776','01346665','01376555',
   '00136555','00013322','00001111','00000000'
  ])
 ],
 block:[
  stamp(tr('Prisma'),'152442 253661 405275 437aff 45e1e1 8ffff5 e0f7ff',[
   '12233211','23443212','24553223','23552334',
   '23223455','12234567','11245676','12345655',
   '12345544','11234554','12234454','23223444',
   '23552334','24553223','23443212','12233211'
  ]),
  stamp(tr('Sol'),'47294d 82404a b35c43 f4863e ffb447 ffea86 fff8cb',[
   '11233322','12344324','23333245','34312455',
   '34324565','33245676','22456767','24556777',
   '24556777','22456767','33245676','34324565',
   '34312455','23333245','12344324','11233322'
  ]),
  stamp(tr('Mosaico'),'143545 185165 168873 45bf99 69eba8 e0f7ff',[
   '55432123','54321123','43211234','32112345',
   '21123454','11234543','12345432','23454321',
   '23454321','12345432','11234543','21123454',
   '32112345','43211234','54321123','55432123'
  ])
 ]
};

// Keep the original opaque block and binary-alpha item constraints. Only
// blend blocks can opt into partially transparent RGBA pixels.
const transparent=o=>['blend','alpha_test'].includes(o.visual?.render_method);
function pixels(o,k){
 if(typeof o?.art!=='string'||o.art.length!==SIZE*SIZE*8||!/^[0-9a-f]+$/.test(o.art)){
  throw Error(tr('No se pudo leer el dibujo. Elige una plantilla o vuelve a importar tu PNG.'));
 }
 const a=o.art.match(/.{8}/g);
 if((k==='item'||o.visual?.render_method!=='blend')&&a.some(p=>!p.endsWith('ff')&&p!==CLEAR))throw Error(tr('La textura tiene colores inválidos. Vuelve a importar tu PNG.'));
 if(k==='block'&&!transparent(o)&&a.includes(CLEAR))throw Error(tr('Pinta los huecos del bloque. Debe cubrir toda la cara.'));
 return a;
}
function validate(o,k){
 const a=pixels(o,k);
 if(a.every(p=>p.endsWith('00')))throw Error(tr('Tu dibujo está vacío. Pinta algún píxel o elige una plantilla.'));
 return true;
}
function paint(canvas,art){
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,SIZE,SIZE);
 for(let i=0;i<SIZE*SIZE;i++){
  const color=art.slice(i*8,i*8+8);
  if(color!==CLEAR){ctx.fillStyle='#'+color;ctx.fillRect(i%SIZE,Math.floor(i/SIZE),1,1)}
 }
}
function canvasFor(art){
 const c=document.createElement('canvas');c.width=c.height=SIZE;paint(c,art);
 c.style.cssText='display:block;width:100%;height:100%;object-fit:contain;image-rendering:pixelated';
 return c;
}
function preview(container,o){
 container.replaceChildren();
 if(!o.art)return;
 try{pixels(o)}catch{return}
 const c=canvasFor(o.art);c.setAttribute('aria-label',tr('Vista previa de tu textura'));container.append(c);
}
function png(o,k){
 validate(o,k);
 const url=canvasFor(o.art).toDataURL('image/png');
 if(!url.startsWith('data:image/png;base64,'))throw Error(tr('No se pudo guardar el dibujo. Vuelve a intentarlo.'));
 return Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0));
}

// Check the PNG signature and dimensions before asking the system decoder to
// allocate a bitmap. Never process a remote image or persist a file URL.
async function importPNG(file,block,ink,blend){
 if(!file||file.size<33||file.size>4*1024*1024)throw Error(tr('Elige una imagen PNG de hasta 4 MB.'));
 const header=new DataView(await file.slice(0,33).arrayBuffer());
 if(header.getUint32(0)!==0x89504e47||header.getUint32(4)!==0x0d0a1a0a||
    header.getUint32(8)!==13||header.getUint32(12)!==0x49484452)
  throw Error(tr('Este archivo no es un PNG. Elige una imagen con formato PNG.'));
 const width=header.getUint32(16);
 if(!width||width>1024||width!==header.getUint32(20))
  throw Error(tr('Elige un PNG cuadrado de hasta 1024 × 1024 píxeles.'));
 let bitmap;
 try{
  bitmap=await createImageBitmap(file,{imageOrientation:'none'});
  if(bitmap.width!==width||bitmap.height!==width)throw Error();
  const c=document.createElement('canvas');c.width=c.height=SIZE;
  const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.drawImage(bitmap,0,0,SIZE,SIZE);
  const data=ctx.getImageData(0,0,SIZE,SIZE).data;
  let art='',holes=0;
  for(let i=0;i<data.length;i+=4){
   if(data[i+3]<(blend?1:128)){art+=block?ink:CLEAR;holes++}
   else art+=((data[i]<<16)|(data[i+1]<<8)|data[i+2]).toString(16).padStart(6,'0')+
    (blend?data[i+3].toString(16).padStart(2,'0'):'ff');
  }
  if(holes===256)throw Error();
  return {art,holes};
 }catch{throw Error(tr('No se ve el dibujo. Prueba con otro PNG cuadrado que tenga píxeles visibles.'))}
 finally{bitmap?.close()}
}
const css=`
.art-panel{margin:8px 0 16px;padding:0;color:var(--text);background:var(--bg)}
.art-panel [hidden]{display:none!important}
.art-panel .art-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}
.art-panel .art-heading b{font-weight:400;font-size:18px;line-height:1.25;overflow-wrap:anywhere}
.art-panel .art-miniature{flex:0 0 40px;height:40px}
.art-panel .art-note{color:var(--muted);font-size:14px;line-height:1.5;margin:8px 0;overflow-wrap:anywhere}
.art-panel .art-note:empty{display:none}
.art-panel .art-tip{color:var(--text)}
.art-panel button,.art-panel input[type=color]{color:var(--text);background:var(--surface);box-shadow:none;border:2px solid transparent;border-radius:4px;min-width:0;min-height:40px;margin:0;padding:4px;cursor:pointer}
.art-panel button{font:inherit;font-size:14px;line-height:1.25;letter-spacing:normal;text-transform:none;text-align:center}
.art-panel button:disabled{cursor:default;opacity:.48}
.art-panel button:not(:disabled):active{background:var(--surface);border-color:var(--active)}
.art-panel button[aria-pressed=true]{border-color:var(--primary);color:var(--active)}
.art-panel :is(button,input,canvas):focus-visible{outline:2px solid var(--active);outline-offset:2px}
.art-panel .art-templates,.art-panel .art-tools,.art-panel .art-palette{display:grid;gap:8px;margin:8px 0}
.art-templates,.art-tools{grid-template-columns:repeat(3,minmax(0,1fr))}
.art-panel .art-templates button{padding:8px 4px}
.art-templates canvas{width:36px!important;height:36px!important;margin:0 auto 4px}
.art-tools.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.art-panel .art-tools.two button,.art-panel .art-mix button{color:var(--active);background:none;font-weight:500;text-transform:uppercase;font-size:13px;letter-spacing:.04em}
.art-panel .art-mix button[aria-pressed=true]{background:var(--surface)}
.art-panel .art-palette{grid-template-columns:repeat(6,minmax(0,1fr));gap:0}
.art-panel .art-palette button{padding:3px;background:transparent}
.art-panel .art-palette button:focus-visible{outline-offset:-4px}
.art-palette span{display:block;position:relative;min-height:30px;border-radius:4px;box-shadow:inset 0 0 0 1px var(--line)}
.art-palette button[aria-pressed=true] span:after{content:"";position:absolute;inset:0;margin:auto;width:8px;height:8px;border-radius:50%;background:white;box-shadow:0 0 0 2px #212121}
.art-panel .art-mix{display:flex;align-items:center;gap:8px;margin:8px 0}
.art-panel .art-mix input[type=color]{width:48px;border:1px solid var(--line);padding:0 4px}
.art-mix button{flex:1}
.art-stage{position:relative;isolation:isolate;width:min(100%,320px);aspect-ratio:1;margin:8px auto;outline:1px solid var(--line);background:var(--surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 2 2'%3E%3Cpath fill='%23808080' fill-opacity='.25' d='M0 0h1v1H0zM1 1h1v1H1z'/%3E%3C/svg%3E") 0 0 / 12.5% 12.5%}
.art-stage:after{content:"";position:absolute;inset:0;pointer-events:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath fill='black' fill-opacity='.18' d='M0 0h20v1H1v19H0z'/%3E%3C/svg%3E") 0 0 / 6.25% 6.25%}
.art-stage canvas{touch-action:none;cursor:crosshair;user-select:none;-webkit-user-select:none}
.art-stage .art-focus{position:absolute;width:6.25%;height:6.25%;box-shadow:inset 0 0 0 2px white,0 0 0 1px #212121;pointer-events:none;display:none;z-index:1}
.art-stage canvas:focus-visible ~ .art-focus{display:block}
@media(max-width:370px){.art-panel .art-tools.two button,.art-panel .art-mix button{font-size:12px;letter-spacing:normal}}
@media(max-height:470px){.art-stage{width:min(100%,192px)}}
`;

function render({main,el,button,o,k,redraw}){
 if(!templates[k])return;
 const block=k==='block', presets=templates[k];
 const opaque=()=>block&&!transparent(o), blend=()=>block&&o.visual?.render_method==='blend';
 const box=el(main,'div',''), toggle=el(box,'label','','check');
 const enabled=el(toggle,'input','');enabled.type='checkbox';enabled.checked=!!o.art;
 el(toggle,'span',tr('Dibujar textura'));
 const panel=el(box,'div','','art-panel');panel.hidden=!enabled.checked;
 el(panel,'style',css);
 let art=presets[0].art, mode='Pincel', ink=solid(block?'ffea86':'ffffff');
 let revision=0, active=null, cursor=0;
 const past=[],future=[];
 if(o.art)try{pixels({art:o.art,visual:{render_method:'blend'}},k);art=o.art}catch{delete o.art;enabled.checked=false;panel.hidden=true}
 function action(parent,name,fn){
  // The workshop's async helper would always re-enable history buttons.
  const b=el(parent,'button',name);b.type='button';b.onclick=fn;return b;
 }
 const note=t=>el(panel,'p',t,'art-note');
 const heading=el(panel,'div','','art-heading');
 el(heading,'b',block?(globalThis.BlockVisual?.label('Base texture')||tr('Una imagen para las seis caras')):tr('Tu objeto en el inventario'));
 const mini=el(heading,'span','','art-miniature');
 mini.setAttribute('aria-hidden','true');
 const small=canvasFor(art);mini.append(small);
 note(tr('Elige una base y cámbiala a tu gusto.'));
 const cards=el(panel,'div','','art-templates');
 for(const template of presets){
  const b=action(cards,template.label,()=>replace(template.art,tr('Plantilla «')+template.label+tr('» lista para editar.')));
  const pic=canvasFor(template.art);pic.setAttribute('aria-hidden','true');b.prepend(pic);
 }
 const palette=el(panel,'div','','art-palette'), brushes=[];
 for(const [name,hex] of colors){
  const b=action(palette,'',()=>selectColor(solid(hex)));
  b.setAttribute('aria-label',name);b.title=name;
  el(b,'span','').style.backgroundColor='#'+hex;brushes.push([b,solid(hex)]);
 }
 const mix=el(panel,'div','','art-mix');
 const chooser=el(mix,'input','');chooser.type='color';chooser.setAttribute('aria-label',tr('Elegir otro color'));
 const alpha=el(panel,'label','','field');
 const alphaText=el(alpha,'span',''),opacity=el(alpha,'input','');opacity.type='range';opacity.min='1';opacity.max='255';opacity.value='255';
 opacity.oninput=()=>selectColor(ink);
 chooser.oninput=()=>selectColor(solid(chooser.value.slice(1)));
 action(mix,tr('Otro color'),()=>chooser.click());
 action(mix,tr('Tomar color'),()=>setMode('Tomar color'));
 const modes=el(panel,'div','','art-tools'), choices=[];
 for(const tool of ['Pincel','Rellenar','Borrar']){
  const b=action(modes,tr(tool),()=>setMode(tool));choices.push([b,tool]);
 }
 choices.push([mix.lastElementChild,'Tomar color']);
 const tip=note('');tip.classList.add('art-tip');tip.setAttribute('role','status');
 const stage=el(panel,'div','','art-stage'), canvas=canvasFor(art);stage.append(canvas);
 canvas.tabIndex=0;canvas.setAttribute('role','application');
 canvas.setAttribute('aria-label',tr('Lienzo de 16 por 16. Usa las flechas para moverte y pulsa Intro para pintar.'));
 const focus=el(stage,'span','','art-focus');
 const history=el(panel,'div','','art-tools two');
 const undo=action(history,tr('Deshacer'),()=>travel(past,future));
 const redo=action(history,tr('Rehacer'),()=>travel(future,past));
 const actions=el(panel,'div','','art-tools two');
 action(actions,block?tr('Fondo liso'):tr('Vaciar'),()=>replace((block?ink:CLEAR).repeat(256), tr('Puedes recuperar el dibujo con Deshacer.')));
 const file=el(panel,'input','');file.type='file';file.accept='image/png,.png';file.hidden=true;
 const add=action(actions,tr('Importar PNG'),()=>file.click());
 if(globalThis.SBLibrary)action(actions,tr('Biblioteca'),async()=>{
  const [png]=await SBLibrary.pickFiles('texture');if(png&&panel.isConnected)load(png);
 });
 const pngTip=note('');
 const feedback=note('');feedback.setAttribute('role','status');
 const tips={
  'Pincel':tr('Toca o arrastra para pintar.'),
  'Rellenar':tr('Toca una zona para cambiar todos los píxeles unidos del mismo color.'),
  'Borrar':block?tr('Toca o arrastra para restaurar la base.'):tr('Toca o arrastra para dejar huecos transparentes.'),
  'Tomar color':tr('Toca un píxel del dibujo para recoger su color.')
 };
 let base=art;
 function updateTools(){
  alpha.hidden=!blend();
  alphaText.textContent=(globalThis.BlockVisual?.label('Opacity')||'Alpha')+' · '+Math.round(opacity.value/2.55)+'%';
  tips['Borrar']=opaque()?tr('Toca o arrastra para restaurar la base.'):tr('Toca o arrastra para dejar huecos transparentes.');
  pngTip.textContent=tr('PNG cuadrado de hasta 4 MB y 1024 × 1024. Se ajusta a 16 × 16. ')+(opaque()?tr('Las zonas transparentes se pintan con tu color actual.'):tr('Los cuadros del fondo indican transparencia.'));
  for(const [b,tool] of choices)b.setAttribute('aria-pressed',String(mode===tool));
  for(const [b,color] of brushes)b.setAttribute('aria-pressed',String(ink===color&&mode!=='Borrar'));
  chooser.value='#'+ink.slice(0,6);
  tip.textContent=tips[mode];
 }
 function setMode(next){finish();mode=next;updateTools()}
 function selectColor(next){
  ink=next.slice(0,6)+(blend()?Number(opacity.value).toString(16).padStart(2,'0'):'ff');
  setMode(mode==='Rellenar'?'Rellenar':'Pincel');
 }
 function sync(){
  revision++;
  if(enabled.checked)o.art=art;else delete o.art;
  paint(canvas,art);paint(small,art);redraw();
  undo.disabled=!past.length;redo.disabled=!future.length;
 }
 function remember(state){
  past.push(state);
  if(past.length>36)past.shift();
  future.length=0;
 }
 function replace(next,msg){
  finish();
  if(art!==next||base!==next){remember({art,base});art=base=next;sync()}
  feedback.textContent=msg;
  setMode('Pincel');
 }
 function travel(from,to){
  finish();
  if(!from.length)return;
  to.push({art,base});({art,base}=from.pop());sync();
  feedback.textContent='';
 }
 enabled.onchange=()=>{finish();panel.hidden=!enabled.checked;sync()};
 async function load(chosen){
  if(!chosen)return;
  finish();const before=revision;
  add.disabled=true;feedback.textContent=tr('Preparando la imagen…');
  try{
   const result=await importPNG(chosen,opaque(),ink,blend());
   if(before!==revision||!panel.isConnected||panel.hidden||enabled.disabled){
    feedback.textContent=tr('Conservamos tu último cambio. Vuelve a importar si lo deseas.');return;
   }
   replace(result.art,opaque()&&result.holes?tr('PNG listo. Se rellenaron las zonas transparentes.'):tr('PNG listo para editar.'));
  }catch(e){feedback.textContent=e.message}
  finally{add.disabled=false}
 };
 file.onchange=()=>{const chosen=file.files?.[0];file.value='';return load(chosen)};
 panel.ondragover=e=>{if(!enabled.disabled)e.preventDefault()};
 panel.ondrop=e=>{e.preventDefault();if(!enabled.disabled)load(e.dataTransfer.files[0])};
 function apply(i,last){
  if(mode==='Tomar color'){
   const picked=art.slice(i*8,i*8+8);
   if(picked===CLEAR)setMode('Borrar');else{opacity.value=parseInt(picked.slice(6),16);selectColor(picked)}
   return;
  }
  const a=art.match(/.{8}/g);
  if(mode==='Rellenar'){
   const source=a[i];
   if(source===ink)return;
   const queue=[i];
   while(queue.length){
    const j=queue.pop();if(a[j]!==source)continue;
    a[j]=ink;
    if(j%16)queue.push(j-1);if(j%16!==15)queue.push(j+1);
    if(j>15)queue.push(j-16);if(j<240)queue.push(j+16);
   }
  }else{
   // Interpolate a fast swipe to avoid gaps between touch events.
   const x=last%16,y=last>>4,dx=i%16-x,dy=(i>>4)-y;
   const count=Math.max(1,Math.abs(dx),Math.abs(dy));
   for(let n=0;n<=count;n++){
    const j=Math.round(x+dx*n/count)+16*Math.round(y+dy*n/count);
    a[j]=mode==='Borrar'?(opaque()?base.slice(j*8,j*8+8):CLEAR):ink;
   }
  }
  const next=a.join('');
  if(art!==next){art=next;sync()}
 }
 function finish(){
  if(!active)return;
  const old=active;active=null;
  if(old.art!==art){remember({art:old.art,base});undo.disabled=false;redo.disabled=true}
 }
 function point(e){
  const r=canvas.getBoundingClientRect();
  if(!r.width||!r.height)return -1;
  const x=Math.floor(16*(e.clientX-r.left)/r.width),y=Math.floor(16*(e.clientY-r.top)/r.height);
  return x>=0&&y>=0&&x<16&&y<16?x+y*16:-1;
 }
 canvas.onpointerdown=e=>{
  if(active||e.button!==0||enabled.disabled||!enabled.checked)return;
  const i=point(e);if(i===-1)return;
  feedback.textContent='';canvas.setPointerCapture(e.pointerId);
  active={id:e.pointerId,art,last:i};
  const one=mode==='Tomar color'||mode==='Rellenar';
  apply(i,i);
  if(one)finish();
 };
 canvas.onpointermove=e=>{
  if(!active||active.id!==e.pointerId||enabled.disabled)return;
  const i=point(e);
  if(i>=0&&i!==active.last)apply(i,active.last<0?i:active.last);
  active.last=i;
 };
 canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>{
  if(active?.id===e.pointerId)finish();
 };
 function indicate(){
  focus.style.left=(cursor%16)*6.25+'%';focus.style.top=(cursor>>4)*6.25+'%';
  tip.textContent=tr('Fila ')+((cursor>>4)+1)+tr(' · Columna ')+(cursor%16+1)+' · '+mode;
 }
 canvas.onfocus=()=>{if(canvas.matches(':focus-visible'))indicate()};
 canvas.onblur=()=>{tip.textContent=tips[mode]};
 canvas.onkeydown=e=>{
  if(enabled.disabled||active)return;
  const dir={ArrowLeft:cursor%16?-1:0,ArrowRight:cursor%16!==15?1:0,ArrowUp:cursor>15?-16:0,ArrowDown:cursor<240?16:0};
  if(Object.hasOwn(dir,e.key))cursor+=dir[e.key];
  else if(e.key==='Enter'||e.key===' '){
   active={art};apply(cursor,cursor);finish();
  }else return;
  e.preventDefault();e.stopPropagation();indicate();
 };
 updateTools();undo.disabled=redo.disabled=true;
 return {refresh(){revision++;selectColor(ink)}};
}
globalThis.MobileArt={render,preview,validate,png,canvasFor};
})();
