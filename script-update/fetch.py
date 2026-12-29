from pathlib import Path
import hashlib,base64,io,tarfile,concurrent.futures,subprocess,json,re
output=Path('types')
output.mkdir(exist_ok=True)
refs=json.loads(Path('sources.json').read_text())
pkgs=[dict(**r,dist={'tarball':r['url'],'integrity':r['integrity']}) for r in refs]
def fetch(j):
 name=j['name'].split('/')[1]
 f=name+'-'+j['version']+'.d.ts'
 assert j.get('license')=='MIT',f
 d=j['dist']
 assert d['tarball'].startswith('https://registry.npmjs.org/@minecraft/')
 b=subprocess.check_output(['curl','--max-time','30','--retry','2','-fsSL',d['tarball']])
 assert 'sha512-'+base64.b64encode(hashlib.sha512(b).digest()).decode()==d['integrity']
 t=tarfile.open(fileobj=io.BytesIO(b))
 print(f,[k for k in t.getnames() if k.endswith('.d.ts')][:5],flush=True)
 if name=="vanilla-data":
  idx=t.extractfile("package/lib/index.d.ts").read().decode()
  parts=re.findall(r"mojang-[a-zA-Z]+",idx)
  assert len(parts)==12
  text="\n".join(t.extractfile("package/lib/"+p+".d.ts").read().decode() for p in parts)
  (output/f).write_text(text.replace("export declare ","export "),encoding='utf-8',newline='\n')
 else: (output/f).write_bytes(t.extractfile("package/index.d.ts").read())
 assert hashlib.sha256((output/f).read_bytes()).hexdigest()==j['dts_sha256']
with concurrent.futures.ThreadPoolExecutor(6) as exe:
 list(exe.map(fetch,pkgs))
