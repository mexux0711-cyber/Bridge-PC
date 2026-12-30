"""Exercise both reported blocks in local browser projects without touching a user profile.

Run with the same Playwright and CHROME setup as quality/browser.py.
Pass the Android asset root/APK and Windows asset root/portable ZIP, or '-' to skip one.
"""
from pathlib import Path
import json
import sys

import browser

FIXTURES = Path(__file__).resolve().parent
A = 'BP/blocks/refurbished/testa/tdtd.json'
B = 'BP/blocks/wood/floor.json'
ATLAS = 'RP/textures/terrain_texture.json'
PAIR = '[Blocks][error] Block needs both a "geometry" and "material_instances" component.'
LOG = '\n'.join([PAIR, A[3:], PAIR, A[3:],
                 '[Blocks:error] dr:hotel_wooden_floor_planks invalid ambient_occlusion',
                 '[Blocks:error] other:external ' + A + ' ' + PAIR])


def fixture(name):
    return (FIXTURES / ('block-rules-' + name + '.json')).read_text(encoding='utf-8')


SETUP = r"""async files=>{
 const {A}=await import('/assets/main-eeb31a7b.js');
 const app=await A.getApp();await app.projectManager.projectReady.fired;
 console.info('Test project manager ready');
 await CreationFiles.quick(app,{name:'Block Workshop',namespace:'dr',author:'Superior Bridge',scripts:false});
 const project=app.project,fs=project.fileSystem;
 console.info('Test project initialized');
 for(const dir of ['BP/blocks/refurbished/testa','BP/blocks/wood','RP/textures/blocks'])
  if(!await fs.directoryExists(dir))await fs.mkdir(dir,{recursive:true});
 for(const [path,text] of Object.entries(files))await fs.writeFile(path,text);
 console.info('Test files written');
 const canvas=document.createElement('canvas');canvas.width=canvas.height=16;
 const g=canvas.getContext('2d'),images=[];
 for(const [name,one,two] of [['tdtd','#8c766d','#a59281'],['other','#397952','#47b58c']]){
  g.fillStyle=one;g.fillRect(0,0,16,16);g.fillStyle=two;
  for(let y=0;y<16;y++)for(let x=0;x<16;x++)if((x*9+y*3+x*y)%7<2)g.fillRect(x,y,1,1);
  const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  const path='RP/textures/blocks/'+name+'.png';
  await fs.writeFile(path,new Uint8Array(await png.arrayBuffer()));images.push(path);
 }
 const paths=[...Object.keys(files),'BP/manifest.json','RP/manifest.json',...images];
 window.blockTest={project,read:async()=>Object.fromEntries(await Promise.all(paths.map(async path=>{
  const bytes=await (await fs.readFile(path)).arrayBuffer();
  return [path,path.endsWith('.png')?Array.from(new Uint8Array(bytes)):ScriptFiles.decode(bytes)];
 })))};
 console.info('Test images written');
 await openWorkshop('Revisar');
}"""


def exercise(page, pc, out, locale):
    es = locale == 'es-ES'
    prefix = 'windows' if pc else 'phone'
    page.set_default_timeout(20000)
    panel = page.locator('[data-quality-panel]')
    pair = panel.locator('[data-code="block.pair"]')
    ao = panel.locator('[data-code="block.material.ao"]')
    undo = panel.get_by_role('button', name='Deshacer última operación' if es else 'Undo last operation', exact=True)
    redo = panel.get_by_role('button', name='Rehacer la última corrección' if es else 'Redo last repair', exact=True)
    page.on('dialog', lambda d: d.accept())
    page.on('pageerror', lambda e: print('Page error', e.stack[:950], flush=True))
    page.on('console', lambda m: print(prefix, m.text[:390], flush=True) if m.text.startswith('Test ') else None)
    files = {A: fixture('geometry'), B: fixture('floor'), 'RP/blocks.json': fixture('client'),
             ATLAS: json.dumps({'texture_name': 'atlas.terrain', 'texture_data': {
                 'dr_tdtd': {'textures': 'textures/blocks/tdtd'},
                 'dr_other': {'textures': 'textures/blocks/other'}}}, indent=2)}

    def saved():
        return page.evaluate('blockTest.read()')

    def tap(en, spanish):
        panel.get_by_role('button', name=spanish if es else en, exact=True).first.click()

    def apply():
        tap('Back up and apply', 'Crear copia y aplicar')
        undo.wait_for()

    def capture(name):
        page.evaluate('document.fonts.ready')
        page.wait_for_timeout(180)
        metrics = panel.locator('dialog').evaluate("""d=>[d,...d.querySelectorAll('main,.results,.diff')].map(n=>
         [n.tagName,n.scrollWidth,n.clientWidth,n===d?d.getBoundingClientRect().bottom-innerHeight:0])""")
        assert all(w <= c + 2 and dy <= 2 for _, w, c, dy in metrics), metrics
        page.screenshot(path=out / (prefix + '-blocks-' + name + '.png'))

    def verify_before():
        pair.wait_for()
        assert pair.count() == 1 and ao.count() == 3
        assert panel.locator('[data-code="culling.missing"]').count() == 1
        assert panel.locator('[data-code="atlas.missing"]').count() == 3
        assert saved() == before

    try:
        page.evaluate("files=>Promise.race([(" + SETUP + ")(files),new Promise((_,reject)=>"
                      "setTimeout(()=>reject(Error('Test setup timed out')),60000))])", files)
        page.locator('[data-quality="0"]').first.click()
        before = saved()
        assert all(before[k] == v for k, v in files.items())
        verify_before()
        pair.locator('summary').click()
        assert 'dr_tdtd' in pair.inner_text()
        assert pair.locator('button.link').inner_text().startswith(A + ':')
        assert len(set(ao.locator('button.link').all_inner_texts())) == 3
        capture('issues')

        # A real thumbnail selection must be reviewable and cancel without a write.
        tap('Choose texture', 'Elegir textura')
        pick = panel.get_by_role('button', name='dr_other', exact=True)
        pick.locator('img').wait_for()
        page.wait_for_function("""()=>Array.from(document.querySelector('[data-quality-panel]')
         .shadowRoot.querySelectorAll('img')).every(img=>img.complete&&img.naturalWidth===16)""")
        capture('textures')
        pick.click()
        assert 'dr_other' in panel.locator('.diff .plus').inner_text()
        tap('Cancel', 'Cancelar')
        verify_before()
        pair.locator('button.primary').click()
        auto = panel.locator('.diff .plus').inner_text()
        assert 'dr_tdtd' in auto and 'opaque' in auto and 'dr_other' not in auto
        capture('material')
        tap('Cancel', 'Cancelar')
        verify_before()

        # Apply and restore both files in a single journal operation.
        panel.locator('section > button.primary').first.click()
        assert panel.locator('.diff').count() == 4
        apply()
        repaired = saved()
        assert json.loads(repaired[A]) == json.loads(fixture('repaired'))
        final_b = before[B].replace('"ambient_occlusion": true', '"ambient_occlusion": 1.0')
        assert repaired == {**before, A: repaired[A], B: final_b}
        undo.click()
        redo.wait_for()
        verify_before()

        # Confirm that pasted and imported logs map to the same four repairs.
        panel.locator('[data-tab="1"]').click()
        panel.locator('textarea').fill(LOG)
        tap('Analyze text', 'Analizar texto')
        logs = panel.locator('article')
        logs.first.locator('button.primary').wait_for()
        assert logs.count() == 3
        assert '×2' in logs.first.inner_text() and A in logs.first.inner_text()
        assert '1.21.80' in logs.first.inner_text()
        assert B in logs.nth(1).inner_text() and '1.26.20' in logs.nth(1).inner_text()
        assert '· 3' in logs.nth(1).locator('button.primary').inner_text()
        assert not logs.last.locator('button').count()
        pasted = logs.all_inner_texts()
        panel.locator('input[type=file]').set_input_files(dict(name='ContentLog.txt', mimeType='text/plain', buffer=LOG.encode()))
        panel.locator('.status').filter(has_text='ContentLog.txt').wait_for()
        assert logs.all_inner_texts() == pasted
        panel.locator('textarea').fill('')
        capture('log')
        logs.first.locator('button.primary').click()
        assert panel.locator('.diff .plus').inner_text() == auto
        apply()
        repaired_a = saved()
        assert json.loads(repaired_a[A]) == json.loads(fixture('repaired'))
        assert repaired_a == {**before, A: repaired_a[A]}
        assert ao.count() == 3 and not pair.count()
        undo.click()
        redo.wait_for()
        verify_before()
        redo.click()
        undo.wait_for()
        assert saved() == repaired_a

        # Select one face, persist one literal, undo, then review and apply the whole file.
        panel.locator('section > button.primary').first.click()
        diffs = panel.locator('.diff')
        diffs.first.wait_for()
        assert diffs.count() == 3
        assert diffs.locator('.plus').all_inner_texts() == ['+ 1.0'] * 3
        assert diffs.locator('.minus').all_inner_texts() == ['− true'] * 3
        check = panel.locator('input[type=checkbox]')
        check.nth(2).uncheck()
        check.nth(1).uncheck()
        apply()
        assert ao.count() == 2
        expected_b = before[B].replace('"ambient_occlusion": true', '"ambient_occlusion": 1.0', 1)
        assert saved() == {**repaired_a, B: expected_b}
        undo.click()
        redo.wait_for()
        assert saved() == repaired_a and ao.count() == 3
        ao.first.locator('.commands button').nth(1).click()
        diffs.first.wait_for()
        assert diffs.count() == 3
        capture('shadows')
        apply()
        expected = {**repaired_a, B: final_b}
        assert expected == repaired
        assert saved() == expected and not ao.count() and not pair.count()
        assert panel.locator('[data-code="culling.missing"]').count() == 1
        assert panel.locator('[data-code="atlas.missing"]').count() == 3
        undo.click()
        redo.wait_for()
        assert saved() == repaired_a
        redo.click()
        undo.wait_for()
        assert saved() == expected and not ao.count() and not pair.count()
        capture('repaired')

        # Register a missing alias from an existing image, then restore the original atlas.
        tap('Register texture', 'Registrar textura')
        panel.get_by_role('button', name='textures/blocks/other', exact=True).click()
        assert 'dr:hotel_wooden_floor_planks' in panel.locator('.diff .plus').inner_text()
        apply()
        registered = saved()
        assert registered == {**expected, ATLAS: registered[ATLAS]}
        assert json.loads(registered[ATLAS])['texture_data']['dr:hotel_wooden_floor_planks'] == {'textures': 'textures/blocks/other'}
        assert not panel.locator('[data-code="atlas.missing"]').count()
        undo.click()
        redo.wait_for()
        assert saved() == expected
        print(prefix, 'A/B selection, logs, PNG thumbnails, registration, saved JSON, undo and redo passed.', flush=True)
        return [expected[A], expected[B], registered[ATLAS]]
    except Exception:
        if panel.count():
            print(prefix, 'Panel state', panel.locator('dialog').inner_text(timeout=2500)[:1750], flush=True)
        page.screenshot(path=out / (prefix + '-blocks-error.png'))
        raise


if __name__ == '__main__':
    browser.exercise = exercise
    out = Path('build/qa17/captures')
    out.mkdir(parents=True, exist_ok=True)
    results = []
    with browser.sync_playwright() as pw:
        for i, source in enumerate(sys.argv[1:] or ['app/assets']):
            if source != '-':
                results.append(browser.run(pw, Path(source), i == 1, out))
    if len(results) == 2:
        assert results[0] == results[1]
        print('Both profiles persisted identical block JSON and terrain texture edits.')
