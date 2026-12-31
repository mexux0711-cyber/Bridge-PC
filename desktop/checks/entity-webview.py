"""Windows x64 native smoke for the Beta 1 r16 portable package.

Run python -B desktop/checks/entity-webview.py --sha256 ZIP_SHA256 [--portable PATH].
Requires Python 3.9+, a matching desktop host checkout, .NET Framework 4.x csc,
the WebView2 runtime and an interactive desktop. Each invocation gets a new
profile, virtual Minecraft targets and a dedicated NTFS project folder.
"""
from pathlib import Path
import argparse,hashlib,json,os,shutil,subprocess,uuid
from zipfile import ZipFile
repo=Path(__file__).resolve().parents[2]
assert os.name=='nt' and __debug__
qa=repo/'build'/'qa202'
qa.mkdir(parents=True,exist_ok=True)
assert not os.getenv('WEBVIEW2_USER_DATA_FOLDER'), 'A custom profile is not allowed'
desktop=repo/'desktop'
options=argparse.ArgumentParser()
options.add_argument('--portable',type=Path,default=repo/'build/desktop/SuperiorBridge-0.1.0-beta.1-win-x64-r16-portable.zip')
options.add_argument('--sha256',required=True,help='Expected digest of the r16 portable ZIP')
args=options.parse_args()
archive=args.portable.resolve(strict=True)
def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
signature=sha256(archive)
assert signature==args.sha256.lower(),signature
trial=qa/('webview-r16-'+uuid.uuid4().hex[:10])
trial.mkdir()
print('Test folder',trial,flush=True)
dist=trial/'app'
dist.mkdir()
src=trial/'source'
src.mkdir()
logs=trial/'evidence'
logs.mkdir()
with ZipFile(archive) as z:
    for name in z.namelist():
        if not name.startswith('BridgePC/'):continue
        relative=name[len('BridgePC/'):]
        if not (relative.startswith('assets/') or relative.endswith('.dll')):continue
        dest=(dist/relative).resolve()
        assert dest.is_relative_to(dist) and not dest.exists()
        dest.parent.mkdir(exist_ok=True,parents=True)
        dest.write_bytes(z.read(name))
assert (dist/'assets/entity-view.js').is_file()
def asset_hashes():
    return {p.relative_to(dist).as_posix():sha256(p) for p in (dist/'assets').rglob('*') if p.is_file()}
original_assets=asset_hashes()
desktop_js=dist/'assets/desktop.js'
original=sha256(desktop_js)
for name in ['BridgePC.cs','BridgePC.manifest','LivePort.cs','MinecraftTarget.cs']:
    shutil.copyfile(desktop/'host'/name,src/name)
shutil.copyfile(desktop/'checks/LiveChecks.cs',src/'LiveChecks.cs')
host=(desktop/'checks/HostChecks.cs').read_text('utf8')
assert host.count('        async Task Verify(){')==1
(src/'HostChecks.cs').write_text(host.split('        async Task Verify(){')[0]+(desktop/'checks'/'entity-verify.cs.inc').read_text('utf8'),encoding='utf8')
compiler=Path(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
exe=dist/'EntityChecks.exe'
def run(cmd,timeout):
    result=subprocess.run(cmd,cwd=trial,timeout=timeout,creationflags=subprocess.CREATE_NO_WINDOW,capture_output=True)
    if result.stdout or result.stderr:print((result.stdout+result.stderr).decode('utf8','replace'),flush=True)
    result.check_returncode()
run([compiler,'/nologo','/target:winexe','/optimize+','/platform:x64','/codepage:65001','/define:BRIDGE_CHECKS',
     '/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:System.Web.Extensions.dll',
     '/r:'+str(dist/'Microsoft.Web.WebView2.Core.dll'),'/r:'+str(dist/'Microsoft.Web.WebView2.WinForms.dll'),
     '/win32manifest:'+str(src/'BridgePC.manifest'),'/out:'+str(exe),*src.glob('*.cs')],60)
report=logs/'check.log'
try:
    run([exe,logs],180)
finally:
    if report.is_file():print(report.read_text('utf8'),flush=True)
    assert signature==sha256(archive)
    assert original_assets==asset_hashes(), 'One or more extracted assets changed'
result=report.read_text('utf8').splitlines()
assert result[-1]=='PASS'
workspace=Path(result[1]).resolve()
assert workspace.parent==logs
project=workspace/'Chosen'/'Bridge PC'/'projects'/'BrisaTrial'
def doc(key):
    return json.loads((project/key).read_text('utf-8-sig'))
bp=doc('BP/entities/brisa.json')['minecraft:entity']
rp=doc('RP/entity/brisa.entity.json')['minecraft:client_entity']['description']
assert rp['identifier']==bp['description']['identifier']=='brisatrial:brisa'
assert bp['components']['minecraft:health']['max']==12
assert 'minecraft:behavior.random_stroll' in bp['components']
assert 'minecraft:behavior.melee_attack' not in bp['components']
geo=doc('RP/models/entity/brisa.geo.json')['minecraft:geometry'][0]
assert geo['description']['identifier']==rp['geometry']['default']
assert len(geo['bones'])==10 and sum(len(b.get('cubes',[])) for b in geo['bones'])==18
png=project/('RP/'+rp['textures']['default']+'.png')
assert png.read_bytes().startswith(b'\x89PNG\r\n\x1a\n')
clips=doc('RP/animations/brisa.animation.json')['animations']
assert rp['animations']['walk'] in clips and 'animation.brisatrial.brisa.idle' in clips
look='animation.brisatrial.brisa.look_around'
assert rp['animations']['idle']==look
turn=doc('RP/animations/brisa_look_around.animation.json')['animations'][look]
assert turn['bones']['head']['rotation']=={'0':[0,0,0],'0.5':[0,20,0],'1':[0,0,0]}
assert turn['animation_length']==1 and turn['loop']
assert (logs/'08-animation-editor.png').is_file()
assert any(line=='entity.brisatrial:brisa.name=Brisa' for line in (project/'RP/texts/en_US.lang').read_text('utf-8-sig').splitlines())
assert (logs/'behavior-watch.png').is_file()
assert len(list(logs.glob('0*.png')))==10
copy=project.parent/'LibraryTrial'
server=(copy/'BP/entities/brisa.json').read_bytes()
entity=json.loads(server)['minecraft:entity']
client=json.loads((copy/'RP/entity/brisa.entity.json').read_bytes())['minecraft:client_entity']['description']
assert client['identifier']==entity['description']['identifier']=='wind:brisa'
assert entity['components']['minecraft:health']['max']==20
assert 'minecraft:apple' in entity['components']['minecraft:behavior.tempt']['items']
assert client['geometry']['default']=='geometry.wind.brisa'
assert client['animations']['walk']=='animation.wind.brisa.walk'
assert client['animations']['idle']=='animation.wind.brisa.idle'
record=json.loads((copy/'entity-designer/actor-wind_brisa.json').read_bytes())
assert record['hash']==hashlib.sha256(server).hexdigest()
catalog=json.loads((dist/'assets/library-index.json').read_bytes())
row=next(r for r in catalog['items'] if r['identifier']=='brisa:brisa')
resource=dist/'assets'/row['file']
assert sha256(resource)==row['hash']
manifest=json.loads(resource.read_bytes())['manifest']
skin='RP/'+client['textures']['default']+'.png'
assert sha256(copy/skin)==next(r['sha256'] for r in manifest['files'] if r['path']==skin)
assert 'entity.wind:brisa.name=Brisa' in (copy/'RP/texts/en_US.lang').read_text('utf-8-sig').splitlines()
frame=lambda prefix:json.loads(next(s[len(prefix):] for s in result if s.startswith(prefix)))
rest=frame('Rest frame ')
assert rest==frame('Reopened frame ')
assert rest['sig']!=frame('Animated frame ')['sig']!=frame('Front frame ')['sig']
layout=frame('Layout ')
assert layout['viewport']<1200 or layout['canvas']>=500
assert sha256(desktop_js)==original
summary={'portable':archive.name,'sha256':signature,'profile':str(workspace.relative_to(qa)),'webview':result[0],
         'verifiedAssets':len(original_assets),'libraryFrame':frame('Library frame '),
         'libraryFiles':{f.relative_to(copy).as_posix():sha256(f) for f in copy.rglob('*') if f.is_file()},
         'layout':layout,'originalDesktopJS':original,'testedDesktopJS':sha256(desktop_js),
         'editorAssets':{f.name:sha256(f) for f in (dist/'assets').glob('entity-*')},
         'files':{f.relative_to(project).as_posix():sha256(f) for f in project.rglob('*') if f.is_file()},
         'evidence':{f.name:sha256(f) for f in logs.iterdir() if f.is_file()}}
(logs/'verified.json').write_text(json.dumps(summary,indent=2),encoding='utf8')
print('PASS native WebView2, unmodified package assets, two NTFS projects and 10 screenshots',flush=True)
