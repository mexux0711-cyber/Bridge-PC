# IMe, GPL-3.0. Re-run from the root on bridge. 2.7.54.
from pathlib import Path
import json, zipfile, subprocess, sys, hashlib
import bedrock
import block_presets
import manifest
import script_import, script_index, identity, live_compile
from upstream_fixes import fix_entry,fix_locale
here=Path('changes')
assets=Path('app/assets')
sys.path.insert(0,'v3')
import labels
labels.build(assets)
data=here/'dev.zip'
assert hashlib.sha256(data.read_bytes()).hexdigest()=='eff18d97c7e7d52346ebe297ac4bc61863e6e517f9f848ee89c9feb380ddf7e4'
def encode(o):return json.dumps(o,separators=(',',':'),ensure_ascii=False).encode()
groups='blocks items entities biomes effects enchantments dimensions'.split()
catalog={'tag':'v1.26.70.3','groups':{g:sorted(set(x['name'] for x in json.loads(Path('modern',g).read_text())['data_items'])) for g in groups}}
(assets/'catalog.json').write_bytes(encode(catalog))
with zipfile.ZipFile(data) as z,zipfile.ZipFile(here/'updated.zip','w') as w:
 config=bedrock.targets(json.loads(z.read('packages/minecraftBedrock/formatVersions.json')))
 for f in z.infolist():
  name=f.filename
  if name==block_presets.PACKAGE+block_presets.DIRECTORY+'blank/':
   block_presets.add_basic(z,w)
  raw=block_presets.patch(name,fix_entry(name,z.read(f)))
  # Only the built-in default for newly created packs. Existing pack icons are user data.
  if name=='packages/common/packIcon.png': raw=(assets/'img/superior.png').read_bytes()
  if name=='packages/minecraftBedrock/lightningCaches.json': raw=encode(bedrock.tag_index(json.loads(raw)))
  if name=='packages/minecraftBedrock/formatVersions.json':
   raw=encode(config)
  if name=='packages/minecraftBedrock/schemas.json':
   d=json.loads(raw)
   patterns=bedrock.patch(d,config)
   manifest.patch(d)
   enums=d['file:///data/packages/minecraftBedrock/schema/general/vanilla/identifiers.json']['definitions']
   for g,k in zip(groups,['block','item','entity','biome']):
    for prefix in ['prefixed_', '' if k=='biome' else 'unprefixed_']:
     seq=enums[prefix+k+'_identifiers']['enum']
     add={i if prefix=='prefixed_' else i.split(':')[1] for i in catalog['groups'][g]}-set(seq)
     print(prefix+k,len(add),'new IDs')
     seq.extend(sorted(add))
   raw=encode(d)
  w.writestr(f,raw)
subprocess.run([sys.executable,'script-update/patch.py',str(here/'updated.zip'),str(assets/'packages.zip')],check=True)
with zipfile.ZipFile(assets/'packages.zip') as prepared:
 assert prepared.read('packages/common/packIcon.png')==(assets/'img/superior.png').read_bytes()
size=str((assets/'packages.zip').stat().st_size)
revision=hashlib.sha256((assets/'packages.zip').read_bytes()).hexdigest()[:16]
def single(s,old,new):
 assert s.count(old)==1,(old,s.count(old))
 return s.replace(old,new)
for path in (here/'original').glob('*.js'):
 s=path.read_text()
 assert '1041613' in s and 'savedDataForVersion' in s
 s=s.replace('1041613',size).replace('savedDataForVersion','savedDataForVersionMobile10_'+revision)
 if path.name.startswith('main-'):
  s=bedrock.tree_support(labels.apply(fix_locale(s)),patterns)
  s=block_presets.editor(s)
  toggles=zipfile.ZipFile(data).read("packages/minecraftBedrock/experimentalGameplay.json").decode()
  s=single(s,'c(this,"experimentalToggles",[]);c(this,"projectNameRules"','c(this,"experimentalToggles",'+toggles+');c(this,"projectNameRules"')
  s=single(s,'useLangForManifest:!1,experimentalGameplay:{},uuids:', 'mobileScript:!1,useLangForManifest:!1,experimentalGameplay:{},uuids:')
  v='t("v-switch",{attrs:{inset:"",dense:"",label:i.t("windows.createProject.bdsProject")}'
  s=single(s,v,'''i.state.createOptions.packs.includes("behaviorPack")&&i.state.createOptions.targetVersion==="1.26.70"&&!i.state.createOptions.experimentalGameplay.enableGameTestFramework?t("v-switch",{attrs:{inset:"",dense:"",label:globalThis.BridgeLocale.text("Script API estable")+" · Server 2.12.0 + UI 2.4.0"},model:{value:i.state.createOptions.mobileScript,callback:function(n){e.$set(i.state.createOptions,"mobileScript",n)},expression:"state.createOptions.mobileScript"}}):e._e(),'''+v)
  active='i.mobileScript&&i.targetVersion==="1.26.70"&&!i.experimentalGameplay.enableGameTestFramework'
  v='this.type==="data"&&i.experimentalGameplay.enableGameTestFramework&&'
  s=single(s,v,'this.type==="data"&&'+active+'&&(n.modules.push({type:"script",language:"javascript",uuid:$(),entry:"scripts/main.js",version:[1,0,0]}),n.dependencies??=[],n.dependencies.push({module_name:"@minecraft/server",version:"2.12.0"},{module_name:"@minecraft/server-ui",version:"2.4.0"}));'+v)
  v='i.experimentalGameplay.enableGameTestFramework&&(await t.mkdir("BP/scripts",{recursive:!0}),await t.writeFile("BP/scripts/main.js",""))'
  template="// Añade tus eventos desde Crear o escribe el código aquí."
  s=single(s,v,'('+active+'||i.experimentalGameplay.enableGameTestFramework)&&(await t.mkdir("BP/scripts",{recursive:!0}),await t.writeFile("BP/scripts/main.js",'+active+'?globalThis.BridgeLocale.text('+json.dumps(template)+')+"\\n"'+':""))')
  # Add editable cards to the copy only, outside both game packs. A file with
  # the same name from a different author must never be silently replaced.
  s=single(s,"class rn{constructor(e){this.handle=e}async package(e){","class rn{constructor(e){this.handle=e}async package(e,cards){")
  s=single(s,"},e),new Promise((i,n)=>Ro(t,{level:6}", """},e),(() => {
   if (!cards) return;
   const path = "bridge-mobile-cards.json";
   if (Object.prototype.hasOwnProperty.call(t,path)) {
    let old;
    try { old=JSON.parse(new TextDecoder().decode(t[path])) } catch {}
    if(old?.format!=="bridge-mobile/1")throw Error(globalThis.BridgeLocale.text("El archivo ")+path+globalThis.BridgeLocale.text(" ya existe. Cámbiale el nombre para incluir tus fichas."));
   }
   t[path]=new TextEncoder().encode(JSON.stringify(cards));
  })(),new Promise((i,n)=>Ro(t,{level:6}""")
  s+="""\nexport async function mobileBackup(project,cards){return new rn(project.baseDirectory).package(new Set(["builds"]),cards)}
export async function mobileOpenCopy(file){return hs({name:file.name,getFile:async()=>file},true)}
"""

  s+='\nexport async function mobileCompile(project){const service=await project.createDashService("production");await service.build();const folder=await project.fileSystem.getDirectoryHandle("builds/dist");return new rn(folder).package()}\n'
  anchor='...e.options.isReadOnly?[tn(e)]:await ur(e),{type:"divider"},bm(e)'
  s=single(s,anchor,'...e.options.isReadOnly?[tn(e)]:await ur(e),...(globalThis.SBEntities?.menu(e)||[]),...(globalThis.SBLibrary?.menu(e)||[]),{type:"divider"},bm(e)')
  s=script_index.patch(s)
  import portable
  s=portable.patch(s)
  # Apply only authenticated, inert additions before Monaco and the tree share the data.
  anchor='async loadStaticSchemas(t,i=!1){if(!hi){const n=await t.getFile(),a=JSON.parse(await n.text());'
  s=single(s,anchor,anchor+'if(i)await globalThis.SuperiorDefinitions?.apply(a);')
 s=script_import.patch(path.name,s)
 s=live_compile.patch(path.name,s)
 import block_export, write_queue
 s=write_queue.patch(path.name,block_export.patch(path.name,s))
 (assets/'assets'/path.name).write_text(s)
if Path('validator/multi.py').exists() and '--multi' in sys.argv:
 subprocess.run([sys.executable,'validator/multi.py',str(assets/'assets'/'main-eeb31a7b.js')],check=True)
# Apply branding after the last upstream rewrite. A changed anchor stops preparation.
identity.apply(assets)
subprocess.run([sys.executable, "-X", "utf8", "brand/check.py"], check=True)
