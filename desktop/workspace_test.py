"""Exercise the real editor in Chromium. Only the directory picker is simulated.

Run after changes/prepare.py --multi, or pass the built BridgePC/assets folder.
Directory handles, streams, local storage and IndexedDB use an isolated browser
profile. The selected directory lives in OPFS, never in a user's workspace.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
import sys

from playwright.sync_api import sync_playwright
from workspace_patch import patch

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
ASSETS = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT / 'app/assets'
MAIN = 'assets/main-eeb31a7b.js'
overlay = {}
if len(sys.argv) == 1:
    overlay = {
        '/': (ASSETS/'index.html').read_text('utf-8').replace('/android.js','/workspace.js'),
        '/workspace.js': (HERE/'web/workspace.js').read_text('utf-8'),
        '/'+MAIN: patch((ASSETS/MAIN).read_text('utf-8'))
    }


class Server(ThreadingHTTPServer):
    request_queue_size = 64


class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def do_GET(self):
        if self.path not in overlay:
            try:
                return super().do_GET()
            except (BrokenPipeError,ConnectionAbortedError,ConnectionResetError):
                # A reload can cancel a request for a previous project asset.
                return
        data = overlay[self.path].encode()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8' if self.path=='/' else 'text/javascript')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


MOCK = """
  Object.defineProperty(navigator,'userAgentData',{value:undefined});
  window.checks={calls:0, parent:'Picked', cancel:false};
  window.dir = async(name) => (await navigator.storage.getDirectory()).getDirectoryHandle(name,{create:true});
  window.storeText = async(root,file,data) => {
    const h=await root.getFileHandle(file,{create:true}), w=await h.createWritable();
    await w.write(data);await w.close();
  };
  window.loadText = async(root,file) => (await (await root.getFileHandle(file)).getFile()).text();
  window.showDirectoryPicker=window.fakePicker=async ({mode})=>{
    ++checks.calls;
    if(checks.cancel) throw new DOMException('Cancelled','AbortError');
    if(mode!=='readwrite') throw Error('Missing write request');
    return dir(checks.parent);
  };
"""


def run(browser, url, native):
    page = browser.new_page(viewport={'width':1250,'height':800},locale='en')
    page.set_default_timeout(30000)
    errors, notices = [], []
    approve = True

    def respond(dialog):
        notices.append(dialog.message)
        if dialog.type == 'confirm' and not approve:
            dialog.dismiss()
        else:
            dialog.accept()

    page.on('pageerror',lambda error:errors.append(error.stack or str(error)))
    page.on('dialog',respond)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    page.add_init_script(MOCK if native else "window.showDirectoryPicker=undefined;")

    def boot():
        page.goto(url)
        page.evaluate("""async()=>{
          const core=await import('/assets/main-eeb31a7b.js');
          window.editor=await core.A.getApp();
          await editor.projectManager.projectReady.fired;
          const button=document.createElement('button');
          button.id='pick-test';
          button.onclick=()=>{window.operation=window.BridgePC?.openFolder()??BridgeWorkspace.openFolder()};
          document.body.appendChild(button);
        }""")
        assert page.evaluate('BridgeWorkspace.supported') is native
        assert not page.evaluate('BridgeWorkspace.connected')
        assert not errors, errors

    def link(expected):
        # The project can be selected before indexing and schema loading start.
        # Wait for the editor's own readiness signal before testing the picker.
        page.wait_for_function('''editor.project.jsonDefaults.isReady &&
            !editor.taskManager.hasRunningTasks && !window.workshopBusy?.()''')
        before = len(notices)
        page.evaluate("document.querySelector('#pick-test').click()")
        assert page.evaluate('window.operation') is expected, (notices,errors)
        assert not any('wait for file operations' in n for n in notices[before:]), notices

    def create(name, local):
        page.evaluate("""name=>CreationFiles.quick(editor,{
          name,namespace:'playtest',author:'Test',scripts:false
        })""",name)
        assert page.evaluate('editor.project.isLocal') is local
        assert page.evaluate('editor.project.projectPath') == ('~local/' if local else '')+'projects/'+name

    boot()
    if not native:
        link(False)
        create('Offline',True)
        assert not errors, errors
        page.close()
        return
    assert page.evaluate('window.showDirectoryPicker===fakePicker')
    assert page.evaluate('checks.calls') == 0
    create('Local',True)
    boot()
    assert page.evaluate('editor.project.name') == 'Local'
    assert page.evaluate('checks.calls') == 0
    page.evaluate('checks.cancel=true')
    link(False)
    page.evaluate('checks.cancel=false')
    approve=False
    link(False)
    assert page.evaluate("async()=>{for await(const e of (await dir('Picked')).values())return false;return true}")
    approve=True
    page.evaluate("""async()=>{
      checks.parent='Occupied';
      const root=await (await dir(checks.parent)).getDirectoryHandle('Bridge PC',{create:true});
      await storeText(root,'keep.txt','original');
    }""")
    link(False)
    assert page.evaluate("""async()=>loadText(await (await dir('Occupied')).getDirectoryHandle('Bridge PC'),'keep.txt')""")=='original'
    assert not page.evaluate('BridgeWorkspace.connected')
    page.evaluate("checks.parent='Picked'")
    link(True)
    assert page.evaluate('editor.project.name')=='Local'
    create('Linked',False)
    assert page.evaluate("""async()=>{
      const base=await (await dir('Picked')).getDirectoryHandle('Bridge PC');
      const files=await base.getDirectoryHandle('projects');
      const saved=await files.getDirectoryHandle('Linked');
      await editor.project.fileSystem.writeFile('check.txt','direct');
      await storeText(await base.getDirectoryHandle('data',{create:true}),'settings.json','keep me');
      await storeText(await base.getDirectoryHandle('import',{create:true}),'keep.txt','keep me');
      return (await loadText(saved,'check.txt'))==='direct' &&
        (await loadText(await saved.getDirectoryHandle('BP'),'manifest.json')).includes('format_version');
    }""")
    boot()
    link(True)
    assert page.evaluate('checks.calls')==0, 'Persisted handle was not used'
    assert page.evaluate('editor.projects.map(p=>p.name).sort()')==['Linked','Local']
    assert page.evaluate("""async()=>{
      const root=editor.fileSystem.baseDirectory;
      const projects=await root.getDirectoryHandle('projects');
      const names=[];
      for await(const e of projects.values())names.push(e.name);
      return names.join()==='Linked' &&
        (await loadText(await projects.getDirectoryHandle('Linked'),'check.txt'))==='direct' &&
        (await loadText(await root.getDirectoryHandle('data'),'settings.json'))==='keep me' &&
        (await loadText(await root.getDirectoryHandle('import'),'keep.txt'))==='keep me';
    }""")
    page.evaluate("""async()=>{
      const projects=await editor.fileSystem.baseDirectory.getDirectoryHandle('projects');
      await projects.getDirectoryHandle('local',{create:true});
    }""")
    boot()
    link(False)
    assert not page.evaluate('BridgeWorkspace.connected')
    assert 'already in use' in notices[-1] and notices[-1].endswith('\nlocal'),notices
    page.evaluate("checks.parent='Replacement'")
    link(True)
    assert page.evaluate('checks.calls')==1
    assert not errors, errors
    page.close()


if __name__=='__main__':
    with Server(('127.0.0.1',0),partial(Handler,directory=str(ASSETS))) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROME',str(ROOT/'chrome')))
        try:
            for state in [True,False]:
                run(browser,f'http://127.0.0.1:{server.server_port}/',state)
        finally:
            browser.close()
            server.shutdown()
    print('Workspace passed with OPFS handles, simulated chooser, IndexedDB reconnect, conflicts and local fallback.')
