"""Check reuse, conflicts and shared model preservation in the packaged editor.
Run with Python assertions enabled, CHROME and the signed APK + portable ZIP.
"""
import json, os, runpy, sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

u=runpy.run_path('quality/placement-workshop.py')
out=Path('build/qa202/slab-reuse')
geo=u['GEOMETRY']
second=geo.replace('.geo.json','_2.geo.json')
sibling='BP/blocks/shared.json'
read=u['read']


def cycle(p,pc,label):
    p.evaluate(u['PROFILE'])
    p.set_default_timeout(20000)
    w=u['workshop'](p)
    w.locator('.option').first.click()
    section=w.locator('.block-workbench section')
    section.locator('input').first.fill('Both')
    def control(key):
        return w.locator(f'[data-placement="{key}"]')
    control('orientation').select_option('16')
    review=w.locator('.bottom button')

    def commit():
        review.click()
        w.locator('.block-scene').wait_for(state='detached')
        review.click()
        w.locator('h3.signal').wait_for()

    def reopen(hold=False):
        w.locator('.crumb').first.click()
        # Delay only the first inventory walk. The save plan must verify the
        # destination itself even if the optional picker inventory isn't ready.
        p.evaluate("""hold=>{
          const fs=wiz.fileSystem,old=fs.readdir
          window.started=false; window.scanned=false
          const pause=new Promise(done=>window.resumeScan=done)
          fs.readdir=async function(path,...args){
            if(!path.endsWith('models/blocks'))return old.call(this,path,...args)
            fs.readdir=old;window.started=true
            if(hold)await pause
            const result=await old.call(this,path,...args)
            window.scanned=true
            return result
          }
        }""",hold)
        w.locator('.rowTitle').filter(has_text='Both').first.click()
        expect(control('orientation')).to_have_value('16')
        p.wait_for_function('window.started')
        if not hold:
            p.wait_for_function('window.scanned')
            expect(w.locator('option[value="geometry.sb.sbrot.both.slab"]').first).to_be_attached()
        control('slab').scroll_into_view_if_needed()

    def slab():
        control('slab').click()
        control('confirmSlab').click()

    def write(path,text):
        p.evaluate('([path,text])=>wiz.fileSystem.writeFile(path,text)',[path,text])

    slab()
    commit()
    original=read(p,geo)
    shared=read(p,u['FILE']).replace('sbrot:both','sbrot:shared')
    write(sibling,shared)
    for hold in (False,True,False):
        reopen()
        control('slab').click()
        commit()
        assert read(p,geo)==original
        reopen(hold)
        slab()
        commit()
        if hold:
            assert not p.evaluate('window.scanned')
            p.evaluate('window.resumeScan()')
        assert read(p,geo)==original and read(p,sibling)==shared
        assert len(p.evaluate("wiz.fileSystem.readdir('RP/models/blocks')"))==1
        print(label,'saved, restored and reused; inventory held:',hold,flush=True)
    reopen()
    control('slab').click()
    commit()
    before=read(p,u['FILE'])
    edited=original.replace('"texture_width": 16','"texture_width": 32')
    assert edited!=original
    write(geo,edited)
    reopen()
    slab()
    review.click()
    copy=control('copySlab')
    expect(copy).to_be_visible()
    prompt=copy.locator('xpath=../..')
    expect(prompt).to_contain_text(geo)
    for width,height,suffix in ([] if pc else [(808,390,'landscape'),(390,440,'keyboard'),(390,808,'portrait')]):
        p.set_viewport_size(dict(width=width,height=height))
        copy.scroll_into_view_if_needed()
        expect(copy).to_be_in_viewport()
        assert w.locator('dialog').evaluate('d=>d.scrollWidth<=d.clientWidth+2')
        p.screenshot(path=out/(label+'-'+suffix+'.png'))
    if pc:
        copy.scroll_into_view_if_needed()
        p.screenshot(path=out/(label+'-conflict.png'))
    prompt.locator('button').first.click()
    expect(copy).to_have_count(0)
    assert read(p,u['FILE'])==before and read(p,geo)==edited
    review.click()
    copy.click()
    commit()
    assert read(p,geo)==edited and read(p,sibling)==shared
    created=json.loads(read(p,second))['minecraft:geometry'][0]['description']['identifier']
    assert created=='geometry.sb.sbrot.both.slab_2'
    assert json.loads(read(p,u['FILE']))['minecraft:block']['components']['minecraft:geometry']['identifier']==created
    assert len(p.evaluate("wiz.fileSystem.readdir('RP/models/blocks')"))==2
    reopen()
    control('slab').click()
    commit()
    reopen()
    slab()
    commit()
    assert len(p.evaluate("wiz.fileSystem.readdir('RP/models/blocks')"))==2
    assert read(p,geo)==edited and read(p,sibling)==shared
    files=u['qa']['unpack'](u['exported'](p,pc))
    for key in (geo,second,sibling,u['FILE']):
        assert files[key]==read(p,key).encode()
    print('PASS',label,'cancelled conflict, independent copy, reopen, reuse and backup of both models',flush=True)


if __name__=='__main__':
    if not __debug__ or len(sys.argv)!=3:
        raise SystemExit('Run python slab_reuse.py candidate.apk portable.zip with assertions enabled.')
    out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ['CHROME'])
        for pc,label in [(False,'Android'),(True,'Windows')]:
            with u['qa']['session'](browser,Path(sys.argv[1+int(pc)]),pc,out,label) as page:
                cycle(page,pc,label)
        browser.close()
