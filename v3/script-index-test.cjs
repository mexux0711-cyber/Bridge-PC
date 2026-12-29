// No DOM, compiler, imported module evaluation or network required.
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('../app/assets/script-index.js');
const index=globalThis.ScriptIndex;
const main='BP/scripts/main.js',helper='BP/scripts/lib/code.ts',manifest='BP/manifest.json';
const payload='throw Error("an imported module must not be evaluated")';

function fixture(){
 const files=new Map([[main,payload],[helper,'export const v = 1'],[manifest,'{}']]);
 const read=[],ops=[],env=[];
 const projectPath='~local/projects/Test Project';
 const absolutePath=p=>projectPath+'/'+p;
 const uri=p=>'file:///'+encodeURI(absolutePath(p));
 const pack=new Set([...files.keys()].map(absolutePath));
 pack.add('~local/projects/Another/BP/scripts/another.js');
 function defaults(){
  const libs=new Map();
  return {libs,addExtraLib(content,key){
   assert.ok(!libs.has(key),'duplicate extra library');
   libs.set(key,content);
   return {dispose(){assert.ok(libs.delete(key))}};
  }};
 }
 const js=defaults(),ts=defaults();
 const monaco={
  Uri:{file:p=>({toString:()=>'file:///'+encodeURI(p)})},
  languages:{typescript:{javascriptDefaults:js,typescriptDefaults:ts}}
 };
 const loader={setTypeEnv(path,force){
  return index.environment(this,path,force,async()=>{env.push(path)});
 }};
 const project={
  projectPath,absolutePath,isActiveProject:true,typeLoader:loader,
  updateFiles(){throw Error('unexpected compiler call')},
  fileSystem:{
   fileExists:p=>files.has(p),
   readFile:p=>({text:async()=>{read.push(p);return files.get(p)}})
  },
  packIndexer:{
   fired:Promise.resolve(),service:{getAllFiles:()=>[...pack]},
   unlinkFile(path,cache){assert.equal(cache,false);ops.push(['delete',path]);pack.delete(path)},
   saveCache(){ops.push(['save'])},
   updateFiles(paths){ops.push(['update',...paths]);for(const p of paths)pack.add(p)}
  }
 };
 function check(expected){
  const values=new Map(expected.map(p=>[uri(p),files.get(p)]));
  assert.deepEqual(js.libs,values);
  assert.deepEqual(ts.libs,values);
 }
 index.open(loader);
 return {files,project,monaco,loader,read,ops,env,check,abs:absolutePath};
}

test('before the first tab refreshes only the pack index, then both workers load project paths',async()=>{
 const {files,project,loader,monaco,read,ops,check,abs}=fixture();
 const added='BP/scripts/other.js';
 files.set(added,'');
 await index.refresh(project,[added,main,main]);
 assert.deepEqual(ops,[['update',abs(added),abs(main)]]);
 assert.deepEqual(read,[]);
 await index.sync(loader,project,monaco);
 check([main,helper,added]);
 await index.sync(loader,project,monaco);
 assert.deepEqual(read,[main,helper,added]);
 files.set(helper,'export const updated = 1');
 files.delete(added);
 await index.refresh(project,[helper,added]);
 assert.deepEqual(read,[main,helper,added,helper]);
 assert.deepEqual(ops.slice(1),[['delete',abs(added)],['save'],['update',abs(helper)]]);
 check([main,helper]);
 index.close(loader);
 check([]);
});

test('manifest refresh reloads only the active script and serializes with tab changes',async()=>{
 const {project,loader,monaco,env,abs}=fixture();
 await index.sync(loader,project,monaco);
 await Promise.all([loader.setTypeEnv(abs(main)),loader.setTypeEnv(abs(main)),loader.setTypeEnv(abs(helper))]);
 await index.refresh(project,[manifest]);
 assert.deepEqual(env,[abs(main),abs(helper),abs(helper)]);
 await loader.setTypeEnv(abs(manifest));
 await index.refresh(project,[manifest]);
 assert.deepEqual(env,[abs(main),abs(helper),abs(helper),abs(manifest)]);
 await assert.rejects(index.environment(loader,abs(main),true,async()=>{throw Error('load')}),/load/);
 assert.equal(loader.currentTypeEnv,abs(manifest));
 await loader.setTypeEnv(abs(main));
 assert.equal(loader.currentTypeEnv,abs(main));
});

test('a project switch while reading a file cannot leak old libraries into the new session',async()=>{
 const {project,loader,monaco,check}=fixture();
 let started,finish;
 const reading=new Promise(resolve=>{started=resolve});
 const resume=new Promise(resolve=>{finish=resolve});
 project.fileSystem.readFile=()=>({text(){started();return resume}});
 const pending=index.sync(loader,project,monaco);
 await reading;
 index.close(loader);
 index.open(loader);
 finish(payload);
 await pending;
 check([]);
});

test('no pack updates if any path is not project relative',async()=>{
 const {project,ops}=fixture();
 for(const invalid of ['../bad.js','/bad.js','BP/../../bad.js','BP//bad.js','C:/bad.js','BP\\bad.js','']){
  await assert.rejects(index.refresh(project,[main,invalid]),TypeError);
 }
 await index.refresh(project,[]);
 assert.deepEqual(ops,[]);
});
