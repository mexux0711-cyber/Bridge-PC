"""Checked adapters for the 2.7.54 file detector, dropper and pack explorer."""
from pathlib import Path


def patch(name,source):
    def once(anchor,replacement):
        nonlocal source
        if source.count(anchor)!=1:
            raise ValueError(f'Review the {name} import adapter: {anchor[:80]}')
        source=source.replace(anchor,replacement)

    # The renderer inherits the first-extension match from the vendor module.
    # Override it in its subclass. Workers carry independent copies.
    if name in ('Main-7292a767.js','Service-8bb3f4a7.js'):
        arg='t' if name.startswith('Main-') else 'e'
        method='async guessFolder('+arg+'){'
        once(method,method+r'''if(/\.(?:[jt]s|mcfunction)$/i.test('''+arg+r'''.name)){
          const handle='''+arg+r''',file=await handle.getFile(),cfg=this.projectConfig;
          const input={path:file.webkitRelativePath||handle.name,text:file.size<=2097152?await file.text():"",config:cfg?.get?.()};
          const guess=globalThis.ScriptDetect.classify(input);
          return cfg?.resolvePackPath?.(void 0,guess.dir)??guess.dir;
        }''')
        return Path('app/assets/script-detect.js').read_text(encoding='utf-8')+'\n'+source

    if name!='main-eeb31a7b.js':
        raise ValueError('Unexpected editor import bundle '+name)
    base='class vr extends Jo{'
    once(base,base+'''async guessFolder(handle){
      if(globalThis.ScriptFiles.supported(handle.name))
        return globalThis.ScriptImport.guess(handle,this.projectConfig,d.instance?.project);
      return super.guessFolder(handle)
    }''')
    # Every route accepts one batch. Leave unrelated formats and detached
    # opening to the existing handlers. Always honor an explicit pack folder.
    once('async importFile(e){this.app.isNoProjectSelected',
         'async importFile(e){if(await ScriptImport.route(this.app,[e]))return!0;this.app.isNoProjectSelected')
    once('async onSave(e){const t=await d.getApp(),i=await d.fileType.guessFolder(e)',
         'async onSave(e){if(await ScriptImport.route(await d.getApp(),[e]))return;const t=await d.getApp(),i=await d.fileType.guessFolder(e)')
    once('for(const i of t)await s.fileDropper.importFile(i)||s.project.openFile(i,{isTemporary:!1})',
         'if(!await ScriptImport.route(s,t))for(const i of t)await s.fileDropper.importFile(i)||s.project.openFile(i,{isTemporary:!1})')
    once('!!s.files.length)for(const t of s.files)await e.fileDropper.importFile(t)',
         '!!s.files.length&&!await ScriptImport.route(e,s.files))for(const t of s.files)await e.fileDropper.importFile(t)')
    once('for(const i of t){const n=await i;n!==null&&await this.import(n)}',
         'const batch=(await Promise.all(t)).filter(Boolean);if(!await ScriptImport.route(this.app,batch))for(const n of batch)await this.import(n)')
    once('async importFolder(e){await this.app.folderImportManager.onImportFolder(e)}',
         'async importFolder(e){if(!await ScriptImport.route(this.app,[e]))await this.app.folderImportManager.onImportFolder(e)}')
    once('for(const i of e)await ns({moveHandle:i,toHandle:s.handle});',
         'if(await ScriptImport.explorer(await d.getApp(),s,e))return;for(const i of e)await ns({moveHandle:i,toHandle:s.handle});')
    once('const a=await Promise.all(n);for(const o of a)!o||(ct.item=o,await i.onTrigger());',
         'const a=await Promise.all(n);if(await ScriptImport.explorer(await d.getApp(),this.directoryWrapper,a.filter(Boolean)))return;for(const o of a)!o||(ct.item=o,await i.onTrigger());')
    # Convert a web File into the same detached handle as the WebView picker.
    source+='\nexport async function detachedScript(file){const h=C(new le(null,file.name,new Uint8Array(await file.arrayBuffer())));await h.setupDone.fired;return h}\n'
    return source
