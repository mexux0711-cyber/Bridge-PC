"""Windows path for build.sh, using Google's Build Tools 35.0.0 and JDK 21."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
TOOLS = Path('bin/win/android-15')
WIN_URL = 'https://dl.google.com/android/repository/build-tools_r35_windows.zip'
WIN_SHA256 = '5753c679a1b90bcf6fbc9945a2ce39dfb9e74f1df0831a1e1866ae5b594326f0'
CERT = '2260a257037a121715295a7964a1ec986c4c5f9a0858c5d70dbba3b488ba9a4b'
run = lambda *args, **kw: subprocess.run(list(map(str,args)), check=True, **kw)


def obtain(path, url, sha256):
    path = Path(path)
    if not path.exists():
        part = path.with_suffix(path.suffix+'.part')
        run('curl.exe','--proto','=https','--proto-redir','=https','-fsSL','--retry','2','-o',part,url)
        if hashlib.sha256(part.read_bytes()).hexdigest() != sha256:
            raise ValueError('Input digest mismatch for '+str(path))
        part.replace(path)
    if hashlib.sha256(path.read_bytes()).hexdigest() != sha256:
        raise ValueError('Input digest mismatch for '+str(path))


def main():
    if len(sys.argv)!=2 or sys.argv[1] not in ('--unsigned','--release'):
        sys.exit('Use --unsigned or --release on Windows.')
    release = sys.argv[1]=='--release'
    password = os.environ.pop('KEY_PASS', None)
    key = Path(os.environ.pop('BRIDGE_KEYSTORE','')).resolve()
    if release and (not key.is_file() or ROOT in key.parents):
        sys.exit('Set BRIDGE_KEYSTORE to the original keystore outside the repository.')
    if not __debug__:
        sys.exit('Keep Python assertions enabled.')
    Path('bin').mkdir(exist_ok=True)
    deps = json.loads(Path('dependencies.json').read_text())
    for name,spec in deps.items():
        if name!='bin/tools.zip':
            obtain(name, **spec)
    types = json.loads(Path('script-update/sources.json').read_text())
    if any(not (Path('script-update/types')/x['file']).is_file() for x in types):
        run(sys.executable,'fetch.py',cwd='script-update')
    obtain('bin/win-tools.zip',WIN_URL,WIN_SHA256)
    with zipfile.ZipFile('bin/win-tools.zip') as z:
        for name in ['aapt.exe','zipalign.exe','libwinpthread-1.dll','lib64/libwinpthread-1.dll',
                     'core-lambda-stubs.jar','lib/apksigner.jar','lib/d8.jar','NOTICE.txt']:
            z.extract('android-15/'+name,'bin/win')
    run(sys.executable,'-X','utf8','changes/prepare.py','--multi')
    run('node','beta9.cjs')
    run('node','changes/manifest-worker.cjs')
    java = (Path(os.environ['JAVA_HOME'])/'bin/java.exe' if os.environ.get('JAVA_HOME') else 'java')
    Path('build').mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir='build') as tmp:
        temp=Path(tmp)
        classes,dex=temp/'classes',temp/'dex'
        classes.mkdir()
        dex.mkdir()
        run(java,'-jar','bin/ecj.jar','-proc:none','-nowarn','-encoding','UTF-8','-1.8',
            '-bootclasspath',os.pathsep.join(['bin/api.jar',str(TOOLS/'core-lambda-stubs.jar')]),
            '-d',classes,*sorted(Path('app').glob('*.java')))
        run(java,'-cp',TOOLS/'lib/d8.jar','com.android.tools.r8.D8','--min-api',26,
            '--lib','bin/api.jar','--output',dex,*sorted(classes.rglob('*.class')))
        base,aligned,signed=(temp/f'{n}.apk' for n in ['base','aligned','signed'])
        run(TOOLS/'aapt.exe','package','-f','-M','app/AndroidManifest.xml','-I','bin/api.jar',
            '-S','app/res','-A','app/assets','-F',base)
        with zipfile.ZipFile(base,'a',compression=zipfile.ZIP_DEFLATED) as apk:
            apk.write(dex/'classes.dex','classes.dex')
        align=TOOLS/'zipalign.exe'
        run(align,'-f','4',base,aligned)
        run(align,'-c','4',aligned)
        if not release:
            aligned.replace('build/aligned.apk')
            print('Unsigned build ready at build/aligned.apk')
            return
        if password is None:
            from getpass import getpass
            password=getpass('Existing signing password: ')
        signer=[java,'-jar',TOOLS/'lib/apksigner.jar']
        run(*signer,'sign','--ks',key,'--ks-key-alias','mobile','--ks-pass','env:KEY_PASS',
            '--out',signed,aligned,env={**os.environ,'KEY_PASS':password})
        report=run(*signer,'verify','--verbose','--print-certs',signed,capture_output=True,text=True).stdout
        if re.findall(r'^Signer #\d+ certificate SHA-256 digest: (\w+)',report,re.M)!=[CERT]:
            sys.exit('Unexpected signing certificate')
        for scheme in ('v2','v3'):
            if not re.search('Verified using '+scheme+r' scheme .*: true',report):
                sys.exit('Missing '+scheme+' signature')
        run(align,'-c','4',signed)
        info=run(TOOLS/'aapt.exe','dump','badging',signed,capture_output=True).stdout.decode('utf8')
        if "package: name='app.ime.bridgemobile' versionCode='13' versionName='2.7.54-beta12'" not in info:
            sys.exit('Unexpected package metadata')
        print(report,info.splitlines()[0])
        signed.replace('SuperiorBridge-beta12.apk')


if __name__=='__main__':
    main()
