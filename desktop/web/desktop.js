// Superior Bridge · IMe · GPL-3.0. Loaded after language.js, before the shared workshop.
(() => {
 'use strict';
 const locale = window.BridgeLocale;
 const lang = ['en','es','pt','de','fr','ru','zh'].indexOf(locale.code);
 const local = (...entries) => entries[Math.max(0, lang)];
 const labels = {
  files: local('Files','Archivos','Arquivos','Dateien','Fichiers','Файлы','文件'),
  folder: local('Open folder','Abrir carpeta','Abrir pasta','Ordner öffnen','Ouvrir un dossier','Открыть папку','打开文件夹'),
  focus: local('Focus the toolbar','Ir a la barra','Ir para a barra','Werkzeugleiste fokussieren','Accéder à la barre','Перейти к панели','聚焦工具栏'),
  back: local('Back or close','Volver o cerrar','Voltar ou fechar','Zurück oder schließen','Retour ou fermer','Назад или закрыть','返回或关闭'),
  zoom: local('Zoom','Zoom','Zoom','Zoom','Zoom','Масштаб','缩放'),
  wheel: local('Wheel','Rueda','Roda','Mausrad','Molette','Колесо','滚轮'),
  center: local('Fit the graph','Ajustar al lienzo','Ajustar à tela','Alle Knoten anzeigen','Afficher tous les nœuds','Показать все узлы','显示全部节点'),
  pan: local('Pan the canvas','Mover el lienzo','Mover a tela','Ansicht verschieben','Déplacer la vue','Сдвинуть холст','平移画布'),
  error: local('Action failed.','No se pudo completar la acción.','Não foi possível concluir a ação.','Aktion fehlgeschlagen.','Échec de l’action.','Не удалось выполнить действие.','操作失败。')
 };

 // Adapt only built-in interface messages, never project text, code or file data.
 const mouse = local(
  [['Tap','Click'],['tap','click'],['pinch to zoom','use the mouse wheel to zoom']],
  [['Toca o arrastra','Haz clic o arrastra'],['Toca para copiar','Haz clic para copiar'],
   ['Toca','Haz clic en'],['toca','haz clic en'],['usa dos dedos','usa la rueda del ratón']],
  [['Toque','Clique'],['toque','clique'],['use dois dedos','use a roda do mouse']],
  [['Tippe','Klicke'],['tippen','klicken'],['tippe','klicke'],['mit zwei Fingern','mit dem Mausrad']],
  [['Touchez','Cliquez sur'],['touchez','cliquez sur'],['avec deux doigts','avec la molette']],
  [['Коснитесь или проведите пальцем','Нажмите или перетащите указатель'],['двумя пальцами','колесом мыши']],
  [['点按','单击'],['双指缩放','滚轮缩放']]
 );
 function text(value) {
  let result = locale.text(value);
  if (/Android|Bridge Mobile/i.test(value)) result = result.replace('Android','Windows').replace(/bridge mobile/i,'Superior Bridge');
  if (value.includes('la APK')) result = result.replace('la APK','la aplicación').replace('the APK','the app')
   .replace('do APK','do aplicativo').replace('zur APK','zur Anwendung').replace('l’APK','l’application')
   .replace('в APK','в приложение').replace(' APK ','应用');
  if (value === 'Conecta con el dedo') return local('Connect nodes','Conecta los nodos','Conecte os nós','Knoten verbinden','Reliez les nœuds','Соединяйте узлы','连接节点');
  if (value.includes('Mantén pulsado el texto')) return local('Copy failed. Select the text and press Ctrl+C.','No se pudo copiar. Selecciona el texto y pulsa Ctrl+C.','Falha ao copiar. Selecione o texto e pressione Ctrl+C.','Kopieren fehlgeschlagen. Markiere den Text und drücke Strg+C.','Échec de la copie. Sélectionnez le texte et appuyez sur Ctrl+C.','Выделите текст и нажмите Ctrl+C, чтобы скопировать его.','复制失败。选中文本后按 Ctrl+C。');
  if (/toca|dos dedos/i.test(value)) {
   for (const [touch, click] of mouse) result = result.replaceAll(touch, click);
  }
  return result;
 }
 function editorText(key) {
  if (key !== 'Necesitas seleccionar una carpeta de bridge.') return locale.editorText(key);
  const other = {
   'zh-TW':'使用「Create」在本機建立專案，或選擇儲存專案的資料夾。',
   ja:'「Create」でローカルプロジェクトを作成するか、保存先フォルダーを選択します。',
   ko:'Create에서 로컬 프로젝트를 만들거나 프로젝트를 저장할 폴더를 선택하세요.',
   nl:'Kies Create om lokaal te beginnen of kies een map voor je projecten.'
  };
  return other[locale.code] || local(
   'Select Create to start locally or choose a folder for your projects.',
   'Pulsa Crear para empezar en este equipo o elige una carpeta para tus proyectos.',
   'Clique em Criar para começar localmente ou escolha uma pasta para os projetos.',
   'Wähle „Erstellen“ für ein lokales Projekt oder wähle einen Projektordner.',
   'Cliquez sur Créer pour travailler en local ou choisissez un dossier pour vos projets.',
   'Нажмите «Создать», чтобы начать работу локально, или выберите папку для проектов.',
   '单击“创建”在本地开始，或选择项目文件夹。'
  );
 }
 window.BridgeLocale = Object.freeze({...locale, text, editorText});

 const icons = {
  create: 'M12 5v14M5 12h14',
  projects: 'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v5H3zM14 15h7v5h-7z',
  nodes: 'M3 9h6v6H3zM15 3h6v6h-6zM15 15h6v6h-6zM9 12h3V6h3M12 12v6h3',
  review: 'M9 4H5v17h14V4h-4M9 3h6v4H9zM8 14l3 3 5-6',
  folder: 'M3 19V5h7l2 2h8v3M3 19l3-9h16l-3 9z',
  open: 'M7 9V3h9l4 4v14H7v-4M2 13h12m-4-4 4 4-4 4',
  save: 'M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6',
  language: 'M2 6h12M8 3v3m4 0C11 11 8 15 3 18M5 10c1 2 3 4 6 6m1 5 5-13 5 13m-8-4h6',
  shortcuts: 'M2 5h20v14H2zM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
  more: 'M6 9l6 6 6-6', close: 'M5 5l14 14M19 5 5 19'
 };
 function add(parent, tag, value, cls) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (value) node.textContent = value;
  parent.append(node);
  return node;
 }
 function button(parent, icon, name, run, key, label = name) {
  const node = add(parent, 'button');
  node.type = 'button';
  node.dataset.action = icon;
  node.setAttribute('aria-label', name);
  node.title = name + (key ? '  ·  ' + key : '');
  if (key) node.setAttribute('aria-keyshortcuts', key.replace('Ctrl+', 'Control+'));
  // Only our constant path data is inserted as SVG.
  node.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[icon] + '"/></svg>';
  if (label) add(node, 'span', label);
  node.onclick = run;
  return node;
 }

 function mount() {
  const bar = add(document.body, 'header', '', 'pc-ui');
  bar.id = 'pc-toolbar';
  bar.setAttribute('role','toolbar');
  bar.setAttribute('aria-label','Superior Bridge');
  document.body.prepend(bar);
  const brand = add(bar, 'div', '', 'pc-brand');
  const logo = add(brand, 'img');
  logo.src = '/img/superior.png';
  logo.alt = '';
  logo.draggable = false;
  add(brand, 'span', 'Superior Bridge');

  // Reuse the existing themed workshop, including its own navigation, draft
  // lifecycle and close confirmation. Its styles live in an open shadow root.
  let workshop;
  function styleDialog(host) {
   // UI Designer has its own resizable desktop layout. It only imports
   // workshop.css for shared colors and controls, not the compact dialog size.
   if (host.hasAttribute?.('data-ui-designer')) return;
   const root = host.shadowRoot;
   if (!root?.querySelector('link[href="/workshop.css"]')) return;
   if (root.querySelector('nav [data-tab]')) workshop = root.querySelector('dialog');
   host.setAttribute('data-bridge-pc','');
   const link = add(root, 'link');
   link.rel = 'stylesheet';
   link.href = '/desktop.css';
  }
  for (const host of document.body.children) styleDialog(host);
  new MutationObserver(records => {
   for (const record of records) for (const host of record.addedNodes) styleDialog(host);
  }).observe(document.body, {childList:true});

  const tools = add(bar, 'div', '', 'pc-tools');
  tools.setAttribute('role', 'group');
  tools.setAttribute('aria-label', text('Taller de creación'));
  const actions = [];
  function action(parent, icon, name, key, callback, label) {
   const run = async () => {
    if (window.workshopBusy?.() || workshop?.open) return;
    try { await callback() }
    catch (error) { if (error?.name !== 'AbortError') alert(error?.message || labels.error) }
   };
   const node = button(parent,icon,name,run,key,label);
   actions.push({name,key,run});
   return node;
  }
  for (const [i,[icon,tab]] of [['create','Crear'],['projects','Proyectos'],['nodes','Nodos'],['review','Revisar']].entries()) {
   action(tools,icon,text(tab),'Alt+' + (i+1),() => window.openWorkshop(tab));
  }

  const disk = window.BridgePC;
  const files = [
   ['folder',labels.folder,'Ctrl+Alt+O','openFolder'],
   ['open',text('Abrir copia .brproject'),'Ctrl+Alt+I','openProject'],
   ['save',text('Guardar copia .brproject'),'Ctrl+Alt+S','saveBackup']
  ].filter(([icon,,,method]) => typeof disk?.[method] === 'function' &&
    (icon !== 'folder' || window.BridgeWorkspace?.supported !== false));
  let menu;
  if (files.length) {
   const group = add(bar, 'div', '', 'pc-files');
   const [icon,name,key] = files[0];
   const main = button(group,icon,name,null,key,icon === 'folder' ? name : name.replace(/\.brproject-?/,'').trim());
   const more = button(group,'more',labels.files,null,null,'');
   menu = add(document.body,'div','','pc-ui');
   menu.id = 'pc-files-menu';
   menu.popover = 'auto';
   menu.setAttribute('role','group');
   menu.setAttribute('aria-label', labels.files);
   more.popoverTargetElement = menu;
   more.setAttribute('aria-controls', menu.id);
   menu.addEventListener('beforetoggle', event => {
    more.setAttribute('aria-expanded', String(event.newState === 'open'));
    const anchor = group.getBoundingClientRect();
    menu.style.left = Math.max(6, Math.min(anchor.left, innerWidth - 376)) + 'px';
    menu.style.top = anchor.bottom + 5 + 'px';
   });
   menu.addEventListener('toggle', () => {
    if (menu.matches(':popover-open')) menu.querySelector('button').focus();
   });
   window.addEventListener('resize', () => menu.hidePopover());
   for (const [id,title,keys,fn] of files) {
    const node = action(menu,id,title,keys,() => {
     menu.hidePopover();
     return disk[fn]();
    });
    add(node,'kbd',keys);
    if (id === icon) main.onclick = node.onclick;
   }
  }

  const utility = add(bar, 'div', '', 'pc-utility');
  const language = action(utility,'language',text('Idioma'),'Alt+L',() => locale.open(),locale.code.toUpperCase());
  language.title = text('Idioma') + ' · ' + locale.name + '  ·  Alt+L';
  const help = add(document.body,'dialog','','pc-ui');
  help.id = 'pc-shortcuts';
  help.setAttribute('aria-labelledby','pc-help-title');
  action(utility,'shortcuts',text('Atajos'),'F1',() => help.showModal());
  const header = add(help, 'header');
  add(header, 'h2', text('Atajos'), '').id = 'pc-help-title';
  button(header,'close',text('Cerrar'),() => help.close(),'Escape','');
  function rows(title, entries) {
   const block = add(help,'section');
   add(block,'h3',title);
   for (const {name,key} of entries) {
    const row = add(block,'div');
    add(row,'span',name);
    add(row,'kbd',key);
   }
  }
  rows('Superior Bridge',[...actions, {name:'Minecraft Live Sync',key:'Ctrl+Alt+M'},
    {name:text('Vista previa de sincronización'),key:'Ctrl+Alt+Y'}, {name:labels.focus,key:'Alt+0'}, {name:labels.back,key:'Esc'}]);
  rows(text('Editor de nodos'), [
   {name:text('Buscar'),key:'Ctrl+F'}, {name:text('Deshacer'),key:'Ctrl+Z'}, {name:text('Rehacer'),key:'Ctrl+Y'},
   {name:text('Revisar cambios'),key:'Ctrl+S'}, {name:labels.zoom,key:labels.wheel + ' / + / −'},
   {name:labels.center,key:'0'}, {name:labels.pan,key:'← ↑ ↓ →'}
  ]);

  function move(event) {
   const delta = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-1, ArrowDown:1}[event.key];
   if (!delta && !['Home','End'].includes(event.key)) return;
   event.preventDefault();
   event.stopPropagation();
   const items = [...event.currentTarget.querySelectorAll('button')].filter(n => n.offsetWidth && !n.disabled);
   const index = items.indexOf(event.target);
   items[event.key === 'Home' ? 0 : event.key === 'End' ? items.length-1 : (items.length + index + delta) % items.length]?.focus();
  }
  bar.addEventListener('keydown', move);
  menu?.addEventListener('keydown', move);
  window.addEventListener('keydown', event => {
   if (event.defaultPrevented || event.isComposing || event.metaKey || event.shiftKey || event.getModifierState('AltGraph')) return;
   if (!event.altKey && event.key !== 'F1') return;
   const target = event.composedPath()[0];
   if (workshop?.open || help.open || target.closest?.('dialog') ||
     document.querySelector('.v-dialog__content--active,.v-menu__content.menuable__content__active')) return;
   const code = event.code.replace(/^(Digit|Key|Numpad)/,'');
   const keys = (event.ctrlKey ? 'Ctrl+' : '') + (event.altKey ? 'Alt+' : '') + code;
   // Allow a keyboard-only user to leave Monaco, but keep the editor's own
   // commands (in particular F1) and any text-entry shortcuts intact.
   if (keys !== 'Alt+0' && target.closest?.('input,textarea,select,[contenteditable=true],.monaco-editor')) return;
   const run = keys === 'Alt+0' ? () => tools.firstElementChild.focus() : actions.find(a => a.key === keys)?.run;
   if (!run) return;
   event.preventDefault();
   event.stopImmediatePropagation();
   if (event.repeat) return;
   menu?.hidePopover();
   run();
  },true);
 }
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true});
 else mount();
})();
