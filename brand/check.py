"""Reject upstream brand collisions or missing icons before packaging either client."""
import hashlib
import json
from pathlib import Path
import re
import sys
from xml.etree import ElementTree
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'app/assets'
MANIFEST = ROOT / 'app/AndroidManifest.xml'
BUNDLE = 'assets/main-eeb31a7b.js'
APP = 'Superior Bridge'


def require(condition, message):
    if not condition:
        raise ValueError('Identity check: ' + message)


def check():
    hashes = json.loads((ROOT / 'brand/assets.json').read_text())
    for filename, expected in hashes.items():
        path = ROOT / filename
        require(path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == expected,
                'review changed artwork ' + filename)
    pins = json.loads((ROOT / 'dependencies.json').read_text())
    require(not any(name.startswith(('app/assets/img/', 'app/res/')) for name in pins),
            'editor downloads must not replace product art')
    for f in (WEB / 'img').rglob('*'):
        if f.is_file():
            require(f.relative_to(ROOT).as_posix() in hashes,
                    f'unexpected artwork {f.name}. Move old cached images outside app/assets.')
    xml = ElementTree.parse(MANIFEST).getroot()
    android = '{http://schemas.android.com/apk/res/android}'
    app = xml.find('application')
    require(xml.get('package') == 'app.ime.bridgemobile' and app.get(android+'label') == APP,
            'launcher identity')
    for attr in ['icon', 'roundIcon']:
        require(app.get(android+attr) == '@mipmap/ic_launcher', attr)
    for api in (26, 33):
        tree = ElementTree.parse(ROOT / f'app/res/mipmap-anydpi-v{api}/ic_launcher.xml')
        layers = {'background':'@color/superior_plate','foreground':'@drawable/ic_foreground'}
        if api == 33:
            layers['monochrome'] = '@drawable/ic_monochrome'
        for key, resource in layers.items():
            require(tree.find(key).get(android+'drawable') == resource, key)
    html = (WEB/'index.html').read_text(encoding='utf-8')
    bundle = (WEB/BUNDLE).read_text(encoding='utf-8')
    require('<title>Superior Bridge</title>' in html and 'class="initial-boot"' in html,
            'boot screen or document title')
    for ref in re.findall(r'/img/[\w./-]+', html + bundle):
        require('app/assets'+ref in hashes, 'unapproved image ' + ref)
    require(bundle.count('"/img/superior.png"') >= 3 and
            'const Pb="Superior Bridge"' in bundle and 'IMe · hirxs' in bundle and
            'bridge-core · bridge. v' in bundle, 'editor logos, title or credits')
    require(bundle.count('primary:"#E50914",secondary:"#A00012",accent:"#FF4455"') == 2,
            'stock theme colors')
    require('Logo of bridge. v2' not in bundle and '/img/icons/nightly/' not in bundle,
            'old logo')
    print(f'Identity check passed for {len(hashes)} artwork files, two launcher definitions and both stock themes.')
    return hashes


def package(file, hashes):
    with ZipFile(file) as z:
        base = 'assets/' if file.suffix.lower()=='.apk' else 'BridgePC/assets/'
        require(z.testzip() is None, 'invalid archive')
        for path, digest in hashes.items():
            if path.startswith('app/assets/img/'):
                name = base + path.removeprefix('app/assets/')
                require(hashlib.sha256(z.read(name)).hexdigest()==digest, name)
        for name in z.namelist():
            if name.startswith(base + 'img/'):
                require('app/assets/'+name[len(base):] in hashes, name)
        require(b'<title>Superior Bridge</title>' in z.read(base+'index.html') and
                b'IMe \xc2\xb7 hirxs' in z.read(base+BUNDLE), 'packaged title and attribution')
        if base == 'assets/':
            require('res/mipmap-anydpi-v33/ic_launcher.xml' in z.namelist(), 'adaptive icon')
            require(z.read(base+BUNDLE)==(WEB/BUNDLE).read_bytes(), 'APK differs from prepared editor')
        else:
            require(APP.encode() in z.read(base+'desktop.js'), 'desktop title')
    print('Packaged identity verified:',file.name)


if __name__ == '__main__':
    verified = check()
    for arg in sys.argv[1:]:
        package(Path(arg),verified)
