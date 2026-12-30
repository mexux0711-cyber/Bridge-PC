// Superior Bridge · IMe and hirxs · GPL-3.0
// Exercise the same math, texel sampling and depth buffer as the WebView.
const assert=require('node:assert/strict');
const {prepare,measure,pose,point,animation,uvFaces,renderModel,projectScene}=require(require('node:path').resolve(process.argv[2]||'app/assets','entity-view.js'));
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<=eps,a+' ≠ '+b);
const xyz=(a,b)=>a.forEach((n,i)=>near(n,b[i]));
const box={origin:[-8,0,-8],size:[16,16,16],uv:[0,0]};
const geometry=(cube=box,bone={})=>({bones:[{name:'base',cubes:[cube],...bone}]});
const scene=prepare(geometry());
assert.deepEqual(measure(scene,1.5),{
 min:[-.75,0,-.75],max:[.75,1.5,.75],width:1.5,height:1.5,depth:1.5,cubes:1,bones:1,partial:false
});
assert.equal(measure(prepare(null)),null);
assert.equal(measure(prepare(geometry(box,{inflate:2}))).height,1.25);
assert.equal(measure(prepare(geometry({...box,inflate:0},{inflate:2}))).height,1);
const rotated=prepare(geometry({origin:[0,0,0],size:[4,10,2],rotation:[0,0,90]}));
xyz(rotated.low,[-3,3,0]);xyz(rotated.high,[7,7,2]);
const pivot=prepare(geometry({origin:[0,0,0],size:[4,10,2],rotation:[0,0,90],pivot:[0,0,0]}));
xyz(pivot.low,[0,-4,0]);xyz(pivot.high,[10,0,2]);
const rig=prepare({bones:[{name:'tip',parent:'base',pivot:[2,1,1],rotation:[0,90,0],cubes:[box]},
 {name:'base',pivot:[0,1,1],rotation:[0,0,90]}]});
assert.deepEqual(rig.nodes.map(n=>n.name),['base','tip']);
xyz(point(rig.nodes[1].world,[2,1,2]),[0,-2,1]);
const bad=prepare({bones:[{name:'a',parent:'b',cubes:[null,box]},{name:'b',parent:'a'}]});
assert.equal(measure(bad).partial,true);assert.equal(bad.nodes.length,2);
assert.ok(bad.issues.has('hierarchy')&&bad.issues.has('invalid'));
const chain=prepare({bones:Array.from({length:1800},(_,i)=>({name:'n'+i,parent:'n'+(i+1)}))});
assert.equal(chain.nodes.length,1536);assert.ok(chain.issues.has('bones'));
const dense=prepare(geometry(box,{cubes:Array(4200).fill(box)}));
assert.equal(measure(dense).cubes,4096);assert.ok(dense.issues.has('cubes'));
assert.deepEqual(uvFaces(geometry()).map(f=>[f.face,f.x,f.y,f.width,f.height]),[
 ['north',16,16,16,16],['south',48,16,16,16],['east',0,16,16,16],
 ['west',32,16,16,16],['up',16,0,16,16],['down',32,0,16,16]
]);
const perFace={...box,uv:{east:{uv:[9,8],uv_size:[-3,-6]}}};
assert.deepEqual(uvFaces(geometry(perFace,{mirror:true})),[{face:'west',bone:'base',x:6,y:2,width:3,height:6}]);
assert.equal(uvFaces(geometry({...perFace,mirror:false},{mirror:true}))[0].face,'east');

const clip=animation({loop:true,bones:{BASE:{
 position:{0:[0,0,0],1:{pre:[2,4,6],post:[4,6,8]},2:[8,10,12]},
 scale:2,rotation:[0,0,'Math.sin(q.anim_time * 90) * 90']
}}});
assert.equal(clip.loop,true);assert.equal(clip.duration,2);
const track=clip.tracks.get('base');
assert.deepEqual(track.position({time:.5}),[1,2,3]);
assert.deepEqual(track.position({time:1}),[4,6,8]);
assert.deepEqual(track.position({time:1.5}),[6,8,10]);
pose(scene,clip,1);xyz(point(scene.nodes[0].world,[1,0,0]),[4,4,8]);
const sample=expr=>animation({bones:{base:{position:[expr,0,0]}}});
const xAt=(clip,s)=>{pose(scene,clip,s);return point(scene.nodes[0].world,[0,0,0])[0]};
near(xAt(sample('math.clamp(-1.5 * Math.cos(query.anim_time * 180), -2, 1)'),1),1);
near(xAt(sample('math.abs(math.mod(query.modified_distance_moved, 13) - 6.5)'),1),2.5);
near(xAt(sample('variable.modified_tcos0 * 6.0'),0),75);
near(xAt(sample('math.lerp(0,3,.5) + 2 / 4'),0),2);
for(const expr of ['globalThis.__must_not_run = true','1; return 4','Math.constructor(1)','q.__proto__','1/0','1+'.repeat(300)+'1']){
 const badClip=sample(expr);
 near(xAt(badClip,0),0);assert.ok(badClip.issues.has('expression'));
}
assert.equal(globalThis.__must_not_run,undefined);

// A four-colour atlas detects flipped UVs and missing rotations. The two
// facing quads are deliberately drawn in both orders to test depth and alpha.
const texture={width:2,height:2,data:new Uint8ClampedArray([
 255,0,0,255,0,255,0,255,0,0,255,255,255,255,255,255
])};
function draw(cubes,mirror=false,perspective=false){
 const geo=geometry(box,{cubes,mirror});
 geo.description={texture_width:2,texture_height:2};
 const model=prepare(geo),view={yaw:0,pitch:0,dx:0,dy:0,zoom:1,perspective};
 const scene=projectScene(measure(model),view,80,80,1);
 const image={width:80,height:80,data:new Uint8ClampedArray(80*80*4)};
 const frame={image,texture,depth:new Float32Array(80*80)};
 assert.equal(renderModel(model,scene,1,frame),true);
 return [[20,20],[60,20],[60,60],[20,60]].map(([x,y])=>{
  const offset=(80*y+x)*4;
  return [...image.data.slice(offset,offset+4)].map(v=>v>120?1:0).join('');
 });
}
const face=uv=>({...box,uv:{north:{uv:[0,0],uv_size:[2,2],...uv}}});
const red='1001',green='0101',white='1111',blue='0011',clear='0000';
assert.deepEqual(draw([face()]),[red,green,white,blue]);
assert.deepEqual(draw([face()],true),[green,red,blue,white]);
assert.deepEqual(draw([face({uv_rotation:90})]),[blue,red,green,white]);
assert.deepEqual(draw([face({uv_rotation:90})],true),[red,blue,white,green]);
assert.deepEqual(draw([face({uv:[0,2],uv_size:[2,-2]})]),[blue,white,green,red]);
assert.deepEqual(draw([face()],false,true),[red,green,white,blue]);
const back={...face({uv:[1,1],uv_size:[1,1]}),origin:[-8,0,0]};
for(const cubes of [[face(),back],[back,face()]])assert.deepEqual(draw(cubes),[red,green,white,blue]);
texture.data[3]=0;
assert.deepEqual(draw([face()]),[clear,green,white,blue]);
assert.deepEqual(draw([face(),back]),[white,green,white,blue]);
console.log('Entity view: hierarchy, UVs, depth, alpha, transforms, animation, Molang and model limits passed');


const {posedBounds,footprint,clearance,sample:sampleSweep}=require(require('node:path').resolve(process.argv[2]||'app/assets','entity-view.js'));
const tower=prepare(geometry({...box,size:[16,1040,16]}));
assert.deepEqual(footprint(measure(tower)),{width:1,height:65,below:0});
const asymmetric=prepare(geometry({...box,origin:[8,-8,-4]}));
const scaledBounds=posedBounds(asymmetric,null,0,2);
assert.deepEqual(footprint(scaledBounds),{width:6,height:1,below:1});
assert.deepEqual(clearance(scaledBounds,[7,3,2]),[1,2,-1]);
const hidden=prepare({bones:[{name:'parent',neverRender:true},{name:'kid',parent:'parent',cubes:[box]}]});
assert.equal(posedBounds(hidden,null,0,1,true),null);
assert.equal(posedBounds(hidden,null,0,1,false).height,1);
assert.equal(posedBounds(hidden,null,0,1,false,1).height,1);
const bounce=animation({animation_length:1,bones:{base:{position:{0:[0,0,0],0.5:[16,32,0],1:[0,0,0]}}}});
xyz(posedBounds(scene,bounce,.5,2).max,[3,6,1]);
assert.equal(measure(scene).height,1);
const framed=projectScene(measure(scene),{yaw:0,pitch:0,zoom:1,dx:0,dy:0,perspective:false,
 comparison:{bounds:measure(tower)}},480,480,1);
assert.ok(framed.offset>1);
const pixel=framed.project([.5,.25,0]);
xyz(framed.unproject(pixel.x,pixel.y),[.5,.25,0]);
(async()=>{
 const sweep=await sampleSweep(scene,bounce,2,false,-1,()=>false);
 xyz(sweep.min,[-1,0,-1]);xyz(sweep.max,[3,6,1]);
 assert.ok(sweep.partial&&sweep.samples>1&&sweep.samples<=61);
 assert.equal(await sampleSweep(scene,bounce,2,false,-1,()=>true),null);
 console.log('Posed, hidden, sampled and asymmetric bounds, fit, comparison and clearance passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
const sunken=measure(prepare(geometry({...box,origin:[-8,-8,-8],size:[16,40,16]})));
assert.equal(sunken.min[1],-.5);assert.equal(sunken.max[1],2);assert.equal(sunken.height,2.5);
assert.deepEqual(footprint(sunken),{width:1,height:2,below:.5});