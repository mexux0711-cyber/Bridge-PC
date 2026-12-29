"""Exercise the packaged file type, dropper, picker, repair and persistent undo offline."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from tempfile import TemporaryDirectory
import os, sys, json, zipfile
from playwright.sync_api import sync_playwright

class Server(ThreadingHTTPServer):
    request_queue_size=64

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
    def copyfile(self,*args):
        try: super().copyfile(*args)
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError): pass

def check(browser,url,desktop):
    page=browser.new_page(locale='es-ES',viewport={'width':1250 if desktop else 360,'height':742},
        is_mobile=not desktop,has_touch=not desktop,service_workers='block')
    page.set_default_timeout(14000)
    page.set_default_navigation_timeout(60000)
    problems=[]
    page.on('pageerror',lambda e:problems.append(str(e)))
    page.on('dialog',lambda d:d.accept() if d.type=='beforeunload' else d.dismiss())
    # Expose only the existing context menu factory so its real onTrigger
    # runs against the real explorer. Production assets stay untouched.
    def offline(route):
        address=route.request.url
        if address==url+'assets/main-eeb31a7b.js':
            bundle=(source/'assets/main-eeb31a7b.js').read_bytes()
            return route.fulfill(body=bundle+b'\n;window.importMenu=af;',content_type='application/javascript')
        return route.continue_() if address.startswith(url) else route.abort()
    page.context.route('**/*',offline)
    ui=page.locator('dialog[aria-labelledby=script-title][open]')
    workshop=page.locator('[data-script-workshop] dialog[open]')
    def click(label,scope=ui): scope.get_by_role('button',name=label,exact=True).last.click()
    def read(path):
        return page.evaluate('async p=>await fs.fileExists(p)?await (await fs.readFile(p)).text():null',path)
    def capture(name):
        assert ui.locator('main').evaluate('el=>el.scrollWidth<=el.clientWidth+1'),name
        if folder:=os.getenv('BRIDGE_SCREENSHOTS'):
            Path(folder).mkdir(parents=True,exist_ok=True)
            page.screenshot(path=str(Path(folder)/('scripts-'+name+('-pc' if desktop else '')+'.png')))
    def boot(new):
        if new:page.goto(url)
        else:page.reload()
        page.wait_for_function('!!window.ScriptImport&&!!window.openWorkshop')
        page.evaluate("""async create=>{
         const mod=await import('/assets/main-eeb31a7b.js');
         window.A=mod.A;window.app=await A.getApp();await app.projectManager.projectReady.fired;
         if(create)await CreationFiles.quick(app,{name:'Import Test',namespace:'qa',author:'Test',scripts:true});
         window.pr=app.project;window.fs=pr.fileSystem;
         window.h=(name,data)=>mod.detachedScript(new File([data],name));
        }""",new)
        assert page.evaluate("pr.name")== 'Import Test'
    def completed():
        ui.get_by_text('Operación completada',exact=True).last.wait_for()
        assert not ui.locator('.warning').count(),ui.inner_text()
        click('Cerrar')
    def drop(name,code):
        page.evaluate("async ([name,src])=>app.fileDropper.importFile(await h(name,src))",[name,code])
    api='import {system} from "@minecraft/server";globalThis.mustNotExecute=true;'
    try:
        boot(True)
        guesses=page.evaluate("""async()=>{const data=[];
          for(const [name,text] of [['main.js','import "@minecraft/server"'],['x.ts','export class Tool {}'],
           ['f.mcfunction','say hello'],['dash.js','export default defineCommand(({name})=>{})']])
            data.push(pr.relativePath(await A.fileType.guessFolder(await h(name,text))).replace(/\\/$/,''));
          return data;
        }""")
        assert guesses==['BP/scripts','BP/scripts','BP/functions','BP/commands'],guesses
        old=read('BP/scripts/main.js')
        drop('main.js',api)
        capture('collision')
        assert ui.get_by_role('button',name='Importar archivos').is_disabled()
        click('Cancelar')
        assert read('BP/scripts/main.js')==old and read('BP/commands/main.js') is None
        page.evaluate("""async()=>{
          const picker=window.showOpenFilePicker;
          window.showOpenFilePicker=async()=>[await h('empty.ts','')];
          try{await app.actionManager.getAction('bridge.action.openFile').config.onTrigger()}
          finally{window.showOpenFilePicker=picker}
        }""")
        assert ui.locator('select').first.locator('option').count()>=7
        ui.locator('select').first.select_option('manual')
        ui.locator('input[type=text],input:not([type])').first.fill('../unsafe')
        assert ui.get_by_role('button',name='Importar archivos').is_disabled()
        ui.locator('input:not([type])').first.fill('BP/scripts/extra')
        click('Importar archivos');completed()
        assert read('BP/scripts/extra/empty.ts')==''
        drop('main.js',api)
        ui.get_by_role('checkbox',name='Confirmar reemplazo').check()
        click('Importar archivos');completed()
        assert read('BP/scripts/main.js')==api
        page.evaluate('ScriptImport.undo(app)')
        click('Deshacer última operación');completed()
        assert read('BP/scripts/main.js')==old and not page.evaluate('!!window.mustNotExecute')
        print('Detector, Ctrl+O, external drop, collision, overwrite, undo, manual folder and cancellation passed',flush=True)
        page.evaluate("openWorkshop('Proyectos')")
        with page.expect_file_chooser() as choice:
            click('Importar scripts',workshop)
        assert choice.value.is_multiple()
        choice.value.set_files([dict(name='ui.ts',mimeType='text/plain',buffer=b'import "@minecraft/server-ui"; import "./lib/math.js";'),
                                dict(name='math.ts',mimeType='text/plain',buffer=b'export const n=1')])
        ui.get_by_text('BP/scripts/lib/math.ts',exact=True).wait_for()
        capture('batch')
        click('Importar archivos');completed()
        assert read('BP/scripts/lib/math.ts')=='export const n=1'
        assert read('BP/scripts/ui.ts').endswith('import "./lib/math.js";')
        click('Cerrar',workshop)
        page.evaluate("""async()=>ScriptImport.receive([{path:'scripts/sub/value.js',base64:btoa('export const a=2')}],'folder')""")
        click('Importar archivos');completed()
        assert read('BP/scripts/sub/value.js')=='export const a=2'
        # Use the pack explorer's own directory wrapper with its real project path.
        page.evaluate("""async()=>{
         const dir=app.packExplorer.directoryEntries[pr.absolutePath('BP')];
         if(!dir)throw Error('Missing explorer root '+Object.keys(app.packExplorer.directoryEntries));
         await dir.refresh();
         const scripts=dir.children.value.find(e=>e.name==='scripts');
         const picker=window.showOpenFilePicker;
         window.showOpenFilePicker=async()=>[await h('explicit.js','export const v=2')];
         try{await importMenu(scripts).onTrigger()}
         finally{window.showOpenFilePicker=picker}
        }""")
        assert not ui.count() and read('BP/scripts/explicit.js')=='export const v=2'
        page.evaluate('''async()=>{
          const dir=await (await navigator.storage.getDirectory()).getDirectoryHandle('modules',{create:true});
          const sub=await dir.getDirectoryHandle('inner',{create:true});
          for(const [folder,name,text] of [[dir,'index.js','import "./inner/x.js"'],[sub,'x.js','export const x=5']]){
           const stream=await (await folder.getFileHandle(name,{create:true})).createWritable();
           await stream.write(text);await stream.close();
          }
          await app.fileDropper.onDrop([{getAsFileSystemHandle:async()=>dir}]);
        }''')
        click('Importar archivos');completed()
        assert read('BP/scripts/modules/index.js')=='import "./inner/x.js"'
        assert read('BP/scripts/modules/inner/x.js')=='export const x=5'
        print('Multiple picker, linked TS helpers, Android folder payload and explorer passed',flush=True)
        await_repair='BP/commands/old.js'
        page.evaluate("""async api=>{
         const data=await fs.readJSON('BP/manifest.json');
         data.format_version=3;data.settings=[{type:'label',text:'Test'}];
         data.modules.find(m=>m.type==='script').entry='commands/old.js';
         await fs.writeFile('BP/manifest.json',JSON.stringify(data,null,2));
         await fs.writeFile('BP/commands/old.js',api+'import "../scripts/explicit.js";');
         await fs.writeFile('BP/scripts/use.js','import "../commands/old.js";');
         await fs.writeFile('BP/commands/real.js','export default defineCommand(({name})=>{})');
         await openWorkshop('Revisar');
        }""",api)
        before=read('BP/manifest.json')
        click('Revisar scripts',workshop)
        ui.get_by_role('checkbox').first.wait_for()
        assert ui.get_by_role('checkbox').count()==1,ui.inner_text()
        ui.get_by_role('checkbox').first.check()
        ui.get_by_text('Ver cambios',exact=True).wait_for()
        capture('repair')
        assert read(await_repair) and read('BP/scripts/old.js') is None
        click('Crear copia y aplicar');completed()
        after=json.loads(read('BP/manifest.json'))
        assert after['settings']==[dict(type='label',text='Test')] and any(m.get('entry')=='scripts/old.js' for m in after['modules'])
        assert read(await_repair) is None,read(await_repair)
        assert read('BP/scripts/old.js') in (api+'import "./explicit.js";',api+'import "../scripts/explicit.js";'),read('BP/scripts/old.js')
        assert read('BP/scripts/use.js')=='import "./old.js";'
        assert read('BP/commands/real.js').startswith('export default defineCommand')
        assert not page.evaluate('!!window.mustNotExecute')
        boot(False)
        assert read('BP/scripts/old.js')
        page.evaluate("openWorkshop('Revisar')")
        click('Deshacer última operación',workshop)
        click('Deshacer última operación');completed()
        assert read('BP/manifest.json')==before and read('BP/scripts/old.js') is None
        assert read(await_repair).startswith(api) and read('BP/scripts/use.js')=='import "../commands/old.js";'
        click('Cerrar',workshop)
        drop('detached.ts','export const test=1')
        click('Abrir sin importar')
        page.wait_for_function('pr.tabSystems.some(t=>t.tabs.value.some(tab=>tab.getPath?.()?.endsWith("/detached.ts")))')
        assert read('BP/scripts/detached.ts') is None and read('BP/commands/detached.ts') is None
        assert not problems,problems
        print('Manifest V3, settings, dependencies, reload and durable undo passed',flush=True)
    except Exception:
        if ui.count():print('Import panel:',ui.inner_text()[-900:])
        print('Runtime errors:',problems[:3])
        raise
    finally:page.close()

if __name__=='__main__':
    source=Path(sys.argv[1] if len(sys.argv)>1 else 'app/assets').resolve()
    with TemporaryDirectory() as tmp,sync_playwright() as pw:
        if source.is_file():
            with zipfile.ZipFile(source) as z:
                for name in z.namelist():
                    if name.startswith(('assets/','BridgePC/assets/')):z.extract(name,tmp)
            source=Path(tmp)/('assets' if source.suffix=='.apk' else 'BridgePC/assets')
        with Server(('127.0.0.1',0),partial(Handler,directory=str(source))) as http:
            Thread(target=http.serve_forever,daemon=True).start()
            browser=pw.chromium.launch(executable_path=os.getenv('CHROME','chrome'))
            try:check(browser,'http://127.0.0.1:'+str(http.server_port)+'/',(source/'desktop.js').exists())
            finally:browser.close();http.shutdown()
