"""Build Vigía exclusively with the shipping editor and inspect its exports."""
import argparse,json,os,runpy,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

api=runpy.run_path('v3/entity-browser.py')
action,workshop,export=api['action'],api['workshop'],api['export']
def create(p,pc,out,mode):
    label=('pc-' if pc else 'android-')+mode
    box=p.locator(api['WORKSHOP'])
    tap=api['transfer9'].tap
    tap(box,'Quick start' if pc else 'Inicio rápido')
    box.get_by_label('Project name' if pc else 'Nombre del proyecto',exact=True).fill('Vigia')
    box.locator('main details summary').click()
    box.get_by_label('Allow events with Script API' if pc else 'Permitir eventos con Script API').uncheck()
    tap(box,'Create project' if pc else 'Crear proyecto')
    box.locator('.option').filter(has_text='Entity Designer').click(timeout=60000)
    studio=p.locator(api['STUDIO'])
    preset='advanced' if mode=='script' else 'guardian'
    t=studio.locator('[data-ai-preset="'+preset+'"]')
    t.wait_for()
    assert not p.evaluate("performance.getEntriesByType('resource').some(e=>e.name.endsWith('/entity-ai-ui.js'))")
    begin=time.perf_counter()
    t.click()
    studio.locator('[data-ai-view="guided"]').wait_for(timeout=12000)
    expect(studio.locator('[data-ai-mode="'+mode+'"]')).to_have_attribute('aria-pressed','true')
    print(label,'first open ms',round((time.perf_counter()-begin)*1000),flush=True)
    p.wait_for_timeout(300)
    api['capture'](p,out,label+'-guided')
    def view(k):studio.locator('[data-ai-view="'+k+'"]').click()
    def op(k):studio.locator('[data-ai-action="'+k+'"]').click()
    view('nodes')
    p.wait_for_timeout(250)
    api['capture'](p,out,label+'-nodes')
    view('test')
    op('step')
    expect(studio.locator('[data-ai-current]')).to_have_attribute('data-ai-current','watch')
    studio.locator('[data-ai-field="visible"]').check()
    op('step')
    if mode=='script':
        expect(studio.locator('[data-ai-current]')).to_have_attribute('data-ai-current','alert')
        expect(studio.locator('[data-ai-signals]')).to_have_attribute('data-ai-signals','1')
        op('step')
    expect(studio.locator('[data-ai-current]')).to_have_attribute('data-ai-current','chase')
    api['capture'](p,out,label+'-test')
    action(studio,'review')
    apply=studio.locator('[data-action="apply"]')
    apply.wait_for(timeout=5500)
    consent=studio.locator('[data-action="script-consent"]')
    if mode=='script':
        expect(apply).to_be_disabled()
        action(studio,'return')
        expect(studio.locator('[data-ai-current]')).to_have_attribute('data-ai-current','chase')
        action(studio,'review')
        expect(apply).to_be_disabled()
        consent.check()
    else:expect(consent).to_have_count(0)
    api['capture'](p,out,label+'-review')
    apply.click()
    studio.locator('[data-action=done]').wait_for(timeout=12000)
    action(studio,'done')
    studio.wait_for(state='detached')
    workshop(p,'Proyectos')
    backup=export(p,pc,'.brproject')
    (out/(label+'.brproject')).write_bytes(backup)
    addon=export(p,pc,'.mcaddon')
    (out/(label+'.mcaddon')).write_bytes(addon)
    project=api['unpack'](backup)
    record=next(json.loads(b) for n,b in project.items() if n.startswith('entity-designer/actor2-'))
    assert record['id']=='vigia:vigia' and record['ai']['mode']==mode
    archive=api['unpack'](addon)
    assert not any('entity-designer' in p or b'superior-entity/2' in b for p,b in archive.items())
    actor=next(json.loads(b)['minecraft:entity'] for n,b in archive.items() if n.endswith('/entities/vigia.json'))
    js=[k for k in archive if k.endswith('.js')]
    if mode=='script':
        assert any('/scripts/superior_ai/' in k for k in js),js
        assert any(b'@minecraft/server' in b for k,b in archive.items() if k.endswith('manifest.json'))
    else:
        assert not js
        assert actor['components']['minecraft:home']['restriction_radius']==2
    print('PASS',label,record['id'],len(archive),'compiled entries',len(backup),'project bytes',flush=True)
    return backup

def reopen(p,pc,backup,mode):
    studio=api['start'](p,pc,backup)
    studio.locator('[data-actor="vigia:vigia"]').click()
    expect(api['field'](studio,'name')).to_have_value('Vigía')
    api['panel'](studio,'ai')
    expect(studio.locator('[data-ai-mode="'+mode+'"]')).to_have_attribute('aria-pressed','true')
    print('PASS cross-platform reopen',pc,mode,flush=True)

if __name__=='__main__':
    opt=argparse.ArgumentParser()
    opt.add_argument('mobile',type=Path)
    opt.add_argument('pc',type=Path)
    opt.add_argument('--out',type=Path,default=Path('build/qa19/walk'))
    opt.add_argument('--only',choices=['native','script'])
    opt.add_argument('--desktop',action='store_true')
    args=opt.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ['CHROME'])
        for mode in ([args.only] if args.only else ['script','native']):
            for pc in ([True] if args.desktop else [True,False]):
                label=('pc-' if pc else 'android-')+mode
                with api['session'](browser,args.pc if pc else args.mobile,pc,args.out,label) as p:
                    data=create(p,pc,args.out,mode)
                with api['session'](browser,args.mobile if pc else args.pc,not pc,args.out,label+'-return') as p:
                    reopen(p,not pc,data,mode)
        browser.close()
