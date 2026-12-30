"""Isolated workshop, project files, editable cards, touch and keyboard."""
from pathlib import Path
import sys
import browser
from playwright.sync_api import sync_playwright

SETUP="""async () => {
 const {A}=await import('/assets/main-eeb31a7b.js');
 const app=await A.getApp();
 await app.projectManager.projectReady.fired;
 await CreationFiles.quick(app,{name:'Slate Lab',namespace:'dr',author:'QA',scripts:true});
 const fs=window.testFS=app.project.fileSystem;
 for(const dir of ['RP/models/blocks','RP/textures/blocks','RP/block_culling']){
  if(!await fs.directoryExists(dir))await fs.mkdir(dir,{recursive:true});
 }
 const picture=MobileArt.png({art:'2255aaff'.repeat(128)+'ffaa22ff'.repeat(128)},'block');
 await fs.writeFile('RP/textures/blocks/slate.png',picture);
 await fs.writeFile('RP/textures/terrain_texture.json',JSON.stringify({texture_name:'atlas.terrain',texture_data:{dr_slate:{textures:'textures/blocks/slate'}}}));
 await fs.writeFile('RP/models/blocks/slab.geo.json',JSON.stringify({'minecraft:geometry':[{
  description:{identifier:'geometry.dr.slab',texture_width:16,texture_height:16},
  bones:[{name:'body',cubes:[{origin:[-8,0,-8],size:[16,8,16]}]}]
 }]}));
 await fs.writeFile('RP/block_culling/slab.json',JSON.stringify({'minecraft:block_culling_rules':{description:{identifier:'dr:slab'}}}));
 await openWorkshop('Crear');
}"""
def exercise(page,pc,out,locale):
    page.on('pageerror',lambda e:print('Runtime error',str(e)[:250],flush=True))
    page.evaluate("()=>{window.visualTestReady=false;("+SETUP+")().then(()=>window.visualTestReady=true).catch(e=>window.visualTestReady=String(e))}")
    page.wait_for_function('window.visualTestReady',timeout=60000)
    assert page.evaluate('window.visualTestReady') is True,page.evaluate('window.visualTestReady')
    page.set_default_timeout(6500)
    w=page.locator('[data-script-workshop]')
    def shot(name):
        page.wait_for_timeout(180)
        page.screenshot(path=out/(('pc-' if pc else 'phone-')+name+'.png'))
        assert w.locator('main').evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
    def action(selector):
        w.locator(selector).first.click()
    def review():
        action('.bottom button')
        page.wait_for_timeout(300)
        assert not w.locator('footer').inner_text(), w.locator('footer').inner_text()
        assert not w.locator('.block-scene').count()
        action('.bottom button')
        w.locator('.signal').wait_for()
    try:
        action('.option')
        canvas=w.locator('.block-scene')
        canvas.wait_for()
        w.locator('.block-workbench section input').first.fill('Blue slate')
        page.wait_for_function("""()=>!!document.querySelector('[data-script-workshop]').shadowRoot.querySelector('option[value="geometry.dr.slab"]')""")
        shot('base')
        rect=canvas.bounding_box()
        x,y=rect['x']+rect['width']/2,rect['y']+rect['height']/2
        if pc:
            canvas.focus()
            page.keyboard.press('ArrowLeft')
            page.mouse.move(x,y)
            page.mouse.wheel(0,-180)
            page.keyboard.press('Home')
            page.mouse.click(x,y)
        else:
            page.touchscreen.tap(x,y)
        assert w.locator('aside select').first.input_value()!='*'
        w.locator('aside select').first.select_option('south')
        w.locator('aside select').nth(1).select_option('dr_slate')
        action('aside .block-tools button:nth-child(3)')
        basic=w.locator('section > div').nth(1)
        basic.locator('select').nth(1).select_option('wood')
        basic.locator('select').nth(3).select_option('geometry.dr.slab')
        basic.locator('select').nth(4).select_option('blend')
        basic.locator('.check input').first.check()
        action('.art-tools button:nth-child(3)')
        art=w.locator('.art-stage canvas')
        art.click(position={'x':20,'y':20})
        w.locator('section .block-tools button').nth(1).click()
        ao=w.locator('section details[open] input[type=number]').first
        ao.fill('0.5')
        # Returning to the base image must keep per-face shading controls.
        w.locator('aside select').nth(1).select_option('')
        assert ao.input_value()=='0.5'
        w.locator('aside select').nth(1).select_option('dr_slate')
        canvas.scroll_into_view_if_needed()
        shot('custom')
        if not pc:
            for width,height in [(320,668),(844,390),(390,808)]:
                page.set_viewport_size({'width':width,'height':height})
                shot(f'layout-{width}')
        review()
        doc=page.evaluate("testFS.readJSON('BP/blocks/blue_slate.json')")
        c=doc['minecraft:block']['components']
        assert doc['format_version']=='1.26.70'
        assert c['minecraft:geometry']=='geometry.dr.slab'
        assert c['minecraft:destructible_by_mining']['base_time_to_destroy']==30
        m=c['minecraft:material_instances']
        assert m['*']['texture'].startswith('bm_b_') and m['*']['render_method']=='blend'
        assert any(v.get('ambient_occlusion')==.5 and v['texture']=='dr_slate' for v in m.values())
        assert page.evaluate("testFS.readJSON('RP/blocks.json')")['dr:blue_slate']['sound']=='wood'
        action('.crumb')
        action('.rowTitle')
        basic.locator('select').nth(1).select_option('stone')
        review()
        assert page.evaluate("testFS.readJSON('RP/blocks.json')")['dr:blue_slate']['sound']=='stone'
        print(locale,'verified',doc['format_version'],len(m),'materials, drawn alpha, preview, edit and sound',flush=True)
        return doc
    except Exception:
        print(w.locator('dialog').inner_text()[:1500],flush=True)
        page.screenshot(path=out/'error-block.png')
        raise

if __name__=='__main__':
    browser.exercise=exercise
    out=Path('build/qa17/captures')
    out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        android=browser.run(pw,Path(sys.argv[1] if len(sys.argv)>1 else 'app/assets'),False,out)
        pc=browser.run(pw,Path(sys.argv[2] if len(sys.argv)>2 else 'app/assets'),True,out)
        assert android==pc
