"""Isolated workshop, project files, editable cards, touch and keyboard."""
from pathlib import Path
import sys, base64, io, json
from zipfile import ZipFile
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

def create_and_export(page, pc, out, locale):
    """Follow a beginner path. Do not inject any block, atlas or pack files."""
    page.set_default_timeout(45000)
    page.evaluate("""async () => {
        const api=await import('/assets/main-eeb31a7b.js')
        const app=await api.A.getApp()
        await app.projectManager.projectReady.fired
        await CreationFiles.quick(app,{name:'Luna Lab',namespace:'luna',author:'QA',scripts:false})
        window.luna={api,app}
        await openWorkshop('Crear')
    }""")
    workshop=page.locator('[data-script-workshop]')
    workshop.locator('.option').first.click()
    workshop.locator('.block-workbench section input').first.fill('Luna Prism')
    basic=workshop.locator('section > div').nth(1)
    basic.locator('.check input').first.check()
    workshop.locator('.art-templates button').first.click()
    workshop.locator('.art-palette button').nth(5).click()
    canvas=workshop.locator('.art-stage canvas')
    size=canvas.bounding_box()
    for x,y in ((7,6),(7,7),(8,7),(8,8),(7,8),(8,9)):
        canvas.click(position={'x':(x+.5)*size['width']/16,
                               'y':(y+.5)*size['height']/16})
    expected=canvas.evaluate("""el=>{
        const data=el.getContext('2d').getImageData(7,7,1,1).data
        if(String(data)!=='255,180,71,255')throw Error('Brush did not draw the expected pixel')
        return el.toDataURL().split(',')[1]
    }""")
    workshop.locator('.bottom button').first.click()
    workshop.locator('.block-scene').wait_for(state='detached')
    workshop.locator('.bottom button').first.click()
    workshop.locator('.signal').wait_for()
    page.evaluate("""()=>{luna.pending=luna.api.mobileCompile(luna.app.project,true)}""")
    review=page.locator('[data-block-review]')
    review.locator('dialog').wait_for()
    assert not review.locator('.warning').count(),review.locator('dialog').inner_text()
    review.locator('button').last.click()
    raw=base64.b64decode(page.evaluate("""async()=>btoa(Array.from(await luna.pending,b=>String.fromCharCode(b)).join(''))"""))
    with ZipFile(io.BytesIO(raw)) as package:
        assert package.testzip() is None
        def one(suffix):
            matches=[p for p in package.namelist() if p.endswith('/'+suffix)]
            assert len(matches)==1,(suffix,package.namelist())
            return package.read(matches[0])
        doc=json.loads(one('blocks/luna_prism.json'))
        block=doc['minecraft:block']
        assert block['description']['identifier']=='luna:luna_prism'
        assert block['components']['minecraft:geometry']
        material=block['components']['minecraft:material_instances']['*']
        atlas=json.loads(one('textures/terrain_texture.json'))['texture_data']
        image=one(atlas[material['texture']]['textures']+'.png')
        assert image==base64.b64decode(expected)
        assert block['components']['minecraft:display_name']=='Luna Prism'
    (out/('luna-'+('windows' if pc else 'android')+'.mcaddon')).write_bytes(raw)
    print(locale,'Workshop to Dash export verified',doc['format_version'],len(image),'matching PNG bytes')
    return doc,image

if __name__=='__main__':
    browser.exercise=exercise
    out=Path('build/qa17/captures')
    out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        android=browser.run(pw,Path(sys.argv[1] if len(sys.argv)>1 else 'app/assets'),False,out)
        pc=browser.run(pw,Path(sys.argv[2] if len(sys.argv)>2 else 'app/assets'),True,out)
        assert android==pc
        browser.exercise=create_and_export
        drawn=browser.run(pw,Path(sys.argv[1] if len(sys.argv)>1 else 'app/assets'),False,out)
        desktop=browser.run(pw,Path(sys.argv[2] if len(sys.argv)>2 else 'app/assets'),True,out)
        assert drawn==desktop
