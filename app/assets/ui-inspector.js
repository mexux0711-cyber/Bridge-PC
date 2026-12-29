// Superior Bridge · IMe and hirxs · GPL-3.0
(() => {
'use strict';
const opened=new Map();
const isInput=n=>['slider','toggle','dropdown','textField'].includes(n?.type);
const numeric=x=>typeof x==='string'&&/^-?(?:\d+\.?\d*|\.\d+)$/.test(x.trim())?Number(x):x;
const hex=x=>Array.isArray(x)?'#'+x.slice(0,3).map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join(''):x||'#ffffff';
globalThis.SBInspector=function({p,doc,item:n,advanced,ctx,canvas,ids,el,btn,input,select,popup,dismiss,update,change,t,error,panel,contextual,action,dimensions,mode}){
 const M=SBUIModel,json=doc.kind==='json',custom=doc.form==='CustomForm',api=Object.keys(SBForms.versions).indexOf(doc.uiVersion);
 const set=(k,v)=>update(n.id,{[k]:v});
 const setDoc=(k,v)=>change(d=>{d[k]=v});
 const copy=M.copy;
 const row=(box,key)=>{const r=el(box,'div','','field');el(r,'span',t(key));return r};
 const hint=(box,key)=>el(box,'p',t(key),'hint');
 const section=(key,open=false)=>{
  const b=el(p,'details'),id=doc.kind+':'+key;
  el(b,'summary',t(key));b.open=opened.get(id)??open;
  b.ontoggle=()=>{if(b.isConnected)opened.set(id,b.open)};
  return b;
 };
 const field=(box,label,key,val,fn,type='text',attrs={})=>{
  const i=input(row(box,label),val,fn,type,label,attrs);i.dataset.prop=key;return i;
 };
 const pick=(box,label,key,values,val,fn)=>{
  const s=select(row(box,label),label,values,val,fn);s.dataset.prop=key;return s;
 };
 const prop=(box,label,k,val='',type='text',attrs={})=>field(box,label,k,n[k]??val,v=>set(k,v),type,attrs);
 const bool=(box,label,k,val=false)=>prop(box,label,k,val,'checkbox');
 const num=(box,label,k,val=0,attrs={})=>prop(box,label,k,val,'number',{step:'any',...attrs});
 const edit=(box,label,value,fn)=>{
  const r=el(box,'div','','block');el(r,'small',t(label));
  const a=el(r,'textarea');a.setAttribute('aria-label',t(label));a.value=JSON.stringify(value,null,2);a.spellcheck=false;
  btn(r,'Apply',()=>{const v=JSON.parse(a.value);if(!v||typeof v!=='object'||Array.isArray(value)!==Array.isArray(v))throw Error('Check the file');fn(v)});
 };

 const title=i=>i.name||i.text||i.id;
 const refs=a=>a.map(i=>[i.id,title(i)+' · '+i.id]);
 const empty=['',t('None')];
 const type=v=>typeof v==='boolean'?'checkbox':typeof v==='number'?'number':'text';
 const target=section(json?'JSON UI':SBForms.form(doc),!n);
 if(doc.readOnly){hint(target,'Read only');btn(p,'Code',mode);return}
 if(doc._import){
  const fields=doc._import.fields.filter(f=>!f.id||f.id===n?.id);
  for(const f of fields){
   const member=f.id?n:doc;
   field(f.id?p:target,f.key,f.key,member[f.key],v=>(f.id?set:setDoc)(f.key,v),type(member[f.key]));
  }
  hint(p,'Only literal values are editable. Other code is preserved.');
  btn(p,'Code',mode);return;
 }
 field(target,'Name','name',doc.name||doc.id,v=>setDoc('name',v));
 if(json){
  field(target,'Namespace','namespace',doc.namespace,v=>setDoc('namespace',v));
  field(target,'Register','register',doc.register??!doc.source,v=>setDoc('register',v),'checkbox');
  if(doc.path!=='RP/ui/hud_screen.json'&&(!doc.source||doc.mount==='hud'))pick(target,'Screen','mount',['none','hud'],doc.mount||'none',v=>setDoc('mount',v));
  if(advanced){
   for(const [key,value] of Object.entries(doc.globals||{}))if(['string','boolean','number'].includes(typeof value))
    field(target,key,key,value,v=>setDoc('globals',{...doc.globals,[key]:v}),type(value));
   btn(target,'Add variable',()=>{
    const box=popup('Add variable'),key=input(row(box,'Name'),'$',()=>{},'text','Name');
    const val=input(row(box,'Value'),'',()=>{},'text','Value');
    btn(box,'Apply',()=>{if(!/^\$[a-zA-Z_][\w.]*$/.test(key.value))throw Error('Check the file');
     setDoc('globals',{...doc.globals,[key.value]:numeric(val.value)});dismiss()},'red');
   });
   edit(target,'Global variables',doc.globals||{},v=>setDoc('globals',v));
  }
 }else{
  field(target,'Title','title',doc.title,v=>setDoc('title',v));
  if(!custom&&doc.form!=='ModalFormData')field(target,'Body','body',doc.body,v=>setDoc('body',v));
  if(doc.form==='ModalFormData')field(target,'Submit','submit',doc.submit,v=>setDoc('submit',v));
  pick(target,'Server UI','uiVersion',Object.entries(SBForms.versions).filter(([v])=>doc.kind!=='ddui'||v!=='2.0.0').map(([v,m])=>[v,v+' · MC '+m]),doc.uiVersion,v=>setDoc('uiVersion',v));
  field(target,'Use item','trigger',doc.trigger||'',v=>setDoc('trigger',v),'text',{placeholder:'minecraft:spyglass'});
  if(!doc.source)pick(target,'Language','path',['js','ts'],doc.path.split('.').pop(),v=>setDoc('path',doc.path.replace(/\.(js|ts)$/,'.'+v)));
  const command='/scriptevent sb:'+doc.id+' open';
  el(target,'code',command);
  btn(target,'Copy command',()=>navigator.clipboard.writeText(command).then(()=>notice(t('Copied'))),'flat');
 }
 el(target,'p',doc.path,'hint');
 if(!n){hint(p,'Select a control');return}
 const header=el(p,'div','','row wrap');
 el(header,'b',t(n.type));el(header,'div','','grow');
 btn(header,'More',()=>contextual(n.id),'tool','more',true);
 if(ids.length>1)el(header,'small',String(ids.length)+' · '+title(n));
 if(!M.mutable(n)){hint(p,n.locked?'Locked':'Read only');btn(p,'Code',mode);return}
 const text=section('Properties',true);
 if(json)prop(text,'Name','name',n.id);
 if(advanced&&!n.readOnly){
  btn(header,'Reset properties',()=>{
   const reset=json?{x:0,y:0,w:96,h:24,from:'top_left',to:'top_left',alpha:1,visible:true,enabled:true}:SBForms.control(n.type,n.id,doc.locale);
   if(!json){delete reset.text;delete reset.action;delete reset.message;delete reset.texture;delete reset.pack;delete reset.buttons;delete reset.options}
   const body=popup('Reset properties');
   el(body,'pre',JSON.stringify(reset,null,2));btn(body,'Apply',()=>{update(n.id,reset);dismiss()},'red');
  },'flat');
 }
 if((json&&n.type==='label')||(!json&&(isInput(n)||['label','button','header'].includes(n.type))))prop(text,'Text','text');
 if(n.type==='image'||(!json&&n.type==='button'&&(doc.form==='ActionFormData'||doc.kind==='ddui'&&api>=3)&&advanced)){
  prop(text,'Texture','texture');
  if(!json&&doc.form!=='ActionFormData')prop(text,'Pack UUID','pack');
  const tools=el(text,'div','','row wrap');
  btn(tools,'Textures',()=>panel('Textures'),'','image');
  if(json)btn(tools,'Crop',async()=>{
   const url=await SBUIProject.texture(ctx,n.texture);if(!url)throw Error('Image unavailable');
   const body=popup('Crop',true);
   const editor=SBCanvas.textureEditor(body,url,n,patch=>{update(n.id,patch);dismiss()},t);
   body.closest('.shade').cleanup=()=>editor.destroy();
  });
 }
 if(json){
  if(n.type==='image'){
   for(const key of ['keep_ratio','bilinear'])field(text,key,key,n.extra?.[key]??false,v=>set('extra',{...n.extra,[key]:v}),'checkbox');
  }
  if(['panel','stack_panel'].includes(n.type))field(text,'Clip children','clips_children',!!n.extra?.clips_children,v=>set('extra',{...n.extra,clips_children:v}),'checkbox');
  if(n.type==='stack_panel')pick(text,'Direction','orientation',['vertical','horizontal'],n.orientation||'vertical',v=>set('orientation',v));
  if(n.type==='label'||n.type==='image')field(text,'Color','color',hex(n.color),v=>set('color',v),'color');
  num(text,'Opacity','alpha',1,{min:0,max:1,step:.05});num(text,'Layer','layer',0,{step:1});
  bool(text,'Visible','visible',true);bool(text,'Enabled','enabled',true);
  const layout=section('Layout',true);
  pick(layout,'Parent','parent',[empty,...refs(doc.items.filter(x=>x!==n&&M.mutable(x)&&M.canContain(x)))],n.parent||'',v=>change(d=>M.move(d,[n.id],v||null,null,id=>canvas.rect(id))));
  const pair=el(layout,'div','','pair');
  for(const [k,key] of [['x','X'],['y','Y'],['w','W'],['h','H']])field(pair,key,k,n[k]??0,v=>set(k,numeric(v)));
  const anchors=el(layout,'div','','pair');
  let keep=true;
  for(const k of ['from','to']){
   const side=el(anchors,'div');el(side,'small',t(k==='from'?'Container':'Control'));
   const matrix=el(side,'div','','anchors');
   for(const a of SBJsonUI.anchors){
    const b=btn(matrix,a,()=>change(d=>{
     const it=d.items.find(i=>i.id===n.id);
     if(keep)canvas.reanchor(it,k==='from'?a:n.from,k==='to'?a:n.to);else it[k]=a;
    }),a===n[k]?'on':'',null,true);
    b.setAttribute('aria-pressed',String(a===n[k]));
   }
  }
  field(layout,'Keep position','keep',true,v=>keep=v,'checkbox');
  const options=el(layout,'div','','row wrap');
  for(const relative of [false,true])btn(options,relative?'Relative':'Fixed',()=>{
   const r=canvas.rect(n.id),parent=n.parent?canvas.rect(n.parent):dimensions();
   const val=(x,y)=>relative?Math.round(x*10000/y)/100+'%':Math.round(x);
   if(!r||!parent||!(parent.w||parent.width)||!(parent.h||parent.height))throw Error('Check the file');
   update(n.id,{w:val(r.w,parent.w||parent.width),h:val(r.h,parent.h||parent.height)});
  });
  if(['panel','stack_panel'].includes(n.type))btn(options,'Fit content',()=>update(n.id,{w:'100%c',h:'100%c'}));
  hint(layout,'Anchors follow their parent when the screen changes.');
  const data=section('Bindings');
  (Array.isArray(n.bindings)?n.bindings:[]).forEach((b,j)=>{
   const r=el(data,'div','','row');el(r,'code',(b.binding_name||b.source_property_name||'?')+' → '+(b.binding_name_override||b.target_property_name||''));
   btn(r,'Remove',()=>set('bindings',n.bindings.filter((_,i)=>i!==j)),'tool','close',true);
  });
  const optionsForType=SBJsonUI.bindingOptions(n.type);
  const source=select(row(data,'Source'),'Source',optionsForType.map(([k,d,key])=>[k,t(key)+(advanced?' → '+d:'')]),optionsForType[0][0],()=>{});
  btn(data,'Add binding',()=>update(n.id,SBJsonUI.bind(n,source.value)));
  if(advanced)edit(data,'Bindings',n.bindings||[],v=>set('bindings',v));
  animation();
  if(advanced){
   const advancedBox=section('Advanced');
   prop(advancedBox,'Inheritance','ref');
   edit(advancedBox,'Properties',n.extra||{},v=>set('extra',v));
  }
 }else formFields();
 function animation(){
  const b=section('Animation'),a=n.animation;
  pick(b,'Animation','animation',[empty,'alpha','offset','size',...(n.type==='image'?['flip_book']:[])],a?.type||'',v=>{
   if(!v)return set('animation',undefined);
   if(v==='flip_book')return set('animation',{type:v,initialUV:n.uv||[0,0],frameCount:2,frameStep:Math.max(1,Math.round(n.uvSize?.[1]||Number(n.h)||16)),fps:8,reversible:false});
   const r=canvas.rect(n.id)||{w:32,h:32},x=Number(n.x)||0,y=Number(n.y)||0;
   const [from,to]=v==='alpha'?[0,1]:v==='size'?[[1,1],[r.w,r.h]]:[[x,y+16],[x,y]];
   set('animation',{type:v,from,to,duration:0.5,easing:'out_quad',repeat:1,delay:0});
  });
  if(!a)return;
  const patch=o=>set('animation',{...a,...o});
  if(a.type==='flip_book'){
   for(const k of ['frameCount','frameStep','fps'])field(b,k,k,a[k],v=>patch({[k]:v}),'number',{min:1,max:k==='fps'?240:4096});
   field(b,'Reverse','reversible',a.reversible,v=>patch({reversible:v}),'checkbox');
   btn(b,'Timeline',()=>action('Timeline'));return;
  }
  for(const k of ['delay','repeat'])field(b,k,k,a[k]??(k==='delay'?0:1),v=>patch({[k]:v}),'number',{min:0,step:k==='repeat'?1:.1});
  const frames=a.frames||[a];
  frames.forEach((frame,j)=>{
   const area=el(b,'div','','block');el(area,'small',t('Step')+' '+(j+1));
   const apply=o=>a.frames?patch({frames:frames.map((f,i)=>i===j?{...f,...o}:f)}):patch(o);
   for(const k of ['from','to']){
    const parts=frame[k];if(Array.isArray(parts)){
     const pair=el(area,'div','','pair');
     parts.forEach((v,i)=>field(pair,k+(i?' Y':' X'),k,v,val=>apply({[k]:parts.map((x,l)=>i===l?val:x)}),'number'));
    }else field(area,k,k,parts,v=>apply({[k]:v}),'number',{step:.1,min:0,max:1});
   }
   field(area,'Duration','duration',frame.duration,v=>apply({duration:v}),'number',{min:.01,step:.1});
   pick(area,'Easing','easing',['linear','in_quad','out_quad','in_out_cubic'],frame.easing,v=>apply({easing:v}));
   if(frames.length>1)btn(area,'Remove',()=>patch({frames:frames.filter((_,i)=>i!==j)}));
  });
  const {to,from,duration,easing}=frames.at(-1);
  btn(b,'Add step',()=>patch({frames:[...frames.map(({from,to,duration,easing})=>({from,to,duration,easing})),{from:to,to:from,duration,easing}]}));
  btn(b,'Timeline',()=>action('Timeline'));
 }
 function formFields(){
  if(custom&&advanced&&['button','header','label'].includes(n.type))prop(text,'Translation key','translate');
  const inputControl=isInput(n),button=n.type==='button';
  if(n.type==='slider')for(const k of ['min','max','step'])num(text,k,k);
  if(n.type==='dropdown'){
   n.options.forEach((s,j)=>{
    const r=el(text,'div','','row');
    input(r,s,v=>set('options',n.options.map((k,i)=>i===j?v:k)),'text','Option');
    if(n.options.length>1)btn(r,'Remove',()=>update(n.id,{options:n.options.filter((_,i)=>i!==j),value:n.value>=j?Math.max(0,n.value-1):n.value}),'tool','close',true);
   });
   btn(text,'Add option',()=>set('options',[...n.options,t('Option')+' '+(n.options.length+1)]));
   pick(text,'Default','value',n.options.map((s,i)=>[i,s]),n.value,v=>set('value',+v));
  }else if(inputControl)prop(text,'Default','value',n.value,type(n.value));
  if(inputControl)bool(text,'Remember per player','persist');
  if(custom&&n.type!=='closeButton'){
   bool(text,'Visible','visible',true);
   if(inputControl||button)bool(text,'Enabled','enabled',true);
  }
  if(button&&doc.kind==='ddui'||doc.form==='ModalFormData'&&inputControl||custom&&(n.type==='image'||api>=3&&(inputControl||['label','header'].includes(n.type))))prop(text,'Tooltip','tooltip');
  if(inputControl||button||n.type==='image'||n.type==='multiButtonRow'){
   const events=section('Events',true);
   if(n.buttons){
    n.buttons.forEach((a,j)=>{
     const box=el(events,'div','','block');
     const patch=o=>set('buttons',n.buttons.map((i,k)=>k===j?{...a,...o}:i));
     field(box,'Text','text',a.text,v=>patch({text:v}));
     eventFields(box,a,patch);
     if(n.buttons.length>1)btn(box,'Remove',()=>set('buttons',n.buttons.filter((_,i)=>i!==j)));
    });
    if(n.buttons.length<3)btn(events,'Add button',()=>set('buttons',[...n.buttons,{text:t('Button'),action:'message',message:t('Welcome')}]));
   }else{
    eventFields(events,n,o=>update(n.id,o));
    btn(events,n.action?'Nodes':'Add event',()=>action('Nodes'));
   }
  }
  if(!custom||n.type==='closeButton')return;
  const data=section('Bindings',!!n.bind);
  const b=n.bind||{},inputs=doc.items.filter(i=>i!==n&&isInput(i));
  const sources=[['$score',t('Scoreboard')],...refs(inputs)];
  const sample=id=>id==='$score'?0:inputs.find(i=>i.id===id)?.value;
  const bind=o=>set('bind',{...b,...o});
  const properties=[...(['label','header','button'].includes(n.type)?['text']:[]),'visible',...(inputControl||button?['enabled']:[])];
  pick(data,'Property','property',[empty,...properties],b.property||'',v=>set('bind',v?{source:'$score',property:v,op:v==='text'?'value':'gt',value:0}:undefined));
  if(b.property){
   pick(data,'Source','source',sources,b.source,v=>bind({source:v,value:sample(v)}));
   pick(data,'Operator','op',SBForms.operators,b.op||'value',v=>bind({op:v}));
   if(!['value','not'].includes(b.op||'value')){
    pick(data,'Compare with','other',[[ '',t('Constant')],...sources],b.other||'',v=>bind({other:v}));
    if(!b.other)field(data,'Value','value',b.value,v=>bind({value:v}),type(sample(b.source)));
   }
   if([b.source,b.other].includes('$score'))prop(data,'Objective','objective','coins');
   if(b.property==='text')for(const key of ['prefix','suffix'])field(data,key,key,b[key],v=>bind({[key]:v}));
  }
 }
 function eventFields(box,a,patch){
  const allowed=SBForms.actions.filter(k=>(custom||!['set','show','hide','enable','disable','text'].includes(k))&&(!isInput(n)||!['buy','give','score','function','open'].includes(k)));
  pick(box,'Action','action',[empty,...allowed],a.action||'',v=>{
   const o={action:v};
   for(const [key,init] of Object.entries({amount:1,price:5,objective:'coins',item:'minecraft:apple',message:t('Welcome')})){
    if(a[key]==null&&(['buy','give','score'].includes(v)||key==='message'&&['message','bar'].includes(v)))o[key]=init;
   }
   patch(o);
  });
  const edit=(label,k,base='')=>field(box,label,k,a[k]??base,v=>patch({[k]:v}),type(base));
  if(['message','bar','buy'].includes(a.action))edit('Message','message');
  if(['buy','score'].includes(a.action))edit('Objective','objective','coins');
  if(['buy','give'].includes(a.action))edit('Item','item','minecraft:apple');
  if(['buy','give','score'].includes(a.action))edit('Amount','amount',1);
  if(a.action==='buy'){edit('Price','price',5);edit('Not enough','failure')}
  if(['sound','function'].includes(a.action))edit('Value','actionValue');
  if(a.action==='open')edit('Interface ID','target');
  if(['set','show','hide','enable','disable','text'].includes(a.action)){
   const targets=doc.items.filter(i=>i.type!=='closeButton'&&(a.action==='set'?isInput(i):a.action==='text'?['button','header','label'].includes(i.type):['enable','disable'].includes(a.action)?isInput(i)||i.type==='button':true));
   const val=id=>a.action==='text'?'':targets.find(i=>i.id===id)?.value;
   pick(box,'Target','target',[empty,...refs(targets)],a.target||'',v=>patch({target:v,actionValue:val(v)}));
   if(a.action==='set'||a.action==='text')edit('Value','actionValue',val(a.target));
  }
 }
};
})();
