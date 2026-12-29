"""Update bridge. v2 packages.zip with local, versioned Script API type definitions."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib,json,re,sys
BASE=Path(__file__).resolve().parent
DIR='packages/minecraftBedrock/'
KEY=DIR+'fileDefinitions.json'
PREFIX='types/mobile/'
def standard_library():
 # Reuse the exact ECMAScript declarations shipped with Monaco. Never run
 # upstream JS during extraction. Browser DOM types don't describe Bedrock.
 worker=BASE.parent/'app/assets/assets/ts.worker-84318135.js'
 s=worker.read_text(encoding='utf-8')
 p=re.compile(r'Ri\["(lib\.es[^"]+\.d\.ts)"\]=`((?:\\.|[^`])*)`')
 libs={name:source.replace('\\`','`') for name,source in p.findall(s)
       if name=='lib.es5.d.ts' or re.fullmatch(r'lib\.es20\d\d\.(?!full)[\w.]+\.d\.ts',name)}
 if len(libs)!=35 or not all('${' not in s and '\\' not in s for s in libs.values()):
  raise ValueError('Check the pinned Monaco ECMAScript declarations')
 return '\n'.join(libs.values()).encode('utf-8')
def patch(src,dst):
 assert Path(src).resolve()!=Path(dst).resolve()
 refs=json.loads((BASE/'sources.json').read_text())
 assert len(refs)==len({r['file'] for r in refs})==len({(r['name'],r['version']) for r in refs})
 assert all(r['file']==r['name'].split('/')[1]+'-'+r['version']+'.d.ts' for r in refs)
 assert {('@minecraft/server',f'2.{n}.0') for n in range(13)}<={(r['name'],r['version']) for r in refs}
 with ZipFile(src) as z, ZipFile(dst,'w',compression=ZIP_DEFLATED,compresslevel=8) as out:
  defs=json.loads(z.read(KEY))
  js=next(x for x in defs if x['id']=='gameTest')
  versions={(r['name'],r['version']) for r in refs}
  def keep(rule):
   if not isinstance(rule,dict):return True
   if rule.get('definition','').startswith(PREFIX):return False
   # In the pinned upstream archive this rule requested 1.0.0-beta but
   # downloaded declarations for 0.1.0-beta, even without a manifest dependency.
   if rule.get('moduleName')=='@minecraft/server-editor':return False
   deps=rule.get('requires',{}).get('dependencies',[])
   return not any((dep['module_name'],dep.get('version')) in versions for dep in deps)
  js['types']=[rule for rule in js['types'] if keep(rule)]
  if any(isinstance(rule,dict) and rule.get('definition','').startswith('http') for rule in js['types']):
   raise ValueError('Review and pin new remote Script API definitions before building')
  for r in refs:
   name=r['name']
   rule={'moduleName':name,'definition':PREFIX+r['file']}
   if name not in ('@minecraft/vanilla-data','@minecraft/common'):
    rule['requires']={'dependencies':[{'module_name':name,'version':r['version']}]}
   js['types'].append(rule)
  # The bridge data loader needs explicit parent directories before files.
  assert DIR+'types/' in z.namelist()
  for entry in z.infolist():
   if entry.filename.startswith(DIR+PREFIX):continue
   content=json.dumps(defs,ensure_ascii=False,separators=(',',':')).encode() if entry.filename==KEY else z.read(entry)
   out.writestr(entry,content)
  out.writestr(DIR+PREFIX,b'')
  out.writestr(DIR+PREFIX+'ecmascript.d.ts',standard_library())
  for r in refs:
   data=(BASE/'types'/r['file']).read_bytes()
   assert hashlib.sha256(data).hexdigest()==r['dts_sha256']
   out.writestr(DIR+PREFIX+r['file'],data)
  for p in ('LICENSE-Minecraft.txt','sources.json'):out.write(BASE/p,DIR+PREFIX+p)
 print('Updated package size',Path(dst).stat().st_size)
if __name__=='__main__':patch(*sys.argv[1:])
