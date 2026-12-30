// UI Designer · Superior Bridge · IMe and hirxs · GPL-3.0
(() => {
'use strict';
const M=SBUIModel,P=SBUIProject,t=SBUIStrings,lang=BridgeLocale.code;
const symbols={
  slider:'M3 12h7m4 0h7M10 7h4v10h-4z',dropdown:'M3 5h18v14H3zM7 10l5 5 5-5',
  header:'M5 5v14M19 5v14M5 12h14',divider:'M3 12h18',spacer:'M3 5h18M3 19h18M12 5v14',
  textField:'M3 6h18v12H3zM7 9v6',edit_box:'M3 6h18v12H3zM7 9v6',grid:'M3 3h18v18H3zM3 12h18M12 3v18',
  meter:'M2 8h20v8H2zM5 12h9',level:'M9 4 6 20M18 4l-3 16M4 9h17M3 15h17',gem:'M2 9l5-5h10l5 5-10 11zM2 9h20M7 4l5 16 5-16',
  stack_panel:'M4 4h16v6H4zM4 14h16v6H4z',closeButton:'M3 4h18v16H3zM9 9l6 6m0-6-6 6',multiButtonRow:'M2 7h8v10H2zM14 7h8v10h-8z',
 plus:'M12 5v14M5 12h14',close:'M6 6l12 12M18 6 6 18',layers:'M3 7l9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5',
 play:'M6 4l13 8-13 8z',stop:'M6 6h12v12H6z',undo:'M8 4L3 9l5 5M4 9h10a6 6 0 010 12h-4',redo:'M16 4l5 5-5 5M20 9H10a6 6 0 000 12h4',
 fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M8 8h8v8H8z',zoom:'M5 12h14',
 code:'M7 6l-5 6 5 6M17 6l5 6-5 6M14 3l-4 18',save:'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-7h10v7',
 file:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h6',open:'M3 18V5h7l2 3h9v3M3 19l3-8h16l-3 8z',
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',design:'M3 4h18v16H3zM3 9h18M9 9v11',
 inspect:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z',
 panel:'M3 4h18v16H3z',label:'M5 7V4h14v3M12 4v16M8 20h8',image:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M16 8h.1',
 button:'M4 17V5h16v12h-3M9 11l10 5-5 1-2 5z',toggle:'M8 6h8a6 6 0 010 12H8A6 6 0 018 6zM18 12a2 2 0 11-4 0 2 2 0 114 0',
 sync:'M3 12a9 9 0 0116-6l2 3M21 3v6h-6M21 12a9 9 0 01-16 6l-2-3m0 6v-6h6',
 more:'M4 12h.5M12 12h.5M20 12h.5',tree:'M3 3h6v6H3zM6 9v8h8M14 14h7v6h-7z',
 time:'M12 3a9 9 0 100 18 9 9 0 000-18M12 6v6l4 2',help:'M12 3a9 9 0 100 18 9 9 0 000-18M9 9a3 3 0 116 0c0 3-3 2-3 5m0 3h.1',
 check:'M4 12l5 5L20 6',arrow:'M5 12h14m-6-6 6 6-6 6',back:'M19 12H5m6-6-6 6 6 6'
};
function el(p,tag,text='',cls=''){
 const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=text??'';p.append(e);return e;
}
function icon(p,k){
 const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
 s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.classList.add('ico');
 const a=document.createElementNS(s.namespaceURI,'path');a.setAttribute('d',symbols[k]||symbols.panel);s.append(a);p.append(s);
}
function read(key,init){try{return JSON.parse(localStorage.getItem(key))??init}catch{return init}}
function remember(key,data){localStorage.setItem(key,JSON.stringify(data))}
function download(name,text){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([text],{type:'application/octet-stream'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
const templates={
 hud:['Custom HUD','XP progress and an animated badge'],settings:['Settings menu','Save options for each player'],shop:['Interactive shop','Buy items with a scoreboard balance'],
 menu:['Simple menu','Two actions in a classic form'],dialogue:['Dialogue','Choose between two replies'],health:['Health bar','Native hearts require testing in game'],
 energy:['Energy bar','Uses the real XP meter'],quest:['Quest tracker','A pinned task label'],confirm:['Confirmation dialog','Two choices with a callback'],score:['Score display','Show the current XP level'],
 information:['Information panel','A reusable HUD label'],category:['Category menu','Change content by selection'],players:['Player selection','Select a connected player'],
 calculator:['Simple calculator','Add two slider values'],notification:['Notification','Respond to the HUD title'],
 ddui:['Interactive form','Reactive controls'],form:['Classic form','One response on submit'],blank:['Custom interface','Start with an empty panel']
};
const jsonKeys=['hud','health','energy','quest','score','information','notification','blank'];
const profiles=[['PC 16:9',640,360],['Phone portrait',240,426],['Phone landscape',426,240],['Tablet',512,384],['PC 16:10',640,400],['Ultrawide',840,360],['Console',720,405],['Custom',480,270]];
const tips=[['First interface','home','Start from a template, then select a control.'],['Add an image','library','Choose Image and select a PNG in Textures.'],['Create a button','library','Use a form. Choose Button to add a response.'],['Add an event','inspector','Select a button and choose an action.'],['Custom bar','home','Choose Energy bar. Its width follows XP.'],['Dynamic form','home','Choose Settings menu. Toggle music in Preview.'],['Build a shop','home','Choose Interactive shop, select a product and set its cost.'],['Import interface','home','Import a file or open a project interface.'],['Test in Minecraft','save','Review files, save, then use Live Sync.']];
let active;
function close(){if(!active)return false;active.exit();return true}
async function open(pr,options={}){
 if(active)return;
 const host=el(document.body,'div');host.dataset.uiDesigner='';
 host.toggleAttribute('data-dark',document.body.classList.contains('dark'));
 const root=host.attachShadow({mode:'open'}),abort=new AbortController(),signal=abort.signal;
 const css=['workshop','flow-canvas','ui-canvas','ui-studio'].map(name=>new Promise((ok,err)=>{
  const l=el(root,'link');l.rel='stylesheet';l.onload=ok;l.onerror=err;l.href='/'+name+'.css';
 }));
 const dialog=el(root,'dialog','','studio'),main=el(dialog,'div','','body'),status=el(dialog,'div','','status');
 dialog.setAttribute('aria-label','UI Designer');status.setAttribute('role','status');
 let c,h,canvas,controls={},ids=[],saved='',draftKey='superior.ui.draft.'+JSON.stringify([pr.projectPath,pr.bpUuid||pr.name]);
 let tab='Library',right=true,bottom='',mode='Design',preview=false,advanced=read('sb.ui.advanced',false),focus=false;
 let profile=0,custom=[480,270],scale=1,safe=0,grid=8,snap=true,pan=false,multi=false,zoom=1,clip;
 let state={},values={'#hud_visible':true,'#show_survival_ui':true,'#is_spectator_mode':false,'#exp_progress':0.65,'#level_number':12,'#hud_title_text_string':t('Welcome')};
 let writing=false,delay,revision=0,overlay,graph,invalid='',typing=0,noticeTimer,disposeInspector,screen='start',codeDirty=false,issues=[],collapsed=new Set(),padFrame=0;
 const slot='superior.ui.components.1',savedTemplates='superior.ui.templates.1',recents=draftKey+'.recent';
 const doc=()=>h?.doc;
 const starters=new WeakSet(),reserved=new Set();
 let activeDraft='',starter=false;
 function drafts(){
  const entries=[];
  try{
   for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(k!==draftKey&&!k?.startsWith(draftKey+'.item.'))continue;
    const data=read(k,null);
    if(data?.doc)entries.push([k,data]);
   }
  }catch{notice(t('Storage full. Export a copy.'),true)}
  return entries.sort((a,b)=>b[1].at-a[1].at);
 }
 function forgetDraft(){
  clearTimeout(delay);
  try{if(activeDraft)localStorage.removeItem(activeDraft)}catch{notice(t('Storage full. Export a copy.'),true)}
 }
 function notice(value,bad=false){
  clearTimeout(noticeTimer);status.classList.toggle('danger',bad);status.textContent=value||'';
  if(!bad)noticeTimer=setTimeout(()=>status.textContent='',5000);
 }
 function error(e){if(e?.name!=='AbortError')notice(t(e?.code||e?.message||'Check the file')+' '+(e?.path||''),true)}
 const run=async fn=>{try{return await fn()}catch(e){error(e)}};
 function btn(p,key,fn,cls='',sym,only=false){
  const b=el(p,'button','',cls);b.type='button';b.title=t(key);b.setAttribute('aria-label',b.title);b.dataset.action=key;
  if(sym)icon(b,sym);if(!only)el(b,'span',t(key));b.onclick=e=>{if(!writing)run(()=>fn(e,b))};return b;
 }
 const tool=(p,key,icon,fn,on=false)=>btn(p,key,fn,'tool'+(on?' on':''),icon,true);
 function input(p,value,fn,type='text',label='',attrs={}){
  const f=el(p,'input');f.type=type;Object.assign(f,attrs);f.setAttribute('aria-label',t(label));
  if(type==='checkbox')f.checked=!!value;else f.value=value??'';
  f.onchange=()=>run(()=>fn(type==='checkbox'?f.checked:type==='number'||type==='range'?Number(f.value):f.value));
  return f;
 }
 function select(p,label,values,value,fn){
  const f=el(p,'select');f.setAttribute('aria-label',t(label));f.title=t(label);
  for(const entry of values){
   const [k,v]=Array.isArray(entry)?entry:[entry,t(entry)];
   f.add(new Option(v,k));
  }
  f.value=String(value);f.onchange=()=>run(()=>fn(f.value));return f;
 }
 function dismiss(){
  if(!overlay)return;overlay.cleanup?.();overlay.remove();overlay=null;
 }
 function popup(key,wide=false){
  dismiss();overlay=el(dialog,'div','','shade');
  const box=el(overlay,'section','','popup'+(wide?' wide':'')),head=el(box,'div','','row');
  overlay.onpointerdown=e=>{if(e.target===overlay&&!writing)dismiss()};
  el(head,'h2',t(key));tool(head,'Close','close',dismiss);
  const pane=el(box,'div','','pane');pane.tabIndex=-1;pane.focus();return pane;
 }
 function draft(){
  clearTimeout(delay);
  if(!h||(!dirty()&&!codeDirty))return true;
  if(!c||!activeDraft)return false;
  try{
   const used=new Set(doc().items.filter(x=>x.texture).map(x=>P.imagePath(x.texture)));
   const assets=[...c.assets.entries()].filter(([p])=>used.has(p)).map(([p,b])=>[p,encodeData(b)]);
   remember(activeDraft,{doc:doc(),at:Date.now(),code:codeDirty?invalid:undefined,assets});
   return true;
  }catch{notice(t('Storage full. Export a copy.'),true);return false}
 }
 function keepWork(next){
  if(draft()){next();return}
  const p=popup('Storage full. Export a copy.');
  notice('');
  btn(p,'Save',()=>{dismiss();return review()},'red','save');
  btn(p,'Cancel',dismiss);
  btn(p,'Discard draft',()=>{
   if(!confirm(t('Discard draft?')))return;
   forgetDraft();dismiss();next();
  });
 }
 function encodeData(b){let str='';for(let i=0;i<b.length;i+=16384)str+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(str)}
 function schedule(){clearTimeout(delay);delay=setTimeout(draft,450)}
 const dirty=()=>!!h&&JSON.stringify(doc())!==saved;
 function clear(){
  cancelAnimationFrame(padFrame);disposeInspector?.();disposeInspector=null;graph?.destroy();graph=null;
  canvas?.destroy();canvas=null;dismiss();main.replaceChildren();controls={};revision++;typing++;
 }
 function exit(){
  if(writing)return;
  if(overlay){dismiss();return}
  if(preview){togglePreview();return}
  keepWork(()=>{clear();abort.abort();clearTimeout(noticeTimer);P.dispose(c);dialog.close();host.remove();active=null});
 }
 active={exit,busy:()=>writing};dialog.oncancel=e=>{if(e.target!==e.currentTarget)return;e.preventDefault();exit()};
 window.addEventListener('pagehide',draft,{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)draft()},{signal});
 root.addEventListener('focusin',e=>{if(e.target.matches('input,select,textarea')){const field=e.target;setTimeout(()=>{if(field.isConnected)field.scrollIntoView({block:'nearest'})},120)}});
 dialog.showModal();notice(t('Reading project…'));
 function header(title='UI Designer'){
  const top=el(main,'div','','top');
  if(h)tool(top,'Interfaces','home',()=>leave(home)).dataset.guide='home';
  else{const img=el(top,'img');img.src='/img/superior.png';img.width=26;img.height=26}
  controls.title=el(top,'strong',title,'title');
  if(!h)el(top,'small',pr.displayName||pr.name,'muted');
  el(top,'div','','grow');
  return top;
 }
 function leave(fn){
  if(writing)return;
  if((dirty()||codeDirty)&&!confirm(t('Leave this design? A recovery copy stays on this device.')))return;
  keepWork(()=>{clear();h=null;invalid='';codeDirty=false;preview=false;focus=false;notice('');delete c.linkGenerated;fn()});
 }
 function home(){
  clear();screen='start';main.className='body start';
  const top=header();
  tool(top,'Tutorials','help',tutorials);tool(top,'Close','close',exit);
  const scroll=el(main,'div','','welcome'),p=el(scroll,'div','','intro');
  el(p,'small','SUPERIOR BRIDGE','eyebrow');
  el(p,'h1',t('What do you want to build?'));
  const actions=el(p,'div','','row wrap');
  btn(actions,'Create new interface',()=>gallery('new'),'red','plus');
  btn(actions,'Edit existing interface',browse,'','open');
  btn(actions,'Import interface',importer,'','file');
  btn(actions,'Community templates',()=>gallery('community'),'','layers');
  reserved.clear();
  for(const [key,restore] of drafts()){
   reserved.add(restore.doc.id);
   const r=el(p,'div','','banner');
   btn(r,'Resume draft',()=>{for(const [p,v] of restore.assets||[]){const b=Uint8Array.from(atob(v),x=>x.charCodeAt(0));if(!P.isPNG(b)||!ScriptFiles.valid(p)||!/^RP\/textures\/.+\.png$/.test(p))throw Error('Image unavailable');if(c.images.has(p))throw Error('Texture conflict');c.assets.set(p,b)}start(M.check(restore.doc),true,restore.code,key)},'','time');
   el(r,'span',restore.doc.name);tool(r,'Discard draft','close',()=>{if(confirm(t('Discard draft?'))){localStorage.removeItem(key);home()}});
  }
  const line=el(p,'div','','row');el(line,'h2',t('Start from template'));
  btn(line,'All templates',()=>gallery('all'),'flat','arrow');
  const grid=el(p,'div','','cards');
  for(const k of ['hud','settings','shop'])card(grid,k);
  const recent=el(p,'div','','row');el(recent,'h2',t('Recent interfaces'));
  btn(recent,'Private templates',()=>gallery('private'),'flat','layers');
  const ids=read(recents,[]);
  const sorted=c.library.slice().sort((a,b)=>ids.indexOf(b.doc.id)-ids.indexOf(a.doc.id));
  for(const {doc:d} of sorted.slice(0,12))btn(p,d.name+'  ·  '+d.path,()=>start(d),'line','file');
  if(!sorted.length)el(p,'p',t('Saved interfaces will appear here.'),'muted');
  if(awaitableHistory)btn(p,'Restore last save',restoreLast,'','undo');
 }
 let awaitableHistory;
 async function refresh(){
  const old=c;c=await P.scan(pr,signal);P.dispose(old);awaitableHistory=await DesignerJournal.history(pr);
 }
 async function restoreLast(){
  if(!confirm(t('Restore the backup from before your last save?')))return;
  writing=true;try{await DesignerJournal.undo(pr);await refresh();home();notice(t('Restored'))}finally{writing=false}
 }
 function sortedFiles(){return Object.keys(c.files).filter(P.supported).sort()}
 async function launchFile(path,id){
  const record=c.library.find(x=>x.doc.path===path);
  const d=record?.doc||await P.parse(c,path);start(d);
  if(id)choose([id],true);
 }
 function browse(){
  const p=popup('Edit existing interface'),q=input(p,'',()=>{},'search','Search');q.placeholder=t('Search');
  const list=el(p,'div');
  function render(){
   list.replaceChildren();
   const files=sortedFiles().filter(n=>n.toLowerCase().includes(q.value.toLowerCase()));
   if(!files.length)el(list,'p',t('No matching files'));
   for(const path of files)btn(list,path,()=>launchFile(path),'line','file');
  }
  q.oninput=render;render();
 }
 function picker(accept,fn){
  const f=el(dialog,'input');f.type='file';f.accept=accept;f.hidden=true;
  f.onchange=()=>{const file=f.files[0];f.remove();if(file)run(async()=>{if(file.size>ScriptFiles.limit.one)throw Error('File too large');await fn(file)})};f.click();
 }
 function importer(){
  picker('.json,.jsonc,.js,.ts',async file=>{
   const raw=ScriptFiles.decode(await file.arrayBuffer());
   if(file.name.endsWith('.sbui.json')){
    const obj=P.unpack(raw),images=new Map();
    if(obj.doc._import)throw Error('Only literal values are editable. Other code is preserved.');
    for(const [path,b64] of Object.entries(obj.resources||{})){
     if(typeof b64!=='string'||!ScriptFiles.valid(path)||!/^RP\/textures\/.+\.png$/.test(path)||!obj.doc.items.some(n=>n.texture&&P.imagePath(n.texture)===path))throw Error('Unsafe path');
     const bytes=Uint8Array.from(atob(b64),x=>x.charCodeAt(0));
     if(!P.isPNG(bytes))throw Error('Image unavailable');
     const old=c.images.get(path),prior=old?new Uint8Array(await (await old.getFile()).arrayBuffer()):c.assets.get(path);
     if(prior&&!DesignerJournal.same(prior,bytes))throw Error('Texture conflict');
     if(!prior)images.set(path,bytes);
    }
    for(const [path,b] of images)c.assets.set(path,b);
    return templateCopy(obj.doc);
   }
   const base=M.slug(file.name.replace(/\.[^.]+$/,'')),ext=file.name.split('.').pop().toLowerCase();
   const id=newId(base),path=(/^[jt]s$/.test(ext)?'BP/scripts/':'RP/ui/')+id+'.'+ext;
   const d=await P.parse(c,path,raw);d.id=id;start(d,true);
   notice(t('Imported as a copy. Review the code before saving.'));
  });
 }
 function newId(base){
  const used=new Set([...reserved,...c.library.map(o=>o.doc.id)]);
  for(const path of sortedFiles())used.add(ScriptFiles.base(path).split('.')[0]);
  return M.unique(base,used);
 }
 function templateCopy(template){
  if(template._import)throw Error('Only literal values are editable. Other code is preserved.');
  const d=M.copy(template),id=newId(d.id);
  d.path=(d.kind==='json'?'RP/ui/':'BP/scripts/')+id+'.'+d.path.split('.').pop();
  if(d.namespace==='sb_'+d.id)d.namespace='sb_'+id;
  d.id=id;start(d,true);
 }
 async function exportTemplate(){
  const d=M.copy(doc());
  if(d._import)delete d._import.before;
  const resources={};
  for(const n of d.items)if(n.texture){
   const path=P.imagePath(n.texture);
   if(resources[path]||!ScriptFiles.valid(path))continue;
   if(c.assets.has(path))resources[path]=encodeData(c.assets.get(path));
   else if(c.images.has(path)){
    const f=await c.images.get(path).getFile();
    if(f.size>ScriptFiles.limit.one)throw Error('File too large');
    const bytes=new Uint8Array(await f.arrayBuffer());
    if(P.isPNG(bytes))resources[path]=encodeData(bytes);
   }
   if(Object.values(resources).reduce((sum,b)=>sum+b.length,0)>ScriptFiles.limit.one)throw Error('File too large');
  }
  const out=P.archive(d,resources);
  if(new TextEncoder().encode(out).length>ScriptFiles.limit.one)throw Error('File too large');
  download(d.id+'.sbui.json',out);
 }
 function make(key){
  const id=newId(key),d=jsonKeys.includes(key)?SBJsonUI.preset(key==='blank'?'hud':key,id,lang):SBForms.template(key,id,lang,c);
  if(key==='blank'){d.items=d.items.slice(0,1);Object.assign(d.items[0],{x:0,y:0,w:'100%',h:'100%'});delete d.items[0].animation}
  d.name=t(templates[key][0]);starters.add(d);return d;
 }
 function card(p,key){
  const d=make(key),b=btn(p,d.name,()=>start(d,true),'sample');
  const shot=el(b,'div','','thumb '+(d.kind==='json'?'hud':key==='shop'?'shop':'form'));b.prepend(shot);
  const panel=el(shot,'div','','mini');
  if(d.kind==='json'){
   const image=el(panel,'img');image.src='/img/sb_gem.png';el(panel,'b',d.items.find(n=>n.text)?.text||d.name);el(panel,'i');
  }else{
   el(panel,'b',d.title);
   for(const n of d.items.filter(n=>n.text&&n.type!=='header').slice(0,3))el(panel,'i',n.text,n.type);
  }
  el(b,'small',t(templates[key][1]));
  el(b,'em',d.kind==='json'?'JSON UI · RP · '+t('Basic'):(d.kind==='ddui'?'DDUI':'Script API')+' · BP · '+d.uiVersion+' · '+t(key==='shop'?'Advanced':'Basic'));
  return b;
 }
 function gallery(which){
  const p=popup(which==='new'?'Create new interface':which==='private'?'Private templates':which==='community'?'Community templates':'All templates',true);
  if(which==='new'){
   el(p,'p',t('Use HUD for screen positions or a form for interactive controls.'));
   const row=el(p,'div','','row wrap');
   btn(row,'JSON UI',()=>start(make('blank'),true));btn(row,'DDUI',()=>start(make('ddui'),true));
   btn(row,'Script API',()=>start(make('form'),true));
   btn(row,'Inventory / Pause / Main menu',()=>{el(p,'p',t('Open an existing UI file. Native screens may ignore JSON changes. Use targeted modifications and test in game.'),'banner');btn(p,'Edit existing interface',browse)});
  }
  if(which==='community'){
   el(p,'p',t('Share a data template through the existing GitHub review. Inspect the files before saving.'));
   btn(p,'Import interface',importer,'','file');
   const link=el(p,'a',t('Community proposals'));link.href='https://github.com/mexux0711-cyber/Bridge-Movile/issues?q=UI+Designer';link.target='_blank';link.rel='noopener noreferrer';
   return;
  }
  const q=input(p,'',()=>{},'search','Search');q.placeholder=t('Search');
  const grid=el(p,'div','','cards');
  function draw(){
   grid.replaceChildren();
   const filter=s=>s.toLowerCase().includes(q.value.toLowerCase());
   if(which!=='private')for(const [k,v] of Object.entries(templates))if(filter(t(v[0])+' '+(jsonKeys.includes(k)?'JSON UI':'DDUI Script API')))card(grid,k);
   const saved=read(savedTemplates,[]);
   for(const d of saved.filter(o=>filter(o.name))){
    const row=el(grid,'div','','sample');btn(row,d.name,()=>templateCopy(M.check(d)),'','layers');
    btn(row,'Remove',()=>{remember(savedTemplates,saved.filter(x=>x.id!==d.id));draw()});
   }
   if(!grid.childElementCount)el(grid,'p',t('No matching files'));
  }
  q.oninput=draw;draw();
 }
 function start(d,isNew=false,code,key){
  activeDraft=key||draftKey+'.item.'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  starter=starters.has(d)&&d.kind!=='json';delete c.linkGenerated;
  clear();notice('');screen='design';mode='Design';tab='Library';bottom='';preview=false;focus=false;
  h=M.history(d);saved=isNew?'':JSON.stringify(d);invalid=code??'';codeDirty=code!==undefined;
  if(codeDirty)mode='Split';
  ids=d.items.length?[d.items.find(x=>x.type==='button'||x.type==='label'&&!x.bind)?.id||d.items[0].id]:[];
  profile=matchMedia('(max-width:650px) and (orientation:portrait)').matches?1:d.kind==='json'?0:1;
  state={};editor();if(isNew)schedule();
 }
 function selected(){return doc()?.items.find(x=>x.id===ids[0])}
 function choose(next,reveal=false){
  ids=next;paint();inspect();
  for(const row of controls.library.querySelectorAll('[data-item]')){
   const on=ids.includes(row.dataset.item);row.classList.toggle('on',on);
   if(on&&tab==='Layers')row.scrollIntoView({block:'nearest'});
  }
  if(reveal&&ids[0])canvas.reveal(ids[0]);
  if(bottom)renderBottom();
 }
 function change(fn,selection){
  if(codeDirty||preview||writing)return notice(t('Finish editing the code or leave preview first.'),true);
  const next=M.copy(doc());fn(next);
  if(h.commit(next)){if(selection)ids=typeof selection==='function'?selection():selection;changed()}
 }
 function changed(){
  ids=ids.filter(id=>doc().items.some(n=>n.id===id));revision++;
  if(dirty())schedule();else forgetDraft();
  paint();library();inspect();renderBottom();writeCode();renderTools();
  controls.title.textContent=doc().name+(dirty()?' •':'');
 }
 function update(id,values){change(d=>Object.assign(d.items.find(x=>x.id===id),values))}
 function flip(key){const item=selected();if(item)update(item.id,{[key]:!item[key]})}
 function move(direction){
  const n=selected();if(!M.mutable(n))return;
  const siblings=doc().items.filter(x=>x.parent===n.parent),at=siblings.indexOf(n);
  if(!siblings[at+direction])return;
  change(d=>M.move(d,[n.id],n.parent||null,siblings[at+(direction>0?2:-1)]?.id,id=>canvas.rect(id)));
 }
 function remove(){
  const {all}=M.selection(doc(),ids);
  if(doc().items.some(n=>all.has(n.id)&&!M.mutable(n)))throw Error('Protected control');
  change(d=>d.items=d.items.filter(n=>!all.has(n.id)),[]);
 }
 function paste(what=clip,parent=selected()?.parent||null){
  if(!what)return;
  let next;change(d=>{next=M.paste(d,what,parent)},()=>next);
 }
 function duplicate(){paste(M.snippet(doc(),ids))}
 function group(){
  let id;change(d=>{id=M.group(d,ids,k=>canvas.rect(k))},()=>[id]);
 }
 function storeComponent(){
  const content=M.snippet(doc(),ids),p=popup('Create component'),n=input(p,selected()?.name||selected()?.id,()=>{},'text','Name');
  btn(p,'Save component',()=>{
   const key=M.slug(n.value),list=read(slot,[]).filter(o=>o.id!==key);
   remember(slot,[{id:key,kind:doc().kind,name:n.value,content},...list].slice(0,60));dismiss();library();
  },'red');
 }
 function instance(o){
  let selection;
  change(d=>{
   const index=d.items.length;selection=M.paste(d,o.content,selected()?.parent||null);
   d.items.slice(index).forEach((x,i)=>{x.prefab={id:o.id,key:i,base:M.copy(o.content.items[i])}});
  },()=>selection);
 }
 function propagate(o){
  const changes=[];
  for(const n of doc().items){
   if(n.prefab?.id!==o.id||!M.mutable(n))continue;
   const src=o.content.items[n.prefab.key];if(!src||src.type!==n.type)continue;
   const patch={};
   for(const k of ['text','texture','color','value','w','h','visible','enabled','alpha','message','price','amount','animation','extra']){
    if(JSON.stringify(n[k])===JSON.stringify(n.prefab.base[k])&&JSON.stringify(n[k])!==JSON.stringify(src[k]))patch[k]=src[k];
   }
   if(Object.keys(patch).length)changes.push({id:n.id,patch,src});
  }
  const p=popup('Update instances');el(p,'pre',changes.length?JSON.stringify(changes.map(x=>({id:x.id,patch:x.patch})),null,2):t('No changes'));
  if(changes.length)btn(p,'Apply',()=>{change(d=>{for(const {id,patch,src} of changes){
   const n=d.items.find(x=>x.id===id);Object.assign(n,patch);n.prefab.base=M.copy(src);
  }});dismiss()},'red');
 }
 function contextual(id){
  if(preview)return;
  if(id&&!ids.includes(id))choose([id]);
  const n=selected(),p=popup(n?.name||n?.id||'Controls'),row=el(p,'div','','row wrap');
  const act=(title,fn)=>btn(row,title,()=>{dismiss();fn()});
  if(n){
   act('Inspector',()=>panel('right'));act(n.hidden?'Show':'Hide',()=>flip('hidden'));act(n.locked?'Unlock':'Lock',()=>flip('locked'));
   if(M.mutable(n)&&!doc()._import&&!doc().readOnly){
    act('Copy',()=>clip=M.snippet(doc(),ids));act('Duplicate',duplicate);
    if(doc().kind==='json'&&ids.length>1)act('Group',group);
    act('Move up',()=>move(-1));act('Move down',()=>move(1));
    act('Create component',storeComponent);act('Delete',remove);
   }
  }
  if(clip)act('Paste',()=>paste());
 }
 const types=['label','image','panel','stack_panel','grid','button','toggle','slider','input_panel','edit_box'];
 function insert(type,x,y){
  const d=doc(),json=d.kind==='json';
  if(d._import||d.readOnly)throw Error('Only literal values are editable. Other code is preserved.');
  if(json&&['meter','level','gem'].includes(type)){
   const parts=SBJsonUI.preset('hud','reference',lang),sample=M.snippet(parts,type==='meter'?['track','meter']:[type]);
   const parent=d.items.find(n=>n.id===selected()?.parent)||d.items.find(n=>!n.parent&&M.canContain(n));
   let created;
   change(d=>{
    let i=d.items.length;created=M.paste(d,sample,parent?.id||null,0);
    for(const n of d.items.slice(i)){n.x=x??8;n.y=y??8;n.layer=i++}
   },()=>created);panel('right');return;
  }
  if(!(json?types:SBForms.types(d)).includes(type))throw Error('Unsupported control');
  const id=M.unique(type,new Set(d.items.map(n=>n.id)));
  let item;
  if(json){
   const parent=[selected(),d.items.find(n=>n.id===selected()?.parent),...d.items.filter(n=>!n.parent)].find(n=>M.mutable(n)&&M.canContain(n));
   const box=parent&&canvas.rect(parent.id);
   item={id,name:id,type,parent:parent?.id||null,from:'top_left',to:'top_left',x:x==null?8:Math.round(x-(box?.x||0)),y:y==null?8:Math.round(y-(box?.y||0)),w:96,h:24,layer:d.items.length+1,alpha:1,visible:true,enabled:true};
   if(type==='image')Object.assign(item,{texture:'textures/ui/sb_gem',w:24,h:24});
   if(type==='label')Object.assign(item,{text:t('Label'),color:'#ffffff'});
   if(type==='stack_panel')item.orientation='vertical';
   if(type==='grid')item.extra={grid_dimensions:[2,2]};
  }else item=SBForms.control(type,id,lang);
  change(d=>d.items.push(item),[id]);panel('right');canvas.reveal(id);
 }
 function panel(which){
  if(which==='right'){right=true;main.classList.remove('no-right')}
  if(which==='Library'||which==='Layers'||which==='Textures'){tab=which;main.classList.remove('no-left');library()}
  main.dataset.panel=which;
 }
 function library(){
  const p=controls.library;if(!p)return;
  const last=p.scrollTop;p.replaceChildren();
  const head=el(p,'div','','row dock');
  for(const [name,sym] of [['Library','plus'],['Layers','layers'],['Textures','image']])tool(head,name,sym,()=>panel(name),tab===name);
  el(head,'strong',t(tab));tool(head,'Collapse','close',()=>{panel('none');main.classList.add('no-left');renderTools()});
  const q=input(p,'',()=>{},'search','Search');q.placeholder=t('Search');
  const list=el(p,'div','','list'),d=doc(),json=d.kind==='json';
  function draw(){
   list.replaceChildren();
   const filter=s=>String(s).toLowerCase().includes(q.value.toLowerCase());
   if(tab==='Layers'){
    const {children,order}=M.tree(d),skip=new Set();
    const rows=order.filter(({n})=>{
     if(skip.has(n.parent)){skip.add(n.id);return false}
     if(!q.value&&collapsed.has(n.id))skip.add(n.id);
     return filter([n.name,n.id,n.text,n.type].join(' '));
    });
    let shown=0;
    function batch(){
     const last=Math.min(shown+120,rows.length);
     for(;shown<last;shown++){
      const {n,depth}=rows[shown],row=el(list,'div','','layer'+(ids.includes(n.id)?' on':''));
      row.style.paddingLeft=Math.min(60,depth*11)+'px';row.dataset.item=n.id;row.draggable=!n.readOnly;
      if(children.has(n.id))btn(row,collapsed.has(n.id)?'▸':'▾',()=>{if(collapsed.has(n.id))collapsed.delete(n.id);else collapsed.add(n.id);draw()},'flat');
      const b=btn(row,n.name||n.id,e=>choose(e.shiftKey||multi?[...new Set([...ids,n.id])]:[n.id],true),'flat',n.type);
      b.title=n.type+' · '+(n.text||'');
      if(n.locked||n.hidden||n.readOnly)el(row,'small',n.hidden?'◌':'◆');
      tool(row,'More','more',()=>contextual(n.id));
      row.oncontextmenu=e=>{e.preventDefault();contextual(n.id)};
      row.ondragstart=e=>e.dataTransfer.setData('application/x-sb-layer',n.id);
      row.ondragover=e=>e.preventDefault();
      row.ondrop=e=>{
       e.preventDefault();const id=e.dataTransfer.getData('application/x-sb-layer');
       if(!id||id===n.id)return;
       const nest=json&&M.canContain(n)&&e.clientY>row.getBoundingClientRect().top+12;
       run(()=>change(d=>M.move(d,[id],nest?n.id:n.parent||null,nest?null:n.id,k=>canvas.rect(k))));
      };
     }
     if(shown<rows.length)btn(list,'Show more',(e,b)=>{b.remove();batch()});
    }
    batch();
   }else if(tab==='Textures'){
    btn(list,'Import PNG',importPNG,'line','plus');btn(list,'Draw texture',()=>drawTexture(),'line','image');
    const paths=[...new Set([...c.images.keys(),...c.assets.keys(),'RP/textures/ui/sb_gem.png','RP/textures/ui/sb_pixel.png'])].filter(filter);
    let start=0;
    function batch(){
     for(const path of paths.slice(start,start+36)){
      const key=path.slice(3,-4),row=btn(list,ScriptFiles.base(path),()=>{
       const n=selected();
       if((n?.type==='image'||n?.type==='button'&&doc().kind!=='json'&&advanced)&&M.mutable(n))update(n.id,{texture:key});
       else notice(t('Select an image first'));
      },'texture');
      row.title=path;const img=el(row,'img');row.prepend(img);
      P.texture(c,key).then(url=>{if(url&&img.isConnected)img.src=url}).catch(error);
     }
     start+=36;if(start<paths.length)btn(list,'Show more',(e,b)=>{b.remove();batch()});
    }
    batch();
   }else{
    if(d._import||d.readOnly){
     el(list,'p',t('Only literal values are editable. Other code is preserved.'),'hint');
     btn(list,'Code',()=>switchMode('Code'));btn(list,'Layers',()=>panel('Layers'));return;
    }
    const display={meter:'Progress bar',level:'Player level',gem:'Icon'};
    const available=json?[...types,...Object.keys(display)]:SBForms.types(d);
    const favorites=new Set(read('sb.ui.favorites',[]));
    const groups={Basic:['label','header','divider','image','spacer'],Interactive:['button','toggle','textField','edit_box','slider','dropdown','closeButton','multiButtonRow'],Layout:['panel','stack_panel','grid','input_panel'],Display:Object.keys(display)};
    for(const [label,set] of Object.entries({Favorites:[...favorites],...groups})){
     const show=set.filter(k=>available.includes(k)&&filter(t(display[k]||k)+' '+k));if(!show.length)continue;
     el(list,'h3',t(label));
     for(const type of show){
      const row=el(list,'div','','part');
      const b=btn(row,display[type]||type,()=>insert(type),'flat',type);b.draggable=true;
      b.ondragstart=e=>e.dataTransfer.setData('application/x-sb-ui',type);
      b.title=t(display[type]||type)+' · '+(json?'JSON UI':d.form)+' · '+t('Drag or tap to add');
      btn(row,favorites.has(type)?'★':'☆',()=>{if(favorites.has(type))favorites.delete(type);else favorites.add(type);remember('sb.ui.favorites',[...favorites]);draw()},'flat fav');
     }
    }
    const custom=read(slot,[]).filter(o=>o.kind===d.kind&&filter(o.name));
    if(custom.length)el(list,'h3',t('My components'));
    for(const o of custom){
     const row=el(list,'div','','part');btn(row,o.name,()=>instance(o),'flat','layers');tool(row,'Update instances','sync',()=>propagate(o));
    }
   }
  }
  q.oninput=draw;draw();p.scrollTop=last;
 }
 async function addPNG(name,b){
  if(!P.isPNG(b))throw Error('Image unavailable');
  const p='RP/textures/ui/'+M.unique(name,new Set([...c.images.keys(),...c.assets.keys()].map(k=>ScriptFiles.base(k).slice(0,-4))))+'.png';
  c.assets.set(p,b);c.files[p]=null;const n=selected();if(n?.type==='image'&&M.mutable(n))update(n.id,{texture:p.slice(3,-4)});library();
 }
 function importPNG(){picker('.png',async f=>addPNG(f.name.slice(0,-4),new Uint8Array(await f.arrayBuffer())))}
 function drawTexture(){
  const p=popup('Draw texture'),o={};
  const paint=()=>{
   p.replaceChildren();
   MobileArt.render({main:p,el,button:(p,s,fn,cls)=>btn(p,s,fn,cls),o,k:'item',redraw:paint});
   btn(p,'Use texture',async()=>{await addPNG('drawing',MobileArt.png(o,'item'));dismiss()},'red');
  };paint();
 }
 function settings(){
  const p=popup('View options');
  function line(label){const row=el(p,'label','','field');el(row,'span',t(label));return row}
  const size=()=>{paint();canvas.fit()};
  const num=(key,val,fn,min,max,step=1)=>input(line(key),val,v=>{fn(Math.min(max,Math.max(min,v)));size()},'number',key,{min,max,step});
  num('Grid',grid,v=>grid=v,0,64);input(line('Snap'),snap,v=>{snap=v;paint()},'checkbox','Snap');
  num('Safe area',safe,v=>safe=v,0,50);num('GUI scale',scale,v=>scale=v,0.5,3,0.25);
  num('Width',custom[0],v=>{custom[0]=v;profile=7;renderTools()},120,2400);
  num('Height',custom[1],v=>{custom[1]=v;profile=7;renderTools()},100,1600);
  btn(p,'Full screen',()=>{focus=!focus;main.classList.toggle('focus',focus);dismiss();size()});
  btn(p,'Switch panels',()=>{main.classList.toggle('swap');dismiss()});
 }
 function dimensions(){
  const [w,h]=profile===7?custom:profiles[profile].slice(1);
  return {width:Math.round(w/scale),height:Math.round(h/scale)};
 }
 function paint(){
  if(!canvas)return;
  const d=doc(),p=d.kind!=='json'?SBForms.preview(d,preview?state:SBForms.simulate(d,{})):d;
  const dims=dimensions();
  Object.assign(c,dims);
  canvas.render(p,{...dims,selected:ids,preview,safe,grid:preview||d.kind!=='json'?0:grid,snap,pan,multiple:multi,pocket:profile===1||profile===2,values});
  if(controls.size)controls.size.textContent=dims.width+' × '+dims.height+'  ·  '+Math.round(zoom*100)+'%';
  const pending=new Set();
  for(const n of d.items)if(n.texture&&!c.urls.has(P.imagePath(n.texture))&&!c.missing?.has(n.texture))pending.add(n.texture);
  if(pending.size){
   const ctx=c;c.missing??=new Set();
   for(const key of pending)c.missing.add(key);
   Promise.all([...pending].map(k=>P.texture(c,k))).then(urls=>{if(c===ctx&&urls.some(Boolean)&&canvas)paint()}).catch(error);
  }
 }
 function inspect(){
  disposeInspector?.();disposeInspector=null;
  const p=controls.inspector;if(!p)return;
  const scroll=p.scrollTop;p.replaceChildren();
  const row=el(p,'div','','dock row');el(row,'strong',t(preview?'Simulation':'Inspector'));el(row,'div','','grow');
  tool(row,'Collapse','close',()=>{right=false;main.dataset.panel='none';main.classList.add('no-right');renderTools()});
  if(preview){simulation(p);return}
  disposeInspector=SBInspector({p,doc:doc(),item:selected(),advanced,ctx:c,canvas,ids,el,btn,input,select,tool,popup,dismiss,update,change,t,error,notice,panel,contextual,
   action:showBottom,move,dimensions,writeCode,choose,render:inspect,mode:()=>switchMode('Code')});
  p.scrollTop=scroll;
 }
 function simulation(p){
  el(p,'p',t('Approximation only. Test in Minecraft.'),'hint');
  const field=(label,v,fn,type='text',atts={})=>{const row=el(p,'label','','field');el(row,'span',t(label));return input(row,v,fn,type,label,atts)};
  if(doc().kind==='json'){
   for(const [key,label] of SBJsonUI.bindingOptions('panel').map(([k,,l])=>[k,l]))field(label,values[key],v=>{values[key]=v;paint()},'checkbox');
   for(const [key,name] of [['#exp_progress','Experience'],['#level_number','Level'],['#hud_title_text_string','Title']]){
    const f=field(name,values[key],v=>{values[key]=v;paint()},key==='#exp_progress'?'range':key==='#level_number'?'number':'text',{min:0,max:key==='#exp_progress'?1:999,step:key==='#exp_progress'?0.01:1});
    if(f.type==='range')f.oninput=f.onchange;
   }
  }else{
   const scores=new Set(['coins',...doc().items.map(n=>n.objective).filter(Boolean)]);
   for(const key of scores)field(key,state.scores?.[key]??0,v=>{state.scores={...state.scores,[key]:v};paint()},'number');
   for(const msg of (state.messages||[]).slice(-10))el(p,'p',String(msg),'hint');
   if(state.closed)el(p,'strong',t('Closed'));
   if(state.inventory)el(p,'pre',JSON.stringify(state.inventory,null,1));
  }
  btn(p,'Restart',()=>{state=doc().kind==='json'?{}:SBForms.simulate(doc(),{});paint();inspect();canvas.play()},'line','play');
 }
 function interact(id,value){
  if(!preview||doc().kind==='json'||state.closed)return;
  run(()=>{state=SBForms.simulate(doc(),state,id,value);paint();inspect();if(state.messages?.length)notice(String(state.messages.at(-1)))});
 }
 function togglePreview(){
  if(codeDirty)return notice(t('Check the code first'),true);
  preview=!preview;mode='Design';bottom='';pan=false;
  if(preview&&doc().kind!=='json')state=SBForms.simulate(doc(),{});
  editor();if(preview)canvas.play();
 }
 function renderTools(){
  const p=controls.toolbar;p.replaceChildren();
  if(!preview){
   if(main.classList.contains('no-left'))tool(p,'Library','layers',()=>{panel('Library');renderTools()});
   if(main.classList.contains('no-right'))tool(p,'Inspector','inspect',()=>{panel('right');renderTools()});
   for(const [key,enabled] of [['Undo',h.undoable],['Redo',h.redoable]]){
    tool(p,key,key.toLowerCase(),()=>history(key)).disabled=!enabled||codeDirty;
   }
   for(const m of ['Design','Split','Code'])btn(p,m,()=>switchMode(m),mode===m?'on':'flat');
  }
  if(mode!=='Code'){
   select(p,'Screen',profiles.map(([name],i)=>[i,t(name)]),profile,v=>{profile=+v;paint();canvas.fit()});
   tool(p,'View options','inspect',settings);
   tool(p,'Zoom out','zoom',()=>canvas.zoom(zoom/1.2));
   tool(p,'Fit','fit',()=>canvas.fit());
   tool(p,'Zoom in','plus',()=>canvas.zoom(zoom*1.2));
  }
  if(!preview){
   if(doc().kind==='json'){
    btn(p,'Pan',()=>{pan=!pan;paint();renderTools()},pan?'on':'flat');
    select(p,'Align',[['',t('Align')],...['left','centerX','right','top','centerY','bottom','distributeX','distributeY']],'',v=>{if(v)canvas.align(v);renderTools()});
   }
   btn(p,'Multiple',()=>{multi=!multi;paint();renderTools()},multi?'on':'flat');
   if(ids.length>1&&doc().kind==='json')btn(p,'Group',group);
   tool(p,'More','more',()=>contextual(ids[0]));
  }
 }
 function history(key){
  if(preview||codeDirty)return;
  if(key==='Undo')h.undo();else h.redo();changed();
 }
 function showBottom(which){
  bottom=bottom===which?'':which;renderBottom();
 }
 function renderBottom(){
  graph?.destroy();graph=null;
  const dock=controls.bottom;if(!dock)return;dock.replaceChildren();
  main.classList.toggle('expanded',!!bottom);
  const tabs=el(dock,'div','','row dock');
  if(doc().kind==='json')btn(tabs,'Timeline',()=>showBottom('Timeline'),bottom==='Timeline'?'on':'flat','time');
  else btn(tabs,'Nodes',()=>showBottom('Nodes'),bottom==='Nodes'?'on':'flat','tree');
  btn(tabs,'Diagnostics',()=>showBottom('Diagnostics'),bottom==='Diagnostics'?'on':'flat','check');
  if(preview&&!matchMedia('(max-width:850px),(max-height:530px)').matches)btn(tabs,'Simulation',()=>panel('right'),'flat','inspect');
  el(tabs,'div','','grow');
  controls.size=el(tabs,'small',controls.size?.textContent||dimensions().width+' × '+dimensions().height+'  ·  '+Math.round(zoom*100)+'%','muted');
  if(!bottom)return;
  tool(tabs,'Collapse','close',()=>showBottom(bottom));
  const p=el(dock,'div','','console');
  if(bottom==='Diagnostics'){
   try{issues=M.issues(doc(),c,k=>canvas.rect(k))}catch(e){issues=[{severity:'error',message:e.message}]}
   for(const issue of issues){
    const row=el(p,'div','','row issue '+issue.severity);
    el(row,'span',t(issue.severity)+' · '+t(issue.message));
    if(issue.code==='registration'&&doc().kind==='json'&&doc().path.endsWith('.json'))btn(row,'Fix registration',()=>change(d=>d.register=true));
    if(issue.id)btn(row,'Locate',()=>{choose([issue.id],true);panel('right')},'flat','inspect');
    btn(row,'Code',()=>switchMode('Code'),'flat','code');
   }
   if(!issues.length)el(p,'p',t('No issues found in these checks.'),'hint');
   btn(p,'Project Diagnostics',()=>handoff(()=>QualityUI.open(pr,0)),'flat','check');
   btn(p,'Content Log Analyzer',()=>handoff(()=>QualityUI.open(pr,1)),'flat','file');
  }else if(bottom==='Timeline'){
   const row=el(p,'div','','row');tool(row,'Play','play',()=>canvas.play());
   btn(row,'Pause',()=>canvas.pause());btn(row,'Restart',()=>{canvas.seek(0);canvas.play()});
   const bar=input(row,0,v=>canvas.seek(v),'range','Time',{max:canvas.duration()||1,min:0,step:0.01});
   bar.oninput=bar.onchange;controls.time=bar;controls.clock=el(row,'small','0 s');
   for(const n of doc().items.filter(x=>x.animation)){
    const line=btn(p,(n.name||n.id)+'  ·  '+t(n.animation.type),()=>{choose([n.id],true);panel('right')},'line','time');
    const track=el(line,'i','','track');track.style.width=Math.min(85,85*(n.animation.duration||1)/(canvas.duration()||1))+'%';
   }
  }else if(bottom==='Nodes'){
   const n=selected();
   if((!n&&doc().form!=='CustomForm')||!globalThis.SBActionBoard)return el(p,'p',t('Select a button or input first.'));
   graph=SBActionBoard.mount({parent:p,doc:doc(),item:n,change,notice,t,el,btn,popup,dismiss,input,select,edit:key=>{
    panel('right');
    const field=controls.inspector.querySelector('[data-prop="'+key+'"]');
    if(field){const box=field.closest('details');if(box)box.open=true;field.focus();field.scrollIntoView({block:'nearest'})}
   }});
  }
 }
 function resize(handle,kind){
  handle.onpointerdown=e=>{
   handle.setPointerCapture(e.pointerId);const start=e.clientX,side=kind==='--right'?controls.inspector:controls.library,w=side.offsetWidth;
   handle.onpointermove=ev=>{
    const v=kind==='--bottom'?dialog.getBoundingClientRect().bottom-ev.clientY:w+(ev.clientX-start)*(kind==='--right'?-1:1)*(main.classList.contains('swap')?-1:1);
    main.style.setProperty(kind,Math.round(Math.min(kind==='--bottom'?dialog.clientHeight*0.65:dialog.clientWidth*.36,Math.max(145,v)))+'px');
   };
   handle.onlostpointercapture=()=>handle.onpointermove=null;
  };
 }
 function editor(){
  clear();screen='design';main.className='body editing'+(preview?' playing':'')+(focus?' focus':'');
  main.dataset.mode=mode;main.dataset.panel='';const d=doc();
  const top=header(d.name+(dirty()?' •':''));
  btn(top,advanced?'Advanced':'Simple',()=>{advanced=!advanced;remember('sb.ui.advanced',advanced);editor()},'flat level');
  btn(top,preview?'Stop':'Preview',togglePreview,'accent run',preview?'stop':'play');
  if(!preview)btn(top,'Save',review,'red save','save').dataset.guide='save';
  tool(top,'Menu','more',menu);tool(top,'Close','close',exit);
  controls.toolbar=el(main,'div','','toolbar');
  const work=el(main,'section','','work');
  controls.library=el(work,'aside','','library');controls.library.dataset.guide='library';
  resize(el(work,'div','','grip left'),'--left');
  const center=el(work,'section','','center');
  controls.surface=el(center,'div','','surface');controls.code=el(center,'div','','codepane');
  resize(el(work,'div','','grip right'),'--right');
  controls.inspector=el(work,'aside','','inspector');controls.inspector.dataset.guide='inspector';
  const dock=el(main,'div','','bottom');resize(el(dock,'div','','grip vertical'),'--bottom');
  controls.bottom=el(dock,'div','','bottomBody');
  const foot=el(main,'div','','foot');
  for(const [key,name,sym] of [['Library','Library','plus'],['Layers','Layers','layers'],['Textures','Textures','image'],['right',preview?'Simulation':'Inspector','inspect']]){
   if(preview&&key!=='right')continue;
   btn(foot,name,()=>panel(main.dataset.panel===key?'':key),'flat',sym);
  }
  canvas=SBCanvas.create(controls.surface,{t,select:next=>choose(next),context:contextual,drop:insert,interact,
   texture:path=>c.urls.get(P.imagePath(path))||'',inspect:id=>{choose([id]);panel('right')},
   change:next=>run(()=>{
    if(codeDirty||preview||writing||doc()._import||doc().readOnly)return;
    if(next.kind!=='json'){
     // A form drag only changes order. Do not bake simulated values into its source.
     const real=new Map(doc().items.map(n=>[n.id,n]));
     next={...doc(),items:next.items.map(n=>real.get(n.id))};
    }
    if(h.commit(next))changed();
   }),
   zoom:v=>{zoom=v;if(controls.size)controls.size.textContent=dimensions().width+' × '+dimensions().height+'  ·  '+Math.round(zoom*100)+'%'},
   time:(pos,span)=>{if(controls.time){controls.time.max=span||1;controls.time.value=pos;controls.clock.textContent=pos.toFixed(2)+' s'}}
  });
  renderTools();library();paint();inspect();renderBottom();writeCode();
  requestAnimationFrame(()=>canvas?.fit());
  if(preview&&doc().kind!=='json'&&navigator.getGamepads)controller();
 }
 function controller(){
  let held=new Set();
  const tick=()=>{
   if(!preview||signal.aborted)return;
   padFrame=requestAnimationFrame(tick);
   if(document.hidden||overlay||state.closed)return;
   let pad;
   try{pad=Array.from(navigator.getGamepads()).find(p=>p?.mapping==='standard')}catch{return}
   if(!pad)return;
   const down=new Set();
   for(const k of [0,1,12,13,14,15])if(pad.buttons[k]?.pressed)down.add(k);
   const pressed=k=>down.has(k)&&!held.has(k);
   if(pressed(1)){togglePreview();return}
   const fields=[...controls.surface.querySelectorAll('button,input,select')].filter(x=>!x.disabled&&x.getClientRects().length);
   if(fields.length){
    const i=fields.indexOf(root.activeElement),dir=pressed(12)?-1:pressed(13)?1:0;
    if(dir||i<0&&pressed(0))fields[i<0?0:(i+fields.length+dir)%fields.length].focus();
    else if(i>=0){
     const f=fields[i],delta=pressed(14)?-1:pressed(15)?1:0;
     if(pressed(0))f.click();
     if(delta&&f.matches('input[type=range],select')){
      if(f.type==='range')delta<0?f.stepDown():f.stepUp();
      else f.selectedIndex=Math.max(0,Math.min(f.options.length-1,f.selectedIndex+delta));
      for(const type of ['input','change'])f.dispatchEvent(new Event(type,{bubbles:true}));
     }
    }
   }
   held=down;
  };
  padFrame=requestAnimationFrame(tick);
 }
 function switchMode(m){
  if(m==='Design'&&codeDirty)return notice(t('Check the code first'),true);
  mode=m;editor();
 }
 function highlight(raw,pre){
  pre.replaceChildren();
  if(raw.length>110000){pre.textContent=raw;return}
  const regex=/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|\b(?:true|false|null|return|function|import|const|export|new|if|else|let|await|async)\b|-?\b\d+(?:\.\d+)?/g;
  let prev=0;
  for(const m of raw.matchAll(regex)){
   pre.append(raw.slice(prev,m.index));
   const cls=m[0][0]==='/'?'comment':/^["']/.test(m[0])?(/^\s*:/.test(raw.slice(m.index+m[0].length,m.index+m[0].length+12))?'property':'literal'):'value';
   el(pre,'span',m[0],cls);prev=m.index+m[0].length;
  }
  pre.append(raw.slice(prev)+'\n');
 }
 function writeCode(){
  if(mode==='Design')return;
  const p=controls.code;p.replaceChildren();
  const line=el(p,'div','','row');el(line,'code',doc().path,'title');
  btn(line,'Revert',()=>{invalid='';typing++;codeDirty=false;writeCode();notice('')},'flat');
  const area=el(p,'div','','source'),pre=el(area,'pre'),ta=el(area,'textarea');
  ta.spellcheck=false;ta.wrap='off';ta.setAttribute('aria-label',t('Code'));
  ta.autocapitalize='off';ta.autocomplete='off';
  let source=doc().source||'';
  try{source=P.generate(doc(),c).source||source}catch(e){error(e)}
  ta.value=codeDirty?invalid:source;highlight(ta.value,pre);
  const suggest=el(p,'div','','suggest');
  ta.onscroll=()=>{pre.scrollTop=ta.scrollTop;pre.scrollLeft=ta.scrollLeft};
  const complete=()=>{
   const left=ta.value.slice(0,ta.selectionStart),prefix=left.match(/[a-zA-Z_]+$/)?.[0]||'';
   suggest.replaceChildren();if(prefix.length<2)return;
   const keys=doc().kind==='json'?['namespace','offset','size','anchor_from','anchor_to','bindings','binding_name','controls','type','text','texture','visible','enabled','alpha','layer','color','anims','modifications','variables']:SBForms.types(doc());
   for(const k of keys.filter(x=>x.startsWith(prefix)&&x!==prefix).slice(0,4))btn(suggest,k,()=>{ta.setRangeText(k,ta.selectionStart-prefix.length,ta.selectionStart,'end');ta.focus();ta.oninput()},'flat');
  };
  ta.oninput=()=>{
   invalid=ta.value;codeDirty=true;highlight(ta.value,pre);ta.onscroll();complete();schedule();
   const token=++typing;
   setTimeout(async()=>{
    if(token!==typing||!ta.isConnected)return;
    try{
     const before=doc();
     if(starter&&!(before.path in c.files))c.linkGenerated=before.path;
     const d=await P.parse(c,before.path,ta.value);
     if(token!==typing||!ta.isConnected)return;
     d.id=before.id;d.name=before.name;
     if(d.kind==='json'){d.mount=before.mount;d.register=before.register;d.globals=before.globals}
     if(!d.items.length&&before.items.length&&(!before.readOnly||!d.readOnly))throw Error('No editable controls');
     if(d.kind==='json'&&SBJsonUI.validate(d,c).some(q=>q.severity==='error'))throw Error('Check the file');
     if(d.kind!=='json'&&d._import&&!before._import&&!before.source&&c.files[d.path]===undefined){
      notice(t('Imported script. Review its behavior before running it in Minecraft.'),true);
     }
     if(d.kind!=='json'&&starter&&d._import&&!(d.path in c.files)){
      c.linkGenerated=d.path;d.uiVersion=before.uiVersion;d.locale=before.locale;d.manual=true;
     }else if(d.kind!=='json'&&(before.manual||!before.source&&ta.value!==source)){
      // Imported scripts are always preserved. Switching to source editing is explicit.
      d.manual=true;
     }
     h.commit(d);invalid='';codeDirty=false;revision++;paint();library();inspect();renderBottom();renderTools();schedule();notice(t('Updated preview'));
    }catch(e){if(token===typing)notice(t('Last valid preview')+' · '+e.message,true)}
   },480);
  };
  ta.onmouseup=()=>{
   const n=doc().items.filter(i=>i.range&&i.range[0]<=ta.selectionStart&&i.range[1]>=ta.selectionStart).at(-1);
   if(n)choose([n.id],true);
  };
  const target=selected(),i=target?.range?.[0]??(target?ta.value.indexOf('"'+(target.name||target.id)+'"'):-1);
  if(i>=0){ta.setSelectionRange(i,Math.min(i+24,ta.value.length));ta.scrollTop=Math.max(0,(ta.value.slice(0,i).split('\n').length-4)*19);ta.onscroll()}
 }
 function menu(){
  const p=popup('Interface');
  if(!doc()._import)btn(p,'Save private template',()=>{const list=read(savedTemplates,[]);remember(savedTemplates,[doc(),...list.filter(x=>x.id!==doc().id)].slice(0,60));dismiss();notice(t('Saved'))},'line','layers');
  if(!doc()._import)btn(p,'Export template',exportTemplate,'line','file');
  btn(p,'Export code',()=>download(ScriptFiles.base(doc().path),P.generate(doc(),c).source),'line','code');
  if(!doc()._import)btn(p,'Share a template',()=>{
   const q=popup('Share a template');
   el(q,'p',t('Export the template, remove personal data and review it on GitHub before submitting.'));
   btn(q,'Export template',exportTemplate);
   const a=el(q,'a',t('Community proposals'));a.href='https://github.com/mexux0711-cyber/Bridge-Movile/issues/new?title='+encodeURIComponent('[UI Designer] '+doc().name);a.target='_blank';a.rel='noopener noreferrer';
  },'line','layers');
  btn(p,'Live Sync',()=>handoff(()=>LiveSyncUI.open()),'line','sync');
  btn(p,'Project Diagnostics',()=>handoff(()=>QualityUI.open(pr,0)),'line','check');
  btn(p,'Content Log Analyzer',()=>handoff(()=>QualityUI.open(pr,1)),'line','file');
  btn(p,'Open source file',()=>handoff(async()=>pr.openFile(await pr.fileSystem.getFileHandle(P.actual(c,doc().path)),{isTemporary:false})),'line','open').disabled=!c.files[doc().path];
  btn(p,'Tutorials',tutorials,'line','help');
  btn(p,'View options',settings,'line','inspect');
  if(codeDirty)btn(p,'Discard code changes',()=>{codeDirty=false;invalid='';dismiss();writeCode()});
 }
 async function handoff(fn){
  if(dirty()||codeDirty){if(preview)togglePreview();return review(fn)}
  dismiss();preview=false;exit();await fn();
 }
 async function review(next){
  if(!h||writing)return;
  const field=root.activeElement;if(field?.matches('input,select,textarea')&&!overlay)field.blur();
  if(codeDirty)throw Error('Check the code first');
  dismiss();const d=doc(),token=revision;
  const errors=M.issues(d,c).filter(x=>x.severity==='error');
  if(errors.length){bottom='Diagnostics';renderBottom();return notice(t(errors[0].message),true)}
  if(pr.app.project!==pr)throw Error('Project changed');
  const result=await P.plan(c,d);if(token!==revision||!active)return;
  const after=typeof next==='function'?next:null;
  if(!result.rows.length){
   saved=JSON.stringify(d);forgetDraft();notice(t('No changes'));if(after){exit();await after()}return;
  }
  const p=popup('Review changes',true);
  el(p,'p',t('Compare files before saving. A local backup lets you undo the last save.'),'hint');
  if(d.kind!=='json'&&!d._import)el(p,'code','/scriptevent sb:'+d.id+' open');
  if(result.rows.some(r=>r.label==='BP/manifest.json'))el(p,'p',t('Script dependencies or modules will change. Review the manifest.'),'banner');
  if(d.source&&d.kind!=='json')el(p,'p',t('Imported script. Review its behavior before running it in Minecraft.'),'banner');
  for(const i of result.warnings)el(p,'p',t(i.message),'hint');
  for(const row of result.rows){
   const d=el(p,'details');el(d,'summary',(row.before===null?'+ ':'↻ ')+row.label);
   const compare=el(d,'div','','compare');
   for(const [title,v] of [['Before',row.before],['After',row.text]]){
    const cut=el(compare,'div');el(cut,'strong',t(title));el(cut,'pre',v===null?'—':typeof v==='string'?v:v.length+' bytes');
   }
  }
  const actions=el(p,'div','','row dock');
  btn(actions,'Cancel',dismiss,'flat');btn(actions,'Back up and save',async()=>{
   if(token!==revision||writing)throw Error('Project changed');
   writing=true;
   try{
    await P.commit(c,result);saved=JSON.stringify(d);forgetDraft();starter=false;
    try{remember(recents,[...read(recents,[]).filter(x=>x!==d.id),d.id].slice(-24))}catch{/* Recent ordering is optional. */}
    dismiss();await refresh();notice(t('Saved')+' · '+d.path);
    controls.title.textContent=d.name;
   }finally{writing=false}
   if(after){exit();await after()}
  },'red','save');
 }
 function tutorials(){
  const p=popup('Tutorials');
  tips.forEach(([name,target,hint],i)=>btn(p,(i+1)+'  '+t(name),()=>{
   dismiss();
   if(!h){const key=['hud','hud','menu','shop','energy','settings','shop','hud','hud'][i];if(i===7){importer();return}start(make(key),true)}
   if(target==='library')panel('Library');if(target==='inspector')panel('right');
   const b=main.querySelector('[data-guide="'+target+'"]');
   b?.classList.add('highlight');notice(t(hint));setTimeout(()=>b?.classList.remove('highlight'),6500);
  },'line','arrow'));
 }
 function key(e){
  if(!h||e.isComposing||writing)return;
  const editable=e.target.matches('input,select,textarea,[contenteditable]');
  if(e.key==='Escape'){e.preventDefault();if(overlay)dismiss();else if(preview)togglePreview();else if(main.dataset.panel)panel('');else if(focus){focus=false;editor()}else exit();return}
  if(overlay)return;
  const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(mod&&k==='s'){e.preventDefault();run(()=>review());return}
  if(editable||preview||doc().readOnly||doc()._import)return;
  const shortcuts={z:()=>history(e.shiftKey?'Redo':'Undo'),y:()=>history('Redo'),d:duplicate,c:()=>clip=M.snippet(doc(),ids),v:()=>paste(),g:group};
  const delta={arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]};
  let fn=mod?shortcuts[k]:k==='delete'?remove:delta[k]?()=>canvas.nudge(...delta[k].map(n=>n*(e.shiftKey?10:1))):null;
  if(fn){e.preventDefault();e.stopPropagation();run(fn)}
 }
 root.addEventListener('keydown',key);
 try{
  await Promise.all([...css,refresh()]);if(signal.aborted)return;
  notice('');home();
  if(options.path)await launchFile(options.path,options.id);
 }catch(e){if(!signal.aborted){if(!main.childElementCount)btn(main,'Close',exit);error(e)}}
}
globalThis.SBStudio={open,close,active:()=>!!active,busy:()=>!!active?.busy()};
})();
