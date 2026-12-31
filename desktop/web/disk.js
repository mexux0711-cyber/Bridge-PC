// Superior Bridge · IMe · GPL-3.0. Use the editor's archive format and the operating system chooser.
(() => {
 'use strict';
 const tr = message => BridgeLocale.text(message);
 let app, working=false, pending=null;
 const channel=window===window.top&&window.chrome?.webview;
 const busy=()=>working||!!pending||!!window.workshopBusy?.()||!!window.LiveSyncUI?.busy()||!!window.SBDesigner?.busy();
 const edited=()=>!!app?.projects?.some(pr=>pr.tabSystems.some(t=>t.hasUnsavedTabs));
 // The workshop also holds drafts that the file editor cannot see.
 const workshopOpen=()=>!!window.SBStudio?.active()||!!window.SBEntityStudio?.active()||Array.from(document.querySelectorAll('[data-bridge-pc]'))
  .some(host=>host.shadowRoot?.querySelector('dialog[open]'));
 // On Windows a click only requests a chooser. A completed transfer is the
 // sole success signal, including when a second export is requested rapidly.
 function settle(url,state){
  if(!pending||url!==pending.url)return;
  clearTimeout(pending.timer);
  if(state==='start')return;
  const {resolve,reject}=pending;
  pending=null;
  URL.revokeObjectURL(url);
  if(state==='saved'||state==='cancel')resolve(state==='saved');
  else reject(Error(tr('No se pudo completar la acción.')));
 }
 if(channel)channel.addEventListener('message',({data})=>{
  if(typeof data!=='string'||!data.startsWith('SBD1\t'))return;
  const [,url,state]=data.split('\t');
  settle(url,state);
 });
 // Use bounded chunks so verification never allocates another whole pack.
 // The host reopens the temporary download and verifies the same sequence.
 async function proof(blob){
  const block=4*1024*1024;
  let result=blob.size+':';
  for(let i=0;i<blob.size;i+=block){
   const digest=await crypto.subtle.digest('SHA-256',await blob.slice(i,i+block).arrayBuffer());
   result+=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  }
  return result;
 }
 async function saveDownload(bytes,name){
  if(pending)throw Error(tr('Espera a que termine la operación anterior.'));
  const link=document.createElement('a');
  const blob=bytes instanceof Blob?bytes:new Blob([bytes],{type:'application/octet-stream'});
  const url=URL.createObjectURL(blob);
  link.href=url;
  link.download=name;
  if(!channel){
   link.click();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
   return true;
  }
  return new Promise((resolve,reject)=>{
   pending={url,resolve,reject};
   proof(blob).then(value=>{
    if(pending?.url!==url)return;
    pending.proof=value;
    pending.timer=setTimeout(()=>settle(url,'error'),30000);
    link.click();
   }).catch(()=>settle(url,'error'));
  });
 }
 const ready=async()=>{
  const core=await import('/assets/main-eeb31a7b.js');
  app=await core.A.getApp();
  await app.projectManager.projectReady.fired;
  return core;
 };
 document.addEventListener('DOMContentLoaded',()=>ready().catch(()=>{}),{once:true});
 async function exclusive(task){
  if(busy()){alert(tr('Espera a que termine la operación anterior.'));return false}
  working=true;
  try{return await task()}
  catch(error){
   if(error?.name!=='AbortError')alert(error?.message||tr('No se pudo completar la acción.'));
   return false;
  }finally{working=false}
 }
 async function importProject(file){
  if(!file)return false;
  if(!/\.brproject$/i.test(file.name))throw Error(tr('Elige una copia que termine en .brproject.'));
  const {mobileOpenCopy}=await ready();
  if(edited()||window.SBStudio?.active()||window.SBEntityStudio?.active()){
   const messages={
    es:'Guarda los archivos abiertos antes de importar la copia.',
    pt:'Salve os arquivos abertos antes de importar a cópia.',
    fr:'Enregistrez les fichiers ouverts avant d’importer la sauvegarde.',
    de:'Speichere die geöffneten Dateien vor dem Import der Sicherung.',
    ru:'Сохраните открытые файлы перед импортом резервной копии.',
    zh:'导入备份前请保存已打开的文件。'
   };
   alert(messages[BridgeLocale.code]||'Save open files before importing the backup.');
   return false;
  }
  const previous=app.project;
  await mobileOpenCopy(file);
  if(app.isNoProjectSelected||previous===app.project){
   throw Error(tr('No se abrió la copia. Comprueba que sea válida y tenga un nombre de proyecto diferente.'));
  }
  await CreationFiles.recover(app.project,true);
  await window.openWorkshop('Crear');
  return true;
 }
 function openProject(){
  if(busy())return;
  const picker=document.createElement('input');
  picker.type='file';picker.hidden=true;picker.accept='.brproject';
  document.body.append(picker);
  picker.onchange=()=>{const file=picker.files[0];picker.remove();exclusive(()=>importProject(file))};
  picker.oncancel=()=>picker.remove();
  picker.click();
 }
 function saveBackup(){
  return exclusive(async()=>{
   const {mobileBackup}=await ready();
   if(app.isNoProjectSelected)throw Error(tr('Abre un proyecto primero.'));
   const pr=app.project;
   if(edited()&&!confirm(tr('Guarda primero los archivos abiertos. La copia incluye las fichas del taller y los dibujos guardados. El .mcaddon sirve para jugar.')))return false;
   const bytes=await mobileBackup(pr,CreationFiles.backupCards(pr));
   if(!bytes?.length)throw Error(tr('No se pudo completar la acción.'));
   return saveDownload(bytes,pr.name+'.brproject');
  });
 }
 globalThis.BridgePC=Object.freeze({
  ...(channel?{saveDownload,downloadProof:url=>pending?.url===url?pending.proof:'-'}:{}),
  openProject,saveBackup,openFolder:()=>exclusive(()=>BridgeWorkspace.openFolder()),
  closeState:()=>busy()||app?.fileSystem?.savingQueue?.size||window.LiveState?.busy?.()
   ?'busy':edited()||workshopOpen()||app?.taskManager?.hasRunningTasks?'unsaved':'ready'
 });
})();
