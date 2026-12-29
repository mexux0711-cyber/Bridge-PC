// Superior Bridge · IMe and hirxs · GPL-3.0
// Only the launcher is part of the initial editor load.
(() => {
 'use strict';
 const pending=new Map();
 async function load(name){
  if(!pending.has(name))pending.set(name,new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.src='/ui-'+name+'.js';
   s.onload=resolve;s.onerror=()=>{pending.delete(name);s.remove();reject(Error(s.src))};
   document.head.append(s);
  }));
  await pending.get(name);
 }
 let starting=false;
 async function open(pr,options={}){
  if(starting||globalThis.SBStudio?.active())return;
  starting=true;
  try{
   await Promise.all(['model','canvas','json','strings'].map(load));await load('forms');
   await Promise.all(['project','inspector','action-board'].map(load));await load('studio');
   if(pr.app.project!==pr)return;
   await SBStudio.open(pr,options);
  }finally{starting=false}
 }
 async function diagnose(ctx){
  if(![...ctx.files.keys()].some(path=>path.startsWith(ctx.rp+'/ui/')))return [];
  await Promise.all(['model','json'].map(load));await load('project');
  return SBUIProject.issueList(ctx);
 }
 window.addEventListener('keydown',async e=>{
  if(!e.ctrlKey||!e.altKey||e.code!=='KeyU'||e.isComposing||document.querySelector(':modal')||window.workshopBusy?.())return;
  e.preventDefault();
  const {A}=await import('/assets/main-eeb31a7b.js'),app=await A.getApp();
  if(!app.isNoProjectSelected)await open(app.project);
 },true);
 globalThis.SBDesigner={open,diagnose,close:()=>globalThis.SBStudio?.close(),busy:()=>starting||globalThis.SBStudio?.busy()};
})();
