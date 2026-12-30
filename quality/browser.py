"""Run the packaged editor UI in isolated, offline Chromium contexts."""
from pathlib import Path
import sys, tempfile, mimetypes, json
from zipfile import ZipFile
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import transfer9

SETUP = r"""async () => {
 const {A}=await import('/assets/main-eeb31a7b.js');
 const app=await A.getApp();
 await app.projectManager.projectReady.fired;
 await CreationFiles.quick(app,{name:'Oak Workshop',namespace:'dr',author:'Superior Bridge',scripts:true});
 const fs=app.project.fileSystem;
 for(const dir of ['BP/blocks','BP/entities','BP/scripts/blocks']){
  if(!await fs.directoryExists(dir))await fs.mkdir(dir,{recursive:true});
 }
 const fixture={
 'BP/blocks/oak.json':'\uFEFF{\r\n // Oak planks\r\n "format_version": "1.26.20",\r\n "minecraft:block":{"description":{"identifier":"dr:wood"},"components":{"minecraft:tags":{"tags":["dr:wood"]}}}\r\n}\r\n',
 'BP/entities/owl.json':'{\n  "format_version":"1.26.50",\n  "minecraft:entity":{"description":{"identifier":"dr:owl"},"component_groups":{"idle":{"minecraft:timer":{"time":[2, /* seconds */ 5]}}}}\n}',
 'BP/entities/legacy.json':'{"format_version":"1.26.20","minecraft:entity":{"description":{"identifier":"dr:legacy"},"components":{"minecraft:timer":{"time":[1,3]}}}}',
 'BP/scripts/blocks/clock.js':'import {world} from "@minecraft/server";\n\nworld.afterEvents.worldInitialize.subscribe(()=>{});\n'
 };
 for(const [path,value] of Object.entries(fixture))await fs.writeFile(path,value);
 window.fixture=fixture;
 window.saved=async()=>Object.fromEntries(await Promise.all(Object.keys(fixture).map(async path=>[path,ScriptFiles.decode(await (await fs.readFile(path)).arrayBuffer())])));
 await openWorkshop('Revisar');
}"""
LOG="""[Blocks:error] dr:wood invalid component minecraft:tags
[Recipes:error] dr:wood not found
[Recipes:error] dr:wood not found
[Scripting:error] TypeError: cannot read property 'subscribe' of undefined
    at blocks/clock.js:3:35
"""
def exercise(p,pc,out,locale):
    es=locale=='es-ES'
    p.evaluate(SETUP)
    panel=p.locator('[data-quality-panel]')
    p.locator('[data-quality="0"]').first.click()
    def tap(en,spanish):
        panel.get_by_role('button',name=spanish if es else en,exact=True).first.click()
    def shot(name):
        p.evaluate("document.fonts.ready")
        p.wait_for_timeout(200)
        size=panel.locator('dialog').evaluate('(n)=>[n.scrollWidth,n.clientWidth,n.getBoundingClientRect().height,innerHeight]')
        assert size[0]<=size[1]+2 and size[2]<=size[3]+2,size
        p.screenshot(path=out/(name+'.png'))
    def ready():
        panel.locator('[data-code="block.tags.shape"]').first.wait_for(timeout=30000)
        panel.locator('[data-code="timer.time"]').first.wait_for()
    try:
        ready()
        before=p.evaluate('saved()')
        assert before==p.evaluate('fixture')
        report=panel.locator('article').evaluate_all('a=>a.map(x=>x.dataset.code)')
        print('Findings:',report,flush=True)
        assert any('script' in k.lower() or 'ts' in k.lower() for k in report),report
        shot('windows-diagnostics' if pc else 'phone-diagnostics')
        if not pc:
            for w,h,name in [(808,390,'landscape'),(800,1120,'tablet'),(1120,800,'tablet-landscape')]:
                p.set_viewport_size({'width':w,'height':h})
                shot(name)
            p.set_viewport_size({'width':390,'height':808})
        panel.locator('section > button.primary').first.click()
        panel.locator('.diff').first.wait_for()
        assert panel.locator('.diff').count()==2
        shot('windows-changes' if pc else 'phone-changes')
        tap('Back up and apply','Crear copia y aplicar')
        panel.get_by_role('button',name='Deshacer última operación' if es else 'Undo last operation',exact=True).wait_for()
        after=p.evaluate('saved()')
        expected=dict(before)
        expected['BP/blocks/oak.json']=expected['BP/blocks/oak.json'].replace('{"tags":["dr:wood"]}','["dr:wood"]')
        expected['BP/entities/owl.json']=expected['BP/entities/owl.json'].replace('[2, /* seconds */ 5]','{"min": 2, /* seconds */ "max": 5}')
        assert after==expected,after
        p.evaluate("window.confirm=()=>true")
        tap('Undo last operation','Deshacer última operación')
        p.wait_for_function("!QualityUI.busy()")
        panel.get_by_role('button',name='Deshacer última operación' if es else 'Undo last operation',exact=True).wait_for(state='detached')
        ready()
        assert p.evaluate('saved()')==before
        tap('Preview migration','Simular migración')
        panel.locator('[data-code="migration.format"]').first.wait_for()
        assert p.evaluate('saved()')==before
        # Filter must not let a bare format change bypass required hidden repairs.
        panel.locator('input[type=search]').fill('legacy.json')
        panel.locator('select').first.select_option('suggestion')
        panel.locator('section > button.primary').first.click()
        assert panel.locator('.diff').count()==2
        panel.locator('input[type=checkbox]').last.uncheck()
        assert panel.locator('button.primary').first.is_disabled()
        panel.locator('input[type=checkbox]').last.check()
        tap('Back up and apply','Crear copia y aplicar')
        ready()
        saved=p.evaluate('saved()')
        assert '1.26.70' in saved['BP/entities/legacy.json'] and '"min": 1' in saved['BP/entities/legacy.json']
        assert saved['BP/blocks/oak.json']==before['BP/blocks/oak.json']
        tap('Undo last operation','Deshacer última operación')
        p.wait_for_function("!QualityUI.busy()")
        panel.get_by_role('button',name='Deshacer última operación' if es else 'Undo last operation',exact=True).wait_for(state='detached')
        ready()
        assert p.evaluate('saved()')==before
        panel.locator('[data-tab="1"]').click()
        panel.locator('textarea').fill(LOG)
        tap('Analyze text','Analizar texto')
        panel.get_by_text('BP/scripts/blocks/clock.js:3:35',exact=True).wait_for()
        assert '×2' in panel.locator('dialog').inner_text()
        panel.locator('input[type=file]').set_input_files(dict(name='ContentLog.txt',mimeType='text/plain',buffer=LOG.encode()))
        panel.locator('.status').filter(has_text='ContentLog.txt').wait_for()
        if pc:
            panel.locator('dialog').evaluate("""(d,t)=>{const dt=new DataTransfer();dt.items.add(new File([t],'ContentLog-drop.txt'));d.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}))}""",LOG)
            panel.locator('.status').filter(has_text='ContentLog-drop.txt').wait_for()
        panel.locator('textarea').fill('')
        shot('windows-log' if pc else 'phone-log')
        panel.locator('[data-tab="2"]').click()
        panel.locator('input[type=file]').set_input_files(dict(name='invalid.json',mimeType='application/json',buffer=b'{"payload":"test","signature":"no"}'))
        panel.locator('.status').filter(has_text='firma' if es else 'signature').wait_for()
        assert not p.evaluate('localStorage.getItem("superior.bedrock.1")')
        panel.locator('button.close').click()
        if pc:
            p.keyboard.press('Control+Shift+M')
            ready()
        else:
            p.evaluate("openWorkshop('Revisar')")
            p.locator('[data-quality="0"]').first.click()
            ready()
        panel.locator('[data-code="block.tags.shape"] button.link').first.click()
        p.wait_for_function("""async()=>{const app=(await import('/assets/main-eeb31a7b.js')).A.instance;
           return !!(await app.project.getFileTabWithPath(app.project.absolutePath('BP/blocks/oak.json')))}""")
        print('Verified visual diagnostics, JSONC apply, undo, migration preview, log, authentication and layout.',flush=True)
        return report
    except Exception:
        print('Last panel:',panel.locator('dialog').inner_text(timeout=2000)[:1100] if panel.count() else p.locator('body').inner_text()[:360])
        p.screenshot(path=out/'last-error.png')
        raise

def run(pw,source,pc,out):
    site='https://bridgepc.example/' if pc else transfer9.SITE
    name='BridgePC/assets/' if pc else 'assets/'
    archive=ZipFile(source) if source.is_file() else None
    def route(req):
        if not req.request.url.startswith(site):return req.abort()
        path=unquote(urlsplit(req.request.url).path).lstrip('/') or 'index.html'
        if '..' in Path(path).parts:return req.abort()
        try:data=archive.read(name+path) if archive else (source/path).read_bytes()
        except (KeyError,FileNotFoundError):return req.fulfill(status=404)
        return req.fulfill(body=data,content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')
    browser=pw.chromium.launch(executable_path=str(transfer9.CHROME))
    locale='en-US' if pc else 'es-ES'
    p=browser.new_page(locale=locale,color_scheme='dark' if pc else 'light',viewport={'width':1366,'height':850} if pc else {'width':390,'height':808},has_touch=not pc,is_mobile=not pc,service_workers='block')
    p.set_default_timeout(15000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',route)
    if not pc:p.add_init_script(transfer9.ANDROID)
    try:
        p.goto(site+'index.html',timeout=60000)
        p.wait_for_function('!!globalThis.QualityUI && !!globalThis.openWorkshop',timeout=60000)
        report=exercise(p,pc,out,locale)
        assert not errors,errors
        return report
    finally:
        if errors:print('Runtime errors',errors[:4])
        browser.close()
        if archive:archive.close()
if __name__=='__main__':
    out=Path('build/quality');out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        a=run(pw,Path(sys.argv[1] if len(sys.argv)>1 else 'app/assets'),False,out)
        if len(sys.argv)>2:
            b=run(pw,Path(sys.argv[2]),True,out)
            assert sorted(a)==sorted(b),(a,b)
            print('Android and Windows emitted the same diagnostic codes.')
