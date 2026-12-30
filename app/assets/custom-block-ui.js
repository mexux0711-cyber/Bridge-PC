// Superior Bridge · IMe and Hirxs · GPL-3.0
// A view inside Project Diagnostics. Keep file and game evidence separate.
const t=(en,es)=>globalThis.SuperiorBedrock?.translate?.(en,es)??(globalThis.BridgeLocale?.code==='es'?es:en)
const valid=s=>typeof s==='string'&&/^[a-z0-9._-]+:[a-z0-9._/-]+$/i.test(s)
export const commands=b=>valid(b?.id)?['/give @s '+b.id,'/setblock ~ ~1 ~ '+b.id]:[]
export const diagnose=(pr,id)=>globalThis.QualityUI.open(pr,0,null,{block:id||''})
const relative=s=>typeof s==='string'&&s.length<=512&&!/^[\\/~]|[:\\\r\n]|(^|\/)\.\.(\/|$)/.test(s)?s:''
export function firstError(rows,block,uses){
 const ids=[block.id,...uses.map(u=>u.id)].filter(valid)
 const paths=new Set([block.path,...uses.flatMap(u=>[u.record?.path,u.entry])].filter(Boolean))
 return rows.find(r=>r.level==='error'&&(paths.has(r.path)||r.message.match(/[a-z0-9_.-]+:[a-z0-9_./-]+/ig)?.some(k=>ids.includes(k))))
}
// Only share classified error text, never a raw log, path from the log or player name.
function evidence(row){
 if(!row)return ''
 const kind=['Blocks','Textures','Manifest','Scripting','Geometry','Items','Recipes'].includes(row.category)?row.category:'Content'
 const found=row.message.match(/\b(TypeError|SyntaxError|ReferenceError|RangeError|not registered|already registered|failed to load|invalid component|unknown block|not found|invalid version|duplicate|cannot find|missing)\b/i)
 return kind+' · '+(found?.[0]||'error')+(Number.isSafeInteger(row.line)&&row.line>1?' · L'+row.line:'')
}
const safeVersion=v=>/^[0-9]+(\.[0-9]+){1,3}(-beta)?$/.test(v)?v:'—'
export function summary(b,p,uses,stage,row){
 return ['Superior Bridge 19.1 · '+stage,valid(b.id)?b.id:'',relative(b.path),
  ['JSON '+safeVersion(b.format),'Bedrock '+safeVersion(p.target),'Engine '+safeVersion(p.minimum),'@minecraft/server '+safeVersion(p.server)].join(' · '),
  ...uses.filter(u=>valid(u.id)).slice(0,12).map(u=>u.id+' · '+u.status+(u.permutation>=0?' · #'+u.permutation:'')),
  evidence(row)].filter(Boolean).join('\n')
}
function guidance(){
 return {
  editor:[t('In Superior Bridge','En Superior Bridge'),t('Check the active project and BP/blocks folder. Clear search filters, open the JSON and fix syntax errors before refreshing. A block from another editor may not have a workshop card.','Comprueba el proyecto activo y la carpeta BP/blocks. Quita los filtros, abre el JSON y corrige su sintaxis antes de actualizar. Un bloque de otro editor puede no tener tarjeta en el taller.')],
  output:[t('In the exported pack','En el paquete exportado'),t('Export the behavior pack or add-on again. Review the compiled file and script changes before sending it. An RP by itself does not include block behavior.','Vuelve a exportar el paquete de comportamiento o el complemento. Revisa los cambios del archivo compilado y de los scripts antes de enviarlo. Un RP por sí solo no incluye el comportamiento.')],
  creative:[t('Only in Creative','Solo en Creativo'),t('Check menu_category, item visibility and is_hidden_in_commands. Try both commands separately in a disposable world with commands enabled. Failure to give an item alone does not prove the block is missing.','Revisa menu_category, la visibilidad del ítem e is_hidden_in_commands. Prueba los dos comandos por separado en un mundo de prueba con comandos habilitados. Que no puedas obtener el ítem no demuestra que falte el bloque.')],
  unknown:[t('Minecraft does not know the ID','Minecraft no reconoce el ID'),t('Check the active behavior pack, installed version, dependencies and duplicate packs in the world. Compare the game version and the first content or script error.','Comprueba el paquete de comportamiento activo, su versión instalada, las dependencias y los paquetes duplicados en el mundo. Compara la versión del juego y el primer error de contenido o scripts.')],
  invisible:[t('Placed but invisible','Colocado pero invisible'),t('Check the active RP, geometry, material per face, terrain_texture.json and the texture files. Match names and capitalization.','Comprueba el RP activo, la geometría, el material de cada cara, terrain_texture.json y las texturas. Verifica las mayúsculas.')],
  event:[t('The action does not run','La acción no responde'),t('Check the startup event, entry, imports and block handler. A reachable registration cannot prove that the script ran. Look for an earlier script error.','Revisa el evento de inicio, la entrada, las importaciones y la función del bloque. Encontrar el registro no demuestra que el script se ejecutara. Busca un error anterior del script.')]
 }
}
export function render(s,report,initial,ui){
 const {add,button,select,jump,open,logs,refresh}=ui
 const panel=s.body,stages=guidance(),packs=report.custom?.packs||[],blocks=packs.flatMap(p=>p.blocks)
 panel.replaceChildren()
 const bar=add(panel,'div','','tools')
 button(bar,t('Back to results','Volver a resultados'),refresh)
 add(bar,'strong',t('My block is missing','Mi bloque no aparece'))
 const section=add(panel,'section','','results')
 const chooser=add(section,'article')
 add(chooser,'strong',t('Where does it fail?','¿Dónde falla?'))
 const options=add(chooser,'div','','commands')
 const form=add(section,'div','','tools'),area=add(section,'article')
 const labels=Object.fromEntries(blocks.map((b,i)=>[i,(b.id||'?')+' · '+b.path]))
 const picker=select(form,labels,t('Select block','Elegir bloque'))
 const idx=blocks.findIndex(x=>x.id===initial||x.path===initial)
 picker.value=String(Math.max(0,idx))
 form.hidden=area.hidden=true
 let current=''
 const choices=Object.entries(stages).map(([id,[label]])=>button(options,label,()=>{current=id;draw()}))
 picker.onchange=draw
 function copy(parent,value,label){
  button(parent,label,async btn=>{
   try{await navigator.clipboard.writeText(value);btn.textContent=t('Copied','Copiado')}
   catch{const field=add(parent,'textarea');field.value=value;field.readOnly=true;field.select()}
  })
 }
 function draw(){
  choices.forEach((btn,i)=>{
   const on=Object.keys(stages)[i]===current
   btn.setAttribute('aria-pressed',String(on));btn.className=on?'primary':''
  })
  form.hidden=!blocks.length;area.hidden=false;area.replaceChildren()
  const b=blocks[Number(picker.value)]
  add(area,'p',stages[current][1])
  if(!b){add(area,'p',t('No block file found. Check the selected behavior pack.','No se encontró ningún archivo de bloque. Revisa el paquete de comportamiento.'));return}
  const pack=packs.find(p=>p.pack===b.pack),uses=report.custom.uses.filter(u=>u.path===b.path)
  const errors=report.results.filter(x=>x.path===b.path)
  button(area,b.path,()=>jump(s,b),'link')
  if(!valid(b.id))add(area,'p',t('Check description.identifier and the JSON syntax.','Revisa description.identifier y la sintaxis JSON.'))
  if(current==='creative')add(area,'pre','menu_category · '+JSON.stringify(b.menu??null,null,2).slice(0,640))
  if(current==='output'){
   const last=globalThis.SBBlockAssist?.lastReview?.(s.pr)
   add(area,'strong',last?t('Last review of compiled files','Última revisión de archivos compilados'):t('No recent export review','Sin revisión de exportación reciente'))
   for(const x of last?.findings||[])if(x.path===b.path||x.blockId===b.id||uses.some(u=>u.id===x.customId))add(area,'p',x.message)
  }
  if(current==='unknown'||current==='event'){
   const path=pack.pack+'/manifest.json'
   if(s.ctx.files.has(path))button(area,path,()=>jump(s,{path}),'link')
  }
  for(const x of [...errors.filter(x=>!x.customId),...uses].slice(0,16)){
   add(area,'p',[x.customId,x.message].filter(Boolean).join(' · '))
   if(x.record?.path)button(area,x.record.path,()=>jump(s,x.record),'link')
  }
  if(!['editor','output'].includes(current)){
   for(const command of commands(b)){
    const bar=add(area,'div','','commands')
    add(bar,'code',command);copy(bar,command,t('Copy','Copiar'))
   }
  }
  const first=firstError(logs,b,uses)
  if(first)add(area,'p',t('First matching log error','Primer error relacionado')+' · '+first.message.slice(0,520))
  else add(area,'p',t('Paste the Content Log or open an accessible .txt file. Android may restrict access.','Pega el registro de contenido o abre un .txt accesible. Android puede restringir el acceso.'))
  const text=summary(b,pack,uses,current,first)
  const details=add(area,'details')
  add(details,'summary',t('Support summary preview','Vista previa para soporte'))
  add(details,'pre',text)
  const bar=add(area,'div','','commands')
  button(bar,t('Content Log Analyzer','Analizador de registros'),()=>open(s.pr,1))
  copy(bar,text,t('Copy support summary','Copiar resumen para soporte'))
  button(bar,t('Recheck','Volver a revisar'),refresh)
  form.scrollIntoView({block:'nearest'})
 }
}
