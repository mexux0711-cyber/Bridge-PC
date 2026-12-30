// Bridge Mobile · IMe · GPL-3.0. Render inside the workshop's themed shadow root.
'use strict';
globalThis.installTemplates=({main,dialog,el,button,field,combo,check,catalog,project,screen,start,quick,autoId,symbol,types,status,openEditor})=>{
 const tr=globalThis.BridgeLocale?.text||(s=>s);
 const F=CreationFiles,M=MobileTemplateModel,S=MobileTemplateStore,C=MobileTemplateControls;
 const tabs={included:tr('Incluidas'),local:tr('Mis plantillas'),community:tr('Comunidad')};
 const levels=['Básico','Intermedio','Avanzado'];
 const options=xs=>xs.map(id=>({id,label:xs===levels?tr(id):id}));
 const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const text=(s,parent=main)=>el(parent,'p',s);
 const more=(s,parent=main)=>{const d=el(parent,'details','');el(d,'summary',s);return d};
 const action=(s,fn)=>button(el(main,'div','','bottom'),s,fn,'primary block');
 const own=(parent,s,fn)=>button(parent,s,fn,'flat');
 const active=node=>node.isConnected&&dialog.open;
 const names=pr=>MobileFlowUI.materialNames(pr?MobileFlowUI.assets(pr):[]);
 const settingsLabel=tr('Configuración del addon');
 const kindLabel=k=>k==='settings'?settingsLabel:types[k][0];
 function reason(t,pr){
  if(!pr)return tr('Crea o abre un proyecto para usar esta plantilla.');
  if(!F.root(pr,'BP')&&!(t.kind==='settings'&&F.root(pr,'RP')))return tr('El proyecto necesita un paquete de comportamiento.');
  if(!(t.kind==='block'&&F.blockTarget?.(pr)||F.target(pr))||!S.supports(pr.config.get().targetVersion,t.minVersion))return tr('El proyecto necesita Bedrock ')+t.minVersion+tr(' o posterior.');
  if((t.kind==='entity'||t.options.art)&&!F.root(pr,'RP'))return tr('El proyecto necesita también un paquete de recursos.');
  return '';
 }
 function icon(parent,k,o){
  if(k==='settings')return symbol(parent,k,'var(--active)');
  if(o.art)MobileArt.preview(el(parent,'span','','thumb'),o);
  else{
   const palette=k==='entity'?MobileEntity.textures:globalThis.BedrockBasics?.[k]?.textures;
   symbol(parent,k,palette?.find(a=>a.id===o.texture)?.color||types[k][3]);
  }
 }
 function link(parent,label,title,body=''){
  const a=el(parent,'a',label,'tpl-link');
  a.href=S.repo+'/issues/new?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(body);
 }
 function open(source='included',state={},context){
  screen(context?.back||start);
  const pr=project(),local=source==='local',community=source==='community';
  const {rows,unread}=S.readLocal(),gallery=community?S.current():null;
  let scriptProblem='';
  const included=()=>context?MobileTemplateStarters.settings():MobileTemplateStarters.list();
  const all=local?rows:(community?gallery.templates.map(MobileTemplateStarters.present):included()).map(t=>({t}));
  const cards=context?all.filter(({t})=>t.kind==='settings'):all;
  const resume=()=>open(source,state,context);
  if(!context&&globalThis.SBLibrary)button(main,tr('Recursos y plantillas portátiles'),()=>SBLibrary.open({source:local||community?source:'project'}));
  if(context)el(main,'h3',settingsLabel+(context.pack?' · '+context.pack:''));
  if(!context&&pr&&globalThis.SBEntities)button(main,'Entity Designer · '+tr('Mis plantillas'),()=>{dialog.close();return SBEntities.open(pr,{catalog,templates:true})});
  const nav=el(main,'div','','tpl-tabs');
  nav.setAttribute('role','group');nav.setAttribute('aria-label',tr('Plantillas'));
  for(const [id,label] of Object.entries(tabs)){
   const b=button(nav,label,()=>{if(id!==source)open(id,{},context)},'');
   b.setAttribute('aria-pressed',String(id===source));
  }
  if(!context&&source==='included'){
   const b=button(main,'',()=>open('included',{},{back:resume}),'block rowTitle pack-link');
   b.setAttribute('aria-label',settingsLabel);
   icon(b,'settings');el(b,'b',settingsLabel);el(b,'span','›','meta');
  }
  if(local){
   const actions=el(main,'div','','tpl-actions');
   if(!context)own(actions,tr('Guardar como plantilla'),()=>pickCreation(resume));
   const picker=el(actions,'input','');picker.type='file';picker.accept='.brtemplate.json,.json,application/json'+(context?'':',.brresource.json,.brlibrary');picker.hidden=true;
   own(actions,tr('Importar plantilla'),()=>picker.click());
   picker.onchange=async()=>{
    const file=picker.files?.[0];picker.value='';if(!file)return;
    if(!context&&globalThis.SBLibrary&&/\.(brresource\.json|brlibrary)$/i.test(file.name))return SBLibrary.open({file,source:'local'});
    try{
     if(file.size>M.MAX_BYTES)throw Error(tr('Elige una plantilla de hasta 96 KiB.'));
     const t=M.parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
     if(context&&t.kind!=='settings')throw Error(tr('Elige una plantilla de configuración del addon.'));
     if(active(nav))detail({t},'import',resume,context);
    }catch(e){if(active(nav))status(e instanceof TypeError?tr('No se pudo leer esta plantilla. Usa un archivo JSON en UTF-8.'):e.message)}
   };
   if(unread)text(tr('No se pudieron leer algunas plantillas. Se conservan en el dispositivo.'));
   if(!cards.length){text(context?tr('Guarda tus controles como plantilla desde Configuración del addon.'):tr('Tus plantillas son privadas. Guarda una creación del taller para usarla en otros proyectos o importa un archivo .brtemplate.json.'));return}
  }
  if(community){
   const line=el(main,'div','','tpl-actions');
   el(line,'small',tr('Galería · ')+gallery.revision);
   own(line,tr('Actualizar galería'),async()=>{
    status(tr('Buscando novedades en GitHub…'));
    try{
     const fresh=await S.update();
     if(active(nav)){resume();status(fresh?tr('Galería actualizada. Tus copias se conservan.'):tr('Ya tienes la última galería.'))}
    }catch(e){if(active(nav))status(e.message)}
   });
  }
  const query=field(main,tr('Buscar plantillas'),state.q||'',v=>{state.q=v;draw()},100);
  query.type='search';query.placeholder=tr('Nombre, categoría o autor');
  const filter=more(tr('Filtros'));filter.open=!!state.filters;
  filter.ontoggle=()=>state.filters=filter.open;
  const choose=(label,xs,key,all)=>combo(filter,label,[{id:'',label:all},...options(xs===levels?levels:[...new Set(xs)])],state[key]||'',v=>{state[key]=v;draw()});
  choose(tr('Categoría'),cards.map(x=>x.t.category),'category',tr('Todas'));
  choose(tr('Dificultad'),levels,'level',tr('Todas'));
  choose(tr('Bedrock mínimo'),cards.map(x=>x.t.minVersion),'minimum',tr('Todas las versiones'));
  if(pr)check(filter,tr('Solo compatibles con ')+pr.displayName,!!state.compatible,v=>{state.compatible=v;draw()});
  const count=el(main,'small','','tpl-count');count.setAttribute('aria-live','polite');
  const list=el(main,'div','');
  function draw(){
   list.replaceChildren();
   const q=fold(state.q||'');
   let n=0;
   for(const row of cards){
    const {t}=row;
    if(state.category&&t.category!==state.category||state.level&&t.level!==state.level||state.minimum&&t.minVersion!==state.minimum)continue;
    if(!fold([t.name,t.author,t.description,t.category,kindLabel(t.kind),t.options.pack,t.minVersion].join(' ')).includes(q))continue;
    const problem=reason(t,pr)||(t.kind==='script'&&scriptProblem);
    if(pr&&state.compatible&&problem)continue;
    n++;
    const b=button(list,'',()=>{state.top=main.scrollTop;detail(row,source,resume,context)},'block rowTitle tpl-row');
    icon(b,t.kind,t.options);
    const tx=el(b,'span','');el(tx,'b',t.name);
    el(tx,'small',[context?.pack||t.options.pack||kindLabel(t.kind),t.kind==='settings'?t.minVersion+'+':tr(t.level),community||local?t.author:'',local||community?'v'+t.version:''].filter(Boolean).join(' · '));
    if(pr&&problem)el(tx,'small',problem,'warning');
    if(community){
     const prev=lastCopy(rows,t);
     if(prev)el(tx,'small',prev.t.version<t.version?tr('Nueva versión · Revisar cambios'):tr('Copia guardada'),prev.t.version<t.version?'info':'signal');
    }
   }
   count.textContent=n===1?tr('1 plantilla'):n+tr(' plantillas');
   if(!n){
    text(tr('No hay coincidencias.'),list);
    if(cards.length)own(list,tr('Limpiar filtros'),()=>open(source,{},context));
   }
  }
  draw();
  if(pr&&cards.some(({t})=>t.kind==='script'&&!reason(t,pr)))F.entryPoint(pr).catch(()=>{
   if(active(list)){scriptProblem=tr('Revisa Script API en este proyecto.');draw()}
  });
  if(community){
   text(tr('Galería revisada en GitHub. Los primeros ejemplos son de IMe. Actualiza cuando tengas conexión.'));
   button(main,tr('Compartir una plantilla mía'),()=>open('local',{},context));
   link(main,tr('Informar de un problema o solicitar retirada'),tr('Revisión de la galería'));
  }
  main.scrollTop=state.top||0;
 }
 function lastCopy(rows,t){
  return rows.filter(x=>x.origin==='community'&&x.t.id===t.id).sort((a,b)=>b.t.version-a.t.version)[0];
 }
 function credits(t,parent=main){
  el(parent,'small',[t.author||tr('Sin autor indicado'),t.license||tr('Sin licencia indicada'),'v'+t.version].join(' · '));
  if(t.credits.length){const d=more(tr('Créditos originales'),parent);for(const line of t.credits)el(d,'small',line)}
 }
 function summary(t,o,pr){
  switch(t.kind){
   case 'item':return (o.shiny?tr('Con brillo · '):'')+tr('Pilas de ')+o.stack;
   case 'block':return tr('Luz ')+o.light+tr(' de 15 · Rotura en ')+(globalThis.BridgeLocale?.number(o.seconds)??String(o.seconds).replace('.',','))+' s';
   case 'entity':return o.health+tr(' de vida · ')+({0:tr('Quieto'),0.1:tr('Paseo lento'),0.2:tr('Paseo normal'),0.35:tr('Paseo rápido')})[o.speed];
   case 'recipe':return MobileRecipes.summary({...o,labels:Object.fromEntries(names(pr))});
   case 'settings':return o.settings.map(s=>s.text).join(' · ');
   case 'script':{
    const labels=names(pr),steps=o.flow.nodes.filter(n=>['event','block','item','cooldown','effect','give','xp','setting','readSetting'].includes(n.type));
    const short=steps.slice(0,6).map(n=>{
     const {detail}=FlowModel.describe(o.flow,n,labels);
     return n.type==='cooldown'?tr('Recarga de ')+n.seconds+' s':detail;
    });
    return short.join(' · ')+(steps.length>6?' …':'');
   }
  }
 }
 function files(t){
  const d=more(tr('Requisitos y archivos'));
  text(tr('Bedrock ')+t.minVersion+tr(' o posterior. Necesitas un paquete de comportamiento')+(t.options.art||t.kind==='entity'?tr(' y uno de recursos.'):'.'),d);
  text(({item:tr('Definición del objeto en items.'),block:tr('Definición del bloque en blocks.'),entity:tr('Comportamiento, apariencia, modelo, textura y nombre del gólem.'),recipe:tr('Archivo de fabricación en recipes.'),script:tr('Evento en scripts y conexión al script inicial. El taller te avisará si hace falta activar Script API.')})[t.kind]+
   (t.options.art?tr(' Incluye textura PNG y actualización del atlas.'):''),d);
  text(tr('Revisar cambios mostrará cada archivo antes de guardar.'),d);
 }
 function changes(old,t,pr){
  const d=more(tr('Revisar cambios · v')+old.version+' → v'+t.version);
  d.open=true;
  for(const v of [old,t]){
   el(d,'b','v'+v.version+' · '+v.name);
   text([v.description,summary(v,v.options,pr),v.author,v.license,tr('Bedrock ')+v.minVersion].filter(Boolean).join(' · '),d);
   if(v.options.art)icon(d,v.kind,v.options);
   const details=more(tr('Ver datos de v')+v.version,d);
   el(details,'pre',JSON.stringify(v,null,2));
  }
  text(tr('La nueva versión se guarda aparte. Tus copias y proyectos mantienen sus cambios.'),d);
 }
 function detail(row,source,previous,context){
  screen(previous);
  const {t}=row,pr=project(),local=source==='local',incoming=source==='import',community=source==='community';
  const again=()=>detail(row,source,previous,context);
  const banner=el(main,'div','','sample tpl-banner');icon(banner,t.kind,t.options);
  const heading=el(banner,'div','','long');el(heading,'b',t.name);
  el(heading,'small',t.category+' · '+tr(t.level)+' · '+t.minVersion+'+');
  if(t.author||!local||t.credits.length)credits(t);
  if(t.description&&!(t.kind==='settings'&&source==='included'))text(t.description);
  if(incoming)text(tr('Archivo externo. Comprueba los créditos y los textos antes de guardar una copia privada.'));
  const current=community?lastCopy(S.readLocal().rows,t):null;
  if(current&&current.t.version<t.version)changes(current.t,t,pr);
  if(community||incoming){
   if(!current||current.t.version<t.version)button(main,incoming?tr('Guardar en Mis plantillas'):tr('Guardar copia'),()=>{
    const saved=S.save(t,incoming?'import':'community');
    open('local',{},context);status(saved.exists?tr('Ya tienes esta copia.'):tr('Copia guardada en este dispositivo.'));
   });
   else el(main,'small',tr('Ya tienes esta versión en Mis plantillas.'),'signal');
   if(community)link(main,tr('Reportar o solicitar retirada'),tr('Revisar plantilla ')+t.id+' v'+t.version);
   if(incoming)el(more(tr('Ver contenido del archivo')),'pre',JSON.stringify(t,null,2));
  }
  if(local){
   const tools=el(main,'div','','tpl-actions');
   own(tools,tr('Compartir plantilla'),()=>share(t,again));
   own(tools,tr('Eliminar'),()=>{
    screen(again);el(main,'strong',tr('¿Eliminar «')+t.name+'»?');
    text(tr('Se eliminará solo esta copia de Mis plantillas. Las creaciones de tus proyectos se conservarán.'));
    button(main,tr('Cancelar'),again);
    button(main,tr('Eliminar copia'),()=>{S.remove(row);open('local',{},context);status(tr('Se eliminó la copia local.'))},'block error');
   }).classList.add('error');
  }
  if(t.kind==='settings')return showSettings(t,pr,again,context);
  files(t);
  const problem=reason(t,pr),taken=new Set();
  if(pr){
   for(const r of F.records(pr))taken.add(r.options.slug);
   if(t.kind==='script')for(const d of FlowDrafts.book(pr).list())taken.add(d.o.slug);
  }
  let name=t.options.name;
  const unique=i=>name.slice(0,40).trimEnd()+' '+i;
  let proposal=name;
  for(let i=2;taken.has(autoId(proposal));i++)proposal=unique(i);
  el(main,'b',tr('Personalizar'));
  if(proposal!==name)text(tr('Ya hay una creación con ese nombre. Sugerimos una copia para conservar ambas.'));
  const input=field(main,tr('Nombre de la copia'),proposal,()=>{status('')});
  const panel=el(main,'div','');
  const controls=C.render({parent:panel,t,pr,el,button,combo,field,check,catalog,included:source==='included',notify:refresh});
  function read(forUse){
   const {template,bindings,packBindings}=controls.read();
   const prefix=pr?.config.get().namespace,ns=F.valid(prefix||'')?prefix:autoId(prefix)||'taller',slug=autoId(input.value);
   if(forUse&&!slug)throw Error(tr('Dale un nombre a la copia para continuar.'));
   if(forUse&&taken.has(slug))throw Error(tr('Ese nombre ya está en uso. Elige otro para conservar ambas creaciones.'));
   const o=M.materialize(template,{bindings,packBindings,name:forUse?input.value:t.options.name,slug:slug||'ejemplo',namespace:ns});
   if(t.kind==='recipe'){
    const labels=names(pr);
    o.labels=Object.fromEntries(M.refs(M.create('recipe',o)).map(({id})=>[id,labels.get(id)||id]));
   }
   const origin=S.credits(t);
   if(origin.length)o.templateCredits=origin;
   if(t.minVersion!=='1.21.130')o.templateMinimum=t.minVersion;
   return o;
  }
  const box=el(main,'div','','hint tpl-summary');
  box.setAttribute('aria-live','polite');
  const target=pr?.config.get()?.targetVersion
  const adapted=t.kind==='block'&&target&&t.options.format_version&&target!==t.options.format_version
  function inspectBlock(o){
   if(t.kind!=='block'||!target||problem)return ''
   const version=o.format_version||target
   const block=BedrockBasics.block.build({...o,id:o.namespace+':'+o.slug,format_version:version})
   const issues=SuperiorBedrock.inspect(block,{target,experiments:pr.config.get().experimentalGameplay})
   if(issues.some(i=>i.severity==='error'))throw Error(issues.find(i=>i.severity==='error').message)
   return ' · '+version+(adapted?' → '+target:'')+' '+issues.map(i=>i.message).join(' ')
  }
  function refresh(){
   try{const o=read(false);box.textContent=summary(t,o,pr)+inspectBlock(o);box.classList.remove('warning')}
   catch(e){box.textContent=e.message;box.classList.add('warning')}
  }
  refresh();
  if(t.kind==='script')button(main,tr('Probar'),()=>{
   const o=read(false),before=[...main.childNodes],position=main.scrollTop;
   const restore=()=>{screen(previous);main.replaceChildren(...before);main.scrollTop=position};
   screen(restore);
   const nm=names(pr);
   MobileFlowPreview.render({parent:main,pr,flow:o.flow,el,button,describe:n=>FlowModel.describe(o.flow,n,nm),close:restore});
  });
  if(problem){
   text(problem);
   if(S.supports('1.26.70',t.minVersion))action(tr('Crear proyecto'),()=>quick(false,again));
   return;
  }
  text(tr('Se abrirá una copia en el editor de ')+pr.displayName+tr('. Podrás revisar los archivos antes de guardar.'));
  if(adapted)button(main,SBBlockText('adapt')+' · '+target,()=>{
   const copy=BedrockBasics.block.adapt(read(true),target)
   inspectBlock(copy)
   if(active(banner)&&project()===pr)openEditor('block',pr,copy,again)
  },'block')
  action(tr('Usar plantilla'),async()=>{
   const o=read(true);
   inspectBlock(o)
   if(t.kind==='script')await F.entryPoint(pr);
   if(active(banner)&&project()===pr)openEditor(t.kind,pr,o,again);
  });
 }
 // Open the real editor with a draft. Template actions never write a manifest.
 function showSettings(t,pr,again,context){
  const draft=FlowModel.clone(t),o=draft.options;
  const destinations=pr?PackRules.packs.filter(k=>F.root(pr,k)):[];
  let pack=context?.pack||(destinations.includes(o.pack)?o.pack:destinations[0]||o.pack);
  const hint=text(MobileTemplateStarters.packHint(pack));
  if(!context?.pack&&destinations.length>1)
   combo(main,tr('Paquete de destino'),destinations.map(id=>({id,label:id==='BP'?tr('Comportamiento (BP)'):tr('Recursos (RP)')})),pack,v=>{
    pack=v;hint.textContent=MobileTemplateStarters.packHint(pack);
   });
  const prefix=pr?.config.get().namespace;
  const namespace=F.valid(prefix||'')?prefix:autoId(prefix)||'taller';
  const preview=M.materialize(draft,{namespace});
  for(const [i,row] of o.settings.entries()){
   const d=more(row.text||row.type);
   const id=preview.settings[i].name;
   if(id)el(d,'small',id,'id');
   field(d,tr('Texto visible'),row.text,v=>{row.text=v;d.firstChild.textContent=v||row.type},1024);
   if('selection_text' in row)field(d,tr('Texto de selección'),row.selection_text,v=>row.selection_text=v,1024);
   const labels=new Map();
   for(const option of row.options||[])field(d,option.name,option.text,v=>{
    option.text=v;labels.get(option.name).textContent=v||option.name;
   },1024);
   if(row.type==='toggle')check(d,tr('Activado al empezar'),row.default,v=>row.default=v);
   else if(row.type==='slider'){
    const input=field(d,tr('Valor inicial')+' · '+row.min+' – '+row.max,row.default,v=>row.default=v===''?null:Number(v));
    Object.assign(input,{type:'number',inputMode:'decimal',min:row.min,max:row.max,step:row.step});
   }else if(row.type==='dropdown'){
    const select=combo(d,tr('Valor inicial'),row.options.map(x=>({id:x.name,label:x.text})),row.default,v=>row.default=v);
    for(const option of select.options)labels.set(option.value,option);
   }else if(row.type==='multiselect'){
    el(d,'small',tr('Valor inicial'));
    for(const x of row.options){
     const input=check(d,x.text,row.defaults.includes(x.name),v=>{
      row.defaults=row.defaults.filter(name=>name!==x.name);
      if(v)row.defaults.push(x.name);
     });
     labels.set(x.name,input.nextElementSibling);
    }
   }
  }
  text(tr('La plantilla añade controles al borrador de manifest.json. Debes conectar su comportamiento por separado.'));
  const problem=reason(t,pr);
  if(problem){
   text(problem);
   if(!context?.apply&&S.supports('1.26.70',t.minVersion))action(tr('Crear proyecto'),()=>quick(false,again));
   return;
  }
  action(tr('Usar plantilla'),()=>{
   if(project()!==pr)throw Error(tr('El proyecto cambió. Abre de nuevo Crear.'));
   o.pack=pack;
   const {settings}=M.materialize(draft,{namespace});
   const result={pack,settings,templateCredits:S.credits(t)};
   if(context?.apply)return context.apply(result);
   return MobileSettingsEditor.open(pr,result,again);
  });
 }
 function pickCreation(previous){
  screen(previous);el(main,'strong',tr('Elige una creación del taller'));
  const pr=project(),rows=pr?F.records(pr):[];
  if(!rows.length){text(tr('Primero guarda una creación en tu proyecto. Al terminar, toca Guardar como plantilla.'));button(main,tr('Ir a Crear'),start);return}
  text(tr('Solo se copiará la ficha elegida. Los borradores se quedan en tu proyecto.'));
  for(const {kind,options:o} of rows){
   if(!Object.hasOwn(types,kind))continue;
   const b=button(main,'',()=>capture(kind,o,()=>pickCreation(previous)),'block rowTitle');
   icon(b,kind,o);const tx=el(b,'span','');el(tx,'b',o.name);el(tx,'small',types[kind][0]);
  }
 }
 function capture(kind,o,previous=start){
  const available=C.keys(kind,o),chosen=new Set(available.map(x=>x.id));
  const meta={name:o.name,description:'',category:kindLabel(kind),level:levels[0],id:'user_'+crypto.randomUUID(),credits:o.templateCredits||[]};
  if(kind!=='settings'&&o.templateMinimum)meta.minVersion=o.templateMinimum;
  const t=M.create(kind,o,meta);
  screen(previous);el(main,'strong',tr('Guardar como plantilla'));
  text(tr('Quedará en Mis plantillas, solo en este dispositivo.'));
  field(main,tr('Nombre de la plantilla'),meta.name,v=>meta.name=v);
  field(main,tr('Descripción'),meta.description,v=>meta.description=v,280).placeholder=tr('Explica cómo se usa');
  field(main,tr('Categoría'),meta.category,v=>meta.category=v,40);
  combo(main,tr('Dificultad'),options(levels),meta.level,v=>meta.level=v);
  if(available.length){
   el(main,'h3',tr('Ajustes rápidos'));
   text(tr('Elige qué se podrá cambiar desde la ficha. En el editor siempre podrás modificar la copia completa.'));
   for(const {id,label} of available)check(main,label,true,v=>v?chosen.add(id):chosen.delete(id));
  }
  if(kind==='settings')text(tr('Solo se incluyen los controles y sus textos. Las traducciones .lang quedan en el proyecto.'));
  if(M.refs(t).length||M.settingRefs(t).length)text(tr('Al usarla en otro proyecto podrás elegir con qué sustituir cada recurso propio.'));
  if(t.credits.length)credits(t);
  action(tr('Guardar plantilla'),()=>{
   S.save(M.create(kind,o,{...meta,fields:[...chosen]}),'personal');
   if(kind==='settings')previous();else open('local');
   status(tr('Plantilla guardada. Ya puedes usarla en otros proyectos.'));
  });
 }
 function share(t,previous){
  screen(previous);el(main,'strong',tr('Compartir plantilla'));
  text(tr('Exporta solo «')+t.name+tr('». Los recursos propios se reemplazan por referencias genéricas. Se incluyen los textos, ajustes y créditos')+(t.options.art?tr(', junto con el dibujo de la textura.'):'.'));
  text(tr('El proyecto, los archivos externos y los borradores quedan fuera. Revisa que tus textos no contengan datos privados y que tengas permiso para compartir los recursos.'));
  let author=t.author,license=t.license;
  if(author||license||t.credits.length)credits(t);
  if(!author)field(main,tr('Autor o alias'),'',v=>author=v,64);
  if(!license)field(main,tr('Licencia'),'',v=>license=v,80).placeholder=tr('Ej. CC-BY-4.0');
  const review=document.createElement('div');
  button(main,tr('Revisar contenido'),()=>{
   const json=S.share(t,author,license),out=M.parse(json);
   review.replaceChildren();
   credits(out,review);
   el(more(tr('Contenido completo de la plantilla'),review),'pre',JSON.stringify(out,null,2));
   text(tr('Comprueba el contenido antes de guardarlo o enviarlo. El archivo queda en tu dispositivo.'),review);
   button(review,tr('Exportar archivo'),()=>{
    const a=document.createElement('a');
    a.download=(autoId(t.name)||'plantilla')+'.brtemplate.json';
    a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    status(tr('Elige dónde guardar el archivo en Android.'));
   },'primary block');
   const d=more(tr('Proponer a la comunidad'),review);
   text(tr('Copia el contenido y pégalo en la propuesta de GitHub. Al enviarla allí, la propuesta será pública. Se revisará antes de aparecer en la galería.'),d);
   button(d,tr('Copiar plantilla'),async()=>{
    try{await navigator.clipboard.writeText('~~~json\n'+json+'\n~~~');status(tr('Contenido copiado. Pégalo en GitHub y revisa la propuesta.'))}
    catch{const a=el(d,'textarea',json,'block');a.readOnly=true;a.select();status(tr('Selecciona el texto y pulsa Copiar.'))}
   });
   link(d,tr('Abrir propuesta en GitHub'),tr('Propuesta de plantilla'),tr('Pega aquí el contenido de la plantilla y explica cómo probarla.\n\n'));
   review.scrollIntoView({block:'nearest'});
  },'block');
  main.append(review);
  for(const input of main.querySelectorAll('input'))input.addEventListener('input',()=>review.replaceChildren());
 }
 globalThis.MobileSettingsTemplates={
  open:context=>open('included',{},context),
  capture:(data,back)=>capture('settings',{...data,name:data.name||settingsLabel},back)
 };
 return {open,capture};
};
