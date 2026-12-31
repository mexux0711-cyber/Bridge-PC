// IMe · GPL-3.0
// Keys checked against the vanilla terrain_texture and item_texture atlases in
// Mojang/bedrock-samples v1.21.130.3 and v1.26.70.3. Colors are UI hints only.
(() => {
  'use strict';
const tr=globalThis.BridgeLocale?.text||(s=>s);
  const format = '1.21.90';
  const texture = (id, label, color) => ({id, label, color});
  const blocks = [
    texture('amethyst_block', tr('Amatista'), '#9467cb'),
    texture('cobblestone', tr('Roca'), '#818181'),
    texture('brick', tr('Ladrillo'), '#b76650'),
    texture('copper_block', tr('Cobre'), '#d88861'),
    texture('iron_block', tr('Hierro'), '#ccceca'),
    texture('gold_block', tr('Oro'), '#f7d742'),
    texture('diamond_block', tr('Diamante'), '#55dbd5'),
    texture('emerald_block', tr('Esmeralda'), '#39cc72'),
    texture('moss_block', tr('Musgo'), '#637d36'),
    texture('obsidian', tr('Obsidiana'), '#3e315f'),
    texture('glowstone', tr('Piedra luminosa'), '#f6bb65'),
    texture('snow', tr('Nieve'), '#ecf8ff')
  ];
  const items = [
    texture('amethyst_shard', tr('Fragmento de amatista'), '#ab88e6'),
    texture('diamond', tr('Diamante'), '#55dbd5'),
    texture('emerald', tr('Esmeralda'), '#39cc72'),
    texture('gold_ingot', tr('Lingote de oro'), '#f7d742'),
    texture('iron_ingot', tr('Lingote de hierro'), '#ccceca'),
    texture('nether_star', tr('Estrella del Nether'), '#e6f6fa'),
    texture('ender_pearl', tr('Perla de Ender'), '#298a83'),
    texture('blaze_rod', tr('Vara de blaze'), '#f19c2c'),
    texture('feather', tr('Pluma'), '#ddd5c4'),
    texture('paper', tr('Papel'), '#f5f1df'),
    texture('apple', tr('Manzana'), '#e64633'),
    texture('brick', tr('Ladrillo'), '#b76650')
  ];
  function validate(o, choices) {
    if (typeof o.id !== 'string' || !/^(?!minecraft:)[a-z0-9_][a-z0-9_.-]*:[a-z0-9_][a-z0-9_.-]*$/.test(o.id))
      throw Error(tr('Usa un identificador propio en minúsculas, por ejemplo taller:cristal.'));
    if (typeof o.name !== 'string' || !o.name.trim() || /[\x00-\x1f]/.test(o.name))
      throw Error(tr('Escribe un nombre visible en una sola línea.'));
    if (!choices.some(t => t.id === o.texture)) throw Error(tr('Elige una apariencia de la lista.'));
  }
  // A card without an explicit version must reproduce the exact old BP bytes.
  // New cards get their version from the project at the workshop entry point.
  const full = 'minecraft:geometry.full_block';
  const directions = ['north','east','south','west','up','down'];
  const angles = [0,90,180,270];
  const cardinal='minecraft:cardinal_direction',sixteen='minecraft:sixteen_way_rotation',
    half='minecraft:vertical_half',face='minecraft:block_face';
  // Keep boolean orientation from older cards byte-compatible. A native state
  // belongs to its trait, never to description.states.
  const orientation=v=>v.orientation===true?4:v.orientation||0;
  function placementStates(v){
    const result=[];
    if(orientation(v)===4)result.push({id:cardinal,values:directions.slice(0,4).join(',')});
    if(orientation(v)===16)result.push({id:sixteen,values:Array.from({length:16},(_,i)=>i).join(',')});
    if(v.verticalHalf)result.push({id:half,values:'bottom,top'});
    if(v.blockFace)result.push({id:face,values:directions.join(',')});
    return result;
  }
  // Count the final description, including traits which have no workshop
  // control. Compound traits expose multiple states, some of them shared.
  const stateSizes=new Map([[cardinal,4],[sixteen,16],[half,2],[face,6],['minecraft:facing_direction',6]]);
  function combinations(description){
    const factors=new Map();
    for(const [id,state] of Object.entries(description.states||{})){
      if(Array.isArray(state))factors.set(id,state.length);
      else{
        const {min,max}=state?.values||{};
        if(!Number.isSafeInteger(min)||!Number.isSafeInteger(max))return NaN;
        factors.set(id,max-min+1);
      }
    }
    for(const trait of Object.values(description.traits||{})){
      if(!Array.isArray(trait?.enabled_states))return NaN;
      for(const id of trait.enabled_states){
        if(id==='minecraft:corner_and_cardinal_direction'){
          factors.set(cardinal,4);
          factors.set('minecraft:corner',5);
        }else if(id==='minecraft:cardinal_connections'){
          for(const dir of directions.slice(0,4))factors.set('minecraft:connection_'+dir,2);
        }else if(id==='minecraft:multi_block_part'){
          factors.set(id,trait.parts??2);
        }else factors.set(id,stateSizes.get(id));
      }
    }
    let count=1;
    for(const size of factors.values()){
      if(!Number.isSafeInteger(size)||size<1)return NaN;
      count*=size;
    }
    return count;
  }
  const slabId=(id,copy)=>'geometry.sb.'+id.replace(':','.')+'.slab'+(copy?'_'+copy:'');
  const slabBox=()=>({origin:[-8,0,-8],size:[16,8,16]});
  function slabGeometry(o){
    if(!o.visual?.slab)return null;
    const uv=Object.fromEntries(directions.map(dir=>[dir,{uv:[0,0],uv_size:[16,['up','down'].includes(dir)?16:8]}]));
    return {format_version:'1.12.0','minecraft:geometry':[{
      description:{identifier:slabId(o.id||o.namespace+':'+o.slug,o.visual.slabCopy),texture_width:16,texture_height:16},
      bones:[{name:'slab',pivot:[0,0,0],cubes:[{...slabBox(),uv}]}]
    }]};
  }
  const sounds = ['stone','wood','metal','glass','grass','sand','gravel','cloth','snow'];
  const methods = ['opaque','alpha_test','blend','double_sided'];
  const categories = ['construction','nature','equipment','items','none'];
  const tools = ['pickaxe','axe','shovel','hoe'];
  const own = (obj,k) => Object.prototype.hasOwnProperty.call(obj,k);
  const fail = k => {throw Error((globalThis.BlockVisual?.label('Check settings')||tr('Revisa estos identificadores'))+' · '+k)};
  const resource = (s,custom=false) => typeof s==='string'&&/^[a-z0-9_][a-z0-9_.-]*:[a-z0-9_][a-z0-9_.-]*$/.test(s)&&
    s.length<=256&&!s.includes('..')&&(!custom||!s.startsWith('minecraft:'));
  const customId=id=>resource(id,true)&&!id.startsWith('tag:');
  const alias = s => typeof s==='string'&&/^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,255}$/.test(s)&&!s.includes('..')&&
    !['constructor','__proto__','prototype'].includes(s);
  const record = (value,keys,label) => {
    if(!value||typeof value!=='object'||Array.isArray(value)||
      (keys&&Object.keys(value).some(k=>!keys.includes(k))))fail(label);
  };
  const list = (value,key,n=32) => {
    if(value===undefined)return [];
    if(!Array.isArray(value)||value.length>n)fail(key);
    return value;
  };
  const range = (n,min,max) => Number.isFinite(n)&&n>=min&&n<=max;
  function values(s) {
    if(typeof s!=='string')fail('states');
    const a=s.split(',').map(v=>v.trim()).map(v=>{
      if(v==='true'||v==='false')return v==='true';
      if(/^-?\d+$/.test(v)&&range(Number(v),-2147483648,2147483647))return Number(v);
      if(!/^[a-z_][a-z0-9_.-]{0,63}$/.test(v))fail('states · '+v);
      return v;
    });
    if(a.length>16||new Set(a).size!==a.length||a.some(v=>typeof v!==typeof a[0]))fail('states · '+s);
    return a;
  }
  function rules(version) {
    if(typeof version!=='string'||!/^1\.(?:0|[1-9]\d{0,3})\.(?:0|[1-9]\d{0,3})$/.test(version))fail('format_version');
    const api=globalThis.SuperiorBedrock;
    if(api?.blockRules){
      const result=api.blockRules(version);
      if(!result.visuals)fail('format_version');
      return result;
    }
    if(version!==format)fail('bedrock-rules.js');
    return {placement:true,ao:{types:['boolean'],min:0,max:10},miningField:'seconds_to_destroy'};
  }
  function adapt(source,version){
    const o=JSON.parse(JSON.stringify(source)), r=rules(version);
    for(const m of Object.values(o.visual?.faces||{})){
      if(!own(m,'ambient_occlusion'))continue;
      const a=m.ambient_occlusion;
      if(r.numericAO&&a===true)m.ambient_occlusion=r.ao.default;
      if(!r.numericAO&&!r.mixedAO&&a===1)m.ambient_occlusion=true;
    }
    o.format_version=version;
    block({...o,id:o.id||'taller:plantilla'});
    return o;
  }
  function block(o) {
    validate(o, blocks);
    if (!Number.isInteger(o.light) || o.light < 0 || o.light > 15)
      throw Error(tr('Elige un nivel de luz de 0 a 15.'));
    if (!Number.isFinite(o.seconds) || o.seconds <= 0)
      throw Error(tr('El tiempo de rotura debe ser mayor que cero.'));
    const version=o.format_version===undefined?format:o.format_version,r=rules(version);
    const v=o.visual===undefined?{}:o.visual;
    record(v,['category','geometry','sound','texture','render_method','faces','culling','culling_shape','explosion',
      'flammable','tool','collision','selection','states','permutations','orientation','rotation','redstone','stepDown',
      'tags','speeds','custom','dampening','rotateModel','yRotationOffset','verticalHalf','blockFace','slab','slabCopy','raiseTop'],'minecraft:block');
    if(own(v,'slabCopy')&&(!Number.isInteger(v.slabCopy)||v.slabCopy<2||v.slabCopy>999))fail('slabCopy');
    for(const [k,allowed] of Object.entries({category:categories,render_method:methods,sound:['',...sounds],
      tool:['',...tools],rotation:angles}))if(own(v,k)&&!allowed.includes(v[k]))fail(k);
    for(const k of ['rotateModel','verticalHalf','blockFace','slab','raiseTop','flammable','redstone','stepDown'])
      if(own(v,k)&&typeof v[k]!=='boolean')fail(k);
    if(own(v,'orientation')&&![true,false,0,4,16].includes(v.orientation))fail('orientation');
    if(own(v,'yRotationOffset')&&!angles.includes(v.yRotationOffset))fail('y_rotation_offset');
    const ways=orientation(v),turn=ways&&v.rotateModel!==false;
    if(ways===16&&!r.sixteenWay)fail(sixteen+' · '+(globalThis.SuperiorBedrock?.contract.sixteenWay||'1.26.40'));
    if((ways||v.verticalHalf||v.blockFace)&&!r.placement)fail('placement · '+SuperiorBedrock.contract.placement);
    if((v.slab||v.raiseTop)&&!v.verticalHalf)fail(half);
    if(v.raiseTop&&!v.slab){
      if(!v.geometry||v.geometry===full)fail('minecraft:geometry · 8');
      for(const key of ['selection','collision']){
        const box=v[key];
        if(box!==false&&!(box?.origin?.[1]+box?.size?.[1]<=8))fail('minecraft:'+key+'_box · 8');
      }
    }
    const description={identifier:o.id,menu_category:{category:v.category||'construction'}};
    const sourceGeometry=v.geometry||full;
    if(sourceGeometry!==full&&!(alias(sourceGeometry)&&sourceGeometry.startsWith('geometry.')))fail('minecraft:geometry');
    const identifier=v.slab?slabId(o.id,v.slabCopy):sourceGeometry;
    const geo={identifier};
    if(v.culling){
      if(!r.culling||!resource(v.culling))fail('culling');
      geo.culling=v.culling;
    }
    if(v.culling_shape){
      if(!r.cullingShape||!resource(v.culling_shape))fail('culling_shape');
      geo.culling_shape=v.culling_shape;
    }
    const geometry=Object.keys(geo).length>1?geo:identifier;
    const materials={},method=v.render_method||'opaque';
    if(own(v,'faces')){
      record(v.faces,null,'material_instances');
      if(Object.keys(v.faces).filter(k=>k!=='*').length>=SuperiorBedrock.contract.materialLimit)fail('material_instances');
    }
    function material(row,key){
      record(row,['texture','ambient_occlusion','face_dimming'],'material_instances');
      const texture=row.texture||v.texture||o.texture;
      if(!alias(texture))fail(key+' · texture');
      const m={texture,render_method:method};
      if(own(row,'ambient_occlusion')){
        const a=row.ambient_occlusion;
        if(!r.ao.types.includes(typeof a)||typeof a==='number'&&!range(a,r.ao.min,r.ao.max))fail(key+' · ambient_occlusion');
        m.ambient_occlusion=a;
      }
      if(own(row,'face_dimming')){
        if(typeof row.face_dimming!=='boolean')fail(key+' · face_dimming');
        m.face_dimming=row.face_dimming;
      }
      return m;
    }
    materials['*']=material(v.faces?.['*']||{},'*');
    for(const [face,row] of Object.entries(v.faces||{})){
      if(face==='*')continue;
      if(!alias(face))fail('material_instances · '+face);
      materials[face]=material(row,face);
    }
    const mining={[r.miningField]:r.miningTicks?Math.round(o.seconds*20):o.seconds};
    const c={
      'minecraft:display_name':o.name.trim(),
      'minecraft:geometry':turn&&ways===16?{...geo,n_way_visual_rotation:{y:sixteen}}:geometry,
      'minecraft:material_instances':materials,
      'minecraft:light_emission':o.light,
      'minecraft:destructible_by_mining':mining
    };
    const body={description,components:c};
    if(own(v,'dampening')){
      if(!Number.isInteger(v.dampening)||!range(v.dampening,0,15))fail('light_dampening');
      c['minecraft:light_dampening']=v.dampening;
    }
    if(own(v,'explosion')){
      if(!range(v.explosion,0,3600000))fail('explosion_resistance');
      c['minecraft:destructible_by_explosion']={explosion_resistance:v.explosion};
    }
    if(own(v,'flammable'))c['minecraft:flammable']=v.flammable;
    if(own(v,'redstone')||own(v,'stepDown')){
      if(!r.redstone)fail('redstone_conductivity');
      c['minecraft:redstone_conductivity']={allows_wire_to_step_down:!!v.stepDown,redstone_conductor:!!v.redstone};
    }
    const tags=new Set(list(v.tags,'tags'));
    if(v.tool)tags.add('minecraft:is_'+v.tool+'_item_destructible');
    for(const id of tags){
      if(!resource(id))fail('tags · '+id);
      if(!r.blockTags)c['tag:'+id]={};
    }
    if(tags.size&&r.blockTags)c['minecraft:tags']=[...tags];
    for(const id of list(v.custom,'custom_components')){
      if(!r.customV2||!customId(id)||own(c,id))fail('custom_components · '+id);
      c[id]={};
    }
    const speeds=list(v.speeds,'item_specific_speeds');
    if(speeds.length)mining.item_specific_speeds=speeds.map(row=>{
      record(row,['item','destroy_speed'],'item_specific_speeds');
      if(!r.itemSpeeds||!resource(row.item)||!range(row.destroy_speed,0,1000000))fail('item_specific_speeds');
      return {...row};
    });
    for(const key of ['selection','collision'])if(v.slab||own(v,key)){
      const box=v.slab?slabBox():v[key],id='minecraft:'+key+'_box';
      if(typeof box==='boolean'){c[id]=box;continue}
      record(box,['origin','size'],id);
      if(![box.origin,box.size].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)))fail(id);
      const min=box.origin.map((x,i)=>x+(i===1?0:8)),max=min.map((x,i)=>x+box.size[i]);
      if(min.some((x,i)=>x<0||max[i]>16||max[i]<=x))fail(id+' · 0–16');
      c[id]=key==='collision'&&r.cornerBoxes
        ?[{min,max}]:{origin:box.origin.slice(),size:box.size.slice()};
    }
    const states=new Map(placementStates(v).map(s=>[s.id,values(s.values)]));
    if(ways)description.traits={'minecraft:placement_direction':{
      enabled_states:[ways===16?sixteen:cardinal],y_rotation_offset:v.yRotationOffset??180
    }};
    if(v.verticalHalf||v.blockFace)(description.traits??={})['minecraft:placement_position']={
      enabled_states:[half,face].filter(id=>states.has(id))
    };
    for(const row of list(v.states,'states',16)){
      record(row,['id','values'],'states');
      if(!resource(row.id,true)||own(description.states||{},row.id))fail('states · '+row.id);
      const options=values(row.values);
      (description.states??={})[row.id]=options;
      states.set(row.id,options);
    }
    const count=combinations(description);
    if(!(count<=65536))fail('states · '+count+' / 65536');
    const rotation=y=>({'minecraft:transformation':{rotation:[0,y,0]}});
    if(v.rotation)Object.assign(c,rotation(v.rotation));
    const permutations=[];
    const condition=(id,value)=>"q.block_state('"+id+"') == "+(typeof value==='string'?"'"+value+"'":value);
    if(turn&&ways===4)for(const [i,dir] of directions.slice(0,4).entries())permutations.push({
      condition:condition(cardinal,dir),components:rotation(((v.rotation||0)+360-90*i)%360)
    });
    for(const row of list(v.permutations,'permutations')){
      record(row,['state','value','texture','light','rotation'],'permutations');
      const value=states.get(row.state)?.find(x=>String(x)===row.value);
      if(value===undefined)fail('permutations · '+row.state);
      const components={};
      if(row.texture){
        // Inherit the root geometry for N-way blocks. Repeating it would
        // either override the link or put a root-only field in a permutation.
        if(!(turn&&ways===16))components['minecraft:geometry']=geometry;
        components['minecraft:material_instances']={'*':material({texture:row.texture},'*')};
      }
      if(own(row,'light')){
        if(!Number.isInteger(row.light)||!range(row.light,0,15))fail('light_emission');
        components['minecraft:light_emission']=row.light;
      }
      if(own(row,'rotation')){
        if(!angles.includes(row.rotation))fail('rotation');
        Object.assign(components,rotation(row.rotation));
      }
      if(!Object.keys(components).length)fail('permutations · components');
      permutations.push({condition:condition(row.state,value),components});
    }
    if(v.slab||v.raiseTop){
      // A later transformation replaces the whole component. Repeat only
      // matching rotations in their original order, with the top translation
      // already composed. N-way geometry never changes either box.
      const top=condition(half,'top'),key='minecraft:transformation';
      const lift=(test,base)=>({condition:test,components:{[key]:{...base,translation:[0,.5,0]}}});
      for(let i=permutations.length-1;i>=0;i--){
        const row=permutations[i],transform=row.components[key];
        if(!transform||row.condition===condition(half,'bottom'))continue;
        if(row.condition===top)transform.translation=[0,.5,0];
        else permutations.splice(i+1,0,lift(top+' && '+row.condition,transform));
      }
      permutations.unshift(lift(top,c[key]));
    }
    if(permutations.length)body.permutations=permutations;
    return {format_version:version,'minecraft:block':body};
  }
  function item(o) {
    validate(o, items);
    if (![1, 16, 64].includes(o.stack)) throw Error(tr('Elige una pila de 1, 16 o 64 objetos.'));
    if (typeof o.shiny !== 'boolean') throw Error(tr('Activa o desactiva el brillo.'));
    return {
      format_version: format,
      'minecraft:item': {
        description: {identifier: o.id, menu_category: {category: 'items'}},
        components: {
          'minecraft:display_name': {value: o.name.trim()},
          'minecraft:icon': {textures: {default: o.texture}},
          'minecraft:max_stack_size': o.stack,
          'minecraft:glint': o.shiny
        }
      }
    };
  }
  globalThis.BedrockBasics = {block:{textures:blocks,build:block,adapt,values,rules,full,directions,sounds,customId,
    angles,methods,categories,tools,legacy:format,orientation,placementStates,combinations,slabId,slabBox,slabGeometry},
    item:{textures:items,build:item}};
})();
