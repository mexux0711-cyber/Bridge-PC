// Android creator workshop for bridge. 2.7.54 — GPL-3.0, IMe
(() => {
'use strict';
const tr=BridgeLocale.text;
const labels={blocks:tr('Bloques'),items:tr('Objetos'),entities:tr('Entidades'),biomes:tr('Biomas'),effects:tr('Efectos'),enchantments:tr('Encantamientos'),dimensions:tr('Dimensiones')};
const groups=Object.keys(labels);
const storageKey='bridge.mobile.catalog.2';
const host=document.createElement('div');host.setAttribute('data-script-workshop','');
document.body.append(host);
const root=host.attachShadow({mode:'open'});
function syncTheme(){
 const dark=document.body.classList.contains('dark');
 host.toggleAttribute('data-dark',dark);
 window.AndroidExport?.theme?.(dark);
}
new MutationObserver(syncTheme).observe(document.body,{attributes:true,attributeFilter:['class']});
syncTheme();
root.innerHTML=`<link rel="stylesheet" href="/workshop.css"><link rel="stylesheet" href="/flow-editor.css"><link rel="stylesheet" href="/flow-canvas.css"><link rel="stylesheet" href="/template-ui.css"><link rel="stylesheet" href="/pack-settings.css">
<dialog><header><div></div><button id="close">×</button></header>
<nav></nav><main></main><footer role="status"></footer></dialog>`;
const $=s=>root.querySelector(s), dialog=$('dialog'), main=$('main'), footer=$('footer');
$('header div').textContent=tr('Taller de creación');
dialog.setAttribute('aria-label',tr('Taller de creación'));
$('#close').setAttribute('aria-label',tr('Cerrar'));
$('#close').title=tr('Cerrar');
let app, currentTab, generation=0;
function el(parent,tag,text,cls=''){
 const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n;
}
const status=text=>{footer.textContent=text};
const h=text=>el(main,'h3',text), p=text=>el(main,'p',text);
function button(parent,text,fn,cls='block'){
 const b=el(parent,'button',text,cls);
 b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){status(e.message||tr('No se pudo completar la acción.'))}finally{b.disabled=false}};
 return b;
}
function close(){dialog.close()}
globalThis.SBEndWorkshop=()=>{if(dialog.open&&!creator.locked())close()}
async function exportPack(pr,kind){
 await creator.protect(async()=>{
  const {mobileDeliver}=await import('/assets/main-eeb31a7b.js')
  status(await mobileDeliver(pr,kind)?tr('Archivo exportado')+SBBlockAssist.notices(pr):tr('Cancelar'))
 })
}
$('#close').onclick=()=>{if(!creator.locked())close()};
function project(){return app.isNoProjectSelected?null:app.project}
function requireSaved(){
 const pr=project();
 if(!pr)throw Error(tr('Abre un proyecto primero.'));
 return pr;
}
async function backup(){
 const pr=requireSaved();
 status(tr('Preparando una copia de los archivos guardados…'));
 const {mobileBackup}=await import('/assets/main-eeb31a7b.js');
 const bytes=await mobileBackup(pr,CreationFiles.backupCards(pr));
 const a=document.createElement('a');a.download=pr.name+'.brproject';a.href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
 a.click();URL.revokeObjectURL(a.href);
 status(tr('Elige dónde guardar la copia en Android.'));
}
function importButton(parent){
 const picker=el(parent,'input','');picker.type='file';picker.accept='.brproject';picker.hidden=true;
 // The Android picker keeps archive MIME types open and checks the selected name.
 picker.onchange=async()=>{
  const file=picker.files?.[0];picker.value='';
  if(!file||!parent.isConnected||!dialog.open)return;
  if(!/\.brproject$/i.test(file.name)){status(tr('Elige una copia que termine en .brproject.'));return}
  try{
   await creator.protect(async()=>{
    const active=project(), {mobileOpenCopy}=await import('/assets/main-eeb31a7b.js');
    status(tr('Abriendo la copia…'));
    await mobileOpenCopy(file);
    if(!project()||project()===active)throw Error(tr('No se abrió la copia. Comprueba que sea válida y tenga un nombre de proyecto diferente.'));
   });
   await show('Crear',true);
  }catch(e){status(e.message||tr('No se pudo abrir la copia.'))}
 };
 button(parent,tr('Abrir copia .brproject'),()=>picker.click());
}
function projects(){
 button(main,tr("Inicio rápido"),()=>{show('Crear').then(()=>creator.quick())},'primary block');
 importButton(main);
 button(main,tr('+  Nuevo proyecto'),()=>{close();app.windows.createProject.open()},'block');
 const active=project();
 if(active){
  h(tr('Proyecto abierto'));
  button(main,tr('Importar scripts'),()=>ScriptImport.pick(app));
  button(main,tr('Importar carpeta'),()=>ScriptImport.folder(app));
  const card=el(main,'div',active.displayName,'card');
  el(card,'div',tr('Objetivo ')+(active.config.get().targetVersion||tr('sin definir')),'meta');
  button(main,tr('Vincular con Minecraft'),()=>{close();LiveSyncUI.open()});
  button(main,tr('Exportar .mcaddon'),()=>creator.exportAddon(active));
  for(const pack of ['BP','RP'])if(CreationFiles.root(active,pack))
   button(main,pack+' · .mcpack',()=>exportPack(active,pack));
  button(main,tr('Guardar copia .brproject'),()=>creator.protect(backup));
  p(tr('Guarda primero los archivos abiertos. La copia incluye las fichas del taller y los dibujos guardados. El .mcaddon sirve para jugar.'));
 }
 h(tr('Mis proyectos · ')+app.projects.length);
 if(!app.projects.length)p(tr('Crea un proyecto con un paquete de comportamiento o de recursos. Los proyectos quedan en este dispositivo.'));
 for(const pr of app.projects){
  const b=button(main,pr.displayName,async()=>{
    if(pr!==project())await app.projectManager.selectProject(pr.name);
    close();
  });
  el(b,'span',pr===active?tr('Abierto'):pr.name,'meta');
 }
}
async function review(token){
 const pr=project();
 if(!pr){p(tr('Abre un proyecto para revisar sus manifiestos.'));return}
 h(pr.displayName);
 QualityUI.actions(main,pr,close);
 button(main,tr('Revisar scripts'),()=>ScriptImport.review(app));
 button(main,tr('Deshacer última operación'),()=>ScriptImport.undo(app));
 p(tr('Se revisan los archivos guardados. Toca una ruta para abrirla en el editor.'));
 const packs=[],issues=[],files=[];
 for(const folder of new Set(Object.values(pr.config.getAvailablePacks()))){
  if(typeof folder!=='string'||!folder.startsWith(pr.projectPath+'/'))continue;
  const base=folder.slice(pr.projectPath.length+1).replace(/\/$/,'');
  if(base.split('/').some(x=>!x||x==='..'||x==='.'))continue;
  const path=base+'/manifest.json', fs=pr.fileSystem;
  if(!await fs.fileExists(path)){issues.push({path,level:'error',message:tr('No se encontró el manifiesto en esta carpeta.')});continue}
  files.push(path);
  try{
   const data=await fs.readJSON(path);
   packs.push({path,data,exists:f=>fs.fileExists(base+'/'+f)});
   if(Array.isArray(data?.dependencies)&&data.dependencies.some(d=>d?.version==='1.0.0-beta'&&d.module_name==='@minecraft/server')){
     issues.push({path,level:'info',message:tr('Este proyecto usa la API antigua 1.0.0-beta. Revisa los scripts antes de cambiar su versión.')});
   }
  }catch{issues.push({path,level:'error',message:tr('No se pudo leer el JSON. Revisa comillas, comas y llaves.')})}
 }
 issues.push(...await validatePacks(packs));
 if(token!==generation)return;
 if(!issues.length&&packs.length)el(main,'div',tr('Sin problemas en las comprobaciones de manifiestos.'),'card');
 if(!issues.length&&!packs.length)p(tr('No hay paquetes configurados que se puedan revisar.'));
 for(const item of issues){
  const card=el(main,'div','','card');
  el(card,'b',({error:tr('Error'),warning:tr('Aviso'),info:tr('Nota')})[item.level]+' · '+item.path,item.level);
  el(card,'div',item.message);
 }
 for(const path of files){
  button(main,path,async()=>{
   if(project()!==pr)throw Error(tr('El proyecto cambió. Vuelve a revisar.'));
   await pr.openFile(await pr.fileSystem.getFileHandle(path),{isTemporary:false});close()
  });
 }
 button(main,tr('Volver a revisar'),()=>show('Revisar'));
 h(tr('Bloques, objetos y entidades'));
 p(tr('Busca componentes antiguos, ID repetidos y archivos que no se pueden leer. Las versiones antiguas pueden seguir funcionando.'));
 const findings=el(main,'div','');
 button(main,tr('Comprobar compatibilidad'),async()=>{
  const active=()=>generation===token&&dialog.open&&project()===pr;
  findings.replaceChildren();
  status(tr('Revisando…'));
  const result=await MobileChecks.scan(pr,active,n=>status(n+tr(' archivos revisados…')));
  if(!active()||!result)return;
  status('');let visible=0;
  const {total,findings:problems}=result;
  el(findings,'p',total?total+tr(' archivos revisados · ')+problems.length+tr(' con avisos'):tr('No hay archivos de bloques, objetos o entidades.'));
  function more(){
   for(const issue of problems.slice(visible,visible+12)){
    const card=el(findings,'div','','card');
    button(card,issue.path,async()=>{await pr.openFile(await pr.fileSystem.getFileHandle(issue.path),{isTemporary:false});close()});
    for(const text of issue.notes)el(card,'p',text,'long');
   }
   visible+=12;
   if(problems.length>visible){const b=button(findings,tr('Mostrar más'),()=>{b.remove();more()})}
  }
  more();findings.scrollIntoView({block:'nearest'});
 });
 p(tr('Comprueba UUID, versiones, dependencias y rutas de scripts. No ejecuta ni modifica archivos.'));
}
let builtin;
function tagParts(tag){
 if(typeof tag!=='string'||!/^v1\.\d{1,3}\.\d{1,3}\.\d{1,4}$/.test(tag))throw Error(tr('Versión no reconocida.'));
 return tag.slice(1).split('.').map(Number);
}
function cmp(a,b){
 const aa=tagParts(a),bb=tagParts(b);
 for(let i=0;i<4;i++)if(aa[i]!==bb[i])return aa[i]-bb[i];
 return 0;
}
function validate(c){
 tagParts(c.tag);
 for(const k of groups){
  const ids=c.groups[k];
  if(!Array.isArray(ids)||ids.length<Math.ceil(builtin.groups[k].length*.8)||ids.length>16000||!ids.every(id=>typeof id==='string'&&/^minecraft:[a-z0-9_]{1,120}$/.test(id)))throw Error(tr('Catálogo incompleto o incompatible. Se conserva la copia local.'));
 }
 return c;
}
async function catalog(){
 if(!builtin)builtin=await (await fetch('/catalog.json')).json();
 try{const cached=validate(JSON.parse(localStorage.getItem(storageKey)));if(cmp(cached.tag,builtin.tag)>0)return cached}catch{}
 return builtin;
}
async function copy(id){
 try{await navigator.clipboard.writeText(id)}
 catch{
  const a=el(main,'textarea',id);a.select();
  const success=document.execCommand('copy');a.remove();
  if(!success)throw Error(tr('No se pudo copiar. Mantén pulsado el texto.'));
 }
 status(tr('Copiado · ')+id);
}
async function lookup(token){
 const c=await catalog();if(token!==generation)return;
 const input=el(main,'input','');input.type='search';input.placeholder=tr('Buscar por ID, ej. cherry o minecraft:oak');input.setAttribute('aria-label',tr('Buscar identificador'));
 const select=el(main,'select','');select.setAttribute('aria-label',tr('Categoría'));
 select.add(new Option(tr('Todas las categorías'),''));for(const k of groups)select.add(new Option(labels[k],k));
 const count=p(''),list=el(main,'div','');
 let shown=40;
 function render(){
  const q=input.value.toLowerCase().trim().replaceAll(' ','_');
  const rows=[];
  for(const k of select.value?[select.value]:groups)for(const id of c.groups[k])if(id.includes(q))rows.push([k,id]);
  count.textContent=rows.length+tr(' resultados · ')+c.tag+tr(' · Toca para copiar');
  list.replaceChildren();
  for(const [key,id] of rows.slice(0,shown)){
   const b=button(list,id,()=>copy(id),'block id');
   el(b,'span',labels[key],'meta');
  }
  if(rows.length>shown)button(list,tr('Mostrar más'),()=>{shown+=40;render()});
 }
 input.oninput=select.onchange=()=>{shown=40;render()};render()
}
async function remote(url){
 const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),15000);
 try{
  const r=await fetch(url,{signal:ctl.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error'});
  if(!r.ok||Number(r.headers.get('content-length'))>4000000)throw Error();
  const text=await r.text();if(text.length>4000000)throw Error();
  return JSON.parse(text);
 }catch{throw Error(tr('No se pudo consultar GitHub. Se conserva el catálogo local.'))}finally{clearTimeout(timer)}
}
async function dataPage(token){
 const c=await catalog();if(token!==generation)return;
 h(tr('Idioma'));
 button(main,tr('Cambiar idioma')+' · '+BridgeLocale.name,()=>BridgeLocale.open());
 h(tr('Catálogo de Minecraft'));
 const card=el(main,'div',tr('Mojang · ')+c.tag,'card');
 el(card,'span',groups.reduce((n,g)=>n+c.groups[g].length,0)+tr(' entradas en 7 categorías'),'meta');
 p(tr('Busca una publicación estable en GitHub. Solo se descargan datos para el buscador de IDs. No se envían archivos del proyecto.'));
 button(main,tr('Buscar actualización'),async()=>{
   status(tr('Consultando bedrock-samples…'));
   const r=await remote('https://api.github.com/repos/Mojang/bedrock-samples/releases/latest');
   if(token!==generation)return;
   if(r.draft!==false||r.prerelease!==false)throw Error(tr('La versión no es estable.'));
   if(cmp(r.tag_name,c.tag)<=0){status(tr('Ya tienes el catálogo más reciente publicado.'));return}
   const tag=r.tag_name;status(tr('Leyendo identificadores de ')+tag+'…');
   const next={tag,groups:{}};
   await Promise.all(groups.map(async k=>{
    const file=await remote('https://raw.githubusercontent.com/Mojang/bedrock-samples/'+tag+'/metadata/vanilladata_modules/mojang-'+k+'.json');
    if(!Array.isArray(file.data_items))throw Error(tr('Formato de datos desconocido.'));
    next.groups[k]=[...new Set(file.data_items.map(x=>x.name))].sort();
   }));
   validate(next);
   if(token!==generation)return;
   localStorage.setItem(storageKey,JSON.stringify(next));await show('Datos');status(tr('Catálogo actualizado.'));
 },'primary block');
 if(c!==builtin)button(main,tr('Restaurar catálogo incluido'),()=>{localStorage.removeItem(storageKey);return show('Datos')});
 h(tr('Datos del editor'));
 p(tr('Los componentes se sugieren según el formato del archivo. En versiones posteriores a 1.26.70 verás las últimas sugerencias disponibles. Pueden faltar novedades.'));
 p(tr('Para nuevos proyectos con Behavior Pack y objetivo 1.26.70, elige Script API estable. Desactiva GameTest experimental para mostrar la opción.'));
 p(tr('El catálogo se actualiza por separado. Los esquemas, tipos de scripts y ejemplos incluidos forman parte de la APK. Actualiza la galería desde Crear → Plantillas → Comunidad.'));
}
const creator=installCreator({main,dialog,root,el,button,status,copy,project,show,close,importButton,catalog,getApp:()=>app});
let browsing=false;
async function browse(options={}){
 if(browsing)return;
 browsing=true;
 try{
  const [{A},lib]=await Promise.all([import('/assets/main-eeb31a7b.js'),import('./library-ui.js')]);
  const editor=await A.getApp();
  await editor.projectManager.projectReady.fired;
  return await lib.open(editor.isNoProjectSelected?null:editor.project,options);
 }catch(e){console.error(e);alert(tr('No se pudo completar la acción.'))}
 finally{browsing=false}
}
globalThis.SBLibrary={
 open:browse,busy:()=>browsing,close:()=>globalThis.SBLibraryDialog?.close(),
 selectModel:()=>browse({pick:'model'}),pickFiles:async kind=>(await browse({pick:kind}))||[],
 menu(entry){
  if(entry.handle?.kind!=='file'||!/(?:^|\/)(?:models|entity|entities|blocks|items|textures|sounds|particles|animations|ui|scripts)\/.+\.(?:jsonc?|png|jpg|jpeg|tga|ogg|wav|mp3|js|ts)$/i.test(String(entry.path)))return [];
  return [{name:tr('Guardar en mi biblioteca'),icon:'mdi-bookshelf',onTrigger:()=>browse({source:'project',path:String(entry.path)})}];
 }
};
const tabs={'Crear':creator.start,'Nodos':creator.nodes,'Proyectos':projects,'Revisar':review,'IDs':lookup,'Datos':dataPage};
async function show(tab,freshImport=false){
 if(creator.locked())return;
 creator.reset();currentTab=tab;
 const token=++generation;
 status('');main.replaceChildren();main.scrollTop=0;
 for(const b of $('nav').children){
  b.className=b.dataset.tab===tab?'active':'';
  if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 }
 let recovered=0;
 if(project()&&(tab==='Crear'||tab==='Nodos'||tab==='Proyectos')){
  try{recovered=await CreationFiles.recover(project(),freshImport)}catch{recovered=-1}
 }
 if(generation!==token||!dialog.open)return;
 try{
  await tabs[tab](token);
  if(generation===token&&recovered)status(recovered>0?tr('Fichas recuperadas de tu copia · ')+recovered:tr('No se pudieron leer las fichas del taller. Los archivos se conservan.'));
 }catch(e){if(token===generation)status(e.message)}
}
for(const tab of Object.keys(tabs)){
 const b=button($('nav'),tr(tab),()=>show(tab),'');b.dataset.tab=tab;
 if(tab==='Nodos')b.setAttribute('aria-label',tr('Editor de nodos'));
}
dialog.onclose=()=>{creator.reset();generation++};
window.workshopBusy=()=>browsing||globalThis.CustomBlockGuide?.busy()||globalThis.SBEntities?.busy()||globalThis.SBDesigner?.busy()||globalThis.LiveSyncUI?.busy()||QualityUI.busy()||creator.locked()||ScriptImport.busy();
window.closeWorkshop=()=>{if(globalThis.CustomBlockGuide?.close())return true;if(SBLibrary.close())return true;if(globalThis.SBEntities?.close())return true;if(globalThis.SBDesigner?.close())return true;if(globalThis.LiveSyncUI?.close())return true;if(QualityUI.close())return true;if(ScriptImport.close())return true;if(BridgeLocale.close())return true;if(!dialog.open)return false;if(creator.onBack())return true;close();return true};
window.openWorkshop=async preferred=>{
 if(ScriptImport.busy())return;
 if(BridgeLocale.close())return;
 if(dialog.open){if(dialog.classList.contains('flow-focus'))window.closeWorkshop();else if(!creator.locked())close();return}
 syncTheme();dialog.showModal();main.replaceChildren();status(tr('Abriendo el taller…'));
 try{
  const {A}=await import('/assets/main-eeb31a7b.js');app=await A.getApp();
  await app.projectManager.projectReady.fired;
  if(dialog.open)await show(preferred||currentTab||'Proyectos');
 }catch{status(tr('Espera a que termine de cargar Superior Bridge y vuelve a abrir el taller.'))}
};

})();
