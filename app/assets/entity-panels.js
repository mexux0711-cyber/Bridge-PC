// Superior Bridge · IMe and Hirxs · GPL-3.0
// Entity Designer inspector panels. All path and ID values are local to the
// project. A preview never writes to either pack.
import {animationFor,assign,missingBones,readBytes,image,importLimits} from './entity-project.js';

export const motions=[
 ['idle','Idle','Reposo'],['walk','Walk','Caminar'],['run','Run','Correr'],
 ['attack','Attack','Atacar'],['hurt','Hurt','Herido'],['death','Death','Muerte'],
 ['fly','Fly','Volar'],['swim','Swim','Nadar'],['sit','Sit','Sentarse'],
 ['custom','Custom overlay','Animación superpuesta']
];
const events=[
 ['spawn','Spawn','Aparición'],['movement','Movement','Movimiento'],['idle','Idle','Reposo'],
 ['attack','Attack','Ataque'],['hurt','Hurt','Daño'],['death','Death','Muerte'],
 ['interaction','Interaction','Interacción']
];
// Resource identifiers only, checked against Mojang's 1.26.70.3 pack.
// Other choices come from the user's sound definitions and particle files.
const sounds=['random.orb','random.pop','random.levelup','random.click','note.pling','mob.cat.meow',
 'mob.wolf.bark','mob.wolf.hurt','mob.wolf.death','mob.irongolem.walk','mob.irongolem.hit',
 'mob.irongolem.death','mob.irongolem.throw'];
const particles=['heart_particle','villager_happy','basic_flame_particle','basic_smoke_particle',
 'basic_bubble_particle','basic_crit_particle','basic_portal_particle','water_splash_particle',
 'electric_spark_particle'].map(id=>'minecraft:'+id);
const valid=id=>typeof id==='string'&&/^[\w.:/-]+$/.test(id)&&!id.includes('..');
const unique=items=>[...new Set(items)].filter(valid).sort();

// Avoid multiplying a large project's entire resource index by every slot.
// Search is local, and the selected value remains accessible even if filtered.
function options(ctx,ids,build){
 const {el,p,t,hint}=ctx;
 if(ids.length<=120){build(p,'');return}
 const input=el(el(p,'label','','ed-input'),'input');
 input.type='search';input.placeholder=t('Search project resources','Buscar recursos del proyecto');
 input.setAttribute('aria-label',input.placeholder);
 hint(p,t('Showing up to 120 matches per list.','Se muestran hasta 120 coincidencias por lista.'));
 const rows=el(p,'div');
 const show=()=>{rows.replaceChildren();build(rows,input.value.trim().toLowerCase())};
 input.oninput=show;show();
}
function matches(ids,term,current,base){
 const items=[...base];
 const seen=new Set(base.map(item=>item[0]));
 if(current&&!seen.has(current)){items.push([current,current]);seen.add(current)}
 let count=0;
 for(const id of ids){
  if(seen.has(id)||term&&!id.toLowerCase().includes(term))continue;
  items.push([id,id]);if(++count===120)break;
 }
 return items;
}
function notes(ctx,data){
 for(const {message} of SuperiorEntityResources.limitations(data))ctx.hint(ctx.p,ctx.t(...message));
}
export function animation(ctx){
 const {c,m,p,t,el,button,select,row,hint,remember,render,play,picker}=ctx;
 const create=row(p);
 const source=select(create,'new-motion',t('Start with','Empezar con'),[
  ['empty',t('Empty animation','Animación vacía')],['guide',t('Make it look around','Haz que mire a los lados')],
  ['copy',t('Copy a clip','Copiar una animación')]],'empty',()=>{});
 button(create,t('Create animation','Crear animación'),()=>ctx.animate(source.value,source.value==='copy'?library.value:''),'animation-create','primary');
 picker(p,'animation',t('Import animation','Importar animación'),'animation-import');
 hint(p,t('Choose a clip for each action. Preview plays one clip at a time. Game conditions run in Bedrock.',
  'Elige una animación para cada acción. La vista reproduce una por vez. Las condiciones se evalúan en Bedrock.'));
 const base=[['',t('None','Ninguna')],['@idle',t('Brisa · Idle','Brisa · Reposo')],
  ['@walk',t('Brisa · Walk','Brisa · Caminar')],['@march',t('Golem · March','Gólem · Marcha')]];
 const ids=unique(c.clips.keys()).filter(id=>id.startsWith('animation.'));

 let library;
 options(ctx,ids,(parent,term)=>{
  const other=el(parent,'details');el(other,'summary',t('Project clips & presets','Animaciones del proyecto y preajustes'));
  const list=matches(ids,term,'',base.slice(1));
  library=select(other,'project-clip',t('Source clip','Animación de origen'),list,ids.find(id=>!Object.values(m.animationSlots).includes(id)&&list.some(x=>x[0]===id))||list[0]?.[0],()=>{});
  const tools=row(other);
  button(tools,t('Edit','Editar'),()=>ctx.animate('edit',library.value),'animation-edit');
  button(tools,t('Copy a clip','Copiar una animación'),()=>ctx.animate('copy',library.value),'animation-copy');
  source.onchange=()=>{if(source.value==='copy'){other.open=true;library.focus()}};

  for(const [slot,en,es] of motions){
   const card=el(parent,'div','','ed-control'),current=m.animationSlots[slot]||'';
   const label=t(en,es);
   const candidates=m.imports?.choices?.[slot];
   const choices=matches(ids,term,current,base);
   if(candidates)choices.unshift(['?',t('Choose a match','Elige una opción')],...candidates.map(id=>[id,id]));
   const input=select(card,slot,label,choices,candidates?'?':current,value=>{
    if(value==='?')return;
    remember();assign(m,slot,value);render(true);play(slot);
   });
   if(candidates)input.options[0].disabled=true;
   if(!current)continue;
   const clip=animationFor(c,current);
   if(!clip){
    hint(card,t('Clip unavailable. External controllers cannot be previewed.',
     'Animación no disponible. No se pueden previsualizar controladores externos.'));
    continue;
   }
   const tools=row(card);
   button(tools,t('Preview','Ver'),()=>play(slot),'play-'+slot);
   button(tools,t('Edit','Editar'),()=>ctx.animate('edit',current,slot),'edit-'+slot);
   const items=Object.keys(clip.bones||{});
   const duration=Number.isFinite(clip.animation_length)?clip.animation_length+' s · ':'';
   el(tools,'span',duration+items.length+t(' bones',' huesos'),'ed-hint');
   const missing=missingBones(c,m,current);
   if(missing.length){
    const alert=el(card,'div',t('Missing bones','Faltan huesos')+' · '+missing.join(', '),'ed-alert');
    hint(alert,t('This clip stays assigned. Select a different clip or None to remove it.',
     'Se conserva la asignación. Elige otra animación o Ninguna para quitarla.'));
   }
  }
 });
 notes(ctx,{animationSlots:m.animationSlots});
}
export function effects(ctx){
 const {c,m,p,t,el,button,select,row,hint,remember,render,previewAudio,status}=ctx;
 hint(p,t('Effects start when the entity enters a state. Only sound files in your project can be played here.',
  'Los efectos se activan al entrar en un estado. Aquí solo se reproducen archivos de audio del proyecto.'));
 const sound=unique([...c.sounds.keys(),...sounds]),particle=unique([...c.particles,...particles]);
 options(ctx,[...sound,...particle],(parent,term)=>{
  for(const [slot,en,es] of events){
   const card=el(parent,'div','','ed-control');
   el(card,'b',t(en,es));
   const effect=m.effects[slot]||{};
   function picker(type,items,label){
    const current=effect[type]||'';
    select(card,type+'_'+slot,label,matches(items,term,current,[['',t('None','Sin efecto')]]),current,value=>{
     if(current===value)return;
     remember();
     const next={...effect};
     if(value)next[type]=value;else delete next[type];
     if(type==='sound')delete next.volume;
     if(next.sound||next.particle)m.effects[slot]=next;else delete m.effects[slot];
     render(true);
    });
   }
   picker('sound',sound,t('Sound','Sonido'));
   if(effect.sound&&c.sounds.has(effect.sound)){
    const level=el(card,'label','','ed-input');
    const caption=el(level,'span',t('Volume · original','Volumen · original'));
    const volume=el(level,'input');volume.type='range';volume.min=0.01;volume.max=1;volume.step=0.01;
    volume.value=effect.volume??1;volume.dataset.field='volume_'+slot;
    const show=()=>{caption.textContent=t('Volume','Volumen')+' · '+Math.round(+volume.value*100)+'%'};
    if(effect.volume!=null)show();
    volume.oninput=()=>{remember('volume_'+slot);effect.volume=+volume.value;show()};
    hint(card,t('Adjusting volume makes a separate sound definition.','Cambiar el volumen crea una definición independiente.'));
    button(row(card),t('Listen','Escuchar'),async()=>{
     try{await previewAudio(effect.sound,effect.volume)}
     catch{status(t('Cannot play the project sound.','No se pudo reproducir el sonido del proyecto.'),true)}
    },'listen-'+slot);
   }
   picker('particle',particle,t('Particle','Partícula'));
   if(slot==='interaction'&&!m.interact)
    hint(card,t('Enable item interaction to use this effect.','Activa la interacción con objetos para usar este efecto.'));
  }
 });
 notes(ctx,{effects:m.effects});
}

// A small original pixel swatch shows both colors without packing vanilla art.
function swatch(canvas,base,spots){
 const ctx=canvas.getContext('2d');
 const rows=['.....oooooo.....','....obbbssbo....','...obbbsssbbo...',
  '...obbbbbbbbo...','..obssbbbbbbbo..','..obsssbbbbsbo..',
  '.obbssbbbbssbbo.','.obbbbbbbbbbbbo.','.obbbbbssbbbbbo.',
  '.obsbbbsssbbbbo.','.obssbbbbsbssbo.','..obbbbbbbbsso..',
  '...obbbbbbbbo...','....oooooooo....'];
 ctx.clearRect(0,0,16,16);
 rows.forEach((line,y)=>[...line].forEach((v,x)=>{
  if(v==='.')return;
  ctx.fillStyle=v==='o'?'#343545':v==='s'?spots:base;
  ctx.fillRect(x,y+1,1,1);
  if(v!=='o'){
   ctx.fillStyle=x<5&&y<7?'#fff3':y>10||x>11?'#0002':'#0000';ctx.fillRect(x,y+1,1,1);
  }
 }));
}
function removePending(c,m){
 if(!m.eggImage)return;
 const path='RP/'+m.eggImage+'.png';
 if(/^RP\/textures\/items\/[a-z0-9_]+\.png$/.test(path)&&m.texture!==m.eggImage&&!m.variants.includes(m.eggImage))
  c.added.delete(path);
 delete m.eggImage;
}
function atlasName(c,m,file,atlas){
 const slug=CreationFiles.slug(m.slug||file.name.slice(0,-4)).slice(0,45)||'entity';
 const stem=(CreationFiles.slug(m.namespace).slice(0,25)||'studio')+'_'+slug+'_egg';
 const taken=new Set([...c.handles.keys(),...c.added.keys()].map(k=>k.toLowerCase()));
 let name=stem;
 for(let i=1;Object.hasOwn(atlas,name)||taken.has('rp/textures/items/'+name+'.png');i++)name=stem+'_'+i;
 return name;
}
async function showIcon(c,canvas,resource){
 if(Array.isArray(resource))resource=resource[0];
 if(resource&&typeof resource==='object')resource=resource.path;
 if(typeof resource!=='string'||!resource.startsWith('textures/')||!valid(resource))return false;
 const path='RP/'+resource.replace(/\.png$/i,'')+'.png';
 try{
  const bytes=await readBytes(c,path);
  if(!bytes)return false;
  const source=await image(bytes);
  if(!canvas.isConnected)return true;
  canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d'),size=Math.max(source.width,source.height);
  const w=96*source.width/size,h=96*source.height/size;
  ctx.imageSmoothingEnabled=false;ctx.drawImage(source,(96-w)/2,(96-h)/2,w,h);
  return true;
 }catch{return false}
}
export function egg(ctx){
 const {c,m,p,t,el,button,textInput,select,row,hint,remember,render,status}=ctx;
 const label=el(p,'label','','ed-toggle');
 el(label,'span',t('Enable spawn egg','Activar huevo generador'));
 const enabled=el(label,'input');
 enabled.type='checkbox';enabled.checked=!!m.spawnable;enabled.dataset.field='spawnable';
 enabled.onchange=()=>{remember();m.spawnable=enabled.checked;render()};
 if(!m.spawnable){
  hint(p,t('Enable the egg to edit its name and icon.','Activa el huevo para editar su nombre e icono.'));
  return;
 }
 const name=textInput(p,'eggName',t('Egg name','Nombre del huevo'),m.eggName,value=>{
  remember('eggName');m.eggName=value;
 });
 name.placeholder=t('Spawn ','Generar ')+(m.name||m.slug);
 const atlas=c.docs.get('RP/textures/item_texture.json')?.texture_data||{};
 const keys=Object.keys(atlas).filter(k=>/^[\w.:-]+$/.test(k)&&!k.includes('..')).sort();
 const card=el(p,'div','','ed-control'),sample=row(card);
 const canvas=el(sample,'canvas','','ed-egg');
 canvas.width=canvas.height=16;
 canvas.setAttribute('aria-label',t('Egg preview','Vista del huevo'));
 if(!m.eggTexture){
  hint(sample,t('Approximate color preview','Muestra aproximada de colores'));
  const refresh=()=>swatch(canvas,m.eggBase,m.eggOverlay);
  for(const [id,label] of [['eggBase',t('Base color','Color de base')],['eggOverlay',t('Spot color','Color de las manchas')]]){
   textInput(card,id,label,m[id],value=>{remember(id);m[id]=value;refresh()},'color');
  }
  refresh();
 }else{
  hint(sample,m.eggTexture);
  const path=m.eggImage||atlas[m.eggTexture]?.textures;
  showIcon(c,canvas,path).then(ok=>{
   if(ok||!canvas.isConnected)return;
   canvas.hidden=true;hint(sample,t('No local PNG preview.','No hay un PNG local para mostrar.'));
  });
 }
 options(ctx,keys,(parent,term)=>{
  const colors=['',t('Use colors','Usar colores')];
  select(parent,'eggTexture',t('Item atlas','Atlas de objetos'),matches(keys,term,m.eggTexture,[colors]),m.eggTexture,id=>{
   if(id===m.eggTexture)return;
   remember();removePending(c,m);m.eggTexture=id;render(true);
  });
 });
 const input=el(p,'input');input.type='file';input.accept='image/png,.png';input.hidden=true;input.dataset.field='eggFile';
 const tools=row(p);
 if(globalThis.SBLibrary)button(tools,t('Library','Biblioteca'),async()=>{
  const [file]=await SBLibrary.pickFiles('texture');
  if(file&&input.isConnected)await importEgg(file);
 },'egg-library');
 const choose=button(tools,t('Import egg PNG','Importar PNG del huevo'),()=>{input.accept='image/png,.png';input.click()},'egg-import');
 const all=button(tools,t('All files','Todos los archivos'),()=>{input.removeAttribute('accept');input.click()},'egg-import-all');
 input.oncancel=()=>status(t('Selection cancelled.','Selección cancelada.'));
 input.onchange=async()=>{
  const file=input.files?.[0];input.value='';return importEgg(file);
 };
 async function importEgg(file){
  if(!file||!input.isConnected)return;
  choose.disabled=all.disabled=true;
  try{
   if(!/\.png$/i.test(file.name)||!ScriptFiles.valid(file.name)||file.name.includes('/')){
    status(t('Choose a compatible file.','Elige un archivo compatible.')+' · PNG',true);return;
   }
   const max=importLimits().png;
   if(file.size>max){status(t('File too large.','Archivo demasiado grande.')+' · '+max/1048576+' MiB',true);return}
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(bytes.length!==file.size){status(t('The file was not read completely.','No se leyó el archivo completo.'),true);return}
   await image(bytes);
   if(!input.isConnected)return;
   const key=atlasName(c,m,file,atlas);
   remember();removePending(c,m);
   m.eggTexture=key;m.eggImage='textures/items/'+key;
   c.added.set('RP/'+m.eggImage+'.png',bytes);
   render();
  }catch(e){
   if(input.isConnected)status(e.entity?e.message:t('Unable to load that PNG.','No se pudo leer el PNG.'),true);
  }finally{choose.disabled=all.disabled=false}
 };
 hint(p,t('A new PNG gets its own atlas entry when saved. Choosing colors or an existing icon discards a pending egg import.',
  'Al guardar, el PNG nuevo tendrá su propia entrada en el atlas. Si eliges colores o un icono existente, se descarta la importación pendiente del huevo.'));
}
