// Superior Bridge · IMe and Hirxs · GPL-3.0
// Keep the gesture engine of the existing event editor. A separate edge
// policy represents many transitions from one port, including return paths.
import {t,el,btn,label,title,copy} from './entity-ai-ui-tools.js';
import {limits} from './entity-ai-model.js';

const W=208,H=116;
const pos=(g,id,i)=>g.layout?.nodes?.[id]||{x:40+310*(i%3),y:40+210*Math.floor(i/3)};
export function location(g,s){
 g.layout??={};g.layout.nodes??={};
 return g.layout.nodes[s.id]??={...pos(g,s.id,g.states.indexOf(s)),group:'',comment:''};
}
function fresh(array,prefix){
 const ids=new Set(array.map(v=>v.id));
 let n=1;
 while(ids.has(prefix+n))n++;
 return prefix+n;
}
export function link(g,from,to,trigger='wait'){
 const id=fresh(g.transitions,'rule');
 g.transitions.push({id,from,to,trigger,priority:10,wait:trigger==='wait'?1:0,weight:1,cooldown:0,conditions:[],match:'all'});
 return id;
}
function arrange(g){
 const cols=Math.max(2,Math.ceil(Math.sqrt(g.states.length*1.35)));
 const seen=new Set(),order=[],queue=[g.initial];
 const next=new Map();
 for(const {from,to} of g.transitions){
  if(!next.has(from))next.set(from,[]);
  next.get(from).push(to);
 }
 for(const id of [g.initial,...g.states.map(s=>s.id)]){
  if(seen.has(id))continue;
  queue.push(id);
  while(queue.length){
   const cur=queue.shift();if(seen.has(cur))continue;
   seen.add(cur);order.push(cur);queue.push(...(next.get(cur)||[]));
  }
 }
 for(const item of g.states){
  const n=order.indexOf(item.id);
  Object.assign(location(g,item),{x:40+310*(n%cols),y:40+210*Math.floor(n/cols)});
 }
}
function coordinates(g,source){
 const first=source?pos(g,source.id,g.states.indexOf(source)):{x:40,y:-170};
 const x=first.x;
 let y=first.y+210;
 while(g.states.some((s,i)=>Math.abs(pos(g,s.id,i).x-x)<W+26&&Math.abs(pos(g,s.id,i).y-y)<H+45))y+=210;
 return {x,y,group:'',comment:''};
}
function add(ui,from){
 const {g,s}=ui;
 if(g.states.length>=limits.states||from&&g.transitions.length>=limits.transitions)return ui.limit();
 const id=fresh(g.states,'state');
 ui.mutate(()=>{
  const target={id,name:t('New state','Nuevo estado')+' '+(g.states.length+1),enter:[],active:[],exit:[],final:false};
  Object.assign(location(g,target),coordinates(g,g.states.find(n=>n.id===from)));
  g.states.push(target);
  s.edge=from?link(g,from,id):'';
  s.selected=[id];s.focus=id;
 });
}
export function duplicate(ui){
 const {g,s}=ui;
 const originals=g.states.filter(n=>s.selected.includes(n.id));
 const out=g.transitions.filter(r=>s.selected.includes(r.from));
 if(!originals.length)return;
 if(out.length+g.transitions.length>limits.transitions||originals.length+g.states.length>limits.states)return ui.limit();
 ui.mutate(()=>{
  const ids=new Map();
  for(const orig of originals){
   const node=copy(orig);node.id=fresh(g.states,'state');
   node.name=(node.name||node.id).slice(0,42)+' · 2';
   ids.set(orig.id,node.id);
   const prev=location(g,orig);
   const point=coordinates(g,orig);
   g.states.push(node);
   Object.assign(location(g,node),point,{comment:prev.comment,group:prev.group});
  }
  for(const rule of out){
   const r=copy(rule);
   r.id=fresh(g.transitions,'rule');r.from=ids.get(r.from);r.to=ids.get(r.to)||r.to;
   for(const c of r.conditions)if(c.type==='state'&&ids.has(c.value))c.value=ids.get(c.value);
   g.transitions.push(r);
  }
  s.selected=[...ids.values()];s.edge='';s.focus=s.selected[0];
 });
}
export function remove(ui){
 const {g,s}=ui;
 if(s.edge){
  if(!confirm(t('Remove this transition?','¿Quitar esta transición?')))return;
  ui.mutate(()=>{g.transitions=g.transitions.filter(r=>r.id!==s.edge);s.edge=''});return;
 }
 if(!s.selected.length||g.states.length<=s.selected.length)return;
 if(!confirm(t('Delete the selected states and their connections?','¿Eliminar los estados seleccionados y sus conexiones?')))return;
 ui.mutate(()=>{
  g.states=g.states.filter(n=>!s.selected.includes(n.id));
  g.transitions=g.transitions.filter(r=>!s.selected.includes(r.from)&&!s.selected.includes(r.to));
  for(const id of s.selected)if(g.layout?.nodes)delete g.layout.nodes[id];
  if(s.selected.includes(g.initial))g.initial=g.states[0].id;
  s.selected=[g.initial];
 });
}
function toolbar(ui,p){
 const {g,s}=ui;
 if(g.mode==='script')btn(p,t('+ State','+ Estado'),()=>add(ui),'add-state','primary');
 const multi=btn(p,t('Multi-select','Varios'),()=>{s.multi=!s.multi;multi.setAttribute('aria-pressed',s.multi)},'multi');
 multi.setAttribute('aria-pressed',!!s.multi);
 const controls=[];
 const many=(title,click,key)=>controls.push(btn(p,title,click,key));
 if(g.mode==='script')btn(p,t('Duplicate','Duplicar'),()=>duplicate(ui),'duplicate');
 many(t('Group','Agrupar'),()=>{
  const name=prompt(t('Group name. Leave blank to ungroup.','Nombre del grupo. Déjalo vacío para desagrupar.'),'');
  if(name!=null)ui.mutate(()=>{for(const n of g.states)if(s.selected.includes(n.id))location(g,n).group=name.trim().slice(0,42)});
 },'group');
 many(t('Align','Alinear'),()=>ui.mutate(()=>{
  const items=g.states.filter(n=>s.selected.includes(n.id)).map(n=>location(g,n));
  const x=Math.min(...items.map(n=>n.x)),y=Math.min(...items.map(n=>n.y));
  items.sort((a,b)=>a.x-b.x||a.y-b.y).forEach((n,i)=>Object.assign(n,{x:x+310*i,y}));
 }),'align');
 btn(p,t('Arrange','Ordenar'),()=>ui.mutate(()=>{arrange(g);s.fit=true}),'arrange');
 if(g.mode==='script')btn(p,t('Connect by list','Conectar en lista'),()=>{
  const n=g.states.find(v=>v.id===s.selected[0]);
  if(!n)return;
  const target=g.states.find(v=>v!==n);
  if(!target)return add(ui,n.id);
  if(g.transitions.length>=limits.transitions)return ui.limit();
  ui.mutate(()=>{s.edge=link(g,n.id,target.id)});
 },'link');
 btn(p,t('Save view','Guardar vista'),()=>{
  const v=s.nodesCamera;if(!v?.scale)return;
  ui.ctx.remember('ai:camera');
  Object.assign(g.layout,v.mode==='fit'?{x:0,y:0,zoom:1}:{x:v.x,y:v.y,zoom:v.scale});
  ui.ctx.status(t('Canvas view saved in this draft.','Vista del lienzo guardada en el borrador.'));
 },'save-view');
 return ()=>{for(const b of controls)b.disabled=s.selected.length<2};
}
function routes(ui,scene,wires,nodes,vector){
 const {g}=ui;
 const grouped=new Map(),lines=[];
 for(const row of g.transitions){
  const a=nodes.get(row.from),b=nodes.get(row.to);if(!a||!b)continue;
  const key=[a.id,b.id].sort().join('|');
  if(!grouped.has(key))grouped.set(key,[]);
  const path=vector(wires,'path',{class:'ai-line','data-ai-wire':row.id});
  const badge=btn(scene,'',null,'','ai-edge');
  const direction=el(badge,'span','','ai-arrow');
  el(badge,'span',label(row.trigger));
  badge.dataset.action='edge';badge.dataset.port=row.id;badge.dataset.aiEdge=row.id;
  badge.title=title(g,row.from)+' → '+title(g,row.to)+' · '+label(row.trigger)+' · '+t('Priority','Prioridad')+' '+row.priority;
  badge.setAttribute('aria-label',badge.title);
  const item={row,path,badge,direction,a,b,list:grouped.get(key)};
  item.list.push(item);lines.push(item);
  a.box.querySelector('.fc-output')?.classList.add('fc-used');
  b.box.querySelector('.fc-input')?.classList.add('fc-used');
 }
 // Opposite links receive separate parallel lanes. Keep labels in the gap
 // between cards and redirect long links around intervening cards.
 function paint({path,badge,direction,a,b,list},i){
  const dx=b.x-a.x,dy=b.y-a.y,side=Math.abs(dx)>Math.abs(dy),sign=side?Math.sign(dx):Math.sign(dy);
  direction.textContent=a===b?'↻':!side?(dy<0?'↑':'↓'):Math.abs(dy)<75?(dx<0?'←':'→'):dx<0?(dy<0?'↖':'↙'):(dy<0?'↗':'↘');
  const offset=list.indexOf(lines[i])-(list.length-1)/2;
  const long=side?Math.abs(dx)>470:Math.abs(dy)>330;
  let x=a.x+W/2,y=a.y+H/2,u=b.x+W/2,v=b.y+H/2;
  const bend=side?Math.min(78,Math.abs(dx)/4):Math.min(68,Math.abs(dy)/4);
  if(side){x+=sign*W/2;u-=sign*W/2;y+=offset*18;v+=offset*18}
  else{y+=sign*H/2;v-=sign*H/2;x+=offset*31;u+=offset*31}
  let cx=(x+u)/2+(side?0:offset*97),cy=(y+v)/2+(side?offset*20:0);
  if(long)side?cy-=95:cx+=148;
  if(a===b){x=a.x+W;y=a.y+30;u=x;v=a.y+H-30;cx=x+72;cy=a.y+H/2+offset*36}
  const ox=side?sign*bend:0,oy=side?0:sign*bend;
  const step=a===b?-1:sign;
  const arrow=side||a===b?'m'+(-8*step)+' -5l'+(8*step)+' 5 '+(-8*step)+' 5':'m-5 '+(-8*step)+'l5 '+(8*step)+' 5 '+(-8*step);
  path.setAttribute('d','M'+x+' '+y+' Q'+(x+ox)+' '+(y+oy)+' '+cx+' '+cy+' Q'+(u-ox)+' '+(v-oy)+' '+u+' '+v+arrow);
  badge.style.transform='translate('+(cx-44)+'px,'+(cy-16)+'px)';
 }
 lines.forEach(paint);
 return {redraw(n){lines.forEach((l,i)=>{if(l.a===n||l.b===n)paint(l,i)})},lines};
}
export function board(ui,parent,test=false){
 const {g,s}=ui;
 const root=el(parent,'div','','ai-canvas');
 const updateToolbar=test?null:toolbar(ui,el(root,'div','','ai-toolbar'));
 const holder=el(root,'div','','ai-board');
 let edges,parts;
 const locked=test||g.mode==='native';
 const graph={nodes:g.states.map((n,i)=>({...pos(g,n.id,i),id:n.id,type:'state',data:n,index:i}))};
 const choose=(id,multi=false)=>{
  if(test){ui.open(id);return}
  if((multi||s.multi)&&s.selected.length){
   if(!s.selected.includes(id))s.selected=[...s.selected,id];
   else if(s.selected.length>1)s.selected=s.selected.filter(k=>k!==id);
  }else s.selected=[id];
  s.edge='';ui.inspect();highlight();
  if(!multi&&!s.multi&&view.scale<.54)canvas.focus(id);
 };
 function edge(id){
  const r=g.transitions.find(v=>v.id===id);if(!r)return;
  if(test){ui.open(r.from,id);return}
  s.edge=id;s.selected=[r.from];ui.inspect();highlight();
 }
 function highlight(active='',picked='',target=''){
  if(!parts)return;
  updateToolbar?.();
  for(const [id,n] of parts){
   const selected=test?active===id:s.selected.includes(id);
   n.box.classList.toggle('ai-selected',selected);
   n.box.querySelector('.fc-edit').setAttribute('aria-pressed',String(selected));
   if(test){
    const tag=n.box.querySelector('.ai-acquired');
    tag.hidden=!selected||!target;
    tag.textContent=selected&&target?'● '+target:'';
   }
   n.box.querySelector('.fc-number').textContent=selected?(test?'▶':'✓'):id===g.initial?'⚑':String(n.model.index+1);
  }
  if(test&&parts.has(active)){
   const r=parts.get(active).box.getBoundingClientRect(),v=holder.querySelector('.fc-stage').getBoundingClientRect();
   if(r.left<v.left-2||r.top<v.top-2||r.right>v.right+2||r.bottom>v.bottom+2)canvas.focus(active);
  }
  for(const {row,badge,path} of edges.lines){
   const on=(test?picked:s.edge)===row.id;
   badge.classList.toggle('ai-picked',on);
   path.classList.toggle('ai-picked',on);
   badge.setAttribute('aria-pressed',String(on));
  }
 }
 const key=test?'testCamera':'nodesCamera';
 const {x=0,y=0,zoom=1}=g.layout;
 const view=s[key]??=!test&&(x||y||zoom!==1)?{mode:'free',scale:zoom,x,y}:{mode:'fit',scale:1,x:0,y:0};
 if(s.fit&&!test){view.mode='fit';s.fit=false}
 const canvas=MobileFlowCanvas.mount({
  parent:holder,view,flow:graph,ports:()=>locked?[]:['next'],
  describe:n=>({title:label(n.data.name)||n.id,detail:[n.id===g.initial?t('Initial','Inicial'):'',n.group,n.data.active.map(a=>label(a.type)).join(' + ')||n.data.enter.map(a=>label(a.type)).join(' + ')||n.comment].filter(Boolean).join(' · '),
   color:n.id===g.initial?'var(--success)':'var(--active)'}),
  edit:choose,add:id=>add(ui,id),notify:v=>ui.ctx.status(v),
  connect:(from,port,to)=>{
   if(!to||locked)return;
   if(g.transitions.length>=limits.transitions)return ui.limit();
   ui.mutate(()=>{s.edge=link(g,from,to);s.selected=[from]});
  },
  move:(id,x,y)=>{
   const src=graph.nodes.find(n=>n.id===id);
   const group=src.group,dx=x-src.x,dy=y-src.y;
   const ids=s.selected.includes(id)?s.selected:[id];
   ui.mutate(()=>{
    for(const n of g.states){
     const p=location(g,n);
     if(ids.includes(n.id)||group&&group===p.group){p.x+=dx;p.y+=dy}
    }
   },false,true);
   return false;
  },
  policy:{
   readOnly:locked,locked:test,selectOverview:true,edge,
   number:n=>String(n.index+1),
   canLink:(from,_,to)=>!locked&&from!==to,
   reachable(){
    const ids=new Set([g.initial]);
    for(const id of ids)for(const r of g.transitions)if(r.from===id)ids.add(r.to);
    return ids;
   },
   render({scene,wires,nodes,vector}){
    parts=nodes;
    for(const [id,n] of nodes){
     n.box.dataset.aiState=id;
     if(test)el(n.box,'span','','ai-acquired').hidden=true;
     n.box.querySelector('.fc-edit').title=[n.title,n.model.comment].filter(Boolean).join(' · ');
    }
    edges=routes(ui,scene,wires,nodes,vector);highlight();
   },
   redraw:n=>edges?.redraw(n)
  }
 });
 if(!test){
  if(s.focus){canvas.focus(s.focus);s.focus=''}
  root.addEventListener('keydown',e=>{
   if(e.target.matches('input,select,textarea')||locked)return;
   if(e.key==='Delete'){e.preventDefault();remove(ui)}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){e.preventDefault();duplicate(ui)}
  });
 }
 return {highlight,canvas,destroy:()=>canvas.destroy()};
}
