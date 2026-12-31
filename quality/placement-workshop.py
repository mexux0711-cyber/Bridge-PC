"""Run from the Android checkout. The real editor is served from each supplied
package. Phone controls and file delivery are simulated in Chromium."""
import json, os, re, runpy, sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

qa=runpy.run_path('v3/entity-browser.py')
out=Path('build/qa201/workshop')
out.mkdir(parents=True,exist_ok=True)
HALF='minecraft:vertical_half'
TURN='minecraft:sixteen_way_rotation'
FILE='BP/blocks/both.json'
EXTERNAL='BP/blocks/examples/hand.json'
GEOMETRY='RP/models/blocks/sb_sbrot_both_slab.geo.json'
PROFILE='''async()=>{
 const {A}=await import('/assets/main-eeb31a7b.js')
 const app=await A.getApp();await app.projectManager.projectReady.fired
 await CreationFiles.quick(app,{name:'Placement workshop',namespace:'sbrot',author:'IMe',scripts:false})
 window.wiz=app.project

}'''
TEST="""async ()=>{
 const o=CreationFiles.records(wiz).find(x=>x.options.slug==='both').options;
 const result=[]
 for(let i=0;i<16;i++)for(const half of ['top','bottom']){
  const state=BlockPreview.state(o,{'minecraft:sixteen_way_rotation':String(i),'minecraft:vertical_half':half})
  const boxes=['collision','selection'].map(k=>BlockPreview.boxCorners(o.visual,k,state).map(p=>p[1]).sort((a,b)=>a-b))
  result.push([i,half,state,boxes])
 }
 return result
}"""
def click(box,en,es,pc):
    box.get_by_role('button',name=en if pc else es,exact=True).click()
def workshop(p):
    return qa['workshop'](p,'Crear')
def read(p,path):
    return p.evaluate('async path=>(await wiz.fileSystem.readFile(path)).text()',path)
def exported(p,pc):
    box=qa['workshop'](p,'Proyectos')
    if pc:
        with p.expect_download() as event:
            qa['transfer9'].tap(box,'Save .brproject backup')
        return event.value.path().read_bytes()
    return qa['export'](p,pc,'.brproject')
def fill(p,pc,label):
    p.evaluate(PROFILE)
    w=workshop(p)
    p.set_default_timeout(8000)
    w.locator('.option').first.click()
    section=w.locator('.block-workbench section')
    section.locator('input').first.fill('Both')
    control=lambda key:w.locator(f'[data-placement="{key}"]')
    control('orientation').select_option('16')
    control('yRotationOffset').select_option('90')
    control('slab').click()
    control('confirmSlab').click()
    expect(control('verticalHalf')).to_be_checked()
    expect(w.locator('[data-combinations]')).to_have_attribute('data-combinations','32')
    control('undo').click()
    expect(control('verticalHalf')).not_to_be_checked()
    control('slab').click()
    control('confirmSlab').click()
    section.locator('.block-tools').first.locator('button').nth(1).click()
    variants=section.locator('details').filter(has_text=re.compile('States · Variants|Estados · Variantes')).last
    if not variants.evaluate('d=>d.open'):variants.locator('summary').first.click()
    click(variants,'+ Variants','+ Variantes',pc)
    expect(variants.locator('[data-variant-state]')).to_have_value(HALF)
    expect(variants.locator('[data-variant-value]')).to_have_value('top')
    entry=variants.locator('.block-entry').last
    entry.locator('select').nth(2).select_option('')
    entry.locator('input[type=number]').fill('15')
    for key,value in [(TURN,'15'),(HALF,'top')]:
        pick=w.locator(f'[data-preview-state="{key}"]')
        pick.evaluate("n=>{for(let p=n.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true}")
        pick.select_option(value)
    control('verticalHalf').click()
    expect(control('verticalHalf')).to_be_checked()
    expect(variants.locator('[data-variant-state]')).to_have_value(HALF)
    section.locator('.block-tools').first.locator('button').first.click()
    control('orientation').scroll_into_view_if_needed()
    p.wait_for_timeout(220)
    qa['capture'](p,out,label+'-placement')
    if not pc:
        for x,y,name in [(808,390,'landscape'),(390,440,'keyboard-height'),(390,808,'portrait')]:
            p.set_viewport_size(dict(width=x,height=y))
            control('orientation').scroll_into_view_if_needed()
            expect(control('orientation')).to_be_in_viewport()
            assert w.locator('dialog').evaluate('d=>d.scrollWidth<=d.clientWidth+2')
            qa['capture'](p,out,label+'-'+name)
    w.locator('.bottom button').click()
    w.locator('.block-scene').wait_for(state='detached',timeout=4000)
    w.locator('.bottom button').click()
    w.locator('h3.signal').wait_for(timeout=5000)
    data=json.loads(read(p,FILE))['minecraft:block']
    assert data['description']['traits']=={
       'minecraft:placement_direction':{'enabled_states':[TURN],'y_rotation_offset':90},
       'minecraft:placement_position':{'enabled_states':[HALF]}}
    assert data['components']['minecraft:geometry']['n_way_visual_rotation']=={'y':TURN}
    assert json.loads(read(p,GEOMETRY))['minecraft:geometry'][0]['bones'][0]['cubes'][0]['size']==[16,8,16]
    assert len(data['permutations'])==2
    assert all(' == ' in q['condition'] and "'top'" in q['condition'] for q in data['permutations'])
    assert p.evaluate('CreationFiles.records(wiz)[0].options.visual.yRotationOffset')==90
    rows=p.evaluate(TEST)
    assert len(rows)==32 and len({row[2]['rotation'] for row in rows})==16
    for i,half,state,boxes in rows:
        assert state['light']==(15 if half=='top' else p.evaluate("CreationFiles.records(wiz)[0].options.light"))
        assert (state['rotation']-(180-i*22.5))%360==0
        assert all(y==([8]*4+[16]*4 if half=='top' else [0]*4+[8]*4) for y in boxes)
    print(label,'checked 32 rotations, lights and box ranges',flush=True)
    return exported(p,pc)
def load(p,pc,backup):
    box=p.locator(qa['WORKSHOP'])
    with p.expect_file_chooser() as chooser:
        qa['transfer9'].tap(box,'Open .brproject backup' if pc else 'Abrir copia .brproject')
    chooser.value.set_files({'name':'Placement workshop.brproject','mimeType':'application/octet-stream','buffer':backup})
    box.locator('[data-placement-files]').wait_for(timeout=60000)
    p.evaluate("""async()=>{window.wiz=(await import('/assets/main-eeb31a7b.js')).A.instance.project}""")
    box.locator('.rowTitle').filter(has_text='Both').first.click()
    expect(box.locator('[data-placement="orientation"]')).to_have_value('16')
    expect(box.locator('[data-placement="verticalHalf"]')).to_be_checked()
    expect(box.locator('[data-placement="yRotationOffset"]')).to_have_value('90')
    return exported(p,pc)
def external(p,pc,label):
    w=workshop(p)
    # External file with additional properties, comments, placement rules and a V2 component.
    original=p.evaluate("""async path=>{
      const fs=wiz.fileSystem,src=await fs.readJSON('BP/blocks/both.json'),b=src['minecraft:block']
      b.description.identifier='sbrot:hand'
      b.description.traits['minecraft:placement_position'].enabled_states.unshift('minecraft:block_face')
      b.description.states={'sbrot:color':['a','b']}
      b.components['sbrot:bell']={settings:[1,2,false]}
      b.components['minecraft:geometry'].bone_visibility={arm:true}
      b.permutations.push({condition:"q.block_state('sbrot:color') == 'b'",components:{'minecraft:light_dampening':5}})
      const text=JSON.stringify(src,null,2).replace('"sbrot:bell"', '/* hand */ "sbrot:bell"').replaceAll('\\n','\\r\\n')+'\\r\\n'
      await fs.getDirectoryHandle('BP/blocks/examples',{create:true})
      await fs.writeFile(path,text);return text
    }""",EXTERNAL)
    w.locator('[data-placement-files]').click()
    w.locator('[data-block-path="'+EXTERNAL+'"]').click()
    off=w.locator('[data-source-placement="offset"]')
    off.select_option('270')
    w.locator('[data-source-placement="verticalHalf"]').uncheck()
    w.locator('[data-source-review]').click()
    assert not w.locator('[data-source-save]').count()
    assert read(p,EXTERNAL)==original
    w.locator('[data-source-placement="verticalHalf"]').check()
    w.locator('[data-source-light]').first.fill('11')
    w.locator('[data-source-review]').click()
    w.locator('[data-source-save]').click(timeout=5000)
    expected=original.replace('"y_rotation_offset": 90','"y_rotation_offset": 270').replace('"minecraft:light_emission": 15','"minecraft:light_emission": 11')
    click(w,'Undo this save','Deshacer este guardado',pc)
    expect(off).to_have_value('90')
    assert read(p,EXTERNAL)==original
    off.select_option('270')
    w.locator('[data-source-light]').first.fill('11')
    w.locator('[data-source-review]').click()
    w.locator('[data-source-save]').click()
    off.wait_for(state='detached')
    assert read(p,EXTERNAL)==expected
    w.locator('main button.block').first.click()
    expect(off).to_have_value('270')
    print(label,'verified JSONC, custom fields, state dependency guard, undo and reopen',flush=True)
    return exported(p,pc)
def main():
    sources=list(map(Path,sys.argv[1:3]))
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ['CHROME'])
        for start in (False,True):
            backup=None
            for i,pc in enumerate([start,not start,start]):
                label=('windows' if pc else 'android')+'-'+str(i)
                with qa['session'](browser,sources[pc],pc,out,label) as p:
                    if i==0:
                        backup=fill(p,pc,label)
                        (out/(label+'.brproject')).write_bytes(backup)
                        addon=qa['export'](p,pc,'.mcaddon')
                        (out/(label+'.mcaddon')).write_bytes(addon)
                        compiled=qa['unpack'](addon)
                        for path in [FILE,GEOMETRY]:
                            doc=next(v for k,v in compiled.items() if k.endswith('/'+path.split('/',1)[1]))
                            assert json.loads(doc)==json.loads(qa['unpack'](backup)[path])
                        backup=external(p,pc,label)
                        verified=qa['unpack'](backup)
                    else:
                        backup=load(p,pc,backup)
                        now=qa['unpack'](backup)
                        for path in [FILE,GEOMETRY,EXTERNAL]:assert now[path]==verified[path],path
                    print('PASS',label,flush=True)
        browser.close()
if __name__=='__main__':main()
