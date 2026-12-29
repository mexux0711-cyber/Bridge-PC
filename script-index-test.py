"""Offline pack index and real Monaco JS/TS completion tests on the prepared editor."""
import os,sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
ASSETS = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT / 'app/assets'
MAIN = '/assets/main-eeb31a7b.js'


class Server(ThreadingHTTPServer):
    request_queue_size = 64


class Assets(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def copyfile(self, source, target):
        try:
            super().copyfile(source, target)
        except (BrokenPipeError, ConnectionResetError):
            pass


def check(browser, url):
    page = browser.new_page(viewport={'width': 390, 'height': 780}, is_mobile=True,
                            has_touch=True, locale='es-ES', service_workers='block')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept() if d.type == 'beforeunload' else d.dismiss())
    source = (ASSETS / MAIN[1:]).read_text(encoding='utf-8')
    assert 'globalThis.ScriptIndex.environment(' in source, 'Run prepare.py first'
    # Only expose references from the pinned bundle. Use real project storage,
    # pack index, Monaco models, version matcher and both language workers.
    source += '\n;globalThis.scriptTest={app:d,monaco:M};'

    def offline(route):
        address = route.request.url
        if address == url + MAIN[1:]:
            route.fulfill(body=source, content_type='application/javascript; charset=utf-8')
        elif address.startswith(url):
            route.continue_()
        else:
            route.abort()

    page.context.route('**/*', offline)
    page.goto(url)
    page.wait_for_function('()=>!!window.openWorkshop&&!!window.ScriptIndex')
    page.wait_for_function('!!window.scriptTest?.app.instance?.projectManager')
    page.evaluate('async()=>await (await scriptTest.app.getApp()).projectManager.projectReady.fired.then(()=>true)')
    page.evaluate("""async()=>{
      window.app=await scriptTest.app.getApp();
      await CreationFiles.quick(app,{name:'Script Test',namespace:'sample',author:'Example',scripts:true});
      window.pr=app.project;
      window.fs=pr.fileSystem;
      window.js='BP/scripts/main.js';
      window.ts='BP/scripts/nested/demo.ts';
      window.utilities='BP/scripts/helpers/util.js';
      window.library='BP/scripts/helpers/library.ts';
    }""")
    page.evaluate(r"""async()=>{
      const modules={
        [js]:'import { world } from "@minecraft/server";\nimport * as helper from "./helpers/util.js";\nworld.sendMessage("");\nhelper.first();\n',
        [ts]:'import { ActionFormData } from "@minecraft/server-ui";\nimport * as library from "../helpers/library.js";\nnew ActionFormData().button("Ok");\nlibrary.start();\n',
        [utilities]:'export function first(){}',
        [library]:'export function start():number{return 3}'
      };
      const ctx=await ScriptFiles.snapshot(pr);
      if(!await ScriptJournal.commit(pr,ctx,Object.entries(modules).map(([path,text])=>({path,text})),[js]))throw Error('refresh failed');
      window.openScript=async path=>{
        await pr.openFile(await fs.getFileHandle(path),{isTemporary:false});
        window.editor=await scriptTest.monaco();
        window.TS=editor.languages.typescript;
        window.uri=editor.Uri.file(pr.absolutePath(path));
      };
      window.libs=mode=>Object.keys(TS[mode+'Defaults'].getExtraLibs());
      window.stored=async path=>pr.packIndexer.hasFile(pr.absolutePath(path));
      window.commit=async (path,text)=>{
        const ctx=await ScriptFiles.snapshot(pr);
        if(!await ScriptJournal.commit(pr,ctx,[{path,text}],[path]))throw Error('refresh failed');
      };
      window.complete=async expr=>{
        const model=editor.editor.getModel(uri);
        const mode=model.getLanguageId(),location=uri.toString();
        const client=await (mode==='javascript'?TS.getJavaScriptWorker():TS.getTypeScriptWorker());
        const worker=await client(uri);
        const start=model.getValue().lastIndexOf(expr);
        if(start===-1)throw Error('Completion position not found: '+expr);
        const result=await worker.getCompletionsAtPosition(location,start+expr.length,{});
        return result?.entries.map(x=>x.name)||[];
      };
    }""")

    def open_script(variable, language):
        page.evaluate('()=>openScript('+variable+')')
        page.wait_for_function('()=>editor.editor.getModel(uri)&&pr.typeLoader.currentTypeEnv===pr.absolutePath('+variable+')')
        assert page.evaluate('()=>editor.editor.getModel(uri).getLanguageId()') == language

    def verify_completion(expr, present=(), absent=()):
        page.wait_for_function("""async ([expr,present,absent])=>{
          const names=await complete(expr);
          return present.every(x=>names.includes(x))&&absent.every(x=>!names.includes(x));
        }""", arg=[expr, present, absent], polling=100)

    def check_library(expected):
        assert page.evaluate('()=>stored(library)') is expected
        for mode in ['javascript', 'typescript']:
            assert page.evaluate("mode=>libs(mode).includes(editor.Uri.file(pr.absolutePath(library)).toString())", mode) is expected

    def check_dependencies(api, ui):
        page.evaluate('([a,b])=>version(a,b)', [api, ui])
        expected = sorted([f'server-{api}.d.ts', f'server-ui-{ui}.d.ts']) if api else []
        for mode in ['javascript', 'typescript']:
            actual = page.evaluate("""mode=>libs(mode).filter(k=>k.includes('/mobile/server-'))
                                       .map(k=>k.split('/').pop()).sort()""", mode)
            assert actual == expected, actual

    def check_diagnostics():
        diagnostics = page.evaluate("""async()=>{
          const mode=editor.editor.getModel(uri).getLanguageId();
          const client=await(mode==='javascript'?TS.getJavaScriptWorker():TS.getTypeScriptWorker());
          const worker=await client(uri);
          return (await worker.getSemanticDiagnostics(uri.toString())).map(d=>d.code);
        }""")
        assert not diagnostics, diagnostics

    open_script('js', 'javascript')
    verify_completion('world.', ['sendMessage', 'getPackSettings'])
    verify_completion('helper.', ['first'])
    check_diagnostics()
    open_script('ts', 'typescript')
    verify_completion('new ActionFormData().', ['button'])
    verify_completion('library.', ['start'])
    check_library(True)
    check_diagnostics()

    page.evaluate("()=>commit(library,'export function second(){}')")
    verify_completion('library.', ['second'], ['start'])
    page.evaluate('()=>commit(library,null)')
    check_library(False)
    verify_completion('library.', absent=['start', 'second'])
    assert page.evaluate('()=>ScriptJournal.undo(pr)')
    check_library(True)
    verify_completion('library.', ['second'], ['start'])

    open_script('js', 'javascript')
    page.evaluate("""()=>{
      window.version=async (api,ui)=>{
        const bp='BP/manifest.json',m=await fs.readJSON(bp);
        const v=m.format_version===2?PackSettings.migrate(m,'Example'):m;
        v.settings=[{type:'toggle',text:'Enabled',name:'sample:feature',default:true}];
        if(!api)delete v.dependencies;
        else v.dependencies=[{module_name:'@minecraft/server',version:api},{module_name:'@minecraft/server-ui',version:ui}];
        await commit(bp,JSON.stringify(v));
      };
    }""")
    check_dependencies('2.0.0', '2.0.0')
    verify_completion('world.', ['sendMessage'], ['getPackSettings'])
    check_dependencies('2.12.0', '2.4.0')
    verify_completion('world.', ['sendMessage', 'getPackSettings'])
    check_dependencies(None, None)
    verify_completion('world.', absent=['sendMessage', 'getPackSettings'])
    assert page.evaluate('()=>ScriptJournal.undo(pr)')
    verify_completion('world.', ['sendMessage', 'getPackSettings'])

    page.evaluate("""()=>CreationFiles.quick(app,{name:'New Script Test',namespace:'second',
                                                 author:'Example',scripts:true})""")
    assert page.evaluate("()=>app.project!==pr&&['javascript','typescript'].every(m=>!libs(m).some(p=>p.includes('/Script%20Test/')))")
    page.evaluate("""async()=>{
      await app.projectManager.selectProject(pr.name);
      window.pr=app.project;
      window.fs=pr.fileSystem;
    }""")
    open_script('ts', 'typescript')
    verify_completion('new ActionFormData().', ['button'])
    verify_completion('library.', ['second'], ['start'])
    check_library(True)
    page.evaluate("()=>commit(library,'export function start():number{return 4}')")
    verify_completion('library.', ['start'], ['second'])
    check_diagnostics()
    assert not errors, errors
    print('OK: offline Monaco JS/TS, relative imports, refresh, undo, manifest versions, project reopen')


if __name__ == '__main__':
    with Server(('127.0.0.1', 0), partial(Assets, directory=str(ASSETS))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
        try:
            check(browser, f'http://127.0.0.1:{server.server_port}/')
        finally:
            browser.close()
            server.shutdown()
