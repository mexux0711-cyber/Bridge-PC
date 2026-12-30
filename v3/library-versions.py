"""Verify library organization, revision restore, opt-in sharing, validation and a landscape touch preview."""
import runpy,os,sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
api=runpy.run_path('v3/entity-browser.py')
out=Path('build/qa19/versions')
out.mkdir(exist_ok=True,parents=True)
source=Path('examples/Brisa.brproject').read_bytes()
act=api['action']

def stored(page):
 return page.evaluate("""async () => {
  const store=await import('/library-store.js');
  const [row]=await store.list();
  const {origin,author,license,version}=JSON.parse(await (await store.load(row)).text()).manifest;
  return {origin,author,license,version};
 }""")

def hold_tag_ack(page):
 # Delay just the completion notification. IndexedDB still performs a real write.
 page.evaluate("""() => {
  const proto=IDBDatabase.prototype,original=proto.transaction;
  proto.transaction=function(names,mode,...args) {
   const tx=original.call(this,names,mode,...args);
   if(this.name==='superior.resources.1' && mode==='readwrite' && String(names)==='prefs'){
    proto.transaction=original;
    Object.defineProperty(tx,'oncomplete',{set(fn){
     tx.addEventListener('complete',event=>{window.releaseTagAck=()=>fn.call(tx,event)});
    }});
   }
   return tx;
  };
 }""")
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ['CHROME'])
 for pc in [False,True]:
  stage='desktop' if pc else 'touch'
  with api['session'](browser,Path(sys.argv[int(pc)+1]),pc,out,stage) as p:
   p.set_default_timeout(30000)
   studio=api['start'](p,pc,source)
   p.keyboard.press('Escape')
   if not pc:p.set_viewport_size({'width':810,'height':390})
   workshop=api['workshop'](p,'Crear')
   workshop.locator('.option[aria-label="Library"], .option[aria-label="Biblioteca"]').click()
   lib=p.locator('[data-sb-library]')
   row=lib.locator('[data-path="BP/entities/brisa.json"]')
   row.click()
   lib.locator('details').filter(has=lib.page.locator('input[name=tags]')).locator('summary').first.click()
   lib.locator('input[name=tags]').fill('Creatures, Brisa 15')
   lib.locator('details').filter(has=p.locator('input[name=tags]')).get_by_role('checkbox').check()
   hold_tag_ack(p)
   lib.locator('details').filter(has=p.locator('input[name=tags]')).get_by_role('button').first.click()
   p.wait_for_function('!!window.releaseTagAck')
   assert not lib.locator('input[name=author]').evaluate("el=>!!el.closest('[inert]')"),'Saving tags blocked the credits form'
   lib.locator('input[name=author]').fill('IMe')
   lib.locator('input[name=license]').fill('GPL-3.0')
   before={k:lib.locator(f'input[name={k}]').input_value() for k in ['author','license','version']}
   before['origin']=p.evaluate("""async () => {
    const {A}=await import('/assets/main-eeb31a7b.js'),pr=(await A.getApp()).project;
    return pr.displayName||pr.name||'';
   }""")
   print(stage,'before first save',before,flush=True)
   assert before['author']=='IMe' and before['license']=='GPL-3.0' and before['version']=='1.0.0'
   act(lib,'save')
   p.evaluate('window.releaseTagAck()')
   lib.locator('input[name=search]').fill('Creatures')
   expect(lib.locator('.entry')).to_have_count(1)
   expect(lib.locator('.entry')).to_contain_text('★')
   assert stored(p)==before
   act(lib,'project')
   row.click()
   expect(lib.locator('[name=version]')).to_have_value('1.0.1')
   lib.locator('input[name=description]').fill('my second version')
   act(lib,'save')
   lib.locator('.entry').first.click()
   lib.locator('details').filter(has=p.locator('[data-action=restore-version]')).locator('summary').first.click()
   act(lib,'restore-version')
   expect(lib.locator('.entry')).to_contain_text('1.0.0')
   restored=stored(p)
   print(stage,'after restore',restored,flush=True)
   assert restored==before
   print(stage,'tags, favorite, 2 saves, restoring 1.0.0 OK',flush=True)
   lib.locator('.entry').click()
   act(lib,'share')
   check=lib.locator('main input[type=checkbox]')
   expect(lib.locator('[data-action=download]')).to_be_disabled()
   check.check()
   p.evaluate('()=>{ window.AndroidSaveDownload=async b=>{window.saved=await b.text();return true} }')
   act(lib,'download')
   p.wait_for_function('!!window.saved')
   payload=json.loads(p.evaluate('window.saved'))
   assert payload['manifest']['origin']=='' and payload['manifest']['author']=='IMe' and payload['manifest']['license']=='GPL-3.0'
   assert len(payload['files'])>=8
   print(stage,'share opt-in, author, license, origin exclusion, package and resource files OK',flush=True)
   act(lib,'back')
   act(lib,'back')
   file=lib.locator('input[type=file]')
   payload['files'][0]['data']='//'
   file.set_input_files({'name':'bad.brresource.json','mimeType':'application/json','buffer':json.dumps(payload).encode()})
   expect(lib.locator('footer.warning')).to_be_visible()
   expect(lib.locator('.entry')).to_have_count(1)
   print(stage,'corrupt import refused and earlier head intact',flush=True)
   act(lib,'community')
   lib.locator('.entry').first.click()
   act(lib,'preview')
   lib.locator('canvas.sev-canvas').wait_for()
   lib.locator('.viewer').scroll_into_view_if_needed()
   if not pc:
    point=lib.locator('canvas.sev-canvas').bounding_box()
    session=p.context.new_cdp_session(p)
    x,y=point['x']+point['width']/2,point['y']+point['height']/2
    assert 55<y<390,(point,x,y)
    for phase,positions in [('touchStart',[-22,22]),('touchMove',[-43,43]),('touchEnd',[])]:
     session.send('Input.dispatchTouchEvent',{'type':phase,'touchPoints':[{'x':x+dx,'y':y,'id':i} for i,dx in enumerate(positions)]})
   api['capture'](p,out,stage+'-preview')
   lib.locator('#close').click()
   if not pc:p.set_viewport_size({'width':390,'height':810})
   print(stage,'library closed with viewer',flush=True)
   assert p.evaluate('!window.SBLibrary.busy() && !document.querySelector("[data-sb-library]")')
 browser.close()
