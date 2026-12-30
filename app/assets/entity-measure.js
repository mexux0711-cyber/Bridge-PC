// Superior Bridge · IMe and Hirxs · GPL-3.0
// Measurement state is scoped to one editor session. Only explicit changes to
// collision_box and scale enter the existing review, history and draft flows.
import * as Project from './entity-project.js';

const precision=n=>String(+n.toPrecision(9));
const worldLabel=t=>t('Scaled hitbox','Colisión con escala');
const valid=(k,v)=>SuperiorEntityRules.dimension(k,v).valid;
const decimal=v=>SuperiorEntityRules.decimal(v);
const message=(key,t)=>key==='scale'
 ?t('Enter a positive scale.','Escribe una escala positiva.')
 :t('Enter more than zero and at most 100,000,000 blocks.','Escribe más de cero y hasta 100 000 000 bloques.');
function toggle(ctx,p,key,label,checked,fn){
 const line=ctx.el(p,'label','','ed-toggle');
 ctx.el(line,'span',label);
 const n=ctx.el(line,'input');n.dataset.field=key;n.type='checkbox';n.checked=checked;
 n.onchange=()=>fn(n.checked);return n;
}
function section(ctx,label,open=false){
 const d=ctx.el(ctx.p,'details');ctx.el(d,'summary',label);d.open=open;return d;
}
export function collision(ctx){
 const {p,m,viewer,state,invalid,t,el,hint,row,button,change,go,render,remember,textInput,end}=ctx;
 const V=SuperiorEntityView,inputs=new Map();
 viewer.update({hitbox:true,handles:true,color:state.color??'#ffb249',opacity:state.opacity??.85});
 button(p,t('Measure','Medir'),()=>go('measure'),'measure');
 hint(p,t('The square base is centered at the feet. Drag the handles or use arrows. Shift gives finer control.',
   'La base cuadrada se centra en los pies. Arrastra los tiradores o usa las flechas. Mayús permite afinar.'));
 const info=el(p,'div','','ed-metrics');info.dataset.measure='fit';
 const caution=hint(p,'');
 // Bedrock 26.71 scales the physical box, including its square base.
 // Fit in component space. Preview and clearance use world space.
 const fitted=()=>V.footprint(viewer.read(false,false,-1,1));
 const apply=button(p,t('Fit to model','Ajustar al modelo'),()=>{
  const fit=fitted();
  if(!canFit(fit))return;
  if(m.width!==fit.width||m.height!==fit.height){
   remember();m.width=fit.width;m.height=fit.height;
   viewer.update({width:m.width,height:m.height});
   render(true);
  }
 },'fit');
 function canFit(fit){
  return !invalid.size&&fit&&!viewer.bounds()?.partial&&valid('width',fit.width)&&valid('height',fit.height);
 }
 function refresh(){
  const fit=fitted(),box=V.scaledBox(m);
  apply.disabled=!canFit(fit);
  info.textContent=t('Configured W × H','Configurada An × Al')+'   '+[m.width,m.height].map(precision).join(' × ')+
   '\n'+worldLabel(t)+'   '+[box.width,box.height].map(precision).join(' × ')+
   (fit?'\n'+t('Fit preview','Vista previa del ajuste')+'   '+[fit.width,fit.height].map(precision).join(' × ')+
    '\n'+worldLabel(t)+'   '+[fit.width*m.scale,fit.height*m.scale].map(precision).join(' × '):'');
  caution.textContent=invalid.size?t('Correct the highlighted values first.','Corrige antes los valores marcados.'):
   !canFit(fit)?t('A complete cube model with positive dimensions is needed. You can edit the box manually.',
    'Se necesita un modelo de cubos completo y con dimensiones positivas. Puedes ajustar la caja a mano.'):
   fit.below?t('Part of the model is below the feet. The box cannot cover it.','Parte del modelo está bajo los pies. La caja no puede cubrirla.')+' −'+precision(fit.below*m.scale):'';
  caution.classList.toggle('ed-alert',!!caution.textContent);
 }
 function resize(k,v,finished){
  if(valid(k,v))inputs.get(k)?.(v);
  if(finished)end();
 }
 function control(card,f){
  const k=f.key,label=t(...f.label);
  const n=textInput(card,k,label,invalid.get(k)??m[k],raw=>commit(raw,true),invalid.has(k)?'text':'number');
  n.step='any';n.min='0';n.max=f.max;n.inputMode='decimal';
  const line=el(card,'div','','ed-dim');
  const minus=button(line,'−',()=>step(-1,true),'decrease-'+k);
  const bar=el(line,'input');bar.type='range';bar.step='any';bar.min='0';
  bar.setAttribute('aria-label',label);
  const plus=button(line,'+',()=>step(1,true),'increase-'+k);
  minus.setAttribute('aria-label',label+' −');plus.setAttribute('aria-label',label+' +');
  const feedback=hint(card,'');feedback.setAttribute('role','status');
  hint(card,t(...f.help));
  function synchronize(value,sliding=false){
   if(!sliding||value>+bar.max)bar.max=Math.min(f.max,Math.max(value*1.6,value<.1?value*2:2));
   bar.value=value;
  }
  function validate(raw){
   const v=decimal(raw),d=SuperiorEntityRules.dimension(k,v);
   n.setAttribute('aria-invalid',String(!d.valid));
   n.setCustomValidity(d.valid?'':message(k,t));
   feedback.textContent=!d.valid?message(k,t):d.extreme?t('Unusual size. Test in Minecraft.','Tamaño poco habitual. Pruébalo en Minecraft.'):'';
   feedback.classList.toggle('ed-alert',!!feedback.textContent);
   if(d.valid)invalid.delete(k);else invalid.set(k,raw);
   return d.valid;
  }
  function commit(raw,editing=false,sliding=false){
   if(!validate(raw)){refresh();return}
   const v=decimal(raw);
   if(!editing)n.value=v;
   synchronize(v,sliding);
   if(v!==m[k])change(k,v);else refresh();
  }
  function step(sign,fine){
   const delta=Math.min(fine?.001:.01,10**(Math.floor(Math.log10(m[k]))-1));
   const value=+(m[k]+sign*delta).toPrecision(15);
   if(valid(k,value))commit(value);
   end();
  }
  // Keep arbitrary decimal separators while typing. Restore a native number
  // control only after parsing, without converting an empty edit to zero.
  n.onfocus=()=>{n.type='text';n.select()};
  n.onblur=()=>{
   if(!invalid.has(k)){n.type='number';n.value=m[k]}
   end();
  };
  n.onkeydown=bar.onkeydown=e=>{
   const sign=({ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1})[e.key];
   if(sign&&(e.target===bar||!['ArrowLeft','ArrowRight'].includes(e.key))){e.preventDefault();step(sign,e.shiftKey)}
   if(e.key==='Enter')n.blur();
  };
  bar.oninput=()=>commit(+bar.value||Math.min(.001,+bar.max/100),false,true);
  bar.onchange=()=>{synchronize(m[k]);end()};
  inputs.set(k,v=>commit(v));synchronize(m[k]);validate(n.value);refresh();
 }
 const style=section(ctx,t('Outline style','Estilo de la caja'));
 textInput(style,'outline',t('Color','Color'),viewer.scene('color'),value=>viewer.update({color:state.color=value}),'color');
 const opacity=textInput(style,'opacity',t('Opacity','Opacidad'),'',v=>viewer.update({opacity:state.opacity=+v/100}),'range');
 opacity.min=0;opacity.max=100;opacity.value=Math.round(viewer.scene('opacity')*100);
 hint(p,t('Enter the base size. Bedrock 26.71 scales the box with the model. The outline includes that scale.',
 'Introduce el tamaño base. Bedrock 26.71 aplica la escala del modelo a la caja. El contorno ya incluye esa escala.'));
 refresh();return {control,resize,refresh};
}
async function download(blob){
 const name='entity-measure.png';
 if(globalThis.BridgePC?.saveDownload)return BridgePC.saveDownload(blob,name);
 if(globalThis.AndroidSaveDownload)return AndroidSaveDownload(blob,name);
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}


export function panel(ctx){
 const {p,m,c,viewer,state,t,el,hint,row,button,go,render,remember,textInput,select,status,invalid}=ctx;
 const V=SuperiorEntityView,checks={},bones=viewer.bones();
 if(!state.measured){viewer.camera('front');state.measured=true}
 const base=viewer.read(false,false,-1,1);
 let selected=-1,visibleOnly=false,mode='rest',units=1,disposed=false,timer,token=0,bounds,whole;
 const format=n=>precision(n*units),triplet=list=>list.map(format).join(' × ');
 const initial=viewer.bounds(),box=V.scaledBox(m);
 const effective={min:[-box.width/2,0,-box.width/2],max:[box.width/2,box.height,box.width/2]};
 const metrics=el(p,'div','','ed-metrics');metrics.dataset.measure='size';
 const notes=hint(p,'');
 const target=textInput(p,'targetHeight',t('I want a height of … blocks','Quiero que mida … bloques'),
  state.target??(initial?precision(initial.height):''),raw=>{state.target=raw;preview()});
 target.inputMode='decimal';
 const plan=hint(p,'');plan.dataset.measure='scale';
 const tools=row(p);
 const apply=button(tools,t('Apply height','Aplicar altura'),()=>{
  const scale=proposed();
  if(!valid('scale',scale)||invalid.size)return;
  if(m.scale!==scale){remember();m.scale=scale;viewer.update({scale})}
  render(true);
 },'apply-height','primary');
 button(tools,t('Review hitbox','Revisar colisión'),()=>go('hitbox'),'review-hitbox');
 function proposed(){return base?.height>0?decimal(target.value)/base.height:NaN}
 function preview(){
  const next=proposed();
  apply.disabled=!valid('scale',next)||!!invalid.size;
  plan.textContent=invalid.size?t('Review the collision size and scale.','Revisa la colisión y la escala.'):
   !base?.height?t('No measurable rest height. Choose a model with cubes.','No hay altura en reposo. Elige un modelo con cubos.'):
   !valid('scale',next)?t('Enter a positive, representable height.','Escribe una altura positiva que se pueda representar.'):
   t('Rest height','Altura en reposo')+' '+precision(initial.height)+' → '+precision(base.height*next)+
   ' · '+t('Scale','Escala')+' '+precision(m.scale)+' → '+precision(next)+'. '+
   worldLabel(t)+' '+[box.width,box.height].map(precision).join(' × ')+' → '+
   [m.width*next,m.height*next].map(precision).join(' × ');
 }
 preview();
 const scene=section(ctx,t('References','Referencias'),true);
 const flags=el(scene,'div','','ed-flags');
 for(const [key,label] of [['hitbox',t('Hitbox','Colisión')],['player',t('Player','Jugador')],['blocks',t('Blocks','Bloques')],
  ['ruler',t('Ruler','Regla')],['grid',t('Floor grid','Cuadrícula del suelo')]]){
  const value=state[key]??(key==='ruler'||viewer.scene(key));
  checks[key]=toggle(ctx,flags,key,label,value,value=>viewer.update({[key]:state[key]=value}));
  viewer.update({[key]:value});
 }
 button(scene,t('Center camera','Centrar cámara'),()=>viewer.center(),'center-camera');
 select(scene,'units',t('Units','Unidades'),[['1',t('Blocks','Bloques')],['16',t('Model units','Unidades del modelo')]],'1',v=>{
  units=+v;viewer.update({units});show();distance();
 });
 hint(scene,t('16 model units = 1 block, regardless of texture pixels. Ruler at camera center depth. Use Front for elevation.',
 '16 unidades de modelo = 1 bloque, independientemente de los píxeles. Regla en el plano central. Usa Frente para medir alturas.'));
 const inspect=section(ctx,t('Pose and bones','Pose y huesos'),true);
 select(inspect,'pose',t('Pose','Pose'),[['rest',t('Rest pose','Reposo')],['current',t('Current pose','Pose actual')],
  ['sample',t('Estimated motion envelope','Espacio estimado de la animación')]],mode,v=>{mode=v;refresh()});
 toggle(ctx,inspect,'visibleOnly',t('Visible parts only','Solo partes visibles'),false,v=>{visibleOnly=v;refresh()});
 select(inspect,'bone',t('Inspect bone','Inspeccionar hueso'),[['-1',t('Entire model','Modelo completo')],
  ...bones.map((s,i)=>[String(i),s])],'-1',v=>{selected=+v;viewer.update({bone:selected});refresh()});
 const inventory=hint(inspect,'');
 const slots=new Set(Object.values(m.animationSlots||{}).filter(Boolean)),textures=new Set([m.texture,...m.variants].filter(Boolean));
 inventory.textContent=[t('Bones','Huesos')+' '+bones.length,t('Cubes','Cubos')+' '+(initial?.cubes||0),
   t('Textures','Texturas')+' '+textures.size,t('Animations','Animaciones')+' '+slots.size].join(' · ');
 hint(inspect,t('The visor does not run controllers. Motion samples can miss peaks. Missing cubes and unsupported expressions make measurements partial.',
  'El visor no ejecuta controladores. El muestreo puede omitir extremos. Si faltan cubos o hay expresiones no compatibles, las medidas son parciales.'));
 const compare=section(ctx,t('Compare side by side','Comparar lado a lado'));
 let version=0;
 const refs=[['',t('None','Ninguna')],['player',t('Player box','Caja del jugador')+' · 0.6 × 1.8'],
   ['zombie',t('Zombie box','Caja del zombi')+' · 0.6 × 1.9'],...c.entities.map((r,i)=>[String(i),r.id])];
 const ref=select(compare,'comparison',t('Reference','Referencia'),refs,'',async v=>{
  const epoch=++version;
  if(!v){viewer.compare(null);refNote.textContent='';return}
  const box=v==='player'?[.6,1.8,.6]:v==='zombie'?[.6,1.9,.6]:null;
  if(box)return compareWith({box});
  const other=await Project.existing(c,c.entities[+v]);
  if(!disposed&&epoch===version)compareWith({geometry:Project.modelFor(c,other.m),scale:other.m.scale,name:other.row.id});
 });
 function compareWith(data){
  const bounds=viewer.compare(data);
  refNote.textContent=!bounds?t('No local model available.','No hay un modelo local disponible.'):
   data.box?t('Vanilla collision reference.','Referencia de colisión vanilla.'):
   (data.name||'')+' · '+precision(bounds.height)+' '+t('blocks at rest','bloques en reposo')+
   (bounds.partial?' · '+t('Partial','Parcial'):'');
 }
 if(globalThis.SBLibrary?.selectModel)button(compare,t('Library','Biblioteca'),async()=>{
  const epoch=++version,data=await globalThis.SBLibrary.selectModel();
  if(!data||disposed||epoch!==version)return;
  ref.value='';compareWith(data);
 },'compare-library');
 button(compare,t('Remove comparison','Quitar comparación'),()=>{version++;ref.value='';viewer.compare(null);refNote.textContent=''},'remove-comparison');
 const refNote=hint(compare,'');
 const passage=section(ctx,t('Clearance','Espacio libre'));
 const presets={door:[1,2,1],corridor:[2,3,5],tunnel:[3,2,6],ceiling:[5,3,5],gap:[1,1,1]};
 const opening=select(passage,'opening',t('Opening','Abertura'),[['',t('None','Ninguna')],['door',t('Door','Puerta')],
  ['corridor',t('Corridor','Pasillo')],['tunnel',t('Tunnel','Túnel')],['ceiling',t('Ceiling','Techo')],['gap',t('Gap','Hueco')]],'',v=>{
  if(v)sizes.forEach((n,i)=>{n.value=presets[v][i]});
  updateOpening();
 });
 const fields=el(passage,'div','','ed-axes');
 const sizes=['X','Y','Z'].map((axis,i)=>{
  const n=textInput(fields,'opening'+axis,axis,presets.door[i],updateOpening);n.inputMode='decimal';return n;
 });
 const room=el(passage,'div','','ed-metrics');room.dataset.measure='clearance';
 hint(passage,t('Centered volume in blocks. + spare, − missing. Geometry only, not a pathfinding test.',
  'Volumen centrado en bloques. + sobra, − falta. Solo geometría. No simula la navegación.'));
 function updateOpening(){
  fields.hidden=!opening.value;
  const values=sizes.map(n=>decimal(n.value)),ok=values.every(v=>valid('scale',v));
  viewer.update({opening:opening.value&&ok?values:null});space();
 }
 function space(){
  const size=viewer.scene('opening');room.hidden=!opening.value;
  if(!size){room.textContent=t('Use positive dimensions.','Usa dimensiones positivas.');return}
  function describe(b,box){
   if(!b)return '';
   const free=V.clearance(b,size),fits=free.every(n=>n>=-1e-10)&&b.min[1]>=-1e-10;
   const label=box?(fits?t('The box fits','La caja cabe'):t('The box does not fit','La caja no cabe')):
    fits?t('The model fits','El modelo cabe'):free[1]<0?t('Model crosses the ceiling','El modelo atraviesa el techo'):t('The model does not fit','El modelo no cabe');
   return label+'\n'+free.map((n,i)=>'XYZ'[i]+' '+(n>0?'+':'')+format(n)).join(' · ');
  }
  room.textContent=describe(effective,true)+'\n'+describe(whole,false);
 }
 updateOpening();
 const line=section(ctx,t('Point ruler','Regla entre puntos'));
 toggle(ctx,line,'snap',t('Snap to model units','Ajustar a unidades de modelo'),viewer.scene('snap'),snap=>viewer.update({snap}));
 hint(line,t('Choose a plane and tap two points. Measurements stay on that plane.','Elige un plano y pulsa dos puntos. Las medidas se toman en ese plano.'));
 const ruler=row(line);
 for(const [mode,plane] of [['front','XY'],['side','ZY'],['top','XZ'],['',t('Clear','Limpiar')]])
  button(ruler,plane,()=>{viewer.probe(mode);distance()},'probe-'+(mode||'clear'));
 const dist=el(line,'div','','ed-metrics');dist.dataset.measure='distance';
 function distance(){
  const [a,b]=viewer.scene('points');
  dist.textContent=b?t('Distance','Distancia')+' '+format(Math.hypot(...a.map((x,i)=>x-b[i]))):
   a?t('Select the second point.','Elige el segundo punto.'):viewer.scene('probe')?t('Select the first point.','Elige el primer punto.'):'';
 }
 let include=false;
 toggle(ctx,p,'references',t('Include references in PNG','Incluir referencias en PNG'),include,v=>{include=v});
 button(p,t('Transparent PNG','PNG transparente'),async()=>{
  const blob=await viewer.snapshot(include);
  if(blob)await download(blob);
  else status(t('A visible model is required.','Se necesita un modelo visible.'),true);
 },'capture');
 function show(){
  const b=bounds;
  metrics.textContent=(b?[t('Width × height × depth','Ancho × alto × fondo')+'\n'+triplet([b.width,b.height,b.depth]),
   t('Top Y','Altura máxima')+' '+format(b.max[1])+' · '+t('Scale','Escala')+' '+precision(m.scale),
   b.samples?'≈ '+b.samples+' '+t('samples','muestras'):''].filter(Boolean).join('\n'):
   mode==='sample'?t('Select an animation with matching bones.','Elige una animación con huesos compatibles.'):t('No measurable cubes.','No hay cubos medibles.'))+
   '\n'+t('Configured W × H','Configurada An × Al')+' '+[m.width,m.height].map(format).join(' × ')+
   '\n'+worldLabel(t)+' '+triplet([box.width,box.height,box.width]);
  notes.textContent=[b?.partial?t('Partial or approximate measurement.','Medida parcial o aproximada.'):'',
   b?.min[1]<-1e-10?t('Below ground','Bajo el suelo')+' '+format(-b.min[1]):
   b?.min[1]>1e-10?t('Above ground','Sobre el suelo')+' '+format(b.min[1]):''].filter(Boolean).join(' · ');
  space();
 }
 async function refresh(key,value){
  if(disposed)return;
  if(checks[key]){state[key]=value;checks[key].checked=value;return}
  if(key==='points'){distance();return}
  clearInterval(timer);viewer.cancel();viewer.update({rest:mode==='rest'});
  const epoch=++token;
  if(mode==='sample'){
   metrics.textContent=t('Sampling animation…','Midiendo la animación…');
   const all=await viewer.sample(visibleOnly);
   if(disposed||epoch!==token)return;
   const part=selected<0?all:await viewer.sample(visibleOnly,selected);
   if(disposed||epoch!==token)return;
   whole=all;bounds=part;show();return;
  }
  function read(){
   if(disposed||document.hidden)return;
   const current=mode==='current';
   whole=viewer.read(current,visibleOnly);
   bounds=selected<0?whole:viewer.read(current,visibleOnly,selected);show();
  }
  read();if(mode==='current')timer=setInterval(read,200);
 }
 refresh();
 return {refresh,dispose(){
  disposed=true;clearInterval(timer);viewer.cancel();viewer.probe('');viewer.compare(null);
  viewer.update({rest:false,ruler:false,blocks:false,opening:null,bone:-1,units:1});
 }};
}
