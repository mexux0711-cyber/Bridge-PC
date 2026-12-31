"""Validate the actual project and pre-delivery UI with a disposable project."""
import base64, io, json, sys
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import browser

SETUP="""async()=>{
 const api=await import('/assets/main-eeb31a7b.js'),app=await api.A.getApp()
 await app.projectManager.projectReady.fired
 await CreationFiles.quick(app,{name:'Compiler test',namespace:'sample',author:'IMe',scripts:true})
 const pr=app.project,fs=pr.fileSystem,m=await fs.readJSON('BP/manifest.json')
 const path='BP/'+m.modules.find(x=>x.type==='script').entry
 await fs.writeFile(path,'const demo=1;')
 await pr.refresh()
 window.sample={pr,api,fs,path,write:text=>fs.writeFile(path,text),start(){
   this.finished=false
   this.result=api.mobileCompile(pr,true).then(b=>b?btoa(Array.from(b,x=>String.fromCharCode(x)).join('')):null,e=>'failed '+e.message).finally(()=>this.finished=true)
 }}
 return [path,m.dependencies]
}"""
def exercise(page,pc,out,locale):
    page.set_default_timeout(45000)
    path,deps=page.evaluate(SETUP)
    print(locale,path,deps,flush=True)
    modal=page.locator('[data-block-review] dialog')
    panel=page.locator('[data-quality-panel]')
    def change(text):
        print('Testing',text[:32],flush=True)
        page.evaluate('text=>sample.write(text)',text)
    def start():
        page.evaluate('()=>sample.start()')
        page.wait_for_function("()=>!!document.querySelector('[data-block-review]')||sample.finished")
        if not modal.count():
            result=page.evaluate("async()=>String(await sample.result).slice(0,80)")
            raise AssertionError('Missing review. Result '+result)
        modal.wait_for()
    def result():
        return page.evaluate("()=>Promise.race([sample.result,new Promise(r=>setTimeout(()=>r('timeout'),30000))])")
    def close():
        modal.locator('.tools button').first.click()
        assert result() is None
    change('const value = ;')
    page.evaluate('()=>QualityUI.open(sample.pr)')
    assert panel.locator('[data-code^="script.syntax"]').count()
    panel.locator('.close').first.click()
    start()
    assert modal.locator('details[data-code^="script.syntax"]').count()==1
    assert not modal.locator('[data-deliver]').count()
    page.screenshot(path=out/(locale+'-blocked.png'))
    close()
    assert page.evaluate('async()=>(await sample.api.mobileBackup(sample.pr)).length')>100
    page.evaluate('()=>LiveSyncUI.open()')
    live=page.locator('[data-live-panel]')
    live.locator('[data-action=quick]').first.click()
    live.locator('details[data-code^="script.syntax"]').wait_for()
    assert not live.locator('[data-action=send]').count()
    live.locator('header button.close').click()
    change('import {world} from "@minecraft/server"; world.afterEvents.nonexistentTest.subscribe(()=>{});')
    start()
    assert modal.locator('details[data-code^="script.event"]').count()==1, modal.inner_text()
    assert not modal.locator('[data-deliver]').count()
    close()
    change('export const okay = 7; function check(name) { return import(name) }')
    start()
    assert not modal.locator('details[data-code^="script.syntax"]').count()
    assert modal.locator('details[data-code^="script.dynamic"]').count()
    change('export const okay = 8;')
    modal.locator('[data-deliver]').click()
    value=result()
    assert value=='failed changed', str(value)[:80]
    page.evaluate('()=>sample.start()')
    page.wait_for_function("()=>sample.finished||!!document.querySelector('[data-block-review]')")
    assert not modal.count(),modal.inner_text()
    assert page.evaluate('SBBlockAssist.lastReview(sample.pr).findings.filter(x=>x.code.startsWith("script."))')==[]
    encoded=result()
    assert encoded.startswith('UEs'),encoded[:200]
    raw=base64.b64decode(encoded)
    with ZipFile(io.BytesIO(raw)) as z:
        assert z.testzip() is None
        js=next(k for k in z.namelist() if k.endswith(path[2:]))
        assert b'8' in z.read(js)
    print('PASS',locale,'project, export stop, backup, Live Sync, invalidation, repair and archive',flush=True)
    return True

if __name__=='__main__':
    browser.exercise=exercise
    folder=Path('build/qa21/compiler')
    folder.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        for i,src in enumerate(sys.argv[1:] or ['app/assets']):
            browser.run(pw,Path(src),bool(i),folder)
