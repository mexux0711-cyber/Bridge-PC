"""Run the Library→Designer journey against packaged assets. No Minecraft or native shell required."""
from pathlib import Path
import argparse, json, math, os, runpy
from playwright.sync_api import expect, sync_playwright

api=runpy.run_path('v3/entity-browser.py')
action,panel,field=api['action'],api['panel'],api['field']
workshop,unpack,export=api['workshop'],api['unpack'],api['export']
source=Path('examples/Brisa.brproject').read_bytes()


def fitted(studio):
    expect(field(studio,'width')).to_have_value('1.9375')
    expect(field(studio,'height')).to_have_value('1.3125')
    assert math.isclose(float(field(studio,'scale').input_value()),15/1.3125)


def library(p):
    w=workshop(p,'Crear')
    w.locator('.option[aria-label="Library"], .option[aria-label="Biblioteca"]').click()
    box=p.locator('[data-sb-library]')
    box.locator('dialog[open]').wait_for()
    return box


def make_copy(p,pc,out,label):
    api['start'](p,pc,source)
    p.keyboard.press('Escape')
    lib=library(p)
    lib.locator('[data-path="BP/entities/brisa.json"]').click()
    action(lib,'save')
    lib.locator('.entry').first.wait_for()
    api['capture'](p,out,label+'-catalog')
    if pc:
        with p.expect_download() as result:
            action(lib,'backup')
        backup=result.value.path().read_bytes()
    else:
        p.evaluate('() => { window.AndroidSaveDownload = async b => { window.backupBytes = Array.from(new Uint8Array(await b.arrayBuffer())); return true } }')
        action(lib,'backup')
        p.wait_for_function('!!window.backupBytes')
        backup=bytes(p.evaluate('window.backupBytes'))
        p.evaluate('delete window.AndroidSaveDownload')
    assert backup.startswith(b'superior-library-backup/1\n')
    lib.locator('#close').click()
    workshop(p,'Proyectos')
    before,after=unpack(source),unpack(export(p,pc,'.brproject'))
    for path,data in before.items():
        if path.startswith(('BP/','RP/','entity-designer/')):
            assert after[path]==data,path
    return backup


def copy_to(p,pc,out,label,backup):
    box=p.locator(api['WORKSHOP'])
    tap=api['transfer9'].tap
    tap(box,'Quick start' if pc else 'Inicio rápido')
    box.get_by_label('Project name' if pc else 'Nombre del proyecto',exact=True).fill('Islands')
    box.locator('main details summary').click()
    box.get_by_label('Allow events with Script API' if pc else 'Permitir eventos con Script API').uncheck()
    tap(box,'Create project' if pc else 'Crear proyecto')
    box.locator('.option').first.wait_for()
    lib=library(p)
    action(lib,'community')
    lib.locator('.entry').filter(has_text='Brisa').click()
    action(lib,'preview')
    lib.locator('canvas.sev-canvas').wait_for()
    api['capture'](p,out,label+'-preview')
    action(lib,'back')
    action(lib,'local')
    lib.locator('input[type=file]').set_input_files({'name':'library.brlibrary','buffer':backup,'mimeType':'application/octet-stream'})
    action(lib,'restore')
    for attempt in range(2):
        lib.locator('.entry').first.click()
        action(lib,'use')
        expect(lib.locator('[name=namespace]')).to_have_value('islands')
        action(lib,'plan')
        expect(lib.locator('main h3')).to_have_text('islands:brisa'+('_2' if attempt else ''))
        api['capture'](p,out,label+'-plan'+str(attempt))
        if lib.locator('main input[type=checkbox]').count():
            lib.locator('main input[type=checkbox]').check()
        action(lib,'apply')
        lib.locator('[data-action=done]').wait_for()
        if not attempt:
            action(lib,'back')
        else:
            action(lib,'undo')
            action(lib,'confirm-undo')
    lib.locator('.entry').first.wait_for()
    lib.locator('#close').click()
    box.locator('.option').filter(has_text='Entity Designer').click()
    studio=p.locator(api['STUDIO'])
    studio.locator('[data-actor="islands:brisa"]').click()
    panel(studio,'movement')
    expect(field(studio,'temptItem')).to_have_value('minecraft:apple')
    panel(studio,'measure')
    field(studio,'targetHeight').fill('15')
    action(studio,'apply-height')
    expect(studio.locator('[data-measure=size]')).to_contain_text(' × 15 × ')
    studio.locator('details:has([data-field=opening]) > summary').click()
    field(studio,'opening').select_option('door')
    for key,value in [('openingX','32'),('openingZ','32'),('openingY','12')]:
        field(studio,key).fill(value)
    expect(studio.locator('[data-measure=clearance]')).to_contain_text('Y -3')
    field(studio,'openingY').fill('18')
    expect(studio.locator('[data-measure=clearance]')).to_contain_text('Y +3')
    api['capture'](p,out,label+'-clearance')
    action(studio,'review-hitbox')
    action(studio,'fit')
    fitted(studio)
    action(studio,'measure')
    studio.locator('details:has([data-field=opening]) > summary').click()
    field(studio,'opening').select_option('door')
    for key in ('openingX','openingZ'):
        field(studio,key).fill('32')
    for height,margin in [('12','-3'),('18','+3')]:
        field(studio,'openingY').fill(height)
        # The scaled collision and the visual model must agree independently.
        room=studio.locator('[data-measure=clearance]').text_content()
        assert room.count('Y '+margin+' ')==2,room
    api['capture'](p,out,label+'-fitted')
    api['save'](p,studio,out,label)
    workshop(p,'Proyectos')
    backup=export(p,pc,'.brproject')
    addon=export(p,pc,'.mcaddon')
    check(backup,addon)
    (out/(label+'.brproject')).write_bytes(backup)
    (out/(label+'.mcaddon')).write_bytes(addon)
    return backup


def check(backup,addon):
    raw=unpack(backup)
    archive=unpack(addon)
    compiled={k.split(' ',1)[-1]:data for k,data in archive.items()}
    for files in (raw,compiled):
        behavior=json.loads(files[api['BP']])['minecraft:entity']
        assert behavior['description']['identifier']=='islands:brisa'
        box=behavior['components']['minecraft:collision_box']
        scale=behavior['components']['minecraft:scale']['value']
        assert box==dict(width=1.9375,height=1.3125)
        # Full X, Y and Z extents (twice Entity.getAABB().extent in Bedrock 26.71).
        actual=[box[axis]*scale for axis in ('width','height','width')]
        assert all(math.isclose(a,b) for a,b in zip(actual,[22.142857142857142,15,22.142857142857142])),actual
        assert behavior['components']['minecraft:behavior.tempt']['items']==['minecraft:apple']
        client=json.loads(files[api['RP']])['minecraft:client_entity']['description']
        assert client['identifier']=='islands:brisa' and client['spawn_egg']
        assert len(client['animations'])>=2
        png='RP/'+client['textures']['default']+'.png'
        assert files[png] in unpack(source).values()
        assert b'islands:brisa' in files['RP/texts/en_US.lang']
        for key in ('ANIM','GEO','RENDER','MOTION'):
            assert files[api[key]]
        assert not any('brisa_2' in k for k in files)
    assert any(k.startswith('entity-designer/actor-') for k in raw)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('apk',type=Path)
    cli.add_argument('zip',type=Path)
    cli.add_argument('--out',type=Path,default=Path('build/qa182/library'))
    args=cli.parse_args()
    args.out.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ['CHROME'])
        for start in (False,True):
            for i,pc in enumerate((start,not start,start)):
                label=('pc' if pc else 'android')+'-'+str(i)
                print(label,flush=True)
                with api['session'](browser,(args.apk,args.zip)[pc],pc,args.out,label) as page:
                    page.set_default_timeout(24000)
                    if i==0:
                        backup=make_copy(page,pc,args.out,label)
                    elif i==1:
                        backup=copy_to(page,pc,args.out,label,backup)
                    else:
                        studio=api['start'](page,pc,backup)
                        studio.locator('[data-actor="islands:brisa"]').click()
                        panel(studio,'hitbox')
                        fitted(studio)
                        page.keyboard.press('Escape')
                        studio.wait_for(state='detached')
                        workshop(page,'Proyectos')
                        check(export(page,pc,'.brproject'),export(page,pc,'.mcaddon'))
        browser.close()
    print('Both offline library journeys passed with fresh profiles.')
