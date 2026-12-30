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
