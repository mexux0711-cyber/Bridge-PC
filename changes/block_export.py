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
    replace('async function mobileCompile(project){', 'async function mobileCompile(project,review=false,kind){')
    replace('return new rn(folder).package()}',
            'return new rn(folder).package(undefined,undefined,false,review?table=>SBBlockAssist.packageReview(project,table,kind):null)}')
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
 const bump=(b?.projects?.incrementVersionOnExport??j.value)?{storage:localStorage}:null;
 app.windows.loadingWindow.open();
 try{
  await(await project.createDashService("production")).build();
  const t=new rn(await project.fileSystem.getDirectoryHandle("builds/dist",{create:!0}));
  const i=project.config.resolvePackPath(void 0,`builds/${project.name}.mcaddon`);
  const bytes=await t.package(undefined,undefined,false,table=>SBBlockAssist.packageReview(project,table,null,bump));
  if(bytes&&app.project===project){await Ji(i,bytes,app.fileSystem);bump?.commit?.()}
 }catch(err){console.error(err);new z({description:BridgeLocale.text("No se pudo exportar. Abre Revisar y comprueba los archivos del proyecto.")})}
 finally{app.windows.loadingWindow.close()}
}''')
    anchor='async function Bd(){const{languages:s}=await M();'
    replace(anchor,anchor+'globalThis.SBBlockAssist?.editor(await M(),()=>d.getApp());')
    return source
