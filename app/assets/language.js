// Bridge Mobile · IMe · GPL-3.0. One choice for Android, bridge and the workshop.
(() => {
 'use strict';
 const {languages,strings}=globalThis.MobileLanguages;
 delete globalThis.MobileLanguages;
 const native=window.AndroidExport;
 const preferenceKey='bridge.mobile.language';
 const own=code=>Object.hasOwn(languages,code);
 // Android passes its ordered preferences, including on WebViews that report
 // only one browser locale. The standalone test server uses navigator instead.
 function detect(tags){
  for(const tag of tags){
   const [lang,...rest]=tag.toLowerCase().split(/[-_]/);
   if(lang==='zh'&&(rest.includes('hant')||!rest.includes('hans')&&rest.some(s=>['hk','mo','tw'].includes(s))))return 'zh-TW';
   if(own(lang))return lang;
  }
  return 'en';
 }
 let saved;
 try{saved=native?.preferredLanguage?.()??localStorage.getItem(preferenceKey)}catch{}
 const preferred=own(saved)?saved:'';
 const nativeSystem=native?.systemLanguage?.();
 const system=own(nativeSystem)?nativeSystem:detect(navigator.languages||[navigator.language]);
 const code=preferred||(own(system)?system:'en');
 const active=languages[code],dictionary=strings[active.ui];
 document.documentElement.lang=active.tag||code;
 function text(value){
  const key=value.trim();
  if(!Object.hasOwn(dictionary,key))return value;
  // Punctuation and boundary whitespace belong to the surrounding expression.
  return value.replace(key,()=>dictionary[key]);
 }
 const home={
  'zh-TW':['專案','你還沒有專案。','請為 Superior Bridge 選擇資料夾。'],
  ja:['プロジェクト','プロジェクトがありません。','Superior Bridge のフォルダーを選択してください。'],
  ko:['프로젝트','아직 프로젝트가 없습니다.','Superior Bridge 폴더를 선택하세요.'],
  nl:['Projecten','Je hebt nog geen projecten.','Selecteer een map voor Superior Bridge.']
 };
 function editorText(key){
  const index=['Proyectos','No hay proyectos.','Necesitas seleccionar una carpeta de bridge.'].indexOf(key);
  // Keep the stable upstream lookup key shared with the desktop editor.
  return home[code]?.[index]||(index===2?text('Selecciona una carpeta para Superior Bridge.'):text(key));
 }
 const decimals=new Intl.NumberFormat(document.documentElement.lang,{useGrouping:false,maximumFractionDigits:3});
 function number(value){return decimals.format(Number(value))}
 const auto=()=>text('Usar idioma del sistema')+' · '+languages[system].name;
 const options=()=>[{text:auto(),value:'system'},...Object.values(languages).map(l=>({text:l.name,value:l.id}))];
 let dialog;
 function close(){
  if(!dialog?.open)return false;
  const host=dialog.getRootNode().host;
  dialog.close();host.remove();
  return true;
 }
 function open(id){
  if(dialog?.open||!document.body)return;
  const host=document.createElement('div');
  document.body.append(host);
  host.toggleAttribute('data-dark',document.body.classList.contains('dark'));
  const root=host.attachShadow({mode:'open'});
  const add=(p,tag,label,cls)=>{
   const n=document.createElement(tag);p.append(n);
   if(label)n.textContent=label;
   if(cls)n.className=cls;
   return n;
  };
  const css=add(root,'link');css.rel='stylesheet';css.href='/workshop.css';
  const box=dialog=add(root,'dialog',null,'language-picker');
  box.setAttribute('aria-labelledby','language-title');
  box.onclose=()=>host.remove();
  const header=add(box,'header');
  add(header,'div',text('Idioma')).id='language-title';
  const list=add(box,'main');
  const form=add(list,'div',null,'language-list');
  form.setAttribute('role','radiogroup');form.setAttribute('aria-labelledby','language-title');
  const help=add(box,'div',null,'language-help');
  const tip=add(help,'p');
  const warning=add(help,'p',null,'language-warning');warning.setAttribute('role','status');
  const buttons=add(box,'div',null,'language-actions');
  const cancel=add(buttons,'button',text('Cancelar'),'flat');
  const apply=add(buttons,'button',text('Aplicar y reiniciar'),'primary');
  cancel.onclick=close;
  let choice=id==='system'?'':Object.keys(languages).find(k=>languages[k].id===id)??preferred;
  function refresh(){
   const current=languages[choice||system];
   apply.disabled=choice===preferred;
   tip.textContent=current.ui==='en'&&current.id!=='english'?text('El editor se mostrará en este idioma. La barra y el taller usarán inglés.'):
    choice?text('Elige un idioma para toda la aplicación.'):text('El idioma se elige automáticamente según las preferencias del dispositivo.');
   warning.textContent=apply.disabled?'':text('Guarda tus cambios antes de cambiar el idioma. Al reiniciar se perderán los cambios sin guardar.');
  }
  for(const key of ['',...Object.keys(languages)]){
   const row=add(form,'label');
   const input=add(row,'input');input.type='radio';input.name='language';input.value=key;
   input.checked=key===choice;
   const name=add(row,'span',key?languages[key].name:auto());
   if(key)name.lang=languages[key].tag||key;
   input.onchange=()=>{choice=key;refresh()};
  }
  apply.onclick=()=>{
   if(window.workshopBusy?.()){warning.textContent=text('Termina de guardar o exportar antes de cambiar el idioma.');return}
   try{
    if(native?.saveLanguage){
     if(!native.saveLanguage(choice)){warning.textContent=text('No se pudo guardar el idioma.');return}
    }else{
     localStorage.setItem(preferenceKey,choice);
     location.reload();
    }
    apply.disabled=true;
   }catch{warning.textContent=text('No se pudo guardar el idioma.')}
  };
  refresh();
  box.showModal();
  form.querySelector('input:checked').focus();
 }
 globalThis.BridgeLocale=Object.freeze({text,editorText,number,code,name:active.name,editor:active.id,choice:preferred?active.id:'system',options,open,close,detect});
})();
