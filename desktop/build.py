"""Recreate the Windows x64 distribution. Run with Python 3.10+ from a Git checkout."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'build/desktop'
SOURCE = ROOT / 'desktop'
VERSION = '0.1.0-beta.1'
REVISION = 'r17'
SDK = 'microsoft.web.webview2.1.0.4402.50.nupkg'
SDK_URL = 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4402.50/' + SDK
SDK_HASH = 'ce932a5fc2e49a050839434eec3d31f8ff0b7cb8e2ffcc79cb541b256f4b1f2b'
COMPILER = Path(os.environ.get('WINDIR',r'C:\Windows')) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
DIST = OUT / 'BridgePC'
NAME = 'SuperiorBridge-' + VERSION + '-win-x64-' + REVISION
ICONS = {16:'favicon-16x16.png', 32:'favicon-32x32.png',
         192:'android-chrome-192x192.png', 256:'favicon-256x256.png'}


def run(*args):
    # PowerShell 7 can leak its module search path into Python. Let the
    # Windows PowerShell 5.1 child resolve its own built-in modules.
    env=None
    if args[0]=='powershell.exe':
        env=os.environ.copy()
        env.pop('PSMODULEPATH',None)
    subprocess.run([str(arg) for arg in args], check=True,env=env)


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def inputs(offline):
    pins = {Path(k):v for k,v in json.loads(Path('dependencies.json').read_text()).items()
            if not k.startswith('bin/')}
    pins[OUT/SDK] = dict(url=SDK_URL,sha256=SDK_HASH)
    def check(item):
        path, spec = item
        if path.is_file() and sha(path)==spec['sha256']:
            return
        if offline or path.exists():
            raise SystemExit('Missing or changed input: '+str(path))
        path.parent.mkdir(parents=True,exist_ok=True)
        temp = path.with_suffix(path.suffix+'.part')
        try:
            run('curl.exe','--proto','=https','--proto-redir','=https','--max-time','180','--retry','2','-fsSL','-o',temp,spec['url'])
            if sha(temp)!=spec['sha256']:
                raise ValueError('Unexpected SHA-256: '+str(path))
            temp.replace(path)
        finally:
            temp.unlink(missing_ok=True)
    with ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(check,pins.items()))
    types = json.loads(Path('script-update/sources.json').read_text(encoding='utf-8'))
    def types_ok():
        return all((Path('script-update/types')/r['file']).is_file() and
                   sha(Path('script-update/types')/r['file'])==r['dts_sha256'] for r in types)
    if not types_ok() and not offline:
        run(sys.executable,'-X','utf8','-c',"import os,runpy;os.chdir('script-update');runpy.run_path('fetch.py',run_name='__main__')")
    if not types_ok():
        raise ValueError('Script API declarations are missing or changed.')
    return pins


def replace_once(source, token, replacement):
    if source.count(token)!=1:
        raise ValueError('Expected one occurrence of '+token)
    return source.replace(token,replacement)


def copy_editor(dist,pins):
    from workspace_patch import patch
    root = Path('app/assets')
    target = dist/'assets'
    tracked = subprocess.check_output(['git','ls-files','-z','app/assets']).decode().strip('\0').split('\0')
    files = {Path(f) for f in tracked} | {p for p in pins if p.is_relative_to(root)}
    files.update([root/'catalog.json',root/'packages.zip',root/'assets/mobile.js'])
    files.add(root/'img/superior.png')
    files.update(root/'img/icons'/name for name in ICONS.values())
    files.update(root/'assets'/x.name for x in pins if x.parent==Path('changes/original') and x.suffix=='.js')
    for code in ['es','pt','de','fr','ru','zh-CN','zh-TW']:
        files.add(root/'assets'/(code+'-mobile.js'))
    files.discard(root/'android.js')
    # The Designer loads these files on demand. Startup alone cannot prove
    # that all of them made it into the installer and portable copy.
    designer = {root/('ui-'+name+'.js') for name in (
        'designer','canvas','model','forms','forms-worker','json','strings','project','action-board','inspector','studio'
    )} | {root/'ui-canvas.css',root/'ui-studio.css',root/'img/sb_pixel.png',root/'img/sb_gem.png'}
    designer.update(root/(n+'.js') for n in ['custom-block','custom-block-ui','custom-guide','custom-ast','entity-designer','entity-strings','entity-rules','entity-resources','entity-view','entity-project','entity-paint','entity-editor','entity-panels','entity-measure', 'library-core', 'library-core-graph', 'library-core-plan', 'library-store', 'library-ui'])
    designer.update({root/'entity-editor.css',root/'entity-view.css'})
    designer.update(root/n for n in (
        'placement-source.js', 'animation-editor.js', 'animation-editor.css', 'animation-keys.js',
        'entity-clips.js', 'animation-timeline.js'
    ))
    designer.update(root/n for n in ['library.css', 'library-index.json', 'library-f3886c267fc46bc8f274b09fcbac7cd0ccbb5590e0f9079455aad696447f6d93.brresource.json'])
    missing = sorted(str(f) for f in designer if f not in files or not f.is_file() or not f.stat().st_size)
    if missing:
        raise ValueError('Missing or untracked designer assets: '+', '.join(missing))
    for f in sorted(files):
        out = target/f.relative_to(root)
        out.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(f,out)
    index=target/'index.html'
    original=index.read_text(encoding='utf-8')
    scripts=''.join('<script src="/'+f+'.js"></script>' for f in ('workspace','disk','minecraft-target','desktop'))
    html=replace_once(original,'<script src="/android.js"></script>',scripts)
    if html.count('<title>Superior Bridge</title>') != 1 or not (target/'img/superior.png').is_file():
        raise ValueError('Missing shared Superior Bridge title or artwork')
    html=replace_once(html,'</head>','<link rel="stylesheet" href="/desktop.css"></head>')
    index.write_text(html,encoding='utf-8',newline='\n')
    main=target/'assets/main-eeb31a7b.js'
    source=patch(main.read_text(encoding='utf-8'))
    source=replace_once(source,
        'const superiorRepository="https://github.com/mexux0711-cyber/Bridge-Movile";',
        'const superiorRepository="https://github.com/mexux0711-cyber/Bridge-PC";')
    # The native toolbar already names the app. Keep the version control
    # next to the project menu concise and leave the upstream version in About.
    source=replace_once(source,'e._v(" Superior Bridge ")',f'e._v(" v{VERSION} {REVISION} ")')
    # The browser edition advertises another desktop installer in its toolbar.
    source=replace_once(source,'$y(s),Iy(s),ky(s),Dy(s),Ey(s),My()}','$y(s),Iy(s),ky(s),Dy(s),Ey(s)}')
    # Avoid the upstream welcome announcement request on each offline startup.
    source=replace_once(source,
        'navigator.onLine?await fetch("https://raw.githubusercontent.com/bridge-core/editor-packages/main/remote/welcomeAlert.json").then(h=>h.json()).catch(()=>({})):{}',
        '{}')
    ru=target/'assets/ru-mobile.js'
    ru.write_text(replace_once(ru.read_text(encoding='utf-8'),
        '"selectBridgeFolder":{"name":"Select Root Folder","description":"Choose the main folder bridge. operates on"}',
        '"selectBridgeFolder":{"name":"Выбрать корневую папку","description":"Выберите основную папку для работы в Superior Bridge."}'),
        encoding='utf-8',newline='\n')
    source=replace_once(source,
        'appToolbarHeight(){return kt.value?"0px":{}.VITE_IS_TAURI_APP?"28px":`env(titlebar-area-height, ${this.$vuetify.breakpoint.mobile?0:24}px)`},appToolbarHeightNumber(){return kt.value?0:{}.VITE_IS_TAURI_APP?28:this.windowControlsOverlay?33:this.$vuetify.breakpoint.mobile?0:24}',
        'appToolbarHeight(){return this.appToolbarHeightNumber+"px"},appToolbarHeightNumber(){return 44+(kt.value||this.$vuetify.breakpoint.mobile?0:24)}')
    main.write_text(source,encoding='utf-8',newline='\n')
    for f in ('desktop.js','desktop.css','workspace.js','disk.js','minecraft-target.js'):
        shutil.copyfile(SOURCE/'web'/f,target/f)
    for f in ('LICENSE','NOTICE.md','script-update/LICENSE-Minecraft.txt','desktop/NOTICE.md'):
        shutil.copyfile(f,dist/('DESKTOP-NOTICE.md' if f=='desktop/NOTICE.md' else Path(f).name))


def windows_icon(folder):
    """Wrap the prepared PNGs unchanged in a Windows multi-resolution ICO."""
    directory = bytearray(struct.pack('<HHH',0,1,len(ICONS)))
    images = bytearray()
    for size, name in ICONS.items():
        image = (folder/name).read_bytes()
        if (image[:8] != b'\x89PNG\r\n\x1a\n' or
                struct.unpack('>II',image[16:24]) != (size,size)):
            raise ValueError('Unexpected icon dimensions: '+name)
        offset = 6 + len(ICONS)*16 + len(images)
        directory.extend(struct.pack('<BBBBHHII',size%256,size%256,0,0,1,32,len(image),offset))
        images.extend(image)
    return directory + images


def dependencies(dist):
    with ZipFile(OUT/SDK) as z:
        for entry in ['lib/net462/Microsoft.Web.WebView2.Core.dll',
                      'lib/net462/Microsoft.Web.WebView2.WinForms.dll',
                      'runtimes/win-x64/native/WebView2Loader.dll','LICENSE.txt','NOTICE.txt']:
            name=Path(entry).name
            if name.endswith('.txt'):
                name='WebView2-'+name
            (dist/name).write_bytes(z.read(entry))
    (OUT/'bridge.ico').write_bytes(windows_icon(Path('app/assets/img/icons')))


def compile_app(dist,verify):
    extra=['/define:BRIDGE_CHECKS',SOURCE/'checks/HostChecks.cs',SOURCE/'checks/LiveChecks.cs'] if verify else []
    run(COMPILER,'/nologo','/target:winexe','/optimize+','/platform:x64','/codepage:65001',
        '/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:System.Web.Extensions.dll','/warnaserror+',
        '/r:'+str(dist/'Microsoft.Web.WebView2.Core.dll'),
        '/r:'+str(dist/'Microsoft.Web.WebView2.WinForms.dll'),
        '/win32icon:'+str(OUT/'bridge.ico'),'/win32manifest:'+str(SOURCE/'host/BridgePC.manifest'),
        '/out:'+str(dist/('BridgeChecks.exe' if verify else 'BridgePC.exe')),
        SOURCE/'host/BridgePC.cs',SOURCE/'host/LivePort.cs',SOURCE/'host/MinecraftTarget.cs',*extra)


def check_host(dist):
    compile_app(dist,True)
    checks=OUT/'checks'
    log=checks/'check.log'
    try:
        subprocess.run([dist/'BridgeChecks.exe',checks],check=True,timeout=150)
    finally:
        if log.is_file():
            print(log.read_text(encoding='utf-8'))
    files=Path(log.read_text(encoding='utf-8').splitlines()[1])
    if files.parent.resolve()!=checks.resolve():
        raise ValueError('Unexpected check output')
    for suffix in ['brproject','mcaddon']:
        with ZipFile(files/('Luna.'+suffix)) as archive:
            if archive.testzip():
                raise ValueError('Corrupt export')
            for pack in ['BP','RP']:
                prefix='Luna ' if suffix=='mcaddon' else ''
                manifest=json.loads(archive.read(prefix+pack+'/manifest.json'))
                if not manifest['header']['uuid']:
                    raise ValueError('Invalid manifest')
            if suffix=='brproject' and archive.read('readme.txt')!=b'saved in Superior Bridge':
                raise ValueError('Missing backup content')
    (dist/'BridgeChecks.exe').unlink()


def main():
    if os.name!='nt' or not __debug__:
        sys.exit('Build on Windows x64 with assertions enabled.')
    os.chdir(ROOT)
    sys.dont_write_bytecode=True
    os.environ['PYTHONUTF8']='1'
    os.environ['PYTHONDONTWRITEBYTECODE']='1'
    parser=argparse.ArgumentParser()
    parser.add_argument('--offline',action='store_true')
    parser.add_argument('--package',action='store_true')
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    OUT.mkdir(exist_ok=True,parents=True)
    pins=inputs(args.offline)
    run(sys.executable,'-X','utf8','changes/prepare.py','--multi')
    with tempfile.TemporaryDirectory(dir=OUT) as temp:
        dist=Path(temp)/'BridgePC'
        dist.mkdir()
        dependencies(dist)
        copy_editor(dist,pins)
        compile_app(dist,False)
        if args.check:
            check_host(dist)
        if args.package:
            run('node','beta9.cjs',dist/'assets')
            run('node','changes/manifest-worker.cjs',dist/'assets')
            portable=OUT/(NAME+'-portable.zip')
            setup=OUT/(NAME+'-setup.exe')
            with ZipFile(Path(temp)/portable.name,'w',ZIP_DEFLATED,compresslevel=7) as z:
                for f in sorted(dist.rglob('*')):
                    if f.is_file():
                        z.write(f,f.relative_to(temp))
            run('powershell.exe','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass',
                '-File',SOURCE/'installer/build-setup.ps1','-SourceDir',dist,
                '-OutputFile',Path(temp)/setup.name,'-Icon',OUT/'bridge.ico')
            if args.check:
                run('powershell.exe','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass',
                    '-File',SOURCE/'installer/test-setup.ps1','-SetupFile',Path(temp)/setup.name)
            (dist/'Uninstall.exe').unlink()
            for artifact in (setup,portable):
                (Path(temp)/artifact.name).replace(artifact)
                print(artifact,sha(artifact))
        if DIST.exists():
            if not (DIST/'BridgePC.exe').is_file() or DIST.resolve()!=OUT.resolve()/'BridgePC':
                raise ValueError('Unexpected output folder, refusing to replace')
            expected={f.relative_to(dist) for f in dist.rglob('*')}
            for item in DIST.rglob('*'):
                if item.relative_to(DIST) not in expected or item.is_symlink():
                    raise ValueError('Unexpected output file, move it before rebuilding: '+str(item))
            DIST.rename(Path(temp)/'previous')
        dist.rename(DIST)
    print('Ready',DIST/'BridgePC.exe')


if __name__=='__main__':
    main()
