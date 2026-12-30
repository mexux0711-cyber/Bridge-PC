// Superior Bridge • IMe and Hirxs • GPL-3.0
// Resource generation and diagnostics are independent of the editor and DOM.
(() => {
'use strict'
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const entries=v=>object(v)?Object.entries(v):[]
const list=v=>Array.isArray(v)?v:[]
const str=v=>typeof v==='string'&&v.trim().length>0
const has=(o,k)=>object(o)&&Object.prototype.hasOwnProperty.call(o,k)
const vector=(v,n=3)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const issue=(level,en,es)=>({level,message:[en,es]})
const clientKey='minecraft:client_entity',serverKey='minecraft:entity',geoKey='minecraft:geometry'
const textureSize=64

function invalid(field){
 const messages=['Check the resource field · '+field,'Revisa el campo de recursos · '+field]
 throw Object.assign(Error(globalThis.SBEntities?.text?.(...messages)??messages[0]),{entity:true})
}
function parts(id){
 if(!str(id)||!/^(?!minecraft:)[a-z0-9_][a-z0-9_.-]*:[a-z0-9_][a-z0-9_.-]*$/.test(id)||id.includes('..'))
  invalid('identifier')
 return id.split(':')
}
function requireValue(value,pattern,field){
 if(!str(value)||!pattern.test(value)||value.includes('..'))invalid(field)
 return value
}
const assetPath=value=>requireValue(value,/^textures\/(?:[a-zA-Z0-9_][a-zA-Z0-9_.-]*\/)*(?![^/]+\.(?:png|tga|jpg)$)[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/i,'textures/')

function variantMetadata({id,variants=[]}){
 const [ns]=parts(id)
 if(!Array.isArray(variants))invalid('variants')
 const component_groups={},events={}
 if(variants.length){
  const randomize=[]
  for(let i=0;i<=variants.length;i++){
   const key=ns+':bridge_variant_'+i
   component_groups[key]={'minecraft:variant':{value:i}}
   randomize.push({weight:1,add:{component_groups:[key]}})
  }
  events['minecraft:entity_spawned']={randomize}
 }
 return {component_groups,events}
}

// Evaluate the first matching motion. A state can switch directly to a
// higher-priority state, or leave for a lower one when its own test stops.
const tests={
 death:'!query.is_alive',
 hurt:'query.is_alive && query.hurt_time > 0.0',
 attack:'query.is_alive && ((variable.attack_time ?? 0.0) > 0.0 || query.is_delayed_attacking)',
 sit:'query.is_alive && query.is_sitting',
 swim:'query.is_alive && (query.is_swimming || query.is_in_water)',
 fly:'query.is_alive && !query.is_on_ground && !query.is_in_water',
 run:'query.is_alive && query.is_moving && (query.is_sprinting || query.ground_speed > 4.0)',
 walk:'query.is_alive && query.is_moving',
 idle:'query.is_alive && !query.is_moving'
}
function motionController(slots){
 const choices=Object.keys(tests).filter(key=>slots[key])
 const states={default:{transitions:choices.map(key=>({[key]:tests[key]}))}}
 for(const [i,key] of choices.entries()){
  const done='!('+tests[key]+')'
  const transitions=choices.flatMap((next,j)=>i===j?[]:
   [{[next]:i<j?done+' && ('+tests[next]+')':tests[next]}])
  transitions.push({default:done})
  states[key]={animations:[key],transitions,blend_transition:key==='death'?0:0.1}
 }
 return {initial_state:'default',states}
}
function build({id,geometry,texture,variants=[],animationSlots={},effects={},egg}){
 const [ns,slug]=parts(id),name=ns+'.'+slug
 if(!Array.isArray(variants))invalid('variants')
 if(!object(animationSlots))invalid('animations')
 if(!object(effects))invalid('sound_effects / particle_effects')
 const renderId='controller.render.'+name
 const description={
  identifier:id,materials:{default:'entity_alphatest'},textures:{default:assetPath(texture)},
  geometry:{default:requireValue(geometry,/^geometry\.[\w.:/-]+$/,'geometry')},
  render_controllers:[renderId]
 }
 if(egg){
  const color=v=>requireValue(v,/^#[a-f\d]{6}$/i,'#RRGGBB')
  description.spawn_egg=egg.texture?
   {texture:requireValue(egg.texture,/^[\w.:-]+$/,'spawn_egg.texture')}:
   {base_color:color(egg.base),overlay_color:color(egg.overlay)}
 }
 const render={geometry:'Geometry.default',materials:[{'*':'Material.default'}],textures:['Texture.default']}
 if(variants.length){
  variants.forEach((path,i)=>{description.textures['variant_'+(i+1)]=assetPath(path)})
  render.arrays={textures:{'Array.skins':Object.keys(description.textures).map(key=>'Texture.'+key)}}
  render.textures=['Array.skins[query.variant]']
 }
 const files={
  ['RP/entity/'+slug+'.entity.json']:{format_version:'1.10.0',[clientKey]:{description}},
  ['RP/render_controllers/'+slug+'.render_controllers.json']:{
   format_version:'1.8.0',render_controllers:{[renderId]:render}}
 }
 const controllers={},animations={},animate=[]
 function attach(alias,stateMachine){
  const key='controller.animation.'+name+'.'+alias
  controllers[key]=stateMachine
  animations[alias]=key
  animate.push(alias)
 }
 for(const slot of [...Object.keys(tests),'custom']){
  const value=animationSlots[slot]
  if(value)animations[slot]=requireValue(value,/^(?:controller\.)?animation\.[\w.:/-]+$/,slot)
 }
 if(Object.keys(tests).some(k=>animations[k]))attach('bridge_motion',motionController(animations))
 if(animations.custom)animate.push({custom:'query.is_alive'})
 // Keep feedback independent of selected skeletal animations. Sound and
 // particle aliases are resolved by Bedrock on entry to each active state.
 const triggers={spawn:'query.is_alive',movement:tests.walk,idle:tests.idle,
  attack:tests.attack,hurt:tests.hurt,death:tests.death,
  interaction:"query.is_alive && query.property('"+ns+":bridge_interaction')"}
 for(const [slot,condition] of entries(triggers)){
  const value=effects[slot]
  if(!value?.sound&&!value?.particle)continue
  const alias='bridge_'+slot,active={}
  for(const type of ['sound','particle'])if(value[type]){
   const key=type+'_effects'
   if(!description[key])description[key]={}
   description[key][alias]=requireValue(value[type],/^[\w.:/-]+$/,key+'.'+slot)
   active[key]=[{effect:alias}]
  }
  if(slot!=='spawn')active.transitions=[{default:'!('+condition+')'}]
  attach('bridge_fx_'+slot,{initial_state:'default',states:{default:{transitions:[{active:condition}]},active}})
 }
 if(animate.length){description.animations=animations;description.scripts={animate}}
 if(Object.keys(controllers).length)files['RP/animation_controllers/'+slug+'.animation_controllers.json']={
  format_version:'1.10.0',animation_controllers:controllers}
 return files
}

function limitations({animationSlots={},effects={},variants=[]}={}){
 const result=[],on=k=>animationSlots[k]||effects[k]?.sound||effects[k]?.particle
 const note=(en,es)=>result.push(issue('suggestion',en,es))
 if(variants.length)note('Skins are chosen at spawn. Breeding and custom spawn events may need their own variant selection.',
  'La textura se elige al aparecer. La cría y los eventos de aparición personalizados pueden requerir su propia selección.')
 if(on('run'))note('Run activates while sprinting or above 4 blocks per second.',
  'Correr se activa al esprintar o al superar 4 bloques por segundo.')
 if(on('fly')||on('swim')||on('sit'))note('Flight also matches jumps and falls. Swimming uses water contact. Sitting needs a sitting behavior.',
  'Volar incluye saltos y caídas. Nadar usa el contacto con el agua. Sentarse requiere un comportamiento compatible.')
 if(on('attack'))note('Attack follows swing progress or delayed attacks. Configure combat in the behavior pack.',
  'Atacar sigue el movimiento del golpe o un ataque retardado. Configura el combate en el pack de comportamiento.')
 if(on('hurt')||on('death'))note('Damage and death use short game states. Long animations may be cut off.',
  'El daño y la muerte duran poco en el juego. Las animaciones largas pueden cortarse.')
 if(on('custom'))note('The custom animation layers over the other poses while alive.',
  'La animación personalizada se suma a las demás poses mientras la entidad vive.')
 if(on('spawn'))note('Spawn plays on client load and may repeat after reloading. Choose a one-shot particle.',
  'La aparición se reproduce al cargar el cliente y puede repetirse al recargar. Elige una partícula de una sola emisión.')
 if(on('interaction'))note('Enable interaction in the behavior pack to sync the effect. Repeated uses during its two-second timer share one activation.',
  'Activa la interacción en el pack de comportamiento para sincronizar el efecto. Los usos durante los dos segundos del temporizador comparten una activación.')
 if(on('movement')||effects.idle?.sound||effects.idle?.particle)note('Movement and idle effects start on state entry. They do not trigger on every step.',
  'Los efectos de movimiento y reposo se activan al entrar en ese estado, una vez por transición.')
 return result
}
// Brisa. Each cuboid shares its dimensions and atlas placement with paint().
// Reused parts are intentionally mirrored using the same painted pixels.
const partsUV={
 head:[0,0,10,8,8],muzzle:[36,0,6,3,2],nose:[53,0,2,1,1],
 body:[0,16,8,7,11],foot:[40,16,3,5,3],
 ear:[40,25,3,6,2],tip:[52,25,2,4,2],feather:[52,18,3,2,2],
 tail:[0,35,4,4,7],brush:[23,35,5,5,4],ruff:[0,48,9,6,3],charm:[25,48,2,2,1]
}
function model(identifier){
 function cube(label,origin){
  const [u,v,...size]=partsUV[label]
  return {origin,size,uv:[u,v]}
 }
 const bones=[
  {name:'root',pivot:[0,0,0]},
  {name:'body',parent:'root',pivot:[0,7,0],cubes:[
   cube('body',[-4,4,-5]),cube('ruff',[-4.5,4.5,-6]),cube('charm',[-1,4,-7])]},
  {name:'head',parent:'body',pivot:[0,9,-4],cubes:[
   cube('head',[-5,7,-11]),cube('muzzle',[-3,7.5,-13]),cube('nose',[-1,9.55,-13.75])]},
  {name:'tail',parent:'body',pivot:[0,8,5],cubes:[
   cube('tail',[-2,6,5]),cube('brush',[-2.5,5.5,11.5])]}
 ]
 for(const [side,s] of [['left',1],['right',-1]]){
  const at=(x,w)=>s*x-(s<0?w:0)
  bones.push({name:side+'_ear',parent:'head',pivot:[s*3.5,14,-6],cubes:[
   cube('ear',[at(2.5,3),13.5,-7]),cube('tip',[at(5.5,2),17,-7]),
   cube('feather',[at(5.5,3),15,-7])]})
  for(const [end,z] of [['front',-3.5],['back',4]])bones.push({
   name:side+'_'+end,parent:'root',pivot:[s*2.25,4.5,z],cubes:[cube('foot',[at(0.75,3),0,z-1.5])]})
 }
 return {description:{identifier,texture_width:textureSize,texture_height:textureSize,
  visible_bounds_width:2.5,visible_bounds_height:2,visible_bounds_offset:[0,0.6,0]},bones}
}

function paint(ctx){
 const shade='#34748b',fur='#56acb3',sun='#8ddacb',mint='#b1efda',cream='#fff2cf',
  white='#fffbec',pink='#f69582',gold='#ffbf50',ink='#19344a'
 function rect(color,...pos){ctx.fillStyle=color;ctx.fillRect(...pos)}
 function wrap(label,top,side,bottom){
  const [u,v,w,h,d]=partsUV[label]
  rect(top,u+d,v,w,d)
  rect(bottom,u+d+w,v,w,d)
  rect(side,u,v+d,2*(d+w),h)
  rect(bottom,u,v+d+h-1,2*(d+w),1)
 }
 // Fill the padding as well, to limit color bleeding at lower mip levels.
 rect(fur,0,0,textureSize,textureSize)
 wrap('body',sun,fur,mint)
 for(const x of [0,19]){
  rect(shade,x,27,11,1)
  for(const dx of [2,6,8])rect(sun,x+dx,28,2,dx===6?3:2)
  rect(cream,x,32,11,2)
 }
 wrap('head',sun,fur,cream)
 rect(sun,10,8,6,2);rect(mint,12,8,2,3)
 rect(cream,0,13,36,3);rect(cream,10,12,6,1)
 for(const x of [9,15]){
  rect(ink,x,10,2,3);rect(white,x,10,1,1);rect(shade,x+1,12,1,1)
  rect(pink,x===9?8:16,13,2,1)
 }
 wrap('muzzle',white,cream,'#ebcca2')
 wrap('nose',shade,ink,ink)
 wrap('foot',shade,fur,cream)
 rect(cream,40,22,12,2);rect(white,44,22,1,2)
 wrap('ear',sun,fur,shade);rect(pink,42,28,3,3);rect(cream,43,29,1,2)
 wrap('feather',mint,sun,cream);wrap('tip',cream,mint,sun)
 wrap('tail',sun,fur,shade);wrap('brush',white,cream,'#ebcca2')
 for(const x of [0,11])rect(sun,x+2,42,3,2)
 wrap('ruff',white,cream,mint);wrap('charm',cream,gold,'#db7a35');rect(white,26,49,1,1)
}

function motions(){
 function frames(length,...poses){
  return Object.fromEntries(poses.map((pose,i)=>[(length*i/(poses.length-1)).toFixed(2),pose]))
 }
 const idle={loop:true,animation_length:3,bones:{
  body:{position:frames(3,[0,0,0],[0,0.25,0],[0,0,0])},
  head:{rotation:frames(3,[0,0,0],[-3,-6,3],[1,-4,0],[2,4,-2],[0,0,0])},
  tail:{rotation:frames(3,[25,-12,0],[19,0,0],[25,12,0],[32,0,0],[25,-12,0])}
 }}
 const walk={loop:true,animation_length:0.8,bones:{
  body:{position:frames(0.8,[0,0,0],[0,0.35,0],[0,0,0],[0,0.35,0],[0,0,0])},
  head:{rotation:frames(0.8,[-3,0,-2],[2,0,0],[-3,0,2],[2,0,0],[-3,0,-2])},
  tail:{rotation:frames(0.8,[20,-9,0],[30,0,0],[20,9,0],[30,0,0],[20,-9,0])}
 }}
 for(const [side,s] of [['left',1],['right',-1]]){
  idle.bones[side+'_ear']={rotation:frames(3,[0,0,0],[2,0,0],[0,0,0],[-6,0,s*10],[0,0,0])}
  walk.bones[side+'_ear']={rotation:frames(0.8,[0,0,0],[-6,0,s*6],[0,0,0],[-6,0,s*6],[0,0,0])}
  for(const [end,d] of [['front',s],['back',-s]]){
   const step=[23*d,0,0],back=[-23*d,0,0],zero=[0,0,0],lift=[0,0.65,0]
   walk.bones[side+'_'+end]={rotation:frames(0.8,step,zero,back,zero,step),
    position:frames(0.8,zero,d<0?lift:zero,zero,d>0?lift:zero,zero)}
  }
 }
 return {idle,walk}
}
function validateGeometry(geo){
 const result=[],desc=geo?.description,bones=list(geo?.bones),byName=new Map()
 const report=(level,path,en,es)=>result.push(issue(level,path+' · '+en,path+' · '+es))
 const error=(path,en,es)=>report('error',path,en,es)
 const warn=(path,en,es)=>report('warning',path,en,es)
 if(!str(desc?.identifier)||!/^geometry\.[^\s]+$/.test(desc.identifier))
  error('description.identifier','Use a geometry.* identifier.','Usa un identificador geometry.*.')
 const width=desc?.texture_width,height=desc?.texture_height
 if(width===undefined||height===undefined)
  warn('description','Specify texture_width and texture_height to check UVs.','Indica texture_width y texture_height para comprobar las UV.')
 for(const key of ['texture_width','texture_height'])if(has(desc,key)&&(!Number.isInteger(desc[key])||desc[key]<=0))
  error('description.'+key,'Use a positive integer.','Usa un entero positivo.')
 for(const key of ['visible_bounds_width','visible_bounds_height'])if(has(desc,key)&&(!Number.isFinite(desc[key])||desc[key]<=0))
  warn('description.'+key,'Check visibility bounds.','Revisa los límites de visibilidad.')
 function xyz(obj,key,path,required=false){
  if(!required&&!has(obj,key))return true
  if(vector(obj?.[key]))return true
  error(path+'.'+key,'Use three finite numbers [x, y, z].','Usa tres números finitos [x, y, z].')
  return false
 }
 xyz(desc,'visible_bounds_offset','description')
 function transforms(obj,path){
  xyz(obj,'pivot',path);xyz(obj,'rotation',path)
  if(has(obj,'inflate')&&!Number.isFinite(obj.inflate))error(path+'.inflate','Use a number.','Usa un número.')
  if(has(obj,'mirror')&&typeof obj.mirror!=='boolean')error(path+'.mirror','Use true or false.','Usa true o false.')
 }
 function uvBox(path,uv,span){
  if(!vector(uv,2)||!vector(span,2)){
   error(path,'Use two numbers for uv and uv_size.','Usa dos números para uv y uv_size.')
   return
  }
  // Negative uv_size is valid, e.g. when a face has been flipped.
  if(uv.some((v,i)=>{
   const limit=i?height:width
   return Math.min(v,v+span[i])<0||Number.isFinite(limit)&&Math.max(v,v+span[i])>limit
  }))
   warn(path,'The UV area extends outside the texture.','El área UV se sale de la textura.')
 }
 function cubeCheck(cube,path){
  if(!object(cube))return error(path,'Expected a cube.','Se esperaba un cubo.')
  transforms(cube,path)
  xyz(cube,'origin',path,true)
  if(!xyz(cube,'size',path,true))return
  const [x,y,z]=cube.size
  if(cube.size.some(n=>n<0))error(path+'.size','Use non-negative dimensions.','Usa dimensiones no negativas.')
  if(cube.size.filter(n=>n===0).length>1)warn(path+'.size','This cube has no visible face.','Este cubo no tiene caras visibles.')
  if(!has(cube,'uv'))return warn(path,'Check missing cube UVs.','Revisa las UV ausentes del cubo.')
  if(Array.isArray(cube.uv))return uvBox(path+'.uv',cube.uv,[2*(x+z),y+z])
  if(!object(cube.uv))return error(path+'.uv','Expected box or face UVs.','Se esperan UV por caja o por cara.')
  const sizes={north:[x,y],south:[x,y],east:[z,y],west:[z,y],up:[x,z],down:[x,z]}
  if(!Object.keys(cube.uv).length)warn(path+'.uv','No faces will be drawn.','No se dibujará ninguna cara.')
  for(const [key,f] of entries(cube.uv)){
   const p=path+'.uv.'+key
   if(!has(sizes,key)){warn(p,'Unknown face name.','Nombre de cara desconocido.');continue}
   if(has(f,'uv_rotation')&&![0,90,180,270].includes(f.uv_rotation))
    error(p+'.uv_rotation','Use 0, 90, 180 or 270 degrees.','Usa 0, 90, 180 o 270 grados.')
   uvBox(p,f?.uv,has(f,'uv_size')?f.uv_size:sizes[key])
  }
 }
 if(!bones.length)error('bones','Provide an array of bones.','Añade una lista de huesos.')
 let hasMesh=false
 for(const [i,bone] of bones.entries()){
  const path='bones['+i+']'
  if(!object(bone)){error(path,'Expected a bone.','Se esperaba un hueso.');continue}
  const name=bone.name,label=path+(str(name)?' ('+name+')':'')
  if(!str(name))error(path+'.name','Name this bone.','Asigna un nombre al hueso.')
  else if(byName.has(name.toLowerCase()))error(label,'Duplicate bone name.','Nombre de hueso duplicado.')
  else byName.set(name.toLowerCase(),bone)
  if(has(bone,'parent')&&!str(bone.parent))error(label+'.parent','Use a bone name.','Usa el nombre de un hueso.')
  transforms(bone,label)
  if(has(bone,'cubes')&&!Array.isArray(bone.cubes))error(label+'.cubes','Expected an array.','Se esperaba una lista.')
  if(bone.poly_mesh||list(bone.texture_meshes).length||list(bone.cubes).length)hasMesh=true
  for(const [j,cube] of list(bone.cubes).entries())cubeCheck(cube,label+'.cubes['+j+']')
  for(const [loc,value] of entries(bone.locators)){
   const p=label+'.locators.'+loc
   if(Array.isArray(value))xyz(bone.locators,loc,label+'.locators')
   else {xyz(value,'offset',p,true);xyz(value,'rotation',p)}
  }
 }
 if(bones.length&&!hasMesh)warn('bones','No cubes or mesh to render.','No hay cubos ni malla que mostrar.')
 // Iterative parent walk, including disconnected chains and self-parenting.
 const checked=new Set()
 for(const name of byName.keys()){
  let next=name
  const chain=new Set()
  while(byName.has(next)&&!checked.has(next)){
   if(chain.has(next)){error(next,'Cycle in bone hierarchy.','Ciclo en la jerarquía de huesos.');break}
   chain.add(next)
   const parent=byName.get(next).parent
   if(!str(parent))break
   if(!byName.has(parent.toLowerCase()))error(next+'.parent','Missing parent '+parent+'.','Falta el hueso padre '+parent+'.')
   next=parent.toLowerCase()
  }
  for(const key of chain)checked.add(key)
 }
 return result
}
const imageExt=/\.(png|tga|jpe?g)$/i
const fields={animations:'animation',animation_controllers:'controller',render_controllers:'render',sound_definitions:'sound'}
const refs=v=>list(v).flatMap(x=>str(x)?[x]:entries(x).map(([k])=>k))
function atlasPaths(v){
 const result=[],queue=[v]
 while(queue.length){
  const item=queue.pop()
  if(str(item))result.push(item)
  else if(str(item?.path))result.push(item.path)
  else for(const next of Array.isArray(item)?item:list(item?.variations))queue.push(next)
 }
 return result
}
// Index definitions by ID, independently of paths, file order or how many
// entries a compiler chooses to put into one file.
function inventory(files,add){
 const db={entity:new Map(),client:new Map(),geometry:new Map(),animation:new Map(),
  controller:new Map(),render:new Map(),sound:new Map(),particle:new Map(),texture:new Map(),egg:new Map()}
 for(const [path,doc] of files){
  function put(kind,id,data,legacy=false){
   if(!str(id)){
    add?.(path,'error','Missing '+kind+' identifier.','Falta el identificador de '+kind+'.')
    return
   }
   const prior=db[kind].get(id)
   if(prior){
    const level=kind==='client'&&data?.description?.min_engine_version!==prior.data?.description?.min_engine_version?'warning':'error'
    add?.(path,level,'Duplicate '+id+' in '+prior.path+'.','Identificador duplicado '+id+' en '+prior.path+'.')
   }else db[kind].set(id,{path,data,legacy})
  }
  if(path.startsWith('RP/textures/')&&imageExt.test(path)){
   put('texture',path.slice(3).replace(imageExt,''),null)
   continue
  }
  if(!object(doc))continue
  if(path.startsWith('BP/entities/')){
   put('entity',doc[serverKey]?.description?.identifier,doc[serverKey])
   continue
  }
  if(!path.startsWith('RP/'))continue
  if(path.startsWith('entity/',3))put('client',doc[clientKey]?.description?.identifier,doc[clientKey])
  if(path.startsWith('models/entity/',3)){
   for(const g of list(doc[geoKey]))put('geometry',g?.description?.identifier,g)
   for(const [id,g] of entries(doc))if(id.startsWith('geometry.'))put('geometry',id,g,true)
  }
  for(const [field,kind] of entries(fields))for(const [id,data] of entries(doc[field]))put(kind,id,data)
  if(doc.particle_effect)put('particle',doc.particle_effect.description?.identifier,doc.particle_effect)
  if(path==='RP/textures/item_texture.json')for(const [id,data] of entries(doc.texture_data))put('egg',id,data)
 }
 return db
}

function inspect(files){
 const result=[]
 function add(path,level,en,es){result.push({path,...issue(level,en,es)})}
 const db=inventory(files,add)
 for(const [id,{path,data,legacy}] of db.geometry){
  if(legacy)continue
  for(const {level,message} of validateGeometry(data))add(path,level,id+' · '+message[0],id+' · '+message[1])
 }
 for(const [id,{path,data}] of db.animation){
  if(!object(data)||has(data,'bones')&&!object(data.bones))
   add(path,'error',id+' · Check animation and bone definitions.',id+' · Revisa la animación y las definiciones de huesos.')
  if(has(data,'animation_length')&&(!Number.isFinite(data.animation_length)||data.animation_length<0))
   add(path,'error',id+' · Use a non-negative length in seconds.',id+' · Usa una duración no negativa en segundos.')
 }
 for(const [id,{path,data}] of db.controller){
  const first=data?.initial_state??'default'
  if(!str(first)||!has(data?.states,first))add(path,'error',id+' · Check the initial state.',id+' · Revisa el estado inicial.')
  for(const [key,state] of entries(data?.states))for(const next of refs(state?.transitions)){
   if(!has(data.states,next))add(path,'error',id+' · '+key+' → missing state '+next+'.',id+' · '+key+' → falta el estado '+next+'.')
  }
 }
 for(const [id,{path}] of db.entity)if(!id.startsWith('minecraft:')&&!db.client.has(id))
  add(path,'warning','Check RP/entity for a client matching '+id+'.','Busca en RP/entity el cliente que corresponde a '+id+'.')
 for(const [id,{path,data}] of db.client){
  const d=data.description,ns=id.split(':')[0],bp=db.entity.get(id)?.data
  if(!bp&&ns!=='minecraft')add(path,'warning','Check BP/entities for behavior matching '+id+'.','Busca en BP/entities el comportamiento que corresponde a '+id+'.')
  const names=new Set(),aliases=new Set(),missing=new Set(),renders=new Set()
  // Local pack checks cannot establish that a resource is absent in vanilla
  // or in another active pack. Only malformed references are definitive.
  function resolve(kind,key,where,from=path){
   if(!str(key)){
    add(from,'error',where+' · Enter a resource ID or path.',where+' · Indica un identificador o una ruta.')
    return
   }
   const match=db[kind].get(key)
   if(match)return match
   if(missing.has(kind+'/'+key)||kind==='render'&&key==='controller.render.default')return
   missing.add(kind+'/'+key)
   const external=key.startsWith('minecraft:')||kind==='sound'||kind==='egg'&&key.startsWith('spawn_egg_')||
    kind==='texture'&&/^textures\/(blocks|items)\//.test(key)
   add(from,external?'suggestion':'warning',where+' · Check '+key+' locally or confirm it comes from another pack or vanilla.',
    where+' · Revisa '+key+' en el proyecto o confirma que proviene de otro pack o del juego base.')
  }
  function missingAlias(owner,group,key){
   add(owner,'error',id+' · Define the alias '+group+'.'+key+' in '+path+'.',id+' · Define el alias '+group+'.'+key+' en '+path+'.')
  }
  for(const key of ['geometry','textures','materials'])if(!entries(d[key]).length)
   add(path,'warning',id+' · Review missing '+key+'.',id+' · Revisa la sección ausente '+key+'.')
  for(const [alias,key] of entries(d.geometry)){
   const model=resolve('geometry',key,'geometry.'+alias)
   for(const b of list(model?.data?.bones))if(str(b?.name))names.add(b.name.toLowerCase())
  }
  for(const [alias,key] of entries(d.textures))resolve('texture',str(key)?key.replace(imageExt,''):key,'textures.'+alias)
  const eggKey=d.spawn_egg?.texture
  if(eggKey!==undefined){
   const egg=resolve('egg',eggKey,'spawn_egg.texture')
   for(const texture of atlasPaths(egg?.data?.textures))resolve('texture',texture.replace(imageExt,''),'spawn_egg.texture',egg.path)
  }
  for(const group of ['sound','particle'])for(const [alias,key] of entries(d[group+'_effects']))
   resolve(group,key,group+'_effects.'+alias)
  function checkEffects(owner,section,timeline=false){
   for(const group of ['sound_effects','particle_effects']){
    const items=timeline?entries(section?.[group]).flatMap(([,v])=>Array.isArray(v)?v:[v]):list(section?.[group])
    for(const item of items){
     const alias=str(item)?item:item?.effect
     if(str(alias)&&!has(d[group],alias))missingAlias(owner,group,alias)
    }
   }
  }
  const links=[...entries(d.animations),...list(d.animation_controllers).flatMap(entries)]
  for(const [alias] of links)aliases.add(alias)
  function checkLinks(owner,items){
   for(const alias of refs(items))if(!aliases.has(alias))missingAlias(owner,'animations',alias)
  }
  checkLinks(path,d.scripts?.animate)
  for(const [alias,key] of links){
   const controller=str(key)&&key.startsWith('controller.animation.')
   const resource=resolve(controller?'controller':'animation',key,'animations.'+alias)
   if(!resource)continue
   const {path:owner,data:clip}=resource
   if(controller){
    for(const [,state] of entries(clip?.states)){
     checkLinks(owner,state?.animations)
     checkEffects(owner,state)
    }
   }else{
    checkEffects(owner,clip,true)
    if(names.size)for(const [bone] of entries(clip?.bones))if(!names.has(bone.toLowerCase()))
     add(owner,'warning',key+' · Check missing bone '+bone+' on '+id+'.',key+' · Revisa el hueso ausente '+bone+' en '+id+'.')
   }
  }
  if(aliases.has('bridge_fx_interaction')&&bp?.description?.properties?.[ns+':bridge_interaction']?.client_sync!==true)
   add(path,'warning','Enable the synced interaction property in BP/entities.','Activa la propiedad sincronizada de interacción en BP/entities.')
  const ids=refs(d.render_controllers)
  if(!ids.length)add(path,'warning','Choose a render controller for '+id+'.','Elige un controlador de renderizado para '+id+'.')
  for(const key of ids){
   if(renders.has(key))continue
   renders.add(key)
   const renderer=resolve('render',key,'render_controllers')
   if(!renderer)continue
   const {path:owner,data:r}=renderer
   const arrays=new Set(entries(r?.arrays).flatMap(([,table])=>entries(table).map(([k])=>k.toLowerCase())))
   const tables={texture:'textures',material:'materials',geometry:'geometry'}
   const declared=Object.fromEntries(Object.values(tables).map(group=>[group,new Set(entries(d[group]).map(([k])=>k.toLowerCase()))]))
   const values=[r?.geometry,...list(r?.textures),...list(r?.materials).flatMap(x=>entries(x).map(([,v])=>v))]
   for(const [,table] of entries(r?.arrays))for(const [,members] of entries(table))
    for(const member of list(members))values.push(member)
   if(bp&&values.some(expr=>str(expr)&&/\b(?:q|query)\.variant\b/i.test(expr))&&
      ![bp.components,...entries(bp.component_groups).map(([,group])=>group)].some(group=>has(group,'minecraft:variant')))
    add(owner,'warning',id+' · Define minecraft:variant in the behavior pack to select skins.',
     id+' · Define minecraft:variant en el pack de comportamiento para elegir las texturas.')
   for(const expr of values)if(str(expr)){
    for(const [,type,alias] of expr.matchAll(/\b(array|texture|geometry|material)\.([\w.-]+)/gi)){
     const kind=type.toLowerCase(),name=alias.toLowerCase()
     if(kind==='array'){
      if(!arrays.has('array.'+name))add(owner,'error',key+' · Define Array.'+alias+'.',key+' · Define Array.'+alias+'.')
     }else if(!declared[tables[kind]].has(name))missingAlias(owner,tables[kind],alias)
    }
   }
  }
 }
 return result
}
// Compare data, not file names, formatting, or key order. Normalise common
// Molang aliases only outside string literals. No user expressions are run.
function expression(v){
 return v.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\s+|\b(?:query|variable|temp|context)\./g,
  part=>part[0]==="'"||part[0]==='"'?part:/^\s/.test(part)?'':part[0]+'.').replace(/;+$/,'')
}
function difference(source,target,kind){
 const stack=[[source,target,[]]]
 let firstChange
 while(stack.length){
  const [a,b,keys]=stack.pop()
  if(a===b)continue
  // Dash emits lowercase Molang prefixes. Limit this exception to literal
  // render aliases, leaving texture paths, dictionary keys and IDs untouched.
  if(kind==='render'&&['geometry','materials','textures','arrays'].includes(keys[0])&&str(a)&&str(b)&&
     a.replace(/^(Geometry|Material|Texture)\.(?=[\w-]+$)/,prefix=>prefix.toLowerCase())===b)continue
  if(str(a)&&str(b)&&/\b(?:query|variable|context|temp|math|q|v|t|c)\./.test(a)&&expression(a)===expression(b))continue
  if(object(a)&&object(b)){
   for(const key of Object.keys(a).reverse()){
    if(key.startsWith('$'))continue
    stack.push([a[key],has(b,key)?b[key]:undefined,keys.concat(key)])
   }
  }else if(Array.isArray(a)&&Array.isArray(b)){
   if(keys.at(-1)==='bones'&&a.every(x=>str(x?.name))){
    const byName=new Map(b.map(item=>[item?.name,item]))
    for(const bone of a)stack.push([bone,byName.get(bone.name),keys.concat(bone.name)])
   }else for(let i=a.length-1;i>=0;i--)stack.push([a[i],b[i],keys.concat(i)])
  }else if(b===undefined)return {keys,missing:true}
  else if(!firstChange)firstChange={keys,missing:false}
 }
 return firstChange
}
function review(source,compiled){
 const before=inventory(source),after=inventory(compiled),result=[]
 // Only check the entity's own local dependencies. The item atlas, sound
 // definitions and textures folders can be shared with unrelated content.
 const used={egg:new Set(),sound:new Set(),particle:new Set(),texture:new Set()}
 function useImage(key){if(str(key))used.texture.add(key.replace(imageExt,''))}
 for(const {data} of before.client.values()){
  const d=data.description
  for(const [,name] of entries(d.textures))useImage(name)
  for(const type of ['sound','particle'])for(const [,name] of entries(d[type+'_effects']))used[type].add(name)
  const egg=d.spawn_egg?.texture
  if(str(egg)){
   used.egg.add(egg)
   for(const key of atlasPaths(before.egg.get(egg)?.data?.textures))useImage(key)
  }
 }
 for(const [kind,index] of entries(before))for(const [id,{path,data}] of index){
  if(used[kind]&&!used[kind].has(id))continue
  const target=after[kind].get(id)
  if(!target){
   result.push({path,...issue('error','Missing from compiled pack · '+id,'Falta en el pack compilado · '+id)})
   continue
  }
  const changed=difference(data,target.data,kind)
  if(!changed)continue
  const label=id+' · '+changed.keys.join(' / ')
  const component=changed.keys[0]==='components'?changed.keys[1]:null
  const custom=typeof component==='string'&&!component.startsWith('minecraft:')
  result.push({path,...issue(changed.missing&&!custom?'error':'warning',
   (changed.missing?'Missing after compilation · ':'Changed during compilation · ')+label,
   (changed.missing?'Falta tras la compilación · ':'Cambió al compilar · ')+label)})
 }
 return result
}
globalThis.SuperiorEntityResources={build,variantMetadata,limitations,textureSize,model,paint,motions,validateGeometry,inspect,review}
})()
