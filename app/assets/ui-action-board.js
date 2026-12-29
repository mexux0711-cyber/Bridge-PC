// Superior Bridge · IMe and hirxs · GPL-3.0
// Keep the visual graph and the callback on a single source of truth.
// Transaction edges are fixed: a delivery cannot bypass its balance check.
(() => {
'use strict';
const titles={score:'Score',function:'Function',set:'Set value',open:'Open interface',close:'Close',
 show:'Show',hide:'Hide',enable:'Enable',disable:'Disable',text:'Text'};
const inputs=['textField','dropdown','toggle','slider'];
const comparisons={eq:'=',ne:'≠',gte:'≥',lte:'≤',gt:'>',lt:'<'};
function mount({parent,doc,item,change,edit,notice,t,el,btn,popup,dismiss,input,select}){
 const empty=message=>{
  const node=el(parent,'p',t(message),'hint');
  return {destroy:()=>node.remove()};
 };
 if(doc.kind==='json'||doc._import)
  return empty('Select a button or input first.');
 const wrap=el(parent,'div','','ui-action-graph');
 Object.assign(wrap.style,{display:'flex',flexDirection:'column',width:'100%',height:'100%',minHeight:'180px'});
 const tools=el(wrap,'div','','row');
 tools.style.overflowX='auto';
 const interactive=item&&['button','image',...inputs].includes(item.type);
 const caption=el(tools,'strong',interactive?item.text||item.id:doc.title);
 Object.assign(caption.style,{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',minWidth:'45px'});
 el(tools,'div','','grow');
 function group(p,key){
  const row=el(p,'label','','field');
  el(row,'span',t(key));
  return row;
 }
 function events(){
  const p=popup('Form events');
  const values={};
  for(const [key,title] of [['onOpen','On open'],['onClose','On close']]){
   const event=values[key]={...doc[key]};
   const target=el(p,'section');
   function render(){
    target.replaceChildren();
    const available=[['',t('None')],['message',t('Send message')],['bar',t('Action bar')],['sound',t('Play sound')]];
    select(group(target,title),title,available,event.action||'',action=>{event.action=action;render()});
    if(!event.action)return;
    const sound=event.action==='sound',field=sound?'actionValue':'message',label=sound?'Sound':'Message';
    event[field]??=sound?'random.orb':doc.title;
    input(group(target,label),event[field],v=>event[field]=v,'text',label);
   }
   render();
  }
  btn(p,'Save',()=>{
   dismiss();
   change(d=>{
    for(const [key,e] of Object.entries(values)){
     if(!e.action)delete d[key];
     else d[key]=e.action==='sound'?{action:'sound',actionValue:e.actionValue}:{action:e.action,message:e.message};
    }
   });
  },'red');
 }
 function conditions(){
  const p=popup('Condition');
  const c={source:'$score',objective:'coins',op:'gte',value:1,failure:'',...item.condition};
  const list=doc.items.filter(i=>inputs.includes(i.type));
  const options=[['$score',t('Score')],...list.map(n=>[n.id,(n.text||n.id)+' · '+n.id])];
  select(group(p,'Source'),'Source',options,c.source,v=>{
   c.source=v;c.op=v==='$score'?'gte':'eq';c.value=list.find(i=>i.id===v)?.value??1;render();
  });
  const body=el(p,'div');
  function render(){
   body.replaceChildren();
   const source=list.find(i=>i.id===c.source);
   if(c.source==='$score')input(group(body,'Objective'),c.objective,v=>c.objective=v,'text','Objective',{maxLength:16});
   const items=Object.entries(comparisons).filter(([key])=>!source||source.type==='slider'||['eq','ne'].includes(key));
   select(group(body,'Comparison'),'Comparison',items,c.op,v=>c.op=v);
   const row=group(body,'Value');
   if(source?.type==='dropdown'){
    select(row,'Value',(source.options||[]).map((v,j)=>[String(j),v]),c.value,v=>c.value=Number(v));
   }else{
    const type=source?.type==='toggle'?'checkbox':source?.type==='textField'?'text':'number';
    input(row,c.value,v=>c.value=v,type,'Value');
   }
  }
  render();
  input(group(p,'Condition failed'),c.failure,v=>c.failure=v,'text','Condition failed',{maxLength:512});
  const actions=el(p,'div','','row');
  function apply(value){
   dismiss();
   change(next=>{
    const control=next.items.find(i=>i.id===item.id);
    if(!control)return;
    if(value)control.condition=value;else delete control.condition;
    delete control.nodePositions;
   });
  }
  btn(actions,'Save',()=>apply(c),'red');
  if(item.condition)btn(actions,'Remove',()=>apply(null),'line');
 }
 if(doc.kind==='ddui')btn(tools,'Form events',events,'line');
 if(!interactive){
  el(wrap,'p',t('Select a button or input first.'),'hint');
  return {destroy:()=>wrap.remove()};
 }
 if(item.action)btn(tools,'Condition',conditions,item.condition?'on':'line');
 btn(tools,item.action?'Edit action':'Add event',()=>edit('action'),'line');
 const flow=SBForms.flow(item);
 const board=el(wrap,'div');
 Object.assign(board.style,{flex:'1 1 0%',minHeight:'130px'});
 // A dock is wider than the main flow editor. Keep the normal path in a
 // horizontal row and place each failure below its own comparison.
 if(board.clientWidth>board.clientHeight*1.2||board.clientHeight<240){
  let step=flow.nodes[0],x=0;
  while(step){
   step.x=x;step.y=0;
   const otherwise=flow.nodes.find(n=>n.id===step.otherwise);
   if(otherwise){otherwise.x=x;otherwise.y=154}
   step=flow.nodes.find(n=>n.id===step.next);x+=260;
  }
 }
 for(const node of flow.nodes){
  const p=item.nodePositions?.[node.id];
  if(Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&Math.max(Math.abs(p.x),Math.abs(p.y))<=16384){
   node.x=p.x;node.y=p.y;
  }
 }
 function describe(n){
  if(n.type==='event'){
   const trigger={textField:'On text changed',dropdown:'On selection changed',toggle:'On toggle',slider:'On value changed'};
   const label=doc.form==='ModalFormData'?'On submit':trigger[item.type]||'On click';
   return {title:t(label),detail:item.text||item.id,color:'var(--flow-event)'};
  }
  if(n.gate&&n.type==='compare'){
   const source=doc.items.find(i=>i.id===n.key)?.text||n.key;
   return {title:t('Condition'),detail:source+' '+comparisons[n.op]+' '+n.amount,color:'var(--flow-test)'};
  }
  if(titles[n.type]){
   const detail=n.type==='score'?(item.objective||'coins')+' += '+item.amount:
    [n.target,n.value].filter(v=>v!==undefined&&v!=='').join(' · ');
   return {title:t(titles[n.type]),detail,color:'var(--flow-action)'};
  }
  const desc=FlowModel.describe(flow,n);
  if(n.type==='sound')desc.detail=desc.detail||item.actionValue||'';
  return desc;
 }
 function property(id){
  const node=flow.nodes.find(n=>n.id===id);
  if(node.field)return node.field;
  switch(node?.type){
   case 'message':case 'bar':return 'message';
   case 'compare':case 'change':return 'price';
   case 'give':return 'item';
   case 'score':return 'amount';
   case 'sound':case 'function':case 'text':case 'set':return 'actionValue';
   case 'open':case 'hide':case 'show':case 'enable':case 'disable':return 'target';
   default:return 'action';
  }
 }
 const view=MobileFlowCanvas.mount({parent:board,flow,describe,
  ports:n=>FlowModel.ports(n).filter(k=>!!n[k]),
  notify:notice,edit:id=>flow.nodes.find(n=>n.id===id)?.gate?conditions():edit(property(id)),connect:()=>false,add:()=>false,
  move(id,x,y){
   if(!Number.isFinite(x)||!Number.isFinite(y)||Math.max(Math.abs(x),Math.abs(y))>16384)return false;
   change(next=>{
    const control=next.items.find(c=>c.id===item.id);
    if(control)control.nodePositions={...control.nodePositions,[id]:{x:Math.round(x),y:Math.round(y)}};
   });
  }
 });
 // Ports still indicate outgoing branches. Only real editable steps are focusable.
 for(const socket of board.querySelectorAll('.fc-socket,.fc-add')){
  socket.disabled=true;
  socket.removeAttribute('data-action');
  socket.style.pointerEvents='none';
  socket.removeAttribute('title');
 }
 view.fit();
 const fitFrame=requestAnimationFrame(()=>view.fit());
 return {destroy(){cancelAnimationFrame(fitFrame);view.destroy();wrap.remove()}};
}
globalThis.SBActionBoard=Object.freeze({mount});
})();
