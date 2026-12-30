// Bridge Mobile · IMe · GPL-3.0. Work with copies. Only the last review action writes files.
'use strict';
globalThis.installPackSettings=({main,dialog,el,button,field,combo,check,screen,start,protect,same,status,copy})=>{
const S=PackSettings,F=CreationFiles,R=PackRules,tr=BridgeLocale.text;
const title=tr('Configuración del addon');
const labels={label:tr('Texto informativo'),toggle:tr('Interruptor'),slider:tr('Deslizador'),dropdown:tr('Lista desplegable'),multiselect:tr('Selección múltiple')};
const packNames={BP:tr('Comportamiento'),RP:tr('Recursos')};
const locales='en_US es_ES es_MX pt_BR pt_PT fr_FR fr_CA de_DE ru_RU zh_CN zh_TW ja_JP ko_KR nl_NL it_IT da_DK sv_SE nb_NO fi_FI pl_PL tr_TR uk_UA id_ID hu_HU cs_CZ sk_SK el_GR bg_BG'.split(' ');
const caches=new WeakMap();
const note=(msg,cls='slim')=>el(main,'p',msg,cls);
const head=s=>el(main,'h3',s);
const bar=()=>el(main,'div','','ps-tools');
const footer=()=>el(main,'div','','bottom ps-actions');
const options=a=>a.map(id=>({id,label:id}));
function fold(parent,name){
 const d=el(parent,'details','');el(d,'summary',name);return d;
}
function action(parent,text,fn,cls='flat'){return button(parent,text,fn,cls)}
function confirmPage(previous,text,accept,fn){
 screen(previous);head(text);
 button(main,accept,fn,'block primary');
 button(main,tr('Cancelar'),previous);
}
function defaults(type){
 const choices=[{name:'low',text:tr('Bajo')},{name:'high',text:tr('Alto')}];
 const data={label:{},toggle:{default:true},slider:{min:0,max:10,step:1,default:5},
 dropdown:{options:choices,default:'low'},multiselect:{options:choices,defaults:[]}};
 return {type,text:'',...data[type]};
}
async function open(pr,initial={},back=start){
 const packs=R.packs.filter(k=>F.root(pr,k));
 if(!packs.length)throw Error(tr('Falta el manifiesto.'));
 const pack=initial.pack||packs[0];
 if(!packs.includes(pack))throw Error(tr('Falta el manifiesto.')+' '+pack);
 await protect(async()=>{
  same(pr);
  const session=await S.load(pr,pack);
  same(pr);
  if(!dialog.open)return;
  const {manifest:m,root,path}=session;
  if(![2,3].includes(m.format_version)||!m.modules.some(o=>pack==='RP'?o?.type==='resources':['script','data'].includes(o?.type))){
   screen(back);head(title);note(tr('Este editor requiere un paquete de comportamiento o recursos con manifiesto 2 o 3.'),'hint');
   for(const k of packs.filter(k=>k!==pack))button(main,packNames[k],()=>open(pr,{pack:k},back));
   return;
  }
  if(!caches.has(pr))caches.set(pr,new Map());
  const cache=caches.get(pr),prior=cache.get(pack);
  const original={settings:m.settings||[],languages:{},credits:null};
  if(prior&&prior.raw!==session.raw&&prior.h.canUndo){
   screen(back);head(title);note(tr('El archivo cambió. Vuelve a cargarlo para descartar este borrador.'),'hint');
   el(main,'pre',JSON.stringify(prior.h.state,null,2));
   button(main,tr('Descartar borrador'),()=>{cache.delete(pack);return open(pr,initial,back)});
   return;
  }
  const h=prior?.raw===session.raw?prior.h:S.history(original);
  cache.set(pack,{raw:session.raw,h});
  const ns=pr.config.get().namespace||'addon',target=pr.config.get().targetVersion;
  const rows=()=>h.state.settings;
  const isBP=pack==='BP',v2=m.format_version===2;
  const rerun=()=>{cache.delete(pack);return open(pr,{pack},back)};
  const savedLang=new Map();
  async function dictionary(code){
   if(!savedLang.has(code)){
    const text=(await S.read(pr,root+'/texts/'+code+'.lang')||'').replace(/^\uFEFF/,'');
    const map=new Map();
    for(const line of text.split(/\r?\n/)){
     const eq=line.indexOf('=');if(eq>0)map.set(line.slice(0,eq),line.slice(eq+1).replace(/\s*##.*$/,''));
    }
    savedLang.set(code,map);
   }
   return savedLang.get(code);
  }
  const existing=await S.read(pr,root+'/texts/languages.json');
  let knownLocales=[];
  if(existing)try{
   const available=S.parse(existing.replace(/^\uFEFF/,''));
   if(Array.isArray(available))knownLocales=available.filter(x=>typeof x==='string'&&S.locale.test(x));
  }catch{/* An invalid language index must not prevent reading a manifest. */}
  const english=await dictionary('en_US');
  if(english.size&&!knownLocales.includes('en_US'))knownLocales.push('en_US');
  const display=value=>h.state.languages.en_US?.[value]??english.get(value)??value;
  function issues(settings){
   return R.validate(settings.length?settings:undefined,{pack,version:target,format:3});
  }
  function refs(settings){
   if(!isBP)return [];
   const was=F.settingIssues(pr,m.settings||[]);
   return F.settingIssues(pr,settings).filter(r=>!was.some(p=>p.name===r.name&&p.nodeId===r.nodeId&&p.id===r.id&&p.draft===r.draft));
  }
  function apply(data){
   if(data.pack&&pack!==data.pack)throw Error(tr('Falta el manifiesto.')+' '+data.pack);
   if(data.settings.length+rows().length>R.limits.settings)throw Error(tr('Incluye de 1 a 50 controles u omite settings.'));
   const incoming=S.copy(data.settings);
   let changed=false;
   h.edit(d=>{
    for(const r of incoming){
     if(r.name&&d.settings.some(e=>e?.name===r.name)){
      r.name=S.id(ns,r.name.split(':').at(-1),d.settings);changed=true;
     }
     d.settings.push(r);
    }
    if(data.templateCredits)d.credits=[...new Set([...(d.credits||[]),...data.templateCredits])];
   });
   list();
   if(changed)status(tr('Se ajustaron los identificadores repetidos. Revisa las copias.'));
  }
  function move(i,j){
   if(j<0||j>=rows().length||i===j)return;
   const scroll=main.scrollTop;
   h.edit(d=>d.settings.splice(j,0,d.settings.splice(i,1)[0]));
   list();main.scrollTop=scroll;
  }
  function handle(row,i){
   const grip=el(row,'button','⠿','ps-grip');
   grip.setAttribute('aria-label',tr('Mover')+' '+(i+1));
   let drag,over,dropped=false;
   function clear(){
    row.classList.remove('ps-drag');over?.classList.remove('ps-target');drag=over=null;
   }
   grip.onpointerdown=e=>{
    if(!e.isPrimary)return;
    dropped=false;drag=e.pointerId;grip.setPointerCapture(drag);row.classList.add('ps-drag');
   };
   grip.onpointermove=e=>{
    if(drag!==e.pointerId)return;
    const box=main.getBoundingClientRect();
    if(e.clientY<box.top+44)main.scrollTop-=14;
    if(e.clientY>box.bottom-58)main.scrollTop+=14;
    const next=[...main.querySelectorAll('[data-ps-index]')].find(n=>{
     const b=n.getBoundingClientRect();return b.top<=e.clientY&&b.bottom>=e.clientY;
    });
    over?.classList.remove('ps-target');over=next;over?.classList.add('ps-target');
   };
   grip.onpointerup=e=>{if(drag===e.pointerId){const j=over?.dataset.psIndex;clear();if(j!==undefined&&Number(j)!==i){dropped=true;move(i,Number(j))}}};
   grip.onpointercancel=grip.onlostpointercapture=clear;
   grip.onclick=()=>{if(!dropped)ordering(i);dropped=false};
  }
  function ordering(i){
   screen(list);head(rows()[i]?.text||title);
   button(main,tr('Subir'),()=>move(i,i-1)).disabled=!i;
   button(main,tr('Bajar'),()=>move(i,i+1)).disabled=i===rows().length-1;
  }
  function list(){
   screen(back);head(title);
   const tabs=el(main,'div','','ps-tabs');
   for(const k of packs){
    const b=action(tabs,packNames[k],()=>k!==pack&&open(pr,{pack:k},back));
    b.setAttribute('aria-pressed',String(k===pack));
   }
   note(isBP?tr('Por mundo. El propietario elige los valores. Usa Nodos para leerlos.'):tr('Por jugador. Usa las consultas de Molang en animaciones, modelos o partículas.'));
   if(v2)note(tr('Manifiesto 2. Podrás revisar la migración a 3 antes de guardar.'),'hint');
   const tools=bar();
   el(tools,'b',rows().length+' / '+R.limits.settings,'meta');
   action(tools,tr('Deshacer'),()=>{h.undo();list()}).disabled=!h.canUndo;
   action(tools,tr('Rehacer'),()=>{h.redo();list()}).disabled=!h.canRedo;
   if(!rows().length)note(tr('Empieza con un interruptor o elige una plantilla.'));
   for(const [i,r] of rows().entries()){
    const line=el(main,'div','','ps-line');line.dataset.psIndex=String(i);
    handle(line,i);
    const editButton=action(line,'',()=>edit(i),'ps-open');
    el(editButton,'b',display(r?.text)||r?.type||'—');el(editButton,'small',R.types.includes(r?.type)?labels[r.type]:String(r?.type));
    if(r?.name)el(editButton,'small',String(r.name));
    el(line,'span','›','meta');
   }
   const tools2=bar();
   action(tools2,tr('Añadir control'),choose,'primary').disabled=rows().length>=R.limits.settings;
   action(tools2,tr('Plantillas'),()=>MobileSettingsTemplates.open({pack,back:list,apply}));
   if(rows().length){
    action(main,tr('Traducciones del addon'),translate,'flat block');
    action(main,tr('Guardar como plantilla'),()=>MobileSettingsTemplates.capture({pack,settings:S.copy(rows()),templateCredits:h.state.credits},list),'flat block');
   }
   const more=fold(main,tr('Importar y restaurar'));
   const file=el(more,'input','');file.type='file';file.accept='.json,.jsonc,application/json';file.hidden=true;
   file.onchange=async()=>{
    try{
     const f=file.files[0];file.value='';if(!f)return;
     if(f.size>1048576)throw Error(tr('El archivo es demasiado grande para el taller.'));
     const data=S.parse(await f.text()),settings=Array.isArray(data)?data:data.settings;
     if(!Array.isArray(settings)||!file.isConnected||!settings.length)throw Error(tr('Falta la lista de configuraciones.'));
     if(issues(settings).some(e=>e.level==='error'))throw Error(issues(settings).map(e=>e.field+' '+e.message).join(' · '));
     confirmPage(list,tr('Añadir controles')+' · '+settings.length,tr('Añadir controles'),()=>apply({settings}));
     el(main,'pre',JSON.stringify(settings,null,2));
    }catch(e){status(e.message)}
   };
   button(more,tr('Importar manifest.json'),()=>file.click());
   if(h.canUndo)button(more,tr('Descartar borrador'),()=>confirmPage(list,tr('¿Descartar los cambios?'),tr('Descartar borrador'),rerun));
   if(session.available&&!v2)button(more,tr('Revertir migración'),async()=>changes(await S.revert(session),true));
   if(!isBP&&rows().length){
    const d=fold(main,'Molang · '+R.molangSince+'+');
    for(const r of rows()){
     const q=R.types.includes(r?.type)&&R.controls[r.type].query;
     if(!q||!R.id(r.name))continue;
     for(const o of (Array.isArray(r.options)?r.options:[null])){
      if(/['\\]/.test(r.name+(o?.name||'')))continue;
      const code=q+"('"+r.name+"'"+(o?", '"+o.name+"'":'')+")";
      el(d,'pre',code);action(d,tr('Copiar'),()=>copy(code));
     }
    }
   }
   if(!h.canUndo&&!v2&&m.settings===undefined)return;
   const bottom=footer();
   if(rows().length)action(bottom,tr('Vista previa'),preview);
   action(bottom,v2?tr('Revisar migración'):tr('Revisar cambios'),review,'primary');
  }
  function choose(){
   screen(list);head(tr('Añadir control'));
   for(const k of R.types){
    const b=button(main,labels[k],()=>edit(-1,defaults(k)));
    if(!R.supports(k,target))el(b,'small','Minecraft '+R.controls[k].since+'+');
   }
  }
  function edit(i,model){
   const r=S.copy(model??rows()[i]),isNew=i<0;
   let auto=isNew&&!r.name;
   const known=R.types.includes(r?.type);
   function redraw(){
    screen(list);head(known?labels[r.type]:title);
    if(!known){el(main,'pre',JSON.stringify(r,null,2));remove();return}
    let id;
    field(main,tr('Nombre visible'),r.text||'',v=>{
     r.text=v;
     if(auto&&id)id.value=r.name=S.id(ns,v,rows());
    },512);
    if(r.type!=='label'){
     if(auto)r.name=S.id(ns,r.text||r.type,rows());
     id=field(main,tr('Identificador interno'),r.name||'',v=>{r.name=v;auto=false},200);
     id.autocapitalize='none';id.spellcheck=false;
    }
    if(r.type==='toggle')check(main,tr('Valor inicial'),r.default,v=>r.default=v);
    if(r.type==='slider'){
     const grid=el(main,'div','','ps-pair');
     for(const [k,key] of [['min',tr('Mínimo')],['max',tr('Máximo')],['step',tr('Incremento')],['default',tr('Valor inicial')]]){
      const n=field(grid,key,r[k]??'',v=>r[k]=v===''?null:Number(v));
      n.type='number';n.step='any';n.inputMode='decimal';
     }
    }
    if(['dropdown','multiselect'].includes(r.type)){
     const multi=r.type==='multiselect';
     if(!Array.isArray(r.options)||r.options.some(o=>!o||typeof o!=='object'||Array.isArray(o))){note(tr('Falta la lista de configuraciones.'),'error');remove();return}
     if(multi){
      field(main,tr('Texto de selección'),r.selection_text||'',v=>{if(v)r.selection_text=v;else delete r.selection_text},512);
      if(!Array.isArray(r.defaults))r.defaults=[];
     }
     const replace=(old,v)=>{
      if(multi)r.defaults=r.defaults.flatMap(n=>n!==old?[n]:v===null?[]:[v]);
      else if(r.default===old)r.default=v??r.options[0]?.name;
     };
     function insert(o,j){
      const item=S.copy(o);let n=1;
      while(r.options.some(x=>x.name===item.name))item.name=(o.name||'option')+'_'+(++n);
      r.options.splice(j,0,item);redraw();
      main.querySelectorAll('.ps-choice')[j]?.scrollIntoView({block:'center'});
     }
     for(const [j,o] of r.options.entries()){
      const box=el(main,'div','','card ps-choice');
      field(box,tr('Nombre visible')+' '+(j+1),o.text||'',v=>o.text=v,256);
      field(box,tr('Identificador interno')+' '+(j+1),o.name||'',v=>{replace(o.name,v);o.name=v},120);
      const row=el(box,'label','','ps-default');
      const input=el(row,'input','');input.type=multi?'checkbox':'radio';input.name='default';
      input.checked=multi?r.defaults.includes(o.name):r.default===o.name;
      el(row,'span',tr('Valor inicial'));
      input.onchange=()=>{if(!multi)r.default=o.name;else r.defaults=input.checked?[...r.defaults,o.name]:r.defaults.filter(n=>n!==o.name)};
      const line=el(box,'div','','ps-tools');
      action(line,tr('Duplicar'),()=>insert(o,j+1)).disabled=r.options.length>=R.limits.options;
      action(line,tr('Eliminar'),()=>confirmPage(redraw,tr('¿Eliminar esta opción?'),tr('Eliminar'),()=>{
       r.options.splice(j,1);replace(o.name,null);redraw()
      })).disabled=r.options.length<=R.limits.minOptions;
      for(const dir of [-1,1]){
       const b=action(line,dir<0?'↑':'↓',()=>{r.options.splice(j+dir,0,r.options.splice(j,1)[0]);redraw()});
       b.disabled=!r.options[j+dir];b.setAttribute('aria-label',dir<0?tr('Subir'):tr('Bajar'));
      }
     }
     button(main,tr('Añadir opción'),()=>insert({name:'option',text:''},r.options.length)).disabled=r.options.length>=R.limits.options;
    }
    if(!isNew){
     const line=bar();
     action(line,tr('Duplicar'),()=>{
      const dup=S.copy(r);
      if(dup.name)dup.name=S.id(ns,dup.name.split(':').at(-1),rows());
      edit(-1,dup);
     }).disabled=rows().length>=R.limits.settings;
     action(line,tr('Mover'),()=>ordering(i));remove(line);
    }
    action(footer(),tr('Aplicar al borrador'),()=>{
     const next=[...rows()];next[isNew?next.length:i]=r;
     const error=issues(next).find(e=>e.level==='error'&&e.field.startsWith('settings['+(isNew?next.length-1:i)+']'));
     if(r.name&&next.some((o,j)=>o?.name===r.name&&j!==(isNew?next.length-1:i)))throw Error(tr('Identificador interno')+' · '+r.name+' ×2');
     if(error)throw Error(error.message+' · '+error.field);
     h.edit(d=>d.settings=S.copy(next));list();
    },'primary');
   }
   function remove(parent=main){
    if(!isNew)action(parent,tr('Eliminar'),()=>confirmPage(redraw,tr('¿Eliminar este control?'),tr('Eliminar'),()=>{
     h.edit(d=>d.settings.splice(i,1));list();
    }));
   }
   redraw();
  }
  function translate(){
   screen(list);head(tr('Traducciones del addon'));
   note(tr('El idioma del juego es independiente del idioma de Superior Bridge.'));
   let code='en_US';
   const langSelect=combo(main,tr('Idioma del juego'),options([...new Set([...locales,...knownLocales])]),code,v=>{code=v;render()});
   const body=el(main,'div','');
   let token=0;
   async function render(){
    const current=++token;
    body.replaceChildren();
    try{
     const text=(await S.read(pr,root+'/texts/'+code+'.lang')||'').replace(/^\uFEFF/,'');
     if(token!==current||!body.isConnected)return;
     const values=new Map();
     for(const line of text.split(/\r?\n/)){
      const eq=line.indexOf('=');if(eq>0)values.set(line.slice(0,eq),line.slice(eq+1).replace(/\s*##.*$/,''));
     }
     const d=S.copy(h.state),entries=[];
     for(const [i,r] of d.settings.entries()){
      if(!R.types.includes(r?.type))continue;
      const keyBase='pack.'+(r.name||ns+':label_'+(i+1)).replace(/[^a-zA-Z0-9_]/g,'.');
      function entry(obj,k,base){
       const initial=obj[k];
       if(typeof initial!=='string')return;
       const key=S.keyPattern.test(initial)&&(values.has(initial)||/[.:]/.test(initial)||Object.values(d.languages).some(x=>Object.hasOwn(x,initial)))?initial:base;
       const known=d.languages[code]?.[key]??values.get(key);
       const row=el(body,'div','','card');
       const item={obj,k,key,value:known||'',dirty:false,initial,base};
       entries.push(item);
       field(row,initial||base,item.value,v=>{item.value=v;item.dirty=true},512);
       el(row,'small',key);
      }
      entry(r,'text',keyBase+'.text');
      if(r.selection_text)entry(r,'selection_text',keyBase+'.selection');
      if(Array.isArray(r.options))for(const [n,o] of r.options.entries())if(o)entry(o,'text',keyBase+'.option.'+(n+1));
     }
     button(body,tr('Aplicar al borrador'),()=>{
      const seen=new Map();
      for(const item of entries.filter(x=>x.dirty&&x.value.trim())){
       const {key,value,initial}=item;
       S.lang(text,key,value);
       if(seen.has(key)&&seen.get(key)!==value)throw Error(tr('Clave de traducción repetida')+' · '+key);
       if(key!==initial&&(values.has(key)&&value!==values.get(key)||english.has(key)&&english.get(key)!==initial))throw Error(tr('Clave de traducción repetida')+' · '+key);
       seen.set(key,value);
       if(initial!==key&&code!=='en_US'&&initial)(d.languages.en_US??={})[key]??=initial;
       (d.languages[code]??={})[key]=value;item.obj[item.k]=key;
      }
      h.edit(out=>Object.assign(out,d));list();
     },'primary block');
     langSelect.onchange=()=>{
      if(entries.some(e=>e.dirty)){langSelect.value=code;status(tr('Aplica primero los cambios del idioma actual.'));return}
      code=langSelect.value;render();
     };
    }catch(e){status(e.message)}
   }
   render();
  }
  async function preview(){
   screen(list);head(tr('Vista previa'));
   note(tr('Simulación local. No cambia el manifiesto ni ejecuta Minecraft o scripts.'),'hint');
   const errors=issues(rows()).filter(x=>x.level==='error');
   if(errors.length){for(const e of errors)note(e.field+' · '+e.message,'error');return}
   const panel=el(main,'section','','ps-preview');
   el(panel,'b',pr.displayName||pr.name);
   const langCodes=[...new Set([...Object.keys(h.state.languages),...knownLocales])];
   let code=langCodes[0];
   if(code)combo(panel,tr('Idioma del juego'),options(langCodes),code,async v=>{code=v;await dictionary(code);render()});
   if(code)await dictionary(code);
   const controls=el(panel,'div','');
   function render(){
    controls.replaceChildren();
    const t=s=>h.state.languages[code]?.[s]??savedLang.get(code)?.get(s)??display(s);
    for(const r of S.copy(rows())){
     const label=t(r.text),line=el(controls,'div','','ps-test');
     if(r.type==='label')el(line,'b',label);
     if(r.type==='toggle')check(line,label,r.default,v=>r.default=v);
     if(r.type==='slider'){
      const row=el(line,'label','','field'),txt=el(row,'span',''),input=el(row,'input','');
      input.type='range';input.setAttribute('aria-label',label);
      for(const key of ['min','max','step'])input[key]=r[key];
      input.value=r.default;input.oninput=()=>{txt.textContent=label+' · '+input.value};input.oninput();
     }
     if(r.type==='dropdown')combo(line,label,r.options.map(o=>({id:o.name,label:t(o.text)})),r.default,v=>r.default=v);
     if(r.type==='multiselect'){
      el(line,'b',label);const d=fold(line,'');
      const update=()=>d.firstChild.textContent=t(r.selection_text)||r.options.filter(o=>r.defaults.includes(o.name)).map(o=>t(o.text)).join(', ')||tr('Seleccionar');
      for(const o of r.options)check(d,t(o.text),r.defaults.includes(o.name),v=>{
       r.defaults=v?[...r.defaults,o.name]:r.defaults.filter(n=>n!==o.name);update();
      });
      update();
     }
    }
   }
   render();
   button(main,tr('Restaurar valores iniciales'),render);
  }
  function references(settings){
   const problems=refs(settings);
   if(!problems.length)return false;
   note(tr('Hay nodos que dependen de estos controles. Deshaz el cambio o corrige primero los eventos en Nodos.'),'warning');
   for(const p of problems)note(p.name+' · '+p.nodeId+' · '+p.id+' · '+p.message,'hint');
   button(main,tr('Deshacer'),()=>{h.undo();list()}).disabled=!h.canUndo;
   button(main,tr('Volver a editar'),list);
   return true;
  }
  async function review(){
   screen(list);head(v2?tr('Revisar migración'):tr('Revisar cambios'));
   if(references(rows()))return;
   const errors=issues(rows());
   for(const e of errors)note(e.field+' · '+e.message,e.level);
   if(errors.some(x=>x.level==='error'))return;
   let author='';
   if(v2){
    note(tr('Las versiones pasarán a texto. Se conservarán los UUID, las dependencias y los experimentos. Se guardará una copia del original.'),'hint');
    if(!m.metadata?.authors?.length)field(main,tr('Autor (opcional)'),'',v=>author=v);
   }
   note(tr('Algunas versiones de Minecraft aún marcan el manifiesto 3 como preliminar. Comprueba el paquete en tu versión.'));
   const min=R.minimum(rows());
   const low=R.compare(m.header.min_engine_version,min)<0;
   let raise=false;
   if(low)check(main,tr('Actualizar versión mínima')+' · '+min,false,v=>raise=v);
   const compare=async()=>{
    const next=v2?S.migrate(m,author):S.copy(m);
    if(raise)next.header.min_engine_version=min;
    if(rows().length)next.settings=S.copy(rows());else delete next.settings;
    const checkPacks=[{path,data:next,exists:f=>pr.fileSystem.fileExists(root+'/'+f)}];
    for(const other of packs.filter(p=>p!==pack)){
     const file=F.root(pr,other)+'/manifest.json';
     try{checkPacks.push({path:file,data:await pr.fileSystem.readJSON(file)})}catch{/* External dependencies remain informational. */}
    }
    const checks=(await validatePacks(checkPacks)).filter(c=>c.path===path);
    const ops=await S.plan(session,next,h.state.languages);
    same(pr);
    if(!ops.length){status(tr('No hay cambios pendientes.'));return}
    changes(ops,false,checks);
   };
   if(v2||low)button(main,tr('Ver cambios'),()=>protect(compare),'primary block');
   else await protect(compare);
  }
  function changes(ops,revert,checks=[]){
   const label=revert?tr('Revertir migración'):v2?tr('Migrar y guardar'):tr('Guardar cambios');
   screen(revert?list:review);head(label);
   const targetOp=ops.find(op=>op.path===path);
   const finalRows=targetOp?S.parse(targetOp.after.replace(/^\uFEFF/,'')).settings||[]:rows();
   if(references(finalRows))return;
   for(const c of checks)note(c.message,c.level);
   for(const op of ops){
    const item=fold(main,(op.before===null?'+ ':op.after===null?'− ':'')+op.path);
    item.open=op.path===path;
    if(op.before!==null){el(item,'small',tr('Antes'));el(item,'pre',op.before)}
    if(op.after!==null){el(item,'small',tr('Después'));el(item,'pre',op.after)}
   }
   if(checks.some(c=>c.level==='error'))return;
   action(footer(),label,()=>protect(async()=>{
    same(pr);
    if(refs(finalRows).length)throw Error(tr('Revisa las referencias de los nodos.'));
    const warning=await F.commit(pr,ops);
    cache.delete(pack);
    screen(start);head(tr('Cambios guardados'));note(path,'signal');
    if(v2&&!revert)note(tr('Copia de seguridad')+' · '+session.backup);
    if(warning)note(warning,'warning');
    button(main,tr('Volver a editar'),rerun,'primary block');
    button(main,tr('Deshacer este guardado'),()=>protect(async()=>{
     same(pr);
     if(isBP&&F.settingIssues(pr,m.settings||[]).length)throw Error(tr('Revisa las referencias de los nodos.'));
     await F.commit(pr,[...ops].reverse().map(op=>({path:op.path,before:op.after,after:op.before})));
     screen(start);head(tr('Deshacer'));button(main,tr('Volver a editar'),rerun,'primary block');
    }));
   }),'primary');
  }
  if(initial.settings?.length)apply(initial);else list();
 });
}
return {open};
};
