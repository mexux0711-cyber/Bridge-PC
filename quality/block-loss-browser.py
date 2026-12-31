"""Compare real Dash output with controlled damage. Never mutate a saved source file."""
import json
import runpy
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import browser

setup = runpy.run_path('quality/block-deploy.py')['setup']


def exercise(page, pc, out, locale):
    def fixture(name):
        return json.loads(Path('quality/block-rules-' + name + '.json').read_text('utf8'))

    block, floor = fixture('repaired'), fixture('floor')
    body = block['minecraft:block']
    body['description']['states'] = {'dr:special': [False, True]}
    body['components']['minecraft:material_instances']['up'] = {'texture': 'dr_top', 'render_method': 'opaque'}
    body['permutations'] = [{'condition': "q.block_state('dr:special') == true",
                             'components': {'minecraft:light_emission': 14}}]
    for m in floor['minecraft:block']['components']['minecraft:material_instances'].values():
        m['ambient_occlusion'] = 1.0
    page.set_default_timeout(30000)
    page.evaluate(setup, [block, fixture('client')])
    result = page.evaluate("""async floor=>{
        const {fs,pr}=btest
        const atlas=await fs.readJSON('RP/textures/terrain_texture.json')
        for(const [alias,name] of [['dr_top','top'],['dr:hotel_wooden_floor_planks','floor']]){
            atlas.texture_data[alias]={textures:'textures/blocks/'+name}
            await fs.writeFile('RP/textures/blocks/'+name+'.png',MobileArt.png({art:'ffee44ff'.repeat(256)},'block'))
        }
        await fs.writeFile('RP/textures/terrain_texture.json',JSON.stringify(atlas))
        await fs.getDirectoryHandle('RP/block_culling',{create:true})
        await fs.writeFile('RP/block_culling/custom.json',JSON.stringify({format_version:'1.21.80',
            'minecraft:block_culling_rules':{description:{identifier:'dr:blocks_culling'},rules:[]}}))
        await fs.writeFile('BP/blocks/floor.json',JSON.stringify(floor))
        await pr.refresh()
        const raw=await LiveCompiler.build(true)
        const mod=await import('/block-review.js')
        const report=await mod.check(pr,raw)
        const find=name=>[...raw.keys()].find(p=>p.endsWith('/'+name+'.json'))
        const read=name=>JSON.parse(new TextDecoder().decode(raw.get(find(name))))
        const original=read('tdtd'), edited=structuredClone(original)['minecraft:block']
        delete edited.components['minecraft:material_instances'].up
        delete edited.description.states['dr:special']
        edited.permutations=[]
        const damaged=new Map(raw)
        damaged.set(find('tdtd'),new TextEncoder().encode(JSON.stringify({...original,'minecraft:block':edited})))
        const lost=await mod.check(pr,damaged)
        btest.review=()=>{
            btest.pending=SBBlockAssist.packageReview(pr,Object.fromEntries(damaged)).catch(e=>e.message)
        }
        return {original,floor:read('floor'),unexpected:report.findings.filter(
            x=>x.severity==='error'||x.code.startsWith('dist.')),issues:lost.findings.map(x=>x.code).sort()}
    }""", floor)
    assert result['original'] == block and result['floor'] == floor, result
    assert not result['unexpected'], result['unexpected']
    assert {'dist.face', 'dist.state', 'dist.permutation'}.issubset(result['issues']), result['issues']
    dialog = page.locator('[data-block-review] dialog')
    row = dialog.locator('details[data-code="dist.face"]')
    page.evaluate('btest.review()')
    row.locator('summary').first.click()
    row.locator('details summary').click()
    assert 'dr_top' in row.locator('pre').inner_text()
    assert row.locator('button').count() == 2
    # A confirmed loss removes delivery. Find the action by meaning, not position.
    assert not dialog.locator('[data-deliver]').count()
    dialog.locator('.tools').get_by_role('button',name='Check again' if pc else 'Volver a comprobar',exact=True).click()
    assert page.evaluate('btest.pending') == 'recheck'
    page.evaluate('btest.review()')
    row.locator('summary').first.click()
    row.locator('button').first.click()
    assert page.evaluate('btest.pending') is None
    page.wait_for_function('async()=>!!(await btest.pr.getFileTabWithPath(btest.pr.absolutePath(btest.path)))')
    assert page.evaluate('btest.fs.readJSON(btest.path)') == block
    print(locale, 'Dash preserved both blocks. Detected controlled losses, opened diff and source.', result['issues'])
    return result


if __name__ == '__main__':
    browser.exercise = exercise
    out = Path('build/qa171/captures')
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        mobile = browser.run(pw, Path(sys.argv[1] if len(sys.argv) > 1 else 'app/assets'), False, out)
        if len(sys.argv) > 2:
            assert mobile == browser.run(pw, Path(sys.argv[2]), True, out)
