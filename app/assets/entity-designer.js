// Superior Bridge · IMe and Hirxs · GPL-3.0
// Keep the studio, renderer and resource index out of ordinary editor startup.
(() => {
 'use strict';
 let opening=false;
 const modules=new Map();
 function load(name){
  if(!modules.has(name))modules.set(name,import('./entity-'+name+'.js').catch(e=>{modules.delete(name);throw e}));
  return modules.get(name);
 }
 const text=(en,es)=>globalThis.SBEntityText?.(en,es)??globalThis.SuperiorBedrock?.translate?.(en,es)??(globalThis.BridgeLocale?.code==='es'?es:en);
 async function project(){
  await Promise.all(['strings','rules','resources'].map(load));
  return load('project');
 }
 async function open(pr,options={}){
  if(opening||globalThis.SBEntityStudio?.active())return;
  opening=true;
  try{
   await Promise.all([project(),load('view'),load('paint')]);
   await load('editor');
   if(pr?.app.project===pr&&!pr.app.isNoProjectSelected)await SBEntityStudio.open(pr,options);
  }catch(e){
   console.error(e);
   alert(text('Could not open Entity Designer. Reopen your project and check its files.','No se pudo abrir Entity Designer. Vuelve a abrir el proyecto y revisa los archivos.'));
  }finally{opening=false}
 }
 const entityPath=p=>/(?:^|\/)(?:entities|entity)\/.+\.jsonc?$/i.test(p);
 function menu(entry){
  if(entry.handle?.kind!=='file'||!entityPath(String(entry.path||'')))return [];
  return [{icon:'mdi-paw',name:'Entity Designer',onTrigger:async()=>{
   const {A}=await import('/assets/main-eeb31a7b.js'),app=await A.getApp();
   if(!app.isNoProjectSelected)await open(app.project,{handle:entry.handle,path:String(entry.path)});
  }}];
 }
 async function diagnose(ctx,compiled){
  if(![...ctx.files.keys()].some(entityPath))return [];
  return (await project()).diagnose(ctx,compiled);
 }
 addEventListener('keydown',async e=>{
  if(e.isComposing||!e.ctrlKey||!e.altKey||e.code!=='KeyE'||document.querySelector(':modal')||globalThis.workshopBusy?.())return;
  e.preventDefault();
  const {A}=await import('/assets/main-eeb31a7b.js'),app=await A.getApp();
  if(!app.isNoProjectSelected)await open(app.project);
 },true);
 globalThis.SBEntities={open,menu,text,diagnose,busy:()=>opening||!!globalThis.SBEntityStudio?.busy(),close:()=>globalThis.SBEntityStudio?.close()};
})();
