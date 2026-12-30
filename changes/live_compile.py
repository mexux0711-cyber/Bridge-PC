"""Bind Live Sync to the pinned Dash service without sharing a writable output."""
import re


def patch(name, source):
    def replace(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError(f'Unexpected Live Sync anchor in {name}: {old[:72]}')
        source = source.replace(old, new)

    # Mirror the editor's existing recursive walker in the directory listings
    # used by Dash. A Chromium temporary file may disappear before copyFile.
    # Never remove the writer's file, even after a successful export.
    if name in ('main-eeb31a7b.js', 'Main-7292a767.js', 'Service-8bb3f4a7.js'):
        source, count = re.subn(
            r'([a-z])\.kind==="file"&&\1\.name==="\.DS_Store"',
            r'\1.kind==="file"&&(\1.name===".DS_Store"||\1.name.endsWith(".crswap"))',
            source)
        if count != 2:
            raise ValueError(f'Unexpected directory listing hooks in {name}: {count}')

    if name == 'main-eeb31a7b.js':
        # Use the same comlink serializers as bridge, including virtual projects.
        source += """
export {Ro as liveZip};
export function liveWorker(){
 const worker=new Eg(), Service=Mn(worker);
 Zn(worker);
 return {worker,service:new Service()};
}
"""
        replace('this._selectedProject=t,d.eventSystem.dispatch("disableValidation",null)',
                'this._selectedProject=t,globalThis.LiveCompiler?._select(this.currentProject),d.eventSystem.dispatch("disableValidation",null)')
        replace('await this.activate(!0),this.refreshing=!1)}async openFile(',
                'await this.activate(!0),this.refreshing=!1,globalThis.LiveCompiler?._notify(this,"refresh"))}async openFile(')
        replace('await this.compilerService.build()}async getFileFromDiskOrTab(',
                'await this.compilerService.build(),globalThis.LiveCompiler?._notify(this,"refresh")}async getFileFromDiskOrTab(')
        # ScriptIndex already runs after each successful file or workshop change,
        # including additions, batched saves, renames and removals.
        source, count = re.subn(r'globalThis\.ScriptIndex\.notify\(this,(?:\[e\]|\[e,t\]|e|n\.flat\(\))\)',
                                r'\g<0>;globalThis.LiveCompiler?._notify(this,"save")', source)
        if count != 5:
            raise ValueError('Unexpected save notification count')
        replace('async handleComMojangDrop(t){await this.set(t),this._hasComMojang&&await this.app.projectManager.recompileAll()}',
                'async handleComMojangDrop(t){return globalThis.LiveSyncUI.open()}')
        replace('async setOutputFolder(){this.isLoading=!0;const[s]=await ci()??[];if(this.isLoading=!1,!s)return;(await d.getApp()).comMojang.handleComMojangDrop(s),this.$emit("closeWindow")}',
                'async setOutputFolder(){this.$emit("closeWindow");return globalThis.LiveSyncUI.open()}')
        # A recompile on disconnect must never use a stale com.mojang handle.
        replace('async unlink(){await this.app.projectManager.recompileAll(),await _t(St)}',
                'async unlink(){this._hasComMojang=!1,this._hasComMojangHandle=!1,await _t(St),await this.app.projectManager.recompileAll()}')
    elif name == 'Service-8bb3f4a7.js':
        # Cached Dash records and explicit update requests bypass enumeration.
        replace('async copyFile(e,t,n=this){const i=await this.readFile(e);',
                'async copyFile(e,t,n=this){if(e.endsWith(".crswap")||t.endsWith(".crswap"))return;const i=await this.readFile(e);')
        replace('async updateFiles(e,t=!0){var n;if(!this.isCompilerActivated||e.length===0)return;',
                'async updateFiles(e,t=!0){var n;e=e.filter(p=>!p.endsWith(".crswap"));if(!this.isCompilerActivated||e.length===0)return;')
        source = 'import "/live-compile.js";\n' + source
        replace('class xd extends Yi{',"""class xd extends Yi{
 async live(t,options){
  if(!cr.hasFired)await cr.loadData();
  const fs=await this.createFileSystem(t),fileType=new vl;
  fileType.setPluginFileTypes(options.types);
  const make=async (input,report)=>{
   const dash=new Ad(input,undefined,{config:options.config,mode:"production",
    console:report,fileType,packType:new vd,verbose:false,requestJsonData:path=>cr.readJSON(path)});
   await dash.setup(cr);
   return dash;
  };
  return globalThis.superiorCompile(this,fs,make,options,Le.parse.bind(Le),async (code,name)=>{
   await kr;
   Ro(code,{filename:name,jsc:{parser:{syntax:"ecmascript",topLevelAwait:true},target:"es2020"}});
  });
 }
""")
        # Several pinned hooks intentionally use allSettled. For live deployment
        # any such rejection invalidates the staged build, even if Dash continues.
        for expr in ['await Promise.allSettled(n)}async transformFile',
                     'await Promise.allSettled(n),await Promise.allSettled(e.map(async i=>{const s=await this.dash.plugins.runRequireHooks(i);i.setRequiredFiles(s)}))',
                     'await Promise.allSettled(this.copyFilePromises),this.copyFilePromises=[]',
                     'await Promise.allSettled(this.pluginsFor("buildEnd").map(e=>e.runBuildEndHook()))']:
            replace(expr,expr.replace('await Promise.allSettled(', 'await superiorSettle(this.dash,'))
        source += """
async function superiorSettle(dash,jobs){
 const results=await Promise.allSettled(jobs);
 if(dash.console.superior&&results.some(r=>r.status==="rejected"))throw Error("compile");
 return results;
}
"""
    return source
