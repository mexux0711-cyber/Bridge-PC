// Run with node quality/block-visual.cjs from the repository root.
const assert=require('node:assert/strict');
for(const file of ['bedrock-rules','blocks','pixel-art','art-files','creation-files','template-model','block-preview','block-visual'])require('../app/assets/'+file+'.js');
const {block}=BedrockBasics;
const source={id:'dr:slate',namespace:'dr',slug:'slate',name:'Slate',texture:'obsidian',light:5,seconds:2.5};
const make=(visual,format_version='1.26.50')=>block.build({...source,visual,format_version});
assert.equal(make({}).format_version,'1.26.50');
assert.deepEqual(make({},'1.21.90'),block.build(source));
const faces=Object.fromEntries(['up','down','north','east','south','west'].map((f,i)=>[f,{texture:block.textures[i].id,ambient_occlusion:i/2,face_dimming:false}]));
const visual={
 category:'nature',geometry:'geometry.dr.rock',sound:'stone',render_method:'blend',faces,
 culling:'dr:rocks',culling_shape:'minecraft:unit_cube',explosion:5,flammable:true,tool:'pickaxe',
 collision:{origin:[-8,0,-8],size:[16,8,16]},selection:false,
 states:[{id:'dr:style',values:'dry,wet'}],permutations:[{state:'dr:style',value:'wet',texture:'dr:wet',light:2}],
 orientation:true,rotation:90,redstone:true,stepDown:true,tags:['dr:rocks'],speeds:[{item:'minecraft:iron_pickaxe',destroy_speed:3}],custom:['dr:crumble']
};
const doc=make(visual),body=doc['minecraft:block'],c=body.components,m=c['minecraft:material_instances'];
assert.equal(body.description.menu_category.category,'nature');
assert.equal(c['minecraft:geometry'].culling,'dr:rocks');
assert.equal(c['minecraft:geometry'].culling_shape,'minecraft:unit_cube');
assert.equal(c['minecraft:collision_box'].size[1],8);
assert.equal(c['minecraft:selection_box'],false);
assert.deepEqual(body.description.states['dr:style'],['dry','wet']);
assert.equal(body.description.traits['minecraft:placement_direction'].enabled_states[0],'minecraft:cardinal_direction');
assert.equal(body.permutations.find(p=>p.condition.includes('dr:style')).components['minecraft:material_instances']['*'].texture,'dr:wet');
assert.equal(new Set(Object.values(m).slice(1).map(x=>x.texture)).size,6);
for(const [f,row] of Object.entries(faces))assert.deepEqual(m[f],{...row,render_method:'blend'});
assert.equal(c['minecraft:redstone_conductivity'].allows_wire_to_step_down,true);
assert.deepEqual(c['minecraft:destructible_by_mining'].item_specific_speeds,visual.speeds);
assert.deepEqual(c['dr:crumble'],{});
assert.ok(c['minecraft:tags'].includes('minecraft:is_pickaxe_item_destructible'));
for(const v of ['1.20.80','1.21.70','1.21.80','1.21.130','1.26.0','1.26.10','1.26.20','1.26.30','1.26.40','1.26.50','1.26.60','1.26.70','1.99.0']){
 const doc=make({},v),mining=doc['minecraft:block'].components['minecraft:destructible_by_mining'];
 assert.equal(doc.format_version,v);
 assert.deepEqual(mining,SuperiorBedrock.blockRules(v).miningTicks?{base_time_to_destroy:50}:{seconds_to_destroy:2.5});
 assert.deepEqual(SuperiorBedrock.inspect(doc).filter(i=>i.severity==='error'),[]);
}
for(const invalid of [{faces:{up:{ambient_occlusion:true}}},{faces:{up:{ambient_occlusion:11}}},{faces:{up:{ambient_occlusion:null}}},{faces:{up:{face_dimming:'yes'}}},{geometry:'../path'},{custom:['minecraft:geometry']},{speeds:[{item:'minecraft:wood',destroy_speed:-1}]},{states:[{id:'dr:bad',values:'true,2'}]},{collision:{origin:[0,0,0],size:[16,16,16]}}])assert.throws(()=>make(invalid));
const legacy={...source,format_version:'1.21.130',visual:{faces:{up:{ambient_occlusion:true}}}};
const current=block.adapt(legacy,'1.26.50');
assert.equal(current.visual.faces.up.ambient_occlusion,1);
assert.equal(legacy.visual.faces.up.ambient_occlusion,true);
assert.throws(()=>block.adapt({...legacy,visual:{faces:{'*':{ambient_occlusion:false}}}},'1.26.50'));
const t=MobileTemplateModel.create('block',{...source,format_version:'1.26.50',visual});
assert.deepEqual(MobileTemplateModel.parse(JSON.stringify(t)).options.visual,visual);
assert.throws(()=>MobileTemplateModel.validate({...t,options:{...t.options,visual:{script:'eval()'}}}));
assert.throws(()=>MobileTemplateModel.validate({...t,options:{...t.options,visual:{get custom(){assert.fail('accessed getter')}}}}),e=>e.code!=='ERR_ASSERTION');
const art='12345680'.repeat(255)+'00000000';
assert.throws(()=>MobileArt.validate({art},'block'));
assert.equal(MobileArt.validate({art,visual:{render_method:'blend'}},'block'),true);
assert.equal(new Set(['en','es','pt','fr','de','ru','zh','zh-TW','ja','ko','nl'].map(lang=>BlockVisual.label('Shadow intensity',lang))).size,11);
const model={description:{texture_width:32,texture_height:16},bones:[
 {name:'base',rotation:[0,90,0],pivot:[0,0,0]},
 {name:'child',parent:'base',cubes:[{origin:[-8,0,-8],size:[8,4,16],uv:{up:{uv:[16,0],uv_size:[16,16],material_instance:'brass'}}}]}
]};
const mesh=BlockPreview.mesh(model);
assert.equal(mesh.length,1);
assert.equal(mesh[0].key,'brass');
assert.deepEqual(mesh[0].uv,[.5,0,.5,1]);
assert.deepEqual(mesh[0].points[0].map(Math.round),[-8,4,8]);
assert.deepEqual(BlockPreview.state({...source,visual},{'dr:style':'wet','minecraft:cardinal_direction':'east'}),{light:2,texture:'dr:wet',rotation:0});
assert.deepEqual(BlockPreview.state({...source,visual},{'dr:style':'dry'}),{light:5,texture:'',rotation:90});
assert.equal(make({tool:'axe'},'1.20.80')['minecraft:block'].components['minecraft:tags'],undefined);
assert.deepEqual(make({tool:'axe'},'1.20.80')['minecraft:block'].components['tag:minecraft:is_axe_item_destructible'],{});
assert.deepEqual(make({collision:visual.collision},'1.26.70')['minecraft:block'].components['minecraft:collision_box'],[{min:[0,0,0],max:[16,8,16]}]);
assert.deepEqual(SuperiorBedrock.inspect(doc).filter(v=>v.severity==='error'),[]);
assert.throws(()=>make({custom:['dr:wood']},'1.20.80'));
assert.throws(()=>make({culling_shape:'minecraft:empty'},'1.26.20'));
assert.throws(()=>make({redstone:true},'1.20.80'));
assert.throws(()=>make({speeds:visual.speeds},'1.20.80'));
// Native placement states are independent of the card's own state names.
function placement(){
 const rotation='minecraft:sixteen_way_rotation',half='minecraft:vertical_half',cardinal='minecraft:cardinal_direction';
 const trait='minecraft:placement_direction',pos='minecraft:placement_position',key='minecraft:transformation';
 const top="q.block_state('minecraft:vertical_half') == 'top'";
 const card={orientation:16,yRotationOffset:90,verticalHalf:true,slab:true,
  permutations:[{state:half,value:'top',light:13,texture:'copper_block'},{state:rotation,value:'12',light:8}]};
 assert.deepEqual(make({orientation:true}),make({orientation:4}));
 assert.deepEqual(make({orientation:false}),make({orientation:0}));
 assert.deepEqual(make({orientation:true})['minecraft:block'].description.traits[trait],{enabled_states:[cardinal],y_rotation_offset:180});
 assert.throws(()=>make({orientation:'16'}));
 assert.throws(()=>make({orientation:16,yRotationOffset:45}));
 assert.throws(()=>make({orientation:16},'1.26.30'));
 assert.throws(()=>make({orientation:16,rotateModel:false},'1.26.30'));
 assert.throws(()=>make({orientation:4,permutations:card.permutations}));
 assert.throws(()=>make({verticalHalf:true,permutations:[{state:half,value:'upper',light:2}]}));
 assert.throws(()=>make({orientation:16,permutations:[{state:rotation,value:'16',light:2}]}));
 const legacyHalf=make({verticalHalf:true,blockFace:true},'1.20.80')['minecraft:block'];
 assert.deepEqual(legacyHalf.description.traits[pos].enabled_states,[half,'minecraft:block_face']);
 assert.equal(legacyHalf.permutations,undefined);
 const onlyLogic=make({orientation:16,rotateModel:false,verticalHalf:true})['minecraft:block'];
 assert.equal(onlyLogic.components['minecraft:geometry'],block.full);
 assert.equal(onlyLogic.permutations,undefined);
 assert.deepEqual(BlockPreview.state({...source,visual:{orientation:16,rotateModel:false}},{[rotation]:4}),
  {light:5,texture:'',rotation:0});
 const geo=block.slabGeometry({...source,visual:card})['minecraft:geometry'][0];
 assert.equal(geo.description.identifier,'geometry.sb.dr.slate.slab');
 const points=BlockPreview.mesh(geo).flatMap(f=>f.points);
 assert.deepEqual([...new Set(points.map(p=>p[1]))].sort(),[0,8]);
 const serialized=JSON.stringify(card);
 const states=block.placementStates(card);
 assert.equal(states.reduce((n,s)=>n*block.values(s.values).length,1),32);
 for(const version of ['1.26.40','1.26.50','1.26.60','1.26.70']){
  const doc=make(card,version),body=doc['minecraft:block'],traits=body.description.traits;
  assert.deepEqual(SuperiorBedrock.inspect(doc).filter(i=>i.severity==='error'),[]);
  assert.deepEqual(traits[trait],{enabled_states:[rotation],y_rotation_offset:90});
  assert.deepEqual(traits[pos],{enabled_states:[half]});
  assert.equal(body.description.states,undefined);
  assert.deepEqual(body.components['minecraft:geometry'],{identifier:geo.description.identifier,n_way_visual_rotation:{y:rotation}});
  assert.equal(body.permutations.length,3);
  assert.ok(body.permutations.every(p=>!p.components['minecraft:geometry']));
  assert.deepEqual(body.permutations[0],{condition:top,components:{[key]:{translation:[0,.5,0]}}});
  assert.equal(body.permutations[2].condition,"q.block_state('minecraft:sixteen_way_rotation') == 12");
 }
 // A north-facing asymmetric model points south, west, north, east in order.
 // Neither the selected sample nor the offset changes any saved geometry.
 const bearings=new Set();
 for(let i=0;i<16;i++)for(const side of ['bottom','top']){
  const sample={[rotation]:i,[half]:side},start=side==='top'?8:0;
  const result=BlockPreview.state({...source,visual:card},sample);
  assert.equal(result.light,i===12?8:start?13:5);
  assert.equal(result.texture,start?'copper_block':'');
  assert.equal(result.boxRotation,0);
  assert.equal(result.rotation,180-22.5*i);
  bearings.add(result.rotation);
  const next=BlockPreview.state({...source,visual:{...card,yRotationOffset:0}},{...sample,[rotation]:(i+1)%16});
  assert.equal((result.rotation-next.rotation+360)%360,22.5);
  if(i%4===0){
   const a=result.rotation*Math.PI/180;
   assert.deepEqual([-Math.sin(a),-Math.cos(a)].map(x=>Math.round(x)||0),[[0,1],[-1,0],[0,-1],[1,0]][i/4]);
  }
  for(const name of ['collision','selection']){
   const vertices=BlockPreview.boxCorners(card,name,result);
   assert.deepEqual(vertices[0],[-8,start,-8]);
   assert.deepEqual(vertices[7],[8,start+8,8]);
  }
 }
 assert.equal(bearings.size,16);
 assert.equal(JSON.stringify(card),serialized);
 const four={orientation:true,verticalHalf:true,slab:true,rotation:90};
 const rules=make(four)['minecraft:block'].permutations;
 for(const [i,dir] of block.directions.slice(0,4).entries())for(const value of ['top','bottom']){
  const select="q.block_state('minecraft:cardinal_direction') == '"+dir+"'";
  const matched=rules.filter(p=>p.condition.split(' && ').every(term=>term===select||value==='top'&&term===top));
  const transform=matched.at(-1).components[key];
  assert.equal(transform.rotation[1],(450-90*i)%360);
  assert.deepEqual(transform.translation,value==='top'?[0,.5,0]:undefined);
  const result=BlockPreview.state({...source,visual:four},{[cardinal]:dir,[half]:value});
  assert.equal((result.rotation+360)%360,transform.rotation[1]);
  assert.equal(result.lift||0,(transform.translation?.[1]||0)*16);
 }
 const custom={verticalHalf:true,geometry:'geometry.dr.custom',collision:block.slabBox(),selection:false};
 assert.equal(make(custom)['minecraft:block'].permutations,undefined);
 assert.equal(block.slabGeometry({...source,visual:custom}),null);
 assert.deepEqual(make({...custom,raiseTop:true})['minecraft:block'].permutations[0].components[key],{translation:[0,.5,0]});
 assert.throws(()=>make({...custom,raiseTop:true,collision:true}));
 const all=Array.from({length:16},(_,i)=>i).join(',');
 const many=[{id:'dr:x',values:all},{id:'dr:y',values:all},{id:'dr:z',values:'0,1,2,3,4,5,6,7'}];
 assert.doesNotThrow(()=>make({...card,states:many}));
 assert.throws(()=>make({...card,states:many,blockFace:true}),/65536/);
 assert.throws(()=>make({...card,states:many.concat({id:'dr:more',values:'true,false'})}),/65536/);
 const tpl=MobileTemplateModel.create('block',{...source,visual:card,format_version:'1.26.70'});
 assert.deepEqual(MobileTemplateModel.parse(JSON.stringify(tpl)).options.visual,card);
 console.log('Verified stable placement, 32 preview combinations, slab boxes, composed rotations, templates and state limits.');
}
placement();
async function sound(){
 const original='\ufeff{\r\n  "format_version": [1,1,0], "other:roof": {"textures": "roof", "extra": 2.00}\r\n}\r\n';
 const o={...source,visual:{sound:'wood'}};
 const change=async(before,o,old)=>{
  const ops=[];
  await ArtFiles.sound({o,old,pr:{},ops,paths:{RP:'Assets'},read:async()=>before});
  if(!ops.length)return before;
  assert.equal(ops[0].before,before);
  assert.equal(ops[0].path,'Assets/blocks.json');
  return ops[0].after;
 };
 const created=await change(original,o);
 assert.ok(created.includes('"extra": 2.00'));
 assert.equal(JSON.parse(created.slice(1))['dr:slate'].sound,'wood');
 assert.equal(await change(created,o,o),created);
 const edit={...o,visual:{sound:'glass'}};
 const updated=await change(created,edit,o);
 assert.equal(JSON.parse(updated.slice(1))['dr:slate'].sound,'glass');
 assert.equal(await change(updated,source,edit),original);
 await assert.rejects(change(updated,source,o));
 await assert.rejects(change(updated,edit));
 await assert.rejects(change('{"dr:slate":{},"dr:slate":{}}',edit));
 await assert.rejects(change('{/* comment */}',edit));
}
sound().then(()=>console.log('Verified visual generation, six materials, variants, version gates, templates, geometry, alpha, translations and sound edits.'));
