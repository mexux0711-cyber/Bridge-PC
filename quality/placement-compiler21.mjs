// Superior Bridge · IMe and Hirxs · GPL-3.0
// Run against the shared source or the assets extracted from a release.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',name+'.js')));
for(const name of ['script-files','bedrock-rules'])await load(name);
const {inspect,placementValues}=SuperiorBedrock;
const key='minecraft:block',direction='minecraft:placement_direction',position='minecraft:placement_position';
const turn='minecraft:sixteen_way_rotation',half='minecraft:vertical_half',face='minecraft:block_face';
const cardinal='minecraft:cardinal_direction',lamp='minecraft:light_emission';
const enabled=(...enabled_states)=>({enabled_states});
const q=name=>"q.block_state('"+name+"')";
const sample=(...conditions)=>({format_version:'1.26.70',[key]:{
 description:{identifier:'demo:signal',traits:{[direction]:enabled(turn),[position]:enabled(half,face)},
  states:{'demo:color':['red','blue'],'demo:on':[false,true],'demo:level':{values:{min:-1,max:2}}}},
 components:{[lamp]:0},permutations:conditions.map((condition,i)=>({condition,components:{[lamp]:i+1}}))
}});
const rows=(doc,opts)=>inspect(doc,opts).filter(x=>x.code.startsWith('block.placement.'));
const codes=(...conds)=>rows(sample(...conds)).map(x=>x.code.split('.').pop());
const expr=q(turn),color=q('demo:color'),on=q('demo:on'),level=q('demo:level');
const missA=turn.replace('craft','craf'),missB=turn.replace('rotation','rotateon');
const bad=sample(q(missA)+' == 3 || '+expr+' == 6','8 == '+q(missB));
const original=JSON.stringify(bad);
const faults=rows(bad);
assert.deepEqual(faults.map(x=>x.code),['block.placement.state','block.placement.state']);
assert.deepEqual(faults.map(x=>x.path),[0,1].map(i=>[key,'permutations',i,'condition']));
assert.deepEqual(faults.map(x=>x.component),[missA,missB]);
for(const x of faults){
 assert.equal(x.severity,'error');
 assert(!x.fix&&x.solution.includes(turn));
 assert(bad[key].permutations[x.path[2]].condition.slice(x.literalOffset).startsWith(x.component));
}
assert.equal(JSON.stringify(bad),original);
assert.deepEqual(codes(...Array.from({length:16},(_,n)=>expr+' == '+n)),[]);
assert.deepEqual(codes(expr+' == 2',expr+' == 12'),[]); // Values without an explicit rule can use the base component.
assert.deepEqual(codes('q.block("demo:color") == 0'),['query']);
assert.deepEqual(codes("query.block_stte('demo:color')"),['query']);
assert.deepEqual(codes('q.block_state()'),['query']);
assert.deepEqual(codes(q('demo:level2')+' == 0'),['state']);
assert(rows(sample(q('demo:levle'))).some(x=>x.code==='block.placement.state'&&x.solution.includes('demo:level')));
assert.deepEqual(codes("query.block_state('demo:color') == 'blue'",on,'!'+on,level+'==-1'),[]);
assert.deepEqual(codes("("+level+") == 3 || 'cyan' == "+color),['domain','domain']);
assert.deepEqual(codes(level+" == '2'"),['domain']);
assert.deepEqual(codes(on+" == 'true'"),['domain']);
assert.deepEqual(codes(on+' == 1',on+' == false'),[]);
assert.deepEqual(codes(q(face)+" == 'left'"),['domain']);
assert.deepEqual(codes(level+' == v.test',level+' == 6 - 4','"q.block_state(\\\'other:test\\\')"'),[]);
assert.deepEqual(codes(level+' > 1 && '+level+' <= 1'),['unreachable']);
assert.deepEqual(codes('false','0','true','1'),['unreachable','unreachable']);
// Unary negation binds more tightly than ==. Never invert the whole comparison.
assert.deepEqual(codes('!'+level+' != 1 && '+level+' == 2'),[]);
assert.deepEqual(codes('!('+level+' == 1) && '+level+' == 1'),['unreachable']);
assert.deepEqual(codes('!('+on+' || !'+on+')'),['unreachable']);
assert.deepEqual(codes(expr+' == 2 && '+expr+' == 12'),['unreachable']);
assert.deepEqual(codes(expr+' == 2 && '+expr+' == 12 || '+expr+' == 7'),[]);
assert.deepEqual(codes(color+" == 'red' && "+level+' == 1'),[]);
assert.deepEqual(codes(expr+' == 1','(1) == ('+expr+')'),['conflict']);
assert.deepEqual(codes(expr+' == 1',expr+' == 1 && '+on),[]);
const same=sample(on,on);
same[key].permutations[1].components={[lamp]:1};
assert.deepEqual(rows(same),[]);
same[key].permutations[1].components={'minecraft:light_dampening':7};
assert.deepEqual(rows(same),[]);
const custom=sample(q('demo:unknown'));
custom[key].description.states['demo:unknown']=[true,false];
custom[key].components['demo:parameters']={label:q(missA)};
custom[key].components['minecraft:display_name']=q(missA);
assert.deepEqual(rows(custom),[]);
custom[key].description.states['demo:unknown']=[true,'off'];
assert(rows(custom).some(x=>x.code==='block.placement.declaration'));
assert.deepEqual(placementValues(sample(),color+' == '),["'red'","'blue'"]);
assert.deepEqual(placementValues(sample(),level+' == '),['-1','0','1','2']);
assert.deepEqual(placementValues(sample(),on+' == '),['false','true']);
const corner=sample(q(cardinal)+" == 'north'",q('minecraft:corner')+" == 'inner_left'",q('minecraft:connection_east'));
corner[key].description.traits={[direction]:enabled('minecraft:corner_and_cardinal_direction'),'minecraft:connection':enabled('minecraft:cardinal_connections')};
assert.deepEqual(rows(corner),[]);
const legacyCorner=structuredClone(corner);
legacyCorner.format_version='1.21.90';
assert.deepEqual(placementValues(legacyCorner,q('minecraft:connection_east')+' == '),[]);
assert.deepEqual(rows(legacyCorner).map(x=>x.severity),['compatibility','compatibility']);
legacyCorner.format_version='1.21.130';
assert.deepEqual(rows(legacyCorner,{experiments:{enableGameTestFramework:true,upcomingCreatorFeatures:true}}),[]);
const multi=sample(q('minecraft:multi_block_part')+' == 2');
multi[key].description.traits={'minecraft:multi_block':{...enabled('minecraft:multi_block_part'),direction:'up',parts:3}};
assert.deepEqual(rows(multi),[]);
const horizontal=structuredClone(multi);
horizontal.format_version='1.26.40';
horizontal[key].description.traits['minecraft:multi_block'].direction='north';
assert.deepEqual(rows(horizontal).map(x=>x.severity),['compatibility']);
assert.deepEqual(rows(horizontal,{experiments:{upcomingCreatorFeatures:true}}),[]);
horizontal.format_version='1.26.50';
assert.deepEqual(rows(horizontal),[]);
multi[key].description.traits['minecraft:multi_block'].parts=2;
assert(rows(multi).some(x=>x.code==='block.placement.domain'));
const experimental=sample(expr+' == 0');
experimental.format_version='1.26.30';
assert.deepEqual(rows(experimental).map(x=>x.code),['block.placement.rotation_format']);
const future=structuredClone(bad);future.format_version='1.99.99';
assert(rows(future).every(x=>x.severity!=='error'));
const legacy=sample("q.block_property('demo:lamp') == true");
legacy.format_version='1.19.0';
legacy[key].description={identifier:'demo:signal',properties:{'demo:lamp':[true,false]}};
assert.deepEqual(rows(legacy),[]);
const partial={platform:'Android'};
for(const s of [' '.repeat(8200)+expr,'q.block_state(v.name) == 0']){
 const warnings=rows(sample(s),partial);
 assert(warnings.some(x=>x.code==='block.placement.partial'&&x.incomplete&&x.severity!=='error'),s.slice(0,80));
}
console.log('PASS declared state references, query syntax, typed values, unreachable conditions, precedence, limits and legacy cases');
const {analyze}=await load('quality-core');
const file='BP/blocks/signal.json',files=new Map();
const ctx={bp:'BP',roots:['BP'],files,config:{targetVersion:'1.26.70'}};
const text=JSON.stringify(sample(q(missA)+' == 1 || '+q(missB)+' == 2')).replace(missA,'\\u006d'+missA.slice(1));
files.set(file,text);
const run=async()=> (await analyze(ctx,{scripts:false})).results.filter(x=>x.code==='block.placement.state');
const issues=await run();
assert.equal(issues.length,2);
assert.equal(issues[0].column,text.indexOf('\\u006d')+1);
assert.equal(issues[1].column,text.indexOf(missB)+1);
files.set(file,JSON.stringify(sample(expr+' == 1 || '+expr+' == 2')));
assert.deepEqual(await run(),[]);
console.log('PASS distinct locations, escaped strings, corrections on the same context');
