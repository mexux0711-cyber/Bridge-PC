// Superior Bridge · IMe and Hirxs · GPL-3.0
// Placement-only projection for blocks without a workshop card. The source is
// always authoritative. Never feed a partial import back to the block generator.
import {parse} from './quality-core.js';
import {mergeCard} from './custom-guide.js';

const direction='minecraft:placement_direction',position='minecraft:placement_position',
      cardinal='minecraft:cardinal_direction',sixteen='minecraft:sixteen_way_rotation',
      half='minecraft:vertical_half',face='minecraft:block_face',geometry='minecraft:geometry',
      kind='minecraft:block',link='n_way_visual_rotation',light='minecraft:light_emission';
const t=k=>BlockVisual.label(k),tr=k=>BridgeLocale.text(k);
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const copy=x=>JSON.parse(JSON.stringify(x));
const same=(a,b)=>a===b||(!!a&&!!b&&typeof a==='object'&&typeof b==='object'&&
 Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&
 Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k])));
const stop=what=>{throw Error(t('Check settings')+' · '+what)};
const stable=v=>typeof v==='string'&&/^1\.\d+\.\d+$/.test(v)&&SuperiorBedrock.compare(v,'1.26.40')>=0;
const simple=/^\s*(?:q|query)\.block_state\s*\(\s*(['"])(minecraft:(?:vertical_half|sixteen_way_rotation|cardinal_direction|block_face))\1\s*\)\s*==\s*(?:['"]([a-z]+)['"]|(\d+))\s*;?\s*$/i;
export function inspectSource(text){
 const ast=parse(text),doc=ast.doc,b=doc?.[kind],d=b?.description,c=b?.components;
 if(ast.errors.length||typeof d?.identifier!=='string'||!object(c)||!/^1\.\d+\.\d+$/.test(doc.format_version)||
   SuperiorBedrock.compare(doc.format_version,'1.20.20')<0||b.permutations&&!Array.isArray(b.permutations))stop('JSONC · format_version');
 const traits=d.traits||{},g=c[geometry],dir=traits[direction],pos=traits[position];
 if(!object(traits)||[dir,pos].some(x=>x!==undefined&&(!object(x)||!Array.isArray(x.enabled_states)||
    x.enabled_states.some(k=>typeof k!=='string')||new Set(x.enabled_states).size!==x.enabled_states.length)))stop('enabled_states');
 const states=dir?.enabled_states||[],where=pos?.enabled_states||[];
 if(states.includes(cardinal)&&states.includes(sixteen))stop(direction);
 const orientation=states.includes(sixteen)?16:states.includes(cardinal)?4:0;
 const binding=g?.[link]?.y;
 const v={orientation,visualOnly:true,blockFace:where.includes(face),verticalHalf:where.includes(half),
   yRotationOffset:dir?.y_rotation_offset??0,rotateModel:!!orientation&&binding===(orientation===16?sixteen:cardinal),
   geometry:typeof g==='string'?g:g?.identifier,permutations:[]};
 const levels=[];
 let approximate=false,manualTurn=false;
 for(const [i,p] of (b.permutations||[]).entries()){
  const m=simple.exec(p?.condition),patch=p?.components;
  if(!m||!object(patch)){approximate=true;continue}
  const state=m[2],value=m[3]??m[4];
  const row={state,value};
  if(Number.isInteger(patch[light])){
   row.light=patch[light];levels.push({index:i,state,value,level:row.light});
  }
  const transform=patch['minecraft:transformation'];
  if(transform?.translation&&state===half&&value==='top'&&same(transform.translation,[0,.5,0]))v.raiseTop=true;
  if(transform?.rotation&&state===cardinal)manualTurn=true;
  if(transform?.rotation&&Number.isFinite(transform.rotation[1]))row.rotation=transform.rotation[1];
  if(Object.keys(patch).some(k=>k!==light&&k!=='minecraft:transformation'))approximate=true;
  v.permutations.push(row);
 }
 const material=c['minecraft:material_instances']?.['*'];
 for(const key of ['collision','selection']){
  const box=c['minecraft:'+key+'_box'];
  if(box===false||object(box)&&Array.isArray(box.origin)&&Array.isArray(box.size))v[key]=box;
  else if(Array.isArray(box)&&box.length===1&&Array.isArray(box[0]?.min)&&Array.isArray(box[0]?.max)){
   const {min,max}=box[0];
   v[key]={origin:min.map((x,i)=>x-(i===1?0:8)),size:max.map((x,i)=>x-min[i])};
  }
 }
 if(c['minecraft:transformation']?.rotation)v.rotation=c['minecraft:transformation'].rotation[1];
 return {doc,v,levels,manualTurn,approximate,customBinding:g?.[link]!==undefined&&!v.rotateModel,
   display:{light:c[light]??0,texture:material?.texture||'stone',visual:v,format_version:doc.format_version}};
}
export function planSource(path,text,v,levels,bp,target){
 const original=inspectSource(text),old=original.v,doc=copy(original.doc),b=doc[kind],d=b.description,c=b.components;
 const traits=d.traits??={},dir=traits[direction],pos=traits[position];
 if(![0,4,16].includes(v.orientation))stop(direction);
 const turn=v.orientation!==old.orientation,offset=v.yRotationOffset!==old.yRotationOffset;
 const model=v.rotateModel!==old.rotateModel||turn&&old.rotateModel;
 if(turn||offset||model){
  if(v.orientation===16||v.rotateModel){
   if(!stable(doc.format_version)||!stable(target))stop('format_version ≥ 1.26.40');
   CreationFiles.requireStableRotation(bp);
  }
  if(original.manualTurn&&(turn||model)||original.customBinding&&model)stop(link);
  if(traits['minecraft:multi_block']&&(v.orientation===16||v.rotateModel))stop('minecraft:multi_block');
  if(turn&&dir?.enabled_states.some(s=>s!==cardinal&&s!==sixteen))stop(direction);
  if(v.orientation){
   const trait=traits[direction]??={};
   if(turn)trait.enabled_states=[v.orientation===16?sixteen:cardinal];
   if(offset){
    if(![0,90,180,270].includes(v.yRotationOffset))stop('y_rotation_offset');
    trait.y_rotation_offset=v.yRotationOffset;
   }
  }else if(turn){
   if(Object.keys(dir).some(k=>!['enabled_states','y_rotation_offset'].includes(k)))stop(direction);
   delete traits[direction];
  }
  if(model){
   const g=c[geometry];
   if(v.rotateModel&&v.orientation){
    if(typeof g==='string')c[geometry]={identifier:g};
    if(!object(c[geometry])||!c[geometry].identifier)stop(geometry);
    (c[geometry][link]??={}).y=v.orientation===16?sixteen:cardinal;
   }else if(old.rotateModel){
    delete g[link].y;
    if(!Object.keys(g[link]).length)delete g[link];
   }
  }
 }
 if(v.verticalHalf!==old.verticalHalf||v.blockFace!==old.blockFace){
  const enabled=new Set(pos?.enabled_states);
  for(const [key,on] of [[half,v.verticalHalf],[face,v.blockFace]])if(on)enabled.add(key);else enabled.delete(key);
  if(enabled.size){
   if(traits['minecraft:multi_block'])stop('minecraft:multi_block');
   (traits[position]??={}).enabled_states=[...enabled];
  }else{
   if(Object.keys(pos).some(k=>k!=='enabled_states'))stop(position);
   delete traits[position];
  }
 }
 if(!Object.keys(traits).length&&(!original.doc[kind].description.traits||Object.keys(original.doc[kind].description.traits).length))delete d.traits;
 for(const id of [half,face,cardinal,sixteen]){
  const name=id===half||id===face?position:direction;
  if(original.doc[kind].description.traits?.[name]?.enabled_states.includes(id)&&
     !traits[name]?.enabled_states.includes(id)&&JSON.stringify(b).includes(id))
   throw Error(t('Uses this state')+' · '+id);
 }
 for(const row of levels){
  if(!original.levels.some(r=>r.index===row.index)||!Number.isInteger(row.level)||row.level<0||row.level>15)stop(light);
  b.permutations[row.index].components[light]=row.level;
 }
 if(same(original.doc,doc))throw Error(tr('No hay cambios pendientes.'));
 let count=1;
 for(const values of Object.values(d.states||{}))count*=Array.isArray(values)?values.length:values?.values?.max-values?.values?.min+1;
 for(const row of BedrockBasics.block.placementStates(v))count*=row.values.split(',').length;
 if(!Number.isFinite(count)||count>65536)stop('states · 65536');
 const after=mergeCard(path,text,JSON.stringify(original.doc),JSON.stringify(doc),{external:true});
 if(!after||!same(parse(after).doc,doc))stop('JSONC');
 const errors=SuperiorBedrock.inspect(doc).filter(x=>x.severity==='error');
 if(errors.length)stop(errors[0].message);
 return {path,before:text,after};
}

const sourceHelp=()=>[
 'Only placement and simple lighting rules can be edited here. Use the code editor for other conditions. The preview shows supported rules only.',
 'Aquí puedes cambiar la colocación y reglas de luz sencillas. Para otras condiciones abre el código. La vista solo representa las reglas compatibles.',
 'Edite a colocação e regras simples de luz aqui. Para outras condições abra o código. A prévia só mostra regras compatíveis.',
 'Modifiez ici le placement et les règles simples de lumière. Pour les autres conditions, ouvrez le code. Seules les règles prises en charge sont simulées.',
 'Hier lassen sich Platzierung und einfache Lichtregeln ändern. Andere Bedingungen im Code öffnen. Die Vorschau zeigt nur unterstützte Regeln.',
 'Здесь можно изменить размещение и простые правила освещения. Остальные условия откройте в коде. Показаны только поддерживаемые правила.',
 '此处可编辑放置方式和简单的光照规则。其他条件请在代码中编辑。预览仅显示支持的规则。',
 '在此編輯放置方式和簡單的光照規則。其他條件請在程式碼中編輯。預覽僅顯示支援的規則。',
 'ここでは配置と簡単な光のルールを編集できます。その他の条件はコードで開いてください。プレビューは対応ルールのみです。',
 '이곳에서 배치와 간단한 조명 규칙을 편집할 수 있습니다. 다른 조건은 코드로 여세요. 지원되는 규칙만 미리 표시됩니다.',
 'Bewerk hier plaatsing en eenvoudige lichtregels. Open de code voor andere voorwaarden. Het voorbeeld toont alleen ondersteunde regels.'
]['en es pt fr de ru zh zh-TW ja ko nl'.split(' ').indexOf(BridgeLocale.code)]||sourceHelpEnglish();
function sourceHelpEnglish(){return 'Open the code editor to review other rules.'}
export async function browse({main,pr,button,el,combo,check,field,close,screen,start,cta,status,protect,same,configure,attach}){
 const F=CreationFiles,B=BedrockBasics.block,fs=pr.fileSystem,root=F.root(pr,'BP'),folder=root+'/blocks';
 const paths=[],cards=new Map(F.records(pr).filter(r=>r.kind==='block').map(r=>[folder+'/'+r.options.slug+'.json',r.options]));
 const code=async path=>{same(pr);const handle=await fs.getFileHandle(path);same(pr);await pr.openFile(handle,{isTemporary:false});close()};
 function list(){
  same(pr);screen(start);
  el(main,'h3',t('On placement'));
  const search=field(main,tr('Bloque'),'',filter,100),rows=el(main,'div','');
  let limit=40;
  function filter(){
   rows.replaceChildren();
   const matches=paths.filter(p=>p.toLowerCase().includes(search.value.trim().toLowerCase()));
   for(const path of matches.slice(0,limit)){
    const line=button(rows,path.slice(folder.length+1),()=>protect(async()=>{
     same(pr);const before=await F.read(fs,path);same(pr);
     if(!line.isConnected)return;
     if(cards.has(path)){
      const card=cards.get(path);
      if(await F.matchesCard(path,before,card)){same(pr);if(line.isConnected)configure('block',pr,card);return}
     }
     open(path,before);
    }),'block long');
    line.dataset.blockPath=path;
   }
   if(!matches.length)el(rows,'small',folder+' · 0');
   if(matches.length>limit)button(rows,'+ '+(matches.length-limit),()=>{limit+=40;filter()});
  }
  filter();
 }
 function open(path,before){
  same(pr);screen(list);
  el(main,'strong',path,'long');
  button(main,tr('Abrir archivo en Superior Bridge'),()=>code(path),'flat').dataset.placementCode='';
  el(main,'p',sourceHelp(),'slim');
  let state;
  try{state=inspectSource(before)}catch(e){status(e.message);return}
  const {doc,v,levels,display}=state;
  const version=doc.format_version,compatible=stable(version)&&stable(pr.config.get().targetVersion);
  el(main,'p',doc[kind].description.identifier+' · '+version,'slim');
  const abort=new AbortController(),assets=BlockVisual.inventory(pr,abort.signal);
  const canvas=el(main,'canvas','');
  canvas.style.cssText='width:100%;height:clamp(150px,27vh,280px);touch-action:none;border-radius:8px';
  canvas.tabIndex=0;canvas.setAttribute('aria-label',t('Preview only'));
  const note=el(main,'small','');
  const preview=BlockPreview.open({canvas,o:display,assets,select:()=>{},notice:missing=>{
   note.textContent=missing?t('Check settings')+' · '+geometry+' / '+(display.texture||''):'';
  }});
  attach({destroy(){abort.abort();preview.destroy()}});
  assets.scan().catch(()=>{assets.partial=true}).finally(()=>{if(!abort.signal.aborted)preview.request()});
  const options=xs=>xs.map(id=>({id,label:t(String(id))}));
  const test=el(main,'div',''),choices={};
  const controls=el(main,'div','');
  const turn=combo(controls,t('Orientation'),[0,4,16].map(id=>({id,label:t(id?id+' directions':'Fixed orientation')})),v.orientation,x=>{
   v.orientation=Number(x);if(!v.orientation)v.rotateModel=false;
   redraw();
  });
  turn.dataset.sourcePlacement='orientation';
  turn.disabled=state.manualTurn||state.customBinding;
  turn.options[2].disabled=!compatible;
  const rotate=check(controls,t('Rotate the model'),v.rotateModel,x=>{v.rotateModel=x;redraw()});
  rotate.dataset.sourcePlacement='rotateModel';
  const offsets=options([...new Set([...B.angles,v.yRotationOffset])]);
  const offset=combo(controls,t('Player offset'),offsets,v.yRotationOffset,x=>{v.yRotationOffset=Number(x);redraw()});
  offset.dataset.sourcePlacement='offset';
  for(const [k,label] of [['verticalHalf','Top or bottom half'],['blockFace','Placement face']]){
   check(controls,t(label),v[k],x=>{v[k]=x;redraw()}).dataset.sourcePlacement=k;
  }
  if(state.manualTurn||state.customBinding)el(controls,'small',t('Uses this state')+' · '+direction+' · '+tr('Abrir archivo en Superior Bridge'));
  if(!compatible)el(controls,'small',t('16 directions')+' · '+t('Requires')+' 1.26.40');
  for(const [i,row] of levels.entries()){
   const input=field(controls,tr('Luz emitida')+' · '+row.state+' / '+t(row.value),String(row.level),x=>{
    row.level=x.trim()?Number(x):NaN;
    const item=v.permutations.filter(p=>p.light!==undefined)[i];
    if(Number.isInteger(row.level)&&row.level>=0&&row.level<=15)item.light=row.level;
    preview.request();
   });
   input.type='number';input.min='0';input.max='15';input.dataset.sourceLight=String(row.index);
  }
  const review=el(main,'section','');
  function clear(){review.replaceChildren()}
  controls.addEventListener('input',clear);controls.addEventListener('change',clear);
  function redraw(){
   offset.disabled=!v.orientation;rotate.checked=v.rotateModel;
   rotate.disabled=turn.disabled||!v.orientation||!compatible||!v.geometry;
   test.replaceChildren();
   for(const key of Object.keys(choices))delete choices[key];
   for(const {id,values} of B.placementStates(v)){
    const opts=options(values.split(','));
    choices[id]=opts[0].id;
    combo(test,t('Preview only')+' · '+id,opts,choices[id],x=>{choices[id]=x;preview.state(choices)}).dataset.sourceTest=id;
   }
   preview.state(choices);
  }
  redraw();
  cta(tr('Revisar cambios'),()=>protect(async()=>{
   same(pr);clear();
   const bp=await fs.readJSON(root+'/manifest.json');same(pr);
   if(!canvas.isConnected)return;
   const op=planSource(path,before,v,levels,bp,pr.config.get().targetVersion);
   const ops=[op];
   F.guardManifest(ops,bp);
   el(review,'h3',tr('Revisar cambios'));
   for(const data of [op.before,op.after])el(review,'pre',data);
   button(review,t('Cancel'),clear,'flat');
   button(review,tr('Guardar cambios'),()=>protect(async()=>{
    same(pr);const warning=await F.commit(pr,ops);same(pr);
    screen(list);el(main,'h3',tr('GUARDADO EN ')+pr.displayName);el(main,'p',path,'long');
    button(main,t('On placement'),()=>open(path,op.after));
    button(main,tr('Deshacer este guardado'),()=>protect(async()=>{
     same(pr);await F.commit(pr,[{path,before:op.after,after:op.before}]);open(path,op.before);
    }));
    status(warning);
   }),'primary block').dataset.sourceSave='';
   review.scrollIntoView({block:'start'});
  })).dataset.sourceReview='';
 }
 same(pr);screen(start);
 const loading=el(main,'small',tr('Comprobando los archivos…'));
 if(await fs.directoryExists(folder))for(const f of await fs.readFilesFromDir(folder)){
  if(!loading.isConnected)return;
  if(f.path.startsWith(folder+'/')&&/\.jsonc?$/i.test(f.name)&&!/(?:^|\/)\.\.?\/|[\\:]/.test(f.path))paths.push(f.path);
 }
 paths.sort();if(loading.isConnected)list();
}
