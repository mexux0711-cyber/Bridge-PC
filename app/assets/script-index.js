// Bridge Mobile · IMe and Hirxs · GPL-3.0
// Keep Monaco's two workers in step with bridge's pack index. All imported
// sources are treated as text. No transpiler, project script or Dash plugin is run.
(() => {
'use strict';
const sessions=new WeakMap();
const script=path=>/\.[jt]s$/i.test(path);
const manifest=path=>/\/manifest\.json$/i.test(path);

function open(loader){
 close(loader);
 loader.currentTypeEnv=null;
 loader.isLoading=false;
 sessions.set(loader,{libs:new Map(),types:Promise.resolve(),files:Promise.resolve()});
}
function close(loader){
 const session=sessions.get(loader);
 if(!session)return;
 sessions.delete(loader);
 for(const pair of session.libs.values())for(const lib of pair)lib.dispose();
 session.libs.clear();
}

// The bridge type loader has one pending request at a time. Keep tab changes
// ordered, including a forced reload when the current manifest changes.
function environment(loader,path,force,load){
 const session=sessions.get(loader);
 if(!session)return Promise.resolve();
 const current=()=>sessions.get(loader)===session;
 session.types=session.types.catch(()=>{}).then(async()=>{
  if(!current()||!force&&loader.currentTypeEnv===path)return;
  try{
   await load(current);
   if(current())loader.currentTypeEnv=path;
  }finally{if(current())loader.isLoading=false}
 });
 return session.types;
}
function relative(project,path){
 const prefix=project.projectPath+'/';
 return typeof path==='string'&&path.startsWith(prefix)?path.slice(prefix.length):null;
}
function valid(path){
 return typeof path==='string'&&!/[\\:\0]/.test(path)&&
  path.split('/').every(part=>part&&part!=='.'&&part!=='..');
}
function sync(loader,project,monaco,changed){
 const session=sessions.get(loader);
 if(!session||project.typeLoader!==loader)return Promise.resolve();
 const current=()=>sessions.get(loader)===session&&project.typeLoader===loader&&project.isActiveProject!==false;
 if(monaco)session.monaco=monaco;
 if(!session.monaco)return Promise.resolve(); // The first editor tab activates Monaco lazily.
 session.files=session.files.catch(()=>{}).then(async()=>{
  if(!current())return;
  const {Uri,languages}=session.monaco;
  const ts=languages.typescript,paths=new Set(changed||[]);
  if(!session.ready){
   const all=await project.packIndexer.service.getAllFiles();
   for(const abs of all){
    const path=relative(project,abs);
    if(valid(path)&&script(path))paths.add(path);
   }
  }
  for(const path of paths){
   if(!current())return;
   if(!valid(path)||!script(path))continue;
   const fs=project.fileSystem;
   const content=await fs.fileExists(path)?await (await fs.readFile(path)).text():null;
   if(!current())return;
   const key=Uri.file(project.absolutePath(path)).toString();
   const previous=session.libs.get(path);
   if(previous){
    for(const lib of previous)lib.dispose();
    session.libs.delete(path);
   }
   if(content!==null)session.libs.set(path,[
    ts.javascriptDefaults.addExtraLib(content,key),ts.typescriptDefaults.addExtraLib(content,key)
   ]);
  }
  session.ready=true;
 });
 return session.files;
}

// Called after bridge's normal save, rename or delete operation, which already
// updates the pack index. A failed refresh must not turn a saved file into an error.
async function changed(project,absolutePaths){
 const loader=project.typeLoader;
 const session=sessions.get(loader);
 if(!session)return;
 const paths=absolutePaths.map(abs=>relative(project,abs)).filter(valid);
 if(paths.some(script))await sync(loader,project,null,paths);
 if(paths.some(manifest)&&session.monaco){
  await session.types.catch(()=>{});
  const path=loader.currentTypeEnv;
  if(sessions.get(loader)===session&&path&&script(path))await loader.setTypeEnv(path,true);
 }
}
function notify(project,paths){
 changed(project,paths).catch(error=>console.warn('[Superior Bridge] Script index',error));
}

// The importer has already committed or reverted the file batch. Only inspect
// its final state. Project.updateFiles would also run the compiler in watch mode.
async function refresh(project,changedPaths){
 const files=[...new Set(changedPaths)];
 if(!files.length)return;
 if(!files.every(valid))throw new TypeError('Expected project-relative paths');
 const index=project.packIndexer;
 await index.fired;
 const existing=[],removed=[];
 for(const path of files){
  const exists=await project.fileSystem.fileExists(path);
  (exists?existing:removed).push(project.absolutePath(path));
 }
 for(const path of removed)await index.unlinkFile(path,false);
 if(removed.length)await index.saveCache();
 if(existing.length)await index.updateFiles(existing);
 await changed(project,[...existing,...removed]);
}
globalThis.ScriptIndex=Object.freeze({open,close,environment,sync,notify,refresh});
})();
