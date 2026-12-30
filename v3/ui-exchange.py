"""Cross-platform UI Designer project handoff and delivery checks.

Use prepared editor directories or the final Android APK and Windows portable ZIP.
This exercises the actual browser adapters, local storage, archive readers and Dash.
No Minecraft runtime, native permission flow or device is implied.
"""
import argparse
from base64 import b64decode, b64encode
from contextlib import contextmanager
from hashlib import sha256
from io import BytesIO
import json
import mimetypes
import os
from pathlib import Path
import sys
from urllib.parse import unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import transfer9


@contextmanager
def session(browser, source, desktop=False):
    site = 'https://bridgepc.example/' if desktop else transfer9.SITE
    archive = ZipFile(source) if source.is_file() else None
    root = 'BridgePC/assets/' if desktop else 'assets/'

    def route(r):
        if not r.request.url.startswith(site):
            return r.abort()
        path = unquote(urlsplit(r.request.url).path).lstrip('/') or 'index.html'
        if '..' in path.split('/') or ':' in path or '\\' in path:
            return r.abort()
        try:
            data = archive.read(root + path) if archive else (source / path).read_bytes()
        except (KeyError, FileNotFoundError, IsADirectoryError):
            return r.fulfill(status=404)
        mime = 'application/javascript' if path.endswith('.js') else mimetypes.guess_type(path)[0]
        return r.fulfill(body=data, content_type=mime or 'application/octet-stream')

    errors = []
    page = browser.new_page(viewport={'width': 1366, 'height': 860} if desktop else {'width': 393, 'height': 800},
                            locale='es-ES' if desktop else 'en-US', has_touch=not desktop,
                            is_mobile=not desktop, service_workers='block')
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.context.route('**/*', route)
    if not desktop:
        page.add_init_script(transfer9.ANDROID)
    try:
        page.goto(site+'index.html', timeout=60000)
        page.wait_for_function('!!globalThis.SBDesigner && !!globalThis.openWorkshop')
        for module in ('model', 'json', 'forms', 'canvas', 'project'):
            page.add_script_tag(url=site+'ui-'+module+'.js')
        page.evaluate(BOOT)
        yield page
        assert not errors, errors
    finally:
        page.context.close()
        if archive:
            archive.close()


BOOT = r"""async () => {
 const bridge=window.bridge=await import('/assets/main-eeb31a7b.js');
 const app=window.app=await bridge.A.getApp();
 await app.projectManager.projectReady.fired;
 const P=window.P=SBUIProject, U=window.U=SBForms;
 window.ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
 ensure(!app.projects.length,'Expected a new offline profile');
 window.begin=async (name,scripts=false)=>{
  await CreationFiles.quick(app,{name,namespace:'studio',author:'IMe and Hirxs',scripts});
  await app.projectManager.projectReady.fired;
 };
 window.save=async(c,doc)=>{
  const fingerprint=JSON.stringify(doc);
  const generated=P.generate(doc,c);
  const issues=generated.issues.filter(i=>i.severity==='error');
  ensure(!issues.length,JSON.stringify(issues));
  const preview=await P.plan(c,doc);
  ensure(preview.rows.length,'No changes for '+doc.id);
  ensure(fingerprint===JSON.stringify(doc),'Generation modified input');
  await P.commit(c,preview);
  P.dispose(c);
  const after=await P.scan(app.project);
  ensure(after.files[doc.path]===generated.source,'Generated source mismatch '+doc.id);
  const entry=after.library.find(e=>e.doc.id===doc.id);
  ensure(entry&&JSON.stringify(entry.doc)===fingerprint,'Missing sidecar '+doc.id);
  ensure(P.unpack(P.archive(doc)).doc.path===doc.path,'Portable design mismatch');
  const replay=await P.plan(after,entry.doc);
  ensure(!replay.rows.length,'A repeat save must be inert: '+replay.rows.map(r=>r.path));
  P.dispose(after);
  return preview.rows.map(r=>r.path);
 };
 window.encode=async data=>new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onerror=()=>reject(reader.error);
  reader.onload=()=>resolve(reader.result.split(',')[1]);
  reader.readAsDataURL(new Blob([data]));
 });
 window.exportFiles=async()=>({
  backup:await encode(await bridge.mobileBackup(app.project)),
  addon:await encode(await bridge.mobileCompile(app.project))
 });
 window.restore=async(name,data)=>{
  const file=new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],name+'.brproject');
  await bridge.mobileOpenCopy(file);
  await app.projectManager.projectReady.fired;
  ensure(app.project.name===name,'Wrong project '+app.project.name);
 };
}"""

CASES = {
    'A': ('Studio A - Experience', 'experience'),
    'B': ('Studio B - Market', 'market'),
    'C': ('Studio C - Settings', 'settings'),
    'D': ('Studio D - Existing interface', 'notice'),
    'E': ('Studio E - Handoff', 'handoff'),
}

CREATE = r"""async ([letter,name,id])=>{
 await begin(name,letter==='B'||letter==='D');
 const pick=(doc,key)=>doc.items.find(i=>i.id===key);
 if(letter==='A'||letter==='E'){
  const doc=SBJsonUI.preset('hud',id);
  if(letter==='E')pick(doc,'caption').text='Travel log';
  for(const [width,height] of [[240,426],[426,240],[512,384],[640,360],[640,400],[840,360],[720,405]]){
   const boxes=SBCanvas.layout(doc,{width,height,safe:6});
   const root=boxes.get('root');
   ensure(root.x===18&&root.y===22&&root.x+root.w<=width-6&&root.y+root.h<=height-6,'HUD safe area');
   ensure(boxes.get('gem').x===28&&boxes.get('meter').y===47,'Child layout');
  }
  ensure(SBCanvas.sample(pick(doc,'root').animation,0.45)===1,'HUD motion');
  return save(await P.scan(app.project),doc);
 }
 if(letter==='B'){
  const shop=U.template('shop',id,'en');
  const nodes=U.flow(pick(shop,'apple')).nodes;
  ensure(nodes.map(n=>n.type).join()==='event,compare,change,give,message,message','Incomplete purchase graph');
  const ok=U.simulate(shop,{scores:{coins:5}},'apple');
  ensure(ok.scores.coins===0&&ok.inventory['minecraft:apple']===1,'Purchase');
  ensure(pick(U.preview(shop,ok),'balance').text.endsWith('0'),'Balance');
  const denied=U.simulate(shop,ok,'bread');
  ensure(!denied.inventory['minecraft:bread']&&denied.messages.at(-1)===pick(shop,'bread').failure,'Overspend');
  return save(await P.scan(app.project),shop);
 }
 if(letter==='C'){
  const doc=U.template('settings',id,'en');
  const off=U.simulate(doc,{},'music',false);
  ensure(pick(U.preview(doc,off),'volume').enabled===false,'Disabled slider');
  let on=U.simulate(doc,off,'music',true);
  on=U.simulate(doc,on,'volume',85);
  on=U.simulate(doc,on,'level',2);
  ensure(pick(U.preview(doc,on),'summary').text==='Volume 85%'&&on.values.level===2,'Bound fields');
  ensure(!off.values.music&&off.values.level!==2&&on.values.music,'Independent settings');
  return save(await P.scan(app.project),doc);
 }
 // Write an original, pre-existing UI and linked files through the project FS.
 // Do not bring a design record along. Import from source using the public adapter.
 const pr=app.project, fs=pr.fileSystem;
 const prior=SBJsonUI.preset('quest',id);
 pick(prior,'gem').texture='textures/ui/sb_pixel';
 const seed=await P.scan(pr), result=SBJsonUI.generate(prior,seed);
 P.dispose(seed);
 const path=prior.path;
 const text=result.source.replace('"namespace"', '// Preserve this comment.\n  "namespace"').replace(/\n/g,'\r\n');
 for(const d of ['RP/ui','RP/textures/ui'])if(!await fs.directoryExists(d))await fs.mkdir(d,{recursive:true});
 for(const [p,t] of Object.entries(result.files))await fs.writeFile(p,p===path?text:t);
 const png=await fetch('/img/sb_pixel.png');
 await fs.writeFile('RP/textures/ui/sb_pixel.png',new Uint8Array(await png.arrayBuffer()));
 const unaffected='// Existing entry · café 🌉\r\nexport const revision = 7;\r\n';
 await fs.writeFile('BP/scripts/main.js',unaffected);
 const c=await P.scan(pr),doc=await P.parse(c,path);
 ensure(c.library.length===0&&doc.source===text,'Existing file was not imported accurately');
 const art=doc.items.find(i=>i.name==='gem');
 const title=doc.items.find(i=>i.name==='caption');
 const before=title.text;
 title.text='Trail guide';
 art.texture='textures/ui/sb_gem';
 const revision=text+'// Other editor\r\n', stale=await P.plan(c,doc);
 await fs.writeFile(path,revision);
 let rejected=false;
 try{await P.commit(c,stale)}catch(e){rejected=e.code==='changed'&&e.path===path}
 ensure(rejected&&await (await fs.readFile(path)).text()===revision,'Stale review overwrote a newer source file');
 await fs.writeFile(path,text);
 const rows=await save(c,doc);
 const after=await P.scan(pr);
 ensure(after.files[path]===text.replace('"'+before+'"','"Trail guide"')
   .replace(/("gem":\s*\{[^}]*?"texture":\s*)"textures\/ui\/sb_pixel"/,'$1"textures/ui/sb_gem"'),'Unexpected change in imported UI');
 ensure(after.files['BP/scripts/main.js']===unaffected,'Unrelated script changed');
 P.dispose(after);
 await DesignerJournal.undo(pr);
 const restored=await P.scan(pr);
 ensure(restored.files[path]===text&&!restored.images.has('RP/textures/ui/sb_gem.png')&&
   restored.images.has('RP/textures/ui/sb_pixel.png')&&!restored.library.length,'Incomplete journal restore');
 await save(restored,doc);
 return rows;
}"""

EDIT = r"""async () => {
 const c=await P.scan(app.project);
 const doc=c.library.find(rec=>rec.doc.id==='handoff').doc;
 const label=doc.items.find(i=>i.id==='caption');
 ensure(label.text==='Travel log','Original caption missing');
 label.text='Travel log · PC';
 const rows=await save(c,doc);
 ensure(rows.length===2,'Unexpected desktop edits '+rows);
 return rows;
}"""

REOPEN = r"""async id=>{
 const c=await P.scan(app.project);
 ensure(c.library.length===1,'Missing or duplicated sidecar');
 const record=c.library[0];
 ensure(record.doc.id===id,'Wrong design identity');
 const doc=record.doc;
 const source=c.files[doc.path];
 ensure(P.generate(doc,c).source===source,'Unstable regeneration on import');
 ensure(!(await P.plan(c,doc)).rows.length,'Pending changes after reopening');
 if(doc.kind==='json'){
  const parsed=await P.parse(c,doc.path);
  ensure(parsed.items.length===doc.items.length,'Failed JSON UI round trip');
  if(id==='handoff')ensure(parsed.items.find(i=>i.name==='caption').text==='Travel log · PC','Lost desktop edit');
  for(const key of ['sb_gem','sb_pixel'])ensure((await P.texture(c,'textures/ui/'+key)).startsWith('blob:'),'Missing texture');
 }else{
  const parsed=await P.parse(c,doc.path);
  ensure(parsed.kind===doc.kind&&!parsed.readOnly&&parsed.items.length===doc.items.length,'Unexpected forms import');
  ensure(P.generate(parsed,c).source===source,'Forms source import changed output');
 }
 P.dispose(c);
 return doc.path;
}"""


def unpack(data):
    with ZipFile(BytesIO(data)) as z:
        assert z.testzip() is None and len(z.namelist()) == len(set(z.namelist()))
        return {k: z.read(k) for k in z.namelist() if not k.endswith('/')}


def inspect(letter, data):
    name, ident = CASES[letter]
    raw, addon = (unpack(b64decode(data[key])) for key in ('backup', 'addon'))
    assert 'config.json' in raw
    assert all(key.startswith((name+' BP/', name+' RP/')) for key in addon), list(addon)
    assert all('ui-designer' not in key and 'builds/' not in key for key in addon)
    compiled = {key[len(name)+1:]: value for key, value in addon.items()}
    for kind in ('BP', 'RP'):
        path = kind+'/manifest.json'
        original, exported = (json.loads(pack[path]) for pack in (raw, compiled))
        assert original['header']['uuid'] == exported['header']['uuid']
    meta, = (json.loads(v) for k, v in raw.items() if k.startswith('ui-designer/'))
    doc = meta['doc']
    assert doc['id'] == ident and meta['sha256'] == sha256(raw[doc['path']]).hexdigest()
    if letter in ('B', 'C'):
        for path in ('BP/scripts/main.js', doc['path']):
            assert compiled[path] == raw[path], path
        assert compiled['BP/scripts/main.js'].count(('./'+ident+'.js').encode()) == 1
        script = compiled[doc['path']]
        if letter == 'B':
            assert all(t in script for t in (b'minecraft:apple', b'minecraft:bread', b'coins', b'ItemStack'))
        else:
            assert b'player.getDynamicProperty(' in script and b'player.setDynamicProperty(' in script
        deps = json.loads(compiled['BP/manifest.json'])['dependencies']
        assert {'@minecraft/server', '@minecraft/server-ui'} <= {d.get('module_name') for d in deps}
    else:
        for key in ('sb_gem', 'sb_pixel'):
            path = 'RP/textures/ui/'+key+'.png'
            assert raw[path] == compiled[path]
        assert doc['path'][3:] in json.loads(compiled['RP/ui/_ui_defs.json'])['ui_defs']
        assert ('@sb_'+ident+'.root').encode() in compiled['RP/ui/hud_screen.json']
        ui = compiled[doc['path']]
        if letter == 'D':
            assert b'Trail guide' in ui and b'textures/ui/sb_gem' in ui
            assert compiled['BP/scripts/main.js'] == raw['BP/scripts/main.js']
            assert b'// Preserve this comment.\r\n' in raw[doc['path']]
        else:
            assert all(s in ui for s in (b'#exp_progress', b'#clip_ratio', b'#level_number', b'alpha'))
    return raw, compiled

def compare(before, after, allowed=()):
    first, last = (unpack(b64decode(obj['backup'])) for obj in (before, after))
    assert set(first) == set(last), ('Archive member changes', set(first) ^ set(last))
    changed = {k for k in first if first[k] != last[k]}
    assert changed == set(allowed), ('Unexpected changed paths', changed)


def receive(p, letter, previous):
    name, ident = CASES[letter]
    p.evaluate('([name,data])=>restore(name,data)', [name, previous['backup']])
    return p.evaluate(REOPEN, ident)


def digest(data):
    return {'size': len(data), 'sha256': sha256(data).hexdigest()}


def round_trip(browser, phone, pc, reverse=False):
    start, middle = (pc, phone) if reverse else (phone, pc)
    first = 'desktop' if reverse else 'Android'
    second = 'Android' if reverse else 'desktop'
    original, returned = {}, {}
    print('Creating the five designs in a fresh', first, 'editor context', flush=True)
    with session(browser, start, reverse) as p:
        for letter, project in CASES.items():
            rows = p.evaluate(CREATE, [letter, *project])
            result = p.evaluate('exportFiles()')
            raw, addon = inspect(letter, result)
            original[letter] = result
            print(letter, len(rows), 'planned paths,', len(raw), 'source files,', len(addon), 'compiled files', flush=True)

    print('Opening and editing in an isolated', second, 'context', flush=True)
    with session(browser, middle, not reverse) as p:
        for letter, previous in original.items():
            name, ident = CASES[letter]
            if letter == 'E':
                p.evaluate('([name,data])=>restore(name,data)', [name, previous['backup']])
                p.evaluate(EDIT)
                p.evaluate(REOPEN, ident)
            else:
                receive(p, letter, previous)
            result = p.evaluate('exportFiles()')
            inspect(letter, result)
            changed = ('RP/ui/handoff.json', 'ui-designer/handoff.json') if letter == 'E' else ()
            compare(previous, result, changed)
            if not changed:
                assert unpack(b64decode(previous['addon'])) == unpack(b64decode(result['addon'])), letter
            returned[letter] = result
            print(letter, 'passed', flush=True)

    print('Returning to a new', first, 'context and compiling again', flush=True)
    with session(browser, start, reverse) as p:
        for letter, previous in returned.items():
            receive(p, letter, previous)
            result = p.evaluate('exportFiles()')
            inspect(letter, result)
            compare(previous, result)
            assert unpack(b64decode(previous['addon'])) == unpack(b64decode(result['addon'])), letter
            returned[letter] = result
            print(letter, 'passed', flush=True)

    return returned


def make_examples(out, target):
    """Build a portable example set exclusively from the five verified fixtures."""
    report = json.loads((out/'exchange.json').read_bytes())
    members = {'README.md': (ROOT/'quality/UI-EXCHANGE.md').read_bytes(),
               'exchange.json': (out/'exchange.json').read_bytes()}
    for letter, (name, ident) in CASES.items():
        data = {}
        for folder, ext, key in (('Projects', '.brproject', 'backup'), ('Add-ons', '.mcaddon', 'addon')):
            file = out/(name+ext)
            content = file.read_bytes()
            assert digest(content) == report['files'][file.name], file
            members[folder+'/'+file.name] = content
            data[key] = b64encode(content)
        raw, _ = inspect(letter, data)
        sidecar = json.loads(raw['ui-designer/'+ident+'.json'])
        doc = sidecar['doc']
        assert not doc.get('_import') and sidecar['format'] == 'superior-ui/1'
        resources = {}
        for node in doc['items']:
            texture = node.get('texture')
            if not texture:
                continue
            assert texture in ('textures/ui/sb_pixel', 'textures/ui/sb_gem')
            path = 'RP/'+texture+'.png'
            resources[path] = b64encode(raw[path]).decode('ascii')
        template = dict(format=sidecar['format'], doc=doc, resources=resources)
        members['Templates/'+ident+'.sbui.json'] = json.dumps(template, indent=2, ensure_ascii=False).encode()
    assert len(members) == 17
    with ZipFile(target, 'w') as archive:
        for key, payload in members.items():
            archive.writestr(ZipInfo(key), payload, compress_type=ZIP_DEFLATED)
    assert unpack(target.read_bytes()) == members
    print(target.name, digest(target.read_bytes()))


def run(browser, phone, pc, out):
    returned = round_trip(browser, phone, pc)
    # Repeat with fresh UUIDs and a different originating platform.
    round_trip(browser, phone, pc, reverse=True)
    out.mkdir(parents=True, exist_ok=True)
    report = {
        'browser': browser.version, 'deviceVerified': False, 'runtimeVerified': False,
        'roundTrips': ['Android - Windows - Android', 'Windows - Android - Windows'],
        'inputs': {k: ({'file': src.name, **digest(src.read_bytes())} if src.is_file() else 'prepared assets')
                   for k, src in [('android', phone), ('windows', pc)]},
        'files': {}
    }
    for letter, result in returned.items():
        name = CASES[letter][0]
        for key, ext in (('backup', '.brproject'), ('addon', '.mcaddon')):
            data = b64decode(result[key])
            path = out/(name+ext)
            path.write_bytes(data)
            report['files'][path.name] = digest(data)
    (out/'exchange.json').write_text(json.dumps(report, indent=2)+'\n', encoding='utf8')
    print('Five reusable project backups and five Dash exports verified in', out)


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Run Python with assertions enabled.')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('android', type=Path, help='Android assets directory or APK')
    parser.add_argument('desktop', type=Path, help='Desktop assets directory or portable ZIP')
    parser.add_argument('--out', type=Path, default=ROOT/'build/ui16/demos')
    parser.add_argument('--bundle', action='store_true', help='Create a ZIP in the sample output directory.')
    args = parser.parse_args()
    for path in (args.android, args.desktop):
        if not path.exists():
            raise SystemExit('Missing input: '+str(path))
    with sync_playwright() as pw:
        engine = pw.chromium.launch(executable_path=os.environ.get('CHROME'))
        try:
            run(engine, args.android.resolve(), args.desktop.resolve(), args.out)
            if args.bundle:
                make_examples(args.out, args.out/'SuperiorBridge-UI-Designer-examples.zip')
        finally:
            engine.close()
