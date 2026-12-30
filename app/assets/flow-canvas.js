// Bridge Mobile · IMe · GPL-3.0. Gesture state is separate from the saved graph.
(() => {
 'use strict';
const tr=globalThis.BridgeLocale?.text||(s=>s);
 const W=208, H=116, MAX_ZOOM=2.5, MIN_ZOOM=0.01, OVERVIEW=.56;
 const svgNS='http://www.w3.org/2000/svg';
 const paths={
  plus:'M12 5v14M5 12h14',minus:'M5 12h14',cancel:'M6 6l12 12M18 6 6 18',
  fit:'M9 3H3v6m12-6h6v6m0 6v6h-6m-6 0H3v-6M8 8h8v8H8Z',
  find:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6',
  loose:'M12 3 2 21h20L12 3ZM12 10v4m0 3v.1',
  event:'M14 2 4 14h7l-1 8 10-12h-7z',
  condition:'M12 2 2 12l10 10 10-10zM12 8v4m0 3v.1',
  repeat:'M5 11V7h14m-4-4 4 4-4 4m4 2v4H5m4-4-4 4 4 4',
  message:'M3 4h18v13H9l-6 4zM7 9h10M7 13h7',
  bar:'M2 7h20v10H2zM6 12h12',
  xp:'M12 2l2.9 6.4 7.1 1-5.1 5 1.2 7.1L12 18l-6.1 3.5 1.2-7.1-5.1-5 7.1-1z',
  effect:'M8 3h8m-6 1v6L4 19q-1 2 1 2h14q2 0 1-2l-6-9V4M8 14h8',
  sound:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q5 6 0 12',
  particle:'M10 4c0 5-3 8-8 8 5 0 8 3 8 8 0-5 3-8 8-8-5 0-8-3-8-8zM19 2v5m-2.5-2.5h5M19 17v4m-2-2h4',
  give:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
  wait:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l4 2',
  change:'M4 7h6M7 4v6m7-3h6M4 15l5 5m0-5-5 5m10-4h6m-6 4h6',
  tag:'M3 3h9l9 9-9 9-9-9zM8 8h.1',
  call:'M4 3h6v6H4zM4 15h6v6H4zM14 8h6v8h-6zM7 9v6m0-3h7',
  action:'M6 4v16l14-8z'
 };
 function el(parent,tag,cls,text){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(text)e.textContent=text;
  parent.append(e);
  return e;
 }
 function vector(parent,tag,attrs){
  const v=document.createElementNS(svgNS,tag);
  for(const [k,val] of Object.entries(attrs))v.setAttribute(k,val);
  parent.append(v);
  return v;
 }
 function icon(parent,key){
  const s=vector(parent,'svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':2,
   'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true});
  vector(s,'path',{d:paths[key]||paths.action});
  return s;
 }
 function button(parent,cls,label,key){
  const b=el(parent,'button',cls);
  b.type='button';b.setAttribute('aria-label',label);b.title=label;
  if(key)icon(b,key);
  return b;
 }
 function socketX(n,port){
  return n.outputs.length===1?W/2:n.outputs[0]===port?W/4:3*W/4;
 }
 function portName(node,port){
  if(node.type==='repeat')return port==='body'?tr('Repetir'):tr('Luego');
  return port==='otherwise'?tr('No'):tr('Sí');
 }
 function portColor(n,port){
  if(port==='otherwise')return 'var(--error)';
  if(port==='body'||n.outputs.includes('otherwise'))return 'var(--success)';
  return 'var(--active)';
 }
 function wireFrom(n,port){return {x:n.x+socketX(n,port),y:n.y+H}}
 function wireTo(n){return {x:n.x+W/2,y:n.y}}
 // Use an outside lane for return paths instead of running back through the nodes.
 function curve(a,b,lane){
  const dx=b.x-a.x,dy=b.y-a.y;
  if(dy>=32){
   const bend=Math.min(dy*.68,24+Math.abs(dx)*.4+dy*.12);
   return 'M'+a.x+' '+a.y+' c0 '+bend+' '+dx+' '+(dy-bend)+' '+dx+' '+dy;
  }
  const x=lane??(Math.abs(dx)>W+32?a.x+dx/2:Math.max(a.x,b.x)+W/2+28);
  const m=(a.y+b.y)/2;
  return 'M'+a.x+' '+a.y+' C'+a.x+' '+(a.y+40)+' '+x+' '+(a.y+40)+' '+x+' '+m+
   ' C'+x+' '+(b.y-40)+' '+b.x+' '+(b.y-40)+' '+b.x+' '+b.y;
 }
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 // The default policy remains the v1 event DAG. State graphs own their
 // reachability, edge labels and link policy, but share the same input layer.
 function mount({parent,flow,describe,ports,edit,connect,add,move,notify,view={},policy}){
  const board=el(parent,'div','fc-board');
  const stage=el(board,'div','fc-stage'),scene=el(stage,'div','fc-scene');
  stage.tabIndex=0;
  stage.setAttribute('role','group');
  stage.setAttribute('aria-label',tr('Nodos. Toca un nodo para editarlo. Arrastra el fondo para desplazarte o usa dos dedos para ampliar.'));
  const wires=vector(scene,'svg',{class:'fc-wires',width:1,height:1,'aria-hidden':true});
  const controls=el(board,'div','fc-tools');
  const readout=el(controls,'span','fc-readout');
  const find=button(controls,'fc-find',tr('Buscar nodo'),'find');
  const zoomOut=button(controls,'',tr('Alejar'),'minus');
  const center=button(controls,'fc-fit',tr('Encuadrar todos'),'fit');
  const zoomIn=button(controls,'',tr('Acercar'),'plus');
  const prompt=el(board,'div','fc-tools fc-prompt');
  prompt.hidden=true;
  const hint=el(prompt,'span');
  hint.setAttribute('role','status');
  const choose=button(prompt,'fc-find',tr('Elegir destino'),'find');
  const cut=button(prompt,'fc-cut',tr('Desconectar'));
  el(cut,'span','fc-cut-label',tr('Desconectar'));
  el(cut,'span','fc-cut-short',tr('Quitar'));
  const stop=button(prompt,'fc-cancel',tr('Cancelar conexión'),'cancel');
  const nodes=new Map(),lines=[],touches=new Map();
  let width=0,height=0,disposed=false,gesture=null,selection=null,ghost=null,hover=null,menu=null;
  let bounds=null,renderScale=0;
  const world=p=>({x:(p.x-view.x)/view.scale,y:(p.y-view.y)/view.scale});
  const position=e=>{
   const r=stage.getBoundingClientRect();
   return {x:e.clientX-r.left,y:e.clientY-r.top};
  };
  const camera=()=>{
   if(disposed)return;
   // Leave part of the graph in reach when panning past its outer edges.
   if(bounds){
    const padX=Math.min(middle().x,68*view.scale),padY=Math.min(middle().y,46*view.scale);
    view.x=clamp(view.x,padX-bounds.right*view.scale,2*middle().x-padX-bounds.left*view.scale);
    view.y=clamp(view.y,padY-bounds.bottom*view.scale,2*middle().y-padY-bounds.top*view.scale);
   }
   const {x,y,scale}=view;
   if(renderScale!==scale){
    renderScale=scale;
    readout.textContent=scale<OVERVIEW&&!policy?.selectOverview?tr('Toca un nodo para acercar'):
     nodes.size+(nodes.size===1?tr(' nodo'):tr(' nodos'))+' · '+Math.round(scale*100)+' %';
    board.classList.toggle('fc-overview',scale<OVERVIEW);
    board.classList.toggle('fc-small',scale<.9);
    scene.style.setProperty('--reach',clamp(45/scale,44,57)+'px');
   }
   scene.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
   let step=18*scale;
   while(step<11&&step>0)step*=2;
   stage.style.backgroundSize=step+'px '+step+'px';
   stage.style.backgroundPosition=(x-step/2)+'px '+(y-step/2)+'px';
   zoomOut.disabled=scale<=MIN_ZOOM;
   zoomIn.disabled=scale>=MAX_ZOOM;

  };
  function lookAt(p,anchor,z){
   view.scale=clamp(z,MIN_ZOOM,MAX_ZOOM);
   view.x=p.x-anchor.x*view.scale;view.y=p.y-anchor.y*view.scale;
   camera();
  }
  const compact=()=>width>=320&&height<360;
  const middle=()=>compact()?{x:(width-(height<200?98:72))/2,y:height/2}:{x:width/2,y:Math.max(0,height-48)/2};
  function zoom(factor,p=middle()){view.mode='free';lookAt(p,world(p),view.scale*factor)}
  function measure(){
   if(!nodes.size)return;
   const all=[...nodes.values()];
   bounds={left:Math.min(...all.map(n=>n.x)),right:Math.max(...all.map(n=>n.x))+W,
    top:Math.min(...all.map(n=>n.y)),bottom:Math.max(...all.map(n=>n.y))+H};
  }
  function fit(initial=false){
   if(!width||!height||!nodes.size)return;
   view.mode=initial?'start':'fit';
   const all=[...nodes.values()];
   const {left,right,top,bottom}=bounds;
   const scale=Math.min(1.12,(2*middle().x-32)/(right-left),(2*middle().y-40)/(bottom-top));
   if(initial&&scale<.63){
    // Keep large graphs readable on first open, with the event in view.
    const start=all.find(n=>n.type==='event')||all[0];
    const available=2*middle().y-40;
    const rows=Math.max(1,Math.floor((available/.72-H)/174)+1);
    const z=clamp(Math.min((2*middle().x-32)/W,available/(H+174*(rows-1))),.65,1);
    lookAt({x:middle().x,y:19},{x:start.x+W/2,y:start.y},z);
   }else lookAt(middle(),{x:(left+right)/2,y:(top+bottom)/2},scale);
  }
  function focus(id){
   const n=nodes.get(id);
   if(!n||!width||!height)return;
   view.mode='free';
   const z=Math.min((2*middle().x-28)/W,(2*middle().y-40)/H,Math.max(1,view.scale));
   lookAt(middle(),{x:n.x+W/2,y:n.y+H/2},Math.max(.65,z));
   scene.querySelector('.fc-located')?.classList.remove('fc-located');
   n.box.classList.add('fc-located');
  }
  function resize(){
   const w=board.clientWidth,h=board.clientHeight;
   if(!w||!h||disposed)return;
   width=width||view.width||w;height=height||view.height||h;
   const prior=middle();
   width=view.width=w;height=view.height=h;
   board.classList.toggle('fc-compact',compact());
   board.classList.toggle('fc-short',height<200);
   if(view.mode==='start'||![view.x,view.y,view.scale].every(Number.isFinite)||view.scale<=0){fit(true);return}
   if(view.mode==='fit'){fit();return}
   view.x+=middle().x-prior.x;view.y+=middle().y-prior.y;
   camera();
  }
  function place(n){
   n.box.style.transform='translate('+n.x+'px,'+n.y+'px)';
  }
  function renderLine(line){
   const {from,to,port,path}=line;
   const a=wireFrom(from,port),b=wireTo(to);
   let lane;
   if(b.y-a.y<32){
    const left=Math.min(from.x,to.x)-24,right=Math.max(from.x,to.x)+W+24;
    lane=Math.abs(b.x-a.x)>W+32?(from.x+to.x+W)/2:(a.x+b.x-left*2<right*2-a.x-b.x?left:right);
   }
   path.setAttribute('d',curve(a,b,lane)+' m-5 -15 l5 6 5 -6');
  }
  function relocate(n,x,y){
   n.x=x;n.y=y;place(n);measure();
   for(const line of lines)if(line.from===n||line.to===n)renderLine(line);
   policy?.redraw?.(n,nodes);
  }
  function makeNode(model){
   const {id,type,x,y}=model;
   const outputs=ports(model);
   const desc=describe(model);
   const title=desc.title||tr('Nodo'),detail=desc.detail||'';
   const box=el(scene,'div','fc-node');
   box.dataset.node=id;box.classList.toggle('fc-repeat',type==='repeat');box.style.setProperty('--node-color',desc.color||'var(--active)');
   box.setAttribute('role','group');box.setAttribute('aria-label',title);
   const number=policy?.number?.(model)??id.replace(/^n/,'');
   const n={id,type,x,y,outputs,box,model,sockets:{},title,detail,number,links:new Map()};
   nodes.set(id,n);
   const body=button(box,'fc-edit',tr('Editar ')+title+(detail?' · '+detail:''));
   body.dataset.action='edit';
   const head=el(body,'span','fc-head');
   icon(head,type==='repeat'?'repeat':outputs.length===2?'condition':
    type==='addTag'||type==='removeTag'?'tag':type);
   el(head,'span','fc-title',title);
   el(head,'span','fc-number',number).setAttribute('aria-hidden',true);
   if(detail)el(body,'span','fc-detail',detail);
   if(type!=='event'&&!policy?.readOnly){
    const input=button(box,'fc-input fc-socket',tr('Entrada de ')+title);
    input.style.setProperty('--port','var(--active)');
    input.dataset.action='input';n.input=input;
   }
   const row=el(box,'div','fc-row');
   for(const port of outputs){
    const slot=el(row,'div','fc-port');
    slot.style.setProperty('--port',portColor(n,port));
    const linked=!!model[port];
    const caption=outputs.length===1?(linked?tr('Continuar'):tr('Conectar')):portName(n,port);
    const output=button(slot,'fc-output fc-socket',tr('Salida ')+caption+tr(' de ')+title);
    output.classList.toggle('fc-used',linked);output.textContent=caption;
    output.dataset.port=port;output.dataset.action='output';n.sockets[port]=output;
    if(!linked){
     const insert=button(slot,'fc-add',tr('Añadir después de ')+title+(outputs.length>1?' · '+caption:''),'plus');
     insert.dataset.action='add';insert.dataset.port=port;
    }
   }
   place(n);
  }
  // Share validation with the guided editor. Cache until the next graph
  // change so dragging a wire never revalidates all the same connections.
  function canLink(from,port,to){
   if(!to.input||from===to)return false;
   const key=port+':'+to.id;
   if(!from.links.has(key))from.links.set(key,policy?.canLink?policy.canLink(from.id,port,to.id):FlowModel.canLink(flow,from.id,port,to.id));
   return from.links.get(key);
  }
  function indexLinks(){
   const linked=policy?.reachable?policy.reachable():FlowModel.reachable(flow);
   for(const n of nodes.values()){
    n.loose=!linked.has(n.id);
    n.box.setAttribute('aria-label',tr('Paso ')+n.number+' · '+n.title+(n.loose?tr(' · Sin conectar'):''));
    if(n.loose){
     n.box.classList.add('fc-loose');
     const badge=icon(n.box.querySelector('.fc-head'),'loose');
     badge.classList.add('fc-warning');
    }
    for(const [p,b] of Object.entries(n.sockets)){
     if(n.model[p]||[...nodes.values()].some(t=>canLink(n,p,t)))continue;
     if(n.outputs.length===1)b.textContent=tr('Añadir paso');
     b.dataset.action='add';
     b.title=tr('Añadir paso a ')+n.title+(n.outputs.length>1?' · '+portName(n,p):'');
     b.setAttribute('aria-label',b.title);
    }
   }
  }
  function candidate(s,n){
   return s.port?canLink(s.node,s.port,n):n.outputs.some(p=>canLink(n,p,s.node));
  }
  function options(s){
   return [...nodes.values()].filter(n=>!s||candidate(s,n));
  }
  function closeMenu(returnFocus=true){
   if(!menu)return;
   menu.remove();menu=null;stage.inert=false;
   controls.hidden=!!selection;prompt.hidden=!selection;
   if(returnFocus)(selection?choose:find).focus({preventScroll:true});
  }
  function openMenu(){
   if(menu||gesture)return;
   const s=selection;
   const title=!s?tr('Ir a un nodo'):s.port?tr('Elegir destino'):tr('Elegir salida');
   menu=el(board,'section','fc-menu');
   menu.setAttribute('role','dialog');menu.setAttribute('aria-label',title);
   menu.tabIndex=-1;stage.inert=true;controls.hidden=true;prompt.hidden=true;
   const top=el(menu,'div','fc-menu-top');
   el(top,'strong','',title);
   button(top,'',tr('Cerrar búsqueda'),'cancel').onclick=()=>closeMenu();
   const query=el(menu,'input');
   query.type='search';query.placeholder=tr('Buscar por nombre o número');
   query.setAttribute('aria-label',query.placeholder);query.autocomplete='off';
   const results=el(menu,'div','fc-results');
   const fold=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
   const choices=options(s).sort((a,b)=>Number(b.loose)-Number(a.loose)||a.y-b.y||a.x-b.x);
   function draw(){
    results.replaceChildren();results.scrollTop=0;
    const term=fold(query.value.trim());
    for(const n of choices){
     for(const p of s&&!s.port?n.outputs:[null]){
      if(p&&!canLink(n,p,s.node))continue;
      const label=p&&n.outputs.length===2?' · '+portName(n,p):'';
      const detail=(n.loose?tr('Sin conectar · '):'')+n.detail;
      if(/^[0-9]+$/.test(term)?term!==n.number:!fold(n.title+label+' '+detail).includes(term))continue;
      const active=s?.port?s.node.model[s.port]===n.id:p&&n.model[p]===s.node.id;
      const info=active?tr('Conexión actual'):p&&n.model[p]?tr('Reemplaza la conexión'):'';
      const caption=n.number+' · '+n.title+label;
      const row=button(results,'fc-result',[caption,detail,info].filter(Boolean).join(' · '));
      el(row,'span','fc-number',n.number).style.color=n.box.style.getPropertyValue('--node-color');
      const body=el(row,'span','fc-match');
      el(body,'span','',n.title+label);
      if(detail)el(body,'small',n.loose?'fc-warn':'',detail);
      if(info)el(body,'small',active?'fc-current':'fc-warn',info);
      row.onclick=()=>{
       closeMenu(false);
       if(s?.port)attach(s.node,s.port,n);
       else if(s)attach(n,p,s.node);
       focus(n.id);stage.focus({preventScroll:true});
      };
     }
    }
    if(!results.childElementCount)el(results,'p','',term?tr('No hay coincidencias. Prueba con otro nombre.'):tr('No hay conexiones disponibles.'));
   }
   query.oninput=draw;
   menu.onkeydown=e=>{
    if(e.key==='Escape')return;
    e.stopPropagation();
    if(e.key==='Enter'&&!e.isComposing&&e.target===query&&results.childElementCount===1){
     e.preventDefault();results.querySelector('button')?.click();
    }
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     const next=e.key==='ArrowDown'?(e.target===query?results.firstElementChild:e.target.nextElementSibling)
      :(e.target.previousElementSibling||query);
     if(next?.matches('button,input')){next.focus();e.preventDefault()}
    }
   };
   draw();menu.focus({preventScroll:true});
  }
  find.onclick=choose.onclick=openMenu;
  function select(s){
   closeMenu(false);
   selection=s;
   stage.classList.toggle('fc-linking',!!s);prompt.hidden=!s;controls.hidden=!!s;
   hint.textContent=s?(s.port?tr('Toca el destino'):tr('Toca una salida')):'';
   cut.hidden=!s?.port||!s.node.model[s.port];
   choose.title=s?.port?tr('Elegir destino'):tr('Elegir salida');
   choose.setAttribute('aria-label',choose.title);
   for(const n of nodes.values()){
    n.box.classList.toggle('fc-marked',s?.node===n);
    n.box.classList.toggle('fc-candidate',!!s&&candidate(s,n));
    if(n.input)n.input.setAttribute('aria-pressed',String(s?.node===n&&!s.port));
    for(const [p,b] of Object.entries(n.sockets)){
     b.setAttribute('aria-pressed',String(s?.node===n&&s.port===p));
     b.classList.toggle('fc-incompatible',!!s&&!s.port&&s.node!==n&&!canLink(n,p,s.node));
    }
   }
  }
  function cancel(){
   if(menu){closeMenu();return true}
   if(gesture){resetPointers();select(null);return true}
   if(!selection)return false;
   select(null);return true;
  }
  function attach(from,port,to){
   if(from===to||to&&!to.input){notify(tr('Elige otro nodo como destino.'));return}
   if(to&&!canLink(from,port,to)){hint.textContent=tr('Elige una salida disponible');return}
   select(null);
   if(from.model[port]===to?.id)return;
   // A rejected change may restore a new copy of the graph from undo history.
   connect(from.id,port,to?.id??null);refresh();
  }
  function action(n,kind,port,multiple=false){
   if(kind==='edge'&&policy?.edge){cancel();policy.edge(port);return}
   if(!n){cancel();return}
   if(selection){
    const prev=selection;
    if(prev.node===n&&prev.port===port&&kind!=='edit'&&kind!=='add'){cancel();return}
    if(prev.node!==n&&!candidate(prev,n)){
     hint.textContent=n.type==='event'&&prev.port?tr('El inicio no admite entradas'):tr('Elige un paso resaltado');
     return;
    }
    if(prev.port&&prev.node!==n){attach(prev.node,prev.port,n);return}
    if(!prev.port&&prev.node!==n){
     const output=port||(n.outputs.length===1?n.outputs[0]:null);
     if(output)attach(n,output,prev.node);
     else hint.textContent=tr('Elige una de las dos salidas');
     return;
    }
   }
   if(kind==='output'||kind==='input'){select({node:n,port});return}
   cancel();
   if(kind==='edit'){if(policy)edit(n.id,multiple);else edit(n.id)}
   if(kind==='add')add(n.id,port);
  }
  function target(e){
   const box=e.target.closest('.fc-node'),btn=e.target.closest('button');
   return {node:nodes.get(box?.dataset.node),kind:btn?.dataset.action,port:btn?.dataset.port};
  }
  function detect(pos,g){
   // Pointer capture keeps drags alive over empty space, including in a shadow root.
   const p=world(pos);
   return [...nodes.values()].reverse().find(n=>(g.port?canLink(g.node,g.port,n):canLink(n,nearestOutput(n,pos),g.node))&&
    p.x>=n.x-5&&p.x<=n.x+W+5&&p.y>=n.y-17&&p.y<=n.y+H+12);
  }
  function nearestOutput(n,pos){
   return n.outputs[world(pos).x<n.x+W/2?0:n.outputs.length-1];
  }
  function preview(g,pos){
   if(!ghost){
    board.classList.add('fc-wiring');
    ghost=vector(wires,'path',{class:'fc-preview'});
   }
   const n=detect(pos,g);
   if(n!==hover){
    hover?.box.classList.remove('fc-hovered');n?.box.classList.add('fc-hovered');hover=n;
   }
   const a=g.port?wireFrom(g.node,g.port):n?wireFrom(n,nearestOutput(n,pos)):world(pos);
   const b=g.port?(n?wireTo(n):world(pos)):wireTo(g.node);
   ghost.setAttribute('d',curve(a,b));
  }
  // Reveal offscreen nodes without letting go of a wire. Stop once the
  // destination is visible, keeping it under the finger for release.
  let frame=0;
  function edgePan(g,p){
   if(frame)cancelAnimationFrame(frame);
   frame=0;
   const speed=d=>clamp((24-d)/24,0,1);
   const w=middle().x*2,h=middle().y*2;
   const dx=speed(p.x)-speed(w-p.x),dy=speed(p.y)-speed(h-p.y);
   if(!dx&&!dy)return;
   const eligible=options(g);
   if(!eligible.length)return;
   const edge=(axis,d,span)=>d>0?Math.min(...eligible.map(n=>n[axis])):Math.max(...eligible.map(n=>n[axis]))+span;
   const endX=edge('x',dx,W),endY=edge('y',dy,H);
   const step=(amount,d,axis,span,size,end)=>{
    if(!d)return 0;
    const limit=hover?hover[axis]+(d>0?0:span):end;
    const pos=view[axis]+limit*view.scale;
    const hidden=d>0?-pos:pos-size;
    return Math.sign(d)*Math.min(Math.abs(amount*d),Math.max(0,hidden));
   };
   let previous=performance.now();
   const tick=now=>{
    frame=0;
    if(disposed||!stage.isConnected||gesture!==g||g.mode!=='wire')return;
    const amount=clamp(now-previous,0,34)*.32*Math.min(1,view.scale);
    previous=now;
    const x=step(amount,dx,'x',W,w,endX);
    const y=step(amount,dy,'y',H,h,endY);
    if(amount&&!x&&!y)return;
    view.mode='free';view.x+=x;view.y+=y;
    camera();preview(g,p);
    frame=requestAnimationFrame(tick);
   };
   frame=requestAnimationFrame(tick);
  }
  function clearDrag(){
   if(frame)cancelAnimationFrame(frame);
   frame=0;board.classList.remove('fc-wiring');
   ghost?.remove();ghost=null;hover?.box.classList.remove('fc-hovered');hover=null;
   if(gesture?.mode==='move'){
    const n=gesture.node;
    n.box.classList.remove('fc-dragging');
    relocate(n,n.model.x,n.model.y);
   }
   gesture=null;
  }
  function resetPointers(){
   clearDrag();touches.clear();
  }
  function refresh(){
   if(disposed)return;
   resetPointers();nodes.clear();lines.length=0;
   wires.replaceChildren();scene.replaceChildren(wires);
   flow.nodes.forEach(makeNode);
   for(const from of nodes.values())for(const port of from.outputs){
    const to=nodes.get(from.model[port]);
    if(!to?.input)continue;
    to.input.classList.add('fc-used');
    const path=vector(wires,'path',{stroke:portColor(from,port)});
    const line={from,port,to,path};lines.push(line);renderLine(line);
   }
   measure();indexLinks();select(null);renderScale=0;
   policy?.render?.({scene,wires,nodes,vector,curve});
   if(width&&height)camera();
  }
  function startPinch(){
   if(gesture?.mode==='wire')select(null);
   clearDrag();
   const [p,q]=touches.values();
   view.mode='free';gesture={mode:'pinch',anchor:world(midpoint(p,q)),dist:Math.max(distance(p,q),1),scale:view.scale};
  }
  stage.onpointerdown=e=>{
   if(e.button!==0||disposed)return;
   e.preventDefault();
   scene.querySelector('.fc-located')?.classList.remove('fc-located');
   const p=position(e);
   stage.setPointerCapture(e.pointerId);
   touches.set(e.pointerId,p);
   if(touches.size>1){startPinch();return}
   const t=target(e);
   gesture={...t,mode:'tap',start:p,anchor:world(p),x:t.node?.x,y:t.node?.y,multiple:e.shiftKey||e.ctrlKey||e.metaKey};
  };
  stage.onpointermove=e=>{
   if(!touches.has(e.pointerId)||!gesture)return;
   const p=position(e);touches.set(e.pointerId,p);
   const g=gesture;
   if(g.mode==='pinch'){
    const [a,b]=touches.values();
    lookAt(midpoint(a,b),g.anchor,g.scale*distance(a,b)/g.dist);
    return;
   }
   if(g.mode==='tap'){
    if(distance(g.start,p)<(e.pointerType==='touch'?9:5))return;
    if(view.scale<OVERVIEW)g.mode='pan';
    else if(g.kind==='output'||g.kind==='input'){
     select({node:g.node,port:g.port});g.mode='wire';
    }else if(g.kind==='edit'&&!selection&&!policy?.locked){
     g.mode='move';g.node.box.classList.add('fc-dragging');
    }else g.mode='pan';
   }
   if(g.mode==='move'||g.mode==='pan')view.mode='free';
   if(g.mode==='move')relocate(g.node,Math.round(g.x+(p.x-g.start.x)/view.scale),Math.round(g.y+(p.y-g.start.y)/view.scale));
   if(g.mode==='pan')lookAt(p,g.anchor,view.scale);
   if(g.mode==='wire'){preview(g,p);edgePan(g,p)}
  };
  stage.onpointerup=e=>{
   if(!touches.delete(e.pointerId)||!gesture)return;
   if(touches.size>1){startPinch();return}
   if(touches.size){
    const [p]=touches.values();
    gesture={mode:'pan',anchor:world(p)};
    return;
   }
   const g=gesture,pos=position(e),n=g.node,x=n?.x,y=n?.y;
   clearDrag();
   if(g.mode==='tap'){
    if(view.scale<OVERVIEW&&n&&!policy?.selectOverview)focus(n.id);
    else action(n,g.kind,g.port,g.multiple);
   }
   if(g.mode==='move'&&(n.model.x!==x||n.model.y!==y)){
    if(move(n.id,x,y)!==false&&!disposed)relocate(n,x,y);
   }
   if(g.mode==='wire'){
    const dest=detect(pos,g);
    if(!dest){select(null);return}
    if(g.port)attach(n,g.port,dest);
    else attach(dest,nearestOutput(dest,pos),n);
   }
  };
  stage.onpointercancel=stage.onlostpointercapture=e=>{
   if(!touches.has(e.pointerId))return;
   if(gesture?.mode==='wire')select(null);
   resetPointers();
  };
  // A WebView may synthesize a zero-count click after a tap on a scaled node.
  // Keep it away from a panel that has just opened under the finger.
  stage.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  stage.onclick=e=>{
   // Keyboard and assistive activation have no preceding pointer event.
   if(e.detail===0&&!e.pointerType&&!e.sourceCapabilities?.firesTouchEvents){
    const {node,kind,port}=target(e);
    action(node,kind,port,e.shiftKey||e.ctrlKey||e.metaKey);
   }
  };
  stage.onfocusin=e=>{
   const {node}=target(e);
   if(!node)return;
   const x=view.x+node.x*view.scale,y=view.y+node.y*view.scale;
   if(view.scale<OVERVIEW||x<0||y<16||x+W*view.scale>middle().x*2||y+H*view.scale>middle().y*2)focus(node.id);
  };
  stage.onwheel=e=>{
   e.preventDefault();e.stopPropagation();
   if(!gesture)zoom(Math.exp(clamp(-e.deltaY*.002,-.45,.45)),position(e));
  };
  board.onkeydown=e=>{
   if(e.key==='Escape'&&cancel()){e.preventDefault();e.stopPropagation();return}
   if(e.ctrlKey||e.altKey||e.metaKey||gesture)return;
   if(e.key.startsWith('Arrow'))view.mode='free';
   switch(e.key){
    case '/':openMenu();break;
    case '+':case '=':zoom(1.2);break;
    case '-':zoom(1/1.2);break;
    case '0':fit();break;
    case 'ArrowUp':view.y+=32;camera();break;
    case 'ArrowDown':view.y-=32;camera();break;
    case 'ArrowLeft':view.x+=32;camera();break;
    case 'ArrowRight':view.x-=32;camera();break;
    default:return;
   }
   e.preventDefault();e.stopPropagation();
  };
  stop.onclick=cancel;
  cut.onclick=()=>{if(selection?.port)attach(selection.node,selection.port,null)};
  zoomIn.onclick=()=>zoom(1.25);zoomOut.onclick=()=>zoom(.8);center.onclick=()=>fit();
  refresh();resize();
  const observer=new ResizeObserver(resize);
  observer.observe(board);
  return {
   fit:()=>fit(),focus,refresh,cancel,
   destroy(){
    disposed=true;observer.disconnect();resetPointers();board.remove();
   }
  };
 }
 globalThis.MobileFlowCanvas={mount};
})();
