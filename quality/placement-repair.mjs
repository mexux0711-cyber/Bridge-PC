// Superior Bridge · IMe and Hirxs · GPL-3.0
// Exercise the editor modules in the source tree or in an extracted release.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
async function test(name,fn){await fn();console.log('PASS',name)}
const load=name=>import(pathToFileURL(resolve(process.argv[2]||'app/assets',name+'.js')));
for(const file of ['script-files','bedrock-rules','blocks','block-assist'])await load(file);
const {parse,plan,analyze}=await load('quality-core');
const root='minecraft:block',path='BP/blocks/probe.json',half='minecraft:vertical_half',
 turn='minecraft:sixteen_way_rotation',face='minecraft:block_face',
 dir='minecraft:placement_direction',pos='minecraft:placement_position';
const enabled=(...enabled_states)=>({enabled_states});
const both={[dir]:enabled(turn),[pos]:enabled(half)};
const q="q.block_state('"+half+"')",r='query.block_state( "'+turn+'" )';
const make=(traits,condition=q+" == 'top'")=>({
 format_version:'1.26.40',[root]:{
  description:{identifier:'test:probe',traits},
  components:{'minecraft:geometry':{identifier:'geometry.test',n_way_visual_rotation:{y:turn}},
   'minecraft:material_instances':{'*':{texture:'stone',render_method:'opaque'}}},
  permutations:[{condition,components:{'minecraft:light_emission':7}}]
 }
});
const review=async text=>{
 const files=new Map([[path,text]]);
 const ctx={files,roots:['BP','RP'],bp:'BP',rp:'RP',config:{targetVersion:'1.26.70'}};
 const rows=(await analyze(ctx,{scripts:false})).results.filter(x=>x.code.startsWith('block.placement.'));
 const proposed=(chosen=rows)=>plan(files,chosen)[0]?.text;
 return {files,rows,proposed};
};
const traits=text=>JSON.parse(JSON.stringify(parse(text).doc[root].description.traits));
await test('combined, reverse, missing and already correct traits are independent of selection order',async()=>{
 for(const value of [{[dir]:enabled(half)},{[pos]:enabled(turn)},undefined,{},
  {[pos]:enabled(half)},{[dir]:enabled(turn)},{[pos]:enabled(turn),[dir]:enabled(half)}]){
  const text=JSON.stringify(make(value),null,2);
  const {files,rows,proposed}=await review(text);
  assert(rows.every(x=>x.edit));
  const after=proposed();
  assert.deepEqual(traits(after),both);
  assert.equal(proposed(rows.toReversed()),after);
  assert.equal(files.get(path),text);
  assert.throws(()=>plan(new Map([[path,text+' ']]),rows),/changed/);
  const again=await review(after);
  assert.deepEqual(again.rows,[]);
  assert.equal(again.proposed(),undefined);
  if(rows.length===2)for(const row of rows){
   const partial=await review(proposed([row]));
   assert.equal(partial.rows.length,1);
   assert.deepEqual(traits(partial.proposed()),both);
  }
 }
});
await test('JSONC, offsets, additional traits, duplicate target, and unrelated errors survive',async()=>{
 const other={'example:keep':{raw:3.14}};
 const value={...other,[dir]:{...enabled(half),y_rotation_offset:180,flag:true},[pos]:enabled(face)};
 const doc=make(value);
 doc[root].description.identifier='invalid';
 const text='\ufeff'+JSON.stringify(doc,null,2).replaceAll('\n','\r\n')
  .replace('"'+half+'"','/* keep */ "'+half+'", // trailing')
  .replace('3.14','3.1400');
 const {proposed,rows}=await review(text);
 const after=proposed();
 assert.deepEqual(traits(after),{...other,[dir]:{...enabled(turn),y_rotation_offset:180,flag:true},[pos]:enabled(face,half)});
 for(const part of ['\ufeff','\r\n','/* keep */','// trailing','3.1400'])assert(after.includes(part));
 assert.throws(()=>proposed(rows.filter(row=>row.code.endsWith('.trait'))),/conflict/);
 const duplicate=await review(JSON.stringify(make({...both,[dir]:enabled(turn,half)})));
 assert.deepEqual(traits(duplicate.proposed()),both);
 const removable=make({[dir]:enabled(half),[pos]:enabled(face)});
 delete removable[root].components['minecraft:geometry'].n_way_visual_rotation;
 const withComment=JSON.stringify(removable).replace('"'+half+'"','/* keep */ "'+half+'"');
 const single=(await review(withComment)).proposed();
 assert(single.includes('/* keep */'));
 assert.deepEqual(traits(single),{[pos]:enabled(face,half)});
 removable[root].description.traits={[dir]:enabled(face)};
 const missing=await review(JSON.stringify(removable));
 assert.equal(missing.rows.length,2);
 assert.deepEqual(traits(missing.proposed()),{[pos]:enabled(face,half)});
 assert.equal(missing.proposed(),missing.proposed(missing.rows.toReversed()));
 const unsafe=await review(JSON.stringify(make({[pos]:{enabled_states:'invalid'}})));
 assert.throws(()=>unsafe.proposed(),/conflict/);
 assert.deepEqual(traits(unsafe.proposed(unsafe.rows.filter(row=>row.component===turn))),
  {[pos]:{enabled_states:'invalid'},[dir]:enabled(turn)});
});
await test('removing a final misplaced trait never activates JSON inside a comment',async()=>{
 const source=make({[pos]:enabled(face),[dir]:enabled(half)});
 delete source[root].components['minecraft:geometry'].n_way_visual_rotation;
 source[root].description.states={'lab:keep':[1,2],'lab:second':[3,4]};
 for(const comment of ['// keep, "lab:fake":{"enabled_states":["lab:test"]}','// keep, this comment','/* keep */']){
  const text=JSON.stringify(source)
   .replace('"'+half+'"]}','"'+half+'"]} '+comment+'\r\n')
   .replace('[1,2],','[1,2] /* later comment */,');
  const {rows,proposed}=await review(text);
  assert.equal(rows.length,1);
  const after=proposed();
  assert.deepEqual(traits(after),{[pos]:enabled(face,half)});
  assert.equal(after.split(comment).length,2);
  assert(after.includes('"lab:keep":[1,2] /* later comment */,"lab:second":[3,4]'));
 }
});
await test('placement repairs reject an increase beyond the combination limit only',async()=>{
 const states=Object.fromEntries(['a','b','c'].map(k=>['lab:'+k,Array.from({length:16},(_,i)=>i)]));
 const doc=make({[dir]:enabled('minecraft:facing_direction')});
 delete doc[root].components['minecraft:geometry'].n_way_visual_rotation;
 const d=doc[root].description;
 d.states={...states,'lab:d':[true,false]};
 assert.equal(BedrockBasics.block.combinations(d),49152);
 const text=JSON.stringify(doc),{files,proposed}=await review(text);
 assert.throws(()=>proposed(),e=>e.message==='combinations'&&e.count===98304&&e.path===path);
 assert.equal(files.get(path),text);
 d.traits={[dir]:enabled('minecraft:cardinal_direction')};
 const exact=(await review(JSON.stringify(doc))).proposed();
 assert.equal(BedrockBasics.block.combinations(parse(exact).doc[root].description),65536);
 d.traits={[dir]:enabled('minecraft:facing_direction',half)};
 const legacy=(await review(JSON.stringify(doc))).proposed();
 assert.equal(BedrockBasics.block.combinations(parse(legacy).doc[root].description),98304);
 assert.deepEqual(traits(legacy),{[dir]:enabled('minecraft:facing_direction'),[pos]:enabled(half)});
});
await test('nested and reversed comparisons report both values, with exact separate locations',async()=>{
 for(const expr of ["("+q+") == 'upper'","'upper' != (("+q+"))","16 == "+r,r+" == ((16))"]){
  const rows=SuperiorBedrock.inspect(make(both,expr));
  assert.equal(rows.filter(x=>x.code==='block.placement.value').length,1,expr);
 }
 const expr="("+q+") == 'upper' || ('3') == ("+r+")";
 const {rows,proposed}=await review(JSON.stringify(make(both,expr)));
 assert.deepEqual(rows.map(x=>x.component),[half,turn]);
 assert(rows[0].column<rows[1].column);
 const read=a=>JSON.parse(proposed(a))[root].permutations[0].condition;
 assert.equal(read(),expr.replace("'upper'","'top'").replace("'3'",'3'));
 assert.equal(read(rows.toReversed()),read());
 assert.equal(read([rows[0]]),expr.replace("'upper'","'top'"));
 const bad=await review(JSON.stringify(make(both,q+" == 'upper' || "+r+" == 16")));
 assert.equal(bad.rows.length,2);
 assert.equal((await review(bad.proposed())).rows.length,1);
 const twice=await review(JSON.stringify(make(both,q+" == 'upper' || "+q+" == 'upper'")));
 assert.equal(twice.rows.length,2);
 assert.equal((await review(twice.proposed([twice.rows[0]]))).rows.length,1);
 assert.equal((await review(twice.proposed())).rows.length,0);
 const invalid={...twice.rows[0],edit:{...twice.rows[0].edit,after:"'other'"}};
 assert.throws(()=>twice.proposed([invalid]),/conflict/);
 for(const condition of [q+' == variable.x',r+' == (16 + v.x)','v.x + 16 == '+r,
  'math.abs('+r+') == 17',q+" == 'x' + v.x",'"'+q+" == 'upper'"+'"',' '.repeat(8192)+r+' == 16']){
  assert.deepEqual(SuperiorBedrock.inspect(make(both,condition)),[],condition);
 }
 assert.deepEqual(SuperiorBedrock.blockStateReferences('"'+q+'" || '+r+' == v.x'),[turn]);
});
await test('Monaco replaces complete quoted values and handles either operand',async()=>{
 let provider;
 SBBlockAssist.editor({languages:{registerCompletionItemProvider:(_,p)=>provider=p,CompletionItemKind:{Value:1}},
  Range:class {constructor(l,a,m,b){this.start=a-1;this.end=b-1}}});
 for(const [expression,expected] of [
  ["("+q+") == ('t|')","'top'"],["'|felt' != ("+q+")","'bottom'"],
  [r+" == '1|2'",'12'],['"|3" == '+r,'3'],['(|) == ('+r+')','15'],
  ["("+r+") == '|",'4'],[q+" == | && "+r+" == 1","'bottom'"]
 ]){
  const text=JSON.stringify(make(both,expression)),at=text.indexOf('|'),source=text.replace('|','');
  const model={uri:{path:'/BP/blocks/lab.json'},getValueLength:()=>source.length,getValue:()=>source,
   getVersionId:()=>1,isDisposed:()=>false,getOffsetAt:()=>at,getLineContent:()=>source};
  const items=await provider.provideCompletionItems(model,{lineNumber:1,column:at+1});
  const item=items?.suggestions.find(it=>it.label===expected);
  assert(item,expression);
  const result=JSON.parse(source.slice(0,item.range.start)+item.insertText+source.slice(item.range.end));
  const condition=result[root].permutations[0].condition;
  assert(condition.includes(expected)&&!condition.includes("''"),condition);
  assert.deepEqual(SuperiorBedrock.inspect(result),[],condition);
 }
});
