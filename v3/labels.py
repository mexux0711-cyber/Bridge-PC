"""Validate the mobile catalog and register the additional bridge locales."""
from pathlib import Path
import json
import re

ROOT=Path('v3')
LANGUAGES=json.loads((ROOT/'languages.json').read_text())
ADDITIONS={
 'es': ('Forma de vóxeles','Formas de vóxeles','Añade plantillas y sugerencias para definir formas de bloque.','Proyectiles personalizados','Sugiere opciones experimentales para proyectiles.'),
 'pt': ('Forma de vóxeis','Formas de vóxeis','Adiciona modelos e sugestões para definir formas de blocos.','Projéteis personalizados','Sugere opções experimentais para projéteis.'),
 'fr': ('Forme de voxel','Formes de voxels','Ajoute des modèles et des suggestions pour les formes de blocs.','Projectiles personnalisés','Propose des options expérimentales pour les projectiles.'),
 'ru': ('Воксельная форма','Воксельные формы','Добавляет шаблоны и подсказки для форм блоков.','Пользовательские снаряды','Подсказки для экспериментальных настроек снарядов.'),
 'zh-CN': ('体素形状','体素形状','为方块形状启用模板和建议。','自定义投射物','显示投射物实验选项的建议。'),
 'zh-TW': ('體素形狀','體素形狀','為方塊形狀啟用範本和建議。','自訂投射物','顯示投射物實驗選項的建議。'),
 'de': ('Voxelform','Voxelformen','Vorlagen und Vorschläge für Blockformen aktivieren.','Eigene Projektile','Experimentelle Optionen für Projektile vorschlagen.')
}

def encode(value):
 return json.dumps(value,ensure_ascii=False,separators=(',',':'))

def leaves(value,prefix=''):
 if isinstance(value,dict):
  return {k:v for key,obj in value.items() for k,v in leaves(obj,prefix+'/'+key).items()}
 if isinstance(value,list):
  return {k:v for i,obj in enumerate(value) for k,v in leaves(obj,prefix+'/'+str(i)).items()}
 return {prefix:value}

def unique(pairs):
 result=dict(pairs)
 if len(result)!=len(pairs):
  raise ValueError('Duplicate key in translation file')
 return result

def load(path):
 return json.loads((ROOT/path).read_text(),object_pairs_hook=unique)

# The upstream chunks are pinned in dependencies.json. Merge the missing
# entries into a separate output so the verified input remains unchanged.
def extend(folder,code):
 chunk=next(f for f in folder.glob(code+'-*.js') if not f.name.endswith('-mobile.js'))
 raw=chunk.read_text().split('JSON.parse(')[1].split(');export')[0][1:-1]
 root=json.loads(raw.replace('\\\\','\\').replace("\\'","'"))
 if code=='zh-TW':
  # The older Traditional Chinese file uses plain labels where the editor
  # expects objects. Retain each label and allow fallback on child keys.
  for parent,key in [(root['windows']['createProject'],'projectName'),
                     (root['windows']['projectChooser'],'newProject'),
                     (root['fileDropper'],'importMethod')]:
   parent[key]={'name':parent[key]}
  return root
 for path,label in load(code+'-extra.json').items():
  keys=path.strip('/').split('/')
  part=root
  for key in keys[:-1]:part=part.setdefault(key,{})
  part[keys[-1]]=label
 return root

def build(assets):
 folder=assets/'assets'
 es={}
 for suffix in 'abc':
  section=load('es-'+suffix+'.json')
  assert not set(section).intersection(es)
  es.update(section)
 base=leaves(load('en.json'))
 for code,extras in ADDITIONS.items():
  if code=='es':locale=es
  elif code in ('zh-CN','zh-TW','ru'):locale=extend(folder,code)
  else:locale=load(code+'.json')
  translated=leaves(locale)
  if code not in ('zh-CN','zh-TW'):
   assert base.keys()==translated.keys(),(code,set(base)^set(translated))
  if code=='zh-CN':assert base.keys()<=translated.keys()
  for k,v in base.items():
   if code=='zh-TW' and k not in translated:continue
   assert translated[k] and sorted(re.findall(r'{{.*?}}',v))==sorted(re.findall(r'{{.*?}}',translated[k])),(code,k,v,translated[k])
  shape,title,description,projectile,hint=extras
  locale['fileType']['voxelShape']=shape
  locale.setdefault('experimentalGameplay',{})['experimentalVoxelShapeFeatures']={'name':title,'description':description}
  locale['experimentalGameplay']['experimentalCustomProjectileFeatures']={'name':projectile,'description':hint}
  (folder/(code+'-mobile.js')).write_text('export default '+encode(locale)+';\n')
 rows=load('mobile.json')
 for path in sorted(ROOT.glob('*-settings-i18n.json')):
  for phrase,entry in load(path.name).items():
   if phrase in rows and entry!=rows[phrase]:
    raise ValueError('Conflicting translations for '+phrase)
   rows[phrase]=entry
 supported={o['ui'] for o in LANGUAGES.values()}
 for key,row in rows.items():
  assert set(row)==supported-{'es'},(key,set(row)^supported)
  for lang,text in row.items():
   assert isinstance(text,str) and text.strip() and text.count('\n')==key.count('\n'),(lang,key,text)
 strings={lang:{k:v[lang] for k,v in rows.items()} if lang!='es' else {} for lang in sorted(supported)}
 (folder/'mobile.js').write_text('globalThis.MobileLanguages='+encode(dict(languages=LANGUAGES,strings=strings))+';\n')
 # Only static Android labels and JSON diagnostics need to be read by Java.
 toolbar=set(load('picker-settings-i18n.json'))
 for name in ['Main','TextEditor','JsonCheck']:
  source=Path('app',name+'.java').read_text()
  for raw in re.findall(r'\b(?:tr|fail)\(("(?:[^"\\]|\\.)*")',source):
   key=json.loads(raw)
   if key!='JSON':toolbar.add(key)
 assert toolbar<=rows.keys(),toolbar-rows.keys()
 # Check literal call sites in mobile scripts. Computed template fields and
 # original user text are deliberately kept outside this extraction.
 for module in assets.glob('*.js'):
  for raw in re.findall(r"""\b(?:tr|text|editorText)\(('[^']+'|"[^"]+")\)""",module.read_text()):
   key=raw[1:-1].strip().replace('\\n','\n')
   assert key in rows,(module,key)
 native={lang:{k:d[k] for k in sorted(toolbar)} if lang!='es' else {} for lang,d in strings.items()}
 (folder/'toolbar.json').write_text(encode(dict(languages=LANGUAGES,strings=native)))
 print('Mobile localization:',len(rows),'phrases,',len(toolbar),'native labels,',len(base),'editor keys')

def apply(s):
 def single(old,new):
  nonlocal s
  assert s.count(old)==1,old
  s=s.replace(old,new)
 # Reuse bridge's translator and its English fallback for missing upstream keys.
 registered=re.search(r"un=JSON.parse\('(.+?)'\),Fc=",s)
 entries=json.loads(registered[1])
 custom=[]
 for code in ADDITIONS:
  lang=LANGUAGES['zh' if code=='zh-CN' else code]
  if not any(row['id']==lang['id'] for row in entries):
   entries.append(dict(id=lang['id'],name=lang['name'],file=code+'.json',codes=[code,lang.get('tag',code)]))
   custom.append('"../../locales/'+code+'.json":()=>import("./'+code+'-mobile.js"),')
  else:
   old=re.search(r'"\.\./\.\./locales/'+code+r'\.json":\(\)=>A\(\(\)=>import\("[^"]+"\),\[\]\)',s)
   single(old[0],'"../../locales/'+code+'.json":()=>import("./'+code+'-mobile.js")')
 assert {e['id'] for e in entries}=={l['id'] for l in LANGUAGES.values()}
 # Hard-coded upstream labels never reach the standard translation registry.
 for original,key in [
  ('Projects','Proyectos'),('You have no projects.','No hay proyectos.'),
  ('You need to select a bridge. folder.','Necesitas seleccionar una carpeta de bridge.'),
  (' Read more ',' Leer más '),(' Search for files, actions or projects. ',' Buscar archivos, acciones o proyectos. '),
  ('Update','Actualizar'),('Download','Descargar'),(' Create ',' Crear '),
  (' No plugins match your search... ',' No hay complementos para esa búsqueda. ')]:
  translate='editorText' if key in ('Proyectos','No hay proyectos.','Necesitas seleccionar una carpeta de bridge.') else 'text'
  single('_v('+encode(original)+')','_v(globalThis.BridgeLocale.'+translate+'('+encode(key)+'))')
 single(registered[0],"un=JSON.parse('"+encode(entries)+"'),Fc=")
 marker='Fc=Object.fromEntries(Object.entries(Object.assign({'
 single(marker,marker+''.join(custom))
 start=s.index('static async setDefaultLanguage(){')
 end=s.index('static async applyLanguage(',start)
 s=s[:start]+'static async setDefaultLanguage(){await this.applyLanguage(globalThis.BridgeLocale.editor)}'+s[end:]
 single('options:_e.getAvailableLanguages(),default:_e.getCurrentLanguageId(),onChange:t=>{s.addReloadHint(),ye("language",t)}',
        'options:globalThis.BridgeLocale.options(),default:globalThis.BridgeLocale.choice,onChange:t=>globalThis.BridgeLocale.open(t)')
 return s
