// Superior Bridge · IMe and Hirxs · GPL-3.0
// No text from a project is inserted as markup.
import {aiResources} from './entity-project.js';
export const copy=value=>JSON.parse(JSON.stringify(value));
export const t=(en,es)=>SBEntities.text(en,es);
const terms={
 guardian:['Guardian','Guardián'],companion:['Protective companion','Compañero protector'],flee:['Flee','Huir'],
 npc:['Interactive NPC','NPC interactivo'],merchant:['Merchant','Comerciante'],boss:['Boss phases','Jefe por fases'],vehicle:['Vehicle','Vehículo'],
 self:['This creature','Esta criatura'],target:['Target','Objetivo'],attacker:['Attacker','Atacante'],owner:['Owner','Dueño'],player:['Interacting player','Jugador que interactuó'],
 spawn:['Spawn','Aparecer'],damage:['Take damage','Recibir daño'],interact:['Interaction','Interacción'],detect:['Spot target','Detectar objetivo'],
 lost:['Lose sight','Perder de vista'],invalid:['Invalid target','Objetivo inválido'],enter:['Inside radius','Dentro del radio'],leave:['Outside radius','Fuera del radio'],
 wait:['Wait','Espera'],phase:['Phase change','Cambio de fase'],home:['Reach post','Llegar al puesto'],always:['Always','Siempre'],
 mounted:['Mount','Montar'],dismounted:['Dismount','Desmontar'],blocked:['Blocked route','Ruta bloqueada'],
 wander:['Wander','Pasear'],watch:['Watch','Vigilar'],follow:['Follow','Seguir'],chase:['Chase','Perseguir'],attack:['Attack','Atacar'],stop:['Stop','Detenerse'],return:['Return to post','Volver al puesto'],
 event:['Entity event','Evento de entidad'],particle:['Emit particle','Emitir partícula'],sound:['Play sound','Reproducir sonido'],animation:['Play animation','Reproducir animación'],set:['Write memory','Guardar en memoria'],
 health:['Health','Vida'],percent:['Health (%)','Vida (%)'],distance:['Distance from creature','Distancia desde la criatura'],homeDistance:['Distance from post','Distancia desde el puesto'],
 visible:['Visible','Visible'],family:['Family','Familia'],type:['Entity type','Tipo de entidad'],tag:['Tag','Etiqueta'],item:['Held item','Objeto en mano'],property:['Property','Propiedad'],
 tamed:['Tamed','Domesticada'],time:['Time of day (ticks)','Hora del día (ticks)'],state:['Current state','Estado actual'],memory:['Local memory','Memoria local'],
 number:['Number','Número'],boolean:['Yes or no','Sí o no'],string:['Text','Texto'],all:['All','Todas'],any:['Any','Cualquiera'],
 Watch:['Watch','Vigilar'],Alert:['Alert','Alerta'],Chase:['Chase','Perseguir'],Attack:['Attack','Atacar'],Return:['Return','Regresar'],Blocked:['Blocked','Sin camino'],
 Follow:['Follow','Seguir'],Defend:['Defend','Defender'],Flee:['Flee','Huir'],Wait:['Wait','Esperar'],Greet:['Greet','Saludar'],Trade:['Trade','Intercambiar'],
 'Phase 1':['Phase 1','Fase 1'],'Phase 2':['Phase 2','Fase 2'],Mounted:['Mounted','Montado'],Ready:['Ready','Listo']
};
export const label=k=>Object.hasOwn(terms,k)?t(...terms[k]):String(k??'');
export const title=(g,id)=>label(g.states.find(s=>s.id===id)?.name||id);
export function el(p,tag,txt='',cls=''){
 const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=='')e.textContent=txt;p.append(e);return e;
}
export const row=p=>el(p,'div','','ai-row'),grid=p=>el(p,'div','','ai-grid'),hint=(p,txt)=>el(p,'small',txt,'ed-hint');
export function detail(p,name,open=false){
 const d=el(p,'details');el(d,'summary',name);d.open=open;return d;
}
export function btn(p,text,click,action='',cls=''){
 const b=el(p,'button',text,cls);b.type='button';b.onclick=click;if(action)b.dataset.aiAction=action;return b;
}
export function field(p,key,name,items,value,fn){
 const wrap=el(p,'label','','ed-input');el(wrap,'span',name);
 const n=el(wrap,'select');n.dataset.aiField=key;
 for(const option of items){const [v,txt]=Array.isArray(option)?option:[option,label(option)];n.add(new Option(txt,v))}
 if(value!=null&&value!==''&&![...n.options].some(o=>o.value===String(value)))n.add(new Option(String(value),String(value)));
 n.value=value??'';n.onchange=()=>fn(n.value);return n;
}
export function input(p,key,name,value,fn,options={}){
 const {numeric=false,min,max,choices,limit=96,done}=options;
 const wrap=el(p,'label','','ed-input');el(wrap,'span',name);
 const n=el(wrap,'input');n.dataset.aiField=key;n.value=value??'';n.maxLength=limit;n.autocomplete='off';
 if(numeric)n.inputMode='decimal';
 if(choices?.length){
  const data=el(wrap,'datalist');data.id='ai-choices-'+(++nextList);n.setAttribute('list',data.id);
  function suggest(){
   const q=n.value.toLowerCase();
   data.replaceChildren();
   for(const item of choices){
    if(typeof item==='string'&&item.toLowerCase().includes(q))data.append(new Option(item,item));
    if(data.childElementCount===30)break;
   }
  }
  n.addEventListener('focus',suggest);n.addEventListener('input',suggest);
 }
 n.oninput=()=>{
  let v=n.value;
  if(numeric){
   const decimal=v.trim().replace(',','.');
   v=decimal?Number(decimal):NaN;
   const bad=!Number.isFinite(v)||(min!=null&&v<min)||(max!=null&&v>max);
   n.setAttribute('aria-invalid',bad);
   if(bad)v=n.value;
  }
  fn(v,n);
 };
 if(done)n.onchange=()=>done(n);
 return n;
}
let nextList=0;
export function check(p,key,name,value,fn){
 const wrap=el(p,'label','','ed-toggle');el(wrap,'span',name);
 const n=el(wrap,'input');n.type='checkbox';n.dataset.aiField=key;n.checked=!!value;n.onchange=()=>fn(n.checked);
 return n;
}
export function checkContext(ctx,resources){
 const {m,c,previous}=ctx;
 return {version:previous?.row?.doc?.format_version||c.target,speed:m.speed,mode:m.mode,navigation:m.mode==='walk',resources};
}
export function resourceLists({c,m,previous}){
 const doc=previous?.row?.doc;
 const sets=aiResources(c,m,doc?.format_version||c.target,doc?.['minecraft:entity']?.events);
 const entities=c.entities.map(r=>r.id);
 const families=new Set(['zombie','player','monster','skeleton','animal','villager','mob']);
 for(const {doc} of c.entities){
  const types=doc?.['minecraft:entity']?.components?.['minecraft:type_family']?.family;
  if(Array.isArray(types))for(const k of types)if(typeof k==='string')families.add(k);
 }
 return {
  family:[...families],type:[...entities,'minecraft:zombie','minecraft:player','minecraft:skeleton','minecraft:pig','minecraft:villager_v2'],
  ...Object.fromEntries(Object.entries(sets).map(([k,v])=>[k,[...v].filter(Boolean)])),
  item:[...c.items,'minecraft:apple','minecraft:emerald','minecraft:diamond','minecraft:bone','minecraft:wheat']
 };
}
// Use an ordinary project field for typing and for copying the selected library ID.
// Re-scan additions without replacing snapshots of files the creator was editing.
export function resource(ui,p,key,caption,type,value,write){
 const {ctx}=ui;
 const choices=(ui.resources[type]||[]).slice();
 const n=input(p,key,caption,value,write,{choices,limit:180});
 const bar=row(p);
 if(choices.length){
  const empty=t('Choose…','Elegir…');
  const select=field(bar,key+'-picker',t('Available','Disponibles'),[['',empty]],'',v=>{
   if(!v)return;
   n.value=v;write(v,n);select.value='';filter('');
  });
  function filter(query){
   const q=query.toLowerCase();
   select.length=1;
   for(const id of choices){
    if(id.toLowerCase().includes(q))select.add(new Option(id,id));
    if(select.length===81)break;
   }
  }
  filter('');
  n.addEventListener('input',()=>filter(n.value));
  if(type==='type'||type==='item'){
   const load=async()=>{
    ui.catalog??=fetch('/catalog.json',{signal:ui.signal}).then(r=>r.json()).catch(()=>null);
    const source=(await ui.catalog)?.groups?.[type==='type'?'entities':'items'];
    if(!Array.isArray(source)||!n.isConnected||ui.signal.aborted)return;
    const seen=new Set(choices);
    for(const value of source){
     if(typeof value!=='string')continue;
     const id=value.includes(':')?value:'minecraft:'+value;
     if(!seen.has(id)){seen.add(id);choices.push(id)}
    }
    filter(n.value);
   };
   n.addEventListener('focus',load,{once:true});
  }
  if(choices.length>80||type==='type'||type==='item')hint(bar,t('Type to narrow the list.','Escribe para filtrar la lista.'));
 }
 if(globalThis.SBLibrary?.open&&['type','sound','particle','animation','item'].includes(type)){
  btn(bar,t('Library','Biblioteca'),async e=>{
   const b=e.currentTarget;b.disabled=true;
   const active=()=>b.isConnected&&!ui.signal.aborted&&ctx.c.pr===ctx.c.pr.app.project;
   try{
    const result=await SBLibrary.open({pick:'ai-'+(type==='type'?'entity':type)});
    if(!result?.id||!active())return;
    if(result.copied){
     const P=await import('./entity-project.js');
     const src=await P.scan(ctx.c.pr,ui.signal);
     if(!active())return;
     for(const k of ['clips','sounds','handles','docs','files','geos']){
      for(const [id,r] of src[k])if(!ctx.c[k].has(id))ctx.c[k].set(id,r);
     }
     for(const k of ['entities','clients','particles','items']){
      const ids=new Set(ctx.c[k].map(v=>v.id||v));
      for(const v of src[k])if(!ids.has(v.id||v))ctx.c[k].push(v);
     }
     ui.resources=resourceLists(ctx);
    }
    n.value=result.id;write(result.id,n);ui.draw(true);
   }catch{if(active())ctx.status(t('Could not load that resource. Check your project and try again.','No se pudo cargar el recurso. Revisa el proyecto e inténtalo de nuevo.'),true)}
   finally{b.disabled=false}
  },'library');
 }
 return n;
}
