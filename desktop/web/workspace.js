// Superior Bridge · IMe and hirxs · GPL-3.0
// Capture the browser API before bridge installs its local-only fallback.
(() => {
  'use strict';
  const picker = window.isSecureContext && typeof window.showDirectoryPicker === 'function'
    ? window.showDirectoryPicker.bind(window) : null;
  // Keep the original physical directory and workspace marker across upgrades.
  const folder = 'Bridge PC', marker = '.bridge-pc-workspace.json';
  const identity = '{"format":"bridge-pc/workspace","version":1}';
  const access = {mode:'readwrite'};
  let linked = null, chooseNext = false;
  const messages = {
    en: [
      'Use this dedicated folder for new projects? Local projects will stay where they are.',
      'Connected. New projects will be saved in Bridge PC/projects.',
      'This browser cannot link folders. You can still create local projects and export backups.',
      'This Bridge PC folder contains unrecognized files. Choose a different parent folder.',
      'A project name is already in use. Rename one of the projects before connecting.',
      'Save open tabs and wait for file operations to finish before switching folders.',
      'The folder is unavailable. Click again to select its parent and restore access.'
    ],
    es: [
      '¿Usar esta carpeta exclusiva para los proyectos nuevos? Los proyectos locales se quedarán donde están.',
      'Carpeta conectada. Los nuevos proyectos se guardarán en Bridge PC/projects.',
      'Este navegador no permite conectar carpetas. Puedes crear proyectos locales y exportar copias.',
      'Esta carpeta Bridge PC contiene archivos desconocidos. Elige otra carpeta principal.',
      'Hay un nombre de proyecto repetido. Cambia uno de los nombres antes de conectar.',
      'Guarda las pestañas abiertas y espera a que terminen las operaciones antes de cambiar de carpeta.',
      'Carpeta no disponible. Pulsa de nuevo para elegir la carpeta principal y recuperar el acceso.'
    ],
    pt: [
      'Usar esta pasta exclusiva para novos projetos? Os projetos locais continuarão onde estão.',
      'Pasta conectada. Novos projetos serão salvos em Bridge PC/projects.',
      'Este navegador não permite conectar pastas. Você pode criar projetos locais e exportar cópias.',
      'Esta pasta Bridge PC contém arquivos desconhecidos. Escolha outra pasta principal.',
      'Um nome de projeto está repetido. Renomeie um dos projetos antes de conectar.',
      'Salve as abas abertas e espere as operações terminarem antes de trocar de pasta.',
      'Pasta indisponível. Clique de novo para selecionar a pasta principal e recuperar o acesso.'
    ],
    de: [
      'Diesen eigenen Ordner für neue Projekte verwenden? Lokale Projekte bleiben am bisherigen Ort.',
      'Ordner verbunden. Neue Projekte werden in Bridge PC/projects gespeichert.',
      'Dieser Browser unterstützt keine Ordnerverknüpfung. Lokale Projekte und Sicherungsexporte sind möglich.',
      'Dieser Bridge PC-Ordner enthält unbekannte Dateien. Wähle einen anderen übergeordneten Ordner.',
      'Ein Projektname ist bereits vergeben. Benenne eines der Projekte vor dem Verbinden um.',
      'Speichere offene Tabs und warte vor dem Ordnerwechsel, bis alle Dateivorgänge abgeschlossen sind.',
      'Ordner nicht verfügbar. Klicke erneut und wähle den übergeordneten Ordner, um den Zugriff wiederherzustellen.'
    ],
    fr: [
      'Utiliser ce dossier dédié aux nouveaux projets ? Les projets locaux resteront à leur emplacement actuel.',
      'Dossier connecté. Les nouveaux projets seront enregistrés dans Bridge PC/projects.',
      'Ce navigateur ne permet pas de relier des dossiers. Vous pouvez créer des projets locaux et exporter des sauvegardes.',
      'Ce dossier Bridge PC contient des fichiers inconnus. Choisissez un autre dossier parent.',
      'Un nom de projet existe déjà. Renommez l’un des projets avant de connecter le dossier.',
      'Enregistrez les onglets ouverts et attendez la fin des opérations avant de changer de dossier.',
      'Dossier indisponible. Cliquez à nouveau pour choisir son dossier parent et rétablir l’accès.'
    ],
    ru: [
      'Использовать эту отдельную папку для новых проектов? Локальные проекты останутся на месте.',
      'Папка подключена. Новые проекты будут сохраняться в Bridge PC/projects.',
      'В этом браузере нельзя подключить папку. Можно создавать локальные проекты и экспортировать резервные копии.',
      'В папке Bridge PC есть неизвестные файлы. Выберите другую родительскую папку.',
      'Имя проекта уже используется. Переименуйте один из проектов перед подключением.',
      'Сохраните открытые вкладки и дождитесь окончания работы с файлами перед сменой папки.',
      'Папка недоступна. Нажмите ещё раз и выберите родительскую папку, чтобы восстановить доступ.'
    ],
    zh: [
      '要将新项目保存到此专用文件夹吗？本地项目仍保留在原处。',
      '文件夹已连接。新项目将保存到 Bridge PC/projects。',
      '此浏览器不支持连接文件夹。你仍可创建本地项目和导出备份。',
      '此 Bridge PC 文件夹包含无法识别的文件。请选择其他父文件夹。',
      '项目名称重复。请在连接前重命名其中一个项目。',
      '请保存打开的标签页，等待文件操作完成后再切换文件夹。',
      '文件夹不可用。请再次点击并选择其父文件夹以恢复访问。'
    ]
  };
  function text(index) {
    const code = window.BridgeLocale?.code || 'en';
    return (messages[code === 'zh-CN' ? 'zh' : code] || messages.en)[index];
  }
  class WorkspaceError extends Error {}
  function stop(index) { throw new WorkspaceError(text(index)); }
  async function optional(get) {
    try { return await get(); }
    catch (error) { if (error.name !== 'NotFoundError') throw error; }
  }
  async function verify(root, initialize) {
    if (root.kind !== 'directory' || root.name !== folder) stop(3);
    const file = await optional(()=>root.getFileHandle(marker));
    if (file) {
      const data = await file.getFile();
      if (data.size > 512 || (await data.text()).trim() !== identity) stop(3);
      return;
    }
    if (!initialize) stop(3);
    // Never adopt an existing nonempty directory, even if it contains projects.
    for await (const entry of root.values()) stop(3);
    const handle = await root.getFileHandle(marker,{create:true});
    if ((await handle.getFile()).size) stop(3);
    const writer = await handle.createWritable();
    try {
      await writer.write(identity);
      await writer.close();
    } catch (error) {
      await writer.abort().catch(()=>{});
      throw error;
    }
  }
  async function choose() {
    const parent = await picker({...access,id:'bridge-pc-projects'});
    // Selecting a known workspace directly should never create a nested copy.
    const direct = parent.name === folder;
    const display = (direct ? folder : parent.name + '/' + folder) + '/projects';
    if (!window.confirm(text(0) + '\n\n' + display)) return null;
    const root = direct ? parent : await parent.getDirectoryHandle(folder,{create:true});
    await verify(root,!direct);
    return root;
  }
  async function recover(root) {
    if (root.name !== folder || root.kind !== 'directory') stop(3);
    if (await root.queryPermission(access) !== 'granted' &&
        await root.requestPermission(access) !== 'granted') stop(6);
    await verify(root,false);
    return root;
  }
  async function checkNames(app,root) {
    // ProjectManager indexes both stores by name. Do not silently shadow one.
    const projects = await optional(()=>root.getDirectoryHandle('projects'));
    if (!projects) return;
    const key = name=>name.normalize('NFC').toLowerCase();
    const names = new Set(['bridge-temp-project','__ob__','__v_skip',
      ...Object.getOwnPropertyNames(Object.prototype).map(key)]);
    const local = await app.fileSystem.getDirectoryHandle('~local/projects');
    for await (const item of local.values()) names.add(key(item.name));
    for await (const item of projects.values()) {
      if (item.kind !== 'directory') continue;
      if (names.has(key(item.name))) throw new WorkspaceError(text(4) + '\n\n' + item.name);
      names.add(key(item.name));
    }
  }
  function checkReady(app) {
    if (window.workshopBusy?.() || window.SBDesigner?.busy() || window.SBStudio?.active() || window.SBEntityStudio?.active() || app.taskManager.hasRunningTasks ||
        app.projects.some(pr=>pr.tabSystems.some(t=>t.hasUnsavedTabs))) stop(5);
  }
  async function mount(app,root) {
    // Keep local projects, open tabs and the active project index alive. The
    // upstream loadProjects() clears all of them before its first await.
    const manager = app.projectManager;
    for (const project of app.projects.filter(p=>!p.isLocal))
      await manager.removeProject(project,false); // unregister only, never delete
    app.fileSystem.setup(root);
    const projects = await root.getDirectoryHandle('projects',{create:true});
    for await (const item of projects.values()) {
      if (item.kind === 'directory' && await optional(()=>item.getFileHandle('config.json')))
        await manager.addProject(item,false,true);
    }
    await manager.storeProjects(undefined,true);
  }
  async function connect(app, chooseNew, read, save) {
    try {
      if (!picker) stop(2);
      if (!chooseNew && linked && !chooseNext) {
        await recover(linked);
        return true;
      }
      checkReady(app);
      const saved = await read();
      const root = chooseNew || chooseNext || !saved ? await choose() : await recover(saved);
      if (!root) return false;
      await checkNames(app,root);
      checkReady(app);
      const previous = app.fileSystem.baseDirectory;
      const prior = linked;
      const current = app.selectedProject;
      if (prior && await prior.isSameEntry(root)) {
        chooseNext = false;
        return true;
      }
      try {
        await mount(app,root);
        await save(root); // IndexedDB stores only the dedicated child handle.
      } catch (error) {
        if (prior) await mount(app,previous);
        else {
          for (const project of app.projects.filter(p=>!p.isLocal))
            await app.projectManager.removeProject(project,false);
          app.fileSystem.setup(previous);
        }
        if (app.projectManager.getProject(current)) await app.projectManager.selectProject(current);
        throw error;
      }
      linked = root;
      chooseNext = false;
      app.bridgeFolderSetup.dispatch();
      return true;
    } catch (error) {
      if (error.name === 'AbortError') return false;
      chooseNext = true;
      window.alert(error instanceof WorkspaceError ? error.message : text(6));
      return false;
    }
  }
  async function openFolder() {
    if (!picker) { window.alert(text(2)); return false; }
    const {A} = await import('/assets/main-eeb31a7b.js');
    const app = await A.getApp();
    await app.projectManager.projectReady.fired;
    const ok = await app.setupBridgeFolder(!!linked);
    if (ok) window.alert(text(1));
    return ok;
  }
  window.BridgeWorkspace = Object.freeze({
    openFolder, connect, supported:!!picker, get connected() { return !!linked; }
  });
})();
