"""Validate three locally built review artifacts, without installing the application."""
from pathlib import Path
from tempfile import TemporaryDirectory
from hashlib import sha256
from zipfile import ZipFile
from io import BytesIO
import subprocess, sys

def require(test,detail):
    if not test:
        raise ValueError(detail)

def read_setup(path):
    # The C# installer embeds the ZIP as a managed resource in the PE section.
    # Locate its end record, then validate both the payload digest and member set.
    data=path.read_bytes()
    end=data.rindex(b'PK\x05\x06')
    u32=lambda i:int.from_bytes(data[i:i+4],'little')
    start=end-u32(end+12)-u32(end+16)
    payload=data[start:end+22]
    require(payload.startswith(b'PK\x03\x04') and sha256(payload).hexdigest().upper().encode() in data,'Setup payload checksum')
    return ZipFile(BytesIO(payload))

def check_desktop(setup,portable):
    with read_setup(setup) as payload,ZipFile(portable) as zipped:
        expected={k.replace('\\','/'):sha256(payload.read(k)).digest() for k in payload.namelist() if not k.endswith(('/','\\'))}
        require('Uninstall.exe' in expected,'No uninstaller')
        expected.pop('Uninstall.exe')
        files={k.removeprefix('BridgePC/'):sha256(zipped.read(k)).digest() for k in zipped.namelist() if not k.endswith('/')}
        require(files==expected,'Windows payloads differ')
        print(len(files),'Windows files match, installer adds Uninstall.exe')

def verify(archive,prefix):
    common=['custom-block','custom-block-ui','custom-guide','custom-ast','assets/ts.worker-84318135','script-detect','code-rescue','placement-source','block-visual','block-preview','blocks','block-review','block-assist','template-ui','template-model','creator-ui','creation-files','art-files','pixel-art','workshop','live-sync','live-state','live-ui','live-compile','bedrock-rules','definitions','content-log','quality-core','quality-ui','script-diagnostics',
            'script-worker','script-index','script-journal','script-files','pack-rules','pack-integrity','validate','compat',
            'assets/vendor-c4bd9d6f','assets/jsoncParser-9d3282e2']
    common+=['entity']+['entity-designer','animation-editor','animation-keys','animation-timeline','entity-clips','entity-strings','entity-rules','entity-resources','entity-view','entity-project','entity-paint','entity-editor','entity-panels','entity-measure', 'library-core', 'library-core-graph', 'library-core-plan', 'library-store', 'library-ui', 'entity-ai-machine', 'entity-ai-model', 'entity-ai-output', 'entity-ai-runtime', 'entity-ai-ui', 'entity-ai-ui-canvas', 'entity-ai-ui-inspector', 'entity-ai-ui-test', 'entity-ai-ui-tools', 'library-ai']
    result=[]
    with TemporaryDirectory() as temp, ZipFile(archive) as pkg:
        root=Path(temp)
        for name in [x+'.js' for x in common]+['entity-ai.css','library.css', 'library-index.json', 'library-f3886c267fc46bc8f274b09fcbac7cd0ccbb5590e0f9079455aad696447f6d93.brresource.json','entity-view.css','entity-editor.css','animation-editor.css','live.css','quality.css','packages.zip','img/superior.png']:
            raw=pkg.read(prefix+name)
            dest=root/name
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(raw)
            if name!='packages.zip':
                # Execute the original bytes from each package. Git on Windows can
                # convert only line endings, so compare JS/CSS as in the source check.
                source=(Path('app/assets')/name).read_bytes()
                if name.endswith(('.js','.css')):
                    raw=raw.replace(b'\r\n',b'\n')
                    source=source.replace(b'\r\n',b'\n')
                result.append(sha256(raw).digest())
                require(raw==source,name+' differs from the reviewed source')
        with ZipFile(root/'packages.zip') as z:
            require(z.read('packages/common/packIcon.png')==(root/'img/superior.png').read_bytes(),'Incorrect template icon')
        main=root/'main-eeb31a7b.js'
        main.write_bytes(pkg.read(prefix+'assets/main-eeb31a7b.js'))
        require(b'superiorCodeRescue.persist' in main.read_bytes(),'Missing guarded Monaco save')
        require(b'SBBlockAssist.compile(' in main.read_bytes(),'Missing reviewed export')
        for entry in ('block-assist.js','live-sync.js'):
            caller=(root/entry).read_bytes()
            require(b'pack-integrity.js' in caller and b'.verifyArchive(' in caller,'Missing ZIP verification in '+entry)
        subprocess.run(['node','quality/write-queue.cjs',main],check=True,timeout=60)
        subprocess.run(['node','quality/live-test.cjs',temp],check=True,timeout=60)
        for test in ['diagnostic_20_1.mjs','matrix.mjs','quality/placement-repair.mjs','quality/slab-reuse.mjs',
                     'quality/compiler21.mjs','quality/pack-integrity21.mjs','quality/placement-compiler21.mjs','quality/script-compiler21.mjs',
                     'quality/custom-support.mjs','quality/custom-ast-test.mjs','quality/custom-block-test.mjs','quality/custom-dist.mjs','quality/custom-guide-test.mjs',
                     'quality/placement-source.mjs','quality/block-review.mjs','quality/block-rules.mjs','quality/test.mjs','quality/definitions-test.cjs',
                     'v3/entity-loading-test.mjs','v3/entity-client-test.mjs','v3/entity-existing-test.mjs','v3/entity-view-test.cjs','v3/animation-keys-test.mjs',
                     'v3/entity-strings-test.cjs','v3/entity-rules-test.cjs','v3/entity-resources-test.cjs']:
            # The script matrix builds real TypeScript programs from the bundled
            # declarations for each synthetic project and repair.
            limit=180 if test=='quality/script-compiler21.mjs' else 60
            result.append(subprocess.check_output(['node',test,temp],timeout=limit))
    return result

if __name__=='__main__':
    apk,portable,setup=map(Path,sys.argv[1:])
    check_desktop(setup,portable)
    require(verify(apk,'assets/')==verify(portable,'BridgePC/assets/'),'Packaged assets or runtime diagnostics differ')
    print('Packaged diagnostics, repairs, logs, signed additions, rollback and default artwork match.')
    for f in [apk,portable,setup]:
        print(sha256(f.read_bytes()).hexdigest(),f.name)
