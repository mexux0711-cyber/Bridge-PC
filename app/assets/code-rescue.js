// Superior Bridge • IMe and hirxs • GPL-3.0
// Private text recovery. Never send a draft through the compiler or pack index.
const sessions=new WeakMap(),active=new Set()
const tr=s=>BridgeLocale.text(s)
let db
function database(){
 return db??=new Promise((resolve,reject)=>{
  const req=indexedDB.open('superior.code.drafts',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('drafts').createIndex('file','file')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
}
async function access(action){
 const conn=await database()
 return new Promise((ok,no)=>{
  const tx=conn.transaction('drafts','readwrite',{durability:'strict'})
  const request=action(tx.objectStore('drafts'))
  tx.oncomplete=()=>ok(request.result)
  tx.onabort=()=>no(tx.error)
 })
}
function warn(state){
 if(!state.warned){state.warned=true;alert(tr('Error al guardar el borrador'))}
}
function snapshot(tab){
 const s=sessions.get(tab),model=tab.editorModel
 if(!s||!s.key||!model||model.isDisposed())return
 clearTimeout(s.timer)
 active.delete(tab)
 if(!tab.isUnsaved){
  if(s.stored)access(store=>store.delete(s.key)).catch(()=>warn(s))
  s.stored=false
  return
 }
 const row={file:s.file,key:s.key,text:model.getValue(),when:Date.now()}
 s.stored=true
 access(store=>store.put(row,s.key)).catch(()=>warn(s))
}
export function changed(tab){
 const s=sessions.get(tab)
 if(!s?.key)return
 clearTimeout(s.timer)
 active.add(tab)
 s.timer=setTimeout(()=>snapshot(tab),350)
}
if(typeof document!=='undefined'){
 const flush=()=>{for(const tab of active)snapshot(tab)}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
 window.addEventListener('pagehide',flush)
}
export function discard(tab){
 const s=sessions.get(tab)
 if(!s)return
 clearTimeout(s.timer)
 active.delete(tab)
 if(s.key)access(store=>store.delete(s.key)).catch(()=>warn(s))
 sessions.delete(tab)
}
export async function copy(tab){
 try{
  return await LiveState.download(new Blob([tab.editorModel.getValue()]),tab.fileHandle.name)
 }catch{alert(tr('Error de escritura. Usa Guardar como.'));return false}
}
export function detach(tab){
 if(active.has(tab))snapshot(tab)
 active.delete(tab)
 sessions.delete(tab)
}
function review(tab,row){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog'),text=document.createElement('textarea')
  dialog.style.cssText='max-width:92vw;padding:16px;border:0;border-radius:10px;background:var(--v-toolbar-base,#292929);color:var(--v-text-base,#fff)'
  const title=document.createElement('strong')
  title.textContent=tr('¿Recuperar el último borrador como copia?')+' · '+tab.name+' · '+new Date(row.when).toLocaleString()
  text.readOnly=true;text.value=row.text
  text.style.cssText='display:block;width:min(660px,76vw);height:46vh;background:inherit;color:inherit;padding:8px;margin:12px 0;font-family:monospace'
  dialog.append(title,text)
  for(const label of ['Recuperar','Guardar como','Descartar','Cerrar']){
   const button=document.createElement('button')
   button.style.cssText='padding:10px;border-radius:5px;color:inherit'
   if(label==='Recuperar')button.style.background='#E50914'
   button.textContent=tr(label)
   button.onclick=async()=>{
    if(label==='Guardar como'){
     try{await LiveState.download(new Blob([row.text]),tab.name+'.draft.txt')}catch{alert(tr('Error de escritura. Usa Guardar como.'))}
     return
    }
    if(label==='Descartar'&&!confirm(tr('¿Descartar cambios sin guardar?')))return
    dialog.close(label)
   }
   dialog.append(button)
  }
  dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue)}
  document.body.append(dialog)
  dialog.showModal()
 })
}
export async function opened(tab,baseline){
 const s={baseline}
 sessions.set(tab,s)
 if(tab.isForeignFile||tab.isReadOnly||!tab.getPath())return
 try{
  const project=await LiveCompiler.identity(tab.project)
  if(!project)return
  s.file=JSON.stringify([project,tab.getPath()])
  s.key=s.file+':'+crypto.randomUUID()
  const rows=await access(store=>store.index('file').getAll(s.file))
  const model=tab.editorModel
  for(const row of rows.sort((a,b)=>b.when-a.when)){
   if(!model||model.isDisposed()||sessions.get(tab)!==s)return
   if(row.text===model.getValue()){await access(store=>store.delete(row.key));continue}
   const action=await review(tab,row)
   if(action==='Descartar')await access(store=>store.delete(row.key))
   else if(action==='Recuperar'&&!model.isDisposed()&&sessions.get(tab)===s){
    // Load into the editor before its autosave listener attaches. Disk stays unchanged.
    s.key=row.key
    s.stored=true
    model.setValue(row.text)
    tab.initialVersionId=-1
    tab.setIsUnsaved(true)
    break
   }else break
  }
 }catch{warn(s)}
}
export async function persist(tab){
 const model=tab.editorModel,s=sessions.get(tab)
 const version=model.getAlternativeVersionId(),text=model.getValue()
 let ok=false
 try{
  if(s&&!tab.fileHandleWithoutParentContext()){
   const actual=await (await tab.fileHandle.getFile()).text()
   if(actual!==s.baseline&&actual!==text){
    snapshot(tab)
    if(!s.conflict)alert(tr('El archivo cambió durante el guardado.')+' '+tr('Error de escritura. Usa Guardar como.'))
    s.conflict=true
    return false
   }
  }
  ok=await tab.writeFile(text)
 }catch{}
 if(!ok){snapshot(tab);alert(tr('Error de escritura. Usa Guardar como.'));return false}
 if(s){s.baseline=text;s.conflict=false}
 if(!model.isDisposed()&&model===tab.editorModel){
  tab.initialVersionId=version
  tab.setIsUnsaved(model.getAlternativeVersionId()!==version)
  snapshot(tab)
 }
 return true
}
