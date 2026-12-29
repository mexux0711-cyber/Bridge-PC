"""Offline form worker and visual event board checks on the real browser modules."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import os

ASSETS = Path(__file__).resolve().parents[1] / "app/assets"
SCRIPTS = ["flow-engine.js", "flow-model.js", "flow-canvas.js", "ui-forms.js", "ui-action-board.js"]
SOURCES = [*SCRIPTS, "ui-forms-worker.js", "assets/ts.worker-84318135.js"]


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path == "/":
            content = b'<meta charset="utf-8"><main></main>' + "".join(
                f'<script src="/{s}"></script>' for s in SCRIPTS).encode()
            kind = "text/html"
        elif self.path[1:] in SOURCES:
            content = (ASSETS / self.path[1:]).read_bytes()
            kind = "text/javascript"
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)


SETUP = r"""
async css=>{
 const root=document.querySelector('main').attachShadow({mode:'open'});
 const el=(parent,tag,text='',cls='')=>{
  const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e;
 };
 const style=el(root,'style',css);
 const parent=el(root,'section');parent.style.cssText='height:210px;width:100%';
 const current=window.st={doc:SBForms.template('shop'),edits:[],updates:0};
 const editor=el(root,'div');
 const popup=()=>editor,dismiss=()=>editor.replaceChildren();
 const btn=(p,label,fn)=>{const b=el(p,'button',label);b.onclick=fn;return b};
 const input=(p,value,fn,type,title)=>{
  const e=el(p,'input');e.type=type;e.value=value;e.title=title;e.checked=!!value;
  e.onchange=()=>fn(type==='number'?Number(e.value):type==='checkbox'?e.checked:e.value);return e;
 };
 const select=(p,title,options,value,fn)=>{
  const e=el(p,'select');e.title=title;
  for(const [k,v] of options)e.add(new Option(v,k));
  e.value=value;e.onchange=()=>fn(e.value);return e;
 };
 const source=SBForms.generate(st.doc).source;
 const resolved=await SBForms.parse(source,st.doc.path);
 if(resolved._import||SBForms.generate(resolved).source!==source)throw Error('Worker round trip');
 const unknown='globalThis.scriptRan = 1; // user script';
 const imported=await SBForms.parse(unknown,'BP/scripts/test.js');
 if(globalThis.scriptRan||SBForms.generate(imported).source!==unknown||!imported.readOnly)throw Error('Import safety');
 function mount(){
  current.view?.destroy();
  current.view=SBActionBoard.mount({parent,doc:current.doc,item:current.doc.items.find(i=>i.action==='buy'),
   select,input,popup,dismiss,change(fn){fn(current.doc);current.updates++;mount()},edit:k=>current.edits.push(k),
   notice:x=>{throw Error(x)},t:x=>x,el,btn});
 }
 mount();
}
"""


def check(browser, port, width):
    page = browser.new_page(viewport={"width": width, "height": 720})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(5000)
    page.goto(f"http://127.0.0.1:{port}/")
    page.evaluate(SETUP, (ASSETS / "flow-canvas.css").read_text(encoding="utf-8"))
    assert page.locator(".fc-node").count() == 6
    assert page.locator(".fc-add").count() == 0
    assert page.locator(".fc-socket:enabled").count() == 0
    assert page.locator(".fc-wires path").count() == 5
    page.wait_for_function("""()=>{
      const root=document.querySelector('main').shadowRoot;
      const frame=root.querySelector('.fc-board').getBoundingClientRect();
      return [...root.querySelectorAll('.fc-node')].every(node=>{
       const r=node.getBoundingClientRect();
       return r.width>0&&r.left>=frame.left&&r.right<=frame.right&&r.top>=frame.top&&r.bottom<=frame.bottom;
      });
    }""")
    for key, prop in [(1, "action"), (2, "price"), (4, "item"), (5, "message"), (6, "failure")]:
        page.locator(f'.fc-node[data-node="n{key}"] .fc-edit').press("Enter")
        assert page.evaluate("st.edits.at(-1)") == prop
    page.get_by_role("button", name="Condition", exact=True).click()
    page.locator('input[title="Condition failed"]').fill("No")
    page.get_by_role("button", name="Save", exact=True).click()
    assert page.locator(".fc-node").count() == 8
    assert page.locator(".fc-wires path").count() == 7
    assert page.evaluate("st.doc.items.find(i=>i.action==='buy').condition.failure") == "No"
    page.get_by_role("button", name="Form events", exact=True).click()
    page.locator('select[title="On open"]').select_option("message")
    page.locator('input[title="Message"]').fill("Entered")
    page.get_by_role("button", name="Save", exact=True).click()
    assert page.evaluate("SBForms.simulate(st.doc).messages[0]") == "Entered"
    assert page.evaluate("SBForms.generate(st.doc).source.includes('form.isShowing()')")
    page.evaluate("st.view.destroy()")
    assert not errors, errors
    page.close()


with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as driver:
            browser = driver.chromium.launch(headless=True, executable_path=os.getenv("CHROME"))
            for width in [390, 1280]:
                check(browser, server.server_port, width)
            print("Form worker round trips, event nodes, conditions and lifecycle passed", browser.version)
            browser.close()
    finally:
        server.shutdown()
        thread.join()

