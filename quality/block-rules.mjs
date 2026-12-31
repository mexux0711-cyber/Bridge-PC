// Node 22+. Use an optional extracted asset root for release verification.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',name+'.js')));
for(const file of ['pack-rules','validate','compat','script-files','bedrock-rules','definitions','blocks'])await load(file);
const api=await load('quality-core'),{parse,analyze,plan}=api;
const {analyzer}=await load('content-log');
const {inspect,blockRules,compare}=SuperiorBedrock;
const read=k=>readFileSync(new URL('block-rules-'+k+'.json',import.meta.url),'utf8');
const fixture=k=>JSON.parse(read(k));
const A=fixture('geometry'),B=fixture('floor');
const p='BP/blocks/refurbished/testa/tdtd.json',floor='BP/blocks/floor.json';
const client='RP/blocks.json',atlas='RP/textures/terrain_texture.json',png='RP/textures/blocks/tdtd.png';
const root='minecraft:block',g='minecraft:geometry',m='minecraft:material_instances',ao='ambient_occlusion';
const cube='minecraft:geometry.full_block',pair='block.pair',shadow='block.material.ao';
const context=(files,extra={})=>({bp:'BP',rp:'RP',roots:['BP','RP'],files:new Map(files),config:{targetVersion:'1.26.70'},...extra});
const a=inspect(A),b=inspect(B);
console.log('Reported files before any edits',a.map(x=>x.code),b.map(x=>x.code));
assert.deepEqual(a.map(x=>x.code),[pair]);
assert.deepEqual(b.map(x=>x.code),[shadow,shadow,shadow]);
assert.deepEqual(b.map(x=>x.path),['*','up','down'].map(face=>[root,'components',m,face,ao]));
assert(b.every(x=>x.severity==='error'&&x.fix.value===1));
const block=(components,format_version='1.26.50',permutations=[])=>({format_version,[root]:{components,permutations}});
const geom={[g]:cube},materials={[m]:{'*':{texture:'stone',render_method:'opaque'}}};
const both={...geom,...materials};

// Native placement diagnostics and span edits are versioned per document.
{
 const d='minecraft:placement_direction',pos='minecraft:placement_position',card='minecraft:cardinal_direction',
  n='minecraft:sixteen_way_rotation',h='minecraft:vertical_half',multi='minecraft:multi_block',link='n_way_visual_rotation';
 const enable=(...states)=>({enabled_states:states});
 const visual={[g]:{identifier:'geometry.probe',[link]:{y:n}},...materials};
 const state=(value,t)=>"query.block_state( '"+value+"' ) == "+t;
 const doc=(traits={},condition=state(h,"'top'"),components=visual,v='1.26.40')=>({
  format_version:v,[root]:{description:{identifier:'test:block',traits},components,permutations:[{condition,components:{}}]}});
 const ok={[d]:enable(n),[pos]:enable(h,'minecraft:block_face')};
 const codes=x=>inspect(x).filter(r=>r.code.startsWith('block.placement.')).map(r=>r.code.split('.').pop());
 for(const version of ['1.26.40','1.26.50','1.26.60','1.26.70']){
  for(const condition of [state(h,"'top'"),state(h,"'bottom'"),state(h,'variable.result'),
    'q.block_state("minecraft:vertical_half")== "bottom"',state(n,'15'),state(n,'0'),state(n,'16 - 1')])
   assert.deepEqual(codes(doc(ok,condition,visual,version)),[]);
  for(const [name,value] of [[n,'16'],[n,"'3'"],[h,"'upper'"],[h,'0']])
   assert.deepEqual(codes(doc(ok,state(name,value),visual,version)),['value']);
  const multiOnly={[multi]:{direction:'up',...enable('minecraft:multi_block_part')}};
  assert.deepEqual(codes(doc({...multiOnly,[pos]:enable(h)},'',both,version)),['multi_trait']);
  assert.deepEqual(codes(doc({...multiOnly,[d]:enable(n)},'',both,version)),['multi_direction']);
  assert.deepEqual(codes(doc({...multiOnly,[d]:enable(card)},'',{...visual,[g]:{identifier:'geometry.probe',[link]:{y:card}}},version)),['multi_visual']);
  assert.deepEqual(codes(doc({...multiOnly,[d]:enable(card)},'',both,version)),[]);
 }
 assert.deepEqual(codes(doc(ok,'',visual,'1.26.30')),['rotation_format']);
 assert.deepEqual(codes(doc({[pos]:enable(h)},state(h,"'bottom'"),both,'1.20.20')),[]);
 const suggestions=SuperiorBedrock.placementValues;
 assert.deepEqual(suggestions(doc(ok),state(h,'')),["'bottom'","'top'"]);
 assert.deepEqual(suggestions(doc(ok),state(n,'')),Array.from({length:16},(_,i)=>String(i)));
 assert.deepEqual(suggestions(doc(ok,'',visual,'1.26.30'),state(n,'')),[]);
 assert.deepEqual(suggestions(doc(),state(h,'')),[]);
 const duplicate=doc(ok);
 duplicate[root].permutations[0].components=visual;
 for(const input of [doc(),doc({[d]:enable(h)},state(h,"'top'"),both),doc(ok,state(h,"'upper'")),
    doc({[pos]:enable('minecraft:block_face'),[d]:enable(n)}),duplicate]){
  const text=JSON.stringify(input,null,2).replace('"description"','/* keep */ "description"').replaceAll('\n','\r\n');
  const ctx=context([[p,text]]);
  const rows=(await analyze(ctx,{scripts:false})).results.filter(r=>r.code.startsWith('block.placement.'));
  assert.ok(rows.some(row=>row.edit),rows.map(r=>r.code));
  const changed=plan(ctx.files,rows)[0].text;
  assert.equal(ctx.files.get(p),text);
  assert(changed.includes('/* keep */')&&changed.includes('\r\n'));
  assert.deepEqual(codes(parse(changed).doc),[]);
 }
 console.log('Placement states, literal Molang, independent multi-block restrictions, suggestions and JSONC previews passed.');
}
for (const key of ['minecraft:item_visual','minecraft:embedded_visual']) {
 const nested={[key]:{geometry:cube,material_instances:{'*':{texture:'stone',[ao]:true}}}};
 const issue=inspect(block(nested)).find(i=>i.code===shadow);
 assert.equal(issue?.fix?.value,1,key);
 assert.ok(issue.path.includes(key));
}
for(const v of ['1.20.80','1.21.49','1.21.50','1.21.60','1.21.70','1.21.79','1.21.80','1.21.130','1.26.0',
 '1.26.10','1.26.19','1.26.20','1.26.30','1.26.40','1.26.50','1.26.60','1.26.70','1.26.100']){
 const future=v==='1.26.100',strict=compare(v,'1.26.20')>=0,mixed=compare(v,'1.21.60')>=0,paired=compare(v,'1.21.80')>=0;
 const rules=blockRules(v);
 assert.equal(rules.numericAO,strict);assert.equal(rules.pair,paired);
 assert.equal(rules.ao.default,strict?1:true);assert.equal(rules.provisional,future);
 for(const val of [undefined,true,false,0,0.5,1,1.0,10,-0.1,10.1,null,'1']){
  const doc=block({...geom,[m]:{top:{texture:'stone',...(val===undefined?{}:{[ao]:val})}}},v);
  const hit=inspect(doc,{target:'1.26.70'}).find(x=>x.code===shadow);
  const ok=val===undefined||(!strict&&typeof val==='boolean')||(mixed&&Number.isFinite(val)&&val>=0&&val<=10);
  assert.equal(!hit,ok,v+' '+val);
  if(hit){
   if(future)assert(hit.severity==='compatibility'&&!hit.fix);
   if(hit.fix)assert(!future&&strict&&val===true);
  }
 }
 for(const [base,over,expected] of [[geom,null,true],[materials,null,true],[both,null,false],[{},null,false],
   [both,geom,false],[both,materials,false],[{},geom,true],[{},materials,true],[geom,materials,true]]){
  const issues=inspect(block(base,v,over?[{condition:'true',components:over}]:[])).filter(x=>x.code===pair);
  assert.equal(issues.length,Number(expected&&paired),v+JSON.stringify(base));
  if(future)assert(issues.every(x=>x.severity==='compatibility'&&!x.fix));
 }
}
const latin=inspect(B);globalThis.BridgeLocale={code:'es'};
assert.notEqual(inspect(B)[0].message,latin[0].message);
assert.notEqual(inspect(A)[0].solution,a[0].solution);
delete globalThis.BridgeLocale;
const filesA=[[p,read('geometry')],[client,read('client')],[atlas,JSON.stringify({texture_data:{dr_tdtd:{textures:'textures/blocks/tdtd'}}})],[png,null]];
const ctx=context(filesA,{opacity:new Map([[png,'opaque']])});
const result=await analyze(ctx),issue=result.results.find(x=>x.code===pair);
assert(issue?.edit&&issue.chooseTexture);
assert.equal(result.textures.get('dr_tdtd'),png);
const [fixed]=plan(ctx.files,[issue]);assert.equal(fixed.path,p);assert.deepEqual(JSON.parse(fixed.text),fixture('repaired'));
assert.equal(ctx.files.get(client),read('client'));assert.equal(ctx.files.get(p),read('geometry'));
assert(!(await analyze({...ctx,files:new Map([...ctx.files,[p,fixed.text]])})).results.some(x=>x.edit));
for(const no of [client,atlas,png,'opacity']){
 const bad=context(filesA.filter(([path])=>path!==no),{opacity:no==='opacity'?new Map():ctx.opacity});
 const errors=(await analyze(bad)).results;
 assert(!errors.find(x=>x.code===pair)?.edit,'unverified '+no);
 if(no===atlas||no===png)assert(errors.some(x=>x.code===(no===atlas?'atlas.missing':'texture.missing')));
}
const before='\uFEFF'+read('floor').replace(/\r?\n/g,'\r\n').replace('"*": {','"*": { // material');
const floorCtx=context([[floor,before]]);
const floorIssues=(await analyze(floorCtx)).results;
const edits=floorIssues.filter(x=>x.edit);
assert.equal(edits.length,3);
assert(floorIssues.some(x=>x.code==='culling.missing'&&x.component==='dr:blocks_culling'));
assert(floorIssues.some(x=>x.code==='atlas.missing'&&x.component==='dr:hotel_wooden_floor_planks'));
assert.deepEqual(edits.map(x=>x.keys),b.map(x=>x.path));
const after=plan(floorCtx.files,edits)[0].text;
assert.equal(after,before.replaceAll('"ambient_occlusion": true','"ambient_occlusion": 1.0'));
assert.equal(inspect(parse(after).doc).length,0);
assert.equal(inspect(parse(plan(floorCtx.files,edits.slice(0,1))[0].text).doc).length,2);
assert.equal(floorCtx.files.get(floor),before);

// Validate culling, shape and terrain independently. An item atlas cannot stand
// in for a terrain atlas, and an unresolved reference may come from another pack.
const id=B[root].description.identifier;
const linked=context([[floor,after],['RP/block_culling/rules.json',JSON.stringify({'minecraft:block_culling_rules':{
 description:{identifier:'dr:blocks_culling'},rules:[]}})],[atlas,JSON.stringify({texture_data:{[id]:{textures:'textures/blocks/tdtd'}}})],[png,null]]);
assert(!(await analyze(linked)).results.some(x=>x.code.endsWith('.missing')&&!x.code.startsWith('manifest')));
const external={...floorCtx,resources:new Set(['culling:dr:blocks_culling','atlas:'+id])};
assert(!(await analyze(external)).results.some(x=>['atlas.missing','culling.missing'].includes(x.code)));
const fakeAtlas=context(filesA.map(([path,v])=>[path===atlas?atlas.replace('terrain','item'):path,v]),{opacity:ctx.opacity});
assert(!(await analyze(fakeAtlas)).results.find(x=>x.code===pair)?.edit);
const broken=context(filesA.map(([path,v])=>[path===png?png.toUpperCase():path,v]),{opacity:ctx.opacity});
const mismatch=(await analyze(broken)).results;
assert(mismatch.some(x=>x.code==='texture.missing'&&x.severity==='warning')&&!mismatch.some(x=>x.edit));
const source=read('geometry').replace('"components": {','"components": { // retain me').replace('"minecraft:geometry.full_block"','"minecraft:geometry.full_block", /* trailing */');
const commented={...ctx,files:new Map([...filesA,[p,source]])};
const comments=(await analyze(commented)).results.find(x=>x.code===pair);
const updated=plan(commented.files,[comments])[0].text;
assert(updated.includes(' // retain me')&&updated.includes('/* trailing */'));
assert.deepEqual(JSON.parse(JSON.stringify(parse(updated).doc)),fixture('repaired'));
assert.throws(()=>plan(commented.files,[comments,comments]),/changed/);
assert.throws(()=>plan(ctx.files,[comments]),/changed/);
const legacy={...ctx,files:new Map([...filesA,[p,read('initial')]])};
assert(!(await analyze(legacy)).results.some(x=>x.edit));
const preview=(await analyze(legacy,{target:'1.26.50'})).results;
assert(preview.some(x=>x.code==='migration.materials'&&x.requiresFormat&&x.edit));
const migrated=JSON.parse(plan(legacy.files,preview)[0].text);
assert.deepEqual(migrated[root].components,fixture('repaired')[root].components);
assert.equal(migrated.format_version,'1.26.50');assert.equal(legacy.files.get(p),read('initial'));
assert(!(await analyze(legacy,{target:'1.26.100'})).results.some(x=>x.edit));
const sides=['up','down','north','south','east','west'];
const pixels=new Map(sides.map(side=>['RP/textures/blocks/'+side+'.png','opaque']));
const multi=context([[p,read('initial')],[client,JSON.stringify({'dr:tdtd':{textures:Object.fromEntries(sides.map(k=>[k,k]))}})],
 [atlas,JSON.stringify({texture_data:Object.fromEntries(sides.map(k=>[k,{textures:'textures/blocks/'+k}]))})],
 ...[...pixels.keys()].map(k=>[k,null])],{opacity:pixels});
const batch=await analyze(multi,{target:'1.26.50'});
const byFace=JSON.parse(plan(multi.files,batch.results)[0].text)[root].components[m];
assert.deepEqual(sides.map(k=>byFace[k].texture),sides);
const partial={...ctx,opacity:new Map([[png,'blend']])};
const selected=await api.chooseTexture(partial,result,issue,'dr_tdtd');
assert.equal(JSON.parse(plan(partial.files,[selected])[0].text)[root].components[m]['*'].render_method,'blend');
assert.equal(await api.chooseTexture(ctx,result,issue,'missing'),undefined);
const registration=await api.registerTexture(ctx,'dr:second','textures/blocks/tdtd');
assert.equal(JSON.parse(plan(ctx.files,[registration])[0].text).texture_data['dr:second'].textures,'textures/blocks/tdtd');
assert.equal(await api.registerTexture(ctx,'dr_tdtd','textures/blocks/tdtd'),undefined);
assert.equal(await api.registerTexture(ctx,'dr:new','textures/../blocks/tdtd'),undefined);
const log=analyzer(ctx,result.ids);
const msg='[Blocks][error] Block needs both a "geometry" and "material_instances" component.';
await log.feed(msg+'\nblocks/refurbished/testa/tdtd.json\n'+msg+'\nblocks/refurbished/testa/tdtd.json\n'+
 '[Blocks][error] external:unrelated '+p+' '+msg+'\n[Blocks:error] dr:tdtd ambient_occlusion requires a number\n');
assert.equal(log.rows[0].hint,'pair');assert.equal(log.rows[0].category,'Blocks');assert.equal(log.rows[0].path,p);
assert.equal(log.rows[0].count,2);assert.equal(log.rows[1].origin,'external');assert(!log.rows[1].path);
assert.equal(log.rows[2].hint,'ao');
for(const code of ['pt','fr','de','ru','zh','zh-TW','ja','ko','nl']){
 globalThis.BridgeLocale={code,text:k=>k};
 for(const [doc,original] of [[A,a],[B,b]]){
  const localized=inspect(doc)[0];
  for(const key of ['message','cause','solution','consequence'])assert.notEqual(localized[key],original[0][key],code+' '+key);
 }
}
delete globalThis.BridgeLocale;
const unknown={'minecraft:unknown_future_field':{},'demo:tool':{}};
assert.deepEqual(inspect(block(unknown)).map(x=>x.code),['block.unknown']);
assert.deepEqual(inspect(block(unknown,'1.28.0')).map(x=>x.code),['bedrock.future']);
assert(!inspect(block({...both,[m]:{'*':'wood',wood:{texture:'oak_planks'}}})).length);
assert(inspect(block({...both,[m]:{'*':'loop',loop:'*'}})).some(x=>x.code==='block.material.reference'));
assert.deepEqual(inspect(block({...both,[m]:{'*':{texture:'stone',[ao]:0.5}}},'1.21.50'),
 {experiments:{upcomingCreatorFeatures:true}}),[]);
const cache=new Map(),memo=await analyze(ctx,{cache});
assert((await analyze(ctx,{cache})).reusedChecks>0);
const withoutImage={...ctx,files:new Map(ctx.files)};
withoutImage.files.delete(png);
const reduced=await analyze(withoutImage,{cache});
assert(reduced.reusedChecks>0&&reduced.results.some(x=>x.code===pair&&!x.edit));
const otherConfig={...ctx,config:{...ctx.config,experimentalGameplay:{upcomingCreatorFeatures:true}}};
assert.equal((await analyze(otherConfig,{cache})).reusedChecks,0);
assert.equal((await analyze(otherConfig,{cache,target:'1.26.70'})).reusedChecks,0);
globalThis.BridgeLocale={code:'es'};
assert.equal((await analyze(otherConfig,{cache,target:'1.26.70'})).reusedChecks,0);
delete globalThis.BridgeLocale;
assert(memo.results.find(x=>x.code===pair).edit);
console.log('Block rule matrix, both reports, JSONC, resource evidence, migration, portable fixes, locale coverage, cache invalidation and logs passed.');
