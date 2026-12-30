"""Exercise the visual component guide with the packaged workshop in two offline profiles.
python quality/custom-guide-browser.py mobile.apk pc.zip
"""
import json
from pathlib import Path
import sys
import browser

START = """async () => {
 const {A}=await import('/assets/main-eeb31a7b.js')
 const app=await A.getApp()
 await app.projectManager.projectReady.fired
 await CreationFiles.quick(app,{name:'Block Guide',namespace:'dr',author:'QA',scripts:false})
 window.guideProject=app.project
 window.guideFS=app.project.fileSystem
 await openWorkshop('Crear')
}"""
BLOCK='BP/blocks/bell.json'
ID='dr:music_producer'

def exercise(page,pc,out,locale):
    page.set_default_timeout(35000)
    page.evaluate(START)
    w=page.locator('[data-script-workshop]')
    panel=page.locator('[data-custom-guide]')
    section=w.locator('.block-workbench section')
    fields=section.locator('[data-block-components]')
    def shot(name):
        page.screenshot(path=out/f'{"windows" if pc else "android"}-{name}.png')
    def text(path):
        return page.evaluate('async p=>(await guideFS.readFile(p)).text()',path)
    def scriptTab():
        section.locator('.block-tools').first.locator('button').nth(1).click()
        fields.locator('summary').first.click()
    def preview():
        panel.locator('[data-preview-registration]').click()
        panel.locator('section button.primary').wait_for()
    def commit():
        panel.locator('section button.primary').click()
        panel.locator('.signal').wait_for()
        panel.locator('header button').click()
    def finish():
        w.locator('.bottom button').click()
        w.locator('.block-scene').wait_for(state='detached')
        w.locator('.bottom button').click()
        w.locator('.signal').wait_for()
    try:
        original=text('BP/manifest.json')
        w.locator('.option').first.click()
        section.locator('input').first.fill('Bell')
        scriptTab()
        fields.locator('[data-custom-ids]').fill(ID)
        fields.locator('[data-custom-status=no_module] button').click()
        panel.locator('select').select_option('onPlayerInteract')
        panel.locator('input').fill('Click!')
        preview()
        assert 'onPlayerInteract()' in panel.locator('section').inner_text()
        panel.locator('header button').click()
        assert text('BP/manifest.json')==original
        fields.locator('[data-custom-status=no_module] button').click()
        panel.locator('input').fill('Hello, bell!')
        preview()
        shot('preview')
        commit()
        fields.locator('[data-custom-status=ok]').wait_for()
        generated=text('BP/scripts/superior_blocks/2-dr_music_producer.js')
        assert 'onPlace()' in generated and 'world.sendMessage("Hello, bell!")' in generated
        assert text('BP/scripts/main.js').count('dr_music_producer')==1
        fields.locator('[data-custom-ids]').fill('')
        fields.locator('[type=search]').fill('music')
        fields.locator('[data-registration]').click()
        fields.locator('[data-custom-status=ok]').wait_for()
        shot('linked')
        finish()
        doc=json.loads(text(BLOCK))
        assert doc['minecraft:block']['components'][ID]=={}
        # Simulate an author adding nested parameters in the code editor.
        awaitable="""async ([p,id])=>{
         const text=await (await guideFS.readFile(p)).text()
         const edited=text.replace('"'+id+'": {}','"'+id+'": {/* params */"nested":[false,0.25]}')
         await guideFS.writeFile(p,edited)
         await guideProject.updateFile(guideProject.absolutePath(p))
         return edited
        }"""
        edited=page.evaluate(awaitable,[BLOCK,ID])
        assert '/* params */' in edited
        w.locator('.crumb').click()
        w.locator('.rowTitle').first.click()
        scriptTab()
        fields.locator('[data-custom-status=ok]').wait_for()
        section.locator('.block-tools').first.locator('button').first.click()
        section.locator('input[type=number]:visible').first.fill('4')
        finish()
        assert text(BLOCK)==edited.replace('"minecraft:light_emission": 7','"minecraft:light_emission": 4')
        w.locator('.crumb').click()
        w.locator('.rowTitle').first.click()
        scriptTab()
        fields.locator('[data-custom-status=ok] button').click()
        panel.locator('main > details > summary').last.click()
        panel.locator('details button.primary').click()
        fields.locator('[data-custom-status=no_module]').wait_for()
        assert text('BP/manifest.json')==original
        assert not page.evaluate("guideFS.fileExists('BP/scripts/main.js')")
        print(locale,'PASS preview, cancel, confirmed setup, status, search, save, edit JSONC, reopen, visual edit, undo',flush=True)
        return generated
    except Exception:
        shot('error')
        for el in (w,panel):
            if el.count():
                print(el.locator('dialog').inner_text()[-1500:],flush=True)
        raise

if __name__=='__main__':
    browser.exercise=exercise
    folder=Path('build/qa191/guide')
    folder.mkdir(parents=True,exist_ok=True)
    with browser.sync_playwright() as pw:
        a=browser.run(pw,Path(sys.argv[1] if len(sys.argv)>1 else 'app/assets'),False,folder)
        b=browser.run(pw,Path(sys.argv[2] if len(sys.argv)>2 else 'app/assets'),True,folder)
        assert a==b
