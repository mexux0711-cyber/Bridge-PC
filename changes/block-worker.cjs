// Exercise one Monaco document through successive format edits in the prepared or shipped pack.
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join,resolve} = require('node:path');
const {execFileSync} = require('node:child_process');
const vm = require('node:vm');
const assets = resolve(process.argv[2] || 'app/assets');
// The app's virtual FS creates entries in ZIP order, without recursive mkdir.
const names=execFileSync(process.platform==='win32'?'tar.exe':'unzip',
  [process.platform==='win32'?'-tf':'-Z1',join(assets,'packages.zip')],{encoding:'utf8'});
const directories=new Set(['']);
for(const name of names.trim().split(/\r?\n/)){
  const entry=name.replace(/\/$/,'');
  assert(directories.has(entry.slice(0,entry.lastIndexOf('/')+1)), 'Missing ZIP directory before '+name);
  if(name.endsWith('/'))directories.add(name);
}
const read = name => readFileSync(join(assets,name),'utf8');
const archive = name => execFileSync(process.platform==='win32'?'tar.exe':'unzip',
  [process.platform==='win32'?'-xOf':'-p',join(assets,'packages.zip'),'packages/minecraftBedrock/'+name],
  {encoding:'utf8',maxBuffer:32*1024*1024});
const root='file:///data/packages/minecraftBedrock/';
const dict=JSON.parse(archive('schemas.json'));
const versions=JSON.parse(archive('formatVersions.json')).formatVersions;
dict[root+'schema/project/formatVersionEnum.json'].enum=versions;
dict[root+'schema/project/experimentalGameplay/upcomingCreatorFeatures.json'].if=false;
const geo='minecraft:geometry',mat='minecraft:material_instances',cube='minecraft:geometry.full_block';
const formats=['1.20.80','1.21.59','1.21.60','1.21.70','1.21.79','1.21.80','1.21.81','1.21.130',
  '1.26.0','1.26.10','1.26.19','1.26.20','1.26.30','1.26.40','1.26.50','1.26.60','1.26.70',
  '1.26.100','1.27.0','2.0.0','1.20.80'];
const block=(format_version,components,permutations)=>({format_version,'minecraft:block':{
  description:{identifier:'dr:tdtd'},components,permutations}});
const pair=ambient_occlusion=>({[geo]:cube,[mat]:{'*':{ambient_occlusion}}});
const ctx=vm.createContext({self:{},console,setTimeout,clearTimeout,URL,TextEncoder,TextDecoder,
  performance,navigator:{userAgent:'Node'},queueMicrotask});
vm.runInContext(read('assets/json.worker-f2d70086.js')+';globalThis.worker=(c,s)=>new Xo(c,s);',ctx);
const path='file:///projects/blocks/BP/blocks/refurbished/testa/tdtd.json';
let version=0,value='';
const worker=ctx.worker({getMirrorModels:()=>[{uri:path,getValue:()=>value,version}]},
  {languageId:'json',languageSettings:{validate:true,schemas:Object.entries(dict).map(([uri,schema])=>
    ({uri,schema,fileMatch:uri===root+'schema/block/main.json'?[path]:undefined}))}});
async function valid(doc,expected){
  value=JSON.stringify(doc);version++;
  const issues=(await worker.doValidation(path)).filter(x=>x.range.start.character>=value.indexOf('"minecraft:block"'));
  assert.equal(!issues.length,expected,value+' / '+issues.map(x=>x.message.slice(0,100)));
}
async function complete(doc,marker){
  const parts=JSON.stringify(doc).split(marker);
  assert.equal(parts.length,2);value=parts.join('  ');version++;
  return Array.from((await worker.doComplete(path,{line:0,character:parts[0].length+1})).items);
}
async function check(){
  const blank=JSON.parse(archive('preset/block/v1.20.80/blank/block.json'));
  const insert=await complete(block('1.26.50',pair('slot')),'"slot"');
  const first=['blank format '+blank.format_version, 'blank components '+Object.keys(blank['minecraft:block'].components),
    '1.26.50 ambient_occlusion values '+insert.map(x=>x.label)];
  assert(blank['minecraft:block'].components[mat] && !insert.some(x=>x.label==='true'),first.join(' / '));
  for(const fmt of formats){
    const after=key=>formats.indexOf(fmt)>=formats.indexOf(key);
    const numeric=after('1.26.20'),mixed=after('1.21.60'),both=after('1.21.80');
    const field=await complete(block(fmt,{[geo]:cube,[mat]:{up:{slot:1}}}),'"slot":1');
    const item=field.find(x=>x.label==='ambient_occlusion');
    assert(item,fmt+' missing ambient_occlusion');
    const snippet=item.textEdit?.newText||item.insertText;
    if(numeric)assert.match(snippet,/:\s*(?:\$\{1:)?1(?:\.0)?\b/,fmt+' / '+snippet);
    const options=(await complete(block(fmt,pair('slot')),'"slot"')).map(x=>x.label);
    assert.equal(options.includes('true'),!numeric,fmt+' / '+options);
    assert.equal(options.includes('false'),!numeric,fmt+' / '+options);
    if(numeric)assert(['1','0','0.5','10'].every(x=>options.includes(x)),fmt+' / '+options);
    for(const x of [undefined,true,false,0,0.5,1,1.0,10,-0.1,10.1,null,'1']){
      const expected=x===undefined||typeof x==='boolean'&&!numeric||
        typeof x==='number'&&mixed&&x>=0&&x<=10;
      await valid(block(fmt,pair(x)),expected);
    }
    await valid(block(fmt,{[geo]:cube}),!both);
    await valid(block(fmt,{[mat]:pair()[mat]}),!both);
    await valid(block(fmt,{}),true);
    await valid(block(fmt,pair(),[{condition:'true',components:{[mat]:{up:{face_dimming:true}}}}]),true);
    await valid(block(fmt,pair(),[{condition:'true',components:{[mat]:{up:{ambient_occlusion:true}}}}]),!numeric);
    if(after('1.26.0')){
      for(const key of ['minecraft:item_visual','minecraft:embedded_visual']){
        const item=ambient_occlusion=>block(fmt,{[key]:{geometry:cube,material_instances:pair(ambient_occlusion)[mat]}});
        await valid(item(true),!numeric);
        await valid(item(0.5),true);
      }
      await valid(block(fmt,{}),true);
      await valid(block(fmt,pair(),[{condition:'true',components:{'minecraft:flower_pottable':{}}}]),!numeric);
    }
    const choices=await complete(block(fmt,{[mat]:pair()[mat],[geo]:'slot'}),'"slot"');
    assert.equal(choices.some(x=>x.label.includes('full_block_v1')),after('1.26.0'),fmt+' full_block_v1');
  }
  console.log('Block format changes, numeric defaults, type boundaries and inherited material faces passed');
}
check().catch(e=>{console.error(e);process.exitCode=1});

async function runtime(){
  const main=read('assets/main-eeb31a7b.js').replaceAll('\r\n','\n');
  const helper=readFileSync(join(__dirname,'block-editor.js'),'utf8').replaceAll('\r\n','\n').trim();
  assert(main.includes(helper),'Prepare the current preset/editor hooks');
  for(const anchor of ['...sbBlockModels(t,n.projectConfig.get())','sbBlockFile(s,e,He(f,o,n))',
      'sbBlockSchemas(i,this.project)','sbMonacoCompletions(s,i.project,o,location,e,t)',
      'sbTreeCompletions(this,e,items)','sbBlockCursorDoc(e,t,location)']) assert(main.includes(anchor),anchor);
  // The pinned tree does not implement these two unrelated keywords. Treat all
  // other schema warnings (especially missing references) as regressions.
  const env=vm.createContext({console:{error:assert.fail,warn:message=>{
    assert.match(message,/^Schema field not implemented: <(uniqueItems|contains),/);
  }},U:JSON,URL,
    c:(target,key,value)=>{target[key]=value},
    he:path=>path.slice(0,path.lastIndexOf('/')),
    $e:(base,name)=>new URL(name,base+'/').href.replace('file:///','file:/'),
    Li:(location,object,callback)=>callback(location.split('/').reduce((parent,key)=>parent?.[key],object))});
  vm.runInContext(read('bedrock-rules.js')+'\n'+helper,env);
  const parser=read('assets/jsoncParser-9d3282e2.js');
  const locate=vm.runInNewContext(parser.slice(0,parser.indexOf('export{'))+';$');
  const tree=main.slice(main.indexOf('class de{constructor'),main.indexOf('class ap extends Y'));
  vm.runInContext(tree+';globalThis.schema=De;globalThis.Root=pe',env);
  const schemas=Object.fromEntries(Object.entries(dict).map(([uri,schema])=>[uri,{uri,schema}]));
  const project={config:{get:()=>({targetVersion:'1.26.50'})}};
  const uri=root+'schema/block/main.json';
  env.sbBlockSchemas(schemas,project);
  env.schema.setJSONDefaults(schemas);
  const schemaRoot=new env.Root(uri,'$global',schemas[uri].schema);
  const route=['minecraft:block','components',mat,'*','ambient_occlusion'];
  for (const fmt of [...formats,undefined]){
    const doc=block(fmt,pair(true));
    const selected=schemaRoot.getSchemasFor(doc,route.slice());
    const values=selected.flatMap(x=>x.getCompletionItems(true)).map(x=>x.value);
    const numeric=fmt===undefined||formats.indexOf(fmt)>=formats.indexOf('1.26.20');
    assert.equal(values.includes(true),!numeric,fmt+' / tree '+values);
    if(numeric) {
      assert(values.includes(1),fmt+' / tree '+values);
      for(const x of [true,false,-0.1,10.1,null,'1'])assert(selected.some(xSchema=>xSchema.validate(x).length),fmt+' / tree '+x);
      for(const x of [0,0.5,1,10])assert(selected.every(xSchema=>!xSchema.validate(x).length),fmt+' / tree '+x);
    }
  }
  const components=['minecraft:block','components'];
  const target=block('1.26.50',{[geo]:cube});
  const editor={schemaRoot,tree:{toJSON:()=>target},parent:{project},selections:[1]};
  env.SBBlockAssist={texture:(p,d)=>d['minecraft:block'].description.identifier==='dr:tdtd'?'dr_tdtd':'',
    suggest:(p,d,path)=>path.at(-1)==='texture'?['dr:quoted"$\\x']:[]};
  const snippet=env.sbTreeCompletions(editor,{path:components},[])[0];
  assert.equal(snippet.type,'snippet');
  assert.equal(snippet.value[1][mat]['*'].texture,'dr_tdtd');
  assert(!snippet.value[1][geo]);
  assert.equal(env.sbBlockCompanion(project,block('1.21.70',{[geo]:cube}),components),undefined);
  assert.equal(env.sbBlockCompanion(project,block('1.26.50',{[mat]:{}}),components).fields[geo],cube);
  assert.equal(env.sbBlockCompanion(project,block('1.26.50',pair(),[{components:{}}]),
    ['minecraft:block','permutations',0,'components']),undefined);
  const suggest=(json)=>{
    const pos=json.indexOf('|'),text=json.replace('|','');
    const location=locate(text,pos);
    const model={getValue:()=>text,getPositionAt:i=>({lineNumber:1,column:i+1}),getOffsetAt:()=>pos};
    const position=model.getPositionAt(pos);
    let doc;
    try{doc=JSON.parse(text)}catch{doc=env.sbBlockCursorDoc(model,position,location)}
    const item=env.sbMonacoCompletions({CompletionItemKind:{}},project,doc,location,model,position)[0];
    assert(item,'missing contextual completion in '+text);
    return JSON.parse(text.slice(0,item.range.startColumn-1)+item.insertText+text.slice(item.range.endColumn-1));
  };
  const input=JSON.stringify(target).replace(cube+'"',cube+'", "|"');
  assert.equal(suggest(input)['minecraft:block'].components[mat]['*'].texture,'dr_tdtd');
  const material=block('1.26.50',{[mat]:{'*':{texture:'old|'}}});
  assert.equal(suggest(JSON.stringify(material))['minecraft:block'].components[mat]['*'].texture,'dr:quoted"$\\x');
  // Match only the block registry. Preserve existing parameters on key replacement.
  env.SBBlockAssist.suggest=(p,d,path)=>path.at(-1)==='components'?['garden:ring']:[];
  const completed=block('1.26.50',pair());
  const custom=env.sbTreeCompletions({...editor,tree:{toJSON:()=>completed}},{path:components},[]);
  assert.equal(custom[0].type,'snippet');
  assert.equal(JSON.stringify(custom[0].value[1]),'{"garden:ring":{}}');
  const point=s=>suggest(JSON.stringify(completed).replace('"components":{','"components":{'+s+'"|"'));
  assert.equal(JSON.stringify(point('')['minecraft:block'].components['garden:ring']),'{}');
  completed['minecraft:block'].components['old|']={nested:[true,3]};
  assert.deepEqual(suggest(JSON.stringify(completed))['minecraft:block'].components['garden:ring'],{nested:[true,3]});
  await presets(env);
  console.log('Preset scripts, tree routing, companion snippets and escaped resource completions passed');
}
async function presets(env){
  const manifests=JSON.parse(archive('presets.json'));
  const scripts={};
  for (const name of ['blockImages','optionalModel']) {
    const module={};
    vm.runInNewContext(archive('presetScript/'+name+'.js'),{module});
    scripts['presetScript/'+name+'.js']=module.exports;
  }
  for(const kind of ['blank','basic','ore','customGeometry','simple']){
    const directory=kind==='simple'?'preset/simpleFile/block':'preset/block/v1.20.80/'+kind;
    const manifest=root+directory+'/manifest.json',preset=manifests[manifest];
    const files=new Map();
    const load=name=>{
      if(!files.has(name))files.set(name,archive(directory+'/'+name));
      return files.get(name);
    };
    for(const targetVersion of ['1.20.80','1.21.70','1.21.80','1.26.50','1.26.70','2.0.0']){
      const models={PROJECT_PREFIX:'dr',...preset.additionalModels,
        ...Object.fromEntries(preset.fields.map(([,key,options])=>[key,options.default])),
        ...env.sbBlockModels(manifest,{targetVersion}),
        IDENTIFIER:'tdtd',FILE_NAME:'tdtd',IDENTIFIER_NAME:'Test'};
      if (kind==='basic')models.SB_RENDER='blend';
      const imported=targetVersion==='1.21.80';
      if(imported)models.TEXTURE={name:'ore.png.test.png'};
      const out={};
      const inject=(raw,keys=[])=>keys.reduce((text,key)=>text.replaceAll('{{'+key+'}}',models[key]),raw);
      const write=(path,data,op)=>{out[op.packPath+'/'+path]=data};
      for (const row of [...preset.createFiles,...preset.expandFiles||[]]){
        if(typeof row==='string'){
          await scripts[row]({models,createFile:write,expandFile:write,loadPresetFile:async name=>({
            name,text:async()=>load(name)})});
        }else {
          const [source,path,op]=row;
          const text=env.sbBlockFile(root+directory,source,inject(load(source),op.inject));
          assert(!text.includes('{{'),text);
          write(inject(path,op.inject),source.endsWith('.json')?JSON.parse(text):text,op);
        }
      }
      const data=out['behaviorPack/blocks/tdtd.json'],body=data['minecraft:block'];
      assert.equal(data.format_version,targetVersion==='2.0.0'?'1.26.70':targetVersion);
      assert.equal(body.description.identifier,'dr:tdtd');
      if(kind==='simple')continue;
      const c=body.components;
      assert.equal(c[geo],kind==='customGeometry'?'geometry.tdtd':cube);
      assert.equal(c[mat]['*'].texture,'dr_tdtd');
      assert.equal(c[mat]['*'].render_method,kind==='customGeometry'?'alpha_test':kind==='basic'?'blend':'opaque');
      assert.equal(out['resourcePack/blocks.json']['dr:tdtd'].textures,undefined);
      const atlas=out['resourcePack/textures/terrain_texture.json'].texture_data;
      assert.equal(out['resourcePack/'+atlas.dr_tdtd.textures+'.png'].name,imported?'ore.png.test.png':'texture.png');
      if(kind==='ore'){
        const ticks=data.format_version==='1.26.70';
        assert.deepEqual(c['minecraft:destructible_by_mining'],ticks?{base_time_to_destroy:20}:{seconds_to_destroy:1});
        assert.equal(out['behaviorPack/features/tdtd_feature.json'].format_version,'1.20.80');
      }
      if(kind==='customGeometry')assert.equal(JSON.parse(out['resourcePack/models/blocks/tdtd.json'])[geo][0].description.identifier,c[geo]);
    }
  }
}
runtime().catch(e=>{console.error(e);process.exitCode=1});
