"""Review compiled bytes immediately before compression. Keep project backups independent."""
def patch(name, source):
    if name != 'main-eeb31a7b.js':
        return source

    def replace(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError('Review upstream block export anchor: ' + old[:80])
        source = source.replace(old, new)

    replace('async package(e,cards,portable=false){', 'async package(e,cards,portable=false,review){')
    anchor='portable&&superiorPortableNames(Object.keys(t)),new Promise((i,n)=>Ro(t,{level:6}'
    replace(anchor, 'portable&&superiorPortableNames(Object.keys(t)),review&&(t=await review(t)),t===null?null:new Promise((i,n)=>Ro(t,{level:6}')
    replace('async function mobileCompile(project){', 'async function mobileCompile(project,review=false,kind,tx){')
    replace('return new rn(folder).package()}',
            'return new rn(folder).package(undefined,undefined,false,review?table=>SBBlockAssist.packageReview(project,table,kind,tx):null)}')
    # Delay the original opt-in version increment until the export has been reviewed.
    # Bump the copies in the output only. Cancel leaves both project manifests untouched.
    start=source.index('async function Rr(){')
    end=source.index('async function Sy()',start)
    old=source[start:end]
    if old.count('incrementVersionOnExport') != 1 or old.count('await Ji(i,await t.package(),s.fileSystem)') != 1:
        raise ValueError('Review upstream pack exporter')
    # Keep the upstream path for projects without block-bearing packs.
    replace(old,old.replace('async function Rr(){','async function superiorOtherExport(){',1)+'''async function Rr(){
 const app=await d.getApp(),project=app.project;
 const available=project.config.getAvailablePacks();
 if(!("behaviorPack" in available||"resourcePack" in available))return superiorOtherExport();
 app.windows.loadingWindow.open();
 try{
  await LiveState.exportPack(project,superiorAuto(),tx=>mobileCompile(project,true,null,tx),async bytes=>{
   const i=project.config.resolvePackPath(void 0,`builds/${project.name}.mcaddon`);
   if(!bn&&!j.value){await Ji(i,bytes,app.fileSystem);return true}
   const saved=await LiveState.download(new Blob([bytes],{type:"application/octet-stream"}),se(i));
   if(saved&&j.value&&app.project===project){
    try{await app.fileSystem.writeFile(i,bytes)}catch(err){console.warn(err)}
   }
   return saved;
  });
 }catch(err){console.error(err);new z({description:BridgeLocale.text("No se pudo exportar. Abre Revisar y comprueba los archivos del proyecto.")})}
 finally{app.windows.loadingWindow.close()}
}
function superiorAuto(){return b?.projects?.incrementVersionOnExport??j.value}
export function mobileDeliver(project,kind){
 const name=project.name+(kind?"-"+kind+".mcpack":".mcaddon");
 return LiveState.exportPack(project,superiorAuto(),tx=>mobileCompile(project,true,kind,tx),
   bytes=>LiveState.download(new Blob([bytes],{type:"application/octet-stream"}),name));
}''')
    anchor='async function Bd(){const{languages:s}=await M();'
    replace(anchor,anchor+'globalThis.SBBlockAssist?.editor(await M(),()=>d.getApp());')
    # A rejected save must keep the tab open and must not trigger Live Sync.
    replace('this.close("save");const t=await d.getApp();await((i=t.tabSystem)==null?void 0:i.save(this.tab)),await((n=t.tabSystem)==null?void 0:n.close(this.tab,!1))',
            'if(this.saving)return;this.saving=true;try{const t=await d.getApp();await t.tabSystem?.save(this.tab);if(this.tab.isUnsaved){this.close("cancel");return}this.close("save");await t.tabSystem?.close(this.tab,false)}finally{this.saving=false}')
    replace('async noSave(){var i;this.close("close")',
            'async noSave(){var i;superiorCodeRescue.discard(this.tab);this.close("close")')
    replace('!t.isForeignFile&&t instanceof L&&(this.project.beforeFileSave.dispatch',
            '!t.isForeignFile&&t instanceof L&&!(t instanceof At&&t.isUnsaved)&&(this.project.beforeFileSave.dispatch')
    anchor='async saveAs(){if(xa){const i=await this.fileHandle.getFile()'
    replace(anchor,anchor.replace('if(xa)', 'if(this.editorModel&&!this.editorModel.isDisposed()&&this.isUnsaved)return superiorCodeRescue.copy(this);if(xa)'))
    source += '\nimport * as superiorCodeRescue from "../code-rescue.js";\n'
    anchor='this.initialVersionId=this.editorModel.getAlternativeVersionId(),this.modelLoaded.dispatch()'
    replace(anchor,anchor.replace('this.modelLoaded','await superiorCodeRescue.opened(this,p),this.modelLoaded'))
    replace('Cd(this),this.fileDidChange()', 'Cd(this),this.fileDidChange(),superiorCodeRescue.changed(this)')
    anchor='onDestroy(){var t;this.disposables.forEach(i=>i==null?void 0:i.dispose()),(t=this.editorModel)'
    replace(anchor,anchor.replace('var t;', 'var t;superiorCodeRescue.detach(this);'))
    replace('const t=await this.writeFile(this.editorModel.getValue());d.eventSystem.dispatch("modifiedProject",null),t&&(this.setIsUnsaved(!1),this.initialVersionId=this.editorModel.getAlternativeVersionId())',
            'if(await superiorCodeRescue.persist(this))d.eventSystem.dispatch("modifiedProject",null)')
    return source
